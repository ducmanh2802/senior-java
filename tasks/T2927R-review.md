# T2927R — Fact-check nội dung mới của T2927

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2927 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T2927 trong `js/data/quiz-spring.js` (20 câu trắc nghiệm: `qz-security-058` → `qz-security-067` chèn sau `qz-security-057`; `qz-security-068` → `qz-security-077` thêm vào cuối sau `qz-testing-050`).

**Không có lỗi kiến thức, markup, hoặc lẫn ngôn ngữ nước ngoài** trong toàn bộ 20 câu mới. Mọi câu đã được kiểm tra kỹ lại theo chuẩn Java 17/21, Spring Boot 3.x, Spring Security 6:
- qz-security-058: JWT stateless không thu hồi trực tiếp, cần deny-list lưu jti (Redis/DB) kiểm tra mỗi request. Đúng.
- qz-security-059: SecurityFilterChain chọn chain đầu tiên theo @Order có matcher khớp; chain không matcher là catch-all. Đúng.
- qz-security-060: PKCE (S256) cho public client, code_verifier/code_challenge, không thay thế client_secret của confidential client. Đúng.
- qz-security-061: JWT trong cookie HttpOnly vẫn tự kèm cookie → cần CSRF protection; stateless JWT không免除 CSRF. Đúng.
- qz-security-062: BCrypt strength tăng chỉ hash lại khi user đăng nhập thành công (upgradeEncoding), không thể hash lại mật khẩu cũ mà không có password gốc. Đúng.
- qz-security-063: JPA Criteria tạo Path từ metamodel tránh SQL injection, tên cột không hợp lệ ném IllegalArgumentException, vẫn cần whitelist cột ORDER BY. Đúng.
- qz-security-064: IDOR qua query param customerId, cần lấy principal và lọc theo ownerId, trả 403; UUID/rate limit không khắc phục. Đúng.
- qz-security-065: GET thay đổi trạng thái bị CSRF ngay cả SameSite=Lax (điều hướng GET top-level vẫn kèm cookie). Đúng.
- qz-security-066: JWT payload base64 (không mã hóa) nên đọc được, chữ ký ngăn thay đổi nếu không có khóa. Đúng.
- qz-security-067: pepper lưu ngoài DB ngăn brute-force khi trộm DB, pepper ≠ salt, pepper không mã hóa mật khẩu. Đúng.
- qz-security-068: Resource server mặc định chỉ kiểm tra exp/nbf, không kiểm tra aud/iss → chấp nhận token của service khác (token confusion), cần validator aud/iss. Đúng.
- qz-security-069: JWKS kid định danh khóa, decoder cache và tải lại khi gặp kid lạ, không cần restart; kid không phải khóa bí mật. Đúng.
- qz-security-070: DelegatingPasswordEncoder đọc prefix {bcrypt}/{argon2}/{sha256} để chọn encoder verify; mật khẩu mới dùng encoder mặc định bcrypt. Đúng.
- qz-security-071: BCrypt tự sinh salt ngẫu nhiên và nhúng vào chuỗi hash, không cần cột salt riêng; salt không suy ra từ user_id. Đúng.
- qz-security-072: CookieCsrfTokenRepository.withHttpOnlyFalse để JS đọc XSRF-TOKEN gửi X-XSRF-TOKEN; Spring Security 6 CsrfToken nạp lười → cookie có thể chưa set gây 403 POST đầu. Đúng.
- qz-security-073: id_token (aud=client) không dùng để gọi API, cần access_token (aud=API, có scope). Đúng.
- qz-security-074: Second-order SQL injection: dữ liệu lưu an toàn qua PreparedStatement nhưng nối thunsafe ở câu SQL sau vẫn bị injection; phải bind ở mọi câu. Đúng.
- qz-security-075: Argon2id memory-hard (64MB/lần verify) spam login gây DoS RAM/CPU; giảm bằng rate limit, giới hạn input, tham số hợp lý. Đúng.
- qz-security-076: HSTS ép HTTPS (không mã hóa), nosniff chống MIME sniff; CSP không chặn SQL injection. Đúng.
- qz-security-077: Mass assignment bind thẳng entity cho attacker tự nâng quyền role; sửa bằng DTO/allowlist, không bind entity từ client. Đúng.

Các id đúng định dạng `qz-<topic>-NNN`, topic `security` có trong topics.js, multi đáp án có `(Chọn 2)` và answer tăng dần, options không trùng, answer trong khoảng. Không thêm/xoá mục, không sửa nội dung đã có ở HEAD.

**validate.js không đạt OK do lỗi thuộc về Nhiệm vụ KHÁC (không do T2927R, tôi không sửa theo Luật 3 AGENTS.md):**
- `q-frontend.js`: lỗi cú pháp `Unexpected token 'if'` (backtick rỗng trong template literal) — đây cũng chặn `build-light-index.js` từ chạy.
- `lessons-concurrency.js`: `lesson-concurrency-035` và `lesson-concurrency-036` body dưới 2500 ký tự.
- Do đó `index-light.js` cũ và validate báo lỗi `index-light.js: đã cũ so với dữ liệu`.
- `js/data/quiz-spring.js` (file của T2927R) báo **0 lỗi** khi chạy `node scripts/validate.js js/data/quiz-spring.js`.

Cần Nhiệm vụ sở hữu `q-frontend.js` và `lessons-concurrency.js` sửa xong rồi chạy `node scripts/build-light-index.js` và `node scripts/validate.js` để đạt OK toàn repo.
