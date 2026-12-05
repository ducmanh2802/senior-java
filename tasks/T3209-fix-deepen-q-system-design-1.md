# T3209 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-system-design.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-system-design.js`
After: T3208

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- design-066: thiếu Trả lời mẫu
- design-067: thiếu Trả lời mẫu
- design-068: thiếu Trả lời mẫu
- architecture-069: thiếu Trả lời mẫu
- architecture-070: thiếu Trả lời mẫu
- architecture-071: thiếu Trả lời mẫu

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa (bổ sung/mở rộng `### Trả lời mẫu khi phỏng vấn` để đạt 150–220 từ, đặt ngay trước `> Senior tip:`):
  - architecture-069: 141 → 187 từ (thêm event vs message, ordering theo partition key, nhấn exactly-once).
  - architecture-070: 129 → 169 từ (thêm cache-aside/promote, chi phí serialize, MessagePack).
  - architecture-071: 116 → 185 từ (thêm lập luận theo access pattern, ACID/FK, trade-off).
- Bỏ qua (đã đạt chuẩn từ lần chạy trước, không cần sửa): design-066 (190 từ), design-067 (182 từ), design-068 (206 từ) — cả 3 đã có đủ Tóm tắt/Trả lời mẫu/Senior tip, độ dài 8405–9215 ký tự.
- Kiểm tra: `node --check` OK; `node scripts/qtool.js check js/data/q-system-design.js` → OK (6 lỗi còn lại nằm ở `js/data/lessons-nextjs.js` — file untracked của agent khác, ngoài phạm vi task này, không sửa).
- `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` báo OK cho file của tôi, các lỗi `lesson-frontend-*` là của `lessons-nextjs.js` (không sở hữu).
Reviewed-by: kilo (T3209R)
