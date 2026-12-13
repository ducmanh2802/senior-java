# T3322R — Fact-check nội dung mới của T3322

Status: DONE
Agent: opencode
Owns: `js/data/quiz.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3322 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ 13 câu trắc nghiệm trong `js/data/quiz.js` có thay đổi so với HEAD (chỉ viết lại văn bản các đáp án sai, không thêm/xoá câu hỏi, không đổi chỉ số `answer`):
- microservices: DLQ replay Kafka, RabbitMQ ack, RabbitMQ prefetch, Kafka exactly-once (ví dụ ví wallet)
- spring: @Transactional gọi this, try/catch bắt exception, method final + CGLIB, prototype scope, @Async gọi this, DataSource auto-config, @Transactional(readOnly=true)
- concurrency: synchronized, CompletableFuture.orTimeout

Không tìm thấy lỗi kiến thức: mỗi đáp án đúng giữ nguyên chỉ số và đúng kỹ thuật (Java 17/21, Spring Boot 3.x, Kafka 3.x, RabbitMQ); các đáp án mới vẫn sai; không có lỗi markup, không có backtick / `${` trong nội dung đáp án mới, không chèn chữ nước ngoài lạ (thuật ngữ kỹ thuật giữ tiếng Anh, cùng phong cách HEAD).
Kiểm tra: `node --check js/data/quiz.js` → OK. `node scripts/validate.js` không báo lỗi nào về `quiz.js`.
Các lỗi còn lại của validate.js (`labs-gc.js` cú pháp, `index-light.js` đã cũ) thuộc file của tác nhân khác, không do thay đổi của task này và không nằm trong quyền sở hữu task (theo AGENTS.md mục 3 không được sửa file khác).
