# T4217R — Fact-check nội dung mới của T4217

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4217 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed new AWS quiz questions qz-aws-164 → qz-aws-173 in js/data/quiz-ops.js (the only new content vs HEAD).
- Không có lỗi kiến thức: các API/flag, mặc định, cơ chế và số liệu đều đúng (SNS retry/DLQ subscription, EventBridge pattern lọc JSON lồng vs SNS filter attribute, Kinesis on-demand, Lambda SnapStart+Secrets Manager rotation cache, S3 versioning delete marker, Gateway vs Interface VPC endpoint cho on-prem, CloudWatch metric math tỷ lệ lỗi, MSK giữ Kafka protocol/Connect, Aurora reader endpoint + failover, ECS task role credential qua container endpoint).
- Không có lỗi markup (không backtick/`${` trong nội dung đáp án), không có chữ nước ngoài lẫn vào ngoài thuật ngữ kỹ thuật cần giữ nguyên tiếng Anh.
- node scripts/validate.js → OK. node scripts/check-owned.js tasks/T4217R-review.md → OK.