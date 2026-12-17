# T3986R — Fact-check nội dung mới của T3986

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3986 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- microservices-169: xóa tên API bịa "LogNet" khỏi danh sách starter Spring gRPC (giữ net.devh grpc-spring-boot-starter).
- microservices-172: sửa tên header Dead-Letter Topic của Spring Kafka từ `kafka_dlt-exception-fqcn/message/stacktrace` và `kafka_dlt-original-topic/-partition/-offset` sang đúng `kafka_dltExceptionFqcn`, `kafka_dltExceptionMessage`, `kafka_dltExceptionStacktrace`, `kafka_dltOriginalTopic`, `kafka_dltOriginalPartition`, `kafka_dltOriginalOffset` (theo `DeadLetterPublishingRecoverer`).
- Không sửa nội dung đã có ở HEAD (microservices-001…168), bao gồm đoạn "LogNet" ở microservices-003 được giữ nguyên.
- node scripts/build-light-index.js → OK; node scripts/validate.js → OK — không có lỗi; node scripts/check-owned.js → OK.
