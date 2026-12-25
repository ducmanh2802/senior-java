# T4610 — Sửa applicationTaskExecutor, property bịa và core/max/queue trong lesson-spring-024

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/lessons-spring.js`

## Bối cảnh
Writer và reviewer của T4608 (commit b18eeab1) đã kiểm sources Spring Boot 3.1.12–4.0.11 và tìm thấy trong `lesson-spring-024` (bài @Async) các lỗi dưới đây. Chúng ngoài phạm vi T4608 (task đó chỉ sửa bullet shutdown) nên chưa được sửa.

1. **Executor mặc định của @Async khi có Boot.** Bài nói Boot chỉ tạo `applicationTaskExecutor` khi có config `spring.task.execution`, ngoài ra @Async dùng `SimpleAsyncTaskExecutor`. Câu này sai với Boot 3.x/4.x.
   - `TaskExecutorConfigurations` tạo `applicationTaskExecutor` (một `ThreadPoolTaskExecutor`, alias `taskExecutor`, `@Lazy`) mỗi khi người dùng không khai báo bean `Executor`, không cần config gì.
   - Pool mặc định: core 8, max và queue đều là `Integer.MAX_VALUE`.
   - Từ Boot 3.2, bật virtual threads (`spring.threads.virtual.enabled=true`) thì bean này là `SimpleAsyncTaskExecutor` chạy virtual thread. Từ 3.5 có thêm `spring.task.execution.mode=force`.
   - `SimpleAsyncTaskExecutor` chỉ là fallback của Spring thuần (không có Boot) khi không có bean `TaskExecutor` nào.
   - Bài sai ở 6 chỗ: đoạn "### Executor", bước 2 của "### @Async hoạt động thế nào", bullet đầu của "Lỗi hay gặp", tiền đề của "Ví dụ đời thực", câu 2 của "Liên hệ phỏng vấn", và `check[1]`. `check[1]` lấy đáp án là `SimpleAsyncTaskExecutor`, và option "core=10" sai số.
2. **Property bịa:**
   - `spring.task.execution.pool.rejected-execution-handler=CallerRunsPolicy` (trong "Ví dụ đời thực") không có trong `TaskExecutionProperties` hay `ThreadPoolTaskExecutorBuilder` từ 3.1 tới 4.0. Muốn CallerRunsPolicy thì dùng bean customizer (`ThreadPoolTaskExecutorCustomizer` gọi `setRejectedExecutionHandler`) hoặc tự khai báo bean.
   - `spring.task.execution.pools.*` (câu 5 "Liên hệ phỏng vấn") không tồn tại. Chỉ có `pool`, `simple`, `shutdown`, `mode`, `thread-name-prefix`.
3. **Phép tính trong "Ví dụ đời thực":** "5000 × 2 = 10.000 thread đồng thời" lẫn đơn vị phút với giây. 5000 request/phút ≈ 83/s, nhân 2 s ≈ 167 thread đồng thời.
4. **core/max/queue cho IO-bound** (bảng và yaml: core 20 / max 200 / queue 1000+): `ThreadPoolExecutor` chỉ tạo thêm thread vượt core khi queue đã đầy. Pool sẽ đứng ở 20 thread tới khi có 1000 task chờ, nên max-size gần như vô tác dụng. Sửa lời khuyên cho đúng: queue nhỏ hoặc bounded vừa phải để max có tác dụng, hoặc đặt core = max và dùng `allowCoreThreadTimeOut`.
5. **Cách sửa self-invocation số 2** tên "TransactionTemplate / TaskExecutor thủ công": `TransactionTemplate` không liên quan tới @Async. Sửa thành gọi `TaskExecutor` thủ công, hoặc tách bean.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/lessons-spring.js lesson-spring-024`. KHÔNG đọc cả file.
2. Kiểm lại từng ý bằng sources thật: tải jar `spring-boot-autoconfigure` 3.x/4.x từ Maven Central vào thư mục tạm, xem `TaskExecutorConfigurations` và `TaskExecutionProperties`. Có thể chạy thử bằng JDK 17.
3. Sửa đúng các chỗ trên. Với `check[1]`: vẫn 4 options khác nhau, `answer` hợp lệ, explain giải thích vì sao từng phương án sai. Ghi rõ phiên bản khi hành vi khác nhau (3.1 / 3.2+ / 3.5+).
4. Giữ bullet shutdown vừa sửa ở T4608. Không đổi bài tập hay test. Nếu đụng tới bài tập thì chạy `node scripts/test-lessons.js lesson-spring-024`.

## Luật
- Chỉ sửa `js/data/lessons-spring.js`, chỉ trong id `lesson-spring-024`; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/lessons-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4610-fix-lesson-spring-024-async-executor-facts.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`, mỗi chỗ sửa một dòng.

## Notes

T4610 (Claude writer + reviewer đối kháng): sửa `lesson-spring-024`. Mọi lần ghi đều qua `qtool apply`: writer dùng 3 patch, reviewer 1 patch gồm 5 fix. Số object là 48 trước và 48 sau. So với HEAD chỉ `body` và `check` của id này đổi; bài tập, test và bullet shutdown của T4608 giữ nguyên. Body từ 11366 lên 22537 ký tự.

Đã kiểm bằng sources thật: spring-boot-autoconfigure 3.0.13/3.1.12/3.2.0/3.2.12/3.4.13/3.5.0/3.5.16/4.0.0/4.0.11/4.2.1, spring-boot 3.1.12–4.2.1, spring-aop/spring-context 6.0.23–7.0.12, actuator-autoconfigure 3.3.13/3.5.16, spring-boot-micrometer-metrics 4.0.11, micrometer-core 1.13.0/1.15.12/1.16.10/1.18.1. Đã chạy app Boot thật 3.4.13, 3.5.16 và 4.0.11 trên JDK 17. Kết quả:
- Mặc định @Async chạy trên `task-N`: pool core 8, max và queue = `Integer.MAX_VALUE`.
- Alias `taskExecutor` có ở 3.0–3.4, bỏ từ 3.5. Từ 3.5 Boot đăng ký `AsyncConfigurer`. Từ 4.0 Boot còn bọc `AsyncConfigurer` của người dùng.
- Một bean `ThreadPoolTaskExecutor` thì chạy `cpu-N`. Một bean + `@EnableScheduling` hoặc hai bean thì rơi về `SimpleAsyncTaskExecutor-N`, kèm log INFO "More than one TaskExecutor bean found…" (category `AnnotationAsyncExecutionInterceptor`).
- `mode=force`: 3.5/4.0 dùng `task-N`, 3.4 bỏ qua property này.
- Customizer gắn `CallerRunsPolicy`: task 5 và 6 chạy trên thread `main` (3.5.16 và 4.0.11).
- Micrometer không có metric cho task bị từ chối.
- Thông báo OOM của JDK 17 lấy từ chuỗi trong `jvm.dll`.

Demo `ThreadPoolExecutor` trong bài chạy JDK 17 ba lần, kết quả luôn là "20 thread, 180 chờ" và "150 thread, 50 chờ".

| id | câu sai | đã sửa thành |
|---|---|---|
| lesson-spring-024 | Bước 2 "@Async hoạt động thế nào": executor mặc định là SimpleAsyncTaskExecutor | Dùng executor ghi trong @Async("tên"), không có thì dùng executor mặc định. Với Boot, mặc định là `applicationTaskExecutor` (ThreadPoolTaskExecutor). SimpleAsyncTaskExecutor chỉ là fallback khi không tìm ra executor nào (Spring thuần) |
| lesson-spring-024 | Cách sửa self-invocation số 2 "TransactionTemplate / TaskExecutor thủ công" | "Gọi TaskExecutor thủ công" (`taskExecutor.execute(() -> …)`). Ghi chú: exception không đi qua AsyncUncaughtExceptionHandler |
| lesson-spring-024 | Đoạn "### Executor": Boot chỉ tạo applicationTaskExecutor khi có config, mặc định SimpleAsyncTaskExecutor | Mục mới "### Executor mặc định". Bean được tạo khi chưa có bean Executor nào, @Lazy, core 8, max/queue `Integer.MAX_VALUE`, keep-alive 60s, allow-core-thread-timeout=true, thread `task-N`. Bảng phiên bản 3.0–3.1 / 3.2–3.4 (virtual threads, `simple.concurrency-limit`) / 3.5+ và 4.x (bỏ alias, AsyncConfigurer, `mode=force`). Hệ quả: pool kẹt ở 8 thread. SimpleAsyncTaskExecutor chỉ là fallback |
| lesson-spring-024 | Bảng, hàng IO-bound: core nhỏ, max 200–500, queue 1000+ | core = max tính theo Little's law, kèm allowCoreThreadTimeOut; queue bounded và nhỏ. Nếu core < max thì queue phải nhỏ, vì chỉ tạo thread vượt core khi queue đã đầy |
| lesson-spring-024 | Bảng, hàng Hỗn hợp: chỉ nói tách 2 bean | Thêm lời nhắc phải chỉ định executor mặc định |
| lesson-spring-024 | yaml core 20 / max 200 / queue 1000; câu "khai báo thêm @Bean cpuExecutor" | Thêm thứ tự core → queue → max → reject và demo JDK 17 có kết quả chạy thật. yaml mới: core = max = 200, queue 500. Ghi rõ không có property rejected-execution-handler, dùng ThreadPoolTaskExecutorCustomizer (3.2+; 3.1 là TaskExecutorCustomizer). Cảnh báo: khai báo bean Executor riêng làm Boot không tạo applicationTaskExecutor (3.5+ giữ lại bằng `mode=force`) |
| lesson-spring-024 | Lỗi hay gặp, bullet 1: SimpleAsyncTaskExecutor mặc định, 100 thread/s dẫn tới OOM | "Không biết @Async chạy trên executor nào". Boot mặc định 8 thread, queue vô hạn. Chỉ nổ thread khi rơi về fallback (kèm log INFO thật). Số thread ≈ tốc độ × thời gian, ví dụ 100/s × 30 s ≈ 3000. Thông báo OOM theo JDK 17 |
| lesson-spring-024 | Lỗi hay gặp, bullet queue: queueCapacity 1000–10000 | Queue vô hạn chính là mặc định của applicationTaskExecutor và của `new ThreadPoolTaskExecutor()` (core 1). Sửa: queue bounded đủ nhỏ để max có tác dụng, gắn CallerRunsPolicy bằng setRejectedExecutionHandler hoặc customizer |
| lesson-spring-024 | Ví dụ đời thực: tiền đề SimpleAsyncTaskExecutor, phép tính "5000 × 2 = 10.000" lẫn phút với giây, property bịa rejected-execution-handler | Kịch bản Boot 3.3 dùng executor mặc định 8 thread. Cần 83/s × 2 s ≈ 167 email chạy đồng thời. 8 thread chỉ gửi 4 email/s = 240/phút, queue tăng 4760/phút. Sau 10 phút queue ≈ 47.600 task, chờ ≈ 198 phút. Sự cố kép: deploy giữa chừng làm mất task trong queue. Xử lý: timeout SMTP, core = max = 200, queue 2000 (chờ tối đa ≈ 20 s), customizer gắn CallerRunsPolicy, outbox |
| lesson-spring-024 | Liên hệ phỏng vấn câu 2: mặc định là SimpleAsyncTaskExecutor | applicationTaskExecutor core 8, max/queue MAX. 3.2+ có virtual threads, 3.5+ có `mode=force`. SimpleAsyncTaskExecutor chỉ là phương án cuối |
| lesson-spring-024 | Liên hệ phỏng vấn câu 3: IO-bound core nhỏ, max lớn, queue lớn | core = max theo Little's law, allowCoreThreadTimeOut, queue bounded nhỏ. Giải thích vì sao core nhỏ + queue lớn làm max vô tác dụng |
| lesson-spring-024 | Liên hệ phỏng vấn câu 4: "implement handle(...) đăng ký bean" | `handleUncaughtException(...)`, trả về từ `AsyncConfigurer.getAsyncUncaughtExceptionHandler()`. Spring không tự nhặt bean handler đứng riêng |
| lesson-spring-024 | Liên hệ phỏng vấn câu 5: `spring.task.execution.pools.*` (không tồn tại) | Boot không có property cho nhiều pool. Từ 3.2 dựng các bean bằng ThreadPoolTaskExecutorBuilder được inject; nhớ chọn executor mặc định |
| lesson-spring-024 | Senior tip: "đo active/rejected/queue qua Micrometer" | Micrometer không có metric cho task bị từ chối, phải tự đếm trong RejectedExecutionHandler. Dấu hiệu: `executor.pool.size` đứng ở 8 trong khi `executor.queued` tăng |
| lesson-spring-024 | `check[1]`: đáp án SimpleAsyncTaskExecutor, option "core=10" sai số | Câu hỏi ghi rõ Boot 3.x, Java 17, không bật virtual threads. 4 option mới, `answer: 2` (applicationTaskExecutor core 8, max/queue MAX). Explain nói vì sao từng phương án sai |
| lesson-spring-024 | (review) Đoạn "Muốn thêm pool riêng": "@Async… tức chính cpuExecutor" | "chạy trên cpuExecutor nếu nó là bean TaskExecutor duy nhất", kèm bẫy `@EnableScheduling`: Boot tạo `taskScheduler` (ThreadPoolTaskScheduler cũng là TaskExecutor), nên một cpuExecutor + @EnableScheduling đã rơi về SimpleAsyncTaskExecutor. Đã chạy thật trên 3.4.13, 3.5.16, 4.0.11 |
| lesson-spring-024 | (review) Đoạn cuối "Executor mặc định": "tự khai báo từ hai bean executor trở lên" | Executor riêng + từ hai bean TaskExecutor: hai pool, hoặc một pool cộng `taskScheduler` của @EnableScheduling |
| lesson-spring-024 | (review) Lỗi hay gặp, bullet 1: "app Boot tự khai báo hai bean executor" | Sửa như dòng trên (hai pool, hoặc một pool + taskScheduler) |
| lesson-spring-024 | (review) Bảng phiên bản, hàng "3.5+ và 4.x" gộp hai bản như nhau | Thêm: có AsyncConfigurer riêng mà `getAsyncExecutor()` trả null thì 4.x vẫn dùng applicationTaskExecutor (Boot bọc AsyncConfigurer), còn 3.5.x lùi về cách tìm mặc định nên có taskScheduler là rơi về SimpleAsyncTaskExecutor. Chạy thật: 3.4.13 ra task-N, 3.5.16 ra SimpleAsyncTaskExecutor-N, 4.0.11 ra task-N |
| lesson-spring-024 | (review) Liên hệ phỏng vấn câu 4: AsyncConfigurer chỉ trả handler | Thêm lưu ý: trên Boot 3.5.x nên override luôn `getAsyncExecutor()` để trả applicationTaskExecutor |

Gate: `node --check` OK; `qtool check js/data/lessons-spring.js lesson-spring-024` → `check: OK for lessons-spring.js`; `build-light-index` đã chạy lại; `validate.js` → `OK — không có lỗi.`; `check-owned` → `check-owned: OK (js/data/lessons-spring.js)`; `test-lessons.js lesson-spring-024` → `RESULT 6/6`, `Lesson exercises OK: 1/1`.

