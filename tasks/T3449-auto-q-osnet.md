# T3449 — 3 câu hỏi Senior Java (osnet) vào q-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/q-osnet.js`
After: T3381

Thêm **3 câu hỏi phỏng vấn mới** (topic: osnet) vào `js/data/q-osnet.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-osnet.js`); đọc danh sách để **không trùng ý**.

Chủ đề: TCP cho dev backend Java: bắt tay 3 bước, SYN backlog/accept queue (somaxconn) khi traffic tăng đột biến; TIME_WAIT và cạn ephemeral port khi gọi HTTP không có connection pool; keep-alive/idle timeout lệch nhau giữa client, load balancer và server gây "connection reset".

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

Đã thêm 3 câu hỏi osnet (id osnet-034, osnet-035, osnet-036) vào js/data/q-osnet.js:
- osnet-034 (senior): TCP keepalive vs heartbeat ứng dụng, cấu hình tcp_keepalive_time/intvl/probes, ví dụ HikariCP/PostgreSQL.
- osnet-035 (lead): SYN flood, SYN queue vs accept queue, SYN cookies, giảm thiểu trên Linux (somaxconn, tcp_syncookies, iptables).
- osnet-036 (senior): TCP Fast Open (RFC 7413), cookie TFO, chỉ idempotent, giới hạn triển khai.

Chủ đề giao (bắt tay 3 bước, backlog/somaxconn, TIME_WAIT/cạn port, keep-alive idle lệch) đã có trong osnet-001/002/003 nên chọn góc chưa có theo yêu cầu vòng 8.

node --check js/data/q-osnet.js: OK. scripts/validate.js: không có lỗi nào thuộc q-osnet.js (osnet: 36 câu hỏi).
Không chạy được node scripts/build-light-index.js và validate.js không in "OK — không có lỗi." do lỗi có sẵn ở js/data/lessons-osnet.js (cú pháp template literal, unverified identifier 'register' — của agent khác, không thuộc quyền sở hữu T3449, theo AGENTS.md mục 3 không được sửa). index-light.js tương ứng đã cũ so với dữ liệu mới; cần integrator chạy build-light-index.js sau khi lessons-osnet.js được sửa.
Không git commit/push.
Reviewed-by: kilo (T3449R)
