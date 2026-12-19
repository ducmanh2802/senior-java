# T4072R — Fact-check nội dung mới của T4072

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4072 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review toàn bộ diff mới của T4072 trong js/data/q-security.js (các hunk: security-102 SoD AuthorizationDecision, security-104 blind index pepper, security-105 secret JSON mapping/HikariCP, security-106 JdbcRegisteredClientRepository, security-108 NimbusJwtDecoder .cache()). Kết quả: toàn bộ kỹ thuật đúng — không có lỗi kiến thức cần sửa.
- `new AuthorizationDecision(false/true)` đúng (constructor boolean); `denied()`/`allowed()` CŨNG tồn tại trong Spring Security — T4072 dùng constructor là tương đương, không phải lỗi.
- Blind index `hmac(pepperGlobal, phone)` hợp lý cho search exact-match (key per-customer sẽ tra cứu không được).
- Đã xóa trùng heading `### Trả lời mẫu khi phỏng vấn` và câu trả lời ngắn bằng tiếng Anh (lỗi markup).
- Secret JSON trong Secrets Manager tạo property theo tên key, không tự map `spring.datasource.*`; HikariCP không tự refresh secret mới.
- `client_settings`/`token_settings` là cột của `oauth2_registered_client`, `oauth2_authorization_consent` là bảng riêng.
- `NimbusJwtDecoder.withJwkSetUri(uri).cache(cache).build()` đúng API (`cache(Cache)` có từ Spring Security 5.4, docs.spring.io).
Không có lỗi kiến thức cần sửa → ghi "không có lỗi".
Lỗi `validate.js` còn lại (`labs-thread-test.js`, `quiz-spring_fixed.js` không khai báo trong manifest) do file untracked của agent khác, không thuộc quyền sở hữu T4072R → không được sửa (luật 3).
