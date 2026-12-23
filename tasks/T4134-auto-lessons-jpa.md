# T4134 — 2 bài học (jpa) vào lessons-jpa.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-jpa.js`
After: T4045

Thêm **2 bài học mới** (track `jpa`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Persistence context và dirty checking — bài tập tự viết "persistence context" nhỏ lưu snapshot và sinh UPDATE chỉ cho field đổi; (2) Optimistic locking với @Version — bài tập mô phỏng 2 transaction cập nhật cùng bản ghi, phát hiện xung đột và retry.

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
`node --check js/data/lessons-jpa.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 bài học track jpa, nối tiếp bài cuối:
- `lesson-jpa-044` (order 44): persistence context/dirty checking góc chi phí — identity map + snapshot, transaction dài, batch/flush/clear, readOnly; bài tập mini persistence context sinh UPDATE chỉ cột dirty.
- `lesson-jpa-045` (order 45): optimistic locking góc first-level cache — sau OptimisticLockException instance vẫn cũ, refresh()/clear()/transaction mới, isolation không sửa RAM; bài tập 2 transaction conflict + refresh trước retry.

Góc chọn khác bài 042 (dirty checking từng field/@DynamicUpdate) và 043 (conflict/retry cơ bản) để trùng lặp. verify: `node --check` OK, `qtool check` OK, `build-light-index` OK, test-lessons 044 13/13 và 045 15/15, `check-owned: OK`, `validate.js` OK (chỉ cảnh báo path/assess/index có sẵn). Full `test-lessons.js` còn 2 lỗi compile ở `lesson-security-010/013` (file không thuộc sở hữu, đang được sửa bởi agent khác). Không commit.
Reviewed-by: kilo (T4134R)
