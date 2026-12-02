# T3102R — Fact-check nội dung mới của T3102

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3102 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã fact-check 10 câu mới (qz-testing-061..070) của T3102. Nội dung tổng thể ĐÚNG kỹ thuật (JUnit 5 / Mockito / Spring Test / Testcontainers / Spring Boot 3.1+). Đã sửa 2 lỗi kiến thức:

- **qz-testing-066**: nói mặc định `MethodOrderer.Default` "có thể thay đổi giữa các lần chạy" là SAI (default là deterministic trong cùng một phiên bản JVM). Sửa option 1 + phần giải thích thành "deterministic trong cùng phiên bản JVM nhưng không được đảm bảo, có thể khác giữa các phiên bản JDK".
- **qz-testing-067**: giải thích option sai "doThrow(new IOException.class) sai vì truyền class, doThrow nhận Throwable" là chưa chính xác (Mockito CÓ overload `doThrow(Class<? extends Throwable>)`). Lý do thật khiến option sai là cú pháp `new IOException.class` không biên dịch được (class literal là `IOException.class`, không có `new`). Đã sửa lại lý do.

Các câu còn lại (061,062,063,064,065,068,069,070) không có lỗi kiến thức. Không sửa nội dung HEAD, không thêm/xoá mục.

LƯU Ý: `node scripts/validate.js` hiện còn 2 lỗi ở `js/data/q-concurrency-jvm.js` (concurrency-109.refs url; concurrency-110.a inline code lồng `{ }`) — file này KHÔNG thuộc task này (đang do task khác sửa, working tree đã `M`). File `js/data/quiz-spring.js` của task này validate sạch (không có lỗi nào thuộc quiz-spring). Không tự sửa file không sở hữu (AGENTS luật 3).
