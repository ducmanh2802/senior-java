# T2935R — Fact-check nội dung mới của T2935

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2935 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- aws-105: sửa seq diagram — "AWS dịch vụ" → "Dịch vụ AWS" (thứ tự từ tiếng Anh lẫn vào), "chuyen tien" → "chuyen tiep" ("chuyển tiền" là sai nghĩa, phải là chuyển tiếp lưu lượng qua VPC endpoint). Không lỗi kỹ thuật trong aws-105/aws-106/aws-107 (VPC endpoint S3 gateway miễn phí + Secrets Manager/CloudWatch Logs/ECR interface private DNS, NAT 1 AZ, isolated subnet RDS + SG reference; RDS Multi-AZ failover: JVM networkaddress.cache.ttl, HikariCP keepalive/connection-timeout/max-lifetime, công thức pool, PgBouncer vs RDS Proxy, retry idempotent + idempotency key; Aurora I/O-Optimized, N+1, batch, rightsize pool, cache TTL invalidate). Không backtick, không `${`, id aws-105/106/107 không trùng, tăng dần sau aws-104, level senior/senior/lead.
- validate.js: không báo lỗi nào từ q-aws.js (aws: 107 câu hỏi, 93 trắc nghiệm).
- Chặn: build-light-index.js crash do `q-frontend.js:4350` ("Unexpected token 'if'") — file không thuộc task này, AGENTS.md mục 3 cấm sửa file của người khác → không sinh lại `index-light.js`, validate báo "index-light.js: đã cũ". Cùng nguyên nhân, `lessons-concurrency-035/036` body < 2500 ký tự là lỗi cũ của file khác. Cần integrator sửa q-frontend.js rồi chạy `node scripts/build-light-index.js` + `node scripts/validate.js` lại.
