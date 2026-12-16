# Độ phủ các vòng phỏng vấn (interview rounds coverage)

App phủ tốt các vòng nặng kiến thức. Technical Q&A có 3583 câu và 3934 quiz. System design có 121 đề, mỗi đề 5 pha bấm giờ. Debugging có 324 lab và 57 bug có test tái hiện. Behavioral/STAR có 104 câu, 19 mẫu và AI coach. English có 329 câu, 806 drill và AI interview tiếng Anh. Domain ngân hàng có 171 câu, 46 bài học và 44 đề SD.

Chỗ hổng nằm ở các vòng theo định dạng (format), không phải ở kiến thức:
- Chưa có online assessment có giờ kiểu iMocha/HackerRank/Codility, dù 40/48 hồ sơ công ty nhắc tới.
- SQL live chưa có bài viết query chạy được: 0/107 lab SQL yêu cầu viết query.
- Take-home, machine coding, AI-assisted coding và review kiến trúc hiện trạng (brownfield) gần như trống.

Mock 'Full loop' không giống một loop thật:
- Bốc ngẫu nhiên câu từ cả 30 topic. Nhóm Java core/collections/concurrency/jvm/spring/jpa chỉ chiếm 695/3583 câu (19%).
- Chỉ có 1 bài coding, và bài này không chạy test.
- Nút 'Phỏng vấn thử theo công ty này' đang hỏng: companies.js ghi key 'sjp.mock.preset' nhưng mock.js không bao giờ đọc key này.
- Field algoWeight của 48 công ty không được dùng ở đâu.

AI interview chỉ có một kiểu interviewer kỹ thuật với rubric kỹ thuật. Nó chưa mô phỏng được HR screening, behavioral, project deep-dive hay đàm phán offer. Muốn mở rộng thì phải sửa trong api/interview.js, vì api/ đã đủ 12 function của gói Hobby.

Hai vòng phổ biến chưa có công cụ hay nội dung riêng:
- Kể dự án thật trên CV: 17/48 công ty có vòng này.
- HR bằng tiếng Việt: 30/48 công ty có vòng HR, nhưng kho chưa có câu tiếng Việt nào cho 'vì sao chọn công ty' hay 'giới thiệu bản thân'.

Đàm phán lương có khoảng 15 câu và 58 drill, nhưng chưa có máy tính offer hay bài đóng vai.

Nhiều đề xuất làm được rẻ: OA, SQL, estimation và code review có thể chấm offline hoặc bằng quota chạy code. Quota này tách riêng, không tốn lượt AI, và Wandbox có sẵn sqlite-3.46.1. Phần AI chỉ tốn 1 lượt mỗi phiên qua endpoint có sẵn.

Lưu ý độ tin cậy của dữ liệu công ty: 56/187 bước quy trình là 'tham khảo/dự kiến', và 26/48 công ty có confidence thấp.

Thứ tự nên làm:
1. IR-02: bước sửa nhanh (S).
2. IR-06 và IR-05.
3. IR-01 và IR-07.
4. IR-03 và IR-04.

Đường dẫn trong evidence tính từ d:\Senior.

## Điểm mạnh
- Technical Q&A: 3583 câu có đáp án sâu. Ví dụ behavioral-012 dài 4734 ký tự, có khung STAR, ví dụ đời thực và trả lời mẫu. Có SRS, flashcard và 3934 quiz, trong đó 269 câu có code Java và 131 câu đoán output: đủ làm phần MCQ cho OA
- System design: 121 đề, gồm bank 44, bigtech 64, lead 34. Mỗi đề có 5 pha bấm giờ, tổng 45 phút: Requirements 5, Estimation 5, API 5, HLD 15, Deep dive 15. Mỗi đề có rubric 7–8 ý, reference 6–11 nghìn ký tự và 4 followups. Có nháp tự lưu, tự chấm 1–5 và AI chấm 1 lượt (js/data/sd-problems.js, js/views/sd.js)
- Debugging/incident mạnh nhất app. 324 lab với artifact giống thật: thread 72, gc 67, sql 107, incident 63, review 15. 57 bug Java có test tái hiện (P1 33). 12 kịch bản SDLC đi trọn một tính năng từ requirement tới bugfix
- Live coding: 171/171 bài có starter và tests (easy 26, medium 121, hard 24). Chạy thật trên Wandbox bằng quota chạy code riêng, không tốn lượt AI (api/run.js, RUN_LIMITS free 60/ngày). Có AI review, timer và lọc theo pattern. 160/171 bài có mục 'Lưu ý khi phỏng vấn'
- Behavioral/STAR: 104 câu behavioral và 19 STAR mẫu (star-stories.js). Mỗi mẫu có spoken, spoken_en, follow và adapt, theme từ Sự cố production tới Dẫn dắt. Có AI STAR coach, luyện kể 2 phút có đo tốc độ nói, và danh sách theme đánh dấu theme đã có story (#/career)
- English: 329 câu english và 806 drill (qa 241, shadow 325, term 240), drill có theme negotiation, project và intro. Có #/speak với TTS và STT, AI voice interview lang en, TOEIC LR 309 và TOEIC SW 204
- Domain ngân hàng/thanh toán: 171 câu banking, 46 bài học, 44 đề SD ngân hàng. Phủ Napas, ISO 8583/20022, reconciliation, AML/KYC, PCI. Mock có sẵn preset 'Ngân hàng / Fintech'
- AI voice interview nhiều lượt: chỉ tốn 1 lượt mỗi phiên. Chọn được theo topic, công ty (seeds từ câu hỏi của công ty) hoặc JD (App.ai.jd). Persona friendly hoặc strict, tổng kết có hire_signal và better_answer
- Dữ liệu công ty: 48 công ty với 187 bước quy trình, 362 câu hỏi, 174 nguồn có URL, 52 mục lương. Mỗi công ty ghi rõ mức confidence. Kho docs/research/voz-interview-reviews.md có 118 review kèm URL (2023–2026)
- Code review round đã có nền: 15 lab PR có rubric 7 ý và bảng lỗi 'Mức | Dòng | Vấn đề | Hậu quả'. Có 6 câu 'Review PR này (code do AI sinh)' (scenario-087..092)
- Career: AI review CV, nhật ký phỏng vấn thật có nút xuất các câu chưa có trong ngân hàng, và theo dõi việc ứng tuyển (watch → applied → interview → offer)

## Lỗ hổng & đề xuất

### IR-01 — Chưa có online assessment (OA) có giờ: MCQ + coding + SQL + English kiểu iMocha/HackerRank/Codility
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: js/data/companies.js: 40/48 hồ sơ mô tả bài test online. Chữ HackerRank xuất hiện 37 lần, Codility 29 lần.
- Mẫu ngân hàng: 'bài test 60–90 phút (Java core, Spring, SQL, OOP/design pattern, English)' (techcombank, tma-vietnam, fpt-software, nam-a-bank, vpbank-securities, mxv).
- Mẫu product: '2–3 câu algorithm easy–medium + SQL/CS trắc nghiệm 60–90 phút' (shopee, sap). Naver: '1 LeetCode medium + 1 SQL phức tạp + Java practical 120 phút'.

App hiện có:
- #/assess: khoảng 28 câu quiz, đồng hồ 20 phút nhưng không dừng bài (docs/ASSESS.md).
- #/exam: 4 đề Java (exams.js: java-core 25 câu/35 phút; spring, system-design, devops-cloud 20 câu/30 phút). Có hard stop (exam.js:311) nhưng chỉ có MCQ.
- Mock preset coding: 3 bài, mỗi bài 25 phút, không chạy test.

quiz topic english chỉ có 27 câu. Lưu ý: 56/187 bước quy trình là 'tham khảo/dự kiến'.
- Đề xuất: Schema: mở rộng window.EXAMS bằng mục kind:'oa', gồm:
- sections: [{type:'quiz', topics:{core:30, spring:25, sql:20, patterns:25}, count:20}, {type:'algo', difficulty:['easy','medium'], count:2}, {type:'sql', count:1} (bật khi IR-07 xong), {type:'english', source:'toeic-lr-part5', count:10}]
- minutes, passPct, style:'imocha'|'hackerrank'|'codility', desc (loại công ty nào hay dùng).

View #/exam (exam.js) thêm luồng OA:
- Chuyển giữa các section, một đồng hồ tổng có hard stop, ẩn hint và lời giải.
- Nút 'Chạy sample' chỉ báo số case pass. Khi nộp bài thì chạy full test qua App.ai.run (quota chạy code, không tốn lượt AI). Fallback: App.code.offline.
- Báo cáo kiểu HackerRank: điểm từng section, % test pass, thời gian từng section. Lưu vào quizHistory với mode 'exam'.

Chấm: 100% offline hoặc bằng quota chạy code, không AI.

Nội dung: 4 preset.
- Ngân hàng (iMocha) 60 phút: 25 MCQ + 5 English.
- Product (HackerRank) 90 phút: 2 algo + 1 SQL + 8 MCQ.
- Outsourcing (Codility) 120 phút: 3 algo.
- Senior bank 75 phút: 20 MCQ + 1 algo practical + 1 SQL.

Dùng lại 3934 quiz và 90 câu TOEIC Part 5 (TOEIC_LR) cho phần English, nên gần như không cần viết câu mới.

Phân việc:
- Integrator: validator cho sections, nạp lười nhóm quiz/algos/toeic.
- Free agent: view exam.js theo spec, 4 preset trong exams.js.

### IR-02 — Không có 'loop' theo vòng: Full loop trộn mọi topic, nút mock theo công ty hỏng, quy trình công ty chỉ là text, readiness chỉ đo kiến thức
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: - mock.js:427-447 buildItems chỉ sinh item kind 'q' và 'algo'. Preset 'full' có topics:null nên lấy cả 30 topic (mock.js:417). Nhóm Java core/collections/concurrency/jvm/spring/jpa chỉ 695/3583 câu (19%), còn english 329, devops 285, scenario 254, ai 186.
- companies.js:452-459 ghi localStorage 'sjp.mock.preset' rồi mở #/mock. mock.js không đọc key này: grep 0 kết quả, git log -S trên mock.js cũng chưa từng có. Vì vậy nút 'Phỏng vấn thử theo công ty này' mở form mặc định.
- Field algoWeight có ở 48/48 công ty nhưng không file nào trong js/views hay js/core dùng.
- companies.js:294-305 render 187 bước quy trình dạng text, không có link luyện.
- career.js:87 ROUNDS chỉ có ['HR','Technical','System design','Manager','Final'].
- dashboard.js:1138 interviewPlan.round luôn là 'technical'. Readiness = % câu đã thuộc (dashboard.js:1010).
- Đề xuất: 1) Sửa nhanh (S, free agent):
- mock.js đọc rồi xoá 'sjp.mock.preset' khi render, áp topics và english.
- companies.js gửi thêm algoWeight. Số bài coding: ≥0.5 → 2, 0.25–0.5 → 1, dưới 0.25 → 0.
- Đổi preset 'full' thành loop thật: 5 câu Java/Spring/DB + 1 scenario + 1 behavioral + 1 coding có chạy test.

2) Taxonomy vòng: App.ROUNDS (core) hoặc js/data/rounds.js, gồm [{id, name, en, route}].
- id: hr | oa | coding | sql | tech | sd | lld | review | debug | deepdive | behavioral | english | takehome | manager | offer.
- Thêm field type cho từng bước process. Free agent gắn nhãn 187 bước trong 2 task. Bước 'tham khảo/dự kiến' hiện mờ.

3) View:
- Trang chi tiết công ty có nút 'Luyện vòng này' theo type: oa → preset OA (IR-01), sd → #/sd lọc bank, review → #/labs review, hr → #/interview round hr…
- Nhật ký phỏng vấn trong career và form mục tiêu trên dashboard dùng chung danh sách vòng.

4) Readiness theo vòng, đặt trong #/plan hoặc chi tiết công ty, chấm offline:
- OA: điểm OA gần nhất.
- coding: % algo đã thuộc ở độ khó mục tiêu.
- sd: số đề đã làm và điểm TB trong sdHistory.
- behavioral: số story phủ các theme.
- english: điểm TB mock/interview tiếng Anh.
- review/debug: % lab đã giải.
- deepdive: độ đầy đủ hồ sơ dự án (IR-04).

Phân việc: integrator thêm enum vào validator; free agent làm view và gắn nhãn.

### IR-03 — AI interview chỉ có một kiểu vòng kỹ thuật, chưa có HR, behavioral, project deep-dive, system design nói và đàm phán offer
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: - api/interview.js:107-124: system prompt cố định 'interviewer … cho vị trí Java Backend'. RUBRIC (dòng 100-105) chấm theo cơ chế và trade-off kỹ thuật.
- normalize() (dòng 198-206) chỉ nhận lang, level, minutes, persona, focus ≤300 ký tự và seeds ≤12.
- interview.js:413 chỉ có mode topics/company/jd.
- Tiêu đề vòng HR/recruiter/culture có ở 30/48 công ty, đào sâu dự án 17/48, manager/final 25/48.
- api/ đã đủ 12 function: coach, cron-news, digest, grade, interview, jd, me, news, pay-webhook, pay, run, status. Gói Vercel Hobby không cho thêm endpoint.
- Đề xuất: Integrator sửa trong api/interview.js, không thêm function: thêm config.round, mỗi giá trị có persona, rubric và phần tổng kết riêng.
- tech: mặc định, giữ như cũ.
- hr: chấm động lực, độ nhất quán, kỳ vọng lương và notice, red flag.
- behavioral: chấm đủ S/T/A/R, ownership, có số liệu, bài học.
- deepdive: chấm kiến trúc, quyết định kèm phương án đã loại, số liệu scale, vai trò cá nhân, điều sẽ làm khác.
- sd: theo 5 pha của #/sd, có estimation.
- offer: HR giữ ngân sách ẩn trong seeds.ref. Chấm anchoring, range, tổng thu nhập, BATNA, giọng điệu.

Vẫn chỉ tốn 1 lượt hạn mức mỗi phiên.

Client (free agent, interview.js): thêm chip 'Loại vòng' và chọn seeds đúng nguồn:
- hr/behavioral: từ q-soft/q-remote.
- deepdive: từ hồ sơ dự án (IR-04).
- sd: từ SD_PROBLEMS.followups.
- offer: từ kịch bản NEGOTIATION (IR-14).

Nội dung: không cần thêm ngoài IR-04, IR-06 và IR-14. Đây là nền cho phần AI của 3 đề xuất đó.

### IR-04 — Không có công cụ chuẩn bị 'kể dự án thật trên CV' (project deep-dive)
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: 17/48 công ty có vòng đào sâu dự án. Techcombank: 'đào sâu dự án tâm đắc trên CV, đặt tình huống giả định cho dự án đó'. Bosch: 'vẽ sơ đồ kiến trúc dự án'.

Nội dung hiện có:
- Chỉ là câu hỏi chung: behavioral-025, behavioral-031, english-002/174/210.
- PROJECTS.interview (18 pet project) dạy kể pet project, không phải dự án thật.
- STAR coach chỉ xử lý từng trải nghiệm riêng lẻ.

App.store.data chưa có key cho hồ sơ dự án. Sync gộp theo id chỉ áp dụng cho stories, interviewLog và jobs (js/core/auth.js:128).
- Đề xuất: (a) Hồ sơ dự án do người dùng viết. Lưu trong App.store.data.stories với kind:'project' để dùng lại sync theo id/updatedAt, không phải sửa core. Gồm:
- id, updatedAt, kind:'project', name, role, period, domain, problem
- scale: {users, tps, data}
- architecture (~~~flow)
- decisions: [{what, alternatives, why, tradeoff}]
- incidents: [{symptom, root, fix, metric}]
- mine (phần tôi làm), metrics (trước/sau), redo (sẽ làm khác gì)

(b) Dữ liệu tĩnh window.DEEPDIVE (js/data/deepdive.js): khoảng 80 câu đào sâu theo lớp.
- Lớp: context, architecture, data, scale, reliability, security, decision, ownership, team, retrospective.
- Mỗi câu: {id:'dd-001', layer, q (có chỗ trống {{tech}} điền từ hồ sơ), why, good:[], red:[], follow:[]}.

View: tab #/career/project trong career.js.
- Form hồ sơ, kèm thước đo đầy đủ chấm offline: field trống, có số liệu không, có phương án thay thế không.
- 'Luyện đào sâu': bốc 8 câu đã điền từ hồ sơ, 2 phút/câu, mic App.speech, tự chấm theo good/red.
- Nút 'Phỏng vấn AI về dự án này': App.ai.interview round 'deepdive' (IR-03). seeds = câu đã điền, ref = tóm tắt hồ sơ ≤600 ký tự. Tốn 1 lượt mỗi phiên.

Nội dung free agent: 80 câu (2 task) và 3 hồ sơ mẫu (fintech, e-commerce, dự án maintain/legacy — loại khó kể nhất).

Integrator: validator và manifest cho DEEPDIVE.

### IR-05 — Live coding thiếu kiểm chứng và kỹ năng nói: mock coding không chạy test, algo không có luồng clarify → approach → code → test
- Tác động: high · Effort: M · Ai làm: free-agent
- Bằng chứng: - mock.js:590-596 renderAlgoExtra chỉ có nút Gợi ý và Lời giải, chấm bằng tự đánh giá 1–5.
- Trong khi đó 171/171 ALGOS có tests, và algo.js:603-611 đã chạy test qua App.ai.run (quota chạy code, không tốn lượt AI).
- algo.js không dùng App.speech lần nào.
- Chỉ 3/171 đề nhắc tới câu hỏi làm rõ.
- 43/48 hồ sơ công ty nhắc coding/thuật toán trong quy trình.
- Đề xuất: View, free agent:

mock.js:
- Thêm nút 'Chạy test'. Lưu passed/total vào kết quả và gợi ý điểm theo test (100% pass và đúng complexity → gợi ý 4).
- Bắt buộc viết ô 'Hướng tiếp cận + độ phức tạp' (≥2 dòng) trước khi mở editor.
- Ghi lại việc dùng gợi ý vào điểm.

algo.js thêm 'Chế độ phỏng vấn':
- Ẩn hint và lời giải tới khi hết giờ.
- Đi qua các bước: Clarify (ghi câu hỏi làm rõ và ca biên) → Approach → Code → Dry-run.
- Mic tuỳ chọn, hiện chỉ số nói bằng App.ui.speechStats.

Chấm: test (quota chạy code) + checklist giao tiếp offline. AI review hiện có là tuỳ chọn, tốn 1 lượt.

Nội dung: task 'deepen algos' theo lô 20 đề (9 task). Mỗi đề thêm '### Câu hỏi làm rõ nên hỏi' và '### Ca biên' vào solution.

### IR-06 — Vòng HR screening tiếng Việt mỏng; mock không có preset HR, behavioral hay lead
- Tác động: high · Effort: S · Ai làm: free-agent
- Bằng chứng: Đếm câu hỏi theo chủ đề HR trong q-soft, q-remote, q-english:
- 'Vì sao chọn công ty': 4 câu, đều tiếng Anh, 0 tiếng Việt.
- 'Định hướng 3–5 năm': 1 câu (EN).
- 'Giới thiệu bản thân': 3 câu (EN), 0 tiếng Việt.
- Điểm mạnh/yếu: 7 câu (3 tiếng Việt).
- OT/onsite/notice: 6 câu (2 tiếng Việt).
- Lý do nghỉ/layoff/gap: 9 câu (4 tiếng Việt).

30/48 công ty có vòng HR/recruiter/culture. voz #109 (2026-04-16, docs/research/voz-interview-reviews.md:1775-1782): HR gọi để kiểm tra tiếng Anh, rồi gửi 3 câu đọc code Java và bắt share màn hình để kiểm tra có dùng AI không.

mock.js:31-39 không có preset HR, behavioral hay lead.
- Đề xuất: Nội dung: 30 câu mới, topic behavioral, thêm vào q-soft.js (không đổi schema). Bối cảnh ngân hàng, outsourcing, product VN.
- Chủ đề: giới thiệu bản thân 60–90 giây, vì sao chọn công ty/ngân hàng, định hướng 3–5 năm, điểm mạnh/yếu, lý do nghỉ, gap/layoff, lương hiện tại và kỳ vọng, đang có offer khác, OT/onsite/notice, câu hỏi văn hoá, HR kiểm tra tiếng Anh.
- Mỗi đáp án có: 'HR thật sự kiểm tra gì', trả lời mẫu, bẫy, red flag.
- Gắn seen khi câu lấy từ docs/research có URL.

Thêm 2 preset mock:
- 'hr': topic behavioral và remote, 2 phút/câu, bật mic.
- 'lead': architecture, design, scenario, behavioral, lọc level lead.

Chấm: tự chấm kèm chỉ số nói; AI grade đã có, tốn 1 lượt/câu. Khi IR-03 xong thì có thêm phiên AI round 'hr'.

Khối lượng: 3 task × 10 câu + 1 task view.

### IR-07 — Vòng SQL live: không có bài viết query chạy được và tự chấm
- Tác động: high · Effort: M · Ai làm: mixed
- Bằng chứng: - 107 lab SQL (labs-sql.js, labs-sql-2.js) đều là chẩn đoán (EXPLAIN, lock, vacuum), 0 lab yêu cầu viết query.
- q-sql có 23/140 câu dạng viết query (sql-005 top 3 mỗi khách, sql-006 sao kê số dư, sql-007 streak, sql-016 đối soát 2 bảng…) nhưng chỉ để đọc đáp án.
- lessons-sql (22 bài) mô phỏng bằng Java.
- Không có SQL engine trong js/. api/run.js chỉ chạy Java: yêu cầu public class Main ở dòng 44, compiler openjdk.
- 30/48 công ty có SQL trong quy trình. Naver: '1 SQL phức tạp' trên HackerRank.
- Danh sách compiler công khai của Wandbox (wandbox.org/api/list.json, kiểm tra 2026-12-16) có sqlite-3.46.1 và sqlite-3.35.5 (language SQL).
- Đề xuất: SQL kata là một mục ALGOS có lang:'sql', dùng lại #/algo: editor, timer, hint, lời giải, SRS, AI review.
- pattern dạng 'SQL: Window function'…
- starter: khung query.
- tests: schema + seed cho nhiều case (ties, NULL, bảng rỗng) + kết quả mong đợi.

Integrator:
- App.code thêm nhánh SQL. assemble in marker cho từng case; parse so sánh các dòng đã chuẩn hoá, có hoặc không xét thứ tự.
- api/run.js nhận lang 'sql' và gọi compiler sqlite-3.46.1. Dùng quota chạy code, không tốn lượt AI.
- Fallback offline: tải file .sql, chạy bằng sqlite3 rồi dán output.
- Cần spike ngắn trước để xác nhận Wandbox sqlite nhận dot-command (.headers, .mode).

Đề phải dùng SQL chuẩn chạy được trên SQLite (CTE, recursive CTE, window function, FULL OUTER JOIN). Ghi chú khác biệt với PostgreSQL/Oracle trong solution.

Nội dung (free agent): 30 kata.
- Chuyển 23 câu viết query của q-sql thành bài chạy được, link qua related.
- Thêm 7 bài banking: running balance, đối soát, phát hiện giao dịch bất thường, top-N theo nhóm, dedupe giữ bản mới nhất, gaps-and-islands, pivot theo tháng.

Kata này cũng là nguồn cho section SQL của OA (IR-01).

### IR-08 — Vòng coding cho phép dùng AI (AI-assisted, xu hướng 2025–2026) chưa có format luyện
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: - docs/PLAN-v4-deep.md:13 tự ghi 'Vòng mới: … coding cho phép dùng AI → Luyện đúng format', nhưng chưa có dữ liệu hay view nào.
- Nội dung liên quan chỉ có 6 câu 'Review PR này (code do AI sinh)' (scenario-087..092) và scenario-129/130.

Bằng chứng thị trường trong repo:
- trusting-social (companies.js) yêu cầu 'AI-native development: coding agents (Cursor, Claude Code, Copilot)'.
- voz #74 (2025-05-20): ứng viên bị hỏi 'có sử dụng ChatGPT không, dùng hiệu quả và chính xác thì phải làm gì'.
- voz #109 (2026-04-16): HR bắt share màn hình để kiểm tra có dùng AI không.
- Đề xuất: MVP-0 (free agent, không đổi schema): 10 bài BUGS mới theo khung 'AI draft'.
- story: đề bài đã giao cho AI + lời giải thích tự tin của AI.
- starter: code AI sinh, trông đúng nhưng có lỗi tinh vi (ca biên, làm tròn tiền, race, N+1, thiếu kiểm quyền).
- tests: tái hiện lỗi.
- rootCause/fix: nhấn vào cách kiểm chứng (đọc diff, test ca biên, hỏi lại AI đúng cách).

MVP-1 (integrator + free agent):
- Field tuỳ chọn aiDraft: {spec, transcript, claims[]}.
- Trong #/bugs thêm ô 'Viết test bắt lỗi'. App.code chèn test của người học và chạy 2 lần: trên starter phải có ≥1 FAIL, trên reference phải PASS hết.
- Điểm = test bắt được lỗi + hidden test pass + checklist kiểm chứng. AI chấm RCA tuỳ chọn, 1 lượt.

Khối lượng: 10 bài (5 service Java/Spring, 2 consumer Kafka, 2 migration/SQL, 1 security), 2–3 task.

### IR-09 — Chưa có take-home assignment và vòng bảo vệ bài take-home
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: - 8/48 công ty có take-home: vnpay, shopee, nab-vietnam, gotymex, sap, covergo, tiki, vinsmart-future.
- voz #6 (2023-01-06): take-home 'implement API server theo requirement document… 1–2 ngày', rồi 'Round 2.5: take-home review… hỏi lý do dùng CTDL, cách mở rộng khi có yêu cầu mới'.
- voz #93 (2025-12-25): làm take-home 2 ngày, vòng sau team hỏi 'tại sao sử dụng dòng code này'.

App:
- 18 PROJECTS là pet project 2–12 tuần: không giới hạn thời gian, không có rubric chấm bài nộp.
- Chỉ 2 câu hỏi nhắc tới take-home.
- Đề xuất: Schema window.TAKEHOME (js/data/takehome.js):
- id:'th-001', title, level, timebox:'4h'|'2 ngày', companyType
- brief: markup, viết như requirement doc thật
- acceptance: [], deliverables: ['README', 'test', 'docker-compose']
- rubric: [{area, weight, look:[]}], redFlags: []
- review: [{q, a}], ít nhất 8 câu cho vòng bảo vệ
- extend: [], các yêu cầu mới hay bị hỏi
- reference: thiết kế mẫu + các đoạn code chính ≤30 dòng

View: tab 'Take-home' trong #/projects.

Chấm:
- Checklist rubric có trọng số, chấm offline.
- Luyện bảo vệ bài bằng timer và mic.
- AI tuỳ chọn: App.ai.grade trên README hoặc ghi chú thiết kế dán vào (1 lượt), hoặc App.ai.interview round 'deepdive' với seeds = review (1 lượt mỗi phiên).

Nội dung: 6 bài, 6 task: API chuyển tiền idempotent, import sao kê CSV 1 triệu dòng, URL shortener có rate limit, nhận webhook thanh toán có ký + retry, giữ ghế có hết hạn, dịch vụ tỉ giá có cache.

Integrator: manifest và validator.

### IR-10 — Vòng code review (PR review) ít bài và chỉ chấm được bằng AI
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: - Chỉ 15/324 lab là review (labs-review.js).
- Chấm bằng App.ai.grade hoặc tự đánh dấu (labs.js:463-470).
- Đáp án đã có bảng 'Mức | Dòng | Vấn đề | Hậu quả' (ví dụ lab-review-001: 3 blocker, 2 major, vài minor), nhưng chưa có dữ liệu cấu trúc để chấm offline.
- Vòng review code có trong quy trình của optimizely ('cách review code') và wizeline ('code review/refactor legacy'). Cũng được nêu trong docs/PLAN-v4-deep.md:24.
- Đề xuất: Schema: field tuỳ chọn issues cho lab category 'review': [{file, lines:[from,to], sev:'blocker'|'major'|'minor', key, label}]. Integrator sửa validator.

View labs.js:
- Bấm số dòng để thêm comment, chọn mức độ và loại lỗi từ danh sách key.
- Nút Approve / Request changes.

Chấm offline:
- Recall có trọng số: blocker 3, major 2, minor 1. Lệch ±2 dòng vẫn tính.
- Phạt khi flag sai và tính điểm quyết định đúng.
- AI chấm chất lượng lời comment là tuỳ chọn, 1 lượt.

Nội dung (4 task):
- Backfill issues cho 15 lab cũ từ bảng có sẵn trong answer (1 task).
- 15 lab mới (3 task): PR do AI sinh, cấu hình Spring Boot 3/4, JPA N+1, Kafka consumer, security, migration.

### IR-11 — Chưa có dạng bấm giờ có yêu cầu mở rộng cho vòng machine coding / practical OOP / pair programming
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: - LLD hiện chỉ ở dạng bài học: 8 bài lesson-architecture-001..008 (Parking Lot, Elevator, Notification, Vending, Movie booking, Splitwise, Logging, Undo/Redo), 10 bài patterns, 9 clean kata.
- ALGOS có 11 bài 'Practical/Design' (LRU, token bucket, order book…) nhưng starter chỉ ≤14 dòng.

Công ty:
- naver: 'Java practical 120 phút'.
- thoughtworks: 'pair programming… codebase có sẵn, viết API/refactor'.
- wizeline: 'Pair Programming (code review/refactor legacy)'.
- 6 công ty nhắc pair programming.
- Đề xuất: Không đổi schema.

Nội dung: 8 mục ALGOS, pattern 'Machine coding', độ khó hard.
- prompt: requirement + ràng buộc mở rộng.
- starter: interface và khung ≤80 dòng.
- tests: case pha 2 đặt tên bắt đầu bằng 'ext:'.
- follow[0]: yêu cầu mở rộng.

View algo.js cho pattern này:
- Mốc thời gian 90 phút.
- Chỉ hiện follow[0] sau khi pha 1 pass hết.
- Chạy App.clean.check (máy chấm clean code offline có sẵn) để cho điểm thiết kế.

Chấm: test (quota chạy code) + điểm clean code offline + AI review tuỳ chọn (1 lượt).

Pair programming: thêm 6 clean kata dạng 'code legacy + yêu cầu tính năng mới' (refactor trước rồi mới thêm), kèm câu nhắc giao tiếp.

Khối lượng: 8 bài machine coding (dùng lại domain của 8 bài LLD nhưng ở dạng vòng thi) + 6 kata, 4–5 task.

### IR-12 — Vòng Lead/Architect thiếu bài review kiến trúc hiện trạng (brownfield) và viết ADR
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: - 121 SD_PROBLEMS gần như toàn đề greenfield 'thiết kế hệ thống X'. Lọc theo legacy|monolith|migrat|strangler|hệ thống cũ… chỉ ra 5 đề (sd-029, 037, 039, 087, 103), và cả 5 chỉ trùng từ ngẫu nhiên ('đang chạy', 'chuyển sang', 'tách đơn').
- Có 34 đề level lead.
- ADR được nhắc trên 133 dòng của q-system-design.js, nhưng không có bài tập viết ADR.
- Phỏng vấn thật có panel kiến trúc sư (techcombank: 3 Solution Architect). Chủ đề hiện đại hoá hiện chỉ có ở dạng SDLC (sdlc-003 Java 8→21, sdlc-011 VM→EKS).
- Đề xuất: Schema: SD_PROBLEMS thêm kind:'review' và field tuỳ chọn current (markup: sơ đồ ~~~flow hiện trạng, số liệu, lịch sử sự cố).

Phases riêng:
1. Hiểu hiện trạng (5 phút)
2. Rủi ro và điểm nghẽn (10 phút)
3. Kiến trúc đích (10 phút)
4. Lộ trình migration (10 phút): strangler, CDC, dual-run, rollback
5. ADR (10 phút)

View: dùng lại #/sd (timer, nháp, reference, AI chấm theo rubric 1 lượt), thêm chip lọc 'review'.

Chấm: checklist rubric offline (IR-13) + AI tuỳ chọn.

Nội dung: 10 đề, 3 task:
- EOD batch core banking → gần real-time
- Monolith Spring MVC + Oracle → modular monolith
- VM on-prem → EKS
- Oracle → PostgreSQL
- Chuỗi REST đồng bộ → event-driven
- Nhiều service dùng chung DB
- Đối soát batch → streaming
- Nâng cấp cả fleet Java 8 → 21
- SaaS multi-tenant bị noisy neighbor
- Tích hợp SOAP với đối tác cũ

Integrator: validator cho kind và current.

### IR-13 — System design: estimation chỉ là ô text, rubric chỉ gửi AI, 13 đề mất nhãn loại
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: - 121/121 đề có pha Estimation 5 phút với guide có số liệu cụ thể. Ví dụ sd-001: '2.000 txn/s x 86.400 x 1 KB ~ 170 GB/ngày… 7 năm ~ 25 TB'. Nhưng người học chỉ gõ text, app không kiểm số.
- Chỉ có 2 câu hỏi chuyên về ước lượng: architecture-044, design-105.
- Rubric chỉ được dùng khi gọi AI (sd.js:665). Tự chấm chỉ là thang 1–5 (sd.js:41-42).
- sd.js:176-177 kindLabel chỉ biết bank/bigtech, chip lọc chỉ có ['all','bank','bigtech'] (sd.js:209). Dữ liệu còn có enterprise 9, fintech 2, streaming 1, observability 1, nên 13 đề hiện badge rỗng và không lọc được.
- Không script nào kiểm kind của SD.
- Đề xuất: Schema window.ESTIMATES (js/data/estimates.js):
- {id:'est-001', sd:'sd-001', prompt, givens:[], ask:[{label, unit, answer, tol}], steps (markup lời giải), tip}

View: tab 'Ước lượng' trong #/sd.
- Nhập số, 5 phút/bài.
- Chấm offline: đúng nếu nằm trong tol, hoặc lệch ≤0,3 bậc log10.

Thêm vào SD:
- Màn tổng kết hiện rubric dạng checkbox, tính điểm rubric % offline trước khi (tuỳ chọn) gọi AI.
- Sửa kindLabel và chip lọc cho mọi kind. Validator thêm enum kind.

Nội dung: 60 drill trích từ guide Estimation của 121 đề (3 task × 20) + 10 thẻ 'số cần thuộc' (latency, kích thước bản ghi, quy đổi QPS/ngày).

### IR-14 — Đàm phán lương/offer: có câu hỏi nhưng chưa có công cụ tính offer và luyện đóng vai
- Tác động: medium · Effort: M · Ai làm: mixed
- Bằng chứng: - Khoảng 15 câu: behavioral-012/042/054, remote-019/022, english-019/043/057/078/114/115/121/149/187.
- Drill negotiation: 20 qa + 38 shadow.
- Dữ liệu lương: 52 mục cho 34 công ty (companies.js, field pay) và docs/research/voz-salary-posts.md (3139 dòng).
- Không view nào tính gross↔net: grep TNCN/BHXH trong js/views ra 0.
- Chưa có so sánh offer hay đóng vai HR.
- jobs đã có trạng thái 'offer' (jobs.js:283) nhưng không lưu chi tiết offer.
- Đề xuất: (a) Tab 'Offer' trong #/career:
- Máy tính gross↔net: thuế TNCN luỹ tiến, bảo hiểm bắt buộc, giảm trừ gia cảnh.
- Đọc bảng tham số window.VN_TAX {effective, brackets, deductions, insuranceRates, caps, sources:[URL văn bản chính thức]}. Tham số đổi theo luật, nên free agent phải dẫn nguồn chính thức và integrator kiểm lại.
- So sánh 2–3 offer: lương 12 tháng + tháng 13 + thưởng + phụ cấp + ESOP + yếu tố phi tiền có trọng số.
- Lưu vào jobs[i].offer. jobs đã sync theo id nên không phải sửa core.

(b) window.NEGOTIATION (js/data/negotiation.js), 12 kịch bản:
- {id:'neg-001', context, hrOpening, hidden:{budgetMax, levers, dealbreakers}, steps:[{hr, options:[{say, score, why}]}], debrief}
- Luyện offline: chọn câu trả lời rẽ nhánh, không AI.
- Bản AI: App.ai.interview round 'offer' (IR-03), hidden đưa qua seeds.ref, 1 lượt mỗi phiên.
- Kịch bản: offer thấp hơn kỳ vọng 15%, bị ép lương sau layoff, counter-offer từ công ty cũ, exploding offer, contractor vs EOR, title vs lương, sign-on vs base, mua lại notice period…

### IR-15 — Nhãn 'Đã gặp ở phỏng vấn thật' gần như trống dù đã có kho review phỏng vấn
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: - Chỉ 14/3583 câu có seen, tất cả nguồn viblo 2025 (Grab, Axon, Naver, NAB).
- docs/research/voz-interview-reviews.md có 118 bài review kèm URL (2023: 31, 2024: 31, 2025: 31, 2026: 25), chưa được khai thác.
- companies.js có 362 câu hỏi công ty (7,5 câu/công ty) không link tới câu có đáp án.
- Bank không có bộ lọc 'đã gặp': app.js:177-178 chỉ hiện nhãn bên trong đáp án.
- Đề xuất: Không đổi schema. Free agent làm 6 task × 20 bài voz:
- Trích các câu hỏi kỹ thuật cụ thể trong bài.
- Tìm câu tương ứng trong ngân hàng (search-index hoặc grep).
- Chỉ thêm seen:[{company, year, round, url: URL bài voz}] khi bài viết thật sự có câu đó.
- Câu chưa có thì thêm câu mới vào đúng topic, kèm seen.

Integrator kiểm ngẫu nhiên 10% link.

View (free agent):
- bank thêm bộ lọc 'Đã gặp thật'.
- mock thêm tuỳ chọn 'Ưu tiên câu đã gặp thật'.

Kỳ vọng: 150–250 câu có seen. Đây cũng là nguồn seeds cho AI interview theo công ty (thay cho company.questions hiện không có ref).

### IR-16 — Câu hỏi ngược cho nhà tuyển dụng chưa có kho riêng và không được luyện
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: - Chỉ có english-079 và english-151.
- App.ai.jd trả về questions_to_ask, nhưng tốn 1 lượt và chỉ theo 1 JD.
- api/interview.js chỉ dặn 'mời ứng viên hỏi lại một câu nếu muốn', phần tổng kết không đánh giá câu hỏi đó.
- Màn kết thúc mock không có bước này.
- Tips của 41/48 công ty chỉ nói 'hỏi recruiter xác nhận quy trình/stack'.
- Đề xuất: MVP, không đổi schema: 6 câu behavioral mới. Mỗi câu là một tình huống: 'Nên hỏi gì ở vòng HR / tech lead / manager / vòng cuối / công ty remote / ngân hàng'. Mỗi đáp án có:
- 12–15 câu hỏi mẫu (tiếng Việt và tiếng Anh).
- Câu trả lời của nhà tuyển dụng tiết lộ điều gì.
- Red flag trong câu trả lời của họ.

Bước 2 (free agent, view): màn tổng kết mock và interview thêm bước 'Bạn có câu hỏi nào cho chúng tôi?'. Người học chọn 2 câu từ kho theo company.type, lưu vào interviewLog.

Chấm: checklist offline — câu hỏi cụ thể, gắn với vai trò, không hỏi lại điều JD đã ghi.

## Nguồn
- d:\Senior\AGENTS.md
- d:\Senior\js\views\mock.js
- d:\Senior\js\views\interview.js
- d:\Senior\js\views\assess.js
- d:\Senior\js\views\career.js
- d:\Senior\js\views\companies.js
- d:\Senior\js\views\speak.js
- d:\Senior\js\views\sd.js
- d:\Senior\js\views\algo.js
- d:\Senior\js\views\labs.js
- d:\Senior\js\views\bugs.js
- d:\Senior\js\views\clean.js
- d:\Senior\js\views\sdlc.js
- d:\Senior\js\views\projects.js
- d:\Senior\js\views\exam.js
- d:\Senior\js\views\plan.js
- d:\Senior\js\views\dashboard.js
- d:\Senior\js\views\jobs.js
- d:\Senior\js\views\bank.js
- d:\Senior\js\data\companies.js
- d:\Senior\js\data\sd-problems.js
- d:\Senior\js\data\algo.js
- d:\Senior\js\data\labs-review.js
- d:\Senior\js\data\labs-sql.js
- d:\Senior\js\data\labs-sql-2.js
- d:\Senior\js\data\bugs.js
- d:\Senior\js\data\clean.js
- d:\Senior\js\data\sdlc.js
- d:\Senior\js\data\projects.js
- d:\Senior\js\data\star-stories.js
- d:\Senior\js\data\drills-qa.js
- d:\Senior\js\data\drills-shadow.js
- d:\Senior\js\data\drills-term.js
- d:\Senior\js\data\exams.js
- d:\Senior\js\data\assess.js
- d:\Senior\js\data\q-sql.js
- d:\Senior\js\data\q-soft.js
- d:\Senior\js\data\q-remote.js
- d:\Senior\js\data\q-english.js
- d:\Senior\js\data\q-scenario.js
- d:\Senior\js\data\q-system-design.js
- d:\Senior\js\data\q-banking.js
- d:\Senior\js\data\lessons-architecture.js
- d:\Senior\js\data\lessons-sql.js
- d:\Senior\js\data\toeic-lr-1a.js (và các file toeic-lr-*.js)
- d:\Senior\js\data\quiz*.js
- d:\Senior\js\core\auth.js
- d:\Senior\js\core\app.js
- d:\Senior\js\core\data-manifest.js
- d:\Senior\api\interview.js
- d:\Senior\api\run.js
- d:\Senior\api\coach.js
- d:\Senior\api\_lib.js
- d:\Senior\runner\server.js
- d:\Senior\vercel.json
- d:\Senior\docs\ASSESS.md
- d:\Senior\docs\PLAN-v4-deep.md
- d:\Senior\docs\CONTENT-GAPS.md
- d:\Senior\docs\research\voz-interview-reviews.md
- d:\Senior\docs\research\voz-salary-posts.md
- d:\Senior\scripts\mk-backlog.js
- https://wandbox.org/api/list.json (danh sách compiler công khai, kiểm tra 2026-12-16: có sqlite-3.46.1, sqlite-3.35.5)
