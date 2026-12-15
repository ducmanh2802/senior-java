# T3805 — 3 câu hỏi Senior Java (concurrency) vào q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T3791

Thêm **3 câu hỏi phỏng vấn mới** (topic: concurrency) vào `js/data/q-concurrency-jvm.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-concurrency-jvm.js`); đọc danh sách để **không trùng ý**.

Chủ đề: câu **live-coding "viết ngay"** có LỜI GIẢI JAVA ĐẦY ĐỦ (≤ 60 dòng, dùng JDK thuần, không phụ thuộc thời gian thực trong phần giải thích test): (1) thread-safe bounded blocking queue tự cài bằng ReentrantLock + 2 Condition (đối chiếu với wait/notify); (2) retry với exponential backoff + jitter (giới hạn số lần, chỉ retry lỗi tạm thời, Clock/Sleeper tiêm vào để test); (3) rate limiter token-bucket cài đặt thread-safe không dùng lock (AtomicLong/CAS) hoặc có lock. Mỗi câu nêu invariant, race có thể xảy ra, cách test bằng nhiều thread.

> **Tỉ lệ level:** ít nhất 40% số câu phải là `level: 'mid'` (câu nền tảng Senior phải nắm chắc: cơ chế cơ bản, so sánh 2 lựa chọn, lỗi phổ biến), phần còn lại senior/lead.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu live-coding: `concurrency-116` (mid, bounded blocking queue bằng ReentrantLock + 2 Condition, đối chiếu wait/notify), `concurrency-117` (mid, retry exponential backoff + jitter với Sleeper/Clock tiêm vào), `concurrency-118` (lead, token-bucket rate limiter vòng CAS trên AtomicReference). Tỉ lệ mid 2/3 đạt yêu cầu ≥40% trong blockquote của task.
- Góc chọn tránh bão hoà: đọc file thấy đã có câu giải thích cơ chế/thiết kế về các chủ đề này (producer–consumer, wait/notify, token bucket ở concurrency-033), nên 3 câu mới viết theo dạng live-coding "viết ngay" có lời giải Java đầy đủ, invariant, race và test đa luồng xác định; token bucket chỉ viết ở mức cài đặt theo ngoại lệ trong task.
- Đã chạy: `node --check js/data/q-concurrency-jvm.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK — không có lỗi (cảnh báo frontend-047/048/049 ngắn và related/search index cũ là có từ trước, không thuộc phạm vi task này), `node scripts/check-owned.js tasks/T3805-auto-q-concurrency.md` → check-owned: OK. Không commit.

Reviewed-by: kilo (T3805R)
