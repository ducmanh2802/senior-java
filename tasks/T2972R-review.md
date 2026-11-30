# T2972R — Fact-check nội dung mới của T2972

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2972 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 10 câu mới (qz-spring-953…962). Sửa các lỗi kiến thức/markup sau:

- **qz-spring-953**: option đáp án đúng (index 1) ghi "Transaction không rollback" — mâu thuẫn với explain (bar rollback do RuntimeException). Sửa lại thành "Transaction của bar vẫn rollback do RuntimeException lan truyền; @Transactional của baz bị bỏ qua vì self-invocation".
- **qz-spring-954**: option 3 "Private method vẫn chạy trong transaction của caller…" là phát biểu ĐÚNG (chọn 2 nhưng có 3 đáp án đúng). Sửa thành "Private method tự tạo transaction mới khi có @Transactional" (sai) và cập nhật bullet explain tương ứng.
- **qz-spring-957**: explain còn nguyên đoạn reasoning nháp ("Actually @Profile đúng. Hmm… answer [0,2]. Good."). Xoá sạch, viết lại explain. Option 3 "@Profile trên @Configuration class…" vốn ĐÚNG → đổi thành "@Profile chỉ dùng cho @Bean method, không dùng trên class" (sai) để khớp answer [0,2].
- **qz-spring-962**: explain còn đoạn reasoning nháp ("Actually exclude true. We choose 2 only…"). Xoá sạch, viết lại. Option 4 "Có thể exclude auto-config bằng property" vốn ĐÚNG → đổi thành "Auto-config chạy trước user config nên luôn thắng" (sai) để khớp answer [0,1].

Các câu 955, 956, 958, 959, 960, 961 đúng kỹ thuật, không sửa.

Nghiệm thu: `node --check js/data/quiz-spring.js` OK; `node scripts/validate.js` không báo lỗi nào cho quiz-spring.js (các lỗi còn lại thuộc file khác không task này sở hữu: quiz-autotest.js, lessons-modern.js, lessons-testing.js, lessons-banking.js, undefined.js). Không sửa nội dung HEAD, không thêm/xoá mục.
