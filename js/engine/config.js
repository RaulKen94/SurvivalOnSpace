// js/config.js — Costanti globali di sistema, icone e soglie livello (i cataloghi entità vivono in js/data/data_*.js)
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
  window.Survival.CARGO_DEFAULT_WEIGHT = 500;
  window.Survival.CARGO_UPGRADE_STEP = 100;
  window.Survival.FUEL_DEFAULT_MAX = 100;
  window.Survival.FUEL_TAX_LIQUIDS = 1;
  window.Survival.SHIP_SYSTEM_ORDER = ['propulsor', 'hull', 'tank', 'scanner'];
  window.Survival.SHIP_SYSTEMS = {
    propulsor: {
      id: 'propulsor',
      name: 'Propulsore',
      icon: '🔥',
      maxLevel: 100,
      description: 'Riduce in percentuale il tempo di attesa per i viaggi spaziali (Lv. 2: -1%, poi -0,5% a livello fino a -50% al Lv. 100).',
      levels: {
        2: {
          unlocked: true,
          credits: 3000,
          components: [
            { itemId: 'parti_meccaniche', qty: 10 },
            { itemId: 'parti_elettroniche', qty: 10 }
          ],
          effectText: '-1% tempo di attesa per i viaggi spaziali'
        }
      }
    },
    hull: {
      id: 'hull',
      name: 'Scafo',
      icon: '🚀',
      maxLevel: 100,
      description: 'Permette di attraversare corpi celesti la cui gravità e atmosfera richiedono un livello superiore di affidabilità.',
      levels: {
        2: {
          unlocked: false,
          comingSoon: true,
          credits: 10000,
          components: [
            { itemId: 'parti_meccaniche', qty: 100 },
            { itemId: 'parti_elettroniche', qty: 100 }
          ],
          effectText: 'Sblocca la rotta verso Marte'
        }
      }
    },
    tank: {
      id: 'tank',
      name: 'Serbatoio',
      icon: '⛽',
      maxLevel: 100,
      description: 'Ogni livello aumenta la capienza massima del Carburante di +100 unità (da 100 al Lv. 1 fino a 10.000 al Lv. 100).',
      levels: {}
    },
    scanner: {
      id: 'scanner',
      name: 'Scanner',
      icon: '📡',
      maxLevel: 100,
      description: 'Modulo di rilevamento avanzato per minacce e anomalie nello spazio profondo (disponibile in un prossimo aggiornamento).',
      disabled: true,
      levels: {}
    }
  };
  window.Survival.LAUNCHPAD_PREVIEW_BODIES = [
    {
      id: 'mars',
      icon: '🔴',
      name: 'Marte',
      bodyType: 'Pianeta',
      comingSoon: true,
      requiredHullLevel: 2,
      description: 'Pianeta rosso ad atmosfera ostile. Richiede 🚀 Scafo Lv. 2.'
    }
  ];
  window.Survival.WEIGHT_SCALE = 10;
  window.Survival.AMMO_WEIGHT = 0.2;

  window.Survival.UI_ICONS = {
    durability: 'assets/ui/durability.png',
    ammoDefault: 'assets/ammo/grey.png',
    credits: 'assets/ui/credits.png',
    fuel: 'assets/ui/fuel.png'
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
      fuel: '⛽',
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
})();
