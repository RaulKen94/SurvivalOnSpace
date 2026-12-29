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
      attackRange: 0,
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
      baseDamage: 1,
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
    }
  };
})();
