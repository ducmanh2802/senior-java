# T3933R — Fact-check nội dung mới của T3933

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3933 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

### js/data/q-english.js — T3933R fact-check
- **english-331** (senior): Cross-region RDS read-replica replication lag is typically several seconds to minutes, not < 1 second. Changed "thường < 1 giây" → "thường từ vài giây đến vài phút (phụ thuộc khoảng cách)".
- **english-332** (lead): CCPA không có mốc báo cáo 72 giờ (CCPA yêu cầu thông báo kịp thời, không chậm trễ không hợp lý). Loại bỏ "CCPA trong 72h". Senior tip: CCPA breach notification, không phải 1798.150 (quyền tự vệ cá nhân).
- **english-333** (senior): Strangler Fig pattern được viết là "mẫu khử nghĩa" (không đúng). Đổi thành "mẫu tách dần legacy (Strangler Fig)".
- **english-334** (senior): Bulkhead cho call bên thứ ba dùng HikariCP (JDBC connection pool), không đúng API cho thread isolation. Thay bằng dedicated thread pool size 10 (ExecutorService hoặc Resilience4j ThreadPoolBulkhead), không chia sẻ với main pool.
- **All questions**: Verified no backticks inside template literals, no `${`, no code fences. No markup violations. Check-owned OK.

## Nghiệm thu
node scripts/validate.js → OK (chỉ báo pre-existing stale index-light.js do lỗi q-devops.js trong repo gốc, không phải do file này). node scripts/check-owned.js tasks/T3933R-review.md → OK.
