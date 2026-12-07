/*
 * Global search stub: binds Ctrl+K / ⌘K, "/" and [data-open-search] clicks.
 * Loads js/core/search-ui.js on first open. Works on file://.
 */
(function () {
  'use strict';

  const SRC = 'js/core/search-ui.js';
  let loading = null;
  let pending = false;
  let pendingOpener = null;

  function loadUi(cb) {
    if (window.SearchUI) { cb(); return; }
    if (loading) { loading.push(cb); return; }
    loading = [cb];
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = function () {
      const q = loading; loading = null;
      q.forEach(function (f) { try { f(); } catch (e) {} });
    };
    s.onerror = function () {
      loading = null;
      try { alert('Không tải được hộp tìm kiếm. Thử lại.'); } catch (e) {}
    };
    document.head.appendChild(s);
  }

  function open(opener) {
    if (window.SearchUI) { window.SearchUI.open(opener); return; }
    pending = true;
    pendingOpener = opener;
    loadUi(function () {
      if (pending) { pending = false; window.SearchUI && window.SearchUI.open(pendingOpener); pendingOpener = null; }
    });
  }

  document.addEventListener('click', function (e) {
    const t = e.target && e.target.closest && e.target.closest('[data-open-search]');
    if (t) { e.preventDefault(); open(t); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key || '').toLowerCase() === 'k') { e.preventDefault(); open(document.activeElement); return; }
    if (e.key === '/' && !/input|textarea/i.test(((document.activeElement || {}).tagName) || '')) { e.preventDefault(); open(document.activeElement); return; }
  });
})();
