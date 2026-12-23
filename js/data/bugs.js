(window.BUGS = window.BUGS || []).push(
{
  "id": "bug-007",
  "title": "Connection leak khi exception: không đóng Connection trong catch",
  "domain": "Fintech / Báo cáo merchant",
  "level": "senior",
  "severity": "P1",
  "minutes": 20,
  "story": `**Bối cảnh dự án:** Service báo cáo merchant dùng connection pool (HikariCP) để thực hiện các truy vấn báo cáo hàng tháng. Pool có kích thước cố định 10 connection. Mỗi merchant gọi monthlyReport() để lấy dữ liệu và ghi vào file.

**Sự cố:** Khi có lỗi dữ liệu (ví dụ row corrupt) trong truy vấn, exception ném ra và connection không được đóng (không có finally hoặc try-with-resources). Mỗi lỗi làm connection bị "leak" vào pool. Sau 10 lỗi, pool hết connection (active=10, idle=0, waiting=37), mọi request báo lỗi "Connection is not available" và thời gian response tăng 30s.

**Nhiệm vụ của bạn:**
1. Đọc log và xem mẫu pool state trong artifact.
2. Sửa method monthlyReport() sao cho connection luôn được trả lại cho pool dù có exception.
3. Thêm try-with-resources hoặc finally để garantize close.`,
  "artifacts": [
    {
      "name": "report-service.log",
      "lang": "text",
      "content": `14:05:22.101 ERROR ReportService : report failed merchant=M-0095 : java.lang.IllegalStateException: corrupt row id=99123
14:05:31.456 ERROR ReportService : report failed merchant=M-0095 : java.lang.IllegalStateException: corrupt row id=99123
...
14:06:10.210 WARN  HikariPool-1  : Connection leak detection triggered for conn10 on thread http-nio-8080-exec-5, stack trace follows
        at ReportService.monthlyReport(ReportService.java:21)
        at ReportService$1.run(ReportService.java:30)
        Connection is not available, request timed out after 30000ms (total=10, active=10, idle=0, waiting=37)`
    },
    {
      "name": "pool-state.txt",
      "lang": "text",
      "content": `HikariPool-1 - Pool stats (10)
total=10, active=10, idle=0, waiting=37
pending=37, avg_wait=30000ms, max_wait=30000ms
connectionTimeout=30000ms, leakDetectionThreshold=2000ms
conn0..conn9 đều đang checked out (lỗi leak), conn10 không phát sinh
pool chỉ phục vụ được request mới sau khi các connection bị trả lại`
    }
  ],
  "starter": `class ReportService {
    private final ConnectionPool pool;
    ReportService(ConnectionPool pool) { this.pool = pool; }
    String monthlyReport(String merchantId) {
        Connection c = pool.borrow();
        String data = c.query(merchantId); // may throw exception, connection not closed
        return data;
    }
}`,
  "tests": `import java.util.*;

class Connection implements AutoCloseable {
    private final ConnectionPool pool;
    private boolean closed = false;
    Connection(ConnectionPool pool) { this.pool = pool; }
    String query(String id) {
        if (id.startsWith("BAD")) throw new IllegalStateException("corrupt row");
        return "report:" + id;
    }
    public void close() { if (!closed) { closed = true; pool.release(); } }
}

class ConnectionPool {
    private final int max;
    private int active = 0;
    ConnectionPool(int max) { this.max = max; }
    Connection borrow() {
        if (active >= max) throw new IllegalStateException("Connection is not available");
        active++;
        return new Connection(this);
    }
    void release() { if (active > 0) active--; }
    int active() { return active; }
    int idle() { return max - active; }
}

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

    public static void main(String[] args) {
        ConnectionPool pool = new ConnectionPool(10);
        ReportService s = new ReportService(pool);

        // 1. báo cáo bình thường phải trả connection về pool
        check("bao_cao_binh_thuong", "report:M-1".equals(s.monthlyReport("M-1")) && pool.active() == 0,
            "báo cáo bình thường phải trả connection, active=" + pool.active());

        // 2. 10 lỗi dữ liệu không được rò rỉ connection
        for (int i = 0; i < 10; i++) {
            try { s.monthlyReport("BAD-95"); } catch (IllegalStateException e) { /* expected */ }
        }
        check("khong_leak_connection", pool.active() == 0 && pool.idle() == 10,
            "sau 10 lỗi pool phải về idle=10, active=0 (thực tế active=" + pool.active() + ", idle=" + pool.idle() + ")");

        // 3. merchant khác vẫn chạy sau 10 lỗi
        String after = null;
        try { after = s.monthlyReport("M-7"); } catch (RuntimeException e) { after = "EXC " + e.getMessage(); }
        check("merchant_khac_chay_duoc", "report:M-7".equals(after),
            "sau lỗi pool còn phải phục vụ merchant khác, thực tế " + after);

        // 4. lỗi gốc vẫn được ném ra cho controller
        boolean propagated = false;
        try { s.monthlyReport("BAD-2"); } catch (IllegalStateException e) { propagated = true; }
        check("loi_goc_duoc_nem_ra", propagated, "lỗi dữ liệu phải được ném ra cho controller (không nuốt, không đổi kiểu)");

        // 5. 200 lỗi liên tiếp vẫn không cạn pool
        for (int i = 0; i < 200; i++) {
            try { s.monthlyReport("BAD-X"); } catch (IllegalStateException e) { /* expected */ }
        }
        check("pool_ton_tai_sau_200_loi", pool.active() == 0,
            "sau 200 lỗi pool phải còn active=0, thực tế " + pool.active());

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `class ReportService {
    private final ConnectionPool pool;
    ReportService(ConnectionPool pool) { this.pool = pool; }
    String monthlyReport(String merchantId) {
        try (Connection c = pool.borrow()) {
            return c.query(merchantId);
        }
    }
}`,
  "hints": [
    "Đọc log và xem mẫu pool state trong artifact.",
    "Sửa method monthlyReport() sao cho connection luôn được trả lại cho pool dù có exception.",
    "Thêm try-with-resources hoặc finally để garantize close."
  ],
  "rootCause": `**Connection leak khi exception**: Connection không được đóng trong catch hoặc finally, dẫn đến rò rỉ pool. Mỗi lỗi làm connection không được trả lại, sau 10 lỗi pool hết connection (active=10, idle=0, waiting=37), mọi request thất bại với timeout 30s.`,
  "fix": `### Cách sửa
- Dùng try-with-resources trên Connection (hoặc finally { if (c != null) c.close(); }) để connection luôn được trả lại pool dù truy vấn thành công hay ném exception.
- Không giữ Connection ngoài phạm vi method; query và close nằm trong cùng một block.
- Nếu phải dùng try-finally thủ công, đặt close() trong finally và kiểm tra null trước khi close.

### Vì sao điều này sửa được
Connection được mượn từ pool là tài nguyên có giới hạn (10). Nếu không đóng, HikariCP coi connection vẫn đang bật và không đưa vào idle. Sau 10 lỗi, pool hết connection; request tiếp theo phải chờ đến khi timeout 30s rồi mới báo lỗi, nên cả service chậm lại kể cả khi dữ liệu bình thường. try-with-resources đảm bảo close() chạy như một finally, kể cả khi query ném exception hoặc method return sớm.

### Trên production
- Bật leak detection của HikariCP (đường dẫn chứng cứ trong artifact) và đặt threshold phù hợp; cảnh báo khi active giữ nguyên qua nhiều request.
- Giới hạn thời gian chờ connection (connectionTimeout) và timeout query (Statement.setQueryTimeout) để request không chờ vô hạn.
- Theo dõi metric active/idle/waiting và alert khi idle = 0 kéo dài.

### Phòng ngừa
- Rà soát mọi chỗ borrow/connection thủ công; ưu tiên try-with-resources hoặc abstraction (JPA/Spring) tự quản lý.
- Thêm integration test mô phỏng lỗi dữ liệu và assert pool trở về idle (như test trong bài).

> Senior tip: leak connection thường không hiện ngay mà chỉ sau hàng chục request; đặt test "sau N lỗi pool vẫn phục vụ được" là cách phát hiện sớm rẻ nhất.`,
  "related": ["jvm-005", "concurrency-007", "concurrency-003"],
  "tags": ["connection leak", "pool", "resource leak", "fintech", "bug"]
},
{
  "id": "bug-008",
  "title": "Gọi đối tác không có timeout làm thread kẹt",
  "domain": "Thương mại điện tử / Backend API",
  "level": "senior",
  "severity": "P2",
  "minutes": 25,
  "story": `**Bối cảnh dự án:** Trang quản trị của người bán hiển thị danh sách 500 đơn hàng gần nhất. Service gọi tới API bên ngoài (order service) để lấy danh sách đơn hàng và thông tin khách hàng. Để cải thiện hiệu suất, service sử dụng ExecutorService để gọi API đồng thời.

**Sự cố:** API bên ngoài đôi khi không trả response trong thời gian hợp lý (ví dụ 10 giây). Service không đặt timeout cho Future.get(), nên các thread trong pool bị block vô hạn. Khi có 200 request đồng thời, pool hết thread, và các request sau đó chờ vô hạn, gây lỗi timeout 30s cho người dùng.

**Nhiệm vụ của bạn:**
1. Đọc log và xem mô phỏng thread pool trong artifact.
2. Sửa method fetchOrders(int) sao cho mỗi call tới API có timeout (ví dụ 5 giây) và dùng bulkhead (semaphore) để giới hạn số luồng đồng thời không vượt quá 100.
3. Đảm bảo khi timeout xảy ra, service trả về danh sách rỗng hoặc thông báo lỗi thay vì block mãi mãi.`,
  "artifacts": [
    {
      "name": "apm-trace.txt",
      "lang": "text",
      "content": `2026-11-28 20:45:01.123 INFO  OrderService : fetchOrders start, limit=500
2026-11-28 20:45:01.124 INFO  OrderApiClient : call order service (id=1) - thread pool thread=15
2026-11-28 20:45:01.124 INFO  OrderApiClient : call order service (id=2) - thread pool thread=16
... (many lines)
2026-11-28 20:45:31.135 WARN  ExecutorService : pool task java.util.concurrent.FutureTask@... timed out after 5000 ms`
    }
  ],
  "starter": `class OrderService {
    private final ExecutorService executor = Executors.newCachedThreadPool(r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
    private final OrderApiClient api;
    OrderService(OrderApiClient api) { this.api = api; }
    List<Order> fetchOrders(int limit) throws Exception {
        List<CompletableFuture<Order>> futures = new ArrayList<>();
        for (int i = 0; i < limit; i++) {
            final long id = i;
            futures.add(executor.submit(() -> api.fetch(id)));
        }
        List<Order> result = new ArrayList<>();
        for (CompletableFuture<Order> f : futures) {
            result.add(f.get()); // no timeout: block nếu đối tác chậm
        }
        return result;
    }
}`,
  "tests": `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Order {
    final long id; final int customerId; final long amount;
    Order(long id, int customerId, long amount) { this.id = id; this.customerId = customerId; this.amount = amount; }
}

class OrderApiClient {
    private final Map<Long, Integer> delays;
    private final AtomicInteger inFlight = new AtomicInteger();
    private final AtomicInteger maxInFlight = new AtomicInteger();
    OrderApiClient(Map<Long, Integer> delays) { this.delays = delays; }
    Order fetch(long id) throws InterruptedException {
        int d = delays.getOrDefault(id, 0);
        int now = inFlight.incrementAndGet();
        maxInFlight.accumulateAndGet(now, Math::max);
        try {
            if (d > 0) Thread.sleep(d);
            return new Order(id, (int)(id % 100) + 1, id * 1000L);
        } finally {
            inFlight.decrementAndGet();
        }
    }
    int maxInFlight() { return maxInFlight.get(); }
}

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

    public static void main(String[] args) throws Exception {
        Map<Long, Integer> delays = new HashMap<>();
        for (long i = 0; i < 150; i++) delays.put(i, i == 0 ? 1500 : 150);
        OrderApiClient api = new OrderApiClient(delays);
        OrderService s = new OrderService(api);

        long t0 = System.currentTimeMillis();
        List<Order> result = s.fetchOrders(150);
        long elapsed = System.currentTimeMillis() - t0;

        Set<Long> ids = new HashSet<>();
        for (Order o : result) ids.add(o.id);

        check("ton_tai_bulkhead_100", api.maxInFlight() <= 100, "tối đa 100 call đồng thời, thực tế " + api.maxInFlight());
        check("bo_qua_order_cham", !ids.contains(0L), "order id=0 (chậm 1500ms) phải bị timeout bỏ qua, có " + result.size() + " order");
        check("du_kien_order_nhanh", result.size() == 149, "149 order nhanh phải còn, thực tế " + result.size());
        check("tra_ve_nhan", elapsed < 1000, "phải trả < 1000ms, thực tế " + elapsed + "ms");

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `class OrderService {
    private final ExecutorService executor = Executors.newFixedThreadPool(100, r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
    private final Semaphore bulkhead = new Semaphore(100);
    private final OrderApiClient api;
    OrderService(OrderApiClient api) { this.api = api; }
    List<Order> fetchOrders(int limit) throws Exception {
        List<CompletableFuture<Order>> futures = new ArrayList<>();
        for (int i = 0; i < limit; i++) {
            final long id = i;
            futures.add(executor.submit(() -> {
                bulkhead.acquire();
                try { return api.fetch(id); }
                finally { bulkhead.release(); }
            }));
        }
        List<Order> result = new ArrayList<>();
        for (CompletableFuture<Order> f : futures) {
            try { result.add(f.get(400, TimeUnit.MILLISECONDS)); }
            catch (TimeoutException e) { /* bỏ qua order chậm */ }
            catch (Exception e) { /* bỏ qua lỗi */ }
        }
        return result;
    }
}`,
  "hints": [
    "Đọc log và xem mô phỏng thread pool trong artifact.",
    "Sử dụng bulkhead (semaphore) để giới hạn concurrent calls tối đa 100.",
    "Thêm timeout 5 giây cho mỗi future.get() để tránh block vô hạn.",
    "Khi timeout xảy ra, trả về danh sách rỗng hoặc thông báo lỗi thay vì block mãi mãi."
  ],
  "rootCause": `**Gọi đối tác không có timeout**: API bên ngoài đôi khi chậm hơn 5 giây, service không đặt timeout cho Future.get(), dẫn đến thread pool bị block và làm cạn kiệt tài nguyên. Khi 200 request đồng thời, thread pool hết, request sau đó chờ vô hạn, gây lỗi timeout 30s cho người dùng.`,
  "fix": `### Cách sửa
- Đặt timeout cho mỗi lần gọi đối tác: dùng CompletableFuture.get(timeout, TimeUnit) hoặc HTTP client với read timeout; phần nào không có timeout thì chờ vô hạn.
- Dùng bulkhead (Semaphore) giới hạn số call đồng thời tới đối tác (ví dụ 100), giải phóng trong finally để không rò rỉ permit.
- Giới hạn thread pool theo bài toán (không dùng cached/unbounded cho lệnh gọi đối tác) và giữ thread rảnh sau khi xong.
- Khi timeout, bỏ qua order đó (hoặc trả về giá trị mặc định/lỗi) thay vì block; log cảnh báo để theo dõi.

### Vì sao điều này sửa được
Future.get() không timeout sẽ block thread tới khi đối tác trả hoặc treo mãi. Mỗi request admin chiếm một thread trong pool; khi 200 request đồng thời và nhiều đối tác chậm, pool hết thread, request sau chờ vô hạn, timeout 30s ở tầng người dùng. Timeout bounds thời gian chờ từng call; bulkhead giới hạn số call đồng thời nên dù đối tác chậm, số thread/connection bị chiếm có sàn.

### Trên production
- Đặt connect/read timeout rõ ràng cho mọi HTTP client (không mặc định vô hạn).
- Theo dõi độ trễ p95/p99 tới đối tác, số thread pool active, số permit bulkhead đang chiếm; alert khi thread pool gần đầy.
- Circuit breaker/retry có timeout để không tích lũy request chậm.

### Phòng ngừa
- Chuẩn hóa quy tắc: mọi gọi ra ngoài phải có timeout + bulkhead; review bắt buộc.
- Test tình huống đối tác chậm: assert service trả lại trong hạn mức và giới hạn đồng thời (như test trong bài).

> Senior tip: thiếu timeout là bug im lặng — hệ thống vẫn trả 200 nhưng chậm dần; đặt timeout ngắn (ví dụ 3-5s) và bulkhead theo dung lượng thread pool, không theo số request.`,
  "related": ["concurrency-004", "concurrency-013", "jvm-006"],
  "tags": ["timeout", "bulkhead", "thread pool", "concurrency", "bug"]
}
);
