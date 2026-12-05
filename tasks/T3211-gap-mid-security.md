# T3211 — 4 câu hỏi mid-level (topic security) vào q-security.js

Status: DONE
Agent: kilo
Owns: `js/data/q-security.js`
After: T3196

Topic **security** chỉ có 7/117 câu level `mid` (6.0%, mục tiêu ~25%, xem docs/AUDIT.md mục 14). Thêm **4 câu hỏi mới, level `mid`** (topic: security) vào `js/data/q-security.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-security.js`); đọc danh sách để **không trùng ý**.

Câu mid = nền tảng mà dev 2–4 năm phải nắm chắc, hỏi theo phong cách phỏng vấn thật ("Bạn sẽ … thế nào?", "Vì sao …?"), không hỏi định nghĩa suông. Gợi ý ý (chọn ý chưa có trong file): băm mật khẩu bằng BCrypt/Argon2 (salt, work factor) thay vì SHA-256; CORS khác CSRF thế nào và khi nào cần CSRF token; kiểm tra JWT đúng cách (chữ ký, exp, aud, thuật toán); SQL injection và vì sao PreparedStatement chặn được.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã thêm 4 câu mid vào `js/data/q-security.js` (id nối tiếp security-117): **security-118** (SQL Injection & vì sao PreparedStatement chặn được), **security-119** (CORS khác CSRF, khi nào cần CSRF token), **security-120** (kiểm tra JWT đúng cách: chữ ký/exp/aud/iss + khóa alg, tránh alg=none & algorithm confusion), **security-121** (SecureRandom vs Math.random cho token/OTP).
- Ý "băm mật khẩu BCrypt/Argon2 thay SHA-256" trong gợi ý đã có sẵn (security-005/029/036/070) nên chọn góc khác chưa có là SecureRandom (security-121).
- `node --check` OK; `node scripts/qtool.js check js/data/q-security.js` → OK (8 lỗi validate còn lại nằm ở file khác: lessons-microservices.js, lessons-nextjs.js — không thuộc T3211). `node scripts/build-light-index.js` đã chạy lại. Không commit.
Reviewed-by: kilo (T3211R)
