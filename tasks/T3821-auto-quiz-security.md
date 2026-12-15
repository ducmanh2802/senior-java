# T3821 — 10 câu trắc nghiệm (security) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3810

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `security`; id `qz-security-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-security-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Spring Security 6 SecurityFilterChain, JWT (ký, hết hạn, refresh token rotation), CSRF khi dùng cookie, OAuth2 Authorization Code + PKCE, lưu mật khẩu (BCrypt/Argon2), SQL injection qua ORDER BY động, IDOR. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-security đã có.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm 10 câu `qz-security-078` đến `qz-security-087` vào `js/data/quiz-spring.js` (078: bean SecurityFilterChain đầu tiên khiến cấu hình mặc định back-off, thiếu catch-all hở /admin; 079: lệch đồng hồ NTP làm token mới bị thấy nbf ở tương lai + leeway; 080: algorithm confusion RS256 bị hạ xuống HS256 dùng public key làm HMAC secret; 081 (multi): đua refresh đồng thời ở 2 tab vs reuse detection, xử lý nguyên tử + dung nạp ngắn; 082: CSRF repository mặc định lưu trong HttpSession không hợp với JWT-cookie STATELESS, cần CookieCsrfTokenRepository/double-submit; 083: PKCE plain rò rỉ verifier qua access log, phải dùng S256; 084: authorization code dùng một lần, dùng lại lần 2 phải thu hồi token đã cấp; 085 (multi): timing side-channel khi login lộ email tồn tại, dummy hash + thông báo lỗi chung; 086: whitelist ORDER BY chỉ kiểm một phần rồi nối toàn bộ chuỗi gốc, phải map sang hằng số SQL phía server; 087: IDOR lồng nhau chỉ kiểm tầng cha mà không kiểm chủ sở hữu đơn).
- Luồng trước bị gián đoạn đã làm hỏng `quiz-spring.js` (thay mất entry `qz-api-025` bằng một câu security-078 vỡ cú pháp, chèn rác `{id: "qz-security-078", q: "test"}` ở cuối file). Đã khôi phục nguyên trạng entry `qz-api-025` từ HEAD (chỉ khác 1 dấu phẩy cuối object) và xoá rác; sau đó mới thêm 078–087, nên không mất mục nào của người khác (security trong file: 40 cũ 038–077 → 50).
- Các góc trên chọn để không trùng 001–077 đã có (đã đọc toàn bộ câu security trong quiz.js, quiz-ops.js, quiz-spring.js); không viết thêm về các chủ đề đã bão hoà được giao.
- Đã chạy: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo sẵn có không liên quan ở path.js/related-index/search-index); `node scripts/check-owned.js tasks/T3821-auto-quiz-security.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3821R)
