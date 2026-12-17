# T3950R — Fact-check nội dung mới của T3950

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3950 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- microservices-166: sửa "Mỗi {{beginTransaction}} tăng epoch" → "Mỗi {{initTransactions}} tăng epoch" (epoch bump chỉ xảy ra khi initTransactions, không phải beginTransaction).
- microservices-167: xóa {{beginTransaction}} khỏi mô tả bump epoch (chỉ initTransactions mới tăng epoch).
- microservices-167: bỏ claim sai "Spring Boot 3.x / Spring Kafka 3.0+ tự append instance ID/random suffix cho transaction-id-prefix" → prefix phải unique per instance do người dùng đảm bảo (ví dụ ${spring.application.instance_id} qua downward API); Spring Kafka không tự append.
- microservices-167 (trả lời mẫu): cùng sửa claim tự append instance ID ở trên.
- microservices-168: sửa "{{ChainedKafkaTransactionManager}} từ Spring Kafka 2.8" → "(deprecated từ Spring Kafka 2.7)" (lớp tồn tại trước 2.8, bị deprecated từ 2.7); cùng sửa comment mã.
- Link refs: check-links.mjs → 0 hỏng. validate.js → OK. check-owned → OK.