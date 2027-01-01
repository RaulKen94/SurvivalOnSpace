// js/ui/ui-tooltips.js — Sistema unificato tooltip hover globale (#entity-tooltip)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var tooltipAnchorEl = null;
  var tooltipInitialized = false;

  function renderEntityHoverHtml(kind, id, opts) {
    if (kind === 'ammo') {
      var unitAmmoW = S.fromWeightTenths(S.toWeightTenths(S.AMMO_WEIGHT));
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + U.ammoIconHtml() + ' Munizioni</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(unitAmmoW) + ' pt.</span>' +
        '</div>' +
        '<div class="entity-tt-desc">Munizioni per il fucile spaziale (' + S.formatWeight(S.AMMO_WEIGHT) + ' pt. ciascuna; capienza infinita in Stiva e Magazzino).</div>'
      );
    }

    if (kind === 'item') {
      var def = S.ITEMS[id];
      if (!def) {
        return '';
      }
      var unitW = S.fromWeightTenths(S.toWeightTenths(def.weight));
      var itemIcon = U.itemIconHtml(def);
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + (itemIcon ? itemIcon + ' ' : '') + U.escapeHtml(def.name) + '</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="weight-text">' + U.weightIconHtml() + ' ' + S.formatWeight(unitW) + ' pt.</span>' +
        '</div>' +
        '<div class="entity-tt-desc">' + U.renderRichTextHtml(def.description || '') + '</div>'
      );
    }

    if (kind === 'inv_weight') {
      var isCargoZone = id === 'cargo';
      var isWarehouseZone = id === 'warehouse';
      var curPid = (S.state.player && S.state.player.planetId) || 'earth';
      var ammoW = isWarehouseZone
        ? (typeof S.getWarehouseAmmoWeight === 'function' ? S.getWarehouseAmmoWeight(curPid) : 0)
        : (isCargoZone ? S.getCargoAmmoWeight() : S.getBackpackAmmoWeight());
      var compW = isWarehouseZone
        ? (typeof S.getWarehouseComponentsWeight === 'function' ? S.getWarehouseComponentsWeight(curPid) : 0)
        : (isCargoZone
          ? (typeof S.getCargoComponentsWeight === 'function' ? S.getCargoComponentsWeight() : 0)
          : (typeof S.getBackpackComponentsWeight === 'function' ? S.getBackpackComponentsWeight() : 0));
      var regItemsW = isWarehouseZone
        ? (typeof S.getWarehouseRegularItemsWeight === 'function' ? S.getWarehouseRegularItemsWeight(curPid) : 0)
        : (isCargoZone
          ? S.getCargoItemsWeight()
          : (typeof S.getBackpackRegularItemsWeight === 'function' ? S.getBackpackRegularItemsWeight() : S.getBackpackItemsWeight()));
      var totalShownW = isWarehouseZone
        ? (typeof S.getWarehouseItemsWeight === 'function' ? S.getWarehouseItemsWeight(curPid) : 0)
        : (isCargoZone ? regItemsW : S.getBackpackTotalWeight());
      var maxW = isWarehouseZone
        ? (typeof S.getWarehouseMaxWeight === 'function' ? S.getWarehouseMaxWeight(curPid) : 500)
        : (isCargoZone ? S.getCargoMaxWeight() : S.state.backpack.maxWeight);
      var titleLabel = isWarehouseZone
        ? (U.icon('modules', 'warehouse') + ' Peso Magazzino')
        : (isCargoZone ? (U.icon('modules', 'cargo') + ' Peso Stiva') : (U.icon('modules', 'backpack') + ' Peso Zaino'));
      var wIc = U.weightIconHtml();
      var ammoNote = isWarehouseZone
        ? ' <span class="entity-tt-note">(escluse dal limite Magazzino)</span>'
        : (isCargoZone ? ' <span class="entity-tt-note">(escluse dal limite Stiva)</span>' : '');
      var compNote = isWarehouseZone
        ? ' <span class="entity-tt-note">(esclusi dal limite Magazzino)</span>'
        : (isCargoZone ? ' <span class="entity-tt-note">(esclusi dal limite Stiva)</span>' : '');
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + U.escapeHtml(titleLabel) + '</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="weight-text">' + wIc + ' ' + S.formatWeight(totalShownW) + ' / ' + S.formatWeight(maxW) + ' pt.</span>' +
        '</div>' +
        '<div class="entity-tt-desc entity-tt-breakdown">' +
          '<div class="entity-tt-row"><span>' + U.ammoIconHtml() + ' Munizioni:</span><span class="weight-text">' + wIc + ' ' + S.formatWeight(ammoW) + ' pt.</span>' + ammoNote + '</div>' +
          '<div class="entity-tt-row"><span>🔗 Componenti:</span><span class="weight-text">' + wIc + ' ' + S.formatWeight(compW) + ' pt.</span>' + compNote + '</div>' +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('modules', 'cargo') + ' Oggetti:') + '</span><span class="weight-text">' + wIc + ' ' + S.formatWeight(regItemsW) + ' pt.</span></div>' +
        '</div>'
      );
    }

    if (kind === 'equip') {
      var model = S.EQUIP_MODELS[id];
      if (!model) {
        return '';
      }
      var slotMeta = S.EQUIP_SLOTS[model.slot] || null;
      var eqIcon = slotMeta && slotMeta.icon ? slotMeta.icon + ' ' : '';
      var hasDd = opts && opts.dd !== null && opts.dd !== undefined && opts.dd !== '';
      var ddText = hasDd
        ? (S.formatNumber(opts.dd) + ' / ' + S.formatNumber(model.maxDd))
        : S.formatNumber(model.maxDd);
      var eqExtraHtml = '';
      if (model.slot === 'helmet' && model.visionRange) {
        eqExtraHtml = '<div class="entity-tt-row"><span>👁️ Vista:</span><span><strong>' + S.formatNumber(model.visionRange) + '</strong></span></div>';
      } else if (model.slot === 'rifle' && model.maxTargets) {
        eqExtraHtml = '<div class="entity-tt-row"><span>🎯 Target max:</span><span><strong>' + S.formatNumber(model.maxTargets) + '</strong> · Range: <strong>' + S.formatNumber(model.range || 5) + '</strong></span></div>';
      }
      return (
        '<div class="entity-tt-head">' +
          '<span class="equip-text-' + U.escapeHtml(model.slot) + '"><strong class="entity-tt-name">' + U.escapeHtml(eqIcon + model.name) + '</strong></span>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-meta">V: ' + S.formatNumber(model.score) + '</span>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-meta">' + ddText + ' ' + U.ddIconHtml() + '</span>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-credits">' + U.creditsIconHtml() + ' ' + S.formatNumber(model.sellPrice) + '</span>' +
        '</div>' +
        '<div class="entity-tt-desc">' + U.renderRichTextHtml(model.description || '') + eqExtraHtml + '</div>'
      );
    }

    if (kind === 'alien') {
      var aDef = typeof S.getAlienDef === 'function' ? S.getAlienDef(id) : null;
      if (!aDef) {
        return '';
      }
      var alienPid = (S.state && S.state.mission && S.state.mission.planetId) || (S.state && S.state.player && S.state.player.planetId) || 'earth';
      var curPlanet = typeof S.getPlanet === 'function' ? S.getPlanet(alienPid) : null;
      var curDiff = (S.state && S.state.mission && S.state.mission.selectedDifficulty) || 3;
      var curMCfg = curPlanet && curPlanet.missions ? curPlanet.missions[curDiff] : null;
      var dmgText = '';
      if (!aDef.isMutant) {
        dmgText = S.formatNumber(curMCfg ? curMCfg.enemyDamage : 3) + ' / turno';
      } else if (S.toInt(aDef.attackRange, 0) <= 0) {
        dmgText = 'Nessuno (non attacca)';
      } else {
        var effMutDmg = Math.max(0, S.toInt(aDef.baseDamage, 0) + (curPlanet ? S.toInt(curPlanet.mutantDamageBonus, 0) : 0));
        dmgText = S.formatNumber(effMutDmg) + ' / turno (Range ' + S.formatNumber(aDef.attackRange) + ')';
      }
      var trigHtml = '';
      if (Array.isArray(aDef.triggers) && aDef.triggers.length > 0) {
        var ti, tr, stDef;
        for (ti = 0; ti < aDef.triggers.length; ti += 1) {
          tr = aDef.triggers[ti];
          stDef = typeof S.getStatusDef === 'function' ? S.getStatusDef(tr.statusId) : null;
          trigHtml += '<div class="entity-tt-row"><span>Trigger ' + U.escapeHtml(tr.slot) + ' (Range ' + S.formatNumber(tr.range) + '):</span><span><strong>' + S.formatNumber(tr.chance) + '%</strong> <em>' + U.escapeHtml(stDef ? stDef.name : tr.statusId) + '</em></span></div>';
        }
      }
      var hpShown = opts && opts.hp !== null && opts.hp !== undefined ? (S.formatNumber(opts.hp) + '/' + S.formatNumber(aDef.hp)) : S.formatNumber(aDef.hp);
      var shShown = opts && opts.shield !== null && opts.shield !== undefined ? (S.formatNumber(opts.shield) + '/' + S.formatNumber(aDef.shield)) : S.formatNumber(aDef.shield);
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + (aDef.isMutant ? '☣️ ' : '👽 ') + U.escapeHtml(aDef.name) + '</strong>' +
          (opts && opts.pos ? '<span class="entity-tt-sep">·</span><span class="entity-tt-meta">Slot #' + S.formatNumber(opts.pos) + '</span>' : '') +
        '</div>' +
        '<div class="entity-tt-desc entity-tt-breakdown">' +
          '<div class="entity-tt-row"><span>' + U.icon('stats', 'hp') + ' Vita / ' + U.icon('stats', 'shield') + ' Scudo:</span><span><strong>' + hpShown + '</strong> / <strong>' + shShown + '</strong></span></div>' +
          '<div class="entity-tt-row"><span>Danno:</span><span><strong>' + U.escapeHtml(dmgText) + '</strong></span></div>' +
          '<div class="entity-tt-row"><span>Range attacco:</span><span><strong>' + S.formatNumber(aDef.attackRange) + '</strong></span></div>' +
          '<div class="entity-tt-row"><span>Meteo:</span><span>Immune</span></div>' +
          trigHtml +
          (opts && opts.targeted ? '<div class="entity-tt-row"><span>🎯 Target Fucile:</span><span><strong>Agganciato</strong> (trascina su un altro mutato per spostare)</span></div>' : '') +
        '</div>'
      );
    }

    if (kind === 'book') {
      var book = typeof S.getBook === 'function' ? S.getBook(id) : null;
      if (!book) {
        return '';
      }
      var isOpened = typeof S.isBookOpened === 'function' && S.isBookOpened(id);
      var title = book.title + (book.chapter ? ' [Capitolo ' + book.chapter + ']' : '');
      var val = S.toInt(book.valueCredits, 1000);
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + U.escapeHtml((U.icon('items', 'book') || '📖') + ' ' + title) + '</strong>' +
          '<span class="entity-tt-sep">·</span>' +
          '<span class="entity-tt-credits">' + U.creditsIconHtml() + ' ' + S.formatNumber(val) + '</span>' +
        '</div>' +
        '<div class="entity-tt-desc">' + U.escapeHtml(isOpened ? (book.effectText || '') : 'Libro da collezione — leggilo nella Biblioteca di bordo.') + '</div>'
      );
    }

    if (kind === 'status') {
      return typeof U.renderStatusHoverHtml === 'function' ? U.renderStatusHoverHtml(id, opts) : '';
    }

    if (kind === 'weather') {
      return typeof U.renderWeatherHoverHtml === 'function' ? U.renderWeatherHoverHtml(id, opts) : '';
    }

    if (kind === 'weather_briefing') {
      return typeof U.renderBriefingWeatherHoverHtml === 'function' ? U.renderBriefingWeatherHoverHtml(id, opts) : '';
    }

    if (kind === 'drop_chance') {
      if (opts && opts.bossGrant) {
        return (
          '<div class="entity-tt-head">' +
            '<strong class="entity-tt-name">% Drop: BossGrant</strong>' +
          '</div>'
        );
      }
      var cBase = opts && opts.base !== null && opts.base !== undefined ? S.toInt(opts.base, 0) : 0;
      var cBonus = opts && opts.bonus !== null && opts.bonus !== undefined ? S.toInt(opts.bonus, 0) : 0;
      var cEff = opts && opts.eff !== null && opts.eff !== undefined ? S.toInt(opts.eff, cBase) : cBase;
      var cBookIcon = U.escapeHtml(U.icon('items', 'book') || '📖');
      if (cBonus !== 0) {
        return (
          '<div class="entity-tt-head">' +
            '<strong class="entity-tt-name">% Drop: ' + S.formatNumber(cEff) + '% = ' + S.formatNumber(cBase) + '% ' + (cBonus >= 0 ? '+ ' : '- ') + S.formatNumber(Math.abs(cBonus)) + '% (' + cBookIcon + ')</strong>' +
          '</div>'
        );
      }
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">% Drop: ' + S.formatNumber(cEff) + '%</strong>' +
        '</div>'
      );
    }

    if (kind === 'drop_qty') {
      var qBase = opts && opts.base !== null && opts.base !== undefined ? S.toInt(opts.base, 1) : 1;
      var qBonus = opts && opts.bonus !== null && opts.bonus !== undefined ? S.toInt(opts.bonus, 0) : 0;
      var qEff = opts && opts.eff !== null && opts.eff !== undefined ? S.toInt(opts.eff, qBase) : qBase;
      var qBookIcon = U.escapeHtml(U.icon('items', 'book') || '📖');
      if (qBonus !== 0) {
        return (
          '<div class="entity-tt-head">' +
            '<strong class="entity-tt-name">Drop: ' + S.formatNumber(qEff) + ' = ' + S.formatNumber(qBase) + ' ' + (qBonus >= 0 ? '+ ' : '- ') + S.formatNumber(Math.abs(qBonus)) + ' (' + qBookIcon + ')</strong>' +
          '</div>'
        );
      }
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">Drop: ' + S.formatNumber(qEff) + '</strong>' +
        '</div>'
      );
    }

    if (kind === 'recap_player_status') {
      var p = S.state.player;
      var lv = S.getLevelData(p.level);
      var eq = (S.state.equipment && S.state.equipment.equipped) || {};
      var ddIc = U.ddIconHtml();
      function eqRowHtml(slotKey, label) {
        var inst = eq[slotKey];
        var ic = U.escapeHtml(U.icon('equip', slotKey));
        if (!inst) {
          return '<div class="entity-tt-row"><span>' + ic + ' ' + U.escapeHtml(label) + ':</span><span class="mono">Non equipaggiato</span></div>';
        }
        var mod = S.EQUIP_MODELS && S.EQUIP_MODELS[inst.modelId];
        var maxDd = mod ? mod.maxDd : 0;
        return '<div class="entity-tt-row"><span>' + ic + ' ' + U.escapeHtml(label) + ':</span><span class="mono">' + ddIc + ' ' + S.formatNumber(inst.dd) + ' / ' + S.formatNumber(maxDd) + '</span></div>';
      }
      var expText = lv.nextExp
        ? (S.formatNumber(p.exp) + ' / ' + S.formatNumber(lv.nextExp))
        : 'LIV. MAX';
      return (
        '<div class="entity-tt-desc entity-tt-breakdown">' +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('stats', 'hp')) + ' Vita:</span><span class="mono">' + S.formatNumber(p.hp) + ' / ' + S.formatNumber(lv.maxHp) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('stats', 'shield')) + ' Scudo:</span><span class="mono">' + S.formatNumber(p.shield) + ' / ' + S.formatNumber(lv.maxShield) + '</span></div>' +
          eqRowHtml('helmet', 'Casco') +
          eqRowHtml('suit', 'Tuta') +
          eqRowHtml('boots', 'Stivali') +
          eqRowHtml('rifle', 'Fucile') +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('stats', 'exp')) + ' EXP attuale:</span><span class="mono">' + U.escapeHtml(expText) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + U.creditsIconHtml() + ' Crediti:</span><span class="mono">' + S.formatNumber(p.credits) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('stats', 'liquids')) + ' Liquidi Plusvalenti:</span><span class="mono">' + S.formatNumber(p.liquids) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + U.fuelIconHtml() + ' Carburante:</span><span class="mono">' + S.formatNumber(p.fuel || 0) + ' / ' + S.formatNumber(Math.max(1, S.toInt(p.fuelMax, S.FUEL_DEFAULT_MAX || 100))) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('stats', 'organics')) + ' Composto Organico:</span><span class="mono">' + S.formatNumber(p.organics || 0) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('stats', 'clues')) + ' Punti Indizio:</span><span class="mono">' + S.formatNumber(p.clues) + '</span></div>' +
          '<div class="entity-tt-row"><span>' + U.escapeHtml(U.icon('stats', 'passepartout')) + ' Punti Passepartout:</span><span class="mono">' + S.formatNumber(p.passepartout || 0) + '</span></div>' +
        '</div>'
      );
    }

    if (kind === 'fuel') {
      var fp = S.state && S.state.player ? S.state.player : {};
      var fMax = Math.max(1, S.toInt(fp.fuelMax, S.FUEL_DEFAULT_MAX || 100));
      var fCur = S.clampInt(fp.fuel, 0, fMax, 0);
      var fPct = U.percentInt(fCur, fMax);
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">' + U.fuelIconHtml() + ' Serbatoio Carburante</strong>' +
        '</div>' +
        '<div class="entity-tt-meta">' +
          '<div class="entity-tt-row"><span>Livello attuale:</span><span class="mono">' + S.formatNumber(fCur) + ' / ' + S.formatNumber(fMax) + ' (' + fPct + '%)</span></div>' +
        '</div>'
      );
    }

    if (kind === 'daily_bonus') {
      var rewards = typeof S.getDailyBonusRewards === 'function' ? S.getDailyBonusRewards() : { bootsDd: 3, passepartout: 0, items: [] };
      var liHtml = '<li>+' + S.formatNumber(rewards.bootsDd) + ' ' + U.ddIconHtml() + ' agli Stivali</li>';
      if (rewards.passepartout > 0) {
        liHtml += '<li>+' + S.formatNumber(rewards.passepartout) + ' ' + U.escapeHtml(U.icon('stats', 'passepartout')) + ' Punti Passepartout</li>';
      }
      if (Array.isArray(rewards.items) && rewards.items.length > 0) {
        var di, dEntry, dDef, dIcon;
        for (di = 0; di < rewards.items.length; di += 1) {
          dEntry = rewards.items[di];
          dDef = dEntry && dEntry.itemId && S.ITEMS ? S.ITEMS[dEntry.itemId] : null;
          if (!dDef) { continue; }
          dIcon = U.itemIconHtml(dDef);
          liHtml += '<li>+' + S.formatNumber(dEntry.qty || 1) + '× ' + (dIcon ? dIcon + ' ' : '') + U.escapeHtml(dDef.name) + '</li>';
        }
      }
      return (
        '<div class="entity-tt-head">' +
          '<strong class="entity-tt-name">Ricompense:</strong>' +
        '</div>' +
        '<ul class="entity-tt-bullet-list">' + liHtml + '</ul>'
      );
    }

    return '';
  }

  function ensureEntityTooltipEl() {
    var el = document.getElementById('entity-tooltip');
    if (!el && typeof document !== 'undefined' && document.body) {
      el = document.createElement('div');
      el.id = 'entity-tooltip';
      el.className = 'entity-tooltip hidden';
      el.setAttribute('role', 'tooltip');
      document.body.appendChild(el);
    }
    return el;
  }

  function hideEntityTooltip() {
    tooltipAnchorEl = null;
    var el = typeof document !== 'undefined' ? document.getElementById('entity-tooltip') : null;
    if (el) {
      el.classList.add('hidden');
      el.innerHTML = '';
    }
  }

  function positionEntityTooltip(el, anchorEl) {
    var rect = anchorEl.getBoundingClientRect();
    var tipRect = el.getBoundingClientRect();
    var margin = 10;
    var left = rect.left;
    if (left + tipRect.width > window.innerWidth - margin) {
      left = window.innerWidth - tipRect.width - margin;
    }
    if (left < margin) {
      left = margin;
    }
    var top = rect.bottom + 6;
    if (top + tipRect.height > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - tipRect.height - 6);
    }
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function showEntityTooltip(anchorEl) {
    if (!anchorEl) {
      hideEntityTooltip();
      return;
    }
    if (S.uiState && (S.uiState.draggingInventoryItem || S.uiState.draggingLootEntryId || S.uiState.dragQtyPopover)) {
      hideEntityTooltip();
      return;
    }
    var kind = anchorEl.getAttribute('data-hover-entity');
    var id = anchorEl.getAttribute('data-hover-id');
    var qtyAttr = anchorEl.getAttribute('data-hover-qty');
    var ddAttr = anchorEl.getAttribute('data-hover-dd');
    var cargoAttr = anchorEl.getAttribute('data-hover-cargo');
    var turnsAttr = anchorEl.getAttribute('data-hover-turns');
    var slotAttr = anchorEl.getAttribute('data-hover-slot');
    var glossaryAttr = anchorEl.getAttribute('data-hover-glossary');
    var planetAttr = anchorEl.getAttribute('data-hover-planet') || '';
    var baseAttr = anchorEl.getAttribute('data-hover-base');
    var bonusAttr = anchorEl.getAttribute('data-hover-bonus');
    var effAttr = anchorEl.getAttribute('data-hover-eff');
    var bossGrantAttr = anchorEl.getAttribute('data-hover-boss-grant');
    var hpAttr = anchorEl.getAttribute('data-hover-hp');
    var shieldAttr = anchorEl.getAttribute('data-hover-shield');
    var posAttr = anchorEl.getAttribute('data-hover-pos');
    var targetedAttr = anchorEl.getAttribute('data-hover-targeted');
    var html = renderEntityHoverHtml(kind, id, {
      qty: qtyAttr ? S.toInt(qtyAttr, 0) : 0,
      dd: ddAttr !== null && ddAttr !== '' ? S.toInt(ddAttr, 0) : null,
      cargo: cargoAttr === '1',
      turns: turnsAttr ? S.toInt(turnsAttr, 0) : 0,
      slot: slotAttr ? S.toInt(slotAttr, 0) : 0,
      glossary: glossaryAttr === '1',
      planet: planetAttr,
      base: baseAttr !== null && baseAttr !== '' ? S.toInt(baseAttr, 0) : null,
      bonus: bonusAttr !== null && bonusAttr !== '' ? S.toInt(bonusAttr, 0) : null,
      eff: effAttr !== null && effAttr !== '' ? S.toInt(effAttr, 0) : null,
      bossGrant: bossGrantAttr === '1',
      hp: hpAttr !== null && hpAttr !== '' ? S.toInt(hpAttr, 0) : null,
      shield: shieldAttr !== null && shieldAttr !== '' ? S.toInt(shieldAttr, 0) : null,
      pos: posAttr !== null && posAttr !== '' ? S.toInt(posAttr, 0) : null,
      targeted: targetedAttr === '1'
    });
    if (!html) {
      hideEntityTooltip();
      return;
    }
    var el = ensureEntityTooltipEl();
    if (!el) {
      return;
    }
    tooltipAnchorEl = anchorEl;
    el.innerHTML = html;
    el.classList.remove('hidden');
    positionEntityTooltip(el, anchorEl);
  }

  function initEntityTooltips() {
    if (tooltipInitialized || typeof document === 'undefined') {
      return;
    }
    tooltipInitialized = true;
    ensureEntityTooltipEl();

    document.addEventListener('mouseover', function (e) {
      if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
        return;
      }
      var target = e.target && e.target.closest ? e.target.closest('[data-hover-entity]') : null;
      if (!target) {
        if (tooltipAnchorEl) {
          hideEntityTooltip();
        }
        return;
      }
      if (target !== tooltipAnchorEl) {
        showEntityTooltip(target);
      }
    });

    document.addEventListener('mouseout', function (e) {
      if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
        return;
      }
      if (!tooltipAnchorEl) {
        return;
      }
      if (!e.relatedTarget || !tooltipAnchorEl.contains(e.relatedTarget)) {
        var nextAnchor = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-hover-entity]') : null;
        if (!nextAnchor) {
          hideEntityTooltip();
        }
      }
    });

    document.addEventListener('scroll', hideEntityTooltip, true);
    document.addEventListener('dragstart', hideEntityTooltip, true);
    document.addEventListener('mousedown', function () {
      if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
        return;
      }
      hideEntityTooltip();
    }, true);
  }

  U.renderEntityHoverHtml = renderEntityHoverHtml;
  U.showEntityTooltip = showEntityTooltip;
  U.hideEntityTooltip = hideEntityTooltip;
  U.initEntityTooltips = initEntityTooltips;
})();
