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
        'Gli snack sono alimenti consumabili ad uso singolo che ripristinano le nostre energie sotto forma di vera linfa vitale.\n\nSono stati inventati dal popolo degli umani nel ventesimo secolo e comunemente venduti attraverso quelli che un tempo venivano chiamati "distributori".\n\nI distributori col tempo assunsero il nome di "galactic food dispenser", proprio come oggi li conosciamo.\nEssi sono noti con la sigla "GFD"* in tutte le città delle galassie conosciute e regolamentati, gestiti e finanziati dalla società GROM&GNOM (sì, esatto, proprio come il suono di una bocca che mastica il loro cibo).\n\nVengono tuttora utilizzati in tutte le galassie per promulgare schifezze a clienti affamati che non vedono l\'aria del "vero cibo" da millenni.\nInfatti la cosa che più si avvicina allo stereotipo di cibo spaziale, negli ultimi anni, sono delle compresse dalla forma circolare e oblunga.\n\n*GFD: nel gioco troverai spesso la sigla GFD per indicare un distributore automatico.',
        'I prezzi mostrati all\'interno delle GFD sono adesso abbastanza contenuti rispetto a quelli che erano mostrati parecchi anni fa, durante la guerra.\n\nInfatti la società GROM&GNOM si approfittò della situazione e del clima bellicoso che si respirava per arricchire le proprie tasche.\nCiò causò non poche proteste da parte della classe operaia dei popoli extraterrestri vicino al pianeta Nettuno e al pianeta Giove nell\'anno 5650.\n\nGli snack sono confezionati appositamente in contenitori da diverse grammature.\nLe prime grammature ad apparire sul mercato furono proprio la 70g e la 300g che furono subito ben volute dal popolo che fino ad allora mangiava solo cibo avariato o sotto forma di compresse.\n\nIl cibo proveniente dalle GFD è diventato insostituibile in tutto l\'universo conosciuto.\nCibi e bevande la fanno da padrone in ogni angolo della galassia e in ogni dove.\nMolto probabilmente in questo momento si stanno consumando milioni di milioni di milioni di milioni di miliardi... di milioni di miliardi... di miliardi di miliardi di milioni di prodotti provenienti dalle GFD.',
        '(L\'ultima pagina è parecchio sporca di briciole di pane)\n\nGli snack sono perfetti assieme a un tè ghiacciato e rinfrescante o ad una bibita gassata!\n\nRimarranno negli anni a venire un alimento facilmente commestibile e reperibile.'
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
        'Gli umani erano soliti racchiudere la propria conoscenza riguardo alla cucina in dei libri di ricette.\n\nPertanto riportiamo qui di seguito un esempio di ricetta per uno snack semplice ma allo stesso tempo molto gustoso:\n\n\n-- INGREDIENTI --\n\n- 250g Farina 00\n- 100ml Acqua\n- 1 cucchiaio Passata di pomodoro\n- Mezza bustina Lievito istantaneo per preparazioni salate\n- Mezzo cucchiaino Sale\n- Rosmarino\n\n\n-- CATEGORIA --\n\n- Difficoltà: molto facile\n- Tempo di preparazione: 15 minuti\n- Porzioni: 2-3 persone\n- Costo: molto economico\n- Tempo di cottura: 15 minuti\n- Metodo di cottura: forno\n- Cucina: Italiana',
        '-- PREPARAZIONE --\n\nVersa la farina con il lievito istantaneo in una ciotola, aggiungi l\'acqua un po\' alla volta e mescola con un cucchiaio.\n\nUnisci il sale e il rosmarino fresco tagliato a pezzetti.\n\nImpasta per bene e spostati sulla spianatoia infarinata per finire di amalgamare gli ingredienti.\n\nOlia un foglio di carta forno, sistema l\'impasto, oliati le dita e incomincia a stendere per un\'altezza di 2-3 mm circa.\n\nLascia riposare per 30 minuti ma se vai di fretta puoi procedere subito alla cottura.\n\nRiscalda il forno a 250 °C e traccia delle linee orizzontali e verticali come una griglia.\n\nInforna e cuoci per 10-15 minuti, in modo da dorare il tutto.\n\nBon appétit!\n\nRicetta per: Croccantelle gusto pizza al rosmarino',
        '(Altre ricette sono contenute nel libro)\n\nLe ricette sin dall\'antichità venivano tramandate di generazione in generazione; principalmente oralmente. Oggi invece è possibile reperire tutte le informazioni di cui abbiamo bisogno in un database online.\n\n(Molte briciole si fondono con il resto della pagina)',
        '(Molte briciole pervadono l\'intera pagina)',
        '(L\'ultima pagina è completamente bagnata. Sembra essere una bevanda gassata. Si riesce a leggere solo una parola... forse è una sigla o uno slogan)\n\n"7Clap"'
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
        '(Sulla prima pagina c\'è l\'impronta unta di un pollice e qualche briciola incastrata nella rilegatura)\n\nSe stai leggendo questo terzo volume, significa due cose: la prima è che sei sopravvissuto abbastanza a lungo da non morire di fame nello spazio profondo; la seconda è che qualcuno con una divisa grigia si è dimenticato questo fascicolo da qualche parte.\n\nIo, per sicurezza, non scriverò il mio nome. La GROM&GNOM ha orecchie ovunque — e soprattutto ha distributori ovunque.',
        'Nel primo capitolo ti hanno raccontato la storia ufficiale delle GFD. Nel secondo ti hanno persino lasciato una ricetta degna di un vero umano.\n\nQuello che nessuno dice mai nei manuali approvati dal Consiglio Galattico è come la GROM&GNOM riesca a rifornire milioni di distributori anche nei settori contaminati dove nessun corriere sano di mente metterebbe piede.\n\nLa risposta è semplice: non li rifornisce. Gli snack che trovi in giro sono lì da decenni, conservati in micro-capsule atmosferiche che li mantengono "croccanti" finché qualcuno non li strappa a un alieno affamato.',
        '(Un paio di briciole salate scivolano fuori appena volti pagina)\n\nLa vera forza degli Snack 70g e 300g non sta negli ingredienti — su quelli è meglio non indagare troppo — ma nel loro imballaggio tattico.\n\nGli ingegneri della GROM&GNOM avevano progettato la pellicola esterna per resistere alle radiazioni cosmiche, alle piogge acide e persino agli urti di rientro atmosferico. Risultato? Uno snack può sopravvivere a un\'esplosione orbitale... ma si apre ancora malissimo se hai i guanti della tuta scivolosi.',
        'Chi lavora nei reparti logistici impara presto un trucco del mestiere: dove c\'è uno snack, ce ne sono quasi sempre altri due nascosti nello stesso compartimento di scorta.\n\nGli esploratori distratti prendono il primo pacchetto che vedono e scappano via. Chi conosce i doppi fondi delle casse di spedizione — e ha letto fin qui — sa esattamente dove infilare la mano per portarsi a casa il doppio delle provviste.',
        'Un\'avvertenza doverosa sulle bevande gassate abbinate agli snack, in particolare la famigerata "7Clap".\n\nLa formula originale fu creata da un chimico ribelle che voleva battere il monopolio della GROM&GNOM. Le bollicine sono così intense da riattivare all\'istante sia i riflessi che i micro-generatori di scudo... ma se provi a berne due di fila rischi seriamente di fluttuare via dal pianeta per troppa effervescenza.\n\n(In fondo alla pagina è scarabocchiato un piccolo schema di una bottiglia verde)',
        '(Un alone circolare di bibita sbiadisce il margine destro del foglio)\n\nA proposito della Terra: tempo fa, nell\'officina orbitale di un meccanico di nome Tom, quel diavolo di motore non voleva proprio saperne di ripartire. A dare una mano arrivò un vecchio zoticone di nome Robert, uno dei pochi a sapere ancora distinguere una chiave inglese da un caricatore di munizioni.\n\nPassava metà del tempo a sistemare motori e l\'altra metà a sgranocchiare croccantelle fatte in casa. Giurava che un giorno avrebbe messo su un\'officina tutta sua, lontana dalle tasse della GROM&GNOM.',
        'Non so che fine abbia fatto Robert dopo che le tempeste hanno iniziato a peggiorare in quel settore. L\'ultima volta che sono passato vicino al Magazzino, qualcuno mormorava che avesse lasciato la porta dell\'officina aperta di fretta.\n\nSe mai dovessi incrociarlo — o tirarlo fuori dai guai — digli che gli devo ancora un pacchetto di Snack 300g.',
        '(Tra le righe è incollato un minuscolo frammento di circuito blu)\n\nQuasi dimenticavo il motivo per cui portavo sempre questo taccuino nella tasca della divisa: i codici di accesso di servizio.\n\nNei terminali delle vecchie stazioni planetarie esistono ancora credenziali giornaliere di emergenza usate dai tecnici della GROM&GNOM per aprire Magazzini e Compounder senza fare la fila. Basta registrare il rapporto sul ponte della propria nave con la sequenza giusta e il sistema rilascia ogni mattina un paio di punti Passepartout extra, senza fare domande.',
        'La sequenza è scritta qui sotto, a patto che tu riesca a leggerla sotto tutte queste briciole:\n\n«Protocollo GFD-09 · Conferma manutenzione ordinaria · Canale di bordo prioritario».\n\nNon abusarne, o qualche funzionario annoiato su Giove finirà per accorgersene nel prossimo secolo.',
        '(L\'ultima pagina è quasi vuota, a parte una nota scritta di fretta in diagonale e un\'ultima briciola ostinata)\n\nMangia bene, tieni lo scudo carico e controlla sempre gli angoli bui prima di aprire una cassa di rifornimenti.\n\nCi rivedremo tra le stelle — forse davanti a una GFD funzionante.'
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
        'In questo primo volume sono riassunti tutti i concetti di base da conoscere per affrontare preparati una condizione meteorologica avversa.\nMa prima... un po\' di storia...\n\nVi sarete sicuramente accorti che a causa del surriscaldamento globale il pianeta Terra, nonché la grande maggioranza di tutti i corpi celesti nello spazio conosciuto, può presentare talvolta delle caratteristiche avverse.\n\nSin dall\'antichità, molto prima del 10 d.C.*, vennero attribuiti simbolismi e sillogismi allo studio dei fenomeni meteorologici grazie ai quali le popolazioni moderne riuscirono a dedurne gli aspetti salienti. Grazie a questo profondo interesse le previsioni meteo divennero un chiaro chiodo fisso nella mente dell\'uomo moderno.\n\n*10 d.C.: Il senato romano promulga il Senatus consultum Silanianum, il quale prevede che in caso di morte violenta o non chiara del dominus di uno o più schiavi nella propria abitazione, tutti gli schiavi devono essere interrogati e torturati fino alla morte per ottenere informazioni sull\'evento delittuoso.',
        'Un evento meteorologico è caratterizzato dai seguenti parametri:\n\n- Nome dell\'evento meteo;\n- Tasso di Erosione;\n- Probabilità di Erosione;\n- Tasso di Nebbiosità;\n- Tasso di Esperienza;\n- Probabilità di Esperienza;\n- Oggetti inibiti;\n- Tasso di difficoltà per la Ricerca;\n- Tempo medio di Ricerca;\n- Premio di Ricerca.',
        'Finanziando la Ricerca su un determinato evento meteorologico in un "Centro Meteorologico" è possibile scoprire alcuni aspetti peculiari e utili per affrontare un evento catastrofico durante le vostre avventure.\n\nConsigliamo vivamente di visitare il "Centro Meteorologico" più vicino in modo da conoscere sempre più nozioni.\n\n(...sotto ci sono le indicazioni per un famoso centro meteo. Si legge chiaramente l\'indirizzo...)',
        'Ogni volta che ci si imbatte in un evento meteorologico avvengono dei cambiamenti di stato (Status), sia sulla propria persona che su ciò che ci circonda, che possono alterare qualsiasi tipo di dimensione fisica e spazio-temporale.\n\nC\'è molto da sapere anche su questo tema.\nTratteremo in altra sede tale argomento in maniera più approfondita.'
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
