// js/state.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var VALID_TABS = ['map', 'mission', 'ship', 'options'];
  var listeners = [];

  function toInt(val, fallback) {
    var fb = typeof fallback === 'number' && isFinite(fallback) ? Math.trunc(fallback) : 0;
    if (val === null || val === undefined || val === '' || typeof val === 'boolean') {
      return fb;
    }
    var n = Number(val);
    if (!isFinite(n)) {
      return fb;
    }
    return Math.trunc(n);
  }

  function clampInt(val, min, max, fallback) {
    var n = toInt(val, fallback !== undefined ? fallback : min);
    if (n < min) {
      return min;
    }
    if (n > max) {
      return max;
    }
    return n;
  }

  function randomInt(min, max) {
    var lo = toInt(min, 0);
    var hi = toInt(max, lo);
    if (hi < lo) {
      hi = lo;
    }
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }

  function formatNumber(val) {
    var n = toInt(val, 0);
    var sign = n < 0 ? '-' : '';
    var absStr = String(Math.abs(n));
    return sign + absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function toWeightTenths(val) {
    var n = Number(val);
    if (!isFinite(n)) {
      return 0;
    }
    return Math.round(n * 10);
  }

  function fromWeightTenths(tenths) {
    var t = toInt(tenths, 0);
    return t / 10;
  }

  function formatWeight(val) {
    var tenths = toWeightTenths(val);
    var sign = tenths < 0 ? '-' : '';
    var absT = Math.abs(tenths);
    var intPart = Math.floor(absT / 10);
    var decPart = absT % 10;
    if (decPart === 0) {
      return sign + formatNumber(intPart);
    }
    return sign + formatNumber(intPart) + ',' + decPart;
  }

  function formatDuration(totalSeconds) {
    var sec = Math.max(0, toInt(totalSeconds, 0));
    var mins = Math.floor(sec / 60);
    var rem = sec % 60;
    return String(mins).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
  }

  function getLevelData(level) {
    var lvl = clampInt(level, 1, S.MAX_LEVEL, 1);
    return S.LEVEL_THRESHOLDS[lvl - 1] || S.LEVEL_THRESHOLDS[0];
  }

  function getPlanet(planetId) {
    var id = planetId || (S.state && S.state.player ? S.state.player.planetId : 'earth');
    return S.PLANETS[id] || S.PLANETS.earth;
  }

  function makeEquipInstance(uid, modelId, dd) {
    var model = S.EQUIP_MODELS[modelId];
    if (!model) {
      return null;
    }
    var actualDd = dd === undefined || dd === null ? model.maxDd : clampInt(dd, 0, model.maxDd, model.maxDd);
    return {
      uid: String(uid),
      modelId: model.id,
      dd: actualDd
    };
  }

  function formatUid(num) {
    var n = Math.max(1, toInt(num, 1));
    var s = String(n);
    while (s.length < 4) {
      s = '0' + s;
    }
    return 'EQ-' + s;
  }

  function createEmptyStatusSlots() {
    var total = toInt(S.MAX_STATUS_SLOTS, 10);
    var slots = [];
    var i;
    for (i = 0; i < total; i += 1) {
      slots.push(null);
    }
    return slots;
  }

  function createEmptyCutsceneState() {
    return {
      isActive: false,
      currentId: null,
      phase: 'idle',
      queue: [],
      missionSeenIds: []
    };
  }

  function createEmptyMissionState() {
    return {
      active: false,
      selectedDifficulty: 0,
      planetId: null,
      turn: 0,
      aliensTotal: 0,
      aliensLeft: 0,
      completedReady: false,
      expGained: 0,
      shotsFired: 0,
      damageTaken: 0,
      levelsGained: 0,
      statuses: [],
      weather: null,
      turnMissBonusPermille: 0,
      statusBonusDrops: [],
      queue: [],
      horizon: 10,
      creepsReserve: 0,
      nextAlienUid: 1,
      rifleTargetUids: [],
      mutantsKilled: 0,
      lastShot: null
    };
  }

  function createInitialState() {
    var lv1 = getLevelData(1);
    return {
      saveVersion: S.SAVE_VERSION,
      tutorialSeen: false,
      player: {
        name: 'Esploratore',
        level: 1,
        exp: 0,
        hp: lv1.maxHp,
        shield: lv1.maxShield,
        credits: 100,
        liquids: 0,
        fuel: 0,
        fuelMax: S.FUEL_DEFAULT_MAX || 100,
        organics: 0,
        clues: 0,
        passepartout: 0,
        planetId: 'earth'
      },
      ui: {
        activeTab: 'ship'
      },
      mission: createEmptyMissionState(),
      backpack: {
        maxWeight: S.BACKPACK_DEFAULT_WEIGHT,
        ammo: 50,
        items: {
          snack_70g: 2,
          fluido_energizzante: 1
        }
      },
      cargo: {
        maxWeight: S.CARGO_DEFAULT_WEIGHT,
        ammo: 100,
        items: {
          chip_identita: 1
        }
      },
      equipment: {
        nextUid: 5,
        equipped: {
          helmet: makeEquipInstance(formatUid(1), 'helmet_simple', 50),
          suit: makeEquipInstance(formatUid(2), 'suit_simple', 100),
          boots: makeEquipInstance(formatUid(3), 'boots_simple', 15),
          rifle: makeEquipInstance(formatUid(4), 'rifle_simple', 25)
        },
        storage: []
      },
      globalScore: {
        activeKey: null,
        streak: 0
      },
      cooldowns: {
        regenReadyAt: 0,
        supplyReadyAt: 0
      },
      upgrades: {
        cargoLevel: 0
      },
      preferences: {
        lootColumns: 4,
        backpackDragMode: 'all',
        cargoDragMode: 'slider',
        warehouseDragMode: 'all',
        showAmmoSection: false,
        showComponentsSection: false,
        showItemWeights: false,
        lockReorderBackpack: false,
        lockReorderCargo: false,
        lockReorderWarehouse: false,
        combatDefaultShowAmmo: false,
        combatDefaultShowComponents: false,
        combatDefaultShowWeights: false,
        combatAnimationEnabled: true,
        combatDefaultAutoSpeed: 0,
        combatAutoStopHp: 10,
        combatAutoStopMutantRange: 10,
        postMissionTab: 'mission',
        clockFormat: '24h',
        skipRecapRules: {}
      },
      booksUnlocked: [],
      booksOpened: [],
      seenCutscenes: [],
      cutscene: createEmptyCutsceneState(),
      statuses: createEmptyStatusSlots(),
      discoveredStatuses: [],
      discoveredWeathers: [],
      analyzedWeathers: [],
      weatherResearch: {},
      weatherReports: {},
      warehouses: (function () {
        var wh = {};
        var pKeys = S.PLANETS ? Object.keys(S.PLANETS) : ['earth'];
        var pi;
        for (pi = 0; pi < pKeys.length; pi += 1) {
          wh[pKeys[pi]] = { ammo: 0, items: {}, serviceActiveUntil: 0 };
        }
        return wh;
      })(),
      unlockedRecipes: [],
      compounderSlots: {},
      discoveredDrops: {},
      storyFlags: {},
      shipSystems: {
        propulsor: 1,
        hull: 1,
        tank: 1,
        scanner: 1
      },
      spaceFlight: null,
      fuelPrices: {},
      robertPartsDelivered: {
        parti_meccaniche: 0,
        parti_elettroniche: 0
      },
      discoveredPlanets: ['earth'],
      tavern: {
        metNpcs: {},
        facts: {}
      },
      lastMissionRecap: null,
      pendingLoot: null,
      passiveHealNextAt: 0,
      lastPlayedMission: null,
      lastDailyLoginDate: '',
      stats: {
        aliensKilled: 0,
        mutantsKilled: 0,
        bossesDefeated: 0,
        durabilityRestored: 0,
        shotsFired: 0,
        deaths: 0,
        escapes: 0,
        regenUsed: 0,
        suppliesClaimed: 0,
        creditsEarned: 0,
        creditsSpent: 0,
        liquidsEarned: 0,
        organicsEarned: 0,
        organicsSpent: 0,
        cluesEarned: 0,
        statusesObtained: 0,
        weatherResearches: 0,
        locationsVisitedTotal: 0,
        itemsLeftOnGround: 0,
        itemsUsed: 0,
        itemsDiscarded: 0,
        componentsFound: 0,
        locationVisits: (function () {
          var lv = {};
          var lKeys = S.LOCATIONS ? Object.keys(S.LOCATIONS) : [];
          var li;
          for (li = 0; li < lKeys.length; li += 1) {
            lv[lKeys[li]] = 0;
          }
          return lv;
        })(),
        missionsWon: {
          1: 0,
          2: 0,
          3: 0,
          4: 0
        }
      }
    };
  }

  function addItemToMap(map, itemId, qty) {
    var addQty = Math.max(0, toInt(qty, 0));
    if (!map || !S.ITEMS[itemId] || addQty <= 0) {
      return;
    }
    map[itemId] = Math.max(0, toInt(map[itemId], 0)) + addQty;
  }

  function removeItemFromMap(map, itemId, qty) {
    var remQty = Math.max(0, toInt(qty, 0));
    if (!map || remQty <= 0) {
      return 0;
    }
    var cur = Math.max(0, toInt(map[itemId], 0));
    var taken = Math.min(cur, remQty);
    var left = cur - taken;
    if (left > 0) {
      map[itemId] = left;
    } else {
      delete map[itemId];
    }
    return taken;
  }

  function addExp(amount) {
    var add = Math.max(0, toInt(amount, 0));
    if (S.state.player.level >= S.MAX_LEVEL || add <= 0) {
      if (S.state.player.level >= S.MAX_LEVEL) {
        S.state.player.exp = 0;
      }
      return {
        expAdded: 0,
        leveledUp: false,
        levelsGained: 0,
        newLevel: S.state.player.level
      };
    }

    S.state.player.exp += add;
    var levelsGained = 0;

    while (S.state.player.level < S.MAX_LEVEL) {
      var curLv = getLevelData(S.state.player.level);
      if (!curLv.nextExp || S.state.player.exp < curLv.nextExp) {
        break;
      }
      S.state.player.level += 1;
      S.state.player.exp -= curLv.nextExp;
      var newLv = getLevelData(S.state.player.level);
      S.state.player.hp = newLv.maxHp;
      S.state.player.shield = newLv.maxShield;
      levelsGained += 1;
    }

    if (S.state.player.level >= S.MAX_LEVEL) {
      S.state.player.exp = 0;
    }

    return {
      expAdded: add,
      leveledUp: levelsGained > 0,
      levelsGained: levelsGained,
      newLevel: S.state.player.level
    };
  }

  function isMissionUnlocked(planetId, difficulty) {
    var planet = getPlanet(planetId);
    var mission = planet.missions ? planet.missions[String(difficulty)] || planet.missions[difficulty] : null;
    if (!mission) {
      return { unlocked: false, reason: 'Missione non disponibile' };
    }
    var rule = mission.unlock || { type: 'always', label: 'Sempre disponibile' };
    if (rule.type === 'unavailable') {
      return { unlocked: false, reason: rule.label || 'Non disponibile' };
    }
    if (rule.type === 'always') {
      return { unlocked: true, reason: rule.label || 'Sempre disponibile' };
    }
    if (rule.type === 'level') {
      var req = toInt(rule.level, 1);
      var okLevel = S.state.player.level >= req;
      return {
        unlocked: okLevel,
        reason: rule.label || ('Richiede Livello ' + req)
      };
    }
    if (rule.type === 'story') {
      var flag = rule.flag;
      var okStory = Boolean(S.state.storyFlags && S.state.storyFlags[flag]);
      return {
        unlocked: okStory,
        reason: rule.label || 'Sblocca proseguendo nella storyline'
      };
    }
    return { unlocked: false, reason: 'Bloccata' };
  }

  function setActiveTab(tabId) {
    if (VALID_TABS.indexOf(tabId) === -1) {
      return { ok: false, message: 'Scheda non valida.' };
    }
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi cambiare scheda mentre sei in missione.' };
    }
    if (tabId === 'mission' && typeof S.isSpaceFlightActive === 'function' && S.isSpaceFlightActive()) {
      return { ok: false, message: 'Non puoi aprire Missione durante una traversata spaziale.' };
    }
    S.state.ui.activeTab = tabId;
    if (tabId === 'ship') {
      S.state.mission.selectedDifficulty = 0;
    }
    notifyUI();
    return { ok: true };
  }

  function selectMission(difficulty, goToMissionTab) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Completa prima la missione in corso.' };
    }
    var diff = toInt(difficulty, 0);
    if (diff === 0) {
      S.state.mission.selectedDifficulty = 0;
      notifyUI();
      return { ok: true };
    }
    var check = isMissionUnlocked(S.state.player.planetId, diff);
    if (!check.unlocked) {
      return { ok: false, message: check.reason };
    }
    S.state.mission.selectedDifficulty = diff;
    if (goToMissionTab) {
      S.state.ui.activeTab = 'mission';
    }
    notifyUI();
    return { ok: true };
  }

  function cancelSelectedMission(targetTab) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Impossibile annullare una missione già iniziata.' };
    }
    S.state.mission.selectedDifficulty = 0;
    S.state.ui.activeTab = targetTab === 'map' ? 'map' : 'ship';
    notifyUI();
    return { ok: true };
  }

  function getDropSlotKey(planetId, difficulty, entry) {
    var kind = entry && entry.kind ? entry.kind : 'item';
    var id = entry && entry.id ? entry.id : '';
    return String(planetId) + ':' + toInt(difficulty, 0) + ':' + String(kind) + ':' + String(id);
  }

  function isDropDiscovered(planetId, difficulty, entry) {
    if (!entry) {
      return false;
    }
    if (toInt(entry.clueCost, 0) <= 0) {
      return true;
    }
    var key = getDropSlotKey(planetId, difficulty, entry);
    return Boolean(S.state.discoveredDrops && S.state.discoveredDrops[key]);
  }

  function areAllMissionItemDropsDiscovered(planetId, difficulty) {
    var planet = getPlanet(planetId);
    var mission = planet.missions ? planet.missions[String(difficulty)] || planet.missions[difficulty] : null;
    if (!mission || !Array.isArray(mission.dropTable)) {
      return true;
    }
    var i, entry;
    for (i = 0; i < mission.dropTable.length; i += 1) {
      entry = mission.dropTable[i];
      if (entry && entry.kind === 'item' && toInt(entry.clueCost, 0) > 0) {
        if (!isDropDiscovered(planetId, difficulty, entry)) {
          return false;
        }
      }
    }
    return true;
  }

  function unlockMissionDrop(planetId, difficulty, entryIndex) {
    if (S.state.mission.active) {
      return { ok: false, message: 'Non puoi sbloccare indizi durante una missione.' };
    }
    var planet = getPlanet(planetId);
    var diff = toInt(difficulty, 0);
    var mission = planet.missions ? planet.missions[String(diff)] || planet.missions[diff] : null;
    var idx = toInt(entryIndex, -1);
    var entry = mission && Array.isArray(mission.dropTable) ? mission.dropTable[idx] : null;
    if (!entry) {
      return { ok: false, message: 'Voce non valida.' };
    }
    var cost = Math.max(0, toInt(entry.clueCost, 0));
    if (cost <= 0 || isDropDiscovered(planetId, diff, entry)) {
      return { ok: false, message: 'Già scoperto.' };
    }
    if (entry.requiresAllItems && !areAllMissionItemDropsDiscovered(planetId, diff)) {
      return { ok: false, message: 'Sbloccare prima tutti gli oggetti.' };
    }
    if (S.state.player.clues < cost) {
      return { ok: false, message: 'Punti Indizio insufficienti.' };
    }
    S.state.player.clues -= cost;
    if (!S.state.discoveredDrops) {
      S.state.discoveredDrops = {};
    }
    S.state.discoveredDrops[getDropSlotKey(planetId, diff, entry)] = true;
    notifyUI();
    return { ok: true };
  }

  function setLootColumnsPreference(cols) {
    var n = toInt(cols, 4);
    if (n !== 3 && n !== 4) {
      return { ok: false, message: 'Numero liste non valido.' };
    }
    if (!S.state.preferences) {
      S.state.preferences = { lootColumns: 4 };
    }
    S.state.preferences.lootColumns = n;
    notifyUI();
    return { ok: true, lootColumns: n, message: 'Vista resoconto preferita impostata a ' + n + ' liste.' };
  }

  var VALID_DRAG_MODES = ['single', 'all', 'slider'];
  var VALID_POST_MISSION_TABS = ['map', 'mission', 'ship'];

  function ensurePreferences() {
    if (!S.state.preferences || typeof S.state.preferences !== 'object') {
      S.state.preferences = {
        lootColumns: 4,
        backpackDragMode: 'all',
        cargoDragMode: 'slider',
        warehouseDragMode: 'all',
        showAmmoSection: false,
        showComponentsSection: false,
        showItemWeights: false,
        lockReorderBackpack: false,
        lockReorderCargo: false,
        lockReorderWarehouse: false,
        combatDefaultShowAmmo: false,
        combatDefaultShowComponents: false,
        combatDefaultShowWeights: false,
        combatAnimationEnabled: true,
        combatDefaultAutoSpeed: 0,
        combatAutoStopHp: 10,
        combatAutoStopMutantRange: 10,
        postMissionTab: 'mission',
        clockFormat: '24h',
        skipRecapRules: {}
      };
    }
    return S.state.preferences;
  }

  function getDiscoveredPlanets() {
    var planets = S.PLANETS || {};
    var keys = Object.keys(planets);
    var discoveredList = Array.isArray(S.state && S.state.discoveredPlanets) ? S.state.discoveredPlanets : [];
    var out = [];
    var i, pid, p;
    for (i = 0; i < keys.length; i += 1) {
      pid = keys[i];
      p = planets[pid];
      if (!p) {
        continue;
      }
      if (pid === 'earth' || p.discoveredByDefault || discoveredList.indexOf(pid) !== -1 || (S.state.player && S.state.player.planetId === pid)) {
        out.push(p);
      }
    }
    return out;
  }

  function getSkipRecapRule(planetId, difficulty) {
    var prefs = ensurePreferences();
    var rules = prefs.skipRecapRules && typeof prefs.skipRecapRules === 'object' ? prefs.skipRecapRules : {};
    var diffKey = String(clampInt(difficulty, 1, 4, 1));
    var pRules = rules[planetId];
    var raw = pRules && typeof pRules === 'object' ? pRules[diffKey] : null;
    var skipAlways = Boolean(raw && raw.skipAlways);
    var skipIfFull = Boolean((raw && raw.skipIfFull) || skipAlways);
    var showIcon = Boolean(raw && raw.showIcon);
    return {
      skipIfFull: skipIfFull,
      skipAlways: skipAlways,
      showIcon: showIcon
    };
  }

  function setSkipRecapFlag(planetId, difficulty, flagName, value) {
    if (!S.PLANETS || !S.PLANETS[planetId]) {
      return { ok: false };
    }
    var diff = toInt(difficulty, 0);
    if (diff < 1 || diff > 4) {
      return { ok: false };
    }
    if (flagName !== 'skipIfFull' && flagName !== 'skipAlways' && flagName !== 'showIcon') {
      return { ok: false };
    }
    var prefs = ensurePreferences();
    if (!prefs.skipRecapRules || typeof prefs.skipRecapRules !== 'object' || Array.isArray(prefs.skipRecapRules)) {
      prefs.skipRecapRules = {};
    }
    if (!prefs.skipRecapRules[planetId] || typeof prefs.skipRecapRules[planetId] !== 'object') {
      prefs.skipRecapRules[planetId] = {};
    }
    var diffKey = String(diff);
    var cur = getSkipRecapRule(planetId, diff);
    var nextVal = Boolean(value);

    if (flagName === 'skipAlways') {
      cur.skipAlways = nextVal;
      if (nextVal) {
        cur.skipIfFull = true;
      }
    } else if (flagName === 'skipIfFull') {
      cur.skipIfFull = nextVal;
      if (!nextVal) {
        cur.skipAlways = false;
      }
    } else if (flagName === 'showIcon') {
      cur.showIcon = nextVal;
    }

    prefs.skipRecapRules[planetId][diffKey] = {
      skipIfFull: cur.skipIfFull,
      skipAlways: cur.skipAlways,
      showIcon: cur.showIcon
    };
    notifyUI();
    return { ok: true, rule: cur };
  }

  function getLockReorderPrefKey(zone) {
    if (zone === 'backpack') {
      return 'lockReorderBackpack';
    }
    if (zone === 'cargo') {
      return 'lockReorderCargo';
    }
    if (zone === 'warehouse') {
      return 'lockReorderWarehouse';
    }
    return null;
  }

  function isZoneReorderLocked(zone) {
    var key = getLockReorderPrefKey(zone);
    if (!key) {
      return false;
    }
    var prefs = ensurePreferences();
    return Boolean(prefs[key]);
  }

  function toggleLockReorder(zone) {
    var key = getLockReorderPrefKey(zone);
    if (!key) {
      return { ok: false };
    }
    var prefs = ensurePreferences();
    prefs[key] = !Boolean(prefs[key]);
    notifyUI();
    return { ok: true, locked: prefs[key], zone: zone };
  }

  function setInventoryDragMode(zone, mode) {
    if ((zone !== 'backpack' && zone !== 'cargo' && zone !== 'warehouse') || VALID_DRAG_MODES.indexOf(mode) === -1) {
      return { ok: false };
    }
    var prefs = ensurePreferences();
    var key = zone === 'backpack' ? 'backpackDragMode' : (zone === 'cargo' ? 'cargoDragMode' : 'warehouseDragMode');
    if (prefs[key] === mode) {
      return { ok: true, changed: false };
    }
    prefs[key] = mode;
    notifyUI();
    return { ok: true, changed: true };
  }

  function toggleShowItemWeights() {
    var prefs = ensurePreferences();
    prefs.showItemWeights = !Boolean(prefs.showItemWeights);
    notifyUI();
    return { ok: true, showItemWeights: prefs.showItemWeights };
  }

  function toggleShowAmmoSection() {
    var prefs = ensurePreferences();
    prefs.showAmmoSection = !Boolean(prefs.showAmmoSection);
    notifyUI();
    return { ok: true, showAmmoSection: prefs.showAmmoSection };
  }

  function toggleShowComponentsSection() {
    var prefs = ensurePreferences();
    prefs.showComponentsSection = !Boolean(prefs.showComponentsSection);
    notifyUI();
    return { ok: true, showComponentsSection: prefs.showComponentsSection };
  }

  function toggleCombatDefaultShowAmmo() {
    var prefs = ensurePreferences();
    prefs.combatDefaultShowAmmo = !Boolean(prefs.combatDefaultShowAmmo);
    notifyUI();
    return { ok: true, combatDefaultShowAmmo: prefs.combatDefaultShowAmmo };
  }

  function toggleCombatDefaultShowComponents() {
    var prefs = ensurePreferences();
    prefs.combatDefaultShowComponents = !Boolean(prefs.combatDefaultShowComponents);
    notifyUI();
    return { ok: true, combatDefaultShowComponents: prefs.combatDefaultShowComponents };
  }

  function toggleCombatDefaultShowWeights() {
    var prefs = ensurePreferences();
    prefs.combatDefaultShowWeights = !Boolean(prefs.combatDefaultShowWeights);
    notifyUI();
    return { ok: true, combatDefaultShowWeights: prefs.combatDefaultShowWeights };
  }

  function toggleCombatAnimationEnabled() {
    var prefs = ensurePreferences();
    prefs.combatAnimationEnabled = true;
    notifyUI();
    return { ok: true, combatAnimationEnabled: true };
  }

  function markTutorialSeen() {
    if (!S.state || S.state.tutorialSeen === true) {
      return { ok: true, changed: false };
    }
    S.state.tutorialSeen = true;
    notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('tutorial_seen');
    }
    return { ok: true, changed: true };
  }

  function isCutsceneActive() {
    return Boolean(S.state && S.state.cutscene && S.state.cutscene.isActive);
  }

  function hasSeenCutscene(id) {
    if (!id || !S.state || !Array.isArray(S.state.seenCutscenes)) {
      return false;
    }
    return S.state.seenCutscenes.indexOf(String(id)) !== -1;
  }

  function hasSeenMissionCutscene(id) {
    if (!id || !S.state || !S.state.cutscene || !Array.isArray(S.state.cutscene.missionSeenIds)) {
      return false;
    }
    return S.state.cutscene.missionSeenIds.indexOf(String(id)) !== -1;
  }

  function markCutsceneSeen(id) {
    if (!id || !S.state) {
      return { ok: false, changed: false };
    }
    var cid = String(id);
    if (!S.state.cutscene || typeof S.state.cutscene !== 'object') {
      S.state.cutscene = createEmptyCutsceneState();
    }
    if (!Array.isArray(S.state.cutscene.missionSeenIds)) {
      S.state.cutscene.missionSeenIds = [];
    }
    if (S.state.mission && S.state.mission.active && S.state.cutscene.missionSeenIds.indexOf(cid) === -1) {
      S.state.cutscene.missionSeenIds.push(cid);
    }
    var def = typeof S.getCutsceneDef === 'function' ? S.getCutsceneDef(cid) : null;
    var shouldPersist = Boolean(def && !def.isDemo && (def.playOnce === 'ever' || def.logInJournal));
    if (!shouldPersist) {
      return { ok: true, changed: false };
    }
    if (!Array.isArray(S.state.seenCutscenes)) {
      S.state.seenCutscenes = [];
    }
    if (S.state.seenCutscenes.indexOf(cid) !== -1) {
      return { ok: true, changed: false };
    }
    S.state.seenCutscenes.push(cid);
    notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('cutscene_seen');
    }
    return { ok: true, changed: true };
  }

  function setCombatDefaultAutoSpeed(ms) {
    var nextMs = (ms === 700 || ms === 360) ? ms : 0;
    var prefs = ensurePreferences();
    if (prefs.combatDefaultAutoSpeed === nextMs) {
      return { ok: true, changed: false, combatDefaultAutoSpeed: nextMs };
    }
    prefs.combatDefaultAutoSpeed = nextMs;
    notifyUI();
    return { ok: true, changed: true, combatDefaultAutoSpeed: nextMs };
  }

  function setCombatAutoStopHp(val) {
    var nextHp = Math.max(0, toInt(val, 10));
    var prefs = ensurePreferences();
    if (prefs.combatAutoStopHp === nextHp) {
      return { ok: true, changed: false, combatAutoStopHp: nextHp };
    }
    prefs.combatAutoStopHp = nextHp;
    notifyUI();
    return { ok: true, changed: true, combatAutoStopHp: nextHp };
  }

  function setCombatAutoStopMutantRange(val) {
    var nextRange = clampInt(val, 0, 10, 10);
    var prefs = ensurePreferences();
    if (prefs.combatAutoStopMutantRange === nextRange) {
      return { ok: true, changed: false, combatAutoStopMutantRange: nextRange };
    }
    prefs.combatAutoStopMutantRange = nextRange;
    notifyUI();
    return { ok: true, changed: true, combatAutoStopMutantRange: nextRange };
  }

  function recordDurabilityRestored(amount) {
    var gain = Math.max(0, toInt(amount, 0));
    if (gain <= 0 || !S.state || !S.state.stats) {
      return 0;
    }
    S.state.stats.durabilityRestored = Math.max(0, toInt(S.state.stats.durabilityRestored, 0)) + gain;
    return S.state.stats.durabilityRestored;
  }

  function recordItemUsed(count) {
    var add = count === undefined ? 1 : Math.max(0, toInt(count, 0));
    if (add <= 0 || !S.state || !S.state.stats) {
      return 0;
    }
    S.state.stats.itemsUsed = Math.max(0, toInt(S.state.stats.itemsUsed, 0)) + add;
    return S.state.stats.itemsUsed;
  }

  function recordItemDiscarded(count) {
    var add = count === undefined ? 1 : Math.max(0, toInt(count, 0));
    if (add <= 0 || !S.state || !S.state.stats) {
      return 0;
    }
    S.state.stats.itemsDiscarded = Math.max(0, toInt(S.state.stats.itemsDiscarded, 0)) + add;
    return S.state.stats.itemsDiscarded;
  }

  function recordComponentFound(count) {
    var add = count === undefined ? 1 : Math.max(0, toInt(count, 0));
    if (add <= 0 || !S.state || !S.state.stats) {
      return 0;
    }
    S.state.stats.componentsFound = Math.max(0, toInt(S.state.stats.componentsFound, 0)) + add;
    return S.state.stats.componentsFound;
  }

  function setPostMissionTabPreference(tabId) {
    if (VALID_POST_MISSION_TABS.indexOf(tabId) === -1) {
      return { ok: false };
    }
    var prefs = ensurePreferences();
    if (prefs.postMissionTab === tabId) {
      return { ok: true, changed: false, postMissionTab: tabId };
    }
    prefs.postMissionTab = tabId;
    notifyUI();
    return { ok: true, changed: true, postMissionTab: tabId };
  }

  function setClockFormatPreference(fmt) {
    if (fmt !== '24h' && fmt !== '12h') {
      return { ok: false };
    }
    var prefs = ensurePreferences();
    if (prefs.clockFormat === fmt) {
      return { ok: true, changed: false, clockFormat: fmt };
    }
    prefs.clockFormat = fmt;
    notifyUI();
    return { ok: true, changed: true, clockFormat: fmt };
  }

  function recordLocationVisit(locId) {
    if (!locId || !S.state || !S.state.stats) {
      return;
    }
    S.state.stats.locationsVisitedTotal = Math.max(0, toInt(S.state.stats.locationsVisitedTotal, 0)) + 1;
    if (!S.state.stats.locationVisits || typeof S.state.stats.locationVisits !== 'object') {
      S.state.stats.locationVisits = {};
    }
    S.state.stats.locationVisits[locId] = Math.max(0, toInt(S.state.stats.locationVisits[locId], 0)) + 1;
    notifyUI();
  }

  function getLocalDateKey(tsMs) {
    var d = tsMs !== undefined && tsMs !== null ? new Date(tsMs) : new Date();
    if (isNaN(d.getTime())) {
      d = new Date();
    }
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function applyDailyLoginBonus() {
    return { triggered: false, restored: 0 };
  }

  function canClaimDailyBonus() {
    if (!S.state || (S.state.mission && S.state.mission.active)) {
      return false;
    }
    return S.state.lastDailyLoginDate !== getLocalDateKey();
  }

  function getDailyBonusRewards() {
    var ppBonus = typeof S.getDailyBonusPassepartoutBonus === 'function'
      ? Math.max(0, toInt(S.getDailyBonusPassepartoutBonus(), 0))
      : 0;
    var bonusItems = typeof S.getDailyBonusItems === 'function'
      ? S.getDailyBonusItems()
      : [];
    return {
      bootsDd: 3,
      passepartout: ppBonus,
      items: Array.isArray(bonusItems) ? bonusItems : []
    };
  }

  function claimDailyBonus() {
    if (!canClaimDailyBonus()) {
      return { ok: false, restored: 0, passepartout: 0, items: [] };
    }
    var rewards = getDailyBonusRewards();
    var rewardItems = Array.isArray(rewards.items) ? rewards.items : [];
    var placements = [];

    if (rewardItems.length > 0) {
      var bpFree = typeof S.getBackpackFreeWeight === 'function'
        ? toWeightTenths(S.getBackpackFreeWeight())
        : Math.max(0, toWeightTenths(S.state.backpack.maxWeight) - toWeightTenths(0));
      var cgFree = typeof S.getCargoFreeWeight === 'function'
        ? toWeightTenths(S.getCargoFreeWeight())
        : Math.max(0, toWeightTenths(S.state.cargo.maxWeight) - toWeightTenths(0));
      var ri, rEntry, rDef, rQty, rWeightTenths;
      for (ri = 0; ri < rewardItems.length; ri += 1) {
        rEntry = rewardItems[ri];
        rDef = rEntry && rEntry.itemId && S.ITEMS ? S.ITEMS[rEntry.itemId] : null;
        if (!rDef) {
          continue;
        }
        rQty = Math.max(1, toInt(rEntry.qty, 1));
        rWeightTenths = toWeightTenths(rDef.weight) * rQty;
        if (rWeightTenths <= bpFree) {
          bpFree -= rWeightTenths;
          placements.push({ itemId: rDef.id, qty: rQty, target: 'backpack' });
        } else if (rDef.category === 'component' || rWeightTenths <= cgFree) {
          if (rDef.category !== 'component') {
            cgFree -= rWeightTenths;
          }
          placements.push({ itemId: rDef.id, qty: rQty, target: 'cargo' });
        } else {
          return {
            ok: false,
            message: 'Spazio insufficiente in Zaino e Stiva',
            restored: 0,
            passepartout: 0,
            items: []
          };
        }
      }
    }

    S.state.lastDailyLoginDate = getLocalDateKey();

    var restored = 0;
    var boots = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.boots;
    var model = boots && S.EQUIP_MODELS ? S.EQUIP_MODELS[boots.modelId] : null;
    if (boots && model) {
      var before = toInt(boots.dd, 0);
      var after = Math.min(model.maxDd, before + rewards.bootsDd);
      boots.dd = after;
      restored = Math.max(0, after - before);
      if (restored > 0) {
        recordDurabilityRestored(restored);
      }
    }

    if (rewards.passepartout > 0 && S.state.player) {
      S.state.player.passepartout = Math.max(0, toInt(S.state.player.passepartout, 0)) + rewards.passepartout;
    }

    var pi, pl;
    for (pi = 0; pi < placements.length; pi += 1) {
      pl = placements[pi];
      addItemToMap(pl.target === 'cargo' ? S.state.cargo.items : S.state.backpack.items, pl.itemId, pl.qty);
    }

    notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('daily_bonus');
    }
    return { ok: true, restored: restored, passepartout: rewards.passepartout, items: placements };
  }

  function buyLustrascarpeService() {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    if (typeof S.hasActiveStatus === 'function' && S.hasActiveStatus('lustrascarpe')) {
      return { ok: false, message: 'Lo status Lustrascarpe è già attivo.' };
    }
    var cost = 300;
    if (toInt(S.state.player.credits, 0) < cost) {
      return { ok: false, message: 'Crediti insufficienti.' };
    }
    S.state.player.credits -= cost;
    if (S.state.stats) {
      S.state.stats.creditsSpent = Math.max(0, toInt(S.state.stats.creditsSpent, 0)) + cost;
    }
    if (typeof S.addStatus === 'function') {
      S.addStatus('lustrascarpe');
    } else {
      notifyUI();
    }
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('lustrascarpe');
    }
    return { ok: true };
  }

  function consumeLocationEntryCost(costDd) {
    var cost = Math.max(0, toInt(costDd, 0));
    if (cost <= 0) {
      return { ok: true, consumedDd: 0, usedLustrascarpe: false };
    }
    if (typeof S.findStatusSlotIndex === 'function') {
      var stIdx = S.findStatusSlotIndex('lustrascarpe');
      if (stIdx !== -1 && typeof S.cleanseStatusSlot === 'function') {
        S.cleanseStatusSlot(stIdx, { reason: 'location_entry', silent: true });
        notifyUI();
        return { ok: true, consumedDd: 0, usedLustrascarpe: true };
      }
    }
    var boots = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.boots;
    if (!boots || toInt(boots.dd, 0) < cost) {
      return { ok: false, message: 'Durabilità degli Stivali insufficiente.' };
    }
    boots.dd = toInt(boots.dd, 0) - cost;
    notifyUI();
    return { ok: true, consumedDd: cost, usedLustrascarpe: false };
  }

  function onStateChange(fn) {
    if (typeof fn === 'function') {
      listeners.push(fn);
    }
  }

  function notifyUI() {
    var i;
    for (i = 0; i < listeners.length; i += 1) {
      listeners[i](S.state);
    }
  }

  S.state = createInitialState();
  S.toInt = toInt;
  S.clampInt = clampInt;
  S.randomInt = randomInt;
  S.formatNumber = formatNumber;
  S.toWeightTenths = toWeightTenths;
  S.fromWeightTenths = fromWeightTenths;
  S.formatWeight = formatWeight;
  S.formatDuration = formatDuration;
  S.getLevelData = getLevelData;
  S.getPlanet = getPlanet;
  S.makeEquipInstance = makeEquipInstance;
  S.formatUid = formatUid;
  S.createEmptyStatusSlots = createEmptyStatusSlots;
  S.createEmptyCutsceneState = createEmptyCutsceneState;
  S.createEmptyMissionState = createEmptyMissionState;
  S.createInitialState = createInitialState;
  S.addItemToMap = addItemToMap;
  S.removeItemFromMap = removeItemFromMap;
  S.addExp = addExp;
  S.isMissionUnlocked = isMissionUnlocked;
  S.setActiveTab = setActiveTab;
  S.selectMission = selectMission;
  S.cancelSelectedMission = cancelSelectedMission;
  S.getDropSlotKey = getDropSlotKey;
  S.isDropDiscovered = isDropDiscovered;
  S.areAllMissionItemDropsDiscovered = areAllMissionItemDropsDiscovered;
  S.unlockMissionDrop = unlockMissionDrop;
  S.setLootColumnsPreference = setLootColumnsPreference;
  S.setInventoryDragMode = setInventoryDragMode;
  S.toggleShowItemWeights = toggleShowItemWeights;
  S.toggleShowAmmoSection = toggleShowAmmoSection;
  S.toggleShowComponentsSection = toggleShowComponentsSection;
  S.isZoneReorderLocked = isZoneReorderLocked;
  S.toggleLockReorder = toggleLockReorder;
  S.toggleCombatDefaultShowAmmo = toggleCombatDefaultShowAmmo;
  S.toggleCombatDefaultShowComponents = toggleCombatDefaultShowComponents;
  S.toggleCombatDefaultShowWeights = toggleCombatDefaultShowWeights;
  S.toggleCombatAnimationEnabled = toggleCombatAnimationEnabled;
  S.markTutorialSeen = markTutorialSeen;
  S.isCutsceneActive = isCutsceneActive;
  S.hasSeenCutscene = hasSeenCutscene;
  S.hasSeenMissionCutscene = hasSeenMissionCutscene;
  S.markCutsceneSeen = markCutsceneSeen;
  S.setCombatDefaultAutoSpeed = setCombatDefaultAutoSpeed;
  S.setCombatAutoStopHp = setCombatAutoStopHp;
  S.setCombatAutoStopMutantRange = setCombatAutoStopMutantRange;
  S.recordDurabilityRestored = recordDurabilityRestored;
  S.recordItemUsed = recordItemUsed;
  S.recordItemDiscarded = recordItemDiscarded;
  S.recordComponentFound = recordComponentFound;
  S.setPostMissionTabPreference = setPostMissionTabPreference;
  S.setClockFormatPreference = setClockFormatPreference;
  S.getDiscoveredPlanets = getDiscoveredPlanets;
  S.getSkipRecapRule = getSkipRecapRule;
  S.setSkipRecapFlag = setSkipRecapFlag;
  S.recordLocationVisit = recordLocationVisit;
  S.getLocalDateKey = getLocalDateKey;
  S.applyDailyLoginBonus = applyDailyLoginBonus;
  S.canClaimDailyBonus = canClaimDailyBonus;
  S.getDailyBonusRewards = getDailyBonusRewards;
  S.claimDailyBonus = claimDailyBonus;
  S.buyLustrascarpeService = buyLustrascarpeService;
  S.consumeLocationEntryCost = consumeLocationEntryCost;
  S.onStateChange = onStateChange;
  S.notifyUI = notifyUI;
})();
