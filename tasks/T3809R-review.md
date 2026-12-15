# T3809R — Fact-check nội dung mới của T3809

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3809 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check phần mới của T3809 (`lab-thread-067` → `lab-thread-070` trong `js/data/labs-thread.js`), chỉ sửa lỗi kiến thức, không đổi văn phong/bố cục, không thêm/xoá lab:

- **lab-thread-067:** parallelism mâu thuẫn (pod 4 vCPU = 3 worker nhưng artifact/metric dùng 7 worker) → sửa pod thành 8 vCPU; HTTP ~200ms/call × 50 task không thể kéo job ~5 phút → ghi rõ call chậm ~40 giây (50 × 40s / 7 ≈ 285s); bỏ khai báo sai Spring `@Async` mặc định và metrics collection dùng chung commonPool (`@Async` mặc định tạo thread mới cho mỗi task); sửa diễn giải `cpu`/`elapsed` của worker (số của cả thread từ lúc JVM khởi động); bỏ số "41 thread Tomcat" không có trong artifact; stack thread Tomcat không thể kết thúc bằng `ForkJoinWorkerThread.run` → sửa thành chuỗi `invoke/evaluate/collect` + frame Tomcat; code fix `PricingService` viết `map(supplyAsync).map(join)` trong cùng một pipeline sẽ join xen kẽ từng phần tử và mất song song → gom danh sách future trước rồi mới join, sửa kiểu trả về thành `List<Price>`; ghi rõ `parallelStream()` không nhận executor tùy chỉnh.
- **lab-thread-068:** tổng thread vô lý (198 BLOCKED + 10 thread giữ lock vượt Tomcat 200 thread, HikariCP `pending=180` đồng thời) → thống nhất 190 BLOCKED + 10 RUNNABLE = 200, HikariCP `active=10 pending=0`, nghẽn ở monitor chứ không ở DB/pool; code phiên bản lỗi trong answer dùng `computeIfAbsent` bọc `synchronized` không khớp dump (thread không thể BLOCKED tại `synchronized` khi đã bị giữ bin lock của `computeIfAbsent`) → viết lại mẫu double-checked locking có `put` trong lock, khớp các dòng 42/44 trong artifact; ConcurrentHashMap từ Java 8 không còn segment → sửa thành khóa theo bin (khác key chỉ serialize khi trùng bin); Caffeine chỉ refresh nền khi cấu hình `refreshAfterWrite` → bổ sung cấu hình đó vào snippet và sửa câu chữ tương ứng; bảng so sánh sửa ô "serialize khác key" của `synchronized(key.intern())` thành Không (khác key intern là khác object/monitor); ví dụ đời thực "5000 thread BLOCKED" vượt quá Tomcat pool → sửa số liệu; senior tip bỏ claim "intern không GC được tốt trên JDK cũ".
- **lab-thread-069:** pod 4 vCPU nhưng dùng 7 commonPool worker → sửa pod thành 8 vCPU; stack worker dùng `awaitQuiescence`/`doJoin` (frame của thread ngoài, thiếu frame `CompletableFuture`) → sửa thành `CompletableFuture$Signaller.block` ← `ForkJoinPool.managedBlock` ← `waitingGet` ← `join`; cơ chế "deadlock tuyệt đối, task không bao giờ được chạy" sai về kỹ thuật: `join()` từ ForkJoinWorkerThread có helping (`helpAsyncBlocker`) và compensation tạo spare thread qua `managedBlocker` (commonPool tối đa 256 spare) nên một request đơn lẻ không deadlock hẳn, chỉ khi tải lớn mới starve/timeout → sửa lại scenario, hints, answer, rubric theo cơ chế này và đổi tag `self-deadlock` thành `managedblocker`; bổ sung frame `invoke/evaluate/collect` còn thiếu trong stack thread Tomcat.
- **lab-thread-070:** HikariCP `active=20 pending=900` không thể đồng thời tồn tại với 199 thread BLOCKED trên Tomcat 200 thread (thread BLOCKED chưa gọi `save()` nên chưa giữ connection) → sửa thành `active=1 pending=0`, nút thắt là throughput serialize ~12 INSERT/s; code fix cũ vẫn đánh dấu processed trước khi `save()` thành công → đổi sang `add()` atomic không cần lock, bắt lỗi `save()` thì gỡ id để retry được, sửa câu trade-off sai ("có thể có 2 thread cùng add cùng id"); senior tip sửa lặp chữ "nghẽn lớn nhấtlớn nhất" và typo "GỮ LOCK" → "GIỮ LOCK".

Kiểm chứng: `node --check js/data/labs-thread.js` OK; `node scripts/check-owned.js tasks/T3809R-review.md` in `check-owned: OK (js/data/labs-thread.js)`; `node scripts/validate.js` không còn lỗi nào thuộc `js/data/labs-thread.js` — các lỗi còn lại đều thuộc `projects.js`/`path.js`/`lessons-design.js`/`lessons-architecture.js`/`index-light.js` của các task khác trong worktree chung, ngoài phạm vi sở hữu của task này nên không sửa.
