# T3165 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-api.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-api.js`
After: T3164

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- api-023: thiếu Trả lời mẫu
- api-024: thiếu Trả lời mẫu
- api-025: thiếu Trả lời mẫu
- api-026: thiếu Trả lời mẫu
- api-027: thiếu Trả lời mẫu
- api-028: thiếu Trả lời mẫu
- api-032: thiếu Trả lời mẫu
- api-036: thiếu Trả lời mẫu
- api-037: thiếu Trả lời mẫu
- api-038: thiếu Trả lời mẫu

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
`node --check js/data/q-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

2027-01-02: Kiểm tra lại 10 id trong working tree (= HEAD). TẤT CẢ đã đạt chuẩn theo AGENTS.md mục 6 — KHÔNG cần sửa field `a` (nội dung đã có từ lần chạy trước, commit 21e51724, và được các commit sau làm sạch heading trùng). Báo nhầm của task: danh sách được tạo khi HEAD còn thiếu, nhưng hiện đã đầy đủ.

Kết quả kiểm tra (script đọc trực tiếp js/data/q-api.js, không qua qtool):
- Mỗi id có `**Tóm tắt:**`, đúng 1 `### Trả lời mẫu khi phỏng vấn`, đúng 1 `> Senior tip:`, có `### Ví dụ đời thực`.
- Số từ phần trả lời mẫu: api-023 208, api-024 195, api-025 190, api-026 192, api-027 164, api-028 194, api-032 214, api-036 216, api-037 195, api-038 211 (đều trong 150–220).
- Độ dài `a`: 4124–10867 ký tự (tất cả >> 1500).
- Không backtick, không `${`, không heading trùng, không id bị mất (10/10 tồn tại).
- Không sửa id nào khác và không sửa nội dung câu hỏi/bài học nào. `js/data/index-light.js` chỉ được ghi lại bằng lệnh build-light-index theo Nghiệm thu (file sinh tự động, đã bị modify trước khi bắt đầu); không sửa tay.

Nghiệm thu:
- `node --check js/data/q-api.js` → OK
- `node scripts/build-light-index.js` → OK (ghi js/data/index-light.js)
- `node scripts/validate.js` → `OK — không có lỗi.` (chỉ warning có sẵn của file khác: path.js lessons missing, assess thiếu lead, steps lệch đáp án, related-index/search-index cũ — không thuộc file này)
- `node scripts/check-owned.js tasks/T3165-fix-deepen-q-api-1.md` → `check-owned: OK (js/data/q-api.js)`
- Không git commit/push, không branch.
