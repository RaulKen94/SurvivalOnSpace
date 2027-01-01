// js/save.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

  // Codec UTF-8 & Base62 puro (100% alfanumerico, indipendente da browser/locale)
  function utf8Encode(str) {
    var bytes = [];
    var i, code, code2, cp;
    for (i = 0; i < str.length; i += 1) {
      code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        code2 = str.charCodeAt(i + 1);
        if (code2 >= 0xdc00 && code2 <= 0xdfff) {
          cp = 0x10000 + ((code - 0xd800) << 10) + (code2 - 0xdc00);
          i += 1;
          bytes.push(
            0xf0 | (cp >> 18),
            0x80 | ((cp >> 12) & 0x3f),
            0x80 | ((cp >> 6) & 0x3f),
            0x80 | (cp & 0x3f)
          );
        } else {
          throw new Error('UTF-8 encoding error: unpaired surrogate');
        }
      } else {
        bytes.push(
          0xe0 | (code >> 12),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    }
    return bytes;
  }

  function utf8Decode(bytes) {
    var out = '';
    var i = 0;
    var b1, b2, b3, b4, cp;
    while (i < bytes.length) {
      b1 = bytes[i];
      if (b1 < 0x80) {
        out += String.fromCharCode(b1);
        i += 1;
      } else if ((b1 & 0xe0) === 0xc0) {
        if (i + 1 >= bytes.length) {
          throw new Error('Invalid UTF-8 sequence');
        }
        b2 = bytes[i + 1];
        out += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
        i += 2;
      } else if ((b1 & 0xf0) === 0xe0) {
        if (i + 2 >= bytes.length) {
          throw new Error('Invalid UTF-8 sequence');
        }
        b2 = bytes[i + 1];
        b3 = bytes[i + 2];
        out += String.fromCharCode(((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
        i += 3;
      } else if ((b1 & 0xf8) === 0xf0) {
        if (i + 3 >= bytes.length) {
          throw new Error('Invalid UTF-8 sequence');
        }
        b2 = bytes[i + 1];
        b3 = bytes[i + 2];
        b4 = bytes[i + 3];
        cp = ((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
        cp -= 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
        i += 4;
      } else {
        throw new Error('Invalid UTF-8 byte');
      }
    }
    return out;
  }

  function bytesToBase62(rawBytes) {
    var digits = [1].concat(rawBytes);
    var result = [];
    var next, i, rem, val;

    while (digits.length > 0) {
      next = [];
      rem = 0;
      for (i = 0; i < digits.length; i += 1) {
        val = rem * 256 + digits[i];
        if (next.length > 0 || Math.floor(val / 62) > 0) {
          next.push(Math.floor(val / 62));
        }
        rem = val % 62;
      }
      result.push(BASE62_ALPHABET.charAt(rem));
      digits = next;
    }

    result.reverse();
    return result.join('');
  }

  function base62ToBytes(str) {
    var digits = [0];
    var i, j, idx, carry, val;

    for (i = 0; i < str.length; i += 1) {
      idx = BASE62_ALPHABET.indexOf(str.charAt(i));
      if (idx === -1) {
        throw new Error('Carattere non valido nel codice salvataggio');
      }
      carry = idx;
      for (j = digits.length - 1; j >= 0; j -= 1) {
        val = digits[j] * 62 + carry;
        digits[j] = val & 0xff;
        carry = val >> 8;
      }
      while (carry > 0) {
        digits.unshift(carry & 0xff);
        carry = carry >> 8;
      }
    }

    if (digits.length === 0 || digits[0] !== 1) {
      throw new Error('Intestazione binaria salvataggio non valida');
    }
    return digits.slice(1);
  }

  function computeChecksum(str) {
    var hash = 0x811c9dc5;
    var i;
    for (i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }

  function sanitizeItemsMap(rawMap, fallbackMap) {
    if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) {
      return fallbackMap ? Object.assign({}, fallbackMap) : {};
    }
    var clean = {};
    var key, targetKey, qty;
    for (key in rawMap) {
      if (Object.prototype.hasOwnProperty.call(rawMap, key)) {
        targetKey = key === 'caricatore_std' ? 'caricatore' : key;
        if (S.ITEMS[targetKey]) {
          qty = S.toInt(rawMap[key], 0);
          if (qty > 0) {
            clean[targetKey] = Math.max(0, S.toInt(clean[targetKey], 0)) + qty;
          }
        }
      }
    }
    return clean;
  }

  // Catena migrazioni future per versione (es. 2 -> 3)
  var MIGRATORS = {};

  function migrateSave(raw, fromVersion) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('Struttura dati di salvataggio non valida.');
    }

    var data = (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) ? raw.data : raw;
    var curVersion = S.toInt(
      fromVersion !== undefined ? fromVersion : (raw.v !== undefined ? raw.v : data.saveVersion),
      S.SAVE_VERSION
    );
    while (curVersion < S.SAVE_VERSION) {
      if (typeof MIGRATORS[curVersion] === 'function') {
        data = MIGRATORS[curVersion](data) || data;
      }
      curVersion += 1;
    }

    var base = S.createInitialState();

    if (data.player && typeof data.player === 'object') {
      var rawName = typeof data.player.name === 'string' ? data.player.name.trim().replace(/\s+/g, ' ') : '';
      base.player.name = rawName.length >= 2 && rawName.length <= 20 ? rawName : base.player.name;
      base.player.level = S.clampInt(data.player.level, 1, S.MAX_LEVEL, 1);
      var lvData = S.getLevelData(base.player.level);
      var maxExpGuard = lvData.nextExp ? Math.max(0, lvData.nextExp - 1) : 0;
      base.player.exp = lvData.nextExp
        ? S.clampInt(data.player.exp, 0, maxExpGuard, 0)
        : 0;
      base.player.hp = S.clampInt(data.player.hp, 0, lvData.maxHp, lvData.maxHp);
      base.player.shield = S.clampInt(data.player.shield, 0, lvData.maxShield, lvData.maxShield);
      base.player.credits = Math.max(0, S.toInt(data.player.credits, base.player.credits));
      base.player.liquids = Math.max(0, S.toInt(data.player.liquids, base.player.liquids));
      var defaultFuelMax = Math.max(1, S.toInt(S.FUEL_DEFAULT_MAX, 100));
      base.player.fuelMax = Math.max(defaultFuelMax, S.toInt(data.player.fuelMax, defaultFuelMax));
      base.player.fuel = S.clampInt(data.player.fuel, 0, base.player.fuelMax, 0);
      base.player.organics = Math.max(0, S.toInt(data.player.organics, 0));
      base.player.clues = Math.max(0, S.toInt(data.player.clues, 0));
      base.player.passepartout = Math.max(0, S.toInt(data.player.passepartout, 0));
      base.player.planetId = S.PLANETS[data.player.planetId] ? data.player.planetId : 'earth';
    }

    if (data.upgrades && typeof data.upgrades === 'object') {
      var maxCargoLvl = S.CARGO_UPGRADE_COSTS ? S.CARGO_UPGRADE_COSTS.length : 10;
      base.upgrades.cargoLevel = S.clampInt(data.upgrades.cargoLevel, 0, maxCargoLvl, 0);
    }

    if (data.preferences && typeof data.preferences === 'object') {
      var rawCols = S.toInt(data.preferences.lootColumns, 4);
      base.preferences.lootColumns = (rawCols === 3 || rawCols === 4) ? rawCols : 4;
      var validModes = ['single', 'all', 'slider'];
      if (validModes.indexOf(data.preferences.backpackDragMode) !== -1) {
        base.preferences.backpackDragMode = data.preferences.backpackDragMode;
      }
      if (validModes.indexOf(data.preferences.cargoDragMode) !== -1) {
        base.preferences.cargoDragMode = data.preferences.cargoDragMode;
      }
      if (validModes.indexOf(data.preferences.warehouseDragMode) !== -1) {
        base.preferences.warehouseDragMode = data.preferences.warehouseDragMode;
      }
      if (typeof data.preferences.showAmmoSection === 'boolean') {
        base.preferences.showAmmoSection = data.preferences.showAmmoSection;
      }
      if (typeof data.preferences.showComponentsSection === 'boolean') {
        base.preferences.showComponentsSection = data.preferences.showComponentsSection;
      }
      if (typeof data.preferences.showItemWeights === 'boolean') {
        base.preferences.showItemWeights = data.preferences.showItemWeights;
      }
      if (typeof data.preferences.lockReorderBackpack === 'boolean') {
        base.preferences.lockReorderBackpack = data.preferences.lockReorderBackpack;
      }
      if (typeof data.preferences.lockReorderCargo === 'boolean') {
        base.preferences.lockReorderCargo = data.preferences.lockReorderCargo;
      }
      if (typeof data.preferences.lockReorderWarehouse === 'boolean') {
        base.preferences.lockReorderWarehouse = data.preferences.lockReorderWarehouse;
      }
      if (typeof data.preferences.combatDefaultShowAmmo === 'boolean') {
        base.preferences.combatDefaultShowAmmo = data.preferences.combatDefaultShowAmmo;
      }
      if (typeof data.preferences.combatDefaultShowComponents === 'boolean') {
        base.preferences.combatDefaultShowComponents = data.preferences.combatDefaultShowComponents;
      }
      if (typeof data.preferences.combatDefaultShowWeights === 'boolean') {
        base.preferences.combatDefaultShowWeights = data.preferences.combatDefaultShowWeights;
      }
      base.preferences.combatAnimationEnabled = true;
      var rawDefAuto = S.toInt(data.preferences.combatDefaultAutoSpeed, 0);
      if (rawDefAuto === 0 || rawDefAuto === 700 || rawDefAuto === 360) {
        base.preferences.combatDefaultAutoSpeed = rawDefAuto;
      }
      if (data.preferences.combatAutoStopHp !== undefined && data.preferences.combatAutoStopHp !== null) {
        base.preferences.combatAutoStopHp = Math.max(0, S.toInt(data.preferences.combatAutoStopHp, 10));
      }
      if (data.preferences.combatAutoStopMutantRange !== undefined && data.preferences.combatAutoStopMutantRange !== null) {
        base.preferences.combatAutoStopMutantRange = S.clampInt(data.preferences.combatAutoStopMutantRange, 0, 10, 10);
      }
      var validPostTabs = ['map', 'mission', 'ship'];
      if (validPostTabs.indexOf(data.preferences.postMissionTab) !== -1) {
        base.preferences.postMissionTab = data.preferences.postMissionTab;
      }
      if (data.preferences.clockFormat === '12h' || data.preferences.clockFormat === '24h') {
        base.preferences.clockFormat = data.preferences.clockFormat;
      }
      if (data.preferences.skipRecapRules && typeof data.preferences.skipRecapRules === 'object' && !Array.isArray(data.preferences.skipRecapRules)) {
        var srPlanet, srDiff, srRaw, srAlways, srSkip;
        base.preferences.skipRecapRules = {};
        for (srPlanet in data.preferences.skipRecapRules) {
          if (Object.prototype.hasOwnProperty.call(data.preferences.skipRecapRules, srPlanet) && S.PLANETS && S.PLANETS[srPlanet]) {
            var pRaw = data.preferences.skipRecapRules[srPlanet];
            if (pRaw && typeof pRaw === 'object' && !Array.isArray(pRaw)) {
              base.preferences.skipRecapRules[srPlanet] = {};
              for (srDiff = 1; srDiff <= 4; srDiff += 1) {
                srRaw = pRaw[String(srDiff)];
                if (srRaw && typeof srRaw === 'object') {
                  srAlways = Boolean(srRaw.skipAlways);
                  srSkip = Boolean(srRaw.skipIfFull || srAlways);
                  base.preferences.skipRecapRules[srPlanet][String(srDiff)] = {
                    skipIfFull: srSkip,
                    skipAlways: srAlways,
                    showIcon: Boolean(srRaw.showIcon)
                  };
                }
              }
            }
          }
        }
      }
    }

    if (data.backpack && typeof data.backpack === 'object') {
      base.backpack.maxWeight = S.BACKPACK_DEFAULT_WEIGHT;
      base.backpack.ammo = Math.max(0, S.toInt(data.backpack.ammo, 0));
      base.backpack.items = sanitizeItemsMap(data.backpack.items, base.backpack.items);
    }

    if (data.cargo && typeof data.cargo === 'object') {
      base.cargo.ammo = Math.max(0, S.toInt(data.cargo.ammo, 0));
      base.cargo.items = sanitizeItemsMap(data.cargo.items, {});
    }
    base.cargo.maxWeight = S.CARGO_DEFAULT_WEIGHT + base.upgrades.cargoLevel * S.CARGO_UPGRADE_STEP;

    if (data.equipment && typeof data.equipment === 'object') {
      base.equipment.nextUid = Math.max(1, S.toInt(data.equipment.nextUid, base.equipment.nextUid));
      var slotKeys = Object.keys(S.EQUIP_SLOTS);
      var usedEquipUids = {};

      function isValidEquipUid(rawUid) {
        if (typeof rawUid !== 'string') {
          return false;
        }
        var trimmed = rawUid.trim();
        return trimmed !== '' && trimmed.toLowerCase() !== 'undefined' && trimmed.toLowerCase() !== 'null';
      }

      function bumpNextUidFrom(uidStr) {
        var m = /^EQ-(\d+)$/i.exec(uidStr.trim());
        if (m) {
          var num = S.toInt(m[1], 0);
          if (num + 1 > base.equipment.nextUid) {
            base.equipment.nextUid = num + 1;
          }
        }
      }

      function normalizeEquipUid(rawUid) {
        var candidate = isValidEquipUid(rawUid) ? rawUid.trim() : '';
        if (candidate && !usedEquipUids[candidate]) {
          usedEquipUids[candidate] = true;
          bumpNextUidFrom(candidate);
          return candidate;
        }
        var allocated;
        do {
          allocated = S.formatUid(base.equipment.nextUid);
          base.equipment.nextUid += 1;
        } while (usedEquipUids[allocated]);
        usedEquipUids[allocated] = true;
        return allocated;
      }

      // Primo passaggio: aggiorna nextUid oltre tutti gli UID validi presenti nel salvataggio
      var pIdx, pSlot, pRaw;
      if (data.equipment.equipped && typeof data.equipment.equipped === 'object') {
        for (pIdx = 0; pIdx < slotKeys.length; pIdx += 1) {
          pSlot = slotKeys[pIdx];
          if (Object.prototype.hasOwnProperty.call(data.equipment.equipped, pSlot)) {
            pRaw = data.equipment.equipped[pSlot];
            if (pRaw && typeof pRaw === 'object' && isValidEquipUid(pRaw.uid)) {
              bumpNextUidFrom(pRaw.uid);
            }
          }
        }
      }
      if (Array.isArray(data.equipment.storage)) {
        for (pIdx = 0; pIdx < data.equipment.storage.length; pIdx += 1) {
          pRaw = data.equipment.storage[pIdx];
          if (pRaw && typeof pRaw === 'object' && isValidEquipUid(pRaw.uid)) {
            bumpNextUidFrom(pRaw.uid);
          }
        }
      }

      if (data.equipment.equipped && typeof data.equipment.equipped === 'object') {
        var sIdx, slotName, rawInst, inst;
        for (sIdx = 0; sIdx < slotKeys.length; sIdx += 1) {
          slotName = slotKeys[sIdx];
          if (Object.prototype.hasOwnProperty.call(data.equipment.equipped, slotName)) {
            rawInst = data.equipment.equipped[slotName];
            if (rawInst === null) {
              base.equipment.equipped[slotName] = null;
            } else if (rawInst && typeof rawInst === 'object' && S.EQUIP_MODELS[rawInst.modelId]) {
              if (S.EQUIP_MODELS[rawInst.modelId].slot === slotName) {
                inst = S.makeEquipInstance(
                  normalizeEquipUid(rawInst.uid),
                  rawInst.modelId,
                  rawInst.dd
                );
                base.equipment.equipped[slotName] = inst;
              }
            }
          }
        }
      }

      if (Array.isArray(data.equipment.storage)) {
        base.equipment.storage = [];
        var stIdx, stRaw, stInst;
        for (stIdx = 0; stIdx < data.equipment.storage.length; stIdx += 1) {
          stRaw = data.equipment.storage[stIdx];
          if (stRaw && typeof stRaw === 'object' && S.EQUIP_MODELS[stRaw.modelId]) {
            stInst = S.makeEquipInstance(
              normalizeEquipUid(stRaw.uid),
              stRaw.modelId,
              stRaw.dd
            );
            if (stInst) {
              base.equipment.storage.push(stInst);
            }
          }
        }
      }
    }

    if (data.globalScore && typeof data.globalScore === 'object') {
      base.globalScore.activeKey = typeof data.globalScore.activeKey === 'string'
        ? data.globalScore.activeKey.replace(':', '_')
        : null;
      base.globalScore.streak = S.clampInt(data.globalScore.streak, 0, S.GLOBAL_SCORE_TARGET, 0);
    }

    if (data.cooldowns && typeof data.cooldowns === 'object') {
      base.cooldowns.regenReadyAt = Math.max(0, S.toInt(data.cooldowns.regenReadyAt, 0));
      base.cooldowns.supplyReadyAt = Math.max(0, S.toInt(data.cooldowns.supplyReadyAt, 0));
    }

    if (Array.isArray(data.booksUnlocked)) {
      var seenUnlocked = {};
      base.booksUnlocked = [];
      var buIdx, buId;
      for (buIdx = 0; buIdx < data.booksUnlocked.length; buIdx += 1) {
        buId = data.booksUnlocked[buIdx];
        if (typeof buId === 'string' && buId && !seenUnlocked[buId]) {
          seenUnlocked[buId] = true;
          base.booksUnlocked.push(buId);
        }
      }
    }
    if (Array.isArray(data.booksOpened)) {
      var seenOpened = {};
      base.booksOpened = [];
      var boIdx, boId;
      for (boIdx = 0; boIdx < data.booksOpened.length; boIdx += 1) {
        boId = data.booksOpened[boIdx];
        if (typeof boId === 'string' && boId && !seenOpened[boId] && base.booksUnlocked.indexOf(boId) !== -1) {
          seenOpened[boId] = true;
          base.booksOpened.push(boId);
        }
      }
    }
    if (Array.isArray(data.seenCutscenes)) {
      var seenCsMap = {};
      base.seenCutscenes = [];
      var csIdx, csId;
      for (csIdx = 0; csIdx < data.seenCutscenes.length; csIdx += 1) {
        csId = data.seenCutscenes[csIdx];
        if (typeof csId === 'string' && csId && !seenCsMap[csId]) {
          seenCsMap[csId] = true;
          base.seenCutscenes.push(csId);
        }
      }
    }
    if (Array.isArray(data.statuses)) {
      var maxStatusSlots = S.toInt(S.MAX_STATUS_SLOTS, 10);
      var seenStatusIds = {};
      var stSlotIdx, stRawEntry, stDef, cleanTurns, cleanMeta, mk;
      for (stSlotIdx = 0; stSlotIdx < maxStatusSlots; stSlotIdx += 1) {
        stRawEntry = data.statuses[stSlotIdx];
        if (
          stRawEntry &&
          typeof stRawEntry === 'object' &&
          typeof stRawEntry.id === 'string' &&
          !seenStatusIds[stRawEntry.id] &&
          S.STATUSES &&
          S.STATUSES[stRawEntry.id]
        ) {
          stDef = S.STATUSES[stRawEntry.id];
          seenStatusIds[stRawEntry.id] = true;
          cleanTurns = Math.max(1, S.toInt(stRawEntry.remainingTurns, stDef.duration));
          cleanMeta = {};
          if (stRawEntry.meta && typeof stRawEntry.meta === 'object' && !Array.isArray(stRawEntry.meta)) {
            for (mk in stRawEntry.meta) {
              if (Object.prototype.hasOwnProperty.call(stRawEntry.meta, mk)) {
                cleanMeta[mk] = stRawEntry.meta[mk];
              }
            }
          }
          base.statuses[stSlotIdx] = {
            id: stDef.id,
            remainingTurns: cleanTurns,
            meta: cleanMeta
          };
        } else {
          base.statuses[stSlotIdx] = null;
        }
      }
    }
    if (Array.isArray(data.discoveredStatuses)) {
      var seenDiscSt = {};
      base.discoveredStatuses = [];
      var dsIdx, dsId;
      for (dsIdx = 0; dsIdx < data.discoveredStatuses.length; dsIdx += 1) {
        dsId = data.discoveredStatuses[dsIdx];
        if (typeof dsId === 'string' && dsId && !seenDiscSt[dsId] && (!S.STATUSES || S.STATUSES[dsId])) {
          seenDiscSt[dsId] = true;
          base.discoveredStatuses.push(dsId);
        }
      }
    }
    var seenDiscWeather = {};
    base.discoveredWeathers = [];
    if (Array.isArray(data.discoveredWeathers)) {
      var dwIdx, dwId;
      for (dwIdx = 0; dwIdx < data.discoveredWeathers.length; dwIdx += 1) {
        dwId = data.discoveredWeathers[dwIdx];
        if (typeof dwId === 'string' && dwId && !seenDiscWeather[dwId]) {
          seenDiscWeather[dwId] = true;
          base.discoveredWeathers.push(dwId);
        }
      }
    }
    if (Array.isArray(data.analyzedWeathers)) {
      var seenWeather = {};
      base.analyzedWeathers = [];
      var awIdx, awId;
      for (awIdx = 0; awIdx < data.analyzedWeathers.length; awIdx += 1) {
        awId = data.analyzedWeathers[awIdx];
        if (typeof awId === 'string' && awId && !seenWeather[awId]) {
          seenWeather[awId] = true;
          base.analyzedWeathers.push(awId);
          if (!seenDiscWeather[awId]) {
            seenDiscWeather[awId] = true;
            base.discoveredWeathers.push(awId);
          }
        }
      }
    }
    if (data.weatherResearch && typeof data.weatherResearch === 'object' && !Array.isArray(data.weatherResearch)) {
      var wrKey, wrRaw;
      for (wrKey in data.weatherResearch) {
        if (Object.prototype.hasOwnProperty.call(data.weatherResearch, wrKey)) {
          wrRaw = data.weatherResearch[wrKey];
          if (wrRaw && typeof wrRaw === 'object') {
            base.weatherResearch[wrKey] = {
              count: Math.max(0, S.toInt(wrRaw.count, 0)),
              nextReadyAt: Math.max(0, S.toInt(wrRaw.nextReadyAt, 0)),
              rewardClaimed: Boolean(wrRaw.rewardClaimed)
            };
            if (!seenDiscWeather[wrKey]) {
              seenDiscWeather[wrKey] = true;
              base.discoveredWeathers.push(wrKey);
            }
          }
        }
      }
    }
    if (data.weatherReports && typeof data.weatherReports === 'object' && !Array.isArray(data.weatherReports)) {
      var repKey, repRaw;
      for (repKey in data.weatherReports) {
        if (Object.prototype.hasOwnProperty.call(data.weatherReports, repKey)) {
          repRaw = data.weatherReports[repKey];
          if (repRaw && typeof repRaw === 'object') {
            base.weatherReports[repKey] = {
              planetId: typeof repRaw.planetId === 'string' ? repRaw.planetId : 'earth',
              planetName: typeof repRaw.planetName === 'string' ? repRaw.planetName : 'Terra',
              difficulty: Math.max(0, S.toInt(repRaw.difficulty, 0)),
              weatherId: typeof repRaw.weatherId === 'string' ? repRaw.weatherId : '',
              weatherName: typeof repRaw.weatherName === 'string' ? repRaw.weatherName : '',
              weatherSummary: typeof repRaw.weatherSummary === 'string' ? repRaw.weatherSummary : '',
              recordedAt: Math.max(0, S.toInt(repRaw.recordedAt, 0))
            };
          }
        }
      }
    }
    if (data.warehouses && typeof data.warehouses === 'object' && !Array.isArray(data.warehouses)) {
      var whKey, whRaw;
      for (whKey in data.warehouses) {
        if (Object.prototype.hasOwnProperty.call(data.warehouses, whKey) && S.PLANETS && S.PLANETS[whKey]) {
          whRaw = data.warehouses[whKey];
          if (whRaw && typeof whRaw === 'object') {
            base.warehouses[whKey] = {
              ammo: Math.max(0, S.toInt(whRaw.ammo, 0)),
              items: sanitizeItemsMap(whRaw.items, {}),
              serviceActiveUntil: Math.max(0, S.toInt(whRaw.serviceActiveUntil, 0))
            };
          }
        }
      }
    }
    if (Array.isArray(data.unlockedRecipes)) {
      var seenRec = {};
      base.unlockedRecipes = [];
      var rcIdx, rcId;
      for (rcIdx = 0; rcIdx < data.unlockedRecipes.length; rcIdx += 1) {
        rcId = data.unlockedRecipes[rcIdx];
        if (typeof rcId === 'string' && rcId && !seenRec[rcId]) {
          seenRec[rcId] = true;
          base.unlockedRecipes.push(rcId);
        }
      }
    }
    base.compounderSlots = {};
    if (data.compounderSlots && typeof data.compounderSlots === 'object' && !Array.isArray(data.compounderSlots)) {
      var csPid, csPlanetRaw, csRecId, csRecDef, csIngList, csIngMap, csItemId, csQty, csIi;
      for (csPid in data.compounderSlots) {
        if (!Object.prototype.hasOwnProperty.call(data.compounderSlots, csPid) || !(S.PLANETS && S.PLANETS[csPid])) {
          continue;
        }
        csPlanetRaw = data.compounderSlots[csPid];
        if (!csPlanetRaw || typeof csPlanetRaw !== 'object' || Array.isArray(csPlanetRaw)) {
          continue;
        }
        for (csRecId in csPlanetRaw) {
          if (!Object.prototype.hasOwnProperty.call(csPlanetRaw, csRecId) || !(S.COMPOUNDER_RECIPES && S.COMPOUNDER_RECIPES[csRecId])) {
            continue;
          }
          csRecDef = S.COMPOUNDER_RECIPES[csRecId];
          csIngList = Array.isArray(csRecDef.ingredients) ? csRecDef.ingredients : [];
          csIngMap = {};
          for (csIi = 0; csIi < csIngList.length; csIi += 1) {
            csIngMap[csIngList[csIi].itemId] = Math.max(1, S.toInt(csIngList[csIi].qty, 1));
          }
          if (!csPlanetRaw[csRecId] || typeof csPlanetRaw[csRecId] !== 'object' || Array.isArray(csPlanetRaw[csRecId])) {
            continue;
          }
          for (csItemId in csPlanetRaw[csRecId]) {
            if (!Object.prototype.hasOwnProperty.call(csPlanetRaw[csRecId], csItemId) || !csIngMap[csItemId]) {
              continue;
            }
            csQty = S.clampInt(csPlanetRaw[csRecId][csItemId], 0, csIngMap[csItemId], 0);
            if (csQty > 0) {
              if (!base.compounderSlots[csPid]) {
                base.compounderSlots[csPid] = {};
              }
              if (!base.compounderSlots[csPid][csRecId]) {
                base.compounderSlots[csPid][csRecId] = {};
              }
              base.compounderSlots[csPid][csRecId][csItemId] = csQty;
            }
          }
        }
      }
    }
    if (data.discoveredDrops && typeof data.discoveredDrops === 'object' && !Array.isArray(data.discoveredDrops)) {
      var dropKey;
      for (dropKey in data.discoveredDrops) {
        if (Object.prototype.hasOwnProperty.call(data.discoveredDrops, dropKey) && data.discoveredDrops[dropKey]) {
          base.discoveredDrops[dropKey] = true;
        }
      }
    }
    if (data.storyFlags && typeof data.storyFlags === 'object' && !Array.isArray(data.storyFlags)) {
      var flagKey;
      for (flagKey in data.storyFlags) {
        if (Object.prototype.hasOwnProperty.call(data.storyFlags, flagKey)) {
          base.storyFlags[flagKey] = Boolean(data.storyFlags[flagKey]);
        }
      }
    }
    if (data.shipSystems && typeof data.shipSystems === 'object' && !Array.isArray(data.shipSystems)) {
      base.shipSystems.propulsor = S.clampInt(data.shipSystems.propulsor, 1, 100, 1);
      base.shipSystems.hull = S.clampInt(data.shipSystems.hull, 1, 100, 1);
      base.shipSystems.tank = S.clampInt(data.shipSystems.tank, 1, 100, 1);
      base.shipSystems.scanner = S.clampInt(data.shipSystems.scanner, 1, 100, 1);
    }
    var syncedFuelMax = base.shipSystems.tank * Math.max(1, S.toInt(S.FUEL_DEFAULT_MAX, 100));
    base.player.fuelMax = Math.max(base.player.fuelMax, syncedFuelMax);
    base.player.fuel = S.clampInt(base.player.fuel, 0, base.player.fuelMax, 0);

    if (data.spaceFlight && typeof data.spaceFlight === 'object' && !Array.isArray(data.spaceFlight)) {
      var sfFrom = S.PLANETS[data.spaceFlight.fromPlanetId] ? data.spaceFlight.fromPlanetId : null;
      var sfTo = S.PLANETS[data.spaceFlight.toPlanetId] ? data.spaceFlight.toPlanetId : null;
      var sfDur = Math.max(0, S.toInt(data.spaceFlight.durationSec, 0));
      var sfArr = Math.max(0, S.toInt(data.spaceFlight.arrivalAt, 0));
      var sfStart = Math.max(0, S.toInt(data.spaceFlight.startedAt, 0));
      if (sfFrom && sfTo && sfFrom !== sfTo && sfDur > 0 && sfArr > 0) {
        base.spaceFlight = {
          fromPlanetId: sfFrom,
          toPlanetId: sfTo,
          startedAt: sfStart,
          arrivalAt: sfArr,
          durationSec: sfDur
        };
      }
    }

    if (data.fuelPrices && typeof data.fuelPrices === 'object' && !Array.isArray(data.fuelPrices)) {
      var fpPid, fpEntry, fpPlanet, fpPool, fpPrice;
      for (fpPid in data.fuelPrices) {
        if (Object.prototype.hasOwnProperty.call(data.fuelPrices, fpPid) && S.PLANETS[fpPid]) {
          fpEntry = data.fuelPrices[fpPid];
          if (fpEntry && typeof fpEntry === 'object' && typeof fpEntry.dateKey === 'string' && fpEntry.dateKey) {
            fpPlanet = S.PLANETS[fpPid];
            fpPool = Array.isArray(fpPlanet.fuelPricePool) && fpPlanet.fuelPricePool.length ? fpPlanet.fuelPricePool : null;
            fpPrice = S.toInt(fpEntry.unitPrice, 0);
            if (fpPrice > 0 && (!fpPool || fpPool.indexOf(fpPrice) !== -1)) {
              base.fuelPrices[fpPid] = { dateKey: fpEntry.dateKey, unitPrice: fpPrice };
            }
          }
        }
      }
    }

    if (data.robertPartsDelivered && typeof data.robertPartsDelivered === 'object' && !Array.isArray(data.robertPartsDelivered)) {
      base.robertPartsDelivered.parti_meccaniche = S.clampInt(data.robertPartsDelivered.parti_meccaniche, 0, 10, 0);
      base.robertPartsDelivered.parti_elettroniche = S.clampInt(data.robertPartsDelivered.parti_elettroniche, 0, 10, 0);
    }

    var discMap = { earth: true };
    if (base.player.planetId && S.PLANETS[base.player.planetId]) {
      discMap[base.player.planetId] = true;
    }
    base.discoveredPlanets = ['earth'];
    if (base.player.planetId && base.player.planetId !== 'earth' && S.PLANETS[base.player.planetId]) {
      base.discoveredPlanets.push(base.player.planetId);
    }
    if (Array.isArray(data.discoveredPlanets)) {
      var dpIdx, dpId;
      for (dpIdx = 0; dpIdx < data.discoveredPlanets.length; dpIdx += 1) {
        dpId = data.discoveredPlanets[dpIdx];
        if (typeof dpId === 'string' && S.PLANETS[dpId] && !discMap[dpId]) {
          discMap[dpId] = true;
          base.discoveredPlanets.push(dpId);
        }
      }
    }
    if (base.storyFlags.earth_bernice_choice_truth && base.storyFlags.earth_bernice_choice_lie) {
      base.storyFlags.earth_bernice_choice_lie = false;
    }

    if (data.tavern && typeof data.tavern === 'object' && !Array.isArray(data.tavern)) {
      if (data.tavern.metNpcs && typeof data.tavern.metNpcs === 'object' && !Array.isArray(data.tavern.metNpcs)) {
        var mnKey;
        for (mnKey in data.tavern.metNpcs) {
          if (Object.prototype.hasOwnProperty.call(data.tavern.metNpcs, mnKey) && data.tavern.metNpcs[mnKey]) {
            base.tavern.metNpcs[mnKey] = true;
          }
        }
      }
      if (data.tavern.facts && typeof data.tavern.facts === 'object' && !Array.isArray(data.tavern.facts)) {
        var tfKey;
        for (tfKey in data.tavern.facts) {
          if (Object.prototype.hasOwnProperty.call(data.tavern.facts, tfKey) && data.tavern.facts[tfKey]) {
            base.tavern.facts[tfKey] = true;
          }
        }
      }
    }

    if (data.lastMissionRecap && typeof data.lastMissionRecap === 'object' && !Array.isArray(data.lastMissionRecap)) {
      base.lastMissionRecap = data.lastMissionRecap;
    }

    if (data.stats && typeof data.stats === 'object') {
      var statFields = [
        'aliensKilled',
        'mutantsKilled',
        'bossesDefeated',
        'durabilityRestored',
        'shotsFired',
        'deaths',
        'escapes',
        'regenUsed',
        'suppliesClaimed',
        'creditsEarned',
        'creditsSpent',
        'liquidsEarned',
        'organicsEarned',
        'organicsSpent',
        'cluesEarned',
        'statusesObtained',
        'weatherResearches',
        'locationsVisitedTotal',
        'itemsLeftOnGround',
        'itemsUsed',
        'itemsDiscarded',
        'componentsFound'
      ];
      var fIdx, field;
      for (fIdx = 0; fIdx < statFields.length; fIdx += 1) {
        field = statFields[fIdx];
        base.stats[field] = Math.max(0, S.toInt(data.stats[field], 0));
      }
      if (data.stats.locationVisits && typeof data.stats.locationVisits === 'object') {
        var lvKey;
        for (lvKey in data.stats.locationVisits) {
          if (Object.prototype.hasOwnProperty.call(data.stats.locationVisits, lvKey)) {
            base.stats.locationVisits[lvKey] = Math.max(0, S.toInt(data.stats.locationVisits[lvKey], 0));
          }
        }
      }
      if (data.stats.missionsWon && typeof data.stats.missionsWon === 'object') {
        var dIdx;
        for (dIdx = 1; dIdx <= 4; dIdx += 1) {
          base.stats.missionsWon[dIdx] = Math.max(0, S.toInt(data.stats.missionsWon[dIdx], 0));
        }
      }
    }

    base.saveVersion = S.SAVE_VERSION;
    var migratedWinsTotal =
      S.toInt(base.stats.missionsWon[1], 0) +
      S.toInt(base.stats.missionsWon[2], 0) +
      S.toInt(base.stats.missionsWon[3], 0) +
      S.toInt(base.stats.missionsWon[4], 0);
    if (typeof data.tutorialSeen === 'boolean') {
      base.tutorialSeen = data.tutorialSeen;
    } else {
      base.tutorialSeen = (base.player.level > 1 || migratedWinsTotal > 0);
    }
    base.ui.activeTab = 'ship';
    base.mission = S.createEmptyMissionState();
    base.cutscene = typeof S.createEmptyCutsceneState === 'function'
      ? S.createEmptyCutsceneState()
      : { isActive: false, currentId: null, phase: 'idle', queue: [], missionSeenIds: [] };
    base.pendingLoot = null;
    base.passiveHealNextAt = 0;
    base.lastPlayedMission = null;
    base.lastDailyLoginDate = (typeof data.lastDailyLoginDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.lastDailyLoginDate))
      ? data.lastDailyLoginDate
      : '';

    return base;
  }

  function buildSavePayload(stateObj) {
    return {
      saveVersion: S.SAVE_VERSION,
      tutorialSeen: Boolean(stateObj.tutorialSeen),
      player: stateObj.player,
      backpack: stateObj.backpack,
      cargo: stateObj.cargo,
      equipment: stateObj.equipment,
      globalScore: stateObj.globalScore,
      cooldowns: stateObj.cooldowns,
      upgrades: stateObj.upgrades,
      preferences: stateObj.preferences,
      booksUnlocked: stateObj.booksUnlocked,
      booksOpened: stateObj.booksOpened,
      seenCutscenes: Array.isArray(stateObj.seenCutscenes) ? stateObj.seenCutscenes : [],
      statuses: stateObj.statuses,
      discoveredStatuses: stateObj.discoveredStatuses,
      discoveredWeathers: stateObj.discoveredWeathers,
      analyzedWeathers: stateObj.analyzedWeathers,
      weatherResearch: stateObj.weatherResearch,
      weatherReports: stateObj.weatherReports,
      warehouses: stateObj.warehouses,
      unlockedRecipes: stateObj.unlockedRecipes,
      compounderSlots: stateObj.compounderSlots || {},
      discoveredDrops: stateObj.discoveredDrops,
      storyFlags: stateObj.storyFlags,
      shipSystems: stateObj.shipSystems,
      spaceFlight: stateObj.spaceFlight || null,
      fuelPrices: stateObj.fuelPrices || {},
      robertPartsDelivered: stateObj.robertPartsDelivered || { parti_meccaniche: 0, parti_elettroniche: 0 },
      discoveredPlanets: Array.isArray(stateObj.discoveredPlanets) ? stateObj.discoveredPlanets : ['earth'],
      tavern: stateObj.tavern,
      lastMissionRecap: stateObj.lastMissionRecap,
      lastDailyLoginDate: stateObj.lastDailyLoginDate || '',
      stats: stateObj.stats
    };
  }

  function exportSaveCode() {
    var envelope = {
      v: S.SAVE_VERSION,
      data: buildSavePayload(S.state)
    };
    var json = JSON.stringify(envelope);
    var bytes = utf8Encode(json);
    var payload = bytesToBase62(bytes);
    var magic = S.SAVE_MAGIC || 'SOS';
    var sep = S.SAVE_SEPARATOR || '_';
    var headerAndPayload = magic + sep + S.SAVE_VERSION + sep + payload;
    var checksum = computeChecksum(headerAndPayload);
    return headerAndPayload + sep + checksum;
  }

  function importSaveCode(code) {
    if (typeof code !== 'string') {
      return { ok: false, message: 'Inserisci un codice di salvataggio valido.' };
    }
    var cleaned = code.replace(/\s+/g, '');
    if (!cleaned) {
      return { ok: false, message: 'Il campo del codice è vuoto.' };
    }

    var magic = S.SAVE_MAGIC || 'SOS';
    var sep = S.SAVE_SEPARATOR || '_';
    var parts = cleaned.split(sep);
    if (
      parts.length !== 4 ||
      parts[0] !== magic ||
      !/^\d+$/.test(parts[1]) ||
      !/^[0-9A-Za-z]+$/.test(parts[2]) ||
      !/^[0-9A-Fa-f]{8}$/.test(parts[3])
    ) {
      return {
        ok: false,
        message: 'Formato non valido: usa un codice nel formato ' + magic + sep + S.SAVE_VERSION + sep + '<dati>' + sep + '<checksum>.'
      };
    }

    var version = S.toInt(parts[1], 0);
    var minVersion = S.toInt(S.SAVE_MIN_VERSION, 2);
    if (version < minVersion || version > S.SAVE_VERSION) {
      return {
        ok: false,
        message: 'Versione salvataggio ' + magic + sep + version + ' non supportata da questa build.'
      };
    }

    var payload = parts[2];
    var givenChecksum = parts[3].toUpperCase();
    var expectedChecksum = computeChecksum(parts[0] + sep + parts[1] + sep + payload);
    if (givenChecksum !== expectedChecksum) {
      return {
        ok: false,
        message: 'Checksum non corrispondente: il codice risulta alterato o incompleto.'
      };
    }

    try {
      var bytes = base62ToBytes(payload);
      var jsonStr = utf8Decode(bytes);
      var parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, message: 'Struttura interna del salvataggio non valida.' };
      }
      if (parsed.v !== undefined && S.toInt(parsed.v, 0) !== version) {
        return { ok: false, message: 'Versione interna del salvataggio non coerente.' };
      }
      S.state = migrateSave(parsed, version);
      if (S.uiState) {
        S.uiState.lastHudVitals = null;
      }
      S.notifyUI();
      return {
        ok: true,
        message: 'Salvataggio ' + magic + sep + version + ' caricato con successo (' + S.state.player.name + ', Liv. ' + S.state.player.level + ').'
      };
    } catch (err) {
      return {
        ok: false,
        message: 'Impossibile decodificare i dati del salvataggio.'
      };
    }
  }

  S.migrateSave = migrateSave;
  S.exportSaveCode = exportSaveCode;
  S.importSaveCode = importSaveCode;
})();
