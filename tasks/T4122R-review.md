# T4122R — Fact-check nội dung mới của T4122

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4122 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review nội dung mới của T4122 trong js/data/quiz-ops.js (qz-aws-154..163, 10 câu trắc nghiệm AWS):
- Kiểm tra kỹ thuật: tất cả đáp án/cơ chế đúng (SNS fan-out + SQS filter policy, SnapStart Java 11+, Multi-AZ vs Read Replica cross-region, S3 strong read-after-write overwrite, Glacier Flexible 90 ngày, cross-account IAM role + sts:AssumeRole, ECR interface endpoint dkr+api, CloudWatch Anomaly Detection, Gateway vs Interface VPC endpoint, Kinesis reshard split). Không có lỗi kiến thức cần sửa.
- Kiểm tra markup: không có backtick thô, `${` đã escape, multi-answer có "(Chọn 2)" và answer tăng dần.
- Không trùng id với câu đã có ở HEAD (qz-aws-154..163 là mới).
- node --check OK; node scripts/build-light-index.js OK; node scripts/validate.js → OK; node scripts/check-owned.js → OK.
