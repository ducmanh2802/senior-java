# T3450 — 10 câu trắc nghiệm (osnet) vào quiz-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-osnet.js`
After: T3382

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-osnet.js` (topic `osnet`; id `qz-osnet-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-osnet-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: TCP (handshake, TIME_WAIT, keep-alive, Nagle/TCP_NODELAY), TLS 1.3, HTTP/2 vs HTTP/3, DNS TTL và cache trong JVM, Linux cho backend (file descriptor, page cache, OOM killer, cgroups throttling, epoll, load average). Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-osnet đã có.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Đã thêm 10 câu hỏi qz-osnet-031 đến qz-osnet-040:
- qz-osnet-031: TCP keepalive vs application idle timeout (tầng kernel vs tầng ứng dụng)
- qz-osnet-032: TLS 1.3 cipher suite design (chỉ 5 AEAD, loại bỏ RSA key exchange, CBC, RC4...)
- qz-osnet-033: HTTP/2 stream prioritization (priority tree là hint, exclusive flag)
- qz-osnet-034: JVM DNS resolve - dùng FQDN tránh search domain
- qz-osnet-035: cgroups v2 memory.high (soft limit throttle) vs memory.max (hard limit OOMKill)
- qz-osnet-036: epoll ET không báo event khi mạng đứt im lặng, cần EPOLLRDHUP + heartbeat
- qz-osnet-037: TCP BBR model-based vs CUBIC loss-based (không dùng loss, ước lượng BDP)
- qz-osnet-038: File descriptor passing qua Unix Domain Socket + SCM_RIGHTS
- qz-osnet-039: Linux page cache writeback (dirty_background_ratio, dirty_ratio, dirty_expire_centisecs)
- qz-osnet-040: SO_REUSEPORT kernel load balancing, hash collision/flow skew, SO_REUSEPORT_LB eBPF

Trong đó 3 câu multi-select: qz-osnet-033, qz-osnet-037, qz-osnet-040.Reviewed-by: kilo (T3450R)
