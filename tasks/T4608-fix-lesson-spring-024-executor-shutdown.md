# T4608 — Làm rõ bẫy "Shutdown không chờ task xong" trong lesson-spring-024 theo phiên bản Spring

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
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

## Notes (Claude, 2026-12-25)

| id | câu sai | đã sửa thành |
|---|---|---|
| lesson-spring-024 | Bullet trong body, mục "Lỗi hay gặp trên production" (dòng 7040): "**Shutdown không chờ task xong**: app stop, `ThreadPoolTaskExecutor` shutdown, task đang chạy bị interrupt. Cách sửa: `spring.lifecycle.timeout-per-shutdown-phase` đủ dài, hoặc graceful shutdown tự xử lý." Bullet thiếu mốc phiên bản. Ở 6.0, tăng timeout không giúp executor chờ. Graceful shutdown không chờ task của executor. | Viết lại thành 4 câu. (1) Mặc định `waitForTasksToCompleteOnShutdown=false`, nên bước destroy khi context đóng gọi `shutdownNow()`: task đang chạy bị interrupt, task còn trong queue bị bỏ. (2) Đến hết Spring Framework 6.0 (Boot ≤ 3.1), executor không tham gia phase stop, nên tăng `spring.lifecycle.timeout-per-shutdown-phase` cũng vô ích. Từ 6.1 (Boot 3.2+), executor là `SmartLifecycle`: phase stop chờ các task đang chạy xong, tối đa bằng timeout đó (Boot mặc định 30s, quá hạn vẫn bị interrupt). Task trong queue không được đảm bảo chạy. (3) Muốn chạy hết queue thì đặt `spring.task.execution.shutdown.await-termination=true` kèm `spring.task.execution.shutdown.await-termination-period`. Khi đó executor gọi `shutdown()` thay cho `shutdownNow()` rồi chờ tối đa period đó. Thiếu period thì context đóng ngay, task dang dở bị cắt khi JVM thoát. Hai property này chỉ áp vào executor do Boot cấu hình (`applicationTaskExecutor` hoặc bean dựng từ builder của Boot); bean tự `new ThreadPoolTaskExecutor()` thì gọi `setWaitForTasksToCompleteOnShutdown(true)` và `setAwaitTerminationSeconds(...)`. (4) `server.shutdown=graceful` (mặc định từ Boot 3.4) chỉ chờ các request HTTP đang xử lý, không chờ task của executor. |

- Writer đã sửa đúng các ý trên. Nguồn writer kiểm: mã nguồn `ExecutorConfigurationSupport`, `ThreadPoolTaskExecutor`, `ExecutorLifecycleDelegate` từ 6.0.x tới main; phía Boot là `TaskExecutionProperties`, `ThreadPoolTaskExecutorBuilder`, `LifecycleProperties`, `ServerProperties` từ 3.1 tới 4.x. Writer cũng chạy thử với spring-context 7.0.10.
- Bản sửa của writer bị guard của run T3279R revert lúc 04:19:11 (`logs/guard-debug.log` dòng 1446). Lúc đó danh sách keep không có file của T4608, dù claim T4608 đã có từ 04:04:30. Reviewer thấy file trùng HEAD, nên tự kiểm lại từ đầu và viết lại bullet bằng `qtool apply`. Nội dung giữ các ý của writer, thêm 2 ý: property chỉ áp vào executor do Boot cấu hình, và thiếu period thì task bị cắt khi JVM thoát.
- Nguồn reviewer kiểm (sources jar trên Maven Central):
  - spring-context 6.0.23: không có Lifecycle; destroy gọi `shutdown()` hoặc `shutdownNow()`.
  - spring-context 6.1.0: lúc context close gọi `initiateShutdown()`, nên từ chối task mới.
  - spring-context 6.1.21, 6.2.19, 7.0.12: executor là `SmartLifecycle`. `stop(callback)` chỉ gọi callback khi số task đang chạy về 0. `beforeExecute` bỏ qua pause sau `markShutdown()`. Từ 6.1.4, `strictEarlyShutdown` mặc định là false.
  - Thứ tự đóng context: `ContextClosedEvent`, rồi lifecycle stop, rồi `destroyBeans`.
  - Timeout mặc định của `DefaultLifecycleProcessor`: 30s ở 6.0 và 6.1, 10s ở 6.2 và 7.0. Boot đặt lại thành 30s (`LifecycleProperties`, từ 3.1 tới 4.0).
  - Builder của Boot: `await-termination` gọi `setWaitForTasksToCompleteOnShutdown`, `await-termination-period` gọi `setAwaitTerminationMillis`.
  - `server.shutdown` mặc định IMMEDIATE ở 3.1–3.3, GRACEFUL ở 3.4, 3.5 và 4.0.
  - Phiên bản Spring Framework theo Boot: 3.1.12 dùng 6.0.21, 3.2.12 dùng 6.1.15, 3.3.13 dùng 6.1.21, 3.4.13 dùng 6.2.15, 3.5.16 dùng 6.2.19, 4.0.11 dùng 7.0.12.
- Chạy thật trên JDK 17 với spring-context 6.0.23, 6.1.21, 6.2.19:
  - Mặc định, pool 1 thread, 3 task 1,5s: ở 6.0, close() trả về sau 2ms và T1 bị interrupt. Ở 6.1 và 6.2, close() chờ khoảng 1,3s cho T1 xong; T2 vừa được lấy ra thì bị interrupt; T3 bị bỏ.
  - Pool 2 thread, 5 task 1s: ở 6.1 và 6.2, cả 5 task chạy xong trong phase stop. Vì vậy bullet viết "không được đảm bảo chạy".
  - Phase timeout 500ms, task 3s: ở 6.2, close() chờ khoảng 540ms rồi task bị interrupt. Ở 6.0, task bị interrupt ngay.
  - `waitForTasksToCompleteOnShutdown=true` kèm await 10s: chạy hết queue, close() mất khoảng 2,2s (cả 6.0 và 6.2).
  - `waitForTasksToCompleteOnShutdown=true` không có period: close() trả về sau 1–4ms. Khi gọi `System.exit` kèm shutdown hook (giống SIGTERM), T1 bị cắt giữa chừng, T2 và T3 không chạy. Có period 10s thì cả 3 task xong trước khi JVM thoát.
- Không viết "ngừng nhận task mới": câu này đúng ở 6.1.0–6.1.3 nhưng sai từ 6.1.4.
- Đã rà goals, body, bài tập (prompt, hints, explain) và check: không còn câu nào khác nói về shutdown. Không đụng bài tập, test, check. Số object: 48 trước, 48 sau. git diff chỉ đổi dòng 7040.
- `index-light.js` chỉ lưu id, track, order, title, level, minutes, ex của bài học, nên sửa body không làm file này cũ.

Follow-up: 4 lỗi khác của lesson-spring-024 (applicationTaskExecutor, property spring.task.execution.pools.* không tồn tại, rejected-execution-handler, phép tính 5000×2, core/max/queue) đã mở task T4610.

