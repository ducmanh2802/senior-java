# T4642 — Sửa phần Kafka và web server trong devops-017 (graceful shutdown trên Kubernetes)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-devops.js`

## Bối cảnh
Writer và reviewer của T4606 (commit cb55e083) đã sửa phần ThreadPoolTaskExecutor của devops-017. Họ ghi lại các lỗi dưới đây, ngoài phạm vi T4606 nên chưa sửa. Chỉ id **devops-017**.

1. **Ví dụ đời thực tự mâu thuẫn:**
   - Triệu chứng ghi "15–20 message Kafka bị mất (không có offset commit)".
   - Điều tra lại ghi "offset chưa commit → message bị redeliver sau rebalance". Offset chưa commit thì message được giao lại (xử lý trùng), không mất.
   - Kết quả ghi "0 message trùng/mất".
   - Phải chọn một câu chuyện nhất quán, có số liệu. Ví dụ:
     - mất thật: listener đẩy việc sang executor rồi trả về ngay, offset đã commit, sau đó {{shutdownNow()}} bỏ task trong hàng đợi; hoặc
     - trùng: record chưa commit bị SIGKILL cắt ngang, nên được xử lý lại.
2. **Thứ tự dừng sai trong Điều tra:** câu "Spring bắt đầu chờ request HTTP (t=0), nhưng Kafka listener container (SmartLifecycle phase mặc định) vẫn đang poll record" cần kiểm lại.
   - Listener container của Spring Kafka là SmartLifecycle với phase {{AbstractMessageListenerContainer.DEFAULT_PHASE}}; theo mã nguồn là {{Integer.MAX_VALUE - 100}}.
   - Graceful shutdown của web server trong Boot chạy ở phase thấp hơn ({{WebServerGracefulShutdownLifecycle}}).
   - Lúc đóng context, phase cao dừng trước, nên container Kafka dừng trước HTTP. Mỗi phase chờ tối đa {{spring.lifecycle.timeout-per-shutdown-phase}}.
   - Kiểm bằng javap hằng số phase của spring-kafka 3.x và Spring Boot 3.x/4.x, rồi viết lại timeline cho đúng.
3. **Bảng "Những thứ Spring không tự xử lý", dòng Kafka listener** ("Có thể còn record đang xử lý, commit sau khi context đóng"):
   - Container tự dừng có kiểm soát: chờ consumer thread xử lý xong record hoặc batch hiện tại, tối đa {{ContainerProperties.shutdownTimeout}} (kiểm giá trị mặc định), rồi commit offset theo AckMode trước khi đóng consumer.
   - Spring thật sự không lo: việc listener giao sang thread khác, record xử lý lâu hơn timeout, và JVM bị SIGKILL khi grace period quá ngắn.
   - Sửa dòng này cho đúng, hoặc chuyển nó sang bảng phù hợp.
4. **Cách xử lý trong Ví dụ:** {{spring.kafka.listener.idle-event-interval=5s}} "để detect idle" không liên quan tới shutdown. Bỏ đi, hoặc thay bằng cấu hình thật sự liên quan (ví dụ {{spring.kafka.listener.immediate-stop}}, nếu metadata Boot có).
5. **Mục "Spring graceful shutdown làm gì":**
   - "Tomcat/Jetty/Undertow ngừng nhận connection mới" sai với Undertow. Theo tài liệu Spring Boot, Undertow vẫn nhận connection nhưng trả 503 ngay. Boot 4 đã bỏ hỗ trợ Undertow.
   - Từ Boot 3.4, {{server.shutdown}} mặc định là graceful; trước đó mặc định là immediate. Ghi rõ phiên bản thay cho "vẫn nên khai báo rõ".

## Việc cần làm
1. Đọc bằng `node scripts/qtool.js show js/data/q-devops.js devops-017`. KHÔNG đọc cả file.
2. Kiểm từng khẳng định bằng mã nguồn hoặc javap:
   - Tải jar spring-kafka, spring-boot, spring-boot-autoconfigure (hoặc spring-boot-kafka cho Boot 4) từ Maven Central vào thư mục tạm riêng.
   - Dùng `"/c/Program Files/Java/jdk-17/bin/javap" -constants`.
   - Đọc `META-INF/spring-configuration-metadata.json` trong jar.
3. Sửa đúng 5 điểm trên. Giữ phần ThreadPoolTaskExecutor và công thức grace period mà T4606 đã sửa. Timeline, bảng, Ví dụ, Trả lời mẫu và Senior tip phải khớp nhau về số liệu.
4. Trả lời mẫu vẫn 150–220 từ. Nếu hai mục "Trả lời miệng 1 phút" và "Trả lời mẫu" trùng nhau thì sửa cả hai giống nhau, không xoá mục.

## Luật
- Chỉ sửa `js/data/q-devops.js`, chỉ id devops-017, ghi bằng `node scripts/qtool.js apply`. Số object trước và sau phải bằng nhau.
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/qtool.js check js/data/q-devops.js devops-017`; `node scripts/validate.js` → `OK — không có lỗi.` (lỗi ở file người khác thì ghi lại); `node scripts/check-owned.js tasks/T4642-fix-q-devops-017-kafka-shutdown.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `điểm | lỗi | đã sửa | nguồn kiểm chứng`.

## Notes

**devops-017** (T4642): chỉ sửa field `a` trong `js/data/q-devops.js`. Số object: 309 ở HEAD, 309 sau writer, 309 sau reviewer. `qtool added … HEAD` chỉ ra đúng devops-017. Độ dài `a`: 13033 ký tự ở HEAD, 18921 sau writer (2 lần `qtool apply`), 19105 sau reviewer (1 lần `qtool apply`, 2 fix). `follow` và `tags` giữ nguyên.

| điểm | lỗi | đã sửa | nguồn kiểm chứng |
|---|---|---|---|
| 1. Ví dụ đời thực | Tự mâu thuẫn: triệu chứng nói 15–20 message "mất", điều tra nói "redeliver sau rebalance", kết quả lại "0 trùng/mất". Ghi lỗi 503, trong khi Tomcat đóng cổng thì Ingress trả 502 | Viết lại thành một câu chuyện "mất" duy nhất. Bối cảnh: Boot 3.4 (Spring 6.2, spring-kafka 3.3). Listener đẩy việc sang `ledgerExecutor` (8 thread, không cấu hình shutdown) rồi trả về ngay, nên AckMode BATCH commit offset trước khi việc xong. Grace 30 s, không có preStop, Pod bị SIGKILL ở giây 30 (exit 137). Hàng đợi 660–740 task, 8 thread × 400 ms chỉ chạy kịp khoảng 600, nên mỗi Pod mất 70–150, mỗi rollout mất 400–900, kèm 3–5 lỗi 502 (POST tới cổng đã đóng). Cách sửa: xử lý đồng bộ, 48 partition, concurrency 8 mỗi Pod, ack-mode=record, immediate-stop, eventId unique, preStop drain + sleep 10 s, grace 60 s, phase 20 s, executor gửi thông báo await-termination 15 s. Kết quả qua 10 rollout với k6 200 RPS: 0 lỗi 5xx, 0 SIGKILL, mỗi Pod dừng trong 12–15 s (exit 143), 0 thiếu, 0 trùng, lag đỉnh khoảng 35 s | Chạy thật PhaseOrder.java (writer) và PhaseOrder2.java (reviewer) với spring-context 6.2.15 trên JDK 17. Executor dừng sau cùng ở phase 1073741823, log ra "Shutdown phase 1073741823 ends with 1 bean still running after timeout of …ms", task còn trong queue bị bỏ sau shutdownNow. Ở bản 6.2, ThreadPoolTaskExecutor chỉ tự shutdown sớm lúc ContextClosedEvent khi bật strictEarlyShutdown (mặc định false). Vì vậy task listener đẩy sang trong lúc Kafka đang dừng vẫn được nhận, câu chuyện vẫn đúng |
| 2. Thứ tự dừng trong timeline | Timeline cũ đặt "Spring đóng cổng" trước REFUSING_TRAFFIC và ContextClosedEvent, không ghi phase nào, coi như chỉ có một phase 20 s, và không cho thấy Kafka dừng trước HTTP | Timeline ~~~text mới và ~~~seq 5 actor, theo thứ tự: t=0 Pod Terminating, EndpointSlice đánh dấu không ready. preStop 10 s. t=10 SIGTERM. REFUSING_TRAFFIC rồi ContextClosedEvent. Phase MAX-100 (Kafka). Phase MAX-1024 (web graceful). Phase MAX-2048 (web stop). Phase MAX/2 (executor, Spring 6.2+; bản 6.1 ở MAX_VALUE nên dừng trước Kafka). Destroy. t=60 SIGKILL. Mục Thuật ngữ thêm câu "phase cao dừng trước" | Hằng số đọc bằng javap. AbstractMessageListenerContainer.DEFAULT_PHASE = 2147483547 ở spring-kafka 3.0.17, 3.1.10, 3.2.10, 3.3.16, 4.0.10, 4.2.1; KafkaListenerEndpointRegistry.phase mặc định bằng hằng số này (source 3.3.16 và 4.2.1). Boot 3.0.13–3.5.16: WebServerGracefulShutdownLifecycle.SMART_LIFECYCLE_PHASE = 2147482623, WebServerStartStopLifecycle.getPhase = 2147481599. Boot 4.0.11 và 4.2.1: WebServerApplicationContext.GRACEFUL_SHUTDOWN_PHASE = 2147482623, START_STOP_LIFECYCLE_PHASE = 2147481599. ExecutorConfigurationSupport: phase = MAX_VALUE ở 6.1.21; DEFAULT_PHASE = 1073741823 ở 6.2.15 và trong source 7.0. DefaultLifecycleProcessor dừng theo Comparator.reverseOrder(). ServletWebServerApplicationContext.doClose publish REFUSING_TRAFFIC trước super.doClose (Boot 3.4.13 và 4.0.11). Log "Shutdown phase … still running after timeout" có từ 6.1; bản 6.0.23 log "Failed to shut down … within timeout" |
| 3. Dòng Kafka listener trong bảng | Không nói rõ khi nào message mất, khi nào bị xử lý trùng. Gợi ý trong task cho rằng việc chờ bị chặn bởi ContainerProperties.shutdownTimeout | Sửa dòng bảng và thêm đoạn "Chi tiết dòng Kafka listener". Khi đóng context, Spring gọi stop(Runnable) qua KafkaListenerEndpointRegistry, lời gọi này không chặn. Container wakeup consumer nếu đang poll, xử lý nốt lô poll cuối (nếu bật immediate-stop thì chỉ xử lý xong record đang chạy; chỉ áp dụng cho record listener), commit theo AckMode rồi close. Record chưa commit sẽ được giao lại: bị trùng, không mất. Hạn chờ là timeout-per-shutdown-phase; shutdownTimeout (10 s) chỉ là hạn của stop()/stop(true). **Cố ý lệch khỏi gợi ý của task** | Mã nguồn spring-kafka 3.3.16 và 4.2.1: doStop, wakeIfNecessaryForStop, kiểm tra stopImmediate trong doInvokeWithRecords và invokeRecordListenerInTx, wrapUp (commitPendingAcks rồi unsubscribe rồi close). Ở 3.3.16, getShutdownTimeout chỉ được dùng trong AbstractMessageListenerContainer.stop(boolean); stop(Runnable) không chờ. DEFAULT_SHUTDOWN_TIMEOUT = 10000 ở mọi bản kể trên. determineAutoCommit đặt enable.auto.commit=false khi không khai báo. Ghi chú: spring-kafka 4.2 thêm awaitAsyncResultsOnStop (mặc định false), dùng shutdownTimeout để chờ kết quả của listener async; với mặc định thì kết luận không đổi |
| 4. idle-event-interval | Cấu hình này không liên quan tới shutdown: nó chỉ định kỳ phát idle event khi không có dữ liệu | Bỏ khỏi danh sách cách sửa. Thay bằng spring.kafka.listener.immediate-stop=true (thêm vào Cấu hình mẫu) và ack-mode=record. Mục Canh thời gian thêm đoạn "Phase Kafka cũng nằm trong tổng này" (max.poll.records 500 × 100 ms = 50 s) | spring-configuration-metadata.json: immediate-stop (mặc định false) có ở spring-boot-autoconfigure 3.0.13, 3.3.13, 3.4.13, 3.5.16 và spring-boot-kafka 4.0.11. Mô tả idle-event-interval: "Time between publishing idle consumer events (no data received)" |
| 5. Mục "Spring graceful shutdown làm gì" | "Tomcat/Jetty/Undertow ngừng nhận connection mới" sai với Undertow. "Vẫn nên khai báo rõ" mà không ghi phiên bản | Tomcat, Jetty và Reactor Netty ngừng nhận request mới ở tầng mạng; Undertow vẫn nhận connection nhưng trả 503 ngay. Boot 4 đã bỏ Undertow vì Undertow chưa tương thích Servlet 6.1. server.shutdown mặc định là graceful từ Boot 3.4 (Boot 4 giữ nguyên); Boot 3.3 trở về trước mặc định immediate. Thêm log "Graceful shutdown aborted with one or more requests still active" khi hết hạn chờ | Metadata: server.shutdown mặc định "immediate" ở 3.0.13 và 3.3.13; "graceful" ở 3.4.13, 3.5.16 và spring-boot-web-server 4.0.11. Tài liệu Spring Boot 3.3, mục Graceful Shutdown. Boot 4.0 Migration Guide. Trên Maven Central, spring-boot-starter-undertow chỉ có tới bản 4.0.0-M1. Chuỗi log nằm trong org.springframework.boot.web.embedded.tomcat.GracefulShutdown; TomcatWebServer.stop gọi GracefulShutdown.abort (Boot 3.4.13) |
| Các phần sửa theo | Nhiều mục còn nói theo câu chuyện cũ | Tóm tắt ("việc listener Kafka đã đẩy sang thread khác"). Cách kiểm chứng (đối soát eventId, exit code 137/143). Lỗi hay gặp (commit trước khi xử lý xong). "Trả lời miệng 1 phút" và "Trả lời mẫu" sửa giống nhau, 216 từ. Senior tip (đối soát eventId, vì lag về 0 không chứng minh việc đã xong) | Số liệu khớp giữa timeline, Ví dụ, Trả lời mẫu và Senior tip: preStop 10 s, phase 20 s, executor 15 s, grace 60 s |

**Review đối kháng (reviewer):** đối chiếu SHA-1 của 10 jar writer dùng với Maven Central (khớp cả 10); tự tải spring-kafka 4.1.0, 4.1.4, 4.2.0 (SHA-1 khớp); tự chạy lại javap, đọc mã nguồn, chạy thí nghiệm PhaseOrder2.java. Sửa 2 lỗi bằng `qtool apply`:

| điểm | lỗi | đã sửa | nguồn kiểm chứng |
|---|---|---|---|
| R1. Canh thời gian (đoạn Kafka writer mới thêm) | Câu "một lô cần tới 50 s, vượt cả timeout lẫn grace period" sai. Câu ngay trước đặt grace 60 s, nên 50 s không vượt grace. Hậu quả thật cũng không phải SIGKILL, mà là lô bị cắt ngang khi JVM halt | Sửa thành "vượt xa timeout 20 s: Spring sang phase sau khi lô còn dở, JVM halt cắt ngang lô, và với AckMode BATCH mọi record đã xử lý trong lô đó bị xử lý lại" | DefaultLifecycleProcessor hết timeout thì sang phase sau; wrapUp/commitPendingAcks chỉ chạy khi consumer thread tự kết thúc; AckMode BATCH chỉ commit sau khi xử lý xong cả lô |
| R2. Cấu hình mẫu (câu có sẵn từ HEAD, writer giữ nguyên) | Câu "/internal/drain bật cờ để readiness trả OUT_OF_SERVICE và từ chối request mới" mâu thuẫn với timeline và seq ("preStop…, app vẫn phục vụ"). Câu này còn phá mục đích của preStop: Ingress còn route tới Pod 1–3 s, và chính Ví dụ ghi nhận 502 vì cổng đóng sớm | Sửa thành "…trả OUT_OF_SERVICE nhưng vẫn phục vụ các request còn được route tới trong lúc Ingress/kube-proxy chưa cập nhật, sau đó sleep phần còn lại" | Nhất quán với timeline, seq và Ví dụ đời thực (sau khi thêm preStop thì 0 lỗi 5xx) |

Gate: `node --check` OK. `qtool check devops-017` → "check: OK for q-devops.js (1 error(s) in OTHER files — not yours, ignore)". `validate.js`: lỗi duy nhất là lesson-architecture-022 trong lessons-architecture.js (file khác). `check-owned` → OK.

