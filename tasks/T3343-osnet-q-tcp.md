# T3343 — OS & Networking: 10 câu TCP & kết nối

Status: DONE
Agent: kilo
Owns: `js/data/q-osnet.js`

## Notes
- Đã thêm 10 câu `osnet-001`..`osnet-010` vào `js/data/q-osnet.js` (file trước rỗng), mỗi câu nối OS/mạng với triệu chứng service Java + công cụ thật (`ss`, `tcpdump`, `ping -M do`, `lsof`, `/proc/<pid>/limits`).
- Chủ đề phủ: 001 handshake + accept backlog (SYN/accept queue, somaxconn, Tomcat accept-count, ~~~seq); 002 TIME_WAIT + ephemeral port + tcp_tw_reuse vs tcp_tw_recycle (góc protocol, khác góc chẩn đoán ops ở devops-058/060); 003 keep-alive idle timeout lệch LB/server/pool → NoHttpResponseException/Connection reset; 004 RST vs FIN + half-open; 005 Nagle + delayed ACK 40ms + TCP_NODELAY; 006 send/recv buffer + window + BDP xuyên region; 007 MTU/MSS + PMTUD + tunnel treo; 008 connect vs read vs pool acquire timeout; 009 file descriptor EMFILE; 010 L4 vs L7 + sticky gRPC/HTTP2.
- Grep q-devops/q-microservices/q-concurrency-jvm trước: TIME_WAIT/fd (devops), timeout budget (microservices), gRPC L4/L7 (microservices) đã có → chọn góc OS/networking khác (nguyên lý, không chẩn đoán ops) để không trùng; đã ghi rõ trong từng câu.
- `node --check js/data/q-osnet.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js`: **q-osnet.js KHÔNG có lỗi** (osnet: 10 câu hỏi). Các lỗi validate còn lại đều thuộc file của task KHÁC đang được sửa đồng thời (`labs-incident.js`, `lessons-autotest.js`, `lessons-devops.js`, `lessons-testing.js`) — không sửa vì luật 3 (chỉ sửa file sở hữu). Không commit.

Topic mới `osnet` (OS & Networking cho backend, người dùng yêu cầu 12/2026). File đã tạo sẵn, rỗng hoặc có câu của task trước.

Thêm **10 câu hỏi** topic `osnet` vào `js/data/q-osnet.js` theo schema AGENTS.md mục 4–6 (id `osnet-NNN` nối tiếp lớn nhất, chèn trước dòng `);` cuối file). Mỗi câu nối kiến thức OS/mạng với **triệu chứng thật của service Java** (HikariCP, Tomcat/Netty, HttpClient, Kafka client, K8s) và cách điều tra bằng công cụ thật (`ss -s`, `ss -tan state time-wait`, `netstat`, `tcpdump`, `curl -w`, `dig`, `openssl s_client`, `strace -f -e`, `vmstat 1`, `iostat -x`, `pidstat`, `/proc/<pid>/limits`, `dmesg`). Grep q-devops.js, q-microservices.js, q-concurrency-jvm.js trước để không trùng. Level ~25% mid, 55% senior, 20% lead. Có thể dùng ~~~seq cho handshake.

Chủ đề (mỗi ý ≥ 1 câu): TCP 3-way handshake + accept backlog (SYN queue/accept queue, `somaxconn`, Tomcat `accept-count`); TIME_WAIT là gì, ai giữ, vì sao cạn ephemeral port khi gọi HTTP không keep-alive, `tcp_tw_reuse`; keep-alive + idle timeout lệch giữa LB/server/pool gây "Connection reset"/"NoHttpResponseException"; RST vs FIN, half-open connection; Nagle + delayed ACK làm tăng latency 40ms, `TCP_NODELAY`; send/receive buffer, window, bandwidth-delay product khi gọi xuyên region; MTU/MSS và lỗi treo khi qua VPN/tunnel; connect timeout vs read timeout vs pool acquire timeout; file descriptor limit "Too many open files"; L4 vs L7 load balancer và sticky connection với gRPC/HTTP2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-osnet.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.
Reviewed-by: kilo (T3343R)
