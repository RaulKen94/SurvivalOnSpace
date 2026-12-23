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

  window.Survival.COOLDOWN_TARGETS = {
    regen: 120,
    supply: 240
  };

  window.Survival.PASSIVE_HEAL_CONFIG = {
    intervalSec: 30,
    hpPerTick: 1
  };

  window.Survival.BACKPACK_DEFAULT_WEIGHT = 200;
  window.Survival.CARGO_DEFAULT_WEIGHT = 200;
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

  window.Survival.POCKET_GRID_ROWS = 5;
  window.Survival.POCKET_GRID_COLS = 4;
  window.Survival.MAX_POCKETS = 10;
  window.Survival.POCKET_UNLOCK_COST = { liquids: 1000, clues: 10000 };
  window.Survival.POCKET_SHAPES = {
    square: { id: 'square', label: 'Quadrato', w: 1, h: 1 },
    rect_h: { id: 'rect_h', label: 'Rettangolo Orizzontale', w: 2, h: 1 },
    rect_v: { id: 'rect_v', label: 'Rettangolo Verticale', w: 1, h: 2 },
    circle: { id: 'circle', label: 'Cerchio', w: 1, h: 1 }
  };
  window.Survival.POCKET_COLORS = [
    // Pagina 1 (1-10)
    { id: 'black',      name: 'Nero',         hex: '#111827', textColor: '#f8fafc' },
    { id: 'slate',      name: 'Ardesia',      hex: '#334155', textColor: '#f8fafc' },
    { id: 'grey',       name: 'Grigio',       hex: '#64748b', textColor: '#f8fafc' },
    { id: 'silver',     name: 'Argento',      hex: '#cbd5e1', textColor: '#0f172a' },
    { id: 'white',      name: 'Bianco',       hex: '#f8fafc', textColor: '#0f172a' },
    { id: 'red',        name: 'Rosso',        hex: '#dc2626', textColor: '#f8fafc' },
    { id: 'crimson',    name: 'Cremisi',      hex: '#991b1b', textColor: '#f8fafc' },
    { id: 'coral',      name: 'Corallo',      hex: '#f97316', textColor: '#0f172a' },
    { id: 'amber',      name: 'Ambra',        hex: '#d97706', textColor: '#f8fafc' },
    { id: 'yellow',     name: 'Giallo',       hex: '#eab308', textColor: '#0f172a' },
    // Pagina 2 (11-20)
    { id: 'lime',       name: 'Lime',         hex: '#84cc16', textColor: '#0f172a' },
    { id: 'green',      name: 'Verde',        hex: '#16a34a', textColor: '#f8fafc' },
    { id: 'forest',     name: 'Foresta',      hex: '#166534', textColor: '#f8fafc' },
    { id: 'emerald',    name: 'Smeraldo',     hex: '#10b981', textColor: '#0f172a' },
    { id: 'teal',       name: 'Verde Acqua',  hex: '#0d9488', textColor: '#f8fafc' },
    { id: 'cyan',       name: 'Ciano',        hex: '#0891b2', textColor: '#f8fafc' },
    { id: 'sky',        name: 'Azzurro',      hex: '#0ea5e9', textColor: '#0f172a' },
    { id: 'blue',       name: 'Blu',          hex: '#2563eb', textColor: '#f8fafc' },
    { id: 'navy',       name: 'Blu Notte',    hex: '#1e3a8a', textColor: '#f8fafc' },
    { id: 'indigo',     name: 'Indaco',       hex: '#4f46e5', textColor: '#f8fafc' },
    // Pagina 3 (21-30)
    { id: 'violet',     name: 'Violetto',     hex: '#7c3aed', textColor: '#f8fafc' },
    { id: 'purple',     name: 'Viola',        hex: '#9333ea', textColor: '#f8fafc' },
    { id: 'plum',       name: 'Prugna',       hex: '#581c87', textColor: '#f8fafc' },
    { id: 'fuchsia',    name: 'Fucsia',       hex: '#d946ef', textColor: '#0f172a' },
    { id: 'magenta',    name: 'Magenta',      hex: '#be185d', textColor: '#f8fafc' },
    { id: 'pink',       name: 'Rosa',         hex: '#ec4899', textColor: '#f8fafc' },
    { id: 'rose',       name: 'Rosa Pallido', hex: '#fda4af', textColor: '#0f172a' },
    { id: 'peach',      name: 'Pesca',        hex: '#fdba74', textColor: '#0f172a' },
    { id: 'brown',      name: 'Marrone',      hex: '#78350f', textColor: '#f8fafc' },
    { id: 'gold',       name: 'Oro',          hex: '#ca8a04', textColor: '#f8fafc' }
  ];

  window.Survival.PATCH_DEFAULT_DD = 3;
  window.Survival.PATCH_WEIGHT = 0.1;
  window.Survival.PATCH_LEVEL_EXP = { 1: 300, 2: 500, 3: 1500, 4: 5000, 5: null };
  window.Survival.PATCH_EFFECTS = [
    {
      id: 'heal_bonus_on_heal',
      scope: 'pocket',
      base: 2,
      upgraded: 3,
      template: '+{v} punti ❤️ extra usando oggetti che ripristinano la vita.'
    },
    {
      id: 'shield_bonus_on_shield',
      scope: 'pocket',
      base: 2,
      upgraded: 3,
      template: '+{v} punti 🛡️ extra usando oggetti che ripristinano lo scudo.'
    },
    {
      id: 'dd_bonus_on_repair',
      scope: 'pocket',
      base: 5,
      upgraded: 10,
      template: '+{v} {{dd}} extra usando riparatori di equipaggiamento.'
    },
    {
      id: 'ammo_bonus_on_mag',
      scope: 'pocket',
      base: 2,
      upgraded: 4,
      template: '+{v} {{ammo}} extra ottenute usando un caricatore.'
    },
    {
      id: 'heal_bonus_on_shield',
      scope: 'pocket',
      base: 2,
      upgraded: 3,
      template: '+{v} punti ❤️ extra usando oggetti che ripristinano lo scudo.'
    },
    {
      id: 'shield_bonus_on_heal',
      scope: 'pocket',
      base: 2,
      upgraded: 3,
      template: '+{v} punti 🛡️ extra usando oggetti che ripristinano la vita.'
    },
    {
      id: 'hit_chance_bonus',
      scope: 'global',
      base: 7,
      upgraded: 10,
      template: '+{v}% probabilità di mandare a segno un colpo.'
    },
    {
      id: 'mission_exp_bonus',
      scope: 'global',
      base: 10,
      upgraded: 25,
      bonusPct: 25,
      template: '+{v}% di probabilità di guadagnare il 25% della ⭐ ottenuta alla fine di una missione.'
    },
    {
      id: 'mission_credits_bonus',
      scope: 'global',
      base: 25,
      upgraded: 50,
      bonusPct: 30,
      template: '+{v}% di probabilità di guadagnare il 30% della {{credits}} ottenuti alla fine di una missione.'
    }
  ];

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
      ammo: '💥',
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
      maxDd: 45,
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
      weight: 3,
      description: 'Ripristina da 4 a 6 punti ❤️.',
      effect: { type: 'heal_range', min: 4, max: 6 }
    },
    snack_300g: {
      id: 'snack_300g',
      icon: '',
      iconPath: 'assets/items/snack_300g.png',
      name: 'Snack 300g',
      category: 'consumable',
      weight: 10.8,
      description: 'Ripristina da 15 a 21 punti ❤️.',
      effect: { type: 'heal_range', min: 15, max: 21 }
    },
    medikit: {
      id: 'medikit',
      icon: '💊',
      name: 'Medikit',
      category: 'consumable',
      weight: 20,
      description: 'Ripristina il 75% della ❤️ massima e purifica tutti gli ⛩️ attuali.',
      effect: { type: 'heal_pct', value: 75, cleanseAllStatuses: true }
    },
    fluido_energizzante: {
      id: 'fluido_energizzante',
      icon: '⚡',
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
      weight: 1.4,
      description: 'Purifica uno dei tuoi ⛩️ attuali in maniera casuale. Ripristina 1 punto ❤️.',
      effect: { type: 'cleanse_random_and_heal', value: 1 }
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
      description: 'Consente di modificare il nome del personaggio nelle Opzioni.',
      effect: { type: 'rename_token' }
    },
    pallone_sonda_aerostatico: {
      id: 'pallone_sonda_aerostatico',
      icon: '🎈',
      name: 'Pallone Sonda Aerostatico',
      category: 'tool',
      weight: 10,
      description: 'Applica lo status Pallone Sonda Aerostatico (20 turni). Alla scadenza fornisce il Riepilogo Meteo della zona.',
      effect: { type: 'apply_status', statusId: 'pallone_sonda_aerostatico' }
    },
    pezza: {
      id: 'pezza',
      icon: '',
      iconPath: 'assets/items/pezza.png',
      name: 'Pezza',
      category: 'patch',
      weight: 0.1,
      description: 'Applicabile ad uno slot di una tasca dello Zaino per potenziare gli oggetti contenuti o conferire bonus passivi. A 0 {{dd}} non può essere attaccata né staccata.'
    },
    riparatore_pezza: {
      id: 'riparatore_pezza',
      icon: '🔧',
      name: 'Riparatore Pezza',
      category: 'repair_patch',
      weight: 2,
      description: 'Ripristina +1 {{dd}} a una pezza a tua scelta.',
      effect: { type: 'repair_patch', value: 1 }
    },
    applicatore_sorfilatura: {
      id: 'applicatore_sorfilatura',
      icon: '',
      iconPath: 'assets/items/applicatore_sorfilatura.png',
      name: 'Applicatore Sorfilatura',
      category: 'tool',
      weight: 5,
      description: 'Sblocca uno slot Pezza in una tasca dello Zaino oppure esegue il Reroll di un potenziamento su una pezza non applicata (consuma 1 {{dd}}).',
      effect: { type: 'applicatore_sorfilatura' }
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
      description: 'Quando applicato permette di ricostituire nel tempo la {{dd}} del proprio equipaggiamento.',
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
      icon: '🍾',
      name: '7Clap al Vetro 350ml',
      category: 'consumable',
      weight: 3,
      effervescent: true,
      description: 'Ripristina dal 10% al 15% della ❤️ massima e 1 punto 🛡️. Ottieni lo status Effervescenza. Conta come sostanza effervescente.',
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
      researchCooldownMin: 15,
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
      erosionValue: 8,
      erosionChancePct: 18,
      missChancePct: 10,
      expBonus: 10,
      expBonusChancePct: 20,
      bannedItemsByPlanet: { earth: ['fluido_energizzante', 'snack_300g'] },
      researchDifficulty: 20,
      researchCooldownMin: 20,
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
      erosionValue: 8,
      erosionChancePct: 18,
      missChancePct: 5,
      expBonus: 10,
      expBonusChancePct: 20,
      bannedItemsByPlanet: { earth: ['rep_helmet_c', 'rep_boots_c', 'rep_rifle_c', 'rep_suit_c'] },
      researchDifficulty: 25,
      researchCooldownMin: 30,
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
      erosionValue: 8,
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

  window.Survival.PLANETS = {
    earth: {
      id: 'earth',
      name: 'Terra',
      subtitle: 'Settore Orbitale Alpha-01',
      description: 'Pianeta madre contaminato da frammenti alieni. Punto di partenza della spedizione.',
      warehouseMaxWeight: 500,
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
          id: 'meccanico_spaziale',
          icon: '👨‍🔧',
          name: 'Meccanico Spaziale',
          tag: 'Viaggi & Rotte',
          enterCostDd: 5,
          description: 'Consente di preparare la Nave Spaziale per i viaggi interplanetari verso nuovi pianeti e satelliti.'
        },
        {
          id: 'centro_ricerca_meteo',
          icon: '🏬',
          name: 'Centro di Ricerca Meteo',
          tag: 'Analisi Ambientale',
          enterCostDd: 5,
          description: 'Archivio scientifico per consultare i rilevamenti del Pallone Sonda, eseguire ricerche meteo e riscattare i premi.'
        },
        {
          id: 'magazzino',
          icon: '🏣',
          name: 'Magazzino',
          tag: 'Deposito Planetario',
          enterCostDd: 2,
          serviceCostPassepartout: 1,
          description: 'Deposito planetario (500 pt. su Terra) per stoccare oggetti, munizioni e pezze. Richiede 1 🫆 per accedere al servizio.'
        },
        {
          id: 'compounder',
          icon: '🎋',
          name: 'Compounder',
          tag: 'Ricette & Sintesi',
          enterCostDd: 5,
          serviceCostPassepartout: 1,
          unlockFlag: 'earth_compounder_unlocked',
          description: 'Raccoglitore di ricette planetario. Richiede 1 🫆 per accedere al servizio.'
        },
        {
          id: 'lustrascarpe',
          iconPath: 'assets/ui/lustrascarpe.png',
          name: 'Lustrascarpe',
          tag: 'Cura Stivali',
          enterCostDd: 0,
          serviceCostCredits: 300,
          description: 'Lucidatura per i tuoi stivali: al costo di 300 {{credits}} farai un figurone con i tuoi stivali!'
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
          cluesMin: 5,
          cluesMax: 15,
          globalScoreReward: { liquids: 1, credits: 100 },
          features: [],
          dropTable: [
            { kind: 'item', id: 'snack_70g', chance: 60, qty: 1 },
            { kind: 'item', id: 'caricatore', chance: 40, qty: 1 },
            { kind: 'item', id: 'fluido_energizzante', chance: 25, qty: 1 },
            { kind: 'item', id: 'medikit', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'item', id: 'rep_suit_c', chance: 15, qty: 1, clueCost: 15 },
            { kind: 'item', id: 'rep_helmet_c', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'item', id: 'rep_boots_c', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'item', id: 'rep_rifle_c', chance: 10, qty: 1, clueCost: 20 },
            { kind: 'patch', id: 'pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'riparatore_pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'applicatore_sorfilatura', chance: 1, qty: 1, clueCost: 25 },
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
          cluesMin: 10,
          cluesMax: 20,
          globalScoreReward: { liquids: 2, credits: 250 },
          features: ['weather'],
          dropTable: [
            { kind: 'item', id: 'caricatore', chance: 40, qty: 1 },
            { kind: 'item', id: 'pallone_sonda_aerostatico', chance: 20, qty: 1 },
            { kind: 'item', id: 'snack_300g', chance: 40, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'bombola_decontaminante', chance: 50, qty: 1, clueCost: 30 },
            { kind: 'patch', id: 'pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'riparatore_pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'applicatore_sorfilatura', chance: 1, qty: 1, clueCost: 25 }
          ]
        },
        3: {
          difficulty: 3,
          name: 'Zona Quarantena',
          description: 'Presenza confermata di Alieni Mutati sotto condizioni meteo variabili.',
          unlock: { type: 'level', level: 5, label: 'Richiede Livello 5' },
          aliensMin: 30,
          aliensMax: 70,
          enemyDamage: 5,
          creditsReward: 160,
          cluesMin: 20,
          cluesMax: 50,
          globalScoreReward: { liquids: 4, credits: 600 },
          features: ['weather', 'mutants'],
          dropTable: [
            { kind: 'item', id: 'snack_300g', chance: 50, qty: 1, clueCost: 30 },
            { kind: 'item', id: 'spray_al_carbonio', chance: 20, qty: 2, clueCost: 100 },
            { kind: 'patch', id: 'pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'riparatore_pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'applicatore_sorfilatura', chance: 1, qty: 1, clueCost: 25 }
          ]
        },
        4: {
          difficulty: 4,
          name: 'Nido del Leviatano',
          description: 'Assalto finale al Boss planetario tra ondate intense, meteo e mutazioni.',
          unlock: { type: 'story', flag: 'earth_diff4_unlocked', label: 'Sblocca proseguendo nella storyline' },
          aliensMin: 100,
          aliensMax: 180,
          enemyDamage: 8,
          creditsReward: 400,
          cluesMin: 50,
          cluesMax: 120,
          globalScoreReward: { liquids: 10, credits: 1500 },
          features: ['weather', 'mutants', 'boss'],
          dropTable: [
            { kind: 'patch', id: 'pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'riparatore_pezza', chance: 1, qty: 1, clueCost: 25 },
            { kind: 'item', id: 'applicatore_sorfilatura', chance: 1, qty: 1, clueCost: 25 }
          ]
        }
      }
    }
  };
})();
