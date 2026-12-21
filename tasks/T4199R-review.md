# T4199R — Fact-check nội dung mới của T4199

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4199 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
T4199 chỉ bổ sung đoạn `### Trả lời mẫu khi phỏng vấn` của 5 câu aws-041, aws-042, aws-043, aws-044, aws-045 (xem `git diff HEAD -- js/data/q-aws.js`). Review kỹ thuật:
- aws-041: ECS Fargate managed, EKS phức tạp/chi phí con người, mặc định Fargate cho đội 5–20 người service HTTP — đúng, không số liệu bịa.
- aws-042: IRSA (OIDC + trust policy theo ServiceAccount) vs Pod Identity (agent + association qua EKS API), credential tạm qua SDK, Pod Identity ưu tiên cluster mới — đúng cơ chế.
- aws-043: explicit Deny thắng, sau đó Allow không bị SCP/boundary chặn, còn lại implicit deny; SCP/boundary chỉ giới hạn không cấp quyền — đúng.
- aws-044: NAT Gateway tính giờ + GB xử lý, lưu lượng S3 qua NAT tính như Internet, gateway endpoint S3/DynamoDB miễn phí, interface endpoint ECR/Secrets Manager/CloudWatch — đúng.
- aws-045: thứ tự right-sizing → Graviton → Savings Plans baseline → Spot → kiến trúc; Compute Savings Plans linh hoạt hơn EC2 Instance Savings Plans nhưng giảm ít hơn — đúng.
Không lỗi markup (không backtick, không `${` trong template literal), không chữ nước ngoài lẫn vào (thuật ngữ giữ tiếng Anh theo quy ước). Không sửa nội dung đã ở HEAD, không thêm/xoá mục.
node scripts/build-light-index.js đã chạy (sinh lại index-light.js). node scripts/check-owned.js tasks/T4199R-review.md → OK (js/data/q-aws.js).
Lưu ý: validate.js vẫn in lỗi `lessons-jvm.js.org` không khai báo trong data-manifest.js, và cảnh báo related-index.js/search-index.js đã cũ — đều do file của agent khác trong worktree (lessons-jpa.js, views…), không phải q-aws.js; nằm ngoài quyền sở hữu task này nên để nguyên theo quy tắc 3–5 AGENTS.md.
