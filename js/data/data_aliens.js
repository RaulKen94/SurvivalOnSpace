// js/data/data_aliens.js — Catalogo Alieni (normali e mutati)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.ALIENS = {
    creep: {
      id: 'creep',
      code: 'ALIEN_000',
      name: 'Creep',
      isMutant: false,
      hp: 1,
      shield: 0,
      baseDamage: null,
      attackRange: 1,
      immuneWeather: true,
      iconPath: 'assets/aliens/creep.png',
      zoomIconPath: 'assets/aliens/hd/creep.jpg',
      combatSpritePath: 'assets/combat/alien_basic.png',
      triggers: [],
      description: 'Alieno standard: danni base legati a corpo celeste e difficoltà della missione.'
    },
    finder: {
      id: 'finder',
      code: 'ALIEN_001',
      name: 'Finder',
      isMutant: true,
      hp: 2,
      shield: 0,
      baseDamage: -9,
      attackRange: 1,
      immuneWeather: true,
      iconPath: 'assets/aliens/finder.png',
      zoomIconPath: 'assets/aliens/hd/finder.jpg',
      combatSpritePath: 'assets/combat/alien_finder.png',
      triggers: [
        { slot: 'A', range: 3, chance: 33, statusId: 'nemico_individuato' }
      ],
      description: 'Ricognitore mutato: non attacca direttamente ma richiama rinforzi se si trova entro range 3.'
    },
    hunter: {
      id: 'hunter',
      code: 'ALIEN_002',
      name: 'Hunter',
      isMutant: true,
      hp: 3,
      shield: 0,
      baseDamage: 3,
      attackRange: 2,
      immuneWeather: true,
      iconPath: 'assets/aliens/hunter.png',
      zoomIconPath: 'assets/aliens/hd/hunter.jpg',
      combatSpritePath: 'assets/combat/alien_hunter.png',
      triggers: [
        { slot: 'A', range: 2, chance: 33, statusId: 'fuoco_di_copertura_laterale' },
        { slot: 'B', range: 3, chance: 5, statusId: 'agganciato' },
        { slot: 'C', range: 4, chance: 25, statusId: 'odore_di_zolfo' }
      ],
      description: 'Cacciatore mutato armato: attacca da range 2 e applica status pericolosi a distanza.'
    },
    boss_leviathan_1: {
      id: 'boss_leviathan_1',
      code: 'BOSS_001',
      bossOrder: 1,
      stance: 1,
      name: 'Leviatano — Stance 1',
      isMutant: false,
      isBoss: true,
      hp: 8,
      shield: 0,
      baseDamage: 2,
      attackRange: 2,
      immuneWeather: true,
      iconPath: 'assets/aliens/boss_leviathan_1.png',
      zoomIconPath: 'assets/aliens/hd/boss_leviathan_1.jpg',
      combatSpritePath: 'assets/combat/boss_leviathan_1.png',
      triggers: [
        { slot: 'A', range: 5, chance: 15, statusId: 'orione_leviatano' },
        { slot: 'B', range: 10, chance: 25, statusId: 'cunicoli_leviatano' },
        { slot: 'C', range: 10, chance: 50, statusId: 'movimento_leviatano' }
      ],
      description: 'Prima forma del Boss planetario della Terra.'
    },
    boss_leviathan_2: {
      id: 'boss_leviathan_2',
      code: 'BOSS_001',
      bossOrder: 1,
      stance: 2,
      name: 'Leviatano — Stance 2',
      isMutant: false,
      isBoss: true,
      hp: 14,
      shield: 0,
      baseDamage: 2,
      attackRange: 4,
      immuneWeather: true,
      iconPath: 'assets/aliens/boss_leviathan_2.png',
      zoomIconPath: 'assets/aliens/hd/boss_leviathan_2.jpg',
      combatSpritePath: 'assets/combat/boss_leviathan_2.png',
      triggers: [
        { slot: 'A', range: 5, chance: 15, statusId: 'orione_leviatano' },
        { slot: 'B', range: 10, chance: 25, statusId: 'cunicoli_leviatano' },
        { slot: 'C', range: 10, chance: 50, statusId: 'movimento_leviatano' },
        { slot: 'D', range: 10, chance: 33, statusId: 'chiamata_leviatano' }
      ],
      description: 'Seconda forma del Leviatano: apre il terzo occhio e richiama rinforzi.'
    },
    boss_leviathan_3: {
      id: 'boss_leviathan_3',
      code: 'BOSS_001',
      bossOrder: 1,
      stance: 3,
      name: 'Leviatano — Stance 3',
      isMutant: false,
      isBoss: true,
      hp: 18,
      shield: 2,
      baseDamage: 3,
      attackRange: 5,
      immuneWeather: true,
      iconPath: 'assets/aliens/boss_leviathan_3.png',
      zoomIconPath: 'assets/aliens/hd/boss_leviathan_3.jpg',
      combatSpritePath: 'assets/combat/boss_leviathan_3.png',
      triggers: [
        { slot: 'A', range: 5, chance: 15, statusId: 'orione_leviatano' },
        { slot: 'B', range: 10, chance: 25, statusId: 'cunicoli_leviatano' },
        { slot: 'C', range: 10, chance: 50, statusId: 'movimento_leviatano' },
        { slot: 'D', range: 10, chance: 33, statusId: 'chiamata_leviatano' },
        { slot: 'E', range: 10, chance: 20, statusId: 'squame_leviatano' }
      ],
      description: 'Forma finale furiosa del Leviatano con squame rigenerative.'
    }
  };
})();
