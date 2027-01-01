// js/ui/ui-warehouse.js — UI Magazzino Planetario (3 colonne) e helper liste zone
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var warehouseSession = {
    planetId: 'earth',
    unlocked: false,
    showAmmo: false,
    showComponents: false,
    showWeights: false
  };

  function resetWarehouseModalSession() {
    if (typeof U.abortActivePointerDrag === 'function') {
      U.abortActivePointerDrag();
    }
    if (typeof U.closeDragQtyPopover === 'function') {
      U.closeDragQtyPopover();
    }
    warehouseSession.unlocked = false;
  }

  function renderWarehouseModalTitleHtml(pid) {
    if (warehouseSession.unlocked) {
      var rem = typeof S.getWarehouseServiceRemainingSec === 'function' ? S.getWarehouseServiceRemainingSec(pid) : 0;
      return (
        '<span>' + U.icon('modules', 'warehouse') + ' Magazzino</span>' +
        '<span class="wh-modal-timer mono" data-wh-timer="' + U.escapeHtml(pid) + '">' + U.icon('stats', 'turns') + ' ' + S.formatDuration(rem) + '</span>'
      );
    }
    return '<span>' + U.icon('modules', 'warehouse') + ' Magazzino</span>';
  }

  function renderLocZoneControls(zoneKey, activeMode, showModes, showLock, showDiscard) {
    var modeHtml = '';
    if (showModes !== false) {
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
      modeHtml = '<div class="inv-mode-switch" role="radiogroup" aria-label="Modalità trascinamento">' + modeBtns + '</div>';
    }
    var lockHtml = '';
    if (showLock !== false) {
      var isLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(zoneKey);
      lockHtml = '<button type="button" class="inv-icon-toggle inv-lock-toggle' + (isLocked ? ' active' : '') + '" data-toggle-lock-reorder="' + zoneKey + '" aria-pressed="' + (isLocked ? 'true' : 'false') + '" aria-label="Blocca o sblocca riordino oggetti" title="' + (isLocked ? 'Riordino bloccato' : 'Blocca riordino oggetti') + '">🔒</button>';
    }
    var discardHtml = '';
    if (showDiscard !== false) {
      var isDiscard = typeof U.isZoneDiscardMode === 'function' && U.isZoneDiscardMode(zoneKey);
      discardHtml = '<button type="button" class="inv-icon-toggle inv-discard-toggle' + (isDiscard ? ' active' : '') + '" data-toggle-discard-mode="' + zoneKey + '" aria-pressed="' + (isDiscard ? 'true' : 'false') + '" aria-label="Attiva o disattiva modalità scarto" title="' + (isDiscard ? 'Modalità scarto attiva' : 'Modalità scarto') + '">🚮</button>';
    }
    return (
      '<div class="inv-panel-controls">' +
        '<button type="button" class="inv-icon-toggle inv-ammo-toggle' + (warehouseSession.showAmmo ? ' active' : '') + '" data-wh-toggle-ammo="1" title="Mostra/nascondi munizioni">' + U.ammoIconHtml() + '</button>' +
        '<button type="button" class="inv-icon-toggle inv-components-toggle' + (warehouseSession.showComponents ? ' active' : '') + '" data-wh-toggle-components="1" title="Mostra/nascondi componenti">🔗</button>' +
        '<button type="button" class="inv-icon-toggle inv-weight-toggle' + (warehouseSession.showWeights ? ' active' : '') + '" data-wh-toggle-weights="1" title="Mostra/nascondi peso">' + U.weightIconHtml() + '</button>' +
        lockHtml +
        discardHtml +
        modeHtml +
      '</div>'
    );
  }

  function renderLocZoneItemsHtml(zoneKey, container, showWeights, showAmmoFlag, dragAttrName, opts) {
    var readOnly = Boolean(opts && opts.readOnly);
    var reorderOnly = Boolean(opts && opts.reorderOnly);
    var isWhZone = dragAttrName === 'data-wh-zone';
    var showCompFlag = Boolean(opts && opts.showComponents);
    var itemsMap = (container && container.items) || {};
    var keys = Object.keys(itemsMap);
    var html = '';
    if (showAmmoFlag && isWhZone) {
      var ammoQty = Math.max(0, S.toInt(container && container.ammo, 0));
      if (ammoQty > 0) {
        var ammoW = S.fromWeightTenths(ammoQty * S.toWeightTenths(S.AMMO_WEIGHT));
        var ammoCanDrag = !readOnly && !reorderOnly;
        html += (
          '<div class="inv-ammo-subsection">' +
            '<div class="inv-item-card inv-ammo-card has-qty-corner' + (ammoCanDrag ? ' inv-item-draggable' : '') + '"' +
              (ammoCanDrag ? (' data-loc-source="' + zoneKey + '" data-loc-kind="ammo" data-loc-item="ammo"') : '') +
              ' data-hover-entity="ammo" data-hover-id="ammo" data-hover-qty="' + ammoQty + '"' + (zoneKey !== 'backpack' ? ' data-hover-cargo="1"' : '') + '>' +
              '<div class="inv-item-row"><div class="inv-item-info"><span class="inv-item-title-line">' +
                '<strong class="inv-item-name">' + U.ammoIconHtml(null, 'row-item-icon') + ' Munizioni</strong>' +
                (showWeights ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(ammoW) + ' pt.</span>' : '') +
              '</span></div></div>' +
              '<span class="qty-corner-badge">' + S.formatNumber(ammoQty) + '×</span>' +
            '</div>' +
          '</div>'
        );
      } else {
        html += '<div class="inv-ammo-subsection"><p class="inv-ammo-empty">Nessuna munizione.</p></div>';
      }
    }

    var isDiscard = !readOnly && typeof U.isZoneDiscardMode === 'function' && U.isZoneDiscardMode(zoneKey);
    var compRows = '';
    var rows = '';
    var i, id, qty, def, lineW, iconHtml, itemCanDrag, itemDragAttrs, actionHtml, rowHtml;
    var zoneLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(zoneKey);
    itemCanDrag = !readOnly && !(reorderOnly && zoneLocked);
    for (i = 0; i < keys.length; i += 1) {
      id = keys[i];
      qty = S.toInt(itemsMap[id], 0);
      def = S.ITEMS[id];
      if (!def || qty <= 0) {
        continue;
      }
      lineW = S.fromWeightTenths(S.toWeightTenths(def.weight) * qty);
      iconHtml = U.itemIconHtml(def, 'row-item-icon');
      itemDragAttrs = (itemCanDrag && !def.lockedInBackpack)
        ? (' data-loc-source="' + zoneKey + '" data-loc-kind="item" data-loc-item="' + U.escapeHtml(id) + '"' + (reorderOnly ? ' data-loc-reorder-only="1"' : ''))
        : '';
      actionHtml = (isDiscard && !def.lockedInBackpack)
        ? '<div class="inv-item-actions"><button type="button" class="btn btn-sm btn-danger" data-wh-discard-item="' + zoneKey + '|' + U.escapeHtml(id) + '">Scarta</button></div>'
        : '';
      rowHtml = (
        '<div class="inv-item-card has-qty-corner' + ((itemCanDrag && !def.lockedInBackpack) ? ' inv-item-draggable' : '') + '"' + itemDragAttrs + ' data-hover-entity="item" data-hover-id="' + U.escapeHtml(id) + '" data-hover-qty="' + qty + '">' +
          '<div class="inv-item-row"><div class="inv-item-info"><span class="inv-item-title-line">' +
            '<strong class="inv-item-name">' + (iconHtml ? iconHtml + ' ' : '') + U.escapeHtml(def.name) + '</strong>' +
            (showWeights ? '<span class="inv-item-w-sep">·</span><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(lineW) + ' pt.</span>' : '') +
          '</span></div>' + actionHtml + '</div>' +
          '<span class="qty-corner-badge">' + S.formatNumber(qty) + '×</span>' +
        '</div>'
      );
      if (isWhZone && def.category === 'component') {
        compRows += rowHtml;
      } else {
        rows += rowHtml;
      }
    }

    if (isWhZone && showCompFlag) {
      html += '<div class="inv-components-subsection">' +
        (compRows ? ('<div class="inv-item-list">' + compRows + '</div>') : '<p class="inv-ammo-empty">Nessun componente.</p>') +
      '</div>';
    }

    if (!rows) {
      return html + '<p class="section-subtitle" style="margin-top:8px;">Vuoto.</p>';
    }
    return html + '<div class="inv-item-list">' + rows + '</div>';
  }

  function renderWarehouseCapGridHtml(zoneKey, ammoQty, ammoW, usedW, maxW) {
    var wIcon = U.weightIconHtml();
    var capLabel = S.formatWeight(usedW) + ' / ' + S.formatWeight(maxW) + ' pt.';
    return (
      '<div class="inv-cap-grid">' +
        '<div class="inv-cap-box">' +
          '<span class="inv-cap-label">Munizioni</span>' +
          '<span class="inv-cap-val"><strong class="mono val-ammo">' + S.formatNumber(ammoQty) + '</strong> <span class="weight-text">' + wIcon + ' ' + S.formatWeight(ammoW) + ' pt.</span></span>' +
        '</div>' +
        '<div class="inv-cap-box inv-cap-box-hover" data-hover-entity="inv_weight" data-hover-id="' + zoneKey + '">' +
          '<span class="inv-cap-label">Peso</span>' +
          '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' ' + capLabel + '</span></span>' +
        '</div>' +
      '</div>'
    );
  }

  function renderWarehouseModalBody() {
    var pid = warehouseSession.planetId || 'earth';
    var wh = S.ensureWarehouse(pid);
    var whUsed = S.getWarehouseItemsWeight(pid);
    var whMax = S.getWarehouseMaxWeight(pid);
    var whAmmo = Math.max(0, S.toInt(wh.ammo, 0));
    var whAmmoW = S.getWarehouseAmmoWeight(pid);
    var overflow = S.isWarehouseOverflow(pid);
    var pp = Math.max(0, S.toInt(S.state.player && S.state.player.passepartout, 0));
    var wIcon = U.weightIconHtml();

    var locDesc = typeof U.getLocationDescription === 'function' ? U.getLocationDescription(pid, 'magazzino') : '';
    var overflowHtml = overflow
      ? '<p class="feedback-line feedback-err" style="margin:0 0 12px;">Magazzino in overflow (' + S.formatWeight(whUsed) + ' / ' + S.formatWeight(whMax) + ' pt.): puoi solo ritirare oggetti finché il peso non rientra nel limite (le munizioni e i componenti restano illimitati).</p>'
      : '';

    if (!warehouseSession.unlocked) {
      return (
        (locDesc ? '<p class="section-subtitle" style="margin:0 0 12px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
        overflowHtml +
        '<div class="wh-summary-grid">' +
          '<div class="inv-cap-box inv-cap-box-hover" data-hover-entity="inv_weight" data-hover-id="warehouse">' +
            '<span class="inv-cap-label">Capienza Oggetti</span>' +
            '<span class="inv-cap-val"><span class="weight-text">' + wIcon + ' ' + S.formatWeight(whUsed) + ' / ' + S.formatWeight(whMax) + ' pt.</span></span>' +
          '</div>' +
          '<div class="inv-cap-box">' +
            '<span class="inv-cap-label">Munizioni (∞)</span>' +
            '<span class="inv-cap-val"><strong class="mono val-ammo">' + S.formatNumber(whAmmo) + '</strong> <span class="weight-text">' + wIcon + ' ' + S.formatWeight(whAmmoW) + ' pt.</span></span>' +
          '</div>' +
          '<div class="inv-cap-box">' +
            '<span class="inv-cap-label">Punti Passepartout</span>' +
            '<span class="inv-cap-val"><strong class="mono">' + U.icon('stats', 'passepartout') + ' ' + S.formatNumber(pp) + '</strong></span>' +
          '</div>' +
        '</div>' +
        '<div class="wh-unlock-row">' +
          '<button type="button" class="btn btn-primary" id="btn-unlock-warehouse"' + (pp < 1 ? ' disabled' : '') + '>Accedi al Servizio (1 ' + U.icon('stats', 'passepartout') + ' · 30 min)</button>' +
        '</div>' +
        '<p class="section-subtitle wh-preview-note">Anteprima contenuto (Magazzino in sola lettura · Zaino sempre riordinabile):</p>' +
        '<div class="warehouse-preview-grid-2">' +
          '<div class="panel" data-wh-zone="warehouse" data-wh-locked="1">' +
            '<div class="panel-title"><span>' + U.icon('modules', 'warehouse') + ' Magazzino</span>' + renderLocZoneControls('warehouse', 'all', false, false, false) + '</div>' +
            renderLocZoneItemsHtml('warehouse', wh, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', { readOnly: true, showComponents: warehouseSession.showComponents }) +
          '</div>' +
          '<div class="panel inv-drop-zone" data-wh-zone="backpack" data-wh-reorder-only="1">' +
            '<div class="panel-title"><span>' + U.icon('modules', 'backpack') + ' Zaino</span>' + renderLocZoneControls('backpack', 'all', false, true, true) + '</div>' +
            renderLocZoneItemsHtml('backpack', S.state.backpack, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', { reorderOnly: true, showComponents: warehouseSession.showComponents }) +
          '</div>' +
        '</div>'
      );
    }

    var prefs = S.state.preferences || {};
    var bpAmmo = Math.max(0, S.toInt(S.state.backpack.ammo, 0));
    var bpAmmoW = S.getBackpackAmmoWeight();
    var bpUsed = S.getBackpackTotalWeight();
    var cgAmmo = Math.max(0, S.toInt(S.state.cargo.ammo, 0));
    var cgAmmoW = S.getCargoAmmoWeight();
    var cgUsed = S.getCargoItemsWeight();
    var cgMax = S.getCargoMaxWeight();

    return (
      overflowHtml +
      '<div class="warehouse-grid-3">' +
        '<div class="panel inv-drop-zone" data-wh-zone="warehouse">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'warehouse') + ' Magazzino</span>' + renderLocZoneControls('warehouse', prefs.warehouseDragMode || 'all', true, true) + '</div>' +
          renderWarehouseCapGridHtml('warehouse', whAmmo, whAmmoW, whUsed, whMax) +
          renderLocZoneItemsHtml('warehouse', wh, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', { showComponents: warehouseSession.showComponents }) +
        '</div>' +
        '<div class="panel inv-drop-zone" data-wh-zone="backpack">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'backpack') + ' Zaino</span>' + renderLocZoneControls('backpack', prefs.backpackDragMode || 'all', true, true) + '</div>' +
          renderWarehouseCapGridHtml('backpack', bpAmmo, bpAmmoW, bpUsed, S.state.backpack.maxWeight) +
          renderLocZoneItemsHtml('backpack', S.state.backpack, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', { showComponents: warehouseSession.showComponents }) +
        '</div>' +
        '<div class="panel inv-drop-zone" data-wh-zone="cargo">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'cargo') + ' Stiva</span>' + renderLocZoneControls('cargo', prefs.cargoDragMode || 'slider', true, true) + '</div>' +
          renderWarehouseCapGridHtml('cargo', cgAmmo, cgAmmoW, cgUsed, cgMax) +
          renderLocZoneItemsHtml('cargo', S.state.cargo, warehouseSession.showWeights, warehouseSession.showAmmo, 'data-wh-zone', { showComponents: warehouseSession.showComponents }) +
        '</div>' +
      '</div>'
    );
  }

  function openWarehouseModal(planetId) {
    warehouseSession.planetId = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    warehouseSession.unlocked = typeof S.isWarehouseServiceActive === 'function' && S.isWarehouseServiceActive(warehouseSession.planetId);
    warehouseSession.showAmmo = Boolean(S.state.preferences && S.state.preferences.showAmmoSection);
    warehouseSession.showComponents = Boolean(S.state.preferences && S.state.preferences.showComponentsSection);
    warehouseSession.showWeights = Boolean(S.state.preferences && S.state.preferences.showItemWeights);
    U.openModal('', renderWarehouseModalBody(), {
      kind: 'location_warehouse',
      size: 'full',
      titleHtml: renderWarehouseModalTitleHtml(warehouseSession.planetId)
    });
  }

  function refreshWarehouseModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_warehouse') {
      return;
    }
    var titleEl = document.getElementById('modal-title');
    if (titleEl) {
      titleEl.innerHTML = renderWarehouseModalTitleHtml(warehouseSession.planetId || 'earth');
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      if (typeof U.replaceHtmlPreservingScroll === 'function') {
        U.replaceHtmlPreservingScroll(bodyEl, renderWarehouseModalBody());
      } else {
        bodyEl.innerHTML = renderWarehouseModalBody();
      }
    }
  }

  function executeWarehouseTransfer(source, kind, itemId, targetZone, clientX, clientY, zoneEl) {
    var pid = warehouseSession.planetId || 'earth';
    if (!targetZone || targetZone === source) {
      return;
    }
    var prefs = S.state.preferences || {};
    var mode = source === 'warehouse' ? (prefs.warehouseDragMode || 'all') : (source === 'cargo' ? (prefs.cargoDragMode || 'slider') : (prefs.backpackDragMode || 'all'));

    if (kind === 'ammo') {
      if (!S.canTransferZoneAmmo(source, targetZone, pid)) {
        if (typeof U.triggerSoftDeny === 'function') { U.triggerSoftDeny(zoneEl); }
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
    var maxMovable;
    if ((targetZone === 'cargo' || targetZone === 'warehouse') && typeof S.isComponentItem === 'function' && S.isComponentItem(itemId)) {
      maxMovable = avail;
    } else {
      var dstFreeT = targetZone === 'warehouse'
        ? S.toWeightTenths(S.getWarehouseFreeWeight(pid))
        : (targetZone === 'cargo' ? S.toWeightTenths(S.getCargoFreeWeight()) : S.toWeightTenths(S.getBackpackFreeWeight()));
      maxMovable = defT === 0 ? avail : Math.min(avail, Math.floor(dstFreeT / defT));
    }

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

  function handleWarehousePointerDown(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_warehouse') {
      return false;
    }
    if (typeof U.startPointerDrag !== 'function') {
      return false;
    }
    var card = e.target.closest('.inv-item-card[data-loc-source][data-loc-item]');
    if (!card) {
      return false;
    }
    if (e.target.closest('button, input, textarea, select, a, label')) {
      return false;
    }
    var source = card.getAttribute('data-loc-source');
    var kind = card.getAttribute('data-loc-kind') || 'item';
    var itemId = card.getAttribute('data-loc-item');
    var isReorderOnly = card.getAttribute('data-loc-reorder-only') === '1';
    var sourceLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(source);
    if (isReorderOnly && sourceLocked) {
      return false;
    }

    function clearZones() {
      var els = document.querySelectorAll('#modal-body [data-wh-zone]');
      var i;
      for (i = 0; i < els.length; i += 1) {
        els[i].classList.remove('inv-zone-over');
      }
      var cards = document.querySelectorAll('#modal-body .inv-item-card[data-loc-item]');
      for (i = 0; i < cards.length; i += 1) {
        cards[i].classList.remove('inv-drop-before', 'inv-drop-after');
      }
    }

    return U.startPointerDrag(e, {
      getGhostHtml: function () {
        var titleNode = card.querySelector('.inv-item-name');
        return titleNode ? titleNode.innerHTML : U.escapeHtml(itemId);
      },
      onStart: function () {
        S.uiState.draggingInventoryItem = { source: source, kind: kind, itemId: itemId };
        card.classList.add('dragging');
      },
      onMove: function (ev, hit) {
        clearZones();
        if (!hit || !hit.closest) { return; }
        var zEl = hit.closest('[data-wh-zone]');
        if (!zEl) { return; }
        var tz = zEl.getAttribute('data-wh-zone');
        if (isReorderOnly && tz !== source) {
          return;
        }
        if (tz === source && kind === 'item') {
          if (!sourceLocked) {
            zEl.classList.add('inv-zone-over');
            var overCard = hit.closest('.inv-item-card[data-loc-item]:not([data-loc-kind="ammo"])');
            if (overCard && zEl.contains(overCard) && overCard.getAttribute('data-loc-item') !== itemId) {
              var rect = overCard.getBoundingClientRect();
              var pos = ev.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
              overCard.classList.add(pos === 'before' ? 'inv-drop-before' : 'inv-drop-after');
            }
          }
        } else if (!isReorderOnly && tz !== source) {
          zEl.classList.add('inv-zone-over');
        }
      },
      onDrop: function (ev, hit) {
        if (!hit || !hit.closest) { return; }
        var zEl = hit.closest('[data-wh-zone]');
        if (!zEl) { return; }
        var tz = zEl.getAttribute('data-wh-zone');
        if (tz === source && kind === 'item') {
          if (!sourceLocked) {
            var overCard = hit.closest('.inv-item-card[data-loc-item]:not([data-loc-kind="ammo"])');
            var targetId = null;
            var pos = 'after';
            if (overCard && zEl.contains(overCard)) {
              targetId = overCard.getAttribute('data-loc-item');
              var rect = overCard.getBoundingClientRect();
              pos = ev.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
            }
            if (typeof S.reorderZoneItem === 'function') {
              S.reorderZoneItem(source, itemId, targetId, pos, warehouseSession.planetId || 'earth');
            }
          }
        } else if (!isReorderOnly && tz && tz !== source) {
          executeWarehouseTransfer(source, kind, itemId, tz, ev.clientX, ev.clientY, zEl);
        }
      },
      onCleanup: function (didStart) {
        if (didStart) {
          card.classList.remove('dragging');
          clearZones();
          S.uiState.draggingInventoryItem = null;
        }
      }
    });
  }

  function handleWarehouseModalClick(e) {
    if (e.target.closest('#btn-unlock-warehouse')) {
      var actRes = typeof S.activateWarehouseService === 'function'
        ? S.activateWarehouseService(warehouseSession.planetId || 'earth')
        : { ok: false, message: 'Servizio non disponibile.' };
      if (!actRes.ok) {
        U.showToast(actRes.message || 'Impossibile accedere al servizio.', 'err');
        return true;
      }
      warehouseSession.unlocked = true;
      refreshWarehouseModal();
      return true;
    }
    if (e.target.closest('[data-wh-toggle-ammo]')) {
      warehouseSession.showAmmo = !warehouseSession.showAmmo;
      refreshWarehouseModal();
      return true;
    }
    if (e.target.closest('[data-wh-toggle-components]')) {
      warehouseSession.showComponents = !warehouseSession.showComponents;
      refreshWarehouseModal();
      return true;
    }
    if (e.target.closest('[data-wh-toggle-weights]')) {
      warehouseSession.showWeights = !warehouseSession.showWeights;
      refreshWarehouseModal();
      return true;
    }
    var whDiscardBtn = e.target.closest('[data-wh-discard-item]');
    if (whDiscardBtn) {
      var wdParts = whDiscardBtn.getAttribute('data-wh-discard-item').split('|');
      var wdRes = typeof S.discardItem === 'function'
        ? S.discardItem(wdParts[0], wdParts[1], 1, warehouseSession.planetId || 'earth')
        : { ok: false, message: 'Azione non disponibile.' };
      if (!wdRes.ok && wdRes.message) {
        U.showToast(wdRes.message, 'err');
      }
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
    return false;
  }

  U.renderLocZoneItemsHtml = renderLocZoneItemsHtml;
  U.openWarehouseModal = openWarehouseModal;
  U.refreshWarehouseModal = refreshWarehouseModal;
  U.isWarehouseModalUnlocked = function () { return Boolean(warehouseSession.unlocked); };
  U.executeWarehouseTransfer = executeWarehouseTransfer;
  U.resetWarehouseModalSession = resetWarehouseModalSession;
  U.handleWarehousePointerDown = handleWarehousePointerDown;
  U.handleWarehouseModalClick = handleWarehouseModalClick;
})();
