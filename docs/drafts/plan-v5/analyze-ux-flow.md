# UX & luồng học

App có 35 view. Menu mặc định hiện 17 link: Tổng quan; Học 5 (plan là hub, assess/path/roadmap ẩn sau nó; learn, bank, review, flash); Luyện 6 (quiz, algo, clean, labs+bugs, sd); Phỏng vấn 4 (mock+interview+speak, companies); Sự nghiệp 1 (career, invest chỉ admin). Nhóm 'Khác' có 11 link (exam+ckad+aws, toeiclr+toeic, projects+sdlc, jobs+news, upwork+freelance), bị ẩn cho tới khi bật ở #/account. account/legal/pricing nằm ngoài menu. Mobile có tabbar 5 tab (Tổng quan, Ôn tập, Học, Luyện, Menu) cùng bottom sheet. Luồng chính: dashboard 'Hôm nay' (nguồn ưu tiên job → assess → JD → SRS) → #/plan (hub 4 thẻ) → learn/bank/flash/quiz → #/review (SRS gộp câu hỏi, algo, bài học, bài tập, lab, bug) → mock/interview/speak. Liên kết chéo không đều: bank, learn, labs, bugs dùng RELATED (2732/3583 câu có link, 2439 câu link tới bài học). Ngược lại, mock và speak không có link nào sang view khác, quiz chỉ link #/exam và #/bank chung, flash chỉ link #/bank. Đối chiếu docs/AUDIT.md: đã làm #1, #2, #3, #6, #9, #10, #12, #24 và phần lớn §3 gộp menu (tab theo họ, ẩn 'Khác'). Làm một phần: #7 (571/620 bài trong PATH), #8 (RELATED chưa có ở flash/quiz/mock/interview), #20 (#/plan chỉ là hub, roadmap vẫn 0 id bài học), #23 (còn ~400 mục untracked). Chưa làm: #4/#5 (validate.js chưa có lint), #11 (nặng hơn: 17 bài circuit breaker, 33 bài idempotency), #14 (mid mới 14,2%). Chỗ gãy lớn nhất nằm ở mối nối giữa các view. 4 deep link bị view đích bỏ qua: #/quiz/<topic>, #/flash/due/<id>, nút 'Phỏng vấn thử theo công ty' (ghi localStorage nhưng mock.js không đọc, lỗi từ 2026-10-22), và #/bank/<topic> (vẫn áp bộ lọc cũ). App cũng chưa có link mở thẳng một câu hỏi. Vòng 'biết chỗ yếu → ôn lại' trong PLAN.md chỉ chạy ở bank/flash/mock; quiz và AI interview không ghi SRS và không dẫn tới bài học. Kế hoạch học phình to và lệch mục tiêu 6 tháng. PATH có 28 chặng kéo tới tuần 60, riêng path-08 có 45 bài. Plan từ #/assess với điểm ~50 cần ~347 giờ (22 h/tuần cho 16 tuần mặc định) nhưng không có mục luyện phỏng vấn nào (0 id algo/lab/SD). Có 6 nơi lập kế hoạch chồng lên nhau. Về phỏng vấn: mock có 8 preset nhưng thiếu vòng System Design, code review/debug và behavioral dùng STAR của chính người học; 48 công ty đã có dữ liệu `process` (các vòng thật) nhưng chưa được dùng để dựng buổi phỏng vấn thử. Mobile 360px: CSS nhìn chung ổn. Ba điểm còn yếu: flashcard hiện cả đáp án (median 5539 ký tự) trước nút chấm, tabbar không có tab Phỏng vấn, và bắt đầu quiz phải tải 8170 KB dữ liệu thô.

## Điểm mạnh
- View và data nạp lười theo route, có ngân sách: scripts/check-budget.js chạy OK, '#/' tốn 1270 KB/1500 KB thô; mock, interview và jobs/prep chỉ nạp q:<file> của topic đã chọn (data-manifest.js needsFor/topicGroups).
- #/review gộp mọi mục đến hạn (app.js dueItems: question, algo, lesson, lab, bug; js/core/review.js thêm exercise), có badge đếm trên nav/tabbar và dự báo 'ngày mai / 7 ngày tới'.
- Giao diện mobile làm kỹ: tabbar 5 tab ≥ 44px có safe-area; bottom sheet dùng <dialog> native, có focus trap và trả focus về tab đã mở (app.js initSheet); topbar hiện tên trang; desktop có breadcrumb #secbar 'nhóm › trang — mô tả'.
- Index liên kết chéo sinh tự động (js/data/related-index.js, 239 KB) phủ 2732 câu hỏi, 535 bài học, 285 lab, 57 bug. bank có '📘 Học bài này' / '🧪 Luyện' (bank.js:398); learn có khối 'Luyện tiếp' và câu hỏi liên quan hiện ngay trong trang (learn.js:305-312).
- Tìm kiếm toàn cục Ctrl+K, không phân biệt dấu, trên 10 loại nội dung (js/core/search-ui.js); #/learn có ô tìm riêng cho 620 bài (learn.js:225).
- Đáp án mẫu trình bày trực quan (js/core/answer.js): thẻ Tóm tắt, các mục gập có icon, mục lục dính, chế độ '🎯 Chỉ xem Tóm tắt + Trả lời mẫu', học từng bước, đọc to.
- Dashboard có một thẻ 'Hôm nay' chính, chọn nguồn theo ưu tiên; người mới được onboarding 3 bước; có phím N/F, pomodoro, focus mode. Menu mặc định giảm từ 28 xuống 17 link nhờ tab theo họ và nhóm 'Khác' ẩn.
- Dữ liệu cho phỏng vấn đã có sẵn: 48 công ty với process/focus/algoWeight/englishRequired; 121 đề SD có bấm giờ từng pha và AI chấm theo rubric (sd.js); 15 lab code review; STAR stories cùng 19 mẫu. mock ghi SRS theo điểm tự chấm (mock.js:1030-1032), interview chọn seed ưu tiên câu đến hạn/chưa biết (interview.js:315).
- Các đề xuất P1 hạ tầng trong AUDIT đã xong: chạy code tách khỏi hạn mức AI (api/run.js chargeRun, RUN_LIMITS 60/ngày gói free); bài tập tải được Main.java để chạy local (learn.js:455); quiz mặc định loại câu Claude (quiz.js:191-196).
- Có smoke test Playwright cho mọi data-route, kèm kiểm tra tràn ngang ở 360px (scripts/smoke.mjs).

## Lỗ hổng & đề xuất

### UX-01 — Deep link và handoff giữa các view bị gãy (lỗi thật, sửa rẻ)
- Tác động: high · Effort: S · Ai làm: mixed
- Bằng chứng: (1) dashboard.js:775 và jobs.js:996 link '#/quiz/<topic>'; dashboard.js:799 bỏ it.id khi map mục quiz của plan assess thành '#/quiz'. Trong khi đó quiz.js:699-710 render() bỏ qua params và reset Q.topics=[]. (2) review.js:179-180 link từng câu tới '#/flash/due/<id>', comment ghi 'meant to open that card first'. Nhưng flash.js:637-657 chỉ đọc params[0], còn buildDeck (flash.js:168-170) sắp theo hạn, nên luôn mở thẻ quá hạn nhất. (3) Nút 'Phỏng vấn thử theo công ty này' (companies.js:452-458) ghi localStorage 'sjp.mock.preset', nhưng mock.js không có dòng nào đọc localStorage, nên luôn mở preset mặc định 'java' (mock.js:180-192). Lỗi có từ commit d3cd0c18 (2026-10-22). (4) Comment ở bank.js:1109 nói 'chỉ áp bộ lọc đã lưu khi route không chỉ định chủ đề', nhưng các dòng 1113-1116 vẫn áp level/status/core/q đã lưu khi vào '#/bank/<topic>'. Vì vậy link từ plan, search hay review có thể ra danh sách bị lọc sai hoặc rỗng.
- Đề xuất: Làm 4 task nhỏ, mỗi task một file view: (a) quiz.js: nếu params[0] là topic id có trong App.topics() thì đặt Q.topics=[id] để màn setup chọn sẵn; sửa dashboard.js:799 thành '#/quiz/'+it.id. (b) flash.js: route '#/flash/due/<id>' đưa thẻ có id đó lên đầu deck. (c) mock.js: thêm route '#/mock/company/<id>' lấy c.focus, c.englishRequired và c.algoWeight (số bài coding); companies.js đổi nút thành link tới route này và bỏ localStorage. (d) bank.js: khi route có topic thì chỉ áp level, bỏ status/core/q đã lưu; hiện chip 'Đang lọc: … ✕' khi danh sách bị lọc. Integrator thêm 4 assertion tương ứng vào scripts/smoke.mjs để chặn tái phát.

### UX-02 — Vòng 'biết chỗ yếu → ôn lại' bị đứt ở quiz, AI interview, mock và flash
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: quiz.js:570-575 addQuizResult chỉ lưu total/correct/topics: không lưu wrongIds, không gọi setStatus. exam.js:265-279 có lưu wrongIds nhưng chỉ dùng để làm lại ngay ở màn kết quả. Màn kết quả quiz (quiz.js:452-470) chỉ có link chung '#/bank', không có link tới bài học hay câu hỏi theo câu sai. interview.js không gọi setStatus lần nào và không lưu seed_index; màn kết quả chỉ link '#/flash/<topics[0]>' (interview.js:722-723), còn study_next chỉ là text (718). Màn tổng kết mock không có link nào ra ngoài (link duy nhất là tab ở mock.js:1216) dù có mục 'Chủ đề cần cải thiện'. App.related chỉ được dùng ở bank, learn, labs, bugs; flash, quiz, review, mock, interview đều không dùng (grep).
- Đề xuất: MVP theo thứ tự: (a) quiz.js: lưu wrongIds vào quizHistory giống exam.js:279. Ở màn kết quả, mỗi câu sai có chip '📘 Học: <bài cùng track/tags>' (lấy từ App.lite('lessons')) và '📚 Câu hỏi chủ đề' → '#/bank/<topic>'. Màn setup thêm lựa chọn 'Ôn câu sai 30 ngày'. (b) interview.js: mỗi lượt lưu seed_index và last_answer.score (response đã có sẵn, không tốn thêm lượt AI). Cuối phiên gọi setStatus cho từng seed (≥ 4 known, 3 review, ≤ 2 unknown) và liệt kê link câu yếu + bài học (App.related). (c) mock.js: mục 'Chủ đề cần cải thiện' thêm nút Flashcard / Ngân hàng / Bài học theo topic. (d) flash.js: mặt sau thẻ thêm chip RELATED giống bank (xlinksHtml). Bốn task view giao free-agent; integrator chỉ review.

### UX-03 — Ôn flashcard/SRS hằng ngày nặng, nhất là trên mobile
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: flash.js:266 render cả App.md(q.a) ở mặt sau thẻ trước khối nút chấm (flash.js:268-272). Đo trên 2452 câu: đáp án median 5539 ký tự, p90 8786, trong khi đoạn Tóm tắt chỉ ~435 ký tự. flash không dùng App.ui.answer (view này chỉ có ở bank/learn/bugs/clean/jobs) nên thiếu bộ lọc '🎯 Tóm tắt + Trả lời mẫu'. flash.css không có thanh chấm sticky, nên ở 360px phải cuộn qua nhiều màn hình mới tới nút. .flash-a thiếu lang="en" với câu tiếng Anh, sai quy ước AGENTS §7. Bài học và từng bài tập vào SRS cùng chu kỳ với câu hỏi (app.js:104-111; learn.js:466, 577: known → 3 ngày). #/review yêu cầu 'đọc lại bài, làm lại câu kiểm tra… viết lại lời giải và chạy test' (review.js hint.lesson), nên nợ ôn tăng nhanh.
- Đề xuất: MVP (S): flash.js cardBack dùng App.ui.answer(App.md(q.a), {toc:false}), mặc định chỉ hiện Tóm tắt + Trả lời mẫu, có nút 'Xem đầy đủ'. flash.css: ở ≤ 640px cho .flash-grade sticky với bottom = var(--tabbar-h) + 8px. Thêm lang="en" cho .flash-a. Giai đoạn 2 (M): bài học đến hạn được ôn bằng 2–4 câu `check` làm ngay trong #/review (nạp l:<file>), chấm xong gọi setStatus. Bài tập 'lesson-…#k' có chu kỳ đầu dài hơn (ví dụ 7 ngày), hoặc chỉ hẹn ôn khi người học chọn; phần chu kỳ ở app.js do integrator làm.

### UX-04 — Phỏng vấn thử thiếu các vòng thực tế; dữ liệu đã có nhưng chưa được nối (phần phỏng vấn cần bổ sung)
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: PRESETS ở mock.js:31-39 gồm: java, micro, cloud, english, bank, scenario, coding, full. 'Full loop' chỉ là câu hỏi + 1 coding + ≥ 1 câu behavioral (mock.js:435-437). Không có vòng System Design, dù SD_PROBLEMS có 121 đề với bấm giờ từng pha và AI chấm theo rubric (sd.js:7). Không có vòng code review/debug, dù có 15 lab category review và 324 lab. Vòng behavioral không dùng STAR của chính người học (store.data.stories, #/career), cũng không dùng 19 STAR_STORIES mẫu. Cả 48 công ty đều có `process` mô tả các vòng thật, nhưng dữ liệu này chỉ được render thành chữ (companies.js:295-304); mock và interview không dùng. Plan assess và PATH cũng không xếp vòng nào trong số này (xem UX-05).
- Đề xuất: Sửa mock.js và companies.js; view tự await App.need(['sd']) hoặc lab:<file> khi bắt đầu nên không phải sửa data-manifest. (1) Preset '🏗️ System design 45′': chọn 1 đề SD theo level; hiện prompt cùng checklist pha (requirements → ước lượng → API → data model → high-level → deep dive → trade-off) có timer; người học tự chấm 1–5, hoặc mở '#/sd/<id>' để AI chấm. (2) Preset '🔍 Code review / Debug 20′': chọn 1 lab review hoặc incident; hiện scenario + artifact, người học ghi nhận xét, sau đó xem answer + rubric và tự chấm. (3) Preset '🗣️ Behavioral (STAR)': 4–5 câu topic behavioral; cạnh mỗi câu hiện câu chuyện STAR đã lưu khớp theme làm cue card; nếu chưa có thì link '#/career'. (4) 'Full loop' = 4 câu kỹ thuật + 1 coding + 1 SD rút gọn + 2 behavioral; phần tổng kết chấm theo từng vòng. (5) 'Loop theo công ty' qua route '#/mock/company/<id>' (UX-01): map chữ trong c.process sang loại vòng (coding/thuật toán → coding; system design/thiết kế → SD; English → english; HR/văn hoá → behavioral; còn lại là câu kỹ thuật theo c.focus). Tuỳ chọn thêm: gắn nhãn seen theo công ty (hiện mới có 14 câu; nguồn docs/research/voz-interview-reviews.md có 118 bài); đây là việc của khu vực nội dung.

### UX-05 — Lộ trình và plan phình to, lệch mục tiêu 6 tháng, không xếp lịch luyện phỏng vấn
- Tác động: high · Effort: L · Ai làm: mixed
- Bằng chứng: PATH có 28 chặng kéo tới tuần 59–60 (path-28), trong khi mục tiêu là đậu Senior trong 6 tháng (docs/PLAN.md §2, PLAN-v3). path-08 có 45 bài (~27 h) trong 3 tuần; path-11, -21, -24 mỗi chặng 35–36 bài. Tổng: 571 bài, ~346 giờ bài học. Một chặng chỉ 'xong' khi mọi bài đều known (header path.js); data và view không có khái niệm bài tuỳ chọn. Ước tính buildPlan (assess.js:302-314) với điểm ~50: 27 chặng ở mode full (path-15 optional bị bỏ) cho ~522 bài + 195 câu chốt + 27 quiz ≈ 347 giờ. Như vậy cần 44 tuần ở mức 8 h/tuần, hoặc 22 h/tuần cho timeline mặc định 16 tuần (ASSESS.plan.defaults). PATH có 0 id algo/lab/sd/bug, và item của plan chỉ gồm lesson/questions/review/quiz, nên lịch không bao giờ xếp coding, SD, debug lab, mock, AI interview hay luyện nói. Bài học phân theo level: mid 79 / senior 521 / lead 20, nên người hổng nền tảng có ít bậc đệm.
- Đề xuất: (1) js/data/path.js: mỗi chặng thêm `core: [≤ 6–8 id]` gồm bài nền và chủ đề hay bị hỏi; free-agent đề xuất danh sách, integrator duyệt. Các bài còn lại hiện thành 'Đào sâu (tuỳ chọn)'. Track lõi gói trong ≤ 26–30 tuần; phần dư tách thành track 'Đào sâu' giống PATH_PLATFORM. (2) path.js view: một chặng xong khi các bài core known và ≥ 70% câu chốt known. (3) assess.js buildPlan: chỉ xếp core; thêm item luyện: {k:'algo', n:2}/tuần theo pattern, {k:'lab'} 1/tuần lấy RELATED của bài core, {k:'mock'} cuối mỗi phase với topics = quizTopics, {k:'sd'} 1/tuần từ phase Senior, {k:'speak'} 10′/ngày. dashboard.js assessToday map các loại item mới sang href. (4) Cảnh báo khả thi: nếu needHours > hours × 1.5 thì gợi ý 'Chỉ học lõi' hoặc kéo dài timeline.

### UX-06 — Không mở thẳng được một câu hỏi hoặc một bộ câu
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: app.js:239 itemHref('question') trả về '#/bank/<topic>', và search-ui.js:45 ROUTE_OF.question cũng vậy. Chọn một câu trong kết quả Ctrl+K hay RELATED chỉ mở danh sách cả topic (english 329 câu, devops 285 câu) mà không mở câu đó. Mục '⭐ N câu lõi' của dashboard (dashboard.js:465) link tới '#/bank/<topic của câu đầu tiên>'. Mục 'câu chốt chặng' của plan assess link tới '#/bank/<topic>', trong khi chặng có sẵn danh sách id (PATH có 203 câu chốt, chỉ 111 câu mang tag core nên bộ lọc 'Câu lõi' cũng không khớp). bank.js:900 đã có openAndScroll(id) nhưng chỉ dùng cho banner 'đọc tiếp'.
- Đề xuất: (1) bank.js: route '#/bank/<topic>/<questionId>' gọi openAndScroll(id) và bỏ qua bộ lọc. (2) Integrator: App.itemHref('question') và ROUTE_OF.question trả về '#/bank/<topic>/<id>', để mọi link tới câu hỏi (search, RELATED, widget liên quan) mở đúng câu. (3) flash.js: route '#/flash/set/<id,id,…>' (≤ 30 id, bỏ id không hợp lệ). Dashboard dùng route này cho 'câu lõi hôm nay', assess dùng cho 'câu chốt chặng'. MVP gồm (1) và (2).

### UX-07 — Sáu nơi lập kế hoạch chồng lên nhau; thẻ 'Theo JD' là một plan tĩnh
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: plan.js chỉ là hub 4 thẻ link: assess, path, roadmap, roadmap/jd. Dashboard có 4 nguồn job → assess → jd → srs (dashboard.js:1), thêm #/jobs/prep. Ngoài ra có 2 luồng phân tích JD bằng AI (jobs.js:862, interview.js:444). roadmap.js có 7 phase / 26 tuần với tasks dạng text, 0 id bài học hay câu hỏi; mục #20 của AUDIT vẫn mở. JD_PLAN (roadmap.js:102) là plan tĩnh 'Phỏng vấn IT nhà máy / FDI & Senior Fullstack — 20 tuần', nhưng #/plan giới thiệu nó như lựa chọn chung 'Kế hoạch 20 tuần bám sát một JD cụ thể'. Trong khi đó luồng JD thật (#/jobs) lại nằm trong nhóm 'Khác' bị ẩn.
- Đề xuất: #/plan thành trang 'Kế hoạch của tôi'. Phần trên hiện ngay tuần hoặc ngày hiện tại của nguồn đang dùng (dùng lại App.dashSource và dữ liệu assess/jobs), có nút đổi nguồn. Phần dưới là 3 cách tạo kế hoạch: Test đầu vào (#/assess), Theo JD/công việc (#/jobs → prep), Lộ trình chuẩn (#/path). Bỏ thẻ '26 tuần' riêng: roadmap thành tab 'Lịch & nhật ký' của path, mỗi tuần trỏ tới chặng PATH core thay cho tasks text, giữ heatmap nhật ký. JD_PLAN chỉ hiện khi đã bật (roadmap.plan === 'jd'), hoặc đổi nhãn thành 'Mẫu: IT nhà máy/FDI'.

### UX-08 — Kiến trúc menu: tính năng phỏng vấn quan trọng bị ẩn, nhóm chỉ có 1 mục, tabbar mobile thiếu tab Phỏng vấn
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: index.html đặt #/jobs (JD → kế hoạch, nguồn số 1 của 'Hôm nay'), #/projects và #/sdlc (kể dự án end-to-end) trong nhóm 'Khác', nhóm này bị ẩn mặc định (base.css:118 body:not([data-showall])). Bước 2 của onboarding lại dẫn tới '#/jobs' (dashboard.js:995). Chỉ bật lại được ở #/account (account.js:714): Menu sheet trên mobile không có công tắc này, và Ctrl+K không tìm ra trang (xem UX-09). Nhóm 'Sự nghiệp' chỉ còn 1 mục hiện (career; invest chỉ admin), tức một dropdown cho một link. Tabbar mobile gồm Tổng quan, Ôn tập, Học, Luyện, Menu, nên tới mock, AI interview hay companies cần 3 chạm: Menu → mở nhóm → mục.
- Đề xuất: Sửa index.html và app.js (SECTION, updateSection). (1) Gộp 'Sự nghiệp' vào 'Phỏng vấn': Phỏng vấn thử [tự bấm giờ | AI | nói tiếng Anh], Theo công ty, Việc làm & JD (#/jobs, tab Tin tức), Dự án & SDLC, STAR/CV/nhật ký. 'Khác' chỉ còn Thi thử/CKAD/AWS, TOEIC, Freelance; invest chuyển vào menu tài khoản. (2) Tabbar: Tổng quan | Ôn tập | Học | Luyện | Phỏng vấn. Chuyển 'Menu' (mọi nhóm + ngôn ngữ/theme/AI) thành icon ☰ trên topbar mobile. (3) Thêm công tắc 'Hiện tất cả tính năng' vào Menu sheet.

### UX-09 — Phím '/' xung đột giữa tìm kiếm toàn cục và ô tìm của trang; Ctrl+K không tìm được trang
- Tác động: medium · Effort: S · Ai làm: integrator
- Bằng chứng: search.js:46 bắt '/' trên document; listener này đăng ký lúc tải trang nên chạy trước và mở hộp tìm toàn cục. bank.js:1147, learn.js:260, algo.js:809, labs.js:787, news.js:583 và jobs.js:1230 cũng gán '/' để focus ô tìm của trang. Hộp tìm toàn cục là div aria-modal không có focus trap (search-ui.js:294-316), nên handler của view vẫn focus ô tìm nằm dưới overlay. Gợi ý '<kbd>/</kbd> tìm kiếm' ở bank.js:1132 và learn.js:17 vì vậy là sai. KIND_ORDER ở search-ui.js:27 chỉ gồm loại nội dung (question…company), không có loại 'page', nên gõ 'toeic', 'ckad' hay 'việc làm' không ra trang tương ứng; các trang trong 'Khác' gần như không tìm thấy được.
- Đề xuất: search.js: bỏ qua '/' khi trang có ô tìm cục bộ (document.querySelector('#main input[type=search], #main [data-local-search]')); Ctrl+K vẫn là phím toàn cục. search-ui.js: thêm kind 'page', dựng từ mọi .nav a[data-route] (kể cả nhóm ẩn) với nhãn span và mô tả <small>; xếp lên đầu khi tên trang khớp truy vấn.

### UX-10 — Nhiệm vụ 'Hôm nay' không tự đánh dấu xong theo hoạt động thật
- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: dashboard.js:840 srsToday tính done chỉ từ tp.done[key], tức checkbox tick tay (dashboard.js:1169). Các mục job (dashboard.js:768) cũng vậy. Chỉ bài học trong plan assess tự tick khi status là known (dashboard.js:804). Trong khi đó store.daily đã log review/known/quiz/mock/algo/minutes (app.js:121-126) và progress[id].t lưu thời điểm chấm. Người học làm xong rồi quay lại vẫn thấy mục chưa tick.
- Đề xuất: dashboard.js: tự suy ra done mà vẫn giữ checkbox tay. review: số câu trong it.ids có progress.t ≥ startOfDay; core: mọi id đã chấm hôm nay; lesson/algo: status known hoặc được chấm hôm nay; quiz: daily.quiz > 0; mock/interview: daily.mock > 0; speak: drill đã chấm hôm nay. Áp dụng cho các nguồn srs, job và assess.

### UX-11 — Thiếu 'câu trả lời của tôi' và câu hỏi cá nhân từ phỏng vấn thật
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: DEFAULT_DATA (app.js:10-22) không có ghi chú hay bản trả lời theo từng câu. bank giữ câu trả lời đang gõ và kết quả AI chấm chỉ trong bộ nhớ (bank.js:118 S.answers, S.aiResult) và không lưu (comment bank.js:164), nên rời trang là mất. Ghi chú trong mock chỉ sống trong phiên. Nhật ký phỏng vấn ở career.js:299-303 chỉ xuất các câu chưa có trong ngân hàng ra file .txt; các câu này không thành thẻ ôn. Ứng viên Senior cần bản trả lời riêng gắn với dự án của mình.
- Đề xuất: Integrator: thêm store.data.myAnswers {id: {text, aiScore, updatedAt}} và store.data.myQuestions [{id:'my-<uid>', q, a, topic, updatedAt, deleted}], sync theo id/updatedAt như stories. Views (free-agent): bank lưu 'Bản trả lời của tôi' cùng điểm AI gần nhất; flash mặt sau hiện bản của tôi cạnh đáp án mẫu; mock điền sẵn bản đã soạn khi xem lại. career thêm nút 'Thêm vào ôn tập' cho từng câu trong nhật ký, tạo thẻ my-* đi vào SRS và #/review.

### UX-12 — Chỉ số 'sẵn sàng' lấy mẫu số là cả ngân hàng nên tụt khi thêm nội dung; hai công thức khác nhau
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: dashboard.js:1010 tính readiness = known/total từ App.stats() trên toàn bộ 3583 câu (app.js:339-344), gồm cả english, claude, kotlin, frontend. Theo TIERS [0,10,30,55,80] (dashboard.js:298), bậc 'Sẵn sàng Senior' cần ≈ 1971 câu và 'Offer-ready' cần ≈ 2866 câu. Ngân hàng tăng theo 50–75 task/ngày, nên % tụt dù người học không quên gì. companies.js:177-186 lại dùng công thức khác (focus topics, known + 0,5×review, mock chiếm 20%). Bộ câu lõi chỉ có 432 câu (index-light core).
- Đề xuất: Integrator viết App.readiness(scope) dùng chung. Mẫu số = 432 câu lõi ∪ câu chốt của plan/công ty đang chọn. Trọng số: kiến thức theo SRS 60%, quiz/assess gần nhất 20%, mock/AI interview 20%. Dashboard và companies dùng chung hàm này và ghi rõ 'trên N câu lõi'. Bỏ tier tính trên tổng ngân hàng.

### UX-13 — Bắt đầu quiz, exam hay assess phải tải toàn bộ 22 file quiz (8170 KB thô) trên mobile
- Tác động: medium · Effort: M · Ai làm: integrator
- Bằng chứng: quiz.js:478 await App.need(['quiz']); exam.js:539 và assess.js:600 cũng vậy. check-budget báo group quiz 8170 KB. Một quiz 10 câu của 1 topic vẫn tải cả câu chứng chỉ (cca/ccao/ccap/ccdv/ckad ≈ 2014 KB thô), dù các câu này đã bị loại khỏi pool mặc định (quiz.js:191-196).
- Đề xuất: data-manifest.js: thêm group 'z:<file>' cho từng file quiz, giống q:<file>, kèm map topic → file (mk-backlog.js:40-47 QUIZ_FILE đã có sẵn). Thêm App.needQuizTopics(topics). quiz và exam chỉ nạp file của các topic đã chọn; assess nạp theo areas.

### UX-14 — Bài học trùng chủ đề làm rối mục lục và lộ trình (AUDIT #11 chưa làm, còn nặng hơn)
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: Đếm theo tiêu đề bài học: 17 bài có 'circuit breaker' (microservices 12) và 33 bài có 'idempot*' (microservices 16, api 4); lúc AUDIT mới là 12 và ≥ 10. Có tiêu đề trùng y hệt: lesson-jvm-012/046 và lesson-jvm-029/039/045. Tất cả đều nằm trong PATH nên làm chặng phình (UX-05).
- Đề xuất: Bắt đầu từ hạng mục 'dedupe clusters' đã có trong backlog. Thêm field `supersededBy` (hoặc hidden) cho bài trùng: ẩn khỏi TOC #/learn và PATH nhưng giữ id để không mất tiến độ. Gộp các bài còn lại thành chuỗi 'cơ bản → nâng cao' bằng `order`. mk-backlog không sinh thêm bài cho chủ đề đã có ≥ 3 bài, như AUDIT đã đề xuất.

### UX-15 — Kiểm thử UI chưa phủ các luồng và màn 360px
- Tác động: medium · Effort: S · Ai làm: mixed
- Bằng chứng: smoke.mjs:64-66 chỉ kiểm tra tràn ngang 360px cho 6 route ('', bank, algo, mock, exam, exam/java-core). Không có assertion nào cho deep link hay handoff, nên lỗi UX-01 tồn tại từ 2026-10-22 mà không bị phát hiện. Agent không được mở trình duyệt, còn người dùng vẫn phải tự test UI.
- Đề xuất: Integrator: mở rộng danh sách 360px (learn, learn/<lessonId>, flash/due, quiz, review, labs/<id>, interview, companies/<id>, plan, path, assess, career, sd/<id>). Thêm kiểm tra handoff: '#/quiz/<topic>' có chọn sẵn topic, '#/flash/due/<id>' mở đúng thẻ, company → mock áp đúng topics. Người dùng chạy 'npm run smoke' và làm checklist tay 10 phút trên điện thoại thật sau mỗi đợt UX.

### UX-16 — Thành phần UI bị copy-paste nên lệch nhau
- Tác động: low · Effort: M · Ai làm: integrator
- Bằng chứng: viewTabsHtml có 18 bản trong 18 view, và cả 18 thân hàm đều khác nhau. Nhãn tab cùng một họ đổi theo trang: trên #/mock tab đầu là 'nav.sub.mock' = '⏱️ Tự bấm giờ', còn trên #/interview và #/speak cùng tab đó là 'nav.mock' = '🎤 Phỏng vấn thử' (mock.js:1218, interview.js:259, speak.js:251). exam.js dùng 'nav.sub.exam' ('📝 Tất cả đề'), còn aws.js:167 và ckad.js:13 dùng 'nav.exam' ('📝 Thi thử'). Có 4 engine trắc nghiệm riêng (quiz, exam, assess, aws), và nút '🚩 Báo sai' chỉ có ở quiz.
- Đề xuất: Integrator: tạo App.ui.familyTabs(route), dữ liệu họ khai báo một lần trong core (dùng chung cho #secbar). Tạo App.ui.mcq(item, opts) dùng chung: xáo đáp án, phím 1–9, explain, Báo sai, chip 'Học bài này' (UX-02). Free-agent chuyển dần từng view sang.

### UX-17 — Chế độ English lẫn tiếng Việt ở các màn học chính; khoá i18n có sẵn nhưng code không dùng
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: quiz.js khai báo 'quiz.resultCorrectText' (dòng 37) nhưng dòng 389 và 395 vẫn viết cứng 'Chính xác!' / 'Chưa đúng'. Màn kết quả viết cứng '<h1>Kết quả</h1>' và 'Làm lại câu sai' (dòng 454, 460). flash.js khai báo 'flash.flipHint' (18) và 'flash.followTitle' (32) nhưng dòng 251 và 267 vẫn viết cứng. bank.js:618 và 1124 viết cứng '<h1>Ngân hàng câu hỏi</h1>'; kbdHint ở dòng 1132 cũng vậy.
- Đề xuất: Free-agent: thay các chuỗi trên bằng App.t với khoá đã có. Integrator: check-i18n cảnh báo chuỗi có dấu tiếng Việt nằm ngoài App.i18n.add trong js/views.

## Nguồn
- d:/Senior/index.html
- d:/Senior/js/core/app.js
- d:/Senior/js/core/data-manifest.js
- d:/Senior/js/core/search.js
- d:/Senior/js/core/search-ui.js
- d:/Senior/js/core/related.js
- d:/Senior/js/core/answer.js
- d:/Senior/js/core/review.js
- d:/Senior/js/views/dashboard.js
- d:/Senior/js/views/plan.js
- d:/Senior/js/views/quiz.js
- d:/Senior/js/views/flash.js
- d:/Senior/js/views/review.js
- d:/Senior/js/views/bank.js
- d:/Senior/js/views/mock.js
- d:/Senior/js/views/interview.js
- d:/Senior/js/views/companies.js
- d:/Senior/js/views/learn.js
- d:/Senior/js/views/assess.js
- d:/Senior/js/views/career.js
- d:/Senior/js/views/jobs.js
- d:/Senior/js/views/sd.js
- d:/Senior/js/views/path.js
- d:/Senior/js/views/exam.js
- d:/Senior/js/views/account.js
- d:/Senior/css/base.css
- d:/Senior/css/views/*.css (flash, roadmap, interview, toeic, career, dashboard, jobs)
- d:/Senior/js/data/path.js
- d:/Senior/js/data/roadmap.js
- d:/Senior/js/data/assess.js
- d:/Senior/js/data/index-light.js
- d:/Senior/js/data/related-index.js
- d:/Senior/js/data/companies.js
- d:/Senior/js/data/q-*.js (do do dai dap an, 2452 cau)
- d:/Senior/docs/AUDIT.md
- d:/Senior/docs/PLAN.md
- d:/Senior/docs/PLAN-v3.md
- d:/Senior/docs/PLAN-v4-deep.md
- d:/Senior/docs/ASSESS.md
- d:/Senior/docs/research/voz-interview-reviews.md
- d:/Senior/scripts/smoke.mjs
- d:/Senior/scripts/check-budget.js (da chay, OK)
- d:/Senior/scripts/validate.js
- d:/Senior/api/run.js
- d:/Senior/api/_lib.js
- git log -S sjp.mock.preset (commit d3cd0c18)
