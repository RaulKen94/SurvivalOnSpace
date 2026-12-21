// js/ui-firebase-auth.js — Schermata Accesso / Registrazione Firebase e modale Ospite
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var authUiBound = false;
  var renderedView = 'none';

  function tryStoreBrowserCredential(username, password) {
    var idStr = String(username === undefined || username === null ? '' : username).trim();
    var passStr = String(password === undefined || password === null ? '' : password);
    if (!idStr || !passStr) {
      return;
    }
    try {
      if (
        window.isSecureContext &&
        navigator.credentials &&
        typeof navigator.credentials.store === 'function' &&
        typeof window.PasswordCredential === 'function'
      ) {
        var cred = new window.PasswordCredential({
          id: idStr,
          password: passStr,
          name: idStr
        });
        var storeRes = navigator.credentials.store(cred);
        if (storeRes && typeof storeRes.catch === 'function') {
          storeRes.catch(function () {});
        }
      }
    } catch (e) {}
  }

  function syncAuthFormState(root, isReg, busy, sdkOk, errorMsg) {
    var nickEl = root.querySelector('#auth-nickname');
    var passEl = root.querySelector('#auth-password');
    var confEl = root.querySelector('#auth-password-confirm');
    var submitBtn = root.querySelector('#btn-auth-submit');
    var guestBtn = root.querySelector('#btn-auth-guest');
    var errorEl = root.querySelector('#auth-error-box');
    var tabBtns = root.querySelectorAll('[data-auth-tab]');
    var i;

    if (nickEl) {
      nickEl.readOnly = Boolean(busy);
      nickEl.disabled = !sdkOk;
    }
    if (passEl) {
      passEl.readOnly = Boolean(busy);
      passEl.disabled = !sdkOk;
    }
    if (confEl) {
      confEl.readOnly = Boolean(busy);
      confEl.disabled = !sdkOk;
    }
    if (submitBtn) {
      submitBtn.disabled = Boolean(busy || !sdkOk);
      submitBtn.textContent = isReg
        ? (busy ? 'Creazione account...' : '✨ Crea Account e Inizia')
        : (busy ? 'Accesso in corso...' : '🚀 Accedi');
    }
    if (guestBtn) {
      guestBtn.disabled = Boolean(busy);
    }
    for (i = 0; i < tabBtns.length; i += 1) {
      tabBtns[i].disabled = Boolean(busy);
    }
    if (errorEl) {
      errorEl.textContent = errorMsg;
      if (errorMsg) {
        errorEl.classList.remove('hidden');
      } else {
        errorEl.classList.add('hidden');
      }
    }
  }

  function renderAuthOverlay() {
    var root = document.getElementById('auth-overlay');
    if (!root) {
      return;
    }
    var cs = S.cloudState || {};
    if (!cs.overlayVisible) {
      root.classList.add('hidden');
      root.innerHTML = '';
      renderedView = 'none';
      return;
    }

    root.classList.remove('hidden');

    if (cs.status === 'checking') {
      if (renderedView !== 'checking') {
        root.innerHTML = (
          '<div class="auth-card auth-card-checking">' +
            '<h1 class="auth-title">SURVIVAL ON SPACE</h1>' +
            '<p class="auth-subtitle">Verifica sessione Cloud in corso...</p>' +
          '</div>'
        );
        renderedView = 'checking';
      }
      return;
    }

    var isReg = cs.overlayMode === 'register';
    var nextView = isReg ? 'register' : 'login';
    var busy = Boolean(cs.busy);
    var sdkOk = cs.sdkAvailable !== false;
    var errorMsg = cs.overlayError ? String(cs.overlayError) : '';

    if (renderedView === nextView && root.querySelector('#auth-form')) {
      syncAuthFormState(root, isReg, busy, sdkOk, errorMsg);
      return;
    }

    var submitText = isReg
      ? (busy ? 'Creazione account...' : '✨ Crea Account e Inizia')
      : (busy ? 'Accesso in corso...' : '🚀 Accedi');

    root.innerHTML = (
      '<div class="auth-card">' +
        '<div class="auth-head">' +
          '<h1 class="auth-title">SURVIVAL ON SPACE</h1>' +
          '<p class="auth-subtitle">Accedi o crea un account per salvare automaticamente i progressi sul Cloud.</p>' +
        '</div>' +
        '<div class="auth-tabs" role="tablist" aria-label="Modalità accesso">' +
          '<button type="button" class="auth-tab-btn ' + (!isReg ? 'active' : '') + '" data-auth-tab="login"' + (busy ? ' disabled' : '') + '>Accedi</button>' +
          '<button type="button" class="auth-tab-btn ' + (isReg ? 'active' : '') + '" data-auth-tab="register"' + (busy ? ' disabled' : '') + '>Registrati</button>' +
        '</div>' +
        '<form id="auth-form" class="auth-form" method="post" action="' + (isReg ? '#register' : '#login') + '" autocomplete="on" novalidate>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-nickname">Nickname</label>' +
            '<input type="text" id="auth-nickname" name="username" class="input-field" maxlength="20" autocomplete="username" placeholder="' +
              (isReg ? 'Scegli il tuo Nickname (3-20 caratteri)' : 'Inserisci il tuo Nickname') +
            '"' + (!sdkOk ? ' disabled' : '') + (busy ? ' readonly' : '') + '>' +
            (isReg
              ? '<p class="auth-hint">Coinciderà col nome del personaggio in gioco (modificabile poi col Chip Cambio Identità).</p>'
              : '') +
          '</div>' +
          '<div class="auth-field">' +
            '<label class="auth-label" for="auth-password">Password</label>' +
            '<input type="password" id="auth-password" name="password" class="input-field" autocomplete="' + (isReg ? 'new-password' : 'current-password') + '" placeholder="' +
              (isReg ? 'Almeno 6 caratteri' : 'Inserisci la password') +
            '"' + (!sdkOk ? ' disabled' : '') + (busy ? ' readonly' : '') + '>' +
          '</div>' +
          (isReg
            ? '<div class="auth-field">' +
                '<label class="auth-label" for="auth-password-confirm">Conferma Password</label>' +
                '<input type="password" id="auth-password-confirm" name="confirm-password" class="input-field" autocomplete="new-password" placeholder="Ripeti la password"' + (!sdkOk ? ' disabled' : '') + (busy ? ' readonly' : '') + '>' +
              '</div>'
            : '') +
          '<div id="auth-error-box" class="feedback-line feedback-err' + (errorMsg ? '' : ' hidden') + '">' + U.escapeHtml(errorMsg) + '</div>' +
          '<button type="submit" class="btn btn-primary auth-submit-btn" id="btn-auth-submit"' + (busy || !sdkOk ? ' disabled' : '') + '>' +
            submitText +
          '</button>' +
        '</form>' +
        '<div class="auth-divider"><span>oppure</span></div>' +
        '<button type="button" class="btn btn-ghost auth-guest-btn" id="btn-auth-guest"' + (busy ? ' disabled' : '') + '>👤 Gioca come ospite</button>' +
        '<p class="auth-guest-note">In modalità ospite puoi salvare solo copiando manualmente il codice dalle Opzioni.</p>' +
      '</div>'
    );
    renderedView = nextView;
    syncAuthFormState(root, isReg, busy, sdkOk, errorMsg);
  }

  function openGuestOverwriteConfirmModal() {
    var html = (
      '<p class="section-subtitle" style="margin-bottom:14px;">' +
        'Hai progressi nella sessione ospite attuale. Accedendo a un account esistente la partita ospite verrà sostituita dal salvataggio Cloud dell\'account.' +
      '</p>' +
      '<div class="btn-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" id="btn-cancel-guest-login">Annulla</button>' +
        '<button type="button" class="btn btn-primary" id="btn-confirm-guest-login">Continua e Accedi</button>' +
      '</div>'
    );
    U.openModal('Sovrascrivere la partita ospite?', html, { kind: 'guest_overwrite_confirm' });
  }

  function handleOverlayClick(e) {
    var tabBtn = e.target.closest('[data-auth-tab]');
    if (tabBtn) {
      if (S.cloudState.busy) {
        return;
      }
      var mode = tabBtn.getAttribute('data-auth-tab');
      var nextMode = mode === 'register' ? 'register' : 'login';
      if (
        nextMode === 'login' &&
        S.cloudState.overlayFromGuest &&
        !S.cloudState.guestOverwriteConfirmed &&
        typeof S.hasUnsavedGuestProgress === 'function' &&
        S.hasUnsavedGuestProgress()
      ) {
        S.cloudState.overlayVisible = false;
        renderAuthOverlay();
        openGuestOverwriteConfirmModal();
        return;
      }
      S.cloudState.overlayMode = nextMode;
      S.cloudState.overlayError = '';
      renderAuthOverlay();
      return;
    }

    if (e.target.closest('#btn-auth-guest')) {
      if (S.cloudState.busy) {
        return;
      }
      S.enterGuestMode();
    }
  }

  function handleOverlaySubmit(e) {
    if (!e.target || e.target.id !== 'auth-form') {
      return;
    }
    e.preventDefault();
    if (S.cloudState.busy) {
      return;
    }

    var nickEl = document.getElementById('auth-nickname');
    var passEl = document.getElementById('auth-password');
    var confEl = document.getElementById('auth-password-confirm');

    var nickname = nickEl ? nickEl.value : '';
    var password = passEl ? passEl.value : '';
    var confirmPassword = confEl ? confEl.value : '';
    var isReg = S.cloudState.overlayMode === 'register';

    var promise = isReg
      ? S.cloudRegister(nickname, password, confirmPassword, {
          keepCurrentState: Boolean(S.cloudState.overlayFromGuest)
        })
      : S.cloudLogin(nickname, password);

    promise.then(function (res) {
      if (res && res.ok) {
        var savedNick = (S.cloudState && S.cloudState.nickname)
          ? S.cloudState.nickname
          : String(nickname || '').trim();
        tryStoreBrowserCredential(savedNick, password);
        if (typeof U.showToast === 'function') {
          U.showToast(res.message, 'ok');
        }
      } else {
        if (res && res.message && S.cloudState && S.cloudState.overlayError !== res.message) {
          S.cloudState.overlayError = res.message;
          renderAuthOverlay();
        }
        var newNickEl = document.getElementById('auth-nickname');
        if (newNickEl && !newNickEl.value) {
          newNickEl.value = nickname;
        }
      }
    });
  }

  function handleAuthModalClick(e) {
    if (e.target.closest('#btn-cancel-guest-login')) {
      U.closeModal();
      return true;
    }
    if (e.target.closest('#btn-confirm-guest-login')) {
      S.cloudState.guestOverwriteConfirmed = true;
      U.closeModal();
      S.openCloudAuthOverlay('login', true);
      return true;
    }
    return false;
  }

  function initAuthUI() {
    var root = document.getElementById('auth-overlay');
    if (root && !authUiBound) {
      authUiBound = true;
      root.addEventListener('click', handleOverlayClick);
      root.addEventListener('submit', handleOverlaySubmit);
    }
    renderAuthOverlay();
  }

  U.renderAuthOverlay = renderAuthOverlay;
  U.openGuestOverwriteConfirmModal = openGuestOverwriteConfirmModal;
  U.handleAuthModalClick = handleAuthModalClick;
  U.initAuthUI = initAuthUI;
})();
