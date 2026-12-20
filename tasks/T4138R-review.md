# T4138R — Fact-check nội dung mới của T4138

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4138 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
js/data/lessons-spring.js (this task's file): không lỗi kiến thức, không bị đổi so với HEAD (lessons-spring-023 → 041 đã tồn tại tại HEAD). Đã trực tiếp chạy tham chiếu Java của lesson-spring-040 và lesson-spring-041 bằng javac/java 17 (bỏ qua trình nạp App.loadData bị hỏng do file khác): đều pass 4/4 test.
Nguyên nhân lỗi check-owned ban đầu: js/data/lessons-microservices.js (được sửa bởi task khác, KHÔNG thuộc sở hữu task này — AGENTS.md quy 3, không chạm vào) có lỗi cú pháp `Unexpected identifier 'record'` (dòng 13607) và ký tự CJK (dòng 13591), làm crash App.loadData và do đó test-lessons.js không chạy được bài spring nào. Lỗi validate.js chỉ tên các file không sở hữu (lessons-microservices.js, projects.js), không tên lessons-spring.js.
node scripts/check-owned.js tasks/T4138R-review.md → OK.
