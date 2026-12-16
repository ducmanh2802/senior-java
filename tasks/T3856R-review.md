# T3856R — Fact-check nội dung mới của T3856

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3856 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review xong 2 bài học mới của T3856 trong js/data/lessons-microservices.js:
- lesson-microservices-049 (circuit breaker time-based + slow call + fallback): kỹ thuật đúng (Resilience4j slidingWindowType/slowCallRateThreshold/slowCallDurationThreshold, cửa sổ trượt theo thời gian, slow call rate, máy trạng thái CLOSED/OPEN/HALF_OPEN, execute(call, fallback)), sơ đồ flow hợp lệ.
- lesson-microservices-050 (saga đặt hàng 3 bước): kỹ thuật đúng (compensation ngược thứ tự, key idempotent sagaId:stepId, audit log transition/duration/success/error, timeout không compensate mù quáng, persist saga state), sơ đồ flow hợp lệ.
Không có lỗi kiến thức (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không ký tự nước ngoài lẫn vào.
validate.js: không lỗi trong file sở hữu. test-lessons.js: reference pass 7/7 (bài 049) và 6/6 (bài 050), starter biên dịch được và không pass hết. check-owned: OK.
Không sửa nội dung (theo quy định review chỉ sửa lỗi, không chỉnh văn phong/bố cục).