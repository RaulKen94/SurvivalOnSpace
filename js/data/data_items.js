// js/data/data_items.js — Catalogo Oggetti (consumabili, munizioni, tool, speciali, riparatori)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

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
      weight: 17,
      description: 'Ripristina il 75% della ❤️ massima, 20 punti 🛡️ e purifica tutti gli ⛩️ attuali.',
      effect: { type: 'heal_pct', value: 75, shield: 20, cleanseAllStatuses: true }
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
      weight: 0.2,
      description: 'Purifica 2 dei tuoi ⛩️ attuali in maniera casuale.',
      effect: { type: 'cleanse_random', count: 2 }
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
      weight: 2,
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
      name: 'Passepartout - Scheda Madre',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 100 punti Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 100 }
    },
    passepartout_scheda_video: {
      id: 'passepartout_scheda_video',
      icon: '🫆',
      name: 'Passepartout - Scheda Video',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 50 punti Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 50 }
    },
    passepartout_scheda_rete: {
      id: 'passepartout_scheda_rete',
      icon: '🫆',
      name: 'Passepartout - Scheda di Rete',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 25 punti Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 25 }
    },
    passepartout_alimentatore: {
      id: 'passepartout_alimentatore',
      icon: '🫆',
      name: 'Passepartout - Alimentatore',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 10 punti Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 10 }
    },
    passepartout_ram: {
      id: 'passepartout_ram',
      icon: '🫆',
      name: 'Passepartout - RAM',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 5 punti Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 5 }
    },
    passepartout_ssd: {
      id: 'passepartout_ssd',
      icon: '🫆',
      name: 'Passepartout - SSD',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 2 punti Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 2 }
    },
    passepartout_hard_disk: {
      id: 'passepartout_hard_disk',
      icon: '🫆',
      name: 'Passepartout - Hard Disk',
      category: 'special',
      weight: 0.1,
      description: 'Viene utilizzato per accedere a delle aree di gioco speciali. Usandolo ottieni 1 punto Passepartout 🫆.',
      effect: { type: 'add_passepartout', value: 1 }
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
    },
    ricetrasmittente: {
      id: 'ricetrasmittente',
      icon: '📟',
      name: 'Ricetrasmittente',
      category: 'story',
      weight: 10,
      lockedInBackpack: true,
      description: 'Ricetrasmittente portatile consegnata dal Locandiere per mantenere il contatto radio durante la spedizione. Oggetto di scena: rimane fisso nello Zaino finché la storyline non prosegue.',
      effect: { type: 'story_item' }
    },
    parti_meccaniche: {
      id: 'parti_meccaniche',
      icon: '🔩',
      name: 'Parti Meccaniche',
      category: 'component',
      weight: 1,
      description: 'Componenti meccanici di precisione recuperati sul campo. Servono per sbloccare riparazioni e potenziamenti nel gioco.',
      effect: { type: 'component' }
    },
    parti_elettroniche: {
      id: 'parti_elettroniche',
      icon: '➿',
      name: 'Parti Elettroniche',
      category: 'component',
      weight: 1,
      description: 'Circuiti e moduli elettronici recuperati sul campo. Servono per sbloccare sistemi di bordo e potenziamenti nel gioco.',
      effect: { type: 'component' }
    }
  };

  (function registerRepairItems() {
    var repairTargets = [
      { key: 'helmet', label: 'Casco', toTarget: 'al Casco', weight: 8 },
      { key: 'suit', label: 'Tuta', toTarget: 'alla Tuta', weight: 8 },
      { key: 'boots', label: 'Stivali', toTarget: 'agli Stivali', weight: 2.2 },
      { key: 'rifle', label: 'Fucile', toTarget: 'al Fucile', weight: 1.8 },
      { key: 'any', label: 'Universale', toTarget: 'su qualsiasi equipaggiamento', weight: 8 }
    ];

    var repairClasses = [
      { code: 'c', label: 'C', value: 25, bootsValue: 3, rifleValue: 3, full: false },
      { code: 'b', label: 'B', value: 45, bootsValue: 6, rifleValue: 6, full: false },
      { code: 'a', label: 'A', value: 75, bootsValue: 9, rifleValue: 9, full: false },
      { code: 's', label: 'S', value: null, bootsValue: null, rifleValue: null, full: true }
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
        } else if (target.key === 'rifle') {
          desc = 'Ripristina +' + cls.rifleValue + ' {{dd}} al Fucile.';
        } else if (target.key === 'any') {
          desc = 'Ripristina +' + cls.value + ' {{dd}} (+' + cls.bootsValue + ' a Stivali e Fucile) su qualsiasi equipaggiamento.';
        } else {
          desc = 'Ripristina +' + cls.value + ' {{dd}} ' + target.toTarget + '.';
        }

        ITEMS[itemId] = {
          id: itemId,
          icon: target.key === 'any' ? '🧰' : '🔧',
          name: 'Riparatore ' + target.label + ' Classe ' + cls.label,
          category: 'repair',
          weight: target.weight,
          description: desc,
          effect: cls.full
            ? { type: 'repair_full', targetSlot: target.key }
            : {
                type: 'repair',
                targetSlot: target.key,
                value: target.key === 'boots' ? cls.bootsValue : (target.key === 'rifle' ? cls.rifleValue : cls.value),
                bootsValue: cls.bootsValue,
                rifleValue: cls.rifleValue
              }
        };
      }
    }
  })();

  S.ITEMS = ITEMS;
})();
