// js/ui-pockets.js — UI Pocket-System (griglia fantasma 5x4, 30 colori, popup tasche) e Patch-System (Pezze, spin Hearthstone, Applicatore, Riparatore)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var pocketModalState = {
    pocketId: null,
    editable: false,
    colorPaletteOpen: false,
    moveTargetId: '',
    listenersBound: false,
    pointerDownInside: false,
    pendingLetterCommit: false
  };

  var spinState = {
    active: false,
    pendingCommit: null,
    timerId: null,
    mode: null,
    patchUid: null,
    buffSlotIdx: 0,
    applicatoreSource: 'backpack',
    applicatorePocketId: '',
    favoriteIndex: 0
  };

  var applicatoreState = {
    source: 'backpack',
    pocketId: '',
    step: 'menu', // 'menu' | 'unlock_slot' | 'reroll_pick_patch' | 'reroll_pick_buff'
    patchUid: null
  };

  var repairModalState = {
    source: 'backpack',
    pocketId: '',
    patchUid: null,
    qty: 1
  };

  function getPatchIconHtml(extraClass) {
    return U.itemIconHtml(S.ITEMS.pezza || { iconPath: 'assets/items/pezza.png', name: 'Pezza' }, extraClass);
  }

  function renderPocketBadgeHtml(pocket, qtyOpt) {
    if (!pocket) {
      return '';
    }
    var colMeta = S.getPocketColorMeta(pocket.color);
    var shapeClass = 'pocket-badge-' + (pocket.shape || 'square');
    var star = pocket.isDefault ? '<span class="pocket-badge-star">★</span>' : '';
    var qtyHtml = qtyOpt ? '<span class="pocket-badge-qty">×' + S.formatNumber(qtyOpt) + '</span>' : '';
    return (
      '<span class="pocket-badge-wrap">' +
        '<span class="pocket-badge ' + shapeClass + '" style="background:' + U.escapeHtml(colMeta.hex) + '; color:' + U.escapeHtml(colMeta.textColor) + ';">' +
          U.escapeHtml(pocket.letter) + star +
        '</span>' +
        qtyHtml +
      '</span>'
    );
  }

  function renderItemPocketsLineHtml(itemId) {
    if (typeof S.getItemPocketBreakdown !== 'function') {
      return '';
    }
    var list = S.getItemPocketBreakdown(itemId);
    if (!list || list.length === 0) {
      return '';
    }
    var html = '<div class="entity-tt-pockets"><span class="entity-tt-pockets-label">Tasche:</span> ';
    var i;
    for (i = 0; i < list.length; i += 1) {
      html += renderPocketBadgeHtml(list[i].pocket, list[i].qty);
    }
    html += '</div>';
    return html;
  }

  function renderPocketBonusTooltipHtml(pocketId) {
    if (!pocketId || typeof S.getPocketById !== 'function' || typeof S.getPatchesInPocket !== 'function') {
      return '';
    }
    var pocket = S.getPocketById(pocketId);
    if (!pocket) {
      return '';
    }
    var patches = S.getPatchesInPocket(pocket.id);
    if (!patches || patches.length === 0) {
      return '';
    }
    var lines = '';
    var i, j, b, def;
    for (i = 0; i < patches.length; i += 1) {
      for (j = 0; j < patches[i].buffs.length; j += 1) {
        b = patches[i].buffs[j];
        def = typeof S.getPatchEffectDef === 'function' ? S.getPatchEffectDef(b.effectId) : null;
        if (!def || def.scope !== 'pocket') {
          continue;
        }
        lines += '<div class="patch-tt-buff">' + (b.upgraded ? '<span class="patch-star">★</span> ' : '• ') + U.renderRichTextHtml(S.formatPatchBuffText(b)) + '</div>';
      }
    }
    if (!lines) {
      return '';
    }
    return (
      '<div class="entity-tt-pocket-bonuses">' +
        '<div class="entity-tt-pocket-bonuses-title">Bonus Tasca ' + U.escapeHtml(pocket.letter) + ':</div>' +
        lines +
      '</div>'
    );
  }

  function renderPatchHoverHtml(uid) {
    var p = typeof S.getPatchByUid === 'function' ? S.getPatchByUid(uid) : null;
    if (!p) {
      return '';
    }
    var cap = (S.PATCH_LEVEL_EXP && S.PATCH_LEVEL_EXP[p.level]) || null;
    var expText = cap ? (S.formatNumber(p.exp) + ' / ' + S.formatNumber(cap)) : (S.formatNumber(p.exp) + ' (Liv. Max)');
    var isAttached = p.location === 'pocket';
    var wText = isAttached ? '0 pt. (Applicata)' : (S.formatWeight(S.PATCH_WEIGHT || 0.1) + ' pt.');
    var buffsHtml = '';
    if (p.buffs && p.buffs.length > 0) {
      var i;
      for (i = 0; i < p.buffs.length; i += 1) {
        buffsHtml += '<div class="patch-tt-buff">' + (p.buffs[i].upgraded ? '<span class="patch-star">★</span> ' : '• ') + U.renderRichTextHtml(S.formatPatchBuffText(p.buffs[i])) + '</div>';
      }
    } else {
      buffsHtml = '<div class="patch-tt-empty">Nessun potenziamento ancora ottenuto.</div>';
    }
    return (
      '<div class="entity-tt-head">' +
        '<strong class="entity-tt-name">' + getPatchIconHtml() + ' Pezza ' + U.escapeHtml(p.uid) + ' · Liv. ' + p.level + '</strong>' +
        '<span class="entity-tt-sep">·</span>' +
        '<span class="weight-text">' + U.weightIconHtml() + ' ' + wText + '</span>' +
      '</div>' +
      '<div class="entity-tt-status-meta">' +
        '<div>' + U.icon('stats', 'exp') + ' EXP: <strong>' + expText + '</strong></div>' +
        '<div>' + U.ddIconHtml() + ' Durabilità: <strong>' + p.dd + ' / ' + p.maxDd + '</strong></div>' +
      '</div>' +
      '<div class="entity-tt-desc patch-tt-buffs">' + buffsHtml + '</div>'
    );
  }

  function renderPocketHoverHtml(pocketId) {
    var pocket = typeof S.getPocketById === 'function' ? S.getPocketById(pocketId) : null;
    if (!pocket) {
      return '';
    }
    var counts = S.getPocketItemCount(pocket.id);
    if (counts.totalUnits <= 0) {
      return '';
    }
    var patches = S.getPatchesInPocket(pocket.id);
    var effectsHtml = '';
    var i, j, p;
    for (i = 0; i < patches.length; i += 1) {
      p = patches[i];
      for (j = 0; j < p.buffs.length; j += 1) {
        effectsHtml += '<div class="patch-tt-buff">' + (p.buffs[j].upgraded ? '<span class="patch-star">★</span> ' : '• ') + U.renderRichTextHtml(S.formatPatchBuffText(p.buffs[j])) + '</div>';
      }
    }
    if (!effectsHtml) {
      effectsHtml = '<div class="patch-tt-empty">Nessun effetto Pezza attivo in questa tasca.</div>';
    }
    return (
      '<div class="entity-tt-head">' +
        renderPocketBadgeHtml(pocket, 0) +
        '<strong class="entity-tt-name">Tasca ' + U.escapeHtml(pocket.letter) + (pocket.isDefault ? ' (Default)' : '') + '</strong>' +
      '</div>' +
      '<div class="entity-tt-status-meta">' +
        '<div>Oggetti contenuti: <strong>' + S.formatNumber(counts.totalUnits) + '</strong> (' + S.formatNumber(counts.distinctTypes) + ' tipi)</div>' +
      '</div>' +
      '<div class="entity-tt-desc patch-tt-buffs">' + effectsHtml + '</div>'
    );
  }

  function renderPocketGridPanel(options) {
    var opts = options || {};
    var editable = Boolean(opts.editable) && !(S.state.mission && S.state.mission.active);
    var rows = S.toInt(S.POCKET_GRID_ROWS, 5);
    var cols = S.toInt(S.POCKET_GRID_COLS, 4);
    var pockets = S.getPockets();
    var hideEmpty = Boolean(S.state.preferences && S.state.preferences.hideEmptyPockets);
    var maxP = S.toInt(S.MAX_POCKETS, 10);
    var cost = S.POCKET_UNLOCK_COST || { liquids: 1000, clues: 10000 };
    var canUnlock = editable && pockets.length < maxP && S.state.player.liquids >= cost.liquids && S.state.player.clues >= cost.clues;

    var cellsHtml = '';
    var r, c, cellClass;
    for (r = 0; r < rows; r += 1) {
      for (c = 0; c < cols; c += 1) {
        cellClass = 'pocket-ghost-cell';
        if (c < cols - 1) { cellClass += ' has-right-sep'; }
        if (r < rows - 1) { cellClass += ' has-bottom-sep'; }
        cellsHtml += '<div class="' + cellClass + '" data-pocket-cell="' + r + '|' + c + '" style="grid-row:' + (r + 1) + ';grid-column:' + (c + 1) + ';"></div>';
      }
    }

    var tilesHtml = '';
    var i, p, shape, colMeta, counts, isEmpty, dotsHtml, sIdx, slotClass, hoverAttr, editAttr;
    for (i = 0; i < pockets.length; i += 1) {
      p = pockets[i];
      counts = S.getPocketItemCount(p.id);
      isEmpty = counts.totalUnits <= 0;
      if (isEmpty && hideEmpty) {
        continue;
      }
      shape = S.getPocketShapeMeta(p.shape);
      colMeta = S.getPocketColorMeta(p.color);
      dotsHtml = '<div class="pocket-tile-dots">';
      for (sIdx = 0; sIdx < 2; sIdx += 1) {
        if (sIdx >= S.toInt(p.unlockedPatchSlots, 0)) {
          slotClass = 'locked';
        } else if (p.patchSlots && p.patchSlots[sIdx]) {
          slotClass = 'filled';
        } else {
          slotClass = 'free';
        }
        dotsHtml += '<span class="pocket-dot ' + slotClass + '"></span>';
      }
      dotsHtml += '</div>';
      hoverAttr = isEmpty ? '' : (' data-hover-entity="pocket" data-hover-id="' + U.escapeHtml(p.id) + '"');
      editAttr = editable ? ' data-pocket-draggable="1"' : '';
      tilesHtml += (
        '<div class="pocket-tile pocket-shape-' + U.escapeHtml(p.shape) + (isEmpty ? ' pocket-tile-empty' : '') + (editable ? ' is-editable' : '') + '"' +
          ' data-open-pocket="' + U.escapeHtml(p.id) + '"' +
          ' data-pocket-editable="' + (editable ? '1' : '0') + '"' +
          editAttr + hoverAttr +
          ' style="grid-row:' + (p.row + 1) + ' / span ' + shape.h + '; grid-column:' + (p.col + 1) + ' / span ' + shape.w + '; background:' + U.escapeHtml(colMeta.hex) + '; color:' + U.escapeHtml(colMeta.textColor) + ';">' +
          (p.isDefault ? '<span class="pocket-tile-star" title="Tasca di default">★</span>' : '') +
          '<span class="pocket-tile-letter">' + U.escapeHtml(p.letter) + '</span>' +
          dotsHtml +
        '</div>'
      );
    }

    return (
      '<div class="pocket-grid-wrap">' +
        '<div class="pocket-grid-toolbar">' +
          '<button type="button" class="inv-icon-toggle' + (hideEmpty ? ' active' : '') + '" data-toggle-hide-empty-pockets="1" aria-pressed="' + (hideEmpty ? 'true' : 'false') + '" title="' + (hideEmpty ? 'Mostra tasche vuote' : 'Nascondi tasche vuote') + '">👁️‍🗨️</button>' +
          (editable
            ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-open-pocket-order" title="Scegli l\'ordine delle tasche nello Zaino">↕️ Ordine</button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="btn-unlock-pocket"' + (canUnlock ? '' : ' disabled') + '>' +
                (pockets.length >= maxP
                  ? ('Tasche al massimo (' + maxP + '/' + maxP + ')')
                  : ('+ Sblocca Tasca (' + pockets.length + '/' + maxP + ') · ' + S.formatNumber(cost.liquids) + ' ' + U.icon('stats', 'liquids') + ' · ' + S.formatNumber(cost.clues) + ' ' + U.icon('stats', 'clues'))) +
              '</button>'
            : '<span class="section-subtitle" style="margin:0;font-size:0.76rem;">Non modificabile in missione</span>') +
        '</div>' +
        '<div class="pocket-ghost-grid" data-pocket-grid="1" style="grid-template-rows:repeat(' + rows + ', 52px); grid-template-columns:repeat(' + cols + ', minmax(0, 1fr));">' +
          cellsHtml +
          tilesHtml +
        '</div>' +
      '</div>'
    );
  }

  function getPocketsOrderedByGrid() {
    var list = (S.getPockets() || []).slice();
    list.sort(function (a, b) {
      var dr = S.toInt(a.row, 0) - S.toInt(b.row, 0);
      if (dr !== 0) { return dr; }
      var dc = S.toInt(a.col, 0) - S.toInt(b.col, 0);
      if (dc !== 0) { return dc; }
      return String(a.letter || '').localeCompare(String(b.letter || ''));
    });
    return list;
  }

  function renderPocketNavCarousel(pocket) {
    var ordered = getPocketsOrderedByGrid();
    if (ordered.length < 2) {
      return '';
    }
    var idx = 0;
    var i;
    for (i = 0; i < ordered.length; i += 1) {
      if (ordered[i].id === pocket.id) {
        idx = i;
        break;
      }
    }
    return (
      '<div class="pocket-nav-carousel">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-pocket-nav="-1" aria-label="Tasca precedente">◀</button>' +
        '<span class="pocket-nav-label">Tasca ' + U.escapeHtml(pocket.letter) + (pocket.isDefault ? ' ★' : '') + ' <span class="mono">(' + (idx + 1) + '/' + ordered.length + ')</span></span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-pocket-nav="1" aria-label="Tasca successiva">▶</button>' +
      '</div>'
    );
  }

  function renderPocketColorPicker(pocket) {
    var colors = S.POCKET_COLORS || [];
    var currentHex = String(pocket.color || '#111827');
    var popoverHtml = '';
    if (pocketModalState.colorPaletteOpen) {
      var swatches = '';
      var i, c, isSel;
      for (i = 0; i < colors.length; i += 1) {
        c = colors[i];
        isSel = currentHex.toLowerCase() === c.hex.toLowerCase();
        swatches += (
          '<button type="button" class="pocket-color-swatch' + (isSel ? ' selected' : '') + '"' +
            ' data-pocket-set-color="' + U.escapeHtml(c.hex) + '"' +
            ' title="' + U.escapeHtml(c.name) + '"' +
            ' style="background:' + U.escapeHtml(c.hex) + ';"></button>'
        );
      }
      popoverHtml = '<div class="pocket-color-popover" role="listbox" aria-label="Palette colori tasca">' + swatches + '</div>';
    }
    return (
      '<div class="pocket-color-picker-wrap">' +
        '<button type="button" class="btn btn-sm pocket-color-trigger' + (pocketModalState.colorPaletteOpen ? ' btn-primary' : ' btn-ghost') + '"' +
          ' data-pocket-toggle-palette="1" aria-expanded="' + (pocketModalState.colorPaletteOpen ? 'true' : 'false') + '" aria-label="Scegli colore tasca" title="Scegli colore">' +
          '<span>🎨</span>' +
          '<span class="pocket-color-dot" style="background:' + U.escapeHtml(currentHex) + ';"></span>' +
        '</button>' +
        popoverHtml +
      '</div>'
    );
  }

  function renderPocketModalBody() {
    var pocket = S.getPocketById(pocketModalState.pocketId);
    if (!pocket) {
      return '<p class="section-subtitle">Tasca non trovata.</p>';
    }
    var editable = Boolean(pocketModalState.editable) && !(S.state.mission && S.state.mission.active);
    var allPockets = getPocketsOrderedByGrid();
    var otherPocketsOpts = '';
    var i;
    for (i = 0; i < allPockets.length; i += 1) {
      if (allPockets[i].id !== pocket.id) {
        otherPocketsOpts += '<option value="' + U.escapeHtml(allPockets[i].id) + '"' + (pocketModalState.moveTargetId === allPockets[i].id ? ' selected' : '') + '>Tasca ' + U.escapeHtml(allPockets[i].letter) + (allPockets[i].isDefault ? ' ★' : '') + '</option>';
      }
    }

    var navHtml = renderPocketNavCarousel(pocket);

    // Barra personalizzazione compatta su 1 sola riga (solo nave fuori missione)
    var customizeHtml = '';
    if (editable) {
      var shapeKeys = ['square', 'rect_h', 'rect_v', 'circle'];
      var shapeLabels = { square: 'Quadrato', rect_h: 'Rett. Orizz.', rect_v: 'Rett. Vert.', circle: 'Cerchio' };
      var shapeBtns = '';
      for (i = 0; i < shapeKeys.length; i += 1) {
        shapeBtns += '<button type="button" class="btn btn-sm ' + (pocket.shape === shapeKeys[i] ? 'btn-primary' : 'btn-ghost') + '" data-pocket-set-shape="' + shapeKeys[i] + '">' + shapeLabels[shapeKeys[i]] + '</button>';
      }
      customizeHtml = (
        '<div class="panel pocket-custom-panel">' +
          '<div class="pocket-custom-row">' +
            '<div class="pocket-letter-edit">' +
              '<span class="section-subtitle" style="margin:0;">ID Tasca</span>' +
              '<input type="text" id="pocket-letter-input" class="input-field pocket-letter-input" maxlength="1" value="' + U.escapeHtml(pocket.letter) + '" aria-label="ID Tasca">' +
            '</div>' +
            '<div class="pocket-custom-right">' +
              '<div class="btn-row" style="gap:6px;">' + shapeBtns + '</div>' +
              renderPocketColorPicker(pocket) +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    // Slot pezze (max 2)
    var unlocked = S.toInt(pocket.unlockedPatchSlots, 0);
    var unattached = S.getUnattachedPatches();
    var patchSlotsHtml = '<div class="grid-2 pocket-patch-slots">';
    var sIdx, pUid, pInst, cap, canUp, buffsHtml, bIdx, attachBtns;
    for (sIdx = 0; sIdx < 2; sIdx += 1) {
      if (sIdx >= unlocked) {
        patchSlotsHtml += (
          '<div class="pocket-patch-slot locked">' +
            '<div class="pocket-patch-slot-title">Slot Pezza #' + (sIdx + 1) + ' — Bloccato</div>' +
            '<p class="section-subtitle" style="margin:4px 0 0;font-size:0.76rem;">Sbloccalo usando un Applicatore Sorfilatura.</p>' +
          '</div>'
        );
      } else {
        pUid = pocket.patchSlots && pocket.patchSlots[sIdx];
        pInst = pUid ? S.getPatchByUid(pUid) : null;
        if (pInst) {
          cap = (S.PATCH_LEVEL_EXP && S.PATCH_LEVEL_EXP[pInst.level]) || null;
          canUp = S.canUpgradePatch(pInst);
          buffsHtml = '';
          if (pInst.buffs && pInst.buffs.length > 0) {
            for (bIdx = 0; bIdx < pInst.buffs.length; bIdx += 1) {
              buffsHtml += '<div class="patch-mini-buff">' + (pInst.buffs[bIdx].upgraded ? '<span class="patch-star">★</span> ' : '• ') + U.renderRichTextHtml(S.formatPatchBuffText(pInst.buffs[bIdx])) + '</div>';
            }
          } else {
            buffsHtml = '<div class="patch-mini-buff muted">Nessun potenziamento ancora sbloccato.</div>';
          }
          patchSlotsHtml += (
            '<div class="pocket-patch-slot filled" data-hover-entity="patch" data-hover-id="' + U.escapeHtml(pInst.uid) + '">' +
              '<div class="pocket-patch-slot-head">' +
                '<strong>' + getPatchIconHtml() + ' Pezza ' + U.escapeHtml(pInst.uid) + ' · Liv. ' + pInst.level + '</strong>' +
                '<span class="mono">' + U.ddIconHtml() + ' ' + pInst.dd + '/' + pInst.maxDd + '</span>' +
              '</div>' +
              '<div class="pocket-patch-exp">' + U.icon('stats', 'exp') + ' ' + (cap ? (S.formatNumber(pInst.exp) + ' / ' + S.formatNumber(cap)) : (S.formatNumber(pInst.exp) + ' (Max)')) + '</div>' +
              '<div class="pocket-patch-bufflist">' + buffsHtml + '</div>' +
              '<div class="btn-row" style="gap:6px;margin-top:6px;">' +
                (canUp ? '<button type="button" class="btn btn-primary btn-sm" data-patch-upgrade="' + U.escapeHtml(pInst.uid) + '">' + U.icon('stats', 'exp') + ' Potenzia</button>' : '') +
                (editable ? '<button type="button" class="btn btn-ghost btn-sm" data-patch-detach="' + U.escapeHtml(pInst.uid) + '"' + (pInst.dd < 1 ? ' disabled' : '') + '>Stacca (-1 ' + U.ddIconHtml() + ')</button>' : '') +
              '</div>' +
            '</div>'
          );
        } else {
          attachBtns = '';
          if (editable && unattached.length > 0) {
            for (i = 0; i < unattached.length; i += 1) {
              var up = unattached[i];
              attachBtns += (
                '<button type="button" class="btn btn-sm btn-ghost pocket-attach-btn" data-patch-attach="' + U.escapeHtml(up.uid) + '|' + U.escapeHtml(pocket.id) + '"' + (up.dd < 1 ? ' disabled' : '') + '>' +
                  getPatchIconHtml() + ' ' + U.escapeHtml(up.uid) + ' (Liv.' + up.level + ' · ' + up.dd + '/' + up.maxDd + ' ' + U.ddIconHtml() + ' · ' + (up.location === 'cargo' ? 'Stiva' : 'Zaino') + ')' +
                '</button>'
              );
            }
          }
          patchSlotsHtml += (
            '<div class="pocket-patch-slot free">' +
              '<div class="pocket-patch-slot-title">Slot Pezza #' + (sIdx + 1) + ' — Libero</div>' +
              (editable
                ? (unattached.length > 0
                    ? '<div class="pocket-attach-list">' + attachBtns + '</div>'
                    : '<p class="section-subtitle" style="margin:4px 0 0;font-size:0.76rem;">Nessuna pezza disponibile in Zaino o Stiva.</p>')
                : '<p class="section-subtitle" style="margin:4px 0 0;font-size:0.76rem;">Slot vuoto.</p>') +
            '</div>'
          );
        }
      }
    }
    patchSlotsHtml += '</div>';

    // Sinistra: oggetti in questa tasca
    var inMap = S.getPocketItemsMap(pocket.id);
    var inKeys = Object.keys(inMap);
    var leftHtml = '';
    if (inKeys.length === 0) {
      leftHtml = '<p class="section-subtitle">Nessun oggetto in questa tasca.</p>';
    } else {
      leftHtml = '<div class="inv-item-list">';
      for (i = 0; i < inKeys.length; i += 1) {
        var id = inKeys[i];
        var qty = inMap[id];
        var def = S.ITEMS[id];
        var iIcon = U.itemIconHtml(def, 'row-item-icon');
        leftHtml += (
          '<div class="inv-item-card" data-hover-entity="item" data-hover-id="' + U.escapeHtml(id) + '" data-hover-qty="' + qty + '">' +
            '<div class="inv-item-row">' +
              '<div class="inv-item-info">' +
                '<span class="inv-item-title-line">' +
                  '<span class="inv-item-qty-left">×' + S.formatNumber(qty) + '</span>' +
                  '<strong class="inv-item-name">' + (iIcon ? iIcon + ' ' : '') + U.escapeHtml(def.name) + '</strong>' +
                '</span>' +
              '</div>' +
              '<div class="inv-item-actions" style="display:flex;gap:5px;flex-wrap:wrap;">' +
                (editable && otherPocketsOpts
                  ? '<button type="button" class="btn btn-ghost btn-sm" data-pocket-move-out="' + U.escapeHtml(id) + '|' + U.escapeHtml(pocket.id) + '|1" title="Sposta 1 verso la tasca scelta">→1</button>' +
                    '<button type="button" class="btn btn-ghost btn-sm" data-pocket-move-out="' + U.escapeHtml(id) + '|' + U.escapeHtml(pocket.id) + '|all" title="Sposta tutti verso la tasca scelta">→∞</button>'
                  : '') +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }
      leftHtml += '</div>';
    }

    // Destra: altri oggetti nello Zaino (in altre tasche) con badge tasca
    var rightRows = '';
    var bpKeys = Object.keys((S.state.backpack && S.state.backpack.items) || {});
    var kIdx, bItemId, bdList, bdIdx, bd;
    for (kIdx = 0; kIdx < bpKeys.length; kIdx += 1) {
      bItemId = bpKeys[kIdx];
      bdList = S.getItemPocketBreakdown(bItemId);
      for (bdIdx = 0; bdIdx < bdList.length; bdIdx += 1) {
        bd = bdList[bdIdx];
        if (bd.pocket.id === pocket.id) {
          continue;
        }
        var oDef = S.ITEMS[bItemId];
        var oIcon = U.itemIconHtml(oDef, 'row-item-icon');
        rightRows += (
          '<div class="inv-item-card" data-hover-entity="item" data-hover-id="' + U.escapeHtml(bItemId) + '" data-hover-qty="' + bd.qty + '">' +
            '<div class="inv-item-row">' +
              '<div class="inv-item-info">' +
                '<span class="inv-item-title-line">' +
                  renderPocketBadgeHtml(bd.pocket, 0) +
                  '<span class="inv-item-qty-left">×' + S.formatNumber(bd.qty) + '</span>' +
                  '<strong class="inv-item-name">' + (oIcon ? oIcon + ' ' : '') + U.escapeHtml(oDef.name) + '</strong>' +
                '</span>' +
              '</div>' +
              '<div class="inv-item-actions" style="display:flex;gap:5px;">' +
                (editable
                  ? '<button type="button" class="btn btn-primary btn-sm" data-pocket-move-in="' + U.escapeHtml(bItemId) + '|' + U.escapeHtml(bd.pocket.id) + '|' + U.escapeHtml(pocket.id) + '|1">+1</button>' +
                    '<button type="button" class="btn btn-ghost btn-sm" data-pocket-move-in="' + U.escapeHtml(bItemId) + '|' + U.escapeHtml(bd.pocket.id) + '|' + U.escapeHtml(pocket.id) + '|all">Tutti</button>'
                  : '') +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }
    }
    var rightHtml = rightRows
      ? '<div class="inv-item-list">' + rightRows + '</div>'
      : '<p class="section-subtitle">Nessun altro oggetto nelle altre tasche.</p>';

    return (
      navHtml +
      customizeHtml +
      '<div class="panel" style="margin-bottom:10px;">' +
        '<div class="panel-title"><span>' + getPatchIconHtml() + ' Slot Pezze</span></div>' +
        patchSlotsHtml +
      '</div>' +
      '<div class="grid-2 pocket-modal-lists-grid">' +
        '<div class="panel pocket-modal-list-panel">' +
          '<div class="panel-title">' +
            '<span>In questa tasca</span>' +
            '<span class="pocket-in-title-right">' +
              renderPocketBadgeHtml(pocket, 0) +
              (editable && otherPocketsOpts
                ? '<select id="pocket-move-target" class="input-field pocket-move-select" aria-label="Tasca destinazione">' + otherPocketsOpts + '</select>'
                : '') +
            '</span>' +
          '</div>' +
          '<div class="pocket-modal-list-scroll">' + leftHtml + '</div>' +
        '</div>' +
        '<div class="panel pocket-modal-list-panel">' +
          '<div class="panel-title"><span>Altri oggetti nello Zaino</span></div>' +
          '<div class="pocket-modal-list-scroll">' + rightHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function commitPocketLetterInput(silentNoChange) {
    if (!pocketModalState.editable || (S.state.mission && S.state.mission.active)) {
      return true;
    }
    var pocket = S.getPocketById(pocketModalState.pocketId);
    var inp = document.getElementById('pocket-letter-input');
    if (!pocket || !inp) {
      return true;
    }
    var raw = String(inp.value || '').trim().toUpperCase();
    if (!raw) {
      inp.value = pocket.letter;
      return true;
    }
    if (raw === String(pocket.letter || '').toUpperCase()) {
      return Boolean(silentNoChange);
    }
    var res = S.setPocketLetter(pocket.id, raw);
    if (!res.ok) {
      U.showToast(res.message, 'err');
      inp.value = pocket.letter;
      return false;
    }
    return true;
  }

  function flushPocketModalChanges() {
    commitPocketLetterInput(true);
    pocketModalState.colorPaletteOpen = false;
    var wasEditable = Boolean(pocketModalState.editable) && !(S.state.mission && S.state.mission.active);
    if (wasEditable && typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('pocket_modal_close');
    }
  }

  function closeColorPalettePopupOnly() {
    pocketModalState.colorPaletteOpen = false;
    var pop = document.querySelector('#modal-body .pocket-color-popover');
    if (pop && pop.parentNode) {
      pop.parentNode.removeChild(pop);
    }
    var toggleBtn = document.querySelector('#modal-body [data-pocket-toggle-palette]');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
  }

  function ensurePocketModalInputListeners() {
    if (pocketModalState.listenersBound) {
      return;
    }
    var modalBody = document.getElementById('modal-body');
    var modalRoot = document.getElementById('modal-root');
    if (!modalBody) {
      return;
    }
    pocketModalState.listenersBound = true;

    modalBody.addEventListener('pointerdown', function () {
      pocketModalState.pointerDownInside = true;
    }, true);

    window.addEventListener('pointerup', function () {
      if (!pocketModalState.pointerDownInside) {
        return;
      }
      pocketModalState.pointerDownInside = false;
      if (pocketModalState.pendingLetterCommit) {
        window.setTimeout(function () {
          if (pocketModalState.pendingLetterCommit) {
            pocketModalState.pendingLetterCommit = false;
            commitPocketLetterInput(true);
          }
        }, 0);
      }
    }, true);

    if (modalRoot) {
      modalRoot.addEventListener('click', function (ev) {
        if (pocketModalState.colorPaletteOpen && !ev.target.closest('.pocket-color-picker-wrap')) {
          closeColorPalettePopupOnly();
        }
      });
    }

    modalBody.addEventListener('input', function (ev) {
      if (ev.target && ev.target.id === 'pocket-letter-input') {
        var clean = String(ev.target.value || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 1);
        if (ev.target.value !== clean) {
          ev.target.value = clean;
        }
      }
    });

    modalBody.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'pocket-move-target') {
        pocketModalState.moveTargetId = ev.target.value || '';
      }
    });

    modalBody.addEventListener('focusout', function (ev) {
      if (ev.target && ev.target.id === 'pocket-letter-input') {
        if (pocketModalState.pointerDownInside) {
          pocketModalState.pendingLetterCommit = true;
        } else {
          commitPocketLetterInput(true);
        }
      }
    });

    modalBody.addEventListener('keydown', function (ev) {
      if (ev.target && ev.target.id === 'pocket-letter-input' && ev.key === 'Enter') {
        ev.preventDefault();
        pocketModalState.pendingLetterCommit = false;
        commitPocketLetterInput(true);
        ev.target.blur();
      }
    });
  }

  function pickFirstOtherPocketId(pocketId) {
    var all = getPocketsOrderedByGrid();
    var i;
    for (i = 0; i < all.length; i += 1) {
      if (all[i].id !== pocketId) {
        return all[i].id;
      }
    }
    return '';
  }

  function openPocketModal(pocketId, options) {
    var pocket = S.getPocketById(pocketId);
    if (!pocket) {
      return;
    }
    ensurePocketModalInputListeners();
    pocketModalState.pocketId = pocket.id;
    pocketModalState.editable = Boolean(options && options.editable) && !(S.state.mission && S.state.mission.active);
    pocketModalState.colorPaletteOpen = false;
    pocketModalState.moveTargetId = pickFirstOtherPocketId(pocket.id);
    U.openModal('🗂️ Tasca ' + pocket.letter + (pocket.isDefault ? ' ★ (Default)' : ''), renderPocketModalBody(), {
      kind: 'pocket_detail',
      size: 'xl'
    });
  }

  function refreshPocketModal() {
    if (S.uiState.activeModalKind !== 'pocket_detail' || !pocketModalState.pocketId) {
      return;
    }
    var pocket = S.getPocketById(pocketModalState.pocketId);
    var titleEl = document.getElementById('modal-title');
    var bodyEl = document.getElementById('modal-body');
    if (pocket && titleEl) {
      titleEl.textContent = '🗂️ Tasca ' + pocket.letter + (pocket.isDefault ? ' ★ (Default)' : '');
    }
    if (bodyEl) {
      bodyEl.innerHTML = renderPocketModalBody();
    }
  }

  // --- Spin Modale (Potenzia Pezza Liv. 1->5 e Reroll) ---

  function getSpinPool() {
    var p = S.getPatchByUid(spinState.patchUid);
    if (!p) {
      return [];
    }
    if (spinState.mode === 'upgrade_lv5') {
      var out5 = [];
      var i;
      for (i = 0; i < p.buffs.length; i += 1) {
        out5.push({
          labelHtml: U.renderRichTextHtml(S.formatPatchBuffText(p.buffs[i], false)) + ' → <strong>' + U.renderRichTextHtml(S.formatPatchBuffText(p.buffs[i], true)) + '</strong>'
        });
      }
      return out5;
    }
    var list = S.PATCH_EFFECTS || [];
    var out = [];
    var j;
    for (j = 0; j < list.length; j += 1) {
      out.push({
        labelHtml: U.renderRichTextHtml(S.formatPatchBuffText(list[j].id, false))
      });
    }
    return out;
  }

  function renderSpinModalBody() {
    var p = S.getPatchByUid(spinState.patchUid);
    if (!p) {
      return '<p class="section-subtitle">Pezza non trovata.</p>';
    }
    var pool = getSpinPool();
    var cards = '';
    var i, isFav;
    for (i = 0; i < pool.length; i += 1) {
      isFav = i === spinState.favoriteIndex;
      cards += (
        '<button type="button" class="patch-pick-card' + (isFav ? ' selected' : '') + '" data-spin-pick-fav="' + i + '">' +
          '<span class="patch-pick-text">' + pool[i].labelHtml + '</span>' +
          (isFav ? '<span class="badge badge-cyan">+5%</span>' : '') +
        '</button>'
      );
    }
    var heading = spinState.mode === 'reroll'
      ? 'Scegli il potenziamento che vorresti ottenere (+5% probabilità) per sostituire lo slot #' + (spinState.buffSlotIdx + 1) + ':'
      : (spinState.mode === 'upgrade_lv5'
          ? 'Scegli quale potenziamento della pezza vorresti migliorare al Liv. 5 (+5% probabilità):'
          : 'Scegli il potenziamento che vorresti ottenere (+5% probabilità):');
    return (
      '<p class="section-subtitle" style="margin-bottom:10px;">' + heading + '</p>' +
      '<div class="patch-pick-grid">' + cards + '</div>' +
      '<div class="patch-spin-stage hidden" id="patch-spin-stage">' +
        '<div class="patch-spin-needle"></div>' +
        '<div class="patch-spin-track" id="patch-spin-track"></div>' +
      '</div>' +
      '<div id="patch-spin-result" class="patch-spin-result hidden"></div>' +
      '<div class="btn-row" style="margin-top:12px;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-primary" id="btn-start-patch-spin">Avvia Spinnata</button>' +
      '</div>'
    );
  }

  function flushPendingSpinCommit() {
    if (spinState.timerId) {
      window.clearTimeout(spinState.timerId);
      spinState.timerId = null;
    }
    if (spinState.pendingCommit) {
      var fn = spinState.pendingCommit;
      spinState.pendingCommit = null;
      spinState.active = false;
      fn();
    } else {
      spinState.active = false;
    }
  }

  function openPatchUpgradeModal(patchUid) {
    var p = S.getPatchByUid(patchUid);
    if (!p || !S.canUpgradePatch(p)) {
      U.showToast('Esperienza insufficiente per potenziare questa pezza.', 'err');
      return;
    }
    if (S.uiState && S.uiState.activeModalKind === 'pocket_detail') {
      flushPocketModalChanges();
    }
    spinState.active = false;
    spinState.pendingCommit = null;
    spinState.mode = p.level === 4 ? 'upgrade_lv5' : 'upgrade_new';
    spinState.patchUid = p.uid;
    spinState.favoriteIndex = 0;
    U.openModal('⭐ Potenzia Pezza ' + p.uid + ' (Liv. ' + p.level + ' → ' + (p.level + 1) + ')', renderSpinModalBody(), {
      kind: 'patch_spin',
      size: 'wide'
    });
  }

  function openPatchRerollSpinModal(patchUid, buffSlotIdx, applicatoreSource, applicatorePocketId) {
    spinState.active = false;
    spinState.pendingCommit = null;
    spinState.mode = 'reroll';
    spinState.patchUid = patchUid;
    spinState.buffSlotIdx = buffSlotIdx;
    spinState.applicatoreSource = applicatoreSource || 'backpack';
    spinState.applicatorePocketId = applicatorePocketId || '';
    spinState.favoriteIndex = 0;
    U.openModal('🎲 Reroll Pezza ' + patchUid, renderSpinModalBody(), {
      kind: 'patch_spin',
      size: 'wide'
    });
  }

  function launchPatchSpinAnimation() {
    if (spinState.active) {
      return;
    }
    var pool = getSpinPool();
    if (pool.length === 0) {
      return;
    }
    var prep;
    if (spinState.mode === 'reroll') {
      prep = S.startPatchRerollSpin(spinState.patchUid, spinState.buffSlotIdx, spinState.favoriteIndex, spinState.applicatoreSource, spinState.applicatorePocketId);
    } else {
      prep = S.preparePatchUpgradeSpin(spinState.patchUid, spinState.favoriteIndex);
    }
    if (!prep || !prep.ok) {
      U.showToast((prep && prep.message) || 'Impossibile avviare la spinnata.', 'err');
      return;
    }

    var winnerIdx = prep.winnerIndex;
    var stage = document.getElementById('patch-spin-stage');
    var track = document.getElementById('patch-spin-track');
    var resultEl = document.getElementById('patch-spin-result');
    var startBtn = document.getElementById('btn-start-patch-spin');
    var pickBtns = document.querySelectorAll('#modal-body [data-spin-pick-fav]');
    var k;
    for (k = 0; k < pickBtns.length; k += 1) {
      pickBtns[k].disabled = true;
    }
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.textContent = 'Estrazione in corso...';
    }
    if (stage) { stage.classList.remove('hidden'); }
    if (resultEl) { resultEl.classList.add('hidden'); }

    var tileCount = 34;
    var winPos = 26;
    var tileW = 210;
    var gap = 8;
    var step = tileW + gap;
    var stripHtml = '';
    var i, idx;
    for (i = 0; i < tileCount; i += 1) {
      idx = i === winPos ? winnerIdx : S.randomInt(0, pool.length - 1);
      stripHtml += (
        '<div class="patch-spin-tile' + (i === winPos ? ' is-winner' : '') + '">' +
          '<span>' + pool[idx].labelHtml + '</span>' +
        '</div>'
      );
    }
    if (track) {
      track.style.transition = 'none';
      track.style.transform = 'translateX(0px)';
      track.innerHTML = stripHtml;
      void track.offsetWidth;
      var stageW = stage ? stage.clientWidth : 640;
      var targetX = Math.round(winPos * step + tileW / 2 - stageW / 2);
      track.style.transition = 'transform 2.2s cubic-bezier(0.12, 0.82, 0.18, 1)';
      track.style.transform = 'translateX(-' + targetX + 'px)';
    }

    spinState.active = true;
    spinState.pendingCommit = function () {
      var res = spinState.mode === 'reroll'
        ? S.commitPatchReroll(spinState.patchUid, spinState.buffSlotIdx, winnerIdx)
        : S.commitPatchUpgrade(spinState.patchUid, winnerIdx);
      if (res && res.ok) {
        U.showToast(res.message, 'ok');
      }
    };

    spinState.timerId = window.setTimeout(function () {
      spinState.timerId = null;
      var winEl = track ? track.querySelector('.patch-spin-tile.is-winner') : null;
      if (winEl) {
        winEl.classList.add('revealed');
      }
      if (resultEl) {
        resultEl.innerHTML = '<strong>Risultato ottenuto:</strong> ' + pool[winnerIdx].labelHtml;
        resultEl.classList.remove('hidden');
      }
      if (startBtn) {
        startBtn.disabled = false;
        startBtn.setAttribute('data-spin-done-close', '1');
        startBtn.textContent = 'Chiudi';
      }
      flushPendingSpinCommit();
    }, 2300);
  }

  // --- Modale Applicatore Sorfilatura ---

  function renderApplicatoreModalBody() {
    if (applicatoreState.step === 'menu') {
      return (
        '<p class="section-subtitle" style="margin-bottom:12px;">Scegli la modalità di utilizzo dell\'<strong>Applicatore Sorfilatura</strong>:</p>' +
        '<div class="grid-2">' +
          '<button type="button" class="target-pick-btn app-mode-btn" data-app-mode="unlock_slot">' +
            '<strong>1) Sblocco Slot Pezza</strong>' +
            '<span class="section-subtitle" style="margin:4px 0 0;">Sblocca uno slot Pezza (max 2) in una tasca dello Zaino.</span>' +
          '</button>' +
          '<button type="button" class="target-pick-btn app-mode-btn" data-app-mode="reroll_pick_patch">' +
            '<strong>2) Reroll Pezza</strong>' +
            '<span class="section-subtitle" style="margin:4px 0 0;">Riesegui la spinnata su 1 potenziamento di una pezza non applicata (-1 ' + U.ddIconHtml() + ').</span>' +
          '</button>' +
        '</div>'
      );
    }

    if (applicatoreState.step === 'unlock_slot') {
      var pockets = S.getPockets();
      var rows = '';
      var i, p;
      for (i = 0; i < pockets.length; i += 1) {
        p = pockets[i];
        rows += (
          '<button type="button" class="target-pick-btn" data-app-unlock-pocket="' + U.escapeHtml(p.id) + '">' +
            '<span>' + renderPocketBadgeHtml(p, 0) + ' <strong>Tasca ' + U.escapeHtml(p.letter) + '</strong>' + (p.isDefault ? ' (Default)' : '') + '</span>' +
            '<span class="mono">Slot sbloccati: ' + S.toInt(p.unlockedPatchSlots, 0) + ' / 2</span>' +
          '</button>'
        );
      }
      return (
        '<p class="section-subtitle" style="margin-bottom:10px;">Scegli la tasca in cui sbloccare il prossimo slot Pezza:</p>' +
        '<div class="target-pick-list">' + rows + '</div>' +
        '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn btn-ghost btn-sm" data-app-back="menu">◀ Indietro</button></div>'
      );
    }

    if (applicatoreState.step === 'reroll_pick_patch') {
      var freePatches = S.getUnattachedPatches();
      if (freePatches.length === 0) {
        return (
          '<p class="section-subtitle">Nessuna pezza non applicata disponibile per il Reroll.</p>' +
          '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn btn-ghost btn-sm" data-app-back="menu">◀ Indietro</button></div>'
        );
      }
      var pRows = '';
      var j, pz;
      for (j = 0; j < freePatches.length; j += 1) {
        pz = freePatches[j];
        pRows += (
          '<button type="button" class="target-pick-btn" data-app-reroll-patch="' + U.escapeHtml(pz.uid) + '">' +
            '<span>' + getPatchIconHtml() + ' <strong>Pezza ' + U.escapeHtml(pz.uid) + '</strong> · Liv. ' + pz.level + ' (' + (pz.location === 'cargo' ? 'Stiva' : 'Zaino') + ')</span>' +
            '<span class="mono">' + U.ddIconHtml() + ' ' + pz.dd + '/' + pz.maxDd + ' · ' + pz.buffs.length + ' buff</span>' +
          '</button>'
        );
      }
      return (
        '<p class="section-subtitle" style="margin-bottom:10px;">Scegli una pezza non applicata (serve almeno 1 ' + U.ddIconHtml() + ' e 1 potenziamento):</p>' +
        '<div class="target-pick-list">' + pRows + '</div>' +
        '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn btn-ghost btn-sm" data-app-back="menu">◀ Indietro</button></div>'
      );
    }

    if (applicatoreState.step === 'reroll_pick_buff') {
      var targetPatch = S.getPatchByUid(applicatoreState.patchUid);
      if (!targetPatch || targetPatch.buffs.length === 0) {
        return '<p class="section-subtitle">Nessun potenziamento da sostituire.</p>';
      }
      var bRows = '';
      var bIdx;
      for (bIdx = 0; bIdx < targetPatch.buffs.length; bIdx += 1) {
        bRows += (
          '<button type="button" class="target-pick-btn" data-app-reroll-buff="' + bIdx + '">' +
            '<span><strong>Slot #' + (bIdx + 1) + ':</strong> ' + U.renderRichTextHtml(S.formatPatchBuffText(targetPatch.buffs[bIdx])) + '</span>' +
          '</button>'
        );
      }
      return (
        '<p class="section-subtitle" style="margin-bottom:10px;">Scegli quale potenziamento della pezza <strong>' + U.escapeHtml(targetPatch.uid) + '</strong> vuoi sostituire:</p>' +
        '<div class="target-pick-list">' + bRows + '</div>' +
        '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn btn-ghost btn-sm" data-app-back="reroll_pick_patch">◀ Indietro</button></div>'
      );
    }

    return '';
  }

  function openApplicatoreModal(source, pocketId) {
    if (S.state.mission && S.state.mission.active) {
      U.showToast('Non puoi usare l\'Applicatore Sorfilatura durante una missione.', 'err');
      return;
    }
    applicatoreState.source = source || 'backpack';
    applicatoreState.pocketId = pocketId || '';
    applicatoreState.step = 'menu';
    applicatoreState.patchUid = null;
    U.openModal('Applicatore Sorfilatura', renderApplicatoreModalBody(), {
      kind: 'applicatore_modal'
    });
  }

  function refreshApplicatoreModal() {
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl && S.uiState.activeModalKind === 'applicatore_modal') {
      bodyEl.innerHTML = renderApplicatoreModalBody();
    }
  }

  // --- Modale Riparatore Pezza ---

  function getEligiblePatchesForRepair(source) {
    var inMission = Boolean(S.state.mission && S.state.mission.active);
    var list = S.getAllPatches();
    var out = [];
    var i, p;
    for (i = 0; i < list.length; i += 1) {
      p = list[i];
      if (inMission && p.location === 'cargo') {
        continue;
      }
      if (p.dd < p.maxDd) {
        out.push(p);
      }
    }
    return out;
  }

  function renderPatchRepairModalBody() {
    var srcMap = (repairModalState.source !== 'cargo' && repairModalState.pocketId && typeof S.getPocketItemsMap === 'function')
      ? S.getPocketItemsMap(repairModalState.pocketId)
      : (repairModalState.source === 'cargo' ? S.state.cargo.items : S.state.backpack.items);
    var owned = Math.max(0, S.toInt(srcMap && srcMap.riparatore_pezza, 0));
    var list = getEligiblePatchesForRepair(repairModalState.source);
    if (list.length === 0) {
      return '<p class="section-subtitle">Nessuna pezza danneggiata disponibile da riparare.</p>';
    }
    if (!repairModalState.patchUid) {
      repairModalState.patchUid = list[0].uid;
    }
    var selected = S.getPatchByUid(repairModalState.patchUid) || list[0];
    var maxQty = Math.max(1, Math.min(owned, selected.maxDd - selected.dd));
    repairModalState.qty = S.clampInt(repairModalState.qty, 1, maxQty, 1);

    var rows = '';
    var i, p, locLabel;
    for (i = 0; i < list.length; i += 1) {
      p = list[i];
      locLabel = p.location === 'pocket' ? ('Tasca ' + (S.getPocketById(p.pocketId) ? S.getPocketById(p.pocketId).letter : '?')) : (p.location === 'cargo' ? 'Stiva' : 'Zaino');
      rows += (
        '<button type="button" class="target-pick-btn' + (p.uid === selected.uid ? ' selected' : '') + '" data-repair-patch-pick="' + U.escapeHtml(p.uid) + '">' +
          '<span>' + getPatchIconHtml() + ' <strong>Pezza ' + U.escapeHtml(p.uid) + '</strong> · Liv. ' + p.level + ' (' + U.escapeHtml(locLabel) + ')</span>' +
          '<span class="mono">' + U.ddIconHtml() + ' ' + p.dd + ' / ' + p.maxDd + '</span>' +
        '</button>'
      );
    }

    return (
      '<p class="section-subtitle" style="margin-bottom:10px;">Scegli la pezza da riparare (disponibili: <strong>' + owned + '</strong> Riparatore Pezza):</p>' +
      '<div class="target-pick-list">' + rows + '</div>' +
      '<div class="controls-row controls-row-sep">' +
        '<span class="section-subtitle" style="margin:0;">Quantità da usare su <strong>' + U.escapeHtml(selected.uid) + '</strong> (' + selected.dd + ' → ' + (selected.dd + repairModalState.qty) + ' / ' + selected.maxDd + ' ' + U.ddIconHtml() + '):</span>' +
        '<div class="btn-row" style="gap:6px;align-items:center;">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-repair-patch-qty="-1"' + (repairModalState.qty <= 1 ? ' disabled' : '') + '>-</button>' +
          '<strong class="mono">' + repairModalState.qty + '</strong>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-repair-patch-qty="1"' + (repairModalState.qty >= maxQty ? ' disabled' : '') + '>+</button>' +
        '</div>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:12px;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-primary" id="btn-apply-patch-repair">Applica</button>' +
      '</div>'
    );
  }

  function openPatchRepairModal(source, pocketId) {
    var list = getEligiblePatchesForRepair(source || 'backpack');
    if (list.length === 0) {
      U.showToast('Nessuna pezza danneggiata da riparare.', 'err');
      return;
    }
    repairModalState.source = source || 'backpack';
    repairModalState.pocketId = pocketId || '';
    repairModalState.patchUid = list[0].uid;
    repairModalState.qty = 1;
    U.openModal('🔧 Riparatore Pezza', renderPatchRepairModalBody(), {
      kind: 'patch_repair_modal'
    });
  }

  function refreshPatchRepairModal() {
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl && S.uiState.activeModalKind === 'patch_repair_modal') {
      bodyEl.innerHTML = renderPatchRepairModalBody();
    }
  }

  // --- Pointer Drag & Drop Tasche sulla griglia fantasma ---

  var activePocketDrag = false;
  var activePocketDragCleanup = null;

  function abortPocketGridPointerDrag() {
    if (typeof activePocketDragCleanup === 'function') {
      activePocketDragCleanup();
    }
  }

  function handlePocketGridPointerDown(e) {
    if (e.button !== 0 || e.pointerType === 'touch') {
      return false;
    }
    if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
      return false;
    }
    if (activePocketDrag || (S.state.mission && S.state.mission.active)) {
      return false;
    }
    var tile = e.target.closest('.pocket-tile.is-editable[data-open-pocket]');
    if (!tile) {
      return false;
    }
    var pocketId = tile.getAttribute('data-open-pocket');
    var pocket = S.getPocketById(pocketId);
    if (!pocket) {
      return false;
    }

    var startX = e.clientX;
    var startY = e.clientY;
    var pointerId = e.pointerId;
    var started = false;
    var ghost = null;

    function clearCellHighlights() {
      var cells = document.querySelectorAll('.pocket-ghost-cell');
      var i;
      for (i = 0; i < cells.length; i += 1) {
        cells[i].classList.remove('pocket-cell-over', 'pocket-cell-bad');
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
        tile.classList.remove('dragging');
        clearCellHighlights();
      }
      activePocketDrag = false;
      activePocketDragCleanup = null;
    }

    function suppressNextClick(ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    function findTargetCell(clientX, clientY) {
      var grid = tile.closest('[data-pocket-grid]');
      if (!grid) {
        return null;
      }
      var rect = grid.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
      }
      var rows = S.toInt(S.POCKET_GRID_ROWS, 5);
      var cols = S.toInt(S.POCKET_GRID_COLS, 4);
      var c = Math.floor(((clientX - rect.left) / rect.width) * cols);
      var r = Math.floor(((clientY - rect.top) / rect.height) * rows);
      return {
        row: S.clampInt(r, 0, rows - 1, 0),
        col: S.clampInt(c, 0, cols - 1, 0)
      };
    }

    function onMove(ev) {
      if (ev.pointerId !== pointerId) {
        return;
      }
      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;
      if (!started) {
        if (dx * dx + dy * dy < 36) {
          return;
        }
        started = true;
        if (typeof U.hideEntityTooltip === 'function') {
          U.hideEntityTooltip();
        }
        document.body.classList.add('is-pointer-dragging');
        tile.classList.add('dragging');
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost-pill';
        ghost.innerHTML = renderPocketBadgeHtml(pocket, 0) + ' <strong>Tasca ' + U.escapeHtml(pocket.letter) + '</strong>';
        document.body.appendChild(ghost);
      }
      ev.preventDefault();
      if (ghost) {
        ghost.style.left = Math.round(ev.clientX + 14) + 'px';
        ghost.style.top = Math.round(ev.clientY + 12) + 'px';
      }
      clearCellHighlights();
      var cellPos = findTargetCell(ev.clientX, ev.clientY);
      if (!cellPos) {
        return;
      }
      var cellEl = document.querySelector('[data-pocket-cell="' + cellPos.row + '|' + cellPos.col + '"]');
      if (cellEl) {
        var canPlace = S.canPlacePocketAt(pocket.id, cellPos.row, cellPos.col, pocket.shape);
        cellEl.classList.add(canPlace ? 'pocket-cell-over' : 'pocket-cell-bad');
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
      var cellPos = findTargetCell(ev.clientX, ev.clientY);
      cleanup();
      document.addEventListener('click', suppressNextClick, true);
      window.setTimeout(function () {
        document.removeEventListener('click', suppressNextClick, true);
      }, 0);
      if (cellPos) {
        var moveRes = S.movePocketOnGrid(pocket.id, cellPos.row, cellPos.col);
        if (!moveRes.ok && moveRes.message) {
          U.showToast(moveRes.message, 'err');
        }
      }
    }

    function onCancel() { cleanup(); }
    function onKey(ev) { if (ev.key === 'Escape') { cleanup(); } }

    activePocketDrag = true;
    activePocketDragCleanup = cleanup;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', onCancel);
    return true;
  }

  // --- Click Handlers ---

  function renderPocketOrderModalBody() {
    var ordered = (typeof S.getOrderedPocketsForDisplay === 'function' ? S.getOrderedPocketsForDisplay() : [])
      .filter(function (p) { return !p.isDefault; });
    var html = '<p class="section-subtitle" style="margin-bottom:10px;">La tasca Default (★) compare sempre per prima in alto senza titolo. Usa <strong>▲</strong> e <strong>▼</strong> per impostare l\'ordine delle altre tasche nello Zaino.</p>';
    if (ordered.length === 0) {
      return html + '<p class="section-subtitle">Nessuna tasca secondaria disponibile.</p>';
    }
    html += '<div class="pocket-order-list">';
    var i, p, isFirst, isLast;
    for (i = 0; i < ordered.length; i += 1) {
      p = ordered[i];
      isFirst = i === 0;
      isLast = i === ordered.length - 1;
      html += (
        '<div class="pocket-order-row">' +
          '<div class="pocket-order-left">' +
            '<span class="pocket-order-pos mono">' + (i + 1) + '°</span>' +
            renderPocketBadgeHtml(p, 0) +
            '<strong>Tasca ' + U.escapeHtml(p.letter) + '</strong>' +
          '</div>' +
          '<div class="pocket-order-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-pocket-order-move="' + U.escapeHtml(p.id) + '|-1"' + (isFirst ? ' disabled' : '') + ' aria-label="Sposta su">▲</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-pocket-order-move="' + U.escapeHtml(p.id) + '|1"' + (isLast ? ' disabled' : '') + ' aria-label="Sposta giù">▼</button>' +
          '</div>' +
        '</div>'
      );
    }
    html += '</div>';
    return html;
  }

  function openPocketOrderModal() {
    U.openModal('↕️ Ordine Tasche nello Zaino', renderPocketOrderModalBody(), {
      kind: 'pocket_order'
    });
  }

  function refreshPocketOrderModal() {
    if (S.uiState.activeModalKind !== 'pocket_order') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderPocketOrderModalBody();
    }
  }

  function handlePocketAreaClick(e) {
    if (e.target.closest('#btn-open-pocket-order')) {
      openPocketOrderModal();
      return true;
    }

    if (e.target.closest('[data-toggle-hide-empty-pockets]')) {
      if (typeof S.toggleHideEmptyPockets === 'function') {
        S.toggleHideEmptyPockets();
      }
      return true;
    }

    if (e.target.closest('#btn-unlock-pocket')) {
      var uRes = S.unlockNewPocket();
      U.showToast(uRes.message, uRes.ok ? 'ok' : 'err');
      return true;
    }

    var upBtn = e.target.closest('[data-patch-upgrade]');
    if (upBtn) {
      openPatchUpgradeModal(upBtn.getAttribute('data-patch-upgrade'));
      return true;
    }

    var tile = e.target.closest('[data-open-pocket]');
    if (tile) {
      openPocketModal(tile.getAttribute('data-open-pocket'), {
        editable: tile.getAttribute('data-pocket-editable') === '1'
      });
      return true;
    }

    return false;
  }

  function handlePocketModalClick(e) {
    if (pocketModalState.pendingLetterCommit) {
      pocketModalState.pendingLetterCommit = false;
      commitPocketLetterInput(true);
    }

    var orderBtn = e.target.closest('[data-pocket-order-move]');
    if (orderBtn) {
      var oParts = orderBtn.getAttribute('data-pocket-order-move').split('|');
      var oRes = S.movePocketDisplayOrder(oParts[0], S.toInt(oParts[1], 0));
      if (!oRes.ok && oRes.message) {
        U.showToast(oRes.message, 'err');
      } else {
        refreshPocketOrderModal();
      }
      return true;
    }

    // Navigazione carosello tasche (ordine griglia dall'alto->basso, sx->dx)
    var navBtn = e.target.closest('[data-pocket-nav]');
    if (navBtn) {
      commitPocketLetterInput(true);
      var ordered = getPocketsOrderedByGrid();
      if (ordered.length >= 2) {
        var curIdx = 0;
        var ni;
        for (ni = 0; ni < ordered.length; ni += 1) {
          if (ordered[ni].id === pocketModalState.pocketId) {
            curIdx = ni;
            break;
          }
        }
        var delta = S.toInt(navBtn.getAttribute('data-pocket-nav'), 0);
        var nextIdx = (((curIdx + delta) % ordered.length) + ordered.length) % ordered.length;
        pocketModalState.pocketId = ordered[nextIdx].id;
        pocketModalState.colorPaletteOpen = false;
        pocketModalState.moveTargetId = pickFirstOtherPocketId(pocketModalState.pocketId);
        refreshPocketModal();
      }
      return true;
    }

    // Palette colori popover
    if (e.target.closest('[data-pocket-toggle-palette]')) {
      pocketModalState.colorPaletteOpen = !pocketModalState.colorPaletteOpen;
      refreshPocketModal();
      return true;
    }

    var colorBtn = e.target.closest('[data-pocket-set-color]');
    if (colorBtn) {
      S.setPocketColor(pocketModalState.pocketId, colorBtn.getAttribute('data-pocket-set-color'));
      pocketModalState.colorPaletteOpen = false;
      refreshPocketModal();
      return true;
    }

    if (pocketModalState.colorPaletteOpen && !e.target.closest('.pocket-color-picker-wrap')) {
      closeColorPalettePopupOnly();
    }

    var shapeBtn = e.target.closest('[data-pocket-set-shape]');
    if (shapeBtn) {
      var sRes = S.setPocketShape(pocketModalState.pocketId, shapeBtn.getAttribute('data-pocket-set-shape'));
      if (!sRes.ok) {
        U.showToast(sRes.message, 'err');
      } else {
        refreshPocketModal();
      }
      return true;
    }

    var attachBtn = e.target.closest('[data-patch-attach]');
    if (attachBtn) {
      var aParts = attachBtn.getAttribute('data-patch-attach').split('|');
      var aRes = S.attachPatchToPocket(aParts[0], aParts[1]);
      U.showToast(aRes.message, aRes.ok ? 'ok' : 'err');
      if (aRes.ok) { refreshPocketModal(); }
      return true;
    }

    var detachBtn = e.target.closest('[data-patch-detach]');
    if (detachBtn) {
      var dRes = S.detachPatchFromPocket(detachBtn.getAttribute('data-patch-detach'));
      U.showToast(dRes.message, dRes.ok ? 'ok' : 'err');
      if (dRes.ok) { refreshPocketModal(); }
      return true;
    }

    var moveInBtn = e.target.closest('[data-pocket-move-in]');
    if (moveInBtn) {
      var miParts = moveInBtn.getAttribute('data-pocket-move-in').split('|');
      var miRes = S.moveItemBetweenPockets(miParts[0], miParts[1], miParts[2], miParts[3] === 'all' ? 'all' : S.toInt(miParts[3], 1));
      if (!miRes.ok) { U.showToast(miRes.message, 'err'); }
      else { refreshPocketModal(); }
      return true;
    }

    var moveOutBtn = e.target.closest('[data-pocket-move-out]');
    if (moveOutBtn) {
      var selEl = document.getElementById('pocket-move-target');
      var targetPid = selEl ? selEl.value : pocketModalState.moveTargetId;
      pocketModalState.moveTargetId = targetPid;
      var moParts = moveOutBtn.getAttribute('data-pocket-move-out').split('|');
      var moRes = S.moveItemBetweenPockets(moParts[0], moParts[1], targetPid, moParts[2] === 'all' ? 'all' : S.toInt(moParts[2], 1));
      if (!moRes.ok) { U.showToast(moRes.message, 'err'); }
      else { refreshPocketModal(); }
      return true;
    }

    // Spin modal
    var favBtn = e.target.closest('[data-spin-pick-fav]');
    if (favBtn && !spinState.active) {
      spinState.favoriteIndex = S.toInt(favBtn.getAttribute('data-spin-pick-fav'), 0);
      var bEl = document.getElementById('modal-body');
      if (bEl && S.uiState.activeModalKind === 'patch_spin') {
        bEl.innerHTML = renderSpinModalBody();
      }
      return true;
    }

    var spinStartBtn = e.target.closest('#btn-start-patch-spin');
    if (spinStartBtn) {
      if (spinStartBtn.getAttribute('data-spin-done-close') === '1') {
        U.closeModal();
      } else {
        launchPatchSpinAnimation();
      }
      return true;
    }

    // Applicatore Sorfilatura modal
    var appModeBtn = e.target.closest('[data-app-mode]');
    if (appModeBtn) {
      applicatoreState.step = appModeBtn.getAttribute('data-app-mode');
      refreshApplicatoreModal();
      return true;
    }
    var appBackBtn = e.target.closest('[data-app-back]');
    if (appBackBtn) {
      applicatoreState.step = appBackBtn.getAttribute('data-app-back');
      refreshApplicatoreModal();
      return true;
    }
    var appUnlockBtn = e.target.closest('[data-app-unlock-pocket]');
    if (appUnlockBtn) {
      var uSlotRes = S.unlockPocketPatchSlot(appUnlockBtn.getAttribute('data-app-unlock-pocket'), applicatoreState.source, applicatoreState.pocketId);
      U.showToast(uSlotRes.message, uSlotRes.ok ? 'ok' : 'err');
      if (uSlotRes.ok) { U.closeModal(); }
      return true;
    }
    var appPatchBtn = e.target.closest('[data-app-reroll-patch]');
    if (appPatchBtn) {
      var rUid = appPatchBtn.getAttribute('data-app-reroll-patch');
      var rP = S.getPatchByUid(rUid);
      if (!rP || rP.location === 'pocket') {
        U.showToast('Stacca prima la pezza dalla tasca.', 'err');
        return true;
      }
      if (rP.dd < 1) {
        U.showToast('Durabilità insufficiente (0): ripara prima la pezza.', 'err');
        return true;
      }
      if (!rP.buffs || rP.buffs.length === 0) {
        U.showToast('Questa pezza non ha ancora potenziamenti da sostituire.', 'err');
        return true;
      }
      applicatoreState.patchUid = rUid;
      applicatoreState.step = 'reroll_pick_buff';
      refreshApplicatoreModal();
      return true;
    }
    var appBuffBtn = e.target.closest('[data-app-reroll-buff]');
    if (appBuffBtn) {
      openPatchRerollSpinModal(
        applicatoreState.patchUid,
        S.toInt(appBuffBtn.getAttribute('data-app-reroll-buff'), 0),
        applicatoreState.source,
        applicatoreState.pocketId
      );
      return true;
    }

    // Riparatore Pezza modal
    var repPickBtn = e.target.closest('[data-repair-patch-pick]');
    if (repPickBtn) {
      repairModalState.patchUid = repPickBtn.getAttribute('data-repair-patch-pick');
      repairModalState.qty = 1;
      refreshPatchRepairModal();
      return true;
    }
    var repQtyBtn = e.target.closest('[data-repair-patch-qty]');
    if (repQtyBtn) {
      repairModalState.qty += S.toInt(repQtyBtn.getAttribute('data-repair-patch-qty'), 0);
      refreshPatchRepairModal();
      return true;
    }
    if (e.target.closest('#btn-apply-patch-repair')) {
      var rpRes = S.repairPatchWithItem(repairModalState.patchUid, repairModalState.source, repairModalState.qty, repairModalState.pocketId);
      U.showToast(rpRes.message, rpRes.ok ? 'ok' : 'err');
      if (rpRes.ok) { U.closeModal(); }
      return true;
    }

    return false;
  }

  U.renderPocketBadgeHtml = renderPocketBadgeHtml;
  U.renderItemPocketsLineHtml = renderItemPocketsLineHtml;
  U.renderPocketBonusTooltipHtml = renderPocketBonusTooltipHtml;
  U.renderPatchHoverHtml = renderPatchHoverHtml;
  U.renderPocketHoverHtml = renderPocketHoverHtml;
  U.renderPocketGridPanel = renderPocketGridPanel;
  U.openPocketModal = openPocketModal;
  U.refreshPocketModal = refreshPocketModal;
  U.openPocketOrderModal = openPocketOrderModal;
  U.refreshPocketOrderModal = refreshPocketOrderModal;
  U.flushPocketModalChanges = flushPocketModalChanges;
  U.openPatchUpgradeModal = openPatchUpgradeModal;
  U.openApplicatoreModal = openApplicatoreModal;
  U.openPatchRepairModal = openPatchRepairModal;
  U.flushPendingSpinCommit = flushPendingSpinCommit;
  U.handlePocketGridPointerDown = handlePocketGridPointerDown;
  U.abortPocketGridPointerDrag = abortPocketGridPointerDrag;
  U.handlePocketAreaClick = handlePocketAreaClick;
  U.handlePocketModalClick = handlePocketModalClick;
})();
