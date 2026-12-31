/* View "clean" — Clean code & Design patterns.
 *   #/clean            check any Java code with App.clean (js/core/cleancode.js): free, instant, no AI; optional AI review
 *   #/clean/kata       refactoring katas (window.CLEAN, js/data/clean.js): spot the smells, refactor, keep tests green
 *   #/clean/<kataId>   one kata
 *   #/clean/patterns   GoF catalog + lessons/questions of topic 'patterns' (lessons-patterns.js, q-patterns.js)
 * Owner: integrator. Contract: AGENTS.md sections 7, 9, 18. */
(function () {
  'use strict';
  const esc = App.esc;

  App.i18n.add({
    vi: {
      'clean.title': 'Clean code & Design pattern',
      'clean.subtitle': 'Dán code Java để máy chấm code smell ngay trên trình duyệt (miễn phí, không tốn lượt AI), luyện refactor có test giữ hành vi, ôn design pattern.',
      'clean.tab.check': '🔍 Kiểm tra code', 'clean.tab.kata': '🏋️ Bài refactor', 'clean.tab.patterns': '🧩 Design pattern', 'clean.tabs': 'Mục Clean code',
      'clean.pasteLabel': 'Code Java của bạn (một class, vài method hoặc cả file)',
      'clean.placeholder': 'Dán code Java vào đây…', 'clean.check': '🧹 Kiểm tra', 'clean.sample': '📋 Code mẫu', 'clean.clear': 'Xoá',
      'clean.ai': '🤖 AI review clean code', 'clean.aiWait': 'AI đang review…', 'clean.shortcut': 'để kiểm tra',
      'clean.privacy': 'Máy chấm chạy ngay trên máy bạn, code không gửi đi đâu. Chỉ nút AI review mới gửi code lên server (tốn 1 lượt).',
      'clean.empty': 'Dán code vào ô trên rồi bấm Kiểm tra.', 'clean.noFindings': 'Không thấy code smell nào máy dò được. Hãy nhờ AI review để soi thêm phần thiết kế.',
      'clean.metrics': '{lines} dòng code · {methods} method · dài nhất {maxLen} dòng · lồng tối đa {nest} · cyclomatic tối đa {cc}',
      'clean.truncated': 'Code quá dài: chỉ chấm 100.000 ký tự đầu.',
      'clean.sev.high': 'Nặng', 'clean.sev.medium': 'Vừa', 'clean.sev.low': 'Nhẹ', 'clean.sev.info': 'Ghi chú',
      'clean.goLine': 'Tới dòng {n}', 'clean.rulesTitle': 'Máy chấm kiểm tra {n} loại code smell',
      'clean.rulesHint': 'Máy dò theo mẫu, không hiểu nghiệp vụ: nó không thấy được vi phạm SRP, tên sai nghiệp vụ hay abstraction thừa. Phần đó cần người review hoặc AI review.',
      'clean.kataSub': 'Code legacy đang chạy đúng nhưng bẩn. Tìm smell, refactor, giữ test xanh, so với lời giải.',
      'clean.kataHow': 'Cách làm: đọc bối cảnh → Bước 1 đánh dấu các smell bạn thấy → Bước 2 refactor trong editor, bấm Chấm clean code (miễn phí) và Chạy test để chắc hành vi không đổi → đạt mục tiêu thì xem lời giải để so cách làm.',
      'clean.kataEmpty': 'Chưa có bài refactor nào.', 'clean.solved': '✅ Đã đạt', 'clean.minutes': '{n} phút', 'clean.back': '← Danh sách bài refactor',
      'clean.notFound': 'Không tìm thấy bài này.', 'clean.story': 'Bối cảnh',
      'clean.step1': 'Bước 1: Tìm code smell', 'clean.step1Hint': 'Đọc code gốc, đánh dấu những smell bạn thấy, rồi bấm Kiểm tra. Đáp án là những gì máy chấm tìm được trong code gốc.',
      'clean.spotCheck': 'Kiểm tra', 'clean.spotResult': 'Đúng {ok}/{total}. ✓ = smell có trong code, ✗ = không có.',
      'clean.step2': 'Bước 2: Refactor', 'clean.target': 'Mục tiêu: mọi test xanh, điểm clean ≥ {n}/100, không còn lỗi nặng.',
      'clean.checkKata': '🧹 Chấm clean code', 'clean.run': '▶ Chạy test', 'clean.hint': '💡 Gợi ý', 'clean.reset': '↺ Code gốc',
      'clean.resetConfirm': 'Khôi phục code gốc? Phần bạn đã sửa sẽ mất.', 'clean.running': 'Đang biên dịch và chạy test…',
      'clean.notConfigured': 'Máy chủ chạy code chưa được cấu hình. Bạn vẫn chấm clean code và nhờ AI review được.',
      'clean.compare': 'Điểm của bạn {now}/100 · code gốc {start} · lời giải {ref}',
      'clean.pass': '🎉 Đạt: test xanh và code đã sạch. Mở lời giải để so cách làm.',
      'clean.needClean': 'Test xanh: hành vi giữ nguyên. Còn thiếu điểm clean: xem danh sách smell bên trên.',
      'clean.answer': '📖 Lời giải', 'clean.answerConfirm': 'Bạn chưa đạt mục tiêu. Xem lời giải luôn?', 'clean.refCode': 'Code sau refactor (tham khảo)',
      'clean.patSub': '23 pattern GoF theo 3 nhóm. Pattern có bài học sẽ có link; bài mới được thêm dần.',
      'clean.patCreational': 'Khởi tạo (Creational)', 'clean.patStructural': 'Cấu trúc (Structural)', 'clean.patBehavioral': 'Hành vi (Behavioral)',
      'clean.patLesson': '📖 Bài học', 'clean.patSoon': 'đang soạn', 'clean.patOther': 'Bài học clean code và pattern khác',
      'clean.patBank': '📚 Câu hỏi phỏng vấn ({n})', 'clean.patFlash': '🃏 Flashcard', 'clean.patQuiz': '✅ Trắc nghiệm',
      'clean.stars': 'Sao', 'clean.time': 'Thời gian', 'clean.targetTime': 'Mục tiêu {n} phút',
      'clean.pause': 'Tạm dừng', 'clean.resume': 'Tiếp tục', 'clean.start': 'Bắt đầu',
      'clean.replay': 'Chơi lại màn', 'clean.replayConfirm': 'Nạp lại code gốc và reset đồng hồ, gợi ý? Phần bạn đã sửa sẽ mất.',
      'clean.xp': '+{n} ★ · +{m} XP',
    },
    en: {
      'clean.title': 'Clean code & Design patterns',
      'clean.subtitle': 'Paste Java code to have code smells checked right in your browser (free, no AI credit), practise refactoring under tests, review design patterns.',
      'clean.tab.check': '🔍 Check code', 'clean.tab.kata': '🏋️ Refactoring katas', 'clean.tab.patterns': '🧩 Design patterns', 'clean.tabs': 'Clean code sections',
      'clean.pasteLabel': 'Your Java code (a class, a few methods or a whole file)',
      'clean.placeholder': 'Paste Java code here…', 'clean.check': '🧹 Check', 'clean.sample': '📋 Sample code', 'clean.clear': 'Clear',
      'clean.ai': '🤖 AI clean-code review', 'clean.aiWait': 'AI is reviewing…', 'clean.shortcut': 'to check',
      'clean.privacy': 'The checker runs on your machine; your code goes nowhere. Only the AI review button sends it to the server (1 credit).',
      'clean.empty': 'Paste code above and press Check.', 'clean.noFindings': 'No smell the checker can detect. Ask the AI review for design-level feedback.',
      'clean.metrics': '{lines} code lines · {methods} methods · longest {maxLen} lines · max nesting {nest} · max cyclomatic {cc}',
      'clean.truncated': 'Code too long: only the first 100,000 characters were checked.',
      'clean.sev.high': 'High', 'clean.sev.medium': 'Medium', 'clean.sev.low': 'Low', 'clean.sev.info': 'Note',
      'clean.goLine': 'Go to line {n}', 'clean.rulesTitle': 'The checker looks for {n} kinds of code smell',
      'clean.rulesHint': 'The checker matches patterns and does not understand the domain: it cannot see SRP violations, misleading domain names or needless abstraction. That needs a human or the AI review.',
      'clean.kataSub': 'Legacy code that works but is messy. Spot the smells, refactor, keep the tests green, compare with the reference.',
      'clean.kataHow': 'How: read the context → Step 1 tick the smells you see → Step 2 refactor in the editor, press Check (free) and Run tests to keep behaviour → once you hit the target, open the reference.',
      'clean.kataEmpty': 'No kata yet.', 'clean.solved': '✅ Done', 'clean.minutes': '{n} min', 'clean.back': '← All katas',
      'clean.notFound': 'Kata not found.', 'clean.story': 'Context',
      'clean.step1': 'Step 1: Spot the smells', 'clean.step1Hint': 'Read the original code, tick the smells you see, then press Check. The answer is what the checker finds in the original.',
      'clean.spotCheck': 'Check', 'clean.spotResult': '{ok}/{total} right. ✓ = present in the code, ✗ = not present.',
      'clean.step2': 'Step 2: Refactor', 'clean.target': 'Target: all tests green, clean score ≥ {n}/100, no high-severity finding.',
      'clean.checkKata': '🧹 Check clean code', 'clean.run': '▶ Run tests', 'clean.hint': '💡 Hint', 'clean.reset': '↺ Original code',
      'clean.resetConfirm': 'Restore the original code? Your changes will be lost.', 'clean.running': 'Compiling and running tests…',
      'clean.notConfigured': 'The code runner is not configured. You can still check clean code and ask the AI review.',
      'clean.compare': 'Your score {now}/100 · original {start} · reference {ref}',
      'clean.pass': '🎉 Done: tests green and the code is clean. Open the reference to compare.',
      'clean.needClean': 'Tests green: behaviour kept. The clean score is not there yet: see the smells above.',
      'clean.answer': '📖 Reference', 'clean.answerConfirm': 'You have not hit the target yet. Show the reference anyway?', 'clean.refCode': 'Refactored code (reference)',
      'clean.patSub': 'The 23 GoF patterns in 3 groups. Patterns with a lesson are linked; more lessons are on the way.',
      'clean.patCreational': 'Creational', 'clean.patStructural': 'Structural', 'clean.patBehavioral': 'Behavioral',
      'clean.patLesson': '📖 Lesson', 'clean.patSoon': 'coming', 'clean.patOther': 'Other clean-code and pattern lessons',
      'clean.patBank': '📚 Interview questions ({n})', 'clean.patFlash': '🃏 Flashcards', 'clean.patQuiz': '✅ Quiz',
      'clean.stars': 'Stars', 'clean.time': 'Time', 'clean.targetTime': 'Target {n} minutes',
      'clean.pause': 'Pause', 'clean.resume': 'Resume', 'clean.start': 'Start',
      'clean.replay': 'Retry attempt', 'clean.replayConfirm': 'Restore the original code and reset the clock and hints? Your changes will be lost.',
      'clean.xp': '+{n} ★ · +{m} XP',
    },
  });

  const t = (k, p) => App.t(k, p);
  const katas = () => window.CLEAN || [];
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };
  const MINE = 'sjp.clean.mine', INBOX = 'sjp.clean.inbox', draftKey = id => 'sjp.clean.draft.' + id;
  const solved = k => App.store.getStatus(k.id) === 'known';
  const starText = st => {
    if (!st) return '☆☆☆';
    let s = '';
    for (let k = 1; k <= 3; k++) s += k <= st.s ? '★' : '☆';
    return st.self ? s + ' *' : s;
  };
  const SEV_CLS = { high: 'bad', medium: 'warn', low: '', info: '' };
  const longAnswer = text => (App.ui && App.ui.answer ? App.ui.answer(App.md(text), { lang: 'vi' }) : '<div class="md">' + App.md(text) + '</div>');
  const SAMPLE = [
    'public class OrderManager {',
    '    public static List data = new ArrayList();',
    '    @Autowired',
    '    private OrderRepository repo;',
    '',
    '    public String process(String id, String type, boolean flag, int qty, double price, String coupon) {',
    '        String res = "";',
    '        try {',
    '            if (id != null) {',
    '                if (type == "VIP") {',
    '                    for (int i = 0; i < qty; i++) {',
    '                        if (flag == true) {',
    '                            res += "item" + i;',
    '                        }',
    '                    }',
    '                    price = price * 0.85;',
    '                } else if (type.equals("NORMAL")) {',
    '                    price = price * 0.95;',
    '                }',
    '                // repo.save(id, price);',
    '                System.out.println("Order " + id + " price " + price);',
    '            }',
    '        } catch (Exception e) {',
    '        }',
    '        return res;',
    '    }',
    '}',
  ].join('\n');
  // GoF catalog: [name, group, intent]; a lesson of track 'patterns' whose title starts with the name is linked
  const GOF = [
    ['Singleton', 'c', 'Một instance duy nhất cho cả ứng dụng (Spring bean mặc định là singleton).'],
    ['Factory Method', 'c', 'Để lớp con hoặc một method quyết định tạo object cụ thể nào.'],
    ['Abstract Factory', 'c', 'Tạo cả một họ object đi cùng nhau mà không gắn với class cụ thể.'],
    ['Builder', 'c', 'Dựng object nhiều tham số từng bước, dễ đọc, bất biến.'],
    ['Prototype', 'c', 'Tạo object mới bằng cách sao chép một object mẫu.'],
    ['Adapter', 's', 'Bọc API cũ hoặc của bên thứ ba cho khớp interface mà code của bạn cần.'],
    ['Bridge', 's', 'Tách abstraction khỏi implementation để hai bên thay đổi độc lập.'],
    ['Composite', 's', 'Xử lý cây đối tượng (menu, thư mục, giỏ hàng lồng) như một đối tượng.'],
    ['Decorator', 's', 'Thêm hành vi (cache, log, retry) bằng cách bọc lớp ngoài, không sửa class gốc.'],
    ['Facade', 's', 'Một cửa ngõ đơn giản che hệ thống con phức tạp.'],
    ['Flyweight', 's', 'Chia sẻ phần dữ liệu dùng chung để tiết kiệm bộ nhớ.'],
    ['Proxy', 's', 'Đứng thay object thật để kiểm soát truy cập: AOP, @Transactional, lazy load.'],
    ['Chain of Responsibility', 'b', 'Chuyền request qua chuỗi handler: filter chain, interceptor, validator.'],
    ['Command', 'b', 'Đóng gói một yêu cầu thành object để xếp hàng, undo, ghi log.'],
    ['Interpreter', 'b', 'Biểu diễn và chạy ngữ pháp của một ngôn ngữ nhỏ (rule engine, SpEL).'],
    ['Iterator', 'b', 'Duyệt một tập hợp mà không lộ cấu trúc bên trong.'],
    ['Mediator', 'b', 'Gom giao tiếp nhiều-nhiều giữa các object về một điểm trung gian.'],
    ['Memento', 'b', 'Chụp và khôi phục trạng thái mà không phá đóng gói (undo, snapshot).'],
    ['Observer', 'b', 'Báo cho các subscriber khi trạng thái đổi: event, listener, pub/sub.'],
    ['State', 'b', 'Đổi hành vi theo trạng thái, thay cho switch trạng thái rải khắp nơi.'],
    ['Strategy', 'b', 'Hoán đổi thuật toán lúc chạy qua cùng một interface (tính phí, thanh toán).'],
    ['Template Method', 'b', 'Khung thuật toán cố định, lớp con điền từng bước (JdbcTemplate).'],
    ['Visitor', 'b', 'Thêm thao tác mới cho một cây class mà không sửa các class đó.'],
  ];

  function tabs(cur) {
    return '<nav class="view-tabs" aria-label="' + esc(t('clean.tabs')) + '">' +
      [['check', '#/clean'], ['kata', '#/clean/kata'], ['patterns', '#/clean/patterns']].map(([k, href]) =>
        '<a href="' + href + '"' + (k === cur ? ' class="active" aria-current="page"' : '') + '>' + esc(t('clean.tab.' + k)) + '</a>').join('') + '</nav>';
  }
  function head(sub) {
    return '<div class="page-head"><h1>🧹 ' + esc(t('clean.title')) + '</h1><p class="muted">' + esc(sub || t('clean.subtitle')) + '</p></div>';
  }

  /** Report HTML for App.clean.check(); extra = optional line under the score (kata comparison). */
  function reportHtml(r, extra) {
    if (!r || r.score == null) return '<p class="muted">' + esc(t('clean.empty')) + '</p>';
    const m = r.metrics, cls = r.score >= 90 ? 'ok' : r.score >= 75 ? 'info' : r.score >= 55 ? 'warn' : 'bad';
    return '<div class="cl-score"><span class="cl-ring cl-' + cls + '" style="--p:' + r.score + '"><b>' + r.score + '</b></span><div>' +
      '<p class="cl-grade">' + esc(r.grade + ' · ' + r.gradeLabel) + '</p>' +
      '<p class="muted small">' + esc(t('clean.metrics', { lines: m.lines, methods: m.methods, maxLen: m.maxMethodLines, nest: m.maxNesting, cc: m.maxComplexity })) + '</p>' +
      (extra ? '<p class="small">' + esc(extra) + '</p>' : '') + (r.truncated ? '<p class="small">' + esc(t('clean.truncated')) + '</p>' : '') + '</div></div>' +
      (r.findings.length ? '<ol class="cl-findings">' + r.findings.map(f =>
        '<li class="cl-f cl-' + f.sev + '"><button type="button" class="btn sm cl-line" data-line="' + f.line + '" aria-label="' + esc(t('clean.goLine', { n: f.line })) + '">L' + f.line + '</button>' +
        '<div><span class="badge ' + SEV_CLS[f.sev] + '">' + esc(t('clean.sev.' + f.sev)) + '</span> <b>' + esc(f.name) + '</b>: ' + esc(f.msg) +
        '<div class="muted small">💡 ' + esc(f.fix) + '</div></div></li>').join('') + '</ol>'
        : '<p class="cl-none">✨ ' + esc(t('clean.noFindings')) + '</p>');
  }

  function rulesHtml() {
    const ids = Object.keys(App.clean.RULES);
    return '<details class="card cl-rules"><summary>' + esc(t('clean.rulesTitle', { n: ids.length })) + '</summary>' +
      '<p class="muted small">' + esc(t('clean.rulesHint')) + '</p><ul>' + ids.map(id => {
        const r = App.clean.RULES[id], L = App.lang === 'en' ? r[2] : r[1];
        return '<li><span class="badge ' + SEV_CLS[r[0]] + '">' + esc(t('clean.sev.' + r[0])) + '</span> <b>' + esc(L[0]) + '</b>: ' + esc(L[2]) + '</li>';
      }).join('') + '</ul></details>';
  }

  function goLine(editor, n) {
    const lines = editor.value.split('\n');
    let start = 0;
    for (let i = 0; i < n - 1 && i < lines.length; i++) start += lines[i].length + 1;
    const end = start + (lines[n - 1] || '').length;
    editor.focus();
    editor.setSelectionRange(start, end);
    const lh = parseFloat(getComputedStyle(editor).lineHeight) || 20;
    editor.scrollTop = Math.max(0, (n - 4) * lh);
  }

  // Tab inserts 4 spaces instead of leaving the editor
  function tabKey(e, editor) {
    if (e.key !== 'Tab' || e.shiftKey) return false;
    e.preventDefault();
    const s = editor.selectionStart, en = editor.selectionEnd;
    editor.value = editor.value.slice(0, s) + '    ' + editor.value.slice(en);
    editor.selectionStart = editor.selectionEnd = s + 4;
    return true;
  }

  async function aiReview(btn, box, payload) {
    if (btn.disabled) return;
    btn.disabled = true;
    box.innerHTML = '<span class="ai-loading">' + esc(t('clean.aiWait')) + '</span>';
    try { box.innerHTML = App.ui.codeFeedback(await App.ai.review(Object.assign({ focus: 'clean' }, payload))); }
    catch (e) { box.innerHTML = App.ui.error(e); }
    finally { btn.disabled = false; }
  }

  // ---------- tab 1: check any code ----------
  function renderCheck(root) {
    let inbox = null;
    try { inbox = sessionStorage.getItem(INBOX); sessionStorage.removeItem(INBOX); } catch (e) { /* private mode */ }
    const code = inbox || LS.get(MINE) || '';
    root.innerHTML = tabs('check') + head() +
      '<section class="card cl-work"><label class="cl-label" for="cl-code">' + esc(t('clean.pasteLabel')) + '</label>' +
      '<textarea id="cl-code" class="textarea cl-editor" rows="16" spellcheck="false" autocapitalize="off" autocorrect="off" wrap="off" placeholder="' + esc(t('clean.placeholder')) + '">' + esc(code) + '</textarea>' +
      '<div class="row cl-actions"><button type="button" class="btn primary" data-act="check">' + esc(t('clean.check')) + '</button>' +
      '<button type="button" class="btn" data-act="sample">' + esc(t('clean.sample')) + '</button>' +
      '<button type="button" class="btn" data-act="ai">' + esc(t('clean.ai')) + '</button>' +
      '<button type="button" class="btn sm" data-act="clear">' + esc(t('clean.clear')) + '</button>' +
      '<span class="muted small"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> ' + esc(t('clean.shortcut')) + '</span></div>' +
      '<p class="muted small">' + esc(t('clean.privacy')) + '</p></section>' +
      '<section class="card cl-report" aria-live="polite"></section><div class="cl-ai" aria-live="polite"></div>' + rulesHtml();
    const editor = root.querySelector('.cl-editor'), report = root.querySelector('.cl-report');
    let timer = 0;
    const run = () => { report.innerHTML = reportHtml(App.clean.check(editor.value)); };
    if (code.trim()) run(); else report.innerHTML = reportHtml(null);
    const onClick = e => {
      const ln = e.target.closest('[data-line]');
      if (ln) { goLine(editor, +ln.dataset.line); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'check') run();
      else if (act === 'sample') { editor.value = SAMPLE; LS.set(MINE, SAMPLE); run(); }
      else if (act === 'clear') { editor.value = ''; LS.del(MINE); report.innerHTML = reportHtml(null); root.querySelector('.cl-ai').innerHTML = ''; editor.focus(); }
      else if (act === 'ai') {
        if (!editor.value.trim()) { report.innerHTML = reportHtml(null); return; }
        aiReview(a, root.querySelector('.cl-ai'), {
          title: 'Code người học tự kiểm tra',
          prompt: 'Người học dán đoạn code Java của họ để được review clean code. Không có đề bài và không có lời giải tham khảo.',
          reference: '', code: editor.value, analysis: App.clean.summary(App.clean.check(editor.value, { lang: 'vi' })),
        });
      }
    };
    const onKey = e => {
      if (e.target !== editor) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
      tabKey(e, editor);
    };
    const onInput = e => {
      if (e.target !== editor) return;
      clearTimeout(timer);
      timer = setTimeout(() => { LS.set(MINE, editor.value); run(); }, 450);
    };
    root.addEventListener('click', onClick); root.addEventListener('keydown', onKey); root.addEventListener('input', onInput);
    return () => { clearTimeout(timer); root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.removeEventListener('input', onInput); };
  }

  // ---------- tab 2: katas ----------
  function renderKataList(root) {
    const list = katas(), done = list.filter(solved).length;
    root.innerHTML = tabs('kata') + head(t('clean.kataSub')) +
      '<div class="card"><div class="progress"><i class="ok" style="width:' + (list.length ? Math.round(done * 100 / list.length) : 0) + '%"></i></div>' +
      '<p class="muted small">' + esc(t('clean.solved')) + ': ' + done + '/' + list.length + '</p><p class="small">' + esc(t('clean.kataHow')) + '</p></div>' +
      (list.length ? '<div class="cl-grid">' + list.map(k => {
        const st = App.game ? App.game.stars(k.id) : null;
        return '<a class="card cl-card" href="#/clean/' + esc(k.id) + '"><div class="cl-card-top"><span class="badge">' + esc((App.LEVELS && App.LEVELS[k.level]) || k.level) + '</span>' +
        '<span class="muted small">⏱ ' + esc(t('clean.minutes', { n: k.minutes })) + '</span>' +
        (st ? '<span class="muted small">' + esc(starText(st)) + '</span>' : '') +
        (solved(k) ? '<span class="badge ok">' + esc(t('clean.solved')) + '</span>' : '') + '</div>' +
        '<h3>' + esc(k.title) + '</h3><div class="cl-tags">' + (k.smells || []).slice(0, 4).map(s => '<span class="cl-tag">' + esc(App.clean.ruleName(s)) + '</span>').join('') + '</div></a>';
      }).join('') + '</div>'
        : '<div class="empty"><p>' + esc(t('clean.kataEmpty')) + '</p></div>');
    return () => {};
  }

  // deterministic option list for the smell quiz: every rule found in the starter + distractors up to 8
  function spotOptions(k, found) {
    const ids = Object.keys(App.clean.RULES).filter(id => !found.has(id) && !/^(todo|long-line|unused-import|god-class)$/.test(id));
    let seed = 0;
    for (const ch of k.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const pick = [];
    while (pick.length < Math.max(3, 8 - found.size) && ids.length) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      pick.push(ids.splice(seed % ids.length, 1)[0]);
    }
    return [...found, ...pick].sort((a, b) => App.clean.ruleName(a).localeCompare(App.clean.ruleName(b)));
  }

  function renderKata(root, k) {
    const start = App.clean.check(k.starter), ref = App.clean.check(k.reference);
    const found = new Set(start.findings.map(f => f.rule)), target = Math.min(85, ref.score);
    const targetMin = Math.max(8, Math.round(k.minutes * 0.6));
    const st = App.game ? App.game.stars(k.id) : null;
    const code = LS.get(draftKey(k.id)) ?? k.starter;
    root.innerHTML = tabs('kata') + '<p><a href="#/clean/kata">' + esc(t('clean.back')) + '</a></p>' +
      '<div class="page-head"><h1>🧹 ' + esc(k.title) + '</h1><p class="cl-meta"><span class="badge">' + esc((App.LEVELS && App.LEVELS[k.level]) || k.level) + '</span> ' +
      '<span class="muted small">⏱ ' + esc(t('clean.minutes', { n: k.minutes })) + '</span> <span class="cl-solved">' + (solved(k) ? '<span class="badge ok">' + esc(t('clean.solved')) + '</span>' : '') + '</span></p></div>' +
      '<section class="card"><h2 class="cl-h">' + esc(t('clean.story')) + '</h2><div class="md">' + App.md(k.story) + '</div></section>' +
      '<section class="card"><h2 class="cl-h">' + esc(t('clean.step1')) + '</h2><p class="muted small">' + esc(t('clean.step1Hint')) + '</p>' +
      '<div class="md">' + App.md('~~~java\n' + k.starter + '\n~~~') + '</div>' +
      '<fieldset class="cl-spot"><legend class="sr-only">' + esc(t('clean.step1')) + '</legend>' + spotOptions(k, found).map(id =>
        '<label class="cl-opt"><input type="checkbox" value="' + esc(id) + '"> <span>' + esc(App.clean.ruleName(id)) + '</span> <i class="cl-mark" aria-hidden="true"></i></label>').join('') + '</fieldset>' +
      '<div class="row"><button type="button" class="btn" data-act="spot">' + esc(t('clean.spotCheck')) + '</button><span class="cl-spot-result small" aria-live="polite"></span></div></section>' +
      '<section class="card cl-work"><h2 class="cl-h">' + esc(t('clean.step2')) + '</h2><p class="small">' + esc(t('clean.target', { n: target })) + '</p>' +
      '<div class="cl-ex-meta"><span class="cl-stars" data-cl-stars aria-label="' + esc(t('clean.stars')) + '">' + esc(starText(st)) + '</span>' +
      '<span class="cl-clock" data-cl-clock title="' + esc(t('clean.targetTime', { n: targetMin })) + '" aria-label="' + esc(t('clean.time')) + '">00:00</span>' +
      '<button type="button" class="btn sm" data-act="timer" data-cl-timer aria-label="' + esc(t('clean.pause')) + '">' + esc(t('clean.pause')) + '</button>' +
      '<button type="button" class="btn sm" data-act="replay" title="' + esc(t('clean.replayConfirm')) + '" aria-label="' + esc(t('clean.replay')) + '">🔄 ' + esc(t('clean.replay')) + '</button>' +
      '<span class="muted small" data-cl-xp></span></div>' +
      '<textarea class="textarea cl-editor" rows="18" spellcheck="false" autocapitalize="off" autocorrect="off" wrap="off" aria-label="' + esc(t('clean.step2')) + '">' + esc(code) + '</textarea>' +
      '<div class="row cl-actions"><button type="button" class="btn primary" data-act="check">' + esc(t('clean.checkKata')) + '</button>' +
      '<button type="button" class="btn" data-act="run">' + esc(t('clean.run')) + '</button>' +
      '<button type="button" class="btn" data-act="ai">' + esc(t('clean.ai')) + '</button>' +
      '<button type="button" class="btn" data-act="hint">' + esc(t('clean.hint')) + ' <span class="cl-hint-count">0/' + (k.hints || []).length + '</span></button>' +
      '<button type="button" class="btn sm" data-act="reset">' + esc(t('clean.reset')) + '</button>' +
      '<span class="muted small"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> ' + esc(t('clean.shortcut')) + '</span></div>' +
      '<div class="cl-hints"></div><div class="cl-report" aria-live="polite"></div><div class="cl-run" aria-live="polite"></div><div class="cl-ai" aria-live="polite"></div></section>' +
      '<div class="row"><button type="button" class="btn" data-act="answer">' + esc(t('clean.answer')) + '</button></div>' +
      '<section class="cl-answer" hidden><div class="card">' + longAnswer(k.explain) + '</div>' +
      '<div class="card"><h2 class="cl-h">' + esc(t('clean.refCode')) + '</h2><div class="md">' + App.md('~~~java\n' + k.reference + '\n~~~') + '</div></div></section>' +
      (App.ui.relatedQuestions && (k.related || []).length ? App.ui.relatedQuestions({ ids: k.related, tags: k.tags, limit: 4 }) : '');

    const editor = root.querySelector('.cl-editor'), report = root.querySelector('.cl-report'), runBox = root.querySelector('.cl-run');
    let lastRun = null, hintsShown = 0, solutionShown = false, saveTimer = 0;
    // đồng hồ lần chơi: tự chạy ở lần gõ phím đầu tiên trong editor; tạm dừng thì mất ★★★ của lần đó
    const targetMs = targetMin * 60000;
    const clock = { start: null, paused: false, frozen: 0, everPaused: false };
    const starsEl = root.querySelector('[data-cl-stars]');
    const clockEl = root.querySelector('[data-cl-clock]');
    const clockBtn = root.querySelector('[data-cl-timer]');
    const xpEl = root.querySelector('[data-cl-xp]');
    let raf = 0;
    const fmt = ms => {
      const s = Math.floor(ms / 1000);
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    };
    const elapsed = () => clock.start == null ? clock.frozen : (clock.paused ? clock.frozen : Date.now() - clock.start);
    function renderClock() {
      if (clockEl) clockEl.textContent = fmt(elapsed());
      if (clockBtn) {
        const label = clock.start == null ? t('clean.start') : clock.paused ? t('clean.resume') : t('clean.pause');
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
      const s = App.game ? App.game.stars(k.id) : null;
      if (starsEl) {
        starsEl.textContent = starText(s);
        starsEl.setAttribute('aria-label', t('clean.stars') + ': ' + starText(s));
      }
    }
    function awardStars(self) {
      if (!App.game) return;
      const before = App.game.stars(k.id);
      let s = 1;
      if (!hintsShown && !solutionShown) s += 1;
      if (s === 2 && !clock.everPaused && elapsed() <= targetMs) s += 1;
      if (self) s = 1;    // đường offline chỉ ★
      const n = App.game.setStars(k.id, s, elapsed(), self);
      if (n > 0) {
        const xp = n * App.game.XP.chapterBossStar + (before ? 0 : App.game.XP.chapterBoss);
        App.game.award(xp);
        if (xpEl) xpEl.textContent = t('clean.xp', { n, m: xp });
      }
      renderStars();
    }
    const score = () => {
      const r = App.clean.check(editor.value);
      report.innerHTML = reportHtml(r, t('clean.compare', { now: r.score == null ? 0 : r.score, start: start.score, ref: ref.score }));
      return r;
    };
    const isClean = r => r.score != null && r.score >= target && !r.findings.some(f => f.sev === 'high');
    function verdict(parsed, box, self) {
      lastRun = parsed;
      if (!(parsed.allPassed && parsed.total)) return;
      const ok = isClean(score());
      box.insertAdjacentHTML('beforeend', '<p class="cl-pass">' + esc(t(ok ? 'clean.pass' : 'clean.needClean')) + '</p>');
      if (ok) {
        if (!solved(k)) {
          App.store.setStatus(k.id, 'known'); App.store.log('algo');
          root.querySelector('.cl-solved').innerHTML = '<span class="badge ok">' + esc(t('clean.solved')) + '</span>';
        }
        stopClock();
        awardStars(!!self);
      }
    }
    function offline(err) {
      App.code.offline(runBox, { userCode: () => editor.value, tests: k.tests, error: err, onResult: (r, parsed, box) => verdict(parsed, box, true) });
    }
    async function runTests(btn) {
      if (btn.disabled) return;
      btn.disabled = true;
      runBox.innerHTML = '<span class="ai-loading">' + esc(t('clean.running')) + '</span>';
      try {
        const r = await App.ai.run(App.code.assemble(editor.value, k.tests));
        if (r.configured === false) { offline({ message: t('clean.notConfigured') }); return; }
        const parsed = App.code.parse(r.stdout);
        runBox.innerHTML = App.ui.runResult(r, parsed);
        lastRun = Object.assign({ stdout: r.stdout }, parsed);
        verdict(lastRun, runBox);
      } catch (e) { offline(e); }
      finally { btn.disabled = false; }
    }
    const onClick = e => {
      const ln = e.target.closest('[data-line]');
      if (ln) { goLine(editor, +ln.dataset.line); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'check') score();
        else if (act === 'run') runTests(a);
        else if (act === 'timer') toggleClock();
        else if (act === 'ai') aiReview(a, root.querySelector('.cl-ai'), {
        title: 'Refactor clean code: ' + k.title, prompt: k.story + '\n\nRubric: ' + (k.rubric || []).join('; '), reference: k.reference, code: editor.value,
        run: lastRun ? { passed: lastRun.passed, total: lastRun.total, output: String(lastRun.stdout || '').slice(0, 3000) } : undefined,
        analysis: App.clean.summary(App.clean.check(editor.value, { lang: 'vi' })),
      });
      else if (act === 'hint') {
        const hints = k.hints || [];
        if (hintsShown >= hints.length) return;
        hintsShown++;
        root.querySelector('.cl-hints').innerHTML = hints.slice(0, hintsShown).map((h, i) => '<div class="cl-hint">💡 ' + (i + 1) + '. ' + App.md(h).replace(/^<p>|<\/p>$/g, '') + '</div>').join('');
        root.querySelector('.cl-hint-count').textContent = hintsShown + '/' + hints.length;
        } else if (act === 'reset') {
          if (confirm(t('clean.resetConfirm'))) { editor.value = k.starter; LS.del(draftKey(k.id)); report.innerHTML = runBox.innerHTML = ''; }
        } else if (act === 'replay') {
          if (!confirm(t('clean.replayConfirm'))) return;
          editor.value = k.starter;
          LS.del(draftKey(k.id));
          report.innerHTML = runBox.innerHTML = root.querySelector('.cl-ai').innerHTML = root.querySelector('.cl-hints').innerHTML = '';
          lastRun = null;
          hintsShown = 0;
          solutionShown = false;
          root.querySelector('.cl-hint-count').textContent = '0/' + (k.hints || []).length;
          const xp = root.querySelector('[data-cl-xp]');
          if (xp) xp.textContent = '';
          resetClock();
          renderStars();
        } else if (act === 'spot') {
        let ok = 0;
        const opts = root.querySelectorAll('.cl-opt');
        opts.forEach(o => {
          const box = o.querySelector('input'), present = found.has(box.value);
          if (box.checked === present) ok++;
          o.classList.toggle('cl-yes', present); o.classList.toggle('cl-no', !present);
          o.querySelector('.cl-mark').textContent = present ? '✓' : '✗';
        });
        root.querySelector('.cl-spot-result').textContent = t('clean.spotResult', { ok, total: opts.length });
        } else if (act === 'answer') {
          const sec = root.querySelector('.cl-answer');
          if (!sec.hidden) { sec.hidden = true; return; }
          if (!solved(k) && !confirm(t('clean.answerConfirm'))) return;
          sec.hidden = false;
          solutionShown = true;      // mở lời giải trong lần chơi này → tối đa ★★
          sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };
    const onKey = e => {
      if (e.target !== editor) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); score(); return; }
      tabKey(e, editor);
    };
    const onInput = e => {
      if (e.target !== editor) return;
      startClock();   // lần gõ phím đầu tiên của editor thì đồng hồ chạy
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => LS.set(draftKey(k.id), editor.value), 400);
    };
    root.addEventListener('click', onClick); root.addEventListener('keydown', onKey); root.addEventListener('input', onInput);
    return () => {
      clearTimeout(saveTimer);
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (editor.value !== k.starter) LS.set(draftKey(k.id), editor.value);
      root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.removeEventListener('input', onInput);
    };
  }

  // ---------- tab 3: design patterns ----------
  function renderPatterns(root) {
    const lessons = (App.lite ? App.lite('lessons') : App.lessons()).filter(l => l.track === 'patterns');
    const used = new Set();
    const lessonOf = name => {
      const l = lessons.find(x => x.title.toLowerCase().startsWith(name.toLowerCase()));
      if (l) used.add(l.id);
      return l;
    };
    const st = App.stats ? App.stats('patterns') : { total: 0 };
    const group = (g, key) => '<section class="card"><h2 class="cl-h">' + esc(t(key)) + '</h2><ul class="cl-pat">' + GOF.filter(p => p[1] === g).map(p => {
      const l = lessonOf(p[0]);
      return '<li><b>' + esc(p[0]) + '</b> <span class="muted">' + esc(p[2]) + '</span> ' +
        (l ? '<a class="btn sm" href="#/learn/' + esc(l.id) + '">' + esc(t('clean.patLesson')) + '</a>' : '<span class="cl-soon small">' + esc(t('clean.patSoon')) + '</span>') + '</li>';
    }).join('') + '</ul></section>';
    const body = group('c', 'clean.patCreational') + group('s', 'clean.patStructural') + group('b', 'clean.patBehavioral');
    const others = lessons.filter(l => !used.has(l.id));
    root.innerHTML = tabs('patterns') + head(t('clean.patSub')) +
      '<div class="row cl-links"><a class="btn" href="#/bank/patterns">' + esc(t('clean.patBank', { n: st.total || 0 })) + '</a>' +
      '<a class="btn" href="#/flash/patterns">' + esc(t('clean.patFlash')) + '</a><a class="btn" href="#/quiz">' + esc(t('clean.patQuiz')) + '</a></div>' + body +
      (others.length ? '<section class="card"><h2 class="cl-h">' + esc(t('clean.patOther')) + '</h2><ul class="cl-pat">' +
        others.map(l => '<li><a href="#/learn/' + esc(l.id) + '">' + esc(l.title) + '</a></li>').join('') + '</ul></section>' : '');
    return () => {};
  }

  App.registerView('clean', {
    get title() { return t('clean.title'); },
    render(root, params) {
      const p = params && params[0];
      if (!p) return renderCheck(root);
      if (p === 'kata') return renderKataList(root);
      if (p === 'patterns') return renderPatterns(root);
      const k = katas().find(x => x.id === p);
      if (!k) { root.innerHTML = '<div class="empty"><h2>' + esc(t('clean.notFound')) + '</h2><p><a href="#/clean/kata">' + esc(t('clean.back')) + '</a></p></div>'; return () => {}; }
      return renderKata(root, k);
    },
  });
})();
