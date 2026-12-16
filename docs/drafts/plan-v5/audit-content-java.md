# Nội dung Java: primer, core, collections, modern, kotlin, concurrency, jvm, patterns

Đối chiếu độ phủ câu hỏi/quiz/bài học của 8 chủ sở hữu (primer, core, collections, modern, kotlin, concurrency, jvm, patterns) với docs/market-jd-trends.md (30 JD Senior Java, 10/2026) và docs/CONTENT-GAPS.md (Oracle 1Z0-830, Spring Professional, Baeldung…). Lúc đo có 645 câu hỏi trong 8 chủ này, quiz 25–155 câu/topic, bài học 0–50 bài/topic. Lấy mẫu 6 câu kiểm chuẩn mục 6 AGENTS.md (mã CJ): toàn bộ 6 câu đủ **Tóm tắt**, các mục ###, ví dụ đời thực có số liệu, trả lời mẫu khi phỏng vấn, > Senior tip, dài trên 1500 ký tự. Phát hiện 1 lỗi kỹ thuật nghiêm trọng (Java 25 gán nhãn sai LTS), chủ đề patterns mỏng, lệch level giữa các topic, bài học thiếu ở primer/kotlin, nhãn seen và câu tiếng Anh gần như trống. Báo cáo không trùng với docs/drafts/plan-v5/analyze-ux-flow.md (luồng view/UX) và analyze-interview-rounds.md (vòng phỏng vấn).

## Điểm mạnh
- Java 21/25 được covers tốt: virtual thread 92 lần nhắc, record 156, sealed 41, pattern matching 34, structured concurrency 26, ScopedValue 25; CONTENT-GAPS đánh giá "đủ" cho mảng này của 1Z0-830. Nhưng các câu liên quan cần ghi rõ trạng thái preview/final đúng JDK.
- 6 câu mẫu (primer-001, core-001, modern-004, concurrency-007, jvm-002, patterns-001) đạt chuẩn mục 6 AGENTS.md: có **Tóm tắt**, mục ###, ví dụ đời thực có số liệu, trả lời mẫu, > Senior tip; dài 5.165–8.630 ký tự.
- Các câu có refs trỏ tài liệu chính thức (openjdk.org/jeps/…, docs.oracle.com/javase/specs/…), ví dụ modern-040 refs JEP 453.
- Tổng level 8 chủ đề gần khuyến nghị AGENTS §6 (~25% mid / 55% senior / 20% lead): mid 138 (21%), senior 367 (57%), lead 140 (22%).

## Lỗ hổng & đề xuất

### CJ-01 — Sai kỹ thuật: Java 25 được gắn nhãn "LTS" trong 3 câu hỏi
- Tác động: high · Effort: S · Ai làm: free-agent
- Bằng chứng: js/data/q-java.js:15731 (modern-089) viết "Java 25 là LTS kế tiếp Java 21 (GA 16/9/2025)"; q-java.js:15895 (modern-091) viết "nâng 20 dịch vụ Spring Boot từ Java 21 lên Java 25 LTS"; js/data/q-concurrency-jvm.js:5775 (jvm-076) viết "Java 25 LTS thì dùng được" về FFM. Java 25 (9/2026) là phiên bản intermediates hỗ trợ 6 tháng, KHÔNG phải LTS; LTS là Java 21 (9/2023) và Java 27 (9/2027). FFM là final từ JDK 22 (JEP 454), ScopedValue final từ JDK 25 (JEP 506) — phần này đúng, chỉ sai khẳng định LTS và ngày GA.
- Đề xuất: Sửa 3 câu: thay "Java 25 LTS" bằng "Java 25 (phi LTS, hỗ trợ 6 tháng)", LTS kế tiếp là Java 27 (9/2027); sửa ngày GA 9/2025 thành 9/2026. Giữ phần mô tả JEP 485/506/513/511 đã đúng. Kiểm tra lại toàn bộ 11 lần nhắc "Java 25" trong các file sở hữu để không còn khẳng định LTS.

### CJ-02 — Chủ đề patterns mỏng nhất: chỉ 12 câu hỏi
- Tác động: medium · Effort: S/M · Ai làm: free-agent
- Bằng chứng: patterns có 12 câu hỏi (mid 4/senior 6/lead 2), 32 quiz, 10 bài học — ít nhất trong 8 chủ sở hữu (core 128, jvm 111, concurrency 117, modern 99, collections 73, kotlin 68, primer 37). JD mẫu trong market-jd-trends.md nhắc "OOP/design pattern" trong vòng đánh giá online (techcombank, tma-vietnam…).
- Đề xuất: Thêm 8–10 câu patterns (mẫu: Factory, Adapter, Facade, Proxy, Command, Observer vs sự kiện, Chain of Responsibility) cân bằng mid/senior/lead. Chỉ THÊM câu mới, không sửa câu cũ (luật file dữ liệu).

### CJ-03 — Lệch level bên trong topic: concurrency/jvm/modern thiếu mid; primer 30 mid chỉ 1 lead
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: concurrency 14 mid / 77 senior / 26 lead; jvm 14 / 69 / 28; modern 14 / 55 / 30 — cực ít mid, không phù hợp người 4 năm cần bậc đệm. Primer ngược lại 30 mid / 6 senior / 1 lead. Khuyến nghị AGENTS §6: ~25% mid / 55% senior / 20% lead. Tổng 8 chủ: mid 138 (21%), senior 367 (57%), lead 140 (22%) — gần chuẩn tổng thể nhưng lệch trong từng topic.
- Đề xuất: Thêm 6–8 câu mid cho concurrency, jvm, modern (ví dụ câu cơ bản về virtual thread, G1/ZGC, Stream) và 2–3 câu senior/lead cho primer.

### CJ-04 — Bài học thiếu ở primer (0) và kotlin (0)
- Tác động: medium-low · Effort: M · Ai làm: free-agent
- Bằng chứng: kotlin có 68 câu hỏi + 100 quiz nhưng 0 bài học (lessons-kotlin.js chưa có); primer 37 câu hỏi + 25 quiz, 0 bài học. Các chủ khác có 16–50 bài (concurrency 42, jvm 50, modern 25, collections 25, core 16, patterns 10).
- Đề xuất: Viết 3–5 bài lesson-primer và 3–5 bài lesson-kotlin theo mẫu lesson-collections-001 (body ≥ 2500 ký tự, exercises có starter/tests/reference, check 2–4 câu). Chạy node scripts/test-lessons.js: reference phải pass 100%, starter phải biên dịch được và không pass hết.

### CJ-05 — Nhãn seen (đã gặp ở phỏng vấn thật) hiếm: chỉ 3/645 câu
- Tác động: medium · Effort: M · Ai làm: free-agent
- Bằng chứng: Chỉ collections-003 (Naver 2025), modern-001 (NAB 2025), concurrency-118 (Axon 2025) có seen; primer/core/kotlin/modern/jvm/patterns đều 0. docs/research/voz-interview-reviews.md có 118 bài review kèm URL (2023–2026) chưa được khai thác cho chủ đề Java (xem analyze-interview-rounds IR-15 về quy trình chung).
- Đề xuất: Gắn seen[{company, year, round, url}] cho 20–30 câu Java có nguồn thật trong voz (chỉ gắn khi bài review thật sự nêu câu đó và có URL). Bộ lọc "Đã gặp thật" trên bank là việc của khu vực view, nằm ngoài bản audit nội dung này.

### CJ-06 — Không có câu hỏi tiếng Anh (lang: 'en') nào trong 8 chủ kỹ thuật Java
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: 645 câu trong primer/core/collections/modern/kotlin/concurrency/jvm/patterns có 0 câu lang: 'en'; trong khi màn #/speak, mock english và AI interview cần câu kỹ thuật tiếng Anh để luyện phỏng vấn quốc tế (7/30 JD yêu cầu English, market-jd-trends.md §2).
- Đề xuất: Thêm 10–15 câu tiếng Anh phân tán theo chủ (gợi ý core, collections, concurrency, modern, jvm), gắn lang: 'en'; view gắn lang="en" lên phần tử chứa câu (AGENTS §7). Câu tiếng Anh không dùng trong phần tính SRS tiếng Việt.

### CJ-07 — Ít câu có refs tài liệu tham khảo (kotlin 0, primer 0)
- Tác động: low · Effort: S · Ai làm: free-agent
- Bằng chứng: refs: core 39, collections 23, modern 26, concurrency 47, jvm 36, patterns 12; nhưng kotlin 0/68 và primer 0/37. refs giúp app hiện mục "📚 Tìm hiểu sâu hơn" (AGENTS §13).
- Đề xuất: Bổ sung refs (tối đa 5 câu, url https, type doc/video/article/book/course) cho câu kotlin và primer quan trọng; ưu tiên docs.oracle.com, openjdk.org/jeps, docs.spring.io. Kiểm tra link bằng node scripts/check-links.mjs trước khi dùng link YouTube.

### CJ-08 — Mở rộng mẫu kiểm chuẩn và tự động hóa trong validate.js
- Tác động: low · Effort: S · Ai làm: integrator
- Bằng chứng: Chỉ lấy mẫu 6 câu (primer-001, core-001, modern-004, concurrency-007, jvm-002, patterns-001) đủ tiêu chí mục 6 AGENTS.md; chưa có quy trình tự động kiểm tra độ dài/cấu trúc đáp án, nên lỗi tương tự CJ-01 có thể lặp lại mà validate.js không phát hiện.
- Đề xuất: Lấy mẫu ít nhất 20 câu (tối thiểu 1 câu/topic sở hữu) kiểm thủ công mục 6; sau đó integrator bổ sung kiểm tra tự động vào scripts/validate.js (cảnh báo đáp án dưới 1500 ký tự, thiếu **Tóm tắt**/### Ví dụ đời thực/### Trả lời mẫu/> Senior tip). Đây là đề xuất, chưa sửa file core.

## Nguồn
- docs/market-jd-trends.md
- docs/CONTENT-GAPS.md
- AGENTS.md (mục 4, 5, 6, 8, 13)
- js/data/q-primer.js, q-java.js, q-kotlin.js, q-concurrency-jvm.js, q-patterns.js (câu hỏi của 8 chủ sở hữu)
- js/data/quiz.js và js/data/quiz-*.js (trắc nghiệm)
- js/data/lessons-*.js (bài học)
- js/data/topics.js
- docs/research/voz-interview-reviews.md
- docs/drafts/plan-v5/analyze-ux-flow.md (định dạng báo cáo tham khảo)
- docs/drafts/plan-v5/analyze-interview-rounds.md (tránh trùng lặp)
