# T3134R — Fact-check nội dung mới của T3134

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3134 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 câu MỚI (spring-136, 137, 138, 139) so với tài liệu chính thức (Spring Boot 4.0 Release Notes/Migration Guide, Spring Framework 7 javadoc, NullAway wiki, Spring Boot HTTP Service Clients docs). Các lỗi đã sửa theo từng id:

- **spring-137**: sai tên thuộc tính của Spring Framework 7 GA. Tài liệu GA dùng `maxRetries` (mặc định 3L), không phải `maxAttempts` (đó là tên của Spring Retry). Đã đổi tất cả `maxAttempts` phía Framework 7 → `maxRetries` (summary, mục 2/3, bảng so sánh, ví dụ code `@Retryable(... maxRetries = 3 ...)` và `RetryPolicy.builder().maxRetries(3)`, trả lời mẫu, follow). Giữ nguyên `maxAttempts` cho cột Spring Retry (đúng).
- **spring-136**: ví dụ đời thực ghi "Boot 3.2 với Java 11" là bất khả thi (Spring Boot 3.x yêu cầu Java 17 tối thiểu). Đổi thành "Boot 2.7 với Java 11" (Boot 2.7 chạy được trên Java 11 và dùng javax.*), vẫn khớp với các bước migrate javax→jakarta.
- **spring-138**: markup in nghiêng bằng `*...*` không được App.md render (chỉ hỗ trợ `**đậm**`) → sẽ hiện nguyên dấu `*`. Bỏ 2 chỗ `*trong danh sách được chấp nhận*` và `*đã được khai báo trong addSupportedVersions*`. Sửa lỗi lẫn chữ nước ngoài "versione" → "phiên bản" (Senior tip).
- **spring-139**: không có lỗi kiến thức (JSpecify type-use, `@Nullable Object[]` vs `Object @Nullable []`, NullAway `OnlyNullMarked`/`CustomContractAnnotations`/`JSpecifyMode` cần JDK 22+, Kotlin 2 dịch JSpecify — đều đúng).

Nội dung còn lại (Jackson 3 `tools.jackson`, jackson-annotations giữ `com.fasterxml.jackson.annotation`, `spring-boot-jackson2` deprecated, EnvironmentPostProcessor chuyển `org.springframework.boot.env`→`org.springframework.boot`, Jakarta EE 11 Servlet 6.1/Persistence 3.2/Validation 3.1, Hibernate 7.2/Validator 9.0/Tomcat 11.0/Kafka 4.1, API versioning `configureApiVersioning`/`addSupportedVersions`/baseline "1.2+"/RFC 9745+8594, `@ImportHttpServices`/`spring.http.serviceclient.<group>.base-url`) đã đối chiếu và ĐÚNG.

Nghiệm thu: `node scripts/validate.js` → OK — không có lỗi. `node --check js/data/q-spring-data.js` → OK. Không sửa nội dung HEAD, không thêm/xoá mục.
