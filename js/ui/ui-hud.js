// js/ui/ui-hud.js — HUD superiore, barra tab principale e ticker cooldown real-time
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function buildExpTooltipHtml(p, lv) {
    if (!lv.nextExp) {
      return '<div class="hud-tooltip-title">Livello massimo raggiunto (Liv. ' + S.formatNumber(p.level) + ')</div>';
    }
    var nextLv = p.level < S.MAX_LEVEL ? S.getLevelData(p.level + 1) : null;
    var nextLine = nextLv && nextLv.nextExp
      ? 'Prossimo livello (Liv. ' + S.formatNumber(p.level + 1) + ' → ' + S.formatNumber(p.level + 2) + '): <span class="mono">' + S.formatNumber(nextLv.nextExp) + ' EXP</span>'
      : 'Prossimo livello (Liv. ' + S.formatNumber(S.MAX_LEVEL) + '): <span class="mono">LIV. MAX</span>';
    return (
      '<div class="hud-tooltip-line">Tetto attuale (Liv. ' + S.formatNumber(p.level) + ' → ' + S.formatNumber(p.level + 1) + '): <span class="mono">' + S.formatNumber(p.exp) + ' / ' + S.formatNumber(lv.nextExp) + ' EXP</span></div>' +
      '<div class="hud-tooltip-line">' + nextLine + '</div>'
    );
  }

  function buildHpTooltipHtml() {
    var info = typeof S.getPassiveHealInfo === 'function' ? S.getPassiveHealInfo() : null;
    if (!info) {
      return '';
    }
    if (info.reason === 'mission') {
      return (
        '<div class="hud-tooltip-title">Recupero passivo sospeso in missione</div>' +
        '<div class="hud-tooltip-line">Fuori missione: <span class="mono">+' + S.formatNumber(info.hpPerTick) + ' Vita</span> ogni <span class="mono">' + S.formatNumber(info.intervalSec) + 's</span></div>'
      );
    }
    if (info.reason === 'full') {
      return (
        '<div class="hud-tooltip-title">Vita al massimo</div>' +
        '<div class="hud-tooltip-line">Recupero passivo: <span class="mono">+' + S.formatNumber(info.hpPerTick) + ' Vita</span> ogni <span class="mono">' + S.formatNumber(info.intervalSec) + 's</span> (fuori missione)</div>'
      );
    }
    return (
      '<div class="hud-tooltip-title">Recupero passivo attivo</div>' +
      '<div class="hud-tooltip-line">Ripristino: <span class="mono">+' + S.formatNumber(info.hpPerTick) + ' Vita</span> ogni <span class="mono">' + S.formatNumber(info.intervalSec) + 's</span></div>' +
      '<div class="hud-tooltip-line">Prossimo ripristino: <span class="mono">' + S.formatDuration(info.remainingSec) + '</span></div>'
    );
  }

  function spawnVitalDeltaFloat(kind, delta, delayMs) {
    if (!delta) {
      return;
    }
    var layer = document.querySelector('[data-hud-float-layer="' + kind + '"]');
    if (!layer) {
      return;
    }
    var el = document.createElement('span');
    var isGain = delta > 0;
    var vitalIcon = kind === 'hp' ? U.icon('stats', 'hp') : U.icon('stats', 'shield');
    el.className = 'hud-vital-float ' + (isGain ? 'is-gain' : 'is-loss');
    el.textContent = (isGain ? '+' : '-') + S.formatNumber(Math.abs(delta)) + vitalIcon;

    var offsets = [-14, 0, 14];
    var seq = S.toInt(S.uiState.vitalFloatSeq, 0);
    el.style.marginLeft = offsets[seq % offsets.length] + 'px';
    S.uiState.vitalFloatSeq = (seq + 1) % offsets.length;

    var delay = Math.max(0, S.toInt(delayMs, 0));
    if (delay > 0) {
      el.style.animationDelay = delay + 'ms';
    }

    var removed = false;
    function cleanup() {
      if (removed) {
        return;
      }
      removed = true;
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }
    el.addEventListener('animationend', cleanup);
    setTimeout(cleanup, 1150 + delay);
    layer.appendChild(el);
  }

  function syncHudVitalsAndFloats(p, lv) {
    var hpPct = U.percentInt(p.hp, lv.maxHp);
    var shieldPct = U.percentInt(p.shield, lv.maxShield);

    var hpValEl = document.querySelector('[data-hud-hp-value]');
    if (hpValEl) {
      hpValEl.textContent = S.formatNumber(p.hp) + ' / ' + S.formatNumber(lv.maxHp);
    }
    var hpFillEl = document.querySelector('[data-hud-hp-fill]');
    if (hpFillEl) {
      hpFillEl.style.width = hpPct + '%';
    }
    var hpTipEl = document.querySelector('[data-hud-hp-tooltip]');
    if (hpTipEl) {
      hpTipEl.innerHTML = buildHpTooltipHtml();
    }

    var shieldValEl = document.querySelector('[data-hud-shield-value]');
    if (shieldValEl) {
      shieldValEl.textContent = S.formatNumber(p.shield) + ' / ' + S.formatNumber(lv.maxShield);
    }
    var shieldFillEl = document.querySelector('[data-hud-shield-fill]');
    if (shieldFillEl) {
      shieldFillEl.style.width = shieldPct + '%';
    }

    var prev = S.uiState.lastHudVitals;
    if (!prev) {
      S.uiState.lastHudVitals = { hp: p.hp, shield: p.shield };
      return;
    }

    var hpDelta = p.hp - prev.hp;
    var shieldDelta = p.shield - prev.shield;
    S.uiState.lastHudVitals = { hp: p.hp, shield: p.shield };

    if (shieldDelta !== 0) {
      spawnVitalDeltaFloat('shield', shieldDelta, 0);
    }
    if (hpDelta !== 0) {
      spawnVitalDeltaFloat('hp', hpDelta, shieldDelta !== 0 ? 110 : 0);
    }
  }

  function ensureHudMounted(hud) {
    if (hud.querySelector('[data-hud-shell]')) {
      return;
    }
    hud.innerHTML = (
      '<div class="hud-top-row" data-hud-shell="1">' +
        '<div class="hud-identity">' +
          '<span class="hud-name" data-hud-name></span>' +
          '<span class="hud-planet-pill" data-hud-planet></span>' +
          '<span class="hud-mission-flag hidden" data-hud-mission-flag>' + U.icon('tabs', 'mission') + ' In Missione</span>' +
        '</div>' +
        '<div class="hud-currencies">' +
          '<div class="hud-chip"><span class="hud-chip-label">' + U.creditsIconHtml() + ' Crediti</span><span class="hud-chip-val val-credits" data-hud-credits></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + U.icon('stats', 'liquids') + ' Liquidi Plusvalenti</span><span class="hud-chip-val val-liquids" data-hud-liquids></span></div>' +
          '<div class="hud-chip hud-chip-hover" data-hover-entity="fuel" data-hover-id="tank" tabindex="0"><span class="hud-chip-label">' + U.fuelIconHtml() + ' Carburante</span><span class="hud-chip-val val-fuel" data-hud-fuel></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + U.icon('stats', 'organics') + ' Composto Organico</span><span class="hud-chip-val val-organics" data-hud-organics></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + U.icon('stats', 'clues') + ' Punti Indizio</span><span class="hud-chip-val val-clues" data-hud-clues></span></div>' +
          '<div class="hud-chip"><span class="hud-chip-label">' + U.icon('stats', 'passepartout') + ' Punti Passepartout</span><span class="hud-chip-val" data-hud-passepartout></span></div>' +
        '</div>' +
      '</div>' +
      '<div class="hud-bars-grid">' +
        '<div class="stat-meter stat-meter-has-tooltip" tabindex="0">' +
          '<div class="stat-meter-head"><span class="stat-meter-title" data-hud-exp-title></span><span class="stat-meter-value" data-hud-exp-value></span></div>' +
          '<div class="progress-track"><div class="progress-fill fill-exp" data-hud-exp-fill></div></div>' +
          '<div class="hud-tooltip hud-tooltip-left" data-hud-exp-tooltip role="tooltip"></div>' +
        '</div>' +
        '<div class="stat-meter stat-meter-vital stat-meter-has-tooltip" tabindex="0">' +
          '<div class="stat-meter-head"><span class="stat-meter-title">' + U.icon('stats', 'hp') + ' Vita</span><span class="stat-meter-value" data-hud-hp-value></span></div>' +
          '<div class="progress-track"><div class="progress-fill fill-hp" data-hud-hp-fill></div></div>' +
          '<div class="hud-tooltip hud-tooltip-center" data-hud-hp-tooltip role="tooltip"></div>' +
          '<div class="hud-float-layer" data-hud-float-layer="hp" aria-hidden="true"></div>' +
        '</div>' +
        '<div class="stat-meter stat-meter-vital">' +
          '<div class="stat-meter-head"><span class="stat-meter-title">' + U.icon('stats', 'shield') + ' Scudo</span><span class="stat-meter-value" data-hud-shield-value></span></div>' +
          '<div class="progress-track"><div class="progress-fill fill-shield" data-hud-shield-fill></div></div>' +
          '<div class="hud-float-layer" data-hud-float-layer="shield" aria-hidden="true"></div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderHud() {
    var hud = document.getElementById('hud-bar');
    if (!hud) {
      return;
    }
    if (typeof S.tickPassiveHeal === 'function') {
      S.tickPassiveHeal();
    }
    ensureHudMounted(hud);

    var p = S.state.player;
    var lv = S.getLevelData(p.level);
    var planet = S.getPlanet(p.planetId);

    var expLabel = lv.nextExp
      ? S.formatNumber(p.exp) + ' / ' + S.formatNumber(lv.nextExp)
      : 'LIV. MAX';
    var expPct = lv.nextExp ? U.percentInt(p.exp, lv.nextExp) : 100;

    var nameEl = hud.querySelector('[data-hud-name]');
    if (nameEl) {
      nameEl.textContent = p.name;
    }
    var planetEl = hud.querySelector('[data-hud-planet]');
    if (planetEl) {
      planetEl.textContent = (planet.icon || U.icon('stats', 'planet')) + ' ' + planet.name;
    }
    var missionFlagEl = hud.querySelector('[data-hud-mission-flag]');
    if (missionFlagEl) {
      missionFlagEl.classList.toggle('hidden', !S.state.mission.active);
    }
    var creditsEl = hud.querySelector('[data-hud-credits]');
    if (creditsEl) {
      creditsEl.textContent = S.formatNumber(p.credits);
    }
    var liquidsEl = hud.querySelector('[data-hud-liquids]');
    if (liquidsEl) {
      liquidsEl.textContent = S.formatNumber(p.liquids);
    }
    var fuelEl = hud.querySelector('[data-hud-fuel]');
    if (fuelEl) {
      var fuelMax = typeof S.getFuelMax === 'function' ? S.getFuelMax() : Math.max(1, S.toInt(p.fuelMax, S.FUEL_DEFAULT_MAX || 100));
      var fuelVal = S.clampInt(p.fuel, 0, fuelMax, 0);
      fuelEl.textContent = U.percentInt(fuelVal, fuelMax) + '%';
    }
    var organicsEl = hud.querySelector('[data-hud-organics]');
    if (organicsEl) {
      organicsEl.textContent = S.formatNumber(p.organics || 0);
    }
    var cluesEl = hud.querySelector('[data-hud-clues]');
    if (cluesEl) {
      cluesEl.textContent = S.formatNumber(p.clues);
    }
    var ppEl = hud.querySelector('[data-hud-passepartout]');
    if (ppEl) {
      ppEl.textContent = S.formatNumber(p.passepartout || 0);
    }
    var expTitleEl = hud.querySelector('[data-hud-exp-title]');
    if (expTitleEl) {
      expTitleEl.textContent = U.icon('stats', 'exp') + ' Livello ' + S.formatNumber(p.level) + ' · EXP';
    }
    var expValEl = hud.querySelector('[data-hud-exp-value]');
    if (expValEl) {
      expValEl.textContent = expLabel;
    }
    var expFillEl = hud.querySelector('[data-hud-exp-fill]');
    if (expFillEl) {
      expFillEl.style.width = expPct + '%';
    }
    var expTipEl = hud.querySelector('[data-hud-exp-tooltip]');
    if (expTipEl) {
      expTipEl.innerHTML = buildExpTooltipHtml(p, lv);
    }

    syncHudVitalsAndFloats(p, lv);
  }

  function renderTabs() {
    var nav = document.getElementById('tab-bar');
    if (!nav) {
      return;
    }
    var active = S.state.ui.activeTab;
    var inMission = S.state.mission.active;
    var inFlight = typeof S.isSpaceFlightActive === 'function' && S.isSpaceFlightActive();
    var selectedDiff = S.state.mission.selectedDifficulty;
    var buttons = nav.querySelectorAll('.tab-btn');
    var i, btn, tabId, isCurrent, isLocked, labelText;
    var labels = {
      map: U.icon('tabs', 'map') + ' Mappa',
      mission: U.icon('tabs', 'mission') + ' Missione',
      ship: U.icon('tabs', 'ship') + ' Nave Spaziale',
      options: U.icon('tabs', 'options') + ' Opzioni'
    };

    for (i = 0; i < buttons.length; i += 1) {
      btn = buttons[i];
      tabId = btn.getAttribute('data-tab');
      isCurrent = tabId === active;
      isLocked = (inMission && tabId !== 'mission') || (inFlight && tabId === 'mission');

      btn.classList.toggle('active', isCurrent);
      btn.classList.toggle('locked-by-mission', isLocked);
      btn.disabled = isLocked;

      labelText = labels[tabId] || tabId;
      if (tabId === 'mission' && selectedDiff > 0 && !inMission) {
        btn.innerHTML = '<span>' + U.escapeHtml(labelText) + '</span><span class="tab-indicator" title="Missione selezionata"></span>';
      } else {
        btn.textContent = labelText;
      }
    }
  }

  function refreshCooldownElements() {
    if (typeof U.syncFlightBannerTick === 'function') {
      U.syncFlightBannerTick();
    }
    if (typeof S.tickPassiveHeal === 'function') {
      S.tickPassiveHeal();
    }

    syncHudVitalsAndFloats(S.state.player, S.getLevelData(S.state.player.level));

    var kinds = ['regen', 'supply'];
    var i, kind, rem, total, pct, btn, fillEl, textEl;
    for (i = 0; i < kinds.length; i += 1) {
      kind = kinds[i];
      btn = document.querySelector('[data-cd-btn="' + kind + '"]');
      if (!btn) {
        continue;
      }
      fillEl = btn.querySelector('[data-cd-fill="' + kind + '"]');
      textEl = btn.querySelector('[data-cd-text="' + kind + '"]');
      rem = S.getCooldownRemaining(kind);
      total = S.toInt(S.COOLDOWN_TARGETS && S.COOLDOWN_TARGETS[kind], kind === 'regen' ? 120 : 240);
      if (rem > 0) {
        pct = U.percentInt(Math.max(0, total - rem), total);
        btn.disabled = true;
        btn.classList.add('is-recharging');
        if (fillEl) {
          fillEl.style.width = pct + '%';
        }
        if (textEl) {
          textEl.textContent = pct + '%';
        }
      } else {
        btn.disabled = false;
        btn.classList.remove('is-recharging');
        if (fillEl) {
          fillEl.style.width = '0%';
        }
        if (textEl) {
          textEl.textContent = kind === 'regen' ? U.icon('modules', 'regen') + ' Rigenera' : U.icon('modules', 'supply') + ' Rifornimenti';
        }
      }
    }

    var globalWeatherCd = typeof S.getActiveWeatherResearchCooldown === 'function'
      ? S.getActiveWeatherResearchCooldown()
      : { active: false, remainingSec: 0 };
    var wBtns = document.querySelectorAll('[data-weather-cd-btn]');
    var wIdx, wBtn, wId, wSt, wDef, wEffRem;
    for (wIdx = 0; wIdx < wBtns.length; wIdx += 1) {
      wBtn = wBtns[wIdx];
      wId = wBtn.getAttribute('data-weather-cd-btn');
      if (!wId || typeof S.getWeatherResearchState !== 'function') {
        continue;
      }
      wSt = S.getWeatherResearchState(wId);
      wDef = typeof S.getWeatherDef === 'function' ? S.getWeatherDef(wId) : null;
      wEffRem = Math.max(wSt.remainingSec || 0, globalWeatherCd.remainingSec || 0);
      if (wEffRem > 0) {
        wBtn.disabled = true;
        wBtn.classList.remove('btn-primary');
        wBtn.classList.add('btn-ghost');
        wBtn.removeAttribute('data-wc-research');
        wBtn.textContent = 'In ricarica: ' + S.formatDuration(wEffRem);
      } else if (!wSt.completed && wSt.analyzed) {
        wBtn.disabled = false;
        wBtn.classList.remove('btn-ghost');
        wBtn.classList.add('btn-primary');
        wBtn.setAttribute('data-wc-research', wId);
        wBtn.textContent = 'Esegui Ricerca (' + S.formatNumber(wDef ? wDef.researchCooldownMin : 15) + ' min)';
      }
    }

    var whTimers = document.querySelectorAll('[data-wh-timer]');
    var wtIdx, wtEl, wtPid, wtRem, needMapRefresh = false;
    for (wtIdx = 0; wtIdx < whTimers.length; wtIdx += 1) {
      wtEl = whTimers[wtIdx];
      wtPid = wtEl.getAttribute('data-wh-timer') || 'earth';
      wtRem = typeof S.getWarehouseServiceRemainingSec === 'function' ? S.getWarehouseServiceRemainingSec(wtPid) : 0;
      if (wtEl.classList.contains('wh-modal-timer')) {
        wtEl.textContent = U.icon('stats', 'turns') + ' ' + S.formatDuration(wtRem);
      } else if (wtEl.classList.contains('wh-map-timer')) {
        if (wtRem > 0) {
          wtEl.textContent = U.icon('stats', 'turns') + ' ' + S.formatDuration(wtRem);
        } else {
          needMapRefresh = true;
        }
      }
    }

    var wcMapTimers = document.querySelectorAll('[data-wc-map-timer]');
    var wcTIdx, wcTEl;
    for (wcTIdx = 0; wcTIdx < wcMapTimers.length; wcTIdx += 1) {
      wcTEl = wcMapTimers[wcTIdx];
      if (globalWeatherCd.remainingSec > 0) {
        wcTEl.textContent = U.icon('stats', 'turns') + ' ' + S.formatDuration(globalWeatherCd.remainingSec);
      } else {
        needMapRefresh = true;
      }
    }

    if (typeof S.getTavernTimeStatus === 'function') {
      var curTavernStatus = S.getTavernTimeStatus((S.state.player && S.state.player.planetId) || 'earth');
      var tavKey = curTavernStatus.period + '|' + (curTavernStatus.isClosingSoon ? '1' : '0') + '|' + (curTavernStatus.isClosed ? '1' : '0');
      if (S.uiState && S.uiState.lastTavernTimeKey && S.uiState.lastTavernTimeKey !== tavKey) {
        if (S.state.ui && S.state.ui.activeTab === 'map') {
          needMapRefresh = true;
        }
        if (S.uiState.activeModalKind === 'location_locanda' && typeof U.refreshTavernModal === 'function') {
          U.refreshTavernModal();
        }
      }
      if (S.uiState) {
        S.uiState.lastTavernTimeKey = tavKey;
      }
      var clockEls = document.querySelectorAll('[data-tavern-clock]');
      var cIdx;
      for (cIdx = 0; cIdx < clockEls.length; cIdx += 1) {
        clockEls[cIdx].textContent = '🕐 ' + curTavernStatus.clockText;
      }
    }

    if (needMapRefresh && typeof U.renderActiveTab === 'function') {
      U.renderActiveTab();
    }
  }

  U.renderHud = renderHud;
  U.renderTabs = renderTabs;
  U.refreshCooldownElements = refreshCooldownElements;
})();
