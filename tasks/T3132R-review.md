# T3132R — Fact-check nội dung mới của T3132

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3132 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 lab mới (lab-sql-084, lab-sql-085):

**lab-sql-084** (Migration lock queue):
- Sửa lỗi kỹ thuật nghiêm trọng: **ShareLock KHÔNG conflict với AccessShareLock** trong PostgreSQL. ShareLock conflict với RowExclusiveLock (UPDATE/DELETE/INSERT), nhưng KHÔNG conflict với AccessShareLock (SELECT).
- Cập nhật artifact `pg-locks.txt`: hiển thị RowExclusiveLock blocked (granted=f) cho các query ghi, và AccessShareLock granted (granted=t) cho SELECT.
- Cập nhật artifact `postgresql-2026-10-15.log`: đổi comment tiếng Việt sang tiếng Anh.
- Sửa questions, hints, answer, rubric để phản ánh đúng cơ chế lock: CREATE INDEX (không CONCURRENTLY) chặn ghi (UPDATE/DELETE/INSERT) chứ KHÔNG chặn đọc (SELECT).
- Cập nhật "Trả lời mẫu khi phỏng vấn" và Senior tip tương ứng.

**lab-sql-085** (Connection storm):
- Không có lỗi kỹ thuật. Nội dung đúng về max_connections, superuser_reserved_connections, HPA feedback loop, PgBouncer transaction pooling, công thức pool sizing.

Validation: `node scripts/validate.js` → OK (không lỗi liên quan đến labs-sql.js).
