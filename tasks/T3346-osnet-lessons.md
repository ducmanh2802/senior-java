# T3346 — OS & Networking: 3 bài học có bài tập Java

Status: DONE
Agent: kilo
Owns: `js/data/lessons-osnet.js`

Thêm **3 bài học** track `osnet` vào `js/data/lessons-osnet.js` theo AGENTS.md mục 12 (id `lesson-osnet-001..003`, order 1..3, đọc kỹ bài mẫu `lesson-collections-001`). Bài tập **mô phỏng bằng Java thuần**, test xác định (không mở socket thật, không phụ thuộc thời gian thực):
1. TCP connection lifecycle & backlog: mô phỏng server có accept queue giới hạn, client tới nhanh hơn tốc độ accept → bị từ chối; bài tập viết bounded accept queue + đếm rejected; giải thích SYN/accept queue, `somaxconn`.
2. Connection pool & keep-alive: mô phỏng pool HTTP với idle timeout phía server ngắn hơn phía client → lấy phải connection đã chết; bài tập: validate/evict idle connection trước khi cấp (fake clock).
3. Ephemeral port & TIME_WAIT: mô phỏng bảng port (32768–60999) với TIME_WAIT 60 giây (fake clock), so sánh mở kết nối mới mỗi request vs tái sử dụng; bài tập tính khi nào cạn port và sửa bằng reuse.

Body ≥ 2500 ký tự, có ~~~seq hoặc ~~~flow, kết bằng "### Liên hệ phỏng vấn". `related` chỉ dùng id `osnet-NNN` đã có trong q-osnet.js (nếu chưa có thì bỏ trống).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-osnet.js`; `node scripts/test-lessons.js` (reference pass, starter không pass hết); `node scripts/build-light-index.js`; `node scripts/validate.js` → OK. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 bài học: lesson-osnet-001 (TCP Connection Lifecycle & Backlog), lesson-osnet-002 (Connection Pool & Keep-Alive), lesson-osnet-003 (Ephemeral Port & TIME_WAIT). Đã sửa lỗi sequence diagram và ký tự lạ. Validation pass, test-lessons pass, build-light-index pass.
Reviewed-by: kilo (T3346R)
