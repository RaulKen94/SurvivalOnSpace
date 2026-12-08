// js/ui-statuses.js — UI barra Status (10 slot), tooltip hover, Glossario Status A-Z e Riepilogo Meteo
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function renderStatusDescriptionHtml(stDef, planetId) {
    var rawDesc = typeof S.getStatusDescription === 'function'
      ? S.getStatusDescription(stDef.id, planetId)
      : (stDef.description || '');
    var escaped = U.escapeHtml(rawDesc);
    if (stDef.id === 'aria_tossica') {
      escaped = escaped.replace('danno puro', 'danno <span class="status-pure-dmg">puro</span>');
    }
    return escaped;
  }

  function renderStatusHoverHtml(id, opts) {
    var stDef = typeof S.getStatusDef === 'function' ? S.getStatusDef(id) : null;
    if (!stDef) {
      return '';
    }
    var stTypeMeta = typeof S.getStatusTypeMeta === 'function'
      ? S.getStatusTypeMeta(stDef.type)
      : { icon: '🈂️', label: 'Passivo' };
    var stTurns = opts && opts.turns > 0 ? S.toInt(opts.turns, stDef.duration) : stDef.duration;
    var stSlot = opts && opts.slot > 0 ? S.toInt(opts.slot, 0) : 0;
    var isGlossary = Boolean(opts && opts.glossary);
    var stPlanetId = (S.state && S.state.mission && S.state.mission.active && S.state.mission.planetId) ||
      (S.state && S.state.player && S.state.player.planetId) ||
      'earth';

    return (
      '<div class="entity-tt-status-head">' +
        '<img class="status-icon-img status-icon-tt" src="' + U.escapeHtml(stDef.iconPath) + '" alt="' + U.escapeHtml(stDef.name) + '">' +
        '<strong class="entity-tt-name">' + U.escapeHtml(stDef.name) + '</strong>' +
      '</div>' +
      '<div class="entity-tt-status-meta">' +
        '<div>Tipo: <strong>' + U.escapeHtml(stTypeMeta.icon + ' ' + stTypeMeta.label) + '</strong></div>' +
        '<div>Durata: ' + U.icon('stats', 'turns') + ' <strong>' + S.formatNumber(stTurns) + '</strong></div>' +
        (!isGlossary && stSlot > 0 ? '<div>Posizione: <strong>#' + S.formatNumber(stSlot) + '</strong></div>' : '') +
      '</div>' +
      '<div class="entity-tt-desc">' + renderStatusDescriptionHtml(stDef, stPlanetId) + '</div>'
    );
  }

  function renderStatusBarPanel() {
    var slots = typeof S.getStatusSlots === 'function' ? S.getStatusSlots() : [];
    var maxSlots = S.toInt(S.MAX_STATUS_SLOTS, 10);
    var slotsHtml = '';
    var i, entry, def;
    for (i = 0; i < maxSlots; i += 1) {
      entry = slots[i];
      def = entry && typeof S.getStatusDef === 'function' ? S.getStatusDef(entry.id) : null;
      if (entry && def) {
        slotsHtml += (
          '<div class="status-slot occupied"' +
            ' data-hover-entity="status"' +
            ' data-hover-id="' + U.escapeHtml(def.id) + '"' +
            ' data-hover-turns="' + S.toInt(entry.remainingTurns, def.duration) + '"' +
            ' data-hover-slot="' + (i + 1) + '"' +
            ' aria-label="' + U.escapeHtml(def.name) + ' (Slot #' + (i + 1) + ')">' +
            '<img class="status-icon-img" src="' + U.escapeHtml(def.iconPath) + '" alt="' + U.escapeHtml(def.name) + '">' +
          '</div>'
        );
      } else {
        slotsHtml += '<div class="status-slot empty" aria-hidden="true"></div>';
      }
    }
    return (
      '<div class="panel">' +
        '<div class="panel-title"><span>' + U.icon('modules', 'status') + ' Status</span></div>' +
        '<div class="status-slots-bar">' + slotsHtml + '</div>' +
      '</div>'
    );
  }

  function openStatusGlossaryModal() {
    var all = typeof S.getAllStatuses === 'function' ? S.getAllStatuses() : [];
    var discoveredCount = 0;
    var rows = [];
    var i, st, discovered, typeMeta, rowHtml;
    for (i = 0; i < all.length; i += 1) {
      st = all[i];
      discovered = typeof S.isStatusDiscovered === 'function' && S.isStatusDiscovered(st.id);
      typeMeta = typeof S.getStatusTypeMeta === 'function'
        ? S.getStatusTypeMeta(st.type)
        : { icon: '🈂️', label: 'Passivo' };
      if (discovered) {
        discoveredCount += 1;
        rowHtml = (
          '<div class="status-glossary-row"' +
            ' data-hover-entity="status"' +
            ' data-hover-id="' + U.escapeHtml(st.id) + '"' +
            ' data-hover-turns="' + S.toInt(st.duration, 1) + '"' +
            ' data-hover-glossary="1">' +
            '<img class="status-icon-img status-icon-glossary" src="' + U.escapeHtml(st.iconPath) + '" alt="' + U.escapeHtml(st.name) + '">' +
            '<div class="status-glossary-info">' +
              '<strong class="status-glossary-name">' + U.escapeHtml(st.name) + '</strong>' +
              '<span class="status-glossary-meta">' + U.escapeHtml(typeMeta.icon + ' ' + typeMeta.label) + ' · ' + U.icon('stats', 'turns') + ' ' + S.formatNumber(st.duration) + '</span>' +
            '</div>' +
          '</div>'
        );
      } else {
        rowHtml = (
          '<div class="status-glossary-row status-glossary-locked">' +
            '<div class="status-silhouette-box" aria-hidden="true"><span>?</span></div>' +
            '<div class="status-glossary-info">' +
              '<strong class="status-glossary-name">???</strong>' +
            '</div>' +
          '</div>'
        );
      }
      rows.push({
        sortText: st.name,
        html: rowHtml
      });
    }

    var body = (
      '<p class="section-subtitle" style="margin-bottom:10px;">Status scoperti: <strong>' + S.formatNumber(discoveredCount) + ' / ' + S.formatNumber(all.length) + '</strong>.</p>' +
      U.renderAlphabetListHtml('status-glossary-list', rows)
    );
    U.openModal(U.icon('modules', 'status') + ' Glossario Status', body, { kind: 'status_glossary', wide: true });
  }

  function openWeatherRecapModal(recapData) {
    if (!recapData) {
      return;
    }
    var subInfo = recapData.planetName
      ? ('Pianeta: <strong>' + U.escapeHtml(recapData.planetName) + '</strong>' + (recapData.difficulty > 0 ? ' · Difficoltà ' + S.formatNumber(recapData.difficulty) : ''))
      : '';
    var html = (
      (subInfo ? '<p class="section-subtitle" style="margin-bottom:10px;">' + subInfo + '</p>' : '') +
      '<div class="panel" style="margin-bottom:0;">' +
        '<div class="panel-title"><span>' + U.escapeHtml((recapData.weatherIcon || '🛰️') + ' ' + (recapData.weatherName || 'Rilevamento Meteo')) + '</span></div>' +
        '<p class="section-subtitle" style="margin:0;">' + U.escapeHtml(recapData.weatherSummary || '') + '</p>' +
      '</div>'
    );
    U.openModal('Riepilogo Meteo (da 🎈)', html, { kind: 'weather_recap' });
  }

  function flushPendingWeatherRecap() {
    if (!S.uiState || !S.uiState.pendingWeatherRecap || S.uiState.activeModalKind) {
      return;
    }
    var recapData = S.uiState.pendingWeatherRecap;
    S.uiState.pendingWeatherRecap = null;
    openWeatherRecapModal(recapData);
  }

  U.renderStatusDescriptionHtml = renderStatusDescriptionHtml;
  U.renderStatusHoverHtml = renderStatusHoverHtml;
  U.renderStatusBarPanel = renderStatusBarPanel;
  U.openStatusGlossaryModal = openStatusGlossaryModal;
  U.openWeatherRecapModal = openWeatherRecapModal;
  U.flushPendingWeatherRecap = flushPendingWeatherRecap;
})();
