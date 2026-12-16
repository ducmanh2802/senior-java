# Nội dung nhóm Soft skills & English (behavioral, english, remote, testing, autotest)

Nhóm Soft skills trong topics.js gồm 5 chủ sở hữu: testing, autotest, behavioral, english, remote. Câu hỏi tự luận nằm trong q-soft.js (testing + behavioral), q-english.js, q-remote.js, q-autotest.js; trắc nghiệm trong quiz.js, quiz-autotest.js, quiz-gaps.js. Lúc đếm bằng `node` eval đối chiếu với validate.js, nhóm này có 661 câu hỏi tự luận (testing 93, behavioral 113, english 329, remote 81, autotest 45) và 336 câu trắc nghiệm (testing 90, behavioral 89, english 27, remote 40, autotest 90). Bài học chỉ có testing 28 (lessons-testing.js) và autotest 15 (lessons-autotest.js); behavioral, english, remote không có file lessons-*.js. STAR stories 19 (star-stories.js), drills 806 (drills-qa 241, drills-shadow 325, drills-term 240) phục vụ #/speak qua TTS/STT trình duyệt, không tốn lượt AI. validate.js in OK — không có lỗi. Mã mục: CS. Báo cáo này chỉ xét nội dung nhóm soft, không xem lại giao diện/UX (analyze-ux-flow.md) và vòng phỏng vấn (analyze-interview-rounds.md), không trùng với audit-content-java.md, audit-content-framework.md, audit-content-arch.md.

## Điểm mạnh

- Nhóm đủ 5 chủ đề (testing, behavioral, english, remote, autotest), mỗi chủ đề có câu hỏi tự luận và trắc nghiệm; q-soft (testing + behavioral = 206 câu) có đáp án dài, ví dụ/code/số liệu, follow-up và tags.
- q-english 329 câu tự luận tiếng Anh (lang: 'en') — lớn nhất nhóm, phục vụ phỏng vấn quốc tế; mỗi câu có câu trả lời mẫu, cụm từ hữu ích, lỗi người Việt hay mắc và > Senior tip.
- star-stories.js 19 câu STAR, đủ 10 tema (Sự cố production, Hiệu năng, Thiết kế, Deadline gấp, Xung đột, Mentoring, Thất bại, Chủ động, Thuyết phục, Dẫn dắt), có spoken (tiếng Việt) và spoken_en (tiếng Anh), kèm adapt và follow-up.
- drills 806 (241 qa + 325 shadow + 240 term) phục vụ #/speak bằng TTS/STT của trình duyệt, không tốn lượt AI.
- validate.js in OK — không có lỗi cho schema dữ liệu nhóm này.

## Lỗ hổng & đề xuất

### CS-01 — Không có bài học cho 3/5 chủ đề: behavioral, english, remote

- Tác động: high · Effort: M · Ai làm: free-agent
- Bằng chứng: lessons-testing.js 28 bài, lessons-autotest.js 15 bài; không tồn tại lessons-behavioral.js, lessons-english.js, lessons-remote.js (ls js/data/lessons-*.js). Trong khi english có 329 câu hỏi và behavioral 113 câu, người học chưa có bài lý thuyết kèm bài tập Java tự chấm cho 3 chủ đề này.
- Đề xuất: Viết 3–5 bài học cho mỗi chủ đề (behavioral, english, remote) theo mẫu lesson-collections-001 (body ≥ 2500 ký tự, 1–3 bài tập có starter/tests/reference, check 2–4 câu, code chỉ JDK chuẩn). Bài english có ví dụ tiếng Anh kèm dịch và giải thích thuật ngữ lần đầu xuất hiện. Sau đó chạy node scripts/test-lessons.js (reference pass 100%, starter biên dịch được và không pass hết) và node scripts/validate.js.

### CS-02 — Phân bố level lệch senior, mid dưới chuẩn ở behavioral/english/testing

- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: behavioral 113 câu: mid 18 (16%), senior 59 (52%), lead 36 (32%). english 329 câu: mid 50 (15%), senior 220 (67%), lead 59 (18%). testing 93 câu: mid 15 (16%), senior 57 (61%), lead 21 (23%). Tiêu chuẩn AGENTS §6: khoảng 25% mid / 55% senior / 20% lead. mid dưới chuẩn ở 3 chủ đề lớn, lead vượt chuẩn ở behavioral (32%), không phù hợp dev 4 năm cần bậc đệm.
- Đề xuất: Khi thêm câu mới, ưu tiên level mid (cơ bản: test pyramid, tự giới thiệu tiếng Anh, profil Upwork, viết test automation đầu tiên, STAR cơ bản) cho đến khi mid đạt gần 25% trong mỗi chủ sở hữu.

### CS-03 — refs và seen hiếm; english 329 câu chưa có refs

- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: testing refs 8 / seen 1; behavioral refs 8 / seen 2; english refs 0 / seen 0 (329 câu); remote refs 0 / seen 0; autotest refs 128 / seen 0. refs giúp app hiện mục "📚 Tìm hiểu sâu hơn" (AGENTS §13); seen gắn câu đã gặp ở phỏng vấn thật, chỉ gắn khi có nguồn thật có URL.
- Đề xuất: Bổ sung refs (tối đa 5 câu, url https, type doc/video/article/book/course) cho câu khó, ưu tiên tài liệu chính thức; gắn seen cho 10–15 câu testing/behavioral/remote có nguồn review thật. Kiểm tra link YouTube bằng node scripts/check-links.mjs trước khi dùng. Không đoán, không gắn seen nếu không có URL.

### CS-04 — autotest ít câu hỏi tự luận (45) nhưng nhiều trắc nghiệm (90)

- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: q-autotest.js 45 câu hỏi tự luận (ít nhất nhóm Soft skills), trong khi quiz-autotest.js 90 câu trắc nghiệm (gấp 2 lần câu hỏi). lessons-autotest.js đã có 15 bài.
- Đề xuất: Thêm 20–30 câu hỏi tự luận autotest (Playwright, REST Assured, BDD, CI, thiết kế framework test) cân bằng mid/senior/lead, có ví dụ mã và số liệu thực tế; chạy node scripts/validate.js.

### CS-05 — remote hard-code số liệu Upwork (phí 10%, tỷ giá, Connects) cần gắn thời điểm

- Tác động: medium · Effort: S · Ai làm: free-agent
- Bằng chứng: q-remote.js ghi con số như phí dịch vụ 10%, ví dụ tỷ giá 25.000 VND/USD, mức Connects. Nền tảng Upwork thay đổi thường xuyên; file chưa rõ từng con số đã được kiểm tra trang chính thức chưa.
- Đề xuất: Đánh giá lại từng con số, thêm "(tại thời điểm viết …)" hoặc mô cơ chế thay vì con số cứng; ưu tiên link trang trợ giúp Upwork chính thức trong refs.

### CS-06 — STAR stories chủ yếu senior (12/19), Mentoring và Thuyết phục chỉ 1 câu

- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: star-stories.js 19 câu, level: senior 12, mid 3, lead 3; tema: Sự cố production 3, Mentoring 1, Thuyết phục 1, Hiệu năng 2, Thiết kế 2, Deadline gấp 2, Xung đột 2, Thất bại 2, Chủ động 2, Dẫn dắt 2.
- Đề xuất: Thêm 2–3 câu STAR level mid cho tema Mentoring, Thuyết phục, Xung đột; giữ spoken + spoken_en đầy đủ, kèm adapt và follow-up.

### CS-07 — drills 806 (báo cáo cũ ghi 744), drills-term 240 thuật ngữ hỗn hợp tiếng Anh chung/Java backend

- Tác động: low · Effort: M · Ai làm: free-agent
- Bằng chứng: drills-qa.js 241, drills-shadow.js 325, drills-term.js 240 → tổng 806 (không phải 744 = 176+328+240 như báo cáo trước). drills-term 240 thuật ngữ hỗn hợp từ tiếng Anh chung (height, width, data, receipt…) và Java/backend (stream, collection, JVM, garbage collection, Hibernate, Lombok, bean, DTO, POJO, autowiring…). Phục vụ #/speak qua TTS/STT trình duyệt, không tốn AI.
- Đề xuất: Kiểm tra trùng lặp id/nội dung giữa 3 file drills; bổ sung 20–30 drill-term về thuật ngữ Java backend phổ biến trong phỏng vấn tiếng Anh (ví dụ Stream, Optional, CompletableFuture, @Transactional, deadlock, race condition); chạy node scripts/validate.js.

### CS-08 — Không có câu tiếng Anh (lang: 'en') ngoài chủ đề english

- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: Chỉ q-english.js có lang: 'en' (329 câu). Không có câu tiếng Anh nào trong testing, behavioral, remote, autotest (node eval ngoài english = 0), dù màn #/speak, mock english và AI interview cần câu kỹ thuật tiếng Anh để luyện phỏng vấn quốc tế.
- Đề xuất: Thêm 10–15 câu tiếng Anh phân tán theo chủ (testing, behavioral, remote, autotest), gắn lang: 'en'; view gắn lang="en" lên phần tử chứa câu (AGENTS §7). Câu tiếng Anh không dùng trong tính SRS tiếng Việt.

## Hạn chế của bản kiểm tra

- Chỉ đọc dữ liệu (node -e, grep, node eval), không đọc nguyên file data lớn; không thay đổi file data nào (Owns chỉ là docs/drafts/plan-v5/audit-content-soft.md).
- Số câu hỏi/quiz/bài học/drills đếm bằng node eval đối chiếu với validate.js.
- Không kiểm tra link ref/seen bằng node scripts/check-links.mjs vì không chắc link tồn tại; đề xuất không gắn seen mới nếu không có nguồn thật.
- validate.js còn cảnh báo related-index.js và search-index.js đã cũ so với dữ liệu (văn bản chung, không nhóm soft); đây là việc integrator chạy node scripts/build-related-index.js và build-search-index.js, nằm ngoài phạm vi báo cáo nội dung.

## Nguồn

- D:/Senior/js/data/topics.js (nhóm Soft skills: testing, autotest, behavioral, english, remote)
- D:/Senior/js/data/q-soft.js, q-english.js, q-remote.js, q-autotest.js (câu hỏi)
- D:/Senior/js/data/quiz.js, quiz-autotest.js, quiz-gaps.js (trắc nghiệm)
- D:/Senior/js/data/lessons-testing.js, lessons-autotest.js (bài học; lessons-behavioral/english/remote.js không tồn tại)
- D:/Senior/js/data/star-stories.js (STAR stories), drills-qa.js, drills-shadow.js, drills-term.js (drills)
- D:/Senior/AGENTS.md (§4, §5, §6, §7, §13: schema câu hỏi, markup, chuẩn chất lượng, view, refs/seen)
- Kết quả `node scripts/validate.js` → OK — không có lỗi.

Status: DONE
