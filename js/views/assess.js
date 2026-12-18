/*
 * View "assess" (T3052) — placement test → target company → personal week-by-week plan.
 *   #/assess : 1 profile · 2 test (quiz items picked by window.ASSESS, js/data/assess.js) · 3 result
 *              4 company (window.COMPANIES focus) · 5 plan (window.PATH stages, respects `requires`)
 * Saved in App.store.data.assess = { history: [{at, seed, profile, answers, scores, overall, level, company}],
 *   plan: {companyId, companyName, createdAt, profile, hours, timeline, totalMinutes, stages, weeks}, updatedAt }.
 * No AI call. Scoring + plan rules: docs/ASSESS.md. Pure helpers are exposed as App.assess for Node checks.
 */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'assess.title': 'Kiểm tra năng lực',
      'assess.heading': '🎯 Kiểm tra năng lực đầu vào',
      'assess.intro': 'Khoảng {min} phút, {n} câu trắc nghiệm chia theo {a} mảng kỹ năng. Kết quả dùng để chọn công ty mục tiêu và tạo lộ trình học theo tuần cho riêng bạn.',
      'assess.steps': 'Các bước',
      'assess.step1': 'Hồ sơ', 'assess.step2': 'Bài test', 'assess.step3': 'Kết quả', 'assess.step4': 'Công ty', 'assess.step5': 'Lộ trình',
      'assess.profile': 'Bước 1 — Hồ sơ của bạn (30 giây)',
      'assess.years': 'Số năm kinh nghiệm', 'assess.current': 'Bạn tự đánh giá level hiện tại', 'assess.target': 'Level mục tiêu',
      'assess.hours': 'Số giờ học mỗi tuần', 'assess.weeks': 'Muốn sẵn sàng trong (tuần)',
      'assess.start': 'Bắt đầu bài test', 'assess.loading': 'Đang tải câu hỏi…',
      'assess.noQuiz': 'Chưa tải được câu trắc nghiệm. Kiểm tra kết nối rồi thử lại.',
      'assess.tip': 'Không biết thì bấm "Bỏ qua" thay vì đoán: kết quả sẽ sát năng lực thật hơn.',
      'assess.q': 'Câu {i}/{n}', 'assess.answered': 'Đã trả lời {n}/{total}',
      'assess.pickN': 'Chọn {n} đáp án', 'assess.prev': '← Câu trước', 'assess.next': 'Câu tiếp', 'assess.skip': 'Bỏ qua',
      'assess.finish': 'Nộp bài', 'assess.keys': 'Phím: {k1}–{k4} chọn, {enter} hoặc {right} sang câu tiếp, {left} quay lại.',
      'assess.timerAria': 'Thời gian đã làm', 'assess.overtime': 'Đã quá {min} phút gợi ý — cứ làm tiếp, không bị dừng.',
      'assess.result': 'Bước 3 — Kết quả', 'assess.overall': 'Điểm tổng', 'assess.levelEst': 'Ước lượng level',
      'assess.selfLevel': 'Bạn tự đánh giá: {self} · mục tiêu: {target}',
      'assess.gapUp': 'Còn cách mục tiêu {target}: tập trung vào các mảng yếu bên dưới.',
      'assess.gapOk': 'Đã ở mức mục tiêu: lộ trình sẽ chủ yếu ôn nhanh và đào sâu theo công ty.',
      'assess.byArea': 'Điểm theo mảng', 'assess.strengths': 'Điểm mạnh', 'assess.weaknesses': 'Cần cải thiện',
      'assess.none': 'Chưa có mảng nào.', 'assess.review': 'Xem lại từng câu ({n})',
      'assess.yourPick': 'Bạn chọn:', 'assess.correct': 'Đáp án đúng:', 'assess.skipped': '(bỏ qua)',
      'assess.toCompany': 'Tiếp: chọn công ty mục tiêu',
      'assess.company': 'Bước 4 — Công ty mục tiêu',
      'assess.companyHint': 'Lộ trình sẽ ưu tiên các mảng công ty hay hỏi mà bạn đang yếu (khoảng cách = trọng số công ty × độ yếu).',
      'assess.general': 'Chưa chọn công ty / chung', 'assess.generalDesc': 'Lộ trình chỉ dựa trên điểm yếu của bạn.',
      'assess.search': 'Tìm công ty…', 'assess.gap': 'Khoảng cách lớn nhất', 'assess.toPlan': 'Tạo lộ trình',
      'assess.plan': 'Bước 5 — Lộ trình cá nhân', 'assess.myPlan': 'Lộ trình của bạn',
      'assess.planSum': '{weeks} tuần · khoảng {hours} giờ · {perWeek} giờ/tuần', 'assess.planFor': 'Mục tiêu: {target} · {company}',
      'assess.over': 'Với {hours} giờ/tuần cần {weeks} tuần, dài hơn mục tiêu {timeline} tuần. Để kịp, tăng lên khoảng {need} giờ/tuần hoặc chấp nhận các tuần đánh dấu "sau hạn".',
      'assess.fits': 'Vừa trong mục tiêu {timeline} tuần.',
      'assess.week': 'Tuần {n}', 'assess.thisWeek': 'Tuần này', 'assess.afterDeadline': 'sau hạn', 'assess.min': '{n} phút', 'assess.hoursShort': '{n} giờ',
      'assess.stagesH': 'Các chặng trong lộ trình', 'assess.modeFull': 'Học đầy đủ', 'assess.modeReview': 'Ôn nhanh', 'assess.modeSkip': 'Bỏ qua',
      'assess.whyStrong': 'đã vững ({s})', 'assess.whyOptional': 'tuỳ chọn, công ty không cần', 'assess.whyLater': 'để sau khi lên level mục tiêu',
      'assess.focusTag': 'công ty hay hỏi', 'assess.untested': 'chưa kiểm tra',
      'assess.itemQuestions': 'Câu chốt chặng: {title} ({n} câu)', 'assess.itemReview': 'Ôn flashcard: {title} ({n} câu)', 'assess.itemQuiz': 'Trắc nghiệm: {title}',
      'assess.save': 'Lưu lộ trình', 'assess.saved': 'Đã lưu lộ trình. Bảng điều khiển và trang Lộ trình học sẽ nhắc bạn tuần hiện tại.',
      'assess.retake': 'Làm lại test', 'assess.changeCompany': 'Đổi công ty', 'assess.openPath': 'Mở lộ trình học',
      'assess.lastTest': 'Bài test gần nhất ({date})', 'assess.empty': 'Chưa có chặng nào để xếp lịch.',
      'assess.back': '← Quay lại',
      'assess.reset': '🔄 Đặt lại lộ trình',
      'assess.resetForm': 'Đặt lại lộ trình',
      'assess.resetStart': 'Ngày bắt đầu',
      'assess.resetWeeks': 'Số tuần muốn hoàn thành',
      'assess.resetDone': 'Bỏ các mục đã hoàn thành',
      'assess.resetSave': 'Lưu lộ trình mới',
      'assess.resetCancel': 'Huỷ',
      'assess.resetWarn': 'Mỗi tuần ~{x} giờ (~{y} phút/ngày), trước đây {z} giờ',
      'assess.resetLoad': 'Mỗi tuần ~{x} giờ (~{y} phút/ngày), trước đây {z} giờ',
      'assess.resetConfirm': 'Đặt lại lộ trình thành {weeks} tuần, bắt đầu {date}? Kết quả bài test (scores) được giữ; chỉ lộ trình thay đổi.',
      'assess.resetError': 'Ngày hoặc số tuần không hợp lệ.',
      'assess.resetEmpty': 'Không còn mục nào để xếp lịch.',
    },
    en: {
      'assess.title': 'Skill assessment',
      'assess.heading': '🎯 Placement skill assessment',
      'assess.intro': 'About {min} minutes, {n} multiple-choice questions across {a} skill areas. The result picks your target company and builds a week-by-week plan just for you.',
      'assess.steps': 'Steps',
      'assess.step1': 'Profile', 'assess.step2': 'Test', 'assess.step3': 'Result', 'assess.step4': 'Company', 'assess.step5': 'Plan',
      'assess.profile': 'Step 1 — Your profile (30 seconds)',
      'assess.years': 'Years of experience', 'assess.current': 'Your current level (self-estimate)', 'assess.target': 'Target level',
      'assess.hours': 'Study hours per week', 'assess.weeks': 'Ready within (weeks)',
      'assess.start': 'Start the test', 'assess.loading': 'Loading questions…',
      'assess.noQuiz': 'Could not load the quiz questions. Check your connection and try again.',
      'assess.tip': 'If you do not know, press "Skip" instead of guessing: the result will match your real level better.',
      'assess.q': 'Question {i}/{n}', 'assess.answered': 'Answered {n}/{total}',
      'assess.pickN': 'Choose {n} answers', 'assess.prev': '← Previous', 'assess.next': 'Next', 'assess.skip': 'Skip',
      'assess.finish': 'Submit', 'assess.keys': 'Keys: {k1}–{k4} choose, {enter} or {right} next, {left} back.',
      'assess.timerAria': 'Time spent', 'assess.overtime': 'Past the suggested {min} minutes — keep going, nothing stops.',
      'assess.result': 'Step 3 — Result', 'assess.overall': 'Overall score', 'assess.levelEst': 'Estimated level',
      'assess.selfLevel': 'Self-estimate: {self} · target: {target}',
      'assess.gapUp': 'Below your {target} target: focus on the weak areas below.',
      'assess.gapOk': 'At your target level: the plan is mostly quick review plus company-specific depth.',
      'assess.byArea': 'Score by area', 'assess.strengths': 'Strengths', 'assess.weaknesses': 'Needs work',
      'assess.none': 'None yet.', 'assess.review': 'Review each question ({n})',
      'assess.yourPick': 'Your answer:', 'assess.correct': 'Correct answer:', 'assess.skipped': '(skipped)',
      'assess.toCompany': 'Next: choose a target company',
      'assess.company': 'Step 4 — Target company',
      'assess.companyHint': 'The plan favours areas the company asks about where you are weak (gap = company weight × weakness).',
      'assess.general': 'No company / general', 'assess.generalDesc': 'The plan follows your weak areas only.',
      'assess.search': 'Search companies…', 'assess.gap': 'Biggest gaps', 'assess.toPlan': 'Build my plan',
      'assess.plan': 'Step 5 — Personal plan', 'assess.myPlan': 'Your plan',
      'assess.planSum': '{weeks} weeks · about {hours} hours · {perWeek} h/week', 'assess.planFor': 'Target: {target} · {company}',
      'assess.over': 'At {hours} h/week this takes {weeks} weeks, longer than your {timeline}-week goal. To make it, go to about {need} h/week or accept the weeks marked "after deadline".',
      'assess.fits': 'Fits your {timeline}-week goal.',
      'assess.week': 'Week {n}', 'assess.thisWeek': 'This week', 'assess.afterDeadline': 'after deadline', 'assess.min': '{n} min', 'assess.hoursShort': '{n} h',
      'assess.stagesH': 'Stages in the plan', 'assess.modeFull': 'Full study', 'assess.modeReview': 'Quick review', 'assess.modeSkip': 'Skipped',
      'assess.whyStrong': 'already strong ({s})', 'assess.whyOptional': 'optional, not needed for the company', 'assess.whyLater': 'after you reach the target level',
      'assess.focusTag': 'company focus', 'assess.untested': 'not tested',
      'assess.itemQuestions': 'Key questions: {title} ({n})', 'assess.itemReview': 'Flashcard review: {title} ({n})', 'assess.itemQuiz': 'Quiz: {title}',
      'assess.save': 'Save plan', 'assess.saved': 'Plan saved. The dashboard and the learning path will remind you of the current week.',
      'assess.retake': 'Retake the test', 'assess.changeCompany': 'Change company', 'assess.openPath': 'Open learning path',
      'assess.lastTest': 'Latest test ({date})', 'assess.empty': 'Nothing to schedule.',
      'assess.back': '← Back',
      'assess.reset': '🔄 Reset plan',
      'assess.resetForm': 'Reset plan',
      'assess.resetStart': 'Start date',
      'assess.resetWeeks': 'Number of weeks to finish',
      'assess.resetDone': 'Skip completed items',
      'assess.resetSave': 'Save new plan',
      'assess.resetCancel': 'Cancel',
      'assess.resetWarn': 'About {x} h per week (~{y} min/day), previously {z} h',
      'assess.resetLoad': 'About {x} h per week (~{y} min/day), previously {z} h',
      'assess.resetConfirm': 'Reset the plan to {weeks} weeks starting {date}? Your test scores are kept; only the plan changes.',
      'assess.resetError': 'Invalid date or number of weeks.',
      'assess.resetEmpty': 'There are no items left to schedule.',
    },
  });

  const esc = App.esc;
  const tr = (k, v) => App.t('assess.' + k, v);
  const cfg = () => window.ASSESS || { areas: [], levels: {}, plan: {} };
  const WEEK = 7 * 86400000;
  const LEVEL_IDS = ['mid', 'senior', 'lead'];
  const levelLabel = id => App.LEVELS[id] || id;
  const areaName = a => (App.lang === 'en' && a.en) ? a.en : a.name;
  const clsOf = p => (p >= 75 ? 'ok' : p >= 50 ? 'warn' : 'bad');
  const fmtTime = sec => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  const mdInline = s => App.md(s).replace(/^<p>/, '').replace(/<\/p>$/, '');

  // ---------- pure helpers (also used by the Node check) ----------
  /** mulberry32: small seeded PRNG so the same seed builds the same test. */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function sshuffle(arr, r) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }

  /** Pick count items per area (round-robin over its topics, fallback topics when short), shuffle order and options. */
  function buildTest(quiz, seed) {
    const C = cfg(), r = rng(seed);
    const byTopic = {};
    quiz.slice().sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)).forEach(q => {
      if (!q || !Array.isArray(q.options)) return;
      (byTopic[q.topic] || (byTopic[q.topic] = [])).push(q);
    });
    Object.keys(byTopic).forEach(t => { byTopic[t] = sshuffle(byTopic[t], r); });
    const used = new Set(), out = [];
    const mix = Array.isArray(C.levelMix) && C.levelMix.length ? C.levelMix : ['mid', 'senior', 'lead'];
    C.areas.forEach(area => {
      const want = area.count || 3, maxMulti = C.maxMultiPerArea == null ? 1 : C.maxMultiPerArea;
      let multi = 0;
      const picked = [];
      const accept = q => { if (q.multi === true) multi++; used.add(q.id); picked.push(q); };
      const okMulti = q => !(q.multi === true && multi >= maxMulti);
      // Round-robin over topics (the original selection). `filter` limits it to some items (tagged-level fill).
      const roundRobin = (topics, filter) => {
        const queues = topics.map(t => (byTopic[t] || []).filter(q => !used.has(q.id) && (!filter || filter(q))));
        let progress = true;
        while (picked.length < want && progress) {
          progress = false;
          for (const qs of queues) {
            if (picked.length >= want) break;
            while (qs.length) {
              const q = qs.shift();
              if (used.has(q.id)) continue;
              if (!okMulti(q)) continue;
              accept(q); progress = true;
              break;
            }
          }
        }
      };
      // Level mix (only when some item of these topics has a level): one slot per entry of levelMix, each filled
      // with an item of that level, rotating over topics; unfilled slots take untagged items, then any item.
      const take = topics => {
        const tagged = topics.some(t => (byTopic[t] || []).some(q => LEVEL_IDS.indexOf(q.level) >= 0));
        if (!tagged) { roundRobin(topics); return; }
        let ti = 0;
        mix.slice(0, want).forEach(lv => {
          if (picked.length >= want) return;
          for (let k = 0; k < topics.length; k++) {
            const t = topics[(ti + k) % topics.length];
            const q = (byTopic[t] || []).find(x => !used.has(x.id) && x.level === lv && okMulti(x));
            if (q) { accept(q); ti = (ti + k + 1) % topics.length; return; }
          }
        });
        if (picked.length < want) roundRobin(topics, q => LEVEL_IDS.indexOf(q.level) < 0);
        if (picked.length < want) roundRobin(topics);
      };
      take(area.topics || []);
      if (picked.length < want) take(area.fallback || []);
      picked.forEach(q => out.push(prepare(q, area.id, r)));
    });
    return sshuffle(out, r);
  }
  function prepare(q, areaId, r) {
    const ans = Array.isArray(q.answer) ? q.answer : [q.answer];
    const base = q.options.map((text, i) => ({ text, orig: i }));
    const opts = App.quizKeepOrder(q) ? base : sshuffle(base, r);   // letter references in q/explain/options: keep authored order
    return { q, area: areaId, multi: q.multi === true, options: opts,
      answers: opts.map((o, i) => (ans.indexOf(o.orig) >= 0 ? i : -1)).filter(i => i >= 0) };
  }

  /** 0..1 credit: single = exact; multi = (right − wrong picks) / answers, floor 0. */
  function credit(item, picks) {
    if (!picks || !picks.length) return 0;
    if (!item.multi) return picks.length === 1 && item.answers.indexOf(picks[0]) >= 0 ? 1 : 0;
    const right = picks.filter(i => item.answers.indexOf(i) >= 0).length;
    return Math.max(0, (right - (picks.length - right)) / item.answers.length);
  }

  /** Weight of an item in its area score: by quiz level (levelWeight), untagged = 1. */
  function itemWeight(q) {
    const W = cfg().levelWeight || {};
    return q && LEVEL_IDS.indexOf(q.level) >= 0 && W[q.level] > 0 ? W[q.level] : 1;
  }
  /** Area scores 0–100 (credit weighted by item level), weighted overall, level estimate, strengths/weaknesses.
   *  levelAcc = % credit on the senior-/lead-tagged items, kept only when at least levels.minLevelItems were asked. */
  function score(items, picks) {
    const sum = {}, cnt = {}, lvSum = {}, lvCnt = {};
    items.forEach((it, i) => {
      const c = credit(it, picks[i]), w = itemWeight(it.q);
      sum[it.area] = (sum[it.area] || 0) + w * c;
      cnt[it.area] = (cnt[it.area] || 0) + w;
      const lv = it.q && it.q.level;
      if (LEVEL_IDS.indexOf(lv) >= 0) { lvSum[lv] = (lvSum[lv] || 0) + c; lvCnt[lv] = (lvCnt[lv] || 0) + 1; }
    });
    const scores = {};
    Object.keys(cnt).forEach(a => { scores[a] = Math.round((sum[a] / cnt[a]) * 100); });
    const L = cfg().levels || {}, minN = L.minLevelItems || 3;
    let levelAcc = null;
    ['senior', 'lead'].forEach(lv => {
      if ((lvCnt[lv] || 0) >= minN) (levelAcc || (levelAcc = {}))[lv] = Math.round((lvSum[lv] / lvCnt[lv]) * 100);
    });
    return summarize(scores, levelAcc);
  }
  function summarize(scores, levelAcc) {
    const C = cfg();
    let w = 0, tot = 0;
    C.areas.forEach(a => { if (scores[a.id] == null) return; const k = a.weight || 1; w += k; tot += k * scores[a.id]; });
    const overall = w ? Math.round(tot / w) : 0;
    const L = C.levels || {};
    // hard-item gate: only when the test had enough tagged items (levelAcc from score(), or saved in history)
    const acc = levelAcc || {};
    const passLead = acc.lead == null || acc.lead >= (L.leadItems == null ? 50 : L.leadItems);
    const passSenior = acc.senior == null || acc.senior >= (L.seniorItems == null ? 50 : L.seniorItems);
    const level = overall >= L.lead && (scores.arch == null || scores.arch >= L.leadArch) && passLead && passSenior ? 'lead'
      : overall >= L.senior && passSenior ? 'senior' : 'mid';
    const tested = C.areas.filter(a => scores[a.id] != null);
    return {
      scores, overall, level, levelAcc: levelAcc || null,
      strengths: tested.filter(a => scores[a.id] >= C.strongAt).sort((x, y) => scores[y.id] - scores[x.id]).map(a => a.id),
      weaknesses: tested.filter(a => scores[a.id] < C.weakBelow).sort((x, y) => scores[x.id] - scores[y.id]).map(a => a.id),
    };
  }

  /** Company gap per area = (1 + boost if the company focuses on it) × weakness, biggest first. */
  function gaps(scores, company) {
    const C = cfg(), focus = new Set((company && company.focus) || []), boost = (C.plan && C.plan.companyBoost) || 1;
    return C.areas.map(a => {
      const s = scores[a.id] == null ? (C.plan.untestedScore || 50) : scores[a.id];
      const inFocus = (a.topics || []).some(t => focus.has(t));
      return { id: a.id, score: s, inFocus, gap: Math.round((100 - s) * (inFocus ? 1 + boost : 1)) };
    }).sort((x, y) => y.gap - x.gap);
  }

  /** Ordered week-by-week plan from window.PATH. See docs/ASSESS.md. */
  function buildPlan(scores, profile, company, opts) {
    const C = cfg(), P = C.plan || {};
    const stagesSrc = (opts && opts.stages) || window.PATH || [];
    const lessonList = (opts && opts.lessons) || App.lite('lessons');
    const isKnown = (opts && opts.isKnown) || (id => App.store.getStatus(id) === 'known');
    const lessonMap = new Map(lessonList.map(l => [l.id, l]));
    const topicIds = new Set(App.topics().map(t => t.id));
    const topicArea = {};
    C.areas.forEach(a => (a.topics || []).forEach(t => { (topicArea[t] || (topicArea[t] = [])).push(a.id); }));
    const focus = new Set((company && company.focus) || []);
    const boost = P.companyBoost || 1;
    const stages = stagesSrc.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    const info = stages.map(s => {
      const qt = s.quizTopics || [];
      const areas = [...new Set(qt.reduce((acc, t) => acc.concat(topicArea[t] || []), []))].filter(a => scores[a] != null);
      const sc = areas.length ? Math.round(areas.reduce((n, a) => n + scores[a], 0) / areas.length) : null;
      const eff = sc == null ? (P.untestedScore || 50) : sc;
      const inFocus = qt.some(t => focus.has(t));
      let mode = 'full', why = '';
      if ((P.optionalStages || []).indexOf(s.id) >= 0 && !inFocus) { mode = 'skip'; why = 'optional'; }
      else if (profile.target === 'mid' && s.phase === P.seniorPhase && !inFocus) { mode = 'skip'; why = 'later'; }
      else if (sc != null && sc >= P.skipAt && !inFocus) { mode = 'skip'; why = 'strong'; }
      else if (sc != null && sc >= P.reviewAt) { mode = 'review'; why = 'strong'; }
      const qTopic = (() => {
        const first = (s.questions || [])[0];
        const t = first ? String(first).replace(/-\d+$/, '') : '';
        return topicIds.has(t) ? t : (qt.find(x => topicIds.has(x)) || 'all');
      })();
      return { s, score: sc, inFocus, mode, why, qTopic, priority: ((100 - eff) / 100) * (inFocus ? 1 + boost : 1) };
    });
    // Kahn order over scheduled stages: a require is met when the required stage is not studied in full
    // (skipped/review = already strong) or is already placed. Among available stages: full before review,
    // then highest priority (weak × company focus), then path order.
    // already strong everywhere: nothing left in full/review → quick review of every non-optional stage instead of an empty plan
    if (!info.some(x => x.mode !== 'skip')) info.forEach(x => { if (x.why !== 'optional') x.mode = 'review'; });
    const sched = info.filter(x => x.mode !== 'skip');
    const full = new Set(sched.filter(x => x.mode === 'full').map(x => x.s.id));
    const placed = new Set(), order = [];
    while (order.length < sched.length) {
      const avail = sched.filter(x => !placed.has(x.s.id) && (x.s.requires || []).every(r => !full.has(r) || placed.has(r)));
      if (!avail.length) { sched.forEach(x => { if (!placed.has(x.s.id)) { placed.add(x.s.id); order.push(x); } }); break; }
      avail.sort((a, b) => (a.mode === 'review') - (b.mode === 'review') || b.priority - a.priority || (a.s.order || 0) - (b.s.order || 0));
      placed.add(avail[0].s.id); order.push(avail[0]);
    }
    // items in study order, then pack into weeks of `hours`
    const items = [];
    order.forEach(x => {
      const st = x.s.id, title = x.s.title;
      if (x.mode === 'full') {
        (x.s.lessons || []).forEach(id => {
          const l = lessonMap.get(id);
          if (!l || isKnown(id)) return;
          items.push({ k: 'lesson', id, t: l.title || id, m: Number(l.minutes) > 0 ? Number(l.minutes) : P.lessonMinutes || 25, st });
        });
      }
      const nq = (x.s.questions || []).length;
      if (nq) items.push({ k: x.mode === 'full' ? 'questions' : 'review', id: x.qTopic, n: nq, t: title, m: nq * (P.questionMinutes || 12), st });
      items.push({ k: 'quiz', id: (x.s.quizTopics || [])[0] || '', t: title, m: P.quizMinutes || 20, st });
    });
    const hours = Math.max(1, Number(profile.hours) || 1);
    const cap = hours * 60, weeks = [];
    let cur = null;
    items.forEach(it => {
      if (!cur || (cur.m + it.m > cap && cur.items.length)) { cur = { n: weeks.length + 1, m: 0, items: [] }; weeks.push(cur); }
      cur.items.push(it); cur.m += it.m;
    });
    const timeline = Math.max(1, Number(profile.weeks) || 1);
    weeks.forEach(wk => { if (wk.n > timeline) wk.over = true; });
    const totalMinutes = items.reduce((n, it) => n + it.m, 0);
    return {
      companyId: company ? company.id : '', companyName: company ? company.name : '',
      createdAt: Date.now(), profile: Object.assign({}, profile), hours, timeline, totalMinutes,
      needHours: Math.ceil(totalMinutes / 60 / timeline),
      stages: info.map(x => ({ id: x.s.id, title: x.s.title, mode: x.mode, why: x.why, score: x.score, inFocus: x.inFocus,
        rank: order.indexOf(x) })),
      weeks,
    };
  }

  // ---------- plan reset (T4004) ----------
  function localDate(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function parseDateInput(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ''));
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!isFinite(d.getTime()) || d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
    return App.startOfDay(d.getTime());
  }
  /** Greedy pack in the given order into weeks of at most `cap` minutes (the buildPlan rule).
   *  Returns { weeks: [{n,m,items}], totalMinutes, cap }; cap = ceil(total / n). Items are never split.
   *  The result has exactly `n` weeks: if the greedy pass needs more weeks (an item/bin is infeasible),
   *  adjacent weeks with the smallest total are merged (order kept); if the content is shorter than the
   *  request, the remaining weeks are empty. */
  function rebalance(items, n) {
    const list = (items || []).slice();
    const count = Math.max(1, Math.floor(Number(n) || 1));
    const total = list.reduce((s, it) => s + (Number(it && it.m) || 0), 0);
    const cap = Math.ceil(total / count);
    const weeks = [];
    let cur = null;
    list.forEach(it => {
      const m = Number(it && it.m) || 0;
      if (!cur || (cur.items.length && cur.m + m > cap)) {
        cur = { n: weeks.length + 1, m: 0, items: [] };
        weeks.push(cur);
      }
      cur.items.push(it);
      cur.m += m;
    });
    while (weeks.length > count) {
      let at = -1, sum = Infinity;
      for (let i = 0; i < weeks.length - 1; i++) {
        const s = weeks[i].m + weeks[i + 1].m;
        if (s < sum) { sum = s; at = i; }
      }
      if (at < 0) break;
      weeks[at].items = weeks[at].items.concat(weeks[at + 1].items);
      weeks[at].m += weeks[at + 1].m;
      weeks.splice(at + 1, 1);
    }
    while (weeks.length < count) weeks.push({ n: weeks.length + 1, m: 0, items: [] });
    weeks.forEach((w, i) => { w.n = i + 1; });
    return { weeks, totalMinutes: total, cap };
  }
  /** Drop lessons already marked known — the same 'done' criterion the plan view uses. */
  function filterCompleted(items, isKnown) {
    const known = isKnown || (id => App.store.getStatus(id) === 'known');
    return (items || []).filter(it => !(it && it.k === 'lesson' && known(it.id)));
  }
  /** New plan object: same stages/company/profile, re-cut into `n` weeks starting at startTs (00:00 local). */
  function resetPlanState(base, items, n, startTs, now) {
    const r = rebalance(items, n);
    const total = r.totalMinutes;
    return Object.assign({}, base, {
      createdAt: startTs,
      timeline: n,
      hours: Math.ceil(r.cap / 60),
      totalMinutes: total,
      needHours: Math.ceil(total / 60 / n),
      weeks: r.weeks.map(w => ({ n: w.n, m: w.m, over: false, items: w.items })),
      resetAt: now == null ? Date.now() : now,
    });
  }

  // ---------- storage ----------
  function saved() {
    const a = App.store.data.assess;
    return a && typeof a === 'object' && !Array.isArray(a) ? a : null;
  }
  function mutate(fn) {
    const d = App.store.data;
    let a = saved();
    if (!a) a = d.assess = { history: [], plan: null, updatedAt: 0 };
    if (!Array.isArray(a.history)) a.history = [];
    fn(a);
    a.updatedAt = Date.now();
    App.store.save();
  }
  const savedPlan = () => { const a = saved(); return a && a.plan && Array.isArray(a.plan.weeks) ? a.plan : null; };
  const lastTest = () => { const a = saved(); return a && Array.isArray(a.history) && a.history[0] && a.history[0].scores ? a.history[0] : null; };
  function currentWeek(plan) {
    const n = Math.floor((Date.now() - (plan.createdAt || Date.now())) / WEEK) + 1;
    return Math.max(1, Math.min(plan.weeks.length || 1, n));
  }

  function companies() {
    const ids = new Set(App.topics().map(t => t.id));
    return App.lite('companies').map(c => ({ id: c.id, name: c.name || c.id, icon: c.icon || '🏢',
      focus: (c.focus || []).filter(t => ids.has(t)) }));
  }

  // ---------- state ----------
  const S = { step: null, profile: null, items: [], picks: [], idx: 0, startedAt: 0, seconds: 0, seed: 0,
    result: null, companyId: '', plan: null, query: '', loading: false, error: '', justSaved: false };
  let timer = null, gen = 0;

  function defaultsProfile() {
    const last = lastTest();
    const d = (cfg().plan || {}).defaults || {};
    return Object.assign({ years: 3, current: 'mid', target: 'senior', hours: 8, weeks: 16 }, d, last && last.profile ? last.profile : {});
  }

  // ---------- render pieces ----------
  function stepper(active) {
    const steps = ['step1', 'step2', 'step3', 'step4', 'step5'];
    return '<ol class="as-steps" aria-label="' + esc(tr('steps')) + '">' + steps.map((k, i) =>
      '<li class="' + (i + 1 === active ? 'is-active' : i + 1 < active ? 'is-done' : '') + '"' + (i + 1 === active ? ' aria-current="step"' : '') + '>' +
      '<span class="as-step-n">' + (i + 1) + '</span><span class="as-step-t">' + esc(tr(k)) + '</span></li>').join('') + '</ol>';
  }
  function head(active) {
    const C = cfg();
    const n = C.areas.reduce((s, a) => s + (a.count || 3), 0);
    return '<div class="page-head"><div><h1>' + esc(tr('heading')) + '</h1><p>' +
      esc(tr('intro', { min: C.minutes || 20, n, a: C.areas.length })) + '</p></div></div>' + (active ? stepper(active) : '');
  }
  function select(name, val) {
    return '<select class="select" name="' + name + '" id="as-' + name + '">' + LEVEL_IDS.map(l =>
      '<option value="' + l + '"' + (l === val ? ' selected' : '') + '>' + esc(levelLabel(l)) + '</option>').join('') + '</select>';
  }
  function profileHtml() {
    const p = S.profile || defaultsProfile();
    const b = (cfg().plan || {}).bounds || {};
    const num = (name, v, range) => '<input class="input" type="number" inputmode="numeric" name="' + name + '" id="as-' + name +
      '" value="' + esc(String(v)) + '" min="' + range[0] + '" max="' + range[1] + '" required>';
    return head(1) +
      '<form class="card as-profile" id="asProfile"><h2>' + esc(tr('profile')) + '</h2>' +
        '<div class="as-form-grid">' +
          '<label for="as-years">' + esc(tr('years')) + num('years', p.years, b.years || [0, 40]) + '</label>' +
          '<label for="as-current">' + esc(tr('current')) + select('current', p.current) + '</label>' +
          '<label for="as-target">' + esc(tr('target')) + select('target', p.target) + '</label>' +
          '<label for="as-hours">' + esc(tr('hours')) + num('hours', p.hours, b.hours || [1, 40]) + '</label>' +
          '<label for="as-weeks">' + esc(tr('weeks')) + num('weeks', p.weeks, b.weeks || [2, 52]) + '</label>' +
        '</div>' +
        '<p class="small muted">' + esc(tr('tip')) + '</p>' +
        (S.error ? '<p class="as-error small" role="alert">' + esc(S.error) + '</p>' : '') +
        '<div class="row as-actions"><button type="submit" class="btn primary lg" id="asStart"' + (S.loading ? ' disabled aria-busy="true"' : '') + '>' +
          esc(S.loading ? tr('loading') : tr('start')) + ' <kbd>Enter</kbd></button>' +
          (savedPlan() ? '<button type="button" class="btn ghost" data-act="show-saved">' + esc(tr('back')) + '</button>' : '') +
        '</div></form>';
  }
  function readProfile(form) {
    const b = (cfg().plan || {}).bounds || {};
    const clamp = (v, r, d) => { const n = Math.round(Number(v)); return isFinite(n) ? Math.max(r[0], Math.min(r[1], n)) : d; };
    const lv = v => (LEVEL_IDS.indexOf(v) >= 0 ? v : 'senior');
    const f = n => form.querySelector('[name="' + n + '"]').value;
    return { years: clamp(f('years'), b.years || [0, 40], 3), current: lv(f('current')), target: lv(f('target')),
      hours: clamp(f('hours'), b.hours || [1, 40], 8), weeks: clamp(f('weeks'), b.weeks || [2, 52], 16) };
  }

  function testHtml() {
    const it = S.items[S.idx];
    if (!it) return '';
    const C = cfg(), n = S.items.length, picks = S.picks[S.idx] || [];
    const area = C.areas.find(a => a.id === it.area);
    const answered = S.picks.filter(p => p && p.length).length;
    const over = S.seconds > (C.minutes || 20) * 60;
    const opts = it.options.map((o, i) => {
      const on = picks.indexOf(i) >= 0;
      return '<li><button type="button" class="as-opt' + (on ? ' is-picked' : '') + '" data-opt="' + i + '" aria-pressed="' + on + '">' +
        '<span class="as-opt-key">' + (it.multi ? (on ? '☑' : '☐') : (i + 1)) + '</span>' +
        '<span class="as-opt-text">' + mdInline(o.text) + '</span></button></li>';
    }).join('');
    const last = S.idx + 1 >= n;
    return head(2) +
      '<div class="card as-test-head">' +
        '<div class="as-test-top"><span class="as-count">' + esc(tr('q', { i: S.idx + 1, n })) + '</span>' +
          (area ? '<span class="badge">' + esc(area.icon + ' ' + areaName(area)) + '</span>' : '') +
          '<span class="small muted">' + esc(tr('answered', { n: answered, total: n })) + '</span>' +
          '<span class="as-timer' + (over ? ' is-over' : '') + '" id="asTimer" aria-label="' + esc(tr('timerAria')) + '">' +
            fmtTime(S.seconds) + ' / ' + (C.minutes || 20) + ':00</span></div>' +
        '<div class="progress"><i class="accent" style="width:' + Math.round((S.idx / n) * 100) + '%"></i></div>' +
        '<p class="small muted as-overtime"' + (over ? '' : ' hidden') + '>' + esc(tr('overtime', { min: C.minutes || 20 })) + '</p>' +
      '</div>' +
      '<section class="card as-q">' +
        '<div class="md as-q-text"' + (it.q.lang === 'en' ? ' lang="en"' : '') + '>' + App.md(it.q.q) + '</div>' +
        (it.multi ? '<p class="small"><span class="badge warn">' + esc(tr('pickN', { n: it.answers.length })) + '</span></p>' : '') +
        '<ul class="as-opts">' + opts + '</ul>' +
        '<div class="row as-nav">' +
          '<button type="button" class="btn" data-act="prev"' + (S.idx ? '' : ' disabled') + '>' + esc(tr('prev')) + ' <kbd>←</kbd></button>' +
          (last ? '' : picks.length ? '<button type="button" class="btn primary" data-act="next">' + esc(tr('next')) + ' <kbd>Enter</kbd></button>'
            : '<button type="button" class="btn ghost" data-act="next">' + esc(tr('skip')) + ' <kbd>→</kbd></button>') +
          '<button type="button" class="btn' + (last ? ' primary' : ' ghost') + '" data-act="finish">' + esc(tr('finish')) + (last ? ' <kbd>Enter</kbd>' : '') + '</button>' +
        '</div>' +
        '<p class="small muted">' + tr('keys', { k1: '<kbd>1</kbd>', k4: '<kbd>' + Math.min(9, it.options.length) + '</kbd>', enter: '<kbd>Enter</kbd>', right: '<kbd>→</kbd>', left: '<kbd>←</kbd>' }) + '</p>' +
      '</section>';
  }

  function barsHtml(scores) {
    return cfg().areas.map(a => {
      const v = scores[a.id];
      const p = v == null ? 0 : v;
      return '<div class="as-bar-row"><span class="as-bar-label">' + esc(a.icon + ' ' + areaName(a)) + '</span>' +
        '<span class="progress" role="img" aria-label="' + esc(areaName(a) + ': ' + (v == null ? tr('untested') : p + '/100')) + '"><i class="' + clsOf(p) + '" style="width:' + p + '%"></i></span>' +
        '<span class="as-bar-val">' + (v == null ? '–' : p) + '</span></div>';
    }).join('');
  }
  function areaList(ids) {
    const C = cfg();
    if (!ids.length) return '<p class="small muted">' + esc(tr('none')) + '</p>';
    return '<ul class="as-list">' + ids.map(id => { const a = C.areas.find(x => x.id === id); return a ? '<li>' + esc(a.icon + ' ' + areaName(a)) + '</li>' : ''; }).join('') + '</ul>';
  }
  function summaryHtml(R, profile) {
    const lvIdx = LEVEL_IDS.indexOf(R.level), tgIdx = LEVEL_IDS.indexOf(profile.target);
    return '<section class="card as-summary">' +
        '<div class="as-score"><div class="as-score-num ' + clsOf(R.overall) + '">' + R.overall + '</div><div class="small muted">' + esc(tr('overall')) + ' / 100</div></div>' +
        '<div class="as-level"><div class="small muted">' + esc(tr('levelEst')) + '</div><div class="as-level-v">' + esc(levelLabel(R.level)) + '</div>' +
          '<div class="small muted">' + esc(tr('selfLevel', { self: levelLabel(profile.current), target: levelLabel(profile.target) })) + '</div>' +
          '<p class="small">' + esc(lvIdx < tgIdx ? tr('gapUp', { target: levelLabel(profile.target) }) : tr('gapOk')) + '</p></div>' +
      '</section>' +
      '<section class="card"><h3>' + esc(tr('byArea')) + '</h3>' + barsHtml(R.scores) + '</section>' +
      '<div class="as-sw"><section class="card"><h3>💪 ' + esc(tr('strengths')) + '</h3>' + areaList(R.strengths) + '</section>' +
        '<section class="card"><h3>🔧 ' + esc(tr('weaknesses')) + '</h3>' + areaList(R.weaknesses) + '</section></div>';
  }
  function reviewHtml() {
    if (!S.items.length) return '';
    const C = cfg();
    const rows = S.items.map((it, i) => {
      const picks = S.picks[i] || [], c = credit(it, picks);
      const area = C.areas.find(a => a.id === it.area);
      const txt = list => list.map(k => mdInline(it.options[k].text)).join(' · ');
      return '<details class="card as-rev"><summary><span class="badge ' + (c >= 1 ? 'ok' : c > 0 ? 'warn' : 'bad') + '">' + (c >= 1 ? '✓' : c > 0 ? '½' : '✗') + '</span> ' +
        '<span class="as-rev-q">' + (i + 1) + '. ' + esc(String(it.q.q).replace(/\{\{|\}\}|\*\*/g, '').slice(0, 140)) + '</span>' +
        (area ? ' <span class="badge">' + esc(areaName(area)) + '</span>' : '') +
        (LEVEL_IDS.indexOf(it.q.level) >= 0 ? ' <span class="badge">' + esc(levelLabel(it.q.level)) + '</span>' : '') + '</summary>' +
        '<div class="as-rev-body"><div class="md"' + (it.q.lang === 'en' ? ' lang="en"' : '') + '>' + App.md(it.q.q) + '</div>' +
        '<p class="small"><b>' + esc(tr('yourPick')) + '</b> ' + (picks.length ? txt(picks) : esc(tr('skipped'))) + '</p>' +
        '<p class="small"><b>' + esc(tr('correct')) + '</b> ' + txt(it.answers) + '</p>' +
        '<div class="md">' + App.md(it.q.explain || '') + '</div></div></details>';
    }).join('');
    return '<section class="as-review"><h3>' + esc(tr('review', { n: S.items.length })) + '</h3>' + rows + '</section>';
  }
  function resultHtml() {
    const saved = savedPlan();
    return head(3) + '<h2 class="as-h2">' + esc(tr('result')) + '</h2>' + summaryHtml(S.result, S.profile) +
      '<div class="row as-actions"><button type="button" class="btn primary lg" data-act="to-company">' + esc(tr('toCompany')) + ' <kbd>Enter</kbd></button>' +
      (saved ? '<button type="button" class="btn ghost" data-act="reset-plan">' + esc(tr('reset')) + '</button>' : '') +
      '<button type="button" class="btn ghost" data-act="retake">' + esc(tr('retake')) + '</button></div>' + reviewHtml() +
      (S.resetOpen ? resetFormHtml(saved) : '');
  }

  function gapHtml() {
    const C = cfg(), list = companies(), co = list.find(c => c.id === S.companyId) || null;
    const g = gaps(S.result.scores, co).slice(0, 5);
    return '<div class="as-gaps"><h3>' + esc(tr('gap')) + (co ? ': ' + esc(co.name) : '') + '</h3><ol>' + g.map(x => {
      const a = C.areas.find(y => y.id === x.id);
      return '<li><span>' + esc(a.icon + ' ' + areaName(a)) + '</span> <span class="badge ' + clsOf(x.score) + '">' + x.score + '</span>' +
        (x.inFocus ? ' <span class="badge accent">' + esc(tr('focusTag')) + '</span>' : '') + '</li>';
    }).join('') + '</ol></div>';
  }
  function companyHtml() {
    const q = S.query.trim().toLowerCase();
    const list = companies().filter(c => !q || c.name.toLowerCase().indexOf(q) >= 0 || c.id.indexOf(q) >= 0);
    const card = (id, name, icon, body) => '<button type="button" class="card as-co' + (S.companyId === id ? ' is-on' : '') + '" data-co="' + esc(id) + '" aria-pressed="' + (S.companyId === id) + '">' +
      '<span class="as-co-name">' + esc(icon + ' ' + name) + '</span>' + body + '</button>';
    const cards = card('', tr('general'), '🧭', '<span class="small muted">' + esc(tr('generalDesc')) + '</span>') +
      list.map(c => card(c.id, c.name, c.icon, '<span class="chips as-co-focus">' + c.focus.map(t => '<span class="chip">' + esc(App.topic(t).name) + '</span>').join('') + '</span>')).join('');
    return head(4) + '<h2 class="as-h2">' + esc(tr('company')) + '</h2><p class="small muted">' + esc(tr('companyHint')) + '</p>' +
      '<div class="row as-co-tools"><input class="input" type="search" id="asSearch" placeholder="' + esc(tr('search')) + '" aria-label="' + esc(tr('search')) + '" value="' + esc(S.query) + '">' +
      '<button type="button" class="btn primary" data-act="to-plan">' + esc(tr('toPlan')) + ' <kbd>Enter</kbd></button>' +
      '<button type="button" class="btn ghost" data-act="back-result">' + esc(tr('back')) + '</button></div>' +
      '<div id="asGap">' + gapHtml() + '</div>' +
      '<div class="as-co-grid" id="asCoGrid">' + cards + '</div>';
  }

  function itemHtml(it) {
    const done = it.k === 'lesson' && App.store.getStatus(it.id) === 'known';
    const href = it.k === 'lesson' ? '#/learn/' + encodeURIComponent(it.id) : it.k === 'questions' ? '#/bank/' + encodeURIComponent(it.id)
      : it.k === 'review' ? '#/flash/' + encodeURIComponent(it.id) : '#/quiz';
    const icon = it.k === 'lesson' ? '📖' : it.k === 'questions' ? '📚' : it.k === 'review' ? '🃏' : '✅';
    const label = it.k === 'lesson' ? it.t : it.k === 'questions' ? tr('itemQuestions', { title: it.t, n: it.n })
      : it.k === 'review' ? tr('itemReview', { title: it.t, n: it.n }) : tr('itemQuiz', { title: it.t });
    return '<li class="' + (done ? 'is-done' : '') + '"><a href="' + esc(href) + '"><span aria-hidden="true">' + (done ? '✔️' : icon) + '</span> ' + esc(label) + '</a>' +
      ' <span class="small muted">' + esc(tr('min', { n: it.m })) + '</span></li>';
  }
  function planHtml(plan, isSaved) {
    if (!plan.weeks.length) return '<div class="empty"><p>' + esc(tr('empty')) + '</p></div>';
    const cw = isSaved ? currentWeek(plan) : 0;
    const p = plan.profile || {};
    const hoursTot = Math.round(plan.totalMinutes / 6) / 10;
    const sum = '<section class="card as-plan-sum"><div><b>' + esc(tr('planSum', { weeks: plan.weeks.length, hours: hoursTot, perWeek: plan.hours })) + '</b>' +
      '<div class="small muted">' + esc(tr('planFor', { target: levelLabel(p.target || 'senior'), company: plan.companyName || tr('general') })) + '</div></div>' +
      '<p class="small ' + (plan.weeks.length > plan.timeline ? 'as-warn' : 'muted') + '">' +
        esc(plan.weeks.length > plan.timeline ? tr('over', { hours: plan.hours, weeks: plan.weeks.length, timeline: plan.timeline, need: plan.needHours })
          : tr('fits', { timeline: plan.timeline })) + '</p></section>';
    const weeks = plan.weeks.map(w => {
      const open = isSaved ? (w.n >= cw && w.n < cw + 2) : w.n <= 2;
      return '<details class="card as-week' + (w.n === cw ? ' is-now' : '') + (w.over ? ' is-over' : '') + '"' + (open ? ' open' : '') + '>' +
        '<summary><b>' + esc(tr('week', { n: w.n })) + '</b>' + (w.n === cw ? ' <span class="badge accent">' + esc(tr('thisWeek')) + '</span>' : '') +
        (w.over ? ' <span class="badge warn">' + esc(tr('afterDeadline')) + '</span>' : '') +
        ' <span class="small muted">' + esc(tr('hoursShort', { n: Math.round(w.m / 6) / 10 })) + '</span></summary>' +
        '<ul class="as-items">' + w.items.map(itemHtml).join('') + '</ul></details>';
    }).join('');
    const modeLbl = { full: tr('modeFull'), review: tr('modeReview'), skip: tr('modeSkip') };
    const modeCls = { full: 'accent', review: 'ok', skip: '' };
    const stages = (plan.stages || []).slice().sort((a, b) => (a.rank < 0) - (b.rank < 0) || a.rank - b.rank).map(s => {
      const why = s.why === 'strong' ? tr('whyStrong', { s: s.score }) : s.why === 'optional' ? tr('whyOptional') : s.why === 'later' ? tr('whyLater') : '';
      return '<li><span class="badge ' + modeCls[s.mode] + '">' + esc(modeLbl[s.mode] || s.mode) + '</span> ' +
        '<a href="#/path">' + esc(s.title) + '</a>' +
        ' <span class="small muted">' + (s.score == null ? esc(tr('untested')) : s.score + '/100') + (why ? ' · ' + esc(why) : '') + '</span>' +
        (s.inFocus ? ' <span class="badge info">' + esc(tr('focusTag')) + '</span>' : '') + '</li>';
    }).join('');
    return sum + '<div class="as-weeks">' + weeks + '</div>' +
      '<section class="card as-stages"><h3>' + esc(tr('stagesH')) + '</h3><ul class="as-list">' + stages + '</ul></section>';
  }
  function planStepHtml() {
    return head(5) + '<h2 class="as-h2">' + esc(tr('plan')) + '</h2>' +
      '<div class="row as-actions"><button type="button" class="btn primary lg" data-act="save">' + esc(tr('save')) + ' <kbd>S</kbd></button>' +
      '<button type="button" class="btn ghost" data-act="reset-plan">' + esc(tr('reset')) + '</button>' +
      '<button type="button" class="btn" data-act="to-company">' + esc(tr('changeCompany')) + '</button>' +
      '<button type="button" class="btn ghost" data-act="retake">' + esc(tr('retake')) + '</button></div>' +
      planHtml(S.plan, false) + (S.resetOpen ? resetFormHtml(S.plan) : '');
  }
  function savedHtml() {
    const plan = savedPlan(), last = lastTest();
    const sumTest = last ? '<details class="card as-last"><summary><b>' + esc(tr('lastTest', { date: App.fmtDate(last.at) })) + '</b> · ' +
      esc(tr('overall')) + ' ' + (last.overall == null ? '–' : last.overall) + ' · ' + esc(levelLabel(last.level || 'mid')) + '</summary>' +
      barsHtml(last.scores || {}) + '</details>' : '';
    return head(0) +
      (S.justSaved ? '<p class="as-ok card small" role="status">✅ ' + esc(tr('saved')) + '</p>' : '') +
      '<div class="page-head as-saved-head"><h2>🗺️ ' + esc(tr('myPlan')) + '</h2>' +
      '<div class="row"><button type="button" class="btn" data-act="change-company">' + esc(tr('changeCompany')) + '</button>' +
      '<button type="button" class="btn ghost" data-act="reset-plan">' + esc(tr('reset')) + '</button>' +
      '<button type="button" class="btn ghost" data-act="retake">' + esc(tr('retake')) + ' <kbd>R</kbd></button>' +
      '<a class="btn ghost" href="#/path">' + esc(tr('openPath')) + '</a></div></div>' +
      sumTest + planHtml(plan, true) + (S.resetOpen ? resetFormHtml(plan) : '');
  }

  // ---------- reset plan (T4004) ----------
  function resetTarget() {
    if (S.step === 'plan' && S.plan && Array.isArray(S.plan.weeks)) return S.plan;
    return savedPlan();
  }
  function resetItems(target) {
    return (target.weeks || []).reduce((acc, w) => acc.concat(w.items || []), []);
  }
  function resetNumbers(target, n, skipDone) {
    const kept = skipDone ? filterCompleted(resetItems(target)) : resetItems(target);
    if (!kept.length) return null;
    const r = rebalance(kept, n);
    const x = Math.ceil(r.cap / 60);
    return { kept, r, x, y: x * 60 / 6, z: Number(target.hours) || 0 };
  }
  function updateResetHint(root) {
    const target = resetTarget();
    const nEl = root && root.querySelector('#asResetWeeks');
    const doneEl = root && root.querySelector('#asResetDone');
    const el = root && root.querySelector('#asResetHint');
    if (!target || !nEl || !el) return;
    const n = Math.max(1, Math.round(Number(nEl.value) || 1));
    const skipDone = !(doneEl && doneEl.checked === false);
    const q = resetNumbers(target, n, skipDone);
    if (!q) { el.className = 'small as-error as-reset-hint'; el.textContent = tr('resetEmpty'); return; }
    el.className = 'small ' + (q.x > q.z ? 'as-warn' : 'muted') + ' as-reset-hint';
    el.textContent = tr(q.x > q.z ? 'resetWarn' : 'resetLoad', { x: q.x, y: q.y, z: q.z });
  }
  function resetFormHtml(target) {
    if (!target) return '';
    const oldWeeks = (target.weeks && target.weeks.length) || target.timeline || 1;
    return '<section class="card as-reset"><h3>' + esc(tr('resetForm')) + '</h3>' +
      '<div class="as-reset-grid">' +
        '<label for="asResetStart">' + esc(tr('resetStart')) +
          '<input class="input" type="date" id="asResetStart" value="' + esc(localDate(Date.now())) + '"></label>' +
        '<label for="asResetWeeks">' + esc(tr('resetWeeks')) +
          '<input class="input" type="number" id="asResetWeeks" min="1" max="' + (oldWeeks + 8) + '" value="' + oldWeeks + '"></label>' +
        '<label class="as-reset-check"><input type="checkbox" id="asResetDone" checked> ' + esc(tr('resetDone')) + '</label>' +
      '</div>' +
      '<p class="small muted as-reset-hint" id="asResetHint"></p>' +
      (S.resetError ? '<p class="as-error small" role="alert">' + esc(S.resetError) + '</p>' : '') +
      '<div class="row as-actions"><button type="button" class="btn primary" data-act="reset-save">' + esc(tr('resetSave')) + '</button>' +
      '<button type="button" class="btn ghost" data-act="reset-cancel">' + esc(tr('resetCancel')) + '</button></div>' +
      '</section>';
  }
  function resetSave(root) {
    const target = resetTarget();
    const nEl = root && root.querySelector('#asResetWeeks');
    const dEl = root && root.querySelector('#asResetStart');
    const doneEl = root && root.querySelector('#asResetDone');
    if (!target || !nEl || !dEl) { S.resetError = tr('resetError'); paint(root); return; }
    const n = Math.round(Number(nEl.value));
    const oldWeeks = (target.weeks && target.weeks.length) || target.timeline || 1;
    const startTs = parseDateInput(dEl.value);
    if (!isFinite(n) || n < 1 || n > oldWeeks + 8 || startTs == null) { S.resetError = tr('resetError'); paint(root); return; }
    const skipDone = !(doneEl && doneEl.checked === false);
    const q = resetNumbers(target, n, skipDone);
    if (!q) { S.resetError = tr('resetEmpty'); paint(root); return; }
    const msg = tr('resetConfirm', { weeks: n, date: App.fmtDate(startTs) }) +
      (q.x > q.z ? ' ' + tr('resetWarn', { x: q.x, y: q.y, z: q.z }) : '');
    if (!confirm(msg)) { S.resetError = ''; paint(root); return; }
    const np = resetPlanState(target, q.kept, n, startTs);
    mutate(a => { a.plan = np; });
    S.resetOpen = false; S.resetError = '';
    S.step = 'saved';
    paint(root);
  }

  // ---------- flow ----------
  async function startTest(root, profile) {
    S.profile = profile; S.error = '';
    if (!App.hasData(['quiz'])) {
      const g = gen;
      S.loading = true; paint(root);
      try { await App.need(['quiz']); } catch (e) { /* handled below */ }
      S.loading = false;
      if (g !== gen) return;
    }
    const a = saved();
    S.seed = 20261201 + ((a && a.history ? a.history.length : 0) + 1) * 7919;
    S.items = buildTest(App.quiz(), S.seed);
    if (!S.items.length) { S.error = tr('noQuiz'); S.step = 'profile'; paint(root); return; }
    S.picks = S.items.map(() => []);
    S.idx = 0; S.seconds = 0; S.startedAt = Date.now(); S.step = 'test';
    startTimer();
    paint(root);
  }
  function startTimer() {
    stopTimer();
    timer = setInterval(() => {
      S.seconds = Math.floor((Date.now() - S.startedAt) / 1000);
      const el = document.getElementById('asTimer');
      if (el) {
        const C = cfg();
        el.textContent = fmtTime(S.seconds) + ' / ' + (C.minutes || 20) + ':00';
        const over = S.seconds > (C.minutes || 20) * 60;
        el.classList.toggle('is-over', over);
        const note = document.querySelector('.view-assess .as-overtime');
        if (note) note.hidden = !over;
      }
    }, 1000);
  }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function finish(root) {
    stopTimer();
    S.seconds = Math.floor((Date.now() - S.startedAt) / 1000);
    S.result = score(S.items, S.picks);
    const answers = S.items.map((it, i) => Object.assign({ id: it.q.id, area: it.area,
      picks: (S.picks[i] || []).map(k => it.options[k].orig), credit: Math.round(credit(it, S.picks[i]) * 100) / 100 },
      LEVEL_IDS.indexOf(it.q.level) >= 0 ? { level: it.q.level } : {}));
    mutate(a => {
      const entry = { at: Date.now(), seed: S.seed, seconds: S.seconds, profile: Object.assign({}, S.profile), answers,
        scores: S.result.scores, overall: S.result.overall, level: S.result.level, company: '' };
      if (S.result.levelAcc) entry.levelAcc = S.result.levelAcc;
      a.history.unshift(entry);
      a.history.length = Math.min(a.history.length, 10);
    });
    App.store.log('quiz');
    S.step = 'result';
    paint(root);
  }
  function pick(root, i) {
    const it = S.items[S.idx];
    if (!it || i < 0 || i >= it.options.length) return;
    let p = S.picks[S.idx] || [];
    if (it.multi) p = p.indexOf(i) >= 0 ? p.filter(x => x !== i) : p.concat(i).sort((a, b) => a - b);
    else p = [i];
    S.picks[S.idx] = p;
    paint(root);
  }
  function go(root, d) {
    const n = S.idx + d;
    if (n < 0) return;
    if (n >= S.items.length) { finish(root); return; }
    S.idx = n; paint(root);
  }
  function makePlan(root) {
    const co = App.lite('companies').find(c => c.id === S.companyId) || null;
    S.plan = buildPlan(S.result.scores, S.profile, co ? { id: co.id, name: co.name, focus: co.focus || [] } : null);
    S.step = 'plan';
    paint(root);
  }
  function savePlan(root) {
    if (!S.plan) return;
    mutate(a => {
      a.plan = S.plan;
      if (a.history[0]) a.history[0].company = S.plan.companyId;
    });
    S.justSaved = true; S.step = 'saved';
    paint(root);
  }
  function fromSaved() {
    const last = lastTest(), plan = savedPlan();
    S.profile = Object.assign(defaultsProfile(), plan && plan.profile ? plan.profile : {}, last && last.profile ? last.profile : {});
    S.result = summarize(last ? last.scores || {} : {}, last ? last.levelAcc || null : null);
    S.items = []; S.picks = [];
    S.companyId = plan ? plan.companyId || '' : '';
  }

  function paint(root) {
    const html = S.step === 'test' ? testHtml() : S.step === 'result' ? resultHtml() : S.step === 'company' ? companyHtml()
      : S.step === 'plan' ? planStepHtml() : S.step === 'saved' && savedPlan() ? savedHtml() : profileHtml();
    root.innerHTML = html;
    if (S.resetOpen) updateResetHint(root);
  }

  App.registerView('assess', {
    get title() { return tr('title'); },
    render(root) {
      gen++;
      if (!S.step || (S.step === 'saved' && !savedPlan())) S.step = savedPlan() ? 'saved' : 'profile';
      if (S.step === 'test' && !timer) startTimer();
      paint(root);

      const onClick = e => {
        const t = e.target.closest('[data-act],[data-opt],[data-co]');
        if (!t || !root.contains(t)) return;
        if (t.dataset.opt != null) { pick(root, Number(t.dataset.opt)); return; }
        if (t.dataset.co != null) {
          S.companyId = t.dataset.co;
          root.querySelectorAll('.as-co').forEach(b => { const on = b.dataset.co === S.companyId; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
          const g = root.querySelector('#asGap'); if (g) g.innerHTML = gapHtml();
          return;
        }
        const act = t.dataset.act;
        if (act === 'next') go(root, 1);
        else if (act === 'prev') go(root, -1);
        else if (act === 'finish') finish(root);
        else if (act === 'to-company') { S.step = 'company'; paint(root); }
        else if (act === 'back-result') { S.step = S.items.length ? 'result' : (savedPlan() ? 'saved' : 'profile'); paint(root); }
        else if (act === 'to-plan') makePlan(root);
        else if (act === 'save') savePlan(root);
        else if (act === 'retake') { stopTimer(); S.justSaved = false; S.resetOpen = false; S.step = 'profile'; paint(root); }
        else if (act === 'show-saved') { S.step = 'saved'; paint(root); }
        else if (act === 'change-company') { fromSaved(); S.justSaved = false; S.resetOpen = false; S.step = 'company'; paint(root); }
        else if (act === 'reset-plan') { S.resetOpen = true; S.resetError = ''; paint(root); }
        else if (act === 'reset-cancel') { S.resetOpen = false; S.resetError = ''; paint(root); }
        else if (act === 'reset-save') resetSave(root);
      };
      const onSubmit = e => {
        if (e.target.id !== 'asProfile') return;
        e.preventDefault();
        if (!S.loading) startTest(root, readProfile(e.target));
      };
      const onInput = e => {
        if (e.target.id && e.target.id.indexOf('asReset') === 0) { updateResetHint(root); return; }
        if (e.target.id !== 'asSearch') return;
        S.query = e.target.value;
        const grid = root.querySelector('#asCoGrid');
        if (grid) {
          const q = S.query.trim().toLowerCase();
          grid.querySelectorAll('.as-co').forEach(b => {
            const id = b.dataset.co;
            b.hidden = !!(id && q && b.textContent.toLowerCase().indexOf(q) < 0 && id.indexOf(q) < 0);
          });
        }
      };
      const offKey = App.onKey(e => {
        if (S.step === 'test') {
          const it = S.items[S.idx];
          if (/^[1-9]$/.test(e.key) && it && Number(e.key) <= it.options.length) { e.preventDefault(); pick(root, Number(e.key) - 1); }
          else if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); go(root, 1); }
          else if (e.key === 'ArrowLeft') { e.preventDefault(); go(root, -1); }
        } else if (S.step === 'result' && e.key === 'Enter') { e.preventDefault(); S.step = 'company'; paint(root); }
        else if (S.step === 'company' && (e.key === 'Enter' || e.key === 'ArrowRight')) { e.preventDefault(); makePlan(root); }
        else if (S.step === 'plan' && (e.key === 's' || e.key === 'S')) { e.preventDefault(); savePlan(root); }
        else if (S.step === 'saved' && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); S.justSaved = false; S.step = 'profile'; paint(root); }
      });
      root.addEventListener('click', onClick);
      root.addEventListener('submit', onSubmit);
      root.addEventListener('input', onInput);
      const onResetChange = e => {
        if (e.target && e.target.id && e.target.id.indexOf('asReset') === 0) updateResetHint(root);
      };
      root.addEventListener('change', onResetChange);
      return () => {
        gen++;
        stopTimer();   // the clock resumes (from startedAt) if the user comes back mid-test
        offKey();
        root.removeEventListener('click', onClick);
        root.removeEventListener('submit', onSubmit);
        root.removeEventListener('input', onInput);
        root.removeEventListener('change', onResetChange);
      };
    },
  });

  App.assess = { rng, buildTest, credit, itemWeight, score, summarize, gaps, buildPlan, currentWeek,
    rebalance, filterCompleted, resetPlanState, resetNumbers, resetFormHtml, resetSave, localDate, parseDateInput, state: S };
})();
