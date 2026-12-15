# T3795 — 3 câu hỏi Senior Java (security) vào q-security.js

Status: DONE
Agent: kilo
Owns: `js/data/q-security.js`
After: T3736

Thêm **3 câu hỏi phỏng vấn mới** (topic: security) vào `js/data/q-security.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-security.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phân quyền RBAC vs ABAC cho back-office ngân hàng (maker-checker), bảo vệ dữ liệu cá nhân ở mức kỹ thuật (mã hoá cột, masking log, quyền truy cập theo vai trò), xử lý khi phát hiện lộ API key trên GitHub.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu vào `js/data/q-security.js` (id nối tiếp sau security-140): **security-141** (lead — RBAC+ABAC tập trung qua PDP/PEP, policy-as-code có phiên bản và kiểm thử ma trận, tổ hợp quyền độc hại, truy vết phiên bản chính sách; góc mới tránh trùng 094/103/126/132 vốn tập trung maker-checker cơ bản), **security-142** (senior — bảo vệ PII ở tầng PostgreSQL: quyền theo cột, view đã che, row-level security theo chi nhánh, dịch vụ giải mã riêng là nơi duy nhất gọi KMS, che ở log/export/APM; góc mới về DBA/support ngoài phạm vi, tránh trùng 095/104/127/133), **security-143** (senior — truy vết bản sao của API key đã lộ trong lịch sử Git, image layer, cache CI, bản build và cơ chế rollback hồi sinh key cũ; góc mới tránh trùng 096/105/114/128/134 vốn tập trung revoke/rotate 60 phút đầu).
- Chỉ thêm bằng `node scripts/qtool.js append` (3 object, không sửa mục cũ); số câu security 140 → 143.
- Nghiệm thu: `node --check js/data/q-security.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo cũ ở file khác: frontend-047/048/049 ngắn, related/search index cũ); `node scripts/check-owned.js tasks/T3795-auto-q-security.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3795R)
