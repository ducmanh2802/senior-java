/*
 * View "path" — learning path junior → Senior built on window.PATH (data: T137, view: T140).
 * Stages grouped by phase as a vertical timeline. A stage is done when every lesson is
 * 'known' and >= 70% of its key questions are 'known'; the first unfinished stage whose
 * requires are all done is "Đang học" and opens by default.
 */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'path.title': 'Lộ trình học',
      'path.heading': 'Lộ trình học Java junior → Senior',
      'path.intro': 'Học theo thứ tự từng chặng: bài học có bài tập tự chấm, rồi câu hỏi chốt chặng.',
      'path.pfHeading': 'Lộ trình Java backend → Platform Engineer',
      'path.pfIntro': '10 chặng trong khoảng 48 tuần (8–10 giờ/tuần). Mỗi chặng có bài học, câu hỏi chốt chặng và một dự án thực hành để đưa vào CV; chặng sau dùng lại kết quả chặng trước.',
      'path.trackJava': 'Java → Senior', 'path.trackPlatform': 'Java → Platform Engineer', 'path.tracksAria': 'Chọn lộ trình',
      'path.project': 'Dự án thực hành',
      'path.basics': 'Kiến thức nền cần có (tài liệu chính thức)',
      'path.overall': 'Tiến độ tổng',
      'path.overallAria': 'Tiến độ lộ trình',
      'path.stagesDone': '{done}/{total} chặng đã xong',
      'path.lessonsDone': 'Bài học {done}/{total}',
      'path.questionsDone': 'Câu chốt {done}/{total}',
      'path.continue': 'Tiếp tục học',
      'path.continueKey': 'Tiếp tục',
      'path.allDone': 'Bạn đã hoàn thành tất cả chặng — chuyển sang ôn tập và phỏng vấn thử nhé.',
      'path.noLesson': 'Bài học của chặng này đã xong — còn phần câu chốt chặng.',
      'path.done': 'Đã xong',
      'path.current': 'Đang học',
      'path.locked': 'Chưa mở',
      'path.ready': 'Sẵn sàng',
      'path.peek': 'Học trước vẫn được',
      'path.weeks': 'Tuần {weeks}',
      'path.stageLessons': 'Bài học {done}/{total}',
      'path.stageQuestions': 'Câu chốt {done}/{total}',
      'path.lessonsH': 'Bài học',
      'path.questionsH': 'Câu chốt chặng',
      'path.minutes': '{n} phút',
      'path.unseen': 'Chưa học',
      'path.flash': 'Flashcard câu chốt',
      'path.quiz': 'Làm quiz',
      'path.noQuestions': 'Chặng này chưa có câu chốt.',
      'path.noLessons': 'Chặng này chưa có bài học.',
      'path.empty': 'Chưa có chặng nào',
      'path.emptyHint': 'Dữ liệu lộ trình đang được bổ sung.',
      'path.videos': 'Video minh hoạ', 'path.reads': 'Đọc thêm',
      'path.watch': '▶ Xem', 'path.closeVideo': '✕ Đóng', 'path.openYt': 'Mở YouTube ↗',
      'path.watchAria': 'Xem video: {title}', 'path.closeAria': 'Đóng video: {title}', 'path.newTab': '(mở tab mới)',
    },
    en: {
      'path.title': 'Learning path',
      'path.heading': 'Learning path: Java junior → Senior',
      'path.intro': 'Study stage by stage: lessons with self-graded exercises, then the stage key questions.',
      'path.pfHeading': 'Java backend → Platform Engineer path',
      'path.pfIntro': '10 stages over about 48 weeks (8–10 hours a week). Each stage has lessons, key questions and a hands-on project for your CV; later stages build on earlier ones.',
      'path.trackJava': 'Java → Senior', 'path.trackPlatform': 'Java → Platform Engineer', 'path.tracksAria': 'Choose a path',
      'path.project': 'Hands-on project',
      'path.basics': 'Core knowledge to have (official docs)',
      'path.overall': 'Overall progress',
      'path.overallAria': 'Path progress',
      'path.stagesDone': '{done}/{total} stages done',
      'path.lessonsDone': 'Lessons {done}/{total}',
      'path.questionsDone': 'Key questions {done}/{total}',
      'path.continue': 'Continue learning',
      'path.continueKey': 'Continue',
      'path.allDone': 'You have finished every stage — move on to review and mock interviews.',
      'path.noLesson': 'Lessons in this stage are done — key questions remain.',
      'path.done': 'Done',
      'path.current': 'In progress',
      'path.locked': 'Locked',
      'path.ready': 'Ready',
      'path.peek': 'You can study ahead',
      'path.weeks': 'Weeks {weeks}',
      'path.stageLessons': 'Lessons {done}/{total}',
      'path.stageQuestions': 'Key questions {done}/{total}',
      'path.lessonsH': 'Lessons',
      'path.questionsH': 'Key questions',
      'path.minutes': '{n} min',
      'path.unseen': 'Not studied',
      'path.flash': 'Flashcards for key questions',
      'path.quiz': 'Take the quiz',
      'path.noQuestions': 'This stage has no key questions yet.',
      'path.noLessons': 'This stage has no lessons yet.',
      'path.empty': 'No stages yet',
      'path.emptyHint': 'Path data is being added.',
      'path.videos': 'Explainer videos', 'path.reads': 'Further reading',
      'path.watch': '▶ Watch', 'path.closeVideo': '✕ Close', 'path.openYt': 'Open on YouTube ↗',
      'path.watchAria': 'Watch video: {title}', 'path.closeAria': 'Close video: {title}', 'path.newTab': '(opens in a new tab)',
    },
  });

  const esc = App.esc;
  const tr = (key, vars) => App.t('path.' + key, vars);

  // open stages + "study ahead" choices survive re-renders (language switch, route re-entry);
  // the current stage re-opens itself as progress moves unless the user closed it by hand
  // two tracks share this view: #/path (Java → Senior, window.PATH) and #/path/platform (window.PATH_PLATFORM)
  let track = 'java';
  const states = {};
  let state = { open: null, closed: {}, peek: {} };
  const trackData = () => (track === 'platform' ? window.PATH_PLATFORM : window.PATH) || [];

  const stages = () => trackData().slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  // App.lessons() re-sorts the full array on every call, so build an id→object map once per data
  // change and reuse it: the stage list does hundreds of lookups per render.
  let _lessonMap = null, _lessonSrc = null;
  const lessonById = id => {
    const src = App.lite('lessons');
    if (src !== _lessonSrc) { _lessonMap = new Map((src || []).map(l => [l.id, l])); _lessonSrc = src; }
    return _lessonMap.get(id) || null;
  };
  let _qMap = null, _qSrc = null;
  const questionById = id => {
    const src = App.lite('questions');
    if (src !== _qSrc) { _qMap = new Map(src.map(q => [q.id, q])); _qSrc = src; }
    return _qMap.get(id) || null;
  };
  const isKnown = id => App.store.getStatus(id) === 'known';

  /** Per-stage counters + done flag (all lessons known, >= 70% of key questions known). */
  function progress(s) {
    const lessonIds = s.lessons || [];
    const questionIds = s.questions || [];
    const lKnown = lessonIds.filter(isKnown).length;
    const qKnown = questionIds.filter(isKnown).length;
    const qOk = questionIds.length ? qKnown / questionIds.length >= 0.7 : true;
    const items = lessonIds.length + questionIds.length;
    return {
      lessonIds, questionIds, lKnown, qKnown,
      lTotal: lessonIds.length, qTotal: questionIds.length,
      pct: items ? Math.round((lKnown + qKnown) * 100 / items) : 0,
      done: lKnown === lessonIds.length && qOk,
    };
  }

  /** All stages with progress, require-checks and status: done | current | ready | locked. */
  function allInfo() {
    const list = stages().map(s => ({ s, p: progress(s) }));
    const doneIds = {};
    list.forEach(x => { if (x.p.done) doneIds[x.s.id] = 1; });
    let currentId = null;
    list.forEach(x => {
      x.reqOk = (x.s.requires || []).every(r => !!doneIds[r]);
      if (!x.p.done && x.reqOk && !currentId) currentId = x.s.id;
    });
    list.forEach(x => {
      x.state = x.p.done ? 'done' : !x.reqOk ? 'locked' : x.s.id === currentId ? 'current' : 'ready';
    });
    return { list, currentId, doneCount: list.filter(x => x.p.done).length };
  }

  /** Whole-path totals (lesson/question ids counted once even if a stage repeats one). */
  function overall(list) {
    const lids = new Set(), qids = new Set();
    list.forEach(x => { x.p.lessonIds.forEach(i => lids.add(i)); x.p.questionIds.forEach(i => qids.add(i)); });
    const lAll = [...lids], qAll = [...qids];
    const lKnown = lAll.filter(isKnown).length;
    const qKnown = qAll.filter(isKnown).length;
    const total = lAll.length + qAll.length;
    return {
      lTotal: lAll.length, lKnown, qTotal: qAll.length, qKnown,
      pct: total ? Math.round((lKnown + qKnown) * 100 / total) : 0,
    };
  }

  /** Plain-text question, shortened for the stage list. */
  function shorten(q) {
    const plain = String(q || '').replace(/\{\{([\s\S]+?)\}\}/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    return plain.length > 140 ? plain.slice(0, 139).replace(/\s+$/, '') + '…' : plain;
  }

  /** First topic used by the stage's flashcard button. */
  function flashTopic(x) {
    const s = x.s;
    if (s.quizTopics && s.quizTopics.length) return s.quizTopics[0];
    const q = x.p.questionIds.map(questionById).find(Boolean);
    if (q) return q.topic;
    const l = x.p.lessonIds.map(lessonById).find(Boolean);
    if (l) return l.track;
    return 'all';
  }

  // ---------- stage body ----------
  function lessonsHtml(x) {
    if (!x.p.lessonIds.length) return `<p class="muted small">${esc(tr('noLessons'))}</p>`;
    const items = x.p.lessonIds.map(id => {
      const l = lessonById(id);
      const done = isKnown(id);
      const lvl = l ? (App.LEVELS[l.level] || l.level || '') : '';
      const mins = l && l.minutes != null ? tr('minutes', { n: l.minutes }) : '';
      const meta = l ? `<span class="badge">${esc([lvl, mins].filter(Boolean).join(' · '))}</span>` : '';
      return `<li><a class="path-lesson${done ? ' is-done' : ''}" href="#/learn/${esc(id)}">
        <span class="path-check">${done ? '✓' : '○'}</span>
        <span class="path-ltitle">${esc(l ? l.title : id)}</span>${meta}</a></li>`;
    }).join('');
    return `<h4 class="path-h">${esc(tr('lessonsH'))}</h4><ul class="path-list path-lessons">${items}</ul>`;
  }

  function questionsHtml(x) {
    if (!x.p.questionIds.length) return `<p class="muted small">${esc(tr('noQuestions'))}</p>`;
    return App.ui.relatedQuestions({
      ids: x.p.questionIds,
      limit: x.p.questionIds.length,
      title: tr('questionsH'),
    });
  }

  // ---------- curated media (T3021): YouTube explainers + further reading ----------
  /** 'https://www.youtube.com/watch?v=<id>[&t=Ns]' → { id, start } or null (only that format is embedded). */
  function ytParse(url) {
    const m = String(url || '').match(/^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})(?:&t=(\d+)s)?$/);
    return m ? { id: m[1], start: m[2] || '' } : null;
  }

  function videosHtml(x) {
    const list = Array.isArray(x.s.videos) ? x.s.videos : [];
    if (!list.length) return '';
    const items = list.map(v => {
      const p = ytParse(v.url);
      const title = String(v.title || '');
      const link = `<a class="path-vlink small" href="${esc(v.url || '')}" target="_blank" rel="noopener noreferrer"
          aria-label="${esc(tr('openYt') + ' ' + title + ' ' + tr('newTab'))}">${esc(tr('openYt'))}</a>`;
      const watch = p ? `<button type="button" class="btn sm primary" data-yt="${esc(p.id)}" data-yt-start="${esc(p.start)}"
          data-yt-title="${esc(title)}" aria-expanded="false" aria-label="${esc(tr('watchAria', { title }))}">${esc(tr('watch'))}</button>` : '';
      return `<li class="path-video">
          <div class="path-vcard">
            <div class="path-vinfo">
              <b class="path-vtitle">${esc(title)}</b>
              ${v.channel ? `<span class="path-vchannel muted small">${esc(v.channel)}</span>` : ''}
              ${v.note ? `<span class="path-vnote small">${esc(v.note)}</span>` : ''}
            </div>
            <div class="path-vactions">${watch}${link}</div>
          </div>
          ${p ? '<div class="path-vframe" hidden></div>' : ''}
        </li>`;
    }).join('');
    return `<div class="path-media"><h4 class="path-h">🎬 ${esc(tr('videos'))}</h4><ul class="path-videos">${items}</ul></div>`;
  }

  function readsHtml(x) {
    const list = Array.isArray(x.s.reads) ? x.s.reads : [];
    if (!list.length) return '';
    const items = list.map(r => `<li><a href="${esc(r.url || '')}" target="_blank" rel="noopener noreferrer">${esc(r.title || r.url || '')}</a>
        ${r.source ? `<span class="muted small">· ${esc(r.source)}</span>` : ''}</li>`).join('');
    return `<div class="path-reads"><h4 class="path-h">📚 ${esc(tr('reads'))}</h4><ul class="path-list">${items}</ul></div>`;
  }

  function bodyHtml(x) {
    const goal = x.s.goal ? `<div class="md path-goal">${App.md(x.s.goal)}</div>` : '';
    const project = x.s.project ? `<div class="path-project"><h4 class="path-h">🛠️ ${esc(tr('project'))}</h4>
        <div class="md">${App.md(x.s.project)}</div></div>` : '';
    const topic = encodeURIComponent(flashTopic(x));
    const basicsList = (window.PATH_BASICS || {})[x.s.id] || [];
    const basics = basicsList.length ? `<div class="path-basics"><h4 class="path-h">📚 ${esc(tr('basics'))}</h4><ul class="path-list">${basicsList.map(b => `<li><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.t)}</a> — ${esc(b.d)} <span class="muted small">(${esc(b.src)})</span></li>`).join('')}</ul></div>` : '';
    return `${goal}${videosHtml(x)}${readsHtml(x)}${basics}${project}
      <div class="path-cols">
        <div class="path-block">${lessonsHtml(x)}</div>
        <div class="path-block">${questionsHtml(x)}</div>
      </div>
      <div class="row path-actions">
        <a class="btn" href="#/flash/${topic}">${esc(tr('flash'))}</a>
        <a class="btn" href="#/quiz">${esc(tr('quiz'))}</a>
      </div>`;
  }

  // ---------- stage header ----------
  function stageHtml(x) {
    const s = x.s, p = x.p, st = x.state;
    const badgeCls = st === 'done' ? 'ok' : st === 'current' ? 'accent' : st === 'ready' ? 'info' : '';
    const open = !!state.open[s.id];
    const peeked = st === 'locked' && state.peek[s.id];
    return `<details class="path-stage is-${st}${peeked ? ' is-peeked' : ''}" data-stage="${esc(s.id)}"${open ? ' open' : ''}>
      <summary class="path-sum">
        <span class="path-num">${esc(String(s.order != null ? s.order : ''))}</span>
        <span class="path-main">
          <span class="path-titlerow">
            <span class="path-title">${esc(s.title || s.id)}</span>
            <span class="badge ${badgeCls}">${esc(tr(st))}</span>
            ${s.weeks ? `<span class="badge">${esc(tr('weeks', { weeks: s.weeks }))}</span>` : ''}
          </span>
          <span class="path-meta muted small">${esc(tr('stageLessons', { done: p.lKnown, total: p.lTotal }))} ·
            ${esc(tr('stageQuestions', { done: p.qKnown, total: p.qTotal }))}</span>
          <span class="progress path-bar" role="progressbar" aria-label="${esc(tr('overallAria'))}"
            aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100">
            <i class="${st === 'done' ? 'ok' : 'accent'}" style="width:${p.pct}%"></i></span>
          ${st === 'locked' && !state.peek[s.id]
            ? `<button type="button" class="btn sm path-peek" data-act="peek">${esc(tr('peek'))}</button>` : ''}
        </span>
      </summary>
      <div class="path-body">${bodyHtml(x)}</div>
    </details>`;
  }

  /** Small banner (T3052): link to the personal plan from #/assess, or invite to take the placement test. */
  function assessBannerHtml() {
    const a = App.store.data.assess;
    const plan = a && typeof a === 'object' && a.plan && Array.isArray(a.plan.weeks) && a.plan.weeks.length ? a.plan : null;
    let text, btn;
    if (plan) {
      const total = plan.weeks.length;
      const n = Math.max(1, Math.min(total, Math.floor((Date.now() - (plan.createdAt || Date.now())) / (7 * App.DAY)) + 1));
      text = App.t('assess.banner.plan', { n, total }); btn = App.t('assess.banner.open');
    } else { text = App.t('assess.banner.test'); btn = App.t('assess.banner.take'); }
    return `<p class="card small path-assess">🎯 ${esc(text)} <a class="btn sm${plan ? '' : ' primary'}" href="#/assess">${esc(btn)}</a></p>`;
  }

  /** Tab bar shared with #/roadmap (T3328 merged menu family, .view-tabs in base.css): plain route links. */
  const PLAN_TABS = [['path', 'nav.sub.path'], ['roadmap', 'nav.sub.roadmap']];
  function viewTabsHtml(ariaKey, tabs, cur) {
    return '<nav class="view-tabs" aria-label="' + esc(App.t(ariaKey)) + '">' + tabs.map(([r, key]) =>
      '<a href="#/' + r + '"' + (r === cur ? ' class="active" aria-current="page"' : '') + '>' + esc(App.t(key)) + '</a>').join('') + '</nav>';
  }

  App.registerView('path', {
    get title() { return tr('title'); },
    render(root, params) {
      track = params && params[0] === 'platform' ? 'platform' : 'java';
      state = states[track] || (states[track] = { open: null, closed: {}, peek: {} });
      const heading = tr(track === 'platform' ? 'pfHeading' : 'heading');
      const intro = tr(track === 'platform' ? 'pfIntro' : 'intro');
      const tracksHtml = `<nav class="chips path-tracks" aria-label="${esc(tr('tracksAria'))}">
          <a class="chip${track === 'java' ? ' active' : ''}" href="#/path">☕ ${esc(tr('trackJava'))}</a>
          <a class="chip${track === 'platform' ? ' active' : ''}" href="#/path/platform">🧱 ${esc(tr('trackPlatform'))}</a>
        </nav>`;
      const info = allInfo();
      if (!info.list.length) {
        root.innerHTML = `${viewTabsHtml('nav.path', PLAN_TABS, 'path')}<div class="page-head"><h1>${esc(heading)}</h1></div>${tracksHtml}
          <div class="empty"><h2>${esc(tr('empty'))}</h2><p>${esc(tr('emptyHint'))}</p></div>`;
        return () => {};
      }

      if (state.open === null) state.open = {};
      if (info.currentId && !state.closed[info.currentId]) state.open[info.currentId] = 1;
      // nothing to show open (no current stage yet): peek at the last stage
      if (!info.currentId && !Object.keys(state.open).length) state.open[info.list[info.list.length - 1].s.id] = 1;

      const ov = overall(info.list);
      const cur = info.list.find(x => x.state === 'current') || null;
      const nextLesson = cur ? cur.p.lessonIds.find(id => lessonById(id) && !isKnown(id)) : null;
      const continueHtml = nextLesson
        ? `<div class="path-continue">
             <a class="btn primary lg" href="#/learn/${esc(nextLesson)}">▶ ${esc(tr('continue'))}</a>
             <span class="muted small"><kbd>c</kbd> ${esc(tr('continueKey'))}</span>
           </div>`
        : cur ? `<p class="muted small path-note">${esc(tr('noLesson'))}</p>`
          : `<p class="muted small path-note">${esc(tr('allDone'))}</p>`;

      const phases = [], byPhase = new Map();
      info.list.forEach(x => {
        const ph = x.s.phase || '';
        if (!byPhase.has(ph)) { byPhase.set(ph, []); phases.push(ph); }
        byPhase.get(ph).push(x);
      });
      const timeline = phases.map(ph => `<section class="path-phase">
          <h2 class="path-phase-h">${esc(ph)}</h2>
          ${byPhase.get(ph).map(stageHtml).join('')}
        </section>`).join('');

      root.innerHTML = `
        ${viewTabsHtml('nav.path', PLAN_TABS, 'path')}
        <div class="page-head">
          <div>
            <h1>${esc(heading)}</h1>
            <p>${esc(intro)}</p>
          </div>
        </div>
        ${tracksHtml}
        ${track === 'java' ? assessBannerHtml() : ''}
        <section class="card path-overall">
          <div class="path-ov-head">
            <b>${esc(tr('overall'))}</b>
            <span class="badge accent">${esc(tr('stagesDone', { done: info.doneCount, total: info.list.length }))}</span>
          </div>
          <div class="progress" role="progressbar" aria-label="${esc(tr('overallAria'))}"
            aria-valuenow="${ov.pct}" aria-valuemin="0" aria-valuemax="100">
            <i class="accent" style="width:${ov.pct}%"></i></div>
          <div class="path-ov-meta">
            <span class="badge">${esc(tr('lessonsDone', { done: ov.lKnown, total: ov.lTotal }))}</span>
            <span class="badge">${esc(tr('questionsDone', { done: ov.qKnown, total: ov.qTotal }))}</span>
          </div>
          ${continueHtml}
        </section>
        <div class="path-timeline">${timeline}</div>`;

      // one inline video at a time; the iframe exists only while open (no YouTube requests before a click)
      let openBtn = null, openFrame = null;
      function closeVideo() {
        if (openFrame) { openFrame.innerHTML = ''; openFrame.hidden = true; openFrame = null; }
        if (openBtn) {
          openBtn.textContent = tr('watch');
          openBtn.setAttribute('aria-expanded', 'false');
          openBtn.setAttribute('aria-label', tr('watchAria', { title: openBtn.dataset.ytTitle || '' }));
          openBtn = null;
        }
      }
      function toggleVideo(btn) {
        if (openBtn === btn) { closeVideo(); return; }
        closeVideo();
        const card = btn.closest('.path-video');
        const fr = card && card.querySelector('.path-vframe');
        if (!fr) return;
        const id = btn.dataset.yt;
        if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
        const start = /^\d+$/.test(btn.dataset.ytStart || '') ? '&start=' + btn.dataset.ytStart : '';
        fr.hidden = false;
        fr.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}?autoplay=1&rel=0${start}"
          title="${esc('YouTube: ' + (btn.dataset.ytTitle || ''))}" loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
          referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
        openFrame = fr; openBtn = btn;
        btn.textContent = tr('closeVideo');
        btn.setAttribute('aria-expanded', 'true');
        btn.setAttribute('aria-label', tr('closeAria', { title: btn.dataset.ytTitle || '' }));
      }

      function onClick(e) {
        const yt = e.target.closest('[data-yt]');
        if (yt && root.contains(yt)) { e.preventDefault(); toggleVideo(yt); return; }
        const peek = e.target.closest('[data-act="peek"]');
        if (!peek) return;
        e.preventDefault();                       // keep the click from toggling <details> twice
        const d = peek.closest('details.path-stage');
        if (!d) return;
        state.peek[d.dataset.stage] = 1;
        d.classList.add('is-peeked');
        d.open = true;
        peek.hidden = true;                      // already studying ahead — drop the offer
      }
      function onToggle(e) {
        const d = e.target;
        if (!d || !d.matches || !d.matches('details.path-stage')) return;
        if (d.open) { state.open[d.dataset.stage] = 1; delete state.closed[d.dataset.stage]; }
        else {
          delete state.open[d.dataset.stage]; state.closed[d.dataset.stage] = 1;
          if (openFrame && d.contains(openFrame)) closeVideo();   // collapsing a stage stops its video
        }
      }
      function onKey(e) {
        if (!/^[cC]$/.test(e.key)) return;
        const a = root.querySelector('.path-continue a');
        if (a) App.navigate(a.getAttribute('href'));
      }

      root.addEventListener('click', onClick);
      root.addEventListener('toggle', onToggle, true);
      const offKey = App.onKey(onKey);
      return () => {
        closeVideo();
        root.querySelectorAll('.path-vframe iframe').forEach(f => f.remove());
        root.removeEventListener('click', onClick);
        root.removeEventListener('toggle', onToggle, true);
        offKey();
      };
    },
  });
})();
