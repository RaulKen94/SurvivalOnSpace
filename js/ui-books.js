// js/ui-books.js — Interfaccia Biblioteca di bordo, Lettura Pagine, Note Autore e Dettagli Libro
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  function renderLibrarySection() {
    var unlocked = (S.state && S.state.booksUnlocked) || [];
    if (unlocked.length === 0) {
      return '<p class="section-subtitle">Nessun libro ancora in collezione. I libri trovati appariranno qui.</p>';
    }

    var html = '<div class="inv-item-list">';
    var i, bookId, book;
    for (i = 0; i < unlocked.length; i += 1) {
      bookId = unlocked[i];
      book = typeof S.getBook === 'function' ? S.getBook(bookId) : null;
      if (!book) {
        continue;
      }
      html += (
        '<div class="inv-item-card" data-hover-entity="book" data-hover-id="' + U.escapeHtml(book.id) + '">' +
          '<div class="inv-item-row">' +
            '<div class="inv-item-info">' +
              '<span class="inv-item-title-line"><strong>' + (U.icon('items', 'book') || '📖') + ' ' + U.escapeHtml(book.title) + '</strong></span>' +
              '<span class="inv-item-sub">Capitolo ' + U.escapeHtml(book.chapter) + '</span>' +
            '</div>' +
            '<div class="inv-item-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" data-book-open="' + U.escapeHtml(book.id) + '">Leggi</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    html += '</div>';
    return html;
  }

  function renderBookModalContent(book, state) {
    var pages = Array.isArray(book.pages) && book.pages.length > 0 ? book.pages : [''];
    var totalPages = pages.length;
    var pageIndex = S.clampInt(state.pageIndex, 0, Math.max(0, totalPages - 1), 0);

    if (state.view === 'notes') {
      return {
        title: '🖋️ Note Autore',
        bodyHtml: (
          '<div class="book-meta-card">' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Firma</span>' +
              '<div class="book-meta-text">' + U.escapeHtml(book.authorSignature || '') + '</div>' +
            '</div>' +
            '<div class="book-meta-spacer"></div>' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Note</span>' +
              '<div class="book-meta-text">' + U.escapeHtml(book.authorNotes || '') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="book-actions-bar">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-book-view="read">◀ Torna al Libro</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-book-close="1">Chiudi Libro</button>' +
          '</div>'
        )
      };
    }

    if (state.view === 'details') {
      var pagesPhrase = 'È un libro di ' + S.formatNumber(totalPages) + (totalPages === 1 ? ' pagina.' : ' pagine.');
      return {
        title: '🔍 Dettagli Libro',
        bodyHtml: (
          '<div class="book-meta-card">' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Nome del Libro</span>' +
              '<div class="book-meta-text">' + U.escapeHtml(book.title) + '</div>' +
            '</div>' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Capitolo</span>' +
              '<div class="book-meta-text">' + U.escapeHtml(book.chapter) + '</div>' +
            '</div>' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Effetto</span>' +
              '<div class="book-meta-text">' + U.escapeHtml(book.effectText || '') + '</div>' +
            '</div>' +
            '<div class="book-meta-spacer"></div>' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Luogo di ritrovamento</span>' +
              '<div class="book-meta-text">' + U.escapeHtml(book.foundPlanetLabel || '') + '</div>' +
            '</div>' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Difficoltà missione</span>' +
              '<div class="book-meta-text">' + S.formatNumber(book.missionDifficulty) + '</div>' +
            '</div>' +
            '<div class="book-meta-row">' +
              '<span class="book-meta-label">Valore</span>' +
              '<div class="book-meta-text val-credits">' + S.formatNumber(book.valueCredits) + ' Crediti</div>' +
            '</div>' +
            '<div class="book-meta-spacer"></div>' +
            '<div class="book-meta-pages">' + U.escapeHtml(pagesPhrase) + '</div>' +
          '</div>' +
          '<div class="book-actions-bar">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-book-view="read">◀ Torna al Libro</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-book-close="1">Chiudi Libro</button>' +
          '</div>'
        )
      };
    }

    return {
      title: (U.icon('items', 'book') || '📖') + ' ' + book.title + ' — Capitolo ' + book.chapter,
      bodyHtml: (
        '<div class="book-page-box">' +
          '<div class="book-page-header">Pagina ' + S.formatNumber(pageIndex + 1) + ' / ' + S.formatNumber(totalPages) + '</div>' +
          '<p class="book-page-text">' + U.escapeHtml(pages[pageIndex]) + '</p>' +
        '</div>' +
        '<div class="book-pager">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-book-page-delta="-1"' + (pageIndex <= 0 ? ' disabled' : '') + '>◀ Indietro</button>' +
          '<span class="book-pager-status">Pagina ' + S.formatNumber(pageIndex + 1) + ' / ' + S.formatNumber(totalPages) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-book-page-delta="1"' + (pageIndex >= totalPages - 1 ? ' disabled' : '') + '>Avanti ▶</button>' +
        '</div>' +
        '<div class="book-actions-bar">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-book-view="notes">🖋️ Note Autore</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-book-view="details">🔍 Dettagli Libro</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-book-close="1">Chiudi Libro</button>' +
        '</div>'
      )
    };
  }

  function refreshBookModal() {
    var st = S.uiState.bookModal;
    if (S.uiState.activeModalKind !== 'book_reader' || !st) {
      return;
    }
    var book = typeof S.getBook === 'function' ? S.getBook(st.bookId) : null;
    if (!book) {
      return;
    }
    var content = renderBookModalContent(book, st);
    var titleEl = document.getElementById('modal-title');
    var bodyEl = document.getElementById('modal-body');
    if (titleEl) {
      titleEl.textContent = content.title;
    }
    if (bodyEl) {
      bodyEl.innerHTML = content.bodyHtml;
    }
  }

  function openBookReader(bookId) {
    var book = typeof S.getBook === 'function' ? S.getBook(bookId) : null;
    if (!book || typeof S.hasBook !== 'function' || !S.hasBook(bookId)) {
      return;
    }
    if (typeof S.markBookOpened === 'function') {
      S.markBookOpened(bookId);
    }
    S.uiState.bookModal = {
      bookId: bookId,
      view: 'read',
      pageIndex: 0
    };
    var content = renderBookModalContent(book, S.uiState.bookModal);
    U.openModal(content.title, content.bodyHtml, {
      kind: 'book_reader',
      size: 'wide'
    });
  }

  function handleBookClick(e) {
    var openBtn = e.target.closest('[data-book-open]');
    if (openBtn) {
      openBookReader(openBtn.getAttribute('data-book-open'));
      return true;
    }

    var deltaBtn = e.target.closest('[data-book-page-delta]');
    if (deltaBtn && S.uiState.bookModal) {
      var book = typeof S.getBook === 'function' ? S.getBook(S.uiState.bookModal.bookId) : null;
      var maxIdx = book && Array.isArray(book.pages) ? Math.max(0, book.pages.length - 1) : 0;
      var delta = S.toInt(deltaBtn.getAttribute('data-book-page-delta'), 0);
      S.uiState.bookModal.pageIndex = S.clampInt(S.uiState.bookModal.pageIndex + delta, 0, maxIdx, 0);
      refreshBookModal();
      return true;
    }

    var viewBtn = e.target.closest('[data-book-view]');
    if (viewBtn && S.uiState.bookModal) {
      var targetView = viewBtn.getAttribute('data-book-view');
      if (targetView === 'read' || targetView === 'notes' || targetView === 'details') {
        S.uiState.bookModal.view = targetView;
        refreshBookModal();
      }
      return true;
    }

    if (e.target.closest('[data-book-close]')) {
      U.closeModal();
      return true;
    }

    return false;
  }

  U.renderLibrarySection = renderLibrarySection;
  U.openBookReader = openBookReader;
  U.refreshBookModal = refreshBookModal;
  U.handleBookClick = handleBookClick;
})();
