# T4013R — Fact-check nội dung mới của T4013

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4013 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 4 câu hỏi được sửa đổi trong T4013 (microservices-169, 170, 171, 172):

- **microservices-169** (sync vs async, REST/gRPC vs messaging): Đã xóa đoạn "Tóm tắt" trùng lặp, cập nhật "Trả lời mẫu khi phỏng vấn". Kỹ thuật chính xác: availability coupling math (0.999^n), gRPC/Spring gRPC, Envoy load balancing HTTP/2, timeout <1s, circuit breaker.
- **microservices-170** (Kafka vs RabbitMQ): Thêm câu kinh nghiệm "Kafka vận hành phức tạp hơn, chỉ xài khi thực sự cần replay hoặc throughput cực lớn". Kỹ thuật chính xác: RabbitMQ Streams 3.9+, quorum queue (Raft), classic mirrored queue deprecated 4.0, AWS SQS/SNS thay RabbitMQ.
- **microservices-171** (at-least-once, idempotency): Thêm tham chiếu "Two Generals problem" cho exactly-once impossible, thêm khuyến nghị đo "duplicate suppressed per minute". Kỹ thuật chính xác: Kafka transactions chỉ exactly-once trong Kafka, enable.idempotence, AckMode.RECORD, PostgreSQL ON CONFLICT.
- **microservices-172** (retry, DLQ, blocking vs non-blocking): Thêm "deadlock" vào danh sách transient error (đúng, deadlock DB là transient), thêm monitoring lag các topic -retry-*. Kỹ thuật chính xác: @RetryableTopic config, KafkaConsumerBackoffManager pause partition, DLT headers, max.poll.interval.ms concern.

Không phát hiện lỗi kỹ thuật, lỗi markup, hay ký tự nước ngoài lẫn vào. Validation: OK. check-owned: OK.
