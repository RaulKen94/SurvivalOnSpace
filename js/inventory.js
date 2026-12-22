// js/inventory.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  function getItemWeight(itemId) {
    var def = S.ITEMS[itemId];
    return def ? S.fromWeightTenths(S.toWeightTenths(def.weight)) : 0;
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

  function getBackpackItemsWeight() {
    var baseTenths = S.toWeightTenths(getItemsWeight(S.state.backpack.items));
    var patchTenths = typeof S.getPatchesWeightTenths === 'function' ? S.getPatchesWeightTenths('backpack') : 0;
    return S.fromWeightTenths(baseTenths + patchTenths);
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
    var baseTenths = S.toWeightTenths(getItemsWeight(S.state.cargo.items));
    var patchTenths = typeof S.getPatchesWeightTenths === 'function' ? S.getPatchesWeightTenths('cargo') : 0;
    return S.fromWeightTenths(baseTenths + patchTenths);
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
    if (!def) {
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
    var freeTenths = S.toWeightTenths(isToBackpack ? getBackpackFreeWeight() : getCargoFreeWeight());
    var defTenths = S.toWeightTenths(def.weight);
    return defTenths === 0 || freeTenths >= defTenths;
  }

  function reorderInventoryItem(sourceKey, itemId, targetItemId, position, opts) {
    if (S.state.mission.active && sourceKey !== 'backpack') {
      return { ok: false, message: 'Durante una missione puoi riordinare solo gli oggetti nello Zaino.' };
    }
    if (sourceKey !== 'backpack' && sourceKey !== 'cargo') {
      return { ok: false, message: 'Sezione inventario non valida.' };
    }
    if (sourceKey === 'backpack' && opts && opts.pocketId && typeof S.reorderPocketItem === 'function') {
      return S.reorderPocketItem(opts.pocketId, itemId, targetItemId, position);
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
    if (
      sourceKey === 'backpack' &&
      typeof S.getDefaultPocket === 'function' &&
      typeof S.hasNonDefaultPocketItems === 'function' &&
      !S.hasNonDefaultPocketItems()
    ) {
      var defP = S.getDefaultPocket();
      if (defP) {
        defP.itemOrder = Object.keys(container.items);
      }
    }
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
    var isToBackpack = direction === 'toBackpack';
    if (!isToBackpack && direction !== 'toCargo') {
      return { ok: false, message: 'Direzione trasferimento non valida.' };
    }

    var srcMap = isToBackpack ? S.state.cargo.items : S.state.backpack.items;
    var dstMap = isToBackpack ? S.state.backpack.items : S.state.cargo.items;
    var srcPocketId = (!isToBackpack && insertOptions && insertOptions.pocketId) ? insertOptions.pocketId : null;
    var avail = Math.max(0, S.toInt(srcMap[itemId], 0));
    if (srcPocketId && typeof S.getPocketItemsMap === 'function') {
      var pMap = S.getPocketItemsMap(srcPocketId);
      avail = Math.max(0, S.toInt(pMap && pMap[itemId], 0));
    }
    if (avail <= 0) {
      return { ok: false, message: 'Oggetto non disponibile nella sorgente.' };
    }

    var wanted = qty === 'all' ? avail : Math.max(1, S.toInt(qty, 1));
    var freeTenths = S.toWeightTenths(isToBackpack ? getBackpackFreeWeight() : getCargoFreeWeight());
    var defTenths = S.toWeightTenths(def.weight);
    var maxFit = defTenths === 0 ? avail : Math.floor(freeTenths / defTenths);
    var actual = Math.min(avail, wanted, maxFit);

    if (actual <= 0) {
      return {
        ok: false,
        message: (isToBackpack ? 'Zaino' : 'Stiva') + ' troppo piena per spostare ' + def.name + ' (' + S.formatWeight(def.weight) + ' pt.).'
      };
    }

    if (srcPocketId && typeof S.consumeItemFromPocket === 'function') {
      S.consumeItemFromPocket(itemId, srcPocketId, actual);
    } else {
      S.removeItemFromMap(srcMap, itemId, actual);
    }
    S.addItemToMap(dstMap, itemId, actual);
    if (typeof S.syncPocketAssignments === 'function') {
      S.syncPocketAssignments();
    }
    if (insertOptions && insertOptions.targetItemId && insertOptions.targetItemId !== itemId) {
      var dstContainer = isToBackpack ? S.state.backpack : S.state.cargo;
      if (!isToBackpack) {
        var reorderedCargo = rebuildMapWithItemPosition(
          dstMap,
          itemId,
          insertOptions.targetItemId,
          insertOptions.position === 'before' ? 'before' : 'after'
        );
        dstContainer.items = reorderedCargo.map;
      } else {
        var defPocket = typeof S.getDefaultPocket === 'function' ? S.getDefaultPocket() : null;
        var dropInDefault = !insertOptions.targetPocketId || (defPocket && insertOptions.targetPocketId === defPocket.id);
        if (dropInDefault) {
          var reorderedBp = rebuildMapWithItemPosition(
            dstMap,
            itemId,
            insertOptions.targetItemId,
            insertOptions.position === 'before' ? 'before' : 'after'
          );
          dstContainer.items = reorderedBp.map;
          if (defPocket && Array.isArray(defPocket.itemOrder)) {
            var pOrder = defPocket.itemOrder.filter(function (k) { return k !== itemId; });
            var tIdx = pOrder.indexOf(insertOptions.targetItemId);
            if (tIdx !== -1) {
              pOrder.splice(insertOptions.position === 'before' ? tIdx : tIdx + 1, 0, itemId);
              defPocket.itemOrder = pOrder;
            }
          }
        }
      }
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
        var rawAmt = (model.slot === 'boots' ? def.effect.bootsValue : def.effect.value) + bonusDd;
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

  function useItem(source, itemId, targetEquipUid, opts) {
    if (source !== 'backpack' && source !== 'cargo') {
      return { ok: false, message: 'Origine oggetto non valida.' };
    }
    if (source === 'cargo' && S.state.mission.active) {
      return { ok: false, message: 'Durante una missione puoi usare solo oggetti nello Zaino.' };
    }
    var def = S.ITEMS[itemId];
    if (!def) {
      return { ok: false, message: 'Oggetto non valido.' };
    }
    var srcMap = source === 'backpack' ? S.state.backpack.items : S.state.cargo.items;
    var activePocketId = (source === 'backpack' && opts && opts.pocketId) ? opts.pocketId : null;
    if (activePocketId && typeof S.getPocketItemsMap === 'function') {
      var pMap = S.getPocketItemsMap(activePocketId);
      if (S.toInt(pMap[itemId], 0) <= 0) {
        return { ok: false, message: 'Non possiedi ' + def.name + ' in questa tasca.' };
      }
    } else if (S.toInt(srcMap[itemId], 0) <= 0) {
      return { ok: false, message: 'Non possiedi ' + def.name + ' in questa sezione.' };
    }

    var pBonus = (activePocketId && typeof S.getPocketPatchBonuses === 'function')
      ? S.getPocketPatchBonuses(activePocketId)
      : { healBonusOnHeal: 0, shieldBonusOnShield: 0, ddBonusOnRepair: 0, ammoBonusOnMag: 0, healBonusOnShield: 0, shieldBonusOnHeal: 0 };

    function consumeOneUsed() {
      if (activePocketId && typeof S.consumeItemFromPocket === 'function') {
        S.consumeItemFromPocket(itemId, activePocketId, 1);
      } else {
        S.removeItemFromMap(srcMap, itemId, 1);
        if (typeof S.syncPocketAssignments === 'function') {
          S.syncPocketAssignments();
        }
      }
    }

    function applyCrossShieldBonus(lvRef) {
      if (pBonus.shieldBonusOnHeal <= 0 || S.state.player.shield >= lvRef.maxShield) {
        return 0;
      }
      var raw = typeof S.computeModifiedShield === 'function'
        ? S.computeModifiedShield(pBonus.shieldBonusOnHeal)
        : pBonus.shieldBonusOnHeal;
      var before = S.state.player.shield;
      S.state.player.shield = Math.min(lvRef.maxShield, S.state.player.shield + raw);
      return S.state.player.shield - before;
    }

    function applyCrossHealBonus(lvRef) {
      if (pBonus.healBonusOnShield <= 0 || S.state.player.hp >= lvRef.maxHp) {
        return 0;
      }
      var raw = typeof S.computeModifiedHeal === 'function'
        ? S.computeModifiedHeal(pBonus.healBonusOnShield)
        : pBonus.healBonusOnShield;
      var before = S.state.player.hp;
      S.state.player.hp = Math.min(lvRef.maxHp, S.state.player.hp + raw);
      return S.state.player.hp - before;
    }

    var lv = S.getLevelData(S.state.player.level);
    var eff = def.effect || {};
    var msg = '';

    if (def.effervescent && typeof S.canConsumeEffervescent === 'function' && !S.canConsumeEffervescent()) {
      return { ok: false, message: 'Non puoi assumere altre sostanze effervescenti finché Effervescenza è attivo.' };
    }
    if (S.state.mission && S.state.mission.active && typeof S.getMissionItemBlockReason === 'function') {
      var blk = S.getMissionItemBlockReason(itemId);
      if (blk && blk.blocked) {
        return { ok: false, silentBlocked: true, message: '' };
      }
    }

    if (eff.type === 'repair_patch') {
      return { ok: false, needsPatchRepairModal: true, source: source, itemId: itemId, pocketId: activePocketId || '' };
    }
    if (eff.type === 'applicatore_sorfilatura') {
      return { ok: false, needsApplicatoreModal: true, source: source, itemId: itemId, pocketId: activePocketId || '' };
    }

    if (eff.type === 'heal_flat') {
      if (S.state.player.hp >= lv.maxHp && !(pBonus.shieldBonusOnHeal > 0 && S.state.player.shield < lv.maxShield)) {
        return { ok: false, message: 'La Vita è già al massimo.' };
      }
      var effFlatHeal = typeof S.computeModifiedHeal === 'function'
        ? S.computeModifiedHeal(S.toInt(eff.value, 0) + pBonus.healBonusOnHeal)
        : (S.toInt(eff.value, 0) + pBonus.healBonusOnHeal);
      var prevHp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effFlatHeal);
      var crossSh1 = applyCrossShieldBonus(lv);
      consumeOneUsed();
      msg = def.name + ': +' + (S.state.player.hp - prevHp) + ' Vita' + (crossSh1 > 0 ? ', +' + crossSh1 + ' Scudo' : '') + '.';
    } else if (eff.type === 'heal_pct') {
      var occForMed = eff.cleanseAllStatuses ? getOccupiedStatusSlotIndices() : [];
      var canHealMed = S.state.player.hp < lv.maxHp;
      var canCleanseMed = Boolean(eff.cleanseAllStatuses && occForMed.length > 0);
      var canCrossMed = pBonus.shieldBonusOnHeal > 0 && S.state.player.shield < lv.maxShield;
      if (!canHealMed && !canCleanseMed && !canCrossMed) {
        return {
          ok: false,
          message: eff.cleanseAllStatuses
            ? 'La Vita è già al massimo e non hai Status attivi.'
            : 'La Vita è già al massimo.'
        };
      }
      var medHealed = 0;
      if (canHealMed) {
        var rawPctHeal = Math.max(1, Math.round((lv.maxHp * S.toInt(eff.value, 0)) / 100)) + pBonus.healBonusOnHeal;
        var pctHeal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawPctHeal) : rawPctHeal;
        var beforeHp = S.state.player.hp;
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + pctHeal);
        medHealed = S.state.player.hp - beforeHp;
      }
      var crossShMed = applyCrossShieldBonus(lv);
      consumeOneUsed();
      var medCleansedCount = 0;
      if (canCleanseMed && typeof S.cleanseAllStatuses === 'function') {
        medCleansedCount = occForMed.length;
        S.cleanseAllStatuses({ reason: 'item_cleanse', silent: true });
      }
      var medParts = [];
      if (medHealed > 0) { medParts.push('+' + medHealed + ' Vita'); }
      if (crossShMed > 0) { medParts.push('+' + crossShMed + ' Scudo'); }
      if (medCleansedCount > 0) { medParts.push('rimossi ' + medCleansedCount + ' Status'); }
      msg = def.name + ': ' + (medParts.length > 0 ? medParts.join(', ') + '.' : 'nessun effetto.');
    } else if (eff.type === 'cleanse_random_and_heal') {
      var occSlots = getOccupiedStatusSlotIndices();
      var canHealBomb = S.state.player.hp < lv.maxHp;
      var canCrossBomb = pBonus.shieldBonusOnHeal > 0 && S.state.player.shield < lv.maxShield;
      if (occSlots.length === 0 && !canHealBomb && !canCrossBomb) {
        return { ok: false, message: 'Nessuno Status attivo da purificare e Vita già al massimo.' };
      }
      consumeOneUsed();
      var cleansedName = '';
      if (occSlots.length > 0 && typeof S.cleanseStatusSlot === 'function') {
        var pickIdx = occSlots[S.randomInt(0, occSlots.length - 1)];
        var allSlots = S.getStatusSlots();
        var pickedEntry = allSlots[pickIdx];
        var pickedDef = (pickedEntry && typeof S.getStatusDef === 'function') ? S.getStatusDef(pickedEntry.id) : null;
        cleansedName = pickedDef ? pickedDef.name : (pickedEntry ? pickedEntry.id : 'Status');
        S.cleanseStatusSlot(pickIdx, { reason: 'item_cleanse', silent: true });
      }
      var bombHealed = 0;
      if (S.state.player.hp < lv.maxHp) {
        var rawBombHeal = Math.max(1, S.toInt(eff.value, 1)) + pBonus.healBonusOnHeal;
        var bombHealVal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawBombHeal) : rawBombHeal;
        var prevBombHp = S.state.player.hp;
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + bombHealVal);
        bombHealed = S.state.player.hp - prevBombHp;
      }
      var crossShBomb = applyCrossShieldBonus(lv);
      var bombParts = [];
      if (cleansedName) { bombParts.push('purificato ' + cleansedName); }
      if (bombHealed > 0) { bombParts.push('+' + bombHealed + ' Vita'); }
      if (crossShBomb > 0) { bombParts.push('+' + crossShBomb + ' Scudo'); }
      msg = def.name + ': ' + (bombParts.length > 0 ? bombParts.join(', ') + '.' : 'utilizzata.');
    } else if (eff.type === 'shield_flat') {
      if (S.state.player.shield >= lv.maxShield && !(pBonus.healBonusOnShield > 0 && S.state.player.hp < lv.maxHp)) {
        return { ok: false, message: 'Lo Scudo è già al massimo.' };
      }
      var effFlatShield = typeof S.computeModifiedShield === 'function'
        ? S.computeModifiedShield(S.toInt(eff.value, 0) + pBonus.shieldBonusOnShield)
        : (S.toInt(eff.value, 0) + pBonus.shieldBonusOnShield);
      var beforeShield = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effFlatShield);
      var crossHp1 = applyCrossHealBonus(lv);
      consumeOneUsed();
      msg = def.name + ': +' + (S.state.player.shield - beforeShield) + ' Scudo' + (crossHp1 > 0 ? ', +' + crossHp1 + ' Vita' : '') + '.';
    } else if (eff.type === 'heal_range') {
      if (S.state.player.hp >= lv.maxHp && !(pBonus.shieldBonusOnHeal > 0 && S.state.player.shield < lv.maxShield)) {
        return { ok: false, message: 'La Vita è già al massimo.' };
      }
      var minHeal = Math.max(1, S.toInt(eff.min, 1));
      var maxHeal = Math.max(minHeal, S.toInt(eff.max, minHeal));
      var rawRollHeal = S.randomInt(minHeal, maxHeal) + pBonus.healBonusOnHeal;
      var rollHeal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawRollHeal) : rawRollHeal;
      var prevRangeHp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + rollHeal);
      var crossShR = applyCrossShieldBonus(lv);
      consumeOneUsed();
      msg = def.name + ': +' + (S.state.player.hp - prevRangeHp) + ' Vita' + (crossShR > 0 ? ', +' + crossShR + ' Scudo' : '') + '.';
    } else if (eff.type === 'shield_range') {
      if (S.state.player.shield >= lv.maxShield && !(pBonus.healBonusOnShield > 0 && S.state.player.hp < lv.maxHp)) {
        return { ok: false, message: 'Lo Scudo è già al massimo.' };
      }
      var minShield = Math.max(1, S.toInt(eff.min, 1));
      var maxShield = Math.max(minShield, S.toInt(eff.max, minShield));
      var rawRollShield = S.randomInt(minShield, maxShield) + pBonus.shieldBonusOnShield;
      var rollShield = typeof S.computeModifiedShield === 'function' ? S.computeModifiedShield(rawRollShield) : rawRollShield;
      var prevRangeShield = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + rollShield);
      var crossHpR = applyCrossHealBonus(lv);
      consumeOneUsed();
      msg = def.name + ': +' + (S.state.player.shield - prevRangeShield) + ' Scudo' + (crossHpR > 0 ? ', +' + crossHpR + ' Vita' : '') + '.';
    } else if (eff.type === 'add_ammo') {
      var ammoAdd = Math.max(0, S.toInt(eff.value, 0)) + pBonus.ammoBonusOnMag;
      if (source === 'backpack') {
        var projectedTenths = S.toWeightTenths(getBackpackTotalWeight()) - S.toWeightTenths(def.weight) + ammoAdd * S.toWeightTenths(S.AMMO_WEIGHT);
        if (projectedTenths > S.toWeightTenths(S.state.backpack.maxWeight)) {
          return { ok: false, message: 'Peso dello Zaino insufficiente per aprire il caricatore.' };
        }
        consumeOneUsed();
        S.state.backpack.ammo += ammoAdd;
        msg = 'Caricato +' + ammoAdd + ' Munizioni nello Zaino.';
      } else {
        consumeOneUsed();
        S.state.cargo.ammo += ammoAdd;
        msg = 'Aggiunte +' + ammoAdd + ' Munizioni nella Stiva.';
      }
    } else if (eff.type === 'add_ammo_range') {
      var minAmmo = Math.max(0, S.toInt(eff.min, 15)) + pBonus.ammoBonusOnMag;
      var maxAmmo = Math.max(minAmmo, S.toInt(eff.max, 25) + pBonus.ammoBonusOnMag);
      if (source === 'backpack') {
        var worstTenths = S.toWeightTenths(getBackpackTotalWeight()) - S.toWeightTenths(def.weight) + maxAmmo * S.toWeightTenths(S.AMMO_WEIGHT);
        if (worstTenths > S.toWeightTenths(S.state.backpack.maxWeight)) {
          return { ok: false, message: 'Peso dello Zaino insufficiente per aprire il caricatore.' };
        }
        var rolledBp = S.randomInt(minAmmo, maxAmmo);
        consumeOneUsed();
        S.state.backpack.ammo += rolledBp;
        msg = 'Caricato +' + rolledBp + ' Munizioni nello Zaino.';
      } else {
        var rolledCargo = S.randomInt(minAmmo, maxAmmo);
        consumeOneUsed();
        S.state.cargo.ammo += rolledCargo;
        msg = 'Aggiunte +' + rolledCargo + ' Munizioni nella Stiva.';
      }
    } else if (eff.type === 'cleanse_all') {
      var activeCount = 0;
      var sSlots = typeof S.getStatusSlots === 'function' ? S.getStatusSlots() : [];
      var si;
      for (si = 0; si < sSlots.length; si += 1) {
        if (sSlots[si]) {
          activeCount += 1;
        }
      }
      if (activeCount <= 0) {
        return { ok: false, message: 'Nessuno status attivo da purificare.' };
      }
      if (typeof S.cleanseAllStatuses === 'function') {
        S.cleanseAllStatuses({ reason: 'item_cleanse_all', silent: true });
      }
      consumeOneUsed();
      msg = def.name + ': purificati tutti gli status attuali.';
    } else if (eff.type === 'add_passepartout') {
      var ppGain = Math.max(1, S.toInt(eff.value, 100));
      S.state.player.passepartout = Math.max(0, S.toInt(S.state.player.passepartout, 0)) + ppGain;
      consumeOneUsed();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('use_passepartout');
      }
      msg = def.name + ': +' + S.formatNumber(ppGain) + ' punti Passepartout 🫆.';
    } else if (eff.type === 'heal_pct_range_and_shield') {
      var minPct = Math.max(1, S.toInt(eff.minPct, 10));
      var maxPct = Math.max(minPct, S.toInt(eff.maxPct, 15));
      var rolledPct = S.randomInt(minPct, maxPct);
      var rawPctHp = Math.max(1, Math.round((lv.maxHp * rolledPct) / 100)) + pBonus.healBonusOnHeal;
      var effPctHp = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawPctHp) : rawPctHp;
      var prevHpClapp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effPctHp);
      var rawShClapp = Math.max(0, S.toInt(eff.shield, 1)) + pBonus.shieldBonusOnHeal;
      var effShClapp = typeof S.computeModifiedShield === 'function' ? S.computeModifiedShield(rawShClapp) : rawShClapp;
      var prevShClapp = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effShClapp);
      if (eff.applyStatusId && typeof S.addStatus === 'function') {
        S.addStatus(eff.applyStatusId, { silent: true });
      }
      consumeOneUsed();
      msg = def.name + ': +' + (S.state.player.hp - prevHpClapp) + ' Vita, +' + (S.state.player.shield - prevShClapp) + ' Scudo (Effervescenza attiva).';
    } else if (eff.type === 'apply_status') {
      var targetStatusId = eff.statusId;
      var statusMeta = {};
      if (targetStatusId === 'pallone_sonda_aerostatico') {
        var curPid = (S.state.mission && S.state.mission.active && S.state.mission.planetId) || S.state.player.planetId || 'earth';
        var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(curPid) : null;
        var curWeather = S.state.mission && S.state.mission.active ? S.state.mission.weather : null;
        statusMeta = {
          planetId: curPid,
          planetName: curPlanet ? curPlanet.name : 'Terra',
          difficulty: S.state.mission && S.state.mission.active ? S.toInt(S.state.mission.selectedDifficulty, 0) : 0,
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
      consumeOneUsed();
      var stDef = typeof S.getStatusDef === 'function' ? S.getStatusDef(targetStatusId) : null;
      msg = def.name + ': attivato status ' + (stDef ? stDef.name : targetStatusId) + ' (' + (stDef ? stDef.duration : 0) + ' turni).';
    } else if (eff.type === 'rename_token') {
      return { ok: false, message: 'Usa il Chip Cambio Identità nella scheda Opzioni.' };
    } else if (eff.type === 'repair' || eff.type === 'repair_full') {
      var targets = getRepairTargetsForItem(itemId, eff.type === 'repair' ? pBonus.ddBonusOnRepair : 0);
      if (targets.length === 0) {
        return { ok: false, message: 'Nessun equipaggiamento compatibile danneggiato da riparare.' };
      }
      var chosen = null;
      var i;
      if (targetEquipUid) {
        for (i = 0; i < targets.length; i += 1) {
          if (targets[i].uid === targetEquipUid) {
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
        return {
          ok: false,
          needsTarget: true,
          source: source,
          itemId: itemId,
          pocketId: activePocketId || '',
          targets: targets,
          message: 'Scegli quale equipaggiamento riparare.'
        };
      }

      var found = findEquipInstanceByUid(chosen.uid, !S.state.mission.active);
      if (!found) {
        return { ok: false, message: 'Equipaggiamento non trovato.' };
      }
      var eqModel = S.EQUIP_MODELS[found.inst.modelId];
      var beforeDd = found.inst.dd;
      var repAmount = chosen.repairAmount;
      found.inst.dd = Math.min(eqModel.maxDd, found.inst.dd + repAmount);
      consumeOneUsed();
      msg = eqModel.name + ' (' + found.inst.uid + '): +' + (found.inst.dd - beforeDd) + ' Dd (' + found.inst.dd + '/' + eqModel.maxDd + ').';
    } else {
      return { ok: false, message: 'Questo oggetto non può essere usato direttamente.' };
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

  S.getItemWeight = getItemWeight;
  S.getItemsWeight = getItemsWeight;
  S.getBackpackItemsWeight = getBackpackItemsWeight;
  S.getBackpackAmmoWeight = getBackpackAmmoWeight;
  S.getBackpackTotalWeight = getBackpackTotalWeight;
  S.getBackpackFreeWeight = getBackpackFreeWeight;
  S.getCargoMaxWeight = getCargoMaxWeight;
  S.getCargoItemsWeight = getCargoItemsWeight;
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
  S.useItem = useItem;
  S.equipFromStorage = equipFromStorage;
  S.unequipSlot = unequipSlot;
  S.sellStorageEquip = sellStorageEquip;
  S.upgradeCargo = upgradeCargo;
  S.getPassiveHealInfo = getPassiveHealInfo;
  S.tickPassiveHeal = tickPassiveHeal;
})();
