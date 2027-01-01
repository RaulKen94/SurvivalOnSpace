// js/ui/ui-cutscene.js — Overlay full-screen video cutscene + conversazione NPC in sovraimpressione
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var FADE_MS = 280;
  var SIGNAL_INTRO_MS = 2000;
  var TYPE_SPEED_MS = 22;

  var initialized = false;
  var overlayEl = null;
  var backdropEl = null;
  var videoEl = null;
  var loadingEl = null;
  var unmuteBtnEl = null;
  var skipBtnEl = null;
  var dialogueLayerEl = null;
  var actorRadioEl = null;
  var actorLeftEl = null;
  var actorRightEl = null;
  var dialogueBoxEl = null;
  var speakerNameEl = null;
  var progressEl = null;
  var dialogueTextEl = null;
  var dlgSkipBtnEl = null;
  var dlgNextBtnEl = null;

  var currentItem = null;
  var currentDef = null;
  var currentPhase = 'idle'; // 'idle' | 'signal' | 'video' | 'dialogue'
  var skipUnlocked = false;
  var currentLineIdx = 0;
  var currentLineFullText = '';
  var currentCharIdx = 0;
  var isTyping = false;

  var signalIntroTimerId = null;
  var loadingTimerId = null;
  var watchdogTimerId = null;
  var skipTimerId = null;
  var typeTimerId = null;
  var closeFadeTimerId = null;
  var videoListenersBound = false;

  function ensureCutsceneState() {
    if (!S.state) {
      return { isActive: false, currentId: null, phase: 'idle', queue: [], missionSeenIds: [] };
    }
    if (!S.state.cutscene || typeof S.state.cutscene !== 'object') {
      S.state.cutscene = typeof S.createEmptyCutsceneState === 'function'
        ? S.createEmptyCutsceneState()
        : { isActive: false, currentId: null, phase: 'idle', queue: [], missionSeenIds: [] };
    }
    if (!Array.isArray(S.state.cutscene.queue)) {
      S.state.cutscene.queue = [];
    }
    if (!Array.isArray(S.state.cutscene.missionSeenIds)) {
      S.state.cutscene.missionSeenIds = [];
    }
    return S.state.cutscene;
  }

  function resolvePlayerTokens(text) {
    var name = (S.state && S.state.player && S.state.player.name) ? String(S.state.player.name) : 'Esploratore';
    return String(text || '').replace(/\{\{playerName\}\}/g, name);
  }

  function getDynamicExplorerSpritePath() {
    return typeof U.getExplorerSpritePath === 'function'
      ? U.getExplorerSpritePath()
      : 'assets/combat/explorer_simple_simple.png';
  }

  function clearVideoTimers() {
    if (signalIntroTimerId) {
      window.clearTimeout(signalIntroTimerId);
      signalIntroTimerId = null;
    }
    if (loadingTimerId) {
      window.clearTimeout(loadingTimerId);
      loadingTimerId = null;
    }
    if (watchdogTimerId) {
      window.clearTimeout(watchdogTimerId);
      watchdogTimerId = null;
    }
    if (skipTimerId) {
      window.clearTimeout(skipTimerId);
      skipTimerId = null;
    }
  }

  function clearTypeTimer() {
    if (typeTimerId) {
      window.clearInterval(typeTimerId);
      typeTimerId = null;
    }
    isTyping = false;
  }

  function detachVideoListeners() {
    if (!videoEl || !videoListenersBound) {
      return;
    }
    videoEl.removeEventListener('playing', handleVideoPlaying);
    videoEl.removeEventListener('ended', handleVideoEnded);
    videoEl.removeEventListener('error', handleVideoError);
    videoEl.removeEventListener('abort', handleVideoAbort);
    videoListenersBound = false;
  }

  function attachVideoListeners() {
    if (!videoEl || videoListenersBound) {
      return;
    }
    videoEl.addEventListener('playing', handleVideoPlaying);
    videoEl.addEventListener('ended', handleVideoEnded);
    videoEl.addEventListener('error', handleVideoError);
    videoEl.addEventListener('abort', handleVideoAbort);
    videoListenersBound = true;
  }

  function resetVideoElement() {
    detachVideoListeners();
    if (!videoEl) {
      return;
    }
    try {
      videoEl.pause();
      videoEl.currentTime = 0;
    } catch (err) {
      // ignore media reset errors
    }
    videoEl.removeAttribute('src');
    try {
      videoEl.load();
    } catch (err2) {
      // ignore load errors on empty src
    }
    videoEl.classList.add('hidden');
  }

  function setPhase(nextPhase) {
    currentPhase = nextPhase;
    var cs = ensureCutsceneState();
    cs.phase = nextPhase;
  }

  function showLoading(visible) {
    if (loadingEl) {
      loadingEl.classList.toggle('hidden', !visible);
    }
  }

  function showSkipVideoBtn(visible) {
    if (skipBtnEl) {
      skipBtnEl.classList.toggle('hidden', !visible);
    }
  }

  function showUnmuteBtn(visible) {
    if (unmuteBtnEl) {
      unmuteBtnEl.classList.toggle('hidden', !visible);
    }
  }

  function renderActorSlot(slotEl, actorDef, lineOpts) {
    if (!slotEl) {
      return;
    }
    if (!actorDef) {
      slotEl.innerHTML = '';
      slotEl.classList.add('hidden');
      slotEl.classList.remove('is-speaking', 'is-dimmed', 'is-portrait', 'is-sprite');
      return;
    }
    var src = actorDef.dynamicExplorerSprite
      ? getDynamicExplorerSpritePath()
      : (actorDef.portraitPath || '');
    var resolvedName = resolvePlayerTokens(actorDef.name || '');
    var kindClass = actorDef.kind === 'portrait' ? 'is-portrait' : 'is-sprite';
    var flipped = Boolean((lineOpts && lineOpts.flipX) || actorDef.flipX);
    slotEl.classList.remove('hidden', 'is-portrait', 'is-sprite');
    slotEl.classList.add(kindClass);
    if (src) {
      var prevImg = slotEl.querySelector('img');
      if (!prevImg || prevImg.getAttribute('src') !== src) {
        slotEl.innerHTML = '<img class="cutscene-actor-img' + (flipped ? ' is-flipped' : '') + '" src="' + U.escapeHtml(src) + '" alt="' + U.escapeHtml(resolvedName) + '" draggable="false">';
      } else {
        prevImg.classList.toggle('is-flipped', flipped);
      }
    } else if (actorDef.fallbackIcon) {
      slotEl.innerHTML = '<div class="cutscene-actor-fallback" aria-label="' + U.escapeHtml(resolvedName) + '">' + U.escapeHtml(actorDef.fallbackIcon) + '</div>';
    } else {
      slotEl.innerHTML = '';
    }
  }

  function renderRadioSlot(actorDef, speakerName) {
    if (!actorRadioEl) {
      return;
    }
    if (!actorDef) {
      actorRadioEl.innerHTML = '';
      actorRadioEl.removeAttribute('data-actor-key');
      actorRadioEl.classList.add('hidden');
      actorRadioEl.classList.remove('is-speaking', 'is-dimmed');
      return;
    }
    var src = actorDef.dynamicExplorerSprite
      ? getDynamicExplorerSpritePath()
      : (actorDef.portraitPath || '');
    var radioLabel = resolvePlayerTokens(actorDef.radioLabel || 'TRASMISSIONE RADIO');
    var prevKey = actorRadioEl.getAttribute('data-actor-key') || '';
    var nextKey = (actorDef.id || '') + '|' + src + '|' + speakerName;
    actorRadioEl.classList.remove('hidden');
    if (prevKey !== nextKey || !actorRadioEl.innerHTML) {
      actorRadioEl.setAttribute('data-actor-key', nextKey);
      actorRadioEl.innerHTML = (
        '<div class="cutscene-radio-head">📡 ' + U.escapeHtml(radioLabel) + '</div>' +
        '<div class="cutscene-radio-body">' +
          (src
            ? '<img class="cutscene-radio-portrait" src="' + U.escapeHtml(src) + '" alt="' + U.escapeHtml(speakerName) + '" draggable="false">'
            : (actorDef.fallbackIcon ? '<div class="cutscene-radio-fallback" aria-label="' + U.escapeHtml(speakerName) + '">' + U.escapeHtml(actorDef.fallbackIcon) + '</div>' : '')) +
          '<div class="cutscene-radio-info">' +
            '<span class="cutscene-radio-name">' + U.escapeHtml(speakerName) + '</span>' +
            '<span class="cutscene-radio-wave" aria-hidden="true">' +
              '<i></i><i></i><i></i><i></i><i></i>' +
            '</span>' +
          '</div>' +
        '</div>'
      );
    }
  }

  function setActorFocus(activeSide) {
    var map = [
      { key: 'left', el: actorLeftEl },
      { key: 'right', el: actorRightEl },
      { key: 'radio', el: actorRadioEl }
    ];
    var i, entry;
    for (i = 0; i < map.length; i += 1) {
      entry = map[i];
      if (!entry.el || entry.el.classList.contains('hidden')) {
        continue;
      }
      if (entry.key === activeSide) {
        entry.el.classList.add('is-speaking');
        entry.el.classList.remove('is-dimmed');
      } else {
        entry.el.classList.remove('is-speaking');
        entry.el.classList.add('is-dimmed');
      }
    }
  }

  function completeCurrentLineText() {
    clearTypeTimer();
    if (dialogueTextEl) {
      dialogueTextEl.innerHTML = typeof U.renderRichTextHtml === 'function'
        ? U.renderRichTextHtml(currentLineFullText)
        : U.escapeHtml(currentLineFullText);
    }
  }

  function renderDialogueLine(idx) {
    var lines = (currentDef && Array.isArray(currentDef.dialogue)) ? currentDef.dialogue : [];
    if (idx < 0 || idx >= lines.length) {
      finishCurrentCutscene();
      return;
    }
    currentLineIdx = idx;
    var line = lines[idx] || {};
    if (line.bg && backdropEl) {
      backdropEl.style.backgroundImage = 'url("' + line.bg + '")';
      backdropEl.classList.add('is-dialogue-bg');
      backdropEl.classList.remove('hidden');
      if (videoEl) {
        videoEl.classList.add('hidden');
      }
    }
    if (line.clearRadio) {
      renderRadioSlot(null, '');
    }
    var actor = typeof S.getCutsceneActor === 'function' ? S.getCutsceneActor(line.speakerId) : null;
    var side = (line.side === 'right' || line.side === 'left' || line.side === 'radio')
      ? line.side
      : ((actor && (actor.side === 'right' || actor.side === 'radio')) ? actor.side : 'left');
    var speakerName = resolvePlayerTokens(line.speakerName || (actor ? actor.name : ''));

    if (side === 'left') {
      renderActorSlot(actorLeftEl, actor, line);
      renderActorSlot(actorRightEl, null);
    } else if (side === 'right') {
      renderActorSlot(actorRightEl, actor, line);
      renderActorSlot(actorLeftEl, null);
    } else if (side === 'radio') {
      renderRadioSlot(actor, speakerName);
    }
    setActorFocus(side);
    if (actorRadioEl) {
      actorRadioEl.classList.toggle('is-radio-static', Boolean(line.radioStatic));
    }
    if (dialogueBoxEl) {
      dialogueBoxEl.classList.toggle('is-radio-static', Boolean(line.radioStatic));
    }

    if (speakerNameEl) {
      speakerNameEl.textContent = speakerName;
    }
    if (progressEl) {
      progressEl.textContent = (idx + 1) + ' / ' + lines.length;
    }
    if (dlgNextBtnEl) {
      dlgNextBtnEl.textContent = (idx >= lines.length - 1) ? 'Continua ✓' : 'Avanti ▶';
    }
    if (dlgSkipBtnEl) {
      dlgSkipBtnEl.classList.toggle('hidden', currentDef && currentDef.skippable === false);
    }

    clearTypeTimer();
    currentLineFullText = resolvePlayerTokens(line.text || '');
    currentCharIdx = 0;
    if (!dialogueTextEl) {
      return;
    }
    if (!currentLineFullText) {
      dialogueTextEl.innerHTML = '';
      return;
    }
    isTyping = true;
    dialogueTextEl.textContent = '';
    typeTimerId = window.setInterval(function () {
      currentCharIdx += 1;
      if (currentCharIdx >= currentLineFullText.length) {
        completeCurrentLineText();
      } else {
        dialogueTextEl.textContent = currentLineFullText.slice(0, currentCharIdx);
      }
    }, TYPE_SPEED_MS);
  }

  function advanceDialogue() {
    if (currentPhase !== 'dialogue' || !currentDef) {
      return;
    }
    if (isTyping) {
      completeCurrentLineText();
      return;
    }
    var lines = Array.isArray(currentDef.dialogue) ? currentDef.dialogue : [];
    if (currentLineIdx + 1 < lines.length) {
      renderDialogueLine(currentLineIdx + 1);
    } else {
      finishCurrentCutscene();
    }
  }

  function enterDialogueOrFinish(opts) {
    var fromVideoEnd = Boolean(opts && opts.fromVideoEnd);
    clearVideoTimers();
    showLoading(false);
    showUnmuteBtn(false);
    showSkipVideoBtn(false);
    skipUnlocked = false;
    detachVideoListeners();

    if (videoEl) {
      try {
        videoEl.pause();
      } catch (err) {
        // ignore pause errors
      }
    }

    var lines = (currentDef && Array.isArray(currentDef.dialogue)) ? currentDef.dialogue : [];
    if (lines.length === 0) {
      finishCurrentCutscene();
      return;
    }

    // Se è definito un dialogueBg (o se il video non è arrivato a fine naturale), mostra lo sfondo 16:9 a pieno schermo
    var bgUrl = (currentDef && currentDef.dialogueBg)
      ? currentDef.dialogueBg
      : (!fromVideoEnd && currentDef && currentDef.fallbackBg ? currentDef.fallbackBg : '');
    if (bgUrl && backdropEl) {
      backdropEl.style.backgroundImage = 'url("' + bgUrl + '")';
      backdropEl.classList.add('is-dialogue-bg');
      backdropEl.classList.remove('hidden');
      if (videoEl) {
        videoEl.classList.add('hidden');
      }
    } else if (backdropEl && fromVideoEnd) {
      backdropEl.classList.add('hidden');
    }

    setPhase('dialogue');
    renderRadioSlot(null, '');
    renderActorSlot(actorLeftEl, null);
    renderActorSlot(actorRightEl, null);
    if (dialogueLayerEl) {
      dialogueLayerEl.classList.remove('hidden');
    }
    renderDialogueLine(0);
  }

  function handleVideoPlaying() {
    if (currentPhase !== 'video') {
      return;
    }
    if (loadingTimerId) {
      window.clearTimeout(loadingTimerId);
      loadingTimerId = null;
    }
    if (watchdogTimerId) {
      window.clearTimeout(watchdogTimerId);
      watchdogTimerId = null;
    }
    showLoading(false);
  }

  function handleVideoEnded() {
    if (currentPhase !== 'video') {
      return;
    }
    enterDialogueOrFinish({ fromVideoEnd: true });
  }

  function handleVideoError() {
    if (currentPhase !== 'video') {
      return;
    }
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[Cutscene] Errore caricamento/riproduzione video:', currentDef ? currentDef.src : '');
    }
    enterDialogueOrFinish();
  }

  function handleVideoAbort() {
    if (currentPhase !== 'video') {
      return;
    }
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('[Cutscene] Caricamento video interrotto:', currentDef ? currentDef.src : '');
    }
    enterDialogueOrFinish();
  }

  function finishCurrentCutscene() {
    clearVideoTimers();
    clearTypeTimer();
    skipUnlocked = false;

    var finishedItem = currentItem;
    var finishedDef = currentDef;
    currentItem = null;
    currentDef = null;

    showLoading(false);
    showUnmuteBtn(false);
    showSkipVideoBtn(false);
    if (dialogueLayerEl) {
      dialogueLayerEl.classList.add('hidden');
    }
    renderRadioSlot(null, '');
    renderActorSlot(actorLeftEl, null);
    renderActorSlot(actorRightEl, null);
    if (dialogueBoxEl) {
      dialogueBoxEl.classList.remove('is-radio-static');
    }
    resetVideoElement();

    if (finishedDef && (!finishedItem || !finishedItem.forceReplay) && typeof S.markCutsceneSeen === 'function') {
      S.markCutsceneSeen(finishedDef.id);
    }

    if (finishedItem && typeof finishedItem.onComplete === 'function') {
      try {
        finishedItem.onComplete(finishedDef);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[Cutscene] Errore callback onComplete:', err);
        }
      }
    }

    var cs = ensureCutsceneState();
    if (cs.queue.length > 0) {
      var nextItem = cs.queue.shift();
      playCutsceneItem(nextItem);
      return;
    }

    cs.currentId = null;
    cs.isActive = false;
    setPhase('idle');

    if (overlayEl) {
      overlayEl.classList.remove('is-visible');
      if (closeFadeTimerId) {
        window.clearTimeout(closeFadeTimerId);
      }
      closeFadeTimerId = window.setTimeout(function () {
        closeFadeTimerId = null;
        if (!ensureCutsceneState().isActive && overlayEl) {
          overlayEl.classList.add('hidden');
        }
      }, FADE_MS);
    }
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('cutscene-open');
    }
  }

  function playCutsceneItem(item) {
    ensureOverlayDom();
    if (!item || !overlayEl) {
      return;
    }
    var def = typeof S.getCutsceneDef === 'function' ? S.getCutsceneDef(item.id) : null;
    if (!def) {
      if (typeof item.onComplete === 'function') {
        item.onComplete(null);
      }
      var csMissing = ensureCutsceneState();
      if (csMissing.queue.length > 0) {
        playCutsceneItem(csMissing.queue.shift());
      }
      return;
    }

    if (typeof U.stopCombatAutoFire === 'function') {
      U.stopCombatAutoFire(false);
    }
    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }

    if (closeFadeTimerId) {
      window.clearTimeout(closeFadeTimerId);
      closeFadeTimerId = null;
    }

    clearVideoTimers();
    clearTypeTimer();
    skipUnlocked = false;
    currentItem = item;
    currentDef = def;

    var cs = ensureCutsceneState();
    cs.isActive = true;
    cs.currentId = def.id;

    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('cutscene-open');
    }
    if (backdropEl) {
      backdropEl.classList.remove('is-dialogue-bg');
      backdropEl.style.backgroundImage = '';
      backdropEl.classList.add('hidden');
    }
    if (dialogueLayerEl) {
      dialogueLayerEl.classList.add('hidden');
    }
    showLoading(false);
    showUnmuteBtn(false);
    showSkipVideoBtn(false);

    overlayEl.classList.remove('hidden');
    void overlayEl.offsetWidth;
    overlayEl.classList.add('is-visible');

    function beginScenePlayback(fromSignalIntro) {
      if (currentItem !== item || currentDef !== def) {
        return;
      }
      if (def.src && videoEl) {
        setPhase('video');
        videoEl.classList.remove('hidden', 'fit-contain', 'fit-cover');
        videoEl.classList.add(def.fitMode === 'cover' ? 'fit-cover' : 'fit-contain');
        videoEl.muted = Boolean(def.mutedByDefault);
        videoEl.src = def.src;
        try {
          videoEl.currentTime = 0;
        } catch (err) {
          // ignore
        }

        attachVideoListeners();

        if (!fromSignalIntro) {
          loadingTimerId = window.setTimeout(function () {
            loadingTimerId = null;
            if (currentPhase === 'video') {
              showLoading(true);
            }
          }, 300);
        }

        var timeoutMs = Math.max(1000, S.toInt(def.loadTimeoutMs, 5000));
        watchdogTimerId = window.setTimeout(function () {
          watchdogTimerId = null;
          if (currentPhase === 'video') {
            if (typeof console !== 'undefined' && console.warn) {
              console.warn('[Cutscene] Watchdog timeout raggiunto:', def.src);
            }
            enterDialogueOrFinish();
          }
        }, timeoutMs);

        if (def.skippable !== false) {
          var skipDelay = def.skipDelayMs !== undefined ? Math.max(0, S.toInt(def.skipDelayMs, 3000)) : 3000;
          skipTimerId = window.setTimeout(function () {
            skipTimerId = null;
            if (currentPhase === 'video' && currentDef && currentDef.skippable !== false) {
              skipUnlocked = true;
              showSkipVideoBtn(true);
            }
          }, skipDelay);
        }

        try {
          var playPromise = videoEl.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(function () {
              if (currentPhase !== 'video' || !videoEl) {
                return;
              }
              if (!videoEl.muted) {
                videoEl.muted = true;
                showUnmuteBtn(true);
                try {
                  var mutedPromise = videoEl.play();
                  if (mutedPromise && typeof mutedPromise.catch === 'function') {
                    mutedPromise.catch(function () {
                      if (currentPhase === 'video') {
                        enterDialogueOrFinish();
                      }
                    });
                  }
                } catch (errMuted) {
                  enterDialogueOrFinish();
                }
              } else {
                enterDialogueOrFinish();
              }
            });
          }
        } catch (errPlay) {
          enterDialogueOrFinish();
        }
        return;
      }

      resetVideoElement();
      enterDialogueOrFinish();
    }

    if (!item.forceReplay) {
      setPhase('signal');
      showLoading(true);
      signalIntroTimerId = window.setTimeout(function () {
        signalIntroTimerId = null;
        if (currentPhase === 'signal' && currentItem === item) {
          beginScenePlayback(true);
        }
      }, SIGNAL_INTRO_MS);
      return;
    }

    beginScenePlayback(false);
  }

  function skipCurrentCutscene() {
    if (!currentDef || currentDef.skippable === false) {
      return;
    }
    if (currentPhase === 'video') {
      if (!skipUnlocked) {
        return;
      }
      enterDialogueOrFinish();
      return;
    }
    if (currentPhase === 'dialogue') {
      finishCurrentCutscene();
    }
  }

  function enqueueCutscene(cutsceneId, opts) {
    var options = opts || {};
    var def = typeof S.getCutsceneDef === 'function' ? S.getCutsceneDef(cutsceneId) : null;
    if (!def) {
      if (typeof options.onComplete === 'function') {
        options.onComplete(null);
      }
      return false;
    }
    var forceReplay = Boolean(options.forceReplay);
    if (!forceReplay) {
      if (def.suppressWhenFlag && typeof S.hasStoryFlag === 'function' && S.hasStoryFlag(def.suppressWhenFlag)) {
        if (typeof options.onComplete === 'function') {
          options.onComplete(def);
        }
        return false;
      }
      if (def.playOnce === 'ever' && typeof S.hasSeenCutscene === 'function' && S.hasSeenCutscene(def.id)) {
        if (typeof options.onComplete === 'function') {
          options.onComplete(def);
        }
        return false;
      }
      if (def.playOnce === 'mission' && typeof S.hasSeenMissionCutscene === 'function' && S.hasSeenMissionCutscene(def.id)) {
        if (typeof options.onComplete === 'function') {
          options.onComplete(def);
        }
        return false;
      }
    }

    var cs = ensureCutsceneState();
    var item = {
      id: def.id,
      forceReplay: forceReplay,
      onComplete: typeof options.onComplete === 'function' ? options.onComplete : null
    };

    if (cs.isActive) {
      cs.queue.push(item);
    } else {
      playCutsceneItem(item);
    }
    return true;
  }

  function triggerEnemyCutsceneIfAny(enemyId, onComplete) {
    var matches = typeof S.findCutscenesForEnemy === 'function' ? S.findCutscenesForEnemy(enemyId) : [];
    if (!matches.length) {
      if (typeof onComplete === 'function') {
        onComplete();
      }
      return false;
    }
    var queued = 0;
    var i;
    for (i = 0; i < matches.length; i += 1) {
      var isLast = (i === matches.length - 1);
      if (enqueueCutscene(matches[i].id, { onComplete: isLast ? onComplete : null })) {
        queued += 1;
      }
    }
    if (queued === 0 && typeof onComplete === 'function') {
      onComplete();
    }
    return queued > 0;
  }

  function preloadMissionCutscenes(enemyIds) {
    if (!Array.isArray(enemyIds) || typeof document === 'undefined') {
      return;
    }
    var seen = {};
    var i, j, matches, def, link;
    for (i = 0; i < enemyIds.length; i += 1) {
      matches = typeof S.findCutscenesForEnemy === 'function' ? S.findCutscenesForEnemy(enemyIds[i]) : [];
      for (j = 0; j < matches.length; j += 1) {
        def = matches[j];
        if (!def || !def.src || seen[def.src]) {
          continue;
        }
        seen[def.src] = true;
        link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'video';
        link.href = def.src;
        if (document.head) {
          document.head.appendChild(link);
        }
      }
    }
  }

  function handleOverlayClick(e) {
    if (currentPhase === 'signal') {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (currentPhase === 'video') {
      // Durante il filmato solo "Salta filmato ⏭" e "Attiva audio" rispondono al click
      if (e.target.closest('#cutscene-skip-btn')) {
        skipCurrentCutscene();
        return;
      }
      if (e.target.closest('#cutscene-unmute-btn') && videoEl) {
        videoEl.muted = false;
        showUnmuteBtn(false);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (currentPhase === 'dialogue') {
      if (e.target.closest('#cutscene-dialogue-skip-btn')) {
        skipCurrentCutscene();
        return;
      }
      if (e.target.closest('#cutscene-dialogue-next-btn') || e.target.closest('#cutscene-dialogue-box')) {
        advanceDialogue();
      }
    }
  }

  function handleGlobalKeydown(e) {
    if (typeof S.isCutsceneActive !== 'function' || !S.isCutsceneActive()) {
      return;
    }
    // Blocca qualsiasi tasto verso il gioco sottostante; l'unico tasto attivo è Escape
    e.preventDefault();
    e.stopImmediatePropagation();

    if (e.key === 'Escape') {
      if (currentPhase === 'video') {
        if (skipUnlocked && currentDef && currentDef.skippable !== false) {
          skipCurrentCutscene();
        }
      } else if (currentPhase === 'dialogue') {
        if (currentDef && currentDef.skippable !== false) {
          finishCurrentCutscene();
        }
      }
    }
  }

  function ensureOverlayDom() {
    if (overlayEl || typeof document === 'undefined') {
      return overlayEl;
    }
    overlayEl = document.getElementById('cutscene-overlay');
    if (!overlayEl) {
      return null;
    }
    overlayEl.innerHTML = (
      '<div class="cutscene-backdrop hidden" id="cutscene-backdrop" aria-hidden="true"></div>' +
      '<video id="cutscene-video" class="cutscene-video fit-contain hidden" playsinline webkit-playsinline preload="auto"></video>' +
      '<div class="cutscene-loading hidden" id="cutscene-loading">SEGNALE IN ARRIVO...</div>' +
      '<button type="button" class="cutscene-ctrl-btn cutscene-unmute-btn hidden" id="cutscene-unmute-btn">🔇 Attiva audio</button>' +
      '<button type="button" class="cutscene-ctrl-btn cutscene-skip-btn hidden" id="cutscene-skip-btn">Salta filmato ⏭</button>' +
      '<div class="cutscene-dialogue-layer hidden" id="cutscene-dialogue-layer">' +
        '<div class="cutscene-radio-panel hidden" id="cutscene-actor-radio" aria-live="polite"></div>' +
        '<div class="cutscene-actors-stage" aria-hidden="true">' +
          '<div class="cutscene-actor-slot is-left hidden" id="cutscene-actor-left"></div>' +
          '<div class="cutscene-actor-slot is-right hidden" id="cutscene-actor-right"></div>' +
        '</div>' +
        '<div class="cutscene-dialogue-box" id="cutscene-dialogue-box">' +
          '<div class="cutscene-dialogue-head">' +
            '<span class="cutscene-speaker-name" id="cutscene-speaker-name"></span>' +
            '<span class="cutscene-dialogue-progress mono" id="cutscene-dialogue-progress"></span>' +
          '</div>' +
          '<p class="cutscene-dialogue-text" id="cutscene-dialogue-text"></p>' +
          '<div class="cutscene-dialogue-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm cutscene-dlg-skip-btn" id="cutscene-dialogue-skip-btn">Salta ⏭</button>' +
            '<button type="button" class="btn btn-primary btn-sm cutscene-dlg-next-btn" id="cutscene-dialogue-next-btn">Avanti ▶</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );

    backdropEl = document.getElementById('cutscene-backdrop');
    videoEl = document.getElementById('cutscene-video');
    loadingEl = document.getElementById('cutscene-loading');
    unmuteBtnEl = document.getElementById('cutscene-unmute-btn');
    skipBtnEl = document.getElementById('cutscene-skip-btn');
    dialogueLayerEl = document.getElementById('cutscene-dialogue-layer');
    actorRadioEl = document.getElementById('cutscene-actor-radio');
    actorLeftEl = document.getElementById('cutscene-actor-left');
    actorRightEl = document.getElementById('cutscene-actor-right');
    dialogueBoxEl = document.getElementById('cutscene-dialogue-box');
    speakerNameEl = document.getElementById('cutscene-speaker-name');
    progressEl = document.getElementById('cutscene-dialogue-progress');
    dialogueTextEl = document.getElementById('cutscene-dialogue-text');
    dlgSkipBtnEl = document.getElementById('cutscene-dialogue-skip-btn');
    dlgNextBtnEl = document.getElementById('cutscene-dialogue-next-btn');

    overlayEl.addEventListener('click', handleOverlayClick);
    overlayEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return overlayEl;
  }

  function initCutsceneUI() {
    if (initialized) {
      return;
    }
    initialized = true;
    ensureOverlayDom();
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleGlobalKeydown, true);
    }
  }

  U.initCutsceneUI = initCutsceneUI;
  U.preloadMissionCutscenes = preloadMissionCutscenes;
  U.enqueueCutscene = enqueueCutscene;
  U.triggerEnemyCutsceneIfAny = triggerEnemyCutsceneIfAny;
  U.skipCurrentCutscene = skipCurrentCutscene;
})();
