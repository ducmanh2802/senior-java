# T3222R — Fact-check nội dung mới của T3222

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3222 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ nội dung MỚI của T3222 (xem `git diff HEAD -- js/data/labs-thread.js`): lab-thread-001 (thêm wallet-service.log), lab-thread-022 (pool starvation), lab-thread-023 (150 thread BLOCKED), lab-thread orderflow (metrics-prometheus), paycore (paycore-transfer.log), pdf (pdf-service.log), hikari-topup (hikari-topup.log), commonPool report (metrics-micrometer), ReentrantLock deadlock.

Các lỗi kỹ thuật đã sửa:
- lab commonPool report (metrics-micrometer): code ví dụ khai báo `List<Detail> details = list.stream().map(o -> reportPool.submit(...)).toList();` sai kiểu — `submit()` trả `Future<Detail>` nên `.toList()` cho `List<Future<Detail>>`. Đã sửa thành `List<Future<Detail>>`.
- lab ReentrantLock deadlock: phần Dẫn chứng ghi "task-1 giữ A chờ B, task-2 giữ B chờ A" không khớp tên thread trong artifact (transfer-A/transfer-B). Đã sửa thành transfer-A/transfer-B.

Phần còn lại đúng kỹ thuật (CFR: CompletableFuture.get dùng ForkJoinPool.unmanagedBlock cho thread không phải FJP; commonPool parallelism = CPU-1; findDeadlockedThreads; ConcurrentHashMap.computeIfAbsent; tryLock/lock ordering; HikariCP log format; pg_stat_activity ClientRead; address/lock khớp jstack). Không có lỗi markup, không lẫn chữ nước ngoài.

Không sửa nội dung ở HEAD, không thêm/xoá mục. `node scripts/validate.js`: `labs-thread.js` không có lỗi (các LỖI còn lại thuộc `lessons-nextjs.js`/track frontend của agent khác, không thuộc file task này).
