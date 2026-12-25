// js/books.js — Catalogo libri, collezione, apertura permanente ed effetti passivi in missione
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var BOOK_DUPLICATE_CREDITS = 2000;

  var BOOKS = {
    segreti_degli_snack_1: {
      id: 'segreti_degli_snack_1',
      title: 'I segreti degli Snack',
      chapter: 'I',
      effectText: 'Aumenta la probabilità di trovare lo "Snack 70g" del 10% e la quantità che trovi in giro di 1.',
      effects: [
        { type: 'mission_drop_mod', itemId: 'snack_70g', chanceBonus: 10, qtyBonus: 1 }
      ],
      foundPlanetId: 'earth',
      foundPlanetLabel: 'Terra',
      missionDifficulty: 1,
      valueCredits: 1000,
      authorSignature: 'Un vecchio zoticone umano di nome Robert.',
      authorNotes: 'Forse è ancora vivo, da qualche parte nella galassia.',
      pages: [
        'Pagina 1 — [Testo placeholder da compilare in futuro]',
        'Pagina 2 — [Testo placeholder da compilare in futuro]',
        'Pagina 3 — [Testo placeholder da compilare in futuro]'
      ]
    },
    segreti_degli_snack_2: {
      id: 'segreti_degli_snack_2',
      title: 'I segreti degli Snack',
      chapter: 'II',
      effectText: 'Aumenta la probabilità di trovare lo "Snack 300g" del 15% e la quantità che trovi in giro di 1. Sblocca inoltre la location "Casa di Robert" sulla Terra.',
      effects: [
        { type: 'mission_drop_mod', itemId: 'snack_300g', chanceBonus: 15, qtyBonus: 1 },
        { type: 'unlock_location', planetId: 'earth', locationId: 'casa_di_robert' }
      ],
      foundPlanetId: 'earth',
      foundPlanetLabel: 'Terra',
      missionDifficulty: 2,
      valueCredits: 2000,
      authorSignature: 'Un vecchio zoticone umano di nome Robert.',
      authorNotes: 'Forse è stato visto l\'ultima volta vicino al magazzino del pianeta Terra.',
      pages: [
        'Pagina 1 — [Testo placeholder da compilare in futuro]',
        'Pagina 2 — [Testo placeholder da compilare in futuro]',
        'Pagina 3 — [Testo placeholder da compilare in futuro]',
        'Pagina 4 — [Testo placeholder da compilare in futuro]',
        'Pagina 5 — [Testo placeholder da compilare in futuro]'
      ]
    },
    segreti_degli_snack_3: {
      id: 'segreti_degli_snack_3',
      title: 'I segreti degli Snack',
      chapter: 'III',
      effectText: 'Aumenta di 2 la quantità trovata di "Snack 70g" e "Snack 300g". Al primo accesso giornaliero ottieni inoltre 2 Punti Passepartout 🫆.',
      effects: [
        { type: 'mission_drop_mod', itemId: 'snack_70g', chanceBonus: 0, qtyBonus: 2 },
        { type: 'mission_drop_mod', itemId: 'snack_300g', chanceBonus: 0, qtyBonus: 2 },
        { type: 'daily_bonus_passepartout', value: 2 }
      ],
      foundPlanetId: 'earth',
      foundPlanetLabel: 'Terra',
      missionDifficulty: 4,
      valueCredits: 3000,
      authorSignature: 'Un tizio con una divisa grigia.',
      authorNotes: 'Ci sono delle briciole tra una pagina e l\'altra. Era biondo e occhi azzurri.',
      pages: [
        'Pagina 1 — [Testo placeholder da compilare in futuro]',
        'Pagina 2 — [Testo placeholder da compilare in futuro]',
        'Pagina 3 — [Testo placeholder da compilare in futuro]',
        'Pagina 4 — [Testo placeholder da compilare in futuro]',
        'Pagina 5 — [Testo placeholder da compilare in futuro]',
        'Pagina 6 — [Testo placeholder da compilare in futuro]',
        'Pagina 7 — [Testo placeholder da compilare in futuro]',
        'Pagina 8 — [Testo placeholder da compilare in futuro]',
        'Pagina 9 — [Testo placeholder da compilare in futuro]',
        'Pagina 10 — [Testo placeholder da compilare in futuro]'
      ]
    },
    meteo_1: {
      id: 'meteo_1',
      title: 'Meteo',
      chapter: 'I',
      effectText: 'Aumenta del 5% la probabilità di ottenere un bonus esperienza al completamento di una missione con meteo alterato.',
      effects: [
        { type: 'weather_exp_bonus_chance', chanceBonus: 5 }
      ],
      foundPlanetId: 'earth',
      foundPlanetLabel: 'Terra',
      missionDifficulty: 3,
      valueCredits: 2500,
      authorSignature: 'Gli scienziati del polo Sud.',
      authorNotes: 'Ci sono almeno un centinaio di firme qui. Quello trattato sembra essere un tema piuttosto sentito.',
      pages: [
        'Pagina 1 — [Testo placeholder da compilare in futuro]',
        'Pagina 2 — [Testo placeholder da compilare in futuro]',
        'Pagina 3 — [Testo placeholder da compilare in futuro]',
        'Pagina 4 — [Testo placeholder da compilare in futuro]'
      ]
    }
  };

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
})();
