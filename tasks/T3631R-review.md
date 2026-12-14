# T3631R — Fact-check nội dung mới của T3631

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3631 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- sql-001: SỬA thông báo lỗi MySQL bịa ("Window functions are not allowed in the WHERE clause") → lỗi 3593 đúng văn bản MySQL: "You cannot use the window function '<tên hàm>' in this context" (ER_WINDOW_INVALID_WINDOW_FUNC_USE, MySQL 8.0/8.4 error reference). PostgreSQL "window functions are not allowed in WHERE" giữ nguyên (đúng).
- sql-003: không sửa — đã đối chiếu commit PostgreSQL 383eb21 "Convert NOT IN sublinks to anti-joins when safe" (PG19): chỉ chuyển khi chứng minh được cả hai phía không NULL; cột nullable vẫn hashed SubPlan, không vừa work_mem thì plain SubPlan chạy lại theo từng dòng ngoài.
- sql-004: không sửa — ví dụ MySQL 8.0 đã bỏ thuật ngữ của PostgreSQL (HashAggregate, "actual time") khỏi mô tả plan, diễn đạt trung tính đúng với EXPLAIN ANALYZE của MySQL.
- sql-009: không sửa — câu chữ mới phân biệt đúng vai trò index (tránh full scan mỗi vòng) và chặn cycle bằng path (mới giới hạn số vòng theo độ sâu cây); không còn ngụ ý thêm index một mình là hết vòng lặp vô hạn.
- sql-010: không sửa — sơ đồ seq ON CONFLICT (luồng sau chờ transaction trước commit rồi DO UPDATE, không duplicate key) khớp tài liệu PostgreSQL về speculative insertion/READ COMMITTED; lịch sử Oracle MERGE (9i bắt buộc cả hai nhánh WHEN MATCHED/NOT MATCHED, 10g hai nhánh tùy chọn + DELETE WHERE + WHERE riêng từng nhánh) đối chiếu Oracle 9i/10g docs và Oracle-base đều khớp.
- Đã chạy `node scripts/validate.js` → OK (còn cảnh báo cũ không liên quan: related-index/search-index đã cũ do thay đổi ngoài file này, 5 lesson-patterns ngoài PATH) và `node scripts/check-owned.js tasks/T3631R-review.md` → check-owned: OK.
