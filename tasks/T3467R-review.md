# T3467R — Fact-check nội dung mới của T3467

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3467 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 4 câu hỏi mới (spring-158, spring-159, spring-160, spring-161). Tất cả đều chính xác kỹ thuật cho Spring Boot 3.x, Java 17/21:
- spring-158: @Component/@Service/@Repository/@Controller + component scanning (ASM, BeanDefinition, PersistenceExceptionTranslationPostProcessor, RequestMappingHandlerMapping)
- spring-159: Cấu hình Spring Boot (thứ tự ưu tiên, profile, @Value, @ConfigurationProperties record + validation, relaxed binding, Boot 3 vs 2)
- spring-160: Proxy AOP (JDK/CGLIB, AbstractAutoProxyCreator, self-invocation, method không proxy, workaround)
- spring-161: Bean scope (singleton/prototype/request/session/application, prototype-in-singleton problem, ObjectProvider/@Lookup/scoped proxy)
Không có lỗi markup (không backtick, không ${ chưa escape, đúng cú pháp {{code}}, table, code block). Không có chữ nước ngoài lẫn vào. Validate OK.
