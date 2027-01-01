// js/ui/ui-compounder.js — UI Compounder planetario (slot persistenti e drag & drop bidirezionale)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var compounderSession = {
    planetId: 'earth',
    paidOnce: false,
    selectedRecipeId: null,
    showWeights: false
  };

  function resetCompounderModalSession() {
    if (typeof U.abortActivePointerDrag === 'function') {
      U.abortActivePointerDrag();
    }
    if (typeof U.closeDragQtyPopover === 'function') {
      U.closeDragQtyPopover();
    }
    compounderSession.paidOnce = false;
  }

  function renderCompounderModalBody() {
    var pid = compounderSession.planetId || 'earth';
    var recipes = S.getUnlockedRecipesForPlanet(pid);
    if (recipes.length === 0) {
      return '<p class="section-subtitle">Nessuna ricetta sbloccata su questo corpo celeste.</p>';
    }
    var rec = null;
    var rIdx;
    for (rIdx = 0; rIdx < recipes.length; rIdx += 1) {
      if (recipes[rIdx].id === compounderSession.selectedRecipeId) {
        rec = recipes[rIdx];
        break;
      }
    }
    if (!rec) {
      rec = recipes[0];
    }
    compounderSession.selectedRecipeId = rec.id;

    var recipesBarHtml = '';
    if (recipes.length > 1) {
      var btns = '';
      for (rIdx = 0; rIdx < recipes.length; rIdx += 1) {
        var rItem = recipes[rIdx];
        var rOutDef = S.ITEMS[rItem.outputItemId];
        var isCurRec = rItem.id === rec.id;
        btns += (
          '<button type="button" class="btn btn-sm ' + (isCurRec ? 'btn-primary' : 'btn-ghost') + '" data-cmp-select-recipe="' + U.escapeHtml(rItem.id) + '">' +
            U.itemIconHtml(rOutDef, 'row-item-icon') + ' ' + U.escapeHtml(rOutDef ? rOutDef.name : rItem.outputItemId) + ' ×' + S.formatNumber(rItem.outputQty) +
          '</button>'
        );
      }
      recipesBarHtml = '<div class="compounder-recipes-bar">' + btns + '</div>';
    }

    var outDef = S.ITEMS[rec.outputItemId];
    var needPay = !compounderSession.paidOnce;
    var pp = Math.max(0, S.toInt(S.state.player && S.state.player.passepartout, 0));
    var slotsMap = typeof S.getCompounderRecipeSlots === 'function'
      ? S.getCompounderRecipeSlots(pid, rec.id)
      : {};

    var allReady = true;
    var slotsHtml = '';
    var i, ing, ingDef, cur, done;
    for (i = 0; i < rec.ingredients.length; i += 1) {
      ing = rec.ingredients[i];
      ingDef = S.ITEMS[ing.itemId];
      cur = Math.max(0, S.toInt(slotsMap[ing.itemId], 0));
      done = cur >= ing.qty;
      if (!done) {
        allReady = false;
      }
      slotsHtml += (
        '<div class="compounder-slot' + (done ? ' is-filled' : '') + (cur > 0 ? ' is-draggable' : '') + '"' +
          ' data-cmp-slot-item="' + U.escapeHtml(ing.itemId) + '"' +
          ' data-cmp-slot-qty="' + cur + '"' +
          ' data-hover-entity="item" data-hover-id="' + U.escapeHtml(ing.itemId) + '"' +
          (cur > 0 ? ' title="Trascina in Zaino o Stiva per ritirare 1 unità"' : '') +
        '>' +
          '<span>' + U.itemIconHtml(ingDef, 'row-item-icon') + ' ' + U.escapeHtml(ingDef ? ingDef.name : ing.itemId) + '</span>' +
          '<strong class="mono">' + S.formatNumber(cur) + ' / ' + S.formatNumber(ing.qty) + '</strong>' +
        '</div>'
      );
    }

    var canCraft = allReady && (!needPay || pp >= 1);
    var savedShowW = compounderSession.showWeights;
    var locDesc = typeof U.getLocationDescription === 'function' ? U.getLocationDescription(pid, 'compounder') : '';
    var bpLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked('backpack');
    var renderZone = typeof U.renderLocZoneItemsHtml === 'function' ? U.renderLocZoneItemsHtml : function () { return ''; };
    var wIcon = U.weightIconHtml();
    var bpUsed = S.getBackpackTotalWeight();
    var bpMax = S.state.backpack.maxWeight;
    var cgUsed = S.getCargoItemsWeight();
    var cgMax = S.getCargoMaxWeight();

    return (
      (locDesc ? '<p class="section-subtitle" style="margin:0 0 10px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
      recipesBarHtml +
      '<div class="panel panel-highlight" style="margin-bottom:12px;">' +
        '<div class="panel-title">' +
          '<span>' + U.itemIconHtml(outDef, 'row-item-icon') + ' Ricetta: ' + U.escapeHtml(outDef ? outDef.name : rec.outputItemId) + ' ×' + S.formatNumber(rec.outputQty) + '</span>' +
          '<span class="badge ' + (needPay ? 'badge-warn' : 'badge-ok') + '">' + (needPay ? ('Richiede 1 ' + U.icon('stats', 'passepartout') + ' per accedere al servizio.') : ('Visita attiva: 0 ' + U.icon('stats', 'passepartout'))) + '</span>' +
        '</div>' +
        '<div class="compounder-drop-zone" data-cmp-drop-zone="1">' +
          '<p class="section-subtitle" style="margin:0 0 8px;">Trascina gli ingredienti dallo Zaino o dalla Stiva qui sopra; trascina uno slot verso Zaino o Stiva per ritirare 1 unità.</p>' +
          '<div class="compounder-slots-grid">' + slotsHtml + '</div>' +
        '</div>' +
        '<div class="btn-row" style="margin-top:10px; justify-content:space-between; align-items:center;">' +
          '<span class="mono">' + U.icon('stats', 'passepartout') + ' Passepartout: <strong>' + S.formatNumber(pp) + '</strong></span>' +
          '<button type="button" class="btn btn-primary" id="btn-compounder-craft"' + (canCraft ? '' : ' disabled') + '>Sintetizza' + (needPay ? (' (1 ' + U.icon('stats', 'passepartout') + ')') : '') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="panel inv-drop-zone" data-cmp-zone="backpack">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'backpack') + ' Zaino <span class="weight-text" style="font-weight:600; font-size:0.8rem;">' + wIcon + ' ' + S.formatWeight(bpUsed) + ' / ' + S.formatWeight(bpMax) + ' pt.</span></span>' +
            '<div class="inv-panel-controls">' +
              '<button type="button" class="inv-icon-toggle inv-lock-toggle' + (bpLocked ? ' active' : '') + '" data-toggle-lock-reorder="backpack" aria-pressed="' + (bpLocked ? 'true' : 'false') + '" aria-label="Blocca o sblocca riordino oggetti" title="' + (bpLocked ? 'Riordino bloccato' : 'Blocca riordino oggetti') + '">🔒</button>' +
            '</div>' +
          '</div>' +
          renderZone('backpack', S.state.backpack, savedShowW, false, 'data-cmp-src') +
        '</div>' +
        '<div class="panel inv-drop-zone" data-cmp-zone="cargo">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'cargo') + ' Stiva <span class="weight-text" style="font-weight:600; font-size:0.8rem;">' + wIcon + ' ' + S.formatWeight(cgUsed) + ' / ' + S.formatWeight(cgMax) + ' pt.</span></span></div>' +
          renderZone('cargo', S.state.cargo, savedShowW, false, 'data-cmp-src') +
        '</div>' +
      '</div>'
    );
  }

  function openCompounderModal(planetId) {
    compounderSession.planetId = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    compounderSession.paidOnce = false;
    var recipes = S.getUnlockedRecipesForPlanet(compounderSession.planetId);
    if (recipes.length > 0 && !recipes.some(function (r) { return r.id === compounderSession.selectedRecipeId; })) {
      compounderSession.selectedRecipeId = recipes[0].id;
    }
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
      if (typeof U.replaceHtmlPreservingScroll === 'function') {
        U.replaceHtmlPreservingScroll(bodyEl, renderCompounderModalBody());
      } else {
        bodyEl.innerHTML = renderCompounderModalBody();
      }
    }
  }

  function clearCompounderDragHighlights() {
    var els = document.querySelectorAll('#modal-body [data-cmp-drop-zone], #modal-body [data-cmp-zone]');
    var i;
    for (i = 0; i < els.length; i += 1) {
      els[i].classList.remove('inv-zone-over');
    }
    var cards = document.querySelectorAll('#modal-body .inv-item-card[data-loc-item]');
    for (i = 0; i < cards.length; i += 1) {
      cards[i].classList.remove('inv-drop-before', 'inv-drop-after');
    }
  }

  function handleCompounderPointerDown(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_compounder') {
      return false;
    }
    if (typeof U.startPointerDrag !== 'function') {
      return false;
    }
    var pid = compounderSession.planetId || 'earth';
    var recId = compounderSession.selectedRecipeId;

    // 1) Drag inverso: Slot Compounder -> Zaino / Stiva
    var slotEl = e.target.closest('.compounder-slot[data-cmp-slot-item]');
    if (slotEl) {
      var slotQty = S.toInt(slotEl.getAttribute('data-cmp-slot-qty'), 0);
      if (slotQty <= 0) {
        return false;
      }
      var slotItemId = slotEl.getAttribute('data-cmp-slot-item');
      return U.startPointerDrag(e, {
        getGhostHtml: function () {
          var firstSpan = slotEl.querySelector('span');
          return firstSpan ? firstSpan.innerHTML : U.escapeHtml(slotItemId);
        },
        onStart: function () {
          slotEl.classList.add('dragging');
        },
        onMove: function (ev, hit) {
          clearCompounderDragHighlights();
          if (!hit || !hit.closest) { return; }
          var zEl = hit.closest('[data-cmp-zone]');
          if (zEl) {
            zEl.classList.add('inv-zone-over');
          }
        },
        onDrop: function (ev, hit) {
          if (!hit || !hit.closest) { return; }
          var zEl = hit.closest('[data-cmp-zone]');
          if (!zEl) { return; }
          var targetZone = zEl.getAttribute('data-cmp-zone');
          var wRes = typeof S.withdrawCompounderIngredient === 'function'
            ? S.withdrawCompounderIngredient(pid, recId, slotItemId, targetZone)
            : { ok: false, message: 'Azione non disponibile.' };
          if (!wRes.ok) {
            if (typeof U.triggerSoftDeny === 'function') {
              U.triggerSoftDeny(zEl);
            }
            if (wRes.message) {
              U.showToast(wRes.message, 'err');
            }
          }
        },
        onCleanup: function (didStart) {
          if (didStart) {
            slotEl.classList.remove('dragging');
            clearCompounderDragHighlights();
          }
        }
      });
    }

    // 2) Drag in ingresso: Zaino / Stiva -> Zona di sintesi (e riordino Zaino)
    var card = e.target.closest('.inv-item-card[data-loc-source][data-loc-item]');
    if (!card) {
      return false;
    }
    var source = card.getAttribute('data-loc-source');
    var kind = card.getAttribute('data-loc-kind') || 'item';
    var itemId = card.getAttribute('data-loc-item');
    var sourceLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(source);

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
        clearCompounderDragHighlights();
        if (!hit || !hit.closest) { return; }
        var cEl = hit.closest('[data-cmp-drop-zone]');
        if (cEl) {
          cEl.classList.add('inv-zone-over');
        } else if (source === 'backpack' && kind === 'item' && !sourceLocked) {
          var cmpBpEl = hit.closest('[data-cmp-zone="backpack"]');
          if (cmpBpEl) {
            cmpBpEl.classList.add('inv-zone-over');
            var overCmpCard = hit.closest('.inv-item-card[data-loc-source="backpack"][data-loc-item]:not([data-loc-kind="ammo"])');
            if (overCmpCard && cmpBpEl.contains(overCmpCard) && overCmpCard.getAttribute('data-loc-item') !== itemId) {
              var cmpRect = overCmpCard.getBoundingClientRect();
              var cmpPos = ev.clientY < cmpRect.top + cmpRect.height / 2 ? 'before' : 'after';
              overCmpCard.classList.add(cmpPos === 'before' ? 'inv-drop-before' : 'inv-drop-after');
            }
          }
        }
      },
      onDrop: function (ev, hit) {
        if (!hit || !hit.closest) { return; }
        if (hit.closest('[data-cmp-drop-zone]') && kind === 'item') {
          var dRes = typeof S.depositCompounderIngredient === 'function'
            ? S.depositCompounderIngredient(pid, recId, itemId, source)
            : { ok: false, message: 'Azione non disponibile.' };
          if (!dRes.ok && dRes.message) {
            U.showToast(dRes.message, 'err');
          }
        } else if (source === 'backpack' && kind === 'item' && !sourceLocked) {
          var cmpBpEl = hit.closest('[data-cmp-zone="backpack"]');
          if (cmpBpEl) {
            var overCmpCard = hit.closest('.inv-item-card[data-loc-source="backpack"][data-loc-item]:not([data-loc-kind="ammo"])');
            var cmpTargetId = null;
            var cmpPos = 'after';
            if (overCmpCard && cmpBpEl.contains(overCmpCard)) {
              cmpTargetId = overCmpCard.getAttribute('data-loc-item');
              var cmpRect = overCmpCard.getBoundingClientRect();
              cmpPos = ev.clientY < cmpRect.top + cmpRect.height / 2 ? 'before' : 'after';
            }
            if (typeof S.reorderInventoryItem === 'function') {
              S.reorderInventoryItem('backpack', itemId, cmpTargetId, cmpPos);
            }
          }
        }
      },
      onCleanup: function (didStart) {
        if (didStart) {
          card.classList.remove('dragging');
          clearCompounderDragHighlights();
          S.uiState.draggingInventoryItem = null;
        }
      }
    });
  }

  function handleCompounderModalClick(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_compounder') {
      return false;
    }
    var recBtn = e.target.closest('[data-cmp-select-recipe]');
    if (recBtn) {
      compounderSession.selectedRecipeId = recBtn.getAttribute('data-cmp-select-recipe');
      refreshCompounderModal();
      return true;
    }
    if (e.target.closest('#btn-compounder-craft')) {
      var craftRes = S.craftCompounderRecipe(
        compounderSession.planetId || 'earth',
        compounderSession.selectedRecipeId,
        !compounderSession.paidOnce
      );
      if (craftRes.ok) {
        compounderSession.paidOnce = true;
        U.showToast(craftRes.message, 'ok');
        refreshCompounderModal();
      } else {
        U.showToast(craftRes.message, 'err');
      }
      return true;
    }
    return false;
  }

  U.openCompounderModal = openCompounderModal;
  U.refreshCompounderModal = refreshCompounderModal;
  U.resetCompounderModalSession = resetCompounderModalSession;
  U.handleCompounderPointerDown = handleCompounderPointerDown;
  U.handleCompounderModalClick = handleCompounderModalClick;
})();
