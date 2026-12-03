# T3343R — Fact-check nội dung mới của T3343

Status: DONE
Agent: opencode
Owns: `js/data/q-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3343 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu hỏi osnet-001 đến osnet-009, osnet-010. Kiểm tra kỹ thuật:
- osnet-001: TCP 3-way handshake, accept queue vs SYN queue, somaxconn/accept-count — đúng.
- osnet-002: TIME_WAIT, ephemeral port exhaustion, tcp_tw_reuse vs tcp_tw_recycle (removed kernel 4.12) — đúng.
- osnet-003: idle timeout mismatch LB/server/pool, pool idle < LB idle, validateAfterInactivity — đúng.
- osnet-004: FIN vs RST, half-open, TCP keepalive default 7200s, pool validate-on-borrow — đúng.
- osnet-005: Nagle + delayed ACK ~40ms, TCP_NODELAY, tcpdump xác nhận — đúng.
- osnet-006: BDP, window/buffer, window scaling, HTTP/2 multiplexing — đúng.
- osnet-007: MTU/MSS, tunnel overhead, PMTUD black hole, ping DF, MSS clamp — đúng.
- osnet-008: connect/read/pool acquire timeout, HikariCP connectionTimeout, statement timeout — đúng.
- osnet-009: EMFILE vs ENFILE, fd limit ulimit/LimitNOFILE, container PID 1 limits — đúng.
- osnet-010: L4 vs L7 LB, gRPC/HTTP2 multiplexing sticky connection, headless Service, Istio — đúng.
Không có lỗi kỹ thuật, không lỗi markup (không backtick, không ${}, {{code}} đúng chuẩn), tiếng Việt thuần túy. Chạy validate.js → OK (các lỗi báo ra thuộc file lessons khác, không phải q-osnet.js). Đã chạy build-light-index.js và build-related-index.js.
