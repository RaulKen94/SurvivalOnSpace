// js/data/data_weathers.js — Catalogo Condizioni Meteorologiche
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.WEATHER_ORDER = [
    'cielo_limpido',
    'cielo_lunare',
    'pulsazioni_radio_intermittenti',
    'pioggia_acida',
    'tempesta_geomagnetica'
  ];

  S.WEATHERS = {
    cielo_limpido: {
      id: 'cielo_limpido',
      name: 'Cielo Limpido',
      erosionValue: 0,
      erosionChancePct: 0,
      missChancePct: 0,
      expBonus: 0,
      expBonusChancePct: 0,
      bannedItemsByPlanet: { earth: [], moon: [] },
      researchDifficulty: 15,
      researchCooldownMin: 1,
      researchReward: {
        credits: 1000,
        liquids: 0,
        items: [
          { id: 'sciroppo_500ml', qty: 5 },
          { id: 'pallone_sonda_aerostatico', qty: 2 },
          { id: 'spray_al_carbonio', qty: 10 },
          { id: 'passepartout_digitale', qty: 1 }
        ],
        unlocks: []
      }
    },
    cielo_lunare: {
      id: 'cielo_lunare',
      name: 'Cielo Lunare',
      erosionValue: 0,
      erosionChancePct: 0,
      missChancePct: 0,
      expBonus: 0,
      expBonusChancePct: 0,
      bannedItemsByPlanet: { moon: [] },
      researchUnavailable: true,
      researchDifficulty: 0,
      researchCooldownMin: 0,
      researchReward: {
        credits: 0,
        liquids: 0,
        items: [],
        unlocks: []
      }
    },
    pulsazioni_radio_intermittenti: {
      id: 'pulsazioni_radio_intermittenti',
      name: 'Pulsazioni Radio Intermittenti',
      erosionValue: 4,
      erosionChancePct: 18,
      missChancePct: 10,
      expBonus: 10,
      expBonusChancePct: 20,
      bannedItemsByPlanet: { earth: ['fluido_energizzante', 'snack_300g'] },
      researchDifficulty: 20,
      researchCooldownMin: 3,
      researchReward: {
        credits: 1500,
        liquids: 0,
        items: [
          { id: 'fluido_energizzante', qty: 50 },
          { id: 'sciroppo_500ml', qty: 5 },
          { id: 'spray_al_carbonio', qty: 10 },
          { id: 'passepartout_digitale', qty: 1 }
        ],
        unlocks: []
      }
    },
    pioggia_acida: {
      id: 'pioggia_acida',
      name: 'Pioggia Acida',
      erosionValue: 4,
      erosionChancePct: 18,
      missChancePct: 5,
      expBonus: 10,
      expBonusChancePct: 20,
      bannedItemsByPlanet: { earth: ['rep_helmet_c', 'rep_boots_c', 'rep_rifle_c', 'rep_suit_c'] },
      researchDifficulty: 25,
      researchCooldownMin: 5,
      researchReward: {
        credits: 2000,
        liquids: 0,
        items: [
          { id: 'snack_300g', qty: 21 },
          { id: 'fluido_energizzante', qty: 7 },
          { id: 'bombola_decontaminante', qty: 7 },
          { id: 'rep_helmet_c', qty: 10 },
          { id: 'rep_suit_c', qty: 10 },
          { id: 'spray_al_carbonio', qty: 10 },
          { id: 'passepartout_digitale', qty: 1 }
        ],
        unlocks: [
          { type: 'location', planetId: 'earth', flag: 'earth_compounder_unlocked', label: 'Location Compounder (Terra)' },
          { type: 'recipe', recipeId: 'medikit', label: 'Ricetta Compounder: Medikit' }
        ]
      }
    },
    tempesta_geomagnetica: {
      id: 'tempesta_geomagnetica',
      name: 'Tempesta Geomagnetica',
      erosionValue: 4,
      erosionChancePct: 18,
      missChancePct: 12,
      expBonus: 10,
      expBonusChancePct: 20,
      bannedItemsByPlanet: {
        earth: ['sciroppo_500ml', 'spray_al_carbonio'],
        moon: ['sciroppo_500ml', 'spray_al_carbonio']
      },
      researchDifficulty: 30,
      researchCooldownMin: 60,
      researchReward: {
        credits: 9000,
        liquids: 50,
        items: [
          { id: 'sette_clapp_350ml', qty: 50 },
          { id: 'bombola_decontaminante', qty: 100 },
          { id: 'rep_helmet_c', qty: 30 },
          { id: 'rep_suit_c', qty: 30 },
          { id: 'spray_al_carbonio', qty: 20 },
          { id: 'passepartout_digitale', qty: 1 }
        ],
        unlocks: []
      }
    }
  };
})();
