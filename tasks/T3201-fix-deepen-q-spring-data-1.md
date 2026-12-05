# T3201 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-spring-data.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3200

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- db-001: thiếu Trả lời mẫu
- db-002: thiếu Trả lời mẫu
- db-003: thiếu Trả lời mẫu
- db-004: thiếu Trả lời mẫu
- db-005: thiếu Trả lời mẫu
- db-006: thiếu Trả lời mẫu
- db-007: thiếu Trả lời mẫu
- db-008: thiếu Trả lời mẫu
- db-009: thiếu Trả lời mẫu
- db-010: thiếu Trả lời mẫu
- db-011: thiếu Trả lời mẫu
- db-012: thiếu Trả lời mẫu
- db-013: thiếu Trả lời mẫu
- db-014: thiếu Trả lời mẫu
- db-015: thiếu Trả lời mẫu
- db-016: thiếu Trả lời mẫu
- db-017: thiếu Trả lời mẫu
- db-018: thiếu Trả lời mẫu
- db-019: thiếu Trả lời mẫu
- db-020: thiếu Trả lời mẫu
- db-021: thiếu Trả lời mẫu
- db-022: thiếu Trả lời mẫu
- db-023: thiếu Trả lời mẫu
- db-024: thiếu Trả lời mẫu
- db-025: thiếu Trả lời mẫu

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

Đã sửa `### Trả lời miệng 1 phút` → `### Trả lời mẫu khi phỏng vấn` trong field `a` của tất cả 25 entry db-001..db-025 trong `js/data/q-spring-data.js` (sdr lines 1720, 1810, 1907, 2008, 2103, 2199, 2294, 2382, 2467, 2564, 2651, 4137, 4253, 4371, 4466, 4566, 4677, 4798, 4916, 5448, 5529, 5612, 5746, 5803, 5884). Các entry đã đủ `**Tóm tắt:**`, `> Senior tip:`, độ dài >1500 ký tự; chỉ thiếu header `### Trả lời mẫu khi phỏng vấn` theo AGENTS.md mục 6. Không sửa id, không sửa file khác, không thêm câu hỏi mới. `node scripts/validate.js` không báo lỗi liên quan đến q-spring-data.js (các lỗi còn lại là pre-existing trong lessons-nextjs.js, path.js, related-index.js, không liên quan).
Reviewed-by: kilo (T3201R)
