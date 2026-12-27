// js/config.js
(function () {
  'use strict';

  window.Survival = window.Survival || {};

  window.Survival.SAVE_VERSION = 2;
  window.Survival.SAVE_MIN_VERSION = 2;
  window.Survival.SAVE_MAGIC = 'SOS';
  window.Survival.SAVE_SEPARATOR = '_';
  window.Survival.MAX_LEVEL = 30;
  window.Survival.GLOBAL_SCORE_TARGET = 10;
  window.Survival.DEFAULT_HELMET_VISION = 3;
  window.Survival.ALIEN_QUEUE_BASE_HORIZON = 10;
  window.Survival.MUTANT_SAFE_TURNS = 9;
  window.Survival.MUTANT_EXP_EVERY = 6;
  window.Survival.MUTANT_EXP_BONUS = 3;

  window.Survival.COOLDOWN_TARGETS = {
    regen: 120,
    supply: 240
  };

  window.Survival.WAREHOUSE_SERVICE_DURATION_SEC = 1800;

  window.Survival.PASSIVE_HEAL_CONFIG = {
    intervalSec: 30,
    hpPerTick: 1
  };

  window.Survival.BACKPACK_DEFAULT_WEIGHT = 300;
  window.Survival.CARGO_DEFAULT_WEIGHT = 400;
  window.Survival.CARGO_UPGRADE_STEP = 100;
  window.Survival.WEIGHT_SCALE = 10;
  window.Survival.AMMO_WEIGHT = 0.2;

  window.Survival.UI_ICONS = {
    durability: 'assets/ui/durability.png',
    ammoDefault: 'assets/ammo/grey.png',
    credits: 'assets/ui/credits.png'
  };

  window.Survival.DEFAULT_AMMO_COLOR = 'grey';
  window.Survival.AMMO_COLORS = [
    'white', 'yellow', 'blue', 'green', 'fuchsia', 'orange', 'grey',
    'black', 'pink', 'teal', 'cyan', 'red', 'purple'
  ];
  window.Survival.AMMO_TYPES = {
    white:   { id: 'white',   name: 'White',   iconPath: 'assets/ammo/white.png' },
    yellow:  { id: 'yellow',  name: 'Yellow',  iconPath: 'assets/ammo/yellow.png' },
    blue:    { id: 'blue',    name: 'Blue',    iconPath: 'assets/ammo/blue.png' },
    green:   { id: 'green',   name: 'Green',   iconPath: 'assets/ammo/green.png' },
    fuchsia: { id: 'fuchsia', name: 'Fuchsia', iconPath: 'assets/ammo/fuchsia.png' },
    orange:  { id: 'orange',  name: 'Orange',  iconPath: 'assets/ammo/orange.png' },
    grey:    { id: 'grey',    name: 'Grey',    iconPath: 'assets/ammo/grey.png' },
    black:   { id: 'black',   name: 'Black',   iconPath: 'assets/ammo/black.png' },
    pink:    { id: 'pink',    name: 'Pink',    iconPath: 'assets/ammo/pink.png' },
    teal:    { id: 'teal',    name: 'Teal',    iconPath: 'assets/ammo/teal.png' },
    cyan:    { id: 'cyan',    name: 'Cyan',    iconPath: 'assets/ammo/cyan.png' },
    red:     { id: 'red',     name: 'Red',     iconPath: 'assets/ammo/red.png' },
    purple:  { id: 'purple',  name: 'Purple',  iconPath: 'assets/ammo/purple.png' }
  };

  window.Survival.CARGO_UPGRADE_COSTS = [200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 107800];

  window.Survival.MAX_STATUS_SLOTS = 10;

  window.Survival.STATUS_TYPES = {
    expiry: { id: 'expiry', icon: '🈯', label: 'Scadenza' },
    trigger: { id: 'trigger', icon: '🈷️', label: 'Trigger' },
    passive: { id: 'passive', icon: '🈂️', label: 'Passivo' }
  };

  window.Survival.SUPPLY_CAPSULE_CONFIG = {
    ammoMin: 25,
    ammoMax: 40,
    bonusPool: [
      { id: 'snack_70g', weight: 60 },
      { id: 'fluido_energizzante', weight: 30 },
      { id: 'medikit', weight: 10 }
    ]
  };

  window.Survival.COMBAT_RULES = {
    expPerAlien: 1,
    missChancePermille: 83,
    escapeRollTarget: 18,
    escapeExpLossPct: 20,
    deathExpLossPct: 70,
    deathCreditsLossPct: 50,
    deathRespawnHp: 5,
    deathRespawnShield: 0
  };

  window.Survival.ICONS = {
    tabs: {
      map: '🗺️',
      mission: '🎯',
      ship: '🚀',
      options: '⚙️'
    },
    stats: {
      exp: '⭐',
      hp: '❤️',
      shield: '🛡️',
      credits: '💳',
      liquids: '⚗️',
      organics: '⚫',
      weight: '🟢',
      clues: '🔍',
      turns: '⌛',
      planet: '🌍',
      passepartout: '🫆'
    },
    equip: {
      helmet: '👩‍🚀',
      suit: '🥋',
      boots: '👣',
      rifle: '🔫'
    },
    items: {
      snack_70g: '🍪',
      medikit: '💊',
      fluido_energizzante: '⚡',
      caricatore: '📦',
      chip_identita: '🪪',
      pallone_sonda_aerostatico: '🎈',
      repair_specific: '🔧',
      repair_universal: '🧰',
      book: '📖'
    },
    modules: {
      regen: '🧬',
      supply: '🪂',
      backpack: '🎒',
      cargo: '📦',
      equip: '👤',
      controls: '🎛️',
      upgrades: '🔬',
      library: '📚',
      recap: '📊',
      status: '⛩️',
      combat: '🔫',
      mechanic: '👨‍🔧',
      weatherCenter: '🏬',
      warehouse: '🏣',
      compounder: '🎋',
      save: '💾'
    }
  };

  window.Survival.LEVEL_THRESHOLDS = [
    { level: 1, nextExp: 15, maxHp: 10, maxShield: 5 },
    { level: 2, nextExp: 40, maxHp: 20, maxShield: 10 },
    { level: 3, nextExp: 85, maxHp: 30, maxShield: 15 },
    { level: 4, nextExp: 160, maxHp: 40, maxShield: 20 },
    { level: 5, nextExp: 300, maxHp: 50, maxShield: 25 },
    { level: 6, nextExp: 550, maxHp: 58, maxShield: 33 },
    { level: 7, nextExp: 950, maxHp: 66, maxShield: 41 },
    { level: 8, nextExp: 1600, maxHp: 74, maxShield: 49 },
    { level: 9, nextExp: 2700, maxHp: 82, maxShield: 57 },
    { level: 10, nextExp: 4500, maxHp: 90, maxShield: 65 },
    { level: 11, nextExp: 7500, maxHp: 97, maxShield: 75 },
    { level: 12, nextExp: 12500, maxHp: 104, maxShield: 85 },
    { level: 13, nextExp: 21000, maxHp: 111, maxShield: 95 },
    { level: 14, nextExp: 35000, maxHp: 118, maxShield: 105 },
    { level: 15, nextExp: 60000, maxHp: 125, maxShield: 115 },
    { level: 16, nextExp: 120000, maxHp: 131, maxShield: 129 },
    { level: 17, nextExp: 250000, maxHp: 137, maxShield: 143 },
    { level: 18, nextExp: 550000, maxHp: 143, maxShield: 157 },
    { level: 19, nextExp: 1200000, maxHp: 149, maxShield: 171 },
    { level: 20, nextExp: 2800000, maxHp: 155, maxShield: 185 },
    { level: 21, nextExp: 6500000, maxHp: 160, maxShield: 200 },
    { level: 22, nextExp: 15000000, maxHp: 165, maxShield: 215 },
    { level: 23, nextExp: 35000000, maxHp: 170, maxShield: 230 },
    { level: 24, nextExp: 85000000, maxHp: 175, maxShield: 245 },
    { level: 25, nextExp: 200000000, maxHp: 180, maxShield: 260 },
    { level: 26, nextExp: 450000000, maxHp: 184, maxShield: 278 },
    { level: 27, nextExp: 1000000000, maxHp: 188, maxShield: 296 },
    { level: 28, nextExp: 2200000000, maxHp: 192, maxShield: 314 },
    { level: 29, nextExp: 5000000000, maxHp: 196, maxShield: 332 },
    { level: 30, nextExp: null, maxHp: 200, maxShield: 350 }
  ];

  window.Survival.EQUIP_SLOTS = {
    helmet: {
      id: 'helmet',
      icon: '👩‍🚀',
      label: 'Casco Spaziale',
      role: 'vs Meteo',
      cssClass: 'equip-helmet',
      colorHex: '#f5c542'
    },
    suit: {
      id: 'suit',
      icon: '🥋',
      label: 'Tuta Spaziale',
      role: 'vs Danni',
      cssClass: 'equip-suit',
      colorHex: '#7eeeff'
    },
    boots: {
      id: 'boots',
      icon: '👣',
      label: 'Stivali Spaziali',
      role: 'Esplorazione Pianeta',
      cssClass: 'equip-boots',
      colorHex: '#b86bff'
    },
    rifle: {
      id: 'rifle',
      icon: '🔫',
      label: 'Fucile Spaziale',
      role: 'vs Alieni Mutati',
      cssClass: 'equip-rifle',
      colorHex: '#090d14'
    }
  };

  window.Survival.EQUIP_MODELS = {
    helmet_simple: {
      id: 'helmet_simple',
      name: 'Casco Spaziale Semplice',
      slot: 'helmet',
      tier: 'simple',
      score: 1,
      visionRange: 5,
      maxDd: 50,
      sellPrice: 25,
      description: 'Casco standard di bordo contro le anomalie meteorologiche.'
    },
    suit_simple: {
      id: 'suit_simple',
      name: 'Tuta Spaziale Semplice',
      slot: 'suit',
      tier: 'simple',
      score: 1,
      maxDd: 100,
      sellPrice: 30,
      description: 'Riduce di 1 fisso i danni subiti in missione.'
    },
    boots_simple: {
      id: 'boots_simple',
      name: 'Stivali Spaziali Semplici',
      slot: 'boots',
      tier: 'simple',
      score: 1,
      maxDd: 15,
      sellPrice: 20,
      description: 'Calzature base per muoversi tra le location del pianeta.'
    },
    rifle_simple: {
      id: 'rifle_simple',
      name: 'Fucile Spaziale Semplice',
      slot: 'rifle',
      tier: 'simple',
      score: 1,
      maxTargets: 1,
      range: 5,
      maxDd: 25,
      sellPrice: 35,
      description: 'Arma standard in dotazione contro la fauna ostile.'
    },
    helmet_advanced: {
      id: 'helmet_advanced',
      name: 'Casco Spaziale Avanzato',
      slot: 'helmet',
      tier: 'advanced',
      score: 2,
      visionRange: 6,
      maxDd: 80,
      sellPrice: 70,
      description: 'Schermatura potenziata per resistere a eventi meteo severi.'
    },
    suit_advanced: {
      id: 'suit_advanced',
      name: 'Tuta Spaziale Avanzata',
      slot: 'suit',
      tier: 'advanced',
      score: 2,
      maxDd: 150,
      sellPrice: 80,
      description: 'Riduce di 2 fissi i danni subiti in missione.'
    },
    boots_advanced: {
      id: 'boots_advanced',
      name: 'Stivali Spaziali Avanzati',
      slot: 'boots',
      tier: 'advanced',
      score: 2,
      maxDd: 25,
      sellPrice: 60,
      description: 'Suole rinforzate ad alta durata per lunghe esplorazioni.'
    },
    rifle_advanced: {
      id: 'rifle_advanced',
      name: 'Fucile Spaziale Avanzato',
      slot: 'rifle',
      tier: 'advanced',
      score: 2,
      maxTargets: 2,
      range: 6,
      maxDd: 60,
      sellPrice: 90,
      description: 'Potenza di fuoco maggiorata efficace contro Alieni Mutati.'
    }
  };

  var ITEMS = {
    snack_70g: {
      id: 'snack_70g',
      icon: '',
      iconPath: 'assets/items/snack_70g.png',
      name: 'Snack 70g',
      category: 'consumable',
      weight: 2,
      description: 'Ripristina da 4 a 6 punti ❤️.',
      effect: { type: 'heal_range', min: 4, max: 6 }
    },
    snack_300g: {
      id: 'snack_300g',
      icon: '',
      iconPath: 'assets/items/snack_300g.png',
      name: 'Snack 300g',
      category: 'consumable',
      weight: 7.2,
      description: 'Ripristina da 15 a 21 punti ❤️.',
      effect: { type: 'heal_range', min: 15, max: 21 }
    },
    medikit: {
      id: 'medikit',
      icon: '',
      iconPath: 'assets/items/medikit.png',
      name: 'Medikit',
      category: 'consumable',
      weight: 17.5,
      description: 'Ripristina il 75% della ❤️ massima e purifica tutti gli ⛩️ attuali.',
      effect: { type: 'heal_pct', value: 75, cleanseAllStatuses: true }
    },
    fluido_energizzante: {
      id: 'fluido_energizzante',
      icon: '',
      iconPath: 'assets/items/fluido_energizzante.png',
      name: 'Fluido Energizzante 50ml',
      category: 'consumable',
      weight: 2.5,
      description: 'Ripristina da 7 a 12 punti 🛡️.',
      effect: { type: 'shield_range', min: 7, max: 12 }
    },
    bombola_decontaminante: {
      id: 'bombola_decontaminante',
      icon: '🧯',
      name: 'Bombola ad aria decontaminante',
      category: 'consumable',
      weight: 0.7,
      description: 'Purifica 2 dei tuoi ⛩️ attuali in maniera casuale. Ripristina 1 punto ❤️.',
      effect: { type: 'cleanse_random_and_heal', count: 2, value: 1 }
    },
    caricatore: {
      id: 'caricatore',
      icon: '📦',
      name: 'Caricatore',
      category: 'ammo',
      weight: 18,
      description: 'Fornisce da 15 a 25 Munizioni.',
      effect: { type: 'add_ammo_range', min: 15, max: 25 }
    },
    chip_identita: {
      id: 'chip_identita',
      icon: '🪪',
      name: 'Chip Cambio Identità',
      category: 'special',
      weight: 0,
      description: 'Consente di modificare il nome del personaggio.',
      effect: { type: 'rename_token' }
    },
    pallone_sonda_aerostatico: {
      id: 'pallone_sonda_aerostatico',
      icon: '🎈',
      name: 'Pallone Sonda Aerostatico',
      category: 'tool',
      weight: 10,
      description: 'Applica lo status {{status:pallone_sonda_aerostatico}}. Alla scadenza fornisce il Riepilogo Meteo della zona.',
      effect: { type: 'apply_status', statusId: 'pallone_sonda_aerostatico' }
    },
    sciroppo_500ml: {
      id: 'sciroppo_500ml',
      icon: '',
      iconPath: 'assets/items/sciroppo_500ml.png',
      name: 'Sciroppo 500ml',
      category: 'consumable',
      weight: 5,
      description: 'Purifica tutti gli ⛩️ attuali.',
      effect: { type: 'cleanse_all' }
    },
    spray_al_carbonio: {
      id: 'spray_al_carbonio',
      icon: '',
      iconPath: 'assets/items/spray_al_carbonio.png',
      name: 'Spray al Carbonio',
      category: 'consumable',
      weight: 3.7,
      description: 'Quando applicato permette di ricostituire nel tempo la {{dd}} del proprio equipaggiamento. Ottieni lo status {{status:spray_ristorativo}}.',
      effect: { type: 'apply_status', statusId: 'spray_ristorativo' }
    },
    passepartout_digitale: {
      id: 'passepartout_digitale',
      icon: '🫆',
      name: 'Passepartout Digitale',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 100 punti Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 100 }
    },
    sette_clapp_350ml: {
      id: 'sette_clapp_350ml',
      icon: '',
      iconPath: 'assets/items/sette_clapp_350ml.png',
      name: '7Clap al Vetro 350ml',
      category: 'consumable',
      weight: 3,
      effervescent: true,
      description: 'Ripristina dal 10% al 15% della ❤️ massima e 1 punto 🛡️. Ottieni lo status {{status:effervescenza}}.',
      effect: { type: 'heal_pct_range_and_shield', minPct: 10, maxPct: 15, shield: 1, applyStatusId: 'effervescenza' }
    }
  };

  (function registerRepairItems() {
    var repairTargets = [
      { key: 'helmet', label: 'Casco', toTarget: 'al Casco' },
      { key: 'suit', label: 'Tuta', toTarget: 'alla Tuta' },
      { key: 'boots', label: 'Stivali', toTarget: 'agli Stivali' },
      { key: 'rifle', label: 'Fucile', toTarget: 'al Fucile' },
      { key: 'any', label: 'Universale', toTarget: 'su qualsiasi equipaggiamento' }
    ];

    var repairClasses = [
      { code: 'c', label: 'C', weight: 8, value: 25, bootsValue: 3, full: false },
      { code: 'b', label: 'B', weight: 15, value: 45, bootsValue: 6, full: false },
      { code: 'a', label: 'A', weight: 25, value: 75, bootsValue: 9, full: false },
      { code: 's', label: 'S', weight: 40, value: null, bootsValue: null, full: true }
    ];

    var i, j, target, cls, itemId, desc;
    for (i = 0; i < repairTargets.length; i += 1) {
      target = repairTargets[i];
      for (j = 0; j < repairClasses.length; j += 1) {
        cls = repairClasses[j];
        itemId = 'rep_' + target.key + '_' + cls.code;

        if (cls.full) {
          desc = target.key === 'any'
            ? 'Ripristina al 100% la {{dd}} di qualsiasi equipaggiamento.'
            : 'Ripristina al 100% la {{dd}} ' + target.toTarget + '.';
        } else if (target.key === 'boots') {
          desc = 'Ripristina +' + cls.bootsValue + ' {{dd}} agli Stivali.';
        } else if (target.key === 'any') {
          desc = 'Ripristina +' + cls.value + ' {{dd}} (+' + cls.bootsValue + ' agli Stivali) su qualsiasi equipaggiamento.';
        } else {
          desc = 'Ripristina +' + cls.value + ' {{dd}} ' + target.toTarget + '.';
        }

        ITEMS[itemId] = {
          id: itemId,
          icon: target.key === 'any' ? '🧰' : '🔧',
          name: 'Riparatore ' + target.label + ' Classe ' + cls.label,
          category: 'repair',
          weight: cls.weight,
          description: desc,
          effect: cls.full
            ? { type: 'repair_full', targetSlot: target.key }
            : {
                type: 'repair',
                targetSlot: target.key,
                value: target.key === 'boots' ? cls.bootsValue : cls.value,
                bootsValue: cls.bootsValue
              }
        };
      }
    }
  })();

  window.Survival.ITEMS = ITEMS;

  window.Survival.WEATHER_ORDER = [
    'cielo_limpido',
    'pulsazioni_radio_intermittenti',
    'pioggia_acida',
    'tempesta_geomagnetica'
  ];

  window.Survival.WEATHERS = {
    cielo_limpido: {
      id: 'cielo_limpido',
      name: 'Cielo Limpido',
      erosionValue: 0,
      erosionChancePct: 0,
      missChancePct: 0,
      expBonus: 0,
      expBonusChancePct: 0,
      bannedItemsByPlanet: { earth: [] },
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
      bannedItemsByPlanet: { earth: ['sciroppo_500ml', 'spray_al_carbonio'] },
      researchDifficulty: 30,
      researchCooldownMin: 60,
      researchReward: {
        credits: 9000,
        liquids: 50,
        items: [
          { id: 'sette_clapp_350ml', qty: 50 },
          { id: 'bombola_decontaminante', qty: 100 },
          { id: 'rep_rifle_c', qty: 30 },
          { id: 'spray_al_carbonio', qty: 20 },
          { id: 'passepartout_digitale', qty: 1 }
        ],
        unlocks: []
      }
    }
  };

  window.Survival.COMPOUNDER_RECIPES = {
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

  window.Survival.ALIENS = {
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
      triggers: [
        { slot: 'A', range: 2, chance: 33, statusId: 'fuoco_di_copertura_laterale' },
        { slot: 'B', range: 3, chance: 5, statusId: 'agganciato' },
        { slot: 'C', range: 4, chance: 25, statusId: 'odore_di_zolfo' }
      ],
      description: 'Cacciatore mutato armato: attacca da range 2 e applica status pericolosi a distanza.'
    }
  };

  window.Survival.PLANETS = {
    earth: {
      id: 'earth',
      name: 'Terra',
      subtitle: 'Settore Orbitale Alpha-01',
      description: 'Pianeta madre contaminato da frammenti alieni. Punto di partenza della spedizione.',
      warehouseMaxWeight: 500,
      erosionBonus: 1,
      mutantDamageBonus: 1,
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
      locations: [
        {
          id: 'locanda',
          icon: '🗣️',
          name: 'Locanda Intergalattica',
          enterCostDd: 0,
          description: 'Ci sono spesso persone del posto con cui parlare.'
        },
        {
          id: 'pompa_rifornimento',
          icon: '⛽',
          name: 'Pompa di Rifornimento',
          enterCostDd: 2,
          unlockFlag: 'earth_fuel_pump_unlocked',
          description: 'Stazione di rifornimento planetaria.'
        },
        {
          id: 'meccanico_spaziale',
          icon: '👨‍🔧',
          name: 'Meccanico Spaziale',
          enterCostDd: 5,
          description: 'Consente di preparare la Nave Spaziale per i viaggi interplanetari verso nuovi pianeti e satelliti.'
        },
        {
          id: 'centro_ricerca_meteo',
          icon: '🏬',
          name: 'Centro Meteorologico',
          enterCostDd: 1,
          description: 'Centro di studio dei fenomeni Meteorologici.'
        },
        {
          id: 'magazzino',
          icon: '🏣',
          name: 'Magazzino',
          enterCostDd: 1,
          serviceCostPassepartout: 1,
          description: 'Deposito planetario (500 pt. su Terra) per stoccare oggetti e munizioni. Richiede 1 🫆 per accedere al servizio.'
        },
        {
          id: 'casa_di_robert',
          icon: '🏠',
          name: 'Casa di Robert',
          enterCostDd: 3,
          unlockBookId: 'segreti_degli_snack_2',
          description: 'Una strana casa con il tetto dalla forma a L.'
        },
        {
          id: 'compounder',
          icon: '🎋',
          name: 'Compounder',
          enterCostDd: 3,
          serviceCostPassepartout: 1,
          unlockFlag: 'earth_compounder_unlocked',
          description: 'Raccoglitore di ricette planetario. Richiede 1 🫆 per accedere al servizio.'
        },
        {
          id: 'lustrascarpe',
          iconPath: 'assets/ui/lustrascarpe.png',
          name: 'Lustrascarpe',
          enterCostDd: 0,
          serviceCostCredits: 300,
          description: 'Lucidatura per i tuoi stivali: per pochi crediti farai un figurone con i tuoi stivali!'
        }
      ],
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
            { kind: 'item', id: 'caricatore', chance: 35, qty: 1 },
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
            { kind: 'item', id: 'caricatore', chance: 35, qty: 1 },
            { kind: 'item', id: 'fluido_energizzante', chance: 70, qty: 3, clueCost: 30 },
            { kind: 'item', id: 'medikit', chance: 25, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'sette_clapp_350ml', chance: 7, qty: 3, clueCost: 30 },
            { kind: 'item', id: 'bombola_decontaminante', chance: 25, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'spray_al_carbonio', chance: 20, qty: 2, clueCost: 30 },
            { kind: 'item', id: 'rep_helmet_c', chance: 35, qty: 2, clueCost: 30 },
            { kind: 'item', id: 'rep_suit_c', chance: 50, qty: 4, clueCost: 30 },
            { kind: 'item', id: 'rep_rifle_c', chance: 50, qty: 3, clueCost: 30 },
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
          aliensMax: 180,
          enemyDamage: 3,
          creditsReward: 400,
          organicsMin: 125,
          organicsMax: 1250,
          cluesMin: 100,
          cluesMax: 100,
          globalScoreReward: { liquids: 10, credits: 1500 },
          features: ['weather', 'mutants', 'boss'],
          dropTable: [
            { kind: 'book', id: 'segreti_degli_snack_3', chance: 100, qty: 1, bossGrant: true }
          ]
        }
      }
    }
  };
})();
