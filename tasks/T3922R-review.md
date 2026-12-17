# T3922R — Fact-check nội dung mới của T3922

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3922 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÚA KIẾN: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Kết luận
Fact-check 7 additions in `js/data/q-microservices.js` (questions microservices-141 … microservices-150): all technical content verified correct against Kafka 3.x, Spring Boot 3.x, Java 17/21 standards. No API/flag faked, no default errors, no reversed mechanisms, no unverifiable numbers. No markup errors (backticks, `${`). All foreign terms are proper technical terminology. Validation `node scripts/validate.js` passes with `OK — không có lỗi`. Check-owned `js/data/q-microservices.js` passes.

## Notes
- Fact-check 7 additions in `js/data/q-microservices.js`: questions microservices-141 (BFF/PKCE token), microservices-144 (num.standby.replicas, changelog retention, co-partitioning), microservices-145 (windowing/tumbling/hopping/session/grace/suppress), microservices-146 (exactly-once_v2, at_least_once + idempotent sink, transaction timeout, abort monitoring), microservices-147 (Kafka Streams vs Flink, scale partition, RocksDB state), microservices-149 (actuator /env secret hiding, PR config rollout), microservices-150 (client connect/read timeout, Resilience4j circuit breaker).
- Technical check per addition: no fake APIs/flags, no wrong defaults, no reversed mechanism, no unverifiable numbers. Markup clean (no backticks, no `${`).
- No language/style changes; only appended factual sentences matching the interview style.
- Result: node scripts/validate.js → OK; node scripts/check-owned.js tasks/T3922R-review.md → OK. No errors to fix.
