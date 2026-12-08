/* View "review" (#/review): one queue of everything due today under spaced repetition — questions, algorithms,
 * lessons + lesson exercises, debug labs, bugs (App.review.items(), js/core/review.js) — grouped by kind, most
 * overdue first, each row linking to the page where it is reviewed. Contract: AGENTS.md "Views".
 * Route data: the light index only (docs/PERFORMANCE.md). The index has no question text, so the view loads the
 * q:<file> groups of the question rows on screen (App.needTopics) and re-renders them, guarded by `gen`. */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'review.title': 'Ôn tập hôm nay',
      'review.subtitle': 'Mọi thứ đến hạn theo lịch lặp lại ngắt quãng: câu hỏi, thuật toán, bài học, lab, bug. Mục quá hạn lâu nhất ở trên cùng.',
      'review.total': 'mục cần ôn hôm nay', 'review.total1': 'mục cần ôn hôm nay',
      'review.split': '{late} quá hạn · {today} đến hạn hôm nay',
      'review.start': 'Bắt đầu ôn ({n} câu)', 'review.startFirst': 'Bắt đầu với mục quá hạn nhất',
      'review.jumpAria': 'Đi tới từng nhóm',
      'review.forecast': 'Sắp tới: ngày mai {a} mục · 7 ngày tới {b} mục.',
      'review.kind.question': 'Câu hỏi', 'review.kind.algo': 'Thuật toán', 'review.kind.lesson': 'Bài học & bài tập',
      'review.kind.lab': 'Debug lab', 'review.kind.bug': 'Sửa bug', 'review.kind.other': 'Khác',
      'review.hint.question': 'Bấm một câu để lật thẻ, nhớ lại câu trả lời rồi tự chấm. Câu sẽ rời danh sách và quay lại đúng lúc bạn sắp quên.',
      'review.hint.algo': 'Giải lại bài trong editor, rồi tự chấm Đã thuộc / Cần ôn / Chưa biết ở trang đề.',
      'review.hint.lesson': 'Đọc lại bài, làm lại câu kiểm tra rồi bấm “Hoàn thành bài”. Với bài tập: viết lại lời giải và chạy test.',
      'review.hint.lab': 'Đọc lại artifact, tìm lại nguyên nhân gốc rồi tự đánh giá ở cuối bài.',
      'review.hint.bug': 'Tái hiện và sửa lại bug, chạy test cho đến khi pass.',
      'review.hint.other': 'Mở từng mục để ôn lại.',
      'review.flip': 'Lật thẻ ({n})', 'review.openFirst': 'Làm mục quá hạn nhất', 'review.more': 'Xem thêm ({n})',
      'review.late': 'quá hạn {n} ngày', 'review.late1': 'quá hạn 1 ngày', 'review.today': 'đến hạn hôm nay',
      'review.loadingQ': 'Đang tải nội dung câu hỏi…', 'review.qFallback': '{topic} · câu {n}',
      'review.loadTexts': 'Hiện nội dung câu hỏi', 'review.saveDataHint': 'Đang bật tiết kiệm dữ liệu nên nội dung câu hỏi chưa được tải.',
      'review.exercise': 'Bài tập {n}: {title}', 'review.exerciseMeta': 'Bài tập Java tự chấm', 'review.minutes': '{n} phút',
      'review.diff.easy': 'Dễ', 'review.diff.medium': 'Trung bình', 'review.diff.hard': 'Khó',
      'review.cat.thread': 'Thread dump', 'review.cat.gc': 'GC log', 'review.cat.sql': 'SQL / EXPLAIN', 'review.cat.incident': 'Sự cố production', 'review.cat.review': 'Code review',
      'review.emptyTitle': 'Hôm nay không còn gì cần ôn',
      'review.doneToday': 'Hôm nay bạn đã chấm {n} mục.',
      'review.emptyNext': 'Lần ôn tiếp theo: {date}, {n} mục.',
      'review.emptyNone': 'Chưa có mục nào được hẹn ôn sau hôm nay.',
      'review.tomorrow': 'ngày mai', 'review.inDays': 'sau {n} ngày',
      'review.newTitle': 'Lịch ôn của bạn đang trống',
      'review.newText': 'Mỗi khi bạn tự chấm một câu hỏi, giải một bài thuật toán, hoàn thành bài học, lab hay bug, app sẽ hẹn ngày ôn lại đúng lúc bạn sắp quên. Các mục đến hạn sẽ hiện ở đây.',
      'review.next.path': 'Tiếp tục lộ trình', 'review.next.bank': 'Học câu hỏi mới', 'review.next.quiz': 'Làm trắc nghiệm',
      'review.othersTitle': 'Luyện thêm',
      'review.othersHint': 'Đã tới lịch luyện lại nhưng không tính vào số ở trên, vì trang luyện chưa mở thẳng được từng mục.',
      'review.others.drill': '{n} câu luyện nói tiếng Anh', 'review.others.toeic': '{n} bài TOEIC Speaking & Writing',
      'review.noIndex': 'Chưa tải được danh sách câu hỏi và bài học nên chưa biết mục nào đến hạn. Kiểm tra kết nối rồi thử lại.',
      'review.retry': 'Thử lại',
    },
    en: {
      'review.title': 'Review today',
      'review.subtitle': 'Everything due under spaced repetition: questions, algorithms, lessons, labs, bugs. The most overdue items come first.',
      'review.total': 'items to review today', 'review.total1': 'item to review today',
      'review.split': '{late} overdue · {today} due today',
      'review.start': 'Start reviewing ({n} questions)', 'review.startFirst': 'Start with the most overdue item',
      'review.jumpAria': 'Jump to a group',
      'review.forecast': 'Coming up: {a} tomorrow · {b} in the next 7 days.',
      'review.kind.question': 'Questions', 'review.kind.algo': 'Algorithms', 'review.kind.lesson': 'Lessons & exercises',
      'review.kind.lab': 'Debug labs', 'review.kind.bug': 'Bug fixes', 'review.kind.other': 'Other',
      'review.hint.question': 'Open a question to flip its card, recall the answer, then rate yourself. It leaves the list and comes back right before you would forget it.',
      'review.hint.algo': 'Solve it again in the editor, then rate yourself Known / Review / Don\'t know on the problem page.',
      'review.hint.lesson': 'Reread the lesson, redo the quick check, then press “Complete lesson”. For exercises: rewrite the solution and run the tests.',
      'review.hint.lab': 'Reread the artifacts, find the root cause again, then rate yourself at the end of the lab.',
      'review.hint.bug': 'Reproduce and fix the bug again, and run the tests until they pass.',
      'review.hint.other': 'Open each item to review it.',
      'review.flip': 'Flip cards ({n})', 'review.openFirst': 'Do the most overdue', 'review.more': 'Show more ({n})',
      'review.late': '{n} days overdue', 'review.late1': '1 day overdue', 'review.today': 'due today',
      'review.loadingQ': 'Loading the question…', 'review.qFallback': '{topic} · question {n}',
      'review.loadTexts': 'Show question text', 'review.saveDataHint': 'Data Saver is on, so question text was not loaded.',
      'review.exercise': 'Exercise {n}: {title}', 'review.exerciseMeta': 'Self-graded Java exercise', 'review.minutes': '{n} min',
      'review.diff.easy': 'Easy', 'review.diff.medium': 'Medium', 'review.diff.hard': 'Hard',
      'review.cat.thread': 'Thread dump', 'review.cat.gc': 'GC log', 'review.cat.sql': 'SQL / EXPLAIN', 'review.cat.incident': 'Production incident', 'review.cat.review': 'Code review',
      'review.emptyTitle': 'Nothing left to review today',
      'review.doneToday': 'You rated {n} items today.',
      'review.emptyNext': 'Next review: {date}, {n} items.',
      'review.emptyNone': 'Nothing is scheduled after today yet.',
      'review.tomorrow': 'tomorrow', 'review.inDays': 'in {n} days',
      'review.newTitle': 'Your review schedule is empty',
      'review.newText': 'Each time you rate a question, solve an algorithm, or complete a lesson, lab or bug, the app schedules its next review right before you would forget it. Items that are due show up here.',
      'review.next.path': 'Continue the path', 'review.next.bank': 'Learn new questions', 'review.next.quiz': 'Take a quiz',
      'review.othersTitle': 'Extra practice',
      'review.othersHint': 'Due for practice again, but not counted above: these pages cannot open a single item yet.',
      'review.others.drill': '{n} English speaking drills', 'review.others.toeic': '{n} TOEIC Speaking & Writing tasks',
      'review.noIndex': 'The question and lesson list did not load, so we cannot tell what is due. Check your connection and retry.',
      'review.retry': 'Retry',
    },
  });

  const t = (k, v) => App.t('review.' + k, v);
  const esc = s => App.esc(s);
  const PAGE = 12;
  // sections in display order; 'exercise' rows sit in the lessons section, unknown kinds in 'other'
  const KINDS = [['question', '📚'], ['algo', '🧠'], ['lesson', '📖'], ['lab', '🔧'], ['bug', '🐞'], ['other', '🔁']];
  const ICON = { question: '📚', algo: '🧠', lesson: '📖', exercise: '✍️', lab: '🔧', bug: '🐞' };
  const SECTION = { question: 'question', algo: 'algo', lesson: 'lesson', exercise: 'lesson', lab: 'lab', bug: 'bug' };
  const LAB_CATS = ['thread', 'gc', 'sql', 'incident', 'review'];
  const DIFFS = ['easy', 'medium', 'hard'];
  const plain = s => String(s == null ? '' : s).replace(/\{\{|\}\}|\*\*/g, '').replace(/\s+/g, ' ').trim();

  // per visit (reset by render): sections, rows shown per section, topics already requested, topics in flight
  let rootEl = null, gen = 0, G = null, shown = {}, tried = {}, inflight = {}, autoLoad = true;

  /** Due items: App.review.items(), or App.dueItems() alone (no lesson exercises) if js/core/review.js is missing. */
  function dueList() {
    if (App.review && App.review.items) return App.review.items();
    const today = App.startOfDay(Date.now());
    return (App.dueItems ? App.dueItems() : []).map(x => {
      x.due = App.store.getDue(x.id);
      x.late = Math.max(0, Math.round((today - x.due) / App.DAY));
      return x;
    });
  }

  /** One pass over the progress map: what is scheduled after today (same kinds as the queue) for the forecast and
   *  "next review" lines, plus what is due now among kinds the queue does not list (speak drills, TOEIC tasks). */
  function schedule() {
    const prog = App.store.data.progress || {}, today = App.startOfDay(Date.now());
    const known = new Set(), exCount = Object.create(null);
    ['questions', 'algos', 'lessons'].forEach(k => App.lite(k).forEach(x => known.add(x.id)));
    App.lite('lessons').forEach(l => { exCount[l.id] = l.ex != null ? l.ex : (l.exercises || []).length; });
    const I = window.DATA_INDEX || {};
    const idsOf = (full, rows) => new Set(full && full.length ? full.map(x => x.id) : (rows || []).map(r => r[0]));
    const labs = idsOf(window.LABS, I.labs), bugs = idsOf(window.BUGS, I.bugs);
    const drills = new Set(App.lite('drills').map(d => d.id));
    const out = { tomorrow: 0, week: 0, next: 0, nextTs: 0, nextN: 0, drill: 0, toeic: 0 };
    Object.keys(prog).forEach(id => {
      const p = prog[id], due = p && p.due;
      if (!due) return;
      const day = App.startOfDay(due), days = Math.round((day - today) / App.DAY);
      if (days <= 0) {
        if (drills.has(id)) out.drill++;
        else if (/^toeic-[a-z]\d-\d+$/.test(id)) out.toeic++;
        return;
      }
      const ex = /^(lesson-.+-\d+)#(\d+)$/.exec(id);
      const ok = ex ? +ex[2] >= 1 && +ex[2] <= (exCount[ex[1]] || 0) : id.indexOf('#') < 0 && (/^lab-/.test(id) ? !labs.size || labs.has(id)
        : /^bug-/.test(id) ? !bugs.size || bugs.has(id) : known.has(id));
      if (!ok) return;
      if (days === 1) out.tomorrow++;
      if (days <= 7) out.week++;
      if (!out.next || days < out.next) { out.next = days; out.nextTs = day; out.nextN = 1; }
      else if (days === out.next) out.nextN++;
    });
    return out;
  }

  const dateFmt = {};
  function dayLabel(ts, days) {
    const loc = App.lang === 'en' ? 'en-US' : 'vi-VN';
    let s;
    try {
      if (!dateFmt[loc]) dateFmt[loc] = new Intl.DateTimeFormat(loc, loc === 'en-US'
        ? { weekday: 'long', month: 'short', day: 'numeric' } : { weekday: 'long', day: '2-digit', month: '2-digit' });
      s = dateFmt[loc].format(new Date(ts));
    } catch (e) { s = new Date(ts).toLocaleDateString(); }
    return days === 1 ? t('tomorrow') + ' (' + s + ')' : s + ' (' + t('inDays', { n: days }) + ')';
  }

  function saveData() {
    const c = typeof navigator !== 'undefined' && navigator.connection;
    return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
  }

  /** Full question objects loaded so far (per-topic files), by id. */
  function fullQuestions() {
    const m = new Map();
    App.questions().forEach(q => { if (q && q.id) m.set(q.id, q); });
    return m;
  }

  // ---------- rows ----------
  function rowHtml(x, full) {
    let icon = ICON[x.kind] || '🔁', title = '', lang = '', pending = false, href = x.href || '#/';
    const meta = [];
    if (x.kind === 'question') {
      const tp = App.topic(x.topic), q = x.q ? x : full.get(x.id);
      if (tp.icon) icon = tp.icon;
      if (q && q.q) { title = plain(q.q); if (q.lang === 'en') lang = 'en'; }
      else if (inflight[x.topic]) { title = t('loadingQ'); pending = true; }
      else { title = t('qFallback', { topic: tp.name, n: String(x.id).replace(/^.*-/, '') }); pending = true; }
      meta.push(tp.name, App.LEVELS[x.level]);
      // flashcards of today's due questions; #/flash/due/<id> is meant to open that card first (see report)
      href = '#/flash/due/' + encodeURIComponent(x.id);
    } else if (x.kind === 'algo') {
      title = x.title;
      meta.push(DIFFS.indexOf(x.difficulty) >= 0 ? t('diff.' + x.difficulty) : '', x.pattern);
    } else if (x.kind === 'lesson') {
      title = x.title;
      meta.push(x.track ? App.topic(x.track).name : '', App.LEVELS[x.level], x.minutes ? t('minutes', { n: x.minutes }) : '');
    } else if (x.kind === 'exercise') {
      title = t('exercise', { n: x.ex, title: plain(x.title) });
      meta.push(x.track ? App.topic(x.track).name : '', t('exerciseMeta'));
    } else if (x.kind === 'lab') {
      title = x.title;
      meta.push(LAB_CATS.indexOf(x.category) >= 0 ? t('cat.' + x.category) : '', App.LEVELS[x.level]);
    } else {
      title = x.title || x.id;
      meta.push(App.LEVELS[x.level]);
    }
    const late = x.late || 0;
    const when = late ? t(late === 1 ? 'late1' : 'late', { n: late }) : t('today');
    const cls = late >= 7 ? 'bad' : late >= 1 ? 'warn' : '';
    return '<li><a class="rv-row" href="' + esc(href) + '" data-id="' + esc(x.id) + '">' +
      '<span class="rv-ico" aria-hidden="true">' + esc(icon) + '</span>' +
      '<span class="rv-main"><span class="rv-title' + (pending ? ' rv-pending' : '') + '"' + (lang ? ' lang="en"' : '') + '>' +
        esc(plain(title) || x.id) + '</span>' +
        '<span class="rv-meta">' + esc(meta.filter(Boolean).join(' · ')) + '</span></span>' +
      '<span class="badge rv-late' + (cls ? ' ' + cls : '') + '">' + esc(when) + '</span>' +
      '<span class="rv-go" aria-hidden="true">›</span></a></li>';
  }

  function rowsHtml(k) {
    const list = G[k] || [], full = k === 'question' ? fullQuestions() : null;
    return list.slice(0, shown[k] || PAGE).map(x => rowHtml(x, full)).join('');
  }

  function moreHtml(k) {
    const rest = (G[k] || []).length - (shown[k] || PAGE);
    return rest > 0 ? '<button type="button" class="btn sm rv-more" data-more="' + k + '">' + esc(t('more', { n: rest })) + '</button>' : '';
  }

  /** Question rows on screen without text whose topic file is not loaded yet (and not requested in this visit). */
  function missingTopics() {
    const full = fullQuestions(), out = [];
    (G.question || []).slice(0, shown.question || PAGE).forEach(x => {
      if (x.q || full.has(x.id) || !x.topic || tried[x.topic] || out.indexOf(x.topic) >= 0) return;
      if (!App.hasTopics([x.topic])) out.push(x.topic);
    });
    return out;
  }

  /** Marks those topics as requested + in flight (their rows then say "loading") and returns them. */
  function claimMissing() {
    if (!autoLoad) return [];
    const topics = missingTopics();
    topics.forEach(tp => { tried[tp] = true; inflight[tp] = true; });
    return topics;
  }

  /** Loads only those topics' q:<file> groups (not the whole bank), then re-renders the question rows. */
  function fetchTopics(topics) {
    if (!topics.length) return;
    const g = gen;
    const done = () => {
      if (g !== gen || !rootEl) return;   // left the page or re-rendered meanwhile
      topics.forEach(tp => { delete inflight[tp]; });
      refreshList('question');
    };
    App.needTopics(topics).then(done, done);
  }

  /** Re-render one section's rows (+ its "show more" button), keeping keyboard focus on the same row. */
  function refreshList(k) {
    const ul = rootEl && rootEl.querySelector('[data-list="' + k + '"]');
    if (!ul) return;
    const act = document.activeElement;
    const focusId = act && ul.contains(act) ? act.getAttribute('data-id') : null;
    ul.innerHTML = rowsHtml(k);
    const sec = ul.closest('.rv-sec');
    const old = sec && sec.querySelector('[data-more]');
    if (old) old.remove();
    ul.insertAdjacentHTML('afterend', moreHtml(k));
    if (focusId) {
      const a = Array.prototype.find.call(ul.querySelectorAll('[data-id]'), el => el.getAttribute('data-id') === focusId);
      if (a) a.focus();
    }
  }

  // ---------- blocks ----------
  function headHtml() {
    return '<div class="page-head"><div><h1>🔁 ' + esc(t('title')) + '</h1><p>' + esc(t('subtitle')) + '</p></div></div>';
  }

  function summaryHtml(list, sc) {
    const late = list.filter(x => x.late > 0).length, qn = G.question.length;
    const cta = '<a class="btn primary lg rv-start" data-rv-start href="' + esc(qn ? '#/flash/due' : list[0].href) + '">▶ ' +
      esc(qn ? t('start', { n: qn }) : t('startFirst')) + ' <kbd>N</kbd></a>';
    const chips = KINDS.filter(([k]) => G[k].length).map(([k, icon]) => '<button type="button" class="chip" data-jump="' + k + '">' +
      '<span aria-hidden="true">' + icon + '</span> ' + esc(t('kind.' + k)) + ' <b>' + G[k].length + '</b></button>').join('');
    return '<section class="card rv-sum" aria-labelledby="rv-sum-h">' +
      '<div class="rv-sum-top">' +
        '<p class="rv-total" id="rv-sum-h"><b class="rv-total-n">' + list.length + '</b> <span>' + esc(t(list.length === 1 ? 'total1' : 'total')) + '</span></p>' +
        '<div class="rv-cta">' + cta + '</div>' +
      '</div>' +
      '<p class="small muted rv-split">' + esc(t('split', { late, today: list.length - late })) + '</p>' +
      '<div class="chips rv-kinds" role="group" aria-label="' + esc(t('jumpAria')) + '">' + chips + '</div>' +
      (sc.week ? '<p class="small muted rv-forecast">' + esc(t('forecast', { a: sc.tomorrow, b: sc.week })) + '</p>' : '') +
    '</section>';
  }

  function sectionHtml(k, icon) {
    const list = G[k];
    const action = k === 'question'
      ? '<a class="btn sm" href="#/flash/due">🃏 ' + esc(t('flip', { n: list.length })) + '</a>'
      : '<a class="btn sm" href="' + esc(list[0].href || '#/') + '">' + esc(t('openFirst')) + ' →</a>';
    const lazy = k === 'question' && !autoLoad && missingTopics().length
      ? '<p class="small muted rv-hint">' + esc(t('saveDataHint')) + ' <button type="button" class="btn sm" data-load-texts>' + esc(t('loadTexts')) + '</button></p>' : '';
    return '<section class="card rv-sec" id="rv-sec-' + k + '" aria-labelledby="rv-h-' + k + '">' +
      '<div class="rv-sec-head"><h2 id="rv-h-' + k + '" tabindex="-1"><span aria-hidden="true">' + icon + '</span> ' +
        esc(t('kind.' + k)) + ' <span class="badge">' + list.length + '</span></h2>' + action + '</div>' +
      '<p class="small muted rv-hint">' + esc(t('hint.' + k)) + '</p>' + lazy +
      '<ul class="rv-list" data-list="' + k + '">' + rowsHtml(k) + '</ul>' + moreHtml(k) +
    '</section>';
  }

  function emptyHtml(sc) {
    const fresh = !Object.keys(App.store.data.progress || {}).length;
    const rated = (App.store.day() || {}).review || 0;
    const text = fresh ? t('newText')
      : (rated ? t('doneToday', { n: rated }) + ' ' : '') +
        (sc.next ? t('emptyNext', { date: dayLabel(sc.nextTs, sc.next), n: sc.nextN }) : t('emptyNone'));
    return '<section class="card rv-empty" aria-labelledby="rv-empty-h">' +
      '<div class="rv-empty-ico" aria-hidden="true">' + (fresh ? '🗓️' : '🎉') + '</div>' +
      '<h2 id="rv-empty-h">' + esc(t(fresh ? 'newTitle' : 'emptyTitle')) + '</h2>' +
      '<p class="muted">' + esc(text) + '</p>' +
      '<div class="rv-next">' +
        '<a class="btn primary" href="#/path">🗺️ ' + esc(t('next.path')) + '</a>' +
        '<a class="btn" href="#/bank">📚 ' + esc(t('next.bank')) + '</a>' +
        '<a class="btn" href="#/quiz">✅ ' + esc(t('next.quiz')) + '</a>' +
      '</div></section>';
  }

  function othersHtml(sc) {
    const rows = [];
    if (sc.drill) rows.push(['#/speak', '🗣️', t('others.drill', { n: sc.drill })]);
    if (sc.toeic) rows.push(['#/toeic', '🎤', t('others.toeic', { n: sc.toeic })]);
    if (!rows.length) return '';
    return '<section class="card rv-sec rv-others" aria-labelledby="rv-h-others">' +
      '<div class="rv-sec-head"><h2 id="rv-h-others">' + esc(t('othersTitle')) + '</h2></div>' +
      '<p class="small muted rv-hint">' + esc(t('othersHint')) + '</p>' +
      '<ul class="rv-list">' + rows.map(r => '<li><a class="rv-row" href="' + r[0] + '"><span class="rv-ico" aria-hidden="true">' + r[1] + '</span>' +
        '<span class="rv-main"><span class="rv-title">' + esc(r[2]) + '</span></span><span class="rv-go" aria-hidden="true">›</span></a></li>').join('') +
      '</ul></section>';
  }

  function render(root) {
    rootEl = root;
    gen++;
    shown = {}; tried = {}; inflight = {};
    autoLoad = !saveData();
    // without the light index App.dueItems() sees no questions/lessons: do not claim "nothing due"
    if (!window.DATA_INDEX && !App.hasData(['index'])) {
      root.innerHTML = headHtml() + '<section class="card rv-empty" role="alert"><p class="muted">' + esc(t('noIndex')) + '</p>' +
        '<div class="rv-next"><button type="button" class="btn primary" data-route-retry>↻ ' + esc(t('retry')) + '</button></div></section>';
      return;
    }
    const list = dueList(), sc = schedule();
    G = {};
    KINDS.forEach(([k]) => { G[k] = []; });
    list.forEach(x => G[SECTION[x.kind] || 'other'].push(x));
    const want = claimMissing();
    root.innerHTML = headHtml() +
      (list.length ? summaryHtml(list, sc) + KINDS.filter(([k]) => G[k].length).map(([k, icon]) => sectionHtml(k, icon)).join('') : emptyHtml(sc)) +
      othersHtml(sc);
    fetchTopics(want);
    if (App.review && App.review.refresh) App.review.refresh();   // keep the nav badge in step with this list
  }

  function onClick(e) {
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      const sec = rootEl.querySelector('#rv-sec-' + jump.dataset.jump);
      if (!sec) return;
      const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      sec.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
      const h = sec.querySelector('h2');
      if (h) h.focus({ preventScroll: true });
      return;
    }
    const more = e.target.closest('[data-more]');
    if (more) {
      const k = more.dataset.more, first = (shown[k] || PAGE);
      shown[k] = first + PAGE;
      const want = k === 'question' ? claimMissing() : [];
      refreshList(k);
      fetchTopics(want);
      // the button is gone: move focus to the first new row instead of losing it to <body>
      const ul = rootEl.querySelector('[data-list="' + k + '"]');
      const next = ul && ul.children[first] && ul.children[first].querySelector('a');
      if (next) next.focus();
      return;
    }
    const load = e.target.closest('[data-load-texts]');
    if (load) {
      autoLoad = true;
      const p = load.closest('p');
      if (p) p.remove();
      const want = claimMissing();
      refreshList('question');
      fetchTopics(want);
    }
  }

  App.registerView('review', {
    get title() { return t('title'); },
    render(root) {
      render(root);
      root.addEventListener('click', onClick);
      const offKey = App.onKey(e => {
        if (e.key !== 'n' && e.key !== 'N') return;
        const a = rootEl && rootEl.querySelector('[data-rv-start]');
        if (a) { e.preventDefault(); a.click(); }
      });
      return () => {
        gen++;   // drop question loads still in flight
        offKey();
        root.removeEventListener('click', onClick);
        rootEl = null;
      };
    },
  });
})();
