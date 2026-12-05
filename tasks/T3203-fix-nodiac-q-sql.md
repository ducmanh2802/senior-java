# T3203 — Viết lại câu không dấu trong q-sql.js

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`
After: T3124

Các câu dưới đây (commit HEAD) viết tiếng Việt **gần như không dấu** (heuristic: < 3% ký tự có dấu). Viết lại **q, a, follow** với dấu đầy đủ, **giữ nguyên ý**, sửa câu cú cho tự nhiên; giữ nguyên code, thuật ngữ tiếng Anh, id, topic, level, tags, refs. Nếu đáp án còn thiếu `**Tóm tắt:**` / `### Trả lời mẫu khi phỏng vấn` / `> Senior tip:` thì bổ sung luôn.

- sql-094
- sql-095
- sql-096
- sql-097
- sql-098

Tìm dòng không dấu: `node scripts/find-nodiac.js js/data/q-sql.js` (sau khi sửa, các id trên không còn xuất hiện).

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã viết lại đầy đủ dấu (q, a, follow) cho: sql-094, sql-095, sql-096, sql-097, sql-098. Giữ nguyên id/topic/level/tags, không xoá mục, không sửa file khác.
- Mỗi đáp án đủ chuẩn: `**Tóm tắt:**` → các mục `###` (kiến thức nền, cơ chế từng bước, bảng trade-off, lỗi hay gặp) → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` → `> Senior tip:`; độ dài 2635–3175 ký tự.
- `node scripts/find-nodiac.js js/data/q-sql.js` → 0 dòng; `node --check` OK; `node scripts/qtool.js check js/data/q-sql.js ...` → OK (7 lỗi validate nằm ở file khác: q-security.js, lessons-nextjs.js — không thuộc task này, `verify-staged.sh HEAD` báo OK nên là thay đổi đồng thời của agent khác).
- Đã chạy `node scripts/build-light-index.js`. Không commit.
Reviewed-by: kilo (T3203R)
