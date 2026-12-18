# T4012R — Fact-check nội dung mới của T4012

Status: DONE
Agent: opencode
Owns: `js/data/lessons-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4012 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 lỗi kỹ thuật trong 2 bài học mới:

**lesson-design-031 (CQRS + Event Sourcing):** Không có lỗi kiến thức. Code mẫu và bài tập chạy pass.

**lesson-design-032 (API Gateway + BFF):** Sửa 2 lỗi:
1. **CircuitBreaker HALF_OPEN bug**: `onFailure()` không chuyển ngay sang OPEN khi đang ở trạng thái HALF_OPEN. Đã sửa: `if (state == State.HALF_OPEN || failures >= failureThreshold) state = State.OPEN;` (áp dụng cho cả body code example và reference solution).
2. **WebBffHandler trả về counts thay vì arrays**: Prompt yêu cầu `{"orders":[...], "recommendations":[...]}`, nhưng reference trả về `{"orders":2, "recommendations":1}`. Đã sửa reference để serialize orders/recommendations thành JSON arrays. Cập nhật prompt và body code example cho nhất quán (bỏ `Json.toJson`, dùng String.format + Collectors.joining).

Tất cả test pass: `node scripts/test-lessons.js lesson-design-031` (4/4), `lesson-design-032` (5/5). `node scripts/validate.js` OK. `node scripts/check-owned.js tasks/T4012R-review.md` OK.
