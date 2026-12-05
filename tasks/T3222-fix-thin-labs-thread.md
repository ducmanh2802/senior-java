# T3222 — Làm dày artifact các lab mỏng trong labs-thread.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-thread.js`
After: T3125

Các lab dưới đây có tổng artifact < 600 ký tự hoặc chỉ 1 artifact (docs/AUDIT.md mục 18). Với mỗi id: **làm giàu artifact hiện có** (đủ dòng để người học tự tìm ra nguyên nhân, thường 30–150 dòng) và **thêm ít nhất 1 artifact thứ hai** khác loại (ví dụ log Spring Boot + jstack, GC log + jcmd/metric, EXPLAIN ANALYZE + pg_stat_activity/pg_locks, metric dạng text + kubectl describe). Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `scenario` + `answer`. Cập nhật `### Dẫn chứng` trong `answer` để trích đúng dòng của artifact mới. Không đổi id, category, level; artifact cũ được viết lại cho đầy đủ hơn chứ không bỏ. Nội dung không dấu (nếu có) thì thêm dấu.

- lab-thread-001: 1 artifact, tổng 9021 ký tự — "Chuyển tiền giữa hai ví bị treo, jstack báo deadlock"
- lab-thread-022: 1 artifact, tổng 383 ký tự (tiêu đề/nội dung KHÔNG DẤU: thêm dấu) — "Task pool bi treo vi CompletableFuture.get cho chinh pool do"
- lab-thread-023: 1 artifact, tổng 433 ký tự (tiêu đề/nội dung KHÔNG DẤU: thêm dấu) — "150 thread BLOCKED cho cung monitor tren cache synchronized"
- lab-thread-028: 1 artifact, tổng 3246 ký tự — "parallelStream gọi HTTP chặn chiếm toàn bộ ForkJoinPool chung: worker RUNNABLE tại Socket.read, health check treo"
- lab-thread-029: 1 artifact, tổng 1667 ký tự — "Deadlock chuyển tiền 2 chiều: 2 thread BLOCKED chờ lẫn nhau trên monitor tài khoản"
- lab-thread-030: 1 artifact, tổng 7205 ký tự — "parallelStream trong thư viện bên thứ ba chèn ForkJoinPool.commonPool do blocking I/O"
- lab-thread-031: 1 artifact, tổng 5088 ký tự — "synchronized bao phủ DB call gây hàng chục ngàn thread BLOCKED trên cùng monitor"
- lab-thread-045: 1 artifact, tổng 3173 ký tự — "parallelStream gọi HTTP làm nghẽn ForkJoinPool.commonPool"
- lab-thread-046: 1 artifact, tổng 1451 ký tự — "Deadlock giữa hai transfer ngược chiều trên hai ReentrantLock"

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-thread.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã làm giàu artifact + thêm artifact thứ hai (khác loại) + cập nhật `### Dẫn chứng` cho 9 id (giữ nguyên id/category/level, không xoá mục; tổng vẫn 52 lab):

- lab-thread-001: thêm `wallet-service.log` (log 2 batch đối soát ngược chiều THU/HOAN, khớp lock <0x...d0a0>/<0x...d8f8> và jstack); Dẫn chứng thêm 1 gạch đầu dòng.
- lab-thread-022: viết lại CÓ DẤU (title/scenario/answer), enrich jstack 8 luồng `report-pool-*` WAITING tại CompletableFuture.get (Found 0 deadlock), thêm `report-service.log`; answer 563→~3400 ký tự.
- lab-thread-023: viết lại CÓ DẤU, enrich jstack 150 thread BLOCKED + exec-151 HOLD <0x...d0a0>, thêm `metrics-prometheus.txt` (blocked=150, cpu=0.31); answer 534→~2900.
- lab-thread-028: thêm `metrics-prometheus.txt` (tomcat 200/200, hikari 12/200, cpu 0.06, health 27.5s); Dẫn chứng thêm 1 gạch.
- lab-thread-029: thêm `paycore-transfer.log` (GD-100 A→B, GD-101 B→A, khớp 0x...1110/0x...2220); Dẫn chứng thêm 1 gạch.
- lab-thread-030: thêm `pdf-service.log` (Rendering page 3/10 took 12s + SearchService awaitJoin blocked 44s); Dẫn chứng thêm mục 5.
- lab-thread-031: thêm `hikari-topup.log` (Thread starvation + pg_stat_activity active=50, idle_in_transaction=0); Dẫn chứng thêm mục 5.
- lab-thread-045: enrich answer 1151→~3150, thêm `metrics-micrometer.txt` (cpu 0.15, health 28.4s); Dẫn chứng thêm 1 gạch.
- lab-thread-046: viết lại scenario/answer CÓ DẤU (658→~3650), enrich jstack ReentrantLock (Found 1 deadlock, monitor 0x...4b00/0x...4a80), thêm `transfer-service.log`.

Không có id nào bị bỏ qua (không phát hiện báo nhầm).

Nghiệm thu:
- `node --check js/data/labs-thread.js` → OK.
- `node scripts/validate.js` → **không còn lỗi nào thuộc labs-thread.js** (đã sửa 3 lỗi markup {{...{...}...}} lồng ngoặc ở 023/046).
- `node scripts/build-light-index.js` và validate toàn cục hiện bị CHẶN bởi file của agent khác đang dở (lỗi cú pháp `labs-sql.js` dòng ~10456; trước đó là `lessons-microservices.js`), không phải file mình sở hữu — theo luật 3/5 không tự sửa. `index-light.js` không chứa lab nên thay đổi của task này không làm nó cũ; cảnh báo "index-light đã cũ" là do câu hỏi/bài học của agent khác. Khi các file kia được sửa, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ OK.
Reviewed-by: kilo (T3222R)
