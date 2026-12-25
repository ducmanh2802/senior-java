# T4642 — Sửa phần Kafka và web server trong devops-017 (graceful shutdown trên Kubernetes)

Status: TODO
Agent: claude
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
