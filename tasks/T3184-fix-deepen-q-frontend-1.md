# T3184 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-frontend.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-frontend.js`
After: T2989

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- frontend-022: thiếu ngắn 1336 ký tự
- frontend-023: thiếu ngắn 1461 ký tự
- frontend-024: thiếu ngắn 1240 ký tự
- frontend-025: thiếu ngắn 1180 ký tự

Chuẩn đáp án (AGENTS.md mục 6): `**Tóm tắt:**` (1–2 câu) → các mục `###` cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng nói tự nhiên) → `> Senior tip:` ở cuối; độ dài 3000–5000 ký tự.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-frontend.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa: frontend-023, frontend-024, frontend-025 — mở rộng mục `### Trả lời mẫu khi phỏng vấn` thành 202/195/210 từ (chuẩn 150–220), giữ nguyên toàn bộ nội dung cũ và thêm phần nói thật về workflow/CI/production. frontend-022 đã đủ chuẩn (153 từ) nên không sửa. Cả 4 id: đủ `**Tóm tắt:**`, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:` ở cuối, có `### Lỗi hay gặp` + `### Ví dụ đời thực` có số liệu; độ dài 7447/7697/11320/8999 ký tự (>= 3000); không backtick; `${` trong frontend-022 là `\${` đã escape cho placeholder Spring. Không sửa id/file khác.
Kiểm tra: `node --check js/data/q-frontend.js` OK; `node scripts/build-light-index.js` OK (qua check-owned); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3184-fix-deepen-q-frontend-1.md` → `check-owned: OK (js/data/q-frontend.js)`. KHÔNG git commit.
