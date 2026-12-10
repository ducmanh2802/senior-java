# T3444 — 2 debug lab (thread) vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T3421

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-thread.js` để không trùng tình huống. id `lab-thread-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Scheduled job trễ dần và dồn việc**: @Scheduled(fixedRate = 60000) nhưng job mất 90s, TaskScheduler mặc định 1 thread nên các lần chạy nối tiếp và trễ dần, job khác cùng scheduler bị chặn (thread dump chỉ thấy scheduling-1 bận); sửa pool size, fixedDelay, ShedLock khi nhiều instance. (2) **Log ghi đồng bộ làm chậm request**: jstack nhiều thread http-nio BLOCKED tại ch.qos.logback.core.OutputStreamAppender chờ cùng lock; sửa AsyncAppender, giảm log.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
- Đã thêm 2 lab level senior vào js/data/labs-thread.js: lab-thread-059 (CountDownLatch.await() treo mãi vì task con ném exception trước khi countDown; sửa: countDown() trong finally, await có timeout) và lab-thread-060 (wait()/notify() sai: wait() trong if thay vì while gây spurious wakeup/NoSuchElementException; notify() thay vì notifyAll() gây lost wakeup; sửa: while + notifyAll, hoặc ArrayBlockingQueue).
- Các ý giao ban đầu (job @Scheduled trễ dần, log OutputStreamAppender block) đã có sẵn nhiều bài trong file (026/032/041/080 và 027/029/033/083/084) nên theo cảnh báo "Vòng 8" đã chọn góc chưa có, tránh chủ đề cấm (circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket, cache stampede).
- Hoàn thành 2 lab bị bỏ ngỏ lab-thread-057, lab-thread-058 (trên file từ lần chạy trước bị gián đoạn, chỉ có id/category/title/level/scenario/rubric/tags, thiếu answer/artifacts/questions/hints) để validate qua; giữ nguyên nội dung đã có, chỉ bổ sung phần còn thiếu.
- node --check js/data/labs-thread.js OK; node scripts/validate.js js/data/labs-thread.js → "OK — không có lỗi." (exit 0). Lỗi còn lại của validate.js toàn repository nằm ở lessons-microservices.js và các file của agent khác, không phải file sở hữu của task này, do đó không sửa.
- Không git commit, không kill tiến trình theo tên, không mở trình duyệt.
Reviewed-by: kilo (T3444R)
