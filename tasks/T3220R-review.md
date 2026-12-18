# T3220R — Fact-check nội dung mới của T3220

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3220 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kỹ thuật trong nội dung mới (diff tại labs 006-011, 015-016, 055-056). Các lab đã được kiểm tra: Hikari pool cạn do transaction giữ kết nối khi gọi HTTP (006), Kafka rebalance do batch vượt max.poll.interval.ms (007), ThreadLocal MDC rò requestId/payload (008), retry storm khuếch đại tải 3 tầng (009), rolling update 502 do readiness/liveness probe (010), CFS throttling JVM trong container (011), deadlock PostgreSQL thứ tự khóa ngược (015), cache stampede Redis TTL (016), N+1 gọi API frontend (055), gọi trùng API trên mobile (056). Tất cả đúng kiến thức, không có API/flag bịa, số liệu vô căn cứ, cơ chế nói ngược, lỗi markup hay chữ nước ngoài lẫn vào.
