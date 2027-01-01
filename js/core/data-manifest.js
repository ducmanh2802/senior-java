/*
 * Data manifest — the SINGLE source of truth for which js/data/*.js files exist and when they load.
 * Read by js/core/app.js (App.need, router) and by every Node tool (scripts/validate.js, browser-shim,
 * test-*.js, check-budget.js, smoke.mjs …). See docs/PERFORMANCE.md.
 *
 *   eager  — tiny files every screen needs; index.html loads them with plain <script> tags
 *            (scripts/validate.js checks that index.html lists exactly these, in this order).
 *   groups — loaded on demand by App.need([...group]) as classic <script> tags (works on file://).
 *            File order inside a group is preserved (QUESTIONS/QUIZ/GLOSSARY keep index.html order).
 *   routes — groups a route needs before view.render(). Key 'view' or 'view/firstParam' (more specific
 *            wins). A route missing here loads nothing. A view that starts reading a new global MUST be
 *            updated here, otherwise it renders with an empty list on a cold load.
 *
 * Adding a data file: put it in the right group below (not in index.html).
 */
(function (root) {
  'use strict';
  const M = {
    eager: ['topics.js'],
    groups: {
      roadmapdata: ['roadmap.js'],
      pathdata: ['path.js'],
      // GENERATED compact index of the heavy groups (scripts/build-light-index.js) for light routes; ~100 KB
      index: ['index-light.js'],
      // GENERATED cross-links question ↔ lesson ↔ lab/bug/project (scripts/build-related-index.js), window.RELATED.
      // Awaited by learn/labs/bugs; #/bank loads it lazily when an answer is opened (keeps the bank route light).
      related: ['related-index.js'],
      // GENERATED first-added day per question id (scripts/build-added-dates.js), window.ADDED; ~40 KB (10 KB gzip).
      // Powers the bank's "Mới thêm" filter/badge and the dashboard's new-questions line.
      added: ['added-dates.js'],
      search: ['search-index.js'],
      questions: ['q-java.js', 'q-kotlin.js', 'q-concurrency-jvm.js', 'q-spring-data.js', 'q-sql.js', 'q-api.js',
        'q-security.js', 'q-microservices.js', 'q-system-design.js', 'q-scenario.js', 'q-banking.js', 'q-aws.js', 'q-ai.js',
        'q-claude.js', 'q-primer.js', 'q-devops.js', 'q-soft.js', 'q-english.js', 'q-autotest.js', 'q-remote.js', 'q-frontend.js', 'q-osnet.js', 'q-patterns.js', 'q-python.js', 'q-dataeng.js', 'q-scm.js', 'q-sysadmin.js'],
      quiz: ['quiz.js', 'quiz-claude.js', 'quiz-java.js', 'quiz-spring.js', 'quiz-design.js', 'quiz-ops.js', 'quiz-gaps.js', 'quiz-autotest.js',
        'quiz-cca-1.js', 'quiz-cca-2.js', 'quiz-cca-3.js', 'quiz-cca-4.js', 'quiz-cca-5.js', 'quiz-ccao-1.js', 'quiz-ccap-1.js', 'quiz-ccao-2.js', 'quiz-ccap-2.js', 'quiz-ccdv-1.js', 'quiz-ckad-1.js', 'quiz-ckad-2.js', 'quiz-osnet.js', 'quiz-patterns.js', 'quiz-sysadmin.js'],
      // Per-file groups: one question file per topic, loaded only when the user opens that topic in #/bank or #/flash.
      // Named q:<file> (e.g. q:q-sql.js). The old 'questions' group is kept for routes that need the whole bank.
      'q:q-java.js': ['q-java.js'], 'q:q-kotlin.js': ['q-kotlin.js'],
      'q:q-concurrency-jvm.js': ['q-concurrency-jvm.js'], 'q:q-spring-data.js': ['q-spring-data.js'],
      'q:q-sql.js': ['q-sql.js'], 'q:q-api.js': ['q-api.js'], 'q:q-security.js': ['q-security.js'],
      'q:q-microservices.js': ['q-microservices.js'], 'q:q-system-design.js': ['q-system-design.js'],
      'q:q-scenario.js': ['q-scenario.js'], 'q:q-banking.js': ['q-banking.js'], 'q:q-aws.js': ['q-aws.js'],
      'q:q-ai.js': ['q-ai.js'], 'q:q-claude.js': ['q-claude.js'], 'q:q-devops.js': ['q-devops.js'],
      'q:q-soft.js': ['q-soft.js'], 'q:q-english.js': ['q-english.js'], 'q:q-autotest.js': ['q-autotest.js'],
      'q:q-remote.js': ['q-remote.js'], 'q:q-frontend.js': ['q-frontend.js'], 'q:q-primer.js': ['q-primer.js'], 'q:q-osnet.js': ['q-osnet.js'], 'q:q-patterns.js': ['q-patterns.js'], 'q:q-python.js': ['q-python.js'], 'q:q-dataeng.js': ['q-dataeng.js'], 'q:q-scm.js': ['q-scm.js'], 'q:q-sysadmin.js': ['q-sysadmin.js'],
      exams: ['exams.js'],                                    // exam registry (#/exam)
      algos: ['algo.js'],
      companies: ['companies.js'],
      labs: ['labs-thread.js', 'labs-gc.js', 'labs-sql.js', 'labs-sql-2.js', 'labs-incident.js', 'labs-review.js'],
      lessons: ['lessons-collections.js', 'lessons-core.js', 'lessons-modern.js', 'lessons-concurrency.js',
        'lessons-spring.js', 'lessons-jpa.js', 'lessons-design.js', 'lessons-microservices.js', 'lessons-db.js',
        'lessons-jvm.js', 'lessons-sql.js', 'lessons-security.js', 'lessons-testing.js', 'lessons-api.js',
        'lessons-devops.js', 'lessons-architecture.js', 'lessons-ai.js', 'lessons-claude.js', 'lessons-aws.js', 'lessons-banking.js', 'lessons-autotest.js', 'lessons-osnet.js', 'lessons-frontend.js', 'lessons-patterns.js', 'lessons-sysadmin.js'],
      steps: ['steps-core.js', 'steps-db.js', 'steps-microservices.js', 'steps-testing.js', 'steps-security.js', 'steps-api.js', 'steps-ai.js', 'steps-sql.js', 'steps-patterns.js', 'steps-collections.js', 'steps-concurrency.js', 'steps-jvm.js', 'steps-modern.js', 'steps-spring.js', 'steps-jpa.js', 'steps-sysadmin.js', 'steps-banking.js', 'steps-devops.js', 'steps-design.js', 'steps-architecture.js', 'steps-osnet.js', 'steps-claude.js', 'steps-autotest.js', 'steps-aws.js', 'steps-frontend.js'],
      sd: ['sd-problems.js'],
      drills: ['drills-shadow.js', 'drills-qa.js', 'drills-term.js'],
      glossary: ['glossary-dist.js', 'glossary-java.js', 'glossary-infra.js'],
      projects: ['projects.js'],
      sdlc: ['sdlc.js'],                                      // #/sdlc end-to-end SDLC simulation (window.SDLC)
      bugs: ['bugs.js'],                                      // #/bugs bug hunt: buggy project code + tests (window.BUGS)
      clean: ['clean.js'],                                    // #/clean refactoring katas: smelly code + behaviour tests (window.CLEAN)
      toeic: ['toeic.js'],                                    // #/toeic TOEIC Speaking & Writing practice (window.TOEIC)
      ckad: ['ckad-mock-1.js', 'ckad-mock-2.js', 'ckad-mock-3.js', 'ckad-mock-4.js', 'ckad-labs-1.js', 'ckad-labs-2.js', 'ckad-labs-3.js'],   // #/ckad đề thực hành + lab CKAD (docs/CKAD-MOCK.md)
      'toeic-lr': ['toeic-tips.js', 'toeic-tips-sw.js', 'toeic-lr-1a.js', 'toeic-lr-1b.js', 'toeic-lr-1c.js', 'toeic-lr-1d.js', 'toeic-lr-1e.js', 'toeic-lr-2a.js', 'toeic-lr-2b.js', 'toeic-lr-2c.js', 'toeic-lr-2d.js', 'toeic-lr-2e.js', 'toeic-lr-3a.js', 'toeic-lr-3b.js', 'toeic-lr-3c.js', 'toeic-lr-3d.js', 'toeic-lr-3e.js'],   // #/toeic tab L&R + tips (docs/TOEIC-LR.md)
      stars: ['star-stories.js'],                             // #/career mẫu câu chuyện STAR (window.STAR_STORIES)
      pathbasics: ['path-basics.js'],                         // #/path: kiến thức nền + link tài liệu cho từng chặng
      assess: ['assess.js'],                                  // #/assess placement test config (window.ASSESS, docs/ASSESS.md)
      // AWS Pro track (#/aws): plan + SAP-C02/DOP-C02 exam-style pools (docs/AWS-TRACK.md, scripts/check-aws.js)
      aws: ['aws-plan.js', 'aws-sap-1.js', 'aws-sap-2.js', 'aws-sap-3.js', 'aws-dop-1.js', 'aws-dop-2.js', 'aws-dop-3.js', 'aws-sap-4.js', 'aws-dop-4.js', 'aws-sap-5.js', 'aws-dop-5.js', 'aws-sap-6.js', 'aws-sap-7.js', 'aws-labs.js'],
      // Freelance track (#/freelance): 12-week AI-agent + Stripe + English roadmap (docs/FREELANCE-TRACK.md, scripts/check-freelance.js)
      freelance: ['freelance-plan.js', 'freelance-english.js'],
      upwork: ['upwork-guide.js', 'upwork-guide-2.js', 'upwork-cases-1.js', 'upwork-cases-2.js', 'upwork-cases-3.js'],   // #/upwork cẩm nang + case khó (docs/UPWORK-GUIDE.md)
    },
    routes: {
      // dashboard: SRS due list + stats, next lesson, today's plan, interview plan — all from the light index via
      // App.lite()/App.stats()/App.dueItems(); full text loads when the user opens an item (bank/flash/learn…)
      // Also needs roadmapdata for the 26-week plan progress and pathdata for the learning path (next lesson, core set)
      dashboard: ['index', 'roadmapdata', 'pathdata', 'added'],
      roadmap: ['index', 'roadmapdata'],
      plan: ['roadmapdata'],                                  // #/plan hub: JD_PLAN presence (JD plan card)
      bank: ['index', 'added'],
      flash: ['index'],
      quiz: ['index'],                                        // setup from the light index; the view awaits 'quiz' on start
      exam: ['index', 'exams'],                               // pick screen from the light index; the view awaits 'quiz' for the rest
      algo: ['algos', 'glossary'],
      // setup screen counts from the light index; on start the view loads only the q:<file> groups of the chosen
      // questions (App.needTopics) + 'algos' when the coding round is on
      mock: ['index'],
      companies: ['companies', 'index'],                    // App.stats() (light index)
      labs: ['index'],       // related-questions widget + 'Ôn lý thuyết' links
      account: ['index'],                                     // App.dueItems(), App.stats()
      legal: ['index'],                                       // #/legal (= about page) counts from the light index
      'legal/about': ['index'],
      'legal/privacy': [],
      'legal/terms': [],
      interview: ['companies', 'index'],                      // company presets + App.stats(); seeds: App.needTopics on start
      learn: ['index', 'glossary'],
      path: ['index', 'glossary', 'pathbasics', 'pathdata'],
      assess: ['index', 'companies', 'assess', 'pathdata'],  // placement test: the view awaits 'quiz' on start (docs/ASSESS.md)
      speak: ['drills'],
      news: [],
      sd: ['sd', 'index', 'glossary'],
      projects: ['projects', 'index', 'glossary'],            // lesson/question titles from the light index
      career: ['index', 'companies', 'stars'],
      sdlc: ['sdlc'],
      toeic: ['toeic', 'toeic-lr'],                          // #/toeic: Speaking & Writing + L&R tabs + tips (window.TOEIC, window.TOEIC_LR, window.TOEIC_TIPS)
      toeiclr: ['toeic-lr'],                                  // #/toeiclr TOEIC Listening & Reading + tips 4 kỹ năng
      ckad: ['ckad'],                                         // #/ckad tổng quan + đề thực hành + lab
      bugs: ['bugs', 'index', 'glossary', 'related'],       // related-questions widget + 'Ôn lý thuyết' links
      clean: ['clean', 'index', 'glossary'],                  // #/clean checker + katas; tab Design pattern lists lessons/questions from the light index
      // #/jobs/prep/<jobId>: JD study plan + knowledge summary; the view loads the q:<file> groups of the job's
      // focus topics itself (App.needTopics), so the route no longer waits for the whole bank
      'jobs/prep': ['glossary'],
      aws: ['aws'],                                           // window.AWS_PLAN + window.AWS_QUESTIONS
      freelance: ['freelance'],                               // window.FREELANCE_PLAN + window.FREELANCE_EN
      pricing: [],                                            // #/pricing bảng giá + thanh toán payOS (docs/PAYMENTS.md)
      upwork: ['upwork', 'index'],                            // related chips: tiêu đề chương/case + id câu hỏi ngân hàng
      review: ['index'],                                      // #/review: today's SRS queue (light index only)
      // #/play (Trận tối): home from the light index; the view loads pathdata after the first render (next lesson) and a
      // track's l:<file> when a part needs it. #/play/map: plan Task 11 (docs/superpowers/plans/2026-12-31-game-learning.md)
      play: ['index'],
      invest: [],                                            // #/invest (admin-only): the VIEW awaits App.need(['invest']) only AFTER the admin check
    },
    // Views are lazy too: route 'x' loads css/views/x.css + js/views/x.js on first visit (App.loadView).
    // index.html loads NO view file. Adding a view: add its name here (scripts/check-budget.js checks the files).
    views: ['dashboard', 'roadmap', 'bank', 'flash', 'quiz', 'exam', 'algo', 'mock', 'companies', 'labs', 'account',
      'legal', 'interview', 'learn', 'path', 'assess', 'speak', 'news', 'sd', 'projects', 'career', 'aws', 'freelance', 'upwork', 'sdlc', 'jobs', 'bugs', 'toeic', 'toeiclr', 'ckad', 'pricing', 'invest', 'review', 'clean', 'plan', 'sim', 'play'],

    // views prefetched at idle after the first render (nav targets most used first); the rest load on click
    prefetchViews: ['bank', 'flash', 'learn', 'quiz', 'roadmap', 'path', 'algo', 'mock'],
    // idle prefetch after the first render: only the small groups most screens share (~180 KB brotli). Each route
    // loads its own data; the full set (~12 MB brotli) is opt-in: App.loadAllData() (offline study)
    prefetch: ['index', 'glossary', 'related'],
  };
  // Gated groups: loaded ONLY by an explicit App.need() from their own view (#/invest after the admin check), never by
  // the idle prefetch. app.js prefetches Object.keys(groups), so these are defined NON-enumerable on M.groups:
  // App.need/App.hasData still find them (groups[g]); allFiles() adds them via M.gated. This is a UI gate only — the
  // file itself stays publicly downloadable on the static site/CDN (docs/INVEST.md).
  // Per-track lesson groups 'l:<file>' (e.g. l:lessons-sql.js), like q:<file>: #/learn/<lessonId> awaits only the
  // file of that lesson's track (the lesson page lists and links lessons of the same track only).
  M.groups.lessons.forEach(f => { M.groups['l:' + f] = [f]; });
  M.groups.steps.forEach(f => { M.groups['st:' + f] = [f]; });
  M.groups.labs.forEach(f => { M.groups['lab:' + f] = [f]; });
  // A lab category whose file grew too big is split by id: [[first NNN, file], …] ascending. #/labs/<id> loads only the
  // file of that id (2026-12-07: labs-sql.js was 1172 KB, #/labs/lab-sql-* 2238 KB of a 2500 KB budget).
  // New labs of a split category go to its LAST file (scripts/mk-backlog.js); scripts/validate.js checks every lab sits
  // in labFile(id). Split again by adding [NNN, 'labs-<cat>-3.js'] here and moving those labs.
  M.labSplit = { sql: [[1, 'labs-sql.js'], [43, 'labs-sql-2.js']] };
  /** File of a lab id: labFile('lab-sql-050') → 'labs-sql-2.js', labFile('lab-gc-003') → 'labs-gc.js', bad id → null. */
  M.labFile = function (id) {
    const m = /^lab-([a-z]+)-(\d+)$/.exec(id || '');
    if (!m) return null;
    let f = 'labs-' + m[1] + '.js';
    (M.labSplit[m[1]] || []).forEach(p => { if (+m[2] >= p[0]) f = p[1]; });
    return f;
  };
  /** File new labs of a category go to: the last file of its split, else labs-<cat>.js. */
  M.labNewFile = function (cat) {
    const parts = M.labSplit[cat];
    return parts ? parts[parts.length - 1][1] : 'labs-' + cat + '.js';
  };
  M.gated = ['invest'];
  Object.defineProperty(M.groups, 'invest', { value: ['invest.js'], enumerable: false });   // window.INVEST (Học đầu tư)
  /** Groups a resolved view needs: needsFor('legal', 'privacy') → routes['legal/privacy'] ?? routes.legal ?? [].
   *  bank/flash with a topicId also load the per-file group 'q:<file>' so the view renders full text for that topic. */
  M.needsFor = function (view, param) {
    const k2 = view + '/' + (param || '');
    if (param && M.routes[k2]) return M.routes[k2];
    if ((view === 'bank' || view === 'flash') && param && param !== 'all') {
      const topics = (typeof window !== 'undefined' && Array.isArray(window.TOPICS)) ? window.TOPICS : [];
      const t = topics.find(x => x.id === param);
      if (t && t.file) return ['index', 'q:' + t.file];
      return ['index'];   // unknown topic id: fall back to the light list
    }
    // #/labs/lab-<category>-NNN → only the file holding that lab (labFile: per category, or per id range of a split one)
    if (view === 'labs' && param) {
      const f = M.labFile(param);
      const g = f ? 'lab:' + f : null;
      if (g && M.groups[g]) return [g, 'index', 'glossary', 'related'];
    }
    // #/learn/lesson-<track>-NNN → that track's lesson file only (the lesson list #/learn still needs every track)
    if (view === 'learn' && param) {
      const m = /^lesson-(.+)-\d+$/.exec(param);
      const g = m ? 'l:lessons-' + m[1] + '.js' : null;
      if (g && M.groups[g]) return [g, 'index', 'glossary', 'related'];
    }
    // #/play/map → bản đồ track: light index + pathdata + related (bug/boss liên quan)
    if (view === 'play' && param === 'map') return ['index', 'pathdata', 'related'];
    return M.routes[view] || [];
  };
  /** Per-file question groups for a list of topic ids: topicGroups(['sql', 'db']) → ['q:q-sql.js', 'q:q-spring-data.js']
   *  (deduped, topic order; unknown ids and topics without a file are skipped). Used by App.needTopics() so mock /
   *  interview / jobs load only the files of the topics in play instead of the whole ~22 MB 'questions' group. */
  M.topicGroups = function (ids, topicList) {
    const topics = topicList || ((typeof window !== 'undefined' && Array.isArray(window.TOPICS)) ? window.TOPICS : []);
    const out = [];
    (ids || []).forEach(id => {
      const t = topics.find(x => x.id === id);
      const g = t && t.file ? 'q:' + t.file : null;
      if (g && M.groups[g] && out.indexOf(g) < 0) out.push(g);
    });
    return out;
  };
  /** Every data file in load order: eager first, then groups in declaration order (deduped — a file can live in
   *  more than one group, e.g. q-sql.js is in both `questions` and `q:q-sql.js`). */
  M.allFiles = function () {
    const seen = Object.create(null);
    const out = [];
    M.eager.forEach(f => { if (!seen[f]) { seen[f] = 1; out.push(f); } });
    Object.keys(M.groups).concat(M.gated || []).forEach(g => M.groups[g].forEach(f => { if (!seen[f]) { seen[f] = 1; out.push(f); } }));
    return out;
  };
  root.DATA_MANIFEST = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
