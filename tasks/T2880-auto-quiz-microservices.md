# T2880 — 10 câu trắc nghiệm (microservices) vào quiz-design.js

Status: CANCELLED
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T2866

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-design.js` (topic `microservices`; id `qz-microservices-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-microservices-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: circuit breaker (Resilience4j: CLOSED/OPEN/HALF_OPEN, sliding window), retry + idempotency, saga, outbox, service discovery, API gateway, distributed tracing, consumer group Kafka và thứ tự message theo key. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-microservices đã có.

> Vòng 4 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu trắc nghiệm mới: qz-microservices-053 đến qz-microservices-062.

Chi tiết:
- 053: CircuitBreaker sliding window (count-based vs time-based)
- 054: CircuitBreaker HALF_OPEN behavior (permittedNumberOfCallsInHalfOpenState, failure rate threshold)
- 055: Retry an toàn (multi) - exception classification retriable vs non-retriable, retry budget
- 056: Saga orchestration compensation LIFO, idempotent compensation, durable state machine
- 057: Outbox pattern với Debezium CDC vs polling worker
- 058: Service discovery (multi) - client-side vs server-side discovery
- 059: API Gateway rate limiting - Token Bucket vs Leaky Bucket
- 060: Distributed tracing (multi) - head-based vs tail-based sampling, async context propagation
- 061: Kafka consumer partition assignment - RangeAssignor (eager) vs CooperativeStickyAssignor (incremental)
- 062: Kafka partition scaling - hash(key) % P thay đổi khi tăng partition, đảo thứ tự tạm thời

Validation: `node --check js/data/quiz-design.js` PASS. `node scripts/validate.js` không báo lỗi cho các câu mới; các lỗi hiện có là pre-existing ở file khác (q-ai.js, quiz-ops.js, bugs.js, lessons-*.js, v.v.) không thuộc sở hữu task này. `index-light.js` cần rebuild nhưng `build-light-index.js` bị lỗi cú pháp ở q-ai.js (file khác).
Reviewed-by: kilo (T2880R)
- CANCELLED (integrator 2026-12-21): Verify-failed từ tháng 11, nội dung đã mất khỏi worktree; huỷ để mở khoá chuỗi task phía sau (kilo làm tiếp).
