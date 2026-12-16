# T3858 — 10 câu trắc nghiệm (osnet) vào quiz-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-osnet.js`
After: T3760

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-osnet.js` (topic `osnet`; id `qz-osnet-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-osnet-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: TCP (handshake, TIME_WAIT, keep-alive, Nagle/TCP_NODELAY), TLS 1.3, HTTP/2 vs HTTP/3, DNS TTL và cache trong JVM, Linux cho backend (file descriptor, page cache, OOM killer, cgroups throttling, epoll, load average). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-osnet đã có.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 10 câu trắc nghiệm mới (qz-osnet-051 đến qz-osnet-060):
- qz-osnet-051: TCP simultaneous open (cả hai bên active open cùng lúc) -> 1 connection duy nhất
- qz-osnet-052: TCP RTO (Jacobson/Karels), exponential backoff, tcp_retries2=15, TCP_USER_TIMEOUT
- qz-osnet-053 (multi): TLS 1.3 PSK modes - resumption PSK, external PSK, session ticket stateless, 0-RTT replay risk
- qz-osnet-054: HTTP/2 flow control - WINDOW_UPDATE, PROTOCOL_ERROR khi vượt window, RST_STREAM
- qz-osnet-055: io_uring vs epoll - SQ/CQ ring buffer, async file I/O, O_DIRECT không bắt buộc, IORING_REGISTER_FILES
- qz-osnet-056 (multi): JVM socket buffer tuning - SO_RCVBUF nhân 2, clamp rmem_max/wmem_max, tcp_rmem vẫn ảnh hưởng, auto-tuning tuân thủ setsockopt
- qz-osnet-057: QUIC connection migration - PATH_CHALLENGE/PATH_RESPONSE validation, CID rotation khác migration
- qz-osnet-058: cgroups v2 PSI - cpu.some avg10 phát hiện throttle sớm, cpu.full chỉ khi all task stall
- qz-osnet-059 (multi): BBRv2/v3 vs BBRv1/CUBIC - loss/ECN response, startup pacing_gain decay, không bắt buộc ECN, cwnd_gain thay đổi theo phase
- qz-osnet-060: TLS 1.3 key schedule - traffic secret -> HKDF-Expand-Label -> key/IV/HP key, key update, epoch riêng (early/handshake/application)
Tất cả validation pass: node --check, build-light-index, validate.js → OK.Reviewed-by: kilo (T3858R)
