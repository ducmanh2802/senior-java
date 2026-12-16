# T3846R — Fact-check nội dung mới của T3846

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3846 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã sửa trùng ID `microservices-158` và `microservices-159` trong q-microservices.js (validate ban đầu báo lỗi trùng ID; file hiện tại chỉ còn một lần xuất hiện cho mỗi ID).
- Chạy `node scripts/build-light-index.js`, `build-related-index.js`, `build-search-index.js` để cập nhật các file index đã cũ.
- Validate hiện tại: `OK — không có lỗi` cho q-microservices.js.
- Lưu ý: validate có cảnh báo về `lessons-microservices.js` (flow diagram label quá dài) và `path.js` (bài học không trong PATH) — hai file này KHÔNG thuộc quyền sở hữu task này, không sửa.
