// js/inventory.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  function getItemWeight(itemId) {
    var def = S.ITEMS[itemId];
    return def ? S.fromWeightTenths(S.toWeightTenths(def.weight)) : 0;
  }

  function isComponentItem(itemId) {
    return Boolean(itemId && S.ITEMS && S.ITEMS[itemId] && S.ITEMS[itemId].category === 'component');
  }

  function getItemsWeight(itemsMap) {
    var totalTenths = 0;
    var key, qty;
    if (!itemsMap || typeof itemsMap !== 'object') {
      return 0;
    }
    for (key in itemsMap) {
      if (Object.prototype.hasOwnProperty.call(itemsMap, key) && S.ITEMS[key]) {
        qty = Math.max(0, S.toInt(itemsMap[key], 0));
        totalTenths += S.toWeightTenths(getItemWeight(key)) * qty;
      }
    }
    return S.fromWeightTenths(totalTenths);
  }

  function getComponentsWeight(itemsMap) {
    var totalTenths = 0;
    var key, qty;
    if (!itemsMap || typeof itemsMap !== 'object') {
      return 0;
    }
    for (key in itemsMap) {
      if (Object.prototype.hasOwnProperty.call(itemsMap, key) && isComponentItem(key)) {
        qty = Math.max(0, S.toInt(itemsMap[key], 0));
        totalTenths += S.toWeightTenths(getItemWeight(key)) * qty;
      }
    }
    return S.fromWeightTenths(totalTenths);
  }

  function getRegularItemsWeight(itemsMap) {
    var totalTenths = 0;
    var key, qty;
    if (!itemsMap || typeof itemsMap !== 'object') {
      return 0;
    }
    for (key in itemsMap) {
      if (Object.prototype.hasOwnProperty.call(itemsMap, key) && S.ITEMS[key] && !isComponentItem(key)) {
        qty = Math.max(0, S.toInt(itemsMap[key], 0));
        totalTenths += S.toWeightTenths(getItemWeight(key)) * qty;
      }
    }
    return S.fromWeightTenths(totalTenths);
  }

  function getBackpackItemsWeight() {
    return S.fromWeightTenths(S.toWeightTenths(getItemsWeight(S.state.backpack.items)));
  }

  function getBackpackComponentsWeight() {
    return S.fromWeightTenths(S.toWeightTenths(getComponentsWeight(S.state.backpack.items)));
  }

  function getBackpackRegularItemsWeight() {
    return S.fromWeightTenths(S.toWeightTenths(getRegularItemsWeight(S.state.backpack.items)));
  }

  function getBackpackAmmoWeight() {
    return S.fromWeightTenths(Math.max(0, S.toInt(S.state.backpack.ammo, 0)) * S.toWeightTenths(S.AMMO_WEIGHT));
  }

  function getBackpackTotalWeight() {
    return S.fromWeightTenths(S.toWeightTenths(getBackpackItemsWeight()) + S.toWeightTenths(getBackpackAmmoWeight()));
  }

  function getBackpackFreeWeight() {
    return S.fromWeightTenths(Math.max(0, S.toWeightTenths(S.state.backpack.maxWeight) - S.toWeightTenths(getBackpackTotalWeight())));
  }

  function getCargoMaxWeight() {
    var level = Math.max(0, S.toInt(S.state.upgrades.cargoLevel, 0));
    return S.CARGO_DEFAULT_WEIGHT + level * S.CARGO_UPGRADE_STEP;
  }

  function getCargoItemsWeight() {
    return S.fromWeightTenths(S.toWeightTenths(getRegularItemsWeight(S.state.cargo.items)));
  }

  function getCargoComponentsWeight() {
    return S.fromWeightTenths(S.toWeightTenths(getComponentsWeight(S.state.cargo.items)));
  }

  function getCargoAmmoWeight() {
    return S.fromWeightTenths(Math.max(0, S.toInt(S.state.cargo.ammo, 0)) * S.toWeightTenths(S.AMMO_WEIGHT));
  }

  function getCargoFreeWeight() {
    return S.fromWeightTenths(Math.max(0, S.toWeightTenths(getCargoMaxWeight()) - S.toWeightTenths(getCargoItemsWeight())));
  }

  function getCargoUpgradeInfo() {
    var lvl = Math.max(0, S.toInt(S.state.upgrades.cargoLevel, 0));
    var costs = S.CARGO_UPGRADE_COSTS || [];
    var maxLevel = costs.length;
    var isMaxed = lvl >= maxLevel;
    var currentMax = getCargoMaxWeight();
    return {
      level: lvl,
      maxLevel: maxLevel,
      isMaxed: isMaxed,
      nextCost: isMaxed ? null : S.toInt(costs[lvl], 0),
      currentMaxWeight: currentMax,
      nextMaxWeight: isMaxed ? currentMax : currentMax + S.CARGO_UPGRADE_STEP
    };
  }

  function getCooldownRemaining(kind) {
    var readyAt = 0;
    if (kind === 'regen') {
      readyAt = S.toInt(S.state.cooldowns.regenReadyAt, 0);
    } else if (kind === 'supply') {
      readyAt = S.toInt(S.state.cooldowns.supplyReadyAt, 0);
    }
    var diffMs = readyAt - Date.now();
    if (diffMs <= 0) {
      return 0;
    }
    return Math.ceil(diffMs / 1000);
  }

  function getRenameTokenCount() {
    var cargoCount = Math.max(0, S.toInt(S.state.cargo.items.chip_identita, 0));
    var packCount = Math.max(0, S.toInt(S.state.backpack.items.chip_identita, 0));
    return cargoCount + packCount;
  }

  function hasRenameToken() {
    return getRenameTokenCount() > 0;
  }

  function renamePlayer(newName) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi cambiare nome durante una missione.' };
    }
    var clean;
    if (typeof S.validateNickname === 'function') {
      var nickCheck = S.validateNickname(newName);
      if (!nickCheck.ok) {
        return { ok: false, message: nickCheck.message };
      }
      clean = nickCheck.display;
    } else {
      clean = String(newName === undefined || newName === null ? '' : newName)
        .trim()
        .replace(/\s+/g, ' ');
      if (
        clean.length < 3 ||
        clean.length > 20 ||
        !/^[A-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF _-]+$/.test(clean)
      ) {
        return {
          ok: false,
          message: 'Nickname non valido: usa 3-20 caratteri (lettere, numeri, spazi, - o _).'
        };
      }
    }
    if (S.toInt(S.state.cargo.items.chip_identita, 0) > 0) {
      S.removeItemFromMap(S.state.cargo.items, 'chip_identita', 1);
    } else if (S.toInt(S.state.backpack.items.chip_identita, 0) > 0) {
      S.removeItemFromMap(S.state.backpack.items, 'chip_identita', 1);
    } else {
      return {
        ok: false,
        message: 'Nessun Chip Cambio Identità disponibile nella Stiva o nello Zaino.'
      };
    }
    if (typeof S.recordItemUsed === 'function') {
      S.recordItemUsed(1);
    }
    S.state.player.name = clean;
    S.notifyUI();
    return { ok: true, message: 'Identità aggiornata: ' + clean };
  }

  function useRegenChamber() {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi usare la Camera di Rigenerazione in missione.' };
    }
    var rem = getCooldownRemaining('regen');
    if (rem > 0) {
      return { ok: false, message: 'Camera di Rigenerazione in ricarica (' + S.formatDuration(rem) + ').' };
    }
    var lv = S.getLevelData(S.state.player.level);
    if (S.state.player.hp >= lv.maxHp && S.state.player.shield >= lv.maxShield) {
      return { ok: false, message: 'Vita e Scudo sono già al massimo.' };
    }
    S.state.player.hp = lv.maxHp;
    S.state.player.shield = lv.maxShield;
    S.state.cooldowns.regenReadyAt = Date.now() + S.COOLDOWN_TARGETS.regen * 1000;
    S.state.stats.regenUsed += 1;
    if (typeof S.addStatus === 'function') {
      S.addStatus('riposato', { silent: true });
    }
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('regen_chamber');
    }
    return { ok: true, message: 'Rigenerazione completata: Vita e Scudo ripristinati al 100%.' };
  }

  function pickSupplyBonusItem() {
    var pool = (S.SUPPLY_CAPSULE_CONFIG && S.SUPPLY_CAPSULE_CONFIG.bonusPool) || [];
    var totalWeight = 0;
    var i;
    for (i = 0; i < pool.length; i += 1) {
      totalWeight += S.toInt(pool[i].weight, 0);
    }
    if (totalWeight <= 0) {
      return 'snack_70g';
    }
    var roll = S.randomInt(1, totalWeight);
    var acc = 0;
    for (i = 0; i < pool.length; i += 1) {
      acc += S.toInt(pool[i].weight, 0);
      if (roll <= acc) {
        return pool[i].id;
      }
    }
    return pool[0].id;
  }

  function claimSupplyCapsule() {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi aprire la Capsula Rifornimenti durante una missione.' };
    }
    var rem = getCooldownRemaining('supply');
    if (rem > 0) {
      return { ok: false, message: 'Capsula Rifornimenti in ricarica (' + S.formatDuration(rem) + ').' };
    }
    var cfg = S.SUPPLY_CAPSULE_CONFIG;
    var ammo = S.randomInt(cfg.ammoMin, cfg.ammoMax);
    var itemId = pickSupplyBonusItem();
    var itemDef = S.ITEMS[itemId];
    var hasScrap = false;
    var itemAdded = false;
    var itemDest = null;

    // Ordine: prima l'oggetto consumabile (Zaino -> Stiva), poi le munizioni (Zaino -> Stiva)
    if (itemDef) {
      var itemTenths = S.toWeightTenths(itemDef.weight);
      if (S.toWeightTenths(getBackpackFreeWeight()) >= itemTenths) {
        S.addItemToMap(S.state.backpack.items, itemId, 1);
        itemAdded = true;
        itemDest = 'Zaino';
      } else if (S.toWeightTenths(getCargoFreeWeight()) >= itemTenths) {
        S.addItemToMap(S.state.cargo.items, itemId, 1);
        itemAdded = true;
        itemDest = 'Stiva';
      } else {
        hasScrap = true;
      }
    }

    var ammoTenths = S.toWeightTenths(S.AMMO_WEIGHT);
    var bpAmmoFit = ammoTenths > 0
      ? Math.min(ammo, Math.floor(S.toWeightTenths(getBackpackFreeWeight()) / ammoTenths))
      : ammo;
    if (bpAmmoFit > 0) {
      S.state.backpack.ammo += bpAmmoFit;
    }
    var cargoAmmoAdd = ammo - bpAmmoFit;
    if (cargoAmmoAdd > 0) {
      S.state.cargo.ammo += cargoAmmoAdd;
    }

    S.state.cooldowns.supplyReadyAt = Date.now() + S.COOLDOWN_TARGETS.supply * 1000;
    S.state.stats.suppliesClaimed += 1;
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('supply_capsule');
    }

    return {
      ok: true,
      ammo: ammo,
      bpAmmoAdded: bpAmmoFit,
      cargoAmmoAdded: cargoAmmoAdd,
      itemId: itemAdded ? itemId : null,
      itemName: itemDef ? itemDef.name : itemId,
      itemDestination: itemDest,
      hasScrap: hasScrap,
      message: hasScrap ? 'Rilevati scarti.' : ''
    };
  }

  function transferAmmo(direction, amount) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi spostare munizioni durante una missione.' };
    }
    var qty = 0;
    if (direction === 'toBackpack') {
      var cargoAvail = Math.max(0, S.toInt(S.state.cargo.ammo, 0));
      if (cargoAvail <= 0) {
        return { ok: false, message: 'Nessuna munizione disponibile in Stiva.' };
      }
      var ammoTenths = S.toWeightTenths(S.AMMO_WEIGHT);
      var maxByWeight = ammoTenths > 0
        ? Math.floor(S.toWeightTenths(getBackpackFreeWeight()) / ammoTenths)
        : cargoAvail;
      if (maxByWeight <= 0) {
        return { ok: false, message: 'Zaino pieno: nessun peso disponibile.' };
      }
      var wantedBp = (amount === 'max' || amount === 'all') ? Math.min(cargoAvail, maxByWeight) : S.toInt(amount, 0);
      qty = Math.min(wantedBp, cargoAvail, maxByWeight);
      if (qty <= 0) {
        return { ok: false, message: 'Quantità non valida.' };
      }
      S.state.cargo.ammo -= qty;
      S.state.backpack.ammo += qty;
      S.notifyUI();
      return { ok: true, qty: qty, message: 'Trasferite +' + S.formatNumber(qty) + ' munizioni nello Zaino.' };
    }

    if (direction === 'toCargo') {
      var bpAvail = Math.max(0, S.toInt(S.state.backpack.ammo, 0));
      if (bpAvail <= 0) {
        return { ok: false, message: 'Nessuna munizione nello Zaino.' };
      }
      var wantedCargo = (amount === 'max' || amount === 'all') ? bpAvail : S.toInt(amount, 0);
      qty = Math.min(wantedCargo, bpAvail);
      if (qty <= 0) {
        return { ok: false, message: 'Quantità non valida.' };
      }
      S.state.backpack.ammo -= qty;
      S.state.cargo.ammo += qty;
      S.notifyUI();
      return { ok: true, qty: qty, message: 'Depositate ' + S.formatNumber(qty) + ' munizioni nella Stiva.' };
    }

    return { ok: false, message: 'Direzione trasferimento non valida.' };
  }

  function canTransferAmmoDrag(direction) {
    if (S.state.mission.active) {
      return false;
    }
    if (direction === 'toCargo') {
      return S.toInt(S.state.backpack.ammo, 0) > 0;
    }
    if (direction === 'toBackpack') {
      if (S.toInt(S.state.cargo.ammo, 0) <= 0) {
        return false;
      }
      var ammoTenths = S.toWeightTenths(S.AMMO_WEIGHT);
      return ammoTenths === 0 || S.toWeightTenths(getBackpackFreeWeight()) >= ammoTenths;
    }
    return false;
  }

  function rebuildMapWithItemPosition(itemsMap, itemId, targetItemId, position) {
    var origKeys = Object.keys(itemsMap || {});
    var filtered = [];
    var i, k;
    for (i = 0; i < origKeys.length; i += 1) {
      k = origKeys[i];
      if (k !== itemId) {
        filtered.push(k);
      }
    }

    var newKeys = filtered.slice();
    if (targetItemId && targetItemId !== itemId && Object.prototype.hasOwnProperty.call(itemsMap, targetItemId)) {
      var targetIdx = newKeys.indexOf(targetItemId);
      if (targetIdx !== -1) {
        var insertIdx = position === 'after' ? targetIdx + 1 : targetIdx;
        newKeys.splice(insertIdx, 0, itemId);
      } else {
        newKeys.push(itemId);
      }
    } else {
      newKeys.push(itemId);
    }

    var changed = newKeys.length !== origKeys.length;
    if (!changed) {
      for (i = 0; i < newKeys.length; i += 1) {
        if (newKeys[i] !== origKeys[i]) {
          changed = true;
          break;
        }
      }
    }

    var reordered = {};
    for (i = 0; i < newKeys.length; i += 1) {
      k = newKeys[i];
      reordered[k] = itemsMap[k];
    }
    return { map: reordered, changed: changed };
  }

  function canTransferItemDrag(itemId, direction) {
    if (S.state.mission.active) {
      return false;
    }
    var def = S.ITEMS[itemId];
    if (!def || def.lockedInBackpack) {
      return false;
    }
    var isToBackpack = direction === 'toBackpack';
    if (!isToBackpack && direction !== 'toCargo') {
      return false;
    }
    var srcMap = isToBackpack ? S.state.cargo.items : S.state.backpack.items;
    if (S.toInt(srcMap && srcMap[itemId], 0) <= 0) {
      return false;
    }
    if (!isToBackpack && isComponentItem(itemId)) {
      return true;
    }
    var freeTenths = S.toWeightTenths(isToBackpack ? getBackpackFreeWeight() : getCargoFreeWeight());
    var defTenths = S.toWeightTenths(def.weight);
    return defTenths === 0 || freeTenths >= defTenths;
  }

  function reorderInventoryItem(sourceKey, itemId, targetItemId, position) {
    if (typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(sourceKey)) {
      return { ok: false, changed: false, locked: true };
    }
    if (S.state.mission.active && sourceKey !== 'backpack') {
      return { ok: false, message: 'Durante una missione puoi riordinare solo gli oggetti nello Zaino.' };
    }
    if (sourceKey !== 'backpack' && sourceKey !== 'cargo') {
      return { ok: false, message: 'Sezione inventario non valida.' };
    }
    var container = sourceKey === 'backpack' ? S.state.backpack : S.state.cargo;
    var map = container && container.items;
    if (!map || S.toInt(map[itemId], 0) <= 0) {
      return { ok: false, message: 'Oggetto non trovato nella sezione.' };
    }
    if (targetItemId && targetItemId === itemId) {
      return { ok: true, changed: false };
    }
    var res = rebuildMapWithItemPosition(map, itemId, targetItemId || null, position === 'before' ? 'before' : 'after');
    if (!res.changed) {
      return { ok: true, changed: false };
    }
    container.items = res.map;
    S.notifyUI();
    return { ok: true, changed: true };
  }

  function transferItem(itemId, direction, qty, insertOptions) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi spostare oggetti tra Zaino e Stiva durante una missione.' };
    }
    var def = S.ITEMS[itemId];
    if (!def) {
      return { ok: false, message: 'Oggetto sconosciuto.' };
    }
    if (def.lockedInBackpack) {
      return { ok: false, message: def.name + ' è un oggetto di scena e deve restare nello Zaino.' };
    }
    var isToBackpack = direction === 'toBackpack';
    if (!isToBackpack && direction !== 'toCargo') {
      return { ok: false, message: 'Direzione trasferimento non valida.' };
    }

    var srcMap = isToBackpack ? S.state.cargo.items : S.state.backpack.items;
    var dstMap = isToBackpack ? S.state.backpack.items : S.state.cargo.items;
    var avail = Math.max(0, S.toInt(srcMap[itemId], 0));
    if (avail <= 0) {
      return { ok: false, message: 'Oggetto non disponibile nella sorgente.' };
    }

    var wanted = qty === 'all' ? avail : Math.max(1, S.toInt(qty, 1));
    var maxFit;
    if (!isToBackpack && isComponentItem(itemId)) {
      maxFit = avail;
    } else {
      var freeTenths = S.toWeightTenths(isToBackpack ? getBackpackFreeWeight() : getCargoFreeWeight());
      var defTenths = S.toWeightTenths(def.weight);
      maxFit = defTenths === 0 ? avail : Math.floor(freeTenths / defTenths);
    }
    var actual = Math.min(avail, wanted, maxFit);

    if (actual <= 0) {
      return {
        ok: false,
        message: (isToBackpack ? 'Zaino' : 'Stiva') + ' troppo piena per spostare ' + def.name + ' (' + S.formatWeight(def.weight) + ' pt.).'
      };
    }

    S.removeItemFromMap(srcMap, itemId, actual);
    S.addItemToMap(dstMap, itemId, actual);
    var dstZoneKey = isToBackpack ? 'backpack' : 'cargo';
    var dstLocked = typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(dstZoneKey);
    if (!dstLocked && insertOptions && insertOptions.targetItemId && insertOptions.targetItemId !== itemId) {
      var dstContainer = isToBackpack ? S.state.backpack : S.state.cargo;
      var reordered = rebuildMapWithItemPosition(
        dstMap,
        itemId,
        insertOptions.targetItemId,
        insertOptions.position === 'before' ? 'before' : 'after'
      );
      dstContainer.items = reordered.map;
    }
    S.notifyUI();
    return {
      ok: true,
      qty: actual,
      message: 'Spostato ' + actual + '× ' + def.name + ' in ' + (isToBackpack ? 'Zaino' : 'Stiva') + '.'
    };
  }

  function getRepairTargetsForItem(itemId, extraDdBonus) {
    var def = S.ITEMS[itemId];
    if (!def || !def.effect || (def.effect.type !== 'repair' && def.effect.type !== 'repair_full')) {
      return [];
    }
    var targetSlot = def.effect.targetSlot;
    var bonusDd = Math.max(0, S.toInt(extraDdBonus, 0));
    var targets = [];

    function maybePush(inst, location) {
      if (!inst) {
        return;
      }
      var model = S.EQUIP_MODELS[inst.modelId];
      if (!model) {
        return;
      }
      if (targetSlot !== 'any' && model.slot !== targetSlot) {
        return;
      }
      if (inst.dd >= model.maxDd) {
        return;
      }
      var missing = model.maxDd - inst.dd;
      var amount = missing;
      if (def.effect.type === 'repair') {
        var slotVal = model.slot === 'boots'
          ? def.effect.bootsValue
          : (model.slot === 'rifle' && def.effect.rifleValue !== undefined ? def.effect.rifleValue : def.effect.value);
        var rawAmt = slotVal + bonusDd;
        amount = Math.min(missing, S.toInt(rawAmt, 0));
      }
      targets.push({
        uid: inst.uid,
        modelId: inst.modelId,
        name: model.name,
        slot: model.slot,
        location: location,
        dd: inst.dd,
        maxDd: model.maxDd,
        repairAmount: amount
      });
    }

    var slotKeys = Object.keys(S.EQUIP_SLOTS);
    var i;
    for (i = 0; i < slotKeys.length; i += 1) {
      maybePush(S.state.equipment.equipped[slotKeys[i]], 'equipped');
    }

    if (!S.state.mission.active) {
      for (i = 0; i < S.state.equipment.storage.length; i += 1) {
        maybePush(S.state.equipment.storage[i], 'storage');
      }
    }

    return targets;
  }

  function findEquipInstanceByUid(uid, allowStorage) {
    var slotKeys = Object.keys(S.EQUIP_SLOTS);
    var i, inst;
    for (i = 0; i < slotKeys.length; i += 1) {
      inst = S.state.equipment.equipped[slotKeys[i]];
      if (inst && inst.uid === uid) {
        return { inst: inst, location: 'equipped' };
      }
    }
    if (allowStorage) {
      for (i = 0; i < S.state.equipment.storage.length; i += 1) {
        inst = S.state.equipment.storage[i];
        if (inst && inst.uid === uid) {
          return { inst: inst, location: 'storage' };
        }
      }
    }
    return null;
  }

  function getOccupiedStatusSlotIndices() {
    var indices = [];
    if (typeof S.getStatusSlots !== 'function') {
      return indices;
    }
    var slots = S.getStatusSlots();
    var i;
    for (i = 0; i < slots.length; i += 1) {
      if (slots[i]) {
        indices.push(i);
      }
    }
    return indices;
  }

  // Esecutore unificato effetti oggetto (usato sia da Zaino/Stiva che dal Resoconto Missione)
  function executeItemEffect(def, ctx) {
    var eff = (def && def.effect) || {};
    var lv = S.getLevelData(S.state.player.level);
    var consumeOne = ctx && typeof ctx.consumeOne === 'function' ? ctx.consumeOne : function () {};
    var inMission = Boolean(ctx && ctx.inMission);
    var msg = '';

    if (eff.type === 'heal_flat') {
      if (S.state.player.hp >= lv.maxHp) {
        return { ok: false, message: 'La Vita è già al massimo.' };
      }
      var effFlatHeal = typeof S.computeModifiedHeal === 'function'
        ? S.computeModifiedHeal(S.toInt(eff.value, 0))
        : S.toInt(eff.value, 0);
      var prevHp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effFlatHeal);
      consumeOne();
      msg = def.name + ': +' + (S.state.player.hp - prevHp) + ' Vita.';
    } else if (eff.type === 'heal_pct') {
      var occForMed = eff.cleanseAllStatuses ? getOccupiedStatusSlotIndices() : [];
      var shieldBonusVal = Math.max(0, S.toInt(eff.shield, 0));
      var canHealMed = S.state.player.hp < lv.maxHp;
      var canShieldMed = Boolean(shieldBonusVal > 0 && S.state.player.shield < lv.maxShield);
      var canCleanseMed = Boolean(eff.cleanseAllStatuses && occForMed.length > 0);
      if (!canHealMed && !canShieldMed && !canCleanseMed) {
        var blockedMedMsg = 'La Vita è già al massimo.';
        if (shieldBonusVal > 0 && eff.cleanseAllStatuses) {
          blockedMedMsg = 'Vita e Scudo già al massimo e non hai Status attivi.';
        } else if (shieldBonusVal > 0) {
          blockedMedMsg = 'Vita e Scudo sono già al massimo.';
        } else if (eff.cleanseAllStatuses) {
          blockedMedMsg = 'La Vita è già al massimo e non hai Status attivi.';
        }
        return {
          ok: false,
          message: blockedMedMsg
        };
      }
      var medHealed = 0;
      if (canHealMed) {
        var rawPctHeal = Math.max(1, Math.round((lv.maxHp * S.toInt(eff.value, 0)) / 100));
        var pctHeal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawPctHeal) : rawPctHeal;
        var beforeHp = S.state.player.hp;
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + pctHeal);
        medHealed = S.state.player.hp - beforeHp;
      }
      var medShielded = 0;
      if (canShieldMed) {
        var effMedShield = typeof S.computeModifiedShield === 'function' ? S.computeModifiedShield(shieldBonusVal) : shieldBonusVal;
        var beforeMedShield = S.state.player.shield;
        S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effMedShield);
        medShielded = S.state.player.shield - beforeMedShield;
      }
      consumeOne();
      var medCleansedCount = 0;
      if (canCleanseMed && typeof S.cleanseAllStatuses === 'function') {
        medCleansedCount = occForMed.length;
        S.cleanseAllStatuses({ reason: 'item_cleanse', silent: true });
      }
      var medParts = [];
      if (medHealed > 0) { medParts.push('+' + medHealed + ' Vita'); }
      if (medShielded > 0) { medParts.push('+' + medShielded + ' Scudo'); }
      if (medCleansedCount > 0) { medParts.push('rimossi ' + medCleansedCount + ' Status'); }
      msg = def.name + ': ' + (medParts.length > 0 ? medParts.join(', ') + '.' : 'nessun effetto.');
    } else if (eff.type === 'cleanse_random') {
      var occSlotsRand = getOccupiedStatusSlotIndices();
      if (occSlotsRand.length === 0) {
        return { ok: false, message: 'Nessuno Status attivo da purificare.' };
      }
      consumeOne();
      var cleansedRandNames = [];
      var cleanseRandCount = Math.max(1, S.toInt(eff.count, 1));
      var poolRandSlots = occSlotsRand.slice();
      var cri, rPick, rIdx, rAllSlots, rEntry, rDef;
      for (cri = 0; cri < cleanseRandCount && poolRandSlots.length > 0; cri += 1) {
        rPick = S.randomInt(0, poolRandSlots.length - 1);
        rIdx = poolRandSlots.splice(rPick, 1)[0];
        if (typeof S.cleanseStatusSlot === 'function') {
          rAllSlots = S.getStatusSlots();
          rEntry = rAllSlots[rIdx];
          rDef = (rEntry && typeof S.getStatusDef === 'function') ? S.getStatusDef(rEntry.id) : null;
          cleansedRandNames.push(rDef ? rDef.name : (rEntry ? rEntry.id : 'Status'));
          S.cleanseStatusSlot(rIdx, { reason: 'item_cleanse', silent: true });
        }
      }
      msg = def.name + ': purificato ' + (cleansedRandNames.length > 0 ? cleansedRandNames.join(', ') : 'Status') + '.';
    } else if (eff.type === 'cleanse_random_and_heal') {
      var occSlots = getOccupiedStatusSlotIndices();
      var canHealBomb = S.state.player.hp < lv.maxHp;
      if (occSlots.length === 0 && !canHealBomb) {
        return { ok: false, message: 'Nessuno Status attivo da purificare e Vita già al massimo.' };
      }
      consumeOne();
      var cleansedNames = [];
      var cleanseTargetCount = Math.max(1, S.toInt(eff.count, 1));
      var poolSlots = occSlots.slice();
      var ci, poolPick, pickIdx, allSlots, pickedEntry, pickedDef;
      for (ci = 0; ci < cleanseTargetCount && poolSlots.length > 0; ci += 1) {
        poolPick = S.randomInt(0, poolSlots.length - 1);
        pickIdx = poolSlots.splice(poolPick, 1)[0];
        if (typeof S.cleanseStatusSlot === 'function') {
          allSlots = S.getStatusSlots();
          pickedEntry = allSlots[pickIdx];
          pickedDef = (pickedEntry && typeof S.getStatusDef === 'function') ? S.getStatusDef(pickedEntry.id) : null;
          cleansedNames.push(pickedDef ? pickedDef.name : (pickedEntry ? pickedEntry.id : 'Status'));
          S.cleanseStatusSlot(pickIdx, { reason: 'item_cleanse', silent: true });
        }
      }
      var bombHealed = 0;
      if (S.state.player.hp < lv.maxHp) {
        var rawBombHeal = Math.max(1, S.toInt(eff.value, 1));
        var bombHealVal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawBombHeal) : rawBombHeal;
        var prevBombHp = S.state.player.hp;
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + bombHealVal);
        bombHealed = S.state.player.hp - prevBombHp;
      }
      var bombParts = [];
      if (cleansedNames.length > 0) { bombParts.push('purificato ' + cleansedNames.join(', ')); }
      if (bombHealed > 0) { bombParts.push('+' + bombHealed + ' Vita'); }
      msg = def.name + ': ' + (bombParts.length > 0 ? bombParts.join(', ') + '.' : 'utilizzata.');
    } else if (eff.type === 'shield_flat') {
      if (S.state.player.shield >= lv.maxShield) {
        return { ok: false, message: 'Lo Scudo è già al massimo.' };
      }
      var effFlatShield = typeof S.computeModifiedShield === 'function'
        ? S.computeModifiedShield(S.toInt(eff.value, 0))
        : S.toInt(eff.value, 0);
      var beforeShield = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effFlatShield);
      consumeOne();
      msg = def.name + ': +' + (S.state.player.shield - beforeShield) + ' Scudo.';
    } else if (eff.type === 'heal_range') {
      if (S.state.player.hp >= lv.maxHp) {
        return { ok: false, message: 'La Vita è già al massimo.' };
      }
      var minHeal = Math.max(1, S.toInt(eff.min, 1));
      var maxHeal = Math.max(minHeal, S.toInt(eff.max, minHeal));
      var rawRollHeal = S.randomInt(minHeal, maxHeal);
      var rollHeal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawRollHeal) : rawRollHeal;
      var prevRangeHp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + rollHeal);
      consumeOne();
      msg = def.name + ': +' + (S.state.player.hp - prevRangeHp) + ' Vita.';
    } else if (eff.type === 'shield_range') {
      if (S.state.player.shield >= lv.maxShield) {
        return { ok: false, message: 'Lo Scudo è già al massimo.' };
      }
      var minShield = Math.max(1, S.toInt(eff.min, 1));
      var maxShield = Math.max(minShield, S.toInt(eff.max, minShield));
      var rawRollShield = S.randomInt(minShield, maxShield);
      var rollShield = typeof S.computeModifiedShield === 'function' ? S.computeModifiedShield(rawRollShield) : rawRollShield;
      var prevRangeShield = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + rollShield);
      consumeOne();
      msg = def.name + ': +' + (S.state.player.shield - prevRangeShield) + ' Scudo.';
    } else if (eff.type === 'add_ammo' || eff.type === 'add_ammo_range') {
      if (ctx && typeof ctx.applyAmmo === 'function') {
        var ammoRes = ctx.applyAmmo(eff, def, consumeOne);
        if (!ammoRes || !ammoRes.ok) {
          return ammoRes || { ok: false, message: 'Impossibile aprire il caricatore.' };
        }
        msg = ammoRes.message;
      } else {
        return { ok: false, message: 'Operazione munizioni non supportata in questo contesto.' };
      }
    } else if (eff.type === 'cleanse_all') {
      if (getOccupiedStatusSlotIndices().length <= 0) {
        return { ok: false, message: 'Nessuno status attivo da purificare.' };
      }
      if (typeof S.cleanseAllStatuses === 'function') {
        S.cleanseAllStatuses({ reason: 'item_cleanse_all', silent: true });
      }
      consumeOne();
      msg = def.name + ': purificati tutti gli status attuali.';
    } else if (eff.type === 'add_passepartout') {
      var ppGain = Math.max(1, S.toInt(eff.value, 100));
      S.state.player.passepartout = Math.max(0, S.toInt(S.state.player.passepartout, 0)) + ppGain;
      consumeOne();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('use_passepartout');
      }
      msg = def.name + ': +' + S.formatNumber(ppGain) + ' punti Passepartout 🫆.';
    } else if (eff.type === 'heal_pct_range_and_shield') {
      var minPct = Math.max(1, S.toInt(eff.minPct, 10));
      var maxPct = Math.max(minPct, S.toInt(eff.maxPct, 15));
      var rolledPct = S.randomInt(minPct, maxPct);
      var rawPctHp = Math.max(1, Math.round((lv.maxHp * rolledPct) / 100));
      var effPctHp = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawPctHp) : rawPctHp;
      var prevHpClapp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effPctHp);
      var rawShClapp = Math.max(0, S.toInt(eff.shield, 1));
      var effShClapp = typeof S.computeModifiedShield === 'function' ? S.computeModifiedShield(rawShClapp) : rawShClapp;
      var prevShClapp = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effShClapp);
      if (eff.applyStatusId && typeof S.addStatus === 'function') {
        S.addStatus(eff.applyStatusId, { silent: true });
      }
      consumeOne();
      msg = def.name + ': +' + (S.state.player.hp - prevHpClapp) + ' Vita, +' + (S.state.player.shield - prevShClapp) + ' Scudo (Effervescenza attiva).';
    } else if (eff.type === 'apply_status') {
      var targetStatusId = eff.statusId;
      var stDef = typeof S.getStatusDef === 'function' ? S.getStatusDef(targetStatusId) : null;
      var statusMeta = {};
      if (stDef && stDef.captureMeta === 'weather_zone') {
        var curPid = (inMission && S.state.mission.planetId) || S.state.player.planetId || 'earth';
        var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(curPid) : null;
        var curWeather = inMission ? S.state.mission.weather : null;
        statusMeta = {
          planetId: curPid,
          planetName: curPlanet ? curPlanet.name : 'Terra',
          difficulty: inMission ? S.toInt(S.state.mission.selectedDifficulty, 0) : 0,
          weatherId: curWeather && curWeather.id ? curWeather.id : null,
          weatherName: curWeather && curWeather.name ? curWeather.name : 'Nessuna condizione meteorologica attiva',
          weatherSummary: curWeather && curWeather.summary ? curWeather.summary : 'Rilevamento ambientale completato.'
        };
      }
      var stApplyRes = typeof S.addStatus === 'function'
        ? S.addStatus(targetStatusId, { meta: statusMeta, silent: true })
        : { ok: false, message: 'Modulo Status non disponibile.' };
      if (!stApplyRes.ok) {
        return { ok: false, message: stApplyRes.message || 'Impossibile attivare lo status.' };
      }
      consumeOne();
      var durSuffix = (ctx && ctx.applyStatusDurationInMsg === false)
        ? ''
        : (' (' + (stDef ? stDef.duration : 0) + ' turni)');
      msg = def.name + ': attivato status ' + (stDef ? stDef.name : targetStatusId) + durSuffix + '.';
    } else if (eff.type === 'rename_token') {
      return { ok: false, message: (ctx && ctx.renameMessage) || 'Usa il Chip Cambio Identità nella scheda Opzioni.' };
    } else if (eff.type === 'repair' || eff.type === 'repair_full') {
      var targets = getRepairTargetsForItem(def.id, 0);
      if (targets.length === 0) {
        return { ok: false, message: 'Nessun equipaggiamento compatibile danneggiato da riparare.' };
      }
      var chosen = null;
      var i;
      if (ctx && ctx.targetEquipUid) {
        for (i = 0; i < targets.length; i += 1) {
          if (targets[i].uid === ctx.targetEquipUid) {
            chosen = targets[i];
            break;
          }
        }
        if (!chosen) {
          return { ok: false, message: 'Equipaggiamento selezionato non valido per questo riparatore.' };
        }
      } else if (targets.length === 1) {
        chosen = targets[0];
      } else {
        var pickResp = {
          ok: false,
          needsTarget: true,
          itemId: def.id,
          targets: targets,
          message: 'Scegli quale equipaggiamento riparare.'
        };
        if (ctx && ctx.needsTargetExtra && typeof ctx.needsTargetExtra === 'object') {
          var ek;
          for (ek in ctx.needsTargetExtra) {
            if (Object.prototype.hasOwnProperty.call(ctx.needsTargetExtra, ek)) {
              pickResp[ek] = ctx.needsTargetExtra[ek];
            }
          }
        }
        return pickResp;
      }

      var found = findEquipInstanceByUid(chosen.uid, Boolean(ctx && ctx.includeStorageRepair));
      if (!found) {
        return { ok: false, message: 'Equipaggiamento non trovato.' };
      }
      var eqModel = S.EQUIP_MODELS[found.inst.modelId];
      var beforeDd = found.inst.dd;
      var repAmount = chosen.repairAmount;
      found.inst.dd = Math.min(eqModel.maxDd, found.inst.dd + repAmount);
      var gainedDd = Math.max(0, found.inst.dd - beforeDd);
      if (gainedDd > 0 && typeof S.recordDurabilityRestored === 'function') {
        S.recordDurabilityRestored(gainedDd);
      }
      consumeOne();
      msg = eqModel.name + ' (' + found.inst.uid + '): +' + gainedDd + ' Dd (' + found.inst.dd + '/' + eqModel.maxDd + ').';
    } else {
      return { ok: false, message: 'Questo oggetto non può essere usato direttamente.' };
    }

    return { ok: true, message: msg };
  }

  function useItem(source, itemId, targetEquipUid) {
    if (source !== 'backpack' && source !== 'cargo') {
      return { ok: false, message: 'Origine oggetto non valida.' };
    }
    var inMission = Boolean(S.state.mission && S.state.mission.active);
    if (source === 'cargo' && inMission) {
      return { ok: false, message: 'Durante una missione puoi usare solo oggetti nello Zaino.' };
    }
    var def = S.ITEMS[itemId];
    if (!def) {
      return { ok: false, message: 'Oggetto non valido.' };
    }
    if (def.lockedInBackpack || (def.effect && def.effect.type === 'story_item')) {
      return { ok: false, message: def.name + ' non può essere utilizzato direttamente.' };
    }
    var srcMap = source === 'backpack' ? S.state.backpack.items : S.state.cargo.items;
    if (S.toInt(srcMap[itemId], 0) <= 0) {
      return { ok: false, message: 'Non possiedi ' + def.name + ' in questa sezione.' };
    }
    if (def.effervescent && typeof S.canConsumeEffervescent === 'function' && !S.canConsumeEffervescent()) {
      return { ok: false, message: 'Non puoi assumere altre sostanze effervescenti finché Effervescenza è attivo.' };
    }
    if (inMission && typeof S.getMissionItemBlockReason === 'function') {
      var blk = S.getMissionItemBlockReason(itemId);
      if (blk && blk.blocked) {
        return { ok: false, silentBlocked: true, message: '' };
      }
    }

    function consumeOneUsed() {
      S.removeItemFromMap(srcMap, itemId, 1);
      if (typeof S.recordItemUsed === 'function') {
        S.recordItemUsed(1);
      }
    }

    var res = executeItemEffect(def, {
      consumeOne: consumeOneUsed,
      inMission: inMission,
      targetEquipUid: targetEquipUid,
      includeStorageRepair: !inMission,
      needsTargetExtra: { source: source },
      renameMessage: 'Usa il Chip Cambio Identità nella scheda Opzioni.',
      applyStatusDurationInMsg: true,
      applyAmmo: function (eff, itemDef, consumeFn) {
        var ammoAdd = eff.type === 'add_ammo'
          ? Math.max(0, S.toInt(eff.value, 0))
          : S.randomInt(Math.max(0, S.toInt(eff.min, 15)), Math.max(Math.max(0, S.toInt(eff.min, 15)), S.toInt(eff.max, 25)));
        var checkAmmo = eff.type === 'add_ammo' ? ammoAdd : Math.max(Math.max(0, S.toInt(eff.min, 15)), S.toInt(eff.max, 25));
        if (source === 'backpack') {
          var worstTenths = S.toWeightTenths(getBackpackTotalWeight()) - S.toWeightTenths(itemDef.weight) + checkAmmo * S.toWeightTenths(S.AMMO_WEIGHT);
          if (worstTenths > S.toWeightTenths(S.state.backpack.maxWeight)) {
            return { ok: false, message: 'Peso dello Zaino insufficiente per aprire il caricatore.' };
          }
          consumeFn();
          S.state.backpack.ammo += ammoAdd;
          return { ok: true, message: 'Caricato +' + ammoAdd + ' Munizioni nello Zaino.' };
        }
        consumeFn();
        S.state.cargo.ammo += ammoAdd;
        return { ok: true, message: 'Aggiunte +' + ammoAdd + ' Munizioni nella Stiva.' };
      }
    });

    if (!res || !res.ok) {
      return res;
    }

    var msg = res.message;
    // Status Passivi con danno puro post-utilizzo oggetto (es. Agganciato)
    if (inMission && S.state.player.hp > 0 && typeof S.getActiveItemUsePureDamage === 'function') {
      var itemUseDmgInfo = S.getActiveItemUsePureDamage();
      if (itemUseDmgInfo && itemUseDmgInfo.totalDamage > 0) {
        if (typeof S.applyPureDamageToPlayer === 'function') {
          S.applyPureDamageToPlayer(itemUseDmgInfo.totalDamage);
        } else {
          S.state.player.hp = Math.max(0, S.state.player.hp - itemUseDmgInfo.totalDamage);
        }
        var dmgLabel = itemUseDmgInfo.names && itemUseDmgInfo.names.length > 0 ? itemUseDmgInfo.names.join(', ') : 'Status';
        msg += ' ' + dmgLabel + ': subiti ' + S.formatNumber(itemUseDmgInfo.totalDamage) + ' danni puri!';
        if (S.state.player.hp <= 0 && typeof S.triggerActiveMissionDefeat === 'function') {
          var defRes = S.triggerActiveMissionDefeat();
          return {
            ok: true,
            message: msg,
            defeated: true,
            defeatSummary: defRes && defRes.summary ? defRes.summary : null
          };
        }
      }
    }

    S.notifyUI();
    return { ok: true, message: msg };
  }

  function equipFromStorage(uid) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi cambiare equipaggiamento durante una missione.' };
    }
    var list = S.state.equipment.storage;
    var idx = -1;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].uid === uid) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return { ok: false, message: 'Equipaggiamento non trovato in deposito.' };
    }
    var incoming = list[idx];
    var model = S.EQUIP_MODELS[incoming.modelId];
    if (!model) {
      return { ok: false, message: 'Modello equipaggiamento non valido.' };
    }
    list.splice(idx, 1);
    var previous = S.state.equipment.equipped[model.slot];
    if (previous) {
      list.push(previous);
    }
    S.state.equipment.equipped[model.slot] = incoming;
    S.notifyUI();
    return { ok: true, message: 'Equipaggiato ' + model.name + ' (' + incoming.uid + ').' };
  }

  function unequipSlot(slotKey) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi rimuovere equipaggiamenti durante una missione.' };
    }
    if (!S.EQUIP_SLOTS[slotKey]) {
      return { ok: false, message: 'Slot non valido.' };
    }
    var current = S.state.equipment.equipped[slotKey];
    if (!current) {
      return { ok: false, message: 'Lo slot è già vuoto.' };
    }
    var model = S.EQUIP_MODELS[current.modelId];
    S.state.equipment.equipped[slotKey] = null;
    S.state.equipment.storage.push(current);
    S.notifyUI();
    return { ok: true, message: (model ? model.name : current.uid) + ' spostato nel Deposito Nave.' };
  }

  function sellStorageEquip(uid) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi vendere equipaggiamenti durante una missione.' };
    }
    var list = S.state.equipment.storage;
    var idx = -1;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].uid === uid) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return { ok: false, message: 'Equipaggiamento non trovato in deposito.' };
    }
    var target = list[idx];
    var model = S.EQUIP_MODELS[target.modelId];
    var price = model ? S.toInt(model.sellPrice, 0) : 0;
    list.splice(idx, 1);
    S.state.player.credits += price;
    S.state.stats.creditsEarned += price;
    S.notifyUI();
    return {
      ok: true,
      credits: price,
      message: 'Venduto ' + (model ? model.name : target.uid) + ' per +' + S.formatNumber(price) + ' Crediti.'
    };
  }

  function upgradeCargo() {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi potenziare la Nave durante una missione.' };
    }
    var info = getCargoUpgradeInfo();
    if (info.isMaxed) {
      return { ok: false, message: 'Capienza della Stiva già al livello massimo.' };
    }
    if (S.state.player.credits < info.nextCost) {
      return {
        ok: false,
        message: 'Crediti insufficienti: servono ' + S.formatNumber(info.nextCost) + ' Crediti.'
      };
    }
    S.state.player.credits -= info.nextCost;
    S.state.stats.creditsSpent = Math.max(0, S.toInt(S.state.stats.creditsSpent, 0)) + info.nextCost;
    S.state.upgrades.cargoLevel += 1;
    S.state.cargo.maxWeight = getCargoMaxWeight();
    S.notifyUI();
    return {
      ok: true,
      message: 'Stiva potenziata al Livello ' + S.state.upgrades.cargoLevel + ' (' + S.formatNumber(S.state.cargo.maxWeight) + ' pt.).'
    };
  }

  function getPassiveHealInfo(nowMs) {
    var cfg = S.PASSIVE_HEAL_CONFIG || { intervalSec: 30, hpPerTick: 1 };
    var intervalSec = Math.max(1, S.toInt(cfg.intervalSec, 30));
    var hpPerTick = Math.max(1, S.toInt(cfg.hpPerTick, 1));
    var lv = S.getLevelData(S.state.player.level);
    var inMission = Boolean(S.state.mission && S.state.mission.active);

    if (inMission) {
      return {
        active: false,
        reason: 'mission',
        remainingSec: 0,
        intervalSec: intervalSec,
        hpPerTick: hpPerTick
      };
    }
    if (S.state.player.hp >= lv.maxHp) {
      return {
        active: false,
        reason: 'full',
        remainingSec: 0,
        intervalSec: intervalSec,
        hpPerTick: hpPerTick
      };
    }
    var now = nowMs || Date.now();
    var nextAt = S.toInt(S.state.passiveHealNextAt, 0);
    var remainingSec = nextAt > 0
      ? Math.max(0, Math.ceil((nextAt - now) / 1000))
      : intervalSec;

    return {
      active: true,
      reason: 'healing',
      remainingSec: remainingSec,
      intervalSec: intervalSec,
      hpPerTick: hpPerTick
    };
  }

  function tickPassiveHeal() {
    var cfg = S.PASSIVE_HEAL_CONFIG || { intervalSec: 30, hpPerTick: 1 };
    var intervalSec = Math.max(1, S.toInt(cfg.intervalSec, 30));
    var intervalMs = intervalSec * 1000;
    var hpPerTick = Math.max(1, S.toInt(cfg.hpPerTick, 1));
    var lv = S.getLevelData(S.state.player.level);

    if ((S.state.mission && S.state.mission.active) || S.state.player.hp >= lv.maxHp) {
      S.state.passiveHealNextAt = 0;
      return { healed: 0, changed: false };
    }

    var now = Date.now();
    var nextAt = S.toInt(S.state.passiveHealNextAt, 0);
    if (nextAt <= 0) {
      S.state.passiveHealNextAt = now + intervalMs;
      return { healed: 0, changed: false };
    }
    if (now < nextAt) {
      return { healed: 0, changed: false };
    }

    var ticks = 1 + Math.floor((now - nextAt) / intervalMs);
    var missing = Math.max(0, lv.maxHp - S.state.player.hp);
    var healed = Math.min(missing, ticks * hpPerTick);
    S.state.player.hp += healed;

    if (S.state.player.hp >= lv.maxHp) {
      S.state.passiveHealNextAt = 0;
    } else {
      var updatedNext = nextAt + ticks * intervalMs;
      S.state.passiveHealNextAt = updatedNext > now ? updatedNext : now + intervalMs;
    }

    return { healed: healed, changed: healed > 0 };
  }

  function discardItem(zoneKey, itemId, qty, planetId) {
    var def = S.ITEMS ? S.ITEMS[itemId] : null;
    if (!def) {
      return { ok: false, message: 'Oggetto non valido.' };
    }
    if (def.lockedInBackpack) {
      return { ok: false, message: def.name + ' è un oggetto di scena e non può essere scartato.' };
    }
    if (S.state.mission && S.state.mission.active && zoneKey !== 'backpack') {
      return { ok: false, message: 'In missione puoi scartare solo oggetti dallo Zaino.' };
    }
    var map = null;
    if (zoneKey === 'backpack') {
      map = S.state.backpack && S.state.backpack.items;
    } else if (zoneKey === 'cargo') {
      map = S.state.cargo && S.state.cargo.items;
    } else if (zoneKey === 'warehouse' && typeof S.ensureWarehouse === 'function') {
      var wh = S.ensureWarehouse(planetId || (S.state.player && S.state.player.planetId) || 'earth');
      map = wh && wh.items;
    }
    if (!map) {
      return { ok: false, message: 'Sezione non valida.' };
    }
    var takeQty = Math.max(1, S.toInt(qty, 1));
    var taken = S.removeItemFromMap(map, itemId, takeQty);
    if (taken <= 0) {
      return { ok: false, message: 'Oggetto non presente.' };
    }
    if (typeof S.recordItemDiscarded === 'function') {
      S.recordItemDiscarded(taken);
    }
    S.notifyUI();
    return { ok: true, qty: taken, itemName: def.name };
  }

  S.getItemWeight = getItemWeight;
  S.isComponentItem = isComponentItem;
  S.getItemsWeight = getItemsWeight;
  S.getComponentsWeight = getComponentsWeight;
  S.getRegularItemsWeight = getRegularItemsWeight;
  S.getBackpackItemsWeight = getBackpackItemsWeight;
  S.getBackpackComponentsWeight = getBackpackComponentsWeight;
  S.getBackpackRegularItemsWeight = getBackpackRegularItemsWeight;
  S.getBackpackAmmoWeight = getBackpackAmmoWeight;
  S.getBackpackTotalWeight = getBackpackTotalWeight;
  S.getBackpackFreeWeight = getBackpackFreeWeight;
  S.getCargoMaxWeight = getCargoMaxWeight;
  S.getCargoItemsWeight = getCargoItemsWeight;
  S.getCargoComponentsWeight = getCargoComponentsWeight;
  S.getCargoAmmoWeight = getCargoAmmoWeight;
  S.getCargoFreeWeight = getCargoFreeWeight;
  S.getCargoUpgradeInfo = getCargoUpgradeInfo;
  S.getCooldownRemaining = getCooldownRemaining;
  S.getRenameTokenCount = getRenameTokenCount;
  S.hasRenameToken = hasRenameToken;
  S.renamePlayer = renamePlayer;
  S.useRegenChamber = useRegenChamber;
  S.claimSupplyCapsule = claimSupplyCapsule;
  S.transferAmmo = transferAmmo;
  S.canTransferAmmoDrag = canTransferAmmoDrag;
  S.canTransferItemDrag = canTransferItemDrag;
  S.reorderInventoryItem = reorderInventoryItem;
  S.transferItem = transferItem;
  S.getRepairTargetsForItem = getRepairTargetsForItem;
  S.executeItemEffect = executeItemEffect;
  S.useItem = useItem;
  S.discardItem = discardItem;
  S.equipFromStorage = equipFromStorage;
  S.unequipSlot = unequipSlot;
  S.sellStorageEquip = sellStorageEquip;
  S.upgradeCargo = upgradeCargo;
  S.getPassiveHealInfo = getPassiveHealInfo;
  S.tickPassiveHeal = tickPassiveHeal;
})();
