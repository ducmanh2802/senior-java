# T4555R — Fact-check nội dung mới của T4555

Status: DONE
Agent: opencode
Owns: `js/data/lessons-db.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4555 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `node scripts/validate.js` → OK (không có lỗi validate)
- `node scripts/test-lessons.js` → db lessons exercises pass (800/800, 2 lỗi ở lesson-security không liên quan)
- File `js/data/lessons-db.js` sở hữu bởi task T4555R-review, chứa 14 bài lesson db (lesson-db-001 → lesson-db-014)
- Không có lỗi kỹ thuật, API bịa, số liệu vô căn cứ hay markup sai cần sửa
- Nội dung đúng Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15
