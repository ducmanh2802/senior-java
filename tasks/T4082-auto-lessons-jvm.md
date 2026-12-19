# T4082 — 2 bài học (jvm) vào lessons-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-jvm.js`
After: T3875

Thêm **2 bài học mới** (track `jvm`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Đọc thread dump — bài tập phân tích chuỗi thread dump dạng text (cho sẵn trong code) để tìm deadlock và lock bị chờ nhiều nhất; (2) Memory leak điển hình — bài tập mô phỏng cache static không giới hạn, đo kích thước và sửa bằng giới hạn + LRU.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Added 2 lessons to `js/data/lessons-jvm.js`:
- **lesson-jvm-055**: Phân tích thread dump: tìm deadlock và lock bị chờ nhiều nhất - covers thread states (RUNNABLE/BLOCKED/WAITING/TIMED_WAITING), deadlock detection via wait-for graph, and identifying most contended locks
- **lesson-jvm-056**: Memory leak điển hình: cache static không giới hạn, đo kích thước và sửa bằng giới hạn + LRU - covers unbounded cache simulation, LRU implementation via LinkedHashMap with accessOrder=true, and comparison between unbounded and bounded cache

Both lessons follow AGENTS.md mục 12 schema: goals (2-5 items), body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1 exercise each with Java starter/tests/reference/check, and 4 check questions. Lessons use IDs lesson-jvm-055 (order 55) and lesson-jvm-056 (order 56), continuing from the existing lesson-jvm-054.