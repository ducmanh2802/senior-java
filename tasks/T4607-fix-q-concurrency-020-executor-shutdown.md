# T4607 — Sửa "Spring chỉ gọi shutdown mà không chờ task xong" trong concurrency-020

Status: TODO
Agent: claude
Owns: `js/data/q-concurrency-jvm.js`

## Bối cảnh
Khi rà theo T4583 (commit 2887dad8), integrator thấy trong `concurrency-020` (quanh dòng 1918) câu: "với {{ThreadPoolTaskExecutor}} cấu hình {{spring.task.execution.shutdown.await-termination=true}} và {{await-termination-period}} …; nếu không, khi context đóng Spring chỉ gọi shutdown mà không chờ task xong."

Câu này sai hai chỗ (đã kiểm mã nguồn `ExecutorConfigurationSupport` 6.0.x, 6.1.x, main):
- Với mặc định `waitForTasksToCompleteOnShutdown=false`, Spring gọi `shutdownNow()`, không phải `shutdown()`. Task đang chạy bị interrupt, task trong queue bị bỏ.
- Từ Spring Framework 6.1 (Boot 3.2+), executor là `SmartLifecycle`. Ở phase stop, nó chờ task **đang chạy** xong, tối đa `spring.lifecycle.timeout-per-shutdown-phase`, rồi mới `shutdownNow()`. Chỉ tới 6.0 mới đúng là "không chờ".
- Bật `await-termination=true`: executor gọi `shutdown()` rồi chờ tối đa `await-termination-period`, nên task trong queue cũng chạy hết.
- Đừng viết "ngừng nhận task mới": từ 6.1.4, `strictEarlyShutdown` mặc định là `false`.
- `ThreadPoolTaskScheduler` cũng kế thừa `ExecutorConfigurationSupport`. Nếu câu nhắc tới scheduler thì kiểm lại hành vi tương ứng trước khi viết.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/q-concurrency-jvm.js concurrency-020`. KHÔNG đọc cả file.
2. Sửa câu trên theo hai mốc 6.0 / 6.1+, ghi đúng `shutdownNow()` / `shutdown()`. Sửa mọi chỗ khác trong `concurrency-020` có cùng khẳng định, kể cả Trả lời mẫu và Senior tip.
3. Nếu `concurrency-020` có chỗ nói JVM chờ thread non-daemon sau SIGTERM thì sửa: JVM halt khi shutdown hook cuối xong, không chờ thread non-daemon.

## Luật
- Chỉ sửa `js/data/q-concurrency-jvm.js`, chỉ trong id `concurrency-020`; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4607-fix-q-concurrency-020-executor-shutdown.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`.

## Notes
