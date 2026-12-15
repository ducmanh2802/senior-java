# T3773R — Fact-check nội dung mới của T3773

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3773 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
lab-sql-098: Sửa 3 lỗi:
1. Timing inconsistency trong app-log artifact: ALTER TABLE completed at 19:07:12 (khớp pg_stat_activity xact_age 00:04:03) thay vì 19:04:01 mâu thuẫn.
2. SQL bug trong pg-locks artifact: `AND NOT blocking.granted AND blocking.granted` (luôn FALSE) → sửa thành `AND NOT blocked.granted AND blocking.granted`.
3. Markup SET commands: `lock_timeout = '2s'` → `SET lock_timeout = '2s';`, `statement_timeout = '30s'` → `SET statement_timeout = '30s';` trong answer và phòng ngừa.

lab-sql-099: Sửa 3 lỗi:
1. Hint sai: "PostgreSQL không tự động dùng BitmapOr" → sửa thành "PostgreSQL có thể dùng BitmapOr... nhưng planner chọn Seq Scan khi ước lượng chi phí cao hơn".
2. Composite index suggestion không giúp OR condition: thêm ghi chú rõ index composite chỉ giúp AND, không giúp OR.
3. Full-text search config: `'english'` → `'simple'` cho đa ngữ, thêm lưu ý về ngôn ngữ.
4. Markup Senior tip: thêm `SET random_page_cost = 1.1;` cho rõ là lệnh SET.
