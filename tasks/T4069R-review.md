# T4069R — Fact-check nội dung mới của T4069

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4069 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lab-gc-069 (line ~12998): Sửa dấu `;` bị lurp vào bên trong chuỗi `"...deviceToken);"` → `"...deviceToken")` trong ví dụ `log.debug`.
- lab-gc-070 (line ~13191): Sửa chữ nước ngoài "designed for low pause" → "thiết kế cho pause thấp"; "application threads" → "các thread ứng dụng".
- lab-gc-071 (line ~13291): Sửa "nhiềuMB" → "nhiều MB" (thiếu khoảng trắng).
- lab-gc-068: không có lỗi kỹ thuật/markup/chữ nước ngoài.
- `node scripts/validate.js` → OK — không có lỗi.
