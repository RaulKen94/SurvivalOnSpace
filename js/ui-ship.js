// js/ui-ship.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function renderStorageEquipSection() {
    var list = S.state.equipment.storage || [];
    if (list.length === 0) {
      return '<p class="section-subtitle" style="margin-top:10px;">Deposito equipaggiamenti vuoto.</p>';
    }
    var html = '<div class="storage-equip-grid">';
    var i, inst, model, slotMeta, ddPct, isBroken, slotTitle;
    for (i = 0; i < list.length; i += 1) {
      inst = list[i];
      model = S.EQUIP_MODELS[inst.modelId];
      slotMeta = model ? S.EQUIP_SLOTS[model.slot] : null;
      if (!model || !slotMeta) {
        continue;
      }
      ddPct = U.percentInt(inst.dd, model.maxDd);
      isBroken = inst.dd <= 0;
      slotTitle = (slotMeta.icon ? slotMeta.icon + ' ' : '') + slotMeta.label;
      html += (
        '<div class="equip-card ' + slotMeta.cssClass + (isBroken ? ' equip-broken' : '') + '"' +
          ' data-hover-entity="equip" data-hover-id="' + U.escapeHtml(inst.modelId) + '" data-hover-dd="' + S.toInt(inst.dd, 0) + '">' +
          '<div class="equip-slot-label">' +
            '<span>' + U.escapeHtml(slotTitle) + '</span>' +
            '<span>' + U.escapeHtml(inst.uid) + '</span>' +
          '</div>' +
          '<div class="equip-model-name">' + U.escapeHtml(model.name) + '</div>' +
          '<div class="equip-stats-row">' +
            '<span>V: ' + S.formatNumber(model.score) + '</span>' +
            '<span>' + U.ddIconHtml() + ' ' + S.formatNumber(inst.dd) + ' / ' + S.formatNumber(model.maxDd) + '</span>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill fill-dd" style="width:' + ddPct + '%"></div></div>' +
          '<div class="equip-card-foot">' +
            '<span></span>' +
            '<div class="btn-row" style="gap:6px;">' +
              '<button type="button" class="btn btn-primary btn-sm" data-equip-uid="' + U.escapeHtml(inst.uid) + '">Equipaggia</button>' +
              '<button type="button" class="btn btn-warn btn-sm" data-sell-uid="' + U.escapeHtml(inst.uid) + '"><span>Vendi (' + U.creditsIconHtml() + ' +' + S.formatNumber(model.sellPrice) + ')</span></button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    html += '</div>';
    return html;
  }

  function renderUnattachedPatchesList(sourceKey, showWeights, canDrag) {
    var patches = typeof S.getUnattachedPatches === 'function' ? S.getUnattachedPatches(sourceKey) : [];
    if (!patches || patches.length === 0) {
      return '';
    }
    var pzIcon = U.itemIconHtml(S.ITEMS.pezza || { iconPath: 'assets/items/pezza.png', name: 'Pezza' }, 'row-item-icon');
    var pzW = S.fromWeightTenths(S.toWeightTenths(S.PATCH_WEIGHT || 0.1));
    var html = '<div class="inv-item-list inv-patches-list">';
    var i, p, canUp;
    for (i = 0; i < patches.length; i += 1) {
      p = patches[i];
      canUp = typeof S.canUpgradePatch === 'function' && S.canUpgradePatch(p);
      html += (
        '<div class="inv-item-card inv-patch-card' + (canDrag ? ' inv-item-draggable' : '') + '"' +
          (canDrag ? ' data-inv-source="' + sourceKey + '" data-inv-kind="patch" data-inv-item="' + U.escapeHtml(p.uid) + '"' : '') +
          ' data-hover-entity="patch" data-hover-id="' + U.escapeHtml(p.uid) + '">' +
          '<div class="inv-item-row">' +
            '<div class="inv-item-info">' +
              '<span class="inv-item-title-line">' +
                '<strong class="inv-item-name">' + (pzIcon ? pzIcon + ' ' : '') + 'Pezza ' + U.escapeHtml(p.uid) + ' · Liv. ' + p.level + '</strong>' +
                '<span class="badge badge-step">' + U.ddIconHtml() + ' ' + p.dd + '/' + p.maxDd + '</span>' +
                (showWeights
                  ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(pzW) + ' pt.</span>'
                  : '') +
              '</span>' +
            '</div>' +
            '<div class="inv-item-actions">' +
              (canUp ? '<button type="button" class="btn btn-primary btn-sm" data-patch-upgrade="' + U.escapeHtml(p.uid) + '">' + U.icon('stats', 'exp') + ' Potenzia</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    html += '</div>';
    return html;
  }

  function renderInvItemRowHtml(sourceKey, id, qty, showWeights, canDrag, opts) {
    var def = S.ITEMS[id];
    if (!def || qty <= 0) {
      return '';
    }
    var lineWeight = S.fromWeightTenths(S.toWeightTenths(def.weight) * qty);
    var itemIcon = U.itemIconHtml(def, 'row-item-icon');
    var pocketId = (opts && opts.pocketId) ? opts.pocketId : '';
    var hideUse = Boolean(opts && opts.hideUse);
    var showPocketsHover = Boolean(opts && opts.showPocketsHover);
    var useAttr = sourceKey + '|' + U.escapeHtml(id) + (pocketId ? '|' + U.escapeHtml(pocketId) : '');
    var useBtnHtml = hideUse
      ? ''
      : '<button type="button" class="btn btn-sm" data-use-item="' + useAttr + '">Usa</button>';
    var pocketDataAttr = pocketId ? ' data-inv-pocket="' + U.escapeHtml(pocketId) + '"' : '';
    var hoverAttr = pocketId
      ? ' data-hover-pocket-id="' + U.escapeHtml(pocketId) + '"'
      : (showPocketsHover ? ' data-hover-pockets="1"' : '');

    return (
      '<div class="inv-item-card' + (canDrag ? ' inv-item-draggable' : '') + '"' +
        (canDrag ? ' data-inv-source="' + sourceKey + '" data-inv-item="' + U.escapeHtml(id) + '"' + pocketDataAttr : '') +
        ' data-hover-entity="item" data-hover-id="' + U.escapeHtml(id) + '" data-hover-qty="' + qty + '"' + hoverAttr + '>' +
        '<div class="inv-item-row">' +
          '<div class="inv-item-info">' +
            '<span class="inv-item-title-line">' +
              '<span class="inv-item-qty-left">×' + S.formatNumber(qty) + '</span>' +
              '<strong class="inv-item-name">' + (itemIcon ? itemIcon + ' ' : '') + U.escapeHtml(def.name) + '</strong>' +
              (showWeights
                ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(lineWeight) + ' pt.</span>'
                : '') +
            '</span>' +
          '</div>' +
          '<div class="inv-item-actions">' +
            useBtnHtml +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPocketDividerHtml(pocket) {
    return (
      '<div class="inv-pocket-divider" aria-label="Tasca ' + U.escapeHtml(pocket.letter) + '">' +
        '<span class="inv-pocket-divider-line"></span>' +
        '<span class="inv-pocket-divider-dot">·</span>' +
        '<span class="inv-pocket-divider-id">' + U.escapeHtml(pocket.letter) + '</span>' +
        '<span class="inv-pocket-divider-dot">·</span>' +
        '<span class="inv-pocket-divider-line"></span>' +
      '</div>'
    );
  }

  function renderInventoryList(sourceKey, itemsMap, emptyText) {
    var keys = Object.keys(itemsMap || {});
    var showWeights = Boolean(S.state.preferences && S.state.preferences.showItemWeights);
    var canDrag = !S.state.mission.active;
    var patchesHtml = renderUnattachedPatchesList(sourceKey, showWeights, canDrag);
    if (keys.length === 0 && !patchesHtml) {
      return '<p class="section-subtitle" style="margin-top:10px;">' + U.escapeHtml(emptyText) + '</p>';
    }

    var html = '';
    var i, id, qty;

    if (sourceKey === 'backpack' && typeof S.getOrderedPocketsForDisplay === 'function' && typeof S.hasNonDefaultPocketItems === 'function' && keys.length > 0) {
      var hasOther = S.hasNonDefaultPocketItems();
      var splitOn = !(S.state.preferences && S.state.preferences.splitBackpackByPockets === false);
      var orderedPockets = S.getOrderedPocketsForDisplay();
      var defaultPocket = typeof S.getDefaultPocket === 'function' ? S.getDefaultPocket() : null;

      if (!hasOther) {
        // Solo oggetti nella tasca Default: usa l'ordine della tasca Default (il toggle non cambia nulla)
        var defId = defaultPocket ? defaultPocket.id : '';
        var defMap = (defId && typeof S.getPocketItemsMap === 'function') ? S.getPocketItemsMap(defId) : itemsMap;
        var defKeys = Object.keys(defMap);
        html += '<div class="inv-item-list">';
        for (i = 0; i < defKeys.length; i += 1) {
          id = defKeys[i];
          qty = S.toInt(defMap[id], 0);
          html += renderInvItemRowHtml('backpack', id, qty, showWeights, canDrag, { pocketId: defId });
        }
        html += '</div>';
      } else if (splitOn) {
        // Vista suddivisa per tasca (Default in alto senza titolo, poi altre tasche non vuote con divisore)
        var pIdx, pObj, pMap, pKeys, j, pRows;
        for (pIdx = 0; pIdx < orderedPockets.length; pIdx += 1) {
          pObj = orderedPockets[pIdx];
          pMap = S.getPocketItemsMap(pObj.id);
          pKeys = Object.keys(pMap);
          pRows = '';
          for (j = 0; j < pKeys.length; j += 1) {
            pRows += renderInvItemRowHtml('backpack', pKeys[j], S.toInt(pMap[pKeys[j]], 0), showWeights, canDrag, { pocketId: pObj.id });
          }
          if (!pRows) {
            continue;
          }
          if (!pObj.isDefault) {
            html += renderPocketDividerHtml(pObj);
          }
          html += '<div class="inv-item-list">' + pRows + '</div>';
        }
      } else {
        // Vista raggruppata: nessun tasto Usa per evitare consumi con ordine fittizio
        html += '<div class="inv-item-list">';
        for (i = 0; i < keys.length; i += 1) {
          id = keys[i];
          qty = S.toInt(itemsMap[id], 0);
          html += renderInvItemRowHtml('backpack', id, qty, showWeights, canDrag, { hideUse: true, showPocketsHover: true });
        }
        html += '</div>';
      }
      return html + patchesHtml;
    }

    if (keys.length > 0) {
      html += '<div class="inv-item-list">';
      for (i = 0; i < keys.length; i += 1) {
        id = keys[i];
        qty = S.toInt(itemsMap[id], 0);
        html += renderInvItemRowHtml(sourceKey, id, qty, showWeights, canDrag, {});
      }
      html += '</div>';
    }
    return html + patchesHtml;
  }

  function renderAmmoSubsection(sourceKey, showWeights, canDrag) {
    var isCargo = sourceKey === 'cargo';
    var qty = isCargo
      ? Math.max(0, S.toInt(S.state.cargo.ammo, 0))
      : Math.max(0, S.toInt(S.state.backpack.ammo, 0));
    if (qty <= 0) {
      return '<div class="inv-ammo-subsection"><p class="inv-ammo-empty">Nessuna munizione.</p></div>';
    }
    var ammoW = S.fromWeightTenths(qty * S.toWeightTenths(S.AMMO_WEIGHT));
    return (
      '<div class="inv-ammo-subsection">' +
        '<div class="inv-item-card inv-ammo-card' + (canDrag ? ' inv-item-draggable' : '') + '"' +
          (canDrag ? ' data-inv-source="' + sourceKey + '" data-inv-kind="ammo" data-inv-item="ammo"' : '') +
          ' data-hover-entity="ammo" data-hover-id="ammo" data-hover-qty="' + qty + '"' + (isCargo ? ' data-hover-cargo="1"' : '') + '>' +
          '<div class="inv-item-row">' +
            '<div class="inv-item-info">' +
              '<span class="inv-item-title-line">' +
                '<span class="inv-item-qty-left">×' + S.formatNumber(qty) + '</span>' +
                '<strong class="inv-item-name">' + U.ammoIconHtml(null, 'row-item-icon') + ' Munizioni</strong>' +
                (showWeights
                  ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(ammoW) + ' pt.</span>'
                  : '') +
              '</span>' +
            '</div>' +
            '<div class="inv-item-actions"></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPanelHeaderControls(zoneKey, activeMode, showAmmo, showWeights, showPockets) {
    var modes = [
      { id: 'single', label: '1️⃣' },
      { id: 'all', label: '⏩' },
      { id: 'slider', label: '🔢' }
    ];
    var btnsHtml = '';
    var i, m, isActive;
    for (i = 0; i < modes.length; i += 1) {
      m = modes[i];
      isActive = activeMode === m.id;
      btnsHtml += (
        '<button type="button" class="inv-mode-btn' + (isActive ? ' active' : '') + '" data-inv-drag-mode="' + zoneKey + '|' + m.id + '" aria-pressed="' + (isActive ? 'true' : 'false') + '">' +
          m.label +
        '</button>'
      );
    }
    var splitOn = !(S.state.preferences && S.state.preferences.splitBackpackByPockets === false);
    return (
      '<div class="inv-panel-controls">' +
        '<button type="button" class="inv-icon-toggle inv-ammo-toggle' + (showAmmo ? ' active' : '') + '" data-toggle-ammo-section="1" aria-pressed="' + (showAmmo ? 'true' : 'false') + '" aria-label="Mostra o nascondi munizioni">' + U.ammoIconHtml() + '</button>' +
        '<button type="button" class="inv-icon-toggle inv-weight-toggle' + (showWeights ? ' active' : '') + '" data-toggle-item-weights="1" aria-pressed="' + (showWeights ? 'true' : 'false') + '" aria-label="Mostra o nascondi peso oggetti">' + U.weightIconHtml() + '</button>' +
        (zoneKey === 'backpack'
          ? '<button type="button" class="inv-icon-toggle inv-split-pockets-toggle' + (splitOn ? ' active' : '') + '" data-toggle-split-pockets="1" aria-pressed="' + (splitOn ? 'true' : 'false') + '" aria-label="Mostra oggetti suddivisi per tasca o raggruppati" title="Suddivisione per tasche">🗂️</button>' +
            '<button type="button" class="inv-icon-toggle inv-pockets-toggle' + (showPockets ? ' active' : '') + '" data-toggle-ship-pockets="1" aria-pressed="' + (showPockets ? 'true' : 'false') + '" aria-label="Mostra o nascondi tasche Zaino" title="Griglia tasche">📇</button>'
          : '') +
        '<div class="inv-mode-switch" role="radiogroup" aria-label="Modalità trascinamento">' +
          btnsHtml +
        '</div>' +
      '</div>'
    );
  }

  function renderBackpackCargoSection() {
    var bpAmmo = Math.max(0, S.toInt(S.state.backpack.ammo, 0));
    var cargoAmmo = Math.max(0, S.toInt(S.state.cargo.ammo, 0));
    var bpTotalW = S.getBackpackTotalWeight();
    var bpAmmoW = S.getBackpackAmmoWeight();
    var bpMaxW = S.state.backpack.maxWeight;
    var cargoItemsW = S.getCargoItemsWeight();
    var cargoAmmoW = S.getCargoAmmoWeight();
    var cargoMaxW = S.getCargoMaxWeight();

    var prefs = S.state.preferences || {};
    var bpMode = prefs.backpackDragMode || 'all';
    var cargoMode = prefs.cargoDragMode || 'slider';
    var showAmmo = Boolean(prefs.showAmmoSection);
    var showWeights = Boolean(prefs.showItemWeights);
    var showPockets = Boolean(S.uiState && S.uiState.shipShowPockets);
    var canDrag = !S.state.mission.active;
    var wIcon = U.weightIconHtml();
    var aIcon = U.ammoIconHtml();

    var bpBodyHtml = (showPockets && typeof U.renderPocketGridPanel === 'function')
      ? (U.renderPocketGridPanel({ editable: canDrag }) + renderUnattachedPatchesList('backpack', showWeights, canDrag))
      : renderInventoryList('backpack', S.state.backpack.items, 'Nessun oggetto nello Zaino.');

    return (
      '<div class="grid-2">' +
        '<div class="panel inv-drop-zone" data-inv-zone="backpack">' +
          '<div class="panel-title">' +
            '<span>' + U.icon('modules', 'backpack') + ' Zaino</span>' +
            renderPanelHeaderControls('backpack', bpMode, showAmmo, showWeights, showPockets) +
          '</div>' +
          '<div class="inv-cap-grid">' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">' + aIcon + ' Munizioni</span>' +
              '<span class="inv-cap-val"><strong class="mono val-ammo">' + S.formatNumber(bpAmmo) + '</strong> <span class="weight-text">' + wIcon + ' ' + S.formatWeight(bpAmmoW) + ' pt.</span></span>' +
            '</div>' +
            '<div class="inv-cap-box inv-cap-box-hover" data-hover-entity="inv_weight" data-hover-id="backpack">' +
              '<span class="inv-cap-label">Peso</span>' +
              '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' ' + S.formatWeight(bpTotalW) + ' / ' + S.formatWeight(bpMaxW) + ' pt.</span></span>' +
            '</div>' +
          '</div>' +
          (showAmmo ? renderAmmoSubsection('backpack', showWeights, canDrag) : '') +
          bpBodyHtml +
        '</div>' +
        '<div class="panel inv-drop-zone" data-inv-zone="cargo">' +
          '<div class="panel-title">' +
            '<span>' + U.icon('modules', 'cargo') + ' Stiva</span>' +
            renderPanelHeaderControls('cargo', cargoMode, showAmmo, showWeights, false) +
          '</div>' +
          '<div class="inv-cap-grid">' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">' + aIcon + ' Munizioni</span>' +
              '<span class="inv-cap-val"><strong class="mono val-ammo">' + S.formatNumber(cargoAmmo) + '</strong> <span class="weight-text">' + wIcon + ' ' + S.formatWeight(cargoAmmoW) + ' pt.</span></span>' +
            '</div>' +
            '<div class="inv-cap-box inv-cap-box-hover" data-hover-entity="inv_weight" data-hover-id="cargo">' +
              '<span class="inv-cap-label">Peso</span>' +
              '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' ' + S.formatWeight(cargoItemsW) + ' / ' + S.formatWeight(cargoMaxW) + ' pt.</span></span>' +
            '</div>' +
          '</div>' +
          (showAmmo ? renderAmmoSubsection('cargo', showWeights, canDrag) : '') +
          renderInventoryList('cargo', S.state.cargo.items, 'Stiva oggetti vuota.') +
        '</div>' +
      '</div>'
    );
  }

  function renderShipTab(container) {
    var upgInfo = S.getCargoUpgradeInfo();
    var regenRem = S.getCooldownRemaining('regen');
    var supplyRem = S.getCooldownRemaining('supply');
    var regenTotal = S.toInt(S.COOLDOWN_TARGETS && S.COOLDOWN_TARGETS.regen, 120);
    var supplyTotal = S.toInt(S.COOLDOWN_TARGETS && S.COOLDOWN_TARGETS.supply, 240);
    var regenPct = regenRem > 0 ? U.percentInt(Math.max(0, regenTotal - regenRem), regenTotal) : 0;
    var supplyPct = supplyRem > 0 ? U.percentInt(Math.max(0, supplyTotal - supplyRem), supplyTotal) : 0;
    var hasRecap = Boolean(S.state.lastMissionRecap);
    var lastRecapLabel = hasRecap
      ? S.state.lastMissionRecap.planetName + ' (Diff. ' + S.state.lastMissionRecap.difficulty + ') · ' + S.formatNumber(S.state.lastMissionRecap.aliensKilled) + ' alieni'
      : 'Nessuna missione completata in questa sessione.';
    var isExpanded = Boolean(S.uiState.storageEquipExpanded);
    var allStatuses = typeof S.getAllStatuses === 'function' ? S.getAllStatuses() : [];
    var discStatusesCount = 0;
    var sIdx;
    for (sIdx = 0; sIdx < allStatuses.length; sIdx += 1) {
      if (typeof S.isStatusDiscovered === 'function' && S.isStatusDiscovered(allStatuses[sIdx].id)) {
        discStatusesCount += 1;
      }
    }

    container.innerHTML = (
      '<div class="section-header">' +
        '<div>' +
          '<h1 class="section-title">' + U.icon('tabs', 'ship') + ' Nave Spaziale — Ponte Principale</h1>' +
          '<p class="section-subtitle">Home operativa di bordo. Prepara equipaggiamento, Zaino e Stiva prima di partire.</p>' +
        '</div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-nav-tab="map">' + U.icon('tabs', 'map') + ' Scegli Missione in Mappa</button>' +
      '</div>' +
      '<div class="module-grid">' +
        '<div class="module-card">' +
          '<div>' +
            '<div class="module-card-head">' +
              '<h3 class="module-card-title">' + U.icon('modules', 'recap') + ' Recap Ultima Missione</h3>' +
            '</div>' +
            '<p class="module-card-desc" style="margin-top:6px;">' + U.escapeHtml(lastRecapLabel) + '</p>' +
          '</div>' +
          '<button type="button" class="btn btn-sm" id="btn-open-last-recap"' + (hasRecap ? '' : ' disabled') + '>' + U.icon('modules', 'recap') + ' Resoconto</button>' +
        '</div>' +
        '<div class="module-card">' +
          '<div>' +
            '<div class="module-card-head">' +
              '<h3 class="module-card-title">' + U.icon('modules', 'regen') + ' Camera di Rigenerazione</h3>' +
            '</div>' +
            '<p class="module-card-desc" style="margin-top:6px;">Ripristina al 100% ' + U.icon('stats', 'hp') + ' Vita e ' + U.icon('stats', 'shield') + ' Scudo senza consumare oggetti (ricarica 120s).</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm btn-cd-bar' + (regenRem > 0 ? ' is-recharging' : '') + '" id="btn-regen-chamber" data-cd-btn="regen"' + (regenRem > 0 ? ' disabled' : '') + '>' +
            '<span class="btn-cd-fill" data-cd-fill="regen" style="width:' + regenPct + '%"></span>' +
            '<span class="btn-cd-text" data-cd-text="regen">' + (regenRem > 0 ? regenPct + '%' : U.icon('modules', 'regen') + ' Rigenera') + '</span>' +
          '</button>' +
        '</div>' +
        '<div class="module-card">' +
          '<div>' +
            '<div class="module-card-head">' +
              '<h3 class="module-card-title">' + U.icon('modules', 'supply') + ' Capsula Rifornimenti</h3>' +
            '</div>' +
            '<p class="module-card-desc" style="margin-top:6px;">Consegna 1 consumabile base e 25–40 ' + U.ammoIconHtml() + ' Munizioni (Zaino, poi Stiva · ricarica 240s).</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm btn-cd-bar' + (supplyRem > 0 ? ' is-recharging' : '') + '" id="btn-supply-capsule" data-cd-btn="supply"' + (supplyRem > 0 ? ' disabled' : '') + '>' +
            '<span class="btn-cd-fill" data-cd-fill="supply" style="width:' + supplyPct + '%"></span>' +
            '<span class="btn-cd-text" data-cd-text="supply">' + (supplyRem > 0 ? supplyPct + '%' : U.icon('modules', 'supply') + ' Rifornimenti') + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
      (typeof U.renderStatusBarPanel === 'function' ? U.renderStatusBarPanel() : '') +
      renderBackpackCargoSection() +
      '<div class="panel">' +
        '<div class="panel-title">' +
          '<span>' + U.icon('modules', 'equip') + ' Equipaggiamento</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="btn-toggle-storage-equip">Deposito: ' + S.formatNumber((S.state.equipment.storage || []).length) + ' pezzi ' + (isExpanded ? '▴' : '▾') + '</button>' +
        '</div>' +
        '<div class="grid-4">' +
          U.renderEquipSlotCard('helmet', true) +
          U.renderEquipSlotCard('suit', true) +
          U.renderEquipSlotCard('boots', true) +
          U.renderEquipSlotCard('rifle', true) +
        '</div>' +
        (isExpanded
          ? '<div class="storage-equip-drawer">' + renderStorageEquipSection() + '</div>'
          : '') +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="panel">' +
          '<div class="panel-title">' +
            '<span>' + U.icon('modules', 'upgrades') + ' Potenziamenti Nave</span>' +
          '</div>' +
          '<p class="section-subtitle" style="margin-bottom:10px;">Espandi la capienza degli oggetti nella Stiva di <span class="weight-text">' + U.weightIconHtml() + ' +' + S.formatWeight(S.CARGO_UPGRADE_STEP) + ' pt.</span> per livello (attuale: <span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(upgInfo.currentMaxWeight) + ' pt.</span>' + (upgInfo.isMaxed ? ' · MASSIMO' : ' → <span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(upgInfo.nextMaxWeight) + ' pt.</span>') + ').</p>' +
          '<button type="button" class="btn btn-primary" id="btn-upgrade-cargo"' + (upgInfo.isMaxed || S.state.player.credits < upgInfo.nextCost ? ' disabled' : '') + '>' +
            (upgInfo.isMaxed
              ? 'Capienza Stiva al Massimo'
              : '<span>' + U.icon('modules', 'upgrades') + ' Potenzia Stiva (' + U.creditsIconHtml() + ' ' + S.formatNumber(upgInfo.nextCost) + ' Crediti)</span>') +
          '</button>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'library') + ' Biblioteca di bordo</span></div>' +
          (typeof U.renderLibrarySection === 'function' ? U.renderLibrarySection() : '') +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title">' +
          '<span>' + U.icon('modules', 'status') + ' Status</span>' +
          '<span class="badge badge-step">' + S.formatNumber(discStatusesCount) + ' / ' + S.formatNumber(allStatuses.length) + '</span>' +
        '</div>' +
        '<div class="controls-row">' +
          '<p class="section-subtitle" style="margin:0;">Consulta il glossario completo degli Status.</p>' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-open-status-glossary">' + U.icon('modules', 'status') + ' Glossario Status</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-title"><span>📓 Diario di Bordo</span></div>' +
      '</div>'
    );
  }

  function refreshInventoryViews() {
    if (S.uiState.activeModalKind === 'backpack_cargo') {
      var bodyEl = document.getElementById('modal-body');
      if (bodyEl) {
        bodyEl.innerHTML = renderBackpackCargoSection();
      }
    }
    U.renderActiveTab();
  }

  function getTransferPickerLimits(source, itemId, pocketId) {
    var srcMap = source === 'backpack' ? S.state.backpack.items : S.state.cargo.items;
    var avail = Math.max(0, S.toInt(srcMap && srcMap[itemId], 0));
    if (source === 'backpack' && pocketId && typeof S.getPocketItemsMap === 'function') {
      var pMap = S.getPocketItemsMap(pocketId);
      avail = Math.max(0, S.toInt(pMap && pMap[itemId], 0));
    }
    var def = S.ITEMS[itemId];
    if (!def || avail <= 0) {
      return { avail: 0, maxMovable: 0, weight: 0 };
    }
    var freeTenths = S.toWeightTenths(source === 'backpack' ? S.getCargoFreeWeight() : S.getBackpackFreeWeight());
    var defTenths = S.toWeightTenths(def.weight);
    var maxFit = defTenths === 0 ? avail : Math.floor(freeTenths / defTenths);
    return {
      avail: avail,
      maxMovable: Math.min(avail, maxFit),
      weight: S.fromWeightTenths(defTenths)
    };
  }

  function getAmmoTransferLimits(source) {
    if (source === 'backpack') {
      var bpAvail = Math.max(0, S.toInt(S.state.backpack.ammo, 0));
      return {
        avail: bpAvail,
        maxMovable: bpAvail,
        weight: 0
      };
    }
    var cargoAvail = Math.max(0, S.toInt(S.state.cargo.ammo, 0));
    if (cargoAvail <= 0) {
      return { avail: 0, maxMovable: 0, weight: S.AMMO_WEIGHT };
    }
    var ammoTenths = S.toWeightTenths(S.AMMO_WEIGHT);
    var maxFit = ammoTenths === 0
      ? cargoAvail
      : Math.floor(S.toWeightTenths(S.getBackpackFreeWeight()) / ammoTenths);
    return {
      avail: cargoAvail,
      maxMovable: Math.min(cargoAvail, maxFit),
      weight: S.AMMO_WEIGHT
    };
  }

  function handleInventoryAreaClick(e) {
    var navBtn = e.target.closest('[data-nav-tab]');
    if (navBtn) {
      var targetTab = navBtn.getAttribute('data-nav-tab');
      if (S.uiState.activeModalKind) {
        U.closeModal();
      }
      var navRes = S.setActiveTab(targetTab);
      if (!navRes.ok) {
        U.showToast(navRes.message, 'err');
      }
      return true;
    }

    var modeBtn = e.target.closest('[data-inv-drag-mode]');
    if (modeBtn) {
      closeDragQtyPopover();
      var mParts = modeBtn.getAttribute('data-inv-drag-mode').split('|');
      S.setInventoryDragMode(mParts[0], mParts[1]);
      return true;
    }

    if (e.target.closest('[data-toggle-ammo-section]')) {
      closeDragQtyPopover();
      S.toggleShowAmmoSection();
      return true;
    }

    if (e.target.closest('[data-toggle-item-weights]')) {
      closeDragQtyPopover();
      S.toggleShowItemWeights();
      return true;
    }

    if (e.target.closest('[data-toggle-split-pockets]')) {
      closeDragQtyPopover();
      if (typeof S.toggleSplitBackpackByPockets === 'function') {
        S.toggleSplitBackpackByPockets();
      }
      return true;
    }

    if (e.target.closest('[data-toggle-ship-pockets]')) {
      closeDragQtyPopover();
      S.uiState.shipShowPockets = !Boolean(S.uiState.shipShowPockets);
      refreshInventoryViews();
      return true;
    }

    var useBtn = e.target.closest('[data-use-item]');
    if (useBtn) {
      var uParts = useBtn.getAttribute('data-use-item').split('|');
      U.handleUseItemClick(uParts[0], uParts[1], useBtn, uParts[2] ? { pocketId: uParts[2] } : undefined);
      return true;
    }

    return false;
  }

  var popOutsideHandler = null;
  var popKeyHandler = null;

  function closeDragQtyPopover() {
    if (S.uiState) {
      S.uiState.dragQtyPopover = null;
    }
    var existing = typeof document !== 'undefined' ? document.getElementById('inv-qty-popover') : null;
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    if (popOutsideHandler && typeof document !== 'undefined') {
      document.removeEventListener('mousedown', popOutsideHandler, true);
      popOutsideHandler = null;
    }
    if (popKeyHandler && typeof document !== 'undefined') {
      document.removeEventListener('keydown', popKeyHandler, true);
      popKeyHandler = null;
    }
  }

  function confirmDragQtyPopover() {
    var cfg = S.uiState && S.uiState.dragQtyPopover;
    if (!cfg) {
      return;
    }
    var qty = S.clampInt(cfg.qty, 1, cfg.maxMovable, 1);
    var kind = cfg.kind || 'item';
    var itemId = cfg.itemId;
    var direction = cfg.direction;
    var targetItemId = cfg.targetItemId;
    var position = cfg.position;
    var pocketId = cfg.pocketId || '';
    var targetPocketId = cfg.targetPocketId || '';
    closeDragQtyPopover();
    if (kind === 'ammo') {
      S.transferAmmo(direction, qty);
      return;
    }
    S.transferItem(itemId, direction, qty, {
      targetItemId: targetItemId,
      position: position,
      pocketId: pocketId,
      targetPocketId: targetPocketId
    });
  }

  function openDragQtyPopover(cfg) {
    closeDragQtyPopover();
    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }
    var isAmmo = cfg.kind === 'ammo';
    var def = isAmmo ? null : S.ITEMS[cfg.itemId];
    if ((!isAmmo && !def) || cfg.maxMovable <= 1) {
      return;
    }
    var isToCargoAmmo = isAmmo && cfg.direction === 'toCargo';
    var unitWeight = isAmmo
      ? S.AMMO_WEIGHT
      : S.fromWeightTenths(S.toWeightTenths(cfg.weight !== undefined ? cfg.weight : def.weight));

    var stateCfg = {
      kind: isAmmo ? 'ammo' : 'item',
      source: cfg.source,
      itemId: cfg.itemId,
      pocketId: cfg.pocketId || '',
      targetPocketId: cfg.targetPocketId || '',
      direction: cfg.direction,
      targetItemId: cfg.targetItemId || null,
      position: cfg.position || 'after',
      maxMovable: cfg.maxMovable,
      weight: unitWeight,
      qty: S.clampInt(cfg.qty, 1, cfg.maxMovable, 1)
    };
    S.uiState.dragQtyPopover = stateCfg;

    var pop = document.createElement('div');
    pop.id = 'inv-qty-popover';
    pop.className = 'inv-qty-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Quantità da spostare');
    var titleHtml = isAmmo
      ? (U.ammoIconHtml() + ' Munizioni')
      : ((U.itemIconHtml(def) ? U.itemIconHtml(def) + ' ' : '') + U.escapeHtml(def.name));
    var wIcon = U.weightIconHtml();
    var initialWText = S.formatWeight(S.fromWeightTenths(stateCfg.qty * S.toWeightTenths(stateCfg.weight))) + ' pt.';
    var destFreeBeforeTenths = cfg.direction === 'toBackpack'
      ? S.toWeightTenths(S.getBackpackFreeWeight())
      : S.toWeightTenths(S.getCargoFreeWeight());
    var unitWeightTenths = S.toWeightTenths(stateCfg.weight);
    function formatRemainingSpace(qty) {
      var remTenths = Math.max(0, destFreeBeforeTenths - qty * unitWeightTenths);
      return S.formatWeight(S.fromWeightTenths(remTenths)) + ' pt.';
    }
    var spaceRowHtml = isToCargoAmmo
      ? '<div class="inv-pop-space"><span>Disponibilità:</span> <span class="inv-pop-space-unlimited">nessun limite.</span></div>'
      : '<div class="inv-pop-space"><span>Disponibilità:</span> <span class="weight-text">' + wIcon + ' <span data-pop-space="1">' + formatRemainingSpace(stateCfg.qty) + '</span></span></div>';

    pop.innerHTML = (
      '<div class="inv-pop-head">' +
        '<strong class="inv-pop-title">' + titleHtml + '</strong>' +
        '<span class="weight-text">' + wIcon + ' <span data-pop-weight="1">' + initialWText + '</span></span>' +
      '</div>' +
      '<div class="inv-pop-slider-row">' +
        '<input type="range" class="inv-pop-range" min="1" max="' + stateCfg.maxMovable + '" step="any" value="' + stateCfg.qty + '" data-pop-range="1" aria-label="Seleziona quantità">' +
        '<strong class="mono inv-pop-qty" data-pop-qty="1">×' + S.formatNumber(stateCfg.qty) + '</strong>' +
      '</div>' +
      spaceRowHtml +
      '<div class="inv-pop-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-pop-confirm="1">Sposta</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-pop-cancel="1">Annulla</button>' +
      '</div>'
    );
    document.body.appendChild(pop);

    var popRect = pop.getBoundingClientRect();
    var margin = 12;
    var left = (cfg.x || Math.round(window.innerWidth / 2)) - Math.round(popRect.width / 2);
    var top = (cfg.y || Math.round(window.innerHeight / 2)) - Math.round(popRect.height / 2);
    left = Math.max(margin, Math.min(left, window.innerWidth - popRect.width - margin));
    top = Math.max(margin, Math.min(top, window.innerHeight - popRect.height - margin));
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';

    var rangeEl = pop.querySelector('[data-pop-range]');
    var qtyEl = pop.querySelector('[data-pop-qty]');
    var weightEl = pop.querySelector('[data-pop-weight]');
    var spaceEl = pop.querySelector('[data-pop-space]');
    if (rangeEl) {
      rangeEl.addEventListener('input', function () {
        var val = parseFloat(rangeEl.value);
        if (!isFinite(val)) {
          return;
        }
        var curQty = S.clampInt(Math.round(val), 1, stateCfg.maxMovable, 1);
        stateCfg.qty = curQty;
        if (qtyEl) {
          qtyEl.textContent = '×' + S.formatNumber(curQty);
        }
        if (weightEl) {
          weightEl.textContent = S.formatWeight(S.fromWeightTenths(curQty * S.toWeightTenths(stateCfg.weight))) + ' pt.';
        }
        if (spaceEl && !isToCargoAmmo) {
          spaceEl.textContent = formatRemainingSpace(curQty);
        }
      });
    }

    var confBtn = pop.querySelector('[data-pop-confirm]');
    if (confBtn) {
      confBtn.addEventListener('click', confirmDragQtyPopover);
    }
    var cancelBtn = pop.querySelector('[data-pop-cancel]');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', closeDragQtyPopover);
    }

    popOutsideHandler = function (ev) {
      var p = document.getElementById('inv-qty-popover');
      if (p && !p.contains(ev.target)) {
        closeDragQtyPopover();
      }
    };
    popKeyHandler = function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeDragQtyPopover();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        confirmDragQtyPopover();
      }
    };
    document.addEventListener('mousedown', popOutsideHandler, true);
    document.addEventListener('keydown', popKeyHandler, true);
  }

  function clearInventoryDropIndicators() {
    var zones = document.querySelectorAll('[data-inv-zone]');
    var i;
    for (i = 0; i < zones.length; i += 1) {
      zones[i].classList.remove('inv-zone-over');
    }
    var cards = document.querySelectorAll('.inv-item-card[data-inv-item]');
    for (i = 0; i < cards.length; i += 1) {
      cards[i].classList.remove('inv-drop-before', 'inv-drop-after');
    }
  }

  function clearInventoryDragVisuals() {
    clearInventoryDropIndicators();
    var zones = document.querySelectorAll('[data-inv-zone]');
    var i;
    for (i = 0; i < zones.length; i += 1) {
      zones[i].classList.remove('inv-zone-allowed', 'inv-zone-full');
    }
    var cards = document.querySelectorAll('.inv-item-card.dragging');
    for (i = 0; i < cards.length; i += 1) {
      cards[i].classList.remove('dragging');
    }
  }

  function buildInvGhostHtml(source, kind, itemId, pocketId) {
    if (kind === 'ammo') {
      var ammoQty = source === 'cargo'
        ? Math.max(0, S.toInt(S.state.cargo.ammo, 0))
        : Math.max(0, S.toInt(S.state.backpack.ammo, 0));
      return U.ammoIconHtml() + ' <strong>Munizioni</strong> <span class="drag-ghost-qty">×' + S.formatNumber(ammoQty) + '</span>';
    }
    if (kind === 'patch') {
      var pzIcon = U.itemIconHtml(S.ITEMS.pezza || { iconPath: 'assets/items/pezza.png', name: 'Pezza' });
      return (pzIcon ? pzIcon + ' ' : '') + '<strong>Pezza ' + U.escapeHtml(itemId) + '</strong>';
    }
    var def = S.ITEMS[itemId];
    var srcMap = (source === 'backpack' && pocketId && typeof S.getPocketItemsMap === 'function')
      ? S.getPocketItemsMap(pocketId)
      : (source === 'cargo' ? S.state.cargo.items : S.state.backpack.items);
    var qty = Math.max(0, S.toInt(srcMap && srcMap[itemId], 0));
    var iHtml = U.itemIconHtml(def);
    return (iHtml ? iHtml + ' ' : '') + '<strong>' + U.escapeHtml(def ? def.name : itemId) + '</strong> <span class="drag-ghost-qty">×' + S.formatNumber(qty) + '</span>';
  }

  function applyInventoryDrop(drag, zoneEl, targetZone, targetItemId, position, clientX, clientY, targetPocketId) {
    if (!targetZone) {
      return;
    }
    S.uiState.transferPicker = null;

    if (targetZone === drag.source) {
      if (drag.kind === 'item') {
        if (drag.source === 'backpack' && drag.pocketId) {
          if (targetItemId && targetPocketId === drag.pocketId) {
            S.reorderInventoryItem('backpack', drag.itemId, targetItemId, position, { pocketId: drag.pocketId });
          } else if (!targetItemId && typeof S.hasNonDefaultPocketItems === 'function' && !S.hasNonDefaultPocketItems()) {
            S.reorderInventoryItem('backpack', drag.itemId, null, position, { pocketId: drag.pocketId });
          }
        } else {
          S.reorderInventoryItem(drag.source, drag.itemId, targetItemId, position);
        }
      }
      return;
    }

    if (S.state.mission.active) {
      return;
    }

    var dir = drag.source === 'backpack' ? 'toCargo' : 'toBackpack';
    if (drag.kind === 'patch') {
      var pzRes = typeof S.transferPatch === 'function' ? S.transferPatch(drag.itemId, dir) : { ok: false };
      if (!pzRes.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return;
    }

    var isAmmo = drag.kind === 'ammo';
    var prefs = S.state.preferences || {};
    var mode = drag.source === 'backpack' ? (prefs.backpackDragMode || 'all') : (prefs.cargoDragMode || 'slider');

    if (isAmmo) {
      if (mode === 'single') {
        var resAmmoOne = S.transferAmmo(dir, 1);
        if (!resAmmoOne.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return;
      }
      if (mode === 'all') {
        var resAmmoAll = S.transferAmmo(dir, 'max');
        if (!resAmmoAll.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return;
      }
      var ammoLim = getAmmoTransferLimits(drag.source);
      if (ammoLim.maxMovable <= 0) {
        if (typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return;
      }
      if (ammoLim.maxMovable === 1) {
        var resAmmoSingle = S.transferAmmo(dir, 1);
        if (!resAmmoSingle.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return;
      }
      openDragQtyPopover({
        kind: 'ammo',
        source: drag.source,
        itemId: 'ammo',
        direction: dir,
        maxMovable: ammoLim.maxMovable,
        weight: ammoLim.weight,
        qty: 1,
        x: clientX,
        y: clientY
      });
      return;
    }

    if (mode === 'single') {
      var resSingle = S.transferItem(drag.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position,
        pocketId: drag.pocketId || '',
        targetPocketId: targetPocketId || ''
      });
      if (!resSingle.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return;
    }

    if (mode === 'all') {
      var resAll = S.transferItem(drag.itemId, dir, 'all', {
        targetItemId: targetItemId,
        position: position,
        pocketId: drag.pocketId || '',
        targetPocketId: targetPocketId || ''
      });
      if (!resAll.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return;
    }

    var lim = getTransferPickerLimits(drag.source, drag.itemId, drag.pocketId || '');
    if (lim.maxMovable <= 0) {
      if (typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return;
    }
    if (lim.maxMovable === 1) {
      var resOne = S.transferItem(drag.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position,
        pocketId: drag.pocketId || '',
        targetPocketId: targetPocketId || ''
      });
      if (!resOne.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return;
    }

    openDragQtyPopover({
      kind: 'item',
      source: drag.source,
      itemId: drag.itemId,
      pocketId: drag.pocketId || '',
      targetPocketId: targetPocketId || '',
      direction: dir,
      targetItemId: targetItemId,
      position: position,
      maxMovable: lim.maxMovable,
      weight: lim.weight,
      qty: 1,
      x: clientX,
      y: clientY
    });
  }

  function highlightAllowedInvZones(card, source, kind, itemId) {
    var scope = card.closest('#modal-body') || card.closest('#tab-content') || document;
    var zones = scope.querySelectorAll('[data-inv-zone]');
    var dir = source === 'backpack' ? 'toCargo' : 'toBackpack';
    var canCross = kind === 'ammo'
      ? (typeof S.canTransferAmmoDrag === 'function' && S.canTransferAmmoDrag(dir))
      : (kind === 'patch'
          ? (typeof S.canTransferPatchDrag === 'function' && S.canTransferPatchDrag(itemId, dir))
          : (typeof S.canTransferItemDrag === 'function' && S.canTransferItemDrag(itemId, dir)));
    var i, zName;
    for (i = 0; i < zones.length; i += 1) {
      zName = zones[i].getAttribute('data-inv-zone');
      if (zName === source) {
        if (kind === 'item') {
          zones[i].classList.add('inv-zone-allowed');
        }
      } else if (canCross) {
        zones[i].classList.add('inv-zone-allowed');
      } else {
        zones[i].classList.add('inv-zone-full');
      }
    }
  }

  var activeInvPointerDrag = null;
  var activeInvDragCleanup = null;

  function abortInventoryPointerDrag() {
    if (typeof activeInvDragCleanup === 'function') {
      activeInvDragCleanup();
    }
  }

  function handleInventoryPointerDown(e) {
    if (e.button !== 0 || e.pointerType === 'touch') {
      return false;
    }
    if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
      return false;
    }
    if (activeInvPointerDrag) {
      return false;
    }
    var card = e.target.closest('.inv-item-card[data-inv-item][data-inv-source]');
    if (!card) {
      return false;
    }
    if (e.target.closest('button, input, textarea, select, a, label')) {
      return false;
    }
    var source = card.getAttribute('data-inv-source');
    var rawKind = card.getAttribute('data-inv-kind');
    var kind = rawKind === 'ammo' ? 'ammo' : (rawKind === 'patch' ? 'patch' : 'item');
    var itemId = card.getAttribute('data-inv-item');
    if (!source || !itemId) {
      return false;
    }
    if (S.state.mission.active && (source !== 'backpack' || kind !== 'item')) {
      return false;
    }

    var startX = e.clientX;
    var startY = e.clientY;
    var pointerId = e.pointerId;
    var started = false;
    var ghost = null;
    var dragObj = { source: source, kind: kind, itemId: itemId, pocketId: card.getAttribute('data-inv-pocket') || '' };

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
        clearInventoryDragVisuals();
        S.uiState.draggingInventoryItem = null;
      }
      activeInvPointerDrag = null;
      activeInvDragCleanup = null;
    }

    function suppressNextClick(ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    function onMove(ev) {
      if (ev.pointerId !== pointerId) {
        return;
      }
      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;
      if (!started) {
        if (dx * dx + dy * dy < 25) {
          return;
        }
        started = true;
        if (typeof U.hideEntityTooltip === 'function') {
          U.hideEntityTooltip();
        }
        closeDragQtyPopover();
        S.uiState.draggingInventoryItem = dragObj;
        document.body.classList.add('is-pointer-dragging');
        card.classList.add('dragging');
        highlightAllowedInvZones(card, source, kind, itemId);

        ghost = document.createElement('div');
        ghost.className = 'drag-ghost-pill';
        ghost.innerHTML = buildInvGhostHtml(source, kind, itemId, dragObj.pocketId);
        document.body.appendChild(ghost);
      }

      ev.preventDefault();
      if (ghost) {
        ghost.style.left = Math.round(ev.clientX + 14) + 'px';
        ghost.style.top = Math.round(ev.clientY + 12) + 'px';
      }

      clearInventoryDropIndicators();
      var hit = document.elementFromPoint(ev.clientX, ev.clientY);
      var zoneEl = hit && hit.closest ? hit.closest('[data-inv-zone]') : null;
      if (!zoneEl) {
        return;
      }
      var targetZone = zoneEl.getAttribute('data-inv-zone');
      var isSameZone = targetZone === source;
      var isAmmo = kind === 'ammo';
      var isPatch = kind === 'patch';
      var dir = source === 'backpack' ? 'toCargo' : 'toBackpack';
      var canDrop = S.state.mission.active
        ? (isSameZone && source === 'backpack' && !isAmmo && !isPatch)
        : (isAmmo
            ? (!isSameZone && typeof S.canTransferAmmoDrag === 'function' && S.canTransferAmmoDrag(dir))
            : (isPatch
                ? (!isSameZone && typeof S.canTransferPatchDrag === 'function' && S.canTransferPatchDrag(itemId, dir))
                : (isSameZone || (typeof S.canTransferItemDrag === 'function' && S.canTransferItemDrag(itemId, dir)))));
      if (!canDrop) {
        return;
      }
      zoneEl.classList.add('inv-zone-over');
      if (!isAmmo && !isPatch) {
        var overCard = hit.closest('.inv-item-card[data-inv-item]:not([data-inv-kind="ammo"]):not([data-inv-kind="patch"])');
        if (overCard && zoneEl.contains(overCard)) {
          var overId = overCard.getAttribute('data-inv-item');
          var overPocket = overCard.getAttribute('data-inv-pocket') || '';
          var defPocketMv = (!isSameZone && targetZone === 'backpack' && typeof S.getDefaultPocket === 'function') ? S.getDefaultPocket() : null;
          var samePocketOk = isSameZone
            ? (!(source === 'backpack' && dragObj.pocketId) || (overPocket === dragObj.pocketId))
            : (targetZone !== 'backpack' || !overPocket || (defPocketMv && overPocket === defPocketMv.id));
          if (samePocketOk && !(isSameZone && overId === itemId)) {
            var rect = overCard.getBoundingClientRect();
            var pos = ev.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
            overCard.classList.add(pos === 'before' ? 'inv-drop-before' : 'inv-drop-after');
          }
        }
      }
    }

    function onUp(ev) {
      if (ev.pointerId !== pointerId) {
        return;
      }
      if (!started) {
        cleanup();
        return;
      }
      var hit = document.elementFromPoint(ev.clientX, ev.clientY);
      var zoneEl = hit && hit.closest ? hit.closest('[data-inv-zone]') : null;
      var targetZone = zoneEl ? zoneEl.getAttribute('data-inv-zone') : null;
      var overCard = (kind !== 'ammo' && kind !== 'patch' && zoneEl && hit && hit.closest)
        ? hit.closest('.inv-item-card[data-inv-item]:not([data-inv-kind="ammo"]):not([data-inv-kind="patch"])')
        : null;
      var targetItemId = null;
      var targetPocketId = '';
      var position = 'after';
      if (overCard && zoneEl && zoneEl.contains(overCard)) {
        targetItemId = overCard.getAttribute('data-inv-item');
        targetPocketId = overCard.getAttribute('data-inv-pocket') || '';
        var rect = overCard.getBoundingClientRect();
        position = ev.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
      }
      cleanup();
      document.addEventListener('click', suppressNextClick, true);
      window.setTimeout(function () {
        document.removeEventListener('click', suppressNextClick, true);
      }, 0);
      applyInventoryDrop(dragObj, zoneEl, targetZone, targetItemId, position, ev.clientX, ev.clientY, targetPocketId);
    }

    function onCancel() {
      cleanup();
    }

    function onKey(ev) {
      if (ev.key === 'Escape') {
        cleanup();
      }
    }

    activeInvPointerDrag = true;
    activeInvDragCleanup = cleanup;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', onCancel);
    return true;
  }

  function handleInventoryDragStart(e) {
    var card = e.target.closest('.inv-item-card[data-inv-item][data-inv-source]');
    if (!card) {
      return false;
    }
    if (e.target.closest('button, input, textarea, select, a')) {
      e.preventDefault();
      return true;
    }
    var source = card.getAttribute('data-inv-source');
    var rawKind = card.getAttribute('data-inv-kind');
    var kind = rawKind === 'ammo' ? 'ammo' : (rawKind === 'patch' ? 'patch' : 'item');
    var itemId = card.getAttribute('data-inv-item');
    if (!source || !itemId) {
      return false;
    }
    if (S.state.mission.active && (source !== 'backpack' || kind !== 'item')) {
      return false;
    }

    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }
    closeDragQtyPopover();
    S.uiState.draggingInventoryItem = { source: source, kind: kind, itemId: itemId, pocketId: card.getAttribute('data-inv-pocket') || '' };
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', source + '|' + itemId);
    }
    card.classList.add('dragging');
    highlightAllowedInvZones(card, source, kind, itemId);
    return true;
  }

  function handleInventoryDragOver(e) {
    var drag = S.uiState.draggingInventoryItem;
    if (!drag) {
      return false;
    }
    var zoneEl = e.target.closest('[data-inv-zone]');
    if (!zoneEl) {
      clearInventoryDropIndicators();
      return false;
    }
    var targetZone = zoneEl.getAttribute('data-inv-zone');
    var isSameZone = targetZone === drag.source;
    var isAmmo = drag.kind === 'ammo';
    var dir = drag.source === 'backpack' ? 'toCargo' : 'toBackpack';
    var canDrop = S.state.mission.active
      ? (isSameZone && drag.source === 'backpack' && !isAmmo)
      : (isAmmo
          ? (!isSameZone && typeof S.canTransferAmmoDrag === 'function' && S.canTransferAmmoDrag(dir))
          : (isSameZone || (typeof S.canTransferItemDrag === 'function' && S.canTransferItemDrag(drag.itemId, dir))));

    clearInventoryDropIndicators();
    if (!canDrop) {
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'none';
      }
      return true;
    }

    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    zoneEl.classList.add('inv-zone-over');

    if (!isAmmo && drag.kind !== 'patch') {
      var overCard = e.target.closest('.inv-item-card[data-inv-item]:not([data-inv-kind="ammo"]):not([data-inv-kind="patch"])');
      if (overCard && zoneEl.contains(overCard)) {
        var overId = overCard.getAttribute('data-inv-item');
        var overPocket = overCard.getAttribute('data-inv-pocket') || '';
        var defPocketOver = (!isSameZone && targetZone === 'backpack' && typeof S.getDefaultPocket === 'function') ? S.getDefaultPocket() : null;
        var samePocketOk = isSameZone
          ? (!(drag.source === 'backpack' && drag.pocketId) || (overPocket === drag.pocketId))
          : (targetZone !== 'backpack' || !overPocket || (defPocketOver && overPocket === defPocketOver.id));
        if (samePocketOk && !(isSameZone && overId === drag.itemId)) {
          var rect = overCard.getBoundingClientRect();
          var pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
          overCard.classList.add(pos === 'before' ? 'inv-drop-before' : 'inv-drop-after');
        }
      }
    }
    return true;
  }

  function handleInventoryDragLeave(e) {
    if (!S.uiState.draggingInventoryItem) {
      return false;
    }
    var cardEl = e.target.closest('.inv-item-card[data-inv-item]');
    if (cardEl && (!e.relatedTarget || !cardEl.contains(e.relatedTarget))) {
      cardEl.classList.remove('inv-drop-before', 'inv-drop-after');
    }
    var zoneEl = e.target.closest('[data-inv-zone]');
    if (zoneEl && (!e.relatedTarget || !zoneEl.contains(e.relatedTarget))) {
      zoneEl.classList.remove('inv-zone-over');
    }
    return true;
  }

  function handleInventoryDrop(e) {
    var drag = S.uiState.draggingInventoryItem;
    if (!drag) {
      return false;
    }
    var zoneEl = e.target.closest('[data-inv-zone]');
    var targetZone = zoneEl ? zoneEl.getAttribute('data-inv-zone') : null;
    var isAmmo = drag.kind === 'ammo';
    var overCard = (!isAmmo && drag.kind !== 'patch' && zoneEl) ? e.target.closest('.inv-item-card[data-inv-item]:not([data-inv-kind="ammo"]):not([data-inv-kind="patch"])') : null;
    var targetItemId = null;
    var targetPocketId = '';
    var position = 'after';
    if (overCard && zoneEl && zoneEl.contains(overCard)) {
      targetItemId = overCard.getAttribute('data-inv-item');
      targetPocketId = overCard.getAttribute('data-inv-pocket') || '';
      var rect = overCard.getBoundingClientRect();
      position = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    }

    clearInventoryDragVisuals();
    S.uiState.draggingInventoryItem = null;

    if (!targetZone) {
      return true;
    }

    e.preventDefault();
    S.uiState.transferPicker = null;

    if (targetZone === drag.source) {
      if (!isAmmo) {
        if (drag.source === 'backpack' && drag.pocketId) {
          if (targetItemId && targetPocketId === drag.pocketId) {
            S.reorderInventoryItem('backpack', drag.itemId, targetItemId, position, { pocketId: drag.pocketId });
          } else if (!targetItemId && typeof S.hasNonDefaultPocketItems === 'function' && !S.hasNonDefaultPocketItems()) {
            S.reorderInventoryItem('backpack', drag.itemId, null, position, { pocketId: drag.pocketId });
          }
        } else {
          S.reorderInventoryItem(drag.source, drag.itemId, targetItemId, position);
        }
      }
      return true;
    }

    if (S.state.mission.active) {
      return true;
    }

    var dir = drag.source === 'backpack' ? 'toCargo' : 'toBackpack';
    var prefs = S.state.preferences || {};
    var mode = drag.source === 'backpack' ? (prefs.backpackDragMode || 'all') : (prefs.cargoDragMode || 'slider');

    if (isAmmo) {
      if (mode === 'single') {
        var resAmmoOne = S.transferAmmo(dir, 1);
        if (!resAmmoOne.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return true;
      }
      if (mode === 'all') {
        var resAmmoAll = S.transferAmmo(dir, 'max');
        if (!resAmmoAll.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return true;
      }
      var ammoLim = getAmmoTransferLimits(drag.source);
      if (ammoLim.maxMovable <= 0) {
        if (typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return true;
      }
      if (ammoLim.maxMovable === 1) {
        var resAmmoSingle = S.transferAmmo(dir, 1);
        if (!resAmmoSingle.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(zoneEl);
        }
        return true;
      }
      openDragQtyPopover({
        kind: 'ammo',
        source: drag.source,
        itemId: 'ammo',
        direction: dir,
        maxMovable: ammoLim.maxMovable,
        weight: ammoLim.weight,
        qty: 1,
        x: e.clientX,
        y: e.clientY
      });
      return true;
    }

    if (mode === 'single') {
      var resSingle = S.transferItem(drag.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position,
        pocketId: drag.pocketId || '',
        targetPocketId: targetPocketId || ''
      });
      if (!resSingle.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }

    if (mode === 'all') {
      var resAll = S.transferItem(drag.itemId, dir, 'all', {
        targetItemId: targetItemId,
        position: position,
        pocketId: drag.pocketId || '',
        targetPocketId: targetPocketId || ''
      });
      if (!resAll.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }

    var lim = getTransferPickerLimits(drag.source, drag.itemId, drag.pocketId || '');
    if (lim.maxMovable <= 0) {
      if (typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }
    if (lim.maxMovable === 1) {
      var resOne = S.transferItem(drag.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position,
        pocketId: drag.pocketId || '',
        targetPocketId: targetPocketId || ''
      });
      if (!resOne.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }

    openDragQtyPopover({
      kind: 'item',
      source: drag.source,
      itemId: drag.itemId,
      pocketId: drag.pocketId || '',
      targetPocketId: targetPocketId || '',
      direction: dir,
      targetItemId: targetItemId,
      position: position,
      maxMovable: lim.maxMovable,
      weight: lim.weight,
      qty: 1,
      x: e.clientX,
      y: e.clientY
    });
    return true;
  }

  function handleInventoryDragEnd() {
    if (!S.uiState.draggingInventoryItem) {
      return false;
    }
    clearInventoryDragVisuals();
    S.uiState.draggingInventoryItem = null;
    return true;
  }

  function handleShipClick(e) {
    if (e.target.closest('#btn-open-last-recap')) {
      if (S.state.lastMissionRecap) {
        U.openRecapModal(S.state.lastMissionRecap);
      }
      return true;
    }

    if (e.target.closest('#btn-toggle-storage-equip')) {
      S.uiState.storageEquipExpanded = !S.uiState.storageEquipExpanded;
      U.renderActiveTab();
      return true;
    }

    var regenBtn = e.target.closest('#btn-regen-chamber');
    if (regenBtn) {
      var regRes = S.useRegenChamber();
      if (!regRes.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(regenBtn);
      }
      return true;
    }

    if (e.target.closest('#btn-supply-capsule')) {
      var supRes = S.claimSupplyCapsule();
      if (supRes.ok && supRes.hasScrap) {
        U.showToast('Rilevati scarti.', 'err');
      } else if (!supRes.ok) {
        U.showToast(supRes.message, 'err');
      }
      return true;
    }

    var unequipBtn = e.target.closest('[data-unequip-slot]');
    if (unequipBtn) {
      S.unequipSlot(unequipBtn.getAttribute('data-unequip-slot'));
      return true;
    }

    var equipBtn = e.target.closest('[data-equip-uid]');
    if (equipBtn) {
      S.equipFromStorage(equipBtn.getAttribute('data-equip-uid'));
      return true;
    }

    var sellBtn = e.target.closest('[data-sell-uid]');
    if (sellBtn) {
      U.openSellConfirmModal(sellBtn.getAttribute('data-sell-uid'));
      return true;
    }

    if (e.target.closest('#btn-open-status-glossary')) {
      if (typeof U.openStatusGlossaryModal === 'function') {
        U.openStatusGlossaryModal();
      }
      return true;
    }

    if (e.target.closest('#btn-upgrade-cargo')) {
      var upgRes = S.upgradeCargo();
      U.showToast(upgRes.message, upgRes.ok ? 'ok' : 'err');
      return true;
    }

    return false;
  }

  U.renderStorageEquipSection = renderStorageEquipSection;
  U.renderUnattachedPatchesList = renderUnattachedPatchesList;
  U.renderPocketDividerHtml = renderPocketDividerHtml;
  U.renderInventoryList = renderInventoryList;
  U.renderAmmoSubsection = renderAmmoSubsection;
  U.renderBackpackCargoSection = renderBackpackCargoSection;
  U.renderShipTab = renderShipTab;
  U.refreshInventoryViews = refreshInventoryViews;
  U.getTransferPickerLimits = getTransferPickerLimits;
  U.getAmmoTransferLimits = getAmmoTransferLimits;
  U.handleInventoryAreaClick = handleInventoryAreaClick;
  U.openDragQtyPopover = openDragQtyPopover;
  U.closeDragQtyPopover = closeDragQtyPopover;
  U.handleInventoryPointerDown = handleInventoryPointerDown;
  U.abortInventoryPointerDrag = abortInventoryPointerDrag;
  U.handleInventoryDragStart = handleInventoryDragStart;
  U.handleInventoryDragOver = handleInventoryDragOver;
  U.handleInventoryDragLeave = handleInventoryDragLeave;
  U.handleInventoryDrop = handleInventoryDrop;
  U.handleInventoryDragEnd = handleInventoryDragEnd;
  U.handleShipClick = handleShipClick;
})();
