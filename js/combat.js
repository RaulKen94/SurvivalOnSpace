// js/combat.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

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
      lastShot: null
    };
    S.state.lastPlayedMission = {
      planetId: planet.id,
      difficulty: diff
    };
    if (S.uiState) {
      var prefs = S.state.preferences || {};
      S.uiState.missionShowAmmo = Boolean(prefs.combatDefaultShowAmmo);
      S.uiState.missionShowWeights = Boolean(prefs.combatDefaultShowWeights);
      S.uiState.missionShowPockets = false;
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

  function triggerMissionDefeat(planet, missionCfg) {
    var expLost = Math.floor((S.state.player.exp * S.COMBAT_RULES.deathExpLossPct) / 100);
    var creditsLost = Math.floor((S.state.player.credits * S.COMBAT_RULES.deathCreditsLossPct) / 100);
    S.state.player.exp = Math.max(0, S.state.player.exp - expLost);
    S.state.player.credits = Math.max(0, S.state.player.credits - creditsLost);

    if (typeof S.cleanseAllStatuses === 'function') {
      S.cleanseAllStatuses({ reason: 'death', silent: true });
    }

    var lvData = S.getLevelData(S.state.player.level);
    S.state.player.hp = Math.min(S.COMBAT_RULES.deathRespawnHp, lvData.maxHp);
    S.state.player.shield = S.COMBAT_RULES.deathRespawnShield;
    S.state.stats.deaths += 1;

    var summary = {
      planetName: planet.name,
      difficulty: missionCfg.difficulty,
      missionName: missionCfg.name,
      turn: S.state.mission.turn,
      aliensKilled: S.state.mission.aliensTotal - S.state.mission.aliensLeft,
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
          icon: (S.ICONS && S.ICONS.stats && S.ICONS.stats.ammo) || '💥',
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

  // Fase 1: Risoluzione Status (slot 1..10 da sinistra a destra: Passivi e Trigger; il decremento durata avviene in Fase 4)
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
        } else if (def.id === 'spray_ristorativo') {
          var eqMap = (S.state.equipment && S.state.equipment.equipped) || {};
          var spraySlots = ['helmet', 'suit', 'rifle'];
          var spIdx, spInst, spModel, spGain;
          for (spIdx = 0; spIdx < spraySlots.length; spIdx += 1) {
            spInst = eqMap[spraySlots[spIdx]];
            spModel = spInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[spInst.modelId] : null;
            if (spInst && spModel) {
              spGain = S.randomInt(1, 2);
              spInst.dd = Math.min(spModel.maxDd, Math.max(0, S.toInt(spInst.dd, 0)) + spGain);
            }
          }
          S.state.mission.turnMissBonusPermille += S.toInt(def.missBonusPermille, 20);
        }
      }
    }
    return { applied: applied };
  }

  // Fase 2: Risoluzione Meteo (erosione Casco (Erosione - V) con overflow danno puro + tiri status meteo)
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

  // Fase 3: Risoluzione Danni Combattimento (scudi, vita, Dd Tuta Spaziale, eventuali status futuri)
  function resolveCombatDamagePhase(planet, missionCfg) {
    var rawDmg = Math.max(0, S.toInt(missionCfg.enemyDamage, 1));
    var suitInst = S.state.equipment.equipped.suit;
    var suitRed = 0;

    if (suitInst && suitInst.dd > 0) {
      var suitModel = S.EQUIP_MODELS[suitInst.modelId];
      suitRed = suitModel ? Math.max(0, S.toInt(suitModel.score, 0)) : 0;
      suitInst.dd = Math.max(0, suitInst.dd - 1);
    }

    var finalDmg = Math.max(0, rawDmg - suitRed);
    var dmgRes = applyDamageToPlayer(finalDmg);

    return {
      damage: finalDmg,
      shieldAbsorbed: dmgRes.shieldAbsorbed,
      hpLost: dmgRes.hpLost,
      suitReduced: suitRed
    };
  }

  // Fase 4: Incremento del turno + decremento di 1 durata residua SOLO per Status Scadenza e Trigger (Cleanse se <= 0)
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

  // Fase 5 (step 2): Decremento durata residua SOLO per Status Passivi (Cleanse se <= 0)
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

  // Fase 5: Calcolo miss -> Decremento Status Passivi -> Check JustTanked -> Outcome mancato/a segno
  function resolveShotPhase(planet, missionCfg) {
    var baseMissPermille = S.toInt(S.COMBAT_RULES.missChancePermille, 83);
    var bonusMissPermille = S.toInt(S.state.mission.turnMissBonusPermille, 0);
    var weatherObj = S.state.mission.weather;
    var wDef = weatherObj && weatherObj.id && typeof S.getWeatherDef === 'function' ? S.getWeatherDef(weatherObj.id) : null;
    var weatherMissPermille = wDef ? Math.max(0, S.toInt(wDef.missChancePct, 0)) * 10 : 0;
    var globalPatch = typeof S.getGlobalPatchBonuses === 'function'
      ? S.getGlobalPatchBonuses()
      : { hitChancePermille: 0 };
    var missPermille = Math.min(1000, Math.max(0, baseMissPermille + weatherMissPermille + bonusMissPermille - S.toInt(globalPatch.hitChancePermille, 0)));
    var isMiss = S.randomInt(1, 1000) <= missPermille;

    decrementPassiveStatusesPhase();

    if (S.state.player.hp <= 0) {
      return triggerMissionDefeat(planet, missionCfg);
    }

    if (isMiss) {
      S.state.mission.lastShot = {
        turn: S.state.mission.turn,
        hit: false,
        expAdded: 0,
        leveledUp: false,
        newLevel: S.state.player.level
      };
      S.notifyUI();
      return {
        ok: true,
        outcome: 'miss',
        hit: false,
        leveledUp: false,
        newLevel: S.state.player.level
      };
    }

    S.state.mission.aliensLeft = Math.max(0, S.state.mission.aliensLeft - 1);
    S.state.stats.aliensKilled += 1;

    var expRes = S.addExp(S.COMBAT_RULES.expPerAlien);
    S.state.mission.expGained += expRes.expAdded;
    S.state.mission.levelsGained += expRes.levelsGained;
    if (typeof S.awardPatchExpFromKill === 'function') {
      S.awardPatchExpFromKill(S.COMBAT_RULES.expPerAlien);
    }

    S.state.mission.lastShot = {
      turn: S.state.mission.turn,
      hit: true,
      expAdded: expRes.expAdded,
      leveledUp: expRes.leveledUp,
      newLevel: expRes.newLevel
    };

    if (S.state.mission.aliensLeft === 0) {
      S.state.mission.completedReady = true;
      S.notifyUI();
      return {
        ok: true,
        outcome: 'ready_complete',
        hit: true,
        leveledUp: expRes.leveledUp,
        newLevel: expRes.newLevel
      };
    }

    S.notifyUI();
    return {
      ok: true,
      outcome: 'continue',
      hit: true,
      leveledUp: expRes.leveledUp,
      newLevel: expRes.newLevel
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

      if (typeof S.cleanseAllStatuses === 'function') {
        S.cleanseAllStatuses({ reason: 'escape', silent: true });
      }

      S.state.mission = S.createEmptyMissionState();
      S.state.ui.activeTab = 'ship';
      S.notifyUI();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('mission_escape');
      }
      return { ok: true, outcome: 'escaped', summary: summary };
    }

    resolveStatusPhase(planet, missionCfg);
    resolveWeatherPhase(planet, missionCfg);
    var combatRes = resolveCombatDamagePhase(planet, missionCfg);
    resolveTurnIncrementPhase();
    decrementPassiveStatusesPhase();
    if (S.state.player.hp <= 0) {
      return triggerMissionDefeat(planet, missionCfg);
    }
    S.notifyUI();
    return {
      ok: true,
      outcome: 'escape_failed',
      roll: roll,
      damage: combatRes.damage
    };
  }

  function completeMission() {
    if (!S.state.mission.active || !S.state.mission.completedReady || S.state.mission.aliensLeft > 0) {
      return { ok: false, message: 'La missione non è ancora pronta per il completamento.' };
    }

    var planet = S.getPlanet(S.state.mission.planetId || S.state.player.planetId);
    var diff = S.state.mission.selectedDifficulty;
    var missionCfg = planet.missions[diff];
    if (!missionCfg) {
      return { ok: false, message: 'Configurazione missione non trovata.' };
    }

    var creditsEarned = Math.max(0, S.toInt(missionCfg.creditsReward, 0));
    S.state.player.credits += creditsEarned;
    S.state.stats.creditsEarned += creditsEarned;
    S.state.stats.missionsWon[diff] = S.toInt(S.state.stats.missionsWon[diff], 0) + 1;

    var cluesMin = Math.max(0, S.toInt(missionCfg.cluesMin, 0));
    var cluesMax = Math.max(cluesMin, S.toInt(missionCfg.cluesMax, cluesMin));
    var cluesEarned = cluesMax > 0 ? S.randomInt(cluesMin, cluesMax) : 0;
    S.state.player.clues = Math.max(0, S.toInt(S.state.player.clues, 0) + cluesEarned);
    S.state.stats.cluesEarned = S.toInt(S.state.stats.cluesEarned, 0) + cluesEarned;

    // Bonus EXP meteo a fine missione
    var weatherBonusExp = 0;
    var activeWeather = S.state.mission.weather;
    var activeWDef = activeWeather && activeWeather.id && typeof S.getWeatherDef === 'function' ? S.getWeatherDef(activeWeather.id) : null;
    if (activeWDef && S.toInt(activeWDef.expBonus, 0) > 0 && S.toInt(activeWDef.expBonusChancePct, 0) > 0) {
      if (S.randomInt(1, 100) <= S.toInt(activeWDef.expBonusChancePct, 0)) {
        var wExpRes = S.addExp(S.toInt(activeWDef.expBonus, 0));
        weatherBonusExp = wExpRes.expAdded;
        S.state.mission.expGained += wExpRes.expAdded;
        S.state.mission.levelsGained += wExpRes.levelsGained;
      }
    }

    // Bonus passivi globali Pezze a fine missione (cumulativi, arrotondati per eccesso)
    var endGlobalPatch = typeof S.getGlobalPatchBonuses === 'function'
      ? S.getGlobalPatchBonuses()
      : { missionExpBonusChancePct: 0, missionCreditsBonusChancePct: 0 };
    var patchBonusExp = 0;
    var patchBonusCredits = 0;
    if (endGlobalPatch.missionExpBonusChancePct > 0 && S.state.mission.expGained > 0) {
      if (S.randomInt(1, 100) <= Math.min(100, endGlobalPatch.missionExpBonusChancePct)) {
        var extraExpRaw = Math.ceil(S.state.mission.expGained * 0.25);
        var extraExpRes = S.addExp(extraExpRaw);
        patchBonusExp = extraExpRes.expAdded;
        S.state.mission.expGained += extraExpRes.expAdded;
        S.state.mission.levelsGained += extraExpRes.levelsGained;
      }
    }
    if (endGlobalPatch.missionCreditsBonusChancePct > 0 && creditsEarned > 0) {
      if (S.randomInt(1, 100) <= Math.min(100, endGlobalPatch.missionCreditsBonusChancePct)) {
        patchBonusCredits = Math.ceil(creditsEarned * 0.30);
        S.state.player.credits += patchBonusCredits;
        S.state.stats.creditsEarned += patchBonusCredits;
        creditsEarned += patchBonusCredits;
      }
    }

    // Estrazione drop (prepara bozza interattiva in pendingLoot)
    var rolledItems = [];
    var rolledPatches = [];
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
            duplicateCredits: S.toInt(S.BOOK_DUPLICATE_CREDITS, 2000),
            weight: 0,
            qty: 1
          });
        }
      } else if (entry.kind === 'patch') {
        var patchState = typeof S.ensurePatchesState === 'function' ? S.ensurePatchesState() : { nextUid: 1 };
        var pUid = typeof S.formatPatchUid === 'function' ? S.formatPatchUid(patchState.nextUid) : ('PZ-' + patchState.nextUid);
        patchState.nextUid += 1;
        rolledPatches.push({
          kind: 'patch',
          id: 'pezza',
          uid: pUid,
          name: 'Pezza',
          weight: S.fromWeightTenths(S.toWeightTenths(S.PATCH_WEIGHT || 0.1)),
          dd: S.PATCH_DEFAULT_DD || 3,
          maxDd: S.PATCH_DEFAULT_DD || 3,
          level: 1,
          exp: 0,
          buffs: [],
          qty: 1
        });
      } else if (entry.kind === 'ammo') {
        rolledItems.push({
          kind: 'ammo',
          id: 'ammo',
          name: 'Munizioni',
          icon: (S.ICONS && S.ICONS.stats && S.ICONS.stats.ammo) || '💥',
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

    var statusDrops = Array.isArray(S.state.mission.statusBonusDrops) ? S.state.mission.statusBonusDrops : [];
    var sdIdx;
    for (sdIdx = 0; sdIdx < statusDrops.length; sdIdx += 1) {
      rolledItems.push(statusDrops[sdIdx]);
    }

    if (typeof S.cleanseAllStatuses === 'function') {
      S.cleanseAllStatuses({ reason: 'complete', silent: true });
    }

    // Aggiornamento Global Score (10/10 stessa difficoltà e pianeta; cambio difficoltà azzera)
    var gsKey = planet.id + '_' + diff;
    if (S.state.globalScore.activeKey !== gsKey) {
      S.state.globalScore.activeKey = gsKey;
      S.state.globalScore.streak = 1;
    } else {
      S.state.globalScore.streak += 1;
    }

    var streakShown = S.state.globalScore.streak;
    var gsCompleted = false;
    var gsReward = null;
    if (S.state.globalScore.streak >= S.GLOBAL_SCORE_TARGET) {
      gsCompleted = true;
      gsReward = missionCfg.globalScoreReward || { liquids: 1, credits: 100 };
      var bonusLiq = Math.max(0, S.toInt(gsReward.liquids, 0));
      var bonusCr = Math.max(0, S.toInt(gsReward.credits, 0));
      S.state.player.liquids += bonusLiq;
      S.state.stats.liquidsEarned += bonusLiq;
      S.state.player.credits += bonusCr;
      S.state.stats.creditsEarned += bonusCr;
      S.state.globalScore.streak = 0;
    }

    var draft = S.createPendingLootDraft(rolledItems, rolledEquips, rolledBooks, rolledPatches);
    S.state.pendingLoot = draft;

    var recap = {
      planetId: planet.id,
      planetName: planet.name,
      difficulty: diff,
      missionName: missionCfg.name,
      turns: S.state.mission.turn,
      aliensKilled: S.state.mission.aliensTotal,
      shotsFired: S.state.mission.shotsFired,
      expGained: S.state.mission.expGained,
      weatherBonusExp: weatherBonusExp,
      patchBonusExp: patchBonusExp,
      levelsGained: S.state.mission.levelsGained,
      damageTaken: S.state.mission.damageTaken,
      creditsEarned: creditsEarned,
      patchBonusCredits: patchBonusCredits,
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
    S.notifyUI();
    return { ok: true, recap: recap };
  }

  S.applyPureDamageToPlayer = applyPureDamageToPlayer;
  S.startSelectedMission = startSelectedMission;
  S.shootAlien = shootAlien;
  S.attemptEscape = attemptEscape;
  S.completeMission = completeMission;
})();
