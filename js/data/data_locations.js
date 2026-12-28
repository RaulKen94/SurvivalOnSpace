// js/data/data_locations.js — Catalogo canonico Location riutilizzabili tra corpi celesti
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  S.LOCATIONS = {
    locanda: {
      id: 'locanda',
      icon: '🗣️',
      name: 'Locanda Intergalattica',
      defaultDescription: 'Ci sono spesso persone del posto con cui parlare.'
    },
    pompa_rifornimento: {
      id: 'pompa_rifornimento',
      icon: '⛽',
      name: 'Pompa di Rifornimento',
      defaultDescription: 'Stazione di rifornimento planetaria.'
    },
    meccanico_spaziale: {
      id: 'meccanico_spaziale',
      icon: '👨‍🔧',
      name: 'Meccanico Spaziale',
      defaultDescription: 'Consente di preparare la Nave Spaziale per i viaggi interplanetari verso nuovi pianeti e satelliti.'
    },
    centro_ricerca_meteo: {
      id: 'centro_ricerca_meteo',
      icon: '🏬',
      name: 'Centro Meteorologico',
      defaultDescription: 'Centro di studio dei fenomeni Meteorologici.'
    },
    magazzino: {
      id: 'magazzino',
      icon: '🏣',
      name: 'Magazzino',
      defaultDescription: 'Deposito planetario per stoccare oggetti e munizioni.'
    },
    casa_di_robert: {
      id: 'casa_di_robert',
      icon: '🏠',
      name: 'Casa di Robert',
      defaultDescription: 'Una strana casa con il tetto dalla forma a L.'
    },
    compounder: {
      id: 'compounder',
      icon: '🎋',
      name: 'Compounder',
      defaultDescription: 'Raccoglitore di ricette planetario.'
    },
    lustrascarpe: {
      id: 'lustrascarpe',
      iconPath: 'assets/ui/lustrascarpe.png',
      name: 'Lustrascarpe',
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
        name: base.name || entry.id,
        description: base.defaultDescription || ''
      };
      if (base.icon !== undefined) {
        merged.icon = base.icon;
      }
      if (base.iconPath !== undefined) {
        merged.iconPath = base.iconPath;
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
