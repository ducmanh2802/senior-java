# T4576 — 2 bài học (devops) vào lessons-devops.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/lessons-devops.js`
After: T3077

Thêm **2 bài học mới** (track `devops`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Graceful shutdown — bài tập mô phỏng server nhận tín hiệu dừng: ngừng nhận request mới, chờ request đang chạy xong trong timeout, đóng pool; (2) Readiness vs liveness — bài tập mô phỏng probe với DB chậm và giải thích vì sao liveness không nên kiểm tra DB.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

## Notes (Claude, 2026-12-24)

- Đã thêm 2 bài bằng `qtool append` (33 → 35 object; so với HEAD chỉ thêm 1079 dòng, không xoá dòng nào): `lesson-devops-034` (order 34, senior, 45 phút, 2 bài tập, 4 câu check, đáp án 1/2/0/3) và `lesson-devops-035` (order 35, senior, 40 phút, 1 bài tập, 4 câu check, đáp án 1/3/0/2).
- Chủ đề đã có 10 bài (002, 006, 022–027, 030, 031), nên chọn góc chưa có. Reviewer đã grep lại toàn track: single-flight, kết quả có hạn sống, `isValid(0)`, `management.server.port`, `add-additional-paths`, `FutureTask`, lbLag chỉ xuất hiện ở 034/035.
- **034 — Graceful shutdown theo từng request:**
  - Phân loại completed / rejected / aborted trên dòng thời gian (preStop, lbLag, drain timeout, grace). Có sơ đồ seq, sơ đồ flow và bảng 4 cấu hình.
  - Hai quy tắc: preStop ≥ lbLag; grace ≥ preStop + drain + dự phòng.
  - Spring Boot sau SIGTERM: graceful mặc định từ 3.4, Tomcat `pause()` connector rồi đóng server socket, kèm các dòng log thật.
  - Bẫy `submit()` + `shutdownNow()` trả về `FutureTask`. Tách aborted thành interrupted và notStarted. Task nuốt interrupt. Dùng một deadline chung.
  - Bài tập 1 `ShutdownPlan`: thuần logic, 7 test.
  - Bài tập 2 `GracefulServer`/`DrainReport`: 4 test dùng CountDownLatch và awaitTermination có timeout.
- **035 — Readiness vs liveness khi DB chậm:**
  - Vì sao liveness kiểm tra DB gây restart hàng loạt (12 Pod, 120 kết nối mới đổ vào DB).
  - `LivenessState`/`ReadinessState` và nhóm probe: 3.x tự bật trên K8s, 4.x bật sẵn ở mọi môi trường.
  - `DataSourceHealthIndicator` gọi `Connection.isValid(0)`, cộng với Hikari `connectionTimeout` 30s, làm health check chồng nhau.
  - Mẫu kiểm tra DB chạy nền theo kiểu single-flight, kết quả có hạn sống, kèm HealthIndicator mẫu.
  - Bẫy liveness vẫn fail vì Tomcat cạn thread. Trade-off giữa `management.server.port` và `/livez`, `/readyz`.
  - Bài tập `ProbeService`: đồng hồ giả, executor thủ công, 8 test, trong đó 1 test dùng thread thật.
- related (đều có thật trong ngân hàng):
  - 034: devops-004, devops-151, scenario-062, concurrency-071, spring-048.
  - 035: microservices-062, devops-216, spring-047, api-012, scenario-006.

**Review đối kháng (Claude):**
- Đã tự viết thêm case biên trong thư mục tạm:
  - `ShutdownPlan`: 12 case, gồm cả 4 hàng của bảng trong body.
  - `GracefulServer`: drain = 0, work ném RuntimeException.
  - `ProbeService`: ngưỡng đúng bằng slowMs, ping trả false, executor từ chối, ping ném Error.
- Kết quả: reference đều đúng. Test xác định (latch, awaitTermination có timeout, đồng hồ giả, không dùng sleep để đoán giờ). Starter đạt 0/7, 0/4, 0/8.
- Đã kiểm chứng bằng nguồn chính thức:
  - Kubernetes: kubelet `prober/worker.go`, giá trị mặc định của probe.
  - Spring Boot: release notes 3.4; docs actuator 3.5 và 4.0.5; `DataSourceHealthIndicator` 3.5.x và 4.0.x; `GracefulShutdown` (Tomcat) 4.0.x; `LifecycleProperties` 4.0.x (mặc định 30s).
  - Spring Framework: `DefaultLifecycleProcessor` 6.0.x, 6.1.x, 6.2.x, 7.0.x.
  - JDK: Javadoc `Socket` JDK 21. Hai khẳng định FutureTask và "JVM halt không chờ thread non-daemon" đã chạy thật trên JDK 17.
- Đã sửa 7 lỗi bằng `qtool apply` (vẫn 35 object, diff vẫn chỉ thêm dòng):

| id | lỗi | đã sửa |
|---|---|---|
| lesson-devops-035 (check 4, explain) | Nói báo BROKEN lúc graceful shutdown "khiến kubelet có thể restart container giữa lúc drain". Sai: Pod đã bị xoá thì kubelet ngừng chạy liveness/startup probe và coi kết quả là thành công | Viết lại: liveness vẫn CORRECT vì process khỏe; BROKEN không làm Pod tắt nhanh hơn; Pod đã bị xoá thì kubelet ngừng chạy liveness probe |
| lesson-devops-035 (tests, thông báo lỗi) | Cùng lập luận sai "nếu không kubelet restart giữa lúc drain" | Đổi thành "process vẫn khỏe, chỉ readiness báo việc tắt" |
| lesson-devops-035 (body, Senior tip) | "Spring Boot 3.x cần `server.tomcat.mbeanregistry.enabled=true`" ngụ ý 4.x không cần, trong khi docs 4.0.5 vẫn yêu cầu | Đổi thành "cả Spring Boot 3.x lẫn 4.x đều cần" |
| lesson-devops-034 (body) | Dòng log "Shutdown phase … ends with …" chỉ có từ Spring Framework 6.1; bản 6.0 (Boot 3.0/3.1) in "Failed to shut down …" | Ghi rõ "(từ 6.1, tức Spring Boot 3.2+)" |
| lesson-devops-034 (body) | Khẳng định socket read không timeout bỏ qua interrupt mà không nói điều kiện. Sai với virtual thread Java 21 (interrupt đóng socket, ném SocketException) | Thêm "trên platform thread" và ghi chú cho virtual thread Java 21 |
| lesson-devops-034 (bài tập 2, explain) | Cùng khẳng định, không phân biệt platform thread và virtual thread | Thêm "trên platform thread" |
| lesson-devops-034 (body, đoạn code) | `left.get(0) instanceof Job;` không phải câu lệnh Java hợp lệ (javac báo "not a statement") | Đổi thành `boolean isJob = left.get(0) instanceof Job;` (đã biên dịch và chạy trên JDK 17) |

**Reviewer đối kháng đã sửa 7 lỗi:**
- lesson-devops-035 check[3].explain: claimed publishing LivenessState.BROKEN during graceful shutdown 'khiến kubelet có thể restart container giữa lúc drain'. Wrong: once the Pod has a DeletionTimestamp, kubelet stops liveness/startup probing and sets the result to success (kubernetes pkg/kubelet/prober/worker.go). Rewrote it: liveness stays CORRECT because the process is healthy, BROKEN does not make the Pod stop faster (drain timeout and grace decide that), and kubelet stops running liveness probes on a deleted Pod.
- lesson-devops-035 exercises[0].tests: one failure message used the same wrong reason ('nếu không kubelet restart giữa lúc drain'). Changed it to 'process vẫn khỏe, chỉ readiness báo việc tắt'. Re-ran: reference 8/8, starter still compiles and fails.
- lesson-devops-035 body (Senior tip): 'Spring Boot 3.x cần server.tomcat.mbeanregistry.enabled=true' implied 4.x does not need it. The Spring Boot 4.0.5 metrics docs still require it. Changed to 'cả Spring Boot 3.x lẫn 4.x đều cần'.
- lesson-devops-034 body: the phase-timeout log text 'Shutdown phase … ends with …' only exists from Spring Framework 6.1. Framework 6.0 (Boot 3.0/3.1) logs 'Failed to shut down … within timeout of …' (checked DefaultLifecycleProcessor in 6.0.x, 6.1.x, 6.2.x and 7.0.x). Added '(từ 6.1, tức Spring Boot 3.2+)'.
- lesson-devops-034 body: said a socket read without timeout never reacts to interrupt, with no version qualifier. This is wrong for Java 21 virtual threads: per the JDK 21 Socket javadoc, the interrupt closes the socket and SocketException is thrown. Added 'trên platform thread' and a short note for Java 21 virtual threads.
- lesson-devops-034 exercises[1].explain (blockquote): same unqualified claim. Added 'trên platform thread'.
- lesson-devops-034 body (code snippet): 'left.get(0) instanceof Job;' is not a valid Java statement (javac: 'not a statement'). Changed it to 'boolean isJob = left.get(0) instanceof Job;'. Compiled and ran on JDK 17: prints false and FutureTask.

**Còn mở / đề xuất:**
Không còn lỗi trong js/data/lessons-devops.js. validate chỉ còn cảnh báo ở các file task này không sở hữu:
- related-index.js và search-index.js đã cũ. Integrator cần chạy node scripts/build-related-index.js và node scripts/build-search-index.js.
- path.js có 147 bài học chưa nằm trong PATH, gồm cả lesson-devops-034 và 035 (path.js hiện chỉ tới lesson-devops-026).
- assess.js thiếu câu level lead ở collections và jvm.

