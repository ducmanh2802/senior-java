# T3170 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-aws.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`
After: T3169

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- aws-063: thiếu Trả lời mẫu
- aws-096: thiếu Senior tip
- aws-097: thiếu Senior tip
- aws-098: thiếu Senior tip
- aws-099: thiếu Trả lời mẫu
- aws-100: thiếu Trả lời mẫu
- aws-101: thiếu Trả lời mẫu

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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- Đã sửa field `a` của 6 id theo đặc tả, giữ nguyên phần nội dung cũ:
  - aws-096, aws-097, aws-098: bổ sung `> Senior tip:` ở cuối đáp án (có số liệu/tuning/case thật).
  - aws-099, aws-100, aws-101: bổ sung `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng nói ứng viên Senior) ngay trước `> Senior tip:` đã có.
- aws-063: BỎ QUA — kiểm tra thấy đáp án đã có `**Tóm tắt:**`, `### Trả lời mẫu khi phỏng vấn` và `> Senior tip:` (báo thiếu Trả lời mẫu bị nhầm so với HEAD).
- Không dùng backtick, `${`, HTML; tiếng Việt có dấu đầy đủ; qtool apply đã xác nhận chỉ thay đổi field `a` của 6 id được phép.
- `node --check js/data/q-aws.js` OK; `node scripts/qtool.js list` xác nhận flag RST cho aws-096/097/098/099/100/101; `node scripts/validate.js q-aws.js` → OK — không có lỗi.
- `node scripts/validate.js` toàn repo báo lỗi ở `lessons-nextjs.js` (track frontend sai file) — file của agent khác, chưa sở hữu, không đụng theo luật 3 AGENTS.md; lỗi này không liên quan đến q-aws.js.
- Đã chạy `node scripts/build-light-index.js` trước validate (thay đổi chỉ trường `a` nên index-light không thay đổi nội dung câu hỏi).
Reviewed-by: kilo (T3170R)
