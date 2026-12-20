# T4167R — Fact-check nội dung mới của T4167

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4167 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Đã fact-check sd-140 (webhook tin cậy) và sd-141 (distributed cron): kỹ thuật đúng (partition theo customer_id để giữ thứ tự, idempotency-key, HMAC, exponential backoff + jitter, dead letter queue, circuit breaker; distributed lock task_id, fencing token, leader election, min-heap theo run_at). Số liệu ước lượng đúng (10M sự kiện/ngày ≈ 116 TPS, peak 5.000 TPS; 5M task ≈ 58 TPS, peak 50.000 TPS; dung lượng lưu đúng). Không có lỗi markup, không có API/flag bịa, cơ chế không nói ngược. Chỉ chạy `node scripts/build-light-index.js` để sinh lại index-light.js sau khi thêm sd-140, sd-141. validate.js → OK, check-owned: OK.
