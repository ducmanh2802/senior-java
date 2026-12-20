# T4132R — Fact-check nội dung mới của T4132

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4132 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 4 lab mới (lab-sql-120/121/122/123) do T4132 thêm vào js/data/labs-sql-2.js: không có lỗi kiến thức (cơ chế VACUUM vs ANALYZE, idle-in-transaction/xmin horizon, REPEATABLE READ giữ snapshot, autovacuum worker starvation đều đúng; số liệu內 artifact tự nhất quán), không lỗi markup (không backtick/`${` bên trong template literal), không chữ nước ngoài lẫn vào. `node --check` OK, `node scripts/validate.js` → OK, `check-owned: OK`. Không cần sửa nội dung.
