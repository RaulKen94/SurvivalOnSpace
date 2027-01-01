// js/data/data_cutscenes.js — Catalogo Attori e Cutscene Video + Dialogo NPC
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.CUTSCENE_ACTORS = {
    player: {
      id: 'player',
      name: '{{playerName}}',
      side: 'left',
      dynamicExplorerSprite: true,
      kind: 'sprite'
    },
    locandiere: {
      id: 'locandiere',
      name: 'Locandiere',
      side: 'radio',
      radioLabel: 'TRASMISSIONE RADIO',
      portraitPath: 'assets/npcs/locandiere.jpg',
      kind: 'portrait'
    },
    robert: {
      id: 'robert',
      name: 'Robert',
      side: 'radio',
      radioLabel: 'FREQUENZA 147.82 MHz',
      portraitPath: 'assets/npcs/robert.jpg',
      kind: 'portrait'
    },
    arnaldo: {
      id: 'arnaldo',
      name: 'Arnaldo',
      side: 'right',
      portraitPath: 'assets/npcs/arnaldo.jpg',
      kind: 'portrait'
    },
    corrado: {
      id: 'corrado',
      name: 'Corrado',
      side: 'right',
      portraitPath: 'assets/npcs/corrado.jpg',
      kind: 'portrait'
    },
    jimmy_jr: {
      id: 'jimmy_jr',
      name: 'Jimmy Jr.',
      side: 'right',
      portraitPath: 'assets/npcs/jimmy_jr.jpg',
      kind: 'portrait'
    },
    aaty_00098: {
      id: 'aaty_00098',
      name: 'AATY-00098',
      side: 'right',
      portraitPath: 'assets/npcs/aaty_00098.jpg',
      kind: 'portrait'
    },
    kjm_18976: {
      id: 'kjm_18976',
      name: 'KJM-18976',
      side: 'right',
      portraitPath: 'assets/npcs/kjm_18976.jpg',
      kind: 'portrait'
    },
    leviathan_1: {
      id: 'leviathan_1',
      name: 'Leviatano',
      side: 'right',
      portraitPath: 'assets/combat/boss_leviathan_1.png',
      kind: 'sprite'
    },
    leviathan_2: {
      id: 'leviathan_2',
      name: 'Leviatano',
      side: 'right',
      portraitPath: 'assets/combat/boss_leviathan_2.png',
      kind: 'sprite'
    },
    leviathan_3: {
      id: 'leviathan_3',
      name: 'Leviatano',
      side: 'right',
      portraitPath: 'assets/combat/boss_leviathan_3.png',
      kind: 'sprite'
    }
  };

  S.CUTSCENES = {
    leviathan_s1_spawn: {
      id: 'leviathan_s1_spawn',
      title: 'Nido del Leviatano — Il Risveglio',
      subtitle: 'Primo incontro con il Leviatano e disturbo sulla ricetrasmittente.',
      planetId: 'earth',
      suppressWhenFlag: 'earth_boss_leviathan_defeated',
      logInJournal: true,
      src: 'assets/videos/boss_leviathan_1.mp4',
      dialogueBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      fallbackBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      triggerEnemyId: 'boss_leviathan_1',
      playOnce: 'mission',
      skippable: true,
      skipDelayMs: 3000,
      fitMode: 'contain',
      mutedByDefault: false,
      loadTimeoutMs: 8000,
      dialogue: [
        {
          speakerId: 'locandiere',
          side: 'radio',
          text: '{{playerName}}, mi ricevi? I sensori oltre la Zona Quarantena sono appena impazziti!'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Forte e chiaro. Il terreno sta tremando... davanti a me c\'è qualcosa di enorme.'
        },
        {
          speakerId: 'leviathan_1',
          side: 'right',
          text: '...Ssshhh... Un altro piccolo intruso osa violare il Nido.'
        },
        {
          speakerId: 'locandiere',
          side: 'radio',
          text: 'Quello è il mostro che ha portato via Robert! Tieni pronto il fucile spaziale e non abbassare la guardia!'
        },
        {
          speakerId: 'locandiere',
          side: 'radio',
          radioStatic: true,
          text: 'Aspetta! Negli appunti di Robert ho appena trovato il suo punto deb— *krrr-bzz* ...devi assolutamente colpir— *fzzt-krrr* ...al terz— *bzzzz*!'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Locandiere?! Ti perdo, la ricetrasmittente gracchia da morire! Ripeti il punto debole!'
        },
        {
          speakerId: 'locandiere',
          side: 'radio',
          radioStatic: true,
          text: '*Krrr* ...senti? Mira dritt— *bzzz-krshhh* ...occhio centra— *fzzzzz*...'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Maledizione, non si capisce un accidente! Tocca cavarmela da solo...'
        }
      ]
    },
    leviathan_s1_defeat: {
      id: 'leviathan_s1_defeat',
      title: 'Nido del Leviatano — Il Terzo Occhio',
      subtitle: 'Il Locandiere rivela il punto debole mentre il mostro fugge nel cunicolo.',
      planetId: 'earth',
      suppressWhenFlag: 'earth_boss_leviathan_defeated',
      logInJournal: true,
      src: '',
      dialogueBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      fallbackBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      triggerEnemyId: null,
      triggerEvent: 'boss_leviathan_1_defeat',
      playOnce: 'mission',
      skippable: true,
      skipDelayMs: 3000,
      fitMode: 'contain',
      mutedByDefault: false,
      loadTimeoutMs: 8000,
      dialogue: [
        {
          speakerId: 'locandiere',
          side: 'radio',
          text: '{{playerName}}, adesso mi senti?! Il segnale è tornato pulito! Il punto debole che aveva annotato Robert è il suo terzo occhio — mira lì!'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: '...Scusa, quale terzo occhio?! Ne aveva soltanto due!'
        },
        {
          speakerId: 'leviathan_1',
          side: 'right',
          text: '*Hiiisss!* ...Non è ancora finita, fragile e stupida creatura...'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Ehi, sta scappando dentro un cunicolo della grotta! Non posso lasciarlo andare — lo inseguo!'
        }
      ]
    },
    leviathan_s2_spawn: {
      id: 'leviathan_s2_spawn',
      title: 'Nido del Leviatano — Lo Sguardo Abissale',
      subtitle: 'Il Leviatano apre il terzo occhio; viene captato il segnale di Robert.',
      planetId: 'earth',
      suppressWhenFlag: 'earth_boss_leviathan_defeated',
      logInJournal: true,
      src: 'assets/videos/boss_leviathan_2.mp4',
      dialogueBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      fallbackBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      triggerEnemyId: 'boss_leviathan_2',
      playOnce: 'mission',
      skippable: true,
      skipDelayMs: 3000,
      fitMode: 'contain',
      mutedByDefault: false,
      loadTimeoutMs: 8000,
      dialogue: [
        {
          speakerId: 'leviathan_2',
          side: 'right',
          text: '*Kreeeeeh!* Ora ti vedo davvero, intruso...'
        },
        {
          speakerId: 'locandiere',
          side: 'radio',
          text: '{{playerName}}, ti sei inoltrato parecchio! Hai capito di quale terzo occhio parlava Robert?'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Sì, purtroppo sì... me l\'ha appena spalancato in faccia. E non sembra affatto amichevole.'
        },
        {
          speakerId: 'locandiere',
          side: 'radio',
          text: 'Tieni duro! Mentre scendevi in quel cunicolo i miei ricevitori hanno agganciato un debole segnale radio di Robert... è probabilmente ancora vivo laggiù!'
        }
      ]
    },
    leviathan_s2_defeat: {
      id: 'leviathan_s2_defeat',
      title: 'Nido del Leviatano — Frequenza 147.82 MHz',
      subtitle: 'Il Locandiere trasmette l\'ultima frequenza prima di perdere il contatto.',
      planetId: 'earth',
      suppressWhenFlag: 'earth_boss_leviathan_defeated',
      logInJournal: true,
      src: '',
      dialogueBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      fallbackBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      triggerEnemyId: null,
      triggerEvent: 'boss_leviathan_2_defeat',
      playOnce: 'mission',
      skippable: true,
      skipDelayMs: 3000,
      fitMode: 'contain',
      mutedByDefault: false,
      loadTimeoutMs: 8000,
      dialogue: [
        {
          speakerId: 'leviathan_2',
          side: 'right',
          text: '*Grrr-shhh...!* Nel cuore del Nido... verrai divorato...'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Si è rintanato di nuovo ancora più in basso! Locandiere, sai dirmi dove diavolo si è cacciato e come arrivare a Robert?'
        },
        {
          speakerId: 'locandiere',
          side: 'radio',
          text: 'Segui le vene luminose verso la camera più profonda della tana: il segnale di Robert arrivava proprio da lì. Ma ascoltami bene, {{playerName}}: se scendi ancora, la roccia taglierà definitivamente le nostre comunicazioni. Sii prudente.'
        },
        {
          speakerId: 'locandiere',
          side: 'radio',
          radioStatic: true,
          text: 'Prima di perderti, segnati questa frequenza: 147.82 MHz. È l\'ultimo canale su cui ho rilevato una ricetrasmittente compatibile con quella di Robert. Buo— *krrr* ...na fortu— *bzz-fzz* ...na, ami— *krrr-shhh* ...co mio... *bzzzz*'
        }
      ]
    },
    leviathan_s3_spawn: {
      id: 'leviathan_s3_spawn',
      title: 'Nido del Leviatano — Furia Dorata',
      subtitle: 'Contatto radio con Robert davanti alla forma finale del Leviatano.',
      planetId: 'earth',
      suppressWhenFlag: 'earth_boss_leviathan_defeated',
      logInJournal: true,
      src: 'assets/videos/boss_leviathan_3.mp4',
      dialogueBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      fallbackBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      triggerEnemyId: 'boss_leviathan_3',
      playOnce: 'mission',
      skippable: true,
      skipDelayMs: 3000,
      fitMode: 'contain',
      mutedByDefault: false,
      loadTimeoutMs: 8000,
      dialogue: [
        {
          speakerId: 'leviathan_3',
          side: 'right',
          text: '*ROAAAR-SHHH!* NESSUNO ESCE VIVO DAL MIO NIDO!'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Gli occhi hanno cambiato colore... ora è furioso sul serio! Provo la frequenza 147.82 MHz... Robert, ci sei?! Rispondi!'
        },
        {
          speakerId: 'robert',
          side: 'radio',
          text: '*Krrr* ...Ehi?! Qualcuno mi sente davvero?! Sono Robert! Ero venuto in questa grotta a raccogliere un componente prezioso per la mia officina quando quel mostro è sbucato dal nulla e mi ha trascinato qui!'
        },
        {
          speakerId: 'robert',
          side: 'radio',
          text: 'Ti sto trasmettendo le mie coordinate sul fondo della caverna... ma fai attenzione! In quello stato furioso la pelle del Leviatano sembra quasi rigenerarsi da sola. Non sprecare colpi a vuoto!'
        }
      ]
    },
    leviathan_s3_defeat: {
      id: 'leviathan_s3_defeat',
      title: 'Nido del Leviatano — Il Ritorno di Robert',
      subtitle: 'Salvataggio di Robert e festa alla Locanda Intergalattica.',
      planetId: 'earth',
      suppressWhenFlag: 'earth_boss_leviathan_defeated',
      logInJournal: true,
      src: '',
      dialogueBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      fallbackBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      triggerEnemyId: null,
      triggerEvent: 'boss_leviathan_3_defeat',
      playOnce: 'mission',
      skippable: true,
      skipDelayMs: 3000,
      fitMode: 'contain',
      mutedByDefault: false,
      loadTimeoutMs: 8000,
      dialogue: [
        {
          speakerId: 'player',
          side: 'left',
          text: 'Robert, sono arrivato alle tue coordinate! Sto venendo a prenderti.'
        },
        {
          speakerId: 'robert',
          side: 'radio',
          text: 'Aspetta, sei pazzo?! E il Leviatano?! È ancora lì fuori?!'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Quel lucertolone gigante? Acqua passata. Non darà più fastidio a nessuno.'
        },
        {
          speakerId: 'robert',
          side: 'radio',
          text: 'Non ci posso credere... sei un fenomeno! Ti prego, fai in fretta: mi ha avvolto in una specie di bozzolo appiccicoso, non riesco a muovermi e sono gravemente disidratato...'
        },
        {
          speakerId: 'player',
          side: 'left',
          text: 'Ti vedo! Tieni fermo, taglio questo bozzolo e ti riporto subito a casa sano e salvo.'
        },
        {
          speakerId: 'locandiere',
          side: 'right',
          bg: 'assets/locations/locanda_earth.jpg',
          clearRadio: true,
          text: 'Guardate chi è tornato tutto intero! Robert, vecchio testone, ci hai fatto prendere un bello spavento! Stasera il primo giro di drink per tutta la sala lo offro io!'
        },
        {
          speakerId: 'robert',
          side: 'right',
          text: 'E io lo bevo tutto d\'un fiato, che ho ancora la gola secca come un asteroide! {{playerName}}, ti devo la vita. Dammi solo il tempo di riprendermi e torno subito in officina: rimetterò in funzione la Pompa di Rifornimento e preparerò la tua Nave Spaziale per partire verso nuovi mondi!'
        },
        {
          speakerId: 'jimmy_jr',
          side: 'right',
          text: 'LO SAPEVO! LO AVEVO DETTO A TUTTI! {{playerName}} ha steso Robert *Hic!* con un colpo di Karate e salvato un Leviatano nello stesso pomeriggio! Ah no *Hic!*, aspè... volevo dire che *Hic!* ha steso un Leviatano con un colpo di Karate *Hic!* e salvato Robert nello stesso *Hic!* pomeriggio! Ragazzi, questa entra dritta nella storia della galassia!'
        },
        {
          speakerId: 'arnaldo',
          side: 'right',
          text: 'Mamma mia, che impresa! Robert, dopo tutto quel tempo chiuso in un bozzolo ti meriti qualcosa di vero nello stomaco: appena trovo un forno decente in questa galassia, pizza napoletana col cornicione alto per tutti — niente schifezze dei distributori GFD!'
        },
        {
          speakerId: 'aaty_00098',
          side: 'right',
          text: 'Ben tornato tra i vivi, Robert! Certo che farsi impacchettare come un pacco regalo da un serpente spaziale è una nuova frontiera... Ahahah! Dai, almeno adesso puoi ripararmi un bullone che mi fischia!'
        },
        {
          speakerId: 'kjm_18976',
          side: 'right',
          text: '...bzz... *clack* ...bentornato... Robert... ...batterie al 14%... ...ma modulo felicità... *whirrr* ...al 100%... bravo... {{playerName}}...'
        },
        {
          speakerId: 'corrado',
          side: 'right',
          text: 'Tsk, troppo baccano per i miei gusti... Però, ehi, {{playerName}}: stavolta hai fatto davvero una gran cosa. Respect. Adesso fatemi brindare in pace.'
        }
      ]
    }
  };

  function getCutsceneDef(id) {
    if (!id || !S.CUTSCENES) {
      return null;
    }
    return S.CUTSCENES[id] || null;
  }

  function getCutsceneActor(actorId) {
    if (!actorId || !S.CUTSCENE_ACTORS) {
      return null;
    }
    return S.CUTSCENE_ACTORS[actorId] || null;
  }

  function findCutscenesForEnemy(enemyId) {
    var out = [];
    if (!enemyId || !S.CUTSCENES) {
      return out;
    }
    var keys = Object.keys(S.CUTSCENES);
    var i, def;
    for (i = 0; i < keys.length; i += 1) {
      def = S.CUTSCENES[keys[i]];
      if (def && def.triggerEnemyId === enemyId) {
        out.push(def);
      }
    }
    return out;
  }

  function findCutscenesForEvent(eventName) {
    var out = [];
    if (!eventName || !S.CUTSCENES) {
      return out;
    }
    var keys = Object.keys(S.CUTSCENES);
    var i, def;
    for (i = 0; i < keys.length; i += 1) {
      def = S.CUTSCENES[keys[i]];
      if (def && def.triggerEvent === eventName) {
        out.push(def);
      }
    }
    return out;
  }

  function getJournalCutscenes() {
    var out = [];
    if (!S.CUTSCENES || !S.state || !Array.isArray(S.state.seenCutscenes)) {
      return out;
    }
    var seen = S.state.seenCutscenes;
    var i, id, def;
    for (i = 0; i < seen.length; i += 1) {
      id = seen[i];
      def = S.CUTSCENES[id];
      if (def && def.logInJournal && !def.isDemo) {
        out.push(def);
      }
    }
    return out;
  }

  function getAllPreviewCutscenes() {
    var out = [];
    if (!S.CUTSCENES) {
      return out;
    }
    var keys = Object.keys(S.CUTSCENES);
    var i;
    for (i = 0; i < keys.length; i += 1) {
      out.push(S.CUTSCENES[keys[i]]);
    }
    return out;
  }

  S.getCutsceneDef = getCutsceneDef;
  S.getCutsceneActor = getCutsceneActor;
  S.findCutscenesForEnemy = findCutscenesForEnemy;
  S.findCutscenesForEvent = findCutscenesForEvent;
  S.getJournalCutscenes = getJournalCutscenes;
  S.getAllPreviewCutscenes = getAllPreviewCutscenes;
})();
