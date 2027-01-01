# T4777R — Fact-check nội dung mới của T4777

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4777 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- 2027-01-01 — review xong 2 bài học mới của T4777: `lesson-microservices-056` (circuit breaker) và `lesson-microservices-057` (saga orchestration). Không đổi nội dung đã có ở HEAD, không thêm/xoá bài.
- `lesson-microservices-056`:
  - Sửa lỗi cấu trúc bài tập: starter và reference từng có `public class Main`, nên `App.code.assemble` bỏ harness `Main` ẩn (trùng tên) → bài không chạy code của học sinh. Giờ starter/reference chia sẻ `interface Clock` + `FakeClock` và chỉ có `CircuitBreaker` (skeleton / implementation); harness là `Main` duy nhất.
  - Sửa ngưỡng: "vượt ngưỡng" → "đạt hoặc vượt ngưỡng" (body + trả lời mẫu), khớp semantics `>= 5` lỗi trong code/harness.
  - `node scripts/test-lessons.js lesson-microservices-056` → 7/7 pass.
- `lesson-microservices-057`:
  - Sửa lỗi cấu trúc tương tự: starter/reference có `public class Main` → bỏ, giờ chỉ có `OrderSaga` (skeleton / implementation); harness là `Main` duy nhất.
  - API: harness assert `compensateCount()` nhưng prompt không nêu → thêm vào prompt ("..., isCompensated() và compensateCount() ...") và vào skeleton.
  - Thêm guard idempotency trong reference: `if (compensated) return "COMPENSATED";` (retry sau compensation không compensate lại).
  - Đổi tên test "case3 idempotent" → "case3 compensation count" vì harness không gọi `execute()` 2 lần.
  - `node scripts/test-lessons.js lesson-microservices-057` → 5/5 pass.
- `node scripts/test-lessons.js` (full) → 901/901 (796 bài, 899 từ cache).
- `node scripts/check-owned.js tasks/T4777R-review.md` → OK.
- `node scripts/validate.js` → OK — không có lỗi.
