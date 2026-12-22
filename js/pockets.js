// js/pockets.js — Logica Pocket-System (griglia 5x4 tasche Zaino) e Patch-System (Pezze Liv. 1-5)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  function createInitialPocketsState() {
    return {
      nextId: 3,
      defaultPocketId: 'P-1',
      items: [
        {
          id: 'P-1',
          letter: 'Z',
          isDefault: true,
          shape: 'rect_h',
          color: '#0891b2',
          row: 4,
          col: 1,
          unlockedPatchSlots: 0,
          patchSlots: [null, null],
          itemOrder: []
        },
        {
          id: 'P-2',
          letter: 'A',
          isDefault: false,
          shape: 'rect_h',
          color: '#334155',
          row: 3,
          col: 1,
          unlockedPatchSlots: 0,
          patchSlots: [null, null],
          itemOrder: []
        }
      ],
      displayOrder: ['P-2'],
      assignments: {}
    };
  }

  function createInitialPatchesState() {
    return {
      nextUid: 1,
      items: []
    };
  }

  function formatPatchUid(num) {
    var n = Math.max(1, S.toInt(num, 1));
    var s = String(n);
    while (s.length < 4) {
      s = '0' + s;
    }
    return 'PZ-' + s;
  }

  function makePatchInstance(uid, opts) {
    var o = opts || {};
    var maxDd = Math.max(1, S.toInt(o.maxDd, S.PATCH_DEFAULT_DD || 3));
    var dd = o.dd === undefined || o.dd === null ? maxDd : S.clampInt(o.dd, 0, maxDd, maxDd);
    var level = S.clampInt(o.level, 1, 5, 1);
    var exp = Math.max(0, S.toInt(o.exp, 0));
    var buffs = [];
    if (Array.isArray(o.buffs)) {
      var i, b;
      for (i = 0; i < o.buffs.length; i += 1) {
        b = o.buffs[i];
        if (b && typeof b.effectId === 'string' && getPatchEffectDef(b.effectId)) {
          buffs.push({
            effectId: b.effectId,
            upgraded: Boolean(b.upgraded)
          });
        }
      }
    }
    var loc = (o.location === 'cargo' || o.location === 'pocket' || o.location === 'warehouse') ? o.location : 'backpack';
    return {
      uid: String(uid || formatPatchUid(1)),
      dd: dd,
      maxDd: maxDd,
      level: level,
      exp: exp,
      buffs: buffs,
      location: loc,
      pocketId: loc === 'pocket' && typeof o.pocketId === 'string' ? o.pocketId : null,
      slotIndex: loc === 'pocket' ? S.clampInt(o.slotIndex, 0, 1, 0) : null,
      warehousePlanetId: loc === 'warehouse' ? (typeof o.warehousePlanetId === 'string' && o.warehousePlanetId ? o.warehousePlanetId : 'earth') : null
    };
  }

  function getPatchEffectDef(effectId) {
    var list = S.PATCH_EFFECTS || [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].id === effectId) {
        return list[i];
      }
    }
    return null;
  }

  function formatPatchBuffText(buff, overrideUpgraded) {
    if (!buff) {
      return '';
    }
    var def = typeof buff === 'string' ? getPatchEffectDef(buff) : getPatchEffectDef(buff.effectId);
    if (!def) {
      return '';
    }
    var isUp = overrideUpgraded !== undefined ? Boolean(overrideUpgraded) : Boolean(buff.upgraded);
    var val = isUp ? def.upgraded : def.base;
    return def.template.replace('{v}', String(val));
  }

  function getPocketShapeMeta(shapeId) {
    var shapes = S.POCKET_SHAPES || {};
    return shapes[shapeId] || shapes.square || { id: 'square', label: 'Quadrato', w: 1, h: 1 };
  }

  function getPocketColorMeta(hex) {
    var colors = S.POCKET_COLORS || [];
    var target = String(hex || '').toLowerCase();
    var i;
    for (i = 0; i < colors.length; i += 1) {
      if (colors[i].hex.toLowerCase() === target) {
        return colors[i];
      }
    }
    return colors[0] || { id: 'black', name: 'Nero', hex: '#111827', textColor: '#f8fafc' };
  }

  function syncDisplayOrder(ps) {
    if (!ps || !Array.isArray(ps.items)) {
      return [];
    }
    var validNonDef = {};
    var i, p;
    for (i = 0; i < ps.items.length; i += 1) {
      p = ps.items[i];
      if (p && !p.isDefault) {
        validNonDef[p.id] = true;
      }
    }
    var clean = [];
    var seen = {};
    if (Array.isArray(ps.displayOrder)) {
      for (i = 0; i < ps.displayOrder.length; i += 1) {
        var id = ps.displayOrder[i];
        if (typeof id === 'string' && validNonDef[id] && !seen[id]) {
          seen[id] = true;
          clean.push(id);
        }
      }
    }
    for (i = 0; i < ps.items.length; i += 1) {
      p = ps.items[i];
      if (p && !p.isDefault && !seen[p.id]) {
        seen[p.id] = true;
        clean.push(p.id);
      }
    }
    ps.displayOrder = clean;
    return clean;
  }

  function ensurePocketsState() {
    if (!S.state) {
      return createInitialPocketsState();
    }
    if (!S.state.pockets || !Array.isArray(S.state.pockets.items) || S.state.pockets.items.length === 0) {
      S.state.pockets = createInitialPocketsState();
    }
    if (!S.state.pockets.assignments || typeof S.state.pockets.assignments !== 'object') {
      S.state.pockets.assignments = {};
    }
    if (!S.state.pockets.defaultPocketId || !getPocketByIdRaw(S.state.pockets.items, S.state.pockets.defaultPocketId)) {
      S.state.pockets.items[0].isDefault = true;
      S.state.pockets.defaultPocketId = S.state.pockets.items[0].id;
    }
    var pi;
    for (pi = 0; pi < S.state.pockets.items.length; pi += 1) {
      if (!Array.isArray(S.state.pockets.items[pi].itemOrder)) {
        S.state.pockets.items[pi].itemOrder = [];
      }
    }
    syncDisplayOrder(S.state.pockets);
    return S.state.pockets;
  }

  function ensurePatchesState() {
    if (!S.state) {
      return createInitialPatchesState();
    }
    if (!S.state.patches || typeof S.state.patches !== 'object' || !Array.isArray(S.state.patches.items)) {
      S.state.patches = createInitialPatchesState();
    }
    if (!S.state.patches.nextUid || S.state.patches.nextUid < 1) {
      S.state.patches.nextUid = 1;
    }
    return S.state.patches;
  }

  function getPocketByIdRaw(list, id) {
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].id === id) {
        return list[i];
      }
    }
    return null;
  }

  function getPockets() {
    return ensurePocketsState().items;
  }

  function getPocketById(id) {
    return getPocketByIdRaw(getPockets(), id);
  }

  function getDefaultPocket() {
    var ps = ensurePocketsState();
    return getPocketByIdRaw(ps.items, ps.defaultPocketId) || ps.items[0];
  }

  function rectsOverlap(r1, c1, w1, h1, r2, c2, w2, h2) {
    return c1 < c2 + w2 && c1 + w1 > c2 && r1 < r2 + h2 && r1 + h1 > r2;
  }

  function canPlacePocketAt(pocketId, row, col, shapeId) {
    var rows = S.toInt(S.POCKET_GRID_ROWS, 5);
    var cols = S.toInt(S.POCKET_GRID_COLS, 4);
    var shape = getPocketShapeMeta(shapeId);
    var r = S.toInt(row, -1);
    var c = S.toInt(col, -1);
    if (r < 0 || c < 0 || r + shape.h > rows || c + shape.w > cols) {
      return false;
    }
    var list = getPockets();
    var i, p, ps;
    for (i = 0; i < list.length; i += 1) {
      p = list[i];
      if (p.id === pocketId) {
        continue;
      }
      ps = getPocketShapeMeta(p.shape);
      if (rectsOverlap(r, c, shape.w, shape.h, p.row, p.col, ps.w, ps.h)) {
        return false;
      }
    }
    return true;
  }

  function findFirstFreePlacement(shapeId, excludePocketId) {
    var rows = S.toInt(S.POCKET_GRID_ROWS, 5);
    var cols = S.toInt(S.POCKET_GRID_COLS, 4);
    var shape = getPocketShapeMeta(shapeId);
    var r, c;
    for (r = 0; r <= rows - shape.h; r += 1) {
      for (c = 0; c <= cols - shape.w; c += 1) {
        if (canPlacePocketAt(excludePocketId || null, r, c, shapeId)) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  }

  function findNextAvailableLetter() {
    var used = {};
    var list = getPockets();
    var i;
    for (i = 0; i < list.length; i += 1) {
      used[String(list[i].letter || '').toUpperCase()] = true;
    }
    var alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (i = 0; i < alpha.length; i += 1) {
      if (!used[alpha.charAt(i)]) {
        return alpha.charAt(i);
      }
    }
    return 'X';
  }

  function unlockNewPocket() {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi sbloccare tasche durante una missione.' };
    }
    var ps = ensurePocketsState();
    var maxP = S.toInt(S.MAX_POCKETS, 10);
    if (ps.items.length >= maxP) {
      return { ok: false, message: 'Hai già sbloccato tutte le ' + maxP + ' tasche.' };
    }
    var cost = S.POCKET_UNLOCK_COST || { liquids: 1000, clues: 10000 };
    if (S.state.player.liquids < cost.liquids) {
      return { ok: false, message: 'Liquidi Plusvalenti insufficienti (' + S.formatNumber(cost.liquids) + ' richiesti).' };
    }
    if (S.state.player.clues < cost.clues) {
      return { ok: false, message: 'Punti Indizio insufficienti (' + S.formatNumber(cost.clues) + ' richiesti).' };
    }
    var pos = findFirstFreePlacement('square', null);
    if (!pos) {
      return { ok: false, message: 'Nessuno spazio libero nella griglia 5×4: libera una cella e riprova.' };
    }
    S.state.player.liquids -= cost.liquids;
    S.state.player.clues -= cost.clues;
    var newId = 'P-' + (ps.nextId++);
    var newLetter = findNextAvailableLetter();
    var newPocket = {
      id: newId,
      letter: newLetter,
      isDefault: false,
      shape: 'square',
      color: '#111827',
      row: pos.row,
      col: pos.col,
      unlockedPatchSlots: 0,
      patchSlots: [null, null],
      itemOrder: []
    };
    ps.items.push(newPocket);
    syncDisplayOrder(ps);
    S.notifyUI();
    return { ok: true, pocket: newPocket, message: 'Nuova tasca "' + newLetter + '" sbloccata!' };
  }

  function movePocketOnGrid(pocketId, targetRow, targetCol) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi spostare tasche durante una missione.' };
    }
    var p = getPocketById(pocketId);
    if (!p) {
      return { ok: false, message: 'Tasca non trovata.' };
    }
    var r = S.toInt(targetRow, -1);
    var c = S.toInt(targetCol, -1);
    if (p.row === r && p.col === c) {
      return { ok: true, changed: false };
    }
    if (canPlacePocketAt(p.id, r, c, p.shape)) {
      p.row = r;
      p.col = c;
      S.notifyUI();
      return { ok: true, changed: true };
    }
    // Verifica se sta sovrapponendo esattamente 1 altra tasca per scambio rapido
    var rows = S.toInt(S.POCKET_GRID_ROWS, 5);
    var cols = S.toInt(S.POCKET_GRID_COLS, 4);
    var pShape = getPocketShapeMeta(p.shape);
    if (r < 0 || c < 0 || r + pShape.h > rows || c + pShape.w > cols) {
      return { ok: false, message: 'Posizione fuori dalla griglia.' };
    }
    var list = getPockets();
    var hits = [];
    var i, other, oShape;
    for (i = 0; i < list.length; i += 1) {
      other = list[i];
      if (other.id === p.id) {
        continue;
      }
      oShape = getPocketShapeMeta(other.shape);
      if (rectsOverlap(r, c, pShape.w, pShape.h, other.row, other.col, oShape.w, oShape.h)) {
        hits.push(other);
      }
    }
    if (hits.length === 1) {
      other = hits[0];
      oShape = getPocketShapeMeta(other.shape);
      var oldR = p.row;
      var oldC = p.col;
      var otherOldR = other.row;
      var otherOldC = other.col;
      var oFitsOld = (oldR + oShape.h <= rows && oldC + oShape.w <= cols);
      if (oFitsOld && !rectsOverlap(r, c, pShape.w, pShape.h, oldR, oldC, oShape.w, oShape.h)) {
        p.row = r;
        p.col = c;
        other.row = oldR;
        other.col = oldC;
        // Verifica nessuna collisione residua con terzi
        if (canPlacePocketAt(p.id, p.row, p.col, p.shape) && canPlacePocketAt(other.id, other.row, other.col, other.shape)) {
          S.notifyUI();
          return { ok: true, changed: true, swapped: true };
        }
        p.row = oldR;
        p.col = oldC;
        other.row = otherOldR;
        other.col = otherOldC;
      }
    }
    return { ok: false, message: 'Spazio occupato da un\'altra tasca.' };
  }

  function setPocketShape(pocketId, nextShape) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi modificare le tasche durante una missione.' };
    }
    if (!S.POCKET_SHAPES || !S.POCKET_SHAPES[nextShape]) {
      return { ok: false, message: 'Forma non valida.' };
    }
    var p = getPocketById(pocketId);
    if (!p) {
      return { ok: false, message: 'Tasca non trovata.' };
    }
    if (p.shape === nextShape) {
      return { ok: true, changed: false };
    }
    var candidates = [
      { row: p.row, col: p.col },
      { row: p.row, col: p.col - 1 },
      { row: p.row - 1, col: p.col }
    ];
    var i, cand;
    for (i = 0; i < candidates.length; i += 1) {
      cand = candidates[i];
      if (canPlacePocketAt(p.id, cand.row, cand.col, nextShape)) {
        p.shape = nextShape;
        p.row = cand.row;
        p.col = cand.col;
        S.notifyUI();
        return { ok: true, changed: true };
      }
    }
    var free = findFirstFreePlacement(nextShape, p.id);
    if (!free) {
      return { ok: false, message: 'Spazio insufficiente nella griglia per questa forma.' };
    }
    p.shape = nextShape;
    p.row = free.row;
    p.col = free.col;
    S.notifyUI();
    return { ok: true, changed: true };
  }

  function setPocketColor(pocketId, colorHex) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi modificare le tasche durante una missione.' };
    }
    var p = getPocketById(pocketId);
    if (!p) {
      return { ok: false, message: 'Tasca non trovata.' };
    }
    var meta = getPocketColorMeta(colorHex);
    p.color = meta.hex;
    S.notifyUI();
    return { ok: true, color: meta.hex };
  }

  function setPocketLetter(pocketId, rawLetter) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi modificare le tasche durante una missione.' };
    }
    var p = getPocketById(pocketId);
    if (!p) {
      return { ok: false, message: 'Tasca non trovata.' };
    }
    var clean = String(rawLetter || '').trim().toUpperCase();
    if (!/^[A-Z]$/.test(clean)) {
      return { ok: false, message: 'Inserisci una sola lettera maiuscola (A–Z).' };
    }
    var list = getPockets();
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].id !== p.id && String(list[i].letter || '').toUpperCase() === clean) {
        return { ok: false, message: 'La lettera "' + clean + '" è già usata da un\'altra tasca.' };
      }
    }
    p.letter = clean;
    S.notifyUI();
    return { ok: true, letter: clean };
  }

  function syncPocketItemOrders(ps) {
    if (!ps || !Array.isArray(ps.items)) {
      return;
    }
    var assign = ps.assignments || {};
    var bpKeys = Object.keys((S.state && S.state.backpack && S.state.backpack.items) || {});
    var assignKeys = Object.keys(assign);
    var i, p, pid, present, nextOrder, seen, k, j;

    for (i = 0; i < ps.items.length; i += 1) {
      p = ps.items[i];
      pid = p.id;
      present = {};
      for (j = 0; j < assignKeys.length; j += 1) {
        k = assignKeys[j];
        if (S.ITEMS[k] && S.toInt(assign[k] && assign[k][pid], 0) > 0) {
          present[k] = true;
        }
      }
      nextOrder = [];
      seen = {};
      if (Array.isArray(p.itemOrder)) {
        for (j = 0; j < p.itemOrder.length; j += 1) {
          k = p.itemOrder[j];
          if (typeof k === 'string' && present[k] && !seen[k]) {
            seen[k] = true;
            nextOrder.push(k);
          }
        }
      }
      for (j = 0; j < bpKeys.length; j += 1) {
        k = bpKeys[j];
        if (present[k] && !seen[k]) {
          seen[k] = true;
          nextOrder.push(k);
        }
      }
      for (j = 0; j < assignKeys.length; j += 1) {
        k = assignKeys[j];
        if (present[k] && !seen[k]) {
          seen[k] = true;
          nextOrder.push(k);
        }
      }
      p.itemOrder = nextOrder;
    }
  }

  function syncPocketAssignments() {
    var ps = ensurePocketsState();
    var defaultPocket = getDefaultPocket();
    var validIds = {};
    var i, pid;
    for (i = 0; i < ps.items.length; i += 1) {
      validIds[ps.items[i].id] = true;
    }

    var bpItems = (S.state.backpack && S.state.backpack.items) || {};
    var assign = ps.assignments;
    var itemId, targetQty, curMap, sum, keys, pKey, q, diff, removeOrder;

    // Rimuovi item che non sono più nello Zaino
    for (itemId in assign) {
      if (Object.prototype.hasOwnProperty.call(assign, itemId)) {
        if (!S.ITEMS[itemId] || S.toInt(bpItems[itemId], 0) <= 0) {
          delete assign[itemId];
        }
      }
    }

    for (itemId in bpItems) {
      if (!Object.prototype.hasOwnProperty.call(bpItems, itemId) || !S.ITEMS[itemId]) {
        continue;
      }
      targetQty = Math.max(0, S.toInt(bpItems[itemId], 0));
      if (targetQty <= 0) {
        delete assign[itemId];
        continue;
      }
      if (!assign[itemId] || typeof assign[itemId] !== 'object') {
        assign[itemId] = {};
      }
      curMap = assign[itemId];
      sum = 0;
      keys = Object.keys(curMap);
      for (i = 0; i < keys.length; i += 1) {
        pKey = keys[i];
        q = Math.max(0, S.toInt(curMap[pKey], 0));
        if (q <= 0 || !validIds[pKey]) {
          delete curMap[pKey];
        } else {
          curMap[pKey] = q;
          sum += q;
        }
      }
      if (sum < targetQty) {
        diff = targetQty - sum;
        curMap[defaultPocket.id] = S.toInt(curMap[defaultPocket.id], 0) + diff;
      } else if (sum > targetQty) {
        diff = sum - targetQty;
        // Rimuovi prima dalla tasca default, poi dalle altre in ordine di lettera
        removeOrder = ps.items.slice().sort(function (a, b) {
          if (a.id === defaultPocket.id) { return -1; }
          if (b.id === defaultPocket.id) { return 1; }
          return String(a.letter).localeCompare(String(b.letter));
        });
        for (i = 0; i < removeOrder.length && diff > 0; i += 1) {
          pid = removeOrder[i].id;
          q = S.toInt(curMap[pid], 0);
          if (q > 0) {
            var take = Math.min(q, diff);
            q -= take;
            diff -= take;
            if (q <= 0) {
              delete curMap[pid];
            } else {
              curMap[pid] = q;
            }
          }
        }
      }
    }
    syncPocketItemOrders(ps);
  }

  function getPocketItemsMap(pocketId) {
    syncPocketAssignments();
    var out = {};
    var assign = ensurePocketsState().assignments;
    var p = getPocketById(pocketId);
    var itemId, q, i;
    if (p && Array.isArray(p.itemOrder)) {
      for (i = 0; i < p.itemOrder.length; i += 1) {
        itemId = p.itemOrder[i];
        q = S.toInt(assign[itemId] && assign[itemId][pocketId], 0);
        if (q > 0 && S.ITEMS[itemId]) {
          out[itemId] = q;
        }
      }
      return out;
    }
    for (itemId in assign) {
      if (Object.prototype.hasOwnProperty.call(assign, itemId)) {
        q = S.toInt(assign[itemId] && assign[itemId][pocketId], 0);
        if (q > 0 && S.ITEMS[itemId]) {
          out[itemId] = q;
        }
      }
    }
    return out;
  }

  function reorderPocketItem(pocketId, itemId, targetItemId, position) {
    syncPocketAssignments();
    var p = getPocketById(pocketId);
    if (!p || !Array.isArray(p.itemOrder)) {
      return { ok: false, message: 'Tasca non trovata.' };
    }
    var orig = p.itemOrder;
    if (orig.indexOf(itemId) === -1) {
      return { ok: false, message: 'Oggetto non trovato nella tasca.' };
    }
    if (targetItemId && targetItemId === itemId) {
      return { ok: true, changed: false };
    }
    var filtered = [];
    var i;
    for (i = 0; i < orig.length; i += 1) {
      if (orig[i] !== itemId) {
        filtered.push(orig[i]);
      }
    }
    var next = filtered.slice();
    if (targetItemId && targetItemId !== itemId) {
      var targetIdx = next.indexOf(targetItemId);
      if (targetIdx !== -1) {
        var insertIdx = position === 'before' ? targetIdx : targetIdx + 1;
        next.splice(insertIdx, 0, itemId);
      } else {
        next.push(itemId);
      }
    } else {
      next.push(itemId);
    }

    var changed = next.length !== orig.length;
    if (!changed) {
      for (i = 0; i < next.length; i += 1) {
        if (next[i] !== orig[i]) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) {
      return { ok: true, changed: false };
    }

    p.itemOrder = next;
    if (p.isDefault && !hasNonDefaultPocketItems() && S.state && S.state.backpack && S.state.backpack.items) {
      var bpMap = S.state.backpack.items;
      var newBp = {};
      var k;
      for (i = 0; i < next.length; i += 1) {
        k = next[i];
        if (Object.prototype.hasOwnProperty.call(bpMap, k)) {
          newBp[k] = bpMap[k];
        }
      }
      var rest = Object.keys(bpMap);
      for (i = 0; i < rest.length; i += 1) {
        k = rest[i];
        if (!Object.prototype.hasOwnProperty.call(newBp, k)) {
          newBp[k] = bpMap[k];
        }
      }
      S.state.backpack.items = newBp;
    }
    S.notifyUI();
    return { ok: true, changed: true };
  }

  function getPocketItemCount(pocketId) {
    var map = getPocketItemsMap(pocketId);
    var total = 0;
    var distinct = 0;
    var k;
    for (k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        total += map[k];
        distinct += 1;
      }
    }
    return { totalUnits: total, distinctTypes: distinct };
  }

  function getItemPocketBreakdown(itemId) {
    syncPocketAssignments();
    var curMap = ensurePocketsState().assignments[itemId];
    if (!curMap) {
      return [];
    }
    var ps = getPockets();
    var list = [];
    var i, p, q;
    for (i = 0; i < ps.length; i += 1) {
      p = ps[i];
      q = S.toInt(curMap[p.id], 0);
      if (q > 0) {
        list.push({ pocket: p, qty: q });
      }
    }
    list.sort(function (a, b) {
      if (a.pocket.isDefault) { return -1; }
      if (b.pocket.isDefault) { return 1; }
      return String(a.pocket.letter).localeCompare(String(b.pocket.letter));
    });
    return list;
  }

  function moveItemBetweenPockets(itemId, fromPocketId, toPocketId, qty) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi riorganizzare gli oggetti tra le tasche durante una missione.' };
    }
    if (fromPocketId === toPocketId) {
      return { ok: false, message: 'Seleziona una tasca diversa.' };
    }
    var fromP = getPocketById(fromPocketId);
    var toP = getPocketById(toPocketId);
    if (!fromP || !toP || !S.ITEMS[itemId]) {
      return { ok: false, message: 'Tasca o oggetto non valido.' };
    }
    syncPocketAssignments();
    var curMap = ensurePocketsState().assignments[itemId];
    var avail = curMap ? S.toInt(curMap[fromPocketId], 0) : 0;
    if (avail <= 0) {
      return { ok: false, message: 'Oggetto non presente nella tasca di origine.' };
    }
    var moveQty = qty === 'all' ? avail : S.clampInt(qty, 1, avail, 1);
    curMap[fromPocketId] = avail - moveQty;
    if (curMap[fromPocketId] <= 0) {
      delete curMap[fromPocketId];
    }
    curMap[toPocketId] = S.toInt(curMap[toPocketId], 0) + moveQty;
    S.notifyUI();
    return {
      ok: true,
      qty: moveQty,
      message: 'Spostato ×' + moveQty + ' ' + S.ITEMS[itemId].name + ' in tasca "' + toP.letter + '".'
    };
  }

  function consumeItemFromPocket(itemId, pocketId, qty) {
    syncPocketAssignments();
    var count = Math.max(1, S.toInt(qty, 1));
    var assign = ensurePocketsState().assignments;
    var curMap = assign[itemId];
    if (!curMap || S.toInt(curMap[pocketId], 0) < count) {
      return false;
    }
    curMap[pocketId] -= count;
    if (curMap[pocketId] <= 0) {
      delete curMap[pocketId];
    }
    S.removeItemFromMap(S.state.backpack.items, itemId, count);
    syncPocketAssignments();
    return true;
  }

  // --- Gestione Pezze (Patch-System) ---

  function getAllPatches() {
    return ensurePatchesState().items;
  }

  function getPatchByUid(uid) {
    var list = getAllPatches();
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].uid === uid) {
        return list[i];
      }
    }
    return null;
  }

  function getUnattachedPatches(location, planetId) {
    var list = getAllPatches();
    var out = [];
    var i, p;
    for (i = 0; i < list.length; i += 1) {
      p = list[i];
      if (!location && p.location !== 'pocket') {
        out.push(p);
      } else if (location === 'warehouse') {
        if (p.location === 'warehouse' && (!planetId || (p.warehousePlanetId || 'earth') === planetId)) {
          out.push(p);
        }
      } else if (p.location === location) {
        out.push(p);
      }
    }
    return out;
  }

  function getPatchesInPocket(pocketId) {
    var pocket = getPocketById(pocketId);
    if (!pocket) {
      return [];
    }
    var out = [];
    var i, uid, p;
    for (i = 0; i < 2; i += 1) {
      uid = pocket.patchSlots && pocket.patchSlots[i];
      p = uid ? getPatchByUid(uid) : null;
      if (p) {
        out.push(p);
      }
    }
    return out;
  }

  function getPatchesWeightTenths(location, planetId) {
    var list = getAllPatches();
    var unitTenths = S.toWeightTenths(S.PATCH_WEIGHT || 0.1);
    var total = 0;
    var i, p;
    for (i = 0; i < list.length; i += 1) {
      p = list[i];
      if (location === 'warehouse') {
        if (p.location === 'warehouse' && (!planetId || (p.warehousePlanetId || 'earth') === planetId)) {
          total += unitTenths;
        }
      } else if (p.location === location) {
        total += unitTenths;
      }
    }
    return total;
  }

  function canTransferPatchDrag(uid, direction) {
    if (S.state.mission && S.state.mission.active) {
      return false;
    }
    var p = getPatchByUid(uid);
    if (!p || p.location === 'pocket') {
      return false;
    }
    var unitTenths = S.toWeightTenths(S.PATCH_WEIGHT || 0.1);
    if (direction === 'toCargo' && p.location === 'backpack') {
      return S.toWeightTenths(S.getCargoFreeWeight()) >= unitTenths;
    }
    if (direction === 'toBackpack' && p.location === 'cargo') {
      return S.toWeightTenths(S.getBackpackFreeWeight()) >= unitTenths;
    }
    return false;
  }

  function transferPatch(uid, direction) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi spostare pezze durante una missione.' };
    }
    var p = getPatchByUid(uid);
    if (!p) {
      return { ok: false, message: 'Pezza non trovata.' };
    }
    if (p.location === 'pocket') {
      return { ok: false, message: 'Stacca prima la pezza dalla tasca.' };
    }
    var unitTenths = S.toWeightTenths(S.PATCH_WEIGHT || 0.1);
    if (direction === 'toCargo') {
      if (p.location !== 'backpack') {
        return { ok: false, message: 'Questa pezza è già nella Stiva.' };
      }
      if (S.toWeightTenths(S.getCargoFreeWeight()) < unitTenths) {
        return { ok: false, message: 'Spazio insufficiente nella Stiva.' };
      }
      p.location = 'cargo';
      S.notifyUI();
      return { ok: true, message: 'Pezza ' + p.uid + ' spostata nella Stiva.' };
    }
    if (direction === 'toBackpack') {
      if (p.location !== 'cargo') {
        return { ok: false, message: 'Questa pezza è già nello Zaino.' };
      }
      if (S.toWeightTenths(S.getBackpackFreeWeight()) < unitTenths) {
        return { ok: false, message: 'Spazio insufficiente nello Zaino.' };
      }
      p.location = 'backpack';
      S.notifyUI();
      return { ok: true, message: 'Pezza ' + p.uid + ' spostata nello Zaino.' };
    }
    return { ok: false, message: 'Direzione non valida.' };
  }

  function unlockPocketPatchSlot(pocketId, applicatoreSource, itemPocketId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi sbloccare slot Pezza durante una missione.' };
    }
    var p = getPocketById(pocketId);
    if (!p) {
      return { ok: false, message: 'Tasca non trovata.' };
    }
    if (S.toInt(p.unlockedPatchSlots, 0) >= 2) {
      return { ok: false, message: 'La tasca "' + p.letter + '" ha già 2 slot Pezza sbloccati.' };
    }
    var usePocket = applicatoreSource !== 'cargo' && Boolean(itemPocketId);
    var srcMap = usePocket
      ? getPocketItemsMap(itemPocketId)
      : (applicatoreSource === 'cargo' ? S.state.cargo.items : S.state.backpack.items);
    if (S.toInt(srcMap && srcMap.applicatore_sorfilatura, 0) <= 0) {
      return { ok: false, message: 'Applicatore Sorfilatura non disponibile.' };
    }
    if (usePocket) {
      consumeItemFromPocket('applicatore_sorfilatura', itemPocketId, 1);
    } else {
      S.removeItemFromMap(srcMap, 'applicatore_sorfilatura', 1);
      syncPocketAssignments();
    }
    p.unlockedPatchSlots = S.toInt(p.unlockedPatchSlots, 0) + 1;
    S.notifyUI();
    return {
      ok: true,
      slotNumber: p.unlockedPatchSlots,
      message: 'Sbloccato Slot Pezza #' + p.unlockedPatchSlots + ' nella tasca "' + p.letter + '"!'
    };
  }

  function attachPatchToPocket(patchUid, pocketId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi applicare pezze durante una missione.' };
    }
    var patch = getPatchByUid(patchUid);
    var pocket = getPocketById(pocketId);
    if (!patch || !pocket) {
      return { ok: false, message: 'Pezza o tasca non trovata.' };
    }
    if (patch.location === 'pocket') {
      return { ok: false, message: 'Questa pezza è già applicata a una tasca.' };
    }
    if (patch.dd < 1) {
      return { ok: false, message: 'Durabilità insufficiente: ripara la pezza prima di applicarla.' };
    }
    var unlocked = S.toInt(pocket.unlockedPatchSlots, 0);
    if (!Array.isArray(pocket.patchSlots)) {
      pocket.patchSlots = [null, null];
    }
    var freeIdx = -1;
    var i;
    for (i = 0; i < unlocked && i < 2; i += 1) {
      if (!pocket.patchSlots[i]) {
        freeIdx = i;
        break;
      }
    }
    if (freeIdx === -1) {
      return { ok: false, message: 'Nessuno slot Pezza libero nella tasca "' + pocket.letter + '".' };
    }
    patch.dd -= 1;
    patch.location = 'pocket';
    patch.pocketId = pocket.id;
    patch.slotIndex = freeIdx;
    pocket.patchSlots[freeIdx] = patch.uid;
    S.notifyUI();
    return {
      ok: true,
      message: 'Pezza ' + patch.uid + ' applicata alla tasca "' + pocket.letter + '" (-1 durabilità).'
    };
  }

  function detachPatchFromPocket(patchUid) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi staccare pezze durante una missione.' };
    }
    var patch = getPatchByUid(patchUid);
    if (!patch || patch.location !== 'pocket') {
      return { ok: false, message: 'Questa pezza non è applicata a nessuna tasca.' };
    }
    if (patch.dd < 1) {
      return { ok: false, message: 'Durabilità insufficiente (0): ripara la pezza prima di staccarla.' };
    }
    var unitTenths = S.toWeightTenths(S.PATCH_WEIGHT || 0.1);
    if (S.toWeightTenths(S.getBackpackFreeWeight()) < unitTenths) {
      return { ok: false, message: 'Spazio insufficiente nello Zaino (serve 0,1 pt. libero per staccare la pezza).' };
    }
    var pocket = getPocketById(patch.pocketId);
    if (pocket && Array.isArray(pocket.patchSlots) && patch.slotIndex !== null && patch.slotIndex !== undefined) {
      pocket.patchSlots[patch.slotIndex] = null;
    }
    patch.dd -= 1;
    patch.location = 'backpack';
    patch.pocketId = null;
    patch.slotIndex = null;
    S.notifyUI();
    return {
      ok: true,
      message: 'Pezza ' + patch.uid + ' staccata e riportata nello Zaino (-1 durabilità).'
    };
  }

  function awardPatchExpFromKill(expPerAlien) {
    var gain = Math.max(0, S.toInt(expPerAlien, 1));
    if (gain <= 0) {
      return 0;
    }
    var list = getAllPatches();
    var caps = S.PATCH_LEVEL_EXP || { 1: 300, 2: 500, 3: 1500, 4: 5000, 5: null };
    var totalAdded = 0;
    var i, p, cap, add;
    for (i = 0; i < list.length; i += 1) {
      p = list[i];
      if (p.location !== 'pocket') {
        continue;
      }
      cap = caps[p.level];
      if (!cap) {
        p.exp += gain;
        totalAdded += gain;
      } else if (p.exp < cap) {
        add = Math.min(gain, cap - p.exp);
        p.exp += add;
        totalAdded += add;
      }
    }
    if (totalAdded > 0 && S.state && S.state.stats) {
      S.state.stats.patchExpTotal = Math.max(0, S.toInt(S.state.stats.patchExpTotal, 0)) + totalAdded;
    }
    return totalAdded;
  }

  function canUpgradePatch(patchOrUid) {
    var p = typeof patchOrUid === 'string' ? getPatchByUid(patchOrUid) : patchOrUid;
    if (!p || p.level >= 5) {
      return false;
    }
    var cap = (S.PATCH_LEVEL_EXP && S.PATCH_LEVEL_EXP[p.level]) || null;
    return Boolean(cap && p.exp >= cap);
  }

  function rollWeightedPatchChoice(poolLength, favoriteIndex) {
    var n = Math.max(1, S.toInt(poolLength, 1));
    if (n === 1) {
      return 0;
    }
    // Bonus esatto +5% sulla probabilità della voce favorita rispetto a ciascuna altra
    var fav = S.clampInt(favoriteIndex, 0, n - 1, 0);
    var baseShare = 95 / n;
    var r = Math.random() * 100;
    var acc = 0;
    var i, w;
    for (i = 0; i < n; i += 1) {
      w = baseShare + (i === fav ? 5 : 0);
      acc += w;
      if (r < acc) {
        return i;
      }
    }
    return n - 1;
  }

  function preparePatchUpgradeSpin(patchUid, favoriteIndex) {
    var p = getPatchByUid(patchUid);
    if (!p) {
      return { ok: false, message: 'Pezza non trovata.' };
    }
    if (!canUpgradePatch(p)) {
      return { ok: false, message: 'Esperienza insufficiente per potenziare questa pezza.' };
    }
    var isLv5 = p.level === 4;
    var pool = isLv5 ? p.buffs : (S.PATCH_EFFECTS || []);
    if (!pool || pool.length === 0) {
      return { ok: false, message: 'Nessun potenziamento disponibile.' };
    }
    var fav = S.clampInt(favoriteIndex, 0, pool.length - 1, 0);
    var winnerIdx = rollWeightedPatchChoice(pool.length, fav);
    return {
      ok: true,
      mode: isLv5 ? 'upgrade_lv5' : 'upgrade_new',
      patchUid: p.uid,
      poolLength: pool.length,
      favoriteIndex: fav,
      winnerIndex: winnerIdx
    };
  }

  function commitPatchUpgrade(patchUid, winnerIndex) {
    var p = getPatchByUid(patchUid);
    if (!p || !canUpgradePatch(p)) {
      return { ok: false, message: 'Potenziamento non più disponibile.' };
    }
    if (p.level === 4) {
      var idx5 = S.clampInt(winnerIndex, 0, p.buffs.length - 1, 0);
      if (p.buffs[idx5]) {
        p.buffs[idx5].upgraded = true;
      }
      p.level = 5;
      p.exp = 0;
      S.notifyUI();
      return { ok: true, message: 'Pezza ' + p.uid + ' salita al Livello 5!' };
    }
    var effects = S.PATCH_EFFECTS || [];
    var idx = S.clampInt(winnerIndex, 0, effects.length - 1, 0);
    var eff = effects[idx];
    if (!eff) {
      return { ok: false, message: 'Effetto non trovato.' };
    }
    p.buffs.push({ effectId: eff.id, upgraded: false });
    p.level += 1;
    p.exp = 0;
    S.notifyUI();
    return { ok: true, message: 'Pezza ' + p.uid + ' salita al Livello ' + p.level + '!' };
  }

  function startPatchRerollSpin(patchUid, buffSlotIdx, favoriteEffectIdx, applicatoreSource, itemPocketId) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi eseguire il Reroll durante una missione.' };
    }
    var p = getPatchByUid(patchUid);
    if (!p) {
      return { ok: false, message: 'Pezza non trovata.' };
    }
    if (p.location === 'pocket') {
      return { ok: false, message: 'Stacca prima la pezza dalla tasca per eseguire il Reroll.' };
    }
    if (p.dd < 1) {
      return { ok: false, message: 'La pezza ha 0 durabilità: riparala prima di eseguire il Reroll.' };
    }
    var bIdx = S.toInt(buffSlotIdx, -1);
    if (bIdx < 0 || bIdx >= p.buffs.length) {
      return { ok: false, message: 'Seleziona un potenziamento valido da sostituire.' };
    }
    var usePocket = applicatoreSource !== 'cargo' && Boolean(itemPocketId);
    var srcMap = usePocket
      ? getPocketItemsMap(itemPocketId)
      : (applicatoreSource === 'cargo' ? S.state.cargo.items : S.state.backpack.items);
    if (S.toInt(srcMap && srcMap.applicatore_sorfilatura, 0) <= 0) {
      return { ok: false, message: 'Applicatore Sorfilatura non disponibile.' };
    }
    var effects = S.PATCH_EFFECTS || [];
    var fav = S.clampInt(favoriteEffectIdx, 0, effects.length - 1, 0);
    var winnerIdx = rollWeightedPatchChoice(effects.length, fav);

    // Consuma Applicatore e 1 durabilità sulla pezza
    if (usePocket) {
      consumeItemFromPocket('applicatore_sorfilatura', itemPocketId, 1);
    } else {
      S.removeItemFromMap(srcMap, 'applicatore_sorfilatura', 1);
      syncPocketAssignments();
    }
    p.dd -= 1;

    return {
      ok: true,
      mode: 'reroll',
      patchUid: p.uid,
      buffSlotIdx: bIdx,
      favoriteIndex: fav,
      winnerIndex: winnerIdx
    };
  }

  function commitPatchReroll(patchUid, buffSlotIdx, winnerEffectIdx) {
    var p = getPatchByUid(patchUid);
    if (!p || !p.buffs[buffSlotIdx]) {
      return { ok: false, message: 'Pezza o slot potenziamento non trovato.' };
    }
    var effects = S.PATCH_EFFECTS || [];
    var eff = effects[S.clampInt(winnerEffectIdx, 0, effects.length - 1, 0)];
    if (!eff) {
      return { ok: false, message: 'Effetto non trovato.' };
    }
    p.buffs[buffSlotIdx].effectId = eff.id;
    S.notifyUI();
    return { ok: true, message: 'Reroll completato sulla pezza ' + p.uid + '!' };
  }

  function repairPatchWithItem(patchUid, source, qty, itemPocketId) {
    var p = getPatchByUid(patchUid);
    if (!p) {
      return { ok: false, message: 'Pezza non trovata.' };
    }
    if (source === 'cargo' && S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Durante una missione puoi usare solo oggetti nello Zaino.' };
    }
    if (p.location === 'cargo' && S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi riparare una pezza in Stiva durante la missione.' };
    }
    var usePocket = source !== 'cargo' && Boolean(itemPocketId);
    var srcMap = usePocket
      ? getPocketItemsMap(itemPocketId)
      : (source === 'cargo' ? S.state.cargo.items : S.state.backpack.items);
    var owned = Math.max(0, S.toInt(srcMap && srcMap.riparatore_pezza, 0));
    if (owned <= 0) {
      return { ok: false, message: 'Nessun Riparatore Pezza disponibile.' };
    }
    var missing = Math.max(0, p.maxDd - p.dd);
    if (missing <= 0) {
      return { ok: false, message: 'La pezza ha già la durabilità al massimo.' };
    }
    var want = Math.max(1, S.toInt(qty, 1));
    var actual = Math.min(want, owned, missing);
    if (usePocket) {
      consumeItemFromPocket('riparatore_pezza', itemPocketId, actual);
    } else {
      S.removeItemFromMap(srcMap, 'riparatore_pezza', actual);
      syncPocketAssignments();
    }
    p.dd += actual;
    S.notifyUI();
    return {
      ok: true,
      repaired: actual,
      message: 'Pezza ' + p.uid + ': +' + actual + ' durabilità (' + p.dd + '/' + p.maxDd + ').'
    };
  }

  function getPocketPatchBonuses(pocketId) {
    var res = {
      healBonusOnHeal: 0,
      shieldBonusOnShield: 0,
      ddBonusOnRepair: 0,
      ammoBonusOnMag: 0,
      healBonusOnShield: 0,
      shieldBonusOnHeal: 0
    };
    if (!pocketId) {
      return res;
    }
    var patches = getPatchesInPocket(pocketId);
    var i, j, b, def, val;
    for (i = 0; i < patches.length; i += 1) {
      for (j = 0; j < patches[i].buffs.length; j += 1) {
        b = patches[i].buffs[j];
        def = getPatchEffectDef(b.effectId);
        if (!def || def.scope !== 'pocket') {
          continue;
        }
        val = b.upgraded ? def.upgraded : def.base;
        if (def.id === 'heal_bonus_on_heal') { res.healBonusOnHeal += val; }
        else if (def.id === 'shield_bonus_on_shield') { res.shieldBonusOnShield += val; }
        else if (def.id === 'dd_bonus_on_repair') { res.ddBonusOnRepair += val; }
        else if (def.id === 'ammo_bonus_on_mag') { res.ammoBonusOnMag += val; }
        else if (def.id === 'heal_bonus_on_shield') { res.healBonusOnShield += val; }
        else if (def.id === 'shield_bonus_on_heal') { res.shieldBonusOnHeal += val; }
      }
    }
    return res;
  }

  function getGlobalPatchBonuses() {
    var res = {
      hitChancePermille: 0,
      missionExpBonusChancePct: 0,
      missionCreditsBonusChancePct: 0
    };
    var patches = getAllPatches();
    var i, j, b, def, val;
    for (i = 0; i < patches.length; i += 1) {
      if (patches[i].location !== 'pocket') {
        continue;
      }
      for (j = 0; j < patches[i].buffs.length; j += 1) {
        b = patches[i].buffs[j];
        def = getPatchEffectDef(b.effectId);
        if (!def || def.scope !== 'global') {
          continue;
        }
        val = b.upgraded ? def.upgraded : def.base;
        if (def.id === 'hit_chance_bonus') { res.hitChancePermille += val * 10; }
        else if (def.id === 'mission_exp_bonus') { res.missionExpBonusChancePct += val; }
        else if (def.id === 'mission_credits_bonus') { res.missionCreditsBonusChancePct += val; }
      }
    }
    return res;
  }

  function getOrderedPocketsForDisplay() {
    var ps = ensurePocketsState();
    var order = syncDisplayOrder(ps);
    var defPocket = getDefaultPocket();
    var result = [];
    if (defPocket) {
      result.push(defPocket);
    }
    var i, p;
    for (i = 0; i < order.length; i += 1) {
      p = getPocketByIdRaw(ps.items, order[i]);
      if (p && !p.isDefault) {
        result.push(p);
      }
    }
    return result;
  }

  function movePocketDisplayOrder(pocketId, delta) {
    if (S.state.mission && S.state.mission.active) {
      return { ok: false, message: 'Non puoi modificare l\'ordine delle tasche durante una missione.' };
    }
    var ps = ensurePocketsState();
    var order = syncDisplayOrder(ps);
    var idx = order.indexOf(pocketId);
    if (idx === -1) {
      return { ok: false, message: 'Tasca non trovata nell\'elenco ordinabile.' };
    }
    var step = delta < 0 ? -1 : 1;
    var nextIdx = idx + step;
    if (nextIdx < 0 || nextIdx >= order.length) {
      return { ok: true, changed: false };
    }
    var tmp = order[idx];
    order[idx] = order[nextIdx];
    order[nextIdx] = tmp;
    S.notifyUI();
    if (typeof S.cloudAutoSave === 'function') {
      S.cloudAutoSave('pocket_order');
    }
    return { ok: true, changed: true };
  }

  function hasNonDefaultPocketItems() {
    syncPocketAssignments();
    var list = getPockets();
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (!list[i].isDefault && getPocketItemCount(list[i].id).totalUnits > 0) {
        return true;
      }
    }
    return false;
  }

  S.createInitialPocketsState = createInitialPocketsState;
  S.createInitialPatchesState = createInitialPatchesState;
  S.formatPatchUid = formatPatchUid;
  S.makePatchInstance = makePatchInstance;
  S.getPatchEffectDef = getPatchEffectDef;
  S.formatPatchBuffText = formatPatchBuffText;
  S.getPocketShapeMeta = getPocketShapeMeta;
  S.getPocketColorMeta = getPocketColorMeta;
  S.ensurePocketsState = ensurePocketsState;
  S.ensurePatchesState = ensurePatchesState;
  S.getPockets = getPockets;
  S.getPocketById = getPocketById;
  S.getDefaultPocket = getDefaultPocket;
  S.getOrderedPocketsForDisplay = getOrderedPocketsForDisplay;
  S.movePocketDisplayOrder = movePocketDisplayOrder;
  S.hasNonDefaultPocketItems = hasNonDefaultPocketItems;
  S.canPlacePocketAt = canPlacePocketAt;
  S.findFirstFreePlacement = findFirstFreePlacement;
  S.findNextAvailableLetter = findNextAvailableLetter;
  S.unlockNewPocket = unlockNewPocket;
  S.movePocketOnGrid = movePocketOnGrid;
  S.setPocketShape = setPocketShape;
  S.setPocketColor = setPocketColor;
  S.setPocketLetter = setPocketLetter;
  S.syncPocketAssignments = syncPocketAssignments;
  S.getPocketItemsMap = getPocketItemsMap;
  S.reorderPocketItem = reorderPocketItem;
  S.getPocketItemCount = getPocketItemCount;
  S.getItemPocketBreakdown = getItemPocketBreakdown;
  S.moveItemBetweenPockets = moveItemBetweenPockets;
  S.consumeItemFromPocket = consumeItemFromPocket;
  S.getAllPatches = getAllPatches;
  S.getPatchByUid = getPatchByUid;
  S.getUnattachedPatches = getUnattachedPatches;
  S.getPatchesInPocket = getPatchesInPocket;
  S.getPatchesWeightTenths = getPatchesWeightTenths;
  S.canTransferPatchDrag = canTransferPatchDrag;
  S.transferPatch = transferPatch;
  S.unlockPocketPatchSlot = unlockPocketPatchSlot;
  S.attachPatchToPocket = attachPatchToPocket;
  S.detachPatchFromPocket = detachPatchFromPocket;
  S.awardPatchExpFromKill = awardPatchExpFromKill;
  S.canUpgradePatch = canUpgradePatch;
  S.preparePatchUpgradeSpin = preparePatchUpgradeSpin;
  S.commitPatchUpgrade = commitPatchUpgrade;
  S.startPatchRerollSpin = startPatchRerollSpin;
  S.commitPatchReroll = commitPatchReroll;
  S.repairPatchWithItem = repairPatchWithItem;
  S.getPocketPatchBonuses = getPocketPatchBonuses;
  S.getGlobalPatchBonuses = getGlobalPatchBonuses;
})();
