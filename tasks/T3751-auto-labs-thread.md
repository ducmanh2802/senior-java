# T3751 — 2 debug lab (thread) vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T3723

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-thread.js` để không trùng tình huống. id `lab-thread-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Scheduled job trễ dần và dồn việc**: @Scheduled(fixedRate = 60000) nhưng job mất 90s, TaskScheduler mặc định 1 thread nên các lần chạy nối tiếp và trễ dần, job khác cùng scheduler bị chặn (thread dump chỉ thấy scheduling-1 bận); sửa pool size, fixedDelay, ShedLock khi nhiều instance. (2) **Log ghi đồng bộ làm chậm request**: jstack nhiều thread http-nio BLOCKED tại ch.qos.logback.core.OutputStreamAppender chờ cùng lock; sửa AsyncAppender, giảm log.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 2 lab senior vào `js/data/labs-thread.js` (tổng thread 64 → 66): `lab-thread-065` và `lab-thread-066`. Chỉ thêm trước dòng `);` cuối file, không sửa lab cũ.
- Hai ý được giao đều đã có ở các vòng trước (scheduled fixedRate 1-thread: lab-thread-018/027/032/040/041; log đồng bộ OutputStreamAppender: lab-thread-007/012/028/033/041/043), nên chọn góc sâu hơn chưa có, đúng chỉ dẫn trong task:
  - **065 — ShedLock hết hạn giữa chừng (góc đa pod chưa khai thác):** job `fixedRate=5ph` phình từ 2 phút lên ~20 phút, vượt `lockAtMostFor=PT10M` → khóa hết hạn lúc 02:10:07, pod-1 cướp khóa chạy trùng nên 7 010 đơn bị trừ phí hai lần; thread dump 2 pod đều RUNNABLE khỏe mạnh. Các lab trước chỉ nhắc ShedLock như cách sửa, chưa có lab nào lấy chính sự hết hạn giữa chừng làm nguyên nhân. Answer dạy từ gốc scheduler 1 thread, fixedRate vs fixedDelay, bảng shedlock, rồi sửa 2 lớp: nới `lockAtMostFor` theo số đo + claim nguyên tử từng đơn `UPDATE ... WHERE status='PENDING'` kèm thu hồi PROCESSING treo.
  - **066 — Rollover nén gzip đồng bộ (biến thể log mới):** khác các lab log cũ ở chỗ khóa appender chỉ bị giữ **có chu kỳ** khi file 200 MB đầy (~200 s ở ~1 MB/s) và thread request phải nén gzip mất ~25 s trong lúc giữ monitor `RollingFileAppender`, khiến 186 thread BLOCKED; p99 răng cưa 3 phút rưỡi là manh mối. Fix: bỏ nén trong JVM/log stdout là gốc; phân tích định lượng vì sao AsyncAppender một mình chưa đủ (hàng đợi cần ~150 000 event trong 25 s rollover hoặc mất log bằng `neverBlock=true`).
- Kiểm tra: `node --check js/data/labs-thread.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo cũ không liên quan: frontend-047/048/049 đáp án ngắn, related/search index cũ); `node scripts/check-owned.js tasks/T3751-auto-labs-thread.md` → `check-owned: OK`.
- Không commit.
Reviewed-by: kilo (T3751R)
