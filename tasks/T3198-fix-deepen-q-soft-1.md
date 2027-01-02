# T3198 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-soft.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`
After: T3197

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- behavioral-007: thiếu Trả lời mẫu
- behavioral-008: thiếu Trả lời mẫu
- behavioral-009: thiếu Trả lời mẫu
- behavioral-010: thiếu Trả lời mẫu
- behavioral-011: thiếu Trả lời mẫu
- behavioral-012: thiếu Trả lời mẫu
- behavioral-019: thiếu Trả lời mẫu
- behavioral-020: thiếu Trả lời mẫu
- behavioral-025: thiếu Trả lời mẫu
- behavioral-070: thiếu ngắn 1479 ký tự
- behavioral-071: thiếu ngắn 1303 ký tự
- behavioral-072: thiếu ngắn 1295 ký tự
- behavioral-073: thiếu ngắn 1173 ký tự
- behavioral-074: thiếu ngắn 1188 ký tự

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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã kiểm tra trên nội dung HEAD/working tree, thấy đã đạt chuẩn từ trước nên giữ nguyên: behavioral-007, 008, 009, 010, 011, 012, 019, 020, 025 (có **Tóm tắt:**, `### Trả lời mẫu khi phỏng vấn` 194–220 từ, `### Ví dụ đời thực`, `> Senior tip:`, dài 5113–8957 ký tự).
- Đã viết lại đầy đủ field `a` cho 5 câu trước đây chỉ mới được bổ sung sơ sài, còn lẫn tiếng Anh/thiếu dấu và thiếu chiều sâu: behavioral-070 (5433 ký tự), behavioral-071 (5573), behavioral-072 (5946), behavioral-073 (6230), behavioral-074 (5647). Mỗi câu: **Tóm tắt:** → giải thích thuật ngữ từ gốc kèm ví dụ đời thường → cơ chế/khi nào dùng/bảng trade-off → code Java minh hoạ (071) hoặc bảng (070, 072, 073) → `### Ví dụ đời thực` có số liệu nhất quán → lỗi hay gặp → `### Trả lời mẫu khi phỏng vấn` 198–217 từ → `> Senior tip:` ở cuối; viết tiếng Việt có dấu đầy đủ.
- Kiểm chứng: `node --check js/data/q-soft.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3198-fix-deepen-q-soft-1.md` → `check-owned: OK`.
