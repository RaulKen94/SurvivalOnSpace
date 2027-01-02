// js/ui/ui-weather-center.js — UI Centro Meteorologico e tooltip Meteo unificati
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var weatherCenterState = {
    expandedReportId: null
  };

  function formatStatusComboList(rules) {
    if (!Array.isArray(rules) || rules.length === 0) {
      return 'Nessuno';
    }
    return rules.map(function (r) {
      var names = (r.statuses || []).map(function (sid) {
        var sd = typeof S.getStatusDef === 'function' ? S.getStatusDef(sid) : null;
        return sd ? sd.name : sid;
      }).join(' + ');
      return S.formatNumber(r.chance) + '%: ' + names;
    }).join(' · ');
  }

  function renderWeatherReportParamsHtml(weatherId, planetId, isFullUnlocked) {
    var def = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(weatherId) : null;
    if (!def) {
      return '';
    }
    var pid = planetId || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : null;
    var banned = typeof S.getWeatherBannedItems === 'function' ? S.getWeatherBannedItems(weatherId, pid) : [];
    var banHtml = '';
    if (banned.length === 0) {
      banHtml = '<strong>Nessuno</strong>';
    } else {
      var bItems = banned.map(function (id) {
        return '<li>' + U.escapeHtml((S.ITEMS[id] && S.ITEMS[id].name) || id) + '</li>';
      }).join('');
      banHtml = '<ul class="weather-bullet-list">' + bItems + '</ul>';
    }

    var statusHtml = '<strong>???</strong>';
    if (isFullUnlocked) {
      var statusDiffLines = [];
      var d;
      for (d = 1; d <= 4; d += 1) {
        var rules = planet && planet.weatherByDifficulty && planet.weatherByDifficulty[d] && planet.weatherByDifficulty[d].statusMatrix && planet.weatherByDifficulty[d].statusMatrix[def.id];
        if (rules && rules.length > 0) {
          statusDiffLines.push('<li>Diff. ' + d + ': <strong>' + U.escapeHtml(formatStatusComboList(rules)) + '</strong></li>');
        }
      }
      statusHtml = statusDiffLines.length > 0
        ? '<ul class="weather-bullet-list">' + statusDiffLines.join('') + '</ul>'
        : '<strong>Nessuno</strong>';
    }

    var er = typeof S.getEffectiveWeatherErosion === 'function'
      ? S.getEffectiveWeatherErosion(weatherId, pid)
      : { weather: Math.max(0, S.toInt(def.erosionValue, 0)), planet: 0, total: Math.max(0, S.toInt(def.erosionValue, 0)) };
    var erosionLine = er.planet > 0
      ? ('<strong>' + S.formatNumber(er.total) + '</strong> (' + S.formatNumber(er.weather) + ' + <span class="erosion-planet-val">' + S.formatNumber(er.planet) + '</span>)')
      : ('<strong>' + S.formatNumber(er.total) + '</strong>');

    return (
      '<div class="weather-report-list">' +
        '<div>Valore Erosione: ' + erosionLine + '</div>' +
        '<div>% Erosione: ' + '<strong>' + (isFullUnlocked ? (S.formatNumber(def.erosionChancePct) + '%') : '???') + '</strong></div>' +
        '<div>% Miss: <strong>+' + S.formatNumber(def.missChancePct) + '%</strong></div>' +
        '<div>Exp Bonus: <strong>' + (isFullUnlocked ? ('+' + S.formatNumber(def.expBonus)) : '???') + '</strong></div>' +
        '<div>% Exp Bonus: <strong>' + (isFullUnlocked ? (S.formatNumber(def.expBonusChancePct) + '%') : '???') + '</strong></div>' +
        '<div>Oggetti Inibiti: ' + banHtml + '</div>' +
        '<div>Status associati: ' + statusHtml + '</div>' +
      '</div>'
    );
  }

  function renderBriefingWeatherHoverHtml(difficulty, opts) {
    var diff = S.toInt(difficulty, 1);
    var planetId = (opts && opts.planet) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(planetId) : null;
    var byDiff = planet && planet.weatherByDifficulty ? planet.weatherByDifficulty[diff] : null;
    var weights = byDiff && Array.isArray(byDiff.weights) ? byDiff.weights : [{ id: 'cielo_limpido', chance: 100 }];
    var itemsHtml = weights.map(function (wt) {
      var wDef = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(wt.id) : null;
      var discovered = typeof S.isWeatherDiscovered === 'function' ? S.isWeatherDiscovered(wt.id) : false;
      var label = discovered ? U.escapeHtml(wDef ? wDef.name : wt.id) : '???';
      return '<li><strong>' + S.formatNumber(wt.chance) + '%</strong> · ' + label + '</li>';
    }).join('');
    return (
      '<div class="entity-tt-head"><strong class="entity-tt-name">Probabilità Meteo (Diff. ' + S.formatNumber(diff) + ')</strong></div>' +
      '<div class="entity-tt-status-meta"><ul class="weather-bullet-list">' + itemsHtml + '</ul></div>'
    );
  }

  function renderWeatherHoverHtml(weatherId, opts) {
    var def = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(weatherId) : null;
    if (!def) {
      return '';
    }
    var planetId = (opts && opts.planet) || (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
    var st = typeof S.getWeatherResearchState === 'function' ? S.getWeatherResearchState(weatherId) : { analyzed: false, completed: false, count: 0, target: 1 };

    var body = '';
    if (st.completed) {
      body = '<div class="entity-tt-status-meta">' + renderWeatherReportParamsHtml(weatherId, planetId, true) + '</div>';
    } else if (st.analyzed && st.researchUnavailable) {
      body = (
        '<div class="entity-tt-status-meta">' + renderWeatherReportParamsHtml(weatherId, planetId, false) + '</div>' +
        '<div class="entity-tt-desc">Ricerca Meteo: <strong>Non disponibile (TBD)</strong></div>'
      );
    } else if (st.analyzed) {
      body = (
        '<div class="entity-tt-status-meta">' + renderWeatherReportParamsHtml(weatherId, planetId, false) + '</div>' +
        '<div class="entity-tt-desc">Ricerche: <strong>' + S.formatNumber(st.count) + ' / ' + S.formatNumber(st.target) + '</strong></div>'
      );
    } else {
      body = '<div class="entity-tt-desc">Condizione non ancora analizzata. Usa un <strong>' + U.icon('items', 'pallone_sonda_aerostatico') + ' Pallone Sonda Aerostatico</strong> durante una missione con questo meteo.</div>';
    }

    return (
      '<div class="entity-tt-head"><strong class="entity-tt-name">' + U.escapeHtml(def.name) + '</strong></div>' +
      body
    );
  }

  function renderWeatherRewardSummaryHtml(def) {
    var rew = def.researchReward || {};
    var parts = [];
    if (rew.credits > 0) {
      parts.push(S.formatNumber(rew.credits) + ' ' + U.creditsIconHtml());
    }
    if (rew.liquids > 0) {
      parts.push(S.formatNumber(rew.liquids) + ' ' + U.icon('stats', 'liquids'));
    }
    (rew.items || []).forEach(function (it) {
      var itemDef = S.ITEMS && S.ITEMS[it.id];
      var nm = itemDef ? itemDef.name : it.id;
      parts.push(S.formatNumber(it.qty || 1) + '× ' + U.escapeHtml(nm));
    });
    (rew.unlocks || []).forEach(function (u) {
      parts.push('Sblocca: ' + U.escapeHtml(u.label || ''));
    });
    return parts.join(' · ');
  }

  function renderWeatherCenterModalBody() {
    var planetId = (S.state.player && S.state.player.planetId) || 'earth';
    var weathers = typeof S.getAllWeathers === 'function' ? S.getAllWeathers() : [];
    var globalCd = typeof S.getActiveWeatherResearchCooldown === 'function'
      ? S.getActiveWeatherResearchCooldown()
      : { active: false, remainingSec: 0 };
    var cards = '';
    var i, def, st, effRem, cdBtnHtml, detailsHtml, actionRow, cardTitle, badgeClass, badgeLabel;

    for (i = 0; i < weathers.length; i += 1) {
      def = weathers[i];
      st = S.getWeatherResearchState(def.id);
      detailsHtml = '';
      actionRow = '';
      cardTitle = '???';
      badgeClass = '';
      badgeLabel = 'Bloccato';

      if (!st.discovered && !st.analyzed) {
        cardTitle = '???';
        badgeLabel = 'Bloccato';
      } else if (st.discovered && !st.analyzed) {
        cardTitle = U.escapeHtml(def.name);
        badgeLabel = 'Non analizzato';
      } else if (st.analyzed && st.researchUnavailable) {
        cardTitle = U.escapeHtml(def.name);
        badgeLabel = 'Non disponibile';
        detailsHtml = '<p class="section-subtitle" style="margin:6px 0 0;">Ricerca Meteo non ancora disponibile (TBD).</p>';
        actionRow = '<button type="button" class="btn btn-ghost btn-sm" data-wc-toggle-report="' + U.escapeHtml(def.id) + '">' + U.icon('items', 'pallone_sonda_aerostatico') + ' Consulta Rilevamento</button>';
      } else {
        cardTitle = U.escapeHtml(def.name);
        if (st.completed) {
          badgeClass = 'badge-ok';
          badgeLabel = 'Completata';
          actionRow = (
            '<button type="button" class="btn btn-ghost btn-sm" data-wc-toggle-report="' + U.escapeHtml(def.id) + '">' + U.icon('items', 'pallone_sonda_aerostatico') + ' Consulta Rilevamento</button>' +
            (st.rewardClaimed
              ? '<span class="badge badge-ok">Premio riscattato</span>'
              : '<button type="button" class="btn btn-primary btn-sm" data-wc-claim-reward="' + U.escapeHtml(def.id) + '">Riscatta Premio Ricerca</button>')
          );
        } else {
          badgeClass = 'badge-cyan';
          badgeLabel = S.formatNumber(st.count) + ' / ' + S.formatNumber(st.target);
          effRem = Math.max(st.remainingSec || 0, globalCd.remainingSec || 0);
          if (effRem > 0) {
            cdBtnHtml = '<button type="button" class="btn btn-sm btn-ghost" data-weather-cd-btn="' + U.escapeHtml(def.id) + '" disabled>In ricarica: ' + S.formatDuration(effRem) + '</button>';
          } else {
            cdBtnHtml = '<button type="button" class="btn btn-primary btn-sm" data-weather-cd-btn="' + U.escapeHtml(def.id) + '" data-wc-research="' + U.escapeHtml(def.id) + '">Esegui Ricerca (' + S.formatNumber(def.researchCooldownMin) + ' min)</button>';
          }
          detailsHtml = '<p class="section-subtitle" style="margin:6px 0 0;">Completa le ' + S.formatNumber(st.target) + ' ricerche per svelare tutti i parametri e sbloccare il premio ricerca.</p>';
          actionRow = (
            '<button type="button" class="btn btn-ghost btn-sm" data-wc-toggle-report="' + U.escapeHtml(def.id) + '">' + U.icon('items', 'pallone_sonda_aerostatico') + ' Consulta Rilevamento</button>' +
            cdBtnHtml
          );
        }
      }

      cards += (
        '<div class="weather-center-card">' +
          '<div class="weather-center-head">' +
            '<strong class="weather-center-name">' + cardTitle + '</strong>' +
            '<span class="badge' + (badgeClass ? ' ' + badgeClass : '') + '">' + badgeLabel + '</span>' +
          '</div>' +
          detailsHtml +
          (actionRow ? '<div class="btn-row" style="margin-top:10px;">' + actionRow + '</div>' : '') +
        '</div>'
      );
    }

    var locDesc = typeof U.getLocationDescription === 'function' ? U.getLocationDescription(planetId, 'centro_ricerca_meteo') : '';
    return (
      (locDesc ? '<p class="section-subtitle" style="margin:0 0 8px;">' + U.renderRichTextHtml(locDesc) + '</p>' : '') +
      '<p class="section-subtitle" style="margin-bottom:12px;">Ricerche effettuate: <strong class="mono">' + S.formatNumber((S.state.stats && S.state.stats.weatherResearches) || 0) + '</strong></p>' +
      '<div class="weather-center-list">' + cards + '</div>'
    );
  }

  function openWeatherCenterModal() {
    weatherCenterState.expandedReportId = null;
    U.openModal(U.icon('modules', 'weatherCenter') + ' Centro Meteorologico', renderWeatherCenterModalBody(), {
      kind: 'location_weather_center',
      size: 'xl'
    });
  }

  function refreshWeatherCenterModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_weather_center') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      if (typeof U.replaceHtmlPreservingScroll === 'function') {
        U.replaceHtmlPreservingScroll(bodyEl, renderWeatherCenterModalBody());
      } else {
        bodyEl.innerHTML = renderWeatherCenterModalBody();
      }
    }
  }

  function handleWeatherCenterModalClick(e) {
    var repBtn = e.target.closest('[data-wc-toggle-report]');
    if (repBtn) {
      var rid = repBtn.getAttribute('data-wc-toggle-report');
      var wDef = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(rid) : null;
      var pid = (S.state.player && S.state.player.planetId) || 'earth';
      var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : null;
      var rep = typeof S.getSavedWeatherReport === 'function' ? S.getSavedWeatherReport(pid, rid) : null;
      if (S.uiState) {
        S.uiState.returnToWeatherCenter = true;
      }
      if (typeof U.openWeatherRecapModal === 'function') {
        U.openWeatherRecapModal({
          planetId: pid,
          planetName: planet ? planet.name : 'Terra',
          difficulty: rep ? rep.difficulty : 0,
          weatherId: rid,
          weatherName: wDef ? wDef.name : rid,
          weatherSummary: rep ? rep.weatherSummary : ''
        });
      }
      return true;
    }
    var resBtn = e.target.closest('[data-wc-research]');
    if (resBtn) {
      var rRes = S.performWeatherResearch(resBtn.getAttribute('data-wc-research'));
      U.showToast(rRes.message, rRes.ok ? 'ok' : 'err');
      return true;
    }
    var claimBtn = e.target.closest('[data-wc-claim-reward]');
    if (claimBtn) {
      var cRes = S.claimWeatherReward(claimBtn.getAttribute('data-wc-claim-reward'), (S.state.player && S.state.player.planetId) || 'earth');
      U.showToast(cRes.message, cRes.ok ? 'ok' : 'err');
      return true;
    }
    return false;
  }

  U.renderWeatherReportParamsHtml = renderWeatherReportParamsHtml;
  U.renderWeatherHoverHtml = renderWeatherHoverHtml;
  U.renderBriefingWeatherHoverHtml = renderBriefingWeatherHoverHtml;
  U.openWeatherCenterModal = openWeatherCenterModal;
  U.refreshWeatherCenterModal = refreshWeatherCenterModal;
  U.handleWeatherCenterModalClick = handleWeatherCenterModalClick;
})();
