// js/ui-options.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function formatCloudTime(tsMs) {
    if (!tsMs) {
      return '';
    }
    var d = new Date(tsMs);
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    var ss = String(d.getSeconds()).padStart(2, '0');
    return hh + ':' + mm + ':' + ss;
  }

  function renderCloudAccountPanel() {
    var cs = S.cloudState || {};
    var signedIn = typeof S.isCloudSignedIn === 'function' && S.isCloudSignedIn();

    if (signedIn) {
      var timeStr = formatCloudTime(cs.lastSavedAt);
      var statusLine = cs.saving
        ? 'Sincronizzazione Cloud in corso...'
        : (timeStr
            ? 'Ultimo salvataggio Cloud: ' + timeStr + ' · Salvataggio automatico attivo a fine missione, sconfitta/fuga, cambio Nickname e import codice.'
            : 'Salvataggio automatico attivo a fine missione, sconfitta/fuga, cambio Nickname e import codice.');

      return (
        '<div class="panel panel-highlight cloud-panel">' +
          '<div class="panel-title">' +
            '<span>☁️ Account &amp; Salvataggio Cloud</span>' +
            '<span class="badge badge-ok">Connesso</span>' +
          '</div>' +
          '<p class="cloud-account-line">Account attivo: <strong>' + U.escapeHtml(cs.nickname || S.state.player.name) + '</strong></p>' +
          '<p class="section-subtitle" style="margin-bottom:10px;">' + U.escapeHtml(statusLine) + '</p>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-primary" id="btn-cloud-save"' + (cs.saving || cs.busy ? ' disabled' : '') + '>☁️ Salva su Cloud</button>' +
            '<button type="button" class="btn btn-danger-outline" id="btn-cloud-logout"' + (cs.busy || cs.saving ? ' disabled' : '') + '>🚪 Esci (Logout)</button>' +
          '</div>' +
        '</div>'
      );
    }

    return (
      '<div class="panel panel-highlight cloud-panel">' +
        '<div class="panel-title">' +
          '<span>☁️ Account &amp; Salvataggio Cloud</span>' +
          '<span class="badge badge-warn">Modalità Ospite</span>' +
        '</div>' +
        '<p class="section-subtitle" style="margin-bottom:10px;">Non sei connesso a un account Cloud. Registrati per salvare i progressi attuali su Firebase oppure accedi a un account esistente.</p>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-primary" id="btn-cloud-open-register">✨ Registrati (salva partita attuale)</button>' +
          '<button type="button" class="btn" id="btn-cloud-open-login">🚀 Accedi a un account</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderOptionsTab(container) {
    var saveCode = S.exportSaveCode();
    var stats = S.state.stats;
    var missionsWon = stats && stats.missionsWon ? stats.missionsWon : {};
    var totalMissionsWon =
      S.toInt(missionsWon[1], 0) +
      S.toInt(missionsWon[2], 0) +
      S.toInt(missionsWon[3], 0) +
      S.toInt(missionsWon[4], 0);
    var prefCols = (S.state.preferences && S.state.preferences.lootColumns) || 4;
    var impFb = S.uiState.importFeedback;
    var manualOpen = Boolean(S.uiState && S.uiState.manualSaveExpanded);
    var prefs = S.state.preferences || {};
    var defAmmo = Boolean(prefs.combatDefaultShowAmmo);
    var defWeights = Boolean(prefs.combatDefaultShowWeights);
    var animOn = prefs.combatAnimationEnabled !== false;
    var defAutoSpeed = (S.toInt(prefs.combatDefaultAutoSpeed, 0) === 700 || S.toInt(prefs.combatDefaultAutoSpeed, 0) === 360)
      ? S.toInt(prefs.combatDefaultAutoSpeed, 0)
      : 0;
    var autoStopHp = prefs.combatAutoStopHp !== undefined ? Math.max(0, S.toInt(prefs.combatAutoStopHp, 10)) : 10;
    var postTab = prefs.postMissionTab || 'mission';
    var clockFmt = prefs.clockFormat === '12h' ? '12h' : '24h';
    var smartphoneOn = typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode();

    container.innerHTML = (
      '<div class="section-header">' +
        '<div>' +
          '<h1 class="section-title">' + U.icon('tabs', 'options') + ' Opzioni, Cloud &amp; Statistiche</h1>' +
          '<p class="section-subtitle">Salvataggio Cloud legato al tuo account e codice manuale compatibile come backup offline.</p>' +
        '</div>' +
      '</div>' +
      renderCloudAccountPanel() +
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('items', 'book') + ' Documentazione</span></div>' +
        '<p class="section-subtitle" style="margin-bottom:10px;">Consulta la guida ufficiale sempre aggiornata con Livelli, Sequenza Turno, Nave Spaziale, Status, Oggetti, Equipaggiamenti e Missioni.</p>' +
        '<div class="btn-row">' +
          '<a class="btn btn-primary btn-sm" href="docs/" target="_blank" rel="noopener noreferrer">' + U.icon('items', 'book') + ' Apri Documentazione Ufficiale</a>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('modules', 'recap') + ' Statistiche di Gioco &amp; Roadmap</span></div>' +
        '<p class="section-subtitle" style="margin-bottom:10px;">Missioni completate: <strong class="mono">' + S.formatNumber(totalMissionsWon) + '</strong> · Morti: <strong class="mono">' + S.formatNumber(stats.deaths) + '</strong></p>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn" id="btn-open-stats">' + U.icon('modules', 'recap') + ' Consulta Statistiche Complete</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('modules', 'controls') + ' Controlli</span></div>' +
        '<div class="controls-row">' +
          '<span class="section-subtitle" style="margin:0;">Liste visibili nel resoconto missione</span>' +
          '<div class="btn-row" style="gap:8px;">' +
            '<button type="button" class="btn btn-sm ' + (prefCols === 3 ? 'btn-primary' : 'btn-ghost') + '" data-set-loot-cols="3">3 Liste</button>' +
            '<button type="button" class="btn btn-sm ' + (prefCols === 4 ? 'btn-primary' : 'btn-ghost') + '" data-set-loot-cols="4">4 Liste</button>' +
          '</div>' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">🕐 Formato orario</span>' +
          '<div class="btn-row" style="gap:8px;">' +
            '<button type="button" class="btn btn-sm ' + (clockFmt === '24h' ? 'btn-primary' : 'btn-ghost') + '" data-set-clock-format="24h">0–24</button>' +
            '<button type="button" class="btn btn-sm ' + (clockFmt === '12h' ? 'btn-primary' : 'btn-ghost') + '" data-set-clock-format="12h">12h AM/PM</button>' +
          '</div>' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">📱 Modalità Smartphone</span>' +
          '<label class="readonly-flag" aria-label="Stato Modalità Smartphone">' +
            '<input type="checkbox" class="readonly-flag-check" disabled' + (smartphoneOn ? ' checked' : '') + '>' +
            '<span class="readonly-flag-text ' + (smartphoneOn ? 'readonly-flag-on' : 'readonly-flag-off') + '">' + (smartphoneOn ? 'Attiva' : 'Non attiva') + '</span>' +
          '</label>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('equip', 'rifle') + ' Combattimento</span></div>' +
        '<div class="controls-row">' +
          '<span class="section-subtitle" style="margin:0;">Mostra Munizioni all\'avvio missione</span>' +
          '<label class="option-toggle-flag">' +
            '<input type="checkbox" class="option-toggle-check" data-toggle-combat-default-ammo="1"' + (defAmmo ? ' checked' : '') + '>' +
            '<span class="option-toggle-text ' + (defAmmo ? 'readonly-flag-on' : 'readonly-flag-off') + '">' + (defAmmo ? 'Attiva' : 'Spenta') + '</span>' +
          '</label>' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">Mostra Pesi all\'avvio missione</span>' +
          '<label class="option-toggle-flag">' +
            '<input type="checkbox" class="option-toggle-check" data-toggle-combat-default-weights="1"' + (defWeights ? ' checked' : '') + '>' +
            '<span class="option-toggle-text ' + (defWeights ? 'readonly-flag-on' : 'readonly-flag-off') + '">' + (defWeights ? 'Attiva' : 'Spenta') + '</span>' +
          '</label>' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">🎬 Animazione combattimento</span>' +
          '<label class="option-toggle-flag">' +
            '<input type="checkbox" class="option-toggle-check" data-toggle-combat-anim="1"' + (animOn ? ' checked' : '') + '>' +
            '<span class="option-toggle-text ' + (animOn ? 'readonly-flag-on' : 'readonly-flag-off') + '">' + (animOn ? 'Attiva' : 'Spenta') + '</span>' +
          '</label>' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">Sparo automatico all\'avvio missione</span>' +
          '<div class="btn-row" style="gap:8px;">' +
            '<button type="button" class="btn btn-sm ' + (defAutoSpeed === 0 ? 'btn-primary' : 'btn-ghost') + '" data-set-combat-default-auto="0">OFF</button>' +
            '<button type="button" class="btn btn-sm ' + (defAutoSpeed === 700 ? 'btn-primary' : 'btn-ghost') + '" data-set-combat-default-auto="700">1×</button>' +
            '<button type="button" class="btn btn-sm ' + (defAutoSpeed === 360 ? 'btn-primary' : 'btn-ghost') + '" data-set-combat-default-auto="360">2×</button>' +
          '</div>' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">' + U.icon('stats', 'hp') + ' Ferma sparo automatico sotto Vita</span>' +
          '<input type="number" min="0" step="1" class="input-field input-num-compact" data-set-combat-auto-stop-hp="1" value="' + autoStopHp + '" aria-label="Soglia Vita per fermare lo sparo automatico">' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">Sezione dopo il completamento missione</span>' +
          '<div class="btn-row" style="gap:8px;">' +
            '<button type="button" class="btn btn-sm ' + (postTab === 'map' ? 'btn-primary' : 'btn-ghost') + '" data-set-post-mission-tab="map">' + U.icon('tabs', 'map') + ' Mappa</button>' +
            '<button type="button" class="btn btn-sm ' + (postTab === 'mission' ? 'btn-primary' : 'btn-ghost') + '" data-set-post-mission-tab="mission">' + U.icon('tabs', 'mission') + ' Missione</button>' +
            '<button type="button" class="btn btn-sm ' + (postTab === 'ship' ? 'btn-primary' : 'btn-ghost') + '" data-set-post-mission-tab="ship">' + U.icon('tabs', 'ship') + ' Nave Spaziale</button>' +
          '</div>' +
        '</div>' +
        '<div class="controls-row controls-row-sep">' +
          '<span class="section-subtitle" style="margin:0;">⏩ Salto Resoconto Missione</span>' +
          '<button type="button" class="btn btn-sm" id="btn-open-skip-recap">Configura</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel collapsible-panel">' +
        '<button type="button" class="collapsible-toggle-btn" id="btn-toggle-manual-save" aria-expanded="' + (manualOpen ? 'true' : 'false') + '">' +
          '<span>' + U.icon('modules', 'save') + ' Salvataggio e Caricamento Manuali</span>' +
          '<span class="collapsible-caret">' + (manualOpen ? '▴' : '▾') + '</span>' +
        '</button>' +
        (manualOpen
          ? (
              '<div class="grid-2" style="margin-top:12px;">' +
                '<div class="panel panel-highlight" style="margin-bottom:0;">' +
                  '<div class="panel-title"><span>' + U.icon('modules', 'save') + ' Esporta Codice di Salvataggio</span><span class="badge badge-ok">Manuale</span></div>' +
                  '<p class="section-subtitle" style="margin-bottom:8px;">Copia e conserva questo codice alfanumerico al sicuro. Resterà compatibile anche con tutti i futuri aggiornamenti del gioco.</p>' +
                  '<textarea id="export-code-box" class="code-box" readonly aria-label="Codice di salvataggio">' + U.escapeHtml(saveCode) + '</textarea>' +
                  '<div class="btn-row" style="margin-top:10px;">' +
                    '<button type="button" class="btn btn-primary" id="btn-copy-save">' + U.icon('modules', 'save') + ' Copia Codice</button>' +
                  '</div>' +
                '</div>' +
                '<div class="panel" style="margin-bottom:0;">' +
                  '<div class="panel-title"><span>' + U.icon('modules', 'save') + ' Carica Codice di Salvataggio</span></div>' +
                  '<p class="section-subtitle" style="margin-bottom:8px;">Incolla un codice salvataggio precedentemente esportato per ripristinare i tuoi progressi.</p>' +
                  '<textarea id="import-code-input" class="code-box" placeholder="Incolla qui il codice (es. ' + U.escapeHtml((S.SAVE_MAGIC || 'SOS') + (S.SAVE_SEPARATOR || '_') + S.SAVE_VERSION + (S.SAVE_SEPARATOR || '_')) + '...)"></textarea>' +
                  '<div class="btn-row" style="margin-top:10px;">' +
                    '<button type="button" class="btn" id="btn-load-save">' + U.icon('modules', 'save') + ' Carica Salvataggio</button>' +
                  '</div>' +
                  (impFb.text
                    ? '<div class="feedback-line ' + (impFb.ok ? 'feedback-ok' : 'feedback-err') + '">' + U.escapeHtml(impFb.text) + '</div>'
                    : '') +
                '</div>' +
              '</div>'
            )
          : '') +
      '</div>'
    );
  }

  function renderRenameNicknameModalHtml() {
    var tokenCount = S.getRenameTokenCount();
    var canRename = S.hasRenameToken();
    var renameBusy = Boolean(S.cloudState && (S.cloudState.busy || S.cloudState.saving));
    var signedIn = typeof S.isCloudSignedIn === 'function' && S.isCloudSignedIn();
    var renFb = S.uiState.renameFeedback || { text: '', ok: true };
    var descText = signedIn
      ? 'Aggiorna in modo permanente sia il nome in gioco sia il tuo Nickname di accesso. L\'operazione consuma 1× Chip Cambio Identità.'
      : 'Aggiorna il nome del tuo personaggio. L\'operazione consuma 1× Chip Cambio Identità.';

    return (
      '<p class="section-subtitle" style="margin-bottom:8px;">Chip Cambio Identità disponibili: <strong class="mono">' + S.formatNumber(tokenCount) + '×</strong></p>' +
      '<p class="section-subtitle" style="margin-bottom:12px;">' + U.escapeHtml(descText) + '</p>' +
      '<div class="btn-row">' +
        '<input type="text" id="rename-input" class="input-field" maxlength="20" placeholder="Nuovo Nickname (3-20 caratteri)" style="flex:1; min-width:180px;"' + (!canRename ? ' disabled' : '') + '>' +
        '<button type="button" class="btn btn-primary" id="btn-rename-player"' + (!canRename || renameBusy ? ' disabled' : '') + '>Cambia Nickname</button>' +
      '</div>' +
      (renFb.text
        ? '<div class="feedback-line ' + (renFb.ok ? 'feedback-ok' : 'feedback-err') + '">' + U.escapeHtml(renFb.text) + '</div>'
        : '')
    );
  }

  function openRenameNicknameModal() {
    U.openModal(U.icon('items', 'chip_identita') + ' Cambio Nickname', renderRenameNicknameModalHtml(), {
      kind: 'rename_nickname'
    });
    window.setTimeout(function () {
      var renameInput = document.getElementById('rename-input');
      if (renameInput && !renameInput.disabled && document.body.contains(renameInput)) {
        renameInput.focus();
      }
    }, 60);
  }

  function refreshRenameNicknameModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'rename_nickname') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderRenameNicknameModalHtml();
    }
  }

  function handleRenameModalClick(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'rename_nickname') {
      return false;
    }
    var renameBtn = e.target.closest('#btn-rename-player');
    if (!renameBtn) {
      return false;
    }
    var nameInput = document.getElementById('rename-input');
    var proposed = nameInput ? nameInput.value : '';

    if (typeof S.isCloudSignedIn === 'function' && S.isCloudSignedIn() && typeof S.cloudRenameAccount === 'function') {
      if (renameBtn.disabled) {
        return true;
      }
      renameBtn.disabled = true;
      S.cloudRenameAccount(proposed).then(function (renRes) {
        if (renRes && renRes.ok) {
          S.uiState.renameFeedback = { text: renRes.message, ok: true };
          U.showToast(renRes.message, 'ok');
          U.closeModal();
        } else {
          var errMsg = renRes ? renRes.message : 'Errore durante il cambio Nickname.';
          S.uiState.renameFeedback = { text: errMsg, ok: false };
          U.showToast(errMsg, 'err');
          refreshRenameNicknameModal();
          var newNameEl = document.getElementById('rename-input');
          if (newNameEl) {
            newNameEl.value = proposed;
            if (!newNameEl.disabled) {
              newNameEl.focus();
            }
          }
        }
      });
      return true;
    }

    var renRes = S.renamePlayer(proposed);
    if (renRes.ok) {
      S.uiState.renameFeedback = { text: renRes.message, ok: true };
      U.showToast(renRes.message, 'ok');
      U.closeModal();
    } else {
      S.uiState.renameFeedback = { text: renRes.message, ok: false };
      U.showToast(renRes.message, 'err');
      refreshRenameNicknameModal();
      var newNameElGuest = document.getElementById('rename-input');
      if (newNameElGuest) {
        newNameElGuest.value = proposed;
        if (!newNameElGuest.disabled) {
          newNameElGuest.focus();
        }
      }
    }
    return true;
  }

  function renderStatsModalHtml() {
    var st = S.state.stats;
    var totalDiffWon = typeof S.getTotalDifficultyScore === 'function'
      ? S.getTotalDifficultyScore()
      : (
          S.toInt(st.missionsWon[1], 0) +
          2 * S.toInt(st.missionsWon[2], 0) +
          3 * S.toInt(st.missionsWon[3], 0) +
          4 * S.toInt(st.missionsWon[4], 0)
        );
    var analyzedWeathersCount = typeof S.getAnalyzedWeatherCount === 'function'
      ? S.getAnalyzedWeatherCount()
      : ((S.state.analyzedWeathers && S.state.analyzedWeathers.length) || 0);

    var locVisits = (st && st.locationVisits) || {};
    var rawRows = [
      { sortText: 'Alieni eliminati', label: '👽 Alieni eliminati', val: S.formatNumber(st.aliensKilled) },
      { sortText: 'Camera di Rigenerazione usata', label: U.icon('modules', 'regen') + ' Camera di Rigenerazione usata', val: S.formatNumber(st.regenUsed) },
      { sortText: 'Capsule Rifornimenti aperte', label: U.icon('modules', 'supply') + ' Capsule Rifornimenti aperte', val: S.formatNumber(st.suppliesClaimed) },
      { sortText: 'Composto Organico guadagnato', label: U.icon('stats', 'organics') + ' Composto Organico guadagnato', val: S.formatNumber(st.organicsEarned || 0) },
      { sortText: 'Composto Organico speso', label: U.icon('stats', 'organics') + ' Composto Organico speso', val: S.formatNumber(st.organicsSpent || 0) },
      { sortText: 'Condizioni climatiche diverse analizzate', label: 'Condizioni climatiche diverse analizzate', val: S.formatNumber(analyzedWeathersCount) },
      { sortText: 'Crediti spesi', label: U.icon('stats', 'credits') + ' Crediti spesi', val: S.formatNumber(st.creditsSpent || 0) },
      { sortText: 'Crediti totali guadagnati', label: U.icon('stats', 'credits') + ' Crediti totali guadagnati', val: S.formatNumber(st.creditsEarned) },
      { sortText: 'Difficoltà Totali delle Missioni vinte', label: 'Difficoltà Totali delle Missioni vinte', val: S.formatNumber(totalDiffWon) },
      { sortText: 'Fughe riuscite', label: 'Fughe riuscite', val: S.formatNumber(st.escapes) },
      { sortText: 'Liquidi Plusvalenti guadagnati', label: U.icon('stats', 'liquids') + ' Liquidi Plusvalenti guadagnati', val: S.formatNumber(st.liquidsEarned) },
      { sortText: 'Missioni a Difficoltà 1 vinte', label: 'Missioni a Difficoltà 1 vinte', val: S.formatNumber(st.missionsWon[1]) },
      { sortText: 'Missioni a Difficoltà 2 vinte', label: 'Missioni a Difficoltà 2 vinte', val: S.formatNumber(st.missionsWon[2]) },
      { sortText: 'Missioni a Difficoltà 3 vinte', label: 'Missioni a Difficoltà 3 vinte', val: S.formatNumber(st.missionsWon[3]) },
      { sortText: 'Missioni a Difficoltà 4 vinte', label: 'Missioni a Difficoltà 4 vinte', val: S.formatNumber(st.missionsWon[4]) },
      { sortText: 'Morti', label: 'Morti', val: S.formatNumber(st.deaths) },
      { sortText: 'Nr. di Location visitate', label: 'Nr. di Location visitate', val: S.formatNumber(st.locationsVisitedTotal || 0) },
      { sortText: 'Nr. di oggetti lasciati a terra', label: 'Nr. di oggetti lasciati a terra', val: S.formatNumber(st.itemsLeftOnGround || 0) },
      { sortText: 'Nr. di Ricerche Meteo', label: U.icon('modules', 'weatherCenter') + ' Nr. di Ricerche Meteo', val: S.formatNumber(st.weatherResearches || 0) },
      { sortText: 'Nr. di spari', label: 'Nr. di spari', val: S.formatNumber(st.shotsFired) },
      { sortText: 'Nr. di Status ottenuti', label: U.icon('modules', 'status') + ' Nr. di Status ottenuti', val: S.formatNumber(st.statusesObtained || 0) },
      { sortText: 'Nr. di volte che hai visitato il Centro Meteorologico', label: '🏬 Nr. di volte che hai visitato il Centro Meteorologico', val: S.formatNumber(locVisits.centro_ricerca_meteo || 0) },
      { sortText: 'Nr. di volte che hai visitato il Compounder', label: '🎋 Nr. di volte che hai visitato il Compounder', val: S.formatNumber(locVisits.compounder || 0) },
      { sortText: 'Nr. di volte che hai visitato il Lustrascarpe', labelHtml: '<img class="inline-ui-icon" src="assets/ui/lustrascarpe.png" alt="Lustrascarpe"> Nr. di volte che hai visitato il Lustrascarpe', val: S.formatNumber(locVisits.lustrascarpe || 0) },
      { sortText: 'Nr. di volte che hai visitato il Magazzino', label: '🏣 Nr. di volte che hai visitato il Magazzino', val: S.formatNumber(locVisits.magazzino || 0) },
      { sortText: 'Nr. di volte che hai visitato il Meccanico Spaziale', label: '👨‍🔧 Nr. di volte che hai visitato il Meccanico Spaziale', val: S.formatNumber(locVisits.meccanico_spaziale || 0) },
      { sortText: 'Nr. di volte che hai visitato la Casa di Robert', label: '🏠 Nr. di volte che hai visitato la Casa di Robert', val: S.formatNumber(locVisits.casa_di_robert || 0) },
      { sortText: 'Nr. di volte che hai visitato la Locanda Intergalattica', label: '🗣️ Nr. di volte che hai visitato la Locanda Intergalattica', val: S.formatNumber(locVisits.locanda || 0) },
      { sortText: 'Nr. di volte che hai visitato la Pompa di Rifornimento', label: '⛽ Nr. di volte che hai visitato la Pompa di Rifornimento', val: S.formatNumber(locVisits.pompa_rifornimento || 0) },
      { sortText: 'Punti Indizio ottenuti', label: U.icon('stats', 'clues') + ' Punti Indizio ottenuti', val: S.formatNumber(st.cluesEarned) }
    ];

    var alphaRows = [];
    var i, r;
    for (i = 0; i < rawRows.length; i += 1) {
      r = rawRows[i];
      alphaRows.push({
        sortText: r.sortText,
        html: (
          '<div class="stat-row">' +
            '<span class="stat-row-label">' + (r.labelHtml ? r.labelHtml : U.renderRichTextHtml(r.label)) + '</span>' +
            '<span class="stat-row-val">' + U.escapeHtml(r.val) + '</span>' +
          '</div>'
        )
      });
    }

    if (typeof U.renderAlphabetListHtml === 'function') {
      return U.renderAlphabetListHtml('stats-alpha-list', alphaRows);
    }
    var fallbackHtml = '<div class="stats-grid">';
    for (i = 0; i < alphaRows.length; i += 1) {
      fallbackHtml += alphaRows[i].html;
    }
    fallbackHtml += '</div>';
    return fallbackHtml;
  }

  function fallbackCopy(box) {
    if (!box) {
      return;
    }
    box.focus();
    box.select();
    try {
      document.execCommand('copy');
      U.showToast('Codice di salvataggio copiato negli appunti.', 'ok');
    } catch (err) {
      U.showToast('Seleziona manualmente il codice dal riquadro e copialo.', 'err');
    }
  }

  function handleCopySave() {
    var box = document.getElementById('export-code-box');
    var code = box ? box.value : S.exportSaveCode();
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(code).then(
        function () {
          U.showToast('Codice di salvataggio copiato negli appunti.', 'ok');
        },
        function () {
          fallbackCopy(box);
        }
      );
    } else {
      fallbackCopy(box);
    }
  }

  function handleOptionsClick(e) {
    if (e.target.closest('#btn-cloud-save')) {
      if (typeof S.cloudSaveCurrentState === 'function') {
        S.cloudSaveCurrentState('manual_button').then(function (res) {
          if (res) {
            U.showToast(res.message, res.ok ? 'ok' : 'err');
          }
        });
      }
      return true;
    }

    if (e.target.closest('#btn-cloud-logout')) {
      if (typeof S.cloudLogout === 'function') {
        S.cloudLogout().then(function (res) {
          if (res) {
            U.showToast(res.message, res.ok ? 'ok' : 'err');
          }
        });
      }
      return true;
    }

    if (e.target.closest('#btn-cloud-open-register')) {
      if (typeof S.openCloudAuthOverlay === 'function') {
        S.openCloudAuthOverlay('register', true);
      }
      return true;
    }

    if (e.target.closest('#btn-cloud-open-login')) {
      if (typeof S.hasUnsavedGuestProgress === 'function' && S.hasUnsavedGuestProgress()) {
        if (typeof U.openGuestOverwriteConfirmModal === 'function') {
          U.openGuestOverwriteConfirmModal();
        }
      } else if (typeof S.openCloudAuthOverlay === 'function') {
        S.openCloudAuthOverlay('login', true);
      }
      return true;
    }

    if (e.target.closest('#btn-copy-save')) {
      handleCopySave();
      return true;
    }

    if (e.target.closest('#btn-load-save')) {
      var inputEl = document.getElementById('import-code-input');
      var code = inputEl ? inputEl.value : '';
      var loadRes = S.importSaveCode(code);
      if (loadRes.ok) {
        S.uiState.importFeedback = { text: '', ok: true };
        S.uiState.renameFeedback = { text: '', ok: true };
        if (typeof S.isCloudSignedIn === 'function' && S.isCloudSignedIn()) {
          var accountNick = S.cloudState.nickname;
          S.state.player.name = accountNick;
          S.notifyUI();
          S.cloudSaveCurrentState('manual_import').then(function (syncRes) {
            if (syncRes && syncRes.ok) {
              U.showToast(
                'Salvataggio importato e sincronizzato sul Cloud (mantenuto il Nickname dell\'account: ' + accountNick + ').',
                'ok'
              );
            } else if (syncRes) {
              U.showToast(syncRes.message, 'err');
            }
          });
        } else {
          U.showToast(loadRes.message, 'ok');
        }
      } else {
        S.uiState.importFeedback = { text: loadRes.message, ok: false };
        U.showToast(loadRes.message, 'err');
        U.renderActiveTab();
        var newInput = document.getElementById('import-code-input');
        if (newInput) {
          newInput.value = code;
        }
      }
      return true;
    }

    if (e.target.closest('#btn-toggle-manual-save')) {
      S.uiState.manualSaveExpanded = !Boolean(S.uiState.manualSaveExpanded);
      U.renderActiveTab();
      return true;
    }

    if (e.target.closest('#btn-open-stats')) {
      U.openModal('Statistiche di Gioco', renderStatsModalHtml());
      return true;
    }

    if (e.target.closest('#btn-open-skip-recap')) {
      openSkipRecapModal();
      return true;
    }

    var lootPrefBtn = e.target.closest('[data-set-loot-cols]');
    if (lootPrefBtn) {
      var colsPref = S.toInt(lootPrefBtn.getAttribute('data-set-loot-cols'), 4);
      S.setLootColumnsPreference(colsPref);
      return true;
    }

    var clockPrefBtn = e.target.closest('[data-set-clock-format]');
    if (clockPrefBtn) {
      var nextFmt = clockPrefBtn.getAttribute('data-set-clock-format');
      if (typeof S.setClockFormatPreference === 'function') {
        S.setClockFormatPreference(nextFmt);
      }
      return true;
    }

    if (e.target.closest('[data-toggle-combat-default-ammo]')) {
      if (typeof S.toggleCombatDefaultShowAmmo === 'function') {
        S.toggleCombatDefaultShowAmmo();
      }
      return true;
    }

    if (e.target.closest('[data-toggle-combat-default-weights]')) {
      if (typeof S.toggleCombatDefaultShowWeights === 'function') {
        S.toggleCombatDefaultShowWeights();
      }
      return true;
    }

    if (e.target.closest('[data-toggle-combat-anim]')) {
      if (typeof S.toggleCombatAnimationEnabled === 'function') {
        S.toggleCombatAnimationEnabled();
      }
      return true;
    }

    var defAutoBtn = e.target.closest('[data-set-combat-default-auto]');
    if (defAutoBtn && typeof S.setCombatDefaultAutoSpeed === 'function') {
      S.setCombatDefaultAutoSpeed(S.toInt(defAutoBtn.getAttribute('data-set-combat-default-auto'), 0));
      return true;
    }

    var postTabBtn = e.target.closest('[data-set-post-mission-tab]');
    if (postTabBtn) {
      var nextPostTab = postTabBtn.getAttribute('data-set-post-mission-tab');
      if (typeof S.setPostMissionTabPreference === 'function') {
        S.setPostMissionTabPreference(nextPostTab);
      }
      return true;
    }

    return false;
  }

  function renderSkipRecapModalHtml() {
    var planets = typeof S.getDiscoveredPlanets === 'function' ? S.getDiscoveredPlanets() : [S.getPlanet()];
    var html =
      '<p class="section-subtitle" style="margin-bottom:6px;">Scegli per quali missioni saltare il riepilogo finale e raccogliere automaticamente il bottino. Il resoconto resta sempre consultabile dalla Nave Spaziale.</p>' +
      '<p class="section-subtitle" style="margin-bottom:4px;">Le opzioni sono:</p>' +
      '<ul class="skip-recap-legend">' +
        '<li>⏩ Salta (se c\'è spazio per tutto, altrimenti mostra riepilogo)</li>' +
        '<li>⏭️ Salta sempre (ignora oggetti rimasti a terra)</li>' +
        '<li>⏩ / ⏭️ Mostra icona (nell\'elenco missioni disponibili)</li>' +
      '</ul>';

    var i, p, d, m, rule;
    for (i = 0; i < planets.length; i += 1) {
      p = planets[i];
      if (!p || !p.missions) {
        continue;
      }
      html +=
        '<div class="skip-recap-planet-block">' +
          '<h3 class="skip-recap-planet-title">' + U.icon('stats', 'planet') + ' ' + U.escapeHtml(p.name) + '</h3>' +
          '<div class="skip-recap-table-wrap">' +
            '<table class="skip-recap-table">' +
              '<thead>' +
                '<tr>' +
                  '<th>Difficoltà</th>' +
                  '<th class="skip-recap-check-col">⏩ Salta</th>' +
                  '<th class="skip-recap-check-col">⏭️ Salta sempre</th>' +
                  '<th class="skip-recap-check-col">⏩ / ⏭️ Mostra icona</th>' +
                '</tr>' +
              '</thead>' +
              '<tbody>';
      for (d = 1; d <= 4; d += 1) {
        m = p.missions[d];
        if (!m) {
          continue;
        }
        rule = typeof S.getSkipRecapRule === 'function'
          ? S.getSkipRecapRule(p.id, d)
          : { skipIfFull: false, skipAlways: false, showIcon: false };
        html +=
          '<tr>' +
            '<td><strong>Diff. ' + d + '</strong> — ' + U.escapeHtml(m.name) + '</td>' +
            '<td class="skip-recap-check-col"><input type="checkbox" class="skip-recap-check" data-skip-recap-flag="' + U.escapeHtml(p.id) + '|' + d + '|skipIfFull"' + (rule.skipIfFull ? ' checked' : '') + ' aria-label="Salta ' + U.escapeHtml(p.name) + ' Difficoltà ' + d + '"></td>' +
            '<td class="skip-recap-check-col"><input type="checkbox" class="skip-recap-check" data-skip-recap-flag="' + U.escapeHtml(p.id) + '|' + d + '|skipAlways"' + (rule.skipAlways ? ' checked' : '') + ' aria-label="Salta sempre ' + U.escapeHtml(p.name) + ' Difficoltà ' + d + '"></td>' +
            '<td class="skip-recap-check-col"><input type="checkbox" class="skip-recap-check" data-skip-recap-flag="' + U.escapeHtml(p.id) + '|' + d + '|showIcon"' + (rule.showIcon ? ' checked' : '') + ' aria-label="Mostra icona ' + U.escapeHtml(p.name) + ' Difficoltà ' + d + '"></td>' +
          '</tr>';
      }
      html +=
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';
    }
    return html;
  }

  function openSkipRecapModal() {
    U.openModal('⏩ Salto Resoconto Missione', renderSkipRecapModalHtml(), {
      kind: 'skip_recap_config',
      wide: true
    });
  }

  function refreshSkipRecapModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'skip_recap_config') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderSkipRecapModalHtml();
    }
  }

  function handleSkipRecapModalClick(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'skip_recap_config') {
      return false;
    }
    var chk = e.target.closest('[data-skip-recap-flag]');
    if (!chk) {
      return false;
    }
    var parts = chk.getAttribute('data-skip-recap-flag').split('|');
    if (parts.length === 3 && typeof S.setSkipRecapFlag === 'function') {
      S.setSkipRecapFlag(parts[0], S.toInt(parts[1], 0), parts[2], chk.checked);
    }
    return true;
  }

  function handleOptionsChange(e) {
    var hpInput = e.target && e.target.closest ? e.target.closest('[data-set-combat-auto-stop-hp]') : null;
    if (hpInput && typeof S.setCombatAutoStopHp === 'function') {
      S.setCombatAutoStopHp(hpInput.value);
      return true;
    }
    return false;
  }

  U.renderOptionsTab = renderOptionsTab;
  U.renderStatsModalHtml = renderStatsModalHtml;
  U.openRenameNicknameModal = openRenameNicknameModal;
  U.refreshRenameNicknameModal = refreshRenameNicknameModal;
  U.handleRenameModalClick = handleRenameModalClick;
  U.openSkipRecapModal = openSkipRecapModal;
  U.refreshSkipRecapModal = refreshSkipRecapModal;
  U.handleSkipRecapModalClick = handleSkipRecapModalClick;
  U.handleOptionsClick = handleOptionsClick;
  U.handleOptionsChange = handleOptionsChange;
})();
