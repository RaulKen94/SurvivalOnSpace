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

  var TAVERNS = {
    earth: {
      planetId: 'earth',
      name: 'Locanda Intergalattica',
      photoPath: 'assets/locations/locanda_earth.jpg',
      drinkCostCredits: 150,
      repairStepDd: 5,
      suitStepCost: { credits: 20, organics: 5 },
      helmetStepCost: { credits: 25, organics: 5 },
      secrets: [
        {
          idx: 1,
          costCredits: 100,
          flag: 'earth_tavern_secret_1',
          factId: 'earth_locandiere_secret_1',
          label: 'Segreto 1',
          text: 'L\'ultima volta che ho visto Robert, il meccanico, è passato di corsa vicino al Magazzino stringendo dei vecchi appunti sugli snack. Borbottava che qualcosa di grosso stava mutando nella Zona Quarantena (Difficoltà 3), e dal giorno dopo la porta della sua officina è rimasta spalancata. Qualche tempo dopo dei ricognitori hanno captato un segnale di emergenza oltre la Zona Quarantena (Difficoltà 3): qualcuno si era barricato nei pressi di un\'enorme tana aliena… e la frequenza era proprio quella della radio di Robert.'
        },
        {
          idx: 2,
          costCredits: 500,
          flag: 'earth_tavern_secret_2',
          requiresFlag: 'earth_tavern_secret_1',
          factId: 'earth_locandiere_secret_2',
          label: 'Segreto 2',
          text: 'Dopo quel segnale è partita una squadra di soccorritori per persone scomparse, decisa a controllare la barricata di Robert dentro quell\'enorme tana aliena. Ma la missione di recupero è fallita: hanno trovato la barricata sfondata e nessun superstite. Dai segni lasciati sul posto hanno capito che Robert è stato portato via da un gigantesco mostro alieno… e da quel momento nessuno ha più saputo nulla di lui.'
        },
        {
          idx: 3,
          costCredits: 2000,
          flag: 'earth_tavern_secret_3',
          requiresFlag: 'earth_tavern_secret_2',
          unlocksFlag: 'earth_diff4_unlocked',
          factId: 'earth_locandiere_secret_3',
          label: 'Segreto 3',
          text: 'Queste sono le coordinate cifrate che i soccorritori non hanno più osato ritentare: portano dritte al Nido del Leviatano (Difficoltà 4). È la tana del mostro che ha rapito Robert. Se è ancora vivo, lo troverai laggiù… preparati al peggio prima di scendere.'
        }
      ]
    }
  };

  // Ordine canonico: Locandiere sempre 1°
  var TAVERN_NPCS = {
    earth: [
      {
        id: 'locandiere',
        planetId: 'earth',
        name: 'Locandiere',
        role: 'Proprietario della Locanda Intergalattica',
        schedule: 'always',
        scheduleLabel: 'Sempre presente (06:00–00:00)',
        portrait: 'assets/npcs/locandiere.jpg',
        greeting: 'Benvenuto alla Locanda Intergalattica, viaggiatore. Qui tra un drink e l\'altro girano voci da tutto il settore. Siediti pure… e se hai qualche Credito da parte, conosco dei segreti che potrebbero cambiarti la spedizione.',
        chatReply: 'La sala apre alle sei del mattino e chiude a mezzanotte in punto. Passa a ore diverse se vuoi conoscere tutti: certa gente si evita anche senza saperlo.',
        facts: [
          { id: 'earth_locandiere_met', text: 'Gestisce la Locanda Intergalattica della Terra e vende informazioni preziose in cambio di Crediti.' },
          { id: 'earth_locandiere_secret_1', text: 'Ha visto Robert vicino al Magazzino prima che sparisse oltre la Zona Quarantena (Difficoltà 3), da cui è poi giunto il suo segnale radio.' },
          { id: 'earth_locandiere_secret_2', text: 'Rivela che i soccorritori hanno trovato la barricata di Robert sfondata: è stato portato via da un gigantesco mostro alieno.' },
          { id: 'earth_locandiere_secret_3', text: 'Ti ha affidato le coordinate per il Nido del Leviatano (Difficoltà 4), sbloccando la missione.' }
        ]
      },
      {
        id: 'arnaldo',
        planetId: 'earth',
        name: 'Arnaldo',
        role: 'Avventore della Locanda',
        schedule: 'day',
        scheduleLabel: '06:00–00:00',
        portrait: 'assets/npcs/arnaldo.jpg',
        greeting: 'Uè, finalmente una faccia nuova! Senti a me, dimmi la verità senza girarci intorno: l\'hai mai assaggiata la vera pizza napoletana? Quella col cornicione alto, il pomodoro buono e il basilico fresco… altro che le compresse spaziali!',
        choices: [
          {
            id: 'pizza_yes',
            label: '🍕 "Sì, è insuperabile!"',
            factId: 'earth_arnaldo_detail',
            reply: 'Aaah, allora parliamo la stessa lingua! Qui sullo spazio vendono solo schifezze nei distributori GFD, ma quando torno col pensiero a Napoli mi torna il sorriso. Se trovi un forno decente in questa galassia, avvisami subito!'
          },
          {
            id: 'pizza_no',
            label: '📦 "Mai provata, solo snack e compresse..."',
            factId: 'earth_arnaldo_detail',
            reply: 'Mamma mia, che peccato! Non sai cosa ti sei perso, amico mio. Quando tutta questa storia degli alieni finisce, ti ci porto io a mangiarne una come si deve: ti cambia la vita!'
          }
        ],
        facts: [
          { id: 'earth_arnaldo_met', text: 'È partenopeo e ti chiede subito se hai mai assaggiato la vera pizza napoletana.' },
          { id: 'earth_arnaldo_detail', text: 'Disprezza i prodotti dei distributori GFD e sogna di trovare un forno decente nello spazio.' }
        ]
      },
      {
        id: 'corrado',
        planetId: 'earth',
        name: 'Corrado',
        role: 'Avventore della Locanda',
        schedule: 'day',
        scheduleLabel: '06:00–00:00',
        portrait: 'assets/npcs/corrado.jpg',
        greeting: 'Ehi, tu che stai in piedi… mi fai un favore? Guarda un secondo sullo schermo in alto e dimmi cosa stanno dando in TV, che da quest\'angolo mi abbaglia la luce. E sia chiaro: non sopporto i ficcanaso, quindi dimmi solo il canale e basta.',
        choices: [
          {
            id: 'tv_polite',
            label: '📺 "Certo, trasmettono il notiziario del settore."',
            factId: 'earth_corrado_detail',
            reply: 'Mh… sempre le solite chiacchiere sul meteo e sugli alieni. Grazie comunque, sei una persona educata. Sai, dopo un brutto incidente sul lavoro mi sono ritrovato su questa sedia a rotelle… a casa non ho nessuno con cui scambiare due parole, così passo qui in locanda per vedere un po\' di facce nuove.'
          },
          {
            id: 'tv_nosy',
            label: '🤨 "Perché non ti sposti tu a guardare?"',
            factId: 'earth_corrado_detail',
            reply: 'Te l\'avevo detto che non reggo i ficcanaso! Se proprio devi saperlo, un incidente sul lavoro mi ha inchiodato su questa sedia a rotelle. Fatti gli affari tuoi la prossima volta… o porta un po\' più di rispetto.'
          }
        ],
        facts: [
          { id: 'earth_corrado_met', text: 'Non sopporta i ficcanaso e ti ha chiesto cosa trasmettono in TV.' },
          { id: 'earth_corrado_detail', text: 'Dopo un incidente sul lavoro è su una sedia a rotelle; frequenta la locanda perché a casa non ha nessuno con cui parlare.' }
        ]
      },
      {
        id: 'alfredo',
        planetId: 'earth',
        name: 'Alfredo',
        role: 'Avventore del mattino',
        schedule: 'morning',
        scheduleLabel: 'Solo mattina (06:00–11:59)',
        portrait: 'assets/npcs/alfredo.jpg',
        greeting: 'Scusa se ti fermo… per caso in giro per la locanda hai mai visto una donna elegante, sempre con una borsa firmata e i tacchi a spillo? Si chiama Bernice. È mia moglie… vengo qui ogni mattina sperando di incrociarla, ma non la trovo mai.',
        confessChoiceLabel: '💬 "Perché non la cerchi a casa?"',
        confessReply: 'È colpa mia… ho fatto l\'errore più grande della mia vita. Tempo fa ho perso la testa per una donna misteriosa e sono scappato via con lei, abbandonando Bernice. Poi quella donna è partita per la Luna e mi ha lasciato qui da solo. Adesso non faccio che pensare a Bernice… la amo ancora, ma non so se avrei il coraggio di confessarle il tradimento, sempre che riesca a rivederla.',
        postTruthReply: 'Bernice è venuta qui e mi ha detto tutto… sapeva della donna partita per la Luna. È stata dura, durissima, ma in fondo hai avuto il coraggio che a me era mancato. Non mi ha ancora perdonato, però non se n\'è andata per sempre. Mi ha dato una possibilità per dimostrarle chi sono davvero… grazie per non avermi lasciato affogare nelle mie bugie.',
        postLieReply: 'È venuta davvero… mi ha abbracciato piangendo, felice di avermi ritrovato. Non ho avuto la forza di spezzarle il cuore dicendole la verità. Ti devo tantissimo per avermi ridato mia moglie… anche se questo segreto mi pesa come un macigno ogni mattina. Spero solo che un giorno, lassù sulla Luna, nessuno si ricordi più del mio nome…',
        facts: [
          { id: 'earth_alfredo_met', text: 'Frequenta la locanda solo al mattino cercando sua moglie Bernice.' },
          { id: 'earth_alfredo_confessed', text: 'Ha tradito Bernice con una donna misteriosa poi trasferitasi sulla Luna e ora rimpiange la sua scelta.' },
          {
            id: 'earth_alfredo_epilogue',
            getText: function () {
              if (hasStoryFlag('earth_bernice_choice_truth')) {
                return 'Hai detto la verità a Bernice: ora Alfredo sta cercando di riconquistare la sua fiducia giorno dopo giorno.';
              }
              return 'Hai taciuto il tradimento a Bernice: Alfredo si è riabbracciato con lei, ma porta dentro il peso del segreto legato alla Luna.';
            }
          }
        ]
      },
      {
        id: 'kjm_18976',
        planetId: 'earth',
        name: 'KJM-18976',
        role: 'Androide di prima generazione',
        schedule: 'afternoon',
        scheduleLabel: 'Pomeriggio/sera (12:00–00:00)',
        portrait: 'assets/npcs/kjm_18976.jpg',
        greeting: '...bzz... ... ...c-ciao... ...scusa... ...l\'attesa... *clack* ...batterie... al 19%... ...i pinguini... del sottosuolo... no, aspetta... *bzz* ...volevo dire... il caffè... è... quantistico...?',
        choices: [
          {
            id: 'kjm_kind',
            label: '🤖 "Nessun problema, prenditi il tuo tempo."',
            factId: 'earth_kjm_detail',
            reply: '...oh... g-grazie... *whirrr* ...sono KJM-18976... primo lotto di androidi... mai prodotto... la mia tecnologia è... molto vecchia... ci metto ore a ricaricarmi... e mi vergogno un po\' quando... *bzz* ...le parole mi escono... storte...'
          },
          {
            id: 'kjm_confused',
            label: '❓ "Non ho capito nulla di quello che hai detto..."',
            factId: 'earth_kjm_detail',
            reply: '...s-scusa... *bzz* ...capita sempre... il mio modulo vocale si inceppa... quando parlo con qualcuno... torno nel mio angolo... a ricaricare...'
          }
        ],
        facts: [
          { id: 'earth_kjm_met', text: 'È un androide molto strano che farnetica frasi spezzate e compare solo dal pomeriggio.' },
          { id: 'earth_kjm_detail', text: 'Fa parte del primo lotto di androidi mai creato: è timido e impiega tutta la mattina a ricaricare le batterie.' }
        ]
      },
      {
        id: 'bernice',
        planetId: 'earth',
        name: 'Bernice',
        role: 'Avventore del pomeriggio',
        schedule: 'afternoon',
        scheduleLabel: 'Pomeriggio/sera (12:00–00:00)',
        portrait: 'assets/npcs/bernice.jpg',
        greeting: 'Buon pomeriggio. Scusa il disturbo… passo qui ogni giorno dopo mezzogiorno per cercare mio marito, Alfredo. È sparito da un po\' e tutti fanno finta di non sapere nulla. Non mi manca certo il coraggio — e con questi tacchi a spillo so cavarmela benissimo — ma lo amo ancora troppo per arrendermi.',
        defaultChoiceLabel: '💬 "Terrò gli occhi aperti per lui."',
        defaultReply: 'Grazie, sei molto gentile. Se lo incroci da qualche parte, digli che la sua Bernice lo sta ancora aspettando.',
        truthChoiceLabel: '💔 "L\'ho visto stamattina qui… ma ti ha tradita."',
        truthReply: '…Capisco. Fa male, più di quanto immaginassi. Ma ti ringrazio per non avermi mentito come ha fatto lui. Domattina verrò qui prima di mezzogiorno e lo guarderò dritto negli occhi: vedremo se avrà almeno il coraggio di parlare.',
        lieChoiceLabel: '🤐 "L\'ho visto stamattina qui: ti sta cercando disperatamente."',
        lieReply: 'Davvero?! Oh, grazie al cielo sta bene! Ci siamo sfiorati per poche ore tutto questo tempo! Domani farò una levataccia e verrò qui al mattino… non so come ringraziarti!',
        postTruthReply: 'Ho mantenuto la parola: stamattina sono venuta presto e ho guardato Alfredo dritto negli occhi. Non ha nemmeno provato a negare. Non gli ho promesso che torneremo insieme domani… ma se vuole davvero rimediare, dovrà dimostrarmelo giorno dopo giorno. Grazie per essere stato sincero con me: in questa galassia conta più di qualsiasi borsa firmata.',
        postLieReply: 'Non so davvero come ringraziarti! Stamattina ho fatto una levataccia e l\'ho trovato proprio qui: ci siamo abbracciati come se non fosse passato un solo giorno! Passo comunque di qui nel pomeriggio per abitudine… sai, ogni tanto lo vedo un po\' teso e silenzioso, soprattutto quando al telegiornale nominano la Luna, ma sarà solo stanchezza. Grazie di cuore!',
        facts: [
          { id: 'earth_bernice_met', text: 'Ama le borse firmate e i tacchi a spillo; ha molto coraggio e viene dal pomeriggio cercando suo marito Alfredo.' },
          {
            id: 'earth_bernice_choice',
            getText: function () {
              if (hasStoryFlag('earth_bernice_choice_truth')) {
                return 'Dopo la confessione di Alfredo, hai scelto di dirle la verità sul tradimento.';
              }
              return 'Dopo la confessione di Alfredo, hai scelto di tacerle il tradimento e dirle solo che la sta cercando.';
            }
          },
          {
            id: 'earth_bernice_epilogue',
            getText: function () {
              if (hasStoryFlag('earth_bernice_choice_truth')) {
                return 'Ha affrontato Alfredo al mattino: non lo ha ancora perdonato, ma apprezza la tua sincerità.';
              }
              return 'Ha riabbracciato Alfredo al mattino, ma nota che diventa teso ogni volta che sente parlare della Luna.';
            }
          }
        ]
      },
      {
        id: 'aaty_00098',
        planetId: 'earth',
        name: 'AATY-00098',
        role: 'Umano modificato (metà androide)',
        schedule: 'day',
        scheduleLabel: '06:00–00:00',
        portrait: 'assets/npcs/aaty_00098.jpg',
        greeting: 'Ehilà, bipede completamente organico! AATY-00098 al tuo servizio: metà umano, metà androide, cento per cento simpatia! Ti serve una barzelletta per smorzare la tensione prima di farti sciogliere dalla pioggia acida? No? Troppo tardi!',
        choices: [
          {
            id: 'aaty_joke',
            label: '😄 "Spara pure la battuta!"',
            factId: 'earth_aaty_detail',
            reply: 'Sai qual è la differenza tra me e il tuo Fucile Spaziale? Che quando io vado in cortocircuito almeno faccio ridere! Ahahah! …Sempre che i miei circuiti non stiano davvero cedendo. Ma scherzo, eh! …Forse.'
          },
          {
            id: 'aaty_serious',
            label: '🤔 "Scherzi sempre così?"',
            factId: 'earth_aaty_detail',
            reply: 'Certo! Con metà corpo ricostruito artificialmente, se non ridi ti arrugginisci dentro. Anche se, tra noi… a volte nemmeno io capisco dove finisce lo scherzo e dove inizia la programmazione. Dai, offri un drink al Locandiere prima che mi metta a fare il filosofo!'
          }
        ],
        facts: [
          { id: 'earth_aaty_met', text: 'È un umano modificato artificialmente, metà androide e metà umano.' },
          { id: 'earth_aaty_detail', text: 'È un tipo simpatico che scherza sempre… forse anche per nascondere qualcosa.' }
        ]
      },
      {
        id: 'jimmy_jr',
        planetId: 'earth',
        name: 'Jimmy Jr.',
        role: 'Il tuo più grande fan',
        schedule: 'day',
        scheduleLabel: '06:00–00:00',
        portrait: 'assets/npcs/jimmy_jr.jpg',
        greeting: 'NO, NON CI CREDO! SEI DAVVERO TU, {{playerName}}?! Ragazzi, è entrata una leggenda! Locandiere, segna un drink sul mio conto per il mio eroe — il prossimo qui sulla Terra è offerto da me! Io passo le giornate qui a spassarmela e a far girare i miei Crediti, ma ricordati: ovunque ti serva una mano, Jimmy Jr. ci sarà sempre!',
        greetingRepeat: 'Ehi {{playerName}}! È sempre uno spettacolo vederti passare di qui. Se hai bisogno di una mano in giro per la galassia, fai un fischio a Jimmy Jr.!',
        choices: [
          {
            id: 'jimmy_thanks',
            label: '🙌 "Grazie Jimmy, mi fa piacere!"',
            factId: 'earth_jimmy_detail',
            reply: 'Ma figurati, è un onore! Io passo praticamente le giornate qui alla locanda a spassarmela e a far girare i miei Crediti, ma ricordati una cosa: ovunque ti serva una mano, Jimmy Jr. ci sarà sempre!'
          },
          {
            id: 'jimmy_credits',
            label: '💰 "Attento a non finire tutti i Crediti!"',
            factId: 'earth_jimmy_detail',
            reply: 'Ahaha, i Crediti vanno e vengono, ma festeggiare con il mio eroe non ha prezzo! Quando torni dalla prossima spedizione raccontami tutto nei dettagli!'
          }
        ],
        facts: [
          { id: 'earth_jimmy_met', text: 'È il tuo più grande fan: passa il tempo alla locanda a spassarsela e ti ha offerto il primo drink sulla Terra.' },
          { id: 'earth_jimmy_detail', text: 'Non bada a spese con i suoi Crediti e promette di darti una mano ovunque ne avrai bisogno.' }
        ]
      }
    ]
  };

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
    if (!npc || period === 'closed') {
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
    if (npc.facts && npc.facts.length > 0 && npc.facts[0].id) {
      unlockTavernFact(npc.facts[0].id);
    }
    var changed = firstTime;
    if (pid === 'earth' && npcId === 'jimmy_jr' && !S.state.storyFlags.earth_jimmy_drink_unlocked) {
      S.state.storyFlags.earth_jimmy_drink_unlocked = true;
      changed = true;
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
      met = isNpcMet(pid, npc.id);
      if (met) {
        metCount += 1;
      }
      factsOut = [];
      for (j = 0; j < (npc.facts || []).length; j += 1) {
        f = npc.facts[j];
        totalFacts += 1;
        isUnlocked = hasTavernFact(f.id);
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
    if ((planetId || 'earth') !== 'earth') {
      return false;
    }
    return hasStoryFlag('earth_jimmy_drink_unlocked') && !hasStoryFlag('earth_jimmy_drink_used');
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
    if (isFree) {
      ensureTavernState();
      S.state.storyFlags.earth_jimmy_drink_used = true;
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
        ? 'Drink offerto da Jimmy! Vita ripristinata al 100%, ottenuti Riposato ed Effervescenza.'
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
    S.state.player.credits -= cost;
    if (S.state.stats) {
      S.state.stats.creditsSpent = Math.max(0, S.toInt(S.state.stats.creditsSpent, 0)) + cost;
    }
    S.state.storyFlags[secret.flag] = true;
    if (secret.unlocksFlag) {
      S.state.storyFlags[secret.unlocksFlag] = true;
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
