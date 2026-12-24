# T4608 — Làm rõ bẫy "Shutdown không chờ task xong" trong lesson-spring-024 theo phiên bản Spring

Status: TODO
Agent: claude
Owns: `js/data/lessons-spring.js`

## Bối cảnh
Khi rà theo T4583 (commit 2887dad8), integrator thấy trong `lesson-spring-024` (quanh dòng 7040) bullet: "**Shutdown không chờ task xong**: app stop, {{ThreadPoolTaskExecutor}} shutdown, task đang chạy bị interrupt. Cách sửa: {{spring.lifecycle.timeout-per-shutdown-phase}} đủ dài, hoặc graceful shutdown tự xử lý."

Bullet thiếu mốc phiên bản và có chỗ dễ hiểu sai (đã kiểm mã nguồn `ExecutorConfigurationSupport` 6.0.x, 6.1.x, main):
- Mặc định `waitForTasksToCompleteOnShutdown=false`: lúc destroy, executor gọi `shutdownNow()`. Task đang chạy bị interrupt, task trong queue bị bỏ.
- Tới Spring Framework 6.0 (Boot ≤ 3.1): không chờ gì, nên chỉnh `timeout-per-shutdown-phase` **không** giúp executor chờ.
- Từ 6.1 (Boot 3.2+): executor là `SmartLifecycle`. Ở phase stop, nó chờ task **đang chạy** xong, tối đa `spring.lifecycle.timeout-per-shutdown-phase`. Task trong queue vẫn bị bỏ.
- Muốn chạy hết cả task trong queue: `spring.task.execution.shutdown.await-termination=true` + `await-termination-period`. Khi đó executor gọi `shutdown()` thay cho `shutdownNow()` rồi chờ.
- "graceful shutdown" (`server.shutdown=graceful`) chỉ chờ request HTTP đang xử lý, không lo task của executor. Câu "graceful shutdown tự xử lý" dễ gây hiểu nhầm.
- Đừng viết "ngừng nhận task mới": từ 6.1.4, `strictEarlyShutdown` mặc định là `false`.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/lessons-spring.js lesson-spring-024`. KHÔNG đọc cả file.
2. Viết lại bullet theo các ý trên, ngắn gọn (2–4 câu), ghi rõ hai mốc 6.0 / 6.1+.
3. Rà phần còn lại của `lesson-spring-024` (body, explain bài tập, check): chỗ nào nói khác các ý trên thì sửa luôn. Không đổi bài tập hay test. Nếu bài tập bị đụng thì chạy `node scripts/test-lessons.js lesson-spring-024`.

## Luật
- Chỉ sửa `js/data/lessons-spring.js`, chỉ trong id `lesson-spring-024`; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/lessons-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4608-fix-lesson-spring-024-executor-shutdown.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`.

## Notes
