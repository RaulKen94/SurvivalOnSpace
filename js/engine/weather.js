// js/engine/weather.js — Logica Meteo e Centro Ricerca Meteo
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
    var researchUnavailable = Boolean(def && def.researchUnavailable);
    var target = researchUnavailable ? 0 : (def ? Math.max(1, S.toInt(def.researchDifficulty, 1)) : 1);
    var map = (S.state && S.state.weatherResearch) || {};
    var rec = map[weatherId] || { count: 0, nextReadyAt: 0, rewardClaimed: false };
    var count = Math.max(0, S.toInt(rec.count, 0));
    var nextReadyAt = Math.max(0, S.toInt(rec.nextReadyAt, 0));
    var now = Date.now();
    var remainingSec = nextReadyAt > now ? Math.ceil((nextReadyAt - now) / 1000) : 0;
    var completed = researchUnavailable ? false : (count >= target);
    var rewardClaimed = Boolean(rec.rewardClaimed);
    return {
      weatherId: weatherId,
      discovered: isWeatherDiscovered(weatherId),
      analyzed: isWeatherAnalyzed(weatherId),
      researchUnavailable: researchUnavailable,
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
    if (typeof S.getActiveBlockedItemMinWeight === 'function') {
      var blockInfo = S.getActiveBlockedItemMinWeight(pid);
      if (blockInfo && S.toWeightTenths(itemDef.weight) >= blockInfo.minWeightTenths) {
        return {
          blocked: true,
          reason: blockInfo.statusId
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
    if (def.researchUnavailable) {
      return { ok: false, message: 'Ricerca non ancora disponibile per ' + def.name + '.' };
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
    cur.nextReadyAt = Date.now() + Math.max(1, S.toInt(def.researchCooldownMin, 15)) * 60 * 1000;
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
    if (def.researchUnavailable) {
      return { ok: false, message: 'Premio ricerca non ancora disponibile per ' + def.name + '.' };
    }
    var st = getWeatherResearchState(weatherId);
    if (!st.completed) {
      return { ok: false, message: 'Completa prima tutte le ricerche richieste.' };
    }
    if (st.rewardClaimed) {
      return { ok: false, message: 'Premio già riscattato.' };
    }
    var pid = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    var wh = S.ensureWarehouse(pid);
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
})();
