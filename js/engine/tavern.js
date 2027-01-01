// js/tavern.js — Locanda Intergalattica: orologio sincronizzato, NPC, dialoghi, servizi e Almanacco
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  // Orologio sincronizzato 1-shot via header HTTP Date (0 letture/scritture Firestore)
  var clockState = {
    synced: false,
    syncing: false,
    baseUtcMs: 0,
    perfOriginMs: 0
  };

  function syncServerClock() {
    if (clockState.syncing || typeof window === 'undefined' || typeof fetch !== 'function') {
      return Promise.resolve(false);
    }
    var proto = window.location && window.location.protocol;
    if (proto !== 'http:' && proto !== 'https:') {
      return Promise.resolve(false);
    }
    clockState.syncing = true;
    var reqStart = (window.performance && typeof performance.now === 'function')
      ? performance.now()
      : Date.now();
    var basePath = (window.location.pathname || '/');
    var url = basePath + '?_clock=' + Date.now();

    return fetch(url, { method: 'HEAD', cache: 'no-store' }).then(
      function (res) {
        clockState.syncing = false;
        var dateHeader = res && res.headers ? res.headers.get('Date') : null;
        if (!dateHeader) {
          return false;
        }
        var parsedMs = Date.parse(dateHeader);
        if (!isFinite(parsedMs)) {
          return false;
        }
        var reqEnd = (window.performance && typeof performance.now === 'function')
          ? performance.now()
          : Date.now();
        var halfRtt = Math.max(0, Math.round((reqEnd - reqStart) / 2));
        clockState.baseUtcMs = parsedMs + halfRtt;
        clockState.perfOriginMs = reqEnd;
        clockState.synced = true;
        return true;
      },
      function () {
        clockState.syncing = false;
        return false;
      }
    );
  }

  function getSyncedNowDate() {
    if (clockState.synced && typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return new Date(clockState.baseUtcMs + (performance.now() - clockState.perfOriginMs));
    }
    return new Date();
  }

  function isClockServerSynced() {
    return Boolean(clockState.synced);
  }

  function formatGameClock(dateObj, formatPref) {
    var d = dateObj instanceof Date ? dateObj : getSyncedNowDate();
    var fmt = formatPref || (S.state && S.state.preferences && S.state.preferences.clockFormat) || '24h';
    var h = d.getHours();
    var m = d.getMinutes();
    var mm = String(m).padStart(2, '0');
    if (fmt === '12h') {
      var suffix = h >= 12 ? 'PM' : 'AM';
      var h12 = h % 12;
      if (h12 === 0) {
        h12 = 12;
      }
      return h12 + ':' + mm + ' ' + suffix;
    }
    return String(h).padStart(2, '0') + ':' + mm;
  }

  function getTavernTimeStatus(planetId, customDate) {
    var d = customDate instanceof Date ? customDate : getSyncedNowDate();
    var h = d.getHours();
    var m = d.getMinutes();
    var isClosed = (h === 0 && m >= 1) || (h >= 1 && h <= 5);
    var isClosingSoon = h === 23 || (h === 0 && m === 0);
    var isOpen = !isClosed;
    var period = isClosed ? 'closed' : (h >= 6 && h <= 11 ? 'morning' : 'afternoon');
    return {
      planetId: planetId || 'earth',
      date: d,
      hours: h,
      minutes: m,
      isOpen: isOpen,
      isClosed: isClosed,
      isClosingSoon: isClosingSoon,
      period: period,
      clockText: formatGameClock(d)
    };
  }

  var TAVERNS = S.TAVERNS || {};
  var TAVERN_NPCS = S.TAVERN_NPCS || {};

  function ensureTavernState() {
    if (!S.state) {
      return { metNpcs: {}, facts: {} };
    }
    if (!S.state.tavern || typeof S.state.tavern !== 'object' || Array.isArray(S.state.tavern)) {
      S.state.tavern = { metNpcs: {}, facts: {} };
    }
    if (!S.state.tavern.metNpcs || typeof S.state.tavern.metNpcs !== 'object') {
      S.state.tavern.metNpcs = {};
    }
    if (!S.state.tavern.facts || typeof S.state.tavern.facts !== 'object') {
      S.state.tavern.facts = {};
    }
    if (!S.state.storyFlags || typeof S.state.storyFlags !== 'object') {
      S.state.storyFlags = {};
    }
    return S.state.tavern;
  }

  function hasStoryFlag(flag) {
    return Boolean(S.state && S.state.storyFlags && S.state.storyFlags[flag]);
  }

  function getTavernConfig(planetId) {
    return TAVERNS[planetId || 'earth'] || null;
  }

  function getTavernNpcsForPlanet(planetId) {
    return TAVERN_NPCS[planetId || 'earth'] || [];
  }

  function getTavernNpc(planetId, npcId) {
    var list = getTavernNpcsForPlanet(planetId);
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].id === npcId) {
        return list[i];
      }
    }
    return null;
  }

  function isNpcPresentInPeriod(npc, period) {
    if (!npc || period === 'closed' || npc.almanacOnly || npc.schedule === 'none') {
      return false;
    }
    if (npc.schedule === 'always' || npc.schedule === 'day') {
      return true;
    }
    if (npc.schedule === 'morning') {
      return period === 'morning';
    }
    if (npc.schedule === 'afternoon') {
      return period === 'afternoon';
    }
    return true;
  }

  function getPresentTavernNpcs(planetId, customDate) {
    var status = getTavernTimeStatus(planetId, customDate);
    var all = getTavernNpcsForPlanet(planetId);
    var out = [];
    var i;
    for (i = 0; i < all.length; i += 1) {
      if (isNpcPresentInPeriod(all[i], status.period)) {
        out.push(all[i]);
      }
    }
    return out;
  }

  function isNpcMet(planetId, npcId) {
    var tv = ensureTavernState();
    return Boolean(tv.metNpcs[(planetId || 'earth') + ':' + npcId]);
  }

  function hasTavernFact(factId) {
    var tv = ensureTavernState();
    return Boolean(tv.facts[factId]);
  }

  function unlockTavernFact(factId) {
    if (!factId) {
      return false;
    }
    var tv = ensureTavernState();
    if (tv.facts[factId]) {
      return false;
    }
    tv.facts[factId] = true;
    return true;
  }

  function checkStoryCondition(cond) {
    if (!cond || typeof cond !== 'object') {
      return true;
    }
    var i;
    if (Array.isArray(cond.requiresFlags)) {
      for (i = 0; i < cond.requiresFlags.length; i += 1) {
        if (!hasStoryFlag(cond.requiresFlags[i])) {
          return false;
        }
      }
    }
    if (Array.isArray(cond.forbidFlags)) {
      for (i = 0; i < cond.forbidFlags.length; i += 1) {
        if (hasStoryFlag(cond.forbidFlags[i])) {
          return false;
        }
      }
    }
    if (Array.isArray(cond.requiresAnyFlags) && cond.requiresAnyFlags.length > 0) {
      var anyOk = false;
      for (i = 0; i < cond.requiresAnyFlags.length; i += 1) {
        if (hasStoryFlag(cond.requiresAnyFlags[i])) {
          anyOk = true;
          break;
        }
      }
      if (!anyOk) {
        return false;
      }
    }
    return true;
  }

  function applyStoryEffects(node) {
    if (!node || typeof node !== 'object') {
      return false;
    }
    ensureTavernState();
    var changed = false;
    var i, flagName, fId;
    if (Array.isArray(node.setFlags)) {
      for (i = 0; i < node.setFlags.length; i += 1) {
        flagName = node.setFlags[i];
        if (flagName && !S.state.storyFlags[flagName]) {
          S.state.storyFlags[flagName] = true;
          changed = true;
        }
      }
    }
    if (node.factId && unlockTavernFact(node.factId)) {
      changed = true;
    }
    if (Array.isArray(node.unlockFacts)) {
      for (i = 0; i < node.unlockFacts.length; i += 1) {
        fId = node.unlockFacts[i];
        if (fId && unlockTavernFact(fId)) {
          changed = true;
        }
      }
    }
    return changed;
  }

  function resolveNpcOpeningDialogue(planetId, npcId, firstTime) {
    var npc = getTavernNpc(planetId, npcId);
    if (!npc) {
      return { text: '', mode: 'root' };
    }
    if (Array.isArray(npc.greetings)) {
      var i, g;
      for (i = 0; i < npc.greetings.length; i += 1) {
        g = npc.greetings[i];
        if (g && checkStoryCondition(g)) {
          if (applyStoryEffects(g)) {
            S.notifyUI();
            if (typeof S.cloudAutoSave === 'function') {
              S.cloudAutoSave('tavern_story');
            }
          }
          return {
            text: g.text || npc.greeting || '',
            mode: g.mode || 'root'
          };
        }
      }
    }
    return {
      text: (!firstTime && npc.greetingRepeat) ? npc.greetingRepeat : (npc.greeting || ''),
      mode: 'root'
    };
  }

  function getAvailableNpcChoices(planetId, npcId, currentMode) {
    var npc = getTavernNpc(planetId, npcId);
    if (!npc || !Array.isArray(npc.choices)) {
      return [];
    }
    var mode = currentMode || 'root';
    var out = [];
    var i, ch, allowedModes;
    for (i = 0; i < npc.choices.length; i += 1) {
      ch = npc.choices[i];
      if (!ch) {
        continue;
      }
      allowedModes = Array.isArray(ch.onlyInModes) ? ch.onlyInModes : ['root'];
      if (allowedModes.indexOf(mode) === -1) {
        continue;
      }
      if (!checkStoryCondition(ch)) {
        continue;
      }
      out.push(ch);
    }
    return out;
  }

  function executeTavernDialogueChoice(planetId, npcId, choiceId) {
    var npc = getTavernNpc(planetId, npcId);
    if (!npc || !Array.isArray(npc.choices)) {
      return { ok: false, message: 'Scelta non trovata.' };
    }
    var choice = null;
    var i;
    for (i = 0; i < npc.choices.length; i += 1) {
      if (npc.choices[i] && npc.choices[i].id === choiceId) {
        choice = npc.choices[i];
        break;
      }
    }
    if (!choice) {
      return { ok: false, message: 'Scelta non valida.' };
    }
    if (!checkStoryCondition(choice)) {
      return { ok: false, message: 'Hai già preso la tua decisione.' };
    }
    var cost = Math.max(0, S.toInt(choice.costCredits, 0));
    if (cost > 0) {
      if (S.toInt(S.state.player.credits, 0) < cost) {
        return { ok: false, message: 'Crediti insufficienti.' };
      }
      S.state.player.credits -= cost;
      if (S.state.stats) {
        S.state.stats.creditsSpent = Math.max(0, S.toInt(S.state.stats.creditsSpent, 0)) + cost;
      }
    }
    var changed = applyStoryEffects(choice) || cost > 0;
    if (changed) {
      S.notifyUI();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('tavern_story');
      }
    }
    return {
      ok: true,
      reply: choice.reply || '',
      nextMode: choice.nextMode || 'replied',
      toastText: choice.toastText || null
    };
  }

  function markNpcMet(planetId, npcId) {
    var pid = planetId || 'earth';
    var npc = getTavernNpc(pid, npcId);
    if (!npc) {
      return { ok: false };
    }
    var tv = ensureTavernState();
    var key = pid + ':' + npcId;
    var firstTime = !tv.metNpcs[key];
    tv.metNpcs[key] = true;
    var changed = firstTime;
    if (npc.facts && npc.facts.length > 0 && npc.facts[0].id) {
      if (unlockTavernFact(npc.facts[0].id)) {
        changed = true;
      }
    }
    if (Array.isArray(npc.onFirstMeetFlags)) {
      var fi, fl;
      for (fi = 0; fi < npc.onFirstMeetFlags.length; fi += 1) {
        fl = npc.onFirstMeetFlags[fi];
        if (fl && !S.state.storyFlags[fl]) {
          S.state.storyFlags[fl] = true;
          changed = true;
        }
      }
    }
    if (changed) {
      S.notifyUI();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('tavern_meet');
      }
    }
    return { ok: true, firstTime: firstTime };
  }

  function formatNpcText(rawText) {
    var playerName = (S.state && S.state.player && S.state.player.name) || 'Esploratore';
    return String(rawText || '').replace(/\{\{playerName\}\}/g, playerName);
  }

  function getAlmanacPlanetSummary(planetId) {
    var pid = planetId || 'earth';
    var planet = (S.PLANETS && S.PLANETS[pid]) || { name: pid };
    var npcs = getTavernNpcsForPlanet(pid);
    var totalFacts = 0;
    var unlockedFacts = 0;
    var metCount = 0;
    var entries = [];
    var i, j, npc, met, factsOut, f, isUnlocked, fText;

    for (i = 0; i < npcs.length; i += 1) {
      npc = npcs[i];
      met = isNpcMet(pid, npc.id) || Boolean(npc.unlockByFlag && hasStoryFlag(npc.unlockByFlag));
      if (met) {
        metCount += 1;
      }
      factsOut = [];
      for (j = 0; j < (npc.facts || []).length; j += 1) {
        f = npc.facts[j];
        totalFacts += 1;
        isUnlocked = hasTavernFact(f.id) || Boolean(f.unlockByFlag && hasStoryFlag(f.unlockByFlag));
        if (isUnlocked) {
          unlockedFacts += 1;
        }
        fText = isUnlocked
          ? (typeof f.getText === 'function' ? f.getText() : f.text)
          : null;
        factsOut.push({
          id: f.id,
          unlocked: isUnlocked,
          text: fText
        });
      }
      entries.push({
        id: npc.id,
        name: npc.name,
        role: npc.role,
        scheduleLabel: npc.scheduleLabel,
        portrait: npc.portrait,
        met: met,
        facts: factsOut
      });
    }

    var pct = totalFacts > 0 ? Math.floor((unlockedFacts * 100) / totalFacts) : 0;
    return {
      planetId: pid,
      planetName: planet.name,
      totalNpcs: npcs.length,
      metCount: metCount,
      totalFacts: totalFacts,
      unlockedFacts: unlockedFacts,
      completionPct: pct,
      entries: entries
    };
  }

  function isTavernDrinkFree(planetId) {
    var cfg = getTavernConfig(planetId || 'earth');
    var fd = cfg && cfg.freeDrink;
    if (!fd || !fd.unlockedFlag || !fd.usedFlag) {
      return false;
    }
    return hasStoryFlag(fd.unlockedFlag) && !hasStoryFlag(fd.usedFlag);
  }

  function buyTavernDrink(planetId) {
    var pid = planetId || 'earth';
    var cfg = getTavernConfig(pid);
    if (!cfg) {
      return { ok: false, message: 'Locanda non trovata.' };
    }
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    if (typeof S.canConsumeEffervescent === 'function' && !S.canConsumeEffervescent()) {
      return {
        ok: false,
        blockedByEffervescence: true,
        message: 'Non puoi bere il drink finché lo status Effervescenza è attivo.'
      };
    }
    var isFree = isTavernDrinkFree(pid);
    var cost = isFree ? 0 : Math.max(0, S.toInt(cfg.drinkCostCredits, 150));
    if (S.toInt(S.state.player.credits, 0) < cost) {
      return { ok: false, message: 'Crediti insufficienti.' };
    }
    if (isFree && cfg.freeDrink && cfg.freeDrink.usedFlag) {
      ensureTavernState();
      S.state.storyFlags[cfg.freeDrink.usedFlag] = true;
    } else {
      S.state.player.credits -= cost;
      if (S.state.stats) {
        S.state.stats.creditsSpent = Math.max(0, S.toInt(S.state.stats.creditsSpent, 0)) + cost;
      }
    }
    var lv = S.getLevelData(S.state.player.level);
    S.state.player.hp = lv.maxHp;
    if (typeof S.addStatus === 'function') {
      S.addStatus('riposato', { silent: true });
      S.addStatus('effervescenza', { silent: true });
    }
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('tavern_drink');
    }
    return {
      ok: true,
      freeByJimmy: isFree,
      message: isFree
        ? ((cfg.freeDrink && cfg.freeDrink.toastText) || 'Drink gratuito! Vita ripristinata al 100%, ottenuti Riposato ed Effervescenza.')
        : 'Vita ripristinata al 100%, ottenuti Riposato ed Effervescenza.'
    };
  }

  function getTavernRepairPreview(planetId, slotKey, requestedSteps) {
    var pid = planetId || 'earth';
    var cfg = getTavernConfig(pid);
    if (!cfg || (slotKey !== 'suit' && slotKey !== 'helmet')) {
      return null;
    }
    var stepDd = Math.max(1, S.toInt(cfg.repairStepDd, 5));
    var unitCost = slotKey === 'suit' ? cfg.suitStepCost : cfg.helmetStepCost;
    var inst = S.state.equipment && S.state.equipment.equipped && S.state.equipment.equipped[slotKey];
    var model = inst && S.EQUIP_MODELS ? S.EQUIP_MODELS[inst.modelId] : null;
    var slotMeta = (S.EQUIP_SLOTS && S.EQUIP_SLOTS[slotKey]) || { label: slotKey, icon: '' };

    if (!inst || !model) {
      return {
        slot: slotKey,
        slotLabel: slotMeta.label,
        slotIcon: slotMeta.icon,
        equipped: false,
        modelName: 'Slot vuoto',
        stepDd: stepDd,
        unitCost: unitCost,
        dd: 0,
        maxDd: 0,
        missingDd: 0,
        maxSteps: 0,
        steps: 0,
        addedDd: 0,
        previewDd: 0,
        costCredits: 0,
        costOrganics: 0,
        canAfford: false
      };
    }

    var curDd = S.clampInt(inst.dd, 0, model.maxDd, model.maxDd);
    var missingDd = Math.max(0, model.maxDd - curDd);
    var maxSteps = missingDd > 0 ? Math.ceil(missingDd / stepDd) : 0;
    var steps = maxSteps > 0 ? S.clampInt(requestedSteps, 1, maxSteps, 1) : 0;
    var addedDd = steps > 0 ? Math.min(missingDd, steps * stepDd) : 0;
    var previewDd = curDd + addedDd;
    var costCredits = steps * Math.max(0, S.toInt(unitCost.credits, 0));
    var costOrganics = steps * Math.max(0, S.toInt(unitCost.organics, 0));
    var canAfford = steps > 0 &&
      S.toInt(S.state.player.credits, 0) >= costCredits &&
      S.toInt(S.state.player.organics, 0) >= costOrganics;

    return {
      slot: slotKey,
      slotLabel: slotMeta.label,
      slotIcon: slotMeta.icon,
      equipped: true,
      modelName: model.name,
      stepDd: stepDd,
      unitCost: unitCost,
      dd: curDd,
      maxDd: model.maxDd,
      missingDd: missingDd,
      maxSteps: maxSteps,
      steps: steps,
      addedDd: addedDd,
      previewDd: previewDd,
      costCredits: costCredits,
      costOrganics: costOrganics,
      canAfford: canAfford
    };
  }

  function buyTavernRepair(planetId, slotKey, requestedSteps) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non disponibile durante una missione.' };
    }
    var prev = getTavernRepairPreview(planetId, slotKey, requestedSteps);
    if (!prev || !prev.equipped) {
      return { ok: false, message: 'Equipaggiamento non indossato.' };
    }
    if (prev.missingDd <= 0 || prev.steps <= 0) {
      return { ok: false, message: prev.slotLabel + ' già al massimo.' };
    }
    if (S.toInt(S.state.player.credits, 0) < prev.costCredits) {
      return { ok: false, message: 'Crediti insufficienti.' };
    }
    if (S.toInt(S.state.player.organics, 0) < prev.costOrganics) {
      return { ok: false, message: 'Composto Organico insufficiente.' };
    }
    var inst = S.state.equipment.equipped[slotKey];
    S.state.player.credits -= prev.costCredits;
    S.state.player.organics -= prev.costOrganics;
    if (S.state.stats) {
      S.state.stats.creditsSpent = Math.max(0, S.toInt(S.state.stats.creditsSpent, 0)) + prev.costCredits;
      S.state.stats.organicsSpent = Math.max(0, S.toInt(S.state.stats.organicsSpent, 0)) + prev.costOrganics;
    }
    inst.dd = prev.previewDd;
    if (prev.addedDd > 0 && typeof S.recordDurabilityRestored === 'function') {
      S.recordDurabilityRestored(prev.addedDd);
    }
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('tavern_repair');
    }
    return {
      ok: true,
      message: prev.modelName + ' riparato (+' + S.formatNumber(prev.addedDd) + ' Dd).'
    };
  }

  function buyLocandiereSecret(planetId, secretIdx) {
    var pid = planetId || 'earth';
    var cfg = getTavernConfig(pid);
    if (!cfg || !Array.isArray(cfg.secrets)) {
      return { ok: false, message: 'Segreto non trovato.' };
    }
    var secret = null;
    var i;
    for (i = 0; i < cfg.secrets.length; i += 1) {
      if (cfg.secrets[i].idx === S.toInt(secretIdx, 0)) {
        secret = cfg.secrets[i];
        break;
      }
    }
    if (!secret) {
      return { ok: false, message: 'Segreto non trovato.' };
    }
    ensureTavernState();
    if (hasStoryFlag(secret.flag)) {
      return { ok: true, alreadyOwned: true, secret: secret };
    }
    if (secret.requiresFlag && !hasStoryFlag(secret.requiresFlag)) {
      return { ok: false, message: 'Ascolta prima il segreto precedente.' };
    }
    var cost = Math.max(0, S.toInt(secret.costCredits, 0));
    if (S.toInt(S.state.player.credits, 0) < cost) {
      return { ok: false, message: 'Crediti insufficienti.' };
    }
    var grant = secret.grantBackpackItem;
    if (grant && grant.id) {
      var grantQty = Math.max(1, S.toInt(grant.qty, 1));
      var grantWeight = typeof S.getItemWeight === 'function' ? S.getItemWeight(grant.id) : 0;
      var reqTenths = S.toWeightTenths(grantWeight) * grantQty;
      var freeTenths = typeof S.getBackpackFreeWeight === 'function' ? S.toWeightTenths(S.getBackpackFreeWeight()) : 0;
      if (freeTenths < reqTenths) {
        return {
          ok: false,
          insufficientSpace: true,
          dialogReply: grant.noSpaceReply || 'Libera un po\' di spazio nello Zaino e torna da me.',
          message: 'Libera un po\' di spazio nello Zaino.'
        };
      }
    }
    S.state.player.credits -= cost;
    if (S.state.stats) {
      S.state.stats.creditsSpent = Math.max(0, S.toInt(S.state.stats.creditsSpent, 0)) + cost;
    }
    S.state.storyFlags[secret.flag] = true;
    if (secret.unlocksFlag) {
      S.state.storyFlags[secret.unlocksFlag] = true;
    }
    if (grant && grant.id && S.state.backpack && S.state.backpack.items) {
      S.addItemToMap(S.state.backpack.items, grant.id, Math.max(1, S.toInt(grant.qty, 1)));
    }
    unlockTavernFact(secret.factId);
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('tavern_secret');
    }
    return {
      ok: true,
      alreadyOwned: false,
      unlockedDiff4: secret.unlocksFlag === 'earth_diff4_unlocked',
      unlockToast: secret.unlockToast || null,
      secret: secret
    };
  }

  function recordAlfredoConfession() {
    ensureTavernState();
    var changed = false;
    if (!S.state.storyFlags.earth_alfredo_confessed) {
      S.state.storyFlags.earth_alfredo_confessed = true;
      changed = true;
    }
    if (unlockTavernFact('earth_alfredo_confessed')) {
      changed = true;
    }
    if (changed) {
      S.notifyUI();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('tavern_story');
      }
    }
    return { ok: true };
  }

  function setBerniceChoice(choice) {
    ensureTavernState();
    if (hasStoryFlag('earth_bernice_choice_truth') || hasStoryFlag('earth_bernice_choice_lie')) {
      return { ok: false, message: 'Hai già preso la tua decisione.' };
    }
    if (!hasStoryFlag('earth_alfredo_confessed')) {
      return { ok: false, message: 'Non hai ancora parlato con Alfredo.' };
    }
    if (choice !== 'truth' && choice !== 'lie') {
      return { ok: false, message: 'Scelta non valida.' };
    }
    S.state.storyFlags[choice === 'truth' ? 'earth_bernice_choice_truth' : 'earth_bernice_choice_lie'] = true;
    unlockTavernFact('earth_bernice_choice');
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('tavern_story');
    }
    return { ok: true, choice: choice };
  }

  function unlockNpcDialogueFact(factId) {
    if (!factId) {
      return { ok: false };
    }
    var added = unlockTavernFact(factId);
    if (added) {
      S.notifyUI();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('tavern_story');
      }
    }
    return { ok: true, added: added };
  }

  S.TAVERNS = TAVERNS;
  S.TAVERN_NPCS = TAVERN_NPCS;
  S.syncServerClock = syncServerClock;
  S.getSyncedNowDate = getSyncedNowDate;
  S.isClockServerSynced = isClockServerSynced;
  S.formatGameClock = formatGameClock;
  S.getTavernTimeStatus = getTavernTimeStatus;
  S.getTavernConfig = getTavernConfig;
  S.getTavernNpcsForPlanet = getTavernNpcsForPlanet;
  S.getTavernNpc = getTavernNpc;
  S.getPresentTavernNpcs = getPresentTavernNpcs;
  S.isNpcMet = isNpcMet;
  S.markNpcMet = markNpcMet;
  S.hasTavernFact = hasTavernFact;
  S.unlockTavernFact = unlockTavernFact;
  S.hasStoryFlag = hasStoryFlag;
  S.checkStoryCondition = checkStoryCondition;
  S.resolveNpcOpeningDialogue = resolveNpcOpeningDialogue;
  S.getAvailableNpcChoices = getAvailableNpcChoices;
  S.executeTavernDialogueChoice = executeTavernDialogueChoice;
  S.formatNpcText = formatNpcText;
  S.getAlmanacPlanetSummary = getAlmanacPlanetSummary;
  S.isTavernDrinkFree = isTavernDrinkFree;
  S.buyTavernDrink = buyTavernDrink;
  S.getTavernRepairPreview = getTavernRepairPreview;
  S.buyTavernRepair = buyTavernRepair;
  S.buyLocandiereSecret = buyLocandiereSecret;
  S.recordAlfredoConfession = recordAlfredoConfession;
  S.setBerniceChoice = setBerniceChoice;
  S.unlockNpcDialogueFact = unlockNpcDialogueFact;
})();
