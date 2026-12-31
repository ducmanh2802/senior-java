/* View "bugs" — bug hunt: realistic production bugs (window.BUGS, js/data/bugs.js).
 * Learner reads the incident + artifacts, edits the buggy code, runs the tests that reproduce the bug,
 * asks AI to review the fix, writes a root-cause analysis graded by AI, then compares with the reference.
 * Owner: integrator (Claude). Contract: AGENTS.md sections 7, 9, 17. */
(function () {
  'use strict';
  const esc = App.esc;

  App.i18n.add({
    vi: {
      'bugs.title': 'Sửa bug thật',
      'bugs.theoryTitle': '📘 Ôn lý thuyết', 'bugs.theoryHint': 'Bài học dạy khái niệm đằng sau bug này.',
      'bugs.subtitle': 'Code mô phỏng dự án thật đang có bug nghiêm trọng trên production. Đọc sự cố và log, tái hiện bằng test, sửa code, giải thích nguyên nhân gốc như khi phỏng vấn.',
      'bugs.how': 'Cách làm: đọc bối cảnh và artifact → bấm Chạy test để thấy bug (test đỏ) → sửa code trong editor → chạy lại đến khi xanh hết → viết phân tích nguyên nhân gốc để AI chấm → xem đáp án và cách làm trên production.',
      'bugs.all': 'Tất cả', 'bugs.solved': 'Đã sửa', 'bugs.unsolved': 'Chưa sửa',
      'bugs.count': '{n}/{total} bài', 'bugs.minutes': '{n} phút',
      'bugs.emptyFilter': 'Không có bài nào khớp bộ lọc.',
      'bugs.howSummary': 'Cách làm',
      'bugs.clearFilters': 'Xoá bộ lọc',
      'bugs.notFound': 'Không tìm thấy bài này.', 'bugs.back': '← Danh sách bug',
      'bugs.incident': 'Bối cảnh và sự cố', 'bugs.artifacts': 'Log, dump và số liệu',
      'bugs.code': 'Code dự án (sửa trực tiếp)', 'bugs.editorAria': 'Editor code Java',
      'bugs.run': '▶ Chạy test', 'bugs.review': '🤖 AI review cách sửa', 'bugs.hint': '💡 Gợi ý',
      'bugs.reset': '↺ Code gốc', 'bugs.resetConfirm': 'Khôi phục code lỗi ban đầu? Phần bạn đã sửa sẽ mất.',
      'bugs.answer': '📖 Đáp án', 'bugs.answerConfirm': 'Bạn chưa sửa xong. Xem đáp án luôn?',
      'bugs.running': 'Đang biên dịch và chạy test…', 'bugs.aiReviewing': 'AI đang review…',
      'bugs.notConfigured': 'Máy chủ chạy code chưa được cấu hình. Bạn vẫn có thể dùng "AI review cách sửa".',
      'bugs.pass': '🎉 Đã sửa xong: mọi test đều xanh. Giờ hãy viết phân tích nguyên nhân gốc bên dưới.',
      'bugs.shortcut': 'Ctrl+Enter để chạy',
      'bugs.rcaTitle': 'Phân tích nguyên nhân gốc (RCA)',
      'bugs.rcaHint': 'Viết như đang trả lời interviewer: triệu chứng → dẫn chứng trong log → nguyên nhân gốc → cách sửa → cách phòng ngừa trên production.',
      'bugs.rcaGrade': '🤖 AI chấm RCA', 'bugs.rcaShort': 'Viết dài hơn một chút (ít nhất vài câu) rồi hãy chấm.',
      'bugs.rcaWait': 'AI đang chấm…',
      'bugs.rootCause': 'Nguyên nhân gốc', 'bugs.fix': 'Cách sửa và phòng ngừa', 'bugs.refCode': 'Code đã sửa (tham khảo)',
      'bugs.solvedBadge': '✅ Đã sửa',
      'bugs.stars': 'Sao', 'bugs.time': 'Thời gian', 'bugs.target': 'Mục tiêu {n} phút',
      'bugs.pause': 'Tạm dừng', 'bugs.resume': 'Tiếp tục', 'bugs.start': 'Bắt đầu',
      'bugs.replay': 'Chơi lại màn', 'bugs.replayConfirm': 'Nạp lại code gốc và reset đồng hồ, gợi ý? Phần bạn đã sửa sẽ mất.',
      'bugs.xp': '+{n} ★ · +{m} XP',
    },
    en: {
      'bugs.title': 'Fix real bugs',
      'bugs.theoryTitle': '📘 Review the theory', 'bugs.theoryHint': 'Lessons that teach the concepts behind this bug.',
      'bugs.subtitle': 'Code from realistic projects with serious production bugs. Read the incident and logs, reproduce with tests, fix the code, explain the root cause like in an interview.',
      'bugs.how': 'How: read the context and artifacts → Run tests to see the bug (red) → fix the code → run until all green → write a root-cause analysis for AI grading → compare with the reference and production advice.',
      'bugs.all': 'All', 'bugs.solved': 'Fixed', 'bugs.unsolved': 'Not fixed',
      'bugs.count': '{n}/{total} bugs', 'bugs.minutes': '{n} min',
      'bugs.emptyFilter': 'No bug matches the filter.',
      'bugs.howSummary': 'How to solve',
      'bugs.clearFilters': 'Clear filters',
      'bugs.notFound': 'Bug not found.', 'bugs.back': '← All bugs',
      'bugs.incident': 'Context and incident', 'bugs.artifacts': 'Logs, dumps and numbers',
      'bugs.code': 'Project code (edit directly)', 'bugs.editorAria': 'Java code editor',
      'bugs.run': '▶ Run tests', 'bugs.review': '🤖 AI review my fix', 'bugs.hint': '💡 Hint',
      'bugs.reset': '↺ Original code', 'bugs.resetConfirm': 'Restore the original buggy code? Your changes will be lost.',
      'bugs.answer': '📖 Answer', 'bugs.answerConfirm': 'You have not fixed it yet. Show the answer anyway?',
      'bugs.running': 'Compiling and running tests…', 'bugs.aiReviewing': 'AI is reviewing…',
      'bugs.notConfigured': 'The code runner is not configured. You can still use "AI review my fix".',
      'bugs.pass': '🎉 Fixed: every test is green. Now write the root-cause analysis below.',
      'bugs.shortcut': 'Ctrl+Enter to run',
      'bugs.rcaTitle': 'Root-cause analysis (RCA)',
      'bugs.rcaHint': 'Write it like an interview answer: symptom → evidence in the logs → root cause → fix → prevention in production.',
      'bugs.rcaGrade': '🤖 Grade my RCA', 'bugs.rcaShort': 'Write a bit more (a few sentences) before grading.',
      'bugs.rcaWait': 'AI is grading…',
      'bugs.rootCause': 'Root cause', 'bugs.fix': 'Fix and prevention', 'bugs.refCode': 'Fixed code (reference)',
      'bugs.solvedBadge': '✅ Fixed',
      'bugs.stars': 'Stars', 'bugs.time': 'Time', 'bugs.target': 'Target {n} minutes',
      'bugs.pause': 'Pause', 'bugs.resume': 'Resume', 'bugs.start': 'Start',
      'bugs.replay': 'Retry attempt', 'bugs.replayConfirm': 'Restore the original code and reset the clock and hints? Your changes will be lost.',
      'bugs.xp': '+{n} ★ · +{m} XP',
    },
  });

  const t = (k, p) => App.t(k, p);
  const all = () => (window.BUGS || []);
  // Nội dung dài (rootCause, fix): dùng App.ui.answer để có thẻ gập được theo từng mục ###,
  // nút "📖 Học từng bước" và 🔊 đọc to. answer.js tự giữ nguyên .md khi không có mục ###.
  // Fallback khi core chưa nạp answer.js: render markdown như cũ.
  const longAnswer = (text, lang) => {
    const html = App.md(text);
    return App.ui && App.ui.answer ? App.ui.answer(html, { lang: lang || 'vi' }) : '<div class="md">' + html + '</div>';
  };
  const solved = b => App.store.getStatus(b.id) === 'known';
  const starText = st => {
    if (!st) return '☆☆☆';
    let s = '';
    for (let k = 1; k <= 3; k++) s += k <= st.s ? '★' : '☆';
    return st.self ? s + ' *' : s;
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };
  const draftKey = id => 'sjp.bugs.draft.' + id;
  const rcaKey = id => 'sjp.bugs.rca.' + id;
  const sevCls = s => s === 'P1' ? 'bad' : s === 'P2' ? 'warn' : '';
  // Thanh tab chung của gia đình "Debug & sửa bug" (T3328/T3330, .view-tabs trong base.css): link route thuần.
  const DEBUG_TABS = [['labs', 'nav.sub.labs'], ['bugs', 'nav.sub.bugs']];
  function viewTabsHtml(ariaKey, tabs, cur) {
    return '<nav class="view-tabs" aria-label="' + esc(t(ariaKey)) + '">' + tabs.map(([r, key]) =>
      '<a href="#/' + r + '"' + (r === cur ? ' class="active" aria-current="page"' : '') + '>' + esc(t(key)) + '</a>').join('') + '</nav>';
  }
  let filter = 'all';
  let bugsPage = 0;

  function listView(root) {
    const bugs = all();
    const shown = bugs.filter(b => filter === 'all' || (filter === 'solved' ? solved(b) : !solved(b)));
    const done = bugs.filter(solved).length;
    const PAGE = 20;
    const pageShown = shown.slice(0, (bugsPage + 1) * PAGE);
    const more = shown.length - pageShown.length;
    root.innerHTML = viewTabsHtml('nav.debug', DEBUG_TABS, 'bugs') + `
      <div class="page-head"><h1>🐞 ${esc(t('bugs.title'))}</h1><p class="muted">${esc(t('bugs.subtitle'))}</p></div>
      <div class="card bg-how">
        <div class="progress" aria-label="${esc(t('bugs.count', { n: done, total: bugs.length }))}"><i class="ok" style="width:${bugs.length ? Math.round(done * 100 / bugs.length) : 0}%"></i></div>
        <p class="muted small">${esc(t('bugs.solved'))}: ${done}/${bugs.length}</p>
        <details class="bg-how-details" ${done === 0 ? 'open' : ''}><summary>${esc(t('bugs.howSummary'))}</summary><p>${esc(t('bugs.how'))}</p></details>
      </div>
      <div class="chips bg-filter" role="group">
        ${['all', 'unsolved', 'solved'].map(f => `<button type="button" class="chip ${filter === f ? 'active' : ''}" data-filter="${f}">${esc(t('bugs.' + f))}</button>`).join('')}
        <span class="muted small">${esc(t('bugs.count', { n: shown.length, total: bugs.length }))}</span>
      </div>
      ${pageShown.length
        ? `<div class="bg-grid">${pageShown.map(card).join('')}</div>` + (more > 0 ? `<div class="bugs-more"><button type="button" class="btn" data-more>Xem thêm (còn ${more})</button></div>` : '')
        : `<div class="empty"><p>${esc(t('bugs.emptyFilter'))}</p><p><button type="button" class="btn sm" data-clear>${esc(t('bugs.clearFilters'))}</button></p></div>`}`;
  }

  function card(b) {
    const st = App.game ? App.game.stars(b.id) : null;
    return `<a class="card bg-card" href="#/bugs/${esc(b.id)}">
      <div class="bg-card-top"><span class="badge ${sevCls(b.severity)}">${esc(b.severity)}</span>
        <span class="badge">${esc((App.LEVELS && App.LEVELS[b.level]) || b.level)}</span>
        <span class="muted small">⏱ ${esc(t('bugs.minutes', { n: b.minutes }))}</span>
        ${st ? `<span class="muted small">${esc(starText(st))}</span>` : ''}
        ${solved(b) ? `<span class="badge ok">${esc(t('bugs.solvedBadge'))}</span>` : ''}</div>
      <h3>${esc(b.title)}</h3>
      <p class="muted small">${esc(b.domain)}</p>
      <div class="bg-tags">${(b.tags || []).slice(0, 4).map(x => `<span class="bg-tag">${esc(x)}</span>`).join('')}</div>
    </a>`;
  }

  function detailView(root, b) {
    const code = store.get(draftKey(b.id)) ?? b.starter;
    const targetMin = Math.max(8, Math.round(b.minutes * 0.6));
    const st = App.game ? App.game.stars(b.id) : null;
    root.innerHTML = viewTabsHtml('nav.debug', DEBUG_TABS, 'bugs') + `
      <p><a href="#/bugs">${esc(t('bugs.back'))}</a></p>
      <div class="page-head"><h1>🐞 ${esc(b.title)}</h1>
        <p class="bg-meta"><span class="badge ${sevCls(b.severity)}">${esc(b.severity)}</span>
          <span class="badge">${esc((App.LEVELS && App.LEVELS[b.level]) || b.level)}</span>
          <span class="muted small">${esc(b.domain)} · ⏱ ${esc(t('bugs.minutes', { n: b.minutes }))}</span>
          <span class="bg-solved">${solved(b) ? `<span class="badge ok">${esc(t('bugs.solvedBadge'))}</span>` : ''}</span></p></div>
      <section class="card"><h2 class="bg-h">${esc(t('bugs.incident'))}</h2><div class="md">${App.md(b.story)}</div></section>
      ${(b.artifacts || []).length ? `<section class="card"><h2 class="bg-h">${esc(t('bugs.artifacts'))}</h2>
        ${b.artifacts.map((a, i) => `<details class="bg-artifact" ${i === 0 ? 'open' : ''}><summary>📄 ${esc(a.name)}</summary><pre class="bg-pre"><code>${esc(a.content)}</code></pre></details>`).join('')}</section>` : ''}
      <section class="card bg-work">
        <h2 class="bg-h">${esc(t('bugs.code'))}</h2>
        <div class="bg-ex-meta">
          <span class="bg-stars" data-bg-stars aria-label="${esc(t('bugs.stars'))}">${esc(starText(st))}</span>
          <span class="bg-clock" data-bg-clock title="${esc(t('bugs.target', { n: targetMin }))}" aria-label="${esc(t('bugs.time'))}">00:00</span>
          <button type="button" class="btn sm" data-act="timer" aria-label="${esc(t('bugs.pause'))}">${esc(t('bugs.pause'))}</button>
          <button type="button" class="btn sm" data-act="replay" title="${esc(t('bugs.replayConfirm'))}" aria-label="${esc(t('bugs.replay'))}">🔄 ${esc(t('bugs.replay'))}</button>
          <span class="muted small" data-bg-xp></span>
        </div>
        <textarea class="textarea bg-editor" spellcheck="false" autocapitalize="off" autocorrect="off" wrap="off" aria-label="${esc(t('bugs.editorAria'))}">${esc(code)}</textarea>
        <div class="row bg-actions">
          <button type="button" class="btn primary" data-act="run">${esc(t('bugs.run'))}</button>
          <button type="button" class="btn" data-act="hint">${esc(t('bugs.hint'))} <span class="bg-hint-count">0/${(b.hints || []).length}</span></button>
          <button type="button" class="btn" data-act="review">${esc(t('bugs.review'))}</button>
          <button type="button" class="btn sm" data-act="reset">${esc(t('bugs.reset'))}</button>
          <span class="muted small"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> ${esc(t('bugs.shortcut').replace(/^Ctrl\+Enter\s*/, ''))}</span>
        </div>
        <div class="bg-hints"></div>
        <div class="bg-result" aria-live="polite"></div>
      </section>
      <section class="card bg-rca">
        <h2 class="bg-h">${esc(t('bugs.rcaTitle'))}</h2>
        <p class="muted small">${esc(t('bugs.rcaHint'))}</p>
        <textarea class="textarea bg-rca-text" rows="6" aria-label="${esc(t('bugs.rcaTitle'))}">${esc(store.get(rcaKey(b.id)) || '')}</textarea>
        <div class="row"><button type="button" class="btn" data-act="rca">${esc(t('bugs.rcaGrade'))}</button></div>
        <div class="bg-rca-result" aria-live="polite"></div>
      </section>
      <div class="row"><button type="button" class="btn" data-act="answer">${esc(t('bugs.answer'))}</button></div>
      <section class="bg-answer" hidden>
        <div class="card"><h2 class="bg-h">${esc(t('bugs.rootCause'))}</h2>${longAnswer(b.rootCause)}</div>
        <div class="card"><h2 class="bg-h">${esc(t('bugs.fix'))}</h2>${longAnswer(b.fix)}</div>
        <div class="card"><h2 class="bg-h">${esc(t('bugs.refCode'))}</h2><div class="md">${App.md('~~~java\n' + b.reference + '\n~~~')}</div></div>
      </section>
      ${theoryHtml(b.id)}
      ${App.ui.relatedQuestions ? App.ui.relatedQuestions({ ids: (b.related || []).concat(App.related ? App.related(b.id, ['question']).map(x => x.id).filter(x => (b.related || []).indexOf(x) < 0) : []), tags: b.tags, limit: 4 }) : ''}`;
  }

  /** "📘 Ôn lý thuyết": bài học liên quan từ window.RELATED (js/data/related-index.js). */
  function theoryHtml(id) {
    const ls = App.related ? App.related(id, ['lesson']) : [];
    if (!ls.length) return '';
    return `<nav class="card bg-theory" aria-label="${esc(t('bugs.theoryTitle'))}"><h2 class="bg-h">${esc(t('bugs.theoryTitle'))}</h2>
      <p class="muted small">${esc(t('bugs.theoryHint'))}</p>
      <ul class="bg-theory-list">${ls.map(x => `<li><a href="${esc(x.href)}">📖 ${esc(x.title)}</a></li>`).join('')}</ul></nav>`;
  }

  App.registerView('bugs', {
    get title() { return t('bugs.title'); },
    render(root, params) {
      const id = params && params[0];
      const b = id ? all().find(x => x.id === id) : null;
      if (id && !b) { root.innerHTML = `<div class="empty"><h2>${esc(t('bugs.notFound'))}</h2><p><a href="#/bugs">${esc(t('bugs.back'))}</a></p></div>`; return () => {}; }
      if (!b) {
        listView(root);
        const onList = e => {
          const f = e.target.closest('[data-filter]');
          if (f) { filter = f.dataset.filter; bugsPage = 0; listView(root); return; }
          const m = e.target.closest('[data-more]');
          if (m) { bugsPage += 1; listView(root); return; }
          const c = e.target.closest('[data-clear]');
          if (c) { filter = 'all'; bugsPage = 0; listView(root); }
        };
        root.addEventListener('click', onList);
        return () => root.removeEventListener('click', onList);
      }

      detailView(root, b);
      const editor = root.querySelector('.bg-editor');
      const out = root.querySelector('.bg-result');
      let lastRun = null, hintsShown = 0, solutionShown = false, saveTimer = 0;
      // đồng hồ lần chơi: tự chạy ở lần gõ phím đầu tiên trong editor; tạm dừng thì mất ★★★ của lần đó
      const targetMs = targetMin * 60000;
      const clock = { start: null, paused: false, frozen: 0, everPaused: false };
      const starsEl = root.querySelector('[data-bg-stars]');
      const clockEl = root.querySelector('[data-bg-clock]');
      const clockBtn = root.querySelector('[data-bg-timer]');
      const xpEl = root.querySelector('[data-bg-xp]');
      let raf = 0;
      const fmt = ms => {
        const s = Math.floor(ms / 1000);
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      };
      const elapsed = () => clock.start == null ? clock.frozen : (clock.paused ? clock.frozen : Date.now() - clock.start);
      function renderClock() {
        if (clockEl) clockEl.textContent = fmt(elapsed());
        if (clockBtn) {
          const label = clock.start == null ? t('bugs.start') : clock.paused ? t('bugs.resume') : t('bugs.pause');
          clockBtn.textContent = label;
          clockBtn.setAttribute('aria-label', label);
        }
      }
      function tick() {
        raf = 0;
        if (clock.start != null && !clock.paused) { renderClock(); raf = requestAnimationFrame(tick); }
      }
      function startClock() {
        if (clock.start != null) return;
        clock.start = Date.now(); clock.frozen = 0; clock.paused = false;
        raf = requestAnimationFrame(tick);
        renderClock();
      }
      function pauseClock() {
        if (clock.start == null || clock.paused) return;
        clock.frozen = Date.now() - clock.start; clock.paused = true; clock.everPaused = true;
        renderClock();
      }
      function resumeClock() {
        if (clock.start == null) return;
        if (clock.paused) { clock.start = Date.now() - clock.frozen; clock.paused = false; }
        if (!raf) raf = requestAnimationFrame(tick);
        renderClock();
      }
      function toggleClock() {
        if (clock.start == null) startClock();
        else if (clock.paused) resumeClock();
        else pauseClock();
      }
      function stopClock() {
        if (clock.start == null) return;
        clock.frozen = clock.paused ? clock.frozen : Date.now() - clock.start;
        clock.start = null; clock.paused = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        renderClock();
      }
      function resetClock() {
        clock.start = null; clock.paused = false; clock.frozen = 0; clock.everPaused = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        renderClock();
      }
      function renderStars() {
        const s = App.game ? App.game.stars(b.id) : null;
        if (starsEl) {
          starsEl.textContent = starText(s);
          starsEl.setAttribute('aria-label', t('bugs.stars') + ': ' + starText(s));
        }
      }
      function awardStars(self) {
        if (!App.game) return;
        const before = App.game.stars(b.id);
        let s = 1;
        if (!hintsShown && !solutionShown) s += 1;
        if (s === 2 && !clock.everPaused && elapsed() <= targetMs) s += 1;
        if (self) s = 1;    // đường offline chỉ ★
        const n = App.game.setStars(b.id, s, elapsed(), self);
        if (n > 0) {
          const xp = n * App.game.XP.chapterBossStar + (before ? 0 : App.game.XP.chapterBoss);
          App.game.award(xp);
          if (xpEl) xpEl.textContent = t('bugs.xp', { n, m: xp });
        }
        renderStars();
      }

      async function run() {
        const btn = root.querySelector('[data-act="run"]');
        if (btn.disabled) return;
        btn.disabled = true;
        out.innerHTML = `<span class="ai-loading">${esc(t('bugs.running'))}</span>`;
        try {
          const r = await App.ai.run(App.code.assemble(editor.value, b.tests));
          if (r.configured === false) { offline({ message: t('bugs.notConfigured') }); return; }
          const parsed = App.code.parse(r.stdout);
          out.innerHTML = App.ui.runResult(r, parsed);
          ranTests(r, parsed, out);
        } catch (e) { offline(e); }
        finally { btn.disabled = false; }
      }

      function ranTests(r, parsed, target, self) {
        lastRun = { run: r, parsed };
        if (parsed.allPassed && parsed.total) {
          // due again (SRS): a re-solve reschedules it, else it stays in the review queue
          if (!solved(b) || App.store.isDue(b.id)) { App.store.setStatus(b.id, 'known'); App.store.log('algo'); }
          target.insertAdjacentHTML('beforeend', `<p class="bg-pass">${esc(t('bugs.pass'))}</p>`);
          root.querySelector('.bg-solved').innerHTML = `<span class="badge ok">${esc(t('bugs.solvedBadge'))}</span>`;
          stopClock();
          awardStars(!!self);
        }
      }

      // no server run (file://, not signed in, quota, runner down…): download Main.java, run locally, paste output
      function offline(err) {
        App.code.offline(out, { userCode: () => editor.value, tests: b.tests, error: err, onResult: (r, parsed, box) => ranTests(r, parsed, box, true) });
      }

      async function review() {
        const btn = root.querySelector('[data-act="review"]');
        if (btn.disabled) return;
        btn.disabled = true;
        out.innerHTML = `<span class="ai-loading">${esc(t('bugs.aiReviewing'))}</span>`;
        try {
          const r = await App.ai.review({
            title: 'Sửa bug: ' + b.title,
            prompt: b.story + '\n\nNguyên nhân gốc (để AI đối chiếu): ' + b.rootCause,
            reference: b.reference, code: editor.value,
            run: lastRun ? { passed: lastRun.parsed.passed, total: lastRun.parsed.total, output: String(lastRun.run.stdout || '').slice(0, 3000) } : undefined,
          });
          out.innerHTML = App.ui.codeFeedback(r);
        } catch (e) { out.innerHTML = App.ui.error(e); }
        finally { btn.disabled = false; }
      }

      async function gradeRca() {
        const btn = root.querySelector('[data-act="rca"]'), box = root.querySelector('.bg-rca-result');
        const answer = root.querySelector('.bg-rca-text').value.trim();
        if (btn.disabled) return;
        if (answer.length < 80) { box.innerHTML = `<p class="muted">${esc(t('bugs.rcaShort'))}</p>`; return; }
        btn.disabled = true;
        box.innerHTML = `<span class="ai-loading">${esc(t('bugs.rcaWait'))}</span>`;
        try {
          const r = await App.ai.grade({
            question: 'Phân tích nguyên nhân gốc và cách sửa sự cố: ' + b.title + '. Bối cảnh: ' + String(b.story).slice(0, 1500),
            reference: b.rootCause + '\n\n' + String(b.fix).slice(0, 4000),
            answer, lang: 'vi', topic: 'bugs', level: b.level,
          });
          box.innerHTML = App.ui.feedback(r, 'vi');
        } catch (e) { box.innerHTML = App.ui.error(e); }
        finally { btn.disabled = false; }
      }

      function showHint() {
        const hints = b.hints || [];
        if (hintsShown >= hints.length) return;
        hintsShown++;
        root.querySelector('.bg-hints').innerHTML = hints.slice(0, hintsShown).map((h, i) => `<div class="bg-hint">💡 ${i + 1}. ${App.md(h).replace(/^<p>|<\/p>$/g, '')}</div>`).join('');
        root.querySelector('.bg-hint-count').textContent = hintsShown + '/' + hints.length;
      }

      function onClick(e) {
        const act = e.target.closest('[data-act]');
        if (!act) return;
        const a = act.dataset.act;
        if (a === 'run') run();
        else if (a === 'review') review();
        else if (a === 'hint') showHint();
        else if (a === 'rca') gradeRca();
        else if (a === 'timer') toggleClock();
        else if (a === 'replay') {
          if (!confirm(t('bugs.replayConfirm'))) return;
          editor.value = b.starter;
          store.del(draftKey(b.id));
          out.innerHTML = '';
          lastRun = null;
          hintsShown = 0;
          solutionShown = false;
          root.querySelector('.bg-hints').innerHTML = '';
          root.querySelector('.bg-hint-count').textContent = '0/' + (b.hints || []).length;
          const xp = root.querySelector('[data-bg-xp]');
          if (xp) xp.textContent = '';
          resetClock();
          renderStars();
        } else if (a === 'reset') {
          if (confirm(t('bugs.resetConfirm'))) { editor.value = b.starter; store.del(draftKey(b.id)); out.innerHTML = ''; }
        } else if (a === 'answer') {
          const sec = root.querySelector('.bg-answer');
          if (!sec.hidden) { sec.hidden = true; return; }
          if (!solved(b) && !confirm(t('bugs.answerConfirm'))) return;
          sec.hidden = false;
          solutionShown = true;      // mở lời giải trong lần chơi này → tối đa ★★
          sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
      function onKeydown(e) {
        if (e.target === editor) {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
          if (e.key === 'Tab' && !e.shiftKey) {          // Tab chèn 4 dấu cách thay vì rời editor
            e.preventDefault();
            const s = editor.selectionStart, en = editor.selectionEnd;
            editor.value = editor.value.slice(0, s) + '    ' + editor.value.slice(en);
            editor.selectionStart = editor.selectionEnd = s + 4;
          }
        }
      }
      function onInput(e) {
        if (e.target === editor) {
          startClock();   // lần gõ phím đầu tiên của editor thì đồng hồ chạy
          clearTimeout(saveTimer);
          saveTimer = setTimeout(() => store.set(draftKey(b.id), editor.value), 400);
        } else if (e.target.classList.contains('bg-rca-text')) {
          store.set(rcaKey(b.id), e.target.value);
        }
      }
      root.addEventListener('click', onClick);
      root.addEventListener('keydown', onKeydown);
      root.addEventListener('input', onInput);
      return () => {
        clearTimeout(saveTimer);
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (editor.value !== b.starter) store.set(draftKey(b.id), editor.value);
        root.removeEventListener('click', onClick);
        root.removeEventListener('keydown', onKeydown);
        root.removeEventListener('input', onInput);
      };
    },
  });
})();
