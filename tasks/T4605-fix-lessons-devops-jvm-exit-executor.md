# T4605 — Sửa "JVM chờ thread non-daemon sau SIGTERM" và "ThreadPoolTaskExecutor mặc định không chờ" trong lesson-devops-023, 025, 030

Status: TODO
Agent: claude
Owns: `js/data/lessons-devops.js`

## Bối cảnh
T4583 (commit 2887dad8) đã sửa hai lỗi này trong `lesson-devops-006`. Writer và reviewer của T4583 tìm thấy cùng lỗi ở các bài khác trong cùng file:

1. `lesson-devops-023`, mục thứ tự đóng context (quanh dòng 6532–6533):
   - Bước 4: "{{ThreadPoolTaskExecutor}} mặc định **không chờ** ({{shutdownNow()}} — task đang chạy bị interrupt, task trong hàng đợi bị bỏ)…". Câu này chỉ đúng tới Spring Framework 6.0 (Boot ≤ 3.1).
   - Bước 5: "Mọi thread non-daemon kết thúc → JVM thoát." Câu này sai khi app tắt do SIGTERM hoặc `System.exit`.
2. `lesson-devops-025`, explain của một câu check (quanh dòng 7298): "ExecutorService tự tạo không phải bean → không tự shutdown → thread không-daemon giữ JVM sống → Pod bị SIGKILL." Sau SIGTERM, thread non-daemon không giữ JVM sống. Hậu quả thật là task đang chạy bị cắt ngang khi JVM halt, mất việc đang làm dở.
3. `lesson-devops-030`, mục Bẫy (quanh dòng 8338–8339):
   - "Thread non-daemon giữ JVM sống: dù main thread kết thúc, JVM không thoát cho đến khi mọi thread non-daemon kết thúc. Grace period hết trước đó → SIGKILL." Câu này sai trong ngữ cảnh SIGTERM.
   - Bullet ngay sau có chữ tiếng Đức "getötet" ("task đang chạy bị getötet khi container tắt"). Thay bằng tiếng Việt, ví dụ "bị cắt ngang".

Sự thật đã kiểm (JDK 17, mã nguồn Spring Framework 6.0.x, 6.1.x, main):
- Javadoc `Runtime.addShutdownHook`: JVM chạy mọi shutdown hook; "When all the hooks have finished it will then halt". Sau SIGTERM hoặc `System.exit`, JVM **không chờ** thread non-daemon. Thread còn sống bị dừng tại chỗ, khối `finally` không chạy. Mã thoát khi nhận SIGTERM là 143 (128 + 15).
- JVM chỉ chờ thread non-daemon khi thoát **bình thường**: `main` trả về và không ai gọi `System.exit` (thread `DestroyJavaVM`).
- Spring Boot đóng context bên trong shutdown hook `SpringApplicationShutdownHook`.
- `ThreadPoolTaskExecutor` (lớp cha `ExecutorConfigurationSupport`), mặc định `waitForTasksToCompleteOnShutdown=false`:
  - Lúc destroy, executor gọi `shutdownNow()`: task đang chạy bị interrupt, task trong queue bị bỏ.
  - Tới 6.0 (Boot ≤ 3.1): không chờ gì trước lời gọi đó.
  - Từ 6.1 (Boot 3.2+): executor là `SmartLifecycle`. Ở phase stop, nó chờ task **đang chạy** xong, tối đa `spring.lifecycle.timeout-per-shutdown-phase`, rồi mới tới `shutdownNow()`.
  - Bật `spring.task.execution.shutdown.await-termination=true` (tương ứng `setWaitForTasksToCompleteOnShutdown(true)` + `setAwaitTerminationSeconds`): executor gọi `shutdown()` thay cho `shutdownNow()` rồi chờ tối đa `await-termination-period`, nên task trong queue cũng được chạy.
  - Đừng viết "ngừng nhận task mới": từ 6.1.4, `strictEarlyShutdown` của `ThreadPoolTaskExecutor` mặc định là `false`.

## Việc cần làm
1. Đọc cách viết đã sửa của bước 4 và bước 5 trong `lesson-devops-006`: `node scripts/qtool.js show js/data/lessons-devops.js lesson-devops-006`. Dùng lại cách viết đó, không cần chép nguyên văn.
2. Đọc lần lượt `lesson-devops-023`, `lesson-devops-025`, `lesson-devops-030` bằng `qtool show`. KHÔNG đọc cả file.
3. Sửa đúng các chỗ liệt kê ở Bối cảnh. Với câu check của 025: đọc cả `q`, `options`, `answer`. Nếu đề hoặc đáp án dựa trên khẳng định sai thì sửa cho nhất quán (vẫn 4 options, `answer` hợp lệ, explain giải thích từng phương án).
4. Rà toàn bộ ba bài đó: chỗ nào nói hoặc ngụ ý JVM chờ thread non-daemon sau SIGTERM, hoặc `ThreadPoolTaskExecutor` không chờ mà không ghi phiên bản, thì sửa luôn.
5. Không đổi cấu trúc bài, không đổi bài tập hay test. Nếu bài tập bị đụng thì chạy `node scripts/test-lessons.js <id>`.

## Luật
- Chỉ sửa `js/data/lessons-devops.js`, chỉ trong 3 id trên; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4605-fix-lessons-devops-jvm-exit-executor.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`, mỗi chỗ sửa một dòng.

## Notes
