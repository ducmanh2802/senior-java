# T3083R — Fact-check nội dung mới của T3083

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3083 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Nội dung MỚI của T3083 = 2 bài học: `lesson-jvm-035` (thread dump ForkJoinPool/common pool starvation) và `lesson-jvm-036` (memory leak cache CompletableFuture). Đã sửa lỗi kỹ thuật + lỗi code (reference/test) để `node scripts/test-lessons.js` pass 7/7 cho cả hai bài.

lesson-jvm-035:
- `workerStateCounts`: parser chỉ đọc dòng `java.lang.Thread.State:` nhưng test đặt state ngay trên dòng header (`"name" RUNNABLE`) -> đếm ra 0. Đã viết lại để đọc state từ header (vẫn hỗ trợ dòng state).
- `blockingWorkerNames` / `scanningWorkerNames`: không lọc theo state RUNNABLE nên worker BLOCKED ở `Object.wait` bị tính nhầm là blocking. Đã thêm điều kiện RUNNABLE.
- `starvationRisk`: yêu cầu worker WAITING ở `ForkJoinPool.awaitWork` (đúng theo đề/explain).

lesson-jvm-036:
- reference `getBlocking`: `throw e.getCause()` (Throwable) gây lỗi biên dịch "unreported exception Throwable". Đổi thành `return getAsync(key).join();` (CompletionException là unchecked, test bắt được).
- Test `eq(1, c.cacheSize())`: `Integer` vs `Long` -> `Objects.equals` false. Đã làm `eq` so sánh số theo long.
- Test `maxConcurrentLoads`: `eq(2, c.loadRejected())` sai (chỉ 1 lần bị từ chối) -> sửa thành 1.
- reference `getAsync`: race — `whenComplete` (cập nhật cache) có thể chạy SAU khi `join()` trả về -> lần getBlocking thứ 2 load lại (loadSuccess=2). Đã viết lại: tạo `tracked` future, chỉ `complete` SAU khi đã `cache.put`/đếm; cancel `tracked` -> xoá pending + `source.cancel(true)`; deterministic.
- Body §1/§3: `stack` KHÔNG phải stack trace (là Treiber stack các callback/signaller); bỏ field "completion" bịa (COMPLETING/COMPLETED/CANCELLED) — trạng thái nằm trong `result`.
- Body §4: `buildAsync((key, executor) -> loader.apply(key))` sai (asyncLoad phải trả `CompletableFuture<V>`) -> bọc `CompletableFuture.supplyAsync(() -> loader.apply(key), executor)`.

Nghiệm thu:
- `node scripts/test-lessons.js lesson-jvm-035` -> 7/7; `lesson-jvm-036` -> 7/7.
- `node scripts/validate.js`: KHÔNG có lỗi ở `lessons-jvm.js`. Validate còn 2 lỗi ở `js/data/q-concurrency-jvm.js` (concurrency-109.refs url, concurrency-110.a inline code lồng `{ }`) — file của task khác đang sửa dở trong working tree, KHÔNG thuộc quyền sở hữu của T3083R nên không tự sửa (theo luật 3 AGENTS.md).
