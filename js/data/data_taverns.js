// js/data/data_taverns.js — Catalogo Locande Intergalattiche e NPC per corpo celeste
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.TAVERNS = {
    earth: {
      planetId: 'earth',
      name: 'Locanda Intergalattica',
      photoPath: 'assets/locations/locanda_earth.jpg',
      drinkCostCredits: 150,
      repairStepDd: 5,
      suitStepCost: { credits: 20, organics: 5 },
      helmetStepCost: { credits: 25, organics: 5 },
      freeDrink: {
        unlockedFlag: 'earth_jimmy_drink_unlocked',
        usedFlag: 'earth_jimmy_drink_used',
        label: 'offerto da Jimmy',
        toastText: 'Drink offerto da Jimmy! Vita ripristinata al 100%, ottenuti Riposato ed Effervescenza.'
      },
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
          unlockToast: 'Nuova missione sbloccata: Nido del Leviatano (Difficoltà 4)!',
          factId: 'earth_locandiere_secret_3',
          grantBackpackItem: {
            id: 'ricetrasmittente',
            qty: 1,
            noSpaceReply: 'Fermo lì: oltre alle coordinate devo consegnarti un dispositivo indispensabile per scendere laggiù, ma il tuo Zaino è troppo pieno. Libera un po\' di spazio nello Zaino e torna da me: per ora non ti faccio pagare nulla.'
          },
          label: 'Segreto 3',
          text: 'Queste sono le coordinate cifrate che i soccorritori non hanno più osato ritentare: portano dritte al Nido del Leviatano (Difficoltà 4). È la tana del mostro che ha rapito Robert. Se è ancora vivo, lo troverai laggiù… preparati al peggio prima di scendere.'
        }
      ]
    }
  };

  // Ordine canonico: Locandiere sempre 1°
  S.TAVERN_NPCS = {
    earth: [
      {
        id: 'locandiere',
        planetId: 'earth',
        name: 'Locandiere',
        isSecretKeeper: true,
        role: 'Proprietario della Locanda Intergalattica',
        schedule: 'always',
        scheduleLabel: 'Sempre presente (06:00–00:00)',
        portrait: 'assets/npcs/locandiere.jpg',
        greeting: 'Benvenuto alla Locanda Intergalattica, viaggiatore. Qui tra un drink e l\'altro girano voci da tutto il settore. Siediti pure… e se hai qualche Credito da parte, conosco dei segreti che potrebbero cambiarti la spedizione.',
        greetings: [
          {
            requiresFlags: ['earth_boss_leviathan_defeated'],
            text: 'Ben tornato, eroe! Da quando hai salvato Robert dal Leviatano non si parla d\'altro qui dentro. Robert è già tornato al Centro Meccanico Spaziale e la Pompa di Rifornimento è di nuovo attiva!'
          }
        ],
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
        greetings: [
          {
            requiresFlags: ['earth_bernice_choice_truth'],
            mode: 'epilogue',
            unlockFacts: ['earth_alfredo_epilogue'],
            text: 'Bernice è venuta qui e mi ha detto tutto… sapeva della donna partita per la Luna. È stata dura, durissima, ma in fondo hai avuto il coraggio che a me era mancato. Non mi ha ancora perdonato, però non se n\'è andata per sempre. Mi ha dato una possibilità per dimostrarle chi sono davvero… grazie per non avermi lasciato affogare nelle mie bugie.'
          },
          {
            requiresFlags: ['earth_bernice_choice_lie'],
            mode: 'epilogue',
            unlockFacts: ['earth_alfredo_epilogue'],
            text: 'È venuta davvero… mi ha abbracciato piangendo, felice di avermi ritrovato. Non ho avuto la forza di spezzarle il cuore dicendole la verità. Ti devo tantissimo per avermi ridato mia moglie… anche se questo segreto mi pesa come un macigno ogni mattina. Spero solo che un giorno, lassù sulla Luna, nessuno si ricordi più del mio nome…'
          },
          {
            requiresFlags: ['earth_alfredo_confessed'],
            mode: 'alfredo_confess',
            text: 'È colpa mia… ho fatto l\'errore più grande della mia vita. Tempo fa ho perso la testa per una donna misteriosa e sono scappato via con lei, abbandonando Bernice. Poi quella donna è partita per la Luna e mi ha lasciato qui da solo. Adesso non faccio che pensare a Bernice… la amo ancora, ma non so se avrei il coraggio di confessarle il tradimento, sempre che riesca a rivederla.'
          }
        ],
        choices: [
          {
            id: 'alfredo_confess',
            label: '💬 "Perché non la cerchi a casa?"',
            forbidFlags: ['earth_bernice_choice_truth', 'earth_bernice_choice_lie', 'earth_alfredo_confessed'],
            setFlags: ['earth_alfredo_confessed'],
            unlockFacts: ['earth_alfredo_confessed'],
            nextMode: 'alfredo_confess',
            reply: 'È colpa mia… ho fatto l\'errore più grande della mia vita. Tempo fa ho perso la testa per una donna misteriosa e sono scappato via con lei, abbandonando Bernice. Poi quella donna è partita per la Luna e mi ha lasciato qui da solo. Adesso non faccio che pensare a Bernice… la amo ancora, ma non so se avrei il coraggio di confessarle il tradimento, sempre che riesca a rivederla.'
          }
        ],
        facts: [
          { id: 'earth_alfredo_met', text: 'Frequenta la locanda solo al mattino cercando sua moglie Bernice.' },
          { id: 'earth_alfredo_confessed', text: 'Ha tradito Bernice con una donna misteriosa poi trasferitasi sulla Luna e ora rimpiange la sua scelta.' },
          {
            id: 'earth_alfredo_epilogue',
            getText: function () {
              if (typeof S.hasStoryFlag === 'function' && S.hasStoryFlag('earth_bernice_choice_truth')) {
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
        greetings: [
          {
            requiresFlags: ['earth_bernice_choice_truth'],
            mode: 'epilogue',
            unlockFacts: ['earth_bernice_epilogue'],
            text: 'Ho mantenuto la parola: stamattina sono venuta presto e ho guardato Alfredo dritto negli occhi. Non ha nemmeno provato a negare. Non gli ho promesso che torneremo insieme domani… ma se vuole davvero rimediare, dovrà dimostrarmelo giorno dopo giorno. Grazie per essere stato sincero con me: in questa galassia conta più di qualsiasi borsa firmata.'
          },
          {
            requiresFlags: ['earth_bernice_choice_lie'],
            mode: 'epilogue',
            unlockFacts: ['earth_bernice_epilogue'],
            text: 'Non so davvero come ringraziarti! Stamattina ho fatto una levataccia e l\'ho trovato proprio qui: ci siamo abbracciati come se non fosse passato un solo giorno! Passo comunque di qui nel pomeriggio per abitudine… sai, ogni tanto lo vedo un po\' teso e silenzioso, soprattutto quando al telegiornale nominano la Luna, ma sarà solo stanchezza. Grazie di cuore!'
          }
        ],
        choices: [
          {
            id: 'bernice_truth',
            label: '💔 "L\'ho visto stamattina qui… ma ti ha tradita."',
            requiresFlags: ['earth_alfredo_confessed'],
            forbidFlags: ['earth_bernice_choice_truth', 'earth_bernice_choice_lie'],
            setFlags: ['earth_bernice_choice_truth'],
            unlockFacts: ['earth_bernice_choice'],
            nextMode: 'epilogue',
            reply: '…Capisco. Fa male, più di quanto immaginassi. Ma ti ringrazio per non avermi mentito come ha fatto lui. Domattina verrò qui prima di mezzogiorno e lo guarderò dritto negli occhi: vedremo se avrà almeno il coraggio di parlare.'
          },
          {
            id: 'bernice_lie',
            label: '🤐 "L\'ho visto stamattina qui: ti sta cercando disperatamente."',
            requiresFlags: ['earth_alfredo_confessed'],
            forbidFlags: ['earth_bernice_choice_truth', 'earth_bernice_choice_lie'],
            setFlags: ['earth_bernice_choice_lie'],
            unlockFacts: ['earth_bernice_choice'],
            nextMode: 'epilogue',
            reply: 'Davvero?! Oh, grazie al cielo sta bene! Ci siamo sfiorati per poche ore tutto questo tempo! Domani farò una levataccia e verrò qui al mattino… non so come ringraziarti!'
          },
          {
            id: 'bernice_default',
            label: '💬 "Terrò gli occhi aperti per lui."',
            style: 'ghost',
            forbidFlags: ['earth_alfredo_confessed', 'earth_bernice_choice_truth', 'earth_bernice_choice_lie'],
            nextMode: 'replied',
            reply: 'Grazie, sei molto gentile. Se lo incroci da qualche parte, digli che la sua Bernice lo sta ancora aspettando.'
          }
        ],
        facts: [
          { id: 'earth_bernice_met', text: 'Ama le borse firmate e i tacchi a spillo; ha molto coraggio e viene dal pomeriggio cercando suo marito Alfredo.' },
          {
            id: 'earth_bernice_choice',
            getText: function () {
              if (typeof S.hasStoryFlag === 'function' && S.hasStoryFlag('earth_bernice_choice_truth')) {
                return 'Dopo la confessione di Alfredo, hai scelto di dirle la verità sul tradimento.';
              }
              return 'Dopo la confessione di Alfredo, hai scelto di tacerle il tradimento e dirle solo che la sta cercando.';
            }
          },
          {
            id: 'earth_bernice_epilogue',
            getText: function () {
              if (typeof S.hasStoryFlag === 'function' && S.hasStoryFlag('earth_bernice_choice_truth')) {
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
        onFirstMeetFlags: ['earth_jimmy_drink_unlocked'],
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
      },
      {
        id: 'robert',
        planetId: 'earth',
        name: 'Robert',
        role: 'Proprietario del Centro Meccanico Spaziale',
        almanacOnly: true,
        unlockByFlag: 'earth_boss_leviathan_defeated',
        schedule: 'none',
        scheduleLabel: 'Centro Meccanico Spaziale',
        portrait: 'assets/npcs/robert.jpg',
        facts: [
          { id: 'earth_robert_rescued', unlockByFlag: 'earth_boss_leviathan_defeated', text: 'Meccanico spaziale della Terra, salvato dal Nido del Leviatano.' },
          { id: 'earth_robert_workshop', unlockByFlag: 'earth_boss_leviathan_defeated', text: 'Ha riaperto la sua officina e rimesso in funzione il Centro Meccanico Spaziale e la Pompa di Rifornimento.' }
        ]
      }
    ]
  };
})();
