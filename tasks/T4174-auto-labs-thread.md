# T4174 — 2 debug lab (thread) vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T4139

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-thread.js` để không trùng tình huống. id `lab-thread-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **parallelStream cho I/O làm nghẽn cả service**: jstack thấy ForkJoinPool.commonPool-worker-* bận gọi HTTP từ nhiều request, request khác chờ; sửa bỏ parallelStream cho I/O, executor riêng. (2) **Deadlock khi chuyển tiền 2 chiều**: jstack "Found one Java-level deadlock" giữa transfer-1 và transfer-2 trên 2 monitor Account; sửa khoá theo thứ tự id.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 2 lab level senior vào js/data/labs-thread.js, chèn trước dòng `);` cuối file:
- lab-thread-089: parallelStream đọc file trong batch job chiếm dụng ForkJoinPool.commonPool (góc khác lab-thread-030: file I/O thay vì PDF/HTTP)
- lab-thread-090: Deadlock giữa lock khách hàng và lock đơn hàng do thứ tự khóa không nhất quán (góc khác lab-thread-029: ReentrantLock + resource customer/order thay vì synchronized + Account)

node --check js/data/labs-thread.js: OK
node scripts/check-owned.js tasks/T4174-auto-labs-thread.md: check-owned: OK

node scripts/build-light-index.js và node scripts/validate.js không thể chạy hết do lỗi cú pháp CÓ SẴN ở js/data/lessons-jvm.js (dòng 16847, chuỗi 'fieldSize...('Z'...') bị làm vỡ bởi dấu nháy đơn lồng nhau, do agent khác thêm lesson-jvm-051). File labs-thread.js không có lỗi validate nào; Debug lab thread counted 90 (tăng từ 88). lessons-jvm.js không sở hữu bởi task này, không được sửa theo AGENTS.md mục 3.
Reviewed-by: kilo (T4174R)
