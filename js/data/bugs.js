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
},
{
  "id": "bug-015",
  "title": "Thread pool đảo thứ tự event: ORDER_UPDATED vượt ORDER_CREATED, đơn đã trả tiền vẫn hiện Chờ thanh toán",
  "domain": "Thương mại điện tử / Event-driven (Kafka)",
  "level": "senior",
  "severity": "P1",
  "minutes": 30,
  "story": `**Bối cảnh dự án:** Sàn thương mại điện tử hư cấu **Phố Hàng**, khoảng 300.000 đơn mỗi ngày. {{order-service}} (Spring Boot 3, 6 pod) ghi đơn vào PostgreSQL rồi phát event lên Kafka topic {{order-events}} (24 partition, key = {{orderId}}). Service {{order-search}} đọc topic này để dựng read model cho màn hình "Đơn của tôi" và trang quản lý của người bán. Mỗi event mang **toàn bộ trạng thái đơn** tại thời điểm phát, kèm {{version}} tăng dần theo từng đơn (tạo đơn là 1, mỗi lần cập nhật cộng 1).

**Thay đổi gây lỗi:** Bản v2.41.0 (deploy 10:05 ngày 21/12) chuyển việc gửi event sang {{AsyncOrderEventPublisher}} để API đặt hàng không bị kéo chậm khi Kafka chậm: HTTP thread chỉ {{execute()}} một task vào thread pool 8 thread ({{order-pub-1}} tới {{order-pub-8}}) rồi trả response ngay.

**Sự cố:** Hai ngày sau, CSKH nhận hơn 200 phản ánh "đã thanh toán mà app vẫn báo Chờ thanh toán"; 37 khách quét mã QR trên màn hình đó và chuyển khoản thêm lần nữa, công ty phải hoàn 41.830.000 đ. Script đối soát tìm thấy **1.846 đơn (0,31% của 596.000 đơn)** có trạng thái trong read model khác DB. Toàn bộ là đơn trả bằng số dư ví ngay lúc đặt: ORDER_CREATED và ORDER_UPDATED (PAID) được publish cách nhau dưới 50 ms. Không đơn nào tạo trước giờ deploy bị lệch.

**Nhiệm vụ của bạn:**
1. Đọc log của hai service, giải thích vì sao cùng key {{orderId}} (cùng partition) mà thứ tự vẫn bị đảo.
2. Sửa {{AsyncOrderEventPublisher}}: event của cùng một đơn phải được gửi đúng thứ tự gọi {{publish()}}, còn các đơn khác nhau vẫn gửi song song (không được dồn mọi đơn vào một thread).
3. Sửa {{OrderReadModel.apply}}: event có version cũ hơn bản đang có (đến muộn vì retry, replay) không được ghi đè.
4. Bấm **Chạy test**: test làm cho event ORDER_CREATED bị chậm có kiểm soát, đúng như sự cố.`,
  "artifacts": [
    {
      "name": "order-service.log",
      "lang": "text",
      "content": `2026-12-21 14:32:05.118 INFO  [http-nio-8080-exec-41] OrderService             : order created orderId=ORD-7741203 version=1 status=PENDING_PAYMENT items=3
2026-12-21 14:32:05.121 INFO  [http-nio-8080-exec-41] AsyncOrderEventPublisher : queued ORDER_CREATED orderId=ORD-7741203 version=1
2026-12-21 14:32:05.121 DEBUG [order-pub-3]           AsyncOrderEventPublisher : start ORDER_CREATED orderId=ORD-7741203 version=1
2026-12-21 14:32:05.149 INFO  [http-nio-8080-exec-41] WalletPaymentService     : charge OK orderId=ORD-7741203 amount=1290000 source=WALLET_BALANCE
2026-12-21 14:32:05.152 INFO  [http-nio-8080-exec-41] OrderService             : order updated orderId=ORD-7741203 version=2 status=PAID
2026-12-21 14:32:05.153 INFO  [http-nio-8080-exec-41] AsyncOrderEventPublisher : queued ORDER_UPDATED orderId=ORD-7741203 version=2
2026-12-21 14:32:05.154 DEBUG [order-pub-6]           AsyncOrderEventPublisher : start ORDER_UPDATED orderId=ORD-7741203 version=2
2026-12-21 14:32:05.171 INFO  [order-pub-6]           AsyncOrderEventPublisher : sent ORDER_UPDATED orderId=ORD-7741203 version=2 topic=order-events partition=17 offset=88213450 took=17ms
2026-12-21 14:32:05.402 INFO  [order-pub-3]           AsyncOrderEventPublisher : sent ORDER_CREATED orderId=ORD-7741203 version=1 topic=order-events partition=17 offset=88213451 took=281ms`
    },
    {
      "name": "order-search-consumer.log",
      "lang": "text",
      "content": `2026-12-21 14:32:05.188 INFO  [order-search-0-C-1]  OrderReadModel       : apply ORDER_UPDATED orderId=ORD-7741203 version=2 status=PAID partition=17 offset=88213450
2026-12-21 14:32:05.419 INFO  [order-search-0-C-1]  OrderReadModel       : apply ORDER_CREATED orderId=ORD-7741203 version=1 status=PENDING_PAYMENT partition=17 offset=88213451
2026-12-21 14:41:12.067 INFO  [http-nio-8081-exec-9] OrderQueryController : GET /orders/ORD-7741203 -> status=PENDING_PAYMENT version=1
2026-12-21 14:41:12.071 INFO  [http-nio-8081-exec-9] OrderQueryController : render payment QR for orderId=ORD-7741203 (status PENDING_PAYMENT)`
    },
    {
      "name": "reconcile-2026-12-23.txt",
      "lang": "text",
      "content": `RECONCILE order-db (PostgreSQL) vs order-search read model        run: 2026-12-23 06:00 ICT
Window                                      : 2026-12-21 00:00 -> 2026-12-23 00:00
Deploy AsyncOrderEventPublisher (v2.41.0)   : 2026-12-21 10:05
Orders checked                              : 596,000
Status mismatched                           : 1,846 (0.31%)
  read model PENDING_PAYMENT, DB PAID       : 1,846
Mismatched orders created before 10:05      : 0
Paid by wallet balance at checkout          : 1,846 / 1,846 (100%)
Gap publish ORDER_CREATED -> ORDER_UPDATED  : p50 31 ms, max 48 ms
Same partition and offset(UPDATED) < offset(CREATED) : 1,846 / 1,846 (100%)
Customers paid again via QR transfer        : 37 (refund 41,830,000 VND)`
    }
  ],
  "starter": `// ===== Hạ tầng (đã có sẵn trong dự án, KHÔNG cần sửa) =====

/** Event mang TOÀN BỘ trạng thái đơn lúc phát (event-carried state) và version tăng dần theo từng đơn. */
record OrderEvent(String orderId, long version, String type, String status) {}

/** Production: kafkaTemplate.send("order-events", orderId, event).get(); key = orderId nên cùng đơn vào cùng partition. */
interface EventTransport {
    void send(OrderEvent event);   // đồng bộ: thường 5-20 ms, thỉnh thoảng vài trăm ms
}

// ===== Code cần sửa (1): order-service, phía publish =====
class AsyncOrderEventPublisher implements AutoCloseable {
    private final EventTransport transport;
    private final ExecutorService pool;

    AsyncOrderEventPublisher(EventTransport transport, int threads) {
        this.transport = transport;
        AtomicInteger seq = new AtomicInteger();
        // N thread dùng chung MỘT hàng đợi cho mọi đơn hàng
        this.pool = Executors.newFixedThreadPool(threads, r -> new Thread(r, "order-pub-" + seq.incrementAndGet()));
    }

    /** Gọi từ HTTP thread sau khi transaction DB đã commit; không được chặn request. */
    void publish(OrderEvent event) {
        pool.execute(() -> transport.send(event));
    }

    /** Graceful shutdown: gửi nốt các event đã nhận rồi mới dừng. */
    @Override
    public void close() throws InterruptedException {
        pool.shutdown();
        pool.awaitTermination(10, TimeUnit.SECONDS);
    }
}

// ===== Code cần sửa (2): order-search, phía consumer =====
class OrderReadModel {
    private final Map<String, OrderEvent> views = new ConcurrentHashMap<>();

    /** Listener Kafka gọi cho từng record, theo thứ tự offset trong partition. */
    void apply(OrderEvent event) {
        views.put(event.orderId(), event);   // event đến sau luôn ghi đè
    }

    String status(String orderId) {
        OrderEvent v = views.get(orderId);
        return v == null ? null : v.status();
    }

    long version(String orderId) {
        OrderEvent v = views.get(orderId);
        return v == null ? 0 : v.version();
    }
}`,
  "tests": `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

    /** Kafka giả lập: ghi lại thứ tự event đi vào partition.
     *  Event version 1 của các đơn trong slowOrders bị chậm như sự cố (payload lớn phải serialize, thread bị OS lập lịch trễ...):
     *  nó chờ tối đa 1 giây, và nếu trong lúc chờ đã có event KHÁC của cùng đơn vào partition
     *  thì nghĩa là publisher đã để event sau vượt lên. Với code đúng, event sau nằm chờ
     *  phía sau trong hàng đợi, nên version 1 chờ hết 1 giây rồi vẫn vào trước. */
    static class FakeKafka implements EventTransport {
        final List<OrderEvent> partitionLog = Collections.synchronizedList(new ArrayList<>());
        final Map<String, CountDownLatch> laterArrived = new ConcurrentHashMap<>();
        final Set<String> slowOrders;
        final CountDownLatch delivered;

        FakeKafka(Set<String> slowOrders, int expected) {
            this.slowOrders = slowOrders;
            this.delivered = new CountDownLatch(expected);
        }

        CountDownLatch later(String orderId) {
            return laterArrived.computeIfAbsent(orderId, k -> new CountDownLatch(1));
        }

        public void send(OrderEvent e) {
            if (e.version() == 1 && slowOrders.contains(e.orderId())) {
                try { later(e.orderId()).await(1, TimeUnit.SECONDS); }
                catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
            }
            partitionLog.add(e);                                  // ghi vào partition TRƯỚC
            if (e.version() > 1) later(e.orderId()).countDown();  // rồi mới báo "đã có event sau"
            delivered.countDown();
        }

        List<Long> versions(String orderId) {
            synchronized (partitionLog) {
                return partitionLog.stream().filter(x -> x.orderId().equals(orderId))
                    .map(OrderEvent::version).collect(Collectors.toList());
            }
        }
    }

    /** Kafka giả lập để đo tính song song: event của ORD-9001 chờ tới khi có đơn KHÁC gửi xong (tối đa 5 giây). */
    static class HeadOfLineKafka implements EventTransport {
        final CountDownLatch otherOrderSent = new CountDownLatch(1);
        final CountDownLatch delivered;
        volatile boolean blockedOthers;

        HeadOfLineKafka(int expected) { this.delivered = new CountDownLatch(expected); }

        public void send(OrderEvent e) {
            if (e.orderId().equals("ORD-9001")) {
                try { if (!otherOrderSent.await(5, TimeUnit.SECONDS)) blockedOthers = true; }
                catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
            } else {
                otherOrderSent.countDown();
            }
            delivered.countDown();
        }
    }

    static OrderEvent ev(String orderId, long version, String status) {
        return new OrderEvent(orderId, version, version == 1 ? "ORDER_CREATED" : "ORDER_UPDATED", status);
    }

    public static void main(String[] args) throws Exception {
        // 1. Luồng cơ bản: một đơn, một event
        FakeKafka k1 = new FakeKafka(Set.of(), 1);
        AsyncOrderEventPublisher p1 = new AsyncOrderEventPublisher(k1, 8);
        p1.publish(ev("ORD-7741100", 1, "PENDING_PAYMENT"));
        boolean all1 = k1.delivered.await(5, TimeUnit.SECONDS);
        p1.close();
        check("gui_mot_event", all1 && k1.versions("ORD-7741100").equals(List.of(1L)),
            "kỳ vọng Kafka nhận [1], thực tế " + k1.versions("ORD-7741100"));

        // 2. Đúng sự cố: ORDER_CREATED gửi chậm, ORDER_UPDATED (PAID) publish ngay sau
        FakeKafka k2 = new FakeKafka(Set.of("ORD-7741203"), 2);
        AsyncOrderEventPublisher p2 = new AsyncOrderEventPublisher(k2, 8);
        p2.publish(ev("ORD-7741203", 1, "PENDING_PAYMENT"));
        p2.publish(ev("ORD-7741203", 2, "PAID"));
        boolean all2 = k2.delivered.await(5, TimeUnit.SECONDS);
        p2.close();
        check("cung_don_giu_thu_tu", all2 && k2.versions("ORD-7741203").equals(List.of(1L, 2L)),
            "partition nhận version " + k2.versions("ORD-7741203") + " của ORD-7741203: ORDER_UPDATED đã vượt ORDER_CREATED");

        // 3. 6 đơn x 3 event publish xen kẽ, 2 đơn bị chậm ở ORDER_CREATED: đơn nào cũng phải đúng 1, 2, 3
        List<String> ids = List.of("ORD-2001", "ORD-2002", "ORD-2003", "ORD-2004", "ORD-2005", "ORD-2006");
        String[] statusOf = {"", "PENDING_PAYMENT", "PAID", "CONFIRMED"};
        FakeKafka k3 = new FakeKafka(Set.of("ORD-2001", "ORD-2002"), 18);
        AsyncOrderEventPublisher p3 = new AsyncOrderEventPublisher(k3, 4);
        for (int v = 1; v <= 3; v++) for (String id : ids) p3.publish(ev(id, v, statusOf[v]));
        boolean all3 = k3.delivered.await(10, TimeUnit.SECONDS);
        p3.close();
        List<String> wrong = ids.stream().filter(id -> !k3.versions(id).equals(List.of(1L, 2L, 3L)))
            .map(id -> id + "=" + k3.versions(id)).collect(Collectors.toList());
        check("nhieu_don_moi_don_dung_thu_tu", all3 && wrong.isEmpty(),
            "đơn bị đảo thứ tự: " + wrong + (all3 ? "" : " (chưa gửi đủ 18 event sau 10 giây)"));

        // 4. Đơn khác nhau vẫn phải song song: một đơn gửi chậm không được chặn mọi đơn khác
        HeadOfLineKafka k4 = new HeadOfLineKafka(9);
        AsyncOrderEventPublisher p4 = new AsyncOrderEventPublisher(k4, 4);
        for (int i = 1; i <= 9; i++) p4.publish(ev("ORD-900" + i, 1, "PENDING_PAYMENT"));
        boolean all4 = k4.delivered.await(15, TimeUnit.SECONDS);
        p4.close();
        check("don_khac_van_song_song", all4 && !k4.blockedOthers,
            "ORD-9001 gửi chậm đã chặn mọi đơn khác (mọi event đang dồn vào một thread?): throughput publish sẽ sụp");

        // 5. Read model nhận event cũ đến sau (retry topic / replay): không được lùi trạng thái
        OrderReadModel rm5 = new OrderReadModel();
        rm5.apply(ev("ORD-7741203", 2, "PAID"));
        rm5.apply(ev("ORD-7741203", 1, "PENDING_PAYMENT"));
        check("read_model_bo_qua_event_cu", "PAID".equals(rm5.status("ORD-7741203")) && rm5.version("ORD-7741203") == 2,
            "nhận v2 (PAID) rồi v1 (PENDING_PAYMENT): phải giữ PAID v2, thực tế " + rm5.status("ORD-7741203") + " v" + rm5.version("ORD-7741203"));

        // 6. Thứ tự đúng + Kafka giao lại một event (at-least-once): vẫn cập nhật bình thường
        OrderReadModel rm6 = new OrderReadModel();
        rm6.apply(ev("ORD-5001", 1, "PENDING_PAYMENT"));
        rm6.apply(ev("ORD-5001", 2, "PAID"));
        rm6.apply(ev("ORD-5001", 2, "PAID"));
        rm6.apply(ev("ORD-5001", 3, "CANCELLED"));
        check("read_model_cap_nhat_binh_thuong", "CANCELLED".equals(rm6.status("ORD-5001")) && rm6.version("ORD-5001") == 3,
            "v1, v2, v2 (giao lại), v3: kỳ vọng CANCELLED v3, thực tế " + rm6.status("ORD-5001") + " v" + rm6.version("ORD-5001"));

        // 7. Replay 600 event của 200 đơn theo thứ tự xáo trộn cố định (seed 42): mọi đơn phải dừng ở v3
        List<OrderEvent> replay = new ArrayList<>();
        for (int i = 0; i < 200; i++) {
            String id = "ORD-" + (300000 + i);
            replay.add(ev(id, 1, "PENDING_PAYMENT"));
            replay.add(ev(id, 2, "PAID"));
            replay.add(ev(id, 3, "CONFIRMED"));
        }
        Collections.shuffle(replay, new Random(42));
        OrderReadModel rm7 = new OrderReadModel();
        for (OrderEvent e : replay) rm7.apply(e);
        long stale = IntStream.range(0, 200).filter(i -> rm7.version("ORD-" + (300000 + i)) != 3).count();
        check("read_model_replay_xao_tron", stale == 0,
            stale + "/200 đơn không ở version 3 sau khi nhận đủ event: event cũ đến sau đã ghi đè event mới");

        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
}`,
  "reference": `// ===== Hạ tầng (đã có sẵn trong dự án, KHÔNG cần sửa) =====

/** Event mang TOÀN BỘ trạng thái đơn lúc phát (event-carried state) và version tăng dần theo từng đơn. */
record OrderEvent(String orderId, long version, String type, String status) {}

/** Production: kafkaTemplate.send("order-events", orderId, event).get(); key = orderId nên cùng đơn vào cùng partition. */
interface EventTransport {
    void send(OrderEvent event);
}

// ===== Đã sửa (1): mỗi đơn luôn đi qua đúng MỘT lane (1 thread + 1 hàng đợi FIFO) =====
class AsyncOrderEventPublisher implements AutoCloseable {
    private final EventTransport transport;
    private final ExecutorService[] lanes;

    AsyncOrderEventPublisher(EventTransport transport, int threads) {
        this.transport = transport;
        this.lanes = new ExecutorService[threads];
        for (int i = 0; i < threads; i++) {
            String name = "order-pub-" + (i + 1);
            lanes[i] = Executors.newSingleThreadExecutor(r -> new Thread(r, name));
        }
    }

    void publish(OrderEvent event) {
        // Cùng orderId -> cùng lane -> gửi đúng thứ tự publish(); đơn khác nhau chạy song song ở lane khác.
        // floorMod thay cho % vì hashCode() có thể âm.
        int lane = Math.floorMod(event.orderId().hashCode(), lanes.length);
        lanes[lane].execute(() -> transport.send(event));
    }

    @Override
    public void close() throws InterruptedException {
        for (ExecutorService lane : lanes) lane.shutdown();
        for (ExecutorService lane : lanes) lane.awaitTermination(10, TimeUnit.SECONDS);
    }
}

// ===== Đã sửa (2): read model chỉ nhận event MỚI hơn bản đang có =====
class OrderReadModel {
    private final Map<String, OrderEvent> views = new ConcurrentHashMap<>();

    void apply(OrderEvent event) {
        // merge() nguyên tử theo key: giữ bản có version lớn hơn; event cũ hoặc giao lại bị bỏ qua
        views.merge(event.orderId(), event, (cur, in) -> in.version() > cur.version() ? in : cur);
    }

    String status(String orderId) {
        OrderEvent v = views.get(orderId);
        return v == null ? null : v.status();
    }

    long version(String orderId) {
        OrderEvent v = views.get(orderId);
        return v == null ? 0 : v.version();
    }
}`,
  "hints": [
    "So hai file log: ORDER_UPDATED nhận offset 88213450, ORDER_CREATED nhận 88213451, cùng partition 17. Consumer đọc partition theo offset tăng dần. Vì sao event publish SAU lại nằm TRƯỚC trong partition?",
    "Thread pool có một hàng đợi chung nhưng nhiều thread lấy việc song song: task lấy ra trước KHÔNG chắc chạy xong trước. Kafka giữ thứ tự theo lúc các lời gọi {{send()}} đưa record vào producer, nó không biết thứ tự bạn submit vào pool.",
    "Phía publish: cho mỗi {{orderId}} luôn đi vào cùng một lane là một single-thread executor riêng, chọn lane bằng {{Math.floorMod(orderId.hashCode(), lanes.length)}}. Phía consumer: dùng {{ConcurrentHashMap.merge}} và chỉ giữ event có version lớn hơn bản đang có."
  ],
  "rootCause": `**Tóm tắt:** Thread pool nhiều thread không giữ thứ tự. Hai task của cùng một đơn được hai thread khác nhau chạy song song; task ORDER_UPDATED đưa record vào producer trước, nên vào partition trước ORDER_CREATED. Kafka trung thành giao đúng thứ tự nó đã nhận, consumer áp dụng v2 rồi v1, và read model ghi đè vô điều kiện nên đơn lùi về PENDING_PAYMENT.

### Kafka thật ra hứa gì về thứ tự
Kafka chỉ hứa một điều: trong một partition, consumer đọc record đúng theo thứ tự record được **ghi vào** partition (offset tăng dần). Với một producer, thứ tự ghi là thứ tự các lời gọi {{send()}} đưa record vào producer; producer bật idempotence (mặc định từ Kafka 3.0) nên retry cũng không làm đảo thứ tự đó. Key = {{orderId}} chỉ bảo đảm hai event **cùng vào partition 17**. Event nào vào trước là do code của bạn gọi {{send()}} trước, Kafka không biết và không quan tâm bạn đã submit task nào trước.

### Thread pool không phải hàng đợi có thứ tự
{{Executors.newFixedThreadPool(8)}} gồm **một hàng đợi chung** và 8 thread cùng lấy việc. Hàng đợi FIFO chỉ bảo đảm task được **lấy ra** theo thứ tự. Khi hai task đã nằm ở hai thread khác nhau, chúng chạy song song thật sự, và thread nào tới được {{send()}} trước phụ thuộc vào lập lịch của OS, GC, độ lớn payload, chờ metadata... Không có gì hứa task lấy ra trước sẽ xong trước. Pool càng nhiều thread và hai event càng sát nhau thì xác suất đảo càng cao.

### Dòng thời gian của ORD-7741203 (từ artifact)
~~~seq
title: Hai event của ORD-7741203 đi qua thread pool
actors: HTTP | Pool | Pub3 | Pub6 | Kafka | Search
HTTP -> Pool: queue ORDER_CREATED v1 (.121)
Pool -> Pub3: order-pub-3 nhận v1, bị chậm 281 ms
HTTP -> Pool: queue ORDER_UPDATED v2, PAID (.153)
Pool -> Pub6: order-pub-6 đang rảnh, nhận v2 ngay
Pub6 -> Kafka: v2 vào partition 17, offset 88213450
Pub3 -> Kafka: v1 vào sau, offset 88213451
Kafka -> Search: đọc v2 (PAID) trước
Kafka -> Search: đọc v1 (PENDING_PAYMENT) sau
Search -> Search: put() ghi đè, đơn lùi về v1
~~~
1. 14:32:05.121: {{order-pub-3}} bắt đầu gửi ORDER_CREATED v1.
2. .154: {{order-pub-6}} bắt đầu gửi ORDER_UPDATED v2 trong lúc order-pub-3 vẫn chưa xong.
3. .171: v2 vào partition 17 với offset 88213450 (took=17ms).
4. .402: v1 mới vào, offset **88213451**, lớn hơn offset của v2 (took=281ms). Offset cho biết phần chậm nằm TRƯỚC lúc v1 được đưa vào buffer của producer (serialize payload, thread chờ CPU...): nếu v1 đã vào buffer rồi mới chậm ở bước chờ ack thì nó vẫn giữ offset nhỏ hơn v2.
5. Consumer {{order-search-0-C-1}} đọc theo offset: áp dụng v2 (PAID) lúc .188, rồi v1 (PENDING_PAYMENT) lúc .419.
6. {{OrderReadModel.apply}} dùng {{put()}}: event đến sau luôn thắng. 9 phút sau khách mở app thấy "Chờ thanh toán" kèm mã QR, và có người chuyển khoản lần nữa.

### Vì sao chỉ 0,31% đơn và test thường không bắt được
Đảo thứ tự chỉ xảy ra khi hai event của **cùng một đơn** nằm trong pool **cùng lúc** và event trước bị chậm hơn event sau. Đơn trả bằng thẻ hoặc chuyển khoản được cập nhật sau vài giây, lúc đó event CREATED đã gửi xong từ lâu. Chỉ đơn trả bằng số dư ví (CREATED và PAID cách nhau dưới 50 ms) mới rơi vào cửa sổ này. Trên máy dev ít tải, mỗi task chạy vài mili giây nên gần như không bao giờ thấy lỗi: race condition kiểu này chỉ lộ ra dưới tải thật.

### Lỗi thứ hai: read model tin mù quáng vào thứ tự đến
Ngay cả khi publisher đã đúng, consumer vẫn có lúc nhận event cũ đến sau: record lỗi đi vòng qua retry topic rồi quay lại, replay lại một đoạn offset, đội vận hành phát lại event bằng tay... {{views.put()}} không nhìn version, nên bất kỳ lần đến muộn nào cũng kéo trạng thái lùi lại. Event đã mang sẵn {{version}} mà code không dùng tới.

### Dẫn chứng trong artifact
- {{order-service.log}}: v1 queued .121 nhưng order-pub-3 gửi xong lúc .402 (offset 88213451); v2 queued .153, order-pub-6 gửi xong lúc .171 (offset 88213450). Hai thread khác nhau, cùng partition, offset đảo ngược thứ tự publish.
- {{order-search-consumer.log}}: apply v2 rồi v1 đúng theo offset; lúc 14:41 API trả PENDING_PAYMENT version=1 và hiện mã QR thanh toán.
- {{reconcile-2026-12-23.txt}}: 1.846/1.846 đơn lệch có offset UPDATED nhỏ hơn CREATED, 100% là đơn trả bằng số dư ví, khoảng cách publish tối đa 48 ms, đơn tạo trước giờ deploy 10:05 không lệch đơn nào.`,
  "fix": `**Tóm tắt:** Sửa ở cả hai đầu. Publisher: mọi event của một {{orderId}} phải đi qua **cùng một hàng đợi chỉ có một thread** (key-ordered hay striped executor), các đơn khác nhau vẫn song song trên các lane khác. Consumer: so {{version}} và chỉ nhận event mới hơn bản đang có, để event đến muộn không bao giờ kéo trạng thái lùi.

### Cách sửa trong bài
~~~java
// Publisher: N lane, mỗi lane là 1 thread + 1 hàng đợi FIFO riêng
int lane = Math.floorMod(event.orderId().hashCode(), lanes.length);
lanes[lane].execute(() -> transport.send(event));

// Read model: merge() nguyên tử theo key, giữ bản có version lớn hơn
views.merge(event.orderId(), event,
        (cur, in) -> in.version() > cur.version() ? in : cur);
~~~
- **Vì sao lane giữ được thứ tự:** cùng {{orderId}} luôn cho cùng số lane, mà mỗi lane chỉ có một thread lấy việc theo FIFO, nên task v2 không thể bắt đầu trước khi task v1 gửi xong. Đơn khác nhau rơi vào lane khác nên vẫn chạy song song; 8 lane cho throughput gần với pool 8 thread cũ.
- **Vì sao {{Math.floorMod}}:** {{hashCode()}} có thể âm; toán tử {{%}} khi đó cho index âm và ném {{ArrayIndexOutOfBoundsException}}.
- **Vì sao {{merge}}:** trong {{ConcurrentHashMap}}, cả lời gọi {{merge}} (kể cả hàm gộp) chạy nguyên tử với key đó. Viết {{get}} rồi so sánh rồi {{put}} là check-then-act, hai thread chen vào giữa được.
- **Vì sao bỏ qua cả event trùng version:** Kafka giao at-least-once, cùng một record có thể đến hai lần; so sánh {{>}} (không phải {{>=}}) làm lần thứ hai thành no-op.

### Những cách sửa "trông có vẻ đúng" nhưng sai
| Cách | Vấn đề |
|---|---|
| Pool 1 thread cho mọi đơn | Đúng thứ tự nhưng cả sàn xếp một hàng: một lần Kafka chậm 300 ms chặn mọi đơn (test {{don_khac_van_song_song}}) |
| {{Thread.sleep}} trước khi gửi UPDATED | Chỉ thu nhỏ cửa sổ race chứ không đóng; một lần GC pause dài hơn là lỗi lại |
| Gửi đồng bộ trên HTTP thread | Quay lại vấn đề latency ban đầu, và event của cùng đơn sinh ở hai request trên hai pod vẫn đua nhau được |
| Chỉ sửa consumer | Read model đúng, nhưng mọi consumer khác của topic (email, điểm thưởng, kho) vẫn nhận PAID trước CREATED |

### Trên production thật
- **Transactional outbox:** ghi event vào bảng {{outbox}} trong cùng transaction với đơn, rồi một relay (polling hoặc Debezium đọc WAL) phát lên Kafka. Vừa hết dual write (DB commit xong mà pod chết trước khi gửi thì mất event), vừa có một chỗ duy nhất quyết định thứ tự: thứ tự commit trong DB. Relay polling phải gửi tuần tự theo key, đừng lại đem thread pool vào giữa.
- **Version do DB sinh:** lấy từ cột {{@Version}} của entity hoặc một bộ đếm theo đơn, tăng trong cùng transaction. Không dùng timestamp của máy, vì đồng hồ các pod lệch nhau.
- **Producer:** giữ {{enable.idempotence=true}} (mặc định từ Kafka 3.0), đừng tắt để "tăng tốc"; nó là thứ giữ thứ tự và chống ghi trùng khi producer retry.
- **Retry phía consumer cũng phá thứ tự:** non-blocking retry của Spring Kafka ({{@RetryableTopic}}) chuyển record lỗi sang retry topic rồi xử lý tiếp record sau, nên thứ tự theo key không còn. Event cần thứ tự thì dùng blocking retry ({{DefaultErrorHandler}} + BackOff), hoặc chấp nhận và dựa vào version.
- **Consumer ghi có điều kiện:** read model trên Elasticsearch hoặc OpenSearch thì ghi với {{version_type=external}} (document chỉ được ghi khi version gửi lên lớn hơn version đang lưu). Read model trong PostgreSQL thì để chính câu UPSERT so version, an toàn cả khi có hai consumer cùng ghi trong lúc rebalance:
~~~sql
INSERT INTO order_view (order_id, status, version)
VALUES (:orderId, :status, :version)
ON CONFLICT (order_id) DO UPDATE
SET status = EXCLUDED.status, version = EXCLUDED.version
WHERE order_view.version < EXCLUDED.version;   -- event cũ: 0 dòng bị đổi
~~~

### Đánh đổi của lane theo key
- **Hot key:** một đơn (hoặc một shop) phát rất nhiều event sẽ dồn vào một lane, lane đó chậm thì các đơn khác cùng lane chờ theo (head-of-line blocking). Đo độ dài hàng đợi từng lane.
- **Gửi lỗi:** nếu {{send()}} ném exception thì event đó mất, còn event sau của cùng đơn vẫn đi tiếp, tạo lỗ hổng. Retry ngay trong lane (giữ thứ tự, chấp nhận chặn lane) hoặc dựa vào outbox để không mất event.
- **Hàng đợi không giới hạn:** {{newSingleThreadExecutor}} dùng {{LinkedBlockingQueue}} không giới hạn; Kafka chết lâu là RAM phình. Production nên giới hạn và có chính sách khi đầy.
- **Nhiều pod:** lane chỉ giữ thứ tự trong một JVM. Nếu event của một đơn có thể sinh ở hai pod (callback thanh toán rơi vào pod khác), chỉ outbox mới giữ được thứ tự đầu-cuối; version ở consumer là lưới an toàn cuối cùng.

### Phòng ngừa
- Code review: thấy {{executor.execute(() -> send(...))}} hay {{@Async}} nằm giữa DB commit và Kafka thì hỏi ngay "hai event cùng key chạy trên hai thread thì sao?".
- Test tái hiện bằng latch như bài này: chủ động làm event đầu chậm có kiểm soát, thay vì chờ race tự xảy ra.
- Metric phía consumer: đếm số event bị bỏ vì version cũ; tăng đột biến nghĩa là upstream vừa phá thứ tự.
- Đối soát read model với DB hằng giờ cho các trạng thái liên quan tiền (PAID, REFUNDED).

### Liên hệ phỏng vấn
Câu "Kafka đảm bảo thứ tự thế nào?" thường được trả lời "cùng key thì cùng partition". Ứng viên Senior nói tiếp: thứ tự trong partition là thứ tự **gọi send()**, nên mọi thứ chen giữa nguồn sự kiện và producer (thread pool, @Async, retry topic, nhiều pod) đều có thể phá thứ tự. Cách chữa là giữ một luồng tuần tự theo key (lane hoặc outbox) và làm consumer chịu được đảo thứ tự bằng version. Kể kèm số liệu: 1.846 đơn lệch trong hai ngày, sửa bằng lane theo orderId và version check, đối soát các ngày sau về 0.

> Senior tip: Thấy {{@Async}} hay {{executor.execute}} nằm giữa DB commit và Kafka send thì coi như thứ tự theo key đã mất. Đừng chữa bằng sleep hay giảm số thread: chọn lane theo key hoặc outbox ở phía phát, và luôn để consumer so version, vì sớm muộn cũng có event đến muộn qua retry hoặc replay.`,
  "related": ["microservices-053","microservices-083","microservices-038","concurrency-070"],
  "tags": ["event ordering","thread pool","Kafka","partition key","striped executor","version","stale event","read model","bug"]
},
{
  "id": "bug-016",
  "title": "ReDoS ở regex kiểm tra họ tên: 9 request làm CPU 100%, mở tài khoản tê liệt 47 phút",
  "domain": "Fintech / eKYC mở tài khoản",
  "level": "senior",
  "severity": "P1",
  "minutes": 25,
  "story": `**Bối cảnh dự án:** Công ty tài chính tiêu dùng hư cấu **Lúa Vàng Finance** cho vay qua app. {{ekyc-service}} (Spring Boot 3, Java 17, 4 pod, mỗi pod limit 2 vCPU, Tomcat tối đa 200 thread) nhận yêu cầu mở tài khoản {{POST /api/v1/accounts}}. Bản 3.18 thêm luật "họ tên 2-7 từ, chỉ gồm chữ cái có dấu" bằng annotation {{@ValidFullName}}; bên trong là một regex (xem {{FullNameValidator}}). Unit test với 30 họ tên thật đều pass, review không ai thấy vấn đề.

**Sự cố:** Từ 09:12 đến 09:15 sáng thứ Hai, một IP gửi 9 request có {{fullName}} dài 100, 1.000 và 10.000 ký tự: toàn chữ cái liền nhau, ký tự cuối là một chữ số (dấu hiệu của công cụ fuzzing). Gateway trả 504 sau 30 giây, nhưng **thread Tomcat phía sau vẫn chạy tiếp**. Tới 09:15, CPU cả 4 pod chạm trần 2 vCPU; p99 của API mở tài khoản tăng từ 180 ms lên 14 giây, app (timeout 10 giây) báo "Hệ thống bận". Restart pod thì đỡ được vài phút, rồi IP đó gửi tiếp. Tổng cộng **47 phút** gián đoạn, 2.870 yêu cầu mở tài khoản thất bại, tới khi WAF chặn IP lúc 09:59. DTO đã có {{@Size(max = 100)}} cho {{fullName}} nhưng không cứu được.

**Nhiệm vụ của bạn:**
1. Đọc {{top -H}} và jstack: vì sao chỉ 9 request mà ăn hết CPU, và vì sao chúng không tự dừng.
2. Giải thích vì sao regex này chạy tức thì với họ tên hợp lệ nhưng thử hàng tỉ cách khi chuỗi sai ở ký tự cuối.
3. Sửa {{FullNameValidator}} để chi phí kiểm tra tuyến tính theo độ dài chuỗi, đồng thời đúng luật 2-7 từ (hiện họ tên một từ như "Nguyễn" vẫn lọt).
4. Bấm **Chạy test**: test không đo thời gian mà đếm số lần engine regex đọc ký tự, nên kết quả giống nhau trên mọi máy.`,
  "artifacts": [
    {
      "name": "gateway-access.log",
      "lang": "text",
      "content": `# Nginx Ingress, chỉ lọc POST /api/v1/accounts. req_len = kích thước request (header + body), rt = thời gian gateway chờ upstream (giây)
# Giờ trong [...] là lúc nginx ghi log, tức lúc request KẾT THÚC. Giờ request đến = giờ ghi log - rt.
203.0.113.57 - - [21/Dec/2026:09:12:35 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=482 rt=30.001 upstream=ekyc-service-7d9f8c6b5-k2xqp "python-requests/2.31.0"
203.0.113.57 - - [21/Dec/2026:09:13:01 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=1382 rt=30.000 upstream=ekyc-service-7d9f8c6b5-r8m4t "python-requests/2.31.0"
203.0.113.57 - - [21/Dec/2026:09:13:28 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=10382 rt=30.002 upstream=ekyc-service-7d9f8c6b5-w2n9c "python-requests/2.31.0"
203.0.113.57 - - [21/Dec/2026:09:13:50 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=482 rt=30.001 upstream=ekyc-service-7d9f8c6b5-k2xqp "python-requests/2.31.0"
203.0.113.57 - - [21/Dec/2026:09:14:14 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=1382 rt=30.003 upstream=ekyc-service-7d9f8c6b5-h5d7z "python-requests/2.31.0"
203.0.113.57 - - [21/Dec/2026:09:14:32 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=10382 rt=30.000 upstream=ekyc-service-7d9f8c6b5-r8m4t "python-requests/2.31.0"
203.0.113.57 - - [21/Dec/2026:09:14:47 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=482 rt=30.002 upstream=ekyc-service-7d9f8c6b5-w2n9c "python-requests/2.31.0"
203.0.113.57 - - [21/Dec/2026:09:15:00 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=1382 rt=30.001 upstream=ekyc-service-7d9f8c6b5-k2xqp "python-requests/2.31.0"
198.51.100.23 - - [21/Dec/2026:09:15:17 +0700] "POST /api/v1/accounts HTTP/1.1" 499 0 req_len=468 rt=10.001 upstream=ekyc-service-7d9f8c6b5-k2xqp "LuaVang/5.12.0 (Android 14)"
203.0.113.57 - - [21/Dec/2026:09:15:21 +0700] "POST /api/v1/accounts HTTP/1.1" 504 160 req_len=10382 rt=30.000 upstream=ekyc-service-7d9f8c6b5-h5d7z "python-requests/2.31.0"
# 499 = client đóng kết nối trước khi upstream trả lời: app (timeout 10 giây) bỏ cuộc và báo "Hệ thống bận"
# WAF capture của request đầu tiên (đến lúc 09:12:05): fullName dài 100 ký tự = 99 chữ "A" liền nhau + chữ số "1"
#   {"fullName":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA1", ...}
# req_len 1382 và 10382: cùng cấu trúc, fullName dài 1.000 và 10.000 ký tự`
    },
    {
      "name": "top-H-k2xqp.txt",
      "lang": "text",
      "content": `$ kubectl exec ekyc-service-7d9f8c6b5-k2xqp -- top -H -b -n 1 -p 1 | head -12
top - 09:15:12 up 41 days,  3:02,  0 users,  load average: 3.41, 2.27, 0.96
Threads:  87 total,   3 running,  84 sleeping,   0 stopped,   0 zombie

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
     93 app       20   0 4321876 912344  22108 R  66.7   5.7   2:53.41 http-nio-8080-e
     97 app       20   0 4321876 912344  22108 R  66.4   5.7   1:38.02 http-nio-8080-e
    104 app       20   0 4321876 912344  22108 R  65.9   5.7   0:28.11 http-nio-8080-e
     31 app       20   0 4321876 912344  22108 S   0.3   5.7   0:41.77 C2 CompilerThre
     58 app       20   0 4321876 912344  22108 S   0.3   5.7   0:02.13 http-nio-8080-P

# Pod limit 2 vCPU: 66.7 + 66.4 + 65.9 = 199% (3 thread chia nhau 2 vCPU)
# $ printf '%x %x %x' 93 97 104   ->   5d 61 68`
    },
    {
      "name": "jstack-k2xqp-0915.txt",
      "lang": "text",
      "content": `# kubectl exec ekyc-service-7d9f8c6b5-k2xqp -- jstack 1   (09:15:12, trích 3 thread http-nio-8080-exec đang RUNNABLE)

"http-nio-8080-exec-37" #74 daemon prio=5 os_prio=0 cpu=173410.52ms elapsed=2688.41s tid=0x00007f3a1c02e800 nid=0x5d runnable  [0x00007f39e27fc000]
   java.lang.Thread.State: RUNNABLE
	at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@17.0.12/Pattern.java:4300)
	at java.util.regex.Pattern$GroupHead.match(java.base@17.0.12/Pattern.java:4790)
	at java.util.regex.Pattern$Loop.match(java.base@17.0.12/Pattern.java:4899)
	at java.util.regex.Pattern$GroupTail.match(java.base@17.0.12/Pattern.java:4821)
	at java.util.regex.Pattern$Ques.match(java.base@17.0.12/Pattern.java:4231)
	at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@17.0.12/Pattern.java:4291)
	at java.util.regex.Pattern$GroupHead.match(java.base@17.0.12/Pattern.java:4790)
	at java.util.regex.Pattern$Loop.match(java.base@17.0.12/Pattern.java:4899)
	at java.util.regex.Pattern$GroupTail.match(java.base@17.0.12/Pattern.java:4821)
	at java.util.regex.Pattern$Ques.match(java.base@17.0.12/Pattern.java:4231)
	... (cùng nhóm 5 frame GroupHead / Loop / GroupTail / Ques / CharPropertyGreedy lặp lại thêm 4 lần)
	at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@17.0.12/Pattern.java:4291)
	at java.util.regex.Pattern$GroupHead.match(java.base@17.0.12/Pattern.java:4790)
	at java.util.regex.Pattern$Loop.matchInit(java.base@17.0.12/Pattern.java:4921)
	at java.util.regex.Pattern$Prolog.match(java.base@17.0.12/Pattern.java:4845)
	at java.util.regex.Pattern$Begin.match(java.base@17.0.12/Pattern.java:3672)
	at java.util.regex.Matcher.match(java.base@17.0.12/Matcher.java:1755)
	at java.util.regex.Matcher.matches(java.base@17.0.12/Matcher.java:712)
	at vn.luavang.ekyc.validation.FullNameValidator.isValid(FullNameValidator.java:16)
	... (các frame Hibernate Validator, Spring MVC, Tomcat đã lược bớt)
	at java.lang.Thread.run(java.base@17.0.12/Thread.java:842)

"http-nio-8080-exec-41" #78 daemon prio=5 os_prio=0 cpu=98021.07ms elapsed=2431.06s tid=0x00007f3a1c034000 nid=0x61 runnable  [0x00007f39e1ef7000]
   java.lang.Thread.State: RUNNABLE
	at java.util.regex.Pattern$Ques.match(java.base@17.0.12/Pattern.java:4231)
	at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@17.0.12/Pattern.java:4291)
	at java.util.regex.Pattern$GroupHead.match(java.base@17.0.12/Pattern.java:4790)
	at java.util.regex.Pattern$Loop.match(java.base@17.0.12/Pattern.java:4878)
	... (giống thread trên)
	at java.util.regex.Matcher.matches(java.base@17.0.12/Matcher.java:712)
	at vn.luavang.ekyc.validation.FullNameValidator.isValid(FullNameValidator.java:16)

"http-nio-8080-exec-48" #85 daemon prio=5 os_prio=0 cpu=28113.94ms elapsed=1905.77s tid=0x00007f3a1c03f800 nid=0x68 runnable  [0x00007f39e15ee000]
   java.lang.Thread.State: RUNNABLE
	at java.util.regex.Pattern$GroupTail.match(java.base@17.0.12/Pattern.java:4821)
	at java.util.regex.Pattern$Ques.match(java.base@17.0.12/Pattern.java:4231)
	... (giống thread trên)
	at java.util.regex.Matcher.matches(java.base@17.0.12/Matcher.java:712)
	at vn.luavang.ekyc.validation.FullNameValidator.isValid(FullNameValidator.java:16)

# Chụp lại lúc 09:15:22 (sau 10 giây): cả 3 thread vẫn RUNNABLE dưới FullNameValidator.isValid,
# cpu của mỗi thread tăng thêm khoảng 6.600 ms (66% của 10 giây). Không thread nào BLOCKED hay WAITING.`
    },
    {
      "name": "OpenAccountRequest.java",
      "lang": "java",
      "content": `package vn.luavang.ekyc.api;

// DTO của POST /api/v1/accounts (bản 3.18). Controller nhận bằng @Valid @RequestBody OpenAccountRequest.
public record OpenAccountRequest(
        @NotBlank @Size(max = 100) @ValidFullName String fullName,   // @ValidFullName -> FullNameValidator
        @NotBlank @Pattern(regexp = "\\\\d{12}") String idNumber,
        @NotBlank @Pattern(regexp = "0\\\\d{9}") String phone,
        @NotNull @Past LocalDate dateOfBirth) {
}`
    }
  ],
  "starter": `import java.util.regex.Pattern;

// Production: Hibernate Validator gọi class này qua annotation @ValidFullName
// (ConstraintValidator<ValidFullName, CharSequence>) cho field fullName của OpenAccountRequest.
// Bài tập giữ đúng phần logic kiểm tra; giữ nguyên chữ ký isValid(CharSequence).

/** Họ tên mở tài khoản: 2-7 từ, mỗi từ chỉ gồm chữ cái (có dấu), các từ cách nhau MỘT dấu cách. */
class FullNameValidator {
    // Ý định của người viết: "lặp 2-7 lần: một cụm chữ cái, sau đó có thể có một khoảng trắng"
    private static final Pattern FULL_NAME = Pattern.compile("^(\\\\p{L}+\\\\s?){2,7}$");

    boolean isValid(CharSequence value) {
        if (value == null) return false;
        return FULL_NAME.matcher(value).matches();
    }
}`,
  "tests": `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }

    /** Ném ra khi engine regex đọc quá ngân sách ký tự (không ghi stack trace cho nhẹ). */
    static final class BudgetExceeded extends RuntimeException {
        BudgetExceeded() { super("vượt ngân sách đọc ký tự", null, false, false); }
    }

    /** Input đếm số lần engine regex đọc một ký tự. Backtracking càng nhiều, số lần đọc càng lớn.
     *  Đếm bước thay vì đo thời gian nên kết quả như nhau trên mọi máy, mọi lần chạy. */
    static final class CountingInput implements CharSequence {
        private final String s;
        private final long budget;
        long reads;

        CountingInput(String s, long budget) { this.s = s; this.budget = budget; }
        public int length() { return s.length(); }
        public char charAt(int i) {
            if (++reads > budget) throw new BudgetExceeded();
            return s.charAt(i);
        }
        public CharSequence subSequence(int from, int to) { return s.subSequence(from, to); }
        @Override public String toString() { return s; }
    }

    record Outcome(String result, long reads) {}

    static final ExecutorService RUNNER = Executors.newCachedThreadPool(r -> {
        Thread t = new Thread(r, "validator-test");
        t.setDaemon(true);
        return t;
    });

    /** Gọi isValid với ngân sách đọc ký tự. result: "true"/"false", "BUDGET" nếu vượt ngân sách,
     *  "TIMEOUT" nếu treo quá 10 giây (lưới an toàn khi code tự chuyển input sang String). */
    static Outcome run(String input, long budget) throws Exception {
        CountingInput in = new CountingInput(input, budget);
        Future<String> f = RUNNER.submit(() -> {
            try { return String.valueOf(new FullNameValidator().isValid(in)); }
            catch (BudgetExceeded e) { return "BUDGET"; }
        });
        try { return new Outcome(f.get(10, TimeUnit.SECONDS), in.reads); }
        catch (TimeoutException e) { return new Outcome("TIMEOUT", in.reads); }
    }

    static boolean fastFalse(Outcome o, long budget) {
        return "false".equals(o.result()) && o.reads() <= budget;
    }

    public static void main(String[] args) throws Exception {
        // 1. Họ tên hợp lệ (2-7 từ, có dấu)
        List<String> rejected = new ArrayList<>();
        for (String s : List.of("Nguyễn Văn An", "Lê Thị Hồng Nhung", "Tôn Nữ Thị Hoàng Mai Anh", "Lý Na", "Đặng Thùy Dương"))
            if (!"true".equals(run(s, 10_000).result())) rejected.add(s);
        check("ten_hop_le", rejected.isEmpty(), "họ tên hợp lệ bị từ chối: " + rejected);

        // 2. Sai định dạng: có số, có dấu chấm, hai dấu cách liền nhau, 8 từ
        List<String> accepted = new ArrayList<>();
        for (String s : List.of("Nguyễn Văn An1", "Phạm.Văn Cường", "Trần  Bình", "A B C D E F G H"))
            if (!"false".equals(run(s, 10_000).result())) accepted.add(s);
        check("ten_sai_dinh_dang", accepted.isEmpty(), "chuỗi sai định dạng lại được chấp nhận: " + accepted);

        // 3. Luật 2-7 từ: một từ đơn lẻ không phải họ tên
        Outcome one = run("Nguyễn", 10_000);
        check("mot_tu_bi_tu_choi", "false".equals(one.result()),
            "\\"Nguyễn\\" chỉ có 1 từ mà isValid trả " + one.result() + ": khoảng trắng tuỳ chọn cho phép cắt một từ thành nhiều 'từ'");

        // 4. Payload của sự cố: 99 chữ A + '1' = 100 ký tự, vừa đúng giới hạn độ dài cột
        Outcome inc = run("A".repeat(99) + "1", 100_000);
        check("payload_su_co_100_ky_tu", fastFalse(inc, 100_000),
            "chuỗi 100 ký tự: engine đọc " + inc.reads() + " lần mà kết quả là " + inc.result() + " (ngân sách 100.000): catastrophic backtracking");

        // 5. Họ tên thật + đuôi rác dài (bot nối thêm), dưới 100 ký tự
        Outcome tail = run("Nguyễn Văn " + "B".repeat(60) + "!", 100_000);
        check("ten_that_kem_duoi_rac", fastFalse(tail, 100_000),
            "\\"Nguyễn Văn BBB...B!\\" (72 ký tự): engine đọc " + tail.reads() + " lần, kết quả " + tail.result());

        // 6. Payload fuzzing 10.000 ký tự
        Outcome big = run("A".repeat(9_999) + "1", 100_000);
        check("payload_fuzzing_10000_ky_tu", fastFalse(big, 100_000),
            "chuỗi 10.000 ký tự: engine đọc " + big.reads() + " lần, kết quả " + big.result() + " (ngân sách 100.000)");

        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
}`,
  "reference": `import java.util.regex.Pattern;

/** Họ tên mở tài khoản: 2-7 từ, mỗi từ chỉ gồm chữ cái (có dấu), các từ cách nhau MỘT dấu cách. */
class FullNameValidator {
    // = độ dài cột full_name. Kiểm tra TRƯỚC regex, ngay trong validator: chặn rẻ nhất có thể.
    static final int MAX_LENGTH = 100;

    // Một từ, rồi 1-6 lần "dấu cách + một từ". Mỗi lần lặp BẮT BUỘC mở đầu bằng dấu cách và
    // chữ cái không bao giờ khớp dấu cách, nên mỗi chuỗi chỉ có đúng MỘT cách tách thành từ:
    // engine không còn tổ hợp nào để quay lui, chi phí tuyến tính theo độ dài chuỗi.
    private static final Pattern FULL_NAME = Pattern.compile("^\\\\p{L}+(?: \\\\p{L}+){1,6}$");

    boolean isValid(CharSequence value) {
        if (value == null || value.length() > MAX_LENGTH) return false;
        return FULL_NAME.matcher(value).matches();
    }
}`,
  "hints": [
    "Đọc {{top-H-k2xqp.txt}}: 3 thread {{http-nio-8080-exec}} mỗi thread khoảng 66% CPU, cộng lại đúng 2 vCPU của pod. Đổi PID sang hex (93 = 0x5d) rồi tìm {{nid=0x5d}} trong jstack: thread đó đang làm gì, và lần chụp sau 10 giây nó có tiến triển không?",
    "Stack toàn {{Pattern$Loop}}, {{GroupTail}}, {{Ques}}, {{CharPropertyGreedy}} lặp lại: engine regex đang quay lui (backtracking). Khoảng trắng trong regex là TUỲ CHỌN, nên mỗi lần lặp có thể ăn 1, 2, 3... chữ A. Có bao nhiêu cách chia 99 chữ A thành tối đa 7 nhóm? Vì sao họ tên hợp lệ thì vẫn nhanh?",
    "Viết lại regex để mỗi chuỗi chỉ có MỘT cách tách thành từ: một từ, rồi lặp 1 đến 6 lần cụm \"dấu cách BẮT BUỘC + một từ\". Thêm kiểm tra độ dài ngay trong {{isValid}} trước khi chạy regex, nhưng nhớ: một mình giới hạn 100 ký tự không đủ, vì chính payload 100 ký tự cũng đủ treo một thread hơn 10 phút."
  ],
  "rootCause": `**Tóm tắt:** Regex của {{FullNameValidator}} là regex **mơ hồ**: vì khoảng trắng là tuỳ chọn, một dãy chữ cái liền nhau có thể được chia vào các lần lặp theo rất nhiều cách. Họ tên hợp lệ khớp ngay ở cách chia đầu tiên nên nhanh; nhưng chuỗi sai ở cuối (99 chữ A rồi số 1) buộc engine backtracking thử **mọi** cách chia trước khi kết luận "không khớp", khoảng 16 tỉ nhánh. {{java.util.regex}} không có timeout và không để ý tới interrupt, nên mỗi request như vậy ghim một thread và tới một vCPU cho tới khi regex xong hoặc JVM chết.

### Regex này thực sự nói gì
~~~text
^(\\p{L}+\\s?){2,7}$
   \\p{L}+     một hoặc nhiều chữ cái (mọi ngôn ngữ, kể cả chữ có dấu)
   \\s?        KHÔNG hoặc MỘT khoảng trắng      <- mầm bệnh
   {2,7}      lặp cả nhóm từ 2 đến 7 lần
~~~
Người viết nghĩ mỗi lần lặp là "một từ". Nhưng khoảng trắng có thể khớp rỗng, nên một lần lặp được phép dừng giữa chừng một từ: "Nguyễn" có thể là "Nguyễ" + "n", vì thế regex chấp nhận họ tên **một từ** (sai luật 2-7 từ). Một chuỗi có nhiều cách khớp là dấu hiệu của regex mơ hồ, và đó cũng chính là điều kiện để backtracking bùng nổ.

### Backtracking chạy thế nào, từng bước
{{java.util.regex}} là engine backtracking: tại mỗi điểm có lựa chọn, nó thử một lựa chọn rồi đi tiếp; phía sau thất bại thì quay lại điểm lựa chọn gần nhất để thử lựa chọn khác. Lấy chuỗi ngắn "AAAA1":
1. Lần lặp 1 tham lam ăn cả "AAAA", khoảng trắng khớp rỗng. Lần lặp 2 cần ít nhất một chữ cái nhưng gặp "1": thất bại.
2. Quay lui: lần lặp 1 nhả một chữ ("AAA"), lần lặp 2 ăn "A", lần lặp 3 gặp "1": thất bại; dừng lặp ở 2 lần thì dấu kết chuỗi lại gặp "1": thất bại.
3. Engine thử tiếp "AA" + "AA", "AA" + "A" + "A", "A" + "AAA", "A" + "A" + "AA"... Mỗi cách chia một đoạn đầu của dãy chữ A thành các nhóm liên tiếp (tối đa 7 nhóm) là một nhánh. Nhánh nào cũng chết: hoặc nhóm cuối chạm chữ số 1, hoặc vòng lặp dừng khi chưa tới cuối chuỗi nên dấu kết chuỗi thất bại. Chỉ khi thử hết mọi nhánh, engine mới trả về false.

Số cách chia n chữ cái thành k nhóm liên tiếp là C(n-1, k-1). Riêng các cách chia trọn 99 chữ A thành 2 đến 7 nhóm đã là C(98,1) + C(98,2) + ... + C(98,6), khoảng 1,12 tỉ. Nhưng engine còn đi qua cả các nhánh chỉ chia một đoạn đầu: mỗi nhánh ứng với một cách chọn k điểm kết thúc nhóm trong 99 vị trí, k từ 1 đến 7. Tổng là C(99,1) + C(99,2) + ... + C(99,7) = 16.083.010.119 nhánh, tức khoảng **1,6 x 10^10**; riêng C(99,7) đã là 14.887.031.544. Ngược lại, với họ tên hợp lệ thì nhánh đầu tiên đã khớp, engine dừng ngay: vì thế 30 unit test với họ tên thật không bao giờ thấy lỗi.

### Đo thật trên JDK 17.0.12
| Input: n chữ "A" + "1" | Số lần engine đọc ký tự | Thời gian (một máy, tham khảo) |
|---|---|---|
| n = 20 | 505.575 | khoảng 20 ms |
| n = 30 | 9.679.421 | khoảng 0,13 giây |
| n = 40 | 77.670.207 | khoảng 1,3 giây |
| n = 45 | 181.458.765 | khoảng 3 giây |
| n = 99 (payload sự cố) | 50.501.244.357 (tính, không đo) | hơn 10 phút (ước tính) |
| n = 999 hoặc 9.999 | không đếm nổi | không bao giờ xong |
Quanh n = 40, cứ thêm 5 ký tự là số bước nhân lên khoảng 2,3 lần. Dòng n = 99 được tính bằng cách đếm đúng các nhánh ở trên (mỗi nhánh tốn vài lần đọc ký tự); cách đếm này cho ra đúng từng con số đo được ở n = 20 đến 45. Số lần đọc là cố định trên mọi máy, test của bài dựa vào đó; còn thời gian thì tuỳ máy và tải. Kẻ tấn công không cần gửi nhiều request, chỉ cần gửi đúng chuỗi.

### Vì sao mẫu dùng dấu * thì không nổ mà {2,7} lại nổ
JDK hiện đại có một tối ưu: với vòng lặp tham lam **không giới hạn** ({{*}} hoặc {{+}}) trên một group, engine ghi nhớ những vị trí mà vòng lặp đã thử và thất bại để không thử lại. Đo trên JDK 17.0.12 với 25 chữ A + "1": mẫu y hệt nhưng dùng {{*}} chỉ đọc 1.025 lần, mẫu dùng {2,7} đọc 2.569.618 lần. Lượng từ có cận trên, lượng từ lazy ({{*?}}), vòng lặp nằm bên trong một group khác cũng có lượng từ (như {{(([0-9]+)+)?}} hay {{((a+)+)*}}), hoặc pattern có backreference đều không được hưởng tối ưu này. Vì vậy chạy thử ví dụ ReDoS kinh điển {{(a+)+}} trên Java 17 thấy nhanh rồi kết luận "Java miễn nhiễm" là sai: chỉ cần thêm cận trên, hoặc bọc nó trong một group có lượng từ, là nổ lại (đo trên JDK 17.0.12: {{^(([0-9]+)+)?[A-Z]$}} với 30 chữ số rồi một dấu chấm than mất gần 1 phút). Bản dùng {{*}} cũng chưa hẳn an toàn: chi phí của nó vẫn tăng theo bình phương độ dài (5.000 ký tự đọc 37,5 triệu lần, khoảng 0,8 giây).

### Vì sao 9 request làm cả hệ thống chậm
- Mỗi request chiếm trọn một thread Tomcat và tới một vCPU. Pod có 2 vCPU nên từ request thứ hai trên cùng pod CPU đã chạm trần; tới request thứ ba thì 3 thread chia nhau 2 vCPU (top -H: 3 thread, mỗi thread khoảng 66%). Request bình thường phải tranh phần CPU ít ỏi còn lại, p99 lên 14 giây.
- Gateway timeout 30 giây chỉ làm gateway trả 504 cho client và đóng kết nối tới pod. Tomcat không biết kết nối đã đóng cho tới khi ghi response, nên không dừng thread đang xử lý request; kể cả có gọi {{Thread.interrupt()}} thì {{Matcher}} cũng không kiểm tra cờ interrupt. Thread chỉ thoát khi regex chạy xong (100 ký tự: hơn 10 phút; 1.000 ký tự: không bao giờ) hoặc khi JVM chết.
- {{@Size(max = 100)}} không chặn trước được: Bean Validation không đảm bảo thứ tự kiểm tra các constraint trên cùng một field và mặc định kiểm tra tất cả, nên regex vẫn chạy trên chuỗi 10.000 ký tự. Hơn nữa, chính payload 100 ký tự (vừa đúng giới hạn) cũng đủ treo hơn 10 phút.

### Dẫn chứng trong artifact
- {{gateway-access.log}}: 9 request từ 203.0.113.57, req_len 482 / 1382 / 10382 byte ứng với fullName 100 / 1.000 / 10.000 ký tự, tất cả 504 sau 30 giây. Nginx ghi log lúc request kết thúc, nên giờ đến = giờ ghi log trừ rt: ba request vào pod k2xqp đến lúc 09:12:05, 09:13:20 và 09:14:30. Request thật của khách đến cùng pod lúc 09:15:07 bị app bỏ cuộc sau 10 giây (499: client đóng kết nối), đúng lỗi "Hệ thống bận".
- {{top-H-k2xqp.txt}}: 3 thread {{http-nio-8080-e}} trạng thái R, 66,7% + 66,4% + 65,9% = 199%, tức trần 2 vCPU. TIME+ 2:53, 1:38, 0:28 khớp với 3 request tới pod này lúc 09:12:05, 09:13:20, 09:14:30: thread đầu chạy một mình 75 giây, rồi hai thread mỗi thread một vCPU trong 70 giây, rồi ba thread chia 2 vCPU trong 42 giây, nên được 75 + 70 + 28 = 173 giây (2:53); thread thứ hai 70 + 28 = 98 giây (1:38); thread thứ ba 28 giây.
- {{jstack-k2xqp-0915.txt}}: PID 93 / 97 / 104 chính là nid 0x5d / 0x61 / 0x68; cả ba RUNNABLE trong chuỗi {{Pattern$Loop}} / {{GroupTail}} / {{Ques}} lặp lại ngay trên {{FullNameValidator.isValid(FullNameValidator.java:16)}}. Chụp lại sau 10 giây vẫn ở đó, cpu mỗi thread tăng thêm khoảng 6.600 ms: thread không chờ khoá hay I/O mà đang tính toán thật, chỉ là không bao giờ xong.
- {{OpenAccountRequest.java}}: {{@Size(max = 100)}} nằm cạnh {{@ValidFullName}} trên cùng field, không có group sequence nào bắt nó chạy trước.`,
  "fix": `**Tóm tắt:** Viết lại regex để mỗi chuỗi chỉ có đúng một cách khớp (dấu cách giữa các từ là bắt buộc), kiểm tra độ dài ngay trong validator trước khi chạy regex, và coi mọi regex chạy trên input người dùng là bề mặt tấn công: test bằng chuỗi dài sai ở ký tự cuối, review mọi lượng từ lồng nhau.

### Cách sửa trong bài
~~~java
static final int MAX_LENGTH = 100;   // = độ dài cột full_name
// một từ, rồi 1-6 lần cụm "dấu cách BẮT BUỘC + một từ"
private static final Pattern FULL_NAME = Pattern.compile("^\\\\p{L}+(?: \\\\p{L}+){1,6}$");

boolean isValid(CharSequence value) {
    if (value == null || value.length() > MAX_LENGTH) return false;   // rẻ, chạy trước regex
    return FULL_NAME.matcher(value).matches();
}
~~~
- **Vì sao hết bùng nổ:** mỗi lần lặp **bắt buộc** mở đầu bằng một dấu cách, mà chữ cái thì không bao giờ khớp dấu cách. Ranh giới giữa các từ bị khoá vào đúng vị trí dấu cách, nên một chuỗi chỉ có một cách tách duy nhất. Khi chuỗi sai, engine chỉ nhả lại từng chữ của từ đang dở, và mỗi lần thử thất bại ngay vì chữ cái không phải dấu cách. Đo trên JDK 17.0.12 (bỏ qua kiểm tra độ dài): 297 lần đọc cho chuỗi 100 ký tự, 30.000 lần cho chuỗi khoảng 10.000 ký tự, tức tuyến tính, thay vì khoảng 5 x 10^10 lần với regex cũ.
- **Vì sao đúng luật nghiệp vụ:** phải có ít nhất một dấu cách nên "Nguyễn" bị từ chối; tối đa 1 + 6 = 7 từ; hai dấu cách liền nhau, dấu chấm, chữ số đều bị từ chối.
- **Vì sao kiểm tra độ dài nằm trong validator:** ở đây nó chắc chắn chạy trước regex, không phụ thuộc thứ tự constraint của Bean Validation. Nhưng nó chỉ là lớp phụ: chặn chuỗi 10.000 ký tự rẻ hơn, còn chuỗi 100 ký tự thì chỉ regex không mơ hồ mới cứu được (test {{payload_su_co_100_ky_tu}}).
- **Vì sao Pattern để static final:** compile một lần, dùng lại. {{Pattern}} an toàn khi dùng chung giữa các thread, còn {{Matcher}} thì không, nên mỗi lần gọi tạo một {{Matcher}} mới như trên.

### Các cách sửa khác và đánh đổi
| Cách | Ưu điểm | Nhược điểm |
|---|---|---|
| Regex không mơ hồ (bài này) | Tuyến tính, vẫn ngắn gọn | Người sửa phải hiểu vì sao nó không mơ hồ |
| Possessive ({{++}}) hoặc atomic group ({{(?>...)}}) | Sửa nhanh tại chỗ, cấm engine nhả lại ký tự | Dễ đổi luôn ngữ nghĩa nếu đặt sai chỗ; vẫn phải test lại |
| Bỏ regex, tự duyệt chuỗi với {{Character.isLetter}} | Kiểm soát hoàn toàn, O(n) | Code dài hơn, dễ sót trường hợp |
| Thư viện RE2/J (engine thời gian tuyến tính) | Đảm bảo tuyến tính cho mọi pattern | Thêm dependency, không hỗ trợ backreference và lookaround |
| Chỉ thêm giới hạn độ dài | Rẻ | Không đủ: chuỗi 100 ký tự vẫn treo hơn 10 phút |

### Trên production thật
- **Chặn sớm nhiều lớp:** giới hạn kích thước body ở gateway/Ingress; nếu muốn {{@Size}} chắc chắn chạy trước constraint đắt thì dùng {{@GroupSequence}} (group sau chỉ được kiểm tra khi group trước không có vi phạm).
- **Regex có hạn mức thời gian:** {{java.util.regex}} không có timeout. Khi buộc phải chạy regex phức tạp trên input không tin cậy, bọc input bằng một {{CharSequence}} tự kiểm tra deadline (hoặc đếm bước) trong {{charAt}} và ném exception khi quá hạn, đúng kỹ thuật mà test của bài này dùng để đếm bước.
- **Quan sát:** cảnh báo khi một request chạy quá lâu (Tomcat có {{StuckThreadDetectionValve}} để ghi log thread bị kẹt), cảnh báo khi CPU cao mà throughput giảm; flame graph từ JFR hoặc async-profiler dồn vào {{java.util.regex.Pattern}} là dấu hiệu rõ nhất.
- **Ứng cứu khi đang cháy:** chặn IP hoặc mẫu payload ở WAF, tắt luật bằng feature flag, rồi mới restart pod. Restart trước mà nguồn tấn công còn đó thì vài phút sau lại cháy, đúng như 47 phút trong sự cố này.
- **Tiếng Việt và Unicode:** có bộ gõ sinh "Unicode tổ hợp" (chữ cái + dấu rời). Dấu rời thuộc nhóm mark chứ không phải letter, nên regex chỉ nhận chữ cái sẽ từ chối họ tên đó. Chuẩn hoá về NFC bằng {{java.text.Normalizer}} trước khi kiểm tra và trước khi lưu.

### Phòng ngừa
- Code review: cảnh giác với lượng từ lồng nhau mà phần bên trong có thể khớp cùng một đoạn theo nhiều cách, như (X+)+, (X+Y?)* với Y tuỳ chọn, (X|X)*, và các vòng lặp có cận trên bọc quanh chúng. Câu cần hỏi: "chuỗi này có bao nhiêu cách để khớp?". Nhiều hơn một là có mùi.
- Test bắt buộc cho mọi regex chạy trên input người dùng: chuỗi rất dài **sai ở ký tự cuối**, giới hạn bằng số bước hoặc timeout cứng, chứ không chỉ vài họ tên đẹp.
- Bật static analysis trong CI: CodeQL có query phát hiện regex kém hiệu quả có thể gây ReDoS.

### Liên hệ phỏng vấn
"CPU 100%, bạn điều tra thế nào?" là câu kinh điển. Kể theo trình tự: {{top -H}} tìm thread nóng, đổi PID sang hex, tìm {{nid}} tương ứng trong jstack, chụp hai lần cách nhau vài giây thấy vẫn RUNNABLE ở cùng chỗ, stack toàn {{java.util.regex}} lặp lại, kết luận catastrophic backtracking. Điểm cộng của Senior: giải thích được vì sao chỉ chuỗi **sai** mới chậm, vì sao timeout ở gateway không dừng được thread, vì sao {{@Size}} không cứu, và biết rằng JDK hiện đại có tối ưu cho vòng lặp không giới hạn nhưng không cho lượng từ có cận trên.

> Senior tip: Khi review một regex, hãy hỏi "chuỗi này có bao nhiêu cách để khớp?". Nếu câu trả lời là "nhiều", regex đó vừa có thể sai nghiệp vụ (như "Nguyễn" lọt luật 2-7 từ) vừa là một lỗ DoS đang chờ người tìm ra; sửa tận gốc bằng cách làm regex không mơ hồ, còn giới hạn độ dài chỉ là lớp phụ.`,
  "related": ["scenario-205","scenario-144","jvm-006","devops-057","api-025"],
  "tags": ["ReDoS","regex","catastrophic backtracking","Bean Validation","CPU 100%","jstack","top -H","bug"]
}

);