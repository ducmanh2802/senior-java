# T3068 — 3 câu hỏi Senior Java (security) vào q-security.js

Status: DONE
Agent: kilo
Owns: `js/data/q-security.js`

Thêm **3 câu hỏi phỏng vấn mới** (topic: security) vào `js/data/q-security.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-security.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Baeldung Spring Security series có nhánh Authorization + OAuth2 riêng; ngân hàng có SecurityFilterChain/resource server nhưng method security, Authorization Server, BFF chỉ 2–3 câu.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Method security Spring Security 6: @EnableMethodSecurity, @PreAuthorize với bean tuỳ chỉnh (@authz.canView(#id)), AuthorizationManager, @PostFilter tốn kém thế nào, bẫy self-invocation qua proxy.
- Spring Authorization Server: khi nào tự host thay vì Keycloak/Cognito/Auth0, các endpoint chính, lưu client/consent, xoay khoá JWK; rủi ro vận hành.
- (lead) Pattern BFF cho SPA: oauth2Login + session phía server + token relay (Spring Cloud Gateway), so với SPA tự giữ token; CSRF, SameSite cookie, logout lan truyền.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): security-003, -004, -015, -017, -018, api-008, api-041, frontend-033.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 2 senior, 1 lead. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-security.js`).

## Luật
- Đọc AGENTS.md trước (mục 4–6) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 câu hỏi mới: security-109 (Method security Spring Security 6: @EnableMethodSecurity, @PreAuthorize, AuthorizationManager, @PostFilter, self-invocation), security-110 (Spring Authorization Server: khi nào tự host, endpoint, client/consent, JWK rotation, rủi ro vận hành), security-111 (Pattern BFF cho SPA: oauth2Login + session + token relay, CSRF, SameSite, logout lan truyền). File validation pass (lỗi q-concurrency-jvm.js và bugs.js là pre-existing, không liên quan task này).
Reviewed-by: kilo (T3068R)
