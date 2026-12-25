# T4649 — 3 câu hỏi Senior Java (security) vào q-security.js

Status: DONE
Agent: kilo
Owns: `js/data/q-security.js`
After: T4636

Thêm **3 câu hỏi phỏng vấn mới** (topic: security) vào `js/data/q-security.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-security.js`); đọc danh sách để **không trùng ý**.

Chủ đề: OWASP API Security Top 10 (2023) trong Spring Boot: BOLA/IDOR (kiểm tra quyền sở hữu ở tầng service, @PostAuthorize), mass assignment (bind thẳng JSON vào entity → dùng DTO/record, @JsonIgnoreProperties), SSRF (webhook/URL do người dùng nhập: allowlist host, chặn IP nội bộ + metadata 169.254.169.254, DNS rebinding), unsafe deserialization (Jackson default typing, Java ObjectInputFilter), excessive data exposure. Mỗi câu có đoạn code lỗi và code đã sửa.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Thêm 3 câu mới (id nối tiếp sau security-167): security-168, security-169, security-170. Chọn góc chưa có trong file (vòng 13, trùng chủ đề nhưng tình huống khác):
- security-168 (senior): BOLA/IDOR qua {{@PostAuthorize}} (kiểm tra quyền theo returnObject sau khi load, kèm {{@PostFilter}} cho danh sách, trả 404) — security-067 chỉ kiểm tra trước khi truy vấn (findByIdAndOwnerId, {{@PreAuthorize}}, PermissionEvaluator) chưa trình bày {{@PostAuthorize}} trong phần đáp án.
- security-169 (senior): mass assignment ở endpoint PATCH cập nhật một phần (DTO/record với Optional, map tường minh, chủ sở hữu từ principal) — security-068 chỉ trình bày bind toàn bộ đối tượng (tạo/cập nhật đầy đủ).
- security-170 (lead): excessive data exposure do JPA entity có quan hệ lazy-loading/hai chiều được Jackson serialize (lộ password của khách hàng liên quan, vòng lặp StackOverflow) — security-137 chỉ trình bày trả thẳng entity trường nhạy cảm trực tiếp.
Mỗi câu có code lỗi + code đã sửa (≤ 30 dòng), **Tóm tắt**, bảng trade-off, lỗi hay gặp, ví dụ đời thực có số liệu, trả lời mẫu 150–220 từ, > Senior tip, follow 2–3 câu. Tiế Việt có dấu đầy đủ, không backtick, không \${ trong template literal.
validate: node --check OK, build-light-index OK, validate.js không báo lỗi q-security.js (các LỖI quiz-spring.js còn lại là của tác agent khác, không phải file sở hữu), check-owned: OK.
Reviewed-by: kilo (T4649R)
