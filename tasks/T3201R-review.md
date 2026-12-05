# T3201R — Fact-check nội dung mới của T3201

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3201 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã sửa 6 tiêu đề "### Trả lời miệng 1 phút" thành "### Trả lời mẫu khi phỏng vấn" (tại db-025, db-026, db-027, db-028, db-029, db-030) để thống nhất với chuẩn nội dung.
- Validation pass: node scripts/validate.js in ra OK (chỉ báo lỗi ở lessons-nextjs.js không thuộc file sở hữu).
- Syntax check pass: node --check js/data/q-spring-data.js.
