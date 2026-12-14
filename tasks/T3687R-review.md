# T3687R — Fact-check nội dung mới của T3687

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3687 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã soát toàn bộ nội dung mới trong `git diff HEAD -- js/data/q-spring-data.js` (8 câu: spring-062, spring-063, spring-064, spring-065, spring-066, spring-067, spring-068, spring-069).
- Không có lỗi: không phát hiện API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup hay chữ nước ngoài lẫn vào trong các câu mới. Vì vậy không sửa nội dung file dữ liệu (đúng phạm vi review chỉ sửa lỗi kiến thức).
- Đã chạy `node --check js/data/q-spring-data.js`, `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo cũ không liên quan tới file này), và `node scripts/check-owned.js tasks/T3687R-review.md` → `check-owned: OK`.
