# T3394R — Fact-check nội dung mới của T3394

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3394 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ nội dung MỚI của T3394 trong `js/data/lessons-jvm.js` (lesson-jvm-037, lesson-jvm-038) và sửa trực tiếp các lỗi kỹ thuật sau (không thêm/xoá bài hay mục, không sửa nội dung đã có ở HEAD):

**lesson-jvm-037:**
1. Carrier pool: không phải `ForkJoinPool.commonPool()`. Scheduler của virtual thread là một `ForkJoinPool` riêng (FIFO), parallelism mặc định = `availableProcessors()` (không phải −1), carrier mang tên `ForkJoinPool-1-worker-*`, có compensation carrier tối đa `jdk.virtualThreadScheduler.maxPoolSize`. Sửa ở mục tiêu, tóm tắt, mục 1, 4, 6, 7, 8, 10, bài tập và câu kiểm tra 1.
2. Định dạng dump thật: `jstack`/`Thread.print` chỉ liệt kê carrier kèm "Carrying virtual thread #N"; `jcmd Thread.dump_to_file` mới liệt kê virtual thread (đánh dấu bằng từ khoá `virtual`, tên mặc định rỗng); `VirtualThread[#123]` là dạng `Thread.toString()`. Token `PARKING` không phải `Thread.State` thật (thật là `WAITING`/`TIMED_WAITING`) — ghi rõ đây chỉ là token của định dạng rút gọn trong bài tập.
3. Pinning theo phiên bản: `synchronized`/`Object.wait()` chỉ gây pinning trên Java 21-23; từ Java 24 (JEP 491) không còn pinning, chỉ còn native/foreign frame và class initialization. Bỏ khẳng định sai "carrier chia time-slice" (scheduler không preempt giữa các virtual thread trên cùng carrier). Áp dụng cho mục 2, 3, 6, 7, 8, 9, 10 và câu kiểm tra 2-4 (kể cả việc cũ liệt kê `Object.wait()` là blocking bình thường trên mọi bản).
4. StructuredTaskScope: là API **preview** từ Java 21 (JEP 453, cần `--enable-preview`, API đổi giữa các bản 22-25); tự shutdown các con khác chỉ đúng với policy `ShutdownOnFailure`; exception ở Java 21 đi qua `join().throwIfFailed()` dưới dạng `ExecutionException` (cause là lỗi gốc) chứ không phải cơ chế "getCause() chain" chung chung.
5. Metric/JFR: bỏ `ForkJoinPool.getQueuedTaskCount()`/`getRunningThreadCount()` (đo common pool, không phải scheduler của virtual thread) và event bịa `jdk.VirtualThreadStarted`; `jdk.VirtualThreadPinned` là event theo từng episode bị block khi pinned (kèm duration/pinnedReason) chứ không phải gauge đếm số pinned hiện tại; event đúng là `jdk.VirtualThreadStart`/`VirtualThreadEnd` (mặc định tắt).
6. Bài tập: ghi rõ định dạng dump là rút gọn riêng cho bài tập (không phải dump thật); bổ sung marker `socketRead0`/`socketWrite0`/"(Native Method)" vào đặc tả `pinnedVirtualThreadNames` cho khớp test/reference (bản cũ chỉ ghi `native` chữ thường nên làm đúng đặc tả vẫn fail test native).

**lesson-jvm-038:**
1. Cơ chế ThreadLocalMap: key là **weak reference** tới ThreadLocal instance, value là strong reference (bản cũ chỉ nói "key = ThreadLocal instance"). Hệ quả: entry có key bị GC thành null chỉ thành stale và bị expunge ở lần get/set/remove/rehash tiếp theo hoặc khi thread chết — sửa lại toàn bộ các đoạn "key leak" (mục 1, 3, 8, câu kiểm tra 3) cho đúng.
2. `GC.class_histogram` chỉ cho số instance và **shallow bytes**, không phải retained size; retained size phải tính từ heap dump/MAT. Sửa ở mục 4, ví dụ đời thực (mục 6), trả lời mẫu (mục 7) và câu kiểm tra 4.
3. Cách 2 (WeakReference cho value): code cũ không biên dịch được (nhồi `WeakReference` vào `ThreadLocal<T>`) và sai về ngữ nghĩa (value có thể bị GC mất bất kỳ lúc nào, entry vẫn ở lại nếu không `remove()`). Thay bằng đoạn delegate biên dịch được + giải thích đúng giới hạn; sửa luôn mục tiêu, tóm tắt, mục 7, 8, 9 và câu kiểm tra 3.
4. Cách 3 (ThreadFactory): ThreadFactory không dọn được giữa các task vì worker loop chạy task liên tiếp trên cùng thread; bản cũ còn gọi class package-private `ThreadLocal.ThreadLocalMap` và hàm không tồn tại `getThreadLocalsMap(...)`. Thay bằng dọn dẹp sau từng task qua `finally`/`afterExecute`; sửa luôn mục 9 và câu hỏi kiểm tra 3. Thêm cảnh báo reflection vào `Thread.threadLocals` cần `--add-opens java.base/java.lang=ALL-UNNAMED` trên Java 17+.
5. StructuredTaskScope là preview từ Java 21 (cần `--enable-preview`) và chính nó không tự xoá ThreadLocal — ThreadLocal mất vì virtual thread chết cùng task.
6. Bài tập ThreadLocal: cơ chế reflection đo retained size **không chạy được trên JDK 17+** (đã kiểm chứng thực nghiệm: `setAccessible(true)` ném `InaccessibleObjectException`) nên reference cũ luôn trả 0/-1 và test pass rỗng. Thay bằng `CountingThreadLocal` đếm set/remove (vẫn mô phỏng đúng bản chất leak), siết assertion của test leaky từ `>= 0` thành `>= 1_000_000`, sửa prompt/starter/reference/hints/explain tương ứng; reference nay pass thật 3/3.
7. Câu kiểm tra "cách nào KHÔNG phải giải pháp chuẩn" bản cũ có tới 3 phương án cùng đúng (WeakReference value, tạo ThreadLocal mới mỗi request, ThreadFactory clear); sửa các phương án để chỉ còn một đáp án đúng.
8. Sửa snippet ở mục 9 dùng `ThreadLocal.set(val)`/`ThreadLocal.remove()` như static call (không biên dịch được) thành `CTX.set(...)`/`CTX.remove()`.

**Kiểm chứng đã chạy:**
- `node scripts/test-lessons.js lesson-jvm-037` → PASS 8/8, `Lesson exercises OK: 1/1`.
- `node scripts/test-lessons.js lesson-jvm-038` → PASS 3/3, `Lesson exercises OK: 1/1` (kèm assertion retained ≥ 1MB thật, không còn pass rỗng).
- `node --check js/data/lessons-jvm.js` → OK.
- `node scripts/validate.js`: lần chạy đầu phiên in `OK — không có lỗi.` Lần chạy cuối có đúng 1 lỗi duy nhất là `q-kotlin.js: kotlin-064` (inline code chứa `{ }` lồng nhau) — đây là nội dung mới chưa commit của agent sở hữu `q-kotlin.js` trong cùng worktree (ngoài quyền sở hữu của T3394R, không tự sửa theo AGENTS.md mục 2.3); **không có lỗi nào thuộc `lessons-jvm.js`**. Cần integrator chạy lại `node scripts/validate.js` sau khi agent sở hữu `q-kotlin.js` sửa xong; lưu ý khi đó có thể cần chạy lại `node scripts/build-related-index.js` và `node scripts/build-search-index.js` vì các index đang cũ do nhiều file dữ liệu chưa commit của các agent khác.
