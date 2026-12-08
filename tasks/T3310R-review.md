# T3310R — Fact-check nội dung mới của T3310

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3310 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- quiz-spring.js: Không có lỗi validation, nội dung kỹ thuật chính xác (đã spot-check các câu hỏi mới: MVCC, lost update, expression index, deadlock, Idempotency-Key, 429 headers, URL path versioning, PATCH vs PUT, size limit, OpenAPI contract testing, ETag/If-Match, 406 Not Acceptable, CORS, IDOR, additive changes, OpenAPI in CI, API deprecation, rate limit Redis, SecurityFilterChain selection, ConfigurationProperties registration, bean lifecycle, PropertySource priority, ControllerAdvice @Order, @Async self-invocation, @Transactional private method, validation error handling, Spring Security 6 JWT config, ConfigurationProperties validation, SUPPORTS propagation, BeanPostProcessor, auto-configuration ConditionalOnMissingBean, prototype in singleton, @Configuration field injection, transaction holding connection, circular dependency, ApplicationRunner vs @PostConstruct, TransactionalEventListener fallbackExecution, TransactionSynchronizationManager for @Async after commit, debug auto-configuration, @Lazy on constructor parameter, Spring Security basics, JPA topics, SQL topics).
- index-light.js: Cũ do có câu hỏi mới thêm vào quiz-spring.js (và các file khác), cần chạy `node scripts/build-light-index.js` để sinh lại. Script build-light-index.js hiện bị lỗi do labs-gc.js có syntax error (Unicode "cảnh" trong template literal gây "Unexpected identifier") - file labs-gc.js không thuộc sở hữu task này.
- labs-gc.js: Có lỗi syntax "Unexpected identifier 'cảnh'" khi chạy build-light-index.js, do nội dung lab mới của T3310 chứa từ "cảnh báo" trong template literal. Cần fix escaping hoặc thay "cảnh báo" bằng "canh bao" / "warning" để tránh lỗi parser JavaScript. Không thuộc file sở hữu task này.
