# T3750R — Fact-check nội dung mới của T3750

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3750 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed lesson-spring-031 (Scope proxy, @Lazy, ObjectProvider) and lesson-spring-032 (@Async + @Transactional advisor order). Both lessons are technically accurate:
- lesson-spring-031 correctly explains inject-once semantics, scoped proxy mechanism (request/prototype), proxyMode INTERFACES vs TARGET_CLASS, and the three defer-resolution patterns with correct timing semantics. Exercises simulate ObjectProvider (Supplier) and @Lazy proxy (JDK dynamic proxy with double-checked locking) correctly; all 6 tests pass.
- lesson-spring-032 correctly explains advisor chain ordering, ThreadLocal transaction context, the two scenarios (async outer = transaction on worker thread; transaction outer = premature commit on caller thread), and how @EnableAsync/@EnableTransactionManagement order can silently flip behavior. Exercise simulates both interceptor orders with latch-based deterministic tests; all 3 tests pass.
No technical errors, markup issues, or foreign characters found. Validation and check-owned pass.
