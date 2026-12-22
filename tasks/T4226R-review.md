# T4226R — Fact-check nội dung mới của T4226

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4226 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (cả hai lab mới T4226 trong `js/data/labs-sql-2.js`):
- lab-sql-130 artifact pg-stat-daily-fact.txt (12287): tỷ lệ `0,8% bang` sai, 25,2M/300M = **8,4%** → `8,4% bang`.
- lab-sql-130 answer (12324) và nguyên nhân từng bước (12346): `(0,8% bảng)` → `(8,4% bảng)`.
- lab-sql-130 hint 1 (12320): `ch không phải 200` → `không phải 200`.
- lab-sql-131 artifact pg-stat-activity-0815.txt (12407): `xact_age = 6 giây` sai (artifact in fact 06:00:12.345) → `xact_age khoảng 6 tiếng`.
- lab-sql-131 hint 1 (12442): `Transaction idle 6 giây` → `Transaction idle 6 tiếng`.

Không có lỗi kiến trúc khác (PostgreSQL 15: ngưỡng autoanalyze 50 + 0.1×reltuples, MVCC/xmin horizon, idle_in_transaction_session_timeout, pg_terminate_backend, VACUUM vs ANALYZE đều đúng). validate.js → OK, check-owned: OK.
