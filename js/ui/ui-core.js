// js/ui/ui-core.js — Helper UI condivisi, modali, scroll preservation e render principale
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
    missionShowComponents: false,
    missionShowWeights: false,
    discardMode: { backpack: false, cargo: false, warehouse: false },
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

    if (prevModalKind === 'location_warehouse' && typeof U.resetWarehouseModalSession === 'function') {
      U.resetWarehouseModalSession();
    }
    if (prevModalKind === 'location_compounder' && typeof U.resetCompounderModalSession === 'function') {
      U.resetCompounderModalSession();
    }
    if (prevModalKind === 'location_locanda') {
      S.uiState.tavernModal = null;
    }

    S.uiState.activeModalKind = null;
    S.uiState.transferPicker = null;
    if (typeof U.abortActivePointerDrag === 'function') {
      U.abortActivePointerDrag();
    }
    S.uiState.draggingLootEntryId = null;
    S.uiState.draggingInventoryItem = null;
    S.uiState.dragQtyPopover = null;
    S.uiState.recapRepairPicker = null;
    S.uiState.bookModal = null;
    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }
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

  function fuelIconHtml(extraClass) {
    var src = (S.UI_ICONS && S.UI_ICONS.fuel) || 'assets/ui/fuel.png';
    return '<img class="inline-ui-icon inline-fuel-icon' + (extraClass ? ' ' + extraClass : '') + '" src="' + escapeHtml(src) + '" alt="Carburante">';
  }

  function getExplorerSpritePath() {
    var eq = (S.state && S.state.equipment && S.state.equipment.equipped) || {};
    var suitInst = eq.suit;
    var rifleInst = eq.rifle;
    var suitModel = suitInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[suitInst.modelId] : null;
    var rifleModel = rifleInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[rifleInst.modelId] : null;
    var suitTier = (suitModel && suitModel.tier === 'advanced') ? 'advanced' : 'simple';
    var rifleTier = (rifleModel && rifleModel.tier === 'advanced') ? 'advanced' : 'simple';
    return 'assets/combat/explorer_' + suitTier + '_' + rifleTier + '.png';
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
      .replace(/\{\{fuel\}\}/g, fuelIconHtml())
      .replace(/\{\{status:([a-z0-9_]+)\}\}/g, function (_, stId) {
        var stDef = S.STATUSES && S.STATUSES[stId];
        return '<em>' + escapeHtml(stDef ? stDef.name : stId) + '</em>';
      })
      .replace(/💳/g, creditsIconHtml());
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
      snap.lootCols[lootCols[i].getAttribute('data-loot-col')] = {
        colTop: lootCols[i].scrollTop || 0,
        stackTop: el ? (el.scrollTop || 0) : 0
      };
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
        var savedLootScroll = snap.lootCols[key];
        lootCols[i].scrollTop = (savedLootScroll && savedLootScroll.colTop) || 0;
        el = lootCols[i].querySelector('.loot-items-stack');
        if (el) {
          el.scrollTop = (savedLootScroll && savedLootScroll.stackTop) || 0;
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
    var inFlight = typeof S.isSpaceFlightActive === 'function' && S.isSpaceFlightActive();
    var flightBannerHtml = inFlight && typeof U.renderFlightBannerHtml === 'function' ? U.renderFlightBannerHtml() : '';
    if (inFlight && active === 'map') {
      content.innerHTML = flightBannerHtml;
    } else if (active === 'map') {
      U.renderMapTab(content);
    } else if (active === 'mission') {
      U.renderMissionTab(content);
    } else if (active === 'options') {
      U.renderOptionsTab(content);
      if (flightBannerHtml) {
        content.insertAdjacentHTML('afterbegin', flightBannerHtml);
      }
    } else {
      U.renderShipTab(content);
      if (flightBannerHtml) {
        content.insertAdjacentHTML('afterbegin', flightBannerHtml);
      }
    }
    lastRenderedTab = active;
    if (sameTab && scrollSnap) {
      restoreScrollSnapshot(content, scrollSnap);
    } else {
      content.scrollTop = 0;
    }
  }

  function render() {
    if (typeof U.hideEntityTooltip === 'function') {
      U.hideEntityTooltip();
    }
    if (typeof U.clearSmartphoneSelection === 'function') {
      U.clearSmartphoneSelection();
    }
    if (typeof U.renderHud === 'function') {
      U.renderHud();
    }
    if (typeof U.renderTabs === 'function') {
      U.renderTabs();
    }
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
    } else if (S.uiState.activeModalKind === 'location_fuel_pump') {
      if (typeof U.refreshFuelPumpModal === 'function') {
        U.refreshFuelPumpModal();
      }
    } else if (S.uiState.activeModalKind === 'location_mechanic') {
      if (typeof U.refreshMechanicModal === 'function') {
        U.refreshMechanicModal();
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

  function isZoneDiscardMode(zoneKey) {
    if (!zoneKey || !S.uiState) {
      return false;
    }
    if (!S.uiState.discardMode || typeof S.uiState.discardMode !== 'object') {
      S.uiState.discardMode = { backpack: false, cargo: false, warehouse: false };
    }
    return Boolean(S.uiState.discardMode[zoneKey]);
  }

  function toggleZoneDiscardMode(zoneKey) {
    if (zoneKey !== 'backpack' && zoneKey !== 'cargo' && zoneKey !== 'warehouse') {
      return false;
    }
    if (!S.uiState) {
      return false;
    }
    if (!S.uiState.discardMode || typeof S.uiState.discardMode !== 'object') {
      S.uiState.discardMode = { backpack: false, cargo: false, warehouse: false };
    }
    var next = !Boolean(S.uiState.discardMode[zoneKey]);
    S.uiState.discardMode[zoneKey] = next;
    if (S.uiState.activeModalKind === 'location_warehouse' && typeof U.refreshWarehouseModal === 'function') {
      U.refreshWarehouseModal();
    } else if (S.uiState.activeModalKind === 'backpack_cargo' && typeof U.refreshInventoryViews === 'function') {
      U.refreshInventoryViews();
    } else {
      renderActiveTab();
    }
    return next;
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
  U.fuelIconHtml = fuelIconHtml;
  U.getExplorerSpritePath = getExplorerSpritePath;
  U.isZoneDiscardMode = isZoneDiscardMode;
  U.toggleZoneDiscardMode = toggleZoneDiscardMode;
  U.renderRichTextHtml = renderRichTextHtml;
  U.getLocationDescription = getLocationDescription;
  U.formatRecapValue = formatRecapValue;
  U.formatGlobalScoreActive = formatGlobalScoreActive;
  U.formatAliensRange = formatAliensRange;
  U.renderFeatureBadges = renderFeatureBadges;
  U.renderEquipSlotCard = renderEquipSlotCard;
  U.renderDropPreviewList = renderDropPreviewList;
  U.renderAlphabetListHtml = renderAlphabetListHtml;
  U.openRepairTargetModal = openRepairTargetModal;
  U.openSellConfirmModal = openSellConfirmModal;
  U.handleUseItemClick = handleUseItemClick;
  U.renderActiveTab = renderActiveTab;
  U.render = render;
})();
