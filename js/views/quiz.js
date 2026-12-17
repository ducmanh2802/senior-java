/* View "quiz" — owner: task T10. Contract: see AGENTS.md "Views". */
(function () {
  'use strict';

App.i18n.add({
  vi: {
    'quiz.title': 'Trắc nghiệm',
    'quiz.subtitle': 'Chọn chủ đề và số câu, trả lời 4 lựa chọn rồi xem giải thích ngay.',
    'quiz.topicTitle': 'Chủ đề',
    'quiz.topicHint': 'Bỏ chọn tất cả = làm toàn bộ câu trắc nghiệm (trừ câu luyện chứng chỉ Claude).',
    'quiz.certNote': 'Câu luyện chứng chỉ Claude nằm ở <a href="#/exam/claude">#/exam</a> (hoặc chọn chip Claude ở trên).',
    'quiz.topicNone': 'Chưa có câu trắc nghiệm nào được thêm.',
    'quiz.topicAll': 'Tất cả',
    'quiz.countTitle': 'Số câu',
    'quiz.levelTitle': 'Độ khó',
    'quiz.countNone': 'Không có câu nào khớp chủ đề đã chọn.',
    'quiz.startBtn': 'Bắt đầu',
    'quiz.startDisabled': 'Bắt đầu',
    'quiz.available': 'câu khả dụng',
    'quiz.countLabel10': '10',
    'quiz.countLabel20': '20',
    'quiz.countLabel30': '30',
    'quiz.countLabelAll': 'Tất cả ({n})',
    'quiz.bestScore': 'Điểm cao nhất',
    'quiz.noHistory': 'Chưa có phiên trắc nghiệm nào. Hãy làm bài đầu tiên!',
    'quiz.historyTitle': 'Lịch sử gần đây',
    'quiz.resultTitle': 'Kết quả',
    'quiz.resultSubtitle': 'Bạn trả lời đúng {correct}/{total} câu trong {time}.',
    'quiz.resultScore': '{pct}%',
    'quiz.resultCorrect': '{correct}/{total} câu đúng · {time}',
    'quiz.resultActionsRetry': 'Làm lại các câu sai ({n})',
    'quiz.resultActionsNew': 'Bài mới',
    'quiz.resultActionsBank': 'Ngân hàng câu hỏi',
    'quiz.resultByTopic': 'Điểm theo chủ đề',
    'quiz.resultByTopicNone': 'Không có dữ liệu.',
    'quiz.resultWrongTitle': 'Các câu sai ({n})',
    'quiz.resultCorrectText': 'Chính xác!',
    'quiz.resultWrongText': 'Chưa đúng',
    'quiz.resultCorrectAnswer': 'Đáp án đúng:',
    'quiz.resultWrongAnswer': 'Đáp án đúng:',
    'quiz.resultReportBtn': '🚩 Báo sai',
    'quiz.quizNavNext': 'Câu tiếp theo',
    'quiz.quizNavResult': 'Xem kết quả',
    'quiz.quizNavHint': 'Nhấn 1–4 để chọn đáp án.',
    'quiz.quizWrongItem': '{i}. {q}',
    'quiz.quizScoreLabel': 'Điểm: <strong>{n}</strong>',
    'quiz.timerLabel': '{m}:{s}',
    'quiz.examTitle': '📝 Thi thử bấm giờ',
    'quiz.examText': 'Đề theo chủ đề (Java Core, Spring, System Design, DevOps & Cloud, chứng chỉ Claude): câu có trọng số, bấm giờ, đạt/trượt.',
    'quiz.examAll': 'Chọn đề thi',
    'quiz.examClaude': 'Chứng chỉ Claude (CCDV-F)',
    'quiz.advTitle': 'Tuỳ chọn nâng cao',
    'quiz.advTopics': 'Chọn từng chủ đề',
    'quiz.allTopics': 'Tất cả chủ đề',
    'quiz.nTopics': '{n} chủ đề',
    'quiz.anyLevel': 'Mọi độ khó',
    'quiz.sumCount': '{n} câu',
    'quiz.availableN': '{n} câu khả dụng',
  },
  en: {
    'quiz.title': 'Quiz',
    'quiz.subtitle': 'Select topics and number of questions, pick from 4 choices, then see explanations.',
    'quiz.topicTitle': 'Topics',
    'quiz.topicHint': 'Deselect all = take the full quiz (except Claude certification items).',
    'quiz.certNote': 'Claude certification practice lives in <a href="#/exam/claude">#/exam</a> (or pick the Claude chip above).',
    'quiz.topicNone': 'No quiz questions added yet.',
    'quiz.topicAll': 'All',
    'quiz.countTitle': 'Questions',
    'quiz.levelTitle': 'Difficulty',
    'quiz.countNone': 'No questions match the selected topics.',
    'quiz.startBtn': 'Start',
    'quiz.startDisabled': 'Start',
    'quiz.available': 'available',
    'quiz.countLabel10': '10',
    'quiz.countLabel20': '20',
    'quiz.countLabel30': '30',
    'quiz.countLabelAll': 'All ({n})',
    'quiz.bestScore': 'Best score',
    'quiz.noHistory': 'No quiz sessions yet. Take your first quiz!',
    'quiz.historyTitle': 'Recent history',
    'quiz.resultTitle': 'Results',
    'quiz.resultSubtitle': 'You answered {correct}/{total} correctly in {time}.',
    'quiz.resultScore': '{pct}%',
    'quiz.resultCorrect': '{correct}/{total} correct · {time}',
    'quiz.resultActionsRetry': 'Retry wrong answers ({n})',
    'quiz.resultActionsNew': 'New quiz',
    'quiz.resultActionsBank': 'Question bank',
    'quiz.resultByTopic': 'Score by topic',
    'quiz.resultByTopicNone': 'No data.',
    'quiz.resultWrongTitle': 'Wrong answers ({n})',
    'quiz.resultCorrectText': 'Correct!',
    'quiz.resultWrongText': 'Not correct',
    'quiz.resultCorrectAnswer': 'Correct answer:',
    'quiz.resultWrongAnswer': 'Correct answer:',
    'quiz.resultReportBtn': '🚩 Report error',
    'quiz.quizNavNext': 'Next question',
    'quiz.quizNavResult': 'Show results',
    'quiz.quizNavHint': 'Press 1–4 to select.',
    'quiz.quizWrongItem': '{i}. {q}',
    'quiz.quizScoreLabel': 'Score: <strong>{n}</strong>',
    'quiz.timerLabel': '{m}:{s}',
    'quiz.examTitle': '📝 Timed mock exams',
    'quiz.examText': 'Topic exams (Java Core, Spring, System Design, DevOps & Cloud, Claude certification): weighted questions, timer, pass/fail.',
    'quiz.examAll': 'Choose an exam',
    'quiz.examClaude': 'Claude certification (CCDV-F)',
    'quiz.advTitle': 'Advanced options',
    'quiz.advTopics': 'Pick individual topics',
    'quiz.allTopics': 'All topics',
    'quiz.nTopics': '{n} topics',
    'quiz.anyLevel': 'Any level',
    'quiz.sumCount': '{n} questions',
    'quiz.availableN': '{n} available',
  },
});

  const COUNTS = [10, 20, 30];

  // State của phiên trắc nghiệm.
  const Q = {
    phase: 'setup',        // setup | quiz | result
    topics: [],            // topic đã chọn (rỗng = tất cả)
    level: '',             // độ khó đã chọn ('' = tất cả; chỉ hiện khi câu có field level)
    count: 10,
    countAll: false,       // chip "Tất cả (n)": lấy hết pool, kể cả khi pool đổi theo chủ đề
    advOpen: false,        // <details> "Tuỳ chọn nâng cao" đang mở (nhớ trong phiên, vì setup render lại mỗi lần bấm chip)
    list: [],              // câu hỏi của phiên (options đã xáo trộn)
    idx: 0,
    answers: [],           // { q, picked, correct }
    correct: 0,
    seconds: 0,
    timer: null,
    startedAt: 0,
  };

  let rootEl = null;

  /** Render inline (bỏ <p> bao ngoài) cho các lựa chọn. */
  function mdInline(src) {
    return App.md(src).replace(/^<p>/, '').replace(/<\/p>$/, '');
  }

  /** mm:ss */
  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  /** Các topic có ít nhất 1 câu trắc nghiệm. */
  function topicsWithQuiz() {
    const counts = {};
    App.lite('quiz').forEach(q => { counts[q.topic] = (counts[q.topic] || 0) + 1; });
    return App.topics().filter(t => counts[t.id]).map(t => ({ id: t.id, name: t.name, icon: t.icon, group: t.group || '', n: counts[t.id] }));
  }

  // Quick picks on the setup screen: one chip per topic group of js/data/topics.js (toggles all its topics).
  // Certification-only topics stay out of the groups; they are picked one by one under "Tuỳ chọn nâng cao".
  const GROUP_ICON = { 'Java': '☕', 'Framework': '🌱', 'Fullstack': '🖥️', 'Architecture': '🏗️', 'Cloud & AI': '☁️', 'Soft skills': '🤝' };
  function topicGroups(topics) {
    const out = [];
    topics.forEach(t => {
      if (CERT_ONLY.indexOf(t.id) >= 0) return;
      let g = out.find(x => x.name === t.group);
      if (!g) out.push(g = { name: t.group, ids: [], n: 0 });
      g.ids.push(t.id);
      g.n += t.n;
    });
    return out;
  }
  /** 'true' | 'mixed' | 'false': how many topics of the group are selected. */
  function groupState(g) {
    const sel = g.ids.filter(id => Q.topics.indexOf(id) >= 0).length;
    return sel === g.ids.length ? 'true' : sel ? 'mixed' : 'false';
  }
  /** Số câu thật sự lấy: chip "Tất cả" = cả pool, còn lại không vượt quá pool. */
  function effCount(available) { return Q.countAll ? available : Math.min(Q.count, available); }
  /** "Tất cả chủ đề" / tên chủ đề / "3 chủ đề"; long = liệt kê tới 3 tên (summary của <details>). */
  function topicSummary(long) {
    if (!Q.topics.length) return App.t('quiz.allTopics');
    const names = Q.topics.map(id => (App.topic(id) || {}).name || id);
    if (names.length === 1 || (long && names.length <= 3)) return names.join(', ');
    return App.t('quiz.nTopics', { n: names.length });
  }
  function levelSummary() {
    return Q.level && levelsInPool()[Q.level] ? (App.LEVELS[Q.level] || Q.level) : App.t('quiz.anyLevel');
  }

  /** Danh sách câu hỏi theo lựa chọn topic hiện tại. */
  // The setup screen reads the light index ({id, topic}); startQuiz awaits the full 'quiz' group, after which
  // App.lite('quiz') returns the full objects (docs/PERFORMANCE.md).
  // Certification-only topics (js/data/exams.js): ~40% of all quiz items, so "all topics" leaves them out to keep
  // the Java topics visible. They stay selectable as a chip and #/exam keeps using them.
  const CERT_ONLY = ['claude'];
  function topicPool() {
    const all = App.lite('quiz');
    if (!Q.topics.length) return all.filter(q => CERT_ONLY.indexOf(q.topic) < 0);
    return all.filter(q => Q.topics.indexOf(q.topic) >= 0);
  }
  // Optional difficulty filter (quiz `level`, AGENTS.md section 4). The light index carries `level` when an item has
  // one ([id, topic, level]), so the chips show on the setup screen before the quiz group loads; they appear only
  // when some item of the chosen topics has a level.
  const QUIZ_LEVELS = ['mid', 'senior', 'lead'];
  function levelsInPool() {
    const seen = {};
    topicPool().forEach(q => { if (QUIZ_LEVELS.indexOf(q.level) >= 0) seen[q.level] = (seen[q.level] || 0) + 1; });
    return seen;
  }
  function pool() {
    const list = topicPool();
    if (!Q.level || !levelsInPool()[Q.level]) return list;
    return list.filter(q => q.level === Q.level);
  }
  function levelChips() {
    const seen = levelsInPool();
    if (!Object.keys(seen).length) return '';
    const cur = seen[Q.level] ? Q.level : '';
    const chip = (v, label, n) => '<button type="button" class="chip' + (cur === v ? ' active' : '') + '" data-qlevel="' + v + '" aria-pressed="' + (cur === v) + '">' +
      App.esc(label) + (n != null ? ' <span class="badge">' + n + '</span>' : '') + '</button>';
    return '<div class="quiz-field"><p class="quiz-label" id="quizLevelL">' + App.t('quiz.levelTitle') + '</p>' +
      '<div class="chips" role="group" aria-labelledby="quizLevelL">' + chip('', App.t('quiz.topicAll')) +
      QUIZ_LEVELS.filter(l => seen[l]).map(l => chip(l, App.LEVELS[l] || l, seen[l])).join('') + '</div></div>';
  }

  /** Chuẩn bị câu hỏi: xáo trộn options và nhớ index đáp án đúng (multi: mảng index, tăng dần). */
  function prepare(q) {
    const ans = Array.isArray(q.answer) ? q.answer : [q.answer];
    const opts = q.options.map((text, i) => ({ text: text, correct: ans.indexOf(i) >= 0 }));
    const shuffled = App.quizKeepOrder(q) ? opts : App.shuffle(opts);   // letter references in q/explain/options: keep authored order
    const idx = shuffled.map((o, i) => (o.correct ? i : -1)).filter(i => i >= 0);
    return {
      q: q,
      options: shuffled.map(o => o.text),
      multi: q.multi === true,
      answers: idx,
      answer: idx[0],
    };
  }

  /** Câu multi: các lựa chọn đang tick (chưa xác nhận). */
  let pending = [];
  const isRight = (item, i) => item.answers.indexOf(i) >= 0;

  /** Điểm cao nhất gần đây. */
  function bestScore() {
    const hist = App.store.data.quizHistory || [];
    if (!hist.length) return null;
    return hist.reduce((best, h) => {
      const pct = h.total ? Math.round((h.correct / h.total) * 100) : 0;
      return pct > best.pct ? { pct: pct, at: h.at, total: h.total, correct: h.correct } : best;
    }, { pct: -1, at: 0 });
  }

  /** Lịch sử 5 phiên gần nhất. */
  function recentHistory() {
    return (App.store.data.quizHistory || []).slice(0, 5);
  }

  /** Chips chọn từng topic (bỏ chọn hết = tất cả topic có câu, trừ chứng chỉ). */
  function topicChips(topics) {
    const chips = topics.map(t =>
      '<button type="button" class="chip' + (Q.topics.indexOf(t.id) >= 0 ? ' active' : '') + '" data-topic="' + App.esc(t.id) + '" aria-pressed="' + (Q.topics.indexOf(t.id) >= 0) + '">' +
      App.esc((t.icon ? t.icon + ' ' : '') + t.name) + ' <span class="badge">' + t.n + '</span></button>').join('');
    return '<div class="chips" role="group" aria-labelledby="quizTopicsL2">' + chips + '</div>';
  }

  /** Quick picks: "Tất cả" + one chip per topic group (one scrolling line on phones). */
  function groupChips(topics) {
    const all = App.lite('quiz').filter(q => CERT_ONLY.indexOf(q.topic) < 0).length;
    const chips = topicGroups(topics).map(g => {
      const st = groupState(g);
      return '<button type="button" class="chip' + (st === 'true' ? ' active' : st === 'mixed' ? ' is-mixed' : '') + '" data-qgroup="' + App.esc(g.name) + '" aria-pressed="' + st + '">' +
        App.esc((GROUP_ICON[g.name] ? GROUP_ICON[g.name] + ' ' : '') + g.name) + ' <span class="badge">' + g.n + '</span></button>';
    }).join('');
    return '<div class="quiz-field"><p class="quiz-label" id="quizTopicsL">' + App.t('quiz.topicTitle') + '</p>' +
      '<div class="chips quiz-xrow" role="group" aria-labelledby="quizTopicsL" data-xscroll="groups">' +
        '<button type="button" class="chip' + (Q.topics.length ? '' : ' active') + '" data-qall="1" aria-pressed="' + !Q.topics.length + '">' +
          App.t('quiz.topicAll') + ' <span class="badge">' + all + '</span></button>' + chips +
      '</div></div>';
  }

  /** Chips chọn số câu (giới hạn theo số câu hiện có). */
  function countChips(available) {
    const all = Q.countAll || Q.count >= available;
    const chips = COUNTS.filter(n => n < available).map(n => {
      const on = !all && Q.count === n;
      return '<button type="button" class="chip' + (on ? ' active' : '') + '" data-count="' + n + '" aria-pressed="' + on + '">' + n + '</button>';
    }).join('') +
      '<button type="button" class="chip' + (all ? ' active' : '') + '" data-count="all" aria-pressed="' + all + '">' + App.t('quiz.countLabelAll', { n: available }) + '</button>';
    return '<div class="quiz-field"><p class="quiz-label" id="quizCountL">' + App.t('quiz.countTitle') + '</p>' +
      '<div class="chips" role="group" aria-labelledby="quizCountL">' + chips + '</div></div>';
  }

  /** Màn thiết lập: chủ đề nhanh + số câu, "Tuỳ chọn nâng cao" (từng chủ đề, độ khó), thanh Bắt đầu dính đáy. */
  function setupHtml() {
    const topics = topicsWithQuiz();
    const available = pool().length;
    const n = effCount(available);
    const best = bestScore();
    const hist = recentHistory();
    const histRows = hist.map(h => {
      const pct = h.total ? Math.round((h.correct / h.total) * 100) : 0;
      return '<li><span class="badge ' + (pct >= 70 ? 'ok' : pct >= 40 ? 'warn' : 'bad') + '">' +
        h.correct + '/' + h.total + '</span> <span class="small muted">' + App.esc(App.fmtDate(h.at)) +
        ' · ' + h.seconds + 's</span></li>';
    }).join('');
    const hasLevels = Object.keys(levelsInPool()).length > 0;
    const advSum = topicSummary(true) + (hasLevels ? ' · ' + levelSummary() : '');
    // bar: the level only once one is picked ("Mọi độ khó" is the default and would push the line past 360px)
    const barSum = App.t('quiz.sumCount', { n: n }) + ' · ' + topicSummary(false) + (Q.level && levelsInPool()[Q.level] ? ' · ' + levelSummary() : '');

    return '<div class="page-head quiz-page-head"><div><h1>' + App.t('quiz.title') + '</h1>' +
      '<p>' + App.t('quiz.subtitle') + '</p></div></div>' +
      '<div class="quiz-setup-wrap">' +
        '<section class="card quiz-setup" aria-label="' + App.esc(App.t('quiz.title')) + '">' +
          (topics.length ? groupChips(topics) : '<p class="muted small">' + App.t('quiz.topicNone') + '</p>') +
          (available ? countChips(available) : '') +
          (topics.length ? '<details class="quiz-adv"' + (Q.advOpen ? ' open' : '') + '>' +
            '<summary><span class="quiz-adv-title">' + App.t('quiz.advTitle') + '</span>' +
              '<span class="quiz-adv-sum">' + App.esc(advSum) + '</span></summary>' +
            '<div class="quiz-adv-body">' +
              '<div class="quiz-field"><p class="quiz-label" id="quizTopicsL2">' + App.t('quiz.advTopics') + '</p>' +
                '<p class="small muted quiz-hint">' + App.t('quiz.topicHint') + '</p>' + topicChips(topics) +
                (!Q.topics.length && App.lite('quiz').some(q => CERT_ONLY.indexOf(q.topic) >= 0)
                  ? '<p class="small muted quiz-cert-note">' + App.t('quiz.certNote') + '</p>' : '') +
              '</div>' +
              levelChips() +
            '</div>' +
          '</details>' : '') +
        '</section>' +
        '<div class="quiz-startbar">' +
          '<div class="quiz-startbar-info">' +
            '<strong class="quiz-startbar-sum">' + App.esc(barSum) + '</strong>' +
            (available ? '<span class="quiz-startbar-sub">' + App.t('quiz.availableN', { n: available }) + '</span>'
              : '<span class="quiz-startbar-sub quiz-startbar-warn" role="status">' + App.t('quiz.countNone') + '</span>') +
          '</div>' +
          '<button type="button" class="btn primary quiz-startbar-btn" id="quizStart" aria-keyshortcuts="Enter"' + (available ? '' : ' disabled') + '>' +
            App.t('quiz.startBtn') + ' <kbd aria-hidden="true">Enter</kbd></button>' +
        '</div>' +
      '</div>' +
      '<section class="card quiz-exam-cta"><h3>' + App.t('quiz.examTitle') + '</h3>' +
        '<p class="small muted">' + App.t('quiz.examText') + '</p>' +
        '<div class="row"><a class="btn primary" href="#/exam">' + App.t('quiz.examAll') + '</a> ' +
        (App.lite('quiz').some(q => q.topic === 'claude') ? '<a class="btn" href="#/exam/claude">' + App.t('quiz.examClaude') + '</a>' : '') + '</div></section>' +
      '<section class="card quiz-history">' +
        '<h3>' + App.t('quiz.bestScore') + (best && best.pct >= 0 ? ': ' + best.pct + '% (' + best.correct + '/' + best.total + ')' : '') + '</h3>' +
        (histRows ? '<ul class="quiz-hist">' + histRows + '</ul>' : '<p class="muted small">' + App.t('quiz.noHistory') + '</p>') +
      '</section>';
  }

  /** Header của phiên: tiến độ, điểm, đồng hồ. */
  function quizHeader() {
    const total = Q.list.length || 1;
    const pct = Math.round((Q.idx / total) * 100);
    return '<div class="card quiz-head">' +
      '<div class="quiz-head-top">' +
        '<span class="quiz-count">' + (Q.idx + 1) + ' / ' + Q.list.length + '</span>' +
        '<span class="quiz-score">Điểm: <strong>' + Q.correct + '</strong></span>' +
        '<span class="quiz-timer" id="quizTimer">' + fmtTime(Q.seconds) + '</span>' +
      '</div>' +
      '<div class="progress"><i class="accent" style="width:' + pct + '%"></i></div>' +
    '</div>';
  }

  /** Màn hình làm bài: một câu mỗi lần. */
  function questionHtml() {
    const item = Q.list[Q.idx];
    if (!item) return '';
    const answered = Q.answers[Q.idx];
    const picked = answered ? answered.picks : pending;
    const opts = item.options.map((text, i) => {
      let cls = '';
      if (answered) {
        if (isRight(item, i)) cls = ' correct';
        else if (picked.indexOf(i) >= 0) cls = ' wrong';
      } else if (item.multi && picked.indexOf(i) >= 0) cls = ' picked';
      return '<li><button type="button" class="quiz-opt' + cls + '" data-opt="' + i + '"' +
        (answered ? ' disabled' : '') + (item.multi ? ' aria-pressed="' + (picked.indexOf(i) >= 0) + '"' : '') + '>' +
        '<span class="quiz-opt-key">' + (item.multi ? (picked.indexOf(i) >= 0 ? '☑' : '☐') : 'ABCDEF'[i]) + '</span>' +
        '<span class="quiz-opt-text">' + mdInline(text) + '</span>' +
        (answered && isRight(item, i) ? '<span class="badge ok">Đúng</span>' : '') +
        (answered && picked.indexOf(i) >= 0 && !isRight(item, i) ? '<span class="badge bad">Sai</span>' : '') +
        '</button></li>';
    }).join('');

    return quizHeader() +
      '<section class="card quiz-q">' +
        '<div class="md quiz-q-text"' + (item.q.lang === 'en' ? ' lang="en"' : '') + '>' + App.md(item.q.q) + '</div>' +
        (answered ? '<div class="quiz-feedback ' + (answered.correct ? 'quiz-feedback-ok' : 'quiz-feedback-bad') + '" role="alert" aria-live="polite">' +
          '<span class="quiz-feedback-mark">' + (answered.correct ? '✓' : '✗') + '</span>' +
          '<strong>' + (answered.correct ? 'Chính xác!' : 'Chưa đúng') + '</strong>' +
          '</div>' : '') +
        (item.multi && !answered ? '<p class="small"><span class="badge warn">Chọn ' + item.answers.length + ' đáp án</span></p>' : '') +
        '<ul class="quiz-opts">' + opts + '</ul>' +
        (item.multi && !answered ? '<button type="button" class="btn" id="quizConfirm"' + (pending.length === item.answers.length ? '' : ' disabled') + '>Xác nhận <kbd>Enter</kbd></button>' : '') +
        (answered ? '<div class="quiz-explain">' +
          '<h4>' + (answered.correct ? 'Chính xác!' : 'Chưa đúng') + '</h4>' +
          '<div class="md">' + App.md(item.q.explain) + '</div>' +
          '<div class="quiz-report"><a class="btn sm" target="_blank" rel="noopener noreferrer" href="' +
          App.esc('https://github.com/ducmanh2802/senior-java/issues/new?title=' + encodeURIComponent('Sai nội dung: ' + item.q.id) + '&body=' + encodeURIComponent('ID: ' + item.q.id + '\nTrang: ' + location.href + '\n\nSai ở đâu / nên sửa thế nào:\n') + '&labels=content') +
          '">🚩 Báo sai</a></div>' +
          '<div class="row quiz-nav">' +
            '<button type="button" class="btn primary" id="quizNext">' +
              (Q.idx + 1 >= Q.list.length ? 'Xem kết quả' : 'Câu tiếp theo') + ' <kbd>Enter</kbd></button>' +
          '</div>' +
        '</div>' : '<div class="quiz-nav"><span class="small muted">Nhấn <kbd>1</kbd>–<kbd>4</kbd> để chọn đáp án.</span></div>') +
      '</section>';
  }

  /** Bảng điểm theo topic. */
  function topicScores() {
    const map = {};
    Q.answers.forEach(a => {
      const t = a.q.topic;
      if (!map[t]) map[t] = { total: 0, correct: 0 };
      map[t].total += 1;
      if (a.correct) map[t].correct += 1;
    });
    return Object.keys(map).map(id => {
      const m = map[id];
      const t = App.topic(id);
      return { id: id, name: (t.icon ? t.icon + ' ' : '') + t.name, correct: m.correct, total: m.total };
    }).sort((a, b) => (b.correct / b.total) - (a.correct / a.total));
  }

  /** Màn kết quả. */
  function resultHtml() {
    const total = Q.list.length;
    const pct = total ? Math.round((Q.correct / total) * 100) : 0;
    const wrong = Q.answers.filter(a => !a.correct);
    const rows = topicScores().map(t => {
      const p = t.total ? Math.round((t.correct / t.total) * 100) : 0;
      const cls = p >= 70 ? 'ok' : p >= 40 ? 'warn' : 'bad';
      return '<div class="quiz-bar-row">' +
        '<span class="quiz-bar-label">' + App.esc(t.name) + '</span>' +
        '<span class="progress"><i class="' + cls + '" style="width:' + p + '%"></i></span>' +
        '<span class="quiz-bar-val">' + t.correct + '/' + t.total + '</span>' +
      '</div>';
    }).join('');

    const wrongHtml = wrong.map((a, i) => {
      const item = Q.list.filter(x => x.q.id === a.q.id)[0] || null;
      const ansText = item ? item.answers.map(i => item.options[i]).join(' · ') : '';
      const topicId = item ? item.q.topic : a.q.topic;
      const t = App.topic(topicId);
      const topicLabel = t ? (t.icon ? t.icon + ' ' : '') + t.name : topicId;
      // Lessons of the same track (or tags) from App.lite('lessons')
      const lessonChips = (App.lite('lessons') || []).filter(l =>
        l.track === topicId || (l.tags || []).indexOf(topicId) >= 0
      ).map(l => '<a class="chip" href="#/learn/' + App.esc(l.id) + '">' +
        '📘 Học: ' + App.esc(l.title) + '</a>');
      const bankChip = '<a class="chip" href="#/bank/' + App.esc(topicId) + '">' +
        '📚 ' + App.esc(topicLabel) + ' (câu hỏi)</a>';
      return '<details class="card quiz-wrong-item">' +
        '<summary><span class="quiz-wrong-q">' + (i + 1) + '. ' + App.esc(a.q.q) + '</span></summary>' +
        '<div class="quiz-wrong-body">' +
          '<p class="small"><strong>Đáp án đúng:</strong> ' + App.esc(ansText) + '</p>' +
          '<div class="md">' + App.md(a.q.explain) + '</div>' +
          '<div class="quiz-wrong-links">' +
            '<span class="chips">' + bankChip + lessonChips.join('') + '</span>' +
          '</div>' +
          '<div class="quiz-report"><a class="btn sm" target="_blank" rel="noopener noreferrer" href="' +
          App.esc('https://github.com/ducmanh2802/senior-java/issues/new?title=' + encodeURIComponent('Sai nội dung: ' + a.q.id) + '&body=' + encodeURIComponent('ID: ' + a.q.id + '\nTrang: ' + location.href + '\n\nSai ở đâu / nên sửa thế nào:\n') + '&labels=content') +
          '">🚩 Báo sai</a></div>' +
        '</div>' +
      '</details>';
    }).join('');

    return '<div class="page-head"><div><h1>Kết quả</h1>' +
      '<p>Bạn trả lời đúng ' + Q.correct + '/' + total + ' câu trong ' + fmtTime(Q.seconds) + '.</p></div></div>' +
      '<section class="card quiz-result-head">' +
        '<div class="quiz-result-score"><div class="num ' + (pct >= 70 ? 'ok' : pct >= 40 ? 'warn' : 'bad') + '">' + pct + '%</div>' +
        '<div class="lbl">' + Q.correct + '/' + total + ' câu đúng · ' + fmtTime(Q.seconds) + '</div></div>' +
        '<div class="quiz-result-actions">' +
          '<button type="button" class="btn primary" id="quizRetryWrong"' + (wrong.length ? '' : ' disabled') + '>' +
            App.t('quiz.resultActionsRetry', { n: wrong.length }) + '</button>' +
          '<button type="button" class="btn" id="quizNew">Bài mới</button>' +
          '<a class="btn ghost" href="#/bank">Ngân hàng câu hỏi</a>' +
        '</div>' +
      '</section>' +
      '<section class="card quiz-by-topic"><h3>Điểm theo chủ đề</h3>' + (rows || '<p class="muted small">' + App.t('quiz.resultByTopicNone') + '</p>') + '</section>' +
      (wrongHtml ? '<section class="quiz-wrong"><h3>Các câu sai (' + wrong.length + ')</h3>' + wrongHtml + '</section>' :
        '<section class="card"><div class="empty"><p>Không có câu nào sai. Tuyệt vời!</p></div></section>');
  }

  /** Bắt đầu phiên mới theo lựa chọn hiện tại. */
  let viewGen = 0;   // bumped on every render of the view: a start that resolves after the user left is dropped
  async function startQuiz(root) {
    if (!App.hasData(['quiz'])) {
      const gen = viewGen;
      const btn = document.getElementById('quizStart');
      if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = '…'; }
      App.need(['glossary']);   // term tooltips: not awaited, they re-index when the group arrives
      await App.need(['quiz']);
      if (gen !== viewGen || Q.phase !== 'setup') return;
    }
    const poolList = pool();
    if (!poolList.length) return;
    const list = App.shuffle(poolList).slice(0, effCount(poolList.length)).map(prepare);
    Q.list = list;
    Q.idx = 0;
    Q.answers = []; pending = [];
    Q.correct = 0;
    Q.seconds = 0;
    Q.startedAt = Date.now();
    Q.phase = 'quiz';
    startTimer();
    render(root);
  }

  /** Bắt đầu lại chỉ với các câu sai. */
  function retryWrong(root) {
    const wrongIds = Q.answers.filter(a => !a.correct).map(a => a.q.id);
    const list = App.quiz().filter(q => wrongIds.indexOf(q.id) >= 0).map(prepare);
    if (!list.length) return;
    Q.list = list;
    Q.idx = 0;
    Q.answers = []; pending = [];
    Q.correct = 0;
    Q.seconds = 0;
    Q.startedAt = Date.now();
    Q.phase = 'quiz';
    startTimer();
    render(root);
  }

  /** Đồng hồ đếm lên. */
  function startTimer() {
    stopTimer();
    Q.timer = setInterval(() => {
      Q.seconds = Math.floor((Date.now() - Q.startedAt) / 1000);
      const el = document.getElementById('quizTimer');
      if (el) el.textContent = fmtTime(Q.seconds);
    }, 1000);
  }

  /** Dừng đồng hồ. */
  function stopTimer() {
    if (Q.timer) { clearInterval(Q.timer); Q.timer = null; }
  }

  /** Chọn đáp án. */
  function pick(optIndex) {
    if (Q.phase !== 'quiz' || Q.answers[Q.idx]) return;
    const item = Q.list[Q.idx];
    if (!item || optIndex < 0 || optIndex >= item.options.length) return;
    if (item.multi) {                       // tick/bỏ tick, xác nhận khi đủ số đáp án
      const p = pending.indexOf(optIndex);
      if (p >= 0) pending.splice(p, 1); else if (pending.length < item.answers.length) pending.push(optIndex);
      render(rootEl);
      return;
    }
    record(item, [optIndex]);
  }

  /** Ghi nhận câu trả lời (mảng lựa chọn); chỉ đúng khi khớp toàn bộ đáp án. */
  function record(item, picks) {
    const sorted = picks.slice().sort((a, b) => a - b);
    const correct = sorted.length === item.answers.length && sorted.every((v, i) => v === item.answers[i]);
    Q.answers[Q.idx] = { q: item.q, picked: picks[0], picks: picks, correct: correct };
    if (correct) Q.correct += 1;
    pending = [];
    render(rootEl);
  }

  function confirmMulti() {
    const item = Q.list[Q.idx];
    if (item && item.multi && !Q.answers[Q.idx] && pending.length === item.answers.length) record(item, pending.slice());
  }

  /** Sang câu tiếp / xem kết quả. */
  function next() {
    if (Q.phase !== 'quiz') return;
    if (!Q.answers[Q.idx]) return;
    if (Q.idx + 1 >= Q.list.length) { finish(); return; }
    Q.idx += 1;
    render(rootEl);
  }

  /** Kết thúc phiên và lưu kết quả. */
  function finish() {
    stopTimer();
    Q.seconds = Math.floor((Date.now() - Q.startedAt) / 1000);
    const wrongIds = Q.answers.filter(a => !a.correct).map(a => a.q.id);
    const topics = {};
    Q.answers.forEach(a => { topics[a.q.topic] = (topics[a.q.topic] || 0) + 1; });
    App.store.addQuizResult({
      total: Q.list.length,
      correct: Q.correct,
      wrongIds: wrongIds,
      topics: topics,
      seconds: Q.seconds,
    });
    App.store.save();
    Q.phase = 'result';
    render(rootEl);
  }

  /** Render theo phase hiện tại. */
  function render(root) {
    rootEl = root;
    try {
      if (Q.phase === 'setup') root.innerHTML = setupHtml();
      else if (Q.phase === 'result') root.innerHTML = resultHtml();
      else root.innerHTML = questionHtml();
    } catch (e) {
      root.innerHTML = '<div class="card"><h2>Lỗi khi hiển thị câu hỏi</h2><p class="muted small">' + App.esc(String(e.message || e)) + '</p><button type="button" class="btn primary" id="quizReload">Tải lại trang</button></div>';
      const rb = document.getElementById('quizReload');
      if (rb) rb.addEventListener('click', () => location.reload());
      return;
    }
    bindEvents(root);
  }

  /** Setup re-renders on every chip: keep keyboard focus (when it came from the keyboard) and the horizontal
   *  scroll of the one-line chip row; after a mouse click focus is left on <body> so Enter starts the quiz. */
  function rerenderSetup(root) {
    const a = document.activeElement;
    let sel = null;
    if (a && root.contains(a)) {
      let kb = true;
      try { kb = a.matches(':focus-visible'); } catch (e) { /* old browser: always restore */ }
      if (kb) {
        if (a.id) sel = '#' + a.id;
        else for (const at of a.attributes) {
          if (/^data-(topic|qgroup|qall|count|qlevel)$/.test(at.name)) { sel = '[' + at.name + '="' + String(at.value).replace(/["\\]/g, '\\$&') + '"]'; break; }
        }
      }
    }
    const xs = {};
    root.querySelectorAll('[data-xscroll]').forEach(el => { xs[el.dataset.xscroll] = el.scrollLeft; });
    render(root);
    root.querySelectorAll('[data-xscroll]').forEach(el => { if (xs[el.dataset.xscroll]) el.scrollLeft = xs[el.dataset.xscroll]; });
    if (sel) { const el = root.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  }

  /** Gắn event theo phase. */
  function bindEvents(root) {
    if (Q.phase === 'setup') {
      const wrap = root.querySelector('.quiz-setup-wrap');
      if (wrap) wrap.addEventListener('click', e => {   // wrapper is rebuilt on every render: no listener pile-up
        const b = e.target.closest('[data-topic],[data-qgroup],[data-qall],[data-count],[data-qlevel]');
        if (!b || !wrap.contains(b)) return;
        if (b.dataset.topic !== undefined) {
          const i = Q.topics.indexOf(b.dataset.topic);
          if (i >= 0) Q.topics.splice(i, 1); else Q.topics.push(b.dataset.topic);
        } else if (b.dataset.qgroup !== undefined) {
          const g = topicGroups(topicsWithQuiz()).find(x => x.name === b.dataset.qgroup);
          if (!g) return;
          if (groupState(g) === 'true') Q.topics = Q.topics.filter(id => g.ids.indexOf(id) < 0);
          else g.ids.forEach(id => { if (Q.topics.indexOf(id) < 0) Q.topics.push(id); });
        } else if (b.dataset.qall !== undefined) {
          Q.topics = [];
        } else if (b.dataset.count !== undefined) {
          Q.countAll = b.dataset.count === 'all';
          if (!Q.countAll) Q.count = Number(b.dataset.count);
        } else {
          Q.level = b.dataset.qlevel;
        }
        rerenderSetup(root);
      });
      const adv = root.querySelector('.quiz-adv');
      if (adv) adv.addEventListener('toggle', () => { Q.advOpen = adv.open; });
      const start = document.getElementById('quizStart');
      if (start) start.addEventListener('click', () => startQuiz(root));
      return;
    }

    if (Q.phase === 'result') {
      const retry = document.getElementById('quizRetryWrong');
      if (retry) retry.addEventListener('click', () => retryWrong(root));
      const fresh = document.getElementById('quizNew');
      if (fresh) fresh.addEventListener('click', () => {
        Q.phase = 'setup';
        Q.list = [];
        Q.answers = []; pending = [];
        Q.correct = 0;
        Q.seconds = 0;
        render(root);
      });
      return;
    }

    root.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => {
      pick(Number(b.dataset.opt));
    }));
    const nxt = document.getElementById('quizNext');
    if (nxt) nxt.addEventListener('click', next);
    const conf = document.getElementById('quizConfirm');
    if (conf) conf.addEventListener('click', confirmMulti);
  }

  /** Phím tắt: Enter bắt đầu (màn thiết lập); 1–6 chọn đáp án, Enter xác nhận (multi) / sang câu tiếp. */
  function onKeyDown(e) {
    if (Q.phase === 'setup') {
      // Enter on a chip / link / summary keeps its native action; App.onKey already skips text fields
      if (e.key !== 'Enter' || e.isComposing || document.querySelector('dialog[open]')) return;
      if (e.target && e.target.closest && e.target.closest('button, a[href], summary, label, [role="button"]')) return;
      const start = document.getElementById('quizStart');
      if (start && !start.disabled) { e.preventDefault(); startQuiz(rootEl); }
      return;
    }
    if (Q.phase !== 'quiz') return;
    if (e.key >= '1' && e.key <= '6') {
      e.preventDefault();
      pick(Number(e.key) - 1);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!Q.answers[Q.idx]) confirmMulti(); else next();
    }
  }

  App.registerView('quiz', {
    get title() { return App.t('quiz.title'); },
    render(root, params) {
      stopTimer();
      Q.phase = 'setup';
      Q.list = [];
      Q.answers = []; pending = [];
      Q.correct = 0;
      Q.seconds = 0;
      Q.topics = [];
      if (params && params[0] && App.topics().some(x => x.id === params[0])) Q.topics = [params[0]];
      viewGen++;
      Q.count = 10;          // effCount() caps it at the pool size
      Q.countAll = false;
      render(root);
      const off = App.onKey(onKeyDown);
      return () => {
        off();
        stopTimer();
      };
    },
  });
})();
