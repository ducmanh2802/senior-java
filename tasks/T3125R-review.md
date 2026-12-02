# T3125R — Fact-check nội dung mới của T3125

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3125 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 lab mới (lab-thread-051, lab-thread-052):

**lab-thread-051 (ThreadLocal leak):**
- Scenario: "GC log JDK 17" → "GC log JDK 21" (khớp artifact `java.base@21.0.4`)
- GC log stack trace: `RequestIdFilter.java:28` → `RequestIdFilter.java:13` (khớp dòng `set()` trong code artifact)
- RequestIdFilter.java: `javax.servlet.*` → `jakarta.servlet.*` (Spring Boot 3.x yêu cầu Jakarta EE 9+)
- Answer: đồng bộ line number 13

**lab-thread-052 (InterruptedException swallowed):**
- Scenario: "Spring Boot 3.4" → "Spring Boot 3.2" (phiên bản ổn định hiện tại)
- Scenario: làm rõ trình tự shutdown: `shutdown()` → `awaitTermination()` → hết hạn thì `shutdownNow()` interrupt worker
- JStack artifact: `PaymentRetryWorker.java:45` → `PaymentRetryWorker.java:14` (khớp dòng `Thread.sleep` trong code artifact)
- Hints: cập nhật line number 14, làm rõ shutdownNow() chỉ gọi sau khi awaitTermination hết hạn
- PaymentRetryWorker.java: thêm khai báo `Logger log = LoggerFactory.getLogger(...)` (code thiếu logger)
- Answer: đồng bộ line number 14, làm rõ trình tự shutdown
