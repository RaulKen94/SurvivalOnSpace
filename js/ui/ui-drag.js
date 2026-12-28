// js/ui/ui-drag.js — Motore condiviso Pointer Drag & Drop (ghost pill, soglia, cleanup Escape/blur)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var activeDragCleanup = null;

  function isPointerDragActive() {
    return Boolean(activeDragCleanup);
  }

  function abortActivePointerDrag() {
    if (typeof activeDragCleanup === 'function') {
      activeDragCleanup();
    }
  }

  function startPointerDrag(e, opts) {
    if (!e || !opts) {
      return false;
    }
    if (activeDragCleanup) {
      return false;
    }
    if (opts.checkPrimaryButton !== false && e.button !== 0) {
      return false;
    }
    if (opts.allowTouch !== true && e.pointerType === 'touch') {
      return false;
    }
    if (opts.allowInSmartphone !== true && typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
      return false;
    }

    var startX = e.clientX;
    var startY = e.clientY;
    var pointerId = e.pointerId;
    var thresholdPx = opts.thresholdPx !== undefined ? opts.thresholdPx : 5;
    var thresholdSq = thresholdPx * thresholdPx;
    var useGhost = opts.useGhost !== false;
    var bodyDragClass = opts.bodyDragClass !== false;
    var hideTooltip = opts.hideTooltip !== false;
    var suppressClick = opts.suppressNextClick !== false;
    var immediate = Boolean(opts.immediate);

    var started = false;
    var cleaned = false;
    var ghost = null;

    function activateDrag(ev) {
      started = true;
      if (hideTooltip && typeof U.hideEntityTooltip === 'function') {
        U.hideEntityTooltip();
      }
      if (bodyDragClass) {
        document.body.classList.add('is-pointer-dragging');
      }
      if (typeof opts.onStart === 'function') {
        opts.onStart(ev);
      }
      if (useGhost) {
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost-pill';
        ghost.innerHTML = typeof opts.getGhostHtml === 'function' ? opts.getGhostHtml() : '';
        ghost.style.left = Math.round(ev.clientX + 14) + 'px';
        ghost.style.top = Math.round(ev.clientY + 12) + 'px';
        document.body.appendChild(ghost);
      }
    }

    function cleanup() {
      if (cleaned) {
        return;
      }
      cleaned = true;
      var didStart = started;
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onCancel, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', onCancel);
      if (ghost && ghost.parentNode) {
        ghost.parentNode.removeChild(ghost);
      }
      ghost = null;
      if (didStart && bodyDragClass) {
        document.body.classList.remove('is-pointer-dragging');
      }
      activeDragCleanup = null;
      if (typeof opts.onCleanup === 'function') {
        opts.onCleanup(didStart);
      }
    }

    function suppressNextClickHandler(ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    function onMove(ev) {
      if (ev.pointerId !== pointerId) {
        return;
      }
      if (!started) {
        var dx = ev.clientX - startX;
        var dy = ev.clientY - startY;
        if (dx * dx + dy * dy < thresholdSq) {
          return;
        }
        activateDrag(ev);
      }
      ev.preventDefault();
      if (ghost) {
        ghost.style.left = Math.round(ev.clientX + 14) + 'px';
        ghost.style.top = Math.round(ev.clientY + 12) + 'px';
      }
      if (typeof opts.onMove === 'function') {
        var hit = document.elementFromPoint(ev.clientX, ev.clientY);
        opts.onMove(ev, hit);
      }
    }

    function onUp(ev) {
      if (ev.pointerId !== pointerId) {
        return;
      }
      var didStart = started;
      var hit = didStart ? document.elementFromPoint(ev.clientX, ev.clientY) : null;
      cleanup();
      if (!didStart) {
        return;
      }
      if (suppressClick) {
        document.addEventListener('click', suppressNextClickHandler, true);
        window.setTimeout(function () {
          document.removeEventListener('click', suppressNextClickHandler, true);
        }, 0);
      }
      if (typeof opts.onDrop === 'function') {
        opts.onDrop(ev, hit);
      }
    }

    function onCancel() {
      cleanup();
    }

    function onKey(ev) {
      if (ev.key === 'Escape') {
        cleanup();
      }
    }

    activeDragCleanup = cleanup;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onCancel, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', onCancel);

    if (immediate) {
      activateDrag(e);
      e.preventDefault();
    }

    return true;
  }

  U.isPointerDragActive = isPointerDragActive;
  U.abortActivePointerDrag = abortActivePointerDrag;
  U.startPointerDrag = startPointerDrag;
})();
