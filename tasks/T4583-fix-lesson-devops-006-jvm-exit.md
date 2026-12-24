# T4583 — Sửa khẳng định sai "JVM chờ thread non-daemon" sau SIGTERM trong lesson-devops-006

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/lessons-devops.js`

## Bối cảnh
Reviewer của T4576 (commit 234c5d7d) phát hiện lỗi trong bài cũ `lesson-devops-006`, mục "Bên trong JVM: Spring đóng context theo thứ tự nào?". Bước 5 viết: "Mọi thread non-daemon kết thúc → JVM thoát."

Câu này sai với trường hợp mà bài đang dạy (Pod nhận SIGTERM):
- SIGTERM (hoặc `System.exit`) khởi động shutdown sequence. Javadoc `Runtime.addShutdownHook` mô tả: JVM chạy mọi shutdown hook đồng thời, theo thứ tự không xác định; khi hook cuối cùng xong thì JVM **halt**. Thread daemon và non-daemon vẫn chạy trong lúc hook chạy, nhưng JVM **không chờ** chúng. Thread non-daemon còn sống sẽ bị dừng đột ngột, khối `finally` của nó không chạy.
- Spring Boot đóng context (graceful shutdown, `@PreDestroy`, đóng pool) **bên trong** shutdown hook (`SpringApplicationShutdownHook`). Vì vậy việc nào cần xong trước khi thoát phải được chờ trong lúc context đóng, không thể trông vào "chờ thread non-daemon".
- "JVM chờ mọi thread non-daemon" chỉ đúng khi thoát **bình thường**: `main` trả về và không ai gọi `System.exit`. Khi đó thread `DestroyJavaVM` chờ thread non-daemon cuối cùng. Bài gốc đã lẫn hai trường hợp này.
- Reviewer đã kiểm bằng JDK 17: gọi `System.exit(143)` khi còn một thread non-daemon đang chạy. Process thoát ngay với mã 143, thread kia không chạy xong.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/lessons-devops.js lesson-devops-006`. KHÔNG đọc cả file.
2. Sửa bước 5 cho đúng. Gợi ý: "Shutdown hook cuối cùng (trong đó Spring đóng context) chạy xong → JVM halt ngay, không chờ thread non-daemon còn lại. Việc chưa xong ở thread đó bị cắt ngang, finally không chạy." Có thể thêm một câu phân biệt với lúc `main` trả về bình thường.
3. Rà toàn bộ `lesson-devops-006` (body, explain của bài tập, check): chỗ nào nói hoặc ngụ ý JVM chờ thread non-daemon sau SIGTERM hoặc `System.exit` thì sửa luôn. Chỉ sửa trong `lesson-devops-006`.
4. Không đổi cấu trúc bài, không viết lại phần đúng, không đổi bài tập hay test (trừ khi explain của bài tập nói sai điều trên).

## Luật
- Chỉ sửa `js/data/lessons-devops.js`, chỉ trong id `lesson-devops-006`; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4583-fix-lesson-devops-006-jvm-exit.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: ghi câu cũ → câu mới, và mọi chỗ khác đã sửa trong bài.

## Notes

## Notes (Claude, 2026-12-25)

- Chỉ sửa `lesson-devops-006` trong `js/data/lessons-devops.js`, không thêm id mới. Số object trước và sau đều là 35.
- Field đã đổi:
  - `body`: 8480 → 10298 ký tự
  - `check[0].q`: 204 → 232
  - `check[0].explain`: 426 → 437
- Giữ nguyên: bài tập, test, reference, check[1], check[2].

**Phần writer (đúng yêu cầu task):**
- Câu cũ (bước 5, mục "Bên trong JVM: Spring đóng context theo thứ tự nào?"): "5. Mọi thread non-daemon kết thúc → JVM thoát."
- Câu mới: "5. **Hook cuối cùng xong → JVM halt ngay, không chờ thread non-daemon.** Bước 2–4 đều chạy **bên trong** shutdown hook của Spring Boot ({{SpringApplicationShutdownHook}}). Khi hook này chạy xong (gồm cả {{context.close()}}) và mọi hook khác cũng xong, JVM dừng hẳn với exit code 143 (128 + 15, tức SIGTERM). Thread nào còn sống lúc đó, daemon hay non-daemon, đều bị cắt ngang tại chỗ: việc đang làm dở bị mất, khối {{finally}} không chạy. Vì vậy việc nào cần xong trước khi thoát (thread pool tự tạo, consumer tự quản lý) phải được chờ **ngay trong lúc context đóng**, tức trong {{@PreDestroy}} hoặc trong {{stop()}} của một bean {{SmartLifecycle}}, bằng mẫu drain ở mục dưới."
- Ngay sau bước 5, thêm hộp "> Đừng lẫn với lúc thoát **bình thường**: …". Hộp này phân biệt hai trường hợp:
  - {{main}} trả về: thread {{DestroyJavaVM}} chờ thread non-daemon cuối cùng kết thúc rồi mới chạy hook.
  - SIGTERM hoặc {{System.exit}}: thread non-daemon chỉ chạy tiếp trong lúc hook còn chạy.
  - Hộp ghi kèm kết quả kiểm chứng JDK 17 và giải thích vì sao pool trong bài tập dùng thread daemon.
- Writer đã rà các chỗ còn lại: flow "exit 143", ngân sách grace period, bẫy {{System.exit}} trong shutdown hook, comment daemon trong starter, explain bài tập, 3 câu check. Không chỗ nào khác ngụ ý JVM chờ thread non-daemon sau SIGTERM/{{System.exit}}.

**Phần reviewer:**
- Phần writer đúng. Đã đối chiếu với:
  - Javadoc JDK 17 của {{Runtime.exit}} ("blocks indefinitely" nếu gọi khi hook đang chạy) và {{Runtime.addShutdownHook}} ("When all the hooks have finished it will then halt").
  - Mã nguồn JDK 17: {{Terminator}} gọi {{Shutdown.exit(sig.getNumber() + 0200)}}, ra 143; {{Shutdown.exit}} chạy runHooks rồi halt; {{Shutdown.shutdown()}} là hàm DestroyJavaVM gọi.
  - {{SpringApplicationShutdownHook}}: vẫn có ở Boot 4.0.x, tên thread là "SpringApplicationShutdownHook", {{run()}} gọi closeAndWait, tức là {{context.close()}}.
- Tự chạy lại thí nghiệm bằng JDK 17.0.12, file riêng Rev.java trong thư mục tạm:
  - {{System.exit(143)}} khi worker non-daemon đang sleep 3 s và hook ngủ 0,5 s: mã 143, thoát ngay sau khi hook xong. Worker không in "done", cũng không in dòng trong finally.
  - Không có hook: mã 143 ngay lập tức. Ghi chú cũ "khoảng 0,5 s sau khi hook chạy xong" không chính xác, vì 0,5 s là thời gian hook tự ngủ.
  - SIGTERM giả lập bằng {{sun.misc.Signal.raise(TERM)}}: mã 143, kết quả như trên.
  - {{main}} trả về: danh sách thread có "DestroyJavaVM" (non-daemon); worker chạy xong cả finally rồi hook mới chạy; mã 0.
  - Pool non-daemon đang rảnh, không shutdown: JVM vẫn sống sau 3 s.
  - {{App.code.assemble}} không chèn {{System.exit}}, nên câu "chương trình test kết thúc bằng main trả về" đúng.
- Sửa thêm 2 lỗi có sẵn từ trước trong cùng id:
  1. check[0]
     - Câu cũ: "Một request mất 25 giây đang chạy khi Pod bị xoá."
     - Câu mới: "Đúng lúc app nhận SIGTERM, một request vẫn còn cần thêm 25 giây nữa mới xong."
     - Lý do: request đã chạy từ trước t=0 thì xong trước t=25 s, mà SIGKILL tới ở t=30 s, nên đề mâu thuẫn với đáp án 1.
     - Explain: "không đủ cho request 25 giây" thành "không đủ cho 25 giây mà request còn cần".
  2. Bước 4
     - Câu cũ: "{{ThreadPoolTaskExecutor}} theo mặc định **không chờ**: nó gọi {{shutdownNow()}} — task đang chạy bị interrupt, task trong queue bị bỏ. Muốn chờ phải bật {{await-termination}} như trên (tương ứng {{setWaitForTasksToCompleteOnShutdown(true)}} + {{setAwaitTerminationSeconds}})."
     - Câu mới: "{{ThreadPoolTaskExecutor}} với mặc định {{waitForTasksToCompleteOnShutdown=false}} gọi {{shutdownNow()}} ở bước này: task còn chạy bị interrupt, task còn trong queue bị bỏ. Tới Spring Framework 6.0 (Boot ≤ 3.1) executor **không chờ** gì trước lời gọi đó. Từ 6.1 (Boot 3.2+) executor là một bean SmartLifecycle nên ở bước 3 nó chờ các task **đang chạy** xong, tối đa {{timeout-per-shutdown-phase}}, rồi mới tới {{shutdownNow()}}. Muốn chạy hết cả task trong queue thì bật {{await-termination}} như trên (tương ứng {{setWaitForTasksToCompleteOnShutdown(true)}} + {{setAwaitTerminationSeconds}}): khi đó executor gọi {{shutdown()}} thay cho {{shutdownNow()}} rồi chờ tối đa {{await-termination-period}}."
     - Căn cứ: mã nguồn ExecutorConfigurationSupport bản 6.0.x, 6.1.x, main và Javadoc 6.1.x.
     - Không viết "ngừng nhận task mới", vì từ 6.1.4 strictEarlyShutdown của ThreadPoolTaskExecutor mặc định là false.

| id | lỗi | đã sửa |
|---|---|---|
| lesson-devops-006 | (1) Bước 5 "Mọi thread non-daemon kết thúc → JVM thoát." lẫn thoát bình thường ({{main}} trả về) với shutdown do SIGTERM/{{System.exit}}; (2) check[0]: request 25 s "đang chạy khi Pod bị xoá" xong trước t=25 s, sớm hơn SIGKILL ở t=30 s, mâu thuẫn đáp án; (3) bước 4: "ThreadPoolTaskExecutor mặc định không chờ, gọi shutdownNow()" chỉ đúng tới Spring 6.0 | (1) Writer viết lại bước 5 (halt sau hook cuối, exit 143, thread bị cắt, finally không chạy, drain trong {{@PreDestroy}}/{{SmartLifecycle}}) và thêm hộp phân biệt với {{main}} trả về; (2) reviewer đổi đề thành "còn cần thêm 25 giây" lúc nhận SIGTERM, sửa một cụm trong explain; (3) reviewer tách theo phiên bản 6.0 / 6.1+, ghi rõ await-termination đổi {{shutdownNow()}} thành {{shutdown()}} + chờ |

Follow-up (lỗi cùng loại ngoài id của task, đã mở task mới): T4605 cho lesson-devops-023 (bước 4 và bước 5), lesson-devops-030 (mục Bẫy: "Thread non-daemon giữ JVM sống", chữ tiếng Đức "getötet") và explain quanh dòng 7298; T4606 cho devops-017 trong q-devops.js (ô ThreadPoolTaskExecutor "Mặc định không chờ task đang chạy").

