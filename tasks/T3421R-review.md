# T3421R — Fact-check nội dung mới của T3421

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3421 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ 25 lab trong `js/data/labs-thread.js` (lab-thread-001 đến lab-thread-025). Không phát hiện lỗi kiến thức kỹ thuật:
- JDK 21 virtual thread pinning (`jdk.tracePinnedThreads=full`, `jdk.VirtualThreadPinned` JFR, `Thread.dump_to_file`, carrier thread behavior) — chính xác
- Thread starvation deadlock (fixed pool, CompletableFuture.get trên cùng pool, commonPool misuse) — phân biệt đúng với deadlock monitor
- DB connection pool (HikariCP ConcurrentBag/SynchronousQueue, REQUIRES_NEW giữ 2 connection, PostgreSQL row-lock deadlock) — đúng cơ chế
- Locking (ReentrantReadWriteLock non-fair writer starvation, synchronized contention, ThreadLocalMap stale entries) — đúng
- GC (G1 pause vs allocation rate) — đúng
- Spring async (@Scheduled pool size=1, InterruptedException swallowing) — đúng
- Logging (AsyncAppender defaults, synchronous appender blocking on disk full) — đúng

Validate: `node scripts/validate.js` → OK — không có lỗi.
