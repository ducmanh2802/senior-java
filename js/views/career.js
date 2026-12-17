(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'career.title': 'Sự nghiệp',
      'career.starTitle': 'Câu chuyện STAR',
      'career.starSubtitle': 'Biến trải nghiệm công việc thành câu trả lời behavioral ngắn gọn, có kết quả cụ thể.',
      'career.cvTitle': 'Góp ý CV',
      'career.cvSubtitle': 'Nhận phản hồi về độ rõ ràng, tác động và mức phù hợp với vị trí mục tiêu.',
      'career.logTitle': 'Nhật ký phỏng vấn',
      'career.logSubtitle': 'Ghi lại từng vòng để rút kinh nghiệm và tìm câu hỏi cần ôn tiếp.',
      'career.tabStar': 'Câu chuyện STAR', 'career.tabCv': 'Góp ý CV', 'career.tabLog': 'Nhật ký phỏng vấn',
      'career.addStory': 'Thêm câu chuyện', 'career.editStory': 'Chỉnh sửa câu chuyện STAR',
      'career.notesLabel': 'Ghi chú thô: bối cảnh, việc bạn làm, kết quả', 'career.themeLabel': 'Chủ đề (tuỳ chọn)',
      'career.themePlaceholder': 'Ví dụ: Dẫn dắt, sự cố production', 'career.generateStar': '🤖 Viết thành STAR',
      'career.situation': 'Situation', 'career.task': 'Task', 'career.action': 'Action', 'career.result': 'Result',
      'career.spoken': 'Bản kể hoàn chỉnh', 'career.saveStar': 'Lưu câu chuyện', 'career.cancelStar': 'Huỷ',
      'career.gapsTitle': 'Cần bổ sung', 'career.followUpTitle': 'Câu hỏi đào sâu',
      'career.practiceTitle': 'Luyện kể trong khoảng 2 phút', 'career.practiceBtn': '🎤 Luyện kể',
      'career.behavioralTopics': 'Chủ đề behavioral hay gặp', 'career.behavioralNote': 'Chủ đề có ít nhất một câu chuyện đã lưu sẽ được đánh dấu.',
      'career.savedStories': 'Câu chuyện đã lưu', 'career.editBtn': 'Sửa', 'career.deleteBtn': 'Xoá',
      'career.cvLabel': 'Nội dung CV', 'career.cvPlaceholder': 'Dán CV dạng text vào đây…',
      'career.targetLabel': 'Vị trí/JD mục tiêu (tuỳ chọn)', 'career.targetPlaceholder': 'Senior Java Backend Engineer…',
      'career.reviewCv': '🤖 Review CV', 'career.strengths': 'Điểm mạnh', 'career.missingKeywords': 'Từ khoá còn thiếu',
      'career.missingNote': 'Chỉ thêm từ khoá nếu bạn thực sự đã làm việc đó.', 'career.editSuggestions': 'Gợi ý chỉnh sửa',
      'career.copyBtn': 'Copy', 'career.likelyQuestions': 'Câu hỏi có thể được hỏi', 'career.noIssues': 'Không có mục cần sửa cụ thể.', 'career.noQuestions': 'Chưa có câu hỏi gợi ý.',
      'career.logFormTitle': 'Thêm buổi phỏng vấn', 'career.company': 'Công ty', 'career.companyPlaceholder': 'Tên công ty',
      'career.position': 'Vị trí', 'career.positionPlaceholder': 'Senior Java Engineer', 'career.date': 'Ngày',
      'career.round': 'Vòng', 'career.result': 'Kết quả', 'career.pending': 'Chờ', 'career.passed': 'Đậu', 'career.failed': 'Trượt',
      'career.questionsLabel': 'Câu hỏi đã được hỏi (mỗi dòng một câu)', 'career.notesLog': 'Ghi chú / bài học',
      'career.saveLog': 'Lưu buổi phỏng vấn', 'career.historyTitle': 'Lịch sử ({n})',
      'career.session': 'buổi', 'career.passRate': 'tỷ lệ đậu', 'career.companyCount': 'công ty',
      'career.logEmpty': 'Chưa có nhật ký phỏng vấn.', 'career.exportBtn': 'Xuất câu chưa có', 'career.exportNote': 'Tải các câu chưa tìm thấy trong ngân hàng thành file .txt.',
      'career.deleteLog': 'Xoá nhật ký', 'career.noNewQuestions': 'Không có câu hỏi mới.',
      'career.copyDone': 'Đã copy', 'career.copyFailed': 'Không copy được',
      'career.speechHint': 'Mục tiêu khoảng 2 phút; {detail}', 'career.speechShort': 'thử bổ sung thêm chi tiết.', 'career.speechLong': 'thử rút gọn để câu trả lời súc tích.', 'career.okLength': 'thời lượng đang ở khoảng phù hợp.',
      'career.cvTooShort': 'CV cần ít nhất 300 ký tự để review.', 'career.noteTooShort': 'Hãy thêm ít nhất 80 ký tự để có đủ bối cảnh.',
      'career.starPage': 'Sự nghiệp · Câu chuyện STAR', 'career.cvPage': 'Sự nghiệp · Góp ý CV', 'career.logPage': 'Sự nghiệp · Nhật ký phỏng vấn',
      'career.navAria': 'Công cụ sự nghiệp', 'career.notesPlaceholder': 'Kể tự nhiên, chưa cần viết theo STAR…',
      'career.writingStar': 'AI đang viết câu chuyện…', 'career.reviewingCv': 'AI đang review CV…',
      'career.noComment': 'Chưa có nhận xét.', 'career.noKeywords': 'Không có từ khoá được đề xuất.',
      'career.noCompany': 'Chưa ghi công ty', 'career.questionsMet': 'Câu hỏi đã gặp',
      'career.similarQ': 'Ôn câu tương tự: {q}', 'career.notInBank': 'Chưa có trong ngân hàng',
      'career.noStories': 'Chưa lưu câu chuyện nào.', 'career.stopPractice': '⏹ Dừng luyện kể',
      'career.spokenPending': 'Bản kể sẽ xuất hiện sau khi bạn tạo STAR.',
      'career.speechUnsupported': 'Nhận dạng giọng nói không được hỗ trợ; bạn vẫn có thể luyện bằng cách đọc bản kể thành tiếng.',
      'career.whereCol': 'Vị trí', 'career.problemCol': 'Vấn đề', 'career.fixCol': 'Gợi ý sửa',
      'career.themeProd': 'Sự cố production', 'career.themeConflict': 'Xung đột', 'career.themeLead': 'Dẫn dắt',
      'career.themeFail': 'Thất bại', 'career.themeDeadline': 'Deadline gấp', 'career.themePersuade': 'Thuyết phục',
      'career.themeMentoring': 'Mentoring', 'career.themePerf': 'Hiệu năng', 'career.themeDesign': 'Thiết kế', 'career.themeProactive': 'Chủ động', 'career.langLabel': 'Ngôn ngữ',
      'career.templatesTitle': 'Mẫu câu chuyện STAR', 'career.templatesSubtitle': 'Chọn mẫu gần với tình huống của bạn, rồi sửa chi tiết thành câu chuyện thật của chính bạn.',
      'career.useTemplate': 'Dùng mẫu này', 'career.openTemplate': 'Xem mẫu', 'career.backToList': '← Quay lại danh sách', 'career.adaptTitle': 'Cần thay bằng chi tiết thật của bạn',
      'career.levelLabel': 'Mức độ', 'career.allThemes': 'Tất cả chủ đề', 'career.allLevels': 'Tất cả mức', 'career.projectLabel': 'Dự án',
      'career.spokenViLabel': 'Bản nói tiếng Việt', 'career.spokenEnLabel': 'Bản nói tiếng Anh', 'career.themeFilter': 'Chủ đề', 'career.levelFilter': 'Mức độ',
      'career.noTemplates': 'Không có mẫu nào phù hợp.', 'career.templatesCount': '{n} mẫu', 'career.storyTitle': 'Tiêu đề câu chuyện',
      'career.tabJobs': 'Tìm việc', 'career.jobsPage': 'Sự nghiệp · Tìm việc', 'career.jobsSubtitle': 'Tìm việc trên các trang tuyển dụng và theo dõi việc bạn đang ứng tuyển.',
      'career.jobsSearchTab': 'Tìm việc', 'career.jobsSavedTab': 'Việc đã lưu',
      'career.jobsKeyword': 'Từ khoá', 'career.jobsKeywordPlaceholder': 'Java', 'career.jobsLocation': 'Địa điểm', 'career.jobsLevel': 'Mức',
      'career.jobsSearch': 'Tìm', 'career.jobsResults': 'Kết quả tìm trên', 'career.jobsOpenNew': 'Mở trong tab mới',
      'career.jobsSaved': 'Việc đã lưu', 'career.jobsAdd': 'Thêm việc ứng tuyển', 'career.jobsEdit': 'Sửa việc', 'career.jobsNew': 'Việc mới',
      'career.jobsCompany': 'Công ty', 'career.jobsPosition': 'Vị trí', 'career.jobsLink': 'Link JD / tin tuyển dụng', 'career.jobsLinkPlaceholder': 'https://…',
      'career.jobsSalary': 'Mức lương', 'career.jobsDeadline': 'Hạn nộp', 'career.jobsStatus': 'Trạng thái', 'career.jobsNotes': 'Ghi chú',
      'career.jobsStatusInterested': 'Quan tâm', 'career.jobsStatusApplied': 'Đã nộp', 'career.jobsStatusInterview': 'Phỏng vấn', 'career.jobsStatusOffer': 'Offer', 'career.jobsStatusRejected': 'Trượt',
      'career.jobsSave': 'Lưu', 'career.jobsCancel': 'Huỷ', 'career.jobsDelete': 'Xoá',
      'career.jobsDeleteConfirm': 'Xoá “{title}” khỏi danh sách?',
      'career.jobsAnalyzeJd': 'Phân tích JD', 'career.jobsLogInterview': 'Ghi phỏng vấn', 'career.jobsNoSaved': 'Chưa lưu việc nào.',
      'career.jobsRemoteGroup': 'Nhóm remote', 'career.jobsItviec': 'ITviec', 'career.jobsTopcv': 'TopCV', 'career.jobsVietnamworks': 'VietnamWorks',
      'career.jobsTopdev': 'TopDev', 'career.jobsLinkedin': 'LinkedIn Jobs', 'career.jobsWework': 'We Work Remotely', 'career.jobsRemoteok': 'Remote OK', 'career.jobsAwesome': 'awesome-remote-job (GitHub)',
    },
    en: {
      'career.title': 'Career', 'career.starTitle': 'STAR Stories', 'career.starSubtitle': 'Turn work experience into concise behavioral answers with concrete results.', 'career.cvTitle': 'CV Feedback', 'career.cvSubtitle': 'Get feedback on clarity, impact and fit for your target role.', 'career.logTitle': 'Interview Log', 'career.logSubtitle': 'Record each round to learn and find questions to review.', 'career.tabStar': 'STAR Stories', 'career.tabCv': 'CV Feedback', 'career.tabLog': 'Interview Log', 'career.addStory': 'Add story', 'career.editStory': 'Edit STAR story', 'career.notesLabel': 'Raw notes: context, what you did, result', 'career.themeLabel': 'Theme (optional)', 'career.themePlaceholder': 'E.g. Leadership, production incident', 'career.generateStar': '🤖 Write STAR', 'career.situation': 'Situation', 'career.task': 'Task', 'career.action': 'Action', 'career.result': 'Result', 'career.spoken': 'Complete spoken version', 'career.saveStar': 'Save story', 'career.cancelStar': 'Cancel', 'career.gapsTitle': 'Needs supplement', 'career.followUpTitle': 'Follow-up questions', 'career.practiceTitle': 'Practice telling in ~2 minutes', 'career.practiceBtn': '🎤 Practice', 'career.behavioralTopics': 'Common behavioral topics', 'career.behavioralNote': 'Topics with at least one saved story are marked.', 'career.savedStories': 'Saved stories', 'career.editBtn': 'Edit', 'career.deleteBtn': 'Delete', 'career.cvLabel': 'CV content', 'career.cvPlaceholder': 'Paste CV text here…', 'career.targetLabel': 'Target role / JD (optional)', 'career.targetPlaceholder': 'Senior Java Backend Engineer…', 'career.reviewCv': '🤖 Review CV', 'career.strengths': 'Strengths', 'career.missingKeywords': 'Missing keywords', 'career.missingNote': 'Only add keywords if you actually did that work.', 'career.editSuggestions': 'Edit suggestions', 'career.copyBtn': 'Copy', 'career.likelyQuestions': 'Likely questions', 'career.noIssues': 'No specific fixes needed.', 'career.noQuestions': 'No suggested questions.', 'career.logFormTitle': 'Add interview', 'career.company': 'Company', 'career.companyPlaceholder': 'Company name', 'career.position': 'Position', 'career.positionPlaceholder': 'Senior Java Engineer', 'career.date': 'Date', 'career.round': 'Round', 'career.result': 'Result', 'career.pending': 'Pending', 'career.passed': 'Passed', 'career.failed': 'Failed', 'career.questionsLabel': 'Questions asked (one per line)', 'career.notesLog': 'Notes / lessons', 'career.saveLog': 'Save session', 'career.historyTitle': 'History ({n})', 'career.session': 'session', 'career.passRate': 'pass rate', 'career.companyCount': 'companies', 'career.logEmpty': 'No interview logs yet.', 'career.exportBtn': 'Export missing', 'career.exportNote': 'Download questions not found in the bank as .txt.', 'career.deleteLog': 'Delete log', 'career.noNewQuestions': 'No new questions.', 'career.copyDone': 'Copied', 'career.copyFailed': 'Copy failed', 'career.speechHint': 'Target ~2 minutes; {detail}', 'career.speechShort': 'add more detail.', 'career.speechLong': 'shorten to be concise.', 'career.okLength': 'duration looks good.', 'career.cvTooShort': 'CV must be at least 300 characters for review.', 'career.noteTooShort': 'Add at least 80 characters for enough context.',
      'career.starPage': 'Career · STAR Stories', 'career.cvPage': 'Career · CV Feedback', 'career.logPage': 'Career · Interview Log',
      'career.navAria': 'Career tools', 'career.notesPlaceholder': 'Tell it naturally, STAR format not required…',
      'career.writingStar': 'AI is writing your story…', 'career.reviewingCv': 'AI is reviewing your CV…',
      'career.noComment': 'No feedback yet.', 'career.noKeywords': 'No keywords suggested.',
      'career.noCompany': 'Company not recorded', 'career.questionsMet': 'Questions asked',
      'career.similarQ': 'Review a similar question: {q}', 'career.notInBank': 'Not in the bank yet',
      'career.noStories': 'No saved stories yet.', 'career.stopPractice': '⏹ Stop practicing',
      'career.spokenPending': 'The spoken version will appear after you generate STAR.',
      'career.speechUnsupported': 'Voice recognition is not supported; you can still practise by reading the spoken version aloud.',
      'career.whereCol': 'Where', 'career.problemCol': 'Problem', 'career.fixCol': 'Suggested fix',
      'career.themeProd': 'Production incident', 'career.themeConflict': 'Conflict', 'career.themeLead': 'Leadership',
      'career.themeFail': 'Failure', 'career.themeDeadline': 'Tight deadline', 'career.themePersuade': 'Persuasion',
      'career.themeMentoring': 'Mentoring', 'career.themePerf': 'Performance', 'career.themeDesign': 'Design', 'career.themeProactive': 'Initiative', 'career.langLabel': 'Language',
      'career.templatesTitle': 'STAR Story Templates', 'career.templatesSubtitle': 'Pick a template close to your situation, then replace the details with your real story.',
      'career.useTemplate': 'Use this template', 'career.openTemplate': 'View template', 'career.backToList': '← Back to list', 'career.adaptTitle': 'Replace with your real details',
      'career.levelLabel': 'Level', 'career.allThemes': 'All themes', 'career.allLevels': 'All levels', 'career.projectLabel': 'Project',
      'career.spokenViLabel': 'Vietnamese version', 'career.spokenEnLabel': 'English version', 'career.themeFilter': 'Theme', 'career.levelFilter': 'Level',
      'career.noTemplates': 'No matching templates.', 'career.templatesCount': '{n} templates', 'career.storyTitle': 'Story title',
      'career.tabOffer': 'Offer Negotiation', 'career.offerSubtitle': 'Calculate gross↔net, compare offers and negotiation checklist.',
      'career.offerCalcTitle': 'Gross ↔ Net Calculator', 'career.grossLabel': 'Monthly Gross', 'career.netLabel': 'Monthly Net (take-home)', 'career.monthsLabel': 'Months per year', 'career.month13Label': 'Has 13th month', 'career.bonusLabel': 'Annual Bonus (optional)', 'career.allowanceLabel': 'Monthly Allowance (optional)', 'career.esopLabel': 'ESOP/year (optional)', 'career.dependentsLabel': 'Dependents', 'career.regionLabel': 'Region', 'career.region1': 'Region 1 (HCMC, Hanoi...)', 'career.region2': 'Region 2', 'career.region3': 'Region 3', 'career.region4': 'Region 4',
      'career.calcGrossToNet': 'Gross → Net', 'career.calcNetToGross': 'Net → Gross', 'career.resultGross': 'Monthly Gross', 'career.resultNet': 'Monthly Net', 'career.resultAnnual': 'Est. Annual Income', 'career.breakdownTitle': 'Deduction Breakdown', 'career.bhxh': 'Social Insurance (8%)', 'career.bhyt': 'Health Insurance (1.5%)', 'career.bhtn': 'Unemployment Insurance (1%)', 'career.giamTruBanThan': 'Personal Deduction', 'career.giamTruPhuThuoc': 'Dependent Deduction', 'career.tncn': 'PIT', 'career.netAfterTax': 'Net After Tax',
      'career.compareTitle': 'Compare 2–3 Offers', 'career.addOffer': 'Add offer', 'career.offerName': 'Offer name', 'career.baseSalary': 'Base Salary', 'career.month13': '13th Month', 'career.annualBonus': 'Annual Bonus', 'career.monthlyAllowance': 'Monthly Allowance', 'career.esopLabel': 'ESOP/year (optional)', 'career.esopValue': 'ESOP/year', 'career.nonMonetary': 'Non-monetary (1–10)', 'career.nonMonetaryNote': 'WLB, growth, culture, training, location...', 'career.totalScore': 'Total Score', 'career.weightLabel': 'Weights', 'career.removeOffer': 'Remove', 'career.offerEmpty': 'No offers to compare yet. Enter details and press “Add offer”.', 'career.offerCalcNote': 'Tax/BHXH parameters follow current Vietnamese law (Decree 111/2013/NĐ-CP, as amended by 223/2025/NĐ-CP from 1/7/2025). Insurance is on gross up to a cap of 20× the regional minimum wage. PIT is progressive on adjusted income. Figures are illustrative, not formal tax advice.', 'career.offerEmpty': 'Chưa có offer nào để so sánh. Nhập thông tin và bấm “Thêm offer”.', 'career.offerCalcNote': 'Tham số thuế/ BHXH áp dụng theo luật VN hiện hành (Nghị định 111/2013/NĐ-CP, sửa đổi bởi 223/2025/NĐ-CP từ 1/7/2025). Bảo hiểm tính trên lương gộp có trần 20× lương tối thiểu vùng. Thuế TNCN luỹ tiến trên thu nhập điều chỉnh. Con số minh hoạ, không phải tư vấn thuế chính thức.',
      'career.checklistTitle': 'Negotiation Checklist', 'career.checklistItem1': 'Know company budget (BATNA)', 'career.checklistItem2': 'Define floor (walkaway) and target', 'career.checklistItem3': 'Calculate total comp: base + 13th + bonus + allowance + ESOP', 'career.checklistItem4': 'Clarify bonus conditions (KPI, company, individual)', 'career.checklistItem5': 'Ask about salary review: cycle, typical %', 'career.checklistItem6': 'Negotiate sign-on if buying out notice period', 'career.checklistItem7': 'Negotiate PTO, remote, flexible hours', 'career.checklistItem8': 'Ensure title reflects responsibility', 'career.checklistItem9': 'Get written offer before declining others', 'career.checklistItem10': 'Don\'t name a number first (anchoring) – let HR go first',
      'career.saveComparison': 'Save comparison to job application',
      'career.offerPage': 'Career · Offer Negotiation',
      'career.tabJobs': 'Jobs', 'career.jobsPage': 'Career · Jobs', 'career.jobsSubtitle': 'Search jobs on job boards and track the roles you are applying to.',
      'career.jobsSearchTab': 'Search', 'career.jobsSavedTab': 'Saved jobs',
      'career.jobsKeyword': 'Keyword', 'career.jobsKeywordPlaceholder': 'Java', 'career.jobsLocation': 'Location', 'career.jobsLevel': 'Level',
      'career.jobsSearch': 'Search', 'career.jobsResults': 'Search results on', 'career.jobsOpenNew': 'Open in new tab',
      'career.jobsSaved': 'Saved jobs', 'career.jobsAdd': 'Add job application', 'career.jobsEdit': 'Edit job', 'career.jobsNew': 'New job',
      'career.jobsCompany': 'Company', 'career.jobsPosition': 'Position', 'career.jobsLink': 'JD / posting link', 'career.jobsLinkPlaceholder': 'https://…',
      'career.jobsSalary': 'Salary', 'career.jobsDeadline': 'Deadline', 'career.jobsStatus': 'Status', 'career.jobsNotes': 'Notes',
      'career.jobsStatusInterested': 'Interested', 'career.jobsStatusApplied': 'Applied', 'career.jobsStatusInterview': 'Interviewing', 'career.jobsStatusOffer': 'Offer', 'career.jobsStatusRejected': 'Rejected',
      'career.jobsSave': 'Save', 'career.jobsCancel': 'Cancel', 'career.jobsDelete': 'Delete',
      'career.jobsDeleteConfirm': 'Delete “{title}” from the list?',
      'career.jobsAnalyzeJd': 'Analyze JD', 'career.jobsLogInterview': 'Log interview', 'career.jobsNoSaved': 'No saved jobs yet.',
      'career.jobsRemoteGroup': 'Remote job boards', 'career.jobsItviec': 'ITviec', 'career.jobsTopcv': 'TopCV', 'career.jobsVietnamworks': 'VietnamWorks',
      'career.jobsTopdev': 'TopDev', 'career.jobsLinkedin': 'LinkedIn Jobs', 'career.jobsWework': 'We Work Remotely', 'career.jobsRemoteok': 'Remote OK', 'career.jobsAwesome': 'awesome-remote-job (GitHub)',
    },
  });

  const esc = App.esc;
  const CV_KEY = 'sjp.career.cv';
  const CV_RESULT_KEY = 'sjp.career.cvResult';
  const THEMES = ['Sự cố production', 'Xung đột', 'Dẫn dắt', 'Thất bại', 'Deadline gấp', 'Thuyết phục', 'Mentoring', 'Hiệu năng', 'Thiết kế', 'Chủ động'];
  const THEME_KEYS = { 'Sự cố production': 'career.themeProd', 'Xung đột': 'career.themeConflict', 'Dẫn dắt': 'career.themeLead', 'Thất bại': 'career.themeFail', 'Deadline gấp': 'career.themeDeadline', 'Thuyết phục': 'career.themePersuade', 'Mentoring': 'career.themeMentoring', 'Hiệu năng': 'career.themePerf', 'Thiết kế': 'career.themeDesign', 'Chủ động': 'career.themeProactive' };
  const themeLabel = t => (THEME_KEYS[t] ? App.t(THEME_KEYS[t]) : t);
  const ROUNDS = ['HR', 'Technical', 'System design', 'Manager', 'Final'];
  const resultLabel = r => App.t('career.' + (r === 'passed' ? 'passed' : r === 'failed' ? 'failed' : 'pending'));
  const readLocal = key => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } };
  const writeLocal = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const list = (items, empty) => items && items.length ? '<ul>' + items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<p class="muted">' + empty + '</p>';
  const visible = key => (App.store.data[key] || []).filter(x => !x.deleted);
  const saveStore = () => App.store.save();

  /* --- Offer (IR-14a): tham số thuế TNCN / bảo hiểm (luỹ tiến 7 bậc), đặt ở IIFE cấp cao để test qua node --- */
  const VN_TAX = {
    effective: '2025-07-01',
    brackets: [
      { upTo: 5e6, rate: 0.05 },
      { upTo: 10e6, rate: 0.10 },
      { upTo: 18e6, rate: 0.15 },
      { upTo: 32e6, rate: 0.20 },
      { upTo: 52e6, rate: 0.25 },
      { upTo: 80e6, rate: 0.30 },
      { upTo: Infinity, rate: 0.35 },
    ],
    personalDeduction: 11e6,
    dependentDeduction: 4.4e6,
    insuranceRates: { bhxh: 0.08, bhyt: 0.015, bhtn: 0.01 },
    insuranceTotal: 0.105,
    /** Trị giá lương gộp của quỹ BHXH theo vùng (20× lương tối thiểu vùng). */
    insuranceCaps: { 1: 93.6e6, 2: 83.2e6, 3: 72.8e6, 4: 65e6 },
    minWage: { 1: 4.68e6, 2: 4.16e6, 3: 3.64e6, 4: 3.25e6 },
  };

  const REGIONS = [
    { id: 1, label: 'Region 1 (HCM, Hà Nội, …)', cap: 93.6e6 },
    { id: 2, label: 'Region 2', cap: 83.2e6 },
    { id: 3, label: 'Region 3', cap: 72.8e6 },
    { id: 4, label: 'Region 4', cap: 65e6 },
  ];

  /** Thuế TNCN luỹ tiến trên "điều chỉnh thu nhập" (thu nhập - trừ bản thân - trừ người phụ thuộc). */
  function pitOnBase(base) {
    if (base <= 0) return 0;
    let tax = 0, prev = 0;
    for (const b of VN_TAX.brackets) {
      if (base > prev) {
        const amt = Math.min(base, b.upTo) - prev;
        tax += amt * b.rate;
        prev = b.upTo;
      }
    }
    return Math.round(tax);
  }

  /** Tính lương thử theo quy trình: gross -> bảo hiểm (có trần) -> giảm trừ -> TNCN -> net. */
  function calcGrossToNet(gross, { dependents = 0, region = 1, months = 12, has13 = true, bonus = 0, allowance = 0 } = {}) {
    const cap = VN_TAX.insuranceCaps[region] || VN_TAX.insuranceCaps[1];
    const insured = Math.min(gross, cap);
    const insurance = insured * VN_TAX.insuranceTotal;
    const taxable = Math.max(0, gross - insurance - VN_TAX.personalDeduction - dependents * VN_TAX.dependentDeduction);
    const pit = pitOnBase(taxable);
    const net = Math.round(gross - insurance - pit);
    const annual = net * months + (has13 ? net : 0) + bonus * 0.8; // bonus thường chịu 10% thuế
    return { gross: Math.round(gross), insured, insurance: Math.round(insurance), taxable: Math.round(taxable), pit: Math.round(pit), net, annual: Math.round(annual) };
  }

  /** Nghịch đảo: tìm gross sao cho net mong đợi đạt được. */
  function calcNetToGross(targetNet, opts) {
    let lo = 0, hi = Math.max(1e6, targetNet * 3);
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (calcGrossToNet(mid, opts).net >= targetNet) hi = mid; else lo = mid;
    }
    return Math.round(hi);
  }

  function fmtMoney(v) { return (Number(v) || 0).toLocaleString('vi-VN') + ' đ'; }

  /** Test hook: node scripts/browser-shim.js có thể gọi các hàm này để kiểm tra logic thuế/bảo hiểm mà không cần trình duyệt. */
  App.careerOfferCalc = { VN_TAX, calcGrossToNet, calcNetToGross, pitOnBase, fmtMoney };

  App.registerView('career', {
    get title() { return App.t('career.title'); },
    render(root, params) {
      const tab = ['star', 'cv', 'log', 'offer', 'jobs'].includes(params && params[0]) ? params[0] : 'star';
      let draftStar = null, speech = null, busy = false, tmpl = null, tmplFilter = { theme: '', level: '' };
      let cmpOffers = [];
      let jKeyword = 'Java', jLocation = '', jLevel = '', jSearched = false, jEdit = null;

      /** Offer (IR-14a): gross↔net, compare 2–3 offers, checklist. Logic in renderOffer(). */
      let offer = null;
      const startOffer = () => {
        offer = renderOffer(root, cmpOffers, (next) => { cmpOffers = next; }, tabs);
      };

      const tabs = `<nav class="cr-tabs" aria-label="${App.t('career.navAria')}">
        <a class="btn${tab === 'star' ? ' primary' : ''}" href="#/career/star">${App.t('career.tabStar')}</a>
        <a class="btn${tab === 'cv' ? ' primary' : ''}" href="#/career/cv">${App.t('career.tabCv')}</a>
        <a class="btn${tab === 'log' ? ' primary' : ''}" href="#/career/log">${App.t('career.tabLog')}</a>
        <a class="btn${tab === 'offer' ? ' primary' : ''}" href="#/career/offer">${App.t('career.tabOffer')}</a>
        <a class="btn${tab === 'jobs' ? ' primary' : ''}" href="#/career/jobs">${App.t('career.tabJobs')}</a>
      </nav>`;

      function templateCatalog(templates, filtered) {
        return `<section class="cr-template-catalog"><h2>${App.t('career.templatesTitle')}</h2><p class="muted small">${App.t('career.templatesSubtitle')}</p>
          <p class="muted small">${App.t('career.templatesCount', { n: filtered.length })}</p>
          <div class="cr-template-filters"><div><p class="cr-filter-label">${App.t('career.themeFilter')}</p><div class="cr-theme-list">${['', ...THEMES].map(t => `<button type="button" class="chip${tmplFilter.theme === t ? ' active' : ''}" data-act="tmpl-theme" data-val="${esc(t)}" aria-pressed="${tmplFilter.theme === t}">${t ? esc(themeLabel(t)) : App.t('career.allThemes')}</button>`).join('')}</div></div>
          <div><p class="cr-filter-label">${App.t('career.levelFilter')}</p><div class="cr-theme-list">${['', 'mid', 'senior', 'lead'].map(l => `<button type="button" class="chip${tmplFilter.level === l ? ' active' : ''}" data-act="tmpl-level" data-val="${esc(l)}" aria-pressed="${tmplFilter.level === l}">${l ? esc(App.LEVELS[l] || l) : App.t('career.allLevels')}</button>`).join('')}</div></div></div>
          ${filtered.length ? filtered.map(t => `<article class="cr-story"><h3>${esc(t.title || '')}</h3><div class="chips"><span class="badge">${esc(App.LEVELS[t.level] || t.level)}</span><span class="chip">${esc(themeLabel(t.theme))}</span></div><p class="muted">${esc(t.project || '')}</p><p class="muted">${esc((t.situation || '').slice(0, 160))}${(t.situation || '').length > 160 ? '…' : ''}</p><div class="row"><button type="button" class="btn sm" data-act="view-template" data-id="${esc(t.id)}">${App.t('career.openTemplate')}</button></div></article>`).join('') : `<p class="muted">${App.t('career.noTemplates')}</p>`}</section>`;
      }

      function renderStar() {
        const stories = visible('stories').slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        const represented = new Set(stories.flatMap(s => s.themes || []));
        const templates = (window.STAR_STORIES || []).slice();
        const filtered = templates.filter(t => (!tmplFilter.theme || t.theme === tmplFilter.theme) && (!tmplFilter.level || t.level === tmplFilter.level));
        if (tmpl) {
          root.innerHTML = `<div class="page-head"><h1>${App.t('career.starPage')}</h1><p class="muted">${App.t('career.starSubtitle')}</p></div>${tabs}
            <div class="cr-layout"><section class="card cr-template-detail"><h2>${esc(tmpl.title || App.t('career.templatesTitle'))}</h2>
              <button type="button" class="btn sm" data-act="back-templates">${App.t('career.backToList')}</button>
              <div class="chips"><span class="badge">${esc(App.LEVELS[tmpl.level] || tmpl.level)}</span><span class="chip">${esc(themeLabel(tmpl.theme))}</span></div>
              <p class="muted small">${App.t('career.projectLabel')}: ${esc(tmpl.project || '')}</p>
              <h3>${App.t('career.situation')}</h3><p>${esc(tmpl.situation || '')}</p>
              <h3>${App.t('career.task')}</h3><p>${esc(tmpl.task || '')}</p>
              <h3>${App.t('career.action')}</h3><p>${esc(tmpl.action || '')}</p>
              <h3>${App.t('career.result')}</h3><p>${esc(tmpl.result || '')}</p>
              <h3>${App.t('career.spokenViLabel')}</h3><div class="cr-spoken-preview" lang="vi">${esc(tmpl.spoken || '')}</div>
              <h3>${App.t('career.spokenEnLabel')}</h3><div class="cr-spoken-preview" lang="en">${esc(tmpl.spoken_en || '')}</div>
              ${(tmpl.adapt || []).length ? `<h3>${App.t('career.adaptTitle')}</h3>${list(tmpl.adapt, App.t('career.gapsTitle'))}` : ''}
              ${(tmpl.follow || []).length ? `<h3>${App.t('career.followUpTitle')}</h3>${list(tmpl.follow, App.t('career.noComment'))}` : ''}
              <div class="row cr-template-actions"><button type="button" class="btn primary" data-act="use-template">${App.t('career.useTemplate')}</button>
                ${App.speech.supported ? `<button type="button" class="btn mic-btn" data-act="practice-en">${App.t('career.practiceBtn')}</button>` : ''}</div>
              ${App.speech.supported ? '<div class="cr-speech-result" aria-live="polite"></div>' : ''}
            </section>${templateCatalog(templates, filtered)}<aside class="card"><h2>${App.t('career.behavioralTopics')}</h2><p class="muted small">${App.t('career.behavioralNote')}</p><div class="cr-theme-list">${THEMES.map(t => `<span class="badge${represented.has(t) ? ' ok' : ''}">${represented.has(t) ? '✓ ' : '○ '}${esc(themeLabel(t))}</span>`).join('')}</div>
              <h2>${App.t('career.savedStories')} (${stories.length})</h2>${stories.length ? stories.map(s => `<article class="cr-story"><h3>${esc(s.title || s.themes && s.themes[0] || App.t('career.starTitle'))}</h3><div class="chips">${(s.themes || []).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div><p class="muted">${esc((s.spoken || s.notes || '').slice(0, 240))}${(s.spoken || s.notes || '').length > 240 ? '…' : ''}</p><div class="row"><button class="btn sm" data-act="edit-story" data-id="${esc(s.id)}">${App.t('career.editBtn')}</button><button class="btn sm bad" data-act="delete-story" data-id="${esc(s.id)}">${App.t('career.deleteBtn')}</button></div></article>`).join('') : `<p class="muted">${App.t('career.noStories')}</p>`}</aside></div>`;
          return;
        }
        root.innerHTML = `<div class="page-head"><h1>${App.t('career.starPage')}</h1><p class="muted">${App.t('career.starSubtitle')}</p></div>${tabs}
          <div class="cr-layout"><section class="card"><h2>${draftStar ? App.t('career.editStory') : App.t('career.addStory')}</h2>
            <label class="cr-label" for="cr-notes">${App.t('career.notesLabel')}</label>
            <textarea class="textarea" id="cr-notes" rows="5" placeholder="${App.t('career.notesPlaceholder')}">${esc(draftStar ? draftStar.notes || '' : '')}</textarea>
            <label class="cr-label" for="cr-theme">${App.t('career.themeLabel')}</label><input class="input" id="cr-theme" list="cr-themes" value="${esc(draftStar ? (draftStar.themes || []).join(', ') : '')}" placeholder="${App.t('career.themePlaceholder')}">
            <datalist id="cr-themes">${THEMES.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
            <div class="cr-field"><label for="cr-lang">${App.t('career.langLabel')}</label><select id="cr-lang" class="select"><option value="vi"${!draftStar || draftStar.lang !== 'en' ? ' selected' : ''}>Tiếng Việt</option><option value="en"${draftStar && draftStar.lang === 'en' ? ' selected' : ''}>English</option></select></div>
            <div class="row"><button type="button" class="btn primary" data-act="generate-star">${App.t('career.generateStar')}</button><span class="cr-ai-status" aria-live="polite"></span></div>
            ${draftStar ? `<div class="cr-star-editor"><label class="cr-label" for="cr-title">${App.t('career.storyTitle')}</label><input id="cr-title" class="input" value="${esc(draftStar.title || '')}">
              <label class="cr-label" for="cr-s">${App.t('career.situation')}</label><textarea id="cr-s" class="textarea" rows="3">${esc(draftStar.situation || '')}</textarea>
              <label class="cr-label" for="cr-t">${App.t('career.task')}</label><textarea id="cr-t" class="textarea" rows="3">${esc(draftStar.task || '')}</textarea>
              <label class="cr-label" for="cr-a">${App.t('career.action')}</label><textarea id="cr-a" class="textarea" rows="4">${esc(draftStar.action || '')}</textarea>
              <label class="cr-label" for="cr-r">${App.t('career.result')}</label><textarea id="cr-r" class="textarea" rows="3">${esc(draftStar.result || '')}</textarea>
              <label class="cr-label" for="cr-spoken">${App.t('career.spoken')}</label><textarea id="cr-spoken" class="textarea" rows="6">${esc(draftStar.spoken || '')}</textarea>
              ${(draftStar.gaps || []).length ? `<div class="cr-warnings"><b>${App.t('career.gapsTitle')}</b>${list(draftStar.gaps)}</div>` : ''}
              ${(draftStar.follow_ups || []).length ? `<h3>${App.t('career.followUpTitle')}</h3>${list(draftStar.follow_ups)}</div>` : '</div>'}
              <div class="row"><button type="button" class="btn primary" data-act="save-star">${App.t('career.saveStar')}</button><button type="button" class="btn" data-act="cancel-star">${App.t('career.cancelStar')}</button></div>
              <section class="cr-practice"><h3>${App.t('career.practiceTitle')}</h3><div class="cr-spoken-preview" lang="${draftStar.lang === 'en' ? 'en' : 'vi'}">${esc(draftStar.spoken || App.t('career.spokenPending'))}</div>
                ${App.speech.supported ? `<button type="button" class="btn mic-btn" data-act="practice">${App.t('career.practiceBtn')}</button>` : `<p class="muted small">${App.t('career.speechUnsupported')}</p>`}<div class="cr-speech-result" aria-live="polite"></div></section>` : ''}
          </section><aside class="card">${templateCatalog(templates, filtered)}<h2>${App.t('career.behavioralTopics')}</h2><p class="muted small">${App.t('career.behavioralNote')}</p><div class="cr-theme-list">${THEMES.map(t => `<span class="badge${represented.has(t) ? ' ok' : ''}">${represented.has(t) ? '✓ ' : '○ '}${esc(themeLabel(t))}</span>`).join('')}</div>
            <h2>${App.t('career.savedStories')} (${stories.length})</h2>${stories.length ? stories.map(s => `<article class="cr-story"><h3>${esc(s.title || s.themes && s.themes[0] || App.t('career.starTitle'))}</h3><div class="chips">${(s.themes || []).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div><p class="muted">${esc((s.spoken || s.notes || '').slice(0, 240))}${(s.spoken || s.notes || '').length > 240 ? '…' : ''}</p><div class="row"><button class="btn sm" data-act="edit-story" data-id="${esc(s.id)}">${App.t('career.editBtn')}</button><button class="btn sm bad" data-act="delete-story" data-id="${esc(s.id)}">${App.t('career.deleteBtn')}</button></div></article>`).join('') : `<p class="muted">${App.t('career.noStories')}</p>`}</aside></div>`;
      }

      function renderCv() {
        let result = null;
        try { result = JSON.parse(readLocal(CV_RESULT_KEY) || 'null'); } catch (e) { result = null; }
        root.innerHTML = `<div class="page-head"><h1>${App.t('career.cvPage')}</h1><p class="muted">${App.t('career.cvSubtitle')}</p></div>${tabs}
          <section class="card"><label class="cr-label" for="cr-cv">${App.t('career.cvLabel')}</label><textarea class="textarea cr-cv-input" id="cr-cv" rows="16" placeholder="${App.t('career.cvPlaceholder')}">${esc(readLocal(CV_KEY))}</textarea>
          <label class="cr-label" for="cr-target">${App.t('career.targetLabel')}</label><textarea class="textarea" id="cr-target" rows="4" placeholder="${App.t('career.targetPlaceholder')}"></textarea>
          <div class="row"><button class="btn primary" data-act="review-cv">${App.t('career.reviewCv')}</button><span class="cr-ai-status" aria-live="polite"></span></div></section>${result ? renderCvResult(result) : ''}`;
      }

      function renderCvResult(r) {
        return `<section class="card cr-cv-result"><div class="row">${App.ui.scoreBadge(r.score)}<b>${esc(r.verdict || '')}</b></div>
          <div class="grid"><section><h3>${App.t('career.strengths')}</h3>${list(r.strengths, App.t('career.noComment'))}</section><section><h3>${App.t('career.missingKeywords')}</h3>${list(r.missing_keywords, App.t('career.noKeywords'))}
          ${(r.missing_keywords || []).length ? `<p class="muted small">${App.t('career.missingNote')}</p>` : ''}</section></div>
          <h3>${App.t('career.editSuggestions')}</h3>${r.issues && r.issues.length ? `<div class="cr-table-wrap"><table><thead><tr><th>${App.t('career.whereCol')}</th><th>${App.t('career.problemCol')}</th><th>${App.t('career.fixCol')}</th><th></th></tr></thead><tbody>${r.issues.map((x, i) => `<tr><td>${esc(x.where)}</td><td>${esc(x.problem)}</td><td>${esc(x.fix)}</td><td><button class="btn sm" data-act="copy-fix" data-index="${i}">${App.t('career.copyBtn')}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">${App.t('career.noIssues')}</p>`}
          <h3>${App.t('career.likelyQuestions')}</h3>${list(r.likely_questions, App.t('career.noQuestions'))}</section>`;
      }

      function matchQuestion(text) {
        const words = s => new Set((s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9+#.]{3,}/g) || []);
        const needle = words(text); let best = null, score = 0;
        App.lite('questions').forEach(q => {
          const tokens = words(q.q); let n = 0; needle.forEach(w => { if (tokens.has(w)) n++; });
          const ratio = n / Math.max(needle.size, 1);
          if (n >= 2 && ratio > score) { best = q; score = ratio; }
        });
        return best;
      }

      function renderLog() {
        const logs = visible('interviewLog').slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.updatedAt || 0) - (a.updatedAt || 0));
        const passed = logs.filter(x => x.result === 'passed').length;
        const companies = new Set(logs.map(x => x.company).filter(Boolean));
        const companiesList = window.COMPANIES || [];
        root.innerHTML = `<div class="page-head"><h1>${App.t('career.logPage')}</h1><p class="muted">${App.t('career.logSubtitle')}</p></div>${tabs}
          <div class="cr-stats"><div class="stat"><b>${logs.length}</b><span>${App.t('career.session')}</span></div><div class="stat"><b>${logs.length ? Math.round(passed * 100 / logs.length) : 0}%</b><span>${App.t('career.passRate')}</span></div><div class="stat"><b>${companies.size}</b><span>${App.t('career.companyCount')}</span></div></div>
          <form class="card cr-log-form"><h2>${App.t('career.logFormTitle')}</h2><div class="cr-form-grid"><div><label class="cr-label" for="cr-company">${App.t('career.company')}</label><input class="input" id="cr-company" name="company" list="cr-company-list" placeholder="${App.t('career.companyPlaceholder')}"><datalist id="cr-company-list">${companiesList.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></div>
          <div><label class="cr-label" for="cr-position">${App.t('career.position')}</label><input class="input" id="cr-position" name="position" placeholder="${App.t('career.positionPlaceholder')}"></div><div><label class="cr-label" for="cr-date">${App.t('career.date')}</label><input class="input" id="cr-date" name="date" type="date" value="${App.dayKey(Date.now())}" required></div>
          <div><label class="cr-label" for="cr-round">${App.t('career.round')}</label><select class="select" id="cr-round" name="round">${ROUNDS.map(x => `<option>${esc(x)}</option>`).join('')}</select></div><div><label class="cr-label" for="cr-result">${App.t('career.result')}</label><select class="select" id="cr-result" name="result"><option value="pending">${App.t('career.pending')}</option><option value="passed">${App.t('career.passed')}</option><option value="failed">${App.t('career.failed')}</option></select></div></div>
          <label class="cr-label" for="cr-questions">${App.t('career.questionsLabel')}</label><textarea class="textarea" id="cr-questions" name="questions" rows="5"></textarea>
          <label class="cr-label" for="cr-notes">${App.t('career.notesLog')}</label><textarea class="textarea" id="cr-log-notes" name="notes" rows="4"></textarea><button class="btn primary" type="submit">${App.t('career.saveLog')}</button></form>
          <div class="cr-log-list"><h2>${App.t('career.historyTitle', { n: logs.length })}</h2>${logs.length ? logs.map(x => `<article class="card cr-log-card"><div class="cr-log-head"><div><h3>${esc(x.company || App.t('career.noCompany'))} · ${esc(x.round || '')}</h3><p class="muted">${esc(x.date || '')}${x.position ? ' · ' + esc(x.position) : ''}</p></div><span class="badge ${x.result === 'passed' ? 'ok' : x.result === 'failed' ? 'bad' : 'warn'}">${esc(resultLabel(x.result))}</span></div>
          ${x.notes ? `<p>${esc(x.notes)}</p>` : ''}${(x.questions || []).length ? `<h4>${App.t('career.questionsMet')}</h4><ul>${x.questions.map(q => { const match = matchQuestion(q); return `<li>${esc(q)} ${match ? `<a href="#/bank/${esc(match.topic)}" class="cr-match">${App.t('career.similarQ', { q: esc(match.q.slice(0, 100)) })}</a>` : `<span class="badge warn">${App.t('career.notInBank')}</span>`}</li>`; }).join('')}</ul>` : ''}
          <button class="btn sm bad" data-act="delete-log" data-id="${esc(x.id)}">${App.t('career.deleteLog')}</button></article>`).join('') : `<p class="empty">${App.t('career.logEmpty')}</p>`}</div>
          <div class="row"><button class="btn" data-act="export-missing">${App.t('career.exportBtn')}</button><span class="muted small">${App.t('career.exportNote')}</span></div>`;
      }



      /* ============ Tìm việc (T3982) ============ */
      const LOC_OPTIONS = [
        { id: '', label: App.t('career.jobsLocation') + ' · Tất cả' },
        { id: 'Hà Nội', label: 'Hà Nội' },
        { id: 'HCM', label: 'HCM' },
        { id: 'Đà Nẵng', label: 'Đà Nẵng' },
        { id: 'Remote', label: 'Remote' },
      ];
      const LEVEL_OPTIONS = [
        { id: '', label: App.t('career.jobsLevel') + ' · Tất cả' },
        { id: 'Junior', label: 'Junior' },
        { id: 'Middle', label: 'Middle' },
        { id: 'Senior', label: 'Senior' },
        { id: 'Lead', label: 'Lead' },
      ];
      const JOB_STATUSES = [
        { id: 'watch', label: App.t('career.jobsStatusInterested'), cls: '' },
        { id: 'applied', label: App.t('career.jobsStatusApplied'), cls: 'accent' },
        { id: 'interview', label: App.t('career.jobsStatusInterview'), cls: 'warn' },
        { id: 'offer', label: App.t('career.jobsStatusOffer'), cls: 'ok' },
        { id: 'rejected', label: App.t('career.jobsStatusRejected'), cls: 'bad' },
      ];
      const jobStatusLabel = id => (JOB_STATUSES.find(s => s.id === id) || { label: id }).label;
      const jobStatusCls = id => (JOB_STATUSES.find(s => s.id === id) || { cls: '' }).cls;

      function enc(s) { return encodeURIComponent(String(s || '').trim()); }

      function searchUrls(q, loc) {
        const boards = [
          { name: App.t('career.jobsItviec'), url: 'https://itviec.com/it-jobs?keyword=' + enc(q) },
          { name: App.t('career.jobsTopcv'), url: 'https://www.topcv.vn/tim-viec-lam?q=' + enc(q) + '&l=' + enc(loc) },
          { name: App.t('career.jobsVietnamworks'), url: 'https://www.vietnamworks.com/search-job?keyword=' + enc(q) + '&location=' + enc(loc) },
          { name: App.t('career.jobsTopdev'), url: 'https://topdev.vn/tim-viec-lam?q=' + enc(q) },
          { name: App.t('career.jobsLinkedin'), url: 'https://www.linkedin.com/jobs/search/?keywords=' + enc(q) + '&location=' + enc(loc) },
        ];
        const remote = [
          { name: App.t('career.jobsWework'), url: 'https://weworkremotely.com/remote-jobs?term=' + enc(q) },
          { name: App.t('career.jobsRemoteok'), url: 'https://remoteok.com/remote-' + enc(q) + '-jobs' },
          { name: App.t('career.jobsAwesome'), url: 'https://github.com/luongvo/awesome-remote-job' },
        ];
        return { boards, remote };
      }

      function jobsList() { return App.store.data.jobs = App.store.data.jobs || []; }
      function visibleJobs() { return jobsList().filter(j => j && !j.deleted); }
      function findJob(id) { return jobsList().find(j => j && j.id === id); }
      function persistJobs() { App.store.save(); }

      function jobFormHtml() {
        const it = jEdit && jEdit.item;
        const opt = (list, cur) => list.map(s => `<option value="${esc(s.id)}"${s.id === (cur || '') ? ' selected' : ''}>${esc(s.label)}</option>`).join('');
        return `<form class="card cj-job-form" data-mode="${esc(jEdit.mode)}" data-id="${esc(it && it.id || '')}">
          <h2>${jEdit.mode === 'edit' ? App.t('career.jobsEdit') : App.t('career.jobsAdd')}</h2>
          <div class="cj-form-grid">
            <label class="cj-field"><span>${App.t('career.jobsCompany')}</span><input class="input" name="company" value="${esc(it && it.company || '')}" required maxlength="120"></label>
            <label class="cj-field"><span>${App.t('career.jobsPosition')}</span><input class="input" name="title" value="${esc(it && it.title || '')}" required maxlength="200"></label>
            <label class="cj-field"><span>${App.t('career.jobsLink')}</span><input class="input" name="url" type="url" value="${esc(it && it.url || '')}" placeholder="${App.t('career.jobsLinkPlaceholder')}"></label>
            <label class="cj-field"><span>${App.t('career.jobsSalary')}</span><input class="input" name="salary" value="${esc(it && it.salary || '')}" maxlength="80"></label>
            <label class="cj-field"><span>${App.t('career.jobsDeadline')}</span><input class="input" name="deadline" type="date" value="${esc(it && it.deadline || '')}"></label>
            <label class="cj-field"><span>${App.t('career.jobsStatus')}</span><select class="select" name="status">${opt(JOB_STATUSES, it && it.status)}</select></label>
          </div>
          <label class="cj-field"><span>${App.t('career.jobsNotes')}</span><textarea class="textarea" name="notes" rows="3">${esc(it && it.notes || '')}</textarea></label>
          <div class="row"><button type="submit" class="btn primary">${App.t('career.jobsSave')}</button><button type="button" class="btn" data-act="cj-cancel">${App.t('career.jobsCancel')}</button></div>
        </form>`;
      }

      function jobCard(j) {
        const url = String(j.url || '').trim();
        const meta = jobStatusCls(j.status);
        const openNew = url ? ' · <a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + App.t('career.jobsOpenNew') + '</a>' : '';
        return `<article class="card cj-job-card" data-id="${esc(j.id)}">
          <header class="cj-job-head">
            <div>
              <h3>${url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' : ''}${esc(j.title || App.t('career.jobsNew'))}${url ? '</a>' : ''}</h3>
              <p class="muted">${esc(j.company || '')}${openNew}</p>
            </div>
            <span class="badge ${meta}">${esc(jobStatusLabel(j.status))}</span>
          </header>
          <div class="cj-job-meta chips">
            ${j.level ? '<span class="badge accent">' + esc(j.level) + '</span>' : ''}
            ${j.salary ? '<span class="badge ok">💰 ' + esc(j.salary) + '</span>' : ''}
            ${j.deadline ? '<span class="badge">🗓 ' + esc(j.deadline) + '</span>' : ''}
          </div>
          ${j.notes ? '<p>' + esc(j.notes) + '</p>' : ''}
          <div class="cj-job-actions row">
            <button type="button" class="btn sm primary" data-act="cj-analyze" data-id="${esc(j.id)}">${App.t('career.jobsAnalyzeJd')}</button>
            <button type="button" class="btn sm" data-act="cj-log" data-id="${esc(j.id)}">${App.t('career.jobsLogInterview')}</button>
            <button type="button" class="btn sm" data-act="cj-edit" data-id="${esc(j.id)}">${App.t('career.jobsEdit')}</button>
            <button type="button" class="btn sm bad" data-act="cj-delete" data-id="${esc(j.id)}">${App.t('career.jobsDelete')}</button>
          </div>
        </article>`;
      }

      function renderJobs() {
        const saved = visibleJobs();
        const urls = searchUrls(jKeyword, jLocation);
        root.innerHTML = `<div class="page-head"><h1>${App.t('career.jobsPage')}</h1><p class="muted">${App.t('career.jobsSubtitle')}</p></div>${tabs}
          <section class="card cj-search">
            <h2>${App.t('career.jobsSearchTab')}</h2>
            <form class="cj-search-form">
              <div class="cj-form-grid">
                <label class="cj-field"><span>${App.t('career.jobsKeyword')}</span><input class="input" name="q" value="${esc(jKeyword)}" placeholder="${App.t('career.jobsKeywordPlaceholder')}"></label>
                <label class="cj-field"><span>${App.t('career.jobsLocation')}</span><select class="select" name="loc">${LOC_OPTIONS.map(o => `<option value="${esc(o.id)}"${o.id === jLocation ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>
                <label class="cj-field"><span>${App.t('career.jobsLevel')}</span><select class="select" name="lvl">${LEVEL_OPTIONS.map(o => `<option value="${esc(o.id)}"${o.id === jLevel ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>
              </div>
              <div class="row"><button type="submit" class="btn primary">${App.t('career.jobsSearch')}</button><kbd>Enter</kbd></div>
            </form>
            ${jSearched ? `<div class="cj-results card"><h3>${App.t('career.jobsResults')}</h3>
              <div class="cj-board-group"><h4>${App.t('career.jobsItviec')}, ${App.t('career.jobsTopcv')}, ${App.t('career.jobsVietnamworks')}, ${App.t('career.jobsTopdev')}, ${App.t('career.jobsLinkedin')}</h4><div class="cj-links">${urls.boards.map(b => `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer" class="btn sm">${esc(b.name)} ↗</a>`).join('')}</div></div>
              <div class="cj-board-group"><h4>${App.t('career.jobsRemoteGroup')}</h4><div class="cj-links">${urls.remote.map(b => `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer" class="btn sm">${esc(b.name)} ↗</a>`).join('')}</div></div>
            </div>` : ''}
          </section>
          <section class="card cj-saved">
            <h2>${App.t('career.jobsSaved')}</h2>
            ${jEdit ? jobFormHtml() : `<div class="row"><button type="button" class="btn primary" data-act="cj-add">＋ ${App.t('career.jobsAdd')}</button></div>`}
            <div class="cj-list">${saved.length ? saved.map(jobCard).join('') : `<p class="empty">${App.t('career.jobsNoSaved')}</p>`}</div>
          </section>`;
      }

      function openAddJob() { jEdit = { mode: 'add', item: { status: 'watch' } }; renderJobs(); }
      function openEditJob(id) { const j = findJob(id); if (j) { jEdit = { mode: 'edit', item: Object.assign({}, j) }; renderJobs(); } }
      function saveJob() {
        const form = root.querySelector('.cj-job-form');
        if (!form) return;
        const f = new FormData(form);
        const get = k => String(f.get(k) || '').trim();
        if (!get('company') || !get('title')) return;
        const now = Date.now();
        const base = jEdit && jEdit.mode === 'edit' ? findJob(jEdit.item.id) : null;
        const item = base || { id: 'job-' + uid(), updatedAt: now };
        item.company = get('company').slice(0, 120);
        item.title = get('title').slice(0, 200);
        item.url = get('url');
        item.salary = get('salary').slice(0, 80);
        item.deadline = get('deadline');
        item.status = get('status') || 'watch';
        item.notes = get('notes');
        item.updatedAt = now;
        if (!base) jobsList().push(item);
        persistJobs(); jEdit = null; renderJobs();
      }
      function deleteJob(id) {
        const j = findJob(id);
        if (!j) return;
        if (!confirm(App.t('career.jobsDeleteConfirm', { title: j.title || '' }))) return;
        j.deleted = true; j.updatedAt = Date.now(); persistJobs(); renderJobs();
      }

function renderOffer(root, cmpOffers, setCmpOffers, tabs) {
  const paint = () => {
    const el = root.querySelector('#cr-breakdown');
    if (!el) return;
    const r = calcGrossToNet(Number(root.querySelector('#cr-gross')?.value || 0), {
      dependents: Number(root.querySelector('#cr-dependents')?.value || 0),
      region: Number(root.querySelector('#cr-region')?.value || 1),
      months: Number(root.querySelector('#cr-months')?.value || 12),
      has13: root.querySelector('#cr-has13')?.checked,
      bonus: Number(root.querySelector('#cr-bonus')?.value || 0),
      allowance: Number(root.querySelector('#cr-allowance')?.value || 0),
    });
    const rows = [
      [App.t('career.resultGross'), fmtMoney(r.gross)],
      [App.t('career.bhxh') + ' / ' + App.t('career.bhyt') + ' / ' + App.t('career.bhtn'), '− ' + fmtMoney(r.insurance) + ' (' + fmtMoney(r.insured) + ' × 10.5%)'],
      [App.t('career.giamTruBanThan'), '− ' + fmtMoney(VN_TAX.personalDeduction)],
      [App.t('career.giamTruPhuThuoc'), '− ' + fmtMoney(Number(root.querySelector('#cr-dependents')?.value || 0) * VN_TAX.dependentDeduction)],
      [App.t('career.tncn'), '− ' + fmtMoney(r.pit)],
      [App.t('career.resultNet'), '= ' + fmtMoney(r.net)],
    ];
    el.innerHTML = '<table><thead><tr><th>' + App.t('career.breakdownTitle') + '</th><th>Giá trị</th></tr></thead><tbody>' +
      rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('') +
      `</tbody><tfoot><tr><td>${App.t('career.resultAnnual')}</td><td>${esc(fmtMoney(r.annual))} / năm</td></tr></tfoot></table>
      <p class="muted small">${App.t('career.offerCalcNote')}</p>`;
  };

  const renderCompare = () => {
    const el = root.querySelector('#cr-compare-body');
    if (!el) return;
    if (!cmpOffers.length) { el.innerHTML = '<p class="muted">' + App.t('career.offerEmpty') + '</p>'; return; }
    const rows = cmpOffers.map((o, i) => {
      const r = calcGrossToNet(o.gross, { dependents: o.dependents, region: o.region, months: o.months, has13: o.has13, bonus: o.bonus, allowance: o.allowance });
      return { i, name: o.name, gross: o.gross, net: r.net, annual: r.annual, score: o.score || 0 };
    });
    el.innerHTML = `<div class="cr-table-wrap"><table><thead><tr><th>${App.t('career.offerName')}</th><th>${App.t('career.resultGross')}</th><th>${App.t('career.resultNet')}</th><th>${App.t('career.resultAnnual')}</th><th>${App.t('career.totalScore')}</th><th></th></tr></thead><tbody>` +
      rows.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(fmtMoney(r.gross))}</td><td>${esc(fmtMoney(r.net))}</td><td>${esc(fmtMoney(r.annual))}</td><td>${esc(String(r.score || ''))}</td><td><button class="btn sm bad" data-act="remove-offer" data-idx="${r.i}">${App.t('career.removeOffer')}</button></td></tr>`).join('') +
      '</tbody></table></div>';
  };

  const addOffer = () => {
    const name = root.querySelector('#cr-offer-name')?.value?.trim() || 'Offer ' + (cmpOffers.length + 1);
    const gross = Number(root.querySelector('#cr-offer-gross')?.value || 0);
    if (!gross) return;
    cmpOffers.push({
      name, gross,
      dependents: Number(root.querySelector('#cr-offer-dep')?.value || 0),
      region: Number(root.querySelector('#cr-offer-region')?.value || 1),
      months: Number(root.querySelector('#cr-offer-months')?.value || 12),
      has13: root.querySelector('#cr-offer-13')?.checked,
      bonus: Number(root.querySelector('#cr-offer-bonus')?.value || 0),
      allowance: Number(root.querySelector('#cr-offer-allow')?.value || 0),
      score: Number(root.querySelector('#cr-offer-score')?.value || 0),
    });
    setCmpOffers([...cmpOffers]);
    renderCompare();
  };

  root.innerHTML = `<div class="page-head"><h1>${App.t('career.offerPage')}</h1><p class="muted">${App.t('career.offerSubtitle')}</p></div>${tabs}
    <div class="cr-offer">
      <section class="card cr-calc">
        <h2>${App.t('career.offerCalcTitle')}</h2>
        <div class="cr-form-grid">
          <div><label class="cr-label" for="cr-gross">${App.t('career.grossLabel')}</label><input class="input" id="cr-gross" type="number" min="0" step="100000" value="30000000"></div>
          <div><label class="cr-label" for="cr-dependents">${App.t('career.dependentsLabel')}</label><input class="input" id="cr-dependents" type="number" min="0" step="1" value="0"></div>
          <div><label class="cr-label" for="cr-region">${App.t('career.regionLabel')}</label><select class="select" id="cr-region">${REGIONS.map(r => `<option value="${r.id}"${r.id === 1 ? ' selected' : ''}>${r.label}</option>`).join('')}</select></div>
          <div><label class="cr-label" for="cr-months">${App.t('career.monthsLabel')}</label><input class="input" id="cr-months" type="number" min="1" max="24" step="1" value="12"></div>
        </div>
        <div class="row"><label class="cr-check"><input type="checkbox" id="cr-has13" checked> ${App.t('career.month13Label')}</label>
          <div><label class="cr-label" for="cr-bonus">${App.t('career.bonusLabel')}</label><input class="input" id="cr-bonus" type="number" min="0" step="100000" value="0"></div>
          <div><label class="cr-label" for="cr-allowance">${App.t('career.allowanceLabel')}</label><input class="input" id="cr-allowance" type="number" min="0" step="100000" value="0"></div></div>
        <div class="row"><button type="button" class="btn primary" data-act="calc-gn">${App.t('career.calcGrossToNet')}</button>
          <button type="button" class="btn" data-act="calc-ng">${App.t('career.calcNetToGross')}</button></div>
        <div class="cr-ai-status" aria-live="polite"></div>
      </section>
      <section class="card cr-breakdown" id="cr-breakdown">${App.t('career.breakdownTitle')}</section>
    </div>
    <section class="card cr-compare">
      <h2>${App.t('career.compareTitle')}</h2>
      <div class="cr-offer-form">
        <div class="cr-form-grid">
          <div><label class="cr-label" for="cr-offer-name">${App.t('career.offerName')}</label><input class="input" id="cr-offer-name" placeholder="Company A"></div>
          <div><label class="cr-label" for="cr-offer-gross">${App.t('career.baseSalary')}</label><input class="input" id="cr-offer-gross" type="number" min="0" step="100000" value="30000000"></div>
          <div><label class="cr-label" for="cr-offer-dep">${App.t('career.dependentsLabel')}</label><input class="input" id="cr-offer-dep" type="number" min="0" step="1" value="0"></div>
          <div><label class="cr-label" for="cr-offer-region">${App.t('career.regionLabel')}</label><select class="select" id="cr-offer-region">${REGIONS.map(r => `<option value="${r.id}"${r.id === 1 ? ' selected' : ''}>${r.label}</option>`).join('')}</select></div>
          <div><label class="cr-label" for="cr-offer-months">${App.t('career.monthsLabel')}</label><input class="input" id="cr-offer-months" type="number" min="1" max="24" step="1" value="12"></div>
          <div><label class="cr-label" for="cr-offer-score">${App.t('career.totalScore')}</label><input class="input" id="cr-offer-score" type="number" min="0" step="1" placeholder="0"></div>
        </div>
        <div class="row"><label class="cr-check"><input type="checkbox" id="cr-offer-13" checked> ${App.t('career.month13')}</label>
          <div style="flex:1;min-width:180px"><label class="cr-label" for="cr-offer-bonus">${App.t('career.annualBonus')}</label><input class="input" id="cr-offer-bonus" type="number" min="0" step="100000" value="0"></div>
          <div style="flex:1;min-width:180px"><label class="cr-label" for="cr-offer-allow">${App.t('career.monthlyAllowance')}</label><input class="input" id="cr-offer-allow" type="number" min="0" step="100000" value="0"></div>
        </div>
        <div class="row"><button type="button" class="btn primary" data-act="add-offer">${App.t('career.addOffer')}</button></div>
      </div>
      <div id="cr-compare-body"></div>
    </section>
    <section class="card cr-checklist">
      <h2>${App.t('career.checklistTitle')}</h2>
      <ol class="cr-neg-checklist">${[1,2,3,4,5,6,7,8,9,10].map(n => `<li><label><input type="checkbox" data-act="checklist" data-n="${n}"> <span>${App.t('career.checklistItem' + n)}</span></label></li>`).join('')}</ol>
      <p class="muted small">${App.t('career.saveComparison')}</p>
    </section>`;
  paint();
  renderCompare();

  const calcNetToGross = () => {
    const target = Number(root.querySelector('#cr-gross')?.value);
    if (!target) return;
    const gross = calcNetToGross(target, {
      dependents: Number(root.querySelector('#cr-dependents')?.value || 0),
      region: Number(root.querySelector('#cr-region')?.value || 1),
      months: Number(root.querySelector('#cr-months')?.value || 12),
      has13: root.querySelector('#cr-has13')?.checked,
      bonus: Number(root.querySelector('#cr-bonus')?.value || 0),
      allowance: Number(root.querySelector('#cr-allowance')?.value || 0),
    });
    root.querySelector('#cr-gross').value = gross;
    paint();
  };

  return { paint, renderCompare, addOffer, calcNetToGross };
}

      async function generateStar(button) {
        const notes = root.querySelector('#cr-notes').value.trim();
        if (notes.length < 80) { root.querySelector('.cr-ai-status').textContent = App.t('career.noteTooShort'); return; }
        if (busy) return;
        busy = true; button.disabled = true;
        root.querySelector('.cr-ai-status').innerHTML = '<span class="ai-loading">' + App.t('career.writingStar') + '</span>';
        try {
          const themes = root.querySelector('#cr-theme').value.split(',').map(x => x.trim()).filter(Boolean);
          const r = await App.ai.coach.star({ situation: notes, theme: themes[0], lang: root.querySelector('#cr-lang').value });
          draftStar = { ...r, notes, themes: themes.length ? themes : (r.themes || []), lang: root.querySelector('#cr-lang').value };
          renderStar();
        } catch (e) { root.querySelector('.cr-ai-status').innerHTML = App.ui.error(e); }
        finally { busy = false; }
      }

      async function reviewCv(button) {
        const cv = root.querySelector('#cr-cv').value.trim();
        writeLocal(CV_KEY, cv);
        if (cv.length < 300) { root.querySelector('.cr-ai-status').textContent = App.t('career.cvTooShort'); return; }
        if (busy) return;
        busy = true; button.disabled = true;
        root.querySelector('.cr-ai-status').innerHTML = '<span class="ai-loading">' + App.t('career.reviewingCv') + '</span>';
        try {
          const r = await App.ai.coach.cv({ cv, target: root.querySelector('#cr-target').value.trim() || undefined });
          writeLocal(CV_RESULT_KEY, JSON.stringify(r));
          const old = root.querySelector('.cr-cv-result'); if (old) old.remove();
          root.querySelector('.cr-ai-status').textContent = '';
          root.insertAdjacentHTML('beforeend', renderCvResult(r));
        } catch (e) { root.querySelector('.cr-ai-status').innerHTML = App.ui.error(e); }
        finally { busy = false; button.disabled = false; }
      }

      function onClick(e) {
        const act = e.target.closest('[data-act]'); if (!act) return;
        if (tab === 'offer' && offer) {
          switch (act.dataset.act) {
            case 'calc-gn': offer.paint(); break;
            case 'calc-ng': offer.calcNetToGross(); break;
            case 'add-offer': offer.addOffer(); break;
            case 'remove-offer': {
              const i = Number(act.dataset.idx);
              const next = cmpOffers.filter((_, j) => j !== i);
              cmpOffers = next;
              offer.renderCompare();
              break;
            }
          }
          return;
        }
        switch (act.dataset.act) {
          case 'generate-star': generateStar(act); break;
          case 'save-star': {
            if (!draftStar) return;
            const s = { ...draftStar, title: root.querySelector('#cr-title').value.trim(), situation: root.querySelector('#cr-s').value, task: root.querySelector('#cr-t').value, action: root.querySelector('#cr-a').value, result: root.querySelector('#cr-r').value, spoken: root.querySelector('#cr-spoken').value, updatedAt: Date.now() };
            if (!s.id) { s.id = uid(); (App.store.data.stories = App.store.data.stories || []).push(s); }
            else { const i = (App.store.data.stories || []).findIndex(x => x.id === s.id); if (i >= 0) App.store.data.stories[i] = s; else App.store.data.stories.push(s); }
            saveStore(); draftStar = null; renderStar(); break;
          }
          case 'cancel-star': draftStar = null; renderStar(); break;
          case 'edit-story': { const s = visible('stories').find(x => x.id === act.dataset.id); if (s) { draftStar = { ...s }; renderStar(); } break; }
          case 'delete-story': { const s = (App.store.data.stories || []).find(x => x.id === act.dataset.id); if (s) { s.deleted = true; s.updatedAt = Date.now(); saveStore(); renderStar(); } break; }
          case 'review-cv': reviewCv(act); break;
          case 'copy-fix': {
            let r; try { r = JSON.parse(readLocal(CV_RESULT_KEY)); } catch (err) { r = null; }
            const fix = r && r.issues && r.issues[Number(act.dataset.index)] && r.issues[Number(act.dataset.index)].fix;
            if (fix && navigator.clipboard) navigator.clipboard.writeText(fix).then(() => { act.textContent = App.t('career.copyDone'); }).catch(() => { act.textContent = App.t('career.copyFailed'); });
            break;
          }
          case 'tmpl-theme': { tmplFilter = { theme: act.dataset.val, level: tmplFilter.level }; renderStar(); break; }
          case 'tmpl-level': { tmplFilter = { theme: tmplFilter.theme, level: act.dataset.val }; renderStar(); break; }
          case 'view-template': { tmpl = (window.STAR_STORIES || []).find(t => t.id === act.dataset.id); if (tmpl) renderStar(); break; }
          case 'back-templates': { tmpl = null; renderStar(); break; }
          case 'use-template': {
            if (!tmpl) return;
            const themes = [tmpl.theme];
            draftStar = { title: tmpl.title, notes: '', themes, lang: 'vi', situation: tmpl.situation, task: tmpl.task, action: tmpl.action, result: tmpl.result, spoken: tmpl.spoken, adapt: tmpl.adapt || [], follow_ups: tmpl.follow || [] };
            tmpl = null; renderStar();
            const editor = root.querySelector('.cr-star-editor');
            if (editor) editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
            break;
          }
          case 'practice-en': {
            if (speech) { const metrics = speech.stop(); speech = null; act.classList.remove('recording'); act.textContent = App.t('career.practiceBtn'); const out = root.querySelector('.cr-speech-result'); if (out && metrics) out.innerHTML = App.ui.speechStats(metrics) + `<p class="muted small">${App.t('career.speechHint', { detail: App.t(metrics.seconds < 90 ? 'career.speechShort' : metrics.seconds > 150 ? 'career.speechLong' : 'career.okLength') })}</p>`; return; }
            act.classList.add('recording'); act.textContent = App.t('career.stopPractice');
            speech = App.speech.start({ lang: 'en', onText(final, interim) { const out = root.querySelector('.cr-speech-result'); if (out) out.textContent = (final || '') + (interim ? ' ' + interim : ''); }, onError(msg) { const out = root.querySelector('.cr-speech-result'); if (out) out.textContent = msg; } });
            break;
          }
          case 'practice': {
            if (speech) {
              const metrics = speech.stop(); speech = null; act.classList.remove('recording'); act.textContent = App.t('career.practiceBtn');
              const out = root.querySelector('.cr-speech-result');
              if (out && metrics) out.innerHTML = App.ui.speechStats(metrics) + `<p class="muted small">${App.t('career.speechHint', { detail: App.t(metrics.seconds < 90 ? 'career.speechShort' : metrics.seconds > 150 ? 'career.speechLong' : 'career.okLength') })}</p>`;
              return;
            }
            act.classList.add('recording'); act.textContent = App.t('career.stopPractice');
            speech = App.speech.start({ lang: draftStar && draftStar.lang === 'en' ? 'en' : 'vi', onText(final, interim) { const out = root.querySelector('.cr-speech-result'); if (out) out.textContent = (final || '') + (interim ? ' ' + interim : ''); }, onError(msg) { const out = root.querySelector('.cr-speech-result'); if (out) out.textContent = msg; } });
            break;
          }
          case 'delete-log': { const x = (App.store.data.interviewLog || []).find(v => v.id === act.dataset.id); if (x) { x.deleted = true; x.updatedAt = Date.now(); saveStore(); renderLog(); } break; }
          case 'export-missing': {
            const missing = visible('interviewLog').flatMap(x => x.questions || []).filter(q => !matchQuestion(q));
            const unique = [...new Set(missing)];
            if (!unique.length) { act.insertAdjacentHTML('afterend', '<span class="muted small">' + App.t('career.noNewQuestions') + '</span>'); return; }
            const a = document.createElement('a'); const url = URL.createObjectURL(new Blob([unique.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }));
            a.href = url; a.download = 'cau-hoi-chua-co-' + App.dayKey(Date.now()) + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); break;
          }
          case 'cj-add': openAddJob(); break;
          case 'cj-cancel': jEdit = null; renderJobs(); break;
          case 'cj-analyze': App.navigate('#/jd'); break;
          case 'cj-log': App.navigate('#/career/log'); break;
          case 'cj-edit': openEditJob(act.dataset.id); break;
          case 'cj-delete': deleteJob(act.dataset.id); break;
        }
      }
      function onSubmit(e) {
        if (e.target.matches('.cj-search-form')) { e.preventDefault(); const f = new FormData(e.target); const get = k => String(f.get(k) || '').trim(); jKeyword = get('q') || 'Java'; jLocation = get('loc'); jLevel = get('lvl'); jSearched = true; renderJobs(); return; }
        if (e.target.matches('.cj-job-form')) { e.preventDefault(); saveJob(); return; }
        if (!e.target.matches('.cr-log-form')) return;
        e.preventDefault(); const f = new FormData(e.target);
        const entry = { id: uid(), updatedAt: Date.now(), company: String(f.get('company') || '').trim(), position: String(f.get('position') || '').trim(), date: String(f.get('date') || ''), round: String(f.get('round') || ''), result: String(f.get('result') || 'pending'), questions: String(f.get('questions') || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean), notes: String(f.get('notes') || '').trim() };
        (App.store.data.interviewLog = App.store.data.interviewLog || []).push(entry); saveStore(); renderLog();
      }
      function onInput(e) {
        if (e.target.matches('#cr-cv')) writeLocal(CV_KEY, e.target.value);
        if (tab === 'offer' && e.target.matches('#cr-gross, #cr-dependents, #cr-region, #cr-months, #cr-has13, #cr-bonus, #cr-allowance') && offer) offer.paint();
      }
      /** Offer tab dispatcher (IR-14a): draws the calculator, compare table and checklist. */
      function render() {
        if (tab === 'cv') renderCv();
        else if (tab === 'log') renderLog();
        else if (tab === 'offer') startOffer();
        else if (tab === 'jobs') renderJobs();
        else renderStar();
      }
      render();
      root.addEventListener('click', onClick); root.addEventListener('submit', onSubmit); root.addEventListener('input', onInput);
      return () => { if (speech) speech.stop(); root.removeEventListener('click', onClick); root.removeEventListener('submit', onSubmit); root.removeEventListener('input', onInput); };
    },
  });
})();
