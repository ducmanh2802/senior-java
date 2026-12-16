# T3878R — Fact-check nội dung mới của T3878

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3878 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `microservices-104`: sửa từ lạ "Bottleneck" → "điểm thắt" trong câu trả lời mẫu (câu còn lại đúng kỹ thuật: orchestration/choreography, Temporal/Camunda, schema registry, tracing, failover).
- `microservices-105`: sửa từ lạ "Downstream" → "dịch vụ phía sau" trong câu trả lời mẫu (còn lại đúng: retry chỉ lỗi tạm thời, idempotency key, circuit breaker, retry budget, Resilience4j).
- `microservices-101, 102, 103, 106, 107, 108`: nội dung mới đúng kỹ thuật (Kafka ISR/acks/min.insync.replicas, transactional outbox, DLQ poison vs transient, HMAC webhook, reconciliation/cutover, shadow/canary), không lỗi markup (không backtick, không `${`, không HTML), không thêm/xoá mục.
- Chỉ sửa file sở hữu `js/data/q-microservices.js`; không sửa nội dung đã có ở HEAD.
- `node scripts/build-light-index.js` + `node scripts/validate.js` → OK — không có lỗi. `node scripts/check-owned.js tasks/T3878R-review.md` → check-owned: OK.
