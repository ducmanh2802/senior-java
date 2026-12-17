/* View "bank" — owner: task T09. Contract: see AGENTS.md "Views". */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'bank.title': 'Ngân hàng câu hỏi',
      'bank.subtitle': 'Lọc theo chủ đề, level, trạng thái; mở đáp án mẫu và tự đánh giá để lên lịch ôn SRS.',
      'bank.searchLabel': 'Tìm kiếm',
      'bank.searchPlaceholder': 'Từ khoá trong câu hỏi, đáp án, tag…',
      'bank.levelLabel': 'Level',
      'bank.allLevel': 'Mọi level',
      'bank.hideAnswerLabel': 'Ẩn đáp án cho tới khi tự trả lời',
      'bank.topicFilterAria': 'Lọc theo chủ đề',
      'bank.statusFilterAria': 'Lọc theo trạng thái',
      'bank.all': 'Tất cả', 'bank.due': 'Đến hạn ôn', 'bank.unseen': 'Chưa học', 'bank.unknown': 'Chưa biết', 'bank.review': 'Cần ôn', 'bank.known': 'Đã thuộc', 'bank.bookmarked': 'Đã đánh dấu',
      'bank.dueLabel': 'ôn lại:', 'bank.topicAll': 'Tất cả',
      'bank.bookmarkRemoveLabel': 'Bỏ đánh dấu câu hỏi', 'bank.bookmarkAddLabel': 'Đánh dấu câu hỏi',
      'bank.bookmarkRemoveTitle': 'Bỏ đánh dấu', 'bank.bookmarkAddTitle': 'Đánh dấu',
      'bank.practiceTitle': '✍️ Luyện trả lời', 'bank.answerLabel': 'Câu trả lời của bạn',
      'bank.answerPlaceholder': 'Trả lời bằng lời của bạn rồi nhờ AI chấm…',
      'bank.gradeAiBtn': '🤖 Chấm bằng AI', 'bank.micBtn': '🎤 Nói',
      'bank.micAria': 'Đọc câu trả lời bằng giọng nói', 'bank.micStopAria': 'Dừng ghi âm', 'bank.micStopLabel': 'Dừng',
      'bank.scoreHint': 'Điểm ≥ 4 → Đã thuộc · 3 → Cần ôn · ≤ 2 → Chưa biết',
      'bank.hiddenAnswerMsg': 'Đang bật chế độ ẩn đáp án — hãy tự trả lời trước khi xem.',
      'bank.revealBtn': 'Xem đáp án mẫu',
      'bank.followTitle': 'Interviewer có thể hỏi tiếp',
      'bank.selfAssessLabel': 'Tự đánh giá:',
      'bank.gradeKnown': 'Đã thuộc', 'bank.gradeReview': 'Cần ôn', 'bank.gradeUnknown': 'Chưa biết',
      'bank.expandAll': 'Mở tất cả', 'bank.collapseAll': 'Thu gọn tất cả',
      'bank.xLearn': '📘 Học bài này', 'bank.xPractice': '🧪 Luyện', 'bank.xAria': 'Bài học và bài luyện liên quan',
      'bank.kind.lesson': 'Bài học', 'bank.kind.lab': 'Lab', 'bank.kind.bug': 'Bug', 'bank.kind.project': 'Dự án',
      'bank.moreBtn': 'Xem thêm (', 'bank.moreRemaining': ' câu còn lại)',
      'bank.countDisplay': '{n} câu hỏi đang hiển thị',
      'bank.emptyTitle': 'Không có câu hỏi nào khớp bộ lọc hiện tại.',
      'bank.emptyHint': 'Thử bỏ bớt điều kiện lọc hoặc xem tất cả chủ đề.',
      'bank.noMicMsg': 'Không mở được micro.',
      'bank.aiWait': 'AI đang chấm…',
      'bank.hiddenAnswerTitle': 'Ẩn đáp án cho tới khi tự trả lời',
      'bank.coreFilter': '⭐ Câu lõi',
      'bank.new': 'Mới thêm', 'bank.newBadge': 'Mới', 'bank.newTitle': 'Thêm trong 14 ngày qua',
      'bank.coreBadge': '⭐ lõi',
      'bank.coreEmpty': 'Chưa có câu lõi',
    },
    en: {
      'bank.title': 'Question Bank',
      'bank.subtitle': 'Filter by topic, level, status; open model answers and self-rate to schedule SRS reviews.',
      'bank.searchLabel': 'Search',
      'bank.searchPlaceholder': 'Keywords in questions, answers, tags…',
      'bank.levelLabel': 'Level',
      'bank.allLevel': 'All levels',
      'bank.hideAnswerLabel': 'Hide answers until you respond',
      'bank.topicFilterAria': 'Filter by topic',
      'bank.statusFilterAria': 'Filter by status',
      'bank.all': 'All', 'bank.due': 'Due for review', 'bank.unseen': 'Not studied', 'bank.unknown': 'Don\'t know', 'bank.review': 'Review', 'bank.known': 'Known', 'bank.bookmarked': 'Bookmarked',
      'bank.coreFilter': '⭐ Core set',
      'bank.new': 'New', 'bank.newBadge': 'New', 'bank.newTitle': 'Added in the last 14 days',
      'bank.coreBadge': '⭐ core',
      'bank.coreEmpty': 'No core questions yet',
      'bank.dueLabel': 'review:', 'bank.topicAll': 'All',
      'bank.bookmarkRemoveLabel': 'Remove bookmark', 'bank.bookmarkAddLabel': 'Bookmark question',
      'bank.bookmarkRemoveTitle': 'Unbookmark', 'bank.bookmarkAddTitle': 'Bookmark',
      'bank.practiceTitle': '✍️ Practice your answer', 'bank.answerLabel': 'Your answer',
      'bank.answerPlaceholder': 'Answer in your own words, then ask AI to grade…',
      'bank.gradeAiBtn': '🤖 Grade with AI', 'bank.micBtn': '🎤 Speak',
      'bank.micAria': 'Speak your answer aloud', 'bank.micStopAria': 'Stop recording', 'bank.micStopLabel': 'Stop',
      'bank.scoreHint': 'Score ≥ 4 → Known · 3 → Review · ≤ 2 → Don\'t know',
      'bank.hiddenAnswerMsg': 'Hidden-answer mode is on — respond first before viewing.',
      'bank.revealBtn': 'Show model answer',
      'bank.followTitle': 'Interviewer may follow up',
      'bank.selfAssessLabel': 'Self-assess:',
      'bank.gradeKnown': 'Known', 'bank.gradeReview': 'Review', 'bank.gradeUnknown': 'Don\'t know',
      'bank.expandAll': 'Open all', 'bank.collapseAll': 'Collapse all',
      'bank.xLearn': '📘 Learn this', 'bank.xPractice': '🧪 Practice', 'bank.xAria': 'Related lessons and practice',
      'bank.kind.lesson': 'Lesson', 'bank.kind.lab': 'Lab', 'bank.kind.bug': 'Bug', 'bank.kind.project': 'Project',
      'bank.moreBtn': 'Show more (', 'bank.moreRemaining': ' remaining)',
      'bank.countDisplay': '{n} questions shown',
      'bank.emptyTitle': 'No questions match the current filter.',
      'bank.emptyHint': 'Try removing some filter conditions or view all topics.',
      'bank.noMicMsg': 'Could not open microphone.',
      'bank.aiWait': 'AI is grading…',
      'bank.hiddenAnswerTitle': 'Hide answers until you respond',
    },
  });


  const PAGE_SIZE = 150;
  const DEBOUNCE_MS = 150;
  const FILTER_KEY = 'sjp.bank.filters';  // lưu bộ lọc vào localStorage để giữ khi reload/quay lại trang

  const STATUS_CHIPS = [
    { id: 'all', label: 'all' },
    { id: 'due', label: 'due' },
    { id: 'unseen', label: 'unseen' },
    { id: 'unknown', label: 'unknown' },
    { id: 'review', label: 'review' },
    { id: 'known', label: 'known' },
    { id: 'bookmarked', label: 'bookmarked' },
    { id: 'new', label: 'new' },   // thêm trong NEW_DAYS ngày qua (window.ADDED, js/data/added-dates.js), mới nhất trước
  ];
  const NEW_DAYS = 14;
  const GRADES = [
    { id: 'known', label: 'gradeKnown', cls: 'ok' },
    { id: 'review', label: 'gradeReview', cls: 'warn' },
    { id: 'unknown', label: 'gradeUnknown', cls: 'bad' },
  ];

  /** Trạng thái filter giữ giữa các lần render. */
  const S = {
    topic: 'all',
    level: 'all',
    status: 'all',
    core: false,  // NEW: core filter enabled/disabled
    q: '',
    shown: PAGE_SIZE,
    expanded: {},     // id -> true (đã mở)
    loaded: {},       // id -> true (đáp án đã render)
    answers: {},      // id -> câu trả lời đang gõ (giữ khi đổi bộ lọc)
    practiceOpen: {}, // id -> true (khối luyện trả lời đang mở)
    revealed: {},     // id -> true (đã bấm xem đáp án khi bật chế độ ẩn)
    aiResult: {},     // id -> kết quả App.ai.grade
    speech: {},       // id -> metrics của lần đọc gần nhất
    answerCollapsed: {}, // id -> true (thân đáp án đang thu gọn)
    fullText: false,  // true sau khi tải toàn bộ câu hỏi để tìm trong đáp án
  };

  const HIDE_KEY = 'sjp.bank.hideAnswer';
  const READ_KEY = 'sjp.bank.readPos';
  let rootEl = null;
  let searchTimer = null;
  let mic = null;   // { id, handle } — chỉ một phiên ghi âm tại một thời điểm
  let keyCleanup = null; // App.onKey cleanup
  let filtersOpen = false; // thu gọn bộ lọc trên mobile
  let pendingScrollId = null; // id câu hỏi cần cuộn tới sau render
  let lastOpenId = null; // câu hỏi đang đọc (để nhớ vị trí)
  let topicLoadGen = 0; // biến đếm thế hệ: bỏ kết quả needTopics cũ khi đổi bộ lọc / rời trang

  function esc(s) { return App.esc(s); }

  function hideAnswer() {
    try { return localStorage.getItem(HIDE_KEY) === '1'; } catch (e) { return false; }
  }
  function setHideAnswer(on) {
    try { localStorage.setItem(HIDE_KEY, on ? '1' : '0'); } catch (e) { /* private mode */ }
  }
  function saveReadPos(id) {
    if (!id) return;
    try { localStorage.setItem(READ_KEY, JSON.stringify({ id: id, y: window.scrollY || 0, t: Date.now() })); } catch (e) { /* ignore */ }
  }
  function loadReadPos() {
    try { return JSON.parse(localStorage.getItem(READ_KEY) || 'null'); } catch (e) { return null; }
  }

  /** Đọc bộ lọc đã lưu (topic/level/status/core/q) từ localStorage. Trả về null nếu không có. */
  function loadFilters() {
    try {
      const raw = localStorage.getItem(FILTER_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
    } catch (e) { return null; }
  }

  /** Ghi bộ lọc hiện tại vào localStorage (chỉ các trường bộ lọc, không lưu expanded/answers…). */
  function saveFilters() {
    try {
      localStorage.setItem(FILTER_KEY, JSON.stringify({
        topic: S.topic, level: S.level, status: S.status, core: !!S.core, q: S.q,
      }));
    } catch (e) { /* private mode */ }
  }

  /** Tạo id ổn định cho heading trong đáp án. */
  function secId(qid, n) { return 'bank-sec-' + qid + '-' + n; }

  /** Trích các mục ### từ markup đáp án để làm mục lục. */
  function tocItems(answer) {
    const lines = String(answer || '').replace(/\r/g, '').split('\n');
    const items = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].indexOf('### ') === 0) items.push(lines[i].slice(4).trim());
    }
    return items;
  }

  /** Gắn id tuần tự vào các thẻ <h4> trong HTML đã render. */
  function addHeadingIds(html, qid) {
    let n = 0;
    return html.replace(/<h4>/g, function () { return '<h4 id="' + esc(secId(qid, n++)) + '">'; });
  }

  /** Câu hỏi sau khi áp dụng filter — dùng light index khi chưa có full text. */
  function mergedQuestions() {
    const full = window.QUESTIONS || [];
    const byId = Object.create(null);
    full.forEach(q => { byId[q.id] = q; });
    const lite = App.lite('questions');
    return lite.map(q => byId[q.id] || q);
  }

  // Set id câu lõi dựng một lần từ light index (tránh indexOf O(n) cho từng câu, mỗi lần render).
  let coreSet = null;
  let coreSetSrc = null;
  function coreIds() {
    const idx = App.lightIndex();
    const core = (idx && idx.core) || [];
    if (coreSetSrc !== core) { coreSetSrc = core; coreSet = new Set(core); }
    return coreSet;
  }

  // id -> ngày thêm 'YYYY-MM-DD' dựng một lần từ window.ADDED (nhóm 'added'); rỗng nếu chưa nạp.
  let addedMap = null;
  let addedSrc = null;
  function addedDay(id) {
    const src = window.ADDED;
    if (addedSrc !== src) {
      addedSrc = src; addedMap = {};
      Object.keys(src || {}).forEach(d => String(src[d]).split(' ').forEach(i => { if (i) addedMap[i] = d; }));
    }
    return addedMap[id] || '';
  }
  function newCutoff() { return App.dayKey(Date.now() - NEW_DAYS * App.DAY); }
  function isNew(id) { const d = addedDay(id); return !!d && d >= newCutoff(); }
  /** Số câu mới thêm trong chủ đề đang chọn (hoặc tổng nếu "Tất cả"). */
  function newCount() {
    return mergedQuestions().filter(x => (S.topic === 'all' || x.topic === S.topic) && isNew(x.id)).length;
  }

  /** Câu hỏi có tag 'core' (bộ câu lõi cho 6 tháng ôn). */
  function isCore(q) {
    if ((q.tags || []).indexOf('core') !== -1) return true;
    return coreIds().has(q.id);
  }

  /** Trả về nhóm dữ liệu 'q:<file>' của chủ đề, hoặc null nếu chủ đề không có file riêng. */
  function topicFileFor(topicId) {
    const t = App.topic(topicId);
    return t && t.file ? 'q:' + t.file : null;
  }

  /** Số câu lõi trong chủ đề đang chọn (hoặc tổng nếu "Tất cả"). */
  function coreCount() {
    return mergedQuestions().filter(x => x.topic === S.topic || S.topic === 'all').filter(isCore).length;
  }

  /** Câu hỏi sau khi áp dụng filter. */
  function filtered() {
    const list = mergedQuestions();
    const term = (S.q || '').trim().toLowerCase();
    const out = list.filter(x => {
      if (S.topic !== 'all' && x.topic !== S.topic) return false;
      if (S.level !== 'all' && x.level !== S.level) return false;
      if (S.status !== 'all') {
        const s = App.store.getStatus(x.id);
        if (S.status === 'new') { if (!isNew(x.id)) return false; }
        else if (S.status === 'bookmarked') { if (!App.store.isBookmarked(x.id)) return false; }
        else if (S.status === 'unseen') { if (s) return false; }
        else if (S.status === 'due') { if (!App.store.isDue(x.id)) return false; }
        else if (s !== S.status) return false;
      }
      if (term) {
        const hay = x.q + ' ' + ((x.tags || []).join(' ')) + ' ' + (x.a || '');
        if (!hay.toLowerCase().includes(term)) return false;
      }
      return true;
    });
    if (S.status === 'new') out.sort((a, b) => (addedDay(b.id) < addedDay(a.id) ? -1 : addedDay(b.id) > addedDay(a.id) ? 1 : 0));   // mới nhất trước (sort ổn định)
    if (S.core) return out.filter(isCore);
    return out;
  }

  /** Ngày đến hạn ôn (dd/mm) hoặc null. */
  function dueText(id) {
    const d = App.store.getDue(id);
    if (d == null) return null;
    const dt = new Date(d);
    return String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0');
  }

  function statusDot(id) {
    const s = App.store.getStatus(id);
    const cls = s && App.STATUS[s] ? App.STATUS[s].cls : '';
    const label = s && App.STATUS[s] ? App.STATUS[s].label : 'Chưa học';
    return '<span class="bank-dot-wrap" title="' + esc(label) + '"><span class="dot ' + cls + '"></span></span>';
  }

  function levelBadge(q) {
    const label = App.LEVELS[q.level] || q.level;
    return '<span class="badge bank-level level-' + esc(q.level) + '">' + esc(label) + '</span>';
  }

  function topicBadge(q) {
    const t = App.topic(q.topic);
    return '<span class="badge">' + esc((t.icon ? t.icon + ' ' : '') + t.name) + '</span>';
  }

  /** Nút bookmark ★/☆. */
  function bookmarkBtn(id) {
    const on = App.store.isBookmarked(id);
    return '<button type="button" class="bank-star" data-bookmark="' + esc(id) + '" aria-label="' +
      (on ? App.t('bank.bookmarkRemoveLabel') : App.t('bank.bookmarkAddLabel')) + '" aria-pressed="' + (on ? 'true' : 'false') +
      '" title="' + (on ? App.t('bank.bookmarkRemoveTitle') : App.t('bank.bookmarkAddTitle')) + '">' + (on ? '★' : '☆') + '</button>';
  }

  /** Thân câu hỏi khi đang đóng (collapsed). */
  function headHtml(q, idx) {
    const due = dueText(q.id);
    const coreBadge = isCore(q) ? '<span class="badge">' + App.t('bank.coreBadge') + '</span>' : '';
    const newBadge = isNew(q.id) ? '<span class="badge bank-new" title="' + esc(App.t('bank.newTitle')) + '">' + esc(App.t('bank.newBadge')) + '</span>' : '';
    // Câu chưa nạp (bản light chỉ có id/topic/level) -> hiện trạng thái tải thay vì để trống.
    const qText = q.q
      ? App.md(q.q)
      : '<span class="small muted bank-q-loading" role="status" aria-live="polite">Đang tải câu hỏi…</span>';
    return '<div class="bank-head">' +
      '<span class="bank-idx">' + idx + '</span>' +
      '<span class="bank-q"' + (q.lang === 'en' ? ' lang="en"' : '') + '>' + qText + '</span>' +
      '<span class="bank-meta">' + topicBadge(q) + levelBadge(q) + statusDot(q.id) + coreBadge + newBadge +
        (due ? '<span class="small muted bank-due">' + App.t('bank.dueLabel') + ' ' + due + '</span>' : '') +
      '</span>' +
      bookmarkBtn(q.id) +
      '<span class="bank-caret" aria-hidden="true">▾</span>' +
    '</div>';
  }

  /** Khối "✍️ Luyện trả lời" (mặc định thu gọn). */
  function practiceHtml(q) {
    const openAttr = S.practiceOpen[q.id] ? ' open' : '';
    const enAttr = q.lang === 'en' ? ' lang="en"' : '';
    const value = S.answers[q.id] || '';
    const micBtn = App.speech.supported
      ? '<button type="button" class="btn sm mic-btn" data-mic="' + esc(q.id) +
        '" aria-label="' + App.t('bank.micAria') + '">' + App.t('bank.micBtn') + '</button>'
      : '';
    const stats = S.speech[q.id] ? App.ui.speechStats(S.speech[q.id]) : '';
    const result = S.aiResult[q.id] ? App.ui.feedback(S.aiResult[q.id], q.lang) : '';
    return '<section class="bank-practice">' +
      '<details class="bank-practice-box" data-practice="' + esc(q.id) + '"' + openAttr + '>' +
        '<summary>' + App.t('bank.practiceTitle') + '</summary>' +
        '<div class="bank-practice-body">' +
          '<label class="field"><span>' + App.t('bank.answerLabel') + '</span>' +
            '<textarea class="textarea bank-answer" data-answer="' + esc(q.id) + '"' + enAttr +
              ' rows="4" placeholder="Trả lời bằng lời của bạn rồi nhờ AI chấm…">' + esc(value) + '</textarea></label>' +
          '<div class="row bank-practice-actions">' +
            '<button type="button" class="btn sm primary" data-grade-ai="' + esc(q.id) + '">' + App.t('bank.gradeAiBtn') + '</button>' +
            micBtn +
            '<span class="spacer"></span>' +
            '<span class="small muted">' + App.t('bank.scoreHint') + '</span>' +
          '</div>' +
          '<div class="bank-speech" data-speech="' + esc(q.id) + '">' + stats + '</div>' +
          '<div class="bank-ai-result" data-feedback="' + esc(q.id) + '">' + result + '</div>' +
        '</div>' +
      '</details>' +
    '</section>';
  }

  /** Đáp án mẫu, có thể bị che khi bật "Ẩn đáp án cho tới khi tự trả lời". */
  function answerHtml(q) {
    if (hideAnswer() && !S.revealed[q.id]) {
      return '<div class="bank-answer-hidden">' +
        '<p class="small muted">' + esc(App.t('bank.hiddenAnswerMsg')) + '</p>' +
        '<button type="button" class="btn sm" data-reveal="' + esc(q.id) + '">' + App.t('bank.revealBtn') + '</button>' +
      '</div>';
    }
    const reportUrl = 'https://github.com/ducmanh2802/senior-java/issues/new?title=' +
      encodeURIComponent('Sai nội dung: ' + q.id) + '&body=' +
      encodeURIComponent('ID: ' + q.id + '\nTrang: ' + location.href + '\n\nSai ở đâu / nên sửa thế nào:\n') +
      '&labels=content';
    const items = tocItems(q.a);
    let toc = '';
    // App.ui.answer draws its own sticky chip table of contents for long answers (js/core/answer.js): this list only
    // remains as the fallback when that renderer is missing
    if (items.length > 1 && !App.ui.answer) {
      const links = items.map((t, i) => '<a href="#' + esc(secId(q.id, i)) + '" data-toc="' + esc(q.id) + '" data-idx="' + i + '">' + esc(t) + '</a>').join('');
      toc = '<nav class="bank-toc" aria-label="Mục lục đáp án"><div class="bank-toc-title">Mục lục</div><div class="bank-toc-list">' + links + '</div></nav>';
    }
    const collapsed = S.answerCollapsed[q.id] === true;
    const inner = addHeadingIds(App.md(q.a), q.id);
    return '<div class="bank-answer-wrap">' +
      '<div class="bank-answer-head"><button type="button" class="btn sm" data-toggle-answer="' + esc(q.id) + '">' + (collapsed ? 'Mở rộng đáp án' : 'Thu gọn đáp án') + '</button></div>' +
      toc +
      '<div class="bank-answer-body' + (collapsed ? ' is-collapsed' : '') + '" data-answer-body="' + esc(q.id) + '">' +
        (App.ui.answer ? App.ui.answer(inner, { lang: q.lang }) : '<div class="md">' + inner + '</div>') +
      '</div>' +
      '<div class="bank-report"><a class="btn sm" target="_blank" rel="noopener noreferrer" href="' +
        App.esc(reportUrl) + '">🚩 Báo sai</a></div>' +
    '</div>';
  }

  /** Mức tự đánh giá mà AI gợi ý (chỉ để highlight, người dùng tự bấm). */
  function suggestedMark(q) {
    const r = S.aiResult[q.id];
    if (!r || typeof r.score !== 'number') return '';
    return r.score >= 4 ? 'known' : r.score === 3 ? 'review' : 'unknown';
  }

  /** Link chéo cuối đáp án: "📘 Học bài này" (bài học) + "🧪 Luyện" (lab/bug/dự án) từ window.RELATED
   *  (js/data/related-index.js, nạp lười — rỗng cho tới khi nhóm 'related' tải xong, rồi fillXlinks() điền vào). */
  function xlinksHtml(id) {
    const items = App.related ? App.related(id) : [];
    const link = it => '<a class="chip bank-xlink" href="' + esc(it.href) + '">' +
      '<span class="badge">' + esc(App.t('bank.kind.' + it.kind)) + '</span> ' + esc(it.title) + '</a>';
    const group = (key, list) => list.length ? '<div class="bank-xgroup"><span class="bank-xlabel">' + esc(App.t(key)) + '</span>' +
      '<span class="chips">' + list.map(link).join('') + '</span></div>' : '';
    const learn = items.filter(it => it.kind === 'lesson');
    const prac = items.filter(it => it.kind === 'lab' || it.kind === 'bug' || it.kind === 'project');
    return group('bank.xLearn', learn) + group('bank.xPractice', prac);
  }
  function fillXlinks() {
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-xlinks]').forEach(el => {
      el.innerHTML = xlinksHtml(el.dataset.xlinks);
      el.hidden = !el.innerHTML;
    });
  }

  /** Thân câu hỏi khi đang mở (expanded). */
  function bodyHtml(q) {
    const follow = (q.follow || []).map(f => '<li>' + App.md(f) + '</li>').join('');
    const suggest = suggestedMark(q);
    return '<div class="bank-body">' +
      practiceHtml(q) +
      answerHtml(q) +
      (follow ? '<div class="bank-follow"><h4>' + App.t('bank.followTitle') + '</h4><ul>' + follow + '</ul></div>' : '') +
      (function () { const x = xlinksHtml(q.id); return '<nav class="bank-xlinks" data-xlinks="' + esc(q.id) + '" aria-label="' + esc(App.t('bank.xAria')) + '"' + (x ? '' : ' hidden') + '>' + x + '</nav>'; })() +
      '<div class="bank-grade">' +
        '<span class="small muted">' + App.t('bank.selfAssessLabel') + '</span>' +
        GRADES.map(g => '<button type="button" class="btn ' + g.cls + ' sm' +
          (suggest === g.id ? ' is-suggest' : '') + '" data-grade="' + g.id + '" data-id="' +
          esc(q.id) + '">' + App.t('bank.' + g.label) + '</button>').join('') +
      '</div>' +
    '</div>';
  }

  /** Một card câu hỏi. */
  function cardHtml(q, idx) {
    const open = !!S.expanded[q.id];
    return '<article class="card bank-card' + (open ? ' is-open' : '') + '" data-id="' + esc(q.id) + '">' +
      headHtml(q, idx) +
      (open ? bodyHtml(q) : '') +
    '</article>';
  }

  /** Chips chọn topic. */
  function topicChips() {
    const items = [{ id: 'all', name: 'Tất cả', icon: '📚' }].concat(App.topics());
    return '<div class="chips bank-topic-chips" role="group" aria-label="Lọc theo chủ đề">' +
      items.map(t => '<button type="button" class="chip' + (S.topic === t.id ? ' active' : '') +
        '" data-topic="' + esc(t.id) + '" aria-pressed="' + (S.topic === t.id ? 'true' : 'false') + '">' +
        esc((t.icon ? t.icon + ' ' : '') + t.name) + '</button>').join('') +
      '</div>';
  }

  /** Chips trạng thái + chip "Câu lõi". */
  function statusChips() {
    const chips = STATUS_CHIPS.map(s => '<button type="button" class="chip' + (S.status === s.id ? ' active' : '') +
      '" data-status="' + esc(s.id) + '" aria-pressed="' + (S.status === s.id ? 'true' : 'false') + '">' +
      esc(App.t('bank.' + s.label)) + (s.id === 'new' ? ' (' + newCount() + ')' : '') + '</button>').join('');
    const coreChip = '<button type="button" class="chip chip-core' + (S.core ? ' active' : '') +
      '" data-core="true" aria-pressed="' + (S.core ? 'true' : 'false') + '">' +
      esc(App.t('bank.coreFilter')) + ' (' + coreCount() + ')</button>';
    return '<div class="chips bank-status-chips" role="group" aria-label="Lọc theo trạng thái">' + chips + coreChip + '</div>';
  }

  /** Select level. */
  function levelSelect() {
    const opts = ['<option value="all"' + (S.level === 'all' ? ' selected' : '') + '>Mọi level</option>'];
    Object.keys(App.LEVELS).forEach(k => {
      opts.push('<option value="' + esc(k) + '"' + (S.level === k ? ' selected' : '') + '>' +
        esc(App.LEVELS[k]) + '</option>');
    });
    return '<label class="field bank-field"><span>Level</span><select class="select" id="bankLevel">' +
      opts.join('') + '</select></label>';
  }

  /** Thanh lọc: tìm kiếm + topic + level + trạng thái. */
  function filterBar() {
    const open = filtersOpen;
    const activeInfo = (S.topic !== 'all' || S.status !== 'all' || S.level !== 'all' || S.q)
      ? '<span class="badge bank-filter-badge">đang lọc</span>' : '';
    const fullTextBtn = S.fullText
      ? '<button type="button" class="btn sm" id="bankFullTextOff">Tìm trong tiêu đề (giảm tải)</button>'
      : '<button type="button" class="btn sm" id="bankFullTextOn">Tìm cả trong đáp án (tải toàn bộ câu hỏi)</button>';
    const searchHint = !S.fullText && S.q
      ? '<span class="small muted bank-search-hint">Tìm trên tiêu đề · <b>Tìm cả trong đáp án</b> để tìm trong đáp án và tag.</span>'
      : '';
    return '<section class="card bank-filters">' +
      '<div class="bank-search-row">' +
        '<label class="field bank-search"><span>' + App.t('bank.searchLabel') + '</span>' +
          '<input class="input" id="bankSearch" type="search" placeholder="' + App.t('bank.searchPlaceholder') + '" value="' +
          esc(S.q) + '" autocomplete="off"></label>' +
        levelSelect() +
      '</div>' +
      '<div class="bank-filter-toggle-row">' +
        '<label class="bank-toggle"><input type="checkbox" id="bankHideAnswer"' +
          (hideAnswer() ? ' checked' : '') + '> <span>' + App.t('bank.hideAnswerLabel') + '</span></label>' +
        '<button type="button" class="btn sm bank-filters-toggle" id="bankFiltersToggle" aria-expanded="' + (open ? 'true' : 'false') + '">Bộ lọc ' + (open ? '▲' : '▼') + '</button>' +
        activeInfo +
        fullTextBtn +
      '</div>' +
      searchHint +
      '<div class="bank-filter-body' + (open ? ' is-open' : '') + '" id="bankFilterBody">' +
        topicChips() +
        statusChips() +
      '</div>' +
    '</section>';
  }

  /** Render danh sách câu hỏi + nút "Xem thêm" (phân trang). */
  function listHtml() {
    const all = filtered();
    if (!all.length) {
      // Khi bật lọc core mà chưa có câu nào gắn tag core -> thông điệp riêng.
      if (S.core && coreCount() === 0) {
        return '<div class="empty bank-empty">' +
          '<p><strong>' + App.t('bank.coreEmpty') + '</strong></p>' +
          '<p class="small muted">' + App.t('bank.emptyHint') + '</p>' +
          '<button type="button" class="btn sm" id="bankCoreOff">⭐ ' + App.t('bank.coreFilter') + '</button>' +
        '</div>';
      }
      return '<div class="empty bank-empty">' +
        '<p><strong>' + App.t('bank.emptyTitle') + '</strong></p>' +
        '<p class="small muted">' + App.t('bank.emptyHint') + '</p>' +
        '<button type="button" class="btn sm" id="bankClearFilters">Xoá bộ lọc</button>' +
      '</div>';
    }
    const slice = all.slice(0, S.shown);
    const cards = slice.map((q, i) => cardHtml(q, i + 1)).join('');
    const more = all.length > S.shown
      ? '<div class="bank-more"><button type="button" class="btn" id="bankMore">' + App.t('bank.moreBtn') +
        (all.length - S.shown) + ' câu còn lại)</button></div>'
      : '';
    return '<div class="bank-list" id="bankList">' + cards + '</div>' + more;
  }

  /** Các chủ đề của những câu đang hiện mà câu hỏi đầy đủ chưa nạp (bản light chưa có đáp án). */
  function shownTopicsNeedingLoad() {
    const slice = filtered().slice(0, S.shown);
    const out = [];
    slice.forEach(q => {
      if (!q.a && out.indexOf(q.topic) === -1) out.push(q.topic);
    });
    return out;
  }

  /** Sau khi vẽ danh sách: nếu câu hỏi đầy đủ của các chủ đề đang hiện chưa nạp thì tải đúng các file đó
   *  (App.needTopics, KHÔNG tải cả ngân hàng) rồi vẽ lại. Biến đếm thế hệ bỏ kết quả cũ khi người dùng
   *  đổi bộ lọc hoặc rời trang. */
  function loadShownTopics() {
    const topics = shownTopicsNeedingLoad();
    if (!topics.length || App.hasTopics(topics)) return;
    const gen = topicLoadGen;
    App.needTopics(topics).then(() => {
      if (gen !== topicLoadGen || !rootEl) return;   // kết quả của bộ lọc/trang cũ: bỏ
      renderList();
    }).catch(() => {
      if (gen !== topicLoadGen || !rootEl) return;
      rootEl.querySelectorAll('.bank-q-loading').forEach(el => {
        el.textContent = 'Không tải được câu hỏi.';
        el.classList.add('bank-q-error');
      });
    });
  }

  /** Render lại phần tiêu đề + danh sách (giữ nguyên focus ô tìm kiếm). */
  function renderList() {
    const listWrap = document.getElementById('bankListWrap');
    if (!listWrap) return;
    topicLoadGen++;   // vô hiệu hoá các lần tải câu hỏi còn đang bay của danh sách trước
    const all = filtered();
    const count = document.getElementById('bankCount');
    if (count) count.textContent = App.t('bank.countDisplay', {n: all.length});
    // Dừng ghi âm trước khi thay DOM, tránh ghi vào textarea đã bị gỡ.
    if (mic) stopMic();
    listWrap.innerHTML = listHtml();
    syncExpandButtons(all);
    if (pendingScrollId) {
      const id = pendingScrollId; pendingScrollId = null;
      scrollToQuestion(id);
    }
    loadShownTopics();
  }

  function scrollToQuestion(id) {
    if (!rootEl) return;
    const card = rootEl.querySelector('.bank-card[data-id="' + CSS.escape(id) + '"]');
    if (card) card.scrollIntoView({ block: 'start', behavior: 'auto' });
  }

  /** Tìm index (1-based trong danh sách lọc) của một card. */
  function findCardIndex(card) {
    if (!card) return -1;
    const list = rootEl ? rootEl.querySelectorAll('.bank-card') : [];
    for (let i = 0; i < list.length; i++) if (list[i] === card) return i;
    return -1;
  }

  /** Đặt lại toàn bộ bộ lọc về mặc định. */
  function clearFilters() {
    S.topic = 'all'; S.level = 'all'; S.status = 'all'; S.q = '';
    S.core = false;
    S.shown = PAGE_SIZE;
    // render lại toàn view để đồng bộ input/select/chips
    if (rootEl) {
      const params = S.topic === 'all' ? [] : [S.topic];
      // gọi lại render bằng cách cập nhật url và rebuild UI đơn giản
    }
    syncUrl();
    saveFilters();
    rebuildUI();
  }

  function rebuildUI() {
    if (!rootEl) return;
    const container = rootEl.parentElement || rootEl;
    const all = filtered();
    const head =
      '<div class="page-head">' +
        '<div><h1>' + esc(App.t('bank.title')) + '</h1>' +
        '<p class="muted">' + esc(App.t('bank.subtitle')) + '</p></div>' +
        '<div class="row bank-head-actions">' +
          '<span class="small muted" id="bankCount">' + App.t('bank.countDisplay', {n: all.length}) + '</span>' +
          '<button type="button" class="btn sm" id="bankExpandAll">' + App.t('bank.expandAll') + '</button>' +
        '</div>' +
      '</div>';
    const resume = renderResumeBanner(all);
    rootEl.innerHTML = head + filterBar() + resume + '<div id="bankListWrap">' + listHtml() + '</div>';
    bindEvents();
    syncExpandButtons(all);
    topicLoadGen++;
    loadShownTopics();
  }

  /** Banner gợi ý tiếp tục đọc câu hỏi lần trước. */
  function renderResumeBanner(all) {
    const pos = loadReadPos();
    if (!pos || !pos.id) return '';
    if (all.some(q => q.id === pos.id) && !S.expanded[pos.id]) {
      return '<div class="card bank-resume" id="bankResume">' +
        '<div><strong>Tiếp tục đọc</strong> <span class="small muted">bạn đang dở câu hỏi trước đó.</span></div>' +
        '<div class="row bank-resume-actions">' +
          '<button type="button" class="btn sm primary" id="bankResumeBtn" data-resume="' + esc(pos.id) + '">Mở lại</button>' +
          '<button type="button" class="btn sm" id="bankResumeDismiss">Ẩn</button>' +
        '</div></div>';
    }
    return '';
  }

  /** Cập nhật trạng thái nút "Mở/Thu gọn tất cả". */
  function syncExpandButtons(list) {
    const btn = document.getElementById('bankExpandAll');
    if (!btn) return;
    const arr = list || filtered();
    const anyClosed = arr.some(q => !S.expanded[q.id]);
    btn.textContent = anyClosed ? App.t('bank.expandAll') : App.t('bank.collapseAll');
    btn.dataset.mode = anyClosed ? 'open' : 'close';
  }

  /** Mở/thu gọn tất cả các câu đang hiển thị. */
  function toggleAll(mode) {
    const arr = filtered().slice(0, S.shown);
    arr.forEach(q => { S.expanded[q.id] = (mode === 'open'); });
    renderList();
  }

  /** Cập nhật URL (topic) mà không reload trang. */
  function syncUrl() {
    if (!window.history || !window.history.replaceState) return;
    const hash = S.topic === 'all' ? '#/bank' : '#/bank/' + encodeURIComponent(S.topic);
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }

  /** Gắn event cho toàn bộ view (delegation trên root). */
  function bindEvents() {
    if (!rootEl) return;

    // Listener trên #main chỉ gắn 1 lần (root tồn tại xuyên suốt các route).
    if (rootEl.dataset.bankBound !== '1') {
      rootEl.dataset.bankBound = '1';
      rootEl.addEventListener('click', onRootClick);
      rootEl.addEventListener('input', onRootInput);
      rootEl.addEventListener('toggle', onRootToggle, true);
    }

    // Ô tìm kiếm / select được tạo lại mỗi lần render -> gắn lại listener.
    const search = document.getElementById('bankSearch');
    if (search) {
      search.addEventListener('input', () => {
        const v = search.value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          S.q = v;
          S.shown = PAGE_SIZE;
          saveFilters();
          renderList();
        }, DEBOUNCE_MS);
      });
    }

    const level = document.getElementById('bankLevel');
    if (level) level.addEventListener('change', () => {
      S.level = level.value;
      S.shown = PAGE_SIZE;
      saveFilters();
      renderList();
    });

    const hide = document.getElementById('bankHideAnswer');
    if (hide) hide.addEventListener('change', () => {
      setHideAnswer(hide.checked);
      renderList();
    });
  }

  /** Lưu câu trả lời đang gõ vào bộ nhớ (không lưu bền vững). */
  function onRootInput(e) {
    const ta = e.target.closest('[data-answer]');
    if (ta) S.answers[ta.dataset.answer] = ta.value;
  }

  /** Ghi nhớ khối "Luyện trả lời" đang mở hay đóng. */
  function onRootToggle(e) {
    const det = e.target && e.target.closest ? e.target.closest('[data-practice]') : null;
    if (det) S.practiceOpen[det.dataset.practice] = det.open;
  }

  /** Xử lý click trong view bank (event delegation). */
  function onRootClick(e) {
    const topicChip = e.target.closest('[data-topic]');
      if (topicChip) {
        S.topic = topicChip.dataset.topic;
        S.shown = PAGE_SIZE;
        rootEl.querySelectorAll('[data-topic]').forEach(b => {
          const on = b.dataset.topic === S.topic;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        syncUrl();
        saveFilters();
        renderList();
        return;
      }

      const statusChip = e.target.closest('[data-status]');
      if (statusChip) {
        S.status = statusChip.dataset.status;
        S.shown = PAGE_SIZE;
        rootEl.querySelectorAll('[data-status]').forEach(b => {
          const on = b.dataset.status === S.status;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        saveFilters();
        renderList();
        return;
      }

      const coreChip = e.target.closest('[data-core]');
      if (coreChip) {
        S.core = !S.core;
        S.shown = PAGE_SIZE;
        coreChip.setAttribute('aria-pressed', S.core ? 'true' : 'false');
        coreChip.classList.toggle('active', S.core);
        saveFilters();
        renderList();
        return;
      }

      const star = e.target.closest('[data-bookmark]');
      if (star) {
        e.stopPropagation();
        const on = App.store.toggleBookmark(star.dataset.bookmark);
        star.textContent = on ? '★' : '☆';
        star.setAttribute('aria-pressed', on ? 'true' : 'false');
        star.setAttribute('aria-label', on ? App.t('bank.bookmarkRemoveLabel') : App.t('bank.bookmarkAddLabel'));
        star.title = on ? App.t('bank.bookmarkRemoveTitle') : App.t('bank.bookmarkAddTitle');
        return;
      }

      const reveal = e.target.closest('[data-reveal]');
      if (reveal) {
        e.stopPropagation();
        S.revealed[reveal.dataset.reveal] = true;
        refreshCard(reveal.dataset.reveal);
        return;
      }

      const tocLink = e.target.closest('[data-toc]');
      if (tocLink) {
        e.preventDefault();
        e.stopPropagation();
        const id = tocLink.dataset.toc;
        const idx = Number(tocLink.dataset.idx || 0);
        const target = document.getElementById(secId(id, idx));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const toggleAns = e.target.closest('[data-toggle-answer]');
      if (toggleAns) {
        e.stopPropagation();
        const id = toggleAns.dataset.toggleAnswer;
        S.answerCollapsed[id] = !S.answerCollapsed[id];
        refreshCard(id);
        return;
      }

      if (e.target.closest('#bankFiltersToggle')) {
        filtersOpen = !filtersOpen;
        const body = document.getElementById('bankFilterBody');
        const btn = document.getElementById('bankFiltersToggle');
        if (body) body.classList.toggle('is-open', filtersOpen);
        if (btn) { btn.setAttribute('aria-expanded', filtersOpen ? 'true' : 'false'); btn.textContent = 'Bộ lọc ' + (filtersOpen ? '▲' : '▼'); }
        return;
      }

      if (e.target.closest('#bankClearFilters')) {
        clearFilters();
        return;
      }

      if (e.target.closest('#bankCoreOff')) {
        S.core = false;
        S.shown = PAGE_SIZE;
        renderList();
        return;
      }

      if (e.target.closest('#bankResumeBtn')) {
        const id = e.target.closest('#bankResumeBtn').dataset.resume;
        const banner = document.getElementById('bankResume');
        if (banner) banner.remove();
        openAndScroll(id).catch(err => console.error(err));
        return;
      }
      if (e.target.closest('#bankResumeDismiss')) {
        const banner = document.getElementById('bankResume');
        if (banner) banner.remove();
        try { localStorage.removeItem(READ_KEY); } catch (ex) { /* ignore */ }
        return;
      }

      const micBtn = e.target.closest('[data-mic]');
      if (micBtn) {
        e.stopPropagation();
        toggleMic(micBtn.dataset.mic);
        return;
      }

      const aiBtn = e.target.closest('[data-grade-ai]');
      if (aiBtn) {
        e.stopPropagation();
        gradeAnswer(aiBtn.dataset.gradeAi, aiBtn);
        return;
      }

      const grade = e.target.closest('[data-grade]');
      if (grade) {
        e.stopPropagation();
        App.store.setStatus(grade.dataset.id, grade.dataset.grade);
        updateStatusDot(grade.dataset.id);
        return;
      }

      if (e.target.closest('#bankMore')) {
        S.shown += PAGE_SIZE;
        renderList();
        return;
      }

      if (e.target.closest('#bankFullTextOn')) {
        S.fullText = true;
        App.need(['questions']).then(() => renderList()).catch(() => { S.fullText = false; renderList(); });
        return;
      }

      if (e.target.closest('#bankFullTextOff')) {
        S.fullText = false;
        S.q = '';
        const search = document.getElementById('bankSearch');
        if (search) search.value = '';
        renderList();
        return;
      }

      const expandAll = e.target.closest('#bankExpandAll');
      if (expandAll) {
        toggleAll(expandAll.dataset.mode === 'close' ? 'close' : 'open');
        return;
      }

    const head = e.target.closest('.bank-head');
    if (head) {
      const card = head.closest('.bank-card');
      if (card) toggleCard(card.dataset.id).catch(err => console.error(err));
    }
  }

  /** Mở một câu và cuộn tới nó (kể cả nếu chưa render do phân trang). Nếu file câu hỏi chưa tải,
   tải nhóm q:<file> của chủ đề trước. */
  async function openAndScroll(id) {
    if (!id) return;
    const all = filtered();
    let q = all.find(x => x.id === id);
    if (!q) return;
    const idx = all.findIndex(x => x.id === id);
    if (idx === -1) return;
    if (idx >= S.shown) S.shown = Math.ceil((idx + 1) / PAGE_SIZE) * PAGE_SIZE;
    // Nếu đây là bản light (chưa có đáp án), tải file của chủ đề.
    if (!q.a) {
      const file = topicFileFor(q.topic);
      if (file) {
        try { await App.need([file]); } catch (e) { /* continue with light object */ }
        q = (App.questions() || []).find(x => x.id === id) || q;
      }
    }
    S.expanded[id] = true;
    lastOpenId = id;
    saveReadPos(id);
    pendingScrollId = id;
    renderList();
  }

  /** Mở/thu gọn một câu hỏi (render lại card đó). Nếu đáp án chưa có (chưa tải file câu hỏi của chủ đề),
   tải nhóm q:<file> trước rồi mới render. */
  async function toggleCard(id) {
    const wantOpen = !S.expanded[id];
    S.expanded[id] = wantOpen;
    const card = rootEl.querySelector('.bank-card[data-id="' + CSS.escape(id) + '"]');
    if (!card) return;
    if (!wantOpen) {
      card.classList.remove('is-open');
      const q = App.questions().find(x => x.id === id) || (App.lite('questions') || []).find(x => x.id === id);
      const idx = card.querySelector('.bank-idx') ? Number(card.querySelector('.bank-idx').textContent) : 0;
      card.innerHTML = headHtml(q, idx);
      return;
    }
    // Đang mở: nếu câu hỏi chưa có trong bộ nhớ, tải file của chủ đề đó.
    let q = App.questions().find(x => x.id === id);
    if (!q) {
      const liteList = App.lite('questions') || [];
      const liteQ = liteList.find(x => x.id === id);
      if (!liteQ) { S.expanded[id] = false; card.classList.remove('is-open'); return; }
      const file = topicFileFor(liteQ.topic);
      if (!file) { S.expanded[id] = false; card.classList.remove('is-open'); return; }
      const idx = card.querySelector('.bank-idx') ? Number(card.querySelector('.bank-idx').textContent) : 0;
      card.innerHTML = headHtml(liteQ, idx) +
        '<div class="bank-loading"><span class="small muted">Đang tải câu hỏi…</span></div>';
      card.classList.add('is-open');
      try {
        await App.need([file]);
      } catch (e) {
        card.innerHTML = headHtml(liteQ, idx) +
          '<div class="bank-error small muted">Không tải được câu hỏi.</div>';
        S.expanded[id] = false;
        card.classList.remove('is-open');
        return;
      }
      q = App.questions().find(x => x.id === id);
      if (!q) {
        card.innerHTML = headHtml(liteQ, idx) +
          '<div class="bank-error small muted">Không tìm thấy câu hỏi sau khi tải.</div>';
        S.expanded[id] = false;
        card.classList.remove('is-open');
        return;
      }
    }
    if (wantOpen) { lastOpenId = id; saveReadPos(id); }
    const idx = card.querySelector('.bank-idx') ? Number(card.querySelector('.bank-idx').textContent) : 0;
    card.innerHTML = headHtml(q, idx) + bodyHtml(q);
  }

  /** Render lại thân một card đang mở (giữ nguyên câu trả lời đang gõ). */
  function refreshCard(id) {
    if (!rootEl || !S.expanded[id]) return;
    const card = rootEl.querySelector('.bank-card[data-id="' + CSS.escape(id) + '"]');
    if (!card) return;
    const q = App.questions().find(x => x.id === id);
    if (!q) return;
    const idx = card.querySelector('.bank-idx') ? Number(card.querySelector('.bank-idx').textContent) : 0;
    card.innerHTML = headHtml(q, idx) + bodyHtml(q);
  }

  /** Chấm câu trả lời tự luận bằng AI; chỉ highlight mức tự đánh giá gợi ý. */
  async function gradeAnswer(id, btn) {
    const q = App.questions().find(x => x.id === id);
    if (!q || !rootEl) return;
    const viewRoot = rootEl;
    const ta = rootEl.querySelector('textarea[data-answer="' + CSS.escape(id) + '"]');
    const answer = (ta ? ta.value : S.answers[id] || '').trim();
    const box = rootEl.querySelector('[data-feedback="' + CSS.escape(id) + '"]');
    if (!box) return;
    if (!answer) {
      box.innerHTML = '<div class="ai-error">⚠️ Hãy viết câu trả lời (hoặc dùng micro) trước khi nhờ AI chấm.</div>';
      return;
    }
    const buttons = rootEl.querySelectorAll('[data-grade-ai="' + CSS.escape(id) + '"]');
    buttons.forEach(b => { b.disabled = true; });
    box.innerHTML = '<span class="ai-loading">' + App.t('bank.aiWait') + '</span>';
    try {
      const r = await App.ai.grade({
        question: q.q,
        reference: q.a,
        answer: answer,
        lang: q.lang === 'en' ? 'en' : 'vi',
        topic: q.topic,
        level: q.level,
        speech: S.speech[id] || undefined,
      });
      S.aiResult[id] = r;
      if (rootEl !== viewRoot) return;
      const currentBox = viewRoot.querySelector('[data-feedback="' + CSS.escape(id) + '"]');
      if (currentBox) currentBox.innerHTML = App.ui.feedback(r, q.lang);
      const suggest = r.score >= 4 ? 'known' : r.score === 3 ? 'review' : 'unknown';
      const card = viewRoot.querySelector('.bank-card[data-id="' + CSS.escape(id) + '"]');
      if (card) card.querySelectorAll('[data-grade]').forEach(b => {
        b.classList.toggle('is-suggest', b.dataset.grade === suggest);
      });
    } catch (e) {
      if (rootEl === viewRoot) {
        const currentBox = viewRoot.querySelector('[data-feedback="' + CSS.escape(id) + '"]');
        if (currentBox) currentBox.innerHTML = App.ui.error(e);
      }
    } finally {
      buttons.forEach(b => { b.disabled = false; });
    }
  }

  function setMicBtn(id, recording) {
    if (!rootEl) return;
    const btn = rootEl.querySelector('[data-mic="' + CSS.escape(id) + '"]');
    if (!btn) return;
    btn.classList.toggle('recording', recording);
    btn.textContent = recording ? '⏹ ' + App.t('bank.micStopLabel') : '🎤 ' + App.t('bank.micBtn');
    btn.setAttribute('aria-label', recording ? App.t('bank.micStopAria') : App.t('bank.micAria'));
  }

  function micError(id, msg) {
    if (!rootEl) return;
    const box = rootEl.querySelector('[data-feedback="' + CSS.escape(id) + '"]');
    if (box) box.innerHTML = '<div class="ai-error">⚠️ ' + esc(msg) + '</div>';
  }

  function stopMic() {
    if (!mic) return;
    const id = mic.id;
    const handle = mic.handle;
    mic = null;
    let metrics = null;
    try { metrics = handle.stop(); } catch (e) { /* ignore */ }
    setMicBtn(id, false);
    if (!metrics) return;
    S.speech[id] = metrics;
    if (!rootEl) return;
    const ta = rootEl.querySelector('textarea[data-answer="' + CSS.escape(id) + '"]');
    if (ta) S.answers[id] = ta.value;
    const stats = rootEl.querySelector('[data-speech="' + CSS.escape(id) + '"]');
    if (stats) stats.innerHTML = App.ui.speechStats(metrics);
  }

  function toggleMic(id) {
    if (mic && mic.id === id) { stopMic(); return; }
    if (mic) stopMic();
    const q = App.questions().find(x => x.id === id);
    if (!q || !rootEl) return;
    const ta = rootEl.querySelector('textarea[data-answer="' + CSS.escape(id) + '"]');
    if (!ta) return;
    try {
      const handle = App.speech.start({
        lang: q.lang === 'en' ? 'en' : 'vi',
        onText(finalText, interim) {
          const v = finalText + (interim ? (finalText ? ' ' : '') + interim : '');
          ta.value = v;
          S.answers[id] = v;
        },
        onError(msg) {
          mic = null;
          setMicBtn(id, false);
          micError(id, msg);
        },
      });
      mic = { id: id, handle: handle };
      setMicBtn(id, true);
    } catch (e) {
      micError(id, e && e.message ? e.message : 'Không mở được micro.');
    }
  }

  /** Cập nhật chấm trạng thái sau khi tự đánh giá. */
  function updateStatusDot(id) {
    const card = rootEl.querySelector('.bank-card[data-id="' + CSS.escape(id) + '"]');
    if (!card) return;
    const dotWrap = card.querySelector('.bank-dot-wrap');
    if (!dotWrap) return;
    const s = App.store.getStatus(id);
    const info = s && App.STATUS[s] ? App.STATUS[s] : { label: App.t('bank.unknown'), cls: '' };
    dotWrap.innerHTML = '<span class="dot ' + info.cls + '"></span>';
    dotWrap.title = info.label;
  }

  App.registerView('bank', {
    get title() { return App.t('bank.title'); },
    render(root, params) {
      // Topic lấy từ route (#/bank/core), mặc định "all".
      const topicParam = (params && params[0]) || 'all';
      S.topic = topicParam === 'all' ? 'all' : topicParam;
      if (S.topic !== 'all' && !App.topics().some(t => t.id === S.topic)) S.topic = 'all';
      S.shown = PAGE_SIZE;

      // Áp dụng bộ lọc đã lưu khi route không chỉ định chủ đề cụ thể (giữ trạng thái khi quay lại trang).
      const saved = loadFilters();
      if (saved) {
        if (topicParam === 'all' && saved.topic && App.topics().some(t => t.id === saved.topic)) S.topic = saved.topic;
        if (S.level === 'all' && saved.level) S.level = saved.level;
        if (S.status === 'all' && saved.status) S.status = saved.status;
        if (saved.core !== undefined) S.core = !!saved.core;
        if (S.q === '' && saved.q) S.q = saved.q;
      }
      // #/bank/new: chip "Mới thêm" (mọi chủ đề, mới nhất trước); ghi đè bộ lọc đã lưu
      if (topicParam === 'new') { S.topic = 'all'; S.status = 'new'; S.core = false; }

      const all = filtered();
      const head =
        '<div class="page-head">' +
          '<div><h1>' + esc(App.t('bank.title')) + '</h1>' +
          '<p class="muted">' + esc(App.t('bank.subtitle')) + '</p></div>' +
          '<div class="row bank-head-actions">' +
          '<span class="small muted" id="bankCount">' + App.t('bank.countDisplay', {n: all.length}) + '</span>' +
            '<button type="button" class="btn sm" id="bankExpandAll" title="Phím tắt: E">' + App.t('bank.expandAll') + ' <kbd>E</kbd></button>' +
          '</div>' +
        '</div>';
      const resume = renderResumeBanner(all);
      const kbdHint = '<p class="small muted bank-kbd-hint" aria-label="Phím tắt">Phím tắt: <kbd>/</kbd> tìm kiếm · <kbd>E</kbd> mở/thu gọn tất cả · <kbd>F</kbd> bộ lọc</p>';

      root.innerHTML = '<div id="bankRoot">' + head + filterBar() + kbdHint + resume +
        '<div id="bankListWrap">' + listHtml() + '</div></div>';

      rootEl = document.getElementById('bankRoot');
      bindEvents();
      // Nạp câu hỏi đầy đủ cho các chủ đề đang hiện (chỉ các file q:<file>, không tải cả ngân hàng).
      topicLoadGen++;
      loadShownTopics();
      // link chéo bài học/lab/bug: nạp lười nhóm 'related' (không chặn route), xong thì điền vào các câu đang mở
      if (!window.RELATED && App.need) App.need(['related']).then(fillXlinks).catch(() => {});
      syncExpandButtons(all);
      keyCleanup = App.onKey(function (e) {
        if (!rootEl) return;
        if (e.key === '/') {
          e.preventDefault();
          const s = document.getElementById('bankSearch');
          if (s) { s.focus(); s.select(); }
          return;
        }
        if (e.key === 'e' || e.key === 'E') {
          const btn = document.getElementById('bankExpandAll');
          if (btn) toggleAll(btn.dataset.mode === 'close' ? 'close' : 'open');
          return;
        }
        if (e.key === 'f' || e.key === 'F') {
          const t = document.getElementById('bankFiltersToggle');
          if (t) t.click();
        }
      });

      return () => {
        clearTimeout(searchTimer);
        topicLoadGen++;   // bỏ mọi lần tải câu hỏi còn đang bay
        if (mic) stopMic();
        if (keyCleanup) keyCleanup();
        keyCleanup = null;
        if (lastOpenId) saveReadPos(lastOpenId);
        rootEl = null;
      };
    },
  });
})();
