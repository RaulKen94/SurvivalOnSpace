// js/data/data_locations.js — Catalogo canonico Location riutilizzabili tra corpi celesti
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.LOCATIONS = {
    locanda: {
      id: 'locanda',
      handler: 'tavern',
      icon: '🗣️',
      name: 'Locanda Intergalattica',
      statVisitLabel: 'la Locanda Intergalattica',
      defaultDescription: 'Ci sono spesso persone del posto con cui parlare.'
    },
    pompa_rifornimento: {
      id: 'pompa_rifornimento',
      handler: 'unimplemented',
      icon: '⛽',
      name: 'Pompa di Rifornimento',
      statVisitLabel: 'la Pompa di Rifornimento',
      defaultDescription: 'Stazione di rifornimento planetaria.'
    },
    meccanico_spaziale: {
      id: 'meccanico_spaziale',
      handler: 'message',
      icon: '👨‍🔧',
      name: 'Centro Meccanico Spaziale',
      statVisitLabel: 'il Centro Meccanico Spaziale',
      defaultMessageTitle: '👨‍🔧 Centro Meccanico Spaziale',
      defaultMessageText: 'Non c\'è nessuno, anche se la porta è stata lasciata stranamente aperta... meglio non entrare.',
      defaultDescription: 'Consente di preparare la Nave Spaziale per i viaggi interplanetari verso nuovi pianeti e satelliti.'
    },
    centro_ricerca_meteo: {
      id: 'centro_ricerca_meteo',
      handler: 'weather_center',
      icon: '🏬',
      name: 'Centro Meteorologico',
      statVisitLabel: 'il Centro Meteorologico',
      defaultDescription: 'Centro di studio dei fenomeni Meteorologici.'
    },
    magazzino: {
      id: 'magazzino',
      handler: 'warehouse',
      icon: '🏣',
      name: 'Magazzino',
      statVisitLabel: 'il Magazzino',
      defaultDescription: 'Deposito planetario per stoccare oggetti e munizioni.'
    },
    casa_di_robert: {
      id: 'casa_di_robert',
      handler: 'message',
      icon: '🏠',
      name: 'Casa di Robert',
      statVisitLabel: 'la Casa di Robert',
      defaultMessageTitle: '🏠 Casa di Robert',
      defaultMessageText: 'Non c\'è nessuno al momento. Riprova magari più tardi.',
      defaultDescription: 'Una strana casa con il tetto dalla forma a L.'
    },
    compounder: {
      id: 'compounder',
      handler: 'compounder',
      icon: '🎋',
      name: 'Compounder',
      statVisitLabel: 'il Compounder',
      defaultDescription: 'Raccoglitore di ricette planetario.'
    },
    lustrascarpe: {
      id: 'lustrascarpe',
      handler: 'shoeshine',
      iconPath: 'assets/ui/lustrascarpe.png',
      name: 'Lustrascarpe',
      statVisitLabel: 'il Lustrascarpe',
      defaultDescription: 'Lucidatura per i tuoi stivali: per pochi crediti farai un figurone con i tuoi stivali!'
    }
  };

  // Unisce in ordine i riferimenti locali del corpo celeste con le proprietà base di S.LOCATIONS
  S.resolvePlanetLocations = function resolvePlanetLocations(entries) {
    if (!Array.isArray(entries)) {
      return [];
    }
    var result = [];
    var i, entry, base, merged, k;
    for (i = 0; i < entries.length; i += 1) {
      entry = entries[i];
      if (!entry || !entry.id) {
        continue;
      }
      base = S.LOCATIONS[entry.id] || {};
      merged = {
        id: entry.id,
        handler: base.handler || 'unimplemented',
        name: base.name || entry.id,
        description: base.defaultDescription || ''
      };
      if (base.icon !== undefined) {
        merged.icon = base.icon;
      }
      if (base.iconPath !== undefined) {
        merged.iconPath = base.iconPath;
      }
      if (base.statVisitLabel !== undefined) {
        merged.statVisitLabel = base.statVisitLabel;
      }
      if (base.defaultMessageTitle !== undefined) {
        merged.messageTitle = base.defaultMessageTitle;
      }
      if (base.defaultMessageText !== undefined) {
        merged.messageText = base.defaultMessageText;
      }
      for (k in entry) {
        if (Object.prototype.hasOwnProperty.call(entry, k)) {
          merged[k] = entry[k];
        }
      }
      result.push(merged);
    }
    return result;
  };
})();
