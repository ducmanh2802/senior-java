# T2998R — Fact-check nội dung mới của T2998

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2998 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- security-106: kiến thức đúng (Spring Cloud AWS 3.x aws-secretsmanager import, driver com.amazonaws.secretsmanager.sql.AWSSecretsManagerPostgreSQLDriver, jdbc-secretsmanager URL, IRSA token 1h→24h, HikariCP maxLifetime 30p mặc định, alternating users, KMS/CloudTrail) — không lỗi.
- security-107: PwnedPasswords k-anonymity, Lua INCR+EXPIRE, OTP throttling đúng. Sửa lỗi biên dịch mẫu Java: `userCount` nằm ngoài phạm vi trong `lockAccount` (q-security.js:9247-9250) → thêm tham số `long attempts`.
- security-108: kiến thức đúng (outbox cùng transaction, hash chain SHA-256, S3 Object Lock compliance mode, partition PK chứa cột phân vùng, sequence gap không chứng minh xoá) — không lỗi.
- security-105 (dòng ~9063): khôi phục indentation của dòng `tags` (bị dedent lại trong nội dung T2998), nội dung HEAD không đổi.
- validate.js: OK; build-light-index.js đã chạy (index-light.js mới nhất).
