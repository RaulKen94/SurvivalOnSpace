// js/engine/warehouse.js — Logica Magazzino Planetario (3 colonne) e Compounder
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  // --- Magazzino Planetario ---

  function ensureWarehouse(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    if (!S.state.warehouses || typeof S.state.warehouses !== 'object') {
      S.state.warehouses = {};
    }
    if (!S.state.warehouses[pid] || typeof S.state.warehouses[pid] !== 'object') {
      S.state.warehouses[pid] = { ammo: 0, items: {}, serviceActiveUntil: 0 };
    }
    if (!S.state.warehouses[pid].items || typeof S.state.warehouses[pid].items !== 'object') {
      S.state.warehouses[pid].items = {};
    }
    S.state.warehouses[pid].ammo = Math.max(0, S.toInt(S.state.warehouses[pid].ammo, 0));
    S.state.warehouses[pid].serviceActiveUntil = Math.max(0, S.toInt(S.state.warehouses[pid].serviceActiveUntil, 0));
    return S.state.warehouses[pid];
  }

  function getWarehouseServiceRemainingSec(planetId) {
    var wh = ensureWarehouse(planetId);
    var until = Math.max(0, S.toInt(wh.serviceActiveUntil, 0));
    if (until <= 0) {
      return 0;
    }
    var diff = until - Date.now();
    return diff > 0 ? Math.max(0, Math.ceil(diff / 1000)) : 0;
  }

  function isWarehouseServiceActive(planetId) {
    return getWarehouseServiceRemainingSec(planetId) > 0;
  }

  function activateWarehouseService(planetId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    if (S.toInt(S.state.player && S.state.player.passepartout, 0) < 1) {
      return { ok: false, message: 'Punti Passepartout insufficienti. Richiede 1 🫆 per accedere al servizio.' };
    }
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var wh = ensureWarehouse(pid);
    var durationSec = Math.max(60, S.toInt(S.WAREHOUSE_SERVICE_DURATION_SEC, 1800));
    S.state.player.passepartout -= 1;
    wh.serviceActiveUntil = Date.now() + durationSec * 1000;
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('warehouse_unlock');
    }
    return { ok: true, serviceActiveUntil: wh.serviceActiveUntil };
  }

  function getWarehouseMaxWeight(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : null;
    return Math.max(0, S.toInt(planet && planet.warehouseMaxWeight, 500));
  }

  function getWarehouseComponentsWeight(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var wh = ensureWarehouse(pid);
    var compTenths = S.toWeightTenths(typeof S.getComponentsWeight === 'function' ? S.getComponentsWeight(wh.items) : 0);
    return S.fromWeightTenths(compTenths);
  }

  function getWarehouseRegularItemsWeight(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var wh = ensureWarehouse(pid);
    var fn = typeof S.getRegularItemsWeight === 'function' ? S.getRegularItemsWeight : S.getItemsWeight;
    var itemsTenths = S.toWeightTenths(typeof fn === 'function' ? fn(wh.items) : 0);
    return S.fromWeightTenths(itemsTenths);
  }

  function getWarehouseItemsWeight(planetId) {
    return getWarehouseRegularItemsWeight(planetId);
  }

  function getWarehouseAmmoWeight(planetId) {
    var wh = ensureWarehouse(planetId);
    return S.fromWeightTenths(wh.ammo * S.toWeightTenths(S.AMMO_WEIGHT));
  }

  function getWarehouseFreeWeight(planetId) {
    var maxTenths = S.toWeightTenths(getWarehouseMaxWeight(planetId));
    var usedTenths = S.toWeightTenths(getWarehouseItemsWeight(planetId));
    return S.fromWeightTenths(Math.max(0, maxTenths - usedTenths));
  }

  function isWarehouseOverflow(planetId) {
    return S.toWeightTenths(getWarehouseItemsWeight(planetId)) > S.toWeightTenths(getWarehouseMaxWeight(planetId));
  }

  function getZoneContainer(zoneKey, planetId) {
    if (zoneKey === 'warehouse') {
      return ensureWarehouse(planetId);
    }
    if (zoneKey === 'cargo') {
      return S.state.cargo;
    }
    return S.state.backpack;
  }

  function getZoneFreeTenths(zoneKey, planetId) {
    if (zoneKey === 'warehouse') {
      return S.toWeightTenths(getWarehouseFreeWeight(planetId));
    }
    if (zoneKey === 'cargo') {
      return S.toWeightTenths(S.getCargoFreeWeight());
    }
    return S.toWeightTenths(S.getBackpackFreeWeight());
  }

  function canTransferZoneItem(itemId, fromZone, toZone, planetId) {
    if (!fromZone || !toZone || fromZone === toZone) {
      return false;
    }
    if (S.state.mission && S.state.mission.active) {
      return false;
    }
    var def = S.ITEMS ? S.ITEMS[itemId] : null;
    if (!def || def.lockedInBackpack) {
      return false;
    }
    var src = getZoneContainer(fromZone, planetId);
    if (!src || S.toInt(src.items && src.items[itemId], 0) <= 0) {
      return false;
    }
    var isComp = typeof S.isComponentItem === 'function' && S.isComponentItem(itemId);
    if ((toZone === 'cargo' || toZone === 'warehouse') && isComp) {
      return true;
    }
    if (toZone === 'warehouse' && isWarehouseOverflow(planetId)) {
      return false;
    }
    var defTenths = S.toWeightTenths(def.weight);
    return defTenths === 0 || getZoneFreeTenths(toZone, planetId) >= defTenths;
  }

  function canTransferZoneAmmo(fromZone, toZone, planetId) {
    if (!fromZone || !toZone || fromZone === toZone) {
      return false;
    }
    if (S.state.mission && S.state.mission.active) {
      return false;
    }
    var src = getZoneContainer(fromZone, planetId);
    if (!src || S.toInt(src.ammo, 0) <= 0) {
      return false;
    }
    if (toZone === 'backpack') {
      return getZoneFreeTenths('backpack', planetId) >= S.toWeightTenths(S.AMMO_WEIGHT);
    }
    return true;
  }

  function reorderZoneItem(zoneKey, itemId, targetItemId, position, planetId) {
    if (typeof S.isZoneReorderLocked === 'function' && S.isZoneReorderLocked(zoneKey)) {
      return { ok: false, changed: false, locked: true };
    }
    if (zoneKey === 'backpack' || zoneKey === 'cargo') {
      return typeof S.reorderInventoryItem === 'function'
        ? S.reorderInventoryItem(zoneKey, itemId, targetItemId, position)
        : { ok: false };
    }
    if (zoneKey !== 'warehouse') {
      return { ok: false, message: 'Sezione non valida.' };
    }
    var wh = ensureWarehouse(planetId);
    var map = wh && wh.items;
    if (!map || S.toInt(map[itemId], 0) <= 0) {
      return { ok: false, message: 'Oggetto non trovato nel Magazzino.' };
    }
    if (targetItemId && targetItemId === itemId) {
      return { ok: true, changed: false };
    }
    var keys = Object.keys(map).filter(function (k) { return k !== itemId; });
    var insertIdx = keys.length;
    if (targetItemId) {
      var tIdx = keys.indexOf(targetItemId);
      if (tIdx !== -1) {
        insertIdx = position === 'before' ? tIdx : tIdx + 1;
      }
    }
    keys.splice(insertIdx, 0, itemId);
    var oldKeys = Object.keys(map);
    var changed = keys.length !== oldKeys.length;
    var i;
    if (!changed) {
      for (i = 0; i < keys.length; i += 1) {
        if (keys[i] !== oldKeys[i]) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) {
      return { ok: true, changed: false };
    }
    var nextMap = {};
    for (i = 0; i < keys.length; i += 1) {
      nextMap[keys[i]] = map[keys[i]];
    }
    wh.items = nextMap;
    S.notifyUI();
    return { ok: true, changed: true };
  }

  function transferItemBetweenZones(itemId, fromZone, toZone, qty, planetId) {
    if (!fromZone || !toZone || fromZone === toZone) {
      return { ok: false, message: 'Spostamento non valido.' };
    }
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    var def = S.ITEMS ? S.ITEMS[itemId] : null;
    if (!def) {
      return { ok: false, message: 'Oggetto sconosciuto.' };
    }
    if (def.lockedInBackpack) {
      return { ok: false, message: def.name + ' è un oggetto di scena e deve restare nello Zaino.' };
    }
    var isComp = typeof S.isComponentItem === 'function' && S.isComponentItem(itemId);
    if (toZone === 'warehouse' && !isComp && isWarehouseOverflow(planetId)) {
      return { ok: false, message: 'Magazzino in overflow: puoi solo ritirare finché il peso non rientra nel limite.' };
    }
    var src = getZoneContainer(fromZone, planetId);
    var dst = getZoneContainer(toZone, planetId);
    var avail = Math.max(0, S.toInt(src.items && src.items[itemId], 0));
    if (avail <= 0) {
      return { ok: false, message: 'Oggetto non disponibile nella sorgente.' };
    }
    var wanted = qty === 'all' ? avail : Math.max(1, S.toInt(qty, 1));
    var maxFit;
    if ((toZone === 'cargo' || toZone === 'warehouse') && isComp) {
      maxFit = avail;
    } else {
      var defTenths = S.toWeightTenths(def.weight);
      var freeTenths = getZoneFreeTenths(toZone, planetId);
      maxFit = defTenths === 0 ? avail : Math.floor(freeTenths / defTenths);
    }
    var actual = Math.min(avail, wanted, maxFit);
    if (actual <= 0) {
      return { ok: false, message: 'Spazio insufficiente nella destinazione.' };
    }
    S.removeItemFromMap(src.items, itemId, actual);
    S.addItemToMap(dst.items, itemId, actual);
    S.notifyUI();
    return { ok: true, qty: actual };
  }

  function transferAmmoBetweenZones(fromZone, toZone, qty, planetId) {
    if (!fromZone || !toZone || fromZone === toZone) {
      return { ok: false, message: 'Spostamento non valido.' };
    }
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    var src = getZoneContainer(fromZone, planetId);
    var dst = getZoneContainer(toZone, planetId);
    var avail = Math.max(0, S.toInt(src.ammo, 0));
    if (avail <= 0) {
      return { ok: false, message: 'Nessuna munizione da spostare.' };
    }
    var wanted = (qty === 'max' || qty === 'all') ? avail : Math.max(1, S.toInt(qty, 1));
    var maxFit = avail;
    if (toZone === 'backpack') {
      var ammoTenths = S.toWeightTenths(S.AMMO_WEIGHT);
      maxFit = ammoTenths === 0 ? avail : Math.floor(getZoneFreeTenths('backpack', planetId) / ammoTenths);
    }
    var actual = Math.min(avail, wanted, maxFit);
    if (actual <= 0) {
      return { ok: false, message: 'Spazio insufficiente nello Zaino.' };
    }
    src.ammo -= actual;
    dst.ammo += actual;
    S.notifyUI();
    return { ok: true, qty: actual };
  }

  // --- Compounder ---

  function getUnlockedRecipesForPlanet(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var unlocked = Array.isArray(S.state && S.state.unlockedRecipes) ? S.state.unlockedRecipes : [];
    var all = S.COMPOUNDER_RECIPES || {};
    var out = [];
    var key, rec;
    for (key in all) {
      if (Object.prototype.hasOwnProperty.call(all, key)) {
        rec = all[key];
        if (rec && (!rec.planetId || rec.planetId === pid) && unlocked.indexOf(rec.id) !== -1) {
          out.push(rec);
        }
      }
    }
    return out;
  }

  function craftCompounderRecipe(recipeId, stagedEntries, payPassepartout) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    var rec = S.COMPOUNDER_RECIPES && S.COMPOUNDER_RECIPES[recipeId];
    if (!rec) {
      return { ok: false, message: 'Ricetta non valida.' };
    }
    var unlocked = Array.isArray(S.state.unlockedRecipes) ? S.state.unlockedRecipes : [];
    if (unlocked.indexOf(recipeId) === -1) {
      return { ok: false, message: 'Ricetta non ancora sbloccata.' };
    }
    if (payPassepartout && S.toInt(S.state.player.passepartout, 0) < 1) {
      return { ok: false, message: 'Punti Passepartout insufficienti. Richiede 1 🫆 per accedere al servizio.' };
    }
    var needByItem = {};
    var i, ing;
    for (i = 0; i < rec.ingredients.length; i += 1) {
      ing = rec.ingredients[i];
      needByItem[ing.itemId] = S.toInt(ing.qty, 1);
    }
    var stagedByItem = {};
    var fromZoneCount = { backpack: {}, cargo: {} };
    var entries = Array.isArray(stagedEntries) ? stagedEntries : [];
    var e, z;
    for (i = 0; i < entries.length; i += 1) {
      e = entries[i];
      z = e && (e.sourceZone === 'cargo' ? 'cargo' : 'backpack');
      if (!e || !e.itemId || !needByItem[e.itemId] || e.qty <= 0) {
        continue;
      }
      stagedByItem[e.itemId] = S.toInt(stagedByItem[e.itemId], 0) + S.toInt(e.qty, 0);
      fromZoneCount[z][e.itemId] = S.toInt(fromZoneCount[z][e.itemId], 0) + S.toInt(e.qty, 0);
    }
    for (i = 0; i < rec.ingredients.length; i += 1) {
      ing = rec.ingredients[i];
      if (S.toInt(stagedByItem[ing.itemId], 0) !== S.toInt(ing.qty, 1)) {
        return { ok: false, message: 'Trascina tutti gli ingredienti richiesti nella zona di sintesi.' };
      }
    }
    var k;
    for (k in fromZoneCount.backpack) {
      if (S.toInt(S.state.backpack.items[k], 0) < fromZoneCount.backpack[k]) {
        return { ok: false, message: 'Ingredienti non più disponibili nello Zaino.' };
      }
    }
    for (k in fromZoneCount.cargo) {
      if (S.toInt(S.state.cargo.items[k], 0) < fromZoneCount.cargo[k]) {
        return { ok: false, message: 'Ingredienti non più disponibili nella Stiva.' };
      }
    }

    var outDef = S.ITEMS[rec.outputItemId];
    var outTenths = outDef ? S.toWeightTenths(outDef.weight) * Math.max(1, S.toInt(rec.outputQty, 1)) : 0;
    var bpFreed = 0;
    var cgFreed = 0;
    for (k in fromZoneCount.backpack) {
      bpFreed += S.toWeightTenths(S.ITEMS[k].weight) * fromZoneCount.backpack[k];
    }
    for (k in fromZoneCount.cargo) {
      if (!(typeof S.isComponentItem === 'function' && S.isComponentItem(k))) {
        cgFreed += S.toWeightTenths(S.ITEMS[k].weight) * fromZoneCount.cargo[k];
      }
    }
    var canBp = (S.toWeightTenths(S.getBackpackFreeWeight()) + bpFreed) >= outTenths;
    var canCg = (outDef && outDef.category === 'component') ? true : ((S.toWeightTenths(S.getCargoFreeWeight()) + cgFreed) >= outTenths);
    if (!canBp && !canCg) {
      return { ok: false, message: 'Spazio insufficiente sia nello Zaino che nella Stiva per il risultato.' };
    }

    if (payPassepartout) {
      S.state.player.passepartout -= 1;
    }
    for (k in fromZoneCount.backpack) {
      S.removeItemFromMap(S.state.backpack.items, k, fromZoneCount.backpack[k]);
    }
    for (k in fromZoneCount.cargo) {
      S.removeItemFromMap(S.state.cargo.items, k, fromZoneCount.cargo[k]);
    }
    var targetZone = canBp ? 'backpack' : 'cargo';
    S.addItemToMap(targetZone === 'backpack' ? S.state.backpack.items : S.state.cargo.items, rec.outputItemId, rec.outputQty);
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('compounder_craft');
    }
    return {
      ok: true,
      destZone: targetZone,
      message: 'Creato ×' + rec.outputQty + ' ' + (outDef ? outDef.name : rec.outputItemId) + ' (' + (targetZone === 'backpack' ? 'Zaino' : 'Stiva') + ')!'
    };
  }

  S.ensureWarehouse = ensureWarehouse;
  S.getWarehouseServiceRemainingSec = getWarehouseServiceRemainingSec;
  S.isWarehouseServiceActive = isWarehouseServiceActive;
  S.activateWarehouseService = activateWarehouseService;
  S.getWarehouseMaxWeight = getWarehouseMaxWeight;
  S.getWarehouseItemsWeight = getWarehouseItemsWeight;
  S.getWarehouseComponentsWeight = getWarehouseComponentsWeight;
  S.getWarehouseRegularItemsWeight = getWarehouseRegularItemsWeight;
  S.getWarehouseAmmoWeight = getWarehouseAmmoWeight;
  S.getWarehouseFreeWeight = getWarehouseFreeWeight;
  S.isWarehouseOverflow = isWarehouseOverflow;
  S.canTransferZoneItem = canTransferZoneItem;
  S.canTransferZoneAmmo = canTransferZoneAmmo;
  S.reorderZoneItem = reorderZoneItem;
  S.transferItemBetweenZones = transferItemBetweenZones;
  S.transferAmmoBetweenZones = transferAmmoBetweenZones;
  S.getUnlockedRecipesForPlanet = getUnlockedRecipesForPlanet;
  S.craftCompounderRecipe = craftCompounderRecipe;
})();
