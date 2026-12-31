// js/ui-combat-arena.js — Mini-Arena animata di combattimento, FX meteo Canvas e Sparo Automatico (OFF / 1× / 2×)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var RADIO_CFG = { speed: 0.14, cycle: 980, emits: [0, 190], amberIdx: 1 };
  var ALIEN_SPRITE_SRC = 'assets/combat/alien_basic.png';

  var arenaRootEl = null;
  var canvasEl = null;
  var ctx = null;
  var statusBarEl = null;
  var fxLayerEl = null;
  var explorerImgEl = null;
  var shieldFlashEl = null;
  var alienImgEl = null;
  var ghost1El = null;
  var ghost2El = null;
  var clearEl = null;

  var rafId = null;
  var resizeBound = false;
  var wW = 420;
  var wH = 184;
  var currentWeatherId = null;
  var particles = [];
  var splashes = [];
  var radioArcs = [];
  var bolt = null;
  var fxTick = 0;

  var alienAnimActive = false;
  var alienResetTimer = null;
  var explorerResetTimer = null;
  var autoFireTimerId = null;

  function isAnimationEnabled() {
    return true;
  }

  function getExplorerSpritePath() {
    var eq = (S.state && S.state.equipment && S.state.equipment.equipped) || {};
    var suitInst = eq.suit;
    var rifleInst = eq.rifle;
    var suitModel = suitInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[suitInst.modelId] : null;
    var rifleModel = rifleInst && S.EQUIP_MODELS ? S.EQUIP_MODELS[rifleInst.modelId] : null;
    var suitTier = (suitModel && suitModel.tier === 'advanced') ? 'advanced' : 'simple';
    var rifleTier = (rifleModel && rifleModel.tier === 'advanced') ? 'advanced' : 'simple';
    return 'assets/combat/explorer_' + suitTier + '_' + rifleTier + '.png';
  }

  function getActiveWeatherId() {
    var w = S.state && S.state.mission && S.state.mission.weather;
    return (w && w.id) ? String(w.id) : 'cielo_limpido';
  }

  function ensureArenaDom() {
    if (arenaRootEl) {
      return arenaRootEl;
    }
    var el = document.createElement('div');
    el.className = 'combat-arena-stage';
    el.setAttribute('data-weather', 'cielo_limpido');
    el.innerHTML = (
      '<canvas class="combat-arena-weather-canvas" aria-hidden="true"></canvas>' +
      '<div class="combat-arena-sky-fade" aria-hidden="true"></div>' +
      '<div class="combat-arena-status-bar" aria-label="Coda Status"></div>' +
      '<div class="combat-arena-floor" aria-hidden="true"></div>' +
      '<div class="combat-arena-scene">' +
        '<div class="combat-arena-explorer-wrap">' +
          '<div class="combat-arena-shield-flash" aria-hidden="true"></div>' +
          '<img class="combat-arena-explorer is-idle" src="assets/combat/explorer_simple_simple.png" alt="Esploratore">' +
        '</div>' +
        '<img class="combat-arena-alien combat-arena-ghost-2" src="' + ALIEN_SPRITE_SRC + '" alt="" aria-hidden="true">' +
        '<img class="combat-arena-alien combat-arena-ghost-1" src="' + ALIEN_SPRITE_SRC + '" alt="" aria-hidden="true">' +
        '<div class="combat-arena-alien-wrap">' +
          '<img class="combat-arena-alien combat-arena-alien-main is-idle" src="' + ALIEN_SPRITE_SRC + '" alt="Alieno">' +
        '</div>' +
        '<div class="combat-arena-clear hidden">✅ Settore ripulito!</div>' +
      '</div>' +
      '<div class="combat-arena-fx" aria-hidden="true"></div>'
    );

    arenaRootEl = el;
    canvasEl = el.querySelector('.combat-arena-weather-canvas');
    ctx = canvasEl && typeof canvasEl.getContext === 'function' ? canvasEl.getContext('2d') : null;
    statusBarEl = el.querySelector('.combat-arena-status-bar');
    fxLayerEl = el.querySelector('.combat-arena-fx');
    explorerImgEl = el.querySelector('.combat-arena-explorer');
    shieldFlashEl = el.querySelector('.combat-arena-shield-flash');
    alienImgEl = el.querySelector('.combat-arena-alien-main');
    ghost1El = el.querySelector('.combat-arena-ghost-1');
    ghost2El = el.querySelector('.combat-arena-ghost-2');
    clearEl = el.querySelector('.combat-arena-clear');

    if (!resizeBound && typeof window !== 'undefined') {
      resizeBound = true;
      window.addEventListener('resize', resizeCanvas);
    }

    return arenaRootEl;
  }

  function resizeCanvas() {
    if (!arenaRootEl || !canvasEl || !ctx || !arenaRootEl.isConnected) {
      return;
    }
    var r = arenaRootEl.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      return;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    wW = r.width;
    wH = r.height;
    canvasEl.width = Math.round(wW * dpr);
    canvasEl.height = Math.round(wH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initWeather(weatherId) {
    currentWeatherId = weatherId || 'cielo_limpido';
    if (arenaRootEl) {
      arenaRootEl.setAttribute('data-weather', currentWeatherId);
    }
    particles = [];
    splashes = [];
    radioArcs = [];
    bolt = null;
    fxTick = 1;
    var i;

    if (currentWeatherId === 'pioggia_acida') {
      for (i = 0; i < 52; i += 1) {
        var far = i % 2 === 0;
        particles.push({
          x: Math.random() * (wW + 80),
          y: Math.random() * wH,
          len: far ? 10 : 18,
          vx: far ? -1.4 : -2.6,
          vy: far ? 5.2 : 8.4,
          alpha: far ? 0.34 : 0.68
        });
      }
    } else if (currentWeatherId === 'pulsazioni_radio_intermittenti') {
      radioArcs.push({ r: 36, amber: false });
      radioArcs.push({ r: 96, amber: true });
    } else if (currentWeatherId === 'tempesta_geomagnetica') {
      for (i = 0; i < 30; i += 1) {
        particles.push({
          x: Math.random() * wW,
          y: wH - 30 - Math.random() * 140,
          vy: -0.65 - Math.random() * 1.15,
          vx: (Math.random() - 0.5) * 0.75,
          r: 1 + Math.random() * 1.7,
          col: i % 2 === 0 ? '#a855f7' : '#38bdf8',
          alpha: 0.38 + Math.random() * 0.48
        });
      }
    }
  }

  function spawnLightning() {
    var x = wW * (0.18 + Math.random() * 0.64);
    var pts = [{ x: x, y: 0 }];
    var y = 0;
    while (y < wH - 34) {
      y += 14 + Math.random() * 18;
      x += (Math.random() - 0.5) * 32;
      pts.push({ x: x, y: Math.min(wH - 34, y) });
    }
    bolt = { pts: pts, life: 1, hue: Math.random() > 0.4 ? 'cyan' : 'purple' };
  }

  function drawWeatherFrame() {
    if (!arenaRootEl || !arenaRootEl.isConnected || !ctx) {
      rafId = null;
      return;
    }

    fxTick += 1;
    ctx.clearRect(0, 0, wW, wH);
    var i, p;

    if (currentWeatherId === 'pioggia_acida') {
      var mist = ctx.createLinearGradient(0, wH - 64, 0, wH);
      mist.addColorStop(0, 'rgba(132,204,22,0)');
      mist.addColorStop(1, 'rgba(132,204,22,0.22)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, wH - 64, wW, 64);

      ctx.lineWidth = 1.3;
      for (i = 0; i < particles.length; i += 1) {
        p = particles[i];
        ctx.strokeStyle = 'rgba(163,230,53,' + p.alpha + ')';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * (p.len / p.vy), p.y + p.len);
        ctx.stroke();
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > wH - 32) {
          if (Math.random() < 0.35 && splashes.length < 16) {
            splashes.push({ x: p.x, y: wH - 32 + Math.random() * 6, r: 1.5, life: 1 });
          }
          p.y = -15 - Math.random() * 25;
          p.x = Math.random() * (wW + 90);
        }
      }
      for (i = splashes.length - 1; i >= 0; i -= 1) {
        var sp = splashes[i];
        ctx.strokeStyle = 'rgba(190,242,100,' + (sp.life * 0.65).toFixed(2) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, sp.r * 2.2, sp.r * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();
        sp.r += 0.38;
        sp.life -= 0.08;
        if (sp.life <= 0) {
          splashes.splice(i, 1);
        }
      }
    } else if (currentWeatherId === 'pulsazioni_radio_intermittenti') {
      var modC = fxTick % RADIO_CFG.cycle;
      var eIdx = RADIO_CFG.emits.indexOf(modC);
      if (eIdx !== -1) {
        radioArcs.push({ r: 10, amber: eIdx === RADIO_CFG.amberIdx });
      }
      var ax = wW - 22;
      var ay = 16;
      ctx.fillStyle = 'rgba(125,211,252,0.72)';
      ctx.beginPath();
      ctx.arc(ax, ay, 3, 0, Math.PI * 2);
      ctx.fill();

      for (i = radioArcs.length - 1; i >= 0; i -= 1) {
        var arc = radioArcs[i];
        var aa = Math.max(0, 1 - arc.r / (wW * 0.78)) * 0.62;
        ctx.strokeStyle = arc.amber
          ? 'rgba(251,191,36,' + aa.toFixed(2) + ')'
          : 'rgba(56,189,248,' + aa.toFixed(2) + ')';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(ax, ay, arc.r, Math.PI * 0.56, Math.PI * 0.98);
        ctx.stroke();
        arc.r += RADIO_CFG.speed;
        if (arc.r > wW * 0.78) {
          radioArcs.splice(i, 1);
        }
      }
    } else if (currentWeatherId === 'tempesta_geomagnetica') {
      if (!bolt && Math.random() < 0.025) {
        spawnLightning();
      }
      if (bolt) {
        ctx.fillStyle = bolt.hue === 'cyan'
          ? 'rgba(56,189,248,' + (bolt.life * 0.16).toFixed(2) + ')'
          : 'rgba(192,132,252,' + (bolt.life * 0.18).toFixed(2) + ')';
        ctx.fillRect(0, 0, wW, wH);

        ctx.save();
        ctx.strokeStyle = bolt.hue === 'cyan' ? '#7dd3fc' : '#e879f9';
        ctx.shadowColor = bolt.hue === 'cyan' ? '#38bdf8' : '#a855f7';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.6 * bolt.life + 0.5;
        ctx.globalAlpha = bolt.life;
        ctx.beginPath();
        ctx.moveTo(bolt.pts[0].x, bolt.pts[0].y);
        for (i = 1; i < bolt.pts.length; i += 1) {
          ctx.lineTo(bolt.pts[i].x, bolt.pts[i].y);
        }
        ctx.stroke();
        ctx.restore();
        bolt.life -= 0.09;
        if (bolt.life <= 0) {
          bolt = null;
        }
      }
      for (i = 0; i < particles.length; i += 1) {
        p = particles[i];
        ctx.fillStyle = p.col;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -6) {
          p.y = wH - 22;
          p.x = Math.random() * wW;
        }
      }
    }

    rafId = window.requestAnimationFrame(drawWeatherFrame);
  }

  function getAlienCombatSpriteInfo(alienOrId) {
    var id = (alienOrId && typeof alienOrId === 'object') ? alienOrId.id : alienOrId;
    var def = (S.ALIENS && id && S.ALIENS[id]) ? S.ALIENS[id] : (S.ALIENS && S.ALIENS.creep ? S.ALIENS.creep : null);
    return {
      src: (def && def.combatSpritePath) ? def.combatSpritePath : ALIEN_SPRITE_SRC,
      name: (def && def.name) ? def.name : 'Alieno'
    };
  }

  function syncAlienSprites() {
    if (!arenaRootEl) {
      return;
    }
    var ms = (S.state && S.state.mission) || {};
    var q = Array.isArray(ms.queue) ? ms.queue : [];
    var reserve = Math.max(0, S.toInt(ms.creepsReserve, 0));
    var cleared = Boolean(ms.completedReady || (q.length === 0 && reserve <= 0));

    if (alienImgEl) {
      if (!cleared && q.length >= 1 && q[0]) {
        var info0 = getAlienCombatSpriteInfo(q[0]);
        if (alienImgEl.getAttribute('src') !== info0.src) {
          alienImgEl.setAttribute('src', info0.src);
        }
        alienImgEl.setAttribute('alt', info0.name);
        alienImgEl.style.visibility = 'visible';
      } else {
        alienImgEl.style.visibility = 'hidden';
      }
    }
    if (ghost1El) {
      if (!cleared && q.length >= 2 && q[1]) {
        var info1 = getAlienCombatSpriteInfo(q[1]);
        if (ghost1El.getAttribute('src') !== info1.src) {
          ghost1El.setAttribute('src', info1.src);
        }
        ghost1El.style.visibility = 'visible';
      } else {
        ghost1El.style.visibility = 'hidden';
      }
    }
    if (ghost2El) {
      if (!cleared && q.length >= 3 && q[2]) {
        var info2 = getAlienCombatSpriteInfo(q[2]);
        if (ghost2El.getAttribute('src') !== info2.src) {
          ghost2El.setAttribute('src', info2.src);
        }
        ghost2El.style.visibility = 'visible';
      } else {
        ghost2El.style.visibility = 'hidden';
      }
    }
    if (clearEl) {
      clearEl.classList.toggle('hidden', !cleared);
    }
  }

  function syncStatusBar() {
    if (!statusBarEl || typeof U.renderStatusSlotsHtml !== 'function') {
      return;
    }
    var nextHtml = U.renderStatusSlotsHtml();
    if (statusBarEl.innerHTML !== nextHtml) {
      statusBarEl.innerHTML = nextHtml;
    }
  }

  function syncExplorerSprite() {
    if (!explorerImgEl) {
      return;
    }
    var desired = getExplorerSpritePath();
    if (explorerImgEl.getAttribute('src') !== desired) {
      explorerImgEl.setAttribute('src', desired);
    }
  }

  function addTempFx(el, ttl) {
    if (!fxLayerEl) {
      return;
    }
    fxLayerEl.appendChild(el);
    window.setTimeout(function () {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, ttl);
  }

  function mountCombatArena() {
    var mountEl = typeof document !== 'undefined' ? document.getElementById('combat-arena-mount') : null;
    if (!mountEl || !isAnimationEnabled() || !(S.state && S.state.mission && S.state.mission.active)) {
      unmountCombatArena();
      return;
    }

    var el = ensureArenaDom();
    if (el.parentNode !== mountEl) {
      mountEl.innerHTML = '';
      mountEl.appendChild(el);
    }

    resizeCanvas();
    syncExplorerSprite();
    syncStatusBar();

    var wId = getActiveWeatherId();
    if (currentWeatherId !== wId) {
      initWeather(wId);
    }

    if (!alienAnimActive) {
      syncAlienSprites();
    }

    if (!rafId && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(drawWeatherFrame);
    }
  }

  function unmountCombatArena() {
    if (rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(rafId);
    }
    rafId = null;
    if (alienResetTimer) {
      window.clearTimeout(alienResetTimer);
      alienResetTimer = null;
    }
    if (explorerResetTimer) {
      window.clearTimeout(explorerResetTimer);
      explorerResetTimer = null;
    }
    alienAnimActive = false;
    if (fxLayerEl) {
      fxLayerEl.innerHTML = '';
    }
    if (!(S.state && S.state.mission && S.state.mission.active)) {
      stopCombatAutoFire(true);
    }
  }

  function playCombatShotFx(shootRes) {
    if (!shootRes || !shootRes.ok || !isAnimationEnabled()) {
      return;
    }
    if (!arenaRootEl || !arenaRootEl.isConnected) {
      mountCombatArena();
    }
    if (!arenaRootEl || !arenaRootEl.isConnected) {
      return;
    }

    var autoSpd = (S.uiState && S.toInt(S.uiState.combatAutoSpeed, 0)) || 0;
    var ms = (autoSpd > 0 && autoSpd <= 400) ? 190 : 225;
    arenaRootEl.style.setProperty('--arena-anim-ms', ms + 'ms');

    var isHit = Boolean(shootRes.hit);
    var slot1Died = Boolean(shootRes.slot1Died);
    var expAdded = Math.max(0, S.toInt(shootRes.expAdded, 0));
    var killedInfo = shootRes.slot1AlienId ? getAlienCombatSpriteInfo(shootRes.slot1AlienId) : null;
    var tipLeft = 112 + Math.floor(Math.random() * 15);
    var tipBottom = 74 + Math.floor(Math.random() * 23);
    var impactRight = 106 + Math.floor(Math.random() * 13);

    if (explorerImgEl) {
      explorerImgEl.classList.remove('is-idle', 'is-recoil');
      void explorerImgEl.offsetWidth;
      explorerImgEl.classList.add('is-recoil');
      if (explorerResetTimer) {
        window.clearTimeout(explorerResetTimer);
      }
      explorerResetTimer = window.setTimeout(function () {
        if (explorerImgEl) {
          explorerImgEl.classList.remove('is-recoil');
          explorerImgEl.classList.add('is-idle');
        }
      }, 150);
    }

    var muzzle = document.createElement('div');
    muzzle.className = 'combat-arena-muzzle';
    muzzle.style.left = (tipLeft - 8) + 'px';
    muzzle.style.bottom = (tipBottom - 8) + 'px';
    addTempFx(muzzle, 160);

    var beam = document.createElement('div');
    beam.className = 'combat-arena-beam' + (isHit ? '' : ' is-miss');
    beam.style.left = tipLeft + 'px';
    beam.style.bottom = tipBottom + 'px';
    beam.style.width = isHit
      ? ('calc(100% - ' + (tipLeft + impactRight + 8) + 'px)')
      : ('calc(100% - ' + (tipLeft + 20) + 'px)');
    if (!isHit) {
      beam.style.transform = 'rotate(-10deg)';
    }
    addTempFx(beam, ms + 40);

    if (alienResetTimer) {
      window.clearTimeout(alienResetTimer);
      alienResetTimer = null;
    }

    if (isHit) {
      var ring = document.createElement('div');
      ring.className = 'combat-arena-impact-ring';
      ring.style.right = impactRight + 'px';
      ring.style.bottom = (tipBottom - 20) + 'px';
      addTempFx(ring, ms + 40);

      if (expAdded > 0) {
        var tag = document.createElement('div');
        tag.className = 'combat-arena-float is-hit';
        tag.style.right = (impactRight + 4) + 'px';
        tag.style.bottom = (tipBottom + 36) + 'px';
        tag.textContent = '+' + S.formatNumber(expAdded) + ' ⭐';
        addTempFx(tag, 520);
      }
    } else {
      var mTag = document.createElement('div');
      mTag.className = 'combat-arena-float is-miss';
      mTag.style.right = (impactRight + 4) + 'px';
      mTag.style.bottom = (tipBottom + 36) + 'px';
      mTag.textContent = 'MISS';
      addTempFx(mTag, 480);
    }

    if (slot1Died) {
      alienAnimActive = true;
      if (alienImgEl) {
        if (killedInfo) {
          if (alienImgEl.getAttribute('src') !== killedInfo.src) {
            alienImgEl.setAttribute('src', killedInfo.src);
          }
          alienImgEl.setAttribute('alt', killedInfo.name);
        }
        alienImgEl.style.visibility = 'visible';
        alienImgEl.classList.remove('is-idle', 'is-dodging', 'is-entering', 'is-dying', 'is-hit-recoil');
        void alienImgEl.offsetWidth;
        alienImgEl.classList.add('is-dying');
      }

      alienResetTimer = window.setTimeout(function () {
        alienAnimActive = false;
        syncAlienSprites();
        var qNow = (S.state && S.state.mission && Array.isArray(S.state.mission.queue)) ? S.state.mission.queue : [];
        if (alienImgEl && qNow.length > 0) {
          alienImgEl.classList.remove('is-dying', 'is-idle', 'is-dodging', 'is-hit-recoil');
          void alienImgEl.offsetWidth;
          alienImgEl.classList.add('is-entering');
          window.setTimeout(function () {
            if (alienImgEl && !alienAnimActive) {
              alienImgEl.classList.remove('is-entering');
              alienImgEl.classList.add('is-idle');
            }
          }, 200);
        }
      }, ms);
    } else if (isHit) {
      syncAlienSprites();
      alienAnimActive = true;
      if (alienImgEl) {
        alienImgEl.classList.remove('is-idle', 'is-dodging', 'is-entering', 'is-dying', 'is-hit-recoil');
        void alienImgEl.offsetWidth;
        alienImgEl.classList.add('is-hit-recoil');
      }
      alienResetTimer = window.setTimeout(function () {
        alienAnimActive = false;
        if (alienImgEl) {
          alienImgEl.classList.remove('is-hit-recoil');
          alienImgEl.classList.add('is-idle');
        }
      }, ms);
    } else {
      syncAlienSprites();
      alienAnimActive = true;
      if (alienImgEl) {
        alienImgEl.classList.remove('is-idle', 'is-dodging', 'is-entering', 'is-dying', 'is-hit-recoil');
        void alienImgEl.offsetWidth;
        alienImgEl.classList.add('is-dodging');
      }
      alienResetTimer = window.setTimeout(function () {
        alienAnimActive = false;
        if (alienImgEl) {
          alienImgEl.classList.remove('is-dodging');
          alienImgEl.classList.add('is-idle');
        }
      }, ms + 20);
    }
  }

  // =========================================================
  // Sparo Automatico (OFF / 1× / 2×)
  // =========================================================
  function renderAutoFireBarHtml() {
    var cur = (S.uiState && S.toInt(S.uiState.combatAutoSpeed, 0)) || 0;
    return (
      '<div class="combat-autofire-bar" role="group" aria-label="Sparo automatico">' +
        '<span class="combat-autofire-label">Auto:</span>' +
        '<button type="button" class="btn btn-sm combat-auto-btn' + (cur === 0 ? ' is-active' : '') + '" data-combat-auto="0">OFF</button>' +
        '<button type="button" class="btn btn-sm combat-auto-btn' + (cur === 700 ? ' is-active' : '') + '" data-combat-auto="700">1×</button>' +
        '<button type="button" class="btn btn-sm combat-auto-btn' + (cur === 360 ? ' is-active' : '') + '" data-combat-auto="360">2×</button>' +
      '</div>'
    );
  }

  function syncAutoFireButtons() {
    if (typeof document === 'undefined') {
      return;
    }
    var cur = (S.uiState && S.toInt(S.uiState.combatAutoSpeed, 0)) || 0;
    var btns = document.querySelectorAll('[data-combat-auto]');
    var i, val;
    for (i = 0; i < btns.length; i += 1) {
      val = S.toInt(btns[i].getAttribute('data-combat-auto'), 0);
      btns[i].classList.toggle('is-active', val === cur);
    }
  }

  function stopCombatAutoFire(silent) {
    if (autoFireTimerId) {
      window.clearInterval(autoFireTimerId);
      autoFireTimerId = null;
    }
    if (S.uiState) {
      S.uiState.combatAutoSpeed = 0;
    }
    if (!silent) {
      syncAutoFireButtons();
    }
  }

  function isBelowAutoStopHp() {
    var threshold = (S.state && S.state.preferences && S.state.preferences.combatAutoStopHp !== undefined)
      ? Math.max(0, S.toInt(S.state.preferences.combatAutoStopHp, 10))
      : 10;
    if (threshold <= 0) {
      return false;
    }
    var curHp = (S.state && S.state.player) ? S.toInt(S.state.player.hp, 0) : 0;
    return curHp < threshold;
  }

  function setCombatAutoSpeed(ms, opts) {
    var nextMs = (ms === 700 || ms === 360) ? ms : 0;
    var skipImmediate = Boolean(opts && opts.skipImmediateShot);
    stopCombatAutoFire(true);
    if (!S.uiState) {
      return;
    }
    S.uiState.combatAutoSpeed = nextMs;
    syncAutoFireButtons();

    if (nextMs === 0) {
      return;
    }
    if (
      !S.state ||
      !S.state.mission ||
      !S.state.mission.active ||
      S.state.mission.completedReady ||
      S.state.backpack.ammo <= 0 ||
      S.state.ui.activeTab !== 'mission' ||
      S.uiState.activeModalKind ||
      (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive())
    ) {
      stopCombatAutoFire(false);
      return;
    }
    if (isBelowAutoStopHp() || (typeof S.hasMutantWithinAutoStopRange === 'function' && S.hasMutantWithinAutoStopRange())) {
      stopCombatAutoFire(false);
      return;
    }

    if (!skipImmediate && typeof U.executeCombatShot === 'function') {
      U.executeCombatShot();
    }
    if (!S.uiState.combatAutoSpeed) {
      return;
    }

    autoFireTimerId = window.setInterval(function () {
      if (
        !S.state ||
        !S.state.mission ||
        !S.state.mission.active ||
        S.state.mission.completedReady ||
        S.state.backpack.ammo <= 0 ||
        S.state.ui.activeTab !== 'mission' ||
        (S.uiState && S.uiState.activeModalKind) ||
        (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive())
      ) {
        stopCombatAutoFire(false);
        return;
      }
      if (isBelowAutoStopHp() || (typeof S.hasMutantWithinAutoStopRange === 'function' && S.hasMutantWithinAutoStopRange())) {
        stopCombatAutoFire(false);
        return;
      }
      if (typeof U.executeCombatShot === 'function') {
        U.executeCombatShot();
      }
    }, nextMs);
  }

  U.mountCombatArena = mountCombatArena;
  U.unmountCombatArena = unmountCombatArena;
  U.syncCombatArenaStatusBar = syncStatusBar;
  U.playCombatShotFx = playCombatShotFx;
  U.renderAutoFireBarHtml = renderAutoFireBarHtml;
  U.isBelowAutoStopHp = isBelowAutoStopHp;
  U.setCombatAutoSpeed = setCombatAutoSpeed;
  U.stopCombatAutoFire = stopCombatAutoFire;
})();
