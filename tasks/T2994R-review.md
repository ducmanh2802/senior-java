# T2994R — Fact-check nội dung mới của T2994

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2994 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 2 new labs from T2994:
- **lab-sql-070**: Implicit cast (varchar vs numeric) causing index loss. Technically correct: PostgreSQL casts column to numeric when parameter is numeric, preventing B-tree index usage. EXPLAIN shows `(phone)::numeric` filter. Solution: bind as String/VARCHAR. No markup errors, no foreign text.
- **lab-sql-071**: Deadlock from inconsistent lock ordering. Technically correct: classic wait-for cycle (T1: 101→102, T2: 102→101), PostgreSQL detects and aborts with SQLSTATE 40P01. Solution: consistent lock ordering via `SELECT ... FOR UPDATE ORDER BY id` + retry whole transaction. No markup errors, no foreign text.

Both labs pass `node scripts/validate.js` with no errors. No changes needed.
