/*
 * UI language (vi | en). Content (questions, answers, lessons) stays Vietnamese; only the interface switches.
 *   App.i18n.add({ vi: { 'bank.title': 'Ngân hàng câu hỏi' }, en: { 'bank.title': 'Question bank' } })
 *   App.t('bank.found', { n: 12 })        // '{n}' placeholders; missing en → vi → the key itself
 *   App.lang                              // current language
 *   App.setLang('en')                     // saves, relabels static markup, re-renders the current view
 * Static markup: data-i18n="key" (textContent), data-i18n-title, data-i18n-aria, data-i18n-placeholder.
 * Views: define `get title() { return App.t('x.title'); }` so the tab title follows the language.
 */
(function () {
  'use strict';
  const KEY = 'sjp.lang';
  const dict = { vi: {}, en: {} };
  let lang = 'vi';
  try { if (localStorage.getItem(KEY) === 'en') lang = 'en'; } catch (e) { /* storage blocked */ }

  function add(d) {
    for (const l of ['vi', 'en']) Object.assign(dict[l], (d && d[l]) || {});
  }

  function t(key, vars) {
    let s = dict[lang][key];
    if (s == null) s = dict.vi[key];
    if (s == null) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return s;
  }

  // labels owned by app.js: mutate in place so App.LEVELS / App.STATUS stay the same objects
  const LABELS = {
    vi: { levels: { mid: 'Middle', senior: 'Senior', lead: 'Lead / Architect' },
          status: { known: 'Đã thuộc', review: 'Cần ôn', unknown: 'Chưa biết' } },
    en: { levels: { mid: 'Mid-level', senior: 'Senior', lead: 'Lead / Architect' },
          status: { known: 'Known', review: 'Review', unknown: 'Don\'t know' } },
  };

  function applyLabels() {
    const L = LABELS[lang];
    Object.keys(L.levels).forEach(k => { if (App.LEVELS) App.LEVELS[k] = L.levels[k]; });
    Object.keys(L.status).forEach(k => { if (App.STATUS && App.STATUS[k]) App.STATUS[k].label = L.status[k]; });
  }

  function applyStatic(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    scope.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
    scope.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.documentElement.lang = lang;
    const btn = document.getElementById('langToggle');
    if (btn) btn.textContent = lang === 'vi' ? 'EN' : 'VI';
    // phone menu sheet: the button names the other language, in that language
    document.querySelectorAll('[data-lang-toggle]').forEach(b => { b.lang = lang === 'vi' ? 'en' : 'vi'; });
  }

  // ---------- content translation ----------
  // js/i18n/<data file>.en.js call App.i18n.content({ '<item id>': { q, a, follow, … } }); listed in
  // js/i18n/manifest.js (window.I18N_FILES) and only loaded when English is chosen. Fields are deep-merged
  // over the Vietnamese item (arrays of objects by index), originals kept in item.__vi for switching back.
  // Special id '__roadmap' merges into window.ROADMAP. Untranslated items simply stay Vietnamese.
  const overlay = {};
  let loading = null;
  function content(map) { Object.assign(overlay, map || {}); }

  function loadContent() {
    if (loading) return loading;
    const files = window.I18N_FILES || [];
    loading = Promise.all(files.map(name => new Promise(resolve => {
      const s = document.createElement('script');
      s.src = (window.DATA_BASE || '') + 'js/i18n/' + name + '.en.js';   // jsDelivr when deployed (js/core/data-base.js)
      s.onload = s.onerror = resolve;          // a missing file must not block the switch
      document.head.appendChild(s);
    })));
    return loading;
  }

  function merge(base, over) {
    if (Array.isArray(over)) {
      if (!Array.isArray(base)) return over;
      return base.map((b, i) => (i < over.length && over[i] != null ? merge(b, over[i]) : b));
    }
    if (over && typeof over === 'object') {
      const out = Object.assign({}, base);
      Object.keys(over).forEach(k => { out[k] = merge(base && base[k], over[k]); });
      return out;
    }
    return over;
  }

  function collections() {
    return [window.TOPICS, window.QUESTIONS, window.QUIZ, window.ALGOS, window.LESSONS, window.LABS,
      window.GLOSSARY, window.PATH, window.ROADMAP && [Object.assign(window.ROADMAP, { id: '__roadmap' })]]
      // light index (App.lite) copies: only the fields they carry are swapped (titles), never whole bodies
      .concat(Object.values((App.lightIndex && App.lightIndex()) || {}));
  }

  function swapContent() {
    if (App.questions) App.questions();         // append refs to the Vietnamese answers first (once)
    collections().forEach(list => (list || []).forEach(item => {
      const over = overlay[item.id];
      if (!over) return;
      if (lang === 'en' && !item.__vi) {
        item.__vi = {};
        Object.keys(over).forEach(k => {
          if (item.__light && !(k in item)) return;
          item.__vi[k] = item[k];
          let v = merge(item[k], over[k]);
          if (k === 'a' && typeof v === 'string' && Array.isArray(item.refs) && item.refs.length) {
            const i = String(item[k]).indexOf('\n\n### 📚 ');
            if (i >= 0) v += '\n\n### 📚 Learn more' + item[k].slice(item[k].indexOf('\n', i + 2));
          }
          item[k] = v;
        });
      } else if (lang === 'vi' && item.__vi) {
        Object.assign(item, item.__vi);
        delete item.__vi;
      }
    }));
  }

  async function setLang(l) {
    lang = l === 'en' ? 'en' : 'vi';
    try { localStorage.setItem(KEY, lang); } catch (e) { /* storage blocked */ }
    App.lang = lang;
    if (lang === 'en') await loadContent();
    swapContent();
    applyLabels();
    applyStatic();
    if (App.route) App.route();
    window.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }

  add({
    vi: {
      'nav.main': 'Điều hướng chính', 'nav.dashboard': 'Tổng quan', 'nav.roadmap': '📅 Kế hoạch 26 tuần', 'nav.news': '📰 Tin tức mỗi sáng', 'nav.jobs': '💼 Việc làm',
      'nav.study': 'Học', 'nav.path': '🗺️ Lộ trình học', 'nav.learn': '📖 Bài học', 'nav.bank': '📚 Ngân hàng câu hỏi',
      'nav.review': '🔁 Ôn tập hôm nay', 'navd.review': 'Mọi câu, bài đến hạn ôn hôm nay ở một chỗ (lặp lại ngắt quãng)',
      'nav.play': '🌙 Trận tối', 'navd.play': 'Mỗi tối khoảng 30 phút: ôn nhanh, học bài mới theo thẻ, đánh boss phỏng vấn',
      'nav.flash': '🃏 Flashcard', 'nav.quiz': '✅ Trắc nghiệm', 'nav.exam': '📝 Thi thử', 'nav.aws': '☁️ AWS Pro (SAP + DOP)', 'nav.practice': 'Luyện',
      'nav.algo': '🧠 Thuật toán', 'nav.clean': '🧹 Clean code & Pattern', 'navd.clean': 'Máy chấm code smell miễn phí, bài refactor có test, design pattern', 'nav.freelance': '🚀 Freelance AI-agent', 'nav.upwork': '💼 Freelance & Upwork', 'nav.labs': '🔧 Debug lab', 'nav.bugs': '🐞 Sửa bug thật', 'nav.sd': '🏗️ System Design', 'nav.projects': '🛠️ Pet project', 'nav.sdlc': '🔄 Mô phỏng SDLC',
      'nav.speak': '🗣️ Luyện nói tiếng Anh', 'nav.interview': '🎙️ Phỏng vấn với AI', 'nav.toeic': '🎤 TOEIC Speaking & Writing', 'navd.toeic': 'Luyện 11 câu Speaking và 8 câu Writing theo đúng format, AI chấm', 'nav.certGroup': 'Chứng chỉ', 'nav.ckad': '🚢 CKAD Kubernetes', 'navd.ckad': 'Đề thực hành trên terminal, lab 12 module, trắc nghiệm', 'nav.toeiclr': '🎧 TOEIC Listening & Reading', 'navd.toeiclr': 'Đề 200 câu có audio, luyện từng part, tips 4 kỹ năng',
      'nav.pricing': '💎 Bảng giá & Pro', 'navd.pricing': 'Gói Pro, gói phỏng vấn AI, thanh toán VietQR',
      'nav.career': '🧭 STAR, CV, nhật ký', 'nav.mock': '🎤 Phỏng vấn thử', 'nav.companies': '🏢 Theo công ty',
      'nav.account': 'Tài khoản', 'nav.settings': 'Cài đặt AI', 'nav.theme': 'Đổi giao diện sáng/tối',
      'nav.interviewGroup': 'Phỏng vấn', 'nav.careerGroup': 'Sự nghiệp', 'navd.path': 'Lộ trình chặng từ nền tảng tới Senior + kế hoạch 26 tuần', 'navd.roadmap': 'Lịch học theo tuần + nhật ký mỗi ngày', 'navd.learn': 'Bài giảng có ví dụ + bài tập Java tự chấm', 'navd.bank': 'Câu hỏi phỏng vấn kèm đáp án mẫu chi tiết', 'navd.flash': 'Lật thẻ ôn nhanh theo chủ đề, tự chấm Đã thuộc / Cần ôn',       'navd.aws': 'Ôn chứng chỉ AWS SAP-C02 và DOP-C02', 'navd.freelance': 'Lộ trình 3 tháng: Claude Code, Stripe Connect, Next.js, tiếng Anh', 'navd.upwork': 'Cẩm nang Upwork + cách xử lý case khó: tranh chấp, hoàn tiền, lừa đảo', 'navd.quiz': 'Câu nhiều lựa chọn, giải thích từng phương án', 'navd.exam': 'Đề thi bấm giờ chấm theo từng mảng, gồm CKAD và AWS Pro', 'navd.algo': 'Đề, gợi ý từng bước, chạy và chấm code Java',       'navd.labs': 'Tìm nguyên nhân sự cố từ thread dump, GC log, EXPLAIN thật', 'navd.bugs': 'Code dự án thật đang lỗi: tái hiện, sửa, chạy test, giải thích', 'navd.sd': 'Thiết kế hệ thống từng bước, có đáp án tham khảo', 'navd.sdlc': 'Đi trọn một tính năng: yêu cầu → thiết kế → code → deploy → sửa lỗi', 'navd.sim': 'CPU scheduling Gantt + Race condition thread interleaving', 'navd.projects': 'Ý tưởng dự án cá nhân để đưa vào CV', 'navd.mock': 'Tự bấm giờ, phỏng vấn giọng nói với AI, luyện nói tiếng Anh', 'navd.interview': 'AI đóng vai interviewer, hỏi đáp bằng giọng nói', 'navd.speak': 'Trả lời câu hỏi phỏng vấn bằng tiếng Anh, AI chấm', 'navd.companies': 'Bộ câu hỏi theo từng công ty tuyển dụng', 'navd.jobs': 'Tin tuyển dụng Java mỗi sáng, việc đang ứng tuyển, bản tin ngành', 'navd.career': 'Câu chuyện STAR, AI review CV, ghi lại các vòng phỏng vấn', 'navd.news': 'Bản tin Backend/DevOps/Cloud chọn lọc mỗi ngày',
      'nav.lang': 'Switch to English',
      // search button + phone chrome (tab bar, menu sheet)
      'nav.search': 'Tìm kiếm (Ctrl+K)', 'nav.tabbar': 'Điều hướng nhanh', 'nav.menuTitle': 'Menu', 'nav.menuClose': 'Đóng menu',
      'nav.langName': 'English', 'nav.themeShort': 'Sáng / tối',
      'tab.home': 'Tổng quan', 'tab.play': 'Trận tối', 'tab.study': 'Học', 'tab.practice': 'Luyện', 'tab.menu': 'Menu',
      'nav.assess': '🎯 Kiểm tra năng lực', 'navd.assess': 'Test 20 phút → chọn công ty → lộ trình học riêng',
      'nav.plan': '🗓️ Kế hoạch', 'navd.plan': 'Test đầu vào, lộ trình, kế hoạch 26 tuần, kế hoạch theo JD: chọn một', 'nav.extraGroup': 'Khác',
      'dash.planLine': 'Kế hoạch của bạn: {src}', 'dash.planLink': 'Xem / đổi kế hoạch',
      'assess.card.title': '🎯 Kiểm tra năng lực đầu vào', 'assess.card.text': 'Test 20 phút để biết bạn đang ở đâu, rồi nhận lộ trình học theo tuần cho công ty bạn nhắm tới.',
      'assess.card.cta': 'Làm bài test', 'assess.card.plan': '🗺️ Lộ trình của bạn: tuần {n}/{total}', 'assess.card.planText': '{company} · {done}/{items} bài học tuần này đã xong',
      'assess.card.open': 'Mở lộ trình', 'assess.card.general': 'Lộ trình chung',
      'assess.banner.plan': 'Bạn có lộ trình cá nhân (tuần {n}/{total}) tạo từ bài kiểm tra năng lực.', 'assess.banner.test': 'Chưa biết bắt đầu từ chặng nào? Làm bài kiểm tra năng lực 20 phút để có lộ trình riêng.',
      'assess.banner.open': 'Xem lộ trình của tôi', 'assess.banner.take': 'Làm bài test',
      'footer.saved': 'Tiến độ được lưu trong trình duyệt (localStorage).', 'footer.export': 'Xuất tiến độ',
      'footer.import': 'Nhập tiến độ', 'footer.reset': 'Xoá tiến độ', 'footer.privacy': 'Quyền riêng tư',
      'footer.terms': 'Điều khoản', 'footer.about': 'Giới thiệu', 'footer.pricing': '💎 Bảng giá & Pro',
      // merged menu families (T3328): main-link labels + short sub-link chips (also used by the in-view .view-tabs)
      'nav.debug': '🔧 Debug & sửa bug', 'nav.project': '🛠️ Dự án', 'nav.toeicAll': '🎧 TOEIC', 'nav.freelanceAll': '🚀 Freelance',
      'nav.sub.path': '🗺️ Lộ trình chặng', 'nav.sub.roadmap': '📅 Kế hoạch 26 tuần', 'nav.sub.labs': '🔧 Debug lab', 'nav.sub.bugs': '🐞 Sửa bug thật', 'nav.sub.sdlc': '🔄 Mô phỏng SDLC', 'nav.sub.sim': '🖥️ Mô phỏng OS',
      'nav.sub.mock': '⏱️ Tự bấm giờ', 'nav.sub.interview': '🎙️ Với AI', 'nav.sub.speak': '🗣️ Nói tiếng Anh', 'nav.sub.exam': '📝 Tất cả đề', 'nav.sub.ckad': '🚢 CKAD', 'nav.sub.aws': '☁️ AWS Pro',
      'nav.sub.toeic': '🎤 Speaking & Writing', 'nav.sub.news': '📰 Tin tức', 'nav.sub.freelance': '🤖 AI-agent 3 tháng',
    },
    en: {
      'nav.main': 'Main navigation', 'nav.dashboard': 'Dashboard', 'nav.roadmap': '📅 26-week plan', 'nav.news': '📰 Morning news', 'nav.jobs': '💼 Jobs',
      'nav.study': 'Learn', 'nav.path': '🗺️ Learning path', 'nav.learn': '📖 Lessons', 'nav.bank': '📚 Question bank',
      'nav.review': '🔁 Review today', 'navd.review': 'Everything due for review today, in one place (spaced repetition)',
      'nav.play': '🌙 Night run', 'navd.play': 'About 30 minutes a night: quick review, a new lesson in cards, an interview boss',
      'nav.flash': '🃏 Flashcards', 'nav.quiz': '✅ Quiz', 'nav.exam': '📝 Mock exams', 'nav.aws': '☁️ AWS Pro (SAP + DOP)', 'nav.practice': 'Practice',
      'nav.algo': '🧠 Algorithms', 'nav.clean': '🧹 Clean code & Patterns', 'navd.clean': 'Free code-smell checker, refactoring katas with tests, design patterns', 'nav.freelance': '🚀 Freelance AI-agent', 'nav.upwork': '💼 Freelance & Upwork', 'nav.labs': '🔧 Debug lab', 'nav.bugs': '🐞 Fix real bugs', 'nav.sd': '🏗️ System design', 'nav.projects': '🛠️ Pet projects', 'nav.sdlc': '🔄 SDLC simulation',
      'nav.speak': '🗣️ English speaking', 'nav.interview': '🎙️ AI interview', 'nav.toeic': '🎤 TOEIC Speaking & Writing', 'navd.toeic': 'Practise the 11 Speaking and 8 Writing tasks in the real format, AI-graded', 'nav.certGroup': 'Certifications', 'nav.ckad': '🚢 CKAD Kubernetes', 'navd.ckad': 'Hands-on terminal mock exams, 12 lab modules, quiz', 'nav.toeiclr': '🎧 TOEIC Listening & Reading', 'navd.toeiclr': '200-question tests with audio, part practice, tips for 4 skills',
      'nav.pricing': '💎 Pricing & Pro', 'navd.pricing': 'Pro plans, AI interview packs, VietQR payment',
      'nav.career': '🧭 STAR, CV & log', 'nav.mock': '🎤 Mock interview', 'nav.companies': '🏢 By company',
      'nav.account': 'Account', 'nav.settings': 'AI settings', 'nav.theme': 'Toggle light/dark theme',
      'nav.interviewGroup': 'Interview', 'nav.careerGroup': 'Career', 'navd.path': 'Stage-by-stage path from basics to Senior + 26-week plan', 'navd.roadmap': 'Weekly schedule + daily study log', 'navd.learn': 'Lessons with examples + self-graded Java exercises', 'navd.bank': 'Interview questions with detailed model answers', 'navd.flash': 'Flip cards by topic, mark them Known / Review',       'navd.aws': 'Prep for AWS SAP-C02 and DOP-C02', 'navd.freelance': '3-month plan: Claude Code, Stripe Connect, Next.js, English', 'navd.upwork': 'Upwork handbook + hard cases: disputes, refunds, scams', 'navd.quiz': 'Multiple choice, every option explained', 'navd.exam': 'Timed exams scored by domain, incl. CKAD and AWS Pro', 'navd.algo': 'Problems, step-by-step hints, run and grade Java',       'navd.labs': 'Find root causes in real thread dumps, GC logs, EXPLAIN', 'navd.bugs': 'Buggy project code: reproduce, fix, run tests, explain', 'navd.sd': 'Design systems step by step, with reference answers', 'navd.sdlc': 'Ship one feature end to end: requirement → bugfix', 'navd.sim': 'CPU scheduling Gantt + Race condition thread interleaving', 'navd.projects': 'Side-project ideas for your CV', 'navd.mock': 'Self-timed, AI voice interview, English speaking practice', 'navd.interview': 'AI plays the interviewer, voice conversation', 'navd.speak': 'Answer interview questions in English, AI-graded', 'navd.companies': 'Question sets by hiring company', 'navd.jobs': 'Daily Java job digest, your applications, industry news', 'navd.career': 'STAR stories, AI CV review, interview round log', 'navd.news': 'Curated daily Backend/DevOps/Cloud digest',
      'nav.lang': 'Chuyển sang tiếng Việt',
      'nav.search': 'Search (Ctrl+K)', 'nav.tabbar': 'Quick navigation', 'nav.menuTitle': 'Menu', 'nav.menuClose': 'Close menu',
      'nav.langName': 'Tiếng Việt', 'nav.themeShort': 'Light / dark',
      'tab.home': 'Home', 'tab.play': 'Night run', 'tab.study': 'Learn', 'tab.practice': 'Practice', 'tab.menu': 'Menu',
      'nav.assess': '🎯 Skill assessment', 'navd.assess': '20-minute test → pick a company → your own study plan',
      'nav.plan': '🗓️ Plan', 'navd.plan': 'Placement test, learning path, 26-week plan, JD plan: pick one', 'nav.extraGroup': 'More',
      'dash.planLine': 'Your plan: {src}', 'dash.planLink': 'View / change plan',
      'assess.card.title': '🎯 Placement skill assessment', 'assess.card.text': 'A 20-minute test shows where you stand, then you get a week-by-week plan for the company you target.',
      'assess.card.cta': 'Take the test', 'assess.card.plan': '🗺️ Your plan: week {n}/{total}', 'assess.card.planText': '{company} · {done}/{items} lessons done this week',
      'assess.card.open': 'Open plan', 'assess.card.general': 'General plan',
      'assess.banner.plan': 'You have a personal plan (week {n}/{total}) built from your skill assessment.', 'assess.banner.test': 'Not sure which stage to start with? Take the 20-minute skill assessment for your own plan.',
      'assess.banner.open': 'View my plan', 'assess.banner.take': 'Take the test',
      'footer.saved': 'Progress is saved in your browser (localStorage).', 'footer.export': 'Export progress',
      'footer.import': 'Import progress', 'footer.reset': 'Reset progress', 'footer.privacy': 'Privacy',
      'footer.terms': 'Terms', 'footer.about': 'About', 'footer.pricing': '💎 Pricing & Pro',
      'nav.debug': '🔧 Debug & fix bugs', 'nav.project': '🛠️ Projects', 'nav.toeicAll': '🎧 TOEIC', 'nav.freelanceAll': '🚀 Freelance',
      'nav.sub.path': '🗺️ Stage path', 'nav.sub.roadmap': '📅 26-week plan', 'nav.sub.labs': '🔧 Debug lab', 'nav.sub.bugs': '🐞 Fix real bugs', 'nav.sub.sdlc': '🔄 SDLC simulation', 'nav.sub.sim': '🖥️ OS Simulation',
      'nav.sub.mock': '⏱️ Self-timed', 'nav.sub.interview': '🎙️ With AI', 'nav.sub.speak': '🗣️ English speaking', 'nav.sub.exam': '📝 All exams', 'nav.sub.ckad': '🚢 CKAD', 'nav.sub.aws': '☁️ AWS Pro',
      'nav.sub.toeic': '🎤 Speaking & Writing', 'nav.sub.news': '📰 News', 'nav.sub.freelance': '🤖 3-month AI-agent',
    },
  });

  // #/ dashboard (T3125): "Hôm nay" card, sources, onboarding, stats row, shortcuts. Older dash.* keys live in js/views/dashboard.js.
  add({
    vi: {
      'dash.todayTitle': 'Hôm nay:', 'dash.srcLabel': 'Nguồn', 'dash.srcChange': 'Đổi', 'dash.srcChangeAria': 'Đổi nguồn kế hoạch hôm nay',
      'dash.srcAuto': 'Tự động ({src})',
      'dash.src.job': 'Công việc đang ứng tuyển', 'dash.src.assess': 'Lộ trình từ bài kiểm tra năng lực', 'dash.src.jd': 'Lộ trình theo JD 20 tuần',
      'dash.src.jdOff': 'Bật lộ trình theo JD 20 tuần', 'dash.src.srs': 'Ôn đến hạn + bộ câu lõi',
      'dash.hJob': 'ôn cho {job}', 'dash.hAssess': 'ôn phỏng vấn {company} (tuần {n}/{total} của kế hoạch)', 'dash.hJd': 'lộ trình theo JD, tuần {n}/{total}: {title}', 'dash.hSrs': 'ôn tập và học câu mới',
      'dash.todayMeta': '{done}/{total} việc xong · còn ≈ {m} phút', 'dash.weekMeta': '{done}/{total} việc tuần này đã xong · hôm nay ≈ {m} phút',
      'dash.doMore': 'Luyện thêm', 'dash.moreInWeek': '+{n} việc khác trong tuần', 'dash.openWeek': 'Xem cả tuần',
      'dash.jobDayTask': 'Ngày {x}: {topics}', 'dash.jobDayGeneric': 'Kế hoạch ôn ngày {x}', 'dash.jobPlanSub': 'Mở kế hoạch ôn của công việc này',
      'dash.jobFlash': 'Flashcard: {t}', 'dash.jobQuiz': 'Trắc nghiệm: {t}', 'dash.jobInterview': 'Phỏng vấn thử với AI',
      'dash.jobInterviewSub': 'Sắp tới ngày phỏng vấn: luyện nói như buổi thật', 'dash.jobMockSub': 'Ngày cuối của kế hoạch: tổng duyệt',
      'dash.asQuestions': 'Câu chốt chặng: {t} ({n} câu)', 'dash.asReview': 'Ôn flashcard: {t} ({n} câu)', 'dash.asQuiz': 'Trắc nghiệm: {t}', 'dash.asLessonSub': 'Bài học trong lộ trình',
      'dash.jdReview': 'Ôn 10 câu đến hạn', 'dash.jdNew': 'Học 5 câu mới', 'dash.jdLesson': 'Học 1 bài: {t}', 'dash.jdTopic': 'Xem chủ đề tuần',
      'dash.jdMock': '1 buổi phỏng vấn thử', 'dash.jdAlgo': '1 bài thuật toán', 'dash.jdFull': 'Xem lộ trình đầy đủ',
      'dash.focusOn': 'Chỉ hiện việc hôm nay: BẬT', 'dash.focusOff': 'Chỉ hiện việc hôm nay: TẮT',
      'dash.emptyHint': 'Làm bài kiểm tra năng lực hoặc mở lộ trình học để có việc cụ thể mỗi ngày.', 'dash.openPath': 'Mở lộ trình học',
      'dash.obHello': 'Chào mừng bạn', 'dash.obTitle': 'Bắt đầu từ đâu?',
      'dash.obText': 'Ba bước để có kế hoạch học của riêng bạn. Chưa có dữ liệu nào: các con số sẽ xuất hiện khi bạn bắt đầu học.',
      'dash.ob1': 'Làm bài kiểm tra năng lực (20 phút)', 'dash.ob1Sub': 'Biết mình đang ở đâu, nhận lộ trình theo tuần',
      'dash.ob2': 'Chọn công ty / dán JD', 'dash.ob2Sub': 'Ôn đúng những gì công ty đó hay hỏi',
      'dash.ob3': 'Học theo lộ trình', 'dash.ob3Sub': 'Từng chặng, từ nền tảng tới Senior',
      'dash.obStart': 'Bắt đầu bước 1', 'dash.obSkip': 'Bỏ qua, học tự do',
      'dash.statsAria': 'Thống kê nhanh', 'dash.stDue': 'đến hạn ôn hôm nay', 'dash.stWeek': 'phút học tuần này', 'dash.stToday': 'hôm nay {n}/{g} phút',
      'dash.shortTitle': 'Lối tắt',
    },
    en: {
      'dash.todayTitle': 'Today:', 'dash.srcLabel': 'Source', 'dash.srcChange': 'Change', 'dash.srcChangeAria': 'Change the source of today’s plan',
      'dash.srcAuto': 'Automatic ({src})',
      'dash.src.job': 'Job you are applying for', 'dash.src.assess': 'Plan from your skill assessment', 'dash.src.jd': '20-week JD plan',
      'dash.src.jdOff': 'Start the 20-week JD plan', 'dash.src.srs': 'Due reviews + core set',
      'dash.hJob': 'prep for {job}', 'dash.hAssess': 'interview prep for {company} (week {n}/{total} of the plan)', 'dash.hJd': 'JD roadmap, week {n}/{total}: {title}', 'dash.hSrs': 'review and learn new questions',
      'dash.todayMeta': '{done}/{total} done · ≈ {m} min left', 'dash.weekMeta': '{done}/{total} done this week · ≈ {m} min today',
      'dash.doMore': 'Practise more', 'dash.moreInWeek': '+{n} more this week', 'dash.openWeek': 'See the whole week',
      'dash.jobDayTask': 'Day {x}: {topics}', 'dash.jobDayGeneric': 'Prep plan, day {x}', 'dash.jobPlanSub': 'Open this job’s prep plan',
      'dash.jobFlash': 'Flashcards: {t}', 'dash.jobQuiz': 'Quiz: {t}', 'dash.jobInterview': 'AI mock interview',
      'dash.jobInterviewSub': 'Interview is close: practise speaking like the real one', 'dash.jobMockSub': 'Last day of the plan: dress rehearsal',
      'dash.asQuestions': 'Stage key questions: {t} ({n})', 'dash.asReview': 'Flashcard review: {t} ({n})', 'dash.asQuiz': 'Quiz: {t}', 'dash.asLessonSub': 'Lesson in your plan',
      'dash.jdReview': 'Review 10 due questions', 'dash.jdNew': 'Learn 5 new questions', 'dash.jdLesson': 'One lesson: {t}', 'dash.jdTopic': 'See this week’s topic',
      'dash.jdMock': 'One mock interview', 'dash.jdAlgo': 'One algorithm problem', 'dash.jdFull': 'See the full plan',
      'dash.focusOn': 'Only today’s tasks: ON', 'dash.focusOff': 'Only today’s tasks: OFF',
      'dash.emptyHint': 'Take the skill assessment or open the learning path to get concrete daily tasks.', 'dash.openPath': 'Open the learning path',
      'dash.obHello': 'Welcome', 'dash.obTitle': 'Where to start?',
      'dash.obText': 'Three steps to a study plan of your own. No data yet: the numbers appear once you start studying.',
      'dash.ob1': 'Take the skill assessment (20 min)', 'dash.ob1Sub': 'See where you stand and get a week-by-week plan',
      'dash.ob2': 'Pick a company / paste a JD', 'dash.ob2Sub': 'Study exactly what that company asks',
      'dash.ob3': 'Follow the learning path', 'dash.ob3Sub': 'Stage by stage, from basics to Senior',
      'dash.obStart': 'Start step 1', 'dash.obSkip': 'Skip, study freely',
      'dash.statsAria': 'Quick stats', 'dash.stDue': 'due for review today', 'dash.stWeek': 'minutes this week', 'dash.stToday': 'today {n}/{g} min',
      'dash.shortTitle': 'Shortcuts',
    },
  });

  // #/invest — Học đầu tư (admin-only view js/views/invest.js; content stays Vietnamese)
  add({
    vi: {
      'nav.invest': '📈 Học đầu tư', 'navd.invest': 'Tài chính cá nhân, chứng khoán, công cụ tính, nhật ký (chỉ admin)',
      'invest.title': 'Học đầu tư', 'invest.sub': 'Tài chính cá nhân và đầu tư cho kỹ sư phần mềm ở Việt Nam — học dần từng bài.',
      'invest.disclaimer': 'Nội dung giáo dục, không phải khuyến nghị mua/bán. Phí, thuế, quy định thay đổi theo thời gian — kiểm tra nguồn chính thức trước khi quyết định.',
      'invest.denied': 'Mục này chỉ dành cho tài khoản quản trị', 'invest.checking': 'Đang kiểm tra quyền truy cập…',
      'invest.tabsAria': 'Các phần của mục Học đầu tư', 'invest.tab.lessons': '📖 Bài học', 'invest.tab.tools': '🧮 Công cụ', 'invest.tab.journal': '📓 Nhật ký',
      'invest.level.basic': 'Cơ bản', 'invest.level.intermediate': 'Trung bình', 'invest.level.advanced': 'Nâng cao',
      'invest.minutes': '{n} phút', 'invest.done': 'Đã học', 'invest.quizScore': 'Kiểm tra: đúng {right}/{total} (đã trả lời {answered})',
      'invest.progress': 'Tiến độ: {done}/{total} bài', 'invest.empty': 'Chưa có bài học.', 'invest.notFound': 'Không tìm thấy bài này.',
      'invest.right': 'Đúng', 'invest.wrong': 'Chưa đúng', 'invest.question': 'Câu {n}', 'invest.back': 'Danh sách bài',
      'invest.goals': 'Sau bài này bạn sẽ:', 'invest.check': 'Kiểm tra nhanh', 'invest.markDone': '✓ Đánh dấu đã học', 'invest.undone': 'Bỏ đánh dấu đã học',
      'invest.resetQuiz': 'Làm lại câu hỏi', 'invest.unit.b': 'tỷ', 'invest.unit.m': 'triệu',
      'invest.tool.compound': '📈 Lãi kép & DCA', 'invest.tool.compound.desc': 'Góp đều hằng tháng (cuối tháng), lãi gộp theo tháng = lãi năm / 12. Giá trị thực = danh nghĩa chia cho lạm phát luỹ kế. Giả định lợi suất đều — thực tế dao động.',
      'invest.tool.emergency': '🛟 Quỹ dự phòng', 'invest.tool.emergency.desc': 'Quỹ cần có = chi phí thiết yếu hằng tháng × số tháng (ngành IT thường chọn 6 tháng trở lên).',
      'invest.tool.allocation': '⚖️ Phân bổ theo tuổi & khẩu vị (minh hoạ)', 'invest.tool.allocation.desc': 'Quy tắc ngón tay cái: (100 / 110 / 120 − tuổi)% cổ phiếu, tối đa 10% vàng, còn lại trái phiếu/tiền gửi. Chỉ là điểm khởi đầu để suy nghĩ.',
      'invest.tool.position': '🎯 Khối lượng vị thế & lỗ tối đa', 'invest.tool.position.desc': 'Số cổ phiếu sao cho nếu giá chạm điểm cắt lỗ thì bạn chỉ mất đúng % vốn đã chọn. Chưa tính phí, thuế, trượt giá, khoảng trống giá.',
      'invest.f.compound.initial': 'Vốn ban đầu (₫)', 'invest.f.compound.monthly': 'Góp mỗi tháng (₫)', 'invest.f.compound.years': 'Số năm',
      'invest.f.compound.rate': 'Lợi suất giả định (%/năm)', 'invest.f.compound.inflation': 'Lạm phát (%/năm)',
      'invest.f.emergency.expense': 'Chi phí thiết yếu/tháng (₫)', 'invest.f.emergency.months': 'Số tháng muốn có', 'invest.f.emergency.savings': 'Đang có (₫)', 'invest.f.emergency.add': 'Để dành thêm mỗi tháng (₫)',
      'invest.f.allocation.age': 'Tuổi', 'invest.f.allocation.risk': 'Khẩu vị rủi ro', 'invest.f.allocation.amount': 'Số tiền đầu tư dài hạn (₫)',
      'invest.f.position.capital': 'Tổng vốn tài khoản (₫)', 'invest.f.position.risk': 'Rủi ro tối đa mỗi lệnh (% vốn)', 'invest.f.position.entry': 'Giá mua dự kiến (₫)',
      'invest.f.position.stop': 'Giá cắt lỗ (₫)', 'invest.f.position.lot': 'Lô tối thiểu (cp)',
      'invest.risk.conservative': 'Thận trọng', 'invest.risk.balanced': 'Cân bằng', 'invest.risk.growth': 'Tăng trưởng',
      'invest.yearN': 'Năm {n}', 'invest.chartAria': 'Biểu đồ giá trị danh nghĩa và giá trị thực theo năm',
      'invest.legend.nominal': 'Danh nghĩa', 'invest.legend.real': 'Giá trị thực (sau lạm phát)', 'invest.legend.paid': 'Tổng đã góp',
      'invest.r.paid': 'Tổng đã góp', 'invest.r.nominal': 'Giá trị cuối (danh nghĩa)', 'invest.r.gain': 'Phần lãi', 'invest.r.real': 'Giá trị thực (sức mua hôm nay)',
      'invest.r.realNote': 'Tức là khoảng {short} theo sức mua hiện tại.',
      'invest.th.year': 'Năm', 'invest.th.paid': 'Đã góp', 'invest.th.nominal': 'Danh nghĩa', 'invest.th.real': 'Thực',
      'invest.r.target': 'Quỹ cần có', 'invest.r.gap': 'Còn thiếu', 'invest.r.coverage': 'Đang đủ cho', 'invest.r.toGoal': 'Thời gian để đủ',
      'invest.monthsN': '{n} tháng', 'invest.reached': 'Đã đủ ✓',
      'invest.allocAria': 'Cổ phiếu {e}%, trái phiếu/tiền gửi {f}%, vàng {g}%',
      'invest.r.equity': 'Cổ phiếu / quỹ cổ phiếu', 'invest.r.fixed': 'Trái phiếu / tiền gửi', 'invest.r.gold': 'Vàng',
      'invest.allocNote': 'Minh hoạ, không phải khuyến nghị. Quỹ dự phòng tính riêng, không nằm trong số tiền này. Điều chỉnh theo thu nhập, người phụ thuộc và mức bạn thật sự chịu được khi danh mục giảm 30%.',
      'invest.r.maxLoss': 'Lỗ tối đa cho phép', 'invest.r.perShare': 'Rủi ro mỗi cổ phiếu', 'invest.r.qty': 'Khối lượng (cp)', 'invest.r.value': 'Giá trị vị thế', 'invest.r.loss': 'Lỗ nếu chạm cắt lỗ',
      'invest.r.capped': 'Khối lượng bị giới hạn bởi vốn hiện có (không dùng margin).',
      'invest.posNote': 'Giá có thể mở cửa vượt qua điểm cắt lỗ (gap, nằm sàn nhiều phiên) — lỗ thực tế có thể lớn hơn.',
      'invest.err.stop': 'Giá cắt lỗ phải thấp hơn giá mua.', 'invest.err.input': 'Nhập vốn, % rủi ro và giá mua lớn hơn 0.',
      'invest.resetTool': 'Về giá trị mặc định',
      'invest.dec.research': 'Đang nghiên cứu', 'invest.dec.watch': 'Theo dõi', 'invest.dec.buy': 'Mua', 'invest.dec.hold': 'Giữ', 'invest.dec.sell': 'Bán', 'invest.dec.skip': 'Bỏ qua',
      'invest.j.newTitle': 'Ghi chú nghiên cứu mới', 'invest.j.editTitle': 'Sửa ghi chú',
      'invest.j.privacy': 'Lưu trong tiến độ của tài khoản bạn (đồng bộ riêng cho tài khoản này), không nằm trong mã nguồn site.',
      'invest.j.topic': 'Mã / chủ đề', 'invest.j.date': 'Ngày', 'invest.j.decision': 'Quyết định', 'invest.j.thesis': 'Luận điểm', 'invest.j.risks': 'Rủi ro & điều kiện sai',
      'invest.j.thesisPh': 'Vì sao? Bằng chứng nào (nguồn gốc)? Kỳ vọng trong bao lâu?', 'invest.j.risksPh': '3 điều có thể làm luận điểm sai; nếu X xảy ra thì làm gì',
      'invest.j.add': 'Thêm vào nhật ký', 'invest.j.update': 'Lưu thay đổi', 'invest.cancel': 'Huỷ', 'invest.edit': 'Sửa', 'invest.delete': 'Xoá',
      'invest.j.list': 'Nhật ký ({n})', 'invest.j.empty': 'Chưa có ghi chú. Ghi lại luận điểm trước mỗi quyết định để xem lại sau 6–12 tháng.',
      'invest.j.confirmDel': 'Xoá ghi chú này?',
    },
    en: {
      'nav.invest': '📈 Investing basics', 'navd.invest': 'Personal finance, stocks, calculators, journal (admin only)',
      'invest.title': 'Investing basics', 'invest.sub': 'Personal finance and investing for a software engineer in Vietnam — one lesson at a time.',
      'invest.disclaimer': 'Educational content, not buy/sell advice. Fees, taxes and rules change — check official sources before deciding.',
      'invest.denied': 'This section is for admin accounts only', 'invest.checking': 'Checking access…',
      'invest.tabsAria': 'Investing sections', 'invest.tab.lessons': '📖 Lessons', 'invest.tab.tools': '🧮 Tools', 'invest.tab.journal': '📓 Journal',
      'invest.level.basic': 'Basic', 'invest.level.intermediate': 'Intermediate', 'invest.level.advanced': 'Advanced',
      'invest.minutes': '{n} min', 'invest.done': 'Done', 'invest.quizScore': 'Check: {right}/{total} correct ({answered} answered)',
      'invest.progress': 'Progress: {done}/{total} lessons', 'invest.empty': 'No lessons yet.', 'invest.notFound': 'Lesson not found.',
      'invest.right': 'Correct', 'invest.wrong': 'Not quite', 'invest.question': 'Question {n}', 'invest.back': 'All lessons',
      'invest.goals': 'After this lesson you can:', 'invest.check': 'Quick check', 'invest.markDone': '✓ Mark as done', 'invest.undone': 'Mark as not done',
      'invest.resetQuiz': 'Retry questions', 'invest.unit.b': 'billion', 'invest.unit.m': 'million',
      'invest.tool.compound': '📈 Compound interest & DCA', 'invest.tool.compound.desc': 'Monthly contribution (end of month), monthly compounding at annual rate / 12. Real value = nominal divided by cumulative inflation. Assumes a steady return — reality fluctuates.',
      'invest.tool.emergency': '🛟 Emergency fund', 'invest.tool.emergency.desc': 'Target = essential monthly costs × months (tech workers often pick 6+).',
      'invest.tool.allocation': '⚖️ Allocation by age & risk (illustrative)', 'invest.tool.allocation.desc': 'Rule of thumb: (100 / 110 / 120 − age)% equities, up to 10% gold, the rest bonds/deposits. Only a starting point.',
      'invest.tool.position': '🎯 Position size & max loss', 'invest.tool.position.desc': 'Shares such that hitting the stop loses only the chosen % of capital. Excludes fees, taxes, slippage and gaps.',
      'invest.f.compound.initial': 'Starting amount (₫)', 'invest.f.compound.monthly': 'Monthly contribution (₫)', 'invest.f.compound.years': 'Years',
      'invest.f.compound.rate': 'Assumed return (%/yr)', 'invest.f.compound.inflation': 'Inflation (%/yr)',
      'invest.f.emergency.expense': 'Essential costs/month (₫)', 'invest.f.emergency.months': 'Months of cover', 'invest.f.emergency.savings': 'Current savings (₫)', 'invest.f.emergency.add': 'Extra saved per month (₫)',
      'invest.f.allocation.age': 'Age', 'invest.f.allocation.risk': 'Risk profile', 'invest.f.allocation.amount': 'Long-term amount (₫)',
      'invest.f.position.capital': 'Account capital (₫)', 'invest.f.position.risk': 'Max risk per trade (% capital)', 'invest.f.position.entry': 'Entry price (₫)',
      'invest.f.position.stop': 'Stop price (₫)', 'invest.f.position.lot': 'Lot size (shares)',
      'invest.risk.conservative': 'Conservative', 'invest.risk.balanced': 'Balanced', 'invest.risk.growth': 'Growth',
      'invest.yearN': 'Year {n}', 'invest.chartAria': 'Nominal and real value by year',
      'invest.legend.nominal': 'Nominal', 'invest.legend.real': 'Real (after inflation)', 'invest.legend.paid': 'Total contributed',
      'invest.r.paid': 'Total contributed', 'invest.r.nominal': 'Final value (nominal)', 'invest.r.gain': 'Growth', 'invest.r.real': 'Real value (today\'s money)',
      'invest.r.realNote': 'That is about {short} in today\'s purchasing power.',
      'invest.th.year': 'Year', 'invest.th.paid': 'Contributed', 'invest.th.nominal': 'Nominal', 'invest.th.real': 'Real',
      'invest.r.target': 'Target fund', 'invest.r.gap': 'Still missing', 'invest.r.coverage': 'Currently covers', 'invest.r.toGoal': 'Time to target',
      'invest.monthsN': '{n} months', 'invest.reached': 'Reached ✓',
      'invest.allocAria': 'Equities {e}%, bonds/deposits {f}%, gold {g}%',
      'invest.r.equity': 'Equities / equity funds', 'invest.r.fixed': 'Bonds / deposits', 'invest.r.gold': 'Gold',
      'invest.allocNote': 'Illustrative, not advice. Keep the emergency fund separate. Adjust for income stability, dependants and how you really react to a 30% drawdown.',
      'invest.r.maxLoss': 'Max allowed loss', 'invest.r.perShare': 'Risk per share', 'invest.r.qty': 'Shares', 'invest.r.value': 'Position value', 'invest.r.loss': 'Loss at stop',
      'invest.r.capped': 'Size is capped by available capital (no margin).',
      'invest.posNote': 'Price can gap past the stop (or stay limit-down for days) — the real loss can be larger.',
      'invest.err.stop': 'The stop must be below the entry price.', 'invest.err.input': 'Enter capital, risk % and an entry price above 0.',
      'invest.resetTool': 'Reset to defaults',
      'invest.dec.research': 'Researching', 'invest.dec.watch': 'Watch', 'invest.dec.buy': 'Buy', 'invest.dec.hold': 'Hold', 'invest.dec.sell': 'Sell', 'invest.dec.skip': 'Pass',
      'invest.j.newTitle': 'New research note', 'invest.j.editTitle': 'Edit note',
      'invest.j.privacy': 'Saved in your account progress (synced privately for this account), not in the site source.',
      'invest.j.topic': 'Ticker / topic', 'invest.j.date': 'Date', 'invest.j.decision': 'Decision', 'invest.j.thesis': 'Thesis', 'invest.j.risks': 'Risks & what would prove it wrong',
      'invest.j.thesisPh': 'Why? What evidence (primary source)? Over what horizon?', 'invest.j.risksPh': '3 things that could break the thesis; what you do if X happens',
      'invest.j.add': 'Add to journal', 'invest.j.update': 'Save changes', 'invest.cancel': 'Cancel', 'invest.edit': 'Edit', 'invest.delete': 'Delete',
      'invest.j.list': 'Journal ({n})', 'invest.j.empty': 'No notes yet. Write the thesis before each decision and review it in 6–12 months.',
      'invest.j.confirmDel': 'Delete this note?',
    },
  });

  // data groups arrive lazily (App.need): translate the newly loaded items too
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('datagroupload', () => { if (lang === 'en') swapContent(); });
  }

  App.i18n = { add, dict, content, overlay };
  App.t = t;
  App.lang = lang;
  App.setLang = setLang;
  applyLabels();

  function init() {
    applyStatic();
    if (lang === 'en') setLang('en');           // saved choice: load translations, then re-render
    // top-bar EN/VI button + the one in the phone menu sheet
    document.addEventListener('click', e => {
      if (e.target.closest && e.target.closest('#langToggle, [data-lang-toggle]')) setLang(lang === 'vi' ? 'en' : 'vi');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
