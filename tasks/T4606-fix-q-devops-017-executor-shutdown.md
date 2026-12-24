# T4606 — Sửa ô "ThreadPoolTaskExecutor mặc định không chờ task đang chạy" trong devops-017

Status: TODO
Agent: claude
Owns: `js/data/q-devops.js`

## Bối cảnh
Reviewer của T4583 (commit 2887dad8) tìm thấy trong `devops-017` một bảng (quanh dòng 1723) có dòng: "| {{ThreadPoolTaskExecutor}} | Mặc định không chờ task đang chạy | …". Ô này chỉ đúng tới Spring Framework 6.0 (Boot ≤ 3.1).

Sự thật đã kiểm (mã nguồn `ExecutorConfigurationSupport` bản 6.0.x, 6.1.x, main và Javadoc 6.1.x), với mặc định `waitForTasksToCompleteOnShutdown=false`:
- Lúc destroy, executor gọi `shutdownNow()`: task đang chạy bị interrupt, task trong queue bị bỏ.
- Tới 6.0: không chờ gì trước lời gọi đó.
- Từ 6.1 (Boot 3.2+): executor là `SmartLifecycle`. Ở phase stop, nó chờ task **đang chạy** xong, tối đa `spring.lifecycle.timeout-per-shutdown-phase`, rồi mới `shutdownNow()`.
- Bật `spring.task.execution.shutdown.await-termination=true` (+ `await-termination-period`): executor gọi `shutdown()` thay cho `shutdownNow()` rồi chờ, nên task trong queue cũng chạy hết.
- Đừng viết "ngừng nhận task mới": từ 6.1.4, `strictEarlyShutdown` mặc định là `false`.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/q-devops.js devops-017`. KHÔNG đọc cả file.
2. Sửa ô đó và mọi chỗ khác trong `devops-017` có cùng khẳng định, ghi rõ hai mốc 6.0 / 6.1+. Nếu Trả lời mẫu hoặc Senior tip nhắc tới thì sửa cho khớp.
3. Rà nhanh toàn bộ `devops-017` xem có chỗ nào nói JVM chờ thread non-daemon sau SIGTERM không. Nếu có thì sửa: sau SIGTERM/`System.exit`, JVM halt khi shutdown hook cuối xong, không chờ thread non-daemon.

## Luật
- Chỉ sửa `js/data/q-devops.js`, chỉ trong id `devops-017`; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4606-fix-q-devops-017-executor-shutdown.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`.

## Notes
