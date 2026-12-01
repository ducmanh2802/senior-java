# T3066R — Fact-check nội dung mới của T3066

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3066 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- spring-130 (lỗi kỹ thuật, đã sửa): xoá hai dòng `tc:kafka:3.6:///test?reuse=true` và `tc:redis:7:///test?reuse=true` trong ví dụ `application-testcontainers.yml`. Scheme `jdbc:tc:` của Testcontainers chỉ dành cho CSDL (JDBC), KHÔNG có scheme `tc:kafka`/`tc:redis`; Kafka/Redis dùng `@ServiceConnection` + `@Container` (không cần `tc:` URL).
- spring-129 (đã xác nhận đúng, không sửa): `@MockBean`/`@SpyBean` bị deprecated từ Spring Boot 3.4 / Spring Framework 6.2, thay bằng `@MockitoBean`/`@MockitoSpyBean` (đúng theo Spring Boot 3.4 API + Release Notes). Mọi yêu lý khác về context cache, @DirtiesContext, cache size 32/LRU, DefaultCacheAwareContextLoaderDelegate cũng đúng.
- spring-131 (đã xác nhận đúng, không sửa): @WebMvcTest slice, @WithMockUser (roles→ROLE_*, authority trực tiếp), jwt() post-processor (không ký, không verify signature, không exp/nbf), so sánh MockMvc/WebTestClient/TestRestTemplate đều đúng kỹ thuật.
- Đã chạy `node scripts/build-light-index.js` sinh lại `js/data/index-light.js` (quy tắc AGENTS.md #6) → lỗi "index-light.js đã cũ" đã hết.
- Lỗi validate còn lại nằm ở `q-concurrency-jvm.js` (concurrency-109 refs url không phải https; concurrency-110 inline code chứa `{ }` lồng nhau) — file KHÔNG thuộc quyền sở hữu T3066R (task chỉ sở hữu `js/data/q-spring-data.js`), để nguyên theo quy tắc AGENTS.md #3, không tự sửa.

Status: DONE