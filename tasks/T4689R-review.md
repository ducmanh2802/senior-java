# T4689R — Fact-check nội dung mới của T4689

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4689 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 7 câu mới qz-aws-194→200 trong js/data/quiz-ops.js: kỹ thuật đúng (Kinesis Data Streams checkpoint/replay 7 ngày; SnapStart chỉ published version + CRaC afterRestore; RDS read replica async lag, read-your-writes về primary; S3 strong consistency từ 12/2020 cho overwrite/delete; S3 Intelligent-Tiering + One Zone-IA; IRSA qua OIDC provider, trust policy namespace/serviceAccount, annotation eks.amazonaws.com/role-arn, AWS_WEB_IDENTITY_TOKEN_FILE/AssumeRoleWithWebIdentity; VPC Gateway endpoint S3 miễn phí + Interface endpoint SQS PrivateLink; CloudWatch alarm thiếu dữ liệu → INSUFFICIENT_DATA, treatMissingData mặc định miss giữ trạng thái; composite alarm AND logic + anomaly detection ML baseline; SQS FIFO MessageGroupId=orderId + MessageDeduplicationId cửa sổ 5 phút). Các câu multi có "(Chọn 2)", answer mảng tăng dần, 4 options. Không lỗi markup (không backtick/`${` trong template literal), không lẫn chữ nước ngoài ngoài thuật ngữ Anh. check-owned: OK.
Không có lỗi thuộc quiz-ops.js nên không sửa gì.
Chặn (ngoài quyền sở hữu, không sửa): build-light-index.js crash do lessons-design.js (của T4689, không phải T4689R) lỗi cú pháp Class.forName() trong template literal dòng 8502 (chưa có tại HEAD) → không thể sinh lại index-light.js, validate.js không in OK hoàn toàn (index-light cũ, path.js thiếu lesson-design-*). Không liên quan đến quiz-ops.js.
