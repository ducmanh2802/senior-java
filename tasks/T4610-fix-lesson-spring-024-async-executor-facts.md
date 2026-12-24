# T4610 — Sửa applicationTaskExecutor, property bịa và core/max/queue trong lesson-spring-024

Status: TODO
Agent: claude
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
