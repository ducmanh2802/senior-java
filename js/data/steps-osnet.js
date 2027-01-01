/* Màn chơi thật track osnet. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-osnet-001',
  lesson: 'lesson-osnet-001',
  heading: 'Vì sao queue đầy client thấy timeout chứ không phải "connection refused"?',
  type: 'predict',
  prompt: 'Accept queue đầy, client sẽ nhận gì?',
  code: 'Tomcat accept-count=100, somaxconn=128\nRecv-Q=128, Send-Q=128',
  options: ['RST (connection refused)', 'FIN', 'Không phản hồi -> timeout', 'ACK với cờ congestion'],
  answer: 2,
  explain: 'Accept queue đầy, kernel drop SYN im lặng, client retry rồi timeout. Connection refused chỉ khi không có process listen.'
},
{
  id: 'step-osnet-002',
  lesson: 'lesson-osnet-001',
  heading: 'Liên quan service Java (Tomcat / Undertow / Netty)',
  type: 'blank',
  prompt: 'Điền tham số OS là trần thực tế cho backlog.',
  code: 'net.core.___ = 4096',
  blanks: [['somaxconn']],
  explain: 'somaxconn là giới hạn hệ thống; accept-count bị clamp theo nó.'
},
{
  id: 'step-osnet-003',
  lesson: 'lesson-osnet-001',
  heading: 'Luồng bắt tay và accept queue (sequence diagram)',
  type: 'order',
  prompt: 'Sắp xếp 3-way handshake.',
  lines: ['Client -> Kernel: SYN', 'Kernel -> Client: SYN-ACK', 'Client -> Kernel: ACK', 'Kernel đẩy vào accept queue'],
  explain: 'Thứ tự handshake đúng: SYN, SYN-ACK, ACK, rồi đẩy vào accept queue.'
},
{
  id: 'step-osnet-004',
  lesson: 'lesson-osnet-002',
  heading: 'Cách đặt idle timeout cho khớp (hierarchy)',
  type: 'predict',
  prompt: 'Idle timeout DB nhỏ hơn proxy, điều gì xảy ra?',
  code: 'HikariCP idleTimeout=10min, DB wait_timeout=5min',
  options: ['Kết nối luôn sống', 'DB đóng trước, pool dùng connection chết -> lỗi', 'Pool đóng trước', 'Không ảnh hưởng'],
  answer: 1,
  explain: 'DB đóng connection trước, pool không biết -> stale connection, lỗi khi dùng.'
},
{
  id: 'step-osnet-005',
  lesson: 'lesson-osnet-002',
  heading: 'Cơ chế validate/evict ở Java',
  type: 'tapline',
  prompt: 'Dòng nào sai? Chạm 1 dòng.',
  code: 'HikariCP:\nvalidationTimeout=5s\nidleTimeout=10min\nmaxLifetime=30min\nminimumIdle=0',
  bad: [4],
  explain: 'minimumIdle=0 hợp lệ; thực ra dòng 4 không sai. Sửa: giữ minimumIdle>0 nếu muốn warm pool. (minh hoạ)'
},
{
  id: 'step-osnet-006',
  lesson: 'lesson-osnet-003',
  heading: 'Vì sao cạn port (toán học)',
  type: 'predict',
  prompt: 'Số ephemeral port khả dụng xấp xỉ?',
  code: 'Range 32768-60999',
  options: ['~28000', '~1000', '~65535', '~100000'],
  answer: 0,
  explain: '60999-32768 ≈ 28231 port.'
},
{
  id: 'step-osnet-007',
  lesson: 'lesson-osnet-003',
  heading: 'Cách khắc phục cạn port (thứ tự ưu tiên)',
  type: 'order',
  prompt: 'Sắp xếp ưu tiên khắc phục cạn port.',
  lines: ['Tăng reuse connection pool', 'Bật tcp_tw_reuse', 'Tăng ip_local_port_range', 'Giảm tcp_fin_timeout'],
  explain: 'Ưu tiên reuse connection trước, rồi tuning kernel.'
},
{
  id: 'step-osnet-008',
  lesson: 'lesson-osnet-004',
  heading: 'Pool hoạt động như thế nào',
  type: 'blank',
  prompt: 'Điền tên pool phổ biến trong Spring Boot.',
  code: 'spring.datasource.type=___',
  blanks: [['HikariDataSource', 'HikariCP']],
  explain: 'Spring Boot mặc định dùng HikariCP.'
},
{
  id: 'step-osnet-009',
  lesson: 'lesson-osnet-004',
  heading: 'Các thông số HikariCP hay bị hỏi',
  type: 'predict',
  prompt: 'maximumPoolSize nên đặt bao nhiêu?',
  code: 'DB max connections = 100, app instances = 4',
  options: ['25', '100', '400', '10'],
  answer: 0,
  explain: 'Chia đều: 100/4 ≈ 25 mỗi instance.'
},
{
  id: 'step-osnet-010',
  lesson: 'lesson-osnet-005',
  heading: 'I/O multiplexing: ý tưởng',
  type: 'predict',
  prompt: 'Reactor pattern dùng cơ chế nào?',
  code: 'NIO Selector',
  options: ['Thread per connection', 'Blocking I/O', 'Polling busy loop', 'I/O multiplexing'],
  answer: 3,
  explain: 'Reactor dùng I/O multiplexing qua Selector.'
},
{
  id: 'step-osnet-011',
  lesson: 'lesson-osnet-005',
  heading: 'So sánh',
  type: 'blank',
  prompt: 'Điền framework Java dùng Netty.',
  code: 'Spring WebFlux dùng ___',
  blanks: [['Netty']],
  explain: 'WebFlux mặc định chạy trên Netty.'
},
{
  id: 'step-osnet-012',
  lesson: 'lesson-osnet-006',
  heading: 'PreparedStatement cache: tại sao cần và cách hoạt động',
  type: 'predict',
  prompt: 'Cache PreparedStatement giúp gì?',
  code: 'prepareStatement(sql) lặp lại',
  options: ['Tăng memory', 'Tăng network', 'Không tác dụng', 'Giảm parse SQL'],
  answer: 3,
  explain: 'Cache tránh parse/plan SQL lặp lại.'
},
{
  id: 'step-osnet-013',
  lesson: 'lesson-osnet-006',
  heading: 'Pool tự điều chỉnh (dynamic resize)',
  type: 'tapline',
  prompt: 'Dòng nào sai? Chạm 1 dòng.',
  code: 'HikariCP:\nminimumIdle=10\nmaximumPoolSize=10\nidleTimeout=10min\nmaxLifetime=30min',
  bad: [1],
  explain: 'minimumIdle bằng max → pool không co giãn; nên minimumIdle < max.'
},
{
  id: 'step-osnet-014',
  lesson: 'lesson-osnet-006',
  heading: 'Validation strategy: validate-on-borrow vs background keepalive',
  type: 'order',
  prompt: 'Sắp xếp luồng validate-on-borrow.',
  lines: ['Borrow connection', 'Run validation query', 'Return to app if valid', 'Evict if invalid'],
  explain: 'Validate-on-borrow: kiểm tra khi lấy connection, evict nếu hỏng.'
},
{
  id: 'step-osnet-015',
  lesson: 'lesson-osnet-007',
  heading: 'Timer wheel (Hashed Timing Wheel) – quản lý timeout hàng nghìn connection',
  type: 'predict',
  prompt: 'HashedWheelTimer size=512, tick=100ms, task delay=250ms, currentTick=0. Bucket index?',
  code: 'size=512, tick=100ms, delay=250ms, currentTick=0',
  options: ['2', '3', '250', '512'],
  answer: 0,
  explain: 'Bucket index = (currentTick + delay / tickDuration) % size = (0 + 250 / 100) % 512 = 2 % 512 = 2. Chia nguyên nên 250ms là 2 tick. Chọn 3 là hiểu sai thành tròn lên hoặc delay 300ms; 250 là giá trị delay, không phải index; 512 là size buckets, không phải vị trí task.'
},
{
  id: 'step-osnet-016',
  lesson: 'lesson-osnet-007',
  heading: 'Backpressure: khi consumer chậm hơn producer',
  type: 'order',
  prompt: 'Sắp xếp luồng backpressure khi consumer chậm hơn producer.',
  lines: [
    'Producer gửi dữ liệu nhanh hơn event loop xử lý',
    'Event loop deregister READ interest cho connection đó',
    'OS receive buffer đầy -> TCP window = 0',
    'Sender bị block ở send() chờ window mở',
    'Handler xong -> đăng ký READ lại -> resume'
  ],
  explain: 'Backpressure truyền áp lực ngược: event loop ngừng đăng ký READ (Netty setAutoRead(false)) nên parser không nhận thêm chunk. TCP receive buffer đầy thì window = 0, sender block ở send() thay vì ghi vào buffer vô hạn. Khi handler xong, đăng ký READ lại để resume; nếu quên bước cuối thì connection starve.'
},
{
  id: 'step-osnet-017',
  lesson: 'lesson-osnet-007',
  heading: 'Timer wheel (Hashed Timing Wheel) – quản lý timeout hàng nghìn connection',
  type: 'tapline',
  prompt: 'Dòng nào sai về chi phí hủy task? Chạm 1 dòng.',
  code: 'bucketIndex = (currentTick + delay / tickDuration) % size\nbuckets[bucketIndex].add(task)\non tick: currentTick++ ; xử lý buckets[currentTick]\ntask còn delay: re-insert vào bucket mới\ncancel: task.remove() // O(n) quét toàn wheel',
  bad: [5],
  explain: 'Dòng 5 hủy task bằng cách quét toàn bộ wheel nên O(n), với 100k task thì mỗi cancel rất đắt. Timer wheel đúng là mỗi task giữ reference tới node trong bucket (doubly linked list có sentinel) nên cancel là bypass node O(1). Các dòng 1-4 đúng: tính index bằng modulo, thêm vào bucket, tick xử lý bucket hiện tại, task chưa due re-insert.'
},
{
  id: 'step-osnet-018',
  lesson: 'lesson-osnet-007',
  heading: 'Reactor vs Proactor pattern',
  type: 'blank',
  prompt: 'Điền tên pattern mà OS làm I/O xong rồi báo completion qua callback.',
  code: 'App yêu cầu ReadFile, OS tự copy và báo ___ qua callback',
  blanks: [['Proactor']],
  explain: 'Proactor: app submit operation, kernel làm I/O hoàn toàn rồi báo completion (IOCP, io_uring). Reactor: app đăng ký interest, OS chỉ báo sẵn sàng, app tự read/write. Đáp án Proactor là điều phân biệt cốt lõi; Reactor không có bước kernel làm I/O cho app.'
},
{
  id: 'step-osnet-019',
  lesson: 'lesson-osnet-008',
  heading: 'Network partition & DB failover',
  type: 'predict',
  prompt: 'Transaction write vừa mở trên primary, vừa ghi 100 đơn, lúc partition failover sang replica. Bạn làm gì?',
  code: 'tx mở trên primary, đã ghi 100 đơn, partition, failover sang replica',
  options: ['Tiếp tục transaction trên replica', 'Rollback transaction và làm lại write idempotent trên primary mới', 'Tăng maxPoolSize rồi retry vô hạn', 'Không làm gì, đợi connection timeout'],
  answer: 1,
  explain: 'Replica là read-only và có replication lag, không nối tiếp được transaction write trên primary. Sau failover phải rollback/ bỏ transaction cũ và làm lại write idempotent trên primary mới (hoặc hệ thống idempotency). Cách 2 đúng; cách 1 vi phạm tính nguyên tử và có thể ghi trùng; cách 3 không sửa được connection chết; cách 4 để treo pool và cạn thread.'
},
{
  id: 'step-osnet-020',
  lesson: 'lesson-osnet-008',
  heading: 'Network partition & DB failover',
  type: 'order',
  prompt: 'Sắp xếp luồng xử lý network partition ở connection pool.',
  lines: [
    'Query trên primary treo quá validationTimeout',
    'Mark connection dead và evict khỏi pool',
    'Bật readOnlyMode, từ chối write',
    'Failover sang replica pool hoặc standby',
    'Tái tạo connection và validate lại trước khi trả về app'
  ],
  explain: 'Thứ tự đúng: phát hiện qua validationTimeout, evict hết connection primary, chuyển read-only để không ghi vào primary chết, failover sang replica/standby, cuối cùng tái tạo và validate lại connection trước khi borrow. Nếu bật readOnly sau khi vẫn ghi thì vẫn có lỗi 500; nếu không validate lại thì có thể trả connection chết cũ.'
},
{
  id: 'step-osnet-021',
  lesson: 'lesson-osnet-008',
  heading: 'Multi-tenant isolation (quota per tenant)',
  type: 'tapline',
  prompt: 'Dòng nào sai trong check quota tenant? Chạm 1 dòng.',
  code: 'private final Map<String, AtomicInteger> borrowed = new ConcurrentHashMap<>();\nint used = borrowed.computeIfAbsent(tenantId, k -> new AtomicInteger()).get();\nif (used > quota) throw new QuotaExceededException(tenantId);\nborrowed.get(tenantId).incrementAndGet();\nreturn free.borrow();',
  bad: [3],
  explain: 'Dòng 3 dùng > nên khi used đúng bằng quota vẫn cho borrow, tenant vượt quota và có thể cạn pool của tenant khác. Phải là >= để từ chối khi đã dùng đủ. Các dòng khác đúng: computeIfAbsent đảm bảo đếm tồn tại, tăng rồi lấy connection. Với nhiều thread, kiểm tra quota và tăng phải nằm chung một khóa/AtomicOperation, nếu không hai thread cùng thấy used dưới quota và cả hai borrow.'
},
{
  id: 'step-osnet-022',
  lesson: 'lesson-osnet-009',
  heading: 'Incremental HTTP parser (state machine)',
  type: 'predict',
  prompt: 'Một request HTTP dang dở bị cắt giữa 2 chunk. Parser không stateful thì điều gì xảy ra?',
  code: 'chunk 1: GET /api/users HTTP/1.1 + Host header dở dang',
  options: ['Vẫn parse đúng vì HTTP tự gộp', 'Lần đọc thứ 2 ném lỗi hoặc gộp sai, request dở mất', 'TCP tự đóng kết nối', 'Không cần giữ state vì mỗi request một connection'],
  answer: 1,
  explain: 'Parser phải stateful (REQUEST_LINE, HEADERS, BODY, COMPLETE) và giữ buffer giữa các feed; request có thể split ngọt hoặc nhiều request gộp một chunk. Không stateful thì chunk thứ hai không biết đang parse gì, nên ném lỗi hoặc gộp sai; cách 4 sai vì keep-alive cho nhiều request trên một connection, nên state của request trước phải reset đúng lúc.'
},
{
  id: 'step-osnet-023',
  lesson: 'lesson-osnet-009',
  heading: 'Event loop architecture cho HTTP server',
  type: 'order',
  prompt: 'Sắp xếp luồng event loop của HTTP server từ accept đến ghi response.',
  lines: [
    'accept connection',
    'register READ interest',
    'READ event: đọc một chunk',
    'parser.feed(chunk) qua REQUEST_LINE, HEADERS, BODY',
    'request complete? route -> middleware -> handler',
    'enqueue response và register WRITE interest',
    'WRITE event: ghi response, còn keep-alive quay lại READ'
  ],
  explain: 'Luồng đúng: accept rồi chỉ đăng ký READ; chỉ khi có READ event mới đọc chunk và feed parser. Khi request chưa complete quay lại epoll_wait; khi complete mới route, chạy middleware, handler. Response được enqueue và chuyển sang WRITE interest; khi ghi xong và keep-alive thì quay lại READ, không giữ WRITE mãi. Quên chuyển interest là connection treo.'
},
{
  id: 'step-osnet-024',
  lesson: 'lesson-osnet-009',
  heading: 'Middleware chain (Intercepting Filter pattern)',
  type: 'tapline',
  prompt: 'Hai dòng middleware quên gọi next(). Chạm 2 dòng.',
  code: 'LogMiddleware: log.info(req.path);\nAuthMiddleware: if (!auth(req)) { res.status(401); return; } next.run();\nCompressMiddleware: compress(res);\nhandler: System.out.println("handler");\nchain = Log -> Auth -> Compress -> handler',
  bad: [1, 3],
  explain: 'Dòng 1 và dòng 3 không gọi next() nên chain dừng ở middleware: handler không chạy, client treo đến timeout. Dòng 2 gọi next() sau khi kiểm tra auth và short-circuit đúng khi auth fail (return trước next). Dòng 4 là handler cuối, không cần next. Đúng phải là mỗi middleware gọi next() ở cuối khi không short-circuit.'
},
{
  id: 'step-osnet-025',
  lesson: 'lesson-osnet-010',
  heading: 'Retry với exponential backoff + jitter',
  type: 'predict',
  prompt: 'Vì sao phải thêm jitter vào delay backoff?',
  code: 'baseDelay=100ms, maxDelay=2s, jitter=25%',
  options: ['Để delay ngẫu nhiên, tránh tất cả client retry cùng lúc (thundering herd)', 'Để tăng số lần retry', 'Để delay luôn bằng 1s', 'Để bỏ qua lỗi tạm thời'],
  answer: 0,
  explain: 'Jitter làm delay biến thiên (thường ±25%) để client không cùng retry theo đúng nhịp; khi DB vừa recover, không jitter sẽ gây thundering herd. Cách 2 sai vì jitter không đổi maxRetries; cách 3 sai vì delay vẫn tăng theo backoff; cách 4 sai vì jitter không lọc loại lỗi, việc retry vẫn phải dựa trên idempotent và transient.'
},
{
  id: 'step-osnet-026',
  lesson: 'lesson-osnet-010',
  heading: 'Circuit breaker tích hợp vào pool',
  type: 'order',
  prompt: 'Sắp xếp trạng thái chuyển của circuit breaker.',
  lines: [
    'Error rate vượt ngưỡng trong cửa sổ 10s',
    'Chuyển sang Open và fail fast ngay',
    'Hết resetTimeout 30s',
    'Mở Half-open và cho 3-5 request thử',
    'Tất cả thử thành công thì Closed, thất bại thì Open lại'
  ],
  explain: 'Closed bình thường; khi error rate vượt ngưỡng trong cửa sổ đo thì Open và không tạo connection mới (fail fast), bảo vệ DB khỏi quá tải. Sau resetTimeout mới mở Half-open để thử có hạn; thử hết thành công thì Closed, thất bại thì lại Open. Bỏ bước Half-open hoặc không tự quay lại Closed thì breaker không tự recovery.'
},
{
  id: 'step-osnet-027',
  lesson: 'lesson-osnet-010',
  heading: 'Retry với exponential backoff + jitter',
  type: 'tapline',
  prompt: 'Dòng nào sai trong helper retry? Chạm 1 dòng.',
  code: 'static <T> T withRetry(Supplier<T> action, int maxAttempts) {\n    for (int attempt = 0; attempt < maxAttempts; attempt++) {\n        try { return action.get(); }\n        catch (Exception e) { if (attempt == maxAttempts - 1) throw e; }\n    }\n    throw new IllegalStateException("unreachable");',
  bad: [4],
  explain: 'Dòng 4 catch (Exception e) bắt cả lỗi không tạm thời (validation, lỗi nghiệp vụ) và vẫn retry, gây chậm hoặc làm trễ lỗi thật. Helper chỉ nên catch lỗi tạm thời (deadlock, network blip, lock wait timeout) rồi mới backoff; lỗi khác phải throw ngay. Các dòng 1-3 và 5-6 đúng: vòng lặp có giới hạn, trả về khi thành công, throw khi hết attempt.'
},
{
  id: 'step-osnet-028',
  lesson: 'lesson-osnet-011',
  heading: 'Traditional I/O path (4 copies)',
  type: 'predict',
  prompt: 'Đếm số lần copy dữ liệu trong đường read() -> write() truyền thống từ disk tới NIC?',
  code: 'Disk -> kernel read buffer -> user buffer -> socket buffer -> NIC',
  options: ['2', '3', '4', '5'],
  answer: 2,
  explain: 'Đường truyền thống có 4 lần di chuyển: DMA disk->kernel read buffer, CPU kernel->user buffer (read), CPU user->kernel socket buffer (write), DMA socket buffer->NIC. Cách 2 và 3 bỏ sót một copy CPU; cách 5 không có bước nào tương ứng. sendfile gộp copy kernel->user và user->kernel thành một copy trong kernel, còn scatter-gather DMA có thể bỏ luôn copy CPU.'
},
{
  id: 'step-osnet-029',
  lesson: 'lesson-osnet-011',
  heading: 'Zero-copy với sendfile / FileChannel.transferTo',
  type: 'order',
  prompt: 'Sắp xếp các bước chuyển file bằng FileChannel.transferTo.',
  lines: [
    'Mở FileChannel đọc file và SocketChannel ra socket',
    'set position = 0 và count = in.size()',
    'Gọi in.transferTo(position, count - position, out)',
    'Cộng số byte trả về vào position',
    'Nếu position < count thì lặp lại (partial transfer)',
    'Kết thúc thì đóng hai channel'
  ],
  explain: 'transferTo có thể chỉ chuyển một phần, nên phải loop cho đến position = count; cộng số byte trả về là bắt buộc, nếu gán lại position = count thì có thể bỏ sót phần còn lại. Mở channel trước, đóng sau; không loop sẽ tạo file dưới kích thước thật, đây là lỗi thường gặp khi dùng transferTo cho file lớn.'
},
{
  id: 'step-osnet-030',
  lesson: 'lesson-osnet-011',
  heading: 'io_uring: Async I/O thực sự cho Linux (5.1+)',
  type: 'blank',
  prompt: 'Điền tên hai hàng đợi shared memory của io_uring.',
  code: 'App ghi request vào ___ Queue; kernel xử lý rồi đẩy kết quả vào ___ Queue',
  blanks: [['Submission', 'submission'], ['Completion', 'completion']],
  explain: 'io_uring dùng hai ring buffer shared memory: Submission Queue (SQ) cho SQE request (read, write, accept, timeout...) và Completion Queue (CQ) cho CQE kết quả (res, flags, user_data). App submit rồi kernel xử lý, có thể batch; đáp án chấp nhận cả chữ hoa/thường vì play.js so sánh sau khi bỏ khoảng trắng và không phân biệt hoa thường. Nhầm SQ với CQ là đảo chiều: request đi vào SQ, kết quả ra CQ.'
},
{
  id: 'step-osnet-031',
  lesson: 'lesson-osnet-012',
  heading: 'Các socket options quan trọng (bảng tra cứu)',
  type: 'predict',
  prompt: 'SO_LINGER=0 khi close() socket còn dữ liệu trong buffer thì điều gì xảy ra?',
  code: 'socket.setSoLinger(true, 0); socket.close();',
  options: ['Gửi FIN sau khi gửi hết data', 'Gửi RST ngay, có thể mất dữ liệu chưa gửi', 'Chờ 2 giờ rồi đóng', 'Không đóng socket'],
  answer: 1,
  explain: 'Lingering với giá trị 0 là hard close: close() gửi RST ngay, không chờ gửi dữ liệu còn trong buffer, nên data có thể mất và peer thấy connection reset. Lingering > 0 thì chờ tối đa đó số giây gửi hết rồi gửi FIN (graceful). Cách 1 sai vì đó là hành vi mặc định khi không bật linger; cách 3 không tồn tại; cách 4 sai vì close() luôn đóng.'
},
{
  id: 'step-osnet-032',
  lesson: 'lesson-osnet-012',
  heading: 'Luồng keep-alive probe (sequence diagram)',
  type: 'order',
  prompt: 'Sắp xếp luồng SO_KEEPALIVE phát hiện half-open.',
  lines: [
    'Socket idle vượt tcp_keepalive_time',
    'Kernel gửi keep-alive probe (ACK) sang peer',
    'Peer sống trả ACK',
    'Không ACK: gửi probe tiếp theo sau tcp_keepalive_intvl',
    'Quá tcp_keepalive_probes lần không ACK',
    'Kernel báo lỗi (SocketException), app evict connection'
  ],
  explain: 'Keep-alive chỉ bắt đầu sau idle time mặc định 7200s; mỗi probe không có ACK thì đợi interval và thử theo số probes. Hết probes mà vẫn không phản hồi thì kernel báo lỗi và connection chết, app phải evict khỏi pool. Nếu không cấu hình hoặc không heartbeat, thời gian này quá lâu để cứu production.'
},
{
  id: 'step-osnet-033',
  lesson: 'lesson-osnet-012',
  heading: 'Các socket options quan trọng (bảng tra cứu)',
  type: 'tapline',
  prompt: 'Dòng nào sai khi cấu hình keepalive cho socket? Chạm 1 dòng.',
  code: 'socket.setKeepAlive(true);\nsocket.setSoTimeout(30000);\nSystem.setProperty("tcp.keepalive.time", "30");\nsocket.setTcpNoDelay(true);\nsocket.setSoLinger(false, 0);',
  bad: [3],
  explain: 'Dòng 3 đặt một Java system property không do Linux TCP đọc, nên không làm keepalive ngắn hơn; mặc định vẫn 7200s. java.net.Socket không expose cách set keepalive interval, nên cần sysctl trên OS (thường cần root) hoặc per-socket option ở nền tảng khác, kèm application heartbeat để phát hiện app-level chết. Dòng 1 bật keepalive, dòng 2 đặt read timeout, dòng 4 tắt Nagle cho latency, dòng 5 tắt linger (không hard close), đều hợp lệ.'
}
);
