# T3220 — Làm dày artifact các lab mỏng trong labs-incident.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`
After: T2658

Các lab dưới đây có tổng artifact < 600 ký tự hoặc chỉ 1 artifact (docs/AUDIT.md mục 18). Với mỗi id: **làm giàu artifact hiện có** (đủ dòng để người học tự tìm ra nguyên nhân, thường 30–150 dòng) và **thêm ít nhất 1 artifact thứ hai** khác loại (ví dụ log Spring Boot + jstack, GC log + jcmd/metric, EXPLAIN ANALYZE + pg_stat_activity/pg_locks, metric dạng text + kubectl describe). Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `scenario` + `answer`. Cập nhật `### Dẫn chứng` trong `answer` để trích đúng dòng của artifact mới. Không đổi id, category, level; artifact cũ được viết lại cho đầy đủ hơn chứ không bỏ. Nội dung không dấu (nếu có) thì thêm dấu.

- lab-incident-006: 1 artifact, tổng 281 ký tự — "Hikari pool cạn do transaction chờ HTTP"
- lab-incident-007: 1 artifact, tổng 305 ký tự — "Kafka rebalance do batch vượt max poll interval"
- lab-incident-008: 1 artifact, tổng 298 ký tự — "ThreadLocal MDC giữ payload trên worker pool"
- lab-incident-009: 1 artifact, tổng 271 ký tự — "Retry storm khuếch đại lỗi catalog"
- lab-incident-017: 1 artifact, tổng 319 ký tự — "Rolling update làm rơi request 502: thiếu preStop và readiness probe chưa đúng"
- lab-incident-018: 1 artifact, tổng 401 ký tự — "HPA mở rộng liên tục nhưng p99 tăng: CPU limit 500m làm JVM bị CFS throttle"
- lab-incident-035: 1 artifact, tổng 689 ký tự — "Hai giao dịch PostgreSQL khóa hàng ngược thứ tự gây deadlock"
- lab-incident-036: 1 artifact, tổng 811 ký tự — "Cache stampede khi khóa Redis TTL hết hạn ở sản phẩm hot trong ca livestream"
- lab-incident-050: 1 artifact, tổng 715 ký tự — "Trang danh sách khách hàng Vue mất 6 giây: network waterfall N+1 từ frontend"
- lab-incident-051: 1 artifact, tổng 576 ký tự — "Trang chi tiết đơn hàng mobile gọi 40 request song song tới user-service"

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
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa đầy đủ 10 id được liệt kê (không id nào bị bỏ qua, không lab nào đã đạt chuẩn trước đó):
- lab-incident-006, 007, 008, 009: viết lại artifact hiện có (app.log, consumer.log, heap.log, retry-metrics.txt) thành 30–150 dòng và thêm artifact thứ hai khác loại (pg-stat-activity.txt, kafka-consumer-groups.txt, heap-histogram.txt + app.log, retry-metrics.txt + trace-log.txt).
- lab-incident-017: enrichment deployment.yaml + thêm kubectl-events.txt.
- lab-incident-018: enrichment kubectl-top.txt + thêm prometheus-cfs.txt.
- lab-incident-035: enrichment pg-deadlock.txt + thêm pg-stat-activity.txt.
- lab-incident-036: enrichment redis-stampede.txt + thêm app-thread-dump.txt.
- lab-incident-050: enrichment network-waterfall.txt + thêm CustomerList.vue.
- lab-incident-051: enrichment charles-proxy-log.txt + thêm OrderController.java.
Artifact mới giống thật (đúng định dạng, timestamp/tên thread/lock id/số liệu nhất quán với scenario và answer), không đổi id/category/level. Nội dung tiếng Việt có dấu đầy đủ; không backtick, không `${` trong template literal.
validate.js: không có lỗi nào thuộc js/data/labs-incident.js (lỗi còn lại là labs-thread-test.js, file không liên quan, không do task này sở hữu).
check-owned: OK (js/data/labs-incident.js).
Reviewed-by: kilo (T3220R)
