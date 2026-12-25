# T4607 — Sửa "Spring chỉ gọi shutdown mà không chờ task xong" trong concurrency-020

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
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

| id | câu sai | đã sửa thành |
|---|---|---|
| concurrency-020 | (1) Mục "Trong Spring Boot": "nếu không, khi context đóng Spring chỉ gọi shutdown mà không chờ task xong". (2) Timeline "Trình tự tắt pod trên Kubernetes" đặt "Spring đóng context" cạnh `executor.shutdown()` ở t=0, dễ đọc thành Spring tự gọi `shutdown()`. Dòng t=25s ghi "để process thoát". (3) Ví dụ đời thực: jstack thấy worker "TIMED_WAITING (park trên DelayedWorkQueue)", trong khi job đã bị huỷ nên queue rỗng. (4) Ví dụ đời thực: alert `rate(job_fx_success[5m]) == 0`. Micrometer xuất counter `job.fx.success` thành `job_fx_success_total`, nên biểu thức không khớp series nào và alert không bao giờ kêu. (5) Số liệu lệch giữa các phần. Ví dụ đời thực: cửa sổ 5 phút, 5 ngày. Trả lời mẫu: 3 chu kỳ, rung sau 3 phút. Senior tip: 3 chu kỳ, "cả tuần". | (1) Thay bằng 4 gạch đầu dòng. Mặc định, ở bước destroy Spring gọi `shutdownNow()`, không phải `shutdown()`: task đang chạy bị interrupt, task trong queue bị bỏ. SF 6.0 (Boot 3.0/3.1) không chờ gì. Từ SF 6.1 (Boot 3.2+, 4.x) executor là `SmartLifecycle`: phase stop chờ task đang chạy xong, tối đa `spring.lifecycle.timeout-per-shutdown-phase`, rồi mới `shutdownNow()`; task trong queue không được đảm bảo chạy. Từ 6.1.4, `ThreadPoolTaskExecutor` vẫn nhận task lúc context đóng (`strictEarlyShutdown` mặc định là false). `ThreadPoolTaskScheduler` gọi `shutdown()` sớm ngay khi context đóng, nên task lặp fixedRate/fixedDelay không được lên lịch lại. Bật `await-termination=true` kèm `await-termination-period`: executor bỏ qua phase stop, gọi `shutdown()` rồi `awaitTermination`, queue chạy hết trong giới hạn period. Bật cờ mà quên period thì Spring không chờ; tắt bằng SIGTERM thì JVM halt ngay khi hook xong. Bật virtual threads thì Boot dùng `SimpleAsyncTaskExecutor`/`SimpleAsyncTaskScheduler`, không theo các quy tắc này. (2) Ghi rõ timeline áp dụng cho executor tự quản lý: "code của bạn gọi pool.shutdown()", và awaitTermination chờ cả task trong queue. Gọi trong `@PreDestroy` thì quy trình chạy sau các phase stop, nên thời gian chờ cộng dồn. Dòng t=25s: "hook xong là JVM halt, không chờ thread non-daemon". (3) `WAITING (parking)` trong `DelayedWorkQueue.take()` (queue rỗng nên chờ không hẹn giờ). (4) `rate(job_fx_success_total[5m]) == 0`, kèm chú thích Micrometer thêm hậu tố `_total`. (5) Thống nhất theo Ví dụ đời thực. Trả lời mẫu: "5 chu kỳ liền", "rung sau khoảng 5 phút". Senior tip: "5 ngày", "quá 5 chu kỳ". |

- Writer (Claude) sửa (1) và (2). Reviewer đối kháng (Claude) kiểm lại từng khẳng định trong id và sửa thêm (3), (4), (5). Không còn chỗ nào nói Spring chỉ gọi `shutdown()`, hay JVM chờ thread non-daemon.
- Mã nguồn reviewer tự tải lại để đối chiếu: `ExecutorConfigurationSupport`, `ThreadPoolTaskExecutor`, `ThreadPoolTaskScheduler`, `ExecutorLifecycleDelegate` ở v6.0.23, v6.1.3, v6.1.4, 6.1.x, 6.2.x và main. `AbstractApplicationContext.doClose` (thứ tự: ContextClosedEvent, rồi lifecycle stop, rồi destroyBeans) và `DefaultLifecycleProcessor`. Phía Boot: `TaskExecutorBuilder`/`TaskSchedulerBuilder` v3.1.12; `ThreadPoolTaskExecutorBuilder`/`ThreadPoolTaskSchedulerBuilder` v3.5.0 và v4.0.0 (await-termination map sang `setWaitForTasksToCompleteOnShutdown`, period map sang `setAwaitTermination*`). `TaskExecutionProperties`/`TaskSchedulingProperties` v3.5.0 và v4.0.0; `LifecycleProperties` (30s); `TaskExecutorConfigurations`/`TaskSchedulingConfigurations` (VIRTUAL thì dùng SimpleAsync*); `ServerProperties` v3.3.0 (IMMEDIATE) và v3.4.0 (GRACEFUL). Micrometer `PrometheusNamingConvention`: counter được thêm `_total`.
- Chạy thật trên JDK 17 với spring-context 7.0.10, timeout phase 2s. Pool 1 thread: task 1s đang chạy được chờ xong, Q1 bị interrupt ở bước destroy. Task 5s bị interrupt ở khoảng 2s. Pool 2 thread: cả queue chạy xong trong phase stop, nên nội dung chỉ ghi "không được đảm bảo". Có await kèm period: chạy hết queue. Chỉ bật await: close() trả về ngay (active=1, queue=4). Lúc context đóng, TPTE nhận task mới; TPTS từ chối (TaskRejectedException) và không lên lịch lại fixedRate. TPTS có await: lần chạy đang dở được chờ, không có lần chạy mới. System.exit kèm hook: thread non-daemon bị cắt. STPE với job ném NPE: worker ở WAITING khi queue rỗng, chỉ TIMED_WAITING khi queue còn task khác.
- Số object QUESTIONS: 249 trước, 249 sau. Chỉ đổi `js/data/q-concurrency-jvm.js` (trong id concurrency-020) và `js/data/index-light.js` (sinh lại).

