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
            '<span>Pt: ' + S.formatNumber(model.score) + '</span>' +
            '<span>Dd: ' + S.formatNumber(inst.dd) + ' / ' + S.formatNumber(model.maxDd) + '</span>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill fill-dd" style="width:' + ddPct + '%"></div></div>' +
          '<div class="equip-card-foot">' +
            '<span></span>' +
            '<div class="btn-row" style="gap:6px;">' +
              '<button type="button" class="btn btn-primary btn-sm" data-equip-uid="' + U.escapeHtml(inst.uid) + '">Equipaggia</button>' +
              '<button type="button" class="btn btn-warn btn-sm" data-sell-uid="' + U.escapeHtml(inst.uid) + '">Vendi (' + U.icon('stats', 'credits') + ' +' + S.formatNumber(model.sellPrice) + ')</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    html += '</div>';
    return html;
  }

  function renderInventoryList(sourceKey, itemsMap, emptyText) {
    var keys = Object.keys(itemsMap || {});
    if (keys.length === 0) {
      return '<p class="section-subtitle" style="margin-top:10px;">' + U.escapeHtml(emptyText) + '</p>';
    }
    var html = '<div class="inv-item-list">';
    var canDrag = !S.state.mission.active;
    var showWeights = Boolean(S.state.preferences && S.state.preferences.showItemWeights);
    var i, id, qty, def, lineWeight, useBtnHtml, itemIcon;
    for (i = 0; i < keys.length; i += 1) {
      id = keys[i];
      qty = S.toInt(itemsMap[id], 0);
      def = S.ITEMS[id];
      if (!def || qty <= 0) {
        continue;
      }
      lineWeight = def.weight * qty;
      itemIcon = def.icon ? def.icon + ' ' : '';
      if (id === 'chip_identita') {
        useBtnHtml = '<button type="button" class="btn btn-ghost btn-sm" data-nav-tab="options">Usa in Opzioni</button>';
      } else {
        useBtnHtml = '<button type="button" class="btn btn-sm" data-use-item="' + sourceKey + '|' + U.escapeHtml(id) + '">Usa</button>';
      }

      html += (
        '<div class="inv-item-card' + (canDrag ? ' inv-item-draggable' : '') + '"' +
          (canDrag ? ' draggable="true" data-inv-source="' + sourceKey + '" data-inv-item="' + U.escapeHtml(id) + '"' : '') +
          ' data-hover-entity="item" data-hover-id="' + U.escapeHtml(id) + '" data-hover-qty="' + qty + '">' +
          '<div class="inv-item-row">' +
            '<div class="inv-item-info">' +
              '<span class="inv-item-title-line">' +
                '<span class="inv-item-qty-left">×' + S.formatNumber(qty) + '</span>' +
                '<strong class="inv-item-name">' + U.escapeHtml(itemIcon + def.name) + '</strong>' +
                (showWeights
                  ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.icon('stats', 'weight') + ' ' + S.formatNumber(lineWeight) + ' pt.</span>'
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
    html += '</div>';
    return html;
  }

  function renderPanelHeaderControls(zoneKey, activeMode, showWeights) {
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
    return (
      '<div class="inv-panel-controls">' +
        '<button type="button" class="inv-weight-toggle' + (showWeights ? ' active' : '') + '" data-toggle-item-weights="1" aria-pressed="' + (showWeights ? 'true' : 'false') + '" aria-label="Mostra o nascondi peso oggetti">' + U.icon('stats', 'weight') + '</button>' +
        '<div class="inv-mode-switch" role="radiogroup" aria-label="Modalità trascinamento">' +
          btnsHtml +
        '</div>' +
      '</div>'
    );
  }

  function renderBackpackCargoSection() {
    var bpAmmo = Math.max(0, S.toInt(S.state.backpack.ammo, 0));
    var cargoAmmo = Math.max(0, S.toInt(S.state.cargo.ammo, 0));
    var totalAmmo = bpAmmo + cargoAmmo;

    var bpItemsW = S.getBackpackItemsWeight();
    var bpAmmoW = S.getBackpackAmmoWeight();
    var bpMaxW = S.state.backpack.maxWeight;
    var bpFreeW = S.getBackpackFreeWeight();
    var availWForAmmo = Math.max(0, bpMaxW - bpItemsW);
    var maxBpByWeight = S.AMMO_WEIGHT > 0 ? Math.floor(availWForAmmo / S.AMMO_WEIGHT) : totalAmmo;
    var maxBpAllowed = Math.min(totalAmmo, Math.max(bpAmmo, maxBpByWeight));

    var fillPct = totalAmmo > 0 ? ((bpAmmo / totalAmmo) * 100).toFixed(2) : '0';
    var allowedPct = totalAmmo > 0 ? ((maxBpAllowed / totalAmmo) * 100).toFixed(2) : '100';
    var blockedPct = Math.max(0, 100 - parseFloat(allowedPct)).toFixed(2);

    var cargoItemsW = S.getCargoItemsWeight();
    var cargoMaxW = S.getCargoMaxWeight();
    var cargoFreeW = S.getCargoFreeWeight();

    var prefs = S.state.preferences || {};
    var bpMode = prefs.backpackDragMode || 'all';
    var cargoMode = prefs.cargoDragMode || 'slider';
    var showWeights = Boolean(prefs.showItemWeights);
    var wIcon = U.icon('stats', 'weight');
    var aIcon = U.icon('stats', 'ammo');

    return (
      '<div class="ammo-bridge-bar" data-ammo-bridge="1">' +
        '<div class="ammo-bridge-side ammo-bridge-left">' +
          '<span>' + U.icon('modules', 'backpack') + '</span>' +
          '<strong class="mono val-ammo" data-ammo-bp-val="1">' + S.formatNumber(bpAmmo) + '</strong>' +
          '<span>' + aIcon + '</span>' +
        '</div>' +
        '<div class="ammo-bridge-track-wrap">' +
          '<div class="ammo-bridge-track">' +
            '<div class="ammo-bridge-fill" data-ammo-bridge-fill="1" style="width:' + fillPct + '%"></div>' +
            '<div class="ammo-bridge-blocked" data-ammo-bridge-blocked="1" style="left:' + allowedPct + '%; width:' + blockedPct + '%"></div>' +
          '</div>' +
          '<input type="range" class="ammo-bridge-range" min="0" max="' + (totalAmmo > 0 ? totalAmmo : 1) + '" step="any" value="' + bpAmmo + '" data-ammo-bridge-slider="1" data-ammo-total="' + totalAmmo + '" data-ammo-max-bp="' + maxBpAllowed + '" aria-label="Distribuzione munizioni tra Zaino e Stiva"' + (totalAmmo <= 0 ? ' disabled' : '') + '>' +
        '</div>' +
        '<div class="ammo-bridge-side ammo-bridge-right">' +
          '<strong class="mono val-ammo" data-ammo-cargo-val="1">' + S.formatNumber(cargoAmmo) + '</strong>' +
          '<span>' + aIcon + '</span>' +
          '<span>' + U.icon('modules', 'cargo') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="panel inv-drop-zone" data-inv-zone="backpack">' +
          '<div class="panel-title">' +
            '<span>' + U.icon('modules', 'backpack') + ' Zaino</span>' +
            renderPanelHeaderControls('backpack', bpMode, showWeights) +
          '</div>' +
          '<div class="inv-cap-grid">' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">' + aIcon + ' Munizioni</span>' +
              '<span class="inv-cap-val"><strong class="mono val-ammo" data-ammo-bp-val="1">' + S.formatNumber(bpAmmo) + '</strong> <span class="weight-text">' + wIcon + ' <span data-ammo-bp-weight="1">' + S.formatNumber(bpAmmoW) + '</span></span></span>' +
            '</div>' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">Oggetti</span>' +
              '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' ' + S.formatNumber(bpItemsW) + ' pt.</span></span>' +
            '</div>' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">Liberi</span>' +
              '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' <span data-bp-free-val="1">' + S.formatNumber(bpFreeW) + '</span> / ' + S.formatNumber(bpMaxW) + '</span></span>' +
            '</div>' +
          '</div>' +
          renderInventoryList('backpack', S.state.backpack.items, 'Nessun oggetto nello Zaino.') +
        '</div>' +
        '<div class="panel inv-drop-zone" data-inv-zone="cargo">' +
          '<div class="panel-title">' +
            '<span>' + U.icon('modules', 'cargo') + ' Stiva della Nave</span>' +
            renderPanelHeaderControls('cargo', cargoMode, showWeights) +
          '</div>' +
          '<div class="inv-cap-grid">' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">' + aIcon + ' Munizioni</span>' +
              '<span class="inv-cap-val"><strong class="mono val-ammo" data-ammo-cargo-val="1">' + S.formatNumber(cargoAmmo) + '</strong> <span class="inv-cap-inf">∞</span></span>' +
            '</div>' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">Oggetti</span>' +
              '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' ' + S.formatNumber(cargoItemsW) + ' pt.</span></span>' +
            '</div>' +
            '<div class="inv-cap-box">' +
              '<span class="inv-cap-label">Liberi</span>' +
              '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' ' + S.formatNumber(cargoFreeW) + ' / ' + S.formatNumber(cargoMaxW) + '</span></span>' +
            '</div>' +
          '</div>' +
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
            '<p class="module-card-desc" style="margin-top:6px;">Consegna 1 consumabile base e 25–40 ' + U.icon('stats', 'ammo') + ' Munizioni (Zaino, poi Stiva · ricarica 240s).</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm btn-cd-bar' + (supplyRem > 0 ? ' is-recharging' : '') + '" id="btn-supply-capsule" data-cd-btn="supply"' + (supplyRem > 0 ? ' disabled' : '') + '>' +
            '<span class="btn-cd-fill" data-cd-fill="supply" style="width:' + supplyPct + '%"></span>' +
            '<span class="btn-cd-text" data-cd-text="supply">' + (supplyRem > 0 ? supplyPct + '%' : U.icon('modules', 'supply') + ' Rifornimenti') + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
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
      renderBackpackCargoSection() +
      '<div class="grid-2">' +
        '<div class="panel">' +
          '<div class="panel-title">' +
            '<span>' + U.icon('modules', 'upgrades') + ' Potenziamenti Nave</span>' +
          '</div>' +
          '<p class="section-subtitle" style="margin-bottom:10px;">Espandi la capienza degli oggetti nella Stiva di <span class="weight-text">+100 pt.</span> per livello (attuale: <span class="weight-text">' + S.formatNumber(upgInfo.currentMaxWeight) + ' pt.</span>' + (upgInfo.isMaxed ? ' · MASSIMO' : ' → <span class="weight-text">' + S.formatNumber(upgInfo.nextMaxWeight) + ' pt.</span>') + ').</p>' +
          '<button type="button" class="btn btn-primary" id="btn-upgrade-cargo"' + (upgInfo.isMaxed || S.state.player.credits < upgInfo.nextCost ? ' disabled' : '') + '>' +
            (upgInfo.isMaxed
              ? 'Capienza Stiva al Massimo'
              : U.icon('modules', 'upgrades') + ' Potenzia Stiva (' + U.icon('stats', 'credits') + ' ' + S.formatNumber(upgInfo.nextCost) + ' Crediti)') +
          '</button>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'library') + ' Biblioteca di bordo</span></div>' +
          (typeof U.renderLibrarySection === 'function' ? U.renderLibrarySection() : '') +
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

  function getTransferPickerLimits(source, itemId) {
    var srcMap = source === 'backpack' ? S.state.backpack.items : S.state.cargo.items;
    var avail = Math.max(0, S.toInt(srcMap && srcMap[itemId], 0));
    var def = S.ITEMS[itemId];
    if (!def || avail <= 0) {
      return { avail: 0, maxMovable: 0, weight: 0 };
    }
    var destFree = source === 'backpack' ? S.getCargoFreeWeight() : S.getBackpackFreeWeight();
    var maxFit = def.weight === 0 ? avail : Math.floor(destFree / def.weight);
    return {
      avail: avail,
      maxMovable: Math.min(avail, maxFit),
      weight: def.weight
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

    if (e.target.closest('[data-toggle-item-weights]')) {
      closeDragQtyPopover();
      S.toggleShowItemWeights();
      return true;
    }

    var useBtn = e.target.closest('[data-use-item]');
    if (useBtn) {
      var uParts = useBtn.getAttribute('data-use-item').split('|');
      U.handleUseItemClick(uParts[0], uParts[1], useBtn);
      return true;
    }

    return false;
  }

  function snapAmmoToMultipleOf3(rawVal, maxBp) {
    var clamped = Math.max(0, Math.min(rawVal, maxBp));
    if (clamped <= 0.5) {
      return { clamped: clamped, targetBp: 0 };
    }
    if (clamped >= maxBp - 0.5) {
      return { clamped: clamped, targetBp: maxBp };
    }
    var snapped = Math.round(clamped / 3) * 3;
    return { clamped: clamped, targetBp: Math.min(maxBp, Math.max(0, snapped)) };
  }

  function handleInventoryAreaInput(e) {
    var slider = e.target.closest('[data-ammo-bridge-slider]');
    if (!slider) {
      return;
    }
    var total = S.toInt(slider.getAttribute('data-ammo-total'), 0);
    var maxBp = S.toInt(slider.getAttribute('data-ammo-max-bp'), 0);
    if (total <= 0) {
      return;
    }
    var rawVal = parseFloat(slider.value);
    if (!isFinite(rawVal)) {
      return;
    }
    var resSnap = snapAmmoToMultipleOf3(rawVal, maxBp);
    if (rawVal > maxBp) {
      slider.value = String(resSnap.clamped);
    }
    S.setBackpackAmmoTarget(resSnap.targetBp, true);

    var scope = slider.closest('#modal-body') || slider.closest('#tab-content') || document;
    var bpValEls = scope.querySelectorAll('[data-ammo-bp-val]');
    var i;
    for (i = 0; i < bpValEls.length; i += 1) {
      bpValEls[i].textContent = S.formatNumber(S.state.backpack.ammo);
    }
    var cargoValEls = scope.querySelectorAll('[data-ammo-cargo-val]');
    for (i = 0; i < cargoValEls.length; i += 1) {
      cargoValEls[i].textContent = S.formatNumber(S.state.cargo.ammo);
    }
    var bpW = S.getBackpackAmmoWeight();
    var bpWeightEls = scope.querySelectorAll('[data-ammo-bp-weight]');
    for (i = 0; i < bpWeightEls.length; i += 1) {
      bpWeightEls[i].textContent = S.formatNumber(bpW);
    }
    var freeW = S.getBackpackFreeWeight();
    var freeEls = scope.querySelectorAll('[data-bp-free-val]');
    for (i = 0; i < freeEls.length; i += 1) {
      freeEls[i].textContent = S.formatNumber(freeW);
    }
    var fillEl = scope.querySelector('[data-ammo-bridge-fill]');
    if (fillEl) {
      fillEl.style.width = ((resSnap.clamped / total) * 100).toFixed(2) + '%';
    }
  }

  function handleInventoryAreaChange(e) {
    var slider = e.target.closest('[data-ammo-bridge-slider]');
    if (!slider) {
      return;
    }
    var maxBp = S.toInt(slider.getAttribute('data-ammo-max-bp'), 0);
    var rawVal = parseFloat(slider.value);
    if (isFinite(rawVal)) {
      var resSnap = snapAmmoToMultipleOf3(rawVal, maxBp);
      S.setBackpackAmmoTarget(resSnap.targetBp, true);
    }
    S.notifyUI();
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
    var itemId = cfg.itemId;
    var direction = cfg.direction;
    var targetItemId = cfg.targetItemId;
    var position = cfg.position;
    closeDragQtyPopover();
    S.transferItem(itemId, direction, qty, {
      targetItemId: targetItemId,
      position: position
    });
  }

  function openDragQtyPopover(cfg) {
    closeDragQtyPopover();
    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }
    var def = S.ITEMS[cfg.itemId];
    if (!def || cfg.maxMovable <= 1) {
      return;
    }
    var stateCfg = {
      source: cfg.source,
      itemId: cfg.itemId,
      direction: cfg.direction,
      targetItemId: cfg.targetItemId,
      position: cfg.position,
      maxMovable: cfg.maxMovable,
      weight: S.toInt(cfg.weight, def.weight),
      qty: S.clampInt(cfg.qty, 1, cfg.maxMovable, 1)
    };
    S.uiState.dragQtyPopover = stateCfg;

    var pop = document.createElement('div');
    pop.id = 'inv-qty-popover';
    pop.className = 'inv-qty-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Quantità da spostare');
    var itemIcon = def.icon ? def.icon + ' ' : '';
    var wIcon = U.icon('stats', 'weight');
    pop.innerHTML = (
      '<div class="inv-pop-head">' +
        '<strong class="inv-pop-title">' + U.escapeHtml(itemIcon + def.name) + '</strong>' +
        '<span class="weight-text">' + wIcon + ' <span data-pop-weight="1">' + S.formatNumber(stateCfg.qty * stateCfg.weight) + '</span> pt.</span>' +
      '</div>' +
      '<div class="inv-pop-slider-row">' +
        '<input type="range" class="inv-pop-range" min="1" max="' + stateCfg.maxMovable + '" step="any" value="' + stateCfg.qty + '" data-pop-range="1" aria-label="Seleziona quantità">' +
        '<strong class="mono inv-pop-qty" data-pop-qty="1">×' + S.formatNumber(stateCfg.qty) + '</strong>' +
      '</div>' +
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
          weightEl.textContent = S.formatNumber(curQty * stateCfg.weight);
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

  function handleInventoryDragStart(e) {
    if (S.state.mission.active) {
      return false;
    }
    var card = e.target.closest('.inv-item-card[data-inv-item][data-inv-source]');
    if (!card) {
      return false;
    }
    if (e.target.closest('button, input, textarea, select, a')) {
      e.preventDefault();
      return true;
    }
    var source = card.getAttribute('data-inv-source');
    var itemId = card.getAttribute('data-inv-item');
    if (!source || !itemId) {
      return false;
    }

    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }
    closeDragQtyPopover();
    S.uiState.draggingInventoryItem = { source: source, itemId: itemId };
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', source + '|' + itemId);
    }
    card.classList.add('dragging');

    var scope = card.closest('#modal-body') || card.closest('#tab-content') || document;
    var zones = scope.querySelectorAll('[data-inv-zone]');
    var dir = source === 'backpack' ? 'toCargo' : 'toBackpack';
    var canCross = typeof S.canTransferItemDrag === 'function' ? S.canTransferItemDrag(itemId, dir) : false;
    var i, zName;
    for (i = 0; i < zones.length; i += 1) {
      zName = zones[i].getAttribute('data-inv-zone');
      if (zName === source || canCross) {
        zones[i].classList.add('inv-zone-allowed');
      } else {
        zones[i].classList.add('inv-zone-full');
      }
    }
    return true;
  }

  function handleInventoryDragOver(e) {
    var drag = S.uiState.draggingInventoryItem;
    if (!drag || S.state.mission.active) {
      return false;
    }
    var zoneEl = e.target.closest('[data-inv-zone]');
    if (!zoneEl) {
      clearInventoryDropIndicators();
      return false;
    }
    var targetZone = zoneEl.getAttribute('data-inv-zone');
    var isSameZone = targetZone === drag.source;
    var dir = drag.source === 'backpack' ? 'toCargo' : 'toBackpack';
    var canDrop = isSameZone || (typeof S.canTransferItemDrag === 'function' && S.canTransferItemDrag(drag.itemId, dir));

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

    var overCard = e.target.closest('.inv-item-card[data-inv-item]');
    if (overCard && zoneEl.contains(overCard)) {
      var overId = overCard.getAttribute('data-inv-item');
      if (!(isSameZone && overId === drag.itemId)) {
        var rect = overCard.getBoundingClientRect();
        var pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
        overCard.classList.add(pos === 'before' ? 'inv-drop-before' : 'inv-drop-after');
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
    if (!drag || S.state.mission.active) {
      return false;
    }
    var zoneEl = e.target.closest('[data-inv-zone]');
    var targetZone = zoneEl ? zoneEl.getAttribute('data-inv-zone') : null;
    var overCard = zoneEl ? e.target.closest('.inv-item-card[data-inv-item]') : null;
    var targetItemId = null;
    var position = 'after';
    if (overCard && zoneEl && zoneEl.contains(overCard)) {
      targetItemId = overCard.getAttribute('data-inv-item');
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
      S.reorderInventoryItem(drag.source, drag.itemId, targetItemId, position);
      return true;
    }

    var dir = drag.source === 'backpack' ? 'toCargo' : 'toBackpack';
    var prefs = S.state.preferences || {};
    var mode = drag.source === 'backpack' ? (prefs.backpackDragMode || 'all') : (prefs.cargoDragMode || 'slider');

    if (mode === 'single') {
      var resSingle = S.transferItem(drag.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position
      });
      if (!resSingle.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }

    if (mode === 'all') {
      var resAll = S.transferItem(drag.itemId, dir, 'all', {
        targetItemId: targetItemId,
        position: position
      });
      if (!resAll.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }

    var lim = getTransferPickerLimits(drag.source, drag.itemId);
    if (lim.maxMovable <= 0) {
      if (typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }
    if (lim.maxMovable === 1) {
      var resOne = S.transferItem(drag.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position
      });
      if (!resOne.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      return true;
    }

    openDragQtyPopover({
      source: drag.source,
      itemId: drag.itemId,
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

    if (e.target.closest('#btn-upgrade-cargo')) {
      var upgRes = S.upgradeCargo();
      U.showToast(upgRes.message, upgRes.ok ? 'ok' : 'err');
      return true;
    }

    return false;
  }

  U.renderStorageEquipSection = renderStorageEquipSection;
  U.renderInventoryList = renderInventoryList;
  U.renderBackpackCargoSection = renderBackpackCargoSection;
  U.renderShipTab = renderShipTab;
  U.refreshInventoryViews = refreshInventoryViews;
  U.getTransferPickerLimits = getTransferPickerLimits;
  U.handleInventoryAreaClick = handleInventoryAreaClick;
  U.handleInventoryAreaInput = handleInventoryAreaInput;
  U.handleInventoryAreaChange = handleInventoryAreaChange;
  U.closeDragQtyPopover = closeDragQtyPopover;
  U.handleInventoryDragStart = handleInventoryDragStart;
  U.handleInventoryDragOver = handleInventoryDragOver;
  U.handleInventoryDragLeave = handleInventoryDragLeave;
  U.handleInventoryDrop = handleInventoryDrop;
  U.handleInventoryDragEnd = handleInventoryDragEnd;
  U.handleShipClick = handleShipClick;
})();
