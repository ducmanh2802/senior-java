# T4172R — Fact-check nội dung mới của T4172

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4172 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lab-incident-072: sửa title "conexión" (Tiếng Tây Ban Nha) → "kết nối"; sửa scenario "équipe marketing" (Tiếng Pháp) → "đội ngũ marketing"; sửa answer "replicaRead-only" (ghép nhỡ) → "read replica".
- lab-incident-073: sửa scenario "CPU DB shogh nghẽn" (từ rác) → "CPU DB bị nghẽn"; sửa artifact pg-stat-activity-orders.txt duration 00:07:45/00:07:42/00:07:40 (7–8 phút, mâu thuẫn EXPLAIN 6.8s và comment 7–8 giây) → 00:00:07/00:00:08/00:00:07 (giây).
- Không có lỗi kiến thức khác (HikariCP connection-timeout/statement_timeout, PostgreSQL statement_timeout/ALTER ROLE, index composite (status, created_at DESC), ANALYZE, pg_terminate_backend đều đúng). Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
