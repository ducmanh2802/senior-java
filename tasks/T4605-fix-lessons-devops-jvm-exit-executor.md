# T4605 — Sửa "JVM chờ thread non-daemon sau SIGTERM" và "ThreadPoolTaskExecutor mặc định không chờ" trong lesson-devops-023, 025, 030

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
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

T4605 (Claude): đã sửa lesson-devops-023, 025, 030 trong js/data/lessons-devops.js bằng qtool apply. Số object trước và sau đều là 35. Chỉ 3 id này đổi. Không đổi cấu trúc bài, không đổi starter/tests/reference. test-lessons: 023 được 9/9, 025 được 6/6, 030 được 5/5.

Đã kiểm chứng:
- Chạy JDK 17 thật. Gọi System.exit(143): process thoát mã 143 sau 0,6s, hook có chạy. Task trong pool non-daemon không in dòng "xong" hay "finally", task trong queue không chạy. main trả về + shutdown(): JVM chờ hết task (3,5s). main trả về mà không shutdown: JVM vẫn sống sau 8s.
- Javadoc Runtime.addShutdownHook (src.zip JDK 17): "When all the hooks have finished it will then halt". Terminator gọi Shutdown.exit(sig + 0200), nên SIGTERM cho exit 143.
- Source Spring Framework: ExecutorConfigurationSupport 6.0.x không implement SmartLifecycle. Bản 6.1.x có SmartLifecycle; khi waitForTasksToCompleteOnShutdown thì lateShutdown, nên stop() bị bỏ qua; awaitTerminationIfNecessary chỉ chờ khi > 0. ExecutorLifecycleDelegate.stop(callback) chờ executingTaskCount về 0.
- Source Spring Boot 3.4: ServerProperties có shutdown = GRACEFUL; LifecycleProperties mặc định 30s; TaskExecutorConfigurations: bật virtual thread thì là SimpleAsyncTaskExecutor. Trang docs graceful shutdown chỉ còn Jetty, Reactor Netty, Tomcat.

| id | câu sai | đã sửa thành |
|---|---|---|
| lesson-devops-023 | Bước 4: "ThreadPoolTaskExecutor mặc định **không chờ** (shutdownNow())… Muốn chờ phải bật await-termination", không ghi phiên bản | Mặc định gọi shutdownNow() ở bước destroy. Tới Spring 6.0 (Boot ≤ 3.1) không chờ gì. Từ 6.1 (Boot 3.2+) executor là SmartLifecycle, chờ task đang chạy ở bước 3, tối đa timeout-per-shutdown-phase. Muốn chạy hết queue: await-termination=true KÈM await-termination-period (gọi shutdown() thay cho shutdownNow() rồi chặn chờ). Thiếu period thì không chặn chờ (từ 6.1 bỏ luôn bước chờ ở phase stop), task vẫn bị cắt khi JVM halt |
| lesson-devops-023 | Bước 5: "Mọi thread non-daemon kết thúc → JVM thoát." | "Hook cuối cùng xong → JVM halt ngay, không chờ thread non-daemon". Bước 2–4 chạy trong SpringApplicationShutdownHook; exit 143; thread còn sống bị cắt tại chỗ, finally không chạy; phải drain trong @PreDestroy/SmartLifecycle.stop(). JVM chỉ chờ khi thoát bình thường |
| lesson-devops-023 | Dòng thời gian: "4. destroy bean: executor chờ task" + "t≈25s JVM thoát" | "executor gọi shutdownNow() (mặc định)" + "mọi shutdown hook xong → JVM halt ngay, không chờ thread non-daemon (exit code 143…)" |
| lesson-devops-023 | Flow: "ExecutorService drain…", "JVM thoát sau mọi phase", chú thích "rồi JVM thoát" | Node "Executor tắt, HikariCP đóng pool" và "Hook xong thì JVM halt ngay"; chú thích ghi rõ JVM halt, không chờ thread non-daemon |
| lesson-devops-023 | Bảng Ba tầng: "server.shutdown=graceful, …, task.execution.shutdown.await-termination" | "server.shutdown=graceful (mặc định từ Boot 3.4)", thêm tiền tố "spring.task.execution.shutdown.await-termination" |
| lesson-devops-023 | Ví dụ đời thực: "10 + 60 = 70s > 60s → hơi chật" (thiếu đóng pool và dự phòng) | "tổng xấu nhất 10 + 3 × 20 + 5 + 5 = 80s > 60s → SIGKILL có thể tới trước khi đóng pool xong" |
| lesson-devops-023 | explain bài tập: "huỷ cưỡng bức để JVM thoát kịp trước SIGKILL"; "tránh chồng'effet lên worker" | "chờ có hạn để shutdown hook kịp xong trước SIGKILL; hết hạn thì interrupt để task còn cơ hội dọn dẹp thay vì bị cắt ngang khi JVM halt"; "tránh dồn ứ việc lên worker khi pool kết nối cạn" |
| lesson-devops-023 | prompt bài tập: "kết nối sẵn sẵn" | "kết nối có sẵn" |
| lesson-devops-023 | check[0] (reviewer): đề không nêu timeout-per-shutdown-phase mà explain khẳng định "SIGKILL đến trước (exit 137)"; với mặc định 30s, Spring thôi chờ ở t≈40s và JVM halt (exit 143), mâu thuẫn với bước 3/5 | q thêm "{{spring.lifecycle.timeout-per-shutdown-phase}} đặt 60s" (answer vẫn 1); explain: SIGKILL tới ở t=60s; nếu để mặc định 30s thì request bị cắt sớm hơn ở t≈40s do JVM halt (exit 143), không đợi tới SIGKILL |
| lesson-devops-025 | goals[0]: "thread pool riêng và scheduler không tự dừng nếu không bật chờ task" | Sau SIGTERM, task trong pool tự tạo bị cắt ngang khi JVM halt (JVM không chờ non-daemon); ThreadPoolTaskExecutor chờ tới đâu tuỳ Spring 6.0 hay 6.1+ và await-termination |
| lesson-devops-025 | Thân bài (reviewer): goals[0] hứa nội dung về ThreadPoolTaskExecutor theo phiên bản nhưng body không có | Thêm đoạn cuối mục đầu: applicationTaskExecutor (khi chưa bật virtual thread) mặc định shutdownNow() lúc destroy; 6.0 không chờ; 6.1+ chờ task đang chạy ở phase stop, tối đa timeout-per-shutdown-phase; muốn chạy hết hàng đợi thì await-termination=true kèm await-termination-period; pool tự new không được hưởng |
| lesson-devops-025 | Thân bài: "nó **không tự dừng**: JVM chờ thread không-daemon mãi, Pod bị SIGKILL ở t=60s" | Spring không dừng, cũng không chờ; JVM halt khi hook xong (exit 143): task cắt ngang, finally không chạy, queue mất, Pod không treo tới SIGKILL; JVM chỉ chờ khi main trả về bình thường |
| lesson-devops-025 | Bước 3: "interrupt bị bỏ qua và Pod vẫn bị SIGKILL" | "task chạy tiếp tới khi hook xong và JVM halt, rồi bị cắt ngang mà không kịp dọn dẹp" (thêm rollback, ghi checkpoint) |
| lesson-devops-025 | Flow viết không dấu; node cuối "Process thoat" | Có dấu đầy đủ; node cuối "Hook xong, JVM halt" |
| lesson-devops-025 | "dù code đúng, job vẫn bị SIGKILL giữa chừng" | "coordinator hết hạn chờ thì hook kết thúc và JVM halt, còn nếu cố chờ quá grace period thì SIGKILL tới trước" |
| lesson-devops-025 | Bẫy: "Dùng thread không-daemon cho pool riêng → JVM không thoát." | Tưởng non-daemon giữ JVM sống là sai sau SIGTERM; đổi sang daemon cũng không cứu task; chỉ khi main trả về bình thường mà quên shutdown() thì mới treo |
| lesson-devops-025 | Ví dụ đời thực: "chờ 30s: 3 job xong, 2 còn chạy" (job 30s chờ 30s thì phải xong hết) + "chúng ghi log… commit offset chưa xong" | "chờ 20s: 3 job xong, 2 job mới bắt đầu nên còn chạy"; "coordinator ghi log, offset của 2 job này chưa commit" |
| lesson-devops-025 | Trả lời mẫu: "Thread pool riêng phải là bean…, hoặc đăng ký shutdown hook" | "đăng ký làm bean và drain trong @PreDestroy, vì sau SIGTERM JVM không chờ thread non-daemon: hook xong là JVM halt" |
| lesson-devops-025 | explain bài tập: "thread không-daemon làm JVM không thoát" | Chỉ treo khi main trả về (như bài test); trong app thật sau SIGTERM JVM không chờ mà cắt ngang task khi hook xong |
| lesson-devops-025 | check[0]: explain "…thread không-daemon giữ JVM sống → Pod bị SIGKILL"; option "Có, JVM tự dừng thread khi context đóng" mơ hồ | Viết lại thành tình huống (3 task còn ~20s, context đóng ~2s, grace 60s), vẫn 4 options. A: Spring tự tìm ExecutorService. B: JVM chờ non-daemon → SIGKILL. C (đúng): hook xong là JVM halt, task bị cắt, finally không chạy. D: JVM interrupt rồi chờ finally. answer 1→2; explain giải thích từng phương án và cách drain đúng |
| lesson-devops-025 | check[1] explain quá ngắn, không nói vì sao các phương án sai | Giải thích từng phương án, gồm "thread daemon không giúp gì vì sau SIGTERM JVM không chờ thread nào" |
| lesson-devops-030 | Bẫy: "Thread non-daemon giữ JVM sống… Grace period hết trước đó → SIGKILL." | Chỉ đúng khi thoát bình thường; sau SIGTERM JVM chạy hook rồi halt, việc dở bị cắt, finally không chạy, exit 143 chứ không treo tới SIGKILL; phải chờ trong @PreDestroy |
| lesson-devops-030 | Bẫy: "task đang chạy bị getötet khi container tắt" | "bị cắt ngang khi shutdown hook xong và JVM halt" |
| lesson-devops-030 | "server.shutdown=graceful là mặc định (nhưng nên khai báo rõ)" | "mặc định từ Spring Boot 3.4 (tới 3.3 mặc định là immediate)" |
| lesson-devops-030 | "Tomcat/Jetty/Undertow ngừng nhận kết nối mới, đóng keep-alive" | Tomcat, Jetty, Reactor Netty dừng ở tầng mạng; Undertow (chỉ tới Boot 3.x, Boot 4 đã bỏ) nhận kết nối nhưng trả 503 ngay |
| lesson-devops-030 | "Có thể chờ ExecutorService tự tạo bằng spring.task.execution.shutdown.await-termination…" | applicationTaskExecutor mặc định shutdownNow(); 6.0 không chờ, 6.1+ chờ task đang chạy ở phase stop; hết queue cần await-termination kèm period; property **không** áp dụng cho ExecutorService tự new |
| lesson-devops-030 | "graceful shutdown của Spring… không tự chờ executor tự tạo, task @Scheduled, thread non-daemon…" | "server.shutdown=graceful chỉ lo HTTP"; executor/thread/consumer tự viết không ai chờ: Spring không biết, JVM sau SIGTERM không chờ non-daemon; hook xong là halt |
| lesson-devops-030 | "đóng cột ngang" (goals[1], Tóm tắt, Trả lời mẫu); comment code không dấu và sai nghĩa ("Tu chap nhan…", "can can viec con lai"); prompt bài tập không dấu; câu thừa "Đây là câu trả lời khoảng 170 từ."; "không đề cập một linh tinh riêng lẽ" | "tắt đột ngột"; comment có dấu và đúng nghĩa ("Từ chối task mới, task đã nhận vẫn chạy tiếp", "interrupt các task còn lại"); prompt có dấu; bỏ câu thừa; "đừng kể từng ý rời rạc" |

Reviewer đối kháng: sửa thêm 2 lỗi (023 check[0], 025 thân bài so với goals[0]). Các dòng còn lại của writer khớp nội dung trong file và đúng kỹ thuật.

- Integrator: lesson-devops-030 check[2], phương án sai "Liveness proxy restart ứng dụng" sửa thành "Liveness probe restart ứng dụng" (lỗi gõ reviewer báo ở open_issues).

