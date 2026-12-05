# T3208R — Fact-check nội dung mới của T3208

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3208 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- **design-092**: Sửa lỗi kỹ thuật về idempotency key trong notification system. Trước: `idempotency_key = appointment_id + channel + attempt` — việc thêm `attempt` làm key thay đổi mỗi lần retry, phá vỡ deduplication ở provider. Sau: `idempotency_key = appointment_id + channel` (ổn định qua retry), cột `attempts` đếm số lần thử riêng.
- Các câu hỏi mới còn lại (design-086, design-093, design-094, design-095, design-096, design-097, design-098, architecture-090) đã đúng kỹ thuật, không cần sửa.
