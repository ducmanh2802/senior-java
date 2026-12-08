# T3382R — Fact-check nội dung mới của T3382

Status: DONE
Agent: opencode
Owns: `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3382 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu hỏi mới (qz-osnet-021 đến qz-osnet-030):
- qz-osnet-021: SYN flood & SYN cookies — đúng kỹ thuật
- qz-osnet-022: Server-side close, TIME_WAIT, SO_REUSEADDR vs SO_REUSEPORT — đúng
- qz-osnet-023: TLS 1.3 0-RTT replay attack & mitigation — đúng
- qz-osnet-024: HTTP/3 QUIC Connection ID migration — đúng
- qz-osnet-025: Negative DNS cache riêng (networkaddress.cache.negative.ttl) — đúng
- qz-osnet-026: epoll ET vs LT, thundering herd, EPOLLEXCLUSIVE — đúng
- qz-osnet-027: cgroups v2 memory.high (soft/throttle) vs memory.max (hard/OOMKill) — đúng
- qz-osnet-028: Zero-copy sendfile, FileChannel.transferTo fallback, Kafka flush interval — đúng
- qz-osnet-029: Container load average đọc từ host, CPU quota — đúng
- qz-osnet-030: Nginx proxy_read_timeout vs keepalive_timeout — đúng

Không phát hiện lỗi kiến thức, markup, hay schema. Chạy `node scripts/validate.js` → OK. Chạy `node scripts/build-light-index.js` → OK.
