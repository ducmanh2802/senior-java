# T3068R — Fact-check nội dung mới của T3068

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3068 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 3 new questions added in working directory (security-109, security-110, security-111):
- security-109: Spring Security 6 method security (@EnableMethodSecurity, @PreAuthorize/@PostAuthorize/@PostFilter, SpEL custom beans, AuthorizationManager, @PostFilter performance, self-invocation proxy bypass) — technically accurate.
- security-110: Spring Authorization Server (self-host vs SaaS, core endpoints, JdbcRegisteredClientRepository, JWK rotation with overlap, operational burden) — technically accurate.
- security-111: BFF pattern for SPA (server-side session vs client token, TokenRelay in Spring Cloud Gateway, CSRF with synchronizer token, single logout, when to choose BFF) — technically accurate.

No technical errors found in new content. No markup errors. No foreign language mixed in (Vietnamese UI with English technical terms per project standard). Validation passes for q-security.js. Pre-existing errors in other files (q-concurrency-jvm.js, lessons-autotest.js, bugs.js, lessons-*.js, projects.js, path.js) are outside task scope.
