// js/ui-loot.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function formatAlgebraicWeight(startW, deltaW, maxW) {
    if (S.toWeightTenths(deltaW) === 0) {
      return '<span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(startW) + ' / ' + S.formatWeight(maxW) + ' pt.</span>';
    }
    var deltaTenths = S.toWeightTenths(deltaW);
    var signStr = deltaTenths > 0 ? '+' + S.formatWeight(deltaW) : '-' + S.formatWeight(Math.abs(deltaW));
    var endW = S.fromWeightTenths(S.toWeightTenths(startW) + deltaTenths);
    return (
      '<span class="weight-text">' +
      U.weightIconHtml() + ' ' + S.formatWeight(startW) + ' ' + signStr + ' = ' + S.formatWeight(endW) + ' / ' + S.formatWeight(maxW) + ' pt.' +
      '</span>'
    );
  }

  function renderLootEntryRow(e) {
    var isDrop = e.origin === 'drop';
    var rowClasses = 'loot-item-row' + (isDrop ? ' loot-item-drop' : '');
    var labelIcon = e.icon ? e.icon + ' ' : '';
    var totalW = S.fromWeightTenths(S.toWeightTenths(e.weight) * S.toInt(e.qty, 1));

    var titleHtml = '';
    var hoverAttrs = '';
    var qtyBadgeHtml = '';
    var hasQtyCorner = false;
    if (e.kind === 'equip') {
      var eqSlotMeta = S.EQUIP_SLOTS && S.EQUIP_SLOTS[e.slot];
      var eqIconStr = e.icon || (eqSlotMeta && eqSlotMeta.icon) || '';
      var eqIconPrefix = eqIconStr ? eqIconStr + ' ' : '';
      var hasValidUid = e.uid && typeof e.uid === 'string' && e.uid.trim() !== '' && e.uid !== 'undefined' && e.uid !== 'null';
      titleHtml = '<span class="equip-text-' + U.escapeHtml(e.slot) + '"><strong>' + U.escapeHtml(eqIconPrefix + e.name) + '</strong></span>' + (hasValidUid ? ' <span class="badge badge-step">' + U.escapeHtml(e.uid) + '</span>' : '');
      hoverAttrs = ' data-hover-entity="equip" data-hover-id="' + U.escapeHtml(e.id) + '" data-hover-dd="' + S.toInt(e.maxDd, 0) + '"';
    } else if (e.kind === 'book') {
      titleHtml = '<strong>' + U.escapeHtml(labelIcon + e.name) + '</strong>';
      hoverAttrs = ' data-hover-entity="book" data-hover-id="' + U.escapeHtml(e.id) + '"';
    } else if (e.kind === 'ammo') {
      var ammoCargo = (e.list === 4 || (e.list === 2 && e.dest === 'cargo'));
      var ammoWeightDisp = S.formatWeight(totalW) + ' pt.';
      titleHtml = '<strong>' + U.ammoIconHtml(null, 'row-item-icon') + ' Munizioni</strong> · <span class="weight-text">' + U.weightIconHtml() + ' ' + ammoWeightDisp + '</span>' + (e.fromStatus ? ' <span class="badge badge-step">da ' + U.icon('modules', 'status') + '</span>' : '');
      hoverAttrs = ' data-hover-entity="ammo" data-hover-id="ammo" data-hover-qty="' + S.toInt(e.qty, 1) + '"' + (ammoCargo ? ' data-hover-cargo="1"' : '');
      qtyBadgeHtml = '<span class="qty-corner-badge">' + S.formatNumber(e.qty) + '×</span>';
      hasQtyCorner = true;
    } else {
      var lootItemIcon = U.itemIconHtml(S.ITEMS[e.id] || { icon: e.icon, name: e.name }, 'row-item-icon');
      titleHtml = '<strong>' + (lootItemIcon ? lootItemIcon + ' ' : '') + U.escapeHtml(e.name) + '</strong> · <span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(totalW) + ' pt.</span>' + (e.fromStatus ? ' <span class="badge badge-step">da ' + U.icon('modules', 'status') + '</span>' : '');
      hoverAttrs = ' data-hover-entity="item" data-hover-id="' + U.escapeHtml(e.id) + '" data-hover-qty="' + S.toInt(e.qty, 1) + '"';
      qtyBadgeHtml = '<span class="qty-corner-badge">' + S.formatNumber(e.qty) + '×</span>';
      hasQtyCorner = true;
    }

    var subHtml = '';
    var splitBtn = '';
    var actionAttrs = '';

    if (e.list === 2) {
      if (e.kind === 'equip') {
        subHtml = '<span class="loot-item-dest">→ ' + U.icon('modules', 'equip') + ' Equipaggiamento</span>';
      } else if (e.kind === 'book') {
        subHtml = e.alreadyOwned
          ? '<span class="loot-item-dest val-credits">' + U.creditsIconHtml() + ' + ' + S.formatNumber(e.duplicateCredits || S.BOOK_DUPLICATE_CREDITS || 2000) + '</span>'
          : '<span class="loot-item-dest">→ ' + U.icon('modules', 'library') + ' Biblioteca</span>';
      } else {
        var destLabel = e.dest === 'cargo' ? U.icon('modules', 'cargo') + ' Stiva' : U.icon('modules', 'backpack') + ' Zaino';
        subHtml = '<span class="loot-item-dest">→ ' + destLabel + '</span>';
        actionAttrs = ' data-loot-toggle-dest="' + U.escapeHtml(e.entryId) + '" title="Clicca per cambiare destinazione (Zaino ↔ Stiva) o trascina"';
        if (e.qty > 1) {
          splitBtn = '<button type="button" class="btn btn-ghost btn-sm loot-split-btn" data-loot-split="' + U.escapeHtml(e.entryId) + '" title="Scorpora 1 unità">÷</button>';
        }
      }
    } else if (e.list === 1) {
      if (e.origin === 'backpack' || e.origin === 'cargo') {
        var origLabel = e.origin === 'backpack' ? U.icon('modules', 'backpack') + ' Zaino' : U.icon('modules', 'cargo') + ' Stiva';
        subHtml = '<span class="loot-item-dest">da ' + origLabel + ' (clicca per ripristinare)</span>';
        actionAttrs = ' data-loot-restore="' + U.escapeHtml(e.entryId) + '"';
      } else {
        subHtml = '<span class="loot-item-dest">Trascina in Oggetti raccolti per tenere</span>';
      }
    }

    if (hasQtyCorner) {
      rowClasses += ' has-qty-corner';
    }
    if (splitBtn) {
      rowClasses += ' has-loot-split';
    }
    return (
      '<div class="' + rowClasses + '" data-loot-entry="' + U.escapeHtml(e.entryId) + '"' + hoverAttrs + actionAttrs + '>' +
        '<div class="loot-item-main">' +
          '<div class="loot-item-title">' + titleHtml + '</div>' +
          (subHtml ? '<div>' + subHtml + '</div>' : '') +
        '</div>' +
        (splitBtn ? '<div class="loot-item-side">' + splitBtn + '</div>' : '') +
        qtyBadgeHtml +
      '</div>'
    );
  }

  function renderLootColumn(listNum, draft, stats) {
    var entries = [];
    var i, e;
    for (i = 0; i < draft.entries.length; i += 1) {
      e = draft.entries[i];
      if (e.list === listNum) {
        entries.push(e);
      }
    }

    var title = '';
    var colClass = 'loot-col ';
    var weightHtml = '';
    var subWeightHtml = '';

    if (listNum === 1) {
      title = 'A Terra';
      colClass += 'loot-col-ground';
      weightHtml = '<span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(stats.groundWeight) + ' pt. / ∞</span>';
    } else if (listNum === 2) {
      title = 'Oggetti raccolti';
      colClass += 'loot-col-collected';
      weightHtml = '<span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(stats.l2TotalWeight) + ' pt.</span>';
      subWeightHtml = '<div class="loot-col-sub">' + U.icon('modules', 'backpack') + ' +' + S.formatWeight(stats.l2BpWeight) + ' · ' + U.icon('modules', 'cargo') + ' +' + S.formatWeight(stats.l2CargoWeight) + ' pt.</div>';
    } else if (listNum === 3) {
      title = U.icon('modules', 'backpack') + ' Zaino';
      colClass += 'loot-col-cyan';
      weightHtml = formatAlgebraicWeight(stats.startBpWeight, stats.l3Delta, stats.bpMax);
    } else {
      title = U.icon('modules', 'cargo') + ' Stiva';
      colClass += 'loot-col-cyan';
      weightHtml = formatAlgebraicWeight(stats.startCargoWeight, stats.l4Delta, stats.cargoMax);
    }

    var bodyHtml = '';
    if (entries.length === 0) {
      bodyHtml = '<div class="loot-empty-na">N/A</div>';
    } else {
      bodyHtml = '<div class="loot-items-stack">';
      for (i = 0; i < entries.length; i += 1) {
        bodyHtml += renderLootEntryRow(entries[i]);
      }
      bodyHtml += '</div>';
    }

    return (
      '<div class="' + colClass + '" data-loot-col="' + listNum + '">' +
        '<div class="loot-col-head">' +
          '<div>' +
            '<div class="loot-col-title">' + title + '</div>' +
            subWeightHtml +
          '</div>' +
          '<div class="loot-col-weight">' + weightHtml + '</div>' +
        '</div>' +
        bodyHtml +
      '</div>'
    );
  }

  function renderLootCarouselHtml() {
    var draft = S.state.pendingLoot;
    var stats = S.getPendingLootStats();
    if (!draft || !stats) {
      return '';
    }
    var prefCols = (S.state.preferences && S.state.preferences.lootColumns) || 4;
    var curCols = S.uiState.lootViewCols;
    var cols = (curCols === 3 || curCols === 4) ? curCols : 4;
    var isFav = prefCols === cols;
    var listOrder = [1, 2, 3, 4];
    var startIdx = cols === 4 ? 0 : ((S.uiState.lootCarouselStart % 4) + 4) % 4;
    var visibleNums = [];
    var k;
    for (k = 0; k < cols; k += 1) {
      visibleNums.push(listOrder[(startIdx + k) % 4]);
    }

    var gridHtml = '<div class="loot-carousel-grid cols-' + cols + '">';
    for (k = 0; k < visibleNums.length; k += 1) {
      gridHtml += renderLootColumn(visibleNums[k], draft, stats);
    }
    gridHtml += '</div>';

    var navHtml = cols < 4
      ? '<div class="btn-row" style="gap:6px;">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-loot-shift="-1" aria-label="Ruota indietro">◀</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-loot-shift="1" aria-label="Ruota avanti">▶</button>' +
        '</div>'
      : '';

    return (
      '<div class="loot-toolbar">' +
        '<div class="btn-row" style="gap:6px;">' +
          '<span class="loot-toolbar-label">Modalità:</span>' +
          '<button type="button" class="btn btn-sm ' + (cols === 3 ? 'btn-primary' : 'btn-ghost') + '" data-loot-view="3">3</button>' +
          '<button type="button" class="btn btn-sm ' + (cols === 4 ? 'btn-primary' : 'btn-ghost') + '" data-loot-view="4">4</button>' +
          '<button type="button" class="btn btn-ghost btn-sm loot-star-btn' + (isFav ? ' active' : '') + '" id="btn-loot-fav-star" title="Imposta come modalità preferita">' + (isFav ? '⭐' : '☆') + '</button>' +
        '</div>' +
        navHtml +
      '</div>' +
      gridHtml
    );
  }

  function renderReadOnlyDropsHtml(recap) {
    if (!recap.drops || recap.drops.length === 0) {
      return '<p class="section-subtitle">N/A</p>';
    }
    var dropsHtml = '<div class="drop-list">';
    var i, d, eqSlot, itemDef, dIcon;
    for (i = 0; i < recap.drops.length; i += 1) {
      d = recap.drops[i];
      if (d.kind === 'equip') {
        eqSlot = S.EQUIP_SLOTS[d.slot];
        dIcon = eqSlot && eqSlot.icon ? eqSlot.icon + ' ' : '';
        var roValidUid = d.uid && typeof d.uid === 'string' && d.uid.trim() !== '' && d.uid !== 'undefined' && d.uid !== 'null';
        dropsHtml += (
          '<div class="drop-row" data-hover-entity="equip" data-hover-id="' + U.escapeHtml(d.id) + '" data-hover-dd="' + S.toInt(d.maxDd, 0) + '">' +
            '<div class="drop-row-left"><span class="equip-text-' + U.escapeHtml(d.slot) + '"><strong>' + U.escapeHtml(dIcon + d.name) + '</strong></span> <span class="badge badge-step">' + (roValidUid ? U.escapeHtml(d.uid) + ' · ' : '') + U.ddIconHtml() + ' ' + S.formatNumber(d.maxDd) + '</span></div>' +
            '<div class="drop-row-right"><span class="badge badge-step">' + U.escapeHtml(d.destination) + '</span></div>' +
          '</div>'
        );
      } else if (d.kind === 'book') {
        dropsHtml += (
          '<div class="drop-row" data-hover-entity="book" data-hover-id="' + U.escapeHtml(d.id) + '">' +
            '<div class="drop-row-left"><strong>' + U.escapeHtml((U.icon('items', 'book') || '📖') + ' ' + d.name) + '</strong></div>' +
            '<div class="drop-row-right"><span class="badge badge-step">' + U.renderRichTextHtml(d.destination) + '</span></div>' +
          '</div>'
        );
      } else if (d.kind === 'ammo') {
        var dropAmmoTotalW = S.fromWeightTenths(S.toWeightTenths(d.weight) * S.toInt(d.qty, 1));
        var dropAmmoCargo = d.destination === 'Stiva';
        dropsHtml += (
          '<div class="drop-row has-qty-corner" data-hover-entity="ammo" data-hover-id="ammo" data-hover-qty="' + S.toInt(d.qty, 1) + '"' + (dropAmmoCargo ? ' data-hover-cargo="1"' : '') + '>' +
            '<div class="drop-row-left"><strong>' + U.ammoIconHtml(null, 'row-item-icon') + ' Munizioni</strong>' + (d.fromStatus ? ' <span class="badge badge-step">da ' + U.icon('modules', 'status') + '</span>' : '') + '</div>' +
            '<div class="drop-row-right"><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(dropAmmoTotalW) + ' pt.</span><span class="badge badge-cyan">' + U.escapeHtml(d.destination) + '</span></div>' +
            '<span class="qty-corner-badge">' + S.formatNumber(d.qty) + '×</span>' +
          '</div>'
        );
      } else {
        itemDef = S.ITEMS[d.id];
        dIcon = U.itemIconHtml(itemDef || { icon: d.icon, name: d.name }, 'row-item-icon');
        var dropRowTotalW = S.fromWeightTenths(S.toWeightTenths(d.weight) * S.toInt(d.qty, 1));
        dropsHtml += (
          '<div class="drop-row has-qty-corner" data-hover-entity="item" data-hover-id="' + U.escapeHtml(d.id) + '" data-hover-qty="' + S.toInt(d.qty, 1) + '">' +
            '<div class="drop-row-left"><strong>' + (dIcon ? dIcon + ' ' : '') + U.escapeHtml(d.name) + '</strong>' + (d.fromStatus ? ' <span class="badge badge-step">da ' + U.icon('modules', 'status') + '</span>' : '') + '</div>' +
            '<div class="drop-row-right"><span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(dropRowTotalW) + ' pt.</span><span class="badge badge-cyan">' + U.escapeHtml(d.destination) + '</span></div>' +
            '<span class="qty-corner-badge">' + S.formatNumber(d.qty) + '×</span>' +
          '</div>'
        );
      }
    }
    dropsHtml += '</div>';
    return dropsHtml;
  }

  function renderRecapUseDropZoneHtml() {
    if (!S.state.pendingLoot) {
      return '';
    }
    var picker = S.uiState && S.uiState.recapRepairPicker;
    if (picker && Array.isArray(picker.targets) && picker.targets.length > 0) {
      var btns = '';
      var i, t, slotMeta;
      for (i = 0; i < picker.targets.length; i += 1) {
        t = picker.targets[i];
        slotMeta = S.EQUIP_SLOTS && S.EQUIP_SLOTS[t.slot];
        btns += (
          '<button type="button" class="btn btn-sm btn-primary" data-recap-repair-pick="' + U.escapeHtml(picker.entryId) + '|' + U.escapeHtml(t.uid) + '">' +
            U.escapeHtml((slotMeta && slotMeta.icon ? slotMeta.icon + ' ' : '') + t.name + ' (' + t.dd + '/' + t.maxDd + ')') +
          '</button>'
        );
      }
      return (
        '<div class="recap-use-drop-zone is-picking" data-loot-use-zone="1" data-hover-entity="recap_player_status" data-hover-id="player">' +
          '<span class="recap-use-picker-title">Scegli cosa riparare:</span>' +
          '<div class="recap-use-picker-btns">' +
            btns +
            '<button type="button" class="btn btn-sm btn-ghost" data-recap-repair-cancel="1">Annulla</button>' +
          '</div>' +
        '</div>'
      );
    }
    return (
      '<div class="recap-use-drop-zone" data-loot-use-zone="1" data-hover-entity="recap_player_status" data-hover-id="player">' +
        '<span class="recap-use-drop-label">Trascina qui un oggetto per usarlo</span>' +
      '</div>'
    );
  }

  function renderRecapModalBody(recap) {
    var dropsSectionHtml = S.state.pendingLoot
      ? renderLootCarouselHtml()
      : renderReadOnlyDropsHtml(recap);

    var gs = recap.globalScore || {};
    var gsHtml =
      '<div class="panel recap-gs-panel">' +
        '<div class="panel-title recap-gs-title"><span>' + U.icon('modules', 'recap') + ' Global Score ' + S.formatNumber(gs.streakShown || 0) + '/' + S.formatNumber(gs.target || 10) + '</span></div>' +
        (gs.completed && gs.reward
          ? '<p class="feedback-line feedback-ok recap-gs-reward">STREAK 10/10 COMPLETATA! Premio ottenuto: +' + S.formatNumber(gs.reward.liquids) + ' ' + U.icon('stats', 'liquids') + ' Liquidi Plusvalenti e +' + S.formatNumber(gs.reward.credits) + ' ' + U.creditsIconHtml() + ' Crediti!</p>'
          : '') +
      '</div>';

    return (
      '<p class="section-subtitle" style="margin-bottom:6px;"><strong>' + U.icon('stats', 'planet') + ' ' + U.escapeHtml(recap.planetName) + ' — Difficoltà ' + recap.difficulty + ': ' + U.escapeHtml(recap.missionName) + '</strong></p>' +
      '<div class="recap-summary-grid">' +
        '<div class="recap-summary-col">' +
          '<div class="stat-row"><span class="stat-row-label">' + U.icon('stats', 'turns') + ' Turni impiegati</span><span class="stat-row-val">' + U.formatRecapValue(recap.turns) + '</span></div>' +
          '<div class="stat-row"><span class="stat-row-label">👽 Alieni eliminati</span><span class="stat-row-val">' + U.formatRecapValue(recap.aliensKilled) + '</span></div>' +
          '<div class="stat-row"><span class="stat-row-label">' + U.icon('stats', 'exp') + ' EXP ottenuta</span><span class="stat-row-val">' + U.formatRecapValue(recap.expGained, '+') + (recap.weatherBonusExp > 0 ? ' <span class="badge badge-step">(+' + S.formatNumber(recap.weatherBonusExp) + ' Meteo)</span>' : '') + '</span></div>' +
          '<div class="stat-row"><span class="stat-row-label">' + U.icon('stats', 'clues') + ' Punti Indizio</span><span class="stat-row-val val-clues">' + U.formatRecapValue(recap.cluesEarned, '+') + '</span></div>' +
          gsHtml +
        '</div>' +
        '<div class="recap-summary-col">' +
          '<div class="stat-row"><span class="stat-row-label">' + U.icon('stats', 'hp') + ' Danni subiti</span><span class="stat-row-val">' + U.formatRecapValue(recap.damageTaken) + '</span></div>' +
          '<div class="stat-row"><span class="stat-row-label">' + U.creditsIconHtml() + ' Crediti</span><span class="stat-row-val val-credits">' + U.formatRecapValue(recap.creditsEarned, '+') + '</span></div>' +
          '<div class="stat-row"><span class="stat-row-label">' + U.icon('stats', 'organics') + ' Composto Organico</span><span class="stat-row-val val-organics">' + U.formatRecapValue(recap.organicsEarned, '+') + '</span></div>' +
          renderRecapUseDropZoneHtml() +
        '</div>' +
      '</div>' +
      '<div class="panel-title" style="font-size:0.9rem; margin-bottom:6px;"><span>Oggetti droppati</span></div>' +
      dropsSectionHtml
    );
  }

  function getRecapModalSize() {
    if (!S.state.pendingLoot) {
      return '';
    }
    if (S.uiState.lootViewCols === 3) {
      return 'xl';
    }
    return 'full';
  }

  function openRecapModal(recap) {
    if (!recap) {
      return;
    }
    if (S.state.pendingLoot) {
      var pref = (S.state.preferences && S.state.preferences.lootColumns) || 4;
      S.uiState.lootViewCols = (pref === 3 || pref === 4) ? pref : 4;
      S.uiState.lootCarouselStart = S.uiState.lootViewCols === 4 ? 0 : 1;
      S.uiState.draggingLootEntryId = null;
    }
    var modalTitle = S.state.pendingLoot
      ? U.icon('modules', 'recap') + ' Resoconto Missione Completata'
      : U.icon('modules', 'recap') + ' Resoconto ultima missione completata';
    U.openModal(modalTitle, renderRecapModalBody(recap), {
      kind: 'mission_recap',
      size: getRecapModalSize()
    });
  }

  function refreshRecapModal() {
    if (S.uiState.activeModalKind !== 'mission_recap' || !S.state.lastMissionRecap) {
      return;
    }
    var root = document.getElementById('modal-root');
    var cardEl = root ? root.querySelector('.modal-card') : null;
    var bodyEl = document.getElementById('modal-body');
    U.applyModalSizeClasses(cardEl, { size: getRecapModalSize() });
    if (bodyEl) {
      var nextHtml = renderRecapModalBody(S.state.lastMissionRecap);
      if (typeof U.replaceHtmlPreservingScroll === 'function') {
        U.replaceHtmlPreservingScroll(bodyEl, nextHtml);
      } else {
        bodyEl.innerHTML = nextHtml;
      }
    }
  }

  function handleLootUseEntry(entryId, zoneEl) {
    if (typeof S.useLootEntry !== 'function') {
      return;
    }
    var res = S.useLootEntry(entryId, null);
    if (res && res.ok) {
      S.uiState.recapRepairPicker = null;
      U.showToast(res.message, 'ok');
    } else if (res && res.needsTarget) {
      S.uiState.recapRepairPicker = {
        entryId: res.lootEntryId,
        itemId: res.itemId,
        targets: res.targets
      };
      refreshRecapModal();
    } else {
      if (zoneEl && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(zoneEl);
      }
      if (res && res.message) {
        U.showToast(res.message, 'err');
      }
    }
  }

  function handleLootModalClick(e) {
    var repPickBtn = e.target.closest('[data-recap-repair-pick]');
    if (repPickBtn) {
      var rpParts = repPickBtn.getAttribute('data-recap-repair-pick').split('|');
      if (rpParts.length === 2 && typeof S.useLootEntry === 'function') {
        var rpRes = S.useLootEntry(rpParts[0], rpParts[1]);
        S.uiState.recapRepairPicker = null;
        if (rpRes && rpRes.message) {
          U.showToast(rpRes.message, rpRes.ok ? 'ok' : 'err');
        }
        refreshRecapModal();
      }
      return true;
    }

    if (e.target.closest('[data-recap-repair-cancel]')) {
      S.uiState.recapRepairPicker = null;
      refreshRecapModal();
      return true;
    }

    var splitBtn = e.target.closest('[data-loot-split]');
    if (splitBtn) {
      var splitRes = S.splitLootEntry(splitBtn.getAttribute('data-loot-split'));
      if (!splitRes.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(splitBtn.closest('.loot-item-row') || splitBtn);
      }
      return true;
    }

    var toggleDestRow = e.target.closest('[data-loot-toggle-dest]');
    if (toggleDestRow) {
      var tdRes = S.toggleLootDropDestination(toggleDestRow.getAttribute('data-loot-toggle-dest'));
      if (!tdRes.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(toggleDestRow);
      }
      return true;
    }

    var restoreRow = e.target.closest('[data-loot-restore]');
    if (restoreRow) {
      var restRes = S.restoreGroundEntry(restoreRow.getAttribute('data-loot-restore'));
      if (!restRes.ok && typeof U.triggerSoftDeny === 'function') {
        U.triggerSoftDeny(restoreRow);
      }
      return true;
    }

    var lootViewBtn = e.target.closest('[data-loot-view]');
    if (lootViewBtn) {
      var nextCols = S.toInt(lootViewBtn.getAttribute('data-loot-view'), 4);
      if (nextCols === 3 || nextCols === 4) {
        S.uiState.lootViewCols = nextCols;
        S.uiState.lootCarouselStart = nextCols === 4 ? 0 : 1;
        refreshRecapModal();
      }
      return true;
    }

    if (e.target.closest('#btn-loot-fav-star')) {
      S.setLootColumnsPreference(S.uiState.lootViewCols);
      return true;
    }

    var shiftBtn = e.target.closest('[data-loot-shift]');
    if (shiftBtn) {
      var dir = S.toInt(shiftBtn.getAttribute('data-loot-shift'), 0);
      S.uiState.lootCarouselStart = (((S.uiState.lootCarouselStart + dir) % 4) + 4) % 4;
      refreshRecapModal();
      return true;
    }

    return false;
  }

  function clearDragHighlights() {
    var cols = document.querySelectorAll('#modal-body [data-loot-col], #modal-body [data-loot-use-zone]');
    var i;
    for (i = 0; i < cols.length; i += 1) {
      cols[i].classList.remove('drop-allowed', 'drop-over');
    }
  }

  function handleModalDragStart(e) {
    var row = e.target.closest('[data-loot-entry]');
    if (!row || !S.state.pendingLoot) {
      return;
    }
    S.uiState.draggingLootEntryId = row.getAttribute('data-loot-entry');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', S.uiState.draggingLootEntryId);
    }
    row.classList.add('dragging');
    var cols = document.querySelectorAll('#modal-body [data-loot-col]');
    var i, colNum;
    for (i = 0; i < cols.length; i += 1) {
      colNum = S.toInt(cols[i].getAttribute('data-loot-col'), 0);
      if (S.canMoveLootEntry(S.uiState.draggingLootEntryId, colNum)) {
        cols[i].classList.add('drop-allowed');
      }
    }
    var useZoneEl = document.querySelector('#modal-body [data-loot-use-zone]');
    if (useZoneEl && typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(S.uiState.draggingLootEntryId)) {
      useZoneEl.classList.add('drop-allowed');
    }
  }

  function handleModalDragOver(e) {
    if (!S.uiState.draggingLootEntryId || !S.state.pendingLoot) {
      return;
    }
    var useZoneEl = e.target.closest('[data-loot-use-zone]');
    if (useZoneEl) {
      if (typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(S.uiState.draggingLootEntryId)) {
        e.preventDefault();
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'move';
        }
        useZoneEl.classList.add('drop-over');
      } else if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'none';
      }
      return;
    }
    var colEl = e.target.closest('[data-loot-col]');
    if (!colEl) {
      return;
    }
    var targetList = S.toInt(colEl.getAttribute('data-loot-col'), 0);
    if (S.canMoveLootEntry(S.uiState.draggingLootEntryId, targetList)) {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
      }
      colEl.classList.add('drop-over');
    } else if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'none';
    }
  }

  function handleModalDragLeave(e) {
    var colEl = e.target.closest('[data-loot-col], [data-loot-use-zone]');
    if (colEl && (!e.relatedTarget || !colEl.contains(e.relatedTarget))) {
      colEl.classList.remove('drop-over');
    }
  }

  function handleModalDrop(e) {
    if (!S.uiState.draggingLootEntryId || !S.state.pendingLoot) {
      return;
    }
    var useZoneEl = e.target.closest('[data-loot-use-zone]');
    if (useZoneEl) {
      var useEntryId = S.uiState.draggingLootEntryId;
      clearDragHighlights();
      S.uiState.draggingLootEntryId = null;
      if (typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(useEntryId)) {
        e.preventDefault();
        handleLootUseEntry(useEntryId, useZoneEl);
      }
      return;
    }
    var colEl = e.target.closest('[data-loot-col]');
    if (!colEl) {
      clearDragHighlights();
      S.uiState.draggingLootEntryId = null;
      return;
    }
    var targetList = S.toInt(colEl.getAttribute('data-loot-col'), 0);
    var entryId = S.uiState.draggingLootEntryId;
    clearDragHighlights();
    S.uiState.draggingLootEntryId = null;

    if (!S.canMoveLootEntry(entryId, targetList)) {
      return;
    }
    e.preventDefault();
    var res = S.moveLootEntry(entryId, targetList, 1);
    if (!res.ok && typeof U.triggerSoftDeny === 'function') {
      U.triggerSoftDeny(document.querySelector('#modal-body [data-loot-entry="' + entryId + '"]') || colEl);
    }
  }

  function handleModalDragEnd() {
    clearDragHighlights();
    S.uiState.draggingLootEntryId = null;
  }

  var activeLootPointerDrag = false;
  var activeLootDragCleanup = null;

  function abortLootPointerDrag() {
    if (typeof activeLootDragCleanup === 'function') {
      activeLootDragCleanup();
    }
  }

  function handleLootPointerDown(e) {
    if (e.button !== 0 || e.pointerType === 'touch') {
      return false;
    }
    if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
      return false;
    }
    if (activeLootPointerDrag || !S.state.pendingLoot) {
      return false;
    }
    var row = e.target.closest('[data-loot-entry]');
    if (!row) {
      return false;
    }
    if (e.target.closest('button, input, textarea, select, a, label')) {
      return false;
    }
    var entryId = row.getAttribute('data-loot-entry');
    if (!entryId) {
      return false;
    }

    var startX = e.clientX;
    var startY = e.clientY;
    var pointerId = e.pointerId;
    var started = false;
    var ghost = null;
    var titleEl = row.querySelector('.loot-item-title');
    var ghostContent = titleEl ? titleEl.innerHTML : U.escapeHtml(entryId);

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
        clearDragHighlights();
        row.classList.remove('dragging');
        S.uiState.draggingLootEntryId = null;
      }
      activeLootPointerDrag = false;
      activeLootDragCleanup = null;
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
        S.uiState.draggingLootEntryId = entryId;
        document.body.classList.add('is-pointer-dragging');
        row.classList.add('dragging');
        var cols = document.querySelectorAll('#modal-body [data-loot-col]');
        var i, colNum;
        for (i = 0; i < cols.length; i += 1) {
          colNum = S.toInt(cols[i].getAttribute('data-loot-col'), 0);
          if (S.canMoveLootEntry(entryId, colNum)) {
            cols[i].classList.add('drop-allowed');
          }
        }
        var useZoneEl = document.querySelector('#modal-body [data-loot-use-zone]');
        if (useZoneEl && typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(entryId)) {
          useZoneEl.classList.add('drop-allowed');
        }
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost-pill';
        ghost.innerHTML = ghostContent;
        document.body.appendChild(ghost);
      }

      ev.preventDefault();
      if (ghost) {
        ghost.style.left = Math.round(ev.clientX + 14) + 'px';
        ghost.style.top = Math.round(ev.clientY + 12) + 'px';
      }

      var allCols = document.querySelectorAll('#modal-body [data-loot-col], #modal-body [data-loot-use-zone]');
      var j;
      for (j = 0; j < allCols.length; j += 1) {
        allCols[j].classList.remove('drop-over');
      }
      var hit = document.elementFromPoint(ev.clientX, ev.clientY);
      var hitUseZone = hit && hit.closest ? hit.closest('[data-loot-use-zone]') : null;
      if (hitUseZone) {
        if (typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(entryId)) {
          hitUseZone.classList.add('drop-over');
        }
        return;
      }
      var colEl = hit && hit.closest ? hit.closest('[data-loot-col]') : null;
      if (colEl) {
        var targetList = S.toInt(colEl.getAttribute('data-loot-col'), 0);
        if (S.canMoveLootEntry(entryId, targetList)) {
          colEl.classList.add('drop-over');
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
      var hitUseZone = hit && hit.closest ? hit.closest('[data-loot-use-zone]') : null;
      var colEl = hit && hit.closest ? hit.closest('[data-loot-col]') : null;
      var targetList = colEl ? S.toInt(colEl.getAttribute('data-loot-col'), 0) : 0;
      cleanup();
      document.addEventListener('click', suppressNextClick, true);
      window.setTimeout(function () {
        document.removeEventListener('click', suppressNextClick, true);
      }, 0);
      if (hitUseZone && typeof S.canUseLootEntry === 'function' && S.canUseLootEntry(entryId)) {
        handleLootUseEntry(entryId, hitUseZone);
        return;
      }
      if (colEl && S.canMoveLootEntry(entryId, targetList)) {
        var res = S.moveLootEntry(entryId, targetList, 1);
        if (!res.ok && typeof U.triggerSoftDeny === 'function') {
          U.triggerSoftDeny(document.querySelector('#modal-body [data-loot-entry="' + entryId + '"]') || colEl);
        }
      }
    }

    function onCancel() {
      cleanup();
    }

    function onKey(ev) {
      if (ev.key === 'Escape') {
        cleanup();
      }
    }

    activeLootPointerDrag = true;
    activeLootDragCleanup = cleanup;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', onCancel);
    return true;
  }

  U.openRecapModal = openRecapModal;
  U.refreshRecapModal = refreshRecapModal;
  U.handleLootUseEntry = handleLootUseEntry;
  U.handleLootModalClick = handleLootModalClick;
  U.handleLootPointerDown = handleLootPointerDown;
  U.abortLootPointerDrag = abortLootPointerDrag;
  U.handleModalDragStart = handleModalDragStart;
  U.handleModalDragOver = handleModalDragOver;
  U.handleModalDragLeave = handleModalDragLeave;
  U.handleModalDrop = handleModalDrop;
  U.handleModalDragEnd = handleModalDragEnd;
})();
