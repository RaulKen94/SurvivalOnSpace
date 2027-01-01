// js/ui/ui-map.js — Vista Mappa Planetaria, Esplorazione Location e Lustrascarpe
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

    var d, m, lockInfo, isSelected, hasAnyMission = false;
    for (d = 1; d <= 4; d += 1) {
      m = planet.missions[d];
      if (!m) {
        continue;
      }
      hasAnyMission = true;
      lockInfo = S.isMissionUnlocked(planet.id, d);
      isSelected = selected === d;
      var skipRule = typeof S.getSkipRecapRule === 'function'
        ? S.getSkipRecapRule(planet.id, d)
        : { skipIfFull: false, skipAlways: false, showIcon: false };
      var skipBadgeHtml = '';
      if (skipRule.showIcon && (skipRule.skipAlways || skipRule.skipIfFull)) {
        skipBadgeHtml = skipRule.skipAlways
          ? '<span class="badge badge-skip-recap" title="Salta sempre il resoconto">⏭️</span>'
          : '<span class="badge badge-skip-recap" title="Salta resoconto se entra tutto">⏩</span>';
      }
      var rightBadgesHtml = '';
      if (skipBadgeHtml || !lockInfo.unlocked) {
        rightBadgesHtml =
          '<span class="mission-option-badges">' +
            skipBadgeHtml +
            (lockInfo.unlocked ? '' : '<span class="badge badge-danger">' + U.escapeHtml(lockInfo.reason) + '</span>') +
          '</span>';
      }
      listHtml += (
        '<button type="button" class="mission-option' +
          (isSelected ? ' selected' : '') +
          (!lockInfo.unlocked ? ' locked' : '') +
        '" data-select-diff="' + d + '"' + (!lockInfo.unlocked ? ' disabled' : '') + '>' +
          '<div class="mission-option-top">' +
            '<span class="mission-option-name">' + U.icon('tabs', 'mission') + ' Difficoltà ' + d + ' — ' + U.escapeHtml(m.name) + '</span>' +
            rightBadgesHtml +
          '</div>' +
          '<div class="mission-option-meta">' +
            '<span>Alieni: <strong>' + U.formatAliensRange(m) + '</strong></span>' +
            '<span>Premio base: <strong class="val-credits">' + U.creditsIconHtml() + ' ' + S.formatNumber(m.creditsReward) + ' Crediti</strong></span>' +
            U.renderFeatureBadges(m.features) +
          '</div>' +
        '</button>'
      );
    }
    if (!hasAnyMission) {
      listHtml += '<p class="section-subtitle" style="margin:8px 0 0;">Nessuna missione ancora disponibile su questo ' + U.escapeHtml((planet.bodyType || 'corpo celeste').toLowerCase()) + '.</p>';
    }

    var gs = S.state.globalScore;
    var gsTarget = S.GLOBAL_SCORE_TARGET;
    var gsPct = U.percentInt(gs.streak, gsTarget);

    var locsHtml = '';
    var hasShine = typeof S.hasActiveStatus === 'function' && S.hasActiveStatus('lustrascarpe');
    var i, loc, isLocked, locIconHtml, locCostDd, costPartHtml, locBtnHtml, effCostDd, implemented, whServiceActive, whRemSec, whTimerHtml;
    for (i = 0; i < planet.locations.length; i += 1) {
      loc = planet.locations[i];
      isLocked = Boolean(
        (loc.unlockFlag && !(S.state.storyFlags && S.state.storyFlags[loc.unlockFlag])) ||
        (loc.unlockBookId && !(typeof S.isBookOpened === 'function' && S.isBookOpened(loc.unlockBookId)))
      );
      if (isLocked) {
        locsHtml += (
          '<div class="module-card location-card-locked">' +
            '<div>' +
              '<div class="module-card-head">' +
                '<h3 class="module-card-title">🗺️ ?</h3>' +
              '</div>' +
              '<p class="module-card-desc" style="margin-top:6px;">Location ancora da sbloccare.</p>' +
            '</div>' +
          '</div>'
        );
        continue;
      }
      locIconHtml = loc.iconPath
        ? '<img class="inline-ui-icon row-item-icon loc-title-icon" src="' + U.escapeHtml(loc.iconPath) + '" alt="' + U.escapeHtml(loc.name) + '"> '
        : (loc.icon ? loc.icon + ' ' : '');
      locCostDd = loc.enterCostDd !== undefined ? S.toInt(loc.enterCostDd, 5) : 5;
      whServiceActive = loc.handler === 'warehouse' && typeof S.isWarehouseServiceActive === 'function' && S.isWarehouseServiceActive(planet.id);
      whRemSec = whServiceActive && typeof S.getWarehouseServiceRemainingSec === 'function' ? S.getWarehouseServiceRemainingSec(planet.id) : 0;
      whTimerHtml = whServiceActive
        ? '<div class="wh-map-timer mono" data-wh-timer="' + U.escapeHtml(planet.id) + '">' + U.icon('stats', 'turns') + ' ' + S.formatDuration(whRemSec) + '</div>'
        : '';
      effCostDd = (locCostDd > 0 && hasShine) ? 0 : locCostDd;
      implemented = !loc.inaccessible && Boolean(loc.handler && loc.handler !== 'unimplemented');
      var tavernStatus = loc.handler === 'tavern' && typeof S.getTavernTimeStatus === 'function'
        ? S.getTavernTimeStatus(planet.id)
        : null;
      var tavernClosed = Boolean(tavernStatus && tavernStatus.isClosed);
      var tavernClosingSoon = Boolean(tavernStatus && tavernStatus.isClosingSoon);
      costPartHtml = (locCostDd > 0 && !whServiceActive)
        ? '<span class="loc-btn-sep">·</span><span class="loc-btn-cost' + (hasShine && implemented ? ' is-free' : '') + '">' + S.formatNumber(implemented ? effCostDd : locCostDd) + U.ddIconHtml() + '</span>'
        : '';
      if (implemented && !tavernClosed) {
        locBtnHtml = '<button type="button" class="btn btn-location-visit btn-sm" data-open-location="' + U.escapeHtml(loc.id) + '"' + (S.state.mission.active ? ' disabled' : '') + '><span class="loc-btn-main">' + U.icon('equip', 'boots') + ' Visita</span>' + costPartHtml + '</button>';
      } else {
        locBtnHtml = '<button type="button" class="btn btn-location-visit btn-sm" disabled><span class="loc-btn-main">' + U.icon('equip', 'boots') + ' Visita</span>' + costPartHtml + '</button>';
      }
      var wcCd = loc.handler === 'weather_center' && typeof S.getActiveWeatherResearchCooldown === 'function'
        ? S.getActiveWeatherResearchCooldown()
        : { active: false, remainingSec: 0 };
      var cornerBadgeHtml = '';
      if (tavernClosingSoon) {
        cornerBadgeHtml = '<span class="loc-cd-corner-badge" data-tavern-closing-badge="1">In chiusura</span>';
      } else if (wcCd.active) {
        cornerBadgeHtml = '<span class="loc-cd-corner-badge" data-wc-map-timer="1">' + U.icon('stats', 'turns') + ' ' + S.formatDuration(wcCd.remainingSec) + '</span>';
      }
      var closedNoteHtml = tavernClosed
        ? '<p class="loc-closed-note">Chiusa (06:00–00:00)</p>'
        : '';
      locsHtml += (
        '<div class="module-card' + (cornerBadgeHtml ? ' has-loc-cd-corner' : '') + '">' +
          cornerBadgeHtml +
          '<div>' +
            '<div class="module-card-head">' +
              '<h3 class="module-card-title">' + locIconHtml + U.escapeHtml(loc.name) + '</h3>' +
            '</div>' +
            '<p class="module-card-desc" style="margin-top:6px;">' + U.renderRichTextHtml(loc.description) + '</p>' +
            closedNoteHtml +
            whTimerHtml +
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
      bootsPillHtml = '<span class="boots-dd-pill' + (bootsDd <= 0 ? ' is-alert' : '') + '">Stivali: <span class="boots-dd-val">' + S.formatNumber(bootsDd) + '/' + S.formatNumber(bootsMaxDd) + ' ' + U.ddIconHtml() + '</span></span>';
    }

    container.innerHTML = (
      '<div class="section-header">' +
        '<div>' +
          '<h1 class="section-title">' + U.icon('tabs', 'map') + ' Mappa Planetaria — ' + U.icon('stats', 'planet') + ' ' + U.escapeHtml(planet.name) + '</h1>' +
          '<p class="section-subtitle">' + U.escapeHtml(planet.subtitle) + '</p>' +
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
        '<p class="section-subtitle">' +
          (S.toInt(gs.streak, 0) <= 0
            ? 'Non attivo'
            : ('Attivo: <strong>' + U.escapeHtml(U.formatGlobalScoreActive(gs.activeKey)) + '</strong>')) +
        '</p>' +
      '</div>' +
      '<div class="panel" data-map-section="explore">' +
        '<div class="panel-title"><span>' + U.icon('equip', 'boots') + ' Esplorazione ' + U.escapeHtml(planet.bodyType || 'Pianeta') + '</span>' + bootsPillHtml + '</div>' +
        '<div class="grid-2">' + locsHtml + '</div>' +
      '</div>' +
      (typeof U.renderStatusBarPanel === 'function' ? U.renderStatusBarPanel() : '')
    );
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

    var statusDef = typeof S.getStatusDef === 'function' ? S.getStatusDef('lustrascarpe') : null;
    var statusIconPath = (statusDef && statusDef.iconPath) || 'assets/status/lustrascarpe.png';
    var statusDesc = typeof S.getStatusDescription === 'function'
      ? S.getStatusDescription('lustrascarpe')
      : ((statusDef && statusDef.description) || '');

    return (
      '<div class="lustrascarpe-modal-box">' +
        (locDesc ? '<p class="section-subtitle" style="margin:0 0 12px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
        '<div class="lustrascarpe-effect-card">' +
          '<img class="lustrascarpe-status-icon" src="' + U.escapeHtml(statusIconPath) + '" alt="Lustrascarpe" data-hover-entity="status" data-hover-id="lustrascarpe" data-status-zoom="lustrascarpe">' +
          '<div class="lustrascarpe-effect-info">' +
            '<div class="lustrascarpe-effect-title">Ottieni lo status <em>Lustrascarpe</em></div>' +
            '<div class="lustrascarpe-effect-desc">' + U.renderRichTextHtml(statusDesc) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lustrascarpe-status-row">' +
          '<span>Stato: <strong>' + (active ? '✨ Attivo' : 'Inattivo') + '</strong></span>' +
          '<span class="mono">Crediti: <strong>' + S.formatNumber(credits) + ' ' + U.creditsIconHtml() + '</strong></span>' +
        '</div>' +
        '<div class="lustrascarpe-foot-row">' +
          '<span>Prezzo: <strong>' + S.formatNumber(cost) + ' ' + U.creditsIconHtml() + '</strong></span>' +
          '<button type="button" class="btn btn-primary" id="btn-buy-lustrascarpe"' + (disabled ? ' disabled' : '') + '>Lucida Stivali</button>' +
        '</div>' +
      '</div>'
    );
  }

  function openLustrascarpeModal() {
    var titleHtml = '<span class="modal-title-main"><img class="inline-ui-icon row-item-icon loc-title-icon" src="assets/ui/lustrascarpe.png" alt=""> Lustrascarpe</span>';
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

  function handleMapClick(e) {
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
      var curPlanetId = curPlanet ? curPlanet.id : 'earth';
      var locHandler = locDef && locDef.handler ? locDef.handler : '';
      var costDd = locDef && locDef.enterCostDd !== undefined ? S.toInt(locDef.enterCostDd, 5) : 0;
      var isFreeActiveWarehouse = locHandler === 'warehouse' && typeof S.isWarehouseServiceActive === 'function' && S.isWarehouseServiceActive(curPlanetId);
      if (!isFreeActiveWarehouse && costDd > 0 && typeof S.consumeLocationEntryCost === 'function') {
        var payRes = S.consumeLocationEntryCost(costDd);
        if (!payRes.ok) {
          U.showToast(payRes.message || 'Durabilità degli Stivali insufficiente.', 'err');
          return true;
        }
      }
      if (locHandler === 'tavern') {
        var tStatus = typeof S.getTavernTimeStatus === 'function' ? S.getTavernTimeStatus(curPlanetId) : { isClosed: false };
        if (tStatus.isClosed) {
          U.showToast('La Locanda Intergalattica è chiusa (apre alle 06:00).', 'err');
          return true;
        }
      }
      if (typeof S.recordLocationVisit === 'function') {
        S.recordLocationVisit(locId);
      }
      if (locHandler === 'tavern' && typeof U.openTavernModal === 'function') {
        U.openTavernModal(curPlanetId);
      } else if (locHandler === 'shoeshine') {
        openLustrascarpeModal();
      } else if (locHandler === 'message' && locDef) {
        var msgText = locDef.messageText || '';
        if (locDef.id === 'casa_di_robert' && typeof S.hasStoryFlag === 'function' && S.hasStoryFlag('earth_boss_leviathan_defeated')) {
          msgText = 'C\'è un biglietto di Robert sulla porta: «Sono tornato al Centro Meccanico Spaziale! Passa pure in officina quando vuoi!»';
        }
        U.openModal(
          locDef.messageTitle || locDef.name,
          '<p class="section-subtitle" style="margin:0;">' + U.escapeHtml(msgText) + '</p>',
          { kind: 'location_message_' + locDef.id }
        );
      } else if (locHandler === 'weather_center' && typeof U.openWeatherCenterModal === 'function') {
        U.openWeatherCenterModal();
      } else if (locHandler === 'warehouse' && typeof U.openWarehouseModal === 'function') {
        U.openWarehouseModal(curPlanetId);
      } else if (locHandler === 'compounder' && typeof U.openCompounderModal === 'function') {
        U.openCompounderModal(curPlanetId);
      } else if (locHandler === 'fuel_pump' && typeof U.openFuelPumpModal === 'function') {
        U.openFuelPumpModal(curPlanetId);
      } else if (locHandler === 'mechanic' && typeof U.openMechanicModal === 'function') {
        U.openMechanicModal(curPlanetId);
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

    return false;
  }

  U.renderMapTab = renderMapTab;
  U.openLustrascarpeModal = openLustrascarpeModal;
  U.refreshLustrascarpeModal = refreshLustrascarpeModal;
  U.handleLocationModalClick = handleLocationModalClick;
  U.handleMapClick = handleMapClick;
})();
