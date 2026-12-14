# T3737R — Fact-check nội dung mới của T3737

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3737 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review qz-aws-124..133 (10 câu mới). Kiểm tra kỹ thuật: SNS fan-out/retention 4-14 ngày, EventBridge Pipes, Kinesis 1MB record/500 record-5MB PutRecords, Lambda REPORT Init vs Duration, RDS hot standby conflict, S3 Deep Archive RestoreObject, S3 ETag CAS, ECS/EKS credential chain, Gateway VPC endpoint policy, CloudWatch anomaly detection — tất cả đúng. Không có lỗi kiến thức, markup hay ký tự ngoại lai.

Status: DONE
