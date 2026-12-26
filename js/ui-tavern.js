// js/ui-tavern.js — UI modale Locanda Intergalattica (Proposta 1: Sala + Servizi + Dialogo + Almanacco)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function ensureTavernSession(planetId) {
    var pid = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    if (!S.uiState.tavernModal || S.uiState.tavernModal.planetId !== pid) {
      S.uiState.tavernModal = {
        planetId: pid,
        view: 'sala',
        selectedNpcId: 'locandiere',
        activeNpcId: null,
        dialogueText: '',
        dialogueMode: 'root',
        almanacPlanetId: pid,
        almanacIndex: 0,
        suitSteps: 1,
        helmetSteps: 1
      };
    }
    return S.uiState.tavernModal;
  }

  function buildTavernTitleHtml(session) {
    var pid = session.planetId;
    var cfg = typeof S.getTavernConfig === 'function' ? S.getTavernConfig(pid) : null;
    var tStatus = typeof S.getTavernTimeStatus === 'function' ? S.getTavernTimeStatus(pid) : { clockText: '--:--' };
    var present = typeof S.getPresentTavernNpcs === 'function' ? S.getPresentTavernNpcs(pid) : [];
    var all = typeof S.getTavernNpcsForPlanet === 'function' ? S.getTavernNpcsForPlanet(pid) : [];
    var almanacActive = session.view === 'almanac';

    return (
      '<span class="modal-title-main">🗣️ ' + U.escapeHtml(cfg ? cfg.name : 'Locanda Intergalattica') + '</span>' +
      '<span class="tavern-head-meta">' +
        '<span class="tavern-clock-pill mono" data-tavern-clock="1">🕐 ' + U.escapeHtml(tStatus.clockText) + '</span>' +
        '<span class="tavern-count-pill mono" title="Personaggi presenti / totali">👥 ' + S.formatNumber(present.length) + ' / ' + S.formatNumber(all.length) + '</span>' +
        '<button type="button" class="btn btn-sm ' + (almanacActive ? 'btn-primary' : 'btn-ghost') + '" data-tavern-view="' + (almanacActive ? 'sala' : 'almanac') + '">📒 Almanacco</button>' +
      '</span>'
    );
  }

  function renderRepairCardHtml(pid, slotKey, steps) {
    var prev = typeof S.getTavernRepairPreview === 'function' ? S.getTavernRepairPreview(pid, slotKey, steps) : null;
    if (!prev) {
      return '';
    }
    var icon = prev.slotIcon || (slotKey === 'suit' ? '🥋' : '👩‍🚀');
    var title = 'Ripara ' + (slotKey === 'suit' ? 'Tuta Spaziale' : 'Casco Spaziale');

    if (!prev.equipped) {
      return (
        '<div class="tavern-service-card" data-tavern-repair-card="' + U.escapeHtml(slotKey) + '">' +
          '<div class="tavern-service-head">' +
            '<strong>' + U.escapeHtml(icon + ' ' + title) + '</strong>' +
            '<span class="tavern-service-sub">Non equipaggiato</span>' +
          '</div>' +
          '<p class="tavern-service-desc">Equipaggia un oggetto nello slot ' + U.escapeHtml(prev.slotLabel) + ' per poterlo riparare.</p>' +
        '</div>'
      );
    }

    var curPct = prev.maxDd > 0 ? U.percentInt(prev.dd, prev.maxDd) : 0;
    var previewPct = prev.maxDd > 0 ? U.percentInt(prev.previewDd, prev.maxDd) : 0;
    var isFull = prev.missingDd <= 0;
    var canDec = prev.steps > 1;
    var canInc = prev.steps < prev.maxSteps;
    var costHtml = isFull
      ? '<span class="tavern-service-sub">Al massimo</span>'
      : ('<span class="tavern-cost-line">' +
          U.creditsIconHtml() + ' <strong>' + S.formatNumber(prev.costCredits) + '</strong>' +
          ' + ' + U.icon('stats', 'organics') + ' <strong>' + S.formatNumber(prev.costOrganics) + '</strong>' +
        '</span>');

    return (
      '<div class="tavern-service-card" data-tavern-repair-card="' + U.escapeHtml(slotKey) + '">' +
        '<div class="tavern-service-head">' +
          '<strong>' + U.escapeHtml(icon + ' ' + title) + '</strong>' +
          '<span class="tavern-dd-readout mono">' +
            S.formatNumber(prev.dd) +
            (isFull ? '' : ' → <span class="tavern-dd-preview-num">' + S.formatNumber(prev.previewDd) + '</span>') +
            ' / ' + S.formatNumber(prev.maxDd) + ' ' + U.ddIconHtml() +
          '</span>' +
        '</div>' +
        '<div class="tavern-dd-bar" aria-label="Anteprima durabilità">' +
          '<div class="tavern-dd-fill-preview" style="width:' + previewPct + '%"></div>' +
          '<div class="tavern-dd-fill-current" style="width:' + curPct + '%"></div>' +
        '</div>' +
        (isFull
          ? '<div class="tavern-service-foot">' + costHtml + '<button type="button" class="btn btn-sm" disabled>Ripara</button></div>'
          : (
              '<div class="tavern-repair-controls">' +
                '<div class="tavern-stepper">' +
                  '<button type="button" class="btn btn-sm btn-ghost tavern-step-btn" data-tavern-rep-step="' + slotKey + '|-1"' + (canDec ? '' : ' disabled') + '>−</button>' +
                  '<span class="tavern-step-label mono">+' + S.formatNumber(prev.addedDd) + ' ' + U.ddIconHtml() + '</span>' +
                  '<button type="button" class="btn btn-sm btn-ghost tavern-step-btn" data-tavern-rep-step="' + slotKey + '|1"' + (canInc ? '' : ' disabled') + '>+</button>' +
                '</div>' +
                '<div class="tavern-service-foot-inline">' +
                  costHtml +
                  '<button type="button" class="btn btn-sm btn-primary" data-tavern-buy-repair="' + slotKey + '"' + (prev.canAfford ? '' : ' disabled') + '>Ripara</button>' +
                '</div>' +
              '</div>'
            )) +
      '</div>'
    );
  }

  function renderSalaViewHtml(session) {
    var pid = session.planetId;
    var cfg = S.getTavernConfig(pid);
    var p = S.state.player;
    var lv = S.getLevelData(p.level);
    var present = S.getPresentTavernNpcs(pid);

    if (present.length > 0) {
      var found = false;
      var k;
      for (k = 0; k < present.length; k += 1) {
        if (present[k].id === session.selectedNpcId) {
          found = true;
          break;
        }
      }
      if (!found) {
        session.selectedNpcId = present[0].id;
      }
    }

    var salaListHtml = '';
    if (present.length === 0) {
      salaListHtml = '<div class="tavern-empty">Nessuno presente al momento (la Locanda è chiusa dalle 00:01 alle 05:59).</div>';
    } else {
      var i, npc, met, isSel;
      for (i = 0; i < present.length; i += 1) {
        npc = present[i];
        met = S.isNpcMet(pid, npc.id);
        isSel = session.selectedNpcId === npc.id;
        salaListHtml += (
          '<button type="button" class="tavern-npc-row' + (isSel ? ' is-selected' : '') + '" data-tavern-select-npc="' + U.escapeHtml(npc.id) + '">' +
            '<span class="tavern-npc-tick' + (met ? ' is-met' : '') + '" aria-label="' + (met ? 'Già incontrato' : 'Mai incontrato') + '">' + (met ? '✓' : '') + '</span>' +
            '<img class="tavern-npc-thumb" src="' + U.escapeHtml(npc.portrait) + '" alt="' + U.escapeHtml(npc.name) + '">' +
            '<span class="tavern-npc-name">' + U.escapeHtml(npc.name) + '</span>' +
          '</button>'
        );
      }
    }

    var isFreeDrink = typeof S.isTavernDrinkFree === 'function' && S.isTavernDrinkFree(pid);
    var drinkCost = cfg ? S.toInt(cfg.drinkCostCredits, 150) : 150;
    var effBlocked = typeof S.canConsumeEffervescent === 'function' && !S.canConsumeEffervescent();
    var canAffordDrink = isFreeDrink || S.toInt(p.credits, 0) >= drinkCost;
    var drinkDisabled = effBlocked || !canAffordDrink || Boolean(S.state.mission && S.state.mission.active);
    var drinkCostLabel = isFreeDrink
      ? '<span class="tavern-free-label">offerto da Jimmy</span>'
      : ('<span class="tavern-cost-line">' + U.creditsIconHtml() + ' <strong>' + S.formatNumber(drinkCost) + '</strong></span>');

    return (
      '<div class="tavern-resource-bar">' +
        '<span class="tavern-res-item">' + U.creditsIconHtml() + ' Crediti: <strong class="mono">' + S.formatNumber(p.credits) + '</strong></span>' +
        '<span class="tavern-res-item">' + U.icon('stats', 'organics') + ' Composto Organico: <strong class="mono">' + S.formatNumber(p.organics || 0) + '</strong></span>' +
      '</div>' +
      '<div class="tavern-sala-grid">' +
        '<div class="tavern-left-col">' +
          '<div class="tavern-photo-wrap">' +
            '<img class="tavern-photo" src="' + U.escapeHtml(cfg ? cfg.photoPath : 'assets/locations/locanda_earth.jpg') + '" alt="Locanda Intergalattica">' +
          '</div>' +
          '<div class="tavern-section-head">' +
            '<h3 class="tavern-subheading">Sala</h3>' +
          '</div>' +
          '<div class="tavern-sala-list">' + salaListHtml + '</div>' +
          '<div class="tavern-converse-row">' +
            '<button type="button" class="btn btn-primary" data-tavern-converse="1"' + (present.length === 0 ? ' disabled' : '') + '>🗣️ Conversa</button>' +
          '</div>' +
        '</div>' +
        '<div class="tavern-right-col">' +
          '<div class="tavern-section-head">' +
            '<h3 class="tavern-subheading">Servizi Locanda</h3>' +
          '</div>' +
          '<div class="tavern-services-stack">' +
            '<div class="tavern-service-card">' +
              '<div class="tavern-service-head">' +
                '<strong>🍸 Fatti un drink</strong>' +
                '<span class="tavern-vitals-inline mono">' + U.icon('stats', 'hp') + ' ' + S.formatNumber(p.hp) + '/' + S.formatNumber(lv.maxHp) + ' · ' + U.icon('stats', 'shield') + ' ' + S.formatNumber(p.shield) + '/' + S.formatNumber(lv.maxShield) + '</span>' +
              '</div>' +
              '<p class="tavern-service-desc">Ripristina il 100% della ❤️ Vita. Ottieni gli status <em>Riposato</em> ed <em>Effervescenza</em>.</p>' +
              (effBlocked ? '<p class="tavern-warn-note">Bloccato: lo status <em>Effervescenza</em> è attualmente attivo.</p>' : '') +
              '<div class="tavern-service-foot">' +
                drinkCostLabel +
                '<button type="button" class="btn btn-sm btn-primary" data-tavern-buy-drink="1"' + (drinkDisabled ? ' disabled' : '') + '>Fatti un drink</button>' +
              '</div>' +
            '</div>' +
            renderRepairCardHtml(pid, 'suit', session.suitSteps) +
            renderRepairCardHtml(pid, 'helmet', session.helmetSteps) +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderDialogueButtonsHtml(session, npc) {
    var pid = session.planetId;
    var cfg = S.getTavernConfig(pid);
    var p = S.state.player;
    var html = '';

    if (npc.id === 'locandiere' && cfg && Array.isArray(cfg.secrets)) {
      html += '<button type="button" class="btn btn-ghost tavern-choice-btn" data-tavern-locandiere-chat="1">💬 Chiacchiera</button>';
      var i, sec, owned, reqMet, canAfford, label;
      for (i = 0; i < cfg.secrets.length; i += 1) {
        sec = cfg.secrets[i];
        owned = S.hasStoryFlag(sec.flag);
        reqMet = !sec.requiresFlag || S.hasStoryFlag(sec.requiresFlag);
        canAfford = S.toInt(p.credits, 0) >= S.toInt(sec.costCredits, 0);
        if (owned) {
          label = '✓ ' + sec.label + ' — Rileggi';
          html += '<button type="button" class="btn btn-ghost tavern-choice-btn is-owned" data-tavern-secret="' + sec.idx + '">' + U.escapeHtml(label) + '</button>';
        } else if (!reqMet) {
          html += '<button type="button" class="btn btn-ghost tavern-choice-btn" disabled>🔒 ' + U.escapeHtml(sec.label) + ' (ascolta prima il precedente)</button>';
        } else {
          html += (
            '<button type="button" class="btn btn-primary tavern-choice-btn" data-tavern-secret="' + sec.idx + '"' + (canAfford ? '' : ' disabled') + '>' +
              '<span>🔑 ' + U.escapeHtml(sec.label) + '</span>' +
              '<span class="tavern-btn-cost">' + U.creditsIconHtml() + ' ' + S.formatNumber(sec.costCredits) + '</span>' +
            '</button>'
          );
        }
      }
      return html;
    }

    if (npc.id === 'alfredo') {
      var truthDone = S.hasStoryFlag('earth_bernice_choice_truth');
      var lieDone = S.hasStoryFlag('earth_bernice_choice_lie');
      if (!truthDone && !lieDone && !S.hasStoryFlag('earth_alfredo_confessed')) {
        html += '<button type="button" class="btn btn-primary tavern-choice-btn" data-tavern-alfredo-confess="1">' + U.escapeHtml(npc.confessChoiceLabel) + '</button>';
      }
      return html;
    }

    if (npc.id === 'bernice') {
      var confessed = S.hasStoryFlag('earth_alfredo_confessed');
      var bTruth = S.hasStoryFlag('earth_bernice_choice_truth');
      var bLie = S.hasStoryFlag('earth_bernice_choice_lie');
      if (confessed && !bTruth && !bLie) {
        html += '<button type="button" class="btn btn-primary tavern-choice-btn" data-tavern-bernice-choice="truth">' + U.escapeHtml(npc.truthChoiceLabel) + '</button>';
        html += '<button type="button" class="btn btn-primary tavern-choice-btn" data-tavern-bernice-choice="lie">' + U.escapeHtml(npc.lieChoiceLabel) + '</button>';
      } else if (!confessed && session.dialogueMode === 'root') {
        html += '<button type="button" class="btn btn-ghost tavern-choice-btn" data-tavern-bernice-default="1">' + U.escapeHtml(npc.defaultChoiceLabel) + '</button>';
      }
      return html;
    }

    if (Array.isArray(npc.choices) && npc.choices.length > 0 && session.dialogueMode === 'root') {
      var cIdx, ch;
      for (cIdx = 0; cIdx < npc.choices.length; cIdx += 1) {
        ch = npc.choices[cIdx];
        html += '<button type="button" class="btn btn-primary tavern-choice-btn" data-tavern-choice="' + U.escapeHtml(ch.id) + '">' + U.escapeHtml(ch.label) + '</button>';
      }
    }

    return html;
  }

  function renderDialogueViewHtml(session) {
    var npc = S.getTavernNpc(session.planetId, session.activeNpcId || session.selectedNpcId);
    if (!npc) {
      session.view = 'sala';
      return renderSalaViewHtml(session);
    }
    var p = S.state.player;
    var text = S.formatNpcText(session.dialogueText || npc.greeting);
    var buttonsHtml = renderDialogueButtonsHtml(session, npc);

    return (
      '<div class="tavern-subview-bar">' +
        '<button type="button" class="btn btn-sm btn-ghost" data-tavern-view="sala">← Torna alla Sala</button>' +
        '<span class="tavern-subview-title">🗣️ Conversazione con: <strong>' + U.escapeHtml(npc.name) + '</strong></span>' +
        '<span class="tavern-res-item" data-dialogue-credits="1">' + U.creditsIconHtml() + ' <strong class="mono">' + S.formatNumber(p.credits) + '</strong></span>' +
      '</div>' +
      '<div class="tavern-dialogue-layout" data-dialogue-npc="' + U.escapeHtml(npc.id) + '">' +
        '<div class="tavern-portrait-frame">' +
          '<img class="tavern-dialogue-portrait" src="' + U.escapeHtml(npc.portrait) + '" alt="' + U.escapeHtml(npc.name) + '">' +
          '<div class="tavern-portrait-name">' + U.escapeHtml(npc.name) + '</div>' +
          '<div class="tavern-portrait-role">' + U.escapeHtml(npc.role) + '</div>' +
        '</div>' +
        '<div class="tavern-dialogue-main">' +
          '<div class="tavern-dialogue-box">' +
            '<p class="tavern-dialogue-text">"' + U.escapeHtml(text) + '"</p>' +
          '</div>' +
          '<div class="tavern-choices-stack">' + buttonsHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderAlmanacViewHtml(session) {
    var planetIds = Object.keys(S.TAVERN_NPCS || { earth: [] });
    if (planetIds.indexOf(session.almanacPlanetId) === -1) {
      session.almanacPlanetId = planetIds[0] || 'earth';
    }
    var summary = S.getAlmanacPlanetSummary(session.almanacPlanetId);
    var total = summary.entries.length;
    if (total > 0) {
      session.almanacIndex = ((session.almanacIndex % total) + total) % total;
    } else {
      session.almanacIndex = 0;
    }

    var pillsHtml = '';
    var i, pid, pName;
    for (i = 0; i < planetIds.length; i += 1) {
      pid = planetIds[i];
      pName = (S.PLANETS && S.PLANETS[pid] && S.PLANETS[pid].name) || pid;
      pillsHtml += (
        '<button type="button" class="btn btn-sm ' + (pid === session.almanacPlanetId ? 'btn-primary' : 'btn-ghost') + '" data-almanac-planet="' + U.escapeHtml(pid) + '">' +
          U.icon('stats', 'planet') + ' ' + U.escapeHtml(pName) +
        '</button>'
      );
    }

    var cardHtml = '<div class="tavern-empty">Nessun personaggio registrato.</div>';
    var dotsHtml = '';
    if (total > 0) {
      var entry = summary.entries[session.almanacIndex];
      var factsHtml = '';
      var fIdx, f;
      for (fIdx = 0; fIdx < entry.facts.length; fIdx += 1) {
        f = entry.facts[fIdx];
        if (f.unlocked) {
          factsHtml += '<li>' + U.escapeHtml(f.text) + '</li>';
        } else {
          factsHtml += '<li class="is-locked">[Informazione non ancora scoperta]</li>';
        }
      }
      cardHtml = (
        '<div class="tavern-almanac-card">' +
          '<div class="tavern-almanac-portrait-col">' +
            (entry.met
              ? '<img class="tavern-almanac-portrait" src="' + U.escapeHtml(entry.portrait) + '" alt="' + U.escapeHtml(entry.name) + '">'
              : '<div class="tavern-almanac-unknown" aria-hidden="true">?</div>') +
          '</div>' +
          '<div class="tavern-almanac-info-col">' +
            '<div class="tavern-almanac-card-head">' +
              '<h4>' + U.escapeHtml(entry.met ? entry.name : '???') + '</h4>' +
              '<span class="tavern-almanac-sched">' + U.escapeHtml(entry.met ? entry.scheduleLabel : 'Fascia sconosciuta') + '</span>' +
            '</div>' +
            '<p class="tavern-almanac-role">' + U.escapeHtml(entry.met ? entry.role : 'Personaggio ancora da incontrare') + '</p>' +
            '<ul class="tavern-almanac-facts">' + factsHtml + '</ul>' +
          '</div>' +
        '</div>'
      );

      for (i = 0; i < total; i += 1) {
        var dotEntry = summary.entries[i];
        dotsHtml += (
          '<button type="button" class="tavern-almanac-dot' +
            (i === session.almanacIndex ? ' is-current' : '') +
            (dotEntry.met ? ' is-met' : '') +
          '" data-almanac-dot="' + i + '" aria-label="Personaggio ' + (i + 1) + '"></button>'
        );
      }
    }

    return (
      '<div class="tavern-subview-bar">' +
        '<button type="button" class="btn btn-sm btn-ghost" data-tavern-view="sala">← Torna alla Sala</button>' +
        '<span class="tavern-subview-title">📒 <strong>Almanacco delle Avventure</strong></span>' +
        '<span class="tavern-res-item mono">Incontrati: ' + S.formatNumber(summary.metCount) + ' / ' + S.formatNumber(summary.totalNpcs) + '</span>' +
      '</div>' +
      '<div class="tavern-almanac-top">' +
        '<div class="tavern-almanac-planets">' + pillsHtml + '</div>' +
        '<div class="tavern-almanac-progress">' +
          '<div class="tavern-almanac-prog-head">' +
            '<span>Completamento informazioni ' + U.escapeHtml(summary.planetName) + '</span>' +
            '<strong class="mono">' + S.formatNumber(summary.completionPct) + '%</strong>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill fill-exp" style="width:' + summary.completionPct + '%"></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="tavern-almanac-carousel">' +
        '<button type="button" class="btn btn-ghost tavern-carousel-btn" data-almanac-shift="-1" aria-label="Personaggio precedente"' + (total > 1 ? '' : ' disabled') + '>◀</button>' +
        cardHtml +
        '<button type="button" class="btn btn-ghost tavern-carousel-btn" data-almanac-shift="1" aria-label="Personaggio successivo"' + (total > 1 ? '' : ' disabled') + '>▶</button>' +
      '</div>' +
      '<div class="tavern-almanac-dots">' +
        dotsHtml +
        (total > 0 ? '<span class="tavern-almanac-counter mono">(' + (session.almanacIndex + 1) + ' / ' + total + ')</span>' : '') +
      '</div>'
    );
  }

  function renderTavernBodyHtml(session) {
    var inner = '';
    if (session.view === 'dialogue') {
      inner = renderDialogueViewHtml(session);
    } else if (session.view === 'almanac') {
      inner = renderAlmanacViewHtml(session);
    } else {
      inner = renderSalaViewHtml(session);
    }
    return '<div class="tavern-view-stage tavern-view-' + U.escapeHtml(session.view) + '">' + inner + '</div>';
  }

  function openTavernModal(planetId) {
    S.uiState.tavernModal = null;
    var session = ensureTavernSession(planetId);
    U.openModal('', renderTavernBodyHtml(session), {
      kind: 'location_locanda',
      size: 'xl',
      titleHtml: buildTavernTitleHtml(session)
    });
  }

  function patchDialogueViewInPlace(session) {
    var npc = S.getTavernNpc(session.planetId, session.activeNpcId || session.selectedNpcId);
    var layoutEl = document.querySelector('.tavern-dialogue-layout[data-dialogue-npc]');
    if (!npc || !layoutEl || layoutEl.getAttribute('data-dialogue-npc') !== npc.id) {
      refreshTavernModal();
      return;
    }
    var textEl = layoutEl.querySelector('.tavern-dialogue-text');
    if (textEl) {
      textEl.textContent = '"' + S.formatNpcText(session.dialogueText || npc.greeting) + '"';
    }
    var choicesEl = layoutEl.querySelector('.tavern-choices-stack');
    if (choicesEl) {
      choicesEl.innerHTML = renderDialogueButtonsHtml(session, npc);
    }
    var credEl = document.querySelector('[data-dialogue-credits]');
    if (credEl) {
      credEl.innerHTML = U.creditsIconHtml() + ' <strong class="mono">' + S.formatNumber(S.state.player.credits) + '</strong>';
    }
  }

  function refreshTavernModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_locanda') {
      return;
    }
    var session = ensureTavernSession(S.uiState.tavernModal && S.uiState.tavernModal.planetId);
    var titleEl = document.getElementById('modal-title');
    var bodyEl = document.getElementById('modal-body');
    if (titleEl) {
      var nextTitle = buildTavernTitleHtml(session);
      if (titleEl.innerHTML !== nextTitle) {
        titleEl.innerHTML = nextTitle;
      }
    }
    if (bodyEl) {
      var prevSalaList = bodyEl.querySelector('.tavern-sala-list');
      var prevSalaScroll = prevSalaList ? prevSalaList.scrollTop : 0;
      var prevBodyScroll = bodyEl.scrollTop;
      bodyEl.innerHTML = renderTavernBodyHtml(session);
      var nextSalaList = bodyEl.querySelector('.tavern-sala-list');
      if (nextSalaList) {
        nextSalaList.scrollTop = prevSalaScroll;
      }
      bodyEl.scrollTop = prevBodyScroll;
    }
  }

  function openNpcDialogue(session, npcId) {
    var pid = session.planetId;
    var npc = S.getTavernNpc(pid, npcId);
    if (!npc) {
      return;
    }
    var meetRes = S.markNpcMet(pid, npcId);
    session.selectedNpcId = npc.id;
    session.activeNpcId = npc.id;
    session.view = 'dialogue';
    session.dialogueMode = 'root';

    if (npc.id === 'jimmy_jr') {
      session.dialogueText = (meetRes && meetRes.firstTime) ? npc.greeting : (npc.greetingRepeat || npc.greeting);
    } else if (npc.id === 'alfredo') {
      if (S.hasStoryFlag('earth_bernice_choice_truth')) {
        session.dialogueText = npc.postTruthReply;
        session.dialogueMode = 'epilogue';
        S.unlockNpcDialogueFact('earth_alfredo_epilogue');
      } else if (S.hasStoryFlag('earth_bernice_choice_lie')) {
        session.dialogueText = npc.postLieReply;
        session.dialogueMode = 'epilogue';
        S.unlockNpcDialogueFact('earth_alfredo_epilogue');
      } else if (S.hasStoryFlag('earth_alfredo_confessed')) {
        session.dialogueText = npc.confessReply;
        session.dialogueMode = 'alfredo_confess';
      } else {
        session.dialogueText = npc.greeting;
      }
    } else if (npc.id === 'bernice') {
      if (S.hasStoryFlag('earth_bernice_choice_truth')) {
        session.dialogueText = npc.postTruthReply;
        session.dialogueMode = 'epilogue';
        S.unlockNpcDialogueFact('earth_bernice_epilogue');
      } else if (S.hasStoryFlag('earth_bernice_choice_lie')) {
        session.dialogueText = npc.postLieReply;
        session.dialogueMode = 'epilogue';
        S.unlockNpcDialogueFact('earth_bernice_epilogue');
      } else {
        session.dialogueText = npc.greeting;
      }
    } else {
      session.dialogueText = npc.greeting;
    }
    refreshTavernModal();
  }

  function handleTavernModalClick(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_locanda') {
      return false;
    }
    var session = ensureTavernSession(S.uiState.tavernModal && S.uiState.tavernModal.planetId);

    var viewBtn = e.target.closest('[data-tavern-view]');
    if (viewBtn) {
      session.view = viewBtn.getAttribute('data-tavern-view') || 'sala';
      if (session.view === 'almanac') {
        session.almanacPlanetId = session.planetId;
      }
      refreshTavernModal();
      return true;
    }

    var selNpcBtn = e.target.closest('[data-tavern-select-npc]');
    if (selNpcBtn) {
      var nextNpcId = selNpcBtn.getAttribute('data-tavern-select-npc');
      session.selectedNpcId = nextNpcId;
      var salaRows = document.querySelectorAll('.tavern-npc-row[data-tavern-select-npc]');
      var srIdx;
      for (srIdx = 0; srIdx < salaRows.length; srIdx += 1) {
        salaRows[srIdx].classList.toggle('is-selected', salaRows[srIdx].getAttribute('data-tavern-select-npc') === nextNpcId);
      }
      return true;
    }

    if (e.target.closest('[data-tavern-converse]')) {
      openNpcDialogue(session, session.selectedNpcId);
      return true;
    }

    if (e.target.closest('[data-tavern-buy-drink]')) {
      var drRes = S.buyTavernDrink(session.planetId);
      U.showToast(drRes.message, drRes.ok ? 'ok' : 'err');
      refreshTavernModal();
      return true;
    }

    var stepBtn = e.target.closest('[data-tavern-rep-step]');
    if (stepBtn) {
      var sp = stepBtn.getAttribute('data-tavern-rep-step').split('|');
      var slotKey = sp[0];
      var delta = S.toInt(sp[1], 0);
      var key = slotKey === 'suit' ? 'suitSteps' : 'helmetSteps';
      var prev = S.getTavernRepairPreview(session.planetId, slotKey, session[key]);
      if (prev && prev.maxSteps > 0) {
        session[key] = S.clampInt(session[key] + delta, 1, prev.maxSteps, 1);
      }
      var repCardEl = document.querySelector('[data-tavern-repair-card="' + slotKey + '"]');
      if (repCardEl) {
        repCardEl.outerHTML = renderRepairCardHtml(session.planetId, slotKey, session[key]);
      } else {
        refreshTavernModal();
      }
      return true;
    }

    var buyRepBtn = e.target.closest('[data-tavern-buy-repair]');
    if (buyRepBtn) {
      var repSlot = buyRepBtn.getAttribute('data-tavern-buy-repair');
      var repKey = repSlot === 'suit' ? 'suitSteps' : 'helmetSteps';
      var repRes = S.buyTavernRepair(session.planetId, repSlot, session[repKey]);
      if (repRes.ok) {
        session[repKey] = 1;
      }
      U.showToast(repRes.message, repRes.ok ? 'ok' : 'err');
      refreshTavernModal();
      return true;
    }

    if (e.target.closest('[data-tavern-locandiere-chat]')) {
      var locNpc = S.getTavernNpc(session.planetId, 'locandiere');
      if (locNpc) {
        session.dialogueText = locNpc.chatReply;
        session.dialogueMode = 'chat';
        patchDialogueViewInPlace(session);
      }
      return true;
    }

    var secBtn = e.target.closest('[data-tavern-secret]');
    if (secBtn) {
      var sIdx = S.toInt(secBtn.getAttribute('data-tavern-secret'), 0);
      var sRes = S.buyLocandiereSecret(session.planetId, sIdx);
      if (sRes.ok && sRes.secret) {
        session.dialogueText = sRes.secret.text;
        session.dialogueMode = 'secret_' + sIdx;
        if (!sRes.alreadyOwned) {
          U.showToast(
            sRes.unlockedDiff4
              ? 'Nuova missione sbloccata: Nido del Leviatano (Difficoltà 4)!'
              : ('Hai scoperto: ' + sRes.secret.label),
            'ok'
          );
        }
      } else {
        U.showToast(sRes.message || 'Impossibile ascoltare il segreto.', 'err');
      }
      patchDialogueViewInPlace(session);
      return true;
    }

    if (e.target.closest('[data-tavern-alfredo-confess]')) {
      var alNpc = S.getTavernNpc(session.planetId, 'alfredo');
      if (alNpc) {
        S.recordAlfredoConfession();
        session.dialogueText = alNpc.confessReply;
        session.dialogueMode = 'alfredo_confess';
        patchDialogueViewInPlace(session);
      }
      return true;
    }

    if (e.target.closest('[data-tavern-bernice-default]')) {
      var beNpcDef = S.getTavernNpc(session.planetId, 'bernice');
      if (beNpcDef) {
        session.dialogueText = beNpcDef.defaultReply;
        session.dialogueMode = 'replied';
        patchDialogueViewInPlace(session);
      }
      return true;
    }

    var beChoiceBtn = e.target.closest('[data-tavern-bernice-choice]');
    if (beChoiceBtn) {
      var choice = beChoiceBtn.getAttribute('data-tavern-bernice-choice');
      var beNpc = S.getTavernNpc(session.planetId, 'bernice');
      var bcRes = S.setBerniceChoice(choice);
      if (bcRes.ok && beNpc) {
        session.dialogueText = choice === 'truth' ? beNpc.truthReply : beNpc.lieReply;
        session.dialogueMode = 'epilogue';
        patchDialogueViewInPlace(session);
      } else if (bcRes.message) {
        U.showToast(bcRes.message, 'err');
      }
      return true;
    }

    var genChoiceBtn = e.target.closest('[data-tavern-choice]');
    if (genChoiceBtn) {
      var cid = genChoiceBtn.getAttribute('data-tavern-choice');
      var curNpc = S.getTavernNpc(session.planetId, session.activeNpcId);
      if (curNpc && Array.isArray(curNpc.choices)) {
        var ci;
        for (ci = 0; ci < curNpc.choices.length; ci += 1) {
          if (curNpc.choices[ci].id === cid) {
            if (curNpc.choices[ci].factId) {
              S.unlockNpcDialogueFact(curNpc.choices[ci].factId);
            }
            session.dialogueText = curNpc.choices[ci].reply;
            session.dialogueMode = 'replied';
            patchDialogueViewInPlace(session);
            break;
          }
        }
      }
      return true;
    }

    var almPlanetBtn = e.target.closest('[data-almanac-planet]');
    if (almPlanetBtn) {
      session.almanacPlanetId = almPlanetBtn.getAttribute('data-almanac-planet') || 'earth';
      session.almanacIndex = 0;
      refreshTavernModal();
      return true;
    }

    var almShiftBtn = e.target.closest('[data-almanac-shift]');
    if (almShiftBtn) {
      var shift = S.toInt(almShiftBtn.getAttribute('data-almanac-shift'), 0);
      session.almanacIndex += shift;
      refreshTavernModal();
      return true;
    }

    var almDotBtn = e.target.closest('[data-almanac-dot]');
    if (almDotBtn) {
      session.almanacIndex = S.toInt(almDotBtn.getAttribute('data-almanac-dot'), 0);
      refreshTavernModal();
      return true;
    }

    return false;
  }

  U.openTavernModal = openTavernModal;
  U.refreshTavernModal = refreshTavernModal;
  U.handleTavernModalClick = handleTavernModalClick;
})();
