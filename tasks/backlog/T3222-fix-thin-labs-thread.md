# T3222 — Làm dày artifact các lab mỏng trong labs-thread.js

Status: TODO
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
