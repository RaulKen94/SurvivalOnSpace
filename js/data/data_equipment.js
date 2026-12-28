// js/data/data_equipment.js — Catalogo Slot e Modelli Equipaggiamento
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.EQUIP_SLOTS = {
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

  S.EQUIP_MODELS = {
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
})();
