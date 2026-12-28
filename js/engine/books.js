// js/books.js — Catalogo libri, collezione, apertura permanente ed effetti passivi in missione
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var BOOK_DUPLICATE_CREDITS = S.BOOK_DUPLICATE_CREDITS !== undefined ? S.BOOK_DUPLICATE_CREDITS : 2000;
  var BOOKS = S.BOOKS || {};

  function getBook(bookId) {
    return bookId && BOOKS[bookId] ? BOOKS[bookId] : null;
  }

  function getAllBooks() {
    var keys = Object.keys(BOOKS);
    var list = [];
    var i;
    for (i = 0; i < keys.length; i += 1) {
      list.push(BOOKS[keys[i]]);
    }
    return list;
  }

  function hasBook(bookId) {
    var unlocked = (S.state && S.state.booksUnlocked) || [];
    return unlocked.indexOf(bookId) !== -1;
  }

  function isBookOpened(bookId) {
    var opened = (S.state && S.state.booksOpened) || [];
    return opened.indexOf(bookId) !== -1;
  }

  function unlockBook(bookId) {
    var book = getBook(bookId);
    if (!book) {
      return { ok: false, message: 'Libro non valido.' };
    }
    if (!Array.isArray(S.state.booksUnlocked)) {
      S.state.booksUnlocked = [];
    }
    if (S.state.booksUnlocked.indexOf(bookId) !== -1) {
      return {
        ok: true,
        alreadyOwned: true,
        duplicateCredits: BOOK_DUPLICATE_CREDITS
      };
    }
    S.state.booksUnlocked.push(bookId);
    return {
      ok: true,
      alreadyOwned: false,
      duplicateCredits: 0
    };
  }

  function markBookOpened(bookId) {
    if (!hasBook(bookId)) {
      return { ok: false, message: 'Non possiedi questo libro.' };
    }
    if (!Array.isArray(S.state.booksOpened)) {
      S.state.booksOpened = [];
    }
    if (S.state.booksOpened.indexOf(bookId) !== -1) {
      return { ok: true, firstOpen: false };
    }
    S.state.booksOpened.push(bookId);
    S.notifyUI();
    return { ok: true, firstOpen: true };
  }

  // Calcola probabilità e quantità effettive di una voce drop missione (solo libri già aperti almeno 1 volta)
  function getEffectiveDropEntry(entry) {
    var baseChance = S.toInt(entry && entry.chance, 0);
    var baseQty = Math.max(1, S.toInt(entry && entry.qty, 1));
    if (!entry || entry.kind !== 'item') {
      return {
        entry: entry,
        baseChance: baseChance,
        effectiveChance: baseChance,
        baseQty: baseQty,
        effectiveQty: baseQty,
        chanceBonus: 0,
        qtyBonus: 0,
        modified: false
      };
    }

    var chanceBonus = 0;
    var qtyBonus = 0;
    var opened = (S.state && S.state.booksOpened) || [];
    var i, j, book, eff;

    for (i = 0; i < opened.length; i += 1) {
      book = getBook(opened[i]);
      if (!book || !Array.isArray(book.effects)) {
        continue;
      }
      for (j = 0; j < book.effects.length; j += 1) {
        eff = book.effects[j];
        if (eff && eff.type === 'mission_drop_mod' && eff.itemId === entry.id) {
          chanceBonus += S.toInt(eff.chanceBonus, 0);
          qtyBonus += S.toInt(eff.qtyBonus, 0);
        }
      }
    }

    var effectiveChance = S.clampInt(baseChance + chanceBonus, 0, 100, baseChance);
    var effectiveQty = Math.max(1, baseQty + qtyBonus);

    return {
      entry: entry,
      baseChance: baseChance,
      effectiveChance: effectiveChance,
      baseQty: baseQty,
      effectiveQty: effectiveQty,
      chanceBonus: chanceBonus,
      qtyBonus: qtyBonus,
      modified: (chanceBonus !== 0 || qtyBonus !== 0)
    };
  }

  function getWeatherExpBonusChanceBonus() {
    var bonus = 0;
    var opened = (S.state && S.state.booksOpened) || [];
    var i, j, book, eff;
    for (i = 0; i < opened.length; i += 1) {
      book = getBook(opened[i]);
      if (!book || !Array.isArray(book.effects)) {
        continue;
      }
      for (j = 0; j < book.effects.length; j += 1) {
        eff = book.effects[j];
        if (eff && eff.type === 'weather_exp_bonus_chance') {
          bonus += S.toInt(eff.chanceBonus, 0);
        }
      }
    }
    return bonus;
  }

  function getDailyBonusPassepartoutBonus() {
    var bonus = 0;
    var opened = (S.state && S.state.booksOpened) || [];
    var i, j, book, eff;
    for (i = 0; i < opened.length; i += 1) {
      book = getBook(opened[i]);
      if (!book || !Array.isArray(book.effects)) {
        continue;
      }
      for (j = 0; j < book.effects.length; j += 1) {
        eff = book.effects[j];
        if (eff && eff.type === 'daily_bonus_passepartout') {
          bonus += Math.max(0, S.toInt(eff.value, 0));
        }
      }
    }
    return bonus;
  }

  function getDailyBonusItems() {
    var byId = {};
    var order = [];
    var opened = (S.state && S.state.booksOpened) || [];
    var i, j, book, eff, qty;
    for (i = 0; i < opened.length; i += 1) {
      book = getBook(opened[i]);
      if (!book || !Array.isArray(book.effects)) {
        continue;
      }
      for (j = 0; j < book.effects.length; j += 1) {
        eff = book.effects[j];
        if (eff && eff.type === 'daily_bonus_item' && eff.itemId && S.ITEMS && S.ITEMS[eff.itemId]) {
          qty = Math.max(1, S.toInt(eff.qty, 1));
          if (!Object.prototype.hasOwnProperty.call(byId, eff.itemId)) {
            byId[eff.itemId] = 0;
            order.push(eff.itemId);
          }
          byId[eff.itemId] += qty;
        }
      }
    }
    var out = [];
    for (i = 0; i < order.length; i += 1) {
      out.push({ itemId: order[i], qty: byId[order[i]] });
    }
    return out;
  }

  S.BOOK_DUPLICATE_CREDITS = BOOK_DUPLICATE_CREDITS;
  S.BOOKS = BOOKS;
  S.getBook = getBook;
  S.getAllBooks = getAllBooks;
  S.hasBook = hasBook;
  S.isBookOpened = isBookOpened;
  S.unlockBook = unlockBook;
  S.markBookOpened = markBookOpened;
  S.getEffectiveDropEntry = getEffectiveDropEntry;
  S.getWeatherExpBonusChanceBonus = getWeatherExpBonusChanceBonus;
  S.getDailyBonusPassepartoutBonus = getDailyBonusPassepartoutBonus;
  S.getDailyBonusItems = getDailyBonusItems;
})();
