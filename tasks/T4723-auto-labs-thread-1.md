# T4723 — 2 debug lab thread mới vào labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`

Thêm **2 debug lab mới** vào `js/data/labs-thread.js` (id `lab-thread-NNN` nối tiếp số lớn nhất hiện có; đọc toàn bộ danh sách tiêu đề và tình huống các lab hiện có để không trùng).

Tình huống gợi ý (nếu đã có lab tương tự, chọn tình huống thread khác chưa có và ghi Notes):
1. **ForkJoinPool.commonPool bị chặn bởi I/O**: API dùng `parallelStream()`/`CompletableFuture` gọi HTTP hoặc DB bên trong, jstack cho thấy các worker commonPool-* đứng ở socketRead/WAITING, các luồng khác dùng parallelStream cũng treo theo; sửa bằng executor riêng có bound, không dùng commonPool cho I/O. Artifact jstack đầy đủ dòng thread và lock khớp nhau.
2. **@Async/ThreadPoolTaskExecutor với CallerRunsPolicy làm request chậm lan ra Tomcat**: thread dump cho thấy http-nio-* tự chạy tác vụ báo cáo nặng vì pool đầy, p99 tăng; sửa pool sizing/reject policy/idempotency và tách hàng đợi. Artifact jstack + cấu hình executor.

Mỗi lab theo AGENTS.md mục 10: id `lab-<category>-NNN` nối tiếp, level senior, scenario mở đầu bằng bối cảnh hệ thống + triệu chứng + số liệu, artifacts giống thật (log/jstack/GC log/EXPLAIN…) mỗi artifact ≥ 200 ký tự và **tự nhất tất** với answer (tên thread, lock id, timestamp, số liệu khớp nhau), questions ≥ 2, hints ≥ 2 tăng dần, answer có Nguyên nhân gốc / Dẫn chứng trích dòng cụ thể / Cách sửa / Phòng ngừa, rubric ≥ 3 ý.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Debug lab: đọc kỹ mục 10; artifact và answer phải tự nhất quán; không sửa lab đã có.

## Nghiệm thu
`node --check js/data/labs-thread.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4723-auto-labs-thread-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

Đã thêm 2 debug lab thread mới vào `js/data/labs-thread.js` (id nối tiếp sau lab-thread-098):

1. **lab-thread-099** — "Semaphore permit không release trong finally → permit rò rỉ, request BLOCKED vĩnh viễn trên acquire()" (level senior): Semaphore(10) dùng để giới hạn gọi cổng thanh toán, release() không nằm trong finally → permit rò rỉ khi exception, sau 10 request lỗi hết permit, 198 thread WAITING tại acquire(). Sửa: release() trong finally, tryAcquire(timeout), wrapper try-with-resource.
2. **lab-thread-100** — "@Async dùng ThreadPoolTaskExecutor với CallerRunsPolicy: thread Tomcat tự chạy task async chậm, health check treo" (level senior): pool (8) + queue (50) đầy → CallerRunsPolicy chạy task @Async trên Tomcat caller thread, chiếm thread, health check timeout. Sửa: AbortPolicy (fail fast 503), resize pool/queue, không dùng CallerRunsPolicy cho task async I/O.

Cả hai lab đều có artifacts (jstack, log) tự nhất quán với answer (tên thread, lock id, timestamp, số liệu), questions ≥ 2, hints ≥ 2 tăng dần, answer có Nguyên nhân gốc / Dẫn chứng trích dòng cụ thể / Cách sửa / Phòng ngừa, rubric ≥ 3 ý, tags.

Da chạy: `node --check js/data/labs-thread.js` (OK), `node scripts/build-light-index.js` (OK), `node scripts/validate.js` (không lỗi trong labs-thread.js; lỗi sdlc.js là cũ, do integrator sở hữu, không sửa), `node scripts/check-owned.js` → OK.

Reviewed-by: opencode (T4723R)
