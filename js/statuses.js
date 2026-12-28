// js/statuses.js — Catalogo Status, gestione 10 slot indipendenti (1:1), Cleanse ed effetti
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var STATUSES = S.STATUSES || {};

  function getStatusDef(statusId) {
    return statusId && STATUSES[statusId] ? STATUSES[statusId] : null;
  }

  function getAllStatuses() {
    var keys = Object.keys(STATUSES);
    var list = [];
    var i;
    for (i = 0; i < keys.length; i += 1) {
      list.push(STATUSES[keys[i]]);
    }
    return list;
  }

  function getStatusTypeMeta(typeId) {
    var types = S.STATUS_TYPES || {};
    if (types[typeId]) {
      return types[typeId];
    }
    return { id: typeId || 'passive', icon: '🈂️', label: 'Passivo' };
  }

  function getStatusDescription(statusId, planetId, difficulty) {
    var def = getStatusDef(statusId);
    if (!def) {
      return '';
    }
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    if (typeof def.getDescription === 'function') {
      return def.getDescription(pid, difficulty);
    }
    return def.description || '';
  }

  function ensureStatusSlots() {
    var maxSlots = S.toInt(S.MAX_STATUS_SLOTS, 10);
    if (!S.state) {
      return S.createEmptyStatusSlots ? S.createEmptyStatusSlots() : [];
    }
    if (!Array.isArray(S.state.statuses)) {
      S.state.statuses = [];
    }
    while (S.state.statuses.length < maxSlots) {
      S.state.statuses.push(null);
    }
    if (S.state.statuses.length > maxSlots) {
      S.state.statuses.length = maxSlots;
    }
    return S.state.statuses;
  }

  function getStatusSlots() {
    return ensureStatusSlots();
  }

  function findStatusSlotIndex(statusId) {
    var slots = ensureStatusSlots();
    var i;
    for (i = 0; i < slots.length; i += 1) {
      if (slots[i] && slots[i].id === statusId) {
        return i;
      }
    }
    return -1;
  }

  function hasActiveStatus(statusId) {
    return findStatusSlotIndex(statusId) !== -1;
  }

  function isStatusDiscovered(statusId) {
    var list = (S.state && S.state.discoveredStatuses) || [];
    return list.indexOf(statusId) !== -1;
  }

  function markStatusDiscovered(statusId) {
    if (!S.state) {
      return;
    }
    if (!Array.isArray(S.state.discoveredStatuses)) {
      S.state.discoveredStatuses = [];
    }
    if (S.state.discoveredStatuses.indexOf(statusId) === -1) {
      S.state.discoveredStatuses.push(statusId);
    }
  }

  function computeModifiedHeal(rawAmount) {
    var amt = Math.max(0, S.toInt(rawAmount, 0));
    if (amt <= 0) {
      return 0;
    }
    if (hasActiveStatus('instabilita_molecolare')) {
      var def = getStatusDef('instabilita_molecolare');
      var pid = (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
      var params = (def && def.planetParams && def.planetParams[pid]) || { minPenalty: 4, maxPenalty: 6 };
      var penalty = S.randomInt(params.minPenalty, params.maxPenalty);
      amt = Math.max(0, amt - penalty);
    }
    return amt;
  }

  function computeModifiedShield(rawAmount) {
    var amt = Math.max(0, S.toInt(rawAmount, 0));
    if (amt <= 0) {
      return 0;
    }
    var pid = (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    if (hasActiveStatus('geomagnetismo')) {
      var geoDef = getStatusDef('geomagnetismo');
      var gParams = (geoDef && geoDef.planetParams && geoDef.planetParams[pid]) || { shieldPenalty: 2, blockedMinWeight: 10 };
      amt = Math.max(0, amt - Math.max(0, S.toInt(gParams.shieldPenalty, 2)));
    }
    if (amt > 0 && hasActiveStatus('instabilita_molecolare')) {
      var instDef = getStatusDef('instabilita_molecolare');
      var iParams = (instDef && instDef.planetParams && instDef.planetParams[pid]) || { minPenalty: 4, maxPenalty: 6 };
      var instCut = S.randomInt(iParams.minPenalty, iParams.maxPenalty);
      amt = Math.max(0, amt - instCut);
    }
    return amt;
  }

  function canConsumeEffervescent() {
    return !hasActiveStatus('effervescenza');
  }

  function triggerExpiryStatusEffect(entry, def, opts) {
    if (!entry || !def || def.type !== 'expiry') {
      return;
    }
    if (def.id === 'nemico_individuato') {
      var reason = (opts && opts.reason) || '';
      if (reason === 'death' || reason === 'escape' || reason === 'complete') {
        return;
      }
      if (!S.state || !S.state.mission || !S.state.mission.active) {
        return;
      }
      var nPid = S.state.mission.planetId || (S.state.player && S.state.player.planetId) || 'earth';
      var nDiff = S.toInt(S.state.mission.selectedDifficulty, 3);
      var pCfg = (def.planetParams && def.planetParams[nPid]) || (def.planetParams && def.planetParams.earth) || {};
      var range = pCfg[nDiff] || pCfg.default || { min: 1, max: 3 };
      var added = S.randomInt(range.min, range.max);
      if (added > 0 && typeof S.addCreepsToActiveMission === 'function') {
        S.addCreepsToActiveMission(added);
      }
      return;
    }
    if (def.id === 'riposato') {
      var lv = S.getLevelData(S.state.player.level);
      var rawHeal = Math.max(1, Math.round((lv.maxHp * S.toInt(def.healPct, 35)) / 100));
      var effectiveHeal = computeModifiedHeal(rawHeal);
      if (effectiveHeal > 0) {
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effectiveHeal);
      }
      return;
    }

    if (def.id === 'pallone_sonda_aerostatico') {
      var meta = entry.meta && typeof entry.meta === 'object' ? entry.meta : {};
      var weatherId = meta.weatherId ? String(meta.weatherId) : '';
      var wPlanetId = meta.planetId || S.state.player.planetId || 'earth';
      var wPlanetName = meta.planetName || (S.getPlanet && S.getPlanet(wPlanetId).name) || 'Terra';
      var wSummary = meta.weatherSummary || 'Rilevamento completato. Consulta il Centro Meteorologico per approfondire le ricerche.';
      var wName = meta.weatherName || 'Nessuna condizione meteorologica rilevata';
      if (weatherId) {
        if (typeof S.markWeatherDiscovered === 'function') {
          S.markWeatherDiscovered(weatherId);
        }
        if (!Array.isArray(S.state.analyzedWeathers)) {
          S.state.analyzedWeathers = [];
        }
        if (S.state.analyzedWeathers.indexOf(weatherId) === -1) {
          S.state.analyzedWeathers.push(weatherId);
        }
        if (!S.state.weatherReports || typeof S.state.weatherReports !== 'object') {
          S.state.weatherReports = {};
        }
        S.state.weatherReports[wPlanetId + ':' + weatherId] = {
          planetId: wPlanetId,
          planetName: wPlanetName,
          difficulty: S.toInt(meta.difficulty, 0),
          weatherId: weatherId,
          weatherName: wName,
          weatherSummary: wSummary,
          recordedAt: Date.now()
        };
      }
      if (S.uiState) {
        if (!Array.isArray(S.uiState.pendingCleanseModals)) {
          S.uiState.pendingCleanseModals = [];
        }
        S.uiState.pendingCleanseModals.push({
          kind: 'weather_recap',
          data: {
            planetId: wPlanetId,
            planetName: wPlanetName,
            difficulty: S.toInt(meta.difficulty, 0),
            weatherId: weatherId || null,
            weatherName: wName,
            weatherSummary: wSummary
          }
        });
      }
    }
  }

  // Rimuove uno status da uno slot specifico (1..10 su base 0..9) attivando eventuali effetti Scadenza
  function cleanseStatusSlot(slotIndex, opts) {
    var slots = ensureStatusSlots();
    var idx = S.toInt(slotIndex, -1);
    if (idx < 0 || idx >= slots.length) {
      return { ok: false, message: 'Slot status non valido.' };
    }
    var entry = slots[idx];
    if (!entry) {
      return { ok: false, message: 'Nessuno status attivo in questa posizione.' };
    }
    slots[idx] = null;
    var def = getStatusDef(entry.id);
    if (def && def.type === 'expiry') {
      triggerExpiryStatusEffect(entry, def, opts);
    }
    if (!(opts && opts.silent)) {
      S.notifyUI();
    }
    return { ok: true, id: entry.id, slotIndex: idx };
  }

  function cleanseAllStatuses(opts) {
    var slots = ensureStatusSlots();
    var count = 0;
    var i;
    for (i = 0; i < slots.length; i += 1) {
      if (slots[i]) {
        cleanseStatusSlot(i, {
          reason: (opts && opts.reason) || 'cleanse_all',
          silent: true
        });
        count += 1;
      }
    }
    if (count > 0 && !(opts && opts.silent)) {
      S.notifyUI();
    }
    return { ok: true, count: count };
  }

  // Applica uno status rispettando la regola 1:1 (se già attivo, prima cleansa poi inserisce nello slot libero più a sinistra; se tutti i 10 slot sono pieni ne cleansa 1 a caso)
  function addStatus(statusId, opts) {
    var def = getStatusDef(statusId);
    if (!def) {
      return { ok: false, message: 'Status non valido.' };
    }
    var slots = ensureStatusSlots();
    var existingIdx = findStatusSlotIndex(statusId);
    if (existingIdx !== -1) {
      cleanseStatusSlot(existingIdx, { reason: 'replace', silent: true });
    }

    var targetIdx = -1;
    var i;
    for (i = 0; i < slots.length; i += 1) {
      if (!slots[i]) {
        targetIdx = i;
        break;
      }
    }
    var displacedId = null;
    if (targetIdx === -1) {
      var victimIdx = S.randomInt(0, slots.length - 1);
      displacedId = slots[victimIdx] ? slots[victimIdx].id : null;
      cleanseStatusSlot(victimIdx, { reason: 'overflow', silent: true });
      targetIdx = victimIdx;
    }

    var metaCopy = {};
    if (opts && opts.meta && typeof opts.meta === 'object') {
      var k;
      for (k in opts.meta) {
        if (Object.prototype.hasOwnProperty.call(opts.meta, k)) {
          metaCopy[k] = opts.meta[k];
        }
      }
    }

    slots[targetIdx] = {
      id: def.id,
      remainingTurns: Math.max(1, S.toInt(opts && opts.duration !== undefined ? opts.duration : def.duration, def.duration)),
      meta: metaCopy
    };

    markStatusDiscovered(def.id);
    if (S.state && S.state.stats) {
      S.state.stats.statusesObtained = Math.max(0, S.toInt(S.state.stats.statusesObtained, 0)) + 1;
    }

    if (!(opts && opts.silent)) {
      S.notifyUI();
    }
    return {
      ok: true,
      id: def.id,
      slotIndex: targetIdx,
      replaced: existingIdx !== -1,
      displacedId: displacedId
    };
  }

  function getAnalyzedWeatherCount() {
    var list = (S.state && S.state.analyzedWeathers) || [];
    return list.length;
  }

  function getTotalDifficultyScore() {
    var won = (S.state && S.state.stats && S.state.stats.missionsWon) || {};
    var total = 0;
    var d;
    for (d = 1; d <= 4; d += 1) {
      total += d * Math.max(0, S.toInt(won[d], 0));
    }
    return total;
  }

  S.STATUSES = STATUSES;
  S.getStatusDef = getStatusDef;
  S.getAllStatuses = getAllStatuses;
  S.getStatusTypeMeta = getStatusTypeMeta;
  S.getStatusDescription = getStatusDescription;
  S.ensureStatusSlots = ensureStatusSlots;
  S.getStatusSlots = getStatusSlots;
  S.findStatusSlotIndex = findStatusSlotIndex;
  S.hasActiveStatus = hasActiveStatus;
  S.isStatusDiscovered = isStatusDiscovered;
  S.addStatus = addStatus;
  S.cleanseStatusSlot = cleanseStatusSlot;
  S.cleanseAllStatuses = cleanseAllStatuses;
  S.computeModifiedHeal = computeModifiedHeal;
  S.computeModifiedShield = computeModifiedShield;
  S.canConsumeEffervescent = canConsumeEffervescent;
  S.getAnalyzedWeatherCount = getAnalyzedWeatherCount;
  S.getTotalDifficultyScore = getTotalDifficultyScore;
})();
