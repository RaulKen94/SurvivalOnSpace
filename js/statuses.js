// js/statuses.js — Catalogo Status, gestione 10 slot indipendenti (1:1), Cleanse ed effetti
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var STATUSES = {
    al_rifugio: {
      id: 'al_rifugio',
      name: 'Al rifugio',
      type: 'trigger',
      duration: 2,
      iconPath: 'assets/status/al_rifugio.png',
      zoomIconPath: 'assets/status/hd/al_rifugio.jpg',
      description: 'Ad ogni turno ripristina da 1 a 3 punti Scudo, aumenta del 20% la probabilità di missare il prossimo colpo e conferisce il 20% di possibilità di individuare fino a 3 oggetti già sbloccati della missione (con drop ≥ 10%).'
    },
    aria_tossica: {
      id: 'aria_tossica',
      name: 'Aria Tossica',
      type: 'trigger',
      duration: 2,
      iconPath: 'assets/status/aria_tossica.png',
      zoomIconPath: 'assets/status/hd/aria_tossica.jpg',
      planetParams: {
        earth: { hpPct: 2, minDmg: 2 }
      },
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { hpPct: 2, minDmg: 2 };
        return 'Ad ogni turno infligge danno puro pari al ' + params.hpPct + '% della Vita massima (minimo ' + params.minDmg + ' punti Vita). Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    effervescenza: {
      id: 'effervescenza',
      name: 'Effervescenza',
      type: 'passive',
      duration: 6,
      iconPath: 'assets/status/effervescenza.png',
      zoomIconPath: 'assets/status/hd/effervescenza.jpg',
      description: 'Finché questo status è attivo non puoi assumere altre sostanze effervescenti.'
    },
    equipaggiamento_disciolto: {
      id: 'equipaggiamento_disciolto',
      name: 'Equipaggiamento Disciolto',
      type: 'trigger',
      duration: 1,
      iconPath: 'assets/status/equipaggiamento_disciolto.png',
      zoomIconPath: 'assets/status/hd/equipaggiamento_disciolto.jpg',
      description: 'Ad ogni turno si subisce un deterioramento della durabilità degli equipaggiamenti. Per il Casco (-5) o la Tuta (da -3 a -6) o il Fucile (da -5 a -10) con uguale probabilità di subire tale perdita; il Fucile subisce sempre un contraccolpo (-2).'
    },
    fumarie_di_vapore: {
      id: 'fumarie_di_vapore',
      name: 'Fumarie di Vapore',
      type: 'passive',
      duration: 2,
      iconPath: 'assets/status/fumarie_di_vapore.png',
      zoomIconPath: 'assets/status/hd/fumarie_di_vapore.jpg',
      missBonusPermille: 330,
      description: 'Finché questo status è attivo aumenta la probabilità di missare un colpo del 33%.'
    },
    geomagnetismo: {
      id: 'geomagnetismo',
      name: 'Geomagnetismo',
      type: 'passive',
      duration: 2,
      iconPath: 'assets/status/geomagnetismo.png',
      zoomIconPath: 'assets/status/hd/geomagnetismo.jpg',
      planetParams: {
        earth: { shieldPenalty: 2, blockedMinWeight: 10 }
      },
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { shieldPenalty: 2, blockedMinWeight: 10 };
        return 'Finché questo status è attivo non è possibile usare gli oggetti con peso >= ' + params.blockedMinWeight + ' pt. e riduce il ripristino di 🛡️ di ' + params.shieldPenalty + ' punti. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    instabilita_molecolare: {
      id: 'instabilita_molecolare',
      name: 'Instabilità Molecolare',
      type: 'passive',
      duration: 1,
      iconPath: 'assets/status/instabilita_molecolare.png',
      zoomIconPath: 'assets/status/hd/instabilita_molecolare.jpg',
      planetParams: {
        earth: { minPenalty: 4, maxPenalty: 6 }
      },
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { minPenalty: 4, maxPenalty: 6 };
        return 'Finché questo status è attivo, ad ogni tentativo di ripristino di ❤️ e 🛡️ riduce di un valore casuale tra ' + params.minPenalty + ' e ' + params.maxPenalty + ' punti tale ripristino. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    interferenza_radio: {
      id: 'interferenza_radio',
      name: 'Interferenza Radio',
      type: 'trigger',
      duration: 3,
      iconPath: 'assets/status/interferenza_radio.png',
      zoomIconPath: 'assets/status/hd/interferenza_radio.jpg',
      planetParams: {
        earth: { shieldLoss: 2 }
      },
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { shieldLoss: 2 };
        return 'Ad ogni turno perdi ' + params.shieldLoss + ' punti 🛡️. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    lustrascarpe: {
      id: 'lustrascarpe',
      name: 'Lustrascarpe',
      type: 'passive',
      duration: 99,
      iconPath: 'assets/status/lustrascarpe.png',
      zoomIconPath: 'assets/status/hd/lustrascarpe.jpg',
      description: 'Finché questo status è attivo, al prossimo ingresso in una location con costo in {{dd}} degli Stivali non ricevi alcun deterioramento degli Stivali.'
    },
    pallone_sonda_aerostatico: {
      id: 'pallone_sonda_aerostatico',
      name: 'Pallone Sonda Aerostatico',
      type: 'expiry',
      duration: 20,
      iconPath: 'assets/status/pallone_sonda_aerostatico.png',
      zoomIconPath: 'assets/status/hd/pallone_sonda_aerostatico.jpg',
      description: 'Alla scadenza apre il Riepilogo Meteo relativo alla zona di attivazione, archiviando i dati per consultazione futura nel Centro Meteorologico.'
    },
    riposato: {
      id: 'riposato',
      name: 'Riposato',
      type: 'expiry',
      duration: 9999,
      iconPath: 'assets/status/riposato.png',
      zoomIconPath: 'assets/status/hd/riposato.jpg',
      healPct: 35,
      description: 'Alla scadenza ripristina il 35% della Vita massima.'
    },
    spray_ristorativo: {
      id: 'spray_ristorativo',
      name: 'Spray Ristorativo',
      type: 'trigger',
      duration: 9,
      iconPath: 'assets/status/spray_ristorativo.png',
      zoomIconPath: 'assets/status/hd/spray_ristorativo.jpg',
      missBonusPermille: 20,
      description: 'Ad ogni turno ripristina da 1 a 2 {{dd}} al Casco, da 1 a 2 {{dd}} alla Tuta e da 1 a 2 {{dd}} al Fucile. Aumenta la probabilità di missare un colpo del 2% per il turno in corso.'
    },
    nemico_individuato: {
      id: 'nemico_individuato',
      name: 'Nemico Individuato',
      type: 'expiry',
      duration: 3,
      sourceCategory: 'mutant',
      sourceAlienId: 'finder',
      iconPath: 'assets/status/nemico_individuato.png',
      zoomIconPath: 'assets/status/hd/nemico_individuato.jpg',
      planetParams: {
        earth: {
          3: { min: 1, max: 3 },
          4: { min: 3, max: 5 },
          default: { min: 1, max: 3 }
        }
      },
      getDescription: function (planetId, difficulty) {
        var pid = planetId || 'earth';
        var pCfg = (this.planetParams && this.planetParams[pid]) || this.planetParams.earth;
        var diff = difficulty !== undefined && difficulty !== null
          ? S.toInt(difficulty, 0)
          : (S.state && S.state.mission && S.state.mission.active ? S.toInt(S.state.mission.selectedDifficulty, 0) : 0);
        if (diff > 0 && pCfg[diff]) {
          var r = pCfg[diff];
          return 'Alla scadenza aggiunge da ' + r.min + ' a ' + r.max + ' alieni da affrontare alla missione corrente. Se non si è in missione non succede nulla. Valore legato al corpo celeste in cui ci si trova.';
        }
        return 'Alla scadenza aggiunge da ' + pCfg[3].min + ' a ' + pCfg[3].max + ' alieni (Difficoltà 3) o da ' + pCfg[4].min + ' a ' + pCfg[4].max + ' alieni (Difficoltà 4) da affrontare alla missione corrente. Se non si è in missione non succede nulla. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    fuoco_di_copertura_laterale: {
      id: 'fuoco_di_copertura_laterale',
      name: 'Fuoco di copertura laterale',
      type: 'trigger',
      duration: 3,
      sourceCategory: 'mutant',
      sourceAlienId: 'hunter',
      iconPath: 'assets/status/fuoco_di_copertura_laterale.png',
      zoomIconPath: 'assets/status/hd/fuoco_di_copertura_laterale.jpg',
      description: 'Ad ogni turno perdi 1 punto ❤️ se non possiedi alcun punto 🛡️.'
    },
    agganciato: {
      id: 'agganciato',
      name: 'Agganciato',
      type: 'passive',
      duration: 5,
      sourceCategory: 'mutant',
      sourceAlienId: 'hunter',
      iconPath: 'assets/status/agganciato.png',
      zoomIconPath: 'assets/status/hd/agganciato.jpg',
      pureDamageOnItemUse: 10,
      description: 'Finché questo status è attivo, dopo aver utilizzato un qualsiasi oggetto e applicato i suoi effetti, se questo status è ancora attivo subisci 10 danni puri.'
    },
    odore_di_zolfo: {
      id: 'odore_di_zolfo',
      name: 'Odore di Zolfo',
      type: 'passive',
      duration: 6,
      sourceCategory: 'mutant',
      sourceAlienId: 'hunter',
      iconPath: 'assets/status/odore_di_zolfo.png',
      zoomIconPath: 'assets/status/hd/odore_di_zolfo.jpg',
      missBonusPermille: 60,
      mutantSpawnBonusPct: 6,
      description: 'Finché questo status è attivo aumenta la probabilità di spawnare alieni mutati del 6% per ciascuno e aumenta la probabilità di missare un colpo del 6%.'
    }
  };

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
