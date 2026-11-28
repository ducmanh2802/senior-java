# T2927 — 10 câu trắc nghiệm (security) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T2923

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `security`; id `qz-security-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-security-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Spring Security 6 SecurityFilterChain, JWT (ký, hết hạn, refresh token rotation), CSRF khi dùng cookie, OAuth2 Authorization Code + PKCE, lưu mật khẩu (BCrypt/Argon2), SQL injection qua ORDER BY động, IDOR. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-security đã có.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu (id nối tiếp, chủ đề security, file `js/data/quiz-spring.js`):
- qz-security-068: JWT không kiểm tra `aud`/`iss` → token confusion giữa các service (single).
- qz-security-069: JWKS + `kid` và xoay vòng khóa (multi [0,2]).
- qz-security-070: DelegatingPasswordEncoder chọn encoder theo prefix `{bcrypt}`/`{argon2}`... (single).
- qz-security-071: BCrypt nhúng salt vào chuỗi hash, không cần cột salt (single).
- qz-security-072: CSRF CookieCsrfTokenRepository cho SPA + bẫy deferred token Spring Security 6 (multi [0,1]).
- qz-security-073: id_token vs access_token (OIDC) (single).
- qz-security-074: Second-order SQL injection (single).
- qz-security-075: Argon2id memory-hard → rủi ro DoS khi spam login (single).
- qz-security-076: HTTP security header HSTS / nosniff / CSP (multi [0,3]).
- qz-security-077: Mass assignment / over-posting qua field `role` (single).

Góc đã chọn khác các vòng trước (038–067): aud/iss validation, key rotation JWKS, DelegatingPasswordEncoder prefix, salt nhúng trong BCrypt, deferred CSRF token, id/access token, second-order SQLi, Argon2 DoS, security headers, mass assignment.

Kiểm tra:
- `node --check js/data/quiz-spring.js` → OK.
- `node scripts/validate.js`: **0 lỗi cho quiz-spring.js** (đã sửa lỗi nested `{}` trong inline code ở 070/077).

BLOCKER ngoài (KHÔNG phải file sở hữu, luật 3 AGENTS.md cấm sửa):
- `js/data/q-frontend.js:4238` có backtick literal `` `z-index: 30` `` nằm TRONG template literal → đóng template sớm → `SyntaxError: Unexpected identifier 'z'`. Thuộc task khác (T2925/T2942). Làm `build-light-index.js` fail → không rebuild được `index-light.js` → `validate.js` báo "index-light.js đã cũ".
- (Trước đó `q-security.js:8699` lỗi tương tự, sau đó hết — có agent khác đang sửa.)
- Đề nghị chủ sở hữu q-frontend.js escape backtick (dùng `{{...}}` thay `...` trong đáp án) rồi chạy lại `node scripts/build-light-index.js` + `node scripts/validate.js`. Khi đó index-light build được và validate OK toàn cục.
Reviewed-by: kilo (T2927R)
