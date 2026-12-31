# T4745 — 10 câu trắc nghiệm (security) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4676

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `security`; id `qz-security-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-security-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Spring Security 6 SecurityFilterChain, JWT (ký, hết hạn, refresh token rotation), CSRF khi dùng cookie, OAuth2 Authorization Code + PKCE, lưu mật khẩu (BCrypt/Argon2), SQL injection qua ORDER BY động, IDOR. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-security đã có.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu `qz-security-088` … `qz-security-097` vào `js/data/quiz-spring.js` (chèn trước dòng `);` cuối, không sửa mục cũ). Đếm id: trước 50, sau 60; thêm đúng 088–097, không mất mục nào.

Góc đã chọn (khác các câu 038–087):
- 088: self-invocation `this.place()` bypass proxy → `@PreAuthorize` không chạy; fix bằng bean/proxy hoặc kiểm tra ở entry công khai.
- 089: JWT `exp` ở millis bị hiểu là giây → token hạn ~56.000 năm; fix `getEpochSecond()`/API `Date`.
- 090 (multi): `state` (CSRF callback) vs `nonce` (gắn id_token, chặn replay); PKCE không chặn replay id_token.
- 091: `SameSite` so sánh site/eTLD+1, không phải origin; subdomain cùng site (`blog.example.com` → `api.example.com`) vẫn CSRF, vẫn cần token; `__Host-`/host-only.
- 092: native `ORDER BY :param` — bind là giá trị không phải identifier; whitelist hằng số SQL hoặc `CASE` bind; `JpaSort.unsafe`/native sort phải tránh.
- 093: IDOR multi-tenant qua `X-Tenant-Id`; tenant phải từ JWT/session đã verify + kiểm tra membership; CORS/header không phải authorization.
- 094: `hasRole("ADMIN")` thêm prefix `ROLE_`; authority chỉ có `"ADMIN"` → 403; dùng `hasAuthority` hoặc chuẩn hoá prefix, không đổi `GrantedAuthorityDefaults` một chỗ.
- 095 (multi): OAuth2 client credentials là máy-máy, không có ngữ cảnh user/PKCE; cần Authorization Code (+PKCE) để hành động thay user; truyền `userId` là IDOR. Phương án 2 đúng cho principal client app-level.
- 096: IDOR qua GraphQL resolver `order(id)/node(id)` khi REST đã kiểm tra owner; authorization phải ở resolver/dataloader/service dùng chung; global ID không phải defense.
- 097: audit "bcrypt lỗi thời" — Argon2id memory-hard thường ưu tiên cho mật khẩu mới, nhưng bcrypt vẫn chấp nhận được với cost/salt; benchmark, lưu tham số, rehash trên login, cân nhắc DoS.

2/10 là `multi: true` (090, 095); đáp án đúng rải 2/1/[2,4]/3/1/2/1/[2,4]/3/2. Không dùng các chủ đề bị cấm (circuit breaker, idempotency cơ bản, Semaphore, structured concurrency, Redis lock, token bucket, cache stampede, keyset pagination, virtual threads, golden signals, graceful shutdown/probe). Các ý gần (050 state, 055 SameSite, 063/086 ORDER BY, 064/087 IDOR, 062/075 hashing) được chọn góc khác; không trùng nội dung.

Kết quả: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` đã chạy (sinh lại `js/data/index-light.js` theo yêu cầu nghiệm thu — file build artifact, không phải nội dung viết tay); `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo `path.js`/`assess`/related/search-index là có sẵn, không do file này); `node scripts/check-owned.js tasks/T4745-auto-quiz-security.md` → `check-owned: OK`. Không commit, không branch, không kill process theo tên, không mở browser.
Reviewed-by: opencode (T4745R)
