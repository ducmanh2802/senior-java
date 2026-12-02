# T3124R — Fact-check nội dung mới của T3124

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3124 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo id):
- sql-135: Sửa lỗi dùng `row_number() OVER (...)` trong mệnh đề `WHERE` của câu `INSERT` vào bảng `txn_landmark` — cửa sổ hàm không được xuất hiện ở `WHERE` (lỗi cú pháp SQL). Viết lại bằng CTE `numbered` tính `row_number` một lần, rồi `WHERE (rn - 1) % 1000 = 0` trên cột thường.
- sql-134: Bổ sung chú thích `GROUPS` yêu cầu PostgreSQL 17+ (không hỗ trợ trên PostgreSQL 15, phiên bản tiêu chuẩn của tài liệu).

validate.js:
- `js/data/q-sql.js` sạch (không có lỗi validate liên quan đến sql / sql-13x).
- Đã chạy `node scripts/build-light-index.js`; `js/data/index-light.js` đã hiện đại.
- Còn lại lỗi `quiz-spring.js` (qz-api-079, qz-api-080: inline code chứa `{ }` lồng nhau) là lỗi trước đó thuộc file câu trắc nghiệm (sở hữu T12), không phải file của task này, do đó không sửa theo luật 3 AGENTS.md.
