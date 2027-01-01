# T4776 — 10 câu trắc nghiệm (microservices) vào quiz-design.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T4709

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-design.js` (topic `microservices`; id `qz-microservices-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-microservices-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: circuit breaker (Resilience4j: CLOSED/OPEN/HALF_OPEN, sliding window), retry + idempotency, saga, outbox, service discovery, API gateway, distributed tracing, consumer group Kafka và thứ tự message theo key. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-microservices đã có.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu `qz-microservices-053` → `062` vào `js/data/quiz-design.js` (append trước `);`, không sửa mục cũ). Cấp độ: 2 mid, 6 senior, 2 lead; 3 câu `multi: true (Chọn 2)`: 054, 055, 062. Đáp án rải 0/1/2/3.

Góc đã chọn (tránh các ý đã bão hoà):
- 053: retry backoff + full jitter (số liệu 500 client), không phải idempotency key cơ bản hay circuit breaker.
- 054: TCC Try/Confirm/Cancel và xử lý Confirm thất bại, khác saga compensation/2PC.
- 055: outbox nhiều relay + thứ tự theo aggregate (`FOR UPDATE SKIP LOCKED`, partition theo aggregate), khác mục đích outbox và Debezium ở 041/046.
- 056: client-side vs server-side load balancing/discovery, không phải "discovery là gì" ở 047.
- 057: SSE qua gateway: buffering + idle/read timeout + heartbeat, không phải probe/graceful shutdown.
- 058: propagation trace context qua header/metadata Kafka, khác thread/context ở 015 và trace cơ bản ở 049.
- 059: consumer xử lý song song trong cùng partition làm mất thứ tự; không chạy song song trong partition, tách theo key.
- 060: outbox cho command của orchestrator saga (state + command cùng transaction), khác compensation ở 010.
- 061: gateway cache discovery stale + retry an toàn (idempotent/key) + HA, khác danh sách trách nhiệm gateway ở 048.
- 062: head vs tail sampling trace, khác sampling ngắn ở 015.

Không viết về circuit breaker, idempotency key cơ bản, Semaphore, structured concurrency, Redis lock, token bucket, cache stampede, keyset pagination, virtual threads, 4 golden signals, probe/graceful shutdown.

Kết quả: `node --check` OK; `node scripts/build-light-index.js` đã chạy (sinh lại `js/data/index-light.js`); `node scripts/validate.js` → `OK — không có lỗi.` (các warning steps/related-index/search-index là pre-existing, không phải lỗi của file này); `node scripts/check-owned.js tasks/T4776-auto-quiz-microservices.md` → `check-owned: OK`. Không commit.
Reviewed-by: opencode (T4776R)
