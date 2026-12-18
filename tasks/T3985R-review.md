# T3985R — Fact-check nội dung mới của T3985

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3985 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- T3985 đã vô tình xóa sẵn sql-001..sql-146 (nội dung đã có ở HEAD) khi viết sql-147..sql-150. Đã khôi phục sql-001..sql-146 từ HEAD (không chỉnh sửa nội dung đó) và giữ sql-147..sql-150. File giờ đây 144 câu sql.
- sql-147, sql-148, sql-149: không có lỗi kỹ thuật/markup.
- sql-150: sửa mục "3. Ép kiểu ngầm" —claim sai rằng `id = '123'` (cột BIGINT) ép cột sang text và mất index. Trong PostgreSQL literal chưa khai kiểu bị ép sang kiểu cột (index vẫn dùng được); index bị mất chỉ khi ép cột (`id::text = '123'`) hoặc so sánh BIGINT với TEXT. Đã sửa ví dụ, giải thích, bảng tóm tắt và trả lời mẫu. Ngoài ra đổi `YEAR(created_at)` (cú pháp MySQL, không có trong PostgreSQL 15) thành `EXTRACT(YEAR FROM created_at)`.
- Chạy: node --check (OK), node scripts/build-light-index.js (OK), node scripts/validate.js → OK — không có lỗi, node scripts/check-owned.js tasks/T3985R-review.md → check-owned: OK.
