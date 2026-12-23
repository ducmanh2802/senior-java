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
        List<Future<Order>> futures = new ArrayList<>();
        for (int i = 0; i < limit; i++) {
            final long id = i;
            futures.add(executor.submit(() -> api.fetch(id)));
        }
        List<Order> result = new ArrayList<>();
        for (Future<Order> f : futures) {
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
        List<Future<Order>> futures = new ArrayList<>();
        for (int i = 0; i < limit; i++) {
            final long id = i;
            futures.add(executor.submit(() -> {
                bulkhead.acquire();
                try { return api.fetch(id); }
                finally { bulkhead.release(); }
            }));
        }
        List<Order> result = new ArrayList<>();
        for (Future<Order> f : futures) {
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
},
{
  "id": "bug-009",
  "title": "Cache key thiếu tier nên khách thường thấy giá VIP",
  "domain": "Thương mại điện tử / Giá sản phẩm",
  "level": "senior",
  "severity": "P1",
  "minutes": 20,
  "story": `**Bối cảnh dự án:** Hệ thống bán lẻ trực tuyến có hơn 1 triệu sản phẩm. Mỗi sản phẩm có giá khác nhau theo hạng thành viên: VIP, THƯỜNG và MỚI. Để giảm tải cơ sở dữ liệu, đội dev dùng Spring Cache ({{@Cacheable}}) lưu giá sản phẩm vào Redis. Service pricing có method {{getPrice(productId, tier)}} trả về giá của một sản phẩm cho một hạng thành viên nhất định.

**Sự cố:** Khách hàng hạng THƯỜNG đăng nhập xem sản phẩm P-100 và bị hiển thị giá 100.000đ — đây là giá dành cho VIP. Hàng chục nghìn khách báo giá sai, và hàng chục nghìn đơn hàng bị hủy sau khi thanh toán vì giá thực cao hơn giá hiển thị. Dashboard cho thấy cache hit rate lên đến 98%, nên team cho rằng cache đang hoạt động tốt và không ngờ tới dữ liệu.

**Nhiệm vụ của bạn:**
1. Đọc log và xem trạng thái cache trong artifact.
2. Sửa {{getPrice()}} sao cho cache key chứa cả {{productId}} và {{tier}}, không chỉ {{productId}}.
3. Đảm bảo cùng sản phẩm nhưng tier khác nhận giá khác, và cùng tier gọi lại không truy vấn lại cơ sở dữ liệu.`,
  "artifacts": [
    {
      "name": "pricing-service.log",
      "lang": "text",
      "content": `2026-10-05 09:12:01 INFO  PricingController : getPrice(productId=P-100, tier=VIP) khach=C-001
2026-10-05 09:12:01 INFO  PricingService : cache miss P-100, query DB, gia VIP = 100000, luu cache key=P-100
2026-10-05 09:12:03 INFO  PricingController : getPrice(productId=P-100, tier=THUONG) khach=C-002
2026-10-05 09:12:03 INFO  PricingService : cache hit key=P-100, tra gia 100000 (VIP) khach THUONG nhan gia VIP
2026-10-05 09:12:05 WARN  PricingService : khach hang C-002 (tier THUONG) nhan gia VIP 100000 san pham P-100, gia dung phai 120000`
    },
    {
      "name": "cache-state.txt",
      "lang": "text",
      "content": "Cache: PricingCache (LinkedHashMap)\nKey chua tien hop: key = productId\nP-100 -> 100000 (gia VIP da duoc luu cache)\nKhach THUONG va khach VIP cung tra key P-100, nen nhan cung gia 100000\nSau khi sua: key phai la productId | tier, vi du P-100|VIP va P-100|THUONG"
    }
  ],
  "starter": `class PriceRepository {
    private final Map<String, Map<String, BigDecimal>> prices;
    int callCount = 0;
    PriceRepository(Map<String, Map<String, BigDecimal>> prices) { this.prices = prices; }
    BigDecimal price(String productId, String tier) {
        callCount++;
        Map<String, BigDecimal> byTier = prices.get(productId);
        return byTier == null ? BigDecimal.ZERO : byTier.get(tier);
    }
    int calls() { return callCount; }
}

class PricingService {
    private final Map<String, BigDecimal> cache = new HashMap<>();
    private final PriceRepository repo;
    PricingService(PriceRepository repo) { this.repo = repo; }
    BigDecimal getPrice(String productId, String tier) {
        String key = productId; // LOI: thieu tier trong key
        if (cache.containsKey(key)) return cache.get(key);
        BigDecimal p = repo.price(productId, tier);
        cache.put(key, p);
        return p;
    }
}`,
  "tests": `import java.math.BigDecimal;
import java.util.*;

class PriceRepository {
    private final Map<String, Map<String, BigDecimal>> prices;
    int callCount = 0;
    PriceRepository(Map<String, Map<String, BigDecimal>> prices) { this.prices = prices; }
    BigDecimal price(String productId, String tier) {
        callCount++;
        Map<String, BigDecimal> byTier = prices.get(productId);
        return byTier == null ? BigDecimal.ZERO : byTier.get(tier);
    }
    int calls() { return callCount; }
}

class PricingService {
    private final Map<String, BigDecimal> cache = new HashMap<>();
    private final PriceRepository repo;
    PricingService(PriceRepository repo) { this.repo = repo; }
    BigDecimal getPrice(String productId, String tier) {
        String key = productId; // LOI: thieu tier trong key
        if (cache.containsKey(key)) return cache.get(key);
        BigDecimal p = repo.price(productId, tier);
        cache.put(key, p);
        return p;
    }
}

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Map<String, Map<String, BigDecimal>> prices = new HashMap<>();
        Map<String, BigDecimal> p100 = new HashMap<>();
        p100.put("VIP", new BigDecimal("100000"));
        p100.put("THUONG", new BigDecimal("120000"));
        prices.put("P-100", p100);
        PriceRepository repo = new PriceRepository(prices);
        PricingService s = new PricingService(repo);

        // 1. gia dung theo tung tier
        BigDecimal vip = s.getPrice("P-100", "VIP");
        check("gia_vip_dung", vip.compareTo(new BigDecimal("100000")) == 0, "VIP phai 100000, thuc te " + vip);

        // 2. khach thuong phai nhan gia thuong, khong lay cache cua VIP
        BigDecimal thuong = s.getPrice("P-100", "THUONG");
        check("gia_thuong_dung", thuong.compareTo(new BigDecimal("120000")) == 0, "THUONG phai 120000, thuc te " + thuong);

        // 3. cung tier goi lai dung cache, khong query repo
        int c1 = repo.calls();
        s.getPrice("P-100", "VIP");
        check("cache_hit_vip", repo.calls() == c1, "cung tier goi lai phai dung cache");

        // 4. tier khac khong lay cache cua tier khac
        BigDecimal thuongLai = s.getPrice("P-100", "THUONG");
        check("khac_tier_khac_gia", thuongLai.compareTo(new BigDecimal("120000")) == 0, "tier khac phai lay gia chinh minh, thuc te " + thuongLai);

        // 5. repo chi goi cho tung cap (product, tier) duy nhat
        check("repo_goi_dung_so_lan", repo.calls() == 2, "repo chi duoc goi 2 lan, thuc te " + repo.calls());

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `class PriceRepository {
    private final Map<String, Map<String, BigDecimal>> prices;
    int callCount = 0;
    PriceRepository(Map<String, Map<String, BigDecimal>> prices) { this.prices = prices; }
    BigDecimal price(String productId, String tier) {
        callCount++;
        Map<String, BigDecimal> byTier = prices.get(productId);
        return byTier == null ? BigDecimal.ZERO : byTier.get(tier);
    }
    int calls() { return callCount; }
}

class PricingService {
    private final Map<String, BigDecimal> cache = new HashMap<>();
    private final PriceRepository repo;
    PricingService(PriceRepository repo) { this.repo = repo; }
    BigDecimal getPrice(String productId, String tier) {
        String key = productId + "|" + tier; // SUA: key phai chua tier
        if (cache.containsKey(key)) return cache.get(key);
        BigDecimal p = repo.price(productId, tier);
        cache.put(key, p);
        return p;
    }
}`,
  "hints": [
    "Xem log pricing-service.log: hai khach hang cung san pham P-100 nhan cung gia 100000, co nghia key bi trung nhau.",
    "Xem file cache-state.txt: key chi chua productId, chua co tier.",
    "Sua key trong getPrice() de chua ca productId va tier (vi du productId + \"|\" + tier).",
    "Kiem tra lai: cung tier goi lai dung cache, tier khac phai query DB va tra gia chinh xac."
  ],
  "rootCause": `### Nguyen nhan goc
Method {{getPrice()}} tao cache key chi bang {{productId}}. Ket qua: hai khach hang cung truy xuat cung mot san pham nhung thuoc tier khong nhau (VIP va THUONG) lay chung mot entry cache. Nguoi dung dau tien tien vao xac dinh gia duoc luu, nguoi thu hai nhan nhan gia sai khong biet. Day la loi rong du lieu theo nhom nguoi dung, khong phai loi cache miss.

### Du an trong artifact
pricing-service.log cho khach C-001 (tier VIP) duoc luu cache key=P-100 voi gia 100000, sau do khach C-002 (tier THUONG) tra cache hit cung key P-100 va nhan gia 100000 thay vi 120000. file cache-state.txt chung nhan key chi co productId, chua co tier.`,
  "fix": `### Cach sua
- Tao cache key bao chung hai thong tin anh huong ket qua: {{productId}} va {{tier}}. Vi du key = {{productId + "|" + tier}} (hoac SpEL: {{key = "#productId + '|' + #tier"}}).
- Chi luu va tra ve gia trong cung block kiem tra/lay cache, tranh hai luong doc nhau vao khoang trong (cache stampede) neu can them dong bo.
- Cung tier va cung productId goi lai lay duoc cache, khong query lai CSDL.

### Vai sao sua duoc
Voi key chi co productId, entry P-100 duoc ghi lan dau tien va duoc dung chung cho tat ca tier. Sau khi them tier vao key, P-100|VIP va P-100|THUONG la hai entry khac nhau, moi entry luu gia chinh xac cua tier do. Hai khach hang cung san pham nhung tier khac nen khong lay nhan gia sai.

### Tren production
- Them integration test kiem tra hai tier cung mot san pham nhan gia khac nhau (giong test trong bai).
- Gat TTL cho gia (vi du 5-10 phut) de gia cu khong duoc luu qua xa khi bo gia thay doi.
- Theo doi metric cache hit rate theo tung tier va alert neu mot tier bi nhan qua nhieu cache miss.
- Neu co nhieu instance, cache phai o Redis chung thay kep tai may de tranh moi instance luu gia khac nhau.

### Phong ngua
- Luon bao tat cac dieu kien anh huong ket qua trong cache key (tenant, tier, khu vuc, ngon ngu...).
- Code review bat buoc: moi @Cacheable moi phai danh sach toan bo tham so vao key neu co anh huong.
- Them unit test ve cache key khac nhau khi tham so khac nhau.

> Senior tip: cache sai du lieu nguy hiem hon cache chua du lieu, vi nguoi dung khong biet dang nhan thong tin sai. Luon co test xac nhan "cung key nghiep vu nhung tham so khac phai tra ket qua khac".`,
  "related": ["spring-017"],
  "tags": ["cache key", "Spring Cache", "Redis", "rong du lieu", "bug"]
},
{
  "id": "bug-010",
  "title": "Tran so int khi cong tien theo dong",
  "domain": "Tai chinh / Bao cao doanh thu",
  "level": "senior",
  "severity": "P1",
  "minutes": 20,
  "story": `**Bối cảnh dự án:** Hệ thống quản trị doanh thu có hàng trăm nghìn đơn hàng mỗi tháng. Tất cả tiền được lưu bằng đơn vị đồng (int) để tránh lỗi số thập phân. Service báo cáo có method {{totalRevenue()}} cộng tất cả đơn hàng trong tháng và trả về tổng.

**Sự cố:** Cuối tháng 10, tổng doanh thu trên báo cáo hiển thị là số âm (-1.294.967.296đ) dù tất cả đơn hàng đều có giá trị dương. Bộ lọc gian lận coi tổng âm là hoàn tiền, làm 43 đơn hàng bị đưa vào sai luồng xử lý. Tổng đối soát lệch 3.000.000.000đ so với số thực trong cơ sở dữ liệu. Điều tra thấy int trong Java chỉ biểu diễn tối đa 2.147.483.647, cộng vượt ngưỡng này không báo lỗi mà quay vòng thành số âm.

**Nhiệm vụ của bạn:**
1. Đọc log và xem tóm tắt tài chính trong artifact.
2. Sửa {{totalRevenue()}} dùng kiểu đủ rộng (long) và {{Math.addExact}} để phát hiện tràn số thay vì để số sai vào báo cáo.
3. Đảm bảo tổng trên 2 tỷ được tính đúng, và khi vượt quá mức cho phép thì báo lỗi rõ ràng.`,
  "artifacts": [
    {
      "name": "revenue-report.log",
      "lang": "text",
      "content": `2026-10-31 02:00:01 INFO  RevenueService : tong doanh thu thang 10 = -1294967296 dong (SO AM)
2026-10-31 02:00:02 WARN  FinanceService : tong am bi bo loc gian luan, 43 don hang duoc dua sai luong xu ly
2026-10-31 02:00:03 ERROR FinanceService : doi soat lech 3000000000 dong so voi thuc te trong CSDL`
    },
    {
      "name": "finance-summary.txt",
      "lang": "text",
      "content": "Tong thuc te (CSDL): 3.000.000.000 dong\nTong hien thi tren bao cao: -1.294.967.296 dong (tran int)\nChenh lech: 4.294.967.296 dong (2^32)\nNguyen nhan: int toi da 2.147.483.647, cong vuot ng quay vong thanh so am"
    }
  ],
  "starter": `class Order {
    final long id;
    final int amountInDong;
    Order(long id, int amountInDong) { this.id = id; this.amountInDong = amountInDong; }
}

class OrderRepository {
    private final List<Order> orders;
    OrderRepository(List<Order> orders) { this.orders = orders; }
    List<Order> all() { return orders; }
}

class RevenueService {
    private final OrderRepository repo;
    RevenueService(OrderRepository repo) { this.repo = repo; }
    int totalRevenue() {
        int total = 0;
        for (Order o : repo.all()) total += o.amountInDong; // LOI: tran int
        return total;
    }
}`,
  "tests": `import java.util.*;

class Order {
    final long id;
    final int amountInDong;
    Order(long id, int amountInDong) { this.id = id; this.amountInDong = amountInDong; }
}

class OrderRepository {
    private final List<Order> orders;
    OrderRepository(List<Order> orders) { this.orders = orders; }
    List<Order> all() { return orders; }
}

class RevenueService {
    private final OrderRepository repo;
    RevenueService(OrderRepository repo) { this.repo = repo; }
    int totalRevenue() {
        int total = 0;
        for (Order o : repo.all()) total += o.amountInDong; // LOI: tran int
        return total;
    }
}

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        // 1. tong nho dung int
        List<Order> nho = new ArrayList<>();
        nho.add(new Order(1, 1_000_000));
        nho.add(new Order(2, 2_000_000));
        RevenueService s1 = new RevenueService(new OrderRepository(nho));
        long t1 = s1.totalRevenue();
        check("tong_binh_thuong", t1 == 3_000_000, "tong phai 3000000, thuc te " + t1);

        // 2. tong vuot 2.147.483.647 phai duong, khong duoc thanh so am
        List<Order> lon = new ArrayList<>();
        for (int i = 0; i < 100; i++) lon.add(new Order(10 + i, 30_000_000));
        RevenueService s2 = new RevenueService(new OrderRepository(lon));
        long t2 = s2.totalRevenue();
        check("tong_khong_am", t2 > 0 && t2 == 3_000_000_000L, "tong phai duong 3000000000, thuc te " + t2);

        // 3. Math.addExact phat hien tran int -> ngoai le ro rang
        boolean phatHien = false;
        try {
            long x = Long.MAX_VALUE;
            Math.addExact(x, 1);
        } catch (ArithmeticException e) { phatHien = true; }
        check("add_exact_phat_hien_tran", phatHien, "Math.addExact phai ngoai le khi tran");

        // 4. danh sach rong tra 0
        RevenueService rong = new RevenueService(new OrderRepository(new ArrayList<>()));
        check("ds_rong_tra_0", rong.totalRevenue() == 0, "danh sach rong phai tra 0, thuc te " + rong.totalRevenue());

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `class Order {
    final long id;
    final int amountInDong;
    Order(long id, int amountInDong) { this.id = id; this.amountInDong = amountInDong; }
}

class OrderRepository {
    private final List<Order> orders;
    OrderRepository(List<Order> orders) { this.orders = orders; }
    List<Order> all() { return orders; }
}

class RevenueService {
    private final OrderRepository repo;
    RevenueService(OrderRepository repo) { this.repo = repo; }
    long totalRevenue() {
        long total = 0;
        for (Order o : repo.all()) total = Math.addExact(total, o.amountInDong); // SUA: long + phat hien tran
        return total;
    }
}`,
  "hints": [
    "Xem revenue-report.log: tong thang 10 hien thi so am -1294967296, dau hieu tran int.",
    "Xem finance-summary.txt: tong thuc te 3.000.000.000 dong, chenh lech bang 2^32.",
    "Sua totalRevenue() dung kieu long va Math.addExact() de phat hien tran.",
    "Kiem tra lai: tong 100 don x 30.000.000 phai duong 3.000.000.000, khong duoc am."
  ],
  "rootCause": `### Nguyen nhan goc
Method {{totalRevenue()}} dung kieu {{int}} de tong tien. {{int}} la so nguyen co dau 32-bit, chi bieu dien du -2.147.483.648 den 2.147.483.647. Phep cong vuot ngưỡng nay khong bao loi ma giu bit thap theo bieu dien hai bu, nen ket qua quay vong thanh so am. 100 don x 30.000.000 = 3.000.000.000 vuot ngưỡng int, ket qua thanh -1.294.967.296.

### Du an trong artifact
revenue-report.log cho tong thang 10 = -1294967296 dong (so am), finance-summary.txt chung nhan tong thuc te 3.000.000.000 dong va chenh lech 4.294.967.296 dong (2^32), trung vong quay cua int.`,
  "fix": `### Cach sua
- Doi kieu tong tu {{int}} sang {{long}} (toi da 9.223.372.036.854.775.807, du cho tong doanh thu thang).
- Dung {{Math.addExact(total, o.amountInDong)}} trong vong lap de phat hien tran so ngay lap tuc va ném {{ArithmeticException}} ro rang, thay vì de so sai luon vao bao cao.
- Neu tong xu ly quy mo lon hon long (qua 9.22 trillion), chuyen sang {{BigDecimal}}.

### Vai sao sua duoc
{{long}} co du khoang gian de luu 3.000.000.000 khong bi tran. {{Math.addExact}} buoc phep cong bao loi neu ket qua vuot kieu dich, bao cao se khong bao hien thi so am sai.

### Tren production
- Tien luu DB bang NUMERIC/DECIMAL, khong bao gio FLOAT hoac DOUBLE.
- Tong doanh thu thang tren 2 ty dong la thuc te, nen kieu int khong du.
- Them bao cao canh bao khi tong gan het kieu (vi du 90% gioi han long) de sap xep sua truoc khi tran.
- Them unit test gia tri bien: Integer.MAX_VALUE, tong sinh du 2.147.483.647, don hang am.

### Phong ngua
- Code review bat buoc: tinh tong tien/so luong lon phai dung long hoac BigDecimal, khong dung int.
- Them test loi tiep tuc voi gia tri gan gioi han kieu de bat loi tran som.

> Senior tip: tran so int la loi im lang vi Java khong bao loi. Luon tinh toan phep tien bang long/BigDecimal va co test tai bien (gia tri lon nhat kieu) trong CI.`,
  "related": ["core-041"],
  "tags": ["integer overflow", "int", "long", "Math.addExact", "money", "bug"]
},
{
  "id": "bug-011",
  "title": "Sai múi giờ khi tính hạn chót cuối ngày: khách bị đánh dấu sai trễ hạn 7 giờ",
  "domain": "Banking / Hạn chót và phạt trễ hạn",
  "level": "senior",
  "severity": "P1",
  "minutes": 25,
  "story": `**Bối cảnh dự án:** Một ngân hàng nhỏ có service chiết khấu và phạt trễ hạn cho khoản vay. Mỗi khoản vay có ngày đáo hạn; hạn chót thanh toán là 23:59:00 theo giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7). Service chạy trên container Linux múi giờ UTC. Method {{isCutoffReached(LocalDate cutoffDay)}} trả true khi đã qua hạn chót và dùng để quyết định có thu phí trễ hạn hay không.

**Sự cố:** Khách A trả khoản có hạn chót 31/12/2026 lúc 00:30 giờ Việt Nam ngày 01/01/2027 (tức 2026-12-31T17:30:00Z). Khách đã quá hạn 30 phút nhưng service đọc giờ server là 17:30 UTC ngày 31/12, so với 23:59 UTC cùng ngày nên kết luận còn 6 giờ 29 phút mới đến hạn, không thu phí trễ hạn. Khách B trả lúc 00:10 giờ Việt Nam ngày 01/01/2027 (16:10Z ngày 31/12/2026) cho hạn chót 31/12/2026; service lại thấy 16:10 UTC ngày 31/12 và kết luận còn 7 giờ 49 phút đến hạn, không phạt. Cả hai trường hợp đều quá hạn theo giờ Việt Nam nhưng hệ thống báo còn hạn, thiệt cho ngân hàng. Ngược lại, nếu hạn chót được đặt vào đầu ngày (00:00) thì việc lệch 7 giờ có thể khiến khách bị phạt khi chưa đến hạn; với hạn 23:59 thì mặt phổ biến là bỏ sót phí trễ hạn. Dashboard đối soát thấy 128 hồ sơ trong tháng có trạng thái trễ hạn sai (37 khoản không bị thu phí dù đã quá hạn và 91 khoản bị phạt khi chưa đến hạn trong các ca có hạn đầu ngày) — số liệu minh hoạ, không phải số thật.

**Nhiệm vụ của bạn:**
1. Đọc log và cấu hình deployment trong artifact để xác định server dùng UTC còn nghiệp vụ dùng Asia/Ho_Chi_Minh.
2. Sửa {{isCutoffReached}} để lấy mốc thời gian theo Asia/Ho_Chi_Minh, không dùng UTC cho logic hạn chót.
3. Giữ {{Clock}} được inject để test cố định; thêm test cho mốc 23:59:00 và 00:00:01 cùng ngày, và chạy test với Clock zone UTC để chứng minh service không phụ thuộc múi giờ của Clock.`,
  "artifacts": [
    {
      "name": "cutoff-service.log",
      "lang": "text",
      "content": `2027-01-01 00:30:05.123 +07:00 INFO  CutoffService : payment id=8812 due=2026-12-31 serverLocal=2026-12-31T17:30:05Z businessLocal=2027-01-01T00:30:05+07:00 cutoff=2026-12-31T23:59:00
2027-01-01 00:30:05.124 INFO  CutoffService : decision=NOT_LATE reason=server_utc_before_cutoff
2027-01-01 00:31:10.001 +07:00 WARN  CutoffService : mismatch count=37 in batch 2026-12-31, examples payment 00:10+07:00 and 00:30+07:00
2027-01-01 00:31:12.002 +07:00 ERROR CutoffService : reconciliation late-fee mismatch 128/120000 (0.106%)`
    },
    {
      "name": "deployment.txt",
      "lang": "text",
      "content": `Host: api-prod-01
OS timezone: UTC (timedatectl set-timezone UTC)
Container TZ: UTC
Java default zone: UTC (-Duser.timezone=UTC)
Business rule: cutoff 23:59:00 Asia/Ho_Chi_Minh (UTC+7, no DST)
Code path: CutoffService.isCutoffReached(LocalDate) uses ZoneId.of("UTC")
Expected: compare Instant.atZone(Asia/Ho_Chi_Minh) to cutoffDay.atTime(23:59) in Asia/Ho_Chi_Minh`
    }
  ],
  "starter": `class CutoffService {
    private final Clock clock;
    private final ZoneId businessZone = ZoneId.of("Asia/Ho_Chi_Minh");

    CutoffService(Clock clock) { this.clock = clock; }

    boolean isCutoffReached(LocalDate cutoffDay) {
        Instant now = clock.instant();
        LocalDateTime serverNow = now.atZone(ZoneId.of("UTC")).toLocalDateTime(); // LỖI: server UTC, không phải giờ Việt Nam
        LocalDateTime cutoff = cutoffDay.atTime(LocalTime.of(23, 59));
        return serverNow.isAfter(cutoff);
    }
}`,
  "tests": `import java.time.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

    public static void main(String[] args) {
// 1. 00:30 GMT+7 ngày 01/01/2027 (17:30Z 31/12/2026) đã quá hạn chót 23:59 ngày 31/12/2026
        Clock c1 = Clock.fixed(Instant.parse("2026-12-31T17:30:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
        check("late_by_vn_time", new CutoffService(c1).isCutoffReached(LocalDate.of(2026, 12, 31)),
            "00:30 GMT+7 trên 01/01/2027 phải sau 23:59 ngày 31/12/2026");

        // 2. 22:00 GMT+7 ngày 31/12/2026 (15:00Z) chưa tới hạn chót
        Clock c2 = Clock.fixed(Instant.parse("2026-12-31T15:00:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
        check("before_cutoff_vn_time", !new CutoffService(c2).isCutoffReached(LocalDate.of(2026, 12, 31)),
            "22:00 GMT+7 trên 31/12/2026 phải trước 23:59");

        // 3. đúng 23:59:00 GMT+7 (16:59:00Z) chưa sau hạn chót
        Clock c3 = Clock.fixed(Instant.parse("2026-12-31T16:59:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
        check("exact_cutoff", !new CutoffService(c3).isCutoffReached(LocalDate.of(2026, 12, 31)),
            "23:59:00 GMT+7 không được coi là đã quá hạn");

        // 4. 00:10 GMT+7 ngày 01/01/2027 (17:10Z 31/12/2026) đã quá hạn
        Clock c4 = Clock.fixed(Instant.parse("2026-12-31T17:10:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
        check("late_after_midnight", new CutoffService(c4).isCutoffReached(LocalDate.of(2026, 12, 31)),
            "00:10 GMT+7 ngày 01/01/2027 phải sau hạn chót 31/12/2026");

        // 5. 23:58 GMT+7 (16:58Z) chưa quá hạn
        Clock c5 = Clock.fixed(Instant.parse("2026-12-31T16:58:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
        check("2358_before_cutoff", !new CutoffService(c5).isCutoffReached(LocalDate.of(2026, 12, 31)),
            "23:58 GMT+7 phải trước 23:59");

        // 6. Clock zone UTC nhưng instant cùng mốc: kết quả vẫn theo Asia/Ho_Chi_Minh
        Clock c6 = Clock.fixed(Instant.parse("2026-12-31T17:30:00Z"), ZoneId.of("UTC"));
        check("clock_utc_uses_vn", new CutoffService(c6).isCutoffReached(LocalDate.of(2026, 12, 31)),
            "với instant 17:30Z, 00:30 GMT+7 ngày 01/01/2027 phải sau hạn chót 31/12/2026");

        // 7. ngày khác: 00:30 GMT+7 ngày 02/01/2027 với hạn chót 01/01/2027
        Clock c7 = Clock.fixed(Instant.parse("2027-01-01T17:30:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));
        check("different_day", new CutoffService(c7).isCutoffReached(LocalDate.of(2027, 1, 1)),
            "00:30 GMT+7 trên 02/01/2027 phải sau 23:59 ngày 01/01/2027");

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `class CutoffService {
    private final Clock clock;
    private final ZoneId businessZone = ZoneId.of("Asia/Ho_Chi_Minh");

    CutoffService(Clock clock) { this.clock = clock; }

    boolean isCutoffReached(LocalDate cutoffDay) {
        Instant now = clock.instant();
        LocalDateTime businessNow = now.atZone(businessZone).toLocalDateTime();
        LocalDateTime cutoff = cutoffDay.atTime(LocalTime.of(23, 59));
        return businessNow.isAfter(cutoff);
    }
}`,
  "hints": [
    "Đọc cutoff-service.log: cùng một payment có serverLocal 17:30Z và businessLocal 00:30+07:00, nhưng decision dùng serverLocal so với cutoff 23:59.",
    "Đọc deployment.txt: -Duser.timezone=UTC và code dùng ZoneId.of(\"UTC\"), còn business rule ghi Asia/Ho_Chi_Minh.",
    "Đổi thành now.atZone(ZoneId.of(\"Asia/Ho_Chi_Minh\")).toLocalDateTime() và so với cutoffDay.atTime(23:59) trong cùng múi giờ.",
    "Chạy lại test; test 1, 4, 6, 7 phải pass và test 2, 3, 5 vẫn phải pass (biên 23:59:00 không được coi là quá hạn)."
  ],
  "rootCause": `**Tóm tắt:** Code so mốc "hiện tại" ở UTC với hạn chót 23:59 của ngày đáo hạn, trong khi hạn chót phải theo Asia/Ho_Chi_Minh; lệch 7 giờ làm quyết định trễ hạn sai.

### Nguyên nhân gốc
{{isCutoffReached}} lấy {{clock.instant()}} rồi ép vào {{ZoneId.of("UTC")}} trước khi so với mốc 23:59:00 của ngày đáo hạn. Mốc cut-off được tính trên calendar của ngày đáo hạn nhưng không kèm múi giờ, nên code so hai thứ ở hai hệ quy chiếu khác nhau: UTC cho "hiện tại", Việt Nam cho "hạn chót". Múi giờ Việt Nam là UTC+7 và không có DST, nên lệch đúng 7 giờ. Khi khách trả sau 23:59:00 giờ Việt Nam nhưng trước 23:59:00 UTC cùng ngày (tức từ 00:00 đến 06:59 giờ Việt Nam ngày kế tiếp), code thấy "chưa đến hạn" và không thu phí trễ hạn; khi hạn chót nằm ở đầu ngày, chiều ngược lại có thể thu phí sai.

### Dẫn chứng trong artifact
cutoff-service.log ghi serverLocal=2026-12-31T17:30:05Z và businessLocal=2027-01-01T00:30:05+07:00 cho cùng một payment, nhưng decision dùng serverLocal so với cutoff=2026-12-31T23:59:00. deployment.txt cho thấy -Duser.timezone=UTC và code dùng ZoneId.of("UTC"), trong khi business rule ghi Asia/Ho_Chi_Minh. Chênh 7 giờ làm mốc so sánh lệch; dòng mismatch count=37 cho thấy lỗi không phải một lần mà lặp trong batch.

### Vì sao đây là bug production, không phải test
Hệ thống vẫn trả 200 và không có exception; chỉ trạng thái "trễ hạn" sai. Ngân hàng thu/missing phí trễ hạn và báo cáo đối soát lệch, mà lệch ở mốc biên thường chỉ lộ khi có giao dịch đúng sau nửa đêm. Bug không phụ thuộc máy cá nhân: container production cố hữu UTC, code cố hữu ZoneId.of("UTC"), nên mọi môi trường giống deployment đều sai theo cùng cách.

### Cách sửa
- Trong {{isCutoffReached}}, lấy {{Instant now = clock.instant()}} rồi dùng {{now.atZone(ZoneId.of("Asia/Ho_Chi_Minh")).toLocalDateTime()}} so với {{cutoffDay.atTime(LocalTime.of(23, 59))}}. Cả hai đều là LocalDateTime trong cùng múi giờ nghiệp vụ, nên phép so sánh đúng.
- Bỏ {{ZoneId.of("UTC")}} (và {{ZoneId.systemDefault()}}) khỏi logic hạn chót. Nếu cần log theo UTC, chuyển ở tầng hiển thị, không đụng vào quyết định nghiệp vụ.
- Không so sánh {{LocalDateTime}} của hai múi giờ khác nhau. Nếu buộc phải dùng {{Instant}}, so hai {{Instant}} sau khi đã quy về múi giờ hoặc so trực tiếp {{Instant}} với cut-off Instant tính bằng {{cutoffDay.atStartOfDay(ZoneId.of("Asia/Ho_Chi_Minh")).toInstant()}} (cùng một trục thời gian).
- Giữ {{Clock}} qua constructor và inject {{Clock.fixed}} trong test; không gọi {{LocalDateTime.now()}} rảnh rỗi ở method quyết định. Test phải chạy với Clock zone UTC để chứng minh service không phụ thuộc zone của Clock, chỉ dùng ZoneId nghiệp vụ.
- Thêm test cho mốc biên: 23:59:00 (chưa quá), 23:59:01 (quá), 00:00:00 ngày kế tiếp (quá), và một mốc 00:30 giờ Việt Nam với Clock zone UTC. Kiểm tra cả ngày cuối tháng và năm nhuận nếu logic dùng calendar.

### Vì sao sửa đúng
Hai mốc giờ phải ở cùng hệ quy chiếu mới so sánh có nghĩa. {{LocalDateTime}} không có múi giờ, nó chỉ là ngày giờ trên đồng hồ; so một LocalDateTime UTC với một LocalDateTime Việt Nam là so hai con số khác bản chất. Khi cả hai tính bằng giờ Việt Nam, 00:30 ngày 01/01/2027 là sau 23:59:00 ngày 31/12/2026, đúng với thực tế khách trả muộn. Việc dùng {{Clock}} giúp test cố định thời gian và tránh phụ thuộc máy chạy; ZoneId nghiệp vụ nên là hằng số khai báo ngay trong service hoặc inject từ cấu hình, không lấy từ {{ZoneId.systemDefault()}} vì container có thể là UTC.

### Trên production
- Đặt múi giờ nghiệp vụ ở một chút (hằng số/bean cấu hình) và dùng cho mọi ranh giới ngày: cut-off báo cáo, đối soát, phạt trễ hạn, lịch nhắc. Log có thể ghi UTC nhưng kèm offset để đối chiếu.
- Với PostgreSQL, lưu thời điểm bằng timestamptz (Instant/OffsetDateTime) và chỉ chuyển sang múi giờ Việt Nam khi tính ranh giới nghiệp vụ; không so chuỗi ngày giờ không múi giờ.
- Nếu job chạy theo giờ Việt Nam, khai báo zone rõ ràng cho scheduler (ví dụ @Scheduled cron có zone Asia/Ho_Chi_Minh hoặc cron của scheduler có timezone), đừng tin múi giờ mặc định của JVM.
- Theo dõi số ca "mốc biên" và cảnh báo nếu service đổi zone cấu hình; thêm test integration với Clock.fixed tại 23:59:00, 23:59:59, 00:00:00.

### Phòng ngừa
- Code review: mọi phép so sánh thời gian phải nêu rõ múi giờ; cấm so LocalDateTime khác zone. Thêm rule/CI checklist và một test "zone mặc định không ảnh hưởng kết quả".
- Dùng types có ngữ cảnh: {{Instant}} cho thời điểm lưu truyền, {{ZonedDateTime}} cho logic có múi giờ, {{LocalDate}} cho chỉ ngày (sinh nhật, ngày hợp đồng) khi không cần giờ.
- Viết test tại các mốc 23:59:00/23:59:59/00:00:00 cho nhiều múi giờ, kể cả múi giờ có DST, vì công thức sai chỉ lộ ở biên.
- Theo dõi metric late-fee mismatch và reconciliation hằng ngày; alert khi tỷ lệ lệch vượt ngưỡng, không chờ khách khiếu nại.

> Senior tip: bug timezone thường không gây exception, nó chỉ làm sai quyết định ở mốc biên; hãy viết test với Clock.fixed tại 23:59:00 và 00:00:01 theo đúng múi giờ nghiệp vụ, và quy tắc "không so LocalDateTime khác zone" vào review.`,
  "fix": `**Tóm tắt:** Dùng {{Instant}} của {{Clock}}, chuyển sang {{ZoneId.of("Asia/Ho_Chi_Minh")}} rồi so với 23:59:00 trong cùng múi giờ; bỏ mọi {{ZoneId.of("UTC")}} trong logic hạn chót.

### Cách sửa
- Trong {{isCutoffReached}}, lấy {{Instant now = clock.instant()}} rồi dùng {{now.atZone(ZoneId.of("Asia/Ho_Chi_Minh")).toLocalDateTime()}} so với {{cutoffDay.atTime(LocalTime.of(23, 59))}}. Cả hai đều là LocalDateTime trong cùng múi giờ nghiệp vụ, nên phép so sánh đúng.
- Bỏ {{ZoneId.of("UTC")}} (và {{ZoneId.systemDefault()}}) khỏi logic hạn chót. Nếu cần log theo UTC, chuyển ở tầng hiển thị, không đụng vào quyết định nghiệp vụ.
- Không so sánh {{LocalDateTime}} của hai múi giờ khác nhau. Nếu buộc phải dùng {{Instant}}, so hai {{Instant}} sau khi đã quy về múi giờ hoặc so trực tiếp {{Instant}} với cut-off Instant tính bằng {{cutoffDay.atStartOfDay(ZoneId.of("Asia/Ho_Chi_Minh")).toInstant()}} (cùng một trục thời gian).
- Giữ {{Clock}} qua constructor và inject {{Clock.fixed}} trong test; không gọi {{LocalDateTime.now()}} rảnh rỗi ở method quyết định. Test phải chạy với Clock zone UTC để chứng minh service không phụ thuộc zone của Clock, chỉ dùng ZoneId nghiệp vụ.
- Thêm test cho mốc biên: 23:59:00 (chưa quá), 23:59:01 (quá), 00:00:00 ngày kế tiếp (quá), và một mốc 00:30 giờ Việt Nam với Clock zone UTC. Kiểm tra cả ngày cuối tháng và năm nhuận nếu logic dùng calendar.

### Vì sao sửa đúng
Hai mốc giờ phải ở cùng hệ quy chiếu mới so sánh có nghĩa. {{LocalDateTime}} không có múi giờ, nó chỉ là ngày giờ trên đồng hồ; so một LocalDateTime UTC với một LocalDateTime Việt Nam là so hai con số khác bản chất. Khi cả hai tính bằng giờ Việt Nam, 00:30 ngày 01/01/2027 là sau 23:59:00 ngày 31/12/2026, đúng với thực tế khách trả muộn. Việc dùng {{Clock}} giúp test cố định thời gian và tránh phụ thuộc máy chạy; ZoneId nghiệp vụ nên là hằng số khai báo ngay trong service hoặc inject từ cấu hình, không lấy từ {{ZoneId.systemDefault()}} vì container có thể là UTC.

### Trên production
- Đặt múi giờ nghiệp vụ ở một chút (hằng số/bean cấu hình) và dùng cho mọi ranh giới ngày: cut-off báo cáo, đối soát, phạt trễ hạn, lịch nhắc. Log có thể ghi UTC nhưng kèm offset để đối chiếu.
- Với PostgreSQL, lưu thời điểm bằng timestamptz (Instant/OffsetDateTime) và chỉ chuyển sang múi giờ Việt Nam khi tính ranh giới nghiệp vụ; không so chuỗi ngày giờ không múi giờ.
- Nếu job chạy theo giờ Việt Nam, khai báo zone rõ ràng cho scheduler (ví dụ @Scheduled cron có zone Asia/Ho_Chi_Minh hoặc cron của scheduler có timezone), đừng tin múi giờ mặc định của JVM.
- Theo dõi số ca "mốc biên" và cảnh báo nếu service đổi zone cấu hình; thêm test integration với Clock.fixed tại 23:59:00, 23:59:59, 00:00:00.

### Phòng ngừa
- Code review: mọi phép so sánh thời gian phải nêu rõ múi giờ; cấm so LocalDateTime khác zone. Thêm rule/CI checklist và một test "zone mặc định không ảnh hưởng kết quả".
- Dùng types có ngữ cảnh: {{Instant}} cho thời điểm lưu truyền, {{ZonedDateTime}} cho logic có múi giờ, {{LocalDate}} cho chỉ ngày (sinh nhật, ngày hợp đồng) khi không cần giờ.
- Viết test tại các mốc 23:59:00/23:59:59/00:00:00 cho nhiều múi giờ, kể cả múi giờ có DST, vì công thức sai chỉ lộ ở biên.
- Theo dõi metric late-fee mismatch và reconciliation hằng ngày; alert khi tỷ lệ lệch vượt ngưỡng, không chờ khách khiếu nại.

> Senior tip: bug timezone thường không gây exception, nó chỉ làm sai quyết định ở mốc biên; hãy viết test với Clock.fixed tại 23:59:00 và 00:00:01 theo đúng múi giờ nghiệp vụ, và quy tắc "không so LocalDateTime khác zone" vào review.`,
  "related": ["core-013", "modern-020"],
  "tags": ["timezone", "Clock", "Asia/Ho_Chi_Minh", "cutoff", "late fee", "bug"]
},
{
  "id": "bug-012",
  "title": "Double-checked locking thiếu volatile: instance nửa xây và tạo 2 singleton",
  "domain": "Backend / Singleton và Java Memory Model",
  "level": "senior",
  "severity": "P1",
  "minutes": 25,
  "story": `**Bối cảnh dự án:** Hệ thống thanh toán dùng class {{Config}} chứa endpoint và token của service đối tác. Team cần một instance duy nhất dùng chung cho toàn app nhưng không muốn khởi tạo nặng lúc startup. Code dùng lazy singleton với double-checked locking (DCL): kiểm tra null ngoài {{synchronized}}, kiểm tra lại bên trong khóa, rồi gán {{instance = new Config(...)}}. Field {{instance}} khai báo private static nhưng không {{volatile}}.

**Sự cố:** Trên AWS Graviton (ARM, JDK 17), sau vài ngày log xuất hiện {{NullPointerException}} tại {{Config.endpoint.length()}} 1-2 lần/ngày, không tái hiện ở CI trên x86. Thread dump cho thấy {{Config}} không null nhưng field bên trong vẫn null/0: luồng đọc thấy tham chiếu đã được gán trước khi constructor chạy xong. Counter trong code cho thấy trong một vài lần khởi động đầu, có 2 instance được tạo vì hai luồng cùng đi vào vùng lazy. Một lần deployment mới có 2 bộ token cache, gây log trùng và đôi khi token cũ còn được dùng. Điều tra cho thấy hai luồng vào cùng lúc ngay sau khi app nhận request đầu tiên; -XX:+PrintAssembly cho thấy JIT tái lập thứ tự ghi.

**Nhiệm vụ của bạn:**
1. Đọc log và thread dump để xác định dấu hiệu "object nửa xây" và counter instance > 1.
2. Giải thích tại sao thiếu {{volatile}} làm DCL sai theo Java Memory Model, gồm ba bước của {{new Config()}} và happens-before.
3. Sửa bằng holder idiom, enum singleton, hoặc DCL có {{volatile}}; đảm bảo luồng đầu tiên vẫn lazy và mọi luồng nhận cùng một instance, counter instance = 1.`,
  "artifacts": [
    {
      "name": "startup.log",
      "lang": "text",
      "content": `2026-11-02 08:14:02.111 INFO  Config : creating instance endpoint=https://partner.example.com
2026-11-02 08:14:02.112 ERROR ApiClient : NPE at Config.endpoint.length() thread=http-nio-8080-exec-7
2026-11-02 08:14:02.113 INFO  Config : creating instance endpoint=https://partner.example.com thread=http-nio-8080-exec-8
2026-11-02 08:14:02.114 INFO  Config : counter=2 after first requests`
    },
    {
      "name": "thread-dump.txt",
      "lang": "text",
      "content": `"http-nio-8080-exec-7" #42 runtime daemon ... Config.get(Config.java:22) -> Config.endpoint()
"http-nio-8080-exec-8" #43 runtime daemon ... Config.get(Config.java:18) -> Config.get(Config.java:24)
No deadlock: both threads are not blocked on the same monitor; counter=2, instance non-null but endpoint=null`
    }
  ],
  "starter": `class Config {
    private static Config instance;
    private static int creations;
    private final String endpoint;
    private final String token;

    private Config(String endpoint, String token) {
        this.endpoint = endpoint;
        this.token = token;
        creations++;
    }

    static Config get() {
        if (instance == null) {
            synchronized (Config.class) {
                if (instance == null) {
                    instance = new Config("https://partner.example.com", "tok_test");
                }
            }
        }
        return instance;
    }

    static int creations() { return creations; }
    String endpoint() { return endpoint; }
    String token() { return token; }
}`,
  "tests": `import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.*;
import java.util.concurrent.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

// DCL thiếu volatile không tái hiện ổn định trên x86/CI, nên test có stress đa luồng
        // cùng kiểm tra cấu trúc publish: mọi static field kiểu Config phải volatile, hoặc không có
        // (holder idiom/enum) thì chấp nhận.
        static boolean safeSingleton() {
            if (Config.class.isEnum()) return true;
            List<Field> staticConfigFields = new ArrayList<>();
            for (Field f : Config.class.getDeclaredFields()) {
                if (Modifier.isStatic(f.getModifiers()) && f.getType() == Config.class) staticConfigFields.add(f);
            }
            if (staticConfigFields.isEmpty()) return true; // holder idiom: instance nằm trong class con
            for (Field f : staticConfigFields) {
                if (!Modifier.isVolatile(f.getModifiers())) return false;
            }
            return true;
        }

    public static void main(String[] args) throws Exception {
        Config a = Config.get();
        Config b = Config.get();
        check("sequential_one_instance", a == b && Config.creations() == 1,
            "gọi 2 lần phải cùng 1 instance, creations=" + Config.creations());

        int threads = 16;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CyclicBarrier barrier = new CyclicBarrier(threads);
        Config[] results = new Config[threads];
        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            final int idx = i;
            futures.add(pool.submit(() -> {
                barrier.await();
                results[idx] = Config.get();
                return null;
            }));
        }
        for (Future<?> f : futures) f.get(5, TimeUnit.SECONDS);
        pool.shutdown();
        pool.awaitTermination(5, TimeUnit.SECONDS);

        boolean same = true;
        for (Config c : results) if (c != a) same = false;
        check("concurrent_one_instance", same && Config.creations() == 1,
            "mọi luồng phải cùng 1 instance, creations=" + Config.creations());

        check("volatile_or_holder", safeSingleton(),
            "field instance phải volatile, hoặc dùng holder idiom/enum (hiện không có cơ chế publish an toàn)");

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `class Config {
    private static int creations;
    private final String endpoint;
    private final String token;

    private Config(String endpoint, String token) {
        this.endpoint = endpoint;
        this.token = token;
        creations++;
    }

    static Config get() { return Holder.INSTANCE; }

    private static class Holder {
        private static final Config INSTANCE = new Config("https://partner.example.com", "tok_test");
    }

    static int creations() { return creations; }
    String endpoint() { return endpoint; }
    String token() { return token; }
}`,
  "hints": [
    "Đọc startup.log: có 2 dòng creating instance và counter=2, cùng lúc với NPE ở Config.endpoint.length().",
    "Đọc thread-dump.txt: không phải deadlock; hai luồng cùng gọi Config.get và thấy instance non-null nhưng endpoint null.",
    "Giải thích new Config() gồm cấp phát, constructor, gán tham chiếu; thiếu volatile cho phép JIT/CPU xếp lại và luồng đọc thấy tham chiếu sớm.",
    "Sửa bằng holder idiom (static nested class với static final INSTANCE) hoặc enum; nếu giữ DCL thì thêm volatile. Chạy lại test: cả 3 case phải pass."
  ],
  "rootCause": `**Tóm tắt:** DCL thiếu volatile: {{new Config()}} gồm cấp phát, chạy constructor và gán tham chiếu; JIT/CPU có thể đưa lần gán tham chiếu lên trước constructor, luồng khác thấy instance non-null nhưng object chưa khởi tạo đầy đủ. {{synchronized}} chỉ bảo vệ vùng trong khóa; luồng đọc nhanh ngoài khóa không có happens-before với lần ghi, nên không được tin object đã hoàn thiện.

### Nguyên nhân gốc
{{new Config()}} gồm ba việc: cấp phát bộ nhớ (field mặc định null), chạy constructor gán endpoint/token, rồi gán tham chiếu vào static {{instance}}. JMM cho phép JIT/CPU xếp lại các ghi trong phạm vi an toàn cho thread hiện tại; thread A có thể thấy tham chiếu đã ghi nhưng endpoint/token chưa gán. Thread B vào nhanh, đọc {{instance != null}} ngoài khóa, bỏ qua synchronized và trả về object "nửa xây"; khi gọi endpoint() thì NPE hoặc giá trị cũ.

{{volatile}} trên instance tạo quan hệ happens-before: lần gán volatile nằm sau constructor trong thứ tự chương trình, và lần đọc volatile thấy mọi ghi trước đó; hoặc dùng holder idiom/enum để JVM lo khởi tạo class đúng một lần và publish an toàn. Nếu chỉ thiếu volatile nhưng vẫn có kiểm tra thứ hai trong khóa, luồng vào khóa vẫn thấy ghi qua monitor; bug lộ ở đường nhanh (không khóa) và trên CPU/JIT yếu, nên khó tái hiện. Counter = 2 trong artifact cho thấy có trường hợp hai luồng tạo instance, không chỉ NPE.

### Dẫn chứng trong artifact
startup.log có dòng creating instance cho executor-7 và executor-8 cách nhau 1ms, sau đó NPE tại Config.endpoint.length() và counter=2. thread-dump.txt cho thấy cả hai luồng trong Config.get, không bị block trên cùng monitor; dòng cuối nêu instance non-null nhưng endpoint null. Đây là dấu hiệu publish không an toàn, không phải deadlock.

### Vì sao bug này khó tái hiện
Lỗi nằm ở mô hình bộ nhớ, không phải logic: trên nhiều CPU/JDK và một lần chạy, đường nhanh vẫn đọc đúng giá trị, nên test đơn luồng pass. Nó lộ khi hai luồng cùng vào vùng lazy và JIT/CPU xếp lại ghi, thường trên ARM hoặc khi JIT đã tối ưu. Vì vậy test phải có cả stress đa luồng và kiểm tra cấu trúc publish (volatile/holder), không chỉ chờ lỗi ngẫu nhiên.

### Cách sửa
- Phương án khuyên dùng: holder idiom. Đặt instance trong class static lồng riêng, ví dụ private static class Holder { private static final Config INSTANCE = new Config(...); } và get() trả Holder.INSTANCE. JVM chỉ khởi tạo Holder khi lần get đầu tiên đọc INSTANCE, nên vẫn lazy; class initialization lock của JVM đảm bảo một lần và publish an toàn cho mọi thread.
- Phương án enum: enum Config { INSTANCE; ... } — đơn giản, chống reflection/serialization, nhưng không cho phép constructor/field phức tạp tuỳ thiết kế và không lazy theo câu chuyện nghiệp vụ (khởi tạo khi class được dùng).
- Nếu giữ DCL: private static volatile Config instance; đọc vào local, kiểm tra null ngoài khóa, rồi synchronized (Config.class) kiểm tra lại và gán. Bỏ quên volatile là bug chính; volatile không làm ++ nguyên tử, nhưng ở đây chỉ cần publish một tham chiếu.
- Giữ counter instance để test; với holder idiom counter tăng khi Holder khởi tạo (lần get đầu), với volatile DCL tăng mỗi lần new nhưng thực tế chỉ một lần. Test chấp nhận cả hai dạng đúng, không hard-code cấu trúc.

### Vì sao sửa đúng
Holder idiom tận dụng class initialization lock: JVM đảm bảo static initializer của Holder chạy đúng một lần, và kết quả được publish an toàn (happens-before) cho mọi thread đọc sau đó. Nhờ đó get() không cần synchronized trên đường nóng và không cần volatile. Enum dùng cơ chế tương tự của JVM cho enum constants, đồng thời chặn reflection/serialization tạo bản sao. DCL có volatile giữ được thiết kế cũ: volatile đọc/ghi tạo quan hệ happens-before, và thứ tự program trong cùng thread đảm bảo constructor xong trước khi gán tham chiếu volatile; luồng đọc volatile thấy instance non-null thì thấy toàn bộ object đã khởi tạo.

### Trên production
- Chọn một công cụ quản lý bean thay vì tự viết singleton nếu đã có Spring/DI: khai báo bean singleton đúng scope và để container lo lifecycle; cấm DCL thủ công trong code mới.
- Nếu buộc tự viết, chuẩn hóa holder idiom hoặc enum trong style guide; grep review bắt buộc volatile khi thấy pattern instance null check + synchronized.
- Không khởi tạo nặng (I/O, load config từ mạng) trong static initializer/holder: lỗi một lần là ExceptionInInitializerError rồi NoClassDefFoundError, app fail sớm. Tách load ra lazy theo nhu cầu hoặc dùng bean với retry.
- Theo dõi counter instance và số lần tạo; alert nếu > 1 trên cùng app, và log khi có nhiều classloader nạp Config (app server có thể tạo 2 singleton nếu class bị nạp 2 lần).

### Phòng ngừa
- Test đa luồng với CyclicBarrier/ExecutorService, đếm instance và kiểm tra cùng tham chiếu; kèm test cấu trúc "volatile hoặc holder/enum" để bắt lỗi khi ai đó gỡ volatile.
- Tránh static mutable field dùng làm cache không có đồng bộ; nếu cần cache, dùng ConcurrentHashMap/Caffeine hoặc khóa đúng.
- Ghi rõ trong tài liệu: DCL chỉ đúng khi field volatile, và chỉ dùng cho lazy singleton đơn giản; ưu tiên framework/DI.

> Senior tip: bug "object nửa xây" hiếm khi tái hiện trên x86/CI nên dễ bị coi là flaky; hãy chạy stress đa luồng nhiều lần, kiểm tra counter và dùng structural test cho volatile/holder, đồng thời chuẩn hóa DI thay vì tự viết singleton.`,
  "fix": `**Tóm tắt:** Bỏ DCL thủ công và dùng holder idiom (class tĩnh lồng với static final INSTANCE) hoặc enum singleton; nếu giữ DCL thì khai báo private static volatile Config instance. Cả hai đều đảm bảo một instance và publish an toàn, đồng thời vẫn lazy (holder chỉ khởi tạo khi get được gọi).

### Cách sửa
- Phương án khuyên dùng: holder idiom. Đặt instance trong class static lồng riêng, ví dụ private static class Holder { private static final Config INSTANCE = new Config(...); } và get() trả Holder.INSTANCE. JVM chỉ khởi tạo Holder khi lần get đầu tiên đọc INSTANCE, nên vẫn lazy; class initialization lock của JVM đảm bảo một lần và publish an toàn cho mọi thread.
- Phương án enum: enum Config { INSTANCE; ... } — đơn giản, chống reflection/serialization, nhưng không cho phép constructor/field phức tạp tuỳ thiết kế và không lazy theo câu chuyện nghiệp vụ (khởi tạo khi class được dùng).
- Nếu giữ DCL: private static volatile Config instance; đọc vào local, kiểm tra null ngoài khóa, rồi synchronized (Config.class) kiểm tra lại và gán. Bỏ quên volatile là bug chính; volatile không làm ++ nguyên tử, nhưng ở đây chỉ cần publish một tham chiếu.
- Giữ counter instance để test; với holder idiom counter tăng khi Holder khởi tạo (lần get đầu), với volatile DCL tăng mỗi lần new nhưng thực tế chỉ một lần. Test chấp nhận cả hai dạng đúng, không hard-code cấu trúc.

### Vì sao sửa đúng
Holder idiom tận dụng class initialization lock: JVM đảm bảo static initializer của Holder chạy đúng một lần, và kết quả được publish an toàn (happens-before) cho mọi thread đọc sau đó. Nhờ đó get() không cần synchronized trên đường nóng và không cần volatile. Enum dùng cơ chế tương tự của JVM cho enum constants, đồng thời chặn reflection/serialization tạo bản sao. DCL có volatile giữ được thiết kế cũ: volatile đọc/ghi tạo quan hệ happens-before, và thứ tự program trong cùng thread đảm bảo constructor xong trước khi gán tham chiếu volatile; luồng đọc volatile thấy instance non-null thì thấy toàn bộ object đã khởi tạo.

### Trên production
- Chọn một công cụ quản lý bean thay vì tự viết singleton nếu đã có Spring/DI: khai báo bean singleton đúng scope và để container lo lifecycle; cấm DCL thủ công trong code mới.
- Nếu buộc tự viết, chuẩn hóa holder idiom hoặc enum trong style guide; grep review bắt buộc volatile khi thấy pattern instance null check + synchronized.
- Không khởi tạo nặng (I/O, load config từ mạng) trong static initializer/holder: lỗi một lần là ExceptionInInitializerError rồi NoClassDefFoundError, app fail sớm. Tách load ra lazy theo nhu cầu hoặc dùng bean với retry.
- Theo dõi counter instance và số lần tạo; alert nếu > 1 trên cùng app, và log khi có nhiều classloader nạp Config (app server có thể tạo 2 singleton nếu class bị nạp 2 lần).

### Phòng ngừa
- Test đa luồng với CyclicBarrier/ExecutorService, đếm instance và kiểm tra cùng tham chiếu; kèm test cấu trúc "volatile hoặc holder/enum" để bắt lỗi khi ai đó gỡ volatile.
- Tránh static mutable field dùng làm cache không có đồng bộ; nếu cần cache, dùng ConcurrentHashMap/Caffeine hoặc khóa đúng.
- Ghi rõ trong tài liệu: DCL chỉ đúng khi field volatile, và chỉ dùng cho lazy singleton đơn giản; ưu tiên framework/DI.

> Senior tip: bug "object nửa xây" hiếm khi tái hiện trên x86/CI nên dễ bị coi là flaky; hãy chạy stress đa luồng nhiều lần, kiểm tra counter và dùng structural test cho volatile/holder, đồng thời chuẩn hóa DI thay vì tự viết singleton.`,
  "related": ["concurrency-010", "modern-068"],
  "tags": ["singleton", "double-checked locking", "volatile", "JMM", "holder idiom", "bug"]
},

{
  "id": "bug-013",
  "title": "Cache hạn mức theo customerId thiếu tenantId -> tenant A thấy hạn mức tenant B",
  "domain": "Fintech / Hạn mức giao dịch",
  "level": "senior",
  "severity": "P1",
  "minutes": 20,
  "story": `**Bối cảnh dự án:** Service hạn mức giao dịch tra cứu hạn mức theo customerId và cache kết quả để giảm tải DB. Hệ thống là multi-tenant: nhiều tenant cùng chạy trên một instance, và customerId có thể trùng giữa các tenant (ví dụ tenant A và tenant B đều có customer id C-1001).

**Sự cố:** Một reviewer chấp nhận đoạn code do AI gợi ý mà không kiểm tra kỹ key cache. Key chỉ dùng customerId, bỏ tenantId. Khi tenant A tra cứu C-1001, kết quả được cache; sau đó tenant B tra cứu cùng C-1001 thì cache hit và trả về hạn mức của tenant A. Log cho thấy tenant B được cấp hạn mức lớn hơn thực tế, dẫn đến giao dịch vượt hạn mức.

**Nhiệm vụ của bạn:**
1. Đọc artifact log và cache state.
2. Sửa LimitService để key cache bao gồm tenantId.
3. Đảm bảo không còn cross-tenant leak khi customerId trùng nhau.`,
  "artifacts": [
    {"name": "limit-service.log", "lang": "text", "content": `10:12:01.100 INFO  LimitService : tenant=A customerId=C-1001 limit=5000000 cache=MISS db=5000000
10:12:01.105 INFO  LimitService : tenant=A customerId=C-1001 limit=5000000 cache=HIT
10:12:03.220 INFO  LimitService : tenant=B customerId=C-1001 limit=5000000 cache=HIT
10:12:03.221 WARN  LimitService : tenant=B expected limit=2000000 but got 5000000 (cross-tenant leak)
10:12:03.222 ERROR LimitService : transaction T-9912 exceeded tenant B limit (2000000) using cached A limit (5000000)`},
    {"name": "cache-state.txt", "lang": "text", "content": `cache key used: customerId only (C-1001)
tenant A limit: 5,000,000 VND
tenant B limit: 2,000,000 VND
cache hit for tenant B returned tenant A value
fix: composite key tenantId + customerId`}
  ],
  "starter": `class LimitService {
    private final Map<String, Long> cache = new HashMap<>();
    private final LimitRepository repo;
    LimitService(LimitRepository repo) { this.repo = repo; }
    long getLimit(String tenantId, String customerId) {
        String key = customerId; // BUG: missing tenantId
        Long v = cache.get(key);
        if (v == null) {
            v = repo.findLimit(tenantId, customerId);
            cache.put(key, v);
        }
        return v;
    }
}`,
  "tests": `import java.util.*;

class LimitRepository {
    long findLimit(String tenantId, String customerId) {
        if (tenantId.equals("A") && customerId.equals("C-1001")) return 5000000L;
        if (tenantId.equals("B") && customerId.equals("C-1001")) return 2000000L;
        return 1000L;
    }
}

public class Main {
    public static void main(String[] args) {
        LimitRepository repo = new LimitRepository();
        int passed = 0, total = 3;
        boolean ok;
        LimitService svc = new LimitService(repo);
        long a = svc.getLimit("A", "C-1001");
        ok = a == 5000000L;
        System.out.println((ok ? "PASS" : "FAIL") + " tenant A limit");
        if (ok) passed++;
        long b = svc.getLimit("B", "C-1001");
        ok = b == 2000000L;
        System.out.println((ok ? "PASS" : "FAIL") + " tenant B limit no leak");
        if (ok) passed++;
        ok = svc.getLimit("A", "C-1001") == 5000000L && svc.getLimit("B", "C-1001") == 2000000L;
        System.out.println((ok ? "PASS" : "FAIL") + " cache isolation");
        if (ok) passed++;
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `class LimitService {
    private final Map<String, Long> cache = new HashMap<>();
    private final LimitRepository repo;
    LimitService(LimitRepository repo) { this.repo = repo; }
    long getLimit(String tenantId, String customerId) {
        String key = tenantId + ":" + customerId;
        Long v = cache.get(key);
        if (v == null) {
            v = repo.findLimit(tenantId, customerId);
            cache.put(key, v);
        }
        return v;
    }
}`,
  "hints": ["Key cache phải phân biệt tenant.", "Ghép tenantId vào key.", "Dùng composite key tenantId + customerId."],
  "rootCause": `**Nguyên nhân gốc:** key cache chỉ dùng customerId, thiếu tenantId. Trong hệ thống multi-tenant, customerId có thể trùng giữa các tenant, nên cache hit trả về giá trị của tenant khác.`,
  "fix": `**Tóm tắt:** Thêm tenantId vào cache key (composite key) để mỗi tenant có cache riêng, ngăn tenant A đọc hạn mức của tenant B khi customerId trùng.

### Cách sửa
- Đổi key từ {{customerId}} thành {{tenantId + ":" + customerId}} trước khi đọp/ghi cache.
- Nếu dùng Caffeine, có thể tạo một cache riêng cho mỗi tenant hoặc dùng key composite; tránh dùng static HashMap chung cho mọi tenant.
- Xem xét hết các nơi đọc cache hạn mức (checkout, giao dịch, thông báo cảnh báo) để đảm bảo đều dùng key có tenantId.
- Ghi log tenantId cùng customerId khi tra cứu để dễ truy vết sự cố sau này.

### Vì sao sửa đúng
Cache là bản ánh xạ key -> giá trị. Hai tenant khác nhau có customerId giống hệt sẽ bị ánh xạ vào cùng một slot nếu key thiếu tenantId, do đó tenant B nhận giá trị của tenant A. Với composite key, mỗi cặp (tenant, customer) có slot riêng, việc ghi của tenant A không ghi đè hoặc ảnh hưởng đến dữ liệu của tenant B.

### Trên production
- Lỗi này là lỗ hổng isolation dữ liệu multi-tenant, mức độ nghiêm trọng cao: khách hàng có thể thấy hạn mức, lịch sử giao dịch của khách hàng khác.
- AI coding assistant hay bỏ sót bối cảnh tenant khi gợi ý code cache; nên bắt buộc review đoạn code liên quan cache, key, multi-tenant trước khi merge.
- Thêm unit test kiểm tra hai tenant có customerId trùng nhau không bị ảnh hưởng lẫn nhau.
- Thêm integration test theo dõi cache hit/miss kèm tenantId trên môi trường staging.

> Senior tip: Khi làm multi-tenant, luôn hỏi bản thân "key này có phân biệt tenant không?" trước khi đưa cache vào production; một dòng key thiếu là đủ để gây rò rỉ dữ liệu giữa khách hàng.`,
  "related": [],
  "tags": ["cache", "multi-tenant", "security", "bug"]
},

{
  "id": "bug-014",
  "title": "parallelStream ghi vào ArrayList/HashMap dùng chung -> mất bản ghi",
  "domain": "Đối soát giao dịch",
  "level": "lead",
  "severity": "P1",
  "minutes": 25,
  "story": `**Bối cảnh dự án:** Job đối soát batch xử lý hàng triệu giao dịch mỗi đêm. Nhóm AI gợi ý tối ưu bằng parallelStream() để tăng tốc. Code ghi kết quả vào ArrayList/HashMap dùng chung giữa các thread.

**Sự cố:** ArrayList và HashMap không thread-safe; ghi đồng thời gây mất phần tử, NullPointerException, hoặc kết quả sai. Job báo cáo tổng khớp nhưng chi tiết thiếu bản ghi ngẫu nhiên.

**Nhiệm vụ của bạn:**
1. Đọc artifact.
2. Tái hiện bug bằng test chạy nhiều lần.
3. Sửa bằng collector thread-safe hoặc ConcurrentHashMap.merge.`,
  "artifacts": [
    {"name": "recon-job.log", "lang": "text", "content": `22:00:01.000 INFO  ReconJob : input=100000 records
22:00:04.500 INFO  ReconJob : processed=100000 but result size=99847 (missing 153)
22:00:04.501 WARN  ReconJob : size mismatch, expected 100000 got 99847
22:00:04.502 ERROR ReconJob : HashMap corrupted: java.lang.NullPointerException at HashMap.putVal`},
    {"name": "thread-dump.txt", "lang": "text", "content": `Thread pool: ForkJoinPool.commonPool
Shared collections: ArrayList result, HashMap index
collections are not thread-safe
fix: use collector or ConcurrentHashMap.merge`}
  ],
  "starter": `import java.util.*;

class ReconJob {
    List<String> result = new ArrayList<>();
    Map<String, Integer> index = new HashMap<>();
    void process(List<String> records) {
        records.parallelStream().forEach(r -> {
            result.add(r); // BUG: not thread-safe
            index.put(r, result.size()); // BUG
        });
    }
    int resultSize() { return result.size(); }
}`,
  "tests": `import java.util.*;
import java.util.concurrent.*;

public class Main {
    public static void main(String[] args) {
        int total = 3;
        int passed = 0;
        boolean anyFail = false;
        for (int t = 0; t < 20; t++) {
            List<String> recs = new ArrayList<>();
            for (int i = 0; i < 10000; i++) recs.add("R" + i);
            ReconJob job = new ReconJob();
            job.process(recs);
            if (job.resultSize() != 10000) { anyFail = true; }
        }
        boolean ok = !anyFail;
        System.out.println((ok ? "PASS" : "FAIL") + " no lost records (20 runs)");
        if (ok) passed++;
        List<String> recs = new ArrayList<>();
        for (int i = 0; i < 5000; i++) recs.add("R" + i);
        ReconJob job2 = new ReconJob();
        job2.process(recs);
        ok = job2.resultSize() == 5000;
        System.out.println((ok ? "PASS" : "FAIL") + " single run size");
        if (ok) passed++;
        ok = job2.index.size() <= 5000;
        System.out.println((ok ? "PASS" : "FAIL") + " index no overflow");
        if (ok) passed++;
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  "reference": `import java.util.*;
import java.util.concurrent.*;
import java.util.stream.Collectors;

class ReconJob {
    List<String> result = new ArrayList<>();
    Map<String, Integer> index = new ConcurrentHashMap<>();
    void process(List<String> records) {
        result = records.parallelStream().collect(Collectors.toList());
        int i = 0;
        for (String r : result) { index.put(r, i++); }
    }
    int resultSize() { return result.size(); }
}`,
  "hints": ["ArrayList/HashMap không thread-safe.", "Dùng collector hoặc ConcurrentHashMap.", "Tránh ghi chung trong parallelStream."],
  "rootCause": `**Nguyên nhân gốc:** parallelStream ghi vào ArrayList/HashMap dùng chung không đồng bộ -> mất bản ghi/corruption.`,
  "fix": `**Tóm tắt:** Thay việc ghi trực tiếp vào ArrayList/HashMap dùng chung trong parallelStream() bằng collector thread-safe (Collectors.toList()) và ConcurrentHashMap, ngăn mất bản ghi khi đối soát batch chạy đa luồng.

### Cách sửa
- Đổi vòng forEach ghi trực tiếp vào ArrayList/HashMap dùng chung thành gọi {{Collectors.toList()}} gom kết quả vào một danh sách mới; collector tạo buffer riêng cho mỗi luồng rồi hợp nhất, không tranh chấp dùng chung.
- Với bản chỉ mục index, dùng ConcurrentHashMap và gán thứ tự tuần tự sau khi collect xong, hoặc dùng indexes tách biệt rồi hợp nhất.
- Nếu không thực sự cần song song, hãy xử lý tuần tự để đơn giản hóa và dễ kiểm soát hơn.
- Tránh mọi side-effect ghi vào biến nằm ngoài stream trong các operation terminal của parallelStream.

### Vì sao sửa đúng
ArrayList và HashMap không đồng bộ: nhiều thread gọi add/put cùng lúc làm mất phần tử, bị NullPointerException, hoặc cấu trúc nội bộ hỏng (corruption). parallelStream chia mảng đầu ra thành nhiều phần xử lý đồng thời, nên việc ghi chung cực kỳ dễ xảy ra race. Collector quản lý một mảng đệm riêng cho mỗi luồng, sau đó merge an toàn; ConcurrentHashMap cho phép ghi đồng thời mà không làm hỏng cấu trúc. Kết quả cuối cùng có đúng số phần tử và không bị mất bản ghi.

### Trên production
- Lỗi chỉ xuất hiện khi tải cao và đa luồng, rất khó tái hiện trên máy dev, dễ được coi là flaky hoặc bỏ qua trong CI.
- AI gợi ý tối ưu hiệu năng bằng parallelStream nhưng thường quên rằng các collection JDK chuẩn không thread-safe; bắt buộc review đoạn code có side-effect chia sẻ trước khi merge.
- Thêm stress test chạy nhiều lần với dữ liệu lớn (tên trăm nghìn bản ghi) để bắt lỗi race ổn định.
- Thêm kiểm tra code review: bất kỳ biến mutable nằm ngoài stream nào được ghi trong forEach/peek đều là tín hiệu nguy hiểm.

> Senior tip: parallelStream chỉ an toàn khi hàm truyền vào không có side-effect và không chia sẻ trạng thái mutable; nếu cần ghi kết quả, hãy dùng collector hoặc xử lý tuần tự, không ghi vào ArrayList/HashMap chung.`,
  "related": [],
  "tags": ["concurrency", "parallelStream", "thread-safety", "bug"]
}

);