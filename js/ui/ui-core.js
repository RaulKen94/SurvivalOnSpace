// js/ui-core.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  S.uiState = S.uiState || {
    activeModalKind: null,
    transferPicker: null,
    storageEquipExpanded: false,
    lootViewCols: 4,
    lootCarouselStart: 0,
    draggingLootEntryId: null,
    draggingInventoryItem: null,
    dragQtyPopover: null,
    recapRepairPicker: null,
    missionShowAmmo: false,
    missionShowWeights: false,
    combatAutoSpeed: 0,
    manualSaveExpanded: false,
    pendingWeatherRecap: null,
    pendingCleanseModals: [],
    pendingPostCleanseRecap: null,
    tavernModal: null,
    bookModal: null,
    lastHudVitals: null,
    vitalFloatSeq: 0,
    importFeedback: { text: '', ok: true },
    renameFeedback: { text: '', ok: true }
  };

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function percentInt(part, total) {
    if (!total || total <= 0) {
      return 0;
    }
    var pct = Math.floor((part * 100) / total);
    if (pct < 0) {
      return 0;
    }
    if (pct > 100) {
      return 100;
    }
    return pct;
  }

  function showToast(message, type) {
    var root = document.getElementById('toast-root');
    if (!root) {
      return;
    }
    var toast = document.createElement('div');
    toast.className = 'toast ' + (type === 'err' ? 'toast-err' : 'toast-ok');
    toast.textContent = message;
    root.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 3200);
  }

  function applyModalSizeClasses(cardEl, options) {
    if (!cardEl) {
      return;
    }
    var size = options && options.size ? options.size : (options && options.wide ? 'wide' : '');
    cardEl.classList.toggle('modal-wide', size === 'wide');
    cardEl.classList.toggle('modal-xl', size === 'xl');
    cardEl.classList.toggle('modal-full', size === 'full');
  }

  function openModal(title, bodyHtml, options) {
    var root = document.getElementById('modal-root');
    var cardEl = root ? root.querySelector('.modal-card') : null;
    var titleEl = document.getElementById('modal-title');
    var bodyEl = document.getElementById('modal-body');
    if (!root || !titleEl || !bodyEl) {
      return;
    }
    if (typeof U.clearSmartphoneSelection === 'function') {
      U.clearSmartphoneSelection();
    }
    if (typeof U.stopCombatAutoFire === 'function') {
      U.stopCombatAutoFire(true);
    }
    S.uiState.activeModalKind = options && options.kind ? options.kind : null;
    applyModalSizeClasses(cardEl, options);
    if (cardEl) {
      cardEl.classList.toggle('modal-book-reader', S.uiState.activeModalKind === 'book_reader');
      cardEl.classList.toggle('modal-fixed-xl', Boolean(options && options.fixedSize));
    }
    if (options && options.titleHtml) {
      titleEl.innerHTML = options.titleHtml;
    } else {
      titleEl.textContent = title;
    }
    bodyEl.innerHTML = bodyHtml;
    var closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) {
      var closeLabel = options && options.closeLabel ? options.closeLabel : '';
      closeBtn.textContent = closeLabel || '✕';
      closeBtn.classList.toggle('modal-close-labeled', Boolean(closeLabel));
      closeBtn.setAttribute('aria-label', closeLabel || 'Chiudi finestra');
    }
    root.classList.remove('hidden');
  }

  function closeModal() {
    var root = document.getElementById('modal-root');
    var cardEl = root ? root.querySelector('.modal-card') : null;
    var prevModalKind = S.uiState.activeModalKind;
    var wasRecapWithPending = prevModalKind === 'mission_recap' && Boolean(S.state.pendingLoot);
    var shouldReturnToWeatherCenter = prevModalKind === 'weather_recap' && Boolean(S.uiState.returnToWeatherCenter);
    S.uiState.returnToWeatherCenter = false;

    if ((prevModalKind === 'location_warehouse' || prevModalKind === 'location_compounder') && typeof U.resetLocationModalSession === 'function') {
      U.resetLocationModalSession();
    }
    if (prevModalKind === 'location_locanda') {
      S.uiState.tavernModal = null;
    }

    S.uiState.activeModalKind = null;
    S.uiState.transferPicker = null;
    if (typeof U.abortInventoryPointerDrag === 'function') {
      U.abortInventoryPointerDrag();
    }
    if (typeof U.abortLootPointerDrag === 'function') {
      U.abortLootPointerDrag();
    }
    S.uiState.draggingLootEntryId = null;
    S.uiState.draggingInventoryItem = null;
    S.uiState.dragQtyPopover = null;
    S.uiState.recapRepairPicker = null;
    S.uiState.bookModal = null;
    hideEntityTooltip();
    if (typeof U.clearSmartphoneSelection === 'function') {
      U.clearSmartphoneSelection();
    }
    if (typeof U.closeDragQtyPopover === 'function') {
      U.closeDragQtyPopover();
    }
    if (cardEl) {
      cardEl.classList.remove('modal-wide', 'modal-xl', 'modal-full', 'modal-book-reader', 'modal-fixed-xl');
    }
    var closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) {
      closeBtn.textContent = '✕';
      closeBtn.classList.remove('modal-close-labeled');
      closeBtn.setAttribute('aria-label', 'Chiudi finestra');
    }
    if (root) {
      root.classList.add('hidden');
    }
    if (wasRecapWithPending && typeof S.commitPendingLoot === 'function') {
      S.commitPendingLoot();
    }
    if (shouldReturnToWeatherCenter && typeof U.openWeatherCenterModal === 'function') {
      U.openWeatherCenterModal();
    } else if (typeof U.flushPendingWeatherRecap === 'function') {
      U.flushPendingWeatherRecap();
    }
  }

  function getAlphaInitial(label) {
    var raw = String(label || '').replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g, '').trim();
    if (!raw) {
      return '#';
    }
    var ch = raw.charAt(0);
    if (typeof ch.normalize === 'function') {
      ch = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    ch = ch.toUpperCase();
    return /^[A-Z]$/.test(ch) ? ch : '#';
  }

  function renderAlphabetListHtml(listId, rows) {
    var sorted = (rows || []).slice().sort(function (a, b) {
      var la = String(a.sortText || a.label || '').replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g, '').trim();
      var lb = String(b.sortText || b.label || '').replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g, '').trim();
      return la.localeCompare(lb, 'it', { sensitivity: 'base' });
    });

    var presentLetters = {};
    var rowsHtml = '';
    var i, r, letter;
    for (i = 0; i < sorted.length; i += 1) {
      r = sorted[i];
      letter = r.letter || getAlphaInitial(r.sortText || r.label);
      presentLetters[letter] = true;
      rowsHtml += '<div class="alpha-list-item" data-alpha-letter="' + escapeHtml(letter) + '">' + r.html + '</div>';
    }

    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var timelineHtml = '';
    var aIdx, ch, hasLetter;
    for (aIdx = 0; aIdx < alphabet.length; aIdx += 1) {
      ch = alphabet.charAt(aIdx);
      hasLetter = Boolean(presentLetters[ch]);
      timelineHtml += (
        '<button type="button" class="alpha-letter-btn' + (hasLetter ? ' has-items' : '') + '"' +
          (hasLetter ? ' data-alpha-jump="' + escapeHtml(listId) + '|' + ch + '"' : ' disabled') +
          ' aria-label="Vai alla lettera ' + ch + '">' +
          ch +
        '</button>'
      );
    }

    return (
      '<div class="alpha-list-layout">' +
        '<div class="alpha-list-scroll" id="' + escapeHtml(listId) + '">' + rowsHtml + '</div>' +
        '<div class="alpha-timeline" role="navigation" aria-label="Indice alfabetico A-Z">' + timelineHtml + '</div>' +
      '</div>'
    );
  }

  function triggerSoftDeny(el) {
    if (!el || !el.classList) {
      return;
    }
    el.classList.remove('ui-deny-soft');
    void el.offsetWidth;
    el.classList.add('ui-deny-soft');
    setTimeout(function () {
      if (el && el.classList) {
        el.classList.remove('ui-deny-soft');
      }
    }, 380);
  }

  function icon(group, key) {
    var icons = S.ICONS && S.ICONS[group];
    return icons && icons[key] ? icons[key] : '';
  }

  function weightIconHtml() {
    return '<span class="weight-icon">' + icon('stats', 'weight') + '</span>';
  }

  function ddIconHtml(extraClass) {
    var src = (S.UI_ICONS && S.UI_ICONS.durability) || 'assets/ui/durability.png';
    return '<img class="inline-ui-icon inline-dd-icon' + (extraClass ? ' ' + extraClass : '') + '" src="' + escapeHtml(src) + '" alt="Durabilità">';
  }

  function ammoIconHtml(colorId, extraClass) {
    var c = (colorId && S.AMMO_TYPES && S.AMMO_TYPES[colorId]) ? colorId : (S.DEFAULT_AMMO_COLOR || 'grey');
    var src = (S.AMMO_TYPES && S.AMMO_TYPES[c] && S.AMMO_TYPES[c].iconPath) || ((S.UI_ICONS && S.UI_ICONS.ammoDefault) || 'assets/ammo/grey.png');
    return '<img class="inline-ui-icon inline-ammo-icon' + (extraClass ? ' ' + extraClass : '') + '" src="' + escapeHtml(src) + '" alt="Munizioni">';
  }

  function creditsIconHtml(extraClass) {
    var src = (S.UI_ICONS && S.UI_ICONS.credits) || 'assets/ui/credits.png';
    return '<img class="inline-ui-icon inline-credits-icon' + (extraClass ? ' ' + extraClass : '') + '" src="' + escapeHtml(src) + '" alt="Crediti">';
  }

  function itemIconHtml(defOrId, extraClass) {
    var def = (defOrId && typeof defOrId === 'object') ? defOrId : (S.ITEMS && S.ITEMS[defOrId]);
    if (!def) {
      return '';
    }
    if (def.iconPath) {
      return '<img class="inline-ui-icon inline-item-icon' + (extraClass ? ' ' + extraClass : '') + '" src="' + escapeHtml(def.iconPath) + '" alt="' + escapeHtml(def.name || '') + '">';
    }
    if (!def.icon) {
      return '';
    }
    return extraClass
      ? '<span class="inline-ui-emoji ' + escapeHtml(extraClass) + '">' + escapeHtml(def.icon) + '</span>'
      : escapeHtml(def.icon);
  }

  function renderRichTextHtml(text) {
    return escapeHtml(text || '')
      .replace(/\{\{dd\}\}/g, ddIconHtml())
      .replace(/\{\{ammo\}\}/g, ammoIconHtml())
      .replace(/\{\{credits\}\}/g, creditsIconHtml())
      .replace(/\{\{status:([a-z0-9_]+)\}\}/g, function (_, stId) {
        var stDef = S.STATUSES && S.STATUSES[stId];
        return '<em>' + escapeHtml(stDef ? stDef.name : stId) + '</em>';
      })
      .replace(/💳/g, creditsIconHtml());
  }

  function formatRecapValue(val, prefix) {
    var n = S.toInt(val, 0);
    if (n === 0) {
      return 'N/A';
    }
    return (prefix || '') + S.formatNumber(n);
  }

  function formatGlobalScoreActive(activeKey) {
    if (!activeKey || typeof activeKey !== 'string') {
      return 'Nessuno';
    }
    var normalized = activeKey.replace(':', '_');
    var parts = normalized.split('_');
    if (parts.length < 2) {
      return activeKey;
    }
    var diffPart = parts[parts.length - 1];
    var planetId = parts.slice(0, parts.length - 1).join('_');
    var planet = S.PLANETS && S.PLANETS[planetId] ? S.PLANETS[planetId] : null;
    var planetName = planet ? planet.name : planetId;
    return planetName + ' — Difficoltà ' + diffPart;
  }

  function formatAliensRange(mission) {
    if (!mission) {
      return '0';
    }
    if (mission.aliensMin === mission.aliensMax) {
      return S.formatNumber(mission.aliensMin);
    }
    return S.formatNumber(mission.aliensMin) + ' – ' + S.formatNumber(mission.aliensMax);
  }

  function renderFeatureBadges(features) {
    if (!features || features.length === 0) {
      return '';
    }
    var html = '';
    var i, f;
    for (i = 0; i < features.length; i += 1) {
      f = features[i];
      if (f === 'weather') {
        html += '<span class="badge badge-warn">Meteo</span> ';
      } else if (f === 'mutants') {
        html += '<span class="badge badge-purple">Alieni Mutati</span> ';
      } else if (f === 'boss') {
        html += '<span class="badge badge-danger">Boss</span> ';
      }
    }
    return html;
  }

  function renderEquipSlotCard(slotKey, allowUnequip) {
    var slotMeta = S.EQUIP_SLOTS[slotKey];
    var inst = S.state.equipment.equipped[slotKey];
    if (!slotMeta) {
      return '';
    }
    var slotTitle = (slotMeta.icon ? slotMeta.icon + ' ' : '') + slotMeta.label;
    if (!inst) {
      return (
        '<div class="equip-card ' + slotMeta.cssClass + '">' +
          '<div class="equip-slot-label">' +
            '<span>' + escapeHtml(slotTitle) + '</span>' +
          '</div>' +
          '<div class="equip-model-name">Slot vuoto</div>' +
          '<div class="equip-stats-row"><span>V: 0</span><span>0 / 0 ' + ddIconHtml() + '</span></div>' +
        '</div>'
      );
    }
    var model = S.EQUIP_MODELS[inst.modelId];
    var ddPct = model ? percentInt(inst.dd, model.maxDd) : 0;
    var isBroken = inst.dd <= 0;
    var extraStatLine = '';
    if (model && slotKey === 'helmet' && model.visionRange) {
      extraStatLine = '<div class="equip-extra-stat">👁️ Vista: ' + S.formatNumber(isBroken ? (S.DEFAULT_HELMET_VISION || 3) : model.visionRange) + '</div>';
    } else if (model && slotKey === 'rifle' && model.maxTargets) {
      extraStatLine = '<div class="equip-extra-stat">🎯 Target: ' + S.formatNumber(model.maxTargets) + ' · Range: ' + S.formatNumber(model.range || 5) + '</div>';
    }

    return (
      '<div class="equip-card ' + slotMeta.cssClass + (isBroken ? ' equip-broken' : '') + '"' +
        ' data-hover-entity="equip" data-hover-id="' + escapeHtml(inst.modelId) + '" data-hover-dd="' + S.toInt(inst.dd, 0) + '">' +
        '<div class="equip-slot-label">' +
          '<span>' + escapeHtml(slotTitle) + '</span>' +
        '</div>' +
        '<div class="equip-model-name">' + escapeHtml(model ? model.name : inst.modelId) + '</div>' +
        '<div class="equip-stats-row">' +
          '<span>V: ' + (model ? S.formatNumber(model.score) : 0) + ' · ' + escapeHtml(inst.uid) + '</span>' +
          '<span>' + S.formatNumber(inst.dd) + ' / ' + (model ? S.formatNumber(model.maxDd) : 0) + ' ' + ddIconHtml() + '</span>' +
        '</div>' +
        extraStatLine +
        '<div class="progress-track"><div class="progress-fill fill-dd" style="width:' + ddPct + '%"></div></div>' +
        (allowUnequip
          ? '<div class="equip-card-foot"><span></span><button type="button" class="btn btn-ghost btn-sm" data-unequip-slot="' + slotKey + '">Rimuovi</button></div>'
          : '') +
      '</div>'
    );
  }

  function renderDropPreviewList(mission, planetId) {
    if (!mission) {
      return '';
    }
    if (!mission.dropTable || mission.dropTable.length === 0) {
      return '<p class="section-subtitle">Tabella drop per questa difficoltà in arrivo nello Step 4.</p>';
    }
    var pid = planetId || S.state.player.planetId;
    var diff = S.toInt(mission.difficulty, 0);
    var inMission = Boolean(S.state.mission && S.state.mission.active);
    var allItemsUnlocked = typeof S.areAllMissionItemDropsDiscovered === 'function'
      ? S.areAllMissionItemDropsDiscovered(pid, diff)
      : true;

    var html = '<div class="drop-list drop-list-scroll" data-drop-scroll-key="' + escapeHtml(pid) + ':' + String(diff) + '">';
    var i, entry, name, metaHtml, weightHtml, eqIcon, itemIcon, effDrop, effChance, effQty, isBoosted, discovered, cost, canAfford;
    for (i = 0; i < mission.dropTable.length; i += 1) {
      entry = mission.dropTable[i];
      discovered = typeof S.isDropDiscovered === 'function'
        ? S.isDropDiscovered(pid, diff, entry)
        : true;

      if (!discovered) {
        if (entry.requiresAllItems && !allItemsUnlocked) {
          html += (
            '<div class="drop-row drop-row-hidden">' +
              '<span class="drop-locked-msg">Sbloccare prima tutti gli oggetti</span>' +
            '</div>'
          );
        } else {
          cost = Math.max(0, S.toInt(entry.clueCost, 0));
          canAfford = S.state.player.clues >= cost && !inMission;
          html += (
            '<div class="drop-row drop-row-hidden">' +
              '<button type="button" class="btn btn-primary btn-sm drop-unlock-btn" data-unlock-drop="' + escapeHtml(pid) + '|' + String(diff) + '|' + i + '" title="Sblocca drop"' + (canAfford ? '' : ' disabled') + '>' + icon('stats', 'clues') + ' ' + S.formatNumber(cost) + '</button>' +
            '</div>'
          );
        }
        continue;
      }

      effDrop = typeof S.getEffectiveDropEntry === 'function' ? S.getEffectiveDropEntry(entry) : null;
      var baseChance = effDrop ? S.toInt(effDrop.baseChance, S.toInt(entry.chance, 0)) : S.toInt(entry.chance, 0);
      var chanceBonus = effDrop ? S.toInt(effDrop.chanceBonus, 0) : 0;
      effChance = effDrop ? S.toInt(effDrop.effectiveChance, baseChance) : baseChance;
      var baseQty = effDrop ? Math.max(1, S.toInt(effDrop.baseQty, Math.max(1, S.toInt(entry.qty, 1)))) : Math.max(1, S.toInt(entry.qty, 1));
      var qtyBonus = effDrop ? S.toInt(effDrop.qtyBonus, 0) : 0;
      effQty = effDrop ? Math.max(1, S.toInt(effDrop.effectiveQty, baseQty)) : baseQty;

      var hoverAttrs = '';
      if (entry.kind === 'equip') {
        var eqModel = S.EQUIP_MODELS[entry.id];
        var eqSlot = eqModel ? S.EQUIP_SLOTS[eqModel.slot] : null;
        eqIcon = eqSlot && eqSlot.icon ? eqSlot.icon + ' ' : '';
        name = eqModel ? eqModel.name : entry.id;
        metaHtml = '<span class="equip-text-' + (eqSlot ? eqSlot.id : 'suit') + '"><strong>' + escapeHtml(eqIcon + name) + '</strong></span>';
        weightHtml = '<span class="badge badge-step">Equip</span>';
        hoverAttrs = ' data-hover-entity="equip" data-hover-id="' + escapeHtml(entry.id) + '"';
      } else if (entry.kind === 'book') {
        var bookDef = typeof S.getBook === 'function' ? S.getBook(entry.id) : null;
        name = bookDef ? (bookDef.title + ' [Capitolo ' + bookDef.chapter + ']') : entry.id;
        metaHtml = '<span><strong>' + escapeHtml((icon('items', 'book') || '📖') + ' ' + name) + '</strong></span>';
        weightHtml = '<span class="badge badge-step">Libro</span>';
        hoverAttrs = ' data-hover-entity="book" data-hover-id="' + escapeHtml(entry.id) + '"';
      } else if (entry.kind === 'ammo') {
        var ammoTotalW = S.fromWeightTenths(S.toWeightTenths(S.AMMO_WEIGHT) * effQty);
        metaHtml = '<span><strong>' + ammoIconHtml(null, 'row-item-icon') + ' Munizioni</strong></span>';
        weightHtml = '<span class="weight-text">' + weightIconHtml() + ' ' + S.formatWeight(ammoTotalW) + ' pt.</span>';
        hoverAttrs = ' data-hover-entity="ammo" data-hover-id="ammo" data-hover-qty="' + effQty + '"';
      } else {
        var itemDef = S.ITEMS[entry.id];
        itemIcon = itemIconHtml(itemDef, 'row-item-icon');
        name = itemDef ? itemDef.name : entry.id;
        var dropItemW = itemDef ? S.fromWeightTenths(S.toWeightTenths(itemDef.weight) * effQty) : 0;
        metaHtml = '<span><strong>' + (itemIcon ? itemIcon + ' ' : '') + escapeHtml(name) + '</strong></span>';
        weightHtml = '<span class="weight-text">' + weightIconHtml() + ' ' + S.formatWeight(dropItemW) + ' pt.</span>';
        hoverAttrs = ' data-hover-entity="item" data-hover-id="' + escapeHtml(entry.id) + '"' + (effQty > 1 ? ' data-hover-qty="' + effQty + '"' : '');
      }
      var chanceBadgeText = entry.bossGrant ? 'BossGrant' : (S.formatNumber(effChance) + '%');
      var chanceGrantAttr = entry.bossGrant ? ' data-hover-boss-grant="1"' : '';
      html += (
        '<div class="drop-row has-drop-corners"' + hoverAttrs + '>' +
          '<div class="drop-row-left">' + metaHtml + '</div>' +
          '<div class="drop-row-right">' +
            weightHtml +
          '</div>' +
          '<span class="chance-corner-badge" data-hover-entity="drop_chance" data-hover-base="' + baseChance + '" data-hover-bonus="' + chanceBonus + '" data-hover-eff="' + effChance + '"' + chanceGrantAttr + '>' + chanceBadgeText + '</span>' +
          '<span class="qty-corner-badge" data-hover-entity="drop_qty" data-hover-base="' + baseQty + '" data-hover-bonus="' + qtyBonus + '" data-hover-eff="' + effQty + '">' + S.formatNumber(effQty) + '×</span>' +
        '</div>'
      );
    }
    html += '</div>';
    return html;
  }

  function buildExpTooltipHtml(p, lv) {
    if (!lv.nextExp) {
      return '<div class="hud-tooltip-title">Livello massimo raggiunto (Liv. ' + S.formatNumber(p.level) + ')</div>';
    }
    var nextLv = p.level < S.MAX_LEVEL ? S.getLevelData(p.level + 1) : null;
    var nextLine = nextLv && nextLv.nextExp
      ? 'Prossimo livello (Liv. ' + S.formatNumber(p.level + 1) + ' → ' + S.formatNumber(p.level + 2) + '): <span class="mono">' + S.formatNumber(nextLv.nextExp) + ' EXP</span>'
      : 'Prossimo livello (Liv. ' + S.formatNumber(S.MAX_LEVEL) + '): <span class="mono">LIV. MAX</span>';
    return (
      '<div class="hud-tooltip-line">Tetto attuale (Liv. ' + S.formatNumber(p.level) + ' → ' + S.formatNumber(p.level + 1) + '): <span class="mono">' + S.formatNumber(p.exp) + ' / ' + S.formatNumber(lv.nextExp) + ' EXP</span></div>' +
      '<div class="hud-tooltip-line">' + nextLine + '</div>'
    );
  }

  function buildHpTooltipHtml() {
    var info = typeof S.getPassiveHealInfo === 'function' ? S.getPassiveHealInfo() : null;
    if (!info) {
      return '';
    }
    if (info.reason === 'mission') {
      return (
        '<div class="hud-tooltip-title">Recupero passivo sospeso in missione</div>' +
        '<div class="hud-tooltip-line">Fuori missione: <span class="mono">+' + S.formatNumber(info.hpPerTick) + ' Vita</span> ogni <span class="mono">' + S.formatNumber(info.intervalSec) + 's</span></div>'
      );
    }
    if (info.reason === 'full') {
      return (
        '<div class="hud-tooltip-title">Vita al massimo</div>' +
        '<div class="hud-tooltip-line">Recupero passivo: <span class="mono">+' + S.formatNumber(info.hpPerTick) + ' Vita</span> ogni <span class="mono">' + S.formatNumber(info.intervalSec) + 's</span> (fuori missione)</div>'
      );
    }
    return (
      '<div class="hud-tooltip-title">Recupero passivo attivo</div>' +
      '<div class="hud-tooltip-line">Ripristino: <span class="mono">+' + S.formatNumber(info.hpPerTick) + ' Vita</span> ogni <span class="mono">' + S.formatNumber(info.intervalSec) + 's</span></div>' +
      '<div class="hud-tooltip-line">Prossimo ripristino: <span class="mono">' + S.formatDuration(info.remainingSec) + '</span></div>'
    );
  }

  function spawnVitalDeltaFloat(kind, delta, delayMs) {
    if (!delta) {
      return;
    }
    var layer = document.querySelector('[data-hud-float-layer="' + kind + '"]');
    if (!layer) {
      return;
    }
    var el = document.createElement('span');
    var isGain = delta > 0;
    var vitalIcon = kind === 'hp' ? icon('stats', 'hp') : icon('stats', 'shield');
    el.className = 'hud-vital-float ' + (isGain ? 'is-gain' : 'is-loss');
    el.textContent = (isGain ? '+' : '-') + S.formatNumber(Math.abs(delta)) + vitalIcon;

    var offsets = [-14, 0, 14];
    var seq = S.toInt(S.uiState.vitalFloatSeq, 0);
    el.style.marginLeft = offsets[seq % offsets.length] + 'px';
    S.uiState.vitalFloatSeq = (seq + 1) % offsets.length;

    var delay = Math.max(0, S.toInt(delayMs, 0));
    if (delay > 0) {
      el.style.animationDelay = delay + 'ms';
    }

    var removed = false;
    function cleanup() {
      if (removed) {
        return;
      }
      removed = true;
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }
    el.addEventListener('animationend', cleanup);
    setTimeout(cleanup, 1150 + delay);
    layer.appendChild(el);
  }

  function syncHudVitalsAndFloats(p, lv) {
    var hpPct = percentInt(p.hp, lv.maxHp);
    var shieldPct = percentInt(p.shield, lv.maxShield);

    var hpValEl = document.querySelector('[data-hud-hp-value]');
    if (hpValEl) {
      hpValEl.textContent = S.formatNumber(p.hp) + ' / ' + S.formatNumber(lv.maxHp);
    }
    var hpFillEl = document.querySelector('[data-hud-hp-fill]');
    if (hpFillEl) {
      hpFillEl.style.width = hpPct + '%';
    }
    var hpTipEl = document.querySelector('[data-hud-hp-tooltip]');
    if (hpTipEl) {
      hpTipEl.innerHTML = buildHpTooltipHtml();
    }

    var shieldValEl = document.querySelector('[data-hud-shield-value]');
    if (shieldValEl) {
      shieldValEl.textContent = S.formatNumber(p.shield) + ' / ' + S.formatNumber(lv.maxShield);
    }
    var shieldFillEl = document.querySelector('[data-hud-shield-fill]');
    if (shieldFillEl) {
      shieldFillEl.style.width = shieldPct + '%';
    }

    var prev = S.uiState.lastHudVitals;
    if (!prev) {
      S.uiState.lastHudVitals = { hp: p.hp, shield: p.shield };
      return;
    }

    var hpDelta = p.hp - prev.hp;
    var shieldDelta = p.shield - prev.shield;
    S.uiState.lastHudVitals = { hp: p.hp, shield: p.shield };

    if (shieldDelta !== 0) {
      spawnVitalDeltaFloat('shield', shieldDelta, 0);
    }
    if (hpDelta !== 0) {
      spawnVitalDeltaFloat('hp', hpDelta, shieldDelta !== 0 ? 110 : 0);
    }
  }

  function ensureHudMounted(hud) {
    if (hud.querySelector('[data-hud-shell]')) {
      return;
    }
    hud.innerHTML = (
      '<div class="hud-top-row" data-hud-shell="1">' +
        '<div class="hud-identity">' +
          '<span class="hud-name" data-hud-name></span>' +
          '<span class="hud-planet-pill" data-hud-planet></span>' +
          '<span class="hud-mission-flag hidden" data-hud-mission-flag>' + icon('tabs', 'mission') + ' In Missione</span>' +
        '</div>' +
        '<div class="hud-currencies">' +
          '<div class="hud-chip"><span class="hud-chip-label">' + creditsIconHtml() + ' Crediti</span><span class="hud-chip-val val-credits" data-hud-credits></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + icon('stats', 'liquids') + ' Liquidi Plusvalenti</span><span class="hud-chip-val val-liquids" data-hud-liquids></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + icon('stats', 'organics') + ' Composto Organico</span><span class="hud-chip-val val-organics" data-hud-organics></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + icon('stats', 'clues') + ' Punti Indizio</span><span class="hud-chip-val val-clues" data-hud-clues></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + icon('stats', 'passepartout') + ' Punti Passepartout</span><span class="hud-chip-val" data-hud-passepartout></span></div>' +
        '</div>' +
      '</div>' +
      '<div class="hud-bars-grid">' +
        '<div class="stat-meter stat-meter-has-tooltip" tabindex="0">' +
          '<div class="stat-meter-head"><span class="stat-meter-title" data-hud-exp-title></span><span class="stat-meter-value" data-hud-exp-value></span></div>' +
          '<div class="progress-track"><div class="progress-fill fill-exp" data-hud-exp-fill></div></div>' +
          '<div class="hud-tooltip hud-tooltip-left" data-hud-exp-tooltip role="tooltip"></div>' +
        '</div>' +
        '<div class="stat-meter stat-meter-vital stat-meter-has-tooltip" tabindex="0">' +
          '<div class="stat-meter-head"><span class="stat-meter-title">' + icon('stats', 'hp') + ' Vita</span><span class="stat-meter-value" data-hud-hp-value></span></div>' +
          '<div class="progress-track"><div class="progress-fill fill-hp" data-hud-hp-fill></div></div>' +
          '<div class="hud-tooltip hud-tooltip-center" data-hud-hp-tooltip role="tooltip"></div>' +
          '<div class="hud-float-layer" data-hud-float-layer="hp" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="stat-meter stat-meter-vital">' +
          '<div class="stat-meter-head"><span class="stat-meter-title">' + icon('stats', 'shield') + ' Scudo</span><span class="stat-meter-value" data-hud-shield-value></span></div>' +
          '<div class="progress-track"><div class="progress-fill fill-shield" data-hud-shield-fill></div></div>' +
          '<div class="hud-float-layer" data-hud-float-layer="shield" aria-hidden="true"></div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderHud() {
    var hud = document.getElementById('hud-bar');
    if (!hud) {
      return;
    }
    if (typeof S.tickPassiveHeal === 'function') {
      S.tickPassiveHeal();
    }
    ensureHudMounted(hud);

    var p = S.state.player;
    var lv = S.getLevelData(p.level);
    var planet = S.getPlanet(p.planetId);

    var expLabel = lv.nextExp
      ? S.formatNumber(p.exp) + ' / ' + S.formatNumber(lv.nextExp)
      : 'LIV. MAX';
    var expPct = lv.nextExp ? percentInt(p.exp, lv.nextExp) : 100;

    var nameEl = hud.querySelector('[data-hud-name]');
    if (nameEl) {
      nameEl.textContent = p.name;
    }
    var planetEl = hud.querySelector('[data-hud-planet]');
    if (planetEl) {
      planetEl.textContent = icon('stats', 'planet') + ' ' + planet.name;
    }
    var missionFlagEl = hud.querySelector('[data-hud-mission-flag]');
    if (missionFlagEl) {
      missionFlagEl.classList.toggle('hidden', !S.state.mission.active);
    }
    var creditsEl = hud.querySelector('[data-hud-credits]');
    if (creditsEl) {
      creditsEl.textContent = S.formatNumber(p.credits);
    }
    var liquidsEl = hud.querySelector('[data-hud-liquids]');
    if (liquidsEl) {
      liquidsEl.textContent = S.formatNumber(p.liquids);
    }
    var organicsEl = hud.querySelector('[data-hud-organics]');
    if (organicsEl) {
      organicsEl.textContent = S.formatNumber(p.organics || 0);
    }
    var cluesEl = hud.querySelector('[data-hud-clues]');
    if (cluesEl) {
      cluesEl.textContent = S.formatNumber(p.clues);
    }
    var ppEl = hud.querySelector('[data-hud-passepartout]');
    if (ppEl) {
      ppEl.textContent = S.formatNumber(p.passepartout || 0);
    }
    var expTitleEl = hud.querySelector('[data-hud-exp-title]');
    if (expTitleEl) {
      expTitleEl.textContent = icon('stats', 'exp') + ' Livello ' + S.formatNumber(p.level) + ' · EXP';
    }
    var expValEl = hud.querySelector('[data-hud-exp-value]');
    if (expValEl) {
      expValEl.textContent = expLabel;
    }
    var expFillEl = hud.querySelector('[data-hud-exp-fill]');
    if (expFillEl) {
      expFillEl.style.width = expPct + '%';
    }
    var expTipEl = hud.querySelector('[data-hud-exp-tooltip]');
    if (expTipEl) {
      expTipEl.innerHTML = buildExpTooltipHtml(p, lv);
    }

    syncHudVitalsAndFloats(p, lv);
  }

  function renderTabs() {
    var nav = document.getElementById('tab-bar');
    if (!nav) {
      return;
    }
    var active = S.state.ui.activeTab;
    var inMission = S.state.mission.active;
    var selectedDiff = S.state.mission.selectedDifficulty;
    var buttons = nav.querySelectorAll('.tab-btn');
    var i, btn, tabId, isCurrent, isLocked, labelText;
    var labels = {
      map: icon('tabs', 'map') + ' Mappa',
      mission: icon('tabs', 'mission') + ' Missione',
      ship: icon('tabs', 'ship') + ' Nave Spaziale',
      options: icon('tabs', 'options') + ' Opzioni'
    };

    for (i = 0; i < buttons.length; i += 1) {
      btn = buttons[i];
      tabId = btn.getAttribute('data-tab');
      isCurrent = tabId === active;
      isLocked = inMission && tabId !== 'mission';

      btn.classList.toggle('active', isCurrent);
      btn.classList.toggle('locked-by-mission', isLocked);
      btn.disabled = isLocked;

      labelText = labels[tabId] || tabId;
      if (tabId === 'mission' && selectedDiff > 0 && !inMission) {
        btn.innerHTML = '<span>' + escapeHtml(labelText) + '</span><span class="tab-indicator" title="Missione selezionata"></span>';
      } else {
        btn.textContent = labelText;
      }
    }
  }

  function openRepairTargetModal(res) {
    var itemDef = S.ITEMS[res.itemId];
    var html = '<p class="section-subtitle">Scegli l\'equipaggiamento su cui applicare <strong>' + escapeHtml(itemDef ? itemDef.name : res.itemId) + '</strong>:</p><div class="target-pick-list">';
    var i, t;
    for (i = 0; i < res.targets.length; i += 1) {
      t = res.targets[i];
      html += (
        '<button type="button" class="target-pick-btn" data-repair-pick="' + escapeHtml(res.source) + '|' + escapeHtml(res.itemId) + '|' + escapeHtml(t.uid) + '">' +
          '<span><strong class="equip-text-' + escapeHtml(t.slot) + '">' + escapeHtml(t.name) + '</strong> (' + escapeHtml(t.uid) + ' · ' + (t.location === 'equipped' ? 'Indossato' : 'Deposito') + ')</span>' +
          '<span class="mono">' + ddIconHtml() + ' ' + S.formatNumber(t.dd) + ' → ' + S.formatNumber(t.dd + t.repairAmount) + ' / ' + S.formatNumber(t.maxDd) + '</span>' +
        '</button>'
      );
    }
    html += '</div>';
    openModal('Seleziona Bersaglio Riparazione', html);
  }

  function openSellConfirmModal(uid) {
    var list = S.state.equipment.storage || [];
    var inst = null;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].uid === uid) {
        inst = list[i];
        break;
      }
    }
    if (!inst) {
      showToast('Equipaggiamento non trovato.', 'err');
      return;
    }
    var model = S.EQUIP_MODELS[inst.modelId];
    if (!model) {
      return;
    }
    var html = (
      '<p class="section-subtitle" style="margin-bottom:12px;">Vuoi vendere definitivamente <strong class="equip-text-' + escapeHtml(model.slot) + '">' + escapeHtml(model.name) + '</strong> (' + escapeHtml(inst.uid) + ', ' + ddIconHtml() + ' ' + S.formatNumber(inst.dd) + '/' + S.formatNumber(model.maxDd) + ')?</p>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-warn" data-confirm-sell-uid="' + escapeHtml(inst.uid) + '">Conferma Vendita (+' + S.formatNumber(model.sellPrice) + ' Crediti)</button>' +
      '</div>'
    );
    openModal('Conferma Vendita Equipaggiamento', html);
  }

  function handleUseItemClick(source, itemId, triggerEl) {
    if (itemId === 'chip_identita') {
      if (S.state.mission.active) {
        triggerSoftDeny(triggerEl);
        showToast('Non puoi cambiare Nickname durante una missione.', 'err');
        return;
      }
      S.uiState.renameFeedback = { text: '', ok: true };
      if (typeof U.openRenameNicknameModal === 'function') {
        U.openRenameNicknameModal();
      }
      return;
    }
    var res = S.useItem(source, itemId, null);
    if (res.ok) {
      if (res.defeated) {
        if (typeof U.stopCombatAutoFire === 'function') {
          U.stopCombatAutoFire(true);
        }
        showToast(res.message, 'err');
        if (typeof U.openDefeatModal === 'function' && res.defeatSummary) {
          U.openDefeatModal(res.defeatSummary);
        }
        return;
      }
      if (itemId !== 'caricatore') {
        showToast(res.message, 'ok');
      }
      if (typeof U.flushPendingWeatherRecap === 'function') {
        U.flushPendingWeatherRecap();
      }
    } else if (res.needsTarget) {
      openRepairTargetModal(res);
    } else if (res.silentBlocked) {
      return;
    } else if (itemId === 'caricatore') {
      triggerSoftDeny(triggerEl);
    } else {
      showToast(res.message, 'err');
    }
  }

  var lastRenderedTab = null;

  function captureScrollSnapshot(rootEl) {
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') {
      return null;
    }
    var snap = {
      rootTop: rootEl.scrollTop || 0,
      modalCardTop: 0,
      hasModalCard: false,
      lootCols: {},
      dropLists: {},
      drawerTop: 0,
      hasDrawer: false,
      tavernSalaTop: 0,
      hasTavernSala: false,
      alphaLists: {},
      keyed: {}
    };
    var i, el, key;
    var lootCols = rootEl.querySelectorAll('[data-loot-col]');
    for (i = 0; i < lootCols.length; i += 1) {
      el = lootCols[i].querySelector('.loot-items-stack');
      if (el) {
        snap.lootCols[lootCols[i].getAttribute('data-loot-col')] = el.scrollTop;
      }
    }
    var dropLists = rootEl.querySelectorAll('.drop-list-scroll[data-drop-scroll-key]');
    for (i = 0; i < dropLists.length; i += 1) {
      key = dropLists[i].getAttribute('data-drop-scroll-key');
      if (key) {
        snap.dropLists[key] = dropLists[i].scrollTop;
      }
    }
    var drawer = rootEl.querySelector('.storage-equip-drawer');
    if (drawer) {
      snap.hasDrawer = true;
      snap.drawerTop = drawer.scrollTop;
    }
    var salaList = rootEl.querySelector('.tavern-sala-list');
    if (salaList) {
      snap.hasTavernSala = true;
      snap.tavernSalaTop = salaList.scrollTop;
    }
    var alphaLists = rootEl.querySelectorAll('.alpha-list-scroll[id]');
    for (i = 0; i < alphaLists.length; i += 1) {
      if (alphaLists[i].id) {
        snap.alphaLists[alphaLists[i].id] = alphaLists[i].scrollTop;
      }
    }
    var keyedEls = rootEl.querySelectorAll('[data-scroll-key]');
    for (i = 0; i < keyedEls.length; i += 1) {
      key = keyedEls[i].getAttribute('data-scroll-key');
      if (key) {
        snap.keyed[key] = keyedEls[i].scrollTop;
      }
    }
    var modalCard = typeof rootEl.closest === 'function' ? rootEl.closest('.modal-card') : null;
    if (modalCard && modalCard !== rootEl) {
      snap.hasModalCard = true;
      snap.modalCardTop = modalCard.scrollTop || 0;
    }
    return snap;
  }

  function restoreScrollSnapshot(rootEl, snap) {
    if (!rootEl || !snap || typeof rootEl.querySelectorAll !== 'function') {
      return;
    }
    var i, el, key;
    var lootCols = rootEl.querySelectorAll('[data-loot-col]');
    for (i = 0; i < lootCols.length; i += 1) {
      key = lootCols[i].getAttribute('data-loot-col');
      if (Object.prototype.hasOwnProperty.call(snap.lootCols, key)) {
        el = lootCols[i].querySelector('.loot-items-stack');
        if (el) {
          el.scrollTop = snap.lootCols[key];
        }
      }
    }
    var dropLists = rootEl.querySelectorAll('.drop-list-scroll[data-drop-scroll-key]');
    for (i = 0; i < dropLists.length; i += 1) {
      key = dropLists[i].getAttribute('data-drop-scroll-key');
      if (Object.prototype.hasOwnProperty.call(snap.dropLists, key)) {
        dropLists[i].scrollTop = snap.dropLists[key];
      }
    }
    if (snap.hasDrawer) {
      var drawer = rootEl.querySelector('.storage-equip-drawer');
      if (drawer) {
        drawer.scrollTop = snap.drawerTop;
      }
    }
    if (snap.hasTavernSala) {
      var salaList = rootEl.querySelector('.tavern-sala-list');
      if (salaList) {
        salaList.scrollTop = snap.tavernSalaTop;
      }
    }
    var alphaLists = rootEl.querySelectorAll('.alpha-list-scroll[id]');
    for (i = 0; i < alphaLists.length; i += 1) {
      if (alphaLists[i].id && Object.prototype.hasOwnProperty.call(snap.alphaLists, alphaLists[i].id)) {
        alphaLists[i].scrollTop = snap.alphaLists[alphaLists[i].id];
      }
    }
    var keyedEls = rootEl.querySelectorAll('[data-scroll-key]');
    for (i = 0; i < keyedEls.length; i += 1) {
      key = keyedEls[i].getAttribute('data-scroll-key');
      if (Object.prototype.hasOwnProperty.call(snap.keyed, key)) {
        keyedEls[i].scrollTop = snap.keyed[key];
      }
    }
    rootEl.scrollTop = snap.rootTop || 0;
    if (snap.hasModalCard && typeof rootEl.closest === 'function') {
      var modalCard = rootEl.closest('.modal-card');
      if (modalCard && modalCard !== rootEl) {
        modalCard.scrollTop = snap.modalCardTop || 0;
      }
    }
  }

  function replaceHtmlPreservingScroll(containerEl, nextHtml) {
    if (!containerEl) {
      return;
    }
    var snap = captureScrollSnapshot(containerEl);
    containerEl.innerHTML = nextHtml;
    restoreScrollSnapshot(containerEl, snap);
  }

  function renderActiveTab() {
    var content = document.getElementById('tab-content');
    if (!content) {
      return;
    }
    var active = S.state.ui.activeTab;
    var sameTab = lastRenderedTab === active;
    var scrollSnap = sameTab ? captureScrollSnapshot(content) : null;
    if (active !== 'mission' && typeof U.unmountCombatArena === 'function') {
      U.unmountCombatArena();
    }
    if (active === 'map') {
      U.renderMapTab(content);
    } else if (active === 'mission') {
      U.renderMissionTab(content);
    } else if (active === 'options') {
      U.renderOptionsTab(content);
    } else {
      U.renderShipTab(content);
    }
    lastRenderedTab = active;
    if (sameTab && scrollSnap) {
      restoreScrollSnapshot(content, scrollSnap);
    } else {
      content.scrollTop = 0;
    }
  }

  function refreshCooldownElements() {
    if (typeof S.tickPassiveHeal === 'function') {
      S.tickPassiveHeal();
    }

    syncHudVitalsAndFloats(S.state.player, S.getLevelData(S.state.player.level));

    var kinds = ['regen', 'supply'];
    var i, kind, rem, total, pct, btn, fillEl, textEl;
    for (i = 0; i < kinds.length; i += 1) {
      kind = kinds[i];
      btn = document.querySelector('[data-cd-btn="' + kind + '"]');
      if (!btn) {
        continue;
      }
      fillEl = btn.querySelector('[data-cd-fill="' + kind + '"]');
      textEl = btn.querySelector('[data-cd-text="' + kind + '"]');
      rem = S.getCooldownRemaining(kind);
      total = S.toInt(S.COOLDOWN_TARGETS && S.COOLDOWN_TARGETS[kind], kind === 'regen' ? 120 : 240);
      if (rem > 0) {
        pct = percentInt(Math.max(0, total - rem), total);
        btn.disabled = true;
        btn.classList.add('is-recharging');
        if (fillEl) {
          fillEl.style.width = pct + '%';
        }
        if (textEl) {
          textEl.textContent = pct + '%';
        }
      } else {
        btn.disabled = false;
        btn.classList.remove('is-recharging');
        if (fillEl) {
          fillEl.style.width = '0%';
        }
        if (textEl) {
          textEl.textContent = kind === 'regen' ? icon('modules', 'regen') + ' Rigenera' : icon('modules', 'supply') + ' Rifornimenti';
        }
      }
    }

    var globalWeatherCd = typeof S.getActiveWeatherResearchCooldown === 'function'
      ? S.getActiveWeatherResearchCooldown()
      : { active: false, remainingSec: 0 };
    var wBtns = document.querySelectorAll('[data-weather-cd-btn]');
    var wIdx, wBtn, wId, wSt, wDef, wEffRem;
    for (wIdx = 0; wIdx < wBtns.length; wIdx += 1) {
      wBtn = wBtns[wIdx];
      wId = wBtn.getAttribute('data-weather-cd-btn');
      if (!wId || typeof S.getWeatherResearchState !== 'function') {
        continue;
      }
      wSt = S.getWeatherResearchState(wId);
      wDef = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(wId) : null;
      wEffRem = Math.max(wSt.remainingSec || 0, globalWeatherCd.remainingSec || 0);
      if (wEffRem > 0) {
        wBtn.disabled = true;
        wBtn.classList.remove('btn-primary');
        wBtn.classList.add('btn-ghost');
        wBtn.removeAttribute('data-wc-research');
        wBtn.textContent = 'In ricarica: ' + S.formatDuration(wEffRem);
      } else if (!wSt.completed && wSt.analyzed) {
        wBtn.disabled = false;
        wBtn.classList.remove('btn-ghost');
        wBtn.classList.add('btn-primary');
        wBtn.setAttribute('data-wc-research', wId);
        wBtn.textContent = 'Esegui Ricerca (' + S.formatNumber(wDef ? wDef.researchCooldownMin : 15) + ' min)';
      }
    }

    var whTimers = document.querySelectorAll('[data-wh-timer]');
    var wtIdx, wtEl, wtPid, wtRem, needMapRefresh = false;
    for (wtIdx = 0; wtIdx < whTimers.length; wtIdx += 1) {
      wtEl = whTimers[wtIdx];
      wtPid = wtEl.getAttribute('data-wh-timer') || 'earth';
      wtRem = typeof S.getWarehouseServiceRemainingSec === 'function' ? S.getWarehouseServiceRemainingSec(wtPid) : 0;
      if (wtEl.classList.contains('wh-modal-timer')) {
        wtEl.textContent = icon('stats', 'turns') + ' ' + S.formatDuration(wtRem);
      } else if (wtEl.classList.contains('wh-map-timer')) {
        if (wtRem > 0) {
          wtEl.textContent = icon('stats', 'turns') + ' ' + S.formatDuration(wtRem);
        } else {
          needMapRefresh = true;
        }
      }
    }

    var wcMapTimers = document.querySelectorAll('[data-wc-map-timer]');
    var wcTIdx, wcTEl;
    for (wcTIdx = 0; wcTIdx < wcMapTimers.length; wcTIdx += 1) {
      wcTEl = wcMapTimers[wcTIdx];
      if (globalWeatherCd.remainingSec > 0) {
        wcTEl.textContent = icon('stats', 'turns') + ' ' + S.formatDuration(globalWeatherCd.remainingSec);
      } else {
        needMapRefresh = true;
      }
    }

    if (typeof S.getTavernTimeStatus === 'function') {
      var curTavernStatus = S.getTavernTimeStatus((S.state.player && S.state.player.planetId) || 'earth');
      var tavKey = curTavernStatus.period + '|' + (curTavernStatus.isClosingSoon ? '1' : '0') + '|' + (curTavernStatus.isClosed ? '1' : '0');
      if (S.uiState && S.uiState.lastTavernTimeKey && S.uiState.lastTavernTimeKey !== tavKey) {
        if (S.state.ui && S.state.ui.activeTab === 'map') {
          needMapRefresh = true;
        }
        if (S.uiState.activeModalKind === 'location_locanda' && typeof U.refreshTavernModal === 'function') {
          U.refreshTavernModal();
        }
      }
      if (S.uiState) {
        S.uiState.lastTavernTimeKey = tavKey;
      }
      var clockEls = document.querySelectorAll('[data-tavern-clock]');
      var cIdx;
      for (cIdx = 0; cIdx < clockEls.length; cIdx += 1) {
        clockEls[cIdx].textContent = '🕐 ' + curTavernStatus.clockText;
      }
    }

    if (needMapRefresh) {
      renderActiveTab();
    }
  }

  var tooltipAnchorEl = null;
  var tooltipInitialized = false;

  function renderEntityHoverHtml(kind, id, opts) {
    if (kind === 'ammo') {
      var unitAmmoW = S.fromWeightTenths(S.toWeightTenths(S.AMMO_WEIGHT));
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + ammoIconHtml() + ' Munizioni</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="weight-text">' + weightIconHtml() + ' ' + S.formatWeight(unitAmmoW) + ' pt.</span>' +
        '</div>' +
        '<div class="entity-tt-desc">Munizioni per il fucile spaziale (' + S.formatWeight(S.AMMO_WEIGHT) + ' pt. ciascuna; capienza infinita in Stiva e Magazzino).</div>'
      );
    }

    if (kind === 'item') {
      var def = S.ITEMS[id];
      if (!def) {
        return '';
      }
      var unitW = S.fromWeightTenths(S.toWeightTenths(def.weight));
      var itemIcon = itemIconHtml(def);
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + (itemIcon ? itemIcon + ' ' : '') + escapeHtml(def.name) + '</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="weight-text">' + weightIconHtml() + ' ' + S.formatWeight(unitW) + ' pt.</span>' +
        '</div>' +
        '<div class="entity-tt-desc">' + renderRichTextHtml(def.description || '') + '</div>'
      );
    }

    if (kind === 'inv_weight') {
      var isCargoZone = id === 'cargo';
      var isWarehouseZone = id === 'warehouse';
      var curPid = (S.state.player && S.state.player.planetId) || 'earth';
      var itemsW = isWarehouseZone
        ? (typeof S.getWarehouseItemsWeight === 'function' ? S.getWarehouseItemsWeight(curPid) : 0)
        : (isCargoZone ? S.getCargoItemsWeight() : S.getBackpackItemsWeight());
      var ammoW = isWarehouseZone
        ? (typeof S.getWarehouseAmmoWeight === 'function' ? S.getWarehouseAmmoWeight(curPid) : 0)
        : (isCargoZone ? S.getCargoAmmoWeight() : S.getBackpackAmmoWeight());
      var totalShownW = (isCargoZone || isWarehouseZone) ? itemsW : S.getBackpackTotalWeight();
      var maxW = isWarehouseZone
        ? (typeof S.getWarehouseMaxWeight === 'function' ? S.getWarehouseMaxWeight(curPid) : 500)
        : (isCargoZone ? S.getCargoMaxWeight() : S.state.backpack.maxWeight);
      var titleLabel = isWarehouseZone
        ? (icon('modules', 'warehouse') + ' Peso Magazzino')
        : (isCargoZone ? (icon('modules', 'cargo') + ' Peso Stiva') : (icon('modules', 'backpack') + ' Peso Zaino'));
      var wIc = weightIconHtml();
      var ammoNote = isWarehouseZone
        ? ' <span class="entity-tt-note">(escluse dal limite Magazzino)</span>'
        : (isCargoZone ? ' <span class="entity-tt-note">(escluse dal limite Stiva)</span>' : '');
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + escapeHtml(titleLabel) + '</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="weight-text">' + wIc + ' ' + S.formatWeight(totalShownW) + ' / ' + S.formatWeight(maxW) + ' pt.</span>' +
        '</div>' +
        '<div class="entity-tt-desc entity-tt-breakdown">' +
          '<div class="entity-tt-row"><span>' + ammoIconHtml() + ' Munizioni:</span><span class="weight-text">' + wIc + ' ' + S.formatWeight(ammoW) + ' pt.</span>' + ammoNote + '</div>' +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('modules', 'cargo') + ' Oggetti:') + '</span><span class="weight-text">' + wIc + ' ' + S.formatWeight(itemsW) + ' pt.</span></div>' +
        '</div>'
      );
    }

    if (kind === 'equip') {
      var model = S.EQUIP_MODELS[id];
      if (!model) {
        return '';
      }
      var slotMeta = S.EQUIP_SLOTS[model.slot] || null;
      var eqIcon = slotMeta && slotMeta.icon ? slotMeta.icon + ' ' : '';
      var hasDd = opts && opts.dd !== null && opts.dd !== undefined && opts.dd !== '';
      var ddText = hasDd
        ? (S.formatNumber(opts.dd) + ' / ' + S.formatNumber(model.maxDd))
        : S.formatNumber(model.maxDd);
      var eqExtraHtml = '';
      if (model.slot === 'helmet' && model.visionRange) {
        eqExtraHtml = '<div class="entity-tt-row"><span>👁️ Vista:</span><span><strong>' + S.formatNumber(model.visionRange) + '</strong></span></div>';
      } else if (model.slot === 'rifle' && model.maxTargets) {
        eqExtraHtml = '<div class="entity-tt-row"><span>🎯 Target max:</span><span><strong>' + S.formatNumber(model.maxTargets) + '</strong> · Range: <strong>' + S.formatNumber(model.range || 5) + '</strong></span></div>';
      }
      return (
        '<div class="entity-tt-head">' +
          '<span class="equip-text-' + escapeHtml(model.slot) + '"><strong class="entity-tt-name">' + escapeHtml(eqIcon + model.name) + '</strong></span>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-meta">V: ' + S.formatNumber(model.score) + '</span>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-meta">' + ddText + ' ' + ddIconHtml() + '</span>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-credits">' + creditsIconHtml() + ' ' + S.formatNumber(model.sellPrice) + '</span>' +
        '</div>' +
        '<div class="entity-tt-desc">' + renderRichTextHtml(model.description || '') + eqExtraHtml + '</div>'
      );
    }

    if (kind === 'alien') {
      var aDef = typeof S.getAlienDef === 'function' ? S.getAlienDef(id) : null;
      if (!aDef) {
        return '';
      }
      var curPid = (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
      var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(curPid) : null;
      var curDiff = (S.state && S.state.mission && S.state.mission.selectedDifficulty) || 3;
      var curMCfg = curPlanet && curPlanet.missions ? curPlanet.missions[curDiff] : null;
      var dmgText = '';
      if (!aDef.isMutant) {
        dmgText = S.formatNumber(curMCfg ? curMCfg.enemyDamage : 3) + ' / turno';
      } else if (S.toInt(aDef.attackRange, 0) <= 0) {
        dmgText = 'Nessuno (non attacca)';
      } else {
        var effMutDmg = Math.max(0, S.toInt(aDef.baseDamage, 0) + (curPlanet ? S.toInt(curPlanet.mutantDamageBonus, 0) : 0));
        dmgText = S.formatNumber(effMutDmg) + ' / turno (Range ' + S.formatNumber(aDef.attackRange) + ')';
      }
      var trigHtml = '';
      if (Array.isArray(aDef.triggers) && aDef.triggers.length > 0) {
        var ti, tr, stDef;
        for (ti = 0; ti < aDef.triggers.length; ti += 1) {
          tr = aDef.triggers[ti];
          stDef = typeof S.getStatusDef === 'function' ? S.getStatusDef(tr.statusId) : null;
          trigHtml += '<div class="entity-tt-row"><span>Trigger ' + escapeHtml(tr.slot) + ' (Range ' + S.formatNumber(tr.range) + '):</span><span><strong>' + S.formatNumber(tr.chance) + '%</strong> <em>' + escapeHtml(stDef ? stDef.name : tr.statusId) + '</em></span></div>';
        }
      }
      var hpShown = opts && opts.hp !== null && opts.hp !== undefined ? (S.formatNumber(opts.hp) + '/' + S.formatNumber(aDef.hp)) : S.formatNumber(aDef.hp);
      var shShown = opts && opts.shield !== null && opts.shield !== undefined ? (S.formatNumber(opts.shield) + '/' + S.formatNumber(aDef.shield)) : S.formatNumber(aDef.shield);
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + (aDef.isMutant ? '☣️ ' : '👽 ') + escapeHtml(aDef.name) + '</strong>' +
          (opts && opts.pos ? '<span class="entity-tt-sep">·</span><span class="entity-tt-meta">Slot #' + S.formatNumber(opts.pos) + '</span>' : '') +
        '</div>' +
        '<div class="entity-tt-desc entity-tt-breakdown">' +
          '<div class="entity-tt-row"><span>' + icon('stats', 'hp') + ' Vita / ' + icon('stats', 'shield') + ' Scudo:</span><span><strong>' + hpShown + '</strong> / <strong>' + shShown + '</strong></span></div>' +
          '<div class="entity-tt-row"><span>Danno:</span><span><strong>' + escapeHtml(dmgText) + '</strong></span></div>' +
          '<div class="entity-tt-row"><span>Range attacco:</span><span><strong>' + S.formatNumber(aDef.attackRange) + '</strong></span></div>' +
          '<div class="entity-tt-row"><span>Meteo:</span><span>Immune</span></div>' +
          trigHtml +
          (opts && opts.targeted ? '<div class="entity-tt-row"><span>🎯 Target Fucile:</span><span><strong>Agganciato</strong> (trascina su un altro mutato per spostare)</span></div>' : '') +
        '</div>'
      );
    }

    if (kind === 'book') {
      var book = typeof S.getBook === 'function' ? S.getBook(id) : null;
      if (!book) {
        return '';
      }
      var isOpened = typeof S.isBookOpened === 'function' && S.isBookOpened(id);
      var title = book.title + (book.chapter ? ' [Capitolo ' + book.chapter + ']' : '');
      var val = S.toInt(book.valueCredits, S.BOOK_DUPLICATE_CREDITS || 2000);
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + escapeHtml((icon('items', 'book') || '📖') + ' ' + title) + '</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-credits">' + creditsIconHtml() + ' ' + S.formatNumber(val) + '</span>' +
        '</div>' +
        '<div class="entity-tt-desc">' + escapeHtml(isOpened ? (book.effectText || '') : 'Libro da collezione — leggilo nella Biblioteca di bordo.') + '</div>'
      );
    }

    if (kind === 'status') {
      return typeof U.renderStatusHoverHtml === 'function' ? U.renderStatusHoverHtml(id, opts) : '';
    }

    if (kind === 'weather') {
      return typeof U.renderWeatherHoverHtml === 'function' ? U.renderWeatherHoverHtml(id, opts) : '';
    }

    if (kind === 'weather_briefing') {
      return typeof U.renderBriefingWeatherHoverHtml === 'function' ? U.renderBriefingWeatherHoverHtml(id, opts) : '';
    }

    if (kind === 'drop_chance') {
      if (opts && opts.bossGrant) {
        return (
          '<div class="entity-tt-head">' +
            '<strong class="entity-tt-name">% Drop: BossGrant</strong>' +
          '</div>'
        );
      }
      var cBase = opts && opts.base !== null && opts.base !== undefined ? S.toInt(opts.base, 0) : 0;
      var cBonus = opts && opts.bonus !== null && opts.bonus !== undefined ? S.toInt(opts.bonus, 0) : 0;
      var cEff = opts && opts.eff !== null && opts.eff !== undefined ? S.toInt(opts.eff, cBase) : cBase;
      var cBookIcon = escapeHtml(icon('items', 'book') || '📖');
      if (cBonus !== 0) {
        return (
          '<div class="entity-tt-head">' +
            '<strong class="entity-tt-name">% Drop: ' + S.formatNumber(cEff) + '% = ' + S.formatNumber(cBase) + '% ' + (cBonus >= 0 ? '+ ' : '- ') + S.formatNumber(Math.abs(cBonus)) + '% (' + cBookIcon + ')</strong>' +
          '</div>'
        );
      }
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">% Drop: ' + S.formatNumber(cEff) + '%</strong>' +
        '</div>'
      );
    }

    if (kind === 'drop_qty') {
      var qBase = opts && opts.base !== null && opts.base !== undefined ? S.toInt(opts.base, 1) : 1;
      var qBonus = opts && opts.bonus !== null && opts.bonus !== undefined ? S.toInt(opts.bonus, 0) : 0;
      var qEff = opts && opts.eff !== null && opts.eff !== undefined ? S.toInt(opts.eff, qBase) : qBase;
      var qBookIcon = escapeHtml(icon('items', 'book') || '📖');
      if (qBonus !== 0) {
        return (
          '<div class="entity-tt-head">' +
            '<strong class="entity-tt-name">Drop: ' + S.formatNumber(qEff) + ' = ' + S.formatNumber(qBase) + ' ' + (qBonus >= 0 ? '+ ' : '- ') + S.formatNumber(Math.abs(qBonus)) + ' (' + qBookIcon + ')</strong>' +
          '</div>'
        );
      }
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">Drop: ' + S.formatNumber(qEff) + '</strong>' +
        '</div>'
      );
    }

    if (kind === 'recap_player_status') {
      var p = S.state.player;
      var lv = S.getLevelData(p.level);
      var eq = (S.state.equipment && S.state.equipment.equipped) || {};
      var ddIc = ddIconHtml();
      function eqRowHtml(slotKey, label) {
        var inst = eq[slotKey];
        var ic = escapeHtml(icon('equip', slotKey));
        if (!inst) {
          return '<div class="entity-tt-row"><span>' + ic + ' ' + escapeHtml(label) + ':</span><span class="mono">Non equipaggiato</span></div>';
        }
        var mod = S.EQUIP_MODELS && S.EQUIP_MODELS[inst.modelId];
        var maxDd = mod ? mod.maxDd : 0;
        return '<div class="entity-tt-row"><span>' + ic + ' ' + escapeHtml(label) + ':</span><span class="mono">' + ddIc + ' ' + S.formatNumber(inst.dd) + ' / ' + S.formatNumber(maxDd) + '</span></div>';
      }
      var expText = lv.nextExp
        ? (S.formatNumber(p.exp) + ' / ' + S.formatNumber(lv.nextExp))
        : 'LIV. MAX';
      return (
        '<div class="entity-tt-desc entity-tt-breakdown">' +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('stats', 'hp')) + ' Vita:</span><span class="mono">' + S.formatNumber(p.hp) + ' / ' + S.formatNumber(lv.maxHp) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('stats', 'shield')) + ' Scudo:</span><span class="mono">' + S.formatNumber(p.shield) + ' / ' + S.formatNumber(lv.maxShield) + '</span></div>' +
          eqRowHtml('helmet', 'Casco') +
          eqRowHtml('suit', 'Tuta') +
          eqRowHtml('boots', 'Stivali') +
          eqRowHtml('rifle', 'Fucile') +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('stats', 'exp')) + ' EXP attuale:</span><span class="mono">' + escapeHtml(expText) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + creditsIconHtml() + ' Crediti:</span><span class="mono">' + S.formatNumber(p.credits) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('stats', 'liquids')) + ' Liquidi Plusvalenti:</span><span class="mono">' + S.formatNumber(p.liquids) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('stats', 'organics')) + ' Composto Organico:</span><span class="mono">' + S.formatNumber(p.organics || 0) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('stats', 'clues')) + ' Punti Indizio:</span><span class="mono">' + S.formatNumber(p.clues) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + escapeHtml(icon('stats', 'passepartout')) + ' Punti Passepartout:</span><span class="mono">' + S.formatNumber(p.passepartout || 0) + '</span></div>' +
        '</div>'
      );
    }

    if (kind === 'daily_bonus') {
      var rewards = typeof S.getDailyBonusRewards === 'function' ? S.getDailyBonusRewards() : { bootsDd: 3, passepartout: 0 };
      var liHtml = '<li>+' + S.formatNumber(rewards.bootsDd) + ' ' + ddIconHtml() + ' agli Stivali</li>';
      if (rewards.passepartout > 0) {
        liHtml += '<li>+' + S.formatNumber(rewards.passepartout) + ' ' + escapeHtml(icon('stats', 'passepartout')) + ' Punti Passepartout</li>';
      }
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">Ricompense:</strong>' +
        '</div>' +
        '<ul class="entity-tt-bullet-list">' + liHtml + '</ul>'
      );
    }

    return '';
  }

  function ensureEntityTooltipEl() {
    var el = document.getElementById('entity-tooltip');
    if (!el && typeof document !== 'undefined' && document.body) {
      el = document.createElement('div');
      el.id = 'entity-tooltip';
      el.className = 'entity-tooltip hidden';
      el.setAttribute('role', 'tooltip');
      document.body.appendChild(el);
    }
    return el;
  }

  function hideEntityTooltip() {
    tooltipAnchorEl = null;
    var el = typeof document !== 'undefined' ? document.getElementById('entity-tooltip') : null;
    if (el) {
      el.classList.add('hidden');
      el.innerHTML = '';
    }
  }

  function positionEntityTooltip(el, anchorEl) {
    var rect = anchorEl.getBoundingClientRect();
    var tipRect = el.getBoundingClientRect();
    var margin = 10;
    var left = rect.left;
    if (left + tipRect.width > window.innerWidth - margin) {
      left = window.innerWidth - tipRect.width - margin;
    }
    if (left < margin) {
      left = margin;
    }
    var top = rect.bottom + 6;
    if (top + tipRect.height > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - tipRect.height - 6);
    }
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function showEntityTooltip(anchorEl) {
    if (!anchorEl) {
      hideEntityTooltip();
      return;
    }
    if (S.uiState && (S.uiState.draggingInventoryItem || S.uiState.draggingLootEntryId || S.uiState.dragQtyPopover)) {
      hideEntityTooltip();
      return;
    }
    var kind = anchorEl.getAttribute('data-hover-entity');
    var id = anchorEl.getAttribute('data-hover-id');
    var qtyAttr = anchorEl.getAttribute('data-hover-qty');
    var ddAttr = anchorEl.getAttribute('data-hover-dd');
    var cargoAttr = anchorEl.getAttribute('data-hover-cargo');
    var turnsAttr = anchorEl.getAttribute('data-hover-turns');
    var slotAttr = anchorEl.getAttribute('data-hover-slot');
    var glossaryAttr = anchorEl.getAttribute('data-hover-glossary');
    var planetAttr = anchorEl.getAttribute('data-hover-planet') || '';
    var baseAttr = anchorEl.getAttribute('data-hover-base');
    var bonusAttr = anchorEl.getAttribute('data-hover-bonus');
    var effAttr = anchorEl.getAttribute('data-hover-eff');
    var bossGrantAttr = anchorEl.getAttribute('data-hover-boss-grant');
    var hpAttr = anchorEl.getAttribute('data-hover-hp');
    var shieldAttr = anchorEl.getAttribute('data-hover-shield');
    var posAttr = anchorEl.getAttribute('data-hover-pos');
    var targetedAttr = anchorEl.getAttribute('data-hover-targeted');
    var html = renderEntityHoverHtml(kind, id, {
      qty: qtyAttr ? S.toInt(qtyAttr, 0) : 0,
      dd: ddAttr !== null && ddAttr !== '' ? S.toInt(ddAttr, 0) : null,
      cargo: cargoAttr === '1',
      turns: turnsAttr ? S.toInt(turnsAttr, 0) : 0,
      slot: slotAttr ? S.toInt(slotAttr, 0) : 0,
      glossary: glossaryAttr === '1',
      planet: planetAttr,
      base: baseAttr !== null && baseAttr !== '' ? S.toInt(baseAttr, 0) : null,
      bonus: bonusAttr !== null && bonusAttr !== '' ? S.toInt(bonusAttr, 0) : null,
      eff: effAttr !== null && effAttr !== '' ? S.toInt(effAttr, 0) : null,
      bossGrant: bossGrantAttr === '1',
      hp: hpAttr !== null && hpAttr !== '' ? S.toInt(hpAttr, 0) : null,
      shield: shieldAttr !== null && shieldAttr !== '' ? S.toInt(shieldAttr, 0) : null,
      pos: posAttr !== null && posAttr !== '' ? S.toInt(posAttr, 0) : null,
      targeted: targetedAttr === '1'
    });
    if (!html) {
      hideEntityTooltip();
      return;
    }
    var el = ensureEntityTooltipEl();
    if (!el) {
      return;
    }
    tooltipAnchorEl = anchorEl;
    el.innerHTML = html;
    el.classList.remove('hidden');
    positionEntityTooltip(el, anchorEl);
  }

  function initEntityTooltips() {
    if (tooltipInitialized || typeof document === 'undefined') {
      return;
    }
    tooltipInitialized = true;
    ensureEntityTooltipEl();

    document.addEventListener('mouseover', function (e) {
      if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
        return;
      }
      var target = e.target && e.target.closest ? e.target.closest('[data-hover-entity]') : null;
      if (!target) {
        if (tooltipAnchorEl) {
          hideEntityTooltip();
        }
        return;
      }
      if (target !== tooltipAnchorEl) {
        showEntityTooltip(target);
      }
    });

    document.addEventListener('mouseout', function (e) {
      if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
        return;
      }
      if (!tooltipAnchorEl) {
        return;
      }
      if (!e.relatedTarget || !tooltipAnchorEl.contains(e.relatedTarget)) {
        var nextAnchor = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-hover-entity]') : null;
        if (!nextAnchor) {
          hideEntityTooltip();
        }
      }
    });

    document.addEventListener('scroll', hideEntityTooltip, true);
    document.addEventListener('dragstart', hideEntityTooltip, true);
    document.addEventListener('mousedown', function () {
      if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
        return;
      }
      hideEntityTooltip();
    }, true);
  }

  function render() {
    hideEntityTooltip();
    if (typeof U.clearSmartphoneSelection === 'function') {
      U.clearSmartphoneSelection();
    }
    renderHud();
    renderTabs();
    renderActiveTab();
    if (S.uiState.activeModalKind === 'backpack_cargo') {
      var bodyEl = document.getElementById('modal-body');
      if (bodyEl && typeof U.renderBackpackCargoSection === 'function') {
        replaceHtmlPreservingScroll(bodyEl, U.renderBackpackCargoSection());
      }
    } else if (S.uiState.activeModalKind === 'mission_recap') {
      if (typeof U.refreshRecapModal === 'function') {
        U.refreshRecapModal();
      }
    } else if (S.uiState.activeModalKind === 'location_weather_center') {
      if (typeof U.refreshWeatherCenterModal === 'function') {
        U.refreshWeatherCenterModal();
      }
    } else if (S.uiState.activeModalKind === 'location_warehouse') {
      if (typeof U.refreshWarehouseModal === 'function') {
        U.refreshWarehouseModal();
      }
    } else if (S.uiState.activeModalKind === 'location_compounder') {
      if (typeof U.refreshCompounderModal === 'function') {
        U.refreshCompounderModal();
      }
    } else if (S.uiState.activeModalKind === 'location_locanda') {
      if (typeof U.refreshTavernModal === 'function') {
        U.refreshTavernModal();
      }
    } else if (S.uiState.activeModalKind === 'rename_nickname') {
      if (typeof U.refreshRenameNicknameModal === 'function') {
        U.refreshRenameNicknameModal();
      }
    } else if (S.uiState.activeModalKind === 'skip_recap_config') {
      if (typeof U.refreshSkipRecapModal === 'function') {
        U.refreshSkipRecapModal();
      }
    }
  }

  U.escapeHtml = escapeHtml;
  U.percentInt = percentInt;
  U.showToast = showToast;
  U.triggerSoftDeny = triggerSoftDeny;
  U.applyModalSizeClasses = applyModalSizeClasses;
  U.openModal = openModal;
  U.closeModal = closeModal;
  U.captureScrollSnapshot = captureScrollSnapshot;
  U.restoreScrollSnapshot = restoreScrollSnapshot;
  U.replaceHtmlPreservingScroll = replaceHtmlPreservingScroll;
  U.icon = icon;
  U.weightIconHtml = weightIconHtml;
  U.ddIconHtml = ddIconHtml;
  U.ammoIconHtml = ammoIconHtml;
  U.itemIconHtml = itemIconHtml;
  U.creditsIconHtml = creditsIconHtml;
  U.renderRichTextHtml = renderRichTextHtml;
  U.formatRecapValue = formatRecapValue;
  U.formatGlobalScoreActive = formatGlobalScoreActive;
  U.formatAliensRange = formatAliensRange;
  U.renderFeatureBadges = renderFeatureBadges;
  U.renderEquipSlotCard = renderEquipSlotCard;
  U.renderDropPreviewList = renderDropPreviewList;
  U.renderEntityHoverHtml = renderEntityHoverHtml;
  U.renderAlphabetListHtml = renderAlphabetListHtml;
  U.showEntityTooltip = showEntityTooltip;
  U.hideEntityTooltip = hideEntityTooltip;
  U.initEntityTooltips = initEntityTooltips;
  U.renderHud = renderHud;
  U.renderTabs = renderTabs;
  U.openRepairTargetModal = openRepairTargetModal;
  U.openSellConfirmModal = openSellConfirmModal;
  U.handleUseItemClick = handleUseItemClick;
  U.renderActiveTab = renderActiveTab;
  U.refreshCooldownElements = refreshCooldownElements;
  U.render = render;
})();
