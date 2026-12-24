// js/ui-locations.js — UI Centro di Ricerca Meteo, Magazzino Planetario (3 colonne) e Compounder
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var weatherCenterState = {
    expandedReportId: null
  };

  var warehouseSession = {
    planetId: 'earth',
    unlocked: false,
    showAmmo: false,
    showWeights: false
  };

  var compounderSession = {
    planetId: 'earth',
    paidOnce: false,
    selectedRecipeId: 'medikit',
    staged: [], // [{ itemId, sourceZone, qty }]
    showWeights: false
  };

  var activeLocDragCleanup = null;

  function abortLocationsPointerDrag() {
    if (typeof activeLocDragCleanup === 'function') {
      activeLocDragCleanup();
    }
  }

  function resetLocationModalSession() {
    abortLocationsPointerDrag();
    if (typeof U.closeDragQtyPopover === 'function') {
      U.closeDragQtyPopover();
    }
    warehouseSession.unlocked = false;
    compounderSession.paidOnce = false;
    compounderSession.staged = [];
  }

  // --- Tooltip Meteo Unificato ---

  function renderWeatherReportParamsHtml(weatherId, planetId, isFullUnlocked) {
    var def = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(weatherId) : null;
    if (!def) {
      return '';
    }
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : null;
    var banned = typeof S.getWeatherBannedItems === 'function' ? S.getWeatherBannedItems(weatherId, pid) : [];
    var banHtml = '';
    if (banned.length === 0) {
      banHtml = '<strong>Nessuno</strong>';
    } else {
      var bItems = banned.map(function (id) {
        return '<li>' + U.escapeHtml((S.ITEMS[id] && S.ITEMS[id].name) || id) + '</li>';
      }).join('');
      banHtml = '<ul class="weather-bullet-list">' + bItems + '</ul>';
    }

    var statusHtml = '<strong>???</strong>';
    if (isFullUnlocked) {
      var statusDiffLines = [];
      var d;
      for (d = 1; d <= 4; d += 1) {
        var rules = planet && planet.weatherByDifficulty && planet.weatherByDifficulty[d] && planet.weatherByDifficulty[d].statusMatrix && planet.weatherByDifficulty[d].statusMatrix[def.id];
        if (rules && rules.length > 0) {
          statusDiffLines.push('<li>Diff. ' + d + ': <strong>' + U.escapeHtml(formatStatusComboList(rules)) + '</strong></li>');
        }
      }
      statusHtml = statusDiffLines.length > 0
        ? '<ul class="weather-bullet-list">' + statusDiffLines.join('') + '</ul>'
        : '<strong>Nessuno</strong>';
    }

    var er = typeof S.getEffectiveWeatherErosion === 'function'
      ? S.getEffectiveWeatherErosion(weatherId, pid)
      : { weather: Math.max(0, S.toInt(def.erosionValue, 0)), planet: 0, total: Math.max(0, S.toInt(def.erosionValue, 0)) };
    var erosionLine = er.planet > 0
      ? ('<strong>' + S.formatNumber(er.total) + '</strong> (' + S.formatNumber(er.weather) + ' + <span class="erosion-planet-val">' + S.formatNumber(er.planet) + '</span>)')
      : ('<strong>' + S.formatNumber(er.total) + '</strong>');

    return (
      '<div class="weather-report-list">' +
        '<div>Valore Erosione: ' + erosionLine + '</div>' +
        '<div>% Erosione: <strong>' + (isFullUnlocked ? (S.formatNumber(def.erosionChancePct) + '%') : '???') + '</strong></div>' +
        '<div>% Miss: <strong>+' + S.formatNumber(def.missChancePct) + '%</strong></div>' +
        '<div>Exp Bonus: <strong>' + (isFullUnlocked ? ('+' + S.formatNumber(def.expBonus)) : '???') + '</strong></div>' +
        '<div>% Exp Bonus: <strong>' + (isFullUnlocked ? (S.formatNumber(def.expBonusChancePct) + '%') : '???') + '</strong></div>' +
        '<div>Oggetti Bannati: ' + banHtml + '</div>' +
        '<div>Status associati: ' + statusHtml + '</div>' +
      '</div>'
    );
  }

  function renderBriefingWeatherHoverHtml(difficulty, opts) {
    var diff = S.toInt(difficulty, 1);
    var planetId = (opts && opts.planet) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(planetId) : null;
    var byDiff = planet && planet.weatherByDifficulty ? planet.weatherByDifficulty[diff] : null;
    var weights = byDiff && Array.isArray(byDiff.weights) ? byDiff.weights : [{ id: 'cielo_limpido', chance: 100 }];
    var itemsHtml = weights.map(function (wt) {
      var wDef = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(wt.id) : null;
      var discovered = typeof S.isWeatherDiscovered === 'function' ? S.isWeatherDiscovered(wt.id) : false;
      var label = discovered ? U.escapeHtml(wDef ? wDef.name : wt.id) : '???';
      return '<li><strong>' + S.formatNumber(wt.chance) + '%</strong> · ' + label + '</li>';
    }).join('');
    return (
      '<div class="entity-tt-head"><strong class="entity-tt-name">Probabilità Meteo (Diff. ' + S.formatNumber(diff) + ')</strong></div>' +
      '<div class="entity-tt-status-meta"><ul class="weather-bullet-list">' + itemsHtml + '</ul></div>'
    );
  }

  function renderWeatherHoverHtml(weatherId, opts) {
    var def = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(weatherId) : null;
    if (!def) {
      return '';
    }
    var planetId = (opts && opts.planet) || (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var st = typeof S.getWeatherResearchState === 'function' ? S.getWeatherResearchState(weatherId) : { analyzed: false, completed: false, count: 0, target: 1 };

    var body = '';
    if (st.completed) {
      body = '<div class="entity-tt-status-meta">' + renderWeatherReportParamsHtml(weatherId, planetId, true) + '</div>';
    } else if (st.analyzed) {
      body = (
        '<div class="entity-tt-status-meta">' + renderWeatherReportParamsHtml(weatherId, planetId, false) + '</div>' +
        '<div class="entity-tt-desc">Ricerche: <strong>' + S.formatNumber(st.count) + ' / ' + S.formatNumber(st.target) + '</strong></div>'
      );
    } else {
      body = '<div class="entity-tt-desc">Condizione non ancora analizzata. Usa un <strong>' + U.icon('items', 'pallone_sonda_aerostatico') + ' Pallone Sonda Aerostatico</strong> durante una missione con questo meteo.</div>';
    }

    return (
      '<div class="entity-tt-head"><strong class="entity-tt-name">' + U.escapeHtml(def.name) + '</strong></div>' +
      body
    );
  }

  // --- Centro di Ricerca Meteo ---

  function formatStatusComboList(rules) {
    if (!Array.isArray(rules) || rules.length === 0) {
      return 'Nessuno';
    }
    return rules.map(function (r) {
      var names = (r.statuses || []).map(function (sid) {
        var sd = typeof S.getStatusDef === 'function' ? S.getStatusDef(sid) : null;
        return sd ? sd.name : sid;
      }).join(' + ');
      return S.formatNumber(r.chance) + '%: ' + names;
    }).join(' · ');
  }

  function getLocationDescription(planetId, locId) {
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(planetId) : null;
    if (!planet || !Array.isArray(planet.locations)) {
      return '';
    }
    var i;
    for (i = 0; i < planet.locations.length; i += 1) {
      if (planet.locations[i] && planet.locations[i].id === locId) {
        return planet.locations[i].description || '';
      }
    }
    return '';
  }

  function renderWeatherRewardSummaryHtml(def) {
    var rew = def.researchReward || {};
    var parts = [];
    if (rew.credits > 0) {
      parts.push(S.formatNumber(rew.credits) + ' ' + U.creditsIconHtml());
    }
    if (rew.liquids > 0) {
      parts.push(S.formatNumber(rew.liquids) + ' ' + U.icon('stats', 'liquids'));
    }
    (rew.items || []).forEach(function (it) {
      var itemDef = S.ITEMS && S.ITEMS[it.id];
      var nm = itemDef ? itemDef.name : it.id;
      parts.push(S.formatNumber(it.qty || 1) + '× ' + U.escapeHtml(nm));
    });
    (rew.unlocks || []).forEach(function (u) {
      parts.push('Sblocca: ' + U.escapeHtml(u.label || ''));
    });
    return parts.join(' · ');
  }

  function renderWeatherCenterModalBody() {
    var planetId = (S.state.player && S.state.player.planetId) || 'earth';
    var weathers = typeof S.getAllWeathers === 'function' ? S.getAllWeathers() : [];
    var cards = '';
    var i, def, st, cdBtnHtml, detailsHtml, actionRow, cardTitle, badgeClass, badgeLabel;

    for (i = 0; i < weathers.length; i += 1) {
      def = weathers[i];
      st = S.getWeatherResearchState(def.id);
      detailsHtml = '';
      actionRow = '';
      cardTitle = '???';
      badgeClass = '';
      badgeLabel = 'Bloccato';

      if (!st.discovered && !st.analyzed) {
        cardTitle = '???';
        badgeLabel = 'Bloccato';
      } else if (st.discovered && !st.analyzed) {
        cardTitle = U.escapeHtml(def.name);
        badgeLabel = 'Non analizzato';
      } else {
        cardTitle = U.escapeHtml(def.name);
        if (st.completed) {
          badgeClass = 'badge-ok';
          badgeLabel = 'Completata';
          actionRow = (
            '<button type="button" class="btn btn-ghost btn-sm" data-wc-toggle-report="' + U.escapeHtml(def.id) + '">' + U.icon('items', 'pallone_sonda_aerostatico') + ' Consulta Rilevamento</button>' +
            (st.rewardClaimed
              ? '<span class="badge badge-ok">Premio riscattato</span>'
              : '<button type="button" class="btn btn-primary btn-sm" data-wc-claim-reward="' + U.escapeHtml(def.id) + '">Riscatta Premio Ricerca</button>')
          );
        } else {
          badgeClass = 'badge-cyan';
          badgeLabel = S.formatNumber(st.count) + ' / ' + S.formatNumber(st.target);
          if (st.remainingSec > 0) {
            cdBtnHtml = '<button type="button" class="btn btn-sm btn-ghost" data-weather-cd-btn="' + U.escapeHtml(def.id) + '" disabled>In ricarica: ' + S.formatDuration(st.remainingSec) + '</button>';
          } else {
            cdBtnHtml = '<button type="button" class="btn btn-primary btn-sm" data-weather-cd-btn="' + U.escapeHtml(def.id) + '" data-wc-research="' + U.escapeHtml(def.id) + '">Esegui Ricerca (' + S.formatNumber(def.researchCooldownMin) + ' min)</button>';
          }
          detailsHtml = '<p class="section-subtitle" style="margin:6px 0 0;">Completa le ' + S.formatNumber(st.target) + ' ricerche per svelare tutti i parametri e sbloccare il premio ricerca.</p>';
          actionRow = (
            '<button type="button" class="btn btn-ghost btn-sm" data-wc-toggle-report="' + U.escapeHtml(def.id) + '">' + U.icon('items', 'pallone_sonda_aerostatico') + ' Consulta Rilevamento</button>' +
            cdBtnHtml
          );
        }
      }

      cards += (
        '<div class="weather-center-card">' +
          '<div class="weather-center-head">' +
            '<strong class="weather-center-name">' + cardTitle + '</strong>' +
            '<span class="badge' + (badgeClass ? ' ' + badgeClass : '') + '">' + badgeLabel + '</span>' +
          '</div>' +
          detailsHtml +
          (actionRow ? '<div class="btn-row" style="margin-top:10px;">' + actionRow + '</div>' : '') +
        '</div>'
      );
    }

    var locDesc = getLocationDescription(planetId, 'centro_ricerca_meteo');
    return (
      (locDesc ? '<p class="section-subtitle" style="margin:0 0 8px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
      '<p class="section-subtitle" style="margin-bottom:12px;">Ricerche effettuate: <strong class="mono">' + S.formatNumber((S.state.stats && S.state.stats.weatherResearches) || 0) + '</strong></p>' +
      '<div class="weather-center-list">' + cards + '</div>'
    );
  }

  function openWeatherCenterModal() {
    weatherCenterState.expandedReportId = null;
    U.openModal(U.icon('modules', 'weatherCenter') + ' Centro di Ricerca Meteo', renderWeatherCenterModalBody(), {
      kind: 'location_weather_center',
      size: 'xl'
    });
  }

  function refreshWeatherCenterModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_weather_center') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderWeatherCenterModalBody();
    }
  }

  // --- Magazzino Planetario (3 colonne) ---

  function renderLocZoneControls(zoneKey, activeMode) {
    var modes = [
      { id: 'single', label: '1️⃣' },
      { id: 'all', label: '⏩' },
      { id: 'slider', label: '🔢' }
    ];
    var modeBtns = '';
    var i, m, isAct;
    for (i = 0; i < modes.length; i += 1) {
      m = modes[i];
      isAct = activeMode === m.id;
      modeBtns += '<button type="button" class="inv-mode-btn' + (isAct ? ' active' : '') + '" data-loc-drag-mode="' + zoneKey + '|' + m.id + '">' + m.label + '</button>';
    }
    return (
      '<div class="inv-header-controls">' +
        '<button type="button" class="inv-icon-toggle inv-ammo-toggle' + (warehouseSession.showAmmo ? ' active' : '') + '" data-wh-toggle-ammo="1" title="Mostra/nascondi munizioni">' + U.ammoIconHtml() + '</button>' +
        '<button type="button" class="inv-icon-toggle inv-weight-toggle' + (warehouseSession.showWeights ? ' active' : '') + '" data-wh-toggle-weights="1" title="Mostra/nascondi peso">' + U.weightIconHtml() + '</button>' +
        '<div class="inv-mode-group">' + modeBtns + '</div>' +
      '</div>'
    );
  }

  function renderLocZoneItemsHtml(zoneKey, container, showWeights, showAmmoFlag, dragAttrName, planetId, includePatches) {
    var itemsMap = (container && container.items) || {};
    var keys = Object.keys(itemsMap);
    var html = '';
    if (showAmmoFlag && dragAttrName === 'data-wh-zone') {
      var ammoQty = Math.max(0, S.toInt(container && container.ammo, 0));
      if (ammoQty > 0) {
        var ammoW = S.fromWeightTenths(ammoQty * S.toWeightTenths(S.AMMO_WEIGHT));
        html += (
          '<div class="inv-ammo-subsection">' +
            '<div class="inv-item-card inv-ammo-card inv-item-draggable" data-loc-source="' + zoneKey + '" data-loc-kind="ammo" data-loc-item="ammo" data-hover-entity="ammo" data-hover-id="ammo" data-hover-qty="' + ammoQty + '"' + (zoneKey !== 'backpack' ? ' data-hover-cargo="1"' : '') + '>' +
              '<div class="inv-item-row"><div class="inv-item-info"><span class="inv-item-title-line">' +
                '<span class="inv-item-qty-left">×' + S.formatNumber(ammoQty) + '</span>' +
                '<strong class="inv-item-name">' + U.ammoIconHtml(null, 'row-item-icon') + ' Munizioni</strong>' +
                (showWeights ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(ammoW) + ' pt.</span>' : '') +
              '</span></div></div>' +
            '</div>' +
          '</div>'
        );
      } else {
        html += '<div class="inv-ammo-subsection"><p class="inv-ammo-empty">Nessuna munizione.</p></div>';
      }
    }

    var rows = '';
    var i, id, qty, def, lineW, iconHtml;
    for (i = 0; i < keys.length; i += 1) {
      id = keys[i];
      qty = S.toInt(itemsMap[id], 0);
      def = S.ITEMS[id];
      if (!def || qty <= 0) {
        continue;
      }
      lineW = S.fromWeightTenths(S.toWeightTenths(def.weight) * qty);
      iconHtml = U.itemIconHtml(def, 'row-item-icon');
      rows += (
        '<div class="inv-item-card inv-item-draggable" data-loc-source="' + zoneKey + '" data-loc-kind="item" data-loc-item="' + U.escapeHtml(id) + '" data-hover-entity="item" data-hover-id="' + U.escapeHtml(id) + '" data-hover-qty="' + qty + '">' +
          '<div class="inv-item-row"><div class="inv-item-info"><span class="inv-item-title-line">' +
            '<span class="inv-item-qty-left">×' + S.formatNumber(qty) + '</span>' +
            '<strong class="inv-item-name">' + (iconHtml ? iconHtml + ' ' : '') + U.escapeHtml(def.name) + '</strong>' +
            (showWeights ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(lineW) + ' pt.</span>' : '') +
          '</span></div></div>' +
        '</div>'
      );
    }

    if (includePatches && typeof S.getUnattachedPatches === 'function') {
      var pList = S.getUnattachedPatches(zoneKey, planetId);
      var pzIcon = U.itemIconHtml(S.ITEMS.pezza || { iconPath: 'assets/items/pezza.png', name: 'Pezza' }, 'row-item-icon');
      var pj, pz;
      for (pj = 0; pj < pList.length; pj += 1) {
        pz = pList[pj];
        rows += (
          '<div class="inv-item-card inv-item-draggable" data-loc-source="' + zoneKey + '" data-loc-kind="patch" data-loc-item="' + U.escapeHtml(pz.uid) + '" data-hover-entity="patch" data-hover-id="' + U.escapeHtml(pz.uid) + '">' +
            '<div class="inv-item-row"><div class="inv-item-info"><span class="inv-item-title-line">' +
              '<strong class="inv-item-name">' + (pzIcon ? pzIcon + ' ' : '') + 'Pezza ' + U.escapeHtml(pz.uid) + ' · Liv. ' + S.toInt(pz.level, 1) + '</strong>' +
              (showWeights ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(S.PATCH_WEIGHT || 0.1) + ' pt.</span>' : '') +
            '</span></div></div>' +
          '</div>'
        );
      }
    }

    if (!rows) {
      return html + '<p class="section-subtitle" style="margin-top:8px;">Vuoto.</p>';
    }
    return html + '<div class="inv-item-list">' + rows + '</div>';
  }

  function renderWarehouseModalBody() {
    var pid = warehouseSession.planetId || 'earth';
    var wh = S.ensureWarehouse(pid);
    var whUsed = S.getWarehouseItemsWeight(pid);
    var whMax = S.getWarehouseMaxWeight(pid);
    var overflow = S.isWarehouseOverflow(pid);
    var pp = Math.max(0, S.toInt(S.state.player && S.state.player.passepartout, 0));

    var locDesc = getLocationDescription(pid, 'magazzino');
    if (!warehouseSession.unlocked) {
      return (
        '<div class="lustrascarpe-modal-box">' +
          '<p class="section-subtitle" style="margin:0 0 10px;">' + U.renderRichTextHtml(locDesc || 'Deposito planetario per stoccare oggetti, munizioni e pezze. Richiede 1 🫆 per accedere al servizio.') + '</p>' +
          (overflow ? '<p class="feedback-line feedback-err" style="margin-bottom:10px;">Magazzino in overflow (' + S.formatWeight(whUsed) + ' / ' + S.formatWeight(whMax) + ' pt.): puoi solo ritirare finché il peso non rientra nel limite.</p>' : '') +
          '<div class="lustrascarpe-status-row">' +
            '<span>Capienza: <span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(whUsed) + ' / ' + S.formatWeight(whMax) + ' pt.</span></span>' +
            '<span class="mono">' + U.icon('stats', 'passepartout') + ' Passepartout: <strong>' + S.formatNumber(pp) + '</strong></span>' +
          '</div>' +
          '<div class="btn-row" style="margin-top:14px;">' +
            '<button type="button" class="btn btn-primary" id="btn-unlock-warehouse"' + (pp < 1 ? ' disabled' : '') + '>Accedi al Servizio Magazzino (1 ' + U.icon('stats', 'passepartout') + ')</button>' +
          '</div>' +
        '</div>'
      );
    }

    var prefs = S.state.preferences || {};
    var bpUsed = S.getBackpackTotalWeight();
    var cgUsed = S.getCargoItemsWeight();
    var cgMax = S.getCargoMaxWeight();

    return (
      (locDesc ? '<p class="section-subtitle" style="margin:0 0 10px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
      (overflow ? '<p class="feedback-line feedback-err" style="margin-bottom:10px;">Magazzino in overflow (' + S.formatWeight(whUsed) + ' / ' + S.formatWeight(whMax) + ' pt.): puoi solo ritirare finché il peso non rientra nel limite.</p>' : '') +
      '<div class="warehouse-grid-3">' +
        '<div class="panel inv-drop-zone" data-wh-zone="warehouse">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'warehouse') + ' Magazzino</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(whUsed) + ' / ' + S.formatWeight(whMax) + ' pt.</span></div>' +
          renderLocZoneControls('warehouse', prefs.warehouseDragMode || 'all') +
          renderLocZoneItemsHtml('warehouse', wh, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', pid, true) +
        '</div>' +
        '<div class="panel inv-drop-zone" data-wh-zone="backpack">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'backpack') + ' Zaino</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(bpUsed) + ' / ' + S.formatWeight(S.state.backpack.maxWeight) + ' pt.</span></div>' +
          renderLocZoneControls('backpack', prefs.backpackDragMode || 'all') +
          renderLocZoneItemsHtml('backpack', S.state.backpack, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', pid, true) +
        '</div>' +
        '<div class="panel inv-drop-zone" data-wh-zone="cargo">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'cargo') + ' Stiva</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(cgUsed) + ' / ' + S.formatWeight(cgMax) + ' pt.</span></div>' +
          renderLocZoneControls('cargo', prefs.cargoDragMode || 'slider') +
          renderLocZoneItemsHtml('cargo', S.state.cargo, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', pid, true) +
        '</div>' +
      '</div>'
    );
  }

  function openWarehouseModal(planetId) {
    warehouseSession.planetId = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    warehouseSession.unlocked = false;
    warehouseSession.showAmmo = Boolean(S.state.preferences && S.state.preferences.showAmmoSection);
    warehouseSession.showWeights = Boolean(S.state.preferences && S.state.preferences.showItemWeights);
    U.openModal(U.icon('modules', 'warehouse') + ' Magazzino', renderWarehouseModalBody(), {
      kind: 'location_warehouse',
      size: 'full'
    });
  }

  function refreshWarehouseModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_warehouse') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderWarehouseModalBody();
    }
  }

  // --- Compounder ---

  function getStagedQtyForItem(itemId) {
    var total = 0;
    var i;
    for (i = 0; i < compounderSession.staged.length; i += 1) {
      if (compounderSession.staged[i].itemId === itemId) {
        total += S.toInt(compounderSession.staged[i].qty, 0);
      }
    }
    return total;
  }

  function stageIngredientIntoCompounder(itemId, sourceZone) {
    var rec = S.COMPOUNDER_RECIPES && S.COMPOUNDER_RECIPES[compounderSession.selectedRecipeId];
    if (!rec) {
      return false;
    }
    var need = 0;
    var i;
    for (i = 0; i < rec.ingredients.length; i += 1) {
      if (rec.ingredients[i].itemId === itemId) {
        need = S.toInt(rec.ingredients[i].qty, 0);
        break;
      }
    }
    if (need <= 0) {
      U.showToast('Questo oggetto non fa parte della ricetta selezionata.', 'err');
      return false;
    }
    var curStaged = getStagedQtyForItem(itemId);
    if (curStaged >= need) {
      return false;
    }
    var z = sourceZone === 'cargo' ? 'cargo' : 'backpack';
    var srcAvail = S.toInt((z === 'cargo' ? S.state.cargo.items : S.state.backpack.items)[itemId], 0);
    var alreadyFromZone = 0;
    for (i = 0; i < compounderSession.staged.length; i += 1) {
      if (compounderSession.staged[i].itemId === itemId && compounderSession.staged[i].sourceZone === z) {
        alreadyFromZone += compounderSession.staged[i].qty;
      }
    }
    if (srcAvail <= alreadyFromZone) {
      return false;
    }
    var found = null;
    for (i = 0; i < compounderSession.staged.length; i += 1) {
      if (compounderSession.staged[i].itemId === itemId && compounderSession.staged[i].sourceZone === z) {
        found = compounderSession.staged[i];
        break;
      }
    }
    if (found) {
      found.qty += 1;
    } else {
      compounderSession.staged.push({ itemId: itemId, sourceZone: z, qty: 1 });
    }
    refreshCompounderModal();
    return true;
  }

  function unstageOneIngredient(itemId) {
    var i;
    for (i = compounderSession.staged.length - 1; i >= 0; i -= 1) {
      if (compounderSession.staged[i].itemId === itemId) {
        compounderSession.staged[i].qty -= 1;
        if (compounderSession.staged[i].qty <= 0) {
          compounderSession.staged.splice(i, 1);
        }
        refreshCompounderModal();
        return;
      }
    }
  }

  function renderCompounderModalBody() {
    var pid = compounderSession.planetId || 'earth';
    var recipes = S.getUnlockedRecipesForPlanet(pid);
    if (recipes.length === 0) {
      return '<p class="section-subtitle">Nessuna ricetta sbloccata su questo corpo celeste.</p>';
    }
    var rec = S.COMPOUNDER_RECIPES[compounderSession.selectedRecipeId] || recipes[0];
    compounderSession.selectedRecipeId = rec.id;
    var outDef = S.ITEMS[rec.outputItemId];
    var needPay = !compounderSession.paidOnce;
    var pp = Math.max(0, S.toInt(S.state.player && S.state.player.passepartout, 0));

    var allReady = true;
    var slotsHtml = '';
    var i, ing, ingDef, cur, done;
    for (i = 0; i < rec.ingredients.length; i += 1) {
      ing = rec.ingredients[i];
      ingDef = S.ITEMS[ing.itemId];
      cur = getStagedQtyForItem(ing.itemId);
      done = cur >= ing.qty;
      if (!done) {
        allReady = false;
      }
      slotsHtml += (
        '<button type="button" class="compounder-slot' + (done ? ' is-filled' : '') + '" data-cmp-unstage="' + U.escapeHtml(ing.itemId) + '" title="Clicca per rimuovere 1 unità">' +
          '<span>' + U.itemIconHtml(ingDef, 'row-item-icon') + ' ' + U.escapeHtml(ingDef ? ingDef.name : ing.itemId) + '</span>' +
          '<strong class="mono">' + S.formatNumber(cur) + ' / ' + S.formatNumber(ing.qty) + '</strong>' +
        '</button>'
      );
    }

    var canCraft = allReady && (!needPay || pp >= 1);
    var savedShowW = compounderSession.showWeights;

    var locDesc = getLocationDescription(pid, 'compounder');
    return (
      (locDesc ? '<p class="section-subtitle" style="margin:0 0 10px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
      '<div class="panel panel-highlight" style="margin-bottom:12px;">' +
        '<div class="panel-title">' +
          '<span>' + U.itemIconHtml(outDef, 'row-item-icon') + ' Ricetta: ' + U.escapeHtml(outDef ? outDef.name : rec.outputItemId) + ' ×' + S.formatNumber(rec.outputQty) + '</span>' +
          '<span class="badge ' + (needPay ? 'badge-warn' : 'badge-ok') + '">' + (needPay ? ('Richiede 1 ' + U.icon('stats', 'passepartout') + ' per accedere al servizio.') : ('Visita attiva: 0 ' + U.icon('stats', 'passepartout'))) + '</span>' +
        '</div>' +
        '<div class="compounder-drop-zone" data-cmp-drop-zone="1">' +
          '<p class="section-subtitle" style="margin:0 0 8px;">Trascina gli ingredienti dallo Zaino o dalla Stiva qui sopra (clicca uno slot per togliere 1 unità).</p>' +
          '<div class="compounder-slots-grid">' + slotsHtml + '</div>' +
        '</div>' +
        '<div class="btn-row" style="margin-top:10px; justify-content:space-between; align-items:center;">' +
          '<span class="mono">' + U.icon('stats', 'passepartout') + ' Passepartout: <strong>' + S.formatNumber(pp) + '</strong></span>' +
          '<button type="button" class="btn btn-primary" id="btn-compounder-craft"' + (canCraft ? '' : ' disabled') + '>Sintetizza' + (needPay ? (' (1 ' + U.icon('stats', 'passepartout') + ')') : '') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="panel">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'backpack') + ' Zaino</span></div>' +
          renderLocZoneItemsHtml('backpack', S.state.backpack, savedShowW, false, 'data-cmp-src', pid, false) +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'cargo') + ' Stiva</span></div>' +
          renderLocZoneItemsHtml('cargo', S.state.cargo, savedShowW, false, 'data-cmp-src', pid, false) +
        '</div>' +
      '</div>'
    );
  }

  function openCompounderModal(planetId) {
    compounderSession.planetId = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    compounderSession.paidOnce = false;
    compounderSession.staged = [];
    compounderSession.showWeights = Boolean(S.state.preferences && S.state.preferences.showItemWeights);
    U.openModal(U.icon('modules', 'compounder') + ' Compounder', renderCompounderModalBody(), {
      kind: 'location_compounder',
      size: 'xl'
    });
  }

  function refreshCompounderModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_compounder') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderCompounderModalBody();
    }
  }

  // --- Drag & Drop per Magazzino (3 zone) e Compounder ---

  function executeWarehouseTransfer(source, kind, itemId, targetZone, clientX, clientY, zoneEl) {
    var pid = warehouseSession.planetId || 'earth';
    if (!targetZone || targetZone === source) {
      return;
    }
    var prefs = S.state.preferences || {};
    var mode = source === 'warehouse' ? (prefs.warehouseDragMode || 'all') : (source === 'cargo' ? (prefs.cargoDragMode || 'slider') : (prefs.backpackDragMode || 'all'));

    if (kind === 'patch') {
      var pzRes = S.transferPatchBetweenZones(itemId, source, targetZone, pid);
      if (!pzRes.ok) {
        if (typeof U.triggerSoftDeny === 'function') { U.triggerSoftDeny(zoneEl); }
        if (pzRes.message) { U.showToast(pzRes.message, 'err'); }
      }
      return;
    }

    if (kind === 'ammo') {
      if (!S.canTransferZoneAmmo(source, targetZone, pid)) {
        if (typeof U.triggerSoftDeny === 'function') { U.triggerSoftDeny(zoneEl); }
        if (targetZone === 'warehouse' && S.isWarehouseOverflow(pid)) {
          U.showToast('Magazzino in overflow: puoi solo ritirare.', 'err');
        }
        return;
      }
      if (mode === 'single') {
        S.transferAmmoBetweenZones(source, targetZone, 1, pid);
      } else {
        S.transferAmmoBetweenZones(source, targetZone, 'max', pid);
      }
      return;
    }

    if (!S.canTransferZoneItem(itemId, source, targetZone, pid)) {
      if (typeof U.triggerSoftDeny === 'function') { U.triggerSoftDeny(zoneEl); }
      if (targetZone === 'warehouse' && S.isWarehouseOverflow(pid)) {
        U.showToast('Magazzino in overflow: puoi solo ritirare.', 'err');
      }
      return;
    }

    var srcContainer = source === 'warehouse' ? S.ensureWarehouse(pid) : (source === 'cargo' ? S.state.cargo : S.state.backpack);
    var avail = Math.max(0, S.toInt(srcContainer.items && srcContainer.items[itemId], 0));
    var def = S.ITEMS[itemId];
    var defT = def ? S.toWeightTenths(def.weight) : 0;
    var dstFreeT = targetZone === 'warehouse'
      ? S.toWeightTenths(S.getWarehouseFreeWeight(pid))
      : (targetZone === 'cargo' ? S.toWeightTenths(S.getCargoFreeWeight()) : S.toWeightTenths(S.getBackpackFreeWeight()));
    var maxMovable = defT === 0 ? avail : Math.min(avail, Math.floor(dstFreeT / defT));

    if (mode === 'single' || maxMovable === 1) {
      S.transferItemBetweenZones(itemId, source, targetZone, 1, pid);
      return;
    }
    if (mode === 'all') {
      S.transferItemBetweenZones(itemId, source, targetZone, 'all', pid);
      return;
    }
    var qtyStr = window.prompt('Quantità di ' + (def ? def.name : itemId) + ' da spostare (1–' + maxMovable + '):', String(maxMovable));
    if (qtyStr === null) {
      return;
    }
    var q = S.clampInt(qtyStr, 1, maxMovable, maxMovable);
    S.transferItemBetweenZones(itemId, source, targetZone, q, pid);
  }

  function handleLocationsModalPointerDown(e) {
    var modalKind = S.uiState && S.uiState.activeModalKind;
    if (modalKind !== 'location_warehouse' && modalKind !== 'location_compounder') {
      return false;
    }
    if (e.button !== 0 || e.pointerType === 'touch') {
      return false;
    }
    if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
      return false;
    }
    var card = e.target.closest('.inv-item-card[data-loc-source][data-loc-item]');
    if (!card) {
      return false;
    }
    var source = card.getAttribute('data-loc-source');
    var kind = card.getAttribute('data-loc-kind') || 'item';
    var itemId = card.getAttribute('data-loc-item');
    var startX = e.clientX;
    var startY = e.clientY;
    var pointerId = e.pointerId;
    var started = false;
    var ghost = null;

    function clearZones() {
      var els = document.querySelectorAll('#modal-body [data-wh-zone], #modal-body [data-cmp-drop-zone]');
      var i;
      for (i = 0; i < els.length; i += 1) {
        els[i].classList.remove('inv-zone-over');
      }
    }

    function cleanup() {
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', onCancel);
      if (ghost && ghost.parentNode) {
        ghost.parentNode.removeChild(ghost);
      }
      ghost = null;
      if (started) {
        document.body.classList.remove('is-pointer-dragging');
        card.classList.remove('dragging');
        clearZones();
        S.uiState.draggingInventoryItem = null;
      }
      activeLocDragCleanup = null;
    }

    function onMove(ev) {
      if (ev.pointerId !== pointerId) { return; }
      if (!started) {
        if ((ev.clientX - startX) * (ev.clientX - startX) + (ev.clientY - startY) * (ev.clientY - startY) < 25) {
          return;
        }
        started = true;
        if (typeof U.hideEntityTooltip === 'function') { U.hideEntityTooltip(); }
        S.uiState.draggingInventoryItem = { source: source, kind: kind, itemId: itemId };
        document.body.classList.add('is-pointer-dragging');
        card.classList.add('dragging');
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost-pill';
        var titleNode = card.querySelector('.inv-item-name');
        ghost.innerHTML = titleNode ? titleNode.innerHTML : U.escapeHtml(itemId);
        document.body.appendChild(ghost);
      }
      ev.preventDefault();
      if (ghost) {
        ghost.style.left = Math.round(ev.clientX + 14) + 'px';
        ghost.style.top = Math.round(ev.clientY + 12) + 'px';
      }
      clearZones();
      var hit = document.elementFromPoint(ev.clientX, ev.clientY);
      if (!hit || !hit.closest) { return; }
      if (modalKind === 'location_warehouse') {
        var zEl = hit.closest('[data-wh-zone]');
        if (zEl && zEl.getAttribute('data-wh-zone') !== source) {
          zEl.classList.add('inv-zone-over');
        }
      } else if (modalKind === 'location_compounder') {
        var cEl = hit.closest('[data-cmp-drop-zone]');
        if (cEl) {
          cEl.classList.add('inv-zone-over');
        }
      }
    }

    function onUp(ev) {
      if (ev.pointerId !== pointerId) { return; }
      var didStart = started;
      var hit = didStart ? document.elementFromPoint(ev.clientX, ev.clientY) : null;
      cleanup();
      if (!didStart) { return; }
      document.addEventListener('click', suppressNextLocClick, true);
      window.setTimeout(function () {
        document.removeEventListener('click', suppressNextLocClick, true);
      }, 0);
      if (!hit || !hit.closest) { return; }
      if (modalKind === 'location_warehouse') {
        var zEl = hit.closest('[data-wh-zone]');
        if (zEl) {
          executeWarehouseTransfer(source, kind, itemId, zEl.getAttribute('data-wh-zone'), ev.clientX, ev.clientY, zEl);
        }
      } else if (modalKind === 'location_compounder') {
        if (hit.closest('[data-cmp-drop-zone]') && kind === 'item') {
          stageIngredientIntoCompounder(itemId, source);
        }
      }
    }

    function suppressNextLocClick(ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    function onCancel() { cleanup(); }
    function onKey(ev) { if (ev.key === 'Escape') { cleanup(); } }

    activeLocDragCleanup = cleanup;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', onCancel);
    return true;
  }

  // --- Click Handler ---

  function handleLocationsModalClick(e) {
    // Centro Meteo
    var repBtn = e.target.closest('[data-wc-toggle-report]');
    if (repBtn) {
      var rid = repBtn.getAttribute('data-wc-toggle-report');
      var wDef = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(rid) : null;
      var pid = (S.state.player && S.state.player.planetId) || 'earth';
      var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : null;
      var rep = typeof S.getSavedWeatherReport === 'function' ? S.getSavedWeatherReport(pid, rid) : null;
      if (S.uiState) {
        S.uiState.returnToWeatherCenter = true;
      }
      if (typeof U.openWeatherRecapModal === 'function') {
        U.openWeatherRecapModal({
          planetId: pid,
          planetName: planet ? planet.name : 'Terra',
          difficulty: rep ? rep.difficulty : 0,
          weatherId: rid,
          weatherName: wDef ? wDef.name : rid,
          weatherSummary: rep ? rep.weatherSummary : ''
        });
      }
      return true;
    }
    var resBtn = e.target.closest('[data-wc-research]');
    if (resBtn) {
      var rRes = S.performWeatherResearch(resBtn.getAttribute('data-wc-research'));
      U.showToast(rRes.message, rRes.ok ? 'ok' : 'err');
      return true;
    }
    var claimBtn = e.target.closest('[data-wc-claim-reward]');
    if (claimBtn) {
      var cRes = S.claimWeatherReward(claimBtn.getAttribute('data-wc-claim-reward'), (S.state.player && S.state.player.planetId) || 'earth');
      U.showToast(cRes.message, cRes.ok ? 'ok' : 'err');
      return true;
    }

    // Magazzino
    if (e.target.closest('#btn-unlock-warehouse')) {
      if (S.toInt(S.state.player.passepartout, 0) < 1) {
        U.showToast('Punti Passepartout insufficienti. Richiede 1 🫆 per accedere al servizio.', 'err');
        return true;
      }
      S.state.player.passepartout -= 1;
      warehouseSession.unlocked = true;
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('warehouse_unlock');
      }
      S.notifyUI();
      refreshWarehouseModal();
      return true;
    }
    if (e.target.closest('[data-wh-toggle-ammo]')) {
      warehouseSession.showAmmo = !warehouseSession.showAmmo;
      refreshWarehouseModal();
      return true;
    }
    if (e.target.closest('[data-wh-toggle-weights]')) {
      warehouseSession.showWeights = !warehouseSession.showWeights;
      refreshWarehouseModal();
      return true;
    }
    var modeBtn = e.target.closest('[data-loc-drag-mode]');
    if (modeBtn) {
      var mParts = modeBtn.getAttribute('data-loc-drag-mode').split('|');
      S.setInventoryDragMode(mParts[0], mParts[1]);
      refreshWarehouseModal();
      return true;
    }

    // Compounder
    var unstageBtn = e.target.closest('[data-cmp-unstage]');
    if (unstageBtn) {
      unstageOneIngredient(unstageBtn.getAttribute('data-cmp-unstage'));
      return true;
    }
    if (e.target.closest('#btn-compounder-craft')) {
      var craftRes = S.craftCompounderRecipe(compounderSession.selectedRecipeId, compounderSession.staged, !compounderSession.paidOnce);
      if (craftRes.ok) {
        compounderSession.paidOnce = true;
        compounderSession.staged = [];
        U.showToast(craftRes.message, 'ok');
        refreshCompounderModal();
      } else {
        U.showToast(craftRes.message, 'err');
      }
      return true;
    }

    return false;
  }

  U.renderWeatherReportParamsHtml = renderWeatherReportParamsHtml;
  U.renderWeatherHoverHtml = renderWeatherHoverHtml;
  U.renderBriefingWeatherHoverHtml = renderBriefingWeatherHoverHtml;
  U.openWeatherCenterModal = openWeatherCenterModal;
  U.refreshWeatherCenterModal = refreshWeatherCenterModal;
  U.openWarehouseModal = openWarehouseModal;
  U.refreshWarehouseModal = refreshWarehouseModal;
  U.openCompounderModal = openCompounderModal;
  U.refreshCompounderModal = refreshCompounderModal;
  U.executeWarehouseTransfer = executeWarehouseTransfer;
  U.stageIngredientIntoCompounder = stageIngredientIntoCompounder;
  U.resetLocationModalSession = resetLocationModalSession;
  U.abortLocationsPointerDrag = abortLocationsPointerDrag;
  U.handleLocationsModalPointerDown = handleLocationsModalPointerDown;
  U.handleLocationsModalClick = handleLocationsModalClick;
})();
