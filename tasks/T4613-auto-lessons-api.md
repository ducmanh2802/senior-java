# T4613 — 2 bài học (api) vào lessons-api.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-api.js`
After: T3042

Thêm **2 bài học mới** (track `api`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Rate limiting token bucket — bài tập tự cài token bucket với Clock giả, nhiều client độc lập.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/lessons-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 bài học vào `js/data/lessons-api.js` (chỉ thêm, không sửa mục cũ):
- `lesson-api-027` (order 27): "Leaky bucket và GCRA: burst được qua ngay hay phải trễ?" — 2 bài tập Java (Gcra + KeyedGcra, LeakyQueue + KeyedLeaky) với đồng hồ giả (`nowMillis`) và nhiều client qua `ConcurrentHashMap`; 4 câu check.
- `lesson-api-028` (order 28): "HTTP/2 so với HTTP/1.1: multiplexing, head-of-line blocking và khi nào HTTP/1.1 vẫn đủ" — 2 bài tập (simulator lập lịch h1/h2/loss, Http2Tracks rule ID/RST_STREAM); 4 câu check. Chủ đề này chưa có trong file (001 chỉ nhắc HTTP/2/HTTP/3 ở phần background), nên chọn làm bài thứ hai.

Về nội dung đề bài (1) "Rate limiting token bucket ...": file đã có `lesson-api-011` (token bucket thread-safe + cost + fake clock + keyed), `015`, `019` (multi-tier/refund) và `025` (fake clock/multi client/burst) — token bucket với đồng hồ giả và nhiều client đã được cài 3–4 lần. Theo luật "nếu ý đã có trong file thì chọn góc khác gần nhất chưa có", 027 chọn thuật toán kế tiếp cùng chủ đề: leaky queue (burst bị trễ, đầy thì 429) và GCRA (policer một trạng thái, tương đương token bucket) — vẫn rate limiting, vẫn bài tập Java tự chấm với đồng hồ giả và nhiều client độc lập. Không viết lại token bucket để tránh trùng.

Đã chạy:
- `node --check js/data/lessons-api.js` → OK
- `node scripts/build-light-index.js` → ghi `js/data/index-light.js`
- `node scripts/validate.js` → `OK — không có lỗi.` (các warning `path.js`/`assess`/`related-index.js`/`search-index.js` là có sẵn, không phải lỗi)
- `node scripts/test-lessons.js lesson-api-027` → 2/2 exercise OK (reference 6/6 và 6/6; starter fail hết)
- `node scripts/test-lessons.js lesson-api-028` → 2/2 exercise OK (5/5 và 5/5; starter fail hết)
- `node scripts/check-owned.js tasks/T4613-auto-lessons-api.md` → `check-owned: OK (js/data/lessons-api.js)`

Git: không commit/push/tạo branch. `git diff --numstat` cho `js/data/lessons-api.js`: 345 additions, 0 deletions (chỉ thêm). `js/data/index-light.js` chỉ bị regenerat theo lệnh build-light-index.
Reviewed-by: kilo (T4613R)
