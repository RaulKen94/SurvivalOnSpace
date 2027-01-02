// js/data/data_universe.js — Catalogo Corpi Celesti, ricette Compounder, location ordinate e missioni
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var resolveLocs = typeof S.resolvePlanetLocations === 'function'
    ? S.resolvePlanetLocations
    : function (list) { return Array.isArray(list) ? list : []; };

  S.COMPOUNDER_RECIPES = {
    medikit: {
      id: 'medikit',
      planetId: 'earth',
      outputItemId: 'medikit',
      outputQty: 1,
      ingredients: [
        { itemId: 'snack_300g', qty: 3 },
        { itemId: 'fluido_energizzante', qty: 1 },
        { itemId: 'bombola_decontaminante', qty: 1 }
      ]
    }
  };

  S.PLANET_ORDER = ['earth', 'moon'];

  S.PLANETS = {
    earth: {
      id: 'earth',
      bodyType: 'Pianeta',
      icon: '🌍',
      name: 'Terra',
      subtitle: 'Settore Orbitale Alpha-01',
      description: 'Pianeta madre contaminato da frammenti alieni. Punto di partenza della spedizione.',
      warehouseMaxWeight: 500,
      erosionBonus: 1,
      mutantDamageBonus: 1,
      fuelPricePool: [15, 20, 25],
      travelRoutes: {
        moon: { fuelCost: 50, durationSec: 40, requiredHullLevel: 1 }
      },
      weatherByDifficulty: {
        1: {
          weights: [{ id: 'cielo_limpido', chance: 100 }],
          statusMatrix: {}
        },
        2: {
          weights: [
            { id: 'cielo_limpido', chance: 60 },
            { id: 'pulsazioni_radio_intermittenti', chance: 25 },
            { id: 'pioggia_acida', chance: 15 }
          ],
          statusMatrix: {
            pulsazioni_radio_intermittenti: [
              { chance: 10, statuses: ['al_rifugio'] },
              { chance: 33, statuses: ['instabilita_molecolare', 'interferenza_radio'] }
            ],
            pioggia_acida: [
              { chance: 10, statuses: ['al_rifugio'] },
              { chance: 33, statuses: ['equipaggiamento_disciolto'] }
            ]
          }
        },
        3: {
          weights: [
            { id: 'cielo_limpido', chance: 34 },
            { id: 'pulsazioni_radio_intermittenti', chance: 33 },
            { id: 'pioggia_acida', chance: 33 }
          ],
          statusMatrix: {
            pulsazioni_radio_intermittenti: [
              { chance: 8, statuses: ['al_rifugio'] },
              { chance: 35, statuses: ['instabilita_molecolare', 'interferenza_radio'] }
            ],
            pioggia_acida: [
              { chance: 8, statuses: ['al_rifugio'] },
              { chance: 35, statuses: ['equipaggiamento_disciolto'] }
            ]
          }
        },
        4: {
          weights: [
            { id: 'cielo_limpido', chance: 1 },
            { id: 'pulsazioni_radio_intermittenti', chance: 9 },
            { id: 'pioggia_acida', chance: 35 },
            { id: 'tempesta_geomagnetica', chance: 55 }
          ],
          statusMatrix: {
            pulsazioni_radio_intermittenti: [
              { chance: 5, statuses: ['al_rifugio'] },
              { chance: 42, statuses: ['instabilita_molecolare', 'interferenza_radio'] }
            ],
            pioggia_acida: [
              { chance: 5, statuses: ['al_rifugio'] },
              { chance: 42, statuses: ['equipaggiamento_disciolto'] }
            ],
            tempesta_geomagnetica: [
              { chance: 5, statuses: ['al_rifugio'] },
              { chance: 15, statuses: ['equipaggiamento_disciolto'] },
              { chance: 15, statuses: ['fumarie_di_vapore'] },
              { chance: 42, statuses: ['instabilita_molecolare', 'interferenza_radio'] },
              { chance: 33, statuses: ['geomagnetismo'] }
            ]
          }
        }
      },
      // L'ordine di questo array determina l'ordine in Mappa e nella documentazione (1..N)
      locations: resolveLocs([
        {
          id: 'locanda',
          enterCostDd: 0
        },
        {
          id: 'pompa_rifornimento',
          enterCostDd: 2,
          unlockFlag: 'earth_boss_leviathan_defeated'
        },
        {
          id: 'meccanico_spaziale',
          enterCostDd: 5
        },
        {
          id: 'centro_ricerca_meteo',
          enterCostDd: 1
        },
        {
          id: 'magazzino',
          enterCostDd: 1,
          serviceCostPassepartout: 1,
          description: 'Deposito planetario (500 pt. su Terra) per stoccare oggetti e munizioni. Richiede 1 🫆 per accedere al servizio.'
        },
        {
          id: 'casa_di_robert',
          enterCostDd: 3,
          unlockBookId: 'segreti_degli_snack_2'
        },
        {
          id: 'compounder',
          enterCostDd: 3,
          serviceCostPassepartout: 1,
          unlockFlag: 'earth_compounder_unlocked',
          description: 'Raccoglitore di ricette planetario. Richiede 1 🫆 per accedere al servizio.'
        },
        {
          id: 'lustrascarpe',
          enterCostDd: 0,
          serviceCostCredits: 300
        }
      ]),
      missions: {
        1: {
          difficulty: 1,
          name: 'Periferia Contaminata',
          description: 'Settore a bassa intensità. Ideale per raccogliere rifornimenti e fare esperienza.',
          unlock: { type: 'always', label: 'Sempre disponibile' },
          aliensMin: 12,
          aliensMax: 12,
          enemyDamage: 2,
          creditsReward: 35,
          organicsMin: 1,
          organicsMax: 10,
          cluesMin: 5,
          cluesMax: 15,
          globalScoreReward: { liquids: 1, credits: 100 },
          features: [],
          dropTable: [
            { kind: 'item', id: 'snack_70g', chance: 60, qty: 1 },
            { kind: 'item', id: 'caricatore', chance: 35, qty: 1 },
            { kind: 'item', id: 'fluido_energizzante', chance: 15, qty: 1 },
            { kind: 'item', id: 'medikit', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'item', id: 'rep_helmet_c', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'item', id: 'rep_suit_c', chance: 15, qty: 1, clueCost: 20 },
            { kind: 'item', id: 'rep_boots_c', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'item', id: 'rep_rifle_c', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'equip', id: 'suit_advanced', chance: 1, qty: 1, clueCost: 50, requiresAllItems: true },
            { kind: 'book', id: 'segreti_degli_snack_1', chance: 1, qty: 1 }
          ]
        },
        2: {
          difficulty: 2,
          name: 'Settore Tempesta',
          description: 'Zona esposta a fenomeni meteorologici attivi. Richiede attenzione al Casco Spaziale.',
          unlock: { type: 'level', level: 2, label: 'Richiede Livello 2' },
          aliensMin: 15,
          aliensMax: 25,
          enemyDamage: 3,
          creditsReward: 75,
          organicsMin: 5,
          organicsMax: 50,
          cluesMin: 5,
          cluesMax: 20,
          globalScoreReward: { liquids: 2, credits: 250 },
          features: ['weather'],
          dropTable: [
            { kind: 'item', id: 'snack_70g', chance: 60, qty: 2 },
            { kind: 'item', id: 'snack_300g', chance: 25, qty: 1 },
            { kind: 'item', id: 'caricatore', chance: 35, qty: 2 },
            { kind: 'item', id: 'fluido_energizzante', chance: 20, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'sette_clapp_350ml', chance: 7, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'pallone_sonda_aerostatico', chance: 15, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'bombola_decontaminante', chance: 25, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'rep_helmet_c', chance: 10, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'rep_suit_c', chance: 15, qty: 1, clueCost: 30 },
            { kind: 'equip', id: 'helmet_advanced', chance: 1, qty: 1, clueCost: 50, requiresAllItems: true },
            { kind: 'book', id: 'segreti_degli_snack_2', chance: 1, qty: 1 }
          ]
        },
        3: {
          difficulty: 3,
          name: 'Zona Quarantena',
          description: 'Presenza confermata di Alieni Mutati sotto condizioni meteo variabili.',
          unlock: { type: 'level', level: 5, label: 'Richiede Livello 5' },
          aliensMin: 30,
          aliensMax: 70,
          enemyDamage: 3,
          creditsReward: 160,
          organicsMin: 25,
          organicsMax: 250,
          cluesMin: 5,
          cluesMax: 25,
          globalScoreReward: { liquids: 4, credits: 600 },
          features: ['weather', 'mutants'],
          mutantSpawns: [
            { id: 'finder', chance: 8, qty: 1 },
            { id: 'hunter', chance: 2, qty: 1 }
          ],
          dropTable: [
            { kind: 'item', id: 'snack_70g', chance: 50, qty: 6 },
            { kind: 'item', id: 'snack_300g', chance: 50, qty: 2 },
            { kind: 'item', id: 'caricatore', chance: 35, qty: 3 },
            { kind: 'item', id: 'fluido_energizzante', chance: 70, qty: 3, clueCost: 30 },
            { kind: 'item', id: 'medikit', chance: 25, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'sette_clapp_350ml', chance: 7, qty: 3, clueCost: 30 },
            { kind: 'item', id: 'bombola_decontaminante', chance: 25, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'spray_al_carbonio', chance: 20, qty: 2, clueCost: 30 },
            { kind: 'item', id: 'rep_helmet_c', chance: 35, qty: 2, clueCost: 30 },
            { kind: 'item', id: 'rep_suit_c', chance: 50, qty: 4, clueCost: 30 },
            { kind: 'item', id: 'rep_rifle_c', chance: 50, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'passepartout_hard_disk', chance: 1, qty: 1, clueCost: 50 },
            { kind: 'equip', id: 'rifle_advanced', chance: 10, qty: 1, clueCost: 100, requiresAllItems: true },
            { kind: 'book', id: 'meteo_1', chance: 1, qty: 1 }
          ]
        },
        4: {
          difficulty: 4,
          name: 'Nido del Leviatano',
          description: 'Assalto finale al Boss planetario tra ondate intense, meteo e mutazioni.',
          unlock: { type: 'story', flag: 'earth_diff4_unlocked', label: 'Sblocca proseguendo nella storyline' },
          aliensMin: 100,
          aliensMax: 150,
          enemyDamage: 3,
          creditsReward: 400,
          organicsMin: 125,
          organicsMax: 1250,
          cluesMin: 50,
          cluesMax: 50,
          globalScoreReward: { liquids: 10, credits: 1500 },
          features: ['weather', 'mutants', 'boss'],
          mutantSpawns: [
            { id: 'finder', chance: 12, qty: 2 },
            { id: 'hunter', chance: 5, qty: 1 }
          ],
          bossConfig: {
            code: 'BOSS_001',
            name: 'Leviatano',
            defeatedFlag: 'earth_boss_leviathan_defeated',
            disableWhenFlag: 'earth_robert_parts_quest',
            stanceExpBonus: 10,
            stances: [
              { stance: 1, alienId: 'boss_leviathan_1', thresholdPct: 33, defeatEvent: 'boss_leviathan_1_defeat' },
              { stance: 2, alienId: 'boss_leviathan_2', thresholdPct: 66, defeatEvent: 'boss_leviathan_2_defeat' },
              { stance: 3, alienId: 'boss_leviathan_3', thresholdPct: 100, defeatEvent: 'boss_leviathan_3_defeat' }
            ]
          },
          dropTable: [
            { kind: 'item', id: 'parti_meccaniche', chance: 80, qty: 5 },
            { kind: 'item', id: 'parti_elettroniche', chance: 80, qty: 5 },
            { kind: 'item', id: 'caricatore', chance: 70, qty: 10, clueCost: 100 },
            { kind: 'item', id: 'medikit', chance: 60, qty: 1, clueCost: 100 },
            { kind: 'item', id: 'sette_clapp_350ml', chance: 7, qty: 15, clueCost: 100 },
            { kind: 'item', id: 'spray_al_carbonio', chance: 50, qty: 5, clueCost: 100 },
            { kind: 'item', id: 'rep_helmet_b', chance: 40, qty: 3, clueCost: 150 },
            { kind: 'item', id: 'rep_suit_b', chance: 60, qty: 5, clueCost: 150 },
            { kind: 'item', id: 'passepartout_ssd', chance: 5, qty: 1, clueCost: 150 },
            { kind: 'book', id: 'segreti_degli_snack_3', chance: 100, qty: 1, bossGrant: true }
          ]
        }
      }
    },
    moon: {
      id: 'moon',
      bodyType: 'Satellite',
      icon: '🌕',
      name: 'Luna',
      subtitle: 'Satellite Naturale · Settore Orbitale Alpha-02',
      description: 'Satellite naturale della Terra a bassa gravità. Punto di approdo iniziale nello spazio profondo.',
      warehouseMaxWeight: 500,
      erosionBonus: 1,
      mutantDamageBonus: 1,
      fuelPricePool: [15],
      travelRoutes: {
        earth: { fuelCost: 50, durationSec: 40, requiredHullLevel: 1 }
      },
      weatherByDifficulty: {
        1: {
          weights: [
            { id: 'cielo_limpido', chance: 10 },
            { id: 'cielo_lunare', chance: 75 },
            { id: 'tempesta_geomagnetica', chance: 15 }
          ],
          statusMatrix: {
            cielo_lunare: [
              { chance: 65, statuses: ['universo_stellato'] },
              { chance: 90, statuses: ['influenza_lunare'] },
              { chance: 12, statuses: ['stella_cometa_lontana'] }
            ],
            tempesta_geomagnetica: [
              { chance: 5, statuses: ['al_rifugio'] },
              { chance: 15, statuses: ['equipaggiamento_disciolto'] },
              { chance: 15, statuses: ['fumarie_di_vapore'] },
              { chance: 42, statuses: ['instabilita_molecolare', 'interferenza_radio'] },
              { chance: 33, statuses: ['geomagnetismo'] }
            ]
          }
        }
      },
      locations: resolveLocs([
        {
          id: 'pompa_rifornimento',
          enterCostDd: 0
        },
        {
          id: 'meccanico_spaziale',
          enterCostDd: 0
        }
      ]),
      missions: {}
    }
  };
})();
