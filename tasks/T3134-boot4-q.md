# T3134 — 4 câu (spring): Spring Boot 4 / Spring Framework 7

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3129

Chuẩn nội dung vừa nâng lên Spring Boot 3.x **và 4.x** (AGENTS.md mục 6). Ngân hàng chưa có câu nào về Boot 4 / Framework 7 (GA 11/2025). Nguồn chính thức (đọc trước, chỉ viết điều nguồn xác nhận; mục nào không chắc thì bỏ): https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Release-Notes , https://spring.io/blog/2025/11/20/spring-boot-4-0-0-available-now/ , https://spring.io/blog/2025/09/09/core-spring-resilience-features/ , https://docs.spring.io/spring-framework/reference/core/null-safety.html , https://www.infoq.com/news/2025/11/spring-7-spring-boot-4

Thêm **4 câu** vào `js/data/q-spring-data.js` (topic `spring`, id nối tiếp `spring-NNN` lớn nhất; đọc để không trùng):
1. (senior) Nâng cấp Spring Boot 3.5 → 4.0 cho hệ thống microservices: baseline (JDK 17 tối thiểu, Jakarta EE 11: Servlet 6.1, Persistence 3.2, Validation 3.1), modularization (starter/auto-config chia nhỏ, đổi tên starter), Jackson 3 (đổi package namespace), các deprecation; kế hoạch migrate an toàn (chạy trên 3.5 mới nhất, sửa deprecation trước, OpenRewrite recipe nếu có, test, canary).
2. (senior) Resilience có sẵn trong Spring Framework 7: `@Retryable` / `RetryTemplate` / `@ConcurrencyLimit` + `@EnableResilientMethods`; khác Spring Retry (maxAttempts chỉ tính lần retry, hỗ trợ kiểu trả về reactive); khi nào vẫn dùng Resilience4j (circuit breaker, bulkhead, rate limiter, metrics).
3. (senior) API versioning first-class và HTTP service clients (interface client + đăng ký nhóm client) trong Framework 7 / Boot 4: cách cấu hình phiên bản qua header/path/query/media type, so với tự làm trước đây; client khai báo thay RestTemplate/Feign — khi nào chọn gì.
4. (lead) Null safety với JSpecify (`@Nullable`, `@NullMarked`) thay `org.springframework.lang`; khác ngữ nghĩa type-use (ví dụ mảng `Object @Nullable []`), kiểm tra lúc build bằng NullAway; lợi ích với Kotlin; lộ trình áp dụng cho codebase lớn.
Mỗi câu ghi rõ "Spring Boot 4 / Framework 7" và hành vi Boot 3 khi khác. Có `refs` (chỉ link trên, kiểm tra bằng `node scripts/check-links.mjs`).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 4 câu vào js/data/q-spring-data.js (topic spring): spring-136 (senior, nâng cấp Boot 3.5 → 4.0), spring-137 (senior, resilience FW7: @Retryable/RetryTemplate/@ConcurrencyLimit/@EnableResilientMethods vs Spring Retry, khi dùng Resilience4j), spring-138 (senior, API versioning + HTTP service client/@HttpExchange/@ImportHttpServices, RestTemplate vs Feign), spring-139 (lead, null safety JSpecify @Nullable/@NullMarked vs org.springframework.lang, type-use mảng, NullAway, Kotlin). Tất cả refs dùng 5 link trong task, check-links OK (11 link hỏng là của câu cũ, không liên quan). node --check OK, build-light-index OK, validate.js OK — không có lỗi. Không commit.
Reviewed-by: kilo (T3134R)
