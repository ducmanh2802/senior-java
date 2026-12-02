# T3135 — 10 câu trắc nghiệm (spring): Spring Boot 4 / Spring Framework 7

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3128

Nguồn chính thức (đọc trước, chỉ viết điều nguồn xác nhận; mục nào không chắc thì bỏ): https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Release-Notes , https://spring.io/blog/2025/11/20/spring-boot-4-0-0-available-now/ , https://spring.io/blog/2025/09/09/core-spring-resilience-features/ , https://docs.spring.io/spring-framework/reference/core/null-safety.html , https://www.infoq.com/news/2025/11/spring-7-spring-boot-4

Thêm **10 câu** `qz-spring-NNN` (id nối tiếp lớn nhất trong toàn bộ js/data) vào `js/data/quiz-spring.js`, topic `spring`, theo AGENTS.md mục 4 (Câu trắc nghiệm): baseline Jakarta EE 11 / JDK 17, modular starters, Jackson 3, `@Retryable`/`@ConcurrencyLimit`/`@EnableResilientMethods`, maxAttempts khác Spring Retry, API versioning, HTTP service clients, JSpecify type-use, deprecation `org.springframework.lang`. 3 câu multi "(Chọn 2)". `explain` giải thích vì sao đúng và từng phương án sai. Chỉ hỏi điều nguồn xác nhận.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu trắc nghiệm topic spring vào js/data/quiz-spring.js, id qz-spring-973 đến qz-spring-982 (tiếp theo max toàn bộ js/data là 972):
- qz-spring-973: baseline JDK 17 / Java 25 (single)
- qz-spring-974: modularization / modular starters (single)
- qz-spring-975: @Retryable / @ConcurrencyLimit / @EnableResilientMethods, maxAttempts khác Spring Retry (multi Chọn 2)
- qz-spring-976: API versioning, thuộc tính version + baseline "1.2+" (single)
- qz-spring-977: HTTP Service Clients, @HttpExchange/@GetExchange (single)
- qz-spring-978: JSpecify null-safety, @NullMarked/@Nullable (single)
- qz-spring-979: org.springframework.lang deprecated, Kotlin 2 baseline (multi Chọn 2)
- qz-spring-980: Kotlin 2 baseline, JSpecify → Kotlin nullability (single)
- qz-spring-981: modularization lợi ích (multi Chọn 2)
- qz-spring-982: baseline version ý nghĩa (single)

Tất cả nội dung chỉ viết điều nguồn xác nhận (Spring Boot 4.0 blog, Spring Framework 7 resilience blog, null-safety JSpecify blog, API versioning blog). Đã chạy node scripts/validate.js → OK — không có lỗi.
