# T4788 — 10 câu trắc nghiệm (osnet) vào quiz-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-osnet.js`
After: T4547

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-osnet.js` (topic `osnet`; id `qz-osnet-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-osnet-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: TCP (handshake, TIME_WAIT, keep-alive, Nagle/TCP_NODELAY), TLS 1.3, HTTP/2 vs HTTP/3, DNS TTL và cache trong JVM, Linux cho backend (file descriptor, page cache, OOM killer, cgroups throttling, epoll, load average). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-osnet đã có.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Đã thêm 10 câu qz-osnet-106..115 vào `js/data/quiz-osnet.js`:
- 106 TCP keepalive mặc định 2h vs app heartbeat (mid)
- 107 TLS 1.3 HelloRetryRequest / 2 RTT (senior)
- 108 Forward secrecy TLS 1.3 vs TLS 1.2 RSA key transport (senior)
- 109 HTTP/3 vs HTTP/2: UDP bị chặn/fallback/user-space CPU (lead)
- 110 h2c vs h2 qua TLS, ALPN/prior knowledge (senior)
- 111 TTL/CNAME chain (multi Chọn 2, mid)
- 112 K8s ClusterIP vs headless DNS/JVM cache (lead)
- 113 page cache vs anon trong cgroup v2 (multi Chọn 2, senior)
- 114 -Xmx vs container limit, OOMKill 137 (senior)
- 115 cpu.weight vs cpu.max (lead)

Sau khi thêm, `js/data/quiz-osnet.js` có 113 câu `qz-osnet` (103 câu cũ + 10 câu mới, id 001..115 có các khoảng trống do dữ liệu cũ; không mục cũ bị mất).

Kiểm tra: `node --check js/data/quiz-osnet.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4788-auto-quiz-osnet.md` → `check-owned: OK`. Không commit, không sửa file khác.
Reviewed-by: opencode (T4788R)
