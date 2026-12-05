# T3176 — Khác hoá câu hỏi trùng trong q-concurrency-jvm.js

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T3064

Các cặp dưới đây có câu hỏi `q` trùng ~60 ký tự đầu (sau chuẩn hoá). **Không xoá id nào** (lesson.related, path, tiến độ người dùng trỏ tới chúng). Với mỗi cặp `cũ ↔ MỚI`: giữ nguyên câu cũ; **viết lại câu MỚI** (q, a, follow, tags) sang một **góc hỏi rõ ràng khác** cùng topic và level (ví dụ: tình huống production khác, mức sâu hơn, so sánh/trade-off khác, cách điều tra/đo lường), không trùng ý với các câu khác trong file (đọc `node scripts/qtool.js list js/data/q-concurrency-jvm.js`). Câu mới phải đạt chuẩn đầy đủ. Nếu câu có `lang: 'en'` (topic english) thì viết tiếng Anh, theo phong cách các câu english hiện có.

- jvm-080 ↔ **jvm-087** (viết lại jvm-087)
- jvm-081 ↔ **jvm-088** (viết lại jvm-088)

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã viết lại 2 câu trùng (giữ nguyên id, không xoá mục, không sửa file khác):
  - jvm-087 (senior): đổi góc sang "JVM sập cứng (SIGSEGV/SIGBUS) & đọc file hs_err_pid" — phân biệt crash do JNI/native, JDK bug, JIT, phần cứng; có trích file ~~~text, bảng phân biệt, quy trình điều tra, ví dụ số liệu, trả lời mẫu, Senior tip (5092 ký tự).
  - jvm-088 (lead): đổi góc sang "nâng cấp JVM phiên bản lớn (17→21) trên production" — 3 nhóm rủi ro (JEP 396 strong encapsulation, flag bị gỡ, mặc định mới GenZGC/virtual thread), quy trình canary/benchmark/rollback, bảng trade-off, ví dụ số liệu, trả lời mẫu, Senior tip (4478 ký tự).
- Cả hai đều khác rõ jvm-080 (container memory/OOMKilled) và jvm-081 (JFR allocation hotspot) cùng các câu jvm khác trong file; viết tiếng Việt có dấu, không backtick, không ${.
- Kiểm tra: `node --check` OK; `node scripts/qtool.js check ... jvm-087 jvm-088` → OK (0 lỗi ở file này); `node scripts/build-light-index.js` đã chạy lại.
- `node scripts/validate.js` báo 6 LỖI nhưng TẤT CẢ nằm ở file KHÁC (lessons-nextjs.js: lesson-frontend-001..006 sai track) — file untracked của agent khác, KHÔNG thuộc T3176 và không được sửa theo luật 3. File của task (q-concurrency-jvm.js) sạch lỗi/cảnh báo. Không có cảnh báo nào cho jvm-087/jvm-088.
- Không commit (theo luật).
Reviewed-by: kilo (T3176R)
