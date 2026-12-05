# T3191 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-microservices.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`
After: T3190

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- microservices-032: thiếu Trả lời mẫu
- microservices-033: thiếu Trả lời mẫu
- microservices-034: thiếu Trả lời mẫu
- microservices-035: thiếu Trả lời mẫu
- microservices-036: thiếu Trả lời mẫu
- microservices-037: thiếu Trả lời mẫu
- microservices-038: thiếu Trả lời mẫu
- microservices-039: thiếu Trả lời mẫu
- microservices-040: thiếu Trả lời mẫu
- microservices-041: thiếu Trả lời mẫu
- microservices-042: thiếu Trả lời mẫu
- microservices-043: thiếu Trả lời mẫu
- microservices-044: thiếu Trả lời mẫu
- microservices-045: thiếu Trả lời mẫu
- microservices-046: thiếu Trả lời mẫu
- microservices-123: thiếu Trả lời mẫu
- microservices-124: thiếu Trả lời mẫu
- microservices-125: thiếu Trả lời mẫu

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã thêm mục `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng Senior nói thật, tiếng Việt có dấu) ngay trước `> Senior tip:` cho đúng 18 id, giữ nguyên toàn bộ nội dung cũ (chỉ field `a` thay đổi, do qtool kiểm từng object):
microservices-032, 033, 034, 035, 036, 037, 038, 039, 040, 041, 042, 043, 044, 045, 046, 123, 124, 125.
Các id này ở HEAD đã có `### Trả lời miệng 1 phút` + `### Ví dụ đời thực` + `> Senior tip:` (nên không "ngắn"), chỉ thiếu đúng mục `Trả lời mẫu` theo docs/AUDIT.md mục 13 → chỉ bổ sung mục còn thiếu, không id nào bị bỏ qua.
Nghiệm thu: `node --check js/data/q-microservices.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/qtool.js check js/data/q-microservices.js` → OK (0 lỗi của file này).
LƯU Ý: `node scripts/validate.js` hiện in 6 LỖI nhưng đều nằm ở `js/data/lessons-nextjs.js` (file MỚI, untracked, của agent khác, không có ở HEAD) — KHÔNG phải file task này sở hữu; theo luật 3 (không sửa file người khác) nên không chạm vào. Ngoài ra còn cảnh báo `related-index.js` đã cũ (warning, không phải lỗi). Không commit.
Reviewed-by: kilo (T3191R)
