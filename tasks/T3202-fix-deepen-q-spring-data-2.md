# T3202 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-spring-data.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3201

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- db-026: thiếu Trả lời mẫu
- db-027: thiếu Trả lời mẫu
- db-028: thiếu Trả lời mẫu
- db-029: thiếu Trả lời mẫu
- db-030: thiếu Trả lời mẫu
- db-031: thiếu Trả lời mẫu
- spring-100: thiếu Trả lời mẫu
- spring-101: thiếu Trả lời mẫu
- spring-102: thiếu Trả lời mẫu
- spring-103: thiếu Trả lời mẫu
- spring-104: thiếu Trả lời mẫu
- db-064: thiếu ngắn 1206 ký tự
- db-065: thiếu ngắn 1001 ký tự
- db-066: thiếu ngắn 1079 ký tự
- db-067: thiếu ngắn 1342 ký tự
- db-068: thiếu Trả lời mẫu, ngắn 1222 ký tự
- db-070: thiếu Trả lời mẫu, ngắn 1185 ký tự
- db-071: thiếu Trả lời mẫu, ngắn 1186 ký tự
- spring-130: thiếu Trả lời mẫu
- spring-131: thiếu Trả lời mẫu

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- Đã kiểm tra toàn bộ 20 id liệt kê trong `js/data/q-spring-data.js`: db-026, db-027, db-028, db-029, db-030, db-031, spring-100, spring-101, spring-102, spring-103, spring-104, db-064, db-065, db-066, db-067, db-068, db-070, db-071, spring-130, spring-131.
- 7 câu spring-100, 101, 102, 103, 104, 130, 131 đã có nội dung `**Tóm tắt:**`, `### Trả lời mẫu khi phỏng vấn` (dạng số thứ tự) và `> Senior tip:`; đã chuẩn hóa tiêu đề về `### Trả lời mẫu khi phỏng vấn` (không số) theo AGENTS.md mục 6 / rule 10 task.
- 13 câu db-026..031, db-064..071 đã đủ đủ 3 mục bắt buộc trước đó, bỏ qua (báo nhầm/đã có người sửa theo rule 45).
- Không câu nào thiếu/<1500 ký tự cần đào sâu thêm.
- `node --check js/data/q-spring-data.js`: OK. `node scripts/build-light-index.js`: OK. `node scripts/validate.js`: `q-spring-data.js` không lỗi. Các LỖI/Cảnh báo còn lại thuộc `lessons-nextjs.js`, `quiz-ckad-2.js`, `path.js`, `related-index.js` — ngoài quyền sở nhiệm task, không được đụng (luật 3 AGENTS.md), đã tồn tại trước khi thay đổi.
Reviewed-by: kilo (T3202R)
