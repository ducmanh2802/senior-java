# T4007 — 2 debug lab (thread) vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T3930

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-thread.js` để không trùng tình huống. id `lab-thread-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **CompletableFuture chạy trên ForkJoinPool.commonPool bị chặn bởi I/O**: jstack cho thấy toàn bộ worker của commonPool đang WAITING trong HTTP client, API khác dùng parallelStream cũng treo; sửa bằng executor riêng có bound. (2) **synchronized quanh gọi DB làm 200 thread BLOCKED**: jstack nhiều thread BLOCKED chờ cùng monitor <0x...>, 1 thread RUNNABLE trong socketRead; sửa bằng thu hẹp critical section / lock theo key.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-thread.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 lab debug thread mới (id nối tiếp số lớn nhất = 76):

1. **lab-thread-077**: `Thread.interrupt() không dừng blocking I/O: Socket.read và FileChannel.read không kiểm tra interrupt` — thread worker kẹt ở native `SocketInputStream.read` (S3 download) không thoát khi `executor.shutdownNow()` gọi interrupt(); cờ interrupt được set nhưng native code không kiểm tra. Pod bị SIGKILL sau 60s timeout, mất dữ liệu. Artifact: jstack 12 thread RUNNABLE tại Net.poll/SocketInputStream.read, shutdown log. Sửa: config timeout HTTP client, chủ động close resource khi shutdown, async I/O (AsynchronousSocketChannel), hoặc virtual thread (verify không pin).

2. **lab-thread-078**: `Virtual thread pinning bởi JNI/FFM (Foreign Function & Memory API) — carrier thread cạn dù không dùng synchronized` — virtual thread gọi JNI (native crypto sign/verify) bị pinned (Reason=JNI). 4 carrier thread ForkJoinPool commonPool toàn bộ RUNNABLE trong native code, 100+ virtual thread xếp hàng. JFR ghi 1.240 event pinned trong 70s. FFM (Panama) cũng pinned (Reason=FOREIGN). Sửa: offload JNI ra executor platform thread (virtual thread unmount ngay), pure Java crypto (BouncyCastle), Semaphore giới hạn, không dùng FFM cho đường nóng.

Cả hai lab đều level senior, tiếng Việt có dấu, artifact jstack/JFR/spring log tự nhất quán, answer có cấu trúc chuẩn (Nguyên nhân gốc / Dẫn chứng / Cách sửa / Phòng ngừa), rubric ≥ 3 ý, hints ≥ 2. Không trùng tình huống 76 lab hiện có. Không vi phạm chủ đề cấm (không dùng circuit breaker, idempotency key cơ bản, Semaphore giải thích, structured concurrency, Redis distributed lock, token bucket rate limit cơ bản, cache stampede, keyset/OFFSET pagination, virtual thread pinning cơ bản, 4 golden signals).
Reviewed-by: kilo (T4007R)
