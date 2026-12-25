/*
 * View "interview" — continuous AI mock interview by voice (AGENTS.md section 11).
 * Screens: setup → session (chat; interviewer speaks via speechSynthesis, candidate answers by mic or keyboard)
 * → result (Claude's panel feedback). The running session is kept in localStorage so a reload resumes it.
 */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'interview.title': 'Phỏng vấn AI',
      'interview.subtitle': 'Hội thoại liên tục với interviewer AI bằng giọng nói: hỏi, nghe bạn trả lời, đào sâu như vòng phỏng vấn thật, rồi chấm và nhận xét cuối buổi.',
      'interview.resume': 'Bạn có một buổi đang dở',
      'interview.resumeBtn': 'Tiếp tục',
      'interview.discardBtn': 'Bỏ buổi này',
      'interview.langLabel': 'Ngôn ngữ',
      'interview.levelLabel': 'Level',
      'interview.durationLabel': 'Thời lượng',
      'interview.personaLabel': 'Phong cách interviewer',
      'interview.focusLabel': 'Trọng tâm',
      'interview.modeTopics': 'Theo chủ đề',
      'interview.modeCompany': 'Theo công ty',
      'interview.modeJd': 'Theo JD',
      'interview.companyLabel': 'Công ty',
      'interview.jdText': 'Mô tả công việc (JD)',
      'interview.jdPlaceholder': 'Dán JD (ít nhất 200 ký tự)…',
      'interview.analyzeJd': 'Phân tích JD',
      'interview.startJd': 'Phỏng vấn theo JD này',
      'interview.start': 'Bắt đầu phỏng vấn',
      'interview.loadingSeeds': 'Đang tải câu hỏi…',
      'interview.costHint': '1 phiên = 1 lượt phỏng vấn (Free 2 phiên/tuần, Pro 30 phiên/tháng, hoặc dùng phiên mua lẻ) · <a href="#/pricing">Bảng giá</a>',
      'interview.quotaExceeded': 'Bạn đã dùng hết lượt phỏng vấn AI: gói Free có 2 phiên/tuần (thứ 2 đến chủ nhật, giờ VN), gói Pro có 30 phiên/tháng. Nâng cấp Pro hoặc mua gói 5 phiên lẻ để tiếp tục.',
      'interview.quotaPricing': 'Xem bảng giá',
      'interview.quotaAccount': 'Xem lượt đã dùng',
      'interview.speechNotSupported': 'Trình duyệt này không nhận dạng giọng nói — bạn sẽ gõ câu trả lời (dùng Chrome/Edge để nói).',
      'interview.needLogin': 'Cần đăng nhập để dùng AI.',
      'interview.jdTooShort': 'JD cần có ít nhất 200 ký tự.',
      'interview.analyzingJd': 'Đang phân tích JD…',
      'interview.jdChanged': 'JD đã thay đổi; hãy phân tích lại.',
      'interview.muteBtn': '🔇 Đã tắt tiếng',
      'interview.unmuteBtn': '🔊 Đọc câu hỏi',
      'interview.hideScore': '🙈 Ẩn điểm',
      'interview.showScore': '👁 Hiện điểm',
      'interview.endBtn': 'Kết thúc & đánh giá',
      'interview.answerPlaceholderVoice': 'Bấm 🎤 để nói, hoặc gõ câu trả lời…',
      'interview.answerPlaceholderText': 'Gõ câu trả lời…',
      'interview.answerAria': 'Câu trả lời',
      'interview.sendBtn': 'Trả lời xong',
      'interview.micAria': 'Bật/tắt micro',
      'interview.handsFreeOn': '✋ Rảnh tay: bật',
      'interview.handsFreeOff': '✋ Rảnh tay: tắt',
      'interview.readAgainAria': 'Đọc lại',
      'interview.grading': 'Hội đồng đang chấm buổi phỏng vấn…',
      'interview.resultTitle': 'Đánh giá buổi phỏng vấn',
      'interview.byQuestion': 'Từng câu hỏi',
      'interview.strengths': 'Điểm mạnh',
      'interview.improvements': 'Cần cải thiện',
      'interview.studyNext': 'Nên ôn tiếp',
      'interview.communication': 'Cách trình bày',
      'interview.retryBtn': 'Phỏng vấn lại',
      'interview.reviewTopic': 'Ôn {topic}',
      'interview.download': 'Tải transcript',
      'interview.viewScore': 'Xem đánh giá',
      'interview.retry': 'Thử lại',
      'interview.newSession': 'Buổi mới',
      'interview.confirmEnd': 'Kết thúc phiên phỏng vấn sớm? Kết quả vẫn được lưu.',
      'interview.confirmLeave': 'Bạn đang trong phiên phỏng vấn. Thoát ra sẽ mất tiến độ phiên này.',
      'interview.interim': 'Trả lời tạm thời',
      'interview.speakPlaceholder': 'Bấm 🎤 để nói, hoặc gõ câu trả lời…',
      'interview.selectTopic': 'Chọn ít nhất một chủ đề.',
      'interview.noItems': 'Không có mục nào.',
      'interview.answerEmpty': 'Hãy nói hoặc gõ câu trả lời trước.',
      'interview.mustHave': 'Must have',
      'interview.niceToHave': 'Nice to have',
      'interview.likelyQuestions': 'Câu hỏi có thể gặp',
      'interview.prepTips': 'Mẹo chuẩn bị',
      'interview.questionsToAsk': 'Câu nên hỏi nhà tuyển dụng',
      'interview.minutesOpt': '{n} phút',
      'interview.personaFriendly': 'Thân thiện',
      'interview.personaStrict': 'Khó tính, hỏi dồn', 'interview.personaBrutal': '🔥 Siêu khó', 'interview.brutalHint': 'Siêu khó: hỏi dồn tới giới hạn, bắt đưa số liệu, thêm áp lực quy mô/sự cố, không gợi ý, chấm khắt khe. Ưu tiên câu level Lead.',
      'interview.voiceLabel': 'Giọng interviewer', 'interview.voiceAuto': 'Tự động', 'interview.voiceFemale': '♀ Nữ', 'interview.voiceMale': '♂ Nam',
      'interview.voiceBest': 'Tự chọn giọng tốt nhất', 'interview.voiceVi': 'Giọng tiếng Việt', 'interview.voiceEn': 'Giọng đọc thuật ngữ tiếng Anh', 'interview.voiceEnOnly': 'Giọng tiếng Anh',
      'interview.voiceTest': '🔊 Nghe thử', 'interview.voiceNone': 'Trình duyệt không có giọng đọc, interviewer chỉ hiện chữ.',
      'interview.voiceEdgeHint': 'Mẹo: mở bằng Microsoft Edge để có giọng Natural (HoaiMy, NamMinh) nghe như người thật; Chrome chỉ có giọng máy.',
      'interview.voiceSampleVi': 'Chào bạn, mình là interviewer hôm nay. Bạn thêm read replica để giảm tải đọc, vậy bạn xử lý replication lag thế nào?',
      'interview.voicePitch': 'Trầm ↔ Trong', 'interview.voiceRate': 'Chậm ↔ Nhanh', 'interview.voiceReset': 'Mặc định', 'interview.voiceEngineAzure': '☁️ Azure (giống người thật)', 'interview.voiceEngineBrowser': '🖥️ Trình duyệt',
      'interview.voiceAzureOff': 'Server chưa cấu hình Azure Speech, đang dùng giọng trình duyệt.', 'interview.voiceAzureUsing': 'Đang dùng: {v} (Azure, chạy trên mọi trình duyệt)', 'interview.voiceAzureErr': 'Giọng Azure lỗi, tạm dùng giọng trình duyệt.', 'interview.voiceUsing': 'Đang dùng: {v} ({n} giọng trên máy)',
      'interview.voiceSampleEn': 'Hi, I will be your interviewer today. Walk me through how you would handle replication lag after adding a read replica.',
      'interview.resumeMeta': '{n} câu trả lời, bắt đầu {date}',
      'interview.signIn': 'đăng nhập',
      'interview.intent.question': 'Câu hỏi',
      'interview.intent.follow_up': 'Đào sâu',
      'interview.intent.clarify': 'Làm rõ',
      'interview.intent.hint': 'Gợi ý',
      'interview.intent.wrap_up': 'Kết thúc',
      'interview.sig.strong_no': 'Không đạt rõ ràng',
      'interview.sig.no': 'Chưa đạt',
      'interview.sig.lean_no': 'Hơi nghiêng về chưa đạt',
      'interview.sig.lean_yes': 'Hơi nghiêng về đạt',
      'interview.sig.yes': 'Đạt',
      'interview.sig.strong_yes': 'Đạt rất tốt',
      'interview.thinking': 'Interviewer đang nghĩ…',
      'interview.speaking': 'AI đang đọc câu hỏi…',
      'interview.listening': 'Đang nghe bạn trả lời…',
      'interview.ready': 'Sẵn sàng nhận câu trả lời',
      'interview.stateLabel': 'Trạng thái',
      'interview.sendHint': 'gửi',
      'interview.betterAnswer': 'Trả lời tốt hơn:',
      'interview.skillCol': 'Kỹ năng',
      'interview.weightCol': 'Nhấn mạnh',
      'interview.readyCol': 'Mức sẵn sàng',
      'interview.notInBank': 'Chưa có trong ngân hàng',
      'interview.defaultRole': 'Vai trò',
      'interview.unknownCompany': 'Công ty chưa rõ',
      'interview.unknownDomain': 'chưa rõ lĩnh vực',
      'interview.bankTopic': 'ngân hàng',
      'interview.techCompany': 'công ty công nghệ',
      'interview.transcriptTitle': 'Phỏng vấn AI — ',
      'interview.you': 'Bạn: ',
      'interview.minutesUnit': 'phút',
      'interview.continueSession': 'Tiếp tục phiên dở?',
      'interview.flagWrong': 'Chấm chưa đúng?',
      'interview.flagged': 'Đã đánh dấu',
      'interview.modelChip': 'Model',
      'interview.modelWarning': 'Điểm do model free chấm, có thể lệch ±1',
      'interview.flaggedCount': '{n} câu đã bị đánh dấu',
      'interview.retrySend': 'Gửi lại',
      'interview.downloadMd': 'Tải transcript (.md)',
      'interview.practiceWeak': 'Luyện lại câu yếu',
      'interview.progressTime': 'Thời gian',
      'interview.progressAnswers': 'Câu trả lời',
      'interview.shortcutHint': '<kbd>Space</kbd> mic · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> gửi · <kbd>Esc</kbd> dừng đọc',
      'interview.questionCount': 'Số câu',
      'interview.maxAnswers': 'Tối đa 24',
    },
    en: {
      'interview.title': 'AI Interview',
      'interview.subtitle': 'Continuous voice mock interview with AI: asks, listens to your answers, drills deeper like a real round, then scores and gives feedback.',
      'interview.resume': 'You have an unfinished session',
      'interview.resumeBtn': 'Resume',
      'interview.discardBtn': 'Discard this session',
      'interview.langLabel': 'Language',
      'interview.levelLabel': 'Level',
      'interview.durationLabel': 'Duration',
      'interview.personaLabel': 'Interviewer style',
      'interview.focusLabel': 'Focus',
      'interview.modeTopics': 'By topic',
      'interview.modeCompany': 'By company',
      'interview.modeJd': 'By JD',
      'interview.companyLabel': 'Company',
      'interview.jdText': 'Job Description (JD)',
      'interview.jdPlaceholder': 'Paste JD (at least 200 characters)…',
      'interview.analyzeJd': 'Analyze JD',
      'interview.startJd': 'Interview by this JD',
      'interview.start': 'Start interview',
      'interview.loadingSeeds': 'Loading questions…',
      'interview.costHint': '1 session = 1 interview credit (Free 2 sessions/week, Pro 30 sessions/month, or a session pack) · <a href="#/pricing">Pricing</a>',
      'interview.quotaExceeded': 'You have used all your AI interview sessions: Free includes 2 sessions/week (Mon–Sun, Vietnam time), Pro includes 30 sessions/month. Upgrade to Pro or buy a 5-session pack to continue.',
      'interview.quotaPricing': 'See pricing',
      'interview.quotaAccount': 'View usage',
      'interview.speechNotSupported': 'Voice recognition is not supported in this browser — you will type your answers (use Chrome/Edge to speak).',
      'interview.needLogin': 'Sign in to use AI.',
      'interview.jdTooShort': 'JD must have at least 200 characters.',
      'interview.analyzingJd': 'Analyzing JD…',
      'interview.jdChanged': 'JD changed; please analyze again.',
      'interview.muteBtn': '🔇 Muted',
      'interview.unmuteBtn': '🔊 Read question',
      'interview.hideScore': '🙈 Hide scores',
      'interview.showScore': '👁 Show scores',
      'interview.endBtn': 'End & evaluate',
      'interview.answerPlaceholderVoice': 'Press 🎤 to speak, or type your answer…',
      'interview.answerPlaceholderText': 'Type your answer…',
      'interview.answerAria': 'Your answer',
      'interview.sendBtn': 'Done answering',
      'interview.micAria': 'Toggle microphone',
      'interview.handsFreeOn': '✋ Hands-free: on',
      'interview.handsFreeOff': '✋ Hands-free: off',
      'interview.readAgainAria': 'Read again',
      'interview.grading': 'Panel is scoring your interview…',
      'interview.resultTitle': 'Interview evaluation',
      'interview.byQuestion': 'Per question',
      'interview.strengths': 'Strengths',
      'interview.improvements': 'Areas to improve',
      'interview.studyNext': 'Next to study',
      'interview.communication': 'Communication',
      'interview.retryBtn': 'Interview again',
      'interview.reviewTopic': 'Review {topic}',
      'interview.download': 'Download transcript',
      'interview.viewScore': 'View evaluation',
      'interview.retry': 'Retry',
      'interview.newSession': 'New session',
      'interview.confirmEnd': 'End the interview early? The result will still be saved.',
      'interview.confirmLeave': 'You are in the middle of an interview. Leaving will lose this session.',
      'interview.interim': 'Interim response',
      'interview.speakPlaceholder': 'Press 🎤 to speak, or type your answer…',
      'interview.selectTopic': 'Select at least one topic.',
      'interview.noItems': 'No items.',
      'interview.answerEmpty': 'Speak or type your answer first.',
      'interview.mustHave': 'Must have',
      'interview.niceToHave': 'Nice to have',
      'interview.likelyQuestions': 'Likely questions',
      'interview.prepTips': 'Preparation tips',
      'interview.questionsToAsk': 'Questions to ask the employer',
      'interview.minutesOpt': '{n} min',
      'interview.personaFriendly': 'Friendly',
      'interview.personaStrict': 'Tough, drills deep', 'interview.personaBrutal': '🔥 Brutal', 'interview.brutalHint': 'Brutal: drills to your limit, demands numbers, adds scale/failure pressure, no hints, strict scoring. Prefers Lead-level questions.',
      'interview.voiceLabel': 'Interviewer voice', 'interview.voiceAuto': 'Auto', 'interview.voiceFemale': '♀ Female', 'interview.voiceMale': '♂ Male',
      'interview.voiceBest': 'Best available voice', 'interview.voiceVi': 'Vietnamese voice', 'interview.voiceEn': 'Voice for English terms', 'interview.voiceEnOnly': 'English voice',
      'interview.voiceTest': '🔊 Preview', 'interview.voiceNone': 'Your browser has no speech voices; the interviewer is shown as text only.',
      'interview.voiceEdgeHint': 'Tip: open in Microsoft Edge for Natural voices that sound human; Chrome only has robotic ones.',
      'interview.voiceSampleVi': 'Chào bạn, mình là interviewer hôm nay. Bạn thêm read replica để giảm tải đọc, vậy bạn xử lý replication lag thế nào?',
      'interview.voicePitch': 'Deep ↔ Bright', 'interview.voiceRate': 'Slow ↔ Fast', 'interview.voiceReset': 'Default', 'interview.voiceEngineAzure': '☁️ Azure (human-like)', 'interview.voiceEngineBrowser': '🖥️ Browser',
      'interview.voiceAzureOff': 'Azure Speech is not configured on the server; using browser voices.', 'interview.voiceAzureUsing': 'Using: {v} (Azure, works in every browser)', 'interview.voiceAzureErr': 'Azure voice failed; using the browser voice for now.', 'interview.voiceUsing': 'Using: {v} ({n} voices on this device)',
      'interview.voiceSampleEn': 'Hi, I will be your interviewer today. Walk me through how you would handle replication lag after adding a read replica.',
      'interview.resumeMeta': '{n} answers, started {date}',
      'interview.signIn': 'sign in',
      'interview.intent.question': 'Question',
      'interview.intent.follow_up': 'Follow-up',
      'interview.intent.clarify': 'Clarify',
      'interview.intent.hint': 'Hint',
      'interview.intent.wrap_up': 'Wrap up',
      'interview.sig.strong_no': 'Clear no',
      'interview.sig.no': 'No',
      'interview.sig.lean_no': 'Lean no',
      'interview.sig.lean_yes': 'Lean yes',
      'interview.sig.yes': 'Yes',
      'interview.sig.strong_yes': 'Strong yes',
      'interview.thinking': 'Interviewer is thinking…',
      'interview.speaking': 'AI is speaking…',
      'interview.listening': 'Listening to your answer…',
      'interview.ready': 'Ready for your answer',
      'interview.stateLabel': 'State',
      'interview.sendHint': 'send',
      'interview.betterAnswer': 'Better answer:',
      'interview.skillCol': 'Skill',
      'interview.weightCol': 'Weight',
      'interview.readyCol': 'Readiness',
      'interview.notInBank': 'Not in the bank yet',
      'interview.defaultRole': 'Role',
      'interview.unknownCompany': 'Company not specified',
      'interview.unknownDomain': 'domain not specified',
      'interview.bankTopic': 'bank',
      'interview.techCompany': 'tech company',
      'interview.transcriptTitle': 'AI interview — ',
      'interview.you': 'You: ',
      'interview.minutesUnit': 'min',
      'interview.continueSession': 'Continue unfinished session?',
      'interview.flagWrong': 'Flag as incorrect?',
      'interview.flagged': 'Flagged',
      'interview.modelChip': 'Model',
      'interview.modelWarning': 'Scores from free model may vary by ±1',
      'interview.flaggedCount': '{n} flagged',
      'interview.retrySend': 'Retry',
      'interview.downloadMd': 'Download transcript (.md)',
      'interview.practiceWeak': 'Practice weak questions',
      'interview.progressTime': 'Time',
      'interview.progressAnswers': 'Answers',
      'interview.shortcutHint': '<kbd>Space</kbd> mic · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> send · <kbd>Esc</kbd> stop TTS',
      'interview.questionCount': 'Questions',
      'interview.maxAnswers': 'Max 24',
    },
  });

  const STORE_KEY = 'sjp.interview.current';
  const JD_KEY = 'sjp.interview.jd';
  const JD_RESULT_KEY = 'sjp.interview.jdResult';
  const SESSION_MS = 90 * 60000;          // server-side session token lifetime
  const SILENCE_MS = 2500;                // hands-free: send after this much silence
  const MAX_ANSWERS = 24;
  const esc = App.esc;
  // quota_exceeded on the first turn: explain the interview allowance (not the daily AI quota) and link to pricing
  const quotaError = () => '<div class="ai-error">' + esc(App.t('interview.quotaExceeded')) +
    ' <a class="link-btn" href="#/pricing">' + esc(App.t('interview.quotaPricing')) + '</a> · <a class="link-btn" href="#/account">' + esc(App.t('interview.quotaAccount')) + '</a></div>';
  const INTENT = { question: 'interview.intent.question', follow_up: 'interview.intent.follow_up', clarify: 'interview.intent.clarify', hint: 'interview.intent.hint', wrap_up: 'interview.intent.wrap_up' };
  const INTERVIEW_TABS = [['mock', 'nav.mock'], ['interview', 'nav.interview'], ['speak', 'nav.speak']];
  function viewTabsHtml(ariaKey, tabs, cur) {
    return '<nav class="view-tabs" aria-label="' + App.esc(App.t(ariaKey)) + '">' + tabs.map(([r, key]) =>
      '<a href="#/' + r + '"' + (r === cur ? ' class="active" aria-current="page"' : '') + '>' + App.esc(App.t(key)) + '</a>').join('') + '</nav>';
  }
  const SIGNAL = { strong_no: 'bad', no: 'bad', lean_no: 'warn', lean_yes: 'warn', yes: 'ok', strong_yes: 'ok' };

  const load = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { return null; } };
  const save = s => { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } };
  const clear = () => { try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ } };

  function saveSession(s) {
    try {
      sessionStorage.setItem('sjp.interview.session', JSON.stringify({
        transcript: s.transcript || [],
        config: s.config || {},
        token: s.token || null,
        startedAt: s.startedAt || Date.now(),
        scores: s.scores || [],
        done: !!s.done,
        topics: s.topics || [],
        companyId: s.companyId || null,
        model: s.model || null,
        savedAt: Date.now()
      }));
    } catch (e) { /* ignore */ }
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem('sjp.interview.session');
      if (!raw) return null;
      const st = JSON.parse(raw);
      if (!st || !st.token) return null;
      if (Date.now() - (st.savedAt || st.startedAt || 0) > SESSION_MS) return null;
      return st;
    } catch (e) { return null; }
  }

  function clearSession() {
    try { sessionStorage.removeItem('sjp.interview.session'); } catch (e) { }
  }
  const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  /** First paragraph after "**Tóm tắt:**", markup stripped — the interviewer only needs the gist. */
  function gist(a) {
    const m = /\*\*Tóm tắt:\*\*\s*([\s\S]*?)(\n\s*\n|$)/.exec(a || '');
    return (m ? m[1] : String(a || '').slice(0, 400)).replace(/\{\{|\}\}|\*\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 600);
  }

  /** ≤ 12 seed questions: the company's reported questions first, then due / weak / unseen bank questions. */
  function pickSeeds(topics, company, lang, persona) {
    const seeds = [];
    if (company) (company.questions || []).slice(0, 4).forEach(q => seeds.push({ topic: company.name, q, ref: '' }));
    const ts = new Set(topics);
    if (lang === 'en') ts.add('english');
    const rank = q => App.store.isDue(q.id) ? 0 : ({ unknown: 1, review: 2 }[App.store.getStatus(q.id)] ?? (App.store.getStatus(q.id) ? 4 : 3));
    App.shuffle(App.questions().filter(q => ts.has(q.topic)))
      .sort((a, b) => (persona === 'brutal' ? ({ lead: 0, senior: 1, mid: 2 }[a.level] ?? 1) - ({ lead: 0, senior: 1, mid: 2 }[b.level] ?? 1) : 0) || rank(a) - rank(b))
      .slice(0, 12 - seeds.length)
      .forEach(q => seeds.push({ topic: q.topic, q: q.q.replace(/\{\{|\}\}/g, ''), ref: gist(q.a) }));
    return seeds;
  }

  // ---------- text to speech ----------
  // Vietnamese replies mix in English terms ("read replica", "Spring"). A vi-VN voice mangles them,
  // so split the text into vi / en runs and speak each run with a voice of its own language.
  const VI_ONSET = '(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnprstvx])?';
  const VI_NUCLEUS = '(?:uye|uya|oai|oay|uoi|uou|ieu|yeu|oeo|uay|uyu|ai|ao|au|ay|eo|eu|ia|iu|oa|oe|oi|ua|ue|ui|uo|uy|ye|a|e|i|o|u|y)';
  const VI_CODA = '(?:ch|ng|nh|c|m|n|p|t)?';
  const VI_SYL = new RegExp('^' + VI_ONSET + VI_NUCLEUS + VI_CODA + '$');
  /** true = speak this token with an English voice. */
  function isEnglishWord(tok) {
    const w = tok.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (!w || !/[A-Za-z]/.test(w)) return false;          // punctuation / pure numbers: follow neighbours
    if (/[^\x00-\x7F]/.test(w)) return false;              // has Vietnamese diacritics
    if (/[0-9]/.test(w) || /[-_/.]/.test(w)) return true;  // p99, read-your-writes, Spring/JPA
    if (/[A-Z]/.test(w.slice(1))) return true;             // AI, QPS, JavaScript
    return !VI_SYL.test(w.toLowerCase());                   // "ra", "sao", "trong" stay Vietnamese
  }
  /** Split mixed text into [{lang, text}] runs; neutral tokens (numbers, punctuation) join the current run. */
  function splitLang(text) {
    const runs = [];
    text.split(/(\s+)/).forEach(tok => {
      if (!tok) return;
      const neutral = /^\s+$/.test(tok) || !/[A-Za-z\u00C0-\u1EF9]/.test(tok);
      const lang = neutral ? (runs.length ? runs[runs.length - 1].lang : 'vi') : (isEnglishWord(tok) ? 'en' : 'vi');
      const last = runs[runs.length - 1];
      if (last && last.lang === lang) last.text += tok; else runs.push({ lang, text: tok });
    });
    return runs.filter(r => r.text.trim());
  }
  // Voice choice: { gender: 'auto'|'female'|'male', vi: voiceName, en: voiceName }, kept in localStorage.
  const VOICE_KEY = 'interview.voice';
  const vpref = (() => { try { return JSON.parse(localStorage.getItem(VOICE_KEY)) || {}; } catch (e) { return {}; } })();
  const saveVoice = () => { try { localStorage.setItem(VOICE_KEY, JSON.stringify(vpref)); } catch (e) { /* private mode */ } };
  // The Web Speech API has no gender field: guess from well-known voice names (Edge Natural, Google, Windows, macOS).
  const FEMALE_RE = /\b(hoaimy|an|linh|aria|jenny|ava|emma|michelle|ana|sonia|libby|maisie|natasha|neerja|zira|susan|hazel|heera|linda|catherine|clara|jane|nancy|sara|amber|ashley|cora|elizabeth|monica|female|samantha|karen|moira|tessa|fiona|victoria|allison|emily|olivia|us english)\b/i;
  const MALE_RE = /\b(namminh|guy|andrew|brian|christopher|eric|roger|steffan|ryan|thomas|davis|tony|jason|william|prabhat|david|mark|george|richard|james|male|daniel|alex|fred|tom|aaron|arthur|ravi|liam|connor|william)\b/i;
  const genderOf = v => { const n = v.name.replace(/multilingual/i, ' '); return MALE_RE.test(n) ? 'male' : FEMALE_RE.test(n) ? 'female' : ''; };
  // Edge "…Multilingual Online (Natural)" voices read Vietnamese AND English in one human voice: best for mixed text.
  const isMulti = v => /multilingual/i.test(v.name);
  const voiceRank = v => isMulti(v) ? -1 : /natural|online|neural/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : 2;
  const voicesFor = lang => (window.speechSynthesis ? speechSynthesis.getVoices() : [])
    .filter(v => v.lang && v.lang.toLowerCase().startsWith(lang) && !(lang === 'en' && isMulti(v)) || lang === 'vi' && isMulti(v))
    .sort((a, b) => voiceRank(a) - voiceRank(b) || a.name.localeCompare(b.name));
  function voiceFor(lang) {
    const all = voicesFor(lang);
    const named = vpref[lang] && all.find(v => v.name === vpref[lang]);
    if (named) return named;
    let g = vpref.gender;
    // English terms inside a Vietnamese reply: same gender as the Vietnamese voice, so it sounds like one person.
    if (lang === 'en' && g !== 'female' && g !== 'male') { const vi = voiceFor('vi'); g = vi ? genderOf(vi) : ''; }
    return (g === 'female' || g === 'male') && all.find(v => genderOf(v) === g) || all[0];
  }
  const voiceLabel = v => (genderOf(v) === 'female' ? '♀ ' : genderOf(v) === 'male' ? '♂ ' : '') +
    (isMulti(v) ? '🌐 ' : '') + v.name.replace(/^(Microsoft|Google)\s+/, '').replace(/\s+-\s+.*$/, '') + ' · ' + v.lang;

  // Azure neural voices (server: TTS_VOICES in api/interview.js). [name, kind, gender, label]; kind 'multi' = reads vi + en in one voice.
  const AZURE_VOICES = [
    ['vi-VN-HoaiMyNeural', 'vi', 'female', 'HoaiMy · Việt'], ['vi-VN-NamMinhNeural', 'vi', 'male', 'NamMinh · Việt'],
    ['en-US-AvaMultilingualNeural', 'multi', 'female', 'Ava · đa ngôn ngữ'], ['en-US-AndrewMultilingualNeural', 'multi', 'male', 'Andrew · đa ngôn ngữ'],
    ['en-US-EmmaMultilingualNeural', 'multi', 'female', 'Emma · đa ngôn ngữ'], ['en-US-BrianMultilingualNeural', 'multi', 'male', 'Brian · đa ngôn ngữ'],
    ['en-US-AriaNeural', 'en', 'female', 'Aria · US'], ['en-US-JennyNeural', 'en', 'female', 'Jenny · US'],
    ['en-US-GuyNeural', 'en', 'male', 'Guy · US'], ['en-US-DavisNeural', 'en', 'male', 'Davis · US'],
    ['en-GB-SoniaNeural', 'en', 'female', 'Sonia · UK'], ['en-GB-RyanNeural', 'en', 'male', 'Ryan · UK'],
    ['en-AU-NatashaNeural', 'en', 'female', 'Natasha · AU'], ['en-AU-WilliamNeural', 'en', 'male', 'William · AU'],
    ['en-IN-NeerjaNeural', 'en', 'female', 'Neerja · India'], ['en-IN-PrabhatNeural', 'en', 'male', 'Prabhat · India'],
  ];
  const azureFits = (v, lang) => lang === 'en' ? v[1] !== 'vi' : v[1] !== 'en';
  function azureVoice(lang) {
    const named = AZURE_VOICES.find(v => v[0] === vpref['az_' + lang] && azureFits(v, lang));
    if (named) return named;
    const g = vpref.gender === 'male' ? 'male' : 'female';
    return AZURE_VOICES.find(v => v[1] === lang && v[2] === g);
  }
  let azureOk = null;                      // null = untried, false = server not configured
  const audioCache = new Map();            // replaying a line costs no extra Azure characters
  const useAzure = () => vpref.engine !== 'browser' && azureOk !== false;

  const tts = {
    ok: 'speechSynthesis' in window,
    muted: false,
    speaking: false,
    lastError: '',
    _onChange: null,
    _run: 0,
    _audio: null,
    _finish: null,
    _notify() { if (this._onChange) try { this._onChange(); } catch (e) { /* ignore */ } },
    /** opts: { token } (session line, Azure) or { sample: true } (voice preview, Azure). Without either: browser voice. */
    speak(text, lang, onEnd, opts) {
      opts = opts || {};
      this._halt();
      const run = ++this._run;                              // a newer speak() ends this one
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true; if (this._finish === finish) this._finish = null;
        if (run === this._run) { this.speaking = false; this._notify(); }
        if (onEnd) onEnd();
      };
      this._finish = finish;
      if (this.muted) { finish(); return; }
      const browser = () => { if (run === this._run && !finished) this._speakBrowser(text, lang, finish, run); };
      if (!useAzure() || !(opts.token || opts.sample)) { browser(); return; }
      const code = lang === 'en' ? 'en' : 'vi';
      const voice = azureVoice(code)[0];
      const rate = vpref.rate || 1, pitch = vpref.pitch || 1;
      const key = [voice, rate, pitch, opts.sample ? 'sample:' + code : text].join('|');
      this.speaking = true; this._notify();
      const got = audioCache.has(key) ? Promise.resolve(audioCache.get(key))
        : App.ai.interview.tts(opts.sample ? { sample: true, lang: code, voice, rate, pitch } : { session_token: opts.token, text, lang: code, voice, rate, pitch })
          .then(r => {
            const url = 'data:audio/mpeg;base64,' + r.audio;
            audioCache.set(key, url);
            if (audioCache.size > 40) audioCache.delete(audioCache.keys().next().value);
            return url;
          });
      got.then(url => {
        if (run !== this._run || finished) return;
        azureOk = true; this.lastError = '';
        const a = new Audio(url);
        this._audio = a;
        a.onended = () => { if (this._audio === a) this._audio = null; finish(); };
        a.onerror = () => { if (this._audio === a) this._audio = null; browser(); };
        a.play().catch(() => { if (this._audio === a) this._audio = null; browser(); });
      }).catch(e => {
        if (e && e.code === 'tts_not_configured') azureOk = false;
        else this.lastError = App.t('interview.voiceAzureErr');
        browser();
      });
    },
    _speakBrowser(text, lang, done, run) {
      if (!this.ok) { done(); return; }
      speechSynthesis.cancel();
      const enVoice = voiceFor('en'), viVoice = voiceFor('vi');
      // English sessions, a multilingual voice, or no English voice: one utterance. Otherwise split vi / en runs.
      const single = lang === 'en' || !enVoice || viVoice && isMulti(viVoice);
      const parts = single ? [{ lang: lang === 'en' ? 'en' : 'vi', text }] : splitLang(text);
      if (!parts.length) { done(); return; }
      parts.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p.text);
        u.lang = p.lang === 'en' ? 'en-US' : 'vi-VN';
        const voice = p.lang === 'en' ? enVoice : viVoice;
        if (voice) u.voice = voice;
        u.rate = vpref.rate || 1.02;
        u.pitch = vpref.pitch || 1;
        if (i === 0) u.onstart = () => { if (run === this._run) { this.speaking = true; this._notify(); } };
        if (i === parts.length - 1) u.onend = done;
        u.onerror = done;                                   // stop() → interrupted → done (onEnd fires, as before)
        speechSynthesis.speak(u);                           // queued: plays in order
      });
    },
    _halt() {
      if (this.ok) speechSynthesis.cancel();
      if (this._audio) { const a = this._audio; this._audio = null; a.onended = a.onerror = null; a.pause(); }
    },
    stop() {
      this._halt();
      const f = this._finish; this._finish = null;
      this.speaking = false; this._notify();
      if (f) f();                                           // as before: stopping counts as "finished speaking"
    },
  };;

  App.registerView('interview', {
    get title() { return App.t('interview.title'); },
    render(root, params) {
      let s = null;               // live session: { config, topics, companyId, transcript, token, startedAt, scores[], done }
      let mic = null, silence = null, ticker = null, busy = false, showScores = false, handsFree = false, resumeSource = 'local', lastResult = null;
      const cleanups = [];

      // ---------- setup ----------
      const pref = { lang: 'vi', level: 'senior', minutes: 20, persona: 'friendly', mode: 'topics', topics: ['core', 'spring', 'db'], company: '' };
      // #/interview/db: phỏng vấn AI chỉ về Database & SQL (khái niệm DB, viết SQL, JPA), giống preset #/mock/db
      if (params && params[0] === 'db') pref.topics = ['db', 'sql', 'jpa'];

      function voiceField() {
        const g = vpref.gender || 'auto';
        const engineChips = '<div class="chips" data-voice-engine>' + [['azure', 'voiceEngineAzure'], ['browser', 'voiceEngineBrowser']].map(([v, k]) =>
          '<button type="button" class="chip' + ((vpref.engine || 'azure') === v ? ' active' : '') + '" data-v="' + v + '">' + esc(App.t('interview.' + k)) + '</button>').join('') + '</div>';
        const genderChips = '<div class="chips" data-voice-gender>' + [['auto', 'voiceAuto'], ['female', 'voiceFemale'], ['male', 'voiceMale']].map(([v, k]) =>
          '<button type="button" class="chip' + (g === v ? ' active' : '') + '" data-v="' + v + '">' + esc(App.t('interview.' + k)) + '</button>').join('') + '</div>';
        const slider = (key, label, min, max, val) => '<label class="iv-voice-pick"><small class="muted">' + esc(App.t('interview.' + label)) +
          ' <b data-voice-val="' + key + '">' + Number(val).toFixed(2) + '×</b></small><input type="range" data-voice-num="' + key + '" min="' + min + '" max="' + max +
          '" step="0.05" value="' + val + '" aria-label="' + esc(App.t('interview.' + label)) + '"></label>';
        const sliderRow = () => '<div class="row iv-voice-row">' + slider('pitch', 'voicePitch', 0.5, 1.5, vpref.pitch || 1) + slider('rate', 'voiceRate', 0.7, 1.6, vpref.rate || 1.02) +
          '<button type="button" class="btn sm" data-act="voice-reset">' + esc(App.t('interview.voiceReset')) + '</button></div>';
        if (useAzure()) {
          const code = pref.lang === 'en' ? 'en' : 'vi';
          const cur = azureVoice(code);
          const list = AZURE_VOICES.filter(v => azureFits(v, code) && (g === 'auto' || v[2] === g));
          const label = App.t(code === 'en' ? 'interview.voiceEnOnly' : 'interview.voiceVi');
          return '<div class="iv-field"><label>' + App.t('interview.voiceLabel') + '</label>' + engineChips + genderChips +
            '<div class="row iv-voice-row"><label class="iv-voice-pick"><small class="muted">' + esc(label) + '</small><select class="select" data-voice="az_' + code + '" aria-label="' + esc(label) + '">' +
            list.map(v => '<option value="' + v[0] + '"' + (v[0] === cur[0] ? ' selected' : '') + '>' + (v[2] === 'female' ? '♀ ' : '♂ ') + esc(v[3]) + '</option>').join('') + '</select></label>' +
            '<button type="button" class="btn sm" data-act="voice-test">' + esc(App.t('interview.voiceTest')) + '</button></div>' + sliderRow() +
            '<small class="muted iv-voice-using">' + esc(App.t('interview.voiceAzureUsing', { v: cur[3] })) + '</small></div>';
        }
        if (!tts.ok) return '<div class="iv-field"><label>' + App.t('interview.voiceLabel') + '</label>' + engineChips + '<small class="muted">' + esc(App.t('interview.voiceNone')) + '</small></div>';
        const select = (lang, label) => {
          const list = voicesFor(lang).filter(v => g === 'auto' || genderOf(v) === g || !genderOf(v));
          return '<label class="iv-voice-pick"><small class="muted">' + esc(label) + '</small><select class="select" data-voice="' + lang + '" aria-label="' + esc(label) + '">' +
            '<option value="">' + esc(App.t('interview.voiceBest')) + '</option>' +
            list.map(v => '<option value="' + esc(v.name) + '"' + (v.name === vpref[lang] ? ' selected' : '') + '>' + esc(voiceLabel(v)) + '</option>').join('') + '</select></label>';
        };
        const all = speechSynthesis.getVoices();
        const natural = voicesFor(pref.lang).some(v => voiceRank(v) === 0);
        return '<div class="iv-field"><label>' + App.t('interview.voiceLabel') + '</label>' + engineChips +
          (azureOk === false && vpref.engine !== 'browser' ? '<small class="muted">' + esc(App.t('interview.voiceAzureOff')) + '</small>' : '') + genderChips +
          (all.length ? '<div class="row iv-voice-row">' +
            (pref.lang === 'en' ? select('en', App.t('interview.voiceEnOnly')) : select('vi', App.t('interview.voiceVi')) + select('en', App.t('interview.voiceEn'))) +
            '<button type="button" class="btn sm" data-act="voice-test">' + esc(App.t('interview.voiceTest')) + '</button></div>' +
            sliderRow() : '') +
          (all.length ? '<small class="muted">' + esc(App.t('interview.voiceUsing', { v: (voiceFor(pref.lang === 'en' ? 'en' : 'vi') || { name: '—' }).name, n: all.length })) + '</small>' : '') +
          (!all.length ? '<small class="muted">' + esc(App.t('interview.voiceNone')) + '</small>'
            : !natural ? '<small class="muted">' + esc(App.t('interview.voiceEdgeHint')) + '</small>' : '') +
          '</div>';
      }

      function flagAnswer(obj) {
        if (!App.store) return;
        try {
          if (!Array.isArray(App.store.data.aiFlags)) App.store.data.aiFlags = [];
          const id = 'ivf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
          App.store.data.aiFlags.push({
            id,
            updatedAt: Date.now(),
            kind: 'interview',
            question: obj.question || '',
            score: obj.score,
            model: obj.model || s.model || null,
            note: obj.note || '',
            token: s && s.token ? String(s.token).slice(0, 12) : null
          });
          App.store.save();
        } catch (e) { /* ignore */ }
      }

      function flaggedCount() {
        try {
          if (!App.store || !Array.isArray(App.store.data.aiFlags)) return 0;
          return App.store.data.aiFlags.filter(f => f.kind === 'interview').length;
        } catch (e) { return 0; }
      }

      function fmtTime(ts) {
        if (!ts) return '';
        try {
          return new Date(ts).toLocaleTimeString(App.lang === 'en' ? 'en-US' : 'vi-VN', { hour: '2-digit', minute: '2-digit' });
        } catch (e) { return ''; }
      }

      function setup() {
        stopAll();
        const prev = load();
        const resumable = prev && prev.token && Date.now() - prev.startedAt < SESSION_MS && !prev.done;
        const sess = loadSession();
        const resumableSess = sess && sess.token && Date.now() - (sess.savedAt || sess.startedAt) < SESSION_MS && !sess.done;
        resumeSource = resumableSess ? 'session' : 'local';
        const resumableAny = resumable || resumableSess;
        const companies = window.COMPANIES || [];
        const chips = (name, opts, cur) => '<div class="chips" data-pref="' + name + '">' + Object.entries(opts).map(([v, l]) =>
          '<button type="button" class="chip' + (String(cur) === v ? ' active' : '') + '" data-v="' + esc(v) + '">' + esc(l) + '</button>').join('') + '</div>';
        const needLogin = App.auth.enabled && !App.auth.user && !App.ai.getPasscode();
        let jd = ''; let jdResult = null;
        try { jd = localStorage.getItem(JD_KEY) || ''; jdResult = JSON.parse(localStorage.getItem(JD_RESULT_KEY) || 'null'); } catch (e) { /* storage unavailable */ }
        root.innerHTML = viewTabsHtml('nav.interviewGroup', INTERVIEW_TABS, 'interview') + `
          <div class="page-head"><h1>${App.t('interview.title')}</h1>
            <p class="muted">${App.t('interview.subtitle')}</p></div>
          ${resumableAny ? `<div class="card iv-resume"><b>${App.t('interview.resume')}</b> (${App.t('interview.resumeMeta', { n: prev.transcript.filter(t => t.role === 'candidate').length, date: esc(App.fmtDate(prev.startedAt)) })}).
            <div class="row"><button class="btn primary" data-act="resume">${App.t('interview.resumeBtn')}</button><button class="btn" data-act="discard">${App.t('interview.discardBtn')}</button></div></div>` : ''}
          <div class="card iv-setup">
            <div class="iv-field"><label>${App.t('interview.langLabel')}</label>${chips('lang', { vi: 'Tiếng Việt', en: 'English' }, pref.lang)}</div>
            <div class="iv-field"><label>${App.t('interview.levelLabel')}</label>${chips('level', App.LEVELS, pref.level)}</div>
            <div class="iv-field"><label>${App.t('interview.durationLabel')}</label>${chips('minutes', { 10: App.t('interview.minutesOpt', { n: 10 }), 20: App.t('interview.minutesOpt', { n: 20 }), 30: App.t('interview.minutesOpt', { n: 30 }), 45: App.t('interview.minutesOpt', { n: 45 }) }, pref.minutes)}</div>
            <div class="iv-field"><label>${App.t('interview.personaLabel')}</label>${chips('persona', { friendly: App.t('interview.personaFriendly'), strict: App.t('interview.personaStrict'), brutal: App.t('interview.personaBrutal') }, pref.persona)}${pref.persona === 'brutal' ? '<small class="muted">' + App.t('interview.brutalHint') + '</small>' : ''}</div>
            ${voiceField()}
            <div class="iv-field"><label>${App.t('interview.focusLabel')}</label>${chips('mode', { topics: App.t('interview.modeTopics'), company: App.t('interview.modeCompany'), jd: App.t('interview.modeJd') }, pref.mode)}
              ${pref.mode === 'company' && companies.length
                ? `<select class="select iv-company" aria-label="${App.t('interview.companyLabel')}">${companies.map(c => `<option value="${esc(c.id)}"${c.id === pref.company ? ' selected' : ''}>${esc((c.icon || '') + ' ' + c.name)}</option>`).join('')}</select>`
                : pref.mode === 'jd'
                ? `<div class="iv-jd"><label for="iv-jd-text">${App.t('interview.jdText')}</label><textarea id="iv-jd-text" class="textarea" rows="7" placeholder="${App.t('interview.jdPlaceholder')}">${esc(jd)}</textarea><div class="row"><button type="button" class="btn" data-act="analyze-jd">🔎 ${App.t('interview.analyzeJd')}</button><span class="iv-jd-status muted small" aria-live="polite"></span></div>${jdResult ? renderJD(jdResult) : ''}</div>`
                : `<div class="chips iv-topics">${App.topics().filter(t => t.id !== 'english').map(t =>
                    `<button type="button" class="chip${pref.topics.includes(t.id) ? ' active' : ''}" data-topic="${esc(t.id)}">${esc(t.icon + ' ' + t.name)}</button>`).join('')}</div>`}
            </div>
            <div class="row iv-start">
              ${pref.mode === 'jd' ? `<button class="btn primary lg" data-act="start-jd"${needLogin || !jdResult ? ' disabled' : ''}>🎙️ ${App.t('interview.startJd')}</button>` : `<button class="btn primary lg" data-act="start"${needLogin ? ' disabled' : ''}>🎙️ ${App.t('interview.start')}</button>`}
              <span class="muted small">${App.t('interview.costHint')}${App.speech.supported ? '' : ' ' + App.t('interview.speechNotSupported')}</span>
            </div>
            ${needLogin ? '<p class="iv-note">' + App.t('interview.needLogin') + ' <a href="#/account">' + App.t('interview.signIn') + '</a></p>' : ''}
          </div>`;
        if (!pref.company && companies.length) pref.company = companies[0].id;
      }

      function renderJD(r) {
        const skills = x => (x || []).map(i => { const topic = i.topic || ''; const stats = topic ? App.stats(topic) : null; const pct = stats && stats.total ? Math.round(stats.known * 100 / stats.total) : 0; const state = !topic ? App.t('interview.notInBank') : `${pct >= 60 ? '🟢' : pct >= 30 ? '🟡' : '🔴'} ${stats.known}/${stats.total} (${pct}%)`; return `<tr><td>${esc(i.skill)}</td><td>${'●'.repeat(Math.max(1, Math.min(3, Number(i.weight) || 1)))}${'○'.repeat(3 - Math.max(1, Math.min(3, Number(i.weight) || 1)))}</td><td>${topic ? `<a href="#/bank/${esc(topic)}">${state}</a>` : state}</td></tr>`; }).join('');
        const table = (key, items) => `<section class="iv-jd-section"><h3>${App.t(key)}</h3>${items && items.length ? `<div class="iv-jd-table-wrap"><table class="iv-jd-table"><thead><tr><th>${App.t('interview.skillCol')}</th><th>${App.t('interview.weightCol')}</th><th>${App.t('interview.readyCol')}</th></tr></thead><tbody>${skills(items)}</tbody></table></div>` : '<p class="muted">' + App.t('interview.noItems') + '</p>'}</section>`;
        const list = (title, items, why) => items && items.length ? `<section class="iv-jd-section"><h3>${title}</h3><ul>${items.map(x => `<li>${esc(typeof x === 'string' ? x : x.q || x.skill || '')}${why && x.why ? `<small class="muted"> — ${esc(x.why)}</small>` : ''}</li>`).join('')}</ul></section>` : '';
        return `<div class="iv-jd-result"><h3>${esc(r.role || App.t('interview.defaultRole'))} · ${esc(r.company || App.t('interview.unknownCompany'))} · ${esc(App.LEVELS[r.level] || r.level || '')} · ${esc(r.domain || '')}</h3><p>${esc(r.summary || '')}</p>${table('interview.mustHave', r.must_have)}${table('interview.niceToHave', r.nice_to_have)}${list(App.t('interview.likelyQuestions'), r.likely_questions, true)}${list(App.t('interview.prepTips'), r.prep_tips)}${list(App.t('interview.questionsToAsk'), r.questions_to_ask)}</div>`;
      }

      async function analyzeJD() {
        const ta = root.querySelector('#iv-jd-text'), button = root.querySelector('[data-act="analyze-jd"]'), status = root.querySelector('.iv-jd-status');
        const text = ta ? ta.value.trim() : '';
        try { localStorage.setItem(JD_KEY, text); } catch (e) { /* storage unavailable */ }
        if (text.length < 200) { if (status) status.innerHTML = '<span class="ai-error">' + App.t('interview.jdTooShort') + '</span>'; return; }
        button.disabled = true; if (status) status.innerHTML = '<span class="ai-loading">' + App.t('interview.analyzingJd') + '</span>';
        try {
          const r = await App.ai.jd(text);
          if ((ta.value || '').trim() !== text) { if (status) status.textContent = App.t('interview.jdChanged'); return; }
          try { localStorage.setItem(JD_RESULT_KEY, JSON.stringify(r)); } catch (e) { /* storage unavailable */ }
          setup();
        }
        catch (e) { if (status) status.innerHTML = App.ui.error(e); }
        finally { const b = root.querySelector('[data-act="analyze-jd"]'); if (b) b.disabled = false; }
      }

      /** Seeds need the full text of the chosen topics only: load their question files (App.needTopics), not the
       *  whole bank, then run fn. The start button shows a loading label meanwhile; leaving the view drops the start. */
      let alive = true, loadingSeeds = false;
      function withTopics(topics, fn) {
        const ts = topics.concat(pref.lang === 'en' ? ['english'] : []);
        if (App.hasTopics(ts)) { fn(); return; }
        if (loadingSeeds) return;
        loadingSeeds = true;
        const b = root.querySelector('[data-act="start"],[data-act="start-jd"]');
        if (b) { b.disabled = true; b.textContent = App.t('interview.loadingSeeds'); }
        App.needTopics(ts).then(() => {
          loadingSeeds = false;
          if (alive) fn();
        });
      }

      function startFromJD(loaded) {
        let r; try { r = JSON.parse(localStorage.getItem(JD_RESULT_KEY) || 'null'); } catch (e) { r = null; }
        if (!r) return;
        const topics = [...new Set((r.must_have || []).map(x => x.topic).filter(Boolean))];
        if (!loaded && !App.hasTopics(topics.concat(pref.lang === 'en' ? ['english'] : []))) { withTopics(topics, () => startFromJD(true)); return; }
        const must = (r.must_have || []).map(x => x.skill).filter(Boolean);
        s = { config: { lang: pref.lang, level: App.LEVELS[r.level] ? r.level : 'senior', minutes: Number(pref.minutes), persona: pref.persona,
          focus: (r.company ? r.company + ' — ' : '') + (r.role || App.t('interview.defaultRole')) + ' (' + (r.domain || App.t('interview.unknownDomain')) + '): ' + must.join(', '),
          seeds: [...(r.likely_questions || []).slice(0, 6).map(x => ({ topic: x.topic || '', q: x.q || '', ref: '' })), ...pickSeeds(topics, null, pref.lang, pref.persona)].slice(0, 12) },
          topics, companyId: null, transcript: [], token: null, startedAt: Date.now(), scores: [], done: false };
        save(s); session(); next();
      }

      function startNew(loaded) {
        const companies = window.COMPANIES || [];
        const company = pref.mode === 'company' ? companies.find(c => c.id === pref.company) : null;
        const topics = company ? (company.focus || []) : pref.topics;
        if (!topics.length) { alert(App.t('interview.selectTopic')); return; }
        if (!loaded && !App.hasTopics(topics.concat(pref.lang === 'en' ? ['english'] : []))) { withTopics(topics, () => startNew(true)); return; }
        const names = topics.map(t => App.topic(t).name).join(', ');
        s = {
          config: {
            lang: pref.lang, level: pref.level, minutes: Number(pref.minutes), persona: pref.persona,
            focus: company ? company.name + ' (' + (company.type === 'bank' ? App.t('interview.bankTopic') : App.t('interview.techCompany')) + ') — ' + names : names,
            seeds: pickSeeds(topics, company, pref.lang, pref.persona),
          },
          topics, companyId: company ? company.id : null,
          transcript: [], token: null, startedAt: Date.now(), scores: [], done: false,
        };
        save(s);
        session();
        next();
      }

      // ---------- session ----------
      function session() {
        const c = s.config;
        root.innerHTML = viewTabsHtml('nav.interviewGroup', INTERVIEW_TABS, 'interview') + `
          <div class="iv-bar card">
            <div><b>${esc(App.LEVELS[c.level])} · ${c.lang === 'en' ? 'English' : 'Tiếng Việt'}</b><div class="muted small iv-focus">${esc(c.focus)}</div></div>
            <div class="iv-timer" aria-live="off">00:00</div>
            <div class="iv-progress">
              <div class="progress"><div class="iv-progress-bar" style="width:100%"></div></div>
              <span class="muted small iv-answers">0 / ${MAX_ANSWERS}</span>
            </div>
            <div class="row iv-toggles">
              <button type="button" class="btn sm" data-act="mute" aria-pressed="${tts.muted}">${tts.muted ? App.t('interview.muteBtn') : App.t('interview.unmuteBtn')}</button>
              <button type="button" class="btn sm" data-act="scores" aria-pressed="${showScores}">${showScores ? App.t('interview.hideScore') : App.t('interview.showScore')}</button>
              ${App.speech.supported ? `<button type="button" class="btn sm" data-act="handsfree" aria-pressed="${handsFree}">${handsFree ? App.t('interview.handsFreeOn') : App.t('interview.handsFreeOff')}</button>` : ''}
              <button type="button" class="btn sm bad" data-act="end">${App.t('interview.endBtn')}</button>
            </div>
          </div>
          <div class="iv-state iv-state-idle" role="status" aria-live="polite" aria-atomic="true"><span class="iv-state-dot" aria-hidden="true"></span><span class="iv-state-text">${esc(App.t('interview.ready'))}</span></div>
          <div class="iv-chat" role="log" aria-live="polite" aria-relevant="additions" aria-label="Transcript"></div>
          <div class="iv-compose card">
            <label class="sr-only" for="iv-answer">${App.t('interview.answerAria')}</label>
            <textarea id="iv-answer" class="textarea" rows="3" placeholder="${App.speech.supported ? App.t('interview.answerPlaceholderVoice') : App.t('interview.answerPlaceholderText')}" aria-label="${App.t('interview.answerAria')}"></textarea>
            <div class="iv-interim muted small" aria-live="polite"></div>
            <div class="row iv-compose-row">
              ${App.speech.supported ? '<button type="button" class="btn mic-btn lg" data-act="mic" aria-label="' + App.t('interview.micAria') + '" aria-pressed="false">🎤</button>' : ''}
              <button type="button" class="btn primary lg iv-send" data-act="send">${App.t('interview.sendBtn')}</button>
              <span class="iv-status" aria-live="polite"></span>
              <span class="muted small iv-keys">${App.t('interview.shortcutHint')}</span>
            </div>
          </div>`;
        drawChat();
        clearInterval(ticker);
        ticker = setInterval(tick, 1000);
        tick();
        updateState();
      }

      function tick() {
        const el = root.querySelector('.iv-timer');
        if (!el || !s) return;
        const sec = (Date.now() - s.startedAt) / 1000, limit = s.config.minutes * 60;
        el.textContent = mmss(sec) + ' / ' + mmss(limit);
        el.classList.toggle('warn', sec > limit - 120 && sec <= limit);
        el.classList.toggle('bad', sec > limit);
        const bar = root.querySelector('.iv-progress-bar');
        if (bar) {
          const pct = limit > 0 ? Math.max(0, Math.min(100, (limit - sec) / limit * 100)) : 0;
          bar.style.width = pct + '%';
        }
        const ansEl = root.querySelector('.iv-answers');
        if (ansEl) {
          const n = s.transcript.filter(t => t.role === 'candidate').length;
          ansEl.textContent = n + ' / ' + MAX_ANSWERS;
        }
        if (sec > limit + 120 && !busy && !s.done) finish();   // hard stop 2 minutes after the planned length
      }

      function drawChat() {
        const box = root.querySelector('.iv-chat');
        if (!box) return;
        let answer = 0;
        box.innerHTML = s.transcript.map((t, i) => {
          if (t.role === 'interviewer') {
            return `<div class="iv-msg iv-ai"><div class="iv-avatar" aria-hidden="true">AI</div><div class="iv-bubble">
              ${t.intent ? `<span class="badge">${esc(INTENT[t.intent] ? App.t(INTENT[t.intent]) : t.intent)}</span>` : ''}<p>${esc(t.text)}</p>
              ${fmtTime(t.ts) ? `<div class="iv-time">${esc(fmtTime(t.ts))}</div>` : ''}
              ${tts.ok ? `<button type="button" class="btn sm iv-read" data-say="${i}" aria-label="${App.t('interview.readAgainAria')}">🔊</button>` : ''}</div></div>`;
          }
          const sc = s.scores[answer++];
          const flagBtn = showScores && sc && sc.score ? `<button type="button" class="btn sm" data-act="flag-answer" data-idx="${i}">${App.t('interview.flagWrong')}</button>` : '';
          return `<div class="iv-msg iv-me"><div class="iv-bubble"><p>${esc(t.text)}</p>
            ${fmtTime(t.ts) ? `<div class="iv-time">${esc(fmtTime(t.ts))}</div>` : ''}
            ${showScores && sc && sc.score ? `<div class="iv-score">${App.ui.scoreBadge(sc.score)} <span class="muted small">${esc(sc.note || '')}</span> ${sc.model ? `<span class="chip">${App.t('interview.modelChip')}: ${esc(sc.model)}</span>` : ''} ${flagBtn}</div>` : ''}</div></div>`;
        }).join('') + (busy ? '<div class="iv-msg iv-ai"><div class="iv-avatar" aria-hidden="true">AI</div><div class="iv-bubble"><span class="iv-typing" aria-label="' + esc(App.t('interview.thinking')) + '"><span></span><span></span><span></span></span><span class="muted small iv-typing-label">' + esc(App.t('interview.thinking')) + '</span></div></div>' : '');
        box.scrollTop = box.scrollHeight;
      }

      function setBusy(v) {
        busy = v;
        root.querySelectorAll('[data-act="send"], [data-act="mic"]').forEach(b => { b.disabled = v; });
        drawChat();
        updateState();
      }

      function status(html) { const el = root.querySelector('.iv-status'); if (el) el.innerHTML = html || ''; }

      function updateState() {
        const el = root.querySelector('.iv-state');
        if (!el) return;
        let cls = 'iv-state-idle', text = App.t('interview.ready');
        if (mic) { cls = 'iv-state-listen'; text = App.t('interview.listening'); }
        else if (busy) { cls = 'iv-state-busy'; text = App.t('interview.thinking'); }
        else if (tts.speaking) { cls = 'iv-state-speak'; text = App.t('interview.speaking'); }
        el.className = 'iv-state ' + cls;
        const t = el.querySelector('.iv-state-text'); if (t) t.textContent = text;
      }

      async function next() {
        setBusy(true);
        status('');
        try {
          const r = await App.ai.interview.turn({
            session_token: s.token, config: s.config, transcript: s.transcript,
            elapsed_seconds: Math.round((Date.now() - s.startedAt) / 1000),
          });
          s.token = r.session_token;
if (r.model) s.model = r.model;
          if (s.transcript.some(t => t.role === 'candidate')) {
            const sc = r.last_answer || {};
            if (r.last_answer && r.last_answer.model) sc.model = r.last_answer.model;
            else if (r.model) sc.model = r.model;
            s.scores.push(sc);
          }
          s.transcript.push({ role: 'interviewer', text: r.say, intent: r.intent, model: r.model || null, ts: Date.now() });
          s.done = !!r.done;
          save(s);
saveSession(s);
          setBusy(false);
          tts.speak(r.say, s.config.lang, () => {
            if (s && s.done) finish();
            else if (handsFree && !mic) listen();
          }, { token: s.token });
        } catch (e) {
          setBusy(false);
          status((e && e.code === 'quota_exceeded' ? quotaError() : App.ui.error(e)) + (e.code === 'bad_session' || e.code === 'session_full' ? ' <button class="btn sm" data-act="end">' + App.t('interview.viewScore') + '</button>' : ''));
          if (!s.token && !s.transcript.length) { clear(); clearSession(); }
        }
      }

      function listen() {
        if (mic || busy || !App.speech.supported) return;
        tts.stop();
        const ta = root.querySelector('.iv-compose textarea');
        const base = ta ? ta.value.trim() : '';
        try {
          mic = App.speech.start({
            lang: s.config.lang,
            onText(finalText, interim) {
              if (ta) ta.value = (base ? base + ' ' : '') + finalText;
              const el = root.querySelector('.iv-interim');
              if (el) el.textContent = interim ? interim : '';
              if (handsFree) { clearTimeout(silence); silence = setTimeout(() => { if (ta && ta.value.trim()) send(); }, SILENCE_MS); }
            },
            onError(msg) { stopMic(); status('<span class="ai-error">' + esc(msg) + '</span>'); },
          });
        } catch (e) { status('<span class="ai-error">' + esc(e.message) + '</span>'); return; }
        const b = root.querySelector('[data-act="mic"]');
        if (b) { b.classList.add('recording'); b.setAttribute('aria-pressed', 'true'); }
        updateState();
      }

      function stopMic() {
        clearTimeout(silence);
        if (mic) { try { mic.stop(); } catch (e) { /* ignore */ } mic = null; }
        const b = root.querySelector('[data-act="mic"]');
        if (b) { b.classList.remove('recording'); b.setAttribute('aria-pressed', 'false'); }
        const el = root.querySelector('.iv-interim');
        if (el) el.textContent = '';
        updateState();
      }

      function send() {
        if (busy || !s) return;
        stopMic();
        const ta = root.querySelector('.iv-compose textarea');
        const text = ta.value.trim();
        if (!text) { status('<span class="muted">' + App.t('interview.answerEmpty') + '</span>'); return; }
        ta.value = '';
        s.transcript.push({ role: 'candidate', text, ts: Date.now() });
        save(s);
        next();
      }

      // ---------- result ----------
      async function finish() {
        stopAll();
        if (!s) return;
        const answers = s.transcript.filter(t => t.role === 'candidate').length;
        if (!answers) { clear(); s = null; setup(); return; }
        root.innerHTML = '<div class="card iv-wait"><span class="ai-loading">' + App.t('interview.grading') + '</span></div>';
        try {
          const r = await App.ai.interview.summary({ session_token: s.token, config: s.config, transcript: s.transcript });
          if (r.model) s.model = r.model;
          const minutes = Math.round((Date.now() - s.startedAt) / 60000);
          App.store.addMockResult({
            kind: 'ai-interview', score: r.overall_score, hire_signal: r.hire_signal, minutes, lang: s.config.lang,
            level: s.config.level, topics: s.topics, company: s.companyId, answers, verdict: r.verdict,
          });
          result(r, minutes);
          clear();
        } catch (e) {
          root.innerHTML = '<div class="card">' + App.ui.error(e) +
            '<div class="row"><button class="btn primary" data-act="retry-summary">' + App.t('interview.retry') + '</button><button class="btn" data-act="download">' + App.t('interview.download') + '</button><button class="btn" data-act="new">' + App.t('interview.newSession') + '</button></div></div>';
        }
      }

      function result(r, minutes) {
        lastResult = r;
        const sigCls = SIGNAL[r.hire_signal] || 'warn';
        const list = (title, items, icon) => items && items.length ? '<div class="card iv-result-card"><h3>' + (icon ? icon + ' ' : '') + title + '</h3><ul>' + items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '';
        const model = r.model || s.model;
        const weak = (r.by_question || []).filter(q => (Number(q.score) || 0) <= 3);
        const flagged = flaggedCount();
        root.innerHTML = viewTabsHtml('nav.interviewGroup', INTERVIEW_TABS, 'interview') + `
          <div class="page-head"><h1>${App.t('interview.resultTitle')}</h1><p class="muted">${minutes} ${App.t('interview.minutesUnit')} · ${esc(s.config.focus)}</p></div>
          <div class="card iv-verdict">
            <div class="row iv-verdict-row"><div class="iv-score-circle" style="--iv-score:${Math.max(0, Math.min(100, (Number(r.overall_score) || 0) / 5 * 100))}"><span>${esc(String(r.overall_score))}</span><small>/5</small></div><span class="badge ${sigCls} iv-hire">${esc(App.t('interview.sig.' + (r.hire_signal || 'lean_no')))}</span>${model ? ' <span class="chip">' + App.t('interview.modelChip') + ': ' + esc(model) + '</span>' : ''}</div>
            <p>${esc(r.verdict)}</p>
            <p class="muted small">${App.t('interview.modelWarning')}${flagged ? ' · ' + App.t('interview.flaggedCount', { n: flagged }) : ''}</p>
          </div>
          <div class="card"><h3>${App.t('interview.byQuestion')}</h3>
            <div class="iv-chart">${(r.by_question || []).map((q, i) => '<div class="iv-chart-col"><div class="iv-chart-bar" style="height:' + Math.max(4, (Number(q.score) || 0) / 5 * 100) + '%"></div><span>' + (i + 1) + '</span></div>').join('')}</div>
            ${(r.by_question || []).map((q, qi) => '<details class="iv-q"><summary>' + App.ui.scoreBadge(q.score) + ' <span>' + esc(q.question) + '</span> ' + ((q.model || model) ? '<span class="chip">' + App.t('interview.modelChip') + ': ' + esc(q.model || model) + '</span>' : '') + ' <button class="btn sm" data-act="flag-bq" data-qidx="' + qi + '">' + App.t('interview.flagWrong') + '</button></summary><div class="iv-q-bar"><div style="width:' + Math.max(0, Math.min(100, (Number(q.score) || 0) / 5 * 100)) + '%"></div></div><p>' + esc(q.comment) + '</p><p class="iv-better"><b>' + App.t('interview.betterAnswer') + '</b> <span' + (s.config.lang === 'en' ? ' lang="en"' : '') + '>' + esc(q.better_answer) + '</span></p></details>').join('')}
          </div>
          <div class="grid">${list(App.t('interview.strengths'), r.strengths, '💪')}${list(App.t('interview.improvements'), r.improvements, '🛠️')}${list(App.t('interview.studyNext'), r.study_next, '📚')}</div>
          ${r.communication ? '<div class="card"><h3>' + App.t('interview.communication') + '</h3><p>' + esc(r.communication) + '</p></div>' : ''}
          <div class="row iv-actions">
            <button class="btn primary" data-act="new">${App.t('interview.retryBtn')}</button>
            ${weak.length && s.topics[0] ? '<a class="btn" href="#/flash/' + esc(s.topics[0]) + '">' + App.t('interview.practiceWeak') + '</a>' : ''}
            ${s.topics[0] ? '<a class="btn" href="#/bank/' + esc(s.topics[0]) + '">' + App.t('interview.reviewTopic', {topic: App.topic(s.topics[0]).name}) + '</a>' : ''}
            <button class="btn" data-act="download">${App.t('interview.downloadMd')}</button>
          </div>`;
      }

      function download() {
        if (!s) return;
        const locale = App.lang === 'en' ? 'en-US' : 'vi-VN';
        const lines = ['# ' + App.t('interview.transcriptTitle') + new Date(s.startedAt).toLocaleString(locale), '', '**' + s.config.focus + '**', ''];
        s.transcript.forEach(t => {
          lines.push('## ' + (t.role === 'candidate' ? App.t('interview.you') : 'Interviewer'));
          lines.push('');
          lines.push(t.text);
          lines.push('');
        });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' }));
        a.download = 'phong-van-ai-' + App.dayKey(s.startedAt) + '.md';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }

      function stopAll() { stopMic(); tts.stop(); clearInterval(ticker); ticker = null; }

      // ---------- events ----------
      function onClick(e) {
        const ve = e.target.closest('[data-voice-engine] .chip');
        if (ve) { vpref.engine = ve.dataset.v; saveVoice(); setup(); return; }
        const vg = e.target.closest('[data-voice-gender] .chip');
        if (vg) { vpref.gender = vg.dataset.v; vpref.vi = ''; vpref.en = ''; vpref.az_vi = ''; vpref.az_en = ''; saveVoice(); setup(); return; }
        if (e.target.closest('[data-act="voice-reset"]')) { delete vpref.pitch; delete vpref.rate; saveVoice(); setup(); return; }
        if (e.target.closest('[data-act="voice-test"]')) {
          const m = tts.muted; tts.muted = false;
          tts.speak(App.t(pref.lang === 'en' ? 'interview.voiceSampleEn' : 'interview.voiceSampleVi'), pref.lang, () => { const u = root.querySelector('.iv-voice-using'); if (u && tts.lastError) u.textContent = tts.lastError; else if (u && azureOk === false && vpref.engine !== 'browser') setup(); }, { sample: true });
          tts.muted = m; return;
        }
        const chip = e.target.closest('[data-pref] .chip');
        if (chip) {
          const key = chip.parentElement.dataset.pref;
          pref[key] = key === 'minutes' ? Number(chip.dataset.v) : chip.dataset.v;
          setup(); return;
        }
        const topic = e.target.closest('[data-topic]');
        if (topic) {
          const id = topic.dataset.topic;
          pref.topics = pref.topics.includes(id) ? pref.topics.filter(t => t !== id) : pref.topics.concat(id);
          topic.classList.toggle('active'); return;
        }
        const say = e.target.closest('[data-say]');
        if (say && s) { const t = s.transcript[Number(say.dataset.say)]; if (t) { const m = tts.muted; tts.muted = false; tts.speak(t.text, s.config.lang, null, { token: s.token }); tts.muted = m; } return; }
        const act = e.target.closest('[data-act]');
        if (!act) return;
        switch (act.dataset.act) {
          case 'analyze-jd': analyzeJD(); break;
          case 'start-jd': startFromJD(); break;
          case 'start': startNew(); break;
          case 'resume':
  if (resumeSource === 'session') {
    const st = loadSession();
    if (!st) { setup(); break; }
    s = { config: st.config, topics: st.topics || [], companyId: st.companyId || null, transcript: st.transcript || [], token: st.token, startedAt: st.startedAt || Date.now(), scores: st.scores || [], done: !!st.done, model: st.model || null };
  } else {
    s = load();
  }
  if (!s) { setup(); break; }
  save(s);
  session();
  if (s.transcript.length && s.transcript[s.transcript.length - 1].role === 'candidate') next();
  break;
          case 'discard': clear(); setup(); break;
          case 'mic': if (mic) stopMic(); else listen(); break;
          case 'send': send(); break;
          case 'end': finish(); break;
          case 'retry-summary': finish(); break;
          case 'retry-send':
            if (busy || !s) break;
            const taR = root.querySelector('.iv-compose textarea');
            const txtR = taR ? taR.value.trim() : '';
            if (txtR) { for (let i = s.transcript.length - 1; i >= 0; i--) if (s.transcript[i].role === 'candidate') { s.transcript[i].text = txtR; break; } }
            save(s); next(); break;
case 'download': download(); break;
          case 'flag-bq':
  if (!lastResult || !lastResult.by_question) break;
  const qi = Number(act.dataset.qidx);
  const bq = lastResult.by_question[qi];
  if (!bq) break;
  flagAnswer({ question: bq.question || '', score: bq.score, model: bq.model || (lastResult.model || s && s.model) || null, note: bq.comment || '' });
  act.textContent = App.t('interview.flagged');
  act.disabled = true;
  break;
          case 'new': s = null; setup(); break;
          case 'mute': tts.muted = !tts.muted; if (tts.muted) tts.stop(); session(); break;
          case 'scores': showScores = !showScores; session(); break;
case 'handsfree': handsFree = !handsFree; session(); if (handsFree && !busy) listen(); break;
          case 'flag-answer':
  if (!s) break;
  const idx = Number(act.dataset.idx);
  // find score object
  let scObj = null;
  if (!isNaN(idx)) {
    // count candidate index
    let candCount = -1;
    for (let i = 0; i < s.transcript.length; i++) {
      if (s.transcript[i].role === 'candidate') {
        candCount++;
        if (i === idx) { scObj = s.scores[candCount] || null; break; }
      }
    }
  }
  const qText = (function () {
    // preceding interviewer message
    for (let i = idx - 1; i >= 0; i--) if (s.transcript[i].role === 'interviewer') return s.transcript[i].text;
    return '';
  })();
  flagAnswer({ question: qText, score: scObj ? scObj.score : null, model: scObj && scObj.model ? scObj.model : (s.model || null), note: scObj ? (scObj.note || '') : '' });
  act.textContent = App.t('interview.flagged');
  act.disabled = true;
  break;
        }
      }
      function onInput(e) {
        const num = e.target.closest('[data-voice-num]');
        if (num) {
          const key = num.dataset.voiceNum; vpref[key] = Number(num.value); saveVoice();
          const out = root.querySelector('[data-voice-val="' + key + '"]'); if (out) out.textContent = vpref[key].toFixed(2) + '×';
          return;
        }
        if (!e.target.matches('#iv-jd-text')) return;
        try { localStorage.setItem(JD_KEY, e.target.value); localStorage.removeItem(JD_RESULT_KEY); } catch (err) { /* storage unavailable */ }
        const result = root.querySelector('.iv-jd-result');
        if (result) result.remove();
        const start = root.querySelector('[data-act="start-jd"]');
        if (start) start.disabled = true;
        const message = root.querySelector('.iv-jd-status');
        if (message) message.textContent = App.t('interview.jdChanged');
      }
      function onChange(e) {
        if (e.target.matches('.iv-company')) pref.company = e.target.value;
        if (e.target.matches('[data-voice]')) { vpref[e.target.dataset.voice] = e.target.value; saveVoice(); }
      }
      function onKeydown(e) {
        if (e.key === 'Escape') { tts.stop(); return; }
        if (e.key === ' ' && !e.target.matches('textarea, input, select')) { e.preventDefault(); const b = root.querySelector('[data-act="mic"]'); if (b) { if (mic) stopMic(); else listen(); } return; }
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.matches('.iv-compose textarea')) { e.preventDefault(); send(); }
      }

      root.addEventListener('click', onClick);
      root.addEventListener('change', onChange);
      root.addEventListener('keydown', onKeydown);
      root.addEventListener('input', onInput);
      tts._onChange = updateState;
      cleanups.push(() => { tts._onChange = null; root.removeEventListener('click', onClick); root.removeEventListener('change', onChange); root.removeEventListener('keydown', onKeydown); root.removeEventListener('input', onInput); });
      if (tts.ok) {
        speechSynthesis.getVoices();   // warm up the voice list (loads async in Chrome)
        // Edge loads its Online (Natural) voices a few seconds after the local ones: redraw whenever the count changes.
        let voiceCount = speechSynthesis.getVoices().length;
        const onVoices = () => {
          const n = speechSynthesis.getVoices().length;
          if (n === voiceCount) return;
          voiceCount = n;
          if (!s && root.querySelector('.iv-setup') && !root.contains(document.activeElement && document.activeElement.matches('textarea, input[type="text"]') ? document.activeElement : null)) setup();
        };
        speechSynthesis.addEventListener('voiceschanged', onVoices);
        cleanups.push(() => speechSynthesis.removeEventListener('voiceschanged', onVoices));
      }

      setup();
      return () => { alive = false; stopAll(); cleanups.forEach(f => f()); };
    },
  });
})();
