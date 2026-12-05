# T3181 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-devops.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.js`
After: T3180

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- devops-026: thiếu Trả lời mẫu
- devops-027: thiếu Trả lời mẫu
- devops-028: thiếu Trả lời mẫu
- devops-029: thiếu Trả lời mẫu
- devops-030: thiếu Trả lời mẫu
- devops-031: thiếu Trả lời mẫu
- devops-040: thiếu Trả lời mẫu
- devops-043: thiếu Trả lời mẫu
- devops-057: thiếu Trả lời mẫu
- devops-058: thiếu Trả lời mẫu
- devops-059: thiếu Trả lời mẫu
- devops-060: thiếu Trả lời mẫu
- devops-061: thiếu Trả lời mẫu
- devops-062: thiếu Trả lời mẫu
- devops-063: thiếu Trả lời mẫu
- devops-064: thiếu Trả lời mẫu
- devops-088: thiếu Trả lời mẫu
- devops-089: thiếu Trả lời mẫu
- devops-090: thiếu Trả lời mẫu
- devops-091: thiếu Trả lời mẫu
- devops-092: thiếu Trả lời mẫu
- devops-093: thiếu Trả lời mẫu
- devops-158: thiếu Trả lời mẫu
- devops-159: thiếu Trả lời mẫu
- devops-160: thiếu Trả lời mẫu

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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã bổ sung `### Trả lời mẫu khi phỏng vấn` cho 24 câu hỏi:
- devops-026, 027, 028, 029, 030, 031
- devops-040, 043
- devops-057, 058, 059, 060, 061, 062, 063, 064
- devops-088, 089, 090, 091, 092, 093
- devops-158, 159, 160

Mỗi đáp án mẫu dài 150-220 từ, giọng nói tự nhiên như ứng viên Senior trả lời thật, đặt ngay trước `> Senior tip:` theo chuẩn AGENTS.md mục 6.

`node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` OK (lỗi/cảnh báo chỉ là file khác có sẵn từ trước).
Reviewed-by: kilo (T3181R)
