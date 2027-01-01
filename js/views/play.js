/*
 * View "play" (#/play): Trận tối, today's ~30-minute game session, phone first (spec 5.2 of
 * docs/superpowers/specs/2026-12-31-game-learning-design.md, plan docs/superpowers/plans/2026-12-31-game-learning.md).
 *   #/play       home: XP today / goal, streak, level, track picker, the 3 parts, start / continue, daily goal, reminder,
 *                nights played this week (N/5), the 12 badges
 *   #/play/map   track map (plan Task 11; a "coming soon" note until then)
 * Session (this device only, never synced): localStorage 'sjp.play.session' = {day, part, review, lesson, boss, xp};
 * part 0 = not started, 1-3 = in part N, 4 = done; another day starts fresh. The dashboard "Hôm nay" card reads its
 * {day, part}. XP, level, streak, goal and the next lesson come from App.game (js/core/game.js) only.
 * Parts: 1 Ôn nhanh (runReview; a lesson graded 0 right can be relearned there with part 2's cards, "Học lại theo
 * thẻ"), 2 Màn mới theo thẻ (runLesson: the lesson cut into cards, each with a recall action, the track's hands-on
 * steps (window.LESSON_STEPS, spec 5.5: predict / order / tapline / blank) played after their card,
 * hearts + combo), 3 Boss phỏng vấn (runBoss: one interview question of the lesson, self-graded); then the run's
 * summary (renderEnd: XP, level, streak, new badges).
 * A part plugs in as PARTS[i].run(ctx), ctx = {el, ses, n, alive(), save(), next(), keys, act, stop}; keys(e) gets the
 * shortcuts, act(name, el) the clicks on its other [data-act] buttons, stop() (optional) runs when the part leaves
 * the screen. A part without run shows a
 * placeholder that lets the player skip it. Route data: the light index; pathdata after the first render (next
 * lesson); a track's lesson file when a part needs it (loadTrack), part 2 its steps file (loadSteps). Pure helpers
 * for scripts/test-play.js: App.play.
 */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'play.title': 'Trận tối',
      'play.streak': 'Chuỗi {n} ngày', 'play.level': 'Lv {n}',
      'play.xpToday': '{x}/{g} XP hôm nay', 'play.xpAria': 'XP hôm nay: {x} trên mục tiêu {g}',
      'play.track': 'Đang học:', 'play.trackAuto': 'Tự động',
      'play.partsAria': 'Ba phần của trận hôm nay',
      'play.part.review': 'Ôn nhanh', 'play.part.lesson': 'Màn mới', 'play.part.boss': 'Boss',
      'play.reviewDue': '{n} bài đến hạn', 'play.reviewEmpty': 'Hàng ôn trống 🎉',
      'play.lessonN': 'Bài {n}', 'play.lessonNone': 'Bạn đã học hết bài hiện có 🎉', 'play.bossSub': '1 câu phỏng vấn',
      'play.noData': 'Chưa tải được danh sách bài học',
      'play.min': '~{n} phút', 'play.stateDone': 'Xong', 'play.stateNow': 'Đang chơi',
      'play.start': 'Bắt đầu', 'play.resume': 'Chơi tiếp · phần {n}/3',
      'play.doneToday': '✅ Xong trận hôm nay. Mai gặp lại!', 'play.more': 'Học thêm: {title}',
      'play.goalTitle': 'Mục tiêu mỗi ngày', 'play.goalAria': 'Chọn mục tiêu XP mỗi ngày', 'play.goalXp': '{n} XP',
      'play.goalHint': 'Đạt mục tiêu được +{n} XP và giữ chuỗi ngày. Một trận khoảng 30 phút ≈ 100 XP.',
      'play.remindAt': '⏰ Nhắc {t}', 'play.remindTime': 'Giờ nhắc', 'play.remindGet': 'Tải file lịch (.ics)',
      'play.remindHint': 'Mở file bằng ứng dụng Lịch để được nhắc mỗi ngày vào giờ này.',
      'play.icsTitle': 'Trận tối · Senior Java Prep',
      'play.icsDesc': 'Đến giờ Trận tối: ôn nhanh, học một bài mới, đánh boss phỏng vấn (khoảng 30 phút).',
      'play.freeze': 'Đã dùng {n} thẻ đóng băng — chuỗi được giữ',
      'play.back': '← Trận tối', 'play.partOf': 'Phần {n}/3',
      'play.soon': 'Phần này đang được hoàn thiện. Tạm thời bạn có thể bỏ qua để sang phần sau.',
      'play.skip': 'Bỏ qua phần này', 'play.partKbd': '<kbd>Enter</kbd> tiếp · <kbd>Esc</kbd> về màn chính',
      'play.mapTitle': 'Bản đồ track', 'play.mapSoon': 'Bản đồ chương, sao và boss của từng track sắp có.', 'play.mapBack': '← Về Trận tối',
      'play.mapLink': 'Bản đồ chương', 'play.mapDesc': 'Chương = khối bài trên lộ trình (hoặc ngoài lộ trình theo track). ● đã xong / ◐ đang ôn / ○ chưa học. Boss mở khi chương xong ≥ 80%.',
      'map.done': 'Đã xong', 'map.current': 'Đang học', 'map.ready': 'Sẵn sàng', 'map.locked': 'Khoá (học chương trước)',
      'map.star': '{n}/{m} sao', 'map.boss': 'Boss: {title}', 'map.bossReady': 'Boss đã mở', 'map.bossWait': 'Boss mở khi xong ≥ 80% chương',
      'map.noBoss': 'Chưa có boss cho chương này', 'map.learn': 'Mở bài {title}',
      'mapState.known': 'đã xong', 'mapState.review': 'cần ôn', 'mapState.unknown': 'chưa biết', 'mapState.none': 'chưa đánh giá',
      'play.rv.loading': 'Đang tải bài ôn…', 'play.rv.count': 'Bài {i}/{n}', 'play.rv.q': 'Câu {i}/{n}',
      'play.rv.right': 'Đúng rồi!', 'play.rv.wrong': 'Chưa đúng.', 'play.rv.next': 'Tiếp',
      'play.rv.g.known': 'Nhớ tốt', 'play.rv.g.review': 'Còn mơ hồ', 'play.rv.g.unknown': 'Đã quên', 'play.rv.xp': '+{n} XP',
      'play.rv.relearn': 'Học lại theo thẻ', 'play.rv.trackFail': 'Không tải được bài {track}, bỏ qua',
      'play.rv.relearnHint': 'Chơi lại các thẻ của bài này ngay, không có thưởng bài mới.', 'play.rv.relearnTag': 'Học lại',
      'play.rv.relearned': 'Đã học lại', 'play.rv.relearnDone': 'Học lại xong: {title}', 'play.rv.relearnBack': 'Quay lại ôn nhanh',
      'play.rv.done': 'Xong phần ôn nhanh', 'play.rv.left': 'Còn {n} bài đến hạn, để mai',
      'play.rv.none': 'Hôm nay không có bài học nào đến hạn.', 'play.rv.code': '{n} màn code đến hạn — làm trên máy tính',
      'play.rv.toPart': 'Sang phần {n}',
      'play.rv.kbd': '<kbd>1</kbd>–<kbd>4</kbd> chọn đáp án · <kbd>Enter</kbd> tiếp · <kbd>Esc</kbd> về màn chính',
      'play.ls.loading': 'Đang tải bài học…', 'play.ls.retry': 'Thử lại',
      'play.ls.progress': 'Tiến độ màn: {i}/{n}', 'play.ls.hearts': 'Còn {n}/3 tim', 'play.ls.combo': 'Combo ×{m}',
      'play.ls.recall': 'Mục này nói gì? Thử tự nhớ hoặc đoán vài ý trước, rồi lật thẻ để đọc.',
      'play.ls.flip': 'Lật', 'play.ls.got': 'Nắm rồi', 'play.ls.again': 'Đọc lại', 'play.ls.second': 'Đọc lần 2',
      'play.ls.check': 'Trả lời câu hỏi', 'play.ls.extra': 'Đọc thêm nếu muốn, không cần nhớ.',
      'play.ls.q': 'Câu hỏi · {h}', 'play.ls.qTail': 'Câu hỏi tổng hợp',
      'play.ls.noHearts': 'Hết tim rồi, nhưng bạn vẫn học tiếp bình thường. Chỉ mất thưởng “Không mất tim”.',
      'play.ls.done': 'Xong màn: {title}', 'play.ls.right': '{r}/{n} câu đúng', 'play.ls.cards': '{n} thẻ',
      'play.ls.bonusNew': 'Bài mới +{n} XP', 'play.ls.bonusHeart': 'Không mất tim +{n} XP', 'play.ls.xp': 'Màn này: +{n} XP',
      'play.ls.wrongTitle': 'Câu trả lời sai — xem lại', 'play.ls.answer': 'Đáp án đúng:', 'play.ls.allRight': 'Không sai câu nào 👏',
      'play.ls.code': 'Màn code của bài này đang chờ bạn trên máy tính',
      'play.ls.kbdFront': '<kbd>Space</kbd> lật · <kbd>Esc</kbd> về màn chính',
      'play.ls.kbdBack': '<kbd>Enter</kbd> nắm rồi · <kbd>R</kbd> đọc lại · <kbd>Esc</kbd> về màn chính',
      'play.ls.try': 'Thử tay', 'play.ls.st': 'Thử tay · {h}', 'play.ls.stTail': 'Thử tay thêm',
      'play.ls.type.predict': 'Đoán kết quả', 'play.ls.type.order': 'Sắp xếp', 'play.ls.type.tapline': 'Tìm dòng lỗi',
      'play.ls.type.blank': 'Điền chỗ trống', 'play.ls.stCheck': 'Kiểm tra', 'play.ls.stReset': 'Làm lại',
      'play.ls.orderYours': 'Thứ tự của bạn', 'play.ls.orderEmpty': 'Chạm các dòng bên dưới theo đúng thứ tự.',
      'play.ls.orderPool': 'Các dòng còn lại', 'play.ls.orderBack': 'Bỏ dòng: {line}', 'play.ls.orderRight': 'Thứ tự đúng:',
      'play.ls.tapN': 'Chạm {n} dòng lỗi · đã chọn {k}/{n}', 'play.ls.codeLines': 'Các dòng code',
      'play.ls.hole': 'Ô trống {n}', 'play.ls.holeFix': 'Đáp án đúng:', 'play.ls.lineN': 'Dòng {n}',
      'play.ls.mkRight': 'đúng', 'play.ls.mkWrong': 'sai', 'play.ls.mkBad': 'dòng lỗi',
      'play.ls.kbdOrder': '<kbd>1</kbd>–<kbd>8</kbd> chọn dòng · <kbd>Backspace</kbd> bỏ dòng cuối · <kbd>Enter</kbd> kiểm tra · <kbd>Esc</kbd> về màn chính',
      'play.ls.kbdTap': '<kbd>1</kbd>–<kbd>9</kbd> chọn dòng · <kbd>Enter</kbd> kiểm tra · <kbd>Esc</kbd> về màn chính',
      'play.ls.kbdBlank': 'Trong ô trống: <kbd>Enter</kbd> sang ô tiếp theo, đủ ô thì kiểm tra',
      'play.bs.loading': 'Đang chuẩn bị boss…', 'play.bs.none': 'Hôm nay chưa có bài học nào để đánh boss.',
      'play.bs.meta': 'Boss phỏng vấn · {topic}', 'play.bs.explain': 'Giải thích bằng lời: {title}',
      'play.bs.fbNote': 'Không tải được câu hỏi phỏng vấn, dùng mục “Liên hệ phỏng vấn” của bài.',
      'play.bs.how': 'Trả lời như đang ngồi trước interviewer: nói, gõ ý chính, hoặc chỉ trả lời trong đầu.',
      'play.bs.answer': 'Câu trả lời của bạn (tuỳ chọn)', 'play.bs.placeholder': 'Gõ hoặc nói ý chính…',
      'play.bs.mic': 'Nói', 'play.bs.micStop': 'Dừng',
      'play.bs.inHead': 'Trả lời trong đầu', 'play.bs.reveal': 'Xong, xem tham chiếu',
      'play.bs.yours': 'Bạn trả lời:', 'play.bs.ref': 'Tham chiếu', 'play.bs.full': 'Xem đáp án đầy đủ',
      'play.bs.ai': 'Chấm bằng AI', 'play.bs.aiWait': 'AI đang chấm…', 'play.bs.aiNote': 'Tốn 1 lượt AI, không ảnh hưởng XP.',
      'play.bs.aiEmpty': 'Hãy nói hoặc gõ câu trả lời trước khi nhờ AI chấm.',
      'play.bs.self': 'Bạn tự chấm (1–5)',
      'play.bs.s1': 'Không nhớ', 'play.bs.s2': 'Ít ý', 'play.bs.s3': 'Được nửa', 'play.bs.s4': 'Khá đủ', 'play.bs.s5': 'Như mẫu',
      'play.bs.graded': 'Tự chấm {n}/5', 'play.bs.skip': 'Bỏ qua boss', 'play.bs.toEnd': 'Xem tổng kết',
      'play.bs.kbdAsk': '<kbd>M</kbd> bật/tắt mic · <kbd>Enter</kbd> xem tham chiếu · <kbd>Esc</kbd> về màn chính',
      'play.bs.kbdAskNoMic': '<kbd>Enter</kbd> xem tham chiếu · <kbd>Esc</kbd> về màn chính',
      'play.bs.kbdRef': '<kbd>1</kbd>–<kbd>5</kbd> tự chấm · <kbd>Esc</kbd> về màn chính',
      'play.bs.kbdEnd': '<kbd>Enter</kbd> xem tổng kết · <kbd>Esc</kbd> về màn chính',
      'play.end.title': 'Xong trận tối!', 'play.end.xp': 'Trận này: +{n} XP',
      'play.end.goal': 'Đạt mục tiêu hôm nay 🎯', 'play.end.goalLeft': 'Còn {n} XP nữa là đạt mục tiêu hôm nay',
      'play.end.toNext': 'Còn {n} XP lên Lv {l}', 'play.end.lvAria': 'Tiến độ lên Lv {l}: {x} trên {need} XP',
      'play.end.noStreak': 'Đạt mục tiêu hôm nay để bắt đầu chuỗi ngày', 'play.end.badges': 'Huy hiệu mới',
      'play.end.home': 'Về màn chính', 'play.end.kbd': '<kbd>Enter</kbd> về màn chính',
      'play.b.first-play': 'Trận tối đầu tiên', 'play.b.streak-3': 'Chuỗi 3 ngày', 'play.b.streak-7': 'Chuỗi 7 ngày',
      'play.b.streak-30': 'Chuỗi 30 ngày', 'play.b.lessons-10': '10 bài học xong', 'play.b.lessons-50': '50 bài học xong',
      'play.b.lessons-100': '100 bài học xong', 'play.b.clean-queue': 'Ôn sạch hàng đợi', 'play.b.stars3-10': '10 màn 3 sao',
      'play.b.boss-1': 'Boss chương đầu tiên', 'play.b.chapter-1': 'Hoàn thành một chương', 'play.b.track-1': 'Hoàn thành một track',
      'play.badges': 'Huy hiệu', 'play.badgeGot': 'Đã đạt', 'play.badgeNot': 'Chưa đạt:',
      'play.bh.first-play': 'Chơi xong một trận tối', 'play.bh.streak-3': 'Đạt mục tiêu 3 ngày liền',
      'play.bh.streak-7': 'Đạt mục tiêu 7 ngày liền', 'play.bh.streak-30': 'Đạt mục tiêu 30 ngày liền',
      'play.bh.lessons-10': 'Học xong 10 bài', 'play.bh.lessons-50': 'Học xong 50 bài', 'play.bh.lessons-100': 'Học xong 100 bài',
      'play.bh.clean-queue': 'Ôn hết bài đến hạn trong một trận', 'play.bh.stars3-10': 'Đạt 3 sao ở 10 màn code',
      'play.bh.boss-1': 'Qua một boss chương (bug hoặc kata) trên máy tính', 'play.bh.chapter-1': 'Học xong mọi bài của một chương',
      'play.bh.track-1': 'Học xong mọi bài của một track',
      'play.week': 'Tuần này: {n}/{m} tối', 'play.weekAria': 'Tuần này đã chơi {n} trên {m} tối',
      'play.weekHint': 'Mục tiêu {m} tối mỗi tuần, tính từ thứ Hai.',
    },
    en: {
      'play.title': 'Night run',
      'play.streak': '{n}-day streak', 'play.level': 'Lv {n}',
      'play.xpToday': '{x}/{g} XP today', 'play.xpAria': 'XP today: {x} of {g}',
      'play.track': 'Track:', 'play.trackAuto': 'Automatic',
      'play.partsAria': "The three parts of today's run",
      'play.part.review': 'Quick review', 'play.part.lesson': 'New level', 'play.part.boss': 'Boss',
      'play.reviewDue': '{n} lessons due', 'play.reviewEmpty': 'Review queue empty 🎉',
      'play.lessonN': 'Lesson {n}', 'play.lessonNone': 'You have finished every lesson so far 🎉', 'play.bossSub': '1 interview question',
      'play.noData': 'The lesson list did not load',
      'play.min': '~{n} min', 'play.stateDone': 'Done', 'play.stateNow': 'In progress',
      'play.start': 'Start', 'play.resume': 'Continue · part {n}/3',
      'play.doneToday': "✅ Today's run is done. See you tomorrow!", 'play.more': 'Learn more: {title}',
      'play.goalTitle': 'Daily goal', 'play.goalAria': 'Pick your daily XP goal', 'play.goalXp': '{n} XP',
      'play.goalHint': 'Reaching it earns +{n} XP and keeps your streak. One run of about 30 minutes ≈ 100 XP.',
      'play.remindAt': '⏰ Remind {t}', 'play.remindTime': 'Reminder time', 'play.remindGet': 'Download calendar file (.ics)',
      'play.remindHint': 'Open the file in your Calendar app to get a reminder every day at this time.',
      'play.icsTitle': 'Night run · Senior Java Prep',
      'play.icsDesc': 'Time for your Night run: quick review, one new lesson, an interview boss (about 30 minutes).',
      'play.freeze': 'Streak freeze used ({n}) — your streak is safe',
      'play.back': '← Night run', 'play.partOf': 'Part {n}/3',
      'play.soon': 'This part is still being built. For now you can skip to the next part.',
      'play.skip': 'Skip this part', 'play.partKbd': '<kbd>Enter</kbd> next · <kbd>Esc</kbd> back to the run',
      'play.mapTitle': 'Track map', 'play.mapSoon': 'A map of chapters, stars and bosses for each track is coming soon.', 'play.mapBack': '← Back to the Night run',
      'play.mapLink': 'Track map', 'play.mapDesc': 'Chapter = block of lessons on the path (or off-path by track). ● done / ◐ reviewing / ○ not started. Boss opens when the chapter is ≥ 80% done.',
      'map.done': 'Done', 'map.current': 'In progress', 'map.ready': 'Ready', 'map.locked': 'Locked (finish previous chapter)',
      'map.star': '{n}/{m} stars', 'map.boss': 'Boss: {title}', 'map.bossReady': 'Boss open', 'map.bossWait': 'Boss opens at ≥ 80% of chapter',
      'map.noBoss': 'No boss for this chapter yet', 'map.learn': 'Open lesson {title}',
      'mapState.known': 'done', 'mapState.review': 'review', 'mapState.unknown': 'unknown', 'mapState.none': 'not rated',
      'play.rv.loading': 'Loading your reviews…', 'play.rv.count': 'Lesson {i}/{n}', 'play.rv.q': 'Question {i}/{n}',
      'play.rv.right': 'Correct!', 'play.rv.wrong': 'Not quite.', 'play.rv.next': 'Next',
      'play.rv.g.known': 'Remembered', 'play.rv.g.review': 'A bit fuzzy', 'play.rv.g.unknown': 'Forgotten', 'play.rv.xp': '+{n} XP',
      'play.rv.relearn': 'Relearn with cards', 'play.rv.trackFail': 'Could not load the {track} lessons, skipped',
      'play.rv.relearnHint': 'Replay this lesson’s cards now, with no new-lesson bonus.', 'play.rv.relearnTag': 'Relearn',
      'play.rv.relearned': 'Relearned', 'play.rv.relearnDone': 'Relearned: {title}', 'play.rv.relearnBack': 'Back to the quick review',
      'play.rv.done': 'Quick review done', 'play.rv.left': '{n} due lessons left for tomorrow',
      'play.rv.none': 'No lessons are due today.', 'play.rv.code': '{n} code levels due — do them on a computer',
      'play.rv.toPart': 'On to part {n}',
      'play.rv.kbd': '<kbd>1</kbd>–<kbd>4</kbd> pick an answer · <kbd>Enter</kbd> next · <kbd>Esc</kbd> back to the run',
      'play.ls.loading': 'Loading the lesson…', 'play.ls.retry': 'Try again',
      'play.ls.progress': 'Level progress: {i}/{n}', 'play.ls.hearts': '{n} of 3 hearts left', 'play.ls.combo': 'Combo ×{m}',
      'play.ls.recall': 'What is this section about? Recall or guess a few points first, then flip the card to read it.',
      'play.ls.flip': 'Flip', 'play.ls.got': 'Got it', 'play.ls.again': 'Read again', 'play.ls.second': 'Second read',
      'play.ls.check': 'Answer the question', 'play.ls.extra': 'Optional reading, nothing to recall.',
      'play.ls.q': 'Question · {h}', 'play.ls.qTail': 'Wrap-up question',
      'play.ls.noHearts': 'Out of hearts, but you keep learning as usual. You only miss the “No heart lost” bonus.',
      'play.ls.done': 'Level done: {title}', 'play.ls.right': '{r}/{n} right', 'play.ls.cards': '{n} cards',
      'play.ls.bonusNew': 'New lesson +{n} XP', 'play.ls.bonusHeart': 'No heart lost +{n} XP', 'play.ls.xp': 'This level: +{n} XP',
      'play.ls.wrongTitle': 'Missed questions — review them', 'play.ls.answer': 'Right answer:', 'play.ls.allRight': 'No mistakes 👏',
      'play.ls.code': "This lesson's code level is waiting for you on a computer",
      'play.ls.kbdFront': '<kbd>Space</kbd> flip · <kbd>Esc</kbd> back to the run',
      'play.ls.kbdBack': '<kbd>Enter</kbd> got it · <kbd>R</kbd> read again · <kbd>Esc</kbd> back to the run',
      'play.ls.try': 'Try it', 'play.ls.st': 'Try it · {h}', 'play.ls.stTail': 'More to try',
      'play.ls.type.predict': 'Predict the output', 'play.ls.type.order': 'Put in order', 'play.ls.type.tapline': 'Find the bad line',
      'play.ls.type.blank': 'Fill in the blanks', 'play.ls.stCheck': 'Check', 'play.ls.stReset': 'Start over',
      'play.ls.orderYours': 'Your order', 'play.ls.orderEmpty': 'Tap the lines below in the right order.',
      'play.ls.orderPool': 'Lines left', 'play.ls.orderBack': 'Remove: {line}', 'play.ls.orderRight': 'Right order:',
      'play.ls.tapN': 'Tap the {n} bad line(s) · {k}/{n} selected', 'play.ls.codeLines': 'Code lines',
      'play.ls.hole': 'Blank {n}', 'play.ls.holeFix': 'Right answer:', 'play.ls.lineN': 'Line {n}',
      'play.ls.mkRight': 'right', 'play.ls.mkWrong': 'wrong', 'play.ls.mkBad': 'bad line',
      'play.ls.kbdOrder': '<kbd>1</kbd>–<kbd>8</kbd> pick a line · <kbd>Backspace</kbd> undo the last one · <kbd>Enter</kbd> check · <kbd>Esc</kbd> back to the run',
      'play.ls.kbdTap': '<kbd>1</kbd>–<kbd>9</kbd> pick a line · <kbd>Enter</kbd> check · <kbd>Esc</kbd> back to the run',
      'play.ls.kbdBlank': 'In a blank: <kbd>Enter</kbd> goes to the next one, or checks once all are filled',
      'play.bs.loading': 'Getting the boss ready…', 'play.bs.none': 'No lesson to fight a boss on today.',
      'play.bs.meta': 'Interview boss · {topic}', 'play.bs.explain': 'Explain in your own words: {title}',
      'play.bs.fbNote': 'The interview question did not load, so the lesson’s “Liên hệ phỏng vấn” section is used instead.',
      'play.bs.how': 'Answer as if an interviewer were in front of you: speak, type the key points, or just answer in your head.',
      'play.bs.answer': 'Your answer (optional)', 'play.bs.placeholder': 'Type or speak the key points…',
      'play.bs.mic': 'Speak', 'play.bs.micStop': 'Stop',
      'play.bs.inHead': 'Answered in my head', 'play.bs.reveal': 'Done, show the reference',
      'play.bs.yours': 'Your answer:', 'play.bs.ref': 'Reference', 'play.bs.full': 'Show the full answer',
      'play.bs.ai': 'Grade with AI', 'play.bs.aiWait': 'AI is grading…', 'play.bs.aiNote': 'Uses 1 AI credit, no effect on XP.',
      'play.bs.aiEmpty': 'Speak or type an answer before asking the AI to grade it.',
      'play.bs.self': 'Grade yourself (1–5)',
      'play.bs.s1': 'Blank', 'play.bs.s2': 'A little', 'play.bs.s3': 'Half', 'play.bs.s4': 'Mostly', 'play.bs.s5': 'Like the model',
      'play.bs.graded': 'Self-grade {n}/5', 'play.bs.skip': 'Skip the boss', 'play.bs.toEnd': 'See the summary',
      'play.bs.kbdAsk': '<kbd>M</kbd> mic on/off · <kbd>Enter</kbd> show the reference · <kbd>Esc</kbd> back to the run',
      'play.bs.kbdAskNoMic': '<kbd>Enter</kbd> show the reference · <kbd>Esc</kbd> back to the run',
      'play.bs.kbdRef': '<kbd>1</kbd>–<kbd>5</kbd> grade yourself · <kbd>Esc</kbd> back to the run',
      'play.bs.kbdEnd': '<kbd>Enter</kbd> see the summary · <kbd>Esc</kbd> back to the run',
      'play.end.title': 'Night run done!', 'play.end.xp': 'This run: +{n} XP',
      'play.end.goal': 'Daily goal reached 🎯', 'play.end.goalLeft': '{n} XP more to reach today’s goal',
      'play.end.toNext': '{n} XP to Lv {l}', 'play.end.lvAria': 'Progress to Lv {l}: {x} of {need} XP',
      'play.end.noStreak': 'Reach today’s goal to start a streak', 'play.end.badges': 'New badges',
      'play.end.home': 'Back to the run', 'play.end.kbd': '<kbd>Enter</kbd> back to the run',
      'play.b.first-play': 'First Night run', 'play.b.streak-3': '3-day streak', 'play.b.streak-7': '7-day streak',
      'play.b.streak-30': '30-day streak', 'play.b.lessons-10': '10 lessons done', 'play.b.lessons-50': '50 lessons done',
      'play.b.lessons-100': '100 lessons done', 'play.b.clean-queue': 'Review queue cleared', 'play.b.stars3-10': '10 three-star levels',
      'play.b.boss-1': 'First chapter boss', 'play.b.chapter-1': 'A chapter completed', 'play.b.track-1': 'A track completed',
      'play.badges': 'Badges', 'play.badgeGot': 'Earned', 'play.badgeNot': 'Not yet:',
      'play.bh.first-play': 'Finish one Night run', 'play.bh.streak-3': 'Reach your daily goal 3 days in a row',
      'play.bh.streak-7': 'Reach your daily goal 7 days in a row', 'play.bh.streak-30': 'Reach your daily goal 30 days in a row',
      'play.bh.lessons-10': 'Finish 10 lessons', 'play.bh.lessons-50': 'Finish 50 lessons', 'play.bh.lessons-100': 'Finish 100 lessons',
      'play.bh.clean-queue': 'Clear every due review in one run', 'play.bh.stars3-10': 'Get 3 stars on 10 code levels',
      'play.bh.boss-1': 'Beat a chapter boss (bug or kata) on a computer', 'play.bh.chapter-1': 'Finish every lesson of a chapter',
      'play.bh.track-1': 'Finish every lesson of a track',
      'play.week': 'This week: {n}/{m} nights', 'play.weekAria': 'Played {n} of {m} nights this week',
      'play.weekHint': 'Goal: {m} nights a week, counted from Monday.',
    },
  });

  const t = (k, v) => App.t('play.' + k, v);
  const esc = s => App.esc(s);
  const KEY = 'sjp.play.session';
  const FREEZE_KEY = 'sjp.game.freezeNote';   // js/views/dashboard.js: last frozen day already announced on this device
  const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode / storage full */ } };

  // ---------- pure helpers (App.play, scripts/test-play.js) ----------
  /** Today's session from its stored JSON (or object): a fresh one when missing, unreadable or from another day. */
  function sessionFrom(raw, day) {
    let s = raw;
    if (typeof raw === 'string') { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    if (!obj(s) || s.day !== day) s = {};
    const part = Math.floor(+s.part);
    return {
      day, part: part >= 0 && part <= 4 ? part : 0,
      review: obj(s.review) ? s.review : {}, lesson: obj(s.lesson) ? s.lesson : {}, boss: obj(s.boss) ? s.boss : {},
      xp: Math.max(0, +s.xp || 0),
    };
  }
  /** A multiple-choice question for the game: options shuffled (App.shuffle) and the answer index remapped, except
   *  App.quizKeepOrder(q) items (their text names option letters). explain is passed through. */
  function quizItem(q) {
    const opts = Array.isArray(q.options) ? q.options : [];
    const idx = opts.map((o, i) => i), order = App.quizKeepOrder(q) ? idx : App.shuffle(idx);
    return { q: q.q, options: order.map(i => opts[i]), answer: order.indexOf(q.answer), explain: q.explain };
  }
  // RFC 5545 content line: at most 75 octets (UTF-8), longer ones continue on CRLF + one space
  function fold(line) {
    let out = '', n = 0;
    for (const ch of line) {
      const c = ch.codePointAt(0), b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
      if (n + b > 75) { out += '\r\n '; n = 1; }
      out += ch; n += b;
    }
    return out;
  }
  /** Daily reminder as an iCalendar file: one VEVENT at o.time (hh:mm, floating local time, else 20:00) from the day
   *  of o.now, RRULE:FREQ=DAILY, a VALARM at the start; URL only when o.url is given (page served over http/https). */
  function ics(o) {
    const m = HHMM.test(o.time || '') ? o.time.split(':') : ['20', '00'];
    const d = new Date(o.now), p = n => String(n).padStart(2, '0');
    const day = d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
    const txt = s => String(s || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Senior Java Prep//Night run//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:play-reminder@senior-java-prep', 'DTSTAMP:' + d.toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART:' + day + 'T' + m[0] + m[1] + '00', 'DURATION:PT30M', 'RRULE:FREQ=DAILY',
      'SUMMARY:' + txt(o.title), 'DESCRIPTION:' + txt(o.desc)]
      .concat(o.url ? ['URL:' + o.url] : [],
        ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt(o.title), 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'])
      .map(fold).join('\r\n') + '\r\n';
  }
  /** Part 1 queue (spec 5.2): due lessons, most overdue first (x.due; ties keep the input order), at most maxLessons
   *  of them from at most maxTracks tracks (one lesson file per track). The rest wait for tomorrow. */
  function pickReview(due, maxLessons, maxTracks) {
    const nMax = maxLessons || 4, tMax = maxTracks || 3, tr = [], out = [];
    (Array.isArray(due) ? due : []).slice().sort((a, b) => (a.due || 0) - (b.due || 0)).forEach(x => {
      if (out.length >= nMax || (tr.indexOf(x.track) < 0 && tr.length >= tMax)) return;
      if (tr.indexOf(x.track) < 0) tr.push(x.track);
      out.push(x);
    });
    return out;
  }
  /** Review grade from the check questions answered right: all → known, some → review, none → unknown. */
  function gradeReview(correct, total) {
    const n = total == null ? 2 : total;
    return correct >= n ? 'known' : correct > 0 ? 'review' : 'unknown';
  }
  /** Indexes of the 2 check questions (of count) asked at a lesson's review number n (progress[id].n): the window of
   *  2 moves by 2 each review, so a 3-4 question lesson rotates through all of them. */
  function pickChecks(count, n) {
    const k = Math.min(2, count), s = 2 * (Math.max(0, Math.floor(+n) || 0) % Math.max(1, count)), out = [];
    for (let i = 0; i < k; i++) out.push((s + i) % count);
    return out;
  }
  /** Part 2 cards (spec 5.2 Phần 2): a lesson body cut at its "### " lines (not inside ~~~ blocks, as App.md), in the
   *  authored order: [{heading, md}], the text before the first heading is a card with heading '' when not blank; a
   *  heading with no text under it is no card. "### 📚 Tìm hiểu sâu hơn" (the refs App.lessons() appends) and
   *  everything after it is one last card, extra: true. */
  function splitCards(body) {
    const out = [];
    let cur = { heading: '', lines: [] }, fence = false;
    const push = () => {
      const md = cur.lines.join('\n').trim();
      if (md) out.push(Object.assign({ heading: cur.heading, md }, cur.extra && { extra: true }));
    };
    String(body || '').split(/\r?\n/).forEach(line => {
      if (line.startsWith('~~~')) fence = !fence;
      else if (!fence && !cur.extra && line.startsWith('### ')) {
        push();
        cur = { heading: line.slice(4).trim(), lines: [] };
        cur.extra = cur.heading === '📚 Tìm hiểu sâu hơn';
        return;
      }
      cur.lines.push(line);
    });
    push();
    return out;
  }
  // keyword match: words of 4+ letters, accents and case ignored, minus common Vietnamese/English filler and code
  // boilerplate (in almost every card, they would match any question to the longest card)
  const STOP = new Set(('khong duoc trong nhung nguoi cung phai nhieu nhau theo nhat luon dung cach thay giua khac truoc tren duoi ' +
    'them bang hoac rang chua dang biet minh tung viec dieu chinh ngoai muon thuong chung this that with from have will when what ' +
    'which only also than then them they your into more does each other about there their these those would should could been ' +
    'were some such most very same just public class return void system println main args import java util').split(' '));
  function words(s) {
    const out = new Set();
    String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().split(/[^a-z0-9]+/)
      .forEach(w => { if (w.length >= 4 && !STOP.has(w)) out.add(w); });
    return out;
  }
  /** Check questions (q + options) to cards: score = shared words; the best pairs first (score, then question, then
   *  card order), each question to one card with score > 0, each card at most 1 question, never the extra card.
   *  → {byCard: {cardIdx: [checkIdx]}, tail: [checkIdx…]} (tail: no free matching card, asked after the last card). */
  function assignChecks(cards, checks) {
    const Q = Array.isArray(checks) ? checks : [], pairs = [], byCard = {}, used = new Set();
    const cw = (Array.isArray(cards) ? cards : []).map(c => (c && !c.extra ? words(c.heading + '\n' + c.md) : null));
    Q.forEach((q, qi) => {
      const qw = words([q && q.q].concat(q && Array.isArray(q.options) ? q.options : []).join('\n'));
      cw.forEach((w, ci) => {
        let s = 0;
        if (w) qw.forEach(x => { if (w.has(x)) s++; });
        if (s > 0) pairs.push([s, qi, ci]);
      });
    });
    pairs.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]).forEach(([, qi, ci]) => {
      if (!used.has(qi) && !byCard[ci]) { byCard[ci] = [qi]; used.add(qi); }
    });
    return { byCard, tail: Q.map((q, i) => i).filter(i => !used.has(i)) };
  }
  /** Part 2 play order: each card ({c}) then its hands-on steps ({s: stepId}, sp = attachSteps(…)) then its question
   *  ({q}), the cards sent back by "Đọc lại" ({c, again}), the orphan steps (sp.tail), the tail questions, the extra
   *  card last. Rebuilt from the same input on reload, so a saved position stays valid. */
  function deck(cards, as, again, sp) {
    const C = Array.isArray(cards) ? cards : [], by = (as && as.byCard) || {}, sb = (sp && sp.byCard) || {}, out = [];
    C.forEach((c, i) => {
      if (!c.extra) { out.push({ c: i }); (sb[i] || []).forEach(s => out.push({ s })); (by[i] || []).forEach(q => out.push({ q })); }
    });
    (again || []).forEach(i => out.push({ c: i, again: true }));
    ((sp && sp.tail) || []).forEach(s => out.push({ s }));
    ((as && as.tail) || []).forEach(q => out.push({ q }));
    C.forEach((c, i) => { if (c.extra) out.push({ c: i }); });
    return out;
  }
  // ---------- hands-on steps (spec 5.5, AGENTS.md section 19: window.LESSON_STEPS from js/data/steps-<track>.js) ----------
  const isStr = v => typeof v === 'string';
  const fullStr = v => isStr(v) && v.trim() !== '';
  const int = v => typeof v === 'number' && Number.isInteger(v);
  /** Runtime schema guard of a step (a broken one is never shown): id, prompt, and per type predict {code?,
   *  options[4] non-empty, answer 0..3}, order {lines[3..8] non-empty}, tapline {code, bad: 1..2 distinct line numbers
   *  within the code}, blank {code, one blanks entry (a non-empty list of strings) per '___'}. */
  function stepOk(s) {
    if (!obj(s) || !fullStr(s.id) || !isStr(s.prompt)) return false;
    if (s.type === 'predict') {
      return (s.code === undefined || isStr(s.code)) && Array.isArray(s.options) && s.options.length === 4 && s.options.every(fullStr) &&
        int(s.answer) && s.answer >= 0 && s.answer <= 3;
    }
    if (s.type === 'order') return Array.isArray(s.lines) && s.lines.length >= 3 && s.lines.length <= 8 && s.lines.every(fullStr);
    if (s.type === 'tapline') {
      if (!isStr(s.code) || !Array.isArray(s.bad) || s.bad.length < 1 || s.bad.length > 2) return false;
      const n = s.code.split('\n').length;
      return s.bad.every(b => int(b) && b >= 1 && b <= n) && new Set(s.bad).size === s.bad.length;
    }
    if (s.type === 'blank') {
      return isStr(s.code) && Array.isArray(s.blanks) && s.blanks.length >= 1 && s.code.split('___').length - 1 === s.blanks.length &&
        s.blanks.every(b => Array.isArray(b) && b.length > 0 && b.every(isStr));
    }
    return false;
  }
  /** A lesson's steps (list, file order) to its cards: each valid step (stepOk) to the FIRST non-extra card whose heading
   *  is exactly step.heading ('' = the intro card), else to the tail (orphan: played after the last card). Authored order
   *  kept; a repeated id counts once. → {byCard: {cardIdx: [stepId…]}, tail: [stepId…]}. */
  function attachSteps(cards, list) {
    const C = Array.isArray(cards) ? cards : [], byCard = {}, tail = [], seen = new Set();
    (Array.isArray(list) ? list : []).forEach(s => {
      if (!stepOk(s) || seen.has(s.id)) return;
      seen.add(s.id);
      const ci = C.findIndex(c => c && !c.extra && c.heading === s.heading);
      if (ci < 0) tail.push(s.id); else (byCard[ci] || (byCard[ci] = [])).push(s.id);
    });
    return { byCard, tail };
  }
  /** Blank matching: spaces dropped, case ignored. */
  const normBlank = s => String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase();
  /** Per hole: the typed value (values[k]) matches one accepted answer of step.blanks[k]; an empty hole is wrong. */
  function blankRight(step, values) {
    const B = step && Array.isArray(step.blanks) ? step.blanks : [], V = Array.isArray(values) ? values : [];
    return B.map((acc, k) => {
      const v = normBlank(V[k]);
      return v !== '' && (Array.isArray(acc) ? acc : []).some(a => normBlank(a) === v);
    });
  }
  /** The order the lines of an "order" step are shown in: a permutation of 0..n-1 (shown position → original index),
   *  the same for the same seed (the step id: FNV-1a hash + mulberry32, no Math.random), never the identity for n >= 2. */
  function orderShuffle(n, seed) {
    const N = Math.max(0, Math.floor(+n) || 0), p = Array.from({ length: N }, (x, i) => i), str = String(seed == null ? '' : seed);
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    let a = h >>> 0;
    const rnd = () => {
      a = (a + 0x6D2B79F5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), v = p[i]; p[i] = p[j]; p[j] = v; }
    if (N >= 2 && p.every((v, i) => v === i)) p.push(p.shift());   // the identity would give the answer away: rotate by 1
    return p;
  }
  /** The player's order (original line indexes, in the order picked) is the authored one: exactly [0..n-1] (n: the
   *  line count, when given). */
  function orderRight(picked, n) {
    return Array.isArray(picked) && picked.length > 0 && (n == null || picked.length === n) && picked.every((v, i) => v === i);
  }
  /** The selected 1-based line numbers are exactly step.bad (as sets: order and repeats do not matter). */
  function taplineRight(step, sel) {
    const B = new Set(step && Array.isArray(step.bad) ? step.bad : []), S = new Set(Array.isArray(sel) ? sel.map(Number) : []);
    return S.size === B.size && Array.from(B).every(b => S.has(b));
  }
  /** XP multiplier for n right answers in a row: ×1, ×1.5 from 3, ×2 from 5. */
  const comboMult = n => (n >= 5 ? 2 : n >= 3 ? 1.5 : 1);
  const HEARTS = 3;
  /** End of a part 2 level (spec 5.2, A2: XP only for a real state change). o = {fresh (no progress entry when the
   *  part began), progress (has one now), status, due, hearts, relearn}. known: mark the lesson known (it is new, not
   *  known yet or due); n: +XP.newLesson only when it was and still is new; h: +XP.noHeart with every heart left, only
   *  with that status change (a lesson learned elsewhere meanwhile gets no bonus). relearn (part 1's "Học lại theo
   *  thẻ"): the lesson is not new, so no bonus at all (n = h = 0); it is still marked known. */
  function levelEnd(o, XP) {
    const known = o.status !== 'known' || !!o.due, re = !!o.relearn;
    return { known, n: o.fresh && !o.progress && !re ? XP.newLesson : 0, h: known && !re && o.hearts >= HEARTS ? XP.noHeart : 0 };
  }
  /** XP for an answer in "Học lại theo thẻ" (part 1 → part 2's cards of a lesson its review got 0 right; spec 5.2
   *  Phần 1, A2). o = {gain (what part 2 pays: XP.cardQ × combo, 0 when wrong), paid (this relearn so far), asked,
   *  reviewX (the review's questions and XP), status, due}. Pays only while the status change (→ known) is still ahead,
   *  and the relearn in total never exceeds what a clean review pays (XP.reviewQ × asked − reviewX): failing a review on
   *  purpose, then relearning, never beats passing it. Card reads pay nothing in a relearn (read before). */
  function relearnGain(o, XP) {
    if (!(o.gain > 0) || (o.status === 'known' && !o.due)) return 0;
    return Math.max(0, Math.min(o.gain, XP.reviewQ * (+o.asked || 0) - (+o.reviewX || 0) - (+o.paid || 0)));
  }
  /** Part 3 boss (spec 5.2 Phần 3): the first id of a lesson's related list that is a question in the bank
   *  (rowOf(id) gives its light row), one not known yet (statusOf(id) !== 'known') first; '' when there is none. */
  function bossPick(related, rowOf, statusOf) {
    const ids = (Array.isArray(related) ? related : []).filter(id => App.kindOf(id) === 'question' && rowOf(id));
    return ids.find(id => statusOf(id) !== 'known') || ids[0] || '';
  }
  /** Boss self-grade 1-5 to a review status, as js/views/mock.js: 4-5 known, 3 review, else unknown. */
  const selfGrade = n => (n >= 4 ? 'known' : n === 3 ? 'review' : 'unknown');
  /** The "**Tóm tắt:**" paragraph of an answer (markup kept, up to the first blank line or heading); '' without one. */
  function brief(a) {
    const m = /\*\*(?:Tóm tắt|Summary|TL;DR)\s*:?\s*\*\*[\s\S]*?(?=\n[ \t]*\n|\n###|$)/i.exec(String(a || ''));
    return m ? m[0].trim() : '';
  }
  /** Nights played this week (spec 2 "≥ 5 tối/tuần"): the days from this week's Monday to todayKey ('YYYY-MM-DD',
   *  local day) with daily[day].play > 0 (logged once per finished run). Steps back from local noon, DST-safe as
   *  js/core/game.js, so every time zone counts the same day keys; a bad key or no daily gives 0. */
  const WEEK_NIGHTS = 5;
  function weekNights(daily, todayKey) {
    const t = Date.parse(todayKey + 'T12:00');
    if (!obj(daily) || typeof todayKey !== 'string' || !isFinite(t) || App.dayKey(t) !== todayKey) return 0;
    let n = 0;
    for (let i = (new Date(t).getDay() + 6) % 7; i >= 0; i--) { const d = daily[App.dayKey(t - i * App.DAY)]; if (d && d.play > 0) n++; }
    return n;
  }
  /** A lesson body's "### Liên hệ phỏng vấn" section(s) as markup ('' without one): the boss reference when the
   *  lesson has no interview question to load. */
  function interviewPart(body) {
    return splitCards(body).filter(c => !c.extra && /^Liên hệ phỏng vấn/i.test(c.heading)).map(c => c.md).join('\n\n');
  }

  // ---------- bản đồ track (plan Task 11) ----------
  /** Chia danh sách bài (đã theo thứ tự) thành chương con 5–8 bài, đều nhau; ≤ 8 bài giữ nguyên 1 chương; rỗng → []. */
  function cutLessons(ids) {
    const n = ids.length, out = [];
    if (n === 0) return [];
    if (n <= 8) return [ids.slice()];
    let k = Math.ceil(n / 8);
    while (k > 1 && Math.floor(n / k) < 5) k--;
    const base = Math.floor(n / k), rem = n % k;
    let p = 0;
    for (let i = 0; i < k; i++) { const size = base + (i < rem ? 1 : 0); out.push(ids.slice(p, p + size)); p += size; }
    return out;
  }
  /** Các chương của mọi track: chặng PATH cắt 5–8 theo thứ tự trong chặng; bài ngoài lộ trình gom theo track, cắt 5–8. */
  function chapters(lite, PATH) {
    const out = [], byId = Object.create(null), inPath = new Set();
    (lite || []).forEach(l => { byId[l.id] = l; });
    (PATH || []).forEach(st => { (st.lessons || []).forEach(id => inPath.add(id)); });
    (PATH || []).forEach(st => {
      const lessons = (st.lessons || []).filter(id => byId[id]);
      cutLessons(lessons).forEach((g, gi) => out.push({
        id: st.id + '-c' + (gi + 1), title: st.title + ' · Chương ' + (gi + 1), track: '', stage: st.id,
        lessons: g, locked: false }));
    });
    const byTrack = Object.create(null);
    (lite || []).forEach(l => { if (!inPath.has(l.id)) (byTrack[l.track] || (byTrack[l.track] = [])).push(l.id); });
    Object.keys(byTrack).forEach(track => {
      cutLessons(byTrack[track]).forEach((g, gi) => out.push({
        id: 'map-' + String(track).replace(/[^a-z0-9]/gi, '-') + '-c' + (gi + 1),
        title: (App.topic(track) || { name: track }).name + ' · Chương ' + (gi + 1), track, stage: null,
        lessons: g, locked: false }));
    });
    return out;
  }
  /** Mọi bài của một chặng đã known chưa (dùng cho requires của chặng cha). */
  function stageDone(stageId, progress) {
    const st = (window.PATH || []).find(s => s.id === stageId);
    const prog = progress || {};
    return !!st && (st.lessons || []).length > 0 && (st.lessons || []).every(id => prog[id] && prog[id].s === 'known');
  }
  /** Trạng thái một chương so với progress (id → {s}): done / locked / current / ready. */
  function chapterState(ch, progress, cur) {
    const prog = progress || {};
    const allKnown = ch.lessons.length > 0 && ch.lessons.every(id => prog[id] && prog[id].s === 'known');
    if (allKnown) return 'done';
    if (ch.stage) {
      const st = (window.PATH || []).find(s => s.id === ch.stage);
      if (st && st.requires && st.requires.some(req => !stageDone(req, prog))) return 'locked';
    }
    return ch.id === cur ? 'current' : 'ready';
  }
  /** Tiêu đề một bug từ lite bug rows [id,title,level,topics], fallback id. */
  function bugTitle(id, liteBugs) {
    const b = (liteBugs || []).find(x => x && x[0] === id);
    if (b && b[1]) return b[1];
    return id;
  }
  /** Boss của chương (spec 5.3): bug qua RELATED xếp theo số bài trỏ tới (bỏ hub), rồi bug có topic = track,
   *  rồi kata patterns, rồi null. */
  function pickBoss(ch, RELATED, liteBugs, hubSet) {
    const votes = Object.create(null);
    (ch && ch.lessons || []).forEach(id => {
      (RELATED && RELATED[id] || []).forEach(x => {
        if (String(x).indexOf('bug-') === 0 && !hubSet.has(x)) votes[x] = (votes[x] || 0) + 1;
      });
    });
    const ranked = Object.keys(votes).sort((a, b) => votes[b] - votes[a] || (a < b ? -1 : a > b ? 1 : 0));
    if (ranked.length) return { kind: 'bug', id: ranked[0] };
    const tr = (ch && ch.track) || '';
    const cand = (liteBugs || []).find(b => b && Array.isArray(b[3]) && b[3].indexOf(tr) >= 0 && !hubSet.has(b[0]));
    if (cand) return { kind: 'bug', id: cand[0] };
    if (tr === 'patterns') {
      const kata = (window.CLEAN || [])[0];
      if (kata) return { kind: 'clean', id: kata.id };
    }
    return null;
  }
  /** Bug "rải khắp": xuất hiện ở > 5 chặng (qua RELATED của bài trong chặng) → bỏ khi chọn boss. */
  function hubs(RELATED, PATH) {
    const count = Object.create(null);
    (PATH || []).forEach(st => {
      const seen = new Set();
      (st.lessons || []).forEach(id => {
        (RELATED && RELATED[id] || []).forEach(x => {
          if (String(x).indexOf('bug-') === 0 && !seen.has(x)) { seen.add(x); count[x] = (count[x] || 0) + 1; }
        });
      });
    });
    return new Set(Object.keys(count).filter(b => count[b] > 5));
  }
  App.play = { sessionFrom, quizItem, ics, pickReview, gradeReview, pickChecks, splitCards, assignChecks, deck, comboMult, levelEnd,
    relearnGain, bossPick, selfGrade, brief, interviewPart, weekNights, chapters, chapterState, pickBoss, hubs, cutLessons,
    stepOk, attachSteps, normBlank, blankRight, orderShuffle, orderRight, taplineRight };

  // ---------- session + prefs ----------
  const session = () => sessionFrom(lsGet(KEY), App.dayKey(Date.now()));
  const saveSession = s => lsSet(KEY, JSON.stringify(s));
  function prefs() { const d = App.store.data; if (!obj(d.prefs)) d.prefs = {}; return d.prefs; }
  const pinned = () => { const v = prefs().playTrack; return typeof v === 'string' ? v : ''; };
  const remindTime = () => { const v = prefs().playRemind; return HHMM.test(v || '') ? v : '20:00'; };
  /** Load a track's lesson file; true when window.LESSONS then holds lessons of that track (false: offline, no file). */
  function loadTrack(track) {
    const has = () => (window.LESSONS || []).some(l => l.track === track);
    const g = 'l:lessons-' + track + '.js', M = window.DATA_MANIFEST;
    if (has()) return Promise.resolve(true);
    if (!M || !M.groups || !M.groups[g]) return Promise.resolve(false);
    return App.need([g]).then(has, () => false);
  }
  /** Load a track's hands-on steps file (st:steps-<track>.js) when the manifest has one; true once it is in (App.need
   *  resolves on a failed file too, hence App.hasData). Never rejects: without it the cards keep their default recall
   *  action. */
  function loadSteps(track) {
    const g = 'st:steps-' + track + '.js', M = window.DATA_MANIFEST;
    if (!M || !M.groups || !M.groups[g]) return Promise.resolve(false);
    try { return App.need([g]).then(() => App.hasData([g]), () => false); } catch (e) { return Promise.resolve(false); }
  }
  /** Lesson tracks in the light index order: [[id, label]]. */
  function tracks() {
    const ids = [];
    App.lite('lessons').forEach(l => { if (ids.indexOf(l.track) < 0) ids.push(l.track); });
    return ids.map(id => { const tp = App.topic(id); return [id, (tp.icon ? tp.icon + ' ' : '') + tp.name]; });
  }

  // ---------- the three parts (plan Tasks 6-8 add run) ----------
  // info(): the home row's second line + minutes estimate (spec 5.2 mockup)
  const PARTS = [
    { key: 'review', icon: '🔁', run: runReview, info() {
      if (!listOk()) return { sub: t('noData'), min: 0 };
      const n = App.dueItems({ kinds: ['lesson'] }).length;
      return n ? { sub: t('reviewDue', { n }), min: 2 * Math.min(4, n) } : { sub: t('reviewEmpty'), min: 0 };
    } },
    { key: 'lesson', icon: '🃏', run: runLesson, info(ses) {
      // the lesson picked when the part started (it has progress once done), else the next one
      const id = ses && ses.lesson.id, row = id && App.lite('lessons').find(x => x.id === id);
      const r = row ? { lesson: row } : App.game.nextLesson(), l = r && r.lesson;
      if (!l) return { sub: t(App.lite('lessons').length ? 'lessonNone' : 'noData'), min: 0 };
      return { sub: App.topic(l.track).name + ' · ' + t('lessonN', { n: l.order }) + ': ' + l.title, min: 15 };
    } },
    { key: 'boss', icon: '👾', run: runBoss, info() { return { sub: t('bossSub'), min: 5 }; } },
  ];

  // ---------- view state (per visit; reset by render) ----------
  let rootEl = null, gen = 0, keyFn = null, cur = null, frozen = 0;

  function partRow(i, ses) {
    const n = i + 1, p = PARTS[i], info = p.info(ses), state = ses.part > n ? 'done' : ses.part === n ? 'now' : '';
    return '<li class="pl-part' + (state ? ' is-' + state : '') + '" data-part="' + n + '">' +
      '<span class="pl-part-n" aria-hidden="true">' + (state === 'done' ? '✓' : n) + '</span>' +
      '<span class="pl-part-body"><b>' + p.icon + ' ' + esc(t('part.' + p.key)) + '</b><span class="pl-part-sub">' + esc(info.sub) + '</span></span>' +
      (state ? '<span class="badge ' + (state === 'done' ? 'ok' : 'accent') + '">' + esc(t(state === 'done' ? 'stateDone' : 'stateNow')) + '</span>'
        : info.min ? '<span class="badge">' + esc(t('min', { n: info.min })) + '</span>' : '') +
      '</li>';
  }
  // the new-lesson row alone (track picked, or pathdata arrived): no re-render of the page
  function updateLesson() {
    const li = rootEl && rootEl.querySelector('.pl-part[data-part="2"]');
    if (li) li.outerHTML = partRow(1, session());
  }
  function remindHtml(v) {
    return '<details class="pl-remind"><summary class="btn">' + esc(t('remindAt', { t: v })) + '</summary>' +
      '<div class="pl-remind-box"><label class="pl-remind-l"><span>' + esc(t('remindTime')) + '</span>' +
        '<input type="time" class="input" value="' + esc(v) + '" data-remind></label>' +
      '<button type="button" class="btn sm" data-act="ics">' + esc(t('remindGet')) + '</button>' +
      '<p class="muted small">' + esc(t('remindHint')) + '</p></div></details>';
  }
  function goalHtml(g) {
    return '<section class="card pl-goal" aria-labelledby="pl-goal-h"><h2 id="pl-goal-h">' + esc(t('goalTitle')) + '</h2>' +
      '<div class="chips" role="group" aria-label="' + esc(t('goalAria')) + '">' + App.game.GOALS.map(v =>
        '<button type="button" class="chip" data-goal="' + v + '" aria-pressed="' + (v === g) + '">' + esc(t('goalXp', { n: v })) + '</button>').join('') +
      '</div><p class="muted small">' + esc(t('goalHint', { n: App.game.XP.goal })) + '</p>' + weekHtml() + '</section>';
  }
  // "Tuần này: N/5 tối" (spec 2: ≥ 5 nights a week) with a small bar
  function weekHtml() {
    const n = weekNights(App.store.data.daily, App.dayKey(Date.now())), m = WEEK_NIGHTS;
    return '<div class="pl-week"><div class="pl-week-top"><b>' + esc(t('week', { n, m })) + '</b>' +
        '<span class="muted small">' + esc(t('weekHint', { m })) + '</span></div>' +
      '<div class="progress pl-week-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + m + '" aria-valuenow="' + Math.min(n, m) +
        '" aria-label="' + esc(t('weekAria', { n, m })) + '"><i class="' + (n >= m ? 'ok' : 'accent') + '" style="width:' +
        Math.min(100, Math.round(n / m * 100)) + '%"></i></div></div>';
  }
  // the 12 badges of App.game.badges(): earned ones lit with their name, the others dimmed with how to earn them.
  // Never markSeen here: only the run's summary celebrates (and marks) new badges.
  function badgesHtml() {
    const list = App.game.badges(), got = list.filter(b => b.got).length;
    return '<section class="card pl-bdg" aria-labelledby="pl-bdg-h"><h2 id="pl-bdg-h">' + esc(t('badges')) +
        ' <span class="pl-bdg-n">' + got + '/' + list.length + '</span></h2>' +
      '<ul class="pl-bdg-grid">' + list.map(b => '<li class="pl-bdg-i' + (b.got ? ' is-got' : '') + '">' +
        '<span class="pl-bdg-ic" aria-hidden="true">' + (BADGE_ICON[b.id] || '🏅') + '</span>' +
        '<span class="pl-bdg-t"><b>' + esc(t('b.' + b.id)) + '</b><span class="pl-bdg-s">' +
          (b.got ? esc(t('badgeGot')) : '<span class="pl-sr">' + esc(t('badgeNot')) + ' </span>' + esc(t('bh.' + b.id))) + '</span></span></li>').join('') +
      '</ul></section>';
  }
  // PATH arrived (chapter badges need it): the badges again, no re-render of the page
  function updateBadges() {
    const s = rootEl && rootEl.querySelector('.pl-bdg');
    if (s) s.outerHTML = badgesHtml();
  }

  // the part on screen leaves it: its own cleanup first (part 3 stops the mic, which saves the dictated answer)
  function endPart() {
    const c = cur;
    cur = null;
    if (c && c.stop) try { c.stop(); } catch (e) { console.error(e); }
  }

  function renderHome() {
    endPart();
    const G = App.game, ses = session(), x = G.xpToday(), g = G.goal(), n = G.streak(), pin = pinned();
    const d = new Date(), p2 = v => String(v).padStart(2, '0');
    const date = App.lang === 'en' ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : p2(d.getDate()) + '/' + p2(d.getMonth() + 1);
    const more = ses.part >= 4 ? G.nextLesson() : null;
    keyFn = homeKeys;
    rootEl.innerHTML =
      (frozen ? '<p class="pl-note" role="status"><span aria-hidden="true">🧊</span> ' + esc(t('freeze', { n: frozen })) + '</p>' : '') +
      '<section class="card pl-home" aria-labelledby="pl-h">' +
        '<div class="pl-top"><h1 id="pl-h"><span aria-hidden="true">🌙</span> ' + esc(t('title')) + ' <span class="pl-date">· ' + esc(date) + '</span></h1>' +
          '<span class="pl-stat" title="' + esc(t('streak', { n })) + '">🔥 ' + n + ' · ' + esc(t('level', { n: G.level().level })) + '</span></div>' +
        '<div class="pl-xp"><div class="progress pl-xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + g + '" aria-valuenow="' + Math.min(x, g) +
          '" aria-label="' + esc(t('xpAria', { x, g })) + '"><i class="accent" style="width:' + Math.min(100, Math.round(x / g * 100)) + '%"></i></div>' +
          '<span class="pl-xp-n">' + esc(t('xpToday', { x, g })) + '</span></div>' +
        '<label class="pl-track"><span>' + esc(t('track')) + '</span><select class="select" data-track>' +
          '<option value="">' + esc(t('trackAuto')) + '</option>' +
          tracks().map(([id, label]) => '<option value="' + esc(id) + '"' + (id === pin ? ' selected' : '') + '>' + esc(label) + '</option>').join('') +
        '</select></label>' +
        '<ol class="pl-parts" aria-label="' + esc(t('partsAria')) + '">' + PARTS.map((p, i) => partRow(i, ses)).join('') + '</ol>' +
        '<div class="pl-actions">' + (ses.part >= 4
          ? '<p class="pl-done">' + esc(t('doneToday')) + '</p>' +
            (more ? '<a class="btn" href="#/learn/' + esc(encodeURIComponent(more.lesson.id)) + '">' + esc(t('more', { title: more.lesson.title })) + '</a>' : '')
          : '<button type="button" class="btn primary lg pl-start" data-act="start">' + esc(ses.part ? t('resume', { n: ses.part }) : t('start')) + ' <kbd>Enter</kbd></button>' +
            '<button type="button" class="btn" data-act="map"><span aria-hidden="true">🗺️</span> ' + esc(t('mapLink')) + '</button>') +
          remindHtml(remindTime()) +
        '</div>' +
      '</section>' +
      goalHtml(g) + badgesHtml();
  }
  function homeKeys(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target && e.target.closest && e.target.closest('button, a, summary')) return;   // native activation already
    const b = rootEl.querySelector('[data-act="start"]');
    if (b) { e.preventDefault(); b.click(); }
  }

  /** Part n of today's session (1-3; past the last = done): saved as the current part, then its screen.
   *  cont: the running session (ctx.next), so a run past midnight finishes under its own day and leaves the new day fresh. */
  function startPart(n, cont) {
    // first: the run was not over yet, here or in another tab (the stored session; past midnight it is a fresh day's)
    const ses = cont || session(), first = ses.part < 4 && session().part < 4;
    endPart();
    ses.part = Math.min(4, n);
    saveSession(ses);
    if (n > PARTS.length) {   // the run is over: its summary (once; part 4 = done, the home screen says so after)
      if (first) App.store.log('play');
      renderEnd(ses);
      return;
    }
    const p = PARTS[n - 1], g = gen;
    rootEl.innerHTML = '<div class="pl-bar"><button type="button" class="btn ghost sm" data-act="home">' + esc(t('back')) + '</button>' +
      '<span class="pl-bar-t">' + esc(t('partOf', { n })) + ' · ' + p.icon + ' ' + esc(t('part.' + p.key)) + '</span></div>' +
      '<section class="card pl-stage" aria-live="polite"></section>';
    const ctx = cur = {
      el: rootEl.querySelector('.pl-stage'), ses, n, keys: null,
      alive: () => g === gen && cur === ctx, save: () => saveSession(ses), next: () => { if (ctx.alive()) startPart(n + 1, ses); },
    };
    keyFn = e => {
      if (e.key === 'Escape') { e.preventDefault(); renderHome(); } else if (ctx.keys) ctx.keys(e);
    };
    (p.run || soon)(ctx);
  }
  // a part not built yet: say so and let the player go on
  function soon(ctx) {
    ctx.el.innerHTML = '<p>' + esc(t('soon')) + '</p><div class="row"><button type="button" class="btn primary" data-act="next">' +
      esc(t('skip')) + ' <kbd>Enter</kbd></button></div><p class="muted small pl-kbd">' + t('partKbd') + '</p>';
    ctx.keys = e => {
      if (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button, a'))) { e.preventDefault(); ctx.next(); }
    };
  }

  // ---------- part 1: Ôn nhanh (spec 5.2 Phần 1) ----------
  // ses.review: ids = the queue picked when the part started (every one due then), q = each lesson's check question
  // indexes (fixed when first asked), res = its answers so far (true/false), g = its grade once graded (setStatus and XP
  // done), x = the XP it gave, clean = 1 once 'qclean' is logged. Saved after every answer: a reload resumes at the next
  // unanswered question and never grades a lesson twice. A track whose file does not load is skipped for this visit.
  // "Học lại theo thẻ" (a lesson graded 0 right): part 2's cards for it (runLesson with ctx.rl), its card state in
  // rl[id] (same fields as ses.lesson; done = 1 once finished), on = the lesson whose relearn is on screen (a reload
  // resumes it); back to the next review lesson or the summary, once done or left midway (ls-quit: its state stays and
  // its button resumes it, the XP cap included). session.part stays 1, ses.lesson is untouched.
  const GRADE_CLS = { known: 'ok', review: 'warn', unknown: 'bad' };
  const trackOfId = id => { const m = /^lesson-(.+)-\d+$/.exec(id); return m ? m[1] : ''; };
  // without the light index App.dueItems() sees no lessons (as js/views/review.js): never fix an empty queue or log 'qclean'
  const listOk = () => !!window.DATA_INDEX || App.hasData(['index']);
  function runReview(ctx) {
    const R = ctx.ses.review, G = App.game, failed = [];
    ['q', 'res', 'g', 'x', 'rl'].forEach(k => { if (!obj(R[k])) R[k] = {}; });
    const rows = {};
    App.lite('lessons').forEach(l => { rows[l.id] = l; });
    const trackOf = id => (rows[id] || {}).track || trackOfId(id);
    const lessonOf = id => (window.LESSONS || []).find(l => l.id === id);
    let now = null, sub = null;   // now: the question on screen {id, l, qi, ans, it, picked}; sub: the relearn's context

    ctx.act = (act, el) => {
      if (sub) { if (sub.act) sub.act(act, el); } else if (act === 'opt') pick(+el.dataset.opt);
      else if (act === 'rv-next') step(); else if (act === 'rv-relearn') relearn(el.dataset.id);
    };
    ctx.keys = e => {
      if (sub) { if (sub.keys) sub.keys(e); return; }
      if (/^[1-9]$/.test(e.key) && now && now.picked < 0) { e.preventDefault(); pick(+e.key - 1); return; }
      if ((e.key === 'r' || e.key === 'R') && now) {
        const b = ctx.el.querySelector('[data-act="rv-relearn"]');
        if (b) { e.preventDefault(); b.click(); }
        return;
      }
      if ((e.key !== 'Enter' && e.key !== ' ') || (e.target && e.target.closest && e.target.closest('button, a, summary'))) return;
      const b = ctx.el.querySelector('[data-act="rv-next"], [data-act="next"]');
      if (b) { e.preventDefault(); b.click(); }
    };
    if (!Array.isArray(R.ids)) {
      if (!listOk()) {   // offline: retry (app.js route-retry) or go on, the queue is picked on a later visit
        ctx.el.innerHTML = '<p class="pl-note pl-warn" role="alert"><span aria-hidden="true">⚠️</span> ' + esc(t('noData')) + '</p>' +
          '<div class="row"><button type="button" class="btn" data-route-retry>↻ ' + esc(App.t('app.retry')) + '</button>' +
          '<button type="button" class="btn primary" data-act="next">' + esc(t('rv.toPart', { n: 2 })) + ' <kbd>Enter</kbd></button></div>' +
          '<p class="muted small pl-kbd">' + t('partKbd') + '</p>';
        return;
      }
      const prog = App.store.data.progress;
      R.ids = pickReview(App.dueItems({ kinds: ['lesson'] }).map(x => Object.assign(x, { due: (prog[x.id] || {}).due }))).map(x => x.id);
      ctx.save();
    }

    const tracks = R.ids.filter(id => !R.g[id]).map(trackOf).filter((tr, i, a) => tr && a.indexOf(tr) === i);
    ctx.el.innerHTML = '<p class="muted" role="status">' + esc(t('rv.loading')) + '</p>';
    Promise.all(tracks.map(tr => loadTrack(tr).then(ok => { if (!ok) failed.push(tr); }))).then(() => {
      if (ctx.alive()) { if (obj(R.rl[R.on]) && !R.rl[R.on].done) relearn(R.on); else step(); }
    });

    const notes = () => failed.map(tr => '<p class="pl-note pl-warn" role="status"><span aria-hidden="true">⚠️</span> ' +
      esc(t('rv.trackFail', { track: App.topic(tr).name })) + '</p>').join('');
    // askable: its file loaded, it has check questions, still due (not reviewed elsewhere since the part started)
    function ready(id) {
      const l = lessonOf(id);
      return !!l && Array.isArray(l.check) && l.check.length > 0 && App.store.isDue(id);
    }
    function step() {
      const id = R.ids.find(x => !R.g[x] && ready(x));
      if (id) ask(id); else summary();
    }
    function ask(id) {
      const l = lessonOf(id), n = l.check.length;
      let qi = R.q[id];
      if (!Array.isArray(qi) || !qi.length || qi.some(i => !(i >= 0 && i < n))) {
        qi = R.q[id] = pickChecks(n, (App.store.data.progress[id] || {}).n);
        ctx.save();
      }
      const ans = Array.isArray(R.res[id]) ? R.res[id] : (R.res[id] = []);
      if (ans.length >= qi.length) { grade(id); step(); return; }   // answered before a reload, not graded yet
      const it = quizItem(l.check[qi[ans.length]]);
      now = { id, l, qi, ans, it, picked: -1 };
      ctx.el.innerHTML = notes() +
        '<p class="pl-rv-meta"><span>' + esc(t('rv.count', { i: R.ids.indexOf(id) + 1, n: R.ids.length })) + ' · ' + esc(App.topic(trackOf(id)).name) + '</span>' +
          '<span>' + esc(t('rv.q', { i: ans.length + 1, n: qi.length })) + '</span></p>' +
        '<h2 class="pl-rv-title">' + esc(l.title) + '</h2>' +
        '<div class="md pl-q">' + App.md(it.q) + '</div>' +
        '<div class="pl-opts">' + it.options.map((o, j) => '<button type="button" class="btn pl-opt" data-act="opt" data-opt="' + j + '"><b>' +
          String.fromCharCode(65 + j) + '.</b> <span>' + App.md(String(o)).replace(/^<p>|<\/p>$/g, '') + '</span></button>').join('') + '</div>' +
        '<div class="pl-explain"></div>' +
        '<p class="muted small pl-kbd">' + t('rv.kbd') + '</p>';
    }
    function pick(j) {
      const q = now;
      if (!q || q.picked >= 0 || !(j >= 0 && j < q.it.options.length)) return;
      q.picked = j;
      const ok = j === q.it.answer, last = q.ans.push(ok) >= q.qi.length;
      if (last) grade(q.id); else ctx.save();
      ctx.el.querySelectorAll('[data-opt]').forEach((b, k) => {
        b.disabled = true; b.classList.toggle('ok', k === q.it.answer); b.classList.toggle('bad', k === j && !ok);
      });
      ctx.el.querySelector('.pl-explain').innerHTML = '<p><b>' + esc(t(ok ? 'rv.right' : 'rv.wrong')) + '</b></p>' +
        (q.it.explain ? '<div class="md">' + App.md(q.it.explain) + '</div>' : '') + (last ? resultHtml(q.id) : '') +
        '<div class="row"><button type="button" class="btn primary" data-act="rv-next">' + esc(t('rv.next')) + ' <kbd>Enter</kbd></button></div>';
      ctx.el.querySelector('[data-act="rv-next"]').focus();
    }
    // spec 5.2: 2/2 known, 1/2 review, 0/2 unknown; XP.reviewQ per right answer, only for a lesson still due
    function grade(id) {
      const ans = R.res[id], right = ans.filter(Boolean).length, g = gradeReview(right, ans.length), due = App.store.isDue(id);
      const xp = due ? G.XP.reviewQ * right : 0;
      R.g[id] = g;
      if (xp) { R.x[id] = xp; ctx.ses.xp += xp; }
      ctx.save();   // before the SRS write: a reload never grades twice
      if (!due) return;
      G.setStatus(id, g);
      if (xp) G.award(xp);
    }
    // 0 right: "Học lại theo thẻ" replays part 2's cards for the lesson, here in part 1 (once: then a "relearned" badge)
    const relearnBtn = (id, kbd) => ((R.rl[id] || {}).done ? '<span class="badge ok">✓ ' + esc(t('rv.relearned')) + '</span>'
      : '<button type="button" class="btn" data-act="rv-relearn" data-id="' + esc(id) + '">🃏 ' + esc(t('rv.relearn')) + (kbd ? ' <kbd>R</kbd>' : '') + '</button>');
    function relearn(id) {
      const ans = R.res[id];
      if (!R.g[id] || !Array.isArray(ans) || ans.some(Boolean)) return;
      const L = obj(R.rl[id]) ? R.rl[id] : (R.rl[id] = {});
      Object.assign(L, { id, track: trackOf(id) });
      R.on = id;
      now = null;
      ctx.save();
      const me = sub = { el: ctx.el, ses: ctx.ses, n: ctx.n, keys: null, act: null, save: ctx.save,
        alive: () => ctx.alive() && sub === me, rl: { L, asked: ans.length, reviewX: R.x[id] || 0, back } };
      runLesson(me);
      if (ctx.el.getBoundingClientRect().top < 0) ctx.el.scrollIntoView({ block: 'start' });
    }
    // the relearn ends (or the player leaves it): the next review lesson, else the summary
    function back() {
      if (!sub) return;
      sub = null;
      R.on = '';
      ctx.save();
      step();
      if (ctx.el.getBoundingClientRect().top < 0) ctx.el.scrollIntoView({ block: 'start' });
    }
    function resultHtml(id) {
      const ans = R.res[id], right = ans.filter(Boolean).length, g = R.g[id];
      return '<p class="pl-rv-res"><span class="badge ' + GRADE_CLS[g] + '">' + right + '/' + ans.length + '</span> <b>' + esc(t('rv.g.' + g)) + '</b>' +
        (R.x[id] ? ' <span class="badge accent">' + esc(t('rv.xp', { n: R.x[id] })) + '</span>' : '') + '</p>' +
        (right ? '' : '<p class="pl-rv-re">' + relearnBtn(id, true) + '<span class="muted small">' + esc(t('rv.relearnHint')) + '</span></p>');
    }
    function summary() {
      now = null;
      const done = R.ids.filter(id => R.g[id]), left = App.dueItems({ kinds: ['lesson'] }).length;
      if (!left && !R.clean && listOk()) { R.clean = 1; ctx.save(); App.store.log('qclean'); }
      const code = App.review ? App.review.items().filter(x => x.kind === 'exercise') : [];
      const xp = done.reduce((s, id) => s + (R.x[id] || 0) + (+(R.rl[id] || {}).xp || 0), 0);
      ctx.el.innerHTML = notes() +
        '<h2 class="pl-rv-h">' + esc(R.ids.length ? '✅ ' + t('rv.done') : t('reviewEmpty')) + '</h2>' +
        (done.length ? '<ul class="pl-rv-list">' + done.map(id => {
          const ans = R.res[id], right = ans.filter(Boolean).length;
          return '<li><span class="pl-rv-name">' + esc((rows[id] || lessonOf(id) || { title: id }).title) + '</span>' +
            '<span class="badge ' + GRADE_CLS[R.g[id]] + '" title="' + esc(t('rv.g.' + R.g[id])) + '">' + right + '/' + ans.length + '</span>' +
            (right ? '' : relearnBtn(id)) + '</li>';
        }).join('') + '</ul>' : '') +
        (xp ? '<p class="pl-rv-xp"><span class="badge accent">' + esc(t('rv.xp', { n: xp })) + '</span></p>' : '') +
        (left ? '<p class="muted">' + esc(t('rv.left', { n: left })) + '</p>'
          : R.ids.length ? '<p class="pl-rv-clean">' + esc(t('reviewEmpty')) + '</p>' : '<p class="muted">' + esc(t('rv.none')) + '</p>') +
        (code.length ? '<p class="pl-rv-code"><span aria-hidden="true">💻</span> <a href="#/learn/' + esc(encodeURIComponent(code[0].lesson)) + '">' +
          esc(t('rv.code', { n: code.length })) + '</a></p>' : '') +
        '<div class="row"><button type="button" class="btn primary" data-act="next">' + esc(t('rv.toPart', { n: 2 })) + ' <kbd>Enter</kbd></button></div>' +
        '<p class="muted small pl-kbd">' + t('partKbd') + '</p>';
    }
  }

  // ---------- part 2: Màn mới theo thẻ (spec 5.2 Phần 2) ----------
  // ses.lesson: id/track = the lesson App.game.nextLesson() gave when the part started, fresh = 1 when it had no
  // progress entry then (only then +XP.newLesson), pos = the deck step on screen, read = cards already paid XP.card,
  // again = cards sent back once by "Đọc lại", ans = {checkIdx: right?} (each asked once), hearts, combo, xp = this
  // part's XP, done = 1 once finished (status + bonus paid), bonus = {n, h} paid then. Saved before every XP award: a
  // reload resumes at the same step and never pays twice. The deck is rebuilt from the body, so pos stays valid.
  // Hands-on steps (spec 5.5): sp = attachSteps() of the level, fixed once when it starts (a level already under way
  // then gets none; with its steps file missing, e.g. offline, not fixed until it loads at the first card or the level
  // moves on) and saved, so a reload rebuilds the same deck whatever the steps file gives later; sa = {stepId:
  // right?} (each answered once, paid like a check question). A step gone from window.LESSON_STEPS is skipped.
  const inl = s => App.md(String(s)).replace(/^<p>|<\/p>$/g, '');
  const sids = a => (Array.isArray(a) ? a.filter(isStr) : []);
  // a saved sp as the deck needs it: card indexes → lists of step ids, tail = a list of step ids (anything else dropped)
  function cleanSp(sp) {
    const byCard = {};
    if (obj(sp) && obj(sp.byCard)) Object.keys(sp.byCard).forEach(k => { if (/^\d+$/.test(k) && Array.isArray(sp.byCard[k])) byCard[k] = sids(sp.byCard[k]); });
    return { byCard, tail: obj(sp) ? sids(sp.tail) : [] };
  }
  // code as App.md renders a ~~~java block (built here: a step's code may hold a line starting with ~~~)
  const codeHtml = (code, cls) => '<div class="md pl-st-code"><pre class="code' + (cls ? ' ' + cls : '') + '" data-lang="java"><code>' +
    App.highlight(String(code), 'java') + '</code></pre></div>';
  // a right/wrong mark that does not rely on colour alone (label: the i18n key read by screen readers)
  const markHtml = (ok, label) => '<span class="pl-st-mk" aria-hidden="true">' + (ok ? '✓' : '✗') + '</span><span class="pl-sr">' +
    esc(t(label || (ok ? 'ls.mkRight' : 'ls.mkWrong'))) + '</span>';
  const headHtml = h => App.md('### ' + h).replace(/^<h4>|<\/h4>$/g, '');   // inline, as the heading renders in the body
  const plain = s => String(s).replace(/\{\{|\}\}|\*\*/g, '');
  // ctx.rl (part 1's "Học lại theo thẻ"): {L (the state, in ses.review.rl), asked, reviewX, back}: the same cards for a
  // lesson already learned: no bonus (levelEnd relearn), card reads pay nothing, answers pay relearnGain; ends on back().
  function runLesson(ctx) {
    const RL = ctx.rl || null, L = RL ? RL.L : ctx.ses.lesson, G = App.game;
    // now: the deck item on screen; steps: the deck items (NOT window.LESSON_STEPS, the hands-on steps: stepOf)
    // sp: the steps attached to the cards (L.sp once fixed; not fixed while the steps file is missing at the first card)
    let l = null, cards = [], as = { byCard: {}, tail: [] }, sp = { byCard: {}, tail: [] }, steps = [], now = null;

    ctx.act = (act, el) => {
      if (act === 'opt') pick(+el.dataset.opt);
      else if (act === 'ls-flip' && now) { now.flip = true; show(); }
      else if (act === 'ls-go') go(false);
      else if (act === 'ls-again') go(true);
      else if (act === 'ls-retry') runLesson(ctx);
      else if ((act === 'ls-back' || act === 'ls-quit') && RL) RL.back();   // ls-quit: leave a relearn midway (resumable)
      else if (act === 'st-pick') orderPick(+el.dataset.i);
      else if (act === 'st-unpick') orderUnpick(+el.dataset.k);
      else if (act === 'st-reset') orderReset();
      else if (act === 'st-line') toggleLine(+el.dataset.n);
      else if (act === 'st-check') check();
    };
    ctx.keys = e => {
      const w = now && now.st && !now.res ? now : null;   // a hands-on step waiting for its answer
      if (w && w.st.type === 'order') {
        if (e.key === 'Backspace') { if (w.pick.length) { e.preventDefault(); orderUnpick(w.pick.length - 1, true); } return; }
        if (/^[1-9]$/.test(e.key)) { const i = pool(w)[+e.key - 1]; if (i != null) { e.preventDefault(); orderPick(i, true); } return; }
      }
      if (w && w.st.type === 'tapline' && /^[1-9]$/.test(e.key)) { e.preventDefault(); toggleLine(+e.key, true); return; }
      if (/^[1-9]$/.test(e.key) && now && now.it && now.picked < 0) { e.preventDefault(); pick(+e.key - 1); return; }
      if (e.key === 'r' || e.key === 'R') {
        const b = ctx.el.querySelector('[data-act="ls-again"]');
        if (b) { e.preventDefault(); b.click(); }
        return;
      }
      if ((e.key !== 'Enter' && e.key !== ' ') || (e.target && e.target.closest && e.target.closest('button, a, summary'))) return;
      const b = ctx.el.querySelector('[data-act="ls-flip"], [data-act="ls-go"], [data-act="st-check"]:not([disabled]), [data-act="next"], [data-act="ls-back"]');
      if (b) { e.preventDefault(); b.click(); }
    };

    ctx.el.innerHTML = '<p class="muted" role="status">' + esc(t('ls.loading')) + '</p>';
    // the next lesson follows the learning path: pathdata first (the home screen asked for it already)
    (L.id || window.PATH ? Promise.resolve() : App.need(['pathdata'])).then(() => {
      if (!ctx.alive()) return;
      if (!L.id) {
        if (!listOk()) { note(t('noData'), 'data-route-retry'); return; }
        const r = G.nextLesson();
        if (!r) { note(t('lessonNone')); return; }
        Object.assign(L, { id: r.lesson.id, track: r.lesson.track, fresh: App.store.data.progress[r.lesson.id] ? 0 : 1 });
      }
      norm();
      ctx.save();
      const track = L.track || trackOfId(L.id), stepsIn = loadSteps(track);   // both files at once: one round trip less
      loadTrack(track).then(ok => {
        if (!ctx.alive()) return;
        l = ok ? App.lessons().find(x => x.id === L.id) : null;   // App.lessons(): body with its refs section
        if (!l) { note(t('rv.trackFail', { track: App.topic(track).name }), 'data-act="ls-retry"'); return; }
        if (!RL && fastNet()) { const b = bossOf(l); if (b.topic) App.needTopics([b.topic]); }   // part 3's question file, early on a good network
        cards = splitCards(l.body);
        as = assignChecks(cards, l.check || []);
        // the track's hands-on steps (optional file): attached to the cards once per level, then saved. A level already
        // under way gets none (its saved pos counts a deck without them); at the first card with the file missing
        // (offline) nothing is fixed, so a reload there can still get them.
        stepsIn.then(got => {
          if (!ctx.alive()) return;
          if (obj(L.sp)) sp = L.sp;
          else if (L.pos > 0 || L.done) { sp = L.sp = { byCard: {}, tail: [] }; ctx.save(); }
          else {
            sp = attachSteps(cards, (window.LESSON_STEPS || []).filter(s => s && s.lesson === L.id));
            if (got) { L.sp = sp; ctx.save(); }
          }
          steps = deck(cards, as, L.again, sp);
          show();
        });
      });
    });

    function norm() {
      ['read', 'again'].forEach(k => { if (!Array.isArray(L[k])) L[k] = []; });
      ['ans', 'sa'].forEach(k => { if (!obj(L[k])) L[k] = {}; });
      if (L.sp !== undefined) L.sp = cleanSp(L.sp);   // undefined: not fixed yet (the first show does it)
      const h = Math.floor(+L.hearts);
      L.hearts = h >= 0 && h <= HEARTS ? h : HEARTS;
      ['pos', 'combo', 'xp'].forEach(k => { L[k] = Math.max(0, Math.floor(+L[k]) || 0); });
    }
    // the way on: part 3, or (relearn) back to part 1
    const endBtn = () => '<button type="button" class="btn primary" data-act="' + (RL ? 'ls-back' : 'next') + '">' +
      esc(RL ? t('rv.relearnBack') : t('rv.toPart', { n: 3 })) + ' <kbd>Enter</kbd></button>';
    // a relearn is optional: a way back to part 1 on every card and question (its state stays, the button resumes it).
    // Its own act, not ls-back, so Enter (which clicks ls-go / ls-flip / ls-back) never leaves by accident.
    const quitHtml = () => (RL ? '<p class="pl-rl-quit"><button type="button" class="btn ghost sm" data-act="ls-quit">↩ ' +
      esc(t('rv.relearnBack')) + '</button></p>' : '');
    // part 2 cannot run (no lesson list, no lesson left, its file did not load): say so, never hang
    function note(msg, retry) {
      now = null;
      ctx.el.innerHTML = (retry ? '<p class="pl-note pl-warn" role="alert"><span aria-hidden="true">⚠️</span> ' : '<p class="pl-note" role="status">') +
        esc(msg) + '</p><div class="row">' + (retry ? '<button type="button" class="btn" ' + retry + '>↻ ' + esc(t('ls.retry')) + '</button>' : '') +
        endBtn() + '</div><p class="muted small pl-kbd">' + t('partKbd') + '</p>';
    }
    const head = ci => cards[ci].heading || l.title;   // the intro card is named after the lesson
    const cardOf = qi => { for (const k in as.byCard) if (as.byCard[k].indexOf(qi) >= 0) return +k; return -1; };
    // a hands-on step of this lesson, still in window.LESSON_STEPS and valid (the steps file can change between visits)
    const stepOf = id => (window.LESSON_STEPS || []).find(x => x && x.id === id && x.lesson === L.id && stepOk(x)) || null;
    const stepCard = id => { for (const k in sp.byCard) if (sp.byCard[k].indexOf(id) >= 0) return +k; return -1; };
    const pool = w => w.perm.filter(i => w.pick.indexOf(i) < 0);   // an order step's lines not placed yet, as shown
    function heartsHtml() {
      return '<span class="pl-hearts" role="img" aria-label="' + esc(t('ls.hearts', { n: L.hearts })) + '">' +
        Array.from({ length: HEARTS }, (x, k) => '<i class="' + (k < L.hearts ? 'on' : 'off') + '">♥</i>').join('') + '</span>';
    }
    function hud() {
      const m = comboMult(L.combo), i = Math.min(L.pos, steps.length), n = steps.length;
      return '<div class="pl-ls-hud"><span class="pl-ls-name">' + esc(App.topic(l.track).name + ' · ' + t('lessonN', { n: l.order }) + ': ' + l.title) + '</span>' +
        '<span class="pl-ls-stats">' + (RL ? '<span class="badge">🃏 ' + esc(t('rv.relearnTag')) + '</span>' : '') + heartsHtml() +
          (m > 1 ? '<span class="badge warn">' + esc(t('ls.combo', { m: App.lang === 'en' ? m : String(m).replace('.', ',') })) + '</span>' : '') +
          (L.xp ? '<span class="badge accent">' + esc(t('rv.xp', { n: L.xp })) + '</span>' : '') + '</span></div>' +
        '<div class="progress pl-ls-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + i +
          '" aria-label="' + esc(t('ls.progress', { i, n })) + '"><i class="accent" style="width:' + (n ? Math.round(i / n * 100) : 100) + '%"></i></div>';
    }
    const optsHtml = it => '<div class="pl-opts">' + it.options.map((o, j) => '<button type="button" class="btn pl-opt" data-act="opt" data-opt="' + j + '"><b>' +
      String.fromCharCode(65 + j) + '.</b> <span>' + inl(o) + '</span></button>').join('') + '</div>';
    // after an answer (check question or step): right / wrong, the XP it paid, its explanation, the way on
    const verdictHtml = (r, explain) => '<p class="pl-rv-res"><b>' + esc(t(r.ok ? 'rv.right' : 'rv.wrong')) + '</b>' +
        (r.gain ? ' <span class="badge accent">' + esc(t('rv.xp', { n: r.gain })) + '</span>' : '') + '</p>' +
      (explain ? '<div class="md">' + App.md(explain) + '</div>' : '') +
      (r.lost && !L.hearts ? '<p class="pl-note pl-warn" role="status">' + esc(t('ls.noHearts')) + '</p>' : '') +
      '<div class="row"><button type="button" class="btn primary" data-act="ls-go">' + esc(t('rv.next')) + ' <kbd>Enter</kbd></button></div>';
    const checkBtn = ready => '<button type="button" class="btn primary" data-act="st-check"' + (ready ? '' : ' disabled') + '>' +
      esc(t('ls.stCheck')) + ' <kbd>Enter</kbd></button>';
    function skip() { L.pos++; ctx.save(); show(); }   // a step the content no longer has, or answered before a reload
    function show() {
      if (L.done || L.pos >= steps.length) { finish(); return; }
      const s = steps[L.pos];
      if (!now || now.pos !== L.pos) now = { pos: L.pos, flip: false, it: null, picked: -1 };
      if (s.s != null) {   // a hands-on step (spec 5.5)
        const st = stepOf(s.s);
        if (!st || L.sa[s.s] != null) { skip(); return; }
        if (!now.st) {
          Object.assign(now, { st, pick: [], sel: [], vals: [], right: [], res: null,
            perm: st.type === 'order' ? orderShuffle(st.lines.length, st.id) : [] });
          if (st.type === 'predict') now.it = quizItem({ q: st.prompt, options: st.options, answer: st.answer, explain: st.explain });
        }
        renderStep();
        focusFirst();
        return;
      }
      if (s.q != null) {
        const c = (l.check || [])[s.q];
        if (!c || L.ans[s.q] != null) { skip(); return; }
        const it = now.it || (now.it = quizItem(c)), ci = cardOf(s.q);
        ctx.el.innerHTML = '<div class="pl-ls-top">' + hud() + '</div>' +
          '<p class="pl-ls-qh">' + esc(ci < 0 ? t('ls.qTail') : t('ls.q', { h: plain(head(ci)) })) + '</p>' +
          '<div class="md pl-q">' + App.md(it.q) + '</div>' + optsHtml(it) +
          '<div class="pl-explain"></div>' +
          '<p class="muted small pl-kbd">' + t('rv.kbd') + '</p>' + quitHtml();
        return;
      }
      const ci = s.c, card = cards[ci];
      if (!card) { skip(); return; }
      // the recall action: a card with its own hands-on steps or check question is read, then played / asked; any
      // other card shows its heading first, the player recalls, flips, then "Nắm rồi" / "Đọc lại" (once). The extra
      // (refs) card has none.
      const hasQ = !s.again && (as.byCard[ci] || []).length > 0;
      const hasS = !s.again && (sp.byCard[ci] || []).some(id => L.sa[id] == null && stepOf(id));
      const open = card.extra || hasQ || hasS || now.flip;
      const canAgain = !card.extra && !hasQ && !hasS && !s.again && L.again.indexOf(ci) < 0;
      const h = head(ci);
      ctx.el.innerHTML = '<div class="pl-ls-top">' + hud() + '</div>' +
        '<article class="pl-card' + (card.extra ? ' is-extra' : '') + '">' +
          '<h2 class="pl-card-h">' + (s.again ? '<span class="badge">' + esc(t('ls.second')) + '</span> ' : '') + headHtml(h) + '</h2>' +
          (open ? '<div class="md pl-card-md" tabindex="0" role="region" aria-label="' + esc(plain(h)) + '">' + App.md(card.md) + '</div>' +
              (card.extra ? '<p class="muted small">' + esc(t('ls.extra')) + '</p>' : '')
            : '<p class="pl-recall">' + esc(t('ls.recall')) + '</p>') +
        '</article>' +
        '<div class="row pl-ls-act">' + (open
          ? '<button type="button" class="btn primary" data-act="ls-go">' + esc(t(hasS ? 'ls.try' : hasQ ? 'ls.check' : card.extra ? 'rv.next' : 'ls.got')) + ' <kbd>Enter</kbd></button>' +
            (canAgain ? '<button type="button" class="btn" data-act="ls-again">' + esc(t('ls.again')) + ' <kbd>R</kbd></button>' : '')
          : '<button type="button" class="btn primary" data-act="ls-flip">' + esc(t('ls.flip')) + ' <kbd>Space</kbd></button>') + '</div>' +
        '<p class="muted small pl-kbd">' + (open ? t(canAgain ? 'ls.kbdBack' : 'partKbd') : t('ls.kbdFront')) + '</p>' + quitHtml();
      const b = ctx.el.querySelector('[data-act="ls-go"], [data-act="ls-flip"]');
      if (b) b.focus({ preventScroll: true });
    }

    // ---------- hands-on steps: predict (options, as a check question) / order / tapline / blank ----------
    // now = {st (the step), it (predict: its quizItem), picked, perm (order: shown position → line), pick (order: the
    // lines placed, in the player's order), sel (tapline: the lines selected), vals / right (blank: the typed values and
    // each hole's grade), res (once answered: {ok, gain, lost})}. Answered = L.sa[id] set: a reload skips the step.
    function renderStep() {
      const w = now, st = w.st, res = w.res, ci = stepCard(st.id);
      let body, kbd = t('partKbd');
      if (st.type === 'predict') { body = (st.code ? codeHtml(st.code) : '') + optsHtml(w.it); if (!res) kbd = t('rv.kbd'); }
      else if (st.type === 'order') { body = orderHtml(w); if (!res) kbd = t('ls.kbdOrder'); }
      else if (st.type === 'tapline') { body = taplineHtml(w); if (!res) kbd = t('ls.kbdTap'); }
      else { body = blankHtml(w); if (!res) kbd = t('ls.kbdBlank'); }
      ctx.el.innerHTML = '<div class="pl-ls-top">' + hud() + '</div>' +
        '<div class="pl-st" data-step="' + esc(st.id) + '" tabindex="-1">' +
          '<p class="pl-ls-qh">' + esc(ci < 0 ? t('ls.stTail') : t('ls.st', { h: plain(head(ci)) })) +
            ' <span class="badge pl-st-type">' + esc(t('ls.type.' + st.type)) + '</span></p>' +
          '<div class="md pl-q">' + App.md(st.prompt) + '</div>' + body +
          '<div class="pl-explain">' + (res && st.type !== 'predict' ? verdictHtml(res, st.explain) : '') + '</div>' +
        '</div>' +
        '<p class="muted small pl-kbd">' + kbd + '</p>' + quitHtml();
      if (st.type === 'blank' && !res) wireHoles(w);
    }
    function focusOn(sel) { const b = ctx.el.querySelector(sel); if (b) b.focus({ preventScroll: true }); }
    // a step on screen: the step itself (answered: the way on). Never an answer control: the Enter that opened the step
    // (held, or pressed twice as on a recall card) would then answer it (predict: option A, a heart), pick or toggle a
    // line; and a focused hole would open the phone keyboard over the prompt.
    function focusFirst() { focusOn(now && now.res ? '[data-act="ls-go"]' : '.pl-st'); }
    // order: the player's list (tap an entry to send it back), the lines left (tap to place), "Kiểm tra" once all are
    // placed; answered: each place marked right/wrong, and the right order when it was wrong
    function orderHtml(w) {
      const st = w.st, res = w.res, left = pool(w);
      const h = '<p class="pl-st-lbl" id="pl-st-a">' + esc(t('ls.orderYours')) + '</p>' + (w.pick.length
        ? '<ol class="pl-st-ans" aria-labelledby="pl-st-a">' + w.pick.map((oi, k) => '<li><button type="button" class="btn pl-st-line' +
            (res ? (oi === k ? ' ok' : ' bad') + '" disabled>' + markHtml(oi === k)
              : '" data-act="st-unpick" data-k="' + k + '" aria-label="' + esc(t('ls.orderBack', { line: plain(st.lines[oi]) })) + '">') +
            '<span>' + inl(st.lines[oi]) + '</span></button></li>').join('') + '</ol>'
        : '<p class="pl-st-empty">' + esc(t('ls.orderEmpty')) + '</p>');
      if (res) {
        return h + (res.ok ? '' : '<p class="pl-st-lbl">' + esc(t('ls.orderRight')) + '</p><ol class="pl-st-sol">' +
          st.lines.map(x => '<li>' + inl(x) + '</li>').join('') + '</ol>');
      }
      return h + (left.length ? '<p class="pl-st-lbl" id="pl-st-p">' + esc(t('ls.orderPool')) + '</p>' +
          '<div class="pl-st-pool" role="group" aria-labelledby="pl-st-p">' + left.map((oi, k) => '<button type="button" class="btn pl-st-line" ' +
            'data-act="st-pick" data-i="' + oi + '"><b class="pl-st-no">' + (k + 1) + '</b><span>' + inl(st.lines[oi]) + '</span></button>').join('') + '</div>' : '') +
        '<div class="row pl-ls-act">' + checkBtn(!left.length) +
          (w.pick.length ? '<button type="button" class="btn" data-act="st-reset">' + esc(t('ls.stReset')) + '</button>' : '') + '</div>';
    }
    // tapline: every code line a toggle; "Kiểm tra" with exactly bad.length lines selected; answered: the bad lines
    // marked right, the wrong picks marked wrong
    function taplineHtml(w) {
      const st = w.st, res = w.res, n = st.bad.length;
      return (res ? '' : '<p class="muted small pl-st-hint">' + esc(t('ls.tapN', { n, k: w.sel.length })) + '</p>') +
        '<div class="pl-st-lines" role="group" aria-label="' + esc(t('ls.codeLines')) + '">' + st.code.split('\n').map((ln, i) => {
          const k = i + 1, on = w.sel.indexOf(k) >= 0, bad = st.bad.indexOf(k) >= 0;
          return '<button type="button" class="btn pl-st-tl' + (res ? (bad ? ' ok' : on ? ' bad' : '') : '') + '" data-act="st-line" data-n="' + k +
            '" aria-pressed="' + on + '"' + (res ? ' disabled' : '') + '><span class="pl-st-no">' + k + '</span>' +
            (res && (bad || on) ? markHtml(bad, bad ? 'ls.mkBad' : 'ls.mkWrong') : '') + '<code>' + App.highlight(ln, 'java') + '</code></button>';
        }).join('') + '</div>' +
        (res ? '' : '<div class="row pl-ls-act">' + checkBtn(w.sel.length === n) + '</div>');
    }
    // blank: the code with an input per ___; "Kiểm tra" once every hole is filled; answered: each hole marked, the
    // first accepted answer beside a wrong one
    function blankHtml(w) {
      const st = w.st, res = w.res, parts = st.code.split('___');
      const code = parts.map((p, k) => {
        if (k === parts.length - 1) return App.highlight(p, 'java');
        const acc = st.blanks[k], ok = !!(res && w.right[k]);
        const size = Math.min(24, Math.max(3, ...acc.map(a => a.length)) + 1);   // the longest answer, capped for 360px
        return App.highlight(p, 'java') + '<input type="text" class="input pl-st-hole' + (res ? (ok ? ' ok' : ' bad') : '') + '" data-hole="' + k +
          '" size="' + size + '" value="' + esc(w.vals[k] || '') + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"' +
          ' aria-label="' + esc(t('ls.hole', { n: k + 1 })) + '"' + (res ? ' disabled' : '') + '>' +
          (res ? markHtml(ok) + (ok ? '' : '<span class="pl-st-fix">' + esc(acc[0]) + '</span>') : '');
      }).join('');
      // answered with a wrong hole: its right answer also under the box (beside the hole it can sit past the right edge)
      const fix = res && !res.ok ? st.blanks.map((b, k) => (w.right[k] ? '' : '<li>' + esc(t('ls.hole', { n: k + 1 })) + ': <code>' + esc(b[0]) +
        '</code></li>')).join('') : '';
      return '<div class="md pl-st-code"><pre class="code pl-st-blank" data-lang="java"><code>' + code + '</code></pre></div>' +
        (fix ? '<p class="pl-st-lbl">' + esc(t('ls.holeFix')) + '</p><ul class="pl-st-sol">' + fix + '</ul>' : '') +
        (res ? '' : '<div class="row pl-ls-act">' + checkBtn(st.blanks.every((b, k) => normBlank(w.vals[k]) !== '')) + '</div>');
    }
    // App.onKey ignores keys typed in an input: the holes get their own listeners (Enter: the next empty hole, or check)
    function wireHoles(w) {
      const holes = Array.from(ctx.el.querySelectorAll('[data-hole]'));
      const empty = h => normBlank(h.value) === '';
      holes.forEach((h, k) => {
        if (!h.addEventListener) return;
        h.addEventListener('input', () => {
          if (now !== w || w.res) return;
          w.vals[k] = h.value;
          const b = ctx.el.querySelector('[data-act="st-check"]');
          if (b) b.disabled = holes.some(empty);
        });
        h.addEventListener('keydown', e => {
          if (e.key !== 'Enter' || e.isComposing || now !== w || w.res) return;
          e.preventDefault();
          const nx = holes.slice(k + 1).concat(holes.slice(0, k)).find(empty);
          if (nx) nx.focus(); else if (!empty(h)) check();
        });
      });
    }
    // byKey (a digit / Backspace shortcut): focus stays off the line buttons, so the Enter the hint promises checks
    // instead of natively clicking the line in focus (placing, removing or toggling one more)
    function orderPick(i, byKey) {
      const w = now, st = w && w.st;
      if (!st || st.type !== 'order' || w.res || !(i >= 0 && i < st.lines.length) || w.pick.indexOf(i) >= 0) return;
      const k = pool(w).indexOf(i);
      w.pick.push(i);
      renderStep();
      // all placed: "Kiểm tra"; else the line now at the same place of the pool, else the last one
      const left = ctx.el.querySelectorAll('[data-act="st-pick"]'), b = !left.length ? ctx.el.querySelector('[data-act="st-check"]')
        : byKey ? ctx.el.querySelector('.pl-st') : left[Math.min(k, left.length - 1)];
      if (b) b.focus({ preventScroll: true });
    }
    function orderUnpick(k, byKey) {
      const w = now, st = w && w.st;
      if (!st || st.type !== 'order' || w.res || !(k >= 0 && k < w.pick.length)) return;
      w.pick.splice(k, 1);
      renderStep();
      const back = ctx.el.querySelectorAll('[data-act="st-unpick"]');
      const b = byKey ? ctx.el.querySelector('.pl-st') : back[Math.min(k, back.length - 1)] || ctx.el.querySelector('[data-act="st-pick"]');
      if (b) b.focus({ preventScroll: true });
    }
    function orderReset() {
      const w = now;
      if (!w || !w.st || w.st.type !== 'order' || w.res || !w.pick.length) return;
      w.pick = [];
      renderStep();
      focusFirst();
    }
    function toggleLine(n, byKey) {
      const w = now, st = w && w.st;
      if (!st || st.type !== 'tapline' || w.res || !(n >= 1 && n <= st.code.split('\n').length)) return;
      const i = w.sel.indexOf(n);
      if (i >= 0) w.sel.splice(i, 1); else w.sel.push(n);
      renderStep();
      // as many lines as bad ones: "Kiểm tra" (Enter checks); else the line toggled (by key: the step)
      focusOn(w.sel.length === st.bad.length ? '[data-act="st-check"]' : byKey ? '.pl-st' : '[data-act="st-line"][data-n="' + n + '"]');
    }
    // "Kiểm tra" of an order / tapline / blank step (predict answers through pick)
    function check() {
      const s = steps[L.pos], w = now, st = w && w.st;
      if (!s || s.s == null || !st || st.id !== s.s || w.res || L.sa[s.s] != null) return;
      let ok;
      if (st.type === 'order') {
        if (w.pick.length !== st.lines.length) return;
        ok = orderRight(w.pick, st.lines.length);
      } else if (st.type === 'tapline') {
        if (w.sel.length !== st.bad.length) return;
        ok = taplineRight(st, w.sel);
      } else if (st.type === 'blank') {
        const holes = Array.from(ctx.el.querySelectorAll('[data-hole]')), v = holes.length ? holes.map(h => String(h.value)) : w.vals;
        if (st.blanks.some((b, k) => normBlank(v[k]) === '')) return;
        w.vals = v.slice(0, st.blanks.length);
        w.right = blankRight(st, w.vals);
        ok = w.right.every(Boolean);
      } else return;
      w.res = settle(ok, () => { L.sa[st.id] = ok; });
      renderStep();
      const b = ctx.el.querySelector('[data-act="ls-go"]');
      if (b) b.focus();
    }
    // grade an answer (check question or step), as spec 5.2: right → combo + XP.cardQ × combo (relearn: relearnGain),
    // wrong → combo 0 and a heart (none left: the player still goes on). record() writes the answer; saved BEFORE the
    // award, so a reload never pays twice.
    function settle(ok, record) {
      const lost = !ok && L.hearts > 0;
      let gain = 0;
      record();
      if (ok) { L.combo++; gain = Math.round(G.XP.cardQ * comboMult(L.combo)); } else { L.combo = 0; if (lost) L.hearts--; }
      if (RL) gain = relearnGain({ gain, paid: L.xp, asked: RL.asked, reviewX: RL.reviewX, status: App.store.getStatus(L.id), due: App.store.isDue(L.id) }, G.XP);
      L.xp += gain; ctx.ses.xp += gain;
      ctx.save();
      if (gain) G.award(gain);
      return { ok, gain, lost };
    }
    // an option of a check question or of a predict step (click or keys 1-4)
    function pick(j) {
      const s = steps[L.pos], q = now;
      if (!s || !q || !q.it || q.picked >= 0 || !(j >= 0 && j < q.it.options.length)) return;
      if (s.q != null ? L.ans[s.q] != null : !(s.s != null && q.st && L.sa[s.s] == null)) return;
      q.picked = j;
      const ok = j === q.it.answer, r = settle(ok, () => { if (s.q != null) L.ans[s.q] = ok; else L.sa[s.s] = ok; });
      if (s.s != null) q.res = r;
      ctx.el.querySelector('.pl-ls-top').innerHTML = hud();
      ctx.el.querySelectorAll('[data-opt]').forEach((b, k) => {
        b.disabled = true; b.classList.toggle('ok', k === q.it.answer); b.classList.toggle('bad', k === j && !ok);
      });
      ctx.el.querySelector('.pl-explain').innerHTML = verdictHtml(r, q.it.explain);
      ctx.el.querySelector('[data-act="ls-go"]').focus();
    }
    // leave the item on screen: a card read for the first time pays XP.card; "Đọc lại" sends it to the back once; a
    // question or step only once answered
    function go(again) {
      const s = steps[L.pos];
      if (!s || (s.q != null && L.ans[s.q] == null) || (s.s != null && L.sa[s.s] == null)) return;
      let paid = 0;
      if (s.c != null && cards[s.c] && !cards[s.c].extra) {
        if (L.read.indexOf(s.c) < 0) { L.read.push(s.c); paid = RL ? 0 : G.XP.card; L.xp += paid; ctx.ses.xp += paid; }
        if (again && !s.again && L.again.indexOf(s.c) < 0) { L.again.push(s.c); steps = deck(cards, as, L.again, sp); }   // inserted after pos
      }
      L.pos++;
      ctx.save();
      if (paid) G.award(paid);
      show();
      if (ctx.el.getBoundingClientRect().top < 0) ctx.el.scrollIntoView({ block: 'start' });
    }
    // a missed check question / step in the level summary, with its right answer
    const checkWrongHtml = c => '<li><div class="md">' + App.md(c.q) + '</div><p><b>' + esc(t('ls.answer')) + '</b> ' + inl((c.options || [])[c.answer]) + '</p>' +
      (c.explain ? '<div class="md">' + App.md(c.explain) + '</div>' : '') + '</li>';
    function stepWrongHtml(st) {
      const A = '<b>' + esc(t('ls.answer')) + '</b>';
      let ans;
      if (st.type === 'predict') ans = (st.code ? codeHtml(st.code) : '') + '<p>' + A + ' ' + inl(st.options[st.answer]) + '</p>';
      else if (st.type === 'order') ans = '<p>' + A + '</p><ol class="pl-st-sol">' + st.lines.map(x => '<li>' + inl(x) + '</li>').join('') + '</ol>';
      else if (st.type === 'tapline') {
        const lines = st.code.split('\n');
        ans = '<p>' + A + '</p><ul class="pl-st-sol">' + st.bad.slice().sort((a, b) => a - b).map(n =>
          '<li>' + esc(t('ls.lineN', { n })) + ': <code>' + esc(lines[n - 1].trim()) + '</code></li>').join('') + '</ul>';
      } else {
        const parts = st.code.split('___');
        ans = '<p>' + A + '</p><div class="md pl-st-code"><pre class="code" data-lang="java"><code>' + parts.map((p, k) => App.highlight(p, 'java') +
          (k < parts.length - 1 ? '<mark class="pl-st-fill">' + esc(st.blanks[k][0]) + '</mark>' : '')).join('') + '</code></pre></div>';
      }
      return '<li><p class="pl-st-wt"><span class="badge">' + esc(t('ls.type.' + st.type)) + '</span></p><div class="md">' + App.md(st.prompt) + '</div>' +
        ans + (st.explain ? '<div class="md">' + App.md(st.explain) + '</div>' : '') + '</li>';
    }
    // end of the level: the lesson is learned (SRS schedules its review), +XP.newLesson the first time, +XP.noHeart
    // (relearn: known again, no bonus)
    function finish() {
      now = null;
      if (!L.done) {
        const S = App.store, e = levelEnd({ fresh: !!L.fresh, relearn: !!RL, progress: !!S.data.progress[L.id], status: S.getStatus(L.id),
          due: S.isDue(L.id), hearts: L.hearts }, G.XP);
        L.bonus = { n: e.n, h: e.h };
        const b = e.n + e.h;
        L.done = 1; L.xp += b; ctx.ses.xp += b;
        ctx.save();   // before the SRS write: a reload never pays twice
        if (e.known) G.setStatus(L.id, 'known');
        if (b) G.award(b);
      }
      // the answers, in play order: check questions, and the steps answered that are still in window.LESSON_STEPS
      const B = obj(L.bonus) ? L.bonus : {}, res = s => (s.q != null ? L.ans[s.q] : L.sa[s.s]);
      const asked = steps.filter(s => (s.q != null ? !!l.check[s.q] : s.s != null && L.sa[s.s] != null && !!stepOf(s.s)));
      const wrong = asked.filter(s => res(s) === false), right = asked.filter(s => res(s) === true).length;
      ctx.el.innerHTML = '<h2 class="pl-rv-h">✅ ' + esc(t(RL ? 'rv.relearnDone' : 'ls.done', { title: l.title })) + '</h2>' +
        '<p class="pl-rv-res"><span class="badge">' + esc(t('ls.cards', { n: cards.filter(c => !c.extra).length })) + '</span>' +
          (asked.length ? '<span class="badge ' + (wrong.length ? 'warn' : 'ok') + '">' + esc(t('ls.right', { r: right, n: asked.length })) + '</span>' : '') +
          heartsHtml() + '</p>' +
        '<p class="pl-rv-xp">' + (B.n ? '<span class="badge ok">' + esc(t('ls.bonusNew', { n: B.n })) + '</span>' : '') +
          (B.h ? '<span class="badge ok">' + esc(t('ls.bonusHeart', { n: B.h })) + '</span>' : '') +
          '<span class="badge accent">' + esc(t('ls.xp', { n: L.xp })) + '</span></p>' +
        (wrong.length ? '<h3 class="pl-ls-wh">' + esc(t('ls.wrongTitle')) + '</h3><ol class="pl-ls-wrong">' +
            wrong.map(s => (s.q != null ? checkWrongHtml(l.check[s.q]) : stepWrongHtml(stepOf(s.s)))).join('') + '</ol>'
          : asked.length ? '<p class="pl-rv-clean">' + esc(t('ls.allRight')) + '</p>' : '') +
        ((l.exercises || []).length ? '<p class="pl-rv-code"><span aria-hidden="true">💻</span> <a href="#/learn/' + esc(encodeURIComponent(l.id)) + '">' +
          esc(t('ls.code')) + '</a></p>' : '') +
        '<div class="row">' + endBtn() + '</div>' +
        '<p class="muted small pl-kbd">' + t('partKbd') + '</p>';
    }
  }

  // ---------- part 3: Boss phỏng vấn (spec 5.2 Phần 3) ----------
  // ses.boss: lesson = the lesson it comes from (part 2's, else the first one of part 1), id/topic = its interview
  // question (bossPick, fixed once the light index is in; '' = none), ans = the typed or dictated answer, open = 1 once
  // the reference is shown, score = the self-grade 1-5 (setStatus done), x = the XP.boss paid (once: the session is
  // the day's, and the boss is graded once). Saved before the SRS write. The question's file does not load, or the
  // lesson has none → "Giải thích bằng lời" with the lesson's "### Liên hệ phỏng vấn" section as the reference, and
  // nothing is scheduled. The AI grade runs only on its button and pays no XP.
  const conn = () => (typeof navigator !== 'undefined' && navigator.connection) || {};
  const fastNet = () => conn().effectiveType === '4g' && !conn().saveData;
  /** Boss question of lesson l: {id, topic} (id '' = none in the bank, or the light index is not in). */
  function bossOf(l) {
    const rows = {};
    App.lite('questions').forEach(q => { rows[q.id] = q; });
    const id = bossPick(l && l.related, x => rows[x], x => App.store.getStatus(x));
    return { id, topic: id ? rows[id].topic : '' };
  }
  function runBoss(ctx) {
    const B = ctx.ses.boss, G = App.game, R = ctx.ses.review;
    // q: the bank question (null = fallback), shown: the reference and self-grade are on screen
    let l = null, q = null, miss = false, shown = false, mic = null, speech = null, busy = false;

    ctx.act = (act, el) => {
      if (act === 'bs-mic') toggleMic(el);
      else if (act === 'bs-open') open();
      else if (act === 'bs-self') self(+el.dataset.score);
      else if (act === 'bs-ai') aiGrade(el);
      else if (act === 'bs-retry') runBoss(ctx);
    };
    ctx.keys = e => {
      if ((e.key === 'm' || e.key === 'M') && !B.open) {
        const b = ctx.el.querySelector('[data-act="bs-mic"]:not([hidden])');
        if (b) { e.preventDefault(); b.click(); }
        return;
      }
      if (/^[1-5]$/.test(e.key) && shown && !B.score) { e.preventDefault(); self(+e.key); return; }
      if ((e.key !== 'Enter' && e.key !== ' ') || (e.target && e.target.closest && e.target.closest('button, a, summary'))) return;
      const b = ctx.el.querySelector('[data-act="bs-open"], .btn.primary[data-act="next"]');   // never "Bỏ qua boss"
      if (b) { e.preventDefault(); b.click(); }
    };
    ctx.stop = micOff;

    ctx.el.innerHTML = '<p class="muted" role="status">' + esc(t('bs.loading')) + '</p>';
    const lid = B.lesson || ctx.ses.lesson.id || (Array.isArray(R.ids) ? R.ids[0] : '');
    if (!lid) { halt(t('bs.none')); return; }
    if (B.lesson !== lid) { B.lesson = lid; ctx.save(); }
    const track = (App.lite('lessons').find(x => x.id === lid) || {}).track || trackOfId(lid);
    loadTrack(track).then(ok => {
      if (!ctx.alive()) return;
      l = ok ? App.lessons().find(x => x.id === lid) : null;
      if (!l) { halt(t('rv.trackFail', { track: App.topic(track).name }), true); return; }
      if (typeof B.id !== 'string' && listOk()) { Object.assign(B, bossOf(l)); ctx.save(); }
      const id = B.id || '', topic = B.topic || '';
      // its question file when part 3 starts (part 2 asked already on a good network); hasTopics after: offline → fallback
      return (id && topic ? App.needTopics([topic]).then(null, () => {}) : Promise.resolve()).then(() => {
        if (!ctx.alive()) return;
        q = id && App.hasTopics([topic]) ? App.questions().find(x => x.id === id) || null : null;
        miss = !!id && !q;
        if (B.open) reveal(); else ask();
      });
    });

    // the boss cannot run (no lesson today, its file did not load): say so, never hang
    function halt(msg, warn) {
      ctx.el.innerHTML = (warn ? '<p class="pl-note pl-warn" role="alert"><span aria-hidden="true">⚠️</span> ' : '<p class="pl-note" role="status">') +
        esc(msg) + '</p><div class="row">' + (warn ? '<button type="button" class="btn" data-act="bs-retry">↻ ' + esc(t('ls.retry')) + '</button>' : '') +
        '<button type="button" class="btn primary" data-act="next">' + esc(t('bs.toEnd')) + ' <kbd>Enter</kbd></button></div>' +
        '<p class="muted small pl-kbd">' + t('partKbd') + '</p>';
    }
    const lang = () => (q && q.lang === 'en' ? 'en' : 'vi');
    const langAttr = () => (lang() === 'en' ? ' lang="en"' : '');
    const question = () => (q ? q.q : t('bs.explain', { title: l.title }));
    // the fallback's reference: the "Liên hệ phỏng vấn" section, else the lesson goals
    const fbRef = () => interviewPart(l.body) || (l.goals || []).map(x => '- ' + x).join('\n');
    function head() {
      return (miss ? '<p class="pl-note pl-warn" role="status"><span aria-hidden="true">⚠️</span> ' + esc(t('bs.fbNote')) + '</p>' : '') +
        '<p class="pl-rv-meta"><span>' + esc(t('bs.meta', { topic: App.topic(q ? q.topic : l.track).name })) + '</span>' +
          (q ? '<span>' + esc(l.title) + '</span>' : '') + '</p>' +
        '<div class="md pl-q pl-bs-q"' + langAttr() + '>' + App.md(question()) + '</div>';
    }
    function ask() {
      const sup = !!(App.speech && App.speech.supported), has = !!(B.ans || '').trim();
      ctx.el.innerHTML = head() +
        '<p class="muted small">' + esc(t('bs.how')) + '</p>' +
        '<label class="pl-bs-l" for="pl-bs-ans">' + esc(t('bs.answer')) + '</label>' +
        '<textarea id="pl-bs-ans" class="textarea pl-bs-ans" rows="4"' + langAttr() + ' placeholder="' + esc(t('bs.placeholder')) + '">' + esc(B.ans || '') + '</textarea>' +
        '<div class="pl-bs-speech"></div>' +
        '<div class="row pl-ls-act">' +
          '<button type="button" class="btn mic-btn" data-act="bs-mic"' + (sup ? '' : ' hidden') + '>🎤 ' + esc(t('bs.mic')) + ' <kbd>M</kbd></button>' +
          '<button type="button" class="btn primary" data-act="bs-open">' + esc(t(has ? 'bs.reveal' : 'bs.inHead')) + ' <kbd>Enter</kbd></button>' +
        '</div>' +
        '<p class="muted small pl-kbd">' + t(sup ? 'bs.kbdAsk' : 'bs.kbdAskNoMic') + '</p>';
      const ta = ctx.el.querySelector('.pl-bs-ans');
      ta.addEventListener('input', () => typed(ta.value));
    }
    // keep the answer in the session and name the reveal button after it
    function typed(v) {
      B.ans = String(v).slice(0, 4000);
      ctx.save();
      const b = ctx.el.querySelector('[data-act="bs-open"]');
      if (b && b.firstChild) b.firstChild.textContent = t(B.ans.trim() ? 'bs.reveal' : 'bs.inHead') + ' ';
    }
    function toggleMic(btn) {
      if (mic) { micOff(); return; }
      const ta = ctx.el.querySelector('.pl-bs-ans'), box = ctx.el.querySelector('.pl-bs-speech');
      if (!ta || !App.speech.supported) return;
      const base = ta.value.trim();
      try {
        mic = { btn, ta, box, base, h: App.speech.start({ lang: lang(),
          onText(fin, interim) { if (mic) { ta.value = (base ? base + ' ' : '') + [fin, interim].filter(Boolean).join(' '); typed(ta.value); } },
          onError(msg) { box.innerHTML = '<div class="ai-error">⚠️ ' + esc(msg) + '</div>'; } }) };
      } catch (e) { mic = null; box.innerHTML = App.ui.error(e); return; }
      btn.classList.add('recording');
      btn.firstChild.textContent = '⏹ ' + t('bs.micStop') + ' ';
    }
    function micOff() {
      const m = mic;
      if (!m) return;
      mic = null;
      let r = null;
      try { r = m.h.stop(); } catch (e) { r = null; }
      m.btn.classList.remove('recording');
      m.btn.firstChild.textContent = '🎤 ' + t('bs.mic') + ' ';
      if (r && r.text) { m.ta.value = (m.base ? m.base + ' ' : '') + r.text; typed(m.ta.value); }
      if (r && r.words) { speech = r; m.box.innerHTML = App.ui.speechStats(r); }
    }
    function open() {
      micOff();
      B.open = 1;
      ctx.save();
      reveal();
      if (ctx.el.getBoundingClientRect().top < 0) ctx.el.scrollIntoView({ block: 'start' });
    }
    // the reference (the answer's "Tóm tắt:" part, the full answer on demand), the AI button, the self-grade
    function reveal() {
      const ans = (B.ans || '').trim(), ref = q ? brief(q.a) : '', full = q ? q.a : fbRef(), L = langAttr();
      ctx.el.innerHTML = head() +
        (ans ? '<div class="pl-bs-yours"><b>' + esc(t('bs.yours')) + '</b><p' + L + '>' + esc(ans) + '</p></div>' : '') +
        (speech ? App.ui.speechStats(speech) : '') +
        '<h3 class="pl-bs-h">' + esc(t('bs.ref')) + '</h3>' +
        (ref ? '<div class="md pl-bs-ref"' + L + '>' + App.md(ref) + '</div>' +
            '<details class="pl-bs-full"><summary>' + esc(t('bs.full')) + '</summary><div class="md pl-bs-ref"' + L + '>' + App.md(full) + '</div></details>'
          : full ? '<div class="md pl-bs-ref"' + L + '>' + App.md(full) + '</div>' : '') +
        '<div class="pl-bs-ai-row"><button type="button" class="btn" data-act="bs-ai">🤖 ' + esc(t('bs.ai')) + '</button>' +
          '<span class="muted small">' + esc(t('bs.aiNote')) + '</span></div>' +
        '<div class="pl-bs-ai"></div>' +
        '<h3 class="pl-bs-h" id="pl-bs-self">' + esc(t('bs.self')) + '</h3>' +
        '<div class="pl-bs-scores" role="group" aria-labelledby="pl-bs-self">' + [1, 2, 3, 4, 5].map(n =>
          '<button type="button" class="btn pl-bs-score" data-act="bs-self" data-score="' + n + '" aria-pressed="' + (B.score === n) + '"' +
            (B.score ? ' disabled' : '') + '><b>' + n + '</b><span>' + esc(t('bs.s' + n)) + '</span></button>').join('') + '</div>' +
        '<div class="pl-bs-end"></div>';
      shown = true;
      endBox();
    }
    function endBox() {
      const box = ctx.el.querySelector('.pl-bs-end'), g = B.score ? selfGrade(B.score) : '';
      if (!box) return;
      box.innerHTML = (B.score ? '<p class="pl-rv-res"><span class="badge ' + GRADE_CLS[g] + '">' + esc(t('bs.graded', { n: B.score })) + '</span>' +
          (q ? ' <b>' + esc(t('rv.g.' + g)) + '</b>' : '') +
          (B.x ? ' <span class="badge accent">' + esc(t('rv.xp', { n: B.x })) + '</span>' : '') + '</p>' : '') +
        '<div class="row">' + (B.score
          ? '<button type="button" class="btn primary" data-act="next">' + esc(t('bs.toEnd')) + ' <kbd>Enter</kbd></button>'
          : '<button type="button" class="btn ghost" data-act="next">' + esc(t('bs.skip')) + '</button>') + '</div>' +
        '<p class="muted small pl-kbd">' + t(B.score ? 'bs.kbdEnd' : 'bs.kbdRef') + '</p>';
    }
    // spec 5.2: 4-5 known, 3 review, else unknown (the fallback schedules nothing); XP.boss whatever the grade
    function self(n) {
      if (!shown || B.score || !(n >= 1 && n <= 5)) return;
      const st = session().boss;   // graded in another tab meanwhile: take that grade, no second status write or XP
      if (st.score && st.lesson === B.lesson) { Object.assign(B, st); reveal(); return; }
      const pay = B.x ? 0 : G.XP.boss;
      B.score = n;
      if (pay) { B.x = pay; ctx.ses.xp += pay; }
      ctx.save();   // before the SRS write: a reload never grades or pays twice
      if (q) G.setStatus(q.id, selfGrade(n));
      if (pay) G.award(pay);
      ctx.el.querySelectorAll('[data-score]').forEach(b => { b.disabled = true; b.setAttribute('aria-pressed', String(+b.dataset.score === n)); });
      endBox();
      const b = ctx.el.querySelector('.pl-bs-end [data-act="next"]');
      if (b) b.focus();
    }
    // AGENTS.md section 9: only on its button, disabled while waiting, errors shown; no XP
    async function aiGrade(btn) {
      const box = ctx.el.querySelector('.pl-bs-ai'), answer = (B.ans || '').trim();
      if (busy || !box) return;
      if (!answer) { box.innerHTML = '<p class="muted">' + esc(t('bs.aiEmpty')) + '</p>'; return; }
      busy = true;
      btn.disabled = true;
      box.innerHTML = '<span class="ai-loading">' + esc(t('bs.aiWait')) + '</span>';
      try {
        const r = await App.ai.grade({ question: question(), reference: q ? q.a : fbRef(), answer, lang: lang(),
          topic: q ? q.topic : l.track, level: (q || l).level, speech: speech || undefined });
        if (ctx.alive()) box.innerHTML = App.ui.feedback(r, lang());
      } catch (e) {
        if (ctx.alive()) box.innerHTML = App.ui.error(e);
      } finally {
        busy = false;
        btn.disabled = false;
      }
    }
  }

  // ---------- end of the run (spec 5.2 Kết thúc trận) ----------
  const BADGE_ICON = { 'first-play': '🌙', 'streak-3': '🔥', 'streak-7': '🔥', 'streak-30': '🔥', 'lessons-10': '📚', 'lessons-50': '📚',
    'lessons-100': '📚', 'clean-queue': '🧹', 'stars3-10': '⭐', 'boss-1': '👾', 'chapter-1': '🏁', 'track-1': '🏆' };
  function renderEnd(ses) {
    const G = App.game, lv = G.level(), n = G.streak(), x = G.xpToday(), g = G.goal(), fresh = G.newBadges();
    const reached = G.isGoalDay(App.dayKey(Date.now()));
    keyFn = e => {
      if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && !(e.target && e.target.closest && e.target.closest('button, a, summary')))) {
        e.preventDefault();
        renderHome();
      }
    };
    rootEl.innerHTML = '<section class="card pl-end" aria-labelledby="pl-end-h">' +
      '<h1 id="pl-end-h"><span aria-hidden="true">🏁</span> ' + esc(t('end.title')) + '</h1>' +
      '<p class="pl-end-xp"><span class="badge accent">' + esc(t('end.xp', { n: ses.xp })) + '</span>' +
        '<span class="muted">' + esc(t('xpToday', { x, g })) + '</span></p>' +
      '<p class="pl-end-goal' + (reached ? ' is-ok' : '') + '">' + esc(reached ? t('end.goal') : t('end.goalLeft', { n: Math.max(1, g - x) })) + '</p>' +
      '<div class="pl-end-lv"><div class="pl-end-lvt"><b>' + esc(t('level', { n: lv.level })) + '</b>' +
          '<span class="muted small">' + esc(t('end.toNext', { n: lv.need - lv.into, l: lv.level + 1 })) + '</span></div>' +
        '<div class="progress pl-end-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + lv.need + '" aria-valuenow="' + lv.into +
          '" aria-label="' + esc(t('end.lvAria', { l: lv.level + 1, x: lv.into, need: lv.need })) + '"><i class="accent" style="width:' +
          Math.min(100, Math.round(lv.into / lv.need * 100)) + '%"></i></div></div>' +
      '<p class="pl-end-streak">' + (n ? '🔥 ' + esc(t('streak', { n })) : esc(t('end.noStreak'))) + '</p>' +
      (fresh.length ? '<h2 class="pl-end-h2">' + esc(t('end.badges')) + '</h2><ul class="pl-badges">' + fresh.map((id, i) =>
        '<li class="pl-badge" style="--i:' + i + '"><span class="pl-badge-i" aria-hidden="true">' + (BADGE_ICON[id] || '🏅') + '</span>' +
          '<span>' + esc(t('b.' + id)) + '</span></li>').join('') + '</ul>' : '') +
      '<div class="row"><button type="button" class="btn primary" data-act="home">' + esc(t('end.home')) + ' <kbd>Enter</kbd></button></div>' +
      '<p class="muted small pl-kbd">' + t('end.kbd') + '</p></section>';
    G.markSeen(fresh);
    prefetchTomorrow();
  }
  // when the browser is idle: tomorrow's lesson file and its steps file, so the service worker has them cached (never
  // on Save-Data)
  function prefetchTomorrow() {
    if (conn().saveData) return;
    const g = gen, run = () => { const r = g === gen && App.game.nextLesson(); if (r) { loadTrack(r.lesson.track); loadSteps(r.lesson.track); } };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 10000 }); else setTimeout(run, 3000);
  }

  function renderMap() {
    keyFn = null;
    const lite = App.lite('lessons'), PATH = window.PATH || [], RELATED = window.RELATED || {},
      hubSet = hubs(RELATED, PATH), liteBugs = ((window.DATA_INDEX || {}).bugs || []),
      list = chapters(lite, PATH), prog = App.store.data.progress || {};
    const byId = Object.create(null);
    (lite || []).forEach(l => { byId[l.id] = l; });
    // chương chưa done/lock đầu tiên = "đang học", còn lại sẵn sàng
    let curId = null;
    for (let i = 0; i < list.length && curId == null; i++) {
      const s = chapterState(list[i], prog, null);
      if (s !== 'done' && s !== 'locked') curId = list[i].id;
    }
    rootEl.innerHTML =
      '<div class="page-head"><h1><span aria-hidden="true">🗺️</span> ' + esc(t('mapTitle')) + '</h1>' +
      '<a class="btn" href="#/play">' + esc(t('mapBack')) + '</a></div>' +
      '<p class="muted small pl-map-desc">' + esc(t('mapDesc')) + '</p>' +
      '<div class="pl-map-grid" role="list" aria-label="' + esc(t('mapTitle')) + '">' +
      (list.length ? list.map(ch => chapterHtml(ch, prog, byId, liteBugs, hubSet, RELATED, curId)).join('') :
        '<p class="pl-note">' + esc(t('noData')) + '</p>') +
      '</div>';
    rootEl.querySelectorAll('[data-learn]').forEach(d => {
      d.addEventListener('click', () => { App.navigate('#/learn/' + encodeURIComponent(d.dataset.learn)); });
    });
  }
  /** Tổng sao của một bài (★ s/m, m = số bài tập × 3). */
  function lessonStars(id, ex, prog) {
    let s = 0, m = 0;
    for (let i = 1; i <= (ex || 0); i++) { const st = App.game.stars(id + '#' + i); if (st) { s += st.s; m += 3; } }
    return { s, m };
  }
  /** HTML một chương trên bản đồ. */
  function chapterHtml(ch, prog, byId, liteBugs, hubSet, RELATED, curId) {
    const state = chapterState(ch, prog, curId);
    const known = ch.lessons.filter(id => prog[id] && prog[id].s === 'known').length;
    const total = ch.lessons.length;
    const pct = total ? Math.round(known / total * 100) : 0;
    let cS = 0, cM = 0;
    ch.lessons.forEach(id => { const r = lessonStars(id, (byId[id] && byId[id].ex) || 0, prog); cS += r.s; cM += r.m; });
    const bossReady = pct >= 80;
    const boss = bossReady ? pickBoss(ch, RELATED, liteBugs, hubSet) : null;
    const stName = ch.track ? (App.topic(ch.track) || { name: ch.track }).name : '';
    const head = stName ? esc(stName) + ' · ' : '';
    const stateLabel = { done: t('map.done'), current: t('map.current'), ready: t('map.ready'), locked: t('map.locked') }[state];
    const stateCls = { done: 'ok', current: 'accent', ready: 'info', locked: 'bad' }[state] || 'info';
    const dots = ch.lessons.map(id => {
      const s = prog[id] && prog[id].s;
      const lrow = byId[id];
      const title = lrow ? lrow.title : id;
      const rs = lessonStars(id, (lrow && lrow.ex) || 0, prog);
      const starTxt = rs.m ? ' ' + esc(t('map.star', { n: rs.s, m: rs.m })) : '';
      return '<div class="pl-map-dotcell">' +
        '<span class="pl-map-dot' + (s ? ' pl-map-dot-' + s : ' pl-map-dot-none') + '" tabindex="0" role="button" aria-label="' +
        esc(title) + ' — ' + esc(t('mapState.' + (s || 'none'))) + starTxt + '" data-learn="' + esc(id) + '"></span>' +
        '<span class="pl-map-dotlbl small" title="' + esc(title) + '">' + esc(title) + '</span>' +
        '</div>';
    }).join('<span class="pl-map-link" aria-hidden="true">─</span>');
    const bossHtml = boss
      ? '<a class="btn pl-map-boss' + (bossReady ? '' : ' pl-map-boss-off') + '" href="' + (boss.kind === 'clean' ? '#/clean/' : '#/bugs/') +
        esc(encodeURIComponent(boss.id)) + '" aria-label="' + esc(t(bossReady ? 'map.bossReady' : 'map.bossWait', { title: bugTitle(boss.id, liteBugs) })) + '">' +
        '<span aria-hidden="true">' + (boss.kind === 'clean' ? '♻️' : '👾') + '</span> ' + esc(t('map.boss', { title: bugTitle(boss.id, liteBugs) })) + '</a>'
      : '<span class="pl-map-boss pl-map-boss-off">' + esc(t('map.noBoss')) + '</span>';
    return '<div class="pl-map-chapter pl-map-' + state + '" role="listitem" aria-label="' +
      esc(head + ch.title + ', ' + stateLabel + ', ' + known + '/' + total + ' bài') + '">' +
      '<div class="pl-map-head"><h3 class="pl-map-title">' + head + esc(ch.title) + '</h3>' +
      '<span class="badge ' + stateCls + '">' + esc(stateLabel) + '</span>' +
      '<span class="badge pl-map-star">' + esc(t('map.star', { n: cS, m: cM })) + '</span>' +
      '<span class="badge pl-map-pct">' + pct + '%</span></div>' +
      '<div class="pl-map-dots" aria-hidden="true">' + dots + '</div>' +
      '<div class="pl-map-foot"><span class="pl-map-known">' + known + '/' + total + '</span>' + bossHtml + '</div>' +
      '</div>';
  }

  function downloadIcs() {
    const url = /^https?:$/.test(location.protocol) ? location.origin + '/#/play' : '';
    const text = ics({ time: remindTime(), now: Date.now(), url, title: t('icsTitle'), desc: t('icsDesc') + (url ? ' ' + url : '') });
    const href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = href; a.download = 'tran-toi.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  function onClick(e) {
    const a = e.target.closest('[data-act], [data-goal]');
    if (!a || !rootEl || !rootEl.contains(a)) return;
    if (a.dataset.goal) {
      const v = +a.dataset.goal;
      App.game.setGoal(v);
      renderHome();
      const b = rootEl.querySelector('[data-goal="' + v + '"]');
      if (b) b.focus();
      return;
    }
    const act = a.dataset.act;
    if (act === 'start') startPart(session().part || 1);
    else if (act === 'home') renderHome();
    else if (act === 'next' && cur) cur.next();
    else if (act === 'ics') downloadIcs();
    else if (act === 'map') App.navigate('#/play/map');
    else if (cur && cur.act) cur.act(act, a);   // a part's own buttons
  }
  function onChange(e) {
    const el = e.target;
    if (el.matches('[data-track]')) {
      const p = prefs();
      if (el.value) p.playTrack = el.value; else delete p.playTrack;   // "Tự động": nextLesson picks the track
      App.store.save();
      updateLesson();
    } else if (el.matches('[data-remind]') && HHMM.test(el.value)) {
      prefs().playRemind = el.value;
      App.store.save();
      const s = rootEl.querySelector('.pl-remind > summary');
      if (s) s.textContent = t('remindAt', { t: el.value });
    }
  }

  App.registerView('play', {
    get title() { return t('title'); },
    render(root, params) {
      rootEl = root;
      const g = ++gen;
      root.addEventListener('click', onClick);
      root.addEventListener('change', onChange);
      const offKey = App.onKey(e => { if (keyFn) keyFn(e); });
      if (params[0] === 'map') renderMap();
      else {
        frozen = 0;
        try { frozen = App.game.maybeApplyFreeze(); } catch (e) { console.error(e); }
        if (frozen) lsSet(FREEZE_KEY, App.dayKey(Date.now() - App.DAY));   // announced here, so the dashboard skips it
        // game.js marks every badge already earned as seen on its first call: make it before the run (#/play may be
        // the first screen, e.g. the app shortcut), so the badges this run earns are new in its summary
        App.game.newBadges();
        renderHome();
        // the next lesson follows the learning path (pathdata is not in this route): recompute that row once it is in
        if (!window.PATH) App.need(['pathdata']).then(() => { if (g === gen && window.PATH) { updateLesson(); updateBadges(); } });
      }
      return () => {
        gen++;
        keyFn = null;
        endPart();
        offKey();
        root.removeEventListener('click', onClick);
        root.removeEventListener('change', onChange);
        rootEl = null;
      };
    },
  });
})();
