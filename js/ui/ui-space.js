// js/ui/ui-space.js — Pompa di Rifornimento, Centro Meccanico Spaziale, Ponte di lancio e Banner Traversata
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var fuelPumpSession = {
    planetId: 'earth',
    amount: 1
  };

  var mechanicSession = {
    planetId: 'earth',
    view: 'officina' // 'officina' | 'conversa' | 'ponte'
  };

  function renderFlightBannerHtml() {
    var st = typeof S.getSpaceFlightStatus === 'function' ? S.getSpaceFlightStatus() : null;
    if (!st) {
      return '';
    }
    var fromIcon = (st.fromPlanet && st.fromPlanet.icon) || '🌍';
    var toIcon = (st.toPlanet && st.toPlanet.icon) || '🌕';
    var fromName = (st.fromPlanet && st.fromPlanet.name) || st.fromPlanetId;
    var toName = (st.toPlanet && st.toPlanet.name) || st.toPlanetId;
    var pct = st.progressPct;
    return (
      '<div class="panel panel-highlight flight-banner-panel" data-flight-banner="1">' +
        '<div class="flight-banner-head">' +
          '<span>🚀 Traversata Spaziale in corso</span>' +
        '</div>' +
        '<div class="flight-track-row">' +
          '<span class="flight-body-icon" aria-hidden="true">' + U.escapeHtml(fromIcon) + '</span>' +
          '<div class="flight-lane">' +
            '<div class="flight-lane-line"></div>' +
            '<span class="flight-rocket-marker" data-flight-rocket="1" style="left:' + pct + '%">🚀</span>' +
          '</div>' +
          '<span class="flight-body-icon" aria-hidden="true">' + U.escapeHtml(toIcon) + '</span>' +
        '</div>' +
        '<div class="flight-bar-row">' +
          '<span class="flight-body-name">' + U.escapeHtml(fromName) + '</span>' +
          '<div class="flight-progress-track">' +
            '<div class="flight-progress-fill" data-flight-fill="1" style="width:' + pct + '%"></div>' +
            '<span class="flight-progress-label mono" data-flight-rem="1">' + S.formatNumber(st.remainingSec) + 's</span>' +
          '</div>' +
          '<span class="flight-body-name">' + U.escapeHtml(toName) + '</span>' +
        '</div>' +
        '<p class="flight-banner-note">Puoi utilizzare la Nave Spaziale normalmente mentre aspetti.</p>' +
      '</div>'
    );
  }

  function syncFlightBannerTick() {
    if (typeof S.checkSpaceFlightArrival === 'function') {
      var arr = S.checkSpaceFlightArrival();
      if (arr && arr.arrived) {
        if (typeof U.showToast === 'function') {
          U.showToast('🚀 Sei arrivato su ' + arr.planetName + '!', 'ok');
        }
        if (typeof S.cloudAutoSave === 'function') {
          S.cloudAutoSave('space_flight_arrived');
        }
        if (typeof S.notifyUI === 'function') {
          S.notifyUI();
        }
        return;
      }
    }
    var st = typeof S.getSpaceFlightStatus === 'function' ? S.getSpaceFlightStatus() : null;
    if (!st) {
      return;
    }
    var rockets = document.querySelectorAll('[data-flight-rocket]');
    var fills = document.querySelectorAll('[data-flight-fill]');
    var rems = document.querySelectorAll('[data-flight-rem]');
    var i;
    for (i = 0; i < rockets.length; i += 1) {
      rockets[i].style.left = st.progressPct + '%';
    }
    for (i = 0; i < fills.length; i += 1) {
      fills[i].style.width = st.progressPct + '%';
    }
    for (i = 0; i < rems.length; i += 1) {
      rems[i].textContent = S.formatNumber(st.remainingSec) + 's';
    }
  }

  // --- Pompa di Rifornimento ---

  function renderFuelPumpBodyHtml() {
    var pid = fuelPumpSession.planetId || 'earth';
    var planet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : { name: pid, icon: '🌍' };
    var p = S.state.player;
    var fuelMax = typeof S.getFuelMax === 'function' ? S.getFuelMax() : Math.max(1, S.toInt(p.fuelMax, 100));
    var curFuel = S.clampInt(p.fuel, 0, fuelMax, 0);
    var missing = Math.max(0, fuelMax - curFuel);
    var priceInfo = typeof S.getDailyFuelPrice === 'function' ? S.getDailyFuelPrice(pid) : { unitPrice: 15 };
    var tax = Math.max(0, S.toInt(S.FUEL_TAX_LIQUIDS, 1));
    var curPct = U.percentInt(curFuel, fuelMax);

    if (missing > 0) {
      fuelPumpSession.amount = S.clampInt(fuelPumpSession.amount, 1, missing, missing);
    } else {
      fuelPumpSession.amount = 0;
    }
    var amt = fuelPumpSession.amount;
    var creditsCost = amt * priceInfo.unitPrice;
    var afterFuel = curFuel + amt;
    var afterPct = U.percentInt(afterFuel, fuelMax);
    var canBuy = missing > 0 && amt > 0 && S.toInt(p.credits, 0) >= creditsCost && S.toInt(p.liquids, 0) >= tax;

    var controlsHtml = missing > 0
      ? (
        '<div class="fuel-pump-slider-box">' +
          '<div class="fuel-pump-slider-head">' +
            '<span>Quantità da caricare: <strong class="mono" data-fp-amt="1">+' + S.formatNumber(amt) + '</strong></span>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="btn-fp-fill-max">Fai il pieno (+' + S.formatNumber(missing) + ')</button>' +
          '</div>' +
          '<input type="range" class="inv-pop-range" id="fp-range-input" min="1" max="' + missing + '" step="1" value="' + amt + '" aria-label="Quantità Carburante">' +
        '</div>'
      )
      : '<p class="feedback-line feedback-ok" style="margin:8px 0;">Serbatoio già al 100%!</p>';

    return (
      '<div class="fuel-pump-box">' +
        '<p class="section-subtitle" style="margin:0 0 10px;">Stazione di rifornimento planetaria (' + U.escapeHtml((planet.icon ? planet.icon + ' ' : '') + planet.name) + ').</p>' +
        '<div class="fuel-pump-tank-card">' +
          '<div class="fuel-pump-tank-head">' +
            '<span>' + U.fuelIconHtml() + ' Serbatoio attuale</span>' +
            '<strong class="mono">' + S.formatNumber(curFuel) + ' / ' + S.formatNumber(fuelMax) + ' (' + curPct + '%)</strong>' +
          '</div>' +
          '<div class="progress-track" style="height:10px; margin-top:6px;"><div class="progress-fill fill-exp" style="width:' + curPct + '%"></div></div>' +
        '</div>' +
        '<div class="fuel-pump-price-row">' +
          '<span>Prezzo odierno (aggiornato dopo mezzanotte):</span>' +
          '<strong class="val-credits mono">' + S.formatNumber(priceInfo.unitPrice) + ' ' + U.creditsIconHtml() + ' / unità</strong>' +
        '</div>' +
        controlsHtml +
        '<div class="fuel-pump-summary">' +
          '<div class="fuel-pump-sum-row"><span>Costo Carburante (<span data-fp-sum-qty="1">' + S.formatNumber(amt) + '</span> × ' + S.formatNumber(priceInfo.unitPrice) + ')</span><strong class="val-credits mono" data-fp-credits-cost="1">' + S.formatNumber(creditsCost) + ' ' + U.creditsIconHtml() + '</strong></div>' +
          '<div class="fuel-pump-sum-row"><span>Tassa universale per operazione</span><strong class="val-liquids mono">' + S.formatNumber(tax) + '× ⚗️</strong></div>' +
          '<div class="fuel-pump-sum-row"><span>Dopo il rifornimento</span><strong class="mono" data-fp-after="1">' + S.formatNumber(afterFuel) + ' / ' + S.formatNumber(fuelMax) + ' (' + afterPct + '%)</strong></div>' +
        '</div>' +
        '<div class="btn-row" style="justify-content:flex-end; margin-top:12px;">' +
          '<button type="button" class="btn btn-primary" id="btn-fp-buy"' + (canBuy ? '' : ' disabled') + '>⛽ Rifornisci (+' + S.formatNumber(amt) + ')</button>' +
        '</div>' +
      '</div>'
    );
  }

  function openFuelPumpModal(planetId) {
    fuelPumpSession.planetId = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    var p = S.state.player;
    var fuelMax = typeof S.getFuelMax === 'function' ? S.getFuelMax() : Math.max(1, S.toInt(p.fuelMax, 100));
    var missing = Math.max(0, fuelMax - S.clampInt(p.fuel, 0, fuelMax, 0));
    fuelPumpSession.amount = missing > 0 ? missing : 0;
    U.openModal('⛽ Pompa di Rifornimento', renderFuelPumpBodyHtml(), {
      kind: 'location_fuel_pump'
    });
  }

  function refreshFuelPumpModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_fuel_pump') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      bodyEl.innerHTML = renderFuelPumpBodyHtml();
    }
  }

  function handleFuelPumpInput(e) {
    var range = e.target && e.target.closest ? e.target.closest('#fp-range-input') : null;
    if (!range) {
      return false;
    }
    var p = S.state.player;
    var fuelMax = typeof S.getFuelMax === 'function' ? S.getFuelMax() : Math.max(1, S.toInt(p.fuelMax, 100));
    var curFuel = S.clampInt(p.fuel, 0, fuelMax, 0);
    var missing = Math.max(0, fuelMax - curFuel);
    var amt = S.clampInt(range.value, 1, Math.max(1, missing), 1);
    fuelPumpSession.amount = amt;
    var priceInfo = typeof S.getDailyFuelPrice === 'function' ? S.getDailyFuelPrice(fuelPumpSession.planetId) : { unitPrice: 15 };
    var creditsCost = amt * priceInfo.unitPrice;
    var tax = Math.max(0, S.toInt(S.FUEL_TAX_LIQUIDS, 1));
    var afterFuel = curFuel + amt;
    var afterPct = U.percentInt(afterFuel, fuelMax);

    var amtEl = document.querySelector('[data-fp-amt]');
    if (amtEl) { amtEl.textContent = '+' + S.formatNumber(amt); }
    var sqEl = document.querySelector('[data-fp-sum-qty]');
    if (sqEl) { sqEl.textContent = S.formatNumber(amt); }
    var ccEl = document.querySelector('[data-fp-credits-cost]');
    if (ccEl) { ccEl.innerHTML = S.formatNumber(creditsCost) + ' ' + U.creditsIconHtml(); }
    var afEl = document.querySelector('[data-fp-after]');
    if (afEl) { afEl.textContent = S.formatNumber(afterFuel) + ' / ' + S.formatNumber(fuelMax) + ' (' + afterPct + '%)'; }
    var buyBtn = document.getElementById('btn-fp-buy');
    if (buyBtn) {
      buyBtn.textContent = '⛽ Rifornisci (+' + S.formatNumber(amt) + ')';
      buyBtn.disabled = !(missing > 0 && S.toInt(p.credits, 0) >= creditsCost && S.toInt(p.liquids, 0) >= tax);
    }
    return true;
  }

  function handleFuelPumpClick(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_fuel_pump') {
      return false;
    }
    if (e.target.closest('#btn-fp-fill-max')) {
      var p = S.state.player;
      var fuelMax = typeof S.getFuelMax === 'function' ? S.getFuelMax() : Math.max(1, S.toInt(p.fuelMax, 100));
      fuelPumpSession.amount = Math.max(0, fuelMax - S.clampInt(p.fuel, 0, fuelMax, 0));
      refreshFuelPumpModal();
      return true;
    }
    if (e.target.closest('#btn-fp-buy')) {
      var res = typeof S.buyFuel === 'function' ? S.buyFuel(fuelPumpSession.planetId, fuelPumpSession.amount) : { ok: false, message: 'Servizio non disponibile.' };
      U.showToast(res.message, res.ok ? 'ok' : 'err');
      refreshFuelPumpModal();
      return true;
    }
    return false;
  }

  // --- Centro Meccanico Spaziale (Robert + Moduli + Ponte di lancio) ---

  function renderMechanicOfficinaHtml(pid) {
    var order = S.SHIP_SYSTEM_ORDER || ['propulsor', 'hull', 'tank', 'scanner'];
    var modulesHtml = '';
    var i, sysId, prev, curEffect, nextBlock, btnHtml, compsHtml, j, c, cDef, cIcon;
    for (i = 0; i < order.length; i += 1) {
      sysId = order[i];
      prev = typeof S.getShipSystemUpgradePreview === 'function' ? S.getShipSystemUpgradePreview(sysId) : null;
      if (!prev) {
        continue;
      }
      curEffect = '';
      if (sysId === 'propulsor') {
        curEffect = 'Riduzione tempo attuale: <strong>-' + S.formatWeight(S.getPropulsorTimeReductionPct(prev.currentLevel)) + '%</strong>';
      } else if (sysId === 'tank') {
        curEffect = 'Capienza attuale: <strong>' + S.formatNumber(S.getFuelMax()) + '</strong> unità';
      }
      compsHtml = '';
      if (prev.components && prev.components.length > 0) {
        var parts = [];
        for (j = 0; j < prev.components.length; j += 1) {
          c = prev.components[j];
          cDef = S.ITEMS && S.ITEMS[c.itemId];
          cIcon = cDef ? U.itemIconHtml(cDef, 'row-item-icon') : '';
          parts.push(
            '<span class="mech-cost-chip' + (c.owned >= c.qty ? ' is-ok' : ' is-miss') + '">' +
              cIcon + ' ' + S.formatNumber(c.owned) + ' / ' + S.formatNumber(c.qty) +
            '</span>'
          );
        }
        compsHtml = parts.join(' ');
      }
      if (prev.disabled) {
        nextBlock = '<p class="mech-mod-next">Non ancora disponibile.</p>';
        btnHtml = '<button type="button" class="btn btn-sm" disabled>🔒 Bloccato</button>';
      } else if (!prev.nextLevel) {
        nextBlock = '<p class="mech-mod-next">Livello massimo raggiunto.</p>';
        btnHtml = '<button type="button" class="btn btn-sm" disabled>MAX</button>';
      } else if (!prev.levelCfg) {
        nextBlock = '<p class="mech-mod-next">Livello ' + prev.nextLevel + ': costi e dettagli in arrivo (TBD).</p>';
        btnHtml = '<button type="button" class="btn btn-sm" disabled>🔒 Bloccato</button>';
      } else {
        var crOk = S.toInt(S.state.player.credits, 0) >= prev.creditsCost;
        nextBlock =
          '<p class="mech-mod-next"><strong>Prossimo (Lv. ' + prev.nextLevel + '):</strong> ' + U.escapeHtml(prev.levelCfg.effectText || '') + '</p>' +
          '<div class="mech-cost-row">' +
            '<span class="mech-cost-chip' + (crOk ? ' is-ok' : ' is-miss') + '">' + U.creditsIconHtml() + ' ' + S.formatNumber(prev.creditsCost) + '</span>' +
            compsHtml +
          '</div>';
        if (prev.unlocked) {
          btnHtml = '<button type="button" class="btn btn-primary btn-sm" data-mech-upgrade="' + U.escapeHtml(sysId) + '"' + (prev.canAfford ? '' : ' disabled') + '>Potenzia Lv. ' + prev.nextLevel + '</button>';
        } else {
          btnHtml = '<button type="button" class="btn btn-sm" disabled>🔒 Bloccato</button>';
        }
      }

      modulesHtml += (
        '<div class="mechanic-module-card' + (prev.disabled ? ' is-disabled' : '') + '">' +
          '<div class="mechanic-module-head">' +
            '<span class="mechanic-module-title">' + U.escapeHtml(prev.sysDef.icon + ' ' + prev.sysDef.name) + '</span>' +
            '<strong class="mono mechanic-module-lvl">Lv. ' + prev.currentLevel + ' / ' + prev.maxLevel + '</strong>' +
          '</div>' +
          '<p class="mechanic-module-desc">' + U.escapeHtml(prev.sysDef.description || '') + '</p>' +
          (curEffect ? '<p class="mechanic-module-cur">' + curEffect + '</p>' : '') +
          nextBlock +
          '<div class="mechanic-module-foot">' + btnHtml + '</div>' +
        '</div>'
      );
    }

    var conversaBtn = pid === 'earth'
      ? '<button type="button" class="btn btn-sm" data-mech-view="conversa">💬 Conversa</button>'
      : '';

    return (
      '<div class="mechanic-robert-card">' +
        '<img class="mechanic-robert-portrait" src="assets/npcs/robert.jpg" alt="Robert">' +
        '<div class="mechanic-robert-info">' +
          '<div class="mechanic-robert-name">Robert · Proprietario del Centro Meccanico Spaziale</div>' +
          '<p class="mechanic-robert-quote">«Dimmi cosa vuoi potenziare sulla tua nave, oppure apri il Ponte di lancio per partire!»</p>' +
          '<div class="btn-row" style="margin-top:8px;">' +
            conversaBtn +
            '<button type="button" class="btn btn-primary btn-sm" data-mech-view="ponte">🚀 Ponte di lancio</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="mechanic-modules-grid">' + modulesHtml + '</div>'
    );
  }

  function renderMechanicConversaHtml() {
    var q = typeof S.getRobertQuestState === 'function' ? S.getRobertQuestState() : { stage: 'done' };
    var bodyHtml = '';
    if (q.stage === 'implant') {
      var canAccept = q.hasRadio && q.credits >= q.implantCost;
      bodyHtml = (
        '<p>«Ehi, ' + U.escapeHtml((S.state.player && S.state.player.name) || 'Esploratore') + '! Lascia che dia un\'occhiata a quella <strong>📟 Ricetrasmittente</strong> che ti sei portato dietro… Che scomodità tenersela nello Zaino!»</p>' +
        '<p>«Con <strong>' + S.formatNumber(q.implantCost) + ' ' + U.creditsIconHtml() + ' Crediti</strong> posso impiantartela direttamente sotto pelle: niente peso nello Zaino, e la frequenza resta fissa sulla mia. Così se hai un guasto passo a prenderti io col carroattrezzi spaziale!»</p>' +
        '<div class="btn-row" style="margin-top:12px;">' +
          '<button type="button" class="btn btn-primary" id="btn-robert-implant"' + (canAccept ? '' : ' disabled') + '>Accetta impianto (' + S.formatNumber(q.implantCost) + ' Crediti)</button>' +
        '</div>' +
        (!q.hasRadio ? '<p class="feedback-line feedback-err">Serve la 📟 Ricetrasmittente nello Zaino.</p>' : '')
      );
    } else if (q.stage === 'parts') {
      var mechNeed = q.required.parti_meccaniche;
      var elecNeed = q.required.parti_elettroniche;
      var mechDel = q.delivered.parti_meccaniche;
      var elecDel = q.delivered.parti_elettroniche;
      var mechOwned = q.owned.parti_meccaniche;
      var elecOwned = q.owned.parti_elettroniche;
      var canGive = (mechDel < mechNeed && mechOwned > 0) || (elecDel < elecNeed && elecOwned > 0);
      bodyHtml = (
        '<p>«Fatto! Adesso la tua radio è al sicuro sotto pelle… però c\'è un problema: mancano alcuni pezzi al Ponte di lancio, persi durante lo scontro col Leviatano.»</p>' +
        '<p>«Torna al <strong>Nido del Leviatano (Difficoltà 4)</strong> per recuperare i componenti che servono. Puoi consegnarli anche un po\' alla volta:»</p>' +
        '<ul class="mechanic-quest-list">' +
          '<li>' + U.itemIconHtml(S.ITEMS.parti_meccaniche, 'row-item-icon') + ' Parti Meccaniche: <strong class="mono">' + mechDel + ' / ' + mechNeed + '</strong> <span class="muted">(disponibili: ' + mechOwned + ')</span></li>' +
          '<li>' + U.itemIconHtml(S.ITEMS.parti_elettroniche, 'row-item-icon') + ' Parti Elettroniche: <strong class="mono">' + elecDel + ' / ' + elecNeed + '</strong> <span class="muted">(disponibili: ' + elecOwned + ')</span></li>' +
        '</ul>' +
        '<div class="btn-row" style="margin-top:12px;">' +
          '<button type="button" class="btn btn-primary" id="btn-robert-deliver-parts"' + (canGive ? '' : ' disabled') + '>Consegna componenti disponibili</button>' +
        '</div>'
      );
    } else {
      bodyHtml = (
        '<p>«Tutto funziona come un orologio svizzero! La tua radio è collegata alla mia frequenza e il <strong>Ponte di lancio</strong> è pienamente operativo.»</p>' +
        '<div class="btn-row" style="margin-top:12px;">' +
          '<button type="button" class="btn btn-primary" data-mech-view="ponte">🚀 Apri Ponte di lancio</button>' +
        '</div>'
      );
    }

    return (
      '<div class="tavern-subview-bar">' +
        '<button type="button" class="btn btn-sm btn-ghost" data-mech-view="officina">← Torna all\'Officina</button>' +
        '<span class="tavern-subview-title">💬 <strong>Conversazione con Robert</strong></span>' +
      '</div>' +
      '<div class="mechanic-robert-card">' +
        '<img class="mechanic-robert-portrait" src="assets/npcs/robert.jpg" alt="Robert">' +
        '<div class="mechanic-robert-info">' + bodyHtml + '</div>' +
      '</div>'
    );
  }

  function renderMechanicLaunchpadHtml(pid) {
    var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(pid) : S.PLANETS.earth;
    var fuelMax = typeof S.getFuelMax === 'function' ? S.getFuelMax() : 100;
    var fuelVal = S.clampInt(S.state.player.fuel, 0, fuelMax, 0);
    var fuelPct = U.percentInt(fuelVal, fuelMax);
    var hullLvl = typeof S.getShipSystemLevel === 'function' ? S.getShipSystemLevel('hull') : 1;
    var unlocked = typeof S.isLaunchpadUnlocked === 'function' ? S.isLaunchpadUnlocked(pid) : true;
    var inFlight = typeof S.isSpaceFlightActive === 'function' && S.isSpaceFlightActive();
    var order = S.PLANET_ORDER || Object.keys(S.PLANETS || {});
    var cardsHtml = '';
    var i, bid, body, isHere, route, effSec, reqHull, canLaunch, reason;

    for (i = 0; i < order.length; i += 1) {
      bid = order[i];
      body = S.PLANETS && S.PLANETS[bid];
      if (!body) {
        continue;
      }
      isHere = bid === pid;
      if (isHere) {
        cardsHtml += (
          '<div class="launchpad-card is-here">' +
            '<div>' +
              '<div class="launchpad-card-title">' + U.escapeHtml((body.icon || '🌍') + ' ' + body.name) + ' <span class="muted">(' + U.escapeHtml(body.bodyType || 'Pianeta') + ')</span></div>' +
              '<p class="launchpad-card-desc">' + U.escapeHtml(body.description || '') + '</p>' +
            '</div>' +
            '<span class="launchpad-here-tag">[Ora sei qui]</span>' +
          '</div>'
        );
        continue;
      }
      route = curPlanet && curPlanet.travelRoutes ? curPlanet.travelRoutes[bid] : null;
      if (!route) {
        continue;
      }
      effSec = typeof S.getEffectiveFlightDurationSec === 'function' ? S.getEffectiveFlightDurationSec(route.durationSec) : route.durationSec;
      reqHull = Math.max(1, S.toInt(route.requiredHullLevel, 1));
      canLaunch = unlocked && !inFlight && hullLvl >= reqHull && fuelVal >= route.fuelCost;
      reason = '';
      if (!unlocked) {
        reason = 'Sblocca parlando con Robert (💬 Conversa).';
      } else if (inFlight) {
        reason = 'Traversata già in corso.';
      } else if (hullLvl < reqHull) {
        reason = 'Richiede 🚀 Scafo Lv. ' + reqHull + '.';
      } else if (fuelVal < route.fuelCost) {
        reason = 'Carburante insufficiente.';
      }

      cardsHtml += (
        '<div class="launchpad-card">' +
          '<div>' +
            '<div class="launchpad-card-title">' + U.escapeHtml((body.icon || '🌕') + ' ' + body.name) + ' <span class="muted">(' + U.escapeHtml(body.bodyType || 'Corpo celeste') + ')</span></div>' +
            '<div class="launchpad-card-meta">' +
              '<span>' + U.fuelIconHtml() + ' Carburante: <strong class="mono">' + S.formatNumber(route.fuelCost) + '</strong></span>' +
              '<span>⌛ Tempo di volo: <strong class="mono">' + S.formatNumber(effSec) + 's</strong></span>' +
              '<span>🚀 Scafo richiesto: <strong class="mono">Lv. ' + reqHull + '</strong></span>' +
            '</div>' +
            (reason ? '<p class="launchpad-card-reason">' + U.escapeHtml(reason) + '</p>' : '') +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-launch-to="' + U.escapeHtml(bid) + '"' + (canLaunch ? '' : ' disabled') + '>🚀 Decolla</button>' +
        '</div>'
      );
    }

    var previews = S.LAUNCHPAD_PREVIEW_BODIES || [];
    for (i = 0; i < previews.length; i += 1) {
      var pr = previews[i];
      cardsHtml += (
        '<div class="launchpad-card is-locked">' +
          '<div>' +
            '<div class="launchpad-card-title">' + U.escapeHtml((pr.icon || '🔴') + ' ' + pr.name) + ' <span class="muted">(' + U.escapeHtml(pr.bodyType || 'Pianeta') + ')</span></div>' +
            '<p class="launchpad-card-desc">' + U.escapeHtml(pr.description || 'In arrivo.') + '</p>' +
          '</div>' +
          '<button type="button" class="btn btn-sm" disabled>In arrivo</button>' +
        '</div>'
      );
    }

    return (
      '<div class="tavern-subview-bar">' +
        '<button type="button" class="btn btn-sm btn-ghost" data-mech-view="officina">← Torna all\'Officina</button>' +
        '<span class="tavern-subview-title">🚀 <strong>Ponte di lancio</strong></span>' +
        '<span class="tavern-res-item mono">' + U.fuelIconHtml() + ' ' + S.formatNumber(fuelVal) + ' / ' + S.formatNumber(fuelMax) + ' (' + fuelPct + '%)</span>' +
      '</div>' +
      '<div class="launchpad-list">' + cardsHtml + '</div>'
    );
  }

  function renderMechanicBodyHtml() {
    var pid = mechanicSession.planetId || 'earth';
    var inner = '';
    if (mechanicSession.view === 'conversa') {
      inner = renderMechanicConversaHtml();
    } else if (mechanicSession.view === 'ponte') {
      inner = renderMechanicLaunchpadHtml(pid);
    } else {
      inner = renderMechanicOfficinaHtml(pid);
    }
    return '<div class="mechanic-view-stage">' + inner + '</div>';
  }

  function openMechanicModal(planetId) {
    var pid = planetId || (S.state.player && S.state.player.planetId) || 'earth';
    if (pid === 'earth' && !(typeof S.hasStoryFlag === 'function' && S.hasStoryFlag('earth_boss_leviathan_defeated'))) {
      U.openModal(
        '👨‍🔧 Centro Meccanico Spaziale',
        '<p class="section-subtitle" style="margin:0;">Non c\'è nessuno, anche se la porta è stata lasciata stranamente aperta... meglio non entrare.</p>',
        { kind: 'location_message_meccanico_spaziale' }
      );
      return;
    }
    mechanicSession.planetId = pid;
    mechanicSession.view = 'officina';
    U.openModal('👨‍🔧 Centro Meccanico Spaziale', renderMechanicBodyHtml(), {
      kind: 'location_mechanic',
      size: 'lg'
    });
  }

  function refreshMechanicModal() {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_mechanic') {
      return;
    }
    var bodyEl = document.getElementById('modal-body');
    if (bodyEl) {
      if (typeof U.replaceHtmlPreservingScroll === 'function') {
        U.replaceHtmlPreservingScroll(bodyEl, renderMechanicBodyHtml());
      } else {
        bodyEl.innerHTML = renderMechanicBodyHtml();
      }
    }
  }

  function handleMechanicModalClick(e) {
    if (!S.uiState || S.uiState.activeModalKind !== 'location_mechanic') {
      return false;
    }
    var viewBtn = e.target.closest('[data-mech-view]');
    if (viewBtn) {
      mechanicSession.view = viewBtn.getAttribute('data-mech-view') || 'officina';
      refreshMechanicModal();
      return true;
    }
    var upgBtn = e.target.closest('[data-mech-upgrade]');
    if (upgBtn) {
      var upgRes = typeof S.upgradeShipSystem === 'function' ? S.upgradeShipSystem(upgBtn.getAttribute('data-mech-upgrade')) : { ok: false, message: 'Azione non disponibile.' };
      U.showToast(upgRes.message, upgRes.ok ? 'ok' : 'err');
      refreshMechanicModal();
      return true;
    }
    if (e.target.closest('#btn-robert-implant')) {
      var impRes = typeof S.acceptRobertRadioImplant === 'function' ? S.acceptRobertRadioImplant() : { ok: false, message: 'Azione non disponibile.' };
      U.showToast(impRes.message, impRes.ok ? 'ok' : 'err');
      refreshMechanicModal();
      return true;
    }
    if (e.target.closest('#btn-robert-deliver-parts')) {
      var delRes = typeof S.deliverRobertParts === 'function' ? S.deliverRobertParts() : { ok: false, message: 'Azione non disponibile.' };
      U.showToast(delRes.message, delRes.ok ? 'ok' : 'err');
      refreshMechanicModal();
      return true;
    }
    var launchBtn = e.target.closest('[data-launch-to]');
    if (launchBtn) {
      var launchRes = typeof S.startSpaceFlight === 'function' ? S.startSpaceFlight(launchBtn.getAttribute('data-launch-to')) : { ok: false, message: 'Azione non disponibile.' };
      U.showToast(launchRes.message, launchRes.ok ? 'ok' : 'err');
      if (launchRes.ok) {
        U.closeModal();
      } else {
        refreshMechanicModal();
      }
      return true;
    }
    return false;
  }

  U.renderFlightBannerHtml = renderFlightBannerHtml;
  U.syncFlightBannerTick = syncFlightBannerTick;
  U.openFuelPumpModal = openFuelPumpModal;
  U.refreshFuelPumpModal = refreshFuelPumpModal;
  U.handleFuelPumpInput = handleFuelPumpInput;
  U.handleFuelPumpClick = handleFuelPumpClick;
  U.openMechanicModal = openMechanicModal;
  U.refreshMechanicModal = refreshMechanicModal;
  U.handleMechanicModalClick = handleMechanicModalClick;
})();
