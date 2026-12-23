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
}
);
