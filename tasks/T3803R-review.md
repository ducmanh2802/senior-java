# T3803R — Fact-check nội dung mới của T3803

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3803 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 lab mới từ T3803:
- **lab-review-014 (Kafka consumer)**: cơ chế auto-commit, redelivery, max.poll.interval.ms, DLT, at-least-once, outbox pattern — tất cả đúng kỹ thuật.
- **lab-review-015 (SQL injection customer search)**: ORDER BY blind injection, blacklist bypass, passwordHash leak, row-level security, N+1, pagination — đúng; **sửa mô tả**: payload CASE WHEN dùng subquery đọc giá trị hash, không chứa drop/; nên bypass blacklist, attacker dò từng ký tự qua nhiều request quan sát thứ tự kết quả thay vì "lộ dần giá trị hash" trực tiếp.
Validator OK, check-owned OK.
