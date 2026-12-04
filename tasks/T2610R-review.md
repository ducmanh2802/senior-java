# T2610R — Fact-check nội dung mới của T2610

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2610 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi kỹ thuật sau trong lesson-spring-025 và lesson-spring-026:

**lesson-spring-025 (BeanFactoryPostProcessor):**
- Fixture classes `Repo`, `Service`: đổi setter `setUrl`, `setRepo` từ package-private thành `public` để reference code dùng `getDeclaredMethod` + `setAccessible(true)` hoạt động đúng (Spring dùng reflection với setAccessible).

**lesson-spring-026 (@Async nâng cao):**
- Exercise 2 starter: thay import `java.util.concurrent.StructuredTaskScope` (chỉ có JDK 21+) bằng mock classes `StructuredTaskScopeMock` và `Subtask` định nghĩa inline, tương thích JDK 17 compile.
- Exercise 2 reference & test: mock `StructuredTaskScopeMock.join()` giờ wait tất cả forked CompletableFuture (thêm `futures` list) để `resultNow()` không báo "not done".
- Body: xoá cấu hình thay thế `spring.task.execution.thread-factory=virtual` (không phải cách chuẩn Spring Boot 3.2+).
- Body: sửa `jdk.tracePinnedThreads` → `-Djdk.tracePinnedThreads=full` (cần prefix `-D`).
- Body (interview Q4): xoá gợi ý cấu hình `ThreadPoolTaskExecutor` với `threadFactory = Executors.defaultThreadFactory()` (không phải cách chuẩn; chuẩn là `spring.threads.virtual.enabled=true`).

Tất cả bài tập pass: `node scripts/test-lessons.js` → 589/589. Validation `node scripts/validate.js` không lỗi ở lessons-spring.js.
