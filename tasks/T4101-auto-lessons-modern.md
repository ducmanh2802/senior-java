# T4101 — 2 bài học (modern) vào lessons-modern.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`
After: T4006

Thêm **2 bài học mới** (track `modern`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) record + sealed interface + pattern matching cho switch (Java 21) để mô hình hoá kết quả nghiệp vụ thay cho exception; (2) Stream nâng cao: Collectors.groupingBy/partitioningBy/teeing, khi nào stream chậm hơn vòng for.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 bài học vào `js/data/lessons-modern.js`, nối tiếp bài cuối (027):
- `lesson-modern-028` (order 28, senior, 35'): sealed interface + record + record pattern/guard `when` + `PricingResult` thay vì exception; exercise Java 17 dùng instanceof pattern, 8 test, 4 câu check.
- `lesson-modern-029` (order 29, senior, 40'): báo cáo theo ngày — groupingBy/teeing/partitioningBy là nền (đã có ở 027), trọng tâm mới là top-N bằng `PriorityQueue` min-heap (O(n log N), bộ nhớ O(N)) so với `sorted().limit(N)` (O(n log n), O(n)); kèm bảng chi phí, tie-breaker bằng điểm, khi nào sorted+limit vẫn hợp lý, caveat JMH. Đây là góc "top-N + hot loop" khác 027, không lặp phần cơ bản.
- Lỗi cú pháp ở lần chạy trước: 2 prompt của 028/029 mở bằng nháy đơn nhưng đóng bằng backtick → file không parse; đã sửa thành template literal (nội dung giữ nguyên).
- Kiểm tra: `node --check` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4101-auto-lessons-modern.md` → `check-owned: OK`; `node scripts/test-lessons.js lesson-modern-028` → 1/1 (8/8), `lesson-modern-029` → 1/1 (6/6).
- Lưu ý: `node scripts/test-lessons.js` toàn bộ vẫn lỗi `lesson-jpa-041` trong `js/data/lessons-jpa.js` (reference chứa chuỗi `\n` literal) — file không thuộc task này, không sửa. `related-index.js`/`search-index.js` đang cũ theo cảnh báo của validate (do agent khác đang sửa dữ liệu); task này không sửa.
- Không git commit/push, không branch.
Reviewed-by: kilo (T4101R)
