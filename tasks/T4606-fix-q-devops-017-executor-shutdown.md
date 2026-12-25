# T4606 — Sửa ô "ThreadPoolTaskExecutor mặc định không chờ task đang chạy" trong devops-017

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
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

T4606 (Claude, writer + reviewer đối kháng): chỉ sửa `devops-017` trong `js/data/q-devops.js`, bằng `qtool apply` (writer 2 lần, reviewer 1 lần).
- Số object trước và sau đều là 309.
- Chỉ trường `a` (từ 9930 lên 13033 ký tự) và `follow[1]` thay đổi.
- `index-light.js` đã sinh lại.

| id | câu sai | đã sửa thành |
|---|---|---|
| devops-017 | Bảng "Những thứ Spring không tự xử lý", dòng ThreadPoolTaskExecutor: "Mặc định không chờ task đang chạy" (không ghi phiên bản) | "Mặc định gọi shutdownNow() lúc destroy: task còn trong queue bị bỏ, task đang chạy bị interrupt. Tới Spring Framework 6.0 (Boot ≤ 3.1) không chờ gì trước đó; từ 6.1 (Boot 3.2+) chờ ở phase stop tới khi không còn task nào đang chạy, tối đa timeout-per-shutdown-phase, nhưng không bảo đảm chạy hết queue". Cột cách xử lý thêm spring.task.execution.shutdown.await-termination=true kèm await-termination-period cho executor Boot tự cấu hình |
| devops-017 | Bảng không nói hành vi theo phiên bản, cũng không nói tác dụng của await-termination | Thêm đoạn "Chi tiết dòng ThreadPoolTaskExecutor" ngay dưới bảng: (1) shutdownNow() chạy ở bước destroy bean, sau mọi phase stop; bản 6.0 không chờ gì trước đó. (2) Từ 6.1, phase stop chờ tới khi không còn task đang chạy. Trong lúc chờ, worker vẫn lấy tiếp task trong queue. Phase kết thúc ngay khi số task đang chạy về 0, nên không bảo đảm chạy hết queue. (3) Bật await-termination: executor gọi shutdown() thay cho shutdownNow(), rồi chặn chờ tối đa await-termination-period tới khi mọi task, kể cả task trong queue, chạy xong. (4) Thiếu period thì executor không chặn chờ, và từ 6.1 mất luôn bước chờ ở phase stop. Hết hạn thì Spring chỉ log cảnh báo. Task dở bị cắt khi JVM halt |
| devops-017 | Bảng, dòng "Thread non-daemon": vấn đề ghi "JVM không thoát dù context đã đóng", cách xử lý ghi "đặt daemon hoặc join có timeout" | Đổi tên dòng thành "Thread tự tạo, kể cả non-daemon". Vấn đề: sau SIGTERM, JVM không đợi thread này; shutdown hook xong là halt, việc dở bị cắt ngang. Cách xử lý: thread kiểm tra cờ dừng hoặc interrupt; @PreDestroy báo dừng rồi join(millis). Đổi sang daemon không cứu được việc dở |
| devops-017 | Thuật ngữ: "Non-daemon thread: thread mà JVM phải chờ kết thúc mới thoát được." | JVM chỉ đợi thread non-daemon khi không ai yêu cầu tắt (main đã trả về, không có System.exit hay SIGTERM). Sau SIGTERM hoặc System.exit, JVM halt khi hook cuối cùng xong: việc dở bị cắt ngang, finally không chạy |
| devops-017 | Thuật ngữ SmartLifecycle chỉ kể web server và Kafka listener container | Thêm "và từ Spring Framework 6.1 cả ThreadPoolTaskExecutor" |
| devops-017 | Tóm tắt: "phải drain từng thành phần và đặt tổng thời gian…" | "phải drain từng thành phần ngay trong lúc context đóng (shutdown hook xong là JVM halt, không đợi thread non-daemon) và đặt tổng thời gian…" |
| devops-017 | Mục "Canh thời gian": công thức grace > preStop + timeout-per-shutdown-phase + buffer, khuyên "đặt 45–60 s". Công thức thiếu await-termination-period 15 s, trong khi cấu hình mẫu có dùng giá trị này | Công thức thêm await-termination-period. Giải thích thêm: timeout-per-shutdown-phase là hạn của từng phase (nhiều phase thì cộng dồn). Executor bật await-termination chờ ở bước destroy, nên phải cộng riêng. Ví dụ 10 + 20 + 15 + 10 = 55 s, đặt 60 s |
| devops-017 | Trả lời miệng 1 phút và Trả lời mẫu (2 chỗ giống nhau): "Nó không tự chờ executor tự tạo, task @Scheduled, thread non-daemon" (ngầm hiểu JVM chờ thread non-daemon); "executor chờ task hoàn tất"; câu thừa "Đây là câu trả lời khoảng 170 từ." | "ThreadPoolTaskExecutor từ Spring 6.1 tự chờ ở phase stop tới khi không còn task nào chạy, tối đa timeout-per-shutdown-phase, bản 6.0 trở về trước thì shutdownNow ngay, và cả hai đều không bảo đảm chạy hết hàng đợi. Pool và thread tự tạo thì không ai chờ: Spring Boot đóng context trong shutdown hook, hook xong là JVM halt, không đợi thread non-daemon". Câu về executor đổi thành "executor bật await-termination kèm 15 giây chờ để chạy hết hàng đợi". Bỏ câu thừa. Bài còn 213 từ |
| devops-017 | follow[1]: "Làm sao phát hiện thread non-daemon nào đang giữ JVM sống trong lúc shutdown?" (tiền đề sai) | "Sau SIGTERM, JVM có đợi thread non-daemon chạy xong không? Nếu Pod vẫn treo tới SIGKILL thì bạn tìm nguyên nhân thế nào?" |

**Reviewer sửa lỗi ở mốc 6.1+ trong bản writer.**
- Bản writer viết ba điều: "từ 6.1 chờ task **đang chạy** xong ở phase stop"; "cả hai bỏ task còn trong hàng đợi"; và ngầm cho rằng chỉ await-termination mới chạy task trong queue.
- Thực tế: sau ContextClosedEvent, `ExecutorLifecycleDelegate.beforeExecute` không chặn nữa. Bản 6.1.0–6.1.3 là do gọi `executor.shutdown()` sớm. Từ 6.1.4 là do `markShutdown()`.
- Vì vậy trong lúc phase stop chờ, worker vẫn lấy tiếp task trong queue ra chạy. Phase kết thúc khi `executingTaskCount` về 0 hoặc khi hết timeout.
- Đã sửa ở ô bảng, đoạn "Chi tiết", và câu tương ứng trong Trả lời miệng và Trả lời mẫu. Các dòng 1, 2 và 8 của bảng trên đã là bản cuối.

**Đã kiểm chứng**

Mã nguồn Spring Framework:
- `ExecutorConfigurationSupport` 6.0.x:
  - Không phải Lifecycle.
  - `destroy()` gọi `shutdownNow()` khi `waitForTasksToCompleteOnShutdown=false`.
  - `awaitTerminationIfNecessary` chỉ chờ khi giá trị > 0; quá hạn thì log WARN "Timed out while waiting for executor".
- 6.1.x, 6.2.x và main:
  - Executor là SmartLifecycle; `stop(callback)` chờ `executingTaskCount` về 0.
  - Bật `waitForTasksToCompleteOnShutdown` hoặc `acceptTasksAfterContextClose` thì executor chuyển sang `lateShutdown` và bỏ bước chờ ở phase stop.
  - `ThreadPoolTaskExecutor.strictEarlyShutdown` có từ 6.1.4, mặc định false.
- `AbstractApplicationContext.doClose` chạy theo thứ tự: ContextClosedEvent, rồi `lifecycleProcessor.onClose()`, rồi `destroyBeans()`.
  - Mỗi phase có hạn riêng. Mặc định của `DefaultLifecycleProcessor` 6.1.x là 30000 ms. Hết hạn thì log INFO.

Spring Boot:
- `ThreadPoolTaskExecutorBuilder` (3.2.x, 3.4.x, main) gán `await-termination` vào `setWaitForTasksToCompleteOnShutdown`, và `await-termination-period` vào `setAwaitTerminationMillis`.
- Boot main (4.x) vẫn có hai property này.
- `spring.lifecycle.timeout-per-shutdown-phase` mặc định 30 s.

JDK 17 (src.zip):
- `Terminator` bắt SIGTERM rồi gọi `Shutdown.exit(143)`.
- `Shutdown.exit` chạy `runHooks()` rồi `halt()`.

Thực nghiệm của reviewer: JDK 17.0.12, jar Spring thật 6.0.23, 6.1.14 và 7.0.10. Cấu hình: pool 2 thread, 8 task dài 200–500 ms, đóng context sau 50 ms.
- 6.0.23, cấu hình mặc định: 2 task đang chạy bị interrupt ngay, 6 task trong queue bị bỏ.
- 6.1.14 và 7.0.10, cấu hình mặc định, phase timeout 5 s: cả 8 task chạy xong trong phase stop.
- 6.1.14, 8 task cùng dài 300 ms: 1 trong 3 lần chạy, hai task xong cùng lúc nên phase kết thúc sớm. Task 3 bị interrupt, task 4–8 bị bỏ.
- 7.0.10, phase timeout 600 ms: task 5–6 bị interrupt, task 7–8 bị bỏ. Log INFO "Shutdown phase … ends with 1 bean still running after timeout of 600ms".
- Đi qua System.exit(143) và shutdown hook (6.0.23 và 6.1.14):
  - Chỉ bật `waitForTasksToCompleteOnShutdown`, không đặt period: task bị cắt, không in "done", không in "interrupted".
  - Đặt period 10 s: chạy hết 8 task.
- JDK thuần: pool non-daemon, task 3 s, hook 0,5 s, gọi System.exit(143).
  - Process thoát mã 143. Task không xong, finally không chạy, task trong queue không chạy.
  - Nếu main return bình thường, JVM đợi task xong rồi mới chạy hook.
- Thực nghiệm của writer cho kết quả khớp: task 5 s, hook 1 s, thoát mã 143 sau khoảng 1,3 s.

