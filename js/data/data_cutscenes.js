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
    demo_leviathan_preview: {
      id: 'demo_leviathan_preview',
      title: 'Anteprima — Risveglio del Leviatano',
      subtitle: 'Sequenza dimostrativa video + conversazione NPC in sovraimpressione.',
      planetId: 'earth',
      isDemo: true,
      logInJournal: false,
      src: 'assets/videos/boss_leviathan_1.mp4',
      dialogueBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      fallbackBg: 'assets/cutscenes/bg_leviathan_nest.jpg',
      triggerEnemyId: null,
      playOnce: 'always',
      skippable: true,
      skipDelayMs: 3000,
      fitMode: 'contain',
      mutedByDefault: false,
      loadTimeoutMs: 8000,
      dialogue: [
        {
          speakerId: 'locandiere',
          side: 'radio',
          text: '{{playerName}}, mi ricevi? I sensori oltre la Zona Quarantena (Difficoltà 3) sono appena impazziti!'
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

  S.getCutsceneDef = getCutsceneDef;
  S.getCutsceneActor = getCutsceneActor;
  S.findCutscenesForEnemy = findCutscenesForEnemy;
  S.getJournalCutscenes = getJournalCutscenes;
})();
