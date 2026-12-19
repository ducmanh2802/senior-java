# T4063 — 10 câu trắc nghiệm (osnet) vào quiz-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-osnet.js`
After: T3984

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-osnet.js` (topic `osnet`; id `qz-osnet-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-osnet-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: TCP (handshake, TIME_WAIT, keep-alive, Nagle/TCP_NODELAY), TLS 1.3, HTTP/2 vs HTTP/3, DNS TTL và cache trong JVM, Linux cho backend (file descriptor, page cache, OOM killer, cgroups throttling, epoll, load average). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-osnet đã có.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 10 câu trắc nghiệm: qz-osnet-076 đến qz-osnet-085.
Chủ đề mới chưa có trong file:
- 076: TCP Fast Open (TFO) cookie expiry & fallback handling
- 077: HTTP/3 QUIC flow control (MAX_DATA/MAX_STREAM_DATA) vs HTTP/2
- 078: cgroups v2 IO controller (io.max, dbytes throttle metric)
- 079: conntrack table exhaustion (nf_conntrack_max, timeout tuning)
- 080: TCP socket buffer tuning (tcp_rmem/tcp_wmem max vs BDP)
- 081: TLS 1.3 Key Update (unidirectional/bidirectional) & Post-Handshake Client Auth
- 082: HTTP/2 flow control credit calculation (SETTINGS_INITIAL_WINDOW_SIZE)
- 083: Netty EpollEventLoopGroup worker thread count default (1 thread) vs CPU cores
- 084: DNS over HTTPS (DoH) bypass system resolver, JVM cache/proxy impact
- 085: Certificate Transparency (CT) logs, SCT delivery methods, không thay thế OCSP

3 câu multi-select (077, 081, 085). Đáp án đúng rải đều vị trí (0, 1, 2, 3). Validate OK.
Reviewed-by: kilo (T4063R)
