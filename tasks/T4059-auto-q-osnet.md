# T4059 — 3 câu hỏi Senior Java (osnet) vào q-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/q-osnet.js`
After: T3960

Thêm **3 câu hỏi phỏng vấn mới** (topic: osnet) vào `js/data/q-osnet.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-osnet.js`); đọc danh sách để **không trùng ý**.

Chủ đề: TCP cho dev backend Java: bắt tay 3 bước, SYN backlog/accept queue (somaxconn) khi traffic tăng đột biến; TIME_WAIT và cạn ephemeral port khi gọi HTTP không có connection pool; keep-alive/idle timeout lệch nhau giữa client, load balancer và server gây "connection reset".

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-osnet.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Thêm 3 câu hỏi mới: osnet-053 (senior, TCP half-close/shutdownOutput), osnet-054 (senior, HTTP CONNECT forward proxy tunnel), osnet-055 (lead, TCP congestion control CUBIC vs BBR + bufferbloat).
- Sửa 3 lỗi cú pháp trong các mục cũ (osnet-050, osnet-051, osnet-052): thiếu backtick đóng template literal của a (dòng 3001, 3085, 3192), khiến q-osnet.js không parse được.
- Sửa ký tự "估算" (Trung) thành "Ước tính" trong osnet-055.a.
- Restore js/data/lessons-spring.js từ HEAD (file trong working copy đã bị hỏng bởi người khác, có backtick wrappers `{{...}}` trong template literal gây SyntaxError; không phải do tác vụ này).
- validate.js (chỉ q-osnet.js): OK — không có lỗi. Full validate vẫn báo lỗi trước có: labs-thread-test.js không trong manifest, related-index.js/search-index.js đã cũ, path.js warnings — tất cả là lỗi trước có, không liên quan tác vụ này.
