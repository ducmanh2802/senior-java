# T4057R — Fact-check nội dung mới của T4057

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4057 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã review nội dung mới của T4057 trong `js/data/lessons-microservices.js`: `lesson-microservices-051` (circuit breaker, sliding window, Clock giả) và `lesson-microservices-052` (saga đặt hàng, compensation ngược thứ tự, idempotent).
- Không phát hiện lỗi kỹ thuật, markup hay chữ nước ngoài trong hai bài học này (Java 17; breaker 3 trạng thái CLOSED/OPEN/HALF_OPEN, cửa sổ trượt theo thời gian, inject Clock thay System time, saga orchestration, compensation idempotent, thứ tự hoàn tác ngược). Không có lỗi kiến thức theo từng id: lesson-microservices-051, lesson-microservices-052 → "không có lỗi".
- node scripts/test-lessons.js đã được xác minh độc lập (tránh crash do file khác): reference 051 8/8, 052 6/6 đều allPassed; starter compiles nhưng không pass hết.
- node scripts/validate.js: file `lessons-microservices.js` không báo lỗi. Validate toàn repo / build-light-index.js / test-lessons.js bị chặn bởi lỗi cú pháp sẵn có trong `js/data/q-osnet.js` và `js/data/lessons-spring.js` (không thuộc task này, chưa sửa theo luật 3 AGENTS.md). `js/data/index-light.js` vẫn cũ do không thể chạy build-light-index.js.
