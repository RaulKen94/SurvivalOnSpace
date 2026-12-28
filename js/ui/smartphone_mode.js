// js/smartphone_mode.js — Modalità Smartphone centralizzata (Tap-to-Tooltip e Tap-to-Move su dispositivi senza mouse)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var SMARTPHONE_QUERY = '(hover: none) and (pointer: coarse)';
  var mql = (typeof window !== 'undefined' && typeof window.matchMedia === 'function')
    ? window.matchMedia(SMARTPHONE_QUERY)
    : null;
  var smartphoneActive = Boolean(mql && mql.matches);
  var initialized = false;

  var selectedInv = null;
  var selectedLootEntryId = null;
  var tooltipTargetEl = null;

  function isSmartphoneMode() {
    return smartphoneActive;
  }

  function syncBodyClass() {
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('smartphone-mode', smartphoneActive);
    }
  }

  function closeHudTooltips() {
    if (typeof document === 'undefined') {
      return;
    }
    var openMeters = document.querySelectorAll('.stat-meter-has-tooltip.hud-tip-open');
    var i;
    for (i = 0; i < openMeters.length; i += 1) {
      openMeters[i].classList.remove('hud-tip-open');
    }
  }

  function hideTapTooltip() {
    tooltipTargetEl = null;
    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }
  }

  function isTooltipActiveFor(el) {
    if (!el || tooltipTargetEl !== el) {
      return false;
    }
    var tip = typeof document !== 'undefined' ? document.getElementById('entity-tooltip') : null;
    return Boolean(tip && !tip.classList.contains('hidden'));
  }

  function showTapTooltip(el) {
    if (!el || typeof U.showEntityTooltip !== 'function') {
      hideTapTooltip();
      return;
    }
    tooltipTargetEl = el;
    U.showEntityTooltip(el);
  }

  function clearInvSelection() {
    selectedInv = null;
    if (typeof document === 'undefined') {
      return;
    }
    var cards = document.querySelectorAll('.inv-item-card.tap-move-selected');
    var i;
    for (i = 0; i < cards.length; i += 1) {
      cards[i].classList.remove('tap-move-selected');
    }
    var zones = document.querySelectorAll('[data-inv-zone]');
    for (i = 0; i < zones.length; i += 1) {
      zones[i].classList.remove('inv-zone-allowed', 'inv-zone-full');
    }
  }

  function clearLootSelection() {
    selectedLootEntryId = null;
    if (typeof document === 'undefined') {
      return;
    }
    var rows = document.querySelectorAll('[data-loot-entry].tap-move-selected');
    var i;
    for (i = 0; i < rows.length; i += 1) {
      rows[i].classList.remove('tap-move-selected');
    }
    var cols = document.querySelectorAll('#modal-body [data-loot-col], #modal-body [data-loot-use-zone]');
    for (i = 0; i < cols.length; i += 1) {
      cols[i].classList.remove('drop-allowed', 'drop-over');
    }
  }

  function clearAllSelection() {
    clearInvSelection();
    clearLootSelection();
    hideTapTooltip();
    closeHudTooltips();
  }

  function isInvCardSelectable(card) {
    if (!card) {
      return false;
    }
    var source = card.getAttribute('data-inv-source');
    var normKind = card.getAttribute('data-inv-kind') === 'ammo' ? 'ammo' : 'item';
    var itemId = card.getAttribute('data-inv-item');
    if (!source || !itemId) {
      return false;
    }
    if (S.state && S.state.mission && S.state.mission.active && (source !== 'backpack' || normKind !== 'item')) {
      return false;
    }
    if (S.state && S.state.mission && S.state.mission.active && typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked('backpack')) {
      return false;
    }
    return true;
  }

  function selectInvCard(card) {
    clearAllSelection();
    var source = card.getAttribute('data-inv-source');
    var kind = card.getAttribute('data-inv-kind') === 'ammo' ? 'ammo' : 'item';
    var itemId = card.getAttribute('data-inv-item');
    selectedInv = { source: source, kind: kind, itemId: itemId };
    card.classList.add('tap-move-selected');

    var scope = card.closest('#modal-body') || card.closest('#tab-content') || document;
    var zones = scope.querySelectorAll('[data-inv-zone]');
    var dir = source === 'backpack' ? 'toCargo' : 'toBackpack';
    var sameZoneLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(source);
    var canCross = kind === 'ammo'
      ? (typeof S.canTransferAmmoDrag === 'function' && S.canTransferAmmoDrag(dir))
      : (typeof S.canTransferItemDrag === 'function' && S.canTransferItemDrag(itemId, dir));
    var i, zName;
    for (i = 0; i < zones.length; i += 1) {
      zName = zones[i].getAttribute('data-inv-zone');
      if (zName === source) {
        if (kind === 'item' && !sameZoneLocked) {
          zones[i].classList.add('inv-zone-allowed');
        }
      } else if (canCross) {
        zones[i].classList.add('inv-zone-allowed');
      } else {
        zones[i].classList.add('inv-zone-full');
      }
    }
    showTapTooltip(card);
  }

  function selectLootRow(row) {
    clearAllSelection();
    var entryId = row.getAttribute('data-loot-entry');
    if (!entryId || !S.state || !S.state.pendingLoot) {
      return;
    }
    selectedLootEntryId = entryId;
    row.classList.add('tap-move-selected');

    var cols = document.querySelectorAll('#modal-body [data-loot-col]');
    var i, colNum;
    for (i = 0; i < cols.length; i += 1) {
      colNum = S.toInt(cols[i].getAttribute('data-loot-col'), 0);
      if (typeof S.canMoveLootEntry === 'function' && S.canMoveLootEntry(entryId, colNum)) {
        cols[i].classList.add('drop-allowed');
      }
    }
    var useZoneEl = document.querySelector('#modal-body [data-loot-use-zone]');
    if (useZoneEl && typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(entryId)) {
      useZoneEl.classList.add('drop-allowed');
    }
    showTapTooltip(row);
  }

  function executeInventoryMove(sel, targetZoneEl, targetZone, targetItemId, position, clickX, clickY) {
    if (!sel || !targetZone) {
      return;
    }
    if (S.uiState) {
      S.uiState.transferPicker = null;
    }

    if (targetZone === sel.source) {
      if (sel.kind === 'item' && targetItemId && targetItemId !== sel.itemId) {
        var itemsMap = sel.source === 'backpack' ? S.state.backpack.items : S.state.cargo.items;
        var keys = itemsMap ? Object.keys(itemsMap) : [];
        var srcIdx = keys.indexOf(sel.itemId);
        var dstIdx = keys.indexOf(targetItemId);
        var smartPos = (srcIdx !== -1 && dstIdx !== -1 && srcIdx < dstIdx) ? 'after' : 'before';
        S.reorderInventoryItem(sel.source, sel.itemId, targetItemId, smartPos);
      }
      return;
    }

    if (S.state && S.state.mission && S.state.mission.active) {
      return;
    }

    var dir = sel.source === 'backpack' ? 'toCargo' : 'toBackpack';
    var prefs = S.state.preferences || {};
    var mode = sel.source === 'backpack' ? (prefs.backpackDragMode || 'all') : (prefs.cargoDragMode || 'slider');

    if (sel.kind === 'ammo') {
      if (mode === 'single') {
        var resAmmoOne = S.transferAmmo(dir, 1);
        if (!resAmmoOne.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(targetZoneEl);
        }
        return;
      }
      if (mode === 'all') {
        var resAmmoAll = S.transferAmmo(dir, 'max');
        if (!resAmmoAll.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(targetZoneEl);
        }
        return;
      }
      var ammoLim = typeof U.getAmmoTransferLimits === 'function' ? U.getAmmoTransferLimits(sel.source) : { maxMovable: 0, weight: S.AMMO_WEIGHT };
      if (ammoLim.maxMovable <= 0) {
        if (typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(targetZoneEl);
        }
        return;
      }
      if (ammoLim.maxMovable === 1) {
        var resAmmoSingle = S.transferAmmo(dir, 1);
        if (!resAmmoSingle.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(targetZoneEl);
        }
        return;
      }
      if (typeof U.openDragQtyPopover === 'function') {
        U.openDragQtyPopover({
          kind: 'ammo',
          source: sel.source,
          itemId: 'ammo',
          direction: dir,
          maxMovable: ammoLim.maxMovable,
          weight: ammoLim.weight,
          qty: 1,
          x: clickX,
          y: clickY
        });
      }
      return;
    }

    if (mode === 'single') {
      var resSingle = S.transferItem(sel.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position
      });
      if (!resSingle.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(targetZoneEl);
      }
      return;
    }

    if (mode === 'all') {
      var resAll = S.transferItem(sel.itemId, dir, 'all', {
        targetItemId: targetItemId,
        position: position
      });
      if (!resAll.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(targetZoneEl);
      }
      return;
    }

    var lim = typeof U.getTransferPickerLimits === 'function' ? U.getTransferPickerLimits(sel.source, sel.itemId) : { maxMovable: 0, weight: 0 };
    if (lim.maxMovable <= 0) {
      if (typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(targetZoneEl);
      }
      return;
    }
    if (lim.maxMovable === 1) {
      var resOne = S.transferItem(sel.itemId, dir, 1, {
        targetItemId: targetItemId,
        position: position
      });
      if (!resOne.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(targetZoneEl);
      }
      return;
    }

    if (typeof U.openDragQtyPopover === 'function') {
      U.openDragQtyPopover({
        kind: 'item',
        source: sel.source,
        itemId: sel.itemId,
        direction: dir,
        targetItemId: targetItemId,
        position: position,
        maxMovable: lim.maxMovable,
        weight: lim.weight,
        qty: 1,
        x: clickX,
        y: clickY
      });
    }
  }

  function handleDocumentClickCapture(e) {
    if (!smartphoneActive) {
      return;
    }
    var target = e.target;
    if (!target || typeof target.closest !== 'function') {
      return;
    }

    if (target.closest('#status-zoom-overlay') || target.closest('#inv-qty-popover') || target.closest('#auth-overlay')) {
      return;
    }

    if (target.closest('#entity-tooltip')) {
      hideTapTooltip();
      e.stopPropagation();
      e.preventDefault();
      return;
    }

    if (target.closest('.tab-btn') || target.closest('#modal-close-btn')) {
      clearAllSelection();
      return;
    }

    var meter = target.closest('.stat-meter-has-tooltip');
    if (meter) {
      var wasOpen = meter.classList.contains('hud-tip-open');
      clearAllSelection();
      if (!wasOpen) {
        meter.classList.add('hud-tip-open');
      }
      e.stopPropagation();
      e.preventDefault();
      return;
    }

    closeHudTooltips();

    if (target.closest('button, input, textarea, select, a, label')) {
      clearAllSelection();
      return;
    }

    var zoomEl = target.closest('[data-status-zoom]');
    if (zoomEl) {
      if (isTooltipActiveFor(zoomEl)) {
        var statusId = zoomEl.getAttribute('data-status-zoom');
        clearAllSelection();
        if (typeof U.openStatusZoomOverlay === 'function') {
          U.openStatusZoomOverlay(statusId);
        }
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      clearAllSelection();
      showTapTooltip(zoomEl);
      e.stopPropagation();
      e.preventDefault();
      return;
    }

    var invCard = target.closest('.inv-item-card[data-inv-item][data-inv-source]');
    var invZone = target.closest('[data-inv-zone]');
    // Tap-to-move per Magazzino (3 zone) e Compounder
    var locCard = target.closest('.inv-item-card[data-loc-source][data-loc-item]');
    if (S.uiState && (S.uiState.activeModalKind === 'location_warehouse' || S.uiState.activeModalKind === 'location_compounder') && target.closest('#modal-body')) {
      if (S.uiState.activeModalKind === 'location_warehouse') {
        var whZone = target.closest('[data-wh-zone]');
        var whUnlocked = typeof U.isWarehouseModalUnlocked === 'function' && U.isWarehouseModalUnlocked();
        var pidWh = (S.state.player && S.state.player.planetId) || 'earth';
        if (selectedInv && selectedInv.isLoc) {
          if (locCard && locCard.getAttribute('data-loc-source') === selectedInv.source && locCard.getAttribute('data-loc-item') === selectedInv.itemId) {
            clearAllSelection();
            e.stopPropagation();
            e.preventDefault();
            return;
          }
          if (locCard && selectedInv.kind === 'item' && locCard.getAttribute('data-loc-kind') !== 'ammo' && locCard.getAttribute('data-loc-source') === selectedInv.source) {
            var rSrc = selectedInv.source;
            var rItem = selectedInv.itemId;
            var rTarget = locCard.getAttribute('data-loc-item');
            if (!(typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(rSrc))) {
              clearAllSelection();
              if (typeof S.reorderZoneItem === 'function') {
                S.reorderZoneItem(rSrc, rItem, rTarget, 'before', pidWh);
              }
              e.stopPropagation();
              e.preventDefault();
              return;
            }
            clearAllSelection();
            selectedInv = {
              isLoc: true,
              source: locCard.getAttribute('data-loc-source'),
              kind: locCard.getAttribute('data-loc-kind') || 'item',
              itemId: locCard.getAttribute('data-loc-item'),
              reorderOnly: locCard.getAttribute('data-loc-reorder-only') === '1'
            };
            locCard.classList.add('tap-move-selected');
            showTapTooltip(locCard);
            e.stopPropagation();
            e.preventDefault();
            return;
          }
          if (whUnlocked && whZone && whZone.getAttribute('data-wh-zone') !== selectedInv.source && !selectedInv.reorderOnly) {
            var locSel = selectedInv;
            clearAllSelection();
            if (typeof U.executeWarehouseTransfer === 'function') {
              U.executeWarehouseTransfer(locSel.source, locSel.kind, locSel.itemId, whZone.getAttribute('data-wh-zone'), e.clientX, e.clientY, whZone);
            }
            e.stopPropagation();
            e.preventDefault();
            return;
          }
          if (locCard) {
            clearAllSelection();
            selectedInv = {
              isLoc: true,
              source: locCard.getAttribute('data-loc-source'),
              kind: locCard.getAttribute('data-loc-kind') || 'item',
              itemId: locCard.getAttribute('data-loc-item'),
              reorderOnly: locCard.getAttribute('data-loc-reorder-only') === '1'
            };
            locCard.classList.add('tap-move-selected');
            showTapTooltip(locCard);
            e.stopPropagation();
            e.preventDefault();
            return;
          }
        } else if (locCard) {
          clearAllSelection();
          selectedInv = {
            isLoc: true,
            source: locCard.getAttribute('data-loc-source'),
            kind: locCard.getAttribute('data-loc-kind') || 'item',
            itemId: locCard.getAttribute('data-loc-item'),
            reorderOnly: locCard.getAttribute('data-loc-reorder-only') === '1'
          };
          locCard.classList.add('tap-move-selected');
          showTapTooltip(locCard);
          e.stopPropagation();
          e.preventDefault();
          return;
        }
      } else if (S.uiState.activeModalKind === 'location_compounder') {
        if (target.closest('[data-cmp-drop-zone]') && selectedInv && selectedInv.isLoc && selectedInv.kind === 'item') {
          var cmpSel = selectedInv;
          clearAllSelection();
          if (typeof U.stageIngredientIntoCompounder === 'function') {
            U.stageIngredientIntoCompounder(cmpSel.itemId, cmpSel.source);
          }
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        if (locCard) {
          var lcSource = locCard.getAttribute('data-loc-source');
          var lcKind = locCard.getAttribute('data-loc-kind') || 'item';
          var lcItem = locCard.getAttribute('data-loc-item');
          if (selectedInv && selectedInv.isLoc && selectedInv.source === 'backpack' && selectedInv.kind === 'item' && lcSource === 'backpack' && lcKind === 'item') {
            if (lcItem === selectedInv.itemId) {
              clearAllSelection();
              e.stopPropagation();
              e.preventDefault();
              return;
            }
            if (!(typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked('backpack'))) {
              var cmpKeys = S.state && S.state.backpack && S.state.backpack.items ? Object.keys(S.state.backpack.items) : [];
              var cmpSrcIdx = cmpKeys.indexOf(selectedInv.itemId);
              var cmpDstIdx = cmpKeys.indexOf(lcItem);
              var cmpSmartPos = (cmpSrcIdx !== -1 && cmpDstIdx !== -1 && cmpSrcIdx < cmpDstIdx) ? 'after' : 'before';
              var cmpReorderItem = selectedInv.itemId;
              clearAllSelection();
              if (typeof S.reorderInventoryItem === 'function') {
                S.reorderInventoryItem('backpack', cmpReorderItem, lcItem, cmpSmartPos);
              }
              e.stopPropagation();
              e.preventDefault();
              return;
            }
          }
          clearAllSelection();
          selectedInv = { isLoc: true, source: lcSource, kind: lcKind, itemId: lcItem };
          locCard.classList.add('tap-move-selected');
          showTapTooltip(locCard);
          e.stopPropagation();
          e.preventDefault();
          return;
        }
      }
    }
    if (selectedInv) {
      var sel = selectedInv;
      if (invCard) {
        var cSource = invCard.getAttribute('data-inv-source');
        var cKind = invCard.getAttribute('data-inv-kind') === 'ammo' ? 'ammo' : 'item';
        var cId = invCard.getAttribute('data-inv-item');

        if (cSource === sel.source && cKind === sel.kind && cId === sel.itemId) {
          clearAllSelection();
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        if (cSource === sel.source) {
          var selZoneLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(sel.source);
          if (sel.kind === 'item' && cKind === 'item' && !selZoneLocked) {
            clearAllSelection();
            executeInventoryMove(sel, invZone, cSource, cId, 'before', e.clientX, e.clientY);
            e.stopPropagation();
            e.preventDefault();
            return;
          }
          if (isInvCardSelectable(invCard)) {
            selectInvCard(invCard);
          } else {
            clearAllSelection();
          }
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        clearAllSelection();
        executeInventoryMove(sel, invZone, cSource, cKind !== 'ammo' ? cId : null, 'after', e.clientX, e.clientY);
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      if (invZone) {
        var tZone = invZone.getAttribute('data-inv-zone');
        if (tZone !== sel.source && !(S.state && S.state.mission && S.state.mission.active)) {
          clearAllSelection();
          executeInventoryMove(sel, invZone, tZone, null, 'after', e.clientX, e.clientY);
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        var weightBox = target.closest('[data-hover-entity="inv_weight"]');
        if (weightBox) {
          clearAllSelection();
          showTapTooltip(weightBox);
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        clearAllSelection();
        e.stopPropagation();
        e.preventDefault();
        return;
      }
    } else if (invCard && isInvCardSelectable(invCard)) {
      selectInvCard(invCard);
      e.stopPropagation();
      e.preventDefault();
      return;
    }

    if (S.state && S.state.pendingLoot && target.closest('#modal-body')) {
      var lootRow = target.closest('[data-loot-entry]');
      var lootCol = target.closest('[data-loot-col]');
      var lootUseZone = target.closest('[data-loot-use-zone]');
      if (selectedLootEntryId) {
        if (lootUseZone) {
          if (typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(selectedLootEntryId)) {
            var useId = selectedLootEntryId;
            clearAllSelection();
            if (typeof U.handleLootUseEntry === 'function') {
              U.handleLootUseEntry(useId, lootUseZone);
            }
          } else {
            if (typeof U.triggerSoftDeny === 'function') {
              U.triggerSoftDeny(lootUseZone);
            }
            clearAllSelection();
          }
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        if (lootRow && lootRow.getAttribute('data-loot-entry') === selectedLootEntryId) {
          if (lootRow.hasAttribute('data-loot-toggle-dest') || lootRow.hasAttribute('data-loot-restore')) {
            clearAllSelection();
            return;
          }
          clearAllSelection();
          e.stopPropagation();
          e.preventDefault();
          return;
        }
        if (lootCol) {
          var targetList = S.toInt(lootCol.getAttribute('data-loot-col'), 0);
          if (typeof S.canMoveLootEntry === 'function' && S.canMoveLootEntry(selectedLootEntryId, targetList)) {
            var entryId = selectedLootEntryId;
            clearAllSelection();
            var res = S.moveLootEntry(entryId, targetList, 1);
            if (!res.ok && typeof U.triggerSoftDeny === 'function') {
              U.triggerSoftDeny(lootCol);
            }
            e.stopPropagation();
            e.preventDefault();
            return;
          }
          if (lootRow) {
            selectLootRow(lootRow);
            e.stopPropagation();
            e.preventDefault();
            return;
          }
          if (typeof U.triggerSoftDeny === 'function') {
            U.triggerSoftDeny(lootCol);
          }
          clearAllSelection();
          e.stopPropagation();
          e.preventDefault();
          return;
        }
      } else if (lootRow) {
        selectLootRow(lootRow);
        e.stopPropagation();
        e.preventDefault();
        return;
      }
    }

    var hoverEl = target.closest('[data-hover-entity]');
    if (hoverEl) {
      if (isTooltipActiveFor(hoverEl)) {
        clearAllSelection();
      } else {
        clearAllSelection();
        showTapTooltip(hoverEl);
      }
      e.stopPropagation();
      e.preventDefault();
      return;
    }

    if (selectedInv || selectedLootEntryId || tooltipTargetEl) {
      clearAllSelection();
    }
  }

  function onMediaChange(ev) {
    smartphoneActive = Boolean(ev && ev.matches);
    syncBodyClass();
    clearAllSelection();
    if (S.state && S.state.ui && S.state.ui.activeTab === 'options' && typeof U.renderActiveTab === 'function') {
      U.renderActiveTab();
    }
  }

  function initSmartphoneMode() {
    if (initialized || typeof document === 'undefined') {
      return;
    }
    initialized = true;
    smartphoneActive = Boolean(mql && mql.matches);
    syncBodyClass();
    document.addEventListener('click', handleDocumentClickCapture, true);
    document.addEventListener('scroll', function () {
      if (smartphoneActive && tooltipTargetEl) {
        hideTapTooltip();
      }
    }, true);
    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onMediaChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(onMediaChange);
      }
    }
  }

  U.isSmartphoneMode = isSmartphoneMode;
  U.clearSmartphoneSelection = clearAllSelection;
  U.initSmartphoneMode = initSmartphoneMode;
})();
