# T3464R — Fact-check nội dung mới của T3464

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3464 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 2 new labs in labs-thread.js:
- lab-thread-061: parallelStream starvation on ForkJoinPool.commonPool (I/O blocking HTTP calls). Technical details correct: commonPool parallelism = CPU-1, unbounded queue doesn't throw RejectedExecutionException, health check using CompletableFuture.supplyAsync() also starved. Fix: separate ThreadPoolExecutor for I/O with bounded queue.
- lab-thread-062: Cross-resource deadlock (JVM monitor + DB row lock). Technical details correct: @Transactional opens transaction before method body, jstack only shows monitor deadlock, pg_stat_activity shows DB lock wait_event=Lock/tuple, must combine both to see full cycle. Fix: don't hold synchronized across @Transactional; use DB lock as single source of truth for multi-pod.

Both labs: schema valid, markup valid ({{inline}}, ~~~java, ### headings, > Senior tip), no foreign characters, answer lengths 3800/4604 chars (within 3000-5000 range). No technical errors found — no changes needed.

Pre-existing warnings in validate.js for index-light.js, related-index.js, search-index.js are unrelated to this task (owned by integrator).
