# T3868R — Fact-check nội dung mới của T3868

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3868 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

aws-145:
- Comment HikariCP viết sai "0.5 vCPU (~1 vCPU thread)" -> 0.5 vCPU không phải 1 vCPU thread, bỏ phần sai.
- Bảng vận hành EKS Fargate ghi "node health" -> Fargate profile không có node, sửa thành "pod health".

aws-146:
- Mã mẫu tính merchantShardKey nhưng chưa ghi thuộc tính GSI1 (gsi1_pk, gsi1_sk) -> bổ sung thêm 2 putItem.
- Mã mẫu idempotency sai: `conditionExpression("attribute_not_exists(pk)")` với pk = ACCOUNT#accountId chặn việc ghi giao dịch thứ 2 của cùng một tài khoản; sort key đổi thành `TXN#<transactionId>` (dựng và duy nhất mỗi giao dịch), condition thành `attribute_not_exists(sk)`.

aws-147:
- Lệnh AWS CLI bịa: `aws rds promote-global-cluster` không tồn tại -> `aws rds promote-read-replica --db-cluster-identifier <cluster phụ>`.
- Lệnh AWS CLI bịa: `aws arc update-routing-control-state` không tồn tại -> `aws route53-recovery-control-config update-routing-control`.
- Số liệu mâu thuẫn trong cùng câu: tóm tắt ghi +45% còn bảng và đoạn khác ghi +48% -> chỉnh tóm tắt thành +48%.

validate.js: OK. check-owned: OK. Không lỗi kiến thức còn lại trong phạm vi kiểm tra.
