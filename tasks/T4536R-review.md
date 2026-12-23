# T4536R — Fact-check nội dung mới của T4536

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4536 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo từng id):
- lab-sql-133: sửa "ALTER SYSTEM CANCEL SQL ... có từ 18c" → "có từ 12c" (Tính năng này ra mắt từ Oracle 12c, không phải 18c).
- lab-sql-132: chỉnh lại thứ tự thực hiện trong artifact sqlplus-xplan-tai-hien.txt để khớp với V$SQL/V$SQL_BIND_CAPTURE: VARCHAR2 (child 0, plan 2876512453, INDEX RANGE SCAN) chạy trước, NUMBER (child 1, plan 1984417130, TABLE ACCESS FULL) chạy sau. Trước đây demo cho NUMBER→child 0→TABLE nhưng V$SQL cho child 0→INDEX/VARCHAR2, gây mâu thuẫn khi đối chiếu.

validate.js: không báo lỗi trong js/data/labs-sql-2.js. Các LỖI còn lại trong validate.js nằm ở clean.js (clean-010.explain, dấu { } lồng nhau trong inline code) — file không thuộc quyền sở hữu của task này, đã bỏ qua.
check-owned: OK cho js/data/labs-sql-2.js.
