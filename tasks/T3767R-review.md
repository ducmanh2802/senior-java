# T3767R — Fact-check nội dung mới của T3767

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3767 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ nội dung mới của T3767 trong `js/data/q-spring-data.js` (spring-112, 113, 114, 115, 116, 117, 118, 119, 120, 121). Đã sửa 3 lỗi kỹ thuật:

- **`spring-117`** (`List<Map<String, Duration>>`): code mới đặt `@DurationUnit(ChronoUnit.MILLIS)` lên type-argument của Map. `@DurationUnit` chỉ có `@Target({FIELD, PARAMETER})` (javadoc Spring Boot 3.2), không có `TYPE_USE` nên không đặt được ở vị trí type-use — đoạn code không biên dịch được. Đã bỏ annotation này khỏi type-argument (giá trị số trần vẫn được hiểu là mili giây theo mặc định của `Duration`, khớp với pitfall đã nêu trong cùng câu).
- **`spring-118`**: test CI gọi `platformMeterFilter()` không tham số, trong khi bean method mới (của T3767) nhận hai tham số `@Value` (`serviceName`, `env`) — lệch chữ ký, đoạn code minh hoạ không biên dịch được. Đã sửa thành `platformMeterFilter("acme-service", "test")`.
- **`spring-120`**: method `@AssertTrue timeoutPositive()` gọi thẳng `timeout.isZero()` — khi property thiếu, `timeout` bị bind thành null (chính trường hợp `@NotNull` phải báo) và method ném NullPointerException thay vì vi phạm ràng buộc sạch. Đã sửa thành null-safe: `return timeout == null || (!timeout.isZero() && !timeout.isNegative());` (null để `@NotNull` xử lý), cùng mẫu với các `@AssertTrue` khác trong file.

Các nội dung mới còn lại đã đối chiếu và **không có lỗi**: chữ ký `MeterFilter.maximumAllowableTags(meterPrefix, tagKey, max, onMaxReached)` với `MeterFilter.deny()` và tiền tố `""` (spring-118, 121); `@DefaultValue("30")` dạng chuỗi và hành vi thiếu property không có default → null/0/false thay vì tự fail (spring-113); Map key giữ nguyên, ký tự đặc biệt cần cú pháp `[key]` (spring-117); Boot binder không tự chọn subtype của sealed interface theo `type`/`@JsonTypeInfo` (spring-117); `WebApplicationContextRunner` thay `ApplicationContextRunner` + property cho test điều kiện web (spring-116); `spring-boot-autoconfigure-processor` chỉ sinh `spring-autoconfigure-metadata.properties` chứ không sinh file `AutoConfiguration.imports` (spring-116); `@ConditionalOnMissingBean` chỉ nhìn bean definition đã đăng ký tại thời điểm đánh giá và thứ tự auto-config không suy từ dependency (spring-119); gauge giữ tham chiếu yếu và `@Min` không dùng được cho `Duration` (spring-114, 120); phân biệt outbox với `@TransactionalEventListener(AFTER_COMMIT)` về độ bền sau crash (spring-112). Không sửa nội dung ở HEAD, không thêm/xoá mục.

Kiểm tra: `node --check js/data/q-spring-data.js` OK; đã chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại thuộc file khác, có từ trước); `node scripts/check-owned.js tasks/T3767R-review.md` → `check-owned: OK`.

