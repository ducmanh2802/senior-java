# T3205 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-sql.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-sql.js`
After: T3204

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- sql-001: thiếu Trả lời mẫu
- sql-002: thiếu Trả lời mẫu
- sql-003: thiếu Trả lời mẫu
- sql-004: thiếu Trả lời mẫu
- sql-005: thiếu Trả lời mẫu
- sql-006: thiếu Trả lời mẫu
- sql-007: thiếu Trả lời mẫu
- sql-008: thiếu Trả lời mẫu
- sql-009: thiếu Trả lời mẫu
- sql-010: thiếu Trả lời mẫu
- sql-011: thiếu Trả lời mẫu
- sql-012: thiếu Trả lời mẫu
- sql-013: thiếu Trả lời mẫu
- sql-014: thiếu Trả lời mẫu
- sql-015: thiếu Trả lời mẫu
- sql-016: thiếu Trả lời mẫu
- sql-017: thiếu Trả lời mẫu
- sql-018: thiếu Trả lời mẫu
- sql-019: thiếu Trả lời mẫu
- sql-020: thiếu Trả lời mẫu
- sql-021: thiếu Trả lời mẫu
- sql-022: thiếu Trả lời mẫu
- sql-023: thiếu Trả lời mẫu
- sql-024: thiếu Trả lời mẫu
- sql-025: thiếu Trả lời mẫu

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
- Đã bổ sung mục `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng ứng viên Senior) vào đúng 25 id: sql-001 → sql-025, chèn ngay trước dòng `> Senior tip:` qua `node scripts/qtool.js apply`.
- Giữ nguyên toàn bộ nội dung đáp án hiện có; không đổi id, không xoá mục, không sửa file khác.
- `node --check js/data/q-sql.js` → OK; `node scripts/qtool.js check js/data/q-sql.js` → OK for q-sql.js.
- `node scripts/build-light-index.js` → đã sinh lại index-light.js.
- `node scripts/validate.js`: q-sql.js sạch. Còn 7 lỗi trong `js/data/lessons-nextjs.js` (file chưa theo dõi, của agent khác, track frontend nằm nhầm file) — không phải do task này, không sửa theo luật 3 AGENTS.md.
Reviewed-by: kilo (T3205R)
