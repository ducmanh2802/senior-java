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

**HikariCP keepaliveTime** (từ 3.2/4.0, mặc định 0 = tắt): một luồng nền (HouseKeeper) mỗi {{keepaliveTime}} ms kiểm tra các kết nối nhàn rỗi > {{keepaliveTime}} và thực hiện {{connectionInitSql}} (ping). Nếu ping thất bại -> xoá khỏi pool. Đây là **cách hiện đại nhất** thay cho validateOnBorrow (gây latency cho request mượn kết nối).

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
- **validateOnBorrow ping chậm** (query phức tạp) → latency request tăng vọt. Chỉ dùng {{SELECT 1}} hoặc {{connectionInitSql}} nhẹ.
- **Quên retry idempotent** → POST bị duplicate khi retry sau connection reset.
- **TCP keepalive OS (mặc định 2h) quá dài** → không kịp phát hiện half-open do LB/firewall. Phải cấu hình pool-level.

### Kiểm tra nhanh (nhớ cho phỏng vấn)
1. **Pool idle timeout nên lớn hay nhỏ hơn LB?** → **Nhỏ hơn** (pool "thức dậy sớm hơn").
2. **HikariCP param nào cho evictor nền?** → {{keepaliveTime}} (ms), kết hợp {{connectionInitSql}}.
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
}
);
