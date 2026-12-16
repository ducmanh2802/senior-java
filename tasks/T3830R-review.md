# T3830R — Fact-check nội dung mới của T3830

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3830 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `aws-142`: bỏ thuật ngữ bịa "strict mode/alert mode" của Network Firewall, sửa thành action ALERT (chỉ log) -> DROP (chặn) và "strict" là strict order; sửa PCI DSS 1.2.1 -> 1.3.1/1.3.2; sửa Gateway Endpoint S3 không có Private DNS và Interface Endpoint không khai báo trong route table; sửa chiều luồng egress trong sơ đồ flow (app -> firewall endpoint -> NAT -> IGW) và nhóm NAT khỏi firewall subnet; bỏ condition key không tồn tại `aws:ResourceArn`.
- `aws-143`: sửa `maxLifetime=30s` mâu thuẫn thành 1800000 (30 phút) và làm rõ maxLifetime không tự cứu failover trong 60-120s (validation mới loại connection chết); sửa `connectionInitSql` (chỉ chạy khi tạo mới) khác `connectionTestQuery` (validate khi cho mượn); sửa tên lớp `ExponentialBackOffPolicy`, bổ sung import cho snippet Java, gắn `@Backoff` vào `@Retryable` và đặt retry trên @Service thay vì repository sinh bởi Spring Data; thu hẹp retry từ mọi `SQLException` xuống lỗi kết nối tạm thời/SQLState 08xxx; sửa số thời gian Aurora Global Database thành vài phút; sửa diễn đạt mặc định DNS TTL của JVM theo Security Manager.
- `aws-144`: sửa Compute Savings Plans áp cho RDS (chỉ EC2/Fargate/Lambda; RDS/Aurora dùng Database Savings Plans hoặc RDS Reserved Instances riêng); sửa claim cắt 100% phí cross-AZ (Kafka `client.rack` chỉ cắt phí fetch sai AZ, replication broker vẫn tốn phí); sửa CloudWatch Logs Data Protection policy không dùng để export (dùng subscription filter/export task sang S3); bỏ metric/field bịa (`@messageLength`, metric JVM suy mặc định có từ Container Insights) và `pg_stat_user_indexes` cho missing index (dùng `pg_stat_user_tables.seq_scan`); bỏ "SCP deny untagged" chung chung, thay bằng tag policy + AWS Config rule; nới diễn đạt Graviton/Java ARM.
- Đã chạy `node scripts/validate.js` -> OK — không có lỗi (cảnh báo index cũ/path là có từ trước, ngoài phạm vi file sở hữu).
