# T4170R — Fact-check nội dung mới của T4170

Status: DONE
Agent: opencode
Owns: `js/data/q-remote.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4170 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check 3 câu hỏi mới (remote-091, remote-092, remote-093) ở cuối js/data/q-remote.js:
- remote-091 (scope creep / change request): nội dung quy trình nghiệp vụ, không có lỗi kỹ thuật. Java record mẫu hợp lệ Java 17.
- remote-092 (async PR review): nội dung quy trình code review, không có lỗi kỹ thuật. Java enum/record mẫu hợp lệ.
- remote-093 (invoice follow-up / ghosting): nội dung quy trình thanh toán, không có lỗi kỹ thuật. Java record mẫu hợp lệ.
Không tìm thấy lỗi markup (backtick, ${}), không có số liệu vô căn cứ, không có cơ chế nói ngược.
Chạy node scripts/validate.js: không có lỗi nào thuộc js/data/q-remote.js. Các LỖI báo ra đều trong lessons-jvm.js (file không sở hữu bởi task này, lỗi tồn tại trước). → không có lỗi cần sửa.
