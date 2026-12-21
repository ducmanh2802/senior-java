# T4219R — Fact-check nội dung mới của T4219

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4219 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Nội dung mới của T4219 trong js/data/quiz-spring.js: 10 câu trắc nghiệm qz-db-971..qz-db-980 (topic db), đã review kỹ thuật theo PostgreSQL 15. Không có lỗi kiến thức (lost update READ COMMITTED, ngưỡng autovacuum, hash index, thứ tự cột index tổ hợp, row lock FOR UPDATE, idle connection pool, READ UNCOMMITTED ánh xạ sang READ COMMITTED, VACUUM ANALYZE sau bulk load, SQLSTATE 40P01/55P03/40001, minimumIdle HikariCP). Markup, id không trùng, multi-answer "(Chọn 2)" khớp độ dài answer đều hợp lệ. Không sửa nội dung đã có ở HEAD.
node --check js/data/quiz-spring.js: OK.
node scripts/build-light-index.js + node scripts/validate.js: OK — không có lỗi.
node scripts/check-owned.js tasks/T4219R-review.md: OK (js/data/quiz-spring.js).
