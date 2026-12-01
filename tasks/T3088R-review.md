# T3088R — Fact-check nội dung mới của T3088

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3088 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu MỚI của T3088 (banking-131, banking-132, banking-133). Nội dung kỹ thuật nhìn chung ĐÚNG:
- banking-131 (lãi actual/365 fixed, accrue vs capitalise, làm tròn HALF_UP, phân bổ phần dư, năm nhuận chia 365): số liệu ví dụ khớp (100.000.000×0,06/365=16.438,36→16.438; ×365=5.999.870; dư 130). Không có lỗi.
- banking-132 (cut-off, value date T/T+1, business calendar, UTC, múi giờ): ví dụ 16:00 ICT = 09:00 UTC, 10:00 UTC = 17:00 ICT đều đúng. Không có lỗi.
- banking-133 (middleware/ESB, timeout, circuit breaker, bulkhead, rate limit, idempotency, reconciliation): config Resilience4j (failureRateThreshold, waitDurationInOpenState, slidingWindowSize, TimeLimiterConfig.timeoutDuration) đúng API; ISO 8583/T24/429/202/503 đúng.

Lỗi đã sửa:
- banking-133: "Conn pool ... (HikariCP max pool size)" → "(max pool size của middleware/ESB)". HikariCP là connection pool cho JDBC/database, không phải pool kết nối tới core banking (ISO 8583/SOAP/MQ) — đây là misreference thư viện, đã sửa tối thiểu, không thêm nội dung.

Không sửa nội dung đã có ở HEAD, không thêm/xoá mục. `node --check js/data/q-banking.js` OK; `node scripts/validate.js` không báo lỗi nào cho q-banking.js (banking 133 câu hỏi hợp lệ).

LƯU Ý: validate.js hiện còn LỖI ở các file KHÁC do task khác đang làm dở (q-java.js lỗi cú pháp, q-concurrency-jvm.js refs/inline-code, bugs.js related core-012/013) — KHÔNG thuộc quyền sở hữu của task này (chỉ sở hữu js/data/q-banking.js) nên theo luật 3 của AGENTS.md tôi không sửa.
