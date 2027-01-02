// js/data/data_statuses.js — Catalogo Status (meteo, consumabili, location, alieni mutati)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.STATUSES = {
    al_rifugio: {
      id: 'al_rifugio',
      name: 'Al rifugio',
      type: 'trigger',
      duration: 2,
      iconPath: 'assets/status/al_rifugio.png',
      zoomIconPath: 'assets/status/hd/al_rifugio.jpg',
      turnEffects: [
        { type: 'shield_range', min: 1, max: 3 },
        { type: 'turn_miss_bonus', permille: 200 },
        { type: 'bonus_mission_drops', maxPicks: 3, minDropChance: 10, rollChance: 20 }
      ],
      description: 'Ad ogni turno ripristina da 1 a 3 punti Scudo, aumenta del 20% la probabilità di missare il prossimo colpo e conferisce il 20% di possibilità di individuare fino a 3 oggetti già sbloccati della missione (con drop ≥ 10%).'
    },
    aria_tossica: {
      id: 'aria_tossica',
      name: 'Aria Tossica',
      type: 'trigger',
      duration: 2,
      iconPath: 'assets/status/aria_tossica.png',
      zoomIconPath: 'assets/status/hd/aria_tossica.jpg',
      planetParams: {
        earth: { hpPct: 2, minDmg: 2 }
      },
      turnEffects: [
        { type: 'pure_damage_pct_planet', fallbackHpPct: 2, fallbackMinDmg: 2 }
      ],
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { hpPct: 2, minDmg: 2 };
        return 'Ad ogni turno infligge danno puro pari al ' + params.hpPct + '% della Vita massima (minimo ' + params.minDmg + ' punti Vita). Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    effervescenza: {
      id: 'effervescenza',
      name: 'Effervescenza',
      type: 'passive',
      duration: 6,
      blocksEffervescent: true,
      iconPath: 'assets/status/effervescenza.png',
      zoomIconPath: 'assets/status/hd/effervescenza.jpg',
      description: 'Finché questo status è attivo non puoi assumere altre sostanze effervescenti.'
    },
    equipaggiamento_disciolto: {
      id: 'equipaggiamento_disciolto',
      name: 'Equipaggiamento Disciolto',
      type: 'trigger',
      duration: 1,
      iconPath: 'assets/status/equipaggiamento_disciolto.png',
      zoomIconPath: 'assets/status/hd/equipaggiamento_disciolto.jpg',
      turnEffects: [
        { type: 'equip_corrosion', helmetLoss: 5, suitMin: 3, suitMax: 6, rifleMin: 5, rifleMax: 10, rifleRecoil: 2 }
      ],
      description: 'Ad ogni turno si subisce un deterioramento della durabilità degli equipaggiamenti. Per il Casco (-5) o la Tuta (da -3 a -6) o il Fucile (da -5 a -10) con uguale probabilità di subire tale perdita; il Fucile subisce sempre un contraccolpo (-2).'
    },
    fumarie_di_vapore: {
      id: 'fumarie_di_vapore',
      name: 'Fumarie di Vapore',
      type: 'passive',
      duration: 2,
      iconPath: 'assets/status/fumarie_di_vapore.png',
      zoomIconPath: 'assets/status/hd/fumarie_di_vapore.jpg',
      missBonusPermille: 330,
      description: 'Finché questo status è attivo aumenta la probabilità di missare un colpo del 33%.'
    },
    geomagnetismo: {
      id: 'geomagnetismo',
      name: 'Geomagnetismo',
      type: 'passive',
      duration: 2,
      iconPath: 'assets/status/geomagnetismo.png',
      zoomIconPath: 'assets/status/hd/geomagnetismo.jpg',
      planetParams: {
        earth: { shieldPenalty: 2, blockedMinWeight: 10 },
        moon: { shieldPenalty: 2, blockedMinWeight: 10 }
      },
      passiveMods: {
        shieldPenaltyFlatFromPlanet: true,
        blockItemMinWeightFromPlanet: true
      },
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { shieldPenalty: 2, blockedMinWeight: 10 };
        return 'Finché questo status è attivo non è possibile usare gli oggetti con peso >= ' + params.blockedMinWeight + ' pt. e riduce il ripristino di 🛡️ di ' + params.shieldPenalty + ' punti. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    instabilita_molecolare: {
      id: 'instabilita_molecolare',
      name: 'Instabilità Molecolare',
      type: 'passive',
      duration: 1,
      iconPath: 'assets/status/instabilita_molecolare.png',
      zoomIconPath: 'assets/status/hd/instabilita_molecolare.jpg',
      planetParams: {
        earth: { minPenalty: 4, maxPenalty: 6 },
        moon: { minPenalty: 4, maxPenalty: 6 }
      },
      passiveMods: {
        healPenaltyRangeFromPlanet: true,
        shieldPenaltyRangeFromPlanet: true
      },
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { minPenalty: 4, maxPenalty: 6 };
        return 'Finché questo status è attivo, ad ogni tentativo di ripristino di ❤️ e 🛡️ riduce di un valore casuale tra ' + params.minPenalty + ' e ' + params.maxPenalty + ' punti tale ripristino. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    interferenza_radio: {
      id: 'interferenza_radio',
      name: 'Interferenza Radio',
      type: 'trigger',
      duration: 3,
      iconPath: 'assets/status/interferenza_radio.png',
      zoomIconPath: 'assets/status/hd/interferenza_radio.jpg',
      planetParams: {
        earth: { shieldLoss: 2 },
        moon: { shieldLoss: 2 }
      },
      turnEffects: [
        { type: 'shield_loss_planet', fallbackLoss: 2 }
      ],
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'earth']) || { shieldLoss: 2 };
        return 'Ad ogni turno perdi ' + params.shieldLoss + ' punti 🛡️. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    lustrascarpe: {
      id: 'lustrascarpe',
      name: 'Lustrascarpe',
      type: 'passive',
      duration: 99,
      freeLocationBootsCost: true,
      iconPath: 'assets/status/lustrascarpe.png',
      zoomIconPath: 'assets/status/hd/lustrascarpe.jpg',
      description: 'Finché questo status è attivo, al prossimo ingresso in una location con costo in {{dd}} degli Stivali non ricevi alcun deterioramento degli Stivali.'
    },
    pallone_sonda_aerostatico: {
      id: 'pallone_sonda_aerostatico',
      name: 'Pallone Sonda Aerostatico',
      type: 'expiry',
      duration: 20,
      captureMeta: 'weather_zone',
      expiryEffect: { type: 'weather_report_modal' },
      iconPath: 'assets/status/pallone_sonda_aerostatico.png',
      zoomIconPath: 'assets/status/hd/pallone_sonda_aerostatico.jpg',
      description: 'Alla scadenza apre il Riepilogo Meteo relativo alla zona di attivazione, archiviando i dati per consultazione futura nel Centro Meteorologico.'
    },
    riposato: {
      id: 'riposato',
      name: 'Riposato',
      type: 'expiry',
      duration: 9999,
      iconPath: 'assets/status/riposato.png',
      zoomIconPath: 'assets/status/hd/riposato.jpg',
      healPct: 35,
      expiryEffect: { type: 'heal_pct', pct: 35 },
      description: 'Alla scadenza ripristina il 35% della Vita massima.'
    },
    spray_ristorativo: {
      id: 'spray_ristorativo',
      name: 'Spray Ristorativo',
      type: 'trigger',
      duration: 9,
      iconPath: 'assets/status/spray_ristorativo.png',
      zoomIconPath: 'assets/status/hd/spray_ristorativo.jpg',
      missBonusPermille: 20,
      turnEffects: [
        { type: 'repair_equipped_slots', slots: ['helmet', 'suit', 'rifle'], min: 1, max: 2 },
        { type: 'turn_miss_bonus', permille: 20 }
      ],
      description: 'Ad ogni turno ripristina da 1 a 2 {{dd}} al Casco, da 1 a 2 {{dd}} alla Tuta e da 1 a 2 {{dd}} al Fucile. Aumenta la probabilità di missare un colpo del 2% per il turno in corso.'
    },
    universo_stellato: {
      id: 'universo_stellato',
      name: 'Universo Stellato',
      type: 'trigger',
      duration: 4,
      iconPath: 'assets/status/universo_stellato.png',
      zoomIconPath: 'assets/status/hd/universo_stellato.jpg',
      planetParams: {
        moon: { repairAmount: 3 }
      },
      turnEffects: [
        { type: 'repair_equipped_slots_planet', slots: ['helmet', 'suit'], fallbackAmount: 3 }
      ],
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'moon']) || this.planetParams.moon || { repairAmount: 3 };
        return 'Ad ogni turno ripristina la {{dd}} di Casco e Tuta di ' + params.repairAmount + ' punti. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    influenza_lunare: {
      id: 'influenza_lunare',
      name: 'Influenza Lunare',
      type: 'passive',
      duration: 4,
      iconPath: 'assets/status/influenza_lunare.png',
      zoomIconPath: 'assets/status/hd/influenza_lunare.jpg',
      passiveMods: {
        shieldBonusFlat: 4
      },
      description: 'Finché questo status è attivo il ripristino di 🛡️ è aumentato di 4 punti.'
    },
    stella_cometa_lontana: {
      id: 'stella_cometa_lontana',
      name: 'Stella Cometa Lontana',
      type: 'expiry',
      duration: 6,
      iconPath: 'assets/status/stella_cometa_lontana.png',
      zoomIconPath: 'assets/status/hd/stella_cometa_lontana.jpg',
      planetParams: {
        moon: { shieldAmount: 14 }
      },
      expiryEffect: { type: 'shield_flat_planet', fallbackAmount: 14 },
      getDescription: function (planetId) {
        var params = (this.planetParams && this.planetParams[planetId || 'moon']) || this.planetParams.moon || { shieldAmount: 14 };
        return 'Alla scadenza ripristina ' + params.shieldAmount + ' punti 🛡️. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    nemico_individuato: {
      id: 'nemico_individuato',
      name: 'Nemico Individuato',
      type: 'expiry',
      duration: 3,
      sourceCategory: 'mutant',
      sourceAlienId: 'finder',
      iconPath: 'assets/status/nemico_individuato.png',
      zoomIconPath: 'assets/status/hd/nemico_individuato.jpg',
      planetParams: {
        earth: {
          3: { min: 1, max: 3 },
          4: { min: 3, max: 5 },
          default: { min: 1, max: 3 }
        }
      },
      expiryEffect: { type: 'add_creeps_planet', ignoreReasons: ['death', 'escape', 'complete'] },
      getDescription: function (planetId, difficulty) {
        var pid = planetId || 'earth';
        var pCfg = (this.planetParams && this.planetParams[pid]) || this.planetParams.earth;
        var diff = difficulty !== undefined && difficulty !== null
          ? S.toInt(difficulty, 0)
          : (S.state && S.state.mission && S.state.mission.active ? S.toInt(S.state.mission.selectedDifficulty, 0) : 0);
        if (diff > 0 && pCfg[diff]) {
          var r = pCfg[diff];
          return 'Alla scadenza aggiunge da ' + r.min + ' a ' + r.max + ' alieni da affrontare alla missione corrente. Se non si è in missione non succede nulla. Valore legato al corpo celeste in cui ci si trova.';
        }
        return 'Alla scadenza aggiunge da ' + pCfg[3].min + ' a ' + pCfg[3].max + ' alieni (Difficoltà 3) o da ' + pCfg[4].min + ' a ' + pCfg[4].max + ' alieni (Difficoltà 4) da affrontare alla missione corrente. Se non si è in missione non succede nulla. Valore legato al corpo celeste in cui ci si trova.';
      }
    },
    fuoco_di_copertura_laterale: {
      id: 'fuoco_di_copertura_laterale',
      name: 'Fuoco di copertura laterale',
      type: 'trigger',
      duration: 3,
      sourceCategory: 'mutant',
      sourceAlienId: 'hunter',
      iconPath: 'assets/status/fuoco_di_copertura_laterale.png',
      zoomIconPath: 'assets/status/hd/fuoco_di_copertura_laterale.jpg',
      turnEffects: [
        { type: 'pure_damage_if_no_shield', damage: 1 }
      ],
      description: 'Ad ogni turno perdi 1 punto ❤️ se non possiedi alcun punto 🛡️.'
    },
    agganciato: {
      id: 'agganciato',
      name: 'Agganciato',
      type: 'passive',
      duration: 5,
      sourceCategory: 'mutant',
      sourceAlienId: 'hunter',
      iconPath: 'assets/status/agganciato.png',
      zoomIconPath: 'assets/status/hd/agganciato.jpg',
      pureDamageOnItemUse: 10,
      description: 'Finché questo status è attivo, dopo aver utilizzato un qualsiasi oggetto e applicato i suoi effetti, se questo status è ancora attivo subisci 10 danni puri.'
    },
    odore_di_zolfo: {
      id: 'odore_di_zolfo',
      name: 'Odore di Zolfo',
      type: 'passive',
      duration: 6,
      sourceCategory: 'mutant',
      sourceAlienId: 'hunter',
      iconPath: 'assets/status/odore_di_zolfo.png',
      zoomIconPath: 'assets/status/hd/odore_di_zolfo.jpg',
      missBonusPermille: 60,
      mutantSpawnBonusPct: 6,
      description: 'Finché questo status è attivo aumenta la probabilità di spawnare alieni mutati del 6% per ciascuno e aumenta la probabilità di missare un colpo del 6%.'
    },
    orione_leviatano: {
      id: 'orione_leviatano',
      name: 'Il Leviatano proviene da Orione',
      type: 'expiry',
      duration: 3,
      sourceCategory: 'boss',
      sourceBossCode: 'BOSS_001',
      sourceBossName: 'Leviatano',
      sourceAlienId: 'boss_leviathan_1',
      sourceTriggerSlot: 'A',
      iconPath: 'assets/status/orione_leviatano.png',
      zoomIconPath: 'assets/status/hd/orione_leviatano.jpg',
      expiryEffect: { type: 'normal_damage', damage: 12, ignoreReasons: ['out_of_mission'] },
      description: 'Alla scadenza subisci 12 danni.'
    },
    cunicoli_leviatano: {
      id: 'cunicoli_leviatano',
      name: 'Cunicoli profondi del Leviatano',
      type: 'passive',
      duration: 1,
      sourceCategory: 'boss',
      sourceBossCode: 'BOSS_001',
      sourceBossName: 'Leviatano',
      sourceAlienId: 'boss_leviathan_1',
      sourceTriggerSlot: 'B',
      iconPath: 'assets/status/cunicoli_leviatano.png',
      zoomIconPath: 'assets/status/hd/cunicoli_leviatano.jpg',
      missBonusPermille: 750,
      description: 'Finché questo status è attivo aumenta la probabilità di missare un colpo del 75%.'
    },
    movimento_leviatano: {
      id: 'movimento_leviatano',
      name: 'Il Leviatano sa come muoversi',
      type: 'passive',
      duration: 5,
      sourceCategory: 'boss',
      sourceBossCode: 'BOSS_001',
      sourceBossName: 'Leviatano',
      sourceAlienId: 'boss_leviathan_1',
      sourceTriggerSlot: 'C',
      iconPath: 'assets/status/movimento_leviatano.png',
      zoomIconPath: 'assets/status/hd/movimento_leviatano.jpg',
      bossAttackRangeBonus: 2,
      bossImmuneGrenades: true,
      description: 'Finché questo status è attivo aumenta di 2 punti il range di attacco del Leviatano e diventa immune agli effetti di qualsiasi granata.'
    },
    chiamata_leviatano: {
      id: 'chiamata_leviatano',
      name: 'Chiamata del Leviatano',
      type: 'expiry',
      duration: 3,
      sourceCategory: 'boss',
      sourceBossCode: 'BOSS_001',
      sourceBossName: 'Leviatano',
      sourceAlienId: 'boss_leviathan_2',
      sourceTriggerSlot: 'D',
      iconPath: 'assets/status/chiamata_leviatano.png',
      zoomIconPath: 'assets/status/hd/chiamata_leviatano.jpg',
      expiryEffect: { type: 'boss_retreat_summon_creeps', bossCode: 'BOSS_001', spaces: 2, creeps: 2, ignoreReasons: ['out_of_mission'] },
      description: 'Alla scadenza indietreggia di 2 spazi nella coda alieni e crea 2 Creep di fronte a lui.'
    },
    squame_leviatano: {
      id: 'squame_leviatano',
      name: 'Squame del Leviatano',
      type: 'trigger',
      duration: 2,
      sourceCategory: 'boss',
      sourceBossCode: 'BOSS_001',
      sourceBossName: 'Leviatano',
      sourceAlienId: 'boss_leviathan_3',
      sourceTriggerSlot: 'E',
      iconPath: 'assets/status/squame_leviatano.png',
      zoomIconPath: 'assets/status/hd/squame_leviatano.jpg',
      turnEffects: [{ type: 'boss_restore_shield', bossCode: 'BOSS_001', amount: 1 }],
      description: 'Ad ogni turno il Leviatano ripristina 1 punto 🛡️.'
    }
  };
})();
