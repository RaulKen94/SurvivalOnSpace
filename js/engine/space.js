// js/engine/space.js — Carburante giornaliero, Moduli Nave Spaziale, Quest Robert e Traversate Spaziali
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var ROBERT_IMPLANT_CREDITS = 3500;
  var ROBERT_REQUIRED_PARTS = {
    parti_meccaniche: 10,
    parti_elettroniche: 10
  };

  function ensureShipSystems() {
    if (!S.state) {
      return { propulsor: 1, hull: 1, tank: 1, scanner: 1 };
    }
    if (!S.state.shipSystems || typeof S.state.shipSystems !== 'object') {
      S.state.shipSystems = { propulsor: 1, hull: 1, tank: 1, scanner: 1 };
    }
    var keys = S.SHIP_SYSTEM_ORDER || ['propulsor', 'hull', 'tank', 'scanner'];
    var i, k;
    for (i = 0; i < keys.length; i += 1) {
      k = keys[i];
      S.state.shipSystems[k] = S.clampInt(S.state.shipSystems[k], 1, 100, 1);
    }
    return S.state.shipSystems;
  }

  function getShipSystemLevel(sysId) {
    var sys = ensureShipSystems();
    return S.clampInt(sys[sysId], 1, 100, 1);
  }

  function getFuelMax() {
    var base = Math.max(1, S.toInt(S.FUEL_DEFAULT_MAX, 100));
    var tankLvl = getShipSystemLevel('tank');
    return tankLvl * base;
  }

  function getPropulsorTimeReductionPct(level) {
    var lvl = level !== undefined ? S.clampInt(level, 1, 100, 1) : getShipSystemLevel('propulsor');
    if (lvl <= 1) {
      return 0;
    }
    return Math.min(50, 1 + (lvl - 2) * 0.5);
  }

  function getEffectiveFlightDurationSec(baseSec) {
    var base = Math.max(1, S.toInt(baseSec, 40));
    var redPct = getPropulsorTimeReductionPct();
    return Math.max(1, Math.round(base * (1 - redPct / 100)));
  }

  function getFuelDateKey() {
    if (typeof S.getSyncedNowDate === 'function') {
      var d = S.getSyncedNowDate();
      var y = d.getFullYear();
      var m = d.getMonth() + 1;
      var day = d.getDate();
      return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    }
    if (typeof S.getLocalDateKey === 'function') {
      return S.getLocalDateKey();
    }
    var now = new Date();
    return now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  }

  function getDailyFuelPrice(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : null;
    var pool = (planet && Array.isArray(planet.fuelPricePool) && planet.fuelPricePool.length)
      ? planet.fuelPricePool
      : [15, 20, 25];
    var todayKey = getFuelDateKey();
    if (!S.state.fuelPrices || typeof S.state.fuelPrices !== 'object') {
      S.state.fuelPrices = {};
    }
    var cur = S.state.fuelPrices[pid];
    if (!cur || cur.dateKey !== todayKey || pool.indexOf(S.toInt(cur.unitPrice, 0)) === -1) {
      var idx = S.randomInt(0, pool.length - 1);
      cur = {
        dateKey: todayKey,
        unitPrice: S.toInt(pool[idx], 15)
      };
      S.state.fuelPrices[pid] = cur;
    }
    return {
      planetId: pid,
      dateKey: cur.dateKey,
      unitPrice: cur.unitPrice,
      pool: pool
    };
  }

  function buyFuel(planetId, requestedUnits) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    if (isSpaceFlightActive()) {
      return { ok: false, message: 'Non disponibile durante una traversata spaziale.' };
    }
    var pid = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    var p = S.state.player;
    var fuelMax = getFuelMax();
    p.fuelMax = fuelMax;
    var curFuel = S.clampInt(p.fuel, 0, fuelMax, 0);
    var missing = Math.max(0, fuelMax - curFuel);
    if (missing <= 0) {
      return { ok: false, message: 'Il serbatoio è già al massimo!' };
    }
    var units = Math.min(missing, Math.max(1, S.toInt(requestedUnits, missing)));
    var priceInfo = getDailyFuelPrice(pid);
    var creditsCost = units * priceInfo.unitPrice;
    var tax = Math.max(0, S.toInt(S.FUEL_TAX_LIQUIDS, 1));
    if (S.toInt(p.credits, 0) < creditsCost) {
      return { ok: false, message: 'Crediti insufficienti (' + S.formatNumber(creditsCost) + ' richiesti).' };
    }
    if (S.toInt(p.liquids, 0) < tax) {
      return { ok: false, message: 'Liquidi Plusvalenti insufficienti (' + S.formatNumber(tax) + '× richiesti).' };
    }
    p.credits -= creditsCost;
    p.liquids -= tax;
    p.fuel = curFuel + units;
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('fuel_refill');
    }
    return {
      ok: true,
      units: units,
      creditsCost: creditsCost,
      tax: tax,
      message: 'Rifornite +' + S.formatNumber(units) + ' unità di Carburante (' + S.formatNumber(p.fuel) + ' / ' + S.formatNumber(fuelMax) + ').'
    };
  }

  function getShipComponentCount(itemId) {
    var cg = (S.state && S.state.cargo && S.state.cargo.items && S.toInt(S.state.cargo.items[itemId], 0)) || 0;
    var bp = (S.state && S.state.backpack && S.state.backpack.items && S.toInt(S.state.backpack.items[itemId], 0)) || 0;
    return Math.max(0, cg) + Math.max(0, bp);
  }

  function consumeShipComponents(itemId, qty) {
    var rem = Math.max(0, S.toInt(qty, 0));
    if (rem <= 0) {
      return;
    }
    var cgAvail = (S.state.cargo.items && S.toInt(S.state.cargo.items[itemId], 0)) || 0;
    var takeCg = Math.min(rem, Math.max(0, cgAvail));
    if (takeCg > 0) {
      S.removeItemFromMap(S.state.cargo.items, itemId, takeCg);
      rem -= takeCg;
    }
    if (rem > 0) {
      var bpAvail = (S.state.backpack.items && S.toInt(S.state.backpack.items[itemId], 0)) || 0;
      var takeBp = Math.min(rem, Math.max(0, bpAvail));
      if (takeBp > 0) {
        S.removeItemFromMap(S.state.backpack.items, itemId, takeBp);
      }
    }
  }

  function getShipSystemUpgradePreview(sysId) {
    var sysDef = S.SHIP_SYSTEMS && S.SHIP_SYSTEMS[sysId] ? S.SHIP_SYSTEMS[sysId] : null;
    if (!sysDef) {
      return null;
    }
    var currentLevel = getShipSystemLevel(sysId);
    var maxLevel = Math.max(1, S.toInt(sysDef.maxLevel, 100));
    var nextLevel = currentLevel < maxLevel ? currentLevel + 1 : null;
    var levelCfg = nextLevel && sysDef.levels ? (sysDef.levels[nextLevel] || null) : null;
    var unlocked = Boolean(!sysDef.disabled && levelCfg && levelCfg.unlocked);
    var comingSoon = Boolean(levelCfg && levelCfg.comingSoon);
    var creditsCost = levelCfg ? Math.max(0, S.toInt(levelCfg.credits, 0)) : 0;
    var comps = [];
    var hasAllComps = true;
    var i, c, owned;
    if (levelCfg && Array.isArray(levelCfg.components)) {
      for (i = 0; i < levelCfg.components.length; i += 1) {
        c = levelCfg.components[i];
        owned = getShipComponentCount(c.itemId);
        if (owned < c.qty) {
          hasAllComps = false;
        }
        comps.push({
          itemId: c.itemId,
          qty: S.toInt(c.qty, 1),
          owned: owned
        });
      }
    }
    var hasCredits = S.toInt(S.state && S.state.player && S.state.player.credits, 0) >= creditsCost;
    return {
      sysDef: sysDef,
      currentLevel: currentLevel,
      nextLevel: nextLevel,
      maxLevel: maxLevel,
      levelCfg: levelCfg,
      unlocked: unlocked,
      comingSoon: comingSoon,
      disabled: Boolean(sysDef.disabled),
      creditsCost: creditsCost,
      components: comps,
      canAfford: Boolean(unlocked && hasCredits && hasAllComps)
    };
  }

  function upgradeShipSystem(sysId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    if (isSpaceFlightActive()) {
      return { ok: false, message: 'Non disponibile durante una traversata spaziale.' };
    }
    var prev = getShipSystemUpgradePreview(sysId);
    if (!prev || !prev.nextLevel) {
      return { ok: false, message: 'Modulo non disponibile.' };
    }
    if (!prev.unlocked) {
      return { ok: false, message: 'Questo potenziamento non è ancora sbloccato.' };
    }
    if (!prev.canAfford) {
      return { ok: false, message: 'Crediti o componenti insufficienti.' };
    }
    S.state.player.credits -= prev.creditsCost;
    var i, c;
    for (i = 0; i < prev.components.length; i += 1) {
      c = prev.components[i];
      consumeShipComponents(c.itemId, c.qty);
    }
    ensureShipSystems();
    S.state.shipSystems[sysId] = prev.nextLevel;
    S.state.player.fuelMax = getFuelMax();
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('ship_system_upgrade');
    }
    return {
      ok: true,
      message: prev.sysDef.icon + ' ' + prev.sysDef.name + ' potenziato al Livello ' + prev.nextLevel + '!'
    };
  }

  function ensureRobertPartsState() {
    if (!S.state.robertPartsDelivered || typeof S.state.robertPartsDelivered !== 'object') {
      S.state.robertPartsDelivered = { parti_meccaniche: 0, parti_elettroniche: 0 };
    }
    S.state.robertPartsDelivered.parti_meccaniche = S.clampInt(S.state.robertPartsDelivered.parti_meccaniche, 0, ROBERT_REQUIRED_PARTS.parti_meccaniche, 0);
    S.state.robertPartsDelivered.parti_elettroniche = S.clampInt(S.state.robertPartsDelivered.parti_elettroniche, 0, ROBERT_REQUIRED_PARTS.parti_elettroniche, 0);
    return S.state.robertPartsDelivered;
  }

  function getRobertQuestState() {
    var flags = (S.state && S.state.storyFlags) || {};
    var del = ensureRobertPartsState();
    var hasRadio = Boolean(S.state && S.state.backpack && S.state.backpack.items && S.toInt(S.state.backpack.items.ricetrasmittente, 0) > 0);
    var stage = 'implant';
    if (flags.earth_launchpad_unlocked) {
      stage = 'done';
    } else if (flags.earth_robert_radio_implanted || flags.earth_robert_parts_quest) {
      stage = 'parts';
    }
    return {
      stage: stage,
      hasRadio: hasRadio,
      credits: Math.max(0, S.toInt(S.state && S.state.player && S.state.player.credits, 0)),
      implantCost: ROBERT_IMPLANT_CREDITS,
      delivered: {
        parti_meccaniche: del.parti_meccaniche,
        parti_elettroniche: del.parti_elettroniche
      },
      required: {
        parti_meccaniche: ROBERT_REQUIRED_PARTS.parti_meccaniche,
        parti_elettroniche: ROBERT_REQUIRED_PARTS.parti_elettroniche
      },
      owned: {
        parti_meccaniche: getShipComponentCount('parti_meccaniche'),
        parti_elettroniche: getShipComponentCount('parti_elettroniche')
      }
    };
  }

  function acceptRobertRadioImplant() {
    var q = getRobertQuestState();
    if (q.stage !== 'implant') {
      return { ok: false, message: 'Impianto già completato.' };
    }
    if (!q.hasRadio) {
      return { ok: false, message: 'Devi avere la 📟 Ricetrasmittente nello Zaino.' };
    }
    if (q.credits < ROBERT_IMPLANT_CREDITS) {
      return { ok: false, message: 'Crediti insufficienti (' + S.formatNumber(ROBERT_IMPLANT_CREDITS) + ' richiesti).' };
    }
    S.removeItemFromMap(S.state.backpack.items, 'ricetrasmittente', 1);
    S.state.player.credits -= ROBERT_IMPLANT_CREDITS;
    if (!S.state.storyFlags || typeof S.state.storyFlags !== 'object') {
      S.state.storyFlags = {};
    }
    S.state.storyFlags.earth_robert_radio_implanted = true;
    S.state.storyFlags.earth_robert_parts_quest = true;
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('robert_radio_implant');
    }
    return {
      ok: true,
      message: '📟 Ricetrasmittente impiantata! Ora recupera i componenti mancanti per sbloccare il Ponte di lancio.'
    };
  }

  function deliverRobertParts() {
    var q = getRobertQuestState();
    if (q.stage !== 'parts') {
      return { ok: false, message: 'Nessuna consegna richiesta al momento.' };
    }
    var del = ensureRobertPartsState();
    var ids = ['parti_meccaniche', 'parti_elettroniche'];
    var totalGiven = 0;
    var i, id, needed, avail, give;
    for (i = 0; i < ids.length; i += 1) {
      id = ids[i];
      needed = Math.max(0, ROBERT_REQUIRED_PARTS[id] - del[id]);
      if (needed <= 0) {
        continue;
      }
      avail = getShipComponentCount(id);
      give = Math.min(needed, avail);
      if (give > 0) {
        consumeShipComponents(id, give);
        del[id] += give;
        totalGiven += give;
      }
    }
    if (totalGiven <= 0) {
      return { ok: false, message: 'Non hai componenti utili da consegnare (Zaino o Stiva).' };
    }
    var completed = (
      del.parti_meccaniche >= ROBERT_REQUIRED_PARTS.parti_meccaniche &&
      del.parti_elettroniche >= ROBERT_REQUIRED_PARTS.parti_elettroniche
    );
    if (completed) {
      if (!S.state.storyFlags || typeof S.state.storyFlags !== 'object') {
        S.state.storyFlags = {};
      }
      S.state.storyFlags.earth_robert_parts_quest = false;
      S.state.storyFlags.earth_launchpad_unlocked = true;
    }
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('robert_parts_deliver');
    }
    return {
      ok: true,
      completed: completed,
      message: completed
        ? '🚀 Riparazione completata! Ponte di lancio sbloccato!'
        : ('Consegnati +' + S.formatNumber(totalGiven) + ' componenti a Robert.')
    };
  }

  function isSpaceFlightActive() {
    return Boolean(S.state && S.state.spaceFlight && S.state.spaceFlight.toPlanetId);
  }

  function getSpaceFlightStatus() {
    if (!isSpaceFlightActive()) {
      return null;
    }
    var sf = S.state.spaceFlight;
    var now = Date.now();
    var durationMs = Math.max(1000, S.toInt(sf.durationSec, 40) * 1000);
    var remainingMs = Math.max(0, S.toInt(sf.arrivalAt, 0) - now);
    var remainingSec = Math.ceil(remainingMs / 1000);
    var progressPct = S.clampInt(Math.round(((durationMs - remainingMs) * 100) / durationMs), 0, 100, 0);
    return {
      fromPlanetId: sf.fromPlanetId,
      toPlanetId: sf.toPlanetId,
      fromPlanet: typeof S.getPlanet === 'function' ? S.getPlanet(sf.fromPlanetId) : { id: sf.fromPlanetId, name: sf.fromPlanetId, icon: '🌍' },
      toPlanet: typeof S.getPlanet === 'function' ? S.getPlanet(sf.toPlanetId) : { id: sf.toPlanetId, name: sf.toPlanetId, icon: '🌕' },
      durationSec: S.toInt(sf.durationSec, 40),
      remainingSec: remainingSec,
      progressPct: progressPct
    };
  }

  function isLaunchpadUnlocked(planetId) {
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    if (pid !== 'earth') {
      return true;
    }
    return Boolean(S.state && S.state.storyFlags && S.state.storyFlags.earth_launchpad_unlocked);
  }

  function startSpaceFlight(toPlanetId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi decollare durante una missione.' };
    }
    if (isSpaceFlightActive()) {
      return { ok: false, message: 'Traversata spaziale già in corso.' };
    }
    var curPid = (S.state.player && S.state.player.planetId) || 'earth';
    if (!isLaunchpadUnlocked(curPid)) {
      return { ok: false, message: 'Completa prima la richiesta di Robert in 💬 Conversa per sbloccare il Ponte di lancio.' };
    }
    var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(curPid) : null;
    var route = curPlanet && curPlanet.travelRoutes ? curPlanet.travelRoutes[toPlanetId] : null;
    if (!route || !S.PLANETS[toPlanetId]) {
      return { ok: false, message: 'Rotta non disponibile da questo corpo celeste.' };
    }
    var hullLvl = getShipSystemLevel('hull');
    var reqHull = Math.max(1, S.toInt(route.requiredHullLevel, 1));
    if (hullLvl < reqHull) {
      return { ok: false, message: 'Richiede 🚀 Scafo Lv. ' + reqHull + '.' };
    }
    var fuelCost = Math.max(0, S.toInt(route.fuelCost, 50));
    if (S.toInt(S.state.player.fuel, 0) < fuelCost) {
      return { ok: false, message: 'Carburante insufficiente (' + S.formatNumber(fuelCost) + ' unità richieste).' };
    }
    var effSec = getEffectiveFlightDurationSec(route.durationSec);
    var now = Date.now();
    S.state.player.fuel -= fuelCost;
    S.state.spaceFlight = {
      fromPlanetId: curPid,
      toPlanetId: toPlanetId,
      startedAt: now,
      arrivalAt: now + effSec * 1000,
      durationSec: effSec
    };
    S.state.mission.selectedDifficulty = 0;
    S.state.ui.activeTab = 'ship';
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('space_flight_start');
    }
    return {
      ok: true,
      toPlanetId: toPlanetId,
      durationSec: effSec,
      message: '🚀 Decollo verso ' + S.PLANETS[toPlanetId].name + '! Arrivo tra ' + effSec + 's.'
    };
  }

  function checkSpaceFlightArrival() {
    if (!isSpaceFlightActive()) {
      return { arrived: false };
    }
    var sf = S.state.spaceFlight;
    if (Date.now() < S.toInt(sf.arrivalAt, 0)) {
      return { arrived: false };
    }
    var destId = sf.toPlanetId;
    var destPlanet = S.PLANETS[destId] ? S.PLANETS[destId] : S.PLANETS.earth;
    S.state.player.planetId = destPlanet.id;
    if (!Array.isArray(S.state.discoveredPlanets)) {
      S.state.discoveredPlanets = ['earth'];
    }
    if (S.state.discoveredPlanets.indexOf(destPlanet.id) === -1) {
      S.state.discoveredPlanets.push(destPlanet.id);
    }
    S.state.spaceFlight = null;
    S.state.mission.selectedDifficulty = 0;
    return {
      arrived: true,
      planetId: destPlanet.id,
      planetName: destPlanet.name
    };
  }

  S.ROBERT_IMPLANT_CREDITS = ROBERT_IMPLANT_CREDITS;
  S.ROBERT_REQUIRED_PARTS = ROBERT_REQUIRED_PARTS;
  S.ensureShipSystems = ensureShipSystems;
  S.getShipSystemLevel = getShipSystemLevel;
  S.getFuelMax = getFuelMax;
  S.getPropulsorTimeReductionPct = getPropulsorTimeReductionPct;
  S.getEffectiveFlightDurationSec = getEffectiveFlightDurationSec;
  S.getDailyFuelPrice = getDailyFuelPrice;
  S.buyFuel = buyFuel;
  S.getShipComponentCount = getShipComponentCount;
  S.getShipSystemUpgradePreview = getShipSystemUpgradePreview;
  S.upgradeShipSystem = upgradeShipSystem;
  S.getRobertQuestState = getRobertQuestState;
  S.acceptRobertRadioImplant = acceptRobertRadioImplant;
  S.deliverRobertParts = deliverRobertParts;
  S.isSpaceFlightActive = isSpaceFlightActive;
  S.getSpaceFlightStatus = getSpaceFlightStatus;
  S.isLaunchpadUnlocked = isLaunchpadUnlocked;
  S.startSpaceFlight = startSpaceFlight;
  S.checkSpaceFlightArrival = checkSpaceFlightArrival;
})();
