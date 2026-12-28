// js/loot.js
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  function buildDropsSummaryFromDraft(draft) {
    if (!draft || !Array.isArray(draft.entries)) {
      return [];
    }
    var summary = [];
    var i, e, destText;
    for (i = 0; i < draft.entries.length; i += 1) {
      e = draft.entries[i];
      if (e.origin !== 'drop') {
        continue;
      }
      if (e.list === 1) {
        destText = 'Lasciato a terra';
      } else if (e.kind === 'equip') {
        destText = '👤 Equipaggiamento';
      } else if (e.kind === 'book') {
        destText = e.alreadyOwned
          ? ('💳 + ' + S.formatNumber(e.duplicateCredits || S.BOOK_DUPLICATE_CREDITS || 2000))
          : '📚 Biblioteca';
      } else if (e.dest === 'cargo') {
        destText = 'Stiva';
      } else {
        destText = 'Zaino';
      }
      summary.push({
        kind: e.kind,
        id: e.id,
        uid: e.uid,
        name: e.name,
        title: e.title,
        chapter: e.chapter,
        alreadyOwned: e.alreadyOwned,
        duplicateCredits: e.duplicateCredits,
        slot: e.slot,
        dd: e.dd,
        maxDd: e.maxDd,
        level: e.level,
        weight: e.weight,
        qty: e.qty,
        fromStatus: Boolean(e.fromStatus),
        destination: destText
      });
    }
    return summary;
  }

  function createPendingLootDraft(rolledItems, rolledEquips, rolledBooks) {
    var startBpWeight = S.getBackpackTotalWeight();
    var ammoWeight = S.getBackpackAmmoWeight();
    var bpMax = S.state.backpack.maxWeight;
    var startCargoWeight = S.getCargoItemsWeight();
    var cargoMax = S.getCargoMaxWeight();

    var entries = [];
    var nextId = 1;
    var k, qty, def;

    var bpItems = S.state.backpack.items || {};
    for (k in bpItems) {
      if (Object.prototype.hasOwnProperty.call(bpItems, k) && S.ITEMS[k]) {
        qty = S.toInt(bpItems[k], 0);
        if (qty > 0) {
          def = S.ITEMS[k];
          entries.push({
            entryId: 'L-' + (nextId++),
            kind: 'item',
            id: def.id,
            name: def.name,
            icon: def.icon || '',
            weight: S.fromWeightTenths(S.toWeightTenths(def.weight)),
            qty: qty,
            origin: 'backpack',
            list: 3,
            dest: null
          });
        }
      }
    }

    var cargoItems = S.state.cargo.items || {};
    for (k in cargoItems) {
      if (Object.prototype.hasOwnProperty.call(cargoItems, k) && S.ITEMS[k]) {
        qty = S.toInt(cargoItems[k], 0);
        if (qty > 0) {
          def = S.ITEMS[k];
          entries.push({
            entryId: 'L-' + (nextId++),
            kind: 'item',
            id: def.id,
            name: def.name,
            icon: def.icon || '',
            weight: S.fromWeightTenths(S.toWeightTenths(def.weight)),
            qty: qty,
            origin: 'cargo',
            list: 4,
            dest: null
          });
        }
      }
    }

    // Ordina gli oggetti droppati dal peso unitario minore al maggiore
    var sortedItems = (rolledItems || []).slice().sort(function (a, b) {
      return S.toWeightTenths(a.weight) - S.toWeightTenths(b.weight);
    });

    var remBpTenths = Math.max(0, S.toWeightTenths(bpMax) - S.toWeightTenths(startBpWeight));
    var remCargoTenths = Math.max(0, S.toWeightTenths(cargoMax) - S.toWeightTenths(startCargoWeight));
    var i, item, u, bpQty, cargoQty, groundQty, unitW, unitTenths, isAmmoDrop, entryKind;

    for (i = 0; i < sortedItems.length; i += 1) {
      item = sortedItems[i];
      isAmmoDrop = item.kind === 'ammo';
      entryKind = isAmmoDrop ? 'ammo' : 'item';
      unitW = S.fromWeightTenths(S.toWeightTenths(item.weight));
      unitTenths = Math.max(0, S.toWeightTenths(unitW));
      bpQty = 0;
      cargoQty = 0;
      groundQty = 0;

      for (u = 0; u < item.qty; u += 1) {
        if (unitTenths <= remBpTenths) {
          remBpTenths -= unitTenths;
          bpQty += 1;
        } else if (isAmmoDrop) {
          cargoQty += 1;
        } else if (unitTenths <= remCargoTenths) {
          remCargoTenths -= unitTenths;
          cargoQty += 1;
        } else {
          groundQty += 1;
        }
      }

      if (bpQty > 0) {
        entries.push({
          entryId: 'L-' + (nextId++),
          kind: entryKind,
          id: item.id,
          name: item.name,
          icon: item.icon,
          weight: unitW,
          qty: bpQty,
          origin: 'drop',
          fromStatus: Boolean(item.fromStatus),
          list: 2,
          dest: 'backpack'
        });
      }
      if (cargoQty > 0) {
        entries.push({
          entryId: 'L-' + (nextId++),
          kind: entryKind,
          id: item.id,
          name: item.name,
          icon: item.icon,
          weight: unitW,
          qty: cargoQty,
          origin: 'drop',
          fromStatus: Boolean(item.fromStatus),
          list: 2,
          dest: 'cargo'
        });
      }
      if (groundQty > 0) {
        entries.push({
          entryId: 'L-' + (nextId++),
          kind: entryKind,
          id: item.id,
          name: item.name,
          icon: item.icon,
          weight: unitW,
          qty: groundQty,
          origin: 'drop',
          fromStatus: Boolean(item.fromStatus),
          list: 1,
          dest: null
        });
      }
    }

    var eqList = rolledEquips || [];
    var eq;
    for (i = 0; i < eqList.length; i += 1) {
      eq = eqList[i];
      entries.push({
        entryId: 'L-' + (nextId++),
        kind: 'equip',
        id: eq.id,
        uid: eq.uid,
        name: eq.name,
        slot: eq.slot,
        icon: eq.icon,
        maxDd: eq.maxDd,
        weight: 0,
        qty: 1,
        origin: 'drop',
        list: 2,
        dest: 'equip'
      });
    }

    var bkList = rolledBooks || [];
    var bk;
    for (i = 0; i < bkList.length; i += 1) {
      bk = bkList[i];
      entries.push({
        entryId: 'L-' + (nextId++),
        kind: 'book',
        id: bk.id,
        title: bk.title,
        chapter: bk.chapter,
        name: bk.name,
        icon: bk.icon || '📖',
        alreadyOwned: Boolean(bk.alreadyOwned),
        duplicateCredits: S.toInt(bk.duplicateCredits, S.BOOK_DUPLICATE_CREDITS || 2000),
        weight: 0,
        qty: 1,
        origin: 'drop',
        list: 2,
        dest: 'book'
      });
    }

    return {
      startBpWeight: startBpWeight,
      ammoWeight: ammoWeight,
      bpMax: bpMax,
      startCargoWeight: startCargoWeight,
      cargoMax: cargoMax,
      nextEntryId: nextId,
      entries: entries
    };
  }

  function findLootEntry(entryId) {
    var draft = S.state.pendingLoot;
    if (!draft || !Array.isArray(draft.entries)) {
      return null;
    }
    var i;
    for (i = 0; i < draft.entries.length; i += 1) {
      if (draft.entries[i].entryId === entryId) {
        return { index: i, entry: draft.entries[i] };
      }
    }
    return null;
  }

  function getPendingLootStats() {
    var draft = S.state.pendingLoot;
    if (!draft) {
      return null;
    }
    var groundTenths = 0;
    var l2BpTenths = 0;
    var l2CargoTenths = 0;
    var l3DirectTenths = 0;
    var l4DirectTenths = 0;
    var i, e, wTenths;

    for (i = 0; i < draft.entries.length; i += 1) {
      e = draft.entries[i];
      wTenths = Math.max(0, S.toWeightTenths(e.weight)) * Math.max(0, S.toInt(e.qty, 0));
      if (e.list === 1) {
        groundTenths += wTenths;
      } else if (e.list === 2) {
        if (e.dest === 'backpack') {
          l2BpTenths += wTenths;
        } else if (e.dest === 'cargo' && e.kind !== 'ammo') {
          l2CargoTenths += wTenths;
        }
      } else if (e.list === 3) {
        l3DirectTenths += wTenths;
      } else if (e.list === 4 && e.kind !== 'ammo') {
        l4DirectTenths += wTenths;
      }
    }

    var l2TotalTenths = l2BpTenths + l2CargoTenths;
    var l3EndTenths = S.toWeightTenths(draft.ammoWeight) + l3DirectTenths + l2BpTenths;
    var l3DeltaTenths = l3EndTenths - S.toWeightTenths(draft.startBpWeight);
    var l4EndTenths = l4DirectTenths + l2CargoTenths;
    var l4DeltaTenths = l4EndTenths - S.toWeightTenths(draft.startCargoWeight);

    return {
      startBpWeight: draft.startBpWeight,
      l3Delta: S.fromWeightTenths(l3DeltaTenths),
      l3EndWeight: S.fromWeightTenths(l3EndTenths),
      bpMax: draft.bpMax,
      bpFree: S.fromWeightTenths(Math.max(0, S.toWeightTenths(draft.bpMax) - l3EndTenths)),
      startCargoWeight: draft.startCargoWeight,
      l4Delta: S.fromWeightTenths(l4DeltaTenths),
      l4EndWeight: S.fromWeightTenths(l4EndTenths),
      cargoMax: draft.cargoMax,
      cargoFree: S.fromWeightTenths(Math.max(0, S.toWeightTenths(draft.cargoMax) - l4EndTenths)),
      groundWeight: S.fromWeightTenths(groundTenths),
      l2TotalWeight: S.fromWeightTenths(l2TotalTenths),
      l2BpWeight: S.fromWeightTenths(l2BpTenths),
      l2CargoWeight: S.fromWeightTenths(l2CargoTenths)
    };
  }

  function canMoveLootEntry(entryId, targetList) {
    var found = findLootEntry(entryId);
    var target = S.toInt(targetList, 0);
    if (!found || target < 1 || target > 4) {
      return false;
    }
    var e = found.entry;
    if (e.list === target) {
      return false;
    }
    if (e.origin === 'drop') {
      return target === 1 || target === 2;
    }
    if (e.origin === 'backpack' || e.origin === 'cargo') {
      if (target === 2) {
        return false;
      }
      if (e.list === 1) {
        return (e.origin === 'backpack' && target === 3) || (e.origin === 'cargo' && target === 4);
      }
      if (e.list === 3) {
        return target === 4 || target === 1;
      }
      if (e.list === 4) {
        return target === 3 || target === 1;
      }
    }
    return false;
  }

  function mergeUnitIntoDraft(targetList, sourceEntry, newDest, qtyToAdd) {
    var draft = S.state.pendingLoot;
    var count = Math.max(1, S.toInt(qtyToAdd, 1));
    if (sourceEntry.kind === 'item' || sourceEntry.kind === 'ammo') {
      var i, cand;
      for (i = 0; i < draft.entries.length; i += 1) {
        cand = draft.entries[i];
        if (
          cand.kind === sourceEntry.kind &&
          cand.id === sourceEntry.id &&
          cand.origin === sourceEntry.origin &&
          Boolean(cand.fromStatus) === Boolean(sourceEntry.fromStatus) &&
          cand.list === targetList &&
          cand.dest === newDest
        ) {
          cand.qty += count;
          return;
        }
      }
    }
    draft.entries.push({
      entryId: 'L-' + (draft.nextEntryId++),
      kind: sourceEntry.kind,
      id: sourceEntry.id,
      uid: sourceEntry.uid,
      title: sourceEntry.title,
      chapter: sourceEntry.chapter,
      alreadyOwned: sourceEntry.alreadyOwned,
      duplicateCredits: sourceEntry.duplicateCredits,
      name: sourceEntry.name,
      slot: sourceEntry.slot,
      icon: sourceEntry.icon,
      dd: sourceEntry.dd,
      maxDd: sourceEntry.maxDd,
      level: sourceEntry.level,
      exp: sourceEntry.exp,
      buffs: Array.isArray(sourceEntry.buffs) ? sourceEntry.buffs.slice() : undefined,
      weight: sourceEntry.weight,
      qty: count,
      origin: sourceEntry.origin,
      fromStatus: Boolean(sourceEntry.fromStatus),
      list: targetList,
      dest: newDest
    });
  }

  function moveLootEntry(entryId, targetList, moveQty) {
    var draft = S.state.pendingLoot;
    var found = findLootEntry(entryId);
    var target = S.toInt(targetList, 0);
    if (!draft || !found) {
      return { ok: false, message: 'Elemento bottino non trovato.' };
    }
    var e = found.entry;
    if (!canMoveLootEntry(entryId, target)) {
      return { ok: false, message: 'Spostamento non consentito tra queste due liste.' };
    }

    var stats = getPendingLootStats();
    var qtyStep = moveQty === 'all' ? e.qty : Math.min(e.qty, Math.max(1, S.toInt(moveQty, 1)));
    var neededTenths = Math.max(0, S.toWeightTenths(e.weight)) * qtyStep;
    var bpFreeTenths = S.toWeightTenths(stats.bpFree);
    var cargoFreeTenths = S.toWeightTenths(stats.cargoFree);
    var isAmmo = e.kind === 'ammo';
    var newDest = null;

    if (target === 2) {
      if (e.kind === 'equip') {
        newDest = 'equip';
      } else if (e.kind === 'book') {
        newDest = 'book';
      } else if (bpFreeTenths >= neededTenths) {
        newDest = 'backpack';
      } else if (isAmmo || cargoFreeTenths >= neededTenths) {
        newDest = 'cargo';
      } else {
        return { ok: false, message: 'Spazio insufficiente in Zaino e Stiva.' };
      }
    } else if (target === 3) {
      if (bpFreeTenths < neededTenths) {
        return { ok: false, message: 'Spazio insufficiente nello Zaino.' };
      }
    } else if (target === 4) {
      if (!isAmmo && cargoFreeTenths < neededTenths) {
        return { ok: false, message: 'Spazio insufficiente nella Stiva.' };
      }
    }

    e.qty -= qtyStep;
    if (e.qty <= 0) {
      draft.entries.splice(found.index, 1);
    }
    mergeUnitIntoDraft(target, e, newDest, qtyStep);
    S.notifyUI();
    return { ok: true };
  }

  function toggleLootDropDestination(entryId) {
    var draft = S.state.pendingLoot;
    var found = findLootEntry(entryId);
    if (!draft || !found) {
      return { ok: false, message: 'Oggetto non trovato.' };
    }
    var e = found.entry;
    if (e.list !== 2 || (e.kind !== 'item' && e.kind !== 'ammo')) {
      return { ok: false, message: 'Solo gli oggetti raccolti possono cambiare destinazione.' };
    }
    var stats = getPendingLootStats();
    var totalTenths = Math.max(0, S.toWeightTenths(e.weight)) * e.qty;
    var totalW = S.fromWeightTenths(totalTenths);
    var nextDest = e.dest === 'backpack' ? 'cargo' : 'backpack';

    if (nextDest === 'cargo' && e.kind !== 'ammo' && S.toWeightTenths(stats.cargoFree) < totalTenths) {
      return { ok: false, message: 'Spazio insufficiente nella Stiva (' + S.formatWeight(totalW) + ' pt. richiesti).' };
    }
    if (nextDest === 'backpack' && S.toWeightTenths(stats.bpFree) < totalTenths) {
      return { ok: false, message: 'Spazio insufficiente nello Zaino (' + S.formatWeight(totalW) + ' pt. richiesti).' };
    }

    e.dest = nextDest;
    S.notifyUI();
    return { ok: true };
  }

  function splitLootEntry(entryId) {
    var draft = S.state.pendingLoot;
    var found = findLootEntry(entryId);
    if (!draft || !found) {
      return { ok: false, message: 'Oggetto non trovato.' };
    }
    var e = found.entry;
    if (e.list !== 2 || (e.kind !== 'item' && e.kind !== 'ammo') || e.qty <= 1) {
      return { ok: false, message: 'Puoi scorporare solo pile con più di 1 unità in Oggetti raccolti.' };
    }
    e.qty -= 1;
    draft.entries.splice(found.index + 1, 0, {
      entryId: 'L-' + (draft.nextEntryId++),
      kind: e.kind,
      id: e.id,
      name: e.name,
      icon: e.icon,
      weight: e.weight,
      qty: 1,
      origin: 'drop',
      fromStatus: Boolean(e.fromStatus),
      list: 2,
      dest: e.dest
    });
    S.notifyUI();
    return { ok: true };
  }

  function restoreGroundEntry(entryId) {
    var found = findLootEntry(entryId);
    if (!found) {
      return { ok: false, message: 'Oggetto non trovato.' };
    }
    var e = found.entry;
    if (e.list !== 1 || (e.origin !== 'backpack' && e.origin !== 'cargo')) {
      return { ok: false, message: 'Questo oggetto non ha una lista di origine.' };
    }
    var targetList = e.origin === 'backpack' ? 3 : 4;
    var stats = getPendingLootStats();
    var freeTenths = S.toWeightTenths(targetList === 3 ? stats.bpFree : stats.cargoFree);
    var unitTenths = Math.max(0, S.toWeightTenths(e.weight));
    var fitQty = (unitTenths === 0 || (e.kind === 'ammo' && targetList === 4))
      ? e.qty
      : Math.min(e.qty, Math.floor(freeTenths / unitTenths));
    if (fitQty <= 0) {
      return {
        ok: false,
        message: 'Spazio insufficiente per ripristinare in ' + (targetList === 3 ? 'Zaino' : 'Stiva') + '.'
      };
    }
    return moveLootEntry(entryId, targetList, fitQty);
  }

  function hasGroundEntries(draft) {
    var d = draft || S.state.pendingLoot;
    if (!d || !Array.isArray(d.entries)) {
      return false;
    }
    var i, e;
    for (i = 0; i < d.entries.length; i += 1) {
      e = d.entries[i];
      if (e && e.list === 1 && S.toInt(e.qty, 0) > 0) {
        return true;
      }
    }
    return false;
  }

  function canUseLootEntry(entryId) {
    var draft = S.state.pendingLoot;
    var found = findLootEntry(entryId);
    if (!draft || !found) {
      return false;
    }
    var e = found.entry;
    return Boolean(e && e.kind === 'item' && S.toInt(e.qty, 0) > 0 && S.ITEMS && S.ITEMS[e.id]);
  }

  function useLootEntry(entryId, targetEquipUid) {
    var draft = S.state.pendingLoot;
    var found = findLootEntry(entryId);
    if (!draft || !found) {
      return { ok: false, message: 'Oggetto non trovato.' };
    }
    var e = found.entry;
    if (e.kind !== 'item' || S.toInt(e.qty, 0) <= 0) {
      return { ok: false, message: 'Questo elemento non può essere utilizzato.' };
    }
    var def = S.ITEMS && S.ITEMS[e.id];
    if (!def) {
      return { ok: false, message: 'Oggetto non valido.' };
    }
    var lv = S.getLevelData(S.state.player.level);
    var eff = def.effect || {};
    var msg = '';

    if (def.effervescent && typeof S.canConsumeEffervescent === 'function' && !S.canConsumeEffervescent()) {
      return { ok: false, message: 'Non puoi assumere altre sostanze effervescenti finché Effervescenza è attivo.' };
    }

    function consumeOneLootUnit() {
      e.qty -= 1;
      if (e.qty <= 0) {
        draft.entries.splice(found.index, 1);
      }
      if (typeof S.recordItemUsed === 'function') {
        S.recordItemUsed(1);
      }
    }

    function getOccupiedStatusIndices() {
      var res = [];
      if (typeof S.getStatusSlots !== 'function') {
        return res;
      }
      var slots = S.getStatusSlots();
      var si;
      for (si = 0; si < slots.length; si += 1) {
        if (slots[si]) {
          res.push(si);
        }
      }
      return res;
    }

    if (eff.type === 'heal_flat') {
      if (S.state.player.hp >= lv.maxHp) {
        return { ok: false, message: 'La Vita è già al massimo.' };
      }
      var effFlatHeal = typeof S.computeModifiedHeal === 'function'
        ? S.computeModifiedHeal(S.toInt(eff.value, 0))
        : S.toInt(eff.value, 0);
      var prevHp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effFlatHeal);
      consumeOneLootUnit();
      msg = def.name + ': +' + (S.state.player.hp - prevHp) + ' Vita.';
    } else if (eff.type === 'heal_pct') {
      var occForMed = eff.cleanseAllStatuses ? getOccupiedStatusIndices() : [];
      var canHealMed = S.state.player.hp < lv.maxHp;
      var canCleanseMed = Boolean(eff.cleanseAllStatuses && occForMed.length > 0);
      if (!canHealMed && !canCleanseMed) {
        return {
          ok: false,
          message: eff.cleanseAllStatuses
            ? 'La Vita è già al massimo e non hai Status attivi.'
            : 'La Vita è già al massimo.'
        };
      }
      var medHealed = 0;
      if (canHealMed) {
        var rawPctHeal = Math.max(1, Math.round((lv.maxHp * S.toInt(eff.value, 0)) / 100));
        var pctHeal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawPctHeal) : rawPctHeal;
        var beforeHp = S.state.player.hp;
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + pctHeal);
        medHealed = S.state.player.hp - beforeHp;
      }
      consumeOneLootUnit();
      var medCleansedCount = 0;
      if (canCleanseMed && typeof S.cleanseAllStatuses === 'function') {
        medCleansedCount = occForMed.length;
        S.cleanseAllStatuses({ reason: 'item_cleanse', silent: true });
      }
      var medParts = [];
      if (medHealed > 0) { medParts.push('+' + medHealed + ' Vita'); }
      if (medCleansedCount > 0) { medParts.push('rimossi ' + medCleansedCount + ' Status'); }
      msg = def.name + ': ' + (medParts.length > 0 ? medParts.join(', ') + '.' : 'nessun effetto.');
    } else if (eff.type === 'cleanse_random_and_heal') {
      var occSlots = getOccupiedStatusIndices();
      var canHealBomb = S.state.player.hp < lv.maxHp;
      if (occSlots.length === 0 && !canHealBomb) {
        return { ok: false, message: 'Nessuno Status attivo da purificare e Vita già al massimo.' };
      }
      consumeOneLootUnit();
      var cleansedNames = [];
      var cleanseTargetCount = Math.max(1, S.toInt(eff.count, 1));
      var poolSlots = occSlots.slice();
      var ci, poolPick, pickIdx, allSlots, pickedEntry, pickedDef;
      for (ci = 0; ci < cleanseTargetCount && poolSlots.length > 0; ci += 1) {
        poolPick = S.randomInt(0, poolSlots.length - 1);
        pickIdx = poolSlots.splice(poolPick, 1)[0];
        if (typeof S.cleanseStatusSlot === 'function') {
          allSlots = S.getStatusSlots();
          pickedEntry = allSlots[pickIdx];
          pickedDef = (pickedEntry && typeof S.getStatusDef === 'function') ? S.getStatusDef(pickedEntry.id) : null;
          cleansedNames.push(pickedDef ? pickedDef.name : (pickedEntry ? pickedEntry.id : 'Status'));
          S.cleanseStatusSlot(pickIdx, { reason: 'item_cleanse', silent: true });
        }
      }
      var bombHealed = 0;
      if (S.state.player.hp < lv.maxHp) {
        var rawBombHeal = Math.max(1, S.toInt(eff.value, 1));
        var bombHealVal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawBombHeal) : rawBombHeal;
        var prevBombHp = S.state.player.hp;
        S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + bombHealVal);
        bombHealed = S.state.player.hp - prevBombHp;
      }
      var bombParts = [];
      if (cleansedNames.length > 0) { bombParts.push('purificato ' + cleansedNames.join(', ')); }
      if (bombHealed > 0) { bombParts.push('+' + bombHealed + ' Vita'); }
      msg = def.name + ': ' + (bombParts.length > 0 ? bombParts.join(', ') + '.' : 'utilizzata.');
    } else if (eff.type === 'shield_flat') {
      if (S.state.player.shield >= lv.maxShield) {
        return { ok: false, message: 'Lo Scudo è già al massimo.' };
      }
      var effFlatShield = typeof S.computeModifiedShield === 'function'
        ? S.computeModifiedShield(S.toInt(eff.value, 0))
        : S.toInt(eff.value, 0);
      var beforeShield = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effFlatShield);
      consumeOneLootUnit();
      msg = def.name + ': +' + (S.state.player.shield - beforeShield) + ' Scudo.';
    } else if (eff.type === 'heal_range') {
      if (S.state.player.hp >= lv.maxHp) {
        return { ok: false, message: 'La Vita è già al massimo.' };
      }
      var minHeal = Math.max(1, S.toInt(eff.min, 1));
      var maxHeal = Math.max(minHeal, S.toInt(eff.max, minHeal));
      var rawRollHeal = S.randomInt(minHeal, maxHeal);
      var rollHeal = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawRollHeal) : rawRollHeal;
      var prevRangeHp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + rollHeal);
      consumeOneLootUnit();
      msg = def.name + ': +' + (S.state.player.hp - prevRangeHp) + ' Vita.';
    } else if (eff.type === 'shield_range') {
      if (S.state.player.shield >= lv.maxShield) {
        return { ok: false, message: 'Lo Scudo è già al massimo.' };
      }
      var minShield = Math.max(1, S.toInt(eff.min, 1));
      var maxShield = Math.max(minShield, S.toInt(eff.max, minShield));
      var rawRollShield = S.randomInt(minShield, maxShield);
      var rollShield = typeof S.computeModifiedShield === 'function' ? S.computeModifiedShield(rawRollShield) : rawRollShield;
      var prevRangeShield = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + rollShield);
      consumeOneLootUnit();
      msg = def.name + ': +' + (S.state.player.shield - prevRangeShield) + ' Scudo.';
    } else if (eff.type === 'add_ammo' || eff.type === 'add_ammo_range') {
      var ammoAdd = eff.type === 'add_ammo'
        ? Math.max(0, S.toInt(eff.value, 0))
        : S.randomInt(Math.max(0, S.toInt(eff.min, 15)), Math.max(Math.max(0, S.toInt(eff.min, 15)), S.toInt(eff.max, 25)));
      var isInBackpack = (e.list === 3 || (e.list === 2 && e.dest === 'backpack'));
      var statsNow = getPendingLootStats();
      var ammoTenths = S.toWeightTenths(S.AMMO_WEIGHT);
      var itemTenths = S.toWeightTenths(def.weight);
      var freeWithItemRemoved = statsNow
        ? (S.toWeightTenths(statsNow.bpFree) + (isInBackpack ? itemTenths : 0))
        : 0;
      if (isInBackpack && freeWithItemRemoved >= ammoAdd * ammoTenths) {
        consumeOneLootUnit();
        S.state.backpack.ammo += ammoAdd;
        draft.ammoWeight = S.fromWeightTenths(S.toWeightTenths(draft.ammoWeight) + ammoAdd * ammoTenths);
        msg = 'Caricato +' + ammoAdd + ' Munizioni nello Zaino.';
      } else {
        consumeOneLootUnit();
        S.state.cargo.ammo += ammoAdd;
        msg = 'Aggiunte +' + ammoAdd + ' Munizioni nella Stiva.';
      }
    } else if (eff.type === 'cleanse_all') {
      var occAll = getOccupiedStatusIndices();
      if (occAll.length <= 0) {
        return { ok: false, message: 'Nessuno status attivo da purificare.' };
      }
      if (typeof S.cleanseAllStatuses === 'function') {
        S.cleanseAllStatuses({ reason: 'item_cleanse_all', silent: true });
      }
      consumeOneLootUnit();
      msg = def.name + ': purificati tutti gli status attuali.';
    } else if (eff.type === 'add_passepartout') {
      var ppGain = Math.max(1, S.toInt(eff.value, 100));
      S.state.player.passepartout = Math.max(0, S.toInt(S.state.player.passepartout, 0)) + ppGain;
      consumeOneLootUnit();
      if (typeof S.cloudAutoSave === 'function') {
        S.cloudAutoSave('use_passepartout');
      }
      msg = def.name + ': +' + S.formatNumber(ppGain) + ' punti Passepartout 🫆.';
    } else if (eff.type === 'heal_pct_range_and_shield') {
      var minPct = Math.max(1, S.toInt(eff.minPct, 10));
      var maxPct = Math.max(minPct, S.toInt(eff.maxPct, 15));
      var rolledPct = S.randomInt(minPct, maxPct);
      var rawPctHp = Math.max(1, Math.round((lv.maxHp * rolledPct) / 100));
      var effPctHp = typeof S.computeModifiedHeal === 'function' ? S.computeModifiedHeal(rawPctHp) : rawPctHp;
      var prevHpClapp = S.state.player.hp;
      S.state.player.hp = Math.min(lv.maxHp, S.state.player.hp + effPctHp);
      var rawShClapp = Math.max(0, S.toInt(eff.shield, 1));
      var effShClapp = typeof S.computeModifiedShield === 'function' ? S.computeModifiedShield(rawShClapp) : rawShClapp;
      var prevShClapp = S.state.player.shield;
      S.state.player.shield = Math.min(lv.maxShield, S.state.player.shield + effShClapp);
      if (eff.applyStatusId && typeof S.addStatus === 'function') {
        S.addStatus(eff.applyStatusId, { silent: true });
      }
      consumeOneLootUnit();
      msg = def.name + ': +' + (S.state.player.hp - prevHpClapp) + ' Vita, +' + (S.state.player.shield - prevShClapp) + ' Scudo (Effervescenza attiva).';
    } else if (eff.type === 'apply_status') {
      var targetStatusId = eff.statusId;
      var statusMeta = {};
      if (targetStatusId === 'pallone_sonda_aerostatico') {
        var curPid = S.state.player.planetId || 'earth';
        var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(curPid) : null;
        statusMeta = {
          planetId: curPid,
          planetName: curPlanet ? curPlanet.name : 'Terra',
          difficulty: 0,
          weatherId: null,
          weatherName: 'Nessuna condizione meteorologica attiva',
          weatherSummary: 'Rilevamento ambientale completato.'
        };
      }
      var stApplyRes = typeof S.addStatus === 'function'
        ? S.addStatus(targetStatusId, { meta: statusMeta, silent: true })
        : { ok: false, message: 'Modulo Status non disponibile.' };
      if (!stApplyRes.ok) {
        return { ok: false, message: stApplyRes.message || 'Impossibile attivare lo status.' };
      }
      consumeOneLootUnit();
      var stDef = typeof S.getStatusDef === 'function' ? S.getStatusDef(targetStatusId) : null;
      msg = def.name + ': attivato status ' + (stDef ? stDef.name : targetStatusId) + '.';
    } else if (eff.type === 'rename_token') {
      return { ok: false, message: 'Chiudi il Resoconto prima di usare il Chip Cambio Identità.' };
    } else if (eff.type === 'repair' || eff.type === 'repair_full') {
      var targets = typeof S.getRepairTargetsForItem === 'function' ? S.getRepairTargetsForItem(e.id, 0) : [];
      if (targets.length === 0) {
        return { ok: false, message: 'Nessun equipaggiamento compatibile danneggiato da riparare.' };
      }
      var chosen = null;
      var ti;
      if (targetEquipUid) {
        for (ti = 0; ti < targets.length; ti += 1) {
          if (targets[ti].uid === targetEquipUid) {
            chosen = targets[ti];
            break;
          }
        }
        if (!chosen) {
          return { ok: false, message: 'Equipaggiamento selezionato non valido per questo riparatore.' };
        }
      } else if (targets.length === 1) {
        chosen = targets[0];
      } else {
        return {
          ok: false,
          needsTarget: true,
          lootEntryId: entryId,
          itemId: e.id,
          targets: targets,
          message: 'Scegli quale equipaggiamento riparare.'
        };
      }
      var instObj = null;
      var slotKeys = Object.keys(S.EQUIP_SLOTS || {});
      var sk;
      for (sk = 0; sk < slotKeys.length; sk += 1) {
        if (S.state.equipment.equipped[slotKeys[sk]] && S.state.equipment.equipped[slotKeys[sk]].uid === chosen.uid) {
          instObj = S.state.equipment.equipped[slotKeys[sk]];
          break;
        }
      }
      if (!instObj && Array.isArray(S.state.equipment.storage)) {
        for (sk = 0; sk < S.state.equipment.storage.length; sk += 1) {
          if (S.state.equipment.storage[sk] && S.state.equipment.storage[sk].uid === chosen.uid) {
            instObj = S.state.equipment.storage[sk];
            break;
          }
        }
      }
      if (!instObj) {
        return { ok: false, message: 'Equipaggiamento non trovato.' };
      }
      var eqModel = S.EQUIP_MODELS[instObj.modelId];
      var beforeDd = instObj.dd;
      instObj.dd = Math.min(eqModel.maxDd, instObj.dd + chosen.repairAmount);
      var gainedDd = Math.max(0, instObj.dd - beforeDd);
      if (gainedDd > 0 && typeof S.recordDurabilityRestored === 'function') {
        S.recordDurabilityRestored(gainedDd);
      }
      consumeOneLootUnit();
      msg = eqModel.name + ' (' + instObj.uid + '): +' + gainedDd + ' Dd (' + instObj.dd + '/' + eqModel.maxDd + ').';
    } else {
      return { ok: false, message: 'Questo oggetto non può essere usato direttamente.' };
    }

    S.notifyUI();
    return { ok: true, message: msg };
  }

  function commitPendingLoot() {
    var draft = S.state.pendingLoot;
    if (!draft) {
      return { ok: false };
    }
    var nextBp = {};
    var nextCargo = {};
    var leftOnGroundCount = 0;
    var i, e, eqModel, inst;

    for (i = 0; i < draft.entries.length; i += 1) {
      e = draft.entries[i];
      if (e.list === 1) {
        if (e.kind === 'item' && S.toInt(e.qty, 0) > 0) {
          leftOnGroundCount += S.toInt(e.qty, 0);
        } else if (e.kind === 'equip') {
          leftOnGroundCount += 1;
        }
      }
      if (e.kind === 'equip') {
        if (e.list === 2) {
          eqModel = S.EQUIP_MODELS[e.id];
          if (eqModel) {
            inst = S.makeEquipInstance(e.uid, eqModel.id, e.maxDd);
            if (inst) {
              S.state.equipment.storage.push(inst);
            }
          }
        }
      } else if (e.kind === 'book') {
        if (e.list === 2) {
          if (typeof S.hasBook === 'function' && S.hasBook(e.id)) {
            var dupCr = Math.max(0, S.toInt(e.duplicateCredits, S.BOOK_DUPLICATE_CREDITS || 2000));
            S.state.player.credits += dupCr;
            S.state.stats.creditsEarned += dupCr;
          } else if (typeof S.unlockBook === 'function') {
            S.unlockBook(e.id);
          }
        }
      } else if (e.kind === 'ammo' && e.qty > 0) {
        if (e.list === 3 || (e.list === 2 && e.dest === 'backpack')) {
          S.state.backpack.ammo += S.toInt(e.qty, 0);
        } else if (e.list === 4 || (e.list === 2 && e.dest === 'cargo')) {
          S.state.cargo.ammo += S.toInt(e.qty, 0);
        }
      } else if (e.kind === 'item' && e.qty > 0) {
        if (e.list === 3 || (e.list === 2 && e.dest === 'backpack')) {
          S.addItemToMap(nextBp, e.id, e.qty);
        } else if (e.list === 4 || (e.list === 2 && e.dest === 'cargo')) {
          S.addItemToMap(nextCargo, e.id, e.qty);
        }
      }
    }

    if (leftOnGroundCount > 0 && S.state.stats) {
      S.state.stats.itemsLeftOnGround = Math.max(0, S.toInt(S.state.stats.itemsLeftOnGround, 0)) + leftOnGroundCount;
    }

    S.state.backpack.items = nextBp;
    S.state.cargo.items = nextCargo;

    if (S.state.lastMissionRecap) {
      S.state.lastMissionRecap.drops = buildDropsSummaryFromDraft(draft);
      S.state.lastMissionRecap.interactiveLoot = false;
    }

    S.state.pendingLoot = null;
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('mission_complete');
    }
    return { ok: true, itemsLeftOnGround: leftOnGroundCount };
  }

  S.buildDropsSummaryFromDraft = buildDropsSummaryFromDraft;
  S.createPendingLootDraft = createPendingLootDraft;
  S.getPendingLootStats = getPendingLootStats;
  S.canMoveLootEntry = canMoveLootEntry;
  S.moveLootEntry = moveLootEntry;
  S.toggleLootDropDestination = toggleLootDropDestination;
  S.splitLootEntry = splitLootEntry;
  S.restoreGroundEntry = restoreGroundEntry;
  S.hasGroundEntries = hasGroundEntries;
  S.canUseLootEntry = canUseLootEntry;
  S.useLootEntry = useLootEntry;
  S.commitPendingLoot = commitPendingLoot;
})();
