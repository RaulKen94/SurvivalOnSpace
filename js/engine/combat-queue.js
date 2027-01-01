// js/engine/combat-queue.js — Coda Alieni (Orizzonte), Vista Casco, Target Fucile e Spawn Mutati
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
      isBoss: Boolean(def && def.isBoss),
      bossCode: (def && def.code && def.isBoss) ? def.code : null,
      bossStance: (def && def.isBoss) ? S.toInt(def.stance, 0) : 0,
      hp: hp,
      maxHp: hp,
      shield: shield,
      maxShield: shield
    };
  }

  function isSpecialAlien(alien) {
    return Boolean(alien && (alien.isMutant || alien.isBoss));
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
      if (q[i] && !q[i].isMutant && !q[i].isBoss) {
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
      ? S.clampInt(S.state.preferences.combatAutoStopMutantRange, 0, 10, 10)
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
      if (isSpecialAlien(q[i])) {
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
      if (pos >= 1 && pos <= maxPos && isSpecialAlien(q[pos - 1]) && q[pos - 1].hp > 0) {
        kept.push(uid);
        used[uid] = true;
      }
    }

    if (kept.length < maxCap) {
      var limit = Math.min(maxPos, q.length);
      for (i = 0; i < limit && kept.length < maxCap; i += 1) {
        if (isSpecialAlien(q[i]) && q[i].hp > 0 && !used[q[i].uid]) {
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
    if (toPos < 1 || toPos > maxPos || !isSpecialAlien(q[toPos - 1])) {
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

  function isBossStanceActiveInQueue() {
    var q = ensureMissionQueue();
    var i;
    for (i = 0; i < q.length; i += 1) {
      if (q[i] && q[i].isBoss && S.toInt(q[i].hp, 0) > 0) {
        return true;
      }
    }
    return false;
  }

  function refillQueueToBaseHorizon() {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active || isBossStanceActiveInQueue()) {
      return 0;
    }
    var q = ensureMissionQueue();
    var baseH = Math.max(1, S.toInt(S.ALIEN_QUEUE_BASE_HORIZON, 10));
    var added = 0;
    while (q.length < baseH && S.toInt(ms.creepsReserve, 0) > 0) {
      q.push(makeAlienInstance('creep'));
      ms.creepsReserve -= 1;
      added += 1;
    }
    ms.horizon = Math.max(Math.max(1, S.toInt(ms.horizon, baseH)), q.length);
    syncAliensLeft();
    return added;
  }

  function trySpawnNextBossStance(missionCfg) {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active || !ms.boss || !ms.boss.enabled || isBossStanceActiveInQueue()) {
      return null;
    }
    var bossCfg = missionCfg && missionCfg.bossConfig;
    if (!bossCfg || !Array.isArray(bossCfg.stances)) {
      return null;
    }
    if (!Array.isArray(ms.boss.spawnedStances)) {
      ms.boss.spawnedStances = [];
    }
    if (!Array.isArray(ms.boss.defeatedStances)) {
      ms.boss.defeatedStances = [];
    }
    var q = ensureMissionQueue();
    var i, stCfg, stNum, pct, reqKills, ready;
    for (i = 0; i < bossCfg.stances.length; i += 1) {
      stCfg = bossCfg.stances[i];
      if (!stCfg) {
        continue;
      }
      stNum = S.toInt(stCfg.stance, i + 1);
      if (ms.boss.spawnedStances.indexOf(stNum) !== -1) {
        continue;
      }
      if (stNum > 1 && ms.boss.defeatedStances.indexOf(stNum - 1) === -1) {
        return null;
      }
      pct = Math.max(1, S.toInt(stCfg.thresholdPct, 100));
      if (pct >= 100) {
        ready = S.toInt(ms.creepsReserve, 0) === 0 && countCreepsInQueue() === 0;
      } else {
        reqKills = Math.ceil((Math.max(1, S.toInt(ms.boss.initialCreepsTotal, 1)) * pct) / 100);
        ready = S.toInt(ms.boss.creepsKilled, 0) >= reqKills;
      }
      if (!ready) {
        return null;
      }
      var inst = makeAlienInstance(stCfg.alienId);
      q.push(inst);
      ms.boss.spawnedStances.push(stNum);
      ms.boss.activeStanceUid = inst.uid;
      ms.horizon = Math.max(Math.max(1, S.toInt(ms.horizon, 10)), q.length);
      return inst;
    }
    return null;
  }

  function recordBossStanceDefeat(alien, missionCfg) {
    var ms = S.state && S.state.mission;
    var bossCfg = missionCfg && missionCfg.bossConfig;
    var expBonus = bossCfg ? Math.max(0, S.toInt(bossCfg.stanceExpBonus, 10)) : 10;
    var expRes = expBonus > 0
      ? S.addExp(expBonus)
      : { expAdded: 0, levelsGained: 0, leveledUp: false, newLevel: S.state.player.level };
    if (ms) {
      ms.expGained += expRes.expAdded;
      ms.levelsGained += expRes.levelsGained;
    }
    var defeatEvent = null;
    var defeatedAll = false;
    if (ms && ms.boss && bossCfg && Array.isArray(bossCfg.stances)) {
      if (!Array.isArray(ms.boss.defeatedStances)) {
        ms.boss.defeatedStances = [];
      }
      var stNum = alien ? S.toInt(alien.bossStance, 0) : 0;
      if (stNum > 0 && ms.boss.defeatedStances.indexOf(stNum) === -1) {
        ms.boss.defeatedStances.push(stNum);
      }
      ms.boss.activeStanceUid = null;
      var i;
      for (i = 0; i < bossCfg.stances.length; i += 1) {
        if (bossCfg.stances[i] && S.toInt(bossCfg.stances[i].stance, 0) === stNum) {
          defeatEvent = bossCfg.stances[i].defeatEvent || null;
          break;
        }
      }
      if (ms.boss.defeatedStances.length >= bossCfg.stances.length) {
        defeatedAll = true;
        ms.boss.defeatedAll = true;
        if (S.state && S.state.stats) {
          S.state.stats.bossesDefeated = Math.max(0, S.toInt(S.state.stats.bossesDefeated, 0)) + 1;
        }
        if (bossCfg.defeatedFlag) {
          if (!S.state.storyFlags || typeof S.state.storyFlags !== 'object') {
            S.state.storyFlags = {};
          }
          S.state.storyFlags[bossCfg.defeatedFlag] = true;
        }
      }
    }
    return {
      expAdded: expRes.expAdded,
      levelsGained: expRes.levelsGained,
      leveledUp: expRes.leveledUp,
      newLevel: expRes.newLevel,
      defeatEvent: defeatEvent,
      defeatedAll: defeatedAll
    };
  }

  function bossRetreatAndSummonCreeps(bossCode, spaces, creepsCount) {
    var ms = S.state && S.state.mission;
    if (!ms || !ms.active) {
      return 0;
    }
    var q = ensureMissionQueue();
    var bossIdx = -1;
    var i;
    for (i = 0; i < q.length; i += 1) {
      if (q[i] && q[i].isBoss && S.toInt(q[i].hp, 0) > 0 && (!bossCode || q[i].bossCode === bossCode)) {
        bossIdx = i;
        break;
      }
    }
    if (bossIdx === -1) {
      return 0;
    }
    var toInsert = Math.max(1, S.toInt(creepsCount || spaces, 2));
    var spawned = [];
    for (i = 0; i < toInsert; i += 1) {
      spawned.push(makeAlienInstance('creep'));
    }
    Array.prototype.splice.apply(q, [bossIdx, 0].concat(spawned));
    ms.aliensTotal = Math.max(0, S.toInt(ms.aliensTotal, 0)) + toInsert;
    ms.horizon = Math.max(Math.max(1, S.toInt(ms.horizon, 10)), q.length);
    syncAliensLeft();
    return toInsert;
  }

  function restoreBossShield(bossCode, amount) {
    var q = ensureMissionQueue();
    var gain = Math.max(1, S.toInt(amount, 1));
    var i, alien, cap;
    for (i = 0; i < q.length; i += 1) {
      alien = q[i];
      if (alien && alien.isBoss && S.toInt(alien.hp, 0) > 0 && (!bossCode || alien.bossCode === bossCode)) {
        cap = Math.max(0, S.toInt(alien.maxShield, 0));
        if (cap > 0) {
          alien.shield = Math.min(cap, Math.max(0, S.toInt(alien.shield, 0)) + gain);
        }
        return alien.shield;
      }
    }
    return 0;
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
    if (!isBossStanceActiveInQueue()) {
      while (q.length < baseH && ms.creepsReserve > 0) {
        q.push(makeAlienInstance('creep'));
        ms.creepsReserve -= 1;
      }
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

  function spawnWaveAfterSlot1Death(missionCfg) {
    var ms = S.state.mission;
    ms.lastSpawnedEnemyIds = [];
    if (S.toInt(ms.creepsReserve, 0) <= 0) {
      return 0;
    }
    var q = ensureMissionQueue();
    var wave = [makeAlienInstance('creep')];
    ms.creepsReserve = Math.max(0, S.toInt(ms.creepsReserve, 0) - 1);

    var safeTurns = S.toInt(S.MUTANT_SAFE_TURNS, 9);
    var mutantBonusPct = typeof S.getActiveMutantSpawnBonusPct === 'function'
      ? S.getActiveMutantSpawnBonusPct()
      : 0;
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
      if (wave[wIdx] && wave[wIdx].id) {
        ms.lastSpawnedEnemyIds.push(wave[wIdx].id);
      }
    }
    ms.horizon = Math.max(Math.max(1, S.toInt(ms.horizon, 10)), q.length);
    return wave.length;
  }

  S.getAlienDef = getAlienDef;
  S.makeAlienInstance = makeAlienInstance;
  S.ensureMissionQueue = ensureMissionQueue;
  S.syncAliensLeft = syncAliensLeft;
  S.getHelmetVisionRange = getHelmetVisionRange;
  S.getRifleCombatStats = getRifleCombatStats;
  S.getEffectiveMutantStopRange = getEffectiveMutantStopRange;
  S.hasMutantWithinAutoStopRange = hasMutantWithinAutoStopRange;
  S.restoreEquippedRifleDdFull = restoreEquippedRifleDdFull;
  S.getAlienPositionByUid = getAlienPositionByUid;
  S.getTargetableMaxPos = getTargetableMaxPos;
  S.refreshRifleTargets = refreshRifleTargets;
  S.moveRifleTarget = moveRifleTarget;
  S.toggleTapRifleTarget = toggleTapRifleTarget;
  S.addCreepsToActiveMission = addCreepsToActiveMission;
  S.isBossStanceActiveInQueue = isBossStanceActiveInQueue;
  S.refillQueueToBaseHorizon = refillQueueToBaseHorizon;
  S.trySpawnNextBossStance = trySpawnNextBossStance;
  S.recordBossStanceDefeat = recordBossStanceDefeat;
  S.bossRetreatAndSummonCreeps = bossRetreatAndSummonCreeps;
  S.restoreBossShield = restoreBossShield;
  S.applyDamageToAlien = applyDamageToAlien;
  S.recordMutantKill = recordMutantKill;
  S.spawnWaveAfterSlot1Death = spawnWaveAfterSlot1Death;
})();
