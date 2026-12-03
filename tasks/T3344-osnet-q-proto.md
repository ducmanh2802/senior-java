# T3344 — OS & Networking: 10 câu TLS, DNS, HTTP/2-3

Status: TODO
Agent: kilo
Owns: `js/data/q-osnet.js`
After: T3343

Topic mới `osnet` (OS & Networking cho backend, người dùng yêu cầu 12/2026). File đã tạo sẵn, rỗng hoặc có câu của task trước.

Thêm **10 câu hỏi** topic `osnet` vào `js/data/q-osnet.js` theo schema AGENTS.md mục 4–6 (id `osnet-NNN` nối tiếp lớn nhất, chèn trước dòng `);` cuối file). Mỗi câu nối kiến thức OS/mạng với **triệu chứng thật của service Java** (HikariCP, Tomcat/Netty, HttpClient, Kafka client, K8s) và cách điều tra bằng công cụ thật (`ss -s`, `ss -tan state time-wait`, `netstat`, `tcpdump`, `curl -w`, `dig`, `openssl s_client`, `strace -f -e`, `vmstat 1`, `iostat -x`, `pidstat`, `/proc/<pid>/limits`, `dmesg`). Grep q-devops.js, q-microservices.js, q-concurrency-jvm.js trước để không trùng. Level ~25% mid, 55% senior, 20% lead. Có thể dùng ~~~seq cho handshake.

Chủ đề: TLS 1.2 vs 1.3 handshake (RTT, session resumption, 0-RTT và rủi ro replay); mTLS giữa service, cert chain thiếu intermediate → "PKIX path building failed"; SNI; chi phí TLS và connection reuse; DNS resolve trong JVM (`networkaddress.cache.ttl`, DNS cache khi failover RDS/ELB đổi IP); DNS trong K8s (`ndots:5`, search domain làm tăng latency); HTTP/1.1 head-of-line blocking vs HTTP/2 multiplexing vs HTTP/3 QUIC; HTTP/2 với gRPC và load balancing (vì sao cần L7/client-side LB); proxy/NAT/conntrack table đầy; IPv4 vs IPv6 dual-stack chậm (Happy Eyeballs).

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
