# T3410R — Fact-check nội dung mới của T3410

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3410 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- banking-138: sửa lỗi kỹ thuật "actual/365 chia 365.25 khi năm nhuận" — actual/365 (fixed) luôn mẫu số 365 kể cả năm nhuận; 365.25 là quy ước khác, không trộn lẫn. Sửa ở `### Actual/365 là gì` (q-banking.js:9959) và `### Trả lời mẫu khi phỏng vấn` (q-banking.js:9971).
- banking-139: không có lỗi kiến thức (cut-off, version hóa theo effective time, giao dịch in-flight theo cut-off cũ, holiday calendar, rolling qua ngày nghỉ — đều đúng).
- banking-140: không có lỗi kiến thức (middleware/ESB bảo vệ core cũ, timeout ngắn hơn SLA kênh, rate limit với buffer, đối soát cuối ngày — đều đúng).
- validate.js: không báo lỗi nào thuộc q-banking.js (banking = 140 câu). Các lỗi còn lại (q-microservices.js, q-system-design.js, labs-review.js, q-sql.js, quiz.js, bugs.js, lessons-*, projects.js, path.js, index-light.js stale) nằm ở file do agent khác sở hữu trong working tree — không phải file của task này, không được sửa theo luật 3 AGENTS.md. build-light-index.js cũng crash do q-microservices.js:12960 (backtick trong template literal của agent khác), không do task này.