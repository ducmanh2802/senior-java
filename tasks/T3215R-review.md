# T3215R — Fact-check nội dung mới của T3215

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3215 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã fact-check toàn bộ nội dung MỚI của `lesson-microservices-033` (bucket-based sliding window & slow-call rate) theo chuẩn Java 17 / Spring Boot 3.x / Resilience4j / PostgreSQL 15 / Kafka 3.x:
- Tên config Resilience4j đều đúng và có thật: `slidingWindowType=TIME_BASED`, `slidingWindowSize` (giây), `failureRateThreshold`, `slowCallRateThreshold`, `slowCallDurationThreshold`, `minimumNumberOfCalls`, `waitDurationInOpenState`, `permittedNumberOfCallsInHalfOpenState`.
- Cơ chế bucket ring buffer `(now/1000) % windowSeconds`, reset-khi-xoay-vòng, `aggregateWindow` lọc theo `second` — nhất quán, đúng cách Resilience4j/Hystrix làm.
- Slow-call rate (bắt downstream "sống nhưng chậm": GC pause, pool cạn, lock contention, slow query) chính xác; đánh giá song song với failure rate, bất kỳ ngưỡng nào vượt → OPEN.
- Lý do `minimumCalls` (tránh mở oan khi traffic thấp) đúng.
- Không bịa API, không nói ngược cơ chế, không số liệu vô căn cứ, không lẫn chữ nước ngoài; markup `{{...}}`/`~~~` hợp lệ.

Nghiệm thu:
- `node --check js/data/lessons-microservices.js` → OK.
- `node scripts/test-lessons.js lesson-microservices-033` → reference PASS 9/9, starter biên dịch được và không pass hết (OK 1/1).
- `node scripts/validate.js`: file của tôi KHÔNG có lỗi. Validate tổng thể còn LỖI có sẵn từ file KHÔNG thuộc task này (`js/data/lessons-nextjs.js` đang untracked, track frontend) — theo luật 3 không tự sửa. Xác nhận baseline `bash scripts/verify-staged.sh HEAD` → OK, tức lỗi không do T3215R gây ra.

Không sửa nội dung nào (không có lỗi để sửa).
