// js/combat.js — Pipeline combattimento a 6 Fasi, Coda Alieni (Orizzonte), Alieni Mutati, Target Fucile e Vista Casco
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  function getAlienDef(alienId) {
    return (S.ALIENS && alienId && S.ALIENS[alienId]) ? S.ALIENS[alienId] : null;
  }

  function makeAlienInstance(alienId) {
    var def = getAlienDef(alienId) || getAlienDef('creep');
    var ms = S.state && S.state.mission;
    var nextUid = ms ? Math.max(1, S.toInt(ms.nextAlienUid, 1)) : 1;
    if (ms) {
      ms.nextAlienUid = nextUid + 1;
    }
    var hp = def ? Math.max(1, S.toInt(def.hp, 1)) : 1;
    var shield = def ? Math.max(0, S.toInt(def.shield, 0)) : 0;
    return {
      uid: 'AL-' + nextUid,
      id: def ? def.id : 'creep',
      isMutant: Boolean(def && def.isMutant),
      hp: hp,
      maxHp: hp,
      shield: shield,
      maxShield: shield
    };
  }

  function ensureMissionQueue() {
    var ms = S.state && S.state.mission;
    if (!ms) {
      return [];
    }
    if (!Array.isArray(ms.queue)) {
      ms.queue = [];
    }
    if (!Array.isArray(ms.rifleTargetUids)) {
      ms.rifleTargetUids = [];
    }
    return ms.queue;
  }

  function countCreepsInQueue() {
    var q = ensureMissionQueue();
    var count = 0;
    var i;
    for (i = 0; i < q.length; i += 1) {
      if (q[i] && !q[i].isMutant) {
        count += 1;
      }
    }
    return count;
  }

  function syncAliensLeft() {
    var ms = S.state && S.state.mission;
    if (!ms) {
      return 0;
    }
    ms.aliensLeft = countCreepsInQueue() + Math.max(0, S.toInt(ms.creepsReserve, 0));
    return ms.aliensLeft;
  }

  function getHelmetVisionRange() {
    var defVision = Math.max(1, S.toInt(S.DEFAULT_HELMET_VISION, 3));
    var helmet = S.state && S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.helmet;
    if (!helmet || S.toInt(helmet.dd, 0) <= 0) {
      return defVision;
    }
    var model = S.EQUIP_MODELS && S.EQUIP_MODELS[helmet.modelId];
    if (!model) {
      return defVision;
    }
    return Math.max(1, S.toInt(model.visionRange, defVision));
  }

  function getRifleCombatStats() {
    var rifle = S.state && S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.rifle;
    var model = rifle && S.EQUIP_MODELS ? S.EQUIP_MODELS[rifle.modelId] : null;
    if (!rifle || !model) {
      return {
        equipped: false,
        dd: 0,
        maxDd: 0,
        score: 0,
        maxTargets: 0,
        effectiveMaxTargets: 0,
        range: 0
      };
    }
    var dd = Math.max(0, S.toInt(rifle.dd, 0));
    var maxTargets = Math.max(1, S.toInt(model.maxTargets, 1));
    var range = Math.max(1, S.toInt(model.range, 5));
    return {
      equipped: true,
      dd: dd,
      maxDd: Math.max(1, S.toInt(model.maxDd, 25)),
      score: Math.max(0, S.toInt(model.score, 1)),
      maxTargets: maxTargets,
      effectiveMaxTargets: dd > 0 ? Math.min(maxTargets, dd) : 0,
      range: range
    };
  }

  function getEffectiveMutantStopRange() {
    var pref = (S.state && S.state.preferences && S.state.preferences.combatAutoStopMutantRange !== undefined)
      ? Math.max(0, S.toInt(S.state.preferences.combatAutoStopMutantRange, 10))
      : 10;
    if (pref <= 0) {
      return 0;
    }
    return Math.min(pref, getHelmetVisionRange());
  }

  function hasMutantWithinAutoStopRange() {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active) {
      return false;
    }
    var eff = getEffectiveMutantStopRange();
    if (eff <= 0) {
      return false;
    }
    var q = ensureMissionQueue();
    var limit = Math.min(eff, q.length);
    var i;
    for (i = 0; i < limit; i += 1) {
      if (q[i] && q[i].isMutant) {
        return true;
      }
    }
    return false;
  }

  // Ripristina sempre la Dd del fucile equipaggiato al massimo a fine missione (non conta per "Durabilità ripristinata")
  function restoreEquippedRifleDdFull() {
    var rifle = S.state && S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.rifle;
    var model = rifle && S.EQUIP_MODELS ? S.EQUIP_MODELS[rifle.modelId] : null;
    if (rifle && model) {
      rifle.dd = Math.max(0, S.toInt(model.maxDd, rifle.dd));
    }
  }

  function getAlienPositionByUid(uid) {
    var q = ensureMissionQueue();
    var i;
    for (i = 0; i < q.length; i += 1) {
      if (q[i] && q[i].uid === uid) {
        return i + 1;
      }
    }
    return -1;
  }

  function getTargetableMaxPos() {
    var rifleStats = getRifleCombatStats();
    if (!rifleStats.equipped || rifleStats.effectiveMaxTargets <= 0) {
      return 0;
    }
    return Math.min(getHelmetVisionRange(), rifleStats.range);
  }

  function refreshRifleTargets() {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active) {
      return [];
    }
    var q = ensureMissionQueue();
    var rifleStats = getRifleCombatStats();
    var maxCap = rifleStats.effectiveMaxTargets;
    var maxPos = getTargetableMaxPos();
    if (maxCap <= 0 || maxPos <= 0) {
      ms.rifleTargetUids = [];
      return ms.rifleTargetUids;
    }

    var kept = [];
    var used = {};
    var prev = Array.isArray(ms.rifleTargetUids) ? ms.rifleTargetUids : [];
    var i, uid, pos;
    for (i = 0; i < prev.length && kept.length < maxCap; i += 1) {
      uid = prev[i];
      if (!uid || used[uid]) {
        continue;
      }
      pos = getAlienPositionByUid(uid);
      if (pos >= 1 && pos <= maxPos && q[pos - 1] && q[pos - 1].isMutant && q[pos - 1].hp > 0) {
        kept.push(uid);
        used[uid] = true;
      }
    }

    if (kept.length < maxCap) {
      var limit = Math.min(maxPos, q.length);
      for (i = 0; i < limit && kept.length < maxCap; i += 1) {
        if (q[i] && q[i].isMutant && q[i].hp > 0 && !used[q[i].uid]) {
          kept.push(q[i].uid);
          used[q[i].uid] = true;
        }
      }
    }

    kept.sort(function (a, b) {
      return getAlienPositionByUid(a) - getAlienPositionByUid(b);
    });
    ms.rifleTargetUids = kept;
    return kept;
  }

  function moveRifleTarget(fromUid, toUid) {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active || !toUid) {
      return { ok: false, message: 'Azione non disponibile.' };
    }
    var q = ensureMissionQueue();
    var rifleStats = getRifleCombatStats();
    var maxPos = getTargetableMaxPos();
    if (!rifleStats.equipped || rifleStats.effectiveMaxTargets <= 0 || maxPos <= 0) {
      return { ok: false, message: 'Fucile non disponibile o Dd esaurita.' };
    }
    var toPos = getAlienPositionByUid(toUid);
    if (toPos < 1 || toPos > maxPos || !q[toPos - 1] || !q[toPos - 1].isMutant) {
      return { ok: false, message: 'Bersaglio fuori dalla Vista o dal Range del Fucile.' };
    }
    refreshRifleTargets();
    var targets = ms.rifleTargetUids.slice();
    if (targets.indexOf(toUid) !== -1) {
      return { ok: true, changed: false };
    }
    var replaceIdx = fromUid ? targets.indexOf(fromUid) : -1;
    if (replaceIdx !== -1) {
      targets[replaceIdx] = toUid;
    } else if (targets.length < rifleStats.effectiveMaxTargets) {
      targets.push(toUid);
    } else if (targets.length > 0) {
      targets[targets.length - 1] = toUid;
    } else {
      targets.push(toUid);
    }
    targets.sort(function (a, b) {
      return getAlienPositionByUid(a) - getAlienPositionByUid(b);
    });
    ms.rifleTargetUids = targets;
    S.notifyUI();
    return { ok: true, changed: true };
  }

  function toggleTapRifleTarget(toUid) {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active || !toUid) {
      return { ok: false };
    }
    refreshRifleTargets();
    if (ms.rifleTargetUids.indexOf(toUid) !== -1) {
      return { ok: true, changed: false };
    }
    return moveRifleTarget(ms.rifleTargetUids[0] || null, toUid);
  }

  function addCreepsToActiveMission(count) {
    var add = Math.max(0, S.toInt(count, 0));
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active || add <= 0) {
      return 0;
    }
    var q = ensureMissionQueue();
    var baseH = Math.max(1, S.toInt(S.ALIEN_QUEUE_BASE_HORIZON, 10));
    ms.aliensTotal = Math.max(0, S.toInt(ms.aliensTotal, 0)) + add;
    ms.creepsReserve = Math.max(0, S.toInt(ms.creepsReserve, 0)) + add;
    while (q.length < baseH && ms.creepsReserve > 0) {
      q.push(makeAlienInstance('creep'));
      ms.creepsReserve -= 1;
    }
    ms.horizon = Math.max(Math.max(1, S.toInt(ms.horizon, baseH)), q.length);
    syncAliensLeft();
    ms.completedReady = false;
    return add;
  }

  function shuffleArray(arr) {
    var i, j, tmp;
    for (i = arr.length - 1; i > 0; i -= 1) {
      j = S.randomInt(0, i);
      tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function applyDamageToAlien(alien, rawDmg) {
    var dmg = Math.max(0, S.toInt(rawDmg, 0));
    if (!alien || dmg <= 0) {
      return { killed: false, shieldAbsorbed: 0, hpLost: 0 };
    }
    var shAbs = Math.min(Math.max(0, S.toInt(alien.shield, 0)), dmg);
    var rem = dmg - shAbs;
    alien.shield = Math.max(0, S.toInt(alien.shield, 0) - shAbs);
    var prevHp = Math.max(0, S.toInt(alien.hp, 0));
    alien.hp = Math.max(0, prevHp - rem);
    return {
      killed: alien.hp <= 0,
      shieldAbsorbed: shAbs,
      hpLost: prevHp - alien.hp
    };
  }

  function recordMutantKill() {
    var ms = S.state && S.state.mission;
    S.state.stats.mutantsKilled = Math.max(0, S.toInt(S.state.stats.mutantsKilled, 0)) + 1;
    if (ms) {
      ms.mutantsKilled = Math.max(0, S.toInt(ms.mutantsKilled, 0)) + 1;
    }
    var every = Math.max(1, S.toInt(S.MUTANT_EXP_EVERY, 6));
    var bonusExp = Math.max(0, S.toInt(S.MUTANT_EXP_BONUS, 3));
    if (bonusExp > 0 && S.state.stats.mutantsKilled % every === 0) {
      var expRes = S.addExp(bonusExp);
      if (ms) {
        ms.expGained += expRes.expAdded;
        ms.levelsGained += expRes.levelsGained;
      }
      return expRes;
    }
    return { expAdded: 0, levelsGained: 0, leveledUp: false, newLevel: S.state.player.level };
  }

  function startSelectedMission() {
    if (S.state.mission.active) {
      return { ok: false, message: 'Una missione è già in corso.' };
    }
    var diff = S.toInt(S.state.mission.selectedDifficulty, 0);
    if (diff <= 0) {
      return { ok: false, message: 'Seleziona prima una difficoltà dalla Mappa.' };
    }
    var planet = S.getPlanet(S.state.player.planetId);
    var missionCfg = planet.missions[diff];
    var unlockCheck = S.isMissionUnlocked(planet.id, diff);
    if (!missionCfg || !unlockCheck.unlocked) {
      return { ok: false, message: unlockCheck.reason || 'Missione non disponibile.' };
    }
    if (S.state.player.hp <= 0) {
      return { ok: false, message: 'Vita insufficiente per partire in missione.' };
    }

    var aliensTotal = missionCfg.aliensMin === missionCfg.aliensMax
      ? missionCfg.aliensMin
      : S.randomInt(missionCfg.aliensMin, missionCfg.aliensMax);

    var rolledWeather = typeof S.rollMissionWeather === 'function' ? S.rollMissionWeather(planet.id, diff) : null;
    if (rolledWeather && rolledWeather.id && typeof S.markWeatherDiscovered === 'function') {
      S.markWeatherDiscovered(rolledWeather.id);
    }

    var baseHorizon = Math.max(1, S.toInt(S.ALIEN_QUEUE_BASE_HORIZON, 10));
    var initialQueueCount = Math.min(baseHorizon, aliensTotal);

    S.state.mission = {
      active: true,
      selectedDifficulty: diff,
      planetId: planet.id,
      turn: 0,
      aliensTotal: aliensTotal,
      aliensLeft: aliensTotal,
      completedReady: false,
      expGained: 0,
      shotsFired: 0,
      damageTaken: 0,
      levelsGained: 0,
      statuses: [],
      weather: rolledWeather,
      turnMissBonusPermille: 0,
      statusBonusDrops: [],
      queue: [],
      horizon: initialQueueCount,
      creepsReserve: Math.max(0, aliensTotal - initialQueueCount),
      nextAlienUid: 1,
      rifleTargetUids: [],
      mutantsKilled: 0,
      lastShot: null
    };
    var qi;
    for (qi = 0; qi < initialQueueCount; qi += 1) {
      S.state.mission.queue.push(makeAlienInstance('creep'));
    }

    S.state.lastPlayedMission = {
      planetId: planet.id,
      difficulty: diff
    };
    if (S.uiState) {
      var prefs = S.state.preferences || {};
      S.uiState.missionShowAmmo = Boolean(prefs.combatDefaultShowAmmo);
      S.uiState.missionShowWeights = Boolean(prefs.combatDefaultShowWeights);
    }
    S.state.ui.activeTab = 'mission';
    S.notifyUI();
    return { ok: true };
  }

  function applyDamageToPlayer(rawDamage) {
    var dmg = Math.max(0, S.toInt(rawDamage, 0));
    var shieldAbsorbed = Math.min(S.state.player.shield, dmg);
    var hpLost = dmg - shieldAbsorbed;

    S.state.player.shield -= shieldAbsorbed;
    S.state.player.hp = Math.max(0, S.state.player.hp - hpLost);
    S.state.mission.damageTaken += dmg;

    return {
      damage: dmg,
      shieldAbsorbed: shieldAbsorbed,
      hpLost: hpLost
    };
  }

  // Danno Puro (stile Dota 2): ignora completamente lo Scudo e colpisce direttamente la Vita
  function applyPureDamageToPlayer(rawDamage) {
    var dmg = Math.max(0, S.toInt(rawDamage, 0));
    var prevHp = S.state.player.hp;
    S.state.player.hp = Math.max(0, S.state.player.hp - dmg);
    var hpLost = prevHp - S.state.player.hp;
    S.state.mission.damageTaken += dmg;

    return {
      damage: dmg,
      shieldAbsorbed: 0,
      hpLost: hpLost
    };
  }

  function hasAnyActiveStatus() {
    if (typeof S.getStatusSlots !== 'function') {
      return false;
    }
    var slots = S.getStatusSlots();
    var i;
    for (i = 0; i < slots.length; i += 1) {
      if (slots[i]) {
        return true;
      }
    }
    return false;
  }

  function cleanseAllStatusesUntilEmpty(reason) {
    if (typeof S.cleanseAllStatuses !== 'function') {
      return;
    }
    var guard = 0;
    var maxPasses = 20;
    do {
      S.cleanseAllStatuses({ reason: reason, silent: true });
      guard += 1;
    } while (hasAnyActiveStatus() && guard < maxPasses);
    if (hasAnyActiveStatus() && typeof S.getStatusSlots === 'function') {
      var slots = S.getStatusSlots();
      var i;
      for (i = 0; i < slots.length; i += 1) {
        slots[i] = null;
      }
    }
  }

  function triggerMissionDefeat(planet, missionCfg) {
    var expLost = Math.floor((S.state.player.exp * S.COMBAT_RULES.deathExpLossPct) / 100);
    var creditsLost = Math.floor((S.state.player.credits * S.COMBAT_RULES.deathCreditsLossPct) / 100);
    S.state.player.exp = Math.max(0, S.state.player.exp - expLost);
    S.state.player.credits = Math.max(0, S.state.player.credits - creditsLost);

    cleanseAllStatusesUntilEmpty('death');
    restoreEquippedRifleDdFull();

    var lvData = S.getLevelData(S.state.player.level);
    S.state.player.hp = Math.min(S.COMBAT_RULES.deathRespawnHp, lvData.maxHp);
    S.state.player.shield = S.COMBAT_RULES.deathRespawnShield;
    S.state.stats.deaths += 1;

    var summary = {
      planetName: planet.name,
      difficulty: missionCfg.difficulty,
      missionName: missionCfg.name,
      turn: S.state.mission.turn,
      aliensKilled: Math.max(0, S.state.mission.aliensTotal - S.state.mission.aliensLeft),
      aliensTotal: S.state.mission.aliensTotal,
      expLost: expLost,
      creditsLost: creditsLost,
      respawnHp: S.state.player.hp
    };

    S.state.mission = S.createEmptyMissionState();
    S.state.ui.activeTab = 'ship';
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('mission_defeat');
    }
    return { ok: true, outcome: 'death', summary: summary };
  }

  function triggerActiveMissionDefeat() {
    if (!S.state.mission || !S.state.mission.active) {
      return { ok: false };
    }
    var planet = S.getPlanet(S.state.mission.planetId || S.state.player.planetId);
    var missionCfg = planet.missions[S.state.mission.selectedDifficulty];
    if (!missionCfg) {
      return { ok: false };
    }
    return triggerMissionDefeat(planet, missionCfg);
  }

  function rollAlRifugioBonusDrops(planet, missionCfg) {
    if (!planet || !missionCfg || !Array.isArray(missionCfg.dropTable)) {
      return;
    }
    if (S.randomInt(1, 100) > 20) {
      return;
    }
    var diff = S.toInt(missionCfg.difficulty, 1);
    var table = missionCfg.dropTable;
    var candidates = [];
    var i, entry, effDrop, chance, qty;
    for (i = 0; i < table.length; i += 1) {
      entry = table[i];
      if (!entry || (entry.kind !== 'item' && entry.kind !== 'ammo')) {
        continue;
      }
      if (typeof S.isDropDiscovered === 'function' && !S.isDropDiscovered(planet.id, diff, entry)) {
        continue;
      }
      effDrop = typeof S.getEffectiveDropEntry === 'function' ? S.getEffectiveDropEntry(entry) : null;
      chance = effDrop ? effDrop.effectiveChance : S.toInt(entry.chance, 0);
      qty = effDrop ? effDrop.effectiveQty : Math.max(1, S.toInt(entry.qty, 1));
      if (chance >= 10) {
        candidates.push({ entry: entry, chance: chance, qty: qty });
      }
    }
    if (candidates.length === 0) {
      return;
    }
    var picksCount = Math.min(3, candidates.length);
    var pIdx, rIdx, picked, roll, itemDef;
    if (!Array.isArray(S.state.mission.statusBonusDrops)) {
      S.state.mission.statusBonusDrops = [];
    }
    for (pIdx = 0; pIdx < picksCount; pIdx += 1) {
      rIdx = S.randomInt(0, candidates.length - 1);
      picked = candidates.splice(rIdx, 1)[0];
      roll = S.randomInt(1, 100);
      if (roll > picked.chance) {
        continue;
      }
      if (picked.entry.kind === 'ammo') {
        S.state.mission.statusBonusDrops.push({
          kind: 'ammo',
          id: 'ammo',
          name: 'Munizioni',
          icon: '',
          weight: S.AMMO_WEIGHT,
          qty: picked.qty,
          fromStatus: true
        });
      } else {
        itemDef = S.ITEMS[picked.entry.id];
        if (itemDef) {
          S.state.mission.statusBonusDrops.push({
            kind: 'item',
            id: itemDef.id,
            name: itemDef.name,
            icon: itemDef.icon || '',
            weight: S.fromWeightTenths(S.toWeightTenths(itemDef.weight)),
            qty: picked.qty,
            fromStatus: true
          });
        }
      }
    }
  }

  // Fase 1: Alieni Mutati (trigger A, B, C indipendenti da sx verso dx in base al range)
  function resolveMutantPhase() {
    var q = ensureMissionQueue();
    var applied = 0;
    var i, alien, pos, def, tIdx, trig;
    for (i = 0; i < q.length; i += 1) {
      alien = q[i];
      if (!alien || !alien.isMutant) {
        continue;
      }
      pos = i + 1;
      def = getAlienDef(alien.id);
      if (!def || !Array.isArray(def.triggers)) {
        continue;
      }
      for (tIdx = 0; tIdx < def.triggers.length; tIdx += 1) {
        trig = def.triggers[tIdx];
        if (!trig || !trig.statusId || pos > Math.max(0, S.toInt(trig.range, 0))) {
          continue;
        }
        if (S.randomInt(1, 100) <= Math.max(0, S.toInt(trig.chance, 0))) {
          if (typeof S.addStatus === 'function') {
            S.addStatus(trig.statusId, { silent: true });
            applied += 1;
          }
        }
      }
    }
    return { applied: applied };
  }

  // Fase 2: Risoluzione Status (slot 1..10 da sx a dx: Passivi e Trigger)
  function resolveStatusPhase(planet, missionCfg) {
    S.state.mission.turnMissBonusPermille = 0;
    if (typeof S.getStatusSlots !== 'function') {
      return { applied: 0 };
    }
    var slots = S.getStatusSlots();
    var planetId = (planet && planet.id) || (S.state.player && S.state.player.planetId) || 'earth';
    var lv = S.getLevelData(S.state.player.level);
    var applied = 0;
    var i, slotEntry, def;

    for (i = 0; i < slots.length; i += 1) {
      slotEntry = slots[i];
      if (!slotEntry) {
        continue;
      }
      def = typeof S.getStatusDef === 'function' ? S.getStatusDef(slotEntry.id) : null;
      if (!def) {
        continue;
      }
      applied += 1;

      if (def.type === 'passive') {
        if (def.id === 'fumarie_di_vapore') {
          S.state.mission.turnMissBonusPermille += S.toInt(def.missBonusPermille, 330);
        } else if (def.id === 'odore_di_zolfo') {
          S.state.mission.turnMissBonusPermille += S.toInt(def.missBonusPermille, 60);
        }
      } else if (def.type === 'trigger') {
        if (def.id === 'al_rifugio') {
          var rawShieldGain = S.randomInt(1, 3);
          var effShieldGain = typeof S.computeModifiedShield === 'function'
            ? S.computeModifiedShield(rawShieldGain)
            : rawShieldGain;
          if (effShieldGain > 0) {
            S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effShieldGain);
          }
          S.state.mission.turnMissBonusPermille += 200;
          rollAlRifugioBonusDrops(planet, missionCfg);
        } else if (def.id === 'aria_tossica') {
          var toxicParams = (def.planetParams && def.planetParams[planetId]) || { hpPct: 2, minDmg: 2 };
          var pureDmg = Math.max(toxicParams.minDmg, Math.floor((lv.maxHp * toxicParams.hpPct) / 100));
          applyPureDamageToPlayer(pureDmg);
        } else if (def.id === 'equipaggiamento_disciolto') {
          var rollSlot = S.randomInt(1, 3);
          var eqHelmet = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.helmet;
          var eqSuit = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.suit;
          var eqRifle = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.rifle;
          var rifleLoss = 2;
          if (rollSlot === 1 && eqHelmet) {
            eqHelmet.dd = Math.max(0, S.toInt(eqHelmet.dd, 0) - 5);
          } else if (rollSlot === 2 && eqSuit) {
            eqSuit.dd = Math.max(0, S.toInt(eqSuit.dd, 0) - S.randomInt(3, 6));
          } else if (rollSlot === 3) {
            rifleLoss += S.randomInt(5, 10);
          }
          if (eqRifle) {
            eqRifle.dd = Math.max(0, S.toInt(eqRifle.dd, 0) - rifleLoss);
          }
        } else if (def.id === 'interferenza_radio') {
          var irParams = (def.planetParams && def.planetParams[planetId]) || { shieldLoss: 2 };
          var shLoss = Math.max(0, S.toInt(irParams.shieldLoss, 2));
          if (shLoss > 0) {
            S.state.player.shield = Math.max(0, S.state.player.shield - shLoss);
          }
        } else if (def.id === 'fuoco_di_copertura_laterale') {
          if (S.toInt(S.state.player.shield, 0) <= 0) {
            applyPureDamageToPlayer(1);
          }
        } else if (def.id === 'spray_ristorativo') {
          var eqMap = (S.state.equipment && S.state.equipment.equipped) || {};
          var spraySlots = ['helmet', 'suit', 'rifle'];
          var spIdx, spInst, spModel, spGain, prevSpDd, actualSpGain;
          for (spIdx = 0; spIdx < spraySlots.length; spIdx += 1) {
            spInst = eqMap[spraySlots[spIdx]];
            spModel = spInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[spInst.modelId] : null;
            if (spInst && spModel) {
              prevSpDd = Math.max(0, S.toInt(spInst.dd, 0));
              spGain = S.randomInt(1, 2);
              spInst.dd = Math.min(spModel.maxDd, prevSpDd + spGain);
              actualSpGain = spInst.dd - prevSpDd;
              if (actualSpGain > 0 && typeof S.recordDurabilityRestored === 'function') {
                S.recordDurabilityRestored(actualSpGain);
              }
            }
          }
          S.state.mission.turnMissBonusPermille += S.toInt(def.missBonusPermille, 20);
        }
      }
    }
    return { applied: applied };
  }

  // Fase 3: Risoluzione Meteo (erosione Casco (Erosione - V) con overflow danno puro + tiri status meteo)
  function resolveWeatherPhase(planet, missionCfg) {
    var weather = S.state.mission.weather;
    if (!weather || !weather.id) {
      return { applied: false, damage: 0 };
    }
    var wDef = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(weather.id) : null;
    if (!wDef) {
      return { applied: false, damage: 0 };
    }
    var pureDmgDealt = 0;
    var erosionInfo = typeof S.getEffectiveWeatherErosion === 'function'
      ? S.getEffectiveWeatherErosion(wDef.id, planet ? planet.id : null)
      : { weather: Math.max(0, S.toInt(wDef.erosionValue, 0)), planet: 0, total: Math.max(0, S.toInt(wDef.erosionValue, 0)) };
    var erosionVal = erosionInfo.total;
    var erosionChance = Math.max(0, S.toInt(wDef.erosionChancePct, 0));
    if (erosionVal > 0 && erosionChance > 0 && S.randomInt(1, 100) <= erosionChance) {
      var helmet = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.helmet;
      var hModel = helmet && S.EQUIP_MODELS ? S.EQUIP_MODELS[helmet.modelId] : null;
      if (helmet && hModel && S.toInt(helmet.dd, 0) > 0) {
        var effErosion = Math.max(0, erosionVal - Math.max(0, S.toInt(hModel.score, 0)));
        if (effErosion > 0) {
          var curDd = S.toInt(helmet.dd, 0);
          if (curDd >= effErosion) {
            helmet.dd = curDd - effErosion;
          } else {
            pureDmgDealt = effErosion - curDd;
            helmet.dd = 0;
            applyPureDamageToPlayer(pureDmgDealt);
          }
        }
      } else {
        pureDmgDealt = erosionVal;
        applyPureDamageToPlayer(pureDmgDealt);
      }
    }

    var diff = missionCfg ? S.toInt(missionCfg.difficulty, S.toInt(S.state.mission.selectedDifficulty, 1)) : S.toInt(S.state.mission.selectedDifficulty, 1);
    var byDiff = planet && planet.weatherByDifficulty ? planet.weatherByDifficulty[diff] : null;
    var rules = (byDiff && byDiff.statusMatrix && Array.isArray(byDiff.statusMatrix[wDef.id])) ? byDiff.statusMatrix[wDef.id] : [];
    var rIdx, rule, sIdx;
    for (rIdx = 0; rIdx < rules.length; rIdx += 1) {
      rule = rules[rIdx];
      if (!rule || !Array.isArray(rule.statuses) || rule.statuses.length === 0) {
        continue;
      }
      if (S.randomInt(1, 100) <= Math.max(0, S.toInt(rule.chance, 0))) {
        for (sIdx = 0; sIdx < rule.statuses.length; sIdx += 1) {
          if (typeof S.addStatus === 'function') {
            S.addStatus(rule.statuses[sIdx], { silent: true });
          }
        }
      }
    }

    return { applied: true, damage: pureDmgDealt };
  }

  function applySingleEnemyAttackWithSuit(rawDmg) {
    var baseDmg = Math.max(0, S.toInt(rawDmg, 0));
    var suitInst = S.state.equipment.equipped.suit;
    var suitRed = 0;
    if (suitInst && suitInst.dd > 0) {
      var suitModel = S.EQUIP_MODELS[suitInst.modelId];
      suitRed = suitModel ? Math.max(0, S.toInt(suitModel.score, 0)) : 0;
      suitInst.dd = Math.max(0, suitInst.dd - 1);
    }
    var finalDmg = Math.max(0, baseDmg - suitRed);
    var dmgRes = applyDamageToPlayer(finalDmg);
    return {
      damage: finalDmg,
      shieldAbsorbed: dmgRes.shieldAbsorbed,
      hpLost: dmgRes.hpLost,
      suitReduced: suitRed
    };
  }

  // Fase 4: Risoluzione Danni Combattimento (Creep in slot 1 + Alieni Mutati in range attacco, Tuta applicata a ciascun attacco)
  function resolveCombatDamagePhase(planet, missionCfg) {
    var q = ensureMissionQueue();
    var totalDamage = 0;
    var totalShield = 0;
    var totalHpLost = 0;
    var totalSuitRed = 0;

    // Creep (solo se in slot 1, range attacco 1)
    if (q.length > 0 && q[0] && !q[0].isMutant) {
      var creepRes = applySingleEnemyAttackWithSuit(Math.max(0, S.toInt(missionCfg.enemyDamage, 1)));
      totalDamage += creepRes.damage;
      totalShield += creepRes.shieldAbsorbed;
      totalHpLost += creepRes.hpLost;
      totalSuitRed += creepRes.suitReduced;
    }

    // Alieni Mutati in range di attacco (da sx verso dx; ciascun attacco usa normalmente la Tuta)
    var planetMutBonus = planet ? S.toInt(planet.mutantDamageBonus, 0) : 0;
    var i, alien, pos, def, rawMutDmg, mutRes;
    for (i = 0; i < q.length; i += 1) {
      alien = q[i];
      if (!alien || !alien.isMutant) {
        continue;
      }
      pos = i + 1;
      def = getAlienDef(alien.id);
      if (!def || S.toInt(def.attackRange, 0) <= 0 || pos > S.toInt(def.attackRange, 0)) {
        continue;
      }
      rawMutDmg = Math.max(0, S.toInt(def.baseDamage, 0) + planetMutBonus);
      if (rawMutDmg <= 0) {
        continue;
      }
      mutRes = applySingleEnemyAttackWithSuit(rawMutDmg);
      totalDamage += mutRes.damage;
      totalShield += mutRes.shieldAbsorbed;
      totalHpLost += mutRes.hpLost;
      totalSuitRed += mutRes.suitReduced;
    }

    return {
      damage: totalDamage,
      shieldAbsorbed: totalShield,
      hpLost: totalHpLost,
      suitReduced: totalSuitRed
    };
  }

  // Fase 5: Incremento del turno + decremento di 1 durata residua SOLO per Status Scadenza e Trigger (Cleanse se <= 0)
  function resolveTurnIncrementPhase() {
    S.state.mission.turn += 1;
    if (typeof S.getStatusSlots !== 'function') {
      return;
    }
    var slots = S.getStatusSlots();
    var i, slotEntry, def;
    for (i = 0; i < slots.length; i += 1) {
      slotEntry = slots[i];
      if (!slotEntry) {
        continue;
      }
      def = typeof S.getStatusDef === 'function' ? S.getStatusDef(slotEntry.id) : null;
      if (!def || def.type === 'passive') {
        continue;
      }
      slotEntry.remainingTurns = S.toInt(slotEntry.remainingTurns, 1) - 1;
      if (slotEntry.remainingTurns <= 0 && typeof S.cleanseStatusSlot === 'function') {
        S.cleanseStatusSlot(i, { reason: 'expired', silent: true });
      }
    }
  }

  // Fase 6 (step 2): Decremento durata residua SOLO per Status Passivi (Cleanse se <= 0)
  function decrementPassiveStatusesPhase() {
    if (typeof S.getStatusSlots !== 'function') {
      return;
    }
    var slots = S.getStatusSlots();
    var i, slotEntry, def;
    for (i = 0; i < slots.length; i += 1) {
      slotEntry = slots[i];
      if (!slotEntry) {
        continue;
      }
      def = typeof S.getStatusDef === 'function' ? S.getStatusDef(slotEntry.id) : null;
      if (!def || def.type !== 'passive') {
        continue;
      }
      slotEntry.remainingTurns = S.toInt(slotEntry.remainingTurns, 1) - 1;
      if (slotEntry.remainingTurns <= 0 && typeof S.cleanseStatusSlot === 'function') {
        S.cleanseStatusSlot(i, { reason: 'expired', silent: true });
      }
    }
  }

  function spawnWaveAfterSlot1Death(missionCfg) {
    var ms = S.state.mission;
    if (S.toInt(ms.creepsReserve, 0) <= 0) {
      return 0;
    }
    var q = ensureMissionQueue();
    var wave = [makeAlienInstance('creep')];
    ms.creepsReserve = Math.max(0, S.toInt(ms.creepsReserve, 0) - 1);

    var safeTurns = S.toInt(S.MUTANT_SAFE_TURNS, 9);
    var mutantBonusPct = (typeof S.hasActiveStatus === 'function' && S.hasActiveStatus('odore_di_zolfo')) ? 6 : 0;
    if (S.toInt(ms.turn, 0) > safeTurns && Array.isArray(missionCfg.mutantSpawns)) {
      var mIdx, sp, effChance, qIdx, qty;
      for (mIdx = 0; mIdx < missionCfg.mutantSpawns.length; mIdx += 1) {
        sp = missionCfg.mutantSpawns[mIdx];
        if (!sp || !sp.id || !getAlienDef(sp.id)) {
          continue;
        }
        effChance = Math.min(100, Math.max(0, S.toInt(sp.chance, 0) + mutantBonusPct));
        if (S.randomInt(1, 100) <= effChance) {
          qty = Math.max(1, S.toInt(sp.qty, 1));
          for (qIdx = 0; qIdx < qty; qIdx += 1) {
            wave.push(makeAlienInstance(sp.id));
          }
        }
      }
    }

    shuffleArray(wave);
    var wIdx;
    for (wIdx = 0; wIdx < wave.length; wIdx += 1) {
      q.push(wave[wIdx]);
    }
    ms.horizon = Math.max(Math.max(1, S.toInt(ms.horizon, 10)), q.length);
    return wave.length;
  }

  // Fase 6: Calcolo miss -> Decremento Status Passivi -> Check JustTanked -> Colpo Slot 1 + Danni Fucile su Mutati -> Spawn Orizzonte -> Aggiornamento Target
  function resolveShotPhase(planet, missionCfg) {
    var baseMissPermille = S.toInt(S.COMBAT_RULES.missChancePermille, 83);
    var bonusMissPermille = S.toInt(S.state.mission.turnMissBonusPermille, 0);
    var weatherObj = S.state.mission.weather;
    var wDef = weatherObj && weatherObj.id && typeof S.getWeatherDef === 'function' ? S.getWeatherDef(weatherObj.id) : null;
    var weatherMissPermille = wDef ? Math.max(0, S.toInt(wDef.missChancePct, 0)) * 10 : 0;
    var missPermille = Math.min(1000, Math.max(0, baseMissPermille + weatherMissPermille + bonusMissPermille));
    var isMiss = S.randomInt(1, 1000) <= missPermille;

    decrementPassiveStatusesPhase();

    if (S.state.player.hp <= 0) {
      return triggerMissionDefeat(planet, missionCfg);
    }

    var ms = S.state.mission;
    var q = ensureMissionQueue();
    var slot1Uid = q.length > 0 && q[0] ? q[0].uid : null;
    var slot1Died = false;
    var expAdded = 0;
    var leveledUp = false;
    var newLevel = S.state.player.level;

    // Step 1: Colpo normale su slot 1 (danno base 1 con munizione di default)
    if (!isMiss && q.length > 0 && q[0]) {
      var target1 = q[0];
      var hit1 = applyDamageToAlien(target1, 1);
      if (hit1.killed) {
        slot1Died = true;
        if (target1.isMutant) {
          var mExp1 = recordMutantKill();
          expAdded += mExp1.expAdded;
          if (mExp1.leveledUp) {
            leveledUp = true;
            newLevel = mExp1.newLevel;
          }
        } else {
          S.state.stats.aliensKilled += 1;
          var expRes = S.addExp(S.COMBAT_RULES.expPerAlien);
          ms.expGained += expRes.expAdded;
          ms.levelsGained += expRes.levelsGained;
          expAdded += expRes.expAdded;
          if (expRes.leveledUp) {
            leveledUp = true;
            newLevel = expRes.newLevel;
          }
        }
      }
    }

    // Step 2: Danni automatici del Fucile Spaziale sui target Mutati (sempre a segno, zero % miss, 1 Dd per target)
    refreshRifleTargets();
    var rifle = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped.rifle;
    var rifleStats = getRifleCombatStats();
    if (rifle && rifleStats.equipped && rifleStats.score > 0 && ms.rifleTargetUids.length > 0) {
      var maxPos = getTargetableMaxPos();
      var ti, tUid, tPos, tAlien, rHit;
      for (ti = 0; ti < ms.rifleTargetUids.length; ti += 1) {
        if (S.toInt(rifle.dd, 0) <= 0) {
          break;
        }
        tUid = ms.rifleTargetUids[ti];
        tPos = getAlienPositionByUid(tUid);
        if (tPos < 1 || tPos > maxPos) {
          continue;
        }
        tAlien = q[tPos - 1];
        if (!tAlien || !tAlien.isMutant || tAlien.hp <= 0) {
          continue;
        }
        rHit = applyDamageToAlien(tAlien, rifleStats.score);
        rifle.dd = Math.max(0, S.toInt(rifle.dd, 0) - 1);
        if (rHit.killed) {
          if (tAlien.uid === slot1Uid) {
            slot1Died = true;
          }
          var mExp2 = recordMutantKill();
          expAdded += mExp2.expAdded;
          if (mExp2.leveledUp) {
            leveledUp = true;
            newLevel = mExp2.newLevel;
          }
        }
      }
    }

    // Step 3: Rimozione alieni morti (i successivi scalano da destra verso sinistra)
    ms.queue = q.filter(function (a) { return a && a.hp > 0; });

    // Step 4 (Step 5 spec): Spawn Orizzonte solo se slot 1 è morto e ci sono ancora Creep in riserva
    if (slot1Died && S.toInt(ms.creepsReserve, 0) > 0) {
      spawnWaveAfterSlot1Death(missionCfg);
    }

    // Step 5: Aggiorna target Fucile a fine turno (dopo gli spawn) e contatore rimanenti
    refreshRifleTargets();
    syncAliensLeft();

    ms.lastShot = {
      turn: ms.turn,
      hit: !isMiss,
      expAdded: expAdded,
      leveledUp: leveledUp,
      newLevel: newLevel
    };

    if (S.toInt(ms.creepsReserve, 0) === 0 && ms.queue.length === 0) {
      ms.completedReady = true;
      S.notifyUI();
      return {
        ok: true,
        outcome: 'ready_complete',
        hit: !isMiss,
        leveledUp: leveledUp,
        newLevel: newLevel
      };
    }

    S.notifyUI();
    return {
      ok: true,
      outcome: isMiss ? 'miss' : 'continue',
      hit: !isMiss,
      leveledUp: leveledUp,
      newLevel: newLevel
    };
  }

  function shootAlien() {
    if (!S.state.mission.active) {
      return { ok: false, message: 'Nessuna missione attiva.' };
    }
    if (S.state.mission.completedReady) {
      return { ok: false, message: 'Tutti gli alieni sono stati eliminati: premi Completa Missione.' };
    }
    if (S.state.backpack.ammo <= 0) {
      return { ok: false, message: 'Munizioni esaurite! Usa un caricatore o tenta la fuga.' };
    }

    var planet = S.getPlanet(S.state.mission.planetId || S.state.player.planetId);
    var missionCfg = planet.missions[S.state.mission.selectedDifficulty];
    if (!missionCfg) {
      return { ok: false, message: 'Configurazione missione non trovata.' };
    }

    S.state.backpack.ammo -= 1;
    S.state.stats.shotsFired += 1;
    S.state.mission.shotsFired += 1;

    resolveMutantPhase();
    resolveStatusPhase(planet, missionCfg);
    resolveWeatherPhase(planet, missionCfg);
    resolveCombatDamagePhase(planet, missionCfg);
    resolveTurnIncrementPhase();
    return resolveShotPhase(planet, missionCfg);
  }

  function attemptEscape() {
    if (!S.state.mission.active || S.state.mission.completedReady) {
      return { ok: false, message: 'Nessuna fuga disponibile in questo stato.' };
    }
    if (S.state.backpack.ammo > 0) {
      return { ok: false, message: 'Puoi tentare la fuga solo quando le munizioni sono a 0.' };
    }

    var planet = S.getPlanet(S.state.mission.planetId || S.state.player.planetId);
    var missionCfg = planet.missions[S.state.mission.selectedDifficulty];
    var roll = S.randomInt(1, 20);

    if (roll >= S.COMBAT_RULES.escapeRollTarget) {
      var expLost = Math.floor((S.state.player.exp * S.COMBAT_RULES.escapeExpLossPct) / 100);
      S.state.player.exp = Math.max(0, S.state.player.exp - expLost);
      S.state.stats.escapes += 1;

      var summary = {
        planetName: planet.name,
        difficulty: missionCfg.difficulty,
        missionName: missionCfg.name,
        roll: roll,
        turn: S.state.mission.turn,
        expLost: expLost
      };

      cleanseAllStatusesUntilEmpty('escape');
      restoreEquippedRifleDdFull();

      S.state.mission = S.createEmptyMissionState();
      S.state.ui.activeTab = 'ship';
      S.notifyUI();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('mission_escape');
      }
      return { ok: true, outcome: 'escaped', summary: summary };
    }

    resolveMutantPhase();
    resolveStatusPhase(planet, missionCfg);
    resolveWeatherPhase(planet, missionCfg);
    var combatRes = resolveCombatDamagePhase(planet, missionCfg);
    resolveTurnIncrementPhase();
    decrementPassiveStatusesPhase();
    if (S.state.player.hp <= 0) {
      return triggerMissionDefeat(planet, missionCfg);
    }
    refreshRifleTargets();
    S.notifyUI();
    return {
      ok: true,
      outcome: 'escape_failed',
      roll: roll,
      damage: combatRes.damage
    };
  }

  function completeMission() {
    var ms = S.state.mission;
    if (!ms.active || !ms.completedReady || S.toInt(ms.creepsReserve, 0) > 0 || (Array.isArray(ms.queue) && ms.queue.length > 0)) {
      return { ok: false, message: 'La missione non è ancora pronta per il completamento.' };
    }

    var planet = S.getPlanet(ms.planetId || S.state.player.planetId);
    var diff = ms.selectedDifficulty;
    var missionCfg = planet.missions[diff];
    if (!missionCfg) {
      return { ok: false, message: 'Configurazione missione non trovata.' };
    }

    restoreEquippedRifleDdFull();

    var creditsEarned = Math.max(0, S.toInt(missionCfg.creditsReward, 0));
    S.state.player.credits += creditsEarned;
    S.state.stats.creditsEarned += creditsEarned;
    S.state.stats.missionsWon[diff] = S.toInt(S.state.stats.missionsWon[diff], 0) + 1;

    var cluesMin = Math.max(0, S.toInt(missionCfg.cluesMin, 0));
    var cluesMax = Math.max(cluesMin, S.toInt(missionCfg.cluesMax, cluesMin));
    var cluesEarned = cluesMax > 0 ? S.randomInt(cluesMin, cluesMax) : 0;
    S.state.player.clues = Math.max(0, S.toInt(S.state.player.clues, 0) + cluesEarned);
    S.state.stats.cluesEarned = S.toInt(S.state.stats.cluesEarned, 0) + cluesEarned;

    var orgMin = Math.max(0, S.toInt(missionCfg.organicsMin, 0));
    var orgMax = Math.max(orgMin, S.toInt(missionCfg.organicsMax, orgMin));
    var organicsEarned = orgMax > 0 ? S.randomInt(orgMin, orgMax) : 0;
    S.state.player.organics = Math.max(0, S.toInt(S.state.player.organics, 0) + organicsEarned);
    S.state.stats.organicsEarned = S.toInt(S.state.stats.organicsEarned, 0) + organicsEarned;

    // Bonus EXP meteo a fine missione
    var weatherBonusExp = 0;
    var activeWeather = ms.weather;
    var activeWDef = activeWeather && activeWeather.id && typeof S.getWeatherDef === 'function' ? S.getWeatherDef(activeWeather.id) : null;
    if (activeWDef && S.toInt(activeWDef.expBonus, 0) > 0 && S.toInt(activeWDef.expBonusChancePct, 0) > 0) {
      var bookWeatherExpChance = (activeWeather.id !== 'cielo_limpido' && typeof S.getWeatherExpBonusChanceBonus === 'function')
        ? S.getWeatherExpBonusChanceBonus()
        : 0;
      var effExpBonusChance = Math.min(100, S.toInt(activeWDef.expBonusChancePct, 0) + bookWeatherExpChance);
      if (S.randomInt(1, 100) <= effExpBonusChance) {
        var wExpRes = S.addExp(S.toInt(activeWDef.expBonus, 0));
        weatherBonusExp = wExpRes.expAdded;
        ms.expGained += wExpRes.expAdded;
        ms.levelsGained += wExpRes.levelsGained;
      }
    }

    // Estrazione drop (prepara bozza interattiva in pendingLoot)
    var rolledItems = [];
    var rolledEquips = [];
    var rolledBooks = [];
    var table = missionCfg.dropTable || [];
    var i, entry, roll, effDrop, chance, qty;
    for (i = 0; i < table.length; i += 1) {
      entry = table[i];
      if (typeof S.isDropDiscovered === 'function' && !S.isDropDiscovered(planet.id, diff, entry)) {
        continue;
      }
      effDrop = typeof S.getEffectiveDropEntry === 'function' ? S.getEffectiveDropEntry(entry) : null;
      chance = effDrop ? effDrop.effectiveChance : S.toInt(entry.chance, 0);
      qty = effDrop ? effDrop.effectiveQty : Math.max(1, S.toInt(entry.qty, 1));
      roll = S.randomInt(1, 100);
      if (roll > chance) {
        continue;
      }
      if (entry.kind === 'equip') {
        var eqModel = S.EQUIP_MODELS[entry.id];
        if (eqModel) {
          var uid = S.formatUid(S.state.equipment.nextUid);
          S.state.equipment.nextUid += 1;
          var slotMeta = S.EQUIP_SLOTS[eqModel.slot];
          rolledEquips.push({
            kind: 'equip',
            id: eqModel.id,
            uid: uid,
            name: eqModel.name,
            slot: eqModel.slot,
            icon: slotMeta && slotMeta.icon ? slotMeta.icon : '',
            maxDd: eqModel.maxDd,
            weight: 0,
            qty: 1
          });
        }
      } else if (entry.kind === 'book') {
        var bookDef = typeof S.getBook === 'function' ? S.getBook(entry.id) : null;
        if (bookDef) {
          rolledBooks.push({
            kind: 'book',
            id: bookDef.id,
            title: bookDef.title,
            chapter: bookDef.chapter,
            name: bookDef.title + ' [Capitolo ' + bookDef.chapter + ']',
            icon: '📖',
            alreadyOwned: typeof S.hasBook === 'function' ? S.hasBook(bookDef.id) : false,
            duplicateCredits: S.toInt(bookDef.valueCredits, S.toInt(S.BOOK_DUPLICATE_CREDITS, 2000)),
            weight: 0,
            qty: 1
          });
        }
      } else if (entry.kind === 'ammo') {
        rolledItems.push({
          kind: 'ammo',
          id: 'ammo',
          name: 'Munizioni',
          icon: '',
          weight: S.AMMO_WEIGHT,
          qty: qty
        });
      } else {
        var itemDef = S.ITEMS[entry.id];
        if (itemDef) {
          rolledItems.push({
            kind: 'item',
            id: itemDef.id,
            name: itemDef.name,
            icon: itemDef.icon || '',
            weight: S.fromWeightTenths(S.toWeightTenths(itemDef.weight)),
            qty: qty
          });
        }
      }
    }

    // Eventuali drop bonus concessi da Status (es. Al rifugio)
    var statusBonusDrops = Array.isArray(ms.statusBonusDrops) ? ms.statusBonusDrops : [];
    for (i = 0; i < statusBonusDrops.length; i += 1) {
      if (statusBonusDrops[i]) {
        rolledItems.push(statusBonusDrops[i]);
      }
    }

    cleanseAllStatusesUntilEmpty('complete');

    // Global Score
    var gsKey = planet.id + '_' + diff;
    var curGsKey = typeof S.state.globalScore.activeKey === 'string'
      ? S.state.globalScore.activeKey.replace(':', '_')
      : null;
    if (curGsKey !== gsKey) {
      S.state.globalScore.activeKey = gsKey;
      S.state.globalScore.streak = 1;
    } else {
      S.state.globalScore.activeKey = gsKey;
      S.state.globalScore.streak += 1;
    }

    var streakShown = S.state.globalScore.streak;
    var gsCompleted = false;
    var gsReward = null;
    if (S.state.globalScore.streak >= S.GLOBAL_SCORE_TARGET) {
      gsCompleted = true;
      gsReward = missionCfg.globalScoreReward || { liquids: 1, credits: 100 };
      S.state.player.liquids += gsReward.liquids;
      S.state.stats.liquidsEarned += gsReward.liquids;
      S.state.player.credits += gsReward.credits;
      S.state.stats.creditsEarned += gsReward.credits;
      S.state.globalScore.streak = 0;
    }

    var draft = S.createPendingLootDraft(rolledItems, rolledEquips, rolledBooks);
    S.state.pendingLoot = draft;

    var recap = {
      planetId: planet.id,
      planetName: planet.name,
      difficulty: diff,
      missionName: missionCfg.name,
      turns: ms.turn,
      aliensKilled: ms.aliensTotal,
      mutantsKilled: S.toInt(ms.mutantsKilled, 0),
      shotsFired: ms.shotsFired,
      expGained: ms.expGained,
      weatherBonusExp: weatherBonusExp,
      levelsGained: ms.levelsGained,
      damageTaken: ms.damageTaken,
      creditsEarned: creditsEarned,
      organicsEarned: organicsEarned,
      cluesEarned: cluesEarned,
      interactiveLoot: true,
      drops: S.buildDropsSummaryFromDraft(draft),
      globalScore: {
        key: gsKey,
        streakShown: streakShown,
        streakAfter: S.state.globalScore.streak,
        target: S.GLOBAL_SCORE_TARGET,
        completed: gsCompleted,
        reward: gsReward
      }
    };

    var postTab = (S.state.preferences && S.state.preferences.postMissionTab) || 'mission';
    if (postTab !== 'map' && postTab !== 'mission' && postTab !== 'ship') {
      postTab = 'mission';
    }
    S.state.lastMissionRecap = recap;
    S.state.mission = S.createEmptyMissionState();
    S.state.ui.activeTab = postTab;

    var skipRule = typeof S.getSkipRecapRule === 'function'
      ? S.getSkipRecapRule(planet.id, diff)
      : { skipIfFull: false, skipAlways: false };
    var hasGround = typeof S.hasGroundEntries === 'function' && S.hasGroundEntries(draft);
    var shouldAutoSkip = Boolean(skipRule.skipAlways || (skipRule.skipIfFull && !hasGround));

    if (shouldAutoSkip && typeof S.commitPendingLoot === 'function') {
      S.commitPendingLoot();
      return { ok: true, recap: S.state.lastMissionRecap, skippedRecap: true };
    }

    S.notifyUI();
    return { ok: true, recap: recap, skippedRecap: false };
  }

  S.getAlienDef = getAlienDef;
  S.getHelmetVisionRange = getHelmetVisionRange;
  S.getRifleCombatStats = getRifleCombatStats;
  S.getEffectiveMutantStopRange = getEffectiveMutantStopRange;
  S.hasMutantWithinAutoStopRange = hasMutantWithinAutoStopRange;
  S.restoreEquippedRifleDdFull = restoreEquippedRifleDdFull;
  S.addCreepsToActiveMission = addCreepsToActiveMission;
  S.refreshRifleTargets = refreshRifleTargets;
  S.moveRifleTarget = moveRifleTarget;
  S.toggleTapRifleTarget = toggleTapRifleTarget;
  S.applyPureDamageToPlayer = applyPureDamageToPlayer;
  S.triggerActiveMissionDefeat = triggerActiveMissionDefeat;
  S.startSelectedMission = startSelectedMission;
  S.shootAlien = shootAlien;
  S.attemptEscape = attemptEscape;
  S.completeMission = completeMission;
})();
