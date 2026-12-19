# T4087R — Fact-check nội dung mới của T4087

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4087 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 2 lab mới (lab-thread-081, lab-thread-082):
- lab-thread-081: commonPool parallelism = 4 vCPU − 1 = 3 worker, lambda blocking HTTP đọc socket trực tiếp trên worker → RUNNABLE tại Net.poll, Tomcat thread WAITING tại awaitQuiescence ← doJoin (parallelStream…toList()), sửa bằng bỏ parallelStream cho I/O / executor riêng có orTimeout / virtual thread — đúng.
- lab-thread-082: deadlock trộn ReentrantLock (tài khoản) + synchronized (RateLimitCache), thứ tự khóa ngược nhau giữa transfer/refund, lock id giữ/chờ đối xứng, HotSpot detector in Found one Java-level deadlock — đúng. Sửa: thứ tự khóa cố định, tryLock(timeout), tránh trộn hai loại khóa — đúng.
- Cú pháp JS OK (node --check), không backtick/`${` trong template literal, bảng markup 5 cột nhất quán.
- node scripts/validate.js → OK; node scripts/check-owned.js → OK.
