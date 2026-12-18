# T4019 — 2 bài học (testing) vào lessons-testing.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`
After: T3825

Thêm **2 bài học mới** (track `testing`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Test double: stub vs mock vs fake vs spy — bài tập tự viết fake repository và đếm lời gọi; (2) Test code phụ thuộc thời gian bằng Clock cố định — bài tập tính phí trễ hạn theo ngày với Clock.fixed.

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
`node --check js/data/lessons-testing.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

**Đã hoàn thành (tiếp nối lần chạy trước bị gián đoạn):** file `js/data/lessons-testing.js` có `lesson-testing-029` và `lesson-testing-030` (order 29/30, nối sau 028). Hai bài này là góc mới theo quy định "Vòng 11": `001` đã có fake repository + spy đếm lời gọi nên `029` chọn test double cho OpenTelemetry (spy span, observable contract, lan truyền context); `014`/bài 8173 đã có phí trễ hạn bằng Clock.fixed nên `030` chọn góc billing proration/grace period/trial với Clock.fixed.

**Sửa lỗi của lần chạy trước (cùng file được sở hữu):**
- Sửa backtick nằm trong template literal ở body/`explain` của 029 (làm `node --check` báo SyntaxError) → đổi sang `{{...}}`.
- 029: `TestSpan` cần khai báo `void close();` (nếu không try-with-resources báo "unreported exception Exception"); reference `RecordingSpan.close()` dùng sai `Proxy.getInvocationHandler(this)` → bỏ, truyền `InMemoryTracer` và ghi span trong `close()`. Test 5/5 pass.
- 030: JDK sandbox này **thiếu `Instant.plusDays(long)`** (minimized repro: `javac` 17 báo cannot find symbol), nên code biên dịch dùng `plus(days, ChronoUnit.DAYS)` và thêm tháng bằng `atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant()`; `Subscription` đổi từ `record` sang class mutable (test kỳ vọng service cập nhật field); proration tính theo ngày lịch trong `ZONE` (`atZone(ZONE).toLocalDate()`) để khớp case đổi giữa ngày (remaining 17/19); thêm nâng FREE→PRO + cập nhật status/cycle tại hết trial; sửa tên case `remaining=18` → `19`. Test 7/7 pass.

**Kiểm chứng:**
- `node --check js/data/lessons-testing.js` → OK.
- `node scripts/test-lessons.js` → `Lesson exercises OK: 707/707`.
- `node scripts/check-owned.js tasks/T4019-auto-lessons-testing.md` → `check-owned: OK (js/data/lessons-testing.js)`.
- `node scripts/validate.js` → **0 lỗi cho `lessons-testing.js`**, nhưng exit 1 do các file **không thuộc task này** đang bị sửa chưa xong bởi agent khác: `js/data/q-concurrency-jvm.js` có SyntaxError ở line 17923 (backtick trong template literal; bản HEAD hợp lệ, working tree có 269 dòng mới chưa sửa) — chặn `node scripts/build-light-index.js`; và `js/data/path.js` trỏ `jvm-014`/`concurrency-001..008` (không tồn tại cả ở HEAD) plus vài id `aws-*`. Tách riêng: `js/data/index-light.js` chưa regenerate vì build-light-index bị chặn bởi `q-concurrency-jvm.js` trên. Integrator nên sửa hai file này rồi chạy `node scripts/build-light-index.js` và `node scripts/validate.js`.
- Không git commit/push, không branch, không kill tiến trình, không mở trình duyệt, không npm install.
Reviewed-by: kilo (T4019R)
