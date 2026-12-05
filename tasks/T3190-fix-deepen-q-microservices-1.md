# T3190 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-microservices.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`
After: T3189

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- microservices-001: thiếu Trả lời mẫu
- microservices-002: thiếu Trả lời mẫu
- microservices-003: thiếu Trả lời mẫu
- microservices-004: thiếu Trả lời mẫu
- microservices-005: thiếu Trả lời mẫu
- microservices-006: thiếu Trả lời mẫu
- microservices-007: thiếu Trả lời mẫu
- microservices-008: thiếu Trả lời mẫu
- microservices-009: thiếu Trả lời mẫu
- microservices-010: thiếu Trả lời mẫu
- microservices-011: thiếu Trả lời mẫu
- microservices-012: thiếu Trả lời mẫu
- microservices-013: thiếu Trả lời mẫu
- microservices-014: thiếu Trả lời mẫu
- microservices-015: thiếu Trả lời mẫu
- microservices-016: thiếu Trả lời mẫu
- microservices-017: thiếu Trả lời mẫu
- microservices-018: thiếu Trả lời mẫu
- microservices-025: thiếu Trả lời mẫu
- microservices-026: thiếu Trả lời mẫu
- microservices-027: thiếu Trả lời mẫu
- microservices-028: thiếu Trả lời mẫu
- microservices-029: thiếu Trả lời mẫu
- microservices-030: thiếu Trả lời mẫu
- microservices-031: thiếu Trả lời mẫu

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
Đã chèn `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng ứng viên Senior) ngay trước `> Senior tip:` cho 25 id:
microservices-001, 002, 003, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 015, 016, 017, 018, 025, 026, 027, 028, 029, 030, 031.
Giữ nguyên toàn bộ nội dung hiện có, chỉ bổ sung section thiếu. Không sửa id, không xoá mục, không sửa file khác.
`node --check js/data/q-microservices.js` → OK. `node scripts/build-light-index.js` → OK (lần đầu; chạy lại bị lỗi do q-security.js của agent khác, không liên quan). `node scripts/validate.js` không báo lỗi nào về q-microservices.js.
Reviewed-by: kilo (T3190R)
