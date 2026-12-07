/* View "algo" — owner: task T1494. Contract: see AGENTS.md "Views". */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'algo.title': 'Luyện thuật toán',
      'algo.subtitle': 'Luyện thuật toán: đề, gợi ý từng bước, editor, timer, lời giải Java.',
      'algo.emptyTitle': 'Chưa có bài nào trong ngân hàng.',
      'algo.emptyHint': 'Quay lại sau khi kho bài được thêm.',
      'algo.filterAll': 'Tất cả',
      'algo.filterDue': 'Đến hạn giải lại',
      'algo.filterUnseen': 'Chưa làm',
      'algo.filterUnknown': 'Chưa giải được',
      'algo.filterReview': 'Cần làm lại',
      'algo.filterKnown': 'Đã giải',
      'algo.filterAllDiff': 'Mọi độ khó',
      'algo.filterAllPattern': 'Mọi pattern',
      'algo.filterAllStatus': 'Mọi trạng thái',
      'algo.searchPlaceholder': 'Tìm theo tên, pattern, tag…',
      'algo.searchAria': 'Tìm bài',
      'algo.searchLabel': 'Độ khó',
      'algo.patternLabel': 'Pattern',
      'algo.statusLabel': 'Trạng thái',
      'algo.randomBtn': 'Bài ngẫu nhiên',
      'algo.viewAllBtn': 'Xem tất cả',
      'algo.emptyFilterTitle': 'Không có bài nào khớp bộ lọc',
      'algo.emptyFilterHint': 'Thử bỏ bớt điều kiện lọc hoặc xoá ô tìm kiếm.',
      'algo.progressAria': 'Tiến độ',
      'algo.solvedText': '{n} bài đã giải',
      'algo.matchedText': '{n} bài khớp bộ lọc',
      'algo.notFoundTitle': 'Không tìm thấy bài',
      'algo.notFoundHint': 'Bài {id} không có trong ngân hàng.',
      'algo.notFoundBack': 'Về danh sách',
      'algo.listBack': '← Danh sách',
      'algo.hintTitle': 'Gợi ý',
      'algo.hintBtn': 'Gợi ý',
      'algo.hintDone': 'Đã hết gợi ý',
      'algo.hintNext': 'Gợi ý {n}/{total}',
      'algo.hintShortcut': 'Phím tắt <kbd>H</kbd> để mở gợi ý tiếp theo.',
      'algo.timerGoal': 'Mục tiêu {n} phút',
      'algo.timerOver': 'Đã vượt mục tiêu {n} phút',
      'algo.timerStart': 'Bắt đầu',
      'algo.timerPause': 'Tạm dừng',
      'algo.timerResume': 'Tiếp tục',
      'algo.timerReset': 'Đặt lại',
      'algo.minuteUnit': 'phút',
      'algo.editorPlaceholder': 'Viết code Java ở đây',
      'algo.editorAria': 'Editor Java',
      'algo.editorTip': 'Viết lời giải như phỏng vấn thật.',
      'algo.editorRunTip': 'Ctrl+Enter để chạy test trên Wandbox (Java 21).',
      'algo.editorNoTest': 'Bài này chưa có test tự động.',
      'algo.runBtn': '▶ Chạy test',
      'algo.reviewBtn': 'AI review code',
      'algo.copyBtn': 'Sao chép code',
      'algo.copyDone': 'Đã sao chép',
      'algo.resetBtn': 'Xoá code',
      'algo.resetConfirm': 'Xoá toàn bộ code đang soạn?',
      'algo.solutionBtn': 'Xem lời giải',
      'algo.solutionConfirm': 'Bạn mới dùng {n}/{total} gợi ý. Xem lời giải luôn? (Nên tự viết lại trước đã)',
      'algo.solutionTitle': 'Lời giải',
      'algo.runTesting': 'Đang chạy test…',
      'algo.runNotConfigured': 'Máy chạy code chưa được cấu hình. Bạn có thể dùng AI review code.',
      'algo.reviewTesting': 'AI đang review code…',
      'algo.markKnown': 'Đã giải',
      'algo.markReview': 'Cần ôn',
      'algo.markUnknown': 'Chưa giải được',
      'algo.savedLabel': 'Đã lưu ✓',
      'algo.savedLabels': 'saved',
      'algo.complexityLabel': 'Độ phức tạp:',
      'algo.followUpTitle': 'Câu hỏi follow-up',
      'algo.shortcutsTitle': 'Phím tắt:',
      'algo.shortcutHint': '<kbd>H</kbd> Gợi ý  <kbd>S</kbd> Lời giải  <kbd>Ctrl+Enter</kbd> Chạy test',
      'algo.advTitle': 'Tuỳ chọn nâng cao',
      'algo.resultText': '<strong>{n}</strong> bài khớp',
      'algo.clearFilters': 'Xoá bộ lọc',
      'algo.randomShort': 'Bài ngẫu nhiên',
      'algo.listKeys': 'Phím tắt: <kbd>/</kbd> tìm kiếm · <kbd>R</kbd> bài ngẫu nhiên',
      'algo.solvedOf': '{n}/{total} bài đã giải',
      'algo.patOther': 'Khác',
      'algo.patDesign': 'Thiết kế & thực tế',
    },
    en: {
      'algo.title': 'Algorithm Practice',
      'algo.subtitle': 'Algorithm practice: prompt, step hints, editor, timer, Java solution.',
      'algo.emptyTitle': 'No algorithm exercises yet.',
      'algo.emptyHint': 'Check back once the bank is added.',
      'algo.filterAll': 'All',
      'algo.filterDue': 'Due for review',
      'algo.filterUnseen': 'Not done',
      'algo.filterUnknown': 'Can\'t solve',
      'algo.filterReview': 'Needs redo',
      'algo.filterKnown': 'Solved',
      'algo.filterAllDiff': 'All difficulties',
      'algo.filterAllPattern': 'All patterns',
      'algo.filterAllStatus': 'All statuses',
      'algo.searchPlaceholder': 'Search by name, pattern, tag…',
      'algo.searchAria': 'Find exercise',
      'algo.searchLabel': 'Difficulty',
      'algo.patternLabel': 'Pattern',
      'algo.statusLabel': 'Status',
      'algo.randomBtn': 'Random exercise',
      'algo.viewAllBtn': 'View all',
      'algo.emptyFilterTitle': 'No exercises match the filter',
      'algo.emptyFilterHint': 'Try removing some filter conditions or clearing the search.',
      'algo.progressAria': 'Progress',
      'algo.solvedText': '{n} solved',
      'algo.matchedText': '{n} matched',
      'algo.notFoundTitle': 'Exercise not found',
      'algo.notFoundHint': 'Exercise {id} is not in the bank.',
      'algo.notFoundBack': 'Back to list',
      'algo.listBack': '← List',
      'algo.hintTitle': 'Hints',
      'algo.hintBtn': 'Hint',
      'algo.hintDone': 'No more hints',
      'algo.hintNext': 'Hint {n}/{total}',
      'algo.hintShortcut': 'Shortcut <kbd>H</kbd> for next hint.',
      'algo.timerGoal': 'Goal: {n} min',
      'algo.timerOver': 'Over goal {n} min',
      'algo.timerStart': 'Start',
      'algo.timerPause': 'Pause',
      'algo.timerResume': 'Resume',
      'algo.timerReset': 'Reset',
      'algo.minuteUnit': 'min',
      'algo.editorPlaceholder': 'Write your Java code here',
      'algo.editorAria': 'Java editor',
      'algo.editorTip': 'Write your solution like a real interview.',
      'algo.editorRunTip': 'Ctrl+Enter to run tests on Wandbox (Java 21).',
      'algo.editorNoTest': 'This exercise has no automatic tests.',
      'algo.runBtn': '▶ Run tests',
      'algo.reviewBtn': 'AI review code',
      'algo.copyBtn': 'Copy code',
      'algo.copyDone': 'Copied',
      'algo.resetBtn': 'Clear code',
      'algo.resetConfirm': 'Clear all code? Current work will be lost.',
      'algo.solutionBtn': 'Show solution',
      'algo.solutionConfirm': 'You used {n}/{total} hints. Still view the solution? (Write it again first)',
      'algo.solutionTitle': 'Solution',
      'algo.runTesting': 'Running tests…',
      'algo.runNotConfigured': 'Code-run server not configured. You can use AI review.',
      'algo.reviewTesting': 'AI reviewing code…',
      'algo.markKnown': 'Solved',
      'algo.markReview': 'Review',
      'algo.markUnknown': 'Can\'t solve',
      'algo.savedLabel': 'Saved ✓',
      'algo.savedLabels': { known: 'Solved', review: 'Review', unknown: 'Can\'t solve' },
      'algo.complexityLabel': 'Complexity:',
      'algo.followUpTitle': 'Follow-up questions',
      'algo.shortcutsTitle': 'Shortcuts:',
      'algo.shortcutHint': '<kbd>H</kbd> Hint  <kbd>S</kbd> Solution  <kbd>Ctrl+Enter</kbd> Run tests',
      'algo.advTitle': 'Advanced options',
      'algo.resultText': '<strong>{n}</strong> matching',
      'algo.clearFilters': 'Clear filters',
      'algo.randomShort': 'Random problem',
      'algo.listKeys': 'Shortcuts: <kbd>/</kbd> search · <kbd>R</kbd> random problem',
      'algo.solvedOf': '{n}/{total} solved',
      'algo.patOther': 'Other',
      'algo.patDesign': 'Design & Practical',
    },
  });

  const DIFF = {
    easy: { label: 'Easy', cls: 'ok' },
    medium: { label: 'Medium', cls: 'warn' },
    hard: { label: 'Hard', cls: 'bad' },
  };
  // Status filters: labels are read at render time so a language switch (App.route re-render) updates them.
  const FILTERS = [
    { id: 'all', key: 'algo.filterAll' },
    { id: 'unseen', key: 'algo.filterUnseen' },
    { id: 'known', key: 'algo.filterKnown' },
    { id: 'review', key: 'algo.filterReview' },
    { id: 'unknown', key: 'algo.filterUnknown' },
    { id: 'due', key: 'algo.filterDue' },
  ];
  const GOALS = [15, 25, 45];
  const DEFAULT_CODE = 'class Solution {\n    \n}';
  const runCache = {};

  // ------------------------------------------------------------------ canonical patterns
  // js/data/algo.js has ~60 free-text `pattern` strings (case/wording variants, combos like "Heap / Hash Map").
  // The list filter groups them into canonical patterns (NeetCode-style roadmap order); the problem itself keeps
  // showing its raw pattern text. `raw` = the strings used today (exact match, case-insensitive); anything new
  // falls back to PATTERN_KEYWORDS.
  const PATTERNS = [
    { id: 'arrays', label: 'Arrays & Hashing', raw: ['Hash Map', 'Hash Set', 'Hash Map / String', 'Prefix Sum',
      'Prefix Sum / Hash Map', 'Array / Prefix Product', 'Array Scan', 'String / Simulation', 'Sorting'] },
    { id: 'two-pointers', label: 'Two Pointers', raw: ['Two Pointers'] },
    { id: 'sliding-window', label: 'Sliding Window', raw: ['Sliding Window', 'Sliding Window / Deque'] },
    { id: 'stack', label: 'Stack', raw: ['Stack', 'Stacks', 'Stack / Dynamic Programming'] },
    { id: 'binary-search', label: 'Binary Search', raw: ['Binary Search', 'Binary Search on Answer'] },
    { id: 'linked-list', label: 'Linked List', raw: ['Linked List'] },
    { id: 'tree', label: 'Tree & Trie', raw: ['Tree', 'Tree / Inorder + Stack', 'Tree / Recursion', 'Tries'] },
    { id: 'heap', label: 'Heap / Top K', raw: ['Heap', 'Heaps', 'Top K Elements', 'Heap / Hash Map', 'Heap / Quickselect',
      'Heap / Intervals', 'Heap / Sweep Line'] },
    { id: 'intervals', label: 'Intervals', raw: ['Intervals', 'Merge Intervals'] },
    { id: 'greedy', label: 'Greedy', raw: ['Greedy', 'Simulation / Greedy'] },
    { id: 'backtracking', label: 'Backtracking', raw: ['Backtracking'] },
    { id: 'graph', label: 'Graph', raw: ['Graph', 'Graphs (DFS/BFS)', 'Graph (DFS/BFS)', 'Graph / BFS', 'Graph / DFS',
      'BFS / Graph', 'BFS / DFS', 'Graph / Multi-source BFS', 'Graph / Minimum Spanning Tree', 'Graph / Topological Sort',
      'Topological Sort', 'Topological Sort (Leaf Peeling)', 'Union Find'] },
    { id: 'dp', label: 'Dynamic Programming', raw: ['Dynamic Programming', '0/1 Knapsack (DP)', 'Fibonacci Numbers (DP)',
      'Dynamic Programming / Binary Search', 'Dynamic Programming / Prefix'] },
    { id: 'math', label: 'Math & Bit', raw: ['Math + Geometry', 'Bit Manipulation'] },
    { id: 'design', labelKey: 'algo.patDesign', raw: ['Practical', 'Load Balancing', 'Rate Limiting', 'Order Book',
      'Design / Hash Map', 'Hash Map / Design'] },
    { id: 'other', labelKey: 'algo.patOther', raw: [] },
  ];
  // Fallback for pattern strings not listed above. Checked in this order on each " / " part of the raw text and the
  // first part that matches wins ("Heap / Intervals" is a heap problem); specific rules come before broad ones
  // ("Topological Sort" before "sort", "Minimum Spanning Tree" before "tree").
  const PATTERN_KEYWORDS = [
    ['design', /design|practical|rate.?limit|load.?balanc|order.?book|\blru\b|\blfu\b|cache|consistent.?hash|concurren|thread/],
    ['dp', /dynamic|\bdp\b|knapsack|fibonacci|memoi|kadane|subsequence/],
    ['graph', /graph|topolog|union.?find|disjoint|dijkstra|bellman|spanning|\bmst\b|\bbfs\b|\bdfs\b|flood|island|shortest.?path/],
    ['tree', /tree|trie|\bbst\b|inorder|preorder|postorder|fenwick/],
    ['heap', /heap|priority|top.?k|\bkth\b|quickselect|k.?way/],
    ['intervals', /interval|sweep|meeting/],
    ['sliding-window', /window|deque|monotonic.?queue/],
    ['two-pointers', /pointer|fast.?(and|&)?.?slow/],
    ['binary-search', /binary.?search|bisect|search.?on.?answer/],
    ['linked-list', /linked/],
    ['stack', /stack|parenthes|bracket/],
    ['backtracking', /backtrack|permutation|subset|combination|queens/],
    ['greedy', /greedy/],
    ['math', /math|geometry|matrix|prime|sieve|\bbits?\b|xor/],
    ['arrays', /hash|map|set|prefix|array|string|sort|count|frequen|anagram|scan|simulat/],
  ];
  const RAW_TO_PATTERN = {};
  PATTERNS.forEach(p => p.raw.forEach(r => { RAW_TO_PATTERN[r.toLowerCase()] = p.id; }));
  const patternCache = {};

  /** Canonical pattern id ('arrays', 'graph', …, 'other') for a raw `pattern` string of js/data/algo.js. */
  function canonicalPattern(raw) {
    const s = String(raw || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!s) return 'other';
    if (patternCache[s]) return patternCache[s];
    let id = RAW_TO_PATTERN[s];
    if (!id) {
      const parts = s.split('/');
      for (let i = 0; i < parts.length && !id; i++) {
        const rule = PATTERN_KEYWORDS.find(r => r[1].test(parts[i]));
        if (rule) id = rule[0];
      }
    }
    return (patternCache[s] = id || 'other');
  }
  function patternLabel(id) {
    const p = PATTERNS.find(x => x.id === id);
    return p ? (p.labelKey ? App.t(p.labelKey) : p.label) : id;
  }

  // Bộ lọc giữ nguyên giữa các lần render (mở bài chi tiết rồi quay lại danh sách).
  // pattern = canonical id (PATTERNS) or 'all'; advOpen = the "Tuỳ chọn nâng cao" <details> (null = by viewport).
  const state = { q: '', diff: 'all', pattern: 'all', status: 'all', advOpen: null };
  let listClickHandler = null;

  function draftKey(id) { return 'sjp.algo.' + id; }
  function loadDraft(id) { try { return localStorage.getItem(draftKey(id)) || ''; } catch (e) { return ''; } }
  function saveDraft(id, code) { try { localStorage.setItem(draftKey(id), code); } catch (e) { /* private mode */ } }

  /** One filter test; `skip` leaves one dimension out (facet counts on the chips of that dimension). */
  function matches(a, skip) {
    if (skip !== 'diff' && state.diff !== 'all' && a.difficulty !== state.diff) return false;
    if (skip !== 'pattern' && state.pattern !== 'all' && canonicalPattern(a.pattern) !== state.pattern) return false;
    if (skip !== 'status' && state.status !== 'all') {
      const s = App.store.getStatus(a.id);
      if (state.status === 'unseen' && s) return false;
      if (state.status === 'known' && s !== 'known') return false;
      if (state.status === 'review' && s !== 'review') return false;
      if (state.status === 'unknown' && s !== 'unknown') return false;
      if (state.status === 'due' && !App.store.isDue(a.id)) return false;
    }
    const term = state.q.trim().toLowerCase();
    if (term) {
      const hay = (a.title + ' ' + a.pattern + ' ' + patternLabel(canonicalPattern(a.pattern)) + ' ' + a.id + ' ' +
        (a.tags || []).join(' ')).toLowerCase();
      if (hay.indexOf(term) < 0) return false;
    }
    return true;
  }

  function filtered() { return App.algos().filter(a => matches(a)); }

  function filtersActive() { return !!(state.q.trim() || state.diff !== 'all' || state.pattern !== 'all' || state.status !== 'all'); }

  function diffBadge(a) {
    const d = DIFF[a.difficulty] || { label: a.difficulty || '', cls: '' };
    return '<span class="badge ' + d.cls + '">' + App.esc(d.label) + '</span>';
  }

  function statusBadge(a) {
    const s = App.store.getStatus(a.id);
    if (s && App.STATUS[s]) return '<span class="badge ' + App.STATUS[s].cls + '">' + App.STATUS[s].label + '</span>';
    return '<span class="badge">' + (App.t('algo.filterUnseen') || 'Not done') + '</span>';
  }

  function dueBadge(a) {
    return App.store.isDue(a.id) ? '<span class="badge accent">' + App.t('algo.filterDue') + '</span>' : '';
  }

  /** A labelled chip row; items {id, label, n}: n = facet count (0 → dimmed, still clickable). */
  function chipRow(label, items, current, attr, cls) {
    const lid = 'algoL-' + attr;
    const chips = items.map(it =>
      '<button type="button" class="chip' + (it.id === current ? ' active' : '') + (it.n === 0 && it.id !== current ? ' is-empty' : '') +
      '" data-' + attr + '="' + App.esc(it.id) + '" aria-pressed="' + (it.id === current) + '">' +
      App.esc(it.label) + (it.n != null ? ' <span class="badge">' + it.n + '</span>' : '') + '</button>').join('');
    return '<div class="algo-chiprow' + (cls ? ' ' + cls : '') + '"><span class="algo-chiplabel" id="' + lid + '">' + App.esc(label) + '</span>' +
      '<div class="chips" role="group" aria-labelledby="' + lid + '" data-xscroll="' + attr + '">' + chips + '</div></div>';
  }

  function randomProblem() {
    const list = filtered();
    const pool = list.filter(a => App.store.getStatus(a.id) !== 'known');
    const src = pool.length ? pool : list;
    if (!src.length) return;
    const pick = src[Math.floor(Math.random() * src.length)];
    App.navigate('#/algo/' + pick.id);
  }

  /** Re-render the list keeping keyboard focus and the horizontal scroll of chip rows (innerHTML replaces nodes). */
  function rerender(root) {
    const a = document.activeElement;
    let sel = null;
    if (a && root.contains(a) && a.tagName !== 'INPUT') {
      let kb = true;
      try { kb = a.matches(':focus-visible'); } catch (e) { /* old browser: always restore */ }
      if (kb) {
        if (a.id) sel = '#' + a.id;
        else for (const at of a.attributes) {
          if (/^data-(diff|pattern|status)$/.test(at.name)) { sel = '[' + at.name + '="' + String(at.value).replace(/["\\]/g, '\\$&') + '"]'; break; }
        }
      }
    }
    const xs = {};
    root.querySelectorAll('[data-xscroll]').forEach(el => { xs[el.dataset.xscroll] = el.scrollLeft; });
    renderList(root);
    root.querySelectorAll('[data-xscroll]').forEach(el => { if (xs[el.dataset.xscroll]) el.scrollLeft = xs[el.dataset.xscroll]; });
    if (sel) { const el = root.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  }

  // Delegation để không gắn listener mỗi lần render lại danh sách.
  function handleListClick(e) {
    const root = e.currentTarget;
    const chip = e.target.closest('.chip');
    if (chip && root.contains(chip)) {
      if (chip.dataset.diff) state.diff = chip.dataset.diff;
      else if (chip.dataset.pattern) state.pattern = chip.dataset.pattern;
      else if (chip.dataset.status) state.status = chip.dataset.status;
      else return;
      rerender(root);
      return;
    }
    if (e.target.closest('#algoRandom')) { randomProblem(); return; }
    if (e.target.closest('#algoClear')) {
      Object.assign(state, { q: '', diff: 'all', pattern: 'all', status: 'all' });
      renderList(root);
      const s = root.querySelector('#algoSearch');
      if (s) s.focus({ preventScroll: true });
    }
  }

  // ------------------------------------------------------------------ list
  function renderList(root) {
    const all = App.algos();
    const list = filtered();
    const solved = all.filter(a => App.store.getStatus(a.id) === 'known').length;
    const pct = all.length ? Math.round((solved / all.length) * 100) : 0;

    if (!all.length) {
      root.innerHTML = '<div class="empty"><h2>' + App.t('algo.emptyTitle') + '</h2>' +
        '<p>' + App.t('algo.emptyHint') + '</p></div>';
      return () => {};
    }

    // facet counts: each dimension counts the problems that pass every OTHER active filter
    const count = (skip, test) => all.filter(a => matches(a, skip) && test(a)).length;
    const diffItems = [{ id: 'all', label: App.t('algo.filterAll'), n: count('diff', () => true) }].concat(
      ['easy', 'medium', 'hard'].map(d => ({ id: d, label: (DIFF[d] || {}).label || d, n: count('diff', a => a.difficulty === d) })));
    const patCounts = {};
    all.forEach(a => { if (matches(a, 'pattern')) { const id = canonicalPattern(a.pattern); patCounts[id] = (patCounts[id] || 0) + 1; } });
    const patTotal = Object.keys(patCounts).reduce((s, k) => s + patCounts[k], 0);
    const usedPatterns = {};
    all.forEach(a => { usedPatterns[canonicalPattern(a.pattern)] = true; });
    const patItems = [{ id: 'all', label: App.t('algo.filterAll'), n: patTotal }].concat(
      PATTERNS.filter(p => usedPatterns[p.id]).map(p => ({ id: p.id, label: patternLabel(p.id), n: patCounts[p.id] || 0 })));
    const statusItems = FILTERS.map(f => ({ id: f.id, label: App.t(f.key) }));
    if (state.advOpen === null) state.advOpen = !(window.matchMedia && window.matchMedia('(max-width: 640px)').matches);
    const diffLabel = state.diff === 'all' ? App.t('algo.filterAllDiff') : ((DIFF[state.diff] || {}).label || state.diff);
    const statusLabel = state.status === 'all' ? App.t('algo.filterAllStatus') : App.t((FILTERS.find(f => f.id === state.status) || FILTERS[0]).key);
    const advSum = diffLabel + ' · ' + statusLabel;
    const resultBits = [state.pattern !== 'all' ? patternLabel(state.pattern) : '', state.diff !== 'all' ? diffLabel : '',
      state.status !== 'all' ? statusLabel : ''].filter(Boolean);

    const rows = list.map(a => {
      const s = App.store.getStatus(a.id);
      const dotCls = s === 'known' ? 'ok' : s === 'review' ? 'warn' : s === 'unknown' ? 'bad' : '';
      return '<a class="algo-row" href="#/algo/' + App.esc(a.id) + '" tabindex="0">' +
        '<span class="dot ' + dotCls + '" aria-hidden="true"></span>' +
        '<span class="algo-row-main"><b>' + App.esc(a.title) + '</b>' +
        '<span class="algo-row-sub">' + App.esc(a.pattern) + ' · ' + App.esc(a.id) + '</span></span>' +
        '<span class="algo-row-tags">' + diffBadge(a) + statusBadge(a) + dueBadge(a) + '</span>' +
        '</a>';
    }).join('');

    root.innerHTML =
      '<div class="page-head algo-list-head">' +
        '<div><h1>' + App.t('algo.title') + '</h1>' +
        '<p>' + App.t('algo.solvedOf', {n: solved, total: all.length}) + '</p></div>' +
      '</div>' +
      '<div class="progress algo-progress" role="progressbar" aria-label="' + App.t('algo.progressAria') + '" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
        '<i class="accent" style="width:' + pct + '%"></i></div>' +
      '<div class="card algo-filters">' +
        '<div class="algo-search-wrap"><input class="input algo-search" id="algoSearch" type="search" placeholder="' + App.t('algo.searchPlaceholder') + '" value="' + App.esc(state.q) + '" aria-label="' + App.t('algo.searchAria') + '" aria-keyshortcuts="/">' +
          '<kbd class="algo-search-kbd" aria-hidden="true">/</kbd></div>' +
        chipRow(App.t('algo.patternLabel'), patItems, state.pattern, 'pattern', 'algo-patterns') +
        '<details class="algo-adv"' + (state.advOpen ? ' open' : '') + '>' +
          '<summary><span class="algo-adv-title">' + App.t('algo.advTitle') + '</span><span class="algo-adv-sum">' + App.esc(advSum) + '</span></summary>' +
          '<div class="algo-adv-body">' +
            chipRow(App.t('algo.searchLabel'), diffItems, state.diff, 'diff') +
            chipRow(App.t('algo.statusLabel'), statusItems, state.status, 'status') +
          '</div>' +
        '</details>' +
      '</div>' +
      '<div class="algo-resultbar">' +
        '<p class="algo-result" role="status">' + App.t('algo.resultText', {n: list.length}) +
          (resultBits.length ? ' <span class="muted">· ' + App.esc(resultBits.join(' · ')) + '</span>' : '') + '</p>' +
        (filtersActive() ? '<button type="button" class="btn sm" id="algoClear">' + App.t('algo.clearFilters') + '</button>' : '') +
        '<button type="button" class="btn primary sm" id="algoRandom" aria-keyshortcuts="R"' + (list.length ? '' : ' disabled') + '>🎲 ' + App.t('algo.randomShort') +
          ' <kbd aria-hidden="true">R</kbd></button>' +
      '</div>' +
      (list.length
        ? '<div class="card algo-list" role="list">' + rows + '</div>'
        : '<div class="empty"><h2>' + App.t('algo.emptyFilterTitle') + '</h2><p>' + App.t('algo.emptyFilterHint') + '</p></div>') +
      '<p class="small muted algo-list-keys">' + App.t('algo.listKeys') + '</p>';

    // ---- events
    const search = root.querySelector('#algoSearch');
    search.addEventListener('input', e => {
      state.q = e.target.value;
      const pos = e.target.selectionStart;
      rerender(root);
      const again = root.querySelector('#algoSearch');
      again.focus();
      try { again.setSelectionRange(pos, pos); } catch (err) { /* ignore */ }
    });
    const adv = root.querySelector('.algo-adv');
    adv.addEventListener('toggle', () => { state.advOpen = adv.open; });
    // first paint: bring the active pattern chip into view in the one-line (scrolling) row on phones
    const row = root.querySelector('.algo-patterns .chips');
    const act = row && row.querySelector('.chip.active');
    if (row && act && row.scrollWidth > row.clientWidth) {
      const r = row.getBoundingClientRect(), c = act.getBoundingClientRect();
      if (c.right > r.right) row.scrollLeft += c.left - r.left - 24;
    }

    // Delegation: chỉ một listener cho cả view, tránh nhân bản khi render lại.
    if (listClickHandler) root.removeEventListener('click', listClickHandler);
    listClickHandler = handleListClick;
    root.addEventListener('click', listClickHandler);

    return () => {
      if (listClickHandler) { root.removeEventListener('click', listClickHandler); listClickHandler = null; }
    };
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  // ------------------------------------------------------------------ detail
  function fmtClock(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60), s = total % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderDetail(root, id) {
    const algo = App.algos().find(a => a.id === id);
    if (!algo) {
      root.innerHTML = '<div class="empty"><h2>' + App.t('algo.notFoundTitle') + '</h2>' +
        '<p>' + App.t('algo.notFoundHint', {id: App.esc(id)}) + '</p>' +
        '<p><a class="btn" href="#/algo">' + App.t('algo.notFoundBack') + '</a></p></div>';
      return () => {};
    }

    const list = filtered();
    const idx = list.findIndex(a => a.id === algo.id);
    const nav = idx >= 0 ? list : App.algos();
    const navIdx = idx >= 0 ? idx : nav.findIndex(a => a.id === algo.id);
    const prev = navIdx > 0 ? nav[navIdx - 1] : null;
    const next = navIdx >= 0 && navIdx < nav.length - 1 ? nav[navIdx + 1] : null;

    const hints = algo.hints || [];
    const draft = loadDraft(algo.id);
    const baseCode = algo.starter || DEFAULT_CODE;
    const code = draft || baseCode;
    const canRun = App.code.hasTests(algo);
    const cache = runCache[algo.id] || (runCache[algo.id] = { code: '', run: null, parsed: null, runHtml: '', reviewHtml: '' });
    if (cache.code !== code) Object.assign(cache, { code: '', run: null, parsed: null, runHtml: '', reviewHtml: '' });
    let lastRun = cache.run, lastParsed = cache.parsed;
    let hintsUsed = 0;
    let solutionShown = false;
    const timer = { elapsed: 0, running: false, goal: GOALS[1], tick: null };

    root.innerHTML =
      '<div class="page-head algo-head">' +
        '<div>' +
          '<div class="row algo-title-row"><a class="link-btn" href="#/algo">' + App.t('algo.listBack') + '</a>' +
            '<h1 class="algo-title">' + App.esc(algo.title) + '</h1></div>' +
          '<div class="row algo-meta">' + diffBadge(algo) +
            '<span class="badge accent">' + App.esc(algo.pattern) + '</span>' +
            '<span class="badge">' + App.esc(algo.id) + '</span>' +
            (algo.tags || []).map(t => '<span class="badge">' + App.esc(t) + '</span>').join('') +
            statusBadge(algo) + dueBadge(algo) +
          '</div>' +
        '</div>' +
        '<div class="row algo-nav">' +
          (prev ? '<a class="btn sm" href="#/algo/' + App.esc(prev.id) + '">← ' + App.esc(prev.title) + '</a>' : '') +
          (next ? '<a class="btn sm" href="#/algo/' + App.esc(next.id) + '">' + App.esc(next.title) + ' →</a>' : '') +
        '</div>' +
      '</div>' +
      '<div class="algo-layout">' +
        '<section class="card algo-prompt">' +
          '<div class="md">' + App.md(algo.prompt) + '</div>' +
          '<div class="algo-hints">' +
            '<h3>' + App.t('algo.hintTitle') + ' <span class="algo-hint-count" id="algoHintCount" aria-live="polite">0/' + hints.length + '</span></h3>' +
            '<div id="algoHints" aria-live="polite"></div>' +
            '<button type="button" class="btn" id="algoHintBtn"' + (hints.length ? '' : ' disabled') + ' aria-label="' + App.t('algo.hintBtn') + '">' +
              (hints.length ? App.t('algo.hintNext', {n: 1, total: hints.length}) : App.t('algo.hintDone')) + '</button>' +
            '<p class="small muted">' + App.t('algo.hintShortcut') + '</p>' +
          '</div>' +
        '</section>' +
        '<section class="card algo-work">' +
          '<div class="row algo-work-head">' +
            '<span class="algo-timer" id="algoTimer" role="timer" aria-live="off" aria-label="Thời gian đã giải">00:00</span>' +
            '<span class="small muted" id="algoTimerGoal">' + App.t('algo.timerGoal', {n: timer.goal}) + '</span>' +
            '<span class="spacer"></span>' +
            '<button type="button" class="btn sm" id="algoTimerToggle" aria-label="' + App.t('algo.timerStart') + '">' + App.t('algo.timerStart') + '</button>' +
            '<button type="button" class="btn sm" id="algoTimerReset" aria-label="' + App.t('algo.timerReset') + '">' + App.t('algo.timerReset') + '</button>' +
          '</div>' +
          '<div class="chips algo-goals" id="algoGoals" role="group" aria-label="Mục tiêu thời gian">' +
            GOALS.map(g => '<button type="button" class="chip' + (g === GOALS[1] ? ' active' : '') + '" data-goal="' + g + '" aria-pressed="' + (g === GOALS[1]) + '">' + g + ' ' + App.t('algo.minuteUnit') + '</button>').join('') +
          '</div>' +
          '<textarea id="algoCode" class="textarea algo-editor" spellcheck="false" autocapitalize="off" autocorrect="off" wrap="off"' +
            ' aria-label="' + App.t('algo.editorAria') + '" placeholder="' + App.t('algo.editorPlaceholder') + '">' + App.esc(code) + '</textarea>' +
          '<p class="small muted algo-tip">' + App.t('algo.editorTip') + ' ' + (canRun ? App.t('algo.editorRunTip') : App.t('algo.editorNoTest')) + '</p>' +
          (canRun ? '<button type="button" class="btn primary" id="algoRun" aria-label="' + App.t('algo.runBtn') + '">' + App.t('algo.runBtn') + '</button>' : '') +
          '<button type="button" class="btn" id="algoAiReview" aria-label="' + App.t('algo.reviewBtn') + '">' + App.t('algo.reviewBtn') + '</button>' +
          '<div class="row algo-actions" role="group" aria-label="Thao tác code">' +
            '<button type="button" class="btn sm" id="algoCopy" aria-label="' + App.t('algo.copyBtn') + '">' + App.t('algo.copyBtn') + '</button>' +
            '<button type="button" class="btn sm" id="algoResetCode" aria-label="' + App.t('algo.resetBtn') + '">' + App.t('algo.resetBtn') + '</button>' +
            '<button type="button" class="btn sm primary" id="algoSolution" aria-label="' + App.t('algo.solutionBtn') + '">' + App.t('algo.solutionBtn') + '</button>' +
            '<span class="spacer"></span>' +
            '<button type="button" class="btn sm ok" data-mark="known" aria-label="' + App.t('algo.markKnown') + '">' + App.t('algo.markKnown') + '</button>' +
            '<button type="button" class="btn sm warn" data-mark="review" aria-label="' + App.t('algo.markReview') + '">' + App.t('algo.markReview') + '</button>' +
            '<button type="button" class="btn sm bad" data-mark="unknown" aria-label="' + App.t('algo.markUnknown') + '">' + App.t('algo.markUnknown') + '</button>' +
          '</div>' +
          '<div id="algoRunPanel" class="algo-ai-panel" aria-live="polite" aria-label="Kết quả chạy test"></div><div id="algoReviewPanel" class="algo-ai-panel" aria-live="polite" aria-label="Kết quả AI review"></div>' +
          '<div id="algoSolutionBox"></div>' +
          '<div class="algo-shortcuts" aria-hidden="true">' +
            '<span class="algo-shortcuts-title">' + App.t('algo.shortcutsTitle') + '</span>' +
            '<span>' + App.t('algo.shortcutHint') + '</span>' +
          '</div>' +
        '</section>' +
      '</div>';

    const hintsBox = root.querySelector('#algoHints');
    const hintCount = root.querySelector('#algoHintCount');
    const hintBtn = root.querySelector('#algoHintBtn');
    const editor = root.querySelector('#algoCode');
    const timerEl = root.querySelector('#algoTimer');
    const timerGoalEl = root.querySelector('#algoTimerGoal');
    const timerToggle = root.querySelector('#algoTimerToggle');
    const solutionBox = root.querySelector('#algoSolutionBox');
    const runPanel = root.querySelector('#algoRunPanel'), reviewPanel = root.querySelector('#algoReviewPanel');
    const runBtn = root.querySelector('#algoRun'), reviewBtn = root.querySelector('#algoAiReview');
    runPanel.innerHTML = cache.runHtml; reviewPanel.innerHTML = cache.reviewHtml;

    async function runTests() {
      if (!canRun || runBtn.disabled) return;
      const submitted = editor.value;
      runBtn.disabled = true;
      runBtn.innerHTML = '<span class="ai-loading">' + App.t('algo.runTesting') + '</span>';
      try {
        const run = await App.ai.run(App.code.assemble(submitted, algo.tests));
        if (editor.value !== submitted) return;
        lastRun = cache.run = run; cache.code = submitted;
        if (run.configured === false) {
          lastRun = cache.run = null;
          offline(null, submitted);
          return;
        }
        lastParsed = cache.parsed = App.code.parse(run.stdout);
        runPanel.innerHTML = App.ui.runResult(run, lastParsed);
        cache.runHtml = runPanel.innerHTML;
      } catch (e) { if (editor.value === submitted) offline(e, submitted); }
      finally {
        runBtn.disabled = false;
        runBtn.textContent = App.t('algo.runBtn');
      }
    }

    // server run unavailable (file://, not signed in, quota, runner down…): download Main.java + paste output
    function offline(err, submitted) {
      const note = err ? null : { message: App.t('algo.runNotConfigured') };
      App.code.offline(runPanel, {
        userCode: () => editor.value, tests: algo.tests, error: err || note,
        onResult(run, parsed) { lastRun = cache.run = run; lastParsed = cache.parsed = parsed; cache.code = submitted; },
      });
    }

    async function reviewCode() {
      if (reviewBtn.disabled) return;
      const submitted = editor.value;
      reviewBtn.disabled = true;
      reviewBtn.innerHTML = '<span class="ai-loading">' + App.t('algo.reviewTesting') + '</span>';
      try {
        const run = lastRun ? { passed: lastParsed ? lastParsed.passed : 0, total: lastParsed ? lastParsed.total : 0, output: (lastRun.stdout || '').slice(0, 2000) } : undefined;
        const result = await App.ai.review({ title: algo.title, prompt: algo.prompt, reference: algo.solution, code: submitted, complexity: algo.complexity, run });
        if (editor.value === submitted) { cache.code = submitted; cache.reviewHtml = App.ui.codeFeedback(result); reviewPanel.innerHTML = cache.reviewHtml; }
      } catch (e) { if (editor.value === submitted) reviewPanel.innerHTML = App.ui.error(e); }
      finally {
        reviewBtn.disabled = false;
        reviewBtn.textContent = App.t('algo.reviewBtn');
      }
    }
    if (runBtn) runBtn.addEventListener('click', runTests);
    reviewBtn.addEventListener('click', reviewCode);

    function showHint() {
      if (hintsUsed >= hints.length) return;
      const h = hints[hintsUsed];
      hintsUsed++;
      const item = document.createElement('div');
      item.className = 'algo-hint';
      item.innerHTML = '<b>' + App.t('algo.hintTitle') + ' ' + hintsUsed + '</b><div class="md">' + App.md(h) + '</div>';
      hintsBox.appendChild(item);
      hintCount.textContent = hintsUsed + '/' + hints.length;
      hintBtn.textContent = hintsUsed < hints.length ? App.t('algo.hintNext', {n: hintsUsed + 1, total: hints.length}) : App.t('algo.hintDone');
      if (hintsUsed >= hints.length) hintBtn.disabled = true;
      item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function updateTimer() {
      timerEl.textContent = fmtClock(timer.elapsed);
      const over = timer.elapsed > timer.goal * 60000;
      timerEl.classList.toggle('algo-over', over);
      timerGoalEl.textContent = over
        ? App.t('algo.timerOver', {n: timer.goal})
        : App.t('algo.timerGoal', {n: timer.goal});
    }

    function startTimer() {
      if (timer.running) return;
      timer.running = true;
      timerToggle.textContent = App.t('algo.timerPause');
      timerToggle.setAttribute('aria-label', App.t('algo.timerPause'));
      timer.tick = setInterval(() => { timer.elapsed += 1000; updateTimer(); }, 1000);
    }
    function pauseTimer() {
      timer.running = false;
      timerToggle.textContent = App.t('algo.timerResume');
      timerToggle.setAttribute('aria-label', App.t('algo.timerResume'));
      if (timer.tick) { clearInterval(timer.tick); timer.tick = null; }
    }

    function showSolution() {
      if (solutionShown) return;
      if (hintsUsed < hints.length && !confirm(App.t('algo.solutionConfirm', {n: hintsUsed, total: hints.length}))) return;
      solutionShown = true;
      const follow = (algo.follow || []).map(f => '<li>' + App.md(f) + '</li>').join('');
      solutionBox.innerHTML =
        '<div class="algo-solution">' +
          '<h3>' + App.t('algo.solutionTitle') + '</h3>' +
          '<div class="md">' + App.md(algo.solution) + '</div>' +
          '<p class="small"><b>' + App.t('algo.complexityLabel') + '</b> ' + App.esc(algo.complexity || '') + '</p>' +
          (follow ? '<h4>' + App.t('algo.followUpTitle') + '</h4><ul class="algo-follow">' + follow + '</ul>' : '') +
        '</div>';
      solutionBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // ---- editor: Tab = 4 space, Enter = giữ indent
    editor.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runTests(); return; }
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = editor.selectionStart, en = editor.selectionEnd;
        editor.value = editor.value.slice(0, s) + '    ' + editor.value.slice(en);
        editor.selectionStart = editor.selectionEnd = s + 4;
      } else if (e.key === 'Enter') {
        const s = editor.selectionStart;
        const lineStart = editor.value.lastIndexOf('\n', s - 1) + 1;
        const line = editor.value.slice(lineStart, s);
        const indent = (line.match(/^[ \t]*/) || [''])[0];
        e.preventDefault();
        const ins = '\n' + indent;
        editor.value = editor.value.slice(0, s) + ins + editor.value.slice(editor.selectionEnd);
        editor.selectionStart = editor.selectionEnd = s + ins.length;
      }
    });
    editor.addEventListener('input', () => { saveDraft(algo.id, editor.value); Object.assign(cache, { code: '', run: null, parsed: null, runHtml: '', reviewHtml: '' }); lastRun = lastParsed = null; runPanel.innerHTML = ''; reviewPanel.innerHTML = ''; });

    // ---- buttons
    hintBtn.addEventListener('click', showHint);
    timerToggle.addEventListener('click', () => { timer.running ? pauseTimer() : startTimer(); });
    root.querySelector('#algoTimerReset').addEventListener('click', () => {
      pauseTimer();
      timer.elapsed = 0;
      timerToggle.textContent = App.t('algo.timerStart');
      timerToggle.setAttribute('aria-label', App.t('algo.timerStart'));
      updateTimer();
    });
    root.querySelector('#algoGoals').addEventListener('click', e => {
      const chip = e.target.closest('[data-goal]');
      if (!chip) return;
      timer.goal = parseInt(chip.dataset.goal, 10) || GOALS[1];
      root.querySelectorAll('#algoGoals .chip').forEach(c => {
        c.classList.toggle('active', c === chip);
        c.setAttribute('aria-pressed', c === chip);
      });
      updateTimer();
    });
    root.querySelector('#algoSolution').addEventListener('click', showSolution);
    root.querySelector('#algoCopy').addEventListener('click', () => {
      const text = editor.value;
      const done = () => {
        const btn = root.querySelector('#algoCopy');
        const old = btn.textContent;
        btn.textContent = App.t('algo.copyDone');
        setTimeout(() => { btn.textContent = old; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
      } else fallbackCopy(text, done);
    });
    root.querySelector('#algoResetCode').addEventListener('click', () => {
      if (!editor.value.trim() || confirm(App.t('algo.resetConfirm'))) {
        editor.value = baseCode;
        saveDraft(algo.id, baseCode);
        Object.assign(cache, { code: '', run: null, parsed: null, runHtml: '', reviewHtml: '' });
        lastRun = lastParsed = null; runPanel.innerHTML = ''; reviewPanel.innerHTML = '';
        editor.focus();
      }
    });
    root.querySelector('.algo-actions').addEventListener('click', e => {
      const btn = e.target.closest('[data-mark]');
      if (!btn) return;
      const s = btn.dataset.mark;
      App.store.setStatus(algo.id, s);
      App.store.log('algo');
      const badge = root.querySelector('.algo-meta');
      const fresh = App.store.getStatus(algo.id);
      badge.innerHTML = diffBadge(algo) +
        '<span class="badge accent">' + App.esc(algo.pattern) + '</span>' +
        '<span class="badge">' + App.esc(algo.id) + '</span>' +
        (algo.tags || []).map(t => '<span class="badge">' + App.esc(t) + '</span>').join('') +
        '<span class="badge ' + (App.STATUS[fresh] ? App.STATUS[fresh].cls : '') + '">' +
        (App.STATUS[fresh] ? App.STATUS[fresh].label : App.t('algo.filterUnseen')) + '</span>' +
        (App.store.isDue(algo.id) ? '<span class="badge accent">' + App.t('algo.filterDue') + '</span>' : '');
      btn.textContent = App.t('algo.savedLabel');
      setTimeout(() => {
        const labels = { known: App.t('algo.markKnown'), review: App.t('algo.markReview'), unknown: App.t('algo.markUnknown') };
        btn.textContent = labels[s] || btn.textContent;
      }, 1200);
    });

    // ---- phím tắt: H = hint, S = solution (bỏ qua khi đang gõ trong editor)
    const offKey = App.onKey(e => {
      const k = e.key.toLowerCase();
      if (k === 'h') { showHint(); }
      else if (k === 's') { showSolution(); }
    });

    updateTimer();

    return () => {
      offKey();
      if (timer.tick) clearInterval(timer.tick);
    };
  }

  // ------------------------------------------------------------------ register
  App.registerView('algo', {
    get title() { return App.t('algo.title'); },
    render(root, params) {
      if (params && params.length) return renderDetail(root, params[0]);
      const off = renderList(root);
      // list shortcuts: "/" focuses the search (same key as #/bank), "R" opens a random problem of the current filter
      const offKey = App.onKey(e => {
        if (document.querySelector('dialog[open]')) return;
        if (e.key === '/') {
          const s = root.querySelector('#algoSearch');
          if (s) { e.preventDefault(); s.focus(); s.select(); }
        } else if (e.key === 'r' || e.key === 'R') {
          if (root.querySelector('#algoRandom:not([disabled])')) { e.preventDefault(); randomProblem(); }
        }
      });
      return () => { if (off) off(); offKey(); };
    },
  });
})();