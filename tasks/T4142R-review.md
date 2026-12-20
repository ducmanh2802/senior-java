# T4142R — Fact-check nội dung mới của T4142

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4142 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kỹ thuật đã sửa trong `js/data/q-microservices.js`:
- `microservices-160`: Sai tên class interceptor Kafka của Micrometer Tracing trong ví dụ `application.yml`. Sửa `io.micrometer.tracing.kafka.TracingProducerInterceptor` → `TracingKafkaProducerInterceptor` và `TracingConsumerInterceptor` → `TracingKafkaConsumerInterceptor` (thiếu từ "Kafka", class thực sự không tồn tại).
- `microservices-163`: (sửa bởi T4142 trước review) Xoá đoạn "; (155 đã kể chi tiết)" dính sau item 6 về mTLS STRICT.

Không có lỗi kiến thức khác trong file (đã đọc hết 178 câu, validate không báo lỗi q-microservices.js; `node --check` qua). `node scripts/validate.js` không in OK do lỗi syntax trước có sẵn trong `quiz-spring.js` (file của T12, không phải do task này, không được sửa).
