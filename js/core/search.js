/*
 * Global search dialog (Ctrl+K / /, [data-open-search]). Owner: task T3364.
 * Opens a diacritic-insensitive full-text search over the generated search index
 * (js/data/search-index.js, group 'search', loaded lazily via App.need(['search'])).
 * Titles / question text only — never answers. Classic script, works on file://.
 */
(function () {
  'use strict';

  const CSS_HREF = 'css/search.css';
  const PER_KIND = 8;
  const RECENT_KEY = 'search.recent';
  const MAX_RECENT = 8;

  let cssLoaded = false;
  let indexReady = false;
  let indexLoading = null;
  let indexFailed = false;
  let openerEl = null;
  let root = null;
  let inputEl = null;
  let resultsEl = null;
  let items = [];
  let timer = null;

  const KIND_ORDER = ['question', 'lesson', 'lab', 'algo', 'bug', 'sd', 'sdlc', 'project', 'glossary', 'company'];
  const KIND_LABEL = {
    question: { vi: 'Câu hỏi', en: 'Question' },
    lesson: { vi: 'Bài học', en: 'Lesson' },
    lab: { vi: 'Debug lab', en: 'Debug lab' },
    algo: { vi: 'Thuật toán', en: 'Algorithm' },
    bug: { vi: 'Sửa bug', en: 'Bug fix' },
    sd: { vi: 'System Design', en: 'System design' },
    sdlc: { vi: 'Mô phỏng SDLC', en: 'SDLC simulation' },
    project: { vi: 'Dự án', en: 'Project' },
    glossary: { vi: 'Thuật ngữ', en: 'Glossary' },
    company: { vi: 'Công ty', en: 'Company' },
  };
  const KIND_ICON = {
    question: '❓', lesson: '📖', lab: '🔧', algo: '🧠', bug: '🐞', sd: '🏗️',
    sdlc: '🔄', project: '🛠️', glossary: '🏷️', company: '🏢',
  };
  const LEVEL_NAME = ['mid', 'senior', 'lead'];
  const ROUTE_OF = {
    question: topic => '#/bank/' + encodeURIComponent(topic),
    lesson: id => '#/learn/' + encodeURIComponent(id),
    lab: id => '#/labs/' + encodeURIComponent(id),
    algo: id => '#/algo/' + encodeURIComponent(id),
    bug: id => '#/bugs/' + encodeURIComponent(id),
    sd: id => '#/sd/' + encodeURIComponent(id),
    sdlc: id => '#/sdlc/' + encodeURIComponent(id),
    project: id => '#/projects/' + encodeURIComponent(id),
  };

  function t(key, vars) { return App.t ? App.t('search.' + key, vars) : ('search.' + key); }

  App.i18n.add({
    vi: {
      'search.title': 'Tìm kiếm',
      'search.ph': 'Tìm câu hỏi, bài học, lab, thuật toán…',
      'search.label': 'Tìm kiếm',
      'search.recent': 'Tìm kiếm gần đây',
      'search.clear': 'Xoá lịch sử',
      'search.noresult': 'Không có kết quả nào khớp.',
      'search.loading': 'Đang tải chỉ mục…',
      'search.error': 'Không tải được chỉ mục.',
      'search.close': 'Đóng tìm kiếm',
      'search.more': 'Xem thêm',
      'search.kbd': '<kbd>↑</kbd><kbd>↓</kbd> chọn · <kbd>Enter</kbd> mở · <kbd>Esc</kbd> đóng',
      'search.kind.question': 'Câu hỏi', 'search.kind.lesson': 'Bài học', 'search.kind.lab': 'Debug lab',
      'search.kind.algo': 'Thuật toán', 'search.kind.bug': 'Sửa bug', 'search.kind.sd': 'System Design',
      'search.kind.sdlc': 'Mô phỏng SDLC', 'search.kind.project': 'Dự án',
      'search.kind.glossary': 'Thuật ngữ', 'search.kind.company': 'Công ty',
      'search.meta.level': 'Level {level}',
      'search.meta.topic': '{topic}',
    },
    en: {
      'search.title': 'Search',
      'search.ph': 'Search questions, lessons, labs, algorithms…',
      'search.label': 'Search',
      'search.recent': 'Recent searches',
      'search.clear': 'Clear history',
      'search.noresult': 'No results match.',
      'search.loading': 'Loading index…',
      'search.error': 'Could not load index.',
      'search.close': 'Close search',
      'search.more': 'Show more',
      'search.kbd': '<kbd>↑</kbd><kbd>↓</kbd> select · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close',
      'search.kind.question': 'Question', 'search.kind.lesson': 'Lesson', 'search.kind.lab': 'Debug lab',
      'search.kind.algo': 'Algorithm', 'search.kind.bug': 'Bug fix', 'search.kind.sd': 'System design',
      'search.kind.sdlc': 'SDLC simulation', 'search.kind.project': 'Project',
      'search.kind.glossary': 'Glossary', 'search.kind.company': 'Company',
      'search.meta.level': 'Level {level}',
      'search.meta.topic': '{topic}',
    },
  });

  function fold(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  function readRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (e) { return []; }
  }
  function writeRecent(q) {
    try {
      const r = readRecent().filter(x => x !== q);
      r.unshift(q);
      localStorage.setItem(RECENT_KEY, JSON.stringify(r.slice(0, MAX_RECENT)));
    } catch (e) {}
  }
  function clearRecent() {
    try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
  }

  function loadCss() {
    if (cssLoaded) return Promise.resolve();
    cssLoaded = true;
    return new Promise(resolve => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = CSS_HREF;
      link.onload = () => resolve(true);
      link.onerror = () => resolve(false);
      document.head.appendChild(link);
    });
  }

  function loadIndex() {
    if (indexReady) return Promise.resolve();
    if (indexLoading) return indexLoading;
    indexLoading = loadCss().then(() => App.need(['search']))
      .then(() => { indexReady = true; indexFailed = false; buildItems(); })
      .catch(() => { indexReady = true; indexFailed = true; });
    return indexLoading;
  }

  /** Flatten window.SEARCH_INDEX into searchable items (folded strings precomputed once). */
  function buildItems() {
    const SI = window.SEARCH_INDEX || {};
    items = [];

    function push(kind, id, title, group, level, href, text) {
      items.push({
        kind, id, title: String(title || ''), group: String(group || ''),
        level: level != null ? level : '',
        href: href || '#/',
        foldedTitle: fold(title),
        foldedText: fold(text || ''),
      });
    }

    // questions: q[topic] -> [id(num|str), level, text, tags, flags]
    Object.keys(SI.q || {}).forEach(topic => {
      (SI.q[topic] || []).forEach(r => {
        const id = typeof r[0] === 'number' ? topic + '-' + String(r[0]).padStart(3, '0') : String(r[0]);
        push('question', id, r[2], topic, r[1], ROUTE_OF.question(topic), String(r[2] || ''));
      });
    });
    // lessons: lesson[track] -> [id, level, title, tags]
    Object.keys(SI.lesson || {}).forEach(track => {
      (SI.lesson[track] || []).forEach(r => {
        const id = typeof r[0] === 'number' ? 'lesson-' + track + '-' + String(r[0]).padStart(3, '0') : String(r[0]);
        push('lesson', id, r[2], track, r[1], ROUTE_OF.lesson(id), '');
      });
    });
    // labs: lab[category] -> [id, level, title, tags]
    Object.keys(SI.lab || {}).forEach(cat => {
      (SI.lab[cat] || []).forEach(r => {
        const id = typeof r[0] === 'number' ? 'lab-' + cat + '-' + String(r[0]).padStart(3, '0') : String(r[0]);
        push('lab', id, r[2], cat, r[1], ROUTE_OF.lab(id), '');
      });
    });
    // algos -> [id, difficulty, pattern, title, tags]
    (SI.algo || []).forEach(r => {
      const id = typeof r[0] === 'number' ? 'algo-' + String(r[0]).padStart(3, '0') : String(r[0]);
      push('algo', id, r[3], String(r[2] || ''), r[1], ROUTE_OF.algo(id), '');
    });
    // bugs -> [id, level, severity, title, domain, tags]
    (SI.bug || []).forEach(r => {
      const id = typeof r[0] === 'number' ? 'bug-' + String(r[0]).padStart(3, '0') : String(r[0]);
      push('bug', id, r[3], String(r[4] || ''), r[1], ROUTE_OF.bug(id), '');
    });
    // sd -> [id, level, kind, title]
    (SI.sd || []).forEach(r => {
      const id = typeof r[0] === 'number' ? 'sd-' + String(r[0]).padStart(3, '0') : String(r[0]);
      push('sd', id, r[3], String(r[2] || ''), r[1], ROUTE_OF.sd(id), '');
    });
    // sdlc -> [id, level, title, domain]
    (SI.sdlc || []).forEach(r => {
      const id = typeof r[0] === 'number' ? 'sdlc-' + String(r[0]).padStart(3, '0') : String(r[0]);
      push('sdlc', id, r[2], String(r[3] || ''), r[1], ROUTE_OF.sdlc(id), '');
    });
    // projects -> [id, level, title, skills]
    (SI.project || []).forEach(r => {
      push('project', String(r[0]), r[2], String(r[3] || ''), r[1], ROUTE_OF.project(String(r[0])), '');
    });
    // glossary -> [id, term, aliases, short]
    (SI.glossary || []).forEach(r => {
      push('glossary', String(r[0]), r[1], '', '', null, String(r[3] || ''));
    });
    // company -> [id, name, type, icon]
    (SI.company || []).forEach(r => {
      push('company', String(r[0]), r[1], String(r[2] || ''), '', null, '');
    });
  }

  /** Score an item for a list of query words; -1 = no match. */
  function matchScore(item, words) {
    const ft = item.foldedTitle;
    let total = 0;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      let best = 0;
      if (ft.indexOf(w) === 0) best = 100;
      else {
        const wi = ft.indexOf(' ' + w);
        if (wi >= 0) best = 70;
        else { const ti = ft.indexOf(w); if (ti >= 0) best = 40; }
      }
      if (best === 0 && item.foldedText && item.foldedText.indexOf(w) >= 0) best = 10;
      if (best === 0) return -1;
      total += best;
    }
    return total;
  }

  function escHtml(s) { return App.esc ? App.esc(String(s)) : String(s); }

  /** Escape then wrap matched query words in <mark>. */
  function highlight(text, words) {
    const e = escHtml(text);
    const low = e.toLowerCase();
    const ranges = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      let pos = 0;
      while ((pos = low.indexOf(w, pos)) >= 0) {
        ranges.push([pos, pos + w.length]);
        pos += w.length;
      }
    }
    ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [];
    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i];
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) { if (r[1] > last[1]) last[1] = r[1]; }
      else merged.push([r[0], r[1]]);
    }
    let out = '', last = 0;
    for (let i = 0; i < merged.length; i++) {
      const [s, e2] = merged[i];
      out += e.slice(last, s);
      out += '<mark class="search-hit">' + e.slice(s, e2) + '</mark>';
      last = e2;
    }
    out += e.slice(last);
    return out;
  }

  function levelLabel(level) {
    const name = LEVEL_NAME[level];
    if (!name) return '';
    return App.t ? App.t('search.meta.level', { level: App.LEVELS ? App.LEVELS[name] : name }) : name;
  }

  function kindLabel(kind) {
    const L = KIND_LABEL[kind];
    return L ? (App.t ? App.t('search.kind.' + kind) : L.vi) : kind;
  }

  // inner markup only: openDialog() creates the .search-wrap root (role=dialog) itself. A second .search-wrap in here
  // would stay at opacity 0 (search.css shows only .search-wrap.open) and hide the whole box.
  function buildDialogHtml() {
    return '<button type="button" class="search-close" data-act="close" aria-label="' + escHtml(t('close')) + '">✕</button>' +
      '<div class="search-pane">' +
      '<div class="search-head">' +
      '<h2 class="search-title">' + escHtml(t('title')) + '</h2>' +
      '<span class="search-kbd">' + t('kbd') + '</span>' +
      '</div>' +
      '<div class="search-field">' +
      '<label for="search-input" class="search-label">' + escHtml(t('label')) + '</label>' +
      '<input type="search" id="search-input" class="input" autocomplete="off" spellcheck="false" ' +
      'placeholder="' + escHtml(t('ph')) + '" aria-label="' + escHtml(t('label')) + '">' +
      '<button type="button" class="search-clear" data-act="clear" aria-label="' + escHtml(t('clear')) + '" hidden>✕</button>' +
      '</div>' +
      '<div class="search-recent" aria-label="' + escHtml(t('recent')) + '"></div>' +
      '<div class="search-results" role="listbox" aria-label="Kết quả tìm kiếm"></div>' +
      '</div>';
  }

  function openDialog() {
    openerEl = document.activeElement || document.body;
    loadCss();
    if (!root) {
      root = document.createElement('div');
      root.className = 'search-wrap';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', t('title'));
      root.innerHTML = buildDialogHtml();
      document.body.appendChild(root);
      inputEl = root.querySelector('#search-input');
      resultsEl = root.querySelector('.search-results');
      root.addEventListener('click', onOverlayClick);
      inputEl.addEventListener('input', onInput);
      inputEl.addEventListener('focus', onInputFocus);
      document.addEventListener('keydown', onDocKeydown);
    }
    root.classList.add('open');
    root.classList.remove('closing');
    root.setAttribute('aria-hidden', 'false');
    inputEl.focus();   // also while the index loads: what the user types is searched once it is ready
    if (indexFailed) { renderError(); return; }
    if (!indexReady) {
      renderLoading();
      loadIndex().then(render, renderError);
      return;
    }
    if (items.length === 0) buildItems();
    render();
    inputEl.focus();
  }

  function closeDialog() {
    if (!root) return;
    root.classList.remove('open');
    root.classList.add('closing');
    root.setAttribute('aria-hidden', 'true');
    clearTimeout(timer);
    timer = null;
    inputEl.value = '';
    items = [];
    resultsEl.innerHTML = '';
    setTimeout(() => {
      if (root && root.parentNode) { root.parentNode.removeChild(root); root = null; inputEl = null; resultsEl = null; }
      if (openerEl && typeof openerEl.focus === 'function') { try { openerEl.focus(); } catch (e) {} }
      openerEl = null;
    }, 200);
  }

  function renderLoading() {
    resultsEl.innerHTML = '<div class="search-loading"><span class="ai-loading"></span> ' + escHtml(t('loading')) + '</div>';
  }
  function renderError() {
    resultsEl.innerHTML =
      '<div class="search-empty"><p>' + escHtml(t('error')) + '</p>' +
      '<button type="button" class="btn primary" data-act="reload">↻ ' + escHtml(t('error')) + '</button></div>';
  }

  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(() => { render(); }, 60);
    const clearBtn = root.querySelector('.search-clear');
    if (clearBtn) clearBtn.hidden = !inputEl.value;
  }
  function onInputFocus() {
    const clearBtn = root.querySelector('.search-clear');
    if (clearBtn) clearBtn.hidden = !inputEl.value;
  }

  function render() {
    if (!root || !inputEl) return;
    const query = inputEl.value.trim();
    const clearBtn = root.querySelector('.search-clear');
    if (clearBtn) clearBtn.hidden = !query;
    resultsEl.innerHTML = '';

    if (!query) {
      renderRecent();
      return;
    }
    if (indexFailed) { renderError(); return; }
    if (!indexReady) { renderLoading(); return; }

    const words = fold(query).split(/\s+/).filter(Boolean);
    const matched = [];
    for (let i = 0; i < items.length; i++) {
      const s = matchScore(items[i], words);
      if (s >= 0) matched.push({ item: items[i], score: s });
    }
    matched.sort((a, b) => b.score - a.score || (a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0));

    const byKind = new Map();
    for (let i = 0; i < matched.length; i++) {
      const k = matched[i].item.kind;
      if (!byKind.has(k)) byKind.set(k, []);
      byKind.get(k).push(matched[i]);
    }

    let any = false;
    for (let i = 0; i < KIND_ORDER.length; i++) {
      const kind = KIND_ORDER[i];
      const list = byKind.get(kind);
      if (!list || !list.length) continue;
      any = true;
      renderKind(kind, list);
    }
    if (!any) {
      resultsEl.innerHTML = '<div class="search-empty"><p>' + escHtml(t('noresult')) + '</p></div>';
    }
    writeRecent(query);
  }

  function renderKind(kind, list) {
    const showAll = false; // kept simple: PER_KIND cap, no expand state persisted across renders here
    const showList = list.slice(0, PER_KIND);
    const remaining = list.length - PER_KIND;

    const sec = document.createElement('section');
    sec.className = 'search-kind';
    const label = kindLabel(kind);
    sec.innerHTML =
      '<h3 class="search-kind-label">' + escHtml(label) +
      '<span class="search-kind-count">(' + list.length + ')</span></h3>' +
      '<ul class="search-list" role="group"></ul>';
    const ul = sec.querySelector('.search-list');
    for (let i = 0; i < showList.length; i++) {
      const m = showList[i];
      const it = m.item;
      const titleHtml = highlight(it.title, fold(inputEl ? inputEl.value : '').split(/\s+/).filter(Boolean));
      const subParts = [];
      if (it.group) subParts.push(escHtml(it.group));
      const lv = levelLabel(it.level);
      if (lv) subParts.push(lv);
      const href = it.href || '#/';
      const disabled = !href || href === '#/';
      ul.innerHTML +=
        '<li><button type="button" class="search-item' + (disabled ? ' search-item-disabled' : '') +
        '" data-act="open" data-href="' + escHtml(href) + '" aria-label="' +
        escHtml(it.title + ', ' + label + (it.group ? ', ' + it.group : '') + '') + '">' +
        '<span class="search-item-icon" aria-hidden="true">' + KIND_ICON[kind] + '</span>' +
        '<div class="search-item-body">' +
        '<div class="search-item-title">' + titleHtml + '</div>' +
        (subParts.length ? '<div class="search-item-sub">' + subParts.join(' · ') + '</div>' : '') +
        '</div></button></li>';
    }
    if (remaining > 0) {
      ul.innerHTML +=
        '<li><button type="button" class="search-item search-item-more" data-act="more" data-kind="' + escHtml(kind) + '">' +
        escHtml(t('more')) + ' (' + remaining + ')' + '</button></li>';
    }
    resultsEl.appendChild(sec);
  }

  function renderRecent() {
    const recent = readRecent();
    resultsEl.innerHTML = '';
    if (recent.length) {
      const sec = document.createElement('section');
      sec.className = 'search-kind';
      sec.innerHTML =
        '<h3 class="search-kind-label">' + escHtml(t('recent')) +
        '<button type="button" class="search-clear-recent" data-act="clear-recent" aria-label="' + escHtml(t('clear')) + '">✕</button>' +
        '</h3><ul class="search-list"></ul>';
      const ul = sec.querySelector('.search-list');
      for (let i = 0; i < recent.length; i++) {
        ul.innerHTML +=
          '<li><button type="button" class="search-item search-item-recent" data-act="open-recent" data-q="' +
          escHtml(recent[i]) + '"><span class="search-item-icon" aria-hidden="true">⏱</span>' +
          '<div class="search-item-body"><div class="search-item-title">' + escHtml(recent[i]) + '</div></div></button></li>';
      }
      resultsEl.appendChild(sec);
    } else {
      resultsEl.innerHTML = '<div class="search-empty"><p>' + escHtml(t('noresult')) + '</p></div>';
    }
  }

  function openHref(href) {
    if (!href || href === '#/') return;
    App.navigate(href);
    closeDialog();
  }

  function onDocKeydown(e) {
    if (!root || !root.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); closeDialog(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      const active = document.activeElement;
      if (active && active.classList && active.classList.contains('search-item') && !active.classList.contains('search-item-disabled') && !active.classList.contains('search-item-more')) {
        openHref(active.getAttribute('data-href'));
        return;
      }
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const buttons = [...root.querySelectorAll('.search-item:not([hidden])')];
      if (!buttons.length) return;
      let idx = buttons.indexOf(document.activeElement);
      if (idx < 0) idx = e.key === 'ArrowDown' ? -1 : buttons.length;
      idx = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
      if (idx < 0) idx = buttons.length - 1;
      if (idx >= buttons.length) idx = 0;
      const target = buttons[idx];
      if (target) { target.focus(); target.scrollIntoView({ block: 'nearest' }); }
    }
  }

  function onOverlayClick(e) {
    if (e.target === root) { e.preventDefault(); closeDialog(); }
  }

  function onRootClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    e.preventDefault();
    const act = btn.getAttribute('data-act');
    if (act === 'close' || act === 'clear') { closeDialog(); return; }
    if (act === 'reload') { indexFailed = false; indexReady = false; indexLoading = null; renderLoading(); loadIndex().then(render, renderError); return; }
    if (act === 'clear-recent') { clearRecent(); renderRecent(); return; }
    if (act === 'open') { openHref(btn.getAttribute('data-href')); return; }
    if (act === 'open-recent') {
      inputEl.value = btn.getAttribute('data-q') || '';
      const clearBtn = root.querySelector('.search-clear');
      if (clearBtn) clearBtn.hidden = !inputEl.value;
      render();
      return;
    }
    if (act === 'more') {
      // show all for this kind: re-render without cap
      const kind = btn.getAttribute('data-kind');
      const query = inputEl.value.trim();
      const words = fold(query).split(/\s+/).filter(Boolean);
      const matched = [];
      for (let i = 0; i < items.length; i++) {
        const s = matchScore(items[i], words);
        if (s >= 0 && items[i].kind === kind) matched.push({ item: items[i], score: s });
      }
      matched.sort((a, b) => b.score - a.score || (a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0));
      const sec = document.createElement('section');
      sec.className = 'search-kind';
      sec.innerHTML = '<h3 class="search-kind-label">' + escHtml(kindLabel(kind)) +
        '<span class="search-kind-count">(' + matched.length + ')</span></h3><ul class="search-list"></ul>';
      const ul = sec.querySelector('.search-list');
      for (let i = 0; i < matched.length; i++) {
        const m = matched[i], it = m.item;
        const titleHtml = highlight(it.title, words);
        const subParts = [];
        if (it.group) subParts.push(escHtml(it.group));
        const lv = levelLabel(it.level);
        if (lv) subParts.push(lv);
        ul.innerHTML +=
          '<li><button type="button" class="search-item" data-act="open" data-href="' + escHtml(it.href || '#/') + '" aria-label="' +
          escHtml(it.title + ', ' + kindLabel(kind)) + '">' +
          '<span class="search-item-icon" aria-hidden="true">' + (KIND_ICON[kind] || '') + '</span>' +
          '<div class="search-item-body"><div class="search-item-title">' + titleHtml + '</div>' +
          (subParts.length ? '<div class="search-item-sub">' + subParts.join(' · ') + '</div>' : '') +
          '</div></button></li>';
      }
      resultsEl.appendChild(sec);
      btn.parentNode && btn.parentNode.removeChild(btn.parentNode); // remove the 'more' li
      return;
    }
  }

  function init() {
    // delegate clicks inside the dialog (attached when dialog exists)
    document.addEventListener('click', function (e) {
      const t = e.target.closest && e.target.closest('[data-open-search]');
      if (t) { e.preventDefault(); openDialog(); }
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openDialog(); return; }
      if (e.key === '/' && !/input|textarea/i.test((document.activeElement || {}).tagName)) { e.preventDefault(); openDialog(); return; }
    });
    // clicks on dialog items (root may not exist yet; use document delegation once root exists)
    document.addEventListener('click', function (e) {
      if (!root || !root.contains(e.target)) return;
      onRootClick(e);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
