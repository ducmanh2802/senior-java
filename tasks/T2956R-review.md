# T2956R — Fact-check nội dung mới của T2956

Status: DONE
Agent: opencode
Owns: `js/data/lessons-db.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2956 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Fixed lesson-db-030 (Connection pool): Sửa mô tả `idleTimeout` trong bảng tham số HikariCP từ "Thời gian kết nối đóng trước khi được đóng lại" thành "Thời gian tối đa kết nối được phép idle trước khi bị đóng" để chính xác và dễ hiểu.
- Không tìm thấy lỗi kỹ thuật, markup, hay ký tự nước ngoài trong các bài học mới khác (lesson-db-031, 034, 035).
- Cú pháp file hợp lệ (`node --check` pass).
