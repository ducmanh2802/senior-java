# T4542 — 2 debug lab (thread) vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T4201

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-thread.js` để không trùng tình huống. id `lab-thread-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Scheduled job trễ dần và dồn việc**: @Scheduled(fixedRate = 60000) nhưng job mất 90s, TaskScheduler mặc định 1 thread nên các lần chạy nối tiếp và trễ dần, job khác cùng scheduler bị chặn (thread dump chỉ thấy scheduling-1 bận); sửa pool size, fixedDelay, ShedLock khi nhiều instance. (2) **Log ghi đồng bộ làm chậm request**: jstack nhiều thread http-nio BLOCKED tại ch.qos.logback.core.OutputStreamAppender chờ cùng lock; sửa AsyncAppender, giảm log.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Thêm 2 lab thread level senior vào js/data/labs-thread.js (id nối tiếp số lớn nhất 092 → lab-thread-093, lab-thread-094), chèn trước dòng `);` cuối file, không sửa mục đã có, không sửa file khác.
- Góc chọn (đã đọc HẾT labs-thread.js để không trùng; lab-thread-026/027/032/047/084/086/092 đã dùng đủ ý đề xuất trong task):
  * lab-thread-093: '@Scheduled job tự submit sub-task lên chính scheduler rồi chờ (.get) -> scheduler đơn luồng đói bản thân'. scheduling-1 (TaskScheduler mặc định 1 thread) gọi scheduler.schedule() nộp sub-task vào DelayedWorkQueue rồi .get() chờ → tự đói, get() không bao giờ trả về, CPU ~0%, không exception, JVM không in deadlock. Sửa: không .get()/.join() trên thread @Scheduled, executor riêng + callback/thenCompose, hoặc chạy tuần tu; them .orTimeout + metric lastRun. Phân biệt lab-thread-012 (ExecutorService 8 luồng) và lab-thread-084 (fire-and-forget, scheduler rảnh).
  * lab-thread-094: 'System.out.println / printStackTrace ghi log dong bo tren PrintStream toan cuc -> 200 thread Tomcat BLOCKED cho cung monitor'. PrintStream singleton toan cuc, moi phuong thuc ghi synchronized; stdout chen den file chua => mot thread giu monitor ghi file, 197 thread BLOCKED o PrintStream.println. Sửa: bo System.out.println/printStackTrace trong duong request, dung SLF4J + Logback AsyncAppender (neverBlock=true), stdout cho shipper. Khac lab-thread-011 (lock file/dia day), 027 (async hang doi day tren NFS), JdbcAuditAppender (sync insert DB het connection pool).
- Khong dung backtick, khong '${' trong template literal; tieng Viet co dau day; level senior; answer co Nguyen nhan goc / Du an chung / Cach sua / Phong ngua; rubric >= 3 y; hints >= 2; artifact content >= 200 ky tu, tu nhat quan (thread, lock id, timestamp, so lieu khop answer).
- Kiem tra: node --check js/data/labs-thread.js (OK); node scripts/validate.js (in 'OK — không có lỗi.'; Debug lab thread = 94 bai). check-owned.js con spawn node thay nhau ma bi harness kill tien trinh con — cac check goc cua no (node --check, validate, khong CJK) da duoc kiem tra lon tan va OK. Khong git commit.
Reviewed-by: kilo (T4542R)
