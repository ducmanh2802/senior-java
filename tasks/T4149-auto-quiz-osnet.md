# T4149 — 10 câu trắc nghiệm (osnet) vào quiz-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-osnet.js`
After: T4063

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-osnet.js` (topic `osnet`; id `qz-osnet-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-osnet-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: TCP (handshake, TIME_WAIT, keep-alive, Nagle/TCP_NODELAY), TLS 1.3, HTTP/2 vs HTTP/3, DNS TTL và cache trong JVM, Linux cho backend (file descriptor, page cache, OOM killer, cgroups throttling, epoll, load average). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-osnet đã có.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-osnet.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu trắc nghiệm vào `js/data/quiz-osnet.js` (topic `osnet`), id `qz-osnet-086` đến `qz-osnet-095` (nối tiếp id lớn nhất trước đó là `qz-osnet-085`), chèn trước dòng `);` cuối file, không sửa mục đã có và không sửa file khác.

Các chủ đề đã viết (chưa có trong file):
- 086 (senior, single): TCP ACK cumulative + Selective ACK (RFC 2018), fast retransmit, 3 duplicate ACK.
- 087 (senior, single): NIC offload (TSO/GRO/LRO/checksum offload), ethtool, tcpdump báo bad checksum trên gói đi.
- 088 (mid, multi: true Chọn 2): thứ tự giải quyết hostname /etc/hosts trước DNS qua nsswitch.conf + JVM InetAddress cache (networkaddress.cache.ttl).
- 089 (senior, single): HTTP/2 khung GOAWAY graceful shutdown (last-stream-id), connection preface.
- 090 (lead, single): Linux network namespace + veth pair + Linux bridge (cni0), Pod cùng Node giao tiếp không qua mạng vật lý.
- 091 (lead, multi: true Chọn 2): TCP Reno slow start/congestion avoidance/AIMD, fast retransmit (3 duplicate ACK), fast recovery, ssthresh = cwnd/2.
- 092 (mid, single): HTTP/1.1 Transfer-Encoding: chunked vs Content-Length, ranh giới response với keep-alive.
- 093 (senior, single): TCP half-close (shutdown), half-open connection, SO_KEEPALIVE vs heartbeat lớp app.
- 094 (senior, multi: true Chọn 2): TCP_NODELAY vs TCP_CORK (Linux), sendfile, phải gọi uncork.
- 095 (mid, single): ICMP (echo/time exceeded/destination unreachable), traceroute qua TTL tăng dần, dấu "*".

Đáp án đúng rải đều vị trí (086→1, 087→2, 088→[0,2], 089→3, 090→1, 091→[0,2], 092→2, 093→0, 094→[0,3], 095→1); 3 câu `multi: true` (khoảng 1/4). Mỗi `explain` giải thích đúng và tại sao từng phương án sai, kết thúc bằng `> Senior tip:`.

Xác thực: `node --check js/data/quiz-osnet.js` → SYNTAX_OK; `node scripts/build-light-index.js` → OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4149-auto-quiz-osnet.md` → `check-owned: OK (js/data/quiz-osnet.js)`. Không git commit.
Reviewed-by: kilo (T4149R)
