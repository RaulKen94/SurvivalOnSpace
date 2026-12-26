// js/firebase-cloud.js — Integrazione Firebase Authentication + Cloud Firestore
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});

  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyA43t8fNrOjWsPS4WE8_maoI1TdpMLkvB0',
    authDomain: 'survival-on-space.firebaseapp.com',
    projectId: 'survival-on-space',
    storageBucket: 'survival-on-space.firebasestorage.app',
    messagingSenderId: '695203461532',
    appId: '1:695203461532:web:0b975e2f4a792502207059'
  };

  var NICKNAME_REGEX = /^[A-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF _-]+$/;
  var NICKNAME_ERROR_MSG = 'Nickname non valido: usa 3-20 caratteri (lettere, numeri, spazi, - o _).';
  var CLOUD_CONN_ERROR_MSG = 'Errore di connessione Cloud: riprova tra poco (puoi comunque copiare il codice manuale).';

  var auth = null;
  var db = null;
  var authUnsubscribe = null;
  var suppressAuthListener = false;
  var saveChain = Promise.resolve();
  var activeSaveCount = 0;

  S.cloudState = S.cloudState || {
    ready: false,
    sdkAvailable: true,
    status: 'checking',
    user: null,
    nickname: '',
    nicknameKey: '',
    lastSavedAt: null,
    busy: false,
    saving: false,
    overlayVisible: true,
    overlayMode: 'login',
    overlayFromGuest: false,
    guestOverwriteConfirmed: false,
    overlayError: '',
    guestBaselineCode: ''
  };

  function normalizeNicknameDisplay(raw) {
    return String(raw === undefined || raw === null ? '' : raw)
      .trim()
      .replace(/\s+/g, ' ');
  }

  function normalizeNicknameKey(raw) {
    return normalizeNicknameDisplay(raw).toLowerCase();
  }

  function validateNickname(raw) {
    var display = normalizeNicknameDisplay(raw);
    var key = display.toLowerCase();
    if (display.length < 3 || display.length > 20 || key.length < 3 || key.length > 20) {
      return { ok: false, message: NICKNAME_ERROR_MSG, display: display, key: key };
    }
    if (!NICKNAME_REGEX.test(display)) {
      return { ok: false, message: NICKNAME_ERROR_MSG, display: display, key: key };
    }
    return { ok: true, display: display, key: key };
  }

  function notifyCloudUI(refreshOptionsTab) {
    if (S.ui && typeof S.ui.renderAuthOverlay === 'function') {
      S.ui.renderAuthOverlay();
    }
    if (
      refreshOptionsTab &&
      S.state &&
      S.state.ui &&
      S.state.ui.activeTab === 'options' &&
      S.ui &&
      typeof S.ui.renderActiveTab === 'function'
    ) {
      S.ui.renderActiveTab();
    }
  }

  function isCloudSignedIn() {
    return Boolean(S.cloudState.status === 'signed_in' && S.cloudState.user && db && auth);
  }

  function hasUnsavedGuestProgress() {
    if (S.cloudState.status !== 'guest' || !S.cloudState.guestBaselineCode) {
      return false;
    }
    if (typeof S.exportSaveCode !== 'function') {
      return false;
    }
    return S.exportSaveCode() !== S.cloudState.guestBaselineCode;
  }

  function generateAuthEmail() {
    var ts = Date.now().toString(36);
    var rnd = Math.random().toString(36).slice(2, 10);
    return 'acc_' + ts + '_' + rnd + '@sos.local';
  }

  function extractTimestampMs(ts) {
    if (ts && typeof ts.toMillis === 'function') {
      return ts.toMillis();
    }
    return Date.now();
  }

  function mapAuthLoginError(err) {
    var code = err && err.code ? String(err.code) : '';
    if (
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/invalid-login-credentials' ||
      code === 'auth/user-not-found'
    ) {
      return 'Nickname o password non validi.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Troppi tentativi falliti. Riprova tra qualche minuto.';
    }
    return CLOUD_CONN_ERROR_MSG;
  }

  function applyLoadedSave(user, data) {
    var loadRes = S.importSaveCode(data.saveCode);
    if (!loadRes.ok) {
      return loadRes;
    }
    if (data.nickname) {
      S.state.player.name = data.nickname;
    }
    S.cloudState.status = 'signed_in';
    S.cloudState.user = user;
    S.cloudState.nickname = data.nickname || S.state.player.name;
    S.cloudState.nicknameKey = data.nicknameKey || normalizeNicknameKey(S.cloudState.nickname);
    S.cloudState.lastSavedAt = extractTimestampMs(data.updatedAt);
    S.cloudState.overlayVisible = false;
    S.cloudState.overlayFromGuest = false;
    S.cloudState.guestOverwriteConfirmed = false;
    S.cloudState.overlayError = '';
    S.cloudState.guestBaselineCode = '';
    S.cloudState.ready = true;
    if (S.uiState) {
      S.uiState.lastHudVitals = null;
    }
    S.notifyUI();
    notifyCloudUI(false);
    window.setTimeout(function () {
      if (S.ui && typeof S.ui.maybeAutoOpenTutorial === 'function') {
        S.ui.maybeAutoOpenTutorial();
      }
    }, 140);
    return { ok: true };
  }

  function enterGuestMode() {
    if (S.cloudState.overlayFromGuest && S.cloudState.status === 'guest') {
      S.cloudState.overlayVisible = false;
      S.cloudState.overlayFromGuest = false;
      S.cloudState.overlayError = '';
      notifyCloudUI(false);
      return;
    }
    S.cloudState.status = 'guest';
    S.cloudState.user = null;
    S.cloudState.nickname = '';
    S.cloudState.nicknameKey = '';
    S.cloudState.lastSavedAt = null;
    S.cloudState.overlayVisible = false;
    S.cloudState.overlayFromGuest = false;
    S.cloudState.guestOverwriteConfirmed = false;
    S.cloudState.overlayError = '';
    S.cloudState.ready = true;
    S.cloudState.guestBaselineCode = typeof S.exportSaveCode === 'function' ? S.exportSaveCode() : '';
    S.notifyUI();
    notifyCloudUI(false);
    window.setTimeout(function () {
      if (S.ui && typeof S.ui.maybeAutoOpenTutorial === 'function') {
        S.ui.maybeAutoOpenTutorial();
      }
    }, 140);
  }

  function openCloudAuthOverlay(mode, fromGuest) {
    var nextMode = mode === 'register' ? 'register' : 'login';
    S.cloudState.overlayMode = nextMode;
    S.cloudState.overlayFromGuest = Boolean(fromGuest);
    if (nextMode === 'register') {
      S.cloudState.guestOverwriteConfirmed = false;
    }
    S.cloudState.overlayError = '';
    S.cloudState.overlayVisible = true;
    notifyCloudUI(false);
  }

  function initCloud() {
    if (
      typeof window === 'undefined' ||
      typeof window.firebase === 'undefined' ||
      typeof window.firebase.auth !== 'function' ||
      typeof window.firebase.firestore !== 'function'
    ) {
      S.cloudState.sdkAvailable = false;
      S.cloudState.ready = true;
      S.cloudState.status = 'signed_out';
      S.cloudState.overlayVisible = true;
      S.cloudState.overlayError = 'Servizio Cloud non raggiungibile offline. Puoi giocare come ospite.';
      notifyCloudUI(true);
      return;
    }

    try {
      if (!window.firebase.apps || window.firebase.apps.length === 0) {
        window.firebase.initializeApp(FIREBASE_CONFIG);
      }
      auth = window.firebase.auth();
      db = window.firebase.firestore();
      S.cloudState.sdkAvailable = true;
    } catch (initErr) {
      S.cloudState.sdkAvailable = false;
      S.cloudState.ready = true;
      S.cloudState.status = 'signed_out';
      S.cloudState.overlayVisible = true;
      S.cloudState.overlayError = CLOUD_CONN_ERROR_MSG;
      notifyCloudUI(true);
      return;
    }

    if (typeof authUnsubscribe === 'function') {
      return;
    }

    authUnsubscribe = auth.onAuthStateChanged(function (user) {
      if (suppressAuthListener) {
        return;
      }
      if (!user) {
        if (S.cloudState.status !== 'guest') {
          S.cloudState.status = 'signed_out';
          S.cloudState.user = null;
          S.cloudState.nickname = '';
          S.cloudState.nicknameKey = '';
          S.cloudState.lastSavedAt = null;
          S.cloudState.overlayVisible = true;
          S.cloudState.overlayMode = 'login';
          S.cloudState.overlayFromGuest = false;
          S.cloudState.ready = true;
          notifyCloudUI(true);
        } else {
          S.cloudState.ready = true;
        }
        return;
      }

      db.collection('saves').doc(user.uid).get().then(
        function (docSnap) {
          if (suppressAuthListener) {
            return;
          }
          if (!docSnap.exists) {
            S.cloudState.status = 'signed_out';
            S.cloudState.user = null;
            S.cloudState.overlayVisible = true;
            S.cloudState.overlayError = 'Salvataggio account non trovato. Effettua nuovamente l\'accesso.';
            S.cloudState.ready = true;
            notifyCloudUI(true);
            return;
          }
          var data = docSnap.data() || {};
          if (!data.saveCode) {
            S.cloudState.status = 'signed_out';
            S.cloudState.user = null;
            S.cloudState.overlayVisible = true;
            S.cloudState.overlayError = 'Dati salvataggio Cloud non validi.';
            S.cloudState.ready = true;
            notifyCloudUI(true);
            return;
          }
          var applied = applyLoadedSave(user, data);
          if (!applied.ok) {
            S.cloudState.status = 'signed_out';
            S.cloudState.user = null;
            S.cloudState.overlayVisible = true;
            S.cloudState.overlayError = applied.message || 'Impossibile leggere il salvataggio Cloud.';
            S.cloudState.ready = true;
            notifyCloudUI(true);
          }
        },
        function () {
          if (suppressAuthListener) {
            return;
          }
          S.cloudState.status = 'signed_out';
          S.cloudState.user = null;
          S.cloudState.overlayVisible = true;
          S.cloudState.overlayError = CLOUD_CONN_ERROR_MSG;
          S.cloudState.ready = true;
          notifyCloudUI(true);
        }
      );
    });
  }

  function cloudRegister(nickname, password, confirmPassword, options) {
    if (!auth || !db) {
      return Promise.resolve({ ok: false, message: CLOUD_CONN_ERROR_MSG });
    }
    var nickCheck = validateNickname(nickname);
    if (!nickCheck.ok) {
      return Promise.resolve({ ok: false, message: nickCheck.message });
    }
    var passStr = String(password === undefined || password === null ? '' : password);
    var confStr = String(confirmPassword === undefined || confirmPassword === null ? '' : confirmPassword);
    if (passStr.length < 6) {
      return Promise.resolve({ ok: false, message: 'La password deve contenere almeno 6 caratteri.' });
    }
    if (passStr !== confStr) {
      return Promise.resolve({ ok: false, message: 'Le due password non coincidono.' });
    }

    var displayNick = nickCheck.display;
    var key = nickCheck.key;
    var keepCurrentState = Boolean(options && options.keepCurrentState);
    var prevStateCode = S.exportSaveCode();
    var authEmail = generateAuthEmail();
    var createdUser = null;

    S.cloudState.busy = true;
    S.cloudState.overlayError = '';
    notifyCloudUI(false);

    return db.collection('usernames').doc(key).get().then(
      function (nameSnap) {
        if (nameSnap.exists) {
          return { ok: false, message: 'Questo Nickname è già in uso. Scegline un altro.' };
        }

        suppressAuthListener = true;
        return auth.createUserWithEmailAndPassword(authEmail, passStr).then(
          function (cred) {
            createdUser = cred && cred.user ? cred.user : null;
            if (!createdUser) {
              throw new Error('Missing user');
            }

            if (keepCurrentState) {
              S.state.player.name = displayNick;
            } else {
              S.state = S.createInitialState();
              S.state.player.name = displayNick;
            }
            var saveCode = S.exportSaveCode();

            var batch = db.batch();
            batch.set(db.collection('usernames').doc(key), {
              uid: createdUser.uid,
              authEmail: authEmail
            });
            batch.set(db.collection('saves').doc(createdUser.uid), {
              nickname: displayNick,
              nicknameKey: key,
              saveCode: saveCode,
              updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
            });

            return batch.commit().then(function () {
              S.cloudState.status = 'signed_in';
              S.cloudState.user = createdUser;
              S.cloudState.nickname = displayNick;
              S.cloudState.nicknameKey = key;
              S.cloudState.lastSavedAt = Date.now();
              S.cloudState.overlayVisible = false;
              S.cloudState.overlayFromGuest = false;
              S.cloudState.overlayError = '';
              S.cloudState.guestBaselineCode = '';
              S.cloudState.ready = true;
              if (S.uiState) {
                S.uiState.lastHudVitals = null;
              }
              S.notifyUI();
              notifyCloudUI(false);
              window.setTimeout(function () {
                if (S.ui && typeof S.ui.maybeAutoOpenTutorial === 'function') {
                  S.ui.maybeAutoOpenTutorial();
                }
              }, 140);
              return { ok: true, message: 'Account creato! Benvenuto, ' + displayNick + '.' };
            });
          }
        ).catch(function (err) {
          S.importSaveCode(prevStateCode);
          if (S.uiState) {
            S.uiState.lastHudVitals = null;
          }
          var cleanupPromise = Promise.resolve();
          if (createdUser) {
            cleanupPromise = createdUser.delete().catch(function () {
              return auth.signOut().catch(function () {});
            });
          }
          return cleanupPromise.then(function () {
            var code = err && err.code ? String(err.code) : '';
            if (code === 'permission-denied') {
              return { ok: false, message: 'Questo Nickname è già in uso. Scegline un altro.' };
            }
            return { ok: false, message: CLOUD_CONN_ERROR_MSG };
          });
        });
      },
      function () {
        return { ok: false, message: CLOUD_CONN_ERROR_MSG };
      }
    ).then(
      function (res) {
        suppressAuthListener = false;
        S.cloudState.busy = false;
        if (!res.ok) {
          S.cloudState.overlayError = res.message;
        }
        notifyCloudUI(false);
        return res;
      },
      function () {
        suppressAuthListener = false;
        S.cloudState.busy = false;
        S.cloudState.overlayError = CLOUD_CONN_ERROR_MSG;
        notifyCloudUI(false);
        return { ok: false, message: CLOUD_CONN_ERROR_MSG };
      }
    );
  }

  function cloudLogin(nickname, password) {
    if (!auth || !db) {
      return Promise.resolve({ ok: false, message: CLOUD_CONN_ERROR_MSG });
    }
    var nickCheck = validateNickname(nickname);
    var passStr = String(password === undefined || password === null ? '' : password);
    if (!nickCheck.ok || !passStr) {
      return Promise.resolve({ ok: false, message: 'Nickname o password non validi.' });
    }

    var key = nickCheck.key;
    S.cloudState.busy = true;
    S.cloudState.overlayError = '';
    notifyCloudUI(false);
    suppressAuthListener = true;

    return db.collection('usernames').doc(key).get().then(
      function (nameSnap) {
        if (!nameSnap.exists) {
          return { ok: false, message: 'Nickname o password non validi.' };
        }
        var nameData = nameSnap.data() || {};
        if (!nameData.authEmail) {
          return { ok: false, message: 'Nickname o password non validi.' };
        }

        return auth.signInWithEmailAndPassword(nameData.authEmail, passStr).then(
          function (cred) {
            var user = cred && cred.user ? cred.user : null;
            if (!user) {
              return { ok: false, message: CLOUD_CONN_ERROR_MSG };
            }
            return db.collection('saves').doc(user.uid).get().then(
              function (saveSnap) {
                if (!saveSnap.exists) {
                  return auth.signOut().catch(function () {}).then(function () {
                    return { ok: false, message: 'Salvataggio account non trovato.' };
                  });
                }
                var data = saveSnap.data() || {};
                var applied = applyLoadedSave(user, data);
                if (!applied.ok) {
                  return auth.signOut().catch(function () {}).then(function () {
                    return { ok: false, message: applied.message || CLOUD_CONN_ERROR_MSG };
                  });
                }
                return { ok: true, message: 'Accesso effettuato: bentornato, ' + S.cloudState.nickname + '!' };
              },
              function () {
                return auth.signOut().catch(function () {}).then(function () {
                  return { ok: false, message: CLOUD_CONN_ERROR_MSG };
                });
              }
            );
          },
          function (authErr) {
            return { ok: false, message: mapAuthLoginError(authErr) };
          }
        );
      },
      function () {
        return { ok: false, message: CLOUD_CONN_ERROR_MSG };
      }
    ).then(
      function (res) {
        suppressAuthListener = false;
        S.cloudState.busy = false;
        if (!res.ok) {
          S.cloudState.overlayError = res.message;
        }
        notifyCloudUI(false);
        return res;
      },
      function () {
        suppressAuthListener = false;
        S.cloudState.busy = false;
        S.cloudState.overlayError = CLOUD_CONN_ERROR_MSG;
        notifyCloudUI(false);
        return { ok: false, message: CLOUD_CONN_ERROR_MSG };
      }
    );
  }

  function cloudSaveCurrentState(reason) {
    if (!isCloudSignedIn()) {
      return Promise.resolve({ ok: false, message: 'Nessun account connesso.' });
    }
    activeSaveCount += 1;
    S.cloudState.saving = true;
    notifyCloudUI(true);

    var jobPromise = saveChain.then(function () {
      if (!isCloudSignedIn()) {
        return { ok: false, skipped: true, message: 'Nessun account connesso.' };
      }
      if (S.cloudState.nickname) {
        S.state.player.name = S.cloudState.nickname;
      }
      var saveCode = S.exportSaveCode();
      var user = S.cloudState.user;

      return db.collection('saves').doc(user.uid).update({
        nickname: S.cloudState.nickname,
        nicknameKey: S.cloudState.nicknameKey,
        saveCode: saveCode,
        updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
      }).then(
        function () {
          if (isCloudSignedIn()) {
            S.cloudState.lastSavedAt = Date.now();
          }
          return { ok: true, message: 'Salvataggio Cloud completato.', reason: reason || '' };
        },
        function () {
          return { ok: false, message: CLOUD_CONN_ERROR_MSG };
        }
      );
    }).then(function (res) {
      activeSaveCount = Math.max(0, activeSaveCount - 1);
      S.cloudState.saving = activeSaveCount > 0;
      notifyCloudUI(true);
      return res;
    });

    saveChain = jobPromise.then(function () {}, function () {});
    return jobPromise;
  }

  function cloudAutoSave(reason) {
    if (!isCloudSignedIn()) {
      return Promise.resolve({ ok: false, skipped: true });
    }
    return cloudSaveCurrentState(reason).then(function (res) {
      if (!res.ok && S.ui && typeof S.ui.showToast === 'function') {
        S.ui.showToast(res.message, 'err');
      }
      return res;
    });
  }

  function cloudRenameAccount(newNickname) {
    if (!isCloudSignedIn()) {
      return Promise.resolve(S.renamePlayer(newNickname));
    }
    if (S.cloudState.busy || S.cloudState.saving) {
      return Promise.resolve({ ok: false, message: 'Operazione Cloud già in corso. Attendi un istante.' });
    }
    if (S.state.mission && S.state.mission.active) {
      return Promise.resolve({ ok: false, message: 'Non puoi cambiare nome durante una missione.' });
    }
    if (!S.hasRenameToken()) {
      return Promise.resolve({
        ok: false,
        message: 'Nessun Chip Cambio Identità disponibile nella Stiva o nello Zaino.'
      });
    }

    var nickCheck = validateNickname(newNickname);
    if (!nickCheck.ok) {
      return Promise.resolve({ ok: false, message: nickCheck.message });
    }

    var displayNick = nickCheck.display;
    var newKey = nickCheck.key;
    var oldKey = S.cloudState.nicknameKey;
    if (displayNick === S.cloudState.nickname) {
      return Promise.resolve({ ok: false, message: 'Il nuovo Nickname è identico a quello attuale.' });
    }

    var user = S.cloudState.user;
    S.cloudState.busy = true;
    S.cloudState.saving = true;
    notifyCloudUI(true);

    function applyCloudRenameWrite() {
      var backupCode = S.exportSaveCode();
      var renRes = S.renamePlayer(displayNick);
      if (!renRes.ok) {
        return Promise.resolve(renRes);
      }
      var nextSaveCode = S.exportSaveCode();
      var writePromise;

      if (newKey === oldKey) {
        writePromise = db.collection('saves').doc(user.uid).update({
          nickname: displayNick,
          nicknameKey: newKey,
          saveCode: nextSaveCode,
          updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        });
      } else {
        var batch = db.batch();
        batch.set(db.collection('usernames').doc(newKey), {
          uid: user.uid,
          authEmail: user.email
        });
        batch.delete(db.collection('usernames').doc(oldKey));
        batch.update(db.collection('saves').doc(user.uid), {
          nickname: displayNick,
          nicknameKey: newKey,
          saveCode: nextSaveCode,
          updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        });
        writePromise = batch.commit();
      }

      return writePromise.then(
        function () {
          S.cloudState.nickname = displayNick;
          S.cloudState.nicknameKey = newKey;
          S.cloudState.lastSavedAt = Date.now();
          S.notifyUI();
          return {
            ok: true,
            message: 'Nickname aggiornato permanentemente in ' + displayNick + ' (valido anche per il prossimo accesso).'
          };
        },
        function (err) {
          S.importSaveCode(backupCode);
          S.state.ui.activeTab = 'options';
          if (S.uiState) {
            S.uiState.lastHudVitals = null;
          }
          S.notifyUI();
          var code = err && err.code ? String(err.code) : '';
          if (code === 'permission-denied') {
            return { ok: false, message: 'Questo Nickname è già in uso. Scegline un altro.' };
          }
          return {
            ok: false,
            message: 'Errore di connessione Cloud: riprova tra poco (il Chip non è stato consumato).'
          };
        }
      );
    }

    var flowPromise = newKey === oldKey
      ? applyCloudRenameWrite()
      : db.collection('usernames').doc(newKey).get().then(
          function (snap) {
            if (snap.exists) {
              return { ok: false, message: 'Questo Nickname è già in uso. Scegline un altro.' };
            }
            return applyCloudRenameWrite();
          },
          function () {
            return {
              ok: false,
              message: 'Errore di connessione Cloud: riprova tra poco (il Chip non è stato consumato).'
            };
          }
        );

    return flowPromise.then(
      function (res) {
        S.cloudState.busy = false;
        S.cloudState.saving = false;
        notifyCloudUI(true);
        return res;
      },
      function () {
        S.cloudState.busy = false;
        S.cloudState.saving = false;
        notifyCloudUI(true);
        return {
          ok: false,
          message: 'Errore di connessione Cloud: riprova tra poco (il Chip non è stato consumato).'
        };
      }
    );
  }

  function cloudLogout() {
    if (S.state.mission && S.state.mission.active) {
      return Promise.resolve({ ok: false, message: 'Impossibile disconnettersi durante una missione attiva.' });
    }
    if (!auth) {
      return Promise.resolve({ ok: false, message: CLOUD_CONN_ERROR_MSG });
    }

    suppressAuthListener = true;
    S.cloudState.busy = true;
    notifyCloudUI(false);

    return auth.signOut().then(
      function () {
        suppressAuthListener = false;
        S.cloudState.busy = false;
        S.cloudState.status = 'signed_out';
        S.cloudState.user = null;
        S.cloudState.nickname = '';
        S.cloudState.nicknameKey = '';
        S.cloudState.lastSavedAt = null;
        S.cloudState.overlayVisible = true;
        S.cloudState.overlayMode = 'login';
        S.cloudState.overlayFromGuest = false;
        S.cloudState.overlayError = '';
        S.cloudState.guestBaselineCode = '';
        S.state = S.createInitialState();
        if (S.uiState) {
          S.uiState.lastHudVitals = null;
          S.uiState.importFeedback = { text: '', ok: true };
          S.uiState.renameFeedback = { text: '', ok: true };
          S.uiState.transferPicker = null;
        }
        S.notifyUI();
        notifyCloudUI(false);
        return { ok: true, message: 'Disconnessione effettuata.' };
      },
      function () {
        suppressAuthListener = false;
        S.cloudState.busy = false;
        notifyCloudUI(false);
        return { ok: false, message: CLOUD_CONN_ERROR_MSG };
      }
    );
  }

  S.normalizeNicknameDisplay = normalizeNicknameDisplay;
  S.normalizeNicknameKey = normalizeNicknameKey;
  S.validateNickname = validateNickname;
  S.isCloudSignedIn = isCloudSignedIn;
  S.hasUnsavedGuestProgress = hasUnsavedGuestProgress;
  S.initCloud = initCloud;
  S.enterGuestMode = enterGuestMode;
  S.openCloudAuthOverlay = openCloudAuthOverlay;
  S.cloudRegister = cloudRegister;
  S.cloudLogin = cloudLogin;
  S.cloudSaveCurrentState = cloudSaveCurrentState;
  S.cloudAutoSave = cloudAutoSave;
  S.cloudRenameAccount = cloudRenameAccount;
  S.cloudLogout = cloudLogout;
})();
