// js/weather.js — Logica Meteo, Centro Ricerca Meteo, Magazzino Planetario e Compounder
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  function getWeatherDef(weatherId) {
    if (!weatherId || !S.WEATHERS || !S.WEATHERS[weatherId]) {
      return null;
    }
    return S.WEATHERS[weatherId];
  }

  function getAllWeathers() {
    var order = Array.isArray(S.WEATHER_ORDER) ? S.WEATHER_ORDER : Object.keys(S.WEATHERS || {});
    var out = [];
    var i, def;
    for (i = 0; i < order.length; i += 1) {
      def = getWeatherDef(order[i]);
      if (def) {
        out.push(def);
      }
    }
    return out;
  }

  function rollMissionWeather(planetId, difficulty) {
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(planetId) : null;
    var byDiff = planet && planet.weatherByDifficulty ? planet.weatherByDifficulty[difficulty] : null;
    var weights = byDiff && Array.isArray(byDiff.weights) ? byDiff.weights : [{ id: 'cielo_limpido', chance: 100 }];
    var total = 0;
    var i;
    for (i = 0; i < weights.length; i += 1) {
      total += Math.max(0, S.toInt(weights[i].chance, 0));
    }
    var pickedId = 'cielo_limpido';
    if (total > 0) {
      var roll = S.randomInt(1, total);
      var acc = 0;
      for (i = 0; i < weights.length; i += 1) {
        acc += Math.max(0, S.toInt(weights[i].chance, 0));
        if (roll <= acc) {
          pickedId = weights[i].id;
          break;
        }
      }
    }
    var def = getWeatherDef(pickedId) || getWeatherDef('cielo_limpido');
    return {
      id: def ? def.id : 'cielo_limpido',
      name: def ? def.name : 'Cielo Limpido',
      planetId: planet ? planet.id : (planetId || 'earth'),
      difficulty: S.toInt(difficulty, 1),
      summary: 'Rilevamento completato per ' + (def ? def.name : 'Cielo Limpido') + ' su ' + (planet ? planet.name : 'Terra') + '.'
    };
  }

  function getWeatherBannedItems(weatherId, planetId) {
    var def = getWeatherDef(weatherId);
    if (!def || !def.bannedItemsByPlanet) {
      return [];
    }
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var list = def.bannedItemsByPlanet[pid];
    return Array.isArray(list) ? list.slice() : [];
  }

  function getEffectiveWeatherErosion(weatherId, planetId) {
    var wDef = getWeatherDef(weatherId);
    var baseVal = wDef ? Math.max(0, S.toInt(wDef.erosionValue, 0)) : 0;
    if (baseVal <= 0) {
      return { weather: 0, planet: 0, total: 0 };
    }
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : null;
    var planetVal = planet ? Math.max(0, S.toInt(planet.erosionBonus, 0)) : 0;
    return { weather: baseVal, planet: planetVal, total: baseVal + planetVal };
  }

  function isWeatherDiscovered(weatherId) {
    if (!weatherId || !S.state) {
      return false;
    }
    var disc = Array.isArray(S.state.discoveredWeathers) ? S.state.discoveredWeathers : [];
    if (disc.indexOf(weatherId) !== -1) {
      return true;
    }
    return isWeatherAnalyzed(weatherId);
  }

  function markWeatherDiscovered(weatherId) {
    if (!weatherId || !S.state || !getWeatherDef(weatherId)) {
      return false;
    }
    if (!Array.isArray(S.state.discoveredWeathers)) {
      S.state.discoveredWeathers = [];
    }
    if (S.state.discoveredWeathers.indexOf(weatherId) === -1) {
      S.state.discoveredWeathers.push(weatherId);
      return true;
    }
    return false;
  }

  function isWeatherAnalyzed(weatherId) {
    var list = (S.state && S.state.analyzedWeathers) || [];
    return Boolean(weatherId && list.indexOf(weatherId) !== -1);
  }

  function getWeatherResearchState(weatherId) {
    var def = getWeatherDef(weatherId);
    var target = def ? Math.max(1, S.toInt(def.researchDifficulty, 1)) : 1;
    var map = (S.state && S.state.weatherResearch) || {};
    var rec = map[weatherId] || { count: 0, nextReadyAt: 0, rewardClaimed: false };
    var count = Math.max(0, S.toInt(rec.count, 0));
    var nextReadyAt = Math.max(0, S.toInt(rec.nextReadyAt, 0));
    var now = Date.now();
    var remainingSec = nextReadyAt > now ? Math.ceil((nextReadyAt - now) / 1000) : 0;
    var completed = count >= target;
    var rewardClaimed = Boolean(rec.rewardClaimed);
    return {
      weatherId: weatherId,
      discovered: isWeatherDiscovered(weatherId),
      analyzed: isWeatherAnalyzed(weatherId),
      count: Math.min(count, target),
      target: target,
      completed: completed,
      rewardClaimed: rewardClaimed,
      fullyUnlocked: completed && rewardClaimed,
      nextReadyAt: nextReadyAt,
      remainingSec: remainingSec
    };
  }

  function isWeatherResearchComplete(weatherId) {
    return getWeatherResearchState(weatherId).completed;
  }

  function getSavedWeatherReport(planetId, weatherId) {
    var reports = (S.state && S.state.weatherReports) || {};
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    return reports[pid + ':' + weatherId] || null;
  }

  function getMissionItemBlockReason(itemId) {
    if (!S.state || !S.state.mission || !S.state.mission.active) {
      return { blocked: false };
    }
    var itemDef = S.ITEMS ? S.ITEMS[itemId] : null;
    if (!itemDef) {
      return { blocked: false };
    }
    var weather = S.state.mission.weather;
    var pid = S.state.mission.planetId || (S.state.player && S.state.player.planetId) || 'earth';
    if (weather && weather.id) {
      var banned = getWeatherBannedItems(weather.id, pid);
      if (banned.indexOf(itemId) !== -1) {
        return {
          blocked: true,
          reason: 'weather_ban',
          weatherName: weather.name || weather.id
        };
      }
    }
    if (typeof S.hasActiveStatus === 'function' && S.hasActiveStatus('geomagnetismo')) {
      var geoDef = typeof S.getStatusDef === 'function' ? S.getStatusDef('geomagnetismo') : null;
      var gParams = (geoDef && geoDef.planetParams && geoDef.planetParams[pid]) || { blockedMinWeight: 10 };
      var minW = S.toWeightTenths(gParams.blockedMinWeight);
      if (S.toWeightTenths(itemDef.weight) >= minW) {
        return {
          blocked: true,
          reason: 'geomagnetismo'
        };
      }
    }
    return { blocked: false };
  }

  // --- Centro Meteorologico ---

  function getActiveWeatherResearchCooldown() {
    var map = (S.state && S.state.weatherResearch) || {};
    var now = Date.now();
    var maxReadyAt = 0;
    var activeWeatherId = null;
    var key, rec, readyAt;
    for (key in map) {
      if (Object.prototype.hasOwnProperty.call(map, key)) {
        rec = map[key];
        readyAt = rec ? Math.max(0, S.toInt(rec.nextReadyAt, 0)) : 0;
        if (readyAt > now && readyAt > maxReadyAt) {
          maxReadyAt = readyAt;
          activeWeatherId = key;
        }
      }
    }
    var remainingSec = maxReadyAt > now ? Math.ceil((maxReadyAt - now) / 1000) : 0;
    return {
      active: remainingSec > 0,
      weatherId: activeWeatherId,
      nextReadyAt: maxReadyAt,
      remainingSec: remainingSec
    };
  }

  function performWeatherResearch(weatherId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    var def = getWeatherDef(weatherId);
    if (!def) {
      return { ok: false, message: 'Condizione meteo non valida.' };
    }
    var st = getWeatherResearchState(weatherId);
    if (!st.analyzed) {
      return { ok: false, message: 'Analizza prima questo meteo usando un Pallone Sonda Aerostatico.' };
    }
    if (st.completed) {
      return { ok: false, message: 'Ricerca già completata per ' + def.name + '.' };
    }
    var activeCd = getActiveWeatherResearchCooldown();
    if (activeCd.active) {
      return { ok: false, message: 'Ricerca in ricarica: attendi ' + S.formatDuration(activeCd.remainingSec) + '.' };
    }
    if (!S.state.weatherResearch || typeof S.state.weatherResearch !== 'object') {
      S.state.weatherResearch = {};
    }
    var cur = S.state.weatherResearch[weatherId] || { count: 0, nextReadyAt: 0, rewardClaimed: false };
    cur.count = Math.min(st.target, Math.max(0, S.toInt(cur.count, 0)) + 1);
    if (cur.count < st.target) {
      cur.nextReadyAt = Date.now() + Math.max(1, S.toInt(def.researchCooldownMin, 15)) * 60 * 1000;
    } else {
      cur.nextReadyAt = 0;
    }
    S.state.weatherResearch[weatherId] = cur;
    if (S.state.stats) {
      S.state.stats.weatherResearches = Math.max(0, S.toInt(S.state.stats.weatherResearches, 0)) + 1;
    }
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('weather_research');
    }
    return {
      ok: true,
      completed: cur.count >= st.target,
      message: cur.count >= st.target
        ? 'Ricerca completata per ' + def.name + '! Parametri e premio sbloccati.'
        : 'Ricerca ' + cur.count + '/' + st.target + ' completata per ' + def.name + '.'
    };
  }

  function claimWeatherReward(weatherId, planetId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    var def = getWeatherDef(weatherId);
    if (!def) {
      return { ok: false, message: 'Condizione meteo non valida.' };
    }
    var st = getWeatherResearchState(weatherId);
    if (!st.completed) {
      return { ok: false, message: 'Completa prima tutte le ricerche richieste.' };
    }
    if (st.rewardClaimed) {
      return { ok: false, message: 'Premio già riscattato.' };
    }
    var pid = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    var wh = ensureWarehouse(pid);
    var reward = def.researchReward || {};
    var credits = Math.max(0, S.toInt(reward.credits, 0));
    var liquids = Math.max(0, S.toInt(reward.liquids, 0));
    if (credits > 0) {
      S.state.player.credits += credits;
      S.state.stats.creditsEarned += credits;
    }
    if (liquids > 0) {
      S.state.player.liquids += liquids;
      S.state.stats.liquidsEarned += liquids;
    }
    var items = Array.isArray(reward.items) ? reward.items : [];
    var i, entry;
    for (i = 0; i < items.length; i += 1) {
      entry = items[i];
      if (entry && entry.id && S.ITEMS && S.ITEMS[entry.id]) {
        S.addItemToMap(wh.items, entry.id, Math.max(1, S.toInt(entry.qty, 1)));
      }
    }
    var unlocks = Array.isArray(reward.unlocks) ? reward.unlocks : [];
    for (i = 0; i < unlocks.length; i += 1) {
      entry = unlocks[i];
      if (!entry) {
        continue;
      }
      if (entry.type === 'location' && entry.flag) {
        if (!S.state.storyFlags || typeof S.state.storyFlags !== 'object') {
          S.state.storyFlags = {};
        }
        S.state.storyFlags[entry.flag] = true;
      } else if (entry.type === 'recipe' && entry.recipeId) {
        if (!Array.isArray(S.state.unlockedRecipes)) {
          S.state.unlockedRecipes = [];
        }
        if (S.state.unlockedRecipes.indexOf(entry.recipeId) === -1) {
          S.state.unlockedRecipes.push(entry.recipeId);
        }
      }
    }
    S.state.weatherResearch[weatherId].rewardClaimed = true;
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('weather_reward');
    }
    return {
      ok: true,
      message: 'Premio ricerca di ' + def.name + ' depositato nel Magazzino!'
    };
  }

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

  function getWarehouseItemsWeight(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var wh = ensureWarehouse(pid);
    var itemsTenths = S.toWeightTenths(typeof S.getItemsWeight === 'function' ? S.getItemsWeight(wh.items) : 0);
    return S.fromWeightTenths(itemsTenths);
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
    if (!def) {
      return false;
    }
    var src = getZoneContainer(fromZone, planetId);
    if (!src || S.toInt(src.items && src.items[itemId], 0) <= 0) {
      return false;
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
    if (toZone === 'warehouse' && isWarehouseOverflow(planetId)) {
      return { ok: false, message: 'Magazzino in overflow: puoi solo ritirare finché il peso non rientra nel limite.' };
    }
    var src = getZoneContainer(fromZone, planetId);
    var dst = getZoneContainer(toZone, planetId);
    var avail = Math.max(0, S.toInt(src.items && src.items[itemId], 0));
    if (avail <= 0) {
      return { ok: false, message: 'Oggetto non disponibile nella sorgente.' };
    }
    var wanted = qty === 'all' ? avail : Math.max(1, S.toInt(qty, 1));
    var defTenths = S.toWeightTenths(def.weight);
    var freeTenths = getZoneFreeTenths(toZone, planetId);
    var maxFit = defTenths === 0 ? avail : Math.floor(freeTenths / defTenths);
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
      cgFreed += S.toWeightTenths(S.ITEMS[k].weight) * fromZoneCount.cargo[k];
    }
    var canBp = (S.toWeightTenths(S.getBackpackFreeWeight()) + bpFreed) >= outTenths;
    var canCg = (S.toWeightTenths(S.getCargoFreeWeight()) + cgFreed) >= outTenths;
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

  S.getWeatherDef = getWeatherDef;
  S.getAllWeathers = getAllWeathers;
  S.rollMissionWeather = rollMissionWeather;
  S.getWeatherBannedItems = getWeatherBannedItems;
  S.getEffectiveWeatherErosion = getEffectiveWeatherErosion;
  S.isWeatherDiscovered = isWeatherDiscovered;
  S.markWeatherDiscovered = markWeatherDiscovered;
  S.isWeatherAnalyzed = isWeatherAnalyzed;
  S.getWeatherResearchState = getWeatherResearchState;
  S.getActiveWeatherResearchCooldown = getActiveWeatherResearchCooldown;
  S.isWeatherResearchComplete = isWeatherResearchComplete;
  S.getSavedWeatherReport = getSavedWeatherReport;
  S.getMissionItemBlockReason = getMissionItemBlockReason;
  S.performWeatherResearch = performWeatherResearch;
  S.claimWeatherReward = claimWeatherReward;
  S.ensureWarehouse = ensureWarehouse;
  S.getWarehouseServiceRemainingSec = getWarehouseServiceRemainingSec;
  S.isWarehouseServiceActive = isWarehouseServiceActive;
  S.activateWarehouseService = activateWarehouseService;
  S.getWarehouseMaxWeight = getWarehouseMaxWeight;
  S.getWarehouseItemsWeight = getWarehouseItemsWeight;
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
