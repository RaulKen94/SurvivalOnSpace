// js/ui-mission.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function renderMapTab(container) {
    var planet = S.getPlanet();
    var selected = S.state.mission.selectedDifficulty;
    var listHtml = '';

    listHtml += (
      '<button type="button" class="mission-option' + (selected === 0 ? ' selected' : '') + '" data-select-diff="0">' +
        '<div class="mission-option-top">' +
          '<span class="mission-option-name">' + U.icon('tabs', 'ship') + ' Nave Spaziale (Posizione Attuale)</span>' +
        '</div>' +
        '<div class="mission-option-meta"><span>Base orbitale su ' + U.escapeHtml(planet.name) + ' · Nessun combattimento</span></div>' +
      '</button>'
    );

    var d, m, lockInfo, isSelected;
    for (d = 1; d <= 4; d += 1) {
      m = planet.missions[d];
      if (!m) {
        continue;
      }
      lockInfo = S.isMissionUnlocked(planet.id, d);
      isSelected = selected === d;
      listHtml += (
        '<button type="button" class="mission-option' +
          (isSelected ? ' selected' : '') +
          (!lockInfo.unlocked ? ' locked' : '') +
        '" data-select-diff="' + d + '"' + (!lockInfo.unlocked ? ' disabled' : '') + '>' +
          '<div class="mission-option-top">' +
            '<span class="mission-option-name">' + U.icon('tabs', 'mission') + ' Difficoltà ' + d + ' — ' + U.escapeHtml(m.name) + '</span>' +
            (lockInfo.unlocked
              ? ''
              : '<span class="badge badge-danger">' + U.escapeHtml(lockInfo.reason) + '</span>') +
          '</div>' +
          '<div class="mission-option-meta">' +
            '<span>Alieni: <strong>' + U.formatAliensRange(m) + '</strong></span>' +
            '<span>Premio base: <strong class="val-credits">' + U.creditsIconHtml() + ' ' + S.formatNumber(m.creditsReward) + ' Crediti</strong></span>' +
            U.renderFeatureBadges(m.features) +
          '</div>' +
        '</button>'
      );
    }

    var gs = S.state.globalScore;
    var gsTarget = S.GLOBAL_SCORE_TARGET;
    var gsPct = U.percentInt(gs.streak, gsTarget);

    var locsHtml = '';
    var hasShine = typeof S.hasActiveStatus === 'function' && S.hasActiveStatus('lustrascarpe');
    var i, loc, locIconHtml, locCostDd, costPartHtml, locBtnHtml, effCostDd, implemented;
    for (i = 0; i < planet.locations.length; i += 1) {
      loc = planet.locations[i];
      if (loc.unlockFlag && !(S.state.storyFlags && S.state.storyFlags[loc.unlockFlag])) {
        continue;
      }
      locIconHtml = loc.iconPath
        ? '<img class="inline-ui-icon row-item-icon loc-title-icon" src="' + U.escapeHtml(loc.iconPath) + '" alt="' + U.escapeHtml(loc.name) + '"> '
        : (loc.icon ? loc.icon + ' ' : '');
      locCostDd = loc.enterCostDd !== undefined ? S.toInt(loc.enterCostDd, 5) : 5;
      effCostDd = (locCostDd > 0 && hasShine) ? 0 : locCostDd;
      implemented = loc.id === 'lustrascarpe' || loc.id === 'centro_ricerca_meteo' || loc.id === 'magazzino' || loc.id === 'compounder';
      costPartHtml = locCostDd > 0
        ? '<span class="loc-btn-sep">·</span><span class="loc-btn-cost' + (hasShine && implemented ? ' is-free' : '') + '">' + S.formatNumber(implemented ? effCostDd : locCostDd) + U.ddIconHtml() + '</span>'
        : '';
      if (implemented) {
        locBtnHtml = '<button type="button" class="btn btn-location-visit btn-sm" data-open-location="' + U.escapeHtml(loc.id) + '"' + (S.state.mission.active ? ' disabled' : '') + '><span class="loc-btn-main">' + U.icon('equip', 'boots') + ' Visita</span>' + costPartHtml + '</button>';
      } else {
        locBtnHtml = '<button type="button" class="btn btn-location-visit btn-sm" disabled><span class="loc-btn-main">' + U.icon('equip', 'boots') + ' Visita</span>' + costPartHtml + '</button>';
      }
      locsHtml += (
        '<div class="module-card">' +
          '<div>' +
            '<div class="module-card-head">' +
              '<h3 class="module-card-title">' + locIconHtml + U.escapeHtml(loc.name) + '</h3>' +
            '</div>' +
            '<p class="module-card-desc" style="margin-top:6px;">' + U.renderRichTextHtml(loc.description) + '</p>' +
          '</div>' +
          '<div class="btn-row">' +
            locBtnHtml +
          '</div>' +
        '</div>'
      );
    }

    var boots = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.boots;
    var bootsPillHtml = '';
    if (!boots) {
      bootsPillHtml = '<span class="boots-dd-pill is-alert">Stivali: Non equipaggiati</span>';
    } else {
      var bootsModel = S.EQUIP_MODELS && S.EQUIP_MODELS[boots.modelId];
      var bootsDd = Math.max(0, S.toInt(boots.dd, 0));
      var bootsMaxDd = Math.max(1, S.toInt(boots.maxDd, bootsModel ? bootsModel.maxDd : 1));
      bootsPillHtml = '<span class="boots-dd-pill' + (bootsDd <= 0 ? ' is-alert' : '') + '">Stivali: <span class="boots-dd-val">' + U.ddIconHtml() + S.formatNumber(bootsDd) + '/' + S.formatNumber(bootsMaxDd) + '</span></span>';
    }

    container.innerHTML = (
      '<div class="section-header">' +
        '<div>' +
          '<h1 class="section-title">' + U.icon('tabs', 'map') + ' Mappa Planetaria — ' + U.icon('stats', 'planet') + ' ' + U.escapeHtml(planet.name) + '</h1>' +
          '<p class="section-subtitle">' + U.escapeHtml(planet.subtitle) + ' · ' + U.escapeHtml(planet.description) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('tabs', 'mission') + ' Missioni Disponibili</span></div>' +
        '<div class="mission-list">' + listHtml + '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title">' +
          '<span>' + U.icon('modules', 'recap') + ' Global Score</span>' +
          '<span class="badge badge-cyan">' + S.formatNumber(gs.streak) + ' / ' + S.formatNumber(gsTarget) + '</span>' +
        '</div>' +
        '<div class="progress-track" style="height:10px; margin-bottom:8px;">' +
          '<div class="progress-fill fill-exp" style="width:' + gsPct + '%"></div>' +
        '</div>' +
        '<p class="section-subtitle">Attivo: <strong>' + U.escapeHtml(U.formatGlobalScoreActive(gs.activeKey)) + '</strong></p>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('equip', 'boots') + ' Esplorazione Pianeta</span>' + bootsPillHtml + '</div>' +
        '<div class="grid-2">' + locsHtml + '</div>' +
      '</div>' +
      (typeof U.renderStatusBarPanel === 'function' ? U.renderStatusBarPanel() : '')
    );
  }

  function renderMissionItemRowHtml(id, qty, showWeights, opts) {
    var def = S.ITEMS[id];
    if (!def || qty <= 0) {
      return '';
    }
    var lineW = S.fromWeightTenths(S.toWeightTenths(def.weight) * qty);
    var itemIcon = U.itemIconHtml(def, 'row-item-icon');
    var pocketId = (opts && opts.pocketId) ? opts.pocketId : '';
    var hideUse = Boolean(opts && opts.hideUse);
    var showPocketsHover = Boolean(opts && opts.showPocketsHover);
    var useAttr = 'backpack|' + U.escapeHtml(id) + (pocketId ? '|' + U.escapeHtml(pocketId) : '');
    var pocketDataAttr = pocketId ? ' data-inv-pocket="' + U.escapeHtml(pocketId) + '"' : '';
    var hoverAttr = pocketId
      ? ' data-hover-pocket-id="' + U.escapeHtml(pocketId) + '"'
      : (showPocketsHover ? ' data-hover-pockets="1"' : '');
    var blockInfo = typeof S.getMissionItemBlockReason === 'function' ? S.getMissionItemBlockReason(id) : { blocked: false };
    var actionBtnHtml = hideUse
      ? ''
      : (blockInfo.blocked
          ? '<button type="button" class="btn btn-sm btn-item-locked" disabled aria-label="Oggetto bloccato">🔒</button>'
          : '<button type="button" class="btn btn-sm" data-use-item="' + useAttr + '">Usa</button>');
    return (
      '<div class="inv-item-card inv-item-draggable" data-inv-source="backpack" data-inv-item="' + U.escapeHtml(id) + '"' + pocketDataAttr +
        ' data-hover-entity="item" data-hover-id="' + U.escapeHtml(id) + '" data-hover-qty="' + qty + '"' + hoverAttr + '>' +
        '<div class="inv-item-row">' +
          '<div class="inv-item-info">' +
            '<span class="inv-item-title-line">' +
              '<span class="inv-item-qty-left">×' + S.formatNumber(qty) + '</span>' +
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
      '</div>'
    );
  }

  function renderMissionBackpackItems() {
    var items = S.state.backpack.items || {};
    var keys = Object.keys(items);
    if (keys.length === 0) {
      var hasUnattachedPatches = typeof S.getUnattachedPatches === 'function' && S.getUnattachedPatches('backpack').length > 0;
      return hasUnattachedPatches ? '' : '<p class="section-subtitle">Nessun oggetto nello Zaino.</p>';
    }
    var showWeights = Boolean(S.uiState && S.uiState.missionShowWeights);
    var html = '';
    var i, id, qty;

    if (typeof S.getOrderedPocketsForDisplay === 'function' && typeof S.hasNonDefaultPocketItems === 'function') {
      var hasOther = S.hasNonDefaultPocketItems();
      var splitOn = !(S.state.preferences && S.state.preferences.splitBackpackByPockets === false);
      var orderedPockets = S.getOrderedPocketsForDisplay();
      var defaultPocket = typeof S.getDefaultPocket === 'function' ? S.getDefaultPocket() : null;

      if (!hasOther) {
        var defId = defaultPocket ? defaultPocket.id : '';
        var defMap = (defId && typeof S.getPocketItemsMap === 'function') ? S.getPocketItemsMap(defId) : items;
        var defKeys = Object.keys(defMap);
        html += '<div class="inv-item-list">';
        for (i = 0; i < defKeys.length; i += 1) {
          id = defKeys[i];
          qty = S.toInt(defMap[id], 0);
          html += renderMissionItemRowHtml(id, qty, showWeights, { pocketId: defId });
        }
        html += '</div>';
        return html;
      }

      if (splitOn) {
        var pIdx, pObj, pMap, pKeys, j, pRows;
        for (pIdx = 0; pIdx < orderedPockets.length; pIdx += 1) {
          pObj = orderedPockets[pIdx];
          pMap = S.getPocketItemsMap(pObj.id);
          pKeys = Object.keys(pMap);
          pRows = '';
          for (j = 0; j < pKeys.length; j += 1) {
            pRows += renderMissionItemRowHtml(pKeys[j], S.toInt(pMap[pKeys[j]], 0), showWeights, { pocketId: pObj.id });
          }
          if (!pRows) {
            continue;
          }
          if (!pObj.isDefault && typeof U.renderPocketDividerHtml === 'function') {
            html += U.renderPocketDividerHtml(pObj);
          }
          html += '<div class="inv-item-list">' + pRows + '</div>';
        }
        return html;
      }

      // Vista raggruppata: nessun tasto Usa
      html += '<div class="inv-item-list">';
      for (i = 0; i < keys.length; i += 1) {
        id = keys[i];
        qty = S.toInt(items[id], 0);
        html += renderMissionItemRowHtml(id, qty, showWeights, { hideUse: true, showPocketsHover: true });
      }
      html += '</div>';
      return html;
    }

    html += '<div class="inv-item-list">';
    for (i = 0; i < keys.length; i += 1) {
      id = keys[i];
      qty = S.toInt(items[id], 0);
      html += renderMissionItemRowHtml(id, qty, showWeights, {});
    }
    html += '</div>';
    return html;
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

  function renderMissionHeaderBadges(features) {
    if (!Array.isArray(features) || features.length === 0) {
      return '';
    }
    var filtered = [];
    var i;
    for (i = 0; i < features.length; i += 1) {
      if (features[i] !== 'weather') {
        filtered.push(features[i]);
      }
    }
    return U.renderFeatureBadges(filtered);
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

      var lastShotHtml = renderLastShotBox(ms.lastShot);
      var actionHtml = '';
      if (ms.completedReady) {
        actionHtml = (
          '<button type="button" class="btn btn-success btn-combat-big" id="btn-complete-mission">Completa Missione</button>' +
          lastShotHtml +
          '<p class="section-subtitle notice-ok" style="margin-top:10px;">Tutti gli alieni sono stati eliminati!</p>'
        );
      } else if (ammoLeft > 0) {
        actionHtml = (
          '<button type="button" class="btn btn-primary btn-combat-big" id="btn-shoot-alien">SPARA</button>' +
          lastShotHtml
        );
      } else {
        actionHtml = (
          lastShotHtml +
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
            renderMissionHeaderBadges(mCfg ? mCfg.features : []) +
          '</div>' +
          '<div class="combat-counters">' +
            '<div class="combat-stat-box"><span class="combat-stat-label">' + U.icon('stats', 'turns') + ' Turni</span><span class="combat-stat-value">' + S.formatNumber(ms.turn) + '</span></div>' +
            '<div class="combat-stat-box combat-weather-box"' + (ms.weather && ms.weather.id ? ' data-hover-entity="weather" data-hover-id="' + U.escapeHtml(ms.weather.id) + '" data-hover-planet="' + U.escapeHtml(planet.id) + '"' : '') + '><span class="combat-stat-label">Meteo</span><span class="combat-stat-value combat-weather-val">' + U.escapeHtml(ms.weather && ms.weather.name ? ms.weather.name : '-') + '</span></div>' +
            '<div class="combat-stat-box"><span class="combat-stat-label">Alieni Rimanenti</span><span class="combat-stat-value aliens-val">' + S.formatNumber(ms.aliensLeft) + ' / ' + S.formatNumber(ms.aliensTotal) + '</span></div>' +
            '<div class="combat-stat-box"><span class="combat-stat-label">Munizioni</span><span class="combat-stat-value">' + S.formatNumber(ammoLeft) + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="panel panel-highlight">' +
            '<div class="panel-title"><span>' + U.icon('modules', 'combat') + ' Azioni di Combattimento</span></div>' +
            actionHtml +
          '</div>' +
          '<div class="panel inv-drop-zone" data-inv-zone="backpack">' +
            '<div class="panel-title">' +
              '<span>' + U.icon('modules', 'backpack') + ' Zaino</span>' +
              '<div class="mission-bp-controls">' +
                '<button type="button" class="inv-icon-toggle inv-ammo-toggle' + (S.uiState && S.uiState.missionShowAmmo ? ' active' : '') + '" data-toggle-mission-ammo="1" aria-pressed="' + (S.uiState && S.uiState.missionShowAmmo ? 'true' : 'false') + '" aria-label="Mostra o nascondi munizioni">' + U.ammoIconHtml() + '</button>' +
                '<button type="button" class="inv-icon-toggle inv-weight-toggle' + (S.uiState && S.uiState.missionShowWeights ? ' active' : '') + '" data-toggle-mission-weights="1" aria-pressed="' + (S.uiState && S.uiState.missionShowWeights ? 'true' : 'false') + '" aria-label="Mostra o nascondi peso oggetti">' + U.weightIconHtml() + '</button>' +
                '<button type="button" class="inv-icon-toggle inv-split-pockets-toggle' + (!(S.state.preferences && S.state.preferences.splitBackpackByPockets === false) ? ' active' : '') + '" data-toggle-split-pockets="1" aria-pressed="' + (!(S.state.preferences && S.state.preferences.splitBackpackByPockets === false) ? 'true' : 'false') + '" aria-label="Mostra oggetti suddivisi per tasca o raggruppati" title="Suddivisione per tasche">🗂️</button>' +
                '<button type="button" class="inv-icon-toggle inv-pockets-toggle' + (S.uiState && S.uiState.missionShowPockets ? ' active' : '') + '" data-toggle-mission-pockets="1" aria-pressed="' + (S.uiState && S.uiState.missionShowPockets ? 'true' : 'false') + '" aria-label="Mostra o nascondi tasche Zaino" title="Griglia tasche">📇</button>' +
                '<span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(bpUsed) + ' / ' + S.formatWeight(bpMax) + ' pt.</span>' +
              '</div>' +
            '</div>' +
            (S.uiState && S.uiState.missionShowAmmo && typeof U.renderAmmoSubsection === 'function'
              ? U.renderAmmoSubsection('backpack', Boolean(S.uiState.missionShowWeights), false)
              : '') +
            (S.uiState && S.uiState.missionShowPockets && typeof U.renderPocketGridPanel === 'function'
              ? (U.renderPocketGridPanel({ editable: false }) + (typeof U.renderUnattachedPatchesList === 'function' ? U.renderUnattachedPatchesList('backpack', Boolean(S.uiState.missionShowWeights), false) : ''))
              : (renderMissionBackpackItems() + (typeof U.renderUnattachedPatchesList === 'function' ? U.renderUnattachedPatchesList('backpack', Boolean(S.uiState.missionShowWeights), false) : ''))) +
          '</div>' +
        '</div>' +
        (typeof U.renderStatusBarPanel === 'function' ? U.renderStatusBarPanel() : '') +
        (ms.selectedDifficulty >= 3
          ? '<p class="section-subtitle">Nota: le meccaniche speciali di Alieni Mutati / Boss (Diff. 3–4) saranno completate nei prossimi aggiornamenti.</p>'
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
      return;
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
    var bpTotal = S.getBackpackTotalWeight();
    var bpCap = S.state.backpack.maxWeight;

    container.innerHTML = (
      '<div class="combat-banner">' +
        '<div class="section-header" style="padding-bottom:6px;">' +
          '<div>' +
            '<h1 class="section-title">' + U.icon('tabs', 'mission') + ' ' + U.escapeHtml(planet.name) + ' · Difficoltà ' + diff + ' — ' + U.escapeHtml(m.name) + '</h1>' +
          '</div>' +
          renderMissionHeaderBadges(m.features) +
        '</div>' +
        '<div class="combat-counters">' +
          '<div class="combat-stat-box"><span class="combat-stat-label">' + U.icon('stats', 'turns') + ' Turni</span><span class="combat-stat-value">0</span></div>' +
          '<div class="combat-stat-box combat-weather-box" data-hover-entity="weather_briefing" data-hover-id="' + diff + '" data-hover-planet="' + U.escapeHtml(planet.id) + '"><span class="combat-stat-label">Meteo</span><span class="combat-stat-value combat-weather-val">?</span></div>' +
          '<div class="combat-stat-box"><span class="combat-stat-label">Alieni Rimanenti</span><span class="combat-stat-value aliens-val">' + U.formatAliensRange(m) + '</span></div>' +
          '<div class="combat-stat-box"><span class="combat-stat-label">Munizioni</span><span class="combat-stat-value">' + S.formatNumber(S.state.backpack.ammo) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="panel panel-highlight">' +
          '<div class="panel-title"><span>Parametri Operativi</span></div>' +
          '<button type="button" class="btn btn-primary btn-combat-big" id="btn-start-mission">' + U.icon('tabs', 'mission') + ' Inizia Missione</button>' +
          '<div class="inv-item-list" style="margin-top:12px;">' +
            '<div class="inv-item-row"><span>Alieni da abbattere</span><strong class="mono">' + U.formatAliensRange(m) + '</strong></div>' +
            '<div class="inv-item-row"><span>Danno base nemico</span><strong class="mono">' + S.formatNumber(m.enemyDamage) + ' / turno</strong></div>' +
            '<div class="inv-item-row"><span>' + U.creditsIconHtml() + ' Ricompensa base</span><strong class="mono val-credits">' + S.formatNumber(m.creditsReward) + ' Crediti</strong></div>' +
            '<button type="button" class="inv-item-row inv-item-row-clickable" id="btn-open-prep-backpack"><span>' + U.icon('modules', 'backpack') + ' Zaino</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(bpTotal) + ' / ' + S.formatWeight(bpCap) + ' pt.</span></button>' +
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

  function renderLustrascarpeModalBodyHtml() {
    var active = typeof S.hasActiveStatus === 'function' && S.hasActiveStatus('lustrascarpe');
    var credits = Math.max(0, S.toInt(S.state && S.state.player && S.state.player.credits, 0));
    var cost = 300;
    var disabled = active || credits < cost || Boolean(S.state && S.state.mission && S.state.mission.active);
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet() : null;
    var locDesc = '';
    if (planet && Array.isArray(planet.locations)) {
      var li;
      for (li = 0; li < planet.locations.length; li += 1) {
        if (planet.locations[li] && planet.locations[li].id === 'lustrascarpe') {
          locDesc = planet.locations[li].description || '';
          break;
        }
      }
    }

    return (
      '<div class="lustrascarpe-modal-box">' +
        (locDesc ? '<p class="section-subtitle" style="margin:0 0 8px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
        '<p class="section-subtitle" style="margin:0 0 12px;">Prezzo servizio <em>Lucida Stivali</em>: <strong>' + S.formatNumber(cost) + ' ' + U.creditsIconHtml() + '</strong></p>' +
        '<div class="lustrascarpe-status-row">' +
          '<span>Stato: ' + (active ? '<span class="badge badge-ok">✨ Attivo</span>' : '<span class="badge">Inattivo</span>') + '</span>' +
          '<span class="mono">Crediti: <strong>' + S.formatNumber(credits) + ' ' + U.creditsIconHtml() + '</strong></span>' +
        '</div>' +
        '<div class="btn-row" style="margin-top:14px;">' +
          '<button type="button" class="btn btn-primary" id="btn-buy-lustrascarpe"' + (disabled ? ' disabled' : '') + '>Lucida Stivali</button>' +
        '</div>' +
      '</div>'
    );
  }

  function openLustrascarpeModal() {
    var titleHtml = '<img class="inline-ui-icon row-item-icon loc-title-icon" src="assets/ui/lustrascarpe.png" alt=""> Lustrascarpe';
    U.openModal('Lustrascarpe', renderLustrascarpeModalBodyHtml(), {
      kind: 'location_lustrascarpe',
      titleHtml: titleHtml
    });
  }

  function refreshLustrascarpeModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_lustrascarpe') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderLustrascarpeModalBodyHtml();
    }
  }

  function handleLocationModalClick(e) {
    if (e.target.closest('#btn-buy-lustrascarpe')) {
      var res = typeof S.buyLustrascarpeService === 'function' ? S.buyLustrascarpeService() : { ok: false };
      if (res && res.ok) {
        refreshLustrascarpeModal();
      }
      return true;
    }
    return false;
  }

  function handleMapMissionClick(e) {
    var locBtn = e.target.closest('[data-open-location]');
    if (locBtn) {
      var locId = locBtn.getAttribute('data-open-location');
      var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet() : null;
      var locDef = null;
      if (curPlanet && Array.isArray(curPlanet.locations)) {
        var li;
        for (li = 0; li < curPlanet.locations.length; li += 1) {
          if (curPlanet.locations[li].id === locId) {
            locDef = curPlanet.locations[li];
            break;
          }
        }
      }
      var costDd = locDef && locDef.enterCostDd !== undefined ? S.toInt(locDef.enterCostDd, 5) : 0;
      if (costDd > 0 && typeof S.consumeLocationEntryCost === 'function') {
        var payRes = S.consumeLocationEntryCost(costDd);
        if (!payRes.ok) {
          U.showToast(payRes.message || 'Durabilità degli Stivali insufficiente.', 'err');
          return true;
        }
      }
      if (locId === 'lustrascarpe') {
        openLustrascarpeModal();
      } else if (locId === 'centro_ricerca_meteo' && typeof U.openWeatherCenterModal === 'function') {
        U.openWeatherCenterModal();
      } else if (locId === 'magazzino' && typeof U.openWarehouseModal === 'function') {
        U.openWarehouseModal(curPlanet ? curPlanet.id : 'earth');
      } else if (locId === 'compounder' && typeof U.openCompounderModal === 'function') {
        U.openCompounderModal(curPlanet ? curPlanet.id : 'earth');
      }
      return true;
    }

    var diffBtn = e.target.closest('[data-select-diff]');
    if (diffBtn) {
      var diff = S.toInt(diffBtn.getAttribute('data-select-diff'), 0);
      var selRes = S.selectMission(diff, diff > 0);
      if (!selRes.ok) {
        U.showToast(selRes.message, 'err');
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

    if (e.target.closest('[data-toggle-mission-weights]')) {
      S.uiState.missionShowWeights = !Boolean(S.uiState.missionShowWeights);
      U.renderActiveTab();
      return true;
    }

    if (e.target.closest('[data-toggle-split-pockets]')) {
      if (typeof S.toggleSplitBackpackByPockets === 'function') {
        S.toggleSplitBackpackByPockets();
      }
      return true;
    }

    if (e.target.closest('[data-toggle-mission-pockets]')) {
      S.uiState.missionShowPockets = !Boolean(S.uiState.missionShowPockets);
      U.renderActiveTab();
      return true;
    }

    if (e.target.closest('#btn-start-mission')) {
      var startRes = S.startSelectedMission();
      if (!startRes.ok) {
        U.showToast(startRes.message, 'err');
      }
      return true;
    }

    if (e.target.closest('#btn-shoot-alien')) {
      var shootRes = S.shootAlien();
      if (!shootRes.ok) {
        U.showToast(shootRes.message, 'err');
      } else if (shootRes.outcome === 'death') {
        openDefeatModal(shootRes.summary);
      } else {
        if (shootRes.leveledUp) {
          U.showToast('LEVEL UP! Raggiunto il Livello ' + shootRes.newLevel + '!', 'ok');
        }
        if (typeof U.flushPendingWeatherRecap === 'function') {
          U.flushPendingWeatherRecap();
        }
      }
      return true;
    }

    if (e.target.closest('#btn-escape-mission')) {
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
      var compRes = S.completeMission();
      if (!compRes.ok) {
        U.showToast(compRes.message, 'err');
      } else {
        U.openRecapModal(compRes.recap);
      }
      return true;
    }

    return false;
  }

  U.renderMapTab = renderMapTab;
  U.renderMissionBackpackItems = renderMissionBackpackItems;
  U.renderLastShotBox = renderLastShotBox;
  U.renderMissionTab = renderMissionTab;
  U.openDefeatModal = openDefeatModal;
  U.openEscapeModal = openEscapeModal;
  U.openLustrascarpeModal = openLustrascarpeModal;
  U.handleLocationModalClick = handleLocationModalClick;
  U.handleMapMissionClick = handleMapMissionClick;
})();
