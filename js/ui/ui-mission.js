// js/ui/ui-mission.js — Vista Missione (Vuoto, Briefing, Combattimento e Coda Alieni)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function renderMissionItemRowHtml(id, qty, showWeights) {
    var def = S.ITEMS[id];
    if (!def || qty <= 0) {
      return '';
    }
    var lineW = S.fromWeightTenths(S.toWeightTenths(def.weight) * qty);
    var itemIcon = U.itemIconHtml(def, 'row-item-icon');
    var useAttr = 'backpack|' + U.escapeHtml(id);
    var blockInfo = typeof S.getMissionItemBlockReason === 'function' ? S.getMissionItemBlockReason(id) : { blocked: false };
    var bpLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked('backpack');
    var bpDiscard = typeof U.isZoneDiscardMode === 'function' && U.isZoneDiscardMode('backpack');
    var actionBtnHtml = '';
    if (def.lockedInBackpack) {
      actionBtnHtml = '';
    } else if (bpDiscard) {
      actionBtnHtml = '<button type="button" class="btn btn-sm btn-danger" data-discard-item="' + useAttr + '">Scarta</button>';
    } else if (def.category === 'component') {
      actionBtnHtml = '';
    } else if (blockInfo.blocked) {
      actionBtnHtml = '<button type="button" class="btn btn-sm btn-item-locked" disabled aria-label="Oggetto bloccato">🔒</button>';
    } else {
      actionBtnHtml = '<button type="button" class="btn btn-sm" data-use-item="' + useAttr + '">Usa</button>';
    }
    var mDraggable = !bpLocked && !def.lockedInBackpack;
    return (
      '<div class="inv-item-card has-qty-corner' + (mDraggable ? ' inv-item-draggable' : '') + '"' + (mDraggable ? ' data-inv-source="backpack" data-inv-item="' + U.escapeHtml(id) + '"' : '') +
        ' data-hover-entity="item" data-hover-id="' + U.escapeHtml(id) + '" data-hover-qty="' + qty + '">' +
        '<div class="inv-item-row">' +
          '<div class="inv-item-info">' +
            '<span class="inv-item-title-line">' +
              '<strong class="inv-item-name">' + (itemIcon ? itemIcon + ' ' : '') + U.escapeHtml(def.name) + '</strong>' +
              (showWeights
                ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(lineW) + ' pt.</span>'
                : '') +
            '</span>' +
          '</div>' +
          '<div class="inv-item-actions">' +
            actionBtnHtml +
          '</div>' +
        '</div>' +
        '<span class="qty-corner-badge">' + S.formatNumber(qty) + '×</span>' +
      '</div>'
    );
  }

  function renderMissionComponentsSubsection() {
    var items = S.state.backpack.items || {};
    var keys = Object.keys(items);
    var showWeights = Boolean(S.uiState && S.uiState.missionShowWeights);
    var rows = '';
    var i, id, qty, def;
    for (i = 0; i < keys.length; i += 1) {
      id = keys[i];
      qty = S.toInt(items[id], 0);
      def = S.ITEMS[id];
      if (!def || qty <= 0 || def.category !== 'component') {
        continue;
      }
      rows += renderMissionItemRowHtml(id, qty, showWeights);
    }
    if (!rows) {
      return '<div class="inv-components-subsection"><p class="inv-ammo-empty">Nessun componente.</p></div>';
    }
    return '<div class="inv-components-subsection"><div class="inv-item-list">' + rows + '</div></div>';
  }

  function renderMissionBackpackItems() {
    var items = S.state.backpack.items || {};
    var keys = Object.keys(items);
    var showWeights = Boolean(S.uiState && S.uiState.missionShowWeights);
    var rows = '';
    var i, id, qty, def;
    for (i = 0; i < keys.length; i += 1) {
      id = keys[i];
      qty = S.toInt(items[id], 0);
      def = S.ITEMS[id];
      if (!def || qty <= 0 || def.category === 'component') {
        continue;
      }
      rows += renderMissionItemRowHtml(id, qty, showWeights);
    }
    if (!rows) {
      return '<p class="section-subtitle">Nessun oggetto nello Zaino.</p>';
    }
    return '<div class="inv-item-list">' + rows + '</div>';
  }

  function renderLastShotBox(lastShot) {
    if (!lastShot) {
      return '';
    }
    if (lastShot.hit) {
      return '<div class="last-shot-box last-shot-hit">🎯 Colpo a segno!</div>';
    }
    return '<div class="last-shot-box last-shot-miss">💨 Colpo mancato!</div>';
  }

  function getLastMissionRepeatInfo() {
    var ref = S.state.lastPlayedMission;
    if (!ref && S.state.lastMissionRecap) {
      ref = {
        planetId: S.state.lastMissionRecap.planetId,
        difficulty: S.state.lastMissionRecap.difficulty
      };
    }
    if (!ref) {
      return { hasLast: false, canRepeat: false, difficulty: 0, missionName: '', planetName: '', planetId: null };
    }
    var lastPlanet = S.PLANETS && S.PLANETS[ref.planetId] ? S.PLANETS[ref.planetId] : null;
    var lastDiff = S.toInt(ref.difficulty, 0);
    var lastMissionCfg = lastPlanet && lastPlanet.missions ? lastPlanet.missions[lastDiff] : null;
    if (!lastPlanet || !lastMissionCfg) {
      return { hasLast: false, canRepeat: false, difficulty: 0, missionName: '', planetName: '', planetId: null };
    }
    var samePlanet = ref.planetId === S.state.player.planetId;
    var unlocked = S.isMissionUnlocked(ref.planetId, lastDiff).unlocked;
    return {
      hasLast: true,
      canRepeat: Boolean(samePlanet && unlocked),
      difficulty: lastDiff,
      missionName: lastMissionCfg.name,
      planetName: lastPlanet.name,
      planetId: ref.planetId
    };
  }

  function renderAlienQueueHtml() {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active) {
      return '';
    }
    var qPlanetId = ms.planetId || (S.state.player && S.state.player.planetId) || 'earth';
    var qDiff = S.toInt(ms.selectedDifficulty, 0);
    var qPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(qPlanetId) : null;
    var qMissionCfg = qPlanet && qPlanet.missions ? qPlanet.missions[qDiff] : null;
    if (qMissionCfg && qMissionCfg.hideAlienQueue) {
      return '';
    }
    var q = Array.isArray(ms.queue) ? ms.queue : [];
    var vision = typeof S.getHelmetVisionRange === 'function' ? S.getHelmetVisionRange() : 3;
    var rifleStats = typeof S.getRifleCombatStats === 'function'
      ? S.getRifleCombatStats()
      : { equipped: false, effectiveMaxTargets: 0, maxTargets: 0, range: 0, dd: 0 };
    var targets = Array.isArray(ms.rifleTargetUids) ? ms.rifleTargetUids : [];
    var targetableMaxPos = rifleStats.equipped && rifleStats.effectiveMaxTargets > 0
      ? Math.min(vision, rifleStats.range)
      : 0;

    var slotsHtml = '';
    var i, pos, alien, def, isTargeted, canTarget, cls;
    for (i = 0; i < vision; i += 1) {
      pos = i + 1;
      alien = q[i] || null;
      if (!alien) {
        slotsHtml += (
          '<div class="alien-slot-card is-empty" aria-label="Slot ' + pos + ' vuoto">' +
            '<span class="alien-slot-pos">#' + pos + '</span>' +
            '<span class="alien-slot-empty-dash">—</span>' +
          '</div>'
        );
        continue;
      }
      def = typeof S.getAlienDef === 'function' ? S.getAlienDef(alien.id) : null;
      isTargeted = Boolean(alien.isMutant && targets.indexOf(alien.uid) !== -1);
      canTarget = Boolean(alien.isMutant && pos <= targetableMaxPos);
      cls = 'alien-slot-card';
      if (alien.isMutant) {
        cls += ' is-mutant';
      }
      if (isTargeted) {
        cls += ' is-targeted';
      }
      if (canTarget) {
        cls += ' is-targetable';
      }
      slotsHtml += (
        '<div class="' + cls + '"' +
          ' data-alien-uid="' + U.escapeHtml(alien.uid) + '"' +
          ' data-alien-pos="' + pos + '"' +
          (alien.isMutant ? ' data-alien-mutant="1"' : '') +
          (isTargeted ? ' data-alien-target-uid="' + U.escapeHtml(alien.uid) + '"' : '') +
          ' data-hover-entity="alien"' +
          ' data-hover-id="' + U.escapeHtml(alien.id) + '"' +
          ' data-hover-hp="' + S.toInt(alien.hp, 1) + '"' +
          ' data-hover-shield="' + S.toInt(alien.shield, 0) + '"' +
          ' data-hover-pos="' + pos + '"' +
          (isTargeted ? ' data-hover-targeted="1"' : '') +
        '>' +
          '<span class="alien-slot-pos">#' + pos + '</span>' +
          (isTargeted ? '<span class="alien-target-mark" title="Target Fucile (trascina su un altro mutato)">🎯</span>' : '') +
          '<img class="alien-slot-img" src="' + U.escapeHtml((def && def.iconPath) || 'assets/aliens/creep.png') + '" alt="' + U.escapeHtml((def && def.name) || alien.id) + '">' +
          '<span class="alien-slot-hp mono">' + U.icon('stats', 'hp') + S.formatNumber(alien.hp) + (alien.shield > 0 ? ' ' + U.icon('stats', 'shield') + S.formatNumber(alien.shield) : '') + '</span>' +
        '</div>'
      );
    }

    var metaRight = '👁️ Vista: <strong>' + S.formatNumber(vision) + '</strong>';
    if (rifleStats.equipped) {
      metaRight += ' · 🎯 Target: <strong>' + S.formatNumber(targets.length) + '/' + S.formatNumber(rifleStats.effectiveMaxTargets) + '</strong> (Range ' + S.formatNumber(rifleStats.range) + ')';
    }

    return (
      '<div class="alien-queue-box">' +
        '<div class="alien-queue-head">' +
          '<span class="alien-queue-title">👽 Coda Alieni</span>' +
          '<span class="alien-queue-meta">' + metaRight + '</span>' +
        '</div>' +
        '<div class="alien-queue-bar" style="grid-template-columns: repeat(' + vision + ', minmax(0, 1fr));">' +
          slotsHtml +
        '</div>' +
      '</div>'
    );
  }

  function clearAlienDragUi() {
    var els = document.querySelectorAll('.alien-slot-card.is-drop-over, .alien-slot-card.is-dragging-target');
    var i;
    for (i = 0; i < els.length; i += 1) {
      els[i].classList.remove('is-drop-over', 'is-dragging-target');
    }
  }

  function handleAlienQueuePointerDown(e) {
    var targetedCard = e.target.closest('.alien-slot-card.is-targeted[data-alien-target-uid]');
    if (!targetedCard) {
      return false;
    }
    if (typeof U.startPointerDrag !== 'function') {
      return false;
    }
    var fromUid = targetedCard.getAttribute('data-alien-target-uid');
    if (!fromUid) {
      return false;
    }
    var overUid = null;
    return U.startPointerDrag(e, {
      immediate: true,
      useGhost: false,
      bodyDragClass: false,
      checkPrimaryButton: false,
      allowTouch: true,
      suppressNextClick: false,
      onStart: function () {
        targetedCard.classList.add('is-dragging-target');
      },
      onMove: function (ev, el) {
        var slotCard = el && el.closest ? el.closest('.alien-slot-card.is-targetable[data-alien-uid]') : null;
        var prevOvers = document.querySelectorAll('.alien-slot-card.is-drop-over');
        var i;
        for (i = 0; i < prevOvers.length; i += 1) {
          prevOvers[i].classList.remove('is-drop-over');
        }
        if (slotCard && slotCard.getAttribute('data-alien-uid') !== fromUid) {
          slotCard.classList.add('is-drop-over');
          overUid = slotCard.getAttribute('data-alien-uid');
        } else {
          overUid = null;
        }
      },
      onDrop: function () {
        if (overUid && fromUid && overUid !== fromUid && typeof S.moveRifleTarget === 'function') {
          var mvRes = S.moveRifleTarget(fromUid, overUid);
          if (!mvRes.ok && mvRes.message) {
            U.showToast(mvRes.message, 'err');
          }
        }
      },
      onCleanup: function () {
        clearAlienDragUi();
      }
    });
  }

  function renderMissionTab(container) {
    var ms = S.state.mission;
    var planet = S.getPlanet(ms.planetId || S.state.player.planetId);

    // Stato attivo in missione: Combattimento a turni
    if (ms.active) {
      var mCfg = planet.missions[ms.selectedDifficulty];
      var bpUsed = S.getBackpackTotalWeight();
      var bpMax = S.state.backpack.maxWeight;
      var ammoLeft = S.state.backpack.ammo;
      var bpLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked('backpack');
      var bpDiscard = typeof U.isZoneDiscardMode === 'function' && U.isZoneDiscardMode('backpack');

      var lastShotHtml = renderLastShotBox(ms.lastShot);
      var alienQueueHtml = renderAlienQueueHtml();
      var animOn = true;
      var arenaMountHtml = animOn ? '<div id="combat-arena-mount"></div>' : '';
      var autoBarHtml = (!ms.completedReady && ammoLeft > 0 && typeof U.renderAutoFireBarHtml === 'function')
        ? U.renderAutoFireBarHtml()
        : '';
      var actionHtml = '';
      if (ms.completedReady) {
        actionHtml = (
          '<button type="button" class="btn btn-success btn-combat-big" id="btn-complete-mission">Completa Missione</button>' +
          lastShotHtml +
          alienQueueHtml +
          '<p class="section-subtitle notice-ok" style="margin-top:10px;">Tutti gli alieni sono stati eliminati!</p>'
        );
      } else if (ammoLeft > 0) {
        actionHtml = (
          '<button type="button" class="btn btn-primary btn-combat-big" id="btn-shoot-alien">SPARA</button>' +
          autoBarHtml +
          lastShotHtml +
          alienQueueHtml
        );
      } else {
        actionHtml = (
          lastShotHtml +
          alienQueueHtml +
          '<p class="section-subtitle notice-danger" style="margin-bottom:10px;"><strong>' + U.ammoIconHtml() + ' Munizioni esaurite!</strong> Usa un Caricatore nello Zaino oppure tenta la fuga d\'emergenza (tiro 1d20, serve almeno 18; in caso di successo perdi il ' + S.formatNumber((S.COMBAT_RULES && S.COMBAT_RULES.escapeExpLossPct) || 20) + '% dell\'EXP attuale, altrimenti subisci il contrattacco).</p>' +
          '<button type="button" class="btn btn-danger btn-combat-big" id="btn-escape-mission">FUGGI (Tira 1d20 — serve ≥ 18)</button>'
        );
      }

      container.innerHTML = (
        '<div class="combat-banner">' +
          '<div class="section-header" style="padding-bottom:6px;">' +
            '<div>' +
              '<h1 class="section-title">' + U.icon('tabs', 'mission') + ' ' + U.escapeHtml(planet.name) + ' · Difficoltà ' + ms.selectedDifficulty + ' — ' + U.escapeHtml(mCfg ? mCfg.name : '') + '</h1>' +
            '</div>' +
          '</div>' +
          '<div class="combat-counters">' +
            '<div class="combat-stat-box"><span class="combat-stat-label">' + U.icon('stats', 'turns') + ' Turni</span><span class="combat-stat-value">' + S.formatNumber(ms.turn) + '</span></div>' +
            '<div class="combat-stat-box combat-weather-box"' + (ms.weather && ms.weather.id ? ' data-hover-entity="weather" data-hover-id="' + U.escapeHtml(ms.weather.id) + '" data-hover-planet="' + U.escapeHtml(planet.id) + '"' : '') + '><span class="combat-stat-label">Meteo</span><span class="combat-stat-value combat-weather-val">' + U.escapeHtml(ms.weather && ms.weather.name ? ms.weather.name : '-') + '</span></div>' +
            '<div class="combat-stat-box"><span class="combat-stat-label">👽 Alieni Rimanenti</span><span class="combat-stat-value aliens-val">' + S.formatNumber(ms.aliensLeft) + ' / ' + S.formatNumber(ms.aliensTotal) + '</span></div>' +
            '<div class="combat-stat-box"><span class="combat-stat-label">Munizioni</span><span class="combat-stat-value">' + S.formatNumber(ammoLeft) + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="panel panel-highlight">' +
            '<div class="panel-title"><span>' + U.icon('modules', 'combat') + ' Azioni di Combattimento</span></div>' +
            arenaMountHtml +
            actionHtml +
          '</div>' +
          '<div class="panel inv-drop-zone" data-inv-zone="backpack">' +
            '<div class="panel-title">' +
              '<span>' + U.icon('modules', 'backpack') + ' Zaino</span>' +
              '<div class="mission-bp-controls">' +
                '<button type="button" class="inv-icon-toggle inv-ammo-toggle' + (S.uiState && S.uiState.missionShowAmmo ? ' active' : '') + '" data-toggle-mission-ammo="1" aria-pressed="' + (S.uiState && S.uiState.missionShowAmmo ? 'true' : 'false') + '" aria-label="Mostra o nascondi munizioni">' + U.ammoIconHtml() + '</button>' +
                '<button type="button" class="inv-icon-toggle inv-components-toggle' + (S.uiState && S.uiState.missionShowComponents ? ' active' : '') + '" data-toggle-mission-components="1" aria-pressed="' + (S.uiState && S.uiState.missionShowComponents ? 'true' : 'false') + '" aria-label="Mostra o nascondi componenti" title="Mostra/nascondi componenti">🔗</button>' +
                '<button type="button" class="inv-icon-toggle inv-weight-toggle' + (S.uiState && S.uiState.missionShowWeights ? ' active' : '') + '" data-toggle-mission-weights="1" aria-pressed="' + (S.uiState && S.uiState.missionShowWeights ? 'true' : 'false') + '" aria-label="Mostra o nascondi peso oggetti">' + U.weightIconHtml() + '</button>' +
                '<button type="button" class="inv-icon-toggle inv-lock-toggle' + (bpLocked ? ' active' : '') + '" data-toggle-lock-reorder="backpack" aria-pressed="' + (bpLocked ? 'true' : 'false') + '" aria-label="Blocca o sblocca riordino oggetti" title="' + (bpLocked ? 'Riordino bloccato' : 'Blocca riordino oggetti') + '">🔒</button>' +
                '<button type="button" class="inv-icon-toggle inv-discard-toggle' + (bpDiscard ? ' active' : '') + '" data-toggle-discard-mode="backpack" aria-pressed="' + (bpDiscard ? 'true' : 'false') + '" aria-label="Attiva o disattiva modalità scarto" title="' + (bpDiscard ? 'Modalità scarto attiva' : 'Modalità scarto') + '">🚮</button>' +
                (S.uiState && S.uiState.missionShowWeights
                  ? '<span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(bpUsed) + ' / ' + S.formatWeight(bpMax) + ' pt.</span>'
                  : '') +
              '</div>' +
            '</div>' +
            (S.uiState && S.uiState.missionShowAmmo && typeof U.renderAmmoSubsection === 'function'
              ? U.renderAmmoSubsection('backpack', Boolean(S.uiState.missionShowWeights), false)
              : '') +
            (S.uiState && S.uiState.missionShowComponents
              ? renderMissionComponentsSubsection()
              : '') +
            renderMissionBackpackItems() +
          '</div>' +
        '</div>' +
        (ms.selectedDifficulty >= 4
          ? '<p class="section-subtitle">Nota: le meccaniche speciali del Boss (Diff. 4) saranno completate nei prossimi aggiornamenti.</p>'
          : '') +
        '<div class="panel">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'equip') + ' Equipaggiamento</span></div>' +
          '<div class="grid-4">' +
            U.renderEquipSlotCard('helmet', false) +
            U.renderEquipSlotCard('suit', false) +
            U.renderEquipSlotCard('boots', false) +
            U.renderEquipSlotCard('rifle', false) +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-title"><span>Probabilità Drop Missione</span></div>' +
          U.renderDropPreviewList(mCfg, planet.id) +
        '</div>'
      );
      if (animOn && typeof U.mountCombatArena === 'function') {
        U.mountCombatArena();
      } else if (typeof U.unmountCombatArena === 'function') {
        U.unmountCombatArena();
      }
      return;
    }

    if (typeof U.unmountCombatArena === 'function') {
      U.unmountCombatArena();
    }

    // Stato fuori missione senza difficoltà selezionata
    var diff = ms.selectedDifficulty;
    if (!diff || diff <= 0 || !planet.missions[diff]) {
      var gs = S.state.globalScore;
      var gsTarget = S.GLOBAL_SCORE_TARGET;
      var rep = getLastMissionRepeatInfo();
      container.innerHTML = (
        '<div class="gs-reminder-bar">' +
          '<span class="gs-reminder-label">Global Score</span>' +
          '<span class="badge badge-cyan">' + S.formatNumber(gs.streak) + ' / ' + S.formatNumber(gsTarget) + '</span>' +
        '</div>' +
        '<div class="panel empty-state">' +
          '<h1 class="section-title">' + U.icon('tabs', 'mission') + ' Nessuna Missione Selezionata</h1>' +
          '<p class="section-subtitle">Sei attualmente attraccato sulla Nave Spaziale. Scegli una difficoltà disponibile dal tab <strong>' + U.icon('tabs', 'map') + ' Mappa</strong> per aprire il briefing operativo.</p>' +
          '<div class="empty-mission-actions">' +
            '<button type="button" class="btn btn-primary" data-nav-tab="map">' + U.icon('tabs', 'map') + ' Apri Mappa</button>' +
            '<div class="repeat-mission-wrap">' +
              '<button type="button" class="btn btn-primary" id="btn-repeat-last-mission"' + (rep.canRepeat ? '' : ' disabled') + '>Ripeti ultima missione</button>' +
              (rep.hasLast
                ? '<span class="repeat-mission-sub">Diff. ' + S.formatNumber(rep.difficulty) + ' — ' + U.escapeHtml(rep.missionName) + ' · ' + U.escapeHtml(rep.planetName) + '</span>'
                : '') +
            '</div>' +
          '</div>' +
        '</div>'
      );
      return;
    }

    // Briefing pre-missione
    var m = planet.missions[diff];

    container.innerHTML = (
      '<div class="combat-banner">' +
        '<div class="section-header" style="padding-bottom:6px;">' +
          '<div>' +
            '<h1 class="section-title">' + U.icon('tabs', 'mission') + ' ' + U.escapeHtml(planet.name) + ' · Difficoltà ' + diff + ' — ' + U.escapeHtml(m.name) + '</h1>' +
          '</div>' +
        '</div>' +
        '<div class="combat-counters">' +
          '<div class="combat-stat-box"><span class="combat-stat-label">' + U.icon('stats', 'turns') + ' Turni</span><span class="combat-stat-value">0</span></div>' +
          '<div class="combat-stat-box combat-weather-box" data-hover-entity="weather_briefing" data-hover-id="' + diff + '" data-hover-planet="' + U.escapeHtml(planet.id) + '"><span class="combat-stat-label">Meteo</span><span class="combat-stat-value combat-weather-val">?</span></div>' +
          '<div class="combat-stat-box"><span class="combat-stat-label">👽 Alieni Rimanenti</span><span class="combat-stat-value aliens-val">' + U.formatAliensRange(m) + '</span></div>' +
          '<div class="combat-stat-box"><span class="combat-stat-label">Munizioni</span><span class="combat-stat-value">' + S.formatNumber(S.state.backpack.ammo) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="panel panel-highlight">' +
          '<div class="panel-title"><span>Parametri Operativi</span></div>' +
          '<button type="button" class="btn btn-primary btn-combat-big" id="btn-start-mission">' + U.icon('tabs', 'mission') + ' Inizia Missione</button>' +
          '<div class="inv-item-list" style="margin-top:12px;">' +
            '<div class="inv-item-row"><span>👽 Alieni da abbattere</span><strong class="mono">' + U.formatAliensRange(m) + '</strong></div>' +
            '<div class="inv-item-row"><span>Danno base nemico</span><strong class="mono">' + S.formatNumber(m.enemyDamage) + ' / turno</strong></div>' +
            '<div class="inv-item-row"><span>' + U.creditsIconHtml() + ' Ricompensa base</span><strong class="mono val-credits">' + S.formatNumber(m.creditsReward) + ' Crediti</strong></div>' +
            '<div class="inv-item-row briefing-bp-row" data-hover-entity="inv_weight" data-hover-id="backpack"><span>' + U.icon('modules', 'backpack') + ' Zaino</span><button type="button" class="btn btn-primary btn-sm" id="btn-open-prep-backpack">Prepara ›</button></div>' +
            '<div class="inv-item-row"><span>' + U.ammoIconHtml() + ' Munizioni pronte</span><strong class="mono val-ammo">' + S.formatNumber(S.state.backpack.ammo) + '</strong></div>' +
          '</div>' +
          '<div class="briefing-cancel-row">' +
            '<button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-mission-ship">Annulla → ' + U.icon('tabs', 'ship') + ' Nave Spaziale</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-mission-map">Annulla → ' + U.icon('tabs', 'map') + ' Mappa</button>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-title"><span>Probabilità Drop Missione</span></div>' +
          U.renderDropPreviewList(m, planet.id) +
        '</div>' +
      '</div>' +
      (typeof U.renderStatusBarPanel === 'function' ? U.renderStatusBarPanel() : '') +
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('modules', 'equip') + ' Equipaggiamento per la missione</span></div>' +
        '<div class="grid-4">' +
          U.renderEquipSlotCard('helmet', false) +
          U.renderEquipSlotCard('suit', false) +
          U.renderEquipSlotCard('boots', false) +
          U.renderEquipSlotCard('rifle', false) +
        '</div>' +
      '</div>'
    );
  }

  function openDefeatModal(summary) {
    var body = (
      '<p class="section-subtitle notice-danger" style="margin-bottom:12px;">La tua Vita è scesa a zero durante <strong>' + U.escapeHtml(summary.missionName) + '</strong> su ' + U.escapeHtml(summary.planetName) + '.</p>' +
      '<div class="recap-summary-grid">' +
        '<div class="stat-row"><span class="stat-row-label">EXP persa (-' + S.formatNumber((S.COMBAT_RULES && S.COMBAT_RULES.deathExpLossPct) || 70) + '%)</span><span class="stat-row-val stat-val-danger">-' + S.formatNumber(summary.expLost) + '</span></div>' +
        '<div class="stat-row"><span class="stat-row-label">Crediti persi (-50%)</span><span class="stat-row-val stat-val-danger">-' + S.formatNumber(summary.creditsLost) + '</span></div>' +
        '<div class="stat-row"><span class="stat-row-label">Alieni abbattuti</span><span class="stat-row-val">' + S.formatNumber(summary.aliensKilled) + ' / ' + S.formatNumber(summary.aliensTotal) + '</span></div>' +
        '<div class="stat-row"><span class="stat-row-label">Stato rientro</span><span class="stat-row-val">' + S.formatNumber(summary.respawnHp) + ' Vita · 0 Scudo</span></div>' +
      '</div>' +
      '<p class="section-subtitle">Sei stato riportato d\'emergenza sulla tua Nave Spaziale.</p>'
    );
    U.openModal('Missione Fallita — Sei stato abbattuto', body);
  }

  function openEscapeModal(summary) {
    var body = (
      '<p class="section-subtitle notice-ok" style="margin-bottom:12px;">Tiro 1d20 riuscito con <strong>' + S.formatNumber(summary.roll) + ' / 20</strong>! Sei riuscito a sganciarti da <strong>' + U.escapeHtml(summary.missionName) + '</strong>.</p>' +
      '<div class="recap-summary-grid">' +
        '<div class="stat-row"><span class="stat-row-label">EXP persa (-' + S.formatNumber((S.COMBAT_RULES && S.COMBAT_RULES.escapeExpLossPct) || 20) + '%)</span><span class="stat-row-val stat-val-warn">-' + S.formatNumber(summary.expLost) + '</span></div>' +
        '<div class="stat-row"><span class="stat-row-label">' + U.icon('stats', 'turns') + ' Turno di fuga</span><span class="stat-row-val">' + S.formatNumber(summary.turn) + '</span></div>' +
      '</div>' +
      '<p class="section-subtitle">Sei rientrato sulla tua Nave Spaziale su ' + U.escapeHtml(summary.planetName) + '.</p>'
    );
    U.openModal('Fuga Riuscita', body);
  }

  function handleMissionClick(e) {
    var alienCardTap = e.target.closest('.alien-slot-card.is-targetable[data-alien-uid]');
    if (alienCardTap) {
      var tapUid = alienCardTap.getAttribute('data-alien-uid');
      if (tapUid && typeof S.toggleTapRifleTarget === 'function') {
        S.toggleTapRifleTarget(tapUid);
      }
      return true;
    }

    if (e.target.closest('#btn-open-prep-backpack')) {
      S.uiState.transferPicker = null;
      U.openModal('Preparazione ' + U.icon('modules', 'backpack') + ' Zaino', U.renderBackpackCargoSection(), {
        wide: true,
        kind: 'backpack_cargo'
      });
      return true;
    }

    var unlockDropBtn = e.target.closest('[data-unlock-drop]');
    if (unlockDropBtn) {
      var uParts = unlockDropBtn.getAttribute('data-unlock-drop').split('|');
      var unlockRes = S.unlockMissionDrop(uParts[0], S.toInt(uParts[1], 0), S.toInt(uParts[2], -1));
      if (!unlockRes.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(unlockDropBtn);
      }
      return true;
    }

    if (e.target.closest('#btn-repeat-last-mission')) {
      var repInfo = getLastMissionRepeatInfo();
      if (!repInfo.canRepeat) {
        return true;
      }
      var repSel = S.selectMission(repInfo.difficulty, true);
      if (!repSel.ok) {
        U.showToast(repSel.message, 'err');
      }
      return true;
    }

    if (e.target.closest('#btn-cancel-mission-ship')) {
      var cancelShipRes = S.cancelSelectedMission('ship');
      if (!cancelShipRes.ok) {
        U.showToast(cancelShipRes.message, 'err');
      }
      return true;
    }

    if (e.target.closest('#btn-cancel-mission-map')) {
      var cancelMapRes = S.cancelSelectedMission('map');
      if (!cancelMapRes.ok) {
        U.showToast(cancelMapRes.message, 'err');
      }
      return true;
    }

    if (e.target.closest('[data-toggle-mission-ammo]')) {
      S.uiState.missionShowAmmo = !Boolean(S.uiState.missionShowAmmo);
      U.renderActiveTab();
      return true;
    }

    if (e.target.closest('[data-toggle-mission-components]')) {
      S.uiState.missionShowComponents = !Boolean(S.uiState.missionShowComponents);
      U.renderActiveTab();
      return true;
    }

    if (e.target.closest('[data-toggle-mission-weights]')) {
      S.uiState.missionShowWeights = !Boolean(S.uiState.missionShowWeights);
      U.renderActiveTab();
      return true;
    }

    if (e.target.closest('#btn-start-mission')) {
      var startRes = S.startSelectedMission();
      if (!startRes.ok) {
        U.showToast(startRes.message, 'err');
      } else {
        var defAuto = (S.state.preferences && S.toInt(S.state.preferences.combatDefaultAutoSpeed, 0)) || 0;
        if ((defAuto === 700 || defAuto === 360) && typeof U.setCombatAutoSpeed === 'function') {
          U.setCombatAutoSpeed(defAuto, { skipImmediateShot: true });
        } else if (typeof U.stopCombatAutoFire === 'function') {
          U.stopCombatAutoFire(true);
        }
      }
      return true;
    }

    if (e.target.closest('#btn-shoot-alien')) {
      if (S.uiState && S.toInt(S.uiState.combatAutoSpeed, 0) > 0 && typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(false);
      }
      executeCombatShot();
      return true;
    }

    var autoBtn = e.target.closest('[data-combat-auto]');
    if (autoBtn && typeof U.setCombatAutoSpeed === 'function') {
      U.setCombatAutoSpeed(S.toInt(autoBtn.getAttribute('data-combat-auto'), 0));
      return true;
    }

    if (e.target.closest('#btn-escape-mission')) {
      if (typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(true);
      }
      var escRes = S.attemptEscape();
      if (!escRes.ok) {
        U.showToast(escRes.message, 'err');
      } else if (escRes.outcome === 'escaped') {
        openEscapeModal(escRes.summary);
      } else if (escRes.outcome === 'death') {
        openDefeatModal(escRes.summary);
      } else if (escRes.outcome === 'escape_failed') {
        U.showToast('Fuga fallita (1d20: ' + escRes.roll + ')! Subiti ' + escRes.damage + ' danni.', 'err');
        if (typeof U.flushPendingWeatherRecap === 'function') {
          U.flushPendingWeatherRecap();
        }
      }
      return true;
    }

    if (e.target.closest('#btn-complete-mission')) {
      if (typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(true);
      }
      var compRes = S.completeMission();
      if (!compRes.ok) {
        U.showToast(compRes.message, 'err');
      } else if (!compRes.skippedRecap) {
        S.uiState.pendingPostCleanseRecap = compRes.recap;
        if (typeof U.flushPendingWeatherRecap === 'function') {
          U.flushPendingWeatherRecap();
        } else {
          S.uiState.pendingPostCleanseRecap = null;
          U.openRecapModal(compRes.recap);
        }
      } else if (typeof U.flushPendingWeatherRecap === 'function') {
        U.flushPendingWeatherRecap();
      }
      return true;
    }

    return false;
  }

  function executeCombatShot() {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return { ok: false, message: 'Cutscene in corso.' };
    }
    var shootRes = S.shootAlien();
    if (!shootRes.ok) {
      if (typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(false);
      }
      U.showToast(shootRes.message, 'err');
      return shootRes;
    }
    if (shootRes.outcome === 'death') {
      if (typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(true);
      }
      openDefeatModal(shootRes.summary);
      return shootRes;
    }
    if (typeof U.playCombatShotFx === 'function') {
      U.playCombatShotFx(shootRes);
    }
    if (shootRes.leveledUp) {
      U.showToast('LEVEL UP! Raggiunto il Livello ' + shootRes.newLevel + '!', 'ok');
    }
    var hasCutsceneTrigger = (
      Array.isArray(shootRes.triggeredCutsceneIds) &&
      shootRes.triggeredCutsceneIds.length > 0 &&
      typeof U.enqueueCutscene === 'function'
    );
    if (shootRes.outcome === 'ready_complete' || S.state.backpack.ammo <= 0) {
      if (typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(true);
      }
    } else if (hasCutsceneTrigger) {
      if (typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(false);
      }
    } else if (
      ((typeof U.isBelowAutoStopHp === 'function' && U.isBelowAutoStopHp()) ||
        (typeof S.hasMutantWithinAutoStopRange === 'function' && S.hasMutantWithinAutoStopRange())) &&
      S.uiState &&
      S.toInt(S.uiState.combatAutoSpeed, 0) > 0
    ) {
      if (typeof U.stopCombatAutoFire === 'function') {
        U.stopCombatAutoFire(false);
      }
    }
    if (hasCutsceneTrigger) {
      var trigList = shootRes.triggeredCutsceneIds.slice();
      window.setTimeout(function () {
        var ci;
        for (ci = 0; ci < trigList.length; ci += 1) {
          U.enqueueCutscene(trigList[ci]);
        }
      }, 260);
    }
    if (typeof U.flushPendingWeatherRecap === 'function') {
      U.flushPendingWeatherRecap();
    }
    return shootRes;
  }

  U.renderMissionBackpackItems = renderMissionBackpackItems;
  U.renderLastShotBox = renderLastShotBox;
  U.renderMissionTab = renderMissionTab;
  U.executeCombatShot = executeCombatShot;
  U.openDefeatModal = openDefeatModal;
  U.openEscapeModal = openEscapeModal;
  U.handleMissionClick = handleMissionClick;
  U.handleAlienQueuePointerDown = handleAlienQueuePointerDown;
})();
