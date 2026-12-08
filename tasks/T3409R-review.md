# T3409R — Fact-check nội dung mới của T3409

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3409 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T3409 trong `js/data/labs-thread.js`: lab-thread-053 (parallelStream nghẽn ForkJoinPool.commonPool) và lab-thread-054 (ReentrantLock + tryLock timeout, chuyển tiền hai chiều).

Không tìm thấy lỗi kiến thức, cần sửa theo từng id: không có lỗi.
- lab-thread-053: cơ chế đúng — commonPool parallelism = cores − 1, parallelStream chạy trên commonPool, worker bị block I/O (Net.poll/SMTP/HTTP) cạn pool, caller thread (http-nio-8080-exec-*) park ở ForkJoinPool.managedBlock, CPU thấp vì chờ I/O không quay vòng. Phát hiện/đề xuất sửa (executor riêng, timeout, backpressure, outbox, circuit breaker) đúng.
- lab-thread-054: tryLock(timeout) → TIMED_WAITING, trả về false sau timeout, không có Found one Java-level deadlock vì timeout phá chu trình chờ; địa chỉ lock trong dump nhất quán với lab-thread-001 (W1002=0x...d0a0, W2077=0x...d8f8). Sửa gốc lock theo thứ tự id (min/max) + xử lý PENDING/outbox/idempotency đúng.
- Markup: không có backtick/`${` trong đáp án (dùng {{code}}), artifact dùng `{ }` thoải mái (được phép), level/tags/id đúng schema, artifacts ≥ 200 ký tự, hints ≥ 2, rubric ≥ 3.

`node --check js/data/labs-thread.js` → SYNTAX_OK. `node scripts/validate.js` không báo lỗi nào cho labs-thread.js (thread 54 lab đã được tính). Các LỖI còn lại của validate (q-system-design.js, q-sql.js, quiz.js, lessons-*, projects.js, path.js, index-light…) nằm trong file sở hữu của task khác/integrator, đã có trước ở HEAD — không sửa theo quy tắc chỉ sửa file sở hữu và không sửa nội dung đã có ở HEAD.
