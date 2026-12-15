# T3779R — Fact-check nội dung mới của T3779

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3779 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check toàn bộ nội dung mới của T3779 trong `js/data/q-spring-data.js` (spring-122..131, đối chiếu `git diff HEAD`). Đã sửa trực tiếp các lỗi kiến thức sau; các phần mới còn lại (122 đặt `{{@ConditionalOnMissingBean}}` trên từng `{{@Bean}}`, 123 nguyên tắc `@Validated` trên chính `{{@ConfigurationProperties}}`, 124 API `createNotStarted/lowCardinalityKeyValue/highCardinalityKeyValue` và mốc Boot 3.0/Micrometer 1.10, 125–126 thêm đoạn trả lời mẫu, 128 accessor cho MDC, 129 sửa số học profile + bỏ khẳng định cache key theo loại annotation, 130 thống nhất cơ chế `{{ConnectionDetails}}` + reusable/Ryuk, 131 sửa `;` trong code + cơ chế `jwt()` ở mức nguyên lý + `@EnableMethodSecurity`) đúng kỹ thuật nên giữ nguyên.

- **spring-123**: khẳng định sai "`30` thay vì `30s`/`PT30S` → app fail start". Số trần không fail: Boot hiểu `{{Duration}}` không đơn vị là **milliseconds** (trừ khi có `{{@DurationUnit}}`) và `{{DataSize}}` là **bytes** (trừ khi có `{{@DataSizeUnit}}`), nên `{{30}}` thành 30ms lặng lẽ; chỉ hậu tố lạ (`30x`) mới fail. Đã viết lại bullet Pitfall theo đúng cơ chế này (đối chiếu Spring Boot Reference "Converting Durations/Data Sizes").
- **spring-124**: (a) tag lỗi bịa tên `{{error.type}}` — `DefaultMeterObservationHandler` gắn tag `{{error}}` = tên lớp exception hoặc `none` (đối chiếu Micrometer docs/source). Đã sửa câu mô tả timer. (b) Câu trả lời mẫu còn khẳng định "Metric name theo quy ước `{{domain.operation.latency}}`", mâu thuẫn với chính phần thân đã sửa đúng (timer mang tên observation, ví dụ `order.place`). Đã sửa thành "Metric mang tên observation, ví dụ `{{order.place}}`".
- **spring-127**: T3779 "sửa" ngược cơ chế: khẳng định `{{onBackpressureBuffer()}}` không tham số là "mức đệm mặc định nhỏ, tràn sẽ báo lỗi". Thực tế bản không tham số của `{{Flux}}` là buffer **không giới hạn** (Reactor Javadoc: "buffers with unbounded capacity"; tham số `Queues.SMALL_BUFFER_SIZE` chỉ là dung lượng hàng đợi khởi tạo, hàng đợi tự lớn lên). Đã sửa lại Senior tip cho đúng, đồng thời khôi phục hai câu đúng ở HEAD mà T3779 đã đổi sai thành mơ hồ: Ví dụ đời thực trở lại "dùng `{{onBackpressureBuffer()}}` không giới hạn … OOM" và câu trả lời mẫu trở lại "buffer không giới hạn gây OOM". (Phân biệt: bản `onBackpressureBuffer()` của `Sinks` multicast mới có mặc định 256 — đáp án này nói về toán tử trên `Flux`.)

Kiểm chứng: `node --check js/data/q-spring-data.js` OK; `node scripts/build-light-index.js` đã chạy (không đổi nội dung file sinh); `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại thuộc file/câu khác, có từ trước); `node scripts/check-owned.js tasks/T3779R-review.md` → `check-owned: OK`. Không thêm/xoá object hay mục nào; chỉ sửa 3 id trên trong phạm vi nội dung mới của T3779.
