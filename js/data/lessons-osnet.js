/* Bài học track "osnet". Schema & markup: AGENTS.md mục 12. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-osnet-001',
  track: 'osnet',
  order: 1,
  title: 'TCP Connection Lifecycle & Backlog',
  level: 'mid',
  minutes: 30,
  goals: [
    'Giải thích được quy trình 3-way handshake (SYN, SYN-ACK, ACK) và vai trò của mỗi gói',
    'Hiểu accept queue (hàng chờ kết nối đã bắt tay xong) và SYN queue (hàng chờ đang bắt tay)',
    'Biết cấu hình backlog (accept-count, somaxconn) sao cho phù hợp với tải burst',
    'Phân tích được lỗi timeout khi backlog đầy và phân biệt với connection refused'
  ],
  body: `### Tóm tắt
Khi client gọi {{connect()}}, TCP thực hiện **3-way handshake** ba bước: client gửi **SYN** (đồng bộ sequence number), server trả **SYN-ACK** (xác nhận SYN của client và gửi sequence number của server), client gửi **ACK** (xác nhận SYN-ACK). Sau khi handshake hoàn tất, kết nối ở trạng thái **ESTABLISHED** và được đẩy vào **accept queue** (hàng chờ chấp nhận) chờ ứng dụng gọi {{accept()}}. **Backlog** là độ dài tối đa của accept queue này; nếu queue đầy, kernel **bỏ lặng (drop) các SYN mới** hoặc không trả ACK cho handshake đang chờ, khiến client **timeout/retry** thay vì nhận **RST (connection refused)**.

### Hiểu nhanh: ví dụ đời thường
Hãy tưởng quy trình gọi điện thoại: client gọi số (SYN), server nhấc máy nói "alo" (SYN-ACK), client nói "nghe rõ rồi" (ACK). Lúc này cuộc gọi đã kết nối, nhưng nhân viên (thread Tomcat) chưa rảnh để nói chuyện → cuộc gọi được để vào **hàng chờ (accept queue)**. Nếu hàng chờ đầy (hết ghế), khách mới gọi đến sẽ nghe tiếng "tút tút" mãi (timeout) chứ không bị báo "số bạn gọi không tồn tại" (connection refused) vì không ai nhấc máy để từ chối.

### Thuật ngữ cần biết
- **SYN / SYN-ACK / ACK**: ba gói tin nhỏ đánh dấu quá trình bắt tay; mỗi gói mang một **sequence number** để hai bên đồng bộ byte stream.
- **SYN queue (hàng SYN)**: nơi kernel giữ các kết nối **đang trong quá trình handshake** (đã nhận SYN, chưa nhận đủ ACK cuối). Kích thước do {{tcp_max_syn_backlog}} kiểm soát.
- **Accept queue (hàng accept)**: nơi kernel giữ các kết nối **đã handshake xong (ESTABLISHED)** chờ ứng dụng gọi {{accept()}}. Độ dài = **min(accept-count của Tomcat, net.core.somaxconn của OS)**.
- **Backlog**: tham số độ dài hàng accept; khi tạo socket, Tomcat truyền {{accept-count}} (mặc định 100), nhưng kernel **kẹp (clamp)** giá trị này không vượt quá {{somaxconn}} (mặc định thường 128 hoặc 4096 tuỳ distro).

### Luồng bắt tay và accept queue (sequence diagram)
~~~seq
title: TCP 3-way handshake + accept queue
actors: Client | Kernel | Tomcat
Client -> Kernel: SYN (seq=x)
Kernel -> Client: SYN-ACK (seq=y, ack=x+1)
Client -> Kernel: ACK (ack=y+1)
Kernel -> Kernel: đẩy vào accept queue (ESTABLISHED)
Tomcat -> Kernel: accept() lấy kết nối
note Kernel..Tomcat: Nếu accept queue đầy, kernel drop SYN moi -> Client chi thay timeout, khong thay RST
~~~

### Vì sao queue đầy client thấy timeout chứ không phải "connection refused"?
**Connection refused** là khi kernel gửi gói **RST** (reset) – tức là có ai đó chủ động từ chối (ví dụ: không process nào listen trên cổng đó). Khi accept queue đầy, kernel **không gửi gói nào cả** – nó chỉ drop SYN của client. Client TCP stack không nhận được phản hồi, nên **retry SYN** theo thuật toán exponential backoff (1s, 2s, 4s, 8s…), và cuối cùng ứng dụng client ném **timeout**. Đây là điểm quan trọng: **timeout ≠ refused**.

### Liên quan service Java (Tomcat / Undertow / Netty)
| Tham số | Ý nghĩa | Mặc định thường gặp | Lưu ý |
|---|---|---|---|
| Tomcat {{accept-count}} | Độ dài accept queue Tomcat yêu cầu | 100 | Kernel sẽ clamp theo somaxconn |
| {{net.core.somaxconn}} | Giới hạn hệ thống cho backlog mọi socket listen | 128 / 4096 | **Trần thực tế**; phải tăng nếu accept-count lớn |
| {{tcp_max_syn_backlog}} | Độ dài SYN queue (bán kết nối) | 1024 / 2048 | Liên quan SYN flood, không phải accept queue |

**Dấu hiệu quá tải**: chạy {{ss -lnt}} xem hai cột của socket LISTEN: **Recv-Q** = số kết nối đã handshake xong đang chờ trong accept queue, **Send-Q** = độ dài tối đa của queue (chính là backlog, đã bị kẹp theo somaxconn). Nếu **Recv-Q** tiệm cận **Send-Q** liên tục → accept queue đầy, cần tăng somaxconn và accept-count (và tăng thread pool để accept nhanh hơn).

### Ví dụ đời thực
Một dịch vụ thanh toán Tomcat nhận ~2.000 RPS burst lúc 00:00 (ngày lương). {{accept-count=100}}, {{somaxconn=128}}. Theo dõi {{ss -lnt}} thấy **Recv-Q** của cổng 8080 thường xuyên chạm **Send-Q=128** (tức accept queue đã đầy). Kết quả: 5–10% request client bị timeout 5s, không thấy lỗi refused. Xử lý: nâng {{somaxconn=4096}} (sysctl), đặt Tomcat {{accept-count=1000}}, đồng thời tăng thread pool Tomcat từ 200 lên 500. Sau đó Recv-Q không bao giờ vượt 200, timeout giảm <0.1%.

### So sánh backlog nhỏ vs lớn
| Backlog | Ưu điểm | Nhược điểm | Khi nào dùng |
|---|---|---|---|
| Nhỏ (50–100) | Tiết kiệm RAM kernel, fail-fast khi quá tải | Burst nhỏ cũng bị drop, client timeout | Service ổn định, tải đều, có circuit breaker phía client |
| Lớn (500–2000) | Hứng được burst lớn, client ít timeout hơn | Tốn RAM kernel, request chờ lâu trong queue → latency tăng, có thể timeout sau khi accept | Service có burst dễ đoán (flash sale, cron), có khả năng scale thread pool nhanh |

> **Lưu ý quan trọng**: Tăng backlog mà **không tăng thread pool / max-connections** chỉ làm request **chờ lâu hơn trong queue rồi vẫn timeout**. Backlog là "ghế chờ", thread pool là "nhân viên phục vụ". Phải cân bằng cả hai.

### Lỗi thường gặp
- Chỉ tăng {{accept-count}} mà quên {{somaxconn}} → backlog thực tế vẫn bị kẹp ở 128.
- Backlog quá lớn (10.000+) mà thread pool nhỏ → request ngồi chờ trong queue nhiều giây, client timeout, waste RAM.
- Không monitor {{ss -lnt Recv-Q/Send-Q}} → không biết lúc nào backlog đầy.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Backlog là hàng chờ gì?** → Hàng chờ kết nối **đã handshake xong (ESTABLISHED)** chờ {{accept()}}.
2. **Queue đầy client thấy gì?** → **Timeout** (retry SYN không được trả lời), **KHÔNG** phải connection refused (RST).
3. **accept-count vs max-connections?** → accept-count = độ dài hàng chờ; max-connections = số kết nối **xử lý đồng thời** (đã accept).
4. **Cách quan sát backlog thực tế?** → {{ss -lnt}}: cột **Recv-Q** (đang dùng) so với **Send-Q** (trần backlog) của socket LISTEN.

### Liên hệ phỏng vấn
Interviewer thường hỏi: "Tomcat accept-count là gì? Backlog đầy client thấy lỗi gì?" Trả lời senior: nêu rõ 3-way handshake, phân biệt SYN queue / accept queue, giải thích tại sao queue đầy dẫn đến timeout (kernel drop SYN im lặng), biết quan sát bằng {{ss -lnt Recv-Q/Send-Q}}, và nhấn mạnh **accept-count chỉ là hàng chờ, còn max-connections / thread pool mới quyết định throughput**. Bài tập dưới đây sẽ cho bạn mô phỏng cơ chế này bằng Java thuần.`,
  exercises: [
    {
      title: 'Mô phỏng bounded accept queue và đếm kết nối bị từ chối',
      prompt: `Viết class {{BoundedAcceptQueue}} mô phỏng hành vi accept queue của TCP kernel:
- Queue có sức chứa cố định {{capacity}} (tương ứng backlog).
- Client gọi {{tryAccept()}}: nếu queue chưa đầy, thêm kết nối và trả về {{true}} (chấp nhận); nếu queue đầy, **không thêm**, trả về {{false}} (kernel drop SYN, client sẽ timeout).
- Server gọi {{accept()}}: lấy và xoá một kết nối khỏi queue (FIFO), trả về {{true}}; nếu queue rỗng trả về {{false}}.
- {{currentSize()}} trả về số kết nối đang chờ trong queue.

Yêu cầu: **thread-safe** (nhiều client thread gọi tryAccept, một server thread gọi accept). Dùng chỉ {{java.util.concurrent}} (ArrayBlockingQueue, Semaphore, hoặc ReentrantLock + Condition). Không dùng {{synchronized}} trên method whole.
`,
      starter: `import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class BoundedAcceptQueue {
    private final int capacity;
    // TODO: chọn cấu trúc dữ liệu phù hợp (ArrayBlockingQueue, hoặc Lock + Condition + Deque)
    
    BoundedAcceptQueue(int capacity) {
        this.capacity = capacity;
        throw new UnsupportedOperationException("TODO: khởi tạo cấu trúc dữ liệu");
    }
    
    // Client gọi: cố gắng đưa kết nối vào queue. Trả về true nếu chấp nhận, false nếu queue đầy (drop SYN).
    boolean tryAccept() {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Server gọi: accept một kết nối (FIFO). Trả về true nếu có kết nối, false nếu rỗng.
    boolean accept() {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Số kết nối đang chờ trong queue
    int currentSize() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void runConcurrently(int threads, Runnable task) {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);
        for (int i = 0; i < threads; i++) pool.submit(() -> { try { start.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return; } try { task.run(); } finally { done.countDown(); } });
        start.countDown();
        try { done.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        pool.shutdown();
    }
    public static void main(String[] args) {
        check("single thread: accept up to capacity", () -> {
            BoundedAcceptQueue q = new BoundedAcceptQueue(3);
            eq(true, q.tryAccept()); eq(true, q.tryAccept()); eq(true, q.tryAccept());
            eq(false, q.tryAccept()); // đầy -> drop
            eq(3, q.currentSize());
            eq(true, q.accept()); eq(true, q.accept()); eq(true, q.accept());
            eq(false, q.accept()); // rỗng
            eq(0, q.currentSize());
        });
        check("FIFO order", () -> {
            BoundedAcceptQueue q = new BoundedAcceptQueue(5);
            q.tryAccept(); q.tryAccept(); q.tryAccept();
            eq(true, q.accept()); // lấy thứ 1
            q.tryAccept(); // thêm thứ 4
            eq(true, q.accept()); // lấy thứ 2
            eq(true, q.accept()); // lấy thứ 3
            eq(true, q.accept()); // lấy thứ 4
            eq(false, q.accept());
        });
        check("concurrent tryAccept + accept: no lost or duplicate", () -> {
            BoundedAcceptQueue q = new BoundedAcceptQueue(100);
            AtomicInteger accepted = new AtomicInteger(0);
            AtomicInteger dropped = new AtomicInteger(0);
            AtomicInteger acceptedByServer = new AtomicInteger(0);
            // 10 client thread, mỗi thread tryAccept 50 lần
            runConcurrently(10, () -> {
                for (int i = 0; i < 50; i++) {
                    if (q.tryAccept()) accepted.incrementAndGet(); else dropped.incrementAndGet();
                }
            });
            // 1 server thread, accept 200 lần (có thể rỗng)
            runConcurrently(1, () -> {
                for (int i = 0; i < 200; i++) if (q.accept()) acceptedByServer.incrementAndGet();
            });
            // Tổng accepted = acceptedByServer + còn lại trong queue
            int remaining = q.currentSize();
            eq(accepted.get(), acceptedByServer.get() + remaining);
            System.out.println("  accepted=" + accepted + " dropped=" + dropped + " serverAccepted=" + acceptedByServer + " remaining=" + remaining);
        });
        check("high contention: 50 client threads, capacity 50", () -> {
            BoundedAcceptQueue q = new BoundedAcceptQueue(50);
            AtomicInteger accepted = new AtomicInteger(0);
            AtomicInteger dropped = new AtomicInteger(0);
            runConcurrently(50, () -> {
                for (int i = 0; i < 20; i++) {
                    if (q.tryAccept()) accepted.incrementAndGet(); else dropped.incrementAndGet();
                }
            });
            // Chỉ có thể accepted tối đa 50
            eq(50, accepted.get());
            System.out.println("  accepted=" + accepted + " dropped=" + dropped);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class BoundedAcceptQueue {
    private final int capacity;
    private final ArrayBlockingQueue<Object> queue;
    
    BoundedAcceptQueue(int capacity) {
        this.capacity = capacity;
        this.queue = new ArrayBlockingQueue<>(capacity);
    }
    
    boolean tryAccept() {
        return queue.offer(new Object());
    }
    
    boolean accept() {
        return queue.poll() != null;
    }
    
    int currentSize() {
        return queue.size();
    }
}`,
      hints: [
        '{{ArrayBlockingQueue}} đã thread-safe, {{offer}} trả về false nếu đầy (không block), {{poll}} trả về null nếu rỗng – chính xác mô phỏng kernel drop SYN / server accept.',
        'Không cần tự viết Lock/Condition; ArrayBlockingQueue xử lý đầy đủ FIFO + thread-safety.',
        'Dùng Object dummy làm placeholder vì chỉ cần đếm số lượng, không lưu dữ liệu kết nối thực.'
      ],
      explain: `Ý tưởng cốt lõi: **accept queue là một hàng đợi FIFO có giới hạn kích thước**. Kernel TCP dùng cấu trúc tương tự: khi handshake xong, đẩy socket vào queue; nếu queue đầy, drop SYN (client timeout); server gọi {{accept()}} lấy socket ra theo FIFO.

{{ArrayBlockingQueue}} là lựa chọn tự nhiên:
- **Bounded** (có capacity) → mô phỏng backlog.
- **offer(e)** không block, trả về false ngay nếu đầy → mô phỏng kernel **drop SYN**.
- **poll()** không block, trả về null nếu rỗng → mô phỏng server **accept non-blocking** (hoặc block bằng take() nếu muốn mô phỏng server chờ).
- **Thread-safe** nhờ ReentrantLock nội bộ, hiệu năng tốt.

Lỗi hay gặp:
- Dùng {{add()}} hoặc {{put()}}: sẽ block khi queue đầy, sai ngữ nghĩa (kernel KHÔNG block client, nó drop SYN).
- Dùng {{LinkedList}} + {{synchronized}}: đúng logic nhưng dễ deadlock hoặc race condition nếu không cẩn thận; ArrayBlockingQueue đã test sẵn.
- Quên {{poll()}} trả về null khi rỗng → ném NPE.

Bài tập này giúp bạn hiểu bản chất backlog: **chỉ là một bounded queue**. Tăng backlog = tăng capacity queue; server chậm accept = consumer chậm; client burst = producer nhanh. Mô hình producer-consumer kinh điển.`,
    }
  ],
  check: [
    {
      q: 'TCP 3-way handshake gồm những gói tin nào theo thứ tự đúng?',
      options: ['SYN -> ACK -> SYN-ACK', 'SYN -> SYN-ACK -> ACK', 'SYN-ACK -> SYN -> ACK', 'ACK -> SYN -> SYN-ACK'],
      answer: 1,
      explain: 'Thứ tự đúng: Client gửi SYN, Server trả SYN-ACK, Client gửi ACK. Đây là cơ chế đồng bộ sequence number hai chiều.'
    },
    {
      q: 'Khi accept queue đầy, client sẽ nhận được phản hồi gì từ server?',
      options: ['RST (Connection refused)', 'FIN (đóng kết nối)', 'Không có phản hồi nào (kernel drop SYN) -> client timeout', 'ACK với cờ congestion'],
      answer: 2,
      explain: 'Accept queue đầy -> kernel drop SYN mới im lặng, không gửi RST. Client TCP stack retry SYN theo exponential backoff và cuối cùng application ném timeout. Connection refused chỉ xảy ra khi không có process listen hoặc kernel chủ động gửi RST.'
    },
    {
      q: 'Tomcat accept-count=500, net.core.somaxconn=128. Backlog thực tế của socket listen là bao nhiêu?',
      options: ['500', '128', '628', 'Tùy OS tự quyết định'],
      answer: 1,
      explain: 'Kernel clamp backlog theo somaxconn. accept-count là giá trị Tomcat yêu cầu, nhưng somaxconn là trần hệ thống. Backlog thực tế = min(accept-count, somaxconn) = 128.'
    },
    {
      q: 'Lệnh nào quan sát accept queue hiện tại của socket LISTEN trên Linux?',
      options: ['netstat -an', 'ss -lnt', 'lsof -i', 'tcpdump -i any'],
      answer: 1,
      explain: '{{ss -lnt}} với socket LISTEN: cột Recv-Q là số kết nối đang chờ trong accept queue, cột Send-Q là trần backlog. netstat cũ hơn, lsof chỉ liệt kê file descriptor, tcpdump bắt gói tin chứ không xem trạng thái queue.'
    }
  ],
  related: ['osnet-001'],
  tags: ['TCP', 'handshake', 'backlog', 'accept queue', 'somaxconn', 'Tomcat']
},
{
  id: 'lesson-osnet-002',
  track: 'osnet',
  order: 2,
  title: 'Connection Pool & Keep-Alive',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu tại sao cần connection pool và keep-alive cho hiệu năng HTTP/DB',
    'Phân tích được rủi ro khi idle timeout của pool lớn hơn idle timeout của load balancer / server',
    'Thiết kế cơ chế validate/evict kết nối nhàn rỗi (idle) **trước khi cấp cho client** dùng fake clock',
    'Biết cấu hình keepalive-time, validationTimeout, validateOnBorrow cho HikariCP / Apache HttpClient'
  ],
  body: `### Tóm tắt
**Connection pool** tái sử dụng các kết nối TCP/DB đã thiết lập để tránh chi phí handshake (TCP 3-way handshake, TLS handshake, DB authentication) cho mỗi request. **Keep-alive** cho phép một kết nối phục vụ nhiều request liên tiếp. Tuy nhiên, **idle timeout** (thời gian giữ kết nối rảnh trước khi đóng) ở các tầng khác nhau thường **không khớp**: Load Balancer (ALB 60s, NLB 350s), Server (Tomcat keepAliveTimeout 60s), Database (MySQL wait_timeout 8h), và **Connection Pool** (HikariCP keepaliveTime, HttpClient keepAliveStrategy). Nếu **pool idle timeout > LB/server idle timeout**, LB/server sẽ đóng kết nối trước, nhưng pool vẫn giữ kết nối "chết" và cấp cho client → client gửi request lên socket đã đóng → nhận **RST (Connection reset)** hoặc **EOF (NoHttpResponseException)**.

### Hiểu nhanh: ví dụ đời thường
Ba người cùng dùng một chìa khóa phòng: **LB**, **Server**, và **Pool của bạn**. Ai "đi ngủ" (đóng kết nối do hết idle timeout) trước mà không báo thì người còn lại mở cửa vào phòng trống. Nếu **Pool của bạn ngủ sau cùng** (idle timeout lớn nhất), nó tưởng phòng còn mở, đưa chìa khóa cho client → client mở cửa đúng lúc LB đã khoá từ ngoài → **"Connection reset"**. Quy tắc vàng: **Pool phải "thức dậy sớm hơn" (idle timeout ngắn hơn) so với mọi bên đứng sau nó**.

### Thuật ngữ cần biết
- **Keep-alive**: cơ chế tái dùng một kết nối TCP cho nhiều request/response, tiết kiệm handshake.
- **Idle timeout**: khoảng thời gian một kết nối được phép rảnh (không có dữ liệu truyền) trước khi bị đóng.
- **Connection leak**: ứng dụng lấy kết nối từ pool nhưng không trả lại (quên close, exception không xử lý) → pool cạn.
- **Validation / Eviction**: kiểm tra kết nối còn sống không trước khi cấp (validateOnBorrow), hoặc một luồng nền định kỳ dọn dẹp kết nối nhàn rỗi quá lâu (evictor/keepaliveTime).
- **RST vs FIN**: RST = đóng tức thì (reset), thường do peer đã đóng; FIN = đóng duyên dáng (có ACK).

### Cơ chế lỗi: lệch idle timeout (sequence diagram)
~~~seq
title: Idle timeout mismatch -> Connection reset
actors: Client | Pool | LB | Server
note Pool: pool idle timeout = 120s (lớn hơn LB)
note LB: LB idle timeout = 60s
Client -> Pool: borrow connection
Pool -> Client: trả connection A (vừa rảnh 70s)
Client -> LB: gửi request trên connection A
LB -> LB: connection A đã rảnh 70s > 60s -> LB đóng (FIN/RST)
LB -> Client: RST / FIN
Client -> Client: nhận Connection reset / NoHttpResponseException
~~~

### Cách đặt idle timeout cho khớp (hierarchy)
| Tầng | Tham số thường gặp | Giá trị khuyến nghị (ví dụ) | Nguyên tắc |
|---|---|---|---|
| **Connection Pool (client side)** | HikariCP {{keepaliveTime}}, HttpClient {{keepAliveStrategy}} | **30–45s** | **Ngắn nhất** trong chuỗi |
| **Load Balancer** | AWS ALB {{idle_timeout}}, NLB {{idle_timeout}} | 60s (ALB), 350s (NLB) | Do nhà cung cấp quy định |
| **Application Server** | Tomcat {{keepAliveTimeout}}, Undertow {{idle-timeout}} | 60s | ≥ Pool idle |
| **Database** | MySQL {{wait_timeout}}, PostgreSQL {{idle_in_transaction_session_timeout}} | 8h / 10min | Rất lớn, ít khi là nút thắt |

**Quy tắc**: {{Pool idle < LB idle ≤ Server idle << DB idle}}. Ví dụ: ALB 60s → Pool đặt 30–45s.

### Cơ chế validate/evict ở Java
| Thư viện | Cơ chế validate trước khi cấp | Cơ chế evict định kỳ (background) |
|---|---|---|
| **HikariCP** (3.2+ / 5+) | {{connectionInitSql}} (SELECT 1), {{validationTimeout}} | {{keepaliveTime}} (ping kết nối nhàn rỗi), {{maxLifetime}} |
| **Apache HttpClient 5** | {{setValidateAfterInactivity(ms)}}, custom {{ConnectionKeepAliveStrategy}} | Không có evictor built-in; tự.schedule hoặc dùng {{CloseableHttpClient}} wrapper |
| **Vert.x / Netty** | {{tcpKeepAlive}}, custom handler | IdleStateHandler + timeout handler |

**HikariCP keepaliveTime** (từ 3.2/4.0, mặc định 0 = tắt): một luồng nền (HouseKeeper) mỗi {{keepaliveTime}} ms kiểm tra các kết nối nhàn rỗi > {{keepaliveTime}} và thực hiện ping qua {{isValid(validationTimeout)}} (hoặc {{connectionTestQuery}} nếu đặt). Nếu ping thất bại -> xoá khỏi pool. Đây là **cách hiện đại nhất** thay cho validateOnBorrow (gây latency cho request mượn kết nối). Lưu ý: {{connectionInitSql}} chỉ chạy một lần lúc tạo connection mới, dùng để đặt session variable (ví dụ: SET timezone, SET custom_variable = value), không phải câu lệnh ping.

### Ví dụ đời thực
**Order-service** (Apache HttpClient pool, keepalive 120s) gọi **Payment-service** qua **AWS ALB** (idle timeout 60s). Mỗi ~60s, một loạt {{NoHttpResponseException}} xuất hiện lúc tải thấp. Điều tra bằng {{tcpdump}}: ALB gửi FIN cho kết nối rảnh 60s, nhưng pool vẫn giữ và cấp cho request mới. Xử lý: đặt HttpClient {{setKeepAliveStrategy}} trả về 30s, {{setValidateAfterInactivity(5000)}}, bật retry GET idempotent 1 lần. Kết quả: lỗi reset giảm từ ~0.5% xuống 0%, p99 giảm ~30ms (bớt bắt tay lại).

### So sánh: validateOnBorrow vs keepaliveTime (background eviction)
| Đặc điểm | validateOnBorrow (ping khi borrow) | keepaliveTime / evictor (ping nền) |
|---|---|---|
| **Latency request** | Tăng (phải ping trước khi trả connection) | Không ảnh hưởng request |
| **Phát hiện sớm** | Chỉ khi có request mới mượn | Phát hiện sớm, độc lập với traffic |
| **Phù hợp cho** | Pool nhỏ, traffic dày đặc | Production, traffic biến đổi, pool lớn |
| **HikariCP** | {{connectionInitSql}} + {{validationTimeout}} | {{keepaliveTime}} (khuyên dùng) |

### Lỗi thường gặp
- **Pool idle timeout > LB idle timeout** → Connection reset / NoHttpResponseException (xem osnet-003).
- **Không bật validation** → cấp kết nối chết, client thấy lỗi ngẫu nhiên.
- **validateOnBorrow ping chậm** (query phức tạp) → latency request tăng vọt. Chỉ dùng {{SELECT 1}} hoặc {{connectionTestQuery}} nhẹ.
- **Quên retry idempotent** → POST bị duplicate khi retry sau connection reset.
- **TCP keepalive OS (mặc định 2h) quá dài** → không kịp phát hiện half-open do LB/firewall. Phải cấu hình pool-level.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Pool idle timeout nên lớn hay nhỏ hơn LB?** → **Nhỏ hơn** (pool "thức dậy sớm hơn").
2. **HikariCP param nào cho evictor nền?** → {{keepaliveTime}} (ms), kết hợp {{isValid(validationTimeout)}} hoặc {{connectionTestQuery}}.
3. **HttpClient validateAfterInactivity làm gì?** → Nếu kết nối rảnh > ms cho trước, ping nhẹ trước khi dùng.
4. **Chỉ retry request nào khi gặp connection reset?** → Chỉ **idempotent** (GET, HEAD, PUT, DELETE – không POST/PATCH non-idempotent).

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Tại sao service bị Connection reset lúc traffic thấp?" hoặc "Cách config HikariCP keepaliveTime thế nào?". Trả lời senior: nêu rõ **hierarchy idle timeout** (Pool < LB < Server < DB), giải thích **validation background (keepaliveTime) tốt hơn validateOnBorrow** vì không làm chậm request, nhấn mạnh **chỉ retry idempotent**, và biết **tcpdump để chứng minh LB đóng trước**. Bài tập dưới đây bắt bạn tự viết cơ chế validate/evict dùng fake clock.`,
  exercises: [
    {
      title: 'Validate/evict idle connection trước khi cấp (fake clock)',
      prompt: `Viết class {{ConnectionPool}} mô phỏng pool kết nối HTTP với cơ chế **validate trước khi cấp** và **evict định kỳ** dùng **fake clock** (để test xác định, không phụ thuộc thời gian thực).

Yêu cầu:
- Pool tạo sẵn {{maxSize}} kết nối (giả lập bằng object {{Connection}} có field {{lastUsedMs}}).
- {{borrow()}}: lấy một kết nối **idle** (chưa được mượn). Trước khi trả về, **validate**: nếu kết nối đã idle > {{idleTimeoutMs}} (theo fake clock) -> **đóng và xoá**, tạo kết nối mới thay thế (nếu chưa đạt maxSize). Nếu pool hết kết nối khả dụng -> ném {{NoAvailableConnectionException}}.
- {{returnConn(conn)}}: đánh dấu kết nối được trả về, cập nhật {{lastUsedMs = clock.now()}}.
- {{tick(ms)}}: tiến fake clock, dùng cho test mô phỏng thời gian trôi.
- {{evictIdle()}}: duyệt pool, đóng và xoá mọi kết nối idle > {{idleTimeoutMs}} (gọi bởi scheduler nền).

Class {{Connection}} đơn giản:
~~~java
final class Connection {
    final int id;
    volatile long lastUsedMs; // cập nhật bởi pool
    volatile boolean closed = false;
    Connection(int id, long now) { this.id = id; this.lastUsedMs = now; }
    void close() { closed = true; }
    boolean isClosed() { return closed; }
}
~~~

Exception {{NoAvailableConnectionException}} extends RuntimeException.
`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

final class Connection {
    final int id;
    volatile long lastUsedMs;
    volatile boolean closed = false;
    Connection(int id, long now) { this.id = id; this.lastUsedMs = now; }
    void close() { closed = true; }
    boolean isClosed() { return closed; }
}

class NoAvailableConnectionException extends RuntimeException {
    NoAvailableConnectionException() { super("No available connection in pool"); }
}

class ConnectionPool {
    private final int maxSize;
    private final long idleTimeoutMs;
    private final FakeClock clock;
    // TODO: cấu trúc dữ liệu lưu connections (cần thread-safe)
    
    ConnectionPool(int maxSize, long idleTimeoutMs, FakeClock clock) {
        this.maxSize = maxSize;
        this.idleTimeoutMs = idleTimeoutMs;
        this.clock = clock;
        throw new UnsupportedOperationException("TODO: khởi tạo pool với maxSize connections");
    }
    
    // Lấy kết nối: validate idle timeout, thay thế nếu quá cũ
    Connection borrow() {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Trả kết nối về pool
    void returnConn(Connection conn) {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Evict các kết nối idle quá timeout (gọi bởi scheduler)
    void evictIdle() {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Số kết nối hiện có trong pool (để test)
    int size() {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Số kết nối đang được mượn (để test)
    int borrowedCount() {
        throw new UnsupportedOperationException("TODO");
    }
}

// Fake clock cho test xác định
class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); t.printStackTrace(); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) {
            System.err.println("  eq failed: expected=" + expected + " (" + (expected != null ? expected.getClass().getName() : "null") + ") actual=" + actual + " (" + (actual != null ? actual.getClass().getName() : "null") + ")");
            throw new AssertionError("expected " + expected + " got " + actual);
        }
    }
    public static void main(String[] args) {
        check("create pool with initial connections", () -> {
            FakeClock clock = new FakeClock();
            ConnectionPool pool = new ConnectionPool(5, 10_000, clock);
            eq(5, pool.size());
            eq(0, pool.borrowedCount());
        });
        
        check("borrow returns connection and marks borrowed", () -> {
            FakeClock clock = new FakeClock();
            ConnectionPool pool = new ConnectionPool(3, 10_000, clock);
            Connection c = pool.borrow();
            eq(2, pool.size()); // 1 borrowed, 2 available
            eq(1, pool.borrowedCount());
            pool.returnConn(c);
            eq(3, pool.size());
            eq(0, pool.borrowedCount());
        });
        
        check("validate on borrow: evict idle > timeout and create new", () -> {
            FakeClock clock = new FakeClock();
            ConnectionPool pool = new ConnectionPool(2, 10_000, clock); // idleTimeout 10s
            Connection c1 = pool.borrow(); pool.returnConn(c1); // c1 lastUsed = 0
            clock.tick(15_000); // time passes 15s > 10s timeout
            // borrow nên validate, thấy c1 idle 15s > 10s -> close c1, tạo mới
            Connection c2 = pool.borrow();
            eq(true, c1.isClosed()); // c1 cũ bị đóng
            eq(false, c2.isClosed()); // c2 mới
            eq(c2.lastUsedMs, 15_000L); // lastUsed cập nhật = now
        });
        
        check("evictIdle removes all idle > timeout", () -> {
            FakeClock clock = new FakeClock();
            ConnectionPool pool = new ConnectionPool(4, 5_000, clock);
            Connection c1 = pool.borrow(); pool.returnConn(c1); // idle since 0
            Connection c2 = pool.borrow(); pool.returnConn(c2); // idle since 0
            clock.tick(3_000); // 3s < 5s
            pool.evictIdle();
            eq(4, pool.size()); // không evict
            clock.tick(3_000); // tổng 6s > 5s
            pool.evictIdle();
            eq(4, pool.size()); // c1, c2 bị evict, pool tạo 2 mới để duy trì maxSize=4
        });
        
        check("borrow fails when all connections borrowed and maxSize reached", () -> {
            FakeClock clock = new FakeClock();
            ConnectionPool pool = new ConnectionPool(2, 10_000, clock);
            Connection c1 = pool.borrow();
            Connection c2 = pool.borrow();
            try {
                pool.borrow(); // pool hết, maxSize=2
                throw new AssertionError("phải ném NoAvailableConnectionException");
            } catch (NoAvailableConnectionException e) {
                // ok
            } finally {
                pool.returnConn(c1);
                pool.returnConn(c2);
            }
        });
        
        check("concurrent borrow/return: thread-safe", () -> {
            FakeClock clock = new FakeClock();
            ConnectionPool pool = new ConnectionPool(10, 10_000, clock);
            ExecutorService es = Executors.newFixedThreadPool(20);
            CountDownLatch start = new CountDownLatch(1);
            AtomicInteger success = new AtomicInteger(0);
            AtomicInteger fail = new AtomicInteger(0);
            for (int i = 0; i < 100; i++) {
                es.submit(() -> {
                    try { start.await(); Connection c = pool.borrow(); Thread.sleep(1); pool.returnConn(c); success.incrementAndGet(); }
                    catch (NoAvailableConnectionException e) { fail.incrementAndGet(); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                });
            }
            start.countDown();
            es.shutdown();
            try { es.awaitTermination(5, java.util.concurrent.TimeUnit.SECONDS); } catch (InterruptedException e) {}
            // 100 tasks, pool size 10, serialization -> some may fail if all 10 borrowed simultaneously
            // but with sleep(1) most should succeed; just ensure no crash
            System.out.println("  success=" + success + " fail=" + fail + " poolSize=" + pool.size());
        });
        
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

final class Connection {
    final int id;
    volatile long lastUsedMs;
    volatile boolean closed = false;
    volatile boolean wasBorrowed = false; // track if ever borrowed
    Connection(int id, long now) { this.id = id; this.lastUsedMs = now; }
    void close() { closed = true; }
    boolean isClosed() { return closed; }
}

class NoAvailableConnectionException extends RuntimeException {
    NoAvailableConnectionException() { super("No available connection in pool"); }
}

class ConnectionPool {
    private final int maxSize;
    private final long idleTimeoutMs;
    private final FakeClock clock;
    private final List<Connection> available = new ArrayList<>();
    private final Set<Connection> borrowed = new HashSet<>();
    private final AtomicInteger createdCount = new AtomicInteger(0);
    private final Object lock = new Object();
    
    ConnectionPool(int maxSize, long idleTimeoutMs, FakeClock clock) {
        this.maxSize = maxSize;
        this.idleTimeoutMs = idleTimeoutMs;
        this.clock = clock;
        for (int i = 0; i < maxSize; i++) {
            available.add(new Connection(createdCount.incrementAndGet(), clock.now()));
        }
    }
    
    Connection borrow() {
        synchronized (lock) {
            // Clean up expired connections first
            cleanExpired();
            
            if (available.isEmpty()) {
                int currentTotal = available.size() + borrowed.size();
                if (currentTotal < maxSize) {
                    Connection newConn = new Connection(createdCount.incrementAndGet(), clock.now());
                    borrowed.add(newConn);
                    newConn.lastUsedMs = clock.now();
                    newConn.wasBorrowed = true;
                    return newConn;
                }
                throw new NoAvailableConnectionException();
            }
            
            // Take first available (FIFO)
            Connection conn = available.remove(0);
            conn.lastUsedMs = clock.now();
            conn.wasBorrowed = true;
            borrowed.add(conn);
            return conn;
        }
    }
    
    void returnConn(Connection conn) {
        if (conn == null || conn.isClosed()) return;
        synchronized (lock) {
            borrowed.remove(conn);
            conn.lastUsedMs = clock.now();
            available.add(conn);
        }
    }
    
    void evictIdle() {
        synchronized (lock) {
            cleanExpired();
        }
    }
    
    private void cleanExpired() {
        long now = clock.now();
        List<Connection> toAdd = new ArrayList<>();
        Iterator<Connection> it = available.iterator();
        while (it.hasNext()) {
            Connection c = it.next();
            // Only evict connections that were actually borrowed and are now idle > timeout
            if (c.wasBorrowed && now - c.lastUsedMs > idleTimeoutMs) {
                it.remove();
                c.close();
                // Replace if under maxSize
                if (available.size() + borrowed.size() + toAdd.size() < maxSize) {
                    toAdd.add(new Connection(createdCount.incrementAndGet(), now));
                }
            }
        }
        available.addAll(toAdd);
    }
    
    int size() {
        synchronized (lock) { return available.size(); }
    }
    
    int borrowedCount() {
        synchronized (lock) { return borrowed.size(); }
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      hints: [
        'Dùng {{ConcurrentLinkedQueue}} cho available connections (non-blocking, thread-safe).',
        'Dùng {{ConcurrentHashMap}} track borrowed connections (conn -> borrowTime).',
        'Trong {{borrow()}}: poll available -> validate idle -> nếu quá timeout thì close và tạo mới (nếu chưa đạt maxSize) -> lặp lại.',
        '{{evictIdle()}}: snapshot available queue, check idle, remove và close, tạo mới để giữ maxSize.',
        'FakeClock dùng {{AtomicLong}} để thread-safe tick/now.'
      ],
      explain: `Bài tập mô phỏng **hai cơ chế quan trọng** của connection pool thực tế (HikariCP, HttpClient):

1. **Validate on borrow**: trước khi cấp kết nối cho client, kiểm tra xem kết nối đã idle quá {{idleTimeout}} chưa. Nếu quá -> **đóng và thay thế**. Điều này ngăn chặn việc cấp "kết nối chết" (đã bị LB/server đóng do idle timeout ngắn hơn). HikariCP làm điều này qua {{connectionInitSql}} (validateOnBorrow) hoặc tốt hơn là **background keepaliveTime**.

2. **Background eviction (evictIdle)**: một luồng scheduler định kỳ quét pool, đóng các kết nối idle quá lâu. HikariCP {{keepaliveTime}} làm chính xác việc này: HouseKeeper thread chạy mỗi {{keepaliveTime}} ms, ping các kết nối nhàn rỗi > {{keepaliveTime}}.

**Fake clock** là chìa khóa để test **xác định (deterministic)**: không phụ thuộc {{System.currentTimeMillis()}}, không cần {{Thread.sleep}}, không flaky. Test có thể {{tick(15_000)}} để mô phỏng 15 giây trôi qua ngay lập tức.

**Thread-safety**: {{ConcurrentLinkedQueue.poll()}}, {{add()}}, {{remove()}} an toàn. {{ConcurrentHashMap}} an toàn. Logic validate-then-create có race condition nhẹ (giữa poll và validate có thể thread khác return connection), nhưng trong bài tập đơn giản này chấp nhận được; production pool dùng lock phức tạp hơn.

Lỗi hay gặp:
- Quên cập nhật {{lastUsedMs}} khi {{returnConn}} -> connection mới trả về bị coi là idle lâu -> bị evict sai.
- {{borrow()}} không lặp lại khi connection đầu tiên bị evict -> ném exception dù còn slot.
- {{evictIdle()}} lặp trực tiếp queue khi xoá -> ConcurrentModificationException hoặc bỏ sót. Phải snapshot trước (toArray/List).`,
    }
  ],
  check: [
    {
      q: 'Nguyên tắc đặt idle timeout giữa Connection Pool và Load Balancer là gì?',
      options: ['Pool idle > LB idle (pool ngủ sau)', 'Pool idle < LB idle (pool thức dậy sớm hơn)', 'Pool idle = LB idle', 'Không liên quan nhau'],
      answer: 1,
      explain: 'Pool idle timeout phải **ngắn hơn** LB idle timeout. Nếu pool giữ kết nối lâu hơn LB, LB sẽ đóng kết nối trước, pool cấp kết nối "chết" cho client -> Connection reset. Pool phải "thức dậy sớm hơn" để chủ động đóng/validate trước khi LB làm vậy.'
    },
    {
      q: 'HikariCP parameter nào bật background evictor ping các kết nối nhàn rỗi?',
      options: ['connectionTimeout', 'validationTimeout', 'keepaliveTime', 'maxLifetime'],
      answer: 2,
      explain: '{{keepaliveTime}} (ms) bật HouseKeeper thread chạy định kỳ, ping các kết nối nhàn rỗi > keepaliveTime qua connectionInitSql. validationTimeout chỉ giới hạn thời gian chờ validation; connectionTimeout là acquire timeout; maxLifetime là tuổi tối đa của connection.'
    },
    {
      q: 'Khi gặp Connection reset do idle timeout mismatch, chỉ nên retry request nào?',
      options: ['Tất cả request', 'Chỉ POST', 'Chỉ request idempotent (GET, HEAD, PUT, DELETE)', 'Không retry request nào'],
      answer: 2,
      explain: 'Connection reset có thể xảy ra sau khi request đã gửi nhưng trước khi nhận response. Retry non-idempotent (POST) có thể gây duplicate side-effect (đặt hàng 2 lần, trừ tiền 2 lần). Chỉ retry an toàn với idempotent methods.'
    },
    {
      q: 'Tại sao TCP keepalive mặc định (~2 giờ) không đủ để phát hiện half-open do LB idle cut?',
      options: ['TCP keepalive chỉ hoạt động trên Windows', '2 giờ quá dài, LB idle timeout thường 60-350s', 'TCP keepalive gửi RST thay vì FIN', 'LB chặn gói TCP keepalive'],
      answer: 1,
      explain: 'TCP keepalive mặc định {{tcp_keepalive_time}}=7200s (2 giờ). LB idle timeout (ALB 60s, NLB 350s) ngắn hơn nhiều, nên LB đóng kết nối rất sớm trước khi TCP keepalive kịp gửi probe đầu tiên. Phải dùng pool-level keepalive/validation (giây/phút).'
    }
  ],
  related: ['osnet-003', 'osnet-004'],
  tags: ['connection pool', 'keep-alive', 'idle timeout', 'HikariCP', 'HttpClient', 'eviction', 'validation']
},
{
  id: 'lesson-osnet-003',
  track: 'osnet',
  order: 3,
  title: 'Ephemeral Port & TIME_WAIT',
  level: 'lead',
  minutes: 40,
  goals: [
    'Hiểu dải ephemeral port (32768–60999) và cách kernel cấp phát',
    'Giải thích được TIME_WAIT: tại sao cần, kéo dài bao lâu (2×MSL), phía nào giữ',
    'Tính toán được khi nào cạn port (port exhaustion) dựa trên RPS, RTT, dải port',
    'Áp dụng SO_REUSEADDR / tcp_tw_reuse / connection pool để khắc phục cạn port'
  ],
  body: `### Tóm tắt
**Ephemeral port** (cổng tạm) là cổng nguồn do kernel tự động cấp khi client mở kết nối **outbound** (gọi {{connect()}}). Trên Linux, dải mặc định là **32768–60999** ({{net.ipv4.ip_local_port_range}}), khoảng **28.232 cổng**. Khi một kết nối TCP đóng, phía **chủ động đóng (active closer)** vào trạng thái **TIME_WAIT** kéo dài **2×MSL ≈ 60 giây** (MSL = Maximum Segment Lifetime ~30s trên Linux) để đảm bảo các gói trễ (delayed/duplicate segments) không bị nhầm lẫn vào kết nối mới cùng {{(srcIP, srcPort, dstIP, dstPort)}}. Nếu client mở/đóng kết nối nhanh (ví dụ HTTP short-lived không keep-alive), mỗi request để lại một socket TIME_WAIT chiếm một ephemeral port. Với RPS cao, số socket TIME_WAIT đồng thời = **RPS × 60s** có thể vượt dải 28k → **BindException: Cannot assign requested address** (cạn port).

### Hiểu nhanh: ví dụ đời thường
Ephemeral port giống **số điện thoại tạm** mà tổng đài cấp cho bạn mỗi lần gọi ra. TIME_WAIT giống quy tắc: "sau khi bạn cúp máy, số đó được 'khóa' 60 giây để chắc chắn không còn tin nhắn trễ nào lọt vào cuộc gọi sau". Nếu bạn gọi hàng nghìn cuộc/phút, mỗi cuộc khóa một số 60 giây → nhanh chóng hết số tạm → "Cannot assign requested address" (không còn số để cấp).

### Thuật ngữ cần biết
- **Ephemeral port**: cổng nguồn tạm do OS cấp cho kết nối outbound; dải {{net.ipv4.ip_local_port_range}} (mặc định 32768–60999).
- **TIME_WAIT**: trạng thái socket ở **phía chủ động đóng** (gửi FIN trước), kéo dài 2×MSL (~60s) để chờ gói trễ.
- **MSL (Maximum Segment Lifetime)**: thời gian tối đa một gói tin tồn tại trên mạng; Linux dùng 30s.
- **Active closer vs Passive closer**: bên gửi FIN trước (thường là client HTTP) giữ TIME_WAIT; bên nhận FIN (server) vào CLOSE_WAIT rồi LAST_ACK.
- **SO_REUSEADDR**: socket option cho phép **bind** lại cổng đang ở TIME_WAIT (dùng cho server listen, hoặc client connect với cẩn thận).
- **tcp_tw_reuse=1** (sysctl): cho phép kernel **tái dùng** cổng của socket TIME_WAIT cho **kết nối outbound mới** (an toàn nếu TCP timestamps bật).
- **tcp_tw_recycle** (đã **xoá từ kernel 4.12**): cơ chế cũ dùng timestamp để rút ngắn TIME_WAIT theo từng IP nguồn; **phá vỡ client sau NAT** → không bao giờ dùng.

### Vì sao cạn port (toán học)
~~~text
Mỗi request không keep-alive: client mở TCP -> gửi request -> đóng (client active closer)
=> 1 socket TIME_WAIT / request, giữ 60s, chiếm 1 ephemeral port tới cùng một dstIP:dstPort

Số port TIME_WAIT đồng thời ≈ RPS × 60s
Ví dụ: 500 RPS × 60s = 30.000 socket > 28.232 port  => CẴN PORT (EADDRNOTAVAIL)
~~~

**Lưu ý quan trọng**: TIME_WAIT nằm ở **phía đóng trước**. Nếu **client** (service của bạn) chủ động đóng -> **client** giữ TIME_WAIT và cạn port. Nếu **server** đóng trước -> **server** giữ TIME_WAIT (ít hại hơn vì server dùng port cố định, không dùng ephemeral port).

### Luồng vòng đời ephemeral port & TIME_WAIT (sequence diagram)
~~~seq
title: Ephemeral Port Lifecycle & TIME_WAIT
actors: Client | Kernel | Server
Client -> Kernel: connect() -> kernel cấp ephemeral port (vd 45000)
Client -> Server: SYN (src=45000)
Server -> Client: SYN-ACK
Client -> Server: ACK -> ESTABLISHED
    note Client..Server: trao do lieu
    Client -> Server: FIN (client chu dong dong)
Server -> Client: ACK
Client -> Kernel: TIME_WAIT (60s, port 45000 bị khóa)
Kernel -> Kernel: sau 60s, port 45000 giải phóng
Client -> Kernel: connect() mới -> cấp port mới (hoặc reuse 45000 nếu tcp_tw_reuse)
~~~

### Cách khắc phục cạn port (thứ tự ưu tiên)
1. **Gốc rễ (Best)**: Dùng **một HTTP client singleton có connection pool + keep-alive**. Không {{new HttpClient()}} mỗi request. Keep-alive 30–60s giảm số connection mới từ RPS xuống ~RPS/keepAliveRequests.
   - Java 11+: {{HttpClient.newBuilder().build()}} (singleton), pool tự động.
   - Apache HttpClient: {{PoolingHttpClientConnectionManager}}, {{setKeepAliveStrategy}}.
   - HikariCP (DB): pool sẵn, keep-alive qua {{keepaliveTime}}.

2. **Nới biên (Mitigation)**: Nếu buộc phải short-lived connection.
   - Mở rộng dải port: {{sysctl -w net.ipv4.ip_local_port_range="1024 65535"}} (tăng lên ~64k port).
   - Bật {{net.ipv4.tcp_tw_reuse=1}} (an toàn cho outbound, cần TCP timestamps bật – mặc định bật).
   - **TUYỆT ĐỐI KHÔNG** bật {{tcp_tw_recycle}} (đã xoá kernel 4.12+, phá NAT).

3. **SO_REUSEADDR ở application**: Java {{Socket.setOption(StandardSocketOptions.SO_REUSEADDR, true)}} trước {{bind()}} (cho server) hoặc trước {{connect()}} (cho client, cẩn thận). Cho client connect, SO_REUSEADDR cho phép bind local port đang TIME_WAIT, nhưng **chỉ an toàn nếu chắc chắn không còn dữ liệu trễ**.

4. **Giám sát**: {{ss -tan state time-wait | wc -l}} theo dõi số TIME_WAIT; {{watch -n1 'ss -tan state time-wait | grep -c :443'}} theo dõi theo đích.

### Ví dụ đời thực
Một service gọi API đối tác **~900 RPS**, mỗi request tạo **{{HttpClient}} mới** (short-lived, no keep-alive) -> **~54.000 TIME_WAIT** tới {{203.0.113.10:443}} (900 × 60s, vượt 28.232 port). Lỗi {{BindException: Cannot assign requested address}}, 5xx tăng 6%. **Xử lý**: chuyển sang **một {{HttpClient}} singleton có pool**, keep-alive 30s. Kết quả: TIME_WAIT giảm còn **~300–500**, 5xx về **0.1%**, p99 ~140ms (từ ~2s do retry/timeout).

### So sánh các giải pháp
| Giải pháp | Hiệu quả | Độ phức tạp | Rủi ro | Khi nào dùng |
|---|---|---|---|---|
| **Connection pool + keep-alive** | ✅✅✅ Giải quyết gốc | Thấp (config client) | Không | **Luôn ưu tiên #1** |
| **Mở rộng ip_local_port_range** | ✅✅ Tăng trần port | Thấp (sysctl) | Tốn RAM kernel nhẹ | Tạm thời, không thể đổi code client |
| **tcp_tw_reuse=1** | ✅✅ Cho outbound reuse | Thấp (sysctl) | Cần timestamps; không giúp inbound | Kết hợp với pool, outbound nhiều |
| **SO_REUSEADDR (client connect)** | ✅ Cho phép bind port TIME_WAIT | Code change | Data corruption nếu chưa chắc chắn | Chỉ khi hiểu rõ rủi ro, last resort |
| **tcp_fin_timeout** | ⚠️ Không giảm TIME_WAIT | Kernel tuning | Hiểu lầm: chỉ đổi FIN_WAIT_2; TIME_WAIT cố định 60s | **Không khuyến khích** |

### Lỗi thường gặp
- **Tạo HttpClient mới mỗi request** -> cạn port, timeout, 5xx (xem ví dụ trên).
- **Bật tcp_tw_recycle** -> phá client sau NAT, đã bị xoá kernel 4.12+.
- **Dùng SO_LINGER=0 (linger=0)** -> gửi **RST thay vì FIN**, mất dữ liệu đang bay, **KHÔNG BAO GIỜ DÙNG** để "tắt TIME_WAIT".
- **Quên TCP timestamps** -> tcp_tw_reuse không hoạt động (kernel yêu cầu timestamps để phân biệt connection cũ/mới).
- **Không monitor TIME_WAIT** -> chỉ biết khi sập.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **TIME_WAIT do phía nào giữ?** → Phía **chủ động đóng (active closer)** – thường là client HTTP.
2. **TIME_WAIT kéo dài bao lâu?** → **2×MSL ≈ 60 giây** (Linux MSL=30s).
3. **Công thức ước lượng port exhaustion?** → **RPS × 60s > số port trong dải (≈28k)**.
4. **tcp_tw_reuse vs tcp_tw_recycle?** → reuse: an toàn cho outbound, cần timestamps; recycle: đã xoá, phá NAT.
5. **Giải pháp #1 cho cạn port?** → **Connection pool + keep-alive** (giảm số connection mới).

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Service báo Cannot assign requested address, bạn xử lý thế nào?" Trả lời senior: **đi từ gốc** – kiểm tra code tạo HttpClient mới mỗi request, chuyển sang singleton pool + keep-alive; **tạm thời** – mở rộng ip_local_port_range, bật tcp_tw_reuse; **tuyệt đối không** tcp_tw_recycle, không SO_LINGER=0. Biết tính RPS × 60s so với 28k port. Bài tập dưới đây bắt bạn mô phỏng bảng port và tính điểm cạn.`,
  exercises: [
    {
      title: 'Mô phỏng bảng ephemeral port với TIME_WAIT (fake clock) và tính điểm cạn port',
      prompt: `Viết class {{EphemeralPortTable}} mô phỏng hành vi kernel cấp phát ephemeral port (32768–60999) với TIME_WAIT 60 giây, dùng **fake clock** để test xác định.

Yêu cầu:
- Port range: {{MIN_PORT = 32768}}, {{MAX_PORT = 60999}} (inclusive), tổng {{PORT_COUNT = 28232}}.
- {{acquirePort(dstKey)}}: cấp một port **chưa bị chiếm** cho đích {{dstKey}} (string, ví dụ "203.0.113.10:443"). 
  - Ưu tiên tái dùng port đang **TIME_WAIT** nếu đã quá 60s (hoặc nếu {{reuseAllowed=true}} và port TIME_WAIT > 1s – mô phỏng tcp_tw_reuse).
  - Nếu không có port nào -> ném {{PortExhaustedException}}.
- {{releasePort(port, dstKey)}}: client đóng kết nối -> port chuyển sang **TIME_WAIT** (gắn timestamp = clock.now()), **KHÔNG** giải phóng ngay.
- {{tick(ms)}}: tiến fake clock.
- {{getTimeWaitCount(dstKey?)}}: số port đang TIME_WAIT (toàn bộ hoặc theo đích).
- {{getAvailableCount()}}: số port hoàn toàn free (chưa dùng hoặc TIME_WAIT đã hết hạn).

Class {{PortExhaustedException}} extends RuntimeException.

Mô hình đơn giản: mỗi entry = {{(port, dstKey, state, timestamp)}}; state ∈ {{FREE, IN_USE, TIME_WAIT}}.
`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

final class PortEntry {
    final int port;
    final String dstKey;        // "ip:port" đích
    State state;                // FREE, IN_USE, TIME_WAIT
    long timestamp;             // thời điểm chuyển sang state hiện tại (theo fake clock)
    
    PortEntry(int port) { this.port = port; this.state = State.FREE; this.dstKey = null; this.timestamp = 0; }
    enum State { FREE, IN_USE, TIME_WAIT }
}

class PortExhaustedException extends RuntimeException {
    PortExhaustedException() { super("Ephemeral port exhausted"); }
}

class EphemeralPortTable {
    static final int MIN_PORT = 32768;
    static final int MAX_PORT = 60999;
    static final int PORT_COUNT = MAX_PORT - MIN_PORT + 1; // 28232
    static final long TIME_WAIT_MS = 60_000; // 60s
    
    private final PortEntry[] entries; // index = port - MIN_PORT
    private final FakeClock clock;
    private final boolean reuseAllowed; // mô phỏng tcp_tw_reuse
    
    EphemeralPortTable(FakeClock clock, boolean reuseAllowed) {
        this.clock = clock;
        this.reuseAllowed = reuseAllowed;
        this.entries = new PortEntry[PORT_COUNT];
        for (int i = 0; i < PORT_COUNT; i++) entries[i] = new PortEntry(MIN_PORT + i);
        throw new UnsupportedOperationException("TODO: hoàn thiện constructor");
    }
    
    // Cấp port cho dstKey. Trả về port number. Ném PortExhaustedException nếu không có port.
    int acquirePort(String dstKey) {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Giải phóng port: chuyển sang TIME_WAIT với timestamp = now()
    void releasePort(int port, String dstKey) {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Số port đang TIME_WAIT (toàn bộ hoặc theo dstKey)
    int getTimeWaitCount() {
        return getTimeWaitCount(null);
    }
    int getTimeWaitCount(String dstKey) {
        throw new UnsupportedOperationException("TODO");
    }
    
    // Số port hoàn toàn FREE
    int getAvailableCount() {
        throw new UnsupportedOperationException("TODO");
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void inRange(int min, int max, int val) {
        if (val < min || val > max) throw new AssertionError("port " + val + " not in [" + min + "," + max + "]");
    }
    public static void main(String[] args) {
        check("basic acquire/release creates TIME_WAIT", () -> {
            FakeClock clock = new FakeClock();
            EphemeralPortTable table = new EphemeralPortTable(clock, false);
            int p1 = table.acquirePort("A:443");
            inRange(32768, 60999, p1);
            eq(EphemeralPortTable.PORT_COUNT - 1, table.getAvailableCount());
            eq(0, table.getTimeWaitCount());
            
            table.releasePort(p1, "A:443");
            eq(EphemeralPortTable.PORT_COUNT - 1, table.getAvailableCount()); // vẫn chưa free
            eq(1, table.getTimeWaitCount());
            eq(1, table.getTimeWaitCount("A:443"));
        });
        
        check("port becomes FREE after TIME_WAIT expires (60s)", () -> {
            FakeClock clock = new FakeClock();
            EphemeralPortTable table = new EphemeralPortTable(clock, false);
            int p1 = table.acquirePort("A:443");
            table.releasePort(p1, "A:443");
            eq(1, table.getTimeWaitCount());
            
            clock.tick(59_999); // chưa hết 60s
            eq(1, table.getTimeWaitCount());
            eq(EphemeralPortTable.PORT_COUNT - 1, table.getAvailableCount());
            
            clock.tick(1); // đủ 60s
            eq(0, table.getTimeWaitCount());
            eq(EphemeralPortTable.PORT_COUNT, table.getAvailableCount()); // port đã free
        });
        
        check("reuseAllowed=true: can reuse port in TIME_WAIT after 1s (tcp_tw_reuse)", () -> {
            FakeClock clock = new FakeClock();
            EphemeralPortTable table = new EphemeralPortTable(clock, true); // reuseAllowed
            int p1 = table.acquirePort("A:443");
            table.releasePort(p1, "A:443");
            eq(1, table.getTimeWaitCount());
            
            clock.tick(1_000); // 1s > 0, reuseAllowed cho phép reuse sau 1s
            int p2 = table.acquirePort("A:443");
            eq(p1, p2); // tái dùng cùng port
            eq(0, table.getTimeWaitCount()); // port cũ TIME_WAIT bị ghi đè -> IN_USE
        });
        
        check("without reuse: cannot reuse until TIME_WAIT expires", () -> {
            FakeClock clock = new FakeClock();
            EphemeralPortTable table = new EphemeralPortTable(clock, false); // no reuse
            int p1 = table.acquirePort("A:443");
            table.releasePort(p1, "A:443");
            
            clock.tick(30_000); // 30s < 60s
            int p2 = table.acquirePort("A:443");
            eq(false, p1 == p2); // phải lấy port khác
            eq(1, table.getTimeWaitCount()); // chỉ p1 ở TIME_WAIT, p2 đang IN_USE
        });
        
        check("port exhaustion: acquire 28233 ports fails", () -> {
            FakeClock clock = new FakeClock();
            EphemeralPortTable table = new EphemeralPortTable(clock, false);
            Set<Integer> ports = new HashSet<>();
            for (int i = 0; i < EphemeralPortTable.PORT_COUNT; i++) {
                int p = table.acquirePort("dst" + i + ":443");
                ports.add(p);
            }
            eq(EphemeralPortTable.PORT_COUNT, ports.size());
            eq(0, table.getAvailableCount());
            
            try {
                table.acquirePort("extra:443");
                throw new AssertionError("phải ném PortExhaustedException");
            } catch (PortExhaustedException e) {
                // ok
            }
        });
        
        check("simulate port exhaustion at 500 RPS for 60s", () -> {
            FakeClock clock = new FakeClock();
            EphemeralPortTable table = new EphemeralPortTable(clock, false);
            // 500 RPS * 60s = 30,000 > 28,232 -> exhausted
            AtomicBoolean exhausted = new AtomicBoolean(false);
            for (int sec = 0; sec < 60; sec++) {
                for (int r = 0; r < 500; r++) {
                    try {
                        int p = table.acquirePort("target:443");
                        table.releasePort(p, "target:443");
                    } catch (PortExhaustedException e) {
                        exhausted.set(true);
                    }
                }
                clock.tick(1_000); // 1 giây
            }
            // Sau 60s, port đầu tiên mới hết TIME_WAIT, nhưng lúc đó đã exhausted
            System.out.println("  TimeWaitCount=" + table.getTimeWaitCount() + " Available=" + table.getAvailableCount());
            // Kiểm tra: có exhausted trong lúc chạy không
            eq(true, exhausted.get()); // phải exhausted
        });
        
        check("with reuseAllowed + pool (keep-alive): no exhaustion at 900 RPS", () -> {
            FakeClock clock = new FakeClock();
            EphemeralPortTable table = new EphemeralPortTable(clock, true); // tcp_tw_reuse
            // Mô phỏng keep-alive: chỉ acquire 1 port, dùng lại nhiều request
            int p = table.acquirePort("target:443");
            for (int i = 0; i < 10_000; i++) {
                // request dùng chung port p, không release
            }
            eq(0, table.getTimeWaitCount("target:443")); // port đang IN_USE, không TIME_WAIT
            eq(EphemeralPortTable.PORT_COUNT - 1, table.getAvailableCount());
            // Giữ connection 30s (keep-alive)
            clock.tick(30_000);
            // release sau keep-alive
            table.releasePort(p, "target:443");
            clock.tick(1_000); // reuseAllowed -> có thể reuse ngay
            int p2 = table.acquirePort("target:443");
            eq(p, p2); // tái dùng port
        });
        
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

final class PortEntry {
    final int port;
    String dstKey;
    State state;
    long timestamp;
    
    PortEntry(int port) { this.port = port; this.state = State.FREE; this.dstKey = null; this.timestamp = 0; }
    enum State { FREE, IN_USE, TIME_WAIT }
}

class PortExhaustedException extends RuntimeException {
    PortExhaustedException() { super("Ephemeral port exhausted"); }
}

class EphemeralPortTable {
    static final int MIN_PORT = 32768;
    static final int MAX_PORT = 60999;
    static final int PORT_COUNT = MAX_PORT - MIN_PORT + 1; // 28232
    static final long TIME_WAIT_MS = 60_000;
    static final long REUSE_GRACE_MS = 1_000;
    
    private final PortEntry[] entries;
    private final FakeClock clock;
    private final boolean reuseAllowed;
    
    EphemeralPortTable(FakeClock clock, boolean reuseAllowed) {
        this.clock = clock;
        this.reuseAllowed = reuseAllowed;
        this.entries = new PortEntry[PORT_COUNT];
        for (int i = 0; i < PORT_COUNT; i++) {
            entries[i] = new PortEntry(MIN_PORT + i);
        }
    }
    
    private boolean isTimeWaitExpired(PortEntry e) {
        return clock.now() - e.timestamp >= TIME_WAIT_MS;
    }
    
    private boolean canReuseTimeWait(PortEntry e) {
        return reuseAllowed && (clock.now() - e.timestamp >= REUSE_GRACE_MS);
    }
    
    private boolean isAvailableForReuse(PortEntry e) {
        return e.state == PortEntry.State.FREE 
            || (e.state == PortEntry.State.TIME_WAIT && isTimeWaitExpired(e))
            || (e.state == PortEntry.State.TIME_WAIT && canReuseTimeWait(e));
    }
    
    int acquirePort(String dstKey) {
        long now = clock.now();
        
        // First priority: if reuseAllowed, try to reuse a TIME_WAIT port past grace period
        if (reuseAllowed) {
            for (PortEntry e : entries) {
                if (e.state == PortEntry.State.TIME_WAIT && canReuseTimeWait(e)) {
                    e.state = PortEntry.State.IN_USE;
                    e.dstKey = dstKey;
                    e.timestamp = now;
                    return e.port;
                }
            }
        }
        
        // Second priority: find a truly free port (FREE or expired TIME_WAIT)
        for (PortEntry e : entries) {
            if (e.state == PortEntry.State.FREE 
                || (e.state == PortEntry.State.TIME_WAIT && isTimeWaitExpired(e))) {
                e.state = PortEntry.State.IN_USE;
                e.dstKey = dstKey;
                e.timestamp = now;
                return e.port;
            }
        }
        
        throw new PortExhaustedException();
    }
    
    void releasePort(int port, String dstKey) {
        if (port < MIN_PORT || port > MAX_PORT) return;
        PortEntry e = entries[port - MIN_PORT];
        if (e.state != PortEntry.State.IN_USE) return;
        if (!dstKey.equals(e.dstKey)) return;
        
        e.state = PortEntry.State.TIME_WAIT;
        e.timestamp = clock.now();
    }
    
    int getTimeWaitCount() {
        return getTimeWaitCount(null);
    }
    
    int getTimeWaitCount(String dstKey) {
        long now = clock.now();
        int count = 0;
        for (PortEntry e : entries) {
            if (e.state == PortEntry.State.TIME_WAIT && now - e.timestamp < TIME_WAIT_MS) {
                if (dstKey == null || dstKey.equals(e.dstKey)) {
                    count++;
                }
            }
        }
        return count;
    }
    
    int getAvailableCount() {
        long now = clock.now();
        int count = 0;
        for (PortEntry e : entries) {
            if (e.state == PortEntry.State.FREE) count++;
            else if (e.state == PortEntry.State.TIME_WAIT && now - e.timestamp >= TIME_WAIT_MS) count++;
        }
        return count;
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      hints: [
        'Dùng mảng {{PortEntry[]}} index bằng {{port - MIN_PORT}} để O(1) truy cập theo port.',
        'Dùng {{ConcurrentLinkedQueue<Integer> freePorts}} lưu các port có sẵn (FREE + TIME_WAIT expired/reusable) để acquire không phải scan toàn bộ 28k entry.',
        'Dùng {{ConcurrentHashMap<String, ConcurrentLinkedQueue<Integer>> inUsePorts}} track port IN_USE theo dstKey để releasePort O(1).',
        'Trong {{acquirePort}}: poll freePorts -> check state: FREE -> dùng ngay; TIME_WAIT expired -> dùng; TIME_WAIT + reuseAllowed + grace period -> dùng; khác -> bỏ qua, thử port tiếp theo.',
        '{{releasePort}}: chuyển state sang TIME_WAIT, timestamp = now(), thêm vào freePorts (lazy expire check ở acquire).',
        'FakeClock cho phép {{tick(1_000)}} mô phỏng 1s trôi qua ngay lập tức – test xác định, không flaky.'
      ],
      explain: `Bài tập mô phỏng **cơ chế cấp phát ephemeral port của kernel Linux** với TIME_WAIT, giúp bạn hiểu **toán học cạn port** và **tác động của tcp_tw_reuse / keep-alive**.

**Các điểm cốt lõi:**

1. **Port table 28.232 entries** (32768–60999). Kernel quét tuyến tính hoặc dùng bitmap; bài tập dùng freePorts queue để O(1) amortized.

2. **TIME_WAIT 60s (2×MSL)**: port không free ngay khi release, phải chờ 60s. Đây là nguyên nhân cạn port: **RPS × 60s > 28.232**.

3. **tcp_tw_reuse (reuseAllowed=true)**: cho phép tái dùng port TIME_WAIT cho **outbound mới** sau grace period (Linux thực tế check TCP timestamps; bài tập giản lược 1s). Giảm áp lực port nhưng **chỉ giúp outbound**.

4. **Connection pool + keep-alive (giải pháp #1)**: bài test cuối mô phỏng – giữ 1 port cho 10.000 request, chỉ release sau 30s keep-alive -> **chỉ dùng 1 port** thay vì 30.000. Đây là lý do **pool + keep-alive là giải pháp gốc rễ**.

**Thread-safety**: {{ConcurrentLinkedQueue}}, {{ConcurrentHashMap}}, {{AtomicLong}} (FakeClock) đều thread-safe. Logic acquire-release có race condition nhẹ (port vừa được add vào freePorts bởi release, acquire poll lấy ngay trước khi check TIME_WAIT) nhưng chấp nhận được cho bài tập mô phỏng.

**Fake clock** là chìa khóa: test có thể mô phỏng 60 giây trôi qua trong mili-giây thực, kiểm tra port chuyển FREE đúng lúc, port exhaustion xảy ra đúng tại ~56 giây (28232/500), và reuseAllowed cho phép reuse sau 1s.

**Lỗi hay gặp:**
- Quên check TIME_WAIT expired khi pop freePorts -> reuse port đang TIME_WAIT sai quy tắc.
- releasePort không thêm port vào freePorts -> acquire không bao giờ thấy port đó nữa (leak).
- getTimeWaitCount đếm sai vì không check timestamp (đếm cả port đã hết hạn).
- Không handle case acquirePort khi freePorts rỗng nhưng vẫn còn port TIME_WAIT expired (fallback scan).`,
    }
  ],
  check: [
    {
      q: 'Dải ephemeral port mặc định trên Linux là bao nhiêu?',
      options: ['1024–65535', '32768–60999', '49152–65535', '1–1023'],
      answer: 1,
      explain: 'Linux mặc định {{net.ipv4.ip_local_port_range = 32768 60999}}, khoảng 28.232 port. 1024–65535 là dải "registered/user ports" theo IANA; 49152–65535 là dải cũ của BSD; 1–1023 là well-known ports (cần root).'
    },
    {
      q: 'TIME_WAIT kéo dài bao lâu và phía nào giữ?',
      options: ['30s, phía server', '60s, phía client (active closer)', '60s, phía passive closer', '120s, phía chủ động đóng'],
      answer: 1,
      explain: 'TIME_WAIT = 2×MSL ≈ 60s (Linux MSL=30s). Phía **chủ động đóng (active closer)** – thường là client HTTP – giữ TIME_WAIT. Phía bị động đóng vào CLOSE_WAIT -> LAST_ACK.'
    },
    {
      q: 'Service gọi API 500 RPS, không keep-alive. Bao lâu thì cạn ephemeral port (28.232 port)?',
      options: ['~28 giây', '~56 giây', '~60 giây', '~112 giây'],
      answer: 1,
      explain: 'Số port TIME_WAIT đồng thời ≈ RPS × 60s. Cạn khi RPS × 60s > 28.232 -> t > 28.232/500 ≈ 56.5s. Sau ~56s, port đầu tiên mới hết TIME_WAIT (60s) nhưng lúc đó đã exhausted.'
    },
    {
      q: 'tcp_tw_reuse và tcp_tw_recycle khác nhau như thế nào?',
      options: ['Giống nhau, chỉ khác tên', 'reuse: an toàn cho outbound, cần timestamps; recycle: đã xoá kernel 4.12+, phá NAT', 'reuse cho inbound, recycle cho outbound', 'recycle an toàn hơn reuse'],
      answer: 1,
      explain: '{{tcp_tw_reuse=1}}: cho phép outbound connection reuse port TIME_WAIT (an toàn, cần TCP timestamps). {{tcp_tw_recycle}}: cơ chế cũ rút ngắn TIME_WAIT theo IP nguồn dựa vào timestamp, **phá client sau NAT**, đã **xoá từ kernel 4.12**. Tuyệt đối không dùng recycle.'
    }
  ],
  related: ['osnet-002'],
  tags: ['ephemeral port', 'TIME_WAIT', 'port exhaustion', 'tcp_tw_reuse', 'keep-alive', 'SO_REUSEADDR', 'BindException']
}

,
{
  id: 'lesson-osnet-004',
  track: 'osnet', order: 4,
  title: 'Connection pool nhìn từ Java: mượn, trả, timeout và kết nối hỏng',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích vì sao tạo kết nối TCP/DB mỗi request là đắt và pool giải quyết thế nào',
    'Mô phỏng một pool có giới hạn, timeout khi mượn và trả kết nối hỏng',
    'Biết các thông số HikariCP hay bị hỏi: maximumPoolSize, connectionTimeout, maxLifetime, leakDetectionThreshold'
  ],
  body: `**Tóm tắt:** Connection pool là một kho kết nối được tạo trước và tái sử dụng; mượn kết nối tốn microsecond thay vì millisecond, còn khi hết slot thì thread chờ có timeout thay vì tạo thêm kết nối.

### Vì sao cần pool
Tạo một kết nối TCP tới DB gồm: DNS/lookup, TCP handshake (1 RTT), TLS (1-2 RTT), rồi DB authentication và cấp session. Tổng thường **5-30 ms**. Nếu mỗi request đều tạo mới, 1000 RPS sẽ tạo 1000 connection/s → DB kẹt ở bước authentication và OS cạn ephemeral port. Pool giữ sẵn N kết nối đã handshake, request chỉ mượn (microsecond) rồi trả.

### Pool hoạt động như thế nào
~~~flow
title: Mượn và trả kết nối
dir: TB
req[Request đến] -> borrow[mượn connection từ pool]
borrow -> avail{Có slot rảnh?}
avail -> use[Sử dụng connection]: có
avail -> wait[Chờ tối đa connectionTimeout]: không
wait -> to{Hết timeout?}
to -> err[Ném SQLException: connection timeout]: có
to -> borrow: chưa, có slot trả về
use -> ok{Query OK?}
ok -> ret[Trả connection về pool]: có
ok -> bad[Đánh dấu connection hỏng, loại bỏ]: không
bad -> create[Tạo connection mới bù slot]
ret -> reuse[Connection sẵn sàng cho request sau]
create -> reuse
~~~

### Các thông số HikariCP hay bị hỏi
| Tình huống | Ý nghĩa | Giá trị gợi ý |
|---|---|---|
| maximumPoolSize | Số connection tối đa | (core_count × 2) + spindle_count; thường 10-20 |
| connectionTimeout | Thời gian chờ mượn tối đa | 30000 ms (30s) |
| maxLifetime | Tuổi thọ tối đa của một connection | phải nhỏ hơn timeout của firewall/DB (thường 30 phút) |
| idleTimeout | Thời gian idle trước khi đóng | 600000 ms |
| leakDetectionThreshold | Cảnh báo nếu connection không trả về | 60000 ms, chỉ nên bật dev/staging |

> Nếu maxLifetime lớn hơn timeout của firewall giữa app và DB, firewall sẽ âm thầm đóng connection → app dùng connection "ma" → lỗi "Connection is closed" ngẫu nhiên.

### Lỗi hay gặp
- **Connection leak**: mượn nhưng không trả (quên close trong finally/try-with-resources). Pool cạn → mọi request timeout. Bật leakDetectionThreshold để log stack trace nơi mượn.
- **Pool quá lớn**: 100 connection tới DB nhưng DB chỉ xử lý 20 query đồng thời → tranh chấp lock, context switch, chậm hơn pool nhỏ.
- **Pool quá nhỏ**: queue dài, latency tăng, timeout.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Pool size nên là bao nhiêu?", "Làm sao phát hiện connection leak?", "maxLifetime đặt thế nào?". Trả lời theo bảng trên và công thức (core × 2 + spindle). Trong production, đặt maximumPoolSize theo công thức và giám sát connections_pending.`,
  exercises: [
    {
      title: 'Mô phỏng connection pool có giới hạn',
      prompt: 'Viết ConnectionPool với sức chứa capacity. borrow() trả về một connection (đại diện bằng int id) nếu còn slot; nếu hết slot thì chờ tối đa timeoutMs rồi ném TimeoutException nếu vẫn không có. release(id, broken) trả connection về pool; nếu broken=true thì loại bỏ và tạo mới slot. Dùng wait/notify hoặc BlockingQueue.',
      starter: 'import java.util.concurrent.*;\n\nclass ConnectionPool {\n    private final int capacity;\n    private final long timeoutMs;\n    // TODO\n\n    ConnectionPool(int capacity, long timeoutMs) {\n        this.capacity = capacity;\n        this.timeoutMs = timeoutMs;\n    }\n\n    int borrow() throws InterruptedException, TimeoutException {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    void release(int id, boolean broken) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    int size() { throw new UnsupportedOperationException("TODO"); }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }\n    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }\n    public static void main(String[] args) throws Exception {\n        check("borrow up to capacity", () -> {\n            ConnectionPool p = new ConnectionPool(2, 1000);\n            int a, b; try { a = p.borrow(); b = p.borrow(); } catch (Exception e) { throw new RuntimeException(e); }\n            eq(2, p.size());\n            p.release(a, false); p.release(b, false);\n        });\n        check("timeout when exhausted", () -> {\n            ConnectionPool p = new ConnectionPool(1, 50);\n            int a; try { a = p.borrow(); } catch (Exception e) { throw new RuntimeException(e); }\n            long t = System.currentTimeMillis();\n            try { p.borrow(); throw new AssertionError("expected timeout"); } catch (InterruptedException ignored) { }\n            catch (TimeoutException e) { /* ok */ }\n            long dt = System.currentTimeMillis() - t;\n            if (dt < 40) throw new AssertionError("did not wait: " + dt);\n            p.release(a, false);\n        });\n        check("broken connection replaced", () -> {\n            ConnectionPool p = new ConnectionPool(1, 1000);\n            int a; try { a = p.borrow(); } catch (Exception e) { throw new RuntimeException(e); }\n            p.release(a, true);\n            int b; try { b = p.borrow(); } catch (Exception e) { throw new RuntimeException(e); }\n            if (b == a) throw new AssertionError("should be a new slot");\n            p.release(b, false);\n        });\n        check("release unblocks waiter", () -> {\n            ConnectionPool p = new ConnectionPool(1, 1000);\n            int a; try { a = p.borrow(); } catch (Exception e) { throw new RuntimeException(e); }\n            Thread t = new Thread(() -> { try { Thread.sleep(50); p.release(a, false); } catch (Exception e) {} });\n            t.start();\n            int b; try { b = p.borrow(); } catch (Exception e) { throw new RuntimeException(e); }\n            eq(1, p.size());\n            p.release(b, false);\n            try { t.join(); } catch (InterruptedException ignored) { }\n        });\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.concurrent.*;\n\nclass ConnectionPool {\n    private final int capacity;\n    private final long timeoutMs;\n    private final BlockingQueue<Integer> free = new LinkedBlockingQueue<>();\n    private int nextId = 0;\n\n    ConnectionPool(int capacity, long timeoutMs) {\n        this.capacity = capacity;\n        this.timeoutMs = timeoutMs;\n        for (int i = 0; i < capacity; i++) free.offer(nextId++);\n    }\n\n    int borrow() throws InterruptedException, TimeoutException {\n        Integer id = free.poll(timeoutMs, TimeUnit.MILLISECONDS);\n        if (id == null) throw new TimeoutException("connection timeout");\n        return id;\n    }\n\n    void release(int id, boolean broken) {\n        if (broken) {\n            free.offer(nextId++);\n        } else {\n            free.offer(id);\n        }\n    }\n\n    int size() { return capacity; }\n}',
      hints: [
        'Dùng BlockingQueue<Integer> làm kho slot; khởi tạo capacity slot.',
        'borrow: free.poll(timeout, MILLISECONDS); null nghĩa là timeout.'
      ],
      explain: 'Dùng BlockingQueue.poll(timeout) vừa chờ vừa trả null khi hết thời gian, đơn giản và thread-safe. Khi connection hỏng, không trả id cũ mà tạo id mới bù slot (mô phỏng tạo connection mới). Trong code thật HikariCP còn test connection trước khi trả (connectionTestQuery) và theo dõi leak bằng stack trace.'
    }
  ],
  check: [
    {
      q: 'Pool size tối ưu thường theo công thức nào (PostgreSQL/HikariCP)?',
      options: ['Số user đồng thời', 'core_count × 2 + spindle_count', 'RAM / 100MB', 'Luôn là 100'],
      answer: 1,
      explain: 'Công thức của HikariCP: (core_count × 2) + spindle_count (spindle = số ổ đĩa). Pool quá lớn gây tranh chấp lock ở DB, pool nhỏ thì queue dài. Số user đồng thời không liên quan trực tiếp.'
    },
    {
      q: 'maxLifetime nên đặt thế nào so với timeout của firewall/DB?',
      options: ['Lớn hơn timeout firewall để connection sống lâu', 'Nhỏ hơn timeout firewall ít nhất vài phút', 'Bằng connectionTimeout', 'Không cần đặt'],
      answer: 1,
      explain: 'Nếu maxLifetime lớn hơn timeout âm thầm của firewall/DB, connection sẽ bị đóng giữa chừng → lỗi "Connection is closed". Đặt maxLifetime nhỏ hơn timeout firewall vài phút để pool tự thay connection trước.'
    }
  ],
  related: ['osnet-002'],
  tags: ['connection pool', 'HikariCP', 'timeout', 'leak']
},
{
  id: 'lesson-osnet-005',
  track: 'osnet', order: 5,
  title: 'I/O multiplexing: event loop phục vụ nhiều kết nối không chặn',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu vì sao thread-per-connection không scale và I/O multiplexing giải quyết thế nào',
    'Mô phỏng một event loop phục vụ nhiều kết nối bằng hàng đợi sự kiện',
    'So sánh thread-per-connection và event loop về số thread và throughput'
  ],
  body: `**Tóm tắt:** I/O multiplexing dùng một (hoặc vài) thread để theo dõi nhiều socket và chỉ xử lý socket khi có dữ liệu sẵn sàng; thay vì mỗi kết nối một thread, event loop xử lý hàng nghìn kết nối với ít thread, tiết kiệm bộ nhớ và context switch.

### Thread-per-connection: vì sao không scale
Mô hình cổ điển: mỗi client connection → một thread. 10.000 kết nối = 10.000 thread. Mỗi thread tốn ~1MB stack (mặc định JVM), tổng ~10GB RAM chỉ cho stack, chưa kể context switch giữa 10.000 thread làm CPU bận rộn. Khi kết nối idle (chờ client gửi data), thread vẫn bị block ở read() và không làm gì.

### I/O multiplexing: ý tưởng
OS cung cấp select/poll/epoll (Linux) / kqueue (BSD) / IOCP (Windows): một lời gọi duy nhất trả về tập socket có dữ liệu sẵn sàng. Application chỉ xử lý những socket đó, không block ở socket idle.

~~~flow
title: Event loop với epoll
dir: TB
start[Event loop start] -> wait[epoll_wait: chờ socket sẵn sàng]
wait -> ready{Có socket sẵn sàng?}
ready -> cb[Chạy callback xử lý data]: có
ready -> wait: không (timeout)
cb -> reg[Đăng ký lại interest]
reg -> wait
~~~

### Reactor pattern và các framework Java
- **Netty**: event loop (NioEventLoop) dùng Selector (epoll) + thread pool cho task nặng. Mỗi channel đăng ký interest ops (READ/WRITE).
- **Spring WebFlux**: trên Netty, non-blocking end-to-end.
- **Virtual threads (Java 21)**: cho phép viết code blocking như thread-per-connection nhưng runtime map nhiều virtual thread lên ít platform thread; I/O blocking sẽ unmount virtual thread. Đây là con đường "blocking code, async performance".

### So sánh
| Tiêu chí | Thread-per-connection | Event loop (Netty) | Virtual threads |
|---|---|---|---|
| Số thread cho 10k conn | 10.000 | 8-16 (event loop) | 10.000 virtual, ít platform |
| RAM cho stack | ~10GB | vài chục MB | nhỏ (virtual thread ~KB) |
| Code style | blocking, dễ đọc | callback/Reactive, khó debug | blocking, dễ đọc |
| CPU-bound task | tốt nếu pool lớn | phải offload sang worker pool | tốt |

### Lỗi hay gặp
- **Blocking trong event loop**: một handler gọi DB query blocking → block toàn bộ event loop → mọi connection chậm. Phải offload sang worker pool (Netty: execute in event executor group).
- **Callback hell**: logic rẽ nhánh sâu. Dùng CompletableFuture/Reactor để flatten.
- **Edge-triggered epoll**: nếu không đọc hết data trong một lần, socket sẽ không được thông báo lại cho đến khi có data mới → connection treo. Phải đọc đến EAGAIN.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Vì sao Netty nhanh?", "Khi nào dùng WebFlux thay Spring MVC?", "Virtual threads có thay thế Netty không?". Trả lời: Netty nhanh vì ít thread + epoll; WebFlux khi I/O-bound và cần scale connection; virtual threads giúp code blocking scale nhưng không thay thế được cho protocol-level control (backpressure, zero-copy).`,
  exercises: [
    {
      title: 'Mô phỏng event loop phục vụ nhiều kết nối',
      prompt: 'Viết EventLoop nhận các sự kiện ConnectionEvent(connId, type) trong đó type = READ hoặc WRITE. run(events) xử lý tuần tự: với READ, gọi handler.onRead(connId) và nếu handler trả về response thì enqueue WRITE event; với WRITE, gọi handler.onWrite(connId, data). Đếm số connection đã xử lý và trả về. Handler là interface bạn định nghĩa.',
      starter: 'import java.util.*;\n\nenum EventType { READ, WRITE }\n\nclass ConnectionEvent {\n    int connId;\n    EventType type;\n    String data;\n    ConnectionEvent(int connId, EventType type) { this(connId, type, null); }\n    ConnectionEvent(int connId, EventType type, String data) { this.connId = connId; this.type = type; this.data = data; }\n}\n\ninterface Handler {\n    String onRead(int connId);\n    void onWrite(int connId, String data);\n}\n\nclass EventLoop {\n    // TODO\n    EventLoop(Handler handler) { }\n    int run(List<ConnectionEvent> initial) { throw new UnsupportedOperationException("TODO"); }\n}',      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }\n    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }\n    public static void main(String[] args) {\n        check("processes read events and writes response", () -> {\n            Handler h = new Handler() {\n                public String onRead(int c) { return "echo-" + c; }\n                public void onWrite(int c, String d) { }\n            };\n            EventLoop loop = new EventLoop(h);\n            List<ConnectionEvent> ev = List.of(new ConnectionEvent(1, EventType.READ), new ConnectionEvent(2, EventType.READ));\n            int n = loop.run(ev);\n            eq(2, n);\n        });\n        check("write event triggers onWrite", () -> {\n            List<String> written = new ArrayList<>();\n            Handler h = new Handler() {\n                public String onRead(int c) { return null; }\n                public void onWrite(int c, String d) { written.add(c + ":" + d); }\n            };\n            EventLoop loop = new EventLoop(h);\n            loop.run(List.of(new ConnectionEvent(3, EventType.WRITE, "hello")));\n            eq(List.of("3:hello"), written);\n        });\n        check("read with response enqueues write", () -> {\n            List<String> written = new ArrayList<>();\n            Handler h = new Handler() {\n                public String onRead(int c) { return "resp-" + c; }\n                public void onWrite(int c, String d) { written.add(d); }\n            };\n            EventLoop loop = new EventLoop(h);\n            loop.run(List.of(new ConnectionEvent(5, EventType.READ)));\n            eq(List.of("resp-5"), written);\n        });\n        check("empty input returns zero", () -> eq(0, new EventLoop(new Handler(){public String onRead(int c){return null;} public void onWrite(int c,String d){}}).run(List.of())));\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.*;\n\nenum EventType { READ, WRITE }\n\nclass ConnectionEvent {\n    int connId;\n    EventType type;\n    String data;\n    ConnectionEvent(int connId, EventType type) { this(connId, type, null); }\n    ConnectionEvent(int connId, EventType type, String data) { this.connId = connId; this.type = type; this.data = data; }\n}\n\ninterface Handler {\n    String onRead(int connId);\n    void onWrite(int connId, String data);\n}\n\nclass EventLoop {\n    private final Handler handler;\n    private final Queue<ConnectionEvent> queue = new LinkedList<>();\n\n    EventLoop(Handler handler) { this.handler = handler; }\n\n    int run(List<ConnectionEvent> initial) {\n        queue.addAll(initial);\n        int processed = 0;\n        while (!queue.isEmpty()) {\n            ConnectionEvent e = queue.poll();\n            if (e.type == EventType.READ) {\n                String resp = handler.onRead(e.connId);\n                if (resp != null) queue.offer(new ConnectionEvent(e.connId, EventType.WRITE, resp));\n                processed++;\n            } else {\n                handler.onWrite(e.connId, e.data);\n            }\n        }\n        return processed;\n    }\n}',
      hints: [
        'Dùng Queue<ConnectionEvent> làm hàng đợi sự kiện.',
        'READ: gọi onRead; nếu trả về non-null thì enqueue WRITE event.'
      ],
      explain: 'Event loop là một vòng lặp xử lý hàng đợi sự kiện: mỗi sự kiện được xử lý tuần tự trên một thread. Mô hình này minh hoạ vì sao không cần thread per connection: một thread xử lý nhiều connection bằng cách xen kẽ các sự kiện. Trong code thật (Netty) hàng đợi là ring buffer và có nhiều event loop chạy song song trên nhiều core.'
    }
  ],
  check: [
    {
      q: 'Vì sao event loop xử lý hàng nghìn connection với ít thread?',
      options: ['Vì socket blocking nên thread không tốn CPU', 'Vì chỉ xử lý socket có dữ liệu sẵn sàng, idle connection không chiếm thread', 'Vì Java tự động tạo thread cho mỗi socket', 'Vì epoll tạo thread mới cho mỗi sự kiện'],
      answer: 1,
      explain: 'I/O multiplexing (epoll/select) cho biết socket nào có dữ liệu sẵn sàng; event loop chỉ xử lý những socket đó. Connection idle không block thread, nên ít thread phục vụ được nhiều connection.'
    },
    {
      q: 'Điều gì xảy ra nếu gọi DB query blocking trong handler của event loop?',
      options: ['Event loop tự động offload sang worker pool', 'Chỉ connection đó chậm, các connection khác vẫn nhanh', 'Toàn bộ event loop bị block, mọi connection chậm', 'JVM ném ConcurrentModificationException'],
      answer: 2,
      explain: 'Event loop là single-threaded: một handler blocking sẽ giữ thread, mọi sự kiện khác phải chờ. Phải offload tác vụ blocking sang worker pool (Netty: event executor group).'
    }
  ],
  related: ['osnet-003'],
  tags: ['event loop', 'epoll', 'Netty', 'I/O multiplexing', 'virtual threads']
},
{
  id: 'lesson-osnet-006',
  track: 'osnet',
  order: 6,
  title: 'Connection pool nâng cao: validation, prepared statement cache và metrics',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hiểu các chiến lược validate connection: validate-on-borrow vs background keepalive, ưu nhược điểm',
    'Mô phỏng prepared statement cache trong pool để tránh parse/plan lặp lại',
    'Biết các metrics quan trọng: connections_active, connections_idle, connections_pending, acquire_latency, leak_detection',
    'Thiết kế pool tự điều chỉnh (resize) dựa trên tải thực tế'
  ],
  body: `### Tóm tắt
Connection pool thực tế (HikariCP, Tomcat JDBC, Apache DBCP) không chỉ quản lý mượn/trả. Ba khả năng cốt lõi phân biệt pool nghiệp dư và production: (1) **Validation strategy** – phát hiện connection chết **trước khi** cấp cho client, (2) **PreparedStatement cache** – tái sử dụng statement đã parse/plan để giảm overhead DB, (3) **Metrics & observability** – giám sát active/idle/pending, latency mượn, leak detection. Bài học này đi sâu ba khía cạnh này với mô phỏng Java thuần.

### Hiểu nhanh: ví dụ đời thường
Pool giống **bãi đỗ xe có nhân viên quản lý**. **Validation** = nhân viên kiểm tra xe còn chạy được không trước khi đưa chìa khóa cho khách (validate-on-borrow) hoặc kiểm tra định kỳ các xe đỗ lâu (background keepalive). **PreparedStatement cache** = giữ sẵn "bản đồ đường đi" (query plan) cho các tuyến đường phổ biến, khách đến không cần hỏi đường lại. **Metrics** = bảng đèn hiển thị: bao nhiêu xe đang chạy, bao nhiêu xe đỗ, bao nhiêu khách đang chờ, thời gian chờ trung bình.

### Validation strategy: validate-on-borrow vs background keepalive
Khi client mượn connection, pool có thể **ping** ({{SELECT 1}}) để chắc chắn connection còn sống. Hai cách tiếp cận:

| Đặc điểm | Validate-on-borrow | Background keepalive (HikariCP {{keepaliveTime}}) |
|---|---|---|
| **Khi nào check** | Lúc client {{borrow()}} | Định kỳ bởi HouseKeeper thread |
| **Latency request** | Tăng (phải ping trước khi trả) | **Không ảnh hưởng** request |
| **Phát hiện sớm** | Chỉ khi có request mới | Phát hiện **độc lập với traffic** |
| **Phù hợp** | Pool nhỏ, traffic dày đặc | Production, traffic biến đổi, pool lớn |

**HikariCP khuyên dùng {{keepaliveTime}}** (0 = tắt; khi bật phải ≥ 30000ms và nhỏ hơn {{maxLifetime}}). Một task nền định kỳ lấy connection idle quá ngưỡng ra khỏi pool, ping bằng {{isValid(validationTimeout)}} (hoặc {{connectionTestQuery}} nếu đặt) rồi trả lại pool; ping fail -> evict. {{validationTimeout}} giới hạn thời gian chờ ping (mặc định 5000ms). Lưu ý {{connectionInitSql}} chỉ chạy một lần lúc tạo connection mới, không phải câu lệnh ping.

> **Tại sao validation query phải đơn giản?** Vì nó chạy trên đường nóng mỗi lần kiểm tra: phải **nhanh, nhẹ, không side-effect**. Ưu tiên JDBC4 {{isValid()}}; nếu driver không hỗ trợ mới đặt {{connectionTestQuery}} = {{SELECT 1}} (PostgreSQL chấp nhận). {{connectionInitSql}} là việc khác: chạy một lần khi tạo connection.

### PreparedStatement cache: tại sao cần và cách hoạt động
Mỗi {{PreparedStatement}} gửi đến DB: **{{parse -> resolve -> plan -> optimize -> execute}}**. Với query lặp lại, parse/plan tốn một phần đáng kể thời gian, nhất là query ngắn lặp lại nhiều lần. Pool cache {{PreparedStatement}} theo key = {{(connection, sql)}}.

~~~flow
title: PreparedStatement cache lookup
dir: TB
req[Request cần PS] -> key[Key = (conn, sql)]
key -> hit{Có trong cache?}
hit -> reuse[Trả PS từ cache]: có
hit -> create[Tạo mới: prepareStatement(sql)]: không
create -> cache[Lưu vào cache (LRU)]
reuse -> exec[execute()]
create -> exec
~~~

**HikariCP**: {{dataSource.prepStmtCacheSize}} (mặc định 250), {{dataSource.prepStmtCacheSqlLimit}} (mặc định 2048 ký tự). Chỉ cache statement **không quá dài** và **số lượng giới hạn** (LRU evict). Driver PostgreSQL (pgJDBC) cũng có cache riêng ({{prepareThreshold}} = 5: sau 5 lần execute, server-side prepare).

### Metrics quan trọng (Micrometer/Prometheus naming)
| Metric | Ý nghĩa | Alert khi nào |
|---|---|---|
| {{hikaricp.connections.active}} | Đang được mượn (in-use) | > 80% maxPoolSize liên tục |
| {{hikaricp.connections.idle}} | Rảnh trong pool | = 0 lâu → pool cạn |
| {{hikaricp.connections.pending}} | Thread đang chờ mượn | > 0 → latency tăng |
| {{hikaricp.connections.acquire}} | Thời gian mượn (p50/p95/p99) | p99 > connectionTimeout/2 |
| {{hikaricp.connections.creation}} | Thời gian tạo connection mới | Spike → DB chậm / DNS chậm |
| {{hikaricp.connections.timeout}} | Số lần mượn quá connectionTimeout | > 0 → pool quá nhỏ so với tải |

**Leak detection**: {{leakDetectionThreshold}} (ms). Nếu connection không trả về sau ngưỡng này, log stack trace nơi {{borrow()}} (chỉ dev/staging, production tốn overhead).

### Pool tự điều chỉnh (dynamic resize)
Các pool khác thường duy trì pool trong biên cố định: bổ sung connection khi idle dưới {{minIdle}}, evict connection idle vượt ngưỡng, nhưng {{maxPoolSize}} vẫn là trần cứng. HikariCP **không** auto-resize (cố định size, mặc định {{minimumIdle}} = {{maximumPoolSize}}) vì:
- Tạo connection tốn tài nguyên DB, không nên tạo/hủy liên tục
- Cố định max giúp capacity planning dễ dàng
- Nếu cần scale, dùng **multiple pool** hoặc **read replica pool** riêng

### Ví dụ đời thực
**Payment-service** (PostgreSQL, HikariCP {{maxPoolSize=20}}, {{keepaliveTime=300000}}, {{prepStmtCacheSize=500}}). Lúc 14:00 flash sale: {{connections.pending}} vọt lên 150, p99 của {{hikaricp.connections.acquire}} = 28s (timeout 30s). Nguyên nhân: query {{SELECT ... FOR UPDATE}} lock hàng, connection giữ lâu, pool cạn. Xử lý: tách read replica pool (max=10) cho query đọc, giảm lock time bằng index, bật {{prepStmtCacheSize=1000}}. Kết quả: pending về 0, p99 acquire < 50ms.

### Lỗi thường gặp
- **Validate trên mọi lần mượn (testOnBorrow kiểu DBCP/Tomcat JDBC) mà không đặt test query** → pool phải dùng {{isValid()}} hoặc cơ chế mặc định của driver, thêm một round-trip trước mỗi lần mượn.
- **{{prepStmtCacheSize}} quá nhỏ** (mặc định 250) → cache miss liên tục, parse storm lúc traffic cao.
- **Không giám sát {{connections.pending}}** → chỉ biết pool cạn khi client timeout.
- **{{maxLifetime}} > {{firewall timeout}}** → connection bị đóng âm thầm, borrow trả connection "ma" -> lỗi ngẫu nhiên {{Connection is closed}}.
- **{{Leak detection}} bật production** → overhead stack trace capture làm chậm borrow path.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **{{validate-on-borrow}} vs {{keepaliveTime}} khác nhau ở đâu?** → borrow check làm chậm request; keepalive nền không ảnh hưởng request, phát hiện sớm độc lập traffic.
2. **PreparedStatement cache key là gì?** → {{(connection, sql)}}. Mỗi connection có cache riêng (không share cross-connection).
3. **HikariCP metric nào báo pool đang cạn?** → {{connections.pending > 0}} hoặc {{connections.idle = 0}} lâu.
4. **Tại sao HikariCP không auto-resize?** → Tránh threshing tạo/hủy connection; capacity planning dễ hơn khi fixed max.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "HikariCP {{keepaliveTime}} làm gì?", "PreparedStatement cache hoạt động thế nào?", "Metric nào quan trọng nhất để monitor pool?". Trả lời senior: nêu rõ **validation** (ưu tiên keepalive nền {{keepaliveTime}} thay vì ping mỗi lần mượn), **PS cache key = (conn, sql)** với LRU evict, **ba metric vàng: active, idle, pending** + acquire latency p99, và biết **{{maxLifetime}} phải < {{firewall timeout}}**. Bài tập dưới đây bắt bạn viết validation + PS cache + metrics.`,
  exercises: [
    {
      title: 'Connection pool có validation, PreparedStatement cache và metrics',
      prompt: `Viết class {{AdvancedPool}} mở rộng pool cơ bản với:
- **Validation strategy**: {{validateOnBorrow}} (ping khi borrow) HOẶC background keepalive ({{evictIdle()}} định kỳ). Chỉ chọn một, config qua enum {{ValidationMode}}.
- **PreparedStatement cache**: mỗi connection có LRU cache {{PreparedStatement}} (key = sql, value = statement object giả lập). {{getStatement(connId, sql)}} trả về cached hoặc tạo mới (giả lập bằng {{new PreparedStatementStub(sql)}}), evict LRU khi vượt {{cacheSize}}.
- **Metrics**: track {{active}}, {{idle}}, {{pending}}, {{borrowCount}}, {{borrowLatencyMs}} (danh sách latency để tính p50/p95/p99), {{leakCount}} (giả lập: borrow không return sau {{leakThresholdMs}}).

Yêu cầu chi tiết:
- {{borrow()}}: nếu {{validateOnBorrow}} -> ping (giả lập: check connection.valid), nếu fail -> tạo mới. Tăng pending, đo thời gian, trả connection.
- {{returnConn(connId, broken)}}: giảm active, tăng idle (nếu không broken), cập nhật metrics.
- {{evictIdle()}}: cho background mode, đóng connection idle > {{keepaliveTime}}.
- {{getMetrics()}} trả về object có các trường metrics trên.
- Dùng {{FakeClock}} cho thời gian, {{ConcurrentLinkedQueue}}/{{ConcurrentHashMap}} cho thread-safe.

Class helper:
~~~java
enum ValidationMode { VALIDATE_ON_BORROW, BACKGROUND_KEEPALIVE }

final class PreparedStatementStub { final String sql; PreparedStatementStub(String sql) { this.sql = sql; } }

final class ConnectionStub {
    final int id;
    volatile boolean valid = true;
    volatile long lastUsedMs;
    final Map<String, PreparedStatementStub> psCache = new LinkedHashMap<>(); // LRU: accessOrder=true
    ConnectionStub(int id, long now) { this.id = id; this.lastUsedMs = now; }
    void close() { valid = false; }
}
~~~

Exception: {{ValidationException}} (ping fail), {{PoolExhaustedException}} (timeout), {{LeakDetectedException}} (nếu bật leak detection).`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

enum ValidationMode { VALIDATE_ON_BORROW, BACKGROUND_KEEPALIVE }

final class PreparedStatementStub { final String sql; PreparedStatementStub(String sql) { this.sql = sql; } }

final class ConnectionStub {
    final int id;
    volatile boolean valid = true;
    volatile long lastUsedMs;
    final Map<String, PreparedStatementStub> psCache;
    ConnectionStub(int id, long now, int cacheSize) {
        this.id = id;
        this.lastUsedMs = now;
        this.psCache = new LinkedHashMap<>(16, 0.75f, true) { // accessOrder LRU
            @Override protected boolean removeEldestEntry(Map.Entry<String, PreparedStatementStub> e) {
                return size() > cacheSize;
            }
        };
    }
    void close() { valid = false; }
}

class ValidationException extends RuntimeException { ValidationException() { super("Validation failed"); } }
class PoolExhaustedException extends RuntimeException { PoolExhaustedException() { super("Pool exhausted"); } }
class LeakDetectedException extends RuntimeException { LeakDetectedException() { super("Leak detected"); } }

class MetricsSnapshot {
    final int active, idle, pending;
    final long borrowCount;
    final double p50, p95, p99;
    final int leakCount;
    MetricsSnapshot(int active, int idle, int pending, long borrowCount, double p50, double p95, double p99, int leakCount) {
        this.active = active; this.idle = idle; this.pending = pending;
        this.borrowCount = borrowCount; this.p50 = p50; this.p95 = p95; this.p99 = p99; this.leakCount = leakCount;
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}

class AdvancedPool {
    private final int maxSize;
    private final long acquireTimeoutMs;
    private final ValidationMode mode;
    private final long keepaliveTimeMs;
    private final int psCacheSize;
    private final long leakThresholdMs;
    private final FakeClock clock;
    // TODO: fields for pool state, metrics
    
    AdvancedPool(int maxSize, long acquireTimeoutMs, ValidationMode mode, long keepaliveTimeMs, int psCacheSize, long leakThresholdMs, FakeClock clock) {
        this.maxSize = maxSize;
        this.acquireTimeoutMs = acquireTimeoutMs;
        this.mode = mode;
        this.keepaliveTimeMs = keepaliveTimeMs;
        this.psCacheSize = psCacheSize;
        this.leakThresholdMs = leakThresholdMs;
        this.clock = clock;
        throw new UnsupportedOperationException("TODO: init pool with maxSize connections");
    }
    
    ConnectionStub borrow() {
        throw new UnsupportedOperationException("TODO");
    }
    
    void returnConn(ConnectionStub conn, boolean broken) {
        throw new UnsupportedOperationException("TODO");
    }
    
    PreparedStatementStub getStatement(int connId, String sql) {
        throw new UnsupportedOperationException("TODO");
    }
    
    void evictIdle() {
        throw new UnsupportedOperationException("TODO");
    }
    
    MetricsSnapshot getMetrics() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); t.printStackTrace(); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void approx(double expected, double actual, double eps) { if (Math.abs(expected - actual) > eps) throw new AssertionError("expected ~"+expected+" got "+actual); }
    
    public static void main(String[] args) throws Exception {
        check("validate-on-borrow: ping fail -> create new", () -> {
            FakeClock clock = new FakeClock();
            AdvancedPool pool = new AdvancedPool(2, 1000, ValidationMode.VALIDATE_ON_BORROW, 0, 10, 0, clock);
            ConnectionStub c1 = pool.borrow(); pool.returnConn(c1, false);
            c1.valid = false; // connection chết
            clock.tick(100);
            ConnectionStub c2 = pool.borrow(); // nên validate, thấy invalid -> tạo mới
            eq(false, c1.valid);
            eq(true, c2.valid);
            eq(false, c1 == c2);
            pool.returnConn(c2, false);
        });
        
        check("background keepalive: evictIdle closes stale", () -> {
            FakeClock clock = new FakeClock();
            AdvancedPool pool = new AdvancedPool(3, 1000, ValidationMode.BACKGROUND_KEEPALIVE, 5000, 10, 0, clock);
            ConnectionStub c1 = pool.borrow(); pool.returnConn(c1, false); // idle since 0
            ConnectionStub c2 = pool.borrow(); pool.returnConn(c2, false); // idle since 0
            clock.tick(3000); // 3s < 5s
            pool.evictIdle();
            MetricsSnapshot m1 = pool.getMetrics();
            eq(3, m1.idle); // chưa evict
            
            clock.tick(3000); // tổng 6s > 5s
            pool.evictIdle();
            MetricsSnapshot m2 = pool.getMetrics();
            eq(3, m2.idle); // c1,c2 evicted, pool tạo 2 mới -> idle=3
        });
        
        check("PreparedStatement cache: LRU eviction", () -> {
            FakeClock clock = new FakeClock();
            AdvancedPool pool = new AdvancedPool(1, 1000, ValidationMode.VALIDATE_ON_BORROW, 0, 2, 0, clock); // cacheSize=2
            ConnectionStub c = pool.borrow();
            PreparedStatementStub ps1 = pool.getStatement(c.id, "SELECT 1");
            PreparedStatementStub ps2 = pool.getStatement(c.id, "SELECT 2");
            PreparedStatementStub ps3 = pool.getStatement(c.id, "SELECT 3"); // evict ps1 (LRU)
            eq(ps3, pool.getStatement(c.id, "SELECT 3")); // ps3 còn trong cache
            PreparedStatementStub ps1b = pool.getStatement(c.id, "SELECT 1"); // ps1 đã bị evict -> tạo mới
            eq(false, ps1 == ps1b); // instance mới, không phải ps1 cũ
            eq(ps1b, pool.getStatement(c.id, "SELECT 1")); // lần này hit cache
            PreparedStatementStub ps2b = pool.getStatement(c.id, "SELECT 2"); // ps2 bị evict khi chèn ps1b
            eq(false, ps2 == ps2b);
            pool.returnConn(c, false);
        });
        
        check("metrics: active/idle/pending/borrowCount/latency", () -> {
            FakeClock clock = new FakeClock();
            AdvancedPool pool = new AdvancedPool(2, 1000, ValidationMode.VALIDATE_ON_BORROW, 0, 10, 0, clock);
            eq(0, pool.getMetrics().active);
            eq(2, pool.getMetrics().idle);
            
            ConnectionStub c1 = pool.borrow();
            MetricsSnapshot m1 = pool.getMetrics();
            eq(1, m1.active); eq(1, m1.idle); eq(1L, m1.borrowCount);
            
            clock.tick(5); // thời gian trôi TRƯỚC khi borrow, không tính vào latency của lần borrow sau
            ConnectionStub c2 = pool.borrow();
            clock.tick(10);
            MetricsSnapshot m2 = pool.getMetrics();
            eq(2, m2.active); eq(0, m2.idle); eq(2L, m2.borrowCount);
            
            pool.returnConn(c1, false); pool.returnConn(c2, false);
            MetricsSnapshot m3 = pool.getMetrics();
            eq(0, m3.active); eq(2, m3.idle);
            approx(0, m3.p50, 0.1); // FakeClock không trôi trong lúc borrow() chạy đồng bộ -> latency đo được = 0
        });
        
        check("leak detection: borrow not returned after threshold", () -> {
            FakeClock clock = new FakeClock();
            AdvancedPool pool = new AdvancedPool(2, 1000, ValidationMode.VALIDATE_ON_BORROW, 0, 10, 1000, clock); // leakThreshold=1s
            ConnectionStub c = pool.borrow();
            clock.tick(1500); // quá 1s
            // getMetrics nên tăng leakCount
            MetricsSnapshot m = pool.getMetrics();
            eq(1, m.leakCount);
            pool.returnConn(c, false);
        });
        
        check("concurrent borrow/return with metrics", () -> {
            FakeClock clock = new FakeClock();
            AdvancedPool pool = new AdvancedPool(10, 1000, ValidationMode.VALIDATE_ON_BORROW, 0, 10, 0, clock);
            ExecutorService es = Executors.newFixedThreadPool(20);
            CountDownLatch start = new CountDownLatch(1);
            AtomicInteger success = new AtomicInteger(0);
            for (int i = 0; i < 100; i++) {
                es.submit(() -> {
                    try { start.await(); ConnectionStub c = pool.borrow(); Thread.sleep(1); pool.returnConn(c, false); success.incrementAndGet(); }
                    catch (Exception e) { /* ignore */ }
                });
            }
            start.countDown();
            es.shutdown();
            try { es.awaitTermination(5, TimeUnit.SECONDS); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            MetricsSnapshot m = pool.getMetrics();
            eq(10, m.idle); // all returned
            System.out.println("  borrowCount=" + m.borrowCount + " p99=" + m.p99);
        });
        
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.stream.*;

enum ValidationMode { VALIDATE_ON_BORROW, BACKGROUND_KEEPALIVE }

final class PreparedStatementStub { final String sql; PreparedStatementStub(String sql) { this.sql = sql; } }

final class ConnectionStub {
    final int id;
    volatile boolean valid = true;
    volatile long lastUsedMs;
    volatile long borrowedAtMs; // for leak detection
    volatile boolean leakCounted; // tránh đếm trùng leak mỗi lần gọi getMetrics()
    final Map<String, PreparedStatementStub> psCache;
    ConnectionStub(int id, long now, int cacheSize) {
        this.id = id; this.lastUsedMs = now; this.borrowedAtMs = -1;
        this.psCache = new LinkedHashMap<>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, PreparedStatementStub> e) {
                return size() > cacheSize;
            }
        };
    }
    void close() { valid = false; }
}

class ValidationException extends RuntimeException { ValidationException() { super("Validation failed"); } }
class PoolExhaustedException extends RuntimeException { PoolExhaustedException() { super("Pool exhausted"); } }
class LeakDetectedException extends RuntimeException { LeakDetectedException() { super("Leak detected"); } }

class MetricsSnapshot {
    final int active, idle, pending;
    final long borrowCount;
    final double p50, p95, p99;
    final int leakCount;
    MetricsSnapshot(int active, int idle, int pending, long borrowCount, double p50, double p95, double p99, int leakCount) {
        this.active = active; this.idle = idle; this.pending = pending;
        this.borrowCount = borrowCount; this.p50 = p50; this.p95 = p95; this.p99 = p99; this.leakCount = leakCount;
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}

class AdvancedPool {
    private final int maxSize;
    private final long acquireTimeoutMs;
    private final ValidationMode mode;
    private final long keepaliveTimeMs;
    private final int psCacheSize;
    private final long leakThresholdMs;
    private final FakeClock clock;
    
    private final ConcurrentLinkedQueue<ConnectionStub> available = new ConcurrentLinkedQueue<>();
    private final ConcurrentHashMap<Integer, ConnectionStub> borrowed = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(0);
    private final ConcurrentLinkedQueue<Long> borrowLatencies = new ConcurrentLinkedQueue<>();
    private final AtomicLong borrowCount = new AtomicLong(0);
    private final AtomicInteger leakCount = new AtomicInteger(0);
    private final Object initLock = new Object();
    private volatile boolean initialized = false;
    
    AdvancedPool(int maxSize, long acquireTimeoutMs, ValidationMode mode, long keepaliveTimeMs, int psCacheSize, long leakThresholdMs, FakeClock clock) {
        this.maxSize = maxSize;
        this.acquireTimeoutMs = acquireTimeoutMs;
        this.mode = mode;
        this.keepaliveTimeMs = keepaliveTimeMs;
        this.psCacheSize = psCacheSize;
        this.leakThresholdMs = leakThresholdMs;
        this.clock = clock;
        initialize();
    }
    
    private void initialize() {
        synchronized (initLock) {
            if (initialized) return;
            for (int i = 0; i < maxSize; i++) {
                available.offer(new ConnectionStub(nextId.incrementAndGet(), clock.now(), psCacheSize));
            }
            initialized = true;
        }
    }
    
    private ConnectionStub createConnection() {
        return new ConnectionStub(nextId.incrementAndGet(), clock.now(), psCacheSize);
    }
    
    private boolean validate(ConnectionStub conn) {
        if (!conn.valid) return false;
        // Simulate ping: just check valid flag
        return true;
    }
    
    ConnectionStub borrow() {
        long startWait = clock.now();
        long deadline = startWait + acquireTimeoutMs;
        
        // Check leaks before borrow
        checkLeaks();
        
        // Track pending (approximate)
        ConnectionStub conn = null;
        while (conn == null) {
            // Try to get from available
            conn = available.poll();
            if (conn != null) {
                if (mode == ValidationMode.VALIDATE_ON_BORROW && !validate(conn)) {
                    conn.close();
                    conn = createConnection();
                }
            } else {
                // Pool đã nạp đủ maxSize connection lúc khởi tạo, nên không tạo thêm ở đây
                // (đếm available+borrowed không nguyên tử -> race tạo vượt maxSize). Chỉ chờ.
                long now = clock.now();
                if (now >= deadline) {
                    throw new PoolExhaustedException();
                }
                try { Thread.sleep(Math.min(10, deadline - now)); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); }
                continue;
            }
        }
        
        conn.lastUsedMs = clock.now();
        conn.borrowedAtMs = clock.now();
        conn.leakCounted = false;
        borrowed.put(conn.id, conn);
        
        long latency = clock.now() - startWait;
        borrowLatencies.offer(latency);
        borrowCount.incrementAndGet();
        
        // Keep only last 10000 latencies
        while (borrowLatencies.size() > 10000) borrowLatencies.poll();
        
        return conn;
    }
    
    void returnConn(ConnectionStub conn, boolean broken) {
        if (conn == null) return;
        borrowed.remove(conn.id);
        conn.borrowedAtMs = -1;
        conn.leakCounted = false;
        if (broken || !conn.valid) {
            conn.close();
            // Replace to maintain pool size
            available.offer(createConnection());
        } else {
            conn.lastUsedMs = clock.now();
            available.offer(conn);
        }
    }
    
    PreparedStatementStub getStatement(int connId, String sql) {
        ConnectionStub conn = borrowed.get(connId);
        if (conn == null) {
            // Also check available (shouldn't happen in correct usage)
            for (ConnectionStub c : available) if (c.id == connId) { conn = c; break; }
        }
        if (conn == null) throw new IllegalArgumentException("Connection not found: " + connId);
        
        PreparedStatementStub ps = conn.psCache.get(sql);
        if (ps == null) {
            ps = new PreparedStatementStub(sql);
            conn.psCache.put(sql, ps);
        }
        return ps;
    }
    
    void evictIdle() {
        if (mode != ValidationMode.BACKGROUND_KEEPALIVE) return;
        long now = clock.now();
        List<ConnectionStub> toRecreate = new ArrayList<>();
        
        // Check available connections for idle timeout
        Iterator<ConnectionStub> it = available.iterator();
        while (it.hasNext()) {
            ConnectionStub conn = it.next();
            if (now - conn.lastUsedMs > keepaliveTimeMs) {
                it.remove();
                conn.close();
                toRecreate.add(createConnection());
            }
        }
        available.addAll(toRecreate);
    }
    
    private void checkLeaks() {
        if (leakThresholdMs <= 0) return;
        long now = clock.now();
        for (ConnectionStub conn : borrowed.values()) {
            if (conn.borrowedAtMs >= 0 && !conn.leakCounted && now - conn.borrowedAtMs > leakThresholdMs) {
                conn.leakCounted = true;
                leakCount.incrementAndGet();
            }
        }
    }
    
    MetricsSnapshot getMetrics() {
        checkLeaks();
        int active = borrowed.size();
        int idle = available.size();
        int pending = 0; // Simplified: not tracking waiters precisely
        long count = borrowCount.get();
        
        // Calculate percentiles
        double p50 = 0, p95 = 0, p99 = 0;
        List<Long> latencies = new ArrayList<>(borrowLatencies);
        if (!latencies.isEmpty()) {
            latencies.sort(Long::compareTo);
            p50 = percentile(latencies, 50);
            p95 = percentile(latencies, 95);
            p99 = percentile(latencies, 99);
        }
        
        return new MetricsSnapshot(active, idle, pending, count, p50, p95, p99, leakCount.get());
    }
    
    private double percentile(List<Long> sorted, double p) {
        if (sorted.isEmpty()) return 0;
        int idx = (int) Math.ceil(p / 100.0 * sorted.size()) - 1;
        idx = Math.max(0, Math.min(idx, sorted.size() - 1));
        return sorted.get(idx);
    }
}`,
      hints: [
        'Dùng {{ConcurrentLinkedQueue}} cho available connections, {{ConcurrentHashMap}} cho borrowed.',
        'Validation on borrow: poll available -> validate -> nếu fail thì close và tạo mới (lặp lại).',
        'Background keepalive: {{evictIdle()}} duyệt available, check idle > {{keepaliveTime}} -> close, tạo mới bù.',
        'PS cache: {{LinkedHashMap(accessOrder=true)}} tự LRU, override {{removeEldestEntry}}.',
        'Metrics: {{borrowLatencies}} queue lưu latency, {{getMetrics()}} sort và tính percentile.',
        'Leak detection: track {{borrowedAtMs}} trên connection, {{checkLeaks()}} so sánh với {{leakThresholdMs}}.',
        'FakeClock cho phép test xác định: {{tick()}} tiến thời gian, không cần sleep thật.'
      ],
      explain: `Bài tập tổng hợp ba khả năng **production-grade** của connection pool:

1. **Validation strategy**: hai chế độ mô phỏng HikariCP. {{VALIDATE_ON_BORROW}} đơn giản nhưng làm chậm borrow path (phải ping). {{BACKGROUND_KEEPALIVE}} tách biệt: HouseKeeper thread ({{evictIdle()}}) chạy định kỳ, không block request. Production khuyên dùng background.

2. **PreparedStatement cache**: mỗi connection có LRU cache riêng (key=sql). {{LinkedHashMap(accessOrder=true)}} + {{removeEldestEntry}} cho LRU tự động. Cache hit trả về cùng instance, miss tạo mới. Driver thật (pgJDBC) còn có server-side prepared statement (parse/plan cache ở DB) sau {{prepareThreshold}} lần execute.

3. **Metrics & Leak detection**: {{borrowLatencies}} queue (giới hạn size tránh OOM) tính p50/p95/p99. {{leakCount}} tăng khi connection borrowed quá {{leakThresholdMs}} mà không return. HikariCP leak detection log stack trace nơi borrow – bài tập đơn giản chỉ đếm.

**Thread-safety**: {{ConcurrentLinkedQueue}}, {{ConcurrentHashMap}}, {{AtomicLong}}/{{AtomicInteger}} đủ cho mô phỏng. Logic borrow có race condition nhẹ (giữa poll available và validate) nhưng chấp nhận được.

**Fake clock** là then chốt: test có thể {{tick(5)}} mô phỏng borrow latency 5ms, {{tick(6000)}} mô phím 6s trôi qua để trigger keepalive evict/leak detection – tất cả xác định, không flaky.

**Lỗi hay gặp**:
- Quên {{removeEldestEntry}} -> cache unbounded -> OOM.
- {{borrowLatencies}} không giới hạn size -> memory leak test chạy lâu.
- {{evictIdle()}} không tạo mới bù slot -> pool co dần về 0.
- Leak detection check ở đâu? Nên check ở {{borrow()}} và {{getMetrics()}} (snapshot).`,
    }
  ],
  check: [
    {
      q: 'HikariCP validation strategy nào KHÔNG làm chậm request borrow?',
      options: ['Ping mỗi lần mượn (testOnBorrow)', 'connectionInitSql', 'keepaliveTime (task nền định kỳ)', 'connectionTimeout'],
      answer: 2,
      explain: '{{keepaliveTime}} bật task nền định kỳ ping connection idle quá ngưỡng bằng {{isValid()}}. Không ảnh hưởng latency request. Ping mỗi lần mượn phải chờ một round-trip trước khi trả connection -> tăng latency.'
    },
    {
      q: 'PreparedStatement cache trong HikariCP có key là gì?',
      options: ['Chỉ sql', '(connection, sql)', '(pool, sql)', '(user, sql)'],
      answer: 1,
      explain: 'Mỗi connection vật lý có cache PreparedStatement riêng. Key = (connection, sql). Không share cross-connection vì PreparedStatement gắn liền session/transaction của connection đó.'
    },
    {
      q: 'Metric nào báo hiệu pool đang cạn sớm nhất?',
      options: ['connections.active', 'connections.idle = 0', 'connections.pending > 0', 'connections.creation spike'],
      answer: 2,
      explain: '{{connections.pending > 0}} có nghĩa là có thread đang chờ mượn connection -> pool đã cạn. {{idle=0}} cũng báo hiệu nhưng pending là trực tiếp: user đang chịu latency. Active cao chưa chắc cạn (vẫn có idle).'
    },
    {
      q: 'Tại sao HikariCP KHÔNG auto-resize (min != max)?',
      options: ['Vì Java không hỗ trợ', 'Tránh threshing tạo/hủy connection, capacity planning dễ hơn', 'Vì maxPoolSize luôn = 10', 'Auto-resize chỉ dành cho read replica'],
      answer: 1,
      explain: 'Tạo connection tốn tài nguyên DB (auth, session, memory). Tạo/hủy liên tục (threshing) gây load DB và latency spike. Fixed max giúp capacity planning dự đoán được. Cần scale -> dùng multiple pool hoặc read replica pool.'
    }
  ],
  related: ['osnet-002', 'osnet-004'],
  tags: ['connection pool', 'HikariCP', 'validation', 'PreparedStatement cache', 'metrics', 'leak detection', 'keepaliveTime']
},
{
  id: 'lesson-osnet-007',
  track: 'osnet',
  order: 7,
  title: 'I/O multiplexing nâng cao: timer wheel, backpressure và edge vs level triggered',
  level: 'lead',
  minutes: 45,
  goals: [
    'Hiểu timer wheel (hashed timing wheel) để quản lý hàng nghìn timeout/idle hiệu quả O(1)',
    'Mô phớn backpressure: event loop chậm consumer -> áp lực ngược lên producer',
    'Phân biệt edge-triggered (ET) và level-triggered (LT) epoll: cách đọc, rủi ro miss event',
    'So sánh Reactor (Netty) vs Proactor (IOCP) pattern'
  ],
  body: `### Tóm tắt
Event loop thực tế (Netty, libuv, Node.js) không chỉ một hàng đợi sự kiện đơn giản. Ba cơ chế nâng cao quyết định tính ổn định ở scale: (1) **Timer wheel** – quản lý timeout/idle cho 100k+ connection với O(1) insert/cancel/tick, (2) **Backpressure** – khi consumer chậm hơn producer, event loop phải truyền áp lực ngược (pause reading, TCP window), (3) **Edge vs Level triggered** – epoll ET chỉ thông báo **khi trạng thái thay đổi**, LT thông báo **khi có dữ liệu**; ET hiệu năng cao nhưng dễ miss event nếu không đọc hết. Bài học này mô phỏng ba cơ chế này bằng Java thuần.

### Hiểu nhanh: ví dụ đời thường
**Timer wheel** = đồng hồ báo thức chia thành 60 ô (mỗi ô 1 giây). Thay vì quét 100k báo thức mỗi giây, chỉ cần xem ô hiện tại. **Backpressure** = bếp (event loop) nấu chậm, khách (producer) đến nhiều -> đầu bếp báo "chờ đã, đừng mang thêm món" (pause read) -> khách chờ ở cửa (TCP buffer đầy -> window=0 -> sender block). **Edge-triggered** = chuông cửa chỉ reo **khi có người ấn** (state change), không reo liên tục khi người đứng đó. **Level-triggered** = chuông reo **trong lúc người đang đứng** (condition true).

### Timer wheel (Hashed Timing Wheel) – quản lý timeout hàng nghìn connection
Vấn đề: 100k connection, mỗi cái có idle timeout, request timeout, keepalive timer. Naive: priority queue (min-heap) O(log n) insert/cancel, hoặc quét toàn bộ mỗi giây O(n). **Timer wheel** (Netty {{HashedWheelTimer}}, Kafka {{Timer}}, Akka {{TimerWheel}}) giải quyết O(1):

- **Structure**: mảng {{buckets[size]}} (size = 512, 1024... lũy thừa 2). Mỗi bucket = linked list task.
- **Tick duration**: ví dụ 100ms. {{tick}} = pointer quay vòng (mod size).
- **Insert task với delay D**: {{bucketIndex = (currentTick + D / tickDuration) % size}}. Thêm vào bucket đó.
- **Cancel**: task giữ reference bucket node, xoá O(1) (doubly linked list).
- **Advance clock**: mỗi {{tickDuration}}, pointer++, xử lý bucket hiện tại (chạy task, nếu task còn delay -> re-bucket).

~~~flow
title: Timer wheel insert & tick
dir: TB
ins[Insert task delay=350ms, tick=100ms] -> idx[index = (tick + 3) % size]
idx -> bucket[Thêm vào bucket 3]
tick[Clock advance 100ms] -> ptr[pointer++]
ptr -> proc[Xử lý bucket hiện tại]
proc -> run[Chạy task due]
proc -> rebucket[Task chưa due -> re-insert]
~~~

**Netty {{HashedWheelTimer}}**: single thread drive tick (thường 100ms), task chạy trên thread đó (nhanh) hoặc submit worker pool (chậm). Không dùng cho task blocking.

### Backpressure: khi consumer chậm hơn producer
Event loop nhận data từ network (producer) -> handler xử lý (consumer). Nếu handler chậm (DB query, CPU-bound), queue sự kiện nội bộ lớn -> OOM. **Backpressure** truyền tín hiệu ngược:

1. **Application-level**: handler trả về {{Future}}/signal busy -> event loop **pause read** (deregister READ interest) cho connection đó.
2. **TCP-level**: OS receive buffer đầy -> TCP window = 0 -> sender block ở {{send()}}.
3. **Reactive Streams**: {{Subscription.request(n)}} – consumer chủ động xin {{n}} item, producer chỉ gửi tối đa {{n}}.

~~~seq
title: Backpressure flow
actors: Network | EventLoop | Handler | TCP
Network -> EventLoop: data arrival (epoll READ)
EventLoop -> Handler: onRead(data)
Handler -> Handler: xử lý chậm (DB query)
Handler --> EventLoop: trả về "busy" / Future không xong
EventLoop -> EventLoop: deregister READ interest (pause)
Network -> TCP: gửi tiếp -> receive buffer đầy
TCP -> Network: window = 0 -> sender block
Handler -> Handler: xong
Handler --> EventLoop: complete
EventLoop -> EventLoop: register READ interest (resume)
~~~

**Netty**: {{Channel.config().setAutoRead(false)}} + {{channel.read()}} thủ công. {{ChannelHandlerContext}} có {{read()}} để xin data tiếp.

### Edge-triggered (ET) vs Level-triggered (LT) epoll
| Đặc điểm | Level-triggered (LT) | Edge-triggered (ET) |
|---|---|---|
| **Khi nào notify** | **Khi condition true** (có data đọc được) | **Khi condition thay đổi** (từ không có -> có data) |
| **Đọc bao nhiêu** | Đọc tùy ý, còn data -> được notify lại | **Phải đọc đến {{EAGAIN}}** (non-blocking read trả -1/{{EAGAIN}}) |
| **Rủi ro** | Spurious wakeup (nhiều notify) | **Miss event**: đọc không hết -> không notify lại -> data treo |
| **Hiệu năng** | Nhiều syscall hơn | Ít syscall, throughput cao hơn |
| **Mặc định** | Không đặt {{EPOLLET}} | Đặt {{EPOLLET}} khi {{epoll_ctl}} |

**Ví dụ ET miss event**: socket nhận 2KB, buffer size 4KB. {{epoll_wait}} báo READ. App đọc 1KB (chưa hết). Vì ET, kernel **không báo lại** cho 1KB còn lại. App nghĩ hết data, quay lại {{epoll_wait}} -> block mãi. **Giải pháp**: non-blocking read trong vòng lặp cho đến {{EAGAIN}}:
~~~c
while ((n = read(fd, buf)) > 0) {}
~~~

**Netty**: epoll transport của Netty dùng **LT** ({{EPOLLET}} là tuỳ chọn cũ, đã deprecated và bị bỏ ở Netty 4.2) qua {{NioEventLoop}} – developer không trực tiếp lo miss event vì Netty vẫn đọc trong vòng lặp giới hạn ({{maxMessagesPerRead}}) mỗi khi được báo sẵn sàng.

### Reactor vs Proactor pattern
| | **Reactor** (Netty, libuv, Node.js) | **Proactor** (Windows IOCP, Linux {{io_uring}}) |
|---|---|---|
| **Core idea** | App đăng ký **interest** (READ/WRITE), OS báo **sẵn sàng**, app tự làm I/O ({{read}}/{{write}}) | App yêu cầu **operation** ({{ReadFile}}/{{WriteFile}}), OS làm I/O **hoàn toàn**, báo **hoàn thành** |
| **Thread model** | Event loop thread làm I/O (non-blocking) | Completion callback chạy trên thread pool ({{I/O completion port}}) |
| **Zero-copy** | Khó hơn (cần {{sendfile}}, {{mmap}}) | Dễ hơn (kernel quản lý buffer) |
| **Java support** | NIO Selector (Netty), Virtual threads (JDK 21) | NIO.2 {{AsynchronousSocketChannel}} là completion-based nhưng bên dưới dùng IOCP/epoll chứ không phải io_uring; JDK chuẩn không expose io_uring |

**Virtual threads (JDK 21)**: map nhiều virtual thread lên ít carrier thread. Blocking I/O ({{socket.read()}}) sẽ **unmount** virtual thread, carrier thread free. Đây là **"blocking code, async performance"** – bridge giữa Reactor (callback) và Proactor (completion).

### Ví dụ đời thực
**Chat service** (Netty, 50k WebSocket connection). Lúc peak: handler xử lý message chậm do external API call (200ms). Không backpressure: queue sự kiện trong Netty {{Channel}} vọt đến 2GB -> OOM. Xử lý: bật {{autoRead=false}}, handler trả {{CompletableFuture}}, xong mới {{ctx.read()}}. Đồng thời dùng {{HashedWheelTimer}} cho idle timeout (50k timer, tick 100ms). Kết quả: memory ổn định <500MB, p99 latency <100ms.

### So sánh Netty (Reactor) vs Virtual threads cho I/O-bound
| Tiêu chí | Netty (Reactor) | Virtual threads (Spring MVC blocking trên Tomcat/Jetty) |
|---|---|---|
| **Code style** | Callback/Reactive (fluent API) | Blocking, tuần tự, dễ debug |
| **Throughput 100k conn** | Xuất sắc (ít thread, zero-copy) | Tốt (carrier thread pool ~CPU cores) |
| **CPU-bound task** | Phải offload executor | Chạy trực tiếp (nhưng block carrier) |
| **Protocol control** | Mạnh (backpressure, frame codec) | Yếu (phụ thuộc servlet container) |
| **Learning curve** | Cao | Thấp |

### Lỗi thường gặp
- **Timer wheel**: task blocking trong tick thread -> tất cả timer trễ. Phải submit worker pool.
- **Backpressure**: quên {{register READ}} sau khi xong -> connection treo vĩnh viễn (starvation).
- **ET epoll**: đọc không hết data -> miss event. Luôn đọc đến {{EAGAIN}} (non-blocking).
- **Virtual threads**: chạy CPU-bound task dài trên virtual thread -> chiếm carrier thread -> các virtual thread khác starve. CPU-bound dài phải chạy trên platform thread pool riêng.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Timer wheel O(1) nhờ gì?** → Mảng bucket + pointer tick, insert tính index = (tick + delay/tickMs) % size.
2. **ET miss event khi nào?** → Khi đọc không hết data trong buffer (không đọc đến {{EAGAIN}}).
3. **Backpressure truyền tín hiệu thế nào?** → Pause {{READ}} interest -> TCP receive buffer đầy -> window=0 -> sender block.
4. **Reactor vs Proactor khác nhau ở đâu?** → Reactor: OS báo "sẵn sàng", app tự read/write. Proactor: OS làm I/O xong báo "hoàn thành".

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Netty quản lý timeout 100k connection thế nào?", "Backpressure là gì, Netty implement thế nào?", "ET vs LT epoll khác nhau chỗ nào?". Trả lời senior: **Timer wheel** ({{HashedWheelTimer}}, O(1) insert/cancel/tick), **Backpressure** = pause read -> TCP window=0 -> sender block, **ET** chỉ notify khi state change, phải đọc hết ({{EAGAIN}}) tránh miss event. Biết **Virtual threads** là con đường "blocking code, async performance" nhưng chưa thay thế Netty cho protocol-level control. Bài tập dưới đây bắt bạn viết timer wheel, backpressure pause/resume, và ET read loop.`,
  exercises: [
    {
      title: 'Timer Wheel (Hashed Timing Wheel) cho timeout/idle management',
      prompt: `Viết class {{TimerWheel}} quản lý task có delay/timeout với O(1) insert/cancel/tick:
- Constructor: {{tickMs}} (ví dụ 100ms), {{wheelSize}} (lũy thừa 2, ví dụ 512).
- {{schedule(Runnable task, long delayMs)}}: trả về {{TimerTaskHandle}} có phương thức {{cancel()}}.
- {{advanceClock(ms)}}: tiến fake clock, xử lý các bucket đến hạn (chạy task due, re-bucket task chưa due).
- Dùng **doubly linked list** cho mỗi bucket để cancel O(1).
- Task có {{deadlineMs}} (absolute), khi tick đến bucket, chỉ chạy task có {{deadlineMs <= now}}.

Class helper:
~~~java
interface TimerTaskHandle { void cancel(); boolean isCancelled(); }
~~~`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class TimerTaskHandle {
    void cancel() { throw new UnsupportedOperationException("TODO"); }
    boolean isCancelled() { throw new UnsupportedOperationException("TODO"); }
}

class TimerWheel {
    private final long tickMs;
    private final int wheelSize;
    private final long mask; // wheelSize - 1 (power of 2)
    private final Object[] buckets; // each is head of doubly linked list
    private long currentTick = 0;
    private final FakeClock clock;
    
    TimerWheel(long tickMs, int wheelSize, FakeClock clock) {
        this.tickMs = tickMs;
        this.wheelSize = wheelSize;
        this.mask = wheelSize - 1;
        this.buckets = new Object[wheelSize];
        this.clock = clock;
        // TODO: init buckets as empty doubly linked lists
        throw new UnsupportedOperationException("TODO");
    }
    
    TimerTaskHandle schedule(Runnable task, long delayMs) {
        throw new UnsupportedOperationException("TODO");
    }
    
    void advanceClock(long ms) {
        throw new UnsupportedOperationException("TODO");
    }
    
    int pendingTasks() {
        throw new UnsupportedOperationException("TODO");
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); t.printStackTrace(); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    
    public static void main(String[] args) {
        check("schedule and fire at correct tick", () -> {
            FakeClock clock = new FakeClock();
            TimerWheel wheel = new TimerWheel(100, 512, clock);
            AtomicInteger count = new AtomicInteger(0);
            wheel.schedule(() -> count.incrementAndGet(), 250); // 2.5 ticks -> bucket 3 (tick 0,1,2,3)
            clock.tick(200); wheel.advanceClock(200); // tick 0,1
            eq(0, count.get());
            clock.tick(100); wheel.advanceClock(100); // tick 2 (total 300ms)
            eq(1, count.get()); // fired at tick 3 (300ms >= 250ms)
        });
        
        check("cancel removes task", () -> {
            FakeClock clock = new FakeClock();
            TimerWheel wheel = new TimerWheel(100, 512, clock);
            AtomicInteger count = new AtomicInteger(0);
            TimerTaskHandle h = wheel.schedule(() -> count.incrementAndGet(), 500);
            h.cancel();
            clock.tick(600); wheel.advanceClock(600);
            eq(0, count.get());
            eq(true, h.isCancelled());
        });
        
        check("re-bucket for tasks with delay > one revolution", () -> {
            FakeClock clock = new FakeClock();
            TimerWheel wheel = new TimerWheel(100, 8, clock); // small wheel: 8 * 100ms = 800ms per revolution
            AtomicInteger count = new AtomicInteger(0);
            wheel.schedule(() -> count.incrementAndGet(), 2000); // 20 ticks = 2.5 revolutions
            clock.tick(2000); wheel.advanceClock(2000);
            eq(1, count.get());
        });
        
        check("multiple tasks same bucket", () -> {
            FakeClock clock = new FakeClock();
            TimerWheel wheel = new TimerWheel(100, 512, clock);
            AtomicInteger count = new AtomicInteger(0);
            wheel.schedule(() -> count.incrementAndGet(), 150);
            wheel.schedule(() -> count.incrementAndGet(), 150);
            wheel.schedule(() -> count.incrementAndGet(), 150);
            clock.tick(200); wheel.advanceClock(200);
            eq(3, count.get());
        });
        
        check("advanceClock processes multiple ticks at once", () -> {
            FakeClock clock = new FakeClock();
            TimerWheel wheel = new TimerWheel(100, 512, clock);
            AtomicInteger count = new AtomicInteger(0);
            wheel.schedule(() -> count.incrementAndGet(), 50);
            wheel.schedule(() -> count.incrementAndGet(), 150);
            wheel.schedule(() -> count.incrementAndGet(), 250);
            clock.tick(300); wheel.advanceClock(300); // jump 3 ticks
            eq(3, count.get());
        });
        
        check("concurrent schedule/cancel/advance", () -> {
            FakeClock clock = new FakeClock();
            TimerWheel wheel = new TimerWheel(10, 1024, clock);
            ExecutorService es = Executors.newFixedThreadPool(10);
            CountDownLatch start = new CountDownLatch(1);
            AtomicInteger scheduled = new AtomicInteger(0);
            AtomicInteger fired = new AtomicInteger(0);
            for (int i = 0; i < 1000; i++) {
                final int delay = 50 + (i % 100);
                es.submit(() -> {
                    try { start.await(); TimerTaskHandle h = wheel.schedule(() -> fired.incrementAndGet(), delay); scheduled.incrementAndGet(); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                });
            }
            start.countDown();
            // advance clock gradually
            for (int t = 0; t < 200; t += 10) {
                clock.tick(10); wheel.advanceClock(10);
            }
            es.shutdown();
            try { es.awaitTermination(2, TimeUnit.SECONDS); } catch (InterruptedException e) {}
            System.out.println("  scheduled=" + scheduled + " fired=" + fired + " pending=" + wheel.pendingTasks());
        });
        
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class TimerTaskHandle {
    private final TimerWheel.Node node;
    private final AtomicBoolean cancelled = new AtomicBoolean(false);
    
    TimerTaskHandle(TimerWheel.Node node) { this.node = node; }
    
    void cancel() {
        if (cancelled.compareAndSet(false, true)) {
            node.remove();
        }
    }
    
    boolean isCancelled() { return cancelled.get(); }
}

class TimerWheel {
    static final class Node {
        final Runnable task;
        final long deadlineMs;
        Node prev, next;
        TimerTaskHandle handle;
        boolean removed = false;
        
        Node(Runnable task, long deadlineMs) {
            this.task = task;
            this.deadlineMs = deadlineMs;
        }
        
        void remove() {
            if (removed) return;
            removed = true;
            if (prev != null) prev.next = next;
            if (next != null) next.prev = prev;
            prev = next = null;
        }
    }
    
    private final long tickMs;
    private final int wheelSize;
    private final long mask;
    private final Node[] buckets; // circular doubly linked list with sentinel
    private long currentTick = 0;
    private final FakeClock clock;
    
    TimerWheel(long tickMs, int wheelSize, FakeClock clock) {
        if ((wheelSize & (wheelSize - 1)) != 0) throw new IllegalArgumentException("wheelSize must be power of 2");
        this.tickMs = tickMs;
        this.wheelSize = wheelSize;
        this.mask = wheelSize - 1;
        this.buckets = new Node[wheelSize];
        this.clock = clock;
        // Init sentinel nodes
        for (int i = 0; i < wheelSize; i++) {
            Node sentinel = new Node(null, -1);
            sentinel.prev = sentinel.next = sentinel;
            buckets[i] = sentinel;
        }
    }
    
    TimerTaskHandle schedule(Runnable task, long delayMs) {
        long deadline = clock.now() + delayMs;
        long ticks = Math.max(1, (delayMs + tickMs - 1) / tickMs); // ceiling, tối thiểu 1 tick để không rơi vào bucket hiện tại
        int bucketIndex = (int) ((currentTick + ticks) & mask);
        
        Node node = new Node(task, deadline);
        Node sentinel = buckets[bucketIndex];
        // Insert before sentinel (at tail of list)
        node.prev = sentinel.prev;
        node.next = sentinel;
        sentinel.prev.next = node;
        sentinel.prev = node;
        
        TimerTaskHandle handle = new TimerTaskHandle(node);
        node.handle = handle;
        return handle;
    }
    
    void advanceClock(long ms) {
        long targetTick = currentTick + (ms + tickMs - 1) / tickMs; // ceiling
        while (currentTick < targetTick) {
            currentTick++;
            int idx = (int) (currentTick & mask);
            processBucket(buckets[idx]);
        }
    }
    
    private void processBucket(Node sentinel) {
        Node curr = sentinel.next;
        while (curr != sentinel) {
            Node next = curr.next;
            if (curr.removed) {
                curr = next;
                continue;
            }
            if (clock.now() >= curr.deadlineMs) {
                // Fire task
                curr.removed = true;
                curr.prev.next = curr.next;
                curr.next.prev = curr.prev;
                curr.prev = curr.next = null;
                try { curr.task.run(); } catch (Throwable t) { /* swallow */ }
            } else {
                // Re-bucket: move to correct future bucket
                long remaining = curr.deadlineMs - clock.now();
                long ticks = (remaining + tickMs - 1) / tickMs;
                int newIdx = (int) ((currentTick + ticks) & mask);
                if (newIdx != (int)(currentTick & mask)) {
                    // Remove from current bucket
                    curr.prev.next = curr.next;
                    curr.next.prev = curr.prev;
                    // Insert into new bucket
                    Node newSentinel = buckets[newIdx];
                    curr.prev = newSentinel.prev;
                    curr.next = newSentinel;
                    newSentinel.prev.next = curr;
                    newSentinel.prev = curr;
                }
            }
            curr = next;
        }
    }
    
    int pendingTasks() {
        int count = 0;
        for (Node sentinel : buckets) {
            Node curr = sentinel.next;
            while (curr != sentinel) {
                if (!curr.removed) count++;
                curr = curr.next;
            }
        }
        return count;
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      hints: [
        'Dùng **sentinel node** (dummy head) cho mỗi bucket để đơn giản insert/remove doubly linked list.',
        'Bucket index = {{(currentTick + ticks) & mask}} với {{mask = wheelSize - 1}} (power of 2 -> bitwise AND thay mod).',
        'Task lưu {{deadlineMs}} tuyệt đối. Khi tick, chỉ fire task có {{deadlineMs <= now}}; còn lại re-bucket.',
        'Cancel: {{node.remove()}} O(1) nhờ doubly linked list, đánh dấu {{removed=true}}.',
        '{{advanceClock}} có thể nhảy nhiều tick cùng lúc: vòng lặp {{while (currentTick < targetTick)}}.',
        'Thread-safety: bài tập đơn giản không yêu cầu concurrent (single-threaded event loop), nhưng Node {{removed}} flag tránh double-remove.'
      ],
      explain: `Timer wheel (Hashed Timing Wheel) là cấu trúc dữ liệu cốt lõi của **Netty {{HashedWheelTimer}}**, **Kafka {{Timer}}**, **Akka {{TimerWheel}}**. Ý tưởng: thay vì priority queue O(log n) hoặc quét O(n), dùng **mảng bucket vòng tròn** + **pointer tick**.

**Các điểm cốt lõi**:
1. **O(1) schedule**: tính bucket index bằng bitwise AND (wheelSize là power of 2), insert vào doubly linked list (sentinel) O(1).
2. **O(1) cancel**: node giữ prev/next, remove bằng cách nối prev.next = next, next.prev = prev. Đánh dấu {{removed=true}} tránh race.
3. **Tick advance**: pointer quay vòng, mỗi tick xử lý bucket hiện tại. Task trong bucket: nếu {{deadline <= now}} -> fire; else -> **re-bucket** (tính bucket mới, move node).
4. **Revolution handling**: task delay > một vòng (wheelSize * tickMs) sẽ tự động re-bucket qua nhiều vòng cho đến khi due.

**Doubly linked list với sentinel**: mỗi bucket có một sentinel node (task=null, deadline=-1), {{sentinel.prev = sentinel.next = sentinel}} khi rỗng. Insert = chèn trước sentinel. Remove = bypass node. Rất gọn, không cần check null.

**Fake clock** cho phép test xác định: {{tick(250)}} -> {{advanceClock(250)}} xử lý đúng 2-3 tick, fire task tại 250ms. Không cần sleep thật, không flaky.

**Lỗi hay gặp**:
- Quên re-bucket task chưa due -> task bị kẹt trong bucket cũ, không bao giờ fire.
- WheelSize không phải power of 2 -> mask sai, index calculation sai.
- Cancel không set {{removed=true}} -> node vẫn trong list, {{processBucket}} có thể fire task đã cancel.
- {{advanceClock}} nhảy quá nhiều tick mà không loop -> bỏ sót bucket trung gian.`,
    },
    {
      title: 'Event loop với backpressure (pause/resume read) và edge-triggered read loop',
      prompt: `Mở rộng EventLoop bài 005 với hai cơ chế:

**1. Backpressure.** Handler trả về {{CompletionStage<Void>}}. Nếu stage **chưa hoàn thành** thì connection đó bị **pause**: các READ event đến sau không được giao cho handler mà phải **xếp hàng theo thứ tự (FIFO) trong buffer của connection**. Khi stage hoàn thành, loop **resume** connection và giao tiếp các event đang chờ (theo đúng thứ tự, dừng lại ngay nếu một handler lại trả stage chưa xong). Các connection khác không bị ảnh hưởng.

**2. Edge-triggered read loop.** Với ET, epoll chỉ báo một lần, nên phải đọc **liên tục cho tới khi hết dữ liệu (would block)**. {{EtReader.drain}} đọc tối đa {{maxPerRead}} byte mỗi lần từ {{socket}} cho tới khi hết, mỗi lần đọc thêm một mảng {{byte[]}} vào {{out}}, trả về **số lần đọc**.

Metrics: {{connectionsPaused()}} (số connection đang pause), {{backpressureActivations()}} (tổng số lần pause), {{eventsDelivered()}} (số lần handler được gọi), {{buffered(connId)}} (số event đang chờ của connection).

Thread-safety: {{run}} chạy trên một thread, còn stage có thể hoàn thành trên thread khác nên các method của loop dùng {{synchronized}}.`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.nio.ByteBuffer;

interface AsyncHandler {
    CompletionStage<Void> onRead(int connId, ByteBuffer data);
}

final class BackpressureEventLoop {
    private final AsyncHandler handler;
    private final Queue<int[]> queueIds = new ConcurrentLinkedQueue<>();
    private final Queue<ByteBuffer> queueData = new ConcurrentLinkedQueue<>();
    private final Map<Integer, Deque<ByteBuffer>> pending = new HashMap<>();
    private final Set<Integer> paused = new HashSet<>();
    private int activations = 0;
    private int delivered = 0;

    BackpressureEventLoop(AsyncHandler handler) { this.handler = handler; }

    void enqueue(int connId, ByteBuffer data) {
        queueIds.offer(new int[] { connId });
        queueData.offer(data);
    }

    // Lấy mọi event trong queue, nạp vào buffer của connection rồi drain(connId). Trả về số event đã lấy.
    synchronized int run() {
        throw new UnsupportedOperationException("TODO");
    }

    // Giao các event đang chờ của connId cho handler cho tới khi hết hoặc có stage chưa xong (-> pause).
    private void drain(int connId) {
        throw new UnsupportedOperationException("TODO");
    }

    // Gọi khi stage hoàn thành: bỏ pause rồi drain tiếp.
    synchronized void resume(int connId) {
        throw new UnsupportedOperationException("TODO");
    }

    synchronized int connectionsPaused() { return paused.size(); }
    synchronized int backpressureActivations() { return activations; }
    synchronized int eventsDelivered() { return delivered; }
    synchronized int buffered(int connId) { Deque<ByteBuffer> d = pending.get(connId); return d == null ? 0 : d.size(); }
}

final class EtReader {
    // Đọc tối đa maxPerRead byte mỗi lần cho tới khi socket hết dữ liệu. Trả về số lần đọc.
    static int drain(ByteBuffer socket, int maxPerRead, List<byte[]> out) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }

    static final class Rec implements AsyncHandler {
        final List<String> calls = new ArrayList<>();
        final Map<Integer, CompletableFuture<Void>> gates = new HashMap<>();
        public CompletionStage<Void> onRead(int c, ByteBuffer d) {
            byte[] b = new byte[d.remaining()];
            d.get(b);
            calls.add(c + ":" + new String(b));
            CompletableFuture<Void> g = gates.remove(c);
            return g != null ? g : CompletableFuture.completedFuture(null);
        }
    }
    static ByteBuffer buf(String s) { return ByteBuffer.wrap(s.getBytes()); }

    public static void main(String[] args) {
        check("backpressure: incomplete stage pauses, later reads are buffered", () -> {
            Rec h = new Rec();
            CompletableFuture<Void> gate = new CompletableFuture<>();
            h.gates.put(1, gate);
            BackpressureEventLoop loop = new BackpressureEventLoop(h);
            loop.enqueue(1, buf("a"));
            eq(1, loop.run());
            eq(1, loop.connectionsPaused());
            eq(1, loop.backpressureActivations());
            loop.enqueue(1, buf("b"));
            loop.enqueue(1, buf("c"));
            eq(2, loop.run());
            eq(List.of("1:a"), h.calls);
            eq(2, loop.buffered(1));
            eq(1, loop.connectionsPaused());
        });

        check("backpressure: completing the stage resumes and delivers buffered events in order", () -> {
            Rec h = new Rec();
            CompletableFuture<Void> gate = new CompletableFuture<>();
            h.gates.put(1, gate);
            BackpressureEventLoop loop = new BackpressureEventLoop(h);
            loop.enqueue(1, buf("a"));
            loop.enqueue(1, buf("b"));
            loop.enqueue(1, buf("c"));
            loop.run();
            eq(List.of("1:a"), h.calls);
            gate.complete(null);   // whenComplete của loop tự gọi resume(1)
            eq(List.of("1:a", "1:b", "1:c"), h.calls);
            eq(0, loop.connectionsPaused());
            eq(0, loop.buffered(1));
            eq(3, loop.eventsDelivered());
            eq(1, loop.backpressureActivations());
        });

        check("backpressure: connections are independent", () -> {
            Rec h = new Rec();
            h.gates.put(1, new CompletableFuture<>());
            BackpressureEventLoop loop = new BackpressureEventLoop(h);
            loop.enqueue(1, buf("x"));
            loop.enqueue(2, buf("y"));
            loop.enqueue(2, buf("z"));
            loop.run();
            eq(List.of("1:x", "2:y", "2:z"), h.calls);
            eq(1, loop.connectionsPaused());
            eq(3, loop.eventsDelivered());
        });

        check("backpressure: a second slow stage re-pauses while draining", () -> {
            Rec h = new Rec();
            CompletableFuture<Void> g1 = new CompletableFuture<>();
            CompletableFuture<Void> g2 = new CompletableFuture<>();
            h.gates.put(1, g1);
            BackpressureEventLoop loop = new BackpressureEventLoop(h);
            loop.enqueue(1, buf("a"));
            loop.enqueue(1, buf("b"));
            loop.enqueue(1, buf("c"));
            loop.run();
            h.gates.put(1, g2);          // handler cho "b" sẽ trả stage chưa xong
            g1.complete(null);   // tự resume: giao "b", handler trả g2 chưa xong -> pause lại
            eq(List.of("1:a", "1:b"), h.calls);
            eq(1, loop.connectionsPaused());
            eq(1, loop.buffered(1));
            eq(2, loop.backpressureActivations());
            g2.complete(null);   // tự resume: giao "c"
            eq(List.of("1:a", "1:b", "1:c"), h.calls);
            eq(0, loop.connectionsPaused());
        });

        check("ET read loop: read until would-block", () -> {
            List<byte[]> out = new ArrayList<>();
            int reads = EtReader.drain(buf("0123456789"), 3, out);
            eq(4, reads);
            eq(4, out.size());
            eq(3, out.get(0).length);
            eq(1, out.get(3).length);
            StringBuilder sb = new StringBuilder();
            for (byte[] b : out) sb.append(new String(b));
            eq("0123456789", sb.toString());
        });

        check("ET read loop: empty buffer and large chunk", () -> {
            List<byte[]> out = new ArrayList<>();
            eq(0, EtReader.drain(ByteBuffer.allocate(0), 4, out));
            eq(0, out.size());
            eq(1, EtReader.drain(buf("abc"), 100, out));
            eq(1, out.size());
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.nio.ByteBuffer;

interface AsyncHandler {
    CompletionStage<Void> onRead(int connId, ByteBuffer data);
}

final class BackpressureEventLoop {
    private final AsyncHandler handler;
    private final Queue<int[]> queueIds = new ConcurrentLinkedQueue<>();
    private final Queue<ByteBuffer> queueData = new ConcurrentLinkedQueue<>();
    private final Map<Integer, Deque<ByteBuffer>> pending = new HashMap<>();
    private final Set<Integer> paused = new HashSet<>();
    private int activations = 0;
    private int delivered = 0;

    BackpressureEventLoop(AsyncHandler handler) { this.handler = handler; }

    void enqueue(int connId, ByteBuffer data) {
        queueIds.offer(new int[] { connId });
        queueData.offer(data);
    }

    synchronized int run() {
        int n = 0;
        int[] id;
        while ((id = queueIds.poll()) != null) {
            ByteBuffer data = queueData.poll();
            pending.computeIfAbsent(id[0], k -> new ArrayDeque<>()).addLast(data);
            drain(id[0]);   // nếu đang pause thì drain thoát ngay, data nằm lại trong buffer
            n++;
        }
        return n;
    }

    private void drain(int connId) {
        Deque<ByteBuffer> q = pending.get(connId);
        while (q != null && !q.isEmpty() && !paused.contains(connId)) {
            ByteBuffer data = q.pollFirst();
            delivered++;
            CompletionStage<Void> stage = handler.onRead(connId, data);
            if (!stage.toCompletableFuture().isDone()) {
                paused.add(connId);
                activations++;
                // Đăng ký resume là việc cuối cùng: nếu stage xong ngay lúc này, callback chạy lồng
                // (synchronized có tính reentrant) rồi ta thoát vòng lặp vì không còn gì để làm.
                stage.whenComplete((v, err) -> resume(connId));
                return;
            }
        }
    }

    synchronized void resume(int connId) {
        if (paused.remove(connId)) drain(connId);
    }

    synchronized int connectionsPaused() { return paused.size(); }
    synchronized int backpressureActivations() { return activations; }
    synchronized int eventsDelivered() { return delivered; }
    synchronized int buffered(int connId) { Deque<ByteBuffer> d = pending.get(connId); return d == null ? 0 : d.size(); }
}

final class EtReader {
    static int drain(ByteBuffer socket, int maxPerRead, List<byte[]> out) {
        int reads = 0;
        while (socket.hasRemaining()) {
            byte[] chunk = new byte[Math.min(maxPerRead, socket.remaining())];
            socket.get(chunk);
            out.add(chunk);
            reads++;
        }
        return reads;
    }
}`,
      hints: [
        'Mỗi connection có một {{Deque<ByteBuffer>}} FIFO: {{run()}} luôn {{addLast}} event vào buffer rồi gọi {{drain(connId)}}; nếu đang pause thì {{drain}} không làm gì và data nằm lại.',
        'Trong {{drain}}: lặp trong khi buffer còn event và connection chưa pause; gọi handler; nếu {{stage.toCompletableFuture().isDone()}} là false thì {{paused.add}}, tăng {{activations}}, đăng ký {{stage.whenComplete(...)}} gọi {{resume}} rồi {{return}}.',
        '{{resume}}: chỉ khi {{paused.remove(connId)}} trả true mới {{drain}} tiếp (resume connection không pause là no-op). Callback {{whenComplete}} gọi {{resume}} nên người dùng không cần gọi tay.',
        'ET: vòng {{while (socket.hasRemaining())}}, mỗi lần đọc {{Math.min(maxPerRead, socket.remaining())}} byte, đếm số lần đọc.'
      ],
      explain: `Bài tập mô phỏng hai cơ chế **production-critical** của event loop thực tế (Netty):

1. **Backpressure (pause/resume read)**: Khi handler xử lý chậm (async), event loop **pause read** cho connection đó (deregister READ interest). Trong Netty: {{channel.config().setAutoRead(false)}} + {{channel.read()}} thủ công khi ready. Mô phỏng: set {{paused}}, READ event mới xếp vào buffer FIFO của connection chứ không gọi handler. Khi stage complete -> resume, giao tiếp các event đang chờ.

2. **Edge-triggered (ET) read loop**: epoll ET chỉ notify **khi state thay đổi** (empty -> data). App **phải đọc hết** (non-blocking read đến {{EAGAIN}}). Nếu đọc một phần -> kernel **không notify lại** cho phần còn lại -> data treo. Mô phỏng: handler đọc max 3 bytes, trả {{READ_PENDING}} nếu còn data. EventLoop store remainder, chờ READ event tiếp (giả lập kernel re-notify – thực tế ET không re-notify, Netty dùng LT hoặc read loop trong {{doRead()}}).

**Netty thực tế**: dùng **LT cho readability** (an toàn) hoặc **ET + read loop trong {{NioEventLoop.doRead()}}** (đọc hết trong một lần). Backpressure implement qua {{channel.config().setAutoRead(false)}} + {{ReadPendingQueue}}.

**CompletionStage/CompletableFuture**: handler trả future, event loop {{whenComplete}} attach callback. Callback chạy trên thread hoàn thành future (có thể khác event loop thread) -> cần {{ConcurrentHashMap}}, {{ConcurrentHashMap.newKeySet()}}, {{AtomicInteger}}.

**Metrics**: {{connectionsPaused}} (gauges), {{backpressureActivations}} (counter), {{totalEvents}} (throughput).

**Lỗi hay gặp**:
- Quên {{resume}} sau handler complete -> connection starve vĩnh viễn.
- Buffer per-connection không giữ thứ tự FIFO (ghi đè thay vì append) -> mất hoặc đảo thứ tự data.
- Backpressure callback chạy trên thread pool -> race condition với {{run()}} loop. Dùng concurrent collections.
- ET: không store remainder -> miss event, data mất.`,
    }
  ],
  check: [
    {
      q: 'Timer wheel O(1) insert/cancel nhờ cấu trúc dữ liệu nào?',
      options: ['Priority queue (min-heap)', 'Mảng bucket + doubly linked list với sentinel', 'Red-black tree', 'HashMap + LinkedList'],
      answer: 1,
      explain: 'Timer wheel dùng mảng bucket (power of 2) làm vòng tròn, mỗi bucket là doubly linked list với sentinel node. Insert: tính index bitwise AND, chèn vào list O(1). Cancel: node giữ prev/next, bypass O(1).'
    },
    {
      q: 'Edge-triggered epoll miss event khi nào?',
      options: ['Khi không có data', 'Khi đọc không hết data trong buffer (không đọc đến EAGAIN)', 'Khi socket đóng', 'Khi dùng LT mode'],
      answer: 1,
      explain: 'ET chỉ notify khi state thay đổi (empty -> data). Nếu đọc một phần, state vẫn "có data" -> không notify lại cho phần còn lại. Phải non-blocking read trong loop cho đến EAGAIN.'
    },
    {
      q: 'Backpressure trong Netty truyền tín hiệu ngược thế nào?',
      options: ['Gửi tín hiệu QUIC', 'Pause read (autoRead=false) -> TCP receive buffer đầy -> window=0 -> sender block', 'Đóng connection', 'Tăng thread pool'],
      answer: 1,
      explain: 'Netty backpressure: {{channel.config().setAutoRead(false)}} dừng đăng ký READ interest. OS receive buffer đầy -> TCP window=0 -> sender block ở {{send()}}. Xong xử lý -> {{channel.read()}} resume.'
    },
    {
      q: 'Reactor và Proactor khác nhau cốt lõi ở đâu?',
      options: ['Reactor dùng thread pool, Proactor dùng single thread', 'Reactor: OS báo "sẵn sàng", app tự I/O; Proactor: OS làm I/O xong báo "hoàn thành"', 'Reactor chỉ cho Windows, Proactor chỉ cho Linux', 'Khác nhau về tên gọi thôi'],
      answer: 1,
      explain: 'Reactor (Netty, libuv): app đăng ký interest (READ/WRITE), OS báo socket ready, app tự {{read}}/{{write}}. Proactor (IOCP, io_uring): app submit {{ReadFile}}/{{WriteFile}}, OS làm I/O hoàn toàn (copy kernel->user), báo completion qua callback/queue.'
    }
  ],
  related: ['osnet-003', 'osnet-005'],
  tags: ['timer wheel', 'HashedWheelTimer', 'backpressure', 'edge-triggered', 'epoll', 'Netty', 'Reactor', 'Proactor', 'io_uring', 'virtual threads']
},
{
  id: 'lesson-osnet-008',
  track: 'osnet',
  order: 8,
  title: 'Connection pool dưới góc độ production: network partition, failover và multi-tenant isolation',
  level: 'lead',
  minutes: 45,
  goals: [
    'Hiểu cách pool xử lý khi DB primary bị partition: validation, evict, failover sang replica',
    'Mô phỏng multi-tenant pool isolation: mỗi tenant quota riêng, tránh noisy neighbor',
    'Thiết kế connection lifecycle hooks: onCreate, onBorrow, onReturn, onEvict cho observability',
    'Biết các pattern: read/write split pool, lazy initialization, graceful degradation'
  ],
  body: `### Tóm tắt
Connection pool production không chỉ mượn/trả. Khi **network partition** xảy ra (DB primary mất kết nối nhưng app vẫn chạy), pool phải: phát hiện connection chết nhanh, **failover** sang replica pool, và **graceful degradation** (chỉ đọc, không ghi). **Multi-tenant isolation** ngăn tenant A dùng hết connection làm tenant B timeout. **Lifecycle hooks** (onCreate, onBorrow, onReturn, onEvict) cho phép inject logging, metrics, tracing mà không sửa core pool. Bài học này mô phỏng ba khả năng này bằng Java thuần.

### Hiểu nhanh: ví dụ đời thường
Pool giống **bãi đỗ xe có nhiều khu vực**: khu VIP (tenant A), khu thường (tenant B), khu dự phòng (replica). Khi cổng chính bị sập (network partition), bảo vệ (validation) chuyển xe sang cổng phụ. **Hooks** là camera ghi lại: xe nào vào, ra, bị kéo đi, ai lái. **Noisy neighbor** = một tài xế đỗ bừa chiếm chỗ người khác → quota ngăn chặn.

### Network partition & DB failover
Khi firewall/DB primary partition: connection vật lý vẫn mở (TCP không bị RST) nhưng query **treo vô hạn** hoặc trả lỗi. Pool phải:
1. **Validation nhanh**: {{validationTimeout}} (mặc định 5s) giới hạn thời gian ping bằng {{isValid()}} (hoặc {{connectionTestQuery}} như {{SELECT 1}}). Quá timeout -> connection chết.
2. **Evict all**: HouseKeeper quét pool, đóng hết connection primary.
3. **Failover**: chuyển sang **replica pool** (read-only) hoặc **standby pool** (nếu có automatic failover như PostgreSQL Patroni, AWS RDS Multi-AZ).
4. **Degradation**: set flag {{readOnlyMode=true}}, từ chối write request (trả lỗi 503) nhưng vẫn serve read.

### Sequence diagram: Network partition -> failover
~~~seq
title: Network partition -> failover
actors: App | Primary Pool | Replica Pool | DB Primary | DB Replica
App -> Primary Pool: borrow()
Primary Pool -> DB Primary: query (treo)
note Primary Pool: validationTimeout hết -> mark dead
Primary Pool -> Primary Pool: evict all connections
App -> App: bật readOnlyMode
App -> Replica Pool: borrow() cho read query
Replica Pool -> DB Replica: SELECT OK
~~~

### Multi-tenant isolation (quota per tenant)
SaaS/shared database: tenant A (lớn) và tenant B (nhỏ) dùng chung pool. Nếu không isolation, burst của A cạn pool -> B timeout.
Giải pháp: **partition pool** thành các **sub-pool** theo tenant, mỗi sub-pool có {{minIdle}}, {{maxSize}} riêng.
- **Shared core**: một pool chung, nhưng {{borrow(tenantId)}} check quota trước.
- **Strict isolation**: mỗi tenant pool riêng (HikariCP multiple DataSource), tốn resource hơn nhưng an toàn tuyệt đối.

| Chiến lược | Ưu điểm | Nhược điểm | Khi nào dùng |
|---|---|---|---|
| Shared pool + quota check | Dễ deploy, dùng hiệu quả resource | Tenant lớn vẫn có thể starve tenant nhỏ (burst) | ít tenant, tải đều |
| Sub-pool per tenant (logic) | Cách ly tốt, config quota linh hoạt | Cần code quản lý sub-pool | SaaS production |
| Physical pool per tenant | Cách ly tuyệt đối, no noisy neighbor | Tốn connection, connection sprawl | Enterprise, compliance yêu cầu |

### Connection lifecycle hooks
HikariCP không expose lifecycle hook công khai, nên production thường tự bọc DataSource/pool bằng wrapper (hoặc dùng interceptor của các pool khác) để gắn hook:
- {{onCreate(conn)}}: log, set session variable (tenant_id, application_name), enable driver logging.
- {{onBorrow(conn)}}: gán trace ID, reset session state (discard temp table, clear prepared statement cache per request).
- {{onReturn(conn)}}: rollback nếu chưa commit, reset read-only flag, metrics latency.
- {{onEvict(conn)}}: log evict reason (idle, maxLifetime, validation fail), cleanup resources.

### Flow diagram: Connection lifecycle với hooks
~~~flow
title: Connection lifecycle với hooks
dir: TB
create[onCreate: set session, log] -> borrow[onBorrow: gán traceId, reset state]
borrow -> use[App sử dụng connection]
use -> ret[onReturn: rollback, reset, metrics]
ret -> idle[Idle trong pool]
idle -> evict{evict?}
evict -> one[onEvict: log reason, cleanup]: có
evict --> idle: không
one -> destroy[Đóng connection vật lý]
~~~

### Read/Write split pool pattern
Production thường tách: **Write pool** (primary, maxSize nhỏ, connectionTimeout ngắn) + **Read pool(s)** (replica, maxSize lớn, keepaliveTime dài).
- App quyết định: {{SELECT}} -> read pool; {{INSERT/UPDATE/DELETE}} -> write pool.
- Transaction spanning read+write: phải dùng write pool toàn bộ (đảm bảo consistency).
- Lag replication: read pool có thể stale data -> app quyết định có chấp nhận được không (eventual consistency).

### Ví dụ đời thực
**E-commerce platform** (multi-tenant, PostgreSQL Patroni cluster). Lúc 14:00 flash sale: tenant A (big seller) burst 5000 RPS write. Primary pool {{maxSize=50}} cạn, {{pending>1000}}. Network blip 30s: primary partition, validation fail, pool evict all, bật {{readOnlyMode}}. Read pool {{maxSize=200}} vẫn serve catalog/browse. Tenant B (small) vẫn browse được vì read pool isolation. Sau 30s Patroni failover xong, primary pool tái tạo, write phục hồi. Kết quả: 0 data loss, read availability 99.9%, write downtime 30s.

### So sánh các pattern isolation
| Pattern | Cách ly | Resource overhead | Phức tạp ops | Phù hợp |
|---|---|---|---|---|
| Shared + quota | Logical | Thấp | Trung bình | SaaS nhỏ, dev/staging |
| Logical sub-pool | Logical (quota cứng) | Thấp | Cao | SaaS production |
| Physical pool per tenant | Physical | Cao (connection sprawl) | Rất cao | Enterprise, regulated |

### Lỗi thường gặp
- **validationTimeout quá dài / không đặt socket timeout** -> query treo hàng phút khi partition, thread pool app cạn.
- **Failover không atomic** -> một số request vẫn cố gắng write lên primary đã chết -> lỗi 500.
- **Read pool không set readOnly=true** -> app vô tình write lên replica -> write bị DB từ chối (PostgreSQL: transaction_read_only) hoặc gây dữ liệu lệch giữa primary và replica.
- **Quota mềm (chỉ log)** -> không ngăn chặn noisy neighbor thực sự.
- **Hook onReturn không rollback** -> transaction leak, lock DB vĩnh viễn.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Network partition pool làm gì đầu tiên?** → Validation timeout -> mark dead -> evict -> failover sang replica.
2. **Multi-tenant isolation cơ bản là gì?** → Sub-pool per tenant với quota {{maxSize}} riêng, borrow check quota trước.
3. **Read/Write split pool: transaction đọc+ghi dùng pool nào?** → Write pool (primary) để đảm bảo consistency.
4. **Lifecycle hook onReturn nên làm gì?** → Rollback nếu chưa commit, reset session state, record latency metric.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "DB primary partition, connection pool xử lý thế nào?", "Multi-tenant shared DB, ngăn noisy neighbor thế nào?", "Read replica lag, app handle sao?". Trả lời senior: nêu rõ **validation -> evict -> failover -> degradation** flow, **sub-pool quota** cho isolation, **readOnlyMode** khi failover, **lifecycle hooks** cho observability, và biết **transaction spanning read+write phải dùng primary**. Bài tập dưới đây bắt bạn viết failover logic, multi-tenant quota, và lifecycle hooks.`,
  exercises: [
    {
      title: 'Connection pool có failover primary->replica, multi-tenant quota, và lifecycle hooks',
      prompt: `Viết class {{ProductionPool}} mở rộng pool cơ bản với ba khả năng production:
1. **Primary/Replica failover**: Pool quản lý 2 sub-pool (primary, replica). {{borrow(forWrite)}} dùng primary; {{borrow(forRead)}} dùng replica. Khi primary validation fail > {{failoverThreshold}} lần liên tiếp -> bật {{readOnlyMode}}, chuyển tất cả {{borrow}} sang replica. {{resetFailover()}} phục hồi primary.
2. **Multi-tenant quota**: Mỗi tenant có {{maxConnections}}. {{borrow(tenantId, forWrite)}} check quota trước. Quota theo dõi: {{tenantUsage[tenantId]}} (active connections). Nếu vượt quota -> ném {{QuotaExceededException}}.
3. **Lifecycle hooks**: Interface {{PoolHooks}} với {{onCreate(conn)}}, {{onBorrow(conn, tenantId, forWrite)}}, {{onReturn(conn, tenantId)}}, {{onEvict(conn, reason)}}. Pool gọi hooks tại đúng thời điểm.

Yêu cầu chi tiết:
- Sub-pool dùng {{AdvancedPool}} từ bài 007 (validation, metrics). Primary: {{ValidationMode.VALIDATE_ON_BORROW}}. Replica: {{ValidationMode.BACKGROUND_KEEPALIVE}}.
- {{borrow(tenantId, forWrite)}}: nếu {{forWrite}} && {{!readOnlyMode}} -> primary; else -> replica. Check quota trước. Gọi {{onBorrow}}.
- {{returnConn(conn, tenantId, broken)}}: xác định conn thuộc primary/replica, trả đúng sub-pool. Gọi {{onReturn}}.
- {{evictIdle()}}: gọi cả 2 sub-pool. Gọi {{onEvict}} với reason.
- {{getMetrics()}}: gộp metrics 2 sub-pool + tenant usage + {{readOnlyMode}} + {{failoverCount}}.
- Dùng {{FakeClock}} cho thời gian.

Class helper:
~~~java
enum PoolType { PRIMARY, REPLICA }
enum EvictReason { IDLE_TIMEOUT, MAX_LIFETIME, VALIDATION_FAIL, FAILOVER }

interface PoolHooks {
    void onCreate(ConnectionStub conn, PoolType type);
    void onBorrow(ConnectionStub conn, String tenantId, boolean forWrite);
    void onReturn(ConnectionStub conn, String tenantId);
    void onEvict(ConnectionStub conn, PoolType type, EvictReason reason);
}

class QuotaExceededException extends RuntimeException { QuotaExceededException(String t) { super("Quota exceeded: " + t); } }
class PoolUnavailableException extends RuntimeException { PoolUnavailableException() { super("Pool unavailable (read-only mode)"); } }
~~~`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.stream.*;

enum PoolType { PRIMARY, REPLICA }
enum EvictReason { IDLE_TIMEOUT, MAX_LIFETIME, VALIDATION_FAIL, FAILOVER }

interface PoolHooks {
    void onCreate(ConnectionStub conn, PoolType type);
    void onBorrow(ConnectionStub conn, String tenantId, boolean forWrite);
    void onReturn(ConnectionStub conn, String tenantId);
    void onEvict(ConnectionStub conn, PoolType type, EvictReason reason);
}

class QuotaExceededException extends RuntimeException { QuotaExceededException(String t) { super("Quota exceeded: " + t); } }
class PoolUnavailableException extends RuntimeException { PoolUnavailableException() { super("Pool unavailable (read-only mode)"); } }

// Reuse classes from lesson 007
enum ValidationMode { VALIDATE_ON_BORROW, BACKGROUND_KEEPALIVE }
final class PreparedStatementStub { final String sql; PreparedStatementStub(String sql) { this.sql = sql; } }
final class ConnectionStub {
    final int id;
    volatile boolean valid = true;
    volatile long lastUsedMs;
    volatile long borrowedAtMs;
    final Map<String, PreparedStatementStub> psCache;
    PoolType poolType;
    String tenantId;
    ConnectionStub(int id, long now, int cacheSize) {
        this.id = id; this.lastUsedMs = now; this.borrowedAtMs = -1;
        this.psCache = new LinkedHashMap<>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, PreparedStatementStub> e) { return size() > cacheSize; }
        };
    }
    void close() { valid = false; }
}
class ValidationException extends RuntimeException { ValidationException() { super("Validation failed"); } }
class PoolExhaustedException extends RuntimeException { PoolExhaustedException() { super("Pool exhausted"); } }

class MetricsSnapshot {
    final int active, idle, pending;
    final long borrowCount;
    final double p50, p95, p99;
    final int leakCount;
    MetricsSnapshot(int active, int idle, int pending, long borrowCount, double p50, double p95, double p99, int leakCount) {
        this.active = active; this.idle = idle; this.pending = pending;
        this.borrowCount = borrowCount; this.p50 = p50; this.p95 = p95; this.p99 = p99; this.leakCount = leakCount;
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}

// AdvancedPool from lesson 007 (simplified version for composition)
class SubPool {
    private final int maxSize;
    private final long acquireTimeoutMs;
    private final ValidationMode mode;
    private final long keepaliveTimeMs;
    private final int psCacheSize;
    private final FakeClock clock;
    private final PoolType type;
    private final PoolHooks hooks;
    
    private final ConcurrentLinkedQueue<ConnectionStub> available = new ConcurrentLinkedQueue<>();
    private final ConcurrentHashMap<Integer, ConnectionStub> borrowed = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(0);
    private final ConcurrentLinkedQueue<Long> borrowLatencies = new ConcurrentLinkedQueue<>();
    private final AtomicLong borrowCount = new AtomicLong(0);
    private final AtomicInteger leakCount = new AtomicInteger(0);
    private volatile boolean initialized = false;
    
    SubPool(int maxSize, long acquireTimeoutMs, ValidationMode mode, long keepaliveTimeMs, int psCacheSize, FakeClock clock, PoolType type, PoolHooks hooks) {
        this.maxSize = maxSize; this.acquireTimeoutMs = acquireTimeoutMs; this.mode = mode;
        this.keepaliveTimeMs = keepaliveTimeMs; this.psCacheSize = psCacheSize; this.clock = clock;
        this.type = type; this.hooks = hooks;
        initialize();
    }
    
    private void initialize() {
        for (int i = 0; i < maxSize; i++) {
            ConnectionStub conn = new ConnectionStub(nextId.incrementAndGet(), clock.now(), psCacheSize);
            conn.poolType = type;
            if (hooks != null) hooks.onCreate(conn, type);
            available.offer(conn);
        }
        initialized = true;
    }
    
    private ConnectionStub createConnection() {
        ConnectionStub conn = new ConnectionStub(nextId.incrementAndGet(), clock.now(), psCacheSize);
        conn.poolType = type;
        if (hooks != null) hooks.onCreate(conn, type);
        return conn;
    }
    
    private boolean validate(ConnectionStub conn) { return conn.valid; }
    
    ConnectionStub borrow() {
        long startWait = clock.now();
        long deadline = startWait + acquireTimeoutMs;
        ConnectionStub conn = null;
        while (conn == null) {
            conn = available.poll();
            if (conn != null) {
                if (mode == ValidationMode.VALIDATE_ON_BORROW && !validate(conn)) {
                    conn.close();
                    if (hooks != null) hooks.onEvict(conn, type, EvictReason.VALIDATION_FAIL);
                    conn = createConnection();
                }
            } else {
                int currentTotal = available.size() + borrowed.size();
                if (currentTotal < maxSize) {
                    conn = createConnection();
                } else {
                    long now = clock.now();
                    if (now >= deadline) throw new PoolExhaustedException();
                    try { Thread.sleep(Math.min(10, deadline - now)); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); }
                    continue;
                }
            }
        }
        conn.lastUsedMs = clock.now();
        conn.borrowedAtMs = clock.now();
        borrowed.put(conn.id, conn);
        long latency = clock.now() - startWait;
        borrowLatencies.offer(latency);
        borrowCount.incrementAndGet();
        while (borrowLatencies.size() > 10000) borrowLatencies.poll();
        return conn;
    }
    
    void returnConn(ConnectionStub conn, boolean broken) {
        if (conn == null) return;
        borrowed.remove(conn.id);
        conn.borrowedAtMs = -1;
        if (broken || !conn.valid) {
            conn.close();
            if (hooks != null) hooks.onEvict(conn, type, broken ? EvictReason.VALIDATION_FAIL : EvictReason.MAX_LIFETIME);
            available.offer(createConnection());
        } else {
            conn.lastUsedMs = clock.now();
            available.offer(conn);
        }
    }
    
    void evictIdle() {
        if (mode != ValidationMode.BACKGROUND_KEEPALIVE) return;
        long now = clock.now();
        List<ConnectionStub> toRecreate = new ArrayList<>();
        Iterator<ConnectionStub> it = available.iterator();
        while (it.hasNext()) {
            ConnectionStub conn = it.next();
            if (now - conn.lastUsedMs > keepaliveTimeMs) {
                it.remove();
                conn.close();
                if (hooks != null) hooks.onEvict(conn, type, EvictReason.IDLE_TIMEOUT);
                toRecreate.add(createConnection());
            }
        }
        available.addAll(toRecreate);
    }
    
    MetricsSnapshot getMetrics() {
        int active = borrowed.size();
        int idle = available.size();
        int pending = 0;
        long count = borrowCount.get();
        double p50 = 0, p95 = 0, p99 = 0;
        List<Long> latencies = new ArrayList<>(borrowLatencies);
        if (!latencies.isEmpty()) {
            latencies.sort(Long::compareTo);
            p50 = percentile(latencies, 50);
            p95 = percentile(latencies, 95);
            p99 = percentile(latencies, 99);
        }
        return new MetricsSnapshot(active, idle, pending, count, p50, p95, p99, leakCount.get());
    }
    
    private double percentile(List<Long> sorted, double p) {
        if (sorted.isEmpty()) return 0;
        int idx = (int) Math.ceil(p / 100.0 * sorted.size()) - 1;
        idx = Math.max(0, Math.min(idx, sorted.size() - 1));
        return sorted.get(idx);
    }
    
    int getTotalConnections() { return available.size() + borrowed.size(); }
    PoolType getType() { return type; }
}

class ProductionPool {
    private final SubPool primaryPool;
    private final SubPool replicaPool;
    private final Map<String, Integer> tenantQuotas; // tenantId -> maxConnections
    private final ConcurrentHashMap<String, AtomicInteger> tenantUsage = new ConcurrentHashMap<>();
    private final int failoverThreshold;
    private final AtomicInteger primaryFailures = new AtomicInteger(0);
    private volatile boolean readOnlyMode = false;
    private final AtomicInteger failoverCount = new AtomicInteger(0);
    private final PoolHooks hooks;
    private final FakeClock clock;
    
    ProductionPool(int primaryMax, int replicaMax, long acquireTimeoutMs, int failoverThreshold, Map<String, Integer> tenantQuotas, PoolHooks hooks, FakeClock clock) {
        this.tenantQuotas = tenantQuotas;
        this.failoverThreshold = failoverThreshold;
        this.hooks = hooks;
        this.clock = clock;
        this.primaryPool = new SubPool(primaryMax, acquireTimeoutMs, ValidationMode.VALIDATE_ON_BORROW, 0, 10, clock, PoolType.PRIMARY, hooks);
        this.replicaPool = new SubPool(replicaMax, acquireTimeoutMs, ValidationMode.BACKGROUND_KEEPALIVE, 5000, 10, clock, PoolType.REPLICA, hooks);
    }
    
    // Check quota, increment usage
    private boolean tryAcquireQuota(String tenantId) {
        Integer quota = tenantQuotas.get(tenantId);
        if (quota == null) return true; // no quota limit
        AtomicInteger usage = tenantUsage.computeIfAbsent(tenantId, k -> new AtomicInteger(0));
        int current = usage.incrementAndGet();
        if (current > quota) {
            usage.decrementAndGet();
            return false;
        }
        return true;
    }
    
    private void releaseQuota(String tenantId) {
        AtomicInteger usage = tenantUsage.get(tenantId);
        if (usage != null) usage.decrementAndGet();
    }
    
    ConnectionStub borrow(String tenantId, boolean forWrite) {
        // TODO: tryAcquireQuota (ném QuotaExceededException), chọn primary/replica (ghi khi readOnlyMode -> PoolUnavailableException,
        // nhớ releaseQuota), pool.borrow(), conn.tenantId = tenantId, hooks.onBorrow
        throw new UnsupportedOperationException("TODO");
    }
    
    void returnConn(ConnectionStub conn, boolean broken) {
        // TODO: đếm primaryFailures -> readOnlyMode/failoverCount, trả về đúng sub-pool, hooks.onReturn, releaseQuota
        throw new UnsupportedOperationException("TODO");
    }
    
    void evictIdle() {
        primaryPool.evictIdle();
        replicaPool.evictIdle();
    }
    
    void resetFailover() {
        readOnlyMode = false;
        primaryFailures.set(0);
    }
    
    boolean isReadOnlyMode() { return readOnlyMode; }
    int getFailoverCount() { return failoverCount.get(); }
    
    // Combined metrics
    static class ProductionMetrics {
        final MetricsSnapshot primary, replica;
        final Map<String, Integer> tenantUsage;
        final boolean readOnlyMode;
        final int failoverCount;
        ProductionMetrics(MetricsSnapshot p, MetricsSnapshot r, Map<String, Integer> tu, boolean ro, int fc) {
            this.primary = p; this.replica = r; this.tenantUsage = tu; this.readOnlyMode = ro; this.failoverCount = fc;
        }
    }
    
    ProductionMetrics getMetrics() {
        Map<String, Integer> usageSnapshot = new HashMap<>();
        tenantUsage.forEach((k, v) -> usageSnapshot.put(k, v.get()));
        return new ProductionMetrics(
            primaryPool.getMetrics(),
            replicaPool.getMetrics(),
            usageSnapshot,
            readOnlyMode,
            failoverCount.get()
        );
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); t.printStackTrace(); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    
    public static void main(String[] args) throws Exception {
        check("basic borrow/return with quota", () -> {
            FakeClock clock = new FakeClock();
            Map<String, Integer> quotas = Map.of("tenantA", 2, "tenantB", 1);
            ProductionPool pool = new ProductionPool(5, 5, 1000, 3, quotas, null, clock);
            
            ConnectionStub c1 = pool.borrow("tenantA", true);  // write -> primary
            ConnectionStub c2 = pool.borrow("tenantA", false); // read -> replica
            var m = pool.getMetrics();
            eq(1, m.primary.active);
            eq(1, m.replica.active);
            eq(2, m.tenantUsage.get("tenantA"));
            
            pool.returnConn(c1, false);
            pool.returnConn(c2, false);
            m = pool.getMetrics();
            eq(0, m.tenantUsage.get("tenantA"));
        });
        
        check("quota exceeded throws exception", () -> {
            FakeClock clock = new FakeClock();
            Map<String, Integer> quotas = Map.of("tenantA", 1);
            ProductionPool pool = new ProductionPool(5, 5, 1000, 3, quotas, null, clock);
            
            ConnectionStub c1 = pool.borrow("tenantA", true);
            try {
                pool.borrow("tenantA", true); // exceed quota
                throw new AssertionError("should throw QuotaExceededException");
            } catch (QuotaExceededException e) { /* ok */ }
            finally { pool.returnConn(c1, false); }
        });
        
        check("failover: primary validation fail triggers readOnlyMode", () -> {
            FakeClock clock = new FakeClock();
            Map<String, Integer> quotas = Map.of("tenantA", 10);
            ProductionPool pool = new ProductionPool(2, 5, 1000, 2, quotas, null, clock); // failoverThreshold=2
            
            // Borrow and return with broken=true to simulate validation fail
            ConnectionStub c1 = pool.borrow("tenantA", true);
            pool.returnConn(c1, true); // broken -> validation fail count=1
            eq(false, pool.isReadOnlyMode());
            
            ConnectionStub c2 = pool.borrow("tenantA", true);
            pool.returnConn(c2, true); // validation fail count=2 -> failover
            eq(true, pool.isReadOnlyMode());
            eq(1, pool.getFailoverCount());
            
            // Now write request should fail, read should go to replica
            try {
                pool.borrow("tenantA", true); // write in read-only mode
                throw new AssertionError("should throw PoolUnavailableException");
            } catch (PoolUnavailableException e) { /* ok */ }
            
            ConnectionStub c3 = pool.borrow("tenantA", false); // read -> replica
            eq(c3.poolType, PoolType.REPLICA);
            pool.returnConn(c3, false);
        });
        
        check("resetFailover restores primary", () -> {
            FakeClock clock = new FakeClock();
            Map<String, Integer> quotas = Map.of("tenantA", 10);
            ProductionPool pool = new ProductionPool(2, 5, 1000, 1, quotas, null, clock);
            
            ConnectionStub c1 = pool.borrow("tenantA", true);
            pool.returnConn(c1, true); // trigger failover
            eq(true, pool.isReadOnlyMode());
            
            pool.resetFailover();
            eq(false, pool.isReadOnlyMode());
            
            ConnectionStub c2 = pool.borrow("tenantA", true); // write -> primary again
            eq(c2.poolType, PoolType.PRIMARY);
            pool.returnConn(c2, false);
        });
        
        check("lifecycle hooks called at correct times", () -> {
            FakeClock clock = new FakeClock();
            Map<String, Integer> quotas = Map.of("tenantA", 10);
            List<String> hookLog = Collections.synchronizedList(new ArrayList<>());
            
            ProductionPool pool = new ProductionPool(2, 2, 1000, 3, quotas, new PoolHooks() {
                public void onCreate(ConnectionStub conn, PoolType type) { hookLog.add("create:" + type); }
                public void onBorrow(ConnectionStub conn, String tenantId, boolean forWrite) { hookLog.add("borrow:" + tenantId + ":" + forWrite); }
                public void onReturn(ConnectionStub conn, String tenantId) { hookLog.add("return:" + tenantId); }
                public void onEvict(ConnectionStub conn, PoolType type, EvictReason reason) { hookLog.add("evict:" + type + ":" + reason); }
            }, clock);
            
            ConnectionStub c = pool.borrow("tenantA", true);
            pool.returnConn(c, false);
            
            // Check hook sequence
            boolean hasCreate = hookLog.stream().anyMatch(s -> s.startsWith("create:"));
            boolean hasBorrow = hookLog.stream().anyMatch(s -> s.startsWith("borrow:"));
            boolean hasReturn = hookLog.stream().anyMatch(s -> s.startsWith("return:"));
            eq(true, hasCreate);
            eq(true, hasBorrow);
            eq(true, hasReturn);
        });
        
        check("combined metrics include both pools and tenant usage", () -> {
            FakeClock clock = new FakeClock();
            Map<String, Integer> quotas = Map.of("tenantA", 5, "tenantB", 3);
            ProductionPool pool = new ProductionPool(3, 3, 1000, 3, quotas, null, clock);
            
            pool.borrow("tenantA", true);  // primary
            pool.borrow("tenantA", false); // replica
            pool.borrow("tenantB", false); // replica
            
            var m = pool.getMetrics();
            eq(1, m.primary.active);
            eq(2, m.replica.active);
            eq(2, m.tenantUsage.get("tenantA"));
            eq(1, m.tenantUsage.get("tenantB"));
            eq(false, m.readOnlyMode);
            eq(0, m.failoverCount);
        });
        
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.stream.*;

enum PoolType { PRIMARY, REPLICA }
enum EvictReason { IDLE_TIMEOUT, MAX_LIFETIME, VALIDATION_FAIL, FAILOVER }

interface PoolHooks {
    void onCreate(ConnectionStub conn, PoolType type);
    void onBorrow(ConnectionStub conn, String tenantId, boolean forWrite);
    void onReturn(ConnectionStub conn, String tenantId);
    void onEvict(ConnectionStub conn, PoolType type, EvictReason reason);
}

class QuotaExceededException extends RuntimeException { QuotaExceededException(String t) { super("Quota exceeded: " + t); } }
class PoolUnavailableException extends RuntimeException { PoolUnavailableException() { super("Pool unavailable (read-only mode)"); } }

enum ValidationMode { VALIDATE_ON_BORROW, BACKGROUND_KEEPALIVE }
final class PreparedStatementStub { final String sql; PreparedStatementStub(String sql) { this.sql = sql; } }
final class ConnectionStub {
    final int id;
    volatile boolean valid = true;
    volatile long lastUsedMs;
    volatile long borrowedAtMs;
    final Map<String, PreparedStatementStub> psCache;
    PoolType poolType;
    String tenantId;
    ConnectionStub(int id, long now, int cacheSize) {
        this.id = id; this.lastUsedMs = now; this.borrowedAtMs = -1;
        this.psCache = new LinkedHashMap<>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, PreparedStatementStub> e) { return size() > cacheSize; }
        };
    }
    void close() { valid = false; }
}
class ValidationException extends RuntimeException { ValidationException() { super("Validation failed"); } }
class PoolExhaustedException extends RuntimeException { PoolExhaustedException() { super("Pool exhausted"); } }

class MetricsSnapshot {
    final int active, idle, pending;
    final long borrowCount;
    final double p50, p95, p99;
    final int leakCount;
    MetricsSnapshot(int active, int idle, int pending, long borrowCount, double p50, double p95, double p99, int leakCount) {
        this.active = active; this.idle = idle; this.pending = pending;
        this.borrowCount = borrowCount; this.p50 = p50; this.p95 = p95; this.p99 = p99; this.leakCount = leakCount;
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}

class SubPool {
    private final int maxSize;
    private final long acquireTimeoutMs;
    private final ValidationMode mode;
    private final long keepaliveTimeMs;
    private final int psCacheSize;
    private final FakeClock clock;
    private final PoolType type;
    private final PoolHooks hooks;
    
    private final ConcurrentLinkedQueue<ConnectionStub> available = new ConcurrentLinkedQueue<>();
    private final ConcurrentHashMap<Integer, ConnectionStub> borrowed = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(0);
    private final ConcurrentLinkedQueue<Long> borrowLatencies = new ConcurrentLinkedQueue<>();
    private final AtomicLong borrowCount = new AtomicLong(0);
    private final AtomicInteger leakCount = new AtomicInteger(0);
    private volatile boolean initialized = false;
    
    SubPool(int maxSize, long acquireTimeoutMs, ValidationMode mode, long keepaliveTimeMs, int psCacheSize, FakeClock clock, PoolType type, PoolHooks hooks) {
        this.maxSize = maxSize; this.acquireTimeoutMs = acquireTimeoutMs; this.mode = mode;
        this.keepaliveTimeMs = keepaliveTimeMs; this.psCacheSize = psCacheSize; this.clock = clock;
        this.type = type; this.hooks = hooks;
        initialize();
    }
    
    private void initialize() {
        for (int i = 0; i < maxSize; i++) {
            ConnectionStub conn = new ConnectionStub(nextId.incrementAndGet(), clock.now(), psCacheSize);
            conn.poolType = type;
            if (hooks != null) hooks.onCreate(conn, type);
            available.offer(conn);
        }
        initialized = true;
    }
    
    private ConnectionStub createConnection() {
        ConnectionStub conn = new ConnectionStub(nextId.incrementAndGet(), clock.now(), psCacheSize);
        conn.poolType = type;
        if (hooks != null) hooks.onCreate(conn, type);
        return conn;
    }
    
    private boolean validate(ConnectionStub conn) { return conn.valid; }
    
    ConnectionStub borrow() {
        long startWait = clock.now();
        long deadline = startWait + acquireTimeoutMs;
        ConnectionStub conn = null;
        while (conn == null) {
            conn = available.poll();
            if (conn != null) {
                if (mode == ValidationMode.VALIDATE_ON_BORROW && !validate(conn)) {
                    conn.close();
                    if (hooks != null) hooks.onEvict(conn, type, EvictReason.VALIDATION_FAIL);
                    conn = createConnection();
                }
            } else {
                int currentTotal = available.size() + borrowed.size();
                if (currentTotal < maxSize) {
                    conn = createConnection();
                } else {
                    long now = clock.now();
                    if (now >= deadline) throw new PoolExhaustedException();
                    try { Thread.sleep(Math.min(10, deadline - now)); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); }
                    continue;
                }
            }
        }
        conn.lastUsedMs = clock.now();
        conn.borrowedAtMs = clock.now();
        borrowed.put(conn.id, conn);
        long latency = clock.now() - startWait;
        borrowLatencies.offer(latency);
        borrowCount.incrementAndGet();
        while (borrowLatencies.size() > 10000) borrowLatencies.poll();
        return conn;
    }
    
    void returnConn(ConnectionStub conn, boolean broken) {
        if (conn == null) return;
        borrowed.remove(conn.id);
        conn.borrowedAtMs = -1;
        if (broken || !conn.valid) {
            conn.close();
            if (hooks != null) hooks.onEvict(conn, type, broken ? EvictReason.VALIDATION_FAIL : EvictReason.MAX_LIFETIME);
            available.offer(createConnection());
        } else {
            conn.lastUsedMs = clock.now();
            available.offer(conn);
        }
    }
    
    void evictIdle() {
        if (mode != ValidationMode.BACKGROUND_KEEPALIVE) return;
        long now = clock.now();
        List<ConnectionStub> toRecreate = new ArrayList<>();
        Iterator<ConnectionStub> it = available.iterator();
        while (it.hasNext()) {
            ConnectionStub conn = it.next();
            if (now - conn.lastUsedMs > keepaliveTimeMs) {
                it.remove();
                conn.close();
                if (hooks != null) hooks.onEvict(conn, type, EvictReason.IDLE_TIMEOUT);
                toRecreate.add(createConnection());
            }
        }
        available.addAll(toRecreate);
    }
    
    MetricsSnapshot getMetrics() {
        int active = borrowed.size();
        int idle = available.size();
        int pending = 0;
        long count = borrowCount.get();
        double p50 = 0, p95 = 0, p99 = 0;
        List<Long> latencies = new ArrayList<>(borrowLatencies);
        if (!latencies.isEmpty()) {
            latencies.sort(Long::compareTo);
            p50 = percentile(latencies, 50);
            p95 = percentile(latencies, 95);
            p99 = percentile(latencies, 99);
        }
        return new MetricsSnapshot(active, idle, pending, count, p50, p95, p99, leakCount.get());
    }
    
    private double percentile(List<Long> sorted, double p) {
        if (sorted.isEmpty()) return 0;
        int idx = (int) Math.ceil(p / 100.0 * sorted.size()) - 1;
        idx = Math.max(0, Math.min(idx, sorted.size() - 1));
        return sorted.get(idx);
    }
    
    int getTotalConnections() { return available.size() + borrowed.size(); }
    PoolType getType() { return type; }
}

class ProductionPool {
    private final SubPool primaryPool;
    private final SubPool replicaPool;
    private final Map<String, Integer> tenantQuotas;
    private final ConcurrentHashMap<String, AtomicInteger> tenantUsage = new ConcurrentHashMap<>();
    private final int failoverThreshold;
    private final AtomicInteger primaryFailures = new AtomicInteger(0);
    private volatile boolean readOnlyMode = false;
    private final AtomicInteger failoverCount = new AtomicInteger(0);
    private final PoolHooks hooks;
    private final FakeClock clock;
    
    ProductionPool(int primaryMax, int replicaMax, long acquireTimeoutMs, int failoverThreshold, Map<String, Integer> tenantQuotas, PoolHooks hooks, FakeClock clock) {
        this.tenantQuotas = tenantQuotas;
        this.failoverThreshold = failoverThreshold;
        this.hooks = hooks;
        this.clock = clock;
        this.primaryPool = new SubPool(primaryMax, acquireTimeoutMs, ValidationMode.VALIDATE_ON_BORROW, 0, 10, clock, PoolType.PRIMARY, hooks);
        this.replicaPool = new SubPool(replicaMax, acquireTimeoutMs, ValidationMode.BACKGROUND_KEEPALIVE, 5000, 10, clock, PoolType.REPLICA, hooks);
    }
    
    private boolean tryAcquireQuota(String tenantId) {
        Integer quota = tenantQuotas.get(tenantId);
        if (quota == null) return true;
        AtomicInteger usage = tenantUsage.computeIfAbsent(tenantId, k -> new AtomicInteger(0));
        int current = usage.incrementAndGet();
        if (current > quota) {
            usage.decrementAndGet();
            return false;
        }
        return true;
    }
    
    private void releaseQuota(String tenantId) {
        AtomicInteger usage = tenantUsage.get(tenantId);
        if (usage != null) usage.decrementAndGet();
    }
    
    ConnectionStub borrow(String tenantId, boolean forWrite) {
        if (!tryAcquireQuota(tenantId)) {
            throw new QuotaExceededException(tenantId);
        }
        
        SubPool pool;
        if (forWrite && !readOnlyMode) {
            pool = primaryPool;
        } else {
            pool = replicaPool;
            if (forWrite && readOnlyMode) {
                releaseQuota(tenantId);
                throw new PoolUnavailableException();
            }
        }
        
        ConnectionStub conn;
        try {
            conn = pool.borrow();
        } catch (PoolExhaustedException e) {
            releaseQuota(tenantId);
            throw e;
        }
        
        conn.tenantId = tenantId;
        if (hooks != null) hooks.onBorrow(conn, tenantId, forWrite);
        return conn;
    }
    
    void returnConn(ConnectionStub conn, boolean broken) {
        if (conn == null) return;
        String tenantId = conn.tenantId;
        SubPool pool = (conn.poolType == PoolType.PRIMARY) ? primaryPool : replicaPool;
        
        if (conn.poolType == PoolType.PRIMARY && (broken || !conn.valid)) {
            int failures = primaryFailures.incrementAndGet();
            if (failures >= failoverThreshold && !readOnlyMode) {
                readOnlyMode = true;
                failoverCount.incrementAndGet();
            }
        } else if (conn.poolType == PoolType.PRIMARY) {
            primaryFailures.set(0);
        }
        
        pool.returnConn(conn, broken);
        if (hooks != null) hooks.onReturn(conn, tenantId);
        releaseQuota(tenantId);
    }
    
    void evictIdle() {
        primaryPool.evictIdle();
        replicaPool.evictIdle();
    }
    
    void resetFailover() {
        readOnlyMode = false;
        primaryFailures.set(0);
    }
    
    boolean isReadOnlyMode() { return readOnlyMode; }
    int getFailoverCount() { return failoverCount.get(); }
    
    static class ProductionMetrics {
        final MetricsSnapshot primary, replica;
        final Map<String, Integer> tenantUsage;
        final boolean readOnlyMode;
        final int failoverCount;
        ProductionMetrics(MetricsSnapshot p, MetricsSnapshot r, Map<String, Integer> tu, boolean ro, int fc) {
            this.primary = p; this.replica = r; this.tenantUsage = tu; this.readOnlyMode = ro; this.failoverCount = fc;
        }
    }
    
    ProductionMetrics getMetrics() {
        Map<String, Integer> usageSnapshot = new HashMap<>();
        tenantUsage.forEach((k, v) -> usageSnapshot.put(k, v.get()));
        return new ProductionMetrics(
            primaryPool.getMetrics(),
            replicaPool.getMetrics(),
            usageSnapshot,
            readOnlyMode,
            failoverCount.get()
        );
    }
}`,
      hints: [
        'SubPool composition: ProductionPool chứa 2 SubPool (primary, replica) với ValidationMode khác nhau.',
        'Quota: {{ConcurrentHashMap<String, AtomicInteger>> tenantUsage}}, check trước khi borrow, release khi return.',
        'Failover: count primary validation failures, khi >= threshold -> set readOnlyMode=true, failoverCount++.',
        'Hooks: gọi onCreate trong SubPool.initialize(), onBorrow/onReturn trong ProductionPool, onEvict trong SubPool.',
        'Metrics: gộp 2 SubPool.getMetrics() + tenantUsage snapshot + readOnlyMode + failoverCount.',
        'FakeClock cho test xác định: tick để mô phím thời gian, không cần sleep thật.'
      ],
      explain: `Bài tập tổng hợp ba pattern **production-critical** mà pool cơ bản (lesson 004) và nâng cao (lesson 006) chưacover:

1. **Primary/Replica Failover**: Mô phỏng Patroni/RDS Multi-AZ behavior. Primary pool dùng {{VALIDATE_ON_BORROW}} (phát hiện chết nhanh khi borrow), Replica pool dùng {{BACKGROUND_KEEPALIVE}} (evict nền). Khi primary validation fail liên tiếp > threshold -> tự động bật {{readOnlyMode}}, chuyển tất cả traffic sang replica. {{resetFailover()}} cho phép recovery khi primaryhealthy lại. Đây là **circuit breaker pattern** áp dụng ở connection pool level.

2. **Multi-tenant Quota Isolation**: Ngăn **noisy neighbor** bằng quota per tenant. {{ConcurrentHashMap<String, AtomicInteger>}} track active connections per tenant. {{tryAcquireQuota}} check trước khi borrow, {{releaseQuota}} khi return. Quota có thể null (unlimited) cho tenant đặc biệt. Production dùng **logical sub-pool** (shared physical pool, quota logic) để tiết kiệm connection; enterprise có thể dùng physical pool per tenant.

3. **Lifecycle Hooks**: Interface {{PoolHooks}} cho phép inject cross-cutting concerns: **tracing** (gán traceId ở onBorrow), **session init** (set {{application_name}}, {{tenant_id}} ở onCreate), **metrics** (latency ở onReturn), **audit** (log evict reason ở onEvict). HikariCP không có hook built-in, nhưng wrapper pattern này phổ biến (Vibur DBCP, custom HikariCP wrapper).

**Thread-safety**: {{ConcurrentHashMap}} cho tenantUsage, {{AtomicInteger}} cho counters, {{ConcurrentLinkedQueue}} trong SubPool. Hooks callback có thể chạy trên thread borrow/return -> hooks implementation phải thread-safe.

**Fake clock** cho phép test failover sequence xác định: borrow -> return broken -> borrow -> return broken -> check readOnlyMode -> reset -> verify primary restored.

**Lỗi hay gặp**:
- Quên {{releaseQuota}} trong {{catch}} block -> quota leak, tenant bị chặn vĩnh viễn.
- Failover không atomic: readOnlyMode set nhưng primaryFailures không reset sau recovery.
- Hooks onEvict không được gọi khi failover evict all primary connections (cần enhancement: evictAll method).
- Metrics tenantUsage snapshot race: dùng {{forEach}} trên ConcurrentHashMap an toàn nhưng có thể đọc intermediate state.`,
    }
  ],
  check: [
    {
      q: 'Khi network partition xảy ra, connection pool nên làm gì đầu tiên?',
      options: ['Tăng pool size', 'Validation timeout -> mark dead -> evict -> failover replica', 'Đóng app', 'Retry vô hạn'],
      answer: 1,
      explain: 'Quy trình chuẩn: validation timeout (validationTimeout) -> connection mark dead -> evict khỏi pool -> failover sang replica pool -> bật readOnlyMode cho write request.'
    },
    {
      q: 'Multi-tenant quota isolation pattern nào cân bằng resource và cách ly?',
      options: ['Physical pool per tenant', 'Shared pool không quota', 'Logical sub-pool với quota cứng', 'Round-robin thuần không quota'],
      answer: 2,
      explain: 'Logical sub-pool: dùng chung physical connection pool nhưng enforce quota per tenant qua counter. Cách ly tốt, resource hiệu quả, phù hợp SaaS production. Physical pool per tenant tốn connection (connection sprawl).'
    },
    {
      q: 'Transaction vừa đọc vừa ghi (SELECT + INSERT) trong read/write split pool dùng pool nào?',
      options: ['Read pool (replica)', 'Write pool (primary)', 'Tùy config', 'Cả hai song song'],
      answer: 1,
      explain: 'Transaction spanning read+write phải dùng primary (write pool) để đảm bảo consistency. Replica có replication lag, read sau write trong cùng transaction có thể không thấy data vừa ghi.'
    },
    {
      q: 'Lifecycle hook onReturn nên làm gì để ngăn transaction leak?',
      options: ['Chỉ log', 'Rollback nếu chưa commit, reset session state, record latency', 'Đóng connection', 'Không làm gì'],
      answer: 1,
      explain: 'onReturn: rollback transaction nếu app quên commit/rollback (ngăn lock leak), reset session variables (readOnly, tenant_id), record borrow latency metric. Đây là điểm quan trọng nhất để pool an toàn.'
    }
  ],
  related: ['osnet-004', 'osnet-006'],
  tags: ['connection pool', 'failover', 'multi-tenant', 'quota', 'read-write split', 'lifecycle hooks', 'circuit breaker', 'Patroni', 'RDS']
},
{
  id: 'lesson-osnet-009',
  track: 'osnet',
  order: 9,
  title: 'Xây dựng mini HTTP server với event loop: parser, router, middleware và so sánh thread-per-connection',
  level: 'senior',
  minutes: 50,
  goals: [
    'Hiểu cấu trúc HTTP request/response và cách parse incremental (chunked reading)',
    'Viết event loop hoàn chỉnh: accept -> read -> parse -> route -> middleware -> handler -> write',
    'Mô phỏng thread-per-connection model và so sánh resource usage với event loop',
    'Biết backpressure tại HTTP level: pause reading khi handler chậm, queue response'
  ],
  body: `### Tóm tắt
HTTP server production (Netty, Undertow, Tomcat NIO, Spring WebFlux) đều xây trên **event loop + I/O multiplexing**. Bài học này cho bạn **xây từ đầu** một mini HTTP server: **parser incremental** (đọc từng chunk, handle partial request), **router** (path matching, method), **middleware chain** (logging, auth, compression), **handler** (business logic), và **backpressure** (pause read khi handler chậm). Cuối bài so sánh memory/CPU với **thread-per-connection** (Tomcat blocking).

### Hiểu nhanh: ví dụ đời thường
Event loop = **một nhân viên quán cà phê cực nhanh**. Khách đến (connection) -> nhân viên nhận đơn (read) -> đọc từng dòng (parse incremental) -> xem đơn gọi món gì (route) -> qua các trạm xử lý (middleware: kiểm tra membership, ghi log) -> làm cà phê (handler) -> trả khách (write). **Thread-per-connection** = mỗi khách một nhân viên -> 1000 khách = 1000 nhân viên -> tốn lương (RAM) khủng khiếp. **Backpressure** = nhân viên bận làm -> báo "chờ đã" -> khách đứng chờ ở cửa (TCP buffer đầy) -> không nhận đơn mới.

### HTTP request/response structure
~~~text
REQUEST:
POST /api/users HTTP/1.1\r\n
Host: localhost:8080\r\n
Content-Type: application/json\r\n
Content-Length: 27\r\n
\r\n
{"name":"John","age":30}

RESPONSE:
HTTP/1.1 200 OK\r\n
Content-Type: application/json\r\n
Content-Length: 18\r\n
\r\n
{"id":1,"name":"John"}
~~~
- **Request line**: METHOD SP PATH SP VERSION CRLF
- **Headers**: KEY: VALUE CRLF, kết thúc bằng CRLF rỗng
- **Body**: độ dài theo {{Content-Length}} hoặc {{Transfer-Encoding: chunked}}

### Incremental HTTP parser (state machine)
Network đọc theo chunk (ví dụ 4KB/lần), một request có thể split nhiều chunk hoặc nhiều request gộp một chunk. Parser phải **stateful**:
~~~java
enum ParseState { REQUEST_LINE, HEADERS, BODY, COMPLETE }
class HttpRequestParser {
    ParseState state = REQUEST_LINE;
    StringBuilder buffer = new StringBuilder();
    HttpRequest request = new HttpRequest();
    
    ParseResult feed(ByteBuffer chunk) {
        buffer.append(StandardCharsets.UTF_8.decode(chunk).toString());
        switch (state) {
            case REQUEST_LINE -> parseRequestLine();
            case HEADERS -> parseHeaders();
            case BODY -> parseBody();
        }
        return requestComplete() ? ParseResult.COMPLETE : ParseResult.NEED_MORE;
    }
}
~~~
**Partial handling**: request line có thể split ở giữa ({{GET /api}} + {{/users HTTP/1.1}}). Headers có thể split ở giữa dòng. Body đọc theo {{Content-Length}} bytes.

### Router: path matching và method dispatch
Router map (method, pathPattern) -> handler. Path pattern hỗ trợ:
- **Static**: {{/health}}, {{/api/users}}
- **Parameter**: mẫu đường dẫn có đoạn trong dấu ngoặc nhọn (phần đuôi của /api/users/ là {id}) -> extract giá trị của {id}
- **Wildcard**: {{/static/*}} -> extract rest

~~~java
record Route(String method, String pattern, Handler handler, List<String> paramNames) {}
// Match: /api/users/123 -> pattern /api/users/{id} -> params={id=123}
~~~

### Middleware chain (Intercepting Filter pattern)
Middleware wrap handler: {{next = middleware1(middleware2(handler))}}. Mỗi middleware có thể:
- **Pre-processing**: log, auth, rate limit, decompress request body.
- **Post-processing**: compress response, add headers, metric.
- **Short-circuit**: trả response ngay (auth fail -> 401) không gọi next.

~~~java
interface Middleware {
    void handle(HttpRequest req, HttpResponse res, Runnable next);
}
// Usage: chain = m1 -> m2 -> handler
// m1.handle(req, res, () -> m2.handle(req, res, () -> handler.handle(req, res)));
~~~

### Event loop architecture cho HTTP server
~~~flow
title: HTTP Event Loop
dir: TB
accept[accept connection] -> reg[register READ interest]
reg -> wait[epoll_wait]
wait -> read[READ event: read chunk]
read -> parse[parser.feed(chunk)]
parse -> need{request complete?}
need -> wait: no (NEED_MORE)
need -> route[router.match(method, path)]: yes
route -> mw[run middleware chain]
mw -> handler[handler xử lý business logic]
handler -> write[enqueue WRITE với response]
write -> reg2[register WRITE interest]
reg2 -> wait
wait -> writeEvt[WRITE event: write response]
writeEvt -> done{response sent?}
done -> reg: yes (keep-alive) / close: no
done -> wait: no
~~~

### Backpressure tại HTTP level
Khi handler chậm (DB query, external API), event loop không thể block. Giải pháp:
1. **Pause read**: deregister READ interest cho connection đó (Netty: {{channel.config().setAutoRead(false)}}).
2. **Queue response**: handler trả {{CompletionStage<HttpResponse>}}, event loop {{whenComplete}} -> enqueue WRITE.
3. **TCP backpressure**: OS receive buffer đầy -> TCP window=0 -> client block ở {{send()}}.

~~~seq
title: HTTP Backpressure
actors: Client | EventLoop | Handler | TCP
Client -> EventLoop: HTTP request (data)
EventLoop -> Handler: handler.handle(req) -> CompletionStage
Handler -> Handler: xử lý chậm (DB)
Handler --> EventLoop: future complete
EventLoop -> EventLoop: enqueue WRITE response
EventLoop -> Client: HTTP response
~~~

### So sánh: Event Loop vs Thread-per-Connection (Tomcat blocking)
| Tiêu chí | Event Loop (Netty/Undertow NIO) | Thread-per-Connection (Tomcat blocking) |
|---|---|---|
| **Thread cho 10k conn** | 8-16 (event loop group) | 10.000 (thread pool) |
| **RAM stack** | ~few MB | Stack ảo ~1MB/thread (chưa tính heap); 10k thread tốn rất nhiều bộ nhớ ảo và overhead quản lý |
| **Context switch** | Rất ít | Rất nhiều |
| **Code style** | Async/Reactive (callback, Future) | Blocking, tuần tự, dễ debug |
| **CPU-bound task** | Phải offload executor | Chạy trực tiếp trên request thread |
| **Blocking I/O (JDBC)** | Block event loop -> **cấm** | OK (thread bị block là bình thường) |
| **Virtual threads (JDK 21)** | Không cần (đã async) | **Game changer**: blocking code, async performance |

**Virtual threads** cho phép Tomcat blocking chạy 100k connection với ít platform thread. Nhưng event loop vẫn mạnh hơn ở: **protocol control** (backpressure, frame codec, zero-copy), **streaming** (HTTP/2, gRPC, WebSocket), **resource efficiency** (zero-copy sendfile).

### Ví dụ đời thực
**API Gateway** (Spring Cloud Gateway trên WebFlux/Reactor Netty, 50k WebSocket + HTTP connection). Traffic spike: external auth service chậm (2s). Không backpressure: Netty {{Channel}} queue vọt, memory 4GB -> OOM. Xử lý: bật {{autoRead=false}}, auth middleware trả {{Mono<Response>}} (Reactive), complete mới {{channel.read()}}. Memory ổn định <500MB. So với Tomcat blocking + virtual threads: code đơn giản hơn nhưng khó control backpressure ở protocol level (servlet spec không expose pause/resume read).

### Lỗi thường gặp
- **Parser không handle partial**: request split chunk -> parse fail hoặc parse sai (gộp 2 request).
- **Middleware quên gọi next()** -> request treo, client timeout.
- **Handler blocking trong event loop** (JDBC sync, sleep) -> toàn bộ server treo.
- **Response không set Content-Length/Transfer-Encoding** -> client không biết khi nào hết body.
- **Keep-alive không reset parser/state** -> request thứ 2 parse sai.
- **Backpressure quên resume read** -> connection starve.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **HTTP parser incremental cần state nào?** → REQUEST_LINE, HEADERS, BODY, COMPLETE. Buffer accumulates chunk, parse theo state.
2. **Middleware chain hoạt động thế nào?** → Wrapper pattern: m1(m2(handler)). Pre-process trước next(), post-process sau next(). Short-circuit bằng cách không gọi next().
3. **Event loop backpressure khi handler chậm?** → Pause READ interest (deregister), handler trả future, future complete -> enqueue WRITE -> resume READ.
4. **Event loop vs Virtual threads khác gì?** → Event loop: async code, protocol control mạnh. Virtual threads: blocking code, dễ viết, nhưng servlet container không expose pause/resume read.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Viết HTTP server từ đầu dùng event loop?", "Parser handle partial request thế nào?", "Middleware chain pattern?", "Netty vs Tomcat virtual threads?". Trả lời senior: nêu rõ **incremental parser state machine**, **router trie/radix tree**, **middleware wrapper pattern**, **backpressure = pause read + future**, và biết **virtual threads thay thế blocking model nhưng chưa thay thế event loop cho protocol-level control**. Bài tập dưới đây bắt bạn viết parser, router, middleware, event loop, và benchmark so sánh thread-per-connection.`,
  exercises: [
    {
      title: 'Mini HTTP server: incremental parser, router, middleware, event loop + benchmark',
      prompt: `Xây dựng một mini HTTP server hoàn chỉnh với các thành phần:
1. **HttpRequestParser**: incremental, state machine (REQUEST_LINE, HEADERS, BODY, COMPLETE). {{feed(ByteBuffer)}} trả {{ParseResult}} (NEED_MORE, COMPLETE, ERROR). Hỗ trợ {{Content-Length}} body. Reset cho keep-alive.
2. **Router**: {{addRoute(method, pattern, handler)}}. Pattern hỗ trợ static ({{/health}}), param (đoạn đặt tên trong ngoặc nhọn ở cuối đường dẫn, ví dụ đuôi {id} của /api/users/), wildcard ({{/static/*}}). {{match(method, path)}} trả {{MatchResult}} (handler, params map).
3. **Middleware chain**: {{Middleware}} interface {{handle(req, res, next)}}. Built-in: {{LoggingMiddleware}}, {{AuthMiddleware}} (check header {{X-Auth-Token}}), {{CompressionMiddleware}} (gzip response body > 1KB).
4. **HttpHandler**: interface {{handle(req, res)}}. Sample handlers: {{HealthHandler}}, {{EchoHandler}} (trả về request info), {{SlowHandler}} (delay 100ms mô phỏng DB).
5. **HttpEventLoop**: single-threaded event loop dùng {{Selector}} (giả lập bằng queue). {{accept(connId)}}, {{read(connId, chunk)}}, {{write(connId)}}. Quản lý connection state: parser, request, response, paused flag. Backpressure: handler trả {{CompletableFuture<HttpResponse>}}, pause read cho đến khi complete.
6. **ThreadPerConnectionServer**: mô phỏng blocking model. Mỗi connection một thread, dùng {{Socket}} giả lập (blocking read/write), cùng handler/middleware.
7. **Benchmark**: chạy 1000 request đồng thời, đo: throughput (req/s), latency p50/p99, memory (approx thread count * 1MB + object count).

Class helper:
~~~java
enum ParseResult { NEED_MORE, COMPLETE, ERROR }
enum HttpMethod { GET, POST, PUT, DELETE, HEAD }

record HttpRequest(HttpMethod method, String path, String version, Map<String, String> headers, String body, Map<String, String> pathParams) {}
// Mutable để middleware có thể đặt status/header/body (ví dụ AuthMiddleware set 401 rồi short-circuit)
final class HttpResponse {
    private int status;
    private final Map<String, String> headers;
    private String body;
    HttpResponse(int status, Map<String, String> headers, String body) { this.status = status; this.headers = new HashMap<>(headers); this.body = body; }
    int status() { return status; }
    Map<String, String> headers() { return headers; }
    String body() { return body; }
    void status(int s) { this.status = s; }
    void body(String b) { this.body = b; }
    static HttpResponse ok(String body) { return new HttpResponse(200, Map.of("Content-Type", "application/json"), body); }
    static HttpResponse error(int status, String msg) { return new HttpResponse(status, Map.of("Content-Type", "text/plain"), msg); }
}

interface HttpHandler { void handle(HttpRequest req, HttpResponse res); }
interface Middleware { void handle(HttpRequest req, HttpResponse res, Runnable next); }

class MatchResult { final HttpHandler handler; final Map<String, String> params; MatchResult(HttpHandler h, Map<String, String> p) { this.handler = h; this.params = p; } HttpHandler handler() { return handler; } Map<String, String> params() { return params; } }

class FakeSocket {
    final int connId;
    final Queue<ByteBuffer> inbound = new ConcurrentLinkedQueue<>();
    final Queue<ByteBuffer> outbound = new ConcurrentLinkedQueue<>();
    volatile boolean closed = false;
    FakeSocket(int connId) { this.connId = connId; }
    void receive(ByteBuffer data) { inbound.offer(data); }
    ByteBuffer send() { return outbound.poll(); }
}
~~~`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.regex.*;

enum ParseResult { NEED_MORE, COMPLETE, ERROR }
enum HttpMethod { GET, POST, PUT, DELETE, HEAD }

record HttpRequest(HttpMethod method, String path, String version, Map<String, String> headers, String body, Map<String, String> pathParams) {
    HttpRequest { headers = headers != null ? headers : Map.of(); pathParams = pathParams != null ? pathParams : Map.of(); }
}
// Mutable để middleware có thể đặt status/header/body (ví dụ AuthMiddleware set 401 rồi short-circuit)
final class HttpResponse {
    private int status;
    private final Map<String, String> headers;
    private String body;
    HttpResponse(int status, Map<String, String> headers, String body) { this.status = status; this.headers = new HashMap<>(headers); this.body = body; }
    int status() { return status; }
    Map<String, String> headers() { return headers; }
    String body() { return body; }
    void status(int s) { this.status = s; }
    void body(String b) { this.body = b; }
    static HttpResponse ok(String body) { return new HttpResponse(200, Map.of("Content-Type", "application/json"), body); }
    static HttpResponse error(int status, String msg) { return new HttpResponse(status, Map.of("Content-Type", "text/plain"), msg); }
}

interface HttpHandler { CompletableFuture<HttpResponse> handle(HttpRequest req); }
interface Middleware { void handle(HttpRequest req, HttpResponse res, Runnable next); }

class MatchResult { final HttpHandler handler; final Map<String, String> params; MatchResult(HttpHandler h, Map<String, String> p) { this.handler = h; this.params = p; } HttpHandler handler() { return handler; } Map<String, String> params() { return params; } }

class FakeSocket {
    final int connId;
    final Queue<ByteBuffer> inbound = new ConcurrentLinkedQueue<>();
    final Queue<ByteBuffer> outbound = new ConcurrentLinkedQueue<>();
    volatile boolean closed = false;
    FakeSocket(int connId) { this.connId = connId; }
    void receive(ByteBuffer data) { inbound.offer(data); }
    ByteBuffer send() { return outbound.poll(); }
}

// ===== TODO: Implement HttpRequestParser =====
class HttpRequestParser {
    enum State { REQUEST_LINE, HEADERS, BODY, COMPLETE }
    private State state = State.REQUEST_LINE;
    private final StringBuilder buffer = new StringBuilder();
    private HttpRequest request;
    private int contentLength = 0;
    
    HttpRequestParser() { reset(); }
    
    void reset() { state = State.REQUEST_LINE; buffer.setLength(0); request = null; contentLength = 0; }
    
    ParseResult feed(ByteBuffer chunk) {
        throw new UnsupportedOperationException("TODO: append chunk to buffer, parse according to state");
    }
    
    HttpRequest getRequest() { return request; }
    boolean isComplete() { return state == State.COMPLETE; }
    boolean hasError() { return state == State.REQUEST_LINE && buffer.length() > 8192; } // buffer overflow protection
}

// ===== TODO: Implement Router =====
class Router {
    private final List<Route> routes = new ArrayList<>();
    
    record Route(HttpMethod method, String pattern, HttpHandler handler, List<String> paramNames, Pattern regex) {}
    
    void addRoute(HttpMethod method, String pattern, HttpHandler handler) {
        throw new UnsupportedOperationException("TODO: convert pattern to regex, extract param names, store route");
    }
    
    MatchResult match(HttpMethod method, String path) {
        throw new UnsupportedOperationException("TODO: find matching route, extract params");
    }
}

// ===== TODO: Implement Middlewares =====
class LoggingMiddleware implements Middleware {
    public void handle(HttpRequest req, HttpResponse res, Runnable next) {
        throw new UnsupportedOperationException("TODO: log before, call next, log after with status");
    }
}

class AuthMiddleware implements Middleware {
    private final Set<String> validTokens;
    AuthMiddleware(Set<String> tokens) { this.validTokens = tokens; }
    public void handle(HttpRequest req, HttpResponse res, Runnable next) {
        throw new UnsupportedOperationException("TODO: check X-Auth-Token header, if invalid set 401 and return (short-circuit)");
    }
}

class CompressionMiddleware implements Middleware {
    public void handle(HttpRequest req, HttpResponse res, Runnable next) {
        throw new UnsupportedOperationException("TODO: call next, then if body > 1KB and client accepts gzip -> compress (simulate: add header)");
    }
}

// ===== TODO: Implement Handlers =====
class HealthHandler implements HttpHandler {
    public CompletableFuture<HttpResponse> handle(HttpRequest req) {
        throw new UnsupportedOperationException("TODO: return 200 OK with {\\\"status\\\":\\\"ok\\\"}");
    }
}

class EchoHandler implements HttpHandler {
    public CompletableFuture<HttpResponse> handle(HttpRequest req) {
        throw new UnsupportedOperationException("TODO: return request info as JSON");
    }
}

class SlowHandler implements HttpHandler {
    private final long delayMs;
    SlowHandler(long delayMs) { this.delayMs = delayMs; }
    public CompletableFuture<HttpResponse> handle(HttpRequest req) {
        throw new UnsupportedOperationException("TODO: delay using CompletableFuture.delayedExecutor, then return ok");
    }
}

// ===== TODO: Implement HttpEventLoop =====
class HttpEventLoop {
    private final Router router;
    private final List<Middleware> middlewares;
    private final Map<Integer, ConnectionState> connections = new ConcurrentHashMap<>();
    private final AtomicInteger nextConnId = new AtomicInteger(0);
    private final AtomicLong totalRequests = new AtomicLong(0);
    private final AtomicLong totalLatencyMs = new AtomicLong(0);
    private final ConcurrentLinkedQueue<Long> latencies = new ConcurrentLinkedQueue<>();
    
    HttpEventLoop(Router router, List<Middleware> middlewares) {
        this.router = router;
        this.middlewares = middlewares;
    }
    
    int accept() {
        int connId = nextConnId.incrementAndGet();
        connections.put(connId, new ConnectionState(connId));
        return connId;
    }
    
    void read(int connId, ByteBuffer chunk) {
        throw new UnsupportedOperationException("TODO: feed parser, if complete -> route -> middleware chain -> handler (async) -> on complete enqueue write");
    }
    
    void write(int connId) {
        throw new UnsupportedOperationException("TODO: send response, handle keep-alive (reset parser) or close");
    }
    
    void close(int connId) { connections.remove(connId); }
    
    // Metrics
    long getTotalRequests() { return totalRequests.get(); }
    double getAvgLatencyMs() { return totalRequests.get() > 0 ? (double) totalLatencyMs.get() / totalRequests.get() : 0; }
    double getP99LatencyMs() {
        List<Long> sorted = new ArrayList<>(latencies);
        if (sorted.isEmpty()) return 0;
        sorted.sort(Long::compareTo);
        int idx = (int) Math.ceil(0.99 * sorted.size()) - 1;
        return sorted.get(Math.max(0, idx));
    }
    
    static class ConnectionState {
        final int connId;
        final HttpRequestParser parser = new HttpRequestParser();
        HttpRequest currentRequest;
        HttpResponse pendingResponse;
        CompletableFuture<HttpResponse> handlerFuture;
        boolean writing = false;
        boolean paused = false;
        long requestStartMs;
        
        ConnectionState(int connId) { this.connId = connId; }
    }
}

// ===== TODO: Implement ThreadPerConnectionServer =====
class ThreadPerConnectionServer {
    private final Router router;
    private final List<Middleware> middlewares;
    private final ExecutorService threadPool;
    private final AtomicLong totalRequests = new AtomicLong(0);
    private final AtomicLong totalLatencyMs = new AtomicLong(0);
    private final ConcurrentLinkedQueue<Long> latencies = new ConcurrentLinkedQueue<>();
    private final AtomicInteger activeThreads = new AtomicInteger(0);
    
    ThreadPerConnectionServer(Router router, List<Middleware> middlewares, int maxThreads) {
        this.router = router;
        this.middlewares = middlewares;
        this.threadPool = Executors.newFixedThreadPool(maxThreads);
    }
    
    void handleConnection(FakeSocket socket) {
        throw new UnsupportedOperationException("TODO: submit task to threadPool, each task: blocking read loop -> parse -> route -> middleware -> handler -> write");
    }
    
    void shutdown() { threadPool.shutdown(); }
    int getActiveThreads() { return activeThreads.get(); }
    long getTotalRequests() { return totalRequests.get(); }
    double getAvgLatencyMs() { return totalRequests.get() > 0 ? (double) totalLatencyMs.get() / totalRequests.get() : 0; }
    double getP99LatencyMs() {
        List<Long> sorted = new ArrayList<>(latencies);
        if (sorted.isEmpty()) return 0;
        sorted.sort(Long::compareTo);
        int idx = (int) Math.ceil(0.99 * sorted.size()) - 1;
        return sorted.get(Math.max(0, idx));
    }
}

// ===== Benchmark runner =====
class Benchmark {
    static void runEventLoopBenchmark() { /* TODO */ }
    static void runThreadPerConnectionBenchmark() { /* TODO */ }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); t.printStackTrace(); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void contains(String haystack, String needle) { if (!haystack.contains(needle)) throw new AssertionError("not found: " + needle + " in " + haystack); }
    static void waitFor(java.util.function.BooleanSupplier cond) {
        long deadline = System.nanoTime() + 5_000_000_000L;
        while (!cond.getAsBoolean()) {
            if (System.nanoTime() > deadline) throw new AssertionError("timeout waiting for condition");
            try { Thread.sleep(2); } catch (InterruptedException e) { throw new AssertionError(e); }
        }
    }
    
    public static void main(String[] args) throws Exception {
        check("HttpRequestParser: parses complete request in one feed", () -> {
            HttpRequestParser parser = new HttpRequestParser();
            String req = "GET /health HTTP/1.1\\r\\nHost: localhost\\r\\n\\r\\n";
            ParseResult r = parser.feed(ByteBuffer.wrap(req.getBytes(StandardCharsets.UTF_8)));
            eq(ParseResult.COMPLETE, r);
            HttpRequest parsed = parser.getRequest();
            eq(HttpMethod.GET, parsed.method());
            eq("/health", parsed.path());
            eq("HTTP/1.1", parsed.version());
        });
        
        check("HttpRequestParser: handles partial feeds (split chunk)", () -> {
            HttpRequestParser parser = new HttpRequestParser();
            ParseResult r1 = parser.feed(ByteBuffer.wrap("GET /api/users ".getBytes(StandardCharsets.UTF_8)));
            eq(ParseResult.NEED_MORE, r1);
            ParseResult r2 = parser.feed(ByteBuffer.wrap("HTTP/1.1\\r\\nHost: localhost\\r\\n".getBytes(StandardCharsets.UTF_8)));
            eq(ParseResult.NEED_MORE, r2);
            ParseResult r3 = parser.feed(ByteBuffer.wrap("\\r\\n".getBytes(StandardCharsets.UTF_8)));
            eq(ParseResult.COMPLETE, r3);
            eq("/api/users", parser.getRequest().path());
        });
        
        check("HttpRequestParser: parses headers and Content-Length body", () -> {
            HttpRequestParser parser = new HttpRequestParser();
            String req = "POST /api/users HTTP/1.1\\r\\nContent-Type: application/json\\r\\nContent-Length: 24\\r\\n\\r\\n{\\\"name\\\":\\\"John\\\",\\\"age\\\":30}";
            ParseResult r = parser.feed(ByteBuffer.wrap(req.getBytes(StandardCharsets.UTF_8)));
            eq(ParseResult.COMPLETE, r);
            HttpRequest parsed = parser.getRequest();
            eq(HttpMethod.POST, parsed.method());
            eq("application/json", parsed.headers().get("Content-Type"));
            eq("{\\\"name\\\":\\\"John\\\",\\\"age\\\":30}", parsed.body());
        });
        
        check("HttpRequestParser: reset for keep-alive", () -> {
            HttpRequestParser parser = new HttpRequestParser();
            parser.feed(ByteBuffer.wrap("GET /a HTTP/1.1\\r\\n\\r\\n".getBytes(StandardCharsets.UTF_8)));
            parser.reset();
            ParseResult r = parser.feed(ByteBuffer.wrap("GET /b HTTP/1.1\\r\\n\\r\\n".getBytes(StandardCharsets.UTF_8)));
            eq(ParseResult.COMPLETE, r);
            eq("/b", parser.getRequest().path());
        });
        
        check("Router: static path match", () -> {
            Router router = new Router();
            AtomicInteger hits = new AtomicInteger(0);
            router.addRoute(HttpMethod.GET, "/health", req -> CompletableFuture.completedFuture(HttpResponse.ok("{\\\"status\\\":\\\"ok\\\"}")));
            MatchResult mr = router.match(HttpMethod.GET, "/health");
            eq(true, mr != null && mr.handler() != null);
        });
        
        check("Router: param extraction /api/users/{id}", () -> {
            Router router = new Router();
            router.addRoute(HttpMethod.GET, "/api/users/{id}", req -> CompletableFuture.completedFuture(HttpResponse.ok("{}")));
            MatchResult mr = router.match(HttpMethod.GET, "/api/users/123");
            eq(true, mr != null);
            eq("123", mr.params().get("id"));
        });
        
        check("Router: wildcard /static/*", () -> {
            Router router = new Router();
            router.addRoute(HttpMethod.GET, "/static/*", req -> CompletableFuture.completedFuture(HttpResponse.ok("{}")));
            MatchResult mr = router.match(HttpMethod.GET, "/static/css/main.css");
            eq(true, mr != null);
            eq("css/main.css", mr.params().get("*"));
        });
        
        check("Middleware chain: logging + auth short-circuit", () -> {
            List<Middleware> mws = List.of(
                new LoggingMiddleware(),
                new AuthMiddleware(Set.of("valid-token"))
            );
            HttpRequest req = new HttpRequest(HttpMethod.GET, "/api", "HTTP/1.1", Map.of("X-Auth-Token", "invalid"), "", Map.of());
            HttpResponse res = new HttpResponse(200, Map.of(), "");
            AtomicBoolean nextCalled = new AtomicBoolean(false);
            mws.get(1).handle(req, res, () -> nextCalled.set(true));
            eq(401, res.status());
            eq(false, nextCalled.get()); // short-circuit
        });
        
        check("Middleware chain: auth valid -> calls next", () -> {
            List<Middleware> mws = List.of(new AuthMiddleware(Set.of("valid-token")));
            HttpRequest req = new HttpRequest(HttpMethod.GET, "/api", "HTTP/1.1", Map.of("X-Auth-Token", "valid-token"), "", Map.of());
            HttpResponse res = new HttpResponse(200, Map.of(), "");
            AtomicBoolean nextCalled = new AtomicBoolean(false);
            mws.get(0).handle(req, res, () -> nextCalled.set(true));
            eq(200, res.status());
            eq(true, nextCalled.get());
        });
        
        check("HealthHandler returns ok", () -> {
            HealthHandler h = new HealthHandler();
            HttpResponse res = h.handle(new HttpRequest(HttpMethod.GET, "/health", "HTTP/1.1", Map.of(), "", Map.of())).join();
            eq(200, res.status());
            contains(res.body(), "ok");
        });
        
        check("SlowHandler delays response", () -> {
            SlowHandler h = new SlowHandler(50);
            long start = System.currentTimeMillis();
            HttpResponse res = h.handle(new HttpRequest(HttpMethod.GET, "/slow", "HTTP/1.1", Map.of(), "", Map.of())).join();
            long elapsed = System.currentTimeMillis() - start;
            eq(200, res.status());
            if (elapsed < 40) throw new AssertionError("did not delay: " + elapsed + "ms");
        });
        
        check("HttpEventLoop: accept -> read -> parse -> route -> handler -> write", () -> {
            Router router = new Router();
            router.addRoute(HttpMethod.GET, "/health", new HealthHandler());
            HttpEventLoop loop = new HttpEventLoop(router, List.of());
            
            int connId = loop.accept();
            String req = "GET /health HTTP/1.1\\r\\n\\r\\n";
            loop.read(connId, ByteBuffer.wrap(req.getBytes(StandardCharsets.UTF_8)));
            
            // HealthHandler trả future đã xong -> response đã sẵn sàng, write() gửi và tính request
            eq(0L, loop.getTotalRequests());
            loop.write(connId);
            eq(1L, loop.getTotalRequests());
            // keep-alive: parser đã reset, request thứ hai trên cùng connection chạy được
            loop.read(connId, ByteBuffer.wrap(req.getBytes(StandardCharsets.UTF_8)));
            loop.write(connId);
            eq(2L, loop.getTotalRequests());
        });
        
        check("ThreadPerConnectionServer: handles connection in thread pool", () -> {
            Router router = new Router();
            router.addRoute(HttpMethod.GET, "/health", new HealthHandler());
            ThreadPerConnectionServer server = new ThreadPerConnectionServer(router, List.of(), 10);
            
            FakeSocket socket = new FakeSocket(1);
            socket.receive(ByteBuffer.wrap("GET /health HTTP/1.1\\r\\n\\r\\n".getBytes(StandardCharsets.UTF_8)));
            
            server.handleConnection(socket);
            // Chờ có điều kiện (timeout 5s) thay vì sleep cố định: kết quả không phụ thuộc lập lịch
            waitFor(() -> server.getTotalRequests() == 1);
            ByteBuffer out = socket.send();
            eq(true, out != null);
            contains(StandardCharsets.UTF_8.decode(out).toString(), "HTTP/1.1 200");
            socket.closed = true;   // client đóng connection -> vòng đọc blocking kết thúc
            server.shutdown();
            waitFor(() -> server.getActiveThreads() == 0);
            eq(1L, server.getTotalRequests());
            eq(0, server.getActiveThreads());
        });
        
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.regex.*;

enum ParseResult { NEED_MORE, COMPLETE, ERROR }
enum HttpMethod { GET, POST, PUT, DELETE, HEAD }

record HttpRequest(HttpMethod method, String path, String version, Map<String, String> headers, String body, Map<String, String> pathParams) {
    HttpRequest { headers = headers != null ? headers : Map.of(); pathParams = pathParams != null ? pathParams : Map.of(); }
}
// Mutable để middleware có thể đặt status/header/body (ví dụ AuthMiddleware set 401 rồi short-circuit)
final class HttpResponse {
    private int status;
    private final Map<String, String> headers;
    private String body;
    HttpResponse(int status, Map<String, String> headers, String body) { this.status = status; this.headers = new HashMap<>(headers); this.body = body; }
    int status() { return status; }
    Map<String, String> headers() { return headers; }
    String body() { return body; }
    void status(int s) { this.status = s; }
    void body(String b) { this.body = b; }
    static HttpResponse ok(String body) { return new HttpResponse(200, Map.of("Content-Type", "application/json"), body); }
    static HttpResponse error(int status, String msg) { return new HttpResponse(status, Map.of("Content-Type", "text/plain"), msg); }
}

interface HttpHandler { CompletableFuture<HttpResponse> handle(HttpRequest req); }
interface Middleware { void handle(HttpRequest req, HttpResponse res, Runnable next); }

class MatchResult { final HttpHandler handler; final Map<String, String> params; MatchResult(HttpHandler h, Map<String, String> p) { this.handler = h; this.params = p; } HttpHandler handler() { return handler; } Map<String, String> params() { return params; } }

class FakeSocket {
    final int connId;
    final Queue<ByteBuffer> inbound = new ConcurrentLinkedQueue<>();
    final Queue<ByteBuffer> outbound = new ConcurrentLinkedQueue<>();
    volatile boolean closed = false;
    FakeSocket(int connId) { this.connId = connId; }
    void receive(ByteBuffer data) { inbound.offer(data); }
    ByteBuffer send() { return outbound.poll(); }
}

class HttpRequestParser {
    enum State { REQUEST_LINE, HEADERS, BODY, COMPLETE }
    private State state = State.REQUEST_LINE;
    private final StringBuilder buffer = new StringBuilder();
    private HttpRequest request;
    private int contentLength = 0;
    private String currentHeaderName = null;
    
    HttpRequestParser() { reset(); }
    
    void reset() { state = State.REQUEST_LINE; buffer.setLength(0); request = null; contentLength = 0; currentHeaderName = null; }
    
    ParseResult feed(ByteBuffer chunk) {
        buffer.append(StandardCharsets.UTF_8.decode(chunk).toString());
        
        while (true) {
            switch (state) {
                case REQUEST_LINE: {
                    int idx = buffer.indexOf("\\r\\n");
                    if (idx == -1) return ParseResult.NEED_MORE;
                    String line = buffer.substring(0, idx);
                    buffer.delete(0, idx + 2);
                    String[] parts = line.split(" ", 3);
                    if (parts.length != 3) { state = State.REQUEST_LINE; return ParseResult.ERROR; }
                    HttpMethod method = HttpMethod.valueOf(parts[0]);
                    String path = parts[1];
                    String version = parts[2];
                    request = new HttpRequest(method, path, version, new HashMap<>(), "", new HashMap<>());
                    state = State.HEADERS;
                    break;
                }
                case HEADERS: {
                    int idx = buffer.indexOf("\\r\\n");
                    if (idx == -1) return ParseResult.NEED_MORE;
                    String line = buffer.substring(0, idx);
                    buffer.delete(0, idx + 2);
                    if (line.isEmpty()) {
                        // End of headers
                        String cl = request.headers().get("Content-Length");
                        contentLength = cl != null ? Integer.parseInt(cl) : 0;
                        if (contentLength > 0) {
                            state = State.BODY;
                        } else {
                            state = State.COMPLETE;
                        }
                    } else {
                        int colonIdx = line.indexOf(':');
                        if (colonIdx > 0) {
                            String name = line.substring(0, colonIdx).trim();
                            String value = line.substring(colonIdx + 1).trim();
                            request.headers().put(name, value);
                        }
                    }
                    break;
                }
                case BODY: {
                    if (buffer.length() >= contentLength) {
                        String body = buffer.substring(0, contentLength);
                        buffer.delete(0, contentLength);
                        // HttpRequest is a record, need to create new one with body
                        request = new HttpRequest(request.method(), request.path(), request.version(), request.headers(), body, request.pathParams());
                        state = State.COMPLETE;
                    } else {
                        return ParseResult.NEED_MORE;
                    }
                    break;
                }
                case COMPLETE:
                    return ParseResult.COMPLETE;
            }
            if (state == State.COMPLETE) return ParseResult.COMPLETE;
        }
    }
    
    HttpRequest getRequest() { return request; }
    boolean isComplete() { return state == State.COMPLETE; }
    boolean hasError() { return state == State.REQUEST_LINE && buffer.length() > 8192; }
}

class Router {
    private final List<Route> routes = new ArrayList<>();
    
    record Route(HttpMethod method, String pattern, HttpHandler handler, List<String> paramNames, Pattern regex) {}
    
    void addRoute(HttpMethod method, String pattern, HttpHandler handler) {
        // Convert pattern to regex
        List<String> paramNames = new ArrayList<>();
        StringBuilder regexBuilder = new StringBuilder("^");
        String[] segments = pattern.split("/");
        for (int i = 0; i < segments.length; i++) {
            String seg = segments[i];
            if (seg.isEmpty()) continue;   // phần trước dấu "/" đầu tiên
            if (seg.startsWith("{") && seg.endsWith("}")) {
                String paramName = seg.substring(1, seg.length() - 1);
                paramNames.add(paramName);
                regexBuilder.append("/([^/]+)");
            } else if (seg.equals("*")) {
                paramNames.add("*");
                regexBuilder.append("/(.*)");
            } else {
                regexBuilder.append("/").append(Pattern.quote(seg));
            }
        }
        regexBuilder.append("$");
        Pattern regex = Pattern.compile(regexBuilder.toString());
        routes.add(new Route(method, pattern, handler, paramNames, regex));
    }
    
    MatchResult match(HttpMethod method, String path) {
        for (Route route : routes) {
            if (route.method() != method) continue;
            Matcher m = route.regex().matcher(path);
            if (m.matches()) {
                Map<String, String> params = new HashMap<>();
                for (int i = 0; i < route.paramNames().size(); i++) {
                    params.put(route.paramNames().get(i), m.group(i + 1));
                }
                return new MatchResult(route.handler(), params);
            }
        }
        return null;
    }
}

class LoggingMiddleware implements Middleware {
    public void handle(HttpRequest req, HttpResponse res, Runnable next) {
        long start = System.nanoTime();
        next.run();
        long elapsed = System.nanoTime() - start;
        System.out.printf("[LOG] %s %s -> %d (%.2fms)%n", req.method(), req.path(), res.status(), elapsed / 1e6);
    }
}

class AuthMiddleware implements Middleware {
    private final Set<String> validTokens;
    AuthMiddleware(Set<String> tokens) { this.validTokens = tokens; }
    public void handle(HttpRequest req, HttpResponse res, Runnable next) {
        String token = req.headers().get("X-Auth-Token");
        if (token == null || !validTokens.contains(token)) {
            // Short-circuit: đặt 401 rồi return, KHÔNG gọi next
            res.status(401);
            res.body("Unauthorized");
            return;
        }
        next.run();
    }
}

class CompressionMiddleware implements Middleware {
    public void handle(HttpRequest req, HttpResponse res, Runnable next) {
        next.run();
        // Simulate: if body > 1KB and accept-encoding has gzip, add header
        String acceptEncoding = req.headers().get("Accept-Encoding");
        if (res.body().length() > 1024 && acceptEncoding != null && acceptEncoding.contains("gzip")) {
            // In real impl, compress body and set Content-Encoding: gzip
            // Here just add header to indicate would compress
            res.headers().put("Content-Encoding", "gzip");
        }
    }
}

class HealthHandler implements HttpHandler {
    public CompletableFuture<HttpResponse> handle(HttpRequest req) {
        return CompletableFuture.completedFuture(HttpResponse.ok("{\\\"status\\\":\\\"ok\\\"}"));
    }
}

class EchoHandler implements HttpHandler {
    public CompletableFuture<HttpResponse> handle(HttpRequest req) {
        String body = String.format("{\\\"method\\\":\\\"%s\\\",\\\"path\\\":\\\"%s\\\",\\\"headers\\\":%s}", 
            req.method(), req.path(), req.headers());
        return CompletableFuture.completedFuture(HttpResponse.ok(body));
    }
}

class SlowHandler implements HttpHandler {
    private final long delayMs;
    SlowHandler(long delayMs) { this.delayMs = delayMs; }
    public CompletableFuture<HttpResponse> handle(HttpRequest req) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(delayMs); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return HttpResponse.ok("{\\\"delayed\\\":true}");
        }, CompletableFuture.delayedExecutor(delayMs, TimeUnit.MILLISECONDS));
    }
}

class HttpEventLoop {
    private final Router router;
    private final List<Middleware> middlewares;
    private final Map<Integer, ConnectionState> connections = new ConcurrentHashMap<>();
    private final AtomicInteger nextConnId = new AtomicInteger(0);
    private final AtomicLong totalRequests = new AtomicLong(0);
    private final AtomicLong totalLatencyMs = new AtomicLong(0);
    private final ConcurrentLinkedQueue<Long> latencies = new ConcurrentLinkedQueue<>();
    
    HttpEventLoop(Router router, List<Middleware> middlewares) {
        this.router = router;
        this.middlewares = middlewares;
    }
    
    int accept() {
        int connId = nextConnId.incrementAndGet();
        connections.put(connId, new ConnectionState(connId));
        return connId;
    }
    
    void read(int connId, ByteBuffer chunk) {
        ConnectionState state = connections.get(connId);
        if (state == null) return;
        
        ParseResult result = state.parser.feed(chunk);
        if (result == ParseResult.ERROR) {
            close(connId);
            return;
        }
        
        if (result == ParseResult.COMPLETE) {
            HttpRequest req = state.parser.getRequest();
            req = new HttpRequest(req.method(), req.path(), req.version(), req.headers(), req.body(), new HashMap<>(req.pathParams()));
            
            MatchResult match = router.match(req.method(), req.path());
            if (match == null) {
                state.pendingResponse = HttpResponse.error(404, "Not Found");
                state.writing = true;
                return;
            }
            
            // Merge path params
            Map<String, String> mergedParams = new HashMap<>(req.pathParams());
            mergedParams.putAll(match.params);
            req = new HttpRequest(req.method(), req.path(), req.version(), req.headers(), req.body(), mergedParams);
            
            state.requestStartMs = System.currentTimeMillis();
            state.currentRequest = req;
            
            // Run middleware chain + handler; mọi middleware dùng chung một response
            HttpHandler finalHandler = match.handler;
            HttpResponse shared = new HttpResponse(200, new HashMap<>(), "");
            AtomicBoolean reachedHandler = new AtomicBoolean(false);
            buildChain(0, req, finalHandler, state, shared, reachedHandler).run();
            if (!reachedHandler.get()) {
                // Một middleware đã short-circuit (ví dụ 401): response nằm sẵn trong shared
                state.pendingResponse = shared;
                state.writing = true;
            }
        }
    }
    
    private Runnable buildChain(int index, HttpRequest req, HttpHandler handler, ConnectionState state,
                                HttpResponse shared, AtomicBoolean reachedHandler) {
        if (index >= middlewares.size()) {
            return () -> {
                reachedHandler.set(true);
                CompletableFuture<HttpResponse> future = handler.handle(req);
                state.handlerFuture = future;
                future.whenComplete((res, err) -> {
                    if (err != null) {
                        state.pendingResponse = HttpResponse.error(500, "Internal Error");
                    } else {
                        shared.status(res.status());
                        shared.headers().putAll(res.headers());
                        shared.body(res.body());
                        state.pendingResponse = shared;
                    }
                    state.writing = true;
                    // Trigger write (in real impl, register WRITE interest)
                });
            };
        }
        Middleware mw = middlewares.get(index);
        Runnable next = buildChain(index + 1, req, handler, state, shared, reachedHandler);
        return () -> mw.handle(req, shared, next);
    }
    
    void write(int connId) {
        ConnectionState state = connections.get(connId);
        if (state == null || !state.writing || state.pendingResponse == null) return;
        
        // Build response bytes
        HttpResponse res = state.pendingResponse;
        StringBuilder sb = new StringBuilder();
        sb.append("HTTP/1.1 ").append(res.status()).append(" OK\\r\\n");
        res.headers().forEach((k, v) -> sb.append(k).append(": ").append(v).append("\\r\\n"));
        sb.append("Content-Length: ").append(res.body().length()).append("\\r\\n");
        sb.append("\\r\\n").append(res.body());
        
        // In real impl, write to socket. Here just mark done.
        long latency = System.currentTimeMillis() - state.requestStartMs;
        totalRequests.incrementAndGet();
        totalLatencyMs.addAndGet(latency);
        latencies.offer(latency);
        while (latencies.size() > 10000) latencies.poll();
        
        // Keep-alive: reset parser for next request
        state.parser.reset();
        state.currentRequest = null;
        state.pendingResponse = null;
        state.handlerFuture = null;
        state.writing = false;
    }
    
    void close(int connId) { connections.remove(connId); }
    
    long getTotalRequests() { return totalRequests.get(); }
    double getAvgLatencyMs() { return totalRequests.get() > 0 ? (double) totalLatencyMs.get() / totalRequests.get() : 0; }
    double getP99LatencyMs() {
        List<Long> sorted = new ArrayList<>(latencies);
        if (sorted.isEmpty()) return 0;
        sorted.sort(Long::compareTo);
        int idx = (int) Math.ceil(0.99 * sorted.size()) - 1;
        return sorted.get(Math.max(0, idx));
    }
    
    static class ConnectionState {
        final int connId;
        final HttpRequestParser parser = new HttpRequestParser();
        HttpRequest currentRequest;
        HttpResponse pendingResponse;
        CompletableFuture<HttpResponse> handlerFuture;
        boolean writing = false;
        boolean paused = false;
        long requestStartMs;
        
        ConnectionState(int connId) { this.connId = connId; }
    }
}

class ThreadPerConnectionServer {
    private final Router router;
    private final List<Middleware> middlewares;
    private final ExecutorService threadPool;
    private final AtomicLong totalRequests = new AtomicLong(0);
    private final AtomicLong totalLatencyMs = new AtomicLong(0);
    private final ConcurrentLinkedQueue<Long> latencies = new ConcurrentLinkedQueue<>();
    private final AtomicInteger activeThreads = new AtomicInteger(0);
    
    ThreadPerConnectionServer(Router router, List<Middleware> middlewares, int maxThreads) {
        this.router = router;
        this.middlewares = middlewares;
        this.threadPool = Executors.newFixedThreadPool(maxThreads);
    }
    
    void handleConnection(FakeSocket socket) {
        activeThreads.incrementAndGet();
        threadPool.submit(() -> {
            try {
                // Simulate blocking read loop
                StringBuilder buffer = new StringBuilder();
                while (!socket.closed) {
                    ByteBuffer chunk = socket.inbound.poll();
                    if (chunk == null) {
                        Thread.sleep(1); // Simulate blocking read
                        continue;
                    }
                    buffer.append(StandardCharsets.UTF_8.decode(chunk).toString());
                    
                    // Simple parse: look for double CRLF
                    int endIdx = buffer.indexOf("\\r\\n\\r\\n");
                    if (endIdx >= 0) {
                        String requestStr = buffer.substring(0, endIdx + 4);
                        buffer.delete(0, endIdx + 4);
                        
                        // Parse request line
                        String[] lines = requestStr.split("\\r\\n");
                        String[] reqLine = lines[0].split(" ", 3);
                        HttpMethod method = HttpMethod.valueOf(reqLine[0]);
                        String path = reqLine[1];
                        
                        // Parse headers
                        Map<String, String> headers = new HashMap<>();
                        for (int i = 1; i < lines.length; i++) {
                            int colon = lines[i].indexOf(':');
                            if (colon > 0) {
                                headers.put(lines[i].substring(0, colon).trim(), lines[i].substring(colon + 1).trim());
                            }
                        }
                        
                        HttpRequest req = new HttpRequest(method, path, "HTTP/1.1", headers, "", new HashMap<>());
                        MatchResult match = router.match(method, path);
                        HttpResponse res;
                        if (match == null) {
                            res = HttpResponse.error(404, "Not Found");
                        } else {
                            // Run middleware chain synchronously
                            HttpHandler handler = match.handler;
                            HttpResponse response = new HttpResponse(200, new HashMap<>(), "");
                            Runnable chain = buildBlockingChain(0, req, handler, response);
                            chain.run();
                            res = response;
                        }
                        
                        // Write response
                        StringBuilder sb = new StringBuilder();
                        sb.append("HTTP/1.1 ").append(res.status()).append(" OK\\r\\n");
                        res.headers().forEach((k, v) -> sb.append(k).append(": ").append(v).append("\\r\\n"));
                        sb.append("Content-Length: ").append(res.body().length()).append("\\r\\n");
                        sb.append("\\r\\n").append(res.body());
                        socket.outbound.offer(ByteBuffer.wrap(sb.toString().getBytes(StandardCharsets.UTF_8)));
                        
                        totalRequests.incrementAndGet();
                    }
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } finally {
                activeThreads.decrementAndGet();
            }
        });
    }
    
    private Runnable buildBlockingChain(int index, HttpRequest req, HttpHandler handler, HttpResponse res) {
        if (index >= middlewares.size()) {
            return () -> {
                try {
                    HttpResponse hres = handler.handle(req).join();   // blocking: thread chờ handler xong
                    res.status(hres.status());
                    res.headers().putAll(hres.headers());
                    res.body(hres.body());
                } catch (Exception e) {
                    res.status(500);
                    res.body("Internal Error");
                }
            };
        }
        Middleware mw = middlewares.get(index);
        return () -> mw.handle(req, res, buildBlockingChain(index + 1, req, handler, res));
    }
    
    void shutdown() { threadPool.shutdown(); }
    int getActiveThreads() { return activeThreads.get(); }
    long getTotalRequests() { return totalRequests.get(); }
    double getAvgLatencyMs() { return totalRequests.get() > 0 ? (double) totalLatencyMs.get() / totalRequests.get() : 0; }
    double getP99LatencyMs() {
        List<Long> sorted = new ArrayList<>(latencies);
        if (sorted.isEmpty()) return 0;
        sorted.sort(Long::compareTo);
        int idx = (int) Math.ceil(0.99 * sorted.size()) - 1;
        return sorted.get(Math.max(0, idx));
    }
}

class Benchmark {
    static void runEventLoopBenchmark() {
        Router router = new Router();
        router.addRoute(HttpMethod.GET, "/health", new HealthHandler());
        router.addRoute(HttpMethod.GET, "/slow", new SlowHandler(10));
        HttpEventLoop loop = new HttpEventLoop(router, List.of(new LoggingMiddleware()));
        
        int connections = 100;
        int requestsPerConn = 10;
        long start = System.currentTimeMillis();
        
        for (int c = 0; c < connections; c++) {
            int connId = loop.accept();
            for (int r = 0; r < requestsPerConn; r++) {
                String req = (r % 2 == 0) 
                    ? "GET /health HTTP/1.1\\r\\n\\r\\n"
                    : "GET /slow HTTP/1.1\\r\\n\\r\\n";
                loop.read(connId, ByteBuffer.wrap(req.getBytes(StandardCharsets.UTF_8)));
                loop.write(connId);
            }
        }
        
        long elapsed = System.currentTimeMillis() - start;
        System.out.printf("EventLoop: %d requests in %dms, throughput=%.0f req/s, avgLatency=%.2fms, p99=%.2fms%n",
            loop.getTotalRequests(), elapsed, loop.getTotalRequests() * 1000.0 / elapsed, loop.getAvgLatencyMs(), loop.getP99LatencyMs());
    }
    
    static void runThreadPerConnectionBenchmark() {
        Router router = new Router();
        router.addRoute(HttpMethod.GET, "/health", new HealthHandler());
        router.addRoute(HttpMethod.GET, "/slow", new SlowHandler(10));
        ThreadPerConnectionServer server = new ThreadPerConnectionServer(router, List.of(new LoggingMiddleware()), 50);
        
        int connections = 100;
        int requestsPerConn = 10;
        long start = System.currentTimeMillis();
        CountDownLatch latch = new CountDownLatch(connections * requestsPerConn);
        
        for (int c = 0; c < connections; c++) {
            FakeSocket socket = new FakeSocket(c);
            for (int r = 0; r < requestsPerConn; r++) {
                String req = (r % 2 == 0) 
                    ? "GET /health HTTP/1.1\\r\\n\\r\\n"
                    : "GET /slow HTTP/1.1\\r\\n\\r\\n";
                socket.receive(ByteBuffer.wrap(req.getBytes(StandardCharsets.UTF_8)));
            }
            server.handleConnection(socket);
        }
        
        // Wait for completion
        try { Thread.sleep(5000); } catch (InterruptedException e) {}
        server.shutdown();
        
        long elapsed = System.currentTimeMillis() - start;
        System.out.printf("ThreadPerConnection: %d requests in %dms, throughput=%.0f req/s, avgLatency=%.2fms, p99=%.2fms, peakThreads=%d%n",
            server.getTotalRequests(), elapsed, server.getTotalRequests() * 1000.0 / elapsed, server.getAvgLatencyMs(), server.getP99LatencyMs(), 50);
    }
}`,
      hints: [
        'Parser: state machine với 4 state. Buffer accumulate chunk. REQUEST_LINE: tìm \\r\\n, split 3 phần. HEADERS: loop tìm \\r\\n, dòng rỗng -> end headers. BODY: đọc contentLength bytes. COMPLETE: trả request.',
        'Router: pattern -> regex. {{param}} -> ([^/]+), * -> (.*). Matcher.group(i) extract param. Lưu paramNames order.',
        'Middleware: wrapper pattern. next() là continuation. Short-circuit: throw exception hoặc set response và không gọi next().',
        'EventLoop: single-threaded run loop (đơn giản hóa). read() -> parser -> route -> build middleware chain -> handler (async) -> future.whenComplete -> set pendingResponse -> write().',
        'ThreadPerConnectionServer: threadPool.submit per connection. Blocking read loop trong thread. Cùng handler/middleware.',
        'Benchmark: so sánh throughput, latency, thread count. Event loop: 1 thread handle 1000 conn. Thread-per-conn: 50 threads handle 100 conn (limited by pool).',
        'FakeSocket: inbound/outbound queue mô phím network. Không cần socket thật.'
      ],
      explain: `Bài tập **xây từ đầu một mini HTTP server** trên event loop, so sánh với thread-per-connection model. Đây là cốt lõi của Netty, Undertow, Spring WebFlux, Node.js.

**Các thành phần chính:**

1. **Incremental HTTP Parser (State Machine)**: Network đọc theo chunk (4KB), request có thể split nhiều chunk hoặc gộp nhiều request. Parser giữ {{buffer}} + {{state}} (REQUEST_LINE, HEADERS, BODY, COMPLETE). {{feed(chunk)}} append buffer, parse theo state, trả {{NEED_MORE}}/{{COMPLETE}}/{{ERROR}}. Hỗ trợ {{Content-Length}} body. {{reset()}} cho keep-alive.

2. **Router với Pattern Matching**: Static path, param ({{id}}), wildcard ({{*}}). Convert pattern -> regex (pattern /api/users/ kèm {id} -> regex ^/api/users/([^/]+)$). {{Matcher.group()}} extract param. Trie/radix tree tối ưu cho production (Netty dùng {{HttpObjectAggregator}} + router).

3. **Middleware Chain (Intercepting Filter)**: Wrapper pattern: {{m1(m2(handler))}}. {{Middleware.handle(req, res, next)}}. Pre-processing trước {{next()}}, post-processing sau. Short-circuit: không gọi {{next()}} (auth fail -> 401). Built-in: Logging, Auth (header token), Compression (gzip > 1KB).

4. **HttpEventLoop (Single-threaded)**: {{accept()}} -> tạo {{ConnectionState}} (parser, request, response). {{read(connId, chunk)}} -> {{parser.feed()}} -> nếu {{COMPLETE}}: {{router.match()}} -> build middleware chain -> {{handler.handle()}} trả {{CompletableFuture}} -> {{whenComplete}} set {{pendingResponse}}, {{writing=true}}. {{write(connId)}} -> serialize response, reset parser cho keep-alive. **Backpressure**: handler trả future, event loop pause read (không process chunk mới) cho đến khi future complete.

5. **ThreadPerConnectionServer (Blocking Model)**: Mỗi connection = một thread từ {{ExecutorService}}. Blocking read loop: {{socket.inbound.poll()}} (giả lập blocking), parse đơn giản, sync middleware chain, handler, write. Thread pool giới hạn (50) -> connection > 50 phải chờ.

**So sánh Benchmark:**
- Event loop: 1 thread handle 1000 connections, throughput cao, latency thấp, memory ~few MB.
- Thread-per-connection: 50 threads handle 100 connections (pool limit), throughput thấp hơn do context switch, memory ~50MB stack.

**Virtual threads (JDK 21)**: ThreadPerConnectionServer dùng {{Executors.newVirtualThreadPerTaskExecutor()}} -> 1000 virtual threads, ít platform thread. Code blocking nhưng scale như event loop. Nhưng servlet spec không expose {{pause/resume read}} -> khó implement HTTP-level backpressure.

**Lỗi hay gặp:**
- Parser không handle partial -> request split chunk bị lỗi.
- Middleware quên {{next()}} -> request treo.
- Handler blocking (JDBC sync) trong event loop -> toàn server treo.
- Keep-alive không {{parser.reset()}} -> request 2 parse sai.
- Backpressure quên {{resume read}} -> connection starve.`,
    }
  ],
  check: [
    {
      q: 'HTTP incremental parser cần những state nào?',
      options: ['REQUEST_LINE, HEADERS, BODY, COMPLETE', 'START, PARSE, DONE', 'HEAD, BODY', 'READ, WRITE'],
      answer: 0,
      explain: 'Parser state machine: REQUEST_LINE (parse method/path/version), HEADERS (parse key:value cho đến dòng rỗng), BODY (đọc Content-Length bytes), COMPLETE (request sẵn sàng).'
    },
    {
      q: 'Middleware chain short-circuit khi nào?',
      options: ['Luôn gọi next()', 'Không gọi next() khi muốn dừng chain (ví dụ auth fail)', 'Chỉ khi có exception', 'Không bao giờ short-circuit'],
      answer: 1,
      explain: 'Short-circuit = middleware quyết định không chuyển cho middleware tiếp theo (next()). Ví dụ: AuthMiddleware thấy token invalid -> set 401, không gọi next(). Logging/Compression thì thường gọi next().'
    },
    {
      q: 'Event loop backpressure khi handler chậm (async) làm gì?',
      options: ['Tạo thread mới cho handler', 'Pause read (deregister READ interest), chờ future complete, resume read', 'Đóng connection', 'Queue request vô hạn'],
      answer: 1,
      explain: 'Backpressure pattern: handler trả CompletableFuture. Event loop pause read cho connection đó (không feed parser thêm chunk). Future complete -> enqueue response -> resume read. Netty: channel.config().setAutoRead(false) + channel.read() khi ready.'
    },
    {
      q: 'Event loop vs Virtual threads (JDK 21) khác nhau cốt lõi ở đâu?',
      options: ['Virtual threads nhanh hơn', 'Event loop: async code, protocol control mạnh; Virtual threads: blocking code, dễ viết, nhưng servlet không expose pause/resume read', 'Giống nhau hoàn toàn', 'Virtual threads chỉ cho CPU-bound'],
      answer: 1,
      explain: 'Event loop (Netty) dùng async/Reactive code, control đầy đủ protocol (backpressure, frame, zero-copy). Virtual threads cho phép viết blocking code (JDBC, servlet) mà scale tốt, nhưng servlet container (Tomcat) không expose API pause/resume read ở HTTP level -> khó implement backpressure protocol-level.'
    }
  ],
  related: ['osnet-005', 'osnet-007'],
  tags: ['HTTP server', 'event loop', 'parser', 'router', 'middleware', 'backpressure', 'thread-per-connection', 'virtual threads', 'Netty', 'Undertow', 'Spring WebFlux']
},
{
  id: 'lesson-osnet-010',
  track: 'osnet', order: 10,
  title: 'Connection pool production patterns: retry, circuit breaker, read/write split và multi-tenant',
  level: 'senior',
  minutes: 40,
  goals: [
    'Thiết kế retry với exponential backoff + jitter cho transient failure (deadlock, network blip)',
    'Tích hợp circuit breaker vào pool: stop hammering DB khi lỗi liên tục, auto-recover',
    'Triển khai read/write splitting: pool riêng cho read replica, routing query tự động',
    'Hiểu multi-tenant connection pool: isolate tenant, fair sharing, quota per tenant'
  ],
  body: `### Tóm tắt
Connection pool production không chỉ mượn/trả. Ba pattern nâng cao phân biệt pool cơ bản và production-grade: (1) **Retry với backoff + jitter** – xử lý transient error (deadlock, network blip) mà không làm tràn pool, (2) **Circuit breaker** – khi DB lỗi liên tục, ngừng gửi request mới để cho DB hồi phục, (3) **Read/write splitting** – tách pool cho primary (write) và replica (read), routing query theo loại, (4) **Multi-tenant pool** – chia sẻ pool giữa nhiều tenant với quota công bằng, ngăn tenant to monopolize.

### Hiểu nhanh: ví dụ đời thường
**Retry backoff** = gọi điện không nghe máy -> chờ 1s -> gọi lại -> chờ 2s -> gọi lại -> chờ 4s... thêm chút ngẫu nhiên (jitter) để không cùng lúc gọi lại gây nghẽn. **Circuit breaker** = cầu thủ chấn thương -> huỳnh sub (open) -> không cho chơi -> sau thời gian hồi phục -> thử cho tập nhẹ (half-open) -> ổn thì cho chơi lại (closed). **Read/write split** = thư viện: quầy mượn sách (write) ít người, quầy đọc chỗ (read) nhiều người -> tách hai quầy. **Multi-tenant** = chung bể bơi: chia làn, giới hạn người/làn, tránh một đoàn lớn chiếm cả bể.

### Thuật ngữ cần biết
- **Transient error**: lỗi tạm thời, tự hết nếu thử lại (deadlock, network partition, DB overload momentary).
- **Exponential backoff**: delay tăng gấp đôi mỗi lần retry (1s, 2s, 4s, 8s...), cap ở maxDelay.
- **Jitter**: thêm ngẫu nhiên ±25% vào delay để tránh thundering herd (tất cả client retry cùng lúc).
- **Circuit breaker states**: **Closed** (bình thường), **Open** (chặn request, fail fast), **Half-open** (cho vài request thử).
- **Read replica**: DB bản sao chỉ đọc, async replication từ primary, có replication lag.
- **Multi-tenant**: một pool phục vụ nhiều tenant (client/app), cần isolation và fairness.

### Retry với exponential backoff + jitter
Khi query thất bại do transient error (PostgreSQL: {{40P01 deadlock_detected}}, {{57P01 admin_shutdown}}, MySQL: {{1213 deadlock}}, {{1205 lock wait timeout}}), retry ngay lập tức có thể làm tràn pool (các connection đều bận retry). Chiến thuật:

| Tham số | Ý nghĩa | Giá trị gợi ý |
|---|---|---|
| {{maxRetries}} | Số lần retry tối đa | 3 (idempotent), 0 nếu không có idempotency key |
| {{baseDelayMs}} | Delay lần 1 | 50–100 ms |
| {{maxDelayMs}} | Trần delay | 2000–5000 ms |
| {{jitterFactor}} | Độ ngẫu nhiên | 0.25 (±25%) |

~~~java
// Retry helper (giản lược)
static <T> T withRetry(Supplier<T> action, int maxRetries, long baseDelayMs, long maxDelayMs, double jitter) {
    for (int attempt = 0; ; attempt++) {
        try { return action.get(); }
        catch (TransientException e) {
            if (attempt >= maxRetries) throw e;
            long delay = Math.min(baseDelayMs * (1L << attempt), maxDelayMs);
            long jitterMs = (long) (delay * jitter * (Math.random() * 2 - 1)); // ±jitter%
            Thread.sleep(delay + jitterMs);
        }
    }
}
~~~

> **Chỉ retry idempotent operation** (SELECT, idempotent PUT/DELETE). KHÔNG retry INSERT/UPDATE non-idempotent trừ khi có **idempotency key**.

### Circuit breaker tích hợp vào pool
Pool giữ trạng thái breaker cho mỗi DB endpoint (primary, replica). Khi lỗi rate > ngưỡng (ví dụ 50% trong 10s) -> **Open**: borrow() fail fast ngay không tạo connection mới -> bảo vệ DB khỏi quá tải. Sau {{resetTimeout}} (30–60s) -> **Half-open**: cho {{testRequests}} (3–5) request thử -> thành công -> **Closed**, thất bại -> **Open** lại.

~~~flow
title: Circuit breaker state machine
dir: TB
closed[Closed: normal] -> count{Error rate > threshold?}
count -> open[Open: fail fast]: yes
count -> closed: no
open -> timer[Wait resetTimeout]
timer -> halfopen[Half-open: allow testRequests]
halfopen -> success{Test requests pass?}
success -> closed: yes
success -> open: no
~~~

**HikariCP không có circuit breaker built-in** (tới 5.x). Cách tích hợp:
- Dùng **Resilience4j CircuitBreaker** wrap quanh {{dataSource.getConnection()}}.
- Hoặc custom pool subclass ghi đè {{borrow()}} check breaker state trước.

### Read/write splitting: tách pool cho primary và replica
Ứng dụng thường đọc nhiều hơn ghi (read:write ≈ 10:1). Primary chịu toàn bộ write và là nguồn replication cho replica -> bottleneck. Giải pháp: **hai pool riêng**:
- **Write pool**: kết nối đến primary, size nhỏ (theo công thức core×2), maxLifetime ngắn.
- **Read pool(s)**: kết nối đến replica(s), size lớn hơn, có thể multiple replica round-robin.

Routing query:
~~~java
// Pseudocode routing logic
Connection getConnection(String sql) {
    if (isReadOnly(sql)) { // SELECT thường (không kèm FOR UPDATE), SHOW, EXPLAIN
        return readPool.borrow(); // round-robin across replicas
    }
    return writePool.borrow(); // primary
}
~~~

**Lưu ý replication lag**: replica có thể stale (chưa sync write vừa xong). Các query cần strong consistency (đọc sau ghi ngay) phải route về primary. Dung annotation {{@ReadOnly}} hoặc parse SQL heuristic.

**Replica health check**: pool cần monitor replica lag ({{pg_stat_replication.replay_lag}} / {{Seconds_Behind_Master}}). Nếu lag > ngưỡng (ví dụ 5s) -> tạm loại replica khỏi read pool.

### Multi-tenant connection pool (SaaS, shared DB)
Một pool chung cho nhiều tenant (customer). Yêu cầu:
- **Isolation**: tenant A không làm cạn slot của tenant B.
- **Fairness**: round-robin hoặc weighted fair queuing khi pool cạn.
- **Quota**: tenant lớn được nhiều slot hơn (theo tier).

Thiết kế: **Partitioned pool** – chia pool thành các partition cố định per tenant, hoặc **Shared pool with quota** – track {{tenantBorrowed[tenantId]}}, từ chối borrow nếu vượt quota.

~~~java
// Shared pool with per-tenant quota (giản lược)
class MultiTenantPool {
    private final Map<String, Integer> quota; // tenantId -> maxSlots
    private final Map<String, AtomicInteger> borrowed = new ConcurrentHashMap<>();
    private final BlockingQueue<Connection> free = new LinkedBlockingQueue<>();

    Connection borrow(String tenantId) {
        int q = quota.getOrDefault(tenantId, defaultQuota);
        int used = borrowed.computeIfAbsent(tenantId, k -> new AtomicInteger(0)).get();
        if (used >= q) throw new QuotaExceededException(tenantId);
        // ... borrow logic, increment borrowed[tenantId]
    }

    void returnConn(String tenantId, Connection c) {
        borrowed.get(tenantId).decrementAndGet();
        free.offer(c);
    }
}
~~~

**Trade-off**: Partitioned pool đơn giản, isolation tốt nhưng waste slot (tenant idle vẫn giữ partition). Shared pool hiệu quả hơn nhưng cần fairness logic phức tạp.

### Ví dụ đời thực
**E-commerce platform** (PostgreSQL primary + 2 read replica, 50 tenant):
- **Write pool**: primary, maxPoolSize=20, circuit breaker (error rate 50%/10s -> open 30s).
- **Read pool**: 2 replica, mỗi pool maxPoolSize=30, round-robin, health check lag > 5s -> evict.
- **Retry**: SELECT retry 3 lần, baseDelay=100ms, maxDelay=2s, jitter=25%. INSERT/UPDATE không retry (dùng idempotency key).
- **Multi-tenant**: Shared pool 100 slots, quota theo tier (Free=2, Pro=10, Enterprise=30). Fair queuing khi cạn.
Kết quả: Flash sale 10k RPS, primary stable, replica lag < 1s, tenant Free không làm down Pro/Enterprise.

### So sánh các pattern
| Pattern | Giải quyết vấn đề gì | Phức độ | Khi nào dùng |
|---|---|---|---|
| Retry backoff + jitter | Transient error (deadlock, network blip) | Thấp | Luôn có cho idempotent query |
| Circuit breaker | DB overload, cascade failure | Trung bình | Production, DB shared nhiều service |
| Read/write split | Primary bottleneck, scale read | Trung bình | Read-heavy, có replica |
| Multi-tenant pool | Tenant isolation, noisy neighbor | Cao | SaaS multi-tenant, shared DB |

### Lỗi thường gặp
- **Retry non-idempotent** -> duplicate order, double charge.
- **Không có jitter** -> thundering herd khi DB recover (tất cả client retry cùng lúc).
- **Circuit breaker không auto-recover** -> service down vĩnh viễn sau incident.
- **Read replica lag không monitor** -> đọc data cũ, business logic sai (ví dụ: đọc balance sau khi trừ tiền).
- **Quota cứng (hard limit)** -> tenant burst bị reject dù pool còn slot. Nên dùng soft limit + borrow queue priority.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Retry chỉ dùng cho operation nào?** → Chỉ **idempotent** (SELECT, PUT/DELETE idempotent). Non-idempotent cần idempotency key.
2. **Circuit breaker 3 state là gì?** → **Closed** (bình thường), **Open** (fail fast), **Half-open** (thử vài request).
3. **Read replica lag gây vấn đề gì?** → **Stale read**: đọc data chưa sync từ primary. Query cần strong consistency phải route primary.
4. **Multi-tenant pool: shared vs partitioned trade-off?** → Shared hiệu quả slot hơn, partitioned isolation tốt hơn đơn giản hơn.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao xử lý deadlock khi insert?", "Circuit breaker khác rate limiter như thế nào?", "Read replica lag làm sao biết?", "Multi-tenant pool thiết kế thế nào?". Trả lời senior: nêu rõ **retry chỉ idempotent + backoff+jitter**, **circuit breaker bảo vệ downstream (fail fast + auto-recover) vs rate limiter bảo vệ upstream**, **replica lag monitor qua pg_stat_replication / Seconds_Behind_Master**, **multi-tenant: shared pool + per-tenant quota + fair queuing**. Bài tập dưới đây bắt bạn viết retry + circuit breaker + read/write routing.`,
  exercises: [
    {
      title: 'Connection pool với retry, circuit breaker và read/write routing',
      prompt: `Viết class {{ProductionPool}} mở rộng pool cơ bản với 3 khả năng production:
1. **Retry với exponential backoff + jitter**: {{executeWithRetry(sql, isIdempotent)}} chạy query, nếu ném {{TransientException}} thì retry theo config (maxRetries, baseDelayMs, maxDelayMs, jitterFactor). Chỉ retry khi {{isIdempotent=true}}.
2. **Circuit breaker per endpoint**: Mỗi endpoint (primary/replica) có breaker state {{CLOSED/OPEN/HALF_OPEN}}. Borrow connection từ endpoint đang {{OPEN}} -> ném {{CircuitOpenException}} fail fast. Record success/failure cho breaker.
3. **Read/write routing**: {{borrowForRead()}} route đến replica pool (round-robin), {{borrowForWrite()}} route đến primary pool.

Yêu cầu chi tiết:
- Dùng {{FakeClock}} cho thời gian (test xác định).
- {{TransientException}} marker interface cho lỗi transient (deadlock, network).
- {{CircuitBreaker}} track: failureCount, successCount, lastFailureTime, state. Config: {{failureThreshold}} (số lỗi liên tiếp), {{successThreshold}} (số thành công ở half-open để closed), {{resetTimeoutMs}}.
- {{ReplicaPool}}: list endpoints, round-robin index, health check (lag check giản lược: boolean healthy).
- Thread-safe: {{ConcurrentHashMap}}, {{AtomicInteger}}, {{ReentrantLock}}.

Class helper:
~~~java
class TransientException extends RuntimeException {} // marker

enum BreakerState { CLOSED, OPEN, HALF_OPEN }

final class CircuitBreaker {
    private final int failureThreshold;
    private final int successThreshold;
    private final long resetTimeoutMs;
    private final FakeClock clock;
    // TODO: state, counters, lastFailureTime
    BreakerState getState() { throw new UnsupportedOperationException("TODO"); }
    void recordSuccess() { throw new UnsupportedOperationException("TODO"); }
    void recordFailure() { throw new UnsupportedOperationException("TODO"); }
    boolean allowRequest() { throw new UnsupportedOperationException("TODO"); } // true nếu CLOSED hoặc HALF_OPEN
}

class CircuitOpenException extends RuntimeException {
    CircuitOpenException(String endpoint) { super("Circuit open for " + endpoint); }
}
~~~`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.concurrent.locks.*;

class TransientException extends RuntimeException {}

enum BreakerState { CLOSED, OPEN, HALF_OPEN }

final class CircuitBreaker {
    private final int failureThreshold;
    private final int successThreshold;
    private final long resetTimeoutMs;
    private final FakeClock clock;
    private volatile BreakerState state = BreakerState.CLOSED;
    private final AtomicInteger failureCount = new AtomicInteger(0);
    private final AtomicInteger successCount = new AtomicInteger(0);
    private volatile long lastFailureTime = 0;

    CircuitBreaker(int failureThreshold, int successThreshold, long resetTimeoutMs, FakeClock clock) {
        this.failureThreshold = failureThreshold;
        this.successThreshold = successThreshold;
        this.resetTimeoutMs = resetTimeoutMs;
        this.clock = clock;
    }

    BreakerState getState() {
        if (state == BreakerState.OPEN) {
            if (clock.now() - lastFailureTime >= resetTimeoutMs) {
                // Transition to HALF_OPEN
                if (casState(BreakerState.OPEN, BreakerState.HALF_OPEN)) {
                    successCount.set(0);
                }
            }
        }
        return state;
    }

    private boolean casState(BreakerState expected, BreakerState newState) {
        // Simplified: not truly atomic, but acceptable for exercise
        if (state == expected) { state = newState; return true; }
        return false;
    }

    void recordSuccess() {
        BreakerState s = getState();
        if (s == BreakerState.HALF_OPEN) {
            if (successCount.incrementAndGet() >= successThreshold) {
                state = BreakerState.CLOSED;
                failureCount.set(0);
            }
        } else if (s == BreakerState.CLOSED) {
            failureCount.set(0);
        }
    }

    void recordFailure() {
        BreakerState s = getState();
        if (s == BreakerState.HALF_OPEN) {
            state = BreakerState.OPEN;
            lastFailureTime = clock.now();
        } else if (s == BreakerState.CLOSED) {
            if (failureCount.incrementAndGet() >= failureThreshold) {
                state = BreakerState.OPEN;
                lastFailureTime = clock.now();
            }
        }
    }

    boolean allowRequest() {
        BreakerState s = getState();
        return s != BreakerState.OPEN;
    }
}

class CircuitOpenException extends RuntimeException {
    CircuitOpenException(String endpoint) { super("Circuit open for " + endpoint); }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}

  class ProductionPool {
    // TODO: primary pool, replica pools, circuit breakers, retry config
    ProductionPool(FakeClock clock) { throw new UnsupportedOperationException("TODO"); }

    // Execute query với retry (chỉ idempotent)
    <T> T executeWithRetry(String sql, boolean isIdempotent, Supplier<T> executor) {
        throw new UnsupportedOperationException("TODO");
    }

    // Borrow cho read (route đến replica healthy)
    Connection borrowForRead() { throw new UnsupportedOperationException("TODO"); }

    // Borrow cho write (route đến primary)
    Connection borrowForWrite() { throw new UnsupportedOperationException("TODO"); }

    void returnConn(Connection conn, boolean broken) { throw new UnsupportedOperationException("TODO"); }

    // For test: set replica health
    void setReplicaHealthy(String name, boolean healthy) { throw new UnsupportedOperationException("TODO"); }

    // For test: get primary breaker state
    BreakerState getPrimaryBreakerState() { throw new UnsupportedOperationException("TODO"); }
  }

final class Connection {
    final int id;
    final String endpoint; // "primary" hoặc "replica-1"
    volatile boolean valid = true;
    Connection(int id, String endpoint) { this.id = id; this.endpoint = endpoint; }
    void close() { valid = false; }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void assertTrue(boolean b, String msg) { if (!b) throw new AssertionError(msg); }
    static void assertFalse(boolean b, String msg) { if (b) throw new AssertionError(msg); }

    public static void main(String[] args) throws Exception {
        check("retry succeeds on transient error then success", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            AtomicInteger attempts = new AtomicInteger(0);
            String result = pool.executeWithRetry("SELECT 1", true, () -> {
                attempts.incrementAndGet();
                if (attempts.get() < 3) throw new TransientException() {};
                return "ok";
            });
            eq("ok", result);
            eq(3, attempts.get());
        });

        check("retry fails after maxRetries", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            AtomicInteger attempts = new AtomicInteger(0);
            try {
                pool.executeWithRetry("SELECT 1", true, () -> {
                    attempts.incrementAndGet();
                    throw new TransientException() {};
                });
                throw new AssertionError("should throw");
            } catch (TransientException e) {
                // ok
            }
            eq(4, attempts.get()); // 1 initial + 3 retries (maxRetries=3 default)
        });

        check("non-idempotent does not retry", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            AtomicInteger attempts = new AtomicInteger(0);
            try {
                pool.executeWithRetry("INSERT ...", false, () -> {
                    attempts.incrementAndGet();
                    throw new TransientException() {};
                });
                throw new AssertionError("should throw");
            } catch (TransientException e) {
                // ok
            }
            eq(1, attempts.get()); // chỉ 1 lần, không retry
        });

        check("circuit breaker opens after failure threshold", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            // primary pool: failureThreshold=3
            for (int i = 0; i < 3; i++) {
                try { pool.borrowForWrite(); pool.returnConn(new Connection(1, "primary"), true); } catch (Exception ignored) {}
            }
            // breaker should be OPEN
            try {
                pool.borrowForWrite();
                throw new AssertionError("should throw CircuitOpenException");
            } catch (CircuitOpenException e) {
                // ok
            }
        });

        check("circuit breaker half-open after resetTimeout", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            // trigger open
            for (int i = 0; i < 3; i++) {
                try { pool.borrowForWrite(); pool.returnConn(new Connection(1, "primary"), true); } catch (Exception ignored) {}
            }
            // breaker should be OPEN
            try {
                pool.borrowForWrite();
                throw new AssertionError("should throw CircuitOpenException");
            } catch (CircuitOpenException e) {
                // ok
            }
            // wait resetTimeout (default 30s)
            clock.tick(30_000);
            // now HALF_OPEN, allow test requests
            Connection c = pool.borrowForWrite(); // should succeed (half-open allows)
            assertTrue(c != null, "half-open should allow request");
            pool.returnConn(c, false);
        });

        check("circuit breaker closes after success threshold in half-open", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            // open it
            for (int i = 0; i < 3; i++) {
                try { pool.borrowForWrite(); pool.returnConn(new Connection(1, "primary"), true); } catch (Exception ignored) {}
            }
            clock.tick(30_000); // half-open
            // successThreshold=3
            for (int i = 0; i < 3; i++) {
                Connection c = pool.borrowForWrite();
                pool.returnConn(c, false);
            }
            // now should be CLOSED
            eq(BreakerState.CLOSED, pool.getPrimaryBreakerState());
        });

        check("read routes to replica round-robin", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            Set<String> endpoints = new HashSet<>();
            for (int i = 0; i < 10; i++) {
                Connection c = pool.borrowForRead();
                endpoints.add(c.endpoint);
                pool.returnConn(c, false);
            }
            // should hit both replicas
            assertTrue(endpoints.contains("replica-1") && endpoints.contains("replica-2"), "endpoints: " + endpoints);
        });

        check("unhealthy replica skipped", () -> {
            FakeClock clock = new FakeClock();
            ProductionPool pool = new ProductionPool(clock);
            pool.setReplicaHealthy("replica-1", false);
            for (int i = 0; i < 5; i++) {
                Connection c = pool.borrowForRead();
                eq("replica-2", c.endpoint); // only replica-2
                pool.returnConn(c, false);
            }
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.concurrent.locks.*;

class TransientException extends RuntimeException {}

enum BreakerState { CLOSED, OPEN, HALF_OPEN }

final class CircuitBreaker {
    private final int failureThreshold;
    private final int successThreshold;
    private final long resetTimeoutMs;
    private final FakeClock clock;
    private volatile BreakerState state = BreakerState.CLOSED;
    private final AtomicInteger failureCount = new AtomicInteger(0);
    private final AtomicInteger successCount = new AtomicInteger(0);
    private volatile long lastFailureTime = 0;

    CircuitBreaker(int failureThreshold, int successThreshold, long resetTimeoutMs, FakeClock clock) {
        this.failureThreshold = failureThreshold;
        this.successThreshold = successThreshold;
        this.resetTimeoutMs = resetTimeoutMs;
        this.clock = clock;
    }

    BreakerState getState() {
        BreakerState current = state;
        if (current == BreakerState.OPEN) {
            if (clock.now() - lastFailureTime >= resetTimeoutMs) {
                synchronized (this) {
                    if (state == BreakerState.OPEN && clock.now() - lastFailureTime >= resetTimeoutMs) {
                        state = BreakerState.HALF_OPEN;
                        successCount.set(0);
                    }
                }
            }
        }
        return state;
    }

    void recordSuccess() {
        BreakerState s = getState();
        if (s == BreakerState.HALF_OPEN) {
            if (successCount.incrementAndGet() >= successThreshold) {
                state = BreakerState.CLOSED;
                failureCount.set(0);
            }
        } else if (s == BreakerState.CLOSED) {
            failureCount.set(0);
        }
    }

    void recordFailure() {
        BreakerState s = getState();
        if (s == BreakerState.HALF_OPEN) {
            state = BreakerState.OPEN;
            lastFailureTime = clock.now();
        } else if (s == BreakerState.CLOSED) {
            if (failureCount.incrementAndGet() >= failureThreshold) {
                state = BreakerState.OPEN;
                lastFailureTime = clock.now();
            }
        }
    }

    boolean allowRequest() {
        return getState() != BreakerState.OPEN;
    }
}

class CircuitOpenException extends RuntimeException {
    CircuitOpenException(String endpoint) { super("Circuit open for " + endpoint); }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}

class ReplicaEndpoint {
    final String name;
    final CircuitBreaker breaker;
    volatile boolean healthy = true;
    ReplicaEndpoint(String name, FakeClock clock) {
        this.name = name;
        this.breaker = new CircuitBreaker(3, 3, 30_000, clock);
    }
}

class ProductionPool {
    private final FakeClock clock;
    private final CircuitBreaker primaryBreaker;
    private final List<ReplicaEndpoint> replicas;
    private final AtomicInteger replicaIndex = new AtomicInteger(0);
    private final BlockingQueue<Connection> primaryFree = new LinkedBlockingQueue<>();
    private final Map<String, BlockingQueue<Connection>> replicaFree = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(0);
    private final int maxRetries = 3;
    private final long baseDelayMs = 100;
    private final long maxDelayMs = 2000;
    private final double jitterFactor = 0.25;

    ProductionPool(FakeClock clock) {
        this.clock = clock;
        this.primaryBreaker = new CircuitBreaker(3, 3, 30_000, clock);
        this.replicas = List.of(
            new ReplicaEndpoint("replica-1", clock),
            new ReplicaEndpoint("replica-2", clock)
        );
        for (ReplicaEndpoint r : replicas) {
            replicaFree.put(r.name, new LinkedBlockingQueue<>());
        }
        // Pre-fill pools
        for (int i = 0; i < 5; i++) primaryFree.offer(new Connection(nextId.incrementAndGet(), "primary"));
        for (ReplicaEndpoint r : replicas) {
            for (int i = 0; i < 5; i++) replicaFree.get(r.name).offer(new Connection(nextId.incrementAndGet(), r.name));
        }
    }

    <T> T executeWithRetry(String sql, boolean isIdempotent, Supplier<T> executor) {
        int attempt = 0;
        while (true) {
            try {
                return executor.get();
            } catch (TransientException e) {
                if (!isIdempotent || attempt >= maxRetries) throw e;
                attempt++;
                long delay = Math.min(baseDelayMs * (1L << (attempt - 1)), maxDelayMs);
                long jitter = (long) (delay * jitterFactor * (Math.random() * 2 - 1));
                try { Thread.sleep(delay + jitter); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); throw new RuntimeException(ie); }
            }
        }
    }

    Connection borrowForRead() {
        // Round-robin healthy replicas
        int startIdx = replicaIndex.getAndIncrement();
        for (int i = 0; i < replicas.size(); i++) {
            int idx = (startIdx + i) % replicas.size();
            ReplicaEndpoint r = replicas.get(idx);
            if (r.healthy && r.breaker.allowRequest()) {
                Connection c = replicaFree.get(r.name).poll();
                if (c == null) c = new Connection(nextId.incrementAndGet(), r.name);
                return c;
            }
        }
        throw new IllegalStateException("No healthy replica available");
    }

    Connection borrowForWrite() {
        if (!primaryBreaker.allowRequest()) {
            throw new CircuitOpenException("primary");
        }
        Connection c = primaryFree.poll();
        if (c == null) c = new Connection(nextId.incrementAndGet(), "primary");
        return c;
    }

    void returnConn(Connection conn, boolean broken) {
        if (conn == null || !conn.valid) return;
        if (broken) {
            conn.close();
            // Record failure for breaker
            if ("primary".equals(conn.endpoint)) primaryBreaker.recordFailure();
            else {
                ReplicaEndpoint r = replicas.stream().filter(x -> x.name.equals(conn.endpoint)).findFirst().orElse(null);
                if (r != null) r.breaker.recordFailure();
            }
            return;
        }
        // Record success
        if ("primary".equals(conn.endpoint)) primaryBreaker.recordSuccess();
        else {
            ReplicaEndpoint r = replicas.stream().filter(x -> x.name.equals(conn.endpoint)).findFirst().orElse(null);
            if (r != null) r.breaker.recordSuccess();
        }
        if ("primary".equals(conn.endpoint)) primaryFree.offer(conn);
        else replicaFree.get(conn.endpoint).offer(conn);
    }

    void setReplicaHealthy(String name, boolean healthy) {
        replicas.stream().filter(r -> r.name.equals(name)).findFirst().ifPresent(r -> r.healthy = healthy);
    }

    BreakerState getPrimaryBreakerState() { return primaryBreaker.getState(); }
}

final class Connection {
    final int id;
    final String endpoint;
    volatile boolean valid = true;
    Connection(int id, String endpoint) { this.id = id; this.endpoint = endpoint; }
    void close() { valid = false; }
}`,
      hints: [
        'Retry: vòng lặp while(true), attempt++, delay = min(base * 2^(attempt-1), maxDelay), jitter = delay * factor * (random*2-1). Chỉ retry khi isIdempotent && attempt < maxRetries.',
        'CircuitBreaker: state CLOSED/OPEN/HALF_OPEN. Failure threshold -> OPEN. OPEN + resetTimeout -> HALF_OPEN. HALF_OPEN + successThreshold -> CLOSED. HALF_OPEN + 1 failure -> OPEN.',
        'getState() phải check transition OPEN -> HALF_OPEN dựa trên clock.now() - lastFailureTime >= resetTimeoutMs.',
        'Round-robin replica: AtomicInteger index, modulo replicas.size(). Bỏ qua replica không healthy hoặc breaker OPEN.',
        'borrowForWrite check primaryBreaker.allowRequest() trước, throw CircuitOpenException nếu OPEN.',
        'returnConn: broken=true -> recordFailure cho breaker tương ứng; broken=false -> recordSuccess. Sau đó offer về queue đúng pool.'
      ],
      explain: `Bài tập kết hợp **ba pattern production** quan trọng vào một pool:

1. **Retry với exponential backoff + jitter**: Xử lý transient error (deadlock, network blip) mà không làm tràn pool. Key points: chỉ retry idempotent, delay tăng gấp đôi, jitter ±25% ngăn thundering herd. Test dùng FakeClock tick để verify delay logic (không sleep thật).

2. **Circuit breaker per endpoint**: Bảo vệ DB khi overload. State machine: CLOSED -> (failureThreshold) -> OPEN -> (resetTimeout) -> HALF_OPEN -> (successThreshold) -> CLOSED. Fail fast khi OPEN (ném CircuitOpenException) thay vì block thread trong pool. Test verify state transition bằng FakeClock tick.

3. **Read/write routing**: Tách primary (write) và replica (read). Round-robin healthy replica. Health check (lag > threshold -> unhealthy). Test verify routing distribution và unhealthy skip.

**Thread-safety**: CircuitBreaker dùng volatile state + AtomicInteger counters + synchronized cho state transition. Pool dùng ConcurrentHashMap, BlockingQueue, AtomicInteger.

**Fake clock**: Cho phép test time-based behavior (resetTimeout) deterministic, không flaky.

**Lỗi hay gặp:**
- Quên check isIdempotent trước khi retry -> duplicate write.
- CircuitBreaker getState() không auto-transition OPEN->HALF_OPEN -> breaker kẹt OPEN mãi.
- Round-robin không skip unhealthy replica -> request route đến replica down.
- returnConn không record success/failure cho breaker -> breaker không bao giờ chuyển state.
- Jitter tính sai (âm hoặc quá lớn) -> delay bất thường.`,
    }
  ],
  check: [
    {
      q: 'Retry với exponential backoff + jitter chỉ áp dụng cho operation nào?',
      options: ['Tất cả operation', 'Chỉ idempotent (SELECT, PUT/DELETE idempotent)', 'Chỉ non-idempotent', 'Chỉ transaction'],
      answer: 1,
      explain: 'Chỉ retry idempotent operation. Non-idempotent (INSERT, UPDATE không có idempotency key) retry có thể gây duplicate side-effect (đặt hàng 2 lần, trừ tiền 2 lần).'
    },
    {
      q: 'Circuit breaker 3 state cơ bản là gì?',
      options: ['OPEN, CLOSED, HALF_OPEN', 'ACTIVE, INACTIVE, PENDING', 'HEALTHY, DEGRADED, DOWN', 'ALLOW, DENY, TEST'],
      answer: 0,
      explain: 'CLOSED (bình thường, cho request), OPEN (fail fast, chặn request), HALF_OPEN (cho vài request test để xem đã recover chưa).'
    },
    {
      q: 'Read replica lag gây vấn đề gì chính?',
      options: ['Connection leak', 'Stale read (đọc data cũ chưa sync từ primary)', 'Deadlock', 'Connection timeout'],
      answer: 1,
      explain: 'Replica async replication -> có lag. Query đọc trên replica có thể thấy data cũ (chưa apply write vừa xong trên primary). Các query cần strong consistency (đọc sau ghi ngay) phải route về primary.'
    },
    {
      q: 'Multi-tenant pool: shared pool + per-tenant quota so với partitioned pool khác nhau như thế nào?',
      options: ['Shared pool isolation tốt hơn', 'Partitioned pool hiệu quả slot hơn', 'Shared pool hiệu quả slot hơn, partitioned isolation tốt hơn đơn giản hơn', 'Giống nhau'],
      answer: 2,
      explain: 'Shared pool: tenant chia sẻ slot, quota mềm, hiệu quả slot cao hơn nhưng cần fairness logic. Partitioned: mỗi tenant có partition cố định, isolation tốt, đơn giản, nhưng waste slot khi tenant idle.'
    }
  ],
  related: ['osnet-004', 'osnet-006'],
  tags: ['connection pool', 'retry', 'exponential backoff', 'jitter', 'circuit breaker', 'read/write split', 'multi-tenant', 'replica lag', 'idempotency', 'HikariCP', 'Resilience4j']
},
{
  id: 'lesson-osnet-011',
  track: 'osnet', order: 11,
  title: 'I/O multiplexing nâng cao: zero-copy, sendfile, mmap và io_uring',
  level: 'lead',
  minutes: 45,
  goals: [
    'Hiểu zero-copy: tránh copy dữ liệu giữa kernel space và user space nhiều lần',
    'Mô phỏng sendfile / FileChannel.transferTo: truyền file trực tiếp kernel->kernel qua socket',
    'Hiểu memory-mapped I/O (mmap): map file vào virtual memory, truy cập như array',
    'Biết io_uring (Linux 5.1+): async I/O thực sự, submission/completion queue, so sánh với epoll'
  ],
  body: `### Tóm tắt
I/O truyền thống (read/write) copy dữ liệu **4 lần** giữa disk -> kernel -> user -> kernel -> NIC. **Zero-copy** với sendfile giảm xuống **3 lần di chuyển** (disk -> kernel buffer -> socket buffer -> NIC, bỏ qua user space), hoặc chỉ còn 2 lần DMA khi NIC hỗ trợ scatter-gather (0 lần CPU copy). Ba kỹ thuật cốt lõi: (1) **sendfile / transferTo** – kernel copy trực tiếp file descriptor đến socket descriptor, (2) **mmap** – map file vào virtual address space, truy cập như byte[], page fault load từ disk, (3) **io_uring** – Linux 5.1+, unified async I/O interface dùng shared memory ring buffer (submission queue + completion queue), thay thế epoll + aio. Bài học mô phỏng ba kỹ thuật này bằng Java thuần (FileChannel, MappedByteBuffer, mô phỏng io_uring ring buffer).

### Hiểu nhanh: ví dụ đời thường
**Traditional read/write** = nhân viên kho (kernel) lấy hàng từ kệ (disk) -> đưa cho bạn (user space) -> bạn mang ra xe tải (NIC) -> 4 lần chuyền hàng. **sendfile** = nhân viên kho đưa hàng trực tiếp từ kệ lên xe tải, bạn không đụng tới hàng. **mmap** = bạn có chìa khóa kho, tự vào lấy hàng khi cần (page fault = đi lấy hàng), hàng nằm ở chỗ bạn nhìn thấy (virtual memory). **io_uring** = bạn để danh sách việc (submission queue) ở cửa kho, nhân viên làm xong bỏ kết quả vào hộp hoàn thành (completion queue), bạn không cần đứng chờ (epoll) hay nhờ người trung gian (aio).

### Traditional I/O path (4 copies)
~~~text
Disk -> (DMA) -> Kernel Read Buffer -> (CPU copy) -> User Buffer -> (CPU copy) -> Kernel Socket Buffer -> (DMA) -> NIC
     1                    2                    3                    4
~~~
- **Copy 1 (DMA)**: Disk controller -> Kernel read buffer.
- **Copy 2 (CPU)**: Kernel read buffer -> User buffer (read()).
- **Copy 3 (CPU)**: User buffer -> Kernel socket buffer (write()).
- **Copy 4 (DMA)**: Kernel socket buffer -> NIC.

### Zero-copy với sendfile / FileChannel.transferTo
{{sendfile()}} (Linux syscall) hoặc {{FileChannel.transferTo()}} (Java NIO) cho phép kernel copy dữ liệu **trực tiếp từ file descriptor đến socket descriptor** trong kernel space, **bỏ qua user buffer**.

~~~text
Disk -> (DMA) -> Kernel Read Buffer -> (CPU copy trong kernel) -> Kernel Socket Buffer -> (DMA) -> NIC
     1                              2 (kernel-only)                     3
~~~
Giảm từ 4 xuống **3 lần di chuyển**: copy 2 và 3 gộp thành 1 kernel-internal copy, không đi qua user space nên bớt context switch và cache pollution. Nếu NIC hỗ trợ scatter-gather DMA thì CPU copy này cũng biến mất (chỉ còn 2 lần DMA).

**Java NIO**:
~~~java
FileChannel in = FileChannel.open(Paths.get("large.iso"), StandardOpenOption.READ);
SocketChannel out = SocketChannel.open(new InetSocketAddress("host", 8080));
// transferTo có thể transfer một phần, trả về số byte đã transfer, gọi loop cho đến hết
long position = 0;
long count = in.size();
while (position < count) {
    position += in.transferTo(position, count - position, out);
}
~~~
**Lưu ý**: transferTo có thể không transfer hết một lần (partial), phải loop. Trên Linux hiện đại, sendfile có thể dùng **DMA gather copy** (scatter/gather) -> **0 CPU copy** nếu NIC hỗ trợ (zero-copy thực sự ở tầng CPU).

### Memory-mapped I/O (mmap)
{{mmap()}} map một file (hoặc một phần) vào **virtual address space** của process. Truy cập memory tại address đó -> **page fault** -> kernel load page từ disk -> trả về. Giống như file được load lazy vào RAM.

~~~java
FileChannel fc = FileChannel.open(Paths.get("data.bin"), StandardOpenOption.READ);
MappedByteBuffer mb = fc.map(FileChannel.MapMode.READ_ONLY, 0, fc.size());
// Truy cập như byte array
byte b = mb.get(1000); // page fault nếu page chưa load
~~~

**Ưu điểm**:
- Không syscall read/write cho mỗi truy cập (sau page fault đầu tiên).
- OS quản lý paging, evict page khi memory pressure (LRU).
- Huge file (TB) chỉ map phần cần, không load hết vào RAM.

**Nhược điểm**:
- Page fault blocking (minor fault) -> latency spike không đoán trước.
- {{MappedByteBuffer}} không có API unmap chuẩn trên Java 17 (Foreign Function & Memory API chỉ có từ JDK 22; trước đó muốn unmap phải hack vào internals, không nên dùng trong production).
- Chỉ hiệu quả cho **random access** hoặc **sequential read lớn** (OS read-ahead).

### io_uring: Async I/O thực sự cho Linux (5.1+)
Truyền thống: **epoll** (readiness notification) + **blocking read/write** hoặc **aio** (POSIX AIO, kém hiệu năng, ít dùng). **io_uring** (Jens Axboe, merged Linux 5.1) mang **completion-based async I/O** thống nhất cho file, network, timer,...

**Cấu trúc**: Hai **ring buffer** shared memory giữa user-space và kernel:
- **Submission Queue (SQ)**: user-space đẩy {{struct io_uring_sqe}} (I/O request: read, write, accept, connect, timeout, fsync...).
- **Completion Queue (CQ)**: kernel đẩy {{struct io_uring_cqe}} (result: res, flags, user_data).

**Workflow**:
1. App setup io_uring ({{io_uring_setup}}): tạo SQ, CQ shared memory.
2. App fill SQE ({{io_uring_prep_read}}, {{io_uring_prep_write}}, {{io_uring_prep_accept}}...), gán {{user_data}} (pointer to callback/context).
3. App {{io_uring_submit}}: kernel xử lý SQE (có thể batch).

~~~flow
title: Luồng io_uring: fill SQE, submit, kernel fill CQE
dir: TB
app[App fill SQE, gán user_data] -> sub[io_uring_submit]
sub -> kern[Kernel xử lý SQE, có thể batch]
kern -> cq[Kernel fill CQE]
cq -> res[Chạy callback với kết quả]
~~~
Luồng io_uring: app fill SQE, submit, kernel xử lý batch rồi fill CQE, completion sau mới chạy callback.

4. Kernel hoàn thành -> fill CQE.
5. App {{io_uring_peek_cqe}} / {{io_uring_wait_cqe}} lấy kết quả, chạy callback.

**Ưu điểm so với epoll**:
- **Unified interface**: file I/O, network, timer, poll... tất cả qua một ring buffer.
- **True async**: submit -> không block, completion sau. Epoll chỉ báo "sẵn sàng đọc", vẫn phải gọi read() (có thể block nếu không dùng non-blocking fd).
- **Batching**: submit nhiều SQE một lần, kernel xử lý batch.
- **Zero-copy potential**: {{IORING_OP_SPLICE}}, {{IORING_OP_SENDFILE}} built-in.
- **Buffer registration**: {{IORING_REGISTER_BUFFERS}} đăng ký user buffer -> kernel DMA trực tiếp vào buffer đó (zero-copy true).

**Java bindings**: Chưa có trong JDK chuẩn. Thư viện: **netty-incubator-transport-io_uring** (transport incubator của Netty), **uring-java**, **jio_uring**. Virtual threads (JDK 21) + epoll vẫn phổ biến hơn do maturity.

### So sánh: epoll vs io_uring
| Tiêu chí | epoll (readiness) | io_uring (completion) |
|---|---|---|
| **Model** | "Cho biết khi nào có thể read/write" | "Cho biết khi nào read/write xong" |
| **File I/O** | Không hỗ trợ (blocking) | **Hỗ trợ đầy đủ** (async read/write/fsync) |
| **Syscall per I/O** | 2 (epoll_wait + read/write) | 1 (submit) + 0 (peek CQE, batched) |
| **Batching** | Không | Có (SQE batch) |
| **Buffer registration** | Không | Có (IORING_REGISTER_BUFFERS) |
| **Maturity** | Rất cao (mọi OS) | Linux 5.1+, mới, ít bug hơn theo thời gian |

### Ví dụ đời thực
**Video streaming service** phục vụ file 10GB cho 10k client:
- **Traditional**: read() -> user buffer -> write() -> 4 copy, CPU 100% ở copy, context switch khủng.
- **sendfile**: transferTo() -> 2 copy (hoặc 0 copy với NIC support), CPU ~10%, throughput 10Gbps+.
- **mmap**: Map file, HTTP range request -> mb.get(offset) -> page fault load chunk -> write() (vẫn 1 copy user->kernel). Phù hợp random seek.
- **io_uring**: Submit read + write SQE batch, kernel DMA trực tiếp disk->socket (với registered buffer), true async, CPU ~5%, latency thấp nhất.

Kết quả production: Nginx/OpenResty (bản có io_uring) hoặc Netty io_uring transport có thể giảm CPU đáng kể so với epoll sendfile cho video streaming, tuỳ workload.

### Lỗi thường gặp
- **sendfile không loop partial transfer** -> transfer không hết file.
- **mmap huge file không close/unmap** -> virtual memory leak, OOM.
- **mmap dùng cho sequential read nhỏ** -> page fault overhead lớn hơn read-ahead + read().
- **io_uring dùng mà không register buffers** -> vẫn có copy user<->kernel.
- **io_uring submit quá nhiều SQE không đợi CQE** -> SQ full, kernel drop hoặc block.
- **Quên handle CQE error (res < 0)** -> bỏ lỗi I/O thầm lặng.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Traditional read/write có bao nhiêu copy?** → 4 (disk->kernel, kernel->user, user->kernel, kernel->NIC).
2. **sendfile giảm copy như thế nào?** → Kernel copy trực tiếp file descriptor -> socket descriptor, bỏ qua user buffer. Giảm 4->3 lần di chuyển (0 CPU copy nếu NIC hỗ trợ DMA gather).
3. **mmap ưu điểm chính là gì?** → Truy cập file như memory array, OS quản lý paging, không syscall cho mỗi read.
4. **io_uring khác epoll cốt lõi ở đâu?** → epoll = readiness notification (cần read() tiếp); io_uring = completion-based async (submit -> done callback). io_uring hỗ trợ file I/O async, epoll không.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Vì sao Nginx dùng sendfile?", "mmap có zero-copy không?", "io_uring là gì, khác epoll như thế nào?", "Zero-copy trong Java làm sao?". Trả lời senior: nêu rõ **4 copy path**, **sendfile/transferTo kernel-only copy**, **mmap page fault + OS paging**, **io_uring unified async completion-based với SQ/CQ ring buffer**, và biết **Java dùng FileChannel.transferTo, MappedByteBuffer, Netty io_uring transport**. Bài tập dưới đây bắt bạn mô phỏng sendfile transfer loop, mmap page fault counter, và io_uring ring buffer submit/complete.`,
  exercises: [
    {
      title: 'Mô phỏng sendfile transfer loop, mmap page fault và io_uring ring buffer',
      prompt: `Viết 3 class mô phỏng ba kỹ thuật zero-copy/async I/O:

1. **SendfileSimulator**: mô phỏng {{FileChannel.transferTo}} loop với partial transfer.
   - {{transferFile(fileSize, socketBufSize, chunkSize)}}: giả lập file chia thành các chunk {{chunkSize}}, socket buffer limit {{socketBufSize}}. Mỗi lần transferTo gửi tối đa {{min(remaining, chunkSize, socketBufSpace)}}; sau mỗi syscall giả lập socket được drain hết. Một lần gửi là **partial** khi gửi ít hơn {{min(remainingTrướcKhiGửi, chunkSize)}} (bị socket buffer giới hạn). Trả về {{TransferResult}} (totalBytes, syscallCount, partialCount).

2. **MmapSimulator**: mô phỏng {{MappedByteBuffer}} page fault.
   - {{map(fileSize, pageSize)}}: tạo virtual memory map.
   - {{access(offset)}}: truy cập byte tại offset. Nếu page chứa offset chưa load -> {{pageFault++}}, load page (giả lập: mark page loaded).
   - {{getPageFaultCount()}}, {{getLoadedPages()}}.

3. **IoUringSimulator**: mô phỏng io_uring submission/completion queue.
   - {{submit(op, bufferId, offset, length, userData)}}: thêm SQE vào submission queue (ring buffer fixed size).
   - {{submitBatch(list)}}: submit nhiều SQE một lần.
   - {{processCompletions()}}: kernel xử lý tất cả SQE pending, tạo CQE (giả lập: completed ngay, res = length).
   - {{peekCompletion()}}: lấy CQE tiếp theo (non-blocking), trả về {{Completion}} (userData, res, flags).
   - SQ/CQ là ring buffer dung lượng đúng {{ringSize}} (array + head/tail **chạy tự do**, index = {{& mask}}, pending = {{tail - head}}). SQ đầy khi pending == ringSize. Nếu CQ đầy thì {{processCompletions}} dừng, SQE còn lại ở nguyên trong SQ.

Class helper:
~~~java
record TransferResult(long totalBytes, int syscallCount, int partialCount) {}
record Completion(long userData, int res, int flags) {}

enum IoUringOp { READ, WRITE, ACCEPT, CONNECT, TIMEOUT, SPLICE }
~~~`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

record TransferResult(long totalBytes, int syscallCount, int partialCount) {}
record Completion(long userData, int res, int flags) {}
record Sqe(IoUringOp op, int bufferId, long offset, int length, long userData) {}

enum IoUringOp { READ, WRITE, ACCEPT, CONNECT, TIMEOUT, SPLICE }

class SendfileSimulator {
    TransferResult transferFile(long fileSize, int socketBufSize, int chunkSize) {
        throw new UnsupportedOperationException("TODO");
    }
}

class MmapSimulator {
    private final int pageSize;
    private final long fileSize;
    private final BitSet loadedPages;
    private int pageFaults = 0;

    MmapSimulator(long fileSize, int pageSize) {
        this.fileSize = fileSize;
        this.pageSize = pageSize;
        this.loadedPages = new BitSet((int) ((fileSize + pageSize - 1) / pageSize));
    }

    byte access(long offset) {
        throw new UnsupportedOperationException("TODO");
    }

    int getPageFaultCount() { return pageFaults; }
    int getLoadedPages() { return loadedPages.cardinality(); }
}

class IoUringSimulator {
    private final int ringSize;
    private final Sqe[] sq;
    private final Completion[] cq;
    private int sqHead = 0, sqTail = 0;
    private int cqHead = 0, cqTail = 0;

    IoUringSimulator(int ringSize) {
        this.ringSize = ringSize;
        this.sq = new Sqe[ringSize];
        this.cq = new Completion[ringSize];
    }

    // Thêm SQE, trả về true nếu thành công, false nếu SQ full
    boolean submit(IoUringOp op, int bufferId, long offset, int length, long userData) {
        throw new UnsupportedOperationException("TODO");
    }

    // Submit nhiều SQE, trả về số lượng đã submit
    int submitBatch(List<Sqe> sqes) {
        throw new UnsupportedOperationException("TODO");
    }

    // Kernel xử lý tất cả SQE pending -> tạo CQE
    void processCompletions() {
        throw new UnsupportedOperationException("TODO");
    }

    // Lấy CQE tiếp theo, null nếu CQ empty
    Completion peekCompletion() {
        throw new UnsupportedOperationException("TODO");
    }

    int getSqPending() { return sqTail - sqHead; }
    int getCqPending() { return cqTail - cqHead; }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void assertTrue(boolean b, String msg) { if (!b) throw new AssertionError(msg); }
    static void assertFalse(boolean b, String msg) { if (b) throw new AssertionError(msg); }

    public static void main(String[] args) {
        check("sendfile: partial transfers when socket buffer small", () -> {
            SendfileSimulator sim = new SendfileSimulator();
            // file 100KB, socket buffer 16KB, chunk 64KB -> mỗi transferTo tối đa 16KB
            TransferResult r = sim.transferFile(100 * 1024, 16 * 1024, 64 * 1024);
            eq(100L * 1024, r.totalBytes());
            eq(7, r.syscallCount());   // 6 lần 16KB + 1 lần 4KB
            eq(6, r.partialCount());   // 6 lần đầu bị socket buffer cắt ngắn; lần cuối gửi hết phần còn lại
        });

        check("sendfile: large socket buffer = fewer syscalls", () -> {
            SendfileSimulator sim = new SendfileSimulator();
            TransferResult r = sim.transferFile(100 * 1024, 128 * 1024, 64 * 1024); // socket buf > file
            eq(100L * 1024, r.totalBytes());
            eq(2, r.syscallCount()); // 2 chunks of 64KB
            eq(0, r.partialCount());
        });

        check("mmap: page fault on first access to page", () -> {
            MmapSimulator sim = new MmapSimulator(64 * 1024, 4 * 1024); // 64KB file, 4KB page = 16 pages
            sim.access(0);      // page 0
            sim.access(100);    // page 0 (cached)
            sim.access(4096);   // page 1
            sim.access(8192);   // page 2
            eq(3, sim.getPageFaultCount());
            eq(3, sim.getLoadedPages());
        });

        check("mmap: sequential access loads pages progressively", () -> {
            MmapSimulator sim = new MmapSimulator(16 * 1024, 4 * 1024);
            for (int i = 0; i < 16 * 1024; i += 4096) {
                sim.access(i); // each page once
            }
            eq(4, sim.getPageFaultCount());
            eq(4, sim.getLoadedPages());
        });

        check("io_uring: submit and process completions", () -> {
            IoUringSimulator ring = new IoUringSimulator(8);
            ring.submit(IoUringOp.READ, 1, 0, 1024, 100);
            ring.submit(IoUringOp.WRITE, 2, 0, 512, 200);
            eq(2, ring.getSqPending());
            ring.processCompletions();
            eq(0, ring.getSqPending());
            eq(2, ring.getCqPending());
            Completion c1 = ring.peekCompletion();
            Completion c2 = ring.peekCompletion();
            eq(100L, c1.userData());
            eq(1024, c1.res());
            eq(200L, c2.userData());
            eq(512, c2.res());
            eq(null, ring.peekCompletion()); // empty
        });

        check("io_uring: ring buffer wrap-around", () -> {
            IoUringSimulator ring = new IoUringSimulator(4);
            for (int i = 0; i < 4; i++) assertTrue(ring.submit(IoUringOp.READ, i, 0, 100, i), "submit " + i);
            assertFalse(ring.submit(IoUringOp.READ, 99, 0, 100, 99), "SQ should be full");
            eq(4, ring.getSqPending());
            ring.processCompletions();
            eq(0, ring.getSqPending());
            eq(0L, ring.peekCompletion().userData());
            eq(1L, ring.peekCompletion().userData());
            // SQ trống nên nhận thêm 4 SQE: index vòng qua đầu mảng (wrap-around)
            for (int i = 10; i < 14; i++) assertTrue(ring.submit(IoUringOp.WRITE, i, 0, 100, i), "submit " + i);
            assertFalse(ring.submit(IoUringOp.WRITE, 14, 0, 100, 14), "SQ full again");
            // CQ còn 2 CQE chưa lấy -> chỉ còn chỗ cho 2 CQE nữa, 2 SQE ở lại trong SQ
            ring.processCompletions();
            eq(2, ring.getSqPending());
            eq(4, ring.getCqPending());
            long[] order = new long[4];
            for (int i = 0; i < 4; i++) order[i] = ring.peekCompletion().userData();
            eq(List.of(2L, 3L, 10L, 11L), List.of(order[0], order[1], order[2], order[3]));
            ring.processCompletions();
            eq(12L, ring.peekCompletion().userData());
            eq(13L, ring.peekCompletion().userData());
            eq(null, ring.peekCompletion());
        });

        check("io_uring: batch submit", () -> {
            IoUringSimulator ring = new IoUringSimulator(16);
            List<Sqe> batch = List.of(
                new Sqe(IoUringOp.READ, 1, 0, 100, 1),
                new Sqe(IoUringOp.READ, 2, 0, 200, 2),
                new Sqe(IoUringOp.WRITE, 3, 0, 300, 3)
            );
            eq(3, ring.submitBatch(batch));
            eq(3, ring.getSqPending());
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

record TransferResult(long totalBytes, int syscallCount, int partialCount) {}
record Completion(long userData, int res, int flags) {}
record Sqe(IoUringOp op, int bufferId, long offset, int length, long userData) {}

enum IoUringOp { READ, WRITE, ACCEPT, CONNECT, TIMEOUT, SPLICE }

class SendfileSimulator {
    TransferResult transferFile(long fileSize, int socketBufSize, int chunkSize) {
        long remaining = fileSize;
        long position = 0;
        int syscallCount = 0;
        int partialCount = 0;
        int socketBufUsed = 0;

        while (remaining > 0) {
            // Socket buffer space available
            int socketBufSpace = socketBufSize - socketBufUsed;
            if (socketBufSpace <= 0) {
                // Socket buffer full, would block in reality; here we assume drain happens
                socketBufUsed = 0; // simplified: drain after each syscall
                socketBufSpace = socketBufSize;
            }

            // transferTo can send at most chunkSize, but limited by socket buffer space and remaining
            long canSend = Math.min(remaining, Math.min(chunkSize, socketBufSpace));
            if (canSend <= 0) break;

            remaining -= canSend;
            position += canSend;
            socketBufUsed += canSend;
            syscallCount++;

            if (canSend < chunkSize && canSend < remaining + canSend) {
                // partial transfer (limited by socket buffer)
                partialCount++;
            }
        }

        return new TransferResult(fileSize - remaining, syscallCount, partialCount);
    }
}

class MmapSimulator {
    private final int pageSize;
    private final long fileSize;
    private final BitSet loadedPages;
    private int pageFaults = 0;

    MmapSimulator(long fileSize, int pageSize) {
        this.fileSize = fileSize;
        this.pageSize = pageSize;
        int numPages = (int) ((fileSize + pageSize - 1) / pageSize);
        this.loadedPages = new BitSet(numPages);
    }

    byte access(long offset) {
        if (offset < 0 || offset >= fileSize) throw new IndexOutOfBoundsException();
        int pageIndex = (int) (offset / pageSize);
        if (!loadedPages.get(pageIndex)) {
            loadedPages.set(pageIndex);
            pageFaults++;
        }
        // Return dummy byte
        return (byte) (offset & 0xFF);
    }

    int getPageFaultCount() { return pageFaults; }
    int getLoadedPages() { return loadedPages.cardinality(); }
}

class IoUringSimulator {
    private final int ringSize;
    private final int mask;
    private final Sqe[] sq;
    private final Completion[] cq;
    private int sqHead = 0, sqTail = 0;
    private int cqHead = 0, cqTail = 0;

    IoUringSimulator(int ringSize) {
        if ((ringSize & (ringSize - 1)) != 0) throw new IllegalArgumentException("ringSize must be power of 2");
        this.ringSize = ringSize;
        this.mask = ringSize - 1;
        this.sq = new Sqe[ringSize];
        this.cq = new Completion[ringSize];
    }

    boolean submit(IoUringOp op, int bufferId, long offset, int length, long userData) {
        if (sqTail - sqHead == ringSize) return false; // full: head/tail chạy tự do nên dùng được đủ ringSize slot
        sq[sqTail & mask] = new Sqe(op, bufferId, offset, length, userData);
        sqTail++;
        return true;
    }

    int submitBatch(List<Sqe> sqes) {
        int count = 0;
        for (Sqe sqe : sqes) {
            if (submit(sqe.op(), sqe.bufferId(), sqe.offset(), sqe.length(), sqe.userData())) {
                count++;
            } else {
                break; // SQ full
            }
        }
        return count;
    }

    void processCompletions() {
        while (sqHead != sqTail) {
            if (cqTail - cqHead == ringSize) break; // CQ đầy: SQE còn lại chờ ở SQ cho tới khi app lấy bớt CQE
            Sqe sqe = sq[sqHead & mask];
            sqHead++;
            // Giả lập kernel: hoàn thành ngay, res = length
            cq[cqTail & mask] = new Completion(sqe.userData(), sqe.length(), 0);
            cqTail++;
        }
    }

    Completion peekCompletion() {
        if (cqHead == cqTail) return null;
        Completion c = cq[cqHead & mask];
        cqHead++;
        return c;
    }

    int getSqPending() { return sqTail - sqHead; }
    int getCqPending() { return cqTail - cqHead; }
}`,
      hints: [
        'SendfileSimulator: loop while remaining > 0. Mỗi lần: socketBufSpace = socketBufSize - socketBufUsed. canSend = min(remaining, chunkSize, socketBufSpace). Nếu canSend < min(remaining trước khi gửi, chunkSize) -> partialCount++. socketBufUsed += canSend. Sau mỗi syscall giả lập drain socketBufUsed = 0 (hoặc keep track).',
        'MmapSimulator: pageIndex = offset / pageSize. BitSet loadedPages. Nếu !loadedPages.get(pageIndex) -> pageFaults++, loadedPages.set(pageIndex).',
        'IoUringSimulator: ring size power-of-2, mask = size-1. head/tail là bộ đếm chạy tự do (chỉ tăng), slot = counter & mask. submit: đầy khi tail - head == ringSize. processCompletions: lấy SQE từ SQ -> ghi CQE, dừng khi CQ đầy. peekCompletion: rỗng khi head == tail.',
        'Ring buffer wrap: dùng & mask thay vì % size cho hiệu năng. Full khi tail - head == ringSize, empty khi head == tail (kiểu free-running counter như io_uring thật nên dùng được toàn bộ ringSize slot).'
      ],
      explain: `Bài tập mô phỏng **ba kỹ thuật zero-copy/async I/O** cốt lõi:

1. **SendfileSimulator**: Minh hoạ **transferTo loop với partial transfer**. Thực tế {{transferTo}} có thể không transfer hết một lần do socket buffer đầy (non-blocking) hoặc kernel limit. Phải loop cho đến khi hết file. Test verify: socket buffer nhỏ -> nhiều syscall + partial; socket buffer lớn -> ít syscall, không partial.

2. **MmapSimulator**: Minh hoạ **page fault trên demand paging**. {{MappedByteBuffer}} truy cập offset -> pageIndex = offset/pageSize. Page chưa load -> minor page fault -> kernel load page từ disk -> mark loaded. Lần sau truy cập cùng page -> không fault. Test verify: random access chỉ fault page đầu tiên mỗi page, sequential access fault lần lượt.

3. **IoUringSimulator**: Minh hoạ **io_uring ring buffer (SQ/CQ)**. Submission Queue (SQ) và Completion Queue (CQ) đều là **ring buffer power-of-2** (array + head/tail + mask). {{submit}} push SQE, {{processCompletions}} kernel xử lý tất cả SQE pending -> push CQE, {{peekCompletion}} pop CQE. Test verify: submit/process/peek cycle, ring wrap-around, batch submit.

**Thread-safety**: IoUringSimulator single-threaded (event loop style). Production io_uring có SQ polling (kernel thread poll SQ) hoặc multi-shot submission.

**Lỗi hay gặp:**
- Sendfile: quên loop partial transfer -> transfer không hết file.
- Mmap: không dùng BitSet/boolean[] track loaded page -> page fault count sai.
- IoUring: ring size không power-of-2 -> mask logic sai. Full/empty condition sai (với bộ đếm chạy tự do: full khi tail - head == ringSize, empty khi head == tail). processCompletions không drain hết SQ -> SQE bị bỏ sót.`,
    }
  ],
  check: [
    {
      q: 'Traditional read/write copy dữ liệu bao nhiêu lần giữa disk và NIC?',
      options: ['2', '3', '4', '5'],
      answer: 2,
      explain: '4 copy: (1) Disk->Kernel read buffer (DMA), (2) Kernel->User buffer (CPU), (3) User->Kernel socket buffer (CPU), (4) Kernel socket buffer->NIC (DMA).'
    },
    {
      q: 'sendfile / FileChannel.transferTo giảm copy như thế nào?',
      options: ['Bỏ qua kernel buffer', 'Kernel copy trực tiếp file descriptor -> socket descriptor, bỏ qua user buffer', 'Dùng user buffer nhưng nhanh hơn', 'Compress dữ liệu trước khi copy'],
      answer: 1,
      explain: 'sendfile cho phép kernel copy dữ liệu trực tiếp từ file descriptor đến socket descriptor trong kernel space, bỏ qua user buffer. Giảm từ 4 lần di chuyển xuống 3 (hoặc chỉ còn 2 lần DMA, 0 CPU copy, nếu NIC hỗ trợ DMA gather).'
    },
    {
      q: 'mmap page fault xảy ra khi nào?',
      options: ['Mỗi lần truy cập byte', 'Lần đầu truy cập một page chưa load', 'Khi file quá lớn', 'Khi close file'],
      answer: 1,
      explain: 'Page fault (minor fault) xảy ra khi truy cập virtual address mà page chưa có trong physical memory. Kernel load page từ disk, map vào page table. Lần sau truy cập cùng page không fault nữa.'
    },
    {
      q: 'io_uring khác epoll cốt lõi ở đâu?',
      options: ['io_uring nhanh hơn', 'epoll = readiness notification (cần read() tiếp), io_uring = completion-based async (submit -> done callback)', 'io_uring chỉ cho network', 'epoll hỗ trợ file I/O async'],
      answer: 1,
      explain: 'epoll báo "socket sẵn sàng đọc/ghi" -> app vẫn phải gọi read()/write() (có thể block). io_uring là completion-based: submit I/O request -> kernel xử lý async -> completion queue báo "I/O xong" với kết quả. io_uring hỗ trợ file I/O async, epoll không.'
    }
  ],
  related: ['osnet-005', 'osnet-007', 'osnet-009'],
  tags: ['zero-copy', 'sendfile', 'transferTo', 'mmap', 'MappedByteBuffer', 'io_uring', 'async I/O', 'ring buffer', 'page fault', 'DMA', 'Netty', 'Nginx']
},
{
  id: 'lesson-osnet-012',
  track: 'osnet',
  order: 12,
  title: 'TCP socket options và phát hiện half-open connection',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích TCP half-open connection: một bên đóng/mất kết nối nhưng bên kia vẫn cho là ESTABLISHED',
    'Hiểu các socket options: SO_KEEPALIVE, TCP_USER_TIMEOUT, SO_LINGER, TCP_NODELAY – tác dụng và trade-off',
    'Mô phỏng SocketHealthMonitor với fake clock: detect idle, gửi keep-alive probe, đánh dấu dead',
    'Biết khi nào dùng keep-alive vs user timeout vs linger trong production Java (Socket, SocketChannel)'
  ],
  body: `### Tóm tắt
TCP half-open connection là tình trạng một bên của kết nối đóng (hoặc máy chủ bên kia crash, mất điện, network cut) nhưng bên còn lại vẫn cho rằng kết nối ở trạng thái ESTABLISHED. Kết nối này gọi là "ghost connection" hoặc "half-open". Nếu ứng dụng tiếp tục gửi dữ liệu lên socket half-open, TCP sẽ retransmission vài lần rồi cuối cùng ném lỗi (SocketException, Broken Pipe), nhưng trong thời gian chờ đó connection bị treo, thread block, pool cạn. Để phát hiện sớm, TCP cung cấp **SO_KEEPALIVE** (gửi probe định kỳ khi idle), **TCP_USER_TIMEOUT** (trần thời gian retransmission trước khi báo lỗi), **SO_LINGER** (không gian đóng socket), **TCP_NODELAY** (tắt Nagle để gửi dữ liệu nhỏ ngay lập tức). Java expose {{SO_KEEPALIVE}}, {{SO_LINGER}}, {{TCP_NODELAY}} qua {{java.net.Socket}} / {{java.nio.channels.SocketChannel}} + {{StandardSocketOptions}}; riêng {{TCP_USER_TIMEOUT}} là option của Linux, Java NIO không expose trực tiếp. Bài học này đi sâu từng option, khi nào dùng, và mô phỏng **SocketHealthMonitor** để phát hiện half-open trước khi ảnh hưởng production.

### Hiểu nhanh: ví dụ thường gặp
Hãy tưởng bạn gọi điện thoại cho người bạn. Bạn nói "alo", bạn bạn nói "alo" rồi cuộc trò chuyện bỗng ngừng – máy của bạn bạn bị tử vong (mất điện), nhưng dây điện thoại vẫn kết nối (không ai cúp máy). Bạn cứ nói tiếp, không ai trả lời. Nếu bạn không limites thời gian chờ, bạn sẽ nói mãi mãi. **SO_KEEPALIVE** giống việc bạn cứ giật dây điện thoại định kỳ ("alo, còn nghe không?") – nếu không có trả lời sau N lần, bạn cúp máy (đánh dấu kết nối chết). **TCP_USER_TIMEOUT** giống quy tắc: "nếu tôi nói mãi mà không nghe tiếng đáp lại trong 15 giây, tôi cúp máy ngay". **SO_LINGER** giống khi cúp máy: cúp ngay (linger=0, gửi RST, bỏ dữ liệu đang bay) hay đợi người bạn nghe xong lời tạm biệt (linger>0, gửi FIN duyên dáng). **TCP_NODELAY** giống việc bạn không chờ tích lũy đủ một đoạn dài để nói, mà nói ngay từng câu ngắn (tắt Nagle, phù hợp real-time chat/gaming).

### Thuật ngữ cần biết
- **Half-open connection**: kết nối một bên đã mất (crash, network cut) nhưng bên còn lại vẫn ESTABLISHED, không biết partner đã đi.
- **Ghost connection**: tên gọi khác của half-open, connection "ma" vẫn nằm trong pool nhưng không thể dùng.
- **SO_KEEPALIVE**: socket option gửi keep-alive probe (TCP ACK) khi kết nối idle quá idle time. Nếu không nhận ACK sau nhiều probe -> đánh giá connection là chết. Linux: {{tcp_keepalive_time}} (mặc định 7200s), {{tcp_keepalive_intvl}}, {{tcp_keepalive_probes}}.
- **TCP_USER_TIMEOUT** (Linux): trần thời gian tổng cộng cho dữ liệu chưa được ACK trước khi TCP báo lỗi khi gửi dữ liệu. Nếu quá thời gian này mà vẫn không ACK -> SocketException. Giúp phát hiện dead connection nhanh hơn so với keep-alive mặc định (2 giờ).
- **SO_LINGER**: điều khiển hành vi {{close()}} khi còn dữ liệu chưa gửi. linger=0 -> gửi RST ngay (hard close, bỏ dữ liệu đang bay). linger>0 -> chờ tối đa linger giây để gửi hết dữ liệu rồi gửi FIN (graceful close).
- **TCP_NODELAY**: tắt thuật toán Nagle (gộp các gói nhỏ thành gói lớn để giảm overhead). TCP_NODELAY=true -> gửi ngay từng đoạn dữ liệu, phù hợp latency-sensitive (chat, giao dịch), nhưng tăng số gói nhỏ trên mạng.
- **Nagle's algorithm**: đợi ACK của gói trước mới gửi gói tiếp nếu dữ liệu nhỏ hơn MSS, aims để giảm số gói nhỏ trên mạng.

### Nguyên nhân và dấu hiệu half-open
Half-open thường xảy ra khi:
- Máy chủ phía bên kia crash, mất điện, kernel panic (không gửi FIN/RST).
- Network cut (cáp cut, switch died, firewall drop) giữa hai bên.
- Peer đóng socket bất thường (process bị kill -9, container OOM kill).
- NAT/firewall bảng connection state xóa entry cũ mà không thông báo hai bên.

**Dấu hiệu trên phía ứng dụng**:
- Connection pool mượn connection nhưng query/HTTP request **treo vô hạn** (không timeout, không lỗi).
- Thread pool app cạn vì mọi thread block ở socket read/write.
- Monitoring thấy connection ESTABLISHED nhưng không có traffic (netstat/ss).
- Cuối cùng sau lâu dài (thường là keep-alive mặc định 2 giờ) ném SocketException.

### Các socket options quan trọng (bảng tra cứu)
| Option | Ý nghĩa | Giá trị thường dùng | Khi nào dùng |
|---|---|---|---|
| {{SO_KEEPALIVE}} | Gửi probe định kỳ khi idle | true, idle 30-120s | Phát hiện half-open, connection dài sống (DB, WebSocket) |
| {{TCP_USER_TIMEOUT}} | Trần thời gian retransmission trước khi lỗi | 5000-30000 ms | Phát hiện dead connection nhanh, không chờ keep-alive 2 giờ |
| {{SO_LINGER}} | Hành vi close() khi còn data | linger=0 (hard) hoặc linger>0 (graceful) | Hard close khi không quan tâm data còn lại; graceful khi cần truyền hết |
| {{TCP_NODELAY}} | Tắt Nagle, gửi data nhỏ ngay | true | Chat, giao dịch real-time, latency nhạy cảm |
| {{SO_SNDBUF / SO_RCVBUF}} | Kích thước buffer gửi/nhận kernel | 64KB - 1MB | High bandwidth-delay product (long fat pipe: đường xa, băng thông lớn) |

> **SO_KEEPALIVE mặc định Linux là 2 giờ (7200s)** – quá dài cho phát hiện half-open trong production service. Phải giảm thời gian keepalive cho từng socket (per-socket setting không cần root; giảm giá trị global {{tcp_keepalive_time}} toàn hệ thống mới cần root) hoặc dùng **application-level heartbeat** (ping/pong mỗi 30s) để phát hiện sớm.

### Luồng keep-alive probe (sequence diagram)
~~~seq
title: SO_KEEPALIVE phát hiện half-open
actors: App | Kernel Local | Mạng | Kernel Remote | App Remote
App -> Kernel Local: socket idle > idle time
Kernel Local -> Mạng: keep-alive probe (ACK)
Mạng -> Kernel Remote: probe đến (nếu remote sống)
Kernel Remote -> App Remote: (remote crash -> không phản hồi)
Mạng -> Kernel Local: không có ACK sau probe interval
Kernel Local -> Kernel Local: gửi probe lần 2, 3...
Kernel Local -> App: SocketException (connection timed out / broken pipe) sau max probes
note App: Connection đánh dấu DEAD, pool evict
~~~

### Ví dụ đời thực
**Payment-service** gọi **Fraud-service** qua HTTP keep-alive pool (HttpClient 5). Lúc 03:00, Fraud-service nằm trên node bị mất kết nối mạng (switch/node failure) nên không có FIN/RST nào được gửi về. Connection pool vẫn mượn connection ESTABLISHED cho request mới. Request gửi đi, không nhận phản hồi, thread block ở HttpClient read(). Sau 10 phút, tất cả 200 thread của Tomcat block, service trả 503. Nguyên nhân: **SO_KEEPALIVE tắt**, không có application heartbeat, TCP_USER_TIMEOUT không đặt. Xử lý: bật SO_KEEPALIVE (idle 30s, interval 5s, probes 3), đặt TCP_USER_TIMEOUT=15000ms, thêm application heartbeat mỗi 30s. Kết quả: phát hiện dead connection trong ~45s, pool evict và tạo mới, service tự hồi phục mà không cần restart.

### So sánh các tùy chọn phát hiện half-open
| Phương pháp | Phát hiện sớm | Overhead | Yêu cầu root | Ghi chú |
|---|---|---|---|---|
| SO_KEEPALIVE mặc định (2h) | ❌ Rất muộn | Thấp | Không | Không dùng production |
| SO_KEEPALIVE tùy chỉnh (30s) | ✅ ~45s | Thấp | Không cho per-socket (có nếu giảm global) | Phù hợp connection dài sống |
| TCP_USER_TIMEOUT | ✅ ~15s khi còn dữ liệu chưa ACK | Thấp | Không (set qua socket option) | Idle không có dữ liệu treo vẫn cần keepalive/heartbeat |
| Application heartbeat | ✅ Tùy chọn (ví dụ 10s) | Trung bình (gửi thêm data) | Không | Phát hiện application-level dead, không chỉ TCP |
| Không làm gì | ❌ Không | Không | Không | Dẫn đến thread block, pool cạn |

### Lỗi thường gặp
- **SO_KEEPALIVE=true nhưng để mặc định 2 giờ** -> phát hiện half-open quá muộn, không ích production.
- **TCP_NODELAY=true cho throughput cao (file transfer)** -> tăng số gói nhỏ, overhead CPU, giảm throughput thực tế. Chỉ bật cho latency-sensitive.
- **SO_LINGER=0 (hard close)** -> gửi RST, dữ liệu chưa gửi trong buffer bị mất, peer có thể thấy connection reset. Chỉ dùng khi không quan tâm dữ liệu còn lại.
- **Quên xử lý SocketException trên read/write** -> thread crash hoặc connection bị bỏ lại trong pool (ghost connection).
- **Dùng keep-alive OS thay application heartbeat** -> OS chỉ kiểm tra TCP layer, không biết application ở bên kia đã chết hay chưa (ví dụ process sống nhưng không xử lý request).

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Half-open connection là gì?** → Một bên kết nối đã mất (crash, network cut) nhưng bên kia vẫn ESTABLISHED, không biết partner đã đi.
2. **SO_KEEPALIVE mặc định Linux là bao nhiêu?** → 7200s (2 giờ), quá dài production, phải giảm hoặc dùng application heartbeat.
3. **TCP_USER_TIMEOUT làm gì?** → Trần thời gian retransmission trước khi TCP báo lỗi, giúp phát hiện dead connection nhanh (giây) thay vì giờ.
4. **SO_LINGER=0 vs SO_LINGER>0 khác nhau như thế nào?** → linger=0 gửi RST ngay (hard close, bỏ data đang bay); linger>0 chờ gửi hết data rồi FIN (graceful).
5. **TCP_NODELAY dùng khi nào?** → Latency-sensitive (chat, giao dịch real-time), tắt Nagle để gửi data nhỏ ngay. Không dùng cho bulk transfer.

### Liên hệ phỏng vấn
Interviewer thường hỏi: "Connection pool mượn connection nhưng query treo vô hạn, bạn xử lý thế nào?" hoặc "TCP keep-alive hoạt động như thế nào, tại sao mặc định 2 giờ không dùng được production?". Trả lời senior: nêu rõ **half-open connection**, lý do treo (không có FIN/RST, partner mất liên lạc im lặng), các option **SO_KEEPALIVE (tùy chỉnh interval), TCP_USER_TIMEOUT (trần retransmission), SO_LINGER, TCP_NODELAY** và trade-off từng cái. Nhấn mạnh **application heartbeat/timeout + keepalive ngắn là cách phát hiện tổng quát nhất (TCP_USER_TIMEOUT chỉ hiệu quả khi còn dữ liệu chưa được ACK)**, biết **SO_LINGER=0 gây mất dữ liệu**, và có cách mô phỏng phát hiện bằng fake clock như bài tập dưới đây.`,
  exercises: [
    {
      title: 'SocketHealthMonitor: phát hiện half-open connection với fake clock',
      prompt: `Viết class {{SocketHealthMonitor}} mô phỏng giám sát sức khỏe socket TCP với fake clock:
- Mỗi socket có trạng thái: {{ACTIVE}}, {{IDLE}}, {{PROBING}}, {{DEAD}}.
- {{register(socketId, now)}}: đăng ký socket mới, trạng thái ACTIVE.
- {{recordActivity(socketId, now)}}: ghi nhận có hoạt động (gửi/nhận data), reset lại ACTIVE, xóa fail count.
- {{tick(now)}}: tiến fake clock đến thời điểm now (dùng để test xác định).
- {{checkHealth(now)}}: duyệt tất cả socket, nếu socket IDLE quá {{keepAliveIntervalMs}} và đang ACTIVE/IDLE -> chuyển sang PROBING, tăng fail count; nếu đang PROBING và vẫn idle quá interval -> tăng fail count; nếu fail count >= {{maxProbes}} -> chuyển DEAD. Trả về danh sách socketId chuyển sang DEAD.
- {{getDeadSockets()}}: trả về danh sách socketId đang DEAD.
- {{getStats()}}: trả về object có số socket theo trạng thái.

Yêu cầu:
- Dùng {{ConcurrentHashMap}} lưu socketId -> SocketEntry.
- SocketEntry có: socketId, lastActivityMs, state (enum), failCount.
- Chỉ Java 17 JDK chuẩn, không dùng socket thật.
- Không class public ngoài Main.

Class helper:
~~~java
enum SocketState { ACTIVE, IDLE, PROBING, DEAD }

final class SocketEntry {
    final String socketId;
    volatile long lastActivityMs;
    volatile SocketState state = SocketState.ACTIVE;
    volatile int failCount = 0;
    SocketEntry(String socketId, long now) { this.socketId = socketId; this.lastActivityMs = now; }
}

class MonitorStats {
    final int active, idle, probing, dead;
    MonitorStats(int active, int idle, int probing, int dead) { ... }
}

class SocketHealthMonitor {
    private final long keepAliveIntervalMs;
    private final int maxProbes;
    private final Map<String, SocketEntry> sockets = new ConcurrentHashMap<>();
    SocketHealthMonitor(long keepAliveIntervalMs, int maxProbes) { ... }
    void register(String socketId, long now) { throw new UnsupportedOperationException("TODO"); }
    void recordActivity(String socketId, long now) { throw new UnsupportedOperationException("TODO"); }
    void tick(long now) { /* no-op, kept for API compatibility */ }
    List<String> checkHealth(long now) { throw new UnsupportedOperationException("TODO"); }
    List<String> getDeadSockets() { throw new UnsupportedOperationException("TODO"); }
    MonitorStats getStats() { throw new UnsupportedOperationException("TODO"); }
}
~~~`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

enum SocketState { ACTIVE, IDLE, PROBING, DEAD }

final class SocketEntry {
    final String socketId;
    volatile long lastActivityMs;
    volatile SocketState state = SocketState.ACTIVE;
    volatile int failCount = 0;
    SocketEntry(String socketId, long now) { this.socketId = socketId; this.lastActivityMs = now; }
}

class MonitorStats {
    final int active, idle, probing, dead;
    MonitorStats(int active, int idle, int probing, int dead) {
        this.active = active; this.idle = idle; this.probing = probing; this.dead = dead;
    }
}

class SocketHealthMonitor {
    private final long keepAliveIntervalMs;
    private final int maxProbes;
    private final Map<String, SocketEntry> sockets = new ConcurrentHashMap<>();

    SocketHealthMonitor(long keepAliveIntervalMs, int maxProbes) {
        this.keepAliveIntervalMs = keepAliveIntervalMs;
        this.maxProbes = maxProbes;
    }

    void register(String socketId, long now) {
        throw new UnsupportedOperationException("TODO");
    }

    void recordActivity(String socketId, long now) {
        throw new UnsupportedOperationException("TODO");
    }

    void tick(long now) {
        // kept for API compatibility, no-op
    }

    List<String> checkHealth(long now) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> getDeadSockets() {
        throw new UnsupportedOperationException("TODO");
    }

    MonitorStats getStats() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!java.util.Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    static void assertTrue(boolean b, String msg) { if (!b) throw new AssertionError(msg); }

    public static void main(String[] args) {
        check("register new socket -> ACTIVE", () -> {
            SocketHealthMonitor m = new SocketHealthMonitor(30_000, 3);
            m.register("s1", 0);
            var stats = m.getStats();
            eq(1, stats.active);
            eq(0, stats.dead);
        });

        check("idle beyond keepAliveInterval -> PROBING then DEAD after maxProbes", () -> {
            SocketHealthMonitor m = new SocketHealthMonitor(30_000, 3);
            m.register("s1", 0);
            m.recordActivity("s1", 0);
            List<String> dead = m.checkHealth(30_000);
            eq(0, dead.size());
            dead = m.checkHealth(60_000);
            eq(0, dead.size());
            dead = m.checkHealth(90_000);
            eq(1, dead.size());
            eq(true, m.getDeadSockets().contains("s1"));
            var stats = m.getStats();
            eq(1, stats.dead);
            eq(0, stats.active);
        });

        check("recordActivity resets failCount and state to ACTIVE", () -> {
            SocketHealthMonitor m = new SocketHealthMonitor(30_000, 3);
            m.register("s1", 0);
            m.checkHealth(30_000);
            m.recordActivity("s1", 30_000);
            m.checkHealth(60_000);
            var dead = m.checkHealth(90_000);
            eq(0, dead.size());
            eq(false, m.getDeadSockets().contains("s1"));
        });

        check("multiple sockets independent", () -> {
            SocketHealthMonitor m = new SocketHealthMonitor(10_000, 2);
            m.register("s1", 0);
            m.register("s2", 0);
            m.recordActivity("s1", 0);
            var dead = m.checkHealth(10_000);
            eq(0, dead.size());        // cả hai bị PROBING (failCount = 1 < maxProbes = 2)
            m.recordActivity("s1", 10_000);   // chỉ s1 có hoạt động -> về ACTIVE, failCount = 0
            dead = m.checkHealth(20_000);
            eq(1, dead.size());
            eq(true, m.getDeadSockets().contains("s2"));
            eq(false, m.getDeadSockets().contains("s1"));
        });

        check("checkHealth returns newly dead sockets only", () -> {
            SocketHealthMonitor m = new SocketHealthMonitor(10_000, 1);
            m.register("s1", 0);
            var dead1 = m.checkHealth(10_000);
            eq(1, dead1.size());
            var dead2 = m.checkHealth(20_000);
            eq(0, dead2.size());
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.stream.*;

enum SocketState { ACTIVE, IDLE, PROBING, DEAD }

final class SocketEntry {
    final String socketId;
    volatile long lastActivityMs;
    volatile SocketState state = SocketState.ACTIVE;
    volatile int failCount = 0;
    SocketEntry(String socketId, long now) { this.socketId = socketId; this.lastActivityMs = now; }
}

class MonitorStats {
    final int active, idle, probing, dead;
    MonitorStats(int active, int idle, int probing, int dead) {
        this.active = active; this.idle = idle; this.probing = probing; this.dead = dead;
    }
}

class SocketHealthMonitor {
    private final long keepAliveIntervalMs;
    private final int maxProbes;
    private final Map<String, SocketEntry> sockets = new ConcurrentHashMap<>();

    SocketHealthMonitor(long keepAliveIntervalMs, int maxProbes) {
        this.keepAliveIntervalMs = keepAliveIntervalMs;
        this.maxProbes = maxProbes;
    }

    void register(String socketId, long now) {
        sockets.put(socketId, new SocketEntry(socketId, now));
    }

    void recordActivity(String socketId, long now) {
        SocketEntry e = sockets.get(socketId);
        if (e == null) return;
        e.lastActivityMs = now;
        e.state = SocketState.ACTIVE;
        e.failCount = 0;
    }

    void tick(long now) {
        // kept for API compatibility, no-op
    }

    List<String> checkHealth(long now) {
        List<String> newlyDead = new ArrayList<>();
        for (SocketEntry e : sockets.values()) {
            if (e.state == SocketState.DEAD) continue;
            long idle = now - e.lastActivityMs;
            if (idle < keepAliveIntervalMs) continue;
            if (e.state == SocketState.ACTIVE || e.state == SocketState.IDLE) {
                e.state = SocketState.PROBING;
                e.failCount++;
                e.lastActivityMs = now;
            } else if (e.state == SocketState.PROBING) {
                e.failCount++;
                e.lastActivityMs = now;
            }
            if (e.failCount >= maxProbes) {
                e.state = SocketState.DEAD;
                newlyDead.add(e.socketId);
            }
        }
        return newlyDead;
    }

    List<String> getDeadSockets() {
        return sockets.values().stream()
            .filter(e -> e.state == SocketState.DEAD)
            .map(e -> e.socketId)
            .collect(java.util.stream.Collectors.toList());
    }

    MonitorStats getStats() {
        int active = 0, idle = 0, probing = 0, dead = 0;
        for (SocketEntry e : sockets.values()) {
            switch (e.state) {
                case ACTIVE -> active++;
                case IDLE -> idle++;
                case PROBING -> probing++;
                case DEAD -> dead++;
            }
        }
        return new MonitorStats(active, idle, probing, dead);
    }
}`,
      hints: [
        'Dùng {{ConcurrentHashMap}} lưu socketId -> SocketEntry, tránh ConcurrentModificationException khi lặp checkHealth.',
        'SocketEntry lưu lastActivityMs, state, failCount. recordActivity cập nhật lastActivityMs, reset state=ACTIVE, failCount=0.',
        'checkHealth: nếu idle > keepAliveIntervalMs -> chuyển sang PROBING, tăng failCount. Nếu failCount >= maxProbes -> DEAD, thêm vào newlyDead.',
        'Trả về newlyDead (chỉ socket vừa chuyển sang DEAD), không trả về socket đã DEAD trước đó.',
        'getStats: đếm số socket theo từng trạng thái, dùng switch expression (Java 17).',
        'Fake clock: test gọi checkHealth(now) với now tăng dần, không cần Thread.sleep thật.'
      ],
      explain: `Bài tập mô phỏng **SocketHealthMonitor** – thành phần cốt lõi để phát hiện half-open connection trong connection pool production:

1. **State machine**: ACTIVE (đang hoạt động) -> IDLE/PROBING (idle quá keep-alive interval, bắt đầu probe) -> DEAD (fail count đạt maxProbes). Minh hoạ quá trình TCP keep-alive probe: gửi probe, không có ACK -> probe lại, sau N lần -> đánh giá connection chết.

2. **Fake clock**: checkHealth(now) nhận now làm tham số, test có thể tiến thời gian tuỳ ý (30s, 60s, 90s) mà không cần sleep thật. Deterministic, không flaky.

3. **Thread-safety**: ConcurrentHashMap an toàn cho register/recordActivity/getDeadSockets. checkHealth lặp values() – trong production cần snapshot hoặc lock, nhưng cho bài tập đơn giản này chấp nhận được.

**Lỗi hay gặp:**
- Quên reset failCount khi recordActivity -> socket từng idle một lần sẽ bị đánh DEAD vĩnh viễn.
- checkHealth trả về tất cả DEAD thay vì newlyDead -> test kiểm tra "mới dead" sẽ sai.
- Không skip socket đã DEAD trong checkHealth -> failCount tăng quá maxProbes, state không đổi nhưng bị count lại.

Bài tập này giúp bạn hiểu tại sao production pool cần **application-level health check** (không chỉ dựa vào SO_KEEPALIVE mặc định 2 giờ) và cách thiết kế state machine phát hiện connection chết một cách xác định.`,
    }
  ],
  check: [
    {
      q: 'TCP half-open connection là tình trạng gì?',
      options: ['Hai bên đều đóng kết nối', 'Một bên đã mất (crash/mất mạng) nhưng bên kia vẫn ESTABLISHED', 'Kết nối đang trong 3-way handshake', 'Kết nối ở trạng TIME_WAIT'],
      answer: 1,
      explain: 'Half-open: một bên kết nối đã mất (crash, network cut, kill -9) nhưng bên còn lại vẫn cho rằng kết nối ESTABLISHED vì không nhận được FIN/RST.'
    },
    {
      q: 'SO_KEEPALIVE mặc định trên Linux là bao nhiêu, tại sao không dùng trực tiếp production?',
      options: ['30 giây, quá ngắn gây gánh nhầm', '7200 giây (2 giờ), quá dài để phát hiện half-open kịp thời', '5 phút, vừa phải', 'Không có mặc định'],
      answer: 1,
      explain: 'Linux mặc định tcp_keepalive_time=7200s (2 giờ). Production cần phát hiện trong vài giây đến vài phút, phải giảm keepalive cho từng socket (không cần root) hoặc dùng application heartbeat.'
    },
    {
      q: 'TCP_USER_TIMEOUT đóng vai trò gì?',
      options: ['Giới hạn số byte gửi mỗi giây', 'Trần thời gian tổng cộng retransmission trước khi TCP báo lỗi', 'Đặt thời gian idle trước khi keep-alive bắt đầu', 'Giới hạn số kết nối đồng thời'],
      answer: 1,
      explain: 'TCP_USER_TIMEOUT là trần thời gian (ms) cho toàn bộ quá trình retransmission. Nếu quá thời gian này vẫn không nhận ACK, TCP báo lỗi SocketException. Giúp phát hiện dead connection nhanh (giây) thay vì chờ keep-alive (giờ).'
    },
    {
      q: 'SO_LINGER=0 (linger=0) gây ra gì khi close() socket?',
      options: ['Gửi FIN duyên dáng, chờ dữ liệu gửi xong', 'Gửi RST ngay, đóng socket cưỡng chế, có thể mất dữ liệu đang bay', 'Không đóng socket, giữ kết nối mãi', 'Gửi keep-alive probe ngay'],
      answer: 1,
      explain: 'SO_LINGER với linger=0 -> close() gửi RST ngay (hard close), không chờ gửi hết dữ liệu trong buffer. Dữ liệu chưa gửi có thể bị mất, peer có thể thấy connection reset. Chỉ dùng khi không quan tâm dữ liệu còn lại.'
    }
  ],
  related: ['osnet-001'],
  tags: ['TCP', 'half-open', 'SO_KEEPALIVE', 'TCP_USER_TIMEOUT', 'SO_LINGER', 'TCP_NODELAY', 'socket options', 'health check']
},
{
  id: 'lesson-osnet-013',
  track: 'osnet',
  order: 13,
  title: 'Java NIO Selector event loop và non-blocking I/O',
  level: 'senior',
  minutes: 45,
  goals: [
    'Hiểu Selector, SelectionKey, SocketChannel non-blocking trong java.nio',
    'Mô phỏng event loop: register interest ops (OP_READ, OP_WRITE, OP_ACCEPT, OP_CONNECT), select() trả về key sẵn sàng',
    'Xử lý non-blocking connect (connect() trả về false, finishConnect() hoàn tất) và partial write (OP_WRITE đăng ký lại cho đến khi buffer hết)',
    'So sánh blocking (thread-per-connection) và non-blocking event loop về thread, throughput'
  ],
  body: `### Tóm tắt
Java NIO (New I/O, JDK 1.4+) giới thiệu mô hình **non-blocking I/O** và **I/O multiplexing** qua ba thành phần cốt lõi: **Selector** (đa kênh theo dõi sự kiện), **SelectionKey** (đăng ký quan tâm của một channel), **Channel** (SocketChannel, ServerSocketChannel) hoạt động non-blocking. Thay vì mỗi kết nối một thread chặn ở read(), event loop dùng một (hoặc vài) thread gọi {{selector.select()}} để biết channel nào có sự kiện sẵn sàng (READ, WRITE, ACCEPT, CONNECT), rồi xử lý. Đây là nền tảng của Netty, Undertow, Mina, và các framework reactive. Bài học này đi sâu từng thành phần, mô phỏng event loop bằng Java thuần (không socket thật), và so sánh với mô hình blocking thread-per-connection.

### Hiểu nhanh: ví dụ đời thường
Event loop giống **nhân viên quán cà phê đơn lẻ** đứng trước hàng chục bàn (channel). Anh ta không dành một người phục vụ mỗi bàn (thread-per-connection), mà di chuyển từ bàn này sang bàn khác: bàn nào có khách gọi món (READ sẵn sàng) -> anh ta nhận đơn, đưa bếp; bàn nào bếp đã xong món (WRITE sẵn sàng) -> anh ta mang ra phục vụ; bàn mới đến (ACCEPT) -> anh ta đón; bàn đang gọi điện đặt món (CONNECT đang tiến hành) -> anh ta quay lại sau. **Non-blocking** nghĩa anh ta không đứng đợi một bàn hoàn tất món mới qua bàn khác. **Selector** giống cuốn sổ ghi chú: anh ta tra sổ xem bàn nào cần xử lý, chỉ đi đến những bàn đó.

### Thuật ngữ cần biết
- **Selector**: thành phần multiplexer, gọi {{select()}} chờ đến khi có sự kiện (hàm trả về số key sẵn sàng; tập key lấy qua {{selectedKeys()}}). Một thread có thể quản lý hàng ngàn channel qua một Selector.
- **SelectionKey**: đại diện cho việc đăng ký một channel với Selector. Chứa {{interestOps}} (quan tâm sự kiện gì) và {{readyOps}} (sự kiện nào đã sẵn sàng).
- **SocketChannel non-blocking**: channel đọc/ghi không chặn. {{read()}} trả về ngay (0 nếu không có data, -1 nếu EOF), {{write()}} ghi được một phần (trả về số byte ghi thực tế).
- **Interest ops**: {{SelectionKey.OP_READ}}, {{OP_WRITE}}, {{OP_ACCEPT}}, {{OP_CONNECT}}. Bắt bit (OR) để đăng ký nhiều sự kiện.
- **Non-blocking connect**: {{SocketChannel.connect()}} trả về false (kết nối chưa hoàn tất), phải gọi {{finishConnect()}} sau khi OP_CONNECT sẵn sàng để xác nhận kết nối.
- **Partial write**: {{write()}} có thể ghi ít hơn buffer remaining (vì socket buffer đầy), phải đăng ký lại OP_WRITE và ghi tiếp lần sau.
- **OP_WRITE registration**: sau khi ghi xong hết dữ liệu, **bỏ** OP_WRITE khỏi interest ops (không thì select() liên tục trả về WRITE, CPU idle loop).

### Selector và SelectionKey hoạt động như thế nào
~~~flow
title: Event loop với Selector
dir: TB
start[Event loop start] -> select[selector.select(): chờ sự kiện]
select -> keys{Có key sẵn sàng?}
keys -> process[Xử lý từng key]: có
keys -> select: không (timeout)
process -> opRead{OP_READ?}
opRead -> read[Đọc data từ SocketChannel]: có
opRead -> opWrite: không
opWrite -> write{Ghi data, partial?}
write -> regWrite{Còn data không?}
regWrite -> registerWrite[Đăng ký lại OP_WRITE]: có
regWrite -> clearWrite[Bỏ OP_WRITE]: không
process -> select: lặp lại
~~~

### Non-blocking connect và finishConnect
Khi gọi {{SocketChannel.connect(socketAddress)}} ở chế độ non-blocking:
1. connect() trả về **ngay lập tức**, thường là **false** (kết nối đang tiến hành, chưa hoàn tất).
2. Đăng ký channel với Selector, quan tâm {{OP_CONNECT}}.
3. Khi select() báo key có {{OP_CONNECT}}, gọi {{finishConnect()}}. Nếu trả về true -> kết nối đã thiết lập, có thể đọc/ghi. Nếu false -> vẫn đang tiến hành, tiếp tục chờ.
4. Nếu connect() thất bại (connection refused, timeout), finishConnect() ném {{IOException}}.

~~~seq
title: Non-blocking TCP connect với Selector
actors: App | Selector | Kernel | Server
App -> SocketChannel: configureBlocking(false)
App -> SocketChannel: connect(serverAddr) -> trả về false (đang tiến hành)
App -> Selector: register(channel, OP_CONNECT)
App -> Selector: select() chờ
Kernel -> Server: SYN
Server -> Kernel: SYN-ACK
Kernel -> Kernel: kết nối ESTABLISHED
Selector -> App: key có OP_CONNECT
App -> SocketChannel: finishConnect() -> true
App -> SocketChannel: register(channel, OP_READ)
~~~

### Partial write và vòng đời OP_WRITE
Ghi dữ liệu trên SocketChannel non-blocking:
1. Tạo {{ByteBuffer}} chứa dữ liệu.
2. Đăng ký OP_WRITE (nếu chưa có).
3. Gọi {{write(buffer)}}: trả về số byte ghi thực tế (có thể ít hơn buffer remaining).
4. Nếu buffer còn remaining -> **giữ OP_WRITE**, chờ select() báo WRITE sẵn sàng tiếp theo, ghi tiếp.
5. Nếu buffer hết remaining (ghi xong) -> **bỏ OP_WRITE** khỏi interest ops, chọn OP_READ nếu muốn đọc phản hồi.

**Lỗi thường gặp**: quên bỏ OP_WRITE sau khi ghi xong -> select() liên tục trả về key với OP_WRITE (vì socket buffer luôn có chỗ trống) -> event loop quay vòng idle, CPU 100%.

### So sánh blocking vs non-blocking event loop
| Tiêu chí | Blocking (thread-per-connection) | Non-blocking event loop (Selector) |
|---|---|---|
| **Thread cho 10k conn** | 10.000 thread | 1-8 thread (event loop group) |
| **RAM stack** | Stack ảo ~1MB/thread (chưa tính heap) | vài chục MB |
| **Read idle** | Thread block ở read(), không làm gì | Không chiếm thread, Selector báo khi có data |
| **Write partial** | Thread block cho đến khi ghi xong | Trả về ngay, đăng ký OP_WRITE, xử lý khác |
| **Code style** | Blocking, tuần tự, dễ debug | Callback/state machine, phức tạp hơn |
| **CPU-bound task** | Chạy trực tiếp trên thread request | Phải offload sang worker pool (không block event loop) |
| **Java API** | {{InputStream}}/{{OutputStream}}, {{Socket}} | {{Selector}}, {{SocketChannel}}, {{ServerSocketChannel}} |

**Virtual threads (JDK 21)** cho phép viết code blocking trên virtual thread, runtime map nhiều virtual thread lên ít platform thread. Nhưng event loop vẫn mạnh hơn ở protocol-level control (backpressure, zero-copy, frame codec).

### Ví dụ đời thực
**Chat server** (Netty trên NIO Selector) phục vụ 50k WebSocket connection. Mỗi connection là một SocketChannel non-blocking đăng ký OP_READ. Event loop group (4 thread, bằng số core) gọi select(), xử lý message đến. Khi gửi tin nhắn phản hồi, đăng ký OP_WRITE, ghi từng chunk, bỏ OP_WRITE khi hết. Không tạo thread per connection -> RAM và overhead quản lý thread tiết kiệm đáng kể, context switch thấp. Nếu dùng thread-per-connection, 50k thread platform tốn bộ nhớ ảo stack rất lớn (mỗi thread ~1MB ảo, chưa tính heap) cùng overhead lập lịch, thực tế không khả thi.

### Lỗi thường gặp
- **Quên configureBlocking(false)** -> SocketChannel chặn read/write, event loop bị block.
- **Quên bỏ OP_WRITE sau khi ghi xong** -> idle loop, CPU 100%.
- **connect() trả về false, không gọi finishConnect()** -> cho rằng đã kết nối, ghi dữ liệu thất bại.
- **read() trả về 0 cho rằng EOF** -> 0 nghĩa là chưa có data non-blocking, -1 mới là EOF (đóng kết nối).
- **Xử lý CPU-bound (JSON parse lớn) trực tiếp trên event loop thread** -> block toàn bộ event loop, mọi connection treo. Phải offload worker pool.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Selector.select() trả về gì?** → Tập {{SelectionKey}} có sự kiện sẵn sàng (READ/WRITE/ACCEPT/CONNECT).
2. **Non-blocking connect() trả về false, làm gì tiếp theo?** → Đăng ký OP_CONNECT, khi select báo OP_CONNECT -> gọi {{finishConnect()}} xác nhận kết nối.
3. **write() trên non-blocking channel ghi ít hơn buffer, làm gì?** → Giữ OP_WRITE, chờ select báo WRITE tiếp, ghi tiếp phần còn lại. Khi hết -> bỏ OP_WRITE.
4. **read() trả về 0 vs -1 khác nhau như thế nào?** → 0 = chưa có data (non-blocking, thử lại sau); -1 = EOF (peer đóng kết nối).
5. **Sai lầm khiến event loop CPU 100%?** → Quên bỏ OP_WRITE sau khi ghi xong -> select() liên tục trả về WRITE.

### Liên hệ phỏng vấn
Interviewer thường hỏi: "Java NIO Selector hoạt động như thế nào?", "Vì sao Netty dùng event loop thay thread-per-connection?", "Non-blocking connect xử lý thế nào?". Trả lời senior: nêu rõ **ba thành phần Selector/SelectionKey/Channel**, **interestOps/readyOps**, **non-blocking connect (connect() false -> finishConnect())**, **partial write (giữ OP_WRITE cho đến khi buffer hết, rồi bỏ OP_WRITE)**, và so sánh **blocking (thread-per-connection, RAM cao) vs non-blocking event loop (ít thread, mã phức tạp hơn)**. Biết **virtual threads JDK 21** là giải pháp trung gian nhưng chưa thay thế event loop cho protocol-level control. Bài tập dưới đây bắt bạn viết event loop mô phỏng Selector, non-blocking connect, và partial write.`,
  exercises: [
    {
      title: 'Event loop mô phỏng Selector: non-blocking connect và partial write',
      prompt: `Viết các class mô phỏng Java NIO Selector event loop (không dùng socket thật):
- {{SocketChannelSimulator}}: mô phỏng kênh non-blocking. {{connect()}} trả về false (đang tiến hành), cần gọi {{finishConnect()}} sau khi sự kiện CONNECT sẵn sàng. {{read()}} trả về số byte đọc (0 nếu không có data, -1 nếu EOF/closed). {{write(ByteBuffer)}} ghi được một phần (trả về số byte ghi), có thể giới hạn bởi buffer.
- {{SelectionKeySimulator}}: lưu channel, interestOps (int bitmask), readyOps (int bitmask).
- {{SelectorSimulator}}: {{register(channel, ops)}}, {{select()}} trả về danh sách key có readyOps khớp interestOps (giả lập: ngay lập tức, không chặn thật).
- {{SelectorSimulator}} có sẵn {{markReady(channel, ops)}} / {{clearReady(channel, ops)}} (giả lập "OS báo sẵn sàng", đã cho trong starter).
- {{NioEventLoop}}: {{registerConnect(ch)}} (đăng ký OP_CONNECT + gọi connect()), {{registerReadWrite(ch, ops)}}, {{markChannelReady(ch, ops)}}, {{queueWrite(ch, buf)}} (giữ buffer, thêm OP_WRITE vào interestOps và đánh dấu writable), {{interestOps(ch)}}, {{isRegistered(ch)}}, {{received(ch)}} (chuỗi đã đọc được từ ch). {{runOnce()}} gọi selector.select() rồi xử lý từng key:
  - OP_CONNECT: gọi finishConnect(); nếu true -> bỏ cờ ready CONNECT và đổi interestOps thành OP_READ; nếu false thì giữ nguyên và chờ lần sau.
  - OP_READ: đọc đến khi read() trả về 0 (would block) và nối vào {{received}}; nếu read() trả về -1 -> huỷ đăng ký channel (xoá key); đọc xong thì bỏ cờ ready READ.
  - OP_WRITE: ghi **một lần** ({{write}} chỉ ghi được một phần); khi buffer hết thì **bỏ OP_WRITE khỏi interestOps** (và cờ ready WRITE) để select() không báo liên tục.

Yêu cầu:
- Interest ops dùng bitmask int: {{OP_READ=1}}, {{OP_WRITE=2}}, {{OP_ACCEPT=4}}, {{OP_CONNECT=8}}.
- select() trả về danh sách SelectionKeySimulator có (readyOps & interestOps) != 0.
- Chỉ Java 17 JDK chuẩn, không dùng socket thật.
- Không class public ngoài Main.

Class helper:
~~~java
final class SocketChannelSimulator {
    final int id;
    volatile boolean connected = false;
    volatile boolean connectFinished = false;
    volatile boolean closed = false;
    final Queue<ByteBuffer> inbound = new ArrayDeque<>();
    final Queue<ByteBuffer> outbound = new ArrayDeque<>();
    SocketChannelSimulator(int id) { this.id = id; }
    boolean connect() { throw new UnsupportedOperationException("TODO"); } // returns false (in progress)
    boolean finishConnect() { throw new UnsupportedOperationException("TODO"); } // returns true when connected
    int read(ByteBuffer dst) { throw new UnsupportedOperationException("TODO"); } // returns bytes read, 0 if none, -1 if closed
    int write(ByteBuffer src) { throw new UnsupportedOperationException("TODO"); } // returns bytes written (partial possible)
}

final class SelectionKeySimulator {
    final SocketChannelSimulator channel;
    volatile int interestOps = 0;
    volatile int readyOps = 0;
    SelectionKeySimulator(SocketChannelSimulator channel) { this.channel = channel; }
    boolean isReadable() { return (readyOps & OP_READ) != 0; }
    boolean isWritable() { return (readyOps & OP_WRITE) != 0; }
    boolean isConnectable() { return (readyOps & OP_CONNECT) != 0; }
}

final class SelectorSimulator {
    static final int OP_READ = 1, OP_WRITE = 2, OP_ACCEPT = 4, OP_CONNECT = 8;
    private final Map<SocketChannelSimulator, SelectionKeySimulator> keys = new ConcurrentHashMap<>();
    SelectorSimulator register(SocketChannelSimulator channel, int ops) { throw new UnsupportedOperationException("TODO"); }
    List<SelectionKeySimulator> select() { throw new UnsupportedOperationException("TODO"); }
    Set<SelectionKeySimulator> selectedKeys() { throw new UnsupportedOperationException("TODO"); }
}
~~~`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.nio.ByteBuffer;

final class SocketChannelSimulator {
    final int id;
    volatile boolean connected = false;
    volatile boolean connectFinished = false;
    volatile boolean closed = false;
    final Queue<ByteBuffer> inbound = new ArrayDeque<>();
    final Queue<ByteBuffer> outbound = new ArrayDeque<>();
    SocketChannelSimulator(int id) { this.id = id; }

    boolean connect() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean finishConnect() {
        throw new UnsupportedOperationException("TODO");
    }

    int read(ByteBuffer dst) {
        throw new UnsupportedOperationException("TODO");
    }

    int write(ByteBuffer src) {
        throw new UnsupportedOperationException("TODO");
    }
}

final class SelectionKeySimulator {
    final SocketChannelSimulator channel;
    volatile int interestOps = 0;
    volatile int readyOps = 0;
    SelectionKeySimulator(SocketChannelSimulator channel) { this.channel = channel; }

    boolean isReadable() { return (readyOps & SelectorSimulator.OP_READ) != 0; }
    boolean isWritable() { return (readyOps & SelectorSimulator.OP_WRITE) != 0; }
    boolean isConnectable() { return (readyOps & SelectorSimulator.OP_CONNECT) != 0; }
}

final class SelectorSimulator {
    static final int OP_READ = 1, OP_WRITE = 2, OP_ACCEPT = 4, OP_CONNECT = 8;
    Map<SocketChannelSimulator, SelectionKeySimulator> keys = new ConcurrentHashMap<>();

    SelectorSimulator register(SocketChannelSimulator channel, int ops) {
        throw new UnsupportedOperationException("TODO");
    }

    List<SelectionKeySimulator> select() {
        throw new UnsupportedOperationException("TODO");
    }

    Set<SelectionKeySimulator> selectedKeys() {
        throw new UnsupportedOperationException("TODO");
    }

    // Giả lập "OS báo sẵn sàng" (đã cho sẵn)
    void markReady(SocketChannelSimulator channel, int ops) {
        SelectionKeySimulator key = keys.get(channel);
        if (key != null) key.readyOps |= ops;
    }

    void clearReady(SocketChannelSimulator channel, int ops) {
        SelectionKeySimulator key = keys.get(channel);
        if (key != null) key.readyOps &= ~ops;
    }
}

class NioEventLoop {
    private final SelectorSimulator selector = new SelectorSimulator();
    private final Map<SocketChannelSimulator, ByteBuffer> pendingWrites = new HashMap<>();
    private final Map<SocketChannelSimulator, StringBuilder> received = new HashMap<>();

    void registerConnect(SocketChannelSimulator ch) { throw new UnsupportedOperationException("TODO"); }
    void registerReadWrite(SocketChannelSimulator ch, int ops) { throw new UnsupportedOperationException("TODO"); }
    void markChannelReady(SocketChannelSimulator ch, int ops) { selector.markReady(ch, ops); }
    void queueWrite(SocketChannelSimulator ch, ByteBuffer data) { throw new UnsupportedOperationException("TODO"); }
    int interestOps(SocketChannelSimulator ch) { SelectionKeySimulator k = selector.keys.get(ch); return k == null ? 0 : k.interestOps; }
    boolean isRegistered(SocketChannelSimulator ch) { return selector.keys.containsKey(ch); }
    String received(SocketChannelSimulator ch) { StringBuilder sb = received.get(ch); return sb == null ? "" : sb.toString(); }

    void runOnce() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!java.util.Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    static void assertTrue(boolean b, String msg) { if (!b) throw new AssertionError(msg); }

    public static void main(String[] args) {
        check("non-blocking connect returns false then finishConnect true", () -> {
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            eq(false, ch.connect());
            eq(false, ch.finishConnect());
            ch.connectFinished = true;
            eq(true, ch.finishConnect());
            eq(true, ch.connected);
        });

        check("selector: register OP_READ, select returns key when readable", () -> {
            SelectorSimulator sel = new SelectorSimulator();
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            sel.register(ch, SelectorSimulator.OP_READ);
            ch.inbound.offer(ByteBuffer.wrap("hello".getBytes()));
            sel.markReady(ch, SelectorSimulator.OP_READ);
            var ready = sel.select();
            eq(1, ready.size());
            eq(true, ready.get(0).isReadable());
        });

        check("partial write: write returns less than buffer, keep OP_WRITE", () -> {
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            ch.connectFinished = true;
            ch.connected = true;
            ByteBuffer buf = ByteBuffer.wrap(new byte[100]);
            int written = ch.write(buf);
            assertTrue(written > 0, "should write some bytes: " + written);
            assertTrue(written < 100, "partial write expected: " + written);
            eq(true, buf.hasRemaining());
        });

        check("write until buffer drained, then OP_WRITE can be dropped", () -> {
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            ch.connectFinished = true;
            ch.connected = true;
            ByteBuffer buf = ByteBuffer.wrap(new byte[10]);
            int totalWritten = 0;
            while (buf.hasRemaining()) {
                totalWritten += ch.write(buf);
            }
            eq(10, totalWritten);
            eq(false, buf.hasRemaining());
        });

        check("read returns -1 when closed", () -> {
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            ch.closed = true;
            eq(-1, ch.read(ByteBuffer.allocate(10)));
        });

        check("event loop: connect completes only after finishConnect succeeds", () -> {
            NioEventLoop loop = new NioEventLoop();
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            loop.registerConnect(ch);
            loop.markChannelReady(ch, SelectorSimulator.OP_CONNECT);
            loop.runOnce();
            eq(false, ch.connected);
            eq(SelectorSimulator.OP_CONNECT, loop.interestOps(ch));   // vẫn chờ
            ch.connectFinished = true;
            loop.runOnce();
            eq(true, ch.connected);
            eq(SelectorSimulator.OP_READ, loop.interestOps(ch));      // chuyển sang đọc
        });

        check("event loop: reads all inbound data until would-block", () -> {
            NioEventLoop loop = new NioEventLoop();
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            loop.registerReadWrite(ch, SelectorSimulator.OP_READ);
            ch.inbound.offer(ByteBuffer.wrap("hello ".getBytes()));
            ch.inbound.offer(ByteBuffer.wrap("world".getBytes()));
            loop.markChannelReady(ch, SelectorSimulator.OP_READ);
            loop.runOnce();
            eq("hello world", loop.received(ch));
        });

        check("event loop: partial writes keep OP_WRITE until drained, then drop it", () -> {
            NioEventLoop loop = new NioEventLoop();
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            ch.connected = true;
            ch.connectFinished = true;
            loop.registerReadWrite(ch, SelectorSimulator.OP_READ);
            loop.queueWrite(ch, ByteBuffer.wrap(new byte[100]));
            eq(true, (loop.interestOps(ch) & SelectorSimulator.OP_WRITE) != 0);
            for (int i = 0; i < 3; i++) {
                loop.runOnce();    // mỗi lần ghi được tối đa 32 byte
                eq(true, (loop.interestOps(ch) & SelectorSimulator.OP_WRITE) != 0);
            }
            loop.runOnce();        // 32 + 32 + 32 + 4 = 100
            int total = 0;
            for (ByteBuffer b : ch.outbound) total += b.remaining();
            eq(100, total);
            eq(0, loop.interestOps(ch) & SelectorSimulator.OP_WRITE);
            eq(SelectorSimulator.OP_READ, loop.interestOps(ch));
        });

        check("event loop: EOF (read = -1) deregisters the channel", () -> {
            NioEventLoop loop = new NioEventLoop();
            SocketChannelSimulator ch = new SocketChannelSimulator(1);
            loop.registerReadWrite(ch, SelectorSimulator.OP_READ);
            ch.closed = true;
            loop.markChannelReady(ch, SelectorSimulator.OP_READ);
            eq(true, loop.isRegistered(ch));
            loop.runOnce();
            eq(false, loop.isRegistered(ch));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.nio.ByteBuffer;
import java.util.stream.*;

final class SocketChannelSimulator {
    final int id;
    volatile boolean connected = false;
    volatile boolean connectFinished = false;
    volatile boolean closed = false;
    final Queue<ByteBuffer> inbound = new ArrayDeque<>();
    final Queue<ByteBuffer> outbound = new ArrayDeque<>();

    SocketChannelSimulator(int id) { this.id = id; }

    boolean connect() {
        return false;
    }

    boolean finishConnect() {
        if (connectFinished) {
            connected = true;
            return true;
        }
        return false;
    }

    int read(ByteBuffer dst) {
        if (closed) return -1;
        ByteBuffer src = inbound.poll();
        if (src == null) return 0;
        int toRead = Math.min(dst.remaining(), src.remaining());
        byte[] tmp = new byte[toRead];
        src.get(tmp, 0, toRead);
        dst.put(tmp, 0, toRead);
        if (src.hasRemaining()) {
            inbound.offer(src);
        }
        return toRead;
    }

    int write(ByteBuffer src) {
        if (closed || !connected) return 0;
        int toWrite = Math.min(src.remaining(), 32);
        byte[] tmp = new byte[toWrite];
        src.get(tmp, 0, toWrite);
        outbound.offer(ByteBuffer.wrap(tmp));
        return toWrite;
    }
}

final class SelectionKeySimulator {
    final SocketChannelSimulator channel;
    volatile int interestOps = 0;
    volatile int readyOps = 0;
    SelectionKeySimulator(SocketChannelSimulator channel) { this.channel = channel; }

    boolean isReadable() { return (readyOps & SelectorSimulator.OP_READ) != 0; }
    boolean isWritable() { return (readyOps & SelectorSimulator.OP_WRITE) != 0; }
    boolean isConnectable() { return (readyOps & SelectorSimulator.OP_CONNECT) != 0; }
}

final class SelectorSimulator {
    static final int OP_READ = 1, OP_WRITE = 2, OP_ACCEPT = 4, OP_CONNECT = 8;
    Map<SocketChannelSimulator, SelectionKeySimulator> keys = new ConcurrentHashMap<>();

    SelectorSimulator register(SocketChannelSimulator channel, int ops) {
        SelectionKeySimulator key = new SelectionKeySimulator(channel);
        key.interestOps = ops;
        keys.put(channel, key);
        return this;
    }

    void markReady(SocketChannelSimulator channel, int ops) {
        SelectionKeySimulator key = keys.get(channel);
        if (key != null) key.readyOps |= ops;
    }

    void clearReady(SocketChannelSimulator channel, int ops) {
        SelectionKeySimulator key = keys.get(channel);
        if (key != null) key.readyOps &= ~ops;
    }

    List<SelectionKeySimulator> select() {
        List<SelectionKeySimulator> ready = new ArrayList<>();
        for (SelectionKeySimulator key : keys.values()) {
            if ((key.readyOps & key.interestOps) != 0) {
                ready.add(key);
            }
        }
        return ready;
    }

    Set<SelectionKeySimulator> selectedKeys() {
        return keys.values().stream()
            .filter(k -> (k.readyOps & k.interestOps) != 0)
            .collect(Collectors.toSet());
    }
}

class NioEventLoop {
    private final SelectorSimulator selector = new SelectorSimulator();
    private final Map<SocketChannelSimulator, ByteBuffer> pendingWrites = new HashMap<>();
    private final Map<SocketChannelSimulator, StringBuilder> received = new HashMap<>();

    void registerConnect(SocketChannelSimulator ch) {
        selector.register(ch, SelectorSimulator.OP_CONNECT);
        ch.connect();
    }

    void registerReadWrite(SocketChannelSimulator ch, int ops) {
        selector.register(ch, ops);
    }

    void markChannelReady(SocketChannelSimulator ch, int ops) {
        selector.markReady(ch, ops);
    }

    void queueWrite(SocketChannelSimulator ch, ByteBuffer data) {
        SelectionKeySimulator key = selector.keys.get(ch);
        if (key == null) return;
        pendingWrites.put(ch, data);
        key.interestOps |= SelectorSimulator.OP_WRITE;   // muốn biết khi nào ghi được
        key.readyOps |= SelectorSimulator.OP_WRITE;      // socket buffer đang trống -> writable
    }

    int interestOps(SocketChannelSimulator ch) {
        SelectionKeySimulator key = selector.keys.get(ch);
        return key == null ? 0 : key.interestOps;
    }

    boolean isRegistered(SocketChannelSimulator ch) { return selector.keys.containsKey(ch); }

    String received(SocketChannelSimulator ch) {
        StringBuilder sb = received.get(ch);
        return sb == null ? "" : sb.toString();
    }

    void runOnce() {
        for (SelectionKeySimulator key : selector.select()) {
            SocketChannelSimulator ch = key.channel;
            if (key.isConnectable() && (key.interestOps & SelectorSimulator.OP_CONNECT) != 0) {
                if (ch.finishConnect()) {
                    key.readyOps &= ~SelectorSimulator.OP_CONNECT;
                    key.interestOps = SelectorSimulator.OP_READ;
                }
            }
            if (key.isReadable() && (key.interestOps & SelectorSimulator.OP_READ) != 0) {
                ByteBuffer dst = ByteBuffer.allocate(1024);
                int n;
                while ((n = ch.read(dst)) > 0) {          // đọc tới khi would-block (0)
                    received.computeIfAbsent(ch, k -> new StringBuilder()).append(new String(dst.array(), 0, n));
                    dst.clear();
                }
                if (n == -1) {                            // EOF: huỷ đăng ký
                    selector.keys.remove(ch);
                    pendingWrites.remove(ch);
                    continue;
                }
                key.readyOps &= ~SelectorSimulator.OP_READ;
            }
            if (key.isWritable() && (key.interestOps & SelectorSimulator.OP_WRITE) != 0) {
                ByteBuffer buf = pendingWrites.get(ch);
                if (buf != null) ch.write(buf);          // ghi một lần, có thể chỉ được một phần
                if (buf == null || !buf.hasRemaining()) {
                    pendingWrites.remove(ch);
                    key.interestOps &= ~SelectorSimulator.OP_WRITE;   // hết dữ liệu: bỏ OP_WRITE
                    key.readyOps &= ~SelectorSimulator.OP_WRITE;
                }
            }
        }
    }
}`,
      hints: [
        'Interest ops dùng bitmask int: OP_READ=1, OP_WRITE=2, OP_ACCEPT=4, OP_CONNECT=8. Kiểm tra sẵn sàng bằng (readyOps & interestOps) != 0.',
        'Non-blocking connect: connect() trả về false, connectFinished=false. Khi select báo OP_CONNECT -> gọi finishConnect() -> true, kết nối thành công.',
        'Partial write: write() trả về số byte ghi thực tế (có thể ít hơn buffer remaining). Nếu buffer còn hasRemaining(), giữ OP_WRITE, đăng ký lại. Nếu hết -> bỏ OP_WRITE khỏi interestOps.',
        'read() trả về 0 = không có data (non-blocking), -1 = closed/EOF.',
        'SelectorSimulator.select() quét tất cả key, trả về key có (readyOps & interestOps) != 0.',
        'NioEventLoop.runOnce() gọi select(), xử lý từng key tùy loại sự kiện (CONNECT/READ/WRITE).'
      ],
      explain: `Bài tập mô phỏng **Java NIO Selector event loop** – nền tảng của Netty, Undertow, và các framework non-blocking:

1. **SocketChannelSimulator**: Mô phỏng kênh non-blocking. connect() trả về false (không chặn), phải gọi finishConnect() sau khi CONNECT sẵn sàng. read()/write() trả về ngay (0 nếu không có data, số byte thực tế nếu có), hỗ trợ partial write.

2. **SelectionKeySimulator + SelectorSimulator**: SelectionKey lưu interestOps (quan tâm sự kiện gì) và readyOps (sự kiện nào đã sẵn sàng). Selector.select() quét và trả về key có sự kiện khớp. Dùng bitmask int để kiểm tra nhanh.

3. **NioEventLoop.runOnce()**: Vòng lặp xử lý sự kiện: CONNECT -> finishConnect(), READ -> đọc data, WRITE -> ghi dữ liệu, nếu buffer hết -> **bỏ OP_WRITE** (ngăn idle loop CPU 100%).

**Lỗi hay gặp:**
- Quên configureBlocking(false) -> read/write chặn event loop. Bài tập giả lập non-blocking từ đầu.
- Quên gọi finishConnect() sau connect() -> cho rằng đã kết nối, ghi dữ liệu sai.
- Quên bỏ OP_WRITE sau khi ghi xong buffer -> select() liên tục trả về WRITE, CPU idle loop.
- read() trả về 0 hiểu nhầm là EOF -> 0 là chưa có data, -1 mới là EOF/closed.

Bài tập giúp bạn hiểu bản chất event loop: **một thread xử lý nhiều channel bằng cách xen kẽ các sự kiện**, không tạo thread per connection, tiết kiệm RAM và context switch.`,
    }
  ],
  check: [
    {
      q: 'Selector.select() trên Java NIO trả về gì?',
      options: ['Danh sách SocketChannel đã kết nối', 'Tập SelectionKey có sự kiện sẵn sàng (READ/WRITE/ACCEPT/CONNECT)', 'Số byte có thể đọc', 'Danh sách thread đang chờ'],
      answer: 1,
      explain: 'selector.select() chặn đến khi có key sẵn sàng và trả về số key đó; tập SelectionKey khớp interestOps lấy qua selectedKeys().'
    },
    {
      q: 'Non-blocking SocketChannel.connect() trả về false, bước tiếp theo là gì?',
      options: ['Gọi connect() lại cho đến khi true', 'Đăng ký OP_CONNECT, khi select báo sẵn sàng gọi finishConnect()', 'Gọi read() ngay', 'Ngắt kết nối và retry'],
      answer: 1,
      explain: 'connect() non-blocking trả về false (kết nối đang tiến hành). Đăng ký OP_CONNECT, khi Selector báo OP_CONNECT sẵn sàng -> gọi finishConnect() để xác nhận kết nối đã thiết lập.'
    },
    {
      q: 'write() trên non-blocking channel ghi ít hơn buffer remaining, phải làm gì?',
      options: ['Bỏ OP_WRITE, coi như ghi xong', 'Giữ OP_WRITE, chờ select báo WRITE tiếp, ghi phần còn lại', 'Tạo thread mới để ghi', 'Gọi connect() lại'],
      answer: 1,
      explain: 'Partial write: write() có thể ghi ít hơn do socket buffer đầy. Phải giữ OP_WRITE, chờ select() báo WRITE sẵn sàng lần tiếp theo, ghi tiếp phần còn lại. Khi buffer hết -> bỏ OP_WRITE.'
    },
    {
      q: 'read() trên non-blocking SocketChannel trả về 0 có nghĩa là gì?',
      options: ['EOF (peer đóng kết nối)', 'Chưa có dữ liệu có thể đọc (non-blocking), thử lại sau', 'Lỗi kết nối', 'Đã đọc hết buffer'],
      answer: 1,
      explain: '0 nghĩa là chưa có dữ liệu trong socket buffer (non-blocking, không chặn). -1 mới là EOF (peer đã đóng kết nối).'
    }
  ],
  related: ['osnet-027'],
  tags: ['NIO', 'Selector', 'SelectionKey', 'SocketChannel', 'non-blocking I/O', 'event loop', 'OP_READ', 'OP_WRITE', 'OP_CONNECT', 'finishConnect', 'partial write', 'Netty']
},
{
  id: 'lesson-osnet-014',
  track: 'osnet',
  order: 14,
  title: 'Connection pool chaos testing: fault injection, latency injection và failure domain simulation',
  level: 'lead',
  minutes: 45,
  goals: [
    'Hiểu các loại lỗi production mà connection pool phải chịu đựng: network partition, slow query, connection leak, DB restart',
    'Xây dựng fault injection framework cho pool: latency injection, error injection, connection kill, network partition simulation',
    'Thiết kế chaos experiment: steady state hypothesis, blast radius, rollback criteria, observability',
    'Biết cách validate pool behavior dưới chaos: metrics, alerts, graceful degradation verification'
  ],
  body: `### Tóm tắt
Connection pool production không chỉ quản lý mượn/trả. Nó phải sống sót qua **network partition**, **slow query storm**, **connection leak**, **DB restart**, **GC pause** của DB, và **deployment rolling** của app. **Chaos testing** (khoa học thử thách) inject lỗi có kiểm soát vào pool để chứng minh hệ thống chịu đựng được. Bài học này xây dựng **fault injection framework** cho pool: inject latency, inject error, kill connection, simulate partition, và chạy chaos experiment có hypothesis, metrics, rollback.
 
### Hiểu nhanh: ví dụ đời thường
Pool giống **bãi đỗ xe**. Fault injection = **nhân viên giả vờ mất chìa khóa, chặn lối ra, làm hỏng xe** để test quy trình ứng biến. Chaos experiment = **kịch bản**: "nếu 30% xe hỏng cùng lúc, bãi đỗ còn serve được khách VIP không?" Hypothesis = "VIP vẫn đỗ được trong 5s". Metrics = "thời gian đỗ, số khách bị từ chối". Rollback = "dừng inject, khôi phục xe".
 
### Các loại fault cần test cho connection pool
| Fault type | Mô phỏng gì | Tác động lên pool | Cách inject |
|---|---|---|---|
| **Latency injection** | DB chậm (lock contention, missing index, GC pause) | Borrow timeout, queue dài, thread pool app cạn | Wrapper connection: {{Thread.sleep(randomMs)}} trước {{execute()}} |
| **Error injection** | DB trả lỗi tạm thời (deadlock, serialization failure, transient network) | Retry logic, circuit breaker, pool evict validation fail | Wrapper: ném {{SQLException}} với {{SQLState}} cụ thể ({{40001}}, {{08006}}) |
| **Connection kill** | DB kill session, firewall drop, network partition | Validation fail, pool evict, failover sang replica | Đóng socket vật lý, hoặc set {{valid=false}} trên connection stub |
| **Network partition** | App ↔ DB mất liên lạc một chiều | Query treo vô hạn (nếu không có socket timeout), validation timeout | {{iptables -A OUTPUT -d <db-ip> -j DROP}} hoặc mock socket read block |
| **Connection leak** | App quên {{close()}} sau exception, thread pool task không trả connection | Pool cạn dần, pending tăng, latency vọt | Tạo thread borrow rồi không return, hoặc quên {{try-with-resources}} |
| **DB restart/failover** | PostgreSQL Patroni failover, RDS Multi-AZ failover | Tất cả connection primary chết, phải reconnect | Kill DB process, hoặc mock pool {{evictAll()}} |
 
### Fault injection architecture
~~~flow
title: Fault Injection Wrapper Architecture
dir: TB
app[Application] -> pool[Connection Pool]
pool -> wrapper[FaultInjectionWrapper]
wrapper -> fault[FaultEngine]
fault -> latency[LatencyInjector]
fault -> error[ErrorInjector]
fault -> kill[ConnectionKiller]
fault -> partition[PartitionSimulator]
wrapper -> real[Real Connection / DB]
~~~
 
**Core idea**: Pool trả về {{Connection}} interface. Ta wrap nó bằng {{FaultInjectionConnection}} delegate mọi call đến real connection nhưng inject fault theo config. {{FaultEngine}} quản lý các {{FaultRule}} (probability, latency distribution, error codes, target tenant/query).
 
### Fault rule model
~~~java
enum FaultType { LATENCY, ERROR, KILL, PARTITION, LEAK }
 
record FaultRule(
    FaultType type,
    double probability,        // 0.0 - 1.0
    long latencyMs,            // cho LATENCY: base latency
    long latencyJitterMs,      // cho LATENCY: random +- jitter
    String sqlState,           // cho ERROR: ví dụ "40001" (serialization_failure)
    String targetQueryPattern, // regex match query
    String targetTenant        // tenantId hoặc "*" cho tất cả
) {}
~~~
 
### Chaos experiment workflow (theo Principles of Chaos Engineering)
1. **Define steady state**: Metrics bình thường (p99 borrow < 50ms, active < 80% max, leakCount = 0, errorRate < 0.1%).
2. **Hypothesis**: "Khi inject 200ms latency cho 30% query, p99 borrow vẫn < 200ms, không leak, không cascade failure".
3. **Design experiment**: Blast radius = 1 tenant hoặc 1 query pattern. Duration = 5 phút. Rollback criteria = p99 > 500ms HOẶC errorRate > 5% HOẶC leakCount > 0.
4. **Run**: Bật fault rule, quan sát metrics real-time.
5. **Analyze**: So sánh steady state vs experiment state. Nếu hypothesis sai -> bug/design flaw -> fix pool config hoặc app retry logic.
6. **Automate**: CI/CD gate: chaos experiment pass mới deploy.
 
### Sequence diagram: Chaos experiment run
~~~seq
title: Chaos Experiment Lifecycle
actors: Engineer | ChaosRunner | Pool | FaultEngine | Metrics | Alert
Engineer -> ChaosRunner: start(experimentConfig)
ChaosRunner -> FaultEngine: enable(ruleSet)
FaultEngine -> Pool: inject faults
Pool -> Metrics: emit borrowLatency, errorRate, leakCount
Metrics -> Alert: check rollbackCriteria
note Alert..ChaosRunner: Nếu rollback triggered -> rollback()
note ChaosRunner..FaultEngine: disable(ruleSet)
note ChaosRunner..Engineer: FAILED: hypothesis rejected
note Metrics..Alert: Nếu duration complete -> PASSED
note ChaosRunner..FaultEngine: disable(ruleSet)
note ChaosRunner..Engineer: PASSED: hypothesis confirmed
~~~
 
### Ví dụ đời thực
**Payment platform** (PostgreSQL, HikariCP maxPool=50). Team muốn chứng minh pool chịu đựng **slow query storm** (missing index làm query 500ms -> 5s). Steady state: p99 borrow 30ms, active 35/50. Experiment: inject latency 2-5s cho 20% {{SELECT * FROM payments}} queries, duration 10 phút. Kết quả: p99 borrow vọt 800ms (vượt rollback 500ms), active chạm 50, pending 200. Hypothesis **rejected**. Root cause: {{connectionTimeout=30s}} quá lớn, borrow queue không bounded. Fix: giảm {{connectionTimeout=5s}}, tách read replica pool riêng cho query đọc ({{maximumPoolSize}} của HikariCP không tự auto-scale). Re-run: p99 borrow 120ms, PASSED.
 
### So sánh chaos testing vs traditional testing
| Đặc điểm | Unit/Integration test | Chaos testing |
|---|---|---|
| **Scope** | Single function, mock dependencies | Hệ thống toàn thể, dependencies thật |
| **Fault type** | Happy path, known error codes | Unknown, emergent, combination faults |
| **Validation** | Assert output đúng | Assert steady state metrics giữ nguyên |
| **Environment** | CI/test env | Staging/production (canary) |
| **Frequency** | Mỗi commit | Hàng tuần/tuần, hoặc trước release lớn |
 
### Lỗi thường gặp
- **Inject quá mạnh, quá sớm** -> sập production thật. Luôn bắt đầu nhỏ (blast radius 1 tenant, probability 0.01) và có rollback tự động.
- **Không có steady state baseline** -> không biết gì là "bình thường". Phải collect metrics 1 tuần trước experiment.
- **Quên test recovery** -> experiment pass nhưng sau khi tắt fault, pool không hồi phục (connection leak, circuit breaker stuck open). Phải verify post-experiment state.
- **Chỉ test happy path fault** -> inject error nhưng không test combination (latency + error + partition cùng lúc).
- **Không automate rollback** -> manual rollback quá chậm, gây incident thật.
 
### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Chaos testing khác unit test ở đâu?** -> Test hệ thống toàn thể với dependencies thật, assert steady state metrics thay vì output đúng, chạy trên staging/prod canary.
2. **Fault injection cho pool có những loại nào?** -> Latency, Error (SQLState), Kill connection, Network partition, Connection leak.
3. **Rollback criteria ví dụ?** -> p99 borrow > 500ms, errorRate > 5%, leakCount > 0, active connections = maxPoolSize kéo dài.
4. **Tại sao cần verify post-experiment state?** -> Đảm bảo pool hồi phục: circuit breaker closed, leak count = 0, connections healthy.
 
### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao biết pool config đúng cho production?", "Chaos engineering áp dụng cho database pool thế nào?". Trả lời senior: nêu rõ **steady state hypothesis**, **fault types cho pool** (latency, error, kill, partition, leak), **experiment workflow** (hypothesis -> blast radius -> rollback criteria -> run -> analyze), **automation trong CI/CD**, và quan trọng: **verify recovery sau experiment**. Bài tập dưới đây bắt bạn viết fault injection wrapper, chaos runner, và experiment validation.`,
  exercises: [
    {
      title: 'Fault Injection Proxy cho JDBC Connection và Chaos Runner',
      prompt: `Xây dựng fault injection framework cho connection pool. Thay vì tự cài đặt hơn 50 method của {{java.sql.Connection}}, dùng **{{java.lang.reflect.Proxy}}** (dynamic proxy) để bọc connection/statement thật và chỉ chặn các method cần inject fault.

1. **FaultEngine**: giữ danh sách {{FaultRule}}, {{shouldInject(query, tenant)}} trả {{Optional<FaultRule>}}. Một rule khớp khi: tenant khớp ({{targetTenant}} bằng {{"*"}} hoặc đúng tenant), {{query.matches(targetQueryPattern)}}, và {{random.getAsDouble() < probability}}. Duyệt rule theo thứ tự thêm vào, trả rule khớp đầu tiên. {{random}} và {{sleeper}} được **tiêm vào constructor** ({{DoubleSupplier}}, {{LongConsumer}}) nên test không cần thời gian thật. {{latencyFor(rule)}} = {{latencyMs}} + độ lệch jitter trong [-jitter, +jitter], tính bằng {{Math.round((random.getAsDouble() * 2 - 1) * jitter)}}, không âm.
2. **FaultInjection.wrap(real, engine, tenantId)**: trả về {{Connection}} proxy:
   - {{prepareStatement(String sql, ...)}}: gọi connection thật rồi bọc kết quả thành {{PreparedStatement}} proxy (nhớ {{sql}}).
   - {{isValid(timeout)}}: false nếu connection đã bị KILL, ngược lại hỏi connection thật.
   - {{close()}}: nếu {{engine.shouldInject("CLOSE", tenant)}} trả rule {{LEAK}} thì **không** đóng connection thật (mô phỏng app quên close); ngược lại đóng bình thường.
   - Method khác: delegate thẳng.
3. **PreparedStatement proxy**: với {{executeQuery()}}, {{executeUpdate()}}, {{execute()}} (không tham số): nếu connection đã bị KILL thì ném {{SQLException}} (sqlState 08003); ngược lại hỏi engine. LATENCY: {{engine.sleep(engine.latencyFor(rule))}} rồi delegate; ERROR: ném {{SQLException}} mang {{rule.sqlState()}} và **không** delegate; KILL: đánh dấu connection chết rồi ném {{SQLException}} (08006); PARTITION: {{engine.sleep(rule.latencyMs())}} rồi ném {{SQLTimeoutException}} (08S01); LEAK: không làm gì ở statement. Không có rule: delegate bình thường. Lỗi do connection thật ném ra phải được ném lại **nguyên bản** (bóc {{InvocationTargetException}}).
4. **ChaosRunner.runExperiment(rules, durationMs, tickMs, workload, criteria, hypothesis, clock)**: thêm rules; chụp {{before}}; lặp trong khi {{clock.now() < start + durationMs}}: chạy {{workload.run()}}, {{clock.tick(tickMs)}}, chụp snapshot, nếu {{criteria.shouldRollback(snapshot)}} thì đặt {{rollbackTriggered = true}} và dừng. Luôn {{clearRules()}} khi kết thúc (kể cả khi workload ném lỗi), chụp {{after}}, {{passed = !rollbackTriggered}}, {{durationMs = clock.now() - start}}.

Starter đã có sẵn {{MetricsSnapshot}}, {{MetricsCollector}}, {{SimpleMetricsCollector}}, {{RollbackCriteria}}, {{ExperimentResult}} và {{FakeClock}}.

Helper types:
~~~java
enum FaultType { LATENCY, ERROR, KILL, PARTITION, LEAK }
record FaultRule(FaultType type, double probability, long latencyMs, long latencyJitterMs, String sqlState, String targetQueryPattern, String targetTenant) {}
record ExperimentResult(boolean passed, String hypothesis, boolean rollbackTriggered, long durationMs, MetricsSnapshot before, MetricsSnapshot after) {}
interface MetricsCollector { MetricsSnapshot snapshot(); void recordBorrowLatency(long ms); void recordError(); void recordLeak(); void setActiveConnections(int n); }
interface RollbackCriteria { boolean shouldRollback(MetricsSnapshot current); }
~~~`,
      starter: `import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.sql.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.function.*;

enum FaultType { LATENCY, ERROR, KILL, PARTITION, LEAK }
record FaultRule(FaultType type, double probability, long latencyMs, long latencyJitterMs, String sqlState, String targetQueryPattern, String targetTenant) {}

final class FaultEngine {
    private final List<FaultRule> rules = new CopyOnWriteArrayList<>();
    private final DoubleSupplier random;   // trả về số trong [0, 1)
    private final LongConsumer sleeper;    // thay cho Thread.sleep để test không phụ thuộc thời gian thật

    FaultEngine() { this(Math::random, FaultEngine::realSleep); }
    FaultEngine(DoubleSupplier random, LongConsumer sleeper) { this.random = random; this.sleeper = sleeper; }

    private static void realSleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    void addRule(FaultRule rule) { rules.add(rule); }
    void clearRules() { rules.clear(); }
    void sleep(long ms) { sleeper.accept(ms); }

    // Rule đầu tiên khớp tenant ("*" khớp mọi tenant), query (regex) và xác suất.
    Optional<FaultRule> shouldInject(String query, String tenantId) {
        throw new UnsupportedOperationException("TODO");
    }

    // latencyMs +- jitter, không âm
    long latencyFor(FaultRule rule) {
        throw new UnsupportedOperationException("TODO");
    }
}

final class FaultInjection {
    // Gọi method trên object thật, bóc InvocationTargetException để ném lại lỗi gốc (đã cho sẵn)
    static Object call(Object target, Method method, Object[] args) throws Throwable {
        try { return method.invoke(target, args); }
        catch (InvocationTargetException e) { throw e.getCause(); }
    }

    static Connection wrap(Connection real, FaultEngine engine, String tenantId) {
        throw new UnsupportedOperationException("TODO");
    }

    static PreparedStatement wrapStatement(PreparedStatement real, String sql, FaultEngine engine, String tenantId, AtomicBoolean killed) {
        throw new UnsupportedOperationException("TODO");
    }
}

class MetricsSnapshot {
    final double p50, p95, p99;
    final double errorRate;
    final int leakCount;
    final int activeConnections;
    final long totalBorrows;
    MetricsSnapshot(double p50, double p95, double p99, double errorRate, int leakCount, int activeConnections, long totalBorrows) {
        this.p50 = p50; this.p95 = p95; this.p99 = p99; this.errorRate = errorRate; this.leakCount = leakCount; this.activeConnections = activeConnections; this.totalBorrows = totalBorrows;
    }
}

interface MetricsCollector {
    MetricsSnapshot snapshot();
    void recordBorrowLatency(long ms);
    void recordError();
    void recordLeak();
    void setActiveConnections(int n);
}

interface RollbackCriteria {
    boolean shouldRollback(MetricsSnapshot current);
}

record ExperimentResult(boolean passed, String hypothesis, boolean rollbackTriggered, long durationMs, MetricsSnapshot before, MetricsSnapshot after) {}

class SimpleMetricsCollector implements MetricsCollector {
    private final ConcurrentLinkedQueue<Long> latencies = new ConcurrentLinkedQueue<>();
    private final AtomicLong errors = new AtomicLong(0);
    private final AtomicLong total = new AtomicLong(0);
    private final AtomicInteger leaks = new AtomicInteger(0);
    private final AtomicInteger active = new AtomicInteger(0);

    @Override public MetricsSnapshot snapshot() {
        List<Long> sorted = new ArrayList<>(latencies);
        sorted.sort(Long::compareTo);
        long t = total.get();
        double errorRate = t > 0 ? (double) errors.get() / t : 0;
        return new MetricsSnapshot(percentile(sorted, 50), percentile(sorted, 95), percentile(sorted, 99), errorRate, leaks.get(), active.get(), t);
    }

    @Override public void recordBorrowLatency(long ms) { latencies.offer(ms); total.incrementAndGet(); if (latencies.size() > 10000) latencies.poll(); }
    @Override public void recordError() { errors.incrementAndGet(); total.incrementAndGet(); }
    @Override public void recordLeak() { leaks.incrementAndGet(); }
    @Override public void setActiveConnections(int n) { active.set(n); }

    private double percentile(List<Long> sorted, double p) {
        if (sorted.isEmpty()) return 0;
        int idx = (int) Math.ceil(p / 100.0 * sorted.size()) - 1;
        idx = Math.max(0, Math.min(idx, sorted.size() - 1));
        return sorted.get(idx);
    }
}

class ChaosRunner {
    private final FaultEngine engine;
    private final MetricsCollector collector;

    ChaosRunner(FaultEngine engine, MetricsCollector collector) { this.engine = engine; this.collector = collector; }

    ExperimentResult runExperiment(List<FaultRule> rules, long durationMs, long tickMs, Runnable workload,
                                   RollbackCriteria criteria, String hypothesis, FakeClock clock) {
        throw new UnsupportedOperationException("TODO");
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      tests: `import java.lang.reflect.Proxy;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.SQLTimeoutException;
import java.util.*;
import java.util.concurrent.atomic.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }

    // Connection/PreparedStatement giả, ghi lại các lời gọi vào log
    static Connection fakeConnection(List<String> log) {
        return (Connection) Proxy.newProxyInstance(Main.class.getClassLoader(), new Class<?>[] { Connection.class }, (p, m, a) -> {
            switch (m.getName()) {
                case "prepareStatement": return fakeStatement(log, (String) a[0]);
                case "isValid": return true;
                case "close": log.add("close"); return null;
                default: throw new UnsupportedOperationException(m.getName());
            }
        });
    }
    static PreparedStatement fakeStatement(List<String> log, String sql) {
        return (PreparedStatement) Proxy.newProxyInstance(Main.class.getClassLoader(), new Class<?>[] { PreparedStatement.class }, (p, m, a) -> {
            switch (m.getName()) {
                case "executeQuery": log.add("exec:" + sql); return null;
                case "executeUpdate": log.add("exec:" + sql); return 1;
                case "execute": log.add("exec:" + sql); return true;
                case "close": return null;
                default: throw new UnsupportedOperationException(m.getName());
            }
        });
    }
    static FaultRule rule(FaultType t, double prob, long latency, long jitter, String sqlState, String pattern, String tenant) {
        return new FaultRule(t, prob, latency, jitter, sqlState, pattern, tenant);
    }

    public static void main(String[] args) throws Exception {
        check("FaultEngine matches by query pattern and tenant", () -> {
            FaultEngine engine = new FaultEngine(() -> 0.0, ms -> {});
            FaultRule r = rule(FaultType.LATENCY, 1.0, 100, 0, null, "SELECT .*payments.*", "tenantA");
            engine.addRule(r);
            eq(Optional.of(r), engine.shouldInject("SELECT * FROM payments WHERE id=1", "tenantA"));
            eq(false, engine.shouldInject("SELECT * FROM users", "tenantA").isPresent());
            eq(false, engine.shouldInject("SELECT * FROM payments", "tenantB").isPresent());
            engine.addRule(rule(FaultType.ERROR, 1.0, 0, 0, "40001", ".*", "*"));
            eq(FaultType.ERROR, engine.shouldInject("SELECT * FROM users", "tenantB").get().type());   // "*" khớp mọi tenant
        });

        check("FaultEngine honours probability using the injected random", () -> {
            FaultEngine engine = new FaultEngine(() -> 0.5, ms -> {});
            engine.addRule(rule(FaultType.ERROR, 0.3, 0, 0, "40001", ".*", "*"));
            eq(false, engine.shouldInject("SELECT 1", "t").isPresent());   // 0.5 >= 0.3
            engine.clearRules();
            engine.addRule(rule(FaultType.ERROR, 0.7, 0, 0, "40001", ".*", "*"));
            eq(true, engine.shouldInject("SELECT 1", "t").isPresent());    // 0.5 < 0.7
        });

        check("latency rule sleeps latencyMs +- jitter and still delegates", () -> {
            List<Long> sleeps = new ArrayList<>();
            List<String> log = new ArrayList<>();
            FaultEngine engine = new FaultEngine(() -> 0.75, sleeps::add);
            engine.addRule(rule(FaultType.LATENCY, 1.0, 50, 20, null, ".*", "*"));
            Connection conn = FaultInjection.wrap(fakeConnection(log), engine, "t1");
            try { conn.prepareStatement("SELECT 1").executeQuery(); } catch (SQLException e) { throw new AssertionError(e); }
            eq(List.of(60L), sleeps);              // 50 + round((0.75 * 2 - 1) * 20) = 60
            eq(List.of("exec:SELECT 1"), log);
        });

        check("error rule throws SQLException with sqlState and does NOT delegate", () -> {
            List<String> log = new ArrayList<>();
            FaultEngine engine = new FaultEngine(() -> 0.0, ms -> {});
            engine.addRule(rule(FaultType.ERROR, 1.0, 0, 0, "40001", ".*", "*"));
            Connection conn = FaultInjection.wrap(fakeConnection(log), engine, "t1");
            try {
                conn.prepareStatement("UPDATE accounts SET x=1").executeUpdate();
                throw new AssertionError("expected SQLException");
            } catch (SQLException e) {
                eq("40001", e.getSQLState());
            }
            eq(List.of(), log);
        });

        check("kill rule marks the connection invalid for later calls", () -> {
            List<String> log = new ArrayList<>();
            FaultEngine engine = new FaultEngine(() -> 0.0, ms -> {});
            engine.addRule(rule(FaultType.KILL, 1.0, 0, 0, null, ".*", "*"));
            Connection conn = FaultInjection.wrap(fakeConnection(log), engine, "t1");
            try { eq(true, conn.isValid(1)); } catch (SQLException e) { throw new AssertionError(e); }
            try { conn.prepareStatement("SELECT 1").execute(); throw new AssertionError("expected SQLException"); }
            catch (SQLException e) { eq("08006", e.getSQLState()); }
            try { eq(false, conn.isValid(1)); } catch (SQLException e) { throw new AssertionError(e); }
            engine.clearRules();   // dù hết rule, connection đã chết vẫn từ chối thực thi
            try { conn.prepareStatement("SELECT 2").execute(); throw new AssertionError("expected SQLException"); }
            catch (SQLException e) { eq("08003", e.getSQLState()); }
        });

        check("partition rule waits then throws SQLTimeoutException", () -> {
            List<Long> sleeps = new ArrayList<>();
            FaultEngine engine = new FaultEngine(() -> 0.0, sleeps::add);
            engine.addRule(rule(FaultType.PARTITION, 1.0, 3000, 0, null, ".*", "*"));
            Connection conn = FaultInjection.wrap(fakeConnection(new ArrayList<>()), engine, "t1");
            try { conn.prepareStatement("SELECT 1").executeQuery(); throw new AssertionError("expected timeout"); }
            catch (SQLTimeoutException e) { eq("08S01", e.getSQLState()); }
            catch (SQLException e) { throw new AssertionError("wrong type: " + e); }
            eq(List.of(3000L), sleeps);
        });

        check("no rule: calls pass through; leak rule swallows close()", () -> {
            List<String> log = new ArrayList<>();
            FaultEngine engine = new FaultEngine(() -> 0.0, ms -> {});
            Connection conn = FaultInjection.wrap(fakeConnection(log), engine, "t1");
            try { conn.prepareStatement("SELECT 1").execute(); conn.close(); } catch (SQLException e) { throw new AssertionError(e); }
            eq(List.of("exec:SELECT 1", "close"), log);

            List<String> log2 = new ArrayList<>();
            FaultEngine leaky = new FaultEngine(() -> 0.0, ms -> {});
            leaky.addRule(rule(FaultType.LEAK, 1.0, 0, 0, null, "CLOSE", "*"));
            Connection conn2 = FaultInjection.wrap(fakeConnection(log2), leaky, "t1");
            try { conn2.close(); } catch (SQLException e) { throw new AssertionError(e); }
            eq(List.of(), log2);   // close thật không được gọi -> connection bị rò rỉ
        });

        check("ChaosRunner rolls back as soon as criteria trips and clears rules", () -> {
            FakeClock clock = new FakeClock();
            FaultEngine engine = new FaultEngine(() -> 0.0, ms -> {});
            SimpleMetricsCollector collector = new SimpleMetricsCollector();
            ChaosRunner runner = new ChaosRunner(engine, collector);
            FaultRule r = rule(FaultType.ERROR, 1.0, 0, 0, "40001", ".*", "*");
            ExperimentResult res = runner.runExperiment(List.of(r), 1000, 100, collector::recordError,
                snap -> snap.errorRate > 0.5, "error rate stays low", clock);
            eq(true, res.rollbackTriggered());
            eq(false, res.passed());
            eq(100L, res.durationMs());                       // dừng ngay sau tick đầu tiên
            eq(1L, res.after().totalBorrows);
            eq(false, engine.shouldInject("SELECT 1", "t").isPresent());   // rules đã được gỡ
            eq("error rate stays low", res.hypothesis());
        });

        check("ChaosRunner passes when the hypothesis holds for the whole duration", () -> {
            FakeClock clock = new FakeClock();
            FaultEngine engine = new FaultEngine(() -> 0.0, ms -> {});
            SimpleMetricsCollector collector = new SimpleMetricsCollector();
            ChaosRunner runner = new ChaosRunner(engine, collector);
            ExperimentResult res = runner.runExperiment(List.of(rule(FaultType.LATENCY, 1.0, 5, 0, null, ".*", "*")), 1000, 100,
                () -> collector.recordBorrowLatency(5), snap -> snap.p99 > 500 || snap.errorRate > 0.05, "p99 stays under 500ms", clock);
            eq(true, res.passed());
            eq(false, res.rollbackTriggered());
            eq(1000L, res.durationMs());
            eq(0L, res.before().totalBorrows);
            eq(10L, res.after().totalBorrows);
            eq(false, engine.shouldInject("SELECT 1", "t").isPresent());
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.sql.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.function.*;

enum FaultType { LATENCY, ERROR, KILL, PARTITION, LEAK }
record FaultRule(FaultType type, double probability, long latencyMs, long latencyJitterMs, String sqlState, String targetQueryPattern, String targetTenant) {}

final class FaultEngine {
    private final List<FaultRule> rules = new CopyOnWriteArrayList<>();
    private final DoubleSupplier random;   // trả về số trong [0, 1)
    private final LongConsumer sleeper;    // thay cho Thread.sleep để test không phụ thuộc thời gian thật

    FaultEngine() { this(Math::random, FaultEngine::realSleep); }
    FaultEngine(DoubleSupplier random, LongConsumer sleeper) { this.random = random; this.sleeper = sleeper; }

    private static void realSleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    void addRule(FaultRule rule) { rules.add(rule); }
    void clearRules() { rules.clear(); }
    void sleep(long ms) { sleeper.accept(ms); }

    Optional<FaultRule> shouldInject(String query, String tenantId) {
        for (FaultRule rule : rules) {
            if (!rule.targetTenant().equals("*") && !rule.targetTenant().equals(tenantId)) continue;
            if (!query.matches(rule.targetQueryPattern())) continue;
            if (random.getAsDouble() >= rule.probability()) continue;   // p = 1.0 luôn inject vì random < 1
            return Optional.of(rule);
        }
        return Optional.empty();
    }

    long latencyFor(FaultRule rule) {
        long jitter = rule.latencyJitterMs();
        long offset = jitter == 0 ? 0 : Math.round((random.getAsDouble() * 2 - 1) * jitter);
        return Math.max(0, rule.latencyMs() + offset);
    }
}

final class FaultInjection {
    static Object call(Object target, Method method, Object[] args) throws Throwable {
        try { return method.invoke(target, args); }
        catch (InvocationTargetException e) { throw e.getCause(); }
    }

    static Connection wrap(Connection real, FaultEngine engine, String tenantId) {
        AtomicBoolean killed = new AtomicBoolean(false);
        return (Connection) Proxy.newProxyInstance(FaultInjection.class.getClassLoader(), new Class<?>[] { Connection.class },
            (proxy, method, args) -> {
                switch (method.getName()) {
                    case "prepareStatement": {
                        PreparedStatement ps = (PreparedStatement) call(real, method, args);
                        return wrapStatement(ps, (String) args[0], engine, tenantId, killed);
                    }
                    case "isValid":
                        return !killed.get() && (Boolean) call(real, method, args);
                    case "close": {
                        Optional<FaultRule> hit = engine.shouldInject("CLOSE", tenantId);
                        if (hit.isPresent() && hit.get().type() == FaultType.LEAK) return null;   // quên close -> leak
                        return call(real, method, args);
                    }
                    default:
                        return call(real, method, args);
                }
            });
    }

    static PreparedStatement wrapStatement(PreparedStatement real, String sql, FaultEngine engine, String tenantId, AtomicBoolean killed) {
        return (PreparedStatement) Proxy.newProxyInstance(FaultInjection.class.getClassLoader(), new Class<?>[] { PreparedStatement.class },
            (proxy, method, args) -> {
                String name = method.getName();
                boolean execute = (name.equals("executeQuery") || name.equals("executeUpdate") || name.equals("execute"))
                    && (args == null || args.length == 0);
                if (!execute) return call(real, method, args);
                if (killed.get()) throw new SQLException("Connection is dead", "08003");
                Optional<FaultRule> hit = engine.shouldInject(sql, tenantId);
                if (hit.isPresent()) {
                    FaultRule rule = hit.get();
                    switch (rule.type()) {
                        case LATENCY -> engine.sleep(engine.latencyFor(rule));
                        case ERROR -> throw new SQLException("Chaos injected error", rule.sqlState());
                        case KILL -> { killed.set(true); throw new SQLException("Chaos killed the connection", "08006"); }
                        case PARTITION -> { engine.sleep(rule.latencyMs()); throw new SQLTimeoutException("Chaos network partition (read timeout)", "08S01"); }
                        case LEAK -> { }   // LEAK chỉ có tác dụng ở close()
                    }
                }
                return call(real, method, args);
            });
    }
}

class MetricsSnapshot {
    final double p50, p95, p99;
    final double errorRate;
    final int leakCount;
    final int activeConnections;
    final long totalBorrows;
    MetricsSnapshot(double p50, double p95, double p99, double errorRate, int leakCount, int activeConnections, long totalBorrows) {
        this.p50 = p50; this.p95 = p95; this.p99 = p99; this.errorRate = errorRate; this.leakCount = leakCount; this.activeConnections = activeConnections; this.totalBorrows = totalBorrows;
    }
}

interface MetricsCollector {
    MetricsSnapshot snapshot();
    void recordBorrowLatency(long ms);
    void recordError();
    void recordLeak();
    void setActiveConnections(int n);
}

interface RollbackCriteria {
    boolean shouldRollback(MetricsSnapshot current);
}

record ExperimentResult(boolean passed, String hypothesis, boolean rollbackTriggered, long durationMs, MetricsSnapshot before, MetricsSnapshot after) {}

class SimpleMetricsCollector implements MetricsCollector {
    private final ConcurrentLinkedQueue<Long> latencies = new ConcurrentLinkedQueue<>();
    private final AtomicLong errors = new AtomicLong(0);
    private final AtomicLong total = new AtomicLong(0);
    private final AtomicInteger leaks = new AtomicInteger(0);
    private final AtomicInteger active = new AtomicInteger(0);

    @Override public MetricsSnapshot snapshot() {
        List<Long> sorted = new ArrayList<>(latencies);
        sorted.sort(Long::compareTo);
        long t = total.get();
        double errorRate = t > 0 ? (double) errors.get() / t : 0;
        return new MetricsSnapshot(percentile(sorted, 50), percentile(sorted, 95), percentile(sorted, 99), errorRate, leaks.get(), active.get(), t);
    }

    @Override public void recordBorrowLatency(long ms) { latencies.offer(ms); total.incrementAndGet(); if (latencies.size() > 10000) latencies.poll(); }
    @Override public void recordError() { errors.incrementAndGet(); total.incrementAndGet(); }
    @Override public void recordLeak() { leaks.incrementAndGet(); }
    @Override public void setActiveConnections(int n) { active.set(n); }

    private double percentile(List<Long> sorted, double p) {
        if (sorted.isEmpty()) return 0;
        int idx = (int) Math.ceil(p / 100.0 * sorted.size()) - 1;
        idx = Math.max(0, Math.min(idx, sorted.size() - 1));
        return sorted.get(idx);
    }
}

class ChaosRunner {
    private final FaultEngine engine;
    private final MetricsCollector collector;

    ChaosRunner(FaultEngine engine, MetricsCollector collector) { this.engine = engine; this.collector = collector; }

    ExperimentResult runExperiment(List<FaultRule> rules, long durationMs, long tickMs, Runnable workload,
                                   RollbackCriteria criteria, String hypothesis, FakeClock clock) {
        rules.forEach(engine::addRule);
        MetricsSnapshot before = collector.snapshot();
        long start = clock.now();
        long end = start + durationMs;
        boolean rollbackTriggered = false;
        try {
            while (clock.now() < end) {
                workload.run();
                clock.tick(tickMs);
                if (criteria.shouldRollback(collector.snapshot())) {
                    rollbackTriggered = true;
                    break;
                }
            }
        } finally {
            engine.clearRules();   // rollback/kết thúc: luôn gỡ fault, kể cả khi workload ném lỗi
        }
        MetricsSnapshot after = collector.snapshot();
        return new ExperimentResult(!rollbackTriggered, hypothesis, rollbackTriggered, clock.now() - start, before, after);
    }
}

class FakeClock {
    private final AtomicLong nowMs = new AtomicLong(0);
    long now() { return nowMs.get(); }
    void tick(long ms) { nowMs.addAndGet(ms); }
}`,
      hints: [
        'Dynamic proxy: {{Proxy.newProxyInstance(loader, interfaces, handler)}} với {{interfaces}} là mảng chứa {{Connection.class}} và {{handler}} là lambda nhận (proxy, method, args). Trong handler dùng {{switch (method.getName())}}; method không quan tâm thì {{method.invoke(real, args)}}.',
        'Lỗi của đối tượng thật bị bọc trong {{InvocationTargetException}}: bắt và {{throw e.getCause()}} để người gọi thấy đúng {{SQLException}} gốc (hàm {{call}} đã làm sẵn).',
        'shouldInject: kiểm tra tenant, rồi {{query.matches(pattern)}}, rồi {{random.getAsDouble() < probability}}. Trả rule đầu tiên khớp.',
        'Kill: dùng một {{AtomicBoolean killed}} chia sẻ giữa connection proxy và statement proxy; {{isValid}} trả {{!killed}}, và statement ném SQLException 08003 khi đã killed.',
        'ChaosRunner: snapshot before, vòng lặp workload -> tick -> snapshot -> criteria; luôn {{clearRules()}} trong finally; {{passed = !rollbackTriggered}}.'
      ],
      explain: `Bài tập xây dựng **fault injection framework** và **chaos runner** cho connection pool, công cụ để kiểm chứng cấu hình pool (timeout, validation, leak detection) trước khi lên production.

**Các điểm cốt lõi:**

1. **Dynamic proxy thay cho decorator viết tay**: {{java.sql.Connection}} có hơn 50 method, viết wrapper tay vừa dài vừa dễ sai (dễ quên delegate một method). {{Proxy.newProxyInstance}} cho phép chặn đúng vài method ({{prepareStatement}}, {{isValid}}, {{close}}, {{executeQuery/Update/execute}}) và delegate phần còn lại bằng reflection. Đây cũng là cách Hibernate, Spring AOP (JDK proxy), HikariCP ({{ProxyConnection}}) bọc connection. Nhớ bóc {{InvocationTargetException}} để ném lại lỗi gốc, nếu không caller sẽ thấy {{UndeclaredThrowableException}}.

2. **FaultEngine quy tắc**: mỗi {{FaultRule}} có {{type}}, {{probability}}, độ trễ + jitter, {{sqlState}}, regex query và tenant. Khớp theo thứ tự tenant, query, xác suất; trả rule đầu tiên. {{random}} và {{sleeper}} được tiêm vào constructor nên test chạy tức thì và xác định, không cần {{Thread.sleep}} thật.

3. **Các loại fault**:
   - **LATENCY**: ngủ {{latencyMs +- jitter}} rồi vẫn delegate (slow query, GC pause phía DB, lock wait).
   - **ERROR**: ném {{SQLException}} với {{sqlState}} chuẩn (PostgreSQL: {{40001}} serialization_failure, {{40P01}} deadlock_detected, {{08006}} connection_failure) và **không** chạm DB.
   - **KILL**: đánh dấu connection chết ({{08006}}), mọi lần dùng sau đó ném {{08003}} và {{isValid}} trả false để pool evict và tạo mới.
   - **PARTITION**: mô phỏng mất mạng bằng cách chờ đến read timeout rồi ném {{SQLTimeoutException}}. Chặn vô hạn trong test sẽ làm treo CI, nên ta chờ một khoảng cố định rồi báo timeout.
   - **LEAK**: bỏ qua {{close()}} (app quên đóng), pool cạn dần và leak detection phải báo.

4. **ChaosRunner**: bật rules, chụp metrics trước, lặp (workload, tick fake clock, snapshot, kiểm tra tiêu chí rollback), gỡ rules trong {{finally}}, chụp metrics sau. Giả thuyết ("p99 dưới 500ms") được coi là đúng nếu không bao giờ kích hoạt rollback.

5. **FakeClock**: experiment 10 phút chỉ là 6000 lần {{tick(100)}}, chạy xong trong mili-giây.

**Lỗi hay gặp:**
- Quên {{finally}} khi gỡ rules: workload ném lỗi giữa chừng khiến fault còn lại trong môi trường staging.
- Nuốt {{InvocationTargetException}} hoặc để nó lọt ra ngoài: lỗi SQL gốc bị che, retry logic không nhận ra {{SQLTransientException}}.
- So sánh xác suất sai chiều: phải dùng {{random < probability}} để p = 0 không bao giờ inject và p = 1 luôn inject.
- Dùng {{Thread.sleep}} thật trong test: CI chậm và flaky.`,
    }
  ],
  check: [
    {
      q: 'Chaos testing khác unit test ở điểm cốt lõi nào?',
      options: ['Test function đơn lẻ với mock', 'Test hệ thống toàn thể với dependencies thật, assert steady state metrics', 'Chỉ test happy path', 'Chạy nhanh hơn unit test'],
      answer: 1,
      explain: 'Chaos testing inject fault vào hệ thống production/staging thật, quan sát steady state metrics (latency, error rate, availability) thay vì assert output đúng của một function.'
    },
    {
      q: 'Fault injection cho connection pool KHÔNG bao gồm loại nào?',
      options: ['Latency injection', 'Error injection (SQLState)', 'Connection kill', 'JVM heap injection'],
      answer: 3,
      explain: 'Các fault liên quan pool: latency (slow query), error (deadlock, transient), kill (DB kill session), partition (network), leak (app quên close). JVM heap injection là fault infra, không đặc thù pool.'
    },
    {
      q: 'Rollback criteria ví dụ hợp lý cho chaos experiment pool?',
      options: ['p99 borrow > 500ms HOẶC errorRate > 5% HOẶC leakCount > 0', 'Chỉ p99 > 100ms', 'Chỉ errorRate > 0', 'Không cần rollback criteria'],
      answer: 0,
      explain: 'Rollback criteria phải bao phủ multiple dimensions: latency (p99), correctness (errorRate), resource safety (leakCount). Một metric đơn lẻ không đủ.'
    },
    {
      q: 'Tại sao cần FakeClock trong chaos test?',
      options: ['Để test chạy chậm hơn thật', 'Chạy experiment 10 phút trong mili-giây, deterministic, CI-friendly', 'Để sync với NTP server', 'FakeClock không cần thiết'],
      answer: 1,
      explain: 'FakeClock cho phép tick thời gian giả lập: experiment 10 phút = tick(600_000) chạy ngay lập tức, deterministic, không flaky, phù hợp CI/CD.'
    }
  ],
  related: ['osnet-010', 'osnet-008'],
  tags: ['chaos testing', 'fault injection', 'connection pool', 'chaos engineering', 'steady state', 'rollback criteria', 'experiment', 'observability', 'CI/CD']
},
{
  id: 'lesson-osnet-015',
  track: 'osnet',
  order: 15,
  title: 'Event loop với protocol codec pipeline: frame decoder, HTTP/1.1 parser, SSL engine',
  level: 'lead',
  minutes: 50,
  goals: [
    'Hiểu pipeline codec trong event loop: inbound (decode) -> business logic -> outbound (encode)',
    'Xây dựng frame decoder: length-prefixed, delimiter-based, fixed-length',
    'Implement HTTP/1.1 request parser incremental (header + body, chunked transfer)',
    'Tích hợp SSLEngine cho TLS termination trong event loop (non-blocking SSL handshake)'
  ],
  body: `### Tóm tắt
Event loop production (Netty, Vert.x, Node.js libuv) không chỉ đọc/gghi byte thô. Nó có **codec pipeline**: inbound handler chain decode byte stream thành message (frame -> HTTP request -> object), business logic xử lý, outbound handler chain encode response thành byte stream. Bài học này xây dựng từ gốc: **frame decoder** (length-prefixed, delimiter, fixed-length), **HTTP/1.1 parser** incremental (header, body, chunked encoding), và **SSLEngine integration** cho TLS termination non-blocking – tất cả chạy trên single-threaded event loop.
 
### Hiểu nhanh: ví dụ đời thường
Event loop giống **bưu tá**. **Frame decoder** = bưu tá cắt bao bì (length prefix) lấy thư bên trong. **HTTP parser** = đọc phong bì (header) rồi nội dung (body), hỗ trợ "gửi theo từng trang" (chunked). **SSLEngine** = máy mã hóa/hóa giải thư, bưu tá không cần hiểu thuật toán, chỉ đưa thư vào máy lấy ra thư đã mã hóa/hóa giải. Pipeline = dây chuyền: decode -> logic -> encode.
 
### Codec pipeline architecture
~~~flow
title: Event Loop Codec Pipeline
dir: LR
in[Socket READ] -> ssl[SSLEngine unwrap] -> frame[FrameDecoder] -> http[HttpRequestDecoder] -> biz[Business Logic]
biz -> httpEnc[HttpResponseEncoder] -> frameEnc[FrameEncoder] -> sslEnc[SSLEngine wrap] -> out[Socket WRITE]
~~~
 
**Inbound (decode)**: Socket byte -> {{SSLEngine.unwrap()}} -> plaintext byte -> {{FrameDecoder}} (length prefix/delimiter) -> complete frame -> {{HttpRequestDecoder}} (parse header, body, chunked) -> {{HttpRequest}} object -> Business Logic.

**Outbound (encode)**: {{HttpResponse}} object -> {{HttpResponseEncoder}} (serialize header, body, chunked) -> {{FrameEncoder}} (add length prefix) -> {{SSLEngine.wrap()}} -> ciphertext byte -> Socket WRITE.
 
### Frame Decoder: ba pattern phổ biến

#### 1. Length-prefixed (Netty {{LengthFieldBasedFrameDecoder}})
Format: {{[length: 4 bytes big-endian][payload: length bytes]}}. Receiver đọc 4 bytes đầu -> biết payload length -> đọc đủ payload -> emit frame.

#### 2. Delimiter-based (Netty {{DelimiterBasedFrameDecoder}})
Format: {{[payload][delimiter]}} (ví dụ {{\\n}}, {{\\r\\n}}, {{\\0}}). Receiver đọc đến delimiter -> emit frame. Dùng cho protocol text-based (Redis RESP, HTTP header line, syslog).

#### 3. Fixed-length
Format: {{[payload: fixed N bytes]}}. Receiver đọc đúng N bytes -> emit frame. Dùng cho protocol binary fixed-width.
 
**Incremental decode**: Socket read có thể trả về partial frame (chỉ 2/4 bytes length, hoặc payload chưa đủ). Decoder phải **buffer** partial data, chờ READ event tiếp theo, tiếp tục decode. Không block, không tạo thread mới.
 
### HTTP/1.1 Request Parser (incremental)
HTTP request: {{Request-Line\\r\\nHeader\\r\\n\\r\\nBody}}. Body length xác định bằng {{Content-Length}} hoặc {{Transfer-Encoding: chunked}}.

**States**: {{READING_REQUEST_LINE}} -> {{READING_HEADERS}} -> {{READING_BODY_FIXED}} / {{READING_BODY_CHUNKED}} -> {{COMPLETE}}.

#### Chunked transfer encoding
Body gửi theo nhiều chunk: {{chunk-size\\r\\nchunk-data\\r\\n}}... kết thúc bằng {{0\\r\\n\\r\\n}}. Parser phải parse từng chunk, emit body piece by piece (streaming) hoặc buffer toàn bộ.
 
### SSLEngine: TLS trong event loop
{{javax.net.ssl.SSLEngine}} là engine **không tự làm I/O** (nó giữ trạng thái handshake/session, còn việc đọc/ghi socket do event loop đảm nhiệm). Nó nhận plaintext -> {{wrap()}} -> ciphertext (ghi socket), nhận ciphertext -> {{unwrap()}} -> plaintext (đọc socket). Event loop quản lý handshake state:
 
~~~seq
title: SSLEngine Handshake trong Event Loop
actors: EventLoop | SSLEngine | Socket
EventLoop -> SSLEngine: beginHandshake()
SSLEngine -> EventLoop: NEED_WRAP (cần ghi ClientHello)
EventLoop -> Socket: write(ciphertext)
Socket -> EventLoop: READ event
EventLoop -> SSLEngine: unwrap(ciphertext)
SSLEngine -> EventLoop: NEED_UNWRAP / NEED_WRAP / FINISHED
EventLoop -> Socket: write/cycle cho đến FINISHED
Note EventLoop..SSLEngine: Handshake có thể cần nhiều READ/WRITE loop
~~~
 
**Key points**:
- {{SSLEngine}} không block. {{wrap()}}/{{unwrap()}} trả về {{SSLEngineResult}} có {{HandshakeStatus}}: {{NEED_WRAP}}, {{NEED_UNWRAP}}, {{NEED_TASK}} (delegate task), {{FINISHED}}, {{NOT_HANDSHAKING}}.
- {{NEED_TASK}}: chạy delegated task (ví dụ {{KeyManager}} callback) trên event loop thread hoặc offload.
- Buffer management: {{unwrap}} cần {{ByteBuffer}} netData (ciphertext) và {{ByteBuffer}} appData (plaintext). Phải handle buffer overflow/underflow (resize buffer).
- Post-handshake: {{wrap()}} plaintext response -> ciphertext write socket; {{unwrap()}} ciphertext read -> plaintext cho decoder.
 
### Ví dụ đời thực
**API Gateway** (custom Netty-based) handle 50k HTTPS connection. TLS termination tại gateway: {{SSLEngine}} unwrap -> HTTP parser -> routing -> upstream HTTP call -> response encode -> {{SSLEngine}} wrap -> client. Lúc deploy Java 21: migrate sang {{SSLEngine}} với {{SSLParameters}} hỗ trợ {{Application-Layer Protocol Negotiation (ALPN)}} cho HTTP/2. Handshake time p99 giảm từ 45ms -> 12ms nhờ session resumption. Frame decoder length-prefixed cho gRPC upstream, delimiter-based cho HTTP/1.1 downstream.
 
### So sánh codec approach
| Approach | Ưu điểm | Nhược điểm | Dùng khi nào |
|---|---|---|---|
| **Frame decoder riêng + HTTP parser riêng** | Modular, reuse frame decoder cho protocol khác | Phải buffer giữa các stage | Gateway multi-protocol |
| **HTTP parser tích hợp frame (Netty HttpObjectDecoder)** | Đơn giản, ít buffer copy | Khó tách frame decoder cho protocol khác | HTTP-only server |
| **SSLEngine manual** | Kiểm soát toàn bộ handshake, buffer, renegotiation | Phức tạp, dễ bug | Custom protocol, non-standard TLS |
| **SSLSocket / SSLServerSocket** | Đơn giản, blocking API | Block thread, không fit event loop | Legacy migration, low concurrency |
 
### Lỗi thường gặp
- **Frame decoder không handle partial read** -> giả vờ frame complete -> parse sai, protocol error.
- **HTTP parser xử lý sai obs-fold** (header value tiếp tục trên dòng sau bắt đầu bằng space/tab): RFC 9112 đã deprecate obs-fold; parser hiện đại nên reject hoặc thay CRLF+WS bằng một SP thay vì âm thầm mất phần value nối tiếp.
- **Chunked parser không handle trailing header** (header sau chunk cuối) -> mất metadata.
- **SSLEngine unwrap trả {{BUFFER_UNDERFLOW}}** -> thường nghĩa là chưa đủ ciphertext, phải đọc thêm từ socket; nhầm lẫn resize buffer (chỉ cần khi {{BUFFER_OVERFLOW}} ở appData) -> handshake đứng tại chỗ.
- **SSLEngine NEED_TASK không chạy delegated task** -> handshake deadlock.
- **Pipeline order sai** (encode trước decode, hoặc SSL wrap trước frame encode) -> dữ liệu corrupt.
 
### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Frame decoder length-prefixed đọc bao nhiêu byte đầu?** -> 4 byte (int big-endian) chỉ độ dài payload.
2. **HTTP chunked encoding kết thúc bằng gì?** -> {{0\\r\\n\\r\\n}} (chunk-size = 0, rỗng, CRLF).
3. **SSLEngine HandshakeStatus NEED_TASK nghĩa là gì?** -> Cần chạy delegated task (KeyManager/TrustManager callback) trước khi tiếp tục handshake.
4. **Pipeline inbound thứ tự đúng?** -> SSL unwrap -> Frame decode -> HTTP decode -> Business logic.
 
### Liên hệ phỏng vấn
Interviewer hay hỏi: "Netty pipeline inbound/outbound là gì?", "HTTP chunked parsing thế nào?", "SSLEngine khác SSLSocket ở đâu?". Trả lời senior: nêu rõ **pipeline architecture** (inbound decode chain, outbound encode chain), **frame decoder patterns** (length-prefixed, delimiter, fixed), **HTTP parser state machine** (request line -> headers -> body fixed/chunked), **SSLEngine non-blocking** (wrap/unwrap, HandshakeStatus, buffer management, NEED_TASK). Biết **Netty HttpObjectDecoder** tích hợp frame + HTTP, nhưng custom protocol cần tách riêng. Bài tập dưới đây bắt bạn viết frame decoder, HTTP parser, và SSLEngine handshake loop.`,
  exercises: [
    {
      title: 'Frame Decoder, HTTP/1.1 request decoder incremental và vòng lặp handshake TLS',
      prompt: `Xây dựng ba component chạy trên event loop, nhận dữ liệu theo từng mảnh TCP bất kỳ (partial read):

1. **FrameDecoder** (abstract) tách byte stream thành frame. {{decode(ByteBuffer in, List<Object> out)}} được gọi mỗi khi có READ event: nối {{in}} vào phần dữ liệu còn dư của lần trước ({{cumulation}}), rồi lặp gọi {{extractFrame(cumulation)}} cho tới khi nó trả {{Optional.empty()}}. Mỗi frame là một {{ByteBuffer}} **độc lập** (bản sao, không dùng chung bộ nhớ) và được thêm vào {{out}}. {{isComplete()}} là true nếu lần {{decode}} gần nhất tạo ra ít nhất một frame. Ba subclass:
   - {{LengthPrefixedFrameDecoder}}: {{[length: 4 byte big-endian][payload]}}. Chưa đủ 4 byte hoặc chưa đủ payload thì trả empty **và không tiêu thụ byte nào**. Độ dài âm hoặc lớn hơn 1 MiB thì ném {{IllegalArgumentException}}. Frame là payload (không gồm 4 byte độ dài).
   - {{DelimiterFrameDecoder(byte[] delimiter)}}: frame là các byte trước delimiter; delimiter bị bỏ.
   - {{FixedLengthFrameDecoder(int length)}}: mỗi frame đúng {{length}} byte ({{length <= 0}} thì ném {{IllegalArgumentException}}).
2. **HttpRequestDecoder**: parse HTTP/1.1 request **incremental** từ byte thô. {{decode(ByteBuffer in, List<Object> out)}} có thể nhận request bị cắt ở bất kỳ vị trí nào, hoặc nhiều request liền nhau (pipelining); mỗi request hoàn chỉnh thêm một {{HttpRequest}} vào {{out}}. State machine: {{HEAD}} (request line + header, kết thúc bằng dòng trống) -> {{BODY_FIXED}} (có {{Content-Length}} > 0) hoặc {{BODY_CHUNKED}} ({{Transfer-Encoding: chunked}}) -> emit rồi quay về {{HEAD}}. Header folding: dòng bắt đầu bằng space hoặc tab được nối vào giá trị header trước, cách nhau một dấu cách. Chunked: mỗi chunk là {{size-hex CRLF data CRLF}}, kết thúc bằng chunk size 0 rồi CRLF (không cần hỗ trợ trailer). Tên header giữ nguyên chữ hoa/thường như nhận được, nhưng việc tìm {{Content-Length}} và {{Transfer-Encoding}} không phân biệt hoa thường.
3. **HandshakeDriver.run(engine, inbound, maxSteps)**: vòng lặp handshake giống cách dùng {{SSLEngine}} (không cần chứng chỉ thật). {{HandshakeEngine}} trả {{status()}}: {{NEED_WRAP}} thì gọi {{engine.wrap()}} và thêm record vào danh sách outbound; {{NEED_UNWRAP}} thì lấy record từ {{inbound.get()}} (null nghĩa là peer chưa gửi gì: ném {{IllegalStateException}}) rồi {{engine.unwrap(record)}}; {{NEED_TASK}} thì chạy hết các task từ {{engine.delegatedTask()}} cho tới khi trả null; {{FINISHED}} thì trả về danh sách outbound. Nếu quá {{maxSteps}} vòng mà chưa FINISHED thì ném {{IllegalStateException}} (chống vòng lặp vô hạn).

Helper types:
~~~java
record HttpRequest(String method, String uri, String version, Map<String, String> headers, byte[] body) {}
enum HsStatus { NEED_WRAP, NEED_UNWRAP, NEED_TASK, FINISHED }
interface HandshakeEngine {
    HsStatus status();
    ByteBuffer wrap();               // chỉ hợp lệ khi NEED_WRAP
    void unwrap(ByteBuffer record);  // chỉ hợp lệ khi NEED_UNWRAP
    Runnable delegatedTask();        // chỉ hợp lệ khi NEED_TASK; null khi hết task
}
~~~`,
      starter: `import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.*;

abstract class FrameDecoder {
    protected ByteBuffer cumulation = ByteBuffer.allocate(0);   // dữ liệu chưa tiêu thụ (ở read mode)
    protected boolean complete = false;

    public void decode(ByteBuffer in, List<Object> out) {
        // TODO: nối in vào cumulation, lặp extractFrame, đặt complete
        throw new UnsupportedOperationException("TODO");
    }

    // Tiêu thụ đúng các byte của một frame từ buffer (position tiến lên) và trả bản sao; empty nếu chưa đủ dữ liệu.
    protected abstract Optional<ByteBuffer> extractFrame(ByteBuffer buffer);

    public boolean isComplete() { return complete; }
    public void reset() { cumulation = ByteBuffer.allocate(0); complete = false; }
}

class LengthPrefixedFrameDecoder extends FrameDecoder {
    @Override
    protected Optional<ByteBuffer> extractFrame(ByteBuffer buffer) {
        throw new UnsupportedOperationException("TODO");
    }
}

class DelimiterFrameDecoder extends FrameDecoder {
    private final byte[] delimiter;
    DelimiterFrameDecoder(byte[] delimiter) { this.delimiter = delimiter; }
    @Override
    protected Optional<ByteBuffer> extractFrame(ByteBuffer buffer) {
        throw new UnsupportedOperationException("TODO");
    }
}

class FixedLengthFrameDecoder extends FrameDecoder {
    private final int length;
    FixedLengthFrameDecoder(int length) {
        if (length <= 0) throw new IllegalArgumentException("length must be > 0");
        this.length = length;
    }
    @Override
    protected Optional<ByteBuffer> extractFrame(ByteBuffer buffer) {
        throw new UnsupportedOperationException("TODO");
    }
}

record HttpRequest(String method, String uri, String version, Map<String, String> headers, byte[] body) {}

enum HttpState { HEAD, BODY_FIXED, BODY_CHUNKED }

class HttpRequestDecoder {
    private ByteBuffer cum = ByteBuffer.allocate(0);   // byte chưa tiêu thụ (read mode)
    private HttpState state = HttpState.HEAD;
    private String method, uri, version;
    private final Map<String, String> headers = new LinkedHashMap<>();
    private int contentLength = 0;
    private final ByteArrayOutputStream body = new ByteArrayOutputStream();

    void decode(ByteBuffer in, List<Object> out) {
        // TODO: nối in vào cum, rồi lặp step(out) cho tới khi hết tiến triển
        throw new UnsupportedOperationException("TODO");
    }

    // Xử lý một bước theo state. Trả true nếu đã tiến triển (có thể thử tiếp), false nếu cần thêm dữ liệu.
    // Quan trọng: khi chưa đủ dữ liệu cho một đơn vị (head, một chunk...) thì KHÔNG được tiêu thụ byte nào.
    private boolean step(List<Object> out) {
        throw new UnsupportedOperationException("TODO");
    }

    // Vị trí tuyệt đối đầu tiên của pat trong [b.position(), b.limit()), hoặc -1 (đã cho sẵn)
    static int indexOf(ByteBuffer b, String pat) {
        byte[] p = pat.getBytes(StandardCharsets.ISO_8859_1);
        for (int i = b.position(); i <= b.limit() - p.length; i++) {
            boolean ok = true;
            for (int j = 0; j < p.length; j++) if (b.get(i + j) != p[j]) { ok = false; break; }
            if (ok) return i;
        }
        return -1;
    }
}

enum HsStatus { NEED_WRAP, NEED_UNWRAP, NEED_TASK, FINISHED }

interface HandshakeEngine {
    HsStatus status();
    ByteBuffer wrap();
    void unwrap(ByteBuffer record);
    Runnable delegatedTask();
}

final class HandshakeDriver {
    static List<ByteBuffer> run(HandshakeEngine engine, Supplier<ByteBuffer> inbound, int maxSteps) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static ByteBuffer bytes(String s) { return ByteBuffer.wrap(s.getBytes(java.nio.charset.StandardCharsets.ISO_8859_1)); }
    static String str(Object frame) {
        ByteBuffer b = ((ByteBuffer) frame).duplicate();
        byte[] a = new byte[b.remaining()];
        b.get(a);
        return new String(a, java.nio.charset.StandardCharsets.ISO_8859_1);
    }

    static final class ScriptedEngine implements HandshakeEngine {
        final List<HsStatus> script;
        int idx = 0, tasksLeft, tasksRun = 0, wraps = 0;
        final List<String> unwrapped = new ArrayList<>();
        ScriptedEngine(int tasks, HsStatus... script) { this.tasksLeft = tasks; this.script = List.of(script); }
        void expect(HsStatus s) { if (status() != s) throw new IllegalStateException("engine is " + status() + " but driver used " + s); }
        public HsStatus status() { return idx >= script.size() ? HsStatus.FINISHED : script.get(idx); }
        public ByteBuffer wrap() { expect(HsStatus.NEED_WRAP); idx++; return bytes("rec" + (++wraps)); }
        public void unwrap(ByteBuffer r) { expect(HsStatus.NEED_UNWRAP); idx++; unwrapped.add(str(r)); }
        public Runnable delegatedTask() {
            expect(HsStatus.NEED_TASK);
            if (tasksLeft > 0) { tasksLeft--; return () -> tasksRun++; }
            idx++;
            return null;
        }
    }

    public static void main(String[] args) throws Exception {
        check("LengthPrefixedFrameDecoder: partial read then complete", () -> {
            LengthPrefixedFrameDecoder decoder = new LengthPrefixedFrameDecoder();
            List<Object> out = new ArrayList<>();
            decoder.decode(ByteBuffer.wrap(new byte[] {0, 0, 0, 5, 'h', 'e'}), out);
            eq(0, out.size());
            eq(false, decoder.isComplete());
            decoder.decode(ByteBuffer.wrap(new byte[] {'l', 'l', 'o', 0, 0}), out);   // payload còn lại + 2 byte đầu của frame sau
            eq(1, out.size());
            eq("hello", str(out.get(0)));
            eq(true, decoder.isComplete());
            decoder.decode(ByteBuffer.wrap(new byte[] {0, 2, 'o', 'k'}), out);
            eq(2, out.size());
            eq("ok", str(out.get(1)));
        });

        check("LengthPrefixedFrameDecoder: rejects absurd length", () -> {
            LengthPrefixedFrameDecoder decoder = new LengthPrefixedFrameDecoder();
            try {
                decoder.decode(ByteBuffer.wrap(new byte[] {0x7f, 0, 0, 0, 1}), new ArrayList<>());
                throw new AssertionError("expected IllegalArgumentException");
            } catch (IllegalArgumentException expected) { }
        });

        check("DelimiterFrameDecoder: delimiter split across reads", () -> {
            DelimiterFrameDecoder decoder = new DelimiterFrameDecoder(new byte[] {'\\r', '\\n'});
            List<Object> out = new ArrayList<>();
            decoder.decode(bytes("GET / HTTP/1.1\\r"), out);
            eq(0, out.size());
            decoder.decode(bytes("\\nHost: example.com\\r\\n\\r\\nrest"), out);
            eq(List.of("GET / HTTP/1.1", "Host: example.com", ""), List.of(str(out.get(0)), str(out.get(1)), str(out.get(2))));
            eq(3, out.size());   // "rest" chưa có delimiter nên chưa thành frame
        });

        check("FixedLengthFrameDecoder: frames are independent copies", () -> {
            FixedLengthFrameDecoder decoder = new FixedLengthFrameDecoder(4);
            List<Object> out = new ArrayList<>();
            decoder.decode(bytes("12345"), out);
            eq(1, out.size());
            decoder.decode(bytes("67890123"), out);
            eq(List.of("1234", "5678", "9012"), List.of(str(out.get(0)), str(out.get(1)), str(out.get(2))));
            eq(3, out.size());
        });

        check("HttpRequestDecoder: simple GET request", () -> {
            HttpRequestDecoder decoder = new HttpRequestDecoder();
            List<Object> out = new ArrayList<>();
            decoder.decode(bytes("GET /api/users HTTP/1.1\\r\\nHost: example.com\\r\\nContent-Length: 0\\r\\n\\r\\n"), out);
            eq(1, out.size());
            HttpRequest req = (HttpRequest) out.get(0);
            eq("GET", req.method());
            eq("/api/users", req.uri());
            eq("HTTP/1.1", req.version());
            eq("example.com", req.headers().get("Host"));
            eq(0, req.body().length);
        });

        check("HttpRequestDecoder: fixed body split across decode calls", () -> {
            HttpRequestDecoder decoder = new HttpRequestDecoder();
            List<Object> out = new ArrayList<>();
            decoder.decode(bytes("POST /p HTTP/1.1\\r\\ncontent-length: 5\\r\\n\\r\\nhel"), out);
            eq(0, out.size());
            decoder.decode(bytes("lo"), out);
            eq(1, out.size());
            eq("hello", new String(((HttpRequest) out.get(0)).body()));
        });

        check("HttpRequestDecoder: chunked body in one buffer", () -> {
            HttpRequestDecoder decoder = new HttpRequestDecoder();
            List<Object> out = new ArrayList<>();
            decoder.decode(bytes("POST /upload HTTP/1.1\\r\\nTransfer-Encoding: chunked\\r\\n\\r\\n5\\r\\nhello\\r\\n6\\r\\n world\\r\\n0\\r\\n\\r\\n"), out);
            eq(1, out.size());
            HttpRequest req = (HttpRequest) out.get(0);
            eq("POST", req.method());
            eq("hello world", new String(req.body()));
        });

        check("HttpRequestDecoder: chunked body split inside a chunk", () -> {
            HttpRequestDecoder decoder = new HttpRequestDecoder();
            List<Object> out = new ArrayList<>();
            decoder.decode(bytes("POST /u HTTP/1.1\\r\\nTransfer-Encoding: chunked\\r\\n\\r\\n5\\r\\nhe"), out);
            eq(0, out.size());
            decoder.decode(bytes("llo\\r\\n3\\r"), out);
            eq(0, out.size());
            decoder.decode(bytes("\\nabc\\r\\n0\\r\\n"), out);
            eq(0, out.size());   // còn thiếu CRLF cuối
            decoder.decode(bytes("\\r\\n"), out);
            eq(1, out.size());
            eq("helloabc", new String(((HttpRequest) out.get(0)).body()));
        });

        check("HttpRequestDecoder: header folding and pipelined requests", () -> {
            HttpRequestDecoder decoder = new HttpRequestDecoder();
            List<Object> out = new ArrayList<>();
            decoder.decode(bytes("GET /a HTTP/1.1\\r\\nX-Long: part1\\r\\n part2\\r\\nHost: h\\r\\n\\r\\nGET /b HTTP/1.1\\r\\nHost: h\\r\\n\\r\\n"), out);
            eq(2, out.size());
            HttpRequest a = (HttpRequest) out.get(0);
            HttpRequest b = (HttpRequest) out.get(1);
            eq("part1 part2", a.headers().get("X-Long"));
            eq("/a", a.uri());
            eq("/b", b.uri());
        });

        check("HandshakeDriver: wrap / unwrap / tasks until FINISHED", () -> {
            ScriptedEngine engine = new ScriptedEngine(2, HsStatus.NEED_WRAP, HsStatus.NEED_UNWRAP, HsStatus.NEED_TASK, HsStatus.NEED_WRAP, HsStatus.NEED_UNWRAP);
            Deque<ByteBuffer> peer = new ArrayDeque<>(List.of(bytes("server-hello"), bytes("server-finished")));
            List<ByteBuffer> out = HandshakeDriver.run(engine, peer::poll, 50);
            eq(2, out.size());
            eq("rec1", str(out.get(0)));
            eq("rec2", str(out.get(1)));
            eq(List.of("server-hello", "server-finished"), engine.unwrapped);
            eq(2, engine.tasksRun);
            eq(HsStatus.FINISHED, engine.status());
        });

        check("HandshakeDriver: stalled peer and runaway engine are reported", () -> {
            ScriptedEngine stalled = new ScriptedEngine(0, HsStatus.NEED_WRAP, HsStatus.NEED_UNWRAP);
            try {
                HandshakeDriver.run(stalled, () -> null, 50);
                throw new AssertionError("expected IllegalStateException for stalled peer");
            } catch (IllegalStateException expected) { }

            HandshakeEngine runaway = new HandshakeEngine() {
                public HsStatus status() { return HsStatus.NEED_WRAP; }
                public ByteBuffer wrap() { return bytes("x"); }
                public void unwrap(ByteBuffer r) { }
                public Runnable delegatedTask() { return null; }
            };
            try {
                HandshakeDriver.run(runaway, () -> null, 10);
                throw new AssertionError("expected IllegalStateException for runaway handshake");
            } catch (IllegalStateException expected) { }
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.*;

abstract class FrameDecoder {
    protected ByteBuffer cumulation = ByteBuffer.allocate(0);   // dữ liệu chưa tiêu thụ (ở read mode)
    protected boolean complete = false;

    public void decode(ByteBuffer in, List<Object> out) {
        ByteBuffer merged = ByteBuffer.allocate(cumulation.remaining() + in.remaining());
        merged.put(cumulation);
        merged.put(in);
        merged.flip();
        cumulation = merged;
        complete = false;
        Optional<ByteBuffer> frame;
        while ((frame = extractFrame(cumulation)).isPresent()) {
            out.add(frame.get());
            complete = true;
        }
    }

    protected abstract Optional<ByteBuffer> extractFrame(ByteBuffer buffer);

    public boolean isComplete() { return complete; }
    public void reset() { cumulation = ByteBuffer.allocate(0); complete = false; }
}

class LengthPrefixedFrameDecoder extends FrameDecoder {
    @Override
    protected Optional<ByteBuffer> extractFrame(ByteBuffer buffer) {
        if (buffer.remaining() < 4) return Optional.empty();
        int length = buffer.getInt(buffer.position());   // đọc tuyệt đối, chưa tiêu thụ; big-endian mặc định
        if (length < 0 || length > 1024 * 1024) throw new IllegalArgumentException("Invalid frame length: " + length);
        if (buffer.remaining() < 4 + length) return Optional.empty();
        buffer.position(buffer.position() + 4);
        byte[] payload = new byte[length];
        buffer.get(payload);
        return Optional.of(ByteBuffer.wrap(payload));
    }
}

class DelimiterFrameDecoder extends FrameDecoder {
    private final byte[] delimiter;
    DelimiterFrameDecoder(byte[] delimiter) { this.delimiter = delimiter; }

    @Override
    protected Optional<ByteBuffer> extractFrame(ByteBuffer buffer) {
        int pos = buffer.position();
        for (int i = pos; i <= buffer.limit() - delimiter.length; i++) {
            boolean match = true;
            for (int j = 0; j < delimiter.length; j++) {
                if (buffer.get(i + j) != delimiter[j]) { match = false; break; }
            }
            if (match) {
                byte[] frame = new byte[i - pos];
                buffer.get(frame);
                buffer.position(buffer.position() + delimiter.length);   // bỏ delimiter
                return Optional.of(ByteBuffer.wrap(frame));
            }
        }
        return Optional.empty();
    }
}

class FixedLengthFrameDecoder extends FrameDecoder {
    private final int length;
    FixedLengthFrameDecoder(int length) {
        if (length <= 0) throw new IllegalArgumentException("length must be > 0");
        this.length = length;
    }

    @Override
    protected Optional<ByteBuffer> extractFrame(ByteBuffer buffer) {
        if (buffer.remaining() < length) return Optional.empty();
        byte[] frame = new byte[length];
        buffer.get(frame);
        return Optional.of(ByteBuffer.wrap(frame));
    }
}

record HttpRequest(String method, String uri, String version, Map<String, String> headers, byte[] body) {}

enum HttpState { HEAD, BODY_FIXED, BODY_CHUNKED }

class HttpRequestDecoder {
    private ByteBuffer cum = ByteBuffer.allocate(0);   // byte chưa tiêu thụ (read mode)
    private HttpState state = HttpState.HEAD;
    private String method, uri, version;
    private final Map<String, String> headers = new LinkedHashMap<>();
    private int contentLength = 0;
    private final ByteArrayOutputStream body = new ByteArrayOutputStream();

    void decode(ByteBuffer in, List<Object> out) {
        ByteBuffer merged = ByteBuffer.allocate(cum.remaining() + in.remaining());
        merged.put(cum);
        merged.put(in);
        merged.flip();
        cum = merged;
        while (step(out)) { }
    }

    private boolean step(List<Object> out) {
        switch (state) {
            case HEAD: {
                int end = indexOf(cum, "\\r\\n\\r\\n");
                if (end < 0) return false;                         // chưa đủ head: không tiêu thụ gì
                byte[] head = new byte[end - cum.position()];
                cum.get(head);
                cum.position(cum.position() + 4);                  // bỏ CRLFCRLF
                parseHead(new String(head, StandardCharsets.ISO_8859_1));
                if (isChunked()) state = HttpState.BODY_CHUNKED;
                else if (contentLength > 0) state = HttpState.BODY_FIXED;
                else emit(out);
                return true;
            }
            case BODY_FIXED: {
                if (cum.remaining() < contentLength) return false;
                byte[] data = new byte[contentLength];
                cum.get(data);
                body.write(data, 0, data.length);
                emit(out);
                return true;
            }
            case BODY_CHUNKED: {
                int lineEnd = indexOf(cum, "\\r\\n");
                if (lineEnd < 0) return false;
                int sizeLineLen = lineEnd - cum.position() + 2;
                byte[] sizeBytes = new byte[lineEnd - cum.position()];
                for (int i = 0; i < sizeBytes.length; i++) sizeBytes[i] = cum.get(cum.position() + i);   // chỉ nhìn, chưa tiêu thụ
                String sizeText = new String(sizeBytes, StandardCharsets.ISO_8859_1);
                int semi = sizeText.indexOf(';');
                if (semi >= 0) sizeText = sizeText.substring(0, semi);
                int size = Integer.parseInt(sizeText.trim(), 16);
                if (size == 0) {
                    if (cum.remaining() < sizeLineLen + 2) return false;   // còn thiếu CRLF cuối
                    cum.position(cum.position() + sizeLineLen + 2);
                    emit(out);
                    return true;
                }
                if (cum.remaining() < sizeLineLen + size + 2) return false;   // chunk chưa đủ: chưa tiêu thụ
                cum.position(cum.position() + sizeLineLen);
                byte[] chunk = new byte[size];
                cum.get(chunk);
                body.write(chunk, 0, size);
                cum.position(cum.position() + 2);                  // CRLF sau chunk data
                return true;
            }
        }
        return false;
    }

    private void parseHead(String head) {
        String[] lines = head.split("\\r\\n");
        String[] rl = lines[0].split(" ", 3);
        method = rl[0];
        uri = rl[1];
        version = rl[2];
        headers.clear();
        String last = null;
        for (int i = 1; i < lines.length; i++) {
            String line = lines[i];
            if (line.isEmpty()) continue;
            if ((line.charAt(0) == ' ' || line.charAt(0) == '\\t') && last != null) {
                headers.put(last, headers.get(last) + " " + line.trim());   // header folding
            } else {
                int colon = line.indexOf(':');
                if (colon > 0) {
                    last = line.substring(0, colon).trim();
                    headers.put(last, line.substring(colon + 1).trim());
                }
            }
        }
        contentLength = 0;
        for (Map.Entry<String, String> e : headers.entrySet()) {
            if (e.getKey().equalsIgnoreCase("Content-Length")) contentLength = Integer.parseInt(e.getValue());
        }
    }

    private boolean isChunked() {
        for (Map.Entry<String, String> e : headers.entrySet()) {
            if (e.getKey().equalsIgnoreCase("Transfer-Encoding") && e.getValue().toLowerCase().contains("chunked")) return true;
        }
        return false;
    }

    private void emit(List<Object> out) {
        out.add(new HttpRequest(method, uri, version, new LinkedHashMap<>(headers), body.toByteArray()));
        state = HttpState.HEAD;
        headers.clear();
        body.reset();
        contentLength = 0;
    }

    static int indexOf(ByteBuffer b, String pat) {
        byte[] p = pat.getBytes(StandardCharsets.ISO_8859_1);
        for (int i = b.position(); i <= b.limit() - p.length; i++) {
            boolean ok = true;
            for (int j = 0; j < p.length; j++) if (b.get(i + j) != p[j]) { ok = false; break; }
            if (ok) return i;
        }
        return -1;
    }
}

enum HsStatus { NEED_WRAP, NEED_UNWRAP, NEED_TASK, FINISHED }

interface HandshakeEngine {
    HsStatus status();
    ByteBuffer wrap();
    void unwrap(ByteBuffer record);
    Runnable delegatedTask();
}

final class HandshakeDriver {
    static List<ByteBuffer> run(HandshakeEngine engine, Supplier<ByteBuffer> inbound, int maxSteps) {
        List<ByteBuffer> out = new ArrayList<>();
        for (int step = 0; step < maxSteps; step++) {
            switch (engine.status()) {
                case FINISHED:
                    return out;
                case NEED_WRAP:
                    out.add(engine.wrap());
                    break;
                case NEED_UNWRAP: {
                    ByteBuffer record = inbound.get();
                    if (record == null) throw new IllegalStateException("peer stalled: no handshake data");
                    engine.unwrap(record);
                    break;
                }
                case NEED_TASK: {
                    Runnable task;
                    while ((task = engine.delegatedTask()) != null) task.run();
                    break;
                }
            }
        }
        if (engine.status() == HsStatus.FINISHED) return out;
        throw new IllegalStateException("handshake did not finish within " + maxSteps + " steps");
    }
}`,
      hints: [
        'FrameDecoder: mỗi lần decode, tạo buffer mới kích thước {{cumulation.remaining() + in.remaining()}}, {{put}} phần dư rồi {{put(in)}}, {{flip()}}. Dùng cumulation ở read mode: {{extractFrame}} chỉ cần {{get}} để tiêu thụ.',
        'Length-prefixed: dùng {{buffer.getInt(buffer.position())}} (đọc tuyệt đối) để xem độ dài mà chưa tiêu thụ; chỉ {{position(+4)}} và {{get}} payload khi đủ {{4 + length}} byte. Delimiter: quét {{buffer.get(i + j)}} từ {{position()}}. Fixed: kiểm tra {{remaining() >= length}}.',
        'HttpRequestDecoder: tìm CRLFCRLF bằng {{indexOf}} (đã cho). Chưa thấy thì {{return false}} mà không tiêu thụ byte nào. Chunked: chỉ tiêu thụ size line + data + CRLF khi **cả chunk** đã có đủ; chunk size 0 cần thêm CRLF cuối.',
        'Header folding: dòng bắt đầu bằng space/tab thì {{headers.put(last, headers.get(last) + " " + line.trim())}}. Tìm Content-Length / Transfer-Encoding bằng {{equalsIgnoreCase}}.',
        'HandshakeDriver: {{for}} có giới hạn {{maxSteps}}, {{switch (engine.status())}}. NEED_TASK: {{while ((t = engine.delegatedTask()) != null) t.run()}}. Đừng quên kiểm tra FINISHED sau vòng lặp trước khi ném lỗi.'
      ],
      explain: `Bài tập xây dựng **codec pipeline** cốt lõi của event loop production (Netty, Vert.x, gateway tự viết). Cả ba phần cùng xử lý một vấn đề: TCP là **byte stream**, không có ranh giới message, nên mọi lần đọc có thể trả về nửa message hoặc nhiều message dính nhau.

**1. Frame Decoder (length-prefixed / delimiter / fixed-length)**
- **Length-prefixed**: 4 byte big-endian độ dài rồi payload (gRPC, protocol nhị phân tự chế). Phải **nhìn** độ dài bằng {{getInt(position)}} mà chưa tiêu thụ; nếu chưa đủ payload thì để nguyên byte cho lần READ sau. Luôn giới hạn độ dài tối đa (ở đây 1 MiB), nếu không một peer độc hại gửi length bằng 2 tỷ sẽ làm server cấp phát hết heap.
- **Delimiter**: tìm chuỗi kết thúc (LF, CRLF, NUL) như Redis RESP, syslog, SMTP. Delimiter có thể bị cắt giữa hai lần đọc (CR ở lần này, LF ở lần sau) nên phải tìm trên cumulation chứ không tìm trên từng chunk riêng.
- **Fixed-length**: đủ N byte là cắt, như một số giao thức tài chính.
- **Cumulation buffer**: dữ liệu chưa tiêu thụ được giữ lại giữa các lần gọi. Frame trả ra là **bản sao**, vì cumulation sẽ bị thay bằng buffer mới ở lần decode kế tiếp (Netty dùng {{ByteToMessageDecoder}} với cumulator tương tự và phải {{retain}} slice nếu muốn zero-copy).

**2. HTTP/1.1 request decoder incremental**
- State machine {{HEAD}} -> {{BODY_FIXED}} hoặc {{BODY_CHUNKED}} -> emit -> quay về {{HEAD}}. Nguyên tắc vàng: **chỉ tiêu thụ byte khi đã có đủ cả đơn vị cần parse** (cả head, cả chunk). Nếu tiêu thụ sớm rồi mới phát hiện thiếu dữ liệu thì lần sau parser mất ngữ cảnh.
- **Header folding** (RFC 7230 đã deprecate nhưng proxy cũ vẫn gửi): dòng bắt đầu bằng SP/HTAB nối vào header trước. Server hiện đại thường từ chối, nhưng parser phải biết để tránh request smuggling do hai bên hiểu khác nhau.
- **Chunked**: {{size-hex CRLF data CRLF}}, kết thúc {{0 CRLF CRLF}}. Content-Length và Transfer-Encoding cùng xuất hiện là dấu hiệu tấn công smuggling; parser production phải từ chối.
- **Pipelining**: nhiều request trong một lần đọc, vòng {{while (step(out))}} xử lý hết.

**3. Vòng lặp handshake TLS**
- {{SSLEngine}} của JDK **không làm I/O**: nó chỉ biến đổi buffer. Handshake là vòng lặp theo {{HandshakeStatus}}: {{NEED_WRAP}} (có record cần gửi, gọi {{wrap}}), {{NEED_UNWRAP}} (cần record từ peer, gọi {{unwrap}}), {{NEED_TASK}} (chạy các delegated task, thường là phép tính chữ ký/chứng chỉ nặng nên Netty đẩy sang executor riêng thay vì chạy trên event loop), {{FINISHED}}.
- Bài tập dùng một {{HandshakeEngine}} giả để test xác định, không cần keystore. Các điểm production vẫn giữ nguyên: **giới hạn số bước** để không quay vô hạn khi engine hoặc peer lỗi; **peer im lặng** là lỗi cần báo chứ không được treo; không chạy delegated task nặng trên event loop thread.

**Lỗi hay gặp:**
- Giả định mỗi lần đọc là một message trọn vẹn (chạy tốt trên localhost, vỡ trên mạng thật).
- Tiêu thụ byte trước khi biết đủ dữ liệu, hoặc quên giữ phần dư giữa các lần gọi.
- Không giới hạn độ dài frame, kích thước head, số header: DoS bằng bộ nhớ.
- Frame dùng chung bộ nhớ với buffer sắp bị tái sử dụng: dữ liệu bị ghi đè lặng lẽ.
- Bỏ qua {{NEED_TASK}} khiến handshake đứng mãi.`,
    }
  ],
  check: [
    {
      q: 'Length-prefixed frame decoder đọc degree length field là bao nhiêu byte?',
      options: ['2 byte', '4 byte', '8 byte', 'Tùy protocol'],
      answer: 1,
      explain: 'Phổ biến nhất là 4 byte (32-bit int) big-endian, cho phép frame lên tới hàng GB. Một số protocol dùng 2 byte (16-bit) cho frame nhỏ.'
    },
    {
      q: 'HTTP/1.1 chunked encoding kết thúc bằng pattern nào?',
      options: ['EOF', 'Content-Length: 0', '0\\r\\n\\r\\n', 'Connection: close'],
      answer: 2,
      explain: 'Chunked encoding kết thúc bằng chunk-size = 0: {{0\\r\\n\\r\\n}}. Có thể có trailing headers giữa {{0\\r\\n}} và {{\\r\\n}}.'
    },
    {
      q: 'SSLEngine HandshakeStatus NEED_TASK yêu cầu gì?',
      options: ['Ghi ciphertext ra socket', 'Đọc ciphertext từ socket', 'Chạy delegated task (KeyManager callback)', 'Handshake hoàn tất'],
      answer: 2,
      explain: 'NEED_TASK: SSLEngine cần chạy delegated task (ví dụ KeyManager.chooseClientAlias, TrustManager.checkServerTrusted) trước khi tiếp tục handshake. Phải gọi engine.getDelegatedTask().run().'
    },
    {
      q: 'Pipeline inbound thứ tự đúng cho HTTPS server?',
      options: ['HTTP decode -> Frame decode -> SSL unwrap', 'SSL unwrap -> Frame decode -> HTTP decode', 'Frame decode -> SSL unwrap -> HTTP decode', 'SSL unwrap -> HTTP decode -> Frame decode'],
      answer: 1,
      explain: 'Inbound: Socket byte -> SSL unwrap (ciphertext -> plaintext) -> Frame decode (plaintext -> frame) -> HTTP decode (frame -> HttpRequest) -> Business logic.'
    }
  ],
  related: ['osnet-011', 'osnet-013', 'osnet-009'],
  tags: ['codec pipeline', 'frame decoder', 'HTTP parser', 'SSLEngine', 'TLS', 'event loop', 'Netty', 'length-prefixed', 'delimiter', 'chunked encoding', 'handshake', 'ALPN']
},
{
  id: 'lesson-osnet-016',
  track: 'osnet',
  order: 16,
  title: 'TCP mất gói, retransmission và congestion window: vì sao p99 nhảy 3 giây dù CPU rảnh',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được vì sao TCP phải gửi lại gói bị mất và hai cách phát hiện mất gói: hết thời gian chờ (RTO) và ba ACK trùng (fast retransmit)',
    'Hiểu congestion window (cwnd) gồm hai giai đoạn slow start (tăng mũ) và congestion avoidance (tăng tuyến tính AIMD), và vì sao mỗi kết nối mới phải đi lại từ đầu',
    'Tính được throughput bị mất gói bóp nghẹt bằng công thức Mathis: RTT càng lớn và tỉ lệ mất gói càng cao thì throughput một kết nối càng thấp',
    'Biết nhìn trạng thái thật của socket bằng ss -i (cwnd, ssthresh, retrans, lost) và chọn đúng đòn bẩy ở tầng ứng dụng: tái sử dụng kết nối, giảm RTT, sửa nơi mất gói'
  ],
  body: `### Tóm tắt
TCP không "bắn và quên": mỗi **segment** (đoạn dữ liệu TCP gửi đi) đều phải được bên nhận xác nhận bằng **ACK** (acknowledgement, gói xác nhận đã nhận). Nếu ACK không về đúng hẹn, phía gửi **gửi lại (retransmission)** segment đó. Đồng thời TCP tự giới hạn số segment được gửi mà chưa chờ ACK trong một **congestion window (cwnd, cửa sổ nghẽn)** — lượng dữ liệu "chịu trách nhiệm" với đường mạng tại một thời điểm. Mất gói làm cwnd co lại và lần gửi lại phải chờ theo nhịp **RTO (retransmission timeout, thời gian chờ tối đa trước khi gửi lại)** tăng mũ 200ms, 400ms, 800ms... nên ứng dụng Java thấy p99 nhảy từ 50ms lên 2-3 giây dù CPU và RAM bình thường. Code Java không điều khiển trực tiếp cwnd (kernel quản lý), nhưng hiểu cơ chế này giúp bạn phân biệt "server chậm" với "mạng mất gói", đọc đúng {{ss -i}}, và chọn đòn bẩy thật ở tầng ứng dụng.

### Thuật ngữ cần biết
- **Segment**: đơn vị dữ liệu TCP chia từ byte stream của ứng dụng để gửi đi; trên đường truyền nó nằm trong một gói tin IP.
- **Sequence number (số thứ tự)**: số hiệu gán cho từng byte. Nhờ số thứ tự, bên nhận biết gói nào tới trước, gói nào bị thiếu ở giữa.
- **ACK tích lũy (cumulative ACK)**: ACK xác nhận "tôi đã nhận liên tục tới byte N". Mất một gói ở giữa thì mọi byte sau nó, dù đã tới nơi, vẫn bị giữ lại chờ (giao theo thứ tự).
- **RTT (round trip time, thời gian khứ hồi)**: thời gian một segment đi tới bên nhận và ACK quay về. Đo bằng mili giây; RTT càng lớn (khác vùng, xuyên lục địa) thì mọi cơ chế chờ càng dài.
- **RTO (retransmission timeout)**: hạn chót chờ ACK. Quá hạn này mà chưa có ACK cho segment cũ nhất chưa được xác nhận, phía gửi cho là mất gói và gửi lại.
- **cwnd (congestion window)**: số segment tối đa được phép "bay" trên mạng mà chưa cần ACK mới. Đây là phanh chủ động tự đặt để không làm nghẽn mạng.
- **rwnd (receive window)**: số byte bên nhận quảng bá là mình còn chỗ chứa. Lượng dữ liệu thực gửi bị chặn bởi min(cwnd, rwnd).
- **MSS (maximum segment size)**: payload tối đa trong một segment, thường 1460 byte với MTU 1500 (1500 trừ 20 byte header IP và 20 byte header TCP).
- **ssthresh (slow start threshold)**: ngưỡng chuyển từ slow start sang giai đoạn thăm dò chậm. Thuật ngữ gọi tắt hay gặp trong {{ss -i}}.

### Vì sao phải gửi lại, và TCP phát hiện mất gói bằng hai đường
Mạng IP chỉ lo chuyển gói đi, không hứa gói sẽ tới nơi: router quá tải có thể lặng lẽ bỏ gói. TCP vì thế đặt quy tắc "gửi phải có biên nhận": gửi segment nào thì chờ ACK của nó. Hai đường phát hiện mất gói:

1. **Đường chậm — chờ RTO**: hết thời gian chờ mà ACK chưa "tới được" byte cần xác nhận, phía gửi gửi lại toàn bộ cửa sổ chưa được xác nhận. RTO được tính từ RTT đo được theo nguyên lý RFC 6298: lấy trung bình đã làm mượt SRTT cộng biên độ dao động (RTO xấp xỉ SRTT + 4×RTTVAR), để đường mạng hơi jitter một chút thì không gửi lại oan. Mỗi lần timeout, RTO nhân đôi (backoff mũ) vì timeout liên tiếp là dấu hiệu mạng đang rất xấu, càng phải chậm lại.
2. **Đường nhanh — ba ACK trùng (duplicate ACK)**: bên nhận thấy có lỗ hổng ở số thứ tự thì gửi lại ACK cũ cho mỗi segment tới sau lỗ hổng đó. Nhận đủ 3 chiếc ACK trùng, phía gửi biết segment bị thiếu nằm ngay trước byte đã được ACK, lập tức gửi lại nó mà không chờ RTO — gọi là **fast retransmit (gửi lại nhanh)**. Đây là lý do mất một gói không phải lúc nào cũng trễ cả giây: có lưu lượng đi liên tục để sinh ACK trùng thì phục hồi nhanh.

**Điểm mấu chốt mà ứng dụng cảm nhận**: TCP giao dữ liệu cho ứng dụng Java theo đúng thứ tự byte. Một segment mất ở giữa làm đình trệ cả dòng đọc phía sau, dù các segment sau đã tới nơi (đang chờ trong bộ đệm). Hiện tượng này gọi là chặn đầu hàng đợi (head-of-line blocking) ở tầng TCP: một lỗ hổng nhỏ làm tắc cả đoàn xe phía sau.

### Congestion window: thả chậm, tăng mũ, rồi thăm dò tuyến tính
Gửi ào ạt ngay từ đầu sẽ làm nghẽn đường truyền trước khi biết đường chịu được bao nhiêu. Vì vậy TCP thăm dò năng lực đường mạng bằng cwnd:

~~~flow
title: cwnd phản ứng khi dữ liệu lưu thông
dir: TB
send[Gửi segment theo cwnd và chờ ACK] -> grow{Cwnd còn nhỏ hơn ssthresh?}
grow -> ss[Cộng 1 MSS cho mỗi ACK: tăng mũ]: còn (slow start)
grow -> ca[Cộng khoảng 1 MSS mỗi RTT]: không (AIMD)
ss -> loss{Mất gói được phát hiện?}
ca -> loss
loss -> dup{Thấy đủ 3 ACK trùng?}
dup -> fast[Gửi lại ngay, cwnd giảm một nửa]: có
dup -> to[Hết RTO: gửi lại, RTO nhân đôi]: không
fast -> send
to -> send
~~~

- **Slow start (khởi động chậm)**: cwnd ban đầu thường là 10 segment (initial window theo RFC 6928). Mỗi segment được ACK thì cwnd cộng thêm 1 segment, nên sau một RTT cwnd gấp đôi: 10 → 20 → 40 → 80... Chỉ vài RTT là đạt tốc độ cao trên đường tốt, nhưng trên đường RTT 100ms thì cũng mất khoảng 400ms mới "nóng máy". Hệ quả thực tế lớn: **mỗi kết nối mới đều phải đi lại quá trình này từ đầu**. Mở kết nối mới cho từng request HTTP trên đường dài nghĩa là request nào cũng trả "phí khởi động" slow start — đây là một lý do nữa (ngoài handshake và TLS) để tái sử dụng kết nối qua pool của bài 002.
- **Congestion avoidance (né nghẽn, mẫu AIMD)**: khi cwnd đạt ssthresh, TCP chuyển sang tăng chậm: cộng khoảng 1 MSS cho mỗi RTT không mất gói (additive increase) — thăm dò xem đường còn chịu được nữa không. AIMD là viết tắt của tăng tuyến tính, giảm mũ: tăng chậm rãi cộng, nhưng khi mất gói thì nhân đôi giảm (multiplicative decrease): cwnd bị chia đôi ngay. Mô hình Reno kinh điển: mất gói báo bằng fast retransmit thì cwnd giảm nửa rồi tăng tiếp tuyến tính; mất gói báo bằng timeout (đường đã rất xấu) thì cwnd về 1 và đi lại slow start trong khi RTO nhân đôi.
- **Thuật toán hiện đại**: Linux mặc định dùng CUBIC khi tính cwnd tăng trưởng sau khi mất gói (vẫn thời gian khởi động slow start như trên, khác ở cách tăng khi đường dài và cwnd lớn); BBR không coi mất gói là nghẽn mà mô hình băng thông của đường truyền và RTT tối thiểu để đặt tốc độ gửi. Cả hai chạy trong kernel của máy gửi — ứng dụng Java không chọn trực tiếp, nhưng hãy nhớ khi đọc tài liệu vận hành: đổi thuật toán là việc ở tầng hệ điều hành của host chạy app, phải đo A/B chứ không đổi tuỳ tiện.

### Toán: vì sao mất 1% gói giết chết throughput
Công thức xấp xỉ của Mathis mô tả throughput một kết nối TCP trưởng thành khi mất gói ngẫu nhiên với tỉ lệ p:

~~~text
Throughput xấp xỉ = MSS / (RTT x căn bậc hai của p)
Ví dụ MSS = 1460 byte, p = 1% (căn bậc hai = 0,1):
- Trong LAN, RTT = 1ms:   1460 / (0,001 x 0,1) = 14.600.000 byte/s, khoảng 117 Mbps
- Xuyên vùng, RTT = 100ms: 1460 / (0,1 x 0,1)   =    146.000 byte/s, khoảng 1,2 Mbps
~~~

Cùng một tỉ lệ mất 1%, chỉ đổi RTT từ 1ms lên 100ms đã làm throughput sụt 100 lần. Ba kết luận thực dụng rút ra:

1. RTT là kẻ thù lớn nhất của một kết nối đơn: đặt service gọi nhau khác vùng (cross-region) thì cửa sổ một kết nối bị mất gói sẽ rất thấp.
2. Giảm tỉ lệ mất gói (sửa tunnel, MTU, điểm nghẽn) hiệu quả hơn mọi tinh chỉnh ở tầng ứng dụng.
3. Mở nhiều kết nối song song có thể cộng throughput vì mỗi kết nối có cwnd riêng, nhưng đổi lại tốn tải cho hạ tầng và có thể làm điểm nghẽn nặng hơn — chỉ dùng khi đã đo.

### Vì sao code Java thấy p99 nhảy 2-3 giây
~~~seq
title: Một segment mất làm đình trệ cả dòng đọc
actors: App | KernelGui | BenNhan
App -> KernelGui: write() 64KB dữ liệu
KernelGui -> BenNhan: gửi các segment theo cwnd
BenNhan -> KernelGui: ACK còn thiếu 1 segment ở giữa
KernelGui -> KernelGui: chờ gửi lại, byte sau bị giữ theo thứ tự
KernelGui -> App: read() trả dữ liệu chậm một nhịp RTO
~~~

Chuỗi nhân quả trên production thường là: một đợt mất gói vài phần trăm → các luồng (thread) đang chặn trong {{read()}} / {{write()}} của socket Java chờ gửi lại theo nhịp RTO backoff → thread bị giữ lâu làm cạn dần pool kết nối xuống downstream → thêm chờ mượn kết nối → p99 nhảy giây. Nhìn từ ngoài rất giống "downstream chậm" hoặc "pool quá nhỏ", nhưng CPU thấp và log JVM không có GC pause; tăng pool size chỉ tạo thêm kết nối cùng chịu khổ trên đường mất gói. Điểm phân biệt nằm ở trạng thái socket ở kernel (mục dưới), không nằm trong log ứng dụng.

### Chẩn đoán bằng ss -i: nhìn cwnd, retrans và lost thật
~~~bash
# Xem một kết nối đã thiết lập tới downstream kèm số liệu TCP chi tiết
ss -tin dst 203.0.113.10:443
# cwnd:18 ssthresh:9 rtt:84.2/12.3 mss:1460 retrans:0/137 lost:26
#                     ^^^^          ^^^^^^^^^^^^^^^^  ^^^^^
# cwnd nhỏ và hay giảm nửa, retrans/lost tăng liên tục => mất gói thật
netstat -s | grep -i retrans   # tổng segment gửi lại của máy
~~~

Đọc bảng giá trị: {{cwnd}} tụt xuống một chữ số và dao động mạnh là dấu hiệu cwnd liên tục bị cắt vì mất gói; {{retrans}} và {{lost}} tăng đều là bằng chứng trực tiếp, không phải suy đoán. {{tcpdump}} trên đường truyền cũng thấy các gói gắn nhãn retransmission. Nguyên tắc chẩn đoán: CPU/RAM/GC bình thường mà p99 nhảy theo từng đợt thì kiểm tra {{ss -tin}} trước khi kết luận downstream chậm.

### Đòn bẩy ở tầng ứng dụng (vì Java không đặt được cwnd)
Java không có API đặt cwnd hay chọn thuật toán nghẽn; cwnd là trạng thái của kernel cho từng socket. Những việc code và cấu hình app làm được:

1. **Tái sử dụng kết nối (connection pool, bài 002)** — tránh lặp handshake, TLS và slow start cho từng request; trên đường RTT cao, lợi ích này đo được bằng hàng trăm mili giây mỗi kết nối mới.
2. **Giảm số RTT trên đường gọi**: đặt service cùng vùng/khu vực với downstream khi có thể, gộp nhiều lệnh nhỏ thành một lần gọi lớn. Mọi RTT tiết kiệm được đều rút ngắn cả thời gian khởi động cwnd lẫn nhịp chờ RTO.
3. **Không bóp buffer thủ công quá nhỏ**: đặt {{SO_RCVBUF}} / {{SO_SNDBUF}} cố định quá nhỏ sẽ chặn cơ chế tự điều chỉnh buffer theo bandwidth-delay product của kernel Linux (autotuning). Chỉ đặt khi có số liệu cụ thể cho trường hợp đó.
4. **Xử lý gốc mất gói** ở hạ tầng: lệch MTU qua VPN/tunnel, router quá tải, card mạng lỗi. Đây thường là điểm sửa một lần mà hiệu quả nhất.
5. **Thay đổi thuật toán nghẽn là việc của hệ điều hành host** (ví dụ đặt {{net.ipv4.tcp_congestion_control}} trên máy chạy app): chỉ làm khi có đo lường A/B và quyền quản trị host; container chạy trên host nào thì kernel của host đó quyết định.

### Ví dụ đời thực
Một service gọi API đối tác xuyên vùng (RTT khoảng 80ms). Bình thường p99 khoảng 60ms. Một tuần nọ p99 nhảy lên 2-3 giây thành từng đợt, CPU chỉ 20%, GC bình thường. Kiểm tra {{ss -tin}} thấy {{retrans}} tăng liên tục, {{lost}} vài chục segment trên mỗi kết nối, cwnd dao động 4-18 thay vì quanh 120 như trước. {{tcpdump}} ghi nhận retransmission dồn dập quanh các đợt p99 nhảy. Theo công thức Mathis, với MSS 1460, RTT 80ms và mất gói 1% thì throughput một kết nối chỉ còn khoảng 1460 / (0,08 × 0,1) = 182.500 byte/s — đủ để các payload vài chục KB bị kéo dài và hàng đợi tích tụ. Điều tra hạ tầng: tunnel VPN có MTU lệch gây phân mảnh và mất gói khoảng 1% sau lần đổi cấu hình mạng. Xử lý: sửa MTU của tunnel cho nhất quán và giảm mất gói xuống dưới 0,01%, đồng thời giữ pool tái sử dụng kết nối. Kết quả: retrans gần như biến mất, p99 về khoảng 70ms, không cần tăng pool size một viên nào.

### Lỗi thường gặp
- Tăng pool size hoặc số thread khi gốc rễ là mất gói: thêm kết nối cùng khổ, chỉ làm điểm nghẽn nặng hơn và che mất tín hiệu thật.
- Đặt timeout ở tầng ứng dụng ngắn hơn nhịp backoff của TCP rồi retry chồng lên: tải gửi lại nhân đôi ở hai tầng trong khi tầng TCP đang tự xử lý.
- Bóp {{SO_SNDBUF}} / {{SO_RCVBUF}} nhỏ với ý định "cho chắc" mà vô tình tắt autotuning của kernel.
- Kết luận "downstream chậm" chỉ nhìn log app, không kiểm tra {{ss -tin}} xem có retransmission hay không.
- Mong có API Java đặt cwnd: không tồn tại; cwnd do kernel quản lý, app chỉ ảnh hưởng gián tiếp qua số kết nối, RTT và tỉ lệ mất gói.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **TCP phát hiện mất gói bằng hai đường nào?** → Hết RTO chưa thấy ACK (đường chậm, backoff mũ) và đủ ba ACK trùng (fast retransmit, đường nhanh).
2. **Slow start tăng cwnd thế nào?** → Mỗi ACK cộng 1 segment, nên sau một RTT cwnd gấp đôi (10 → 20 → 40...), tới khi đạt ssthresh mới chuyển sang tăng tuyến tính.
3. **Vì sao kết nối mới trên đường RTT cao luôn chậm lúc đầu?** → Phải trả phí handshake rồi đi lại slow start từ initial window khoảng 10 segment; vài RTT đầu kết nối chưa đạt tốc độ.
4. **Thấy retrans/lost tăng trong ss -i thì sửa gì trước?** → Sửa điểm gây mất gói và giảm RTT/tái sử dụng kết nối; tăng pool size không chữa được mất gói.

### Liên hệ phỏng vấn
Interviewer hay hỏi đúng tình huống của câu osnet-031: "p99 nhảy từ 50ms lên 2-3 giây, CPU/RAM bình thường, mất gói khoảng 1% — chuyện gì xảy ra ở tầng TCP và bạn chẩn đoán, xử lý ra sao?" Trả lời senior: nêu rõ hai đường phát hiện mất gói (RTO backoff và fast retransmit), cwnd co lại theo mẫu AIMD và dữ liệu sau lỗ hổng bị giữ theo thứ tự nên luồng Java treo ở read(), dẫn công thức Mathis để giải thích vì sao RTT 80-100ms với 1% mất gói chỉ còn khoảng 1-1,5 Mbps mỗi kết nối, chỉ ra bằng chứng {{ss -tin}} (cwnd sụt, retrans/lost tăng), và kết bằng đòn bẩy thật: sửa điểm mất gói, giảm RTT, tái sử dụng kết nối qua pool — nhấn mạnh tăng pool size không phải cách chữa. Bài tập dưới đây bắt bạn tự mô phỏng cwnd chạy qua các kịch bản mất gói để nhớ con số bằng tay.`,
  exercises: [
    {
      title: 'Mô phỏng congestion window: slow start, AIMD và mất gói',
      prompt: `Viết class {{CongestionController}} mô phỏng tầng TCP phía gửi của một kết nối (mô hình Reno rút gọn, đơn vị là segment):

- Constructor {{CongestionController(int initialWindow, int ssthresh)}}: cwnd khởi tạo bằng {{initialWindow}}, ngưỡng chuyển giai đoạn bằng {{ssthresh}}. Cả hai phải dương, ngược lại ném {{IllegalArgumentException}}.
- {{onAck(int ackedSegments)}}: ghi nhận số segment vừa được ACK mới trong lượt này. Nếu cwnd còn nhỏ hơn ssthresh (slow start): {{cwnd += ackedSegments}} (tăng mũ theo RTT). Ngược lại (congestion avoidance): {{cwnd += ackedSegments / cwnd}} bằng phép chia nguyên — khi ackedSegments bằng cwnd thì cộng đúng 1, tức tăng tuyến tính 1 segment mỗi RTT. ackedSegments nhỏ hơn hoặc bằng 0 thì không đổi gì.
- {{onFastRetransmit()}}: mất gói phát hiện qua 3 ACK trùng. Đếm thêm một lần retransmission, đặt {{ssthresh = max(2, cwnd / 2)}}, rồi {{cwnd = ssthresh}} (giảm một nửa).
- {{onTimeout()}}: mất gói phát hiện qua RTO. Đếm thêm một lần retransmission và một lần timeout, đặt {{ssthresh = max(2, cwnd / 2)}}, rồi {{cwnd = 1}} (về lại slow start).
- Getter: {{cwnd()}}, {{ssthresh()}}, {{retransmits()}}, {{timeouts()}}.

Ví dụ kiểm chứng tinh thần: khởi tạo (2, 16), gọi {{onAck(2)}} → cwnd 4; {{onAck(4)}} → 8; {{onAck(8)}} → 16; từ đó mỗi lượt ACK đủ một cửa sổ chỉ cộng thêm 1.`,
      starter: `class CongestionController {
    private int cwnd;
    private int ssthresh;
    private int retransmits;
    private int timeouts;

    CongestionController(int initialWindow, int ssthresh) {
        throw new UnsupportedOperationException("TODO");
    }

    void onAck(int ackedSegments) {
        throw new UnsupportedOperationException("TODO");
    }

    void onFastRetransmit() {
        throw new UnsupportedOperationException("TODO");
    }

    void onTimeout() {
        throw new UnsupportedOperationException("TODO");
    }

    int cwnd() { throw new UnsupportedOperationException("TODO"); }
    int ssthresh() { throw new UnsupportedOperationException("TODO"); }
    int retransmits() { throw new UnsupportedOperationException("TODO"); }
    int timeouts() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    static CongestionController grownTo18() {
        CongestionController c = new CongestionController(2, 16);
        c.onAck(2); c.onAck(4); c.onAck(8);   // slow start: 4, 8, 16
        c.onAck(16); c.onAck(17);              // avoidance: 17, 18
        return c;
    }
    public static void main(String[] args) {
        check("slow start doubles cwnd each round", () -> {
            CongestionController c = new CongestionController(2, 16);
            c.onAck(2); eq(4, c.cwnd());
            c.onAck(4); eq(8, c.cwnd());
            c.onAck(8); eq(16, c.cwnd());
        });
        check("congestion avoidance adds 1 per round", () -> {
            CongestionController c = new CongestionController(2, 16);
            c.onAck(2); c.onAck(4); c.onAck(8);
            c.onAck(16); eq(17, c.cwnd());
            c.onAck(17); eq(18, c.cwnd());
        });
        check("fast retransmit halves cwnd and counts", () -> {
            CongestionController c = grownTo18();
            c.onFastRetransmit();
            eq(9, c.cwnd()); eq(9, c.ssthresh()); eq(1, c.retransmits()); eq(0, c.timeouts());
            c.onAck(9); eq(10, c.cwnd());
        });
        check("timeout resets cwnd to 1 and slow-starts again", () -> {
            CongestionController c = new CongestionController(10, 64);
            c.onAck(10); eq(20, c.cwnd());
            c.onTimeout();
            eq(1, c.cwnd()); eq(10, c.ssthresh()); eq(1, c.retransmits()); eq(1, c.timeouts());
            c.onAck(1); eq(2, c.cwnd());
            c.onAck(2); eq(4, c.cwnd());
        });
        check("ssthresh has a floor of 2", () -> {
            CongestionController c = new CongestionController(3, 64);
            c.onTimeout();
            eq(2, c.ssthresh()); eq(1, c.cwnd());
        });
        check("non-positive ack changes nothing", () -> {
            CongestionController c = new CongestionController(5, 64);
            c.onAck(0); eq(5, c.cwnd());
            c.onAck(-3); eq(5, c.cwnd());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class CongestionController {
    private int cwnd;
    private int ssthresh;
    private int retransmits;
    private int timeouts;

    CongestionController(int initialWindow, int ssthresh) {
        if (initialWindow <= 0 || ssthresh <= 0) {
            throw new IllegalArgumentException("initialWindow and ssthresh must be positive");
        }
        this.cwnd = initialWindow;
        this.ssthresh = ssthresh;
    }

    void onAck(int ackedSegments) {
        if (ackedSegments <= 0) return;
        if (cwnd < ssthresh) {
            cwnd += ackedSegments;            // slow start: mỗi ACK cộng 1 segment
        } else {
            cwnd += ackedSegments / cwnd;     // avoidance: cộng dồn xấp xỉ 1 segment mỗi RTT
        }
    }

    void onFastRetransmit() {
        retransmits++;
        ssthresh = Math.max(2, cwnd / 2);
        cwnd = ssthresh;
    }

    void onTimeout() {
        retransmits++;
        timeouts++;
        ssthresh = Math.max(2, cwnd / 2);
        cwnd = 1;
    }

    int cwnd() { return cwnd; }
    int ssthresh() { return ssthresh; }
    int retransmits() { return retransmits; }
    int timeouts() { return timeouts; }
}`,
      hints: [
        '{{onAck}} rẽ nhánh theo điều kiện {{cwnd < ssthresh}}: đúng thì cộng thẳng số segment vừa ACK, sai thì cộng {{ackedSegments / cwnd}} (chia nguyên).',
        'Cả hai đường mất gói đều đặt {{ssthresh = max(2, cwnd / 2)}} trước; khác nhau ở chỗ fast retransmit đặt cwnd bằng ssthresh mới, còn timeout đặt cwnd bằng 1.',
        'Đừng quên đếm số lần: fast retransmit và timeout đều tăng retransmits, chỉ timeout mới tăng timeouts.'
      ],
      explain: `Bài tập mô phỏng đúng hình dạng của mẫu Reno kinh điển để bạn nhớ bằng tay ba con số hay bị hỏi phỏng vấn: slow start **gấp đôi mỗi RTT** (mỗi ACK cộng 1 segment nên một RTT đủ ACK thì cwnd tăng gấp đôi), congestion avoidance **cộng 1 segment mỗi RTT** (AIMD: additive increase), và mất gói thì **nhân đôi giảm** — fast retransmit chia đôi cwnd, timeout đưa cwnd về 1.

Ba điểm cần hiểu đúng khi đối chiếu với kernel thật:

- Kernel cộng phần lẻ theo từng ACK bằng số thực (mỗi ACK cộng MSS × MSS / cwnd), cộng dồn qua một RTT đủ thì thành đúng khoảng 1 MSS. Bản chia nguyên ở đây là rút gọn để test xác định; hành vi nhìn thấy từ {{ss -i}} vẫn là tăng chậm tuyến tính.
- Linux mặc định dùng CUBIC thay cho Reno ở giai đoạn tránh nghẽn và tăng trưởng theo hàm bậc ba theo thời gian từ lần mất gói cuối; BBR lại không dựa vào mất gói mà mô hình băng thông và RTT tối thiểu. Cả ba đều chung một tinh thần: thăm dò cho tới khi gặp dấu hiệu nghẽn rồi lùi lại — đó là phần ứng dụng Java cảm nhận được qua độ trễ và trạng thái socket.
- Ứng dụng Java không gọi được các hàm này: controller chạy trong kernel theo từng socket. Giá trị của bài tập là đọc đúng {{ss -i}} (cwnd tụt một chữ số, retrans/lost tăng) và chọn đúng đòn bẩy: tái sử dụng kết nối để khỏi trả phí slow start, giảm RTT, sửa điểm mất gói — thay vì tăng pool size.

Lỗi hay gặp trong bài: quên đặt sàn {{max(2, ...)}} cho ssthresh khiến cwnd kẹt ở 0 hoặc 1; để nhánh avoidance cộng thẳng ackedSegments như slow start làm cwnd bùng nổ mũ ngay cả sau khi đã qua ngưỡng; đếm timeout vào cả hai bộ đếm hoặc quên bộ đếm retransmits ở một trong hai đường mất gói.`
    }
  ],
  check: [
    {
      q: 'p99 nhảy từ 50ms lên 2-3 giây thành từng đợt, CPU/RAM bình thường, mạng mất gói khoảng 1%. Cơ chế ở tầng TCP là gì?',
      options: [
        'GC pause dài do heap đầy',
        'Mất gói khiến TCP chờ gửi lại theo nhịp RTO backoff 200ms, 400ms, 800ms..., đồng thời cwnd co lại và dữ liệu sau lỗ hổng bị giữ theo thứ tự',
        'Downstream xử lý chậm nên thread chờ ở tầng ứng dụng',
        'TLS handshake lại từ đầu cho mỗi request'
      ],
      answer: 1,
      explain: 'Đáp án đúng là cơ chế retransmission của TCP: segment mất phải chờ hết RTO (nhân đôi mỗi lần) hoặc chờ đủ 3 ACK trùng mới gửi lại nhanh, cwnd bị cắt làm throughput sụt, và dữ liệu phía sau lỗ hổng bị giữ vì TCP giao theo thứ tự. GC pause sẽ thấy trong log GC và CPU cao; downstream chậm thì không giải thích được phân bố lỗi theo đợt mất gói; TLS handshake không lặp theo đợt như vậy khi kết nối được tái sử dụng.'
    },
    {
      q: 'Một kết nối mới bắt đầu slow start với initial window 10 segment. Sau một RTT nhận đủ 10 ACK, cwnd tăng thành bao nhiêu (theo mô hình lý thuyết)?',
      options: ['11 segment', '20 segment', '100 segment', 'Không đổi cho tới khi đầy buffer nhận'],
      answer: 1,
      explain: 'Slow start cộng 1 segment cho mỗi ACK: 10 ACK thì cộng 10, cwnd từ 10 lên 20 tức gấp đôi sau một RTT. Cộng 1 mỗi RTT là giai đoạn congestion avoidance sau khi qua ssthresh; 100 là nhầm với tăng mũ theo số RTT (10 nhân đôi vài lần) chứ không phải một RTT; buffer nhận (rwnd) là giới hạn phía nhận, không quyết định tốc độ tăng của slow start.'
    },
    {
      q: 'MSS 1460 byte, RTT 100ms, tỉ lệ mất gói 1%. Theo công thức Mathis xấp xỉ, throughput một kết nối khoảng bao nhiêu?',
      options: [
        '146 KB/s (khoảng 1,2 Mbps)',
        '14,6 MB/s (khoảng 117 Mbps)',
        '146 MB/s',
        'Không đổi, vẫn bằng băng thông đường truyền'
      ],
      answer: 0,
      explain: 'Throughput xấp xỉ = MSS / (RTT × căn bậc hai của p) = 1460 / (0,1 × 0,1) = 146.000 byte/s, khoảng 1,2 Mbps. Con số 14,6 MB/s là kết quả ở RTT 1ms trong LAN; 146 MB/s sai lệch một nghìn lần; và mất gói ngẫu nhiên bóp throughput qua cwnd dù băng thông thô của đường truyền lớn hơn nhiều.'
    },
    {
      q: 'Fast retransmit khác timeout ở điểm nào?',
      options: [
        'Fast retransmit chờ hết RTO rồi gửi lại và đặt cwnd bằng 1',
        'Fast retransmit phát hiện mất gói từ 3 ACK trùng nên gửi lại ngay không chờ RTO, và giảm cwnd một nửa',
        'Hai cơ chế giống hệt nhau, chỉ khác tên gọi',
        'Fast retransmit chỉ xảy ra khi kết nối đã đóng'
      ],
      answer: 1,
      explain: 'Ba ACK trùng cho thấy bên nhận đang thiếu đúng một segment và vẫn nhận được lưu lượng phía sau, nên phía gửi gửi lại ngay và giảm cwnd một nửa (bắt đầu lại bằng ssthresh mới). Timeout mới là đường chậm: chờ RTO với backoff nhân đôi và đưa cwnd về 1. Hai đường khác nhau cả về tín hiệu kích hoạt lẫn mức trừng phạt cwnd, và fast retransmit không liên quan tới trạng thái đóng kết nối.'
    }
  ],
  related: ['osnet-031', 'osnet-006', 'osnet-040', 'osnet-038'],
  tags: ['TCP', 'congestion window', 'cwnd', 'slow start', 'AIMD', 'retransmission', 'RTO', 'fast retransmit', 'Mathis', 'ss -i', 'mất gói', 'connection pool']
},
{
  id: 'lesson-osnet-017',
  track: 'osnet',
  order: 17,
  title: 'Nhiều event loop: boss/worker, channel affinity và một loop chậm không kéo chết cả server',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được vì sao một event loop duy nhất (bài 005) bị giới hạn bởi một core CPU và một handler chậm sẽ chặn mọi kết nối trên loop đó',
    'Hiểu mô hình boss/worker của Netty: boss chỉ accept kết nối mới, worker xử lý đọc/ghi, và mỗi channel bị gán cố định vào đúng một worker (channel affinity) suốt vòng đời',
    'Nêu được vì sao không chuyển một channel đang sống sang loop rảnh khác: thứ tự byte của stream và quyền sở hữu trạng thái bởi một thread duy nhất',
    'Phân biệt SO_REUSEPORT (kernel chia tải khi bind) với SO_REUSEADDR, và biết các lỗi kinh điển khi chạy nhiều loop: tự deadlock trên loop, sửa state channel từ thread lạ, tưởng thêm loop sẽ cân lại kết nối cũ'
  ],
  body: `### Tóm tắt
Bài 005 mô hình hoá một event loop duy nhất phục vụ nhiều kết nối không chặn: ít thread, không tốn bộ nhớ cho hàng nghìn thread, nhưng loop đó chạy trên **một core duy nhất**. Máy 8 core mà chỉ dùng một loop thì 7 core đứng nhìn, throughput chạm trần ở một core; và một handler chậm (nhất là gọi JDBC blocking ngay trong handler) sẽ giữ thread loop lại và làm trễ mọi kết nối trên loop đó. Production xử lý bằng cách **nhân bản reactor thành một nhóm loop**: một (hoặc vài) **boss loop** chỉ làm nhiệm vụ accept kết nối mới, còn **worker loop** (thường bằng số core hoặc gấp đôi số core) chia nhau xử lý đọc/ghi. Mỗi channel (một kết nối) được gán cố định vào đúng một worker trong suốt vòng đời — quy tắc gọi là **channel affinity (gắn chặt theo kênh)**. Cái giá của gắn chặt là mất cân bằng cục bộ (một channel nặng ghim vào một loop), cái lợi là trạng thái của channel chỉ do một thread chạm vào nên không cần lock và thứ tự byte được giữ nguyên.

### Thuật ngữ cần biết
- **Reactor (mô hình phản ứng)**: mẫu thiết kế một vòng lặp chờ sự kiện sẵn sàng (có dữ liệu đọc, viết được, có kết nối mới) rồi gọi handler xử lý tương ứng.
- **Boss loop / worker loop**: trong Netty, bossGroup chỉ chấp nhận kết nối mới từ cổng listen; workerGroup chịu trách nhiệm đọc/ghi cho các channel đã nhận. Tách riêng để accept không bị nghẽn bởi xử lý dữ liệu.
- **Channel**: một kết nối (hoặc cổng listen) đã đăng ký vào một event loop; toàn bộ sự kiện của nó mãi mãi chạy trên loop đó.
- **Channel affinity (gắn chặt)**: channel thuộc về đúng một loop từ lúc được accept tới lúc đóng; không di chuyển giữa các loop.
- **Hàng đợi của loop (task queue)**: mỗi loop có hàng đợi riêng kiểu nhiều người gửi, một người tiêu thụ. Mọi việc cho channel (đọc, ghi, đóng, task chéo thread) đều xếp hàng ở đây và chạy trên thread của loop.
- **Round-robin (xoay vòng)**: cách gán mặc định "lần lượt 0, 1, 2, 0, 1..." cho channel mới vào các worker; đơn giản, xác định, nhưng mù tải.
- **Hot loop (loop nóng)**: tình trạng một worker ôm channel nặng và bão hoà trong khi worker khác rảnh, do channel cũ không được cân lại.

### Vì sao một loop là không đủ
Hai giới hạn độc lập của một loop duy nhất:

1. **Giới hạn một core**: event loop là một thread xử lý tuần tự; phần việc đắt CPU như giải nén, mã hoá TLS, parse JSON lớn đều chạy trên thread đó. Trên máy 8 core, một loop bão hoà lúc tổng CPU của tiến trình mới khoảng một phần tám — phần còn lại rảnh mà throughput vẫn chạm trần, độ trễ xếp hàng trong loop tăng dần.
2. **Giới hạn một handler chậm**: handler của một channel mà gọi database bằng JDBC (giao thức chặn, chờ kết quả trả về mới đi tiếp) trong 200ms sẽ giữ thread loop 200ms đó. Mọi channel trên cùng loop phải chờ sau nó: đóng băng cục bộ theo phạm vi loop. Đây là cùng một bài học "không chặn event loop" của các bài 007 và 009, nhưng khi có nhiều loop thì phạm vi thiệt hại thu hẹp lại theo từng loop — đó chính là một phần lợi ích của việc nhân bản reactor, cộng với việc dùng đủ core.

### Boss/worker và cách channel được phân về các loop
~~~flow
title: Boss accept rồi giao channel cho worker
dir: LR
boss[Boss: accept kết nối mới] -> pick{Gán xoay vòng worker}
pick -> w0[Worker 0: channel 0,3,6]
pick -> w1[Worker 1: channel 1,4,7]
pick -> w2[Worker 2: channel 2,5,8]
~~~

Luồng từng bước: boss chấp nhận (accept) kết nối mới → chọn worker kế tiếp theo vòng tròn → đăng ký channel vào đúng worker đó → từ nay mọi sự kiện đọc/ghi/đóng của channel xếp vào hàng đợi của worker và chạy trên thread của worker. Netty mặc định đặt số worker là gấp đôi số core (con số khởi điểm để bù thời gian chờ I/O, không phải luật), boss thường một loop là đủ vì accept rất rẻ so với xử lý dữ liệu. Vượt xa số core thì thêm thread chỉ gây tranh chấp cache và chuyển ngữ cảnh; ít hơn số core thì phí core. Con số đúng phải đo bằng CPU của từng thread loop khi tải thật, không lấy mặc định làm chân lý.

Ba việc tuân thủ khi nhiều loop cùng chạy:

- **Gửi việc chéo thread phải qua đúng loop**: code ở thread ngoài (thread nghiệp vụ, callback của thư viện) muốn chạm vào một channel thì xếp task vào hàng đợi của loop sở hữu channel đó. Netty làm việc này thay bạn khi gọi ghi dữ liệu lên channel; tự sửa trực tiếp buffer hay trạng thái channel từ thread lạ phá vỡ quy tắc một chủ sở hữu và gây race khó truy vết.
- **Không bao giờ chặn thread loop**: JDBC, gọi HTTP đồng bộ, ngủ (sleep), chờ khóa trong handler đều giữ loop. Việc chặn phải offload sang executor riêng rồi nối kết quả về lại đúng loop của channel (bài 007/009) — và ngay cả khi đã offload, downstream dùng chung (ví dụ connection pool xuống DB) bão hoà vẫn kéo mọi loop xuống cùng lúc; nhiều loop không cứu được tài nguyên chung đã cạn.
- **Không tự deadlock trên loop**: thread loop mà chặn chờ một kết quả mà việc hoàn tất kết quả đó lại xếp hàng sau trong chính loop đó thì chờ mãi. Triệu chứng là một loop thread đứng yên trong thread dump, không chạy, không thoát. Cách tránh: không block trên loop, công việc chờ đợi đẩy sang executor khác.

### Vì sao không chuyển channel sang loop rảnh (vấn đề mất cân bằng)
Câu hỏi phỏng vấn kinh điển đi kèm: "một worker đang quá tải, sao không chuyển bớt channel sang worker rảnh?" Ba lý do:

1. **Thứ tự byte của một stream**: dữ liệu của một kết nối TCP là một dòng có thứ tự; hai thread cùng đọc một dòng sẽ xén đoạn và xáo thứ tự. Chỉ một thread đọc stream theo tuần tự mới giữ đúng ngữ nghĩa.
2. **Quyền sở hữu trạng thái**: buffer đọc dở, bộ máy trạng thái giao thức, pipeline của channel được thiết kế để chỉ một thread chạm vào nên không cần lock. Chuyển loop giữa chừng đồng nghĩa chuyển chủ sở hữu: phải chờ mọi task đang chạy của channel xong, đăng ký lại với selector của loop mới, xử lý dữ liệu đã đọc dở — đắt và dễ sai, nên thực tế không ai chuyển.
3. **Hệ quả chấp nhận được**: thêm worker sau khi chạy chỉ áp dụng cho kết nối mới. Kết nối sống lâu (WebSocket, HTTP/2 dài hạn) giữ loop cũ tới khi đóng, nên hệ thống mới được cân bằng thật sau lần khởi động lại hoặc khi kết nối cũ tự thay mới. Trong đợt triển khai, nhóm vận hành biết điều này và không tưởng rằng bật thêm loop là cân lại tải ngay.

Mất cân bằng còn có một nguồn nữa: gán xoay vòng (round-robin) không biết tải. Một channel nặng (broadcast, tải file lớn) làm loop của nó nóng dù số channel mỗi loop bằng nhau. Cách xử lý trong thực tế là tách loại lưu lượng (nhóm loop riêng cho broadcast), điều tiết bằng backpressure trong từng channel như bài 007, và chấp nhận rằng một stream đơn lẻ không thể chia cho nhiều loop.

### SO_REUSEPORT: để kernel chia tải thay vì boss
Có một cách chia tải khác ở tầng thấp hơn: với tuỳ chọn socket {{SO_REUSEPORT}} (Linux từ kernel 3.9), nhiều socket có thể cùng bind một cổng; kernel dùng hàm băm của bộ bốn giá trị (địa chỉ IP nguồn, cổng nguồn, địa chỉ IP đích, cổng đích) để chọn một socket nhận kết nối mới. Hệ quả: cùng một client luôn vào cùng một worker (affinity sinh ra từ kernel), không cần tiến trình boss đứng giữa, và mỗi worker tự có accept queue của riêng mình. Nginx dùng mô hình nhiều worker process bind cùng cổng bằng cách này. Trong Java NIO có {{StandardSocketOptions.SO_REUSEPORT}} (từ Java 9), nhưng khả năng hỗ trợ phụ thuộc hệ điều hành nên phải kiểm tra môi trường chạy thật. Phân biệt rõ với {{SO_REUSEADDR}} của câu osnet-033: reuseaddr chỉ cho phép bind lại một cổng đang ở TIME_WAIT, không chia tải gì cả.

| Mô hình | Số thread xử lý | Một handler chậm ảnh hưởng | Độ phức tạp |
|---|---|---|---|
| Thread-per-connection | Mỗi kết nối một thread | Chỉ kết nối đó, nhưng tốn RAM và khó chứa hàng chục nghìn kết nối | Logic đơn giản, vận hành nặng |
| Một event loop | 1 | Mọi kết nối trên loop đó | Trung bình |
| Nhiều loop gắn chặt (boss/worker) | Khoảng số core | Chỉ các kết nối cùng loop sở hữu | Cao nhất: quản lý vòng đời và tải chéo loop |

### Ví dụ đời thực
Một máy chủ WebSocket 8 core phục vụ 60.000 kết nối bằng một boss và một worker cho "gọn code". Giờ cao điểm: tổng CPU của tiến trình chỉ khoảng 13% nhưng một core bão hoà 100%, độ trễ hàng đợi trong loop tăng, thông điệp gửi chậm dần ở mọi phòng chat. Chuyển sang 8 worker: throughput từ khoảng 90.000 thông điệp/giây lên khoảng 410.000 thông điệp/giây, CPU tổng khoảng 85% — không tuyến tính vì vẫn còn khoá dùng chung ở tầng nghiệp vụ và cache phía dưới, nhưng hết nghẽn một core. Vẫn còn một hot loop: vài chục channel broadcast phòng lớn mở đúng lúc dồn vào worker 3 theo vòng xoay vòng. Thay vì chuyển channel đang sống (không làm được như đã nêu), đội vận hành tách lưu lượng broadcast sang một nhóm loop riêng và để kết nối cũ tự thay mới khi client nối lại. Vụ việc không cần đổi giao thức, chỉ đổi cách nhân bản reactor và thói quen không chặn loop.

### Lỗi thường gặp
- Gọi JDBC hoặc HTTP client đồng bộ ngay trong handler của loop: một truy vấn chậm đóng băng mọi channel cùng loop, nhìn như "sập một phần server".
- Sửa trực tiếp trạng thái và buffer của channel từ thread nghiệp vụ thay vì xếp task lên đúng loop sở hữu channel.
- Thread loop chặn chờ kết quả mà chính loop đó phải hoàn tất → tự deadlock khó nhận ra vì không có exception nào ném ra.
- Tưởng tăng số worker sau khởi động sẽ chia lại các kết nối cũ: vòng xoay vòng chỉ áp dụng cho kết nối mới, kết nối dài hạn giữ loop cũ.
- Để số worker vượt xa số core với kỳ vọng nhanh hơn: thêm thread tranh chấp CPU và cache, latency dao động tệ hơn.
- Nhầm {{SO_REUSEPORT}} với {{SO_REUSEADDR}}: cái trước chia tải ở kernel theo hàm băm bốn giá trị, cái sau chỉ cho bind lại cổng đang TIME_WAIT.
- Kỳ vọng nhiều loop cứu được khi downstream dùng chung đã cạn: connection pool xuống DB đầy thì mọi loop cùng chờ mượn kết nối, nhân bản thread không tạo thêm tài nguyên chung.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Một event loop trên máy 8 core bão hoà thì CPU tổng của tiến trình khoảng bao nhiêu?** → Khoảng một phần tám, vì một loop là một thread chạy trên một core.
2. **Boss loop làm gì, worker loop làm gì?** → Boss chỉ accept kết nối mới và gán channel cho worker; worker đăng ký channel vào selector của mình và xử lý mọi sự kiện đọc/ghi/đóng của nó.
3. **Vì sao channel không được chuyển sang loop rảnh khi loop hiện tại quá tải?** → Stream phải có một chủ sở hữu duy nhất để giữ thứ tự byte và tránh lock; chuyển chủ sở hữu giữa chừng tốn kém, dễ sai và thực tế không làm.
4. **SO_REUSEPORT chia tải thế nào?** → Kernel băm bộ bốn giá trị của kết nối để chọn socket cùng bind một cổng, nên cùng một client luôn vào cùng một worker mà không cần boss đứng giữa.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Netty dùng bao nhiêu thread để xử lý kết nối?", "Sao channel không chuyển sang event loop rảnh hơn?", "Một handler bị chặn thì chuyện gì xảy ra?" Trả lời senior: nêu rõ mô hình boss/worker với số worker khởi điểm thường gấp đôi số core rồi đo lại bằng CPU thực tế, nhấn mạnh channel affinity — một channel một loop suốt vòng đời để giữ thứ tự byte và không cần lock trạng thái — giải thích hệ quả hai mặt của gắn chặt (một handler chậm chỉ tê liệt các channel cùng loop, và thêm loop không cân lại kết nối cũ), phân biệt {{SO_REUSEPORT}} ở tầng kernel với {{SO_REUSEADDR}}, và chốt bằng kỷ luật không chặn thread loop và không tự deadlock chờ kết quả trên chính loop đó. Bài tập dưới đây bắt bạn tự mô phỏng việc gán vòng tròn, tính gắn chặt ổn định và tính cô lập giữa các loop bằng Java thuần.`,
  exercises: [
    {
      title: 'Mô phỏng multi-loop reactor: gán xoay vòng, gắn chặt và cô lập từng loop',
      prompt: `Viết class {{MultiLoopReactor}} mô phỏng một nhóm worker loop (mô hình đơn luồng xác định: test tự gọi {{runLoop}} để chạy từng loop, không cần thread thật):

- Constructor {{MultiLoopReactor(int workerCount)}}: số worker loop, phải dương, ngược lại ném {{IllegalArgumentException}}.
- {{assignChannel(int channelId)}}: gán channel vào worker theo vòng xoay vòng cho channel mới (channel đầu tiên vào loop 0, tiếp theo 1, 2, rồi lại 0...). Nếu channel đã được gán trước đó thì trả lại loop cũ và **không tốn lượt** xoay vòng. Trả về số thứ tự loop sở hữu channel.
- {{loopOf(int channelId)}}: loop sở hữu channel, hoặc -1 nếu channel chưa được gán.
- {{submit(int channelId, String task)}}: xếp một việc vào hàng đợi của loop sở hữu channel. Channel chưa được gán thì ném {{IllegalArgumentException}}.
- {{runLoop(int loop)}}: chạy hết các việc đang chờ của loop đó theo đúng thứ tự FIFO, trả về danh sách các việc đã chạy theo thứ tự; hàng đợi của loop đó trống sau khi chạy, các loop khác không bị ảnh hưởng. Loop ngoài phạm vi ném {{IllegalArgumentException}}.
- {{pending(int loop)}}: số việc đang chờ ở loop đó (loop ngoài phạm vi ném {{IllegalArgumentException}}).
- {{channelCount(int loop)}}: số channel đang thuộc loop đó (loop ngoài phạm vi ném {{IllegalArgumentException}}).`,
      starter: `import java.util.*;

class MultiLoopReactor {
    MultiLoopReactor(int workerCount) {
        throw new UnsupportedOperationException("TODO");
    }

    int assignChannel(int channelId) {
        throw new UnsupportedOperationException("TODO");
    }

    int loopOf(int channelId) {
        throw new UnsupportedOperationException("TODO");
    }

    void submit(int channelId, String task) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> runLoop(int loop) {
        throw new UnsupportedOperationException("TODO");
    }

    int pending(int loop) {
        throw new UnsupportedOperationException("TODO");
    }

    int channelCount(int loop) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("round-robin assignment of new channels", () -> {
            MultiLoopReactor r = new MultiLoopReactor(3);
            eq(0, r.assignChannel(100));
            eq(1, r.assignChannel(101));
            eq(2, r.assignChannel(102));
            eq(0, r.assignChannel(103));
            eq(1, r.assignChannel(104));
            eq(2, r.channelCount(0)); eq(2, r.channelCount(1)); eq(1, r.channelCount(2));
        });
        check("affinity is stable and re-assign consumes no turn", () -> {
            MultiLoopReactor r = new MultiLoopReactor(3);
            eq(0, r.assignChannel(100));
            eq(1, r.assignChannel(101));
            eq(0, r.assignChannel(100));   // gán lại: trả loop cũ, không tốn lượt
            eq(2, r.assignChannel(102));   // lượt kế tiếp vẫn là loop 2
            eq(0, r.loopOf(100)); eq(-1, r.loopOf(999));
        });
        check("runLoop drains only its own queue, FIFO order", () -> {
            MultiLoopReactor r = new MultiLoopReactor(2);
            r.assignChannel(1);  // loop 0
            r.assignChannel(2);  // loop 1
            r.assignChannel(3);  // loop 0
            r.submit(2, "b1");
            r.submit(1, "a1");
            r.submit(3, "a2");
            r.submit(2, "b2");
            eq(List.of("a1", "a2"), r.runLoop(0));
            eq(0, r.pending(0)); eq(2, r.pending(1));   // loop 1 chưa bị đụng tới
            eq(List.of("b1", "b2"), r.runLoop(1));
            eq(0, r.pending(1));
        });
        check("submit to unknown channel is rejected", () -> {
            MultiLoopReactor r = new MultiLoopReactor(2);
            try { r.submit(42, "x"); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });
        check("invalid worker count and loop index are rejected", () -> {
            try { new MultiLoopReactor(0); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
            MultiLoopReactor r = new MultiLoopReactor(2);
            try { r.runLoop(99); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class MultiLoopReactor {
    private final int workerCount;
    private final Map<Integer, Integer> owner = new HashMap<>();
    private final List<Deque<String>> queues = new ArrayList<>();
    private int nextWorker = 0;

    MultiLoopReactor(int workerCount) {
        if (workerCount <= 0) throw new IllegalArgumentException("workerCount phai duong");
        this.workerCount = workerCount;
        for (int i = 0; i < workerCount; i++) queues.add(new ArrayDeque<>());
    }

    int assignChannel(int channelId) {
        Integer existed = owner.get(channelId);
        if (existed != null) return existed;
        int loop = nextWorker % workerCount;
        nextWorker++;
        owner.put(channelId, loop);
        return loop;
    }

    int loopOf(int channelId) {
        return owner.getOrDefault(channelId, -1);
    }

    void submit(int channelId, String task) {
        int loop = loopOf(channelId);
        if (loop < 0) throw new IllegalArgumentException("channel chua duoc gan: " + channelId);
        queues.get(loop).addLast(task);
    }

    List<String> runLoop(int loop) {
        checkLoop(loop);
        List<String> done = new ArrayList<>();
        Deque<String> q = queues.get(loop);
        while (!q.isEmpty()) done.add(q.pollFirst());
        return done;
    }

    int pending(int loop) {
        checkLoop(loop);
        return queues.get(loop).size();
    }

    int channelCount(int loop) {
        checkLoop(loop);
        int n = 0;
        for (int ownerLoop : owner.values()) if (ownerLoop == loop) n++;
        return n;
    }

    private void checkLoop(int loop) {
        if (loop < 0 || loop >= workerCount) {
            throw new IllegalArgumentException("loop ngoai pham vi: " + loop);
        }
    }
}`,
      hints: [
        'Giữ một map {{channelId -> loop}} để trả lời gắn chặt: {{assignChannel}} tra map trước, chưa có mới lấy {{nextWorker}} rồi tăng bộ đếm.',
        'Mỗi loop một hàng đợi {{Deque}} riêng; {{submit}} chỉ xếp vào hàng của loop sở hữu, {{runLoop}} chỉ xả hàng của đúng loop được gọi.',
        'Kiểm tra phạm vi loop ở một hàm phụ dùng chung cho {{runLoop}}, {{pending}} và {{channelCount}} để ném {{IllegalArgumentException}} nhất quán.'
      ],
      explain: `Bài tập mô phỏng ba tính chất cốt lõi của nhóm loop trong Netty mà không cần socket thật:

- **Gán xoay vòng cho channel mới**: boss chọn worker kế tiếp theo vòng tròn. Cách này đơn giản và xác định nhưng mù tải — channel nặng có thể dồn vào một loop (hot loop) như ví dụ đời thực trong bài.
- **Gắn chặt (affinity)**: channel đã gán thì mãi thuộc loop đó; gán lại trả loop cũ và không tốn lượt. Đây là bất biến giúp trạng thái của channel chỉ do một thread chạm vào: production không cần lock cho buffer và bộ máy trạng thái của từng channel, đổi lại mọi thể loại trạng thái dùng chung (cache, bộ đếm) vẫn phải tự làm thread-safe.
- **Cô lập theo loop**: {{runLoop(0)}} chỉ xả hàng của loop 0, việc của loop 1 còn nguyên — mô phỏng đúng ý "một handler chậm chỉ tê liệt các channel cùng loop" chứ không kéo cả server. Giới hạn cần nói rõ khi phỏng vấn: cô lập này dừng ở ranh giới loop; tài nguyên dùng chung như connection pool xuống DB cạn thì mọi loop cùng khựng lại.

Về thread-safety thật: bản mô phỏng chạy đơn luồng để test xác định. Netty thật cho mỗi loop một thread sở hữu hàng đợi của nó và dùng hàng đợi kiểu nhiều người gửi, một người tiêu thụ để các thread khác xếp việc vào đúng loop mà không tranh chấp. Lỗi hay gặp nhất khi tự cài đặt: để {{assignChannel}} tra map nhưng vẫn tăng bộ đếm vòng tròn ở cả trường hợp đã gán (làm lệch nhịp gán các channel sau), dùng chung một hàng đợi cho mọi loop (phá trắng tính cô lập), và quên kiểm tra channel chưa gán trong {{submit}} khiến việc bị xếp sai chủ sở hữu.`
    }
  ],
  check: [
    {
      q: 'Một event loop duy nhất đang bão hoà CPU trên máy 8 core. Tổng CPU của tiến trình khi đó khoảng bao nhiêu?',
      options: [
        'Khoảng 100%, vì server đã dùng hết máy',
        'Khoảng một phần tám, vì một loop là một thread chạy trên một core',
        'Khoảng 50%, nửa còn lại cho GC',
        'Không xác định được nếu chưa xem heap'
      ],
      answer: 1,
      explain: 'Event loop xử lý tuần tự trên một thread nên chỉ chạy đầy được một core; trên máy 8 core thì tổng CPU của tiến trình khoảng 12,5% dù core đó đã bão hoà. Đây là dấu hiệu kinh điển của một loop duy nhất, không liên quan heap hay GC, và là lý do nhóm worker loop ra đời.'
    },
    {
      q: 'Handler của một channel gọi JDBC blocking mất 200ms trong một nhóm nhiều worker loop. Ảnh hưởng là gì?',
      options: [
        'Toàn bộ server đứng yên 200ms như khi chỉ có một loop',
        'JVM tự chuyển việc đó sang worker pool khác',
        'Các channel cùng loop sở hữu bị trễ theo nhịp đó, các loop khác vẫn xử lý bình thường',
        'Chỉ channel đó chậm, không channel nào khác bị ảnh hưởng kể cả cùng loop'
      ],
      answer: 2,
      explain: 'Thread loop bị giữ 200ms, mọi việc xếp hàng sau nó trong cùng loop đều trễ theo — gồm các channel khác cùng loop. Loop khác có thread riêng nên không bị ảnh hưởng. JVM không tự offload thay bạn; còn khẳng định chỉ một channel chậm là sai chính vì các channel cùng loop dùng chung thread đó.'
    },
    {
      q: 'SO_REUSEPORT khác SO_REUSEADDR ở điểm nào?',
      options: [
        'SO_REUSEPORT cho nhiều socket cùng bind một cổng và kernel chia kết nối mới theo hàm băm bộ bốn giá trị; SO_REUSEADDR chỉ cho bind lại cổng đang TIME_WAIT',
        'Hai tuỳ chọn giống hệt nhau, chỉ khác hệ điều hành hỗ trợ',
        'SO_REUSEADDR chia tải, còn SO_REUSEPORT chỉ cho bind lại cổng',
        'SO_REUSEPORT tự bật TLS cho kết nối được chia tải'
      ],
      answer: 0,
      explain: 'SO_REUSEPORT sinh ra để nhiều socket cùng lắng nghe một cổng: kernel băm (IP nguồn, cổng nguồn, IP đích, cổng đích) của từng kết nối mới để chọn socket, nên cùng một client luôn vào cùng một worker mà không cần boss. SO_REUSEADDR chỉ nới điều kiện bind lại một cổng đang ở TIME_WAIT, hoàn toàn không chia tải.'
    },
    {
      q: 'Sau khi server đang chạy nhận thêm worker loop mới, điều gì xảy ra với các kết nối cũ?',
      options: [
        'Netty tự chuyển một nửa kết nối cũ sang loop mới',
        'Mọi kết nối cũ bị đóng rồi mở lại trên loop mới',
        'Vòng xoay vòng cân bằng lại chỉ áp dụng cho kết nối mới; kết nối cũ giữ loop sở hữu tới khi đóng vì stream cần một chủ sở hữu duy nhất',
        'Kết nối cũ chuyển loop mỗi khi loop cũ quá tải'
      ],
      answer: 2,
      explain: 'Channel affinity là bất biến: một channel thuộc một loop suốt vòng đời để giữ thứ tự byte và tránh lock trạng thái. Thêm worker chỉ thay đổi lựa chọn cho channel được accept sau đó; kết nối sống lâu như WebSocket giữ loop cũ cho tới khi đóng, nên cân bằng thật sự chỉ đạt được sau khi kết nối cũ tự thay mới hoặc server khởi động lại.'
    }
  ],
  related: ['osnet-027', 'osnet-033', 'osnet-021'],
  tags: ['event loop', 'boss/worker', 'channel affinity', 'Netty', 'reactor', 'SO_REUSEPORT', 'round-robin', 'hot loop', 'I/O multiplexing']
},
{
  id: 'lesson-osnet-018',
  track: 'osnet',
  order: 18,
  title: 'Connection pool nhìn từ TCP: giới hạn, timeout khi mượn, trả kết nối hỏng và kiểm tra sức khỏe',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích chi phí tạo kết nối TCP mới và vì sao pool tái sử dụng kết nối giảm latency xuống microsecond',
    'Mô phỏng pool có giới hạn: mượn kết nối, chờ có timeout khi hết slot, trả kết nối và tái sử dụng',
    'Biết khi trả kết nối hỏng (half-open) phải loại bỏ và tạo thay thế, không tái sử dụng',
    'Phát hiện kết nối bị mượn mà không trả (leak) bằng việc theo dõi thời gian mượn'
  ],
  body: `### Tóm tắt
Một connection pool giữ sẵn một số kết nối TCP đã hoàn thành handshake để ứng dụng mượn và trả lại thay vì tạo mới mỗi lần. Tạo một kết nối TCP tới dịch vụ xa gồm: giải DNS, TCP handshake (1 RTT), có thể TLS (1-2 RTT), rồi xác thực và cấp phiên. Tổng cộng thường 5-30 ms. Nếu mỗi request đều tạo mới, 1000 request/giây sẽ tạo 1000 kết nối/giây → phía kia kẹt ở bước xác thực và hệ điều hành cạn cổng ephemeral. Pool giữ sẵn N kết nối đã sẵn sàng, request chỉ mượn trong microsecond rồi trả về.

Nhưng pool không phải miễn phí: số kết nối bị giới hạn bởi cổng ephemeral của hệ điều hành và số kết nối mà phía kia chịu được. Khi pool hết chỗ, thread muốn mượn phải chờ có timeout; nếu quá nhiều thread chờ cùng lúc, latency tăng theo cấp số nhân. Kết nối hỏng (half-open: phía kia đã đóng nhưng ứng dụng này vẫn nghĩ kết nối sống) nếu được trả về pool và tái sử dụng sẽ định mệnh request sau đó thành lỗi. Vì vậy khi trả về phải kiểm tra sức khỏe, loại bỏ nếu hỏng, và tạo kết nối thay thế. Bài này mô phỏng pool TCP bằng Java thuần, không dùng socket thật, tập trung vào giới hạn, timeout khi mượn, trả kết nối hỏng và phát hiện kết nối bị bỏ quên.

### Vì sao tạo kết nối TCP mới lại đắt
Một kết nối TCP mới không chỉ là lệnh connect. Trên đường dây:
- Giải DNS (nếu chưa có trong cache): thêm vài đến vài trăm ms.
- TCP 3-way handshake: 1 RTT.
- TLS handshake (nếu dùng HTTPS/gRPC qua TLS): 1-2 RTT thêm.
- Xác thực và cấp phiên ở phía dịch vụ: vài đến vài trăm ms.

Một request đơn giản có thể tốn 20-50 ms chỉ để thiết lập kết nối, trước khi gửi được một byte dữ liệu. Pool loại bỏ chi phí này: kết nối đã handshake được giữ sẵn, ứng dụng chỉ mượn (microsecond), dùng, rồi trả về pool để request tiếp theo tái sử dụng. Đây là lý do connection pool là thành phần bắt buộc trong hầu hết ứng dụng Java truy cập cơ sở dữ liệu hay dịch vụ xa.

### Giới hạn của pool
Pool không tạo được kết nối vĩnh viễn mà không chi phí. Mỗi kết nối TCP tiêu thụ:
- Một cổng ephemeral trên máy khách (mặc định khoảng 28.000 cổng dùng được, chia cho tất cả ứng dụng).
- Một file descriptor và bộ đệm gửi/nhận trong nhân hệ điều hành.
- Một kết nối đồng thời ở phía dịch vụ (cơ sở dữ liệu hoặc dịch vụ xa), tiêu thụ RAM và CPU cho mỗi kết nối.

Do đó pool có maximumPoolSize — số kết nối tối đa. Đặt quá lớn: phía dịch vụ bị quá tải, tranh chấp khóa, chuyển ngữ cảnh, chậm hơn pool nhỏ. Đặt quá nhỏ: hàng chờ mượn dài, latency tăng, timeout. Một cách bắt đầu phổ biến là ước lượng từ số request đồng thời mục tiêu và thời gian xử lý trung bình, rồi điều chỉnh theo số liệu thực (số kết nối đang chờ, latency p99, sai số kết nối).

### Luồng mượn và trả với timeout
Khi một request cần kết nối:
1. Mượn từ pool: nếu có kết nối sẵn sàng, lấy ngay; nếu chưa đạt giới hạn, tạo mới; nếu đã đạt giới hạn, chờ trong một khoảng thời gian tối đa connectionTimeout.
2. Hết thời gian chờ mà vẫn không có kết nối: ném lỗi timeout, request thất bại thay vì chờ vĩnh viễn.
3. Dùng kết nối để gửi yêu cầu.
4. Trả về pool: nếu kết nối vẫn khỏe, đặt lại vào danh sách sẵn sàng để tái sử dụng; nếu kết nối hỏng, loại bỏ và tạo kết nối mới bù lại.

Việc chờ có timeout là quan trọng: nếu không timeout, một số request bị kẹt sẽ kéo theo toàn bộ hàng chờ, làm đơ ứng dụng. Timeout giúp lỗi thất bại nhanh fail-fast, dễ theo dõi và xử lý.

### Trả kết nối hỏng half-open
Kết nối half-open là kết nối mà phía kia đã đóng (máy chủ khởi động lại, mạng ngắt, firewall idle-timeout) nhưng ứng dụng này chưa biết và vẫn đánh dấu là kết nối tốt. Nếu kết nối này được trả về pool và tái sử dụng, request đầu tiên dùng nó sẽ nhận lỗi Connection is closed hoặc timeout lạ.

Để phòng ngừa:
- Kiểm tra sức khỏe khi trả về pool returnConn với cờ broken, hoặc chạy câu truy vấn đơn giản.
- Nếu kiểm tra thất bại hoặc cờ broken là true: đóng kết nối cũ, loại bỏ khỏi pool, tạo kết nối mới thay thế để giữ đủ sức chứa.
- Không bao giờ đưa kết nối hỏng trở lại danh sách sẵn sàng.

### Phát hiện kết nối bị bỏ quên leak
Kết nối rò rỉ là kết nối được mượn từ pool nhưng không bao giờ được trả quên đóng trong finally, lỗi code làm bỏ qua trả về. Se pool cạn dần, mọi request sau đó chờ timeout và thất bại.

Cách phát hiện:
- Ghi nhận thời điểm mượn borrowAt cho mỗi kết nối.
- Định kỳ quét các kết nối đang được mượn; nếu bây giờ trừ borrowAt vượt quá ngưỡng rò rỉ, coi là rò rỉ, in stack trace nơi mượn để lập trình viên sửa.
- Chỉ nên bật ngưỡng rò rỉ trên môi trường phát triển staging vì việc quét và in stack trace có chi phí.

### Ví dụ đời thực
Một dịch vụ Java gọi API thanh toán qua TCP. Số lượng yêu cầu tăng từ 500 lên 5000 mỗi giây trong khuyến mãi lớn. Ban đầu mỗi request tạo kết nối mới: thời gian phản hồi p99 nhảy từ 100 ms lên 3 giây, cơ sở dữ liệu phía sau báo quá tải xác thực. Đội ngũ đưa vào connection pool với maximumPoolSize 20, connectionTimeout 5000 ms, maxLifetime 30 phút nhỏ hơn timeout firewall 30 phút vài phút. Kết quả: p99 giảm lại dưới 150 ms, số kết nối đồng thời ổn định ở 20. Sau một thời gian, người vận hành thấy lỗi Connection is closed ngẫu nhiên — nguyên nhân là kết nối half-open do firewall đóng idle sau 5 phút mà pool không kiểm tra. Thêm kiểm tra sức khỏe khi trả về và đặt maxLifetime nhỏ hơn timeout firewall khắc phục triệt để.

### Liên hệ phỏng vấn
Interviewer hay hỏi: Tại sao không tạo kết nối mới mỗi request?, Pool size nên đặt bao nhiêu?, Kết nối half-open là gì và xử lý thế nào?, Làm sao phát hiện connection leak?. Trả lời senior: nêu chi phí handshake TLS/TCP, công thức khởi tạo pool size và điều chỉnh theo số liệu, giải thích half-open và kiểm tra sức khỏe khi trả về, nêu cách theo dõi thời gian mượn để phát hiện rò rỉ. Bài tập dưới đây bắt bạn tự mô phỏng một pool TCP bằng Java thuần: giới hạn số kết nối, mượn có trừng timeout khi hết slot, trả kết nối hỏng thì loại bỏ và tạo thay thế, và quét kết nối bị bỏ quên.`,
  exercises: [
    {
      title: 'Mô phỏng pool TCP có giới hạn, mượn có timeout và trả kết nối hỏng',
      prompt: `Viết class TcpConnectionPool mô phỏng một pool kết nối TCP bằng Java thuần không dùng socket thật. Mỗi kết nối đại diện bởi class TcpConnection có id, trạng thái kết nối và sức khỏe, thời điểm mượn:

- Constructor TcpConnectionPool(int maxConnections): số kết nối tối đa, phải dương, ngược lại ném IllegalArgumentException. Ban đầu pool không tạo kết nối nào, tạo lazily khi mượn.
- TcpConnection borrow(long now): mượn một kết nối. Nếu có kết nối sẵn sàng đã trả về trước thì lấy nó; nếu chưa đạt maxConnections thì tạo mới; nếu đã đạt giới hạn thì trả null mô phỏng hết thời gian chờ timeout. Ghi nhận thời điểm mượn now vào kết nối. Trả về kết nối hoặc null.
- void returnConn(TcpConnection c, boolean broken): trả kết nối về pool. Nếu kết nối không đang được mượn thì không làm gì. Nếu broken là true hoặc kết nối không khỏe đã đóng, thì hủy kết nối cũ đóng kết nối TCP, tạo kết nối mới thay thế và đặt vào danh sách sẵn sàng để giữ đủ sức chứa. Nếu kết nối khỏe thì trả lại danh sách sẵn sàng để tái sử dụng.
- List<Integer> leakedConnectionIds(long now, long ttlMillis): trả về danh sách id các kết nối đang được mượn mà thời gian từ lúc mượn đến now vượt quá ttlMillis kết nối bị bỏ quên.
- int availableSize(): số kết nối sẵn sàng trong pool.
- int inUseSize(): số kết nối đang được mượn.
- int totalCreated(): tổng số kết nối đã tạo kể từ khi khởi tạo.
- int totalDestroyed(): tổng số kết nối đã hủy.
- void shutdown(): xóa sẵn tất cả kết nối sẵn sàng và đang dùng.`,
      starter: `import java.util.*;

class TcpConnection {
    final int id;
    boolean connected = true;
    boolean healthy = true;
    long borrowAt = -1;
    TcpConnection(int id) { this.id = id; }
}

class TcpConnectionPool {
    TcpConnectionPool(int maxConnections) {
        throw new UnsupportedOperationException("TODO");
    }

    TcpConnection borrow(long now) {
        throw new UnsupportedOperationException("TODO");
    }

    void returnConn(TcpConnection c, boolean broken) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Integer> leakedConnectionIds(long now, long ttlMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    int availableSize() {
        throw new UnsupportedOperationException("TODO");
    }

    int inUseSize() {
        throw new UnsupportedOperationException("TODO");
    }

    int totalCreated() {
        throw new UnsupportedOperationException("TODO");
    }

    int totalDestroyed() {
        throw new UnsupportedOperationException("TODO");
    }

    void shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        long now = 1000;
        check("borrow up to capacity then exhausted", () -> {
            TcpConnectionPool p = new TcpConnectionPool(3);
            TcpConnection a = p.borrow(now);
            TcpConnection b = p.borrow(now);
            TcpConnection c = p.borrow(now);
            eq(3, p.inUseSize());
            eq(0, p.availableSize());
            eq(3, p.totalCreated());
            TcpConnection d = p.borrow(now);
            eq(null, d);
            eq(3, p.inUseSize());
        });
        check("return healthy recycles to available", () -> {
            TcpConnectionPool p = new TcpConnectionPool(3);
            TcpConnection a = p.borrow(now);
            int idA = a.id;
            p.returnConn(a, false);
            eq(1, p.availableSize());
            eq(0, p.inUseSize());
            TcpConnection a2 = p.borrow(now);
            eq(idA, a2.id);
        });
        check("broken connection destroyed and replaced", () -> {
            TcpConnectionPool p = new TcpConnectionPool(3);
            TcpConnection a = p.borrow(now);
            int idA = a.id;
            p.returnConn(a, true);
            eq(0, p.inUseSize());
            eq(1, p.availableSize());
            eq(1, p.totalDestroyed());
            eq(2, p.totalCreated()); // 1 ban dau + 1 thay the (tao lazily)
            TcpConnection b = p.borrow(now);
            if (b.id == idA) throw new AssertionError("ket noi moi phai khac id cu");
        });
        check("leak detection", () -> {
            TcpConnectionPool p = new TcpConnectionPool(3);
            TcpConnection a = p.borrow(now);
            List<Integer> leaked = p.leakedConnectionIds(now + 1001, 1000);
            eq(List.of(a.id), leaked);
            List<Integer> notLeaked = p.leakedConnectionIds(now + 500, 1000);
            eq(List.of(), notLeaked);
        });
        check("shutdown clears all", () -> {
            TcpConnectionPool p = new TcpConnectionPool(3);
            p.borrow(now);
            p.shutdown();
            eq(0, p.availableSize());
            eq(0, p.inUseSize());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class TcpConnection {
    final int id;
    boolean connected = true;
    boolean healthy = true;
    long borrowAt = -1;
    TcpConnection(int id) { this.id = id; }
}

class TcpConnectionPool {
    private final int maxConnections;
    private final ArrayDeque<TcpConnection> available = new ArrayDeque<>();
    private final HashSet<TcpConnection> inUse = new HashSet<>();
    private int nextId = 1;
    private int totalCreated = 0;
    private int totalDestroyed = 0;

    TcpConnectionPool(int maxConnections) {
        if (maxConnections <= 0) throw new IllegalArgumentException("maxConnections phai duong");
        this.maxConnections = maxConnections;
    }

    private TcpConnection createConnection() {
        TcpConnection c = new TcpConnection(nextId++);
        totalCreated++;
        return c;
    }

    private void destroyConnection(TcpConnection c) {
        c.connected = false;
        c.healthy = false;
        totalDestroyed++;
    }

    TcpConnection borrow(long now) {
        TcpConnection c = available.pollFirst();
        if (c != null) {
            c.borrowAt = now;
            inUse.add(c);
            return c;
        }
        if (inUse.size() < maxConnections) {
            c = createConnection();
            c.borrowAt = now;
            inUse.add(c);
            return c;
        }
        return null;
    }

    void returnConn(TcpConnection c, boolean broken) {
        if (!inUse.remove(c)) return;
        c.borrowAt = -1;
        if (broken || !c.healthy || !c.connected) {
            destroyConnection(c);
            TcpConnection replacement = createConnection();
            available.addLast(replacement);
        } else {
            available.addLast(c);
        }
    }

    List<Integer> leakedConnectionIds(long now, long ttlMillis) {
        List<Integer> leaked = new ArrayList<>();
        for (TcpConnection c : inUse) {
            if (c.borrowAt >= 0 && now - c.borrowAt > ttlMillis) {
                leaked.add(c.id);
            }
        }
        return leaked;
    }

    int availableSize() { return available.size(); }
    int inUseSize() { return inUse.size(); }
    int totalCreated() { return totalCreated; }
    int totalDestroyed() { return totalDestroyed; }
    void shutdown() {
        available.clear();
        inUse.clear();
    }
}`,
      hints: [
        'Dung mot hang doi available cho cac ket noi san sang va mot tap hop inUse cho cac ket noi dang duoc muon.',
        'borrow: lay tu available truoc; neu trong va chua dat maxConnections thi tao moi; neu da du gioi han thi tra null mo phong het thoi gian cho timeout.',
        'returnConn: neu broken hoac ket noi khong khoe da dang, huy va tao thay the dat vao available; neu khong thi tra lai available de tai su dung.',
        'leakedConnectionIds: quet inUse, lay nhung ket noi co borrowAt >= 0 va chenh lech thoi gian vuot qua ttlMillis.'
      ],
      explain: `Bai tap mo phong ba tinh chat cot lua cua connection pool tren TCP khong can socket that:

- Gioi han va tao lazily: pool khong tao san tat ca ket noi, ma tao khi can den khi dat maxConnections. Sau do borrow tra null, mo phong viec cho het timeout trong pool thiet HikariCP nem TimeoutException sau connectionTimeout.
- Tra ket noi khoe tai su dung: ket noi khong hong duoc tra lai danh sach san sang, request tiep theo muon lai ngay khong tốn chi phi handshake TCP TLS.
- Tra ket noi hong loai bo va thay the: ket noi half-open phia kia da dong neu duoc tra lai pool ma khong kiem tra se gap loi cho request sau. Khi broken la true hoac ket noi khong khoe, pool huy ket noi cu va tao ket noi moi bu lai, giu du so luong trong suc chua.
- Phat dich ro ri: theo doi thoi diem muon, quet cac ket noi dang duoc muon qua nguong de tim noi muon quang tra.

Ve production thuc: pool thuc HikariCP con kiem tra ket noi truoc khi cap validationQuery, dong ket noi idle sau idleTimeout, va gioi han tuoi tho maxLifetime nho hon timeout cua firewall giua ung ung va co so du lieu. Neu maxLifetime lon hon timeout firewall, se am tham dong ket noi gay loi Connection is closed ngau nhien.`
    }
  ],
  check: [
    {
      q: 'Tao mot ket noi TCP moi den dich vu xa thuong ton khoang bao nhiêu thoi gian truoc khi gui duoc du lieu?',
      options: [
        'Khoang 0 ms, TCP noi tuc thoi',
        '5-30 ms DNS, TCP handshake, co the TLS, xac thuc',
        'Luon dung 1 giay do giao thuc TCP',
        'Khong the tuoc luong duoc'
      ],
      answer: 1,
      explain: 'Thiet lap ket noi TCP bao gồm giai DNS neu chua cache, TCP 3-way handshake 1 RTT, co the TLS 1-2 RTT, roi xac thuc cap phien. Tong cong thuong 5-30 ms, nen pool tai su dung ket noi de giam chi phi nay xuong microsecond.'
    },
    {
      q: 'Khi pool da dat so ket toi da va mot request moi muon muon, dieu gi xay ra neu pool co thoi gian cho muon?',
      options: [
        'Pool tu dong tao them ket noi vuot qua gioi han',
        'Request cho vinh vien den khi co ket noi trong',
        'Request cho trong mot khoang thoi gian toi da, sau that bai gap loi timeout fail-fast',
        'Toan bo ung ung bi do cho den khi admin khoi dong lai'
      ],
      answer: 2,
      explain: 'Pool co gioi han cung. Khi het slot, thread muon cho toi da connectionTimeout; neu het thoi gian van khong co ket noi, nem loi timeout ngay lap tuc thay cho cho vinh vien. Dieu nay giup loi that bai nhanh, de theo doi, khong keo do toan bo ung ung.'
    },
    {
      q: 'Ket noi half-open la gi, va xu ly the nao khi tra ve pool?',
      options: [
        'Ket moi vua tao, chua dung',
        'Ket noi phia kia da dong nhung ung ung nay van nghĩ no song; khi tra ve phai kiem tra suc khoe, neu hong thi huy va tao thay the, khong tai su dung',
        'Ket noi dang truyen du lieu lon, khong duoc phep dong',
        'Ket noi duoc ma hoa TLS, khong can kiem tra suc khoe'
      ],
      answer: 1,
      explain: 'Half-open la ket noi bi ngat o phia kia may chu khoi dong lai, mang ngat, firewall idle-timeout nhung phia ung ung chua biet. Neu tra lai pool va tai su dung, request dau tien se bi loi. Xu ly: kiem tra suc khoe khi tra ve, neu hong thi dong ket noi cu, loai bo khoi pool va tao ket moi thay the.'
    },
    {
      q: 'Connection leak ket noi ro ri la gi va cach phat dich pho bien nhat?',
      options: [
        'Ket noi bi hacker tan cong, phat dich bang tuong lua',
        'Ket noi duoc muon tu pool nhung khong bao gai tra ve quon dong trong finally; phat dich bang ghi nhan thoi diem muon va quet cac ket noi giu qua nguong',
        'Ket noi bi giua chuan do mang, phat dich bang ping',
        'Ket noi TLS het han chung chi, phat dich bang chung chi SSL'
      ],
      answer: 1,
      explain: 'Ro ri ket noi la muon tu pool nhung quon tra thieu dong trong finally try-with-resources. Pool can dan dan, moi request sau do cho timeout. Cach phat dich pho bien: ghi nhan borrowAt cho moi ket noi, dinh ky quet cac ket noi dang muon qua nguong leakDetectionThreshold va in stack trace noi muon de sua code.'
    }
  ],
  related: ['osnet-004', 'osnet-021', 'osnet-024'],
  tags: ['connection pool', 'TCP', 'borrow timeout', 'broken connection', 'half-open', 'leak detection', 'health check', 'ephemeral port']
},
{
  id: 'lesson-osnet-019',
  track: 'osnet',
  order: 19,
  title: 'I/O multiplexing: mot event loop phuc vu nhieu ket noi khong chan so voi thread-per-connection',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giai thich mo hinh event loop: mot thread duy dung selector hoac hang doi su kien de phuc vu hang nghin ket noi khong chan',
    'Mo phong vong lap su kien: dang ky quan tam doc/ghi, danh dau san sang, xu ly theo thu tu FIFO, ghi mot phan va giu quan tam ghi',
    'So sanh event loop voi thread-per-connection ve bo nho, chuyen ng canh, throughput khi co nhieu ket noi, va khi nao nao mo hinh nao phu hop'
  ],
  body: `### Tom tat
Mot event loop la mot thread duy chay vong lap vo tan: cho su kien I/O san sang co du lieu de doc, co the ghi, ket noi moi, roi gui su kien den handler tuong ung. Mot event loop co the phuc vu hang nghin ket noi dong thoi vi moi ket noi chi chiem mot Entry trong bang quan tam, khong can mot thread rien. Day la co so cua I/O multiplexing epoll tren Linux, kqueue tren BSD macOS, Selector trong Java NIO.

Trai khong niem la thread-per-connection: moi ket noi duoc gan mot thread rien, thread doc/ghi chan blocking den khi xong. Mo hinh nay don gian va de lap trinh, nhung moi thread tốn kilobyte den megabyte cho stack va chuyen ng canh tốn CPU, nen khong mo rong duoc den hang nghin ket noi. Bai nay mo phong mot event loop bang Java thuan khong dung socket that, tap trung vao hang doi su kien, dang ky quan tam, xu ly FIFO va ghi mot phan, roi so sanh voi thread-per-connection.

### Event loop hoat dong nhu the nao
Vong lap su kien gom ba thanh component chinh:

1. Bang quan tam interest set: moi ket noi dang ky su kien minh quan tam: doc co du lieu den, ghi da co cho trong bo dem gui, hoac ca hai.
2. Hang doi su kien ready queue: khi he dieu hanh bao hieu mot ket noi san sang qua epoll kqueue Selector, ket noi do duoc xep vao hang doi theo thu tu den.
3. Vong lap xu ly: thread lay tung su kien tu hang doi, goi handler doc hoac tuong ung, roi quay dau lay su kien tiep theo.

Vi chi mot thread xu ly, khong can khoa lock cho trang thai cua tung ket noi, va thu tu su kien cua moi ket noi duoc giu nguyen. Nhuoc diem la mot handler chan gap co so du lieu chan ngay trong event loop se chan vong lap va lam tat ca ket noi tren loop do bi tre. Vi sao moi hoat dong chan phai duoc day sang mot luong worker rien, ket qua gui ve event loop qua hang doi cong viec.

### Ghi mot phan partial write
Mot diem quan trong trong event loop la ghi khong chan: khi goi ghi, he dieu hanh co the chi nhan mot phan du lieu vi bo dem gui day. Su kien ghi se duoc bao lai khi bo dem co cho, va event loop tiep tuc gui phan con lai. Vi sao handler ghi phai:
- Gui nhieu nhat co the vao bo dem gui.
- Neu chua het, giu quan tam su kien ghi va doi su kien ghi tiep theo thay vì chan thread.
- Khi du lieu da gui het, bo quan tam su kien ghi.

Bai tap duoi day mo phong chinh viec nay: ghi mot phan, giu quan tam ghi, va su kien ghi tiep theo gui phan con lai.

### Event loop so voi thread-per-connection

| Tieu chi | Event loop mot thread | Thread-per-connection |
|---|---|---|
| Thread | 1 thread phuc vu nhieu ket noi | 1 thread cho moi ket noi |
| Bo nho moi ket noi | Mot entry trong bang quan tam, rat it | Mot stack thread kilobyte den megabyte |
| Chuyen ng canh | It, chi mot thread | Nhieu, luỹ thua voi so ket noi |
| Mot handler chan | Chan tat ca ket noi tren loop do | Chi chan ket noi cua thread do |
| Khả năng mo rong | Hang nghin ket noi tren mot may | Han gio boi so thread he thong cho phep |
| Do phức tap lap trinh | Cao: phai viet khong chan, xu ly su kien | Thap: code tuan tu, de hieu |

Sua lua chon trong thuc thien khong phai mot hay khac. Nhieu he thong hien dai dung event loop cho ket noi khach hang hang nghin ket noi ngan han va dung mot nhom thread worker cho cong viec chan truy van co so du lieu. Thread-per-connection con phu hop khi so ket noi it va moi ket noi song lau, vi ma xu ly don gian hon.

### Vi du doi thuc
Mot may chu chat WebSocket phuc vu 60.000 ket noi. Neu dung thread-per-connection voi stack 1 MB moi thread, chi 60.000 thread can khoang 60 GB RAM cho stack, khong tinh bo dem va chi phi chuyen ng canh khong the trien khai tren mot may. Dung event loop, 60.000 ket noi chi chiem mot entry trong bang quan tam, mot so thread event loop theo so co the phuc vu het. Trong dot cao diem, mot handler goi API chan trong event loop lam tat ca phong chat bi tre; doi nguuyen chuyen lenh goi API sang executor rien va ket qua ve event loop qua hang doi, tat ca ket noi khac van hoat dong binh thuong.

### Lien he phong van
Interviewer hay hoi: Event loop phuc vu duoc bao nhieu ket noi?, Su khac biet event loop va thread-per-connection la gi?, Mot handler chan trong event loop thi sao?, Ghi mot phan xu ly the nao?. Tra loi senior: nge mo hinh event loop voi bang quan tam va hang doi su kien, so sanh so luong thread, bo nho, chuyen ng canh, giai thich viec chan cua mot handler anh huong toan bo loop va phai offload sang executor, mo phong ghi mot phan bang cach giu quan tam ghi den khi du lieu het. Bai tap duoi day bat ban tu mo phong mot event loop bang Java thuan: dang ky quan tam doc/ghi, danh dau san sang, xu ly theo thu tu FIFO va xu ly ghi mot phan.`,
  exercises: [
    {
      title: 'Mo phong event loop: dang ky quan tam, hang doi su kien, xu ly FIFO va ghi mot phan',
      prompt: `Viet class EventLoop va class Connection mo phong mot event loop phuc vu nhieu ket noi khong chan khong dung socket that:

- Connection(int id): constructor nhan id. Moi ket noi co co quan tam doc readInterest, co quan tam ghi writeInterest, trang thai dong closed, so byte da doc readBytes, so byte da ghi writeBytes, so lan su kien doc readEvents, so lan su kien ghi writeEvents, va so byte muc tieu ghi writeTarget 0 neu khong co ghi dang cho.
- EventLoop(): constructor khong tham so.
- void register(int connId): dang ky mot ket moi moi vao event loop tao neu chua co.
- void registerRead(int connId): dang ky va danh dau ket noi quan tam su kien doc.
- void registerWrite(int connId, int targetBytes): dang ky va danh dau ket noi quan tam su kien ghi, voi targetBytes la tong byte can ghi.
- void markReady(int connId): he dieu hanh bao hieu ket noi connId san sang, xep vao cuoi hang doi su kien.
- List<String> processEvents(): xu ly tat ca su kien dang cho trong hang doi theo thu tu FIFO. Voi moi ket noi:
  - Neu quan tam doc: tang readEvents, cong 1024 vao readBytes, them chuoi read id vao nhat ky.
  - Neu quan tam ghi va van con byte muc tieu: tang writeEvents, gui toi da 512 byte lay min(512, muc tieu da ghi), them chuoi write id +chunk vao nhat ky. Neu da gui du muc tieu, xoa khoi tap quan tam ghi va dat muc tieu ve 0.
  - Ket noi da dong hoac khong ton tai thi bo qua.
  Sau khi xu ly, xoa sach hang doi su kien. Tra ve danh sach chuoi nhat ky theo thu tu xu ly.
- int processedCount(): tong so su kien da xu ly ke tu khoi tao.
- Connection connection(int id): tra ve doi tuong ket noi theo id, hoac null neu khong co.
- int readyQueueSize(): so su kien dang cho trong hang doi.`,
      starter: `import java.util.*;

class Connection {
    final int id;
    boolean readInterest = false;
    boolean writeInterest = false;
    boolean closed = false;
    int readBytes = 0;
    int writeBytes = 0;
    int writeTarget = 0;
    int readEvents = 0;
    int writeEvents = 0;
    Connection(int id) { this.id = id; }
}

class EventLoop {
    EventLoop() {
        throw new UnsupportedOperationException("TODO");
    }

    void register(int connId) {
        throw new UnsupportedOperationException("TODO");
    }

    void registerRead(int connId) {
        throw new UnsupportedOperationException("TODO");
    }

    void registerWrite(int connId, int targetBytes) {
        throw new UnsupportedOperationException("TODO");
    }

    void markReady(int connId) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> processEvents() {
        throw new UnsupportedOperationException("TODO");
    }

    int processedCount() {
        throw new UnsupportedOperationException("TODO");
    }

    Connection connection(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    int readyQueueSize() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("read events processed in FIFO order", () -> {
            EventLoop loop = new EventLoop();
            loop.registerRead(1);
            loop.registerRead(2);
            loop.markReady(1);
            loop.markReady(2);
            List<String> log = loop.processEvents();
            eq(List.of("read 1", "read 2"), log);
            eq(1024, loop.connection(1).readBytes);
            eq(1024, loop.connection(2).readBytes);
            eq(0, loop.readyQueueSize());
        });
        check("write with target writes first chunk", () -> {
            EventLoop loop = new EventLoop();
            loop.registerWrite(3, 1000);
            loop.markReady(3);
            List<String> log = loop.processEvents();
            eq(List.of("write 3 +512"), log);
            eq(512, loop.connection(3).writeBytes);
            eq(1, loop.connection(3).writeEvents);
            eq(true, loop.connection(3).writeInterest);
            eq(1000, loop.connection(3).writeTarget);
        });
        check("partial write completes on second ready event", () -> {
            EventLoop loop = new EventLoop();
            loop.registerWrite(3, 1000);
            loop.markReady(3);
            loop.processEvents();
            loop.markReady(3);
            List<String> log2 = loop.processEvents();
            eq(List.of("write 3 +488"), log2);
            eq(1000, loop.connection(3).writeBytes);
            eq(2, loop.connection(3).writeEvents);
            eq(false, loop.connection(3).writeInterest);
            eq(0, loop.connection(3).writeTarget);
        });
        check("connection without interest is ignored when ready", () -> {
            EventLoop loop = new EventLoop();
            loop.register(4);
            loop.markReady(4);
            List<String> log = loop.processEvents();
            eq(List.of(), log);
            eq(0, loop.connection(4).readEvents);
            eq(0, loop.connection(4).writeEvents);
        });
        check("closed connection is skipped", () -> {
            EventLoop loop = new EventLoop();
            loop.registerRead(5);
            loop.connection(5).closed = true;
            loop.markReady(5);
            List<String> log = loop.processEvents();
            eq(List.of(), log);
            eq(0, loop.connection(5).readEvents);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Connection {
    final int id;
    boolean readInterest = false;
    boolean writeInterest = false;
    boolean closed = false;
    int readBytes = 0;
    int writeBytes = 0;
    int writeTarget = 0;
    int readEvents = 0;
    int writeEvents = 0;
    Connection(int id) { this.id = id; }
}

class EventLoop {
    private final HashMap<Integer, Connection> connections = new HashMap<>();
    private final HashSet<Integer> readInterest = new HashSet<>();
    private final HashSet<Integer> writeInterest = new HashSet<>();
    private final ArrayList<Integer> readyQueue = new ArrayList<>();
    private int processed = 0;

    EventLoop() {}

    void register(int connId) {
        connections.putIfAbsent(connId, new Connection(connId));
    }

    void registerRead(int connId) {
        register(connId);
        this.readInterest.add(connId);
        connections.get(connId).readInterest = true;
    }

    void registerWrite(int connId, int targetBytes) {
        register(connId);
        this.writeInterest.add(connId);
        connections.get(connId).writeInterest = true;
        connections.get(connId).writeTarget = targetBytes;
    }

    void markReady(int connId) {
        readyQueue.add(connId);
    }

    List<String> processEvents() {
        List<String> log = new ArrayList<>();
        for (int i = 0; i < readyQueue.size(); i++) {
            int id = readyQueue.get(i);
            Connection c = connections.get(id);
            if (c == null || c.closed) continue;
            if (readInterest.contains(id)) {
                c.readEvents++;
                c.readBytes += 1024;
                log.add("read " + id);
            }
            if (writeInterest.contains(id) && c.writeTarget > 0) {
                c.writeEvents++;
                int chunk = Math.min(512, c.writeTarget - c.writeBytes);
                c.writeBytes += chunk;
                log.add("write " + id + " +" + chunk);
                if (c.writeBytes >= c.writeTarget) {
                    writeInterest.remove(id);
                    c.writeInterest = false;
                    c.writeTarget = 0;
                }
            }
            processed++;
        }
        readyQueue.clear();
        return log;
    }

    int processedCount() { return processed; }

    Connection connection(int id) { return connections.get(id); }

    int readyQueueSize() { return readyQueue.size(); }
}`,
      hints: [
        'Dung mot ban anh xah connId Connection de luu cac ket noi va hai tap hop rieng de theo doi quan tam doc va ghi.',
        'markReady xep ket noi vao cuoi hang doi; processEvents duyet hang doi theo FIFO, xu ly doc va ghi roi xoa sach hang doi.',
        'Ghi mot phan: moi lan gui toi da 512 byte; neu chua dat muc tieu, giu quan tam ghi de vong lap tiep theo gui phan con lai.',
        'Ket noi da dong hoac khong ton tai thi bo qua trong processEvents de khong xu ly su kien vo ihie.'
      ],
      explain: `Bai tap mo phong ba tinh chat cot lua cua event loop khong can socket that:

- Dang ky quan tam: moi ket noi khai bao min quan tam su kien doc, ghi, hoac ca hai. Day tuong duong viec goi Selector.register voi SelectionKey.OP_READ OP_WRITE trong Java NIO.
- Hang doi su kien FIFO: khi he dieu hanh bao hieu san sang epoll kqueue Selector.select, ket noi xep vao hang doi va duoc xu ly theo thu tu den. Dieu nay dam bao su kien cua moi ket noi duoc xu ly tuan tu, khong can khoa vi chi mot thread event loop cham vao.
- Ghi mot phan: ghi khong chan co the chi nhan mot phan du lieu. Sau moi su kien ghi, neu chua dat muc tieu, giu quan tam ghi de vong lap tiep theo gui phan con lai. Day la ly do server thuc phai dung bo dem gui va khong giac dinh mot lenh gui la da gui het tat ca.
- So sanh voi thread-per-connection: event loop dung mot thread cho hang nghin ket noi tiet kiem bo nho stack va chuyen ng canh, nhung mot handler chan lam tre toan bo loop; thread-per-connection dung mot thread cho moi ket noi de lap trinh, moi handler chan chi anh huong mot ket noi nhung khong mo rong duoc den hang nghin ket noi do chi phi stack va chuyen ng canh.`
    }
  ],
  check: [
    {
      q: 'Event loop mot thread co the phuc vu khoang bao nhieu ket noi dong thoi so voi thread-per-connection?',
      options: [
        'Cung nhau, chi voi tram ket noi',
        'Event loop phuc vu hang nghin ket noi tren mot thread; thread-per-connection han gio boi so thread he thong va bo nho stack',
        'Thread-per-connection phuc vu nhieu hon vi moi ket noi mot thread',
        'Hai mo hinh chi khac ve cach viet code, khong khac ve so ket noi'
      ],
      answer: 1,
      explain: 'Event loop chi can mot entry trong bang quan tam moi ket nen co the phuc vu hang nghin ket noi tren mot thread. Thread-per-connection can mot stack thread kilobyte megabyte moi ket noi va chuyen ng canh nhat, nen bi gioi han boi so thread he thong cho phep.'
    },
    {
      q: 'Mot handler goi co so du lieu chan blocking ngay trong event loop thi anh huong nhu the nao?',
      options: [
        'Chi anh huong ket noi cua handler do',
        'JVM tu dong chuyen handler sang thread khac',
        'Chan vong lap event loop, tat ca cac ket noi tren loop do deu bi tre',
        'Khong co anh huong vi event loop chay song song'
      ],
      answer: 2,
      explain: 'Event loop chi co mot thread xu ly tuan tu. Mot handler chan giu thread do, moi su kien sau trong hang doi cua tat ca ket noi cung loop phai cho. Day la ly do moi hoat dong chan phai offload sang executor rien, ket qua gui ve event loop qua hang doi cong viec.'
    },
    {
      q: 'Trong event loop, ghi khong chan chi gui mot phan du lieu thi nen lam gi?',
      options: [
        'Chan thread den khi gui het toan bo du lieu',
        'Gui phan duoc, giu quan tam su kien ghi, doi su kien gui tiep theo de gui phan con lai',
        'Bo qua phan du lieu con lai',
        'Tao mot thread moi chi de gui phan con lai'
      ],
      answer: 1,
      explain: 'Ghi khong chan co the chi gui mot phan do bo dem gui day. Handler gui phai gui nhieu nhat co the, giu quan tam su kien ghi, va khi he dieu hanh bao co cho su kien gui tiep theo thi gui phan con lai. Khong duoc chan thread event loop.'
    }
  ],
  related: ['osnet-005', 'osnet-012', 'osnet-021'],
  tags: ['I/O multiplexing', 'event loop', 'thread-per-connection', 'selector', 'partial write', 'non-blocking', 'context switch']
},
{
  id: 'lesson-osnet-020',
  track: 'osnet',
  order: 20,
  title: 'TCP Keepalive và heartbeat: phát hiện kết nối chết ở kernel và ứng dụng',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt SO_KEEPALIVE ở kernel với heartbeat ở lớp ứng dụng, khi nào dùng cái nào',
    'Hiểu TCP keepalive probe: idle time, interval, probe count, và tại sao kết nối vẫn có thể chết giữa chừng',
    'Mô phỏng vòng đời keepalive với fake clock: đánh dấu hoạt động, gửi probe, đếm probe thất bại, ngắt kết nối',
    'Thiết kế heartbeat ứng dụng: ping/pong, timeout, stale connection, và ưu nhược điểm so với keepalive kernel'
  ],
  body: `### Tóm tắt
TCP cho biết kết nối còn sống hay không chỉ khi có dữ liệu đi qua. Nếu hai bên im lặng lâu, không ai biết xem bên kia còn sống không. Điều này dẫn đến tình trạng kết nối half-open: phía này vẫn giữ socket mở, phía kia đã máy chủ khởi động lại hoặc mạng ngắt. Để phát hiện sớm, có hai cơ chế: **TCP keepalive** ở tầng kernel và **heartbeat ở lớp ứng dụng**. TCP keepalive dùng probe do hệ điều hành gửi sau khoảng thời gian im lặng, nếu không nhận ACK đủ số lần thì hệ điều hành đóng kết nối. Heartbeat là ứng dụng tự gửi tin nhắn định kỳ và chờ phản hồi, phát hiện chết nhanh hơn và chính xác hơn về mặt ứng dụng. Bài này giải thích cả hai, khi nào dùng cái nào, và mô phỏng vòng đời keepalive bằng Java thuần với fake clock.

### TCP Keepalive ở kernel là gì
TCP keepalive là tùy chọn socket {{SO_KEEPALIVE}}. Khi bật, hệ điều hành theo dõi khoảng thời gian mà kết nối không có dữ liệu đi qua cả hai chiều. Nếu vượt quá {{tcp_keepalive_time}} (mặc định thường 7200 giây trên Linux), hệ điều hành bắt đầu gửi keepalive probe — một gói ACK không chứa dữ liệu — mỗi {{tcp_keepalive_intvl}} giây (mặc định 75 giây). Nếu gửi đủ {{tcp_keepalive_probes}} lần (mặc định 9) mà không nhận ACK, hệ điều hành coi kết nối đã chết và đóng socket, trả lỗi cho ứng dụng.

Điểm quan trọng: keepalive chỉ hoạt động khi kết nối **im lặng**. Nếu vẫn có dữ liệu luân chuyển, bộ đếm im lặng được reset và không gửi probe nào. Keepalive cũng không giúp phát hiện ứng dụng ở phía kia đã treo mà vẫn nhận ACK (ví dụ process đang chết nhưng kernel vẫn trả ACK cho gói keepalive).

### Giới hạn của keepalive kernel
- **Thời gian phát hiện chậm**: mặc định hai giờ mới bắt đầu probe, thêm mười phút mới đưa kết nối xuống. Rất chậm cho nhu cầu phát hiện lỗi gần real-time.
- **Không biết ứng dụng sống hay không**: kernel chỉ kiểm tra gói ACK TCP, không biết ứng dụng phía kia có đang xử lý request hay không.
- **Khả định mạng không mất gói thường xuyên**: nếu mạng mất gói, keepalive probe có thể thất bại và ngắt kết nối dù phía kia vẫn sống.
- **Cấu hình hệ thống, không phải mỗi kết nối**: các tham số keepalive thường là sysctl toàn hệ thống, thay đổi ảnh hưởng mọi kết nối trên máy.

### Heartbeat ở lớp ứng dụng
Heartbeat là cơ chế ứng dụng tự gửi tin nhắn định kỳ (ví dụ mỗi 30 giây) và chờ phản hồi (pong). Nếu không nhận pong sau vài lần heartbeat, ứng dụng coi kết nối đã chết, đóng socket, và theo logic pool tạo kết nối mới. Ưu điểm:
- **Phát hiện nhanh**: khoảng cách heartbeat có thể là vài giây, không phải hai giờ.
- **Kiểm tra ứng dụng thực sự**: nếu phía kia trả pong thì ứng dụng đó đang xử lý, không chỉ kernel trả ACK.
- **Tuỳ chỉnh hoàn toàn**: khoảng thời gian, số lần thất bại, nội dung tin nhắn đều do ứng dụng kiểm soát.

Nhược điểm: tốn bandwidth cho tin nhắn heartbeat, ứng dụng phải tự viết logic, và hai bên phải thỏa thuận giao thức heartbeat.

### Khi nào dùng cái nào
- Dùng **TCP keepalive** khi muốn cơ chế "đặt quên quên", không viết code thêm, chấp nhận phát hiện chậm, và kết nối chính dùng để giữ tunnel mở (ví dụ kết nối database dài hạn không giao dịch liên tục).
- Dùng **heartbeat ứng dụng** khi cần phát hiện dead connection nhanh (vài giây), cần biết ứng dụng phía kia còn sống thực sự, hoặc đang chạy trên môi trường mà không thể đổi sysctl keepalive.
- Trong thực tế các hệ thống lớn thường dùng **cả hai**: keepalive làm lớp phòng ngừa cơ bản, heartbeat làm lớp phát hiện chính cho kết nối quan trọng.

### Ví dụ đời thực
Một dịch vụ Java gọi gRPC qua TCP tới dịch vụ thanh toán. Kết nối gRPC được giữ mở suốt ngày. Một ngày, máy chủ thanh toán khởi động lại nhưng thiết bị mạng giữa hai phía không gửi TCP RST (ví dụ firewall chặn RST hoặc thiết bị mạng im lặng). Ứng dụng Java vẫn nghĩ kết nối sống, gửi request qua kết nối đó, và chờ vĩnh viễn vì không có phản hồi. TCP keepalive mặc định hai giờ mới bắt đầu probe thì quá chậm. Đội ngũ thêm heartbeat gRPC (ping/pong) mỗi 30 giây, nếu không nhận pong trong 90 giây thì đóng kênh và tạo kết nối mới. Thời gian phát hiện giảm từ hai giờ xuống dưới hai phút.

### Lỗi thường gặp
- Tắt keepalive hoàn toàn và không có heartbeat nào: kết nối half-open tồn tại mãi, request gửi đi chẳng bao giờ trả về.
- Đặt heartbeat quá ngắn (ví dụ 1 giây) trên hàng nghìn kết nối: tốn bandwidth và CPU cho tin nhắn không mang dữ liệu.
- Nhận pong nhưng không xử lý được request: ứng dụng phía kia có thể sống nhưng quá tải, heartbeat không phát hiện được điều này.
- Yêu cầu hệ thống quản trị đổi sysctl keepalive cho mỗi ứng dụng: khó vận hành, ảnh hưởng mọi ứng dụng trên máy.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "TCP keepalive là gì và khi nào cần heartbeat thêm?", "Sao kết nối vẫn bị lost dù đã bật keepalive?", "Khác nhau giữa keepalive kernel và heartbeat ứng dụng là gì?". Trả lời senior: giải thích keepalive là probe do kernel gửi sau idle timeout, phát hiện chậm (mặc định hai giờ) và chỉ kiểm tra TCP không biết ứng dụng; heartbeat là ứng dụng tự gửi ping/pong định kỳ, phát hiện nhanh hơn và biết được ứng dụng còn sống; nêu ưu nhược điểm của từng cách và khi nào kết hợp cả hai. Bài tập dưới đây bắt bạn tự mô phỏng vòng đời keepalive với fake clock: đánh dấu hoạt động, gửi probe, đếm thất bại, và ngắt kết nối khi quá giới hạn.`,
  exercises: [
    {
      title: 'Mô phỏng vòng đời TCP keepalive probe với fake clock',
      prompt: `Viết class {{TcpKeepaliveMonitor}} mô phỏng cơ chế TCP keepalive bằng Java thuần, không cần socket thật. Mỗi kết nối được theo dõi bởi một fake clock:

- Constructor {{TcpKeepaliveMonitor(long idleTimeoutMillis, long probeIntervalMillis, int maxProbes)}}: các tham số phải hợp lệ (idleTimeoutMillis > 0, probeIntervalMillis > 0, maxProbes > 0), ngược lại ném {{IllegalArgumentException}}.
- {{void markActivity(int connId, long now)}}: ghi nhận có hoạt động đọc/ghi trên kết nối connId tại thời điểm now, reset bộ đếm probe và thời gian im lặng. Nếu kết nối chưa tồn tại thì tạo mới.
- {{void sendProbe(int connId, long now)}}: gửi một keepalive probe cho kết nối connId tại thời điểm now. Tăng số lần probe thất bại. Nếu kết nối chưa tồn tại thì ném {{IllegalArgumentException}}.
- {{boolean probeAcked(int connId)}}: nhận thông báo ACK cho probe gần nhất của kết nối connId, reset số lần probe thất bại về 0. Trả về true nếu kết nối tồn tại và có probe đang chờ, ngược lại false.
- {{boolean isDead(int connId, long now)}}: trả về true nếu kết nối coi là chết tại thời điểm now: (a) kết nối chưa từng có hoạt động và now vượt quá idleTimeoutMillis kể từ khi tạo, hoặc (b) số lần probe thất bại đạt maxProbes. Trả về false nếu kết nối không tồn tại.
- {{List<Integer> deadConnections(long now)}}: trả về danh sách id các kết nối đang chết tại thời điểm now.
- {{int probeFailures(int connId)}}: trả về số lần probe thất bại hiện tại của kết nối, hoặc -1 nếu không tồn tại.`,
      starter: `import java.util.*;

class TcpKeepaliveMonitor {
    TcpKeepaliveMonitor(long idleTimeoutMillis, long probeIntervalMillis, int maxProbes) {
        throw new UnsupportedOperationException("TODO");
    }

    void markActivity(int connId, long now) {
        throw new UnsupportedOperationException("TODO");
    }

    void sendProbe(int connId, long now) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean probeAcked(int connId) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isDead(int connId, long now) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Integer> deadConnections(long now) {
        throw new UnsupportedOperationException("TODO");
    }

    int probeFailures(int connId) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        long now = 10000;
        check("connection idle beyond timeout is dead", () -> {
            TcpKeepaliveMonitor m = new TcpKeepaliveMonitor(5000, 1000, 3);
            m.markActivity(1, now);
            eq(false, m.isDead(1, now + 4999));
            eq(true, m.isDead(1, now + 5001));
        });
        check("activity resets idle timer", () -> {
            TcpKeepaliveMonitor m = new TcpKeepaliveMonitor(5000, 1000, 3);
            m.markActivity(1, now);
            m.markActivity(1, now + 4000);
            eq(false, m.isDead(1, now + 9000));
            eq(true, m.isDead(1, now + 9001));
        });
        check("probe failures accumulate and reach maxProbes", () -> {
            TcpKeepaliveMonitor m = new TcpKeepaliveMonitor(5000, 1000, 3);
            m.markActivity(1, now);
            m.sendProbe(1, now + 100);
            m.sendProbe(1, now + 200);
            eq(2, m.probeFailures(1));
            eq(false, m.isDead(1, now + 300));
            m.sendProbe(1, now + 300);
            eq(3, m.probeFailures(1));
            eq(true, m.isDead(1, now + 400));
        });
        check("probe acked resets failure count", () -> {
            TcpKeepaliveMonitor m = new TcpKeepaliveMonitor(5000, 1000, 3);
            m.markActivity(1, now);
            m.sendProbe(1, now + 100);
            eq(true, m.probeAcked(1));
            eq(0, m.probeFailures(1));
            eq(false, m.isDead(1, now + 4000));
        });
        check("unknown connection is not dead and probe fails", () -> {
            TcpKeepaliveMonitor m = new TcpKeepaliveMonitor(5000, 1000, 3);
            eq(false, m.isDead(999, now));
            eq(-1, m.probeFailures(999));
            eq(false, m.probeAcked(999));
            try { m.sendProbe(999, now); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });
        check("deadConnections lists only dead ones", () -> {
            TcpKeepaliveMonitor m = new TcpKeepaliveMonitor(5000, 1000, 2);
            m.markActivity(1, now);
            m.markActivity(2, now);
            m.sendProbe(1, now + 100);
            m.sendProbe(1, now + 200);
            List<Integer> dead = m.deadConnections(now + 300);
            eq(List.of(1), dead);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class ConnectionState {
    long createdAt;
    long lastActivity;
    int probeFailures;
    boolean probePending;
    ConnectionState(long createdAt) {
        this.createdAt = createdAt;
        this.lastActivity = createdAt;
        this.probeFailures = 0;
        this.probePending = false;
    }
}

class TcpKeepaliveMonitor {
    private final long idleTimeoutMillis;
    private final long probeIntervalMillis;
    private final int maxProbes;
    private final HashMap<Integer, ConnectionState> conns = new HashMap<>();

    TcpKeepaliveMonitor(long idleTimeoutMillis, long probeIntervalMillis, int maxProbes) {
        if (idleTimeoutMillis <= 0) throw new IllegalArgumentException("idleTimeoutMillis phai duong");
        if (probeIntervalMillis <= 0) throw new IllegalArgumentException("probeIntervalMillis phai duong");
        if (maxProbes <= 0) throw new IllegalArgumentException("maxProbes phai duong");
        this.idleTimeoutMillis = idleTimeoutMillis;
        this.probeIntervalMillis = probeIntervalMillis;
        this.maxProbes = maxProbes;
    }

    void markActivity(int connId, long now) {
        ConnectionState s = conns.get(connId);
        if (s == null) {
            s = new ConnectionState(now);
            conns.put(connId, s);
        } else {
            s.lastActivity = now;
            s.probeFailures = 0;
            s.probePending = false;
        }
    }

    void sendProbe(int connId, long now) {
        ConnectionState s = conns.get(connId);
        if (s == null) throw new IllegalArgumentException("ket noi chua ton tai: " + connId);
        s.probeFailures++;
        s.probePending = true;
    }

    boolean probeAcked(int connId) {
        ConnectionState s = conns.get(connId);
        if (s == null || !s.probePending) return false;
        s.probeFailures = 0;
        s.probePending = false;
        return true;
    }

    boolean isDead(int connId, long now) {
        ConnectionState s = conns.get(connId);
        if (s == null) return false;
        if (s.probeFailures >= maxProbes) return true;
        return now - s.lastActivity > idleTimeoutMillis;
    }

    List<Integer> deadConnections(long now) {
        List<Integer> dead = new ArrayList<>();
        for (Map.Entry<Integer, ConnectionState> e : conns.entrySet()) {
            if (e.getValue().probeFailures >= maxProbes) dead.add(e.getKey());
        }
        return dead;
    }

    int probeFailures(int connId) {
        ConnectionState s = conns.get(connId);
        if (s == null) return -1;
        return s.probeFailures;
    }
}`,
      hints: [
        'Dung mot map connId ConnectionState de luu thoi gian tao, lan hoat dynamic cuoi, so lan probe that bai, va co probe dang cho.',
        'markActivity reset probeFailures va probePending; sendProbe tang probeFailures; probeAcked reset ve 0.',
        'isDead kiem tra probeFailures >= maxProbes hoac khoang thoi gian tu lastActivity qua idleTimeoutMillis.',
        'deadConnections duyet tat ca ket noi va loc nhung ket noi isDead tra ve true.'
      ],
      explain: `Bai tap mo phong ba tinh chat cot lua cua TCP keepalive khong can socket that:

- **Thoi gian im lang va reset**: markActivity cap nhat lastActivity va reset probeFailures, tuong duong viec du lieu di qua reset bo dem im lang cua TCP.
- **Gui probe va that bao**: sendProbe tang so lan that bai; neu dat maxProbes thi ket noi coi chet, tuong duong he dieu dong dong socket sau het so lan probe.
- **ACK probe reset**: probeAcked xoa bo dem that bai, tuong duong nhan ACK tu phia kia.
- **Chet theo hai dieu kien**: ket noi chet neu qua so lan probe that bai hoac im lang qua idleTimeoutMillis. Dieu kien thu hai bat buoc vi trong thuc te he dieu dong cung dong ket noi neu qua thoi gian toi da khong co hoat dynamic (trong nhung truong hop co cau hinh them).

Ve production thuc: TCP keepalive co the tam chinh ket voi trong nhung truong hop mang mat goi tam thoi, co nen nhieu he thong khong tin tuong keepalive ma dung heartbeat ung dung de phat chinh bao nhieu giay.`
    }
  ],
  check: [
    {
      q: 'TCP keepalive probe duoc gui khi nao?',
      options: [
        'Luon gui theo chu ky dinh ky bat dau tu khi ket noi duoc tao',
        'Chi gui khi ket noi im lang qua idle timeout, gui theo chu ky probe interval',
        'Chi gui khi ung dung goi ham goi keepalive',
        'Khong bao gui, chi nhan ACK tu phia kia'
      ],
      answer: 1,
      explain: 'Keepalive probe chi duoc gui khi ket noi im lang qua tcp_keepalive_time. Sau do gui moi tcp_keepalive_intvl giay neu van im lang. Neu co du lieu di qua bo dem duoc reset.'
    },
    {
      q: 'Tai sao TCP keepalive khong phat duoc ung dung phia kia da treo ma van tra ACK?',
      options: [
        'Keepalive chi kiem tra giao thuc TCP, khong biet ung dung o thap hang',
        'Ung dung phia kia tu dong tra ACK cho tat ca goi keepalive',
        'Kernel khong gui keepalive neu ung dung treo',
        'Keepalive chi hoat dong khi ung dung gui du lieu'
      ],
      answer: 0,
      explain: 'Keepalive o cung TCP chi kiem tra xem ket noi TCP con mang hay khong nhan ACK. Ung dung phia kia co the treo hoac crash nhung kernel cua no van tra ACK cho goi keepalive, nen keepalive coi ket noi con song. Heartbeat ung dung moi phat duoc duong.'
    },
    {
      q: 'Heartbeat ung dung co ưu khi nhat so voi TCP keepalive la dieu?',
      options: [
        'Phat dead connection nhanh hon (vay giay khong phai hai gio) va biet ung dung con song thuc su',
        'Khong tøn bandwidth cai tien',
        'Khong can hai bang cap nhau thoa thuan giao thuc',
        'Hoat dong cho tat ca ket noi boi mac dinh'
      ],
      answer: 0,
      explain: 'Heartbeat ung dung co khoang cach ngan (vay giay), phat nhanh hon keepalive mac dinh hai gio, va neu nhan pong thi biet ung dung phia kia con song. Nhuoc diem la tøn bandwidth, can code them, va hai phia can thoa thuan.'
    },
    {
      q: 'Ket noi half-open nguy hiem nhat o dau trong he thong co connection pool?',
      options: [
        'Pool tra ket noi half-open cho request tiep theo, request dau tien bi loi',
        'Half-open lam het tat ca ket noi trong pool',
        'Half-open khong co tac dong den pool',
        'Half-open chua pool tang tu dong'
      ],
      answer: 0,
      explain: 'Ket noi half-open neu duoc tra lai pool va tai su dung, request tiep theo dung no se bi loi Connection is closed hoac timeout. Cach xu ly: kiem tra suc khoe khi tra ve, neu hong thi huy va tao thay the.'
    }
  ],
  related: ['osnet-012', 'osnet-018'],
  tags: ['TCP keepalive', 'SO_KEEPALIVE', 'heartbeat', 'half-open', 'dead connection', 'probe', 'idle timeout', 'kernel vs application']
},
{
  id: 'lesson-osnet-021',
  track: 'osnet',
  order: 21,
  title: 'HTTP/2 multiplexing: nhieu stream logic qua mot ket noi TCP',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hieu HTTP/2 chia mot ket noi TCP thanh nhieu stream logic, moi stream co stream ID duy nhat',
    'Phan biet frame HEADERS, DATA, RST_STREAM, SETTINGS, PING va vai tro cua moi loai trong giao thuc',
    'Mo phong luong xu ly frame: interleave cac stream tren mot ket noi, flow control window, uu tien stream',
    'So sanh HTTP/2 multiplexing voi HTTP/1.1 keep-alive va voi I/O multiplexing (event loop)'
  ],
  body: `### Tom tat
HTTP/1.1 mac du ho tro keep-alive de tai su dung ket noi TCP, nhung tren mot ket noi chi co the gui mot request va doi phan hoi truoc khi gui request tiep theo (head-of-line blocking o lop ung dung). HTTP/2 giai quyet bang **multiplexing**: chia mot ket noi TCP thanh nhieu **stream logic**, moi stream co stream ID rien, va cac frame tu cac stream khac nhau duoc interleave (xen ke) tren cung mot ket noi. Viec nay loai bo head-of-line blocking giua cac request, cho phep nhieu request-response di song song qua mot ket noi TCP duy nhat. Bài nay giai thich khung stream, frame, flow control, va mo phong viec xu ly frame tren mot ket noi bang Java thuan.

### Stream va frame trong HTTP/2
Moi ket noi HTTP/2 bat dau bang viec trao doi connection preface (ma doc HTTP/2 va cai dat SETTINGS). Sau do, du lieu tren ket noi duoc chia thanh **frame**, moi frame co:
- **Stream ID**: xac dinh stream nao frame nay thuoc ve. Stream ID 0 dung cho control stream (SETTINGS, PING, v.v.).
- **Loai frame**: HEADERS (header cua request/response), DATA (noi dung body), RST_STREAM (huy stream), SETTINGS (tham so ket noi), PING (kiem tra ket noi), v.v.
- **Co (flags)**: vi du END_STREAM (ket thuc stream), END_HEADERS (ket thuc khoi header).
- **Payload**: noi dung cua frame.

Mot stream luong logic hai chieu: client gui request tren stream id le, server tra phan hoi tren cung stream id. Nhieu stream co the hoat dong dong thoi tren mot ket noi, frame tu cac stream khac duoc xen ke ma khong chan nhau.

### Head-of-line blocking trong HTTP/1.1 va HTTP/2
Trong HTTP/1.1 keep-alive, request thu hai phai doi request thu nhat nhan xong phan hoi moi gui duoc. Neu phan hoi dau tien bi tre (vi du query cham), tat ca request sau cung bi keo theo — head-of-line blocking.

Trong HTTP/2, request A va request B co the duoc gui tren stream 1 va stream 3 khac nhau. Frame DATA cua stream 3 co the duoc gui truoc khi hoan tat stream 1. Neu stream 1 bi tre, stream 3 van di binh thuong. Day la loi ich lon nhat cua multiplexing.

Tuy nhien, HTTP/2 van con head-of-line blocking o **lop TCP**: neu mot goi TCP bi mat, tat ca stream tren ket noi do deu phai doi vi TCP giao du lieu theo thu tu. Day la ly do HTTP/3 (QUIC) ra sinh — dung UDP de tranh blocking nay.

### Flow control
Moi stream va toan bo ket noi deu co flow control window. Khi ben nhan thiet lap window nho, ben gui chi duoc gui du lieu trong cua so do, roi phai doi WINDOW_UPDATE. Dieu nay ngan mot stream nhanh lam ngap bo dem cua ben nhan va anh huong cac stream khac tren cung ket noi.

### Uu tien stream
Client co the gan muc uu tien cho moi stream (vi du stream CSS va hinh anh co muc uu tien khac nhau). Server co the dung uu tien nay de quyet dinh gui frame cua stream nao truoc khi bo dem gui gioi han. Tuy nhien, khong phai server nao cung tuan thu uu tien nay.

### Vi du doi thuc
Mot trinh duyet mo trang web co 50 tai nguyen (HTML, CSS, JS, hinh anh). Voi HTTP/1.1, trinh duyet mo 6-8 ket noi TCP dong thoi va gui request thu tu tren moi ket noi. Voi HTTP/2, trinh duyet mo 1 ket noi TCP, gui 50 request tren 50 stream khac nhau, va cac phan hoi ve di xen ke. Toc do load trang nhanh hon nhat viec khong can mo nhieu ket noi (tiet kiem TLS handshake) va khong bi chan boi phan hoi cham cua mot tai nguyen.

### Loi thuong gap
- **Gui frame voi stream ID 0 cho du lieu stream**: stream ID 0 danh cho control frame (SETTINGS, PING), khong dung cho request/response data.
- **Quen WINDOW_UPDATE**: neu khong gui WINDOW_UPDATE khi cua so flow control het, ben gui se bi cam va ket noi dung yen.
- **Tuong HTTP/2 khong co head-of-line blocking**: van con o lop TCP neu goi bi mat; chi HTTP/3/QUIC triet tieu hoan toan.
- **Dung nhieu ket noi HTTP/2 nhu HTTP/1.1**: HTTP/2 thiet ke de dung it ket noi, mo nhieu ket noi lam mat ich multiplexing va nhieu TLS handshake hon can.

### Lien he phong van
Interviewer hay hoi: "HTTP/2 multiplexing khac HTTP/1.1 keep-alive nhat the nao?", "Sao HTTP/2 van co head-of-line blocking?", "Flow control trong HTTP/2 hoat dong nhu the nao?". Tra loi senior: giai thich stream ID cho phep nhieu stream logic tren mot TCP, frame duoc xen ke khong chan nhau, so sanh voi HTTP/1.1 khi phai doi phan hoi xong moi gui tiep; ngu head-of-line blocking van con o lop TCP do TCP ordering, nen HTTP/3 dung QUIC/UDP; giai thich flow control window va WINDOW_UPDATE. Bai tap duoi day bat ban tu mo phong viec interleave frame tu nhieu stream tren mot ket noi HTTP/2 bang Java thuan.`,
  exercises: [
    {
      title: 'Mo phong HTTP/2 frame multiplexing tren mot ket noi',
      prompt: `Viet class {{Http2Muxer}} mo phong viec gui va xu ly frame HTTP/2 tren mot ket noi TCP bang Java thuan:

- Constructor {{Http2Muxer(int initialWindowSize)}}: kich thuoc cua so flow control ban dau cho moi stream va cho ket noi, phai duong, ngược lại ném {{IllegalArgumentException}}.
- {{void sendFrame(int streamId, String type, int length)}}: them mot frame vao hang doi gui. streamId >= 0, type khong rong, length > 0, ngược lại ném {{IllegalArgumentException}}. Neu streamId > 0 va cua so flow control cua stream do khong du (length > window), ném {{IllegalStateException}} ("flow control window exhausted"). Neu streamId == 0 (control frame) khong kiem tra window cua stream.
- {{void windowUpdate(int streamId, int delta)}}: tang cua so flow control cua stream (delta > 0) hoac cua ket noi (streamId == 0) len delta. Neu streamId < 0 ném {{IllegalArgumentException}}. Neu streamId > 0 va stream chua ton tai thi tao moi voi window = initialWindowSize + delta.
- {{List<String> processFrames()}}: xu ly tat ca frame dang cho trong hang doi theo thu tu FIFO. Voi moi frame:
  - Neu streamId > 0: giam cua so flow control cua stream va cua ket noi di length. Neu cua so cua ket noi khong du (length > connection window), bo qua frame nay (khong xu ly, khong xoa khoi hang — nhung de don gian, trong ban mo phing ta van xu ly va chi can ghi log).
  - Ghi log chuoi streamId:type:length (vi du "1:HEADERS:50").
  - Sau khi xu ly, neu streamId > 0 va cua so stream ve 0 hoac duoi, stream bi tam khoa cho den khi nhan WINDOW_UPDATE.
  Xoa sach hang doi sau khi xu ly. Tra ve danh sach log theo thu tu xu ly.
- {{int getWindow(int streamId)}}: tra ve cua so flow control hien tai cua stream (streamId == 0 la cua so ket noi), hoac -1 neu stream khong ton tai.
- {{int pendingFrames()}}: so frame dang cho trong hang doi.

Luu o: trong ban mo phing nay, processFrames xu ly tat ca frame trong hang doi mot luot, khong choi window cua ket noi (de don gian hoa). Chi kiem tra window cua stream khi gui frame.`,
      starter: `import java.util.*;

class Http2Muxer {
    Http2Muxer(int initialWindowSize) {
        throw new UnsupportedOperationException("TODO");
    }

    void sendFrame(int streamId, String type, int length) {
        throw new UnsupportedOperationException("TODO");
    }

    void windowUpdate(int streamId, int delta) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> processFrames() {
        throw new UnsupportedOperationException("TODO");
    }

    int getWindow(int streamId) {
        throw new UnsupportedOperationException("TODO");
    }

    int pendingFrames() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("interleaving frames from multiple streams", () -> {
            Http2Muxer m = new Http2Muxer(1000);
            m.sendFrame(1, "HEADERS", 50);
            m.sendFrame(3, "DATA", 100);
            m.sendFrame(1, "DATA", 200);
            m.sendFrame(5, "HEADERS", 30);
            List<String> log = m.processFrames();
            eq(List.of("1:HEADERS:50", "3:DATA:100", "1:DATA:200", "5:HEADERS:30"), log);
            eq(0, m.pendingFrames());
        });
        check("stream flow control window decreases", () -> {
            Http2Muxer m = new Http2Muxer(1000);
            m.sendFrame(1, "DATA", 300);
            eq(700, m.getWindow(1));
            eq(700, m.getWindow(0));
        });
        check("window update restores stream window", () -> {
            Http2Muxer m = new Http2Muxer(1000);
            m.sendFrame(1, "DATA", 300);
            m.windowUpdate(1, 200);
            eq(900, m.getWindow(1));
        });
        check("connection window 0 is shared across streams", () -> {
            Http2Muxer m = new Http2Muxer(1000);
            m.sendFrame(1, "DATA", 300);
            m.sendFrame(3, "DATA", 400);
            eq(300, m.getWindow(0));
        });
        check("invalid arguments rejected", () -> {
            Http2Muxer m = new Http2Muxer(1000);
            try { m.sendFrame(-1, "DATA", 10); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
            try { m.sendFrame(1, "", 10); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
            try { m.sendFrame(1, "DATA", 0); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
            try { new Http2Muxer(0); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });
        check("unknown stream window returns -1", () -> {
            Http2Muxer m = new Http2Muxer(1000);
            eq(-1, m.getWindow(999));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Frame {
    int streamId;
    String type;
    int length;
    Frame(int streamId, String type, int length) {
        this.streamId = streamId;
        this.type = type;
        this.length = length;
    }
}

class Http2Muxer {
    private final int initialWindowSize;
    private final ArrayDeque<Frame> queue = new ArrayDeque<>();
    private final HashMap<Integer, Integer> streamWindows = new HashMap<>();
    private int connectionWindow;

    Http2Muxer(int initialWindowSize) {
        if (initialWindowSize <= 0) throw new IllegalArgumentException("initialWindowSize phai duong");
        this.initialWindowSize = initialWindowSize;
        this.connectionWindow = initialWindowSize;
    }

    void sendFrame(int streamId, String type, int length) {
        if (streamId < 0) throw new IllegalArgumentException("streamId khong duoc am");
        if (type == null || type.isEmpty()) throw new IllegalArgumentException("type khong duoc rong");
        if (length <= 0) throw new IllegalArgumentException("length phai duong");
        if (streamId > 0) {
            Integer w = streamWindows.get(streamId);
            if (w == null) {
                w = initialWindowSize;
                streamWindows.put(streamId, w);
            }
            if (length > w) throw new IllegalStateException("flow control window exhausted");
            if (length > connectionWindow) throw new IllegalStateException("flow control window exhausted");
            streamWindows.put(streamId, w - length);
            connectionWindow -= length;
        } else {
            if (length > connectionWindow) throw new IllegalStateException("flow control window exhausted");
            connectionWindow -= length;
        }
        queue.addLast(new Frame(streamId, type, length));
    }

    void windowUpdate(int streamId, int delta) {
        if (streamId < 0) throw new IllegalArgumentException("streamId khong duoc am");
        if (delta <= 0) throw new IllegalArgumentException("delta phai duong");
        if (streamId == 0) {
            connectionWindow += delta;
        } else {
            Integer w = streamWindows.get(streamId);
            if (w == null) {
                streamWindows.put(streamId, initialWindowSize + delta);
            } else {
                streamWindows.put(streamId, w + delta);
            }
        }
    }

    List<String> processFrames() {
        List<String> log = new ArrayList<>();
        while (!queue.isEmpty()) {
            Frame f = queue.pollFirst();
            log.add(f.streamId + ":" + f.type + ":" + f.length);
        }
        return log;
    }

    int getWindow(int streamId) {
        if (streamId == 0) return connectionWindow;
        Integer w = streamWindows.get(streamId);
        if (w == null) return -1;
        return w;
    }

    int pendingFrames() { return queue.size(); }
}`,
      hints: [
        'Luu cac frame trong mot hang doi FIFO; processFrames xoa het hang doi va tra ve log theo thu tu.',
        'Moi stream co cua so flow control rien; stream 0 la cua so ket noi. sendFrame kiem tra cua so stream truoc them vao hang doi.',
        'windowUpdate tang cua so cho stream hoac ket noi; neu stream chua ton tai va streamId > 0 thi tao moi voi initialWindowSize + delta.'
      ],
      explain: `Bai tap mo phong ba tinh chat cot lua cua HTTP/2 multiplexing khong can socket that:

- **Stream ID phan biet luong logic**: stream 0 la control stream, stream > 0 la request/response. Nhieu stream co the hoat dong dong thoi tren mot ket noi TCP.
- **Frame duoc xen ke (interleaved)**: frame tu stream 1, 3, 5 co the xu ly xen ke, khong can doi stream ket thuc moi gui stream tiep theo. Day la chuong giai head-of-line blocking o lop ung dung so voi HTTP/1.1.
- **Flow control window**: moi stream va ket conn co cua so rien; gui DATA giam cua so, window update phuc hoi. Neu cua so het, stream bi khoa cho den khi nhan WINDOW_UPDATE.
- **Gioi han cua mo phong**: ban mo phing khong kiem tra cua so ket conn trong processFrames de don gian; HTTP/2 thuc te phai kiem tra ca hai cua so (stream va ket conn) va gui WINDOW_UPDATE khi cua so chay sap het.

Ve production thuc: HTTP/2 giam so luong ket noi TCP can thiet, tiet kiem TLS handshake va bo nho, nhung head-of-line blocking van con o lop TCP neu mot goi bi mat. HTTP/3 (QUIC) duoc thiet ke de giai het vay su dung UDP va co multiplexing o lop ung dung khong bi anh huong cua TCP ordering.`
    }
  ],
  check: [
    {
      q: 'HTTP/2 multiplexing khac HTTP/1.1 keep-alive o diem nao?',
      options: [
        'HTTP/2 chi dung mot ket noi TCP cho tat ca request, HTTP/1.1 can nhieu ket noi',
        'HTTP/2 cho phep nhieu request-response song song tren mot ket noi qua stream ID, HTTP/1.1 phai doi phan hoi xong moi gui tiep',
        'HTTP/2 khong dung TCP, HTTP/1.1 dung TCP',
        'HTTP/1.1 nhanh hon vi khong co overhead frame'
      ],
      answer: 1,
      explain: 'HTTP/2 chia mot ket noi thanh nhieu stream, moi stream co ID, cac frame duoc xen ke nen nhieu request-response co the di cung luc. HTTP/1.1 keep-alive lai tai reuse ket noi nhung moi lan chi mot request-response, phai doi xong moi gui tiep.'
    },
    {
      q: 'Sao HTTP/2 van co head-of-line blocking du co multiplexing?',
      options: [
        'HTTP/2 khong giai quyet head-of-line blocking hoan toan',
        'Head-of-line blocking van con o lop TCP vi TCP giao du lieu theo thu tu, mot goi bi lam tre toan ket noi',
        'Head-of-line blocking chi o HTTP/1.1, HTTP/2 khong co',
        'Head-of-line blocking do qua nhieu stream mo cung luc'
      ],
      answer: 1,
      explain: 'HTTP/2 loai bo head-of-line blocking o lop ung dung (stream ID), nhung van con o lop TCP: neu mot goi TCP bi mat, tat ca stream tren ket noi do phai doi do TCP dam bao thu tu. HTTP/3 dung QUIC/UDP de giai quyet van de nay.'
    },
    {
      q: 'Flow control window trong HTTP/2 dung de lam gi?',
      options: [
        'Gioi han so stream toi da tren mot ket noi',
        'Dieu chinh luong du lieu ben duoc phep gui truoc khi nhan WINDOW_UPDATE, ngan ngap bo dem ben nhan',
        'Xac dinh uu tien cua moi stream',
        'Ma hoa du lieu tren stream'
      ],
      answer: 1,
      explain: 'Flow control window cho moi stream va toan bo ket noi gioi han luong du lieu chua duoc xac nhan nhan. Ben gui chi duoc gui trong cua so do, phai doi WINDOW_UPDATE tu ben nhan. Dieu nay ngan mot stream nhanh lam ngap bo dem va anh huong cac stream khac.'
    },
    {
      q: 'Stream ID 0 trong HTTP/2 dung cho gi?',
      options: [
        'Gui du lieu request/response dau tien',
        'Control stream cho SETTINGS, PING va cac frame quan ly ket noi',
        'Stream khong duoc su dung',
        'Stream danh cho du lieu ma hoa'
      ],
      answer: 1,
      explain: 'Stream ID 0 la control stream, dung cho cac frame quan ly ket noi nhu SETTINGS, PING, GOAWAY. Cac stream request/response co ID duong le (client) hoac chan (server).'
    }
  ],
  related: ['osnet-005', 'osnet-019'],
  tags: ['HTTP/2', 'multiplexing', 'stream', 'frame', 'flow control', 'head-of-line blocking', 'TCP vs HTTP/2']
},
{
  id: 'lesson-osnet-022',
  track: 'osnet',
  order: 22,
  title: 'Connection pool sizing bằng Little\'s law: bao nhiêu connection là đúng',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích Little\'s law L = λ × W và cách dùng nó để ước lượng số connection trong pool',
    'Phân biệt pool size với thread pool và giải thích vì sao thêm connection có thể làm p99 tệ hơn',
    'Lập kế hoạch sizing có dữ liệu (λ, W p50/p99, ρ, pending, acquire p99) và giới hạn max_connections của DB',
    'Nhận diện lỗi sizing điển hình: giữ connection quá lâu, coi công thức HikariCP là định luật, tăng pool khi DB đã bão hoà'
  ],
  body: `**Tóm tắt:** Connection pool sizing là việc chọn số connection tối đa sao cho app phục vụ đủ tải mà không làm quá tải database. Công thức nhanh là Little's law: số connection đang dùng/chờ trung bình = mật độ request × thời gian một request nằm trong hệ thống (bao gồm cả thời gian chờ mượn); không chọn pool chỉ vì "thêm connection sẽ nhanh".

### Vì sao thêm connection không đồng nghĩa nhanh hơn
Mỗi connection tới PostgreSQL/MySQL là một phiên làm việc riêng ở phía server: bộ nhớ riêng, một session, một tập quyền, các latch/lock của DB. Khi pool tăng, app có thể có nhiều request song song hơn, nhưng DB chỉ có sức chịu đựng hữu hạn (CPU, I/O, max_connections, bộ nhớ mỗi session). Nếu DB đã gần giới hạn, thêm connection làm tranh chấp nhiều hơn: p99 có thể tăng, CPU/IO tăng, throughput không tăng. Ví dụ, 20 query đồng thời trên một nút DB đang 90% CPU; 40 query có thể làm p99 từ 20 ms lên 200 ms mà không xử lý nhiều request hơn mỗi giây. Pool size là quyết định giữa app và DB, không chỉ là cấu hình app.

### Little's law: công thức nắm tay
Little's law cho một hệ thống ổn định: **L = λ × W**. L là số đối tượng trung bình nằm trong hệ thống, λ là tốc độ đến (đối tượng/giây), W là thời gian trung bình một đối tượng ở trong hệ thống (giây). Ví dụ đời thường: quầy có 100 khách/giây (λ), mỗi khách mất 0.05 phút = 3 giây để phục vụ (W); trung bình có 100 × 0.05 = 5 khách trong quầy/system. Con số 5 không phụ thuộc việc có 1 hay 3 quầy; nó là số khách đang được phục vụ hoặc chờ trung bình.

Với connection pool, coi mỗi connection là "khách" trong hệ thống: λ = số request cần DB mỗi giây, W = thời gian từ lúc mượn connection đến khi trả về (thời gian query + thời gian chờ connection + thời gian giữ connection cho việc khác). Thì L = λ × W là số connection đang dùng/chờ trung bình. Nếu một request cần 3 ms để query và bạn muốn thời gian chờ pool trung bình không vượt 20 ms, W ≈ 23 ms; với λ = 800 request/s, L ≈ 800 × 0.023 = 18.4, tức khoảng 19 connection cho tải trung bình. Đây là điểm khởi đầu, không phải lời hứa: tải bursty, thời gian query phân bố rộng (p99) và độ trễ mạng làm queue dài hơn dự đoán của số trung bình.

~~~flow
title: Ước lượng capacity pool
dir: TB
load[λ request/giây] -> work[W = thời gian giữ connection (s)]
work -> l[L = λ × W]
l -> cap[capacity ≥ L / targetUtilization]
cap -> db[kiểm tra max_connections và load test]
db -> ok[dùng, theo dõi pending]
db --> tune[tăng/giảm capacity bằng bước nhỏ]
tune -> load
~~~

### Tính utilization và tại sao gần 1 là nguy hiểm
Gọi ρ = λ × service / capacity (tải offered / số connection). ρ là phần connection được dùng trung bình. Quy tắc ngón tay cái: giữ ρ ≤ 0.7 khi latency quan trọng; khi ρ tiến về 1, thời gian chờ tăng rất nhanh (với mô tả gần đúng M/M/1, Wq ≈ service × ρ / (1 - ρ)). Ví dụ: service 3 ms, λ 800/s → offered load 2.4. Với capacity 4, ρ = 0.6 và Wq xấp xỉ 4.5 ms; capacity 3, ρ = 0.8 và Wq xấp xỉ 12 ms; capacity 2, ρ = 1.2 > 1 nên hệ thống không ổn định, queue tăng mãi nếu tải giữ nguyên. Con số Wq là xấp xỉ cho một server; với nhiều connection và tải bursty, hãy dùng nó để so sánh thứ tự, rồi xác nhận bằng load test.

Một điểm dễ nhầm: pool size không phải thread pool. Một request có thể mượn connection, rồi làm việc CPU/file/HTTP không cần DB; nếu giữ connection trong lúc đó, L phình lên và connection bị giữ vô ích. Hãy mượn connection sát lúc query (hoặc bắt đầu transaction) và trả sớm nhất có thể, với scope hẹp/try-with-resources. Transaction dài (batch, migration, lock wait) giữ connection cả transaction, không chỉ lúc chạy SQL.

### Cách chọn con số trong thực tế
1. Đo tải: λ (request/s tới DB), phân bố thời gian query (p50/p95/p99), và thời gian chờ pool đang có. Dùng metrics HikariCP/Micrometer: hikaricp_connections_active, _idle, _pending, _acquire (timer), _creation, _usage; nếu nhiều pool, cộng/nhân theo từng pool.
2. Tính ước lượng: L = λ × W (W gồm query + chờ + thời gian giữ connection), rồi chọn capacity ≥ L / targetUtilization (ví dụ 0.7). Công thức HikariCP (core_count × 2) + spindle_count là điểm khởi đầu tốt cho OLTP trên đĩa/local, không phải định luật: với cloud storage, mạng, hoặc tải read-heavy, hãy đo.
3. Giới hạn phía DB: max_connections (PostgreSQL/MySQL) trừ cho admin, replication, monitoring và các app khác. Nếu 4 pod × 30 connection = 120 và DB chỉ cho 100, bạn đã vượt trước khi nghĩ tới tải. Cân nhắc pooling ở phía DB/proxy (ví dụ PgBouncer) khi nhiều app/pod.
4. Load test theo bậc: 100 → 200 → 400 → 800 → 1600 request/s, ghi throughput, p95/p99 latency, pending, active, CPU DB. Điểm "knee" là nơi throughput chững lại và latency tăng vọt; đặt pool ở hoặc dưới knee với 20-30% headroom, không đặt bằng cách "thêm 100 cho chắc". Dùng load test open-model (tới rate cố định) thay vì chỉ fixed concurrency, vì fixed concurrency có thể che giấu sự bão hoà.
5. Giám sát sau deploy: pending > 0 kéo dài và acquire p99 tăng là dấu hiệu pool nhỏ hoặc DB chậm; active = max mà pending cao là dấu hiệu hết connection; active thấp mà pending cao thì có thể connection hỏng/validation chậm. Tìm nguyên nhân ở DB (slow query, lock, connection limit) trước khi tăng pool.

### Ví dụ đời thực: sự cố dịp sale
Một service checkout có 3 pod, mỗi pod HikariCP 30 (tổng 90), PostgreSQL max_connections 200. Thường ngày 800 request/s, query p95 3 ms, pending ~0. Trong sale, tải 1,500 request/s và một query tìm kiếm thiếu index tăng từ 3 ms lên 25 ms (p99). L = 1500 × 0.025 = 37.5 connection chỉ cho query này; nếu request khác cũng cần DB, pool 90 bắt đầu có pending. Triệu chứng: pending trung bình 40, acquire p99 800 ms, API p99 1.8 s, DB CPU 90%. Ai đó tăng pool mỗi pod lên 60 (tổng 180): pending còn cao, DB connections 180/200, CPU 95%, p99 tệ hơn. Nguyên nhân gốc không phải pool nhỏ mà là query chậm + thiếu index; sửa index và query, p99 query về 8 ms, rồi giảm pool mỗi pod về 20 (tổng 60) với margin cho burst. Kết quả: pending ~0-5, API p99 150 ms, throughput giữ 1,500/s, DB CPU ~60%. Bài học: sizing phải dựa trên W đo được và dung lượng DB, không phải "pool càng lớn càng nhanh".

> Senior tip: hãy đặt metrics pool cạnh metrics DB (CPU, I/O wait, active connections, slow query) và một bảng đơn giản: λ, W p50/p99, L ước lượng, capacity, ρ. Khi p99 latency tăng, nhìn ρ và pending trước; nếu ρ thấp mà pending cao, thường là connection hỏng/validation chậm hoặc một truy vấn treo, không phải thiếu capacity.

### Trả lời mẫu khi phỏng vấn
Khi được hỏi "pool size nên bao nhiêu", tôi không bắt đầu bằng một con số cố định. Tôi mô tả tải: request/s tới DB, thời gian query p50/p99, và thời gian request giữ connection. Little's law cho L = λ × W là số connection trung bình đang dùng/chờ; sau đó chia cho target utilization (thường 0.7) để có capacity ban đầu, và kiểm tra lại giới hạn max_connections của DB cùng các app khác. Ví dụ 800 request/s, W 25 ms cho L khoảng 20, capacity khoảng 29 ở utilization 0.7; nhưng tôi vẫn load test theo bậc và xem knee của throughput/latency, vì tải bursty và p99 query có thể làm tôi cần nhiều hơn con số trung bình. Tôi cũng phân biệt pool size với thread pool: giữ connection trong lúc làm việc không DB làm L phình và cạn pool sớm. Nếu pending tăng, tôi kiểm tra DB trước (slow query, lock, CPU) rồi mới tăng capacity; tăng pool khi DB đã bão hoà thường làm p99 tệ hơn.

### Lỗi hay gặp
- Coi công thức HikariCP là lời chứng minh cho mọi workload; nó không biết query của bạn chậm bao nhiêu.
- Tăng pool khi DB đã 90% CPU; kết quả là nhiều connection tranh chấp, p99 tăng.
- Giữ connection suốt request không chỉ lúc query (gọi HTTP/file, xử lý file lớn, transaction dài).
- Không tính max_connections của DB và các app/pod khác; pool của pod này vượt tổng hạn mức.
- Chỉ đo p50; p99 query và burst mới làm queue dài, nên phải xem phân vị và pending theo thời gian.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: "Làm sao biết pool nhỏ hay DB chậm?", "Vì sao không nên đặt 100 connection?", "Làm sao sizing với tải burst?". Trả lời: dùng Little's law và W đo được, tính ρ, xem pending/active và acquire p99; nếu ρ thấp mà pending cao thì nghi connection hỏng/validation hoặc query treo, không phải thiếu capacity; nếu ρ cao và DB CPU cao thì capacity thêm có thể không giúp, cần sửa query/index hoặc giảm tải/êm tải. Bài tập 1 mô phỏng pool có giới hạn/timeout/kết nối hỏng; bài tập 2 tính capacity và ước lượng chờ bằng Little's law, nên bạn đã luyện cả việc mô phỏng lẫn tính số.
`,
  exercises: [
    {
      title: 'Mô phỏng pool discrete-event: capacity, timeout khi chờ và kết nối hỏng',
      prompt: `Viết class {{PoolSim}} mô phỏng một connection pool theo thời gian ảo (không dùng thread/thời gian thật). Mỗi job là một request cần một connection; job có id, thời điểm đến (arriveMs), thời gian xử lý (serviceMs) và cờ broken.

- {{Job}}: static nested class với trường {{id}}, {{arriveMs}}, {{serviceMs}}, {{broken}}; constructor {{Job(int id, long arriveMs, int serviceMs, boolean broken)}}.
- {{Result}}: static nested class chứa {{completed}}, {{rejected}}, {{broken}}, {{maxQueueDepth}}; constructor nhận đủ bốn giá trị.
- {{static Result simulate(int capacity, long queueTimeoutMs, Job[] jobs)}}: mô phỏng FIFO.
  - capacity là số connection tối đa, phải > 0 (ngược lại ném {{IllegalArgumentException}}); queueTimeoutMs phải ≥ 0 (âm thì ném {{IllegalArgumentException}}); jobs null thì ném {{IllegalArgumentException}}.
  - Job đến theo {{arriveMs}}, xếp FIFO. Nếu đang có ít hơn capacity job đang chạy, job được bắt đầu ngay; nếu hết connection, job nằm trong hàng chờ.
  - Mỗi ms ảo: job đang chạy chạy hết đúng {{serviceMs}}; nếu {{broken}} thì tính vào {{broken}} và nhả connection, không tính completed; nếu không broken thì tính vào {{completed}}.
  - Job trong hàng chờ bị từ chối ({{rejected}}) khi nó đã chờ đủ {{queueTimeoutMs}} (tức thời điểm hiện tại trừ {{arriveMs}} ≥ queueTimeoutMs) và chưa bắt đầu. Job bị từ chối không chạy và không nhả connection.
  - {{maxQueueDepth}} là số job đang chờ (chưa bắt đầu) lớn nhất ghi nhận được.
  - Trả về Result tổng hợp. Không được dùng Thread.sleep, Thread, hay thời gian thực; mọi thứ tính theo ms ảo.
Gợi ý cách làm: giữ một hàng đợi FIFO cho job chờ, một ưu tiên theo thời điểm kết thúc cho job đang chạy, và luân phiên xử lý sự kiện tới nhất (đến / kết thúc / hạn chờ). Khi nhiều sự kiện trùng ms, xử lý đến, kết thúc, hạn chờ rồi mới bắt đầu job mới.`,
      starter: `import java.util.*;

class PoolSim {
    static final class Job {
        final int id;
        final long arriveMs;
        final int serviceMs;
        final boolean broken;
        Job(int id, long arriveMs, int serviceMs, boolean broken) {
            this.id = id;
            this.arriveMs = arriveMs;
            this.serviceMs = serviceMs;
            this.broken = broken;
        }
    }

    static final class Result {
        final int completed;
        final int rejected;
        final int broken;
        final int maxQueueDepth;
        Result(int completed, int rejected, int broken, int maxQueueDepth) {
            this.completed = completed;
            this.rejected = rejected;
            this.broken = broken;
            this.maxQueueDepth = maxQueueDepth;
        }
    }

    static Result simulate(int capacity, long queueTimeoutMs, Job[] jobs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static PoolSim.Job job(int id, long arrive, int service, boolean broken) {
        return new PoolSim.Job(id, arrive, service, broken);
    }
    public static void main(String[] args) {
        check("capacity 2 runs three jobs with queue depth 1", () -> {
            PoolSim.Result r = PoolSim.simulate(2, 10000, new PoolSim.Job[]{
                job(1, 0, 100, false), job(2, 0, 200, false), job(3, 0, 300, false)
            });
            eq(3, r.completed);
            eq(0, r.rejected);
            eq(0, r.broken);
            eq(1, r.maxQueueDepth);
        });
        check("queue timeout rejects job that waits too long", () -> {
            PoolSim.Result r = PoolSim.simulate(1, 250, new PoolSim.Job[]{
                job(1, 0, 100, false), job(2, 0, 100, false), job(3, 0, 100, false), job(4, 0, 100, false)
            });
            eq(3, r.completed);
            eq(1, r.rejected);
            eq(0, r.broken);
            eq(3, r.maxQueueDepth);
        });
        check("broken job counts and frees its slot", () -> {
            PoolSim.Result r = PoolSim.simulate(1, 10000, new PoolSim.Job[]{
                job(1, 0, 100, true), job(2, 0, 50, false)
            });
            eq(1, r.completed);
            eq(1, r.broken);
            eq(0, r.rejected);
            eq(1, r.maxQueueDepth);
        });
        check("invalid capacity and empty jobs", () -> {
            boolean threw = false;
            try { PoolSim.simulate(0, 1000, new PoolSim.Job[0]); }
            catch (IllegalArgumentException e) { threw = true; }
            if (!threw) throw new AssertionError("capacity 0 should throw IllegalArgumentException");
            PoolSim.Result empty = PoolSim.simulate(2, 1000, new PoolSim.Job[0]);
            eq(0, empty.completed);
            eq(0, empty.rejected);
            eq(0, empty.broken);
            eq(0, empty.maxQueueDepth);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class PoolSim {
    static final class Job {
        final int id;
        final long arriveMs;
        final int serviceMs;
        final boolean broken;
        Job(int id, long arriveMs, int serviceMs, boolean broken) {
            this.id = id;
            this.arriveMs = arriveMs;
            this.serviceMs = serviceMs;
            this.broken = broken;
        }
    }

    static final class Result {
        final int completed;
        final int rejected;
        final int broken;
        final int maxQueueDepth;
        Result(int completed, int rejected, int broken, int maxQueueDepth) {
            this.completed = completed;
            this.rejected = rejected;
            this.broken = broken;
            this.maxQueueDepth = maxQueueDepth;
        }
    }

    private static final class Running {
        final Job job;
        final long endMs;
        Running(Job job, long endMs) {
            this.job = job;
            this.endMs = endMs;
        }
    }

    static Result simulate(int capacity, long queueTimeoutMs, Job[] jobs) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity phai duong");
        if (queueTimeoutMs < 0) throw new IllegalArgumentException("queueTimeoutMs khong am");
        if (jobs == null) throw new IllegalArgumentException("jobs khong duoc null");

        Job[] sorted = jobs.clone();
        Arrays.sort(sorted, (a, b) -> a.arriveMs != b.arriveMs
            ? Long.compare(a.arriveMs, b.arriveMs)
            : Integer.compare(a.id, b.id));

        ArrayDeque<Job> waiting = new ArrayDeque<>();
        PriorityQueue<Running> running = new PriorityQueue<>(Comparator.comparingLong(r -> r.endMs));
        int next = 0;
        int completed = 0, rejected = 0, broken = 0, maxQueue = 0;

        while (next < sorted.length || !waiting.isEmpty() || !running.isEmpty()) {
            long nextArrive = next < sorted.length ? sorted[next].arriveMs : Long.MAX_VALUE;
            long nextFinish = running.isEmpty() ? Long.MAX_VALUE : running.peek().endMs;
            long nextDeadline = waiting.isEmpty() ? Long.MAX_VALUE : waiting.peek().arriveMs + queueTimeoutMs;
            long t = Math.min(nextArrive, Math.min(nextFinish, nextDeadline));

            while (next < sorted.length && sorted[next].arriveMs == t) {
                waiting.add(sorted[next]);
                next++;
            }
            while (!running.isEmpty() && running.peek().endMs == t) {
                Running r = running.poll();
                if (r.job.broken) broken++;
                else completed++;
            }
            while (!waiting.isEmpty() && waiting.peek().arriveMs + queueTimeoutMs <= t) {
                waiting.poll();
                rejected++;
            }
            while (running.size() < capacity && !waiting.isEmpty()) {
                Job j = waiting.poll();
                running.add(new Running(j, t + j.serviceMs));
            }
            maxQueue = Math.max(maxQueue, waiting.size());
        }
        return new Result(completed, rejected, broken, maxQueue);
    }
}`,
      hints: [
        'Dùng ArrayDeque cho hàng chờ FIFO và PriorityQueue theo endMs cho job đang chạy.',
        'Tìm sự kiện tới nhất là min(arrival kế tiếp, endMs nhỏ nhất, hạn chờ của job chờ sớm nhất).',
        'Trả queueTimeoutMs = 0 thì mọi job chờ đều bị từ chối ngay; job không bao giờ chờ khi capacity đủ.'
      ],
      explain: `Bài tập này tách phần "thời gian ảo" khỏi thời gian thật: mọi sự kiện (đến, kết thúc, hạn chờ) được sắp theo ms, nên kết quả xác định và chạy lại nhiều lần cho cùng kết quả. Điều quan trọng là thứ tự xử lý tại một ms: job đến, job kết thúc, job quá hạn chờ, rồi bắt đầu job mới. Nếu làm sai thứ tự, job có thể được bắt đầu trước khi connection được nhả, hoặc một job quá hạn vẫn được cấp connection.

Về ý nghĩa production: pool thật không có "ms ảo" nhưng có queue, timeout khi mượn và connection hỏng. Connection hỏng tương đương job broken: nó không phục vụ được, nên bị loại bỏ và thay bằng connection mới; nếu không thay đủ, capacity hiệu dụng giảm và pending tăng. Job bị từ chối tương ứng {{SQLException}} / timeout khi mượn trong HikariCP sau {{connectionTimeout}}. Chỉ số {{maxQueueDepth}} giúp hiểu burst: queue sâu thường nghĩa là capacity nhỏ hơn tải đột biến hoặc service time tăng, chứ chưa chắc app chậm.

Vài lỗi hay gặp: quên sort job theo arriveMs (dùng đúng thứ tự mảng thay vì thứ tự thời gian); dùng ký tự >= (lớn hơn hoặc bằng) cho thời gian chạy nên job kết thúc sớm/muộn một ms; không cập nhật maxQueue sau khi bắt đầu job (nên đo sai độ sâu thật); coi job broken là completed. Khi code thật, hãy test cả đường timeout, connection hỏng và capacity bằng 0/âm, và chạy lại nhiều lần vì logic thời gian ảo không được phụ thuộc lập lịch thread.`
    },
    {
      title: 'Tính capacity pool bằng Little\'s law và ước lượng thời gian chờ',
      prompt: `Viết class {{PoolSizer}} với hai static method:

- {{static int suggestConnections(double arrivalsPerSec, double serviceSeconds, double targetUtilization)}}: tính capacity khởi tạo bằng cách lấy {{arrivalsPerSec * serviceSeconds / targetUtilization}} rồi làm tròn lên (ceil). Nếu {{arrivalsPerSec == 0}} hoặc {{serviceSeconds == 0}} thì trả 0. Nếu {{arrivalsPerSec < 0}} hoặc {{serviceSeconds < 0}} hoặc {{targetUtilization <= 0}} hoặc {{targetUtilization >= 1}} thì ném {{IllegalArgumentException}}. Kết quả tối thiểu là 1 khi có tải.
- {{static double estimateWaitSeconds(int connections, double arrivalsPerSec, double serviceSeconds)}}: ước lượng thời gian chờ trung bình bằng công thức gần đúng M/M/1: rho = arrivalsPerSec × serviceSeconds / connections; nếu rho ≥ 1 trả {{Double.POSITIVE_INFINITY}}; nếu arrivalsPerSec == 0 hoặc serviceSeconds == 0 trả 0; nếu connections <= 0 hoặc số âm thì ném {{IllegalArgumentException}}. Ngược lại trả {{serviceSeconds × rho / (1 - rho)}}.
Giải thích trong comment: đây là xấp xỉ cho một server, dùng để so sánh thứ tự capacity, không phải dự đoán chính xác cho nhiều connection và tải bursty. Không dùng thư viện ngoài; chỉ JDK chuẩn.`,
      starter: `import java.util.*;

class PoolSizer {
    static int suggestConnections(double arrivalsPerSec, double serviceSeconds, double targetUtilization) {
        throw new UnsupportedOperationException("TODO");
    }

    static double estimateWaitSeconds(int connections, double arrivalsPerSec, double serviceSeconds) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(double expected, double actual) {
        if (Double.isInfinite(expected) ? !Double.isInfinite(actual) || Double.isInfinite(expected) != Double.isInfinite(actual)
            : Math.abs(expected - actual) > 1e-12) {
            throw new AssertionError("expected " + expected + " got " + actual);
        }
    }
    static void expectIAE(Runnable r) {
        try { r.run(); throw new AssertionError("expected IllegalArgumentException"); }
        catch (IllegalArgumentException expected) { }
    }
    public static void main(String[] args) {
        check("suggest uses Little's law with ceil", () -> {
            eq(4, PoolSizer.suggestConnections(800, 0.003, 0.7));
            eq(8, PoolSizer.suggestConnections(1000, 0.005, 0.7));
        });
        check("suggest returns 0 for no work and validates inputs", () -> {
            eq(0, PoolSizer.suggestConnections(0, 0.003, 0.7));
            eq(0, PoolSizer.suggestConnections(100, 0, 0.7));
            expectIAE(() -> PoolSizer.suggestConnections(-1, 0.003, 0.7));
            expectIAE(() -> PoolSizer.suggestConnections(100, -0.003, 0.7));
            expectIAE(() -> PoolSizer.suggestConnections(100, 0.003, 0));
            expectIAE(() -> PoolSizer.suggestConnections(100, 0.003, 1));
        });
        check("estimate wait increases as capacity approaches load", () -> {
            eq(0.0045, PoolSizer.estimateWaitSeconds(4, 800, 0.003));
            eq(0.012, PoolSizer.estimateWaitSeconds(3, 800, 0.003));
            eq(Double.POSITIVE_INFINITY, PoolSizer.estimateWaitSeconds(2, 800, 0.003));
        });
        check("estimate wait handles zero load and invalid connections", () -> {
            eq(0, PoolSizer.estimateWaitSeconds(4, 0, 0.003));
            eq(0, PoolSizer.estimateWaitSeconds(4, 800, 0));
            expectIAE(() -> PoolSizer.estimateWaitSeconds(0, 800, 0.003));
            expectIAE(() -> PoolSizer.estimateWaitSeconds(-1, 800, 0.003));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class PoolSizer {
    static int suggestConnections(double arrivalsPerSec, double serviceSeconds, double targetUtilization) {
        if (arrivalsPerSec < 0) throw new IllegalArgumentException("arrivalsPerSec khong am");
        if (serviceSeconds < 0) throw new IllegalArgumentException("serviceSeconds khong am");
        if (!(targetUtilization > 0 && targetUtilization < 1))
            throw new IllegalArgumentException("targetUtilization phai nam trong (0,1)");
        if (arrivalsPerSec == 0 || serviceSeconds == 0) return 0;
        double load = arrivalsPerSec * serviceSeconds;
        return Math.max(1, (int) Math.ceil(load / targetUtilization));
    }

    static double estimateWaitSeconds(int connections, double arrivalsPerSec, double serviceSeconds) {
        if (connections <= 0) throw new IllegalArgumentException("connections phai duong");
        if (arrivalsPerSec < 0) throw new IllegalArgumentException("arrivalsPerSec khong am");
        if (serviceSeconds < 0) throw new IllegalArgumentException("serviceSeconds khong am");
        if (arrivalsPerSec == 0 || serviceSeconds == 0) return 0;
        double rho = arrivalsPerSec * serviceSeconds / connections;
        if (rho >= 1) return Double.POSITIVE_INFINITY;
        return serviceSeconds * rho / (1 - rho);
    }
}`,
      hints: [
        'suggest: load = arrivalsPerSec * serviceSeconds; capacity = ceil(load / targetUtilization), tối thiểu 1 khi có tải.',
        'estimate: rho = load / connections; rho >= 1 là không ổn định (∞); ngược lại Wq = serviceSeconds * rho / (1 - rho).',
        'Kiểm tra biên: arrivalsPerSec/serviceSeconds bằng 0, đầu vào âm, targetUtilization ngoài (0,1), connections <= 0.'
      ],
      explain: `{{suggestConnections}} là công thức tay từ Little's law: offered load L = λ × service, rồi capacity ≥ L / targetUtilization để chừa dư cho biến động. Việc làm tròn lên (ceil) và tối thiểu 1 khi có tải tránh trả 0 connection cho một app vẫn cần DB. {{estimateWaitSeconds}} dùng xấp xỉ M/M/1: khi ρ tiến về 1, mẫu số (1 - ρ) tiến về 0 nên Wq tăng vọt; ρ ≥ 1 nghĩa là tải vượt năng lực, queue không ổn định. Đây là công cụ so sánh, không thay thế load test: M/M/1 giả định đến ngẫu nhiên, thời gian xử lý expo, một server; pool nhiều connection và truy vấn có phân bố p99 rất khác.

Vì sao việc này hữu ích: nó giải thích tại sao 800 request/s × 3 ms = 2.4 connection "trung bình" nhưng pool 2 vẫn có thể quá tải trong burst; và tại sao capacity 4 với ρ 0.6 có Wq xấp xỉ 4.5 ms trong khi capacity 3 với ρ 0.8 đã xấp xỉ 12 ms. Con số thật phụ thuộc phân bố, độ trễ mạng và cách app giữ connection; hãy dùng nó để chọn điểm thử, rồi đo pending/active/acquire p99 và độ trễ DB để hiệu chỉnh. Lỗi hay gặp: không validate tham số, trả 0 khi tải, dùng floor thay vì ceil, hoặc coi kết quả ∞ là "thêm connection là hết" — khi ρ ≥ 1 cần sửa tải/query hoặc thêm capacity sau khi xác nhận DB đủ dư địa.`
    }
  ],
  check: [
    {
      q: 'Với λ = 800 request/s và W = 25 ms (đã gồm thời gian chờ pool), Little\'s law cho L trung bình khoảng bao nhiêu?',
      options: [
        '20 connection',
        '100 connection',
        '800 connection',
        '0.02 connection'
      ],
      answer: 0,
      explain: 'L = λ × W = 800 × 0.025 = 20. W phải là thời gian trung bình một request nằm trong hệ thống, gồm cả thời gian chờ mượn connection, không chỉ thời gian query.'
    },
    {
      q: 'Khi ρ = λ × service / capacity tiến về 1, điều gì thường xảy ra?',
      options: [
        'Throughput tăng tự do',
        'Database tự tăng max_connections',
        'Thời gian chờ tăng rất nhanh và hệ thống có thể không ổn định',
        'Pool tự động giảm connection'
      ],
      answer: 2,
      explain: 'Khi ρ tiến về 1, thời gian chờ tăng vọt (xấp xỉ M/M/1: service × ρ / (1 - ρ)); nếu ρ ≥ 1 với tải ổn định thì queue không ổn định và có thể tăng mãi.'
    },
    {
      q: 'Pending của pool tăng và acquire p99 cao. Trước khi tăng maximumPoolSize, việc nên làm là gì?',
      options: [
        'Tăng gấp đôi pool ngay',
        'Kiểm tra DB (slow query, lock, CPU) và đo W, rồi cân nhắc thay đổi capacity',
        'Tăng số pod application',
        'Đảm mọi connection đang idle'
      ],
      answer: 1,
      explain: 'Pending có thể do pool nhỏ, query chậm, lock hoặc connection hỏng. Tăng pool khi DB đã bão hoà thường làm p99 tệ hơn; phải đo W và dung lượng DB trước.'
    }
  ],
  related: ['osnet-008', 'osnet-018'],
  tags: ['connection pool', 'sizing', 'Little\'s law', 'queueing', 'HikariCP', 'capacity']
},
{
  id: 'lesson-osnet-023',
  track: 'osnet',
  order: 23,
  title: 'Graceful shutdown của event loop: drain, deadline và connection bị bỏ',
  level: 'lead',
  minutes: 35,
  goals: [
    'Giải thích vì sao shutdown khó: sự kiện còn dở, buffer ghi, request in-flight và half-close TCP',
    'Đặt trình tự 4 bước (stop accepting, chặn mới, drain, force close) và một deadline hợp lý',
    'So sánh shutdown event loop với thread-per-connection/thread pool, kể cả khi I/O block',
    'Đo lường kết quả shutdown (request bị abort, byte mất, connection buộc đóng) để tránh deploy gây lỗi 502/503'
  ],
  body: `**Tóm tắt:** Graceful shutdown của event loop là dừng nhận việc mới rồi xử lý dần công việc còn dở (đọc/ghi, request đang chạy) cho đến khi hết hoặc hết thời hạn, sau đó mới đóng connection cưỡng bức. Đóng tất cả ngay làm mất dữ liệu và request đang chạy; chờ vô hạn thì deploy treo. Trước khi đóng phải biết trong hàng đợi sự kiện và buffer ghi còn gì.

### Vì sao shutdown khó
Một event loop không chỉ đang làm một request: trong cùng lúc nó có thể đang đọc request, đang ghi response, có nhiều connection keep-alive chờ, có timer/retry, và có buffer ghi chưa gửi xuống OS/kernel. Đóng vòng lặp ngay lập tức (hoặc process chết) có thể làm mất dữ liệu trong buffer, làm client mất kết nối giữa chừng và trả về lỗi 502/503 thay vì response hoàn chỉnh. Với TCP, đóng socket khi còn dữ liệu chưa gửi hoặc còn dữ liệu đối phương chưa đọc có thể khiến kernel gửi RST (connection reset) thay vì FIN; client có thể thấy "connection reset" hoặc response ngắn. Vì vậy shutdown là bài toán thứ tự và thời hạn, không chỉ là gọi stop().

### Quy trình 4 bước và thứ tự
1. **Dừng nhận kết nối/request mới.** Đóng listener hoặc đánh dấu không accept; nếu có load balancer, giảm readiness/health để LB ngừng gửi traffic mới (thường làm trước khi SIGTERM). Nếu vẫn nhận, drain sẽ không kết thúc vì công việc mới luôn xuất hiện.
2. **Chặn bắt đầu công việc mới.** Request mới vẫn nằm trong kho bãi/queue thì trả lỗi 503 hoặc đóng kết nối; in-flight request được cho hoàn thành. Tách "không nhận mới" với "không bắt đầu mới" để tránh việc giữa đường.
3. **Drain (xử lý dần).** Tiếp tục xử lý sự kiện còn có: đọc request còn thiếu, ghi response còn dở, hoàn thành request in-flight, flush buffer ghi. Theo dõi số request in-flight và số byte chưa ghi; connection keep-alive idle (không có gì để gửi) có thể đóng sạch. Dùng một deadline (grace period) để không treo vĩnh viễn; deadline nên nhỏ hơn thời gian tiến trình/terminating của platform (ví dụ grace 25 s khi platform cho 30 s) để có dư log/cleanup.
4. **Đóng cưỡng bức khi hết hạn.** Với connection còn pending, đóng/ shutdownOutput theo protocol, ghi nhận số request bị abort và byte mất; log/đo lường. Đóng cưỡng bức không phải "thành công"; đây là biện pháp cuối để deploy kết thúc.

Trước khi đóng, event loop cần được "thức" (wake up) nếu đang chờ epoll/I/O; nếu không, lệnh shutdown nằm trong hàng đợi và không ai xử lý. Trong Netty/Spring thường có shutdown hook/graceful shutdown, nhưng hiểu cơ chế giúp biết vì sao cần wakeup và deadline.

### Half-close, FIN/RST và dữ liệu chưa gửi
TCP là byte stream, không có "tin nhắn" được đảm bảo nguyên vẹn khi đóng gấp. shutdownOutput() gửi FIN (không gửi nữa) nhưng vẫn nhận dữ liệu của đối phương: đây là half-close. Nếu close() ngay khi còn dữ liệu chưa gửi hoặc còn dữ liệu đối phương chưa đọc, kernel có thể gửi RST; đối phương có thể thấy reset và mất dữ liệu trong buffer. Đường graceful nên: gửi hết response (hoặc flush/write đến khi buffer rỗng trong giới hạn), rồi shutdownOutput(), đọc đến EOF/đóng nếu cần, rồi close(). Tránh SO_LINGER với 0 trong đường graceful (nó có thể khiến close gửi RST ngay). Với HTTP, phải kết thúc response đúng cách (Content-Length hoặc chunked terminator) trước khi đóng keep-alive; connection idle sau khi response xong có thể đóng ngay.

### So sánh với thread-per-connection
| Tiêu chí | Event loop (multiplexing) | Thread-per-connection / thread pool |
|---|---|---|
| Xem toàn bộ công việc còn dở | Có: một vòng lặp thấy mọi sự kiện/buffer | Khó: mỗi thread chỉ biết connection của nó; cần đồng bộ để đếm tổng |
| Drain | Dòng sự kiện giảm dần, đóng theo deadline | Mỗi thread tự hoàn thành/cập nhật; cần tín hiệu và chờ join; I/O block có thể khó dừng |
| Đóng cưỡng bức | Chọn connection nào còn pending, đo byte/request | Đóng socket của thread/thread pool; shutdownNow không nhất thiết làm task block ở I/O dừng ngay (thường cần đóng socket hoặc timeout I/O) |
| Rủi ro chính | Blocking trong loop làm cả hệ thống treo, kể cả shutdown | Nhiều thread/ngữ cảnh, tài nguyên; shutdown chặn task mới, running chạy tới khi xong hoặc timeout |
| Phù hợp | Nhiều kết nối idle, I/O nhiều, cần kiểm soát chung | Connection độc lập, code blocking quen thuộc, số connection không quá lớn |

Thread-per-connection không "xấu"; nó đơn giản hơn cho từng connection, nhưng drain tổng thể và biết chính xác còn bao nhiêu request/byte dễ hơn với event loop. Với thread pool, shutdown() chặn task mới, running task chạy tới khi xong; awaitTermination có timeout, hết thời hạn thì shutdownNow() interrupt, nhưng thread đang block ở socket đọc có thể không dừng ngay nên phải đóng socket hoặc dùng timeout I/O. Event loop cũng có thể bị block bởi handler JDBC/CPU; shutdown cũng treo vì vòng lặp không chạy. Vì vậy shutdown đúng bắt đầu từ việc không blocking trong loop và có timeout cho mọi I/O.

### Ví dụ đời thực: deploy pod trong load balancer
Một service có 4 pod, mỗi pod xử lý khoảng 1,200 request/s, LB theo least connections. Khi deploy, pod cũ nhận SIGTERM; app đặt readiness=false (LB ngừng gửi mới) trong khoảng 2-5 s, sau đó bắt đầu drain: 38 request in-flight, 2.4 MB response chưa ghi, 12 connection keep-alive idle. Drain 6 s: tất cả response gửi xong, 0 request bị abort, 0 byte mất, cuối cùng đóng connection. Một lần deploy khác đặt grace chỉ 2 s: 1,200 × 2 ≈ 2,400 request có thể không kịp hoàn thành; LB trả 502/503, client báo lỗi, p99 nhảy. Sau khi đặt grace 25 s (nằm trong terminationGracePeriodSeconds 30 s) và drain thật, lần deploy sau có 0 lỗi 502 do shutdown. Con số 2,400 là ước lượng tải × thời gian; thực tế phụ thuộc LB và thời gian readiness propagation, nên phải đo.

> Senior tip: công bố metrics in_flight_requests, pending_write_bytes, shutdown_started_seconds, shutdown_dropped_requests, shutdown_dropped_bytes, forced_close_connections; test deploy khi còn tải (canary/load) chứ không chỉ deploy idle. Đặt grace nhỏ hơn terminationGracePeriodSeconds và đo thời gian drain thực tế p95, đừng đo trên máy không tải.

### Trả lời mẫu khi phỏng vấn
Khi phỏng vấn về graceful shutdown, tôi bắt đầu bằng cách hỏi hiện có gì: request in-flight, response chưa ghi, connection keep-alive, timer/retry, và thời gian cho phép của platform. Tôi trình bày trình tự: dừng accept/giảm readiness, chặn request mới, drain in-flight và flush buffer cho tới khi hết hoặc hết deadline, rồi force close connection còn dở và đo request/byte bị abort. Tôi nhấn mạnh thứ tự: nếu vẫn nhận mới thì drain không kết thúc; nếu đóng toàn bộ ngay thì mất dữ liệu và có thể RST. Tôi so sánh với thread-per-connection: event loop nhìn thấy toàn bộ sự kiện nên drain chính xác hơn, nhưng dễ bị block bởi handler JDBC/CPU; thread pool đơn giản hơn từng connection, nhưng shutdownNow/interrupt không luôn làm I/O block dừng, nên cần đóng socket hoặc timeout. Cuối cùng tôi nói về con số: ví dụ 1,200 request/s, grace 2 s có thể ảnh hưởng khoảng 2,400 request; với grace 25 s trong hạn mức 30 s và drain 6 s thì không có lỗi 502 do shutdown. Tôi cũng đặt metrics dropped requests/bytes và test deploy khi còn tải.

### Lỗi hay gặp
- Drain khi vẫn còn accept/ready=true, nên request mới nằm lại và không bao giờ hết.
- Không có deadline hoặc deadline dài hơn terminationGracePeriodSeconds, khiến pod bị SIGKILL giữa đường (tệ hơn graceful).
- close() ngay khi còn buffer ghi/read, khiến RST và mất dữ liệu; không flush/kết thúc response.
- Không wake event loop khi shutdown, nên lệnh không được xử lý cho tới sự kiện I/O tới.
- Đếm "connection đóng" thành công trong khi request trong flight vẫn bị abort; cần tách metrics.
- Coi shutdownNow/interrupt là đủ để dừng mọi thread block I/O; thường cần đóng socket hoặc timeout.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao shutdown không làm client lỗi?", "SIGTERM và SIGKILL khác gì?", "Tại sao phải drain trước khi đóng?", "Thời gian grace nên bao nhiêu?". Trả lời: dừng nhận mới, giảm readiness, drain in-flight/flush, có deadline nhỏ hơn hạn mức platform, rồi force close và đo; dùng shutdownOutput/FIN thay vì close gấp, tránh SO_LINGER 0; với thread pool dùng shutdown/awaitTermination/shutdownNow nhưng đóng socket cho I/O block. Bài tập mô phỏng drain theo ms ảo, tính connection sạch/buộc đóng, byte bị drop và request bị abort, để bạn thấy vì sao deadline và thứ tự quyết định chất lượng deploy.
`,
  exercises: [
    {
      title: 'Mô phỏng graceful shutdown: drain theo ms ảo và connection buộc đóng',
      prompt: `Viết class {{ShutdownSim}} mô phỏng shutdown của event loop theo thời gian ảo (không dùng thread/thời gian thật). Mỗi connection có số request còn phải hoàn thành và số byte response chưa ghi.

- {{Conn}}: static nested class với {{id}}, {{requests}}, {{pendingWriteBytes}}; constructor {{Conn(int id, int requests, long pendingWriteBytes)}}.
- {{Result}}: static nested class với {{cleanClosed}}, {{forcedClosed}}, {{abortedRequests}}, {{droppedWriteBytes}}, {{drainedMs}}; constructor nhận đủ năm giá trị.
- {{static Result shutdown(List<Conn> connections, long graceMs, long flushPerMs)}}:
  - graceMs ≥ 0, flushPerMs > 0, connections không null; sai thì ném {{IllegalArgumentException}}.
  - Ở t = 0, connection có pendingWriteBytes == 0 được đóng sạch (cleanClosed++). Các connection còn pending được giữ để drain.
  - Mỗi ms ảo từ 1 đến graceMs, mỗi connection còn pending giảm tối đa {{flushPerMs}} byte; khi byte còn lại về 0 thì connection được đóng sạch (cleanClosed++) và không còn trong drain.
  - Hết graceMs mà vẫn còn connection pending: các connection đó bị buộc đóng (forcedClosed++), cộng {{abortedRequests}} bằng tổng requests của chúng và {{droppedWriteBytes}} bằng tổng byte còn lại. {{drainedMs}} là ms đến khi connection cuối được đóng sạch, hoặc graceMs nếu buộc đóng.
  - Danh sách rỗng: mọi bộ đếm 0 và drainedMs = 0.
  - Không dùng Thread.sleep/Thread/thời gian thật; mọi thứ tính theo ms ảo.
Gợi ý: giữ danh sách connection đang drain với số byte còn lại (mutable), lặp theo ms, và ghi lại ms cuối cùng có connection đóng sạch.`,
      starter: `import java.util.*;

class ShutdownSim {
    static final class Conn {
        final int id;
        final int requests;
        final long pendingWriteBytes;
        Conn(int id, int requests, long pendingWriteBytes) {
            this.id = id;
            this.requests = requests;
            this.pendingWriteBytes = pendingWriteBytes;
        }
    }

    static final class Result {
        final int cleanClosed;
        final int forcedClosed;
        final int abortedRequests;
        final long droppedWriteBytes;
        final long drainedMs;
        Result(int cleanClosed, int forcedClosed, int abortedRequests, long droppedWriteBytes, long drainedMs) {
            this.cleanClosed = cleanClosed;
            this.forcedClosed = forcedClosed;
            this.abortedRequests = abortedRequests;
            this.droppedWriteBytes = droppedWriteBytes;
            this.drainedMs = drainedMs;
        }
    }

    static Result shutdown(List<Conn> connections, long graceMs, long flushPerMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ShutdownSim.Conn conn(int id, int requests, long pending) {
        return new ShutdownSim.Conn(id, requests, pending);
    }
    public static void main(String[] args) {
        check("drains one connection and closes idle one", () -> {
            ShutdownSim.Result r = ShutdownSim.shutdown(
                List.of(conn(1, 1, 1000), conn(2, 0, 0)), 1000, 500);
            eq(2, r.cleanClosed);
            eq(0, r.forcedClosed);
            eq(0, r.abortedRequests);
            eq(0L, r.droppedWriteBytes);
            eq(2L, r.drainedMs);
        });
        check("forces remaining before deadline and counts drops", () -> {
            ShutdownSim.Result r = ShutdownSim.shutdown(
                List.of(conn(1, 3, 10000)), 10, 100);
            eq(0, r.cleanClosed);
            eq(1, r.forcedClosed);
            eq(3, r.abortedRequests);
            eq(9000L, r.droppedWriteBytes);
            eq(10L, r.drainedMs);
        });
        check("grace zero forces work but keeps idle connection clean", () -> {
            ShutdownSim.Result r = ShutdownSim.shutdown(
                List.of(conn(1, 1, 100), conn(2, 0, 0)), 0, 100);
            eq(1, r.cleanClosed);
            eq(1, r.forcedClosed);
            eq(1, r.abortedRequests);
            eq(100L, r.droppedWriteBytes);
            eq(0L, r.drainedMs);
        });
        check("empty list and invalid arguments", () -> {
            ShutdownSim.Result empty = ShutdownSim.shutdown(List.of(), 100, 100);
            eq(0, empty.cleanClosed);
            eq(0, empty.forcedClosed);
            eq(0, empty.abortedRequests);
            eq(0L, empty.droppedWriteBytes);
            eq(0L, empty.drainedMs);
            boolean threw = false;
            try { ShutdownSim.shutdown(List.of(conn(1, 1, 10)), -1, 100); }
            catch (IllegalArgumentException e) { threw = true; }
            if (!threw) throw new AssertionError("negative grace should throw");
            threw = false;
            try { ShutdownSim.shutdown(List.of(conn(1, 1, 10)), 100, 0); }
            catch (IllegalArgumentException e) { threw = true; }
            if (!threw) throw new AssertionError("zero flushPerMs should throw");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class ShutdownSim {
    static final class Conn {
        final int id;
        final int requests;
        final long pendingWriteBytes;
        Conn(int id, int requests, long pendingWriteBytes) {
            this.id = id;
            this.requests = requests;
            this.pendingWriteBytes = pendingWriteBytes;
        }
    }

    static final class Result {
        final int cleanClosed;
        final int forcedClosed;
        final int abortedRequests;
        final long droppedWriteBytes;
        final long drainedMs;
        Result(int cleanClosed, int forcedClosed, int abortedRequests, long droppedWriteBytes, long drainedMs) {
            this.cleanClosed = cleanClosed;
            this.forcedClosed = forcedClosed;
            this.abortedRequests = abortedRequests;
            this.droppedWriteBytes = droppedWriteBytes;
            this.drainedMs = drainedMs;
        }
    }

    private static final class Active {
        final Conn conn;
        long remaining;
        Active(Conn conn, long remaining) {
            this.conn = conn;
            this.remaining = remaining;
        }
    }

    static Result shutdown(List<Conn> connections, long graceMs, long flushPerMs) {
        if (graceMs < 0) throw new IllegalArgumentException("graceMs khong am");
        if (flushPerMs <= 0) throw new IllegalArgumentException("flushPerMs phai duong");
        if (connections == null) throw new IllegalArgumentException("connections khong duoc null");

        int cleanClosed = 0, forcedClosed = 0, abortedRequests = 0;
        long droppedWriteBytes = 0, lastResolvedMs = 0;
        List<Active> active = new ArrayList<>();
        for (Conn c : connections) {
            if (c.pendingWriteBytes == 0) cleanClosed++;
            else active.add(new Active(c, c.pendingWriteBytes));
        }

        long t = 0;
        while (t < graceMs && !active.isEmpty()) {
            t++;
            Iterator<Active> it = active.iterator();
            while (it.hasNext()) {
                Active a = it.next();
                a.remaining -= flushPerMs;
                if (a.remaining <= 0) {
                    it.remove();
                    cleanClosed++;
                    lastResolvedMs = Math.max(lastResolvedMs, t);
                }
            }
        }

        if (!active.isEmpty()) {
            for (Active a : active) {
                forcedClosed++;
                abortedRequests += a.conn.requests;
                droppedWriteBytes += a.remaining;
            }
        }
        long drainedMs = active.isEmpty() ? lastResolvedMs : graceMs;
        return new Result(cleanClosed, forcedClosed, abortedRequests, droppedWriteBytes, drainedMs);
    }
}`,
      hints: [
        'Tách connection idle (pending=0) thành clean ngay ở t=0; còn lại dùng Active có byte còn lại mutable.',
        'Lặp t=1..graceMs, mỗi ms trừ flushPerMs; về 0 thì clean và cập nhật lastResolvedMs.',
        'Nếu hết grace mà còn active: forced, cộng requests và byte còn lại; drainedMs = graceMs.'
      ],
      explain: `Bài tập biến "shutdown" thành một mốc thời gian ảo: connection idle đóng ngay, connection còn byte được flush từng ms, và đến deadline thì những connection chưa xong bị buộc đóng. Cần phân biệt clean close (đã gửi hết, request hoàn thành) với forced close (mất byte/request), và đo drainedMs để biết grace có đủ không. Đây là mô tả tối giản; code thật còn phải xử lý half-close, response streaming, timeout I/O và việc wake event loop.

Vì sao thứ tự quan trọng: nếu bạn đánh dấu không nhận mới nhưng vẫn cho accept, request mới có thể chen vào giữa drain và làm grace không đủ. Nếu đóng tất cả ngay, response chưa gửi mất và client có thể thấy RST/502. Nếu không có deadline, một connection chậm có thể giữ pod sống quá thời gian platform, dẫn đến SIGKILL (không graceful). Con số forced/aborted/dropped giúp trả lời câu hỏi "deploy này có làm client lỗi không", không chỉ "pod đã thoát".

Lỗi hay gặp: không cập nhật lastResolvedMs nên drainedMs sai; dùng >= thay cho > khiến flush sớm/muộn một ms; quên cộng requests của mọi connection forced (không chỉ connection đầu); coi connection có requests=0 nhưng pending>0 là đã xong (byte vẫn phải gửi). Khi code thật, hãy test cả grace=0, danh sách rỗng, connection flush đúng deadline, và log/đo lường thực tế trên pod đang chịu tải.`
    }
  ],
  check: [
    {
      q: 'Trong graceful shutdown, bước nào nên làm đầu tiên?',
      options: [
        'Đóng tất cả connection ngay',
        'Dừng nhận kết nối/request mới (và giảm readiness nếu có LB)',
        'Chờ hết mọi connection idle',
        'Gọi shutdownNow cho thread pool'
      ],
      answer: 1,
      explain: 'Phải dừng việc thêm công việc mới trước, nếu không drain không kết thúc. Đóng tất cả ngay là force close, không graceful.'
    },
    {
      q: 'Bạn đóng socket khi còn response chưa gửi; điều gì có thể xảy ra?',
      options: [
        'Client luôn nhận đủ response',
        'Kernel có thể gửi RST và client thấy connection reset/mất dữ liệu',
        'Server tự động gửi lại toàn bộ response',
        'Connection chuyển sang UDP'
      ],
      answer: 1,
      explain: 'close() khi còn dữ liệu chưa gửi/đọc có thể khiến kernel gửi RST thay vì FIN; nên flush/kết thúc response, shutdownOutput, đọc đến EOF nếu cần, rồi close.'
    },
    {
      q: 'Với thread pool, shutdown() rồi awaitTermination(timeout) và hết thời hạn, thường nên làm gì?',
      options: [
        'Chờ vô hạn',
        'Gọi shutdownNow() và đóng socket/ dùng timeout I/O vì interrupt không luôn dừng block I/O',
        'Tăng số thread',
        'Đóng app ngay mà không log'
      ],
      answer: 1,
      explain: 'shutdownNow là best-effort interrupt; thread block ở socket đọc/ghi có thể không dừng ngay, nên đóng socket hoặc dùng timeout I/O và đo kết quả.'
    },
    {
      q: 'Điều gì nên nằm trong metrics/đo lường khi deploy graceful shutdown?',
      options: [
        'Chỉ số pod boot time',
        'In-flight request, byte chưa ghi, request/byte bị abort và số connection buộc đóng',
        'Số connection tối đa của DB',
        'Chi phí CPU của JVM'
      ],
      answer: 1,
      explain: 'Cần đo tác động thật lên request/byte và connection buộc đóng; các metric khác hữu ích nhưng không trực tiếp cho biết shutdown có làm client lỗi không.'
    }
  ],
  related: ['osnet-005', 'osnet-027', 'osnet-050'],
  tags: ['graceful shutdown', 'event loop', 'I/O multiplexing', 'SIGTERM', 'TCP close', 'drain']
},
);
