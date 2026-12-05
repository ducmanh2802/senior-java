# T3178 — Bổ sung Trả lời mẫu/Tóm tắt/Senior tip trong q-concurrency-jvm.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/q-concurrency-jvm.js`
After: T3177

Các câu dưới đây (commit HEAD) thiếu mục bắt buộc theo AGENTS.md mục 6 (docs/AUDIT.md mục 13). **Chỉ sửa field `a`** của đúng các id này: **giữ nguyên nội dung đang có**, bổ sung phần thiếu đúng phong cách:
- thiếu `Tóm tắt` → chèn đoạn mở đầu `**Tóm tắt:**` 1–2 câu (đủ trả lời miệng 30 giây);
- thiếu `Trả lời mẫu` → thêm `### Trả lời mẫu khi phỏng vấn` (150–220 từ, như ứng viên Senior nói thật) ngay trước `> Senior tip:`;
- thiếu `Senior tip` → thêm `> Senior tip:` ở cuối, có số liệu/tuning/case thật;
- "ngắn" (< 1500 ký tự) → đào sâu thêm: cơ chế từng bước + VÌ SAO, `### Ví dụ đời thực` có số liệu, pitfall production, tới ≥ 3000 ký tự.

- concurrency-045: thiếu Trả lời mẫu
- concurrency-046: thiếu Trả lời mẫu
- concurrency-047: thiếu Trả lời mẫu
- concurrency-048: thiếu Trả lời mẫu
- concurrency-049: thiếu Trả lời mẫu
- concurrency-050: thiếu Trả lời mẫu
- concurrency-051: thiếu Trả lời mẫu
- concurrency-052: thiếu Trả lời mẫu
- concurrency-053: thiếu Trả lời mẫu
- jvm-037: thiếu Trả lời mẫu
- concurrency-060: thiếu Trả lời mẫu
- concurrency-061: thiếu Trả lời mẫu
- jvm-051: thiếu Trả lời mẫu
- concurrency-062: thiếu Trả lời mẫu
- concurrency-079: thiếu ngắn 1447 ký tự
- concurrency-080: thiếu ngắn 1118 ký tự
- concurrency-082: thiếu ngắn 1033 ký tự
- jvm-095: thiếu ngắn 1182 ký tự
- jvm-096: thiếu ngắn 1144 ký tự
- jvm-097: thiếu ngắn 1231 ký tự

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa field `a` của đúng 20 id liệt kê, chỉ file `js/data/q-concurrency-jvm.js`.
- Thêm/đổi tên mục `### Trả lời mẫu khi phỏng vấn` ngay trước `> Senior tip:` cho: concurrency-045..053 (9), jvm-037, concurrency-060, concurrency-061, jvm-051, concurrency-062 (5). Trong đó concurrency-060/061/jvm-051/concurrency-062 có nhiều mục "### Trả lời miệng 1 phút" trùng (vịn từ lần sửa trước) → đã gộp lại thành 1 mục "### Trả lời mẫu khi phỏng vấn", giữ mục gần `> Senior tip:` nhất, xóa mục trùng thừa; concurrency-061 còn giữ 1 mục `### Ví dụ đời thực` có số liệu.
- Mở rộng câu ngắn (<1500) lên ≥3000 ký tự bằng chèn mục `### Khi nào dùng / không dùng`, `### Lỗi hay gặp`, `### Trên production`, `### Thuật ngữ`, `### Ví dụ code`, `### Lưu ý triển khai` (không trùng mục hiện có): concurrency-079 (1447→3110), concurrency-080 (1118→3354), concurrency-082 (1033→3110), jvm-095 (1182→3035), jvm-096 (1144→3066), jvm-097 (1231→3051).
- Không id nào bị bỏ qua (tất cả đều thực sự thiếu mục). Không đổi id, không xoá mục, không sửa file khác.
- Không backtick/``${`` trong nội dung đã thêm.
- Kiểm tra: `node --check js/data/q-concurrency-jvm.js` OK; `node scripts/build-light-index.js` OK; `node scripts/qtool.js check js/data/q-concurrency-jvm.js` → OK (6 lỗi trong file khác, do changes của agent khác, không liên quan). `node scripts/validate.js` báo LỖI ở `lessons-nextjs.js` (file `??` untracked của agent khác, không phải của tác vụ này) và Cảnh báo `path.js`/`related-index.js` (cũ) — không do tác vụ này gây ra.
Reviewed-by: kilo (T3178R)
