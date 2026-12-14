# T3734 — 2 bài học (testing) vào lessons-testing.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`
After: T3430

Thêm **2 bài học mới** (track `testing`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Test double: stub vs mock vs fake vs spy — bài tập tự viết fake repository và đếm lời gọi; (2) Test code phụ thuộc thời gian bằng Clock cố định — bài tập tính phí trễ hạn theo ngày với Clock.fixed.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-testing.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 2 bài học nối tiếp (order 25–26) vào `js/data/lessons-testing.js` bằng `qtool append` (không sửa mục đã có):
  - `lesson-testing-025` — Contract testing tự viết: stub nhà cung cấp trả payload vỡ hợp đồng (thiếu field, sai sku, version cũ, số tiền không hợp lệ) và consumer fail-fast nêu tên field; tolerant reader cho field lạ, version kiểm tra ngưỡng tối thiểu. Bài tập Java thuần: `PriceClient` kiểm tra hợp đồng, stub bằng lambda, 7 test deterministic.
  - `lesson-testing-026` — Test flaky do trạng thái dùng chung/thứ tự chạy: truy vết bằng chạy lặp + chạy riêng lẻ so với suite + đảo thứ tự, cách ly fixture (fake mới mỗi test, dọn trong `finally`), quarantine có thời hạn thay retry mù. Bài tập Java thuần: `Fixture.reset/freshRepo/runIsolated`, 5 test deterministic.
- Lý do chọn góc: hai ý được giao (test double stub/mock/fake/spy; Clock cố định tính phí trễ hạn) đã có ở các bài 001, 002, 008, 009, 010, 011, 013, 014, 018, 021, 022, 023 trong cùng file, nên chọn hai góc kề cận chưa có: hợp đồng giữa consumer/provider (dùng stub có kịch bản vỡ) và flaky do ô nhiễm trạng thái dùng chung.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-testing-025` RESULT 7/7 và `lesson-testing-026` RESULT 5/5; `node scripts/check-owned.js tasks/T3734-auto-lessons-testing.md` → `check-owned: OK`. Không commit.

Reviewed-by: kilo (T3734R)
