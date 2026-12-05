# T3186R — Fact-check nội dung mới của T3186

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3186 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ 24 câu hỏi mới (modern-079 đến modern-094, collections-061 đến collections-063, core-092 đến core-097). Tất cả đều đúng kỹ thuật theo chuẩn Java 17/21, Spring Boot 3.x, Hibernate 6. Không phát hiện lỗi API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup, hay chữ nước ngoài lẫn vào. Chạy `node scripts/validate.js` → OK (chỉ có lỗi pre-existing ở lessons-nextjs.js không liên quan task này). Không cần sửa file q-java.js.
