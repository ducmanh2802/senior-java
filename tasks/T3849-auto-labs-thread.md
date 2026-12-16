# T3849 — 2 debug lab (thread) vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T3809

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-thread.js` để không trùng tình huống. id `lab-thread-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Scheduled job trễ dần và dồn việc**: @Scheduled(fixedRate = 60000) nhưng job mất 90s, TaskScheduler mặc định 1 thread nên các lần chạy nối tiếp và trễ dần, job khác cùng scheduler bị chặn (thread dump chỉ thấy scheduling-1 bận); sửa pool size, fixedDelay, ShedLock khi nhiều instance. (2) **Log ghi đồng bộ làm chậm request**: jstack nhiều thread http-nio BLOCKED tại ch.qos.logback.core.OutputStreamAppender chờ cùng lock; sửa AsyncAppender, giảm log.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 2 lab thread senior vào js/data/labs-thread.js (id lab-thread-071, lab-thread-072), nối tiếp số lớn nhất (lab-thread-070).

Chủ đề đã giao (Scheduled job trễ dần, Log đồng bộ) đã có trong file (lab-thread-055 @Scheduled fixedRate, lab-thread-057 Logback OutputStreamAppender) nên chọn góc chưa có theo chỉ thị mục 12/25 của task:

- lab-thread-071: 'Batch job treo mãi vì CyclicBarrier: một worker lỗi không đến barrier, hai worker khác chờ await() vĩnh viễn' — CyclicBarrier(3) cần 3 parties, worker-2 lỗi DB timeout trước khi gọi await() → chỉ 2 party chờ mãi, Found 0 deadlock (không có vòng chờ). Sửa: await(timeout), bắt TimeoutException/BrokenBarrierException, CompletableFuture.allOf thay thế.
- lab-thread-072: 'ThreadPoolExecutor CallerRunsPolicy: pool đầy, Tomcat thread tự chạy task chặn, health check treo' — CallerRunsPolicy chạy task trên caller thread (Tomcat) khi pool+queue đầy, task gọi nhà cung cấp ngoài 30s chiếm Tomcat thread → health check fail. Sửa: AbortPolicy (fail fast, trả 503), resize pool/queue + timeout task, không dùng CallerRunsPolicy cho task I/O.

Artifact jstack tự nhất quán (tên thread, lock id, timestamp khớp nhau và khớp answer). Không backtick, không ${ trong template literal. node --check OK. check-owned: OK. validate.js: không báo lỗi cho labs-thread.js (lỗi duy nhất là lessons-spring.js flow label 43 ký tự — pre-existing, không sở hữu file đó, không sửa).
Reviewed-by: kilo (T3849R)
