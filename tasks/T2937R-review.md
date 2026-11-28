# T2937R — Fact-check nội dung mới của T2937

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2937 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- **security-098**: Fixed technical error in Redis counter example. Original code showed non-atomic INCR + EXPIRE (two separate Redis calls) but claimed it was "in a pipeline/transaction". Corrected to use Lua atomic script (`DefaultRedisScript`) matching the correct pattern taught in security-092. This prevents key-stuck-without-TTL bugs and race conditions on TTL reset.
- All other new questions (security-077 through security-102) validated for technical accuracy against Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x standards. No other technical errors, markup issues, or foreign language mixing found.
- node scripts/validate.js passes for q-security.js (102 questions, 77 quiz). Other validation errors (q-frontend.js, lessons-concurrency.js, index-light.js) are in files outside this task's ownership.
