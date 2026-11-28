# T2935 — 3 câu hỏi Senior Java (aws) vào q-aws.js

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`
After: T2888

Đã thêm 3 câu hỏi aws mới vào js/data/q-aws.js, id nối tiếp từ aws-104 (max cũ): aws-105, aws-106, aws-107. aws topic tăng 104 → 107 câu.

Góc chưa có (vòng 5, tránh trùng aws-087/096/097/098/102):
- aws-105 (senior): VPC ngân hàng — private/isolated subnet, NAT Gateway 1/AZ, VPC endpoint S3+Secrets Manager+ECR+CloudWatch Logs (private DNS), routing table + VPC Flow Logs chứng minh traffic AWS dịch vụ không qua NAT/Internet. Có ~~~seq luồng task→endpoint→dịch vụ và mã Java gọi Secrets Manager.
- aws-106 (senior): RDS PostgreSQL Multi-AZ failover — connection storm sau failover làm cạn max_connections; cấu hình HikariCP (max-pool 12, connection-timeout 3s, keepalive, max-lifetime), networkaddress.cache.ttl=5, PgBouncer vs RDS Proxy, retry idempotent 1-2 lần.
- aws-107 (lead): Hóa đơn AWS tăng do hành vi ứng dụng Java — ghi N+1 (Aurora I/O), connection pool quá lớn, thiếu cache, gọi đồng bộ giữ thread; công thức pool, bảng tác động, ví dụ đời thực giảm 30% không đổi instance.

## Nghiệm thu
`node --check js/data/q-aws.js` → SYNTAX OK.
`node scripts/validate.js q-aws.js` → không lỗi nào thuộc q-aws.js (aws topic 107 câu, 3 id mới hợp lệ).
`node scripts/build-light-index.js` → BLOCKED: js/data/q-frontend.js có lỗi backtick trong template literal (lỗi cũ, không phải của tác vụ này, file không thuộc sở hữu) nên không thể sinh lại js/data/index-light.js. Do đó validate.js toàn bộ vẫn báo `index-light.js: đã cũ` (ngoài lỗi q-aws.js). Cần integrator sửa q-frontend.js rồi chạy build-light-index.js để validate in ra OK.
KHÔNG commit.

## Notes
- Không sửa file khác ngoài q-aws.js (quy tắc sở hữu).
- Không backtick, không ${} trong template literal (đã dùng ~~~java/~~~yaml/~~~seq/~~~text thay cho code).
- Tất cả nội dung tiếng Việt có dấu, level: 2 senior + 1 lead.
Reviewed-by: kilo (T2935R)
