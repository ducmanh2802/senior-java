# T3911R — Fact-check nội dung mới của T3911

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3911 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 5 đoạn mới trong `js/data/q-microservices.js` (microservices-131, -132, -133, -134, -139). Không thêm/xoá câu hay field; chỉ sửa trong đoạn mới.

- `microservices-131`: không có lỗi kiến thức. `ObservationRegistry` + `ContextPropagatingExecutor`, giới hạn độ dài baggage, native image không chạy Java agent đều đúng.
- `microservices-132`: sửa typo tên metric `resilence4j.circuitbreaker.state` → `resilience4j.circuitbreaker.state` (sai chính tả tên thư viện/metric).
- `microservices-133`: không có lỗi kiến thức.
- `microservices-134`: sửa cơ chế — "head-based 5% ... kết hợp tail-based giữ 100% lỗi" là mâu thuẫn (head sampling 5% đã bỏ 95% trace nên tail không thể giữ 100% lỗi). Đổi thành: tail-based ở Collector giữ 100% lỗi và latency > 2s; head-based 5% chỉ cho traffic không cần giữ trace.
- `microservices-139`: không có lỗi; khớp nội dung HEAD (CA 24h, renew 50% TTL, CA down thì dùng cert cũ đến hết hạn).

Kết quả: `node --check` OK; `node scripts/validate.js` → "OK — không có lỗi."; `node scripts/check-owned.js tasks/T3911R-review.md` → "check-owned: OK".
