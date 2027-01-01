// js/main.js — Bootstrap & Router degli eventi UI
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var initialized = false;
  var cooldownTimerId = null;

  function handleTabBarClick(e) {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return;
    }
    var btn = e.target.closest('.tab-btn');
    if (!btn) {
      return;
    }
    var tabId = btn.getAttribute('data-tab');
    var res = S.setActiveTab(tabId);
    if (!res.ok) {
      U.showToast(res.message, 'err');
    } else {
      S.uiState.importFeedback = { text: '', ok: true };
      S.uiState.renameFeedback = { text: '', ok: true };
      S.uiState.transferPicker = null;
      if (typeof U.closeDragQtyPopover === 'function') {
        U.closeDragQtyPopover();
      }
      if (typeof U.hideEntityTooltip === 'function') {
        U.hideEntityTooltip();
      }
      if (typeof U.clearSmartphoneSelection === 'function') {
        U.clearSmartphoneSelection();
      }
      U.renderActiveTab();
    }
  }

  function handleContentClick(e) {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return;
    }
    var zoomEl = e.target.closest('[data-status-zoom]');
    if (zoomEl && typeof U.openStatusZoomOverlay === 'function') {
      U.openStatusZoomOverlay(zoomEl.getAttribute('data-status-zoom'));
      return;
    }
    if (typeof U.handleMapClick === 'function' && U.handleMapClick(e)) {
      return;
    }
    if (typeof U.handleMissionClick === 'function' && U.handleMissionClick(e)) {
      return;
    }
    if (U.handleInventoryAreaClick(e)) {
      return;
    }
    if (U.handleShipClick(e)) {
      return;
    }
    if (typeof U.handleBookClick === 'function' && U.handleBookClick(e)) {
      return;
    }
    U.handleOptionsClick(e);
  }

  function handleModalBodyClick(e) {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return;
    }
    var zoomEl = e.target.closest('[data-status-zoom]');
    if (zoomEl && typeof U.openStatusZoomOverlay === 'function') {
      U.openStatusZoomOverlay(zoomEl.getAttribute('data-status-zoom'));
      return;
    }
    if (U.handleInventoryAreaClick(e)) {
      return;
    }
    if (typeof U.handleLocationModalClick === 'function' && U.handleLocationModalClick(e)) {
      return;
    }
    if (typeof U.handleWeatherCenterModalClick === 'function' && U.handleWeatherCenterModalClick(e)) {
      return;
    }
    if (typeof U.handleWarehouseModalClick === 'function' && U.handleWarehouseModalClick(e)) {
      return;
    }
    if (typeof U.handleCompounderModalClick === 'function' && U.handleCompounderModalClick(e)) {
      return;
    }
    if (typeof U.handleTavernModalClick === 'function' && U.handleTavernModalClick(e)) {
      return;
    }
    if (typeof U.handleFuelPumpClick === 'function' && U.handleFuelPumpClick(e)) {
      return;
    }
    if (typeof U.handleMechanicModalClick === 'function' && U.handleMechanicModalClick(e)) {
      return;
    }
    if (typeof U.handleBookClick === 'function' && U.handleBookClick(e)) {
      return;
    }
    if (U.handleLootModalClick(e)) {
      return;
    }
    if (typeof U.handleAuthModalClick === 'function' && U.handleAuthModalClick(e)) {
      return;
    }
    if (typeof U.handleRenameModalClick === 'function' && U.handleRenameModalClick(e)) {
      return;
    }
    if (typeof U.handleSkipRecapModalClick === 'function' && U.handleSkipRecapModalClick(e)) {
      return;
    }

    var alphaBtn = e.target.closest('[data-alpha-jump]');
    if (alphaBtn) {
      var aParts = alphaBtn.getAttribute('data-alpha-jump').split('|');
      var listEl = document.getElementById(aParts[0]);
      var targetLetter = aParts[1];
      if (listEl && targetLetter) {
        var targetItem = listEl.querySelector('[data-alpha-letter="' + targetLetter + '"]');
        if (targetItem) {
          targetItem.scrollIntoView({ behavior: 'smooth', block: 'start' });
          targetItem.classList.remove('alpha-jump-flash');
          void targetItem.offsetWidth;
          targetItem.classList.add('alpha-jump-flash');
          window.setTimeout(function () {
            if (targetItem) {
              targetItem.classList.remove('alpha-jump-flash');
            }
          }, 950);
        }
      }
      return;
    }

    var pickBtn = e.target.closest('[data-repair-pick]');
    if (pickBtn) {
      var parts = pickBtn.getAttribute('data-repair-pick').split('|');
      var repRes = S.useItem(parts[0], parts[1], parts[2]);
      U.closeModal();
      U.showToast(repRes.message, repRes.ok ? 'ok' : 'err');
      return;
    }

    var sellConfirmBtn = e.target.closest('[data-confirm-sell-uid]');
    if (sellConfirmBtn) {
      var uid = sellConfirmBtn.getAttribute('data-confirm-sell-uid');
      var sellRes = S.sellStorageEquip(uid);
      U.closeModal();
      U.showToast(sellRes.message, sellRes.ok ? 'ok' : 'err');
    }
  }

  function handleModalBodyInput(e) {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return;
    }
    if (typeof U.handleFuelPumpInput === 'function') {
      U.handleFuelPumpInput(e);
    }
  }

  function handleContentPointerDown(e) {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return;
    }
    if (typeof U.handleAlienQueuePointerDown === 'function' && U.handleAlienQueuePointerDown(e)) {
      return;
    }
    if (typeof U.handleInventoryPointerDown === 'function') {
      U.handleInventoryPointerDown(e);
    }
  }

  function handleContentChange(e) {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return;
    }
    if (typeof U.handleOptionsChange === 'function') {
      U.handleOptionsChange(e);
    }
  }

  function handleModalPointerDownRouter(e) {
    if (typeof S.isCutsceneActive === 'function' && S.isCutsceneActive()) {
      return;
    }
    if (typeof U.handleWarehousePointerDown === 'function' && U.handleWarehousePointerDown(e)) {
      return;
    }
    if (typeof U.handleCompounderPointerDown === 'function' && U.handleCompounderPointerDown(e)) {
      return;
    }
    if (typeof U.handleInventoryPointerDown === 'function' && U.handleInventoryPointerDown(e)) {
      return;
    }
    if (typeof U.handleLootPointerDown === 'function') {
      U.handleLootPointerDown(e);
    }
  }

  function initUI() {
    if (initialized) {
      return;
    }
    initialized = true;

    var tabBar = document.getElementById('tab-bar');
    var content = document.getElementById('tab-content');
    var modalTitle = document.getElementById('modal-title');
    var modalBody = document.getElementById('modal-body');
    var modalCloseBtn = document.getElementById('modal-close-btn');

    if (tabBar) {
      tabBar.addEventListener('click', handleTabBarClick);
    }
    if (content) {
      content.addEventListener('click', handleContentClick);
      content.addEventListener('pointerdown', handleContentPointerDown);
      content.addEventListener('change', handleContentChange);
    }
    if (modalTitle) {
      modalTitle.addEventListener('click', handleModalBodyClick);
    }
    if (modalBody) {
      modalBody.addEventListener('click', handleModalBodyClick);
      modalBody.addEventListener('input', handleModalBodyInput);
      modalBody.addEventListener('pointerdown', handleModalPointerDownRouter);
    }
    if (modalCloseBtn) {
      modalCloseBtn.addEventListener('click', U.closeModal);
    }

    if (typeof U.initEntityTooltips === 'function') {
      U.initEntityTooltips();
    }
    if (typeof U.initSmartphoneMode === 'function') {
      U.initSmartphoneMode();
    }

    if (!cooldownTimerId) {
      cooldownTimerId = setInterval(U.refreshCooldownElements, 1000);
    }

    if (typeof U.initAuthUI === 'function') {
      U.initAuthUI();
    }
    if (typeof U.initTutorialUI === 'function') {
      U.initTutorialUI();
    }
    if (typeof U.initCutsceneUI === 'function') {
      U.initCutsceneUI();
    }

    S.onStateChange(U.render);
  }

  function init() {
    if (!S.state) {
      S.state = S.createInitialState();
    }
    if (typeof S.checkSpaceFlightArrival === 'function') {
      S.checkSpaceFlightArrival();
    }
    initUI();
    S.notifyUI();
    if (typeof S.syncServerClock === 'function') {
      S.syncServerClock().then(function (ok) {
        if (ok && typeof U.refreshCooldownElements === 'function') {
          U.refreshCooldownElements();
        }
      });
    }
    if (typeof S.initCloud === 'function') {
      S.initCloud();
    }
  }

  U.init = initUI;
  S.init = init;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
