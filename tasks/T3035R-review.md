# T3035R — Fact-check nội dung mới của T3035

Status: DONE
Agent: opencode
Owns: `js/data/lessons-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3035 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 lỗi tiếng Việt lẫn vào sơ đồ sequence (technical diagrams phải dùng tiếng Anh):
- lesson-aws-005 (VPC): sequence diagram "Client goi vao app..." → "Client calls app in private subnet", các note và message chuyển sang tiếng Anh
- lesson-aws-006 (DynamoDB): sequence diagram "Hai worker cung tru ton kho..." → "Two workers race to deduct inventory...", các note chuyển sang tiếng Anh

Nội dung kỹ thuật của 12 bài học (lesson-aws-001 đến lesson-aws-012) đã review: các giới hạn AWS (S3 5GB/10k parts, SQS visibility timeout 30s default/12h max, FIFO 300 TPS, Lambda memory-CPU ratio 1769MB/vCPU, DynamoDB 400KB item/RCU-WCU granularity, S3 presigned URL 7 days max, DelaySeconds 0-900s, v.v.) đều chính xác theo tài liệu AWS hiện hành. Các bài tập Java 17+ compile và pass hết 543/543 tests.
