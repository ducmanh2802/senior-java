# T4723R — Fact-check nội dung mới của T4723

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4723 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 lab mới (lab-thread-099, lab-thread-100) trong `js/data/labs-thread.js`, chỉ sửa lỗi kỹ thuật/nhất quán (không đổi văn phong, bố cục):

- **lab-thread-099**:
  - Title và scenario ghi request **BLOCKED** tại `Semaphore.acquire()`, nhưng `Semaphore.acquire()` park thread → trạng thái đúng là **WAITING (parking)** (artifact và phần answer đã ghi WAITING). Sửa title/scenario thành WAITING (parking).
  - jstack bịa frame `java.util.concurrent.Semaphore$NonfairSync.acquireSharedInterruptibly(Semaphore.java:249)` và `Semaphore.acquire(Semaphore.java:1725)` (Semaphore.java JDK 21 chỉ ~720 dòng; `acquireSharedInterruptibly` nằm ở `AbstractQueuedSynchronizer`). Thay bằng frame AQS `acquire` / `acquireSharedInterruptibly` và số dòng đúng theo JDK 21 (`LockSupport.park:367`, AQS `acquire:788`, AQS `acquireSharedInterruptibly:1133`, `Semaphore.acquire:318`).
  - Code mẫu "phiên bản lỗi" không có dòng `semaphore.release()` nào dù scenario/answer nói release ở cuối phương thức ngoài `finally`; thêm `semaphore.release()` sau khối `try` để khớp mô tả.
  - Sửa lỗi gõ "dừa đoán" → "suy ra".
  - `ServiceUnavailableException` không phải API chuẩn của Spring; đổi thành `ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, ...)`.
  - Ví dụ try-with-resource cũ gọi `release()` ngay cả khi `acquire()` ném `InterruptedException` (tăng permit vượt 10); đưa `acquire()` ra trước, dùng `semaphore::release` làm `AutoCloseable`.
- **lab-thread-100**:
  - Scenario dẫn `SchedulerConfig` nhưng code cấu hình trong đáp án là `AsyncConfig`; sửa scenario thành `AsyncConfig`.
  - jstack dòng `task-executor-1` ghi `nid=0x5e` (hex) trong khi dump Linux dùng `nid` thập phân (các dòng khác `nid=5021/5022`); sửa thành `nid=94`.
  - Metric bịa `taskExecutor active/queue/rejected`; thay bằng metric Spring Boot Actuator thực tế (`executor.active`, `executor.pool.size`, `executor.queued`, `executor.queue.remaining`, `executor.pool.max`) và cập nhật câu dẫn/rubric/phòng ngừa cho nhất quán (CallerRunsPolicy không ném RejectedExecutionException nên không có reject count).

Đã chạy lại `node scripts/build-light-index.js` (do đổi title lab nên index-light.js cũ), `node --check js/data/labs-thread.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T4723R-review.md` → `check-owned: OK`. Không commit.
