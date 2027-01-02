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

  function getActiveStatusDefs() {
    var slots = ensureStatusSlots();
    var list = [];
    var i, entry, def;
    for (i = 0; i < slots.length; i += 1) {
      entry = slots[i];
      if (!entry) {
        continue;
      }
      def = getStatusDef(entry.id);
      if (def) {
        list.push({ slotIndex: i, entry: entry, def: def });
      }
    }
    return list;
  }

  function computeModifiedHeal(rawAmount) {
    var amt = Math.max(0, S.toInt(rawAmount, 0));
    if (amt <= 0) {
      return 0;
    }
    var pid = (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var active = getActiveStatusDefs();
    var i, def, params, penalty;
    for (i = 0; i < active.length; i += 1) {
      def = active[i].def;
      if (def.passiveMods && def.passiveMods.healPenaltyRangeFromPlanet) {
        params = (def.planetParams && def.planetParams[pid]) || { minPenalty: 4, maxPenalty: 6 };
        penalty = S.randomInt(params.minPenalty, params.maxPenalty);
        amt = Math.max(0, amt - penalty);
      }
    }
    return amt;
  }

  function computeModifiedShield(rawAmount) {
    var amt = Math.max(0, S.toInt(rawAmount, 0));
    if (amt <= 0) {
      return 0;
    }
    var pid = (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var active = getActiveStatusDefs();
    var i, def, params, cut;
    for (i = 0; i < active.length; i += 1) {
      def = active[i].def;
      if (def.passiveMods && def.passiveMods.shieldBonusFlat) {
        amt += Math.max(0, S.toInt(def.passiveMods.shieldBonusFlat, 0));
      }
    }
    for (i = 0; i < active.length; i += 1) {
      def = active[i].def;
      if (!def.passiveMods) {
        continue;
      }
      if (def.passiveMods.shieldPenaltyFlatFromPlanet) {
        params = (def.planetParams && def.planetParams[pid]) || { shieldPenalty: 2 };
        amt = Math.max(0, amt - Math.max(0, S.toInt(params.shieldPenalty, 2)));
      }
      if (amt > 0 && def.passiveMods.shieldPenaltyRangeFromPlanet) {
        params = (def.planetParams && def.planetParams[pid]) || { minPenalty: 4, maxPenalty: 6 };
        cut = S.randomInt(params.minPenalty, params.maxPenalty);
        amt = Math.max(0, amt - cut);
      }
    }
    return amt;
  }

  function canConsumeEffervescent() {
    var active = getActiveStatusDefs();
    var i;
    for (i = 0; i < active.length; i += 1) {
      if (active[i].def.blocksEffervescent) {
        return false;
      }
    }
    return true;
  }

  function getActiveMutantSpawnBonusPct() {
    var active = getActiveStatusDefs();
    var total = 0;
    var i;
    for (i = 0; i < active.length; i += 1) {
      total += S.toInt(active[i].def.mutantSpawnBonusPct, 0);
    }
    return total;
  }

  function getActiveBossAttackRangeBonus() {
    var active = getActiveStatusDefs();
    var total = 0;
    var i;
    for (i = 0; i < active.length; i += 1) {
      total += S.toInt(active[i].def.bossAttackRangeBonus, 0);
    }
    return total;
  }

  function getActiveBlockedItemMinWeight(planetId) {
    var pid = planetId || (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var active = getActiveStatusDefs();
    var best = null;
    var i, def, params, minTenths;
    for (i = 0; i < active.length; i += 1) {
      def = active[i].def;
      if (def.passiveMods && def.passiveMods.blockItemMinWeightFromPlanet) {
        params = (def.planetParams && def.planetParams[pid]) || { blockedMinWeight: 10 };
        minTenths = S.toWeightTenths(params.blockedMinWeight);
        if (!best || minTenths < best.minWeightTenths) {
          best = { blocked: true, minWeightTenths: minTenths, statusId: def.id };
        }
      }
    }
    return best;
  }

  function getActiveItemUsePureDamage() {
    var active = getActiveStatusDefs();
    var totalDamage = 0;
    var names = [];
    var i, def, dmg;
    for (i = 0; i < active.length; i += 1) {
      def = active[i].def;
      dmg = S.toInt(def.pureDamageOnItemUse, 0);
      if (dmg > 0) {
        totalDamage += dmg;
        names.push(def.name || def.id);
      }
    }
    return { totalDamage: totalDamage, names: names };
  }

  function executeStatusTurnEffects(def, ctx) {
    if (!def || !ctx) {
      return;
    }
    var planetId = ctx.planetId || 'earth';
    var lv = ctx.lv;
    if (def.type === 'passive') {
      var passiveMiss = S.toInt(def.missBonusPermille, 0);
      if (passiveMiss !== 0 && S.state && S.state.mission) {
        S.state.mission.turnMissBonusPermille += passiveMiss;
      }
    } else if (def.type === 'trigger' && Array.isArray(def.turnEffects)) {
      var ei, ef, params;
      for (ei = 0; ei < def.turnEffects.length; ei += 1) {
        ef = def.turnEffects[ei];
        if (!ef || !ef.type) {
          continue;
        }
        if (ef.type === 'shield_range') {
          var rawSh = S.randomInt(Math.max(1, S.toInt(ef.min, 1)), Math.max(1, S.toInt(ef.max, 1)));
          var effSh = computeModifiedShield(rawSh);
          if (effSh > 0) {
            S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effSh);
          }
        } else if (ef.type === 'turn_miss_bonus') {
          S.state.mission.turnMissBonusPermille += S.toInt(ef.permille, 0);
        } else if (ef.type === 'bonus_mission_drops') {
          if (typeof ctx.rollBonusDrops === 'function') {
            ctx.rollBonusDrops(ef.maxPicks, ef.minDropChance, ef.rollChance);
          }
        } else if (ef.type === 'pure_damage_pct_planet') {
          params = (def.planetParams && def.planetParams[planetId]) || { hpPct: ef.fallbackHpPct || 2, minDmg: ef.fallbackMinDmg || 2 };
          var pureDmg = Math.max(params.minDmg, Math.floor((lv.maxHp * params.hpPct) / 100));
          if (typeof ctx.applyPureDamage === 'function') {
            ctx.applyPureDamage(pureDmg);
          }
        } else if (ef.type === 'equip_corrosion') {
          var rollSlot = S.randomInt(1, 3);
          var eqMapC = (S.state.equipment && S.state.equipment.equipped) || {};
          var eqHelmet = eqMapC.helmet;
          var eqSuit = eqMapC.suit;
          var eqRifle = eqMapC.rifle;
          var rifleLoss = S.toInt(ef.rifleRecoil, 2);
          if (rollSlot === 1 && eqHelmet) {
            eqHelmet.dd = Math.max(0, S.toInt(eqHelmet.dd, 0) - S.toInt(ef.helmetLoss, 5));
          } else if (rollSlot === 2 && eqSuit) {
            eqSuit.dd = Math.max(0, S.toInt(eqSuit.dd, 0) - S.randomInt(S.toInt(ef.suitMin, 3), S.toInt(ef.suitMax, 6)));
          } else if (rollSlot === 3) {
            rifleLoss += S.randomInt(S.toInt(ef.rifleMin, 5), S.toInt(ef.rifleMax, 10));
          }
          if (eqRifle) {
            eqRifle.dd = Math.max(0, S.toInt(eqRifle.dd, 0) - rifleLoss);
          }
        } else if (ef.type === 'shield_loss_planet') {
          params = (def.planetParams && def.planetParams[planetId]) || { shieldLoss: ef.fallbackLoss || 2 };
          var shLoss = Math.max(0, S.toInt(params.shieldLoss, 2));
          if (shLoss > 0) {
            S.state.player.shield = Math.max(0, S.state.player.shield - shLoss);
          }
        } else if (ef.type === 'pure_damage_if_no_shield') {
          if (S.toInt(S.state.player.shield, 0) <= 0 && typeof ctx.applyPureDamage === 'function') {
            ctx.applyPureDamage(Math.max(1, S.toInt(ef.damage, 1)));
          }
        } else if (ef.type === 'boss_restore_shield') {
          if (typeof S.restoreBossShield === 'function') {
            S.restoreBossShield(ef.bossCode, Math.max(1, S.toInt(ef.amount, 1)));
          }
        } else if (ef.type === 'repair_equipped_slots') {
          var eqMap = (S.state.equipment && S.state.equipment.equipped) || {};
          var slotNames = Array.isArray(ef.slots) ? ef.slots : [];
          var spIdx, spInst, spModel, spGain, prevSpDd, actualSpGain;
          for (spIdx = 0; spIdx < slotNames.length; spIdx += 1) {
            spInst = eqMap[slotNames[spIdx]];
            spModel = spInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[spInst.modelId] : null;
            if (spInst && spModel) {
              prevSpDd = Math.max(0, S.toInt(spInst.dd, 0));
              spGain = S.randomInt(Math.max(1, S.toInt(ef.min, 1)), Math.max(1, S.toInt(ef.max, 2)));
              spInst.dd = Math.min(spModel.maxDd, prevSpDd + spGain);
              actualSpGain = spInst.dd - prevSpDd;
              if (actualSpGain > 0 && typeof S.recordDurabilityRestored === 'function') {
                S.recordDurabilityRestored(actualSpGain);
              }
            }
          }
        } else if (ef.type === 'repair_equipped_slots_planet') {
          var eqMapP = (S.state.equipment && S.state.equipment.equipped) || {};
          var slotNamesP = Array.isArray(ef.slots) ? ef.slots : [];
          var rpParams = (def.planetParams && def.planetParams[planetId]) ||
            (def.planetParams && def.planetParams.moon) ||
            (def.planetParams && def.planetParams.earth) ||
            { repairAmount: ef.fallbackAmount || 3 };
          var repAmt = Math.max(0, S.toInt(rpParams.repairAmount, ef.fallbackAmount || 3));
          if (repAmt > 0) {
            var rpIdx, rpInst, rpModel, prevRpDd, actualRpGain;
            for (rpIdx = 0; rpIdx < slotNamesP.length; rpIdx += 1) {
              rpInst = eqMapP[slotNamesP[rpIdx]];
              rpModel = rpInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[rpInst.modelId] : null;
              if (rpInst && rpModel) {
                prevRpDd = Math.max(0, S.toInt(rpInst.dd, 0));
                rpInst.dd = Math.min(rpModel.maxDd, prevRpDd + repAmt);
                actualRpGain = rpInst.dd - prevRpDd;
                if (actualRpGain > 0 && typeof S.recordDurabilityRestored === 'function') {
                  S.recordDurabilityRestored(actualRpGain);
                }
              }
            }
          }
        }
      }
    }
    if (typeof def.onTurn === 'function') {
      def.onTurn(ctx);
    }
  }

  function triggerExpiryStatusEffect(entry, def, opts) {
    if (!entry || !def || def.type !== 'expiry') {
      return;
    }
    var expEff = def.expiryEffect || null;
    if (expEff && expEff.type === 'add_creeps_planet') {
      var reason = (opts && opts.reason) || '';
      var ignoreList = Array.isArray(expEff.ignoreReasons) ? expEff.ignoreReasons : ['death', 'escape', 'complete'];
      if (ignoreList.indexOf(reason) !== -1) {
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
    } else if (expEff && expEff.type === 'normal_damage') {
      var ndReason = (opts && opts.reason) || '';
      var ndIgnore = Array.isArray(expEff.ignoreReasons) ? expEff.ignoreReasons : ['death', 'escape', 'complete', 'out_of_mission'];
      if (ndIgnore.indexOf(ndReason) !== -1 || !S.state || !S.state.mission || !S.state.mission.active) {
        return;
      }
      var nDmg = Math.max(0, S.toInt(expEff.damage, 0));
      if (nDmg > 0) {
        var nShAbs = Math.min(Math.max(0, S.toInt(S.state.player.shield, 0)), nDmg);
        var nHpLoss = nDmg - nShAbs;
        S.state.player.shield = Math.max(0, S.toInt(S.state.player.shield, 0) - nShAbs);
        S.state.player.hp = Math.max(0, S.toInt(S.state.player.hp, 0) - nHpLoss);
        S.state.mission.damageTaken = Math.max(0, S.toInt(S.state.mission.damageTaken, 0)) + nDmg;
      }
    } else if (expEff && expEff.type === 'boss_retreat_summon_creeps') {
      var brReason = (opts && opts.reason) || '';
      var brIgnore = Array.isArray(expEff.ignoreReasons) ? expEff.ignoreReasons : ['death', 'escape', 'complete', 'out_of_mission'];
      if (brIgnore.indexOf(brReason) !== -1 || !S.state || !S.state.mission || !S.state.mission.active) {
        return;
      }
      if (typeof S.bossRetreatAndSummonCreeps === 'function') {
        S.bossRetreatAndSummonCreeps(expEff.bossCode, Math.max(1, S.toInt(expEff.spaces, 2)), Math.max(1, S.toInt(expEff.creeps, 2)));
      }
    } else if (expEff && expEff.type === 'heal_pct') {
      var lv = S.getLevelData(S.state.player.level);
      var pctVal = expEff.pct !== undefined ? S.toInt(expEff.pct, 35) : S.toInt(def.healPct, 35);
      var rawHeal = Math.max(1, Math.round((lv.maxHp * pctVal) / 100));
      var effectiveHeal = computeModifiedHeal(rawHeal);
      if (effectiveHeal > 0) {
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effectiveHeal);
      }
    } else if (expEff && expEff.type === 'shield_flat_planet') {
      var shPid = (S.state && S.state.mission && S.state.mission.active && S.state.mission.planetId) ||
        (S.state && S.state.player && S.state.player.planetId) || 'moon';
      var shParams = (def.planetParams && def.planetParams[shPid]) ||
        (def.planetParams && def.planetParams.moon) ||
        (def.planetParams && def.planetParams.earth) ||
        { shieldAmount: expEff.fallbackAmount || 14 };
      var rawSh = Math.max(0, S.toInt(shParams.shieldAmount, expEff.fallbackAmount || 14));
      var effSh = computeModifiedShield(rawSh);
      if (effSh > 0) {
        var shLv = S.getLevelData(S.state.player.level);
        S.state.player.shield = Math.min(shLv.maxShield, S.state.player.shield + effSh);
      }
    } else if (expEff && expEff.type === 'weather_report_modal') {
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
    if (typeof def.onExpiry === 'function') {
      def.onExpiry(entry, opts);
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
  S.getActiveMutantSpawnBonusPct = getActiveMutantSpawnBonusPct;
  S.getActiveBossAttackRangeBonus = getActiveBossAttackRangeBonus;
  S.getActiveBlockedItemMinWeight = getActiveBlockedItemMinWeight;
  S.getActiveItemUsePureDamage = getActiveItemUsePureDamage;
  S.executeStatusTurnEffects = executeStatusTurnEffects;
  S.getAnalyzedWeatherCount = getAnalyzedWeatherCount;
  S.getTotalDifficultyScore = getTotalDifficultyScore;
})();
