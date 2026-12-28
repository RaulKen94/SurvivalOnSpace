// js/ui/ui-compounder.js — UI Compounder planetario (sintesi ricette con drag & drop)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var compounderSession = {
    planetId: 'earth',
    paidOnce: false,
    selectedRecipeId: 'medikit',
    staged: [], // [{ itemId, sourceZone, qty }]
    showWeights: false
  };

  var activeCompounderDragCleanup = null;

  function abortCompounderPointerDrag() {
    if (typeof activeCompounderDragCleanup === 'function') {
      activeCompounderDragCleanup();
    }
  }

  function resetCompounderModalSession() {
    abortCompounderPointerDrag();
    if (typeof U.closeDragQtyPopover === 'function') {
      U.closeDragQtyPopover();
    }
    compounderSession.paidOnce = false;
    compounderSession.staged = [];
  }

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
        '<button type="button" class="compounder-slot' + (done ? ' is-filled' : '') + '" data-cmp-unstage="' + U.escapeHtml(ing.itemId) + '" data-hover-entity="item" data-hover-id="' + U.escapeHtml(ing.itemId) + '" title="Clicca per rimuovere 1 unità">' +
          '<span>' + U.itemIconHtml(ingDef, 'row-item-icon') + ' ' + U.escapeHtml(ingDef ? ingDef.name : ing.itemId) + '</span>' +
          '<strong class="mono">' + S.formatNumber(cur) + ' / ' + S.formatNumber(ing.qty) + '</strong>' +
        '</button>'
      );
    }

    var canCraft = allReady && (!needPay || pp >= 1);
    var savedShowW = compounderSession.showWeights;
    var locDesc = typeof U.getLocationDescription === 'function' ? U.getLocationDescription(pid, 'compounder') : '';
    var bpLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked('backpack');
    var renderZone = typeof U.renderLocZoneItemsHtml === 'function' ? U.renderLocZoneItemsHtml : function () { return ''; };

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
        '<div class="panel inv-drop-zone" data-cmp-zone="backpack">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'backpack') + ' Zaino</span>' +
            '<div class="inv-panel-controls">' +
              '<button type="button" class="inv-icon-toggle inv-lock-toggle' + (bpLocked ? ' active' : '') + '" data-toggle-lock-reorder="backpack" aria-pressed="' + (bpLocked ? 'true' : 'false') + '" aria-label="Blocca o sblocca riordino oggetti" title="' + (bpLocked ? 'Riordino bloccato' : 'Blocca riordino oggetti') + '">🔒</button>' +
            '</div>' +
          '</div>' +
          renderZone('backpack', S.state.backpack, savedShowW, false, 'data-cmp-src') +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-title"><span>' + U.icon('modules', 'cargo') + ' Stiva</span></div>' +
          renderZone('cargo', S.state.cargo, savedShowW, false, 'data-cmp-src') +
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
      if (typeof U.replaceHtmlPreservingScroll === 'function') {
        U.replaceHtmlPreservingScroll(bodyEl, renderCompounderModalBody());
      } else {
        bodyEl.innerHTML = renderCompounderModalBody();
      }
    }
  }

  function handleCompounderPointerDown(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_compounder') {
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
    var sourceLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(source);
    var startX = e.clientX;
    var startY = e.clientY;
    var pointerId = e.pointerId;
    var started = false;
    var ghost = null;

    function clearZones() {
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
      activeCompounderDragCleanup = null;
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
    }

    function onUp(ev) {
      if (ev.pointerId !== pointerId) { return; }
      var didStart = started;
      var hit = didStart ? document.elementFromPoint(ev.clientX, ev.clientY) : null;
      cleanup();
      if (!didStart) { return; }
      document.addEventListener('click', suppressNextCmpClick, true);
      window.setTimeout(function () {
        document.removeEventListener('click', suppressNextCmpClick, true);
      }, 0);
      if (!hit || !hit.closest) { return; }
      if (hit.closest('[data-cmp-drop-zone]') && kind === 'item') {
        stageIngredientIntoCompounder(itemId, source);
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
    }

    function suppressNextCmpClick(ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    function onCancel() { cleanup(); }
    function onKey(ev) { if (ev.key === 'Escape') { cleanup(); } }

    activeCompounderDragCleanup = cleanup;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', onCancel);
    return true;
  }

  function handleCompounderModalClick(e) {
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

  U.openCompounderModal = openCompounderModal;
  U.refreshCompounderModal = refreshCompounderModal;
  U.stageIngredientIntoCompounder = stageIngredientIntoCompounder;
  U.resetCompounderModalSession = resetCompounderModalSession;
  U.abortCompounderPointerDrag = abortCompounderPointerDrag;
  U.handleCompounderPointerDown = handleCompounderPointerDown;
  U.handleCompounderModalClick = handleCompounderModalClick;
})();
