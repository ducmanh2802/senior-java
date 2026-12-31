/* View "dashboard" (#/) — one primary "Hôm nay" card (source by priority: job prep → #/assess plan → JD plan → SRS + core set),
   onboarding for new users, compact stats, shortcuts, collapsible details. Reads only the light index, see docs/PERFORMANCE.md. */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'dash.title': 'Tổng quan',
      'dash.reviewAll': 'Ôn tập hôm nay: {n} mục đến hạn',
      'dash.newQs': 'Có {n} câu hỏi mới trong 14 ngày qua',
      'dash.morning': 'Chào buổi sáng', 'dash.afternoon': 'Chào buổi chiều', 'dash.evening': 'Chào buổi tối',
      'dash.daysLeft': 'Còn {n} ngày tới buổi phỏng vấn',
      'dash.daysLeftAt': 'Còn {n} ngày tới buổi phỏng vấn {company}',
      'dash.today': 'Phỏng vấn hôm nay — bạn đã sẵn sàng! 💪',
      'dash.passed': 'Buổi phỏng vấn đã qua. Đặt mục tiêu mới nhé.',
      'dash.perDay': 'Mỗi ngày cần thuộc thêm ~{n} câu trong các chủ đề trọng tâm.',
      'dash.setDate': 'Bạn phỏng vấn ngày nào?',
      'dash.setDateHint': 'Đặt ngày để có đếm ngược và số câu cần ôn mỗi ngày.',
      'dash.date': 'Ngày phỏng vấn',
      'dash.company': 'Công ty (không bắt buộc)',
      'dash.save': 'Đặt mục tiêu',
      'dash.edit': 'Sửa',
      'dash.clear': 'Xoá',
      'dash.ready': 'sẵn sàng',
      'dash.more.plan': 'Kế hoạch phỏng vấn',
      'dash.more.topics': 'Tất cả chủ đề',
      'dash.more.history': 'Lịch sử',
      'dash.readyAria': 'Mức sẵn sàng phỏng vấn {p}%',
      'dash.tier0': 'Khởi động', 'dash.tier1': 'Đang tăng tốc', 'dash.tier2': 'Vững Middle',
      'dash.tier3': 'Sẵn sàng Senior', 'dash.tier4': 'Offer-ready 🏆',
      'dash.nextTier': 'Thuộc thêm {n} câu để lên “{tier}”',
      'dash.streak': 'ngày đạt mục tiêu liên tục',
      'dash.streakZero': 'Bắt đầu chuỗi hôm nay',
      'dash.freezeNote': 'Đã dùng {n} thẻ đóng băng — chuỗi được giữ',
      'dash.freezeClose': 'Đóng thông báo',
      'dash.minutes': 'phút hôm nay',
      'dash.goal': 'mục tiêu {n}',
      'dash.known': 'câu đã thuộc',
      'dash.knownToday': '+{n} hôm nay',
      'dash.missionTitle': 'Nhiệm vụ hôm nay',
      'dash.missionDone': 'Đạt mục tiêu hôm nay! 🔥 Chuỗi {n} ngày',
      'dash.xpToday': '{x}/{g} XP hôm nay', 'dash.xpAria': 'XP hôm nay: {x} trên mục tiêu {g}', 'dash.level': 'Lv {n}', 'dash.streakDays': 'Chuỗi {n} ngày',
      'dash.xpHint': '+{n} XP', 'dash.xpHintTitle': 'XP ước tính; học ngoài Trận tối được tối đa {cap} XP mỗi ngày',
      'dash.play': 'Trận tối', 'dash.playNew': 'Chưa chơi hôm nay', 'dash.playPart': 'Đang dở phần {n}/3', 'dash.playDone': 'Đã xong hôm nay',
      'dash.playDue': '{n} bài học đến hạn',
      'dash.welcome': 'Bạn đang ở cấp {n} với {x} XP từ quá trình học trước', 'dash.stTodayMin': 'hôm nay {n} phút',
      'dash.missionProgress': '{done}/{total} · ≈ {m} phút',
      'dash.changePlan': 'Đổi',
      'dash.changePlanAria': 'Đổi kế hoạch hôm nay',
      'dash.emptyPlan': 'Chưa có dữ liệu để lập kế hoạch.',
      'dash.start': 'Bắt đầu',
      'dash.doneAria': 'Đánh dấu đã xong: {title}',
      'dash.cgTitle': 'Mục tiêu sự nghiệp', 'dash.cgSet': 'Đặt mục tiêu: vị trí bạn muốn và mức thu nhập (USD/giờ) nhắm tới.',
      'dash.cgRole': 'Vị trí mục tiêu (vd: Senior Java Backend, remote)', 'dash.cgNow': 'Rate hiện tại (USD/giờ)', 'dash.cgTarget': 'Rate mục tiêu (USD/giờ)',
      'dash.cgProgress': 'Đang ở ${now}/giờ · còn ${gap}/giờ nữa', 'dash.cgReached': 'Đã đạt mục tiêu ${target}/giờ 🎉 Đặt mục tiêu cao hơn?',
      'dash.cgMonthly': '≈ ${m}/tháng nếu bill 100 giờ', 'dash.cgPlan': 'Lộ trình: kỹ năng, tiếng Anh, tìm khách',
      'dash.secTitle': 'Hôm nay theo từng mảng',
      'dash.secLearn': 'Học', 'dash.secPractice': 'Luyện', 'dash.secInterview': 'Phỏng vấn', 'dash.secCareer': 'Sự nghiệp',
      'dash.secDue': '{n} câu đến hạn ôn', 'dash.secDueNone': 'Không có câu đến hạn', 'dash.secLesson': 'Bài tiếp theo: {t}',
      'dash.secAlgo': 'Bài gợi ý: {t}', 'dash.secQuiz': '{n} lượt trắc nghiệm 7 ngày qua', 'dash.secAlgoNone': 'Làm một đề trắc nghiệm',
      'dash.secMock': '{n} buổi phỏng vấn thử đã làm', 'dash.secSpeak': 'Luyện nói tiếng Anh 10 phút',
      'dash.secJobs': '{n} việc đang theo dõi · {a} đã nộp', 'dash.secJobsNone': 'Xem tin tuyển dụng hôm nay',
      'dash.secRemote': 'Freelance & remote: Upwork, tìm khách, giá',
      'dash.duration': '{n}′',
      'dash.pomoStart': '▶ 25 phút tập trung', 'dash.pomoPause': '⏸ Tạm dừng', 'dash.pomoResume': '▶ Tiếp tục',
      'dash.pomoReset': 'Đặt lại Pomodoro',
      'dash.pomoDone': 'Hết 25 phút — nghỉ 5 phút nhé!',
      'dash.itemReview': 'Ôn câu đến hạn', 'dash.itemReviewSub': '{n} câu cần nhắc lại hôm nay',
      'dash.itemLesson': 'Bài học tiếp theo', 'dash.itemAlgo': 'Một bài thuật toán',
      'dash.itemSpeak': 'Nói tiếng Anh 10 phút', 'dash.itemSd': 'Một đề system design',
      'dash.itemMock': 'Phỏng vấn thử', 'dash.weekend': 'Cuối tuần',
      'dash.quickTitle': 'Luyện nhanh',
      'dash.qDue': 'Ôn đến hạn', 'dash.qDueSub': '{n} câu', 'dash.qDueNone': 'Không có câu đến hạn',
      'dash.qInterview': 'Phỏng vấn AI', 'dash.qInterviewSub': 'Giọng nói, có chấm điểm',
      'dash.qSdlc': 'Mô phỏng SDLC', 'dash.qSdlcSub': 'Từ requirement tới sự cố',
      'dash.qRoadmap': 'Lộ trình', 'dash.qRoadmapSub': 'Tuần {n}/{total}', 'dash.qRoadmapStart': 'Chưa bắt đầu',
      'dash.weekTitle': '14 ngày gần nhất',
      'dash.dayAria': '{day}: {n} hoạt động',
      'dash.weakTitle': 'Lỗ hổng cần lấp',
      'dash.weakItem': '{known}/{total} đã thuộc',
      'dash.weakNone': 'Chưa có dữ liệu. Tự chấm vài câu trong ngân hàng để thấy điểm yếu.',
      'dash.itemCore': 'Câu lõi mới hôm nay', 'dash.itemCoreSub': '{n} câu · {topics}',
      'dash.coreTitle': '⭐ Bộ câu lõi', 'dash.coreProgress': '{known}/{total} đã thuộc',
      'dash.coreDue': '{n} câu lõi đến hạn ôn hôm nay', 'dash.coreDueNone': 'Không có câu lõi đến hạn',
      'dash.coreLeft': 'Còn {n} câu lõi chưa học', 'dash.corePerDay': 'Câu mới/ngày',
      'dash.coreAllSeen': 'Bạn đã học hết bộ câu lõi — giờ tập trung ôn đến hạn và câu "Chưa biết".',
      'dash.coreOpen': 'Mở bộ câu lõi',
      'dash.more.week': 'Báo cáo tuần này',
      'dash.jobPrepLabel': 'Đang ôn cho', 'dash.jobDaysLeft': 'Còn {n} ngày',
      'dash.jobPlanLeft': 'Còn {n} ngày trong lộ trình',
      'dash.jobDayPlan': 'Hôm nay là ngày {x}/{y} của lộ trình ôn',
      'dash.jobProgress': '{p}% · {known}/{total} câu đã thuộc',
      'dash.jobProgressDays': '{p}% · {done}/{y} ngày đã làm',
      'dash.jobReviewToday': 'Ôn hôm nay', 'dash.jobViewAll': 'Xem tất cả ({n})',
      'dash.jobUntitled': 'Công việc',
      'dash.wkDays': 'ngày có học', 'dash.wkReview': 'lượt ôn', 'dash.wkKnown': 'câu mới thuộc', 'dash.wkMinutes': 'phút học',
      'dash.wkQuiz': 'lượt trắc nghiệm', 'dash.wkMock': 'buổi phỏng vấn thử',
      'dash.wkWeakTitle': 'Top chủ đề yếu', 'dash.wkWeakItem': '{bad}/{seen} câu chưa vững',
      'dash.wkMockWeak': 'phỏng vấn thử < 3 điểm', 'dash.wkStudy': 'Ôn chủ đề này',
      'dash.wkNone': 'Học vài ngày để có báo cáo tuần.',
      'dash.wkSayGood': 'Tuần này bạn học {d}/7 ngày, tốt lắm! Chủ đề yếu nhất: {t}.',
      'dash.wkSayLow': 'Tuần này bạn học {d}/7 ngày. Cố giữ ít nhất 5 ngày/tuần. Chủ đề yếu nhất: {t}.',
      'dash.wkSayNoWeak': 'Tuần này bạn học {d}/7 ngày. Chưa thấy chủ đề yếu rõ rệt.',
      'dash.quotes': [
        'Interviewer không chấm bạn biết bao nhiêu, mà chấm bạn hiểu sâu tới đâu.',
        'Mỗi câu bạn thuộc hôm nay là một câu không ai làm khó được bạn ngày phỏng vấn.',
        '30 phút mỗi ngày trong 60 ngày thắng một tuần học dồn.',
        'Senior không phải người không bao giờ sai, mà là người biết hệ thống hỏng thế nào.',
        'Nói thành tiếng câu trả lời: hiểu trong đầu và nói ra được là hai kỹ năng khác nhau.',
        'Thời layoff, công ty tuyển người gánh được việc ngay — hãy luyện kể impact bằng con số.',
        'AI viết được code. Thứ AI không thay được: giải thích vì sao và chịu trách nhiệm khi nó hỏng.',
        'Hôm nay mệt thì làm 1 mục thôi. Giữ chuỗi quan trọng hơn làm nhiều.',
        'Câu hỏi khó nhất trong phỏng vấn thường là “Tại sao?”. Ôn để trả lời được nó.',
        'Offer đến từ sự chuẩn bị lặp lại, không phải may mắn.',
        'Câu trả lời hay nhất bắt đầu bằng "Tuỳ vào…" rồi nói rõ tuỳ vào điều gì.',
        'Đừng học thuộc đáp án. Học cách đi từ vấn đề tới đáp án.',
        'Mỗi trade-off bạn giải thích được là một bậc bạn tiến gần hơn tới Senior.',
        'Interviewer nhớ câu chuyện có số liệu, không nhớ danh sách công nghệ.',
        'Hiểu một thứ thật sâu tốt hơn biết mười thứ hời hợt.',
        'Không biết thì nói không biết, rồi nói bạn sẽ tìm hiểu thế nào. Đó cũng là câu trả lời của Senior.',
        'Production không quan tâm code đẹp cỡ nào, chỉ quan tâm nó chạy đúng lúc 3 giờ sáng.',
        'Mỗi bug bạn từng sửa là một câu chuyện phỏng vấn. Hãy ghi lại.',
        'Hôm nay ôn chậm cũng được, miễn là không dừng.',
        'Lặp lại có chủ đích biến kiến thức khó thành phản xạ.',
        'Thứ bạn né ôn nhất thường là thứ interviewer hỏi đầu tiên.',
        'Đọc lỗi kỹ trước khi sửa: một nửa lời giải nằm trong stack trace.',
        'Bạn không cần giỏi hơn mọi người, chỉ cần giỏi hơn chính mình hôm qua.',
        'Hệ thống tốt không phải hệ thống không bao giờ lỗi, mà là hệ thống lỗi mà không ai mất tiền.',
        'Đo trước, tối ưu sau. Đoán là cách nhanh nhất để tối ưu sai chỗ.',
        'Một câu "tôi đã đo và thấy p99 giảm từ 800 ms xuống 120 ms" nặng ký hơn mười tính từ.',
        'Kiến thức chưa được nói ra miệng thì chưa phải của bạn.',
        'Hãy chuẩn bị như thể ngày mai phỏng vấn, và kiên nhẫn như thể còn cả năm.',
        'Từ chối hôm nay là dữ liệu cho lần pass sau.',
        'Interviewer không tìm người hoàn hảo, họ tìm người họ muốn làm việc cùng.',
        'Học 20 phút có tập trung hơn 2 tiếng lướt điện thoại bên cạnh tài liệu.',
        'Vẽ sơ đồ trước khi nói về system design: người nghe hiểu bằng mắt nhanh hơn bằng tai.',
        'Đừng chỉ hỏi "làm thế nào", hãy hỏi "nếu nó hỏng thì sao".',
        'Câu hỏi bạn hỏi lại interviewer cũng cho thấy trình độ của bạn.',
        'Code review giỏi nhất là review chính câu trả lời của mình trước khi nói.',
        'Mệt thì nghỉ, nhưng đừng bỏ. Chuỗi ngày học là vốn liếng của bạn.',
        'Senior biến vấn đề mơ hồ thành các bước rõ ràng.',
        'Mỗi khái niệm khó đều trở nên đơn giản sau lần giải thích thứ ba.',
        'Bạn đang xây sự nghiệp, không phải chỉ đang ôn cho một buổi phỏng vấn.',
        'Kiên trì 1% mỗi ngày, sau 100 ngày bạn là một người khác.',
        'Đừng so sánh chương 1 của mình với chương 10 của người khác.',
        'Khi bí, quay về nguyên lý gốc: dữ liệu ở đâu, ai đọc, ai ghi, lỗi thì sao.',
        'Nhất quán, sẵn sàng, chịu lỗi: luôn có một thứ phải hy sinh. Biết chọn là kỹ năng.',
        'Bình tĩnh là một kỹ năng phỏng vấn. Hít thở, rồi trả lời từng phần.',
        'Viết lại câu trả lời bằng lời của mình là cách học nhanh nhất.',
        'Không có câu hỏi ngớ ngẩn khi làm rõ yêu cầu. Có thiết kế ngớ ngẩn khi bỏ qua nó.',
        'Thành thạo không đến từ đọc thêm, mà từ làm lại cho tới khi dễ.',
        'Mỗi lần phỏng vấn thử là một lần bớt run thật.',
        'Ghi chú lỗi sai hôm nay để ngày mai không sai lại.',
        'Tiếng Anh chỉ cần đủ rõ để người nghe hiểu ý bạn. Rõ ràng thắng hoa mỹ.',
      ],
    },
    en: {
      'dash.title': 'Home',
      'dash.reviewAll': 'Review today: {n} due',
      'dash.newQs': '{n} new questions in the last 14 days',
      'dash.morning': 'Good morning', 'dash.afternoon': 'Good afternoon', 'dash.evening': 'Good evening',
      'dash.daysLeft': '{n} days until your interview',
      'dash.daysLeftAt': '{n} days until your {company} interview',
      'dash.today': 'Interview day — you are ready! 💪',
      'dash.passed': 'Your interview date has passed. Set a new goal.',
      'dash.perDay': 'Learn ~{n} more questions a day in your focus topics.',
      'dash.setDate': 'When is your interview?',
      'dash.setDateHint': 'Set a date to get a countdown and a daily target.',
      'dash.date': 'Interview date',
      'dash.company': 'Company (optional)',
      'dash.save': 'Set goal',
      'dash.edit': 'Edit',
      'dash.clear': 'Clear',
      'dash.ready': 'ready',
      'dash.more.plan': 'Interview plan',
      'dash.more.topics': 'All topics',
      'dash.more.history': 'History',
      'dash.readyAria': 'Interview readiness {p}%',
      'dash.tier0': 'Warming up', 'dash.tier1': 'Picking up speed', 'dash.tier2': 'Solid mid-level',
      'dash.tier3': 'Senior-ready', 'dash.tier4': 'Offer-ready 🏆',
      'dash.nextTier': 'Learn {n} more questions to reach “{tier}”',
      'dash.streak': 'day goal streak',
      'dash.streakZero': 'Start your streak today',
      'dash.freezeNote': 'Streak freeze used ({n}) — your streak is safe',
      'dash.freezeClose': 'Dismiss',
      'dash.minutes': 'minutes today',
      'dash.goal': 'goal {n}',
      'dash.known': 'questions known',
      'dash.knownToday': '+{n} today',
      'dash.missionTitle': 'Today’s mission',
      'dash.missionDone': 'Daily goal reached! 🔥 {n}-day streak',
      'dash.xpToday': '{x}/{g} XP today', 'dash.xpAria': 'XP today: {x} of {g}', 'dash.level': 'Lv {n}', 'dash.streakDays': '{n}-day streak',
      'dash.xpHint': '+{n} XP', 'dash.xpHintTitle': 'Estimated XP; study outside the Evening run earns up to {cap} XP a day',
      'dash.play': 'Evening run', 'dash.playNew': 'Not played today', 'dash.playPart': 'In progress: part {n}/3', 'dash.playDone': 'Done today',
      'dash.playDue': '{n} lessons due',
      'dash.welcome': 'You are at level {n} with {x} XP from your past study', 'dash.stTodayMin': 'today {n} min',
      'dash.missionProgress': '{done}/{total} · ≈ {m} min',
      'dash.changePlan': 'Shuffle',
      'dash.changePlanAria': 'Change today’s plan',
      'dash.emptyPlan': 'Not enough data to build a plan yet.',
      'dash.start': 'Start',
      'dash.doneAria': 'Mark as done: {title}',
      'dash.cgTitle': 'Career goal', 'dash.cgSet': 'Set your goal: the role you want and the income (USD/hour) you aim for.',
      'dash.cgRole': 'Target role (e.g. Senior Java Backend, remote)', 'dash.cgNow': 'Current rate (USD/hour)', 'dash.cgTarget': 'Target rate (USD/hour)',
      'dash.cgProgress': 'Now ${now}/hour · ${gap}/hour to go', 'dash.cgReached': 'Target ${target}/hour reached 🎉 Aim higher?',
      'dash.cgMonthly': '≈ ${m}/month at 100 billed hours', 'dash.cgPlan': 'Plan: skills, English, finding clients',
      'dash.secTitle': 'Today, area by area',
      'dash.secLearn': 'Learn', 'dash.secPractice': 'Practice', 'dash.secInterview': 'Interview', 'dash.secCareer': 'Career',
      'dash.secDue': '{n} questions due', 'dash.secDueNone': 'Nothing due', 'dash.secLesson': 'Next lesson: {t}',
      'dash.secAlgo': 'Suggested: {t}', 'dash.secQuiz': '{n} quiz runs in the last 7 days', 'dash.secAlgoNone': 'Take a quiz',
      'dash.secMock': '{n} mock interviews done', 'dash.secSpeak': 'Speak English for 10 minutes',
      'dash.secJobs': '{n} jobs followed · {a} applied', 'dash.secJobsNone': 'See today’s job digest',
      'dash.secRemote': 'Freelance & remote: Upwork, clients, pricing',
      'dash.duration': '{n}′',
      'dash.pomoStart': '▶ 25-min focus', 'dash.pomoPause': '⏸ Pause', 'dash.pomoResume': '▶ Resume',
      'dash.pomoReset': 'Reset Pomodoro',
      'dash.pomoDone': '25 minutes done — take a 5-minute break!',
      'dash.itemReview': 'Review due questions', 'dash.itemReviewSub': '{n} questions to recall today',
      'dash.itemLesson': 'Next lesson', 'dash.itemAlgo': 'One algorithm problem',
      'dash.itemSpeak': 'Speak English for 10 min', 'dash.itemSd': 'One system design problem',
      'dash.itemMock': 'Mock interview', 'dash.weekend': 'Weekend',
      'dash.quickTitle': 'Quick practice',
      'dash.qDue': 'Due reviews', 'dash.qDueSub': '{n} questions', 'dash.qDueNone': 'Nothing due',
      'dash.qInterview': 'AI interview', 'dash.qInterviewSub': 'Voice, with scoring',
      'dash.qSdlc': 'SDLC simulation', 'dash.qSdlcSub': 'From requirement to incident',
      'dash.qRoadmap': 'Roadmap', 'dash.qRoadmapSub': 'Week {n}/{total}', 'dash.qRoadmapStart': 'Not started',
      'dash.weekTitle': 'Last 14 days',
      'dash.dayAria': '{day}: {n} activities',
      'dash.weakTitle': 'Gaps to close',
      'dash.weakItem': '{known}/{total} known',
      'dash.weakNone': 'No data yet. Self-grade a few questions in the bank to see your gaps.',
      'dash.itemCore': 'New core questions today', 'dash.itemCoreSub': '{n} questions · {topics}',
      'dash.coreTitle': '⭐ Core set', 'dash.coreProgress': '{known}/{total} known',
      'dash.coreDue': '{n} core questions due today', 'dash.coreDueNone': 'No core questions due',
      'dash.coreLeft': '{n} core questions not studied yet', 'dash.corePerDay': 'New per day',
      'dash.coreAllSeen': 'You have studied the whole core set — now focus on due reviews and "Don\'t know" questions.',
      'dash.coreOpen': 'Open the core set',
      'dash.more.week': 'This week’s report',
      'dash.jobPrepLabel': 'Prepping for', 'dash.jobDaysLeft': '{n} days left',
      'dash.jobPlanLeft': '{n} plan days left',
      'dash.jobDayPlan': 'Today is day {x}/{y} of the plan',
      'dash.jobProgress': '{p}% · {known}/{total} known',
      'dash.jobProgressDays': '{p}% · {done}/{y} days done',
      'dash.jobReviewToday': 'Review today', 'dash.jobViewAll': 'See all ({n})',
      'dash.jobUntitled': 'Job',
      'dash.wkDays': 'active days', 'dash.wkReview': 'reviews', 'dash.wkKnown': 'newly known', 'dash.wkMinutes': 'minutes',
      'dash.wkQuiz': 'quiz runs', 'dash.wkMock': 'mock interviews',
      'dash.wkWeakTitle': 'Weakest topics', 'dash.wkWeakItem': '{bad}/{seen} not solid yet',
      'dash.wkMockWeak': 'mock score < 3', 'dash.wkStudy': 'Study this topic',
      'dash.wkNone': 'Study for a few days to get a weekly report.',
      'dash.wkSayGood': 'You studied {d}/7 days this week — great! Weakest topic: {t}.',
      'dash.wkSayLow': 'You studied {d}/7 days this week. Aim for at least 5. Weakest topic: {t}.',
      'dash.wkSayNoWeak': 'You studied {d}/7 days this week. No clearly weak topic yet.',
      'dash.quotes': [
        'Interviewers do not score how much you know, but how deeply you understand it.',
        'Every question you master today is one nobody can trip you up on later.',
        '30 minutes a day for 60 days beats one week of cramming.',
        'A senior is not someone who is never wrong, but someone who knows how systems fail.',
        'Say your answers out loud: understanding and explaining are two different skills.',
        'In a layoff market, companies hire people who deliver from day one — practise telling impact in numbers.',
        'AI can write code. It cannot explain why, or own it when it breaks.',
        'Tired today? Do just one item. Keeping the streak beats doing a lot.',
        'The hardest interview question is usually “Why?”. Study to answer it.',
        'Offers come from repeated preparation, not luck.',
        'The best answer starts with "It depends…" and then says exactly what it depends on.',
        'Do not memorise answers. Learn the path from the problem to the answer.',
        'Every trade-off you can explain moves you one step closer to senior.',
        'Interviewers remember stories with numbers, not lists of technologies.',
        'Knowing one thing deeply beats knowing ten things on the surface.',
        'If you do not know, say so, then say how you would find out. That is a senior answer too.',
        'Production does not care how pretty your code is, only that it works at 3 a.m.',
        'Every bug you have fixed is an interview story. Write it down.',
        'Slow progress today is fine, as long as you do not stop.',
        'Deliberate repetition turns hard knowledge into reflex.',
        'The topic you avoid most is usually the first one the interviewer asks.',
        'Read the error carefully before fixing: half the answer is in the stack trace.',
        'You do not need to be better than everyone, only better than yesterday.',
        'A good system is not one that never fails, but one that fails without losing anyone\'s money.',
        'Measure first, optimise later. Guessing is the fastest way to optimise the wrong thing.',
        '"I measured p99 drop from 800 ms to 120 ms" outweighs ten adjectives.',
        'Knowledge you have not said out loud is not yours yet.',
        'Prepare as if the interview is tomorrow, and be patient as if you have a year.',
        'Today\'s rejection is data for the next pass.',
        'Interviewers are not looking for perfect people, but for people they want to work with.',
        '20 focused minutes beat 2 hours of scrolling next to your notes.',
        'Draw before you talk in system design: people understand with their eyes faster than their ears.',
        'Do not only ask "how does it work", ask "what if it breaks".',
        'The questions you ask the interviewer also show your level.',
        'The best code review is reviewing your own answer before you say it.',
        'Rest when tired, but do not quit. Your streak is your capital.',
        'A senior turns a vague problem into clear steps.',
        'Every hard concept becomes simple after you explain it for the third time.',
        'You are building a career, not just preparing for one interview.',
        'One percent better every day; after 100 days you are a different engineer.',
        'Do not compare your chapter 1 with someone else\'s chapter 10.',
        'When stuck, go back to first principles: where is the data, who reads, who writes, what if it fails.',
        'Consistency, availability, fault tolerance: something always gives. Knowing what to give is the skill.',
        'Staying calm is an interview skill. Breathe, then answer one part at a time.',
        'Rewriting an answer in your own words is the fastest way to learn it.',
        'There are no silly questions when clarifying requirements, only silly designs that skip them.',
        'Mastery does not come from reading more, but from redoing until it is easy.',
        'Every mock interview makes the real one less scary.',
        'Note today\'s mistakes so you do not repeat them tomorrow.',
        'Your English only needs to be clear enough. Clarity beats eloquence.',
      ],
    },
  });

  const tr = (key, vars) => App.t('dash.' + key, vars);
  const DAY = 86400000;
  const TIERS = [0, 10, 30, 55, 80];   // readiness % thresholds for tier0..tier4
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const dayNumber = () => Math.floor(App.startOfDay(Date.now()) / DAY);
  const isWeekend = () => { const d = new Date().getDay(); return d === 0 || d === 6; };

  // Per-render memo of the two full-bank scans. One dashboard paint reads App.stats()/App.dueItems()
  // many times (hero, metrics, sections, weekly report, today's plan); the store cannot change during a
  // synchronous render, so compute each result once and drop the memo on every user mutation / re-render.
  let _statsMemo = null, _dueMemo = null;
  function invalidateMemo() { _statsMemo = null; _dueMemo = null; }
  function stats(topicId) {
    if (!_statsMemo) _statsMemo = Object.create(null);
    const k = topicId || '*';
    if (!(k in _statsMemo)) _statsMemo[k] = App.stats(topicId);
    return _statsMemo[k];
  }
  function dueItems() {
    if (_dueMemo == null) _dueMemo = App.dueItems({ kinds: ['question', 'algo'] });
    return _dueMemo;
  }

  // ---------- roadmap helpers ----------
  function allWeeks() {
    const rm = window.ROADMAP;
    if (!rm || !rm.phases) return [];
    const out = [];
    rm.phases.forEach(ph => (ph.weeks || []).forEach(w => out.push(Object.assign({ phase: ph.name }, w))));
    return out;
  }
  function roadmapStart() {
    const s = (App.store.data.roadmap || {}).start;
    if (s == null || s === '') return null;
    if (typeof s === 'number') return s;
    if (typeof s === 'string') { if (/^\d+$/.test(s)) return Number(s); const t = Date.parse(s); return isNaN(t) ? null : t; }
    return null;
  }
  function weekNumber() {
    const weeks = allWeeks(), start = roadmapStart();
    if (!weeks.length || !start) return 1;
    return Math.max(1, Math.min(weeks.length, Math.floor((App.startOfDay(Date.now()) - App.startOfDay(start)) / (7 * DAY)) + 1));
  }

  // ---------- today's plan (persisted once per day) ----------
  // one rule for the dashboard, #/learn and #/play (App.game.nextLesson); pathdata is in this route, so never provisional here
  function nextLesson() {
    const r = App.game ? App.game.nextLesson() : null;
    return r ? r.lesson : null;
  }
  function pickAlgo() {
    const algos = App.lite('algos');
    if (!algos.length) return null;
    const due = dueItems().filter(x => String(x.id).indexOf('algo-') === 0);
    if (due.length) { const a = algos.find(x => x.id === due[0].id); if (a) return a; }
    let pool = algos.filter(a => !App.store.getStatus(a.id));
    if (!pool.length) pool = algos.filter(a => App.store.getStatus(a.id) !== 'known');
    if (!pool.length) return null;
    const raw = String((allWeeks()[weekNumber() - 1] || {}).algo || '').toLowerCase();
    const stop = { bai: 1, on: 1, lai: 1, sai: 1, easy: 1, medium: 1, hard: 1, tron: 1, chon: 1, loc: 1 };
    const tokens = raw.split(/[^a-z0-9]+/).filter(t => t.length > 1 && !stop[t]);
    if (/\bdp\b/.test(raw)) tokens.push('dynamic');
    if (tokens.length) { const m = pool.filter(a => tokens.some(t => String(a.pattern || '').toLowerCase().indexOf(t) >= 0)); if (m.length) pool = m; }
    const level = /easy/.test(raw) ? 'easy' : /hard/.test(raw) ? 'hard' : /medium/.test(raw) ? 'medium' : null;
    if (level) { const m = pool.filter(a => a.difficulty === level); if (m.length) pool = m; }
    return pool[0];
  }
  function pickSd() {
    const list = App.lite('sd').filter(x => x && x.id);
    return list.length ? list[dayNumber() % list.length] : null;
  }
  function pickSpeak() {
    const drills = App.lite('drills').filter(d => d && d.id);
    if (drills.length) {
      const fresh = drills.filter(d => App.store.getStatus(d.id) !== 'known');
      const pool = fresh.length ? fresh : drills;
      return { kind: 'speak', drill: pool[dayNumber() % pool.length].id, minutes: 10 };
    }
    const q = App.lite('questions').find(x => x.lang === 'en');
    return q ? { kind: 'speak', q: q.id, minutes: 10 } : null;
  }
  // ---------- core set (~400 questions tagged 'core', ids in the light index) ----------
  // study order: Java core → concurrency/JVM → Spring/data → API/distributed/design → the rest
  const CORE_ORDER = ['core', 'collections', 'modern', 'concurrency', 'jvm', 'spring', 'jpa', 'db', 'sql',
    'api', 'microservices', 'design', 'architecture'];
  const PLAN_VERSION = 2;   // bump → today's stored plan is rebuilt once (keeps the done ticks)
  function coreQuestions() {
    const ids = (window.DATA_INDEX && Array.isArray(window.DATA_INDEX.core)) ? window.DATA_INDEX.core : [];
    if (!ids.length) return [];
    const set = new Set(ids);
    return App.lite('questions').filter(q => set.has(q.id));
  }
  function corePerDay() {
    const n = Number((App.store.data.corePlan || {}).perDay);
    return n >= 2 && n <= 8 ? Math.round(n) : 4;
  }
  function pickCoreNew(n) {
    const rank = t => { const i = CORE_ORDER.indexOf(t); return i < 0 ? CORE_ORDER.length : i; };
    return coreQuestions().filter(q => !App.store.getStatus(q.id))
      .sort((a, b) => rank(a.topic) - rank(b.topic) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .slice(0, n);
  }
  function coreStats() {
    const qs = coreQuestions();
    let known = 0, unseen = 0, due = 0;
    qs.forEach(q => {
      const s = App.store.getStatus(q.id);
      if (s === 'known') known++;
      if (!s) unseen++;
      if (App.store.isDue(q.id)) due++;
    });
    return { total: qs.length, known, unseen, due };
  }

  // ---------- auto-done cho "Hôm nay" (UX-10) ----------
  // Mục coi như xong nếu người học đã thực hiện hoạt động thật hôm nay;
  // checkbox tay vẫn giữ: done = auto || manual tick.
  const todayStart = () => App.startOfDay(Date.now());
  function gradedToday(id) {
    if (!id) return false;
    const p = App.store.data.progress[id];
    return p && typeof p.t === 'number' && p.t >= todayStart();
  }
  function allGraded(ids) {
    return Array.isArray(ids) && ids.length > 0 && ids.every(gradedToday);
  }
  function dailyCount(kind) { return (App.store.day() || {})[kind] || 0; }
  function knownOrGraded(id) { return App.store.getStatus(id) === 'known' || gradedToday(id); }

  function buildPlan() {
    const items = [];
    const dueQ = dueItems().filter(x => String(x.id).indexOf('algo-') !== 0).slice(0, 10);
    if (dueQ.length) items.push({ kind: 'review', ids: dueQ.map(x => x.id), minutes: 15 });
    const core = pickCoreNew(corePerDay());
    if (core.length) items.push({ kind: 'core', ids: core.map(q => q.id), minutes: core.length * 10 });
    if (isWeekend()) {
      const lesson = nextLesson();
      if (lesson) items.push({ kind: 'lesson', id: lesson.id, minutes: lesson.minutes || 25 });
      const sd = pickSd();
      items.push(sd ? { kind: 'sd', id: sd.id, minutes: 45 } : { kind: 'mock', minutes: 30 });
    } else {
      // weekdays alternate one side task so the day stays ~1.5–2 h: even day = algorithm, odd day = lesson
      const algo = dayNumber() % 2 === 0 ? pickAlgo() : null;
      const lesson = algo ? null : nextLesson();
      if (algo) items.push({ kind: 'algo', id: algo.id, minutes: 30 });
      else if (lesson) items.push({ kind: 'lesson', id: lesson.id, minutes: lesson.minutes || 25 });
      else { const a = pickAlgo(); if (a) items.push({ kind: 'algo', id: a.id, minutes: 30 }); }
    }
    const speak = pickSpeak();
    if (speak) items.push(speak);
    return items;
  }
  function ensurePlan(force) {
    const data = App.store.data, today = App.dayKey(Date.now()), old = data.todayPlan;
    if (!force && old && old.day === today && old.v === PLAN_VERSION && Array.isArray(old.items) && old.items.length) {
      if (!old.done || typeof old.done !== 'object') old.done = {};
      return old;
    }
    data.todayPlan = { day: today, v: PLAN_VERSION, items: buildPlan(), done: (old && old.day === today && old.done && typeof old.done === 'object') ? old.done : {} };
    App.store.save();
    return data.todayPlan;
  }
  function itemKey(it) {
    if (it.kind === 'review' || it.kind === 'core') return it.kind + ':' + (it.ids || []).slice().sort().join(',');
    if (it.kind === 'speak') return 'speak:' + (it.drill || it.q || '');
    return it.kind + ':' + (it.id || '');
  }
  function planItemView(it) {
    if (!it || !it.kind) return null;
    if (it.kind === 'review') {
      const n = (it.ids || []).filter(id => App.lite('questions').some(q => q.id === id)).length;
      return n ? { icon: '🔁', title: tr('itemReview'), sub: tr('itemReviewSub', { n }), href: '#/flash/due' } : null;
    }
    if (it.kind === 'core') {
      const lite = App.lite('questions');
      const qs = (it.ids || []).map(id => lite.find(q => q.id === id)).filter(Boolean);
      if (!qs.length) return null;
      const counts = {};
      qs.forEach(q => { counts[q.topic] = (counts[q.topic] || 0) + 1; });
      const topics = Object.keys(counts).map(t => { const tp = App.topic(t); return (tp && tp.name ? tp.name : t) + (counts[t] > 1 ? ' ×' + counts[t] : ''); }).join(', ');
      return { icon: '⭐', title: tr('itemCore'), sub: tr('itemCoreSub', { n: qs.length, topics }), href: '#/bank/' + encodeURIComponent(qs[0].topic) };
    }
    if (it.kind === 'lesson') {
      const l = App.lite('lessons').find(x => x.id === it.id);
      if (!l) return null;
      const topic = App.topic(l.track);
      return { icon: '📘', title: l.title, sub: tr('itemLesson') + (topic && topic.name ? ' · ' + topic.name : ''), href: '#/learn/' + encodeURIComponent(l.id) };
    }
    if (it.kind === 'algo') {
      const a = App.lite('algos').find(x => x.id === it.id);
      return a ? { icon: '🧩', title: a.title, sub: tr('itemAlgo') + (a.pattern ? ' · ' + a.pattern : ''), href: '#/algo/' + encodeURIComponent(a.id) } : null;
    }
    if (it.kind === 'speak') {
      if (it.drill) {
        const d = App.lite('drills').find(x => x.id === it.drill);
        if (!d) return null;
        const detail = d.kind === 'qa' ? d.q : d.kind === 'term' ? d.term + ' — ' + d.example : d.en;
        return { icon: '🎤', title: tr('itemSpeak'), sub: detail || '', lang: 'en', href: '#/speak' };
      }
      const q = it.q && App.lite('questions').find(x => x.id === it.q);
      return q ? { icon: '🎤', title: tr('itemSpeak'), sub: q.q, lang: 'en', href: '#/bank/english' } : null;
    }
    if (it.kind === 'sd') {
      const p = App.lite('sd').find(x => x.id === it.id);
      return p ? { icon: '🏗️', title: p.title, sub: tr('itemSd'), href: '#/sd/' + encodeURIComponent(p.id) } : null;
    }
    if (it.kind === 'mock') return { icon: '🎯', title: tr('itemMock'), sub: tr('weekend'), href: '#/mock' };
    return null;
  }

  // ---------- interview goal ----------
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return d.getMonth() === Number(m[2]) - 1 ? d : null;
  }
  function goal() {
    const plan = App.store.data.interviewPlan || {};
    if (plan.deleted) return null;
    const d = parseDate(plan.date);
    if (!d) return null;
    const days = Math.round((d.getTime() - App.startOfDay(Date.now())) / DAY);
    const companies = App.lite('companies');
    const company = companies.find(c => c.name === plan.company) || companies.find(c => c.id === plan.company);
    const focus = company && Array.isArray(company.focus) && company.focus.length ? company.focus : App.topics().map(t => t.id);
    const left = focus.reduce((n, id) => { const s = stats(id); return n + Math.max(0, s.total - s.known); }, 0);
    return { plan, days, perDay: days > 0 ? Math.ceil(left / days) : 0 };
  }

  // ---------- job prep card (T2337): hiển thị trên dashboard khi có việc đang theo dõi
  // có lộ trình ôn (prepDays) hoặc hạn nộp sắp tới (deadline ≤ 30 ngày, chưa đóng) ----------
  const CLOSED = { offer: 1, rejected: 1 };
  function jobDaysLeft(deadline) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(deadline || ''));
    if (!m) return null;
    const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    target.setHours(0, 0, 0, 0);
    return Math.round((target - App.startOfDay(Date.now())) / App.DAY);
  }
  function jobPlanTopics(j) {
    const seen = {}, out = [];
    const add = t => { if (t && !seen[t]) { seen[t] = 1; out.push(t); } };
    const a = j.analysis;
    if (a && Array.isArray(a.must_have)) a.must_have.forEach(m => add(m && m.topic));
    if (out.length) return out;
    (Array.isArray(j.topics) ? j.topics : []).forEach(add);
    return out;
  }
  function qualifyingJobs() {
    const out = [];
    (App.store.data.jobs || []).forEach(j => {
      if (!j || j.deleted) return;
      const d = jobDaysLeft(j.deadline);
      if (j.prepDays || (d != null && d >= 0 && d <= 30 && !CLOSED[j.status])) out.push(j);
    });
    return out;
  }
  function pickJob(list) {
    return list.slice().sort((a, b) => {
      const da = jobDaysLeft(a.deadline);
      const db = jobDaysLeft(b.deadline);
      const A = da == null ? 1e9 : da;
      const B = db == null ? 1e9 : db;
      return A - B || (b.updatedAt || 0) - (a.updatedAt || 0);
    })[0];
  }
  function jobProgress(j) {
    const topics = jobPlanTopics(j);
    if (!topics.length) return null;
    const qs = App.lite('questions').filter(q => topics.indexOf(q.topic) >= 0);
    if (!qs.length) return null;
    let known = 0;
    qs.forEach(q => { if (App.store.getStatus(q.id) === 'known') known++; });
    return { total: qs.length, known, pct: Math.round((known / qs.length) * 100) };
  }

  // ---------- career goal (role + USD rate) and the 4 area cards (Learn / Practice / Interview / Career) ----------
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  function careerHtml(editing) {
    const g = App.store.data.careerGoal || {};
    const target = Number(g.target) || 0, now = Number(g.now) || 0;
    if (!editing && target > 0) {
      const p = Math.min(100, pct(now, target));
      const line = now >= target ? tr('cgReached', { target: money(target).slice(1) }) : tr('cgProgress', { now: money(now).slice(1), gap: money(target - now).slice(1) });
      return '<section class="card db-career" data-group="career">' +
        '<div class="db-career-head"><div><span class="db-career-k">💼 ' + tr('cgTitle') + '</span>' +
          '<h2>' + App.esc(g.role || '') + ' <span class="db-career-rate">' + money(target) + '/h</span></h2>' +
          '<span class="db-dim small">' + line + ' · ' + tr('cgMonthly', { m: money(target * 100).slice(1) }) + '</span></div>' +
          '<div class="db-career-act"><a class="btn sm" href="#/bank/remote">🌍 ' + tr('cgPlan') + '</a>' +
          '<button type="button" class="btn ghost sm" data-career-edit>' + tr('edit') + '</button></div></div>' +
        '<div class="progress db-career-bar"><i class="accent" style="width:' + p + '%"></i></div>' +
      '</section>';
    }
    return '<section class="card db-career" data-group="career"><form class="db-career-form" data-career-form>' +
      '<div class="db-goal-q"><b>💼 ' + tr('cgTitle') + '</b><span class="db-dim small">' + tr('cgSet') + '</span></div>' +
      '<input class="input" name="role" maxlength="80" required placeholder="' + App.esc(tr('cgRole')) + '" aria-label="' + App.esc(tr('cgRole')) + '" value="' + App.esc(g.role || '') + '">' +
      '<input class="input" name="now" type="number" min="0" max="1000" step="1" placeholder="' + App.esc(tr('cgNow')) + '" aria-label="' + App.esc(tr('cgNow')) + '" value="' + (now || '') + '">' +
      '<input class="input" name="target" type="number" min="1" max="1000" step="1" required placeholder="' + App.esc(tr('cgTarget')) + '" aria-label="' + App.esc(tr('cgTarget')) + '" value="' + (target || '') + '">' +
      '<button type="submit" class="btn primary sm">' + tr('save') + '</button>' +
    '</form></section>';
  }

  function sectionsHtml() {
    const st = stats(), due = dueItems().length, lesson = nextLesson(), algo = pickAlgo();
    const weekAgo = Date.now() - 7 * DAY;
    const quizzes = (App.store.data.quizHistory || []).filter(r => r && r.at >= weekAgo).length;
    const mocks = (App.store.data.mockHistory || []).length;
    const jobs = (App.store.data.jobs || []).filter(j => j && !j.deleted);
    const applied = jobs.filter(j => j.status && j.status !== 'watch').length;
    const card = (group, ico, name, big, bigLbl, line, href, more) => '<a class="db-sec" data-group="' + group + '" href="' + href + '">' +
      '<span class="db-sec-top"><span class="db-sec-ico" aria-hidden="true">' + ico + '</span><b>' + name + '</b></span>' +
      '<span class="db-sec-big">' + big + '<small>' + bigLbl + '</small></span>' +
      '<span class="db-sec-line">' + line + '</span>' + (more ? '<span class="db-dim small">' + more + '</span>' : '') + '</a>';
    return '<section class="db-secs" aria-label="' + App.esc(tr('secTitle')) + '">' +
      card('learn', '📖', tr('secLearn'), pct(st.known, st.total) + '%', tr('ready'),
        due ? tr('secDue', { n: due }) : tr('secDueNone'), due ? '#/flash/due' : (lesson ? '#/learn/' + encodeURIComponent(lesson.id) : '#/learn'),
        lesson ? App.esc(tr('secLesson', { t: lesson.title })) : '') +
      card('practice', '💪', tr('secPractice'), String(quizzes), '/ 7d',
        algo ? App.esc(tr('secAlgo', { t: algo.title })) : tr('secAlgoNone'), algo ? '#/algo/' + encodeURIComponent(algo.id) : '#/quiz',
        tr('secQuiz', { n: quizzes })) +
      card('interview', '🎤', tr('secInterview'), String(mocks), 'mock', tr('secSpeak'), '#/speak', tr('secMock', { n: mocks })) +
      card('career', '💼', tr('secCareer'), String(jobs.length), 'jobs',
        jobs.length ? tr('secJobs', { n: jobs.length, a: applied }) : tr('secJobsNone'), jobs.length ? '#/jobs/mine' : '#/jobs', tr('secRemote')) +
    '</section>';
  }

  function bottomHtml() {
    const cells = [];
    for (let i = 13; i >= 0; i--) {
      const key = App.dayKey(Date.now() - i * DAY);
      const d = App.store.day(key) || {};
      const n = (d.review || 0) + (d.known || 0) + (d.quiz || 0) + (d.mock || 0) + (d.algo || 0) + Math.floor((d.minutes || 0) / 10);
      const lv = n === 0 ? 0 : n < 5 ? 1 : n < 15 ? 2 : 3;
      cells.push('<i class="db-day l' + lv + (i === 0 ? ' now' : '') + '" title="' + App.esc(tr('dayAria', { day: key, n })) + '" aria-label="' + App.esc(tr('dayAria', { day: key, n })) + '"></i>');
    }
    const weak = App.topics().map(t => ({ t, s: stats(t.id) })).filter(x => x.s.total && (x.s.known || x.s.review || x.s.unknown))
      .sort((a, b) => a.s.known / a.s.total - b.s.known / b.s.total).slice(0, 3);
    return '<section class="db-bottom">' +
      '<div class="card db-week"><h3>' + tr('weekTitle') + '</h3><div class="db-days">' + cells.join('') + '</div></div>' +
      '<div class="card db-weak"><h3>' + tr('weakTitle') + '</h3>' + (weak.length
        ? '<ul>' + weak.map(x => '<li><a href="#/flash/' + encodeURIComponent(x.t.id) + '"><span aria-hidden="true">' + App.esc(x.t.icon || '•') + '</span> ' + App.esc(x.t.name) + '</a>' +
            '<span class="db-dim small">' + tr('weakItem', { known: x.s.known, total: x.s.total }) + '</span>' +
            '<div class="progress"><i class="accent" style="width:' + pct(x.s.known, x.s.total) + '%"></i></div></li>').join('') + '</ul>'
        : '<p class="db-dim small">' + tr('weakNone') + '</p>') + '</div>' +
    '</section>';
  }

  /** Weekly report: last 7 days of the activity log + the 3 weakest topics (self-grades, low mock scores). */
  function weekHtml() {
    const sum = { days: 0, review: 0, known: 0, minutes: 0, quiz: 0, mock: 0 };
    for (let i = 0; i < 7; i++) {
      const d = App.store.day(App.dayKey(Date.now() - i * DAY)) || {};
      const any = (d.review || 0) + (d.known || 0) + (d.quiz || 0) + (d.mock || 0) + (d.algo || 0) + (d.minutes || 0);
      if (any > 0) sum.days++;
      ['review', 'known', 'minutes', 'quiz', 'mock'].forEach(k => { sum[k] += d[k] || 0; });
    }
    if (!sum.days) return '<p class="db-dim small">' + tr('wkNone') + '</p>';
    // topics of mock sessions in the last 7 days that scored below 3/5
    const weekAgo = Date.now() - 7 * DAY, lowMock = {};
    (App.store.data.mockHistory || []).forEach(r => {
      if (r && r.at >= weekAgo && typeof r.avg === 'number' && r.avg < 3) (r.topics || []).forEach(t => { lowMock[t] = 1; });
    });
    const weak = App.topics().map(t => {
      const s = stats(t.id), seen = s.known + s.review + s.unknown, bad = s.review + s.unknown;
      return { t, seen, bad, score: (seen ? bad / seen : 0) + (lowMock[t.id] ? 0.25 : 0) };
    }).filter(x => (x.seen >= 3 && x.bad > 0) || lowMock[x.t.id])
      .sort((a, b) => b.score - a.score || b.bad - a.bad).slice(0, 3);
    const stat = (n, lbl) => '<div class="db-wk-stat"><b>' + n + '</b><span class="db-dim small">' + lbl + '</span></div>';
    const say = weak.length
      ? tr(sum.days >= 5 ? 'wkSayGood' : 'wkSayLow', { d: sum.days, t: weak[0].t.name })
      : tr('wkSayNoWeak', { d: sum.days });
    return '<div class="db-wk">' +
      '<p class="db-wk-say">' + App.esc(say) + '</p>' +
      '<div class="db-wk-stats">' + stat(sum.days + '/7', tr('wkDays')) + stat(sum.review, tr('wkReview')) + stat(sum.known, tr('wkKnown')) +
        stat(sum.minutes, tr('wkMinutes')) + stat(sum.quiz, tr('wkQuiz')) + stat(sum.mock, tr('wkMock')) + '</div>' +
      (weak.length ? '<h3>' + tr('wkWeakTitle') + '</h3><ul class="db-wk-weak">' + weak.map(x =>
        '<li><span aria-hidden="true">' + App.esc(x.t.icon || '•') + '</span> <b>' + App.esc(x.t.name) + '</b> ' +
          '<span class="db-dim small">' + (x.seen ? tr('wkWeakItem', { bad: x.bad, seen: x.seen }) : '') +
          (lowMock[x.t.id] ? (x.seen ? ' · ' : '') + tr('wkMockWeak') : '') + '</span>' +
          '<a class="btn sm" href="#/flash/' + encodeURIComponent(x.t.id) + '">' + tr('wkStudy') + '</a></li>').join('') + '</ul>' : '') +
    '</div>';
  }

  // ---------- JD focus mode (T2488) ----------
  function jdWeeks() {
    const out = [];
    if (!window.JD_PLAN) return out;
    (window.JD_PLAN.phases || []).forEach(p => (p.weeks || []).forEach(w => out.push(Object.assign({ phase: p.name }, w))));
    return out;
  }
  function jdStartTs() {
    const r = App.store.data.roadmap || {};
    const s = r.jdStart;
    if (s == null || s === '') return null;
    if (typeof s === 'number') return s;
    if (typeof s === 'string') { if (/^\d+$/.test(s)) return Number(s); const t = Date.parse(s); return isNaN(t) ? null : t; }
    return null;
  }
  function jdWeekNum() {
    const s = jdStartTs();
    const weeks = jdWeeks();
    if (!weeks.length || !s) return 1;
    return Math.max(1, Math.min(weeks.length, Math.floor((App.startOfDay(Date.now()) - App.startOfDay(s)) / (7 * 86400000)) + 1));
  }
  function focusModeOn() {
    const d = App.store.data;
    if (typeof d.focusMode === 'boolean') return d.focusMode;
    return (d.roadmap || {}).plan === 'jd';
  }
  function startJdPlan() {
    const r = App.store.data.roadmap || (App.store.data.roadmap = { start: null, done: {} });
    r.plan = 'jd';
    if (r.jdStart == null) r.jdStart = App.startOfDay(Date.now());
    App.store.data.focusMode = true;
    App.store.save();
    App.route();
  }

  // ---------- interview goal box (moved from the old hero into the "Kế hoạch phỏng vấn" panel) ----------
  function goalHtml(editing) {
    const g = goal();
    let inner;
    if (g && !editing) {
      const msg = g.days > 0
        ? (g.plan.company ? tr('daysLeftAt', { n: g.days, company: App.esc(g.plan.company) }) : tr('daysLeft', { n: g.days }))
        : g.days === 0 ? tr('today') : tr('passed');
      inner = '<div class="db-goal"><span class="db-goal-num" aria-hidden="true">' + (g.days > 0 ? g.days : '🎯') + '</span>' +
        '<div><b>' + msg + '</b>' + (g.days > 0 ? '<div class="db-dim small">' + tr('perDay', { n: g.perDay }) + '</div>' : '') + '</div>' +
        '<button type="button" class="btn ghost sm" data-goal-edit>' + tr('edit') + '</button></div>';
    } else {
      const p = App.store.data.interviewPlan || {};
      const opts = App.lite('companies').map(c => '<option value="' + App.esc(c.name) + '"></option>').join('');
      inner = '<form class="db-goal-form" data-goal-form>' +
        '<div class="db-goal-q"><b>' + tr('setDate') + '</b><span class="db-dim small">' + tr('setDateHint') + '</span></div>' +
        '<input class="input" type="date" name="date" required aria-label="' + App.esc(tr('date')) + '" value="' + App.esc(p.deleted ? '' : p.date || '') + '">' +
        '<input class="input" type="text" name="company" list="db-companies" placeholder="' + App.esc(tr('company')) + '" aria-label="' + App.esc(tr('company')) + '" value="' + App.esc(p.deleted ? '' : p.company || '') + '">' +
        '<datalist id="db-companies">' + opts + '</datalist>' +
        '<button type="submit" class="btn primary sm">' + tr('save') + '</button>' +
        (g ? '<button type="button" class="btn ghost sm" data-goal-clear>' + tr('clear') + '</button>' : '') +
      '</form>';
    }
    return '<div class="db-goalbox">' + inner + '</div>';
  }

  // ---------- "Hôm nay" card: one source of today's tasks, chosen by priority ----------
  // job (job prep / deadline) → assess (personal plan) → jd (20-week JD plan, when enabled) → srs (due + core set).
  const SRC_KEY = 'dash.source';
  const SOURCES = ['job', 'assess', 'jd', 'srs'];
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };
  function assessPlan() {
    const a = App.store.data.assess;
    return a && typeof a === 'object' && a.plan && Array.isArray(a.plan.weeks) && a.plan.weeks.length ? a.plan : null;
  }
  function jdEnabled() { return (App.store.data.roadmap || {}).plan === 'jd' && !!window.JD_PLAN; }
  function sourceAvailable(s) {
    if (s === 'job') return qualifyingJobs().length > 0;
    if (s === 'assess') return !!assessPlan();
    if (s === 'jd') return jdEnabled();
    return s === 'srs';
  }
  App.dashSource = () => currentSource();   // #/plan shows which plan feeds "Hôm nay"
  function autoSource() { return SOURCES.find(sourceAvailable) || 'srs'; }
  function pickedSource() { const s = lsGet(SRC_KEY); return s && SOURCES.indexOf(s) >= 0 ? s : null; }
  function currentSource() { const s = pickedSource(); return s && sourceAvailable(s) ? s : autoSource(); }
  const topicName = id => { const tp = App.topic(id); return tp && tp.name ? tp.name : String(id || ''); };

  /** Rows: {key, tick ('plan'|'focus'), icon, title, sub, lang, href, minutes, done}. */
  function jobToday() {
    const j = pickJob(qualifyingJobs());
    const tp = ensurePlan(false);
    const days = Math.max(3, Math.min(30, Number(j.prepDays) || 14));   // same clamp as #/jobs/prep
    const studyDays = Math.max(1, days - 1);
    const doneMap = j.prepDone || {};
    let idx = 0;
    while (idx < days - 1 && doneMap[idx]) idx++;
    const mockDay = idx === days - 1;
    const topics = jobPlanTopics(j);
    const dayTopics = topics.filter((t, ti) => ti % studyDays === idx);
    const left = jobDaysLeft(j.deadline);
    const base = 'job:' + j.id + ':' + idx + ':';
    const rows = [];
    const dailyD = App.store.day() || {};
    const autoMock = dailyD.mock > 0;
    const autoQuiz = dailyD.quiz > 0;
    const autoReview = dailyD.review > 0;
    const add = (k, icon, title, sub, href, minutes, auto) => rows.push({ key: base + k, tick: 'plan', icon, title, sub, href, minutes, done: auto || !!tp.done[base + k] });
    if (mockDay) add('mock', '🎙️', tr('jobInterview'), tr('jobMockSub'), '#/interview', 30, autoMock);
    else {
      add('plan', '📋', dayTopics.length ? tr('jobDayTask', { x: idx + 1, topics: dayTopics.map(topicName).join(', ') }) : tr('jobDayGeneric', { x: idx + 1 }),
        tr('jobPlanSub'), '#/jobs/prep/' + encodeURIComponent(String(j.id)), 20, false);
      if (dayTopics[0]) {
        add('flash', '🃏', tr('jobFlash', { t: topicName(dayTopics[0]) }), '', '#/flash/' + encodeURIComponent(dayTopics[0]), 15, autoReview);
        add('quiz', '✅', tr('jobQuiz', { t: topicName(dayTopics[0]) }), '', '#/quiz/' + encodeURIComponent(dayTopics[0]), 10, autoQuiz);
      }
    }
    const due = dueItems().filter(x => String(x.id).indexOf('algo-') !== 0).length;
    if (due) add('review', '🔁', tr('itemReview'), tr('itemReviewSub', { n: Math.min(10, due) }), '#/flash/due', 15);
    if (!mockDay && left != null && left <= 7) add('interview', '🎙️', tr('jobInterview'), tr('jobInterviewSub'), '#/interview', 30);
    const title = (j.title || tr('jobUntitled')) + (j.company ? ' @ ' + j.company : '');
    const chips = [];
    if (left != null) chips.push(tr('jobDaysLeft', { n: left }));
    if (j.prepDays) chips.push(tr('jobDayPlan', { x: Math.min(days, idx + 1), y: days }));
    const prog = jobProgress(j);
    return { rows: rows.slice(0, 5), head: tr('hJob', { job: title }), chips,
      note: prog ? tr('jobProgress', { p: prog.pct, known: prog.known, total: prog.total }) : '',
      more: qualifyingJobs().length > 1 ? { href: '#/jobs/mine', label: tr('jobViewAll', { n: qualifyingJobs().length }) } : null };
  }

  function assessToday() {
    const plan = assessPlan(), tp = ensurePlan(false);
    const total = plan.weeks.length;
    const n = Math.max(1, Math.min(total, Math.floor((Date.now() - (plan.createdAt || Date.now())) / (7 * App.DAY)) + 1));
    const all = (plan.weeks[n - 1].items || []).filter(it => it && it.k).map(it => {
      const key = 'assess:' + n + ':' + it.k + ':' + (it.id || '');
      const lesson = it.k === 'lesson';
      const href = lesson ? '#/learn/' + encodeURIComponent(it.id) : it.k === 'questions' ? '#/bank/' + encodeURIComponent(it.id)
        : it.k === 'review' ? '#/flash/' + encodeURIComponent(it.id) : '#/quiz/' + encodeURIComponent(it.id);
      const icon = lesson ? '📖' : it.k === 'questions' ? '📚' : it.k === 'review' ? '🃏' : '✅';
      const title = lesson ? (it.t || it.id) : it.k === 'questions' ? tr('asQuestions', { t: it.t || '', n: it.n || 0 })
        : it.k === 'review' ? tr('asReview', { t: it.t || '', n: it.n || 0 }) : tr('asQuiz', { t: it.t || '' });
      let auto = false;
      if (lesson) {
        auto = knownOrGraded(it.id);
      } else if (it.k === 'questions' || it.k === 'review') {
        const tqs = App.lite('questions').filter(q => q.topic === it.id);
        auto = tqs.length > 0 && tqs.some(q => gradedToday(q.id));
      } else if (it.k === 'quiz') {
        auto = dailyCount('quiz') > 0;
      }
      return { key, tick: 'plan', icon, title, sub: lesson ? tr('asLessonSub') : '', href, minutes: Number(it.m) || 0,
        done: auto || !!tp.done[key] };
    });
    // today's slice: unfinished items in plan order (max 5); finished ones stay counted in the week progress
    const open = all.filter(r => !r.done);
    const rows = open.slice(0, 5);
    if (!rows.length) rows.push.apply(rows, all.slice(-3));
    const done = all.length - open.length;
    // company shown = the one picked in 'Kế hoạch phỏng vấn' (interviewPlan) when set and still ahead; the assess plan keeps the company of the test it was built from
    const g = goal(), pick = g && g.days >= 0 && g.plan.company ? String(g.plan.company) : '';
    return { rows, head: tr('hAssess', { n, total, company: pick || plan.companyName || App.t('assess.card.general') }), chips: [],
      week: { done, total: all.length },
      more: { href: '#/assess', label: open.length > rows.length ? tr('moreInWeek', { n: open.length - rows.length }) + ' · ' + tr('openWeek') : tr('openWeek') } };
  }

  function jdToday() {
    const num = jdWeekNum(), weeks = jdWeeks(), w = weeks[num - 1] || {};
    const topic0 = (Array.isArray(w.topics) ? w.topics : [])[0];
    const done = (App.store.data.focusDone && App.store.data.focusDone[App.dayKey(Date.now())]) || {};
    const due = dueItems().filter(x => String(x.id).indexOf('algo-') !== 0).slice(0, 10);
    const lessons = topic0 ? App.lite('lessons').filter(l => l.track === topic0) : [];
    const lesson = lessons.find(l => App.store.getStatus(l.id) !== 'known') || lessons[0];
    const rows = [
      { key: 't1', icon: due.length ? '🔁' : '🃏', title: due.length ? tr('jdReview') : tr('jdNew'),
        href: due.length ? '#/flash/due' : (topic0 ? '#/flash/' + encodeURIComponent(topic0) : '#/flash'), minutes: 15 },
      { key: 't2', icon: '📘', title: lesson ? tr('jdLesson', { t: lesson.title }) : tr('jdTopic'),
        href: lesson ? '#/learn/' + encodeURIComponent(lesson.id) : (topic0 ? '#/bank/' + encodeURIComponent(topic0) : '#/bank'), minutes: lesson ? (lesson.minutes || 25) : 20 },
      isWeekend() ? { key: 't3', icon: '🎯', title: tr('jdMock'), href: '#/mock', minutes: 30 }
        : { key: 't3', icon: '🧩', title: tr('jdAlgo'), href: '#/algo', minutes: 30 },
    ].map(r => Object.assign(r, { tick: 'focus', sub: '', done: !!done[r.key] }));
    return { rows, head: tr('hJd', { n: num, total: weeks.length || 20, title: w.title || '' }), chips: [],
      more: { href: '#/roadmap/jd', label: tr('jdFull') } };
  }

  function srsToday() {
    const tp = ensurePlan(false);
    const rows = (tp.items || []).map(it => ({ it, v: planItemView(it) })).filter(x => x.v).map(x => {
      const key = itemKey(x.it);
      const it = x.it;
      let auto = false;
      if (it.kind === 'review' || it.kind === 'core') {
        auto = allGraded(it.ids);
      } else if (it.kind === 'lesson' || it.kind === 'algo' || it.kind === 'sd') {
        auto = knownOrGraded(it.id);
      } else if (it.kind === 'speak') {
        auto = gradedToday(it.drill || it.q || '');
      } else if (it.kind === 'mock') {
        auto = dailyCount('mock') > 0;
      } else if (it.kind === 'quiz') {
        auto = dailyCount('quiz') > 0;
      }
      return { key, tick: 'plan', icon: x.v.icon, title: x.v.title, sub: x.v.sub, lang: x.v.lang, href: x.v.href,
        minutes: x.it.minutes || 0, done: auto || !!(tp.done && tp.done[key]) };
    });
    return { rows, head: tr('hSrs'), chips: [], srs: true };
  }

  function todayData(src) {
    if (src === 'job') return jobToday();
    if (src === 'assess') return assessToday();
    if (src === 'jd') return jdToday();
    return srsToday();
  }

  function pomoLabel(pomo) {
    if (pomo.running) return tr('pomoPause');
    return pomo.left === POMO || pomo.left <= 0 ? tr('pomoStart') : tr('pomoResume');
  }
  const POMO = 25 * 60;
  const clock = s => String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0') + ':' + String(Math.max(0, s) % 60).padStart(2, '0');
  let quotePick = Math.random();

  function srcName(s) { return tr('src.' + s); }
  // compact link under today's tasks to the whole due queue (#/review: questions, algos, lessons, labs, bugs)
  function reviewLine() {
    const n = App.review ? App.review.count() : 0;
    return n ? '<p class="db-today-more small"><a href="#/review">🔁 ' + App.esc(tr('reviewAll', { n })) + ' →</a></p>' : '';
  }

  /** Số câu hỏi thêm trong 14 ngày qua (window.ADDED, js/data/added-dates.js; nhóm 'added' nạp cùng route). */
  function newQuestionCount() {
    const A = window.ADDED; if (!A) return 0;
    const cut = App.dayKey(Date.now() - 14 * App.DAY);
    let n = 0;
    Object.keys(A).forEach(d => { if (d >= cut) n += String(A[d]).split(' ').filter(Boolean).length; });
    return n;
  }
  function newLine() {
    const n = newQuestionCount();
    return n ? '<p class="db-today-more small"><a href="#/bank/new">🆕 ' + App.esc(tr('newQs', { n })) + ' →</a></p>' : '';
  }

  // ---------- game (App.game, spec 5.2 of docs/superpowers/specs/2026-12-31-game-learning-design.md) ----------
  const todayDaily = () => (App.store.data.daily || {})[App.dayKey(Date.now())] || {};
  // head of the Hôm nay card: XP today / daily goal, streak, level
  function xpHeadHtml() {
    const G = App.game;
    if (!G) return '';
    const x = G.xpToday(), g = G.goal(), n = G.streak();
    return '<div class="db-xp">' +
      '<div class="progress db-xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + g + '" aria-valuenow="' + Math.min(x, g) + '" aria-label="' + App.esc(tr('xpAria', { x, g })) + '">' +
        '<i class="accent" style="width:' + Math.min(100, pct(x, g)) + '%"></i></div>' +
      '<span class="db-xp-n small">' + App.esc(tr('xpToday', { x, g })) + '</span>' +
      '<span class="db-xp-st small" title="' + App.esc(tr('streakDays', { n })) + '">🔥 ' + n + ' · ' + App.esc(tr('level', { n: G.level().level })) + '</span>' +
    '</div>';
  }
  // first row: today's Trận tối, from the session #/play keeps in localStorage ({day, part}; part 4 = done).
  // Only once the play view ships (DATA_MANIFEST.views): before that #/play falls back to this page, a dead "Bắt đầu".
  const PLAY_KEY = 'sjp.play.session';
  const playOn = () => ((window.DATA_MANIFEST || {}).views || []).indexOf('play') >= 0;
  function playRow() {
    let ses = null;
    try { ses = JSON.parse(lsGet(PLAY_KEY)); } catch (e) { ses = null; }
    const part = ses && ses.day === App.dayKey(Date.now()) ? Number(ses.part) || 0 : 0;
    const due = App.dueItems({ kinds: ['lesson'] }).length;
    const state = part >= 4 ? tr('playDone') : part > 0 ? tr('playPart', { n: part }) : tr('playNew');
    return { key: 'play', icon: '🌙', title: tr('play'), sub: state + (due ? ' · ' + tr('playDue', { n: due }) : ''), href: '#/play', minutes: 30, done: part >= 4 };
  }
  // "+XP" hint of a task: outside-game XP it usually earns (game.js dayXp: self-grade 1, +2 more when known; quiz 10;
  // mock / AI interview / system design 15; algorithm 10 + known; a lesson: known + each exercise like an algorithm)
  const XP_BY_ROUTE = { flash: 20, bank: 10, jobs: 10, quiz: 10, mock: 15, interview: 15, sd: 15, algo: 13, speak: 2 };
  function rowXp(r) {
    const m = /^#\/([a-z]+)\/?([^/?]*)/.exec(r.href || '');
    if (!m) return 0;
    if (m[1] !== 'learn') return XP_BY_ROUTE[m[1]] || 0;
    const id = decodeURIComponent(m[2]), l = id && App.lite('lessons').find(x => x.id === id);
    return l ? 3 + 13 * (l.exercises ? l.exercises.length : l.ex || 0) : 0;
  }

  function todayHtml(pomo, menuOpen) {
    const src = currentSource();
    const d = todayData(src);
    const rows = (playOn() ? [playRow()] : []).concat(d.rows);
    const G = App.game, td = todayDaily();
    let room = G ? Math.max(0, G.OUTSIDE_CAP - (G.xpToday() - Math.max(0, +td.xp || 0))) : 0;   // left of the shared outside cap
    const done = rows.filter(r => r.done).length;
    const open = rows.filter(r => !r.done);
    const mins = open.reduce((s, r) => s + (r.minutes || 0), 0);
    const p = d.week ? pct(d.week.done, d.week.total) : pct(done, rows.length);
    const first = open[0];
    const h = new Date().getHours();
    const hello = h < 11 ? tr('morning') : h < 18 ? tr('afternoon') : tr('evening');
    const g = goal();
    const countdown = g && g.days > 0 ? (g.plan.company ? tr('daysLeftAt', { n: g.days, company: App.esc(g.plan.company) }) : tr('daysLeft', { n: g.days })) : '';
    const quotes = App.t('dash.quotes');
    const quote = Array.isArray(quotes) && quotes.length ? quotes[Math.floor(quotePick * quotes.length)] : '';
    const meta = d.week ? tr('weekMeta', { done: d.week.done, total: d.week.total, m: mins })
      : tr('todayMeta', { done, total: rows.length, m: mins });

    const list = (rows.length ? '<ol class="db-tasks">' + rows.map(r => {
      const isNext = first && r.key === first.key;
      const attr = r.tick === 'focus' ? 'data-focus-done' : 'data-plan-done';
      const xp = r.tick && !r.done ? Math.min(rowXp(r), room) : 0;   // Trận tối (no tick): in-game XP, not estimated
      room -= xp;   // one cap for all rows: the open tasks, in order, share what is left
      return '<li class="db-task' + (r.done ? ' is-done' : '') + (isNext ? ' is-next' : '') + '">' +
        '<label class="db-check"><input type="checkbox" ' + (r.tick ? attr + '="' + App.esc(r.key) + '"' : 'disabled') + (r.done ? ' checked' : '') +
          ' aria-label="' + App.esc(r.tick ? tr('doneAria', { title: r.title }) : r.title + ': ' + r.sub) + '"><span aria-hidden="true">' + App.esc(r.icon) + '</span></label>' +
        '<a class="db-task-body" href="' + App.esc(r.href) + '"><b>' + App.esc(r.title) + '</b>' +
          (r.sub ? '<span class="db-dim small"' + (r.lang ? ' lang="' + App.esc(r.lang) + '"' : '') + '>' + App.esc(r.sub) + '</span>' : '') + '</a>' +
        (xp ? '<span class="db-xp-hint" title="' + App.esc(tr('xpHintTitle', { cap: G.OUTSIDE_CAP })) + '">' + App.esc(tr('xpHint', { n: xp })) + '</span>' : '') +
        (r.minutes ? '<span class="badge">' + tr('duration', { n: r.minutes }) + '</span>' : '') +
      '</li>';
    }).join('') + '</ol>' : '') + (d.rows.length ? ''
      : '<div class="db-today-empty"><p class="db-dim">' + tr('emptyPlan') + ' ' + tr('emptyHint') + '</p>' +
        '<div class="row"><a class="btn sm" href="#/assess">' + App.esc(App.t('assess.card.cta')) + '</a><a class="btn sm" href="#/path">' + tr('openPath') + '</a></div></div>');

    const cta = first
      ? '<a class="btn primary lg db-today-start" data-today-start href="' + App.esc(first.href) + '">' + tr('start') + ' <kbd>N</kbd></a>'
      : '<a class="btn lg db-today-start" data-today-start href="' + (dueItems().length ? '#/flash/due' : '#/bank') + '">' + tr('doMore') + ' <kbd>N</kbd></a>';

    const avail = SOURCES.filter(sourceAvailable);
    const picked = pickedSource();
    const chip = (val, label, active) => '<button type="button" class="chip' + (active ? ' active' : '') + '" data-src="' + val + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + App.esc(label) + '</button>';
    const menu = '<div class="db-src-menu chips" data-src-menu' + (menuOpen ? '' : ' hidden') + ' role="group" aria-label="' + App.esc(tr('srcChangeAria')) + '">' +
      chip('auto', tr('srcAuto', { src: srcName(autoSource()) }), !picked || !sourceAvailable(picked)) +
      avail.map(s => chip(s, srcName(s), picked === s && sourceAvailable(s))).join('') +
      (!jdEnabled() && window.JD_PLAN ? '<button type="button" class="chip" data-start-jd>' + App.esc(tr('src.jdOff')) + '</button>' : '') +
    '</div>';

    let core = '';
    if (d.srs) {
      const cs = coreStats();
      if (cs.total) {
        const per = corePerDay();
        const opts = [2, 3, 4, 5, 6, 8].map(n => '<option value="' + n + '"' + (n === per ? ' selected' : '') + '>' + n + '</option>').join('');
        core = '<div class="db-core-line small"><span>' + tr('coreTitle') + ' ' + tr('coreProgress', { known: cs.known, total: cs.total }) + '</span>' +
          '<label class="db-core-per"><span class="db-dim">' + tr('corePerDay') + '</span>' +
          '<select class="select" data-core-perday aria-label="' + App.esc(tr('corePerDay')) + '">' + opts + '</select></label>' +
          '<button type="button" class="btn ghost sm" data-plan-change aria-label="' + App.esc(tr('changePlanAria')) + '">🔀 ' + tr('changePlan') + '</button></div>';
      }
    }

    return '<section class="card db-today" aria-labelledby="db-today-h">' +
      xpHeadHtml() +
      '<div class="db-today-top">' +
        '<div class="db-today-txt">' +
          '<p class="db-hello">' + hello + ' 👋' + (countdown ? ' · <span class="db-countdown">' + countdown + '</span>' : '') + '</p>' +
          '<h1 id="db-today-h"><span class="db-today-k">' + tr('todayTitle') + '</span> ' + App.esc(d.head) + '</h1>' +
          '<p class="db-planline small"><span class="db-dim-i">' + App.esc(tr('planLine', { src: srcName(src) })) + '</span> · <a href="#/plan">' + App.esc(tr('planLink')) + '</a></p>' +
          ((d.chips && d.chips.length) ? '<div class="db-today-chips">' + d.chips.map(c => '<span class="badge accent">' + App.esc(c) + '</span>').join('') + '</div>' : '') +
          '<p class="db-today-meta">' + App.esc(meta) + (d.note ? ' · ' + App.esc(d.note) : '') + '</p>' +
        '</div>' +
        '<div class="db-today-cta">' + cta + '</div>' +
      '</div>' +
      '<div class="progress db-today-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><i class="accent" style="width:' + p + '%"></i></div>' +
      list +
      (G && td.goal === 1 ? '<p class="db-celebrate">' + App.esc(tr('missionDone', { n: G.streak() })) + '</p>' : '') +
      (d.more ? '<p class="db-today-more small"><a href="' + App.esc(d.more.href) + '">' + App.esc(d.more.label) + ' →</a></p>' : '') +
      reviewLine() +
      newLine() +
      core +
      '<div class="db-today-foot">' +
        '<span class="db-src small"><span class="db-dim-i">' + tr('srcLabel') + ':</span> <b>' + App.esc(srcName(src)) + '</b> · ' +
          '<button type="button" class="db-linkbtn" data-src-toggle aria-expanded="' + (menuOpen ? 'true' : 'false') + '" aria-label="' + App.esc(tr('srcChangeAria')) + '">' + tr('srcChange') + '</button></span>' +
        '<div class="db-pomo"><span class="db-pomo-time" data-pomo-time>' + clock(pomo.left) + '</span>' +
          '<button type="button" class="btn ghost sm" data-pomo-toggle>' + pomoLabel(pomo) + '</button>' +
          '<button type="button" class="btn ghost sm" data-pomo-reset aria-label="' + App.esc(tr('pomoReset')) + '" title="' + App.esc(tr('pomoReset')) + '">↺</button></div>' +
        '<button type="button" class="btn ghost sm db-focus-btn" data-focus-toggle aria-pressed="' + (focusModeOn() ? 'true' : 'false') + '">' +
          (focusModeOn() ? tr('focusOn') : tr('focusOff')) + ' <kbd>F</kbd></button>' +
      '</div>' +
      menu +
      '<p class="db-pomo-msg small" data-pomo-msg hidden>' + tr('pomoDone') + '</p>' +
      (quote ? '<p class="db-quote">“' + App.esc(quote) + '”</p>' : '') +
    '</section>';
  }

  // ---------- new user: nothing studied, no assess, no job, no JD plan ----------
  const ONBOARD_KEY = 'dash.onboarded';
  function isNewUser() {
    if (lsGet(ONBOARD_KEY) === '1') return false;
    const d = App.store.data;
    if (Object.keys(d.progress || {}).length) return false;
    const daily = d.daily || {};
    if (Object.keys(daily).some(k => { const x = daily[k] || {}; return (x.review || 0) + (x.known || 0) + (x.quiz || 0) + (x.mock || 0) + (x.algo || 0) > 0; })) return false;
    const a = d.assess;
    if (a && typeof a === 'object' && (a.plan || (Array.isArray(a.history) && a.history.length))) return false;
    if ((d.jobs || []).some(j => j && !j.deleted)) return false;
    if ((d.roadmap || {}).plan === 'jd') return false;
    if ((d.quizHistory || []).length || (d.mockHistory || []).length) return false;
    return true;
  }
  function onboardHtml() {
    const step = (n, icon, title, sub, href) => '<li><a class="db-ob-step" href="' + href + '"><span class="db-ob-n" aria-hidden="true">' + n + '</span>' +
      '<span class="db-ob-body"><b>' + icon + ' ' + title + '</b><span class="db-dim small">' + sub + '</span></span><span class="db-ob-go" aria-hidden="true">→</span></a></li>';
    return '<section class="card db-today db-onboard" aria-labelledby="db-ob-h">' +
      '<p class="db-hello">' + tr('obHello') + ' 👋</p>' +
      '<h1 id="db-ob-h">' + tr('obTitle') + '</h1>' +
      '<p class="db-dim">' + tr('obText') + '</p>' +
      '<ol class="db-ob-steps">' +
        step(1, '🎯', tr('ob1'), tr('ob1Sub'), '#/assess') +
        step(2, '💼', tr('ob2'), tr('ob2Sub'), '#/jobs') +
        step(3, '🗺️', tr('ob3'), tr('ob3Sub'), '#/path') +
      '</ol>' +
      '<div class="db-ob-actions"><a class="btn primary lg" data-today-start href="#/assess">' + tr('obStart') + ' <kbd>N</kbd></a>' +
        '<a class="db-ob-skip" href="#/path" data-ob-skip>' + tr('obSkip') + '</a></div>' +
    '</section>';
  }

  // ---------- compact stats row ----------
  function statsHtml(st) {
    const streak = App.game ? App.game.streak() : App.store.streak();
    const today = App.store.day() || {};
    let week = 0;
    for (let i = 0; i < 7; i++) week += (App.store.day(App.dayKey(Date.now() - i * DAY)) || {}).minutes || 0;
    const due = App.review ? App.review.count() : dueItems().length;   // every kind due (#/review), not just questions + algos
    const readiness = pct(st.known, st.total);
    let tier = 0;
    TIERS.forEach((v, i) => { if (readiness >= v) tier = i; });
    const cell = (ico, num, lbl, extra, href) => (href ? '<a class="db-stat" href="' + href + '">' : '<div class="db-stat">') +
      '<span class="db-stat-ico" aria-hidden="true">' + ico + '</span><span class="db-stat-txt"><b class="db-stat-num">' + num + '</b>' +
      '<span class="db-stat-lbl">' + lbl + '</span>' + (extra ? '<span class="db-stat-x">' + extra + '</span>' : '') + '</span>' + (href ? '</a>' : '</div>');
    return '<section class="db-stats" aria-label="' + App.esc(tr('statsAria')) + '">' +
      cell('🔥', String(streak), streak ? tr('streak') : tr('streakZero'), '') +
      cell('✅', st.known + '<small>/' + st.total + '</small>', tr('known'),
        tr('tier' + tier) + (today.known ? ' · <em class="db-up">' + tr('knownToday', { n: today.known }) + '</em>' : '')) +
      cell('🔁', String(due), tr('stDue'), '', '#/review') +
      cell('⏱️', String(week), tr('stWeek'), tr('stTodayMin', { n: today.minutes || 0 })) +
    '</section>';
  }

  // ---------- streak freeze used (App.game, auto on open or after the first sync): note once per frozen day ----------
  const FREEZE_KEY = 'sjp.game.freezeNote';   // last frozen day already announced on this device
  let freezeN = 0;   // cards announced but not dismissed yet: kept across a same-route re-render (sync, language)
  function freezeCheck() {   // true when a frozen day was announced now
    if (!App.game) return false;
    App.game.maybeApplyFreeze();
    const D = App.store.data.daily || {}, last = lsGet(FREEZE_KEY) || '';
    const days = [1, 2].map(i => App.dayKey(Date.now() - i * DAY))
      .filter(k => k > last && (D[k] || {}).freeze === 1 && !App.game.isGoalDay(k));   // goal day: card refunded
    if (!days.length) return false;
    lsSet(FREEZE_KEY, days[0]);
    freezeN += days.length;
    return true;
  }
  function freezeHtml(n) {
    return '<p class="db-freeze" role="status"><span aria-hidden="true">🧊</span><span class="db-freeze-txt">' + App.esc(tr('freezeNote', { n })) + '</span>' +
      '<button type="button" class="btn ghost sm" data-freeze-close aria-label="' + App.esc(tr('freezeClose')) + '">✕</button></p>';
  }

  // ---------- first visit after the game launch: level and XP derived from past study (App.game.firstRun, once per device) ----------
  let welcome = null;   // {level, xp}: kept across a same-route re-render until dismissed or the page is left
  function welcomeCheck() {   // true when the welcome appeared now
    if (!App.game || welcome) return false;
    const r = App.game.firstRun();
    if (!r || !(r.xp > 0)) return false;
    welcome = r;
    return true;
  }
  function welcomeHtml(w) {
    return '<p class="db-welcome" role="status"><span aria-hidden="true">🎮</span><span class="db-freeze-txt">' + App.esc(tr('welcome', { n: w.level, x: w.xp })) + '</span>' +
      '<button type="button" class="btn ghost sm" data-welcome-close aria-label="' + App.esc(tr('freezeClose')) + '">✕</button></p>';
  }

  // ---------- shortcuts: 8 most useful sections (labels reuse the nav i18n keys) ----------
  const SHORTCUTS = [['bank', '#/bank'], ['flash', '#/flash'], ['quiz', '#/quiz'], ['algo', '#/algo'],
    ['interview', '#/interview'], ['mock', '#/mock'], ['labs', '#/labs'], ['path', '#/path']];
  function shortcutsHtml() {
    return '<section class="db-short" aria-labelledby="db-short-h"><h2 id="db-short-h">' + tr('shortTitle') + '</h2>' +
      '<div class="db-short-grid">' + SHORTCUTS.map(([k, href]) => {
        const label = App.t('nav.' + k), desc = App.t('navd.' + k);
        const m = /^(\S+)\s+(.*)$/.exec(label);   // nav labels start with an emoji: split it into the tile icon
        const icon = m && !/[A-Za-zÀ-ỹ0-9]/.test(m[1]) ? m[1] : '•';
        const name = m && icon !== '•' ? m[2] : label;
        return '<a class="db-tile" href="' + href + '"><span class="db-tile-ico" aria-hidden="true">' + App.esc(icon) + '</span>' +
          '<span class="db-tile-txt"><b>' + App.esc(name) + '</b>' + (desc !== 'navd.' + k ? '<span class="db-dim small">' + App.esc(desc) + '</span>' : '') + '</span></a>';
      }).join('') + '</div></section>';
  }

  App.registerView('dashboard', {
    get title() { return App.t('dash.title'); },
    render(root) {
      quotePick = Math.random();
      invalidateMemo();
      const hash = location.hash;
      try { freezeCheck(); } catch (e) { console.error(e); }
      try { welcomeCheck(); } catch (e) { console.error(e); }
      const pomo = { left: POMO, id: null, running: false };
      let editing = false, editingCareer = false, menuOpen = false;
      const getDetails = (id) => {
        if (id === 'plan') return goalHtml(editing) + careerHtml(editingCareer);
        if (id === 'topics') return sectionsHtml();
        if (id === 'history') return bottomHtml();
        if (id === 'week') return weekHtml();
        return '';
      };

      const paint = () => {
        invalidateMemo();
        let body;
        try {
          const dOpen = (id) => lsGet('dash.open.' + id) === 'true';
          // Only build a panel's content when it is actually open: weekHtml/sectionsHtml/bottomHtml
          // each scan the whole bank, so computing them for closed <details> wasted the first paint.
          const details = (id, title) => {
            const open = dOpen(id);
            return '<details class="dash-more" data-id="' + id + '"' + (open ? ' open' : '') + '>' +
                '<summary>' + App.esc(title) + '</summary><div data-lazy-content>' + (open ? getDetails(id) : '') + '</div></details>';
          };
          const fresh = isNewUser();
          const focus = focusModeOn() && !fresh;
          body = (freezeN ? freezeHtml(freezeN) : '') + (welcome ? welcomeHtml(welcome) : '') + (fresh ? onboardHtml() : todayHtml(pomo, menuOpen)) +
            (focus ? '' :
              (fresh ? '' : statsHtml(stats())) +
              shortcutsHtml() +
              '<div class="db-more">' +
                details('week', tr('more.week')) +
                details('plan', tr('more.plan')) +
                details('topics', tr('more.topics')) +
                details('history', tr('more.history')) +
              '</div>');
        } catch (e) {
          body = '<section class="card db-empty"><span class="db-empty-ico">⚠️</span><b>' + App.esc(App.t('app.error.render')) + '</b>' +
            '<span class="db-dim small">' + App.esc(e.message || String(e)) + '</span></section>';
        }
        root.innerHTML = body;
        root.classList.toggle('db-focused', focusModeOn());
      };
      const refreshDetails = id => {
        const box = root.querySelector('details.dash-more[data-id="' + id + '"] [data-lazy-content]');
        if (box) { invalidateMemo(); box.innerHTML = getDetails(id); }
      };
      const paintPomo = () => {
        const time = root.querySelector('[data-pomo-time]');
        if (time) time.textContent = clock(pomo.left);
        const btn = root.querySelector('[data-pomo-toggle]');
        if (btn) btn.textContent = pomoLabel(pomo);
        const msg = root.querySelector('[data-pomo-msg]');
        if (msg) msg.hidden = pomo.left > 0;
      };
      const stopPomo = () => { if (pomo.id) clearInterval(pomo.id); pomo.id = null; pomo.running = false; };
      const refreshToday = () => {
        invalidateMemo();
        const card = root.querySelector('.db-today');
        if (card) card.outerHTML = todayHtml(pomo, menuOpen);
        paintPomo();
      };
      const toggleFocus = () => {
        App.store.data.focusMode = !focusModeOn();
        App.store.save();
        paint();
        paintPomo();
      };
      paint();

      // Phím tắt: N = bắt đầu việc tiếp theo, F = chỉ hiện thẻ "Hôm nay"
      const offKey = App.onKey(e => {
        if (e.key === 'n' || e.key === 'N') {
          const next = root.querySelector('[data-today-start]');
          if (next) next.click();
        }
        if (e.key === 'f' || e.key === 'F') toggleFocus();
      });

      const onSubmit = e => {
        const cf = e.target.closest('[data-career-form]');
        if (cf) {
          e.preventDefault();
          const v = new FormData(cf);
          const num = k => Math.max(0, Math.min(1000, Number(v.get(k)) || 0));
          App.store.data.careerGoal = { role: String(v.get('role') || '').trim().slice(0, 80), now: num('now'), target: num('target'), updatedAt: Date.now() };
          App.store.save();
          editingCareer = false;
          refreshDetails('plan');
          return;
        }
        const form = e.target.closest('[data-goal-form]');
        if (!form) return;
        e.preventDefault();
        const v = new FormData(form);
        App.store.data.interviewPlan = { date: String(v.get('date') || ''), company: String(v.get('company') || '').trim(), round: (App.store.data.interviewPlan || {}).round || 'technical', updatedAt: Date.now() };
        App.store.save();
        editing = false;
        refreshDetails('plan');
        refreshToday();   // countdown line in the Hôm nay card
      };
      const onChange = e => {
        const per = e.target.closest('[data-core-perday]');
        if (per) {
          const n = Math.max(2, Math.min(8, Number(per.value) || 4));
          App.store.data.corePlan = Object.assign({}, App.store.data.corePlan, { perDay: n, updatedAt: Date.now() });
          App.store.save();
          // rebuild today's plan with the new count, keeping what is already ticked
          ensurePlan(true);
          refreshToday();
          return;
        }
        const fd = e.target.closest('[data-focus-done]');
        if (fd) {
          const key = fd.getAttribute('data-focus-done');
          const dayKey = App.dayKey(Date.now());
          App.store.data.focusDone = App.store.data.focusDone || {};
          App.store.data.focusDone[dayKey] = App.store.data.focusDone[dayKey] || {};
          if (fd.checked) App.store.data.focusDone[dayKey][key] = true; else delete App.store.data.focusDone[dayKey][key];
          App.store.save();
          refreshToday();
          return;
        }
        const cb = e.target.closest('[data-plan-done]');
        if (!cb) return;
        const tp = ensurePlan(false), key = cb.getAttribute('data-plan-done');
        if (cb.checked) tp.done[key] = true; else delete tp.done[key];
        App.store.save();
        refreshToday();
      };
      const onClick = e => {
        const t = e.target;
        if (t.closest('[data-freeze-close]')) { freezeN = 0; const n = root.querySelector('.db-freeze'); if (n) n.remove(); return; }
        if (t.closest('[data-welcome-close]')) { welcome = null; const n = root.querySelector('.db-welcome'); if (n) n.remove(); return; }
        if (t.closest('[data-plan-change]')) { ensurePlan(true); refreshToday(); return; }
        if (t.closest('[data-pomo-toggle]')) {
          if (pomo.running) stopPomo();
          else {
            if (pomo.left <= 0) pomo.left = POMO;
            pomo.running = true;
            pomo.id = setInterval(() => { pomo.left -= 1; if (pomo.left <= 0) stopPomo(); paintPomo(); }, 1000);
          }
          paintPomo();
          return;
        }
        if (t.closest('[data-pomo-reset]')) { stopPomo(); pomo.left = POMO; paintPomo(); return; }
        if (t.closest('[data-src-toggle]')) { menuOpen = !menuOpen; refreshToday(); return; }
        const srcBtn = t.closest('[data-src]');
        if (srcBtn) {
          const s = srcBtn.getAttribute('data-src');
          if (s === 'auto') { try { localStorage.removeItem(SRC_KEY); } catch (err) { /* storage blocked */ } } else lsSet(SRC_KEY, s);
          menuOpen = false;
          refreshToday();
          return;
        }
        if (t.closest('[data-start-jd]')) { lsSet(SRC_KEY, 'jd'); startJdPlan(); return; }
        if (t.closest('[data-ob-skip]')) { lsSet(ONBOARD_KEY, '1'); return; }   // the link still navigates to #/path
        if (t.closest('[data-focus-toggle]')) { toggleFocus(); return; }
        if (t.closest('[data-goal-edit]')) { editing = true; refreshDetails('plan'); return; }
        if (t.closest('[data-career-edit]')) { editingCareer = true; refreshDetails('plan'); return; }
        if (t.closest('[data-goal-clear]')) {
          App.store.data.interviewPlan = { deleted: true, updatedAt: Date.now() };   // marker so sync does not bring it back
          App.store.save();
          editing = false;
          refreshDetails('plan');
          refreshToday();
          return;
        }
        // <details> panels: remember open/closed, build the content lazily on first open
        const sum = t.closest('details.dash-more > summary');
        if (sum) {
          const det = sum.parentElement, willOpen = !det.open;
          lsSet('dash.open.' + det.dataset.id, String(willOpen));
          if (willOpen) {
            const cont = det.querySelector('[data-lazy-content]');
            if (cont && !cont.innerHTML) { invalidateMemo(); cont.innerHTML = getDetails(det.dataset.id); }
          }
        }
      };
      root.addEventListener('submit', onSubmit);
      root.addEventListener('change', onChange);
      root.addEventListener('click', onClick);
      // signed in: game.js applies a freeze (and gives the first-run welcome) only after the first sync of the page ('idle'), i.e. after this render
      const offSync = App.sync && App.sync.onStatus ? App.sync.onStatus(s => {
        if (s.status !== 'idle') return;
        try { if (welcomeCheck() && !root.querySelector('.db-welcome')) root.insertAdjacentHTML('afterbegin', welcomeHtml(welcome)); } catch (e) { console.error(e); }
        try { if (!freezeCheck()) return; } catch (e) { console.error(e); return; }
        const old = root.querySelector('.db-freeze');
        if (old) old.remove();
        root.insertAdjacentHTML('afterbegin', freezeHtml(freezeN));
      }) : null;
      return () => {
        if (offSync) offSync();
        if (location.hash !== hash) { freezeN = 0; welcome = null; }   // left the page: the notes were seen
        stopPomo();
        root.classList.remove('db-focused');
        root.removeEventListener('submit', onSubmit);
        root.removeEventListener('change', onChange);
        root.removeEventListener('click', onClick);
        offKey();
      };
    },
  });
})();
