# T3112R — Fact-check nội dung mới của T3112

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3112 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã fact-check 10 mục mới (qz-aws-104 → qz-aws-113) theo hành vi AWS hiện hành:
- 104 SQS visibility timeout (default 30s, max 12h, at-least-once, ChangeMessageVisibility, FIFO dedup 5 phút) — đúng.
- 105 Kinesis shard (ghi 1 MB/s hoặc 1000 rec/s, đọc 2 MB/s, enhanced fan-out 2 MB/s riêng, retention 24h→365 ngày, ProvisionedThroughputExceededException) — đúng.
- 106 Lambda SnapStart (Java 11/17/21, beforeCheckpoint/CRaC, giá trị init bị đóng băng) — đúng.
- 107 RDS Multi-AZ cổ điển (1 standby không đọc) vs Multi-AZ DB cluster (1 writer + 2 standby đọc được), read replica async không auto-failover, RDS Proxy chỉ pooling — đúng.
- 108 S3 strong read-after-write (2020), per-object, last-writer-wins, If-Match ETag — đúng.
- 109 ECS execution role vs task role, AmazonECSTaskExecutionRolePolicy — đúng.
- 110 VPC Gateway endpoint (S3/DynamoDB, miễn phí) vs Interface/PrivateLink (SQS, ENI, tính phí) — đúng.
- 111 CloudWatch alarm (treatMissingData default=missing, M-of-N datapoints, metric math, composite alarm) — đúng.
- 112 SQS (4→14 ngày, không replay) vs Kinesis (24h→365 ngày, replay) — đúng.
- 113 EventBridge Archive + StartReplay + DLQ target — đúng.

Không có API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup hay chữ nước ngoài lẫn vào. `node scripts/validate.js` → OK.
