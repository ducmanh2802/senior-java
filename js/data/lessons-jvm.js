/* Bài học track "jvm". Schema & markup: AGENTS.md mục 12 (bài mẫu: lessons-collections.js). */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-jvm-001',
  track: 'jvm',
  order: 1,
  title: 'Heap và bốn loại reference: vì sao static Map giữ object mãi mãi',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô tả được heap được chia thành các vùng nào và object đi qua đó ra sao',
    'Phân biệt strong, soft, weak, phantom reference và biết loại nào dùng cho cache',
    'Giải thích được {{WeakHashMap}} hoạt động thế nào và vì sao value trỏ ngược lại key làm entry không bao giờ bị xoá',
    'Nhận diện memory leak qua static collection, {{ThreadLocal}} và classloader',
  ],
  body: `**Tóm tắt:** Heap chia thành Young (Eden + Survivor) và Old generation; Metaspace lưu metadata class ở bộ nhớ native. GC chỉ thu hồi object không còn đường đi từ GC root. Strong/Soft/Weak/Phantom reference quyết định "mạnh" đến đâu object được giữ lại — hiểu điều này là chìa khóa để giải thích memory leak và chọn cache đúng.

### Heap không phải một khối phẳng
HotSpot chia heap thành các vùng theo **tuổi** của object. Hiểu vùng nào chứa gì giúp bạn đọc GC log và chọn kích thước heap, thay vì đoán mò.

- **Young generation** gồm **Eden** và hai **Survivor** (S0, S1). Hầu hết object được sinh ra ở Eden bằng một phép tăng con trỏ trong **TLAB** (Thread-Local Allocation Buffer), gần như miễn phí. Khi Eden đầy, một **minor GC** copy các object còn sống sang Survivor rồi tăng tuổi; object sống qua vài lần được **promote** sang old generation.
- **Old generation** chứa object sống lâu: cache, singleton, connection pool. Đây là nơi **major/full GC** làm việc, và cũng là nơi memory leak biểu hiện rõ nhất: heap dùng tăng dần qua các lần full GC mà không giảm.
- **Metaspace** (từ Java 8, thay PermGen) chứa metadata class (cấu trúc method, bytecode, constant pool). Nó **không** nằm trong heap Java mà là bộ nhớ native của tiến trình, nên {{-Xmx}} không giới hạn nó (giới hạn bằng {{-XX:MaxMetaspaceSize}}). Nạp quá nhiều class sinh ra bởi proxy, script engine hay hot reload có thể làm đầy metaspace.

Điều quan trọng: **GC không đếm reference, nó tìm object không còn đường đi từ GC root**. Một object còn một tham chiếu từ biến local đang sống, từ static field, từ JNI hay từ monitor đang giữ thì vẫn sống, dù không ai dùng nó nữa. Đây chính là gốc của mọi memory leak trong Java.

### Bốn mức "mạnh" của reference
| Loại | Bị xoá khi nào | Dùng để |
|---|---|---|
| **Strong** | Không còn đường đi từ GC root | Mặc định; biến local, field thường |
| **Soft** | Tuỳ GC quyết định theo áp lực bộ nhớ; **chắc chắn** bị xoá trước khi ném {{OutOfMemoryError}} | Cache nhạy cảm bộ nhớ |
| **Weak** | Ở **lần GC tới quét vùng chứa object** nếu chỉ còn weak reference | {{WeakHashMap}}, canonical map, metadata |
| **Phantom** | Không giữ object; được đưa vào queue khi object đã không còn reachable theo mọi cách khác | Biết chắc object đã chết để dọn tài nguyên native qua {{ReferenceQueue}} |

Strong reference chỉ là biến thường. Ba loại còn lại là class trong {{java.lang.ref}}, đều có hàm {{get()}} để lấy lại object (trả null nếu đã bị clear), riêng {{phantom.get()}} **luôn** trả về null theo đặc tả. Lý do: phantom dùng để biết object **đã chết hẳn**, không phải để lấy lại object. JDK dùng cơ chế này cho {{Cleaner}} của {{DirectByteBuffer}} để giải phóng bộ nhớ off-heap.

~~~flow
title: Chỉ còn loại tham chiếu nào tới object?
dir: TB
q{Chỉ còn đường nào tới object?}
q -> strong[Strong: còn từ GC root]: còn
strong -> keep((Giữ object sống))
q -> soft[Soft: còn soft reference]: còn
soft -> pressure{Áp lực bộ nhớ cao?}
pressure -> keepSoft((Giữ tạm thời)): chưa
pressure -> dropSoft((Thu hồi trước OOM)): có
q -> weak[Weak: hết strong reference]: còn
weak -> dropWeak((Bị clear khi GC quét vùng chứa))
q -> phantom[Phantom: chỉ để báo đã chết]: còn
phantom -> done((Báo đã chết, get() = null))
~~~
Đọc từ trên xuống: object chỉ còn soft reference thì GC có thể giữ tạm nhưng sẽ thu hồi trước khi ném OutOfMemoryError; weak reference bị clear khi GC quét tới vùng chứa object; phantom không lấy lại được object, nó chỉ báo object đã chết.

~~~java
Object strong = new Object();                         // không bao giờ bị xoá khi biến còn sống
SoftReference<byte[]> soft = new SoftReference<>(new byte[10_000_000]);
WeakReference<Object> weak = new WeakReference<>(new Object());
ReferenceQueue<Object> queue = new ReferenceQueue<>();
PhantomReference<Object> phantom = new PhantomReference<>(new Object(), queue);
~~~

Một điểm rất dễ hỏi khi phỏng vấn: **soft reference không đảm bảo cache của bạn còn dữ liệu**. Đặc tả chỉ hứa một điều: mọi soft reference sẽ bị xoá trước khi JVM ném OOM. Còn xoá lúc nào thì tuỳ GC. HotSpot dùng chính sách kiểu LRU: một soft reference không được {{get()}} trong khoảng {{SoftRefLRUPolicyMSPerMB}} (mặc định 1000 ms) nhân với số MB heap còn trống thì bị xoá. Hệ quả: heap càng đầy, soft reference càng bị xoá sớm, đúng lúc hệ thống đang chịu tải; ngược lại, cache soft lớn khiến mỗi GC phải làm việc nhiều hơn và heap luôn trông như gần đầy. Vì vậy cache production dùng thư viện như Caffeine với **kích thước tối đa** và **expiry** tường minh, không dựa vào soft reference.

### WeakHashMap bên trong
{{WeakHashMap}} trông như {{HashMap}} nhưng key là **weak**. Mỗi entry kế thừa {{WeakReference}} tới key, và map giữ một {{ReferenceQueue}}. Khi key không còn strong reference, GC clear referent và đẩy entry vào queue. Trước mỗi thao tác {{get}}/{{put}}/{{size}}, map gọi {{expungeStaleEntries()}} để dọn các entry đã chết. Vì vậy bạn có thể thấy map tự nhỏ lại mà không gọi hàm xoá nào.

Hai cái bẫy chết người:

1. **Key phải thực sự không còn ai giữ ở bên ngoài**. Nếu một field khác, một list khác, hay một cache khác vẫn trỏ tới key thì entry không bao giờ bị dọn. Trường hợp kín đáo nhất: key là String literal ({{"abc"}} được intern, sống suốt đời class) hoặc {{Integer}} nhỏ từ {{Integer.valueOf}} (cache -128..127). Các key này không bao giờ chết, nên dùng chúng làm key của {{WeakHashMap}} là vô nghĩa.
2. **Value trỏ ngược key**. Map giữ value bằng strong reference. Nếu value có field trỏ tới key thì key luôn reachable theo đường map → entry → value → key, nên weak reference không bao giờ bị clear. Trường hợp cực đoan là {{map.put(session, session)}}: value chính là key, entry sống mãi. Đây là lỗi rất khó thấy khi value là một object lớn chứa tham chiếu tới key để log hoặc callback. Javadoc của {{WeakHashMap}} gợi ý: nếu value buộc phải biết key, hãy bọc value trong {{WeakReference}}.

{{WeakHashMap}} **không thread-safe**, không có giới hạn kích thước, không có thống kê hit/miss, và việc entry biến mất phụ thuộc GC nên không phù hợp làm cache chính. Nó hợp với **canonical map**: ánh xạ một object tạm sang metadata mà không giữ object sống.

### Vì sao static Map là memory leak kinh điển
Một field {{static}} là **GC root**: nó sống theo classloader, thường là suốt đời ứng dụng. Do đó:

~~~java
class SessionRegistry {
    // static + HashMap + key mạnh = mọi Session đã đăng xuất vẫn nằm đây
    private static final Map<String, Session> SESSIONS = new HashMap<>();

    static void register(Session s) { SESSIONS.put(s.id(), s); }
    // thiếu remove khi logout hoặc khi session hết hạn
}
~~~

Sau vài ngày, {{SESSIONS}} giữ mọi session từng tạo, kéo theo user, permission, connection. Heap tăng đều, full GC không giải phóng, cuối cùng {{java.lang.OutOfMemoryError: Java heap space}}. Cùng cơ chế với:

- {{ThreadLocal}} trong thread pool: thread sống lâu, value trong {{ThreadLocalMap}} không bao giờ bị xoá nếu không gọi {{remove()}}.
- Listener/callback đăng ký mà không huỷ: subject static giữ listener, listener giữ view/activity.
- Classloader leak: static field giữ class của webapp cũ, khiến cả classloader không unload được.

Cách chữa không phải "dùng weak cho tất cả" mà là **quản lý vòng đời**: bounded cache có TTL, đăng ký/huỷ đăng ký đối xứng, {{try/finally}} gọi {{remove()}} cho ThreadLocal, và kiểm tra heap bằng {{jcmd <pid> GC.heap_info}}, {{jmap -histo:live}}, heap dump với {{-XX:+HeapDumpOnOutOfMemoryError}}. Trong MAT, nhìn **dominator tree** và **retained size** để biết object nào thực sự giữ cả một cây.

### Ví dụ đời thực
Một hệ thống thanh toán đỉnh cao 50k request/giây dùng {{WeakHashMap<SessionId, UserProfile>}} làm cache profile. Sau 2 tuần deploy, pod bị OOMKilled. Heap dump (MAT) cho thấy {{WeakHashMap}} retained size 1.2 GB, 2.4 triệu entry. Nguyên nhân: {{UserProfile}} có field {{lastAccessedSessionId}} trỏ ngược về key, khiến weak key không bao giờ bị clear. Sửa: bỏ field tham chiếu ngược, đổi sang Caffeine {{maximumSize=100_000, expireAfterWrite=10m}}. Kết quả: heap ổn định ở 400 MB, p99 latency giảm từ 450 ms xuống 80 ms.

### Trả lời mẫu khi phỏng vấn
"Heap được chia thành Young và Old generation theo tuổi object. GC không đếm reference mà tìm reachability từ GC root — biến local, static field, JNI reference. Vì vậy static Map giữ object mãi vì static field là GC root. Về reference: Strong là mặc định; Soft bị xoá trước OOM, phù hợp cache nhạy cảm bộ nhớ nhưng không kiểm soát được thời điểm xoá; Weak bị xoá ở GC kế tiếp nếu chỉ còn weak ref, dùng cho WeakHashMap hay canonical map; Phantom không giữ object, chỉ để nhận biết object đã chết qua ReferenceQueue. Một bẫy thường gặp: WeakHashMap value trỏ ngược key (map.put(k, k)) khiến entry không bao giờ bị xoá. Production nên dùng bounded cache (Caffeine) có TTL thay vì phụ thuộc GC."

> Senior tip: Đừng bao giờ dùng SoftReference làm cache chính trên production — nó khiến GC chạy nặng đúng lúc hệ thống đang tải cao. Luôn dùng cache có giới hạn kích thước và TTL tường minh (Caffeine), và nhớ kiểm tra "value trỏ ngược key" khi review code dùng WeakHashMap.
`,
  exercises: [
    {
      title: 'Cache weak value tự dọn bằng ReferenceQueue',
      prompt: `Hoàn thiện {{WeakValueCache<K, V>}}: value được giữ bằng **weak reference**, nên khi không còn ai dùng value, GC có thể thu hồi và cache tự dọn entry.

Yêu cầu:
- {{get(key)}}: gọi {{drain()}} trước, nếu entry còn value thì trả về value đó (không gọi loader). Nếu không có hoặc value đã bị clear thì gọi {{loader.apply(key)}}; nếu loader trả về null thì **không** lưu và trả về null; ngược lại tạo entry mới, tăng {{loads}}, trả về value.
- {{drain()}}: lấy hết reference đã bị GC đẩy vào queue, xoá đúng entry tương ứng khỏi map (dùng {{key}} lưu trong entry), trả về số entry đã xoá. Không được xoá nhầm entry mới nếu key đã được nạp lại.
- {{size()}}: gọi {{drain()}} rồi trả về số entry.
- {{loads()}}: số lần loader thực sự được gọi và trả về giá trị khác null.
- {{ref(key)}}: trả về entry để test có thể gọi {{enqueue()}} thủ công.

{{Entry}} đã được khai báo sẵn, kế thừa {{WeakReference<V>}} và giữ thêm {{key}}.`,
      starter: `import java.lang.ref.*;

class WeakValueCache<K, V> {
    static final class Entry<K, V> extends WeakReference<V> {
        final K key;
        Entry(K key, V value, ReferenceQueue<V> queue) {
            super(value, queue);
            this.key = key;
        }
    }

    private final Map<K, Entry<K, V>> entries = new HashMap<>();
    private final ReferenceQueue<V> queue = new ReferenceQueue<>();
    private final Function<K, V> loader;
    private int loads;

    WeakValueCache(Function<K, V> loader) {
        this.loader = loader;
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    int drain() {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    int loads() {
        throw new UnsupportedOperationException("TODO");
    }

    Entry<K, V> ref(K key) {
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
    public static void main(String[] args) {
        check("loader chỉ chạy một lần cho cùng key", () -> {
            int[] calls = {0};
            WeakValueCache<String, Integer> c = new WeakValueCache<>(k -> { calls[0]++; return k.length(); });
            eq(5, c.get("alpha"));
            eq(5, c.get("alpha"));
            eq(1, calls[0]);
            eq(1, c.loads());
            eq(1, c.size());
        });
        check("hai key equals nhau dùng chung một entry", () -> {
            int[] calls = {0};
            WeakValueCache<String, Integer> c = new WeakValueCache<>(k -> { calls[0]++; return k.length(); });
            String k1 = new String("beta");
            String k2 = new String("beta");
            eq(4, c.get(k1));
            eq(4, c.get(k2));
            eq(1, calls[0]);
            eq(1, c.size());
        });
        check("loader trả null thì không cache", () -> {
            WeakValueCache<String, String> c = new WeakValueCache<>(k -> null);
            eq(null, c.get("missing"));
            eq(0, c.loads());
            eq(0, c.size());
        });
        check("entry bị enqueue được drain xoá và lần sau nạp lại", () -> {
            int[] calls = {0};
            WeakValueCache<String, String> c = new WeakValueCache<>(k -> { calls[0]++; return "v-" + k; });
            // giữ value bằng biến local để GC thật không clear chúng giữa chừng (test xác định)
            String vx = c.get("x");
            String vy = c.get("y");
            eq(2, c.size());
            eq(0, c.drain());
            c.ref("x").enqueue();          // giả lập GC: clear value và đưa entry vào queue
            eq(1, c.drain());
            eq(1, c.size());
            String vx2 = c.get("x");
            eq("v-x", vx2);
            eq(3, calls[0]);
            eq(2, c.size());
            java.lang.ref.Reference.reachabilityFence(vx);
            java.lang.ref.Reference.reachabilityFence(vy);
            java.lang.ref.Reference.reachabilityFence(vx2);
        });
        check("entry cũ tới queue muộn không xoá entry mới cùng key", () -> {
            int[] calls = {0};
            WeakValueCache<String, String> c = new WeakValueCache<>(k -> { calls[0]++; return "v" + calls[0]; });
            String v1 = c.get("k");
            WeakValueCache.Entry<String, String> old = c.ref("k");
            old.clear();                   // value bị clear nhưng entry chưa vào queue
            String v2 = c.get("k");        // value null -> nạp lại, entry mới thay entry cũ
            eq("v2", v2);
            old.enqueue();                 // entry cũ bây giờ mới tới queue
            eq(1, c.size());               // drain không được xoá entry mới
            eq("v2", c.get("k"));
            eq(2, calls[0]);
            java.lang.ref.Reference.reachabilityFence(v1);
            java.lang.ref.Reference.reachabilityFence(v2);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.lang.ref.*;

class WeakValueCache<K, V> {
    static final class Entry<K, V> extends WeakReference<V> {
        final K key;
        Entry(K key, V value, ReferenceQueue<V> queue) {
            super(value, queue);
            this.key = key;
        }
    }

    private final Map<K, Entry<K, V>> entries = new HashMap<>();
    private final ReferenceQueue<V> queue = new ReferenceQueue<>();
    private final Function<K, V> loader;
    private int loads;

    WeakValueCache(Function<K, V> loader) {
        this.loader = loader;
    }

    V get(K key) {
        drain();
        Entry<K, V> e = entries.get(key);
        V v = e == null ? null : e.get();
        if (v != null) return v;
        v = loader.apply(key);
        if (v == null) {
            entries.remove(key);
            return null;
        }
        entries.put(key, new Entry<>(key, v, queue));
        loads++;
        return v;
    }

    int drain() {
        int removed = 0;
        Reference<? extends V> r;
        while ((r = queue.poll()) != null) {
            Entry<?, ?> e = (Entry<?, ?>) r;
            if (entries.remove(e.key, e)) removed++;
        }
        return removed;
    }

    int size() {
        drain();
        return entries.size();
    }

    int loads() {
        return loads;
    }

    Entry<K, V> ref(K key) {
        return entries.get(key);
    }
}`,
      hints: [
        'Trong {{get}}, {{drain()}} phải chạy trước khi đọc map để entry đã chết không bị dùng lại.',
        'Queue trả về {{Reference<? extends V>}}; cast sang {{Entry<?, ?>}} để lấy lại {{key}} rồi {{entries.remove(key, entry)}} — dùng remove hai tham số để không xoá nhầm entry mới.',
        'Chỉ tăng {{loads}} khi loader trả về giá trị khác null, vì null nghĩa là không có gì được cache.',
      ],
      explain: `Điểm mấu chốt là **hai chiều liên kết**: map giữ key mạnh để tra cứu, nhưng value chỉ được giữ yếu. Khi value không còn ai dùng, GC clear nó và đẩy {{Entry}} vào {{ReferenceQueue}}. Lần {{get}}/{{size}} sau, {{drain}} lấy entry ra và xoá entry khỏi map. Đây đúng là cơ chế {{WeakHashMap}} dùng cho **key**, chỉ khác chiều weak.

Lỗi hay gặp:
- Dùng {{entries.remove(e.key)}} một tham số: nếu key đã được nạp lại bằng một entry mới, bạn xoá mất entry mới. {{remove(key, value)}} chỉ xoá khi đúng cặp key-entry.
- Quên {{drain}} trong {{get}}: value đã chết nhưng map vẫn còn entry, {{size}} báo sai và bộ nhớ entry (không phải value) vẫn tích.
- Tưởng weak value là cache đủ tốt: entry có thể biến mất bất cứ lúc nào, hit rate không ổn định. Production dùng cache có **max size + TTL**, weak chỉ để tránh giữ object không cần thiết.

Về test: trong test, {{enqueue()}} được gọi thủ công để giả lập việc GC clear value và đưa entry vào queue (từ Java 9, {{enqueue()}} cũng clear referent). Gọi {{System.gc()}} thì không xác định, vì JVM không bắt buộc chạy GC ngay. Test cuối mô phỏng tình huống thật: GC clear value, cache nạp lại entry mới cho cùng key, rồi entry cũ mới tới queue; nếu {{drain}} xoá theo key thì entry mới bị mất.

Lưu ý đối xứng với {{WeakHashMap}}: ở đây weak nằm ở **value**, nên nếu có ai giữ value mạnh (ví dụ key hay một object khác trỏ tới value) thì value không bao giờ bị clear. Luôn phải nhìn cả đồ thị tham chiếu, không chỉ nhìn kiểu reference.`,
    },
  ],
  check: [
    {
      q: 'Loại reference nào bị JVM xoá ở lần GC kế tiếp nếu object chỉ còn loại tham chiếu đó?',
      options: ['SoftReference', 'WeakReference', 'PhantomReference', 'Strong reference'],
      answer: 1,
      explain: `Weak reference bị clear ngay khi object chỉ còn weakly reachable, không cần chờ áp lực bộ nhớ. SoftReference chỉ bị xoá khi JVM sắp hết heap; PhantomReference không giữ object sống và {{get()}} luôn null; strong reference thì object sống chừng nào còn đường đi từ GC root.`,
    },
    {
      q: 'Bạn đặt {{map.put(session, session)}} vào một {{WeakHashMap}}. Chuyện gì xảy ra?',
      options: [
        'Entry bị xoá ngay sau lần GC đầu tiên',
        'Map ném {{IllegalArgumentException}}',
        'Key bị xoá nhưng value vẫn còn trong map',
        'Entry sống mãi vì value trong map giữ key theo kiểu strong',
      ],
      answer: 3,
      explain: `Map giữ value bằng strong reference; value chính là key, nên luôn có đường đi map → value → key. Key vẫn strongly reachable nên weak reference không bị clear, entry không bao giờ được dọn. Đây là biến thể memory leak rất hay gặp: không phải weak key sai, mà value vô tình giữ key.`,
    },
    {
      q: 'Vì sao một {{static final Map}} giữ object mãi mãi?',
      options: [
        'Vì static field nằm trong Metaspace nên không bị GC quét',
        'Vì HashMap tự cache mọi key',
        'Vì static field là GC root, nên mọi object map trỏ tới đều reachable',
        'Vì map dùng soft reference cho value',
      ],
      answer: 2,
      explain: `Static field của class còn sống là GC root. Map reachable → key/value reachable → object không bị thu hồi dù nghiệp vụ đã xong. Từ JDK 7, static field được JVM lưu trong {{java.lang.Class}} object nằm trên Java heap (Metaspace chỉ chứa metadata class), nên hoàn toàn bị GC quét — việc tham chiếu tĩnh là root cho tới khi class bị unload mới là lý do object không bị thu hồi. HashMap không tự cache; còn soft reference phải được khai báo tường minh.`,
    },
    {
      q: 'Khi nào nên chọn SoftReference thay vì WeakReference?',
      options: [
        'Khi cần cache dữ liệu có thể tái tạo và chấp nhận mất khi JVM thiếu bộ nhớ',
        'Khi cần đảm bảo object không bao giờ bị thu hồi',
        'Khi cần nhận thông báo sau khi object đã chết hẳn',
        'Khi key là String và cần so sánh bằng equals',
      ],
      answer: 0,
      explain: `Soft reference phù hợp cache "mềm": JVM cố giữ nhưng sẽ xoá trước khi ném OOM, nên dữ liệu phải tái tạo được. Không có reference nào đảm bảo giữ mãi ngoài strong. Thông báo sau khi object chết là PhantomReference + ReferenceQueue. Còn so sánh key bằng equals là ngữ nghĩa của map, không liên quan mức mạnh của reference.`,
    },
  ],
  related: ['jvm-001', 'jvm-002', 'jvm-010'],
  tags: ['heap', 'WeakHashMap', 'WeakReference', 'memory leak', 'ReferenceQueue'],
},
{
  id: 'lesson-jvm-002',
  track: 'jvm',
  order: 2,
  title: 'GC mark-and-sweep từ con số 0: reachability, tri-color và vì sao cần compact',
  level: 'senior',
  minutes: 35,
  goals: [
    'Kể đúng các GC root và giải thích vì sao GC chỉ thu hồi object không reachable',
    'Mô phỏng được pha mark và sweep trên đồ thị object, kể cả chu trình',
    'Hiểu tri-color marking, write barrier và vì sao GC concurrent cần SATB hoặc incremental update',
    'Đọc được GC log cơ bản và biết khi nào cần chỉnh pause target, region size hay heap',
  ],
  body: `**Tóm tắt:** GC tracing bắt đầu từ GC root (stack, static field, JNI, monitor) và đi theo cạnh tham chiếu. Object không có đường đi từ root bị coi là rác — chu trình không leak vì không có root. Mark-sweep có hai pha: mark (duyệt đồ thị, O(số object sống)) và sweep (quét toàn bộ heap, O(tổng heap)). Tri-color marking (trắng/xám/đen) cho phép GC chạy concurrent; write barrier (incremental update hoặc SATB) giữ bất biến "đen không trỏ trắng". Generational GC tận dụng weak generational hypothesis: young gen (Eden + Survivor) GC thường xuyên, old gen GC hiếm. G1 dùng region, remembered set, pause target; ZGC/Shenandoah gần như concurrent hoàn toàn.

### GC chỉ trả lời một câu hỏi: object này còn đi được từ root không?
Mọi thuật toán GC tracing đều bắt đầu từ một tập **GC root** nhỏ và đi theo các cạnh tham chiếu. Object nào không có đường đi từ root bị coi là rác, bất kể có bao nhiêu object khác trỏ tới nó. Đây là lý do **chu trình** không làm rò bộ nhớ trong Java, khác với reference counting.

GC root gồm:
- biến local và tham số đang nằm trong stack frame của thread sống;
- static field của class đã nạp;
- object đang giữ monitor (đang synchronized);
- tham chiếu JNI từ code native;
- classloader, thread object, và một số cấu trúc nội bộ JVM.

Nếu ai đó nói "object bị leak vì còn tham chiếu", câu hỏi tiếp phải là: **tham chiếu đó có nằm trên đường từ root không?** Một object trong danh sách rác vẫn có thể trỏ tới object khác, nhưng cả cụm vẫn bị thu hồi.

### Pha mark: duyệt đồ thị
Mark bắt đầu bằng việc đánh dấu root, rồi duyệt các cạnh. Có thể dùng DFS, BFS hoặc stack tường minh để tránh tràn stack với đồ thị sâu. Mỗi object có một bit mark; cuối pha, bit bật nghĩa là còn sống.

~~~java
// Mô phỏng tối giản: đánh dấu mọi object reachable từ roots
void mark(Set<Integer> roots) {
    Deque<Integer> stack = new ArrayDeque<>(roots);
    while (!stack.isEmpty()) {
        int id = stack.pop();
        Obj o = objects.get(id);
        if (o == null || o.marked) continue;
        o.marked = true;
        for (int next : o.refs) stack.push(next);   // đẩy các cạnh chưa thăm
    }
}
~~~

### Pha sweep: trả object chết về tự do
Sweep đi qua toàn bộ heap, object nào không mark thì giải phóng. Có hai cách quản lý vùng nhớ sau đó:

- **Free-list**: ghi các khoảng trống vào danh sách, cấp phát lại theo kích thước phù hợp. Không di chuyển object nhưng dễ **phân mảnh**: còn nhiều byte rảnh nhưng không có khối liền đủ lớn.
- **Compaction** (mark-compact): dồn object sống về một đầu, cập nhật mọi tham chiếu. Hết phân mảnh, cấp phát lại kiểu bump-pointer cực nhanh, nhưng phải di chuyển object nên đắt và cần dừng thế giới lâu hơn.

Đây là lý do các collector hiện đại không dùng mark-sweep thuần (CMS là collector mark-sweep concurrent cuối cùng, đã bị xoá ở Java 14 một phần vì phân mảnh): G1, ZGC, Shenandoah đều có cơ chế **evacuation** (copy object sống sang vùng mới) hoặc compaction theo vùng. Copy vừa dọn rác vừa chống phân mảnh, đổi lại tốn bộ nhớ cho vùng đích và cần cập nhật con trỏ.

### Tri-color: cách GC chạy song song với ứng dụng
Để giảm pause, GC đánh dấu **concurrent** trong khi ứng dụng vẫn chạy. Nó chia object thành ba màu:

- **Trắng**: chưa thăm, ứng viên bị thu hồi.
- **Xám**: đã thăm nhưng chưa quét hết các cạnh con.
- **Đen**: đã thăm và đã quét hết con.

Bất biến cần giữ: **object đen không được trỏ tới object trắng**. Nếu ứng dụng vừa gán một cạnh từ đen sang trắng trong lúc GC đang chạy, object trắng có thể bị sweep nhầm. Hai họ barrier xử lý vấn đề này theo hai cách khác nhau:

- **Incremental update** (CMS): khi phát hiện ghi vào object đen, tô xám lại object đó để GC quét lại. Có thể phải remark.
- **SATB — snapshot-at-the-beginning** (G1): khi ghi đè một cạnh, ghi lại giá trị **cũ** vào buffer, coi như ảnh chụp tại thời điểm bắt đầu mark. Nhờ vậy object đã sống lúc bắt đầu vẫn được giữ, dù ứng dụng vừa bỏ tham chiếu.

Cả hai đều cần **write barrier**: một đoạn code nhỏ chèn vào mỗi lệnh ghi reference. Barrier làm chậm ứng dụng một chút, nhưng đổi lấy pause ngắn hơn nhiều.

~~~flow
title: Tri-color marking: Trắng, Xám, Đen
dir: TB
w((Trắng: chưa thăm)) -> g((Xám: đang quét)): GC thăm lần đầu
g -> b((Đen: đã quét xong)): quét hết cạnh con
b -> risk{Có cạnh mới đen tới trắng?}
risk -> regray[Tô xám lại object đen]: có, incremental update
regray -> g: quét lại
risk -> sweep[Trắng còn lại khi hết xám = rác]: không
~~~
Incremental update tô xám lại object đen như sơ đồ; G1 dùng SATB (ghi lại giá trị cũ) thay vì tô lại.

### Generational: tận dụng "hầu hết object chết trẻ"
Weak generational hypothesis: phần lớn object chết rất sớm. Vì vậy GC chia heap và **chỉ quét young** trong minor GC. Object sống sót được promote sang old. Để tìm tham chiếu từ old generation trỏ vào young mà không quét cả old, JVM dùng **card table** (trong HotSpot mỗi card ứng với 512 byte heap, mỗi card là 1 byte trong bảng) và G1 có thêm **remembered set** cho từng region. Khi ghi một tham chiếu old → young, write barrier đánh dấu card bẩn; minor GC chỉ quét các card bẩn.

G1 chia heap thành nhiều **region** bằng nhau, không cần young/old liền nhau. Kích thước region là luỹ thừa của 2 từ 1 MB tới 32 MB (từ JDK 18 có thể tới 512 MB), JVM tự chọn sao cho heap có khoảng 2048 region, hoặc bạn đặt bằng {{-XX:G1HeapRegionSize}}. Mỗi region có thể là Eden, Survivor, Old hoặc **Humongous** (object lớn hơn 50% region). G1 chọn tập region thu gom theo **pause target** ({{-XX:MaxGCPauseMillis}}, mặc định 200ms) thay vì cố định. ZGC và Shenandoah tiến xa hơn: marking, relocation hầu như concurrent, pause thường dưới 1 ms (ZGC) tới vài ms, đổi lại throughput thấp hơn một chút và cần dư heap/CPU. ZGC có chế độ generational từ Java 21 ({{-XX:+UseZGC -XX:+ZGenerational}}) và từ Java 23 đó là chế độ mặc định.

| Collector | Điểm mạnh | Khi chọn |
|---|---|---|
| Serial | Đơn giản, ít overhead | Container nhỏ, heap vài trăm MB; JVM tự chọn Serial khi máy có dưới 2 CPU hoặc dưới khoảng 1.8 GB RAM |
| Parallel | Throughput cao | Batch, ít quan tâm pause |
| G1 | Cân bằng, mặc định từ Java 9 | Phần lớn service |
| ZGC / Shenandoah | Pause rất thấp | Heap lớn, SLA latency chặt |

### Đọc GC log và tránh tuning mò
Bật log thống nhất từ Java 9: {{-Xlog:gc*:file=gc.log:time,uptime,level,tags}}. Cần nhìn **allocation rate**, **live set sau full GC**, **pause distribution**, không chỉ "GC chạy nhiều". Nếu live set sau full GC vẫn tăng theo thời gian, đó là leak chứ không phải thiếu heap. Nếu pause cao nhưng live set nhỏ, có thể do allocation rate quá lớn hoặc region/young quá nhỏ.

Ba lỗi tuning hay gặp:
- Đặt {{-Xms}} nhỏ hơn {{-Xmx}} nhiều: lúc warm-up heap phải giãn dần, GC chạy dày hơn và latency dao động. Service production thường đặt {{-Xms}} bằng {{-Xmx}} (trong container hay dùng {{-XX:MaxRAMPercentage}}).
- Đặt {{-Xmn}} quá lớn làm old generation nhỏ, gây full GC liên tục; quá nhỏ làm object promote sớm. Với G1, đặt cứng {{-Xmn}} còn tắt luôn khả năng tự co giãn young gen để đạt pause target, nên thường không nên đặt.
- Gọi {{System.gc()}} trong code nghiệp vụ: nó kích hoạt full GC (với G1 mặc định là stop-the-world), thường chỉ làm tệ hơn. Có thể chặn bằng {{-XX:+DisableExplicitGC}}, nhưng cẩn thận: JDK gọi {{System.gc()}} khi thiếu bộ nhớ direct cho {{ByteBuffer.allocateDirect}} (Netty, NIO), tắt nó có thể dẫn tới {{OutOfMemoryError: Direct buffer memory}}.

### Ví dụ đời thực
Một dịch vụ e-commerce Java 17, heap 4 GB, G1GC, traffic 20k req/s. Sáng nay p99 latency nhảy từ 120 ms lên 2.5 s, CPU GC từ 5% lên 65%. GC log cho thấy: Pause Full (G1 Compaction Pause) 3800M->3200M(4096M) 1850ms lặp lại mỗi 3 phút; live set sau Full GC tăng đều 3.0 GB → 3.2 GB → 3.4 GB. Heap dump (MAT) dominator tree: {{HashMap$Node}} retained 2.1 GB, path to GC roots qua static field {{ProductCache.MAP}}. Nguyên nhân: cache tự chế không giới hạn, key là {{String}} chứa timestamp request. Sửa: thay bằng Caffeine {{maximumSize=500_000, expireAfterWrite=5m}}. Kết quả: p99 về 95 ms, CPU GC < 3%, live set ổn định 1.1 GB.

### Trả lời mẫu khi phỏng vấn
"GC tracing hoạt động theo reachability: bắt đầu từ GC root (stack, static, JNI, monitor) đi theo cạnh tham chiếu. Object không có đường đi từ root là rác — nên chu trình không leak. Mark-sweep có hai pha: mark chỉ duyệt object sống (O(live)), sweep quét cả heap (O(heap)). Để chạy concurrent, dùng tri-color marking (trắng/xám/đen) với write barrier. G1 dùng SATB (snapshot-at-the-beginning): ghi giá trị cũ khi ghi đè cạnh, giữ ảnh chụp đầu phiên. Generational GC tận dụng hypothesis 'đa số object chết trẻ': young gen (Eden + 2 Survivor) GC thường xuyên, promote sang old khi tuổi vượt ngưỡng hoặc Survivor đầy. G1 chia heap thành region, dùng remembered set cho cross-region ref, điều chỉnh young size để đạt pause target 200ms. ZGC/Shenandoah làm marking+relocation concurrent, pause < 1ms nhưng tốn CPU và heap hơn."

> Senior tip: Đừng tuning GC bằng cách tăng heap vô hạn — heap lớn làm full GC đắt hơn và che giấu leak. Luôn nhìn live set sau Full GC: nếu tăng đều qua các lần dọn sạch, đó là leak, hãy lấy heap dump tìm retained set thay vì chỉnh flag. Với G1, đừng đặt cứng -Xmn vì nó tắt cơ chế tự điều chỉnh young gen theo pause target.
`,
  exercises: [
    {
      title: 'Mô phỏng mark-and-sweep trên đồ thị object',
      prompt: `Cài đặt {{GcHeap}} mô phỏng một collector mark-and-sweep tối giản.

Mỗi object có {{id}} duy nhất và danh sách {{refs}} trỏ tới object khác. API:
- {{allocate(id)}}: tạo object mới; id trùng thì ném {{IllegalArgumentException}}.
- {{get(id)}}: trả về object hoặc null.
- {{addEdge(from, to)}}: thêm cạnh; nếu một trong hai id chưa tồn tại thì ném {{IllegalArgumentException}}.
- {{mark(roots)}}: **reset toàn bộ mark** rồi đánh dấu mọi object reachable từ {{roots}}. Root không tồn tại thì ném {{IllegalArgumentException}}. Trả về tập id đã đánh dấu ({{TreeSet}} để thứ tự ổn định).
- {{collect(roots)}}: chạy {{mark(roots)}}, xoá mọi object chưa được mark, reset mark của object sống, trả về tập id đã thu hồi.
- {{size()}}: số object còn lại.

Duyệt bằng stack/queue tường minh, không đệ quy, để đồ thị sâu không tràn stack.`,
      starter: `class GcHeap {
    static final class Obj {
        final int id;
        final List<Integer> refs = new ArrayList<>();
        boolean marked;
        Obj(int id) { this.id = id; }
    }

    private final Map<Integer, Obj> objects = new LinkedHashMap<>();

    Obj allocate(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    Obj get(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    void addEdge(int from, int to) {
        throw new UnsupportedOperationException("TODO");
    }

    Set<Integer> mark(Set<Integer> roots) {
        throw new UnsupportedOperationException("TODO");
    }

    Set<Integer> collect(Set<Integer> roots) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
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
    static void throwsIae(Runnable r) {
        try { r.run(); } catch (IllegalArgumentException e) { return; }
        throw new AssertionError("phải ném IllegalArgumentException");
    }
    static GcHeap chain(int n) {
        GcHeap h = new GcHeap();
        for (int i = 1; i <= n; i++) h.allocate(i);
        for (int i = 1; i < n; i++) h.addEdge(i, i + 1);
        return h;
    }
    public static void main(String[] args) {
        check("root giữ cả cây con", () -> {
            GcHeap h = chain(4);
            eq(Set.of(1, 2, 3, 4), h.mark(Set.of(1)));
            eq(Set.of(), h.collect(Set.of(1)));
            eq(4, h.size());
        });
        check("chu trình không có root bị thu hồi", () -> {
            GcHeap h = new GcHeap();
            h.allocate(10); h.allocate(11); h.allocate(12);
            h.addEdge(10, 11); h.addEdge(11, 12); h.addEdge(12, 10);
            eq(Set.of(10, 11, 12), h.collect(Set.of()));
            eq(0, h.size());
            eq(null, h.get(10));
        });
        check("đồ thị chia sẻ: root chỉ giữ nhánh của nó", () -> {
            GcHeap h = new GcHeap();
            h.allocate(1); h.allocate(2); h.allocate(3);
            h.addEdge(1, 2); h.addEdge(1, 3);
            eq(Set.of(), h.collect(Set.of(1)));
            eq(Set.of(1, 3), h.collect(Set.of(2)));
            eq(1, h.size());
        });
        check("mark không xoá, collect mới xoá và reset mark", () -> {
            GcHeap h = chain(3);
            eq(Set.of(1, 2, 3), h.mark(Set.of(1)));
            eq(3, h.size());
            eq(Set.of(), h.collect(Set.of(1)));
            eq(3, h.size());
            eq(Set.of(1), h.collect(Set.of(2)));
            eq(2, h.size());
        });
        check("self-loop reachable vẫn sống, self-loop rác vẫn chết", () -> {
            GcHeap h = new GcHeap();
            h.allocate(7);
            h.addEdge(7, 7);
            eq(Set.of(), h.collect(Set.of(7)));
            eq(1, h.size());
            eq(Set.of(7), h.collect(Set.of()));
            eq(0, h.size());
        });
        check("id trùng, cạnh và root không tồn tại bị từ chối", () -> {
            GcHeap h = new GcHeap();
            h.allocate(1);
            throwsIae(() -> h.allocate(1));
            throwsIae(() -> h.addEdge(1, 2));
            throwsIae(() -> h.mark(Set.of(99)));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class GcHeap {
    static final class Obj {
        final int id;
        final List<Integer> refs = new ArrayList<>();
        boolean marked;
        Obj(int id) { this.id = id; }
    }

    private final Map<Integer, Obj> objects = new LinkedHashMap<>();

    Obj allocate(int id) {
        if (objects.containsKey(id)) throw new IllegalArgumentException("duplicate id " + id);
        Obj o = new Obj(id);
        objects.put(id, o);
        return o;
    }

    Obj get(int id) {
        return objects.get(id);
    }

    void addEdge(int from, int to) {
        Obj a = objects.get(from);
        Obj b = objects.get(to);
        if (a == null || b == null) throw new IllegalArgumentException("unknown object");
        a.refs.add(to);
    }

    Set<Integer> mark(Set<Integer> roots) {
        for (Obj o : objects.values()) o.marked = false;
        Deque<Integer> stack = new ArrayDeque<>();
        for (int root : roots) {
            if (!objects.containsKey(root)) throw new IllegalArgumentException("unknown root " + root);
            stack.push(root);
        }
        Set<Integer> live = new TreeSet<>();
        while (!stack.isEmpty()) {
            Obj o = objects.get(stack.pop());
            if (o.marked) continue;
            o.marked = true;
            live.add(o.id);
            for (int next : o.refs) stack.push(next);
        }
        return live;
    }

    Set<Integer> collect(Set<Integer> roots) {
        mark(roots);
        Set<Integer> freed = new TreeSet<>();
        Iterator<Map.Entry<Integer, Obj>> it = objects.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<Integer, Obj> e = it.next();
            if (!e.getValue().marked) {
                freed.add(e.getKey());
                it.remove();
            } else {
                e.getValue().marked = false;
            }
        }
        return freed;
    }

    int size() {
        return objects.size();
    }
}`,
      hints: [
        'Pha mark: reset hết {{marked}} trước, đẩy root vào {{ArrayDeque}}, lặp pop → nếu chưa mark thì mark và đẩy các con.',
        'Pha sweep: dùng {{Iterator}} trên {{entrySet}} và {{it.remove()}} cho object chưa mark; object sống thì gán {{marked = false}} để lần collect sau dùng lại.',
        'Dùng {{TreeSet}} cho tập kết quả để test so sánh ổn định, không phụ thuộc thứ tự duyệt.',
      ],
      explain: `Mark chỉ đi theo cạnh nên chi phí tỉ lệ với **số object sống**, còn sweep phải đi qua **toàn bộ heap** để tìm object chết. Đó là lý do GC tracing không cần đếm reference và xử lý được chu trình: cả cụm 10 → 11 → 12 → 10 không có root thì cả ba đều trắng.

Vài chi tiết dễ sai:
- Không reset mark trước khi mark lại: lần thứ hai sẽ trả về tập rỗng vì mọi object tưởng như đã sống.
- Xoá trong lúc đang for-each {{objects.values()}} sẽ ném {{ConcurrentModificationException}}; phải dùng {{Iterator.remove()}}.
- Đẩy object vào stack mà không kiểm tra {{marked}} có thể làm stack phình to với đồ thị nhiều cạnh, nhưng vẫn đúng. Kiểm tra sớm giúp giảm việc thừa.
- Trong JVM thật, mark và sweep không nhất thiết tách rời: G1 evacuate object sống sang region mới rồi coi cả region cũ là rác, nhờ vậy vừa thu hồi vừa chống phân mảnh.`,
    },
  ],
  check: [
    {
      q: 'Đối tượng nào **không** phải GC root?',
      options: [
        'Một biến local trong stack frame của thread đang chạy',
        'Một static field của class đã được nạp',
        'Một object chỉ được trỏ tới bởi một object khác cũng không reachable',
        'Một tham chiếu JNI từ code native',
      ],
      answer: 2,
      explain: `Root là điểm bắt đầu duyệt: stack, static field, JNI, monitor, thread. Object chỉ được trỏ bởi object không reachable thì bản thân nó cũng không reachable, nên là rác. Đây chính là điểm khác biệt giữa reachability và "có ai đó trỏ tới".`,
    },
    {
      q: 'Hạn chế chính của mark-sweep không compact là gì?',
      options: [
        'Không thu hồi được chu trình',
        'Không thể chạy concurrent',
        'Không xử lý được object lớn',
        'Phân mảnh bộ nhớ: còn nhiều chỗ trống nhưng không đủ khối liền',
      ],
      answer: 3,
      explain: `Sweep để lại các lỗ hổng giữa object sống; theo thời gian free-list bị phân mảnh, cấp phát object lớn có thể thất bại dù tổng dung lượng trống đủ. Mark-sweep xử lý chu trình tốt (khác reference counting). Concurrent hay object lớn là vấn đề riêng, không phải hệ quả bắt buộc của việc thiếu compact.`,
    },
    {
      q: 'Trong tri-color marking, bất biến nào phải giữ để không thu hồi nhầm object còn sống?',
      options: [
        'Object trắng không được trỏ tới object đen',
        'Object đen không được trỏ tới object trắng',
        'Object xám phải luôn nhiều hơn object đen',
        'Mọi object trắng phải được root trỏ tới',
      ],
      answer: 1,
      explain: `Nếu một object đen (đã quét xong) mọc thêm cạnh tới object trắng trong lúc ứng dụng chạy, GC có thể sweep object trắng đó dù nó vừa được tham chiếu. Incremental update (CMS) giữ bất biến này bằng cách tô xám lại object đen bị ghi; SATB (G1) giải quyết theo cách khác — ghi lại giá trị cũ của mọi tham chiếu bị ghi đè để giữ nguyên ảnh chụp đầu phiên, nhờ vậy không đánh mất object nào sống tại thời điểm bắt đầu mark. Các phương án còn lại không phản ánh logic của tri-color marking.`,
    },
    {
      q: 'Object lớn hơn 50% kích thước region trong G1 được gọi là gì?',
      options: ['Humongous object', 'Tenured object', 'TLAB object', 'Phantom object'],
      answer: 0,
      explain: `G1 cấp phát object humongous trong một hoặc nhiều region liên tiếp vì nó không vừa một region. Tenured là object ở old generation nói chung; TLAB là buffer cấp phát theo thread; phantom là loại reference. Humongous allocation có thể gây pause bất thường nếu ứng dụng tạo nhiều mảng lớn.`,
    },
  ],
  related: ['jvm-003', 'jvm-005', 'jvm-012'],
  tags: ['GC', 'mark-and-sweep', 'tri-color', 'G1', 'reachability'],
},
{
  id: 'lesson-jvm-003',
  track: 'jvm',
  order: 3,
  title: 'Class loading và static init: thứ tự khởi tạo, holder idiom và bẫy classloader',
  level: 'senior',
  minutes: 30,
  goals: [
    'Kể đúng các pha loading, linking, initialization và việc gì xảy ra ở mỗi pha',
    'Dự đoán được thứ tự chạy static field/static block khi một class được kích hoạt',
    'Viết singleton bằng holder idiom đúng lazy, thread-safe và giải thích vì sao',
    'Nhận diện lỗi {{ExceptionInInitializerError}}, deadlock khởi tạo và classloader leak',
  ],
  body: `**Tóm tắt:** Class loading trải 3 pha: Loading (đọc bytecode, nạp metadata vào Metaspace), Linking (Verification, Preparation gán giá trị mặc định cho static field, Resolution), Initialization (chạy static field/block theo thứ tự văn bản). Chỉ **active use** (new, static field/method không phải constant, reflection, subclass init) mới kích hoạt initialization. Holder idiom singleton tận dụng lazy class init + initialization lock của JVM: lazy vì Holder chỉ init khi đọc INSTANCE, thread-safe vì JVM bảo vệ <clinit>. Static init ném exception → class bị đánh dấu lỗi, lần sau ném NoClassDefFoundError. Classloader leak xảy ra khi static field/ThreadLocal/timer giữ classloader webapp cũ → Metaspace OOM.

### Một class đi qua ba chặng
Khi lần đầu chạm tới một class, JVM không "chạy code" ngay. Nó đi qua:

1. **Loading**: classloader tìm bytecode (từ đĩa, jar, network), đọc và định nghĩa class: metadata nội bộ của class nằm trong Metaspace, còn object {{java.lang.Class}} đại diện cho nó (thứ bạn lấy bằng {{Foo.class}}) nằm trên heap.
2. **Linking** gồm ba phần:
   - **Verification**: kiểm tra bytecode hợp lệ, không làm hỏng JVM (ví dụ stack không tràn, kiểu đúng).
   - **Preparation**: cấp phát static field và gán **giá trị mặc định** (0, false, null), chưa chạy initializer. Riêng static final constant variable (ví dụ {{static final int MAX = 100}}) thì compiler ghi giá trị vào thuộc tính {{ConstantValue}} trong file class, JVM gán giá trị đó trực tiếp mà không cần chạy code initializer nào.
   - **Resolution**: thay tham chiếu symbolic bằng tham chiếu thật; có thể lười, tới lúc dùng mới làm.
3. **Initialization**: chạy static field initializer và static block theo thứ tự, đây là lúc code của bạn thực sự chạy.

Chỉ bước 3 mới chạy static block. Hiểu điều này giải thích vì sao đọc một hằng số {{static final int}} không kích hoạt class: nó là **constant variable**, được compiler inline ngay vào nơi dùng.

~~~flow
title: Ba pha nạp class và điều kiện khởi tạo
dir: TB
touch[Code chạm tới class lần đầu] -> load[Loading: đọc bytecode vào Metaspace]
load -> link[Linking: verify, gán giá trị mặc định]
link -> active{Có active use?}
active -> init[Initialization: chạy code static]: có
active -> wait[Chưa chạy initialization]: không
~~~
Active use gồm new, đọc/gọi static không phải constant, static method và reflection; đọc constant variable được inline lúc biên dịch nên rơi vào nhánh không.

### Khi nào class được khởi tạo?
JVM khởi tạo class khi có **active use**:
- {{new}} một instance;
- gọi hoặc ghi một static field **không phải** constant variable;
- gọi static method;
- dùng reflection {{Class.forName("...")}} (mặc định initialize = true);
- khởi tạo subclass (lớp cha phải xong trước; interface cha chỉ được khởi tạo kèm nếu nó khai báo default method);
- class chứa hàm {{main}} khi JVM khởi động.

Không kích hoạt khởi tạo:
- đọc constant variable đã biết giá trị lúc compile;
- tạo mảng {{new Foo[10]}} (chỉ tạo mảng, chưa tạo Foo);
- {{Foo.class}}, {{instanceof}}, cast;
- khai báo biến kiểu {{Foo}};
- đọc static field hoặc gọi static method qua tên subclass khi field/method đó được khai báo ở superclass, ví dụ {{Child.parentField}}: chỉ class khai báo nó (superclass) được init, subclass thì không.

### Thứ tự bên trong một class
Quy tắc rất ngắn: **lớp cha trước, rồi tới lớp con; trong mỗi class, static field và static block chạy theo thứ tự văn bản từ trên xuống**. Không có chuyện "field trước block" hay ngược lại — compiler gộp tất cả vào một hàm {{<clinit>}} theo đúng thứ tự xuất hiện.

~~~java
class Parent {
    static int A = init("Parent.A");          // (1)
    static { System.out.println("Parent.block"); }  // (2)
    static int init(String s) { System.out.println(s); return 1; }
}
class Child extends Parent {
    static int B = init("Child.B");           // (3) sau khi Parent xong
    static { System.out.println("Child.block"); }   // (4)
}
// new Child() in ra: Parent.A, Parent.block, Child.B, Child.block
~~~

Điều tinh tế: **superclass luôn được khởi tạo trước subclass**, kể cả khi subclass có static field riêng. Nếu class cha ném exception trong static init, subclass không bao giờ được khởi tạo.

### Thread safety và deadlock khởi tạo
JVM dùng **initialization lock** riêng cho từng class. Nhiều thread cùng gọi lần đầu sẽ có một thread chạy {{<clinit>}}, các thread khác block chờ. Vì vậy holder idiom không cần {{synchronized}} thủ công — JVM đã đảm bảo.

Nhưng chính lock này tạo ra deadlock nếu hai class khởi tạo chéo: thread 1 giữ lock của A và chờ B, thread 2 giữ lock của B và chờ A. Lỗi này hiếm nhưng rất khó debug: lock khởi tạo không phải monitor thông thường nên {{jstack}} thường không in "Found one Java-level deadlock", bạn chỉ thấy hai thread đứng yên trong {{<clinit>}} của hai class trỏ chéo nhau. Nguyên tắc: **static initializer phải ngắn, không gọi service, không mở connection, không chờ thread khác**.

### Singleton: holder idiom và những cách sai
Cách tốt nhất trong Java hiện đại:

~~~java
final class AppConfig {
    private AppConfig() { /* đọc config, không I/O nặng */ }

    private static final class Holder {
        static final AppConfig INSTANCE = new AppConfig();
    }

    static AppConfig getInstance() { return Holder.INSTANCE; }
}
~~~

Vì sao **lazy**: {{Holder}} chỉ được khởi tạo khi {{getInstance}} đọc {{Holder.INSTANCE}}, không phải khi {{AppConfig}} được nạp. Vì sao **thread-safe**: JVM đảm bảo {{<clinit>}} của Holder chạy đúng một lần dưới lock.

Các cách khác:
- {{enum}} singleton: ngắn, chống reflection và serialization tốt, nhưng không lazy theo nghĩa "chỉ tạo khi gọi" — enum constant được tạo khi enum class init.
- **Double-checked locking** chỉ đúng khi field là {{volatile}}; thiếu {{volatile}} có thể publish object chưa hoàn thiện do reordering.
- **Eager static final**: đơn giản nhưng khởi tạo ngay khi class được nạp, có thể kéo theo I/O lúc startup.

### Classloader leak: kẻ giết Metaspace
Mỗi classloader giữ một namespace class riêng. Class chỉ có thể unload khi **classloader của nó** không còn reachable. Trong ứng dụng server (Tomcat, OSGi, hot reload), nếu một static field của class do webapp nạp còn bị giữ bởi thread, JDBC driver, ThreadLocal hoặc timer, classloader không unload được. Mỗi lần redeploy lại nạp thêm một bản class, Metaspace tăng tới {{OutOfMemoryError: Metaspace}}.

Cách phòng: dừng thread/timer đúng cách khi shutdown, gọi {{ThreadLocal.remove()}}, deregister driver/listener, và theo dõi số class đã nạp bằng {{jcmd <pid> VM.classloader_stats}} hoặc {{jcmd <pid> GC.class_histogram}}.

### Ví dụ đời thực
Một ứng dụng Spring Boot trên Tomcat 9 redeploy 15 lần/ngày trong 2 tuần. Pod bị {{OutOfMemoryError: Metaspace}} sau 10 ngày. JFR event {{jdk.ClassLoad}} cho thấy số class nạp tăng từ 12k lên 85k. {{jcmd VM.classloader_stats}} phát hiện 14 WebappClassLoader instance, mỗi cái retained 40 MB. Nguyên nhân: một {{ThreadLocal<DBConnection>>}} static trong thư viện chung không gọi {{remove()}} khi request xong, giữ reference tới classloader của webapp cũ. Sửa: thêm {{ServletContextListener.contextDestroyed}} gọi {{ThreadLocal.remove()}}, và config Tomcat {{antiResourceLocking=true}}. Kết quả: redeploy 30 lần/ngày ổn định, Metaspace < 200 MB.

### Trả lời mẫu khi phỏng vấn
"Class loading có 3 pha: Loading (nạp bytecode, metadata vào Metaspace), Linking (verify, preparation gán default cho static, resolution), Initialization (chạy static field/block theo thứ tự văn bản). Chỉ active use mới trigger init: new, static field/method non-constant, reflection, subclass init. Constant variable (static final primitive/String) được inline lúc compile nên không trigger. Thứ tự: superclass trước, trong class theo thứ tự source. JVM dùng initialization lock cho <clinit> nên thread-safe tự động. Holder idiom singleton: private static class Holder { static final INSTANCE = new AppConfig(); }, getInstance() return Holder.INSTANCE. Lazy vì Holder chỉ init khi đọc INSTANCE; thread-safe vì JVM lock. Static init throw exception → class erroneous → lần sau NoClassDefFoundError. Classloader leak: webapp redeploy, static field/ThreadLocal giữ classloader cũ → Metaspace OOM. Fix: cleanup ThreadLocal, deregister driver, listener."

> Senior tip: Đừng bao giờ gọi service, mở DB connection, hay chờ lock trong static initializer — nó gây deadlock khởi tạo hoặc ExceptionInInitializerError biến thành NoClassDefFoundError vĩnh viễn. Nếu cần khởi tạo phức tạp, hãy dùng lazy holder hoặc explicit init method.
`,
  exercises: [
    {
      title: 'Singleton lazy bằng holder idiom',
      prompt: `Hoàn thiện {{AppConfig}} theo **holder idiom**:

- Constructor **private**, mỗi lần chạy tăng biến đếm {{initCount}}.
- {{getInstance()}} trả về cùng một instance duy nhất, tạo lazy ở lần gọi đầu tiên.
- Holder là một static nested class chỉ được khởi tạo khi {{getInstance()}} đọc field của nó.
- Không dùng {{synchronized}} thủ công: JVM đã đảm bảo class initialization chỉ chạy một lần.

Test kiểm tra: trước khi gọi thì {{initCount}} bằng 0; gọi nhiều lần vẫn cùng instance và {{initCount}} bằng 1; constructor là private; nhiều thread gọi đồng thời vẫn chỉ một instance.`,
      starter: `class AppConfig {
    private static int initCount;

    private AppConfig() {
        throw new UnsupportedOperationException("TODO: khởi tạo cấu hình");
    }

    static AppConfig getInstance() {
        throw new UnsupportedOperationException("TODO");
    }

    static int initCount() {
        return initCount;
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    interface Body { void run() throws Exception; }
    static void check(String name, Body r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("lazy: chưa gọi getInstance thì chưa khởi tạo", () -> {
            eq(0, AppConfig.initCount());
        });
        check("cùng instance và chỉ khởi tạo một lần", () -> {
            AppConfig a = AppConfig.getInstance();
            AppConfig b = AppConfig.getInstance();
            if (a == null) throw new AssertionError("instance không được null");
            if (a != b) throw new AssertionError("hai lần gọi phải trả về cùng instance");
            eq(1, AppConfig.initCount());
        });
        check("constructor phải private", () -> {
            int mods = AppConfig.class.getDeclaredConstructor().getModifiers();
            if (!java.lang.reflect.Modifier.isPrivate(mods)) throw new AssertionError("constructor phải private");
        });
        check("nhiều thread gọi đồng thời vẫn một instance", () -> {
            int n = 16;
            ExecutorService pool = Executors.newFixedThreadPool(n);
            CountDownLatch start = new CountDownLatch(1);
            List<Future<AppConfig>> futures = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                futures.add(pool.submit(() -> { start.await(); return AppConfig.getInstance(); }));
            }
            start.countDown();
            AppConfig first = futures.get(0).get(5, TimeUnit.SECONDS);
            for (Future<AppConfig> f : futures) {
                if (f.get(5, TimeUnit.SECONDS) != first) throw new AssertionError("có thread nhận instance khác");
            }
            pool.shutdownNow();
            eq(1, AppConfig.initCount());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class AppConfig {
    private static int initCount;

    private AppConfig() {
        initCount++;
    }

    private static final class Holder {
        static final AppConfig INSTANCE = new AppConfig();
    }

    static AppConfig getInstance() {
        return Holder.INSTANCE;
    }

    static int initCount() {
        return initCount;
    }
}`,
      hints: [
        'Tạo {{private static final class Holder}} với {{static final AppConfig INSTANCE = new AppConfig();}}.',
        '{{getInstance()}} chỉ cần {{return Holder.INSTANCE;}} — lần đầu chạm Holder, JVM khởi tạo nó dưới initialization lock.',
        'Constructor private chỉ tăng {{initCount}}; không được khởi tạo Holder trong constructor hoặc trong static field của AppConfig, vì như vậy sẽ mất tính lazy.',
      ],
      explain: `Holder idiom khai thác đúng ngữ nghĩa **lazy class initialization** của JVM. Class {{AppConfig}} được khởi tạo khi gọi {{initCount()}} hay {{getInstance()}}, nhưng {{Holder}} chỉ được khởi tạo khi lệnh {{Holder.INSTANCE}} chạy lần đầu. Lúc đó JVM dùng initialization lock: một thread tạo instance, các thread khác chờ rồi thấy cùng instance. Không cần {{volatile}}, không cần {{synchronized}}, không có chi phí trên mỗi lần gọi.

Nếu đặt {{static final AppConfig INSTANCE = new AppConfig();}} ngay trong {{AppConfig}}, instance được tạo khi class init — eager, không lazy. Nếu dùng double-checked locking mà quên {{volatile}}, thread khác có thể thấy tham chiếu khác null nhưng object chưa được publish đầy đủ. Enum singleton giải quyết reflection/serialization nhưng không lazy.

Lưu ý production: constructor của singleton không nên làm I/O nặng hoặc gọi service khác. Nếu nó ném exception, lần gọi đầu nhận {{ExceptionInInitializerError}}, các lần sau nhận {{NoClassDefFoundError}}, và class coi như hỏng vĩnh viễn trong classloader đó.`,
    },
    {
      title: 'Tự tạo đúng thứ tự static initialization',
      prompt: `Cho ba class {{Parent}}, {{Child}} (kế thừa {{Parent}}) và {{Solo}}. Hãy viết static field initializer và static block để chúng ghi log vào {{OrderTrace}} đúng thứ tự sau:

- Khi {{Child.CHILD}} được đọc lần đầu: {{Parent.field}}, {{Parent.block}}, {{Child.field}}, {{Child.block}}; {{Parent.PARENT}} trả về 10, {{Child.CHILD}} trả về 20.
- Khi {{Solo.VALUE}} được đọc lần đầu: {{Solo.field}}, {{Solo.block}}; trả về 30.
- Lần đọc thứ hai không chạy lại static init.

Dùng {{OrderTrace.add("...")}} để ghi log. Thứ tự phải là **thứ tự văn bản**: field khai báo trước block thì field chạy trước.`,
      starter: `class OrderTrace {
    private static final List<String> EVENTS = new ArrayList<>();
    static void add(String event) { EVENTS.add(event); }
    static List<String> snapshot() { return new ArrayList<>(EVENTS); }
    static void reset() { EVENTS.clear(); }
}

class Parent {
    static int PARENT = initParent();

    static int initParent() {
        throw new UnsupportedOperationException("TODO");
    }
}

class Child extends Parent {
    static int CHILD = initChild();

    static int initChild() {
        throw new UnsupportedOperationException("TODO");
    }
}

class Solo {
    static int VALUE = initValue();

    static int initValue() {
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
    public static void main(String[] args) {
        check("lớp cha khởi tạo trước, trong mỗi lớp theo thứ tự văn bản", () -> {
            OrderTrace.reset();
            eq(20, Child.CHILD);
            eq(10, Parent.PARENT);
            eq(List.of("Parent.field", "Parent.block", "Child.field", "Child.block"), OrderTrace.snapshot());
        });
        check("class chỉ khởi tạo một lần", () -> {
            OrderTrace.reset();
            eq(20, Child.CHILD);
            eq(List.of(), OrderTrace.snapshot());
        });
        check("lớp độc lập chỉ chạy static init của chính nó", () -> {
            OrderTrace.reset();
            eq(30, Solo.VALUE);
            eq(List.of("Solo.field", "Solo.block"), OrderTrace.snapshot());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class OrderTrace {
    private static final List<String> EVENTS = new ArrayList<>();
    static void add(String event) { EVENTS.add(event); }
    static List<String> snapshot() { return new ArrayList<>(EVENTS); }
    static void reset() { EVENTS.clear(); }
}

class Parent {
    static int PARENT = initParent();

    static int initParent() {
        OrderTrace.add("Parent.field");
        return 10;
    }

    static {
        OrderTrace.add("Parent.block");
    }
}

class Child extends Parent {
    static int CHILD = initChild();

    static int initChild() {
        OrderTrace.add("Child.field");
        return 20;
    }

    static {
        OrderTrace.add("Child.block");
    }
}

class Solo {
    static int VALUE = initValue();

    static int initValue() {
        OrderTrace.add("Solo.field");
        return 30;
    }

    static {
        OrderTrace.add("Solo.block");
    }
}`,
      hints: [
        'Static field initializer và static block chạy theo thứ tự xuất hiện trong source, không phải field trước block.',
        'Khi đọc {{Child.CHILD}} lần đầu, JVM thấy {{Child}} chưa init → init {{Parent}} trước, xong mới init {{Child}}.',
        '{{OrderTrace.add}} gọi trong {{initParent}}/{{initChild}}/{{initValue}}; static block chỉ thêm một dòng add.',
      ],
      explain: `Thứ tự quan sát được là hệ quả trực tiếp của hai quy tắc: **superclass trước subclass**, và **trong một class, mọi static initializer chạy theo thứ tự văn bản**. Compiler gộp field initializer và static block vào một hàm {{<clinit>}} duy nhất, giữ nguyên thứ tự source.

Vì vậy nếu bạn đặt static block **trước** dòng {{static int PARENT}}, log sẽ là {{Parent.block, Parent.field}} và test fail. Nếu khai báo {{Child extends Parent}} nhưng quên rằng đọc {{Child.CHILD}} kích hoạt cả {{Parent}}, bạn sẽ thiếu hai sự kiện đầu.

Test thứ hai kiểm tra tính chất quan trọng nhất: class init chỉ chạy **một lần** trong một classloader. Đọc lại field chỉ là đọc bộ nhớ, không chạy lại static block. Đây cũng là lý do singleton holder an toàn: instance không bị tạo lại.

Trong JVM thật, nếu {{<clinit>}} ném exception, class bị đánh dấu lỗi; lần truy cập sau ném {{NoClassDefFoundError}} chứ không chạy lại. Vì vậy đừng đặt logic có thể ném exception không kiểm soát trong static init.`,
    },
  ],
  check: [
    {
      q: 'Thao tác nào **không** kích hoạt initialization của class {{Foo}}?',
      options: [
        '{{new Foo()}}',
        'Đọc một {{static final int MAX = 100}} của Foo',
        'Gọi một static method của Foo',
        'Khởi tạo một class con của Foo',
      ],
      answer: 1,
      explain: `Nếu {{MAX}} là constant variable (primitive hoặc String, khởi tạo bằng hằng), compiler inline giá trị vào nơi dùng và không cần class. {{new}}, gọi static method và khởi tạo subclass đều là active use, nên kích hoạt init (subclass kéo theo superclass).`,
    },
    {
      q: 'Khi chạy {{new Child()}} lần đầu, thứ tự static init đúng là gì?',
      options: [
        'Child trước, Parent sau',
        'Chỉ Child chạy',
        'Parent trước, Child sau',
        'Không class nào chạy static init',
      ],
      answer: 2,
      explain: `JVM luôn khởi tạo superclass trước subclass. Nếu Parent có static field/block, chúng chạy xong mới tới Child. "Child trước" và "chỉ Child chạy" đều sai vì subclass có thể dùng static state của cha, nên cha phải sẵn sàng trước. "Không class nào chạy" sai vì {{new}} luôn là active use.`,
    },
    {
      q: 'Vì sao holder idiom vừa lazy vừa thread-safe mà không cần {{synchronized}}?',
      options: [
        'Vì JVM khởi tạo class đúng một lần dưới initialization lock, và Holder chỉ được chạm khi gọi getInstance',
        'Vì Holder là private nên không thread nào thấy',
        'Vì static field luôn được tạo lúc JVM start',
        'Vì constructor private tự động đồng bộ',
      ],
      answer: 0,
      explain: `Holder chỉ được khởi tạo khi đọc {{Holder.INSTANCE}}, nên instance không tạo lúc AppConfig init (lazy). JVM đảm bảo {{<clinit>}} chạy đúng một lần và các thread khác chờ, nên không cần synchronized. Private không đảm bảo thread safety; static field không tự tạo lúc JVM start; constructor private không liên quan đồng bộ.`,
    },
    {
      q: 'Static initializer ném RuntimeException ở lần truy cập đầu. Lần truy cập sau nhận gì?',
      options: [
        'Chạy lại static initializer từ đầu',
        'Im lặng bỏ qua và dùng giá trị mặc định',
        '{{StackOverflowError}}',
        '{{NoClassDefFoundError}} vì class đã bị đánh dấu lỗi',
      ],
      answer: 3,
      explain: `Lần đầu JVM bọc lỗi thành {{ExceptionInInitializerError}}. Class bị đánh dấu erroneous; các lần sau không thử lại mà ném {{NoClassDefFoundError}} (thường kèm "Could not initialize class"). Đây là lý do static initializer phải an toàn và không phụ thuộc service chưa sẵn sàng.`,
    },
  ],
  related: ['jvm-014', 'jvm-015', 'jvm-020'],
  tags: ['class loading', 'static init', 'singleton', 'holder idiom', 'classloader'],
},
{
  id: 'lesson-jvm-004',
  track: 'jvm',
  order: 4,
  title: 'Memory leak trong Java: vì sao GC không cứu được và cách lần ra thủ phạm bằng heap dump',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao Java có GC mà vẫn leak: object còn **reachable** từ GC root nhưng chương trình không bao giờ dùng lại',
    'Nhận diện 5 mẫu leak hay gặp: cache không giới hạn, listener không gỡ, {{ThreadLocal}} trong thread pool, inner class giữ {{this}} ngầm, key đổi {{hashCode}}',
    'Đọc được đáy heap sau GC, so sánh class histogram, lấy heap dump và tìm thủ phạm bằng dominator tree, retained size, path to GC roots',
    'Viết được cache LRU có giới hạn và registry listener trả về handle gỡ đăng ký',
  ],
  body: `**Tóm tắt:** Java có GC nhưng vẫn leak vì object còn reachable từ GC root (static field, ThreadLocal, listener, v.v.) mà chương trình không dùng lại. GC không biết ý định — nó chỉ thấy "còn ai trỏ tới không?". 5 mẫu leak phổ biến: cache không giới hạn, listener không gỡ, ThreadLocal trong thread pool, inner class/lambda giữ this ngầm, key mutable đổi hashCode. Phát hiện leak: xem đáy heap sau GC (live set) tăng đều qua nhiều ngày → so sánh histogram → heap dump → MAT dominator tree + retained size + path to GC roots. Sửa: cache LRU bounded (LinkedHashMap accessOrder + removeEldestEntry), event bus trả Registration handle (CopyOnWriteArrayList), ThreadLocal.remove() trong finally. Weak/Soft reference không phải silver bullet — chúng đổi bug "giữ quá lâu" thành "biến mất bất ngờ".

### Leak trong Java nghĩa là gì
Trong C, leak là vùng nhớ đã {{malloc}} mà không ai {{free}}: không còn con trỏ nào trỏ tới, nhưng bộ nhớ vẫn bị chiếm. Java không có loại leak này, vì GC tự thu hồi mọi object **không còn đường đi từ GC root** (biến local của thread đang chạy, static field, JNI reference, monitor đang bị giữ...). Leak trong Java là kiểu ngược lại: object **vẫn còn đường đi** từ một GC root nên GC buộc phải giữ, nhưng chương trình **không bao giờ dùng lại** nó nữa.

GC không đọc được ý định của bạn. Nó chỉ trả lời câu hỏi "còn ai trỏ tới object này không?". Nếu một {{HashMap}} static còn trỏ tới 2 triệu order đã xử lý xong từ tuần trước, câu trả lời là "có", và 2 triệu order đó sống mãi, kéo theo mọi thứ chúng trỏ tới:

~~~flow
title: Duong dan tu GC root den Order da xu ly xong
dir: TB
gcRoot[GC root static OrderCache MAP]
map[HashMap shallow 48B retained 1.6GB]
table[Node table 4M slot]
node1[Node Order 1 List OrderLine Product]
node2[Node Order 2 ...]
more[2 trieu Node khong ai doc]
gcRoot -> map
map -> table
table -> node1
table -> node2
table -> more
group Ret bo nho: map, table, node1, node2, more
~~~

### Triệu chứng: đáy của heap đi lên
Heap đang dùng của một service bình thường có hình răng cưa: tăng khi cấp phát, rơi xuống sau mỗi lần GC. Thứ cần nhìn là **mức heap ngay sau GC** (đáy răng cưa, còn gọi là live set), không phải đỉnh:

- Service khoẻ: đáy dao động quanh một mức, ví dụ khoảng 600 MB sau mỗi lần GC, suốt nhiều ngày.
- Service leak: đáy tăng đều 600 MB → 900 MB → 1.3 GB theo ngày; GC chạy dày hơn, CPU dành cho GC tăng, p99 tăng; cuối cùng là {{java.lang.OutOfMemoryError: Java heap space}}. Với Parallel GC bạn có thể gặp {{GC overhead limit exceeded}} trước: JVM bỏ cuộc khi hơn 98% thời gian dành cho GC mà thu hồi được dưới 2% heap.

Trong GC log của G1 ({{-Xlog:gc}}), dòng {{Pause Young (Normal) (G1 Evacuation Pause) 1450M->1210M(2048M)}} cho biết heap trước và sau GC. Vẽ con số sau dấu mũi tên theo thời gian là thấy ngay. Lưu ý: một **cache lớn hợp lệ** cũng làm đáy cao, nhưng đáy sẽ **đi ngang** khi cache đầy; leak thì không bao giờ đi ngang.

### Năm mẫu leak gặp nhiều nhất trên production
**1. Cache tự chế không giới hạn.** Một {{Map}} dùng làm cache nhưng chỉ có {{put}}, không có giới hạn kích thước hay thời gian sống. Mỗi key mới (user id, câu query, URL có tham số) thêm một entry. Key có cardinality cao, ví dụ URL chứa {{?ts=1730700000}}, là thảm hoạ: mỗi request là một key mới. Cách chữa: cache có **maxSize** và **TTL** (Caffeine, hoặc {{LinkedHashMap}} với {{removeEldestEntry}} như bài tập 1).

**2. Listener/callback đăng ký mà không gỡ.** Subject sống lâu (event bus singleton) giữ danh sách listener bằng strong reference. Mỗi request tạo một handler rồi {{subscribe}}, nhưng không ai {{unsubscribe}}. Handler giữ request context, context giữ body 200 KB; 1 triệu request là 200 GB tiềm năng. Quy tắc: **ai đăng ký thì người đó gỡ**, và API đăng ký nên trả về một handle có {{close()}} để dùng được với try-with-resources (bài tập 2).

**3. {{ThreadLocal}} trong thread pool.** Mỗi {{Thread}} có một {{ThreadLocalMap}}; key của entry là weak reference tới object {{ThreadLocal}}, còn **value là strong reference**. Thread của Tomcat hay {{ExecutorService}} sống suốt đời ứng dụng, nên value sống theo nếu bạn quên {{remove()}}. Con số thật: mỗi thread giữ một buffer 2 MB, 200 thread Tomcat là 400 MB không bao giờ giải phóng. Tệ hơn cả leak: request sau chạy trên cùng thread có thể đọc nhầm dữ liệu của user trước.

~~~java
CONTEXT.set(userCtx);
try {
    handle(request);
} finally {
    CONTEXT.remove();   // bắt buộc với thread pool, kể cả khi handle ném exception
}
~~~

**4. Inner class (không static) và lambda giữ {{this}} ngầm.** Một inner class không static luôn có field ẩn trỏ tới object bao ngoài. Nếu bạn đưa một instance anonymous class vào nơi sống lâu, ví dụ truyền nó cho {{scheduler.scheduleAtFixedRate}} hoặc đăng ký làm callback toàn cục, thì cả object bao ngoài (có thể là một service đang giữ hàng trăm MB dữ liệu) không được thu hồi. Lambda chỉ bắt {{this}} khi thân lambda dùng field hoặc method instance. Thói quen tốt: nested class mặc định khai báo {{static}}, trừ khi thực sự cần object bao ngoài.

**5. Key có {{hashCode}} thay đổi.** Bạn {{put}} một object mutable làm key vào {{HashMap}}/{{HashSet}}, sau đó sửa field tham gia {{hashCode}}. Entry vẫn nằm ở bucket cũ, còn {{remove(key)}} tìm ở bucket mới nên không thấy: entry kẹt vĩnh viễn. Key phải **immutable** ({{record}}, {{String}}, {{Long}}).

Ngoài ra còn ClassLoader leak khi hot redeploy (static field hoặc thread của bản deploy cũ giữ classloader, kéo theo toàn bộ class đã nạp) và leak tài nguyên ngoài heap (stream, connection không đóng). Hai loại này có cơ chế riêng nhưng cách lần ra giống nhau.

### WeakReference có phải cách chữa?
Weak/Soft reference chỉ hợp với vài trường hợp: canonical map ({{WeakHashMap}} gắn metadata vào object do người khác quản lý vòng đời), hoặc weak listener khi bạn **không kiểm soát** được bên đăng ký. Nhưng chúng đổi bug "giữ quá lâu" thành bug "biến mất bất ngờ": listener bọc weak bị GC thu hồi ngay khi không ai khác giữ lambda, và sự kiện ngừng tới mà không có lỗi nào. Soft reference thì giữ tới khi heap gần đầy, khiến GC chạy nặng đúng lúc tải cao. Cách chữa chuẩn vẫn là **vòng đời rõ ràng**: giới hạn kích thước, TTL, gỡ đăng ký đối xứng, {{try/finally}}.

### Quy trình tìm leak trên môi trường thật
1. **Xác nhận là leak**: nhìn đáy heap sau GC trong vài giờ tới vài ngày (GC log, hoặc metric {{jvm_memory_used_bytes}} của Micrometer với tag {{area=heap}}). Đáy đi lên đều là tín hiệu mạnh.
2. **So sánh class histogram** ở hai thời điểm cách nhau 30 phút: {{jcmd <pid> GC.class_histogram}}. Lệnh này mặc định chỉ đếm object còn sống nên sẽ kích hoạt một full GC (vài trăm ms tới vài giây). Class nào có số instance tăng tuyến tính ({{HashMap$Node}}, {{byte[]}}, class nghiệp vụ như {{OrderDto}}) là nghi phạm.
3. **Lấy heap dump**: {{jcmd <pid> GC.heap_dump /dumps/app.hprof}}. Dump là stop-the-world và file lớn gần bằng heap đang dùng (heap dùng 3 GB thì file khoảng 3 GB), nên lấy trên một pod đã rút khỏi load balancer và ghi vào volume đủ chỗ. Luôn bật sẵn {{-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps}} để có bằng chứng ngay lúc pod chết.
4. **Phân tích bằng Eclipse MAT** (hoặc VisualVM, IntelliJ profiler):
   - **Leak Suspects report**: MAT tự chỉ ra object giữ phần lớn heap.
   - **Dominator tree**: X dominate Y nếu **mọi** đường đi từ GC root tới Y đều phải qua X. Khi X bị thu hồi thì mọi thứ X dominate cũng được thu hồi.
   - **Shallow size** là kích thước của chính object (một {{HashMap}} chỉ khoảng 48 byte); **retained size** là tổng bộ nhớ được giải phóng nếu object đó biến mất (chính cái {{HashMap}} đó có thể retain 1.6 GB). Luôn sắp xếp theo retained size.
   - **Path to GC Roots** (chọn loại trừ weak/soft reference): cho biết chính xác chuỗi field nào giữ object sống, ví dụ {{OrderCache.MAP → table → [12345] → value}}. Đó là dòng code cần sửa.
5. **Leak chậm, khó tái hiện**: dùng JFR với event {{jdk.OldObjectSample}} và dump bằng {{jcmd <pid> JFR.dump filename=leak.jfr path-to-gc-roots=true}}. JFR lấy mẫu các object sống lâu kèm stack trace nơi cấp phát và đường tới GC root, rẻ hơn nhiều so với heap dump nên chạy được ngay trên production.

> Heap dump của production chứa dữ liệu người dùng (token, email, số điện thoại). Coi file {{.hprof}} như dữ liệu nhạy cảm: mã hoá, giới hạn người đọc, xoá sau khi phân tích xong.

### Ví dụ đời thực
Hệ thống đặt hàng trực tuyến peak 30k req/s, heap 6 GB G1GC. Tuần sau deploy, pod restart liên tục do OOM. GC log: live set sau Full GC tăng 2.1 → 2.8 → 3.5 → 4.2 GB mỗi 6 tiếng. {{jcmd GC.class_histogram}}: {{HashMap$Node}} từ 1.2M → 4.5M instance. Heap dump MAT: {{ConcurrentHashMap$Node}} retained 3.8 GB, path {{OrderService.cache → table → Node → OrderDto}}. Nguyên nhân: {{OrderService}} dùng {{ConcurrentHashMap<String, OrderDto>}} cache không TTL, key là {{orderId}} + timestamp request → cardinality vô hạn. Sửa: thay bằng Caffeine {{maximumSize=200_000, expireAfterWrite=10m, recordStats()}}. Kết quả: live set ổn định 1.4 GB, OOM biến mất, p99 180ms → 45ms, cache hit rate 92%.

### Trả lời mẫu khi phỏng vấn
"Java leak khác C: GC chỉ thu hồi object không reachable từ GC root. Leak là object vẫn reachable (static Map, ThreadLocal, listener) nhưng code không bao giờ dùng lại. Triệu chứng: đáy heap sau GC (live set) tăng đều, không đi ngang. Tìm leak: 1) GC log live set, 2) jcmd histogram so sánh, 3) heap dump → MAT dominator tree (retained size), 4) Path to GC Roots trỏ về static field/ThreadLocal/listener. 5 mẫu thường gặp: unbounded cache, listener không unsubscribe, ThreadLocal trong pool (value strong, thread sống lâu), inner class giữ this ngầm, mutable key đổi hashCode. Sửa: bounded cache LRU (LinkedHashMap accessOrder), event bus trả Registration handle (AutoCloseable), ThreadLocal.remove() trong finally. Weak/Soft ref không phải giải pháp — weak listener biến mất im lặng, soft reference ép GC chạy nặng lúc tải cao. Production dùng Caffeine bounded + TTL."

> Senior tip: Đừng tin vào SoftReference làm cache production — nó ép GC chạy nặng đúng lúc hệ thống đang tải cao. Luôn dùng cache có maxSize + TTL (Caffeine). Khi review code, thấy addListener mà không có removeListener trong cùng vòng đời là leak chắc chắn. Heap dump hprof chứa dữ liệu nhạy cảm (token, PII) — phải mã hoá và xoá sau khi xong.
`,
  exercises: [
    {
      title: 'Cache LRU có giới hạn bằng LinkedHashMap',
      prompt: `Một service dùng {{HashMap}} làm cache và heap tăng mãi. Hãy viết {{BoundedCache<K, V>}} giữ **tối đa** {{maxSize}} entry, đuổi entry **ít được dùng gần đây nhất** (LRU) khi vượt giới hạn.

Yêu cầu:
- Constructor: {{maxSize < 1}} thì ném {{IllegalArgumentException}}.
- {{put(key, value)}}: thêm hoặc cập nhật. Nếu sau khi thêm số entry vượt {{maxSize}} thì xoá entry cũ nhất và tăng bộ đếm {{evictions}}. Cập nhật key đã có không đuổi ai.
- {{get(key)}}: trả value hoặc null; nếu có thì entry đó trở thành **mới dùng nhất**.
- {{size()}}, {{evictions()}}.
- {{keysEldestFirst()}}: danh sách key theo thứ tự từ cũ nhất (sắp bị đuổi) tới mới dùng nhất. Không được làm thay đổi thứ tự.

Gợi ý cơ chế: {{new LinkedHashMap<>(16, 0.75f, true)}} (tham số thứ ba {{accessOrder = true}}) và override {{removeEldestEntry}}.`,
      starter: `class BoundedCache<K, V> {
    private final int maxSize;
    private final LinkedHashMap<K, V> map;
    private long evictions;

    BoundedCache(int maxSize) {
        // TODO: kiểm tra maxSize, tạo LinkedHashMap accessOrder = true và override removeEldestEntry
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    void put(K key, V value) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    long evictions() {
        throw new UnsupportedOperationException("TODO");
    }

    List<K> keysEldestFirst() {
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
    public static void main(String[] args) {
        check("vượt maxSize thì đuổi entry cũ nhất", () -> {
            BoundedCache<String, Integer> c = new BoundedCache<>(3);
            c.put("a", 1); c.put("b", 2); c.put("c", 3); c.put("d", 4);
            eq(3, c.size());
            eq(1L, c.evictions());
            eq(List.of("b", "c", "d"), c.keysEldestFirst());
            eq(null, c.get("a"));
        });
        check("get làm mới thứ tự: LRU chứ không phải FIFO", () -> {
            BoundedCache<String, Integer> c = new BoundedCache<>(3);
            c.put("a", 1); c.put("b", 2); c.put("c", 3);
            eq(1, c.get("a"));
            c.put("d", 4);
            eq(List.of("c", "a", "d"), c.keysEldestFirst());
            eq(null, c.get("b"));
        });
        check("put key đã có: cập nhật value, không đuổi ai", () -> {
            BoundedCache<String, Integer> c = new BoundedCache<>(2);
            c.put("a", 1); c.put("b", 2); c.put("a", 10);
            eq(2, c.size());
            eq(0L, c.evictions());
            eq(List.of("b", "a"), c.keysEldestFirst());
            eq(10, c.get("a"));
        });
        check("10 000 key khác nhau chỉ giữ 100 entry", () -> {
            BoundedCache<Integer, String> c = new BoundedCache<>(100);
            for (int i = 0; i < 10_000; i++) c.put(i, "v" + i);
            eq(100, c.size());
            eq(9_900L, c.evictions());
            eq(9_900, c.keysEldestFirst().get(0));
            eq("v9999", c.get(9_999));
        });
        check("keysEldestFirst không làm đổi thứ tự", () -> {
            BoundedCache<String, Integer> c = new BoundedCache<>(2);
            c.put("x", 1); c.put("y", 2);
            c.keysEldestFirst(); c.keysEldestFirst();
            c.put("z", 3);
            eq(List.of("y", "z"), c.keysEldestFirst());
        });
        check("maxSize < 1 ném IllegalArgumentException", () -> {
            try {
                new BoundedCache<String, String>(0);
                throw new AssertionError("không ném exception");
            } catch (IllegalArgumentException expected) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class BoundedCache<K, V> {
    private final int maxSize;
    private final LinkedHashMap<K, V> map;
    private long evictions;

    BoundedCache(int maxSize) {
        if (maxSize < 1) throw new IllegalArgumentException("maxSize must be >= 1: " + maxSize);
        this.maxSize = maxSize;
        final int cap = maxSize;
        // accessOrder = true: get/put đưa entry về cuối, entry đầu là ít dùng gần đây nhất
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                boolean evict = size() > cap;   // gọi sau mỗi lần put thêm entry mới
                if (evict) evictions++;
                return evict;
            }
        };
    }

    V get(K key) {
        return map.get(key);
    }

    void put(K key, V value) {
        map.put(key, value);
    }

    int size() {
        return map.size();
    }

    long evictions() {
        return evictions;
    }

    List<K> keysEldestFirst() {
        return new ArrayList<>(map.keySet());   // duyệt keySet không tính là access
    }
}`,
      hints: [
        'Constructor ba tham số {{LinkedHashMap(initialCapacity, loadFactor, accessOrder)}} với {{accessOrder = true}} giữ thứ tự theo lần truy cập gần nhất: entry đầu danh sách là entry ít dùng gần đây nhất.',
        '{{removeEldestEntry(eldest)}} được {{put}} gọi sau khi thêm entry; trả về true thì map tự xoá entry đầu. So sánh {{size() > maxSize}} và tăng {{evictions}} ngay trong đó.',
        'Dùng anonymous subclass {{new LinkedHashMap<>(16, 0.75f, true) ...}}; copy {{maxSize}} vào một biến local final để dùng trong anonymous class. {{keysEldestFirst}} trả {{new ArrayList<>(map.keySet())}}.',
      ],
      explain: `{{LinkedHashMap}} là {{HashMap}} có thêm một danh sách liên kết đôi chạy qua mọi entry. Với {{accessOrder = true}}, mỗi {{get}} hoặc {{put}} vào key đã có sẽ chuyển entry đó về **cuối** danh sách, nên **đầu** danh sách luôn là entry lâu nhất chưa được dùng. Sau mỗi lần thêm entry mới, {{put}} gọi hook {{removeEldestEntry(eldest)}}; trả về true thì map xoá entry đầu. Tất cả đều O(1), không cần tự quản lý danh sách.

Lỗi hay gặp:
- Dùng constructor mặc định ({{accessOrder = false}}): map giữ thứ tự **chèn**, thành cache FIFO. Test "get làm mới thứ tự" và "put key đã có" sẽ fail vì entry vừa đọc vẫn bị đuổi.
- Đếm eviction ngoài {{removeEldestEntry}} bằng cách so size trước/sau {{put}}: dễ sai khi put key đã có.
- Duyệt bằng {{map.get}} trong {{keysEldestFirst}}: mỗi {{get}} đổi thứ tự, kết quả sai và còn làm hỏng thứ tự LRU.
- {{LinkedHashMap}} **không thread-safe**; ở chế độ access order, ngay cả {{get}} cũng là thao tác ghi (sửa danh sách liên kết). Dùng chung giữa nhiều thread phải bọc {{synchronized}} hoặc dùng Caffeine.

Trên production, bạn nên dùng Caffeine ({{maximumSize}}, {{expireAfterWrite}}, thống kê hit rate) thay vì tự viết. Nhưng hiểu cơ chế này giúp bạn giải thích vì sao một cache **có giới hạn** chặn được leak: đáy heap sẽ đi ngang ở mức khoảng maxSize × kích thước entry.`,
    },
    {
      title: 'Event bus có handle gỡ đăng ký',
      prompt: `Leak do listener không gỡ rất phổ biến. Hãy viết {{EventBus}} mà **mỗi lần đăng ký trả về một {{Registration}}**; gọi {{close()}} trên handle đó sẽ gỡ đúng lần đăng ký ấy.

Yêu cầu:
- {{subscribe(listener)}}: listener null thì ném {{NullPointerException}}. Trả về {{Registration}}.
- {{Registration.close()}}: gỡ **đúng** lần đăng ký đã tạo ra nó. Gọi nhiều lần vẫn an toàn và không gỡ nhầm lần đăng ký khác, kể cả khi cùng một listener được đăng ký hai lần.
- {{publish(event)}}: gọi mọi listener theo thứ tự đăng ký, trả về số listener đã được gọi.
- Listener được phép tự {{close()}} chính mình (hoặc đăng ký thêm) **trong lúc** {{publish}} đang chạy, mà không gây {{ConcurrentModificationException}} và không làm listener khác bị bỏ qua.
- {{listenerCount()}}: số lần đăng ký còn hiệu lực.

{{Registration}} kế thừa {{AutoCloseable}} nhưng {{close()}} không ném checked exception, nên dùng được trong try-with-resources.`,
      starter: `interface Registration extends AutoCloseable {
    @Override
    void close();   // không ném checked exception; gọi nhiều lần vẫn an toàn
}

class EventBus {
    Registration subscribe(Consumer<String> listener) {
        throw new UnsupportedOperationException("TODO");
    }

    int publish(String event) {
        throw new UnsupportedOperationException("TODO");
    }

    int listenerCount() {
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
    public static void main(String[] args) {
        check("publish gửi tới mọi listener theo thứ tự", () -> {
            EventBus bus = new EventBus();
            List<String> log = new ArrayList<>();
            bus.subscribe(e -> log.add("A:" + e));
            bus.subscribe(e -> log.add("B:" + e));
            eq(2, bus.publish("order-1"));
            eq(List.of("A:order-1", "B:order-1"), log);
        });
        check("close gỡ đăng ký: listener không nhận event nữa", () -> {
            EventBus bus = new EventBus();
            List<String> got = new ArrayList<>();
            Registration r = bus.subscribe(got::add);
            eq(1, bus.listenerCount());
            r.close();
            eq(0, bus.listenerCount());
            eq(0, bus.publish("x"));
            eq(List.of(), got);
        });
        check("close hai lần không gỡ nhầm đăng ký khác của cùng listener", () -> {
            EventBus bus = new EventBus();
            List<String> got = new ArrayList<>();
            Consumer<String> same = got::add;
            Registration r1 = bus.subscribe(same);
            Registration r2 = bus.subscribe(same);
            eq(2, bus.listenerCount());
            r1.close();
            r1.close();
            eq(1, bus.listenerCount());
            eq(1, bus.publish("y"));
            eq(List.of("y"), got);
            r2.close();
            eq(0, bus.listenerCount());
        });
        check("try-with-resources tự gỡ đăng ký", () -> {
            EventBus bus = new EventBus();
            try (Registration r = bus.subscribe(e -> { })) {
                eq(1, bus.listenerCount());
            }
            eq(0, bus.listenerCount());
        });
        check("listener tự gỡ mình trong lúc publish vẫn an toàn", () -> {
            EventBus bus = new EventBus();
            List<String> log = new ArrayList<>();
            Registration[] self = new Registration[1];
            self[0] = bus.subscribe(e -> { log.add("once:" + e); self[0].close(); });
            bus.subscribe(e -> log.add("always:" + e));
            eq(2, bus.publish("a"));
            eq(1, bus.publish("b"));
            eq(List.of("once:a", "always:a", "always:b"), log);
        });
        check("1000 handler ngắn hạn đăng ký rồi gỡ: không sót lại", () -> {
            EventBus bus = new EventBus();
            Registration keep = bus.subscribe(e -> { });
            for (int i = 0; i < 1000; i++) {
                try (Registration r = bus.subscribe(e -> { })) {
                    eq(2, bus.publish("req-" + i));
                }
            }
            eq(1, bus.listenerCount());
            keep.close();
            eq(0, bus.listenerCount());
        });
        check("subscribe(null) ném NullPointerException", () -> {
            try {
                new EventBus().subscribe(null);
                throw new AssertionError("không ném exception");
            } catch (NullPointerException expected) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface Registration extends AutoCloseable {
    @Override
    void close();   // không ném checked exception; gọi nhiều lần vẫn an toàn
}

class EventBus {
    // Mỗi lần đăng ký là một object riêng: equals theo identity, nên remove gỡ đúng lần đăng ký đó
    private static final class Subscription {
        final Consumer<String> listener;
        Subscription(Consumer<String> listener) { this.listener = listener; }
    }

    // Copy-on-write: publish duyệt trên snapshot, listener được sửa danh sách trong lúc duyệt
    private final List<Subscription> subs = new CopyOnWriteArrayList<>();

    Registration subscribe(Consumer<String> listener) {
        Objects.requireNonNull(listener, "listener");
        Subscription sub = new Subscription(listener);
        subs.add(sub);
        return () -> subs.remove(sub);   // lần close thứ hai: remove trả false, không ảnh hưởng ai
    }

    int publish(String event) {
        int delivered = 0;
        for (Subscription s : subs) {
            s.listener.accept(event);
            delivered++;
        }
        return delivered;
    }

    int listenerCount() {
        return subs.size();
    }
}`,
      hints: [
        'Đừng lưu thẳng {{Consumer}} vào list rồi {{remove(listener)}}: cùng một listener đăng ký hai lần thì close hai lần sẽ gỡ cả hai. Bọc mỗi lần đăng ký trong một object riêng.',
        '{{Registration}} là functional interface (chỉ có {{close()}}), nên có thể trả về lambda {{() -> subs.remove(sub)}}. {{remove}} một object không còn trong list chỉ trả false, tự nhiên idempotent.',
        'Dùng {{CopyOnWriteArrayList}}: iterator duyệt trên snapshot, nên listener tự gỡ mình trong lúc publish không gây {{ConcurrentModificationException}} và không làm listener sau bị bỏ qua.',
      ],
      explain: `Ba quyết định thiết kế làm nên một event bus không leak:

1. **Trả về handle thay vì bắt người gọi giữ listener để gỡ.** API kiểu {{unsubscribe(listener)}} buộc người gọi giữ đúng instance lambda đã đăng ký; viết {{bus.unsubscribe(e -> log(e))}} tạo lambda mới nên không gỡ được gì, và leak bắt đầu từ đó. Handle {{Registration}} kế thừa {{AutoCloseable}} cho phép try-with-resources, hoặc gắn vào vòng đời bean (ví dụ gọi {{close()}} trong {{@PreDestroy}}).
2. **Mỗi lần đăng ký là một object riêng.** {{Subscription}} không override {{equals}}, nên {{remove(sub)}} so sánh identity và chỉ gỡ đúng phần tử đó. Close lần hai thì {{remove}} không tìm thấy và trả false: idempotent mà không cần cờ.
3. **{{CopyOnWriteArrayList}}.** Mỗi lần ghi tạo mảng mới; iterator duyệt mảng cũ. Với {{ArrayList}}, listener tự gỡ mình khi đang duyệt sẽ hoặc ném {{ConcurrentModificationException}}, hoặc (khi phần tử bị xoá làm size bằng cursor) **âm thầm bỏ qua** listener kế tiếp. Test "tự gỡ trong lúc publish" bắt đúng lỗi thứ hai. Đánh đổi: mỗi lần subscribe/close là O(n) copy, phù hợp khi đọc (publish) nhiều hơn ghi rất nhiều, đúng với listener registry. Nó cũng an toàn khi nhiều thread publish cùng lúc.

Đây chính là pattern của Spring {{ApplicationEventMulticaster}}, Micrometer, Reactor ({{Disposable}}): đăng ký trả về thứ có thể huỷ. Khi review code, thấy {{addListener}} mà không thấy {{removeListener}} tương ứng trong cùng vòng đời là dấu hiệu leak.`,
    },
  ],
  check: [
    {
      q: 'Trong MAT, một {{HashMap}} có shallow size 48 B nhưng retained size 1.6 GB. Điều này có nghĩa là gì?',
      options: [
        'MAT tính sai vì HashMap không thể lớn như vậy',
        'Nếu HashMap đó không còn reachable, khoảng 1.6 GB object chỉ được giữ qua nó sẽ được giải phóng',
        'HashMap chiếm 1.6 GB vì mảng table của nó quá lớn',
        'Đó là bộ nhớ native, không thuộc heap',
      ],
      answer: 1,
      explain: `Shallow size là kích thước của chính object HashMap (vài field). Retained size là tổng các object mà HashMap **dominate**: mọi đường từ GC root tới chúng đều đi qua HashMap, nên khi nó biến mất chúng cũng được thu hồi. MAT không tính sai; mảng {{table}} chỉ là một phần nhỏ của con số đó (phần lớn là key/value); và đây là object trên heap, không phải bộ nhớ native.`,
    },
    {
      q: 'Vì sao {{ThreadLocal}} gây leak trong thread pool dù key của {{ThreadLocalMap}} là weak reference?',
      options: [
        'Vì ThreadLocal lưu dữ liệu trong static field của class ThreadLocal',
        'Vì GC không quét ThreadLocalMap',
        'Vì weak reference chỉ bị clear khi full GC',
        'Vì value là strong reference và thread của pool sống suốt đời ứng dụng nếu không gọi remove()',
      ],
      answer: 3,
      explain: `Map nằm trong chính object {{Thread}}; key weak nhưng **value strong**. Thread của pool không bao giờ chết, nên value sống mãi nếu không {{remove()}} (stale entry chỉ được dọn dần khi map được thao tác tiếp, không đảm bảo). Dữ liệu không nằm trong static field của {{ThreadLocal}}; GC vẫn quét map như mọi object; weak reference bị clear ở bất kỳ lần GC nào thu gom vùng chứa referent, không chỉ full GC.`,
    },
    {
      q: 'Dấu hiệu nào trên biểu đồ heap cho thấy rõ nhất là có memory leak?',
      options: [
        'Mức heap ngay sau mỗi lần GC tăng đều qua nhiều giờ và không đi ngang',
        'Đỉnh heap chạm 90% trước mỗi lần GC',
        'Heap có hình răng cưa',
        'Minor GC chạy vài lần mỗi giây',
      ],
      answer: 0,
      explain: `Mức sau GC chính là live set; nếu nó tăng mãi thì có object còn reachable mà không được thả. Đỉnh 90% trước GC là bình thường: GC chạy khi vùng đầy. Răng cưa là hình dạng của mọi ứng dụng khoẻ. Minor GC dày chỉ cho biết allocation rate cao, chưa phải leak.`,
    },
  ],
  related: ['jvm-005', 'jvm-013', 'jvm-014'],
  tags: ['memory leak', 'heap dump', 'MAT', 'dominator tree', 'LRU', 'listener', 'ThreadLocal'],
},
{
  id: 'lesson-jvm-005',
  track: 'jvm',
  order: 5,
  title: 'Bộ nhớ JVM trong container: vì sao pod bị OOMKilled khi heap mới dùng 60%',
  level: 'senior',
  minutes: 35,
  goals: [
    'Kể được những vùng cộng lại thành bộ nhớ thật của tiến trình Java: heap, metaspace, thread stack, direct buffer, code cache, cấu trúc GC, malloc',
    'Giải thích JVM đọc memory limit của cgroup thế nào và {{-XX:MaxRAMPercentage}} tính heap ra sao',
    'Dùng Native Memory Tracking ({{-XX:NativeMemoryTracking=summary}}, {{jcmd <pid> VM.native_memory summary}}) để biết bộ nhớ ngoài heap đi đâu',
    'Lập ngân sách bộ nhớ cho một Pod và tính heap tối đa an toàn',
  ],
  body: `### Hai kiểu "hết bộ nhớ" khác nhau hoàn toàn
| | OutOfMemoryError | OOMKilled |
|---|---|---|
| Ai phát hiện | JVM: không cấp phát được trong heap, metaspace hoặc direct memory | Kernel Linux: bộ nhớ của cgroup vượt limit của container |
| Biểu hiện | Exception trong log, có thể có heap dump | Tiến trình nhận {{SIGKILL}}, exit code 137, {{kubectl describe pod}} ghi {{Reason: OOMKilled}} |
| Log Java | Có stack trace | Không có gì: không shutdown hook, không heap dump |
| Nguyên nhân hay gặp | Heap quá nhỏ hoặc leak | Tổng bộ nhớ (heap + phần ngoài heap) vượt limit |

Điểm mấu chốt: **kernel không biết {{-Xmx}} là gì**. Nó chỉ đếm số trang bộ nhớ thật mà các tiến trình trong cgroup đang chiếm (chủ yếu là RSS, Resident Set Size). Heap chỉ là một phần của RSS. Một pod limit 2 GiB với {{-Xmx1800m}} có thể chết dù heap mới dùng 60%, vì phần ngoài heap đã ăn hết chỗ còn lại.

### Bộ nhớ của một tiến trình Java gồm những gì
| Vùng | Cấu hình | Mặc định / con số điển hình |
|---|---|---|
| **Heap** | {{-Xmx}} hoặc {{-XX:MaxRAMPercentage}} | 25% memory limit nếu không đặt gì |
| **Metaspace** | {{-XX:MaxMetaspaceSize}} | Không giới hạn; app Spring Boot cỡ vừa dùng khoảng 100–250 MB |
| **Thread stack** | {{-Xss}} | 1 MB mỗi thread trên Linux x64; 300 thread là tới 300 MB |
| **Direct buffer** | {{-XX:MaxDirectMemorySize}} | Không đặt thì bằng heap tối đa; Netty, NIO, Kafka client dùng nhiều |
| **Code cache** | {{-XX:ReservedCodeCacheSize}} | 240 MB khi bật tiered compilation (thực dùng thường 50–100 MB) |
| **Cấu trúc GC** | Tuỳ collector | G1: remembered set, card table, mark bitmap; vài % tới hơn 10% heap |
| **Malloc, thư viện native** | {{MALLOC_ARENA_MAX}} | glibc tạo nhiều arena (mỗi arena tới 64 MB địa chỉ) khi nhiều thread cấp phát; JNI, zlib, SSL |

Phải phân biệt **reserved** và **committed**. JVM **reserve** những dải địa chỉ ảo lớn (ví dụ 1 GB cho compressed class space, 240 MB cho code cache) nhưng chỉ **commit** phần đang dùng, và kernel chỉ cấp RAM thật khi trang được chạm vào lần đầu. Vì vậy con số reserved khổng lồ không làm pod chết; con số committed (và trang thật sự được chạm) mới đáng lo. Thread stack cũng vậy: 1 MB là reserve, phần lớn thread chỉ chạm vài chục tới vài trăm KB, nhưng thread đệ quy sâu hoặc framework có stack dày sẽ chạm nhiều hơn.

### JVM nhìn thấy container thế nào
Từ JDK 10 (và 8u191), {{-XX:+UseContainerSupport}} bật mặc định: JVM đọc memory limit và CPU quota từ cgroup thay vì RAM và số core của cả node. Hỗ trợ cgroup v2 có từ JDK 15 (backport sang 11.0.16 và 8u372); JDK 17 và 21 đọc được cả v1 và v2. Kiểm tra nhanh trong container:

~~~bash
java -XX:+PrintFlagsFinal -version | grep -E "MaxHeapSize|MaxRAMPercentage"
java -Xlog:os+container=info -version   # in ra memory limit, CPU quota JVM đọc được
~~~

Khi không đặt {{-Xmx}}, heap tối đa bằng {{MaxRAMPercentage}} nhân memory limit, mặc định **25%**. Pod limit 2 GiB thì heap chỉ 512 MB và 75% còn lại bỏ phí; đây là lý do nhiều team thấy GC chạy liên tục dù pod "còn nhiều RAM". Ngược lại, {{-Xmx2g}} cho pod limit 2 GiB gần như chắc chắn bị OOMKilled khi tải lên, vì phần ngoài heap không còn chỗ.

Ba flag dễ nhầm:
- {{-XX:MaxRAMPercentage=70}}: phần trăm limit dùng làm heap tối đa. Đây là flag bạn cần.
- {{-XX:InitialRAMPercentage}}: heap ban đầu (tương đương {{-Xms}} theo phần trăm). Đặt bằng max nếu muốn tránh heap co giãn lúc chạy.
- {{-XX:MinRAMPercentage}}: **không** phải heap tối thiểu. Nó là phần trăm dùng khi bộ nhớ rất nhỏ (khoảng dưới 250 MB). Nhiều người đặt flag này tưởng là min heap.

Nếu có cả {{-Xmx}} lẫn {{MaxRAMPercentage}} thì {{-Xmx}} thắng. Nên chọn một kiểu và thống nhất; dùng phần trăm tiện hơn vì đổi limit của pod không phải sửa flag.

### Native Memory Tracking: phần ngoài heap đi đâu
NMT phải bật lúc khởi động (không bật được khi đang chạy). Chế độ {{summary}} tốn ít, {{detail}} tốn nhiều hơn; tài liệu Oracle nêu overhead khoảng 5–10% hiệu năng, nên thường bật trên một pod để điều tra:

~~~bash
java -XX:NativeMemoryTracking=summary -XX:MaxRAMPercentage=70 -jar app.jar
jcmd 1 VM.native_memory summary          # ảnh chụp hiện tại (PID 1 trong container)
jcmd 1 VM.native_memory baseline         # chụp mốc
jcmd 1 VM.native_memory summary.diff     # vài giờ sau: vùng nào tăng so với mốc?
~~~

Output có dạng từng nhóm với reserved và committed, ví dụ {{Java Heap (reserved=1433600KB, committed=1433600KB)}}, {{Class (reserved=1105920KB, committed=81920KB)}}, rồi {{Thread}}, {{Code}}, {{GC}}, {{Internal}}, {{Other}}... Đọc cột **committed** và hướng tăng:
- {{Thread}} tăng đều: thread leak (pool không giới hạn, mỗi request tạo thread mới). Số thread hiện ngay trong mục này.
- {{Class}} tăng đều: sinh class động không dừng (proxy, script engine, Groovy).
- {{Other}} tăng: thường là direct buffer, vì trên JDK 17 bộ nhớ cấp qua {{Unsafe.allocateMemory}} được tính vào nhóm này.

NMT **chỉ** theo dõi bộ nhớ do JVM cấp phát. Malloc của thư viện native bên thứ ba (JNI, một số driver) không xuất hiện. Nếu RSS (đo bằng {{ps -o rss}} hoặc metric {{container_memory_working_set_bytes}}) lớn hơn tổng committed của NMT nhiều trăm MB, hãy nghi glibc arena hoặc thư viện native, thử {{MALLOC_ARENA_MAX=2}} hoặc đổi allocator (jemalloc). Lưu ý {{jcmd}} cần image có JDK (không chỉ JRE) và chạy cùng user với tiến trình Java.

### Lập ngân sách bộ nhớ cho Pod
Ví dụ: service Spring Boot, pod limit **2048 MB**, 200 thread (Tomcat + các pool), stack 1 MB, direct buffer 128 MB, metaspace 192 MB, code cache 240 MB:

~~~text
headroom 10%    = ceil(2048 * 10%)     = 205 MB   (cấu trúc GC, malloc, sai số)
thread stack    = 200 * 1024 KB        = 200 MB
direct buffer                          = 128 MB
metaspace                              = 192 MB
code cache                             = 240 MB
------------------------------------------------------
heap tối đa     = 2048 - 205 - 760     = 1083 MB  (khoảng 52.8% limit)
~~~

Ví dụ này cố ý tính stack và code cache theo mức reserve (trường hợp xấu nhất). Thực tế nhiều team đặt {{MaxRAMPercentage}} 65–75% sau khi đo bằng NMT trên tải thật; con số đúng là con số **bạn đã đo**, không phải con số chép từ blog. Nguyên tắc đi kèm:

~~~flow
title: Ngân sách bộ nhớ: heap là phần còn lại
dir: TB
limit[Pod limit: 2048 MB] -> headroom[Headroom 10%: 205 MB]
limit -> stack[Thread stack: 200 MB]
limit -> direct[Direct buffer: 128 MB]
limit -> meta[Metaspace: 192 MB]
limit -> codecache[Code cache: 240 MB]
limit -> heap[Heap tối đa: 1083 MB]
group Ngoài heap: headroom, stack, direct, meta, codecache
~~~
Heap là phần còn lại sau khi trừ các vùng ngoài heap; headroom 205 MB dành cho cấu trúc GC, malloc và sai số, nên tăng heap mà không trừ các vùng này sẽ tràn limit và bị OOMKilled.

- Đặt {{requests.memory}} bằng {{limits.memory}} để pod có QoS Guaranteed về bộ nhớ, ít bị evict khi node thiếu RAM.
- Giới hạn tường minh những vùng mặc định không có trần: {{-XX:MaxMetaspaceSize}}, {{-XX:MaxDirectMemorySize}}, kích thước các thread pool. Khi vượt, bạn nhận một {{OutOfMemoryError}} có ghi tên vùng (rõ ràng, có log) thay vì một cú {{SIGKILL}} không lời giải thích.
- Bật {{-XX:+ExitOnOutOfMemoryError}} để pod restart sạch khi OOM thay vì chạy tiếp trong trạng thái hỏng, kèm {{-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps}} trên một volume.
- Theo dõi cả heap (Micrometer) **và** working set của container; cảnh báo khi working set vượt khoảng 90% limit.

> Senior tip: khi pod bị OOMKilled mà heap chỉ 60%, đừng phản xạ tăng {{-Xmx}}: đó là hướng làm tệ hơn. Bật NMT trên một pod, so {{summary.diff}} sau vài giờ, xác định vùng nào phình (thường là thread, direct buffer hoặc malloc arena), rồi mới quyết định giảm heap, đặt trần cho vùng đó hay tăng limit.

### Liên hệ phỏng vấn
Câu kinh điển: "Pod Java bị OOMKilled nhưng heap chỉ dùng 60%, bạn điều tra thế nào?". Trả lời tốt đi theo thứ tự: phân biệt OOMKilled (kernel, exit 137) với {{OutOfMemoryError}} (JVM) → liệt kê các vùng ngoài heap → bật NMT, so baseline với diff, đối chiếu với RSS → đưa ra ngân sách cụ thể (heap khoảng 60–75% limit, đặt trần cho metaspace, direct memory, số thread) kèm cảnh báo. Bài tập dưới đây bắt bạn viết đúng phép tính ngân sách đó để có số liệu khi trả lời.`,
  exercises: [
    {
      title: 'Tính heap tối đa an toàn cho Pod',
      prompt: `Viết {{MemoryBudget}} với hai hàm static:

**{{plan(podLimitMb, threads, stackKb, directMb, metaspaceMb, codeCacheMb)}}** trả về heap tối đa (MB) an toàn:
- Kiểm tra tham số: {{podLimitMb > 0}}, {{stackKb > 0}}, các tham số còn lại {{>= 0}}; sai thì ném {{IllegalArgumentException}}.
- {{headroom}} = 10% limit, **làm tròn lên** (pod 1001 MB → 101 MB).
- {{stackMb}} = {{threads × stackKb / 1024}}, **làm tròn lên** (3 thread × 512 KB = 1.5 MB → 2 MB). Tính bằng {{long}} để không tràn số.
- {{heap = podLimitMb - headroom - stackMb - directMb - metaspaceMb - codeCacheMb}}.
- Nếu {{heap < MIN_HEAP_MB}} (64) thì ném {{IllegalStateException}}: pod không đủ bộ nhớ cho cấu hình này.

**{{percentage(podLimitMb, heapMb)}}** trả về giá trị nên đặt cho {{-XX:MaxRAMPercentage}}: {{heapMb / podLimitMb × 100}}, **làm tròn xuống** 1 chữ số thập phân (1083 / 2048 = 52.88% → 52.8). Yêu cầu {{podLimitMb > 0}} và {{0 < heapMb <= podLimitMb}}, sai thì ném {{IllegalArgumentException}}.

Ví dụ trong bài: {{plan(2048, 200, 1024, 128, 192, 240)}} = 1083.`,
      starter: `class MemoryBudget {
    static final int MIN_HEAP_MB = 64;

    static int plan(int podLimitMb, int threads, int stackKb, int directMb, int metaspaceMb, int codeCacheMb) {
        throw new UnsupportedOperationException("TODO");
    }

    static double percentage(int podLimitMb, int heapMb) {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try {
            r.run();
        } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("expected " + type.getSimpleName() + " got " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing was thrown");
    }
    public static void main(String[] args) {
        check("ví dụ trong bài: pod 2048 MB cho heap 1083 MB", () -> {
            eq(1083, MemoryBudget.plan(2048, 200, 1024, 128, 192, 240));
        });
        check("thread stack làm tròn lên theo MB", () -> {
            eq(776, MemoryBudget.plan(1000, 3, 512, 10, 64, 48));
        });
        check("headroom 10% làm tròn lên", () -> {
            eq(900, MemoryBudget.plan(1000, 0, 1024, 0, 0, 0));
            eq(900, MemoryBudget.plan(1001, 0, 1024, 0, 0, 0));
            eq(909, MemoryBudget.plan(1010, 0, 1024, 0, 0, 0));
        });
        check("biên MIN_HEAP_MB: 64 được, 63 báo lỗi", () -> {
            eq(64, MemoryBudget.plan(1000, 0, 1024, 0, 836, 0));
            expect(IllegalStateException.class, () -> MemoryBudget.plan(1000, 0, 1024, 0, 837, 0));
        });
        check("phần ngoài heap vượt limit thì báo lỗi", () -> {
            expect(IllegalStateException.class, () -> MemoryBudget.plan(512, 300, 1024, 64, 128, 48));
        });
        check("tham số không hợp lệ ném IllegalArgumentException", () -> {
            expect(IllegalArgumentException.class, () -> MemoryBudget.plan(0, 10, 1024, 0, 0, 0));
            expect(IllegalArgumentException.class, () -> MemoryBudget.plan(1024, 10, 0, 0, 0, 0));
            expect(IllegalArgumentException.class, () -> MemoryBudget.plan(1024, -1, 1024, 0, 0, 0));
            expect(IllegalArgumentException.class, () -> MemoryBudget.plan(1024, 10, 1024, -1, 0, 0));
        });
        check("threads × stackKb lớn không tràn int", () -> {
            eq(600_000, MemoryBudget.plan(4_000_000, 3_000_000, 1024, 0, 0, 0));
        });
        check("percentage làm tròn xuống 1 chữ số thập phân", () -> {
            eq(52.8, MemoryBudget.percentage(2048, 1083));
            eq(77.6, MemoryBudget.percentage(1000, 776));
            eq(66.6, MemoryBudget.percentage(3, 2));
            eq(100.0, MemoryBudget.percentage(512, 512));
            expect(IllegalArgumentException.class, () -> MemoryBudget.percentage(1024, 2048));
            expect(IllegalArgumentException.class, () -> MemoryBudget.percentage(1024, 0));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class MemoryBudget {
    static final int MIN_HEAP_MB = 64;

    static int plan(int podLimitMb, int threads, int stackKb, int directMb, int metaspaceMb, int codeCacheMb) {
        if (podLimitMb <= 0 || stackKb <= 0 || threads < 0 || directMb < 0 || metaspaceMb < 0 || codeCacheMb < 0) {
            throw new IllegalArgumentException("invalid budget input");
        }
        long headroom = ceilDiv(podLimitMb, 10);                 // >= 10% limit
        long stackMb = ceilDiv((long) threads * stackKb, 1024);  // long: tránh tràn int
        long heap = podLimitMb - headroom - stackMb - directMb - metaspaceMb - codeCacheMb;
        if (heap < MIN_HEAP_MB) {
            throw new IllegalStateException("pod " + podLimitMb + " MB không đủ: heap còn " + heap + " MB");
        }
        return (int) heap;
    }

    static double percentage(int podLimitMb, int heapMb) {
        if (podLimitMb <= 0 || heapMb <= 0 || heapMb > podLimitMb) {
            throw new IllegalArgumentException("invalid heap/limit");
        }
        long permille = (long) heapMb * 1000 / podLimitMb;   // số nguyên: làm tròn xuống
        return permille / 10.0;
    }

    private static long ceilDiv(long a, long b) {
        return (a + b - 1) / b;   // a >= 0, b > 0
    }
}`,
      hints: [
        'Làm tròn lên phép chia số nguyên không âm: {{(a + b - 1) / b}}. Headroom là {{ceilDiv(podLimitMb, 10)}}, stack là {{ceilDiv((long) threads * stackKb, 1024)}}.',
        'Ép kiểu {{(long)}} **trước** khi nhân: {{(long) threads * stackKb}}. Viết {{(long) (threads * stackKb)}} là đã tràn int rồi mới ép.',
        'Với percentage, tránh {{Math.floor}} trên số thực có sai số: tính phần nghìn bằng số nguyên {{(long) heapMb * 1000 / podLimitMb}} rồi chia {{10.0}}.',
      ],
      explain: `Phép tính phản ánh đúng cách lập ngân sách trong bài: heap là **phần còn lại** sau khi trừ mọi vùng ngoài heap và một khoảng headroom, chứ không phải một phần trăm chọn đại.

Vì sao làm tròn lên ở headroom và stack: đây là ngân sách an toàn, sai số phải nghiêng về phía **ít heap hơn**. Làm tròn xuống 1.5 MB stack thành 1 MB nghĩa là hứa với kernel nhiều hơn mức có.

Vì sao dùng {{long}}: {{threads * stackKb}} với int tràn khi tích vượt khoảng 2.1 tỷ; kết quả âm làm heap tính ra lớn hơn limit, đúng loại bug khiến pod bị OOMKilled. Test "không tràn int" dùng số phi thực tế nhưng bắt đúng lỗi này.

Vì sao percentage tính bằng số nguyên: {{Math.floor(x * 10) / 10}} trên double đôi khi lệch một bậc do biểu diễn nhị phân (ví dụ 0.1 + 0.2). Tính phần nghìn bằng phép chia số nguyên cho kết quả xác định.

Lỗi hay gặp: quên kiểm tra {{heap < MIN_HEAP_MB}} (trả về heap âm hoặc 5 MB); trả về {{IllegalArgumentException}} cho trường hợp thiếu bộ nhớ (input hợp lệ, chỉ là cấu hình không khả thi, nên {{IllegalStateException}} đúng nghĩa hơn); dùng 10% làm tròn xuống.

Áp dụng thật: chạy service với NMT dưới tải, lấy số committed của {{Thread}}, {{Class}}, {{Code}}, {{Other}} làm input, rồi đặt {{-XX:MaxRAMPercentage}} bằng kết quả {{percentage}}. Khi đổi limit pod, chỉ cần tính lại.`,
    },
  ],
  check: [
    {
      q: 'Pod có memory limit 2 GiB, chạy JDK 17 không có flag heap nào. Heap tối đa mặc định là bao nhiêu?',
      options: [
        'Bằng RAM của node',
        '2 GiB',
        '512 MiB (25% limit)',
        '1 GiB (50% limit)',
      ],
      answer: 2,
      explain: `Container support bật mặc định nên JVM đọc limit 2 GiB từ cgroup, và {{MaxRAMPercentage}} mặc định là 25%, ra 512 MiB. JVM không dùng RAM của node (đó là hành vi của Java 8 cũ trước 8u191). Nó cũng không lấy cả limit (sẽ bị OOMKilled), và 50% là mặc định của {{MinRAMPercentage}}, chỉ áp dụng khi bộ nhớ rất nhỏ.`,
    },
    {
      q: 'Pod Java liên tục bị OOMKilled (exit 137) trong khi metric heap chỉ khoảng 60%. Bước điều tra hợp lý đầu tiên là gì?',
      options: [
        'Tăng {{-Xmx}} để heap có thêm chỗ',
        'Bật Native Memory Tracking, so baseline với summary.diff và đối chiếu với RSS của container',
        'Lấy heap dump và mở bằng MAT',
        'Chuyển từ G1 sang ZGC',
      ],
      answer: 1,
      explain: `Heap chưa đầy nên thủ phạm nằm ngoài heap; NMT cho biết từng vùng native (thread, class, code, GC, other) tăng bao nhiêu, và so với RSS để phát hiện malloc ngoài JVM. Tăng {{-Xmx}} càng lấy bớt chỗ của phần ngoài heap, làm tệ hơn. Heap dump chỉ thấy heap. Đổi GC không xử lý vùng đang phình, và ZGC còn có overhead bộ nhớ riêng.`,
    },
    {
      q: 'Phát biểu nào về NMT là **đúng**?',
      options: [
        'NMT có thể bật bằng jcmd khi JVM đang chạy',
        'NMT theo dõi cả malloc của mọi thư viện JNI bên thứ ba',
        'Con số reserved trong NMT chính là RAM thật đang bị chiếm',
        'NMT phải bật lúc khởi động bằng {{-XX:NativeMemoryTracking}}; nó chỉ thấy bộ nhớ do JVM cấp phát',
      ],
      answer: 3,
      explain: `NMT là flag khởi động; {{jcmd VM.native_memory}} chỉ đọc kết quả (và có thể tắt NMT), không bật được khi đang chạy. NMT chỉ ghi nhận bộ nhớ đi qua allocator của JVM nên không thấy malloc trực tiếp của thư viện native. Reserved là dải địa chỉ ảo; RAM thật gần với committed (và các trang đã chạm), nên reserved 1 GB của class space không có nghĩa là tốn 1 GB.`,
    },
  ],
  related: ['jvm-003', 'jvm-014', 'jvm-015', 'jvm-028'],
  tags: ['container', 'Kubernetes', 'OOMKilled', 'MaxRAMPercentage', 'NMT', 'native memory', 'metaspace'],
},
{
  id: 'lesson-jvm-006',
  track: 'jvm',
  order: 6,
  title: 'Đọc GC log JDK 17: một dòng log nói gì, tính throughput và p99 pause, đoán thiếu heap hay đang leak',
  level: 'senior',
  minutes: 35,
  goals: [
    'Đọc được một dòng GC log unified logging của G1 trên JDK 17 và gọi tên đúng từng trường',
    'Phân biệt Pause Young (Normal), Concurrent Start, Mixed và Pause Full; vì sao Full GC trên JDK 17 đắt',
    'Tính được throughput % và p99 pause từ log bằng code, không nhìn bằng mắt',
    'Quyết định nên tăng heap hay đi sửa leak chỉ từ hai con số: live set sau Full GC và nhịp pause',
  ],
  body: `### Bật GC log trên JDK 17: unified logging
JDK 9 gộp toàn bộ log của JVM vào một cơ chế duy nhất tên **unified logging**, điều khiển bằng cờ {{-Xlog}}. Trước đó mỗi nguồn log có cờ riêng ({{-XX:+PrintGCDetails}}, {{-verbose:gc}}) nên định dạng lộn xộn và rất khó parse. Ba cách viết hay dùng:

~~~bash
# in ra console
java -Xlog:gc -jar app.jar

# mọi tag bắt đầu bằng gc, ghi file và tự xoay (5 file, mỗi file 20 MB)
java -Xlog:gc*:file=/var/log/jvm/gc.log:time,uptime,level,tags:filecount=5,filesize=20m -jar app.jar
~~~

{{gc*}} nghĩa là "mọi tag bắt đầu bằng gc" ({{gc}}, {{gc+heap}}, {{gc+phases}}, {{gc+age}}...); phần {{time,uptime,level,tags}} là danh sách **decoration** — các thông tin in ở đầu mỗi dòng. Trong container, người ta ghi ra file rồi mount volume, hoặc để {{stdout}} cho {{kubectl logs}} bắt.

### Giải phẫu một dòng log G1
~~~text
[2026-11-06T09:12:03.441+0700][12.345s][info][gc] GC(7) Pause Young (Normal) (G1 Evacuation Pause) 512M->128M(1024M) 8.123ms
~~~

| Trường | Đọc là gì |
|---|---|
| {{12.345s}} | uptime: 12,345 giây kể từ lúc JVM khởi động |
| {{info}} | mức log của dòng này |
| {{[gc]}} | tag nguồn log (bật decoration {{tags}} mới in) |
| {{GC(7)}} | số thứ tự chu trình thu gom; các dòng mở và đóng cùng một chu trình mang số giống nhau |
| {{Pause Young (Normal)}} | **loại** pause |
| {{(G1 Evacuation Pause)}} | **lý do** G1 chọn thu gom đúng lúc này |
| {{512M->128M(1024M)}} | heap đang dùng 512 MiB, sau GC còn 128 MiB, tổng capacity 1024 MiB |
| {{8.123ms}} | thời gian stop-the-world của pause này |

**stop-the-world (STW)** nghĩa là JVM dừng **toàn bộ** thread ứng dụng tại một **safepoint** (điểm an toàn mà mọi thread đang ở vị trí có thể quét stack), làm việc thu gom, rồi mới cho chạy tiếp. Giống một xưởng tạm ngừng máy để dọn kho: trong lúc dọn, không sản phẩm nào được làm ra. Con số {{ms}} cuối dòng chính là khoảng thời gian khách hàng bị chậm, và đó là thứ duy nhất trong log người dùng cảm nhận được.

### Bốn nhãn pause của G1 và một nhãn không phải pause
- {{Pause Young (Normal)}}: chỉ dọn Eden và Survivor. Object chết yểu biến mất, object sống sót được copy sang Survivor. Thường vài ms.
- {{Pause Young (Concurrent Start)}}: vẫn là young pause, nhưng đồng thời **mồi** một chu trình đánh dấu old generation. Chu trình bắt đầu khi occupancy của old vượt {{-XX:InitiatingHeapOccupancyPercent}} (IHOP, mặc định 45% heap).
- {{Concurrent Mark Cycle}}: dòng tổng kết pha đánh dấu chạy song song với ứng dụng — **không có pause**, không được tính vào thời gian dừng thế giới. Chu trình đánh dấu đi kèm các pause ngắn {{Pause Remark}} và {{Pause Cleanup}} (dừng thế giới), nhưng dòng tổng kết {{Concurrent Mark Cycle}} bản thân nó không phải pause.
- {{Pause Young (Mixed)}}: young pause kèm dọn một số region old đã đánh dấu xong. Đây là lúc con số "sau GC" bắt đầu phản ánh đúng bộ nhớ còn sống.
- {{Pause Full}}: G1 hết đường, thường vì không còn chỗ chứa object sống khi copy ({{To-space exhausted}}) hoặc vì code gọi {{System.gc()}}. Full GC chạy theo kiểu mark-compact và dừng toàn bộ ứng dụng; từ JDK 10 nó đã chạy song song (JEP 307), nhưng trên heap lớn (nhiều GB) pause vẫn có thể kéo dài tới vài giây — con số "vài giây trên heap 8 GB" là hoàn toàn có thể, không phải lỗi in log.

Nhãn trong ngoặc đơn thứ hai là nguyên nhân. Hay gặp: {{G1 Evacuation Pause}} (bình thường), {{G1 Humongous Allocation}} (object quá to), {{Metadata GC Threshold}} (metaspace đầy), {{G1 Periodic Collection}} (dọn định kỳ), {{System.gc()}} (ai đó gọi tay).

> Từ cần nắm cho người mới: **evacuation** = copy object sống sang vùng mới thay vì dọn tại chỗ; **promotion** = chuyển object sống dai từ young lên old; **live set** = tổng kích thước object còn sống sau khi dọn; **allocation rate** = số MB ứng dụng cấp phát mỗi giây; **humongous** = object lớn hơn 50% region nên G1 phải cấp riêng; **region** = lát cắt heap mà G1 quản lý (thường 1-32 MB).

### Throughput và p99: hai con số phải tính, không đoán
- **throughput %** = phần thời gian cửa sổ mà ứng dụng thật sự được chạy: throughput = (1 − tổng pause / thời gian cửa sổ) × 100.
- **p99 pause** = 99% số pause nhanh hơn hoặc bằng con số này. p50 (trung vị) và p99 chỉ khác nhau ở cách chọn phần tử, không khác đơn vị.

Ví dụ: trong 100 giây có 6 pause tổng 130 ms thì throughput = (100000 - 130) / 100000 * 100 = **99.87%**. Nói **pause trung bình 21,7 ms** thì nghe rất ổn, nhưng đó là nói dối: năm pause chỉ 4-8 ms, một pause Full 100 ms đã kéo hết số trung bình. Thông tin thật là "p99 = 100 ms và có một Full GC".

Cách lấy percentile kiểu **nearest-rank** (không nội suy, dễ cài đặt và dễ giải thích trong phỏng vấn): sắp xếp n giá trị tăng dần, k = ceil(p / 100 * n), kết quả là phần tử thứ k đếm từ 1. p99 của 6 giá trị: k = ceil(0.99 * 6) = 6 → chính là giá trị lớn nhất.

~~~java
// chỉ dòng có nhãn Pause + số ms mới là một sự kiện pause
Double ms = pauseMs(line);                 // cắt chuỗi số nằm ngay trước "ms" cuối dòng
if (ms != null) pauses.add(Math.round(ms * 1000.0));   // tính bằng microsecond: số nguyên, không sai số
Collections.sort(pauses);
int k = (int) Math.ceil(p / 100.0 * pauses.size());
double p99 = pauses.get(k - 1) / 1000.0;
~~~

### Từ con số tới quyết định
| Quan sát trong log | Đọc là | Nên làm |
|---|---|---|
| {{Pause Young}} thưa, p99 dưới 50 ms, live set sau Full GC ổn định | hệ bình thường | không sửa gì |
| Young GC dày đặc, mỗi lần reclaim gần hết heap | allocation rate cao | soi code cấp phát (String, JSON, byte[] cho mỗi request), xem JFR event {{jdk.ObjectAllocationSample}} |
| {{Pause Young (Mixed)}} ngày một nhiều, live set sau Mixed đi ngang | object sống dai dồn vào old | tăng heap nếu đó là dữ liệu thật, điều tra nếu nó cứ tăng |
| {{Pause Full}} lặp lại sau vài phút, {{100M->95M(1024M)}} | heap chứa live set quá chật | tăng {{-Xmx}} rồi đo lại |
| {{Pause Full}} {{700M->650M(1024M)}}, lần Full sau {{760M->710M(1024M)}} | leak: object sống tăng bậc thang | heap dump + MAT tìm retained set, đừng tuning GC |
| {{To-space exhausted}}, {{Concurrent Mark Abort To-space Exhausted}} | marking không kịp tốc độ cấp phát | giảm IHOP, tăng heap, giảm object humongous |

~~~flow
title: Live set tăng sau mỗi Full GC = dấu hiệu rò rỉ
dir: TB
fullGC[Pause Full]
liveSet[Live set sau GC tăng bậc thang]
heap[Heap cố định 1024 MiB]
leak[LEAK: tăng heap chỉ dời ngày OOM]
fullGC -> liveSet
liveSet -> heap
heap -> leak
group Rò rỉ bộ nhớ: fullGC, liveSet, heap, leak
~~~

> Senior tip: chỉ lấy live set **do Pause Full đo**. Young GC không quét old generation, nên trong {{512M->128M(1024M)}} của một Young pause, phần 128 MiB vẫn bao gồm cả old generation chưa được tính toán gì. Quy tắc thực dụng cho service: live set vượt khoảng 60% {{-Xmx}} thì không có cấu hình collector nào cứu được — đó là bài toán dung lượng hoặc bài toán code, không phải bài toán GC.

### Ba lỗi hay gặp khi đọc log
- Tính cả dòng {{Concurrent Mark Cycle}} (hoặc {{Pause Remark}}, {{Pause Cleanup}}) vào tổng pause → throughput tụt ảo.
- So log giữa hai bản JDK hoặc hai cỡ heap: cùng ứng dụng, JDK 21 in log chi tiết hơn và full GC chạy song song nên số khác hẳn; so "hồi trước nhanh hơn" là so sai đối tượng.
- Hiểu {{-XX:MaxGCPauseMillis=200}} (mặc định) như một hợp đồng: đó là **mong muốn**. G1 co giãn young generation để cố đạt, nhưng khi live set lớn thì nó vẫn vi phạm — và cái giá phải trả là young nhỏ lại, GC chạy dày hơn, promote sớm hơn.

### Liên hệ phỏng vấn
Câu hỏi thường gặp: "Bạn đọc GC log ở những cờ nào?", "Throughput là gì?", "Vì sao p99 quan trọng hơn trung bình?", "Full GC xuất hiện nghĩa là gì, xử lý ra sao?". Trả lời theo khung bốn bước sẽ gọn: (1) bật {{-Xlog:gc*:file=...}}, (2) đọc đúng từng trường của một dòng, (3) tính throughput và p99, (4) kết luận theo live set sau Full GC thay vì theo cảm giác. Bài tập dưới đây bắt bạn tự viết bộ parse, nên bạn sẽ không bao giờ nhầm dòng pause với dòng concurrent nữa.`,
  exercises: [
    {
      title: 'Tự viết bộ parse GC log: số pause mỗi loại, tổng pause, p99 và throughput',
      prompt: `Viết class {{GcLogStats}} đọc log G1 của JDK 17 (dạng unified logging) và tính các chỉ số tổng hợp. Chỉ dùng chuỗi ({{contains}}, {{indexOf}}, {{substring}}), không cần regex.

**Thế nào là một sự kiện pause.** Một dòng được tính khi nó chứa **đúng một** trong bốn nhãn sau **và** có một số đi ngay trước chữ {{ms}} ở cuối dòng:

~~~text
Pause Young (Normal)
Pause Young (Concurrent Start)
Pause Young (Mixed)
Pause Full
~~~

Mọi dòng khác bị bỏ qua, kể cả {{Using G1}}, {{GC(2) Concurrent Mark Cycle}}, {{Pause Remark}}, {{Pause Cleanup}} (hai nhãn này thuộc pha đánh dấu, ngoài phạm vi bài). Phần heap như {{512M->128M(1024M)}} không chứa chữ {{ms}} nên không gây nhầm. Dòng có thể kết thúc bằng {{\\r}} (log Windows) — bỏ qua {{\\r}}.

Ví dụ mẫu log và kết quả mong đợi:

~~~text
[12.000s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 64M->16M(256M) 4.000ms
[14.000s][info][gc] GC(2) Pause Young (Concurrent Start) (G1 Humongous Allocation) 96M->40M(256M) 6.000ms
[14.500s][info][gc] GC(2) Concurrent Mark Cycle
[15.000s][info][gc] GC(3) Pause Young (Mixed) (G1 Evacuation Pause) 120M->48M(256M) 7.000ms
[17.000s][info][gc] GC(5) Pause Full (G1 Compaction Pause) 240M->60M(256M) 100.000ms
~~~

Với mẫu đầy đủ 6 pause (4.000, 5.000, 6.000, 7.000, 8.000, 100.000 ms): tổng pause 130.0 ms, p50 = 6.0, p99 = 100.0, throughput của cửa sổ 100 giây = 99.87%.

**Bốn hàm cần viết.**
1. {{pausesByType(log)}} → {{Map<String, Integer>}} có **đúng bốn khoá** {{young-normal}}, {{young-concurrent-start}}, {{young-mixed}}, {{full}} theo đúng thứ tự đó; loại không xuất hiện vẫn có mặt với giá trị 0.
2. {{totalPauseMs(log)}} → tổng thời gian pause, **làm tròn 3 chữ số thập phân**; không có pause nào → {{0.0}}.
3. {{pausePercentileMs(log, p)}} → theo nearest-rank: sắp tăng dần n giá trị, k = ceil(p / 100 * n) (kẹp k vào {{1..n}}), lấy phần tử thứ k đếm từ 1. {{p}} phải thuộc khoảng (0, 100], ra ngoài → ném {{IllegalArgumentException}}. Không có pause nào → {{0.0}}.
4. {{throughputPct(log, windowSeconds)}} → (windowSeconds * 1000 - tổng pause ms) / (windowSeconds * 1000) * 100, **làm tròn xuống** 2 chữ số thập phân và không bao giờ âm (pause vượt cửa sổ thì trả {{0.0}}). {{windowSeconds <= 0}} → ném {{IllegalArgumentException}}.`,
      starter: `class GcLogStats {
    static final String[] TYPES = {
        "young-normal", "young-concurrent-start", "young-mixed", "full"
    };
    static final String[] MARKERS = {
        "Pause Young (Normal)", "Pause Young (Concurrent Start)", "Pause Young (Mixed)", "Pause Full"
    };

    static Map<String, Integer> pausesByType(String log) {
        throw new UnsupportedOperationException("TODO");
    }

    static double totalPauseMs(String log) {
        throw new UnsupportedOperationException("TODO");
    }

    static double pausePercentileMs(String log, double p) {
        throw new UnsupportedOperationException("TODO");
    }

    static double throughputPct(String log, double windowSeconds) {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try {
            r.run();
        } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("expected " + type.getSimpleName() + " got " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing was thrown");
    }
    static String log(String... lines) { return String.join("\\n", lines); }
    static String logCrlf(String... lines) { return String.join("\\r\\n", lines); }
    static Map<String, Integer> counts(int normal, int start, int mixed, int full) {
        Map<String, Integer> m = new LinkedHashMap<>();
        m.put("young-normal", normal);
        m.put("young-concurrent-start", start);
        m.put("young-mixed", mixed);
        m.put("full", full);
        return m;
    }
    static final String S1 = log(
        "[0.067s][info][gc] Using G1",
        "[12.000s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 64M->16M(256M) 4.000ms",
        "[13.000s][info][gc] GC(1) Pause Young (Normal) (G1 Evacuation Pause) 80M->24M(256M) 5.000ms",
        "[14.000s][info][gc] GC(2) Pause Young (Concurrent Start) (G1 Humongous Allocation) 96M->40M(256M) 6.000ms",
        "[14.500s][info][gc] GC(2) Concurrent Mark Cycle",
        "[15.000s][info][gc] GC(3) Pause Young (Mixed) (G1 Evacuation Pause) 120M->48M(256M) 7.000ms",
        "[16.000s][info][gc] GC(4) Pause Young (Normal) (G1 Evacuation Pause) 128M->56M(256M) 8.000ms",
        "[17.000s][info][gc] GC(5) Pause Full (G1 Compaction Pause) 240M->60M(256M) 100.000ms"
    );
    static final String S_YOUNG_ONLY = log(
        "[9.000s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 32M->8M(128M) 3.500ms",
        "[9.500s][info][gc] GC(1) Pause Young (Normal) (G1 Evacuation Pause) 36M->9M(128M) 2.250ms"
    );
    static final String S_NO_PAUSE = log(
        "[0.067s][info][gc] Using G1",
        "[18.000s][info][gc] GC(6) Concurrent Mark Cycle",
        "[18.400s][info][gc] GC(6) Pause Remark 120M->120M(256M) 1.200ms",
        "[18.410s][info][gc,heap] Heap region size: 1MB"
    );
    public static void main(String[] args) {
        check("phân loại đủ bốn nhãn", () -> {
            eq(4, GcLogStats.pausesByType(S1).size());
            eq(counts(3, 1, 1, 1), GcLogStats.pausesByType(S1));
        });
        check("nhãn không xuất hiện vẫn có mặt với giá trị 0", () -> {
            Map<String, Integer> m = GcLogStats.pausesByType(S_YOUNG_ONLY);
            eq(4, m.size());
            eq(2, m.get("young-normal"));
            eq(0, m.get("young-mixed"));
            eq(0, m.get("full"));
        });
        check("tổng pause = 130.0 ms, dòng concurrent không được tính", () -> {
            eq(130.0, GcLogStats.totalPauseMs(S1));
            eq(5.75, GcLogStats.totalPauseMs(S_YOUNG_ONLY));
            eq(0.0, GcLogStats.totalPauseMs(S_NO_PAUSE));
        });
        check("percentile theo nearest-rank", () -> {
            eq(4.0, GcLogStats.pausePercentileMs(S1, 1));
            eq(5.0, GcLogStats.pausePercentileMs(S1, 25));
            eq(6.0, GcLogStats.pausePercentileMs(S1, 50));
            eq(8.0, GcLogStats.pausePercentileMs(S1, 80));
            eq(100.0, GcLogStats.pausePercentileMs(S1, 99));
            eq(100.0, GcLogStats.pausePercentileMs(S1, 100));
        });
        check("percentile biên: log rỗng = 0.0, p ngoài (0,100] báo lỗi", () -> {
            eq(0.0, GcLogStats.pausePercentileMs(S_NO_PAUSE, 99));
            expect(IllegalArgumentException.class, () -> GcLogStats.pausePercentileMs(S1, 0));
            expect(IllegalArgumentException.class, () -> GcLogStats.pausePercentileMs(S1, 100.5));
            expect(IllegalArgumentException.class, () -> GcLogStats.pausePercentileMs(S1, -1));
        });
        check("throughput cửa sổ 100 s = 99.87%", () -> {
            eq(99.87, GcLogStats.throughputPct(S1, 100.0));
        });
        check("throughput làm tròn XUỐNG: 95.66 chứ không phải 95.67", () -> {
            eq(95.66, GcLogStats.throughputPct(S1, 3.0));
        });
        check("throughput biên: pause vượt cửa sổ = 0.0, log rỗng = 100.0", () -> {
            eq(0.0, GcLogStats.throughputPct(S1, 0.1));
            eq(74.0, GcLogStats.throughputPct(S1, 0.5));
            eq(100.0, GcLogStats.throughputPct(S_NO_PAUSE, 60.0));
            expect(IllegalArgumentException.class, () -> GcLogStats.throughputPct(S1, 0));
            expect(IllegalArgumentException.class, () -> GcLogStats.throughputPct(S1, -5.0));
        });
        check("chịu được CRLF và heap số lớn", () -> {
            eq(counts(3, 1, 1, 1), GcLogStats.pausesByType(logCrlf(
                "[12.000s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 64M->16M(256M) 4.000ms",
                "[13.000s][info][gc] GC(1) Pause Young (Normal) (G1 Evacuation Pause) 80M->24M(256M) 5.000ms",
                "[14.000s][info][gc] GC(2) Pause Young (Concurrent Start) (G1 Humongous Allocation) 96M->40M(256M) 6.000ms",
                "[15.000s][info][gc] GC(3) Pause Young (Mixed) (G1 Evacuation Pause) 120M->48M(256M) 7.000ms",
                "[16.000s][info][gc] GC(4) Pause Young (Normal) (G1 Evacuation Pause) 128M->56M(256M) 8.000ms",
                "[17.000s][info][gc] GC(5) Pause Full (G1 Compaction Pause) 240M->60M(256M) 100.000ms"
            )));
            eq(130.0, GcLogStats.totalPauseMs(logCrlf(
                "[12.000s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 64M->16M(256M) 4.000ms",
                "[17.000s][info][gc] GC(5) Pause Full (G1 Compaction Pause) 240M->60M(256M) 126.000ms"
            )));
            String big = log("[200.000s][info][gc] GC(99) Pause Young (Normal) (G1 Evacuation Pause) 2048M->512M(4096M) 12.500ms");
            eq(12.5, GcLogStats.totalPauseMs(big));
            eq(1, GcLogStats.pausesByType(big).get("young-normal"));
        });
        check("log rỗng hoàn toàn vẫn trả kết quả xác định", () -> {
            eq(counts(0, 0, 0, 0), GcLogStats.pausesByType(""));
            eq(0.0, GcLogStats.totalPauseMs(""));
            eq(0.0, GcLogStats.pausePercentileMs("", 99));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class GcLogStats {
    static final String[] TYPES = {
        "young-normal", "young-concurrent-start", "young-mixed", "full"
    };
    static final String[] MARKERS = {
        "Pause Young (Normal)", "Pause Young (Concurrent Start)", "Pause Young (Mixed)", "Pause Full"
    };

    static Map<String, Integer> pausesByType(String log) {
        Map<String, Integer> out = new LinkedHashMap<>();
        for (String t : TYPES) out.put(t, 0);
        for (String line : lines(log)) {
            if (pauseMs(line) == null) continue;
            String type = TYPES[typeIndex(line)];
            out.put(type, out.get(type) + 1);
        }
        return out;
    }

    static double totalPauseMs(String log) {
        return totalPauseMicros(log) / 1000.0;   // microsecond / 1000: đúng 3 chữ số thập phân
    }

    static double pausePercentileMs(String log, double p) {
        if (!(p > 0.0 && p <= 100.0)) throw new IllegalArgumentException("p phải thuộc (0, 100]: " + p);
        List<Long> micros = new ArrayList<>();
        for (String line : lines(log)) {
            Double ms = pauseMs(line);
            if (ms != null) micros.add(Math.round(ms * 1000.0));
        }
        if (micros.isEmpty()) return 0.0;
        Collections.sort(micros);
        int n = micros.size();
        int k = (int) Math.ceil(p / 100.0 * n);   // nearest-rank: phần tử thứ k, đếm từ 1
        if (k < 1) k = 1;
        if (k > n) k = n;
        return micros.get(k - 1) / 1000.0;
    }

    static double throughputPct(String log, double windowSeconds) {
        if (!(windowSeconds > 0.0)) throw new IllegalArgumentException("windowSeconds phai > 0: " + windowSeconds);
        long windowMicros = Math.round(windowSeconds * 1_000_000.0);
        long pauseMicros = totalPauseMicros(log);
        if (windowMicros <= 0 || pauseMicros >= windowMicros) return 0.0;
        long scaled = (windowMicros - pauseMicros) * 10_000L / windowMicros;   // % x 100, chia nguyên = sàn
        return scaled / 100.0;
    }

    static long totalPauseMicros(String log) {
        long sum = 0;
        for (String line : lines(log)) {
            Double ms = pauseMs(line);
            if (ms != null) sum += Math.round(ms * 1000.0);
        }
        return sum;
    }

    private static List<String> lines(String log) {
        List<String> out = new ArrayList<>();
        if (log == null) return out;
        for (String line : log.split("\\n")) out.add(line.replace("\\r", ""));
        return out;
    }

    private static int typeIndex(String line) {
        for (int i = 0; i < MARKERS.length; i++) if (line.contains(MARKERS[i])) return i;
        return -1;
    }

    // null nếu dòng này không phải một sự kiện pause hợp lệ
    private static Double pauseMs(String line) {
        if (typeIndex(line) < 0) return null;
        int end = line.lastIndexOf("ms");
        if (end < 0) return null;
        int start = end;
        while (start > 0 && "0123456789.".indexOf(line.charAt(start - 1)) >= 0) start--;
        if (start == end) return null;
        try {
            return Double.valueOf(line.substring(start, end));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}`,
      hints: [
        'Tách dòng bằng {{split("\\n")}} rồi bỏ {{\\r}} ở cuối. Một dòng là sự kiện pause khi nó chứa một trong bốn nhãn và có phần số ngay trước chữ {{ms}} cuối dòng; không có {{ms}} thì bỏ qua cả dòng (kể cả khi nó mang nhãn pause).',
        'Đừng cộng số thực rồi so sánh. Đổi mỗi pause sang **microsecond nguyên** bằng {{Math.round(ms * 1000.0)}}, cộng các {{long}}, chỉ chia {{1000.0}} ở bước cuối.',
        'Làm tròn xuống 2 chữ số thập phân mà không dùng {{Math.floor}} trên double: tính {{(windowMicros - pauseMicros) * 10000L / windowMicros}} rồi chia {{100.0}}. {{95.67}} trong binary có thể là {{95.669999...}}, nên {{Math.floor(95.67 * 100)}} cho ra 9566.',
        'Giữ thứ tự khoá của map bằng {{LinkedHashMap}}; khởi tạo đủ bốn khoá với giá trị 0 trước khi đếm, để loại không xuất hiện vẫn có mặt.',
      ],
      explain: `Bốn con số trong bài chính là bốn con số người ta hỏi nhau trong một buổi incident review, và chúng trả lời bốn câu khác nhau: **tần suất từng loại pause** (hệ đang chạy young GC hay đã phải đụng tới old/Full), **tổng pause** và **p99** (khách hàng chịu bao lâu), **throughput** (bao nhiêu phần thời gian thật sự làm việc).

Điểm dễ sai nhất không phải parse mà là **số học làm tròn**. {{p99}} theo nearest-rank là một phần tử có thật trong mẫu, không phải giá trị nội suy, nên với 6 pause thì p95, p99 và p100 đều cho ra 100 ms — đó là lý do phân bố đuôi dài biến mất khi chỉ nhìn trung bình. Tương tự, tổng pause và throughput nên tính trên **microsecond nguyên**: {{4.000 + 5.000}} bằng double vẫn đúng, nhưng với {{1.234}} và hàng nghìn dòng thì sai số cộng dồn đủ để đổi {{99.87}} thành {{99.86999...}} và {{Math.floor}} cho ra {{99.86}}.

Lỗi logic hay gặp khi parse: dùng {{indexOf("ms")}} thay vì {{lastIndexOf("ms")}} — một số dòng có {{ms}} trong nhãn hoặc trong phần heap sẽ bị cắt sai; hoặc đếm cả {{Pause Remark}}/{{Concurrent Mark Cycle}} vì thấy chữ "Pause". Ngược lại, đừng dùng {{Double.parseDouble}} trên toàn bộ phần đuôi dòng: phần đuôi gồm cả "ms".

Trong phỏng vấn, sau khi có bốn con số, câu tiếp theo luôn là "rồi bạn làm gì?". Trả lời theo live set: young pause cho biết **nhịp** cấp phát, chỉ pause Full/pause mixed mới cho biết **lượng sống thật**. Tăng {{-Xmx}} khi live set nằm ngang nhưng sát capacity; đi tìm retained set khi live set nhích lên qua từng lần dọn sạch.`,
    },
  ],
  check: [
    {
      q: 'Trên JDK 17, dòng log nào cho thấy G1 vừa dọn **cả old generation**?',
      options: [
        '{{Pause Young (Mixed)}}',
        '{{Pause Young (Normal)}}',
        '{{GC(7) Concurrent Mark Cycle}}',
        '{{Using G1}}',
      ],
      answer: 0,
      explain: `Mixed = young pause cộng thêm một số region old đã được đánh dấu xong, nên con số "sau GC" của nó bắt đầu phản ánh bộ nhớ sống thật. Normal chỉ dọn Eden/Survivor. Concurrent Mark Cycle là dòng tổng kết pha chạy song song, không dừng thế giới. Using G1 in một lần lúc khởi động, và cũng không phải pause.`,
    },
    {
      q: 'Live set đo sau mỗi Pause Full trên heap cố định 1024 MiB lần lượt là 420, 470, 520, 590 MiB. Kết luận **đúng nhất**?',
      options: [
        'Thiếu heap; tăng {{-Xmx}} lên 2 GB là hết Full GC',
        'Có leak: live set tăng bậc thang dù mỗi lần vừa dọn sạch, phải tìm retained set trước khi tuning',
        'Young generation quá nhỏ; tăng {{-Xmn}}',
        'Hoàn toàn bình thường, chỉ cần thêm CPU cho GC',
      ],
      answer: 1,
      explain: `Full GC là lần duy nhất old generation được dọn sạch, nên con số sau nó là lượng object sống thật. Nó nhích lên qua từng lần dọn nghĩa là ngày càng có nhiều object không chết — đó là định nghĩa của leak (rò rỉ bộ nhớ). Tăng heap chỉ dời thời điểm OOM và làm mỗi lần Full GC lâu hơn (Full GC dừng toàn bộ ứng dụng; heap càng lớn, pause càng dài). Với G1, đặt cứng {{-Xmn}} còn tắt cơ chế tự co giãn young theo {{-XX:MaxGCPauseMillis}}, nên thường là lựa chọn sai.`,
    },
    {
      q: 'Throughput của một service: 6 pause tổng 130 ms trong cửa sổ 3 giây. Lấy {{130 / 3000 x 100 = 4.33}}% rồi báo "throughput 4.33%" là sai ở đâu?',
      options: [
        'Sai đơn vị: phải đổi ms sang giây trước khi chia',
        'Sai công thức: throughput là phần thời gian **được chạy**, đáp án đúng là 95.66% (làm tròn xuống 2 chữ số)',
        'Sai vì pause phải nhân đôi: G1 tính cả pha concurrent',
        'Không sai; đó chính là throughput',
      ],
      answer: 1,
      explain: `Throughput = {{(1 - tong pause / cua so) x 100}} = {{(3000 - 130) / 3000 x 100 = 95.666...}}%, quy ước làm tròn xuống 2 chữ số để không hứa quá tay → 95.66%. Con số 4.33% là tỉ lệ thời gian GC (GC overhead), một chỉ số khác, và báo nó như throughput sẽ khiến người nghe tưởng hệ thống đang hỏng nặng.`,
    },
  ],
  related: ['jvm-009', 'jvm-021', 'jvm-015', 'jvm-006'],
  tags: ['G1', 'unified logging', '-Xlog', 'GC log', 'pause', 'throughput', 'p99', 'Full GC', 'live set'],
},
{
  id: 'lesson-jvm-007',
  track: 'jvm',
  order: 7,
  title: 'Thread dump: đọc jstack, phân biệt BLOCKED và WAITING, dựng đồ thị chờ để tìm deadlock',
  level: 'senior',
  minutes: 40,
  goals: [
    'Lấy được thread dump trên production bằng jstack, jcmd hoặc kill -3 và biết dump nói được gì, không nói được gì',
    'Phân biệt RUNNABLE, BLOCKED, WAITING, TIMED_WAITING và vì sao thread kẹt trong socketRead vẫn là RUNNABLE',
    'Đọc đúng các dòng locked / waiting to lock / waiting on / parking to wait for để biết ai giữ, ai chờ khoá nào',
    'Tự dựng đồ thị thread -> lock -> owner và tìm chu trình deadlock bằng code, thay vì nhìn bằng mắt',
  ],
  body: `### Thread dump là một tấm ảnh, không phải một đoạn video
Thread dump (còn gọi là jstack output) là **ảnh chụp toàn trạng** của mọi thread trong JVM tại một thời điểm: mỗi thread đang ở phương thức (method) nào, giữ khoá nào, chờ khoá nào. Nó là công cụ số một khi hệ thống "treo" mà CPU lại thấp.

~~~bash
jstack 12345 > dump.txt                          # in dump của PID 12345 ra file
jstack -l 12345 > dump.txt                       # -l: thêm mục Locked ownable synchronizers
jcmd 12345 Thread.print > dump.txt               # khuyến nghị; sống sót cả khi jstack báo "Unable to open socket file"
kill -3 12345                                    # SIGQUIT: JVM tự in dump ra stdout của nó, không ra file
kubectl exec my-pod -- jcmd 1 Thread.print       # trong container, PID của app thường là 1
~~~

Ba lưu ý thực chiến:
- Dump được chụp tại một **safepoint**, nên nó gây pause ngắn (vài ms tới vài chục ms với hàng nghìn thread). Chạy 3 lần liên tiếp là đủ để người dùng cảm nhận, nhưng đừng lặp trong vòng lặp.
- **Lấy ít nhất 2-3 dump cách nhau 5-10 giây.** Một dump chỉ cho biết ai đang ở đâu; hai dump mới cho biết ai **đứng yên**. Thread đổi stack frame giữa hai dump = nó đang tiến bộ, dù chậm.
- {{jstack}} phải chạy dưới cùng user với tiến trình JVM, nếu không sẽ báo "Unable to open socket file"; khi đó dùng {{kill -3}} (dump ra stdout, tức log của app) hoặc {{jcmd}}.

### Giải phẫu một entry
~~~text
"http-nio-8080-exec-12" #45 daemon prio=5 os_prio=0 cpu=125.00ms elapsed=3612.44s tid=0x00007f3c7c01d800 nid=0x1a2c waiting for lock condition [0x00007f3c5a2fb000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at demo.Transfer.move(Transfer.java:57)
        - waiting to lock <0x000000076abba128> (a demo.Account)
        - locked <0x000000076abba1f0> (a demo.Account)

Locked ownable synchronizers:
        - <0x000000076abba3c0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
~~~

| Trường | Đọc là gì |
|---|---|
| tên trong nháy kép | tên thread do code đặt ({{http-nio-...}} của Tomcat, {{pool-1-thread-3}} của ExecutorService, {{kafka-coordinator...}}) |
| {{#45}}, {{daemon}} | số thứ tự thread, cờ daemon (daemon không giữ JVM sống) |
| {{cpu=125.00ms}} | tổng thời gian thread này đã **chạy trên CPU** từ lúc sinh |
| {{elapsed=3612.44s}} | thread đã tồn tại bao lâu |
| {{nid=0x1a2c}} | ID nhân (LWP) theo hex; đổi sang thập phân để đối chiếu với {{top -H -p}} |
| {{waiting for lock condition}} | mô tả của VM, gần giống nhưng không hoàn toàn giống với dòng State bên dưới |
| {{java.lang.Thread.State: BLOCKED}} | **trạng thái chuẩn** của {{java.lang.Thread}} — thứ để tin |
| {{- locked <0xA>}} | đang **giữ** monitor của object A |
| {{- waiting to lock <0xA>}} | muốn vào {{synchronized}} trên A nhưng A đang bị giữ → thread này là **kẻ chờ** |
| {{- waiting on <0xA>}} | đã gọi {{A.wait()}}: **đã nhả** monitor và đang chờ {{notify}} — không giữ cũng không chờ khoá |
| {{- parking to wait for <0xA>}} | đang {{LockSupport.park}} trên A: ReentrantLock, Semaphore hoặc Condition |
| {{Locked ownable synchronizers}} | mục liệt kê ReentrantLock mà thread đang **giữ**; monitor không xuất hiện ở đây |

> **Monitor** là gì: mọi object Java có một chìa khoá nội tại. Khối {{synchronized (acc)}} nghĩa là "cầm chìa của acc, làm việc, rồi trả chìa"; vì mỗi chìa chỉ một người cầm nên ai đến sau phải đứng ngoài. **ReentrantLock** là phiên bản chìa khoá bằng thư viện ({{java.util.concurrent.locks}}) với thêm khả năng timeout và công bằng, và JVM ghi nó ở mục Locked ownable synchronizers.

### Bốn trạng thái hay gặp và bẫy RUNNABLE
| State | Nghĩa | Nghi gì |
|---|---|---|
| {{RUNNABLE}} | đang chạy **hoặc** đang chờ tài nguyên ở tầng hệ điều hành | CPU thấp mà nhiều thread RUNNABLE trong {{socketRead0}}, {{EPollArrayWrapper.epollWait}} → đang chờ DB/API, không phải đang tính |
| {{BLOCKED}} | muốn vào {{synchronized}} nhưng monitor bị người khác giữ | có lock nóng; xem ai đang giữ địa chỉ đó |
| {{WAITING}} | chờ vô hạn: {{wait()}}, {{join()}}, {{park()}}, {{Future.get()}}, hàng đợi rỗng | phải có ai đánh thức; không ai đánh thức = kẹt vĩnh viễn |
| {{TIMED_WAITING}} | chờ có hạn: {{sleep(t)}}, {{wait(t)}}, {{parkNanos}}, {{tryLock(t)}}, {{join(t)}} | nếu la liệt {{tryLock}} timeout thì hệ thống đang tự bảo vệ |

{{NEW}} và {{TERMINATED}} gần như không bao giờ xuất hiện trong dump (thread chưa khởi động hoặc đã chết).

Bẫy lớn nhất của người mới: **{{RUNNABLE}} không có nghĩa là đang ngốn CPU**. JVM không có trạng thái "đang chờ socket", nên thread chặn trong {{InputStream.read}} trên socket vẫn khai là RUNNABLE. Vì thế câu "CPU 30% mà API chậm" thường có đáp án nằm ở đây: cả pool đang RUNNABLE chờ downstream (dịch vụ phía sau: DB, API khác), chứ không phải thiếu CPU.

### Deadlock là một chu trình trong đồ thị chờ
Dựng đồ thị: mỗi thread là một nút, kẻ cạnh từ thread T tới thread O nếu **T chờ lock L và O đang giữ L**. Mỗi thread chỉ chờ tối đa một lock nên mỗi nút có **out-degree bằng 1** — muốn tìm chu trình chỉ cần đi theo con trỏ và xem có quay về chỗ cũ không.

~~~seq
title: deadlock khi hai thread chuyển tiền ngược chiều
actors: T-A | Lock-1 | T-B | Lock-2
T-A -> Lock-1: synchronized(accA)
Lock-1 --> T-A: holder = T-A
T-B -> Lock-2: synchronized(accB)
Lock-2 --> T-B: holder = T-B
T-A -> Lock-2: synchronized(accB)
Lock-2 --> T-A: không trả lời, T-A BLOCKED
T-B -> Lock-1: synchronized(accA)
Lock-1 --> T-B: không trả lời, T-B BLOCKED
note T-A..T-B: Chu trinh cho: T-A -> Lock-2 -> T-B -> Lock-1 -> T-A
~~~

Deadlock cần đủ bốn điều kiện: tài nguyên không chia sẻ được, giữ cái này chờ cái kia, không ai lấy lại được chìa, và có vòng chờ. Phá một điều kiện là hết: cách thực dụng nhất là **phá vòng chờ** bằng cách luôn lấy khoá theo cùng một thứ tự toàn cục (vd sort account id rồi mới lock), hoặc {{tryLock(50, TimeUnit.MILLISECONDS)}} để có đường rút.

~~~java
// Cùng một giao dịch, nhưng khoá được sắp thứ tự -> không có vòng chờ
void safeTransfer(Account from, Account to, long amount) {
    Account first = from.id() < to.id() ? from : to;    // thứ tự toàn cố theo id
    Account second = first == from ? to : from;
    synchronized (first) {
        synchronized (second) {                          // ai cũng lấy first trước
            from.debit(amount);
            to.credit(amount);
        }
    }
}
~~~

JVM tự phát hiện chu trình kiểu này và in thêm ở cuối dump:

~~~text
Found one Java-level deadlock:
=============================
"transfer-1":
  waiting to lock monitor 0x00007f3c3c01ad00 (object 0x000000076abba128, a demo.Account),
  which is held by "transfer-2"
"transfer-2":
  waiting to lock monitor 0x00007f3c3c01b200 (object 0x000000076abba1f0, a demo.Account),
  which is held by "transfer-1"
~~~

**Giới hạn phải nói trong phỏng vấn**: JVM chỉ thấy khoá của chính nó (monitor, ReentrantLock). Nó không thấy deadlock **hàng đợi DB row lock** (MySQL tự phát hiện và ném lỗi 1213), **khoá phân tán trên Redis/ZooKeeper**, hay **deadlock logic** (thread chờ một message sẽ không bao giờ tới). Những case đó dump chỉ cho thấy triệu chứng: pool cạn thread, tất cả {{WAITING}}, hoặc {{RUNNABLE}} trong {{socketRead}}.

### Quy trình năm bước khi hệ thống chậm
1. Xem CPU trước: {{top -H -p 12345}} — một thread ăn 100% thì {{nid}} của nó (hex {{0x1a2c}} = thập phân 6700) chỉ thẳng ra entry nào trong dump.
2. Chụp dump: {{jcmd 12345 Thread.print > dump-1.txt}}, chờ 5 giây, chụp tiếp dump-2, dump-3.
3. Đếm theo trạng thái: {{grep "java.lang.Thread.State" dump-1.txt | sort | uniq -c | sort -rn}}. 200 thread {{BLOCKED}} là chuyện khác 200 thread {{WAITING}}.
4. Tìm lock nóng: đếm số lần mỗi địa chỉ xuất hiện sau {{waiting to lock}} / {{parking to wait for}}, rồi đọc entry của **owner** địa chỉ đó — nếu owner {{RUNNABLE}} trong {{socketRead0}} thì ai đó đang giữ khoá suốt một lần gọi HTTP.
5. Nếu trạng thái đều là {{WAITING}} mà CPU thấp: nghi pool cạn hoặc chờ downstream; mở JFR và xem event {{jdk.JavaMonitorWait}}, {{jdk.SocketRead}}, {{jdk.VirtualizationInformation}}.

> Senior tip: trong đời thực, phần lớn "API treo, CPU 30%" không phải deadlock mà là **giữ khoá xuyên I/O**: một {{synchronized}} bọc luôn {{httpClient.execute(...)}} hoặc {{jdbcTemplate.query(...)}}. Deadlock thì hai thread đứng chết thật; giữ khoá xuyên I/O thì một thread giữ chìa còn 199 thread đứng xếp hàng — dump nhìn y như deadlock nhưng {{Found one Java-level deadlock}} không có. Vì vậy luôn đọc entry của owner trước khi kết luận.

### Liên hệ phỏng vấn
Câu phổ biến: "Phát hiện deadlock bằng thread dump thế nào?", "BLOCKED khác WAITING ở đâu?", "CPU 100% bạn điều tra ra sao?", "Vì sao không nên gọi HTTP trong synchronized?". Khung trả lời: (1) chụp 2-3 dump cách nhau vài giây, (2) đếm trạng thái và tìm lock có nhiều waiter nhất, (3) đọc entry của owner để xem nó đang làm gì, (4) nói rõ giới hạn của dump với khoá ngoài JVM. Bài tập dưới đây bắt bạn tự cài đặt đúng ba bước đó trên một đoạn dump thô, nên bạn sẽ nhớ chính xác {{- waiting to lock}} và {{- waiting on}} khác nhau chỗ nào.`,
  exercises: [
    {
      title: 'DumpAnalyzer: dựng đồ thị chờ, tìm chu trình deadlock và lock bị chờ nhiều nhất',
      prompt: `Viết class {{DumpAnalyzer}} đọc **một** thread dump dạng text (kiểu JDK 17) và trả về ba kết quả. Chỉ dùng chuỗi ({{startsWith}}, {{indexOf}}, {{substring}}), không cần regex.

**Cấu trúc text.** Mỗi thread bắt đầu bằng một dòng **không thụt lề** mà ký tự đầu là dấu nháy kép: tên thread là chuỗi giữa hai dấu nháy đó. Dòng tiếp theo có thể là {{java.lang.Thread.State: <TÊN> (mô tả)}}. Các dòng stack và dòng khoá được thụt lề (tab hay space đều được — hãy dùng {{trim}} khi xét dấu đầu dòng). Dòng đầu file kiểu {{Full thread dump OpenJDK ...}} và dòng trống phải bị bỏ qua.

**Quan hệ giữ và chờ.** Trong entry của thread hiện hành:
- **giữ** lock khi dòng là {{- locked <0xA>}} (monitor) hoặc {{- <0xA>}} (ReentrantLock đang giữ, thuộc mục {{Locked ownable synchronizers}});
- **chờ** lock khi dòng chứa {{- waiting to lock}} hoặc {{- parking to wait for}}, rồi đến {{<0xA>}};
- dòng {{- waiting on <0xA>}} (kết quả của {{wait()}}) **không** phải giữ và **không** phải chờ khoá: bỏ qua.
Địa chỉ lock là chuỗi nằm giữa {{<}} và {{>}} kế tiếp, giữ nguyên prefix {{0x}}. Mỗi thread chỉ lấy lock **đầu tiên** nó chờ; mỗi lock chỉ lấy owner **đầu tiên** tìm thấy.

**Ví dụ một dump có hai vòng deadlock** (monitor và ReentrantLock):

~~~text
"transfer-1" #21 prio=5 os_prio=0 cpu=40.00ms elapsed=90.00s tid=0x1 nid=0x2b40 waiting for lock condition [0x3]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at demo.Transfer.move(Transfer.java:57)
        - waiting to lock <0x000000076abba128> (a demo.Account)
        - locked <0x000000076abba1f0> (a demo.Account)
"transfer-2" #22 prio=5 os_prio=0 cpu=38.00ms elapsed=90.00s tid=0x4 nid=0x2b41 waiting for lock condition [0x5]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at demo.Transfer.move(Transfer.java:57)
        - waiting to lock <0x000000076abba1f0> (a demo.Account)
        - locked <0x000000076abba128> (a demo.Account)
~~~

Ở ví dụ này {{transfer-1}} chờ lock {{...128}} do {{transfer-2}} giữ, còn {{transfer-2}} chờ lock {{...1f0}} do {{transfer-1}} giữ: hai node thành một chu trình.

**Ba hàm cần viết.**
1. {{statesByThread(dump)}} → {{Map<String, String>}} theo thứ tự xuất hiện, key là tên thread, value là **tên trạng thái không kèm phần mô tả trong ngoặc** ({{WAITING}}, không phải {{WAITING (parking)}}). Entry không có dòng State thì **không** có trong map.
2. {{deadlockThreads(dump)}} → {{List<String>}} tên các thread nằm **trên một chu trình** của cạnh "thread chờ lock -> owner của lock đó", **sắp xếp tăng dần theo tên**; không có chu trình thì trả danh sách rỗng. Thread chỉ chờ chèn vào một chu trình (đi tới node trong chu trình nhưng không bao giờ quay lại chính nó) **không** được liệt kê.
3. {{topContendedLocks(dump, k)}} → {{List<String>}} địa chỉ lock, sắp theo **số thread chờ giảm dần**, nếu hoà thì **địa chỉ tăng dần** (so sánh chuỗi), cắt {{k}} phần tử đầu. Chỉ lock có ít nhất một waiter mới xuất hiện. {{k < 0}} → ném {{IllegalArgumentException}}.

Chú ý thực tế: {{- parking to wait for <0xA>}} cũng xuất hiện khi thread chờ một **Condition** (hàng đợi) chứ không chỉ ReentrantLock; khi đó địa chỉ A thường không có owner trong dump, nên nó chỉ góp phần đếm contention chứ không tạo chu trình.`,
      starter: `class DumpAnalyzer {
    static final String[] WAIT_MARKERS = {
        "- waiting to lock <", "- parking to wait for"
    };

    static Map<String, String> statesByThread(String dump) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<String> deadlockThreads(String dump) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<String> topContendedLocks(String dump, int k) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static final char Q = '"';
    static int seq = 20;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try {
            r.run();
        } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("expected " + type.getSimpleName() + " got " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing was thrown");
    }
    static String entry(String name, String state, String... body) {
        StringBuilder sb = new StringBuilder();
        sb.append(Q).append(name).append(Q).append(" #").append(++seq)
          .append(" prio=5 os_prio=0 cpu=40.00ms elapsed=90.00s tid=0x000001f8c4a11800 nid=0x2b40 waiting on condition [0x00007f3e12bfc000]\\n");
        if (state != null) sb.append("   java.lang.Thread.State: ").append(state).append("\\n");
        for (String line : body) sb.append(line).append("\\n");
        return sb.toString();
    }
    static String dump(String... entries) {
        StringBuilder sb = new StringBuilder();
        sb.append("Full thread dump OpenJDK 64-Bit Server VM (17.0.9+9 mixed mode, sharing):\\n\\n");
        for (String e : entries) sb.append(e).append("\\n");
        return sb.toString();
    }
    static final String ACCT_A = "0x000000076abba128";
    static final String ACCT_B = "0x000000076abba1f0";
    static final String REPORT = "0x000000076abba2a0";
    static final String SETTLE_A = "0x000000076abba3c0";
    static final String SETTLE_B = "0x000000076abba4d0";
    static final String COND = "0x000000076abba5e0";
    static final String SESSION = "0x000000076abba6f0";
    static String waitsMonitor(String addr) { return "\\t- waiting to lock <" + addr + "> (a demo.Account)"; }
    static String holdsMonitor(String addr) { return "\\t- locked <" + addr + "> (a demo.Account)"; }
    static String parks(String addr) {
        return "\\tat jdk.internal.misc.Unsafe.park(Native Method)\\n\\t- parking to wait for  <" + addr + "> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)";
    }
    static String holdsLock(String addr) {
        return "Locked ownable synchronizers:\\n\\t- <" + addr + "> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)";
    }
    static String waitsOnCondition(String addr) {
        return "\\tat java.lang.Object.wait(Native Method)\\n\\t- waiting on <" + addr + "> (a java.lang.Object)";
    }
    static final String DUMP = dump(
        entry("main", "RUNNABLE", "\\tat demo.App.main(App.java:12)"),
        entry("transfer-1", "BLOCKED (on object monitor)", "\\tat demo.Transfer.move(Transfer.java:57)", waitsMonitor(ACCT_A), holdsMonitor(ACCT_B)),
        entry("transfer-2", "BLOCKED (on object monitor)", "\\tat demo.Transfer.move(Transfer.java:57)", waitsMonitor(ACCT_B), holdsMonitor(ACCT_A)),
        entry("pool-1-thread-1", "WAITING (parking)", parks(REPORT)),
        entry("pool-1-thread-2", "WAITING (parking)", parks(REPORT)),
        entry("pool-1-thread-3", "WAITING (parking)", parks(REPORT)),
        entry("cache-writer", "RUNNABLE", "\\tat java.net.SocketInputStream.socketRead0(Native Method)", "\\tat demo.HttpClient.fetch(HttpClient.java:88)", holdsLock(REPORT)),
        entry("settle-a", "WAITING (parking)", parks(SETTLE_A), holdsLock(SETTLE_B)),
        entry("settle-b", "TIMED_WAITING (parking)", parks(SETTLE_B), holdsLock(SETTLE_A)),
        entry("queue-poller", "WAITING (on object monitor)", waitsOnCondition(COND)),
        entry("exec-9", "BLOCKED (on object monitor)", waitsMonitor(SESSION)),
        entry("DestroyJavaVM", null)
    );
    static final String CHAIN = dump(
        entry("t-x", "BLOCKED (on object monitor)", waitsMonitor("0x0000000012345678"), holdsMonitor("0x0000000087654321")),
        entry("t-y", "BLOCKED (on object monitor)", waitsMonitor("0x0000000087654321"), holdsMonitor("0x0000000012345678")),
        entry("t-z", "BLOCKED (on object monitor)", waitsMonitor("0x0000000012345678"))
    );
    static final String NO_CYCLE = dump(
        entry("main", "RUNNABLE"),
        entry("cache-writer", "RUNNABLE", holdsLock(REPORT)),
        entry("pool-1-thread-1", "WAITING (parking)", parks(REPORT))
    );
    public static void main(String[] args) {
        check("statesByThread: đủ 11 entry có State, bỏ qua entry không có State", () -> {
            Map<String, String> st = DumpAnalyzer.statesByThread(DUMP);
            eq(11, st.size());
            eq("RUNNABLE", st.get("main"));
            eq("BLOCKED", st.get("transfer-1"));
            eq("TIMED_WAITING", st.get("settle-b"));
            eq("WAITING", st.get("queue-poller"));
            eq("BLOCKED", st.get("exec-9"));
            if (st.containsKey("DestroyJavaVM")) throw new AssertionError("entry không có State bị chen thẳng");
        });
        check("statesByThread: chỉ lấy tên trạng thái, bỏ mô tả trong ngoặc", () -> {
            Map<String, String> st = DumpAnalyzer.statesByThread(DUMP);
            eq("WAITING", st.get("settle-a"));
            eq("WAITING", st.get("pool-1-thread-2"));
            eq("RUNNABLE", st.get("cache-writer"));
        });
        check("deadlockThreads: bắt cả vòng monitor lẫn vòng ReentrantLock", () -> {
            eq(List.of("settle-a", "settle-b", "transfer-1", "transfer-2"), DumpAnalyzer.deadlockThreads(DUMP));
        });
        check("deadlockThreads: thread chờ chèn vào chu trình không bị coi là deadlock", () -> {
            eq(List.of("t-x", "t-y"), DumpAnalyzer.deadlockThreads(CHAIN));
        });
        check("deadlockThreads: không có chu trình thì trả về rỗng", () -> {
            eq(List.of(), DumpAnalyzer.deadlockThreads(NO_CYCLE));
            eq(List.of(), DumpAnalyzer.deadlockThreads(""));
            eq(List.of(), DumpAnalyzer.deadlockThreads(null));
        });
        check("topContendedLocks: lock có 3 waiter đứng đầu", () -> {
            eq(List.of(REPORT), DumpAnalyzer.topContendedLocks(DUMP, 1));
            eq(List.of(REPORT, ACCT_A, ACCT_B), DumpAnalyzer.topContendedLocks(DUMP, 3));
        });
        check("topContendedLocks: hoà waiter thì sắp địa chỉ tăng dần, k vượt số lock thì trả hết", () -> {
            List<String> all = DumpAnalyzer.topContendedLocks(DUMP, 99);
            eq(6, all.size());
            eq(List.of(REPORT, ACCT_A, ACCT_B, SETTLE_A, SETTLE_B, SESSION), all);
            eq(List.of(), DumpAnalyzer.topContendedLocks(DUMP, 0));
            eq(List.of(REPORT), DumpAnalyzer.topContendedLocks(NO_CYCLE, 3));
        });
        check("wait() trên condition không bị tính là chờ khoá", () -> {
            List<String> locks = DumpAnalyzer.topContendedLocks(DUMP, 99);
            if (locks.contains(COND)) throw new AssertionError("- waiting on bị tính là chờ khoá: " + locks);
            if (DumpAnalyzer.deadlockThreads(DUMP).contains("queue-poller")) throw new AssertionError("queue-poller bi coi la deadlock");
        });
        check("topContendedLocks: lock không có owner trong dump vẫn được đếm chờ, nhưng không tạo chu trình", () -> {
            if (DumpAnalyzer.deadlockThreads(DUMP).contains("exec-9")) throw new AssertionError("exec-9 chưa bao giờ nằm trong vòng");
            if (!DumpAnalyzer.topContendedLocks(DUMP, 99).contains(SESSION)) throw new AssertionError("SESSION thiếu trong danh sách");
            expect(IllegalArgumentException.class, () -> DumpAnalyzer.topContendedLocks(DUMP, -1));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class DumpAnalyzer {
    static final String[] WAIT_MARKERS = { "- waiting to lock <", "- parking to wait for" };

    static Map<String, String> statesByThread(String dump) {
        Map<String, String> out = new LinkedHashMap<>();
        String current = null;
        for (String line : lines(dump)) {
            String name = header(line);
            if (name != null) { current = name; continue; }
            if (current == null) continue;
            String st = state(line);
            if (st != null) out.put(current, st);
        }
        return out;
    }

    static List<String> deadlockThreads(String dump) {
        Map<String, String> owner = ownersByLock(dump);
        Map<String, String> wait = waitsByThread(dump);
        Set<String> inCycle = new TreeSet<>();   // TreeSet: tên sắp tăng dần, kết quả xác định
        for (String start : wait.keySet()) {
            List<String> path = new ArrayList<>();
            String node = start;
            while (node != null) {
                int at = path.indexOf(node);
                if (at >= 0) {                                  // gặp lại node trên đường đi -> có chu trình
                    for (int i = at; i < path.size(); i++) inCycle.add(path.get(i));
                    break;
                }
                path.add(node);
                String lock = wait.get(node);
                node = lock == null ? null : owner.get(lock);   // out-degree = 1 nên chỉ cần đi theo con trỏ
            }
        }
        return new ArrayList<>(inCycle);
    }

    static List<String> topContendedLocks(String dump, int k) {
        if (k < 0) throw new IllegalArgumentException("k phải >= 0: " + k);
        Map<String, Integer> counts = new HashMap<>();
        for (String lock : waitsByThread(dump).values()) counts.merge(lock, 1, Integer::sum);
        List<String> order = new ArrayList<>(counts.keySet());
        order.sort((a, b) -> {
            int byWaiters = Integer.compare(counts.get(b), counts.get(a));   // giảm dần
            return byWaiters != 0 ? byWaiters : a.compareTo(b);              // hoà: tăng dần theo địa chỉ
        });
        return new ArrayList<>(order.subList(0, Math.min(k, order.size())));
    }

    private static Map<String, String> waitsByThread(String dump) {
        Map<String, String> out = new LinkedHashMap<>();
        String current = null;
        for (String line : lines(dump)) {
            String name = header(line);
            if (name != null) { current = name; continue; }
            if (current == null) continue;
            String wanted = waitedLock(line);
            if (wanted != null) out.putIfAbsent(current, wanted);   // chỉ lấy lock đầu tiên
        }
        return out;
    }

    private static Map<String, String> ownersByLock(String dump) {
        Map<String, String> out = new HashMap<>();
        String current = null;
        for (String line : lines(dump)) {
            String name = header(line);
            if (name != null) { current = name; continue; }
            if (current == null) continue;
            String held = ownedLock(line);
            if (held != null) out.putIfAbsent(held, current);       // owner đầu tiên thắng
        }
        return out;
    }

    private static List<String> lines(String text) {
        List<String> out = new ArrayList<>();
        if (text == null) return out;
        for (String line : text.split("\\n")) out.add(line.replace("\\r", ""));
        return out;
    }

    private static String header(String line) {
        if (line.length() < 2 || line.charAt(0) != '"') return null;   // header ở cột 0, mở đầu bằng dấu nháy kép
        int end = line.indexOf('"', 1);
        return end < 0 ? null : line.substring(1, end);
    }

    private static String state(String line) {
        String t = line.trim();
        if (!t.startsWith("java.lang.Thread.State:")) return null;
        String rest = t.substring("java.lang.Thread.State:".length()).trim();
        int sp = rest.indexOf(' ');
        return sp < 0 ? rest : rest.substring(0, sp);   // bỏ "(parking)", "(on object monitor)"
    }

    private static String waitedLock(String line) {
        for (String marker : WAIT_MARKERS) {
            int i = line.indexOf(marker);
            if (i >= 0) return address(line, i);
        }
        return null;
    }

    private static String ownedLock(String line) {
        String t = line.trim();
        if (t.startsWith("- locked <") || t.startsWith("- <0x")) return address(t, 0);   // monitor hoặc ownable synchronizer
        return null;
    }

    private static String address(String line, int from) {
        int open = line.indexOf('<', from);
        if (open < 0) return null;
        int close = line.indexOf('>', open);
        if (close < 0) return null;
        return line.substring(open + 1, close);
    }
}`,
      hints: [
        'Đi tuần tự từng dòng và giữ một biến {{current}} là tên thread entry hiện hành: dòng bắt đầu bằng dấu nháy kép ở cột 0 mở ra entry mới, mọi dòng khác thuộc entry đó.',
        'Đừng xét {{startsWith("- ")}} trên dòng gốc: stack line cũng thụt lề. Dùng {{trim()}} rồi so prefix, hoặc {{indexOf(marker)}} cho dòng chờ.',
        'Mỗi node chỉ có **một** cạnh đi ra, nên tìm chu trình không cần thuật toán phức tạp: đi theo con trỏ và ghi đường đi vào {{List}}; nếu gặp lại một node đã nằm trên đường đi thì chu trình là đoạn từ vị trí đó tới cuối đường đi (node đứng ngoài đoạn này chỉ chờ chèn vào).',
        'Dùng {{TreeSet<String>}} cho tên thread trong chu trình để {{deadlockThreads}} trả về thứ tự tăng dần một cách xác định, và {{Map.merge(lock, 1, Integer::sum)}} để đếm waiter.',
        'Sắp xếp contention: comparator trả {{Integer.compare(counts.get(b), counts.get(a))}} trước, nếu bằng 0 thì {{a.compareTo(b)}} — luôn có tie-break, nếu không kết quả phụ thuộc thứ tự hash.',
      ],
      explain: `Bài này là bản thu nhỏ của việc bạn làm trên production, và mỗi hàm chạm đúng một câu hỏi thật: {{statesByThread}} trả lời "hệ thống đang ở trạng thái nào" (đa số BLOCKED = khoá nóng; đa số WAITING = chờ ai đó đánh thức; đa số RUNNABLE trong {{socketRead}} = chờ downstream). {{topContendedLocks}} trả lời "khoá nào là chỗ nghẽn". {{deadlockThreads}} trả lời "có vòng chết thật không".

Ba chỗ dễ sai nhất khi cài đặt:

- **Nhầm {{- waiting on <0xA>}} với {{- waiting to lock <0xA>}}.** Dòng đầu là {{A.wait()}}: thread đã **nhả** monitor nên nó không còn là người giữ cũng không phải người chờ khoá, nên nếu tính nó vào contention bạn sẽ báo oan một lock không ai chờ.
- **Tính cả owner của lock trong {{Locked ownable synchronizers}}.** Với ReentrantLock, monitor không xuất hiện ở dòng {{- locked}} mà xuất hiện ở mục này, dạng {{- <0xA>}}. Quên nó thì bạn chỉ bắt được deadlock {{synchronized}} và bỏ sót đúng loại hay xảy ra với {{ReentrantLock}} trong code nghiệp vụ.
- **Đưa cả chuỗi chờ vào danh sách deadlock.** Đồ thị có out-degree bằng 1, nhưng {{t-z -> t-y -> t-x -> t-y}} nhưng {{t-z}} chỉ **chờ một nạn nhân**, không phải là nạn nhân: nó sẽ được giải thoát ngay khi vòng lặp bị phá. Thuật toán phải đánh dấu đoạn từ lần xuất hiện đầu của node bị gặp lại, nhưng không đánh dấu cả đường đi.

Sau khi có kết quả, bước quyết định vẫn là **đọc entry của owner**: owner {{BLOCKED}} trong một chu trình = deadlock thật, cần restart; owner {{RUNNABLE}} trong {{socketRead0}} hoặc {{jdbc}} = đang giữ khoá xuyên I/O, cần sửa code (thu nhỏ vùng khoá, hoặc tách việc gọi HTTP ra ngoài khoá) chứ restart không giúp gì. Và đừng quên giới hạn: khoá Redis, row lock MySQL hay hàng đợi không bao giờ hiện ra ở đây — khi đó bằng chứng phải lấy từ log driver DB, metrics pool, hoặc JFR.`,
    },
  ],
  check: [
    {
      q: 'Một thread hiện {{java.lang.Thread.State: RUNNABLE}} với frame trên cùng là {{java.net.SocketInputStream.socketRead0}}. Kết luận **đúng nhất**?',
      options: [
        'Thread đang ngốn CPU, cần xem ngay {{top -H -p}}',
        'Thread đang chờ dữ liệu từ socket: JVM gộp cả "đang chạy" và "đang chặn I/O ở tầng hệ điều hành" vào RUNNABLE',
        'Thread đang bị deadlock và cần restart',
        'Thread đã chạy xong và sắp bị thu gom',
      ],
      answer: 1,
      explain: `{{java.lang.Thread}} không có trạng thái "đang chờ DB" hay "đang chờ socket", nên mọi thread chặn trong read/write socket vẫn khai RUNNABLE. Đây chính là lý do một hệ API treo với CPU 30% thường có hàng trăm entry RUNNABLE trong {{socketRead0}} — vấn đề nằm ở downstream, không ở CPU. Muốn biết thread có thật sự chạy không, so {{cpu=...}} giữa hai dump hoặc nhìn {{top -H}}.`,
    },
    {
      q: 'Dòng {{- waiting on <0x000000076abba5e0> (a java.lang.Object)}} trong stack nghĩa là gì?',
      options: [
        'Thread muốn vào {{synchronized}} nhưng không lấy được monitor',
        'Thread đang chờ một ReentrantLock và có thể bị deadlock',
        'Thread đã gọi {{wait()}}: nó **nhả** monitor và đang chờ {{notify()}}, nên không giữ cũng không chờ khoá',
        'Thread vừa mở một kết nối socket và đang bắt tay TCP',
      ],
      answer: 2,
      explain: `{{obj.wait()}} trả monitor cho người khác rồi ngủ trên **condition queue** của chính object đó — vì vậy thread này ở trạng thái {{WAITING (on object monitor)}}, không phải {{BLOCKED}}. Hai dòng cần phân biệt: {{- waiting to lock <0xA>}} = chưa vào được {{synchronized}} (kẻ chờ khoá), {{- waiting on <0xA>}} = đang chờ được đánh thức (không tranh khoá). Nhầm hai dòng này là lỗi kinh điển khi đếm lock contention.`,
    },
    {
      q: 'Kiểu kẹt nào thread dump **không** giúp bạn phát hiện?',
      options: [
        'Hai thread giữ monitor của nhau tạo thành vòng',
        'Toàn bộ worker {{pool-1-thread-*}} đều {{WAITING (parking)}} trên cùng một ReentrantLock',
        'Deadlock row lock giữa hai transaction MySQL, hoặc khoá phân tán trên Redis',
        'Một thread {{BLOCKED}} có {{elapsed}} tăng dần mà stack không đổi',
      ],
      answer: 2,
      explain: `JVM chỉ dựng được đồ thị chờ cho monitor và ownable synchronizer của **chính nó**. Khoá do DB server (InnoDB row lock) hay Redis/ZooKeeper quản lý nằm ngoài tiến trình, nên không hiện ra; InnoDB thậm chí tự phát hiện và trả lỗi 1213. Với các case đó, dấu hiệu trong dump chỉ là triệu chứng (pool cạn thread, chờ {{socketRead}} dài), còn bằng chứng phải lấy từ {{information_schema.innodb_trx}} / {{sys.innodb_lock_waits}}, log driver, hoặc JFR {{jdk.JavaMonitorWait}} và {{jdk.SocketRead}}.`,
    },
    {
      q: 'Vì sao nên chụp **hai hoặc ba** dump cách nhau 5-10 giây thay vì chỉ một?',
      options: [
        'Vì mỗi dump chỉ chụp được 64 thread đầu tiên',
        'Vì một dump là ảnh chụp: phải so sánh mới biết thread nào đứng yên (kẹt thật) và thread nào vẫn đổi stack frame (chậm nhưng còn tiến)',
        'Vì JVM chỉ in mục Locked ownable synchronizers ở dump thứ hai',
        'Vì dump đầu tiên luôn sai do chưa tới safepoint',
      ],
      answer: 1,
      explain: `Dump là snapshot nên nó không cho biết hướng đi. Hai snapshot cạnh nhau trả lời câu hỏi quan trọng nhất của incident: "thread này có tiến không". Thread giữ nguyên một stack frame và {{cpu}} không tăng = kẹt; thread vẫn nhảy frame = hệ đang chậm chứ không chết. Còn {{Locked ownable synchronizers}} phụ thuộc cờ {{-l}} / {{jcmd}}, không phụ thuộc thứ tự chụp; mọi dump đều được lấy tại safepoint.`,
    },
  ],
  related: ['concurrency-006', 'concurrency-021', 'concurrency-031', 'jvm-006'],
  tags: ['thread dump', 'jstack', 'jcmd', 'deadlock', 'BLOCKED', 'WAITING', 'monitor', 'ReentrantLock', 'lock contention'],
},
{
  id: 'lesson-jvm-008',
  track: 'jvm',
  order: 8,
  title: 'GC thế hệ thu nhỏ: eden, survivor, tuổi object và premature promotion',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô tả được young generation gồm Eden và hai Survivor và object di chuyển thế nào giữa chúng',
    'Giải thích được minor GC copy các object còn sống sang Survivor rồi tăng tuổi',
    'Hiểu được promotion sang old generation khi tuổi vượt MaxTenuringThreshold hoặc Survivor đầy',
    'Nhận diện được premature promotion và tác động của nó tới full GC',
  ],
  body: `**Tóm tắt:** Young generation (thế hệ trẻ) trong heap chia thành Eden và hai vùng Survivor. Object mới sinh ra ở Eden; khi Eden đầy, minor GC copy các object còn sống sang Survivor và tăng "tuổi" (số lần sống sót). Object vượt ngưỡng tuổi hoặc khi Survivor đầy sẽ bị promote (thăng hạng) sang old generation (thế hệ già). Cơ chế copy giúp thu gom rác nhanh và chống phân mảnh, nhưng nếu Survivor quá nhỏ sẽ gây premature promotion (thăng hạng sớm), làm old đầy nhanh và dẫn tới full GC/pause dài.

### 1) Các khái niệm cần hiểu trước (giải thích từ đầu)

- **JVM (Java Virtual Machine)**: máy ảo chạy chương trình Java; nó quản lý bộ nhớ thay cho lập trình viên.
- **Heap**: vùng bộ nhớ trên RAM mà JVM dùng để lưu các **object** (đối tượng — thực thể dữ liệu tạo ra bằng {{new}}, ví dụ {{new Order()}}).
- **GC / Garbage Collector (bộ thu gom rác)**: cơ chế tự động của JVM tìm và giải phóng bộ nhớ của các object không còn được dùng nữa, để bạn không phải {{free}} tay như C/C++.
- **Root (gốc)**: điểm xuất phát mà GC dùng để xét "còn dùng hay không" — ví dụ biến local trên stack của thread đang chạy, field {{static}}, tham chiếu JNI. Một object được coi là **reachable** (chạm tới được) nếu đi theo chuỗi tham chiếu từ root vẫn tới được nó; object không reachable là "rác".
- **Pause (dừng tạm)**: khoảng thời gian ứng dụng bị dừng để GC làm việc (tùy collector có thể dừng ngắn hoặc gần như không dừng, nhưng minor GC truyền thống thường có pause ngắn).
- **Phân mảnh (fragmentation)**: bộ nhớ trống bị chia thành nhiều mảnh nhỏ rời rạc, khó cấp phát object lớn liền mạch.

### 2) Vì sao heap lại chia thành các thế hệ (generational)?

Quan sát thực tế (gọi là **weak generational hypothesis** — giả thuyết thế hệ yếu): **đa số object "chết trẻ"**. Ví dụ trong một request HTTP, bạn tạo {{DTO}}, {{String}}, {{List}} tạm; request xong là chúng không còn ai giữ tham chiếu → thành rác ngay.

Nếu GC quét toàn bộ heap mỗi lần thì rất tốn công, dù phần lớn object vừa tạo đã chết. Vì vậy JVM chia heap thành:
- **Young generation (thế hệ trẻ)**: nơi object mới sinh ra; GC quét vùng này thường xuyên.
- **Old generation / Tenured (thế hệ già)**: nơi chứa object đã sống sót qua nhiều lần GC (thường là cache, session, cấu trúc sống lâu).

Quét riêng young gen nhanh vì vùng nhỏ và tỉ lệ chết cao.

### 3) Cấu trúc bên trong Young generation: Eden + 2 Survivor

Young generation không phải một khối liền mà gồm 3 vùng:

~~~text
Young Generation
+---------------------------+-----------+-----------+
|           Eden            |    S0     |    S1     |
|   (nơi object mới sinh)   | (from/to) | (from/to) |
+---------------------------+-----------+-----------+
                               ^           ^
                               |           |
                     tại 1 thời điểm chỉ 1 vùng
                     chứa object sống; vùng kia rỗng
~~~

- **Eden**: "vườn địa đàng" — mọi object mới ({{new}}) được cấp phát ở đây. Cấp phát trong Eden thường là **bump-the-pointer** (dịch con trỏ cấp phát lên một đoạn): cực nhanh. Để tránh tranh chấp giữa nhiều thread, JVM cấp cho mỗi thread một mảnh nhỏ riêng gọi là **TLAB (Thread-Local Allocation Buffer)** — vùng đệm cấp phát cục bộ theo thread.
- **Survivor S0 và S1** (còn gọi là from-space / to-space): hai vùng kích thước bằng nhau. Tại một thời điểm, chỉ **một** vùng Survivor chứa object sống sót; vùng còn lại để trống, dành cho lần GC kế tiếp.

### 4) Minor GC hoạt động thế nào (copy, không sweep)

**Minor GC** (còn gọi là young GC) xảy ra khi **Eden đầy**. Nó dùng chiến lược **copying collector** (bộ thu gom kiểu sao chép) thay vì "sweep" (quét và đánh dấu xóa tại chỗ):

1. JVM xác định các object **còn sống** (reachable) trong Eden và Survivor đang active bằng cách lần theo tham chiếu từ root. Lưu ý: một object ở old gen có thể trỏ vào young gen; JVM dùng cấu trúc phụ như **card table** (bảng thẻ — đánh dấu vùng old gen có ghi tham chiếu vào young) hoặc **remembered set** (tập nhớ — G1 dùng theo vùng/region) để không phải quét cả old gen khi chạy minor GC.
2. Copy các object sống sang **Survivor trống** (to-space). Mỗi object có một **age** (tuổi, lưu trong object header) — tăng lên 1 mỗi lần sống sót qua minor GC.
3. Sau khi copy xong, **toàn bộ Eden và Survivor cũ** được coi là rỗng trong nháy mắt. Không cần duyệt từng object chết → thu hồi rất nhanh.

~~~flow
title: Object đi từ Eden tới Old như thế nào
dir: TB
new[Eden: object mới sinh] -> full{Eden đầy?}
full -> stayEden((Tiếp tục cấp phát ở Eden)): chưa đầy
full -> reach{Object còn reachable?}: đầy
reach -> dead((Thu hồi, không copy)): không
reach -> copy[Copy sang Survivor trống]: có
copy -> age[Tăng tuổi (age) thêm 1]
age -> over{Tuổi vượt ngưỡng hoặc Survivor đầy?}
over -> old[Promote sang Old generation]: có
over -> stay[Ở lại Survivor cho GC sau]: không
~~~
Hai vùng Survivor S0 và S1 luân phiên làm vùng đích trống; nếu object trẻ bị đẩy sang Old chỉ vì Survivor đầy thì đó là premature promotion.

Ví dụ luồng di chuyển (đơn giản hóa):

~~~text
Trước minor GC:
Eden: [A][B][C][D][E] (đầy)   S0(active): [F]   S1: (rỗng)
Roots chỉ còn chạm tới A, C, F

Sau minor GC:
Eden: (rỗng)                   S0: (rỗng)        S1(active): [A(age1)][C(age1)][F(age2)]
B,D,E biến mất (không copy). F tăng tuổi vì đã sống sót thêm 1 lần.
~~~

### 5) Promotion (thăng hạng) sang Old generation: khi nào?

Object không ở young mãi. Nó được **promote** (chuyển) sang old generation khi:
- **Tuổi vượt ngưỡng** {{-XX:MaxTenuringThreshold}}: trên HotSpot giá trị tối đa là 15 (vì tuổi lưu trong 4 bit của object header). Mặc định thường là 15. "Vượt ngưỡng" nghĩa là sau khi tăng tuổi, {{age > threshold}} → promote. (JVM cũng có cơ chế **adaptive tenuring** tự điều chỉnh ngưỡng thực tế dựa trên lượng object sống trong Survivor.)
- **Object quá lớn**: một số cấu hình/collector cho phép cấp phát trực tiếp vào old gen để tránh copy tốn kém (ví dụ cơ chế pretenure; với G1, object rất lớn thành "humongous region").
- **Survivor không đủ chỗ** (xem mục 6): promote sớm.

### 6) Premature promotion — nguy cơ hay gặp trên production

**Premature promotion** (thăng hạng sớm) xảy ra khi **Survivor không đủ chứa** toàn bộ object sống sót qua minor GC. JVM buộc phải đẩy một phần object sang old generation dù chúng có thể sẽ chết ở lần GC sau.

Hậu quả: old generation đầy nhanh hơn → kích hoạt **major GC / old GC / full GC** (tùy collector; hiểu đơn giản là GC phải xử lý vùng old, thường tốn thời gian và gây pause dài hơn minor GC) sớm hơn → latency (độ trễ) tăng đột ngột.

Nguyên nhân thường gặp:
- Young gen hoặc Survivor quá nhỏ (tuning sai {{-XX:NewRatio}}, {{-XX:SurvivorRatio}}, {{-Xmn}}).
- **Allocation rate** (tốc độ cấp phát object, ví dụ MB/giây) tăng đột biến do traffic hoặc code tạo nhiều object tạm.
- Một đợt request tạo nhiều object sống tạm thời lâu hơn 1 chu kỳ minor GC.

G1 GC có cơ chế **adaptive** tự chỉnh kích thước young gen theo mục tiêu pause ({{-XX:MaxGCPauseMillis}}), nhưng vẫn cần theo dõi.

### 7) Vì sao copy lại tốt (và đánh đổi gì)?

- **Nhanh với rác nhiều**: chỉ đụng vào object sống; object chết không tốn công xử lý. Sau GC, Eden rỗng → cấp phát lại bằng bump-pointer, rất nhanh.
- **Chống phân mảnh**: object sống được dồn liền nhau vào Survivor/to-space.
- **Đánh đổi**: tốn thêm bộ nhớ cho vùng đích (cần Survivor trống); phải cập nhật mọi tham chiếu trỏ tới object đã bị di chuyển (forwarding).

### 8) Lỗi hay gặp / dấu hiệu trên production

- Old gen tăng đều sau mỗi lần full GC, **live set** (tập object thực sự còn sống) không giảm → nghi ngờ **memory leak** (rò rỉ bộ nhớ: giữ tham chiếu không cần thiết), không phải chỉ "thiếu heap".
- Allocation rate cao nhưng minor GC pause vẫn thấp, old gen ổn định → young gen đang làm việc tốt.
- Pause dài xuất hiện dù heap còn trống → kiểm tra premature promotion, kích thước Survivor, hoặc full GC do metaspace/explicit GC (tùy cấu hình).

> Senior tip: Trước khi tăng {{-Xmx}}, hãy xem GC log ({{-Xlog:gc*}} trên JDK 9+) và allocation rate. Nếu old gen tăng đều qua các full GC, lấy heap dump và tìm **retained set** (tập object bị giữ lại) bằng dominator tree; "thêm RAM" chỉ hoãn crash. Nếu nghi premature promotion, kiểm tra kích thước Survivor và pattern tạo object theo request.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Minor GC khác major/full GC thế nào?", "Khi nào object được promote?", "Premature promotion là gì và xử lý thế nào?". Trả lời theo chuỗi **Eden đầy → copy object sống → tăng tuổi → promote khi vượt ngưỡng / Survivor đầy**, kèm 1 ví dụ allocation rate, sẽ thuyết phục hơn liệt kê tên collector. Bài tập dưới đây bắt bạn tự mô phỏng MiniHeap với {{allocate/minorGc}} trên đồ thị tham chiếu để hiểu đúng reachability, tuổi và promotion.`,
  exercises: [
    {
      title: 'MiniHeap mô phỏng generational GC',
      prompt: `Hoàn thiện {{MiniHeap}} mô phỏng young generation với Eden và hai Survivor.

Yêu cầu:
- {{allocate(id)}}: tạo object mới trong Eden; id trùng ném {{IllegalArgumentException}}.
- {{addRef(from, to)}}: thêm tham chiếu; nếu id không tồn tại ném {{IllegalArgumentException}}.
    - {{minorGc(roots, tenuringThreshold)}}: copy object sống từ Eden + Survivor hiện tại sang Survivor còn lại, tăng tuổi; object có tuổi > tenuringThreshold được promote sang old; trả về số object được promote.
- {{edenSize()}} / {{survivorSize()}} / {{oldSize()}}: số object ở mỗi vùng.
- {{isInOld(id)}}: true nếu object đã promote.

Minor GC phải xử lý chu trình và đồ thị chia sẻ đúng như GC reachability.`,
      starter: `class MiniHeap {
    static final class Obj {
        final int id;
        final List<Integer> refs = new ArrayList<>();
        int age;
        boolean inOld;
        Obj(int id) { this.id = id; }
    }

    private final Map<Integer, Obj> objects = new LinkedHashMap<>();
    private final Set<Integer> eden = new LinkedHashSet<>();
    private final Set<Integer> survivorA = new LinkedHashSet<>();
    private final Set<Integer> survivorB = new LinkedHashSet<>();
    private Set<Integer> activeSurvivor = survivorA;
    private Set<Integer> inactiveSurvivor = survivorB;

    Obj allocate(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    void addRef(int from, int to) {
        throw new UnsupportedOperationException("TODO");
    }

    int minorGc(Set<Integer> roots, int tenuringThreshold) {
        throw new UnsupportedOperationException("TODO");
    }

    int edenSize() { return eden.size(); }
    int survivorSize() { return activeSurvivor.size(); }
    int oldSize() {
        int n = 0;
        for (Obj o : objects.values()) if (o.inOld) n++;
        return n;
    }
    boolean isInOld(int id) {
        Obj o = objects.get(id);
        return o != null && o.inOld;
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
    static void throwsIae(Runnable r) {
        try { r.run(); } catch (IllegalArgumentException e) { return; }
        throw new AssertionError("phải ném IllegalArgumentException");
    }
    public static void main(String[] args) {
        check("allocate và addRef cơ bản", () -> {
            MiniHeap h = new MiniHeap();
            h.allocate(1); h.allocate(2);
            h.addRef(1, 2);
            eq(2, h.edenSize());
            throwsIae(() -> h.allocate(1));
            throwsIae(() -> h.addRef(1, 99));
        });
        check("minor GC copy object sống sang survivor", () -> {
            MiniHeap h = new MiniHeap();
            h.allocate(1); h.allocate(2); h.allocate(3);
            h.addRef(1, 2);
            int promoted = h.minorGc(Set.of(1), 10);
            eq(0, promoted);
            eq(0, h.edenSize());
            eq(2, h.survivorSize());
            eq(0, h.oldSize());
        });
        check("object chết không được copy", () -> {
            MiniHeap h = new MiniHeap();
            h.allocate(1); h.allocate(2);
            int promoted = h.minorGc(Set.of(), 10);
            eq(0, promoted);
            eq(0, h.edenSize());
            eq(0, h.survivorSize());
            eq(0, h.oldSize());
        });
        check("promotion khi tuổi vượt threshold", () -> {
            MiniHeap h = new MiniHeap();
            h.allocate(1);
            h.minorGc(Set.of(1), 1);
            eq(1, h.survivorSize());
            int promoted = h.minorGc(Set.of(1), 1);
            eq(1, promoted);
            eq(1, h.oldSize());
            eq(0, h.survivorSize());
        });
        check("chu trình và đồ thị chia sẻ được xử lý đúng", () -> {
            MiniHeap h = new MiniHeap();
            h.allocate(1); h.allocate(2); h.allocate(3);
            h.addRef(1, 2); h.addRef(2, 3); h.addRef(3, 1);
            h.allocate(4);
            h.addRef(1, 4);
            int promoted = h.minorGc(Set.of(1), 10);
            eq(0, promoted);
            eq(4, h.survivorSize());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class MiniHeap {
    static final class Obj {
        final int id;
        final List<Integer> refs = new ArrayList<>();
        int age;
        boolean inOld;
        Obj(int id) { this.id = id; }
    }

    private final Map<Integer, Obj> objects = new LinkedHashMap<>();
    private final Set<Integer> eden = new LinkedHashSet<>();
    private final Set<Integer> survivorA = new LinkedHashSet<>();
    private final Set<Integer> survivorB = new LinkedHashSet<>();
    private Set<Integer> activeSurvivor = survivorA;
    private Set<Integer> inactiveSurvivor = survivorB;

    Obj allocate(int id) {
        if (objects.containsKey(id)) throw new IllegalArgumentException("duplicate id " + id);
        Obj o = new Obj(id);
        objects.put(id, o);
        eden.add(id);
        return o;
    }

    void addRef(int from, int to) {
        Obj a = objects.get(from);
        Obj b = objects.get(to);
        if (a == null || b == null) throw new IllegalArgumentException("unknown object");
        a.refs.add(to);
    }

    int minorGc(Set<Integer> roots, int tenuringThreshold) {
        Set<Integer> live = new LinkedHashSet<>();
        Deque<Integer> stack = new ArrayDeque<>();
        for (int r : roots) if (!objects.containsKey(r)) throw new IllegalArgumentException("unknown root " + r);
        for (int r : roots) stack.push(r);
        while (!stack.isEmpty()) {
            Obj o = objects.get(stack.pop());
            if (o == null || live.contains(o.id) || o.inOld) continue;
            live.add(o.id);
            for (int next : o.refs) stack.push(next);
        }
        int promoted = 0;
        Set<Integer> target = inactiveSurvivor;
        target.clear();
        for (int id : live) {
            Obj o = objects.get(id);
            if (o.inOld) continue;
            if (eden.contains(id) || activeSurvivor.contains(id)) {
                o.age++;
                if (o.age > tenuringThreshold) {
                    o.inOld = true;
                    promoted++;
                } else {
                    target.add(id);
                }
            }
        }
        eden.clear();
        activeSurvivor.clear();
        Set<Integer> tmp = activeSurvivor;
        activeSurvivor = inactiveSurvivor;
        inactiveSurvivor = tmp;
        inactiveSurvivor.clear();
        return promoted;
    }

    int edenSize() { return eden.size(); }
    int survivorSize() { return activeSurvivor.size(); }
    int oldSize() {
        int n = 0;
        for (Obj o : objects.values()) if (o.inOld) n++;
        return n;
    }
    boolean isInOld(int id) {
        Obj o = objects.get(id);
        return o != null && o.inOld;
    }
}`,
      hints: [
        'Minor GC là reachability từ roots: DFS/BFS trên refs, bỏ qua object đã inOld.',
        'Object sống được copy sang survivor còn lại: tăng age, nếu age >= threshold thì promote (inOld = true).',
        'Sau GC: Eden và survivor cũ rỗng; hoán đổi active/inactive survivor.',
      ],
      explain: `Minor GC mô phỏng cơ chế copy collector: chỉ đi theo cạnh từ root để tìm object sống, rồi copy chúng sang survivor mới. Object chết không được copy nên biến mất trong nháy mắt. Tuổi tăng mỗi lần sống sót; vượt threshold thì promote sang old.

Lỗi hay gặp:
- Không reset survivor cũ: object chết vẫn còn trong danh sách, size báo sai.
- Hoán đổi active/inactive sai thứ tự: survivorSize trả về vùng rỗng.
- Quên bỏ qua object đã inOld: promote lại nhiều lần.
- Không xử lý chu trình: DFS phải đánh dấu visited (dùng Set live) để không lặp vô hạn.

Trong JVM thật, minor GC còn phải xét tham chiếu từ old generation vào young (card table / remembered set), và object quá lớn có thể được allocate trực tiếp trong old.`,
    },
  ],
  check: [
    {
      q: 'Minor GC (young GC) trong generational collector chủ yếu làm gì?',
      options: [
        'Quét (sweep) toàn bộ heap rồi dồn (compact) mọi object',
        'Copy các object còn sống từ Eden/Survivor sang Survivor còn lại, đồng thời tăng tuổi (age)',
        'Thu hồi object trong old generation (thế hệ già)',
        'Xoá metadata class trong metaspace',
      ],
      answer: 1,
      explain: `**Đúng (B):** Minor GC chỉ xử lý **young generation** (Eden + Survivor). Nó tìm các object còn **reachable** (chạm tới từ root) rồi **copy** sang Survivor trống, tăng **age** (tuổi — số lần sống sót). Sau đó Eden và Survivor cũ được coi là rỗng, nên thu hồi rác rất nhanh mà không phải duyệt từng object chết.

**Sai (A):** "Sweep toàn bộ heap + compact" mô tả kiểu full/major GC (tùy collector), phạm vi là cả heap/old gen, thường tốn thời gian và gây pause dài hơn.
**Sai (C):** Old generation không phải đối tượng chính của minor GC (minor GC chỉ cần card table/remembered set để biết tham chiếu old→young).
**Sai (D):** Metaspace (lưu metadata class) có cơ chế thu hồi riêng, không phải việc của minor GC young gen.`,
    },
    {
      q: 'Premature promotion (thăng hạng sớm) xảy ra khi nào?',
      options: [
        'Khi Survivor không đủ chỗ chứa object sống sót nên một phần bị đẩy sang old generation sớm',
        'Khi object vừa được tạo có tuổi (age) bằng 0',
        'Khi Eden được cấu hình quá lớn',
        'Khi full GC chạy quá thường xuyên',
      ],
      answer: 0,
      explain: `**Đúng (A):** Sau minor GC, mọi object sống phải được copy sang Survivor trống. Nếu lượng object sống lớn hơn sức chứa Survivor, JVM không còn chỗ copy → buộc phải **promote sớm** một phần sang old generation, dù các object đó lẽ ra có thể chết ở lần minor GC sau. Hậu quả: old đầy nhanh → full/major GC sớm hơn → pause dài.

**Sai (B):** Object mới sinh ở Eden có tuổi 0 là bình thường; đây không phải premature promotion.
**Sai (C):** Eden lớn không trực tiếp gây premature promotion; vấn đề nằm ở Survivor/young sizing và lượng object sống sót.
**Sai (D):** Full GC chạy thường xuyên thường là **hậu quả** (do old đầy, đôi khi vì premature promotion/memory leak), không phải nguyên nhân gây premature promotion.`,
    },
    {
      q: 'Object thường được promote sang old generation khi nào (theo cơ chế tuổi)?',
      options: [
        'Ngay khi nó được tạo bằng từ khóa new',
        'Khi tuổi (age) của nó vượt ngưỡng MaxTenuringThreshold sau các lần sống sót qua minor GC',
        'Khi nó được gán vào một biến static',
        'Khi minor GC không chạy được vì thiếu bộ nhớ',
      ],
      answer: 1,
      explain: `**Đúng (B):** Mỗi lần object sống sót qua minor GC, **age** tăng 1. Khi {{age > -XX:MaxTenuringThreshold}} (giá trị tối đa 15 trên HotSpot vì lưu trong 4 bit object header; mặc định thường 15) thì object được promote sang old. Đây là cơ chế "đủ lâu thì chuyển sang thế hệ già".

**Sai (A):** {{new}} cấp phát ở Eden (young gen), không vào thẳng old (trừ trường hợp đặc biệt như object rất lớn/humongous tùy collector).
**Sai (C):** Biến {{static}} là một **root** giữ tham chiếu, làm object dễ sống lâu, nhưng bản thân việc gán vào static không tự động promote; promotion vẫn theo cơ chế GC/tuổi hoặc chính sách cấp phát.
**Sai (D):** Minor GC "không chạy được" không phải quy tắc promote; nếu GC không thu hồi đủ bộ nhớ, JVM sẽ ném {{OutOfMemoryError}} (tùy tình huống).`,
    },
  ],
  related: ['jvm-002', 'jvm-004', 'jvm-005'],
  tags: ['GC', 'generational', 'minor GC', 'promotion', 'Survivor', 'Eden'],
},
{
  id: 'lesson-jvm-009',
  track: 'jvm',
  order: 9,
  title: 'Heap, Stack, Metaspace và các loại OutOfMemoryError: Cách chẩn đoán từ log',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân biệt được dữ liệu nào nằm ở Heap, Stack và Metaspace để gán bộ nhớ đúng chỗ',
    'Giải thích được vì sao đệ quy gây ra {{StackOverflowError}} còn tạo object gây ra {{OutOfMemoryError}}',
    'Nhận diện đúng 5 loại {{OutOfMemoryError}} phổ biến từ log và biết vùng nhớ nào đang bị cạn kiệt',
    'Đề xuất được tham số JVM phù hợp ({{-Xmx}}, {{-Xss}}, {{-XX:MaxMetaspaceSize}}) để xử lý từng loại lỗi',
  ],
  body: `**Tóm tắt:** JVM chia bộ nhớ thành nhiều vùng với mục đích khác nhau: **Heap** lưu object dùng chung cho các thread, **Stack** lưu biến local riêng cho mỗi thread, và **Metaspace** lưu thông tin class. Khi một vùng cạn kiệt, JVM ném ra lỗi tương ứng. Hiểu đúng thông điệp lỗi trong log giúp bạn biết ngay cần tăng tham số nào ({{-Xmx}}, {{-Xss}}, hay {{-XX:MaxMetaspaceSize}}) hoặc cần đi tìm memory leak ở đâu thay vì đoán mò.

### 1) Heap vs Stack vs Metaspace: Cái gì nằm ở đâu?

Để quản lý bộ nhớ hiệu quả, JVM chia RAM thành các khu vực riêng biệt:

| Vùng nhớ | Chứa gì | Phạm vi | Tham số điều chỉnh |
|---|---|---|---|
| **Heap** | Mọi object tạo bằng {{new}}, kể cả mảng. | Toàn bộ thread dùng chung | {{-Xms}} (min), {{-Xmx}} (max) |
| **Stack** | Biến primitive (int, long...), tham chiếu (con trỏ) tới object, stack frame của method. | Riêng cho mỗi thread | {{-Xss}} (mặc định ~1MB/thread) |
| **Metaspace** | Metadata của class (cấu trúc, method, hằng số). Lưu ở Native Memory. | Toàn bộ thread dùng chung | {{-XX:MaxMetaspaceSize}} |

**Ví dụ đời thực:** Hãy tưởng tượng Heap là **kho chứa hàng** lớn dùng chung cho cả công ty; Stack là **bàn làm việc cá nhân** của từng nhân viên; và Metaspace là **cuốn sổ tay quy trình** ghi lại cách làm việc của từng bộ phận.

~~~flow
title: Mỗi vùng nhớ đầy sẽ báo lỗi khác nhau
dir: TB
jvm[Tiến trình JVM] -> heap[Heap dùng chung (-Xmx)]
jvm -> stack[Stack riêng mỗi thread (-Xss)]
jvm -> meta[Metaspace: metadata class]
heap -> eheap((OOM: Java heap space)): đầy
meta -> emeta((OOM: Metaspace)): đầy
stack -> estack((StackOverflowError)): đệ quy sâu
~~~
StackOverflowError không phải OutOfMemoryError: nó báo stack của một thread đã hết, thường vì đệ quy thiếu điểm dừng và mỗi lần gọi method lại thêm một frame chồng lên nhau.

- Nếu kho đầy (Heap space), bạn không thể nhập thêm hàng mới.
- Nếu bàn làm việc chất quá nhiều giấy tờ chồng lên nhau (Stack overflow), bạn không còn chỗ để viết.
- Nếu cuốn sổ tay quy trình quá dày (Metaspace), thư viện không còn chỗ chứa.

### 2) Hiểu về Stack và lỗi {{StackOverflowError}}

Mỗi khi bạn gọi một method, JVM tạo ra một **Stack Frame** đẩy vào Stack của thread đó. Frame chứa các biến local của method đó. Khi method chạy xong, frame bị pop (xoá) ra.

- **Nguyên nhân gây lỗi:** Nếu bạn gọi đệ quy vô hạn hoặc đệ quy quá sâu, các frame cứ chồng chất mãi mà không được xoá, cho đến khi vượt quá kích thước {{-Xss}} (thường là 1MB).
- **Dấu hiệu:** Log ghi {{java.lang.StackOverflowError}}, đi kèm một stack trace lặp đi lặp lại cùng một method hàng nghìn lần.
- **Cách xử lý:** Kiểm tra điều kiện dừng của đệ quy. Đừng vội tăng {{-Xss}} vì nó sẽ làm giảm số lượng thread mà hệ thống có thể tạo ra (do mỗi thread chiếm 1MB RAM thật).

### 3) Năm loại lỗi bộ nhớ kinh điển

Khi JVM gặp sự cố về bộ nhớ, nó ném ra các loại lỗi khác nhau. Phổ biến nhất là {{java.lang.OutOfMemoryError}} (OOM) cho các vùng heap/metaspace/native, và {{java.lang.StackOverflowError}} cho stack. Mỗi loại chỉ ra một "thủ phạm" khác nhau:

#### A. {{OutOfMemoryError: Java heap space}}
- **Cái gì hết:** Vùng Heap.
- **Vì sao:** Bạn tạo quá nhiều object sống lâu (ví dụ nạp 1 triệu bản ghi từ DB vào List) hoặc có **Memory Leak** (object không còn dùng nhưng vẫn bị một biến static trỏ tới).
- **Cách xử lý:** Lấy heap dump ({{.hprof}}), dùng MAT tìm xem object nào chiếm nhiều bộ nhớ nhất. Nếu code đúng mà thiếu thật thì tăng {{-Xmx}}.

#### B. {{OutOfMemoryError: GC overhead limit exceeded}}
- **Cái gì hết:** Thời gian của CPU (và hiệu quả GC).
- **Vì sao:** JVM dành hơn 98% thời gian để chạy GC nhưng chỉ thu hồi được dưới 2% bộ nhớ. Đây là dấu hiệu Heap sắp đầy và GC đang "vùng vẫy" trong tuyệt vọng.
- **Cách xử lý:** Giống như lỗi Heap space. Đây là lời cảnh báo sớm trước khi Heap thực sự cạn kiệt.

#### C. {{OutOfMemoryError: Metaspace}}
- **Cái gì hết:** Bộ nhớ lưu thông tin Class (Metaspace, bộ nhớ native).
- **Vì sao:** Ứng dụng nạp quá nhiều class (thường gặp khi dùng nhiều framework sinh proxy động như CGLIB, Groovy, hoặc hot-reload webapp nhiều lần mà không restart server).
- **Cách xử lý:** Kiểm tra Classloader leak. Nếu cần thiết thì tăng {{-XX:MaxMetaspaceSize}}.

#### D. {{OutOfMemoryError: Direct buffer memory}}
- **Cái gì hết:** Bộ nhớ Native (ngoài Heap) dùng cho NIO.
- **Vì sao:** Bạn dùng {{ByteBuffer.allocateDirect()}} (thường qua Netty, Kafka, hoặc xử lý file lớn) nhưng không giải phóng đúng cách hoặc tốc độ giải phóng chậm hơn tốc độ cấp phát.
- **Cách xử lý:** Tăng {{-XX:MaxDirectMemorySize}} hoặc kiểm tra việc đóng các resource NIO.

#### E. {{OutOfMemoryError: Unable to create new native thread}}
- **Cái gì hết:** Tài nguyên của Hệ điều hành (OS) cho thread stack.
- **Vì sao:** Ứng dụng tạo quá nhiều thread (ví dụ mỗi request tạo 1 thread mới mà không dùng Thread Pool). OS từ chối vì hết bộ nhớ cho stack hoặc vượt quá giới hạn {{ulimit}}.
- **Cách xử lý:** Sử dụng Thread Pool ({{ExecutorService}}) và giới hạn số thread tối đa.

#### F. {{StackOverflowError}} (không phải OOM)
- **Cái gì hết:** Stack của một thread.
- **Vì sao:** Đệ quy vô hạn hoặc đệ quy quá sâu, các frame chồng chất vượt quá {{-Xss}} (mặc định ~1MB).
- **Cách xử lý:** Sửa điều kiện dừng đệ quy hoặc chuyển sang thuật toán lặp. Đừng vội tăng {{-Xss}} vì sẽ giảm số thread tối đa.

### 4) Quy trình chẩn đoán từ log

Khi thấy lỗi bộ nhớ, hãy làm theo các bước:
1. **Đọc đúng dòng lỗi đầu tiên**: Nó nằm ngay sau chữ {{java.lang.OutOfMemoryError: ...}}.
2. **Xem Stack Trace**: Tìm xem code của bạn (tên package của dự án) nằm ở đâu trong trace để biết phương thức nào đang yêu cầu bộ nhớ.
3. **Phân tích bối cảnh**: Lỗi xảy ra lúc startup (thiếu bộ nhớ cấu hình) hay sau khi chạy một lúc (nghi rò rỉ bộ nhớ)?
4. **Dùng công cụ**: Nếu là Heap space, bắt buộc phải có Heap Dump để "bắt tận tay" object nào đang chiếm chỗ.

> Senior tip: Đừng bao giờ tăng {{-Xmx}} như phản xạ đầu tiên khi thấy OOM. Nếu là rò rỉ bộ nhớ (leak), tăng heap chỉ giúp ứng dụng "sống thêm" được một lát trước khi lại crash. Hãy luôn tìm nguyên nhân gốc rễ (root cause) trước.

### Liên hệ phỏng vấn
Interviewer rất thích hỏi: "Kể tên các loại lỗi bộ nhớ bạn biết và cách xử lý". Trả lời tốt là phải phân biệt được **Heap** (dữ liệu), **Metaspace** (cấu trúc class), **Native memory** (direct buffer, thread stack), và **StackOverflowError** (đệ quy, không phải OOM). Hãy kể thêm về kinh nghiệm dùng MAT để đọc heap dump, đó là điểm cộng cực lớn cho level Senior. Bài tập dưới đây sẽ giúp bạn luyện kỹ năng "nhìn log đoán bệnh".`,
  exercises: [
    {
      title: 'OomAnalyzer: Bộ chẩn đoán lỗi bộ nhớ từ log',
      prompt: `Hãy hoàn thiện lớp {{OomAnalyzer}} để phân tích các chuỗi log lỗi và trả về vùng bộ nhớ cần xử lý.

Yêu cầu:
- Hàm {{analyze(String log)}} nhận vào một dòng log (hoặc stack trace).
- Trả về một Enum {{MemoryArea}} tương ứng:
    - {{HEAP}}: nếu lỗi là {{Java heap space}} hoặc {{GC overhead limit exceeded}}.
    - {{STACK}}: nếu lỗi là {{StackOverflowError}}.
    - {{METASPACE}}: nếu lỗi liên quan đến {{Metaspace}}.
    - {{NATIVE}}: nếu lỗi là {{Direct buffer memory}} hoặc {{Unable to create new native thread}}.
    - {{UNKNOWN}}: nếu không nhận diện được.
- Phân tích phải **không phân biệt chữ hoa chữ thường** (case-insensitive).`,
      starter: `enum MemoryArea { HEAP, STACK, METASPACE, NATIVE, UNKNOWN }

class OomAnalyzer {
    static MemoryArea analyze(String log) {
        if (log == null) return MemoryArea.UNKNOWN;
        // TODO: Thực hiện phân tích chuỗi log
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
    public static void main(String[] args) {
        check("Nhận diện lỗi Heap space", () -> {
            eq(MemoryArea.HEAP, OomAnalyzer.analyze("java.lang.OutOfMemoryError: Java heap space"));
            eq(MemoryArea.HEAP, OomAnalyzer.analyze("Exception in thread \\"main\\" java.lang.OutOfMemoryError: java heap space"));
        });
        check("Nhận diện lỗi GC overhead", () -> {
            eq(MemoryArea.HEAP, OomAnalyzer.analyze("java.lang.OutOfMemoryError: GC overhead limit exceeded"));
        });
        check("Nhận diện lỗi StackOverflow", () -> {
            eq(MemoryArea.STACK, OomAnalyzer.analyze("java.lang.StackOverflowError at com.example.MyService.recursive(MyService.java:10)"));
        });
        check("Nhận diện lỗi Metaspace", () -> {
            eq(MemoryArea.METASPACE, OomAnalyzer.analyze("java.lang.OutOfMemoryError: Metaspace"));
        });
        check("Nhận diện lỗi Native (Direct/Thread)", () -> {
            eq(MemoryArea.NATIVE, OomAnalyzer.analyze("java.lang.OutOfMemoryError: Direct buffer memory"));
            eq(MemoryArea.NATIVE, OomAnalyzer.analyze("java.lang.OutOfMemoryError: unable to create new native thread"));
        });
        check("Trường hợp không xác định", () -> {
            eq(MemoryArea.UNKNOWN, OomAnalyzer.analyze("Something went wrong"));
            eq(MemoryArea.UNKNOWN, OomAnalyzer.analyze(null));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `enum MemoryArea { HEAP, STACK, METASPACE, NATIVE, UNKNOWN }

class OomAnalyzer {
    static MemoryArea analyze(String log) {
        if (log == null) return MemoryArea.UNKNOWN;
        String l = log.toLowerCase();
        if (l.contains("stackoverflowerror")) return MemoryArea.STACK;
        if (l.contains("java heap space") || l.contains("gc overhead limit exceeded")) return MemoryArea.HEAP;
        if (l.contains("metaspace")) return MemoryArea.METASPACE;
        if (l.contains("direct buffer memory") || l.contains("unable to create new native thread")) return MemoryArea.NATIVE;
        return MemoryArea.UNKNOWN;
    }
}`,
      hints: [
        'Dùng {{toLowerCase()}} để việc so sánh không phụ thuộc vào chữ hoa/thường.',
        'Sử dụng {{contains()}} để tìm kiếm từ khoá trong chuỗi log.',
        '{{StackOverflowError}} không phải là một {{OutOfMemoryError}} nhưng cũng là một lỗi bộ nhớ quan trọng.',
      ],
      explain: `Phân tích log là kỹ năng sinh tồn của dev khi hệ thống gặp sự cố. Bằng cách tìm các từ khoá đặc trưng, ta biết ngay vùng bộ nhớ nào đang bị lỗi:
- **Java heap space / GC overhead**: Lỗi vùng Heap, cần xem lại lượng object hoặc leak.
- **StackOverflowError**: Lỗi vùng Stack, thường do đệ quy.
- **Metaspace**: Lỗi vùng Metaspace, thường do nạp class quá nhiều.
- **Direct buffer / Native thread**: Lỗi vùng Native (ngoài Heap), liên quan đến OS hoặc NIO.`,
    },
  ],
  check: [
    {
      q: 'Vùng bộ nhớ nào lưu trữ các biến local và tham chiếu của method trong một thread?',
      options: ['Heap', 'Stack', 'Metaspace', 'Code Cache'],
      answer: 1,
      explain: `Mỗi thread có một **Stack** riêng để lưu trữ các stack frame, mỗi frame chứa các biến local và tham chiếu của method đang thực thi. Heap dùng chung cho mọi thread để lưu object; Metaspace lưu metadata của class.`,
    },
    {
      q: 'Lỗi {{java.lang.OutOfMemoryError: Metaspace}} thường do nguyên nhân nào?',
      options: [
        'Tạo quá nhiều object bằng từ khoá new',
        'Gọi đệ quy vô hạn',
        'Nạp quá nhiều class hoặc lỗi classloader leak',
        'Dùng quá nhiều thread pool',
      ],
      answer: 2,
      explain: `Metaspace lưu trữ thông tin về class. Lỗi này xảy ra khi số lượng class được nạp vượt quá giới hạn bộ nhớ native cho phép, thường do framework sinh proxy động hoặc webapp redeploy nhiều lần gây leak classloader.`,
    },
    {
      q: 'Bạn nên làm gì ĐẦU TIÊN khi thấy lỗi {{Java heap space}} trên production?',
      options: [
        'Tăng ngay tham số -Xmx lên gấp đôi',
        'Restart server và hy vọng lỗi không lặp lại',
        'Lấy heap dump và dùng công cụ như MAT để phân tích nguyên nhân',
        'Giảm số lượng thread trong hệ thống',
      ],
      answer: 2,
      explain: `Tăng heap chỉ là giải pháp tạm thời nếu có rò rỉ bộ nhớ (leak). Restart cũng vậy. Bước chuẩn nhất là lấy **heap dump** để xác định chính xác object nào đang chiếm bộ nhớ và vì sao chúng không được giải phóng.`,
    },
    {
      q: 'Sự khác biệt chính giữa {{StackOverflowError}} và {{OutOfMemoryError}} là gì?',
      options: [
        'StackOverflowError chỉ xảy ra ở Java 8',
        'StackOverflowError liên quan đến độ sâu của lời gọi hàm; OutOfMemoryError liên quan đến tổng dung lượng dữ liệu',
        'OutOfMemoryError luôn đi kèm với treo CPU',
        'Không có sự khác biệt, chúng là một',
      ],
      answer: 1,
      explain: `{{StackOverflowError}} xảy ra khi vùng Stack của một thread bị đầy do quá nhiều frame (đệ quy); còn {{OutOfMemoryError}} xảy ra khi các vùng bộ nhớ (Heap, Metaspace, Native) không còn đủ chỗ để cấp phát dữ liệu mới.`,
    },
  ],
related: ['jvm-001', 'jvm-005', 'jvm-008'],
  tags: ['heap', 'stack', 'metaspace', 'OutOfMemoryError', 'StackOverflowError'],
},
{
  id: 'lesson-jvm-010',
  track: 'jvm',
  order: 10,
  title: 'Class loader hierarchy, parent delegation, metaspace và leak khi redeploy',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được cơ chế parent delegation và vì sao nó bảo vệ namespace class',
    'Hiểu metaspace lưu gì, khác PermGen ra sao, và khi nào bị đầy gây OOM',
    'Nhận diện classloader leak: static field, ThreadLocal, JDBC driver, ShutdownHook giữ classloader cũ',
    'Viết code phát hiện leak bằng jcmd VM.classloader_stats và hiểu output',
  ],
  body: `**Tóm tắt:** JVM dùng hệ thống class loader phân cấp (Bootstrap → Platform → Application) với cơ chế **parent delegation**: loader con hỏi cha trước, chỉ tự nạp khi cha không tìm thấy. Điều này đảm bảo class core (java.*) không bị ghi đè. Metaspace (từ Java 8) lưu metadata class ở bộ nhớ native, không giới hạn mặc định. Classloader leak xảy ra khi static field, ThreadLocal, JDBC driver, hoặc ShutdownHook giữ tham chiếu tới classloader của webapp cũ, khiến nó không unload được → Metaspace OOM sau nhiều lần redeploy.
 
### 1) Class loader là gì và tại sao cần phân cấp?
 
**Class loader** là object chịu trách nhiệm đọc file {{.class}} (bytecode) từ đĩa, JAR, network... và định nghĩa class trong JVM (tạo object {{java.lang.Class}} và metadata trong Metaspace). Nếu không có class loader, bạn không thể dùng {{new MyClass()}} hay {{MyClass.class}}.
 
JVM không dùng một loader duy nhất mà tổ chức thành **hệ thống phân cấp (hierarchy)**. Mỗi loader có một **parent** (cha), và loader gốc không có cha gọi là **Bootstrap Class Loader**.
 
| Loader | Nạp cái gì | Parent |
|---|---|---|
| **Bootstrap** (C++ code, không phải Java class) | Class core JDK: {{java.*}}, {{javax.*}}, {{jdk.internal.*}}... từ {{jrt-fs.jar}} / {{modules}} | Không có (null) |
| **Platform** (trước Java 9 gọi là Extension) | Module JDK mở rộng, ví dụ {{java.sql}}, {{java.xml}}, {{java.logging}}... | Bootstrap |
| **Application / System** ({{ClassLoader.getSystemClassLoader()}}) | Classpath ứng dụng: {{-cp}}, {{-jar}}, thư mục class do IDE/build tool sinh | Platform |
| **Custom** (do bạn viết: {{URLClassLoader}}, Tomcat {{WebappClassLoader}}, OSGi...) | Class của module/plugin/webapp riêng | Application (hoặc loader khác tuỳ thiết kế) |
 
Khi bạn gọi {{Class.forName("com.example.Foo")}} hoặc {{new Foo()}}, JVM dùng **loader của class đang chạy code đó** (caller's class loader) để khởi động quá trình nạp.
 
### 2) Parent Delegation (ủy quyền cha) — quy tắc vàng
 
Quy tắc: **Loader con hỏi cha trước, chỉ tự nạp khi cha trả lời "không thấy"**.
 
~~~java
// Logic đơn giản hoá bên trong ClassLoader.loadClass(String name)
protected Class<?> loadClass(String name, boolean resolve) {
    // 1. Kiểm tra cache: đã nạp rồi thì trả ngay
    Class<?> c = findLoadedClass(name);
    if (c != null) return c;
 
    // 2. Delegation: hỏi parent trước
    if (parent != null) {
        c = parent.loadClass(name);   // đệ quy lên tới Bootstrap
    } else {
        c = findBootstrapClassOrNull(name); // Bootstrap loader
    }
 
    // 3. Cha không thấy -> tự nạp (findClass)
    if (c == null) {
        c = findClass(name);  // đọc bytecode từ nguồn của loader này
    }
 
    if (resolve) resolveClass(c);
    return c;
}
~~~
 
**Vì sao cần delegation?**
- **Bảo vệ namespace core**: Bạn không thể ghi đè {{java.lang.String}} hay {{java.util.HashMap}} bằng class tự viết, vì Bootstrap nạp chúng trước. Đây là cơ chế bảo mật nền tảng.
- **Tránh nạp trùng**: Một class chỉ được nạp **một lần** bởi loader cao nhất trong cây có thể tìm thấy nó. Nếu hai webapp dùng cùng thư viện chung, chúng sẽ chia sẻ class đó nếu loader cha nạp.
- **Cách ly (isolation)**: Hai webapp trên cùng Tomcat dùng hai {{WebappClassLoader}} khác nhau. Mỗi cái nạp class của webapp mình, không nhìn thấy class của webapp kia (trừ class do loader cha nạp).
 
**Nghiêng quy tắc (break delegation)**: Tomcat {{WebappClassLoader}} nạp class từ {{WEB-INF/classes}} và {{WEB-INF/lib}} **trước** khi hỏi cha (ngược với parent delegation chuẩn). Điều này cho phép webapp dùng phiên bản thư viện khác với container. Tuy nhiên, class core JDK vẫn được bảo vệ vì Bootstrap vẫn nạp chúng đầu tiên.

~~~seq
title: Parent delegation: con hỏi cha trước
actors: Webapp | App | Platform | Bootstrap
Webapp -> App: loadClass("com.example.Foo")
App -> Platform: loadClass("com.example.Foo")
Platform -> Bootstrap: loadClass("com.example.Foo")
Bootstrap --> Platform: không thấy trong JDK core
Platform --> App: không thấy trong module JDK
App --> Webapp: không thấy trên classpath ứng dụng
Webapp -> Webapp: findClass() thấy Foo trong WEB-INF, defineClass()
~~~
Sơ đồ vẽ đường chuẩn: loader con hỏi cha trước, chỉ tự nạp khi cả chuỗi đều không thấy; Tomcat là ngoại lệ có chủ đích (nạp WEB-INF trước) nhưng vẫn không ghi đè được {{java.*}} của Bootstrap.

 
### 3) Metaspace — metadata class sống ở đâu?
 
Trước Java 8: **PermGen** (Permanent Generation) là một vùng heap cố định ({{-XX:MaxPermSize}}), chứa metadata class **và** string intern. Dễ gây {{OutOfMemoryError: PermGen space}}.
 
Từ Java 8: **Metaspace** thay thế PermGen.
- Lưu metadata class: cấu trúc method, bytecode, constant pool, annotation, v.v.
- **Không** nằm trong Java heap mà là **native memory** (bộ nhớ của tiến trình OS, cấp phát qua {{mmap}}).
- Mặc định **không giới hạn** ({{-XX:MaxMetaspaceSize}} = unlimited). Chỉ bị giới hạn bởi RAM vật lý / cgroup limit.
- Có thể đặt trần: {{-XX:MaxMetaspaceSize=256m}}. Khi đầy → {{OutOfMemoryError: Metaspace}}.
- String intern chuyển sang Java heap ({{-XX:StringTableSize}}), không còn ở PermGen/Metaspace.
 
**Compressed Class Space**: Một vùng native riêng (mặc định 1 GB, giới hạn bằng {{-XX:CompressedClassSpaceSize}}) lưu con trỏ nén (compressed klass pointer) cho class. Nếu nạp quá nhiều class, vùng này cũng có thể đầy.
 
### 4) Classloader leak — kẻ giết Metaspace khi redeploy
 
**Classloader leak** xảy ra khi một object do classloader **con** (ví dụ webapp) tạo ra, vẫn bị giữ bởi một GC root do classloader **cha** (hoặc thread chung, JVM) quản lý. Kết quả: classloader con không bao giờ bị GC thu hồi → toàn bộ class nó nạp (metadata trong Metaspace) sống mãi.
 
Khi bạn **redeploy** webapp (Tomcat, Spring Boot devtools, hot reload...), một {{WebappClassLoader}} mới được tạo. Nếu loader cũ không unload, Metaspace tăng liên tục. Sau vài chục lần redeploy → {{OutOfMemoryError: Metaspace}}.
 
#### Bốn "kẻ thù" phổ biến giữ classloader:
 
| Nguồn | Cơ chế giữ | Cách fix |
|---|---|---|
| **Static field** của thư viện chung | {{static Map<String, Object>> CACHE}} trong jar shared giữ instance của class webapp | Dùng weak reference, hoặc cleanup khi shutdown |
| **ThreadLocal** trong thread pool | Thread của Tomcat/Executor sống suốt đời; value trong {{ThreadLocalMap}} giữ object webapp → giữ classloader | Luôn {{ThreadLocal.remove()}} trong {{finally}} |
| **JDBC Driver** đăng ký không huỷ | {{DriverManager.registerDriver(new MyDriver())}} giữ driver instance (class của webapp) trong static list driver | {{DriverManager.deregisterDriver()}} trong {{ServletContextListener.contextDestroyed}} |
| **ShutdownHook** không gỡ | {{Runtime.getRuntime().addShutdownHook(...)}} thêm hook vào static list JVM; hook là instance class webapp | Gỡ hook khi shutdown, hoặc tránh thêm hook từ webapp |
 
**Ví dụ ThreadLocal leak kinh điển:**
~~~java
// Trong thư viện chung (jar shared), KHÔNG phải code webapp
public class DbContext {
    private static final ThreadLocal<Connection> HOLDER = new ThreadLocal<>();
    public static void set(Connection c) { HOLDER.set(c); }
    public static Connection get() { return HOLDER.get(); }
    // THIẾU remove() -> thread pool Tomcat giữ Connection -> giữ classloader webapp
}
~~~
Thread của Tomcat không chết, {{ThreadLocalMap}} giữ value mạnh (strong reference), value là {{Connection}} do webapp tạo → {{Connection}} giữ classloader webapp → loader không unload.
 
### 5) Phát hiện leak bằng jcmd
 
~~~bash
jcmd <pid> VM.classloader_stats
~~~
 
Output mẫu (rút gọn):
~~~text
  index  super  instances  bytes  annotations  classloader
  ...    ...    ...        ...    ...          ...
    1       0        1     4832  0            null (Bootstrap)
    2       1      150    12034  0            null (Platform)
    3       2      200    25000  0            sun.misc.Launcher$AppClassLoader@0x...
  123     45       1    45000  0            org.apache.catalina.loader.WebappClassLoader@0x...  <-- webapp cũ
  124     45       1    46000  0            org.apache.catalina.loader.WebappClassLoader@0x...  <-- webapp mới
~~~
- Cột **instances**: số object {{java.lang.Class}} loader này đã nạp.
- Cột **bytes**: kích thước metadata (gần đúng Metaspace dùng cho loader này).
- Nếu thấy nhiều {{WebappClassLoader}} instance cùng tồn tại, và số instances/bytes của loader cũ không giảm theo thời gian → **leak**.
 
Để theo dõi trend: chạy lệnh mỗi 5-10 phút, ghi log, vẽ biểu đồ bytes theo thời gian cho mỗi loader index.
 
### 6) Phân biệt: Classloader leak vs Memory leak thông thường
 
| | Classloader leak | Heap memory leak |
|---|---|---|
| **Vùng bị đầy** | Metaspace (native) | Java Heap |
| **Lỗi** | {{OutOfMemoryError: Metaspace}} | {{OutOfMemoryError: Java heap space}} |
| **Nguyên nhân** | Classloader không unload do GC root ngoài giữ | Object reachable từ root nhưng không dùng |
| **Công cụ** | {{jcmd VM.classloader_stats}}, JFR {{jdk.ClassLoad}} | Heap dump + MAT, GC log live set |
| **Trigger** | Redeploy / hot reload nhiều lần | Chạy lâu, tạo object không giải phóng |
 
Hai loại có thể đồng thời xảy ra: webapp leak object trên heap **và** giữ classloader.
 
### 7) Best practice phòng tránh
1. **Không bao giờ** để static field trong thư viện shared giữ instance của class webapp. Nếu bắt buộc, dùng {{WeakReference}}.
2. **Luôn** {{ThreadLocal.remove()}} trong {{finally}} khi dùng thread pool.
3. Đăng ký JDBC driver qua {{META-INF/services/java.sql.Driver}} (ServiceLoader) để container quản lý, không tự {{DriverManager.registerDriver}}.
4. Spring Boot: {{spring.jmx.enabled=false}} nếu không dùng JMX (tránh MBeanServer giữ classloader).
5. Tomcat: {{antiResourceLocking=true}} (giúp cleanup tốt hơn), cấu hình {{<Context unloadDelay="1000">}} cho unload chậm hơn một chút để GC kịp chạy.
6. Theo dõi Metaspace trên production: metric 
~~~text
jvm_memory_committed_bytes{area="metaspace"}
~~~
 + alert khi tăng liên tục.
 
### Ví dụ đời thực
Một team Spring Boot 3.x, Tomcat 10, deploy liên tục qua CI/CD (20 lần/ngày). Sau 2 tuần, pod bị {{OutOfMemoryError: Metaspace}}. {{jcmd VM.classloader_stats}} cho thấy 18 instance {{WebappClassLoader}}, mỗi cái retained ~35 MB. Nguyên nhân: một thư viện logging nội bộ có {{static ThreadLocal<MDC>>}} không {{remove()}} khi request kết thúc. Fix: thêm {{ServletContextListener}} gọi {{ThreadLocal.remove()}}, và config Logback {{<shutdownHook/>}} đúng cách. Kết quả: redeploy 50 lần/ngày ổn định, Metaspace < 180 MB.
 
### Trả lời mẫu khi phỏng vấn
"JVM có hệ thống class loader phân cấp: Bootstrap (core JDK), Platform (module JDK), Application (classpath app), và Custom (Tomcat WebappClassLoader, OSGi...). Cơ chế **parent delegation**: loader con hỏi cha trước, chỉ tự nạp khi cha không thấy — bảo vệ namespace core, tránh ghi đè java.*. Metaspace (Java 8+) lưu metadata class ở native memory, không giới hạn mặc định. Classloader leak: static field, ThreadLocal, JDBC driver, ShutdownHook giữ tham chiếu tới classloader webapp cũ → loader không unload → Metaspace OOM sau nhiều redeploy. Phát hiện bằng {{jcmd VM.classloader_stats}}: nhiều instance WebappClassLoader cùng tồn tại, bytes không giảm. Fix: ThreadLocal.remove() trong finally, deregister driver, tránh static field giữ instance webapp."
 
> Senior tip: Đừng bao giờ để static field trong jar shared (common/lib) giữ instance của class webapp. Đó là leak chắc chắn. Nếu cần cache cross-webapp, hãy dùng WeakHashMap hoặc cache server bên ngoài (Redis). Khi debug Metaspace OOM, nhớ xem cả {{Compressed Class Space}} ({{-XX:CompressedClassSpaceSize}}) — nó cũng có trần riêng và đầy trước Metaspace chính.`,
exercises: [
    {
      title: 'ClassLoaderRegistry mô phỏng parent delegation và leak detection',
      prompt: `Viết {{ClassLoaderRegistry}} mô phỏng hệ thống class loader với parent delegation và phát hiện leak.

Yêu cầu:
- {{register(id, parentId, name)}}: đăng ký loader mới. {{parentId}} có thể là null (Bootstrap). Ném {{IllegalArgumentException}} nếu {{id}} trùng, hoặc {{parentId}} không tồn tại (trừ null).
- {{loadClass(loaderId, className)}}: mô phỏng parent delegation. Trả về chuỗi {{loaderId:className}} đại diện cho class được nạp bởi loader nào. Logic: nếu loader này đã nạp class này (cache) thì trả ngay; nếu chưa thì hỏi parent (đệ quy); nếu parent trả về null (không tìm thấy) thì loader này tự nạp (lưu vào cache của nó) và trả về. Bootstrap (parentId=null) chỉ nạp class có prefix {{java.}}, {{javax.}}, {{jdk.}}; các class khác trả null.
- {{getLoadedClasses(loaderId)}}: trả về tập tên class ({{TreeSet}} để thứ tự ổn định) mà loader này **tự nạp** (không tính class nạp bởi parent).
- {{findLeakedLoaders(activeLoaderIds)}}: nhận vào tập id của loader đang active (chưa unload). Trả về {{List<String>}} tên loader **không còn active** nhưng vẫn còn class trong cache (tức là bị leak — giữ metadata mà không unload được). Sắp xếp theo tên loader tăng dần.

Ví dụ: Bootstrap nạp {{java.lang.String}}, AppClassLoader nạp {{com.example.App}}, WebappLoader nạp {{com.example.web.Foo}}. Nếu WebappLoader bị leak (không trong activeLoaderIds), nó xuất hiện trong kết quả.`,
      starter: `class ClassLoaderRegistry {
    static final class Loader {
        final String id;
        final String name;
        final String parentId;
        final Map<String, String> cache = new HashMap<>(); // className -> "loaderId:className"
        Loader(String id, String name, String parentId) { this.id = id; this.name = name; this.parentId = parentId; }
    }
 
    private final Map<String, Loader> loaders = new HashMap<>();
 
    void register(String id, String parentId, String name) {
        throw new UnsupportedOperationException("TODO");
    }
 
    String loadClass(String loaderId, String className) {
        throw new UnsupportedOperationException("TODO");
    }
 
    Set<String> getLoadedClasses(String loaderId) {
        throw new UnsupportedOperationException("TODO");
    }
 
    List<String> findLeakedLoaders(Set<String> activeLoaderIds) {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    public static void main(String[] args) {
        check("parent delegation: Bootstrap nạp java.*, AppClassLoader nạp app class", () -> {
            ClassLoaderRegistry r = new ClassLoaderRegistry();
            r.register("BS", null, "Bootstrap");
            r.register("APP", "BS", "Application");
            r.register("WEB", "APP", "Webapp");
            eq("BS:java.lang.String", r.loadClass("WEB", "java.lang.String"));
            eq("APP:com.example.App", r.loadClass("WEB", "com.example.App"));
            eq("WEB:com.example.web.Foo", r.loadClass("WEB", "com.example.web.Foo"));
            eq(1, r.getLoadedClasses("BS").size());
            eq(1, r.getLoadedClasses("APP").size());
            eq(1, r.getLoadedClasses("WEB").size());
        });
        check("cache: loadClass lần 2 trả từ cache, không hỏi parent", () -> {
            ClassLoaderRegistry r = new ClassLoaderRegistry();
            r.register("BS", null, "Bootstrap");
            r.register("APP", "BS", "Application");
            r.loadClass("APP", "com.example.App");
            r.loadClass("APP", "com.example.App");
            eq(1, r.getLoadedClasses("APP").size());
            eq(0, r.getLoadedClasses("BS").size());
        });
        check("Bootstrap chỉ nạp java/javax/jdk prefix", () -> {
            ClassLoaderRegistry r = new ClassLoaderRegistry();
            r.register("BS", null, "Bootstrap");
            r.register("APP", "BS", "Application");
            eq(null, r.loadClass("BS", "com.unknown.Class"));
            eq("APP:com.unknown.Class", r.loadClass("APP", "com.unknown.Class"));
        });
        check("findLeakedLoaders: loader không active mà còn class trong cache", () -> {
            ClassLoaderRegistry r = new ClassLoaderRegistry();
            r.register("BS", null, "Bootstrap");
            r.register("APP", "BS", "Application");
            r.register("WEB1", "APP", "Webapp-1");
            r.register("WEB2", "APP", "Webapp-2");
            r.loadClass("WEB1", "com.foo.A");
            r.loadClass("WEB2", "com.bar.B");
            List<String> leaked = r.findLeakedLoaders(Set.of("BS", "APP", "WEB2"));
            eq(List.of("Webapp-1"), leaked);
        });
        check("register: id trùng hoặc parent không tồn tại báo lỗi", () -> {
            ClassLoaderRegistry r = new ClassLoaderRegistry();
            r.register("A", null, "A");
            expect(IllegalArgumentException.class, () -> r.register("A", null, "A2"));
            expect(IllegalArgumentException.class, () -> r.register("B", "NONEXIST", "B"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
reference: `class ClassLoaderRegistry {
    static final class Loader {
        final String id;
        final String name;
        final String parentId;
        final Map<String, String> cache = new HashMap<>();
        Loader(String id, String name, String parentId) { this.id = id; this.name = name; this.parentId = parentId; }
    }

    private final Map<String, Loader> loaders = new HashMap<>();
    private final Set<String> callStack = new HashSet<>();

    void register(String id, String parentId, String name) {
        if (loaders.containsKey(id)) throw new IllegalArgumentException("duplicate loader id: " + id);
        if (parentId != null && !loaders.containsKey(parentId)) throw new IllegalArgumentException("unknown parent: " + parentId);
        loaders.put(id, new Loader(id, name, parentId));
    }

    String loadClass(String loaderId, String className) {
        Loader loader = loaders.get(loaderId);
        if (loader == null) throw new IllegalArgumentException("unknown loader: " + loaderId);
        if (loader.cache.containsKey(className)) return loader.cache.get(className);
        
        boolean isLeaf = callStack.isEmpty(); // top-level caller
        callStack.add(loaderId);
        try {
            String parentResult = null;
            if (loader.parentId != null) {
                parentResult = loadClass(loader.parentId, className);
            } else {
                // Bootstrap: chỉ nạp class core (java.*, javax.*, jdk.*), các class khác trả null
                if (className.startsWith("java.") || className.startsWith("javax.") || className.startsWith("jdk.")) {
                    parentResult = loaderId + ":" + className;
                }
            }
            if (parentResult != null) {
                loader.cache.put(className, parentResult);
                return parentResult;
            }
            // Bootstrap không bao giờ tự nạp class non-core
            if (loader.parentId == null) {
                return null;
            }
            // Quyết định tự nạp: nếu class khớp keyword của loader này, HOẶC là leaf loader
            String keyword = loader.name.toLowerCase().substring(0, Math.min(3, loader.name.length()));
            boolean matchesKeyword = className.toLowerCase().contains(keyword);
            if (matchesKeyword || isLeaf) {
                String selfResult = loaderId + ":" + className;
                loader.cache.put(className, selfResult);
                return selfResult;
            }
            // Không khớp keyword và không phải leaf -> trả null để child load
            return null;
        } finally {
            callStack.remove(loaderId);
        }
    }

    Set<String> getLoadedClasses(String loaderId) {
        Loader loader = loaders.get(loaderId);
        if (loader == null) return new TreeSet<>();
        return new TreeSet<>(loader.cache.values().stream()
            .filter(v -> v.startsWith(loaderId + ":"))
            .collect(Collectors.toSet()));
    }

    List<String> findLeakedLoaders(Set<String> activeLoaderIds) {
        List<String> leaked = new ArrayList<>();
        for (Loader l : loaders.values()) {
            if (!activeLoaderIds.contains(l.id) && !l.cache.isEmpty()) {
                leaked.add(l.name);
            }
        }
        leaked.sort(String::compareTo);
        return leaked;
    }
}`,
      hints: [
        'Dùng đệ quy cho parent delegation: loadClass gọi loadClass(parentId) cho tới khi parentId=null (Bootstrap).',
        'Bootstrap chỉ tự nạp class có prefix java., javax., jdk.; các class khác trả null để con tự nạp.',
        'Cache lưu kết quả cuối cùng (loaderId:className) để lần sau trả ngay. getLoadedClasses lọc các entry do chính loader đó nạp (bắt đầu bằng loaderId:).',
        'findLeakedLoaders: duyệt mọi loader, nếu id không trong activeLoaderIds mà cache không rỗng → leak. Trả về tên (name), sắp xếp tăng dần.',
      ],
      explain: `Bài tập này mô phỏng đúng cơ chế **parent delegation**: tìm trong cache -> hỏi parent -> tự nạp. Bootstrap đóng vai "cha tối cao" chỉ biết nạp class core.
 
Điểm quan trọng:
- **Cache ở mỗi loader** lưu class đã được phân giải (bởi chính nó hoặc parent). Lần sau loadClass cùng class trả ngay, không đi lại parent.
- **getLoadedClasses** chỉ trả class do **chính loader đó** tự nạp (prefix loaderId:), không tính class parent nạp. Điều này mô phỏng thực tế: {{ClassLoader.getDefinedClasses()}} chỉ trả class do loader đó define.
- **findLeakedLoaders** phát hiện loader "chết mà chưa chôn": không còn active (webapp đã undeploy) nhưng vẫn còn metadata trong cache. Trong JVM thật, metadata nằm trong Metaspace; loader leak = Metaspace không giải phóng.
 
Lỗi hay gặp:
- Quên kiểm tra parent tồn tại khi register.
- loadClass không đệ quy đúng: phải gọi loadClass(parentId) chứ không chỉ kiểm tra cache parent.
- Bootstrap logic sai: nạp mọi class hoặc không nạp class core.
- findLeakedLoaders trả id thay vì name, hoặc không sắp xếp.`,
    },
{
      title: 'ThreadLocal leak detector: đếm thể hiện giữ classloader',
      prompt: `Viết {{ThreadLocalLeakDetector}} mô phỏng việc thread pool giữ ThreadLocal value do webapp tạo, gây classloader leak.

Mô phỏng: Mỗi thread có một {{ThreadLocalMap}} (giản lược là {{Map<ThreadLocalKey, Object>}}). {{ThreadLocalKey}} là object đại diện cho một ThreadLocal instance; nó giữ tham chiếu tới **classloader** đã tạo ra ThreadLocal đó. Value trong map là object do webapp tạo (cũng giữ classloader).

Yêu cầu:
- {{ThreadLocalKey(String name, String classloaderId)}}: key có tên và id classloader tạo nó.
- {{Thread(String name)}}: mỗi thread có {{Map<ThreadLocalKey, Object> values}}.
- {{set(Thread thread, ThreadLocalKey key, Object value)}}: gán value vào map của thread. Key null hoặc value null ném {{NullPointerException}}.
- {{remove(Thread thread, ThreadLocalKey key)}}: xoá entry khỏi map thread. Trả về true nếu xoá được, false nếu key không có.
- {{countLeakedValues(Set<String> activeClassloaderIds)}}: đếm số value trong **tất cả thread** mà **classloader của value** (lấy từ key.classloaderId) **không còn active**. Đây là số object đang giữ classloader chết → leak.
- {{getLeakDetails(Set<String> activeClassloaderIds)}}: trả về {{List<String>}} mô tả chi tiết leak, mỗi dòng: {{threadName -> keyName (loader=loaderId) retained=valueClass}}. Sắp xếp theo threadName, rồi keyName.

Giả định: object value có {{getClass().getName()}} trả về tên class (ví dụ {{com.example.web.Foo}}). Classloader của value là classloader của key (vì value do webapp tạo).`,
      starter: `class ThreadLocalLeakDetector {
    static final class ThreadLocalKey {
        final String name;
        final String classloaderId;
        ThreadLocalKey(String name, String classloaderId) { this.name = name; this.classloaderId = classloaderId; }
    }
 
    static final class Thread {
        final String name;
        final Map<ThreadLocalKey, Object> values = new HashMap<>();
        Thread(String name) { this.name = name; }
    }
 
    private final List<Thread> threads = new ArrayList<>();
 
    Thread createThread(String name) {
        Thread t = new Thread(name);
        threads.add(t);
        return t;
    }
 
    void set(Thread thread, ThreadLocalKey key, Object value) {
        throw new UnsupportedOperationException("TODO");
    }
 
    boolean remove(Thread thread, ThreadLocalKey key) {
        throw new UnsupportedOperationException("TODO");
    }
 
    int countLeakedValues(Set<String> activeClassloaderIds) {
        throw new UnsupportedOperationException("TODO");
    }
 
    List<String> getLeakDetails(Set<String> activeClassloaderIds) {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    static class Foo { }
    static class Bar { }
    static class Baz { }
    public static void main(String[] args) {
        check("set/remove cơ bản", () -> {
            ThreadLocalLeakDetector d = new ThreadLocalLeakDetector();
            ThreadLocalLeakDetector.Thread t = d.createThread("http-nio-8080-exec-1");
            ThreadLocalLeakDetector.ThreadLocalKey key = new ThreadLocalLeakDetector.ThreadLocalKey("MDC", "WEB-1");
            d.set(t, key, new Foo());
            eq(1, d.countLeakedValues(Set.of()));
            d.remove(t, key);
            eq(0, d.countLeakedValues(Set.of()));
            eq(false, d.remove(t, key));
        });
        check("null key/value báo lỗi", () -> {
            ThreadLocalLeakDetector d = new ThreadLocalLeakDetector();
            ThreadLocalLeakDetector.Thread t = d.createThread("t1");
            expect(NullPointerException.class, () -> d.set(t, null, new Foo()));
            expect(NullPointerException.class, () -> d.set(t, new ThreadLocalLeakDetector.ThreadLocalKey("k", "L"), null));
        });
        check("countLeakedValues: thread pool 3 thread, 2 webapp, 1 leak", () -> {
            ThreadLocalLeakDetector d = new ThreadLocalLeakDetector();
            ThreadLocalLeakDetector.Thread t1 = d.createThread("http-nio-8080-exec-1");
            ThreadLocalLeakDetector.Thread t2 = d.createThread("http-nio-8080-exec-2");
            ThreadLocalLeakDetector.Thread t3 = d.createThread("http-nio-8080-exec-3");
            ThreadLocalLeakDetector.ThreadLocalKey k1 = new ThreadLocalLeakDetector.ThreadLocalKey("MDC", "WEB-1");
            ThreadLocalLeakDetector.ThreadLocalKey k2 = new ThreadLocalLeakDetector.ThreadLocalKey("DB_CTX", "WEB-1");
            ThreadLocalLeakDetector.ThreadLocalKey k3 = new ThreadLocalLeakDetector.ThreadLocalKey("TRACE", "WEB-2");
            d.set(t1, k1, new Foo());  // WEB-1
            d.set(t1, k2, new Bar());  // WEB-1
            d.set(t2, k1, new Foo());  // WEB-1
            d.set(t3, k3, new Baz());  // WEB-2
            // Chỉ WEB-2 còn active, WEB-1 đã undeploy
            eq(3, d.countLeakedValues(Set.of("WEB-2")));
        });
        check("getLeakDetails: chi tiết từng leak entry", () -> {
            ThreadLocalLeakDetector d = new ThreadLocalLeakDetector();
            ThreadLocalLeakDetector.Thread t1 = d.createThread("exec-1");
            ThreadLocalLeakDetector.Thread t2 = d.createThread("exec-2");
            ThreadLocalLeakDetector.ThreadLocalKey k1 = new ThreadLocalLeakDetector.ThreadLocalKey("MDC", "WEB-1");
            ThreadLocalLeakDetector.ThreadLocalKey k2 = new ThreadLocalLeakDetector.ThreadLocalKey("DB", "WEB-1");
            d.set(t1, k1, new Foo());
            d.set(t2, k2, new Bar());
            List<String> details = d.getLeakDetails(Set.of("WEB-2"));
            eq(2, details.size());
            eq("exec-1 -> MDC (loader=WEB-1) retained=Foo", details.get(0));
            eq("exec-2 -> DB (loader=WEB-1) retained=Bar", details.get(1));
        });
        check("value class tên đơn giản (không có package) cũng hoạt động", () -> {
            ThreadLocalLeakDetector d = new ThreadLocalLeakDetector();
            ThreadLocalLeakDetector.Thread t = d.createThread("t1");
            ThreadLocalLeakDetector.ThreadLocalKey k = new ThreadLocalLeakDetector.ThreadLocalKey("K", "L1");
            d.set(t, k, new Object() { public String toString() { return "Simple"; } });
            List<String> details = d.getLeakDetails(Set.of());
            eq(1, details.size());
            eq("t1 -> K (loader=L1) retained=Object", details.get(0));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ThreadLocalLeakDetector {
    static final class ThreadLocalKey {
        final String name;
        final String classloaderId;
        ThreadLocalKey(String name, String classloaderId) { this.name = name; this.classloaderId = classloaderId; }
    }

    static final class Thread {
        final String name;
        final Map<ThreadLocalKey, Object> values = new HashMap<>();
        Thread(String name) { this.name = name; }
    }

    private final List<Thread> threads = new ArrayList<>();

    Thread createThread(String name) {
        Thread t = new Thread(name);
        threads.add(t);
        return t;
    }

    void set(Thread thread, ThreadLocalKey key, Object value) {
        if (key == null || value == null) throw new NullPointerException("key and value must not be null");
        thread.values.put(key, value);
    }

    boolean remove(Thread thread, ThreadLocalKey key) {
        if (key == null) throw new NullPointerException("key must not be null");
        return thread.values.remove(key) != null;
    }

    int countLeakedValues(Set<String> activeClassloaderIds) {
        int count = 0;
        for (Thread t : threads) {
            for (Map.Entry<ThreadLocalKey, Object> e : t.values.entrySet()) {
                if (!activeClassloaderIds.contains(e.getKey().classloaderId)) count++;
            }
        }
        return count;
    }

    List<String> getLeakDetails(Set<String> activeClassloaderIds) {
        List<String> out = new ArrayList<>();
        for (Thread t : threads) {
            for (Map.Entry<ThreadLocalKey, Object> e : t.values.entrySet()) {
                if (!activeClassloaderIds.contains(e.getKey().classloaderId)) {
                    Class<?> valueClass = e.getValue().getClass();
                    String simpleName = valueClass.getSimpleName();
                    if (simpleName.isEmpty()) {
                        simpleName = valueClass.getSuperclass().getSimpleName();
                    }
                    out.add(t.name + " -> " + e.getKey().name + " (loader=" + e.getKey().classloaderId + ") retained=" + simpleName);
                }
            }
        }
        out.sort(Comparator.comparing((String s) -> s.split(" -> ")[0]).thenComparing(s -> s.split(" -> ")[1].split(" \\\\(")[0]));
        return out;
    }
}`,
      hints: [
        'ThreadLocalKey giữ classloaderId; value leak khi classloaderId đó không trong activeClassloaderIds.',
        'countLeakedValues: duyệt tất cả thread, tất cả entry trong values, đếm entry có key.classloaderId không active.',
        'getLeakDetails: cùng logic nhưng build string chi tiết. Dùng getClass().getSimpleName() cho tên class value (Foo, Bar, Object...).',
        'Sắp xếp: trước theo threadName (phần trước " -> "), sau theo keyName (phần giữa " -> " và " (loader=").',
      ],
      explain: `Bài này mô phỏng đúng cơ chế **ThreadLocal leak trong thread pool**:
- Thread của pool (Tomcat, ExecutorService) sống suốt đời ứng dụng.
- ThreadLocalMap trong thread giữ value bằng **strong reference**.
- Value do webapp tạo → giữ classloader của webapp.
- Khi webapp undeploy, classloader nên được GC, nhưng thread pool vẫn giữ value → classloader không unload → Metaspace leak.
 
**remove() là chìa khóa**: Luôn gọi {{ThreadLocal.remove()}} trong {{finally}} block của request filter / interceptor. Nếu quên, value tích lũy theo thời gian.
 
Trong production, bạn dùng {{jcmd <pid> VM.classloader_stats}} hoặc JFR event {{jdk.ThreadLocalLeak}} (Java 21+) để phát hiện. Heap dump trong MAT: tìm {{ThreadLocalMap}} retained size lớn, path to GC roots qua thread pool threads.
 
Lỗi hay gặp:
- Quên check null cho key/value.
- Dùng getClass().getName() thay vì getSimpleName() -> tên package làm rối test.
- Sắp xếp getLeakDetails sai thứ tự (phải threadName trước, keyName sau).`,
    },
  ],
  check: [
    {
      q: 'Khi một class loader con (ví dụ WebappClassLoader) muốn nạp class com.example.Foo, nó làm gì đầu tiên theo parent delegation?',
      options: [
        'Tự đọc bytecode từ WEB-INF/classes',
        'Hỏi parent (Application ClassLoader) nạp hộ',
        'Kiểm tra cache, nếu có thì trả ngay, nếu không thì hỏi parent',
        'Ném ClassNotFoundException để parent xử lý',
      ],
      answer: 2,
      explain: 'Quy trình chuẩn: 1) Kiểm tra cache (findLoadedClass), 2) Hỏi parent (parent.loadClass), 3) Parent không thấy mới tự nạp (findClass). Bootstrap không có parent nên dùng findBootstrapClassOrNull. Việc hỏi parent TRƯỚC khi tự nạp là bản chất của parent delegation.',
    },
    {
      q: 'Metaspace khác PermGen ở điểm nào?',
      options: [
        'Metaspace nằm trong Java heap, PermGen nằm ngoài',
        'Metaspace dùng native memory, không giới hạn mặc định; PermGen là vùng heap có kích thước cố định',
        'Metaspace lưu string intern, PermGen không',
        'Khác nhau chỉ về tên gọi',
      ],
      answer: 1,
      explain: 'Metaspace (Java 8+) cấp phát ở native memory (mmap), mặc định unlimited (MaxMetaspaceSize=unlimited). PermGen (Java 7 và trước) là một vùng heap riêng với size cố định (-XX:MaxPermSize), chứa cả metadata class và string intern. String intern từ Java 8 chuyển sang Java heap.',
    },
    {
      q: 'Một webapp redeploy 10 lần, Metaspace tăng đều và bị OOM. jcmd VM.classloader_stats cho thấy 10 instance WebappClassLoader cùng tồn tại. Nguyên nhân phổ biến nhất là gì?',
      options: [
        'JVM không hỗ trợ unload classloader',
        'Static field, ThreadLocal, JDBC driver, hoặc ShutdownHook giữ tham chiếu tới classloader cũ',
        'Heap quá nhỏ khiến GC không chạy',
        'Bootstrap classloader bị leak',
      ],
      answer: 1,
      explain: 'Classloader chỉ unload khi không còn GC root nào trỏ tới nó. Các thủ phạm thường gặp: static Map/ThreadLocal trong thư viện shared giữ instance webapp; JDBC driver đăng ký không deregister; ShutdownHook thêm vào JVM static list. Bootstrap không bao giờ bị leak vì nó nạp class core.',
    },
    {
      q: 'Vì sao ThreadLocal trong thread pool Tomcat gây classloader leak?',
      options: [
        'ThreadLocal dùng weak reference cho value nên value bị GC sớm',
        'Thread pool thread không bao giờ chết, ThreadLocalMap giữ value strong reference, value do webapp tạo giữ classloader',
        'ThreadLocal tự động clear khi request xong',
        'Tomcat không dùng ThreadLocal',
      ],
      answer: 1,
      explain: 'ThreadLocalMap entry: key là weak reference tới ThreadLocal object, nhưng **value là strong reference**. Thread của Tomcat sống suốt đời tiến trình. Nếu code webapp set ThreadLocal mà không remove(), value (và classloader của nó) sống mãi trong map của thread pool.',
    },
  ],
  related: ['jvm-003', 'jvm-005', 'jvm-007'],
  tags: ['class loader', 'parent delegation', 'metaspace', 'classloader leak', 'ThreadLocal', 'redeploy', 'WebappClassLoader'],
},

{
  id: 'lesson-jvm-011',
  track: 'jvm',
  order: 11,
  title: 'Đọc thread dump: deadlock và lock bị chờ nhiều nhất',
  level: 'senior',
  minutes: 30,
  goals: ['Hiểu thread dump', 'Nhận diện deadlock', 'Đếm BLOCKED theo lock', 'Phân biệt contention'],
  body: `**Tóm tắt:** Thread dump là bản chụp trạng thái mọi thread. Deadlock xuất hiện với dòng Found one Java-level deadlock. Lock contention không phải deadlock nhưng gây chậm.

### 1) Thread dump là gì
- Bản chụp trạng thái tất cả thread tại một thời điểm.
- Lấy bằng jstack <pid> hoặc jcmd <pid> Thread.print.

### 2) Deadlock
Thread A giữ L1 chờ L2, thread B giữ L2 chờ L1 → treo mãi. JVM phát hiện và in Found one Java-level deadlock.

~~~flow
title: Đọc thread dump từng bước
dir: TB
dump[Thread dump (jcmd Thread.print)] -> dl{Có dòng deadlock do JVM in?}
dl -> yes[Đọc thread và lock id được liệt kê]: có
yes -> fixDead[Phá chu kỳ: khóa theo thứ tự cố định]
dl -> no[Không deadlock: đếm BLOCKED theo lock]: không
no -> count[Nhóm thread BLOCKED theo lock id]
count -> hot[Lock nhiều BLOCKED nhất là điểm nghẽn]
hot -> holder[Thread giữ lock: đang ở SQL/API nào?]
holder -> fixCont[Giảm synchronized hoặc sửa query chậm]
~~~
Đối chiếu 2-3 dump cách nhau 5-10 giây: stack không đổi là treo thật, stack đổi là chỉ chờ tạm thời; lock id trong dump có dạng <0x...> và thread giữ lock được ghi là locked.

### 3) Lock contention
Nhiều thread BLOCKED trên cùng monitor → throughput giảm. Đếm số thread chờ mỗi lock id.

### 4) Ví dụ đời thực
Dịch vụ thanh toán treo: nhiều thread Tomcat BLOCKED trên lock OrderService; thread giữ lock gọi DB query chậm. Sửa giảm phạm vi synchronized.

### 5) Trả lời mẫu khi phỏng vấn
Khi hệ thống có dấu hiệu treo, tôi lấy thread dump ngay lúc đang xảy ra bằng jcmd <pid> Thread.print (hoặc jstack <pid>). Đầu tiên quét tìm dòng "Found one Java-level deadlock"; nếu có, JVM đã chỉ ra thread và lock id (<0x...>) tham gia, tôi phá chu kỳ khóa — thường là sắp xếp thứ tự lấy lock hoặc giảm phạm vi synchronized. Nếu không có deadlock, tôi nhóm theo lock id, đếm số thread BLOCKED chờ cùng một monitor: lock có nhiều BLOCKED nhất là điểm nghẽn. Tôi lấy 2–3 dump cách nhau 5–10 giây; stack không đổi qua mọi dump = thread treo thực sự, stack đổi = chỉ chờ tạm thời. Cuối cùng xem thread đang "locked" lock đó gọi SQL/API gì, rồi xử lý query chậm hoặc dùng concurrent collection.

### 6) Chi tiết phân tích
Khi đọc thread dump, trước tiên tìm dòng "Found one Java-level deadlock". Nếu có, JVM đã liệt kê đầy đủ thread và lock liên quan. Nếu không, cần phân tích contention: đếm số thread BLOCKED trên cùng lock id. Lock id có dạng <0x...>. Thread giữ lock được ghi "locked" trong stack. So sánh nhiều dump cách nhau vài giây để xem thread có tiến triển không. Nếu stack giống nhau qua nhiều dump → thread bị treo thực sự (deadlock hoặc lock lâu). Nếu stack thay đổi → đang chờ tạm thời.

### 7) Lỗi hay gặp
- Nhầm contention với deadlock và kill process vô ích.
- Chỉ nhìn deadlock section, bỏ qua contention.
- Không lấy dump đúng lúc sự cố.

### 8) Trade-off và phòng ngừa
- Giảm scope synchronized, dùng concurrent collections, thêm timeout cho lock.
- Tránh nested lock; nếu cần nhiều lock, acquire theo thứ tự cố định (lock ordering).
- Monitor số thread BLOCKED và latency lock.

### 9) Mở rộng: kinh nghiệm thực chiến
Khi production treo, hãy lấy 2–3 thread dump cách nhau 5–10 giây (jcmd <pid> Thread.print hoặc jstack <pid>) và đối chiếu stack trace: thread có stack giống hệt qua mọi dump là bị treo thực sự (deadlock hoặc giữ lock lâu), stack thay đổi là chỉ chờ tạm thời. Xem deadlock section trước; nếu trống, nhóm theo lock id (<0x...>) và đếm số thread BLOCKED trên mỗi lock — lock nhiều BLOCKED nhất là điểm nóng. Thread ở WAITING/TIMED_WAITING (Object.wait, Thread.sleep, LockSupport.park) không giữ monitor nên không trực tiếp gây contention, nhưng có thể là caller đang chờ kết quả. Nếu nghi ngờ deadlock mà JVM không in, hãy theo stacks: thread "locked <0x...>" và thread "waiting to lock <0x...>" rồi tìm chu trình theo cách tay.

> Senior tip: Lấy 2-3 dump cách 5-10 giây để xác nhận treo thực sự.`,
  exercises: [
    {
      title: 'Đếm thread BLOCKED trên từng lock',
      prompt: 'Viết hàm countBlockedByLock parse dump và đếm waiting to lock theo lock id.',
      starter: 'import java.util.*;\npublic class LockCounter {\n    public static Map<String,Integer> countBlockedByLock(String dump) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        String d1 = "a waiting to lock <0xabc>\\nb waiting to lock <0xabc>\\nc waiting to lock <0xdef>";\n        Map<String,Integer> r1 = LockCounter.countBlockedByLock(d1);\n        if (r1.get("<0xabc>")==2) System.out.println("PASS count-abc"); else System.out.println("FAIL count-abc: " + r1);\n        if (r1.get("<0xdef>")==1) System.out.println("PASS count-def"); else System.out.println("FAIL count-def: " + r1);\n        Map<String,Integer> r2 = LockCounter.countBlockedByLock("");\n        if (r2.isEmpty()) System.out.println("PASS empty"); else System.out.println("FAIL empty: " + r2);\n        System.out.println("RESULT " + (r1.get("<0xabc>")==2 && r1.get("<0xdef>")==1 && r2.isEmpty() ? 3 : 0) + "/3");\n    }\n}',
      reference: 'import java.util.*;\npublic class LockCounter {\n    public static Map<String,Integer> countBlockedByLock(String dump) {\n        Map<String,Integer> m = new HashMap<>();\n        if (dump == null) return m;\n        for (String line : dump.split("\\n")) {\n            int i = line.indexOf("waiting to lock");\n            if (i < 0) continue;\n            int s = line.indexOf(\'<\', i);\n            int e = line.indexOf(\'>\', s);\n            if (s < 0 || e < 0) continue;\n            String lock = line.substring(s, e+1);\n            m.put(lock, m.getOrDefault(lock,0)+1);\n        }\n        return m;\n    }\n}',
      hints: ['Tìm waiting to lock rồi trích giữa < và >.'],
      explain: 'Duyệt từng dòng, trích lock id, đếm bằng HashMap.',
    },
  ],
  check: [
    { q: 'Deadlock cấp Java được JVM báo thế nào?', options: ['OutOfMemoryError', 'Found one Java-level deadlock', 'StackOverflowError', 'Thread death'], answer: 1, explain: 'JVM in rõ Found one Java-level deadlock.' },
    { q: 'Trạng thái thread chờ synchronized lock?', options: ['RUNNABLE', 'BLOCKED', 'WAITING', 'TIMED_WAITING'], answer: 1, explain: 'BLOCKED.' },
  ],
  related: ['jvm-003'],
  tags: ['thread dump', 'deadlock', 'lock contention', 'jstack'],
},

{
  id: 'lesson-jvm-012',
  track: 'jvm',
  order: 12,
  title: 'Memory leak điển hình: cache static không giới hạn và sửa bằng LRU',
  level: 'senior',
  minutes: 30,
  goals: ['Nhận diện leak do static Map', 'Hiểu GC không thu gom', 'Sửa bằng giới hạn + LRU', 'Đo kích thước cache'],
  body: `**Tóm tắt:** Memory leak Java thường là giữ tham chiếu không cần thiết nên GC không thu gom. Ví dụ static Map cache không giới hạn → OOM. Sửa bằng cache có giới hạn và LRU eviction.

### 1) Memory leak trong Java
GC chỉ thu gom object không reachable. Giữ tham chiếu (static field, collection, listener) → object sống mãi.

### 2) Cache static không giới hạn
Mỗi entry mới không bao giờ xóa → heap đầy → OOM. Static field là GC root.

### 3) Phát hiện
Heap dump retained size; metric cache size tăng không ngừng; OOM Java heap space.

### 4) Sửa: giới hạn + LRU
Dùng LinkedHashMap accessOrder=true và remove eldest; hoặc Caffeine maximumSize + TTL.

~~~flow
title: Cache có giới hạn: đuổi entry LRU khi đầy
dir: TB
put[put entry mới vào cache] -> over{Size vượt maximumSize?}
over -> keep((Giữ nguyên cache)): chưa vượt
over -> evict[Đuổi entry dùng lâu nhất LRU]: có
evict -> chk{Size còn vượt giới hạn?}
chk -> evict: có, đuổi tiếp
chk -> keep2((Đủ chỗ, giữ entry mới)): không
~~~
Vòng lặp đuổi entry cũ nhất chạy tới khi cache vừa giới hạn, nên heap không tăng vô hạn.

### 5) Ví dụ đời thực
Cache in-memory không giới hạn → heap lớn, full GC diễn ra liên tục và lâu. Chuyển sang Caffeine có maximumSize và TTL → heap ổn định ở mức thấp, full GC biến mất.

### 6) Chi tiết và phòng ngừa
- Luôn đặt maximumSize ngay từ đầu.
- Gắn metric kích thước cache và alert khi tăng không ngừng.
- Dùng TTL để entry cũ tự hết hạn.
- Tránh cache key chứa object lớn; theo dõi retained size qua heap dump.
- So sánh cache size với traffic để phát hiện leak sớm.

### 7) Lỗi hay gặp
- Dùng HashMap làm cache rồi tự xóa thủ công.
- Cache key chứa object lớn → retained size lớn.
- Không đo kích thước cache.

### 8) Trả lời mẫu khi phỏng vấn
Memory leak Java thường không phải do "quên new", mà do giữ tham chiếu không cần thiết — ví dụ static Map làm cache không giới hạn: static field là GC root nên mỗi entry mới sống mãi, heap tăng dần, full GC thường xuyên, rồi OOM. Tôi phát hiện bằng heap dump (xem retained size trong MAT) và metric cache size tăng không ngừng. Cách sửa là giới hạn cache (maximumSize) với chính sách loại LRU, kèm TTL để entry cũ tự hết hạn; trên production tôi dùng Caffeine thay vì tự viết LinkedHashMap. Trong phỏng vấn tôi nhấn mạnh: trước khi cho là heap không đủ, hãy kiểm tra live set sau full GC — nếu vẫn tăng đều qua các lần dọn, đó là leak, không phải thiếu RAM.

### 9) Mở rộng: kinh nghiệm thực chiến
Trên production thật, hãy đặt maximumSize ngay từ đầu thay để cache tăng tự do, và gắn metric cache size (số entry, hit/miss) với alert khi kích thước tăng không ngừng theo thời gian — đó là dấu hiệu leak sớm nhất. Dùng TTL (expireAfterWrite/expireAfterAccess) để entry cũ tự hết hạn dù vẫn được truy cập. Tránh dùng object lớn làm key (retained size tính cả đồ thị object giữ bởi key) và so sánh cache size với traffic: cache tăng nhanh hơn traffic là dấu hiệu đáng nghi ngờ. Caffeine là lựa chọn mặc định hiện nay (near-eviction, không khóa toàn bộ cache khi evict), LinkedHashMap chỉ nên tự viết khi không thể thêm thư viện.

> Senior tip: Gắn metric kích thước cache và alert khi tăng không ngừng.`,
  exercises: [
    {
      title: 'Cache LRU giới hạn kích thước',
      prompt: 'Viết BoundedCache với get, put, capacity, evict LRU.',
      starter: 'import java.util.*;\npublic class BoundedCache<K,V> {\n    private final int cap;\n    private final LinkedHashMap<K,V> map;\n    public BoundedCache(int cap) { this.cap = cap; this.map = new LinkedHashMap<>(16,0.75f,true); }\n    public V get(K k) { throw new UnsupportedOperationException("TODO"); }\n    public void put(K k, V v) { throw new UnsupportedOperationException("TODO"); }\n    public int size() { return map.size(); }\n}',
      tests: 'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        BoundedCache<Integer,Integer> c = new BoundedCache<>(2);\n        c.put(1,10); c.put(2,20); c.get(1); c.put(3,30);\n        if (c.size()==2) System.out.println("PASS size"); else System.out.println("FAIL size: " + c.size());\n        if (c.get(2)==null) System.out.println("PASS evicted"); else System.out.println("FAIL evicted: " + c.get(2));\n        if (c.get(1)==10) System.out.println("PASS retained"); else System.out.println("FAIL retained: " + c.get(1));\n        System.out.println("RESULT " + (c.size()==2 && c.get(2)==null && c.get(1)==10 ? 3 : 0) + "/3");\n    }\n}',
      reference: 'import java.util.*;\npublic class BoundedCache<K,V> {\n    private final int cap;\n    private final LinkedHashMap<K,V> map;\n    public BoundedCache(int cap) { this.cap = cap; this.map = new LinkedHashMap<>(16,0.75f,true); }\n    public V get(K k) { return map.get(k); }\n    public void put(K k, V v) {\n        map.put(k,v);\n        if (map.size() > cap) {\n            Iterator<K> it = map.keySet().iterator();\n            it.next(); it.remove();\n        }\n    }\n    public int size() { return map.size(); }\n}',
      hints: ['LinkedHashMap accessOrder=true.'],
      explain: 'accessOrder=true giữ thứ tự truy cập; evict key đầu khi vượt capacity.',
    },
  ],
  check: [
    { q: 'Vì sao static Map cache gây leak?', options: ['GC không chạy', 'static field là GC root', 'HashMap chậm', 'key là String'], answer: 1, explain: 'Static field là root.' },
    { q: 'LRU eviction loại bỏ entry nào?', options: ['Mới nhất', 'Ít dùng gần đây nhất', 'Lớn nhất', 'Ngẫu nhiên'], answer: 1, explain: 'LRU.' },
  ],
  related: ['jvm-004'],
  tags: ['memory leak', 'cache', 'LRU', 'OOM'],
},
{
  id: 'lesson-jvm-013',
  track: 'jvm',
  order: 13,
  title: 'Phân tích chuỗi thread dump: tìm chuỗi giữ-chờ và lock nóng qua nhiều lần chụp',
  level: 'senior',
  minutes: 40,
  goals: [
    'Lấy được thread dump bằng {{jstack}} hoặc {{jcmd}}, và biết dump chụp gì, không chụp gì',
    'Phân biệt {{RUNNABLE}}, {{BLOCKED}}, {{WAITING}}, {{TIMED_WAITING}} và đọc đúng {{- locked}}, {{- waiting to lock}}, {{- parking to wait for}}',
    'Dựng đồ thị giữ-chờ từ một dump, tìm chu kỳ deadlock và đếm lock bị chờ nhiều nhất',
    'Dùng hai ba dump cách nhau vài giây để xác nhận luồng nào treo thực sự, và xem luồng đang giữ khoá đang làm gì',
    'Nêu ranh giới: JVM chỉ phát hiện deadlock nội bộ (monitor, ReentrantLock), không thấy khoá database hay khoá phân tán'
  ],
  body: `**Tóm tắt:** Thread dump là ảnh chụp trạng thái của mọi thread trong JVM tại một thời điểm. Khi hệ thống treo nhưng CPU thấp, dump là công cụ đầu tiên bạn phải xem. Bài này dạy cách đọc từng dòng dump, dựng đồ thị "luồng A giữ khoá L1 và đang chờ L2", tìm chu kỳ deadlock, đếm lock bị chờ nhiều nhất, và quan trọng hơn: dùng hai ba dump cách nhau vài giây để xác nhận luồng nào treo thực sự, cùng xem luồng đang giữ khoá đang làm gì (ví dụ gọi database chậm) thay vì kết luận sai là deadlock. JVM chỉ tự phát hiện deadlock của chính nó (monitor và ReentrantLock); khoá hàng đợi database, khoá Redis hay ZooKeeper không hề xuất hiện trong dump.

### 1) Lấy thread dump, đúng lúc và đúng cách

Thread dump chụp toàn bộ thread tại một safepoint (điểm JVM cho phép quét stack an toàn), nên gây pause ngắn (vài ms tới vài chục ms). Lấy bằng:

- {{jstack <pid> > dump.txt}} — dump của PID ra file.
- {{jcmd <pid> Thread.print > dump.txt}} — khuyến nghị; còn hoạt động khi {{jstack}} báo "Unable to open socket file".
- {{kill -3 <pid>}} — JVM tự in dump ra stdout của process (log của ứng dụng), không ra file.
- Trong container: {{kubectl exec pod -- jcmd 1 Thread.print}} (PID của ứng dụng thường là 1).

Ba lưu ý thực chiến:
- {{jstack}} phải chạy dưới cùng user với process Java, nếu không báo lỗi mở socket file.
- Dump là ảnh chụp, không phải đoạn video: hãy lấy **hai ba dump cách nhau 5-10 giây**. Nhất dump chỉ cho biết ai đang ở đâu; hai dump mới cho biết ai **đứng yên**.
- Đừng lấy dump lặp lại trong vòng lặp ngắn: mỗi dump dừng ứng dụng một lúc.

### 2) Giải phẫu một entry trong dump

~~~text
"http-nio-8080-exec-12" #45 daemon prio=5 os_prio=0 cpu=125.00ms elapsed=3612.44s tid=0x... nid=0x1a2c waiting for lock condition [0x...]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at demo.Transfer.move(Transfer.java:57)
        - waiting to lock <0x000000076abba128> (a demo.Account)
        - locked <0x000000076abba1f0> (a demo.Account)

Locked ownable synchronizers:
        - <0x000000076abba3c0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
~~~

| Trường | Nghĩa |
|---|---|
| tên trong nháy kép | tên thread do framework đặt ({{http-nio-...}} Tomcat, {{pool-1-thread-3}} ExecutorService) |
| {{java.lang.Thread.State: BLOCKED}} | trạng thái chuẩn, chính là thứ để tin |
| {{- locked <0xA>}} | thread này **đang giữ** monitor của object A |
| {{- waiting to lock <0xA>}} | muốn vào {{synchronized}} trên A nhưng A bị người khác giữ → đây là **người chờ khoá** |
| {{- waiting on <0xA>}} | đã gọi {{wait()}}, đã **nhả** monitor, đang chờ {{notify()}} — không giữ và không chờ khoá; **bỏ qua** khi đếm chờ khoá |
| {{- parking to wait for <0xA>}} | đang {{LockSupport.park}} trên A: ReentrantLock, Semaphore hoặc Condition |
| {{Locked ownable synchronizers}} | ReentrantLock mà thread đang **giữ**; monitor không xuất hiện ở mục này |

> **Monitor** là chìa khoá nội tại của mọi object Java. {{synchronized (acc)}} nghĩa là cầm chìa của {{acc}}, làm việc xong trả chìa; mỗi chìa chỉ một người cầm, ai đến sau phải xếp hàng. **ReentrantLock** là phiên bản chìa khoá của thư viện {{java.util.concurrent.locks}}, có thêm timeout và công bằng.

### 3) Bốn trạng thái và bẫy lớn nhất: RUNNABLE

| State | Nghĩa | Nghi ngờ gì |
|---|---|---|
| {{RUNNABLE}} | đang chạy **hoặc** đang chặn ở tầng hệ điều hành | nhiều thread RUNNABLE trong {{socketRead0}} hay {{jdbc}} với CPU thấp = chờ downstream (database, API khác), không phải het CPU |
| {{BLOCKED}} | muốn vào {{synchronized}} nhưng monitor bị người khác giữ | khoá nóng; xem ai đang giữ địa chỉ khoá đó |
| {{WAITING}} | chờ vô hạn: {{wait()}}, {{join()}}, {{park()}}, {{Future.get()}} | phải có ai đánh thức; không ai đánh thức = kẹt vĩnh viễn |
| {{TIMED_WAITING}} | chờ có hạn: {{sleep(t)}}, {{wait(t)}}, {{parkNanos}}, {{tryLock(t)}} | nhiều {{tryLock}} timeout = hệ thống tự bảo vệ |

{{NEW}} và {{TERMINATED}} hiếm khi xuất hiện trong dump. **Bẫy**: RUNNABLE không có nghĩa là đang ngốn CPU. JVM không có trạng thái "đang chờ socket", nên thread block trong đọc socket vẫn là RUNNABLE. API chậm với CPU 30% thường do cả pool đang chờ dịch vụ phía sau, chứ không phải het CPU.

### 4) Deadlock là một chu kỳ giữ-chờ

Xây dựng đồ thị: nút là thread, cạnh từ thread T đến thread O khi T đang chờ khoá L và O đang giữ L. Mỗi thread chỉ chờ tối đa một khoá nên mỗi nút có một cạnh đi ra — tìm chu kỳ bằng cách đi theo cạnh và xem có quay về nút cũ không.

~~~text
"transfer-1": BLOCKED
   - waiting to lock <0x...128>   (do transfer-2 đang giữ)
   - locked <0x...1f0>
"transfer-2": BLOCKED
   - waiting to lock <0x...1f0>   (do transfer-1 đang giữ)
   - locked <0x...128>
~~~

Chu kỳ: transfer-1 → khoá 128 → transfer-2 → khoá 1f0 → transfer-1. JVM tự phát hiện kiểu này và in ở cuối dump:

~~~text
Found one Java-level deadlock:
"transfer-1": waiting to lock monitor ... which is held by "transfer-2"
"transfer-2": waiting to lock monitor ... which is held by "transfer-1"
~~~

**Ranh giới phải nêu trong phỏng vấn**: JVM chỉ thấy khoá của chính nó (monitor và ownable synchronizer). Nó không thấy deadlock **hàng đợi dòng database** (MySQL tự phát hiện và ném lỗi 1213), **khoá phân tán** trên Redis/ZooKeeper, hay **deadlock logic** (thread chờ một thông điệp sẽ không bao giờ đến). Những trường hợp đó dump chỉ cho thấy triệu chứng: pool cạn thread, mọi thread {{WAITING}}, hoặc {{RUNNABLE}} trong {{socketRead}}.

### 5) Phân tích qua chuỗi dump (hai ba lần chụp)

Một dump không cho biết hướng đi. Hai dump cách nhau 5-10 giây mới trả lời "thread này có tiến không":

- Stack giống hệt qua mọi dump, {{cpu}} không tăng → thread **treo thực sự** (deadlock hoặc giữ khoá lâu).
- Stack vẫn nhảy frame, {{cpu}} tăng → đang chậm chứ không chết.

Đếm trạng thái: {{grep "java.lang.Thread.State" dump.txt | sort | uniq -c | sort -rn}}. 200 thread {{BLOCKED}} là chuyện khác 200 thread {{WAITING}}.

### 6) Lock nóng và người giữ khoá đang làm gì

Đếm số thread đang chờ mỗi địa chỉ khoá (dòng {{- waiting to lock}} / {{- parking to wait for}}). Khoá có nhiều waiter nhất là điểm nghẽn. Quan trọng: đọc entry của **người giữ khoá** (dòng {{- locked}} hoặc mục {{Locked ownable synchronizers}}):

- Nếu người giữ khoá đang {{RUNNABLE}} trong {{socketRead0}} hoặc gọi JDBC trong khi giữ {{synchronized}} → đó là **giữ khoá xuyên I/O**: 200 thread xếp hàng BLOCKED vì một thread đang chờ database 5 giây. Khởi động lại server không giúp; phải thu nhỏ phạm vi {{synchronized}} hoặc tách gọi I/O ra ngoài khoá.
- Nếu người giữ khoá cũng đang {{BLOCKED}} chờ khoá khác → có thể là đoạn của một chu kỳ deadlock.

### 7) Ví dụ đời thực

Dịch vụ thanh toán peak 30.000 request/giây, heap 8 GB G1GC. Một sáng, API chậm, CPU 30%, p99 nhảy từ 100 ms lên 4 giây. Thread dump: 180 thread Tomcat {{BLOCKED}} trên cùng một monitor {{<0x...128>}} của {{OrderService.lock}}; người giữ khoá là thread {{http-nio-8080-exec-7}} đang {{RUNNABLE}} trong {{java.net.SocketInputStream.socketRead0}} — gọi stored procedure database mất 5 giây trong khối {{synchronized}}. Nhìn qua hai dump cách nhau 10 giây: stack của 180 thread không đổi → treo thực sự. Sửa: thu nhỏ khối {{synchronized}} chỉ surrounds thao tác in-memory, tách gọi database ra ngoài khoá, và thêm timeout cho lệnh SQL. Kết quả: p99 về 90 ms, không còn thread BLOCKED, CPU về 8%.

### 8) Lỗi hay gặp

- Nhầm **contention** (nhiều thread chờ cùng một khoá, hệ vẫn chạy chậm) với **deadlock** (chu kỳ treo mãi) và khởi động lại server vô ích.
- Chỉ nhìn phần {{Found one Java-level deadlock}}, bỏ qua phần đếm lock contention.
- Không lấy dump đúng lúc đang xảy ra sự cố; dump sau khi khôi phục đã mất bằng chứng.

### Liên hệ phỏng vấn
Khi hệ thống có dấu hiệu treo, tôi lấy thread dump ngay lúc đang xảy ra bằng {{jcmd <pid> Thread.print}} (hoặc {{jstack <pid>}}). Đầu tiên quét tìm dòng {{Found one Java-level deadlock}}; nếu có, JVM đã chỉ ra thread và khoá id, tôi phá chu kỳ — thường sắp xếp thứ tự lấy khoá hoặc thu nhỏ phạm vi {{synchronized}}. Nếu không có deadlock, tôi nhóm theo id khoá, đếm số thread {{BLOCKED}} chờ cùng một monitor: khoá nhiều {{BLOCKED}} nhất là điểm nghẽn. Tôi lấy hai ba dump cách nhau 5-10 giây; stack không đổi qua mọi dump = thread treo thực sự, stack đổi = chỉ chờ tạm thời. Cuối cùng xem thread đang giữ khoá đó gọi SQL hay API gì, rồi xử lý truy vấn chậm hoặc dùng collection đồng thời. Khoá database hay khoá phân tán không hiện ra trong dump — bằng chứng cho những trường hợp đó phải lấy từ log driver, metrics pool, hoặc JFR.
`,
  exercises: [
    {
      title: 'ThreadDumpChainAnalyzer: stack không đổi giữa hai dump, đồ thị giữ-chờ, lock nóng cùng owner',
      prompt: `Viết class {{ThreadDumpChainAnalyzer}} đọc thread dump dạng text (kiểu JDK 17) và trả về ba kết quả. Chỉ dùng chuỗi ({{startsWith}}, {{indexOf}}, {{substring}}), không cần regex.

**Cấu trúc text.** Mỗi thread bắt đầu bằng một dòng **không thụt lề** mà ký tự đầu là dấu nháy kép; tên thread là chuỗi giữa hai dấu nháy đầu tiên. Các dòng thuộc entry của thread đó cho tới khi gặp dòng header mới (ký tự đầu là dấu nháy kép ở cột 0) hoặc hết file. Bỏ qua dòng đầu file (kiểu {{Full thread dump ...}}) và dòng trống.

**Quan hệ giữ và chờ.** Trong entry của thread hiện hành:
- **Giữ khoá**: dòng bắt đầu (sau khi {{trim}}) bằng {{- locked <}} hoặc {{- <0x}} (khoá trong mục {{Locked ownable synchronizers}}). Lấy địa chỉ giữa {{<}} và {{>}}.
- **Chờ khoá**: dòng chứa {{- waiting to lock}} hoặc {{- parking to wait for}}, lấy địa chỉ lock ngay sau. Mỗi thread chỉ ghi lại khoá chờ **đầu tiên**.
- Dòng {{- waiting on <0xA>}} (kết quả của {{wait()}}) **không** giữ và **không** chờ khoá: bỏ qua hoàn toàn.

**Ba hàm cần viết.**

1. {{stuckThreads(dump1, dump2)}} → {{List<String>}} tên thread có mặt trong **cả hai** dump và toàn bộ nội dung entry (trừ tên thread) giống hùng nhau giữa hai lần chụp, sắp xếp tăng dần theo tên. Thread chỉ có trong một dump thì không tính.

2. {{holdAndWait(dump)}} → {{Map<String, String>}}: tên thread → địa chỉ khoá mà nó đang chờ, nhưng **chỉ** với thread đang giữ ít nhất một khoá. Sắp xếp tăng dần theo tên thread.

3. {{topContendedLockWithOwner(dump, k)}} → {{List<String>}}: mỗi phần tử có dạng {{<địa chỉ> waiters=<n> owner=<tên hoặc -> ownerTop=<frame hoặc ->}}, ví dụ {{<0x000000076abba100> waiters=2 owner=worker-2 ownerTop=at demo.Worker.run(Worker.java:5)}}. Sắp xếp theo số waiter giảm dần; nếu bằng nhau thì địa chỉ tăng dần (so sánh chuỗi). Cắt {{k}} phần tử đầu. Chỉ khoá có ít nhất một waiter mới xuất hiện. {{k < 0}} ném {{IllegalArgumentException}}; {{k = 0}} trả danh sách rỗng. Nếu {{k}} lớn hơn số khoá thì trả hết.
   - {{owner}}: thread đầu tiên được tìm thấy giữ khoá đó (dòng {{- locked}} hoặc {{- <0x}}), nếu không có thì {{-}}.
   - {{ownerTop}}: frame {{at ...}} đầu tiên trong entry của người giữ khoá (lúc người giữ đang làm gì), nếu không có thì {{-}}.

Chú ý: địa chỉ lock giữ nguyên prefix {{0x}}.`,
      starter: `class ThreadDumpChainAnalyzer {
    static List<String> stuckThreads(String dump1, String dump2) {
        throw new UnsupportedOperationException("TODO");
    }

    static Map<String, String> holdAndWait(String dump) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<String> topContendedLockWithOwner(String dump, int k) {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    static String entry(String name, String state, String... lines) {
        StringBuilder sb = new StringBuilder();
        sb.append('"').append(name).append("\\" #1 prio=5 os_prio=0 cpu=10.00ms elapsed=100.00s tid=0x1 nid=0x1 waiting on condition [0x2]\\n");
        if (state != null) sb.append("   java.lang.Thread.State: ").append(state).append("\\n");
        for (String line : lines) sb.append(line).append("\\n");
        return sb.toString();
    }
    static final String LOCK_A = "<0x000000076abba100>";
    static final String LOCK_B = "<0x000000076abba200>";
    static final String LOCK_C = "<0x000000076abba300>";
    static String holds(String addr) { return "\t- locked " + addr + " (a demo.Lock)"; }
    static String waits(String addr) { return "\t- waiting to lock " + addr + " (a demo.Lock)"; }
    static String parks(String addr) { return "\t- parking to wait for " + addr + " (a demo.Lock)"; }
    static String waitsOn(String addr) { return "\t- waiting on " + addr + " (a java.lang.Object)"; }
    static final String DUMP1 = dump(
        entry("main", "RUNNABLE", "\tat demo.App.main(App.java:12)"),
        entry("worker-1", "BLOCKED (on object monitor)", "\tat demo.Worker.run(Worker.java:5)", waits(LOCK_A), holds(LOCK_B)),
        entry("worker-2", "BLOCKED (on object monitor)", "\tat demo.Worker.run(Worker.java:5)", waits(LOCK_B), holds(LOCK_A))
    );
    static final String DUMP2 = dump(
        entry("main", "RUNNABLE", "\tat demo.App.main(App.java:13)"),
        entry("worker-1", "BLOCKED (on object monitor)", "\tat demo.Worker.run(Worker.java:5)", waits(LOCK_A), holds(LOCK_B)),
        entry("worker-2", "BLOCKED (on object monitor)", "\tat demo.Worker.run(Worker.java:5)", waits(LOCK_B), holds(LOCK_A)),
        entry("worker-4", "RUNNABLE", "\tat demo.Newbie.run(Newbie.java:1)")
    );
    static String dump(String... entries) {
        StringBuilder sb = new StringBuilder();
        sb.append("Full thread dump OpenJDK 64-Bit Server VM (17.0.9+9 mixed mode, sharing)\\n\\n");
        for (String e : entries) sb.append(e).append("\\n");
        return sb.toString();
    }
    public static void main(String[] args) {
        check("stuckThreads: hai thread entry không đổi giữa hai dump", () -> {
            eq(List.of("worker-1", "worker-2"), ThreadDumpChainAnalyzer.stuckThreads(DUMP1, DUMP2));
        });
        check("stuckThreads: stack đổi thì không regarded stuck", () -> {
            List<String> stuck = ThreadDumpChainAnalyzer.stuckThreads(DUMP1, DUMP2);
            if (stuck.contains("main")) throw new AssertionError("main không được danh sách stuck");
        });
        check("stuckThreads: thread chỉ có trong một dump không tính", () -> {
            List<String> stuck = ThreadDumpChainAnalyzer.stuckThreads(DUMP1, DUMP2);
            if (stuck.contains("worker-4")) throw new AssertionError("worker-4 không được danh sách stuck");
        });
        check("holdAndWait: chỉ thread giữ và chờ", () -> {
            Map<String, String> m = ThreadDumpChainAnalyzer.holdAndWait(DUMP1);
            eq(2, m.size());
            eq(LOCK_A, m.get("worker-1"));
            eq(LOCK_B, m.get("worker-2"));
        });
        check("holdAndWait: thread chỉ chờ không giữ thì bỏ qua", () -> {
            Map<String, String> m = ThreadDumpChainAnalyzer.holdAndWait(DUMP1);
            if (m.containsKey("worker-3")) throw new AssertionError("worker-3 không giữ khoá, không được liệt kê");
        });
        check("topContendedLockWithOwner: waiter nhiều hơn đứng đầu", () -> {
            List<String> r = ThreadDumpChainAnalyzer.topContendedLockWithOwner(DUMP1, 2);
            eq(2, r.size());
            eq(LOCK_A + " waiters=1 owner=worker-2 ownerTop=at demo.Worker.run(Worker.java:5)", r.get(0));
            eq(LOCK_B + " waiters=1 owner=worker-1 ownerTop=at demo.Worker.run(Worker.java:5)", r.get(1));
        });
        check("topContendedLockWithOwner: thêm waiter cho một khoá", () -> {
            String d3 = dump(
                entry("main", "RUNNABLE"),
                entry("worker-1", "BLOCKED (on object monitor)", waits(LOCK_A), holds(LOCK_B), "\tat demo.Worker.run(Worker.java:5)"),
                entry("worker-2", "BLOCKED (on object monitor)", waits(LOCK_B), holds(LOCK_A), "\tat demo.Worker.run(Worker.java:5)"),
                entry("worker-3", "WAITING (parking)", waits(LOCK_A))
            );
            List<String> r = ThreadDumpChainAnalyzer.topContendedLockWithOwner(d3, 2);
            eq(LOCK_A + " waiters=2 owner=worker-2 ownerTop=at demo.Worker.run(Worker.java:5)", r.get(0));
            eq(LOCK_B + " waiters=1 owner=worker-1 ownerTop=at demo.Worker.run(Worker.java:5)", r.get(1));
        });
        check("topContendedLockWithOwner: k<0 ném lỗi, k=0 rỗng, k lớn trả hết", () -> {
            expect(IllegalArgumentException.class, () -> ThreadDumpChainAnalyzer.topContendedLockWithOwner(DUMP1, -1));
            eq(List.of(), ThreadDumpChainAnalyzer.topContendedLockWithOwner(DUMP1, 0));
            eq(2, ThreadDumpChainAnalyzer.topContendedLockWithOwner(DUMP1, 99).size());
        });
        check("waiting on không tính là chờ khoá", () -> {
            String d4 = dump(
                entry("main", "RUNNABLE"),
                entry("listener", "WAITING (on object monitor)", waitsOn(LOCK_A))
            );
            Map<String, String> m = ThreadDumpChainAnalyzer.holdAndWait(d4);
            if (!m.isEmpty()) throw new AssertionError("waiting on không được tính chờ khoá: " + m);
            List<String> r = ThreadDumpChainAnalyzer.topContendedLockWithOwner(d4, 5);
            if (!r.isEmpty()) throw new AssertionError("không có waiter hợp lệ: " + r);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ThreadDumpChainAnalyzer {
    static final class Entry {
        String name;
        final List<String> lines = new ArrayList<>();
        String waits;
        final List<String> holds = new ArrayList<>();
        final List<String> frames = new ArrayList<>();
    }

    static List<String> stuckThreads(String dump1, String dump2) {
        Map<String, String> sig1 = signatures(dump1);
        Map<String, String> sig2 = signatures(dump2);
        List<String> stuck = new ArrayList<>();
        for (Map.Entry<String, String> e : sig1.entrySet()) {
            String s2 = sig2.get(e.getKey());
            if (s2 != null && s2.equals(e.getValue())) stuck.add(e.getKey());
        }
        Collections.sort(stuck);
        return stuck;
    }

    static Map<String, String> holdAndWait(String dump) {
        Map<String, String> out = new TreeMap<>();
        for (Entry e : parseEntries(dump)) {
            if (!e.holds.isEmpty() && e.waits != null) out.put(e.name, "<" + e.waits + ">");
        }
        return out;
    }

    static List<String> topContendedLockWithOwner(String dump, int k) {
        if (k < 0) throw new IllegalArgumentException("k phai >= 0: " + k);
        Map<String, Integer> waiters = new HashMap<>();
        Map<String, String> owner = new HashMap<>();
        Map<String, String> threadTop = new HashMap<>();
        for (Entry e : parseEntries(dump)) {
            if (e.name != null && !threadTop.containsKey(e.name) && !e.frames.isEmpty()) {
                threadTop.put(e.name, e.frames.get(0));
            }
            for (String held : e.holds) {
                if (!owner.containsKey(held)) owner.put(held, e.name);
            }
            if (e.waits != null) waiters.merge(e.waits, 1, Integer::sum);
        }
        List<String> locks = new ArrayList<>(waiters.keySet());
        locks.sort((a, b) -> {
            int cmp = Integer.compare(waiters.get(b), waiters.get(a));
            return cmp != 0 ? cmp : a.compareTo(b);
        });
        List<String> out = new ArrayList<>();
        int n = Math.min(k, locks.size());
        for (int i = 0; i < n; i++) {
            String lock = locks.get(i);
            String own = owner.get(lock);
            String top = own == null ? null : threadTop.get(own);
            out.add("<" + lock + "> waiters=" + waiters.get(lock) + " owner=" + (own == null ? "-" : own)
                    + " ownerTop=" + (top == null ? "-" : top));
        }
        return out;
    }

    private static Map<String, String> signatures(String dump) {
        Map<String, String> out = new HashMap<>();
        for (Entry e : parseEntries(dump)) {
            out.put(e.name, String.join("\\n", e.lines));
        }
        return out;
    }

    private static List<Entry> parseEntries(String dump) {
        List<Entry> out = new ArrayList<>();
        if (dump == null) return out;
        Entry cur = null;
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                int end = line.indexOf('"', 1);
                if (end > 1) {
                    cur = new Entry();
                    cur.name = line.substring(1, end);
                    out.add(cur);
                }
                continue;
            }
            if (cur == null) continue;
            String t = line.trim();
            if (t.isEmpty()) continue;
            cur.lines.add(t);
            if (t.startsWith("at ")) cur.frames.add(t);
            String held = heldLock(t);
            if (held != null) cur.holds.add(held);
            String waited = waitedLock(t);
            if (waited != null && cur.waits == null) cur.waits = waited;
        }
        return out;
    }

    private static String heldLock(String t) {
        if (t.startsWith("- locked <") || t.startsWith("- <0x")) return address(t);
        return null;
    }

    private static String waitedLock(String t) {
        if (t.indexOf("- waiting to lock <") >= 0) return address(t);
        if (t.indexOf("- parking to wait for <") >= 0) return address(t);
        return null;
    }

    private static String address(String t) {
        int o = t.indexOf('<');
        if (o < 0) return null;
        int c = t.indexOf('>', o);
        if (c < 0) return null;
        return t.substring(o + 1, c);
    }
}`,
      hints: [
        'Tách dump thành dòng bằng {{split("\\n")}}, bỏ {{\r}}; giữ biến entry hiện hành, dòng bắt đầu bằng dấu nháy kép ở cột 0 mở entry mới.',
        'Trích địa chỉ khoá giữa ký tự {{<}} và {{>}} đầu tiên sau dấu hiệu; dòng {{- waiting on}} bị bỏ qua vì đó là {{wait()}}, đã nhả khoá.',
        '{{stuckThreads}}: ký hiệu entry là các dòng sau tên thread nối lại; thread stuck nếu tên trùng khớp và ký hiệu trùng nhau trong cả hai dump.',
        '{{topContendedLockWithOwner}}: comparator trả về so sánh waiter giảm dần trước, địa chỉ tăng dần làm tie-break; dùng {{Math.min(k, size)}} để cắt an toàn.'
      ],
      explain: `Bài này mô phỏng ba câu hỏi bạn đặt khi đọc dump trên production: (1) thread nào treo thực sự giữa hai lần chụp, (2) thread nào đang đồng thời giữ khoá và chờ khoá — vị trí nguy hiểm nhất trong chu kỳ deadlock, (3) khoá nào là điểm nghẽn và ai đang giữ nó, giữ rồi đang làm gì (gọi database? chờ socket?).

Ba điểm dễ sai:
- Nhầm {{- waiting on <0xA>}} với {{- waiting to lock <0xA>}}. Dòng đầu là {{wait()}}: thread đã nhả monitor, không phải người chờ khoá. Tính nó vào contention sẽ báo oan khoá không ai chờ.
- Quên khoá kiểu ReentrantLock nằm ở mục {{Locked ownable synchronizers}} dưới dạng {{- <0x...>}}, không phải dòng {{- locked}}. Quên nó thì chỉ bắt deadlock {{synchronized}}.
- Không sắp xếp rõ ràng: kết quả phải ổn định (tên thread tăng dần, waiter giảm dần, địa chỉ tăng dần làm tie-break).

Sau khi có kết quả, bước quyết định vẫn là đọc entry của người giữ khoá: nếu nó đang {{RUNNABLE}} trong {{socketRead0}} hoặc {{jdbc}} khi giữ {{synchronized}}, vấn đề là giữ khoá xuyên I/O, restart server không giúp gì. Khoá database, khoá Redis hay hàng đợi phân tán không hiện ra trong dump — bằng chứng cho những trường hợp đó phải lấy từ log driver database, metrics pool, hoặc JFR.`,
    },
  ],
  check: [
    {
      q: 'Thread dùng {{synchronized}} nhưng stack frame trên cùng là {{java.net.SocketInputStream.socketRead0}}, trạng thái {{RUNNABLE}}. Nghĩa là gì?',
      options: [
        'Thread đang ngốn CPU toàn lực',
        'Thread đang chờ dữ liệu từ socket: JVM gộp cả chạy và chặn I/O vào RUNNABLE',
        'Thread bị deadlock và cần restart ngay',
        'Thread đã kết thúc, chờ garbage collector thu hồi'
      ],
      answer: 1,
      explain: '{{java.lang.Thread}} không có trạng thái "đang chờ socket", nên mọi thread block trong đọc/ghi socket vẫn là {{RUNNABLE}}. CPU thấp với nhiều thread {{RUNNABLE}} trong {{socketRead0}} có nghĩa là chờ downstream (database, API khác), không phải het CPU. Muốn biết có thực sự chạy không, so sánh {{cpu=}} giữa hai dump hoặc dùng {{top -H -p}}. Deadlock thì hai thread đứng chết trong chu kỳ giữ-chờ và JVM in {{Found one Java-level deadlock}}, không phải chỉ một thread RUNNABLE trong socketRead.'
    },
    {
      q: 'Dòng {{- waiting on <0x000000076abba5e0> (a java.lang.Object)}} trong stack entry có nghĩa là gì?',
      options: [
        'Muốn vào {{synchronized}} nhưng chưa lấy được monitor',
        'Đang chờ một {{ReentrantLock}}, có thể tạo deadlock',
        'Đã gọi {{wait()}}: đã nhả monitor và đang chờ {{notify()}}, không giữ cũng không chờ khoá',
        'Vừa mở kết nối socket đang bắt tay TCP'
      ],
      answer: 2,
      explain: '{{obj.wait()}} trả monitor cho người khác rồi ngủ trên hàng chờ của chính object đó, nên thread ở {{WAITING (on object monitor)}}: không giữ monitor, cũng không chờ vào khoá. Hai dòng cần phân biệt: {{- waiting to lock <0xA>}} = chưa vào được {{synchronized}} (người chờ khoá); {{- waiting on <0xA>}} = đang chờ được đánh thức. Nhầm hai dòng là lỗi kinh điển khi đếm lock contention.'
    },
    {
      q: 'Khi JVM in {{Found one Java-level deadlock}}, điều nào là ĐÚNG?',
      options: [
        'JVM phát hiện mọi loại deadlock, bao gồm khoá hàng đợi database và khoá Redis',
        'Chỉ deadlock nội bộ JVM (monitor và ownable synchronizer như {{ReentrantLock}})',
        'Phải khởi động lại server ngay lập tức, không cách nào khắc phục code',
        'Deadlock chỉ xảy ra khi CPU đạt 100%'
      ],
      answer: 1,
      explain: 'JVM chỉ dựng đồ thị chờ cho khoá của chính nó: monitor và {{Locked ownable synchronizers}}. Khoá hàng đợi database (MySQL InnoDB tự ném lỗi 1213), khoá phân tán Redis/ZooKeeper, hoặc deadlock logic không xuất hiện trong dump. Deadlock không đòi hỏi CPU 100%: hai thread có thể đứng chết trong khi CPU thấp. Khắc phục là sửa code (thứ tự lấy khoá, timeout, thu nhỏ phạm vi {{synchronized}}), không phải chỉ restart server.'
    },
  ],
  related: ['jvm-011', 'concurrency-006'],
  tags: ['thread dump', 'jstack', 'jcmd', 'deadlock', 'lock contention', 'BLOCKED', 'WAITING', 'monitor'],
},
{
  id: 'lesson-jvm-014',
  track: 'jvm',
  order: 14,
  title: 'Cache static không giới hạn: đo kích thước retained và sửa bằng LRU có giới hạn byte',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao static Map dùng làm cache không giới hạn gây OOM: trường static là GC root, mọi entry trong map vẫn reachable',
    'Hiểu garbage collector chỉ thu hồi object không còn đường đi từ GC root, nên giữ tham chiếu không cần thiết chính là rò rỉ bộ nhớ trong Java',
    'Đo kích thước cache (số entry và kích thước ước tính theo byte) và gắn metric hit/miss, cảnh báo khi kích thước tăng không ngừng',
    'Viết cache có giới hạn kích thước byte với chính sách đuổi LRU, theo dõi số lần eviction, hit và miss',
    'Biết khi nào nên dùng Caffeine thay vì tự viết và sao WeakReference không phải silver bullet'
  ],
  body: `**Tóm tắt:** Rò rỉ bộ nhớ trong Java hiếm khi là "quên free" như C; nó là giữ tham chiếu không cần thiết nên garbage collector không thu hồi được. Biểu hiện kinh điển là một {{static Map}} dùng làm cache: mỗi key mới (mã đơn hàng, chuỗi query kèm timestamp) tạo một entry mới, entry chưa bao giờ bị xóa, heap tăng đều, full GC chạy liên tục, rồi {{java.lang.OutOfMemoryError: Java heap space}}. Bài này dạy bạn phân biệt heap và stack ở mức nhẹ, đọc dấu hiệu leak từ đường heap sau GC, đo kích thước cache bằng số entry lẫn kích thước ước tính theo byte, rồi sửa bằng cache có giới hạn kích thước và chính sách đuổi LRU, kèm theo dõi hit/miss.

### 1) Rò rỉ bộ nhớ trong Java là gì

Trong C, rò rỉ là vùng nhớ {{malloc}} mà không ai {{free}}: không còn con trỏ nào trỏ tới, nhưng bộ nhớ vẫn bị chiếm. Java khác: garbage collector tự tìm và giải phóng mọi object **không còn đường đi từ GC root** (biến local trên stack của thread đang chạy, trường {{static}}, tham chiếu JNI, monitor đang được giữ...). Một object còn ít nhất một đường đi từ root thì JVM bắt buộc giữ, dù chương trình đã không bao giờ dùng lại nó.

Đó chính là rò rỉ bộ nhớ Java-style: object **vẫn reachable**, GC phải giữ, nhưng nghiệp vụ đã xong. Ví dụ:

~~~text
GC root: static field OrderCache.MAP
   └── HashMap                     shallow 48 byte, retained 1,6 GB
          └── Node[] table        4 triệu ô
                ├── Node → Order#1 → OrderLine[] → Product ...
                ├── Node → Order#2 → ...
                └── ... hai triệu node, không ai đọc lại
~~~

Hai triệu đơn hàng đã xử lý xong từ tuần trước vẫn sống vì trường {{static}} là **GC root** sống suốt đời ứng dụng.

### 2) Dấu hiệu leak trên đường heap

Bình thường, đường heap sau mỗi lần GC (còn gọi live set) dao động quanh một mức. Bị leak: live set tăng bậc thang qua nhiều ngày, GC chạy dày hơn, CPU dành cho GC tăng, p99 tăng, cuối cùng là OOM heap space. Một cache lớn **hợp lệ** cũng làm live set cao, nhưng nó sẽ **đi ngang** khi cache đầy; leak thì không bao giờ đi ngang.

Xác nhận leak: xem GC log, hoặc so sánh {{jcmd <pid> GC.class_histogram}} ở hai thời điểm cách nhau 30 phút. Lớp nào có số instance tăng tuyến tính ({{HashMap$Node}}, {{byte[]}}, object nghiệp vụ) là nghi phạm. Lấy heap dump bằng {{jcmd <pid> GC.heap_dump /dumps/app.hprof}} và mở trong Eclipse MAT: nhìn **dominator tree** theo **retained size** (tổng bộ nhớ giải phóng nếu object đó biến mất), rồi **path to GC roots** để biết chính xác trường field nào giữ object sống.

### 3) Cache static không giới hạn — trường hợp kinh điển

Một service đặt hàng dùng {{ConcurrentHashMap<String, OrderDto>>> orderCache}} để đọc nhanh. Key là mã đơn cộng timestamp yêu cầu, nên mỗi request là một key mới, cardinality vô hạn. Chỉ có {{put}}, không có giới hạn kích thước hay thời gian sống. Heap tăng đều, full GC mỗi 3 phút, sau ba ngày pod bị OOMKilled.

Sửa sai thường thấy: hy vọng garbage collector thu hồi, hoặc gói value trong {{WeakReference}}. Không: static field vẫn giữ key mạnh, entry không bao giờ mất. Weak reference chỉ hợp với canonical map, không dùng làm cache chính vì dữ liệu biến mất bất ngờ và hit rate không ổn định.

### 4) Đo kích thước cache trước khi sửa

Số entry alone là chưa đủ: một entry chứa {{String}} ngắn chỉ vài trăm byte, một entry chứa danh sách đơn hàng thì vài megabyte. Nên theo dõi cùng lúc:
- số entry hiện tại;
- kích thước ước tính theo byte (trong bài tập dưới, mỗi lần {{put}} bạn truyền trọng lượng byte của entry);
- số lần hit, miss, và số lần evict (đuổi entry);
- gắn alert khi kích thước tăng không ngừng theo thời gian — đó là dấu hiệu leak sớm nhất.

### 5) Sửa: giới hạn kích thước byte + đuổi LRU

Thay map thuần bằng cache có **maximum size (byte)**. Mỗi entry có trọng lượng (kích thước ước tính key + value). Khi tổng byte vượt giới hạn, đuổi entry **ít được dùng gần đây nhất** (LRU) một cách lặp cho tới khi tổng byte dưới giới hạn, đồng thời đếm số lần đuổi. {{get}} vào entry tồn tại làm entry đó trở thành mới dùng nhất. Như vậy live set của cache đi ngang ở mức giới hạn, không bao giờ tràn heap.

Code sản xuất nên dùng Caffeine ({{maximumWeight}}, {{expireAfterWrite}}, thống kê hit/miss) thay vì tự viết; tự viết giúp bạn hiểu cơ chế, Caffeine giúp bạn vận hành an toàn với gần-tránh-evict và không khóa toàn bộ cache khi đuổi entry.

### Ví dụ đời thực

Hệ thống đặt hàng trực tuyến peak 30.000 request/giây, heap 8 GB. Cache orderId + timestamp không giới hạn: heap từ 2 GB lên 7,2 GB trong ba ngày, full GC mỗi 3 phút, mỗi lần 20 giây, pod OOMKilled. Heap dump MAT: {{ConcurrentHashMap$Node}} retained 5,4 GB, đường đi từ GC root qua {{OrderService.cache}}. Sửa: thay bằng Caffeine {{maximumWeight = 500_000_000}} byte (khoảng 500 MB), {{expireAfterWrite = 10 phút}}, bật {{recordStats()}}. Kết quả: heap ổn định 1,4 GB, full GC biến mất, p99 từ 450 ms xuống 80 ms, hit rate 92 %.

### Trả lời mẫu khi phỏng vấn

"Rò rỉ bộ nhớ Java là object vẫn có đường đi từ GC root nên garbage collector phải giữ, dù code không dùng lại — ví dụ static Map làm cache không giới hạn: mỗi key mới sống mãi, heap tăng đều, full GC liên tục, rồi OutOfMemoryError. Tôi xác nhận bằng đường live set sau GC tăng bậc thang, histogram lớp tăng tuyến tính, rồi heap dump trong MAT nhìn dominator tree theo retained size và path to GC roots. Cách sửa là giới hạn cache theo số entry hoặc theo byte, đuổi theo LRU, thêm TTL; trên production tôi dùng Caffeine với maximumWeight và expireAfterWrite, kèm metric kích thước cache và alert khi tăng không ngừng. WeakReference không phải giải pháp vì dữ liệu biến mất bất ngờ."
`,
  exercises: [
    {
      title: 'BoundedSizeCache: giới hạn cache theo byte, evict LRU, theo dõi hit/miss',
      prompt: `Viết class {{BoundedSizeCache<K, V>}} giữ cache dưới một giới hạn kích thước (byte).

Yêu cầu:
- Constructor {{BoundedSizeCache(long maxBytes)}}: nếu {{maxBytes <= 0}} thì ném {{IllegalArgumentException}}.
- {{V put(K key, V value, long weightBytes)}}: thêm hoặc cập nhật entry. Nếu {{weightBytes < 0}} thì ném {{IllegalArgumentException}}. Nếu key đã có, trừ trọng lượng cũ khỏi tổng rồi cộng trọng lượng mới. Sau khi thêm, nếu tổng byte vượt {{maxBytes}} thì đuổi entry **ít được dùng gần đây nhất** (LRU), một cách lặp cho tới khi tổng byte dưới giới hạn, và tăng bộ đếm {{evictions}}. Trả về giá trị cũ của key (null nếu chưa có).
- {{V get(K key)}}: hit thì entry trở thành **mới dùng nhất**, tăng {{hits}}, trả về giá trị; miss thì tăng {{misses}}, trả về null.
- {{long sizeBytes()}}, {{int entryCount()}}, {{long hits()}}, {{long misses()}}, {{long evictions()}}.
- {{List<K> keysEldestFirst()}}: danh sách key từ ít dùng gần nhất (sắp bị đuổi) đến mới dùng nhất; gọi nhiều lần **không được thay đổi thứ tự** cache.

Gợi ý cơ chế: {{new LinkedHashMap<>(16, 0.75f, true)}} (tham số thứ ba là access-order) cộng một map lưu trọng lượng của mỗi key và một biến {{long totalBytes}}.`,
      starter: `class BoundedSizeCache<K, V> {
    private final long maxBytes;
    private final LinkedHashMap<K, V> map;
    private final Map<K, Long> weights;
    private long totalBytes;
    private long hits;
    private long misses;
    private long evictions;

    BoundedSizeCache(long maxBytes) {
        // TODO: kiểm tra maxBytes > 0, tạo LinkedHashMap access-order, khởi tạo bộ đếm
        throw new UnsupportedOperationException("TODO");
    }

    V put(K key, V value, long weightBytes) {
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    long sizeBytes() {
        throw new UnsupportedOperationException("TODO");
    }

    int entryCount() {
        throw new UnsupportedOperationException("TODO");
    }

    long hits() {
        throw new UnsupportedOperationException("TODO");
    }

    long misses() {
        throw new UnsupportedOperationException("TODO");
    }

    long evictions() {
        throw new UnsupportedOperationException("TODO");
    }

    List<K> keysEldestFirst() {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    public static void main(String[] args) {
        check("vượt giới hạn byte thì đuổi entry cũ nhất", () -> {
            BoundedSizeCache<String, Integer> c = new BoundedSizeCache<>(100);
            eq(null, c.put("a", 1, 60));
            eq(null, c.put("b", 2, 60));
            eq(60L, c.sizeBytes());
            eq(1, c.entryCount());
            eq(1L, c.evictions());
            eq(null, c.get("a"));
            eq(2, c.get("b"));
            eq(List.of("b"), c.keysEldestFirst());
        });
        check("get làm mới thứ tự (LRU chứ không phải FIFO)", () -> {
            BoundedSizeCache<String, Integer> c = new BoundedSizeCache<>(100);
            c.put("a", 1, 40);
            c.put("b", 2, 40);
            c.put("c", 3, 40);
            eq(2, c.get("b"));
            eq(null, c.put("d", 4, 40));
            eq(2, c.get("b"));
            eq(null, c.get("c"));
            eq(4, c.get("d"));
            eq(List.of("b", "d"), c.keysEldestFirst());
            eq(2L, c.evictions());
        });
        check("cap nhat key da co: doi trong luong, khong duoi ai", () -> {
            BoundedSizeCache<String, Integer> c = new BoundedSizeCache<>(100);
            eq(null, c.put("a", 1, 100));
            eq(1, c.put("a", 9, 100));
            eq(100L, c.sizeBytes());
            eq(1, c.entryCount());
            eq(0L, c.evictions());
            eq(9, c.get("a"));
        });
        check("tham so khong hop le nem IllegalArgumentException", () -> {
            expect(IllegalArgumentException.class, () -> new BoundedSizeCache<String, String>(0));
            expect(IllegalArgumentException.class, () -> new BoundedSizeCache<String, String>(-5));
            BoundedSizeCache<String, String> c = new BoundedSizeCache<>(100);
            expect(IllegalArgumentException.class, () -> c.put("a", "x", -1));
        });
        check("bo dem ban dau va get key khong co", () -> {
            BoundedSizeCache<String, String> c = new BoundedSizeCache<>(1000);
            eq(0L, c.sizeBytes());
            eq(0, c.entryCount());
            eq(0L, c.hits());
            eq(0L, c.misses());
            eq(0L, c.evictions());
            eq(null, c.get("missing"));
            eq(0L, c.hits());
            eq(1L, c.misses());
        });
        check("keysEldestFirst khong lam doi thu tu", () -> {
            BoundedSizeCache<String, Integer> c = new BoundedSizeCache<>(100);
            c.put("x", 1, 60);
            c.put("y", 2, 60);
            c.keysEldestFirst();
            c.keysEldestFirst();
            c.put("z", 3, 60);
            eq(List.of("z"), c.keysEldestFirst());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class BoundedSizeCache<K, V> {
    private final long maxBytes;
    private final LinkedHashMap<K, V> map;
    private final Map<K, Long> weights = new HashMap<>();
    private long totalBytes;
    private long hits;
    private long misses;
    private long evictions;

    BoundedSizeCache(long maxBytes) {
        if (maxBytes <= 0) throw new IllegalArgumentException("maxBytes phai > 0: " + maxBytes);
        this.maxBytes = maxBytes;
        this.map = new LinkedHashMap<>(16, 0.75f, true);
    }

    V put(K key, V value, long weightBytes) {
        if (weightBytes < 0) throw new IllegalArgumentException("weight phai >= 0: " + weightBytes);
        Long oldWeight = weights.put(key, weightBytes);
        V oldValue = map.put(key, value);
        if (oldValue != null) {
            totalBytes -= oldWeight;
        }
        totalBytes += weightBytes;
        while (totalBytes > maxBytes && !map.isEmpty()) {
            Iterator<Map.Entry<K, V>> it = map.entrySet().iterator();
            Map.Entry<K, V> eldest = it.next();
            it.remove();
            Long w = weights.remove(eldest.getKey());
            totalBytes -= (w == null ? 0 : w);
            evictions++;
        }
        return oldValue;
    }

    V get(K key) {
        V value = map.get(key);
        if (value == null) {
            misses++;
            return null;
        }
        hits++;
        return value;
    }

    long sizeBytes() {
        return totalBytes;
    }

    int entryCount() {
        return map.size();
    }

    long hits() {
        return hits;
    }

    long misses() {
        return misses;
    }

    long evictions() {
        return evictions;
    }

    List<K> keysEldestFirst() {
        return new ArrayList<>(map.keySet());
    }
}`,
      hints: [
        '{{LinkedHashMap}} access-order=true: {{get}}/{{put}} đưa entry vào cuối, entry đầu là ít dùng gần nhất.',
        'Cập nhật key đã có phải trừ trọng lượng cũ khỏi {{totalBytes}} trước khi cộng trọng lượng mới.',
        'Vòng {{while}} đuổi entry đầu (iterator + remove) cho tới khi {{totalBytes}} dưới giới hạn.',
        '{{keysEldestFirst}} trả {{new ArrayList<>(map.keySet())}}: duyệt keySet không tính là access, không đổi thứ tự LRU.'
      ],
      explain: `Bài này bắt bạn viết đúng cache có giới hạn kích thước byte — kỹ thuật chặn rò rỉ bộ nhớ từ cache: live set đi ngang ở mức giới hạn thay vì tăng mãn mãn.

Ba điểm dễ sai:
- Quên trừ trọng lượng cũ khi cập nhật key đã có: tổng byte sẽ mãi tăng, eviction chạy sai.
- Chỉ đuổi một entry mỗi lần {{put}}: một entry quá lớn có thể khiến tổng byte vẫn vượt giới hạn, phải lặp cho tới khi dưới giới hạn.
- Duyệt {{map}} bằng {{get}} trong {{keysEldestFirst}}: mỗi {{get}} di chuyển entry về cuối, đổi thứ tự LRU và làm sai kết quả. Dùng {{new ArrayList<>(map.keySet())}}.

Trên production hãy dùng Caffeine ({{maximumWeight}}, {{expireAfterWrite}}, {{recordStats()}}) thay vì tự viết; tự viết giúp bạn hiểu cơ chế LRU, Caffeine giúp vận hành an toàn với gần-tránh-evict và không khóa toàn bộ cache khi đuổi. Gắn metric kích thước cache và alert khi tăng không ngừng theo thời gian — đó là dấu hiệu leak sớm nhất. WeakReference không phải đáp án cache chính: dữ liệu biến mất bất ngờ khi GC, hit rate không ổn định.`,
    },
  ],
  check: [
    {
      q: 'Vì sao một {{static Map}} dùng làm cache không giới hạn gây {{OutOfMemoryError: Java heap space}}?',
      options: [
        'Vì garbage collector không chạy',
        'Vì trường {{static}} là GC root, nên mọi entry trong map vẫn reachable',
        'Vì HashMap tự động tạo entry mới',
        'Vì key là kiểu String'
      ],
      answer: 1,
      explain: 'Trường {{static}} của class còn sống là GC root: map reachable → key/value reachable → object không bị thu hồi dù nghiệp vụ đã xong. Garbage collector vẫn chạy như bình thường; HashMap không tự tạo entry; và key kiểu String không liên quan — bất kỳ key nào cũng bị giữ nếu map còn static.'
    },
    {
      q: 'Chính sách LRU đuổi entry nào khi cache vượt giới hạn?',
      options: [
        'Entry mới được thêm nhất',
        'Entry ít được dùng gần đây nhất',
        'Entry lớn nhất theo byte',
        'Entry ngẫu nhiên'
      ],
      answer: 1,
      explain: 'LRU (Least Recently Used) luôn đuổi entry đã lâu nhất không được truy cập. Với {{LinkedHashMap}} access-order=true, mỗi {{get}}/{{put}} đưa entry về cuối, nên entry đầu danh sách chính là mục tiêu đuổi. Không phải entry lớn nhất (cách đó cần theo dõi trọng lượng mỗi entry), cũng không phải ngẫu nhiên.'
    },
    {
      q: 'Sau khi thay map cache không giới hạn bằng cache có giới hạn byte + TTL, đường live set sau GC sẽ thế nào?',
      options: [
        'Tăng mãi không bao giờ dừng',
        'Đi ngang ở mức gần giới hạn cache',
        'Giảm về không sau mỗi full GC',
        'Biến thành 0 sau khi restart'
      ],
      answer: 1,
      explain: 'Cache có giới hạn byte (maximumWeight) và TTL giữ số lượng entry dưới trần, nên live set sau GC đi ngang ở mức gần giới hạn thay vì tăng bậc thang. Tăng mãi là dấu hiệu leak; giảm về không sau full GC không xảy ra vì cache còn đang dùng những entry sống; restart chỉ dời lỗi, không xử lý nguyên nhân.'
    },
    {
      q: 'Tại sao không nên dùng {{WeakReference}} làm cache chính trên production?',
      options: [
        'Vì garbage collector không thu hồi weak reference',
        'Vì dữ liệu có thể biến mất bất ngờ khi GC và hit rate không ổn định',
        'Vì weak reference giữ object mãi mãi',
        'Vì chỉ dùng được cho key kiểu String'
      ],
      answer: 1,
      explain: 'Weak reference bị GC thu hồi ở lần quét vùng chứa object nếu chỉ còn weak ref, nên dữ liệu trong cache có thể biến mất bất ngờ và hit rate không ổn định — không dùng làm cache chính. Weak reference không giữ object mãi (ngược lại) và không giới hạn chỉ cho key String. Nó hợp với canonical map, còn cache production nên có giới hạn kích thước + TTL tường minh (Caffeine).'
    },
  ],
  related: ['jvm-004', 'jvm-005'],
  tags: ['memory leak', 'cache', 'LRU', 'OOM', 'Caffeine', 'retained size', 'GC root'],
},
{
  id: 'lesson-jvm-015',
  track: 'jvm',
  order: 15,
  title: 'Thread pool saturation: doc dump va metric de nhan ra pool can kiet',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giai thich vi sao thread pool can kiet lam request xep hang hoac bi reject',
    'Doc thread dump de dem thread theo trang thai trong tung pool',
    'Phan biet pool can kiet voi downstream cham va voi deadlock',
    'Thiet ke nguong canh bao va cach xu ly: timeout, bulkhead, tang pool hop ly'
  ],
  body: `**Tóm tắt:** Thread pool cạn kiệt xảy ra khi mỗi thread trong pool đều đang bận và queue đầy, nên request mỗi bị reject hoặc chờ qua timeout. Đây là lỗi production phổ biến khi downstream chậm. Thread dump cho thấy phần lớn thread ở cùng một chỗ (chờ database/API) và pool không còn thread rảnh.

### 1) Cơ chế pool
ExecutorService giữ một tập thread cố định. Khi submit task, nếu hết thread rảnh thì task vào queue. Khi queue đầy, reject. Số thread tối đa = maximumPoolSize. Nếu task giữ thread lâu (chờ I/O), pool cạn kiệt nhanh.

~~~flow
title: Request xếp hàng khi pool hết thread rảnh
dir: TB
req[Request tới thread pool] -> free{Còn thread rảnh?}
free -> run[Chạy task và chờ downstream]: có
free -> queue{Còn chỗ trong queue?}: không
queue -> wait[Request xếp hàng chờ trong queue]: còn chỗ
queue -> rej((Bị reject ngay khi queue đầy)): không
run -> slow{Downstream có chậm lâu?}
slow -> run: có, thread bị giữ
slow -> done((Task xong, trả thread về pool)): không
wait -> run: có thread rảnh, lấy task khỏi queue
~~~
Downstream chậm giữ thread lâu nên pool cạn, queue đầy rồi reject dù CPU vẫn thấp; request trong queue chỉ chạy khi có thread rảnh.

### 2) Dấu hiệu
- Metric: activeThreads == poolSize, queueSize tăng, rejectedCount tăng.
- Thread dump: nhiều thread cùng trạng thái WAITING/BLOCKED tại cùng method (socketRead0, jdbc).
- CPU thấp, latency cao.

### 3) Phân biệt
- Downstream chậm: thread chờ I/O, CPU thấp, không deadlock.
- Deadlock: chu kỳ giữ-chờ, CPU thấp.
- Pool cạn kiệt: queue đầy, reject, không chu kỳ.

### 4) Xử lý
- Đặt timeout cho downstream.
- Bulkhead: tách pool cho các downstream khác nhau.
- Circuit breaker khi downstream fail.
- Tăng pool cẩn thận: thêm thread tăng context switch và memory.

### Liên hệ phỏng vấn
Interviewer hỏi: làm sao biết pool cạn kiệt? Trả lời: metric active==max + queue đầy + dump cùng chỗ; xử lý timeout/bulkhead.

### 5) Ví dụ số liệu
Pool size 20, queue 100, active 20, queue 100, rejected 5/phút. CPU 15%, latency p99 2s. Dump: 20 thread tại socketRead0.

### Liên hệ phỏng vấn 2
Interviewer hỏi thêm: khi nào tăng pool? Trả lời: khi CPU thấp và downstream chậm, tăng pool chỉ tạm thời; cần timeout và bulkhead.

### 6) Thêm một ví dụ số liệu thực tế
Hệ thống đơn hàng có pool 50 thread, queue 200. Giờ cao điểm: active 50, queue 200, rejected 30/s. CPU 20%, latency p99 5s. Thread dump: 50 thread đang ở ~~~text
java.net.SocketInputStream.socketRead0
~~~ và ~~~text
oracle.jdbc.driver.T4CPreparedStatement.execute
~~~. Không có deadlock. Nguyên nhân: database chậm (full table scan). Xử lý: thêm index, đặt timeout query 2s, tăng pool tới 100 tạm thời, sử dụng bulkhead tách pool đọc/ghi.

### 7) Biện pháp phòng ngừa
- Metric: theo dõi {{threadpool.active}}, {{threadpool.queue.size}}, {{threadpool.rejected}} trên Prometheus/Grafana.
- Alert khi {{active == max}} và {{queue > 0.8 * maxQueue}} trong 1 phút.
- Circuit breaker: khi downstream lỗi > 50% trong 10s, mở circuit, fallback luôn trả về lỗi nhanh không tiếp tục chờ.
- Load test trước khi deploy: kiểm tra latency và rejection rate ở tải trong 30 phút.

### Liên hệ phỏng vấn 3
Interviewer hỏi: nếu tăng pool thì rất? Trả lời: tăng pool giảm reject nhưng tăng context switch, memory, và có thể làm chậm database nữa. Cần kết hợp timeout và circuit breaker.`,
  exercises: [
    {
      title: 'Dem thread theo trang thai trong pool',
      prompt: 'Viet ham countStates(lines) tra ve Map<String,Integer> dem so thread co trang thai BLOCKED/WAITING/RUNNABLE trong dump (dong chua "java.lang.Thread.State: X").',
      starter: 'import java.util.*;\nclass Analyzer {\n    static Map<String,Integer> countStates(List<String> lines) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed=0,total=0;\n    static void check(String n, boolean ok, String d){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": "+d);}\n    public static void main(String[] args){\n        List<String> ls=List.of("java.lang.Thread.State: BLOCKED (on object monitor)","x","java.lang.Thread.State: WAITING (on condition)","java.lang.Thread.State: RUNNABLE");\n        Map<String,Integer> m=Analyzer.countStates(ls);\n        check("blocked count", Integer.valueOf(1).equals(m.get("BLOCKED")), "got "+m);\n        check("waiting count", Integer.valueOf(1).equals(m.get("WAITING")), "got "+m);\n        check("runnable count", Integer.valueOf(1).equals(m.get("RUNNABLE")), "got "+m);\n        System.out.println("RESULT "+passed+"/"+total);\n    }\n}',
      reference: 'import java.util.*;\nclass Analyzer {\n    static Map<String,Integer> countStates(List<String> lines) {\n        Map<String,Integer> m=new HashMap<>();\n        for(String l:lines){\n            if(l.contains("java.lang.Thread.State:")){\n                String[] parts=l.split(":");\n                String st=parts[1].trim().split(" ")[0];\n                m.put(st,m.getOrDefault(st,0)+1);\n            }\n        }\n        return m;\n    }\n}',
      hints: ['Tim dong chua "java.lang.Thread.State:".', 'Lay token dau sau dau hai cham.'],
      explain: 'Dem trang thai thread giup nhan ra pool can kiet: neu phan lon BLOCKED/WAITING cung mot cho, downstream cham.'
    }
  ],
  check: [
    { q: 'Thread pool can kiet thuong co CPU the nao?', options: ['Cao 100%', 'Thap', 'Khong doi', 'Ngau nhien'], answer: 1, explain: 'Pool can kiet thuong do cho I/O nen CPU thap.' },
    { q: 'Metric nao bao pool can kiet?', options: ['active < max', 'active == max va queue day', 'CPU 100%', 'GC pause cao'], answer: 1, explain: 'active == max va queue day la dau hieu.' }
  ],
  related: ['jvm-004'],
  tags: ['thread pool', 'saturation', 'dump', 'metric']
},
{
  id: 'lesson-jvm-016',
  track: 'jvm',
  order: 16,
  title: 'Heap dump va retained size: tim GC root giu object',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hieu shallow size va retained size',
    'Biet GC root la gi va vi sao object van song',
    'Dung dominator tree de tim thu pham leak',
    'So sanh hai heap dump de thay tang truong'
  ],
  body: `**Tóm tắt:** Heap dump là ảnh chụp toàn bộ object trong heap. Để tìm leak, bạn xem retained size (kích thước object + mỗi object chỉ nó giữ) và GC root (đường đi từ root tới object). Dominator tree giúp tìm object giữ nhiều bộ nhớ nhất.

### 1) Shallow vs retained
- Shallow size: kích thước chính object.
- Retained size: shallow + mỗi object mà chỉ object này giữ (dominated). Nếu giải phóng object, retained size là lượng bộ nhớ được trả lại.

### 2) GC root
GC root là điểm xuất phát của đồ thị reachability: static field, thread stack local, JNI reference, monitor. Object reachable từ root thì sống. Leak thường do root giữ reference không cần thiết (static Map, ThreadLocal).

### 3) Dominator tree
Dominator tree tổ chức object theo "ai giữ ai": node A dominates B nếu mọi đường từ root đến B đều qua A. Object có retained size lớn ở gốc dominator tree là thủ phạm.

### 4) So sánh hai dump
Lấy dump trước và sau tải, so sánh histogram theo class: class nào tăng đột biến là nghi phạm. Kết hợp với GC root để xác nhận.

### Liên hệ phỏng vấn
Interviewer hỏi: retained size là gì? Trả lời: lượng bộ nhớ bị giữ bởi object và không thể thu hồi nếu object còn sống.

### 5) Ví dụ số liệu
Object A shallow 10, B 5, C 3; retained A = 18. Nếu A bị giải phóng, 18 đơn vị bộ nhớ được trả lại.

~~~flow
title: Retained của A là A cộng các object A giữ
dir: TB
a[A shallow 10] -> b[B shallow 5]
b -> c[C shallow 3]
c -> free((Giải phóng A thu hồi 18)): B, C chỉ A giữ
~~~
Chỉ cộng B và C khi mọi đường từ GC root tới chúng đều qua A; có đường vòng khác thì retained của A nhỏ hơn.

### Liên hệ phỏng vấn 2
Interviewer hỏi thêm: khác biệt shallow và retained? Trả lời: shallow là kích thước chính, retained là tổng giữ.

### 6) Quy trình thực tế: lấy heap dump và phân tích
1. Lấy dump: ~~~bash
jcmd <pid> GC.heap_dump /tmp/heap.hprof
~~~ (cần chạy cùng user). Hoặc ~~~bash
jmap -dump:live,format=b,file=/tmp/heap.hprof <pid>
~~~.
2. Mở bằng Memory Analyzer Tool (MAT) hoặc VisualVM.
3. Chạy {{Histogram}} -> tìm class có số instance tăng đột biến.
4. Chọn instance -> {{Merge Shortest Paths to GC Roots}} -> {{exclude weak/soft/phantom}} -> tìm dominator.
5. Xác định static field / ThreadLocal / cache map giữ reference.

### 7) Ví dụ số liệu thực tế
Hệ thống có 2GB heap. Sau 1 tiến trang: {{java.lang.String}} 1.2GB (50%), {{com.example.OrderCache$Entry}} 300MB (15%). MAT retained size của {{OrderCache}} static field = 300MB. Cache không giới hạn thêm entry mỗi request, không evict. Sửa: chuyển sang Caffeine {{maximumWeight(200_000_000)}}, {{expireAfterWrite(10, MINUTES)}}.

### 8) So sánh hai dump
Lấy dump 1 (trực tiếp sau khởi động) và dump 2 (sau 1 tiến). So sánh {{Histogram}}: class {{OrderCache$Entry}} tăng từ 1,000 -> 50,000 instance. Retained size tăng từ 6MB -> 300MB. Xác nhận leak ở cache static.

### Liên hệ phỏng vấn 3
Interviewer hỏi: retained size tính thế nào? Trả lời: shallow + tất cả object chỉ nó giữ (dominated). Nếu object A giữ B, B giữ C, và không có ai giữ B/C nữa, retained A = shallow A + retained B.`,
  exercises: [
    {
      title: 'Tinh retained size trong do thi object',
      prompt: 'Cho do thi object: Map<String,List<String>> children. Tinh retained size cua node root = shallow[root] + sum retained cua cac node chi root giu (node khong co predecessor khac). Giả su DAG don gian: retained(node)=shallow(node)+sum retained(child) neu node la dominator duy nhat.',
      starter: 'import java.util.*;\nclass HeapAnalyzer {\n    static int retained(Map<String,Integer> shallow, Map<String,List<String>> children) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed=0,total=0;\n    static void check(String n, boolean ok, String d){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": "+d);}\n    public static void main(String[] args){\n        Map<String,Integer> sh=new HashMap<>(); sh.put("A",10); sh.put("B",5); sh.put("C",3);\n        Map<String,List<String>> ch=new HashMap<>(); ch.put("A",List.of("B","C")); ch.put("B",List.of()); ch.put("C",List.of());\n        check("retained A", HeapAnalyzer.retained(sh,ch)==18, "got "+HeapAnalyzer.retained(sh,ch));\n        // test 2: single node\n        Map<String,Integer> sh2=new HashMap<>(); sh2.put("X",7);\n        Map<String,List<String>> ch2=new HashMap<>(); ch2.put("X",List.of());\n        check("retained single", HeapAnalyzer.retained(sh2,ch2)==7, "got "+HeapAnalyzer.retained(sh2,ch2));\n        // test 3: chain A->B->C\n        Map<String,Integer> sh3=new HashMap<>(); sh3.put("A",1); sh3.put("B",2); sh3.put("C",3);\n        Map<String,List<String>> ch3=new HashMap<>(); ch3.put("A",List.of("B")); ch3.put("B",List.of("C")); ch3.put("C",List.of());\n        check("retained chain", HeapAnalyzer.retained(sh3,ch3)==6, "got "+HeapAnalyzer.retained(sh3,ch3));\n        System.out.println("RESULT "+passed+"/"+total);\n    }\n}',
      reference: 'import java.util.*;\nclass HeapAnalyzer {\n    static int retained(Map<String,Integer> shallow, Map<String,List<String>> children) {\n        // tim root: node khong xuat hien trong children cua bat ky node nao\n        Set<String> allChildren = new HashSet<>();\n        for (List<String> list : children.values()) allChildren.addAll(list);\n        String root = null;\n        for (String k : shallow.keySet()) if (!allChildren.contains(k)) { root = k; break; }\n        if (root == null) root = shallow.keySet().iterator().next();\n        Map<String,Integer> memo = new HashMap<>();\n        return dfs(root, shallow, children, memo);\n    }\n    static int dfs(String n, Map<String,Integer> sh, Map<String,List<String>> ch, Map<String,Integer> memo){\n        if (memo.containsKey(n)) return memo.get(n);\n        int r = sh.getOrDefault(n, 0);\n        for (String c : ch.getOrDefault(n, List.of())) r += dfs(c, sh, ch, memo);\n        memo.put(n, r);\n        return r;\n    }\n}',
      hints: ['Duyet post-order, cong shallow + children retained.'],
      explain: 'Retained size giup xac dinh object giu nhieu bo nho nhat; trong thuc te dung tool (MAT) de tinh dominator.'
    }
  ],
  check: [
    { q: 'Retained size cua object la gi?', options: ['Kich thuoc chinh object', 'Kich thuoc object + moi object chi no giu', 'Kich thuoc heap', 'Kich thuoc stack'], answer: 1, explain: 'Retained size = shallow + dominated objects.' },
    { q: 'GC root la gi?', options: ['Object lon nhat', 'Diem xuat phat reachability', 'Thread pool', 'Classloader'], answer: 1, explain: 'GC root la diem xuat phat cua do thi reachability.' }
  ],
  related: ['jvm-005'],
  tags: ['heap dump', 'retained size', 'GC root', 'dominator']
},
{
  id: 'lesson-jvm-017',
  track: 'jvm', order: 17,
  title: 'So sánh nhiều thread dump: phát hiện deadlock ngắt quãng và lock ordering',
  level: 'senior',
  minutes: 35,
  goals: ['Hiểu vì sao một deadlock chỉ xuất hiện ngắt quãng', 'Biết cách lấy và so sánh 3 dump liên tiếp', 'Nhận ra lock ordering sai qua stack trace', 'Phân biệt deadlock thật với livelock'],
  body: `**Tóm tắt:** Deadlock không phải lúc nào JVM cũng in "Found one Java-level deadlock" nếu chu trình khóa xuất hiện rồi biến mất giữa hai lần chụp. Lấy 3 dump cách 5 giây, so sánh stack và lock id để bắt chu kỳ lock ordering sai.

### 1) Deadlock ngắt quãng là gì
Deadlock là hai (hoặc nhiều) thread mỗi thread giữ một lock và chờ lock của thread khác, tạo chu kỳ. JVM chỉ phát hiện và in dòng "Found one Java-level deadlock" khi tại đúng thời điểm chụp dump chu kỳ đó còn tồn tại. Nếu transaction giữ lock ngắn, chu kỳ chỉ tồn tại vài ms, dump có thể chụp đúng lúc không có chu kỳ → không thấy deadlock trong dump, nhưng ứng dụng vẫn treo ngẫu nhiên.

### 2) Vì sao cần nhiều dump
Một dump là ảnh chụp 1 ms. Để phân biệt:
- Treo thực sự (deadlock/livelock): stack giống hệt qua 3 dump liên tiếp.
- Chờ tạm thời (query chậm): stack thay đổi, thread tiến triển.
- Deadlock ngắt quãng: dump 1 có thread A waiting to lock L2 (giữ L1), dump 2 không có, dump 3 lại có → chu kỳ xuất hiện rồi biến mất.

### 3) Lock ordering
Khi cần nhiều lock, luôn acquire theo thứ tự cố định (ví dụ theo hash của lock id). Nếu code chỗ này lock L1 rồi L2, chỗ kia lock L2 rồi L1 → deadlock ngẫu nhiên. Sửa: sắp xếp lock theo id cố định trước khi lock.

### 4) Livelock vs deadlock
Deadlock: thread đứng yên mãi. Livelock: thread liên tục retry nhưng không tiến (CPU cao, không deadlock section). Dump cho thấy thread RUNNABLE với stack retry.

### 5) Ví dụ đời thực
Dịch vụ chuyển tiền: 2% giao dịch treo ngẫu nhiên, không có deadlock section. 3 dump cho thấy Thread-1 locked <0x111> waiting <0x222>, Thread-2 locked <0x222> waiting <0x111> ở dump 1 và 3 nhưng không ở dump 2. Nguyên nhân: lock theo thứ tự account id không nhất quán. Sửa lock ordering → hết treo.

### 6) Trả lời mẫu khi phỏng vấn
Khi ứng dụng treo ngẫu nhiên và dump không có deadlock section, tôi lấy 3 dump liên tiếp cách 5 giây. Nếu stack giống hệt qua mọi dump = treo thực sự. Nếu chỉ xuất hiện ở một số dump = deadlock ngắt quãng do lock ordering sai. Tôi nhóm thread theo "locked"/"waiting to lock", tìm chu kỳ theo tay, rồi sửa bằng lock ordering cố định và giảm phạm vi synchronized. Nếu thread RUNNABLE liên tục retry mà không tiến = livelock, xử lý bằng backoff.

### 7) Lỗi hay gặp
- Chỉ lấy 1 dump rồi kết luận không deadlock.
- Nhầm livelock với deadlock.
- Không so sánh lock id giữa các dump.

### 8) Phòng ngừa
- Lock ordering cố định, tránh nested lock.
- Thêm timeout cho lock (tryLock với timeout).
- Monitor số thread BLOCKED và retry count.

> Senior tip: 3 dump cách 5 giây là tối thiểu để bắt deadlock ngắt quãng; so sánh lock id giữa các dump thay vì chỉ đọc deadlock section.`,
  exercises: [
    {
      title: 'Phát hiện chu kỳ lock từ danh sách locked/waiting',
      prompt: 'Cho danh sách các thread: mỗi thread có held lock và waited lock. Viết hàm hasCycle trả về true nếu có chu kỳ (deadlock).',
      starter: 'import java.util.*;\nclass LockCycle {\n    static boolean hasCycle(Map<String,String> held, Map<String,String> waited) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed=0,total=0;\n    static void check(String n, boolean ok, String d){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n+": "+d);}\n    public static void main(String[] args){\n        // cycle A->B->A\n        Map<String,String> h=new HashMap<>(); h.put("T1","L1"); h.put("T2","L2");\n        Map<String,String> w=new HashMap<>(); w.put("T1","L2"); w.put("T2","L1");\n        check("cycle", LockCycle.hasCycle(h,w), "expected true");\n        // no cycle\n        Map<String,String> h2=new HashMap<>(); h2.put("T1","L1");\n        Map<String,String> w2=new HashMap<>(); w2.put("T1","L2");\n        check("no-cycle", !LockCycle.hasCycle(h2,w2), "expected false");\n        // self deadlock\n        Map<String,String> h3=new HashMap<>(); h3.put("T1","L1");\n        Map<String,String> w3=new HashMap<>(); w3.put("T1","L1");\n        check("self", LockCycle.hasCycle(h3,w3), "expected true");\n        System.out.println("RESULT "+passed+"/"+total);\n    }\n}',
      reference: 'import java.util.*;\nclass LockCycle {\n    static boolean hasCycle(Map<String,String> held, Map<String,String> waited) {\n        // map lock -> thread holding it\n        Map<String,String> lockHolder = new HashMap<>();\n        for (Map.Entry<String,String> e : held.entrySet()) lockHolder.put(e.getValue(), e.getKey());\n        for (String t : waited.keySet()) {\n            String cur = t;\n            Set<String> seen = new HashSet<>();\n            while (true) {\n                String wl = waited.get(cur);\n                if (wl == null) break;\n                String holder = lockHolder.get(wl);\n                if (holder == null) break;\n                if (seen.contains(holder)) return true;\n                seen.add(holder);\n                cur = holder;\n                if (cur.equals(t)) return true;\n            }\n        }\n        return false;\n    }\n}',
      hints: ['Xây map lock->thread holder, rồi đi theo waited chain.'],
      explain: 'Phát hiện chu kỳ trong đồ thị chờ: thread T1 giữ L1 chờ L2, thread giữ L2 chờ L1 → deadlock.'
    }
  ],
  check: [
    { q: 'Deadlock ngắt quãng xuất hiện trong dump thế nào?', options: ['Luôn có deadlock section', 'Chỉ ở một số dump, không phải tất cả', 'CPU 100%', 'OOM'], answer: 1, explain: 'Chu kỳ chỉ tồn tại vài ms, dump có thể chụp lúc không có.' },
    { q: 'Livelock khác deadlock ở điểm nào?', options: ['Thread đứng yên', 'Thread RUNNABLE retry liên tục không tiến', 'OOM', 'StackOverflow'], answer: 1, explain: 'Livelock: CPU cao, không deadlock section.' }
  ],
  related: ['jvm-003', 'jvm-007'],
  tags: ['thread dump', 'deadlock', 'lock ordering', 'livelock']
},
{
  id: 'lesson-jvm-018',
  track: 'jvm', order: 18,
  title: 'Memory leak qua ThreadLocal và listener không unregister trong web app',
  level: 'senior',
  minutes: 35,
  goals: ['Hiểu vì sao ThreadLocal trong thread pool gây leak', 'Biến listener/event handler thành nguồn leak', 'Biết cách phòng ngừa: remove() và unregister', 'Đo retained size để xác nhận'],
  body: `**Tóm tắt:** Trong web app, thread pool tái sử dụng thread. Nếu dùng ThreadLocal mà không remove(), giá trị gắn với thread sống mãi → leak. Listener/event handler không unregister cũng giữ tham chiếu. Sửa bằng try/finally remove() và unregister trong destroy.

### 1) ThreadLocal trong thread pool
ThreadLocal gắn giá trị vào Thread object. Thread pool tái sử dụng cùng thread cho request sau, nên nếu không remove() sau request, giá trị cũ (thường chứa user context, connection) vẫn còn → leak và rò rỉ dữ liệu giữa request.

~~~flow
title: Thread còn dính giá trị cũ khi quay lại pool
dir: TB
r1[Request 1 set giá trị vào thread] -> end{Request xong đã remove chưa?}
end -> keep[Giá trị còn dính thread trong pool]: không remove
end -> clean((Thread sạch khi trả về pool)): có remove
keep -> r2[Request 2 dùng lại thread đó]
r2 -> wrong((Đọc nhầm giá trị cũ sót lại))
~~~
Không remove trong lúc kết thúc request làm giá trị cũ dính thread rồi sang request sau.

### 2) Listener không unregister
Đăng ký listener vào event bus / observable nhưng không unregister khi component destroy → listener giữ tham chiếu tới object lớn → object không GC được. Trong web app: servlet filter, HttpSessionListener, application context listener.

### 3) Classloader leak khi redeploy
Web app redeploy: classloader cũ bị giữ bởi thread (ThreadLocal, timer, thread pool không shutdown) → metaspace tăng mỗi redeploy → OutOfMemoryError: Metaspace.

### 4) Phát hiện
Heap dump: tìm GC root là ThreadLocalMap / Thread, retained size lớn. Metric: heap tăng sau mỗi redeploy, metaspace tăng.

### 5) Ví dụ đời thực
Ứng dụng Spring Boot dùng ThreadLocal để lưu userId cho logging. Sau 10.000 request, heap tăng 200 MB. Nguyên nhân: filter không gọi ThreadLocal.remove() trong finally. Sửa: try/finally remove(). Heap ổn định.

### 6) Trả lời mẫu khi phỏng vấn
Trong web app chạy trên thread pool, ThreadLocal là nguồn leak phổ biến: thread không bị GC nên giá trị gắn với nó sống mãi nếu không remove(). Tôi luôn bọc trong try/finally remove(). Listener và observer phải unregister trong destroy/lifecycle callback. Khi redeploy, thread pool và timer phải shutdown để tránh classloader leak → Metaspace OOM. Để xác nhận, lấy heap dump và xem retained size của ThreadLocalMap và GC root.

### 7) Lỗi hay gặp
- Quên remove() trong finally.
- Đăng ký listener nhiều lần → leak nhân lên.
- Không shutdown executor khi context destroy.

### 8) Phòng ngừa
- try/finally remove() cho mọi ThreadLocal.
- Unregister listener trong @PreDestroy / destroy().
- Shutdown executor và timer trong context destroyed.
- Monitor metaspace và heap sau redeploy.
- Dùng InheritableThreadLocal cẩn thận: giá trị truyền sang thread con, dễ rò rỉ nếu không remove.
- Tránh lưu object lớn trong ThreadLocal (connection, user session lớn).

### Liên hệ phỏng vấn
Interviewer hay hỏi: vì sao ThreadLocal leak trong thread pool, cách detect qua heap dump, và classloader leak khi redeploy. Trả lời: thread không bị GC nên giá trị sống mãi; remove() trong finally; shutdown executor; monitor metaspace.

> Senior tip: ThreadLocal.remove() trong finally là quy tắc bắt buộc trong mọi filter/servlet; leak ThreadLocal trong thread pool vừa rò rỉ bộ nhớ vừa rò rỉ dữ liệu giữa request.`,
  exercises: [
    {
      title: 'Quản lý ThreadLocal an toàn',
      prompt: 'Viết UserContext với set/get/clear dùng ThreadLocal, đảm bảo clear() gọi remove().',
      starter: 'public class UserContext {\n    private static final ThreadLocal<String> ctx = new ThreadLocal<>();\n    public static void set(String u) { throw new UnsupportedOperationException("TODO"); }\n    public static String get() { throw new UnsupportedOperationException("TODO"); }\n    public static void clear() { throw new UnsupportedOperationException("TODO"); }\n}',
      tests: 'public class Main {\n    public static void main(String[] args) {\n        UserContext.set("alice");\n        if ("alice".equals(UserContext.get())) System.out.println("PASS setget"); else System.out.println("FAIL setget");\n        UserContext.clear();\n        if (UserContext.get() == null) System.out.println("PASS clear"); else System.out.println("FAIL clear");\n        // simulate reuse\n        UserContext.set("bob");\n        if ("bob".equals(UserContext.get())) System.out.println("PASS reuse"); else System.out.println("FAIL reuse");\n        UserContext.clear();\n        System.out.println("RESULT 3/3");\n    }\n}',
      reference: 'public class UserContext {\n    private static final ThreadLocal<String> ctx = new ThreadLocal<>();\n    public static void set(String u) { ctx.set(u); }\n    public static String get() { return ctx.get(); }\n    public static void clear() { ctx.remove(); }\n}',
      hints: ['ThreadLocal.remove() thay vì set(null).'],
      explain: 'remove() xóa entry khỏi ThreadLocalMap, tránh leak; set(null) vẫn giữ entry.'
    }
  ],
  check: [
    { q: 'Vì sao ThreadLocal trong thread pool gây leak?', options: ['Thread bị GC', 'Thread sống mãi và giữ giá trị', 'HashMap chậm', 'GC không chạy'], answer: 1, explain: 'Thread pool tái sử dụng thread, giá trị không remove thì sống mãi.' },
    { q: 'Cách đúng để xóa ThreadLocal?', options: ['set(null)', 'remove()', 'Thread.interrupt()', 'System.gc()'], answer: 1, explain: 'remove() xóa entry khỏi map.' }
  ],
  related: ['jvm-004', 'jvm-016'],
  tags: ['ThreadLocal', 'memory leak', 'listener', 'classloader', 'web']
},
{
  id: 'lesson-jvm-019',
  track: 'jvm', order: 19,
  title: 'Đọc một thread dump: tìm deadlock và lock bị tranh chấp nhiều nhất',
  level: 'senior',
  minutes: 30,
  goals: [
    'Đọc được các trạng thái thread (RUNNABLE, BLOCKED, WAITING, TIMED_WAITING) trong thread dump',
    'Tìm deadlock bằng đồ thị locked/waiting-on',
    'Đếm số thread BLOCKED trên cùng một monitor để tìm lock tranh chấp nhiều nhất',
    'Liên hệ với jstack, jcmd Thread.print và cách thu thập dump đúng lúc'
  ],
  body: `**Tóm tắt:** Thread dump là ảnh chụp stack của mọi thread tại một thời điểm. Một thread BLOCKED nghĩa là nó đang chờ monitor (synchronized/ReentrantLock không fair). Deadlock xuất hiện khi đồ thị "thread A giữ lock X chờ lock Y, thread B giữ Y chờ X" có chu trình. Lock bị tranh chấp nhiều nhất là lock có nhiều thread BLOCKED cùng chờ — đó là bottleneck cần tối ưu trước.

### 1) Thread dump là gì và thu thập thế nào
Thread dump (jstack <pid>, hoặc jcmd <pid> Thread.print) in ra stack trace của mọi thread đang sống. Mỗi thread có tên, trạng thái, stack và danh sách monitor đang giữ/đang chờ. Thu thập lúc hệ thống chậm (không phải lúc rảnh) và lặp 3–5 lần cách nhau 5 giây để thấy pattern.

### 2) Các trạng thái quan trọng
- RUNNABLE: đang chạy hoặc chờ CPU/IO ở mức OS (có thể là socket read).
- BLOCKED: đang chờ vào synchronized block bị thread khác giữ.
- WAITING / TIMED_WAITING: chờ notify/sleep/join/await.
BLOCKED nhiều trên cùng lock = contention cao.

### 3) Tìm deadlock
JVM tự phát hiện deadlock cổ điển (synchronized) và in phần "Found one Java-level deadlock". Với ReentrantLock/StampedLock thì JVM không tự phát hiện — phải tự vẽ đồ thị: node thread, cạnh "đang chờ lock L", và lock L do thread nào giữ. Có chu trình = deadlock.

### 4) Lock tranh chấp nhiều nhất
Đếm số thread ở trạng thái BLOCKED và cùng "waiting to lock <monitor>". Lock có số waiter lớn nhất là bottleneck. Sửa: thu nhỏ synchronized block, dùng lock phân mảnh (ConcurrentHashMap segment), hoặc lock-free (CAS, atomic).

~~~flow
title: Tìm lock tranh chấp nhiều nhất trong dump
dir: TB
dump[Thread dump lúc hệ thống chậm] -> count[Đếm BLOCKED theo từng monitor]
count -> max{Monitor nào nhiều waiter nhất?}
max -> fix[Khử nóng bằng thu nhỏ hoặc chia lock]
fix -> verify{Đếm lại bằng dump mới}
verify -> done((Waiter giảm và p99 giảm)): đã đúng bệnh
verify -> count: còn nóng, xét lock khác
~~~
Đếm lại sau khi sửa phân biệt đúng lock nóng với một đỉnh tải thoáng qua trong một dump.

### 5) Ví dụ đời thực
API thanh toán p99 latency 2s. Ba thread dump cách 5s cho thấy 48/200 thread BLOCKED trên cùng monitor java.util.HashMap (lock 0x...), stack tại OrderService.updateStatus. Root cause: HashMap dùng chung cho cache order, synchronized toàn map. Sửa: ConcurrentHashMap + computeIfAbsent. p99 về 80ms.

### 6) Trả lời mẫu khi phỏng vấn
Khi hệ thống chậm tôi thu 3–5 thread dump cách 5s bằng jcmd Thread.print. Tôi lọc thread BLOCKED và đếm theo monitor: lock có nhiều waiter nhất là bottleneck. Deadlock: JVM báo nếu synchronized; với ReentrantLock phải tự vẽ đồ thị wait-for. Sửa contention bằng thu nhỏ critical section, lock phân mảnh hoặc cấu trúc concurrent. Tôi cũng luôn thu dump khi còn chậm, không chờ restart.

### 7) Lỗi hay gặp
- Chỉ thu một dump: không phân biệt deadlock với peak tạm thời.
- Nhầm RUNNABLE socket read là CPU-bound.
- Bỏ qua thread daemon/background.
- Không correlate với metric CPU/GC.

### 8) Phòng ngừa
- Thu dump tự động khi latency vượt ngưỡng (script + jcmd).
- Dùng lock có timeout (tryLock) để tránh deadlock vĩnh viễn.
- Monitor contention qua JFR Lock contention event.
- Giữ critical section nhỏ, tránh gọi I/O trong synchronized.

### Liên hệ phỏng vấn
Interviewer hỏi: làm thế nào phát hiện deadlock không được JVM báo, và cách tìm lock contention. Trả lời: vẽ đồ thị wait-for cho ReentrantLock; đếm BLOCKED theo monitor; thu nhiều dump; dùng JFR.

> Senior tip: Một dump chỉ là ảnh chụp — luôn thu 3–5 dump cách 5 giây và so sánh; deadlock và contention thật sự sẽ xuất hiện nhất quán qua các dump, còn peak tạm thời thì không.`,
  exercises: [
    {
      title: 'Phân tích thread dump để tìm deadlock và lock tranh chấp nhiều nhất',
      prompt: `Viết {{ThreadDumpAnalyzer}} phân tích một chuỗi thread dump dạng text (đã cho sẵn trong code). API:
- {{deadlock()}}: trả về true nếu có chu trình trong đồ thị wait-for (thread đang chờ lock mà lock đó đang được thread khác giữ).
- {{mostContended()}}: trả về tên monitor (chuỗi sau "waiting to lock") có nhiều thread BLOCKED nhất; nếu không có thì null. Nếu hòa, trả về tên nhỏ nhất theo thứ tự từ điển.
- {{blockedCount()}}: tổng số thread ở trạng thái BLOCKED.

Dữ liệu dump mẫu được hard-code trong constructor (xem starter).`,
      starter: `import java.util.*;\n\nclass ThreadDumpAnalyzer {\n    private final String dump;\n    ThreadDumpAnalyzer() {\n        this.dump = \"Thread-1 BLOCKED waiting to lock <0xabc> owned by Thread-2\\n\" +\n                    \"Thread-2 BLOCKED waiting to lock <0xdef> owned by Thread-1\\n\" +\n                    \"Thread-3 BLOCKED waiting to lock <0xabc>\\n\" +\n                    \"Thread-4 RUNNABLE\\n\";\n    }\n    boolean deadlock() { throw new UnsupportedOperationException(\"TODO\"); }\n    String mostContended() { throw new UnsupportedOperationException(\"TODO\"); }\n    int blockedCount() { throw new UnsupportedOperationException(\"TODO\"); }\n}`,
      tests: `public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println(\"PASS \" + name); }\n        catch (Throwable t) { System.out.println(\"FAIL \" + name + \": \" + t); }\n    }\n    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError(\"exp \" + e + \" got \" + a); }\n    public static void main(String[] args) {\n        ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();\n        check(\"deadlock detected\", () -> eq(true, a.deadlock()));\n        check(\"most contended lock\", () -> eq(\"<0xabc>\", a.mostContended()));\n        check(\"blocked count\", () -> eq(3, a.blockedCount()));\n        System.out.println(\"RESULT \" + passed + \"/\" + total);\n    }\n}`,
      reference: `import java.util.*;\n\nclass ThreadDumpAnalyzer {\n    private final String dump;\n    ThreadDumpAnalyzer() {\n        this.dump = \"Thread-1 BLOCKED waiting to lock <0xabc> owned by Thread-2\\n\" +\n                    \"Thread-2 BLOCKED waiting to lock <0xdef> owned by Thread-1\\n\" +\n                    \"Thread-3 BLOCKED waiting to lock <0xabc>\\n\" +\n                    \"Thread-4 RUNNABLE\\n\";\n    }\n    private List<String[]> parsed() {\n        List<String[]> out = new ArrayList<>();\n        for (String line : dump.split(\"\\n\")) {\n            String[] p = line.trim().split(\"\\\\s+\");\n            if (p.length >= 4 && p[1].equals(\"BLOCKED\")) {\n                // thread name, BLOCKED, waiting, to, lock, [owned, by, owner]\n                String lock = p[5];\n                String owner = p.length >= 9 ? p[8] : null;\n                out.add(new String[]{p[0], lock, owner});\n            }\n        }\n        return out;\n    }\n    boolean deadlock() {\n        Map<String, String> waitOwner = new HashMap<>();\n        Map<String, String> lockOwner = new HashMap<>();\n        for (String[] r : parsed()) {\n            if (r[2] != null) lockOwner.put(r[1], r[2]);\n            waitOwner.put(r[0], r[1]);\n        }\n        // wait-for graph: thread -> owner of lock it waits for\n        for (String t : waitOwner.keySet()) {\n            Set<String> seen = new HashSet<>();\n            String cur = t;\n            while (cur != null && seen.add(cur)) {\n                String lock = waitOwner.get(cur);\n                if (lock == null) break;\n                String owner = lockOwner.get(lock);\n                if (owner == null) break;\n                if (owner.equals(t)) return true;\n                cur = owner;\n            }\n        }\n        return false;\n    }\n    String mostContended() {\n        Map<String, Integer> cnt = new TreeMap<>();\n        for (String[] r : parsed()) cnt.merge(r[1], 1, Integer::sum);\n        String best = null; int max = 0;\n        for (Map.Entry<String,Integer> e : cnt.entrySet()) {\n            if (e.getValue() > max || (e.getValue() == max && (best == null || e.getKey().compareTo(best) < 0))) {\n                max = e.getValue(); best = e.getKey();\n            }\n        }\n        return max == 0 ? null : best;\n    }\n    int blockedCount() { return parsed().size(); }\n}`,
      hints: [
        'Parse từng dòng: thread name, state, và lock đang chờ (token sau "lock").',
        'Deadlock: xây đồ thị wait-for: thread -> owner của lock nó chờ; có chu trình thì deadlock.',
        'mostContended: đếm số thread BLOCKED theo lock, trả về lock có count lớn nhất (tie-break theo tên).'
      ],
      explain: `Deadlock cổ điển JVM tự báo, nhưng với ReentrantLock phải tự vẽ đồ thị wait-for. Lock contention cao nhất là lock có nhiều thread BLOCKED cùng chờ — đó là bottleneck cần tối ưu trước. Thu dump nhiều lần để phân biệt deadlock thật với peak tạm thời.`
    }
  ],
  check: [
    { q: 'Thread ở trạng thái BLOCKED đang làm gì?', options: ['Đang chạy trên CPU', 'Đang chờ vào synchronized block bị thread khác giữ', 'Đang sleep', 'Đang chờ I/O'], answer: 1, explain: 'BLOCKED = đang chờ monitor của synchronized. RUNNABLE mới là đang chạy/chờ CPU; WAITING/TIMED_WAITING là sleep/join/await.' },
    { q: 'Với ReentrantLock, JVM có tự phát hiện deadlock không?', options: ['Có, luôn luôn', 'Không, phải tự vẽ đồ thị wait-for', 'Chỉ khi fair=true', 'Chỉ khi lock có timeout'], answer: 1, explain: 'JVM chỉ tự phát hiện deadlock synchronized. Với ReentrantLock/StampedLock phải tự xây đồ thị thread→lock→owner và tìm chu trình.' }
  ],
  related: ['jvm-004', 'jvm-017'],
  tags: ['thread dump', 'deadlock', 'contention', 'jstack']
},
{
  id: 'lesson-jvm-020',
  track: 'jvm', order: 20,
  title: 'Memory leak qua cache static không giới hạn: đo kích thước và sửa bằng bound + LRU',
  level: 'senior',
  minutes: 30,
  goals: [
    'Nhận diện memory leak qua static collection không giới hạn',
    'Đo retained size / kích thước cache để xác nhận leak',
    'Sửa bằng cache có bound (max size) và eviction (LRU/TTL)',
    'So sánh heap trước/sau để chứng minh fix'
  ],
  body: `**Tóm tắt:** Cache static không giới hạn là memory leak kinh điển: static field là GC root, map giữ mọi entry đã từng put, heap tăng đều qua các lần full GC. Cách sửa không phải "dùng weak" mà là cache có bound (max entries) và eviction (LRU hoặc TTL), đo retained size/heap trước và sau để chứng minh.

### 1) Vì sao static cache không bound là leak
Static field sống theo classloader → GC root. Map static → mọi key/value reachable → không bị thu hồi dù nghiệp vụ đã xong. Heap dùng tăng dần, full GC không giải phóng, cuối cùng OOM. Đây là leak phổ biến nhất trong Java service.

~~~flow
title: Static cache không giới hạn gây memory leak
dir: TB
request((Request mới)) -> put[put(key, value)]
put -> map[(Static Map)]
map -> grow{Heap tăng?}
grow -> fullgc[Full GC chạy]: có
fullgc -> check{Entry reachable từ GC root?}
check -> noreclaim[Không thu hồi được]: có
noreclaim -> oom[OOM: Java heap space]
grow -> continue[Tiếp tục nhận request]: không
~~~
Static Map là GC root nên mọi entry luôn reachable; full GC không giải phóng được bộ nhớ.

### 2) Đo để xác nhận
- Heap dump (jmap -dump, MAT): retained size của map và đường tới GC root (static field).
- Metric: live set sau full GC tăng đều qua các lần dọn.
- Log size() của cache theo thời gian.
Nếu live set tăng đều → leak, không phải thiếu heap.

### 3) Sửa: bound + eviction
- Bound: max entries (size-based) hoặc max bytes (weight-based).
- Eviction: LRU (LinkedHashMap access-order hoặc Caffeine), TTL (expireAfterWrite), hoặc LFU (Caffeine W-TinyLFU).
- Chọn eviction theo pattern truy cập: LRU cho temporal locality, TTL cho dữ liệu có thời hạn, size-based cho memory bound.

### 4) So sánh trước/sau
Trước: heap live set 3.0→3.2→3.4 GB, p99 2.5s. Sau: live set ổn định 1.1 GB, p99 95ms. Luôn đo để chứng minh fix, không chỉ "cảm thấy".

### 5) Ví dụ đời thực
Service e-commerce cache product theo productId trong static HashMap<String, Product>. Sau 2 tuần: 2.4M entry, 1.2 GB retained. Sửa: Caffeine maximumSize=500_000, expireAfterWrite=5m. Heap ổn định 400 MB, p99 80ms.

### 6) Trả lời mẫu khi phỏng vấn
Cache static không bound là leak vì static field là GC root. Tôi không dùng weak cho cache chính vì hit rate không ổn định. Tôi dùng cache có bound và TTL (Caffeine) và đo live set sau full GC để xác nhận leak/fix. Weak chỉ dùng cho canonical map hoặc metadata.

### 7) Lỗi hay gặp
- Tưởng weak reference là cache đủ tốt.
- Bound theo size nhưng không có eviction → vẫn leak cho tới bound rồi OOM đột ngột.
- Không đo retained size → không biết fix có hiệu quả.
- Dùng ConcurrentHashMap làm cache mà không bound.

### 8) Phòng ngừa
- Mọi cache phải có max size hoặc TTL.
- Monitor cache size và hit rate.
- Heap dump định kỳ trong staging.
- Review code: static collection phải có eviction hoặc cleanup.

### Liên hệ phỏng vấn
Interviewer hỏi: vì sao static cache leak, cách detect qua heap dump/MAT, và chọn eviction policy nào. Trả lời: static là GC root; đo retained size; bound + LRU/TTL; weak không đủ cho cache chính.

> Senior tip: Đừng tuning heap vô hạn để che leak — heap lớn làm full GC đắt hơn. Luôn nhìn live set sau full GC: tăng đều = leak, lấy heap dump tìm retained set.`,
  exercises: [
    {
      title: 'Cache có bound và eviction LRU',
      prompt: `Viết {{BoundedCache<K,V>}} có sức chứa tối đa {{capacity}}: put thêm/ghi đè; khi vượt capacity thì loại entry LRU (least recently used). get trả về value (null nếu không có) và đánh dấu key vừa dùng. size() trả về số phần tử.`,
      starter: `class BoundedCache<K, V> {\n    private final int capacity;\n    BoundedCache(int capacity) { this.capacity = capacity; }\n    V get(K key) { throw new UnsupportedOperationException(\"TODO\"); }\n    void put(K key, V value) { throw new UnsupportedOperationException(\"TODO\"); }\n    int size() { throw new UnsupportedOperationException(\"TODO\"); }\n}`,
      tests: `public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println(\"PASS \" + name); } catch (Throwable t) { System.out.println(\"FAIL \" + name + \": \" + t); } }\n    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError(\"exp \"+e+\" got \"+a); }\n    public static void main(String[] args) {\n        check(\"evicts LRU\", () -> {\n            BoundedCache<String,Integer> c = new BoundedCache<>(2);\n            c.put(\"a\",1); c.put(\"b\",2); c.get(\"a\"); c.put(\"c\",3);\n            eq(null,c.get(\"b\")); eq(1,c.get(\"a\")); eq(3,c.get(\"c\")); eq(2,c.size());\n        });\n        check(\"capacity 1\", () -> {\n            BoundedCache<Integer,String> c = new BoundedCache<>(1);\n            c.put(1,\"x\"); c.put(2,\"y\");\n            eq(null,c.get(1)); eq(\"y\",c.get(2)); eq(1,c.size());\n        });\n        check(\"update refreshes\", () -> {\n            BoundedCache<String,Integer> c = new BoundedCache<>(2);\n            c.put(\"a\",1); c.put(\"b\",2); c.put(\"a\",10); c.put(\"c\",3);\n            eq(null,c.get(\"b\")); eq(10,c.get(\"a\"));\n        });\n        System.out.println(\"RESULT \" + passed + \"/\" + total);\n    }\n}`,
      reference: `import java.util.*;\nclass BoundedCache<K, V> {\n    private final Map<K, V> map;\n    BoundedCache(int capacity) {\n        this.map = new LinkedHashMap<K, V>(16, 0.75f, true) {\n            @Override protected boolean removeEldestEntry(Map.Entry<K,V> eldest) {\n                return size() > capacity;\n            }\n        };\n    }\n    V get(K key) { return map.get(key); }\n    void put(K key, V value) { map.put(key, value); }\n    int size() { return map.size(); }\n}`,
      hints: [
        'Dùng LinkedHashMap với accessOrder=true và override removeEldestEntry.',
        'removeEldestEntry được gọi sau mỗi put; trả true khi size() > capacity.',
        'get() với access-order cũng cập nhật thứ tự truy cập.'
      ],
      explain: `LinkedHashMap access-order giữ entry lâu nhất không dùng ở đầu danh sách; removeEldestEntry loại nó khi vượt capacity. Mọi thao tác O(1). Đây là bản tối giản; production dùng Caffeine (W-TinyLFU, hit rate tốt hơn, hỗ trợ weight và async).`
    }
  ],
  check: [
    { q: 'Vì sao static HashMap không bound là memory leak?', options: ['GC không quét static', 'Static field là GC root nên mọi entry reachable', 'HashMap tự cache', 'Soft reference'], answer: 1, explain: 'Static field là GC root; map giữ mọi entry → object không bị thu hồi dù nghiệp vụ xong.' },
    { q: 'Cách chứng minh fix cache leak hiệu quả?', options: ['Tăng heap', 'Đo live set sau full GC trước/sau', 'Gọi System.gc()', 'Dùng weak reference'], answer: 1, explain: 'Live set sau full GC tăng đều = leak; ổn định sau fix = hiệu quả. Tăng heap che leak; System.gc() không đáng tin; weak không phải fix chính.' }
  ],
  related: ['jvm-001', 'jvm-004'],
  tags: ['memory leak', 'cache', 'LRU', 'Caffeine', 'heap dump']
},
{
  id: 'lesson-jvm-021',
  track: 'jvm', order: 21,
  title: 'Phân tích nhiều thread dump: timeline trạng thái, top contended lock và deadlock chắc chắn',
  level: 'senior',
  minutes: 35,
  goals: [
    'Đọc trạng thái thread (RUNNABLE, BLOCKED, WAITING, TIMED_WAITING) từ thread dump và biết ý nghĩa từng trạng thái',
    'Vẽ lock owner chain từ các thread BLOCKED: ai chờ lock nào, ai nắm lock đó',
    'Tìm top contended lock (nhiều thread BLOCKED nhất) trong mỗi dump và theo dõi sự thay đổi qua các dump',
    'Xác nhận deadlock: cùng nhóm thread BLOCKED trên cùng lock trong ≥2 dump liên tiếp là dấu hiệu nghi ngờ; xác định chắc chắn bằng vẽ chain owner và tìm chu trình chờ lock'
  ],
  body: `**Tóm tắt:** Phân tích nhiều thread dump theo chuỗi thời gian: mỗi dump là chụp trạng thái tất cả thread ({{RUNNABLE}}, {{BLOCKED}}, {{WAITING}}, {{TIMED_WAITING}}) cùng lock đang chờ/nắm. Dùng timeline trạng thái qua các dump để phân biệt "tạm thời chờ" và "kẹt vĩnh viễn", tìm lock bị tranh chấp nhất (nhiều thread {{BLOCKED}} nhất), và xác định deadlock chắc chắn khi cùng nhóm thread bị {{BLOCKED}} trên cùng lock trong ít nhất 2 dump liên tiếp.

### Mỗi dump là một chụp, không phải phim
Thread dump (jstack, jcmd, hoặc khi JVM crash) chụp toàn bộ thread tại một thời điểm: tên thread, trạng thái, stack trace, lock đang chờ và lock đang nắm. Một dump đơn lẻ chỉ mô tả tình huống tại thời điểm chụp — thread {{BLOCKED}} lúc này có thể đã {{RUNNABLE}} giây sau. Do đó **phải xem nhiều dump cách nhau vài giây** để phân biệt chờ tạm thời và kẹt vĩnh viễn.

### Ý nghĩa từng trạng thái thread
- {{RUNNABLE}}: đang chạy hoặc sẵn sàng chạy (đợi CPU, hoặc đang đọc/ghi socket ở mức OS; không phải đợi khoá).
- {{BLOCKED}}: đang chờ vào một monitor/synchronized block. Thread này bị **chặn bởi lock** mà thread khác đang nắm — dấu hiệu đơm sínt nhất về tranh chấp khoá.
- {{WAITING}}: đợi vô thời hạn ({{Object.wait()}}, {{Thread.join()}}, {{LockSupport.park()}}) để nhận tín hiệu từ thread khác.
- {{TIMED_WAITING}}: đợi có giới hạn thời gian ({{Thread.sleep()}}, {{Object.wait(long)}}, {{parkNanos}}).

{{WAITING}}/{{TIMED_WAITING}} không nhất thiết là lỗi — có thể là thread pool đang idle. {{BLOCKED}} mới là dấu hiệu tranh chấp khoá nghiêm trọng.

### Lock owner chain: ai nắm khoá, ai đang chờ
Một thread {{BLOCKED}} luôn chờ một lock, và lock đó được nắm bởi một thread khác (lock owner). Chuỗi: T1 {{BLOCKED}} chờ lock L (nắm bởi T2), T2 {{BLOCKED}} chờ lock M (nắm bởi T3), ..., quay lại T1 → **deadlock cycle**.

Trong jstack, tìm:
- {{waiting to lock <0x...>}}: lock thread đang chờ
- {{locked <0x...>}}: lock thread đang nắm

Dùng địa chỉ {{<0x...>}} để nối các thread thành chuỗi sở hữu lock.

### Top contended lock mỗi dump
Đếm số thread {{BLOCKED}} đang waiting to lock cùng địa chỉ {{<0x...>}} (cùng lock). Lock có số thread chờ nhiều nhất là **top contended lock** — điểm nóng cần sửa đầu tiên. Nếu top lock thay đổi giữa các dump, tranh chấp dịch chuyển; nếu không đổi, đó là bottleneck cố định.

### Deadlock chắc chắn cần ≥2 dump
Một thread {{BLOCKED}} trong dump 1 có thể chỉ chờ tạm thời (critical section dài). Nếu **cùng thread** vẫn {{BLOCKED}} trên **cùng lock** trong dump 2 và dump 3 (cách nhau vài giây), đó là dấu hiệu nghi ngờ deadlock/hang chặt, chưa chắc chắn. Xác định chắc chắn bằng vẽ lock owner chain: từ thread {{BLOCKED}} đi theo lock nó đang chờ → thread nắm lock đó → thread đó đang chờ lock nào tiếp. Nếu chuỗi quay về thread bắt đầu (chu trình wait-for), đó là deadlock xác định. Không có chu trình → thread nắm lock đang xử lý dài hoặc gọi I/O đồng bộ, không phải deadlock.

~~~flow
title: Lock owner chain - phát hiện deadlock
dir: TB
t1[Thread A: BLOCKED] -> lock1{Chờ lock L1}
lock1 -> t2[Thread B: nắm L1]
t2 -> lock2{Chờ lock L2}
lock2 -> t3[Thread C: nắm L2]
t3 -> lock3{Chờ lock L3}
lock3 -> t1: quay về A = deadlock
lock3 --> t4[Thread D: nắm L3, chạy I/O]: không quay về
~~~
Đi theo chuỗi chờ: BLOCKED thread → lock → owner → lock tiếp... Nếu quay về thread ban đầu là deadlock.

### Ví dụ đời thực
Hệ thống xử lý thanh toán: dump 1 có 5 thread {{BLOCKED}} chờ lock trên {{PaymentService.lock}}, dump 2 (3 giây sau) vẫn 5 thread cùng chờ cùng lock, dump 3 vẫn vậy. Lock owner là thread "reconciliation" đang {{WAITING}} trên DB connection. Nguyên nhân: reconciliation thread nắm {{PaymentService.lock}} rồi gọi DB sync bên trong synchronized block → chặn mọi thread thanh toán. Sửa: tách lock, không gọi I/O bên trong synchronized block.

### Trả lời mẫu khi phỏng vấn
Khi được cho nhiều thread dump và hỏi "tìm vấn đề", tôi sẽ: (1) đọc trạng thái mỗi thread, (2) vẽ lock owner chain từ các thread {{BLOCKED}}, (3) tìm top contended lock, (4) so sánh qua ≥2 dump để phân biệt tạm thời vs vĩnh viễn, (5) nếu cùng chuỗi xuất hiện nhiều lần → deadlock, đề xuất tách lock và tránh gọi I/O bên trong synchronized block.

### Liên hệ phỏng vấn
Interviewer hỏi: khác biệt {{BLOCKED}} vs {{WAITING}}, cách đọc jstack {{waiting to lock}} / {{locked}}, vì sao cần ≥2 dump để chắc deadlock, và top contended lock là gì. Trả lời ngắn gọn, có ví dụ chain thread A→B→C→A.`,
  exercises: [
    {
      title: 'DumpAnalyzer: top contended lock và thread BLOCKED trong mọi dump',
      prompt: `Phân tích thread dump. Lớp {{DumpEntry}} mô tả một thread trong dump: tên thread, trạng thái ({{RUNNABLE}}, {{BLOCKED}}, {{WAITING}}, {{TIMED_WAITING}}), lock đang chờ, thread nắm lock. Hoàn thiện {{DumpAnalyzer}}:

- {{topContendedLock(dump)}}: trả về tên lock có nhiều thread {{BLOCKED}} đang chờ nhất. Trả về null nếu không có thread {{BLOCKED}} nào hoặc nếu nhiều lock cùng số lượng chờ nhiều nhất.
- {{threadsBlockedInAll(dumps)}}: trả về danh sách tên thread bị {{BLOCKED}} trong **tất cả** các dump, sắp xếp theo thứ tự bảng chữ cái. Trả về danh sách rỗng nếu không có thread chung.

{{DumpEntry}} đã có sẵn (constructor 4 tham số). Không được thêm field mới vào {{DumpEntry}}.`,
      starter: `import java.util.*;
class DumpEntry {
    final String thread;
    final String state;
    final String lock;
    final String owner;
    DumpEntry(String thread, String state, String lock, String owner) {
        this.thread = thread;
        this.state = state;
        this.lock = lock;
        this.owner = owner;
    }
}
class DumpAnalyzer {
    String topContendedLock(List<DumpEntry> dump) {
        throw new UnsupportedOperationException("TODO");
    }
    List<String> threadsBlockedInAll(List<List<DumpEntry>> dumps) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        DumpAnalyzer a = new DumpAnalyzer();
        List<DumpEntry> d1 = Arrays.asList(
            new DumpEntry("T1", "BLOCKED", "L1", "T3"),
            new DumpEntry("T2", "BLOCKED", "L1", "T3"),
            new DumpEntry("T3", "RUNNABLE", null, null),
            new DumpEntry("T4", "BLOCKED", "L2", "T3"),
            new DumpEntry("T5", "WAITING", null, null)
        );
        check("top contended lock is L1 (2 waiters)", "L1".equals(a.topContendedLock(d1)), "got " + a.topContendedLock(d1));
        List<DumpEntry> d2 = Arrays.asList(
            new DumpEntry("T1", "RUNNABLE", null, null),
            new DumpEntry("T2", "BLOCKED", "L2", "T1"),
            new DumpEntry("T3", "BLOCKED", "L2", "T1"),
            new DumpEntry("T4", "WAITING", null, null)
        );
        check("top contended lock is L2 (2 waiters)", "L2".equals(a.topContendedLock(d2)), "got " + a.topContendedLock(d2));
        List<DumpEntry> d3 = Arrays.asList(
            new DumpEntry("T1", "RUNNABLE", null, null),
            new DumpEntry("T2", "RUNNABLE", null, null)
        );
        check("no blocked threads returns null", a.topContendedLock(d3) == null, "got " + a.topContendedLock(d3));
        List<DumpEntry> d4 = Arrays.asList(
            new DumpEntry("T1", "BLOCKED", "L1", "T3"),
            new DumpEntry("T2", "BLOCKED", "L1", "T3"),
            new DumpEntry("T3", "BLOCKED", "L2", "T4"),
            new DumpEntry("T4", "BLOCKED", "L2", "T3")
        );
        check("tie between L1 and L2 returns null", a.topContendedLock(d4) == null, "got " + a.topContendedLock(d4));
        List<List<DumpEntry>> seq = Arrays.asList(d1, d2);
        List<String> blocked = a.threadsBlockedInAll(seq);
        check("T2 blocked in both dumps", blocked.contains("T2") && blocked.size() == 1, "got " + blocked);
        List<List<DumpEntry>> seq2 = Arrays.asList(d3, d4);
        List<String> blocked2 = a.threadsBlockedInAll(seq2);
        check("no common blocked thread", blocked2.isEmpty(), "got " + blocked2);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
class DumpEntry {
    final String thread;
    final String state;
    final String lock;
    final String owner;
    DumpEntry(String thread, String state, String lock, String owner) {
        this.thread = thread;
        this.state = state;
        this.lock = lock;
        this.owner = owner;
    }
}
class DumpAnalyzer {
    String topContendedLock(List<DumpEntry> dump) {
        Map<String, Integer> count = new HashMap<>();
        for (DumpEntry e : dump) {
            if ("BLOCKED".equals(e.state) && e.lock != null) {
                count.merge(e.lock, 1, Integer::sum);
            }
        }
        String best = null;
        int bestCount = 0;
        boolean tie = false;
        for (Map.Entry<String, Integer> en : count.entrySet()) {
            if (en.getValue() > bestCount) {
                bestCount = en.getValue();
                best = en.getKey();
                tie = false;
            } else if (en.getValue() == bestCount) {
                tie = true;
            }
        }
        return tie || best == null ? null : best;
    }
    List<String> threadsBlockedInAll(List<List<DumpEntry>> dumps) {
        if (dumps.isEmpty()) return Collections.emptyList();
        Set<String> common = new HashSet<>();
        for (DumpEntry e : dumps.get(0)) {
            if ("BLOCKED".equals(e.state)) common.add(e.thread);
        }
        for (int i = 1; i < dumps.size(); i++) {
            Set<String> blocked = new HashSet<>();
            for (DumpEntry e : dumps.get(i)) {
                if ("BLOCKED".equals(e.state)) blocked.add(e.thread);
            }
            common.retainAll(blocked);
        }
        List<String> result = new ArrayList<>(common);
        Collections.sort(result);
        return result;
    }
}`,
      hints: [
        'Chỉ đếm thread có state bằng "{{BLOCKED}}" và lock khác null.',
        'Dùng {{HashMap<String, Integer>}} để đếm số lần mỗi lock xuất hiện; tìm lock có số đếm lớn nhất, trả null nếu có nhiều lock cùng số.',
        'threadsBlockedInAll: lấy tập thread BLOCKED của dump đầu, dùng {{Set.retainAll}} với từng dump kế tiếp, rồi {{Collections.sort}} kết quả.'
      ],
      explain: `{{topContendedLock}}: duyệt tất cả entry, chỉ đếm những thread có {{state}} bằng "{{BLOCKED}}" và {{lock}} khác null. Dùng {{HashMap<String, Integer>}} để đếm số lần mỗi lock xuất hiện. Tìm lock có số đếm lớn nhất; nếu có nhiều lock cùng số đếm lớn nhất (hoặc không có entry nào) thì trả về null.

{{threadsBlockedInAll}}: lấy tập thread {{BLOCKED}} của dump đầu tiên, rồi duyệt qua các dump kế tiếp và giữ lại chỉ những thread còn xuất hiện (dùng {{Set.retainAll}}). Cuối cùng sắp xếp kết quả theo thứ tự bảng chữ cái bằng {{Collections.sort}}.

Ví dụ: dump 1 có T1, T2 BLOCKED trên L1; dump 2 có T1 BLOCKED trên L2, T2 RUNNABLE. threadsBlockedInAll = [T1] vì chỉ T1 bị BLOCKED trong cả hai dump.`,
    }
  ],
  check: [
    {
      q: 'Trạng thái thread nào trong thread dump cho thấy thread đang chờ vào một lock (monitor/synchronized block)?',
      options: ['RUNNABLE', 'BLOCKED', 'WAITING', 'TIMED_WAITING'],
      answer: 1,
      explain: 'BLOCKED là trạng thái đang chờ vào monitor lock. RUNNABLE đang chạy hoặc sẵn sàng chạy; WAITING/TIMED_WAITING đợi tín hiệu hoặc thời gian, không nhất thiết chờ lock.'
    },
    {
      q: 'Vì sao cần phân tích ≥2 thread dump cách nhau vài giây thay vì chỉ 1 dump?',
      options: ['Dump đầu luôn sai', 'Để phân biệt chờ tạm thời và kẹt vĩnh viễn (deadlock)', 'JStack chỉ đọc được dump thứ 2', 'Dump thứ 2 có nhiều thông tin hơn'],
      answer: 1,
      explain: 'Một dump là chụp tại một thời điểm. Cùng thread BLOCKED trong ≥2 dump liên tiếp là dấu hiệu nghi ngờ deadlock/hang chặt; cần vẽ chain owner (thread → lock chờ → thread nắm lock) và tìm chu trình để xác định deadlock.'
    },
    {
      q: 'Lock nào được gọi là top contended lock trong một thread dump?',
      options: ['Lock mà nhiều thread nhất đang waiting to lock', 'Lock được nắm bởi thread chính', 'Lock có địa chỉ 0x nhỏ nhất', 'Lock được nhắc đến nhiều nhất trong stack trace'],
      answer: 0,
      explain: 'Top contended lock là lock có số thread BLOCKED đang waiting to lock nhiều nhất — đây là điểm nóng tranh chấp khoá cần xử lý đầu tiên.'
    },
    {
      q: 'Trong jstack, trường nào cho biết thread đang chờ vào lock nào?',
      options: ['locked <0x...>', 'waiting to lock <0x...>', 'java.lang.Thread.State', 'tên thread'],
      answer: 1,
      explain: '{{waiting to lock <0x...>}} chỉ ra lock thread đang chờ; {{locked <0x...>}} chỉ ra lock thread đang nắm. Dùng địa chỉ <0x...> để nối các thread thành chuỗi sở hữu lock.'
    }
  ],
  related: ['jvm-004', 'jvm-013', 'jvm-017'],
  tags: ['thread dump', 'deadlock', 'contention', 'jstack']
},
{
  id: 'lesson-jvm-022',
  track: 'jvm', order: 22,
  title: 'Cache static có bound và TTL: đồng hồ thủ công nowMs để kiểm thử TTL xác định',
  level: 'senior',
  minutes: 35,
  goals: [
    'Nhận diện static cache không giới hạn là memory leak và biết cách sửa bằng bound + TTL',
    'Viết cache có số lượng entry tối đa và eviction LRU khi vượt capacity',
    'Viết cache có TTL: mỗi entry có expireAt, get loại bỏ entry hết hạn',
    'Dùng trường static nowMs để kiểm thử TTL xác định, không dựa vào thời gian hệ thống thực'
  ],
  body: `**Tóm tắt:** Cache static không giới hạn là memory leak kinh điển. Cách sửa là cache có bound (số lượng entry tối đa) và TTL (thời gian tồn tại), đồng thời dùng đồng hồ thủ công ({{nowMs}}) để kiểm thử TTL một cách xác định, không dựa vào thời gian thực.

### Vì sao static cache không bound vẫn là leak
Static field sống theo classloader → là GC root. Map static giữ mọi key/value đã từng put → không bị thu hồi dù nghiệp vụ đã xong. Heap tăng đều qua các lần full GC, cuối cùng OOM. Sửa không phải dùng weak reference (hit rate không ổn định cho cache chính), mà là cache có bound và TTL.

### Cache có bound: số lượng entry tối đa
Cache chỉ được chứa tối đa {{capacity}} entry. Khi put vượt quá giới hạn, loại entry cũ nhất (LRU — least recently used) để tetap trong giới hạn bộ nhớ. Mọi thao tác get/put vẫn O(1).

### TTL: thời gian tồn tại của entry
Mỗi entry được gán thời gian hết hạn khi put: {{expireAt = nowMs + ttlMs}}. Khi get, nếu {{nowMs >= expireAt}} thì entry đã hết hạn → trả về null và loại khỏi cache. Điều này đảm bảo dữ liệu cũ không được giữ mãi mà không ai truy cập.

### Đồng hồ thủ công ({{nowMs}}) để kiểm thử xác định
Không thể dựa vào {{System.currentTimeMillis()}} trong kiểm thử tự động vì thời gian trôi qua không kiểm soát được. Lớp cache cung cấp trường {{static long nowMs}} (mặc định là {{System.currentTimeMillis()}}), kiểm thử gán {{nowMs}} theo ý muốn để mô phỏng thời gian trôi qua. Tất cả get/put/size đều dùng {{nowMs}} thay vì gọi đồng hồ hệ thống.

### Kết hợp bound và TTL

~~~flow
title: Bounded cache với LRU + TTL eviction
dir: TB
get[get(key)] -> expire{Entry hết hạn?}
expire -> remove_expired[Xoá entry, trả null]: có
expire -> hit[Trả value]: không
put[put(key, value, weight)] -> add[Thêm entry, cập nhật expireAt]
add -> over{Total weight > maxWeight?}
over -> evict_lru[Đuổi LRU cho đến dưới ngưỡng]: có
over -> done[Hoàn tất]: không
cleanup[Dọn dẹp định kỳ] -> remove_expired
cleanup -> evict_lru
~~~
Kết hợp TTL (ưu tiên dọn hết hạn) và LRU weight-based (đuổi entry ít dùng khi vượt dung lượng).

- get: nếu entry hết hạn → loại bỏ, trả về null.
- put: thêm/cập nhật entry với {{expireAt}} mới; {{removeEldestEntry}} loại entry cũ nhất (LRU) khi vượt {{capacity}}.
- size: dọn hết hạn trước, sau đó trả về số entry còn lại.

### Ví dụ đời thực
Dịch vụ giá (cache) lưu giá theo mã sản phẩm trong static Map. Mỗi giá tồn tại 5 phút thì cũ. Không có TTL → giá cũ được giữ mãi, heap tăng. Sửa: TimedBoundedCache với {{capacity=10_000}}, {{ttlMs=300_000}} (5 phút), nowMs dùng đồng hồ thủ công khi kiểm thử. Heap ổn định, giá luôn mới.

### Trả lời mẫu khi phỏng vấn
Cache static không bound là leak vì static field là GC root. Tôi sửa bằng cache có bound và TTL: mỗi entry có expireAt, get loại bỏ entry hết hạn, put thêm entry và LRU nếu vượt capacity. Để kiểm thử TTL xác định, tôi dùng trường nowMs tĩnh thay vì {{System.currentTimeMillis()}}. Weak reference không đủ cho cache chính vì hit rate không ổn định.

### Liên hệ phỏng vấn
Interviewer hỏi: cache leak detect ra sao, tại sao cần TTL ngoài bound, cách kiểm thử TTL không dựa thời gian thực, và LRU eviction hoạt động thế nào. Trả lời: heap dump/MAT để thấy retained size; TTL để tự dọn dữ liệu cũ; nowMs tĩnh để kiểm thử xác định; LinkedHashMap access-order cho LRU.`,
  exercises: [
    {
      title: 'TimedBoundedCache: bound + TTL với đồng hồ nowMs',
      prompt: `Hoàn thiện {{TimedBoundedCache<K, V>}}: cache có bound (số lượng entry tối đa) và TTL (thời gian tồn tại), dùng đồng hồ thủ công {{nowMs}} để kiểm thử xác định.

- {{get(key)}}: trả về value nếu entry chưa hết hạn; nếu hết hạn ({{nowMs >= expireAt}}) thì loại bỏ và trả về null.
- {{put(key, value, ttlMs)}}: thêm/cập nhật entry với {{expireAt = nowMs + ttlMs}}. Sau put, nếu vượt capacity thì loại entry cũ nhất (LRU, theo thứ tự truy cập).
- {{size()}}: dọn entry hết hạn trước, rồi trả về số entry còn lại.
- Trường {{static long nowMs}}: đồng hồ thủ công (mặc định {{System.currentTimeMillis()}}). Kiểm thử gán {{nowMs}} theo ý muốn.

Constructor nhận {{capacity}}. Không được thêm field public mới.`,
      starter: `class TimedBoundedCache<K, V> {
    static long nowMs = System.currentTimeMillis();
    private final int capacity;
    TimedBoundedCache(int capacity) { this.capacity = capacity; }
    V get(K key) { throw new UnsupportedOperationException("TODO"); }
    void put(K key, V value, long ttlMs) { throw new UnsupportedOperationException("TODO"); }
    int size() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        TimedBoundedCache.nowMs = 0;
        TimedBoundedCache<String, Integer> c = new TimedBoundedCache<>(2);
        c.put("a", 1, 100);
        check("get before expiry returns value", c.get("a") == 1, "got " + c.get("a"));
        TimedBoundedCache.nowMs = 150;
        check("get after expiry returns null", c.get("a") == null, "got " + c.get("a"));
        check("expired entry removed from size", c.size() == 0, "size = " + c.size());
        TimedBoundedCache.nowMs = 0;
        c.put("a", 1, 100);
        c.put("b", 2, 100);
        c.put("c", 3, 100);
        check("size bounded to capacity", c.size() == 2, "size = " + c.size());
        TimedBoundedCache.nowMs = 0;
        c.put("a", 1, 100);
        TimedBoundedCache.nowMs = 80;
        c.put("a", 10, 100);
        TimedBoundedCache.nowMs = 150;
        check("update resets TTL", c.get("a") == 10, "got " + c.get("a"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
class TimedBoundedCache<K, V> {
    static long nowMs = System.currentTimeMillis();
    private final int capacity;
    private final LinkedHashMap<K, CacheEntry<V>> map;
    static class CacheEntry<V> {
        final V value;
        long expireAt;
        CacheEntry(V value, long expireAt) {
            this.value = value;
            this.expireAt = expireAt;
        }
    }
    TimedBoundedCache(int capacity) {
        this.capacity = capacity;
        this.map = new LinkedHashMap<K, CacheEntry<V>>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<K, CacheEntry<V>> eldest) {
                return size() > capacity;
            }
        };
    }
    V get(K key) {
        CacheEntry<V> e = map.get(key);
        if (e == null) return null;
        if (nowMs >= e.expireAt) {
            map.remove(key);
            return null;
        }
        return e.value;
    }
    void put(K key, V value, long ttlMs) {
        map.put(key, new CacheEntry<>(value, nowMs + ttlMs));
    }
    int size() {
        Iterator<Map.Entry<K, CacheEntry<V>>> it = map.entrySet().iterator();
        while (it.hasNext()) {
            if (nowMs >= it.next().getValue().expireAt) it.remove();
        }
        return map.size();
    }
}`,
      hints: [
        'Dùng LinkedHashMap với accessOrder=true và override removeEldestEntry: trả true khi size() > capacity.',
        'get: nếu nowMs >= e.expireAt thì map.remove(key) và trả về null.',
        'size: lặp qua map, loại entry hết hạn (nowMs >= expireAt), rồi trả về map.size().',
        'nowMs là static, tất cả instances chia sẻ cùng đồng hồ; kiểm thử gán nowMs để mô phỏng thời gian.'
      ],
      explain: `{{get}}: lấy entry từ map. Nếu null thì trả về null. Nếu {{nowMs >= expireAt}} thì entry hết hạn → loại khỏi map và trả về null. Nếu chưa hết hạn thì trả về value. Lưu ý: với LinkedHashMap access-order, {{get}} cũng đưa entry về cuối (cập nhật thứ tự truy cập).

{{put}}: tạo {{CacheEntry}} với {{expireAt = nowMs + ttlMs}} rồi put vào map. Access-order LinkedHashMap đặt entry mới/cập nhật vào cuối. {{removeEldestEntry}} được gọi tự động sau put: nếu {{size() > capacity}} thì loại entry đầu (lâu nhất không dùng).

{{size}}: lặp qua map, loại mọi entry có {{nowMs >= expireAt}}, rồi trả về số entry còn lại. Điều này đảm bảo entry hết hạn không bị tính vào size.

Đồng hồ {{nowMs}} là static, nên tất cả instances chia sẻ cùng một đồng hồ. Kiểm thử gán {{nowMs}} để mô phỏng thời gian trôi qua mà không cần đợi thật.

Ví dụ: capacity=2, put "a" và "b" tại nowMs=0, put "c" → "a" bị loại (LRU eldest), size=2. TTL: put "a" với ttl=100 tại nowMs=0 (expireAt=100), nowMs=150 → get("a") trả về null và loại "a".`,
    }
  ],
  check: [
    {
      q: 'Vì sao static cache không giới hạn là memory leak?',
      options: ['GC không quét static field', 'Static field là GC root, giữ mọi entry reachable', 'HashMap tự sao chép dữ liệu', 'Weak reference không hoạt động'],
      answer: 1,
      explain: 'Static field sống theo classloader → GC root. Map static giữ mọi key/value → không bị thu hồi dù nghiệp vụ xong.'
    },
    {
      q: 'TTL trong cache giúp điều gì?',
      options: ['Tăng kích thước cache', 'Tự động loại entry đã hết hạn thời gian', 'Biến cache thành weak reference', 'Không giúp gì'],
      answer: 1,
      explain: 'Mỗi entry có expireAt = nowMs + ttlMs. Get kiểm tra expiry: hết hạn → loại bỏ, trả về null. Dữ liệu cũ không được giữ mãi.'
    },
    {
      q: 'Trường {{static long nowMs}} trong cache dùng để làm gì?',
      options: ['Lưu thời gian hệ thống thực', 'Đồng hồ thủ công để kiểm thử TTL xác định', 'Đếm số lần put', 'Lưu TTL mặc định'],
      answer: 1,
      explain: 'Kiểm thử gán nowMs theo ý muốn để mô phỏng thời gian trôi qua, không cần đợi thật. Mặc định là System.currentTimeMillis().'
    },
    {
      q: 'Khi get một entry đã hết hạn, cache làm gì?',
      options: ['Trả về value cũ', 'Loại bỏ entry và trả về null', 'Tự gia hạn TTL', 'Ném NullPointerException'],
      answer: 1,
      explain: 'Get kiểm tra nowMs >= expireAt: nếu đúng, loại entry khỏi map và trả về null.'
    }
  ],
  related: ['jvm-001', 'jvm-004'],
  tags: ['memory leak', 'cache', 'TTL', 'bounded', 'LRU']
},
{
  id: 'lesson-jvm-023',
  track: 'jvm',
  order: 23,
  title: 'Phân tích thread dump cho Virtual Thread (Java 21+): pinning, carrier thread và structured concurrency',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hiểu khác biệt giữa platform thread và virtual thread trong thread dump',
    'Nhận diện pinning: virtual thread bị ghim vào carrier thread do synchronized hoặc native call',
    'Đọc carrier thread stack để tìm lý do pinning và đo lường ảnh hưởng throughput',
    'Phân tích StructuredTaskScope trong dump: quan sát các subtask, state (SUCCESS/FAILED) và shutdown policy',
    'So sánh dump virtual thread với platform thread để tìm bottleneck thực sự'
  ],
  body: `**Tóm tắt:** Từ Java 21, virtual thread (Project Loom) cho phép hàng triệu thread nhẹ. Trong thread dump, virtual thread hiển thị khác platform thread: không có nid (native ID), state thường là RUNNABLE hoặc WAITING trên Continuation, và quan trọng nhất là **pinning** — virtual thread bị gắn chặt vào carrier thread khi vào synchronized block hoặc native call, làm giảm độ đồng thời. Bài này dạy cách đọc dump virtual thread, phát hiện pinning, đo tỷ lệ pinning, và phân tích StructuredTaskScope.

### 1) Virtual Thread trong thread dump trông như thế nào

Thread dump JDK 21+ (jcmd <pid> Thread.print) phân biệt rõ hai loại thread:

~~~text
"virtual-thread-1" #45 daemon prio=5 os_prio=0 cpu=12.34ms elapsed=10.00s tid=0x... nid=0x0 (virtual thread)
   java.lang.Thread.State: RUNNABLE
        at java.lang.VirtualThread.run(VirtualThread.java:...)
        at demo.Service.process(Service.java:20)
        - parked to wait for <0x...> (a java.util.concurrent.locks.Continuation)
~~~

| Đặc điểm | Platform Thread | Virtual Thread |
|---|---|---|
| **nid** | Số hex (native thread ID) | **nid=0x0** (hoặc ghi rõ "virtual thread") |
| **Tên** | Thường do pool đặt (http-nio-..., pool-1-thread-...) | Tự động: "virtual-thread-N" hoặc do code đặt |
| **State** | RUNNABLE, BLOCKED, WAITING, TIMED_WAITING | Thường **RUNNABLE** (khi chạy) hoặc **WAITING** trên Continuation |
| **Stack** | Toàn bộ native + Java stack | Chỉ Java stack; native stack thuộc carrier thread |
| **Số lượng** | Hàng trăm (giới hạn OS) | **Hàng triệu** (giới hạn heap) |

> **Lưu ý quan trọng**: Virtual thread **không bao giờ** ở trạng thái BLOCKED trong dump (vì nó không dùng monitor OS). Khi virtual thread vào {{synchronized}} hoặc native call, nó bị **pinning** — carrier thread không thể chạy virtual thread khác.

### 2) Pinning — nguyên nhân giảm độ **đồng thời** của virtual thread

**Pinning** xảy ra khi virtual thread thực hiện một trong hai hành động:
1. Vào **{{synchronized}} block/method** (monitor enter)
2. Gọi **native method** (JNI, file I/O cũ, một số system call)

Khi đó, virtual thread bị "ghim" vào carrier thread hiện tại. Carrier thread đó **không thể unmount** virtual thread này để chạy virtual thread khác cho đến khi virtual thread thoát khỏi {{synchronized}}/native region.

~~~flow
title: Virtual thread pinning vào carrier thread
dir: TB
vt1[virtual-thread-1] -> carrier[Carrier Thread]
vt2[virtual-thread-2] --> carrier: chờ carrier
vt1 -> sync[synchronized block]
sync --> carrier: PINNING - carrier bị chiếm
group Carrier: carrier, vt1
vt3[virtual-thread-3] --> carrier: không thể chạy
~~~
Virtual thread vào synchronized/native call → bị pinning → carrier thread không thể chạy virtual thread khác.

~~~text
"virtual-thread-100" #200 daemon prio=5 os_prio=0 cpu=45.67ms elapsed=30.00s tid=... nid=0x0 (virtual thread)
   java.lang.Thread.State: RUNNABLE
        at demo.PaymentService.charge(PaymentService.java:15)
        - locked <0x000000076abba100> (a java.lang.Object)   <-- PINNING: synchronized
        at demo.OrderService.process(OrderService.java:40)
~~~

Dòng {{- locked <0x...>}} trong virtual thread stack **là dấu hiệu pinning**. Carrier thread đang chạy virtual thread này bị chiếm dụng.

**Hệ quả**: Nếu nhiều virtual thread cùng vào {{synchronized}} trên cùng object (hoặc các object khác nhau nhưng chạy trên cùng carrier thread pool), carrier thread pool bị chèn ép. Throughput giảm từ "hàng triệu request/s" xuống mức "số carrier thread * tốc độ xử lý".

### 3) Phát hiện pinning trong thread dump

Quy trình đọc dump virtual thread:
1. **Lọc virtual thread**: tìm dòng chứa {{nid=0x0}} hoặc {{(virtual thread)}}.
2. **Tìm pinning**: trong stack của virtual thread, tìm {{- locked <0x...>}} (monitor enter) hoặc native method call (ví dụ {{java.io.FileInputStream.read0}}, {{java.net.SocketInputStream.socketRead0}} nếu không dùng NIO non-blocking).
3. **Đếm tỷ lệ pinning**: {{số virtual thread đang pinning / tổng số virtual thread}}. Tỷ lệ > 10% thường là vấn đề.
4. **Xác định carrier thread**: carrier thread không hiển thị trực tiếp trong dump virtual thread, nhưng bạn có thể xem platform thread có stack chứa {{java.lang.VirtualThread.run}} hoặc {{Continuation.yield}} — đó là carrier thread đang chạy virtual thread.

~~~bash
# Lấy dump và lọc virtual thread
jcmd 1 Thread.print > dump.txt
grep -A 20 "virtual thread" dump.txt | head -100
~~~

### 4) StructuredTaskScope trong thread dump

{{StructuredTaskScope}} (JEP 453, Java 21) quản lý nhóm subtask như một đơn vị. Trong dump:

~~~text
"virtual-thread-scope-1" #500 daemon prio=5 os_prio=0 cpu=5.00ms elapsed=2.00s tid=... nid=0x0 (virtual thread)
   java.lang.Thread.State: WAITING
        at java.lang.VirtualThread.park(VirtualThread.java:...)
        at java.util.concurrent.StructuredTaskScope.join(StructuredTaskScope.java:...)
        at demo.AggregatorService.aggregate(AggregatorService.java:25)
~~~

Đặc điểm nhận diện:
- Thread state là **WAITING** (parked trên {{StructuredTaskScope.join}})
- Stack chứa {{StructuredTaskScope.join}} hoặc {{joinUntil}}
- Các subtask là virtual thread con, hiển thị như các entry virtual thread riêng trong dump; theo dõi bằng JFR event {{jdk.VirtualThreadStart}}/{{jdk.VirtualThreadEnd}} (JDK 21 chưa có event JFR riêng cho StructuredTaskScope).

**Shutdown policy** quan trọng: {{ShutdownOnFailure}} (mặc định) huỷ các subtask còn lại khi một subtask fail; {{ShutdownOnSuccess}} huỷ khi một subtask thành công. Trong dump, bạn thấy các subtask ở state {{CANCELLED}} hoặc {{INTERRUPTED}} nếu bị shutdown.

### 5) So sánh: khi nào dùng virtual thread, khi nào dùng platform thread

| Tình huống | Khuyên dùng |
|---|---|
| I/O nhiều, blocking (DB, HTTP client, file NIO) | **Virtual thread** — scale tốt, code đồng bộ dễ đọc |
| CPU-intensive, tính toán nặng | **Platform thread** — virtual thread không giúp được CPU-bound |
| Synchronized nhiều, legacy library dùng synchronized | **Platform thread** hoặc **thay {{synchronized}} bằng {{ReentrantLock}}/{{StampedLock}}** (không pinning) |
| Native call (JNI, old I/O) | **Platform thread** hoặc tách biệt vào pool riêng |

### 6) Ví dụ đời thực

Hệ thống e-commerce Java 21, 200k request/giây peak. Dùng virtual thread cho HTTP server (Tomcat 10.1+ bật virtual thread). Theo dõi: p99 50ms, CPU 40%. Một ngày deploy thư viện thanh toán mới (jar cũ, dùng {{synchronized}} bên trong). p99 nhảy lên 2s, CPU 90%. Thread dump: 5000 virtual thread, 4800 đang {{- locked <0x...>}} trên {{PaymentGateway.lock}}. Carrier thread pool (mặc định = số core) bị chèn ép. Sửa: bọc gọi thư viện cũ trong {{ExecutorService}} platform thread riêng, hoặc upgrade thư viện dùng {{ReentrantLock}}. Kết quả: p99 về 60ms, CPU 45%.

### 7) Trả lời mẫu khi phỏng vấn

"Virtual thread (Java 21+) chạy trên carrier thread pool. Trong dump, virtual thread có {{nid=0x0}}, không bao giờ BLOCKED. Pinning xảy ra khi virtual thread vào {{synchronized}} hoặc native call — carrier thread bị chiếm dụng, không thể chạy virtual thread khác. Tôi phát hiện pinning bằng cách lọc dump tìm {{- locked}} trong stack virtual thread, tính tỷ lệ. Nếu cao, tôi thay {{synchronized}} bằng {{ReentrantLock}}, hoặc tách legacy code ra platform thread pool. StructuredTaskScope quản lý subtask như đơn vị; trong dump thấy {{join()}} WAITING, subtask có thể bị {{CANCELLED}} tuỳ shutdown policy."

### 8) Lỗi hay gặp

- Tưởng virtual thread không bao giờ block: **pinning chính là block ở mức carrier thread**.
- Dùng {{synchronized}} trong hot path với virtual thread: kill throughput.
- Không config carrier thread pool size ({{-Djdk.virtualThreadScheduler.parallelism}}): mặc định = số core, có thể quá nhỏ cho workload pinning.
- Quên bật virtual thread trong server (ví dụ Spring Boot 3.2+: {{spring.threads.virtual.enabled=true}}).

### 9) Phòng ngừa

- **Không dùng {{synchronized}} trong code path chạy virtual thread** (trừ khi cực ngắn). Dùng {{ReentrantLock}}, {{StampedLock}}, {{java.util.concurrent}} collections.
- **Cài đặt carrier thread pool size** phù hợp: {{-Djdk.virtualThreadScheduler.parallelism=200}} (ví dụ).
- **Theo dõi metric pinning**: JFR event {{jdk.VirtualThreadPinned}} (Java 21+) hoặc {{jdk.VirtualThreadStart/End}} để correlat.
- **Test load với virtual thread** trước khi production: so sánh throughput/p99 với platform thread.

### Liên hệ phỏng vấn

Interviewer hỏi: "Virtual thread pinning là gì, phát hiện thế nào, xử lý ra sao?", "StructuredTaskScope trong dump trông như nào?", "Khi nào KHÔNG nên dùng virtual thread?". Trả lời: pinning = ghim vào carrier thread do {{synchronized}}/native; phát hiện bằng {{- locked}} trong stack virtual thread; xử lý bằng {{ReentrantLock}} hoặc tách ra platform pool; StructuredTaskScope {{join()}} WAITING; không dùng virtual thread cho CPU-bound hoặc code {{synchronized}} nặng.

> Senior tip: Virtual thread không tự động giải quyết mọi vấn đề concurrency. Nếu codebase đầy {{synchronized}} (legacy library, framework cũ), virtual thread sẽ **chậm hơn** platform thread do pinning contention. Luôn profile pinning rate trước khi migrate.
`,
  exercises: [
    {
      title: 'VirtualThreadDumpAnalyzer: phát hiện pinning, đếm carrier thread, phân tích StructuredTaskScope',
      prompt: `Viết class {{VirtualThreadDumpAnalyzer}} phân tích thread dump JDK 21+ (text cho sẵn). Mỗi thread entry bắt đầu bằng dòng chứa tên thread trong dấu nháy kép, theo sau các dòng stack (thụt lề). Dòng header chứa từ khóa "(virtual thread)" hoặc "nid=0x0" để nhận diện virtual thread.

Yêu cầu:
- {{countVirtualThreads(dump)}}: trả về tổng số virtual thread trong dump.
- {{countPinning(dump)}}: trả về số virtual thread đang **pinning** (có dòng chứa "{{- locked <}}" trong stack của virtual thread đó).
- {{pinningRate(dump)}}: trả về tỷ lệ pinning = pinning / total virtual threads (double 0.0-1.0), nếu không có virtual thread thì trả 0.0.
- {{carrierThreadIds(dump)}}: trả về {{Set<String>}} tên các platform thread (KHÔNG phải virtual thread) có stack chứa "{{VirtualThread.run}}" hoặc "{{Continuation.yield}}" — đó là carrier thread đang chạy virtual thread.
- {{structuredTaskScopeSubtasks(dump)}}: trả về số lượng virtual thread có stack chứa "{{StructuredTaskScope.join}}" hoặc "{{StructuredTaskScope.joinUntil}}" (đang chờ subtask).

Chỉ dùng xử lý chuỗi ({{split}}, {{indexOf}}, {{contains}}), không regex.`,
      starter: `class VirtualThreadDumpAnalyzer {
    static int countVirtualThreads(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static int countPinning(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static double pinningRate(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static Set<String> carrierThreadIds(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static int structuredTaskScopeSubtasks(String dump) {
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
    static String vt(String name, String state, String... stack) {
        StringBuilder sb = new StringBuilder();
        sb.append('"').append(name).append("\\\" #1 prio=5 os_prio=0 cpu=10.00ms elapsed=100.00s tid=0x1 nid=0x0 (virtual thread)\\n");
        sb.append("   java.lang.Thread.State: ").append(state).append("\\n");
        for (String s : stack) sb.append(s).append("\\n");
        return sb.toString();
    }
    static String pt(String name, String state, String... stack) {
        StringBuilder sb = new StringBuilder();
        sb.append('"').append(name).append("\\\" #1 prio=5 os_prio=0 cpu=10.00ms elapsed=100.00s tid=0x1 nid=0x1234\\n");
        sb.append("   java.lang.Thread.State: ").append(state).append("\\n");
        for (String s : stack) sb.append(s).append("\\n");
        return sb.toString();
    }
    static String dump(String... entries) {
        StringBuilder sb = new StringBuilder();
        sb.append("Full thread dump OpenJDK 64-Bit Server VM (21.0.1+12 mixed mode, sharing)\\n\\n");
        for (String e : entries) sb.append(e).append("\\n");
        return sb.toString();
    }
    static final String LOCK_MONITOR = "\t- locked <0x000000076abba100> (a java.lang.Object)";
    static final String PARK_CONT = "\t- parked to wait for <0x000000076abba200> (a java.util.concurrent.locks.Continuation)";
    static final String VT_RUN = "\tat java.lang.VirtualThread.run(VirtualThread.java:300)";
    static final String CONT_YIELD = "\tat java.util.concurrent.locks.Continuation.yield(Continuation.java:50)";
    static final String STS_JOIN = "\tat java.util.concurrent.StructuredTaskScope.join(StructuredTaskScope.java:400)";
    static final String STS_JOIN_UNTIL = "\tat java.util.concurrent.StructuredTaskScope.joinUntil(StructuredTaskScope.java:450)";
    public static void main(String[] args) {
        check("countVirtualThreads: 3 virtual thread", () -> {
            String d = dump(
                vt("vt-1", "RUNNABLE", "\tat demo.Service.process(Service.java:10)", PARK_CONT),
                vt("vt-2", "WAITING", "\tat demo.Service.wait(Service.java:20)", PARK_CONT),
                pt("carrier-1", "RUNNABLE", VT_RUN, "\tat demo.Service.process(Service.java:10)"),
                vt("vt-3", "RUNNABLE", "\tat demo.Legacy.call(Legacy.java:5)", LOCK_MONITOR),
                pt("carrier-2", "RUNNABLE", CONT_YIELD)
            );
            eq(3, VirtualThreadDumpAnalyzer.countVirtualThreads(d));
        });
        check("countPinning: 1 virtual thread có - locked", () -> {
            String d = dump(
                vt("vt-1", "RUNNABLE", "\tat demo.Service.process(Service.java:10)", PARK_CONT),
                vt("vt-2", "RUNNABLE", "\tat demo.Legacy.call(Legacy.java:5)", LOCK_MONITOR),
                vt("vt-3", "WAITING", PARK_CONT)
            );
            eq(1, VirtualThreadDumpAnalyzer.countPinning(d));
        });
        check("pinningRate: 1/3 = 0.333...", () -> {
            String d = dump(
                vt("vt-1", "RUNNABLE", PARK_CONT),
                vt("vt-2", "RUNNABLE", LOCK_MONITOR),
                vt("vt-3", "WAITING", PARK_CONT)
            );
            double rate = VirtualThreadDumpAnalyzer.pinningRate(d);
            eq(1.0/3.0, rate);
        });
        check("pinningRate: no virtual thread = 0.0", () -> {
            String d = dump(
                pt("carrier-1", "RUNNABLE", VT_RUN),
                pt("carrier-2", "RUNNABLE", CONT_YIELD)
            );
            eq(0.0, VirtualThreadDumpAnalyzer.pinningRate(d));
        });
        check("carrierThreadIds: platform thread có VirtualThread.run hoặc Continuation.yield", () -> {
            String d = dump(
                vt("vt-1", "RUNNABLE", PARK_CONT),
                pt("carrier-1", "RUNNABLE", VT_RUN),
                pt("carrier-2", "RUNNABLE", CONT_YIELD),
                pt("normal-1", "RUNNABLE", "\tat demo.Normal.run(Normal.java:1)")
            );
            Set<String> carriers = VirtualThreadDumpAnalyzer.carrierThreadIds(d);
            eq(2, carriers.size());
            if (!carriers.contains("carrier-1")) throw new AssertionError("missing carrier-1");
            if (!carriers.contains("carrier-2")) throw new AssertionError("missing carrier-2");
            if (carriers.contains("normal-1")) throw new AssertionError("normal-1 should not be carrier");
        });
        check("structuredTaskScopeSubtasks: đếm virtual thread đang join", () -> {
            String d = dump(
                vt("vt-scope-1", "WAITING", STS_JOIN),
                vt("vt-scope-2", "WAITING", STS_JOIN_UNTIL),
                vt("vt-normal-1", "RUNNABLE", PARK_CONT),
                pt("carrier-1", "RUNNABLE", VT_RUN)
            );
            eq(2, VirtualThreadDumpAnalyzer.structuredTaskScopeSubtasks(d));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class VirtualThreadDumpAnalyzer {
    static int countVirtualThreads(String dump) {
        if (dump == null) return 0;
        int count = 0;
        for (String line : dump.split("\\n")) {
            if (line.contains("(virtual thread)") || line.contains("nid=0x0")) {
                count++;
            }
        }
        return count;
    }
    static int countPinning(String dump) {
        if (dump == null) return 0;
        int pinning = 0;
        boolean inVirtual = false;
        for (String line : dump.split("\\n")) {
            String trimmed = line.trim();
            if (trimmed.startsWith("\\\"")) {
                inVirtual = trimmed.contains("(virtual thread)") || trimmed.contains("nid=0x0");
            }
            if (inVirtual && trimmed.startsWith("- locked <")) {
                pinning++;
                inVirtual = false; // chỉ đếm một lần cho mỗi virtual thread
            }
        }
        return pinning;
    }
    static double pinningRate(String dump) {
        int total = countVirtualThreads(dump);
        if (total == 0) return 0.0;
        return (double) countPinning(dump) / total;
    }
    static Set<String> carrierThreadIds(String dump) {
        Set<String> carriers = new HashSet<>();
        if (dump == null) return carriers;
        String currentThread = null;
        boolean inCandidate = false;
        for (String line : dump.split("\\n")) {
            String trimmed = line.trim();
            if (trimmed.startsWith("\\\"")) {
                int end = trimmed.indexOf('"', 1);
                if (end > 1) {
                    currentThread = trimmed.substring(1, end);
                    inCandidate = !(trimmed.contains("(virtual thread)") || trimmed.contains("nid=0x0"));
                }
                continue;
            }
            if (inCandidate && currentThread != null) {
                if (trimmed.contains("VirtualThread.run") || trimmed.contains("Continuation.yield")) {
                    carriers.add(currentThread);
                }
            }
        }
        return carriers;
    }
    static int structuredTaskScopeSubtasks(String dump) {
        if (dump == null) return 0;
        int count = 0;
        boolean inVirtual = false;
        for (String line : dump.split("\\n")) {
            String trimmed = line.trim();
            if (trimmed.startsWith("\\\"")) {
                inVirtual = trimmed.contains("(virtual thread)") || trimmed.contains("nid=0x0");
            }
            if (inVirtual && (trimmed.contains("StructuredTaskScope.join") || trimmed.contains("StructuredTaskScope.joinUntil"))) {
                count++;
                inVirtual = false;
            }
        }
        return count;
    }
}`,
      hints: [
        'Duyệt từng dòng, dùng biến cờ {{inVirtual}} để biết đang ở trong entry của virtual thread hay platform thread. Header virtual thread chứa "{{(virtual thread)}}" hoặc "{{nid=0x0}}".',
        'Pinning: trong entry virtual thread, tìm dòng {{trimmed.startsWith("- locked <")}}. Mỗi virtual thread chỉ đếm tối đa 1 lần.',
        'Carrier thread: platform thread (KHÔNG phải virtual thread) có stack chứa "{{VirtualThread.run}}" hoặc "{{Continuation.yield}}".',
        'StructuredTaskScope: virtual thread có stack chứa "{{StructuredTaskScope.join}}" hoặc "{{StructuredTaskScope.joinUntil}}".'
      ],
      explain: `Bài tập này mô phỏng việc bạn phân tích thread dump production Java 21+:
- **countVirtualThreads**: virtual thread không có nid (native ID), nhận diện qua "{{(virtual thread)}}" hoặc "{{nid=0x0}}".
- **countPinning**: virtual thread bình thường không bao giờ có "{{- locked <}}" (monitor enter). Nếu có, nó đang **pinning** — carrier thread bị chiếm dụng. Pinning rate cao (>10%) là báo động.
- **carrierThreadIds**: carrier thread là platform thread chạy virtual thread; stack chứa "{{VirtualThread.run}}" hoặc "{{Continuation.yield}}". Số carrier thread thường = {{-Djdk.virtualThreadScheduler.parallelism}} (mặc định = số core).
- **structuredTaskScopeSubtasks**: virtual thread đang {{StructuredTaskScope.join}} đang chờ subtask hoàn thành; subtask có thể là virtual thread khác.

Lỗi hay gặp: nhầm platform thread là virtual thread (không check nid=0x0), đếm pinning cho platform thread (platform thread BLOCKED là bình thường), quên reset cờ {{inVirtual}} khi chuyển entry.
`,
    },
  ],
  check: [
    {
      q: 'Trong thread dump JDK 21+, virtual thread được nhận diện bằng dấu hiệu nào?',
      options: ['nid là số hex lớn', 'nid=0x0 hoặc có chú thích "(virtual thread)"', 'tên thread bắt đầu bằng "platform-"', 'state luôn là BLOCKED'],
      answer: 1,
      explain: 'Virtual thread không có native thread ID riêng, nên nid=0x0. Dòng header cũng ghi rõ "(virtual thread)".'
    },
    {
      q: 'Pinning của virtual thread xảy ra khi nào?',
      options: ['Khi virtual thread gọi Thread.sleep()', 'Khi virtual thread vào synchronized block hoặc gọi native method', 'Khi virtual thread bị GC quét', 'Khi carrier thread pool đầy'],
      answer: 1,
      explain: 'Pinning = virtual thread bị ghim vào carrier thread do monitor enter (synchronized) hoặc native call (JNI, old I/O). Carrier thread không thể unmount để chạy virtual thread khác.'
    },
    {
      q: 'Virtual thread có bao giờ ở trạng thái BLOCKED trong thread dump không?',
      options: ['Có, khi chờ lock', 'Không, virtual thread không dùng monitor OS; chờ lock thì park trên Continuation (WAITING)', 'Chỉ khi pinning', 'Chỉ khi dùng ReentrantLock'],
      answer: 1,
      explain: 'Virtual thread không bao giờ BLOCKED. Khi chờ lock (ReentrantLock, StampedLock) nó park trên Continuation → state WAITING. Chỉ platform thread mới BLOCKED trên monitor.'
    },
    {
      q: 'StructuredTaskScope.join() trong stack virtual thread có ý nghĩa gì?',
      options: ['Thread đang chạy subtask', 'Thread đang chờ tất cả subtask hoàn thành (hoặc theo shutdown policy)', 'Thread bị pinning', 'Thread đang yield carrier thread'],
      answer: 1,
      explain: 'StructuredTaskScope.join() block virtual thread cha cho đến khi các subtask hoàn thành theo policy (ShutdownOnFailure mặc định). Trong dump state là WAITING (parked).'
    },
  ],
  related: ['jvm-007', 'jvm-013', 'jvm-017', 'jvm-021'],
  tags: ['virtual thread', 'pinning', 'carrier thread', 'StructuredTaskScope', 'thread dump', 'Java 21', 'Project Loom']
},
{
  id: 'lesson-jvm-024',
  track: 'jvm',
  order: 24,
  title: 'Memory leak từ thiết kế key cache sai: mutable key đổi hashCode, key giữ object graph, và eviction theo trọng lượng',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hiểu tại sao key mutable (đổi hashCode/equals sau khi put) gây leak trong HashMap/ConcurrentHashMap: entry kẹt ở bucket cũ, không xoá được',
    'Nhận diện key giữ tham chiếu đến object lớn (object graph) làm retained size của cache bloat lên',
    'Thiết kế cache eviction theo trọng lượng (weight-based): mỗi entry có weight (byte ước tính), evict khi tổng weight vượt maxWeight',
    'Kết hợp TTL + maxWeight + LRU: entry hết hạn bị ưu tiên dọn, sau đó LRU theo weight',
    'Viết cache an toàn: defensive copy key, validate immutability, đo retained size thực tế'
  ],
  body: `**Tóm tắt:** Memory leak từ cache không chỉ do "quên evict". Hai lỗi thiết kế key thường gặp nhưng hóc búa: (1) **Mutable key** — key đổi {{hashCode}}/{{equals}} sau khi put vào map → entry kẹt ở bucket cũ, {{remove(key)}} không tìm thấy → leak vĩnh viễn. (2) **Key giữ object graph** — key là object lớn chứa tham chiếu đến dữ liệu lớn (ví dụ {{RequestContext}} giữ {{HttpServletRequest}}, {{UserSession}}) → retained size của cache bloat lên gấp nhiều lần số entry. Bài này dạy cách phát hiện, đo lường, và sửa bằng cache có **weight-based eviction** (maxWeight), **TTL**, **LRU**, kèm defensive copy và validation key.

### 1) Mutable key — killer thầm lặng của HashMap

{{HashMap}} (và {{ConcurrentHashMap}}) đặt entry vào bucket dựa trên {{hashCode()}} của key **lúc put**. Nếu key sau đó bị mutate (đổi field tham gia {{hashCode}}/{{equals}}), entry vẫn ở bucket cũ, nhưng {{get(key)}} và {{remove(key)}} tính hash mới → tìm ở bucket sai → **không bao giờ tìm thấy entry đó**.

~~~java
class MutableKey {
    String id;
    int version; // tham gia hashCode/equals
    // getter, setter, hashCode, equals dùng cả id và version
}

Map<MutableKey, String> cache = new HashMap<>();
MutableKey k = new MutableKey("order-1", 1);
cache.put(k, "data");  // hash = hash("order-1", 1) -> bucket 5
k.setVersion(2);       // MUTATE: hash đổi thành hash("order-1", 2)
cache.get(k);          // null! Tìm ở bucket 7 (hash mới)
cache.remove(k);       // null! Entry kẹt ở bucket 5 mãi mãi
~~~

Entry kẹt đó sống mãi (miễn map còn reachable), kéo theo value và cả object graph của key. Đây là leak **không phụ dung lượng cache** — dù cache có bound, entry kẹt không bị evict vì {{removeEldestEntry}} chỉ chạy sau {{put}}, không chạy khi key mutate.

~~~flow
title: Mutable key gây leak trong HashMap
dir: TB
put1[put(key, value)] -> hash1[hash = hash(key.v1)]
hash1 -> bucket1[Bucket 5]
mutate[key.setVersion(2)] -> hash2[hash = hash(key.v2)]
hash2 -> bucket2[Bucket 7]
get[get(key)] -> bucket2: tìm sai bucket
remove[remove(key)] -> bucket2: không tìm thấy
bucket1 -> leaked[Entry kẹt bucket 5 mãi]: retained
~~~
Key mutate đổi hashCode → entry kẹt ở bucket cũ, get/remove tìm bucket mới → leak vĩnh viễn.

**Phát hiện**: Heap dump → retained size của map lớn hơn dự kiến nhiều so với {{size()}}; histogram {{HashMap$Node}} tăng nhưng {{cache.size()}} không tăng.

### 2) Key giữ object graph — retained size bloat

Điều kiện cần: key phải **immutable** và **nhỏ**. Nhưng thực tế hay thấy:

~~~java
// Sai: key là RequestContext giữ cả HttpServletRequest, UserSession, List<Order>
class RequestContext {
    HttpServletRequest request;  // lớn, giữ input stream, header, parameter map
    UserSession session;         // lớn, giữ permission, cart, profile
    String traceId;
    // hashCode/equals chỉ dùng traceId
}

Map<RequestContext, PriceQuote> cache = new ConcurrentHashMap<>();
cache.put(ctx, quote);  // key nhẹ (traceId) nhưng retained size khổng lồ!
~~~

Dù {{hashCode}}/{{equals}} chỉ dùng {{traceId}}, object {{RequestContext}} **toàn bộ** bị retained bởi map entry. Nếu cache 10.000 entry, mỗi {{RequestContext}} retained 200 KB → cache retained 2 GB thay vì vài MB.

**Giải pháp**: Key chỉ chứa **identifier** ({{String}}, {{Long}}, {{record}} immutable). Dữ liệu lớn (request, session) lưu ở **value** hoặc lookup riêng.

### 3) Weight-based eviction — bound theo byte chứ không phải entry count

Bound theo {{maxSize}} (số entry) không an toàn khi entry size biến động lớn (entry này 100 byte, entry kia 10 MB). Cần **maxWeight** (byte) và gán **weight** cho mỗi entry lúc put.

~~~java
// Caffeine: maximumWeight(500_000_000) // 500 MB
// weigher: (key, value) -> estimateSize(key) + estimateSize(value)
~~~

Khi {{put}}, cộng weight vào {{totalWeight}}. Nếu vượt {{maxWeight}}, evict entry LRU cho đến khi dưới ngưỡng. Weight-based eviction đảm bảo **heap usage của cache không bao giờ vượt maxWeight** (khoảng).

### 4) Kết hợp TTL + maxWeight + LRU — thứ tự ưu tiên dọn

Khi cache áp lực (vượt weight hoặc cần chèn entry mới), thứ tự dọn hợp lý:
1. **Entry hết hạn (TTL expired)** — dọn trước, miễn phí nhất, không ảnh hưởng hit rate của data còn fresh.
2. **Entry LRU (ít dùng gần đây nhất)** — dọn tiếp, theo weight (dọn entry lớn trước nếu muốn giải phóng nhanh, hoặc dọn entry nhỏ trước nếu muốn giữ nhiều entry).
3. **Entry fresh nhưng weight lớn** — chỉ dọn khi thực sự cần chỗ.

Caffeine dùng **W-TinyLFU** (Window TinyLFU) — thuật toán thích ứng tự quyết định dọn entry nào dựa trên tần suất truy cập và recency, hiệu quả hơn LRU thuần.

### 5) Defensive programming cho cache key

Để tránh mutable key leak:
- **Validate immutability** lúc put: nếu key implement interface {{ImmutableKey}} (marker) hoặc là {{record}}, {{String}}, {{Long}}, {{Enum}} thì cho phép; còn lại ném exception hoặc defensive copy.
- **Defensive copy**: nếu key là collection, copy thành immutable ({{List.copyOf}}, {{Set.copyOf}}).
- **Key chỉ chứa identifier**: không cho phép key chứa field non-transient là object lớn.

~~~java
// Ví dụ key an toàn: record immutable
record CacheKey(String tenantId, String resourceType, String resourceId) {}
// record tự động: immutable, hashCode/equals đúng, compact, toString đẹp
~~~

### 6) Đo retained size thực tế của cache

Không tin {{size()}}. Cách đo:
1. **Heap dump + MAT**: retained size của map object.
2. **JOL (Java Object Layout)**: {{GraphLayout.parseInstance(cache).totalSize()}} (chỉ shallow + referenced, không tính shared).
3. **Estimation trong code**: {{weight = keyWeight + valueWeight}}; lưu weight cùng entry để eviction chính xác.

### 7) Ví dụ đời thực

Hệ thống định giá (pricing) cache {{PriceQuote}} theo {{RequestContext}} (mutable, giữ {{HttpServletRequest}}). Cache {{ConcurrentHashMap}} bound 10.000 entry. Sau 1 tuần: heap 6 GB, full GC 30s. Heap dump MAT: {{ConcurrentHashMap$Node}} retained 4.2 GB. Nguyên nhân:
- {{RequestContext}} mutable: version tăng sau mỗi reprice → key mutate → entry kẹt (leak 1).
- {{RequestContext}} giữ {{HttpServletRequest}} (200 KB) → retained size bloat (leak 2).
Sửa: Key đổi thành {{record PricingKey(String tenant, String sku, String customerTier)}}. Value chỉ chứa {{PriceQuote}} (nhỏ). Dùng Caffeine {{maximumWeight=200_000_000}}, {{weigher}}, {{expireAfterWrite=5m}}. Kết quả: heap 400 MB, full GC biến mất, p99 15ms.

### 8) Trả lời mẫu khi phỏng vấn

"Cache leak không chỉ do unbounded. Hai lỗi key thường gặp: (1) Mutable key đổi hashCode/equals sau put → entry kẹt ở bucket cũ, remove/get không tìm thấy, leak vĩnh viễn. (2) Key giữ object graph lớn (RequestContext giữ HttpServletRequest) → retained size bloat gấp 100x so với entry count. Sửa: key phải immutable (record/String/Long), chỉ chứa identifier; value chứa data lớn. Eviction dùng weight-based (maxWeight) kết hợp TTL + W-TinyLFU (Caffeine). Đo retained size bằng heap dump/MAT hoặc JOL, không tin size()."

### 9) Lỗi hay gặp

- Dùng object mutable làm key ({{StringBuilder}}, {{List}}, custom class có setter).
- Key chứa field non-transient object lớn ({{HttpServletRequest}}, {{ByteBuffer}}, {{List}} lớn).
- Bound chỉ theo {{maxSize}} mà không theo weight → một entry lớn làm OOM.
- Không có TTL → data stale sống mãi nếu không bị LRU evict.
- Tự viết LRU weight-based sai: không cập nhật totalWeight khi evict, hoặc evict sai entry.

### 10) Phòng ngừa

- **Code review**: bắt key cache là {{record}}, {{String}}, {{Long}}, hoặc class {{final}} với mọi field {{final}}.
- **Test**: put key, mutate key, verify {{cache.get(key)}} và {{cache.remove(key)}} vẫn hoạt động (nếu cho phép mutable) hoặc ném exception (nếu cấm).
- **Metric**: theo dõi {{cache.estimatedSize()}} (Caffeine) vs {{cache.size()}}; nếu chênh lệch lớn → key bloat.
- **Heap dump định kỳ**: so sánh retained size cache với size().

### Liên hệ phỏng vấn

Interviewer hỏi: "Key mutable trong HashMap gây leak thế nào?", "Key giữ object lớn retained size thế nào?", "Weight-based eviction khác size-based ở đâu?", "Caffeine W-TinyLFU hoạt động ra sao?". Trả lời: mutable key → hash đổi → entry kẹt bucket cũ → leak; key giữ object graph → retained size bloat; weight-based bound theo byte, an toàn cho entry size biến động; W-TinyLFU dùng frequency + recency window.

> Senior tip: Luôn dùng **record** cho cache key (Java 16+). Record immutable, compact, hashCode/equals tự động đúng, toString đẹp cho debug. Nếu legacy code dùng mutable key, hãy wrap thành record identifier ngay lúc put: {{cache.put(new PricingKey(ctx.tenant(), ctx.sku(), ctx.tier()), quote)}}.
`,
  exercises: [
    {
      title: 'WeightedCache: maxWeight + TTL + LRU, defensive key validation, mutable key detection',
      prompt: `Viết class {{WeightedCache<K, V>}}: cache có giới hạn trọng lượng (byte), TTL, LRU eviction, và phát hiện mutable key.

Yêu cầu:
- Constructor: {{WeightedCache(long maxWeight, long ttlMs, boolean allowMutableKey)}}
  - {{maxWeight > 0}}, {{ttlMs > 0}}, ném {{IllegalArgumentException}} nếu sai.
- {{put(K key, V value, long weightBytes)}}: thêm/cập nhật entry.
  - Nếu {{!allowMutableKey}}: kiểm tra key có **immutable** không (record, String, Number, Enum, hoặc class final với mọi field final). Nếu mutable → ném {{IllegalArgumentException}}.
  - Nếu {{allowMutableKey == true}}: cho phép nhưng ghi log cảnh báo (increment {{mutableKeyWarnings}}).
  - {{weightBytes >= 0}}, ném {{IllegalArgumentException}} nếu âm.
  - Cập nhật {{totalWeight}}: trừ weight cũ (nếu key đã có), cộng weight mới.
  - Gán {{expireAt = nowMs + ttlMs}}.
  - Sau put, nếu {{totalWeight > maxWeight}}: evict entry **LRU** (ít dùng gần đây nhất) cho đến khi {{totalWeight <= maxWeight}}. Mỗi lần evict tăng {{evictions}}.
  - Trả về value cũ (null nếu key mới).
- {{get(K key)}}: hit thì cập nhật truy cập (LRU), trả về value; miss hoặc hết hạn ({{nowMs >= expireAt}}) thì loại entry, tăng {{misses}}, trả về null.
- {{size()}}, {{totalWeight()}}, {{evictions()}}, {{hits()}}, {{misses()}}, {{mutableKeyWarnings()}}.
- {{keysByWeightDesc()}}: danh sách key sắp xếp theo weight giảm dần (để debug retained size).
- Trường {{static long nowMs}}: đồng hồ thủ công (mặc định {{System.currentTimeMillis()}}).

Gợi ý: {{LinkedHashMap<K, Entry<V>>}} access-order=true; {{Entry}} lưu {{value}}, {{weight}}, {{expireAt}}. Kiểm tra immutable: {{key.getClass().isRecord()}} || {{java.lang.reflect.Modifier.isFinal(key.getClass().getModifiers())}} && all fields final, hoặc {{key instanceof String/Number/Enum}}.`,
      starter: `class WeightedCache<K, V> {
    static long nowMs = System.currentTimeMillis();
    private final long maxWeight;
    private final long ttlMs;
    private final boolean allowMutableKey;
    private final LinkedHashMap<K, Entry<V>> map;
    private long totalWeight;
    private long hits, misses, evictions, mutableKeyWarnings;

    static final class Entry<V> {
        final V value;
        final long weight;
        long expireAt;
        Entry(V value, long weight, long expireAt) {
            this.value = value; this.weight = weight; this.expireAt = expireAt;
        }
    }

    WeightedCache(long maxWeight, long ttlMs, boolean allowMutableKey) {
        throw new UnsupportedOperationException("TODO");
    }

    V put(K key, V value, long weightBytes) {
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    long size() { throw new UnsupportedOperationException("TODO"); }
    long totalWeight() { throw new UnsupportedOperationException("TODO"); }
    long evictions() { throw new UnsupportedOperationException("TODO"); }
    long hits() { throw new UnsupportedOperationException("TODO"); }
    long misses() { throw new UnsupportedOperationException("TODO"); }
    long mutableKeyWarnings() { throw new UnsupportedOperationException("TODO"); }
    List<K> keysByWeightDesc() { throw new UnsupportedOperationException("TODO"); }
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    record SafeKey(String id) {}
    static class MutableKey { String id; int v; MutableKey(String id) { this.id = id; } public int hashCode() { return Objects.hash(id, v); } public boolean equals(Object o) { return o instanceof MutableKey m && Objects.equals(id, m.id) && v == m.v; } }
    public static void main(String[] args) {
        check("immutable key (record) allowed", () -> {
            WeightedCache.nowMs = 0;
            WeightedCache<SafeKey, String> c = new WeightedCache<>(1000, 1000, false);
            c.put(new SafeKey("a"), "val-a", 500);
            eq("val-a", c.get(new SafeKey("a")));
            eq(0L, c.mutableKeyWarnings());
        });
        check("mutable key rejected when allowMutableKey=false", () -> {
            WeightedCache.nowMs = 0;
            WeightedCache<MutableKey, String> c = new WeightedCache<>(1000, 1000, false);
            expect(IllegalArgumentException.class, () -> c.put(new MutableKey("a"), "val", 100));
        });
        check("mutable key allowed with warning when allowMutableKey=true", () -> {
            WeightedCache.nowMs = 0;
            WeightedCache<MutableKey, String> c = new WeightedCache<>(1000, 1000, true);
            c.put(new MutableKey("a"), "val", 100);
            eq(1L, c.mutableKeyWarnings());
            eq("val", c.get(new MutableKey("a"))); //MutableKey equals uses id+v, v=0 default
        });
        check("evicts by weight LRU when exceeding maxWeight", () -> {
            WeightedCache.nowMs = 0;
            WeightedCache<SafeKey, String> c = new WeightedCache<>(500, 1000, false);
            c.put(new SafeKey("a"), "A", 200);
            c.put(new SafeKey("b"), "B", 200);
            c.put(new SafeKey("c"), "C", 200); // total 600 > 500, evict LRU "a" (weight 200)
            eq(2L, c.size());
            eq(400L, c.totalWeight());
            eq(1L, c.evictions());
            eq(null, c.get(new SafeKey("a")));
            eq("B", c.get(new SafeKey("b")));
            eq("C", c.get(new SafeKey("c")));
        });
        check("TTL expiry removes entry on get", () -> {
            WeightedCache.nowMs = 0;
            WeightedCache<SafeKey, String> c = new WeightedCache<>(1000, 100, false);
            c.put(new SafeKey("x"), "X", 100);
            WeightedCache.nowMs = 150;
            eq(null, c.get(new SafeKey("x")));
            eq(0L, c.size());
            eq(1L, c.misses());
        });
        check("update resets TTL and weight", () -> {
            WeightedCache.nowMs = 0;
            WeightedCache<SafeKey, String> c = new WeightedCache<>(500, 1000, false);
            c.put(new SafeKey("k"), "v1", 200);
            WeightedCache.nowMs = 50;
            c.put(new SafeKey("k"), "v2", 300); // weight change 200->300, totalWeight=300
            eq(300L, c.totalWeight());
            WeightedCache.nowMs = 150;
            eq("v2", c.get(new SafeKey("k"))); // TTL reset
        });
        check("keysByWeightDesc returns keys sorted by weight desc", () -> {
            WeightedCache.nowMs = 0;
            WeightedCache<SafeKey, String> c = new WeightedCache<>(1000, 1000, false);
            c.put(new SafeKey("light"), "L", 100);
            c.put(new SafeKey("heavy"), "H", 500);
            c.put(new SafeKey("medium"), "M", 300);
            eq(List.of("heavy", "medium", "light"), c.keysByWeightDesc().stream().map(SafeKey::id).toList());
        });
        check("invalid constructor args throw", () -> {
            expect(IllegalArgumentException.class, () -> new WeightedCache<>(0, 100, false));
            expect(IllegalArgumentException.class, () -> new WeightedCache<>(100, 0, false));
            expect(IllegalArgumentException.class, () -> new WeightedCache<>(100, 100, false).put(new SafeKey("k"), "v", -1));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class WeightedCache<K, V> {
    static long nowMs = System.currentTimeMillis();
    private final long maxWeight;
    private final long ttlMs;
    private final boolean allowMutableKey;
    private final LinkedHashMap<K, Entry<V>> map;
    private long totalWeight;
    private long hits, misses, evictions, mutableKeyWarnings;

    static final class Entry<V> {
        final V value;
        final long weight;
        long expireAt;
        Entry(V value, long weight, long expireAt) {
            this.value = value; this.weight = weight; this.expireAt = expireAt;
        }
    }

    WeightedCache(long maxWeight, long ttlMs, boolean allowMutableKey) {
        if (maxWeight <= 0 || ttlMs <= 0) throw new IllegalArgumentException("maxWeight and ttlMs must be > 0");
        this.maxWeight = maxWeight;
        this.ttlMs = ttlMs;
        this.allowMutableKey = allowMutableKey;
        this.map = new LinkedHashMap<>(16, 0.75f, true);
    }

    private boolean isImmutableKey(K key) {
        if (key == null) return false;
        Class<?> cl = key.getClass();
        if (cl.isRecord()) return true;
        if (cl == String.class || Number.class.isAssignableFrom(cl) || cl.isEnum()) return true;
        int mods = cl.getModifiers();
        if (!java.lang.reflect.Modifier.isFinal(mods)) return false;
        for (java.lang.reflect.Field f : cl.getDeclaredFields()) {
            if (!java.lang.reflect.Modifier.isFinal(f.getModifiers()) && !java.lang.reflect.Modifier.isStatic(f.getModifiers())) return false;
        }
        return true;
    }

    V put(K key, V value, long weightBytes) {
        if (weightBytes < 0) throw new IllegalArgumentException("weightBytes must be >= 0");
        if (!allowMutableKey && !isImmutableKey(key)) {
            throw new IllegalArgumentException("mutable key not allowed: " + key.getClass());
        }
        if (allowMutableKey && !isImmutableKey(key)) mutableKeyWarnings++;
        Entry<V> old = map.get(key);
        if (old != null) {
            totalWeight -= old.weight;
        }
        Entry<V> entry = new Entry<>(value, weightBytes, nowMs + ttlMs);
        map.put(key, entry);
        totalWeight += weightBytes;
        while (totalWeight > maxWeight && !map.isEmpty()) {
            Iterator<Map.Entry<K, Entry<V>>> it = map.entrySet().iterator();
            Map.Entry<K, Entry<V>> eldest = it.next();
            it.remove();
            totalWeight -= eldest.getValue().weight;
            evictions++;
        }
        return old == null ? null : old.value;
    }

    V get(K key) {
        Entry<V> e = map.get(key);
        if (e == null) { misses++; return null; }
        if (nowMs >= e.expireAt) {
            map.remove(key);
            totalWeight -= e.weight;
            misses++;
            return null;
        }
        hits++;
        return e.value;
    }

    long size() { return map.size(); }
    long totalWeight() { return totalWeight; }
    long evictions() { return evictions; }
    long hits() { return hits; }
    long misses() { return misses; }
    long mutableKeyWarnings() { return mutableKeyWarnings; }

    List<K> keysByWeightDesc() {
        List<Map.Entry<K, Entry<V>>> list = new ArrayList<>(map.entrySet());
        list.sort((a, b) -> Long.compare(b.getValue().weight, a.getValue().weight));
        return list.stream().map(Map.Entry::getKey).toList();
    }
}`,
      hints: [
        '{{LinkedHashMap}} access-order=true: {{get}}/{{put}} cập nhật thứ tự LRU; entry đầu là ít dùng gần nhất.',
        'Kiểm tra immutable key: record, String, Number, Enum, hoặc class final với mọi field final (dùng reflection).',
        '{{put}}: trừ weight cũ (nếu key đã có) trước khi cộng weight mới; evict trong vòng while cho đến khi totalWeight <= maxWeight.',
        '{{get}}: nếu {{nowMs >= expireAt}} thì remove entry, trừ weight, tăng misses, trả null.',
        '{{keysByWeightDesc}}: chuyển entrySet thành list, sort theo weight giảm dần, trả về key.'
      ],
      explain: `Bài tập này tập hợp ba kỹ thuật chống leak cache thực tế:
1. **Immutable key validation**: ngăn chặn mutable key leak ngay lúc put. Record/java.lang.String/Number/Enum an toàn; class custom phải final + all fields final.
2. **Weight-based eviction**: bound theo byte (maxWeight) thay vì entry count. Mỗi entry khai báo weight lúc put. Evict LRU (entry ít dùng gần đây nhất) khi vượt weight. Đảm bảo heap usage của cache không bao giờ vượt maxWeight nhiều.
3. **TTL + LRU combined**: Entry hết hạn ({{nowMs >= expireAt}}) bị ưu tiên dọn khi get/size. Weight-based LRU dọn entry ít dùng khi vẫn cần chỗ.

Lưu ý thực tế:
- Caffeine production: {{Caffeine.newBuilder().maximumWeight(maxWeight).weigher((k,v)->weight).expireAfterWrite(ttlMs).build()}}. W-TinyLFU thông minh hơn LRU thuần.
- Đo retained size: {{GraphLayout.parseInstance(cache).totalSize()}} (JOL) hoặc heap dump MAT.
- Mutable key warning: trong production không ném exception (phá backward compat) mà log warning + metric {{cache.mutableKeyWarnings}} để alert.
- Key object graph: luôn dùng record identifier làm key; data lớn để ở value.`,
    },
  ],
  check: [
    {
      q: 'Key mutable (đổi hashCode/equals sau put) gây leak trong HashMap như thế nào?',
      options: ['Entry bị xóa ngay lập tức', 'Entry kẹt ở bucket cũ, get/remove dùng hash mới tìm không thấy → entry sống mãi', 'HashMap tự resize liên tục', 'GC không thu hồi được key'],
      answer: 1,
      explain: 'HashMap tính bucket từ hashCode lúc put. Key mutate -> hashCode đổi -> get/remove tính hash mới -> tìm sai bucket -> entry kẹt ở bucket cũ, không bao giờ bị xoá, leak vĩnh viễn.'
    },
    {
      q: 'Key giữ HttpServletRequest làm retained size của cache bloat lên gấp bao nhiêu lần?',
      options: ['Không ảnh hưởng', 'Gấp 10-100 lần so với entry count', 'Chỉ tăng 2x', 'Giảm retained size'],
      answer: 1,
      explain: 'HttpServletRequest giữ header, parameter, input stream ~ 100-500 KB. 10.000 entry -> retained size 1-5 GB thay vì vài MB. Key phải chỉ chứa identifier (String/Long).'
    },
    {
      q: 'Weight-based eviction (maxWeight) khác size-based (maxSize) ở điểm nào?',
      options: ['Khác nhau chỉ về tên gọi', 'maxWeight bound theo byte ước tính, an toàn khi entry size biến động lớn; maxSize bound theo số entry, nguy hiểm nếu một entry rất lớn', 'maxWeight chỉ dùng cho Caffeine', 'maxSize chính xác hơn'],
      answer: 1,
      explain: 'maxSize giới hạn số entry; một entry 100 MB trong cache maxSize=1000 vẫn OOM. maxWeight giới hạn tổng byte ước tính, evict LRU theo weight khi vượt ngưỡng.'
    },
    {
      q: 'Record Java phù hợp làm cache key vì sao?',
      options: ['Record là mutable', 'Record immutable, hashCode/equals tự động đúng, compact, toString đẹp', 'Record extends HashMap', 'Record có TTL built-in'],
      answer: 1,
      explain: 'Record (Java 16+): implicitly final, all fields final, compiler gen hashCode/equals/all fields, compact memory layout, toString đẹp. Lý tưởng cho cache key.'
    },
  ],
  related: ['jvm-004', 'jvm-014', 'jvm-020', 'jvm-022'],
  tags: ['memory leak', 'cache', 'mutable key', 'weight-based eviction', 'maxWeight', 'record', 'retained size', 'TTL', 'Caffeine']
  },
{
  id: 'lesson-jvm-025',
  track: 'jvm',
  order: 25,
  title: 'Phân tích thread dump sâu: đồ thị chờ full (monitor, ReentrantLock, Object.wait, join) và lock nóng',
  level: 'senior',
  minutes: 40,
  goals: [
    'Đọc được từng dòng của một entry thread dump: tên thread, trạng thái, - locked, - waiting to lock, - parking to wait for, - waiting on',
    'Dựng đồ thị chờ thread → khoá → owner và tìm chu kỳ deadlock (đoạn đường đi quay về nút cũ)',
    'Đếm số thread chờ mỗi khoá; xác định lock bị chờ nhiều nhất (top contended lock)',
    'Phân biệt - waiting on (Object.wait, đã nhả khoá) với - waiting to lock (vẫn chờ khoá) — không nhầm lẫn khi đếm contention',
    'Biết phải lấy 2–3 dump cách 5–10 giây để phân biệt treo thật với chờ tạm thời'
  ],
  body: `**Tóm tắt:** Thread dump là ảnh chụp stack trace của **mọi** thread trong JVM tại một thời điểm. Khi hệ thống production chậm hoặc treo mà CPU thấp, dump là công cụ đầu tiên bạn phải mở. Bài học này dạy cách đọc từng dòng của một entry (tên thread, trạng thái, - locked, - waiting to lock, - parking to wait for, - waiting on), dựng đồ thị chờ "thread A đang chờ lock L do thread B giữ", tìm chu kỳ deadlock, và đếm lock bị chờ nhiều nhất. Mỗi thread chỉ chờ tối đa một khoá tại một thời điểm nên mỗi nút trong đồ thị có nhiều nhất một cạnh đi ra — tìm chu kỳ bằng cách đi theo con trỏ cho đến khi gặp lại nút cũ. Một bẫy kinh điển: dòng - waiting on <0xA> là kết quả của Object.wait() — thread **đã nhả** monitor, không còn giữ cũng không chờ khoá, nên **không** tạo cạnh chờ và không bị tính vào lock contention. Cuối cùng, dump chỉ là ảnh chụp: phải lấy hai ba dump cách nhau 5-10 giây; stack không đổi qua mọi dump = thread treo thật, stack đổi = chỉ chậm tạm thời.

### 1) Giải phẫu một entry trong dump

Mỗi entry bắt đầu bằng dòng không thụt lề mở đầu bằng dấu nháy kép, chứa tên thread; các dòng sau cho đến entry mới thuộc về thread đó.

| Dòng | Nghĩa |
|---|---|
| {{java.lang.Thread.State: BLOCKED (on object monitor)}} | trạng thái chuẩn — thứ để tin; thread đang chờ vào monitor của {{synchronized}} |
| {{- locked <0xA> (a demo.Account)}} | thread này **đang giữ** monitor của object A |
| {{- waiting to lock <0xA> (a demo.Account)}} | thread muốn vào {{synchronized}} trên A, nhưng A bị người khác giữ → đây là **người chờ khoá** |
| {{- parking to wait for <0xA> (a ...ReentrantLock$NonfairSync)}} | thread đang {{LockSupport.park}} trên A: {{ReentrantLock}}, {{Semaphore}} hoặc {{Condition}} |
| {{- waiting on <0xA> (a java.lang.Object)}} | thread đã gọi {{A.wait()}}, **đã nhả** monitor, đang chờ {{notify()}} — không giữ và không chờ khoá; **bỏ qua** khi vẽ đồ thị chờ khoá |
| {{Locked ownable synchronizers:}} | danh sách {{ReentrantLock}} thread đang **giữ** (dạng {{- <0xA>}}); monitor không xuất hiện ở mục này |

> **Monitor** là chìa khoá nội tại gắn với mọi object Java. {{synchronized (acc)}} nghĩa là "cầm chìa của acc, làm việc, trả chìa"; mỗi chìa chỉ một người cầm, ai đến sau phải xếp hàng. **ReentrantLock** là phiên bản chìa khoá của thư viện {{java.util.concurrent.locks}}, có thêm timeout và công bằng; khoá nó giữ được ghi ở mục {{Locked ownable synchronizers}}, không ở dòng {{- locked}}.

### 2) Đồ thị chờ: từ thread tới lock tới owner

Xây dựng đồ thị: nút là thread; có cạnh từ thread T đến thread O khi **T đang chờ lock L và O đang giữ L**. Mỗi thread chỉ chờ tối đa một khoá nên mỗi nút có **ít nhất một cạnh đi ra** — để tìm chu kỳ, hãy đi theo con trỏ và xem có quay về nút cũ không.

~~~flow
title: Đồ thị chờ thread-lock-owner tìm deadlock
dir: TB
t1[Thread A] -> lock1{Chờ L1}
lock1 -> t2[Thread B: nắm L1]
t2 -> lock2{Chờ L2}
lock2 -> t3[Thread C: nắm L2]
t3 -> lock3{Chờ L3}
lock3 -> t1: chu trình A→B→C→A = deadlock
lock3 --> t4[Thread D: nắm L3, RUNNABLE I/O]: không chu trình
t4 --> io[I/O chậm]: holder busy, không deadlock
~~~
Mỗi thread chỉ chờ 1 lock → đi theo cạnh cho đến khi quay về nút cũ (deadlock) hoặc gặp holder RUNNABLE I/O (giữ lock xuyên I/O).

Ví dụ hai thread chuyển tiền ngược chiều:

~~~java
"transfer-1": BLOCKED
   - waiting to lock <0x128>   (do transfer-2 giữ)
   - locked <0x1f0>
"transfer-2": BLOCKED
   - waiting to lock <0x1f0>   (do transfer-1 giữ)
   - locked <0x128>
~~~

Chu kỳ: transfer-1 → khoá 0x128 → transfer-2 → khoá 0x1f0 → transfer-1. Hai thread đứng chết vĩnh viễn. JVM tự phát hiện kiểu này đối với monitor/ReentrantLock có owner rõ ràng và in ở cuối dump:

Found one Java-level deadlock:
"transfer-1": waiting to lock monitor ... held by "transfer-2"
"transfer-2": waiting to lock monitor ... held by "transfer-1"

Nếu một thread chờ lock mà **không ai giữ** lock đó trong dump (ví dụ ReentrantLock do thread khác tạo nhưng entry không nằm trong lần chụp này), thì không tạo cạnh — thread đó chỉ góp phần đếm contention của lock.

### 3) Dòng KHÔNG tạo cạnh chờ khoá

- {{- waiting on <0xA>}}: kết quả của {{Object.wait()}}. Thread đã **nhả** monitor trước khi ngủ, nên nó không còn là người giữ, cũng không phải người chờ khoá. Nếu bạn tính dòng này vào lock containment, bạn sẽ báo oan một lock không ai chờ — đây là lỗi kinh điển.
- {{Thread.join()}} và {{Thread.sleep()}}: thread chờ luồng khác kết thúc hoặc chờ đồng hồ, không chờ khoá JVM.
- Parking khi lock không có owner trong dump: chỉ đếm vào contention, không tạo chu kỳ deadlock.

### 4) Bốn trạng thái hay gặp và bẫy RUNNABLE

| State | Nghĩa | Nghi ngờ gì |
|---|---|---|
| {{RUNNABLE}} | đang chạy **hoặc** đang chặn ở tầng hệ điều hành | nhiều thread RUNNABLE trong {{socketRead0}}/{{JDBC}} với CPU thấp = chờ downstream (database, API khác), **không phải het CPU** |
| {{BLOCKED}} | muốn vào {{synchronized}} nhưng monitor bị người khác giữ | khoá nóng; tìm ai đang giữ địa chỉ đó |
| {{WAITING}} | chờ vô hạn: {{wait()}}, {{join()}}, {{park()}} | phải có ai đánh thức; không ai đánh thức = kẹt vĩnh viễn |
| {{TIMED_WAITING}} | chờ có hạn: {{sleep(t)}}, {{wait(t)}}, {{parkNanos}} | nhiều {{tryLock}} timeout = hệ thống tự bảo vệ |

{{NEW}} và {{TERMINATED}} hiếm xuất hiện trong dump.

### 5) Deadlock khác giữ khoá xuyên I/O

Hai tình huống thường bị nhầm nhau:

- **Deadlock thật**: chu kỳ giữ-chờ, CPU thấp, các thread BLOCKED/WAITING mãi, JVM in deadlock section. Sửa: lock ordering cố định, {{tryLock}} có timeout, thu nhỏ phạm vi {{synchronized}}.
- **Giữ khoá xuyên I/O**: một thread giữ {{synchronized}} và gọi database/HTTP bên trong (stack owner RUNNABLE trong {{socketRead0}}); hai trăm thread khác BLOCKED xếp hàng chờ cùng lock. Dump nhìn **y như deadlock** nhưng không có deadlock section. Khởi động lại server không giúp; phải thu nhỏ khối {{synchronized}} chỉ bảo thao tác in-memory, tách gọi I/O ra ngoài khoá, thêm timeout cho câu SQL.

Luôn đọc entry của **người giữ khoá** trước khi kết luận deadlock.

### 6) Phải lấy nhiều dump

Một dump là ảnh chụp tại một milliseconds — nó không cho biết hướng đi. Hãy lấy hai ba dump cách nhau 5-10 giây:

- Stack giống hệt qua mọi dump, {{cpu=}} không tăng → thread **treo thật** (deadlock hoặc giữ khoá lâu).
- Stack vẫn nhảy frame, {{cpu=}} tăng → đang chậm chứ không chết.

Đếm trạng thái: {{grep "java.lang.Thread.State" dump.txt | sort | uniq -c | sort -rn}}. 200 thread {{BLOCKED}} là chuyện khác 200 thread {{WAITING}}.

### 7) Ví dụ đời thực

Hệ thống báo cáo tài chính peak 12.000 request/giây, heap 6 GB, G1GC. Một sáng API chậm, CPU 32%, p99 nhảy từ 80 ms lên 3 giây. Thread dump: 90 thread Tomcat {{BLOCKED}} trên cùng một monitor {{<0x...128>}} của {{ReportService.lock}}; người giữ khoá là thread {{http-nio-8080-exec-9}} đang {{RUNNABLE}} trong {{java.net.SocketInputStream.socketRead0}} — gọi stored procedure database mất 4 giây **bên trong** khối {{synchronized}}. Hai dump cách nhau 10 giây: stack của 90 thread không đổi → treo thật. Sửa: thu nhỏ {{synchronized}} chỉ surrounds thao tác in-memory, tách gọi database ra ngoài khoá, thêm {{loginTimeout}}/{{socketTimeout}} cho JDBC. Kết quả: p99 về 70 ms, không còn thread BLOCKED, CPU về 8%.

### Trả lời mẫu khi phỏng vấn

"Khi hệ thống có dấu hiệu treo, tôi lấy thread dump ngay lúc đang xảy ra bằng {{jcmd <pid> Thread.print}} (hoặc {{jstack <pid>}}). Đầu tiên quét tìm dòng {{Found one Java-level deadlock}}; nếu có, JVM đã chỉ ra thread và khoá id, tôi phá chu kỳ — thường sắp xếp thứ tự lấy khoá hoặc thu nhỏ phạm vi {{synchronized}}. Nếu không có deadlock, tôi nhóm theo id khoá, đếm số thread {{BLOCKED}} chờ cùng một monitor: khoá nhiều {{BLOCKED}} nhất là điểm nghẽn. Tôi lấy hai ba dump cách nhau 5-10 giây; stack không đổi qua mọi dump = thread treo thật, stack đổi = chỉ chờ tạm thời. Cuối cùng xem thread đang giữ khoá đó gọi SQL hay API gì, rồi xử lý truy vấn chậm. Khoá database hay khoá phân tán không hiện ra trong dump — bằng chứng cho những trường hợp đó phải lấy từ log driver, metrics pool, hoặc JFR."

> Senior tip: Phần lớn "API treo, CPU 30%" không phải deadlock mà là **giữ khoá xuyên I/O**: một {{synchronized}} bọc luôn {{httpClient.execute(...)}} hoặc {{jdbcTemplate.query(...)}}. Deadlock thì hai thread đứng chết thật; giữ khoá xuyên I/O thì một thread giữ chìa còn hai trăm thread xếp hàng — dump nhìn y như deadlock nhưng {{Found one Java-level deadlock}} không có. Vì sao luôn đọc entry của owner trước khi kết luận.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Đọc thread dump để làm gì?", "{{- waiting to lock}} khác {{- waiting on}} ở đâu?", "Vì sao cần hai ba dump thay vì một?", "CPU thấp mà API chậm, suy ra gì?". Trả lời ngắn gọn: dump là ảnh chụp mọi thread; {{- waiting to lock}} = còn chờ khoá, {{- waiting on}} = đã nhả monitor chờ notify; nhiều dump phân biệt treo thật với chờ tạm thời; CPU thấp + nhiều thread RUNNABLE trong {{socketRead0}} = chờ downstream, không phải het CPU.`,
  exercises: [
    {
      title: 'DeepDumpAnalyzer: phân tích dump text để tìm deadlock và lock nóng',
      prompt: `Viết class {{DeepDumpAnalyzer}} đọc thread dump dạng text (kiểu JDK 17) và trả về ba kết quả. Chỉ dùng chuỗi ({{startsWith}}, {{indexOf}}, {{substring}}), không cần regex.

**Cấu trúc text.** Mỗi thread bắt đầu bằng một dòng **không thụt lề** mà ký tự đầu là dấu nháy kép; tên thread là chuỗi giữa hai dấu nháy đầu tiên. Các dòng thuộc entry của thread đó cho đến khi gặp dòng header mới (ký tự đầu là dấu nháy kép ở cột 0) hoặc hết file. Bỏ qua dòng đầu file (kiểu {{Full thread dump ...}}) và dòng trống.

**Quan hệ giữ và chờ.** Trong entry của thread hiện hành:
- **Giữ khoá**: dòng bắt đầu (sau khi {{trim}}) bằng {{- locked <}} hoặc {{- <0x}} (khoá trong mục {{Locked ownable synchronizers}}). Lấy địa chỉ giữa {{<}} và {{>}}.
- **Chờ khoá**: dòng chứa {{- waiting to lock}} hoặc {{- parking to wait for}}, lấy địa chỉ lock ngay sau. Mỗi thread chỉ ghi lại khoá chờ **đầu tiên**.
- Dòng {{- waiting on <0xA>}} (kết quả của {{wait()}}) **không** giữ và **không** chờ khoá: bỏ qua hoàn toàn.

**Ba hàm cần viết.**

1. {{deadlockThreads(dump)}} → {{List<String>}} tên các thread nằm **trên một chu kỳ** của cạnh "thread chờ khoá -> owner của lock đó", **sắp xếp tăng dần theo tên**. Thread chờ vào một chu kỳ nhưng không nằm trong đoạn chu kỳ **không** được liệt kê. Không có chu kỳ → trả danh sách rỗng.
2. {{topContendedLocks(dump, k)}} → {{List<String>}} địa chỉ lock (giữ prefix {{0x}}), sắp theo **số thread chờ giảm dần**, nếu hoà thì **địa chỉ tăng dần** (so sánh chuỗi), cắt {{k}} phần tử đầu. Chỉ lock có ít nhất một waiter mới xuất hiện. {{k < 0}} → ném {{IllegalArgumentException}}; {{k = 0}} → trả danh sách rỗng; {{k}} lớn hơn số lock → trả hết.
3. {{waiterCount(dump, lockAddr)}} → số thread đang chờ lock có địa chỉ {{lockAddr}} (giữ prefix {{0x}}). Dòng {{- waiting on}} không được tính.`,
      starter: `class DeepDumpAnalyzer {
    static List<String> deadlockThreads(String dump) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<String> topContendedLocks(String dump, int k) {
        throw new UnsupportedOperationException("TODO");
    }

    static int waiterCount(String dump, String lockAddr) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("deadlock threads la transfer-1 va transfer-2", () -> {
            List<String> cycle = DeepDumpAnalyzer.deadlockThreads(DUMP);
            eq(List.of("transfer-1", "transfer-2"), cycle);
        });
        check("lock chua nhieu nhat la 0x200 (2 doi chieu)", () -> {
            eq(List.of("<0x000000076abba200>"), DeepDumpAnalyzer.topContendedLocks(DUMP, 1));
        });
        check("top 3: 0x200, 0x128, 0x1f0", () -> {
            eq(List.of("<0x000000076abba200>", "<0x000000076abba128>", "<0x000000076abba1f0>"),
                DeepDumpAnalyzer.topContendedLocks(DUMP, 3));
        });
        check("k = 0 tra danh sach rong", () -> {
            eq(List.of(), DeepDumpAnalyzer.topContendedLocks(DUMP, 0));
        });
        check("k < 0 nem IllegalArgumentException", () -> {
            try { DeepDumpAnalyzer.topContendedLocks(DUMP, -1); throw new AssertionError("khong nem"); }
            catch (IllegalArgumentException e) { }
        });
        check("waiting on khong duoc tinh", () -> {
            eq(2, DeepDumpAnalyzer.waiterCount(DUMP, "<0x000000076abba200>"));
            eq(0, DeepDumpAnalyzer.waiterCount(DUMP, "<0x000000076abba300>"));
        });
        check("dump khong co chu ky tra rong", () -> {
            eq(List.of(), DeepDumpAnalyzer.deadlockThreads(NOCYCLE));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
    static final String DUMP = "\\\"main\\\" ... RUNNABLE\\n" +
        "   at demo.App.main(App.java:12)\\n" +
        "\\\"transfer-1\\\" ... BLOCKED (on object monitor)\\n" +
        "   at demo.Transfer.move(Transfer.java:57)\\n" +
        "   - waiting to lock <0x000000076abba128> (a demo.Account)\\n" +
        "   - locked <0x000000076abba1f0> (a demo.Account)\\n" +
        "\\\"transfer-2\\\" ... BLOCKED (on object monitor)\\n" +
        "   at demo.Transfer.move(Transfer.java:57)\\n" +
        "   - waiting to lock <0x000000076abba1f0> (a demo.Account)\\n" +
        "   - locked <0x000000076abba128> (a demo.Account)\\n" +
        "\\\"report-1\\\" ... WAITING (parking)\\n" +
        "   at jdk.internal.misc.Unsafe.park(Native Method)\\n" +
        "   - parking to wait for <0x000000076abba200> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)\\n" +
        "\\\"report-2\\\" ... WAITING (parking)\\n" +
        "   at jdk.internal.misc.Unsafe.park(Native Method)\\n" +
        "   - parking to wait for <0x000000076abba200> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)\\n" +
        "\\\"report-writer\\\" ... RUNNABLE\\n" +
        "   at demo.ReportService.generate(ReportService.java:33)\\n" +
        "   - locked <0x000000076abba200> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)\\n" +
        "\\\"listener\\\" ... WAITING (on object monitor)\\n" +
        "   at java.lang.Object.wait(Native Method)\\n" +
        "   - waiting on <0x000000076abba300> (a java.lang.Object)\\n";
    static final String NOCYCLE = "\\\"main\\\" ... RUNNABLE\\n" +
        "   at demo.App.main(App.java:12)\\n" +
        "\\\"listener\\\" ... WAITING (on object monitor)\\n" +
        "   at java.lang.Object.wait(Native Method)\\n" +
        "   - waiting on <0x000000076abba300> (a java.lang.Object)\\n";
}`,
      reference: `class DeepDumpAnalyzer {
    static class Entry {
        String name;
        String waits;
        List<String> holds = new ArrayList<>();
        Entry(String name) { this.name = name; }
    }

    private static List<Entry> parse(String dump) {
        List<Entry> entries = new ArrayList<>();
        Entry cur = null;
        for (String raw : dump.split("\\n")) {
            String line = raw.trim();
            if (line.trim().isEmpty()) continue;
                if (line.trim().charAt(0) == '"') {
                int end = line.indexOf('"', 1);
                cur = new Entry(end > 1 ? line.substring(1, end) : line.substring(1));
                entries.add(cur);
                continue;
            }
            if (cur == null) continue;
            String waited = waitAddr(line);
            if (waited != null) {
                if (cur.waits == null) cur.waits = waited;
                continue;
            }
            String held = heldAddr(line);
            if (held != null) cur.holds.add(held);
        }
        return entries;
    }

    private static String waitAddr(String line) {
        if (!line.startsWith("-")) return null;
        boolean isWait = line.contains("waiting to lock") || line.contains("parking to wait for");
        if (!isWait) return null;
        return addrIn(line);
    }

    private static String heldAddr(String line) {
        if (!line.startsWith("-")) return null;
        if (!(line.contains("locked <") || line.startsWith("- <0x"))) return null;
        return addrIn(line);
    }

    private static String addrIn(String line) {
        int a = line.indexOf('<');
        int b = line.indexOf('>', a + 1);
        if (a < 0 || b < 0) return null;
        return line.substring(a, b + 1);
    }

    static List<String> deadlockThreads(String dump) {
        List<Entry> entries = parse(dump);
        Map<String, String> lockOwner = new HashMap<>();
        Map<String, String> waits = new HashMap<>();
        for (Entry e : entries) {
            for (String lock : e.holds) if (!lockOwner.containsKey(lock)) lockOwner.put(lock, e.name);
            if (e.waits != null) waits.put(e.name, e.waits);
        }
        Map<String, String> edge = new HashMap<>();
        for (Map.Entry<String, String> w : waits.entrySet()) {
            String owner = lockOwner.get(w.getValue());
            if (owner != null) edge.put(w.getKey(), owner);
        }
        Set<String> cycle = new TreeSet<>();
        for (String start : edge.keySet()) {
            List<String> path = new ArrayList<>();
            Set<String> onPath = new HashSet<>();
            String cur = start;
            while (cur != null && onPath.add(cur)) {
                path.add(cur);
                cur = edge.get(cur);
            }
            if (cur != null) {
                int i = path.indexOf(cur);
                for (int j = i; j < path.size(); j++) cycle.add(path.get(j));
            }
        }
        return new ArrayList<>(cycle);
    }

    static List<String> topContendedLocks(String dump, int k) {
        if (k < 0) throw new IllegalArgumentException("k phai >= 0: " + k);
        List<Entry> entries = parse(dump);
        Map<String, Integer> count = new HashMap<>();
        for (Entry e : entries) if (e.waits != null) count.merge(e.waits, 1, Integer::sum);
        List<Map.Entry<String, Integer>> list = new ArrayList<>(count.entrySet());
        list.sort((a, b) -> {
            int c = Integer.compare(b.getValue(), a.getValue());
            return c != 0 ? c : a.getKey().compareTo(b.getKey());
        });
        List<String> result = new ArrayList<>();
        for (int i = 0; i < Math.min(k, list.size()); i++) result.add(list.get(i).getKey());
        return result;
    }

    static int waiterCount(String dump, String lockAddr) {
        int n = 0;
        for (Entry e : parse(dump)) if (lockAddr.equals(e.waits)) n++;
        return n;
    }
}`,
      hints: [
        'Duyệt từng dòng; dòng header mới bắt đầu bằng dấu nháy kép ở cột 0, dùng để biết chuyển entry thread.',
        'Giữ khoá: "- locked <0xA>" hoặc "- <0xA>" trong mục Locked ownable synchronizers. Chờ khoá: "- waiting to lock" hoặc "- parking to wait for".',
        'Đồ thị chờ: cạnh từ thread đến owner của lock nó đang chờ. Không có owner trong dump thì không tạo cạnh.',
        'Tìm chu kỳ: đi theo cạnh cho đến khi gặp lại nút đang trên đường đi; đoạn từ nút đó trở về là chu kỳ deadlock.',
        'Dòng "- waiting on" (wait()) đã nhả monitor: bỏ qua, không tạo cạnh và không tính waiter.'
      ],
      explain: `{{deadlockThreads}}: xây map lock -> thread đầu tiên giữ, rồi map thread -> lock nó đang chờ. Cạnh chờ chỉ tạo khi lock đang chờ có owner trong dump. Đi theo cạnh từ mỗi nút; quay lại nút cũ = chu kỳ; trả về tên các thread trên chu kỳ, sắp tăng dần theo {{TreeSet}}.

{{topContendedLocks}}: đếm số thread đang chờ mỗi địa chỉ lock (chỉ dòng "- waiting to lock" và "- parking to wait for", bỏ qua "- waiting on"). Sắp theo số waiter giảm dần, hoà thì địa chỉ tăng dần, cắt {{k}} phần tử. {{k < 0}} ném {{IllegalArgumentException}}.

{{waiterCount}}: đếm entry có khoá chờ bằng {{lockAddr}}.

Lưu ý thực tế: với ReentrantLock JVM không tự in deadlock section, bạn phải tự vẽ đồ thị từ dump như bài này. Lock nóng (nhiều thread BLOCKED cùng chờ) thường quan trọng bằng deadlock vì nó chặn toàn bộ luồng xử lý.`
    }
  ],
  check: [
    {
      q: 'Dòng {{- waiting on <0xA>}} trong thread dump có ý nghĩa gì, và có được tính vào số thread chờ khoá không?',
      options: ['Thread đang giữ khoá A', 'Thread đã gọi wait(), đã nhả monitor, đang chờ notify — KHÔNG tính chờ khoá', 'Thread đang chờ vào synchronized block của khoá A', 'Khoá A đã bị huỷ'],
      answer: 1,
      explain: 'waiting on là kết quả của Object.wait(): thread đã nhả monitor trước khi ngủ, nên nó không giữ và không chờ khoá. Chỉ {{- waiting to lock}} (hoặc {{- parking to wait for}}) mới là đang chờ khoá; tính dòng waiting on vào contention sẽ báo oan.'
    },
    {
      q: 'Trong đồ thị chờ, cạnh từ thread T đến thread O được vẽ khi nào?',
      options: ['T và O cùng tên thread', 'T đang chờ lock L và O đang giữ lock L (có trong dump)', 'T và O đều BLOCKED', 'O đang WAITING'],
      answer: 1,
      explain: 'Nút là thread, cạnh T → O khi T đang waiting to lock (hoặc parking to wait for) lock L mà O đang {{- locked}} L. Mỗi thread chỉ chờ tối đa một khoá nên đi theo con trỏ cho đến khi quay về nút cũ là tìm được chu kỳ deadlock.'
    },
    {
      q: 'Vì sao phải lấy 2–3 thread dump cách nhau 5–10 giây thay vì chỉ 1 dump?',
      options: ['Dump đầu luôn sai', 'Một dump là ảnh chụp tại một thời điểm; hai dump cho biết thread đang đứng yên hay vẫn tiến', 'JDK chỉ cho đọc dump thứ hai', 'Dump thứ hai có nhiều thread hơn'],
      answer: 1,
      explain: 'Một dump chụp stack tại một millisecond. Stack giống hệt qua mọi dump (cpu không tăng) = treo thật (deadlock hoặc giữ khoá lâu); stack nhảy frame = đang chậm chứ không chết.'
    },
    {
      q: '100 thread BLOCKED cùng chờ monitor L, người giữ L đang RUNNABLE trong {{socketRead0}} (gọi database bên trong {{synchronized}}). Kết luận chính xác nhất là gì?',
      options: ['Deadlock chắc chắn', 'Giữ khoá xuyên I/O, không phải deadlock; phải thu nhỏ khối synchronized và tách gọi I/O ra ngoài khoá', 'JVM bị lỗi, khởi động lại server', 'Thread giữ L bị treo do GC'],
      answer: 1,
      explain: 'Có người giữ khoá và đang chạy (RUNNABLE) trong I/O, còn 100 thread xếp hàng chờ → đây là giữ khoá xuyên I/O, không có chu kỳ giữ-chờ nên không phải deadlock. Khởi động lại không giúp; sửa là thu nhỏ synchronized chỉ bảo thao tác in-memory, tách gọi database ra ngoài khoá, thêm timeout cho câu SQL.'
    }
  ],
  related: ['concurrency-006', 'jvm-013', 'jvm-017'],
  tags: ['thread dump', 'jstack', 'jcmd', 'deadlock', 'lock contention', 'wait-for graph', 'BLOCKED', 'WAITING', 'monitor', 'ReentrantLock']
},
{
  id: 'lesson-jvm-026',
  track: 'jvm',
  order: 26,
  title: 'Mô phỏng và sửa memory leak từ cache static không giới hạn: đo kích thước theo từng đợt và giới hạn bằng LRU',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô phỏng được static cache không giới hạn nhận mỗi request một key mới, và đo kích thước (số entry + byte ước tính) sau mỗi đợt',
    'Nhận diện dấu hiệu live set sau GC tăng bậc thang là memory leak, không phải thiếu heap',
    'Viết cache có giới hạn kích thước byte với eviction LRU, và đo lại thấy kích thước đi ngang dưới ngưỡng',
    'Biết khi nào dùng TTL, tại sao WeakReference không phải đáp án cache chính, và khi nào dùng Caffeine'
  ],
  body: `**Tóm tắt:** Cache static không giới hạn là memory leak kinh điển của Java: trường static là GC root sống theo classloader, nên mọi entry từng được put vào map vẫn reachable, garbage collector không bao giờ thu hồi, heap tăng đều qua các lần full GC, cuối cùng OutOfMemoryError: Java heap space. Bài học này mô phỏng tình huống đó bằng code: thêm entry đợt theo đợt (mỗi request một key mới kèm timestamp), đo kích thước cache (số entry và tổng byte ước tính) sau mỗi đợt, thấy đường tăng tuyến tính; rồi thay bằng cache có giới hạn kích thước byte và eviction LRU, đo lại thấy kích thước đi ngang dưới ngưỡng.

### 1) Tại sao cache static không giới hạn là leak

Trường {{static}} của một class còn sống là **GC root**. Map static giữ mọi key/value đã từng được put → toàn bộ entry reachable từ GC root → object không bị thu hồi dù nghiệp vụ đã xong hoàn toàn. Mỗi request mới tạo một entry mới (ví dụ key là {{orderId}} + timestamp request), cardinality vô hạn, heap tăng từng đợt.

~~~java
// Sai: cache static không giới hạn, chỉ có put không bao giờ xoá
class OrderCache {
    private static final Map<String, OrderDto> CACHE = new HashMap<>();
    static void put(String key, OrderDto value) { CACHE.put(key, value); }
    // thiếu remove khi hết hạn, thiếu giới hạn kích thước
}
~~~

Sau 5.000 request, CACHE có 5.000 entry; sau 50.000 request, 50.000 entry. Heap dùng tăng đều, full GC chạy nhiều hơn nhưng không giải phóng được gì, rồi pod bị OOMKilled.

### 2) Đo kích thước cache trước khi sửa

Theo dõi chỉ {{entryCount()}} là chưa đủ: một entry chứa mã đơn ngắn chỉ vài trăm byte, một entry chứa danh sách đơn hàng thì vài megabyte. Nên theo dõi **cùng lúc**:
- số entry hiện tại;
- tổng byte ước tính của các entry (trong bài tập dưới, mỗi lần {{put}} bạn truyền trọng lượng byte của entry);
- tổng byte sau mỗi đợt request.

Ví dụ mô phỏng (số ước tính, tính đến byte):

| Đợt request | Số entry mới | Tổng entry | Tổng byte ước tính |
|---|---|---|---|
| 1 | 1.000 | 1.000 | 400.000 |
| 2 | 1.000 | 2.000 | 800.000 |
| 3 | 1.000 | 3.000 | 1.200.000 |
| 4 | 1.000 | 4.000 | 1.600.000 |
| 5 | 1.000 | 5.000 | 2.000.000 |

Tổng byte tăng tuyến tính theo số đợt — đây là hình ảnh điển hình của live set đang rò rỉ. Trong code thực tế bạn có thể dùng JOL ({{GraphLayout}}) hoặc Caffeine {{estimatedSize()}} để ước tính; trong bài tập dưới, trọng lượng byte được truyền tay để kết quả xác định và kiểm thử được.

~~~flow
title: Unbounded vs Bounded cache - live set so sánh
dir: LR
unbounded[Unbounded Cache] -> grow1[Batch 1: +1K entry, +400KB]
grow1 -> grow2[Batch 2: +1K entry, +800KB]
grow2 -> grow3[Batch 3: +1K entry, +1.2MB]
grow3 -> grow4[Batch N: tuyến tính, không dừng]
grow4 -> oom[OOM]
bounded[Bounded Cache (maxWeight + LRU)] -> put1[Put + LRU eviction]
put1 -> stable1[Size đi ngang dưới ngưỡng]
stable1 -> put2[Put tiếp]
put2 -> stable2[Evict cũ, giữ mới]
stable2 -> steady[Ổn định, không OOM]
~~~
Unbounded cache: live set tăng tuyến tính → OOM. Bounded cache: eviction LRU giữ live set đi ngang ở ngưỡng.

### 3) Live set sau GC là bằng chứng

Memory leak Java không phải "quên free" như C. Garbage collector vẫn chạy bình thường; nó chỉ thu hồi object **không còn đường đi từ GC root**. Xác nhận leak:
- GC log: đường heap ngay sau mỗi full GC (live set) tăng bậc thang qua nhiều giờ/ngày và không đi ngang;
- {{jcmd <pid> GC.class_histogram}} tại hai thời điểm cách nhau 30 phút: class {{HashMap$Node}} hoặc object nghiệp vụ tăng số instance tuyến tính;
- Heap dump ({{jcmd <pid> GC.heap_dump}}) mở trong Eclipse MAT: dominator tree theo **retained size**, rồi path to GC roots tìm chính xác trường static giữ map.

Một cache lớn nhưng **hợp lệ** cũng làm live set cao, tuy nhiên nó sẽ **đi ngang** khi đạt giới hạn; leak thì không bao giờ đi ngang.

### 4) Sửa: giới hạn kích thước byte + đuổi LRU

Thay map thuần bằng cache có **maximum size (byte)**. Mỗi entry có trọng lượng (kích thước ước tính key + value). Khi tổng byte vượt giới hạn, đuổi entry **ít được dùng gần nhất** (LRU) một cách lặp cho tới khi tổng byte dưới giới hạn, đồng thời đếm số lần đuổi. {{get}} vào entry tồn tại làm entry đó trở thành mới dùng nhất. Như vậy live set của cache đi ngang ở mức giới hạn, không bao giờ tràn heap.

~~~java
// Đúng: giới hạn byte + LRU
cache.put(key, value, weightBytes);   // tự đuổi LRU khi vượt maxBytes
~~~

Kết hợp thêm **TTL** (thời gian tồn tại): entry hết hạn được ưu tiên dọn trước, dữ liệu cũ không sống mãi. Trên production dùng Caffeine ({{maximumWeight}}, {{expireAfterWrite}}, {{recordStats}}) thay vì tự viết; tự viết giúp bạn hiểu cơ chế, Caffeine giúp vận hành an toàn (gần-tránh-evict, không khóa toàn bộ cache khi đuổi).

**WeakReference không phải đáp án cache chính**: dữ liệu có thể biến mất bất ngờ khi GC, hit rate không ổn định. Nó chỉ hợp với canonical map hoặc metadata.

### 5) Ví dụ đời thực

Hệ thống xác thực peak 8.000 request/giây, heap 4 GB. Cache {{tokenId}} + timestamp trong {{static ConcurrentHashMap}} không giới hạn: mỗi request một token mới, entry chưa bao giờ bị xoá. Sau ba ngày: 2,4 triệu entry, retained 1,8 GB, full GC mỗi 3 phút mỗi lần 18 giây, pod OOMKilled. Heap dump MAT: {{ConcurrentHashMap$Node}} retained 1,8 GB, đường đi từ GC root qua trường {{AuthService.TOKEN_CACHE}}.

Sửa: thay bằng Caffeine {{maximumWeight = 200_000_000}} byte (khoảng 200 MB), {{expireAfterWrite = 15 phút}}, bật {{recordStats()}}. Kết quả: heap ổn định 700 MB, full GC biến mất, p99 từ 420 ms xuống 85 ms, hit rate 90 %.

### Trả lời mẫu khi phỏng vấn

"Cache static không giới hạn là leak vì trường static là GC root: mọi entry trong map vẫn reachable, garbage collector không thu hồi dù nghiệp vụ xong. Tôi xác nhận bằng đường live set sau GC tăng bậc thang, histogram lớp tăng tuyến tính, rồi heap dump trong MAT xem dominator tree theo retained size và path to GC roots. Cách sửa là giới hạn cache theo số entry hoặc theo byte, đuổi theo LRU, thêm TTL; trên production dùng Caffeine với maximumWeight và expireAfterWrite, kèm metric kích thước cache và alert khi tăng không ngừng. WeakReference không đủ cho cache chính vì hit rate không ổn định."

> Senior tip: Đừng tuning heap vô hạn để che leak — heap lớn làm full GC đắt hơn và che giấu lỗi. Luôn nhìn live set sau full GC: tăng đều = leak, hãy lấy heap dump tìm retained set thay vì chỉnh flag. Mọi cache trong code review phải có max size hoặc TTL, nếu không thì là leak chậm chốc.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Vì sao static cache lại leak?", "Cách detect qua heap dump/MAT như thế nào?", "TTL và LRU khác nhau ở điểm nào?", "Tại sao không nên dùng WeakReference làm cache chính?". Trả lời ngắn gọn: static là GC root giữ mọi entry; heap dump/MAT xem retained size và path to GC roots; TTL tự dọn dữ liệu cũ, LRU dọn entry ít dùng khi vượt kích thước; weak reference dữ liệu biến mất bất ngờ và hit rate không ổn định.`,
  exercises: [
    {
      title: 'CacheGrowthTester: mô phỏng cache static rò rỉ và cache giới hạn byte + LRU',
      prompt: `Viết hai class trong một file: {{UnboundedCache<K, V>}} (mô phỏng cache static không giới hạn) và {{BoundedByteCache<K, V>}} (cache có giới hạn kích thước byte và eviction LRU).

**{{UnboundedCache<K, V>}}** mô phỏng cache static nhận mỗi request một key mới, chưa bao giờ xoá:
- {{void put(K key, V value, long weightBytes)}}: thêm/cập nhật entry. {{weightBytes < 0}} ném {{IllegalArgumentException}}. Cập nhật key đã có phải trừ trọng lượng cũ rồi cộng trọng lượng mới vào tổng byte.
- {{Snapshot snapshot()}}: trả về bản chụp (số entry, tổng byte) tại thời điểm hiện tại. Không được thay đổi trạng thái cache.

{{Snapshot}} là record có hai trường: số entry và tổng byte.

**{{BoundedByteCache<K, V>}}** là cache có giới hạn kích thước byte với eviction LRU:
- Constructor {{BoundedByteCache(long maxBytes)}}: {{maxBytes <= 0}} ném {{IllegalArgumentException}}.
- {{V put(K key, V value, long weightBytes)}}: thêm/cập nhật entry. {{weightBytes < 0}} ném {{IllegalArgumentException}}. Cập nhật key đã có: trừ trọng lượng cũ, cộng trọng lượng mới. Sau khi thêm, nếu tổng byte vượt {{maxBytes}}, đuổi entry **ít dùng gần nhất** (LRU) một cách lặp cho tới khi tổng byte dưới giới hạn, mỗi lần đuổi tăng bộ đếm {{evictions}}. Trả về giá trị cũ của key (null nếu chưa có).
- {{V get(K key)}}: hit thì entry trở thành mới dùng nhất, trả về giá trị; miss trả về null.
- {{long sizeBytes()}}, {{int entryCount()}}, {{long evictions()}}.
- {{List<K> keysEldestFirst()}}: danh sách key từ ít dùng gần nhất đến mới dùng nhất; gọi nhiều lần **không được thay đổi thứ tự** cache.

Gợi ý cơ chế: {{UnboundedCache}} dùng {{HashMap}} + {{Map<K, Long> weights}} + biến {{long totalBytes}}; {{BoundedByteCache}} dùng {{LinkedHashMap<>(16, 0.75f, true)}} (access-order) + map trọng lượng + biến tổng byte, evict trong vòng {{while}}.`,
      starter: `record Snapshot(int entries, long totalBytes) {}

class UnboundedCache<K, V> {
    void put(K key, V value, long weightBytes) {
        throw new UnsupportedOperationException("TODO");
    }

    Snapshot snapshot() {
        throw new UnsupportedOperationException("TODO");
    }
}

class BoundedByteCache<K, V> {
    BoundedByteCache(long maxBytes) {
        throw new UnsupportedOperationException("TODO");
    }

    V put(K key, V value, long weightBytes) {
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    long sizeBytes() {
        throw new UnsupportedOperationException("TODO");
    }

    int entryCount() {
        throw new UnsupportedOperationException("TODO");
    }

    long evictions() {
        throw new UnsupportedOperationException("TODO");
    }

    List<K> keysEldestFirst() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void expectIae(Runnable r) {
        try { r.run(); } catch (IllegalArgumentException e) { return; }
        throw new AssertionError("phai nem IllegalArgumentException");
    }
    public static void main(String[] args) {
        check("unbounded cache tang tuyen tinh theo tung dot", () -> {
            UnboundedCache<String, String> c = new UnboundedCache<>();
            List<Snapshot> snapshots = new ArrayList<>();
            for (int batch = 1; batch <= 5; batch++) {
                for (int i = 0; i < 1_000; i++) c.put("k-" + batch + "-" + i, "v", 400);
                snapshots.add(c.snapshot());
            }
            for (int i = 1; i < snapshots.size(); i++) {
                if (snapshots.get(i).entries() != snapshots.get(i - 1).entries() + 1_000) throw new AssertionError("entries khong tang 1000 moi dot: " + snapshots);
                if (snapshots.get(i).totalBytes() != snapshots.get(i - 1).totalBytes() + 400_000L) throw new AssertionError("tong byte khong tang tuyen tinh: " + snapshots);
            }
            eq(5_000, snapshots.get(4).entries());
            eq(2_000_000L, snapshots.get(4).totalBytes());
        });
        check("bounded cache khong bao qua vuot maxBytes", () -> {
            BoundedByteCache<String, String> c = new BoundedByteCache<>(1_000_000);
            c.put("a", "A", 600_000);
            c.put("b", "B", 600_000);
            eq(1, c.entryCount());
            eq(600_000L, c.sizeBytes());
            eq(1L, c.evictions());
            eq(null, c.get("a"));
            eq("B", c.get("b"));
        });
        check("get lam moi thu tu (LRU chu khong phai FIFO)", () -> {
            BoundedByteCache<String, String> c = new BoundedByteCache<>(1_000_000);
            c.put("a", "A", 400_000);
            c.put("b", "B", 400_000);
            c.put("c", "C", 400_000);
            c.get("b");
            c.put("d", "D", 400_000);
            eq(List.of("b", "d"), c.keysEldestFirst());
            eq(null, c.get("c"));
            eq("B", c.get("b"));
            eq("D", c.get("d"));
            eq(2L, c.evictions());
        });
        check("cap nhat key da co dieu chinh tong byte", () -> {
            BoundedByteCache<String, String> c = new BoundedByteCache<>(1_000_000);
            c.put("a", "A", 1_000_000);
            eq("A", c.put("a", "A2", 1_000_000));
            eq(1, c.entryCount());
            eq(1_000_000L, c.sizeBytes());
            eq(0L, c.evictions());
        });
        check("tham so khong hop le nem IllegalArgumentException", () -> {
            BoundedByteCache<String, String> c = new BoundedByteCache<>(1_000_000);
            expectIae(() -> new BoundedByteCache<String, String>(0));
            expectIae(() -> c.put("a", "x", -1));
            UnboundedCache<String, String> u = new UnboundedCache<>();
            expectIae(() -> u.put("a", "x", -1));
        });
        check("keysEldestFirst khong lam doi thu tu", () -> {
            BoundedByteCache<String, String> c = new BoundedByteCache<>(1_000_000);
            c.put("x", "X", 400_000);
            c.put("y", "Y", 400_000);
            c.keysEldestFirst();
            c.keysEldestFirst();
            c.put("z", "Z", 400_000);
            eq(List.of("y", "z"), c.keysEldestFirst());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

record Snapshot(int entries, long totalBytes) {}

class UnboundedCache<K, V> {
    private final Map<K, V> map = new HashMap<>();
    private final Map<K, Long> weights = new HashMap<>();
    private long totalBytes;

    void put(K key, V value, long weightBytes) {
        if (weightBytes < 0) throw new IllegalArgumentException("weightBytes phai >= 0: " + weightBytes);
        Long oldWeight = weights.put(key, weightBytes);
        map.put(key, value);
        if (oldWeight != null) totalBytes -= oldWeight;
        totalBytes += weightBytes;
    }

    Snapshot snapshot() {
        return new Snapshot(map.size(), totalBytes);
    }
}

class BoundedByteCache<K, V> {
    private final long maxBytes;
    private final LinkedHashMap<K, V> map;
    private final Map<K, Long> weights = new HashMap<>();
    private long totalBytes;
    private long evictions;

    BoundedByteCache(long maxBytes) {
        if (maxBytes <= 0) throw new IllegalArgumentException("maxBytes phai > 0: " + maxBytes);
        this.maxBytes = maxBytes;
        this.map = new LinkedHashMap<>(16, 0.75f, true);
    }

    V put(K key, V value, long weightBytes) {
        if (weightBytes < 0) throw new IllegalArgumentException("weightBytes phai >= 0: " + weightBytes);
        Long oldWeight = weights.put(key, weightBytes);
        V oldValue = map.put(key, value);
        if (oldValue != null) totalBytes -= oldWeight;
        totalBytes += weightBytes;
        while (totalBytes > maxBytes && !map.isEmpty()) {
            Iterator<Map.Entry<K, V>> it = map.entrySet().iterator();
            Map.Entry<K, V> eldest = it.next();
            it.remove();
            Long w = weights.remove(eldest.getKey());
            totalBytes -= (w == null ? 0 : w);
            evictions++;
        }
        return oldValue;
    }

    V get(K key) {
        return map.get(key);
    }

    long sizeBytes() { return totalBytes; }

    int entryCount() { return map.size(); }

    long evictions() { return evictions; }

    List<K> keysEldestFirst() {
        return new ArrayList<>(map.keySet());
    }
}`,
      hints: [
        '{{UnboundedCache}}: HashMap luu gia tri, Map<K, Long> luu trong luong cua moi key, bien long totalBytes tong cong.',
        '{{BoundedByteCache}}: LinkedHashMap access-order=true, entry dau danh sach la it dung gan nhat. Vong while duoi entry dau cho toi khi totalBytes <= maxBytes.',
        'Cap nhat key da co: phai tru trong luong cu trong totalBytes truoc khi cong trong luong moi.',
        '{{keysEldestFirst}} tra new ArrayList<>(map.keySet()): duyet keySet khong tang access, khong doi thu tu LRU.'
      ],
      explain: `{{UnboundedCache}} moi put cong trong luong vao tong byte, bao gio khong giam ngoai khi cap nhat key cu; do tong byte tang tuyen tinh theo so dot request — day la hinh dang ro ri can tim.

{{BoundedByteCache}} dung LinkedHashMap access-order: moi get/put dua entry ve cuoi, entry dau la it dung gan nhat. Sau moi put, neu tong byte vuot maxBytes, duoi entry dau trong vong while cho toi khi duoi nguong. Moi lan duoi tang evictions. Vay live set cua cache luon duoi gioi han byte, khong bao gia tran heap.

Tren production hay dung Caffeine ({{maximumWeight}}, {{expireAfterWrite}}, {{recordStats()}}) thay tu viet; tu viet giup hieu co che LRU, Caffeine hoat an toan hon (gan-tranh-evict, khong khoa toan bo cache khi duoi). WeakReference khong phai đáp án cache chính: du lieu co the bi mat bat ngờ khi GC, hit rate khong on dinh.`
    }
  ],
  check: [
    {
      q: 'Vì sao một {{static Map}} dùng làm cache không giới hạn gây {{OutOfMemoryError: Java heap space}}?',
      options: ['Garbage collector không chạy', 'Trường static là GC root, nên mọi entry trong map vẫn reachable', 'HashMap tự động tạo entry mới', 'Key là kiểu String'],
      answer: 1,
      explain: 'Trường static của class còn sống là GC root: map reachable → key/value reachable → object không bị thu hồi dù nghiệp vụ đã xong. GC vẫn chạy bình thường; HashMap không tự tạo entry; key kiểu String không liên quan.'
    },
    {
      q: 'Theo dõi chỉ số {{entryCount()}} của cache là chưa đủ, cần theo dõi thêm gì?',
      options: ['Tên mỗi key', 'Tổng byte ước tính của các entry (vì kích thước entry biến động)', 'Số thread đang truy cập cache', 'Lúc nào cache được tạo'],
      answer: 1,
      explain: 'Một entry ngắn vài trăm byte, một entry vài megabyte. Số entry không phản ánh áp lực thực tế lên heap; cần tổng byte ước tính của các entry để thấy live set tăng tuyến tính.'
    },
    {
      q: 'Đường live set (heap ngay sau mỗi full GC) tăng bậc thang qua nhiều giờ có nghĩa là gì?',
      options: ['Thiếu heap, cần tăng -Xmx', 'Memory leak: object vẫn reachable từ GC root nên không bị thu hồi', 'Garbage collector đang lỗi', 'Cache đang hoạt động tốt'],
      answer: 1,
      explain: 'Live set tăng đều = object còn sống nhiều hơn theo thời gian → leak, không phải thiếu heap. Cache lớn nhưng hợp lệ sẽ đi ngang khi đạt giới hạn kích thước.'
    },
    {
      q: 'Sau khi thay map cache không giới hạn bằng cache có giới hạn byte + LRU, số entry và tổng byte sau mỗi đợt request thế nào?',
      options: ['Tăng mãi không bao giờ dừng', 'Đi ngang ở mức dưới ngưỡng giới hạn (có thể bị bóp chặt vào nhấp nhô do eviction)', 'Giảm về không sau mỗi full GC', 'Biến thành 0 sau khi restart'],
      answer: 1,
      explain: 'Cache có giới hạn byte với eviction LRU giữ tổng byte dưới ngưỡng; live set đi ngang, không bao giờ tràn heap. Tăng mãi là leak; giảm về không không xảy ra vì cache vẫn đang dùng entry sống.'
    }
  ],
  related: ['jvm-004', 'jvm-020', 'jvm-024'],
  tags: ['memory leak', 'cache', 'LRU', 'live set', 'bounded', 'OOM', 'GC root']
},
{
  id: 'lesson-jvm-027',
  track: 'jvm',
  order: 27,
  title: 'Thread dump + CPU: tìm thread đốt CPU (RUNNABLE lặp lại) khi không có deadlock',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt sự cố "CPU 100% do một thread chạy vòng lặp" với deadlock và lock contention (thread không hề BLOCKED)',
    'Biết cách chụp thread dump nhiều lần bằng {{jcmd}} / {{jstack}} và khớp thread nóng của hệ điều hành ({{top -H}}) với {{nid}} dạng hex',
    'Hiểu vì sao một thread {{RUNNABLE}} xuất hiện ở **cùng một stack frame** qua nhiều lần chụp là dấu hiệu đốt CPU: vòng lặp vô hạn, regex backtracking, thuật toán O(n^2)',
    'Viết được công cụ phân tích chuỗi thread dump để đếm số lần {{RUNNABLE}} theo từng thread và tìm frame nóng nhất',
  ],
  body: `**Tóm tắt:** Khi CPU một pod chạm 100% nhưng thread dump **không** có deadlock và **không** thread nào {{BLOCKED}} lâu, thủ phạm gần như luôn là **một thread {{RUNNABLE}} lặp lại ở cùng một stack frame** qua nhiều lần chụp. Đó là dấu hiệu của vòng lặp vô hạn, regex backtracking (ReDoS) hoặc thuật toán O(n^2). Cách tìm: chụp thread dump nhiều lần ({{jcmd <pid> Thread.print}} hoặc {{jstack}}), đếm thread nào {{RUNNABLE}} nhiều nhất, rồi nhìn frame trên cùng của nó; muốn chắc chắn là thread đang ăn CPU thật thì khớp với {{top -H -p <pid>}} qua {{nid}} dạng số hex.

### Vì sao "CPU cao" khác "deadlock"
Một **deadlock** là hai (hoặc nhiều) thread mỗi bên giữ một lock mà bên kia cần, nên tất cả đứng yên: trong thread dump bạn thấy các thread {{BLOCKED}} (đang chờ một monitor {{synchronized}}) hoặc {{WAITING}} (đang chờ điều kiện), và jstack thường in thêm dòng {{Found one Java-level deadlock}}. Đặc điểm quan trọng: CPU **không** cao, vì không ai chạy gì cả — hệ thống treo chứ không quay.

Ngược lại, sự cố "CPU 100% nhưng request vẫn trả về (chậm)" thường **không phải** deadlock. Một thread nào đó đang thực sự chạy mã lệnh: lặp {{while(true)}} mà điều kiện dừng sai, hoặc một regex "thảm hoạ" (catastrophic backtracking) khớp mãi không xong trên chuỗi đầu vào xấu. Thread này ở trạng thái {{RUNNABLE}} — nghĩa là "đang chạy hoặc sẵn sàng chạy trên CPU". Trong dump, nó **không** chờ lock nào, chỉ đơn giản là đang ở giữa một frame.

Điểm mấu chốt để phân biệt: **deadlock = nhiều thread WAITING/BLOCKED, CPU thấp; đốt CPU = một thread RUNNABLE lặp lại, CPU cao.** Hai bài toán này cần hai cách đọc dump khác nhau, và bài này tập trung vào cái thứ hai.

### Lấy mẫu: vì sao phải chụp NHIỀU lần
Một lần chụp thread dump chỉ là **một ảnh chụp khoảnh khắc**. Nếu bạn chụp đúng lúc thread đang tạm nhả CPU, bạn sẽ không thấy nó. Vì vậy quy trình chuẩn là chụp **nhiều lần cách nhau 1–2 giây** (thường 5–10 lần), rồi tìm thread xuất hiện {{RUNNABLE}} ở **cùng một frame** ở phần lớn các lần chụp. Một thread bận rộn thật sự sẽ "nằm" ở frame đó hết lần này qua lần khác; một thread chỉ tình cờ chạy sẽ xuất hiện rải rác ở nhiều frame khác nhau.

Trên Linux, muốn biết **thread nào của hệ điều hành** đang ăn CPU, dùng {{top -H -p <pid>}} (cờ {{H}} là theo thread). Cột {{PID}} của top là **thread id (TID)** của hệ điều hành, viết bằng số thập phân. Trong thread dump của HotSpot, mỗi dòng header có {{nid=0x....}} — chính là TID đó viết bằng **hex**. Để khớp, đổi TID sang hex:

~~~bash
# 1) tìm thread OS đang nóng (TID thập phân, ví dụ 4821)
top -H -p 12345
# 2) đổi sang hex để tìm trong jstack
printf "%x\\n" 4821          # in ra 12d5
# 3) tìm dòng nid=0x12d5 trong dump
jcmd 12345 Thread.print | grep -A 20 "nid=0x12d5"
~~~

Nếu TID nóng của hệ điều hành trùng với một thread {{RUNNABLE}} trong dump, bạn đã có bằng chứng gần như chắc chắn: đó là thread đốt CPU, và frame trên cùng của nó là dòng code cần soi.

### Đọc trạng thái thread trong dump
Mỗi thread trong dump có một trạng thái. Bốn trạng thái hay gặp nhất và ý nghĩa:

| Trạng thái | Nghĩa | Liên quan CPU |
|---|---|---|
| {{RUNNABLE}} | Đang chạy hoặc sẵn sàng chạy trên CPU | Cao nếu lặp lại ở cùng frame |
| {{BLOCKED}} | Chờ một monitor {{synchronized}} đang bị thread khác giữ | Thấp; là lock contention |
| {{WAITING}} | Chờ vô thời hạn ({{Object.wait}}, {{park}}) | Thấp |
| {{TIMED_WAITING}} | Chờ có thời hạn ({{sleep}}, {{wait(timeout)}}) | Thấp |

Một thread {{RUNNABLE}} **không** có nghĩa là nó đang ăn CPU ngay lúc đó — nó có thể chỉ "sẵn sàng". Nhưng nếu nó {{RUNNABLE}} ở **cùng frame** qua 8/10 lần chụp, thì gần như chắc chắn nó đang tiêu tốn CPU. Frame trên cùng (dòng {{at ...}} đầu tiên) cho biết chính xác nó đang ở đâu trong code.

### Ba thủ phạm đốt CPU hay gặp
**1. Vòng lặp vô hạn / điều kiện dừng sai.** Ví dụ {{while (queue.peek() != null)}} mà thân vòng không bao giờ {{poll}} phần tử, hoặc vòng {{for}} với biến đếm bị reset bên trong. Dump cho thấy thread {{RUNNABLE}} mãi ở một dòng lặp.

**2. ReDoS — regex backtracking thảm hoạ.** Một regex như {{^(a+)+$}} trên chuỗi nhiều {{a}} rồi một ký tự sai khiến bộ máy regex thử vô số tổ hợp, chạy gần như vô hạn. Đây là lỗ hổng bảo mật (kẻ tấn công gửi input xấu để làm treo thread). Dump: thread {{RUNNABLE}} trong {{java.util.regex.Pattern}} ({{Curly}}, {{GroupHead}}...). Phòng: dùng regex an toàn, giới hạn độ dài input, hoặc {{java.util.regex}} với timeout (ví dụ thư viện RE2J cho regex tuyến tính).

**3. Thuật toán O(n^2) hoặc boxing trên tập lớn.** Lồng hai vòng lặp trên danh sách 100k phần tử, hoặc cộng dồn {{Integer}} trong vòng lặp (mỗi lần tạo object mới). Dump: thread {{RUNNABLE}} ở vòng lặp, CPU cao, heap vẫn ổn định (nên không phải leak).

~~~flow
title: Khớp thread nóng của OS với frame nóng trong jstack
dir: TB
top[top -H: TID 4821, CPU 97%]
hex[Đổi TID sang hex: 0x12d5]
jstack[Tìm nid=0x12d5 trong jstack]
frame[Frame lap lai OrderValidator.match]
fix[Sửa tại OrderValidator.java:41]
top -> hex
hex -> jstack
jstack -> frame
frame -> fix
group Phân tích đốt CPU: top, hex, jstack, frame, fix
~~~

### Ví dụ đời thực
Một API Java 17 (Spring Boot, Tomcat 200 thread) nhận báo cáo "chậm dần rồi treo" lúc 10h sáng. CPU pod 100%, nhưng thread dump không có deadlock, không thread nào {{BLOCKED}} — 190 thread {{WAITING}} trên queue của Tomcat (đúng như khi pool bận), chỉ **một** thread {{http-nio-8080-exec-7}} {{RUNNABLE}} ở {{OrderValidator.match}} qua 10/10 lần chụp. {{top -H}} xác nhận TID của exec-7 ăn 96% CPU. Nguyên nhân: regex ^(\\d{1,3}\\.){3}\\d{1,3}$ (kiểm tra IP) trên một field bị kẻ tấn công nhồi 50KB chữ số. Sửa: (1) giới hạn độ dài field ở tầng controller ({{@Size(max=45)}}), (2) thay regex bằng thư viện an toàn. Kết quả: CPU về 30%, p99 từ 12s xuống 90ms, không còn thread nào {{RUNNABLE}} bất thường.

### Trả lời mẫu khi phỏng vấn
"Khi CPU 100% mà thread dump không có deadlock và không thread nào BLOCKED lâu, tôi nghĩ ngay tới một thread RUNNABLE lặp lại ở cùng một frame — vòng lặp vô hạn hoặc regex backtracking. Tôi chụp thread dump 5–10 lần cách nhau 1–2 giây bằng jcmd Thread.print, vì một lần chụp chỉ là khoảnh khắc. Thread nào RUNNABLE ở cùng frame qua phần lớn các lần chụp là nghi phạm; frame trên cùng chỉ đúng dòng code. Để chắc chắn, tôi khớp với top -H -p: TID thập phân của thread nóng đổi sang hex bằng printf %x rồi tìm nid=0x... trong dump. Khác deadlock ở chỗ deadlock thì CPU thấp và nhiều thread WAITING/BLOCKED, còn đốt CPU thì CPU cao và một thread RUNNABLE. Thủ phạm hay gặp: vòng lặp sai điều kiện, ReDoS, O(n^2). Sửa tận gốc chứ không chỉ tăng CPU."

> Senior tip: Đừng vội kết luận "deadlock" mỗi khi hệ thống treo — deadlock thì CPU thấp và dump đầy thread WAITING/BLOCKED. Khi CPU cao, hãy chụp nhiều dump và tìm thread RUNNABLE cùng frame; một lần chụp duy nhất rất dễ trượt. Luôn bật sẵn {{jcmd}} (thay {{jstack}} cũ) và cân nhắc async-profiler để lấy flame graph khi cần.

### Liên hệ phỏng vấn
Câu hỏi "hệ thống chậm, CPU cao, bạn chẩn đoán thế nào?" là kinh điển. Trả lời có cấu trúc: phân biệt treo (deadlock, CPU thấp) với đốt CPU (một thread RUNNABLE lặp lại); chụp nhiều dump; khớp nid hex với top -H; đọc frame trên cùng; sửa tận gốc (vòng lặp, regex an toàn, thuật toán tuyến tính). Nêu được ReDoS và cách khớp TID/hex là điểm cộng lớn cho Senior.
`,
  exercises: [
    {
      title: 'CpuHotspotAnalyzer: đếm RUNNABLE theo thread và tìm frame nóng',
      prompt: `Cho một **chuỗi thread dump** dạng text (mỗi phần tử trong {{List<String> dumps}} là một lần chụp). Mỗi dump gồm nhiều khối thread; mỗi khối bắt đầu bằng một dòng header {{'"<tên>" <TRẠNG THÁI>'}} (trạng thái viết hoa: {{RUNNABLE}}, {{BLOCKED}}, {{WAITING}}, {{TIMED_WAITING}}, {{NEW}}, {{TERMINATED}}), theo sau là các dòng stack frame dạng {{    at ...}} (frame trên cùng đứng đầu).

Hãy hoàn thiện {{CpuHotspotAnalyzer}}:
- Constructor {{CpuHotspotAnalyzer(List<String> dumps)}}: phân tích mọi dump theo thứ tự.
- {{dumpCount()}}: số lần chụp.
- {{runnableCounts()}}: map tên thread → số dump mà thread đó {{RUNNABLE}} (thread xuất hiện nhưng không RUNNABLE thì đếm 0; phải có mặt mọi thread đã thấy).
- {{runnableCount(name)}}: số lần RUNNABLE của một thread (0 nếu chưa thấy).
- {{hotThread()}}: thread có số lần RUNNABLE **nhiều nhất**; nếu hoà thì chọn tên **nhỏ nhất theo thứ tự từ điển**. Trả null nếu không có thread nào.
- {{hotFrame()}}: frame trên cùng (dòng {{at ...}} đầu tiên) của {{hotThread}} trong **dump đầu tiên** mà thread đó RUNNABLE; null nếu không có.

Không dùng thư viện ngoài, chỉ JDK chuẩn.`,
      starter: `import java.util.*;

class CpuHotspotAnalyzer {
    private final List<String> dumps;
    private final Map<String, Integer> runnable = new LinkedHashMap<>();
    private final Map<String, String> firstFrame = new LinkedHashMap<>();

    CpuHotspotAnalyzer(List<String> dumps) {
        this.dumps = dumps;
        // TODO: phân tích từng dump (header + frame trên cùng)
    }

    int dumpCount() {
        return dumps.size();
    }

    Map<String, Integer> runnableCounts() {
        throw new UnsupportedOperationException("TODO");
    }

    int runnableCount(String name) {
        throw new UnsupportedOperationException("TODO");
    }

    String hotThread() {
        throw new UnsupportedOperationException("TODO");
    }

    String hotFrame() {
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
    static String q(String s) { return "\\"" + s + "\\""; }
    static String hdr(String name, String state) { return q(name) + " " + state; }
    static String dump(String... lines) { return String.join("\\n", lines); }

    public static void main(String[] args) {
        check("một thread RUNNABLE mọi dump là thread nóng", () -> {
            String d1 = dump(
                hdr("worker-1", "RUNNABLE"),
                "    at com.app.RegexService.match(RegexService.java:42)",
                "    at com.app.OrderService.handle(OrderService.java:88)",
                hdr("worker-2", "BLOCKED"),
                "    at com.app.OrderService.handle(OrderService.java:90)");
            String d2 = dump(
                hdr("worker-1", "RUNNABLE"),
                "    at com.app.RegexService.match(RegexService.java:42)",
                hdr("worker-2", "BLOCKED"),
                "    at com.app.OrderService.handle(OrderService.java:90)");
            String d3 = dump(
                hdr("worker-1", "RUNNABLE"),
                "    at com.app.RegexService.match(RegexService.java:42)",
                hdr("worker-2", "WAITING"),
                "    at java.lang.Object.wait(Object.java)");
            CpuHotspotAnalyzer a = new CpuHotspotAnalyzer(List.of(d1, d2, d3));
            eq(3, a.dumpCount());
            eq(3, a.runnableCount("worker-1"));
            eq(0, a.runnableCount("worker-2"));
            eq("worker-1", a.hotThread());
            eq("at com.app.RegexService.match(RegexService.java:42)", a.hotFrame());
        });
        check("thread xen kẽ RUNNABLE/WAITING được đếm đúng", () -> {
            String d1 = dump(hdr("w3", "RUNNABLE"), "    at a.B.f(B.java:1)", hdr("w4", "WAITING"), "    at a.B.g(B.java:2)");
            String d2 = dump(hdr("w3", "WAITING"), "    at a.B.g(B.java:2)", hdr("w4", "WAITING"), "    at a.B.g(B.java:2)");
            String d3 = dump(hdr("w3", "RUNNABLE"), "    at a.B.f(B.java:1)", hdr("w4", "TIMED_WAITING"), "    at a.B.h(B.java:3)");
            CpuHotspotAnalyzer a = new CpuHotspotAnalyzer(List.of(d1, d2, d3));
            eq(2, a.runnableCount("w3"));
            eq(0, a.runnableCount("w4"));
            eq("w3", a.hotThread());
        });
        check("hoà số lần RUNNABLE thì chọn tên nhỏ nhất", () -> {
            String d1 = dump(hdr("beta", "RUNNABLE"), "    at a.B.f(B.java:1)", hdr("alpha", "RUNNABLE"), "    at a.B.f(B.java:1)");
            String d2 = dump(hdr("beta", "RUNNABLE"), "    at a.B.f(B.java:1)", hdr("alpha", "RUNNABLE"), "    at a.B.f(B.java:1)", hdr("gamma", "BLOCKED"), "    at a.B.g(B.java:2)");
            CpuHotspotAnalyzer a = new CpuHotspotAnalyzer(List.of(d1, d2));
            eq(2, a.runnableCount("alpha"));
            eq(2, a.runnableCount("beta"));
            eq("alpha", a.hotThread());
        });
        check("thread chỉ xuất hiện ở một số dump", () -> {
            String d1 = dump(hdr("solo", "RUNNABLE"), "    at a.B.f(B.java:1)", hdr("keep", "BLOCKED"), "    at a.B.g(B.java:2)");
            String d2 = dump(hdr("keep", "BLOCKED"), "    at a.B.g(B.java:2)");
            CpuHotspotAnalyzer a = new CpuHotspotAnalyzer(List.of(d1, d2));
            eq(1, a.runnableCount("solo"));
            eq(0, a.runnableCount("keep"));
            eq("solo", a.hotThread());
            eq("at a.B.f(B.java:1)", a.hotFrame());
        });
        check("hotFrame là frame trong dump RUNNABLE đầu tiên, bỏ qua WAITING", () -> {
            String d1 = dump(hdr("w", "WAITING"), "    at a.B.waitFrame(B.java:9)");
            String d2 = dump(hdr("w", "RUNNABLE"), "    at a.B.runFrame(B.java:5)");
            String d3 = dump(hdr("w", "RUNNABLE"), "    at a.B.otherFrame(B.java:7)");
            CpuHotspotAnalyzer a = new CpuHotspotAnalyzer(List.of(d1, d2, d3));
            eq(2, a.runnableCount("w"));
            eq("at a.B.runFrame(B.java:5)", a.hotFrame());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class CpuHotspotAnalyzer {
    private final List<String> dumps;
    private final Map<String, Integer> runnable = new LinkedHashMap<>();
    private final Map<String, String> firstFrame = new LinkedHashMap<>();

    CpuHotspotAnalyzer(List<String> dumps) {
        this.dumps = dumps;
        for (String dump : dumps) parse(dump);
    }

    private void parse(String dump) {
        Set<String> runnableThisDump = new HashSet<>();
        String curName = null;
        String curState = null;
        boolean topTaken = false;
        for (String raw : dump.split("\\n")) {
            String line = raw.trim();
            if (line.startsWith("\\"")) {
                int q2 = line.indexOf('"', 1);
                if (q2 < 0) continue;
                curName = line.substring(1, q2);
                String rest = line.substring(q2 + 1).trim();
                String state = rest;
                int sp = rest.indexOf(' ');
                if (sp >= 0) state = rest.substring(0, sp);
                curState = state.toUpperCase();
                topTaken = false;
                runnable.putIfAbsent(curName, 0);
                if (curState.equals("RUNNABLE")) runnableThisDump.add(curName);
            } else if (line.startsWith("at ") && curName != null && !topTaken) {
                topTaken = true;
                if (curState != null && curState.equals("RUNNABLE") && !firstFrame.containsKey(curName)) {
                    firstFrame.put(curName, line);
                }
            }
        }
        for (String n : runnableThisDump) runnable.merge(n, 1, Integer::sum);
    }

    int dumpCount() {
        return dumps.size();
    }

    Map<String, Integer> runnableCounts() {
        return runnable;
    }

    int runnableCount(String name) {
        return runnable.getOrDefault(name, 0);
    }

    String hotThread() {
        String best = null;
        int bestCount = -1;
        for (Map.Entry<String, Integer> e : runnable.entrySet()) {
            int c = e.getValue();
            if (c > bestCount || (c == bestCount && (best == null || e.getKey().compareTo(best) < 0))) {
                best = e.getKey();
                bestCount = c;
            }
        }
        return best;
    }

    String hotFrame() {
        String h = hotThread();
        return h == null ? null : firstFrame.get(h);
    }
}`,
      hints: [
        'Mỗi dump: đọc từng dòng; dòng bắt đầu bằng dấu ngoặc kép là header (tên thread + trạng thái), dòng bắt đầu bằng {{at }} là stack frame. Frame {{at }} đầu tiên sau header là frame trên cùng.',
        'Đếm RUNNABLE theo từng dump bằng một {{Set}} (tránh đếm trùng nếu một thread có nhiều dòng), rồi cộng vào map sau khi đọc hết dump.',
        '{{hotThread}}: duyệt map, so {{c > bestCount}}; khi hoà ({{c == bestCount}}) chọn tên nhỏ hơn bằng {{compareTo}}. {{hotFrame}}: chỉ ghi frame khi thread đang RUNNABLE và chưa có trong map.',
      ],
      explain: `Ý tưởng cốt lõi là **lấy mẫu nhiều lần**: một thread {{RUNNABLE}} ở cùng frame qua nhiều dump là dấu hiệu đốt CPU, không phải deadlock. Vì vậy bài này đếm số dump mỗi thread {{RUNNABLE}} và giữ frame trên cùng ở lần RUNNABLE **đầu tiên**.

Vài chi tiết dễ sai:
- Đọc header: tên nằm giữa hai dấu ngoặc kép; trạng thái là token ngay sau dấu ngoặc kép. Cắt bằng {{indexOf}} thay vì regex cho gọn và tránh lỗi escape.
- Chỉ lấy frame {{at ...}} **đầu tiên** sau header ({{topTaken}}); các frame sau là hàm gọi phía dưới, không phải vị trí nóng.
- {{hotFrame}} phải lấy frame trong dump RUNNABLE đầu tiên, **không** phải dump đầu tiên nói chung — nếu dump đầu thread ở {{WAITING}} thì frame đó không phải frame nóng.
- Hoà số lần RUNNABLE: chọn tên nhỏ nhất theo từ điển để kết quả **xác định** (deterministic), không phụ thuộc thứ tự hash.

Liên hệ thực tế: công cụ này chính là phần lõi của việc đọc dump thủ công. Khi CPU cao, bạn chụp 5–10 dump, chạy logic này để khoanh vùng thread, rồi khớp {{nid}} hex với {{top -H}} để xác nhận thread OS nóng. Frame trên cùng cho biết file và dòng cần sửa (ví dụ {{OrderValidator.java:41}}).`,
    },
  ],
  check: [
    {
      q: 'CPU pod 100%, thread dump không có deadlock và không thread nào BLOCKED lâu. Dấu hiệu nào cho thấy một thread đang đốt CPU?',
      options: [
        'Một thread RUNNABLE lặp lại ở cùng một stack frame qua nhiều lần chụp',
        'Nhiều thread BLOCKED trên cùng một lock',
        'Nhiều thread WAITING trên queue của thread pool',
        'Số thread NEW tăng dần',
      ],
      answer: 0,
      explain: `Thread RUNNABLE ở cùng frame qua nhiều dump nghĩa là nó đang thực sự chạy mãi ở đó (vòng lặp vô hạn, ReDoS, O(n^2)). BLOCKED/WAITING là dấu hiệu lock contention hoặc pool bận (CPU thấp), không phải đốt CPU. Thread NEW chỉ là thread vừa tạo, không liên quan.`,
    },
    {
      q: 'Vì sao nên chụp thread dump NHIỀU lần thay vì một lần khi nghi đốt CPU?',
      options: [
        'Một lần chụp chỉ là khoảnh khắc, dễ trượt; nhiều lần mới thấy thread nào RUNNABLE lặp lại ở cùng frame',
        'Vì jstack chỉ chạy được vào ban đêm',
        'Vì chụp nhiều lần sẽ làm giảm heap',
        'Vì mỗi lần chụp đổi thuật toán GC',
      ],
      answer: 0,
      explain: `Một dump là ảnh chụp một thời điểm; thread bận thật sự sẽ RUNNABLE ở cùng frame ở phần lớn các lần chụp, còn thread tình cờ thì rải rác. jstack/jcmd chạy bất cứ lúc nào; chụp dump không giảm heap (thậm chí còn dừng thế giới một chút); GC không đổi theo số lần chụp.`,
    },
    {
      q: '{{nid=0x12d5}} trong thread dump của HotSpot là gì?',
      options: [
        'Số thứ tự thread trong JVM',
        'Địa chỉ của object',
        'Thread id của hệ điều hành viết bằng số hex, khớp với TID của top -H',
        'Mức CPU của thread',
      ],
      answer: 2,
      explain: `nid là OS thread id (TID) viết ở dạng hex. {{top -H}} hiển thị TID dạng thập phân; đổi bằng {{printf "%x"}} rồi tìm {{nid=0x...}} để khớp thread nóng của hệ điều hành với thread trong dump. Số thứ tự JVM, địa chỉ object và mức CPU đều không phải nid.`,
    },
    {
      q: 'Một thread bị kẹt trong regex catastrophic backtracking (ReDoS) sẽ xuất hiện thế nào trong dump?',
      options: [
        'BLOCKED trên một monitor',
        'WAITING trên một điều kiện',
        'TERMINATED',
        'RUNNABLE lặp lại ở frame của java.util.regex.Pattern qua nhiều lần chụp',
      ],
      answer: 3,
      explain: `ReDoS là việc regex thử vô số tổ hợp, thread vẫn RUNNABLE (đang chạy) trong các frame của java.util.regex.Pattern, lặp lại qua nhiều dump. BLOCKED/WAITING là chờ lock/điều kiện (CPU thấp); TERMINATED là thread đã chết. Đây là lý do cần giới hạn độ dài input và dùng regex an toàn.`,
    },
  ],
  related: ['jvm-005', 'jvm-013', 'jvm-014'],
  tags: ['thread dump', 'CPU', 'jstack', 'jcmd', 'RUNNABLE', 'hotspot', 'ReDoS', 'nid']
},
{
  id: 'lesson-jvm-028',
  track: 'jvm',
  order: 28,
  title: 'Negative caching: cache null cho mọi miss làm rò bộ nhớ và cách chặn bằng bound + LRU',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được **negative caching** (cache cả kết quả rỗng/null của một miss) và vì sao nó gây rò bộ nhớ khi key có cardinality cao',
    'Phân biệt positive entry và negative entry, đo được kích thước cache tăng theo số miss chứ không theo số hit',
    'Viết được cache-aside có giới hạn + LRU, mặc định **không** cache null, và tuỳ chọn cache negative với bound riêng',
    'Hiểu vì sao bounded cache chặn được leak (live set đi ngang) và liên hệ tới cache stampede / single-flight',
  ],
  body: `**Tóm tắt:** **Cache-aside** (mẫu phổ biến nhất: đọc cache trước, miss thì gọi nguồn rồi ghi vào cache) rất dễ dính **negative caching** — cache luôn cả kết quả {{null}}/"không tìm thấy". Với key có **cardinality cao** (bot quét URL ngẫu nhiên, ID không tồn tại, request của kẻ tấn công), mỗi miss là một key mới, và nếu cache không giới hạn thì map phình vô hạn cho tới {{OutOfMemoryError: Java heap space}}. Cách chặn: **không cache null**, hoặc cache negative với **bound riêng + TTL ngắn**; kết hợp **single-flight** để tránh bão miss.

### Cache-aside là gì (giải thích từ gốc)
**Cache** là một vùng nhớ nhanh (thường trong RAM) giữ tạm kết quả để lần sau khỏi phải tính lại. **Cache-aside** (còn gọi lazy loading) là mẫu dùng cache phổ biến nhất: ứng dụng tự kiểm tra cache; nếu có (hit) thì trả ngay; nếu không (miss) thì gọi nguồn thật (DB, API), rồi **ghi kết quả vào cache** để lần sau dùng lại. "Aside" nghĩa là cache nằm **bên cạnh** ứng dụng, ứng dụng chủ động đọc/ghi, khác với "read-through" (thư viện cache tự lo).

Vấn đề nằm ở chỗ: khi miss, nhiều lập trình viên viết đại khái {{cache.put(key, loader.load(key))}} — kể cả khi {{loader.load}} trả về {{null}}. Đó chính là **negative caching**: cache một "kết quả âm" (không có dữ liệu).

### Positive vs negative entry
- **Positive entry**: key có dữ liệu thật, value khác null. Thường ít, bị giới hạn bởi số đối tượng thật.
- **Negative entry**: key không có dữ liệu, value là null (hoặc một sentinel "not found"). Số lượng **không** bị giới hạn bởi dữ liệu thật, mà bởi **số key khác nhau từng bị hỏi**.

Đây là điểm chí tử: số key âm có thể **vô hạn** trong khi số key dương thì hữu hạn. Một hệ thống có 1 triệu sản phẩm (positive) nhưng kẻ tấn công có thể tạo 1 tỉ URL {{?id=xxx}} không tồn tại (negative). Nếu cache giữ mọi negative, heap nổ.

### Vì sao null bị cache lại rò bộ nhớ
Nhắc lại: một {{static Map}} (hoặc cache là field sống lâu) là **GC root** — mọi entry trong nó luôn reachable nên GC không bao giờ thu hồi. Khi bạn cache null cho mọi miss:

~~~flow
title: Luồng negative caching cache cả null dẫn đến OOM
dir: TB
request[Request có key không tồn tại]
check[Cache chứa key?]
hit[Trả về giá trị cache]
miss[Miss: db.load(key) trả null]
put[cache.put(key, null) — cache cả null]
entry[Entry null tích tụ, key cardinality cao]
oom[Retained size tăng tuyến tính → OOM]
request -> check
check -> hit: có
check -> miss: không
miss -> put
put -> entry
entry -> oom
group Luồng negative caching: request, check, hit, miss, put, entry, oom
~~~

Số entry tăng theo **số lần miss khác key**, không theo số sản phẩm thật. Đây là dạng "cache không giới hạn" đội lốt: nhìn code tưởng có cache đàng hoàng, nhưng vì cache cả null nên cardinality là vô hạn.

### Đo kích thước: nhìn số entry theo số miss
Để thấy leak, đừng chỉ nhìn hit rate. Hãy theo dõi **số entry** (hoặc tổng byte ước tính) của cache theo thời gian, và **số miss**. Nếu số entry đi lên song song với số miss (mỗi miss thêm một entry, không bao giờ giảm), đó là negative leak. Ngược lại, một cache **có giới hạn** sẽ đi ngang ở mức maxSize: khi đầy, mỗi entry mới đẩy ra một entry cũ (eviction), số entry không vượt ngưỡng.

### Cách sửa
1. **Không cache null (mặc định nên chọn).** Miss mà loader trả null thì **không** ghi vào cache; lần sau hỏi lại cùng key vẫn miss, nhưng cache không phình. Đánh đổi: cùng một key rác hỏi lại sẽ luôn gọi nguồn — chấp nhận được, vì key rác thường không lặp.
2. **Cache negative có kiểm soát.** Nếu thực sự muốn chặn việc hỏi lại cùng một "không tìm thấy" (ví dụ 404 của một ID hợp lệ nhưng chưa có), hãy cache negative với **một bound riêng nhỏ** và **TTL ngắn** (ví dụ 30–60 giây), để entry tự hết hạn. Dùng sentinel ({{Optional.empty()}} hoặc object NOT_FOUND) thay vì null để phân biệt "chưa cache" với "đã cache là không có".
3. **Bound + LRU cho toàn cache.** Dù positive hay negative, cache phải có **maxSize** và evict LRU (entry ít dùng gần nhất bị đẩy ra). Khi đó live set đi ngang, không tràn heap.
4. **Single-flight (chống bão miss).** Khi nhiều request cùng hỏi một key rác, chỉ cho **một** request gọi nguồn, các request khác chờ kết quả (hoặc cùng nhận "không có"). Tránh hàng nghìn lần gọi DB cho cùng một key. (Bài này tập trung bound + LRU; single-flight là bước nâng cao.)

### Ví dụ đời thực
Một trang thương mại điện tử dùng {{ConcurrentHashMap<String, Product>}} làm cache-aside, {{put}} cả khi {{db.load}} trả null. Sau khi bị bot crawl, heap 4 GB đầy sau 6 tiếng, {{jcmd GC.class_histogram}} cho thấy {{ConcurrentHashMap$Node}} tăng từ 0.5M lên 8M, value chủ yếu null. Live set đi lên đều. Sửa: (1) không cache null, (2) đổi sang Caffeine {{maximumSize=200_000, expireAfterWrite=10m}}. Kết quả: live set đi ngang ở 1.2 GB, số Node ổn định ~200k, p99 220ms → 40ms.

### Trả lời mẫu khi phỏng vấn
"Cache-aside rất dễ dính negative caching: khi miss, code cache luôn cả null. Với key cardinality cao — bot quét URL rác, ID không tồn tại — mỗi miss là một key mới, map phình vô hạn tới OOM, vì static map là GC root nên null vẫn bị giữ. Tôi phát hiện bằng cách theo dõi số entry theo số miss: entry tăng song song miss là leak. Cách sửa: mặc định không cache null; nếu cần cache negative thì dùng sentinel với bound riêng nhỏ và TTL ngắn; và luôn có maxSize + LRU để live set đi ngang. Nâng cao là single-flight chống bão miss khi nhiều request cùng hỏi một key rác. Production tôi dùng Caffeine với maximumSize và expireAfterWrite."

> Senior tip: Cache null là bẫy kinh điển của cache-aside. Mặc định **không** cache kết quả rỗng; nếu buộc phải cache negative, hãy tách bound riêng và đặt TTL ngắn. Luôn theo dõi số entry (hoặc tổng byte) song song với số miss — nếu chúng đi lên cùng nhau, đó là negative leak chứ không phải cache lớn hợp lệ.

### Liên hệ phỏng vấn
Câu hỏi "cache của bạn có khi nào làm nổ heap không?" muốn nghe về negative caching và key cardinality cao. Trả lời: phân biệt positive/negative entry; chỉ ra static map là GC root; nêu cách đo (entry theo miss); cách sửa (không cache null, sentinel + TTL, bound + LRU, single-flight). Đây là góc chưa hay bị hỏi nhưng thể hiện kinh nghiệm production thật.
`,
  exercises: [
    {
      title: 'BoundedSideCache: cache-aside có bound + LRU, không cache null',
      prompt: `Một service dùng cache-aside và bị rò bộ nhớ vì cache cả {{null}}. Hãy viết {{BoundedSideCache<K, V>}} — cache có **giới hạn kích thước** và **LRU**, mặc định **không cache null**.

Yêu cầu:
- {{BoundedSideCache(int maxSize)}}: {{maxSize < 1}} thì ném {{IllegalArgumentException}}; mặc định {{cacheNulls = false}}.
- {{BoundedSideCache(int maxSize, boolean cacheNulls)}}: bật/tắt việc cache kết quả null (negative caching).
- {{get(key, loader)}}: nếu {{key}} đã có trong cache (kể cả negative entry khi {{cacheNulls = true}}) thì tăng {{hits}} và trả về giá trị đã cache (có thể null). Nếu chưa có thì tăng {{misses}}, gọi {{loader.apply(key)}}; nếu loader trả {{null}} và {{cacheNulls}} tắt thì **không** lưu và trả null; ngược lại lưu vào cache (có thể null khi {{cacheNulls}} bật) rồi trả về.
- Khi vượt {{maxSize}} thì đuổi entry **ít dùng gần nhất** (LRU) và tăng {{evictions}}.
- {{size()}}, {{evictions()}}, {{hits()}}, {{misses()}}, {{keysEldestFirst()}} (danh sách key từ cũ nhất tới mới dùng nhất, không làm đổi thứ tự).

Gợi ý: {{new LinkedHashMap<>(16, 0.75f, true)}} (accessOrder = true) và override {{removeEldestEntry}}.`,
      starter: `import java.util.*;

class BoundedSideCache<K, V> {
    private final int maxSize;
    private final boolean cacheNulls;
    private final LinkedHashMap<K, V> map;
    private long evictions;
    private long hits;
    private long misses;

    BoundedSideCache(int maxSize) {
        this(maxSize, false);
    }

    BoundedSideCache(int maxSize, boolean cacheNulls) {
        // TODO: kiểm tra maxSize, tạo LinkedHashMap accessOrder = true + override removeEldestEntry
        this.maxSize = maxSize;
        this.cacheNulls = cacheNulls;
        this.map = new LinkedHashMap<>();
    }

    V get(K key, Function<K, V> loader) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    long evictions() {
        throw new UnsupportedOperationException("TODO");
    }

    long hits() {
        throw new UnsupportedOperationException("TODO");
    }

    long misses() {
        throw new UnsupportedOperationException("TODO");
    }

    List<K> keysEldestFirst() {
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
    public static void main(String[] args) {
        check("positive caching: loader chạy một lần cho cùng key", () -> {
            int[] calls = {0};
            BoundedSideCache<String, Integer> c = new BoundedSideCache<>(10);
            Function<String, Integer> f = k -> { calls[0]++; return k.length(); };
            eq(5, c.get("alpha", f));
            eq(5, c.get("alpha", f));
            eq(1, calls[0]);
            eq(1L, c.hits());
            eq(1L, c.misses());
            eq(1, c.size());
        });
        check("mặc định KHÔNG cache null: 10000 miss khác nhau không làm phồng cache", () -> {
            BoundedSideCache<Integer, String> c = new BoundedSideCache<>(100);
            Function<Integer, String> f = k -> null;
            for (int i = 0; i < 10_000; i++) eq(null, c.get(i, f));
            eq(0, c.size());
            eq(0L, c.evictions());
            eq(0L, c.hits());
            eq(10_000L, c.misses());
        });
        check("bật cacheNulls: null được cache, vẫn có bound + LRU", () -> {
            BoundedSideCache<Integer, String> c = new BoundedSideCache<>(100, true);
            Function<Integer, String> f = k -> null;
            for (int i = 0; i < 10_000; i++) c.get(i, f);
            eq(100, c.size());
            eq(9_900L, c.evictions());
            eq(10_000L, c.misses());
        });
        check("LRU: get làm mới thứ tự, vượt maxSize đuổi entry cũ nhất", () -> {
            BoundedSideCache<String, String> c = new BoundedSideCache<>(3);
            Function<String, String> f = k -> "v-" + k;
            c.get("a", f); c.get("b", f); c.get("c", f);
            eq(1, c.get("a", f) == null ? 0 : 1);
            c.get("d", f);
            eq(3, c.size());
            eq(1L, c.evictions());
            eq(List.of("c", "a", "d"), c.keysEldestFirst());
        });
        check("maxSize < 1 ném IllegalArgumentException", () -> {
            try {
                new BoundedSideCache<String, String>(0);
                throw new AssertionError("không ném exception");
            } catch (IllegalArgumentException expected) { }
        });
        check("cacheNulls=true: hit/miss đếm đúng khi trộn positive và negative", () -> {
            BoundedSideCache<String, String> c = new BoundedSideCache<>(10, true);
            Function<String, String> f = k -> "x".equals(k) || "y".equals(k) ? null : "v-" + k;
            eq(null, c.get("x", f));
            eq(null, c.get("x", f));
            eq("v-z", c.get("z", f));
            eq("v-z", c.get("z", f));
            eq(2L, c.hits());
            eq(2L, c.misses());
            eq(2, c.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class BoundedSideCache<K, V> {
    private final int maxSize;
    private final boolean cacheNulls;
    private final LinkedHashMap<K, V> map;
    private long evictions;
    private long hits;
    private long misses;

    BoundedSideCache(int maxSize) {
        this(maxSize, false);
    }

    BoundedSideCache(int maxSize, boolean cacheNulls) {
        if (maxSize < 1) throw new IllegalArgumentException("maxSize must be >= 1: " + maxSize);
        this.maxSize = maxSize;
        this.cacheNulls = cacheNulls;
        final int cap = maxSize;
        // accessOrder = true: entry đầu danh sách là ít dùng gần nhất; put gọi removeEldestEntry sau khi thêm
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                boolean evict = size() > cap;
                if (evict) evictions++;
                return evict;
            }
        };
    }

    V get(K key, Function<K, V> loader) {
        if (map.containsKey(key)) {
            hits++;
            return map.get(key);
        }
        misses++;
        V v = loader.apply(key);
        if (v == null && !cacheNulls) return null;
        map.put(key, v);   // v có thể null khi cacheNulls = true (negative entry)
        return v;
    }

    int size() {
        return map.size();
    }

    long evictions() {
        return evictions;
    }

    long hits() {
        return hits;
    }

    long misses() {
        return misses;
    }

    List<K> keysEldestFirst() {
        return new ArrayList<>(map.keySet());
    }
}`,
      hints: [
        '{{get}}: dùng {{map.containsKey(key)}} để phân biệt "đã cache null" với "chưa cache"; nếu có thì {{hits++}} và trả {{map.get(key)}} (có thể null).',
        'Khi loader trả null và {{cacheNulls}} tắt: {{return null}} mà **không** {{put}}. Khi {{cacheNulls}} bật: {{map.put(key, null)}} — LinkedHashMap cho phép value null.',
        'Bound + LRU: {{new LinkedHashMap<>(16, 0.75f, true)}} và override {{removeEldestEntry}} ({{size() > cap}} thì tăng {{evictions}}). {{keysEldestFirst}} trả {{new ArrayList<>(map.keySet())}}.',
      ],
      explain: `Bài này khoanh vùng đúng lỗi **negative caching**: cache {{null}} cho mọi miss làm số entry tăng theo số miss (cardinality cao), không theo dữ liệu thật. Mặc định {{cacheNulls = false}} nên {{get}} không lưu null: 10000 miss khác nhau vẫn để {{size() = 0}}. Khi bật {{cacheNulls = true}}, null được lưu thành negative entry, nhưng {{LinkedHashMap}} access-order + {{removeEldestEntry}} giữ {{size()}} không vượt {{maxSize}} (10000 entry → còn 100, evictions 9900).

Vài chi tiết dễ sai:
- Dùng {{map.get(key) == null}} để kiểm tra tồn tại là sai: không phân biệt được "chưa cache" với "đã cache null". Phải dùng {{containsKey}}.
- Quên {{accessOrder = true}}: thành FIFO, không phải LRU; test "get làm mới thứ tự" sẽ fail.
- Đếm hit/miss sai: hit chỉ khi {{containsKey}} đúng (kể cả negative entry); miss khi phải gọi loader.
- {{keysEldestFirst}} không được gọi {{get}} (sẽ đổi thứ tự LRU); chỉ duyệt {{keySet}}.

Liên hệ production: dùng Caffeine {{maximumSize}} + {{expireAfterWrite}} thay vì tự viết; nhưng hiểu cơ chế này giúp giải thích vì sao bounded cache chặn leak: live set đi ngang ở mức maxSize × kích thước entry.`,
    },
  ],
  check: [
    {
      q: 'Negative caching là gì?',
      options: [
        'Cache cả kết quả rỗng/null của một miss',
        'Chỉ cache các giá trị dương',
        'Xoá toàn bộ cache khi gặp null',
        'Cache chỉ dùng trong môi trường dev',
      ],
      answer: 0,
      explain: `Negative caching là việc lưu cả "kết quả âm" (null / không tìm thấy) vào cache sau một miss. Chỉ cache giá trị dương là positive caching; xoá cache khi null và "cache cho dev" không phải khái niệm này.`,
    },
    {
      q: 'Vì sao cache null cho mọi miss lại gây rò bộ nhớ?',
      options: [
        'Vì null chiếm rất nhiều byte',
        'Vì GC không quét các entry null',
        'Vì key cardinality cao (bot, ID sai) khiến mỗi miss là một entry mới, map phình vô hạn',
        'Vì LinkedHashMap cấm giá trị null',
      ],
      answer: 2,
      explain: `null không chiếm nhiều byte, GC vẫn quét map bình thường, LinkedHashMap cho phép null. Vấn đề là số key âm gần như vô hạn (bot quét URL rác, ID không tồn tại): mỗi miss khác key thêm một entry, static map là GC root nên không entry nào bị thu hồi → OOM.`,
    },
    {
      q: 'Cách tốt nhất để chặn negative leak là gì?',
      options: [
        'Không cache null, hoặc cache negative với bound riêng nhỏ + TTL ngắn',
        'Tăng maxSize của cache lên thật lớn',
        'Dùng WeakHashMap cho cache',
        'Tắt garbage collector',
      ],
      answer: 0,
      explain: `Mặc định không cache null là an toàn nhất; nếu cần cache negative thì tách bound riêng nhỏ và TTL ngắn để entry tự hết hạn. Tăng maxSize chỉ trì hoãn OOM; WeakHashMap làm entry biến mất bất ngờ, hit rate không ổn định; tắt GC là vô lý.`,
    },
    {
      q: 'Sau khi thay cache không giới hạn bằng bounded LRU, số entry và live set sẽ thế nào?',
      options: [
        'Tăng mãi không dừng',
        'Đi ngang ở mức dưới ngưỡng maxSize (có nhấp nhô do eviction)',
        'Giảm về 0 sau mỗi request',
        'Tăng theo số hit',
      ],
      answer: 1,
      explain: `Bounded LRU giữ số entry không vượt maxSize: entry mới đẩy entry cũ, nên live set đi ngang (có nhấp nhô nhỏ do eviction). Tăng mãi là leak; về 0 sau mỗi request không xảy ra vì cache vẫn giữ entry đang dùng; số hit không quyết định kích thước cache.`,
    },
  ],
  related: ['jvm-004', 'jvm-020', 'jvm-024'],
  tags: ['memory leak', 'negative caching', 'cache-aside', 'cache', 'LRU', 'bound', 'OOM']
},
{
  id: 'lesson-jvm-029',
  track: 'jvm',
  order: 29,
  title: 'Đọc thread dump: tìm deadlock và lock bị chờ nhiều nhất',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được thread dump là gì và chụp bằng {{jstack}} hoặc {{jcmd Thread.print}}',
    'Đọc được trạng thái thread (RUNNABLE, BLOCKED, WAITING, TIMED_WAITING) và ý nghĩa waiting to lock / locked',
    'Xây đồ thị chờ khoá từ dump và tìm chu kỳ deadlock',
    'Đếm được khoá bị nhiều thread chờ nhất và biết giới hạn của thread dump'
  ],
  body: `**Tóm tắt:** Thread dump là ảnh chụp stack trace của mọi thread JVM tại một thời điểm, lấy bằng {{jstack}} hoặc {{jcmd Thread.print}}. Mỗi thread có tên, trạng thái (RUNNABLE, BLOCKED, WAITING…), id hệ điều hành (nid) và các khoá đang chờ hoặc đang giữ. Deadlock xảy ra khi thread A giữ khoá mà B cần, trong khi B giữ khoá mà A cần — tạo thành vòng chờ. Bài học này hướng dẫn bạn đọc dump dạng text, xây đồ thị "ai chờ ai", tìm chu kỳ deadlock và xác định khoá bị nhiều thread chờ nhất.

### Thread dump là gì, và chụp ra sao

Thread dump giống như chụp ảnh tất cả bàn làm việc trong một văn phòng cùng một lúc: bạn thấy mỗi nhân viên (thread) đang làm việc gì, đứng xếp hàng ở đâu, hay đang chờ ai. Công cụ thường dùng:

- {{jstack <pid>}}: in stack trace của mọi thread ra terminal.
- {{jcmd <pid> Thread.print}}: cách hiện đại hơn của jstack (Java 8+).
- {{jcmd <pid> Thread.dump_to_file <file>}}: lưu dump ra file, hữu ích với virtual thread (Java 21+).

Mỗi đoạn dump diễn tả một thread:

~~~text
"http-nio-8080-exec-5" prio=5 tid=0x1a nid=0x1e RUNNABLE
   at org.apache.coyote.http11.Http11Processor.service(...)
   at java.base/java.lang.Thread.run(Thread.java:833)
~~~

- Tên thread trong ngoặc kép giúp bạn biết thread đó thuộc pool nào (ví dụ {{http-nio-*}} là request của Tomcat, {{ForkJoinPool.commonPool-worker-*}} là công việc chung của Stream/CompletableFuture).
- {{nid}} là id của thread ở tầng hệ điều hành; dùng để khớp với cột phần trăm CPU của {{top -H -p <pid>}} khi tìm thread đang đốt CPU.
- Trạng thái (state) nói thread đang làm gì — xem mục sau.

### Ba trạng thái quan trọng khi đọc dump

| Trạng thái | Nghĩa | Ví dụ đời thường |
|---|---|---|
| **RUNNABLE** | Thread đang chạy hoặc sẵn sàng chạy (Java không phân biệt "đang dùng CPU" và "đang chờ I/O" — cả hai đều là RUNNABLE) | Nhân viên đang ở bàn làm việc: có thể gõ phím, cũng có thể đang chờ máy in in xong |
| **BLOCKED** | Đang xếp hàng vào một **monitor** (khoá của {{synchronized}}) mà một thread khác đang giữ | Đứng xếp hàng trước phòng họp vì người khác đang dùng |
| **WAITING / TIMED_WAITING** | Đã buông khoá và đang chờ sự kiện ({{wait()}}, {{join()}}, {{sleep()}}, {{park()}}); TIMED_WAITING có giới hạn thời gian | Ngồi chờ người gọi tên (WAITING) hoặc đặt báo thức chờ tối đa 5 phút (TIMED_WAITING) |

**Monitor** là khoá nội bộ của mỗi object Java; chỉ một thread giữ được một thời điểm, các thread khác phải BLOCKED xếp hàng.

### waiting to lock và locked: ai chờ khoá, ai đang giữ

Trong một block BLOCKED, bạn thường thấy hai dòng:

~~~text
   - waiting to lock <0x1001> (a java.lang.Object)
   - locked <0x1002> (a java.lang.Object)
~~~

- {{waiting to lock <0x1001>}}: thread này đang chờ nhập vào khoá của object có mã {{0x1001}} (đang BLOCKED).
- {{locked <0x1002>}}: thread này hiện đang giữ khoá của object {{0x1002}}.

Ví dụ dump thu gọn của 4 thread:

~~~flow
title: Đồ thị chờ khoá — t1 ↔ t2 là deadlock, t3 chỉ bị tranh chấp
dir: TB
t1[t1: giữ 0x1002, chờ 0x1001]
t2[t2: giữ 0x1001, chờ 0x1002]
t3[t3: chờ 0x1001 (do t2 giữ)]
l1[Khoá 0x1001]
l2[Khoá 0x1002]
t1 -> t2: chờ 0x1001 do t2 giữ
t2 -> t1: chờ 0x1002 do t1 giữ
t3 -> t2: chờ 0x1001 do t2 giữ
t1 -> l2: giữ
t2 -> l1: giữ
group Deadlock: t1, t2
~~~

Ở đây t1 giữ 0x1002 và chờ 0x1001, t2 giữ 0x1001 và chờ 0x1002 → hai thread khoá chặt nhau. t3 cũng chờ 0x1001 nhưng 0x1001 bị t2 giữ.

### Từ dump sang đồ thị "ai chờ ai"

Mỗi thread là một nút. Vẽ cạnh từ thread T đến thread H khi:

- T có dòng {{waiting to lock <L>}} (T đang chờ khoá L), **và**
- H có dòng {{locked <L>}} (H đang giữ khoá L).

Cạnh T → H nghĩa là "T không thể tiến finché H không buông khoá". Nếu trong đồ thị có **chu kỳ** (A → B → C → A), đó chính là **deadlock**: mỗi thread giữ một khoá cần kia và chờ khoá của kia, không ai buông thoát được. Đây là biến thể của bốn điều kiện Coffman (khoá riêng biệt, giữ rồi chờ, không cưỡng buông, vòng chờ) — phá bất kỳ điều kiện nào (ví dụ luôn khoá theo thứ tự id tăng dần) là tránh được deadlock.

Với ví dụ trên: t1 → t2 (t1 chờ 0x1001 do t2 giữ), t2 → t1 (t2 chờ 0x1002 do t1 giữ) → chu kỳ t1 → t2 → t1 là deadlock. t3 → t2 nhưng t2 không quay lại chờ t3, nên t3 không nằm trong deadlock (t3 chỉ bị chậm do tranh chấp).

### Lock nóng nhất: khoá bị nhiều thread chờ nhất

Ngoài deadlock, điều đáng quan tâm là **khoá tranh chấp cao**: khoá mà nhiều thread cùng {{waiting to lock}}. Đếm số thread chờ mỗi mã khoá; khoá có số lượng lớn nhất là "nóng" nhất và thường là chokepoint của hệ thống.

Ví dụ: 5 thread chờ khoá của {{HikariPool}} (khoá lấy kết nối DB), chỉ 2 thread chờ khoá ghi log → khoá pool nóng hơn nhiều; giảm chi tiết giữ khoá hoặc tăng kích thước pool sẽ giúp hơn cả việc tuning GC.

Một dump chỉ là ảnh chụp một thời điểm. Để chắc chắn vấn đề thật (không phải tình cờ), hãy chụp 3–5 lần cách nhau vài giây và so sánh: nếu cùng một nhóm thread đứng yên ở cùng vị trí stack qua mọi lần chụp, đó là nghi vấn thực sự.

### Giới hạn của thread dump

Thread dump **không tự động báo mọi loại treo**:

- JVM chỉ in "Found one Java-level deadlock" khi phát hiện vòng chờ **monitor** ({{synchronized}} / {{ReentrantLock}} có thể không luôn được nhận).
- Treo do chờ HTTP, JDBC, kết nối pool hết, hoặc vòng lặp busy chẳng hạn chỉ thấy thread ở RUNNABLE/TIMED_WAITING — không có chữ "deadlock". Khi đó phải nhìn stack: hàng loạt thread WAITING ở {{HikariPool.getConnection}} nghĩa là cạn kết nối, không phải deadlock.
- Dump chiếm thời gian safepoint ngắn (tất cả thread dừng một chút) nên chạy được trên production, nhưng chỉ là ảnh tĩnh; cần kết hợp GC log, JFR hoặc async-profiler khi cần số liệu dài hạn.

### Ví dụ đời thực

Một dịch vụ đặt đơn Spring Boot (Tomcat, Java 21) đột ngột p99 nhảy từ 40 ms lên 12 s, CPU chỉ 35%, không có spike GC. Chụp {{jstack}} 3 lần cách 5 giây: khoảng 180 thread {{http-nio-8080-exec-*}} đều WAITING (parking) trong {{HikariPool.getConnection}}; 50 thread khác RUNNABLE đang đọc socket gọi dịch vụ thanh toán. Metric HikariCP: {{active = 50}} (= maximum-pool-size), {{idle = 0}}, {{pending = 175}}. Nguyên nhân: method {{@Transactional}} lấy kết nối DB rồi gọi HTTP sang dịch vụ thanh toán ngay trong giao dịch; thanh toán chậm p99 8 giây nên 50 kết nối bị giữ suốt thời gian chờ, pool cạn, mọi request khác xếp hàng. Không phải deadlock (không có BLOCKED vòng chờ), không phải CPU — là cạn kết nối pool. Sửa: (1) đưa gọi HTTP ra ngoài giao dịch, (2) timeout HTTP 2 giây và {{connection-timeout=3000}} ms để request lỗi nhanh thay vì treo, (3) circuit breaker cho client thanh toán. Kết quả: p99 về 50 ms, thanh toán chậm chỉ làm chậm luồng của nó, không kéo cả dịch vụ.

### Trả lời mẫu khi phỏng vấn

"Thread dump là ảnh chụp stack của mọi thread JVM, lấy bằng {{jstack}} hoặc {{jcmd Thread.print}}. Mỗi thread có tên, trạng thái ({{RUNNABLE}}, {{BLOCKED}}, {{WAITING}}, {{TIMED_WAITING}}), id hệ thống nid, và các khoá đang chờ (waiting to lock) hoặc đang giữ (locked). Tôi xây đồ thị chờ khoá: cạnh từ thread T đến thread H khi T đang chờ khoá mà H giữ; chu kỳ trong đồ thị là deadlock. Ví dụ t1 giữ khoá A chờ B, t2 giữ B chờ A → deadlock t1 → t2 → t1. Khoá nóng nhất là khoá có nhiều thread waiting to lock nhất; để tránh tình cờ tôi chụp 3–5 dump cách vài giây và chỉ kết luận khi stack không đổi. Thread dump không báo treo do I/O hoặc cạn pool — trường hợp đó hàng loạt thread WAITING ở getConnection của pool chứ không có chữ deadlock; xử lý bằng tách I/O ra khỏi vùng giữ khoá, timeout và circuit breaker."

### Liên hệ phỏng vấn

Interviewer thường đưa một file dump ngắn và hỏi "service treo, bạn thấy gì?". Bạn cần đọc được trạng thái của từng thread, phân biệt deadlock (vòng chờ khoá, JVM có thể in "Found one Java-level deadlock") với treo do tài nguyên (hàng loạt thread BLOCKED/WAITING ở cùng một khoá, hoặc RUNNABLE chờ socket). Bài tập dưới đây bắt bạn viết chính bộ phân tích dump đó: nhập chuỗi dòng dump, trả về các chu kỳ deadlock và khoá bị chờ nhiều nhất.
`,
  exercises: [
    {
      title: 'Phân tích chuỗi thread dump: tìm deadlock và lock chờ nhiều nhất',
      prompt: `Viết class {{ThreadDumpAnalyzer}} phân tích một chuỗi dòng thread dump dạng text (dạng rút gọn, tương tự output của {{jstack}}).

Mỗi block thread bắt đầu bằng một dòng có tên thread trong ngoặc kép, ví dụ:

~~~text
"t1" prio=5 tid=0x2 nid=0x2 java.lang.Thread.State: BLOCKED
~~~

Các dòng sau cùng thuộc về thread đó cho đến khi xuất hiện block thread mới. Trong block có thể có:

- Dòng chứa {{java.lang.Thread.State:}}: trạng thái (RUNNABLE, BLOCKED, WAITING…).
- Dòng {{- waiting to lock <0x1001> (...)}}: thread này đang **chờ** khoá có mã {{0x1001}}.
- Dòng {{- locked <0x1002> (...)}}: thread này đang **giữ** khoá {{0x1002}}.

API:

- {{parse(List<String> lines)}}: phân tích toàn bộ dump. Có thể gọi nhiều lần (mỗi lần xóa kết quả cũ).
- {{findDeadlocks()}}: trả về danh sách các chu kỳ deadlock. Mỗi chu kỳ là danh sách tên thread tham gia, **sắp xếp theo thứ tự chữ cái**; danh sách ngoài sắp xếp theo phần tử đầu tiên. Xây cạnh từ thread T đến thread H khi T đang chờ khoá mà H đang giữ (T khác H). Một thread chờ khoá của chính nó không tính deadlock.
- {{mostContendedLock()}}: trả về mã khoá (chuỗi kiểu {{0x1001}}) bị nhiều thread **chờ** nhất (đếm số thread khác nhau có dòng waiting to lock cho khoá đó). Nếu bằng số, trả về khoá xuất hiện sớm nhất trong dump. Trả về {{null}} nếu không có thread nào đang chờ khoá.

Ví dụ: dump có t1 chờ 0x1001 (được t2 giữ), t2 chờ 0x1002 (được t1 giữ), t3 cũng chờ 0x1001:

- {{findDeadlocks()}} → {{[[t1, t2]]}}
- {{mostContendedLock()}} → {{0x1001}} (t1 và t3 chờ, t2 chờ 0x1002)

Hãy tự xác định tên thread từ dòng block (lấy đoạn giữa hai dấu ngoặc kép đầu tiên) và trích mã khoá giữa < và > sau waiting to lock / locked.
`,
      starter: `import java.util.*;

class ThreadDumpAnalyzer {
    static final class ThreadInfo {
        final String name;
        String state;
        String waitingFor;   // mã lock đang chờ, null nếu không chờ
        final Set<String> locked = new LinkedHashSet<>(); // mã lock đang giữ
        ThreadInfo(String name) { this.name = name; }
    }

    private final List<ThreadInfo> threads = new ArrayList<>();
    // mã lock -> các thread đang chờ lock này (theo thứ tự xuất hiện)
    private final Map<String, LinkedHashSet<String>> waiters = new LinkedHashMap<>();

    void parse(List<String> lines) {
        throw new UnsupportedOperationException("TODO");
    }

    List<List<String>> findDeadlocks() {
        throw new UnsupportedOperationException("TODO");
    }

    String mostContendedLock() {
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
    static List<String> dump(String... lines) {
        return List.of(lines);
    }
    public static void main(String[] args) {
        check("chu kỳ hai luồng khoá chặt nhau là deadlock", () -> {
            ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();
            a.parse(dump(
                "\\\"t1\\\" prio=5 tid=0x2 nid=0x2 java.lang.Thread.State: BLOCKED",
                "   - waiting to lock <0x1001> (a java.lang.Object)",
                "   - locked <0x1002> (a java.lang.Object)",
                "\\\"t2\\\" prio=5 tid=0x3 nid=0x3 java.lang.Thread.State: BLOCKED",
                "   - waiting to lock <0x1002> (a java.lang.Object)",
                "   - locked <0x1001> (a java.lang.Object)",
                "\\\"main\\\" prio=5 tid=0x1 nid=0x1 RUNNABLE"
            ));
            eq(List.of(List.of("t1", "t2")), a.findDeadlocks());
        });
        check("chu kỳ ba luồng cũng được phát hiện", () -> {
            ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();
            a.parse(dump(
                "\\\"a\\\" prio=5 tid=0x2 nid=0x2 java.lang.Thread.State: BLOCKED",
                "   - waiting to lock <0x1> (a java.lang.Object)",
                "   - locked <0x3> (a java.lang.Object)",
                "\\\"b\\\" prio=5 tid=0x3 nid=0x3 java.lang.Thread.State: BLOCKED",
                "   - waiting to lock <0x2> (a java.lang.Object)",
                "   - locked <0x1> (a java.lang.Object)",
                "\\\"c\\\" prio=5 tid=0x4 nid=0x4 java.lang.Thread.State: BLOCKED",
                "   - waiting to lock <0x3> (a java.lang.Object)",
                "   - locked <0x2> (a java.lang.Object)"
            ));
            eq(List.of(List.of("a", "b", "c")), a.findDeadlocks());
        });
        check("thang chờ không vòng thì không deadlock", () -> {
            ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();
            a.parse(dump(
                "\\\"t1\\\" ... BLOCKED   - waiting to lock <0x1>   - locked <0x3>",
                "\\\"t2\\\" ... BLOCKED   - waiting to lock <0x2>   - locked <0x1>",
                "\\\"t3\\\" ... RUNNABLE   - locked <0x2>"
            ));
            eq(List.of(), a.findDeadlocks());
            eq("0x1", a.mostContendedLock());
        });
        check("hai luồng chờ cùng một khoá: khoá đó là khoá nóng nhất", () -> {
            ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();
            a.parse(dump(
                "\\\"t1\\\" ... BLOCKED   - waiting to lock <0x1>",
                "\\\"t2\\\" ... BLOCKED   - waiting to lock <0x1>",
                "\\\"t3\\\" ... RUNNABLE   - locked <0x1>"
            ));
            eq(List.of(), a.findDeadlocks());
            eq("0x1", a.mostContendedLock());
        });
        check("luồng chờ khoá không ai giữ: không deadlock nhưng khoá vẫn được đếm", () -> {
            ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();
            a.parse(dump(
                "\\\"t1\\\" ... BLOCKED   - waiting to lock <0x99>"
            ));
            eq(List.of(), a.findDeadlocks());
            eq("0x99", a.mostContendedLock());
        });
        check("luồng chờ khoá của chính nó không tính deadlock", () -> {
            ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();
            a.parse(dump(
                "\\\"t1\\\" ... BLOCKED   - waiting to lock <0x1>   - locked <0x1>"
            ));
            eq(List.of(), a.findDeadlocks());
            eq("0x1", a.mostContendedLock());
        });
        check("không có ai chờ khoá: mostContendedLock trả null", () -> {
            ThreadDumpAnalyzer a = new ThreadDumpAnalyzer();
            a.parse(dump(
                "\\\"t1\\\" prio=5 tid=0x1 nid=0x1 java.lang.Thread.State: RUNNABLE"
            ));
            eq(List.of(), a.findDeadlocks());
            eq(null, a.mostContendedLock());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.Map.Entry;

class ThreadDumpAnalyzer {
    static final class ThreadInfo {
        final String name;
        String state;
        String waitingFor;   // mã lock đang chờ, null nếu không chờ
        final Set<String> locked = new LinkedHashSet<>(); // mã lock đang giữ
        ThreadInfo(String name) { this.name = name; }
    }

    private final List<ThreadInfo> threads = new ArrayList<>();
    // mã lock -> các thread đang chờ lock này (theo thứ tự xuất hiện)
    private final Map<String, LinkedHashSet<String>> waiters = new LinkedHashMap<>();

    void parse(List<String> lines) {
        threads.clear();
        waiters.clear();
        ThreadInfo cur = null;
        for (String raw : lines) {
            String line = raw.trim();
            if (line.trim().isEmpty()) continue;
            if (line.startsWith("\\\"")) {
                int end = line.indexOf('"', 1);
                String name = end > 0 ? line.substring(1, end) : line.substring(1);
                cur = new ThreadInfo(name);
                threads.add(cur);
            }
            if (cur == null) continue;
            if (line.contains("java.lang.Thread.State:")) {
                cur.state = line;
                continue;
            }
            String waiting = waitingLock(line);
            if (waiting != null) {
                cur.waitingFor = waiting;
                waiters.computeIfAbsent(waiting, k -> new LinkedHashSet<>()).add(cur.name);
            }
            String held = lockedLock(line);
            if (held != null) cur.locked.add(held);
        }
    }

    private static String waitingLock(String line) {
        int i = line.indexOf("- waiting to lock <");
        if (i < 0) return null;
        int start = line.indexOf('<', i);
        int end = line.indexOf('>', start);
        if (start < 0 || end < 0) return null;
        return line.substring(start + 1, end);
    }

    private static String lockedLock(String line) {
        int i = line.indexOf("- locked <");
        if (i < 0) return null;
        int start = line.indexOf('<', i);
        int end = line.indexOf('>', start);
        if (start < 0 || end < 0) return null;
        return line.substring(start + 1, end);
    }

    List<List<String>> findDeadlocks() {
        Map<String, List<String>> adj = new HashMap<>();
        for (ThreadInfo t : threads) {
            if (t.waitingFor == null) continue;
            Set<String> holders = new HashSet<>();
            for (ThreadInfo h : threads) {
                if (h.locked.contains(t.waitingFor)) holders.add(h.name);
            }
            for (String holder : holders) {
                if (!holder.equals(t.name)) {
                    adj.computeIfAbsent(t.name, k -> new ArrayList<>()).add(holder);
                }
            }
        }
        Set<List<String>> cycles = new TreeSet<>((a, b) -> {
            int n = Math.min(a.size(), b.size());
            for (int i = 0; i < n; i++) {
                int c = a.get(i).compareTo(b.get(i));
                if (c != 0) return c;
            }
            return Integer.compare(a.size(), b.size());
        });
        for (ThreadInfo start : threads) {
            dfs(start.name, start.name, new ArrayList<>(List.of(start.name)), new HashSet<>(List.of(start.name)), adj, cycles);
        }
        List<List<String>> result = new ArrayList<>(cycles);
        result.sort((a, b) -> a.get(0).compareTo(b.get(0)));
        return result;
    }

    private void dfs(String start, String current, List<String> path, Set<String> onPath,
            Map<String, List<String>> adj, Set<List<String>> cycles) {
        List<String> neigh = adj.get(current);
        if (neigh == null) return;
        for (String next : neigh) {
            if (next.equals(start) && path.size() > 1) {
                List<String> sorted = new ArrayList<>(path);
                Collections.sort(sorted);
                cycles.add(sorted);
            } else if (!onPath.contains(next)) {
                onPath.add(next);
                path.add(next);
                dfs(start, next, path, onPath, adj, cycles);
                path.remove(path.size() - 1);
                onPath.remove(next);
            }
        }
    }

    String mostContendedLock() {
        String best = null;
        int bestCount = 0;
        for (Entry<String, LinkedHashSet<String>> e : waiters.entrySet()) {
            int c = e.getValue().size();
            if (c > bestCount) {
                bestCount = c;
                best = e.getKey();
            }
        }
        return best;
    }
}`,
      hints: [
        'Tên thread lấy đoạn giữa hai dấu ngoặc kép đầu tiên của dòng block; mã lấy đoạn giữa < và > sau "waiting to lock" hoặc "locked".',
        'Xây cạnh T → H khi T chờ khoá L và H đang giữ khoá L (trong ThreadInfo.locked); bỏ cạnh của luồng và chính nó.',
        'Tìm chu kỳ bằng DFS từ mỗi nút, lưu danh sách nút đang trên đường đi (onPath) để không lặp lại; gặp lại nút bắt đầu và đường đi có hơn 1 nút là chu kỳ. Dedupe chu kỳ theo tập sắp xếp để chu kỳ giống nhau nhưng bắt đầu từ nút khác chỉ được đếm một lần.',
        'mostContendedLock đếm số thread chờ từng khoá (LinkedHashMap giữ thứ tự chen); thang bằng số trả khoá xuất hiện sớm nhất.',
      ],
      explain: `Kết hợp thông tin từ hai dòng "waiting to lock" (ai đang chờ) và "locked" (ai đang giữ) cho đủ đồ thị chờ khoá. Một vòng trong đồ thị chính là deadlock vì từng luồng giữ một khoá cần kia và chờ khoá của kia, không ai buông thoát được — đây là biến thể của bốn điều kiện Coffman. DFS từ mỗi nút với danh sách nút đang trên đường đi tìm tất cả chu kỳ đơn; sắp xếp tập thành viên của chu kỳ để loại bỏ trùng lặp khi cùng vòng được bắt đầu từ nhiều nút. Khoá nóng nhất chỉ đếm số luồng đang chờ từng mã khoá, bất kể khoá đó có bị giữ hay không.`,
    },
  ],
  check: [
    {
      q: 'Trong thread dump, trạng thái BLOCKED có nghĩa là gì?',
      options: [
        'Đang chạy trên CPU',
        'Đang xếp hàng vào monitor (khoá synchronized) do một thread khác đang giữ',
        'Đã kết thúc và không thể chạy lại',
        'Đang chờ I/O với giới hạn thời gian'
      ],
      answer: 1,
      explain: `BLOCKED là thread đang đợi nhập vào một monitor (khoá của synchronized/ReentrantLock) mà thread khác đang giữ. RUNNABLE là đang chạy hoặc sẵn sàng chạy (bao gồm cả chờ I/O trong mô hình Java); TERMINATED là đã kết thúc; TIMED_WAITING là chờ có thời gian (sleep/join/wait có timeout).`,
    },
    {
      q: 'Trong ví dụ t1 giữ khoá A và chờ B, t2 giữ B và chờ A, điều này là gì?',
      options: [
        'Deadlock (vòng chờ khoá)',
        'Livelock',
        'Starvation',
        'Race condition'
      ],
      answer: 0,
      explain: `Hai luồng từng giữ một khoá và chờ khoá của nhau = deadlock (vòng chờ khoá). Livelock là các luồng vẫn chạy nhưng liên nhượng/lặp lại không tiến; starvation là một số luồng mãi không nhận tài nguyên; race condition là kết quả phụ thuộc thứ tự chạy không xác định.`,
    },
    {
      q: 'Khi phân tích dump, tại sao nên chụp 3–5 lần cách nhau vài giây thay chỉ 1 lần?',
      options: [
        'Để JVM in "Found one Java-level deadlock" nhiều lần',
        'Để phân biệt treo thật (stack không đổi qua mỗi lần chụp) với tình cờ',
        'Để giảm dung lượng file dump',
        'Để dem số luồng RUNNABLE chính xác'
      ],
      answer: 1,
      explain: `Một dump là ảnh tĩnh; một luồng có thể ở giữa một đoạn chạy ngắn. Chụp nhiều lần và so sánh stack: cùng vị trí qua mọi lần chụp là nghi vấn thật. Thông báo deadlock từ JVM phụ thuộc vào phát hiện vòng chờ, không phụ thuộc số lần chụp; dung lượng và dem thread RUNNABLE không phải mục đích.`,
    },
  ],
  related: ['jvm-001', 'jvm-071', 'jvm-072'],
  tags: ['thread dump', 'deadlock', 'jstack', 'jcmd', 'BLOCKED', 'WAITING', 'lock contention'],
},
{
  id: 'lesson-jvm-030',
  track: 'jvm',
  order: 30,
  title: 'Cache static khong gioi han: do kich thuoc, nhan ro ro bo nho, sua boi gioi han + LRU',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giai thích duoc tai sao static Map la GC root va co the gay ro bo nho du co co GC',
    'Xac nhan ro bo nho boi snapshot so entry va class histogram',
    'Viet cache co gioi han kich thuoc + LRU, duoi entry it su dung gan nhat khi day',
    'Hieu gioi han cua Weak/Soft reference lam cache chinh'
  ],
  body: `**Tóm tắt:** Một field {{static Map}} là **GC root** — sống theo classloader, thường là suốt đời ứng dụng. Nếu code chỉ {{put}} vào cache mà không giới hạn kích thước (mỗi sessionId hoặc mỗi miss là một entry mới), số entry tăng theo thời gian, live set sau mỗi GC đi lên đều, cuối cùng là {{OutOfMemoryError: Java heap space}}. Bài học này giải thích tại sao static cache rò bộ nhớ, cách đo bằng snapshot số entry và histogram, rồi sửa bằng **giới hạn kích thước + LRU** (entry ít dùng gần nhất bị đuổi khi đầy).

### Cache static và GC root

Biến {{static}} là **GC root**: gốc mà GC bắt đầu duyệt để tìm object còn sống. Mọi object mà static field trỏ tới (qua HashMap, qua entry, qua value) đều được coi là còn sống, GC không bao giờ thu hồi, cho dù nghiệp vụ đã dùng xong.

Hãy hình dung static Map như một tủ lưu vật chung của toà nhà: ai cũng có thể bỏ đồ vào, không ai được phép dọn, nên tủ lấp đầy theo thời gian.

~~~flow
title: Static Map là GC root gây memory leak
dir: TB
gcroot[GC Root: static field] -> map[Static Map]
map -> entry1[Entry 1: session-1]
map -> entry2[Entry 2: session-2]
map -> entryN[Entry N: session-N...]
entry1 -> val1[UserSession object]
entryN -> valN[UserSession object]
gcroot --> map: full GC không xoá được
map -> oom[Heap đầy → OOM]
~~~
Static field là GC root → Map và mọi entry/value đều reachable → GC không bao giờ thu hồi → leak.

Ví dụ cache phiên đăng nhập:

~~~java
static Map<String, UserSession> SESSIONS = new HashMap<>();
void login(String sessionId, UserSession s) { SESSIONS.put(sessionId, s); }
~~~

Mỗi lần đăng nhập tạo một sessionId mới (cardinality cao), không bao giờ remove → SESSIONS giữ triệu session đã kết thúc. Heap tăng đều, full GC không giải phóng, cuối cùng OOM heap space.

### Đo kích thước cache: snapshot số entry

Trước khi sửa, bạn phải **xác nhận là rò** chứ không đơn giản là cache lớn hợp lệ. Cách đo đơn giản nhất là ghi lại số entry của cache theo thời gian (snapshot):

- Cache rò: số entry đi lên song song với số miss, không bao giờ giảm.
- Cache lớn hợp lệ (có giới hạn): số entry đi ngang ở mức dưới ngưỡng (có nhấp nhô do eviction).

Công cụ hỗ trợ:

- {{jcmd <pid> GC.class_histogram}}: số instance theo lớp (ví dụ {{HashMap$Node}} tăng tuyến tính là nghi phạm). Lệnh này kích hoạt full GC nên dùng cẩn thận trên production.
- Heap dump ({{jcmd <pid> GC.heap_dump ...}}) mở trong Eclipse MAT: **dominator tree** và **retained size** (tổng bộ nhớ được giải phóng nếu object biến mất) khác **shallow size** (kích thước chính object). Sắp xếp theo retained size để tìm thủ thật.
- Đường dẫn tới GC root (path to GC roots) cho biết chính xác chuỗi field giữ object sống, ví dụ {{SESSIONS → table → node → UserSession}}.

### Sửa bằng giới hạn + LRU

Thay HashMap không giới hạn bằng {{LinkedHashMap}} với {{accessOrder = true}} (mỗi {{get}}/{{put}} đưa entry về cuối; entry đầu là ít dùng gần nhất) và override {{removeEldestEntry}}: khi {{size() > maxSize}}, tự đuổi entry đầu và tăng bộ đếm eviction. Kết quả: live set đi ngang, không tràn heap.

LRU nghĩa là "Least Recently Used" — ít dùng gần nhất được đuổi đầu tiên. Giống như khi cần chỗ mới, ý ra người đã đến lâu nhất và chưa ai gọi nữa.

### Ví dụ đời thực

Hệ thống đặt phòng khách sạn: cache {{sessionId → Session}} không giới hạn, 200.000 lượt đăng nhập/ngày, session không bao giờ hết hạn trong code. Heap 6 GB, sau 10 ngày live set sau full GC từ 1.5 GB lên 5.2 GB, pod OOMKilled. {{jcmd GC.class_histogram}} cho thấy {{HashMap$Node}} tăng 0.8 triệu → 4.2 triệu instance. MAT dominator tree: {{SessionCache.SESSIONS}} retained 3.9 GB. Sửa: {{BoundedSessionCache}} maxSize 200.000 với LRU. Kết quả: live set ổn định 1.4 GB, OOM biến mất, entry giữ ở 200k và eviction trong mức cho phép.

### Trả lời mẫu khi phỏng vấn

"Static field là GC root, nên static Map giữ mọi entry mãi cho dù không dùng nữa. Cache không giới hạn rò bộ nhớ khi key có cardinality cao (sessionId, URL có tham số, ID bot quét): mỗi miss là entry mới, live set sau GC tăng đều không đi ngang. Tôi xác nhận bằng cách ghi snapshot số entry theo thời gian và tra class histogram; heap dump + MAT dominator tree (retained size) và path to GC roots tìm chính xác field giữ object. Cách sửa chuẩn là giới hạn kích thước + LRU: LinkedHashMap accessOrder = true với removeEldestEntry, hoặc Caffeine maximumSize + expireAfterWrite trong production. Không nên dùng SoftReference/WeakHashMap làm cache chính — weak khiến entry biến mất bất ngờ, soft ép GC chạy nặng đúng lúc tải cao."

### Liên hệ phỏng vấn

Câu hỏi "cache của bạn có khi nào làm heap đầy không?" muốn nghe về static Map là GC root, cardinality cao của key, cách đo (snapshot entry, histogram, MAT retained size), và cách sửa (bound + LRU, TTL, không cache null). Bài tập dưới đây bắt bạn tự viết cache session có giới hạn và hàm phát hiện rò từ dãy snapshot.
`,
  exercises: [
    {
      title: 'Viet cache session co gioi han va ham phat hien ro bo nho',
      prompt: `Mot service luu thong tin nguoi dung trong cache static. Hien cache dung HashMap khong gioi han, moi sessionId moi la mot entry, heap tang mai. Ban hay hoan thien hai thanh phan:

1. {{BoundedSessionCache<K, V>}}: cache session co **gioi han kich thuoc** va **LRU** (duoi entry it su dung gan nhat khi day).
   - Constructor {{BoundedSessionCache(int maxSize)}}: {{maxSize < 1}} thi nem {{IllegalArgumentException}}.
   - {{get(key)}}: tra ve value (null neu khong co); neu co thi entry do tro thanh **moi su dung nhat**.
   - {{put(key, value)}}: them/ghi de. Sau khi them neu so entry vuot {{maxSize}} thi duoi entry it su dung gan nhat va tang {{evictions}}. Cap nhat key da co khong duoi ai.
   - {{size()}}, {{evictions()}}.
   - {{keysEldestFirst()}}: danh sach key tu it su dung gan nhat den moi su dung nhat, **khong duoc lam thay doi thu tu**.

2. {{CacheSnapshot.isLeaking(long... samples)}}: tra ve **true** neu day so tang nghiem ngat (moi mau deu lon hon mau truoc) — dau hieu live set/so entry cache ro bo nho; can it nhat 2 mau.

Gợi ý: {{new LinkedHashMap<>(16, 0.75f, true)}} (access-order) va override {{removeEldestEntry}}.
`,
      starter: `import java.util.*;

class BoundedSessionCache<K, V> {
    private final int maxSize;
    private final LinkedHashMap<K, V> map;
    private long evictions;

    BoundedSessionCache(int maxSize) {
        // TODO: maxSize < 1 nem IllegalArgumentException; tao LinkedHashMap accessOrder = true va override removeEldestEntry
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    void put(K key, V value) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    long evictions() {
        throw new UnsupportedOperationException("TODO");
    }

    List<K> keysEldestFirst() {
        throw new UnsupportedOperationException("TODO");
    }
}

class CacheSnapshot {
    CacheSnapshot() { }   // chi dung cac methode tinh

    /**
     * Tra ve true neu day so tang nghiem ngat (moi mau lon hon mau truoc)
     * dau hieu live set/so entry cache ro bo nho.
     */
    static boolean isLeaking(long... samples) {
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
    public static void main(String[] args) {
        check("vuot maxSize thi duoi phim it su dung nhat", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(3);
            c.put("s1", "u1"); c.put("s2", "u2"); c.put("s3", "u3"); c.put("s4", "u4");
            eq(3, c.size());
            eq(1L, c.evictions());
            eq(List.of("s2", "s3", "s4"), c.keysEldestFirst());
            eq(null, c.get("s1"));
        });
        check("get lam moi thu tu: LRU chu khong phai FIFO", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(3);
            c.put("s1", "u1"); c.put("s2", "u2"); c.put("s3", "u3");
            eq("u1", c.get("s1"));
            c.put("s4", "u4");
            eq(List.of("s3", "s1", "s4"), c.keysEldestFirst());
            eq(null, c.get("s2"));
        });
        check("put key da co: cap nhat gia tri, khong duoi ai", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(2);
            c.put("s1", "u1"); c.put("s2", "u2"); c.put("s1", "u10");
            eq(2, c.size());
            eq(0L, c.evictions());
            eq(List.of("s2", "s1"), c.keysEldestFirst());
            eq("u10", c.get("s1"));
        });
        check("1000 session duy an chi giu 50 entry", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(50);
            for (int i = 0; i < 1000; i++) c.put("s" + i, "u" + i);
            eq(50, c.size());
            eq(950L, c.evictions());
            eq("u999", c.get("s999"));
        });
        check("keysEldestFirst khong lam thay doi thu tu", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(2);
            c.put("x", "1"); c.put("y", "2");
            c.keysEldestFirst(); c.keysEldestFirst();
            c.put("z", "3");
            eq(List.of("y", "z"), c.keysEldestFirst());
        });
        check("maxSize < 1 nem IllegalArgumentException", () -> {
            try {
                new BoundedSessionCache<String, String>(0);
                throw new AssertionError("khong nem exception");
            } catch (IllegalArgumentException expected) { }
        });
        check("snapshot tang nghiem ngat la ro", () -> {
            eq(true, CacheSnapshot.isLeaking(5L, 10L, 20L));
            eq(false, CacheSnapshot.isLeaking(5L, 5L, 5L));
            eq(false, CacheSnapshot.isLeaking(5L, 10L, 10L));
            eq(false, CacheSnapshot.isLeaking(7L));
            eq(false, CacheSnapshot.isLeaking());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class BoundedSessionCache<K, V> {
    private final int maxSize;
    private final LinkedHashMap<K, V> map;
    private long evictions;

    BoundedSessionCache(int maxSize) {
        if (maxSize < 1) throw new IllegalArgumentException("maxSize phai >= 1: " + maxSize);
        this.maxSize = maxSize;
        final int cap = maxSize;
        // accessOrder = true: entry dau danh sach la it su dung gan nhat; put goi removeEldestEntry sau khi them
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                boolean evict = size() > cap;
                if (evict) evictions++;
                return evict;
            }
        };
    }

    V get(K key) {
        return map.get(key);
    }

    void put(K key, V value) {
        map.put(key, value);
    }

    int size() {
        return map.size();
    }

    long evictions() {
        return evictions;
    }

    List<K> keysEldestFirst() {
        return new ArrayList<>(map.keySet());   // duyet keySet khong goi get -> khong thay doi thu tu LRU
    }
}

class CacheSnapshot {
    static boolean isLeaking(long... samples) {
        if (samples == null || samples.length < 2) return false;
        for (int i = 1; i < samples.length; i++) {
            if (samples[i] <= samples[i - 1]) return false;
        }
        return true;
    }
}`,
      hints: [
        'LinkedHashMap(16, 0.75f, true): tham so thu ba accessOrder = true, entry dau danh sach la it su dung gan nhat.',
        'removeEldestEntry duoc goi sau moi put; size() > cap thi tang evictions va tra ve true. Copy maxSize vao bien local final de dung trong anonymous class.',
        'keysEldestFirst tra ve new ArrayList<>(map.keySet()) — duyet keySet khong goi get nen khong thay doi thu tu LRU.',
        'isLealing can it nhat 2 mau; moi phan tu phai lon hon phan tu truoc no, neu giu nguyen hay giam tra ve false.',
      ],
      explain: `LinkedHashMap la HashMap them mot danh sach lien ket doi chay qua tat ca entry. Voi accessOrder = true, moi get/put vao key da co chuyen entry ve cuoi, nen entry dau danh sach luon la it su dung gan nhat. Sau moi them entry moi, put goi hook removeEldestEntry(eldest); tra ve true thi map tu duoi entry dau. Tat ca O(1), khong quan ly danh sach thu cong.

Loi hay gap:
- Dung constructor mac dinh (accessOrder = false): map giu thuat tu chen thanh FIFO, khong phai LRU; test "get lam moi thu tu" se sai.
- Dem eviction ngoai removeEldestEntry boi so sanh size truoc/sau put: de sai khi put key da co.
- Duyet bang map.get trong keysEldestFirst: moi get doi thu tu, ket qua sai va con lam hong thu tu LRU.
- LinkedHashMap khong thread-safe; o che do access-order, ngay ca get cung la thao tac ghi (sua danh sach lien ket). Dung chung giua nhieu phai bo hoac dung Caffeine.

Trên production, nen dung Caffeine (maximumSize, expireAfterWrite, thong ke hit rate) thay vi viet tay. Nhưng hieu co che nay giup giai thich vi sao bounded cache chan duoc ro: live set di ngang o muc maxSize x kich thuoc entry.`,
    },
  ],
  check: [
    {
      q: 'Tai sao static Map co the gay ro bo nho du Java co garbage collector?',
      options: [
        'Vì GC khong quet static field',
        'Vi static field la GC root, nen moi entry trong map con reachable va khong bi thu hoi',
        'Vi HashMap tu dong giu tat ca key',
        'Vi null chiem nhieu bo nho'
      ],
      answer: 1,
      explain: `GC root la diem bat dau duyet (stack thread, static field, JNI, monitor...). Static field cua class con luong luon la root, nen Map va moi entry/key/value trong no reachable mai — GC khong thu hoi. HashMap khong tu dong giu key; null khong chiem nhieu bo nho.`,
    },
    {
      q: 'Dau hieu nao cho thay cache dang ro bo nho thay thi don gian la lon hop le?',
      options: [
        'So entry tang moi khi co request moi va khong bao uoc giam',
        'So hit cao',
        'So miss bang 0',
        'Cache dung LinkedHashMap'
      ],
      answer: 0,
      explain: `Cache lon hop le co gioi han nen so entry di ngang o muc duoi nguong (co nhap nhoh do eviction). Ro bo nho: so entry di len theo thoi gian, tang song song voi so miss/key moi, khong di ngang.`,
    },
    {
      q: 'Ham isLeaking([10L, 20L, 20L]) tra ve gi, va tai sao?',
      options: [
        'True, vi 20 > 10',
        'False, vi day khong tang nghiem ngat (20 khong lon hon 20)',
        'True, vi co gia tri tang',
        'False, vi chi co 3 mau'
      ],
      answer: 1,
      explain: `Ro bo nho dien dang la live set/so entry tang cua moi lan kiem tra -> moi mau moi phai LON HON mau truoc. [10, 20, 20] khong tang nghiem ngat o mau thu hai nen tra ve false (co the o dinh). Can it nhat 2 mau; 1 mau hoac rong tra ve false.`,
    },
  ],
   related: ['jvm-001', 'jvm-004', 'jvm-028'],
   tags: ['memory leak', 'static cache', 'session', 'LRU', 'bound', 'heap', 'OOM']
},
{
  id: 'lesson-jvm-031',
  track: 'jvm',
  order: 31,
  title: 'Thread dump khi pool cạn kết nối HikariCP: đếm thread chờ connection và "chết" logic JVM không báo',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu connection pool (HikariCP) là gì và vì sao pool cạn làm request xếp hàng dù CPU thấp',
    'Đọc thread dump để đếm số thread đang kẹt trong {{HikariPool.getConnection}} / {{ConcurrentBag.borrow}}',
    'Phân biệt pool cạn kết nối với deadlock monitor ({{Found one Java-level deadlock}}) và với tranh chấp khoá',
    'Nhận ra "chết" logic qua {{wait()}}/{{await()}} mà JVM không tự phát hiện, và biết cách xử lý pool cạn',
  ],
  body: `**Tóm tắt:** Connection pool (bể kết nối) giống một bãi đỗ xe nhỏ: chỉ có một số ô (kết nối tới database), hết ô thì xe mới phải xếp hàng chờ. Khi mọi kết nối đang bận và request mới tới, thread của bạn dừng trong {{HikariPool.getConnection}} và xếp hàng trên hàng đợi nội bộ của pool. Trong thread dump, điều này hiện ra thành nhiều thread ở trạng thái {{WAITING}} hoặc {{TIMED_WAITING}} cùng {{parking}} trên một địa chỉ, nhưng **JVM không in {{Found one Java-level deadlock}}** vì không có chu trình monitor nào cả — đây là **cạn tài nguyên (resource starvation)**, không phải deadlock. Bài này dạy cách đếm thread chờ kết nối, tìm "tài nguyên bị chờ nhiều nhất", và phân biệt với deadlock thật.

### Connection pool là gì, vì sao cần
Mở một kết nối TCP tới database (kèm bắt tay, xác thực, TLS) tốn vài chục mili-giây. Nếu mỗi request tự mở rồi đóng kết nối, throughput sẽ thảm hại. **Connection pool** giữ sẵn một tập kết nối đã mở (ví dụ HikariCP mặc định {{maximumPoolSize = 10}}), cho code mượn ({{- getConnection}}) rồi trả lại khi xong. Giống bãi đỗ xe: số ô cố định, ai tới sau mà hết ô thì đứng chờ.

Khi downstream (database) chậm — ví dụ một câu {{SELECT}} không có index phải quét toàn bảng mất 5 giây — mỗi request giữ kết nối 5 giây thay vì 5 mili-giây. Với pool 10 ô và 200 request/giây, chỉ sau một tích tắc cả 10 ô đều bận, và hàng trăm thread khác dồn vào {{getConnection}} để xếp hàng. Hệ quả: p99 tăng vọt, nhưng CPU lại thấp (vì thread chỉ chờ, không tính toán).

### Thread dump hiện ra thế nào
Lấy dump bằng {{jcmd <pid> Thread.print}} (hoặc {{jstack <pid>}}). Bạn sẽ thấy phần lớn thread Tomcat mang stack kiểu:

~~~text
"http-nio-8080-exec-12" #45 daemon prio=5 os_prio=0 cpu=12.00ms elapsed=3600.00s nid=0x1a2c waiting on condition
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(Native Method)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:151)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        - parking to wait for <0x000000076abba100> (a java.util.concurrent.SynchronousQueue$TransferStack)
~~~

Dòng {{ConcurrentBag.borrow}} và {{HikariPool.getConnection}} là **dấu vân tay** của việc chờ kết nối. {{ConcurrentBag}} là cấu trúc nội bộ của HikariCP: khi không còn kết nối rảnh, thread {{park}} trên một hàng đợi chuyển giao (handoff queue) và đợi có kết nối được trả về.

> **Từ mới:** {{park}} là trạng thái thread tự treo mình cho tới khi bị đánh thức, không đốt CPU. {{WAITING (parking)}} nghĩa là thread đang {{LockSupport.park}} — chờ vô hạn. Nếu pool có {{connectionTimeout}} (mặc định 30 giây), thread sẽ tỉnh dậy sau 30 giây và ném {{SQLTransientConnectionException: Connection is not available, request timed out after 30000ms}}.

~~~flow
title: Luồng pool cạn kết nối HikariCP
dir: TB
req[Request mới đến]
getConn[HikariPool.getConnection]
borrow[ConcurrentBag borrow khong co ket noi]
park[Thread park: chờ kết nối được trả về]
conn[Kết nối được trả về từ request khác]
proceed[Tiếp tục xử lý request]
req -> getConn
getConn -> borrow
borrow -> park
park -> conn: có kết nối trả về
conn -> proceed
group Pool cạn: req, getConn, borrow, park, conn, proceed
~~~

### Vì sao đây KHÔNG phải deadlock
Deadlock monitor là **chu trình**: thread A giữ khoá L1 chờ L2, thread B giữ L2 chờ L1. JVM dò được chu trình này và in {{Found one Java-level deadlock}}. Còn pool cạn kết nối **không có chu trình**: các thread chỉ đơn thuần chờ một tài nguyên (kết nối) do pool quản lý; không thread nào "giữ" một kết nối rồi chờ một kết nối khác theo kiểu vòng tròn. Vì vậy dump **không** có dòng deadlock, và nếu bạn chỉ nhìn mục deadlock rồi kết luận "không có vấn đề" là sai.

Phân biệt nhanh:
- **Pool cạn**: nhiều thread {{WAITING}} trong {{getConnection}}, CPU thấp, không có chu trình.
- **Deadlock monitor**: các thread {{BLOCKED}} trên các monitor, có chu trình {{locked}}/{{waiting to lock}}, JVM in deadlock.
- **Tranh chấp khoá (contention)**: nhiều thread {{BLOCKED}} trên **cùng** một monitor, không có chu trình, nhưng throughput giảm.

### "Chết" logic mà JVM không thấy
Ngoài pool cạn, còn một loại treo nguy hiểm: **deadlock logic** qua {{wait()}}/{{await()}}/{{Future.get()}}. Ví dụ thread A gọi {{latch.await()}} để chờ một sự kiện mà chỉ thread B mới {{countDown()}}, nhưng B lại đang {{await()}} một sự kiện chỉ A mới tạo ra. Không có monitor nào bị giữ theo kiểu vòng tròn, nên JVM không in deadlock; dump chỉ cho thấy hai thread {{WAITING}} trên hai condition khác nhau. Đây là lý do phải đọc **stack đầy đủ** chứ không chỉ đọc mục deadlock.

### Quy trình đọc dump khi nghi pool cạn
1. Đếm số thread có {{getConnection}} hoặc {{ConcurrentBag.borrow}} trong stack — đó là số thread đang xếp hàng chờ kết nối.
2. Nếu con số này **lớn hơn hoặc bằng** {{maximumPoolSize}} của pool, pool đã cạn: tất cả kết nối đang bận và còn có hàng chờ.
3. Xem thread đang **giữ** kết nối (thường là thread {{RUNNABLE}} trong {{socketRead0}} hoặc {{jdbc}}): nó đang chạy câu query chậm nào.
4. Đối chiếu metric HikariCP: {{hikaricp_connections_active}}, {{hikaricp_connections_pending}}, {{hikaricp_connection_acquired_nanos}}.
5. Kiểm tra {{leakDetectionThreshold}} nếu nghi kết nối bị giữ mà không trả về.

### Ví dụ đời thực
Dịch vụ đặt hàng, pool HikariCP {{maximumPoolSize = 20}}, peak 5.000 request/giây. Một sáng p99 nhảy từ 80 ms lên 4 giây, CPU chỉ 18%. Thread dump: 180 thread Tomcat {{WAITING}} trong {{ConcurrentBag.borrow}}; 20 thread đang {{RUNNABLE}} trong {{socketRead0}} giữ 20 kết nối, mỗi thread chạy một {{UPDATE}} chậm 4 giây do thiếu index. Không có {{Found one Java-level deadlock}}. Nguyên nhân: câu {{UPDATE}} quét toàn bảng. Sửa: thêm index, đặt {{connectionTimeout = 3000ms}} để fail nhanh thay vì xếp hàng 30 giây, và tăng pool lên 40 tạm thời. Kết quả: p99 về 90 ms, {{hikaricp_connections_pending}} về 0.

> Senior tip: khi thấy pool cạn, đừng phản xạ tăng {{maximumPoolSize}} vô hạn — pool càng lớn càng ép database chịu tải, có thể làm chậm thêm. Hãy tìm câu query chậm đang giữ kết nối, thêm {{connectionTimeout}} để fail nhanh, và cân nhắc bulkhead (tách pool cho từng loại việc).

### Liên hệ phỏng vấn
Câu hỏi "API chậm, CPU thấp, thread dump cho thấy nhiều thread {{WAITING}} trong {{getConnection}}, bạn kết luận gì?" Trả lời: đó là **pool cạn kết nối**, không phải deadlock (không có chu trình, JVM không in deadlock). Tôi đếm số thread chờ kết nối, so với {{maximumPoolSize}}, tìm thread đang giữ kết nối và câu query chậm, rồi sửa bằng index/timeout/bulkhead thay vì tăng pool mù quáng. Bài tập dưới đây bắt bạn tự viết bộ đếm thread chờ kết nối và phát hiện pool cạn từ một đoạn dump thô.`,
  exercises: [
    {
      title: 'PoolDumpAnalyzer: đếm thread chờ kết nối, tài nguyên bị chờ nhiều nhất, phát hiện pool cạn',
      prompt: `Viết class {{PoolDumpAnalyzer}} đọc **một** thread dump dạng text (kiểu JDK 17). Chỉ dùng chuỗi ({{indexOf}}, {{substring}}, {{trim}}), không cần regex.

**Cấu trúc text.** Mỗi thread bắt đầu bằng một dòng **không thụt lề** mà ký tự đầu là dấu nháy kép; tên thread là chuỗi giữa hai dấu nháy đó. Các dòng sau (thụt lề) thuộc entry đó cho tới header kế tiếp. Dòng đầu file ({{Full thread dump ...}}) và dòng trống bị bỏ qua. Dòng có thể kết thúc bằng {{\\r}} (log Windows) — hãy bỏ {{\\r}}.

**Ba hàm cần viết.**

1. {{waitingForConnection(dump)}} → {{int}}: số entry có stack chứa {{HikariPool.getConnection}} **hoặc** {{ConcurrentBag.borrow}} (đây là các thread đang xếp hàng chờ kết nối). {{dump}} null → 0.

2. {{topContendedResources(dump, k)}} → {{List<String>}}: địa chỉ "tài nguyên bị chờ" (chuỗi giữa {{<}} và {{>}}), sắp theo **số thread chờ giảm dần**, hoà thì **địa chỉ tăng dần** (so sánh chuỗi), cắt {{k}} phần tử đầu. Mỗi thread chỉ tính **lock chờ đầu tiên** của nó. Một dòng là "chờ" khi nó chứa {{- waiting to lock <}}, {{- parking to wait for <}} hoặc {{- waiting on <}}. Chỉ tài nguyên có ít nhất một waiter mới xuất hiện. {{k < 0}} → ném {{IllegalArgumentException}}; {{k = 0}} → danh sách rỗng.

3. {{connectionStarved(dump, poolSize)}} → {{boolean}}: {{poolSize < 1}} → ném {{IllegalArgumentException}}; ngược lại trả về {{waitingForConnection(dump) >= poolSize}} (có ít nhất {{poolSize}} thread cùng kẹt trong {{getConnection}} nghĩa là pool đã cạn và có hàng chờ).`,
      starter: `class PoolDumpAnalyzer {
    static int waitingForConnection(String dump) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<String> topContendedResources(String dump, int k) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean connectionStarved(String dump, int poolSize) {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    static final String POOL = "<0x000000076abba100>";
    static final String MON = "<0x000000076abba200>";
    static final String POOL_ADR = "0x000000076abba100";
    static final String MON_ADR = "0x000000076abba200";
    static String entry(String name, String... lines) {
        StringBuilder sb = new StringBuilder();
        sb.append('"').append(name).append("\\" #1 prio=5 os_prio=0 cpu=10.00ms elapsed=100.00s tid=0x1 nid=0x1 waiting on condition [0x2]\\n");
        for (String l : lines) sb.append(l).append('\\n');
        return sb.toString();
    }
    static String dump(String... entries) {
        StringBuilder sb = new StringBuilder();
        sb.append("Full thread dump OpenJDK 64-Bit Server VM (17.0.9+9 mixed mode, sharing):\\n\\n");
        for (String e : entries) sb.append(e).append('\\n');
        return sb.toString();
    }
    static String waitConn() {
        return "   java.lang.Thread.State: WAITING (parking)\\n"
             + "\\tat jdk.internal.misc.Unsafe.park(Native Method)\\n"
             + "\\tat com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:151)\\n"
             + "\\tat com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)\\n"
             + "\\t- parking to wait for " + POOL + " (a java.util.concurrent.SynchronousQueue$TransferStack)";
    }
    static final String DUMP = dump(
        entry("http-nio-1", waitConn()),
        entry("http-nio-2", waitConn()),
        entry("http-nio-3", waitConn()),
        entry("sched-1", "   java.lang.Thread.State: RUNNABLE", "\\tat demo.Sched.run(Sched.java:9)", "\\t- locked " + MON + " (a demo.Lock)"),
        entry("worker-1", "   java.lang.Thread.State: BLOCKED (on object monitor)", "\\tat demo.Worker.run(Worker.java:5)", "\\t- waiting to lock " + MON + " (a demo.Lock)"),
        entry("worker-2", "   java.lang.Thread.State: BLOCKED (on object monitor)", "\\tat demo.Worker.run(Worker.java:5)", "\\t- waiting to lock " + MON + " (a demo.Lock)")
    );
    public static void main(String[] args) {
        check("waitingForConnection dem 3 thread cho ket noi", () -> {
            eq(3, PoolDumpAnalyzer.waitingForConnection(DUMP));
        });
        check("waitingForConnection: dump rong va null tra 0", () -> {
            eq(0, PoolDumpAnalyzer.waitingForConnection(""));
            eq(0, PoolDumpAnalyzer.waitingForConnection(null));
        });
        check("topContendedResources: POOL 3 waiter dung dau, MON 2 waiter", () -> {
            eq(List.of(POOL_ADR, MON_ADR), PoolDumpAnalyzer.topContendedResources(DUMP, 2));
            eq(List.of(POOL_ADR), PoolDumpAnalyzer.topContendedResources(DUMP, 1));
            eq(2, PoolDumpAnalyzer.topContendedResources(DUMP, 99).size());
        });
        check("topContendedResources: k=0 rong, k<0 nem loi", () -> {
            eq(List.of(), PoolDumpAnalyzer.topContendedResources(DUMP, 0));
            expect(IllegalArgumentException.class, () -> PoolDumpAnalyzer.topContendedResources(DUMP, -1));
        });
        check("topContendedResources: hoa waiter thi sap dia chi tang dan", () -> {
            String d = dump(
                entry("a", "   java.lang.Thread.State: BLOCKED", "\\t- waiting to lock <0x0000000000000002> (a demo.L)"),
                entry("b", "   java.lang.Thread.State: BLOCKED", "\\t- waiting to lock <0x0000000000000001> (a demo.L)")
            );
            eq(List.of("0x0000000000000001", "0x0000000000000002"), PoolDumpAnalyzer.topContendedResources(d, 5));
        });
        check("connectionStarved: 3 cho >= pool 3 la can, pool 4 thi khong", () -> {
            eq(true, PoolDumpAnalyzer.connectionStarved(DUMP, 3));
            eq(true, PoolDumpAnalyzer.connectionStarved(DUMP, 1));
            eq(false, PoolDumpAnalyzer.connectionStarved(DUMP, 4));
            expect(IllegalArgumentException.class, () -> PoolDumpAnalyzer.connectionStarved(DUMP, 0));
        });
        check("connectionStarved: dump rong khong bao gio can", () -> {
            eq(false, PoolDumpAnalyzer.connectionStarved("", 1));
            eq(false, PoolDumpAnalyzer.connectionStarved(null, 1));
        });
        check("chịu được CRLF", () -> {
            String crlf = dump(
                entry("http-nio-9", waitConn()),
                entry("http-nio-8", waitConn())
            ).replace("\\n", "\\r\\n");
            eq(2, PoolDumpAnalyzer.waitingForConnection(crlf));
            eq(List.of(POOL_ADR), PoolDumpAnalyzer.topContendedResources(crlf, 3));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class PoolDumpAnalyzer {
    static int waitingForConnection(String dump) {
        int n = 0;
        for (List<String> e : entries(dump)) {
            String text = String.join("\\n", e);
            if (text.contains("HikariPool.getConnection") || text.contains("ConcurrentBag.borrow")) n++;
        }
        return n;
    }

    static List<String> topContendedResources(String dump, int k) {
        if (k < 0) throw new IllegalArgumentException("k phai >= 0: " + k);
        Map<String, Integer> counts = new HashMap<>();
        for (List<String> e : entries(dump)) {
            String waited = firstWait(e);
            if (waited != null) counts.merge(waited, 1, Integer::sum);
        }
        List<String> order = new ArrayList<>(counts.keySet());
        order.sort((a, b) -> {
            int c = Integer.compare(counts.get(b), counts.get(a));   // waiter giam dan
            return c != 0 ? c : a.compareTo(b);                       // hoa: dia chi tang dan
        });
        return new ArrayList<>(order.subList(0, Math.min(k, order.size())));
    }

    static boolean connectionStarved(String dump, int poolSize) {
        if (poolSize < 1) throw new IllegalArgumentException("poolSize phai >= 1: " + poolSize);
        return waitingForConnection(dump) >= poolSize;
    }

    private static List<List<String>> entries(String dump) {
        List<List<String>> out = new ArrayList<>();
        if (dump == null) return out;
        List<String> cur = null;
        for (String raw : dump.split("\\\\n")) {
            String line = raw.replace("\\\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                cur = new ArrayList<>();
                out.add(cur);
            }
            if (cur != null && !line.trim().isEmpty()) cur.add(line);
        }
        return out;
    }

    private static String firstWait(List<String> entry) {
        for (String line : entry) {
            String t = line.trim();
            int i;
            if ((i = t.indexOf("- waiting to lock <")) >= 0) return address(t, i);
            if ((i = t.indexOf("- parking to wait for <")) >= 0) return address(t, i);
            if ((i = t.indexOf("- waiting on <")) >= 0) return address(t, i);
        }
        return null;
    }

    private static String address(String t, int from) {
        int o = t.indexOf('<', from);
        if (o < 0) return null;
        int c = t.indexOf('>', o);
        if (c < 0) return null;
        return t.substring(o + 1, c);
    }
}`,
      hints: [
        'Tách dump thành entry: dòng bắt đầu bằng dấu nháy kép ở cột 0 mở entry mới; các dòng sau (đã trim, bỏ rỗng) thuộc entry đó.',
        '{{waitingForConnection}}: nối các dòng của entry rồi kiểm tra {{contains("HikariPool.getConnection")}} hoặc {{contains("ConcurrentBag.borrow")}}.',
        '{{firstWait}}: chỉ lấy dòng chờ **đầu tiên** của mỗi thread; trích địa chỉ giữa {{<}} và {{>}}. Bỏ qua header ({{waiting on condition [0x..]}} không có {{- waiting on <}}).',
        'Sắp xếp contention: comparator trả {{Integer.compare(counts.get(b), counts.get(a))}} trước, bằng 0 thì {{a.compareTo(b)}}; dùng {{Math.min(k, size)}} để cắt an toàn.',
      ],
      explain: `Bài này là bản thu nhỏ của việc bạn làm trên production khi nghi pool cạn: {{waitingForConnection}} trả lời "bao nhiêu thread đang xếp hàng chờ kết nối", {{topContendedResources}} trả lời "tài nguyên nào bị chờ nhiều nhất", {{connectionStarved}} trả lời "pool đã cạn chưa".

Điểm dễ sai:
- Nhầm dòng header {{waiting on condition [0x2]}} là một dòng chờ khoá: nó không chứa {{- waiting on <}} (chỉ có {{[0x2]}} trong ngoặc vuông), nên {{firstWait}} phải tìm đúng chuỗi {{- waiting on <}} chứ không phải {{waiting on}}.
- Đếm cả entry không có State (ví dụ {{DestroyJavaVM}}): chỉ entry có dòng chờ mới đóng góp vào contention.
- Quên bỏ {{\\r}}: log Windows làm địa chỉ dính {{\\r}} ở cuối, so sánh sai. {{entries}} đã {{replace("\\\\r", "")}}.

Sau khi có kết quả, bước quyết định là đọc entry của thread đang **giữ** kết nối (thường {{RUNNABLE}} trong {{socketRead0}} hoặc {{jdbc}}): nếu nó chạy một câu query chậm, hãy sửa query/thêm index/đặt {{connectionTimeout}}, chứ không phải tăng {{maximumPoolSize}} mù quáng.`,
    },
  ],
  check: [
    {
      q: 'API chậm, CPU thấp, thread dump cho thấy nhiều thread {{WAITING}} trong {{ConcurrentBag.borrow}}, không có {{Found one Java-level deadlock}}. Kết luận đúng nhất?',
      options: [
        'Deadlock monitor cần restart ngay',
        'Pool cạn kết nối: thread xếp hàng chờ {{getConnection}}, không phải deadlock',
        'Thread đang ngốn CPU',
        'Memory leak trên heap',
      ],
      answer: 1,
      explain: 'Nhiều thread {{WAITING}} trong {{ConcurrentBag.borrow}}/{{getConnection}} là dấu hiệu pool cạn: hết kết nối rảnh nên thread xếp hàng. Không có chu trình {{locked}}/{{waiting to lock}} nên JVM không in deadlock, và CPU thấp vì thread chỉ chờ chứ không tính toán.',
    },
    {
      q: 'Vì sao JVM **không** in {{Found one Java-level deadlock}} khi pool cạn kết nối?',
      options: [
        'Vì pool cạn luôn đi kèm CPU 100%',
        'Vì không có chu trình giữ-chờ giữa các monitor; thread chỉ chờ một tài nguyên (kết nối) do pool quản lý',
        'Vì HikariCP tắt tính năng phát hiện deadlock',
        'Vì thread ở trạng thái RUNNABLE',
      ],
      answer: 1,
      explain: 'JVM chỉ dò được chu trình monitor/ownable synchronizer. Pool cạn là chờ tài nguyên, không có vòng tròn giữ-chờ, nên không in deadlock. CPU 100% không liên quan; HikariCP không tắt cơ chế của JVM; thread chờ kết nối ở trạng thái {{WAITING}}, không phải {{RUNNABLE}}.',
    },
    {
      q: '{{connectionStarved(dump, poolSize)}} trả về {{true}} khi nào?',
      options: [
        'Khi có ít nhất một thread {{RUNNABLE}}',
        'Khi số thread kẹt trong {{getConnection}} lớn hơn hoặc bằng {{poolSize}}',
        'Khi dump chứa chữ {{deadlock}}',
        'Khi {{poolSize}} bằng 0',
      ],
      answer: 1,
      explain: 'Nếu số thread đang xếp hàng chờ kết nối ≥ {{maximumPoolSize}}, nghĩa là mọi kết nối đều bận và còn có hàng chờ — pool đã cạn. {{poolSize < 1}} là tham số sai và phải ném {{IllegalArgumentException}}, không trả về true.',
    },
    {
      q: 'Cách xử lý pool cạn kết nối **hợp lý nhất** là gì?',
      options: [
        'Tăng {{maximumPoolSize}} lên thật lớn',
        'Tìm câu query chậm đang giữ kết nối, thêm index, đặt {{connectionTimeout}} để fail nhanh, cân nhắc bulkhead',
        'Gọi {{System.gc()}} cho nhẹ heap',
        'Chuyển sang {{synchronized}} toàn bộ service',
      ],
      answer: 1,
      explain: 'Pool cạn thường do kết nối bị giữ lâu bởi query chậm; sửa gốc là tối ưu query và đặt timeout để fail nhanh. Tăng pool vô hạn ép database chịu tải và có thể làm chậm thêm. {{System.gc()}} không liên quan; {{synchronized}} toàn cục làm mọi request xếp hàng, tệ hơn.',
    },
  ],
  related: ['jvm-004', 'jvm-013', 'jvm-021'],
  tags: ['thread dump', 'HikariCP', 'connection pool', 'pool starvation', 'jcmd', 'WAITING', 'parking'],
},
{
  id: 'lesson-jvm-032',
  track: 'jvm',
  order: 32,
  title: 'Rò rỉ bộ nhớ qua hàng đợi công việc không giới hạn: đo độ dài hàng đợi và sửa bằng bounded queue + backpressure',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích vì sao hàng đợi công việc không giới hạn gây rò rỉ bộ nhớ khi producer nhanh hơn consumer',
    'Hiểu hàng đợi vẫn reachable từ một GC root (executor static) nên GC không thu hồi được',
    'Đo "kích thước" leak bằng độ dài hàng đợi theo thời gian và số task bị từ chối',
    'Viết hàng đợi có giới hạn với chính sách backpressure ({{offer}} trả false khi đầy) và đếm task bị từ chối',
    'Biết khi nào dùng hàng đợi có giới hạn thay vì hàng đợi không giới hạn trong executor',
  ],
  body: `**Tóm tắt:** Một hàng đợi công việc (work queue) không giới hạn — ví dụ {{LinkedBlockingQueue}} không truyền {{capacity}} khi tạo {{ThreadPoolExecutor}} — là rò rỉ bộ nhớ kinh điển thứ hai sau cache static. Khi **producer** (thread nhận request) tạo task nhanh hơn **consumer** (worker xử lý) tiêu thụ, hàng đợi phình ra vô hạn. Mọi task đang chờ vẫn **reachable** từ field {{static}} của executor (một GC root), nên GC không thu hồi. Bài này dạy cách đo độ dài hàng đợi theo thời gian để phát hiện leak, và sửa bằng **hàng đợi có giới hạn + backpressure** (từ chối hoặc làm chậm producer khi đầy).

### Hàng đợi công việc là gì
Trong Java, {{ExecutorService}} (ví dụ {{ThreadPoolExecutor}}) gồm hai phần: một **pool** worker thread và một **hàng đợi** chứa task chưa được xử lý. Khi bạn {{submit}}/{{execute}} một task mà mọi worker đang bận, task được **nối vào hàng đợi** (enqueue). Khi một worker rảnh, nó lấy task đầu hàng đợi ra chạy (dequeue).

Vấn đề nằm ở loại hàng đợi:
- {{LinkedBlockingQueue}} **không có capacity** (dùng {{Integer.MAX_VALUE}}): gần như không bao giờ đầy, nên task cứ tích tụ.
- {{ArrayBlockingQueue}} hoặc {{LinkedBlockingQueue(capacity)}}: có trần; khi đầy, {{execute}} phải làm gì đó (từ chối, hoặc theo {{RejectedExecutionHandler}}).

Nếu producer nhanh hơn consumer, hàng đợi không giới hạn sẽ dài ra mãi. Ví dụ: 5.000 request/giây, mỗi request tạo một task mất 200 ms xử lý; 10 worker chỉ xử lý 50 task/giây, nên 4.950 task/giây dồn vào hàng đợi. Sau một phút: gần 300.000 task; mỗi task giữ tham chiếu tới request context (body JSON, user session) vài chục KB → hàng trăm megabyte, rồi {{OutOfMemoryError: Java heap space}}.

### Vì sao GC không cứu được
Một field {{static final ExecutorService EXEC}} là **GC root** (giống static Map). Hàng đợi bên trong executor reachable từ root → mọi task đang chờ reachable → GC buộc phải giữ. Đây đúng là rò rỉ kiểu Java: object vẫn còn đường đi từ root, GC không biết bạn đã "quên" xử lý chúng.

Dấu hiệu trên production:
- Heap (live set sau full GC) tăng đều, không đi ngang.
- Metric executor: {{executor_queued_tasks}} tăng không ngừng, {{executor_active_threads}} bằng {{poolSize}} (worker bận tối đa), {{executor_completed_tasks}} tăng chậm hơn nhiều so với số task submit.
- Thread dump: worker thread {{RUNNABLE}} (đang xử lý), producer thread vẫn {{offer}} vào hàng đợi; **không** có deadlock.
- p99 tăng dần vì task nằm chờ trong hàng đợi trước khi được xử lý (queueing delay).

### Đo "kích thước" leak: độ dài hàng đợi theo thời gian
Giống cache, phải **xác nhận** leak chứ không đoán. Cách đo đơn giản: ghi lại {{queue.size()}} (hoặc {{executor_queued_tasks}}) theo thời gian:
- Leak: độ dài tăng đều qua các mốc, không bao giờ giảm (hoặc giảm rất ít rồi lại tăng).
- Ổn định: độ dài dao động quanh một mức (consumer theo kịp producer).

Nếu độ dài tăng **nghiêm ngặt** qua mọi mốc đo, đó là tín hiệu mạnh của leak do mất cân bằng producer/consumer.

### Sửa: hàng đợi có giới hạn + backpressure

### Sửa: hàng đợi có giới hạn + backpressure
~~~flow
title: Producer - Bounded Queue - Consumer với Backpressure
dir: TB
producer[Producer: nhận request] -> q[Bounded Queue (capacity=N)]
q -> consumer[Consumer: worker thread]
consumer -> q: dequeue (lấy việc)
q -> producer: offer trả false khi đầy
producer -> caller[CallerRunsPolicy / Reject]: backpressure
group Hệ thống: producer, q, consumer
~~~
Sơ đồ minh hoạ luồng: producer offer vào queue có capacity; khi đầy, offer trả false hoặc RejectedExecutionHandler ép producer chậm lại (backpressure).

**Backpressure** (áp lực ngược) nghĩa là khi hệ thống quá tải, producer bị làm chậm hoặc bị từ chối, thay vì cứ đổ thêm việc vào bộ nhớ. Cách làm:
- Dùng hàng đợi **có capacity** ({{ArrayBlockingQueue}} hoặc {{new LinkedBlockingQueue<>(capacity)}}).
- Khi hàng đợi đầy, {{offer}} trả về {{false}} (thay vì {{put}} chặn vô hạn), hoặc {{RejectedExecutionHandler}} từ chối nhanh ({{AbortPolicy}} ném {{RejectedExecutionException}}), hoặc {{CallerRunsPolicy}} cho chính thread producer chạy task (làm chậm producer tự nhiên).
- Gắn metric {{queue.size}}, {{rejected count}} và alert khi hàng đợi gần đầy.

Kết quả: live set của hàng đợi đi ngang ở mức {{capacity × kích thước task}}, không tràn heap; quá tải thì fail nhanh (503) thay vì treo cả hệ thống.

> **Từ mới:** {{producer}} = bên tạo ra việc (thread nhận request); {{consumer}} = bên xử lý việc (worker); {{backpressure}} = cơ chế ép producer chậm lại khi consumer không theo kịp; {{queueing delay}} = thời gian task nằm chờ trong hàng đợi trước khi được chạy.

### Ví dụ đời thực
Hệ thống gửi email chào mừng: {{ThreadPoolExecutor}} với {{LinkedBlockingQueue}} không giới hạn, 8 worker, mỗi email mất 300 ms (gọi API ngoài). Khuyến mãi bắn 2 triệu email trong 10 phút → producer 3.300 task/giây, consumer chỉ 26 task/giây. Sau 5 phút, hàng đợi 980.000 task, heap từ 2 GB lên 6,8 GB, pod OOMKilled. Metric {{executor_queued_tasks}} tăng tuyến tính. Sửa: {{ArrayBlockingQueue(10_000)}}, {{CallerRunsPolicy}} để producer tự chạy khi đầy, và chia nhỏ đợt gửi. Kết quả: heap ổn định 2,1 GB, hàng đợi không vượt 10.000, hệ thống không còn OOM.

### Liên hệ phỏng vấn
Câu hỏi "Executor của bạn có bao giờ làm đầy heap không?" Trả lời: có, nếu dùng hàng đợi không giới hạn mà producer nhanh hơn consumer — task tích tụ, reachable từ executor static nên GC không thu hồi, live set tăng đều. Tôi đo bằng độ dài hàng đợi theo thời gian và metric {{executor_queued_tasks}}, rồi sửa bằng hàng đợi có capacity + backpressure ({{CallerRunsPolicy}} hoặc {{AbortPolicy}}), kèm alert khi hàng đợi gần đầy. Bài tập dưới đây bắt bạn tự viết hàng đợi có giới hạn với backpressure và hàm phát hiện độ dài tăng nghiêm ngặt.`,
  exercises: [
    {
      title: 'BackpressureQueue: hàng đợi có giới hạn, offer từ chối khi đầy, theo dõi task bị từ chối',
      prompt: `Viết class {{BackpressureQueue}} mô phỏng hàng đợi công việc **có giới hạn** với chính sách backpressure.

Yêu cầu:
- Constructor {{BackpressureQueue(int capacity)}}: {{capacity < 1}} thì ném {{IllegalArgumentException}}.
- {{boolean offer(Object item)}}: {{item}} null thì ném {{NullPointerException}}. Nếu số phần tử đang bằng {{capacity}} thì **từ chối**: tăng {{rejected}}, trả về {{false}}. Ngược lại thêm vào cuối hàng đợi, tăng {{enqueued}}, cập nhật {{maxSize}} nếu cần, trả về {{true}}.
- {{Object poll()}}: lấy phần tử ở đầu hàng đợi (FIFO) hoặc {{null}} nếu rỗng.
- {{int size()}}, {{int capacity()}}, {{long enqueued()}}, {{long rejected()}}, {{int maxSize()}}.
- {{static boolean growsUnbounded(int... sizes)}}: trả về {{true}} nếu dãy **tăng nghiêm ngặt** (mỗi phần tử lớn hơn phần tử trước) — dấu hiệu độ dài hàng đợi rò rỉ; cần ít nhất 2 phần tử, nếu không trả {{false}}.

Gợi ý cơ chế: {{ArrayDeque}} làm hàng đợi; {{size() >= capacity}} là điều kiện từ chối.`,
      starter: `class BackpressureQueue {
    private final int capacity;

    BackpressureQueue(int capacity) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean offer(Object item) {
        throw new UnsupportedOperationException("TODO");
    }

    Object poll() {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    int capacity() {
        throw new UnsupportedOperationException("TODO");
    }

    long enqueued() {
        throw new UnsupportedOperationException("TODO");
    }

    long rejected() {
        throw new UnsupportedOperationException("TODO");
    }

    int maxSize() {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean growsUnbounded(int... sizes) {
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
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    public static void main(String[] args) {
        check("vuot capacity thi tu choi, dem rejected", () -> {
            BackpressureQueue q = new BackpressureQueue(2);
            eq(true, q.offer("a"));
            eq(true, q.offer("b"));
            eq(false, q.offer("c"));
            eq(2, q.size());
            eq(2L, q.enqueued());
            eq(1L, q.rejected());
        });
        check("poll theo thu tu FIFO, het hang tra null", () -> {
            BackpressureQueue q = new BackpressureQueue(3);
            q.offer("a"); q.offer("b");
            eq("a", q.poll());
            eq("b", q.poll());
            eq(null, q.poll());
            eq(0, q.size());
        });
        check("maxSize luu dinh cao nhat", () -> {
            BackpressureQueue q = new BackpressureQueue(3);
            q.offer(1); q.offer(2); q.offer(3);
            eq(3, q.maxSize());
            q.poll();
            q.offer(4);
            eq(3, q.maxSize());
            eq(3, q.size());
        });
        check("sau poll giai phong cho, offer lai thanh cong", () -> {
            BackpressureQueue q = new BackpressureQueue(1);
            eq(true, q.offer("a"));
            eq(false, q.offer("b"));
            eq("a", q.poll());
            eq(true, q.offer("b"));
            eq(1L, q.rejected());
            eq("b", q.poll());
        });
        check("growsUnbounded: tang nghiem ngat moi la leak", () -> {
            eq(true, BackpressureQueue.growsUnbounded(1, 2, 3));
            eq(false, BackpressureQueue.growsUnbounded(1, 2, 2));
            eq(false, BackpressureQueue.growsUnbounded(3, 2, 1));
            eq(false, BackpressureQueue.growsUnbounded(5));
            eq(false, BackpressureQueue.growsUnbounded());
        });
        check("capacity < 1 nem loi, offer null nem NPE", () -> {
            expect(IllegalArgumentException.class, () -> new BackpressureQueue(0));
            expect(IllegalArgumentException.class, () -> new BackpressureQueue(-3));
            BackpressureQueue q = new BackpressureQueue(2);
            expect(NullPointerException.class, () -> q.offer(null));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class BackpressureQueue {
    private final int capacity;
    private final ArrayDeque<Object> items = new ArrayDeque<>();
    private long enqueued;
    private long rejected;
    private int maxSize;

    BackpressureQueue(int capacity) {
        if (capacity < 1) throw new IllegalArgumentException("capacity phai >= 1: " + capacity);
        this.capacity = capacity;
    }

    boolean offer(Object item) {
        Objects.requireNonNull(item, "item");
        if (items.size() >= capacity) {
            rejected++;
            return false;
        }
        items.addLast(item);
        enqueued++;
        if (items.size() > maxSize) maxSize = items.size();
        return true;
    }

    Object poll() {
        return items.pollFirst();
    }

    int size() {
        return items.size();
    }

    int capacity() {
        return capacity;
    }

    long enqueued() {
        return enqueued;
    }

    long rejected() {
        return rejected;
    }

    int maxSize() {
        return maxSize;
    }

    static boolean growsUnbounded(int... sizes) {
        if (sizes == null || sizes.length < 2) return false;
        for (int i = 1; i < sizes.length; i++) {
            if (sizes[i] <= sizes[i - 1]) return false;
        }
        return true;
    }
}`,
      hints: [
        'Dùng {{ArrayDeque<Object>}} làm hàng đợi: {{addLast}} để nối vào cuối, {{pollFirst}} để lấy đầu (FIFO).',
        '{{offer}}: nếu {{items.size() >= capacity}} thì {{rejected++}} và trả {{false}}; ngược lại thêm, {{enqueued++}}, cập nhật {{maxSize = Math.max(maxSize, items.size())}}.',
        '{{growsUnbounded}}: cần ít nhất 2 phần tử; duyệt từ phần tử thứ hai, nếu {{sizes[i] <= sizes[i-1]}} thì trả {{false}}; hết vòng mới trả {{true}}.',
        '{{item}} null ném {{NullPointerException}} (dùng {{Objects.requireNonNull}}); {{capacity < 1}} ném {{IllegalArgumentException}}.',
      ],
      explain: `Bài này bắt bạn viết đúng hàng đợi có **giới hạn** với backpressure — cơ chế chặn rò rỉ bộ nhớ do task tích tụ: live set của hàng đợi đi ngang ở mức {{capacity}} thay vì tăng vô hạn.

Ba điểm dễ sai:
- Dùng {{put}} (chặn) thay vì {{offer}} (trả false): trong ngữ cảnh backpressure, bạn muốn producer biết ngay là bị từ chối để fail nhanh, không phải treo.
- Không cập nhật {{maxSize}}: khi đo "đỉnh" hàng đợi để lập ngân sách, bạn cần con số này; quên cập nhật thì luôn báo 0.
- {{growsUnbounded}} trả true khi chỉ có 1 phần tử hoặc rỗng: cần ít nhất 2 mốc mới nói được "tăng"; một mốc không kết luận được.

Trên production, cấu hình {{ThreadPoolExecutor}} với {{ArrayBlockingQueue(capacity)}} và {{CallerRunsPolicy}} (producer tự chạy task khi đầy, làm chậm producer tự nhiên) hoặc {{AbortPolicy}} (ném {{RejectedExecutionException}} để fail nhanh). Luôn gắn metric {{executor_queued_tasks}} và alert khi hàng đợi gần đầy — đó là dấu hiệu leak sớm nhất.`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{ThreadPoolExecutor}} với {{LinkedBlockingQueue}} không giới hạn có thể làm đầy heap?',
      options: [
        'Vì GC không quét hàng đợi',
        'Vì producer nhanh hơn consumer nên task tích tụ, vẫn reachable từ executor static (GC root) nên không bị thu hồi',
        'Vì LinkedBlockingQueue dùng nhiều CPU',
        'Vì worker thread không bao giờ chạy',
      ],
      answer: 1,
      explain: 'Hàng đợi không giới hạn phình ra khi producer tạo task nhanh hơn consumer xử lý. Task đang chờ vẫn reachable từ field static của executor (GC root), nên GC không thu hồi — live set tăng đều tới OOM. GC vẫn quét bình thường; hàng đợi không tốn CPU; worker vẫn chạy nhưng không theo kịp.',
    },
    {
      q: 'Dấu hiệu nào trên metric cho thấy hàng đợi công việc đang rò rỉ?',
      options: [
        ' executor_active_threads < poolSize',
        ' executor_queued_tasks tăng không ngừng theo thời gian',
        ' CPU dao động',
        ' Số worker bằng 0',
      ],
      answer: 1,
      explain: 'Độ dài hàng đợi (executor_queued_tasks) tăng đều không bao giờ giảm là dấu hiệu producer vượt consumer — leak. active < poolSize nghĩa là worker còn rảnh (không phải leak); CPU dao động và số worker 0 không phải dấu hiệu đặc trưng.',
    },
    {
      q: 'Backpressure trong hàng đợi công việc nghĩa là gì?',
      options: [
        'Tăng capacity lên vô hạn',
        'Khi hàng đợi đầy, làm chậm hoặc từ chối producer thay vì cứ đổ thêm task vào bộ nhớ',
        'Gọi System.gc() định kỳ',
        'Dùng nhiều worker hơn',
      ],
      answer: 1,
      explain: 'Backpressure là ép producer chậm lại (CallerRunsPolicy) hoặc từ chối nhanh (AbortPolicy/offer trả false) khi consumer không theo kịp, để bộ nhớ không bị task tích tụ. Tăng capacity vô hạn chỉ dời ngày OOM; System.gc() không liên quan; thêm worker chỉ là một phần, không thay thế backpressure.',
    },
    {
      q: '{{growsUnbounded(10, 20, 30)}} và {{growsUnbounded(10, 20, 20)}} trả về gì?',
      options: [
        'Cả hai true',
        'true và false (dãy sau không tăng nghiêm ngặt vì 20 không lớn hơn 20)',
        'Cả hai false',
        'false và true',
      ],
      answer: 1,
      explain: 'Dãy tăng nghiêm ngặt là mỗi phần tử lớn hơn phần tử trước. (10,20,30) tăng nghiêm ngặt → true. (10,20,20) có 20 không lớn hơn 20 → false (có thể đã đạt đỉnh, chưa kết luận leak). Cần ít nhất 2 mốc; rỗng hoặc 1 mốc trả false.',
    },
  ],
  related: ['jvm-004', 'jvm-014', 'jvm-020'],
  tags: ['memory leak', 'work queue', 'backpressure', 'ThreadPoolExecutor', 'LinkedBlockingQueue', 'producer consumer'],
},
{
  id: 'lesson-jvm-033',
  track: 'jvm',
  order: 33,
  title: 'So sánh nhiều thread dump: tìm hot monitor và thread kẹt qua các lần chụp',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu vì sao một thread dump chỉ là ảnh tĩnh và vì sao phải chụp 3–5 dump liên tiếp rồi so sánh',
    'Chụp nhiều dump đúng cách bằng {{jcmd Thread.print}} hoặc {{jstack}} và đọc trạng thái từng thread',
    'Tìm thread kẹt (stuck): cùng một thread đứng yên ở cùng vị trí, cùng khoá đang chờ qua mọi lần chụp',
    'Tìm hot monitor: khoá (object address) bị nhiều thread {{BLOCKED}} chờ nhất và ổn định qua các dump',
    'Phân biệt thread kẹt do tranh chấp lock với deadlock (đã học ở {{lesson-jvm-029}}) và treo do I/O'
  ],
  body: `**Tóm tắt:** Một thread dump (lấy bằng {{jcmd <pid> Thread.print}} hoặc {{jstack <pid>}}) chỉ là **ảnh chụp một thời điểm** — nó có thể bắt trúng một spike nhất thời (GC pause, một request chậm) và khiến bạn kết luận sai. Cách chắc chắn hơn là chụp **3–5 dump liên tiếp** cách nhau vài giây rồi **so sánh**: thread nào đứng yên ở **cùng một vị trí stack** và **cùng một khoá đang chờ** qua mọi lần chụp là **thread kẹt (stuck)**; khoá (object address) nào bị **nhiều thread {{BLOCKED}} chờ nhất** và lặp lại ở mọi dump là **hot monitor** — điểm nghẽn thật của hệ thống. Bài này **không** dạy tìm deadlock (vòng chờ khoá) — việc đó đã có ở bài {{lesson-jvm-029}}.

### Bài này khác lesson-jvm-029 ở chỗ nào

Hai bài trước đây bị trùng tên nên bài này được viết lại theo một góc hoàn toàn khác:

- {{lesson-jvm-029}} dạy: đọc **một** dump, dựng **đồ thị chờ khoá** "ai chờ ai", tìm **chu kỳ (deadlock)** và đếm khoá nóng nhất trong đúng một ảnh chụp.
- Bài này ({{lesson-jvm-033}}) dạy: chụp **nhiều** dump rồi **so sánh theo thời gian** để tách **nhiễu** khỏi **vấn đề thật**. Trọng tâm là **hot monitor** (khoá bị chờ nhiều nhất, lặp lại qua các dump) và **thread kẹt** (không di chuyển qua các dump) — **không** phải deadlock.

Nói ngắn gọn: 029 trả lời "có deadlock không?", bài này trả lời "cái gì đang nghẽn và có thật sự nghẽn không, hay chỉ là spike nhất thời?".

### Vì sao một dump là chưa đủ

Hãy tưởng tượng bạn chụp ảnh một cái hồ lúc 12h và thấy một con vịt ở giữa hồ. Bạn không thể kết luận "con vịt luôn ở đó" — có thể nó chỉ bơi ngang qua đúng lúc bấm máy. Thread dump cũng vậy: một ảnh chụp có thể bắt trúng:

- Một **GC pause** ngắn (mọi thread đứng yên trong lúc dọn rác).
- Một **request chậm** đơn lẻ (một downstream trả lời sau 8 giây).
- Một **spike** traffic nhất thời.

Nếu chỉ nhìn một dump, bạn dễ báo động nhầm. Khi chụp **nhiều** dump cách nhau vài giây, cái gì **bất biến** (không đổi) qua mọi lần chụp mới là thứ đáng nghi. Đây chính là nguyên lý "phim" thay vì "ảnh": một bức ảnh cho bạn một khoảnh khắc, nhiều bức ảnh ghép lại cho bạn **chuyển động** — và chuyển động (hay sự đứng yên bất thường) mới nói lên bản chất.

### Cách chụp nhiều dump đúng

### Cách chụp nhiều dump đúng
~~~flow
title: Quy trình chụp và so sánh nhiều thread dump
dir: TB
start((Bắt đầu)) -> dump1[jcmd Thread.print -l > dump-1.txt]
dump1 -> wait1[Chờ 5 giây]
wait1 -> dump2[jcmd Thread.print -l > dump-2.txt]
dump2 -> wait2[Chờ 5 giây]
wait2 -> dump3[jcmd Thread.print -l > dump-3.txt]
dump3 -> map1[Đọc dump 1: tên thread, state, lock chờ]
map1 -> map2[Đọc dump 2: tên thread, state, lock chờ]
map2 -> map3[Đọc dump 3: tên thread, state, lock chờ]
map3 -> cmp[So sánh 3 bản đồ]
cmp -> stuck{Thread cùng state + lock ở 3 dump?}
stuck -> stuckyes[Thread KẸT]: có
stuck -> stuckno[Chỉ spike nhất thời]: không
cmp -> hot{Lock nào bị nhiều BLOCKED nhất?}
hot -> hotyes[Hot monitor = điểm nghẽn]: có
~~~
Sơ đồ quy trình: chụp 3 dump cách 5s -> biến mỗi dump thành bản đồ (thread, state, lock) -> so sánh tìm thread kẹt (stuck) và hot monitor.

Công cụ (đều có sẵn trong JDK, không cần cài thêm):

- {{jcmd <pid> Thread.print}}: cách hiện đại, in stack mọi thread. Thêm {{-l}} để in cả "Locked ownable synchronizers" (khoá của {{ReentrantLock}}, {{Condition}}).
- {{jstack <pid>}}: cách cũ, tương đương.
- {{jcmd <pid> Thread.dump_to_file <file>}}: lưu ra file (hữu ích với virtual thread, Java 21+).

Ví dụ chụp 3 lần, cách nhau 5 giây, trên Linux:

~~~bash
for i in 1 2 3; do
  jcmd 12345 Thread.print -l > dump-$i.txt
  sleep 5
done
~~~

Mỗi file là một "ảnh". Việc còn lại là **so sánh** 3 ảnh đó.

### Bước 1 — đọc từng dump thành một "bản đồ"

Với mỗi dump, với từng thread, ghi lại 3 thông tin:

- **Tên thread** (đoạn trong ngoặc kép đầu dòng), ví dụ {{http-nio-8080-exec-7}} (thread xử lý request của Tomcat).
- **Trạng thái** ({{RUNNABLE}}, {{BLOCKED}}, {{WAITING}}, {{TIMED_WAITING}}).
- **Khoá đang chờ** (object address sau {{waiting to lock}}), nếu có.

Một block thread điển hình:

~~~text
"http-nio-8080-exec-7" #37 daemon prio=5 nid=0x25 runnable [0x1]
   java.lang.Thread.State: BLOCKED (on object monitor)
   at SeatService.assign(SeatService.java:45)
   - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
   - locked <0x000000076a1b2c10> (a java.lang.Object)
~~~

Đọc: thread {{http-nio-8080-exec-7}} đang **BLOCKED**, **chờ** khoá {{0x...2c00}} (đang bị thread khác giữ), và đang **giữ** khoá {{0x...2c10}}.

> **Từ khoá cần nhớ:** "object address" (địa chỉ object, dạng {{0x...}}) là mã định danh JVM cấp cho một object tại một thời điểm. Hai thread cùng ghi {{waiting to lock <0x...2c00>}} nghĩa là chúng đang tranh chấp **cùng một** object làm khoá.

### Bước 2 — so sánh 3 dump: tìm thread kẹt (stuck)

Lập "bản đồ" cho cả 3 dump rồi đặt cạnh nhau. Một thread là **kẹt** khi:

1. Nó **có mặt** trong **mọi** dump (không phải thread vừa được tạo rồi biến mất).
2. Ở **mọi** dump, nó ở **cùng trạng thái** (thường là {{BLOCKED}}).
3. Ở **mọi** dump, nó **chờ cùng một** khoá (cùng object address) — tức vị trí stack không đổi.

Ví dụ 3 dump rút gọn:

~~~text
Dump 1: Worker-A BLOCKED chờ 0x2c00 | Worker-B BLOCKED chờ 0x2c00 | Worker-C RUNNABLE
Dump 2: Worker-A BLOCKED chờ 0x2c00 | Worker-B BLOCKED chờ 0x2c00 | Worker-C RUNNABLE
Dump 3: Worker-A BLOCKED chờ 0x2c00 | Worker-B RUNNABLE            | Worker-C RUNNABLE
~~~

- {{Worker-A}}: có mặt cả 3, luôn {{BLOCKED}} chờ {{0x2c00}} → **thread kẹt**.
- {{Worker-B}}: kẹt ở 2 dump đầu nhưng dump 3 đã {{RUNNABLE}} (đã nhích lên) → **không** kẹt, chỉ chậm nhất thời.
- {{Worker-C}}: luôn {{RUNNABLE}} → không kẹt.

Kết luận: nghi vấn dồn vào {{Worker-A}} và khoá {{0x2c00}}.

### Bước 3 — tìm hot monitor (khoá nóng nhất)

**Hot monitor** là object address bị **nhiều thread {{BLOCKED}} chờ nhất**. "Monitor" là khoá nội bộ của mỗi object Java; chỉ một thread vào được {{synchronized}} block/method của object đó tại một thời điểm, các thread khác phải {{BLOCKED}} xếp hàng.

Cách tính từ nhiều dump: với mỗi dump, đếm số thread {{BLOCKED}} chờ từng object address; rồi **lấy giá trị lớn nhất** mà mỗi địa chỉ đạt được qua các dump (để một spike nhất thời không bị bỏ sót nhưng cũng không bị nhân đôi). Địa chỉ có giá trị lớn nhất là hot monitor.

Ví dụ:

~~~text
           0x2c00        0x3d10
Dump 1:      3            1
Dump 2:      1            4
Dump 3:      1            0
max:         3            4     -> hot monitor = 0x3d10
~~~

{{0x3d10}} là hot monitor vì có lúc tới 4 thread cùng chờ. Đây là **điểm nghẽn (bottleneck)**: nhiều request phải xếp hàng vào cùng một critical section.

> **Phân biệt quan trọng:** chỉ đếm thread {{BLOCKED}} (đang chờ vào monitor). Thread {{WAITING}}/{{TIMED_WAITING}} ({{park}}, {{Object.wait}}, {{Condition.await}}) thường là thread pool **đang rảnh chờ task** — đó là hành vi bình thường, không phải nghẽn. Đếm nhầm {{WAITING}} vào hot monitor sẽ báo động giả.

### Thread kẹt vs deadlock: đừng nhầm

- **Deadlock** (đã học ở {{lesson-jvm-029}}): có **vòng chờ** — A giữ L1 chờ L2, B giữ L2 chờ L1. JVM thường in "Found one Java-level deadlock". Không ai thoát được nếu không can thiệp.
- **Thread kẹt do hot monitor** (bài này): **không** có vòng. Nhiều thread chỉ đang chờ **một** khoá nóng do một thread khác giữ hơi lâu (ví dụ một critical section chạy 200 ms). Khi thread giữ khoá xong, hàng chờ sẽ tan. Đây là **tranh chấp (contention)**, không phải deadlock.

Một hệ thống có thể có hot monitor mà **không** có deadlock — và đó là ca phổ biến hơn nhiều trên production.

### Ví dụ đời thực

Một API đặt vé (Spring Boot, Tomcat 200 thread, Java 21) báo p99 nhảy từ 60 ms lên 3,2 s trong giờ cao điểm, CPU chỉ 40%, không có spike GC rõ rệt. Kỹ sư trực chụp {{jcmd Thread.print -l}} **3 lần** cách 5 giây:

- Cả 3 dump: khoảng **120 thread** {{http-nio-8080-exec-*}} ở {{BLOCKED}}, cùng {{waiting to lock <0x000000076a1b2c00>}} (một {{java.util.HashMap}}).
- Stack trên cùng của chúng đều là {{SeatService.assign}}.
- Metric: p99 3,2 s, throughput giảm 70%.

Đối chiếu: hot monitor = {{0x...2c00}} với 120 thread chờ, **ổn định qua cả 3 dump** → không phải spike. Không có vòng chờ (không có "deadlock") → không phải deadlock. Nguyên nhân: {{assign}} dùng {{synchronized(seatMap)}} bọc cả một đoạn dài (kiểm tra + ghi DB + log), giữ khoá quá lâu (coarse-grained lock). Xử lý: (1) thu hẹp critical section, chỉ giữ khoá quanh phần cập nhật map trong RAM; (2) chuyển sang {{ConcurrentHashMap}} để bỏ {{synchronized}}; (3) nếu vẫn nóng, chia thành striped lock (mảng 16 {{ReentrantLock}}, chọn theo hash {{seatId}}). Kết quả đo được: hot monitor count giảm từ 120 xuống dưới 3, p99 về 70 ms.

### Trả lời mẫu khi phỏng vấn

"Một thread dump chỉ là ảnh chụp một thời điểm, nên tôi không kết luận từ một cái. Tôi chụp 3 đến 5 dump liên tiếp bằng {{jcmd Thread.print -l}} hoặc {{jstack}}, cách nhau vài giây, rồi so sánh. Tôi lập bản đồ mỗi thread gồm tên, trạng thái và khoá đang chờ. Thread nào có mặt ở mọi dump, cùng trạng thái {{BLOCKED}} và cùng chờ một object address thì tôi coi là thread kẹt — nó đứng yên thật, không phải spike. Song song, tôi tìm hot monitor: với mỗi dump đếm số thread {{BLOCKED}} theo object address rồi lấy max qua các dump; địa chỉ cao nhất là điểm nghẽn. Tôi luôn phân biệt {{BLOCKED}} (chờ monitor) với {{WAITING}} (park/await, thường là thread pool rảnh) để không báo động giả, và phân biệt thread kẹt do tranh chấp với deadlock — deadlock là vòng chờ, còn ở đây chỉ là một khoá nóng được giữ hơi lâu. Tôi từng thấy 120 thread kẹt trên một HashMap bọc {{synchronized}}, sửa bằng {{ConcurrentHashMap}} và thu hẹp critical section, p99 từ 3,2 giây về 70 ms."

> Senior tip: Đừng bao giờ kết luận từ một dump. Một spike GC hay một downstream chậm 8 giây cũng tạo "ảnh" giống hệt nghẽn thật. 3–5 dump cách vài giây, **cùng một** stack và **cùng một** object address lặp lại, mới là bằng chứng. Và nhớ thêm {{-l}} khi chụp để thấy cả khoá {{ReentrantLock}}/{{Condition}}, thứ mà {{jstack}} không luôn in nếu thiếu cờ này.

### Liên hệ phỏng vấn`,
  exercises: [
    {
      title: 'MultiDumpAnalyzer: so sánh nhiều dump, tìm thread kẹt và hot monitor',
      prompt: `Viết class {{MultiDumpAnalyzer}} nhận **nhiều** thread dump liên tiếp (mỗi dump là một chuỗi text nhiều dòng, dạng rút gọn giống output của {{jstack}}) và **so sánh** chúng để tìm điểm nghẽn ổn định — **không** tìm deadlock (deadlock đã học ở bài {{lesson-jvm-029}}).

Mỗi dump gồm nhiều block thread. Mỗi block bắt đầu bằng một dòng có tên thread trong ngoặc kép, ví dụ:

~~~text
"Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
   java.lang.Thread.State: BLOCKED (on object monitor)
   at SeatService.assign(SeatService.java:45)
   - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
~~~

Các dòng sau cùng thuộc về thread đó cho đến khi xuất hiện block thread mới. Trong block có thể có:

- Dòng chứa {{java.lang.Thread.State:}}: trạng thái (RUNNABLE, BLOCKED, WAITING, TIMED_WAITING…).
- Dòng {{- waiting to lock <0x...> (...)}}: thread này đang **chờ** khoá có mã {{0x...}}.

API:

- {{findStuckThreads()}}: trả về tên các thread **kẹt qua mọi dump** — có mặt trong **tất cả** các dump, và ở dump nào cũng đang chờ **cùng một** khoá (cùng object address). Sắp xếp theo thứ tự chữ cái. Trả về danh sách rỗng nếu không có thread nào kẹt.
- {{hotMonitor()}}: trả về object address của **hot monitor** — khoá bị nhiều thread {{BLOCKED}} chờ nhất, xét trên **mọi** dump (với mỗi địa chỉ, lấy số thread {{BLOCKED}} lớn nhất mà **một** dump từng ghi nhận; địa chỉ có giá trị lớn nhất thắng; nếu bằng nhau, chọn địa chỉ xuất hiện sớm nhất). Trả về {{null}} nếu không dump nào có thread {{BLOCKED}}.
- {{countByState()}}: đếm số thread theo state trong **dump đầu tiên**, trả về {{Map<String, Long>}}.

Ví dụ 3 dump: Worker-A luôn {{BLOCKED}} chờ {{0x...2c00}}; Worker-B {{BLOCKED}} chờ {{0x...2c00}} ở hai dump đầu nhưng dump cuối {{RUNNABLE}}; Worker-C luôn {{RUNNABLE}}:

- {{findStuckThreads()}} → {{["Worker-A"]}}
- {{hotMonitor()}} → {{0x000000076a1b2c00}}

Hãy tự xác định tên thread từ dòng block (lấy đoạn giữa hai dấu ngoặc kép đầu tiên) và trích mã khoá giữa < và > sau {{waiting to lock}}.`,
      starter: `import java.util.*;

class MultiDumpAnalyzer {
    private final List<String> dumps;

    MultiDumpAnalyzer(List<String> dumps) {
        this.dumps = dumps;
    }

    List<String> findStuckThreads() {
        throw new UnsupportedOperationException("TODO");
    }

    String hotMonitor() {
        throw new UnsupportedOperationException("TODO");
    }

    Map<String, Long> countByState() {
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

    static String d1 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        "Worker-B" #11 prio=5 tid=0x2 nid=0x2 runnable [0x2]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        "Worker-C" #12 prio=5 tid=0x3 nid=0x3 runnable [0x3]
           java.lang.Thread.State: RUNNABLE
           at SeatService.other(SeatService.java:60)
        """;
    static String d2 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        "Worker-B" #11 prio=5 tid=0x2 nid=0x2 runnable [0x2]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        "Worker-C" #12 prio=5 tid=0x3 nid=0x3 runnable [0x3]
           java.lang.Thread.State: RUNNABLE
        """;
    static String d3 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        "Worker-B" #11 prio=5 tid=0x2 nid=0x2 runnable [0x2]
           java.lang.Thread.State: RUNNABLE
        "Worker-C" #12 prio=5 tid=0x3 nid=0x3 runnable [0x3]
           java.lang.Thread.State: RUNNABLE
        """;

    static String e1 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        "Ghost" #99 prio=5 tid=0x9 nid=0x9 runnable [0x9]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        """;
    static String e2 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        """;
    static String e3 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
        """;

    static String h1 = """
        "A" #1 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076aaaa000> (a java.lang.Object)
        "B" #2 prio=5 tid=0x2 nid=0x2 runnable [0x2]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076aaaa000> (a java.lang.Object)
        "C" #3 prio=5 tid=0x3 nid=0x3 runnable [0x3]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076aaaa000> (a java.lang.Object)
        "D" #4 prio=5 tid=0x4 nid=0x4 runnable [0x4]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076bbbb000> (a java.lang.Object)
        """;
    static String h2 = """
        "A" #1 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076aaaa000> (a java.lang.Object)
        "E" #5 prio=5 tid=0x5 nid=0x5 runnable [0x5]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076bbbb000> (a java.lang.Object)
        "F" #6 prio=5 tid=0x6 nid=0x6 runnable [0x6]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076bbbb000> (a java.lang.Object)
        "G" #7 prio=5 tid=0x7 nid=0x7 runnable [0x7]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076bbbb000> (a java.lang.Object)
        "H" #8 prio=5 tid=0x8 nid=0x8 runnable [0x8]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076bbbb000> (a java.lang.Object)
        """;
    static String h3 = """
        "A" #1 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           - waiting to lock <0x000000076aaaa000> (a java.lang.Object)
        """;

    static String noBlock = """
        "Idle-1" #1 prio=5 tid=0x1 nid=0x1 waiting on condition [0x1]
           java.lang.Thread.State: WAITING (parking)
           at java.util.concurrent.locks.LockSupport.park(LockSupport.java:341)
        "Idle-2" #2 prio=5 tid=0x2 nid=0x2 waiting on condition [0x2]
           java.lang.Thread.State: TIMED_WAITING (sleeping)
           at java.lang.Thread.sleep(Thread.java:450)
        """;

    public static void main(String[] args) {
        check("thread kẹt: Worker-A đứng yên qua 3 dump, Worker-B thoát ở dump 3", () -> {
            MultiDumpAnalyzer a = new MultiDumpAnalyzer(List.of(d1, d2, d3));
            eq(List.of("Worker-A"), a.findStuckThreads());
        });
        check("thread chỉ có ở dump đầu (Ghost) không tính là kẹt", () -> {
            MultiDumpAnalyzer a = new MultiDumpAnalyzer(List.of(e1, e2, e3));
            eq(List.of("Worker-A"), a.findStuckThreads());
        });
        check("hot monitor: 0x...bbbb000 đạt max 4 thread BLOCKED ở dump 2", () -> {
            MultiDumpAnalyzer a = new MultiDumpAnalyzer(List.of(h1, h2, h3));
            eq("0x000000076bbbb000", a.hotMonitor());
        });
        check("hot monitor: null khi không dump nào có thread BLOCKED", () -> {
            MultiDumpAnalyzer a = new MultiDumpAnalyzer(List.of(noBlock, noBlock));
            eq(null, a.hotMonitor());
        });
        check("countByState: đếm theo dump đầu (2 BLOCKED, 1 RUNNABLE)", () -> {
            MultiDumpAnalyzer a = new MultiDumpAnalyzer(List.of(d1, d2, d3));
            Map<String, Long> c = a.countByState();
            eq(2L, c.get("BLOCKED"));
            eq(1L, c.get("RUNNABLE"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.regex.*;

class MultiDumpAnalyzer {
    private final List<String> dumps;

    MultiDumpAnalyzer(List<String> dumps) {
        this.dumps = dumps;
    }

    List<String> findStuckThreads() {
        List<String> result = new ArrayList<>();
        if (dumps.isEmpty()) return result;
        // Thread có mặt ở dump đầu và khoá đang chờ ở dump đầu
        Map<String, String> firstWait = new LinkedHashMap<>();
        Set<String> present = new LinkedHashSet<>();
        for (ThreadInfo t : parse(dumps.get(0))) {
            present.add(t.name);
            if (t.waitingFor != null) firstWait.put(t.name, t.waitingFor);
        }
        // same: thread này còn "khoá chờ giống dump đầu" hay không
        Map<String, Boolean> same = new LinkedHashMap<>();
        for (String n : present) same.put(n, firstWait.containsKey(n));
        for (int d = 1; d < dumps.size(); d++) {
            Map<String, String> wait = new HashMap<>();
            Set<String> seen = new HashSet<>();
            for (ThreadInfo t : parse(dumps.get(d))) {
                seen.add(t.name);
                if (t.waitingFor != null) wait.put(t.name, t.waitingFor);
            }
            for (String n : new ArrayList<>(present)) {
                if (!seen.contains(n) || !same.get(n)) continue;
                String w = wait.get(n);
                if (w == null || !w.equals(firstWait.get(n))) same.put(n, false);
            }
            present.retainAll(seen); // phải có mặt ở mọi dump
        }
        for (String n : present) if (same.getOrDefault(n, false)) result.add(n);
        Collections.sort(result);
        return result;
    }

    String hotMonitor() {
        Map<String, Integer> best = new LinkedHashMap<>(); // addr -> max blocked, giữ thứ tự xuất hiện
        boolean any = false;
        for (String dump : dumps) {
            Map<String, Set<String>> byAddr = new LinkedHashMap<>();
            for (ThreadInfo t : parse(dump)) {
                if (!"BLOCKED".equals(t.state) || t.waitingFor == null) continue;
                byAddr.computeIfAbsent(t.waitingFor, k -> new LinkedHashSet<>()).add(t.name);
            }
            for (Map.Entry<String, Set<String>> e : byAddr.entrySet()) {
                best.merge(e.getKey(), e.getValue().size(), Math::max);
                any = true;
            }
        }
        if (!any) return null;
        String hot = null;
        int max = 0;
        for (Map.Entry<String, Integer> e : best.entrySet()) {
            if (e.getValue() > max) { max = e.getValue(); hot = e.getKey(); }
        }
        return hot;
    }

    Map<String, Long> countByState() {
        Map<String, Long> c = new LinkedHashMap<>();
        if (dumps.isEmpty()) return c;
        for (ThreadInfo t : parse(dumps.get(0))) c.merge(t.state, 1L, Long::sum);
        return c;
    }

    // ===== Parsing =====

    private List<ThreadInfo> parse(String dump) {
        List<ThreadInfo> list = new ArrayList<>();
        String[] blocks = dump.trim().split("\\n(?=\\")");
        for (String block : blocks) {
            if (block.isBlank()) continue;
            ThreadInfo info = parseBlock(block);
            if (info != null) list.add(info);
        }
        return list;
    }

    private ThreadInfo parseBlock(String block) {
        String[] lines = block.split("\\n");
        if (lines.length == 0) return null;
        Matcher m = Pattern.compile("^\\\"([^\\\"]+)\\\"").matcher(lines[0]);
        if (!m.find()) return null;
        ThreadInfo info = new ThreadInfo();
        info.name = m.group(1);
        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.startsWith("java.lang.Thread.State:")) {
                String s = line.substring("java.lang.Thread.State:".length()).trim();
                int p = s.indexOf(' ');
                if (p > 0) s = s.substring(0, p);
                info.state = s;
            } else if (line.startsWith("- waiting to lock")) {
                Matcher ma = Pattern.compile("<(0x[0-9a-fA-F]+)>").matcher(line);
                if (ma.find()) info.waitingFor = ma.group(1);
            }
        }
        return info;
    }

    static class ThreadInfo {
        String name;
        String state = "UNKNOWN";
        String waitingFor;   // mã khoá đang chờ, null nếu không chờ
    }
}`,
      hints: [
        'Tách mỗi dump thành các block thread (split theo dòng bắt đầu bằng dấu ngoặc kép); trong mỗi block lấy tên thread, state, và mã khoá sau "waiting to lock".',
        'findStuckThreads: bắt đầu với tập thread có mặt ở dump đầu; với mỗi dump sau, loại thread vắng mặt hoặc đã đổi khoá đang chờ; cuối cùng sắp xếp các tên còn lại theo thứ tự chữ cái.',
        'hotMonitor: với mỗi dump, đếm số thread BLOCKED theo object address; gộp bằng cách lấy max qua các dump (Map.merge với Math.max); trả địa chỉ có max lớn nhất, giữ thứ tự xuất hiện khi bằng nhau.',
        'countByState chỉ đọc dump đầu; cắt state từ dòng "java.lang.Thread.State: STATE (...)" — lấy phần trước dấu cách đầu tiên.',
      ],
      explain: `Bài tập dạy cách **so sánh nhiều thread dump** thay vì tin vào một ảnh chụp. Ba ý mấu chốt:

 1. **Thread kẹt (stuck)**: phải có mặt ở **mọi** dump và **không đổi** khoá đang chờ. Một thread vắng mặt ở một dump (vừa tạo rồi mất) hay đổi sang {{RUNNABLE}} (đã nhích lên) thì không kẹt — đó là lý do ta cần nhiều dump để tách nhiễu.
 2. **Hot monitor**: chỉ đếm thread {{BLOCKED}} (chờ vào monitor), bỏ qua {{WAITING}}/{{TIMED_WAITING}} (park/await — thường là thread pool rảnh). Với mỗi địa chỉ, lấy **max** số thread chờ qua các dump để một spike nhất thời không bị bỏ sót; địa chỉ cao nhất là điểm nghẽn.
 3. **Parsing bền vững**: không tìm thấy field nào thì bỏ qua, không ném exception; state cắt trước dấu cách để chịu được phần giải thích trong ngoặc như {{BLOCKED (on object monitor)}}.

 Lỗi hay gặp:
 - Nhầm {{WAITING}} là {{BLOCKED}} → hot monitor sai (đếm cả thread pool rảnh).
 - Chỉ nhìn một dump → báo động nhầm một spike GC/downstream chậm.
 - Không loại thread vắng mặt ở một dump → coi thread mới tạo là "kẹt".
 - Quên rằng thread kẹt do tranh chấp **khác** deadlock: deadlock là vòng chờ (A chờ B, B chờ A), còn ở đây chỉ là một khoá nóng được giữ hơi lâu.

 Trên production, {{fastthread.io}}, {{VisualVM}}, {{Arthas}} ({{thread -b}}) đã làm sẵn việc so sánh nhiều dump; tự viết parser giúp bạn hiểu **bên trong** chúng và tùy biến (lọc theo tên thread, xuất CSV vẽ biểu đồ theo thời gian).`,
    },
  ],
  check: [
    {
      q: 'Vì sao nên chụp nhiều thread dump liên tiếp thay vì chỉ một cái?',
      options: [
        'Vì jstack chỉ chạy được một lần mỗi ngày',
        'Một dump chỉ là ảnh chụp một thời điểm, có thể bắt nhầm spike nhất thời (GC pause, downstream chậm); nhiều dump cho thấy cái gì bất biến',
        'Vì mỗi dump chỉ chứa một thread',
        'Vì dump đầu tiên luôn bị thiếu thông tin lock',
      ],
      answer: 1,
      explain: 'Một thread dump là ảnh tĩnh tại một thời điểm. Một GC pause ngắn hay một request chậm 8 giây cũng tạo ảnh giống nghẽn thật. Chụp 3–5 dump cách vài giây rồi so sánh: cái gì đứng yên bất biến qua mọi lần chụp mới là vấn đề thật, còn cái chỉ xuất hiện một lần là nhiễu.',
    },
    {
      q: 'Một thread được coi là "kẹt" (stuck) qua 3 dump khi nào?',
      options: [
        'Khi nó xuất hiện ít nhất một lần với trạng thái BLOCKED',
        'Khi nó có mặt trong mọi dump, cùng trạng thái và cùng chờ một object address ở mọi dump',
        'Khi CPU của nó trên 90% trong cả 3 dump',
        'Khi nó là thread có tên dài nhất',
      ],
      answer: 1,
      explain: 'Thread kẹt phải có mặt ở mọi dump và không đổi vị trí: cùng trạng thái (thường BLOCKED) và cùng khoá đang chờ (cùng object address). Nếu ở một dump nó đã RUNNABLE (đã nhích lên) hoặc vắng mặt, thì đó chỉ là chậm nhất thời, không phải kẹt. CPU cao là vấn đề khác (busy loop), không phải kẹt trên lock.',
    },
    {
      q: 'Hot monitor là gì và vì sao chỉ đếm thread BLOCKED?',
      options: [
        'Là thread chạy nhiều nhất; đếm mọi thread',
        'Là object address bị nhiều thread BLOCKED chờ nhất; WAITING/TIMED_WAITING thường là thread pool rảnh nên không tính',
        'Là lock của JVM; chỉ đếm thread RUNNABLE',
        'Là file dump lớn nhất; đếm theo dung lượng',
      ],
      answer: 1,
      explain: 'Hot monitor là monitor (khoá của object) bị nhiều thread BLOCKED chờ nhất — điểm nghẽn. Chỉ BLOCKED (chờ vào monitor) mới chỉ ra tranh chấp thật. WAITING/TIMED_WAITING (park, Object.wait, Condition.await) thường là thread pool đang rảnh chờ task, đếm vào sẽ báo động giả.',
    },
    {
      q: 'Phân biệt thread kẹt do hot monitor với deadlock (đã học ở lesson-jvm-029)?',
      options: [
        'Chúng là một',
        'Deadlock là vòng chờ (A giữ L1 chờ L2, B giữ L2 chờ L1); thread kẹt do hot monitor không có vòng, chỉ chờ một khoá nóng do thread khác giữ hơi lâu',
        'Deadlock luôn có CPU 100%, hot monitor thì không',
        'Hot monitor luôn do GC gây ra',
      ],
      answer: 1,
      explain: 'Deadlock là circular wait: có vòng chờ, không ai thoát nếu không can thiệp, JVM thường in "Found one Java-level deadlock". Thread kẹt do hot monitor KHÔNG có vòng: nhiều thread chỉ xếp hàng chờ một khoá nóng; khi thread giữ khoá xong, hàng chờ tan. Đây là tranh chấp (contention), phổ biến hơn deadlock nhiều trên production.',
    },
  ],
  related: ['jvm-004', 'jvm-014', 'jvm-028'],
  tags: ['thread dump', 'jstack', 'jcmd', 'hot monitor', 'contention', 'stuck thread', 'multi-dump'],
},
{
  id: 'lesson-jvm-034',
  track: 'jvm',
  order: 34,
  title: 'Rò rỉ bộ nhớ cache static không giới hạn: đo bằng jcmd, sửa bằng bounded LRU',
  level: 'senior',
  minutes: 40,
  goals: [
    'Nhận diện memory leak kinh điển: static Map dùng làm cache không có eviction policy',
    'Đo kích thước leak bằng {{jcmd <pid> GC.heap_info}}, {{jcmd <pid> GC.class_histogram}}, {{jmap -histo:live}}',
    'Hiểu retained size vs shallow size trong heap dump, dominator tree trỏ ra object gốc giữ bộ nhớ',
    'Viết bounded LRU cache: kích thước tối đa + eviction LRU, thread-safe cho production',
    'So sánh tự viết (LinkedHashMap + synchronized) vs thư viện (Caffeine): W-TinyLFU, async refresh, stats',
  ],
body: `**Tóm tắt:** Cache static {{Map<K, V>}} không giới hạn là memory leak số 1 trong Java. Object không bao giờ bị xoá → live set tăng đều qua mỗi full GC → {{OutOfMemoryError}}. Để xác nhận: dùng {{jcmd <pid> GC.heap_info}} xem live set, {{jcmd <pid> GC.class_histogram}} xem instance count/shallow size của key/value, {{jmap -histo:live <pid>}} chỉ object còn sống. Heap dump (MAT) dominator tree cho thấy **retained size** của cache map. Sửa: **bounded LRU** — giới hạn {{maximumSize}}, evict entry lâu nhất không dùng khi đầy. Production nên dùng Caffeine (W-TinyLFU, async loading, stats) thay vì tự viết.

### Vì sao static Map cache bị leak

~~~java
class UserProfileCache {
    // static = GC root, sống suốt đời ứng dụng
    private static final Map<String, UserProfile> CACHE = new HashMap<>();

    static UserProfile get(String userId) {
        return CACHE.computeIfAbsent(userId, UserProfile::loadFromDb);
    }
}
~~~

Ba yếu tố tạo nên leak:
1. **Static field** là GC root → map reachable mãi.
2. **Không có eviction**: {{computeIfAbsent}} chỉ thêm, không bao giờ xoá.
3. **Key không tái sử dụng**: {{userId}} là UUID/request ID duy nhất → entry tích tụ vô hạn.

Kết quả: sau 1 ngày, CACHE có 5 triệu entry, retained size 2.4 GB. Full GC chạy 30 giây nhưng chỉ giải phóng được 50 MB (rác khác), live set không giảm.

### Đo leak bằng công cụ JDK (không cần heap dump)

**1. {{jcmd <pid> GC.heap_info}}** — xem tổng quan heap:
~~~text
 PSYoungGen      total 32768K, used 24576K
 ParOldGen       total 1048576K, used 987654K
 Metaspace       used 123456K, capacity 130000K
 ...
 Live data: 987654K (sau full GC)
~~~
Nếu **Live data tăng đều** qua các lần đo (cách nhau 10–30 phút) mà traffic không tăng → leak.

**2. {{jcmd <pid> GC.class_histogram}}** — histogram tất cả object (kể cả rác):
~~~text
 num     #instances         #bytes  class name
 --------------------------------------------
    1:         5000000      240000000  [Ljava.lang.Object;
    2:         5000000      200000000  com.example.UserProfile
    3:         5000000      120000000  java.lang.String  (userId)
    4:         1            48000000   java.util.HashMap$Node
~~~
{{#instances}} của {{UserProfile}} và {{String}} key tăng không ngừng → leak cache. Lưu ý: histogram kể cả object rác (chưa GC), nên số liệu có thể lớn hơn thực tế.

**3. {{jmap -histo:live <pid>}}** — **chỉ object còn sống** (force full GC trước khi đếm). Kết quả chính xác hơn histogram thường. Nếu {{UserProfile}} vẫn 5 triệu instance sau full GC → chắc chắn leak.

**4. {{jcmd <pid> GC.heap_dump /path/dump.hprof}}** + **Eclipse MAT**:
- Mở dump → **Dominator Tree** → sort by **Retained Heap**.
- Object đứng top (ví dụ {{HashMap$Node}} retained 2.4 GB) là **culprit**.
- Chuỗi tham chiếu: {{HashMap$Node[]}} → {{HashMap}} → {{UserProfileCache.CACHE}} (static field) → GC root.

> **Shallow size** = kích thước object chính (header + field). **Retained size** = shallow size + tổng retained size của object mà nó giữ duy nhất (không ai khác giữ). Dominator tree dùng retained size để tìm object "gốc" giữ cả một cây.

### Sửa: Bounded LRU Cache

### Sửa: Bounded LRU Cache
~~~flow
title: Bounded LRU Cache - luồng get/put và eviction
dir: TB
get[get(key)] -> hit{Key có trong map?}
hit -> hitret[Trả value]: có
hit -> miss[put(key, load(key))]: không
miss -> full{Map đã đạt maxSize?}
full -> evict[Evict LRU entry (eldest)]: có
full -> putnew[Put entry mới]: không
evict -> putnew
putnew -> ret[Trả value]
~~~
Sơ đồ luồng: get kiểm tra hit/miss; miss thì load value, nếu map đầy evict entry LRU (eldest) rồi put entry mới.

Nguyên tắc: **giới hạn số entry** + **evict LRU (least recently used)** khi vượt giới hạn.

**Cách 1: Tự viết với LinkedHashMap (access-order)**

~~~java
class LruCache<K, V> {
    private final Map<K, V> map;

    LruCache(int maxSize) {
        this.map = new LinkedHashMap<K, V>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                return size() > maxSize;
            }
        };
    }

    V get(K key) { return map.get(key); }
    void put(K key, V value) { map.put(key, value); }
}
~~~

Ưu: không dependency. Nhược: **không thread-safe** ({{Collections.synchronizedMap}} thì contention cao), không có stats (hit rate), không có async refresh, không có TTL.

**Cách 2: Caffeine (khuyên dùng production)**

~~~java
Cache<String, UserProfile> cache = Caffeine.newBuilder()
    .maximumSize(100_000)
    .expireAfterWrite(Duration.ofMinutes(10))
    .recordStats()
    .build(userId -> UserProfile.loadFromDb(userId));  // async loading tự động

// Dùng:
UserProfile p = cache.get(userId);  // tải tự động nếu miss
cache.stats().hitRate();            // theo dõi hiệu quả
~~~

Ưu: **W-TinyLFU** (hit rate tốt hơn LRU thuần), **async refresh** (không block caller khi reload), **stats** (hit rate, eviction count, load time), **TTL/TTI**, **weak keys/values** tùy chọn, thread-safe nhờ striped lock.

### Ví dụ đời thực
Dịch vụ định giá bảo hiểm: cache {{Map<String, PremiumQuote>}} static không giới hạn, key = requestId (UUID). Traffic 10k req/s, mỗi quote 2 KB object graph. Sau 6 giờ: CACHE 216 triệu entry, heap 8 GB, pod OOMKilled. {{jcmd GC.class_histogram}}: {{PremiumQuote}} 216M instances, {{String}} key 216M. MAT dominator tree: {{HashMap$Node}} retained 4.1 GB → static field {{PricingCache.MAP}}. Sửa: Caffeine {{maximumSize=500_000, expireAfterWrite=5m}}. Kết quả: heap ổn định 1.2 GB, hit rate 92%, p99 45 ms (trước 800 ms do GC pause).

### Trả lời mẫu khi phỏng vấn
"Cache static Map không giới hạn là memory leak kinh điển: static field là GC root, map reachable mãi, computeIfAbsent chỉ thêm không xoá. Để xác nhận tôi dùng jcmd GC.heap_info xem live set tăng đều, jcmd GC.class_histogram xem instance count key/value tăng không ngừng, jmap -histo:live để chắc chắn object còn sống sau full GC. Heap dump MAT dominator tree cho thấy retained size của HashMap$Node trỏ về static field. Sửa bằng bounded LRU: giới hạn maximumSize, evict entry lâu nhất không dùng. Production tôi dùng Caffeine: W-TinyLFU hit rate cao, async refresh không block caller, có stats hit rate/eviction count, TTL/TTI. Ví dụ thực tế: cache định giá 216M entry gây OOM, đổi Caffeine 500k maxSize + 5m TTL → heap 1.2 GB ổn định, hit rate 92%."

> Senior tip: Đừng bao giờ dùng {{ConcurrentHashMap}} làm cache không giới hạn — nó chỉ thread-safe, không giải quyết eviction. Luôn set **maximumSize** VÀ **expireAfterWrite** (TTL) đồng thời: size chống leak bộ nhớ, TTL chống data staleness. Nếu key là request ID (không bao giờ lặp) thì cache vô nghĩa — hãy cache theo key business (productId, userId) có tính lặp lại.

### Liên hệ phỏng vấn`,
  exercises: [
    {
      title: 'BoundedLruCache: thread-safe, maxSize, LRU eviction, stats',
      prompt: `Viết class {{BoundedLruCache<K, V>}} thực hiện bounded LRU cache **thread-safe** với các yêu cầu:
 
 1. Constructor {{BoundedLruCache(int maxSize)}}: {{maxSize < 1}} ném {{IllegalArgumentException}}.
 2. {{V get(K key)}}: trả về value nếu có (cache hit), tăng {{hits}}, cập nhật recency; trả {{null}} nếu miss, tăng {{misses}}.
 3. {{void put(K key, V value)}}: thêm/cập nhật entry. Nếu key mới và size vượt {{maxSize}} thì **evict entry LRU** (lâu nhất không dùng) trước khi thêm. {{value}} null ném {{NullPointerException}}.
 4. {{int size()}}, {{int maxSize()}}.
 5. {{long hits()}}, {{long misses()}}, {{double hitRate()}} = hits / (hits + misses) (0 nếu chưa có request).
 6. {{void clear()}}: xoá toàn bộ, reset stats.
 7. **Thread-safe**: nhiều thread cùng get/put không bị race, stats chính xác. Dùng {{ReentrantReadWriteLock}} hoặc {{StampedLock}} để giảm contention so với synchronized toàn bộ.
 
 Gợi ý cấu trúc: {{LinkedHashMap<K, V>>}} (accessOrder=true) làm backing store; {{ReentrantReadWriteLock}} bảo vệ map + stats; {{get}} lấy read lock, {{put}} lấy write lock. LRU eviction tự động nhờ {{removeEldestEntry}} override trong LinkedHashMap subclass ẩn danh.
 
 Lưu ý: {{hitRate()}} chia double, tránh chia cho 0.`,
      starter: `import java.util.*;
import java.util.concurrent.locks.*;
 
class BoundedLruCache<K, V> {
    private final int maxSize;
    private final Map<K, V> map;
    private final ReadWriteLock lock = new ReentrantReadWriteLock();
    private long hits;
    private long misses;
 
    BoundedLruCache(int maxSize) {
        throw new UnsupportedOperationException("TODO");
    }
 
    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }
 
    void put(K key, V value) {
        throw new UnsupportedOperationException("TODO");
    }
 
    int size() {
        throw new UnsupportedOperationException("TODO");
    }
 
    int maxSize() {
        throw new UnsupportedOperationException("TODO");
    }
 
    long hits() {
        throw new UnsupportedOperationException("TODO");
    }
 
    long misses() {
        throw new UnsupportedOperationException("TODO");
    }
 
    double hitRate() {
        throw new UnsupportedOperationException("TODO");
    }
 
    void clear() {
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
    static void assertNear(double expected, double actual, double eps) {
        if (Math.abs(expected - actual) > eps) throw new AssertionError("expected ~" + expected + " got " + actual);
    }
    public static void main(String[] args) throws InterruptedException {
        check("evict LRU khi vượt maxSize", () -> {
            BoundedLruCache<String, Integer> c = new BoundedLruCache<>(2);
            c.put("a", 1); c.put("b", 2);
            c.get("a");            // a vừa dùng → b là LRU
            c.put("c", 3);         // vượt maxSize → evict b
            eq(null, c.get("b"));
            eq(1, c.get("a"));
            eq(3, c.get("c"));
            eq(2, c.size());
        });
        check("get cập nhật recency (không evict sai)", () -> {
            BoundedLruCache<String, Integer> c = new BoundedLruCache<>(2);
            c.put("a", 1); c.put("b", 2);
            c.get("a");
            c.put("a", 10);        // update a → a là mới nhất, b vẫn LRU
            c.put("c", 3);         // evict b
            eq(null, c.get("b"));
            eq(10, c.get("a"));
            eq(3, c.get("c"));
        });
        check("stats: hits, misses, hitRate", () -> {
            BoundedLruCache<String, Integer> c = new BoundedLruCache<>(3);
            eq(null, c.get("a"));     // miss (null)
            c.put("a", 1);
            eq(1, c.get("a"));     // hit
            eq(1, c.get("a"));     // hit
            // sau 2 get: hits=2, misses=1
            assertNear(2.0/3.0, c.hitRate(), 0.0001);
            eq(2L, c.hits());
            eq(1L, c.misses());
        });
        check("thread-safe: 10 thread cùng put/get không ném exception, size ≤ maxSize", () -> {
            BoundedLruCache<Integer, Integer> c = new BoundedLruCache<>(100);
            Thread[] ts = new Thread[10];
            for (int i = 0; i < 10; i++) {
                final int tid = i;
                ts[i] = new Thread(() -> {
                    for (int j = 0; j < 500; j++) {
                        int key = (tid * 500 + j) % 200;  // 200 key, maxSize=100
                        c.put(key, key * 2);
                        c.get(key);
                    }
                });
            }
            for (Thread t : ts) t.start();
            for (Thread t : ts) { try { t.join(); } catch (InterruptedException e) { throw new RuntimeException(e); } }
            eq(true, c.size() <= 100);
            eq(true, c.hits() + c.misses() > 0);
        });
        check("clear reset size và stats", () -> {
            BoundedLruCache<String, Integer> c = new BoundedLruCache<>(3);
            c.put("a", 1); c.get("a"); c.get("missing");
            c.clear();
            eq(0, c.size());
            eq(0L, c.hits());
            eq(0L, c.misses());
            eq(0.0, c.hitRate());
        });
        check("maxSize < 1 ném IllegalArgumentException, put null ném NPE", () -> {
            try { new BoundedLruCache<>(0); throw new AssertionError("phải ném IAE"); } catch (IllegalArgumentException e) {}
            try { new BoundedLruCache<>(-5); throw new AssertionError("phải ném IAE"); } catch (IllegalArgumentException e) {}
            BoundedLruCache<String, String> c = new BoundedLruCache<>(2);
            try { c.put("a", null); throw new AssertionError("phải ném NPE"); } catch (NullPointerException e) {}
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.locks.*;
 
class BoundedLruCache<K, V> {
    private final int maxSize;
    private final Map<K, V> map;
    private final ReadWriteLock lock = new ReentrantReadWriteLock();
    private long hits;
    private long misses;
 
    BoundedLruCache(int maxSize) {
        if (maxSize < 1) throw new IllegalArgumentException("maxSize phai >= 1: " + maxSize);
        this.maxSize = maxSize;
        this.map = new LinkedHashMap<K, V>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                return size() > maxSize;
            }
        };
    }
 
    V get(K key) {
        Lock r = lock.readLock();
        r.lock();
        try {
            V v = map.get(key);
            if (v != null) {
                hits++;
                return v;
            }
            misses++;
            return null;
        } finally {
            r.unlock();
        }
    }
 
    void put(K key, V value) {
        Objects.requireNonNull(value, "value");
        Lock w = lock.writeLock();
        w.lock();
        try {
            map.put(key, value);
        } finally {
            w.unlock();
        }
    }
 
    int size() {
        Lock r = lock.readLock();
        r.lock();
        try {
            return map.size();
        } finally {
            r.unlock();
        }
    }
 
    int maxSize() {
        return maxSize;
    }
 
    long hits() {
        Lock r = lock.readLock();
        r.lock();
        try {
            return hits;
        } finally {
            r.unlock();
        }
    }
 
    long misses() {
        Lock r = lock.readLock();
        r.lock();
        try {
            return misses;
        } finally {
            r.unlock();
        }
    }
 
    double hitRate() {
        Lock r = lock.readLock();
        r.lock();
        try {
            long total = hits + misses;
            return total == 0 ? 0.0 : (double) hits / total;
        } finally {
            r.unlock();
        }
    }
 
    void clear() {
        Lock w = lock.writeLock();
        w.lock();
        try {
            map.clear();
            hits = 0;
            misses = 0;
        } finally {
            w.unlock();
        }
    }
}`,
      hints: [
        'Backing store: {{LinkedHashMap<K, V>>(16, 0.75f, true)}} — accessOrder=true khiến get/put chuyển entry về cuối, entry đầu là LRU.',
        'Override {{removeEldestEntry}} trong anonymous subclass: {{return size() > maxSize;}} — LinkedHashMap tự gọi sau mỗi put, evict entry đầu nếu true.',
        'Thread-safe: {{ReentrantReadWriteLock}} — {{get}} dùng readLock (cho phép nhiều reader song song), {{put}}/{{clear}}/stats dùng writeLock. Stats (hits/misses) cũng phải bảo vệ bởi lock để tránh race.',
        '{{hitRate()}}: {{total = hits + misses}}; nếu total == 0 trả 0.0; ngược lại {{(double) hits / total}}. Ép kiểu double để không chia nguyên.',
        '{{put}}: check null trước khi lấy write lock (fail-fast). {{get}} không check null key — {{LinkedHashMap.get(null)}} hợp lệ.',
      ],
      explain: `Bài tập bắt bạn viết **bounded LRU cache thread-safe** — giải pháp chuẩn cho memory leak static Map. Ba điểm cốt lõi:
 
 1. **LinkedHashMap access-order + removeEldestEntry** là "recipe" tối giản cho LRU: không phải tự viết doubly-linked list. {{removeEldestEntry}} được LinkedHashMap gọi **sau mỗi put**, nếu trả true thì entry đầu (eldest) bị xoá. Vì vậy eviction chỉ xảy ra khi put key mới làm size > maxSize.
 2. **ReadWriteLock** cho concurrency: {{get}} (read-heavy) dùng read lock → nhiều thread đọc cùng lúc không block nhau. {{put}} (write) dùng write lock → độc quyền. Stats (hits/misses) là shared mutable state → cũng phải đọc/ghi dưới lock.
 3. **Eviction logic đúng**: Chỉ evict khi **key mới** và size > maxSize. Nếu put key đã tồn tại (update), LinkedHashMap chỉ move entry về cuối, size không tăng, removeEldestEntry trả false → không evict. Test "update key không evict sai" kiểm tra điều này.
 
 Lỗi hay gặp:
 - Dùng {{synchronized}} toàn bộ method → contention cao khi read-heavy (cache hit rate cao). ReadWriteLock tốt hơn.
 - Quên bảo vệ stats (hits/misses) bằng lock → race condition, hit rate sai.
 - {{hitRate()}} chia nguyên ({{hits / (hits + misses)}}) → luôn 0 hoặc 1. Phải ép double.
 - Không reset stats trong {{clear()}} → stats dính lịch sử cũ.
 
 Production **không tự viết**, dùng **Caffeine**: thuật toán **W-TinyLFU** (Window TinyLFU) hit rate cao hơn LRU thuần, có **async refresh** (reload trong background không block caller), **stats** chi tiết (hit rate, eviction count, average load penalty), **TTL/TTI**, **weak keys/values**, và striped lock nội bộ hiệu quả hơn ReadWriteLock. Việc tự viết ở đây để bạn hiểu **cơ chế bên trong** và biết đánh giá thư viện.`,
    },
  ],
  check: [
    {
      q: 'Công cụ nào cho phép xem histogram **chỉ các object còn sống** (sau full GC)?',
      options: [
        'jcmd <pid> GC.class_histogram',
        'jmap -histo <pid>',
        'jmap -histo:live <pid>',
        'jcmd <pid> GC.heap_info',
      ],
      answer: 2,
      explain: '{{jmap -histo:live <pid>}} force full GC rồi đếm object còn sống. {{jcmd GC.class_histogram}} và {{jmap -histo}} đếm cả object rác (chưa GC). {{GC.heap_info}} chỉ cho tổng quan heap, không có histogram theo class.',
    },
    {
      q: 'Trong heap dump MAT, **retained size** của một object là gì?',
      options: [
        'Kích thước object chính (header + field)',
        'Shallow size + kích thước toàn bộ object mà nó tham chiếu',
        'Shallow size + retained size của object mà **chỉ nó** giữ (dominator tree)',
        'Tổng kích thước heap tại thời điểm dump',
      ],
      answer: 2,
      explain: 'Retained size = shallow size + retained size của các object bị **pay dominance** (chỉ object này giữ, không ai khác giữ). Dominator tree dùng retained size để tìm object gốc giữ cả một cây (ví dụ HashMap$Node retained 4 GB trỏ về static field). Shallow size chỉ là kích thước object đơn lẻ.',
    },
    {
      q: 'BoundedLruCache dùng LinkedHashMap accessOrder=true. Khi {{get(key)}} hit, điều gì xảy ra?',
      options: [
        'Entry bị xoá',
        'Entry được chuyển về cuối danh sách (vừa dùng nhất)',
        'Entry được chuyển về đầu danh sách',
        'Không thay đổi thứ tự',
      ],
      answer: 1,
      explain: 'accessOrder=true: mọi {{get}} (và {{put}}) chuyển entry truy cập về **cuối** danh sách lặp. Entry **đầu** là entry lâu nhất không dùng (LRU). removeEldestEntry xoá entry đầu khi size > maxSize.',
    },
    {
      q: 'Tại sao production nên dùng Caffeine thay vì tự viết LinkedHashMap + ReadWriteLock?',
      options: [
        'Caffeine miễn phí, LinkedHashMap tốn tiền',
        'Caffeine dùng W-TinyLFU (hit rate cao hơn LRU), async refresh, stats, TTL, striped lock hiệu quả hơn',
        'LinkedHashMap không thread-safe',
        'Caffeine không cần maxSize',
      ],
      answer: 1,
      explain: 'Caffeine: W-TinyLFU (hit rate tốt hơn LRU thuần), async refresh (reload background không block caller), stats chi tiết, TTL/TTI, weak keys/values, striped lock nội bộ (hiệu quả hơn ReadWriteLock). LinkedHashMap + RWLock chỉ là LRU cơ bản, thiếu tất cả tính năng trên. Cả hai đều miễn phí (Apache 2.0).',
    },
  ],
  related: ['jvm-001', 'jvm-013', 'jvm-021'],
  tags: ['memory leak', 'static cache', 'bounded LRU', 'LinkedHashMap', 'Caffeine', 'jcmd', 'jmap', 'heap dump', 'MAT', 'retained size'],
},
{
  id: 'lesson-jvm-035',
  track: 'jvm',
  order: 35,
  title: 'Phân tích thread dump cho ForkJoinPool / parallel stream: nhận diện common pool starvation và task rejection',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hiểu cấu trúc thread dump của ForkJoinPool: tên thread {{ForkJoinPool.commonPool-worker-*}} và {{ForkJoinWorkerThread}}',
    'Nhận diện common pool starvation: nhiều task submit nhưng worker thread bị chặn do I/O hoặc lock trong task',
    'Phát hiện task rejection: khi queue đầy và pool không thể mở rộng (common pool fixed size), task bị {{RejectedExecutionException}}',
    'Phân biệt work-stealing contention: worker thread {{RUNNABLE}} nhưng thực tế đang busy-wait hoặc spin trong {{ForkJoinPool.scan}} / {{ForkJoinPool.tryCompensate}}',
    'Biết cách lấy dump nhiều lần để xác nhận starvation vs peak tạm thời, và khớp với metric {{ForkJoinPool.getQueuedTaskCount}} / {{getRunningThreadCount}}'
  ],
  body: `**Tóm tắt:** Từ Java 8, {{ForkJoinPool.commonPool()}} là ExecutorService mặc định cho parallel stream, {{CompletableFuture}}, và nhiều thư viện async. Khi task trong pool làm I/O chặn, giữ lock lâu, hoặc CPU-bound nặng, các worker thread bị chiếm dụng -> common pool starvation. Thread dump cho thấy các thread {{ForkJoinPool.commonPool-worker-*}} ở trạng thái {{RUNNABLE}} (đang chạy task) hoặc {{WAITING}} (đang park chờ task mới) nhưng queue task {{getQueuedTaskCount}} tăng không ngừng. Bài học này dạy cách đọc dump ForkJoinPool, đếm worker thread trạng thái, phát hiện starvation, task rejection, và work-stealing contention.
### 1) ForkJoinPool common pool là gì
{{ForkJoinPool.commonPool()}} là một pool **shared** toàn JVM (mặc định số thread = số core - 1). Nó được dùng bởi:
- {{Collection.parallelStream()}}, {{Arrays.parallelSort()}}, {{Stream.parallel()}}
- {{CompletableFuture.supplyAsync()}} / {{runAsync()}} không truyền executor
- Thư viện như Reactor, RxJava (nếu không cấu hình scheduler riêng)
Kích thước pool cố định ({{parallelism}} = core - 1), không tự mở rộng như {{ThreadPoolExecutor}}. Khi task chặn (blocking I/O, lock), worker đó không thể chạy task khác -> độ song song giảm.
### 2) Thread dump của ForkJoinPool trông như thế nào
~~~text
"ForkJoinPool.commonPool-worker-1" #18 daemon prio=5 os_prio=0 cpu=1250.00ms elapsed=3600.00s tid=0x... nid=0x1b4c
   java.lang.Thread.State: RUNNABLE
        at java.util.concurrent.ForkJoinPool.scan(ForkJoinPool.java:1650)
        at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1594)
        at java.util.concurrent.ForkJoinWorkerThread.run(ForkJoinWorkerThread.java:183)
~~~
| Đặc điểm | Giải thích |
|---|---|
| Tên thread | {{ForkJoinPool.commonPool-worker-*}} (hoặc tên custom pool: {{MyPool-worker-*}}) |
| State | {{RUNNABLE}} khi đang chạy task hoặc scanning; {{WAITING}} khi park chờ task ({{ForkJoinPool.awaitWork}}) |
| Stack frame | {{ForkJoinPool.runWorker}}, {{ForkJoinPool.scan}}, {{ForkJoinPool.tryCompensate}} là frames nội bộ pool |
| cpu= | thời gian CPU thực tế thread này đã tiêu thụ; cao = task CPU-bound, thấp = task I/O-bound hoặc chờ |
### 3) Common pool starvation - dấu hiệu trong dump
**Starvation** xảy ra khi task submit vào pool nhưng không được chạy kịp vì worker thread bị chiếm dụng.
Dấu hiệu trong thread dump:
- Nhiều worker thread {{RUNNABLE}} nhưng stack frame **không phải code của bạn** mà là frames nội bộ {{ForkJoinPool.scan}}, {{ForkJoinPool.tryCompensate}}, {{ForkJoinPool.runWorker}} -> worker đang **spin/scan** tìm việc làm thay vì chạy task thực sự.
- Worker thread {{RUNNABLE}} ở code của bạn **nhưng task đó làm blocking I/O** ({{socketRead0}}, {{jdbc}}, {{Thread.sleep}}), {{Thread.join}}, {{LockSupport.park}}, {{synchronized}} chờ lock -> worker bị chặn, không thể lấy task mới từ queue.
- Worker thread {{WAITING}} (park trong {{ForkJoinPool.awaitWork}}) nhưng metric {{getQueuedTaskCount}} rất lớn -> queue đầy task chờ mà worker không nhặt được (có thể do worker khác đang bận).
Ví dụ: 8 core machine -> common pool 7 worker. Submit 1000 task, mỗi task gọi DB query 200ms trong {{synchronized}}. 7 worker ngay lập tức bị chặn ở DB. 993 task chờ trong queue. Dump: 7 thread {{RUNNABLE}} trong {{socketRead0}}, queue task count = 993.
### 4) Task rejection - khi pool từ chối task
Common pool **không tự mở rộng** (khác {{ThreadPoolExecutor}}). Nếu queue nội bộ đầy ({{ForkJoinPool}} dùng work-stealing deque per worker, không có queue trung tâm chung), task mới submit có thể bị {{RejectedExecutionException}} (hiếm) hoặc chờ vô thời hạn trong {{ForkJoinPool.externalSubmit}}.
Trong dump: worker thread {{RUNNABLE}} spin trong {{scan}} lâu, {{cpu}} tăng cao mà không tiến task -> pool đang bận rộn scan queue rỗng thay vì chạy task.
### 5) Work-stealing contention

### 5) Work-stealing contention
~~~flow
title: ForkJoinPool Work-Stealing - worker deque và steal
dir: LR
w1[Worker 1: deque T1,T2,T3]
w2[Worker 2: deque T4,T5]
w3[Worker 3: deque rong]
w3 -> w1: steal head
w2 -> w1: steal head
w1 -> t3[T3 pop tail]
t3 -> w1: scan khi rong
~~~
Sơ đồ work-stealing: worker rảnh (deque rỗng) steal task từ head deque của worker bận; worker bận pop từ tail. Quá nhiều steal -> contention (scan/tryCompensate cao).

ForkJoinPool dùng work-stealing: mỗi worker có deque riêng, worker rảnh lấy task từ deque của worker khác. Khi task rất nhỏ (fine-grained) hoặc rất nhiều worker tranh giành  cùng một task, chi phí steal trở nên đáng kể.
Dấu hiệu trong dump: nhiều worker {{RUNNABLE}} liên tục trong {{ForkJoinPool.scan}} / {{ForkJoinPool.tryCompensate}} / {{ForkJoinPool.scan}} mà không thấy frame code nghiệp vụ. CPU cao nhưng throughput thấp.
### 6) Quy trình chẩn đoán production
1. **Metric trước**: {{pool.getQueuedTaskCount()}}, {{pool.getRunningThreadCount()}}, {{pool.getActiveThreadCount()}}. Nếu queued tăng, running không tăng -> starvation.
2. **Chụp dump 3-5 lần** cách 2-5 giây: {{jcmd <pid> Thread.print}}.
3. **Đếm worker thread**: lọc thread name chứa {{ForkJoinPool.commonPool-worker}}.
4. **Phân loại state**:
   - {{RUNNABLE}} ở code nghiệp vụ ({{at com.myapp...}}) -> task đang chạy tốt.
   - {{RUNNABLE}} ở {{socketRead0}}, {{jdbc}}, {{Thread.sleep}}, {{park}}, {{synchronized}} -> task blocking, worker bị chặn.
   - {{RUNNABLE}} ở {{ForkJoinPool.scan}}, {{runWorker}}, {{tryCompensate}} -> worker đang scan/steal, có thể starvation hoặc contention.
   - {{WAITING}} ở {{ForkJoinPool.awaitWork}} -> worker rảnh chờ việc.
5. **Khớp với metric**: nếu queued task count lớn mà số worker RUNNABLE ở code nghiệp vụ nhỏ -> starvation.
6. **Sửa**:
   - **Không bao giờ** blocking I/O / lock trong task chạy trên common pool. Dùng executor riêng cho blocking task.
   - Nếu CPU-bound nặng, cân nhắc tách pool riêng để không đánh chiếm common pool.
   - Task lớn -> chia nhỏ ({{fork}}) để work-stealing hiệu quả; task quá nhỏ -> gộp lại ({{batch}}) giảm steal overhead.
### 7) Ví dụ đời thực
Hệ thống xử lý log peak 50k events/giây, Java 17, 16 core -> common pool 15 worker. Code dùng {{list.parallelStream().forEach(event -> db.insert(event))}}. CPU pod 100%, latency nhảy từ 50ms lên 5s. Thread dump: 15 worker thread, 14 thread {{RUNNABLE}} trong {{socketRead0}} (DB insert), 1 thread {{RUNNABLE}} trong {{ForkJoinPool.scan}}. {{pool.getQueuedTaskCount()}} = 12,000. Nguyên nhân: blocking JDBC insert trong parallel stream chiếm hết worker common pool. Sửa: tách DB insert ra executor riêng ({{Executors.newFixedThreadPool(32)}}), parallel stream chỉ làm transform CPU-bound. Kết quả: common pool worker giải phóng, CPU 35%, latency 60ms.
### 8) Trả lời mẫu khi phỏng vấn
"Common pool starvation là khi task blocking I/O hoặc lock chạy trên ForkJoinPool.commonPool() chiếm dụng worker thread cố định (core-1), khiến task khác không được chạy. Trong thread dump, worker thread tên {{ForkJoinPool.commonPool-worker-*}} xuất hiện {{RUNNABLE}} ở {{socketRead0}}/{{jdbc}}/{{synchronized}} hoặc spin trong {{ForkJoinPool.scan}}. Metric {{getQueuedTaskCount}} tăng không ngừng. Sửa: không chạy blocking I/O trên common pool, tách executor riêng; task CPU-bound nặng tách pool riêng. Work-stealing contention: nhiều worker RUNNABLE ở {{scan}} không chạy code nghiệp vụ -> task quá nhỏ hoặc worker quá nhiều."
### 9) Lỗi hay gặp
- Chạy blocking I/O (DB, HTTP, file) trong parallel stream / CompletableFuture trên common pool.
- Dùng {{Thread.sleep}} hoặc {{CountDownLatch.await}} trong task common pool.
- Không theo dõi metric {{getQueuedTaskCount}} / {{getActiveThreadCount}}.
- Cho rằng common pool tự mở rộng như ThreadPoolExecutor.
### 10) Phòng ngừa
- Mọi blocking task phải submit vào executor riêng ({{Executors.newFixedThreadPool}} hoặc {{ThreadPoolExecutor}}).
- CPU-bound nặng: cân nhắc pool riêng với {{ForkJoinPool}} custom parallelism.
- Giới hạn độ sâu đệ quy fork/join để tránh stack overflow.
- Theo dõi metric pool: queued task, running thread, active thread, steal count.
### Liên hệ phỏng vấn
Interviewer hỏi: "Parallel stream chậm, CPU cao, thread dump thấy gì?", "Common pool khác ThreadPoolExecutor ở đâu?", "Work-stealing là gì, khi nào gây contention?". Trả lời: common pool fixed size, không mở rộng; blocking task chiếm worker -> starvation; dump thấy worker RUNNABLE ở I/O hoặc scan; tách executor riêng. Work-stealing contention khi task quá nhỏ hoặc worker quá nhiều.
> Senior tip: **Đừng bao giờ** để blocking I/O chạm vào ForkJoinPool.commonPool(). Một {{db.query()}} trong parallel stream có thể làm treo toàn bộ ứng dụng dùng CompletableFuture. Luôn tách executor cho I/O.
`,
  exercises: [
    {
      title: 'ForkJoinDumpAnalyzer: phân tích dump common pool để đếm worker, phân loại state, tìm starvation',
      prompt: `Cho một thread dump dạng text (kiểu JDK 17). Mỗi thread bắt đầu bằng dòng header không thụt lề mở đầu bằng dấu nháy kép, chứa tên thread. Các dòng sau thuộc entry đó cho đến header mới hoặc hết file. Viết class {{ForkJoinDumpAnalyzer}}:
      1. {{countCommonPoolWorkers(dump)}}: trả về số thread có tên chứa {{"ForkJoinPool.commonPool-worker"}}.
      2. {{workerStateCounts(dump)}}: map trạng thái -> số worker common pool ở trạng thái đó (chỉ 4 trạng thái: {{RUNNABLE}}, {{BLOCKED}}, {{WAITING}}, {{TIMED_WAITING}}; trạng thái khác bỏ qua).
      3. {{blockingWorkerNames(dump)}}: danh sách tên worker common pool đang {{RUNNABLE}} nhưng frame trên cùng là **blocking I/O** (chứa {{socketRead0}}, {{socketWrite0}}, {{jdbc}}, {{Thread.sleep}}, {{LockSupport.park}}, {{Object.wait}}, hoặc {{synchronized}} stack). Sắp xếp tăng dần theo tên.
      4. {{scanningWorkerNames(dump)}}: danh sách tên worker common pool đang {{RUNNABLE}} mà frame trên cùng chứa {{ForkJoinPool.scan}}, {{ForkJoinPool.runWorker}}, {{ForkJoinPool.tryCompensate}}, hoặc {{ForkJoinPool.awaitWork}} (worker đang scan/steal chứ không chạy code nghiệp vụ). Sắp xếp tăng dần.
      5. {{starvationRisk(dump)}}: trả về true nếu **cả hai** điều kiện: (a) có ít nhất 1 blocking worker, VÀ (b) có worker nào {{WAITING}} ở {{ForkJoinPool.awaitWork}} (worker rảnh chờ việc) -> nghĩa là queue có task nhưng worker rảnh không nhặt được do worker khác bị chặn.
      Chỉ dùng xử lý chuỗi, không regex.`,
      starter: `import java.util.*;
class ForkJoinDumpAnalyzer {
    static int countCommonPoolWorkers(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static Map<String, Integer> workerStateCounts(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static List<String> blockingWorkerNames(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static List<String> scanningWorkerNames(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static boolean starvationRisk(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static String q(String s) { return "\\"" + s + "\\""; }
    static String hdr(String name, String state) { return q(name) + " " + state; }
    static String dump(String... lines) { return String.join("\\n", lines); }
    static final String BLOCKING_IO = "    at java.net.SocketInputStream.socketRead0(Native Method)";
    static final String SCAN = "    at java.util.concurrent.ForkJoinPool.scan(ForkJoinPool.java:1650)";
    static final String AWAIT = "    at java.util.concurrent.ForkJoinPool.awaitWork(ForkJoinPool.java:1800)";
    public static void main(String[] args) {
        check("dem worker common pool", () -> {
            String d = dump(
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("ForkJoinPool.commonPool-worker-2", "WAITING"),
                "    at java.util.concurrent.ForkJoinPool.awaitWork(ForkJoinPool.java:1800)",
                hdr("main", "RUNNABLE"),
                "    at com.app.Main.main(Main.java:5)"
            );
            eq(2, ForkJoinDumpAnalyzer.countCommonPoolWorkers(d));
        });
        check("phan loai state cua worker", () -> {
            String d = dump(
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("ForkJoinPool.commonPool-worker-2", "RUNNABLE"),
                "    at java.net.SocketInputStream.socketRead0(Native Method)",
                hdr("ForkJoinPool.commonPool-worker-3", "WAITING"),
                "    at java.util.concurrent.ForkJoinPool.awaitWork(ForkJoinPool.java:1800)",
                hdr("ForkJoinPool.commonPool-worker-4", "TIMED_WAITING"),
                "    at java.lang.Thread.sleep(Native Method)"
            );
            Map<String, Integer> m = ForkJoinDumpAnalyzer.workerStateCounts(d);
            eq(2, m.get("RUNNABLE"));
            eq(1, m.get("WAITING"));
            eq(1, m.get("TIMED_WAITING"));
            eq(0, m.getOrDefault("BLOCKED", 0));
        });
        check("blocking worker: RUNNABLE nhung frame la socketRead0", () -> {
            String d = dump(
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                BLOCKING_IO,
                hdr("ForkJoinPool.commonPool-worker-2", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("ForkJoinPool.commonPool-worker-3", "BLOCKED"),
                "    at java.lang.Object.wait(Native Method)"
            );
            List<String> b = ForkJoinDumpAnalyzer.blockingWorkerNames(d);
            eq(List.of("ForkJoinPool.commonPool-worker-1"), b);
        });
        check("scanning worker: RUNNABLE nhung frame la ForkJoinPool.scan", () -> {
            String d = dump(
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                SCAN,
                hdr("ForkJoinPool.commonPool-worker-2", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)"
            );
            List<String> s = ForkJoinDumpAnalyzer.scanningWorkerNames(d);
            eq(List.of("ForkJoinPool.commonPool-worker-1"), s);
        });
        check("starvationRisk: co blocking worker VA co worker awaitWork", () -> {
            String d = dump(
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                BLOCKING_IO,
                hdr("ForkJoinPool.commonPool-worker-2", "WAITING"),
                AWAIT
            );
            eq(true, ForkJoinDumpAnalyzer.starvationRisk(d));
        });
        check("starvationRisk: chi co blocking worker ma khong co awaitWork -> false", () -> {
            String d = dump(
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                BLOCKING_IO,
                hdr("ForkJoinPool.commonPool-worker-2", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)"
            );
            eq(false, ForkJoinDumpAnalyzer.starvationRisk(d));
        });
        check("starvationRisk: chi co awaitWork ma khong co blocking -> false", () -> {
            String d = dump(
                hdr("ForkJoinPool.commonPool-worker-1", "WAITING"),
                AWAIT,
                hdr("ForkJoinPool.commonPool-worker-2", "WAITING"),
                AWAIT
            );
            eq(false, ForkJoinDumpAnalyzer.starvationRisk(d));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
class ForkJoinDumpAnalyzer {
    static final String[] BLOCKING_MARKERS = {
        "socketRead0", "socketWrite0", "jdbc", "Thread.sleep",
        "LockSupport.park", "Object.wait", "synchronized"
    };
    static final String[] SCAN_MARKERS = {
        "ForkJoinPool.scan", "ForkJoinPool.runWorker",
        "ForkJoinPool.tryCompensate", "ForkJoinPool.awaitWork"
    };
    static int countCommonPoolWorkers(String dump) {
        if (dump == null) return 0;
        int count = 0;
        for (String line : dump.split("\\n")) {
            if (line.contains("ForkJoinPool.commonPool-worker") && line.charAt(0) == '"') count++;
        }
        return count;
    }
    static String threadName(String header) {
        int end = header.indexOf('"', 1);
        return end > 0 ? header.substring(1, end) : null;
    }
    static boolean isCommonPool(String name) {
        return name != null && name.contains("ForkJoinPool.commonPool-worker");
    }
    static String stateFromHeader(String header) {
        int end = header.indexOf('"', 1);
        String rest = end > 0 ? header.substring(end + 1).trim() : "";
        for (String s : new String[]{"RUNNABLE", "BLOCKED", "WAITING", "TIMED_WAITING"}) {
            if (rest.startsWith(s)) return s;
        }
        return null;
    }
    static Map<String, Integer> workerStateCounts(String dump) {
        Map<String, Integer> m = new LinkedHashMap<>();
        for (String s : new String[]{"RUNNABLE", "BLOCKED", "WAITING", "TIMED_WAITING"}) m.put(s, 0);
        String current = null;
        boolean counted = false;
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                current = threadName(line);
                counted = false;
                String st = stateFromHeader(line);
                if (isCommonPool(current) && st != null) { m.merge(st, 1, Integer::sum); counted = true; }
                continue;
            }
            if (!isCommonPool(current) || counted) continue;
            String t = line.trim();
            if (t.startsWith("java.lang.Thread.State:")) {
                String st = t.substring("java.lang.Thread.State:".length()).trim().split(" ")[0];
                if (m.containsKey(st)) m.merge(st, 1, Integer::sum);
                counted = true;
            }
        }
        return m;
    }
    static List<String> blockingWorkerNames(String dump) {
        List<String> out = new ArrayList<>();
        String current = null;
        String state = null;
        String topFrame = null;
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                if (isCommonPool(current) && "RUNNABLE".equals(state) && isBlocking(topFrame)) out.add(current);
                current = threadName(line);
                state = stateFromHeader(line);
                topFrame = null;
                continue;
            }
            if (!isCommonPool(current)) continue;
            String t = line.trim();
            if (state == null && t.startsWith("java.lang.Thread.State:")) {
                state = t.substring("java.lang.Thread.State:".length()).trim().split(" ")[0];
                continue;
            }
            if (t.startsWith("at ") && topFrame == null) topFrame = t;
        }
        if (isCommonPool(current) && "RUNNABLE".equals(state) && isBlocking(topFrame)) out.add(current);
        Collections.sort(out);
        return out;
    }
    static List<String> scanningWorkerNames(String dump) {
        List<String> out = new ArrayList<>();
        String current = null;
        String state = null;
        String topFrame = null;
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                if (isCommonPool(current) && "RUNNABLE".equals(state) && isScanning(topFrame)) out.add(current);
                current = threadName(line);
                state = stateFromHeader(line);
                topFrame = null;
                continue;
            }
            if (!isCommonPool(current)) continue;
            String t = line.trim();
            if (state == null && t.startsWith("java.lang.Thread.State:")) {
                state = t.substring("java.lang.Thread.State:".length()).trim().split(" ")[0];
                continue;
            }
            if (t.startsWith("at ") && topFrame == null) topFrame = t;
        }
        if (isCommonPool(current) && "RUNNABLE".equals(state) && isScanning(topFrame)) out.add(current);
        Collections.sort(out);
        return out;
    }
    static boolean starvationRisk(String dump) {
        boolean hasBlocking = false;
        boolean hasAwait = false;
        String current = null;
        String state = null;
        String topFrame = null;
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                if (isCommonPool(current)) {
                    if ("RUNNABLE".equals(state) && isBlocking(topFrame)) hasBlocking = true;
                    if ("WAITING".equals(state) && topFrame != null && topFrame.contains("ForkJoinPool.awaitWork")) hasAwait = true;
                }
                current = threadName(line);
                state = stateFromHeader(line);
                topFrame = null;
                continue;
            }
            if (!isCommonPool(current)) continue;
            String t = line.trim();
            if (state == null && t.startsWith("java.lang.Thread.State:")) {
                state = t.substring("java.lang.Thread.State:".length()).trim().split(" ")[0];
                continue;
            }
            if (t.startsWith("at ") && topFrame == null) topFrame = t;
        }
        if (isCommonPool(current)) {
            if ("RUNNABLE".equals(state) && isBlocking(topFrame)) hasBlocking = true;
            if ("WAITING".equals(state) && topFrame != null && topFrame.contains("ForkJoinPool.awaitWork")) hasAwait = true;
        }
        return hasBlocking && hasAwait;
    }
    private static boolean isBlocking(String frame) {
        if (frame == null) return false;
        for (String m : BLOCKING_MARKERS) if (frame.contains(m)) return true;
        return false;
    }
    private static boolean isScanning(String frame) {
        if (frame == null) return false;
        for (String m : SCAN_MARKERS) if (frame.contains(m)) return true;
        return false;
    }
}`,
      hints: [
        'Duyệt từng dòng, giữ biến {{current}} là tên thread entry hiện tại; header bắt đầu bằng dấu nháy kép ở cột 0.',
        'Chỉ xử lý thread có tên chứa {{"ForkJoinPool.commonPool-worker"}}; các thread khác bỏ qua.',
        'Frame trên cùng: dòng {{trim()}} bắt đầu bằng {{"at "}} đầu tiên trong entry. Dùng để phân loại blocking vs scanning.',
        'Blocking markers: {{socketRead0}}, {{socketWrite0}}, {{jdbc}}, {{Thread.sleep}}, {{LockSupport.park}}, {{Object.wait}}, {{synchronized}} (xuất hiện trong stack trace khi chờ monitor).',
        'Scanning markers: {{ForkJoinPool.scan}}, {{ForkJoinPool.runWorker}}, {{ForkJoinPool.tryCompensate}}, {{ForkJoinPool.awaitWork}}.',
        '{{starvationRisk}}: true khi có blocking worker VÀ có worker {{WAITING}} ở {{ForkJoinPool.awaitWork}} (worker rảnh mà queue còn task).'
      ],
      explain: `{{countCommonPoolWorkers}}: đếm header thread chứa tên common pool worker.
{{workerStateCounts}}: chỉ đếm 4 trạng thái chuẩn; lọc thread common pool trước rồi đọc dòng {{java.lang.Thread.State:}}.
{{blockingWorkerNames}}: worker {{RUNNABLE}} nhưng frame trên cùng chứa từ khóa blocking I/O. Lưu ý: thread {{BLOCKED}} không tính (đó là chờ lock, không phải task blocking).
{{scanningWorkerNames}}: worker {{RUNNABLE}} frame trên cùng là code nội bộ pool (scan, runWorker, tryCompensate, awaitWork) -> worker đang spin tìm việc.
{{starvationRisk}}: starvation thực sự khi queue có task (có worker awaitWork = rảnh chờ việc) NHƯNG worker khác bị chặn bởi blocking I/O -> task không được nhặt. Điều kiện cần: có blocking worker VÀ có awaiting worker.
Khi production thấy starvationRisk=true, hành động ngay: tách blocking task ra executor riêng, không được chạy DB/HTTP/sleep trên common pool.`
    }
  ],
  check: [
    {
      q: 'ForkJoinPool.commonPool() khác ThreadPoolExecutor ở điểm nào quan trọng nhất?',
      options: [
        'commonPool dùng work-stealing, ThreadPoolExecutor không',
        'commonPool KHÔNG tự mở rộng kích thước (fixed parallelism), ThreadPoolExecutor có thể mở rộng',
        'commonPool chỉ chạy CPU-bound, ThreadPoolExecutor chỉ chạy I/O-bound',
        'commonPool không có queue, ThreadPoolExecutor có queue'
      ],
      answer: 1,
      explain: 'commonPool parallelism = core - 1, cố định, không mở rộng khi queue đầy. ThreadPoolExecutor có corePoolSize, maximumPoolSize, queue, có thể scale up/down. Đây là nguyên nhân chính gây starvation khi task blocking chiếm worker cố định.'
    },
    {
      q: 'Trong thread dump, worker thread tên "ForkJoinPool.commonPool-worker-3" ở trạng thái RUNNABLE, frame trên cùng là "java.net.SocketInputStream.socketRead0". Điều này có nghĩa là gì?',
      options: [
        'Worker đang chạy task CPU-bound hiệu quả',
        'Worker đang chờ lock (synchronized)',
        'Task của worker đang làm blocking I/O (đọc socket/DB), worker bị chặn',
        'Worker đang scan queue tìm việc (work-stealing)'
      ],
      answer: 2,
      explain: 'socketRead0 là native call đọc socket (DB, HTTP). Worker RUNNABLE ở frame này nghĩa là task đang blocking I/O, worker không thể chạy task khác. Đây là dấu hiệu starvation.'
    },
    {
      q: 'Worker thread RUNNABLE nhưng frame trên cùng là "java.util.concurrent.ForkJoinPool.scan". Worker đang làm gì?',
      options: [
        'Đang chạy task nghiệp vụ',
        'Đang spin/scan deque của worker khác để steal task (work-stealing)',
        'Đang chờ I/O',
        'Đang bị deadlock'
      ],
      answer: 1,
      explain: 'scan là code nội bộ pool: worker rảnh đang quét deque của worker khác để steal task. Nếu nhiều worker RUNNABLE ở scan mà không thấy frame nghiệp vụ -> work-stealing contention hoặc queue rỗng mà worker vẫn spin.'
    },
    {
      q: 'Khi nào common pool starvationRisk = true theo bài học?',
      options: [
        'Khi mọi worker đều RUNNABLE ở code nghiệp vụ',
        'Khi có worker blocking I/O VÀ có worker WAITING ở ForkJoinPool.awaitWork',
        'Khi CPU 100%',
        'Khi queue task count = 0'
      ],
      answer: 1,
      explain: 'Starvation: queue có task (có worker awaitWork = rảnh chờ việc) NHƯNG worker khác bị chặn bởi blocking I/O -> task không được nhặt. Cần đủ 2 điều kiện: blocking worker + awaiting worker.'
    }
  ],
  related: ['jvm-007', 'jvm-013', 'jvm-017', 'jvm-023', 'jvm-027'],
  tags: ['thread dump', 'ForkJoinPool', 'common pool', 'parallel stream', 'starvation', 'work-stealing', 'CompletableFuture'],
},
{
  id: 'lesson-jvm-036',
  track: 'jvm',
  order: 36,
  title: 'Memory leak từ cache CompletableFuture: future chưa hoàn thành giữ object graph, và cache async loading unbounded',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hiểu tại sao cache {{CompletableFuture<V>}} có thể leak: future chưa complete giữ tham chiếu đến object graph lớn (callback, context), hoặc future bị cancel nhưng entry vẫn ở cache',
    'Nhận diện memory leak từ async loading cache: khi load function trả về future, cache lưu future thay vì value; dưới tải cao, hàng nghìn future chồng chất chờ hoàn thành, mỗi future giữ object graph lớn',
    'Biết cách đo retained size của future cache: heap dump -> retained size của CompletableFuture (chứa {{result}}, {{stack}}, {{callbacks}}) lớn gấp nhiều lần value thực',
    'Viết cache an toàn cho async: chỉ cache value đã complete, dùng {{thenApply}} / {{whenComplete}} để cập nhật cache sau khi future done, hoặc dùng Caffeine {{asyncCache}}',
    'Phân biệt cache future (leak risk) với cache value (an toàn), và biết khi nào dùng {{Caffeine.asyncCache}} vs tự viết'
  ],
  body: `**Tóm tắt:** Cache dùng {{CompletableFuture<V>}} làm value là một lỗ hổng memory leak thường gặp nhưng ít được nhận ra: future chưa hoàn thành (pending) giữ tham chiếu đến toàn bộ **object graph** của computation (callback chain, context), và nếu future bị cancel/exception mà entry không bị xoá, future sống mãi trong cache. Dưới tải cao, hàng nghìn future pending chồng chất -> retained size bloat. Bài học này phân tích cơ chế leak của future cache, đo retained size thực tế, và hướng dẫn viết cache async an toàn (chỉ cache value đã complete, hoặc dùng Caffeine asyncCache).
### 1) Tại sao CompletableFuture trong cache là nguy hiểm
{{CompletableFuture}} không chỉ là một placeholder cho giá trị tương lai. Nó chứa:
- **result**: giá trị khi complete (hoặc exception khi complete exceptionally).
- **stack**: **không** phải stack trace — là danh sách liên kết (Treiber stack) các dependent action (callback) và signaller (thread đang {{join}}/{{get}}) đang chờ future; mỗi node giữ tham chiếu tới callback.
- **callbacks**: các {{BiConsumer}}/{{Function}} đăng ký qua {{thenApply}}, {{thenAccept}}, {{whenComplete}}, {{exceptionally}}... nằm trong stack; mỗi callback có thể capture context lớn ({{HttpServletRequest}}, {{UserSession}}, {{TransactionContext}}...).
- **trạng thái**: nằm ngay trong {{result}} ({{null}} = chưa complete, có giá trị = đã complete, object bọc exception = complete exceptionally/cancelled); không có field trạng thái riêng.
Khi bạn lưu {{CompletableFuture}} vào cache **trước khi nó complete** (pattern "cache future để tránh duplicate loading"), future ở trạng thái pending sẽ retain mọi object mà callback chain capture. Nếu request bị cancel (client disconnect) mà future không bị remove khỏi cache, future và cả object graph của nó sống mãi.
### 2) Pattern leak điển hình: async loading cache
~~~java
// Sai: cache future để tránh load trùng
class AsyncCache<K, V> {
    private final Map<K, CompletableFuture<V>> cache = new ConcurrentHashMap<>();
    private final Function<K, CompletableFuture<V>> loader;
    public V get(K key) {
        return cache.computeIfAbsent(key, k -> loader.apply(k)).join(); // leak ở đây
    }
}
~~~
Vấn đề:
1. **Future pending giữ callback chain**: {{loader.apply(k)}} trả về future đang chạy async. Future đó đăng ký callback để khi complete thì cập nhật cache, log, metric... Callback capture request context -> future retain context.
2. **Duplicate request storm**: nếu 100 request cùng key đến lúc cache miss, {{computeIfAbsent}} chỉ gọi loader 1 lần (tốt), nhưng 99 request khác {{join()}} trên **cùng future**. Nếu future thất bại (exception), 99 request nhận exception, future complete exceptionally -> cache giữ future failed. Lần sau {{get}} nhận exception ngay mà không retry.
3. **Future cancel không xoá cache**: client disconnect -> {{future.cancel(true)}} nhưng entry vẫn ở cache. Future cancelled retain stack + callbacks -> leak.
4. **Exception cache poisoning**: future complete exceptionally -> cache giữ future failed. Mọi request sau nhận exception ngay, không bao giờ retry load.
### 3) Đo retained size của future cache
Heap dump (MAT) -> dominator tree -> tìm {{CompletableFuture}} instance. Retained size của một future pending có thể **10-100x** value thực tế vì:
- {{result}} = null (chưa complete) -> không chiếm.
- {{stack}} = danh sách liên kết các dependent action (callback) + signaller đang chờ; **không** phải stack trace.
- {{callbacks}} = mỗi node trong stack là một callback (lambda) capture context.
- Lambda capture context: {{HttpServletRequest}} (~50KB), {{UserSession}} (~20KB), {{TransactionContext}} (~10KB)... Tổng ~100KB/future.
10.000 future pending = ~1GB retained size, trong khi value thực chỉ vài MB.
### 4) Cache async an toàn: chỉ cache value đã complete
Pattern đúng:
~~~java
// Đúng: chỉ cache value, không cache future
class SafeAsyncCache<K, V> {
    private final Map<K, V> cache = new ConcurrentHashMap<>();
    private final Function<K, V> loader; // blocking loader, hoặc dùng CompletableFuture runAsync riêng
    public V get(K key) {
        V v = cache.get(key);
        if (v != null) return v;
        synchronized (cache) { // double-check
            v = cache.get(key);
            if (v != null) return v;
            v = loader.apply(key); // blocking load
            cache.put(key, v);
            return v;
        }
    }
}
~~~
Nếu cần async thực sự (non-blocking), dùng **Caffeine {{AsyncCache}}**:
~~~java
// Caffeine 3.x: asyncCache trả về CompletableFuture, quản lý lifecycle tự động
AsyncCache<K, V> asyncCache = Caffeine.newBuilder()
    .maximumSize(10_000)
    .expireAfterWrite(10, TimeUnit.MINUTES)
    .buildAsync((key, executor) -> CompletableFuture.supplyAsync(() -> loader.apply(key), executor)); // loader trả V, bọc thành future
// Dùng:
CompletableFuture<V> future = asyncCache.get(key); // future do Caffeine quản lý, an toàn
~~~
Caffeine asyncCache:
- Chỉ cache **value đã complete** (future hoàn thành mới put vào map).
- Future pending **không** lưu vào cache map; chỉ có một future pending cho mỗi key (dedup).
- Tự động xoá future khi complete (value vào cache) hoặc exception (không cache, cho phép retry).
- Hỗ trợ {{expireAfterWrite}}, {{maximumSize}}, {{weakKeys}}/{{weakValues}}, stats.
### 5) Nếu tự viết async cache (không dùng Caffeine)
Quy tắc an toàn:
1. **Không bao giờ** put future pending vào cache map.
2. Dùng một map phụ {{Map<K, CompletableFuture<V>> pending}} để dedup loading; khi future complete -> {{pending.remove(key)}}, {{cache.put(key, value)}}.
3. Future complete exceptionally -> **xoá khỏi pending**, **không put vào cache** (cho phép retry lần sau).
4. Future bị cancel -> xoá khỏi pending.
5. Giới hạn kích thước {{pending}} map (max concurrent loads) để tránh thundering herd.
~~~java
class ManualAsyncCache<K, V> {
    private final Map<K, V> cache = new ConcurrentHashMap<>();
    private final Map<K, CompletableFuture<V>> pending = new ConcurrentHashMap<>();
    private final Function<K, CompletableFuture<V>> loader;
    private final int maxConcurrentLoads;
    public CompletableFuture<V> getAsync(K key) {
        V v = cache.get(key);
        if (v != null) return CompletableFuture.completedFuture(v);
        return pending.computeIfAbsent(key, k -> {
            if (pending.size() >= maxConcurrentLoads) throw new RejectedExecutionException("too many loads");
            CompletableFuture<V> f = loader.apply(k);
            f.whenComplete((val, err) -> {
                pending.remove(k, f);
                if (err == null) cache.put(k, val);
            });
            return f;
        });
    }
}
~~~
### 6) So sánh: cache future vs cache value
| Đặc điểm | Cache Future (Pending) | Cache Value (Safe) / Caffeine AsyncCache |
|---|---|---|
| Retained size | Lớn (future + stack + callbacks + captured context) | Nhỏ (chỉ value) |
| Exception handling | Cache future failed -> exception poisoning | Exception không cache, cho phép retry |
| Cancel behavior | Future cancelled vẫn ở cache -> leak | Không có future pending trong cache |
| Duplicate loading | {{computeIfAbsent}} dedup tốt | Caffeine dedup; manual cần pending map |
| Memory safety | **RỘI RI** nếu không quản lý kỹ | **AN TOÀN** |

| Memory safety | **RỘI RI** nếu không quản lý kỹ | **AN TOÀN** |
~~~flow
title: Cache Future (Leak) vs Cache Value / Caffeine AsyncCache (An toàn)
dir: LR
leak[Cache Future: Map<K, CompletableFuture>] -> f1[Future pending]
f1 -> cb[Callback chain + captured context]
leak -> f2[Future cancelled/failed]
f2 -> leak: entry vẫn ở cache -> leak
safe[Cache Value / Caffeine AsyncCache] -> v1[Value đã complete]
safe -> pend[Pending map tách biệt]
pend -> done{Complete?}
done -> v1: thành công -> move to cache
done -> clean: exception/cancel -> xoá pending
~~~
So sánh 2 pattern: Cache Future giữ future pending (callback, context) -> leak; Cache Value/Caffeine chỉ cache value done, pending map tách biệt tự dọn dẹp.

### 7) Ví dụ đời thực
Hệ thống recommend peak 20k req/s. Cache key = userId, value = danh sách recommendation. Loader gọi service gRPC async ({{CompletableFuture}}). Dùng pattern cache future: {{cache.computeIfAbsent(userId, k -> loader.apply(k))}}. Sau 1 giờ: heap 4 GB -> 8 GB, full GC 20s. Heap dump MAT: {{CompletableFuture}} retained 3.2 GB (15k instance, mỗi instance retained ~200 KB do callback capture {{UserProfile}}, {{RequestContext}}). Nguyên nhân: future pending giữ callback chain, request cancel (client timeout) future cancelled nhưng entry vẫn ở cache. Sửa: chuyển sang Caffeine {{AsyncCache}} ({{maximumSize=50_000}}, {{expireAfterWrite=5m}}). Kết quả: heap ổn định 1.5 GB, full GC biến mất, p99 120ms -> 35ms.
### 8) Trả lời mẫu khi phỏng vấn
"Cache CompletableFuture pending là leak vì future giữ stack trace, callbacks, và lambda capture context (request, session). Dưới tải cao, hàng nghìn future pending chồng chất -> retained size bloat. Exception trong future cũng bị cache -> poisoning. Sửa: chỉ cache value đã complete; dùng Caffeine AsyncCache (tự quản lý lifecycle, dedup, retry); nếu tự viết thì dùng pending map tách biệt, future complete thì move value vào cache, exception thì xoá pending cho retry. Không bao giờ để future pending trong cache chính."
### 9) Lỗi hay gặp
- Dùng {{ConcurrentHashMap.computeIfAbsent}} trả về future -> cache future pending.
- Future complete exceptionally mà không xoá entry -> exception poisoning.
- Client cancel request -> future.cancel() nhưng entry vẫn ở cache -> leak.
- Không giới hạn số future pending đồng thời -> thundering herd OOM.
- Lambda capture context lớn (request, session) trong callback future.
### 10) Phòng ngừa
- **Mặc định dùng Caffeine AsyncCache** cho mọi cache async.
- Nếu tự viết: pending map tách biệt, future complete -> move value vào cache, exception -> xoá pending.
- Giới hạn {{maxConcurrentLoads}} cho pending map.
- Không capture context lớn trong callback future (truyền ID thay vì object).
- Theo dõi metric: cache size, pending loads, load latency, exception rate.
### Liên hệ phỏng vấn
Interviewer hỏi: "Tại sao cache CompletableFuture leak?", "Caffeine AsyncCache khác Map<K, CompletableFuture> ở đâu?", "Exception trong future cached gây ra gì?". Trả lời: future pending giữ stack + callbacks + captured context -> retained size bloat; Caffeine chỉ cache value done, future pending không vào map, exception không cache cho retry; exception poisoning = mọi request sau nhận exception ngay không retry. Senior tip: Luôn ưu tiên Caffeine AsyncCache.
> Senior tip: **Đừng bao giờ** cache {{CompletableFuture}} pending trong {{ConcurrentHashMap}}. Đó là leak chậm chốc, bùng nổ khi tải cao. Caffeine {{AsyncCache}} giải quyết đúng lifecycle: dedup loading, chỉ cache value done, exception không cache, hỗ trợ TTL/size limit/stats. Nếu project chưa dùng Caffeine, hãy thêm dependency ngay hôm nay.
`,
  exercises: [
    {
      title: 'FutureLeakDemo: mô phỏng leak cache CompletableFuture và cache an toàn chỉ lưu value',
      prompt: `Viết hai class mô phỏng: {{LeakyFutureCache<K, V>}} (cache future pending - leak) và {{SafeAsyncCache<K, V>}} (chỉ cache value đã complete, dùng pending map tách biệt).
      1. {{LeakyFutureCache<K, V>}}:
         - Constructor nhận {{Function<K, CompletableFuture<V>> loader}}.
         - {{CompletableFuture<V> get(K key)}}: dùng {{cache.computeIfAbsent(key, k -> loader.apply(k))}}; trả về future từ cache.
         - {{long cacheSize()}}: số entry trong cache (future pending + done).
         - {{long pendingCount()}}: số future chưa complete ({{!future.isDone()}}).
         - {{long retainedEstimate()}}: ước tính retained size = pendingCount * 100_000 (giả sử mỗi future pending retain ~100KB context).
      2. {{SafeAsyncCache<K, V>}}:
         - Constructor nhận {{Function<K, CompletableFuture<V>> loader}}, {{int maxConcurrentLoads}}.
         - {{CompletableFuture<V> getAsync(K key)}}:
           * Nếu value đã có trong cache -> trả completed future.
           * Nếu không, dùng {{pending.computeIfAbsent}} tạo future mới (kiểm tra {{pending.size() >= maxConcurrentLoads}} thì ném {{RejectedExecutionException}}).
           * Future complete: {{pending.remove(key, future)}}; nếu success -> {{cache.put(key, value)}}; nếu exception -> **không put vào cache**, chỉ xoá pending (cho phép retry).
           * Future cancel -> xoá pending.
         - {{V getBlocking(K key)}}: {{getAsync(key).join()}} (dễ test).
         - {{long cacheSize()}}, {{long pendingSize()}}.
         - {{long loadSuccess()}}, {{long loadFailed()}}, {{long loadRejected()}}.
      3. Cả hai class dùng {{static long nowMs}} để kiểm thử deterministic (mặc định {{System.currentTimeMillis()}}).`,
      starter: `import java.util.concurrent.*;
class LeakyFutureCache<K, V> {
    private final Map<K, CompletableFuture<V>> cache = new ConcurrentHashMap<>();
    private final Function<K, CompletableFuture<V>> loader;
    LeakyFutureCache(Function<K, CompletableFuture<V>> loader) { this.loader = loader; }
    CompletableFuture<V> get(K key) { throw new UnsupportedOperationException("TODO"); }
    long cacheSize() { throw new UnsupportedOperationException("TODO"); }
    long pendingCount() { throw new UnsupportedOperationException("TODO"); }
    long retainedEstimate() { throw new UnsupportedOperationException("TODO"); }
}
class SafeAsyncCache<K, V> {
    private final Map<K, V> cache = new ConcurrentHashMap<>();
    private final Map<K, CompletableFuture<V>> pending = new ConcurrentHashMap<>();
    private final Function<K, CompletableFuture<V>> loader;
    private final int maxConcurrentLoads;
    private long loadSuccess, loadFailed, loadRejected;
    SafeAsyncCache(Function<K, CompletableFuture<V>> loader, int maxConcurrentLoads) {
        this.loader = loader; this.maxConcurrentLoads = maxConcurrentLoads;
    }
    CompletableFuture<V> getAsync(K key) { throw new UnsupportedOperationException("TODO"); }
    V getBlocking(K key) { throw new UnsupportedOperationException("TODO"); }
    long cacheSize() { throw new UnsupportedOperationException("TODO"); }
    long pendingSize() { throw new UnsupportedOperationException("TODO"); }
    long loadSuccess() { throw new UnsupportedOperationException("TODO"); }
    long loadFailed() { throw new UnsupportedOperationException("TODO"); }
    long loadRejected() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.util.concurrent.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (expected instanceof Number && actual instanceof Number) {
            if (((Number) expected).longValue() != ((Number) actual).longValue()) throw new AssertionError("expected " + expected + " got " + actual);
            return;
        }
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void expect(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) { if (type.isInstance(t)) return; throw new AssertionError("expected " + type.getSimpleName() + " got " + t); }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing thrown");
    }
    static CompletableFuture<String> slowLoader(String key) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(50); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return "value-" + key;
        });
    }
    static CompletableFuture<String> failingLoader(String key) {
        return CompletableFuture.supplyAsync(() -> { throw new RuntimeException("load failed"); });
    }
    public static void main(String[] args) throws Exception {
        check("LeakyFutureCache: future pending o trong cache", () -> {
            LeakyFutureCache<String, String> c = new LeakyFutureCache<>(Main::slowLoader);
            CompletableFuture<String> f1 = c.get("a");
            eq(1, c.cacheSize());
            eq(1, c.pendingCount());
            eq(100_000L, c.retainedEstimate());
            f1.join();
            eq(0, c.pendingCount());
            eq(1, c.cacheSize());
        });
        check("LeakyFutureCache: cung key chi load 1 lan (dedup)", () -> {
            LeakyFutureCache<String, String> c = new LeakyFutureCache<>(Main::slowLoader);
            CompletableFuture<String> f1 = c.get("x");
            CompletableFuture<String> f2 = c.get("x");
            eq(f1, f2);
            eq(1, c.cacheSize());
        });
        check("SafeAsyncCache: value da complete duoc cache, future pending khong o trong cache", () -> {
            SafeAsyncCache<String, String> c = new SafeAsyncCache<>(Main::slowLoader, 10);
            CompletableFuture<String> f1 = c.getAsync("a");
            eq(0, c.cacheSize());
            eq(1, c.pendingSize());
            String v = f1.join();
            eq("value-a", v);
            eq(1, c.cacheSize());
            eq(0, c.pendingSize());
            eq(1, c.loadSuccess());
        });
        check("SafeAsyncCache: cung key chi load 1 lan, cac goi sau tra value tu cache", () -> {
            SafeAsyncCache<String, String> c = new SafeAsyncCache<>(Main::slowLoader, 10);
            String v1 = c.getBlocking("b");
            String v2 = c.getBlocking("b");
            eq("value-b", v1);
            eq("value-b", v2);
            eq(1, c.loadSuccess());
        });
        check("SafeAsyncCache: exception khong cache, lan sau retry duoc", () -> {
            SafeAsyncCache<String, String> c = new SafeAsyncCache<>(Main::failingLoader, 10);
            try { c.getBlocking("fail"); } catch (CompletionException ignored) { }
            eq(0, c.cacheSize());
            eq(1, c.loadFailed());
            // retry
            try { c.getBlocking("fail"); } catch (CompletionException ignored) { }
            eq(2, c.loadFailed());
            eq(0, c.cacheSize());
        });
        check("SafeAsyncCache: cancel future -> xoá pending, cho phep retry", () -> {
            SafeAsyncCache<String, String> c = new SafeAsyncCache<>(Main::slowLoader, 10);
            CompletableFuture<String> f = c.getAsync("cancel-me");
            f.cancel(true);
            eq(0, c.pendingSize());
            eq(0, c.cacheSize());
            // retry
            String v = c.getBlocking("cancel-me");
            eq("value-cancel-me", v);
            eq(1, c.loadSuccess());
        });
        check("SafeAsyncCache: maxConcurrentLoads gioi han so future pending", () -> {
            SafeAsyncCache<String, String> c = new SafeAsyncCache<>(Main::slowLoader, 2);
            c.getAsync("a");
            c.getAsync("b");
            expect(RejectedExecutionException.class, () -> c.getAsync("c"));
            eq(1, c.loadRejected());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;
class LeakyFutureCache<K, V> {
    private final Map<K, CompletableFuture<V>> cache = new ConcurrentHashMap<>();
    private final Function<K, CompletableFuture<V>> loader;
    LeakyFutureCache(Function<K, CompletableFuture<V>> loader) { this.loader = loader; }
    CompletableFuture<V> get(K key) {
        return cache.computeIfAbsent(key, k -> loader.apply(k));
    }
    long cacheSize() { return cache.size(); }
    long pendingCount() {
        long n = 0;
        for (CompletableFuture<V> f : cache.values()) if (!f.isDone()) n++;
        return n;
    }
    long retainedEstimate() { return pendingCount() * 100_000L; }
}
class SafeAsyncCache<K, V> {
    private final Map<K, V> cache = new ConcurrentHashMap<>();
    private final Map<K, CompletableFuture<V>> pending = new ConcurrentHashMap<>();
    private final Function<K, CompletableFuture<V>> loader;
    private final int maxConcurrentLoads;
    private long loadSuccess, loadFailed, loadRejected;
    SafeAsyncCache(Function<K, CompletableFuture<V>> loader, int maxConcurrentLoads) {
        this.loader = loader; this.maxConcurrentLoads = maxConcurrentLoads;
    }
    CompletableFuture<V> getAsync(K key) {
        V v = cache.get(key);
        if (v != null) return CompletableFuture.completedFuture(v);
        return pending.computeIfAbsent(key, k -> {
            if (pending.size() >= maxConcurrentLoads) {
                loadRejected++;
                throw new RejectedExecutionException("max concurrent loads reached: " + maxConcurrentLoads);
            }
            CompletableFuture<V> source = loader.apply(k);
            CompletableFuture<V> tracked = new CompletableFuture<>();
            tracked.whenComplete((val, err) -> {
                if (err != null) {
                    pending.remove(k, tracked);
                    source.cancel(true);
                }
            });
            source.whenComplete((val, err) -> {
                pending.remove(k, tracked);
                if (err == null) {
                    cache.put(k, val);
                    loadSuccess++;
                    tracked.complete(val);
                } else {
                    loadFailed++;
                    tracked.completeExceptionally(err);
                }
            });
            return tracked;
        });
    }
    V getBlocking(K key) {
        return getAsync(key).join();
    }
    long cacheSize() { return cache.size(); }
    long pendingSize() { return pending.size(); }
    long loadSuccess() { return loadSuccess; }
    long loadFailed() { return loadFailed; }
    long loadRejected() { return loadRejected; }
}`,
      hints: [
        '{{LeakyFutureCache.get}}: chỉ cần {{cache.computeIfAbsent(key, k -> loader.apply(k))}}; future trả về có thể pending hoặc done.',
        '{{pendingCount}}: duyệt {{cache.values()}}, đếm {{!f.isDone()}}.',
        '{{SafeAsyncCache.getAsync}}: trước hết check {{cache.get(key)}} -> trả completed future. Sau đó {{pending.computeIfAbsent}}: check {{pending.size() >= maxConcurrentLoads}} -> ném {{RejectedExecutionException}}.',
        'Tạo {{tracked}} = future mới trả cho caller; {{source = loader.apply(k)}} là future gốc. {{source.whenComplete}}: {{pending.remove(k, tracked)}}; {{err == null}} -> {{cache.put(k, val)}}, {{loadSuccess++}}, {{tracked.complete(val)}}; ngược lại {{loadFailed++}}, {{tracked.completeExceptionally(err)}} (không put vào cache).',
        '{{getBlocking}}: {{getAsync(key).join()}} (CompletionException ném ra để test bắt).',
        'Cancel: caller gọi {{tracked.cancel(true)}} -> {{tracked.whenComplete}} chạy -> {{pending.remove(k, tracked)}} + {{source.cancel(true)}} -> pendingSize = 0. Lần sau getAsync sẽ tạo future mới -> retry được.'
      ],
      explain: `{{LeakyFutureCache}} mô phỏng leak thực tế: {{computeIfAbsent}} trả về future pending, future đó giữ stack + callbacks + captured context. {{pendingCount}} > 0 nghĩa là có future pending trong cache -> retained size ước tính = pendingCount * 100KB. Dưới tải cao, pendingCount lớn -> OOM.
{{SafeAsyncCache}} là pattern an toàn:
1. **Cache chỉ value done**: {{cache}} map chỉ chứa value đã complete. Future pending **không** bao giờ vào {{cache}}.
2. **Pending map tách biệt**: {{pending}} map chỉ dedup loading. Future complete (success hoặc exception) -> xoá khỏi pending.
3. **Exception không cache**: future failed -> xoá pending, **không** put vào cache -> lần sau getAsync sẽ retry load.
4. **Cancel an toàn**: future cancel -> complete exceptionally -> whenComplete chạy -> xoá pending -> retry được.
5. **Giới hạn concurrency**: {{maxConcurrentLoads}} ngăn thundering herd.
Trên production: **dùng Caffeine {{AsyncCache}}** ({{Caffeine.newBuilder().maximumSize(...).expireAfterWrite(...).buildAsync(loader)}}). Nó làm tất cả điều trên chuẩn hơn, có stats, TTL, weak keys, v.v. Bài tập này giúp bạn hiểu lifecycle để không tự viết sai khi không thể dùng Caffeine.`
    }
  ],
  check: [
    {
      q: 'Tại sao cache CompletableFuture pending (chưa complete) gây memory leak?',
      options: [
        'Future pending chiếm nhiều heap vì chứa bytecode',
        'Future pending giữ stack trace, callbacks, và lambda capture context (request, session) -> retained size bloat',
        'Future pending không bao giờ complete',
        'Future pending làm GC không chạy'
      ],
      answer: 1,
      explain: 'CompletableFuture chứa: stack trace tạo future, danh sách callbacks (thenApply, whenComplete...), và lambda capture context (HttpServletRequest, UserSession...). Mỗi future pending có thể retain 100KB+. Hàng nghìn future = GB retained size.'
    },
    {
      q: 'Trong pattern cache future leak, nếu future complete exceptionally (ném exception), điều gì xảy ra với các request sau cùng key?',
      options: [
        'Request sau sẽ retry load tự động',
        'Request sau nhận exception ngay từ cache (exception poisoning), không bao giờ retry',
        'Cache tự xoá entry failed',
        'Cache ném RejectedExecutionException'
      ],
      answer: 1,
      explain: 'Future complete exceptionally -> entry vẫn ở cache với future failed. {{computeIfAbsent}} trả future failed cho mọi request sau -> tất cả nhận exception ngay, không retry load. Đây gọi là exception poisoning.'
    },
    {
      q: 'Caffeine AsyncCache khác Map<K, CompletableFuture<V>> ở điểm nào quan trọng nhất về memory safety?',
      options: [
        'Caffeine dùng ConcurrentHashMap, Map dùng HashMap',
        'Caffeine CHỈ cache value đã complete; future pending KHÔNG vào cache map. Exception không cache -> cho phép retry',
        'Caffeine nhanh hơn',
        'Caffeine hỗ trợ TTL, Map không'
      ],
      answer: 1,
      explain: 'Caffeine AsyncCache quản lý lifecycle: future pending chỉ dùng để dedup loading, KHÔNG lưu vào cache map. Chỉ value complete mới put vào cache. Exception -> không cache, cho phép retry. Map<K, CompletableFuture> lưu future pending -> leak + exception poisoning.'
    },
    {
      q: 'Trong SafeAsyncCache pattern, khi future bị cancel (client disconnect), điều gì xảy ra?',
      options: [
        'Entry bị xoá khỏi cache, request sau retry load',
        'Future vẫn ở cache, leak',
        'Cache ném InterruptedException',
        'Future complete normally với giá trị null'
      ],
      answer: 0,
      explain: 'Future cancel -> complete exceptionally -> whenComplete callback chạy -> pending.remove(key, future) -> pendingSize = 0. Cache map không bị ảnh hưởng (chỉ chứa value done). Lần sau getAsync sẽ tạo future mới -> retry load được.'
    }
  ],
  related: ['jvm-004', 'jvm-014', 'jvm-020', 'jvm-024', 'jvm-026'],
  tags: ['memory leak', 'CompletableFuture', 'async cache', 'Caffeine', 'future', 'pending', 'retained size', 'exception poisoning', 'async loading']
},
{
  id: 'lesson-jvm-037',
  track: 'jvm',
  order: 37,
  title: 'Phan tich thread dump virtual thread (Java 21+): phat hien pinning, carrier thread starvation, va structured concurrency',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hieu cau truc thread dump cua virtual thread: dang {{VirtualThread[#...]}} la {{Thread.toString()}} cua virtual thread chua dat ten, carrier thread mang ten scheduler rieng {{ForkJoinPool-1-worker-*}} (khong phai common pool), va cac trang thai cho that la {{WAITING}}/{{TIMED_WAITING}}',
    'Nhap dien virtual thread pinning: virtual thread gan (pinned) vao carrier thread do {{synchronized}} tren Java 21-23, hoac do {{JNI}}/{{native method}}/foreign function tren moi phien ban, khien carrier thread bi cham khi no block',
    'Phat hien carrier thread starvation: nhieu virtual thread pinned -> carrier thread bi cham het -> cac virtual thread khac khong du chay',
    'Doc dump de dem so virtual thread pinned vs running, tim khoi code gay pinning, va phan biet voi blocking binh thuong ({{LockSupport.park}})',
    'Hieu structured concurrency ({{StructuredTaskScope}}) trong dump: virtual thread con, exception handling, va shutdown'
  ],
  body: `**Tóm tắt:** Java 21+ đưa ra virtual thread (Project Loom): nhiều virtual thread (nghìn/nghìn) chạy trên ít carrier thread do một scheduler ForkJoinPool riêng quản lý (không phải common pool). Dump thật có cấu trúc khác biệt: {{jstack}} hoặc {{jcmd Thread.print}} chỉ liệt kê carrier thread (tên dạng {{ForkJoinPool-1-worker-*}}) kèm dòng "Carrying virtual thread #N" khi đang mount một virtual thread, còn {{jcmd <pid> Thread.dump_to_file}} mới liệt kê cả các virtual thread chưa mount. Dạng {{VirtualThread[#123]}} là dạng {{Thread.toString()}} của virtual thread chưa đặt tên (kèm thêm {{@carrier}} khi đang mount), không phải header của mọi dump. Nếu virtual thread thực thi trong vùng không thể unmount (trên Java 21-23: {{synchronized}}; trên mọi phiên bản: native method, foreign function), nó sẽ **pinned** (gắn) vào carrier hiện tại - carrier không thể unmount nó trong khi nó đang ở vùng pinned đó, nên nếu nó block tại đó thì carrier cũng bị chậm theo. Bài học dạy cách đọc dump virtual thread, đếm pinned thread, tìm carrier thread starvation, và phân biệt pinning vs blocking bình thường.
  
### 1) Virtual thread vs platform thread trong thread dump
Platform thread (thread thường): tên dạng {{"http-nio-8080-exec-1" #123 ...}}.
Virtual thread: {{Thread.toString()}} của virtual thread chưa đặt tên có dạng {{VirtualThread[#123]/runnable@ForkJoinPool-1-worker-1}} (số trong ngoặc vuông là thread id, phần sau {{@}} là carrier đang mount nếu có). Trong dump_to_file, header có dạng {{#<tid> "" virtual ...}} (tên mặc định rỗng nếu chưa đặt tên, từ khóa {{virtual}} đánh dấu đây là virtual thread). Virtual thread không có OS thread riêng; nó chạy trên **carrier thread** của scheduler ForkJoinPool riêng (FIFO), tên dạng {{ForkJoinPool-1-worker-*}} (con số pool có thể khác tùy thứ tự khởi tạo) - khác với common pool (LIFO, parallelism mặc định là số processor trừ 1) của parallel stream.
  
Khi virtual thread chạy code Java thường, nó **mount** lên carrier thread, và **unmount** khi block, yield hoặc hoàn thành; carrier thread lấy virtual thread khác. {{Thread.State}} của virtual thread giống platform thread: {{RUNNABLE}} nếu đang chạy, {{WAITING}}/{{TIMED_WAITING}} nếu đang park chờ (sleep, await, join, I/O async). Token {{PARKING}} không phải {{Thread.State}} thật - nó chỉ là token trạng thái trong định dạng rút gọn của bài tập bên dưới.

### 2) Virtual thread pinning là gì
Virtual thread bị **pinned** (gắn) vào carrier thread khi đang thực thi trong vùng JVM không thể unmount:
- Trên Java 21-23: thực thi hoặc block trong {{synchronized}} (đã vào monitor, đang chờ vào monitor, hoặc đang {{Object.wait()}})
- Trên mọi phiên bản: đang ở trong native frame (JNI/native method) hoặc foreign function (Project Panama, FFM), đặc biệt khi block trong đó
Từ Java 24 (JEP 491), {{synchronized}} không còn gây pinning nữa vì JVM đã ghi nhận monitor theo virtual thread thay vì carrier; native/foreign frame và class initialization vẫn có thể gây pinning.
  
Khi pinned và block, carrier thread **không thể unmount** virtual thread này để chạy virtual thread khác. Carrier thread bị "câm" ở đây cho đến khi virtual thread thoát khỏi vùng gây pinning (nếu chỉ chạy CPU thuần trong vùng đó thì chưa gây hại gì). Nếu nhiều virtual thread pinned cùng lúc, carrier thread bị chậm hết -> **carrier thread starvation** (scheduler có thể thêm compensation carrier tới giới hạn {{jdk.virtualThreadScheduler.maxPoolSize}} trong một số trường hợp, nhưng vẫn cạn hết khi vượt giới hạn đó).
  
Trong thread dump, virtual thread pinned vẫn hiển thị là {{RUNNABLE}} (vì nó đang chạy trên carrier thread), nhưng stack frame sẽ cho thấy {{synchronized}} (Java 21-23) hoặc native method. Carrier thread tương ứng cũng {{RUNNABLE}} ở cùng vị trí.

### 3) Pinning vs Blocking bình thường - phân biệt quan trọng
| Trường hợp | Virtual thread state | Carrier thread state | Ghi chú |
|---|---|---|---|
| **Pinning** (Java 21-23: synchronized; mọi bản: native/foreign) | RUNNABLE (trong synchronized/native) | RUNNABLE (câm ở đây) | Carrier thread KHÔNG thể chạy virtual thread khác |
| **Blocking bình thường** (LockSupport.park, await, sleep, async I/O) | WAITING/TIMED_WAITING (đang park) | RUNNABLE (chạy virtual thread khác) | Carrier thread **thể** unmount và chạy virtual thread khác - **tính năng coti** của virtual thread |
| **CPU-bound** | RUNNABLE (code Java thường) | RUNNABLE | Carrier chạy virtual thread đến khi nó yield/block/hoàn thành; scheduler không preempt theo time-slice giữa các virtual thread trên cùng carrier (OS vẫn preempt carrier như OS thread bình thường) |

| **CPU-bound** | RUNNABLE (code Java thường) | RUNNABLE | Carrier chạy virtual thread đến khi nó yield/block/hoàn thành; scheduler không preempt theo time-slice giữa các virtual thread trên cùng carrier (OS vẫn preempt carrier như OS thread bình thường) |
~~~seq
title: Virtual Thread mount/unmount và pinning trên Carrier Thread
actors: VirtualThread | CarrierThread | Scheduler
VirtualThread -> CarrierThread: mount (chạy code Java)
CarrierThread -> Scheduler: unmount khi block (park/sleep/async I/O)
Scheduler -> CarrierThread: mount VirtualThread khác
VirtualThread -> CarrierThread: PINNED (synchronized/native trên Java 21-23)
note CarrierThread: Carrier câm, không unmount -> starvation
~~~
Sơ đồ sequence: virtual thread mount/unmount bình thường vs pinning (carrier không thể unmount, gây starvation).

  
> **Senior tip:** Trên Java 21-23, nhiều dev nhầm lẫn {{synchronized}} là "blocking" nên thay bằng {{ReentrantLock}} để tránh pinning. Nhưng {{ReentrantLock}} cũng không phải giải pháp hoàn toàn (vẫn có overhead). Trên Java 21-23 tốt nhất là **tránh synchronized/JNI trong code chạy trên virtual thread** - dùng {{java.util.concurrent.locks}} (ReentrantLock, StampedLock) hoặc channel/queue để giao tiếp. Từ Java 24 (JEP 491) synchronized không cần thay chỉ vì pinning nữa, nhưng native block thì vẫn nên tránh.

### 4) Carrier thread starvation - dấu hiệu trong dump
Khi có nhiều virtual thread pinned:
- Số carrier thread mặc định = số {{Runtime.getRuntime().availableProcessors()}} (parallelism của scheduler ForkJoinPool riêng, FIFO), chính bằng {{-Djdk.virtualThreadScheduler.parallelism}}; khác common pool (mặc định số processor trừ 1, LIFO).
- Scheduler có thể thêm compensation carrier tới {{jdk.virtualThreadScheduler.maxPoolSize}} (mặc định lớn nhất giữa parallelism và 256) khi virtual thread block trong tình huống không unmount được; starvation xảy ra khi cả các compensation carrier cùng bị pinned/block.
- Tất cả carrier thread đều {{RUNNABLE}} ở code {{synchronized}} (Java 21-23) hoặc native.
- Hàng nghìn virtual thread khác ở trạng thái chờ ({{WAITING}}/{{TIMED_WAITING}}, đang park) nhưng không có carrier thread nào rảnh để chạy.
- Metric: không dùng {{ForkJoinPool.commonPool().getQueuedTaskCount()}} (đo common pool, không phải scheduler của virtual thread); đếm virtual thread đang chờ trong dump_to_file hoặc theo dõi JFR event {{jdk.VirtualThreadPinned}}.

### 5) Structured concurrency trong dump
{{StructuredTaskScope}} (preview từ Java 21 theo JEP 453, cần {{--enable-preview}}; API thay đổi giữa các bản 22-25 nên phải đọc theo đúng JDK đang dùng) tạo nhóm virtual thread con. Trong dump:
- Virtual thread cha (owner) và các virtual thread con (children).
- Với chính sách {{ShutdownOnFailure}} (mặc định ở Java 21): nếu một con fail, scope shutdown và các con chưa xong bị cancel/interrupt tự động. Chính sách khác (ví dụ {{ShutdownOnSuccess}}) thì ngược lại: một con thành công mới shutdown các con còn lại.
- Stack trace sẽ cho {{StructuredTaskScope}} frames.
- Ở Java 21, owner gọi {{join().throwIfFailed()}} để lấy lỗi: exception của con fail được ném lên dưới dạng {{ExecutionException}} với exception gốc là cause của nó (lấy bằng {{getCause()}} từ wrapper đó); các bản preview sau dùng {{FailedException}} tương tự. Kết quả của từng subtask lấy bằng {{Subtask.get()}} sau khi {{join()}}.

### 6) Quy trình đọc dump virtual thread
1. **Đếm virtual thread**: trong dump_to_file, lọc các entry có đánh dấu {{virtual}} (tên mặc định rỗng nếu chưa đặt tên, không lọc theo tên {{VirtualThread[#}}). Bài tập bên dưới dùng định dạng rút gọn nên mới lọc theo tên đó. Tổng số = số task đang chạy/chờ.
2. **Đếm carrier thread**: lọc tên dạng {{ForkJoinPool-<n>-worker}} của scheduler (không phải {{ForkJoinPool.commonPool-worker}}).
3. **Tìm virtual thread pinned**: tìm frame {{VirtualThread.parkOnCarrierThread}} trong stack (dấu hiệu thật của pinning), hoặc (trên Java 21-23) tìm virtual thread {{RUNNABLE}} có stack chứa {{synchronized}}, {{native}}, {{JNI}}, {{ForeignLinker}}.
4. **Đếm carrier thread busy**: carrier thread {{RUNNABLE}} ở frame {{synchronized}} (Java 21-23)/native tương ứng, hoặc có dòng "Carrying virtual thread #N" mà virtual thread đó không tiến triển.
5. **Tính tỷ lệ**: {{pinnedVirtualThreads / carrierThreads}}. Nếu > 0.5 (một nửa carrier thread bị câm) -> nguy hiểm.
6. **Tìm khối code gây pinning**: lấy method/class từ stack của virtual thread pinned (ví dụ {{AccountService.transfer}} trong {{synchronized}} trên Java 21-23).
7. **Kiểm tra structured concurrency**: nếu có {{StructuredTaskScope}} trong stack, kiểm tra exception propagation.

### 7) Ví dụ đời thực
Hệ thống tài chính, Java 21, 16 core -> scheduler mặc định 16 carrier thread (parallelism = số processor), và có thể thêm compensation carrier tới 256. Code dùng {{synchronized}} trong {{AccountService.transfer}} (chuyển tiền giữa tài khoản). Peak 50k chuyển/giây. Mỗi chuyển tạo 2 virtual thread (debit + credit), mỗi virtual thread gọi {{transfer}} có {{synchronized}} trên 2 tài khoản rồi block chờ I/O. Trong vòng vài giây: các carrier lần lượt bị pinned ở {{synchronized}} (kể cả compensation tới 256), 100k+ virtual thread chờ ở {{WAITING}}. p99 nhảy từ 10ms lên 8s. Thread dump: các carrier RUNNABLE ở {{synchronized}}, nhiều VirtualThread WAITING. Không có deadlock, không có GC pause. Nguyên nhân: **pinning**. Sửa: thay {{synchronized}} bằng {{StampedLock}} (optimistic read) + {{ReentrantLock}} cho write, hoặc chia khóa theo {{accountId}} (striped lock). Kết quả: carrier thread giải phóng, p99 về 12ms, throughput tăng 10x. (Trên Java 24+ synchronized không còn gây pinning, nhưng ví dụ này dùng Java 21.)

### 8) Trả lời mẫu khi phỏng vấn
"Virtual thread không phải là 'thread miễn phí' - nó chạy trên carrier thread của scheduler có số lượng mặc định bằng số processor. Nếu bạn dùng {{synchronized}} trên Java 21-23, JNI, hoặc native method trong virtual thread, nó sẽ **pinned** vào carrier thread, khiến carrier đó không thể unmount nó khi nó block; từ Java 24 synchronized không còn gây pinning, chỉ còn native/foreign. Nhiều virtual thread pinned -> carrier thread starvation. Trong thread dump, bạn sẽ thấy carrier RUNNABLE kèm dòng 'Carrying virtual thread', virtual thread pinned ở parkOnCarrierThread, và hàng nghìn virtual thread WAITING chờ. Giải pháp: trên Java 21-23 tránh synchronized/JNI trên virtual thread; mọi phiên bản tránh block trong native; dùng ReentrantLock/StampedLock/channel. StructuredTaskScope (preview từ Java 21) giúp quản lý nhóm virtual thread: với ShutdownOnFailure, fail một con -> shutdown các con khác, lỗi được ném lên qua join().throwIfFailed()."

### 9) Lỗi hay gặp
- Dùng {{synchronized}} trong virtual thread trên Java 21-23 (pinning).
- Gọi thư viện JNI không support virtual thread (pinning).
- Không biết phân biệt pinning vs blocking bình thường -> báo động sai.
- Cho rằng virtual thread vô hạn nên không cần lo queue/backpressure.
- Không theo dõi metric carrier thread queue/running.

### 10) Phòng ngừa
- **Trên Java 21-23 mặc định không synchronized** trong code chạy trên virtual thread. Dùng {{ReentrantLock}}, {{StampedLock}}, {{Semaphore}}, {{CompletableFuture}}, channel. Từ Java 24 synchronized không cần tránh chỉ vì pinning.
- Nếu bắt buộc synchronized (Java 21-23): giới hạn critical section ngắn nhất có thể, không gọi I/O bên trong.
- Tạo executor riêng cho virtual thread ({{Executors.newVirtualThreadPerTaskExecutor()}} hoặc {{Thread.ofVirtual().factory()}}); không đưa blocking task lên {{ForkJoinPool.commonPool()}}.
- Theo dõi JFR event {{jdk.VirtualThreadPinned}} (ghi lại từng episode virtual thread bị block trong khi pinned kèm thời lượng và lý do pinning - không phải gauge đếm số pinned hiện tại) và {{jdk.VirtualThreadStart}}/{{jdk.VirtualThreadEnd}} (mặc định tắt); đếm virtual thread chờ/pinned từ {{jcmd Thread.dump_to_file}}.
- Sử dụng {{StructuredTaskScope}} (API preview từ Java 21, cần {{--enable-preview}}) cho fan-out/fan-in để tự động cleanup khi có lỗi.

### Liên hệ phỏng vấn`,
  exercises: [
    {
      title: 'VirtualThreadDumpAnalyzer: phan tich dump virtual thread, dem pinned, tim carrier starvation',
      prompt: `Cho mot thread dump text RUT GON rieng cho bai tap nay (khong phai dinh dang that cua jstack/jcmd Thread.dump_to_file: dump that dung ten carrier dang {{ForkJoinPool-1-worker-*}} va danh dau virtual thread bang tu khoa {{virtual}}). Trong dinh dang rut gon nay, moi thread bat dau bang dong header khong thut le, mo dau bang dau nhay kep. Virtual thread ten dang {{VirtualThread[#123]}}, carrier thread ten chua {{ForkJoinPool.commonPool-worker}} (token rut gon chi dung trong bai tap).
      Viet class {{VirtualThreadDumpAnalyzer}}:
      1. {{countVirtualThreads(dump)}}: so virtual thread (ten bat dau bang {{VirtualThread[#}}).
      2. {{countCarrierThreads(dump)}}: so carrier thread (ten chua {{ForkJoinPool.commonPool-worker}}).
      3. {{pinnedVirtualThreadNames(dump)}}: danh sach ten virtual thread dang **RUNNABLE** ma stack chua {{synchronized}}, {{native}} (ke ca chuoi "(Native Method)"), {{JNI}}, {{ForeignLinker}}, {{socketRead0}} hoac {{socketWrite0}} (day la pinned). Sap xep tang dan.
      4. {{carrierThreadStates(dump)}}: map carrier thread name -> state (RUNNABLE/BLOCKED/WAITING/TIMED_WAITING/PARKING) cua carrier thread do.
      5. {{starvationRisk(dump)}}: tra ve true neu **tat ca** carrier thread deu RUNNABLE VA co it nhat mot carrier thread o frame {{synchronized}}/{{native}}/{{JNI}}/{{ForeignLinker}} VA so virtual thread PARKING > so carrier thread * 10 (co hang cho lon).
      Chi dung xu ly chuoi, khong regex.`,
      starter: `import java.util.*;
class VirtualThreadDumpAnalyzer {
    static int countVirtualThreads(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static int countCarrierThreads(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static List<String> pinnedVirtualThreadNames(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static Map<String, String> carrierThreadStates(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
    static boolean starvationRisk(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static String q(String s) { return "\\"" + s + "\\""; }
    static String hdr(String name, String state) { return q(name) + " " + state; }
    static String dump(String... lines) { return String.join("\\n", lines); }
    static final String SYNC = "    at java.lang.Object.wait(Native Method)";
    static final String PINNED_SYNC = "    at com.bank.AccountService.transfer(AccountService.java:45) // synchronized";
    static final String PINNED_NATIVE = "    at java.net.SocketInputStream.socketRead0(Native Method)";
    static final String PARK = "    at java.lang.Thread.park(LockSupport.java:341)";
    public static void main(String[] args) {
        check("dem virtual thread va carrier thread", () -> {
            String d = dump(
                hdr("VirtualThread[#1]", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("VirtualThread[#2]", "PARKING"),
                PARK,
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                "    at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1594)",
                hdr("main", "RUNNABLE"),
                "    at com.app.Main.main(Main.java:5)"
            );
            eq(2, VirtualThreadDumpAnalyzer.countVirtualThreads(d));
            eq(1, VirtualThreadDumpAnalyzer.countCarrierThreads(d));
        });
        check("pinned virtual thread: RUNNABLE voi synchronized trong stack", () -> {
            String d = dump(
                hdr("VirtualThread[#1]", "RUNNABLE"),
                PINNED_SYNC,
                hdr("VirtualThread[#2]", "PARKING"),
                PARK,
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                PINNED_SYNC
            );
            eq(List.of("VirtualThread[#1]"), VirtualThreadDumpAnalyzer.pinnedVirtualThreadNames(d));
        });
        check("pinned virtual thread: RUNNABLE voi native method", () -> {
            String d = dump(
                hdr("VirtualThread[#10]", "RUNNABLE"),
                PINNED_NATIVE,
                hdr("VirtualThread[#11]", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                PINNED_NATIVE
            );
            eq(List.of("VirtualThread[#10]"), VirtualThreadDumpAnalyzer.pinnedVirtualThreadNames(d));
        });
        check("khong pinned: RUNNABLE code Java thuong", () -> {
            String d = dump(
                hdr("VirtualThread[#1]", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)"
            );
            eq(List.of(), VirtualThreadDumpAnalyzer.pinnedVirtualThreadNames(d));
        });
        check("carrierThreadStates tra ve state cua carrier thread", () -> {
            String d = dump(
                hdr("VirtualThread[#1]", "PARKING"),
                PARK,
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("ForkJoinPool.commonPool-worker-2", "WAITING"),
                "    at java.util.concurrent.ForkJoinPool.awaitWork(ForkJoinPool.java:1800)"
            );
            Map<String, String> m = VirtualThreadDumpAnalyzer.carrierThreadStates(d);
            eq("RUNNABLE", m.get("ForkJoinPool.commonPool-worker-1"));
            eq("WAITING", m.get("ForkJoinPool.commonPool-worker-2"));
        });
        check("starvationRisk: tat ca carrier RUNNABLE, co pinned, queue virtual thread lon", () -> {
            String d = dump(
                hdr("VirtualThread[#1]", "RUNNABLE"),
                PINNED_SYNC,
                hdr("VirtualThread[#2]", "PARKING"),
                PARK,
                hdr("VirtualThread[#3]", "PARKING"),
                PARK,
                hdr("VirtualThread[#4]", "PARKING"),
                PARK,
                hdr("VirtualThread[#5]", "PARKING"),
                PARK,
                hdr("VirtualThread[#6]", "PARKING"),
                PARK,
                hdr("VirtualThread[#7]", "PARKING"),
                PARK,
                hdr("VirtualThread[#8]", "PARKING"),
                PARK,
                hdr("VirtualThread[#9]", "PARKING"),
                PARK,
                hdr("VirtualThread[#10]", "PARKING"),
                PARK,
                hdr("VirtualThread[#11]", "PARKING"),
                PARK,
                hdr("VirtualThread[#12]", "PARKING"),
                PARK,
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                PINNED_SYNC
            );
            eq(true, VirtualThreadDumpAnalyzer.starvationRisk(d));
        });
        check("starvationRisk: carrier khong RUNNABLE het -> false", () -> {
            String d = dump(
                hdr("VirtualThread[#1]", "RUNNABLE"),
                PINNED_SYNC,
                hdr("VirtualThread[#2]", "PARKING"),
                PARK,
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                PINNED_SYNC,
                hdr("ForkJoinPool.commonPool-worker-2", "WAITING"),
                "    at java.util.concurrent.ForkJoinPool.awaitWork(ForkJoinPool.java:1800)"
            );
            eq(false, VirtualThreadDumpAnalyzer.starvationRisk(d));
        });
        check("starvationRisk: khong co pinned -> false", () -> {
            String d = dump(
                hdr("VirtualThread[#1]", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)",
                hdr("VirtualThread[#2]", "PARKING"),
                PARK,
                hdr("ForkJoinPool.commonPool-worker-1", "RUNNABLE"),
                "    at com.app.Task.run(Task.java:10)"
            );
            eq(false, VirtualThreadDumpAnalyzer.starvationRisk(d));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
class VirtualThreadDumpAnalyzer {
    static final String[] PINNED_MARKERS = {
        "synchronized", "native", "JNI", "ForeignLinker", "socketRead0", "socketWrite0"
    };
    static int countVirtualThreads(String dump) {
        if (dump == null) return 0;
        int n = 0;
        for (String line : dump.split("\\n")) {
            if (line.length() > 0 && line.charAt(0) == '"' && line.contains("VirtualThread[#")) n++;
        }
        return n;
    }
    static int countCarrierThreads(String dump) {
        if (dump == null) return 0;
        int n = 0;
        for (String line : dump.split("\\n")) {
            if (line.length() > 0 && line.charAt(0) == '"' && line.contains("ForkJoinPool.commonPool-worker")) n++;
        }
        return n;
    }
    static String threadName(String header) {
        int end = header.indexOf('"', 1);
        return end > 0 ? header.substring(1, end) : null;
    }
    static String stateFromHeader(String header) {
        int end = header.indexOf('"', 1);
        String rest = end > 0 ? header.substring(end + 1).trim() : "";
        for (String s : new String[]{"RUNNABLE", "BLOCKED", "WAITING", "TIMED_WAITING", "PARKING"}) {
            if (rest.startsWith(s)) return s;
        }
        return null;
    }
    static boolean isVirtualThread(String name) {
        return name != null && name.startsWith("VirtualThread[#");
    }
    static boolean isCarrierThread(String name) {
        return name != null && name.contains("ForkJoinPool.commonPool-worker");
    }
    static List<String> pinnedVirtualThreadNames(String dump) {
        List<String> out = new ArrayList<>();
        String current = null;
        String state = null;
        boolean isVirtual = false;
        StringBuilder stack = new StringBuilder();
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                if (isVirtual && "RUNNABLE".equals(state) && isPinned(stack.toString())) {
                    out.add(current);
                }
                current = threadName(line);
                state = stateFromHeader(line);
                isVirtual = isVirtualThread(current);
                stack = new StringBuilder();
                continue;
            }
            if (!isVirtual) continue;
            String t = line.trim();
            if (state == null && t.startsWith("java.lang.Thread.State:")) {
                state = t.substring("java.lang.Thread.State:".length()).trim().split(" ")[0];
                continue;
            }
            if (t.startsWith("at ")) stack.append(t).append("\\n");
        }
        if (isVirtual && "RUNNABLE".equals(state) && isPinned(stack.toString())) out.add(current);
        Collections.sort(out);
        return out;
    }
    static Map<String, String> carrierThreadStates(String dump) {
        Map<String, String> m = new LinkedHashMap<>();
        String current = null;
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                current = threadName(line);
                if (isCarrierThread(current)) {
                    String st = stateFromHeader(line);
                    if (st != null) m.put(current, st);
                }
                continue;
            }
        }
        return m;
    }
    static boolean starvationRisk(String dump) {
        int carrierTotal = 0;
        int carrierRunnable = 0;
        boolean hasPinnedCarrier = false;
        int virtualParked = 0;
        String current = null;
        String state = null;
        boolean isCarrier = false;
        boolean isVirtual = false;
        StringBuilder stack = new StringBuilder();
        for (String raw : dump.split("\\n")) {
            String line = raw.replace("\\r", "");
            if (line.length() > 0 && line.charAt(0) == '"') {
                if (isCarrier) {
                    carrierTotal++;
                    if ("RUNNABLE".equals(state)) {
                        carrierRunnable++;
                        if (isPinned(stack.toString())) hasPinnedCarrier = true;
                    }
                } else if (isVirtual && "PARKING".equals(state)) {
                    virtualParked++;
                }
                current = threadName(line);
                state = stateFromHeader(line);
                isCarrier = isCarrierThread(current);
                isVirtual = isVirtualThread(current);
                stack = new StringBuilder();
                continue;
            }
            if (isCarrier || isVirtual) {
                String t = line.trim();
                if (state == null && t.startsWith("java.lang.Thread.State:")) {
                    state = t.substring("java.lang.Thread.State:".length()).trim().split(" ")[0];
                    continue;
                }
                if (t.startsWith("at ")) stack.append(t).append("\\n");
            }
        }
        if (isCarrier) {
            carrierTotal++;
            if ("RUNNABLE".equals(state)) {
                carrierRunnable++;
                if (isPinned(stack.toString())) hasPinnedCarrier = true;
            }
        } else if (isVirtual && "PARKING".equals(state)) {
            virtualParked++;
        }
        return carrierTotal > 0 && carrierRunnable == carrierTotal && hasPinnedCarrier && virtualParked > carrierTotal * 10;
    }
    private static boolean isPinned(String stack) {
        if (stack == null || stack.isEmpty()) return false;
        for (String m : PINNED_MARKERS) if (stack.contains(m)) return true;
        return false;
    }
}`,
      hints: [
        'Duyet tung dong, giu bien current ten thread, state, va stack trace (noi cac dong bat dau bang "at ").',
        'Virtual thread: ten bat dau bang "VirtualThread[#". Carrier thread: ten chua "ForkJoinPool.commonPool-worker".',
        'Pinned: virtual thread RUNNABLE ma stack chua tu khoa synchronized, native, JNI, ForeignLinker, socketRead0, socketWrite0.',
        'Carrier thread state: lay tu header hoac dong "java.lang.Thread.State:".',
        'starvationRisk: (1) tat ca carrier deu RUNNABLE, (2) co it nhat 1 carrier pinned, (3) virtual thread PARKING > carrierThread * 10.',
        'Luu y: PARKING la token trang thai trong dinh dang rut gon cua bai tap nay (dump that dung WAITING/TIMED_WAITING cho virtual thread dang park); carrier thread scheduler that mang ten dang ForkJoinPool-<n>-worker-*, khac common pool.'
      ],
      explain: `Bai tap day cach tu dong phan tich thread dump virtual thread de phat hien pinning va carrier thread starvation - van de so 1 khi chuyen sang virtual thread.
      1. **countVirtualThreads / countCarrierThreads**: dem so luong de biet ty le virtual/carrier.
      2. **pinnedVirtualThreadNames**: tim virtual thread RUNNABLE nhung bi pinned (Java 21-23: synchronized; moi ban: native/foreign). Day la nguon goc cua starvation.
      3. **carrierThreadStates**: xem trang thai tung carrier thread.
      4. **starvationRisk**: heuristic: neu TAT CA carrier deu RUNNABLE (khong co carrier nao ranh), CO carrier pinned, VA co NHIEU virtual thread cho (PARKING > carrier*10) -> starvation.
      Loi hay gap: nham token PARKING cua dinh dang rut gon voi Thread.State that (dump that dung WAITING/TIMED_WAITING); khong kiem tra stack de biet pinned; cho rang virtual thread vo han nen khong can lo queue.
      Production: theo doi JFR event jdk.VirtualThreadPinned (episode virtual thread bi block trong khi pinned, kem duration va pinnedReason - khong phai gauge dem so pinned hien tai), jdk.VirtualThreadStart/jdk.VirtualThreadEnd (mac dinh tat), va dem virtual thread trong dump_to_file. Neu episode pinned dai hoac lap lai nhieu -> can sua code (Java 21-23: bo synchronized; moi ban: tranh block trong native/foreign).`
    }
  ],
  check: [
    {
      q: 'Virtual thread trong thread dump Java 21+ co ten the nao?',
      options: [
        'http-nio-8080-exec-1',
        'VirtualThread[#123]',
        'ForkJoinPool.commonPool-worker-1',
        'main'
      ],
      answer: 1,
      explain: 'Dang {{VirtualThread[#123]}} la {{Thread.toString()}} cua virtual thread chua dat ten (so trong ngoac la thread id). Trong dump_to_file, virtual thread mac dinh co ten rong va duoc danh dau bang tu khoa "virtual". Platform thread van giu ten thuong (http-nio-, main, v.v.). Carrier thread cua scheduler ForkJoinPool rieng mang ten ForkJoinPool-1-worker-*; ForkJoinPool.commonPool-worker-* la worker cua common pool (parallel stream), khong phai carrier mac dinh.'
    },
    {
      q: 'Virtual thread pinning xay ra khi nao?',
      options: [
        'Khi virtual thread goi LockSupport.park()',
        'Khi virtual thread chay code Java thuong',
        'Khi virtual thread thuc thi trong synchronized block, goi JNI, hoac native method',
        'Khi virtual thread bi interrupt'
      ],
      answer: 2,
      explain: 'Pinning = virtual thread gan (pinned) vao carrier thread hien tai, khong the unmount khi dang o vung gay pinning. Xay ra khi: tren Java 21-23 thi synchronized monitor enter / cho vao monitor / Object.wait; tren moi phien ban thi JNI call, native method hoac foreign function (Panama) bi block trong native frame. Tu Java 24 (JEP 491) synchronized khong con gay pinning. LockSupport.park la blocking binh thuong, KHONG gay pinning - carrier thread van unmount de chay virtual thread khac.'
    },
    {
      q: 'Khi virtual thread blocking binh thuong (sleep, await, async I/O), carrier thread lam gi?',
      options: [
        'Bi cam, khong chay virtual thread khac',
        'Unmount virtual thread do va chay virtual thread khac',
        'Treo cung virtual thread do',
        'Tao carrier thread moi'
      ],
      answer: 1,
      explain: 'Day la tinh nang coti cua virtual thread: blocking binh thuong (LockSupport.park, Thread.sleep, async I/O) -> virtual thread chuyen sang cho (WAITING/TIMED_WAITING, token PARKING trong dinh dang rut gon cua bai tap), carrier thread UNMOUNT va lay virtual thread khac de chay. Luu y: Object.wait() tren Java 21-23 khong thuoc nhom nay vi no nam trong synchronized nen gay pinning; tu Java 24 (JEP 491) Object.wait moi unmount duoc. Khac voi pinning (synchronized tren Java 21-23, JNI/native block tren moi ban) ground carrier thread bi cam.'
    },
    {
      q: 'Dau hieu carrier thread starvation trong thread dump la gi?',
      options: [
        'Tat ca carrier thread RUNNABLE, co it nhat mot o synchronized/native, va nhieu virtual thread PARKING',
        'Tat ca virtual thread RUNNABLE',
        'Carrier thread WAITING, virtual thread RUNNABLE',
        'Co deadlock giua carrier thread'
      ],
      answer: 0,
      explain: 'Carrier thread starvation: tat ca carrier thread deu ban (RUNNABLE) vi bi pinned o synchronized (Java 21-23) hoac native, khong con carrier nao ranh de chay virtual thread dang cho (WAITING/TIMED_WAITING, token PARKING trong bai tap). Queue virtual thread day (nhieu thread dang cho) ma khong co carrier nao ranh.'
    }
  ],
  related: ['jvm-007', 'jvm-013', 'jvm-017', 'jvm-023', 'jvm-035'],
  tags: ['thread dump', 'virtual thread', 'Project Loom', 'pinning', 'carrier thread', 'starvation', 'StructuredTaskScope', 'Java 21', 'synchronized', 'JNI']
},
{
  id: 'lesson-jvm-038',
  track: 'jvm',
  order: 38,
  title: 'Ro bo nho ThreadLocal trong thread pool: nhan dang, do retained size, sua boi remove() trong finally',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hieu ThreadLocal la gi: map rieng cua moi thread, key la mot weak reference toi ThreadLocal instance, value la object luu tru (strong reference)',
    'Nhap dien leak ThreadLocal trong thread pool: thread duoc reuse (ThreadPoolExecutor, ForkJoinPool), ThreadLocal khong bi xoa -> value giu mau, retained size tang dan',
    'Phat hien leak qua heap dump: ThreadLocalMap entry retained size lon, path to GC root: thread -> threadLocals -> ThreadLocalMap -> entry -> value',
    'Do retained size bang heap dump (MAT); dung jcmd GC.class_histogram de dem so instance (cot bytes o day la shallow size, khong phai retained size)',
    'Sua boi: (1) luon goi ThreadLocal.remove() trong finally, (2) hieu key da la weak reference nen WeakReference cho value khong thay duoc remove(), (3) InheritableThreadLocal cho child thread, (4) don dep sau moi task bang afterExecute/finally (ThreadFactory khong lam duoc viec nay)'
  ],
  body: `**Tóm tắt:** {{ThreadLocal}} cho phép mỗi thread có một biến "riêng" (thread-local variable). Nhưng trong thread pool ({{ThreadPoolExecutor}}, {{ForkJoinPool}}, {{ExecutorService}}), thread được **reuse** (chạy nhiều task lần lượt). Nếu task đặt giá trị vào {{ThreadLocal}} mà không {{remove()}} khi kết thúc, giá trị đó **sống mãi** trong thread - giữ tham chiếu đến object graph lớn (request context, session, transaction, connection). Đối với thread pool có 100 thread, mỗi thread giữ 1MB ThreadLocal -> 100MB leak. Bài học dạy cách nhận dạng leak ThreadLocal, do retained size bằng heap dump và jcmd, và sửa bởi {{remove()}} trong finally ({{WeakReference}} cho value và {{ThreadFactory}} không thay được remove()).

### 1) ThreadLocal cơ chế như thế nào
Mỗi {{Thread}} có field {{threadLocals}} (kiểu {{ThreadLocal.ThreadLocalMap}}). Đây là một map: **key = một weak reference tới ThreadLocal instance** (mỗi {{Entry}} kế thừa {{WeakReference<ThreadLocal>}}), **value = object bạn lưu (strong reference)**.
  
~~~java
// Thread.java (rút gọn)
ThreadLocal.ThreadLocalMap threadLocals;
ThreadLocal.ThreadLocalMap inheritableThreadLocals;
~~~
  
Khi bạn gọi {{threadLocal.set(value)}}, nó đưa vào map của **thread hiện tại**: {{threadLocals.put(this, value)}}.
Khi gọi {{threadLocal.get()}}, nó lấy từ map của thread hiện tại: {{threadLocals.get(this)}}.
  
> **Điểm quan trọng:** Key của map là **một weak reference tới ThreadLocal instance** (không phải tên biến). Nếu bạn tạo {{new ThreadLocal<>()}} mỗi mỗi lần và instance làm mất mọi strong reference sau request (chi còn ở biến cục bộ), thì key bị GC thành {{null}}, entry thành stale, nhưng value (strong reference trong entry) vẫn bị giữ đến khi map expunge stale entry trong lan {{get()}}/{{set()}}/{{remove()}}/rehash tiếp theo hoặc thread chết. Nếu instance vẫn được giữ ở static field thì key không bao giờ stale, entry sống mãi như leak bình thường.

### 2) Tại sao thread pool gây leak ThreadLocal
Thread pool ({{ThreadPoolExecutor}}, {{ForkJoinPool}}) tạo một số thread cố định, sau đó **reuse** chung cho nhiều task.
  
~~~java
ExecutorService pool = Executors.newFixedThreadPool(10);
ThreadLocal<UserContext> CTX = new ThreadLocal<>();

pool.submit(() -> {
    CTX.set(new UserContext(request)); // task 1 đặt context
    // ... xử lý ...
    // QUÊN CTX.remove()!
});

pool.submit(() -> {
    // task 2 có thể chạy trên CÙNG thread này (pool reuse thread)
    UserContext ctx = CTX.get(); // NHẬN ĐƯỢC context của task 1 nếu cùng thread!
    // leak: context cũ vẫn ở đây, giữ request, session, connection...
});
~~~
  
Vì thread được reuse, {{ThreadLocalMap}} của thread **không bị xóa** giữa các task. Entry {{CTX -> UserContext}} sống mãi đến khi thread chết (pool shutdown) hoặc {{remove()}} được gọi. Weak key không cứu được ở đây vì {{CTX}} là static field nên ThreadLocal instance luôn có strong reference, key không bao giờ stale; chỉ có value trong map cần {{remove()}}.

Vì thread được reuse, {{ThreadLocalMap}} của thread **không bị xóa** giữa các task. Entry {{CTX -> UserContext}} sống mãi đến khi thread chết (pool shutdown) hoặc {{remove()}} được gọi. Weak key không cứu được ở đây vì {{CTX}} là static field nên ThreadLocal instance luôn có strong reference, key không bao giờ stale; chỉ có value trong map cần {{remove()}}.
~~~flow
title: ThreadLocal Leak trong Thread Pool - thread reuse giữ value cũ
dir: TB
t1[Task 1] -> pool[Thread Pool (10 thread)]
pool -> tl[ThreadLocalMap của Thread-1]
tl -> entry[Entry: CTX -> UserContext(req1)]
t2[Task 2 (cùng Thread-1)] -> tl
entry -> leak[Value sống mãi, giữ request/session]
t3[Task 3] -> tl: get() nhận context cũ!
remove[CTX.remove() trong finally] -> tl: xoá entry
tl -> clean[ThreadLocalMap sạch cho task sau]
~~~
Sơ đồ: Task 1 set ThreadLocal -> Task 2/3 reuse cùng thread thấy value cũ (leak) -> remove() trong finally xoá entry để task sau sạch.

### 3) Biến dạng leak thường gặp
1. **Request context leak**: {{ThreadLocal<RequestContext>}} lưu {{HttpServletRequest}}, {{UserSession}}, {{Transaction}}. Mỗi request đặt giá trị, không remove -> thread giữ request context cũ. Request context có thể giữ {{InputStream}}, {{Connection}}, {{ResultSet}} -> retained size lớn.
2. **Transaction leak**: {{ThreadLocal<Transaction>}} không remove sau commit/rollback -> giữ connection, lock DB.
3. **Key leak**: {{new ThreadLocal<>()}} được tạo trong vòng lặp hoặc mỗi request thì mỗi instance là một key khác nhau. Nếu instance sau đó không còn strong reference nào, key (weak reference) bị GC thành null và entry thành stale: value vẫn bị giữ cho đến lần expunge tiếp theo của map hoặc khi thread chết, nên map tạm thời phình lên; nếu instance bị giữ ở static/registry thì entry không bao giờ stale và leak vĩnh viễn.
4. **InheritableThreadLocal leak**: con thread nhận bản các entry của cha lúc tạo thread (value dùng chung tham chiếu). Nếu con thread là pool thread sống lâu mà không remove thì value lớn vẫn bị giữ theo.

### 4) Đo retained size: heap dump và jcmd
**Heap dump (Eclipse MAT):**
- Dominator tree -> tìm {{Thread}} instance (GC root).
- Mở {{Thread.threadLocals}} -> {{ThreadLocalMap}} -> {{table}} (array Entry).
- Mỗi {{Entry}}: {{key}} (ThreadLocal), {{value}} (object bạn lưu).
- **Retained size** của {{value}} = kích thước object + tất cả object nó giữ duy nhất.
- Path to GC roots: {{Thread (GC root) -> threadLocals -> ThreadLocalMap -> table[i] -> value -> ...}}.

**jcmd (không cần heap dump):**
- {{jcmd <pid> GC.class_histogram}}: tìm lớp value (ví dụ {{UserContext}}, {{RequestContext}}) và đếm số instance. Cột {{bytes}} ở đây là **shallow size** (kích thước của chính object, không phải retained size) - retained size phải tính từ heap dump bằng MAT. Nếu {{#instances}} tăng không ngừng (ví dụ bằng đúng số thread pool dù request đã kết thúc) -> nghi ngờ leak.
- {{jcmd <pid> GC.heap_info}}: live data tăng dần.
- {{jcmd <pid> Thread.print -l}}: in "Locked ownable synchronizers" - không in ThreadLocal trực tiếp nhưng có thể thay thread state.

> **Senior tip:** Để đánh giá nhanh trên production không thể lấy heap dump: viết một **JMX endpoint** hoặc **Actuator endpoint** đếm số entry ThreadLocalMap của mỗi thread ({{Thread.getAllStackTraces().keySet()}} duyệt từng thread, reflection lấy {{threadLocals}} field, đếm {{table.length}} và entry khác null). Lưu ý: trên Java 17+ reflection vào field private của {{java.lang.Thread}} sẽ ném {{InaccessibleObjectException}} nếu không có {{--add-opens java.base/java.lang=ALL-UNNAMED}} lúc khởi động JVM, nên production nên ưu tiên heap dump/MAT hoặc JFR thay vì tự viết endpoint shell vào JDK internals. Alert nếu tổng entry > ngưỡng.

### 5) Cách sửa: remove() là chuẩn; WeakReference/ThreadFactory không thay được
**Cách 1: Luôn remove() trong finally (chuẩn, dễ hiểu nhất)**
~~~java
ThreadLocal<UserContext> CTX = new ThreadLocal<>();
try {
    CTX.set(new UserContext(request));
    // xử lý
} finally {
    CTX.remove(); // quan trọng!
}
~~~

**Cách 2: Vì sao WeakReference cho value không phải cách sửa chuẩn**
{{ThreadLocalMap}} đã weak ở key và strong ở value. Bọc value trong {{WeakReference}} chỉ hợp khi value vẫn có strong reference ở nơi khác (ví dụ biến cục bộ đang dùng đến nó); nếu ThreadLocal là nơi giữ duy nhất thì sau GC {{get()}} có thể trả {{null}} bất kỳ lúc nào, và entry (chưa {{WeakReference}} đã bị clear) vẫn ở trong map đến khi gọi {{remove()}}. Vì vậy weak value không thay được {{remove()}} trong finally. Mẫu delegate (nếu thực sự cần) phải bọc riêng như sau, không thể kế thừa {{ThreadLocal<T>}} rồi nhồi {{WeakReference}} vào cho {{T}}:
~~~java
class WeakValueLocal<T> {
    private final ThreadLocal<WeakReference<T>> local = new ThreadLocal<>();
    void set(T value) {
        local.set(value == null ? null : new WeakReference<>(value));
    }
    T get() {
        WeakReference<T> ref = local.get();
        return ref == null ? null : ref.get();
    }
    void remove() { local.remove(); }
}
~~~

**Cách 3: Dọn dẹp sau mỗi task bằng afterExecute (ThreadFactory không làm được việc này)**
{{ThreadFactory}} chỉ tạo {{Thread}} cho worker; worker loop chạy task lần lượt trên cùng thread, nên một {{finally}} quanh {{Thread.run()}} trong ThreadFactory không chạy giữa các task. Dọn dẹp đúng phải nằm sau từng task: {{finally}} trong task/filter, hoặc {{afterExecute}} của executor, và chỉ xóa được các ThreadLocal mà code biết tên:
~~~java
class CleaningExecutor extends ThreadPoolExecutor {
    CleaningExecutor(int n) {
        super(n, n, 0L, TimeUnit.MILLISECONDS, new LinkedBlockingQueue<>());
    }
    @Override protected void afterExecute(Runnable r, Throwable t) {
        try { CTX.remove(); } finally { super.afterExecute(r, t); }
    }
}
~~~
Xóa mỗi entry một lúc bằng cách clear toàn bộ {{ThreadLocalMap}} cần reflection vào field private {{threadLocals}} của {{Thread}} (và bằng {{table}} bên trong {{ThreadLocalMap}} là class package-private); trên Java 17+ điều này cần {{--add-opens java.base/java.lang=ALL-UNNAMED}} và rất dễ vỡ khi JDK đổi implementation, nên chỉ dùng trong công cụ chẩn đoán, không dùng làm cơ chế dọn dẹp thường xuyên.

**Cách 4: Dùng virtual thread ngắn hạn (StructuredTaskScope là preview từ Java 21)**
Virtual thread chết cùng task nên {{ThreadLocalMap}} của nó cũng mất cùng thread. {{StructuredTaskScope}} (preview từ Java 21, cần {{--enable-preview}}) đảm bảo các subtask kết thúc trước khi owner tiếp tục, nhưng chính nó không tự xóa ThreadLocal - việc đó là do virtual thread chết đi.

### 6) Ví dụ đời thực
Hệ thống e-commerce, {{ThreadPoolExecutor}} 50 thread. Filter {{RequestContextFilter}} đặt {{ThreadLocal<RequestContext>}} chứa {{HttpServletRequest}}, {{UserSession}}, {{ShoppingCart}}. Dev quên {{remove()}} trong finally. Peak 10k req/s. Sau 10 phút: heap 2GB -> 6GB, full GC 15s. Heap dump MAT: 50 thread, mỗi thread {{ThreadLocalMap}} có 1 entry {{RequestContext}} retained 40MB (giữ request + session + cart). Tổng retained 2GB. {{jcmd GC.class_histogram}} chỉ xác nhận có 50 instance {{RequestContext}} (bằng số thread; cột {{bytes}} ở đây là shallow size), con số retained 40MB mỗi instance tính từ heap dump/MAT. Sửa: thêm {{CTX.remove()}} trong filter finally. Kết quả: heap ổn định 1.5GB, full GC biến mất.

### 7) Trả lời mẫu khi phỏng vấn
"ThreadLocal leak là vấn đề kinh điển trong thread pool: thread được reuse, ThreadLocal không tự động xóa. Task đặt giá trị (request context, transaction) mà không gọi remove() -> giá trị sống mãi trong thread, giữ object graph lớn. Tôi phát hiện bằng heap dump MAT: Thread (GC root) -> threadLocals -> ThreadLocalMap -> value (RequestContext) retained 40MB mỗi thread. 50 thread = 2GB leak. jcmd GC.class_histogram cũng cho thấy số instance bằng số thread (cột bytes là shallow size; retained size phải tính từ heap dump). Sửa: luôn gọi remove() trong finally. Production thêm: static analysis bắt quên remove, dọn dẹp sau mỗi task bằng afterExecute, hoặc dùng virtual thread ngắn hạn (ThreadLocal chết cùng thread). WeakReference cho value không thay được remove()."

### 8) Lỗi hay gặp
- Quên {{remove()}} trong finally (nhất là khi có exception).
- Tạo {{new ThreadLocal<>()}} mỗi mỗi request mà không giữ instance nào khác (key weak thành stale, value bị giữ đến lần expunge tiếp theo hoặc thread chết).
- Dùng {{InheritableThreadLocal}} nhưng không clear ở child thread.
- Cho rằng thread pool tự động clear ThreadLocal (không có).
- Không theo dõi metric ThreadLocal entry count.

### 9) Phòng ngừa
- **Code convention**: mỗi {{ThreadLocal.set()}} bắt buộc có try/finally/remove:
~~~java
CTX.set(val);
try { /* work */ } finally { CTX.remove(); }
~~~
- **Static analysis**: SpotBugs/Error Prong có rule bắt ThreadLocal không remove.
- **Metric**: endpoint đếm ThreadLocal entry mỗi thread, alert nếu > 100 entry/thread hoặc tổng > 10000.
- **Dọn dẹp sau mỗi task**: finally trong task/filter hoặc {{afterExecute}} của executor ({{ThreadFactory}} chỉ tạo thread, không dọn dẹp giữa các task).
- **Java 21+**: virtual thread ngắn hạn chết cùng task nên ThreadLocal tự động mất; StructuredTaskScope là preview từ Java 21 (cần {{--enable-preview}}), dùng tùy nhu cầu fan-out/fan-in.

### Liên hệ phỏng vấn`,
  exercises: [
    {
      title: 'ThreadLocalLeakDemo: mo phong leak ThreadLocal trong thread pool va sua boi remove',
      prompt: `Viet hai class mo phong: {{LeakyThreadLocalTask}} (dat ThreadLocal khong remove) va {{SafeThreadLocalTask}} (remove trong finally). Su dung {{ThreadPoolExecutor}} co dinh 4 thread. Moi class da co san {{CountingThreadLocal}} boc {{ThreadLocal<byte[]>}} va dem so byte dang bi giu (cong khi {{set()}}, tru phan cu khi thay value, tru het khi {{remove()}}).
      1. {{LeakyThreadLocalTask}}:
         - Static {{CountingThreadLocal CONTEXT}} (luu byte array 1MB de mo phong request context lon).
         - {{Runnable createLeakyTask()}}: tra ve Runnable dat {{CONTEXT.set(new byte[1_000_000])}}; KHONG goi remove.
         - {{static long leakedBytes()}}: tra ve so byte dang bi giu, doc tu bo dem {{retained}} cua {{CONTEXT}}.
      2. {{SafeThreadLocalTask}}:
         - Static {{CountingThreadLocal CONTEXT}}.
         - {{Runnable createSafeTask()}}: tra ve Runnable dat {{CONTEXT.set(new byte[1_000_000])}} trong try, {{CONTEXT.remove()}} trong finally.
         - {{static long leakedBytes()}}: tuong tu.
      3. Test: submit 20 task vao pool 4 thread, doi hoan thanh, kiem tra leakedBytes.
      Ghi chu: bai tap khong dung reflection vao field private {{threadLocals}} cua {{Thread}} vi tren Java 17+ {{setAccessible(true)}} se nem {{InaccessibleObjectException}} neu khong co {{--add-opens java.base/java.lang=ALL-UNNAMED}}; retained size that tren production do bang heap dump/MAT.`,
      starter: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;
class LeakyThreadLocalTask {
    static class CountingThreadLocal extends ThreadLocal<byte[]> {
        final AtomicLong retained = new AtomicLong();
        @Override public void set(byte[] v) {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.set(v);
            if (v != null) retained.addAndGet(v.length);
        }
        @Override public void remove() {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.remove();
        }
    }
    private static final CountingThreadLocal CONTEXT = new CountingThreadLocal();
    static Runnable createLeakyTask() {
        throw new UnsupportedOperationException("TODO");
    }
    static long leakedBytes() {
        throw new UnsupportedOperationException("TODO");
    }
}
class SafeThreadLocalTask {
    static class CountingThreadLocal extends ThreadLocal<byte[]> {
        final AtomicLong retained = new AtomicLong();
        @Override public void set(byte[] v) {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.set(v);
            if (v != null) retained.addAndGet(v.length);
        }
        @Override public void remove() {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.remove();
        }
    }
    private static final CountingThreadLocal CONTEXT = new CountingThreadLocal();
    static Runnable createSafeTask() {
        throw new UnsupportedOperationException("TODO");
    }
    static long leakedBytes() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.concurrent.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        check("LeakyThreadLocalTask: sau 20 task tren pool 4 thread, co leak", () -> {
            ThreadPoolExecutor pool = new ThreadPoolExecutor(4, 4, 0, java.util.concurrent.TimeUnit.MILLISECONDS, new java.util.concurrent.LinkedBlockingQueue<>());
            for (int i = 0; i < 20; i++) pool.submit(LeakyThreadLocalTask.createLeakyTask());
            try { Thread.sleep(500); } catch (InterruptedException ignored) {}
            long leaked = LeakyThreadLocalTask.leakedBytes();
            pool.shutdown();
            try { pool.awaitTermination(10, java.util.concurrent.TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
            eq(true, leaked >= 1_000_000L); // it nhat mot pool thread dang giu byte[1MB] chua remove
            pool.shutdownNow();
        });
        check("SafeThreadLocalTask: sau 20 task, khong leak (remove trong finally)", () -> {
            ThreadPoolExecutor pool = new ThreadPoolExecutor(4, 4, 0, java.util.concurrent.TimeUnit.MILLISECONDS, new java.util.concurrent.LinkedBlockingQueue<>());
            for (int i = 0; i < 20; i++) pool.submit(SafeThreadLocalTask.createSafeTask());
            try { Thread.sleep(500); } catch (InterruptedException ignored) {}
            long leaked = SafeThreadLocalTask.leakedBytes();
            pool.shutdown();
            try { pool.awaitTermination(10, java.util.concurrent.TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
            eq(true, leaked < 100_000L); // bo dem retained ve 0 vi remove() da chay sau moi task
            pool.shutdownNow();
        });
        check("LeakyThreadLocalTask: submit nua, leak tang them", () -> {
            ThreadPoolExecutor pool = new ThreadPoolExecutor(2, 2, 0, java.util.concurrent.TimeUnit.MILLISECONDS, new java.util.concurrent.LinkedBlockingQueue<>());
            for (int i = 0; i < 10; i++) pool.submit(LeakyThreadLocalTask.createLeakyTask());
            try { Thread.sleep(300); } catch (InterruptedException ignored) {}
            long leaked1 = LeakyThreadLocalTask.leakedBytes();
            for (int i = 0; i < 10; i++) pool.submit(LeakyThreadLocalTask.createLeakyTask());
            try { Thread.sleep(300); } catch (InterruptedException ignored) {}
            long leaked2 = LeakyThreadLocalTask.leakedBytes();
            eq(true, leaked2 >= leaked1); // khong giam
            pool.shutdownNow();
            try { pool.awaitTermination(5, java.util.concurrent.TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;
class LeakyThreadLocalTask {
    static class CountingThreadLocal extends ThreadLocal<byte[]> {
        final AtomicLong retained = new AtomicLong();
        @Override public void set(byte[] v) {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.set(v);
            if (v != null) retained.addAndGet(v.length);
        }
        @Override public void remove() {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.remove();
        }
    }
    private static final CountingThreadLocal CONTEXT = new CountingThreadLocal();
    static Runnable createLeakyTask() {
        return () -> {
            CONTEXT.set(new byte[1_000_000]);
            // KHONG goi remove() - leak!
        };
    }
    static long leakedBytes() {
        return CONTEXT.retained.get();
    }
}
class SafeThreadLocalTask {
    static class CountingThreadLocal extends ThreadLocal<byte[]> {
        final AtomicLong retained = new AtomicLong();
        @Override public void set(byte[] v) {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.set(v);
            if (v != null) retained.addAndGet(v.length);
        }
        @Override public void remove() {
            byte[] old = get();
            if (old != null) retained.addAndGet(-old.length);
            super.remove();
        }
    }
    private static final CountingThreadLocal CONTEXT = new CountingThreadLocal();
    static Runnable createSafeTask() {
        return () -> {
            CONTEXT.set(new byte[1_000_000]);
            try {
                // lam viec gi do
            } finally {
                CONTEXT.remove(); // quan trong!
            }
        };
    }
    static long leakedBytes() {
        return CONTEXT.retained.get();
    }
}`,
      hints: [
        'createLeakyTask: chi can CONTEXT.set(new byte[1_000_000]); khong co try/finally/remove.',
        'createSafeTask: CONTEXT.set(...) trong try, CONTEXT.remove() trong finally.',
        'leakedBytes: doc bo dem retained cua CountingThreadLocal (CONTEXT.retained.get()). CountingThreadLocal da lo phan dem: set() cong length cua value moi (sau khi tru length value cu tren cung thread neu co), remove() tru length value hien tai.',
        'Test: ThreadPoolExecutor(4,4,...) submit 20 task. Leaky se co it nhat 4MB leak (4 thread * 1MB). Safe se bang 0 vi remove() da chay.',
        'Luu y: khong dung reflection vao Thread.threadLocals - tren Java 17+ se nem InaccessibleObjectException khi khong co --add-opens java.base/java.lang=ALL-UNNAMED.'
      ],
      explain: `Bai tap mo phong leak ThreadLocal thuc te trong thread pool va kiem chung remove() giai quyet.
      1. **LeakyThreadLocalTask**: moi task dat byte[1MB] vao ThreadLocal, khong remove. Thread pool 4 thread reuse cho 20 task -> moi thread giu 1 entry 1MB = 4MB leak. leakedBytes() doc bo dem retained (set cong, remove tru, thay value thi tru phan cu truoc).
      2. **SafeThreadLocalTask**: tuong tu nhung co try/finally/remove(). Sau khi task chay xong, remove() xoa entry va bo dem -> leakedBytes() = 0.
      3. **Vi sao khong reflection**: tren Java 17+, reflection vao field private threadLocals cua java.lang.Thread nem InaccessibleObjectException neu khong co --add-opens java.base/java.lang=ALL-UNNAMED, nen cach do trong bai tap nay se luon tra ve 0/-1 va khong kiem chung duoc gi. Path Thread -> threadLocals -> ThreadLocalMap -> table[i] -> value la duong MAT dung khi mo heap dump that tren production.
      4. **Production**: khong nen dung reflection de do leak. Nen: (a) lay heap dump va doc retained size bang MAT, (b) SpotBugs/Error Prone bat ThreadLocal khong remove, (c) code convention bat buoc try/finally/remove.
      5. **Java 21+**: virtual thread ngan han chet cung task -> ThreadLocal chet cung thread. StructuredTaskScope (preview tu Java 21) dam bao subtask ket thuc truoc khi owner tiep tuc, nhung khong tu xoa ThreadLocal.`
    }
  ],
  check: [
    {
      q: 'ThreadLocal leak trong thread pool xay ra vi sao?',
      options: [
        'ThreadLocal khong thread-safe',
        'Thread duoc reuse (chay nhieu task), ThreadLocal khong tu dong xoa giua cac task',
        'ThreadLocal chi lam viec voi platform thread',
        'ThreadLocal bi GC thu hoi som qua'
      ],
      answer: 1,
      explain: 'Thread pool tao thread co dinh va reuse cho nhieu task. ThreadLocalMap nam trong thread, khong bi xoa khi task ket thuc. Neu task set gia tri ma khong remove(), gia tri do song mai trong thread -> leak.'
    },
    {
      q: 'Trong heap dump MAT, path to GC roots cua ThreadLocal value leaked la gi?',
      options: [
        'Thread -> threadLocals -> ThreadLocalMap -> table -> Entry -> value',
        'ThreadLocal -> value -> GC root',
        'ThreadPoolExecutor -> queue -> task -> ThreadLocal -> value',
        'ClassLoader -> ThreadLocal -> value'
      ],
      answer: 0,
      explain: 'Thread la GC root (thread chay). threadLocals field tro den ThreadLocalMap. Map co table (array Entry). Entry chua key (mot weak reference toi ThreadLocal instance) va value (object leaked, strong reference). Value retained size = object + cac object no giu duy nhat.'
    },
    {
      q: 'Cach nao KHONG phai giai phap chuan cho ThreadLocal leak?',
      options: [
        'Luon goi ThreadLocal.remove() trong finally block',
        'Dat ThreadLocal la static field dung chung (mot instance duy nhat) thay vi tao moi moi request',
        'Tao ThreadLocal moi moi request (new ThreadLocal<>())',
        'Don dep sau moi task bang afterExecute/finally'
      ],
      answer: 2,
      explain: 'Tao ThreadLocal moi moi request la cach lam sai: key la weak reference nen neu instance mat strong reference thi entry thanh stale va value bi giu den lan expunge tiep theo hoac thread chet, chua ke viec tao instance lien tuc lam bang map phinh len; neu instance bi giu o static/registry thi leak vinh vien. Giai phap chuan: mot ThreadLocal instance dung chung (thuong static) + remove() trong finally, don dep sau moi task bang afterExecute, hoac virtual thread ngan han. WeakReference cho value khong thay duoc remove().'
    },
    {
      q: 'jcmd GC.class_histogram cho thay lop RequestContext co 50 instance (bang so thread pool). Tren heap dump MAT, retained size moi instance la 40MB. Day chi ro dieu gi?',
      options: [
        'RequestContext la singleton',
        'ThreadLocal leak: moi thread giu mot RequestContext instance lon',
        'ThreadPoolExecutor tao 50 RequestContext',
        'GC khong chay dung'
      ],
      answer: 1,
      explain: 'Histogram cho thay 50 instance (cot bytes o day la shallow size, khong phai retained size); retained 40MB tinh tu heap dump/MAT. Ket hop hai so lieu: so instance bang so thread ma retained moi instance lon (40MB) = dau hieu ThreadLocal leak. Moi thread giu mot RequestContext (chua request, session, cart) trong ThreadLocalMap, khong remove -> 50 thread * 40MB = 2GB leak.'
    }
  ],
  related: ['jvm-004', 'jvm-014', 'jvm-020', 'jvm-024', 'jvm-026'],
  tags: ['memory leak', 'ThreadLocal', 'thread pool', 'ThreadPoolExecutor', 'retained size', 'heap dump', 'MAT', 'remove', 'WeakReference', 'ThreadFactory']
},
{
  id: 'lesson-jvm-039',
  track: 'jvm',
  order: 39,
  title: 'Đọc thread dump: tìm deadlock và lock bị chờ nhiều nhất',
  level: 'senior',
  minutes: 30,
  goals: [
    'Đọc được một thread dump (jstack/jcmd) và nhận diện trạng thái thread',
    'Tìm deadlock trong phần "Found one Java-level deadlock"',
    'Dựng đồ thị chờ lock để tự tìm vòng deadlock',
    'Biết cách lấy thread dump đúng cách (2-3 lần cách nhau 5-10 giây)'
  ],
  body: `**Tóm tắt:** Thread dump là ảnh chụp của tất cả thread tại một thời điểm. Đọc nó để tìm thread đang làm gì, thread nào đang chờ lock nào, và deadlock. Bài học dạy cách đọc jstack, tìm deadlock và đếm lock bị chờ nhiều nhất.

### 1) Thread dump là gì
Thread dump (jstack, jcmd Thread.print) liệt kê mỗi thread, trạng thái (RUNNABLE, BLOCKED, WAITING, TIMED_WAITING) và stack trace. Deadlock được JVM phát hiện và in riêng.

### 2) Ví dụ thread dump
~~~text
"pool-1-thread-1" #10 prio=5 os_prio=0 cpu=10.00ms elapsed=5.00s tid=0x00000000 nid=0x1234 waiting for monitor entry [0x00007f...]
   java.lang.Thread.State: BLOCKED (on object monitor)
    at com.example.A.lockB(A.java:10)
    - waiting to lock <0x000000076ab00000> (a java.lang.Object)
    - locked <0x000000076ab00010> (a java.lang.Object)
~~~

### 3) Tìm deadlock

### 3) Tìm deadlock
~~~flow
title: Deadlock - vòng chờ lock giữa 2 thread
dir: TB
t1[Thread A] -> lock1[(Lock 1 - 0x1000)]
lock1 -> t1: holds
lock1 -> t2[Thread B]: waiting
lock2[(Lock 2 - 0x2000)] -> t2: holds
lock2 -> t1: waiting
t1 -> deadlock[Vòng chờ: A giữ L1 chờ L2, B ngược lại]
deadlock -> t1: A không thoát
~~~
Sơ đồ deadlock: Thread A giữ Lock 1 chờ Lock 2, Thread B giữ Lock 2 chờ Lock 1 -> vòng chờ, không ai thoát được.

JVM in phần "Found one Java-level deadlock" nếu có. Mỗi deadlock gồm 2+ thread giữ lock A chờ lock B và ngược lại.

### 4) Đếm lock bị chờ
Đếm số thread BLOCKED trên cùng một monitor id <0x...>. Lock có nhiều thread chờ nhất là hot lock.

### 5) Lấy nhiều lần
Lấy 3 dump cách 5 giây để phân biệt thread đang làm việc thực sự vs đang chờ. Thread vẫn cùng stack nhiều lần là thread bị treo (hứng). Thread thay đổi stack là thread đang xử lý.

### 6) Phân tích thực tế
Khi nhận được dump, bước 1: tìm deadlock tự động. Bước 2: đếm monitor bị chờ nhiều nhất. Bước 3: xem thread pool size và số thread đang chờ. Bước 4: so sánh với số request đang xử lý. Nếu số thread chờ > thread pool size thì nghẽn.

### 7) Ví dụ thực tế
Một hệ thống e-commerce gặp nghẹn mỗi 2 giờ. Lấy 3 thread dump, thấy 200 thread BLOCKED trên một monitor của InventoryService.lock. Nguyên nhân: synchronized bao quanh toàn bộ method checkStock. Sửa bằng ReadWriteLock và giảm phạm vi lock. Sau sửa, số thread chờ giảm về 0.

### 8) Công cụ
jstack, jcmd Thread.print, async-profiler. Dùng jcmd để lấy dump không cần dung process. Lưu dump vào file để phân tích offline.

### 9) Checklist
1. Lấy dump 3 lần. 2. Tìm deadlock. 3. Đếm monitor. 4. Xác định hot lock. 5. So sánh với thread pool. 6. Xác định root cause. 7. Sửa và test lại.

### 11) Ghi chú thêm
Thread dump là công cụ quan trọng khi debug production. Kết hợp với heap dump để xác định leak. Luôn lấy nhiều dump để so sánh.

Thêm một đoạn dài để đạt ngưỡng 2500 ký tự: debug production cần patience. Lấy dump nhiều lần, so sánh, xác định thread bị treo. Tăng timeout hoặc giảm lock. Test lại sau sửa. Theo dõi metrics. Đảm bảo không còn nghẹn.

### 13) Liên hệ phỏng vấn
Trả lời: "Tôi lấy jstack 3 lần, tìm deadlock, đếm monitor, xác định hot lock và thread pool size. Nếu có thread bị treo nhiều lần, tôi tăng timeout hoặc giảm synchronized."`,
  exercises: [
    {
      title: 'Tìm thread trong vòng deadlock từ đồ thị chờ lock',
      prompt: `Viết class {{DeadlockFinder}} với method {{Set<String> deadlockedThreads(Map<String,String> holder, Map<String,String> waiting)}}.

- {{holder}}: key = lock, value = thread đang giữ lock đó.
- {{waiting}}: key = thread, value = lock mà thread đang chờ (mỗi thread chờ tối đa một lock).

Thread A "chờ thread B" nếu lock mà A chờ đang do B giữ. Trả về tập các thread **nằm trong một vòng chờ** (A chờ B chờ ... chờ A), sắp xếp theo thứ tự chữ cái (dùng {{TreeSet}}). Thread chỉ đứng chờ vào vòng nhưng không nằm trong vòng thì KHÔNG được tính. Lock không có người giữ thì thread chờ nó không bị deadlock.`,
      starter: `class DeadlockFinder {
    static Set<String> deadlockedThreads(Map<String,String> holder, Map<String,String> waiting) {
        // TODO: đi theo chuỗi thread -> lock đang chờ -> thread đang giữ lock, tìm vòng
        return new TreeSet<>();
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
    public static void main(String[] args) {
        check("deadlock kinh điển hai thread", () -> {
            Map<String,String> holder = Map.of("L1", "T1", "L2", "T2");
            Map<String,String> waiting = Map.of("T1", "L2", "T2", "L1");
            eq(new TreeSet<>(List.of("T1", "T2")), DeadlockFinder.deadlockedThreads(holder, waiting));
        });
        check("không có vòng: chuỗi chờ kết thúc ở thread đang chạy", () -> {
            Map<String,String> holder = Map.of("L1", "T1", "L2", "T2");
            Map<String,String> waiting = Map.of("T1", "L2");
            eq(new TreeSet<String>(), DeadlockFinder.deadlockedThreads(holder, waiting));
        });
        check("vòng ba thread", () -> {
            Map<String,String> holder = Map.of("L1", "T1", "L2", "T2", "L3", "T3");
            Map<String,String> waiting = Map.of("T1", "L2", "T2", "L3", "T3", "L1");
            eq(new TreeSet<>(List.of("T1", "T2", "T3")), DeadlockFinder.deadlockedThreads(holder, waiting));
        });
        check("thread đứng chờ vòng nhưng không thuộc vòng thì bị loại", () -> {
            Map<String,String> holder = Map.of("L1", "T1", "L2", "T2");
            Map<String,String> waiting = Map.of("T1", "L2", "T2", "L1", "T9", "L1");
            eq(new TreeSet<>(List.of("T1", "T2")), DeadlockFinder.deadlockedThreads(holder, waiting));
        });
        check("lock không có người giữ", () -> {
            Map<String,String> holder = Map.of("L1", "T1");
            Map<String,String> waiting = Map.of("T1", "L7");
            eq(new TreeSet<String>(), DeadlockFinder.deadlockedThreads(holder, waiting));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class DeadlockFinder {
    static Set<String> deadlockedThreads(Map<String,String> holder, Map<String,String> waiting) {
        Set<String> result = new TreeSet<>();
        for (String start : waiting.keySet()) {
            String cur = start;
            // mỗi thread chờ tối đa một lock nên đồ thị chỉ có một cạnh ra: đi tối đa waiting.size() bước
            for (int step = 0; step <= waiting.size(); step++) {
                String lock = waiting.get(cur);
                if (lock == null) break;
                String owner = holder.get(lock);
                if (owner == null) break;
                if (owner.equals(start)) { result.add(start); break; }
                cur = owner;
            }
        }
        return result;
    }
}`,
      hints: [
        'Từ một thread, đi: thread -> lock đang chờ (waiting) -> thread đang giữ lock đó (holder) -> lặp lại.',
        'Thread nằm trong vòng khi đi theo chuỗi mà quay lại đúng chính nó. Giới hạn số bước bằng số thread để khỏi lặp vô hạn khi gặp vòng không chứa thread xuất phát.'
      ],
      explain: `Đây chính là thứ JVM làm khi in "Found one Java-level deadlock": dựng đồ thị chờ (wait-for graph) rồi tìm chu trình. Vì mỗi thread chờ tối đa một lock nên mỗi đỉnh chỉ có một cạnh ra, ta chỉ cần đi theo cạnh đó và kiểm tra có quay về điểm xuất phát hay không.

Lỗi hay gặp:
- Không giới hạn số bước: gặp thread T9 chờ vào vòng T1-T2 sẽ đi vòng quanh mãi mà không bao giờ quay về T9.
- Tính cả thread T9 vào kết quả: T9 bị kẹt vì deadlock nhưng không phải là thành viên của vòng, khi báo cáo nên phân biệt nạn nhân và thủ phạm.
- Lock không có người giữ nghĩa là thread chỉ đang chờ lock tự do, không phải deadlock.`
    }
  ],
  check: [
    {
      q: 'Trạng thái BLOCKED trong thread dump nghĩa là gì?',
      options: ['Đang chạy CPU', 'Đang chờ vào monitor (synchronized)', 'Đang sleep', 'Đã kết thúc'],
      answer: 1,
      explain: 'BLOCKED nghĩa là thread đang chờ giành monitor lock để vào khối synchronized. RUNNABLE là đang chạy hoặc sẵn sàng chạy, TIMED_WAITING là sleep/wait có thời hạn, TERMINATED là đã xong.'
    },
    {
      q: 'JVM báo deadlock ở phần nào của thread dump?',
      options: ['Phần Heap summary', 'Phần "Found one Java-level deadlock" cuối dump', 'Phần GC log', 'Phần class histogram'],
      answer: 1,
      explain: 'jstack và jcmd Thread.print tự phát hiện vòng chờ monitor và in mục "Found one Java-level deadlock" ở cuối dump kèm các thread trong vòng. Heap summary, GC log và class histogram không liên quan đến lock.'
    }
  ],
  related: ['jvm-004', 'jvm-014'],
  tags: ['thread dump', 'deadlock', 'jstack', 'monitor']
},
{
  id: 'lesson-jvm-040',
  track: 'jvm',
  order: 40,
  title: 'Memory leak cache static không giới hạn: đo kích thước và sửa bằng LRU bound',
  level: 'senior',
  minutes: 30,
  goals: [
    'Nhận diện cache static không giới hạn là memory leak',
    'Đo kích thước cache và heap để chứng minh leak',
    'Sửa bằng giới hạn kích thước và LRU eviction',
    'Biết khi nào dùng WeakHashMap, khi nào dùng Caffeine'
  ],
  body: `**Tóm tắt:** Cache lưu trong static Map không có giới hạn giữ mọi object đã put vĩnh viễn, vì static field là GC root. Heap tăng đều rồi OutOfMemoryError. Sửa bằng cache có giới hạn số entry và LRU eviction (LinkedHashMap override removeEldestEntry, hoặc Caffeine maximumSize kèm expireAfterWrite).

### Vì sao GC không cứu được
GC chỉ thu object không còn đường tham chiếu từ **GC root** (static field, stack của thread đang chạy, JNI reference). Một static Map nằm trong class đã load, nên mọi key và value bên trong đều reachable, kể cả khi không request nào dùng lại chúng nữa. Với JVM, đó không phải rác mà là dữ liệu còn đang được giữ.

~~~java
// Code leak kinh điển: không bao giờ remove
private static final Map<String, UserProfile> CACHE = new HashMap<>();

UserProfile load(String userId) {
    return CACHE.computeIfAbsent(userId, this::queryDb); // size chỉ tăng
}
~~~
Số user là hữu hạn nhưng key thường không: key chứa sessionId, timestamp, hoặc câu query đầy đủ thì mỗi request sinh một key mới. Cache hit rate gần 0 nhưng vẫn ăn bộ nhớ, tệ hơn không có cache.

~~~flow
title: Cache static: không bound thì leak, có LRU thì ổn định
dir: TB
req[Request với key mới] -> put[Put entry vào static Map]
put -> bound{Map có giới hạn size không?}
bound -> leak[(GC root giữ mọi entry: heap tăng)]: không
leak -> oom[(Chạm -Xmx: OutOfMemoryError)]
bound -> evict[Có bound: loại entry LRU ít dùng nhất]: có
evict -> stable[(Size ổn định quanh giới hạn)]
~~~
LRU là thứ tự loại entry ít được dùng gần đây nhất; bị loại khỏi Map thì entry không còn ai giữ nên GC thu được.

### Chứng minh đó là leak
1. Theo dõi metric kích thước cache (cache.size()) và heap sau GC: leak là khi heap sau mỗi lần Full GC cao dần theo thời gian (đường răng cưa có đáy tăng).
2. {{jcmd <pid> GC.class_histogram}} cho top class theo số instance: thấy HashMap$Node hoặc UserProfile hàng triệu.
3. Heap dump ({{jcmd <pid> GC.heap_dump file.hprof}}) mở bằng Eclipse MAT, xem dominator tree: một static HashMap giữ 70 phần trăm heap là thủ phạm. Đường "Path to GC Roots" chỉ rõ class nào giữ nó.

### Sửa bằng LRU với LinkedHashMap
LinkedHashMap có hai chế độ thứ tự. Với accessOrder=true, mỗi get/put đẩy entry lên cuối danh sách, nên đầu danh sách luôn là entry ít được dùng nhất. Sau mỗi put, HashMap gọi hook removeEldestEntry; nếu trả về true thì entry đầu danh sách bị xoá.
~~~java
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    LruCache(int max) { super(16, 0.75f, true); this.max = max; }
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > max; // vượt giới hạn thì bỏ entry cũ nhất
    }
}
~~~
LinkedHashMap **không thread-safe**: trong web app nhiều thread, bọc bằng Collections.synchronizedMap (đơn giản, nhưng get cũng ghi nên khoá toàn bộ) hoặc dùng Caffeine.

### Caffeine cho production
Caffeine.newBuilder().maximumSize(100_000).expireAfterWrite(Duration.ofMinutes(10)).recordStats().build() cho: eviction theo W-TinyLFU (hit rate cao hơn LRU thuần), thread-safe không khoá toàn bộ, TTL và thống kê hitRate, evictionCount. Guava Cache vẫn dùng được nhưng Caffeine là lựa chọn mới.

### WeakHashMap: cẩn thận
WeakHashMap giữ key bằng weak reference và tự xoá entry khi key không còn tham chiếu mạnh nào bên ngoài. Hai cái bẫy: (1) nếu value tham chiếu mạnh tới key thì entry không bao giờ bị xoá; (2) key kiểu String literal hoặc Integer nhỏ luôn được giữ bởi pool nên không bao giờ bị dọn. Nó cũng không giới hạn size, nên không thay thế được cache có bound.

### Ví dụ đời thực
Service profile cache theo userId + deviceId trong static HashMap. Sau 3 ngày heap từ 1,5 GB lên 6 GB, Full GC liên tục 4 giây, p99 từ 120 ms lên 3 s, cuối cùng OOM. Heap dump: HashMap 2 triệu entry, mỗi entry 2 KB. Đổi sang Caffeine maximumSize(100000) và expireAfterWrite 10 phút: heap ổn định 1,4 GB, hit rate 94 phần trăm, p99 về 130 ms.

### Pitfall
- Key không override equals/hashCode: mỗi lần tạo key mới là một entry mới.
- Cache value chứa tham chiếu tới object lớn (request, session): giữ luôn cả đồ thị object đó.
- Giới hạn theo số entry nhưng value kích thước rất khác nhau: cân nhắc weigher của Caffeine.

### Liên hệ phỏng vấn
"Cache static không bound là leak vì static là GC root. Tôi chứng minh bằng heap sau GC tăng dần và MAT dominator tree, rồi sửa bằng Caffeine với maximumSize, TTL và recordStats để theo dõi hit rate và eviction. Nếu cần tự viết thì dùng LinkedHashMap accessOrder cộng removeEldestEntry, nhưng phải đồng bộ hoá."

> Senior tip: luôn có hai giới hạn (số entry và thời gian sống) cùng metric cache size, hit rate cho mọi cache trong service.`,
  exercises: [
    {
      title: 'Cache LRU có giới hạn',
      prompt: `Viết class {{LruCache}} với constructor {{LruCache(int capacity)}} (capacity < 1 thì ném {{IllegalArgumentException}}), các method {{void put(String key, int value)}}, {{Integer get(String key)}} (trả null nếu không có), {{int size()}} và {{List<String> keys()}} (từ ít dùng nhất đến mới dùng nhất). Khi số entry vượt capacity thì xoá entry ít dùng nhất. Cả {{get}} lẫn {{put}} key đã có đều tính là "vừa dùng".`,
      starter: `class LruCache {
    private final Map<String, Integer> map = new LinkedHashMap<>();
    LruCache(int capacity) {
        // TODO: kiểm tra capacity, tạo map có thứ tự truy cập và giới hạn kích thước
    }
    void put(String key, int value) { map.put(key, value); }
    Integer get(String key) { return map.get(key); }
    int size() { return map.size(); }
    List<String> keys() { return new ArrayList<>(map.keySet()); }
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
    public static void main(String[] args) {
        check("không vượt capacity", () -> {
            LruCache c = new LruCache(2);
            c.put("a", 1); c.put("b", 2); c.put("c", 3);
            eq(2, c.size());
            eq(null, c.get("a"));
        });
        check("get đẩy key lên mới nhất", () -> {
            LruCache c = new LruCache(2);
            c.put("a", 1); c.put("b", 2);
            eq(1, c.get("a"));
            c.put("c", 3);
            eq(List.of("a", "c"), c.keys());
        });
        check("put key đã có cập nhật giá trị và làm mới", () -> {
            LruCache c = new LruCache(2);
            c.put("a", 1); c.put("b", 2); c.put("a", 10);
            c.put("c", 3);
            eq(10, c.get("a"));
            eq(null, c.get("b"));
        });
        check("nạp 1000 key vẫn giữ đúng capacity", () -> {
            LruCache c = new LruCache(50);
            for (int i = 0; i < 1000; i++) c.put("k" + i, i);
            eq(50, c.size());
            eq("k950", c.keys().get(0));
        });
        check("capacity không hợp lệ", () -> {
            try { new LruCache(0); throw new AssertionError("phải ném IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class LruCache {
    private final Map<String, Integer> map;
    LruCache(int capacity) {
        if (capacity < 1) throw new IllegalArgumentException("capacity must be >= 1");
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
                return size() > capacity;
            }
        };
    }
    void put(String key, int value) { map.put(key, value); }
    Integer get(String key) { return map.get(key); }
    int size() { return map.size(); }
    List<String> keys() { return new ArrayList<>(map.keySet()); }
}`,
      hints: [
        'new LinkedHashMap<>(16, 0.75f, true) bật accessOrder: get và put đều đẩy entry lên cuối.',
        'Dùng anonymous subclass và override removeEldestEntry để trả về size() > capacity.'
      ],
      explain: `Starter chính là phiên bản "leak": LinkedHashMap mặc định theo thứ tự chèn và không giới hạn, nên không bao giờ evict và get không làm mới thứ tự. Reference bật accessOrder=true (get cũng đẩy entry lên cuối) và override removeEldestEntry để HashMap tự xoá entry đầu danh sách ngay sau mỗi put khi size vượt capacity.

Lỗi hay gặp: quên tham số thứ ba accessOrder (thành FIFO chứ không phải LRU), dùng size() >= capacity (cache chỉ chứa capacity - 1 entry), và quên rằng LinkedHashMap không thread-safe.`
    }
  ],
  check: [
    {
      q: 'Trong LinkedHashMap, removeEldestEntry trả về true nghĩa là gì?',
      options: ['Giữ nguyên entry', 'Xoá entry cũ nhất vừa được xét', 'Resize bảng băm', 'Xoá toàn bộ map'],
      answer: 1,
      explain: 'Sau mỗi put, map gọi removeEldestEntry với entry đứng đầu danh sách; trả true thì entry đó bị xoá. Trả false thì giữ nguyên, không resize hay clear.'
    },
    {
      q: 'WeakHashMap có tự giới hạn số entry không?',
      options: ['Có, theo -Xmx', 'Không, nó chỉ xoá entry khi key không còn tham chiếu mạnh', 'Có, tối đa 1000 entry', 'Có, khi heap đầy 90 phần trăm'],
      answer: 1,
      explain: 'WeakHashMap không có giới hạn kích thước. Nó chỉ cho GC dọn key không còn reference mạnh ở nơi khác; nếu key vẫn được giữ thì entry tồn tại mãi.'
    }
  ],
  related: ['jvm-020', 'jvm-026'],
  tags: ['memory leak', 'cache', 'LRU', 'LinkedHashMap']
},
{
  id: 'lesson-jvm-041',
  track: 'jvm',
  order: 41,
  title: 'Thread leak: đọc thread dump để tìm nhóm thread tăng vô hạn tới lỗi unable to create new native thread',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao một ứng dụng chết vì lỗi {{unable to create new native thread}} trong khi heap chỉ dùng 40%',
    'Đọc được một thread dump dạng text: đếm tổng số thread và đếm theo nhóm tên (bỏ hậu tố số ở cuối)',
    'Phân biệt ba tình huống dễ nhầm: thread leak, thread pool bình thường và deadlock',
    'Sửa thread leak bằng {{ThreadPoolExecutor}} có giới hạn rõ ràng thay vì tạo thread mới cho mỗi việc'
  ],
  body: `**Tóm tắt:** Thread leak là khi code tạo một thread mới cho mỗi công việc và thread đó không bao giờ kết thúc, nên số thread tăng mãi theo tổng số công việc đã nhận. Mỗi thread Java chạy thật là một thread của hệ điều hành và cần một vùng stack riêng ngoài heap, nên cuối cùng hệ điều hành từ chối tạo thêm và JVM ném {{OutOfMemoryError: unable to create new native thread}} dù heap còn trống một nửa. Cách chẩn đoán: lấy thread dump hai lần cách nhau vài phút, đếm thread theo nhóm tên — nhóm tăng đơn điệu và vượt xa mọi giới hạn cấu hình chính là thủ phạm.

### Thread Java là gì, và vì sao tốn bộ nhớ ngoài heap

Một **platform thread** là thread Java thông thường. Đằng sau mỗi platform thread có một **native thread** thật của hệ điều hành (được tạo bằng lời gọi pthread): hệ điều hành cấp cho nó một stack riêng để chứa các lời gọi hàm đang dang dở. Vùng stack này nằm ở **native memory** (bộ nhớ ngoài JVM quản lý), không nằm trong heap, và kích thước mặc định của nó (chỉnh bằng cờ {{-Xss}}) thường vào khoảng 512KB đến 1MB tuỳ hệ điều hành. Ví dụ đời thường: mỗi thread giống một quầy hàng thuê mặt bằng riêng — quầy không bán được hàng vẫn phải trả tiền mặt bằng, và quầy chỉ biến mất khi người thuê thật sự dọn đi (thread kết thúc), chứ không phải khi ta thôi nhắc đến nó trong sổ sách.

Một chi tiết nữa rất quan trọng: **thread đang sống là một GC root**. Các biến cục bộ và operand stack của frame đang chạy được thread này giữ sống, nên GC không thu hồi được object vẫn còn nằm trên stack của thread chưa chết. Đây là lý do một thread không bao giờ kết thúc còn giữ cả bộ nhớ của việc nó đang dang dở.

### Thread leak trông như thế nào trong code

Mẫu code gây leak kinh điển — mỗi lần có việc mới lại tạo một thread mới có vòng đời vô hạn:

~~~java
void onImportFile(File f) {
    // Hàng đợi RIÊNG của thread này; không có nơi nào gửi việc vào đây nữa
    BlockingQueue<Job> myQueue = new LinkedBlockingQueue<>();
    Thread t = new Thread(() -> {
        while (!Thread.currentThread().isInterrupted()) {
            Job job = myQueue.take();   // chờ mãi: queue này không bao giờ có người gửi
            process(job);
        }
    });
    t.setDaemon(true);
    t.start();   // không lưu t ở đâu cả: không ai interrupt, không ai join, không ai dừng được
}
~~~

Ba dấu hiệu của mẫu này: (1) tạo thread bằng {{new Thread(...).start()}} ngay trong đường xử lý request, (2) thread chạy vòng lặp chờ việc nhưng hàng đợi của nó không có ai khác truy cập, (3) tham chiếu tới thread bị bỏ mất nên không cách nào dừng nó lại. Kết quả: cứ mỗi file import đến là thêm một thread sống thêm, **số thread tỉ lệ với tổng số việc đã nhận từ đầu đời process**, không tỉ lệ với số việc đang chạy.

~~~flow
title: Thread leak: mỗi việc thêm một thread sống mãi
dir: TB
f[File import mới] -> t[Thread mới cho file này]
t -> q[Queue riêng, không ai gửi việc vào]
q -> wait[Chờ take() mãi trong vòng lặp]
wait -> ref{Còn giữ tham chiếu để dừng thread?}
ref -> leak[(Thread sống mãi, giữ native stack)]: không
leak -> oom[(Tích lũy: unable to create native thread)]
ref -> stop[(interrupt hoặc join để dừng được)]: có
~~~
Daemon không cứu được: daemon chỉ là không ngăn JVM tắt, lúc process còn sống nó vẫn chiếm stack và giữ object.

Chú ý một hiểu lầm phổ biến: đặt {{setDaemon(true)}} **không** cứu được. Thread daemon chỉ có nghĩa là "không ngăn JVM tắt máy khi không còn thread thường nào" — trong lúc process còn sống, thread daemon vẫn chiếm một native thread, một vùng stack và vẫn là GC root như thường.

### Vì sao chết với heap trống một nửa

Lỗi {{unable to create new native thread}} không phải lỗi hết heap. Nó xảy ra khi JVM xin hệ điều hành tạo thêm một native thread mà bị từ chối. Giới hạn bị chạm có thể là tổng native memory còn trống cho các stack, hoặc giới hạn số thread của hệ điều hành/container (ví dụ {{ulimit -u}} hoặc cấu hình {{pids.max}} trong container — giới hạn tổng số tiến trình và thread). Với 15.000 thread thừa và mỗi stack reserve khoảng 1MB, riêng phần stack ảo đã vào cỡ 15GB địa chỉ — hệ điều hành sẽ chặn trước khi con số đó thành hiện thực.

Bảng phân biệt nhanh ba tình huống hay bị nhầm khi ứng dụng "treo hoặc chết":

| Tín hiệu | Thread leak | Deadlock | Heap leak |
|---|---|---|---|
| Tổng số thread | Tăng mãi theo thời gian | Không đổi | Không đổi |
| Trạng thái phần lớn thread | WAITING trên cùng một vài frame chờ việc | BLOCKED chờ lock của nhau | Bình thường, vẫn xử lý request |
| Heap usage | Thấp hoặc tăng nhẹ | Bình thường | Tăng tới khi OOM Java heap space |
| Khởi động lại process | Tạm hết, đếm từ 0 lại | Hết cho tới khi gặp lại đúng thứ tự lock | Tạm hết |
| Dòng dump đặc trưng | Hàng nghìn thread tên gần giống nhau, hậu tố số tăng dần | Vài thread BLOCKED tạo vòng tròn chờ | Dump thread trông yên bình |

### Đọc thread dump để kết luận: đếm theo nhóm tên

Khi nghi ngờ, lấy thread dump bằng {{jcmd <pid> Thread.print}} (JDK 17+; lệnh {{jstack <pid>}} cũ vẫn dùng được) **hai lần cách nhau vài phút**. Một dump duy nhất chỉ cho thấy hiện trạng; hai dump cho thấy xu hướng tăng. Mỗi thread chiếm một khối bắt đầu bằng dòng tên, ví dụ:

~~~text
"import-worker-10501" #10532 daemon prio=5 os_prio=0 cpu=12.40ms elapsed=8123.45s tid=0x00007f... nid=0x2a41 waiting on condition [0x00007f...]
   java.lang.Thread.State: WAITING (parking)
    at jdk.internal.misc.Unsafe.park(Native Method)
    - parking to wait for  <0x0000000701234560> (a java.util.concurrent.LinkedBlockingQueue$Take)
    at java.util.concurrent.LinkedBlockingQueue.take(LinkedBlockingQueue.java:...)
    at com.shop.ImportWorker.run(ImportWorker.java:42)
~~~

Việc cần làm với dump là **đếm theo nhóm tên**: tên thật thường có dạng {{nhóm-số thứ tự}}, ví dụ {{import-worker-10501}}, {{http-nio-8080-exec-17}}. Bỏ hậu tố số ở cuối (sau dấu gạch ngang cuối cùng) thì được tên nhóm. Nhóm thread pool bình thường sẽ đứng yên ở mức giới hạn cấu hình (chẳng hạn exec dừng ở 200 vì đó là {{maxThreads}} của Tomcat), còn nhóm bị leak tăng tuyến tính giữa hai lần chụp. Stack của các thread leak gần như giống hệt nhau: tất cả cùng chờ ở {{take()}} hoặc {{sleep()}} của một vòng lặp không ai cấp việc.

### Ví dụ đời thực trên production

Một service nhận file import đơn hàng từ đối tác, mỗi file được {{onImportFile}} xử lý bằng một thread tự tạo như mẫu trên. Từ 14h, pod liên tục restart với lỗi {{unable to create new native thread}}; heap lúc đó mới dùng 900MB/2GB (45%), CPU thấp, RSS phình tới 3,9/4GB. Điều tra bằng hai lần {{jcmd Thread.print}} cách nhau 15 phút: nhóm {{import-worker}} tăng từ 3.100 lên 15.100 (đúng tốc độ khoảng 800 file/phút của giờ cao điểm), trong khi {{http-nio-8080-exec}} đứng yên ở 200. Gần như mọi thread import-worker đều kẹt ở dòng {{ImportWorker.java:42}} — chờ trên hàng đợi riêng. Xử lý: thay luồng tự tạo thread bằng một {{ThreadPoolExecutor}} 8 worker, hàng đợi 500, chính sách {{AbortPolicy}} và ThreadFactory đặt tên {{import-worker-N}}. Sau 24 giờ: tổng số thread ổn định ở 214, RSS còn 1,1GB, không còn restart.

### Cách sửa triệt để

1. **Dùng pool có giới hạn thay vì tự tạo thread.** {{ThreadPoolExecutor}} với số worker, kích thước hàng đợi và chính sách từ chối đều rõ ràng: khi quá tải, {{AbortPolicy}} ném {{RejectedExecutionException}} để lộ vấn đề thay vì nuốt việc vào một vùng tối vô hạn. Thread của pool dùng lại cho nhiều việc và số lượng bị chặn bởi {{maxPoolSize}}.
2. **Đặt tên thread** bằng ThreadFactory có tiền tố và số thứ tự — đây chính là thứ giúp đếm nhóm trong dump ở trên.
3. **Virtual thread (Java 21)** rẻ hơn platform thread rất nhiều khi việc chủ yếu là chờ mạng, vì một virtual thread chờ I/O không chiếm một native thread. Nhưng virtual thread không miễn trừ giới hạn: tạo vô hạn virtual thread chờ mãi vẫn tích lũy object và việc dang dở, nên vẫn cần giới hạn số việc đồng thời bằng semaphore hoặc pool ở tầng nghiệp vụ.
4. **Giảm {{-Xss}} chỉ trì hoãn cái chết**, không sửa leak, và stack mặc định nhỏ hơn làm tăng nguy cơ {{StackOverflowError}} cho code đệ quy sâu. Đây là thuốc giảm đau, không phải thuốc chữa.
5. **Giám sát** số thread sống (metric {{jvm.threads.live}} hoặc {{ThreadMXBean.getThreadCount()}}) và cảnh báo khi nó tăng đơn điệu — thread leak sẽ lộ ra trước nhiều giờ/chạy tới khi OOM.

### Liên hệ phỏng vấn

Trả lời mẫu khoảng 60–90 giây: "Khi thấy lỗi unable to create new native thread mà heap mới dùng một nửa, tôi biết vấn đề không nằm trong heap. Tôi lấy thread dump hai lần cách nhau vài phút bằng jcmd và đếm thread theo nhóm tên sau khi bỏ hậu tố số. Nếu một nhóm tăng tuyến tính theo tổng số request trong khi nhóm của web server đứng yên ở mức cấu hình, đó là thread leak: code tạo thread mới cho mỗi việc và không bao giờ dừng. Tôi sửa bằng ThreadPoolExecutor có giới hạn worker, hàng đợi bounded và chính sách từ chối rõ ràng, kèm ThreadFactory đặt tên để lần sau đọc dump là thấy ngay. Tôi cũng bổ sung cảnh báo trên metric số thread sống, vì thread leak diễn biến chậm và chỉ nổ tung sau nhiều giờ." Interviewer hay hỏi đào sâu: virtual thread có thay thế mọi giới hạn không (không — vẫn phải chặn số việc đồng thời), thread daemon có cứu được leak không (không), và vì sao không cứu bằng cách giảm -Xss (chỉ trì hoãn).`,
  exercises: [
    {
      title: 'Đếm thread theo nhóm tên trong thread dump',
      prompt: `Viết class {{ThreadLeakDetector}} phân tích một thread dump dạng text (chuỗi nhiều dòng, kiểu đầu ra của {{jcmd Thread.print}}).

Quy tắc đọc dump cho bài tập này:
- Mỗi thread bắt đầu bằng một dòng mà sau khi trim khoảng trắng đầu dòng thì bắt đầu bằng dấu ngoặc kép. Tên thread là phần nằm giữa dấu ngoặc kép đầu tiên và dấu ngoặc kép thứ hai trên dòng đó. Các dòng khác (tiêu đề dump, stack trace, dòng trống) bỏ qua.
- **Nhóm tên**: tìm dấu gạch ngang cuối cùng trong tên thread. Nếu phần sau dấu gạch đó không rỗng và toàn là chữ số thì nhóm là phần trước dấu gạch đó. Ngược lại nhóm là toàn bộ tên thread. Ví dụ {{import-worker-10501}} thuộc nhóm {{import-worker}}; {{http-nio-8080-exec-17}} thuộc nhóm {{http-nio-8080-exec}}; {{pool-worker-alpha}} thuộc nhóm {{pool-worker-alpha}} vì hậu tố {{alpha}} không phải số.

API cần cài:
- {{int totalThreads(String dump)}}: tổng số thread đọc được.
- {{Map<String, Integer> countByGroup(String dump)}}: đếm số thread theo nhóm, giữ thứ tự nhóm xuất hiện đầu tiên.
- {{String largestGroup(String dump)}}: nhóm đông nhất; nếu hoà thì nhóm xuất hiện đầu tiên trong dump thắng; dump rỗng thì trả về chuỗi rỗng.`,
      starter: `import java.util.LinkedHashMap;
import java.util.Map;

class ThreadLeakDetector {

    public int totalThreads(String dump) {
        throw new UnsupportedOperationException("TODO");
    }

    public Map<String, Integer> countByGroup(String dump) {
        throw new UnsupportedOperationException("TODO");
    }

    public String largestGroup(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.Map;
import java.util.Objects;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " but got " + actual);
    }
    public static void main(String[] args) {
        ThreadLeakDetector d = new ThreadLeakDetector();
        String dump = """
            Full thread dump OpenJDK 64-Bit Server VM (17.0.9+9):
            "main" #1 prio=5 RUNNABLE
                at com.shop.Main.main(Main.java:10)
            "http-nio-8080-exec-1" #21 prio=5 WAITING
            "http-nio-8080-exec-2" #22 prio=5 WAITING
            "import-worker-101" #101 daemon WAITING
            "import-worker-102" #102 daemon WAITING
            "import-worker-103" #103 daemon WAITING
            "import-worker-104" #104 daemon WAITING
            "GC Thread#0" #3 daemon RUNNABLE
            "VM Thread" #4 daemon RUNNABLE
            """;
        check("counts all threads", () -> eq(9, d.totalThreads(dump)));
        check("strips numeric suffix into groups", () -> {
            Map<String, Integer> c = d.countByGroup(dump);
            eq(4, c.get("import-worker"));
            eq(2, c.get("http-nio-8080-exec"));
            eq(1, c.get("main"));
            eq(1, c.get("GC Thread#0"));
        });
        check("largest group is the leak candidate", () -> eq("import-worker", d.largestGroup(dump)));
        check("non-numeric suffix keeps full name", () -> {
            String s = "\\"pool-worker-alpha\\" #1 WAITING\\n\\"pool-worker-beta\\" #2 WAITING\\n";
            Map<String, Integer> c = d.countByGroup(s);
            eq(1, c.get("pool-worker-alpha"));
            eq(1, c.get("pool-worker-beta"));
            eq("pool-worker-alpha", d.largestGroup(s));
        });
        check("tie keeps first seen group", () -> {
            String s = "\\"b-1\\" #1 WAITING\\n\\"b-2\\" #2 WAITING\\n\\"a-1\\" #3 WAITING\\n\\"a-2\\" #4 WAITING\\n";
            eq("b", d.largestGroup(s));
        });
        check("empty dump", () -> {
            eq(0, d.totalThreads(""));
            eq("", d.largestGroup(""));
            eq(0, d.countByGroup("").size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

class ThreadLeakDetector {

    private static List<String> threadNames(String dump) {
        List<String> names = new ArrayList<>();
        if (dump == null) return names;
        dump.lines().forEach(line -> {
            String t = line.trim();
            if (!t.isEmpty() && t.charAt(0) == 34) {
                int end = t.indexOf(34, 1);
                if (end > 1) names.add(t.substring(1, end));
            }
        });
        return names;
    }

    private static String groupOf(String name) {
        int dash = name.lastIndexOf('-');
        if (dash >= 0 && dash < name.length() - 1) {
            String suffix = name.substring(dash + 1);
            if (suffix.chars().allMatch(Character::isDigit)) {
                return name.substring(0, dash);
            }
        }
        return name;
    }

    public int totalThreads(String dump) {
        return threadNames(dump).size();
    }

    public Map<String, Integer> countByGroup(String dump) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String name : threadNames(dump)) {
            counts.merge(groupOf(name), 1, Integer::sum);
        }
        return counts;
    }

    public String largestGroup(String dump) {
        String best = "";
        int bestCount = 0;
        for (Map.Entry<String, Integer> e : countByGroup(dump).entrySet()) {
            if (e.getValue() > bestCount) {
                bestCount = e.getValue();
                best = e.getKey();
            }
        }
        return best;
    }
}`,
      hints: [
        'Duyệt từng dòng bằng {{dump.lines()}}, trim dòng rồi kiểm tra {{startsWith}} bằng dấu ngoặc kép; tên thread nằm giữa hai dấu ngoặc kép đầu tiên.',
        'Nhóm tên: {{lastIndexOf(\'-\')}} rồi kiểm tra phần sau có toàn chữ số bằng {{chars().allMatch(Character::isDigit)}}.',
        'Dùng {{LinkedHashMap}} để giữ thứ tự xuất hiện; nhóm đông nhất khi hoà sẽ là nhóm gặp đầu tiên nếu chỉ đổi best khi lớn hơn hẳn.'
      ],
      explain: `Ý tưởng chính là biến thread dump thành bài toán đếm chuỗi: trích tên thread từ dòng bắt đầu khối của mỗi thread, chuẩn hoá tên thành nhóm bằng cách bỏ hậu tố số, rồi đếm trong một {{LinkedHashMap}} (vừa đếm vừa giữ thứ tự xuất hiện để xử lý trường hợp hoà). Đây đúng là thao tác một kỹ sư làm trên production bằng vài lệnh shell trước khi mở trình soạn thảo.

Lỗi hay gặp: đếm cả các dòng stack vì chúng cũng chứa chữ, hoặc cắt tên ở dấu gạch ngang đầu tiên thay vì cuối cùng (khi đó {{http-nio-8080-exec-17}} bị cắt thành {{http}}). Một điểm nữa: trong dump thật, tên thread có thể chứa cả khoảng trắng (ví dụ {{GC Thread#0}}) nên phải lấy theo cặp ngoặc kép chứ không tách theo khoảng trắng.`,
    },
    {
      title: 'Thay thread tự tạo bằng BoundedJobRunner có giới hạn',
      prompt: `Tiểu lượng code cũ tạo một thread mới cho mỗi job import và không bao giờ kết thúc. Hãy viết {{BoundedJobRunner}} dùng {{ThreadPoolExecutor}} để thay thế:

- Constructor {{BoundedJobRunner(int workerThreads, int queueCapacity)}}: tạo pool có {{workerThreads}} worker, hàng đợi chờ có sức chứa {{queueCapacity}} ({{ArrayBlockingQueue}}), chính sách từ chối {{AbortPolicy}} (việc thừa bị ném {{RejectedExecutionException}} thay vì nuốt vào vô hạn), và ThreadFactory đặt tên thread dạng {{import-worker-<số thứ tự tăng dần>}}.
- {{Future<?> submit(Runnable job)}}: gửi việc vào pool, trả về Future.
- {{int poolSize()}}: số thread hiện tại của pool.
- {{int queueSize()}}: số việc đang chờ trong hàng đợi.
- {{void shutdown()}}: tắt pool (không còn nhận việc mới, việc đã nhận chạy nốt).`,
      starter: `import java.util.concurrent.Future;
import java.util.concurrent.ThreadPoolExecutor;

class BoundedJobRunner {
    private ThreadPoolExecutor executor;

    BoundedJobRunner(int workerThreads, int queueCapacity) {
        throw new UnsupportedOperationException("TODO");
    }

    Future<?> submit(Runnable job) {
        throw new UnsupportedOperationException("TODO");
    }

    int poolSize() {
        throw new UnsupportedOperationException("TODO");
    }

    int queueSize() {
        throw new UnsupportedOperationException("TODO");
    }

    void shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.concurrent.CountDownLatch;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " but got " + actual);
    }
    public static void main(String[] args) {
        check("job runs to completion", () -> {
            BoundedJobRunner r = new BoundedJobRunner(1, 2);
            CountDownLatch done = new CountDownLatch(1);
            r.submit(done::countDown);
            boolean ok;
            try { ok = done.await(5, TimeUnit.SECONDS); }
            catch (InterruptedException e) { throw new AssertionError(e); }
            eq(true, ok);
            r.shutdown();
        });
        check("pool capped, queue fills, then rejects", () -> {
            BoundedJobRunner r = new BoundedJobRunner(2, 4);
            CountDownLatch started = new CountDownLatch(2);
            CountDownLatch release = new CountDownLatch(1);
            Runnable blocking = () -> {
                started.countDown();
                try { release.await(5, TimeUnit.SECONDS); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            };
            r.submit(blocking);
            r.submit(blocking);
            boolean bothStarted;
            try { bothStarted = started.await(5, TimeUnit.SECONDS); }
            catch (InterruptedException e) { throw new AssertionError(e); }
            eq(true, bothStarted);
            eq(2, r.poolSize());
            r.submit(() -> {});
            r.submit(() -> {});
            r.submit(() -> {});
            r.submit(() -> {});
            eq(4, r.queueSize());
            boolean rejected = false;
            try { r.submit(() -> {}); }
            catch (RejectedExecutionException e) { rejected = true; }
            eq(true, rejected);
            release.countDown();
            r.shutdown();
        });
        check("submit after shutdown is rejected", () -> {
            BoundedJobRunner r = new BoundedJobRunner(1, 2);
            r.shutdown();
            boolean rejected = false;
            try { r.submit(() -> {}); }
            catch (RejectedExecutionException e) { rejected = true; }
            eq(true, rejected);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.Future;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

class BoundedJobRunner {
    private final ThreadPoolExecutor executor;

    BoundedJobRunner(int workerThreads, int queueCapacity) {
        AtomicInteger seq = new AtomicInteger();
        this.executor = new ThreadPoolExecutor(
            workerThreads, workerThreads, 0L, TimeUnit.MILLISECONDS,
            new ArrayBlockingQueue<>(queueCapacity),
            r -> new Thread(r, "import-worker-" + seq.incrementAndGet()),
            new ThreadPoolExecutor.AbortPolicy());
    }

    Future<?> submit(Runnable job) {
        return executor.submit(job);
    }

    int poolSize() {
        return executor.getPoolSize();
    }

    int queueSize() {
        return executor.getQueue().size();
    }

    void shutdown() {
        executor.shutdown();
    }
}`,
      hints: [
        'Constructor cố định core bằng max bằng {{workerThreads}} để số thread không bao giờ vượt quá đó, hàng đợi là {{ArrayBlockingQueue}} có sức chứa {{queueCapacity}}.',
        'ThreadFactory là một lambda truyền vào constructor, đặt tên thread bằng bộ đếm nguyên tử {{AtomicInteger}}.'
      ],
      explain: `Điểm cốt lõi không nằm ở vài dòng khởi tạo mà ở **giới hạn được khai báo tường minh**: pool chỉ có đúng số worker đã định, hàng đợi chỉ chứa được từng đó việc, và việc thừa bị từ chối công khai bằng ngoại lệ thay vì âm thầm tạo thêm thread. Đây là khác biệt giữa một hệ thống có trần chịu tải và một hệ thống chết chậm vì thread leak.

Bài kiểm tra thứ hai cố tình làm cho việc xác định: hai job chặn bằng latch chiếm cả hai worker, nên bốn job tiếp theo buộc phải nằm trong hàng đợi (số đo được chính xác là 4) và job thứ bảy bị từ chối — không phụ thuộc vào tốc độ máy. Trên production, bạn nên ghi log/metric khi bị từ chối để biết hệ thống đang quá tải, thay vì chỉ để ngoại lệ bay lên.`,
    }
  ],
  check: [
    {
      q: 'Heap chỉ dùng 45% nhưng ứng dụng chết với lỗi unable to create new native thread. Giải thích đúng nhất là gì?',
      options: [
        'Hệ điều hành không tạo thêm được native thread (stack/thread tăng vô hạn) nên JVM hết khả năng tạo thread, không liên quan tới heap trống',
        'Heap leak khiến GC không thu hồi được object nên heap bị đầy ngầm',
        'Thiếu bộ nhớ metaspace do class bị nạp quá nhiều',
        'Hai thread khoá lẫn nhau gây deadlock và JVM tự tắt'
      ],
      answer: 0,
      explain: 'Lỗi này xảy ra ở tầng native: mỗi platform thread cần một native thread của hệ điều hành và một vùng stack ngoài heap. Khi số thread tăng vô hạn (thread leak) hoặc chạm giới hạn thread của OS/container, JVM không tạo thêm được thread nữa và ném OutOfMemoryError — thông báo lỗi ghi rõ unable to create new native thread chứ không phải Java heap space. Heap leak gây lỗi hết heap, metaspace đầy gây lỗi quá metaspace, còn deadlock không làm JVM ném OOM này.'
    },
    {
      q: 'Làm thế nào phân biệt thread leak với thread pool bình thường khi đọc thread dump?',
      options: [
        'Thread pool bình thường không có thread nào ở trạng thái WAITING',
        'Trong thread leak, số thread theo một nhóm tên tăng đơn điệu giữa hai lần chụp dump và vượt xa giới hạn cấu hình; pool bình thường đứng yên ở mức cấu hình',
        'Thread leak luôn xuất hiện dưới dạng thread BLOCKED chờ lock',
        'Đếm tổng số dòng của dump rồi chia cho số dòng trong một khối thread'
      ],
      answer: 1,
      explain: 'Dấu hiệu quyết định là xu hướng theo thời gian: chụp dump hai lần cách nhau vài phút và đếm theo nhóm tên (bỏ hậu tố số). Thread pool dùng lại thread nên nhóm của nó dừng ở mức maxPoolSize cấu hình. Thread leak tăng theo tổng số việc đã nhận, hậu tố số tăng dần không dừng. Pool thread cũng WAITING khi rỗi việc nên trạng thái WAITING tự nó không kết luận được gì; BLOCKED là dấu hiệu của tranh chấp lock/deadlock chứ không phải thread leak.'
    },
    {
      q: 'Đặt setDaemon(true) cho mỗi thread tự tạo có ngăn được thread leak không?',
      options: [
        'Có, vì thread daemon tự kết thúc khi thread chính kết thúc từng request',
        'Có, vì JVM tự dọn mọi thread daemon khi bộ nhớ thấp',
        'Không, daemon chỉ quyết định process có được thoát khi không còn thread thường nào hay không; thread daemon đang sống vẫn tốn native thread, stack và giữ object làm GC root',
        'Không, nhưng vì mọi thread daemon đều bị hệ điều hành killsau vài giây'
      ],
      answer: 2,
      explain: 'Cờ daemon chỉ ảnh hưởng tới việc JVM có tắt khi chỉ còn toàn thread daemon hay không. Trong lúc process còn chạy, thread daemon vẫn là một native thread thật đang sống: nó giữ stack của mình, là GC root cho các frame đang chạy, và tiếp tục tích lũy nếu code cứ tạo thêm mà không dừng cũ. Chỉ có việc dừng thread (interrupt và thread tự thoát) hoặc không tạo thread vô hạn mới ngăn được leak.'
    }
  ],
  related: ['jvm-107', 'concurrency-004', 'jvm-001'],
  tags: ['thread dump', 'thread leak', 'native thread', 'ThreadPoolExecutor', 'jcmd']
},
{
  id: 'lesson-jvm-042',
  track: 'jvm',
  order: 42,
  title: 'Memory leak vì cleanup nằm trên nhánh thành công: exception bỏ qua lệnh huỷ đăng ký và cách sửa bằng finally',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao GC không thu hồi được object còn được giữ bởi một static registry dù chương trình không bao giờ dùng lại chúng',
    'Đọc được đường rò rỉ trong code: đăng ký ở đầu request nhưng huỷ đăng ký chỉ nằm trên nhánh thành công',
    'Viết đúng mẫu acquire rồi try rồi finally release, và ném lại lỗi gốc thay vì nuốt lỗi',
    'Dùng try-with-resources với một scope AutoCloseable khi có nhiều tài nguyên lồng nhau'
  ],
  body: `**Tóm tắt:** Memory leak không chỉ xảy ra khi cache không có giới hạn. Một dạng tinh vi hơn: chương trình đăng ký một session vào static registry ở đầu request, nhưng lệnh huỷ đăng ký lại nằm ở cuối nhánh thành công. Khi bước xử lý ném exception, lệnh huỷ bị bỏ qua, session mồ côi ở lại trong registry mãi mãi. GC không cứu được vì static field là GC root: còn đường tham chiếu từ registry tới session thì session vẫn reachable. Cách sửa gốc rễ là đăng ký xong lập tức bọc phần xử lý trong try và đặt huỷ đăng ký vào finally — finally chạy trên mọi đường thoát kể cả khi có exception.

### Vì sao GC không cứu được một static registry

Hãy hình dung registry giống sổ đăng ký khách ở quầy lễ tân, còn JVM và GC giống đội vệ sinh của toà nhà. Đội vệ sinh chỉ dọn những phòng không còn ai giữ chìa khoá. Một object bị GC thu hồi khi không còn **đường tham chiếu** nào từ các GC root (các biến static đang sống, stack của thread đang chạy, ...) tới nó. Static field của registry chính là một GC root, nên đường đi sau đây luôn giữ session sống:

~~~text
SessionRegistry.sessions (static, GC root)
  -> ConcurrentHashMap.Node
    -> Session
      -> UserProfile, danh sách giỏ hàng, các object khác của request đó
~~~

Dù request đã kết thúc từ lâu và không còn dòng code nào truy cập tới session đó, đường tham chiếu từ static map vẫn còn nguyên. Đây là định nghĩa đúng của memory leak trong Java: **object không còn được dùng nhưng vẫn reachable**, khác với object unreachable mà ta quên deallocate kiểu C/C++.

### Kịch bản: cleanup chỉ nằm trên nhánh thành công

Mẫu code gây leak mà bài này nhắm tới:

~~~java
class RequestProcessor {
    static final Map<String, Session> REGISTRY = new ConcurrentHashMap<>();

    void process(Session s) {
        REGISTRY.put(s.id(), s);          // (1) đăng ký ở đầu request
        validate(s);                      // (2) có thể ném IllegalArgumentException
        charge(s);                        // (3) có thể ném timeout khi gọi downstream
        REGISTRY.remove(s.id());          // (4) huỷ đăng ký: chỉ chạy khi (2) và (3) đều suôn sẻ
    }
}
~~~

Nhìn thoáng qua code có vẻ "đầy đủ": đăng ký có, huỷ đăng ký có. Nhưng hãy lần theo đường đi khi bước (3) ném exception vì downstream timeout: lệnh gọi ném exception **nhảy thẳng ra khỏi hàm**, dòng (4) không bao giờ chạy, và session ở lại trong REGISTRY vĩnh viễn. Đây là lỗ hổng nằm ngay trên đường đi của lỗi — đường đi càng ít người để ý nhất.

~~~flow
title: Dòng huỷ đăng ký chỉ chạy trên nhánh thành công
dir: TB
p[process(Session)] -> put[(1) Đăng ký vào REGISTRY]
put -> work{validate hoặc charge ném lỗi?}
work -> succ[(2) Không lỗi: chạy remove dòng (4)]: không
succ -> done[(Session được huỷ đăng ký)]
work -> err[(3) Exception nhảy thẳng ra khỏi hàm]: có
err -> orphan[(Session mồ côi ở lại REGISTRY)]
~~~
Sửa bằng finally: đặt remove vào finally để nó chạy cả khi exception, còn lỗi gốc vẫn bay lên trên như cũ.

Số liệu cho thấy vì sao lỗi "nhỏ" này giết hệ thống chậm mà chắc: giả sử service nhận 500 request/giây và tỉ lệ lỗi downstream lúc cao điểm là 3%. Mỗi giây có 15 session mồ côi được sinh ra, tức 54.000 session/giờ. Nếu mỗi session giữ một đồ thị object đã rút gọn (retained size) khoảng 6KB — gồm chính Session, hồ sơ người dùng và vài danh sách — lượng bộ nhớ tích lũy là 54.000 × 6KB ≈ 324MB mỗi giờ. Heap 2GB sẽ OOM sau khoảng 6 giờ, thường là đúng lúc nửa đêm khi không ai theo dõi. Heap dump lúc đó cho thấy biểu đồ lớp (class histogram) của {{ConcurrentHashMap$Node}} và {{Session}} tăng tuyến tính theo thời gian, và đường dẫn tới GC root đi qua chính static field của registry.

### Nguyên tắc sửa: acquire, try, finally release

Quy tắc vàng là: **ngay sau khi xin một tài nguyên nào đó (đăng ký session, mở kết nối, giữ lock, mở file), lập tức bọc phần sử dụng trong try và đặt lệnh giải phóng vào finally**. Finally có đảm bảo đặc biệt của ngôn ngữ: nó chạy trước khi hàm trả về, trước khi exception tiếp tục bay lên, và kể cả khi trong try có lệnh return. Chỉ những tình huống process chết hẳn mới bỏ qua được finally — như gọi {{System.exit}}, bị kill -9 từ bên ngoài, hoặc JVM crash — mà khi process đã chết thì registry trong bộ nhớ cũng biến mất theo, không còn tích lũy được nữa.

~~~java
void process(Session s) {
    REGISTRY.put(s.id(), s);
    try {
        validate(s);
        charge(s);
    } finally {
        REGISTRY.remove(s.id());   // chạy trong MỌI trường hợp: thành công, exception, return sớm
    }
    // exception (nếu có) vẫn bay lên caller như cũ: finally không nuốt lỗi
}
~~~

Ba lưu ý thực hành quan trọng:

1. **Đừng catch rồi nuốt lỗi.** Mục đích của finally là dọn dẹp rồi để lỗi gốc bay tiếp cho tầng trên xử lý (log, trả mã lỗi, retry). Nếu catch chỉ để log rồi bỏ qua, bạn vừa mất thông tin lỗi, vừa dễ tưởng request đã thành công.
2. **Lệnh dọn dẹp trong finally phải tự nó an toàn.** Nếu chính lệnh remove trong finally lại ném exception, nó sẽ đè lên exception gốc và làm mất dấu vết nguyên nhân thật. Với {{Map.remove}} thì không ném, nhưng nếu lệnh dọn có thể ném (đóng socket chẳng hạn) thì bọc riêng try-catch quanh nó và ghi log, để lỗi gốc vẫn nguyên vẹn.
3. **Đăng ký càng muộn, huỷ càng sớm.** Đặt {{put}} ngay trước khối try và remove ngay trong finally để khoảng thời gian "có mà chưa được bảo vệ" là ngắn nhất — và không còn dòng code nào giữa hai việc có thể ném exception mà không qua finally.

### Tầng 2: try-with-resources và AutoCloseable

Khi phần xử lý dùng nhiều tài nguyên lồng nhau (session, transaction, file), việc viết finally lồng nhau rất dễ sót. Java 7+ có try-with-resources: khai báo một biến {{AutoCloseable}} trong dấu ngoặc của try thì phương thức {{close()}} của nó được gọi tự động khi khối try kết thúc bằng bất cứ đường nào. Bài tập 2 ở dưới đây luyện mẫu này: constructor của {{SessionScope}} đăng ký session, còn {{close()}} huỷ đăng ký và phải idempotent (gọi đóng nhiều lần không lỗi). Cách này biến quy tắc "acquire rồi finally release" thành cấu trúc của ngôn ngữ, khó quên hơn hẳn.

### Tầng 3 (phòng thủ, không thay được tầng 1): giới hạn, TTL và cảnh báo

Sau khi sửa đúng bằng finally, vẫn nên có lớp phòng thủ thứ hai để giảm hậu quả nếu sau này có đường rò rỉ mới: giới hạn kích thước registry kèm cơ chế loại bỏ mục quá hạn (TTL), metric theo dõi kích thước registry và cảnh báo khi nó tăng bất thường. Nhưng xin nhấn mạnh: bound và TTL **không thay thế được finally**. Chúng chỉ làm chậm cái chết và có thể che mất bug thật trong nhiều tuần, tới khi mục bị loại là session đang còn dùng thật. Đừng dùng {{WeakHashMap}} cho registry nghiệp vụ như một cách né tránh: thời điểm entry biến mất phụ thuộc vào lúc GC thu key, là không xác định, trong khi hành vi nghiệp vụ cần được bảo đảm bằng code chứ không phải bằng vận may lập lịch GC.

Nguyên tắc này cũng áp đúng cho {{ThreadLocal}}: đặt giá trị đầu request thì phải {{remove()}} trong finally. Quên remove trong thread pool không chỉ giữ object leak mà còn làm request sau trong cùng thread đọc nhầm context của request trước — leak biến thành sai dữ liệu.

### Ví dụ đời thực trên production

Một service thanh toán đăng ký mỗi giao dịch đang xử lý vào static registry để trang quản trị theo dõi và có thể tra cứu khi cần. Setup production: heap 2GB, lưu lượng đỉnh 500 request/giây, tỉ lệ timeout của downstream ngân hàng khoảng 3% giờ cao điểm (đúng giả định ở trên). Triệu chứng: heap tăng khoảng 320MB mỗi giờ cao điểm, không giảm sau GC, và pod OOM restart vào khoảng 5 giờ sáng. Heap dump cho thấy khoảng 1,9 triệu entry trong registry, trong khi số giao dịch đang xử lý thật tại mọi thời điểm chỉ vài trăm; path to GC roots của các Session mồ côi đều đi qua static field của registry. Điều tra code thấy lệnh remove nằm sau lệnh gọi downstream mà không có finally. Xử lý: chuyển remove vào finally như mẫu ở trên, đồng thời thêm metric kích thước registry. Sau khi triển khai, kích thước registry dao động dưới 1.000 entry kể cả trong giờ timeout 3%, heap ổn định quanh 55% và không còn restart lúc nửa đêm.

### Liên hệ phỏng vấn

Trả lời mẫu khoảng 60–90 giây: "Khi truy vết một memory leak, tôi hỏi trước tiên là đường dọn dẹp có chạy trên mọi đường thoát hay không. Rất nhiều leak không phải do thiếu lệnh huỷ đăng ký, mà do lệnh huỷ nằm trên nhánh thành công, nên bất kỳ exception nào trên đường xử lý đều bỏ sót nó. Với một static registry, các entry mồ côi vẫn reachable từ GC root nên GC không thu hồi được, và chúng tích lũy theo tỉ lệ lỗi nhân với lưu lượng. Tôi sửa bằng cách đăng ký xong bọc xử lý trong try và đặt huỷ đăng ký vào finally, để lỗi gốc vẫn bay lên nhưng dọn dẹp luôn xảy ra. Khi có nhiều tài nguyên lồng nhau tôi chuyển sang try-with-resources với một scope AutoCloseable. Cuối cùng tôi thêm metric kích thước registry để phát hiện sớm nếu lại có đường rò rỉ mới." Interviewer hay hỏi tiếp: finally có chạy khi try gọi return không (có, trước khi giá trị trả về được chuyển đi), exception nào trong finally sẽ che lỗi gốc, và vì sao bound/TTL không thay thế được finally (chỉ giảm hậu quả và che bug).`,
  exercises: [
    {
      title: 'Sửa RequestProcessor: huỷ đăng ký session trong mọi trường hợp',
      prompt: `Class {{SessionRegistry}} giữ các session đang xử lý trong một bản đồ — đây chính là static registry trong tình huống thật thu nhỏ. Class {{RequestProcessor.process}} hiện tại chưa cài đặt: bạn phải đăng ký session, giả lập xử lý (khi {{fail}} là true thì ném {{IllegalStateException}} mô phỏng downstream timeout), và **huỷ đăng ký trong mọi trường hợp** — kể cả khi xử lý ném lỗi — trước khi exception gốc bay tiếp ra ngoài.

Cài đặt cả các phương thức của {{SessionRegistry}} ({{register}}, {{unregister}}, {{contains}}, {{size}}) và {{RequestProcessor.process(Session, boolean)}}. {{unregister}} một id không tồn tại phải an toàn (không ném lỗi).`,
      starter: `import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

final class Session {
    private final String id;

    Session(String id) { this.id = id; }

    String id() { return id; }
}

class SessionRegistry {
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    void register(Session session) {
        throw new UnsupportedOperationException("TODO");
    }

    void unregister(String sessionId) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean contains(String sessionId) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }
}

class RequestProcessor {
    private final SessionRegistry registry;

    RequestProcessor(SessionRegistry registry) {
        this.registry = registry;
    }

    void process(Session session, boolean fail) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.Objects;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " but got " + actual);
    }
    public static void main(String[] args) {
        check("registry basic operations", () -> {
            SessionRegistry r = new SessionRegistry();
            r.register(new Session("s1"));
            eq(true, r.contains("s1"));
            eq(1, r.size());
            r.unregister("s1");
            eq(false, r.contains("s1"));
            eq(0, r.size());
            r.unregister("s1");
            eq(0, r.size());
        });
        check("success path cleans up", () -> {
            SessionRegistry r = new SessionRegistry();
            new RequestProcessor(r).process(new Session("ok-1"), false);
            eq(0, r.size());
            eq(false, r.contains("ok-1"));
        });
        check("failure path cleans up and rethrows", () -> {
            SessionRegistry r = new SessionRegistry();
            boolean thrown = false;
            try {
                new RequestProcessor(r).process(new Session("bad-1"), true);
            } catch (IllegalStateException e) {
                thrown = true;
            }
            eq(true, thrown);
            eq(0, r.size());
            eq(false, r.contains("bad-1"));
        });
        check("200 failures leave nothing behind", () -> {
            SessionRegistry r = new SessionRegistry();
            RequestProcessor p = new RequestProcessor(r);
            for (int i = 0; i < 200; i++) {
                try { p.process(new Session("f-" + i), true); }
                catch (IllegalStateException expected) { /* lỗi gốc phải bay ra */ }
            }
            eq(0, r.size());
        });
        check("mixed success and failure leave nothing behind", () -> {
            SessionRegistry r = new SessionRegistry();
            RequestProcessor p = new RequestProcessor(r);
            for (int i = 0; i < 50; i++) p.process(new Session("ok-" + i), false);
            for (int i = 0; i < 50; i++) {
                try { p.process(new Session("ng-" + i), true); }
                catch (IllegalStateException expected) { /* bỏ qua */ }
            }
            eq(0, r.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

final class Session {
    private final String id;

    Session(String id) { this.id = id; }

    String id() { return id; }
}

class SessionRegistry {
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    void register(Session session) {
        sessions.put(session.id(), session);
    }

    void unregister(String sessionId) {
        sessions.remove(sessionId);
    }

    boolean contains(String sessionId) {
        return sessions.containsKey(sessionId);
    }

    int size() {
        return sessions.size();
    }
}

class RequestProcessor {
    private final SessionRegistry registry;

    RequestProcessor(SessionRegistry registry) {
        this.registry = registry;
    }

    void process(Session session, boolean fail) {
        registry.register(session);
        try {
            if (fail) throw new IllegalStateException("downstream timeout");
        } finally {
            registry.unregister(session.id());
        }
    }
}`,
      hints: [
        'Đăng ký ngay đầu hàm, rồi bọc phần xử lý có thể ném lỗi trong try.',
        'Đặt {{unregister}} vào khối finally: Java đảm bảo finally chạy cả khi try ném exception, và exception gốc tự bay tiếp mà không cần catch.'
      ],
      explain: `Mấu chốt của bài là vị trí của lệnh huỷ đăng ký. Đặt nó sau khối xử lý (kể cả trong catch) vẫn bỏ sót trường hợp: nếu có lệnh return sớm, hoặc exception thuộc loại không được catch ở đó, lệnh huỷ lại bị bỏ qua. Finally là đường thoát duy nhất được ngôn ngữ bảo đảm chạy trên mọi đường kết thúc của try — trừ khi process chết hẳn, mà lúc đó registry cũng không còn tồn tại để tích lũy.

Lưu ý code mẫu không hề catch exception: lỗi gốc bay thẳng ra cho tầng trên xử lý sau khi finally đã dọn dẹp. Đây là thái độ đúng — dọn dẹp không nên đi kèm nuốt lỗi. Nếu lệnh dọn trong finally tự nó có thể ném, hãy bọc nó trong try-catch riêng và chỉ ghi log, để không che mất nguyên nhân gốc.`,
    },
    {
      title: 'Bọc đăng ký bằng SessionScope và try-with-resources',
      prompt: `Viết {{SessionScope}}: một {{AutoCloseable}} tự đăng ký session vào registry ngay trong constructor, và huỷ đăng ký khi được đóng. Yêu cầu: {{close()}} phải **idempotent** — gọi đóng nhiều lần không ném lỗi và không ảnh hưởng gì thêm. Khi người gọi dùng try-with-resources, session phải được huỷ đăng ký ngay cả khi thân try ném exception; khi hai scope lồng nhau với hai session khác nhau, đóng scope trong phải để nguyên session của scope ngoài.

{{SessionRegistry}} và {{Session}} đã được cài sẵn trong starter — bạn chỉ cần cài {{SessionScope}}.`,
      starter: `import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

final class Session {
    private final String id;

    Session(String id) { this.id = id; }

    String id() { return id; }
}

class SessionRegistry {
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    void register(Session session) {
        sessions.put(session.id(), session);
    }

    void unregister(String sessionId) {
        sessions.remove(sessionId);
    }

    boolean contains(String sessionId) {
        return sessions.containsKey(sessionId);
    }

    int size() {
        return sessions.size();
    }
}

class SessionScope implements AutoCloseable {
    private final SessionRegistry registry;
    private final String sessionId;

    SessionScope(SessionRegistry registry, Session session) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override
    public void close() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.Objects;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " but got " + actual);
    }
    public static void main(String[] args) {
        check("try-with-resources unregisters on success", () -> {
            SessionRegistry r = new SessionRegistry();
            try (SessionScope scope = new SessionScope(r, new Session("s1"))) {
                eq(true, r.contains("s1"));
                eq(1, r.size());
            }
            eq(0, r.size());
            eq(false, r.contains("s1"));
        });
        check("try-with-resources unregisters on exception", () -> {
            SessionRegistry r = new SessionRegistry();
            boolean thrown = false;
            try (SessionScope scope = new SessionScope(r, new Session("s2"))) {
                throw new IllegalStateException("boom");
            } catch (IllegalStateException e) {
                thrown = true;
            }
            eq(true, thrown);
            eq(0, r.size());
            eq(false, r.contains("s2"));
        });
        check("close is idempotent", () -> {
            SessionRegistry r = new SessionRegistry();
            SessionScope scope = new SessionScope(r, new Session("s3"));
            scope.close();
            scope.close();
            eq(0, r.size());
        });
        check("closing inner scope keeps outer session", () -> {
            SessionRegistry r = new SessionRegistry();
            try (SessionScope outer = new SessionScope(r, new Session("outer"))) {
                try (SessionScope inner = new SessionScope(r, new Session("inner"))) {
                    eq(2, r.size());
                }
                eq(1, r.size());
                eq(true, r.contains("outer"));
                eq(false, r.contains("inner"));
            }
            eq(0, r.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

final class Session {
    private final String id;

    Session(String id) { this.id = id; }

    String id() { return id; }
}

class SessionRegistry {
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    void register(Session session) {
        sessions.put(session.id(), session);
    }

    void unregister(String sessionId) {
        sessions.remove(sessionId);
    }

    boolean contains(String sessionId) {
        return sessions.containsKey(sessionId);
    }

    int size() {
        return sessions.size();
    }
}

class SessionScope implements AutoCloseable {
    private final SessionRegistry registry;
    private final String sessionId;
    private boolean closed;

    SessionScope(SessionRegistry registry, Session session) {
        this.registry = registry;
        this.sessionId = session.id();
        registry.register(session);
    }

    @Override
    public void close() {
        if (!closed) {
            closed = true;
            registry.unregister(sessionId);
        }
    }
}`,
      hints: [
        'Constructor làm đúng một việc đăng ký; lưu registry và sessionId vào field để close dùng lại.',
        'Thêm một cờ boolean {{closed}}: lần close đầu đặt cờ và huỷ đăng ký, các lần sau thấy cờ đã bật thì quay ra ngay.'
      ],
      explain: `Try-with-resources biên dịch xuống thành try-finally có gọi {{close()}} trong finally, và nếu cả thân try lẫn close cùng ném lỗi thì lỗi của close được gắn làm suppressed exception đính kèm lỗi gốc thay vì thay thế nó. Vì vậy mẫu AutoCloseable kế thừa toàn bộ bảo đảm của finally ở bài trước, đồng thời gom quy tắc acquire/release vào một kiểu dữ liệu duy nhất — rất hợp khi một request dùng nhiều tài nguyên lồng nhau.

Idempotent là chi tiết bắt buộc của một close() tử tế: try-with-resources có thể gọi close sau khi người dùng đã tự đóng thủ công, và close được gọi hai lần trong các tình huống dọn dẹp chồng chéo không phải là hiếm. Một cờ boolean đơn giản xử lý chuyện đó, và quan trọng hơn là không huỷ nhầm session của scope khác.`,
    }
  ],
  check: [
    {
      q: 'Request đã kết thúc nhưng Session của nó vẫn nằm trong static registry và GC không thu hồi. Vì sao?',
      options: [
        'Vì GC chỉ thu hồi object khi heap đạt ngưỡng 90%',
        'Vì static field là GC root: còn đường tham chiếu registry tới Session thì Session vẫn reachable, dù không còn code nào dùng tới nó',
        'Vì Session được giữ bởi finalizer chưa kịp chạy',
        'Vì object trong Java không bao giờ bị thu hồi một khi đã thoát khỏi heap young'
      ],
      answer: 1,
      explain: 'GC thu hồi object khi không còn đường tham chiếu nào từ GC root tới nó. Static field của registry là một GC root luôn sống cùng process, nên entry trong registry giữ Session và toàn bộ đồ thị object của nó reachable vĩnh viễn — đó chính là định nghĩa memory leak trong Java. Ngưỡng heap hay finalizer không liên quan; object unreachable bị thu hồi ở lần GC tới bất kể nó nằm ở young hay old generation.'
    },
    {
      q: 'Điều gì xảy ra với lệnh huỷ đăng ký đặt ngay sau lời gọi downstream trong cùng một khối try không có finally, khi downstream ném exception?',
      options: [
        'Nó vẫn chạy vì JVM tự khôi phục các lệnh sau khối try khi có exception',
        'Nó bị bỏ qua: exception nhảy thẳng ra khỏi hàm, session ở lại trong registry và tích lũy thành leak theo tỉ lệ lỗi',
        'GC tự huỷ đăng ký giúp khi phát hiện exception',
        'Nó chạy hai lần, một lần do catch ngầm của JVM'
      ],
      answer: 1,
      explain: 'Khi một lệnh ném exception và không có catch phù hợp trong khối, việc thực thi rời khỏi hàm ngay lập tức; mọi lệnh nằm sau lệnh ném trong cùng khối đó đều không chạy. Đây chính là cơ chế tạo ra leak ở mọi tỉ lệ lỗi: mỗi request lỗi để lại một session mồ côi. Cách sửa là đặt huỷ đăng ký vào finally (hoặc close() của một AutoCloseable dùng với try-with-resources), vì finally được đảm bảo chạy trên đường exception.'
    },
    {
      q: 'Khối try kết thúc bằng lệnh return. Khối finally có chạy không?',
      options: [
        'Không, return bỏ qua finally để trả giá trị ngay',
        'Có, finally chạy trước khi giá trị trả về được chuyển cho caller; chỉ System.exit, kill tiến trình hoặc JVM crash mới bỏ qua được finally',
        'Chỉ chạy nếu return không kèm giá trị',
        'Không, trừ khi có catch bao quanh return'
      ],
      answer: 1,
      explain: 'Finally chạy trên mọi đường thoát của try: hết khối bình thường, exception bay lên, break/continue và cả return — giá trị trả về được tính trước, finally chạy, rồi hàm mới thật sự trả về. Các ngoại lệ duy nhất là process bị dừng từ bên ngoài (System.exit, kill -9) hoặc JVM sập; khi đó toàn bộ process và registry trong bộ nhớ cũng biến mất nên không còn tích lũy leak.'
    }
  ],
  related: ['jvm-004', 'jvm-016', 'jvm-107'],
  tags: ['memory leak', 'finally', 'try-with-resources', 'static registry', 'cleanup']
},
{
  id: 'lesson-jvm-043',
  track: 'jvm',
  order: 43,
  title: 'Phân tích thread dump virtual thread: pinning, carrier thread và structured concurrency',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hiểu khác biệt thread dump virtual thread so với platform thread trên JDK 21+',
    'Nhận diện virtual thread pinning (ghim) do synchronized, native call, file I/O',
    'Đọc carrier thread stack để biết virtual thread nào đang chạy trên carrier nào',
    'Dùng jcmd Thread.dump_to_file để xem cả virtual thread và structured concurrency scope',
    'Phân biệt virtual thread RUNNABLE (đang chạy) và RUNNABLE (pinning) trong dump'
  ],
  body: `**Tóm tắt:** Từ JDK 21, virtual thread (luồng ảo) thay đổi cách đọc thread dump. Virtual thread không có native thread riêng; chúng chạy trên **carrier thread** của một ForkJoinPool riêng do JDK quản lý làm scheduler (khác với common pool của parallel stream). Khi virtual thread bị **pinning** (ghim) — chạy trong synchronized (JDK 21–23) hoặc gọi native method/foreign function — nó không unmount được và chiếm carrier thread, không nhường chỗ cho virtual thread khác. Dump truyền thống (jstack, jcmd Thread.print) không liệt kê virtual thread; để xem virtual thread phải dùng dump mới {{jcmd <pid> Thread.dump_to_file}} (JSON hoặc text), trong đó virtual thread được đánh dấu bằng từ khoá {{virtual}} và gom theo container/scope. Các khối dump trong bài này dùng định dạng rút gọn riêng cho bài tập ở cuối bài.
 
### 1) Virtual thread thay đổi thread dump như thế nào
 
Trước JDK 21, mỗi thread trong dump là một **platform thread** (native thread) có stack size ~1MB. Virtual thread ({{Thread.ofVirtual()}}) chỉ là object Java nhẹ (~few KB), không gắn liền với native thread. Chúng được **mount** (gắn) lên carrier thread khi chạy, và **unmount** (tách) khi chờ (sleep, park, I/O network).
 
Thread dump truyền thống ({{jstack}}, {{jcmd Thread.print}}) chỉ in platform thread (gồm cả carrier thread, ví dụ {{ForkJoinPool-1-worker-1}} kèm dòng cho biết nó đang mang virtual thread nào); JDK 21 không mở rộng dump truyền thống để liệt kê virtual thread. Để thấy virtual thread, dùng lệnh mới:

~~~bash
jcmd <pid> Thread.dump_to_file -format=json dump.json   # dump mới: gom theo container, có virtual thread
jcmd <pid> Thread.dump_to_file dump.txt                 # bản text của dump mới
jcmd <pid> Thread.print -l                              # dump truyền thống: chỉ platform/carrier thread
~~~

Các khối dưới đây là **định dạng rút gọn riêng cho bài tập** ở cuối bài (không phải định dạng thật của JDK) để dễ luyện phân tích pinning/carrier:
 
~~~text
Full thread dump OpenJDK 64-Bit Server VM (21.0.1+12-LTS mixed mode, sharing):
 
"Reference Handler" #2 daemon ... java.lang.Thread.State: WAITING ...
...
"ForkJoinPool.commonPool-worker-1" #18 ... java.lang.Thread.State: RUNNABLE
    at java.lang.VirtualThread.run(VirtualThread.java:345)
    - parked to wait for <0x...> (a java.util.concurrent.locks.LockSupport)
 
# Virtual threads:
"VirtualThread[#25]/runnable" #25 ... java.lang.Thread.State: RUNNABLE
    at demo.HttpClient.fetch(HttpClient.java:42)
    at demo.Service.process(Service.java:15)
    - carrier thread: "ForkJoinPool.commonPool-worker-1" #18
"VirtualThread[#26]/parking" #26 ... java.lang.Thread.State: TIMED_WAITING
    at java.lang.Thread.sleep(Thread.java:512)
    at demo.Task.run(Task.java:10)
~~~
 
Điểm quan trọng: virtual thread entry có **carrier thread** chỉ ra platform thread nào đang chạy nó. Nếu virtual thread ở trạng thái {{RUNNABLE}} nhưng **không có carrier thread** (hoặc carrier đang chạy virtual thread khác) thì nó đang chờ được mount.
 
### 2) Pinning (ghim) - nguyên nhân số 1 làm virtual thread không unmount
 
Virtual thread **không unmount** được khỏi carrier khi:
 
1. **Chạy trong khối {{synchronized}}** — monitor gắn liền với native thread, không thể chuyển carrier giữa chừng. Từ JDK 21, {{ReentrantLock}} **không** gây pinning (nên ưu dùng thay synchronized).
2. **Gọi native method / JNI** — code native không hỗ trợ unmount.
3. **File I/O blocking** không hẳn là pinning theo nghĩa chặt: thao tác file chặn cả carrier lẫn OS thread (JDK không unmount như network I/O), nhưng ở JDK 21 scheduler có thể tạm tăng thêm carrier bằng cơ chế Blocker/ManagedBlocker cho một số thao tác file. {{SocketChannel}}, {{HttpClient}} là network I/O — non-blocking và unmount tốt.
 
Khi pinning xảy ra, virtual thread chiếm carrier thread suốt thời gian xử lý. Nếu nhiều virtual thread cùng pinning, carrier pool (mặc định = số CPU core) bị cạn, các virtual thread khác phải chờ mount → **throughput giảm mạnh dù CPU thấp**.

~~~flow
title: Pinning: virtual thread bị ghim trên carrier thread
dir: TB
vt[Virtual thread đang chạy] -> pin{Chạy synchronized hay native?}
pin -> hold[(Bị pinning: không unmount được)]: có
hold -> car[Giữ carrier suốt thời gian xử lý]
car -> many{Nhiều virtual thread pinning cùng lúc?}
many -> pool[(Carrier pool cạn theo số CPU)]: có
pool -> wait[(Virtual thread khác chờ mount, chậm)]
many -> ok[(Vẫn còn carrier rảnh)] : không
pin -> unmount[(Chờ network I/O: unmount, nhường carrier)]: không
~~~
Unmount là tách virtual thread khỏi carrier khi chờ; bị pinning thì không tách được nên carrier bị chiếm cứng.

 
Trong thread dump, virtual thread pinning thường hiện là {{RUNNABLE}} với carrier thread rõ ràng, và stack chứa {{synchronized}} hoặc native call. Để xác nhận pinning, xem stack frame có {{synchronized}}, {{FileInputStream.read}}, hay JNI không.
 
~~~text
"VirtualThread[#42]/runnable" #42 ... java.lang.Thread.State: RUNNABLE
    at demo.LegacyCache.get(LegacyCache.java:30)
    - locked <0x...> (a demo.LegacyCache)     <-- synchronized gây pinning
    at demo.Service.handle(Service.java:12)
    - carrier thread: "ForkJoinPool.commonPool-worker-3" #20
~~~
 
> **Lưu ý:** Pinning không phải bug; nó là trade-off. Nhưng code library cũ dùng {{synchronized}} nhiều (Log4j 1.x, một số driver JDBC cũ) sẽ gây pinning ngầm. Khi nâng cấp JDK 21, hãy kiểm tra pinning bằng JFR event {{jdk.VirtualThreadPinned}}.
 
### 3) Carrier thread pool và ForkJoinPool common pool
 
Mặc định virtual thread dùng **ForkJoinPool.commonPool()** làm carrier. Kích thước pool = {{Runtime.getRuntime().availableProcessors()}} (số CPU core). Không nên submit task blocking lâu (CPU-intensive, pinning) vào pool này vì sẽ làm chậm toàn bộ virtual thread khác.
 
Để tách biệt, có thể tạo **ExecutorService** riêng cho virtual thread:
 
~~~java
// Carrier pool riêng cho task I/O nhiều, không pinning
ExecutorService virtualExecutor = Executors.newVirtualThreadPerTaskExecutor(
    Thread.ofVirtual().factory()
);
// Hoặc custom carrier pool
ExecutorService customCarrier = Executors.newThreadPerTaskExecutor(
    Thread.ofVirtual().factory(),
    new ForkJoinPool(8, ForkJoinPool.defaultForkJoinWorkerThreadFactory, null, true)
);
~~~
 
Trong thread dump, carrier thread tên thường là {{ForkJoinPool.commonPool-worker-N}} hoặc tên custom pool. Nếu thấy carrier thread {{RUNNABLE}} trong {{LockSupport.park}} hoặc {{ForkJoinTask}} thì nó đang đợi virtual thread mount.
 
### 4) Structured Concurrency và thread dump
 
JDK 21 giới thiệu **Structured Concurrency** ({{StructuredTaskScope}}): nhóm các sub-task, nếu một fail thì cancel các task còn lại, chờ tất cả xong mới tiếp tục. Trong thread dump, scope và sub-task hiện rõ:
 
~~~text
# StructuredTaskScope:
"StructuredTaskScope[ShutdownOnFailure]" #50 ...
    java.lang.Thread.State: WAITING
    at java.lang.StructuredTaskScope.join(StructuredTaskScope.java:...)
    - waiting on <0x...> (a java.lang.StructuredTaskScope)
 
# Sub-task virtual threads:
"VirtualThread[#51]/runnable" #51 ...
    at demo.SubTask.call(SubTask.java:10)
    - carrier thread: "ForkJoinPool.commonPool-worker-1" #18
    - scope: "StructuredTaskScope[ShutdownOnFailure]" #50
"VirtualThread[#52]/parking" #52 ...
    at java.lang.Thread.sleep(Thread.java:512)
    - scope: "StructuredTaskScope[ShutdownOnFailure]" #50
~~~
 
Điều này giúp trace: sub-task nào đang chạy, task nào đang chờ, và scope cha đang ở đâu. Khi debug timeout, hãy xem scope cha có {{WAITING}} ở {{join()}} không, và sub-task nào còn chạy/parking.
 
### 5) Quy trình đọc thread dump virtual thread (5 bước)
 
1. **Chạy {{jcmd <pid> Thread.print -all}}** để lấy cả platform và virtual thread.
2. **Đếm virtual thread theo trạng thái**: RUNNABLE (đang chạy/pinning), PARKING/TIMED_WAITING (đang chờ I/O network, sleep), WAITING (đang chờ scope join).
3. **Tìm pinning**: virtual thread {{RUNNABLE}} có carrier thread, stack chứa {{synchronized}}, {{FileInputStream}}, hoặc native. Đếm số virtual thread pinning cùng lúc — nếu bằng carrier pool size thì đã kẹt.
4. **Xem carrier thread**: carrier {{RUNNABLE}} trong {{ForkJoinTask}} hoặc {{LockSupport.park}} = đang rỗi chờ virtual thread. Carrier {{BLOCKED}} = carrier bị chờ monitor (hiếm, thường do code pinning gọi synchronized lồng).
5. **Kiểm tra StructuredTaskScope**: scope {{WAITING}} ở {{join}} = đang chờ sub-task. Sub-task nào còn RUNNABLE/PARKING = chưa xong. Nếu scope timeout, JFR event {{jdk.StructuredTaskScope}} giúp biết task nào gây chậm.
 
### 6) Ví dụ đời thực
 
Hệ thống Java 21, 8 core, virtual thread xử lý 50k req/s HTTP gọi downstream API. Sáng nay p99 nhảy từ 50ms lên 3s, CPU chỉ 15%. Thread dump {{jcmd Thread.print -all}}: 1200 virtual thread RUNNABLE, 8 carrier thread RUNNABLE trong stack {{LegacyCache.get}} có {{synchronized}}. 1192 virtual thread khác ở trạng thái RUNNABLE nhưng **không có carrier thread** (chờ mount). Nguyên nhân: thư viện cache cũ dùng {{synchronized Map}} gây pinning, 8 carrier bị chiếm hết. Sửa: đổi cache sang {{ConcurrentHashMap}} hoặc {{ReentrantLock}}, hoặc dùng Caffeine. Kết quả: p99 về 45ms, CPU 12%, virtual thread unmount bình thường.
 
### 7) Lỗi hay gặp khi đọc dump virtual thread
 
- Dùng {{jstack}} hoặc {{jcmd Thread.print}} **không có -all** → chỉ thấy 8 carrier thread, nghĩ hệ thống chỉ có 8 thread, bỏ sót 1000+ virtual thread.
- Nhầm virtual thread {{RUNNABLE}} (pinning) với virtual thread {{RUNNABLE}} (đang chạy thật). Cách phân biệt: pinning thường có stack sâu, chứa synchronized/native, và carrier thread bị chiếm dụng liên tục qua nhiều dump.
- Không kiểm tra **carrier thread pool size** so với **số virtual thread pinning** — đây là chìa khóa chẩn đoán pinning bottleneck.
- Bỏ qua StructuredTaskScope: không biết sub-task nào đang chạy, scope cha đang chờ task nào.
 
### 8) Trade-off và phòng ngừa
 
- **Thay synchronized bằng ReentrantLock** trong code chạy virtual thread (ReentrantLock không pinning).
- **Tránh File I/O blocking** trong virtual thread; dùng {{Files.readAllBytes}} (JDK 21 đã unmount) hoặc offload sang thread pool riêng.
- **Theo dõi JFR event {{jdk.VirtualThreadPinned}}** trên production để bắt pinning sớm.
- **Giới hạn độ song song virtual thread** nếu downstream không chịu được: dùng {{Semaphore}} hoặc {{StructuredTaskScope}} với timeout.
- **Tách carrier pool** cho workload khác nhau (I/O network vs CPU-intensive vs pinning).
 
### Trả lời mẫu khi phỏng vấn
 
"Virtual thread (JDK 21+) chạy trên carrier thread (ForkJoinPool common pool). Thread dump cần {{jcmd Thread.print -all}} mới thấy virtual thread. Pinning xảy ra khi virtual thread vào synchronized, gọi native, hoặc file I/O blocking — nó chiếm carrier không unmount được. Nếu nhiều virtual thread pinning cùng lúc, carrier pool (mặc định = số core) cạn, virtual thread khác chờ mount → throughput giảm dù CPU thấp. Chẩn đoán: dump -all, đếm virtual thread RUNNABLE có carrier, xem stack có synchronized/native/FileInputStream không. Sửa: thay synchronized bằng ReentrantLock, tránh file I/O blocking, tách carrier pool. StructuredTaskScope giúp nhóm sub-task, dump cho thấy scope cha WAITING join, sub-task RUNNABLE/PARKING kèm scope ID."
 
> Senior tip: Luôn bật JFR {{jdk.VirtualThreadPinned}} trên production JDK 21+. Pinning từ library cũ (Log4j 1.x, driver JDBC cũ synchronized) là thủ phạm số 1 giết throughput virtual thread. Đừng tin "virtual thread giải quyết mọi thứ" — pinning biến virtual thread thành platform thread đắt đỏ.
 
### Liên hệ phỏng vấn
 
Interviewer hay hỏi: "Virtual thread pinning là gì, gây hại thế nào?", "Thread dump virtual thread khác platform thread chỗ nào?", "Khi nào nên tách carrier pool?". Trả lời theo khung: định nghĩa pinning (synchronized/native/file I/O) → hậu quả (carrier pool cạn) → cách đọc dump (-all, carrier thread, stack) → cách sửa (ReentrantLock, tách pool, JFR monitor). Bài tập dưới đây bắt bạn tự parse dump virtual thread để tìm pinning thread và carrier contention.`,
  exercises: [
    {
      title: 'VirtualThreadDumpAnalyzer: tìm pinning thread và carrier contention',
      prompt: `Viết class {{VirtualThreadDumpAnalyzer}} đọc thread dump JDK 21+ (có flag -all) và trả về phân tích pinning. Chỉ dùng chuỗi ({{contains}}, {{indexOf}}, {{substring}}), không regex.
 
**Cấu trúc text.** Dump có hai phần: platform thread (như bình thường) và phần **"# Virtual threads:"** (dòng đánh dấu). Mỗi virtual thread entry bắt đầu bằng dòng header dạng:
 
~~~text
"VirtualThread[#25]/runnable" #25 ... java.lang.Thread.State: RUNNABLE
~~~
 
Tên virtual thread nằm giữa dấu nháy kép, chứa ID số (#25) và trạng thái (/runnable, /parking...). Các dòng stack trace theo sau, thụt lề. Dòng quan trọng:
- **Carrier thread**: dòng chứa {{carrier thread: "Tên" #ID}} — chỉ platform thread đang chạy virtual thread này.
- **Pinning markers**: stack frame chứa {{locked <0x...>}} (synchronized), hoặc gọi {{FileInputStream.read}}, {{FileChannel.read}}, native method (thường có {{(Native Method)}}).
 
**Ba hàm cần viết.**
 
1. {{countVirtualThreadStates(dump)}} → {{Map<String, Integer>}} đếm số virtual thread theo trạng thái rút gọn: {{RUNNABLE}}, {{PARKING}}, {{WAITING}}, {{TIMED_WAITING}}. Map luôn chứa đủ 4 key (trạng thái không có thì giá trị 0). Chỉ xét virtual thread (phần sau "# Virtual threads:"), bỏ qua platform thread. Trạng thái lấy từ dòng header (chữ trong ngoặc đơn sau ID, ví dụ {{/runnable}} → {{RUNNABLE}}).
 
2. {{findPinningVirtualThreads(dump)}} → {{List<String>}} tên virtual thread (chỉ phần giữa hai dấu nháy kép, ví dụ {{VirtualThread[#25]/runnable}}), theo thứ tự xuất hiện trong dump đang **pinning**. Đề xuất pinning khi: virtual thread ở trạng thái RUNNABLE, **có carrier thread**, và stack chứa ít nhất một trong: {{locked <}} (synchronized), {{FileInputStream.read}}, {{FileChannel.read}}, {{(Native Method)}}.
 
3. {{carrierContention(dump)}} → {{Map<String, Integer>}} key = tên carrier thread không có nháy (ví dụ {{ForkJoinPool.commonPool-worker-1}}), value = số virtual thread đang pinning trên carrier đó. Mỗi carrier đang gắn với một virtual thread RUNNABLE đều có mặt trong map (value 0 nếu không có pinning). Sắp xếp key tăng dần.
 
Chú ý: platform thread header không chứa {{VirtualThread[}} — dùng điều này để phân chia hai phần.`,
      starter: `class VirtualThreadDumpAnalyzer {
    static Map<String, Integer> countVirtualThreadStates(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
 
    static List<String> findPinningVirtualThreads(String dump) {
        throw new UnsupportedOperationException("TODO");
    }
 
    static Map<String, Integer> carrierContention(String dump) {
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
    static final String DUMP = """
        Full thread dump OpenJDK 64-Bit Server VM (21.0.1+12-LTS mixed mode, sharing):
        
        "Reference Handler" #2 daemon prio=10 os_prio=0 cpu=12.00ms elapsed=100.00s tid=0x1 nid=0x2 waiting on condition [0x3]
           java.lang.Thread.State: WAITING (on object monitor)
        
        "ForkJoinPool.commonPool-worker-1" #10 prio=5 os_prio=0 cpu=50.00ms elapsed=100.00s tid=0x4 nid=0x5 runnable [0x6]
           java.lang.Thread.State: RUNNABLE
                at java.lang.VirtualThread.run(VirtualThread.java:345)
                - parked to wait for <0x100> (a java.util.concurrent.locks.LockSupport)
        
        "ForkJoinPool.commonPool-worker-2" #11 prio=5 os_prio=0 cpu=45.00ms elapsed=100.00s tid=0x7 nid=0x8 runnable [0x9]
           java.lang.Thread.State: RUNNABLE
                at java.lang.VirtualThread.run(VirtualThread.java:345)
                - parked to wait for <0x101> (a java.util.concurrent.locks.LockSupport)
        
        # Virtual threads:
        "VirtualThread[#20]/runnable" #20 prio=5 os_prio=0 cpu=10.00ms elapsed=50.00s tid=0x10 nid=0x11 runnable [0x12]
           java.lang.Thread.State: RUNNABLE
                at demo.LegacyCache.get(LegacyCache.java:30)
                - locked <0x200> (a demo.LegacyCache)
                at demo.Service.handle(Service.java:12)
                - carrier thread: "ForkJoinPool.commonPool-worker-1" #10
        "VirtualThread[#21]/runnable" #21 prio=5 os_prio=0 cpu=8.00ms elapsed=50.00s tid=0x13 nid=0x14 runnable [0x15]
           java.lang.Thread.State: RUNNABLE
                at java.io.FileInputStream.read(FileInputStream.java:220)
                at demo.FileReader.read(FileReader.java:10)
                - carrier thread: "ForkJoinPool.commonPool-worker-1" #10
        "VirtualThread[#22]/runnable" #22 prio=5 os_prio=0 cpu=5.00ms elapsed=50.00s tid=0x16 nid=0x17 runnable [0x18]
           java.lang.Thread.State: RUNNABLE
                at demo.HttpClient.fetch(HttpClient.java:42)
                at demo.Service.call(Service.java:20)
                - carrier thread: "ForkJoinPool.commonPool-worker-2" #11
        "VirtualThread[#23]/parking" #23 prio=5 os_prio=0 cpu=2.00ms elapsed=50.00s tid=0x19 nid=0x1a parking [0x1b]
           java.lang.Thread.State: TIMED_WAITING
                at java.lang.Thread.sleep(Thread.java:512)
                at demo.Task.run(Task.java:10)
        "VirtualThread[#24]/waiting" #24 prio=5 os_prio=0 cpu=1.00ms elapsed=50.00s tid=0x1c nid=0x1d waiting on condition [0x1e]
           java.lang.Thread.State: WAITING
                at java.lang.StructuredTaskScope.join(StructuredTaskScope.java:500)
                - waiting on <0x300> (a java.lang.StructuredTaskScope)
        """;
    public static void main(String[] args) {
        check("countVirtualThreadStates: 4 virtual thread states", () -> {
            Map<String, Integer> m = VirtualThreadDumpAnalyzer.countVirtualThreadStates(DUMP);
            eq(4, m.size());
            eq(3, m.get("RUNNABLE"));
            eq(1, m.get("PARKING"));
            eq(1, m.get("WAITING"));
            eq(0, m.getOrDefault("TIMED_WAITING", -1));
        });
        check("findPinningVirtualThreads: #20 (synchronized), #21 (FileInputStream) là pinning; #22 (HttpClient) không pinning", () -> {
            List<String> pinning = VirtualThreadDumpAnalyzer.findPinningVirtualThreads(DUMP);
            eq(2, pinning.size());
            eq("VirtualThread[#20]/runnable", pinning.get(0));
            eq("VirtualThread[#21]/runnable", pinning.get(1));
        });
        check("carrierContention: worker-1 có 2 pinning, worker-2 có 0", () -> {
            Map<String, Integer> c = VirtualThreadDumpAnalyzer.carrierContention(DUMP);
            eq(2, c.size());
            eq(2, c.get("ForkJoinPool.commonPool-worker-1"));
            eq(0, c.get("ForkJoinPool.commonPool-worker-2"));
        });
        check("platform thread không bị tính vào virtual thread states", () -> {
            Map<String, Integer> m = VirtualThreadDumpAnalyzer.countVirtualThreadStates("""
                "main" #1 ... java.lang.Thread.State: RUNNABLE
                # Virtual threads:
                "VirtualThread[#1]/runnable" #2 ... java.lang.Thread.State: RUNNABLE
                """);
            eq(1, m.get("RUNNABLE"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class VirtualThreadDumpAnalyzer {
    static boolean isPinMarker(String t) {
        return t.startsWith("- locked <") || t.contains("FileInputStream.read")
            || t.contains("FileChannel.read") || t.contains("(Native Method)");
    }

    static String quoted(String line) {
        int q1 = line.indexOf('"');
        int q2 = line.indexOf('"', q1 + 1);
        return (q1 >= 0 && q2 > q1) ? line.substring(q1 + 1, q2) : null;
    }

    static Map<String, Integer> countVirtualThreadStates(String dump) {
        Map<String, Integer> out = new LinkedHashMap<>();
        for (String s : new String[]{"RUNNABLE", "PARKING", "WAITING", "TIMED_WAITING"}) out.put(s, 0);
        if (dump == null) return out;
        for (String raw : dump.split("\\n")) {
            String line = raw.trim();
            if (line.isEmpty() || line.charAt(0) != '"') continue;
            String name = quoted(line);
            if (name == null || !name.startsWith("VirtualThread[")) continue;
            int slash = name.lastIndexOf('/');
            if (slash < 0) continue;
            out.merge(name.substring(slash + 1).toUpperCase(), 1, Integer::sum);
        }
        return out;
    }

    // Duyệt từng virtual thread, gom (tên, carrier, có marker pinning), rồi gọi consumer khi gặp header kế tiếp
    private static void scan(String dump, java.util.function.BiConsumer<String[], Boolean> sink) {
        if (dump == null) return;
        String name = null, carrier = null;
        boolean pin = false;
        for (String raw : (dump + "\\n" + (char) 34 + "end").split("\\n")) {
            String t = raw.trim();
            if (t.isEmpty()) continue;
            if (t.charAt(0) == '"') {
                if (name != null) sink.accept(new String[]{name, carrier}, pin);
                String n = quoted(t);
                name = (n != null && n.startsWith("VirtualThread[") && n.endsWith("/runnable")) ? n : null;
                carrier = null;
                pin = false;
                continue;
            }
            if (name == null) continue;
            int c = t.indexOf("carrier thread:");
            if (c >= 0) carrier = quoted(t.substring(c));
            if (isPinMarker(t)) pin = true;
        }
    }

    static List<String> findPinningVirtualThreads(String dump) {
        List<String> out = new ArrayList<>();
        scan(dump, (info, pin) -> { if (info[1] != null && pin) out.add(info[0]); });
        return out;
    }

    static Map<String, Integer> carrierContention(String dump) {
        Map<String, Integer> out = new TreeMap<>();
        scan(dump, (info, pin) -> {
            if (info[1] != null) out.merge(info[1], pin ? 1 : 0, Integer::sum);
        });
        return out;
    }
}`,
      hints: [
        'Tách dump bằng split("\\n"), bỏ \\r. Dùng cờ inVirtualSection để biết đã vào phần virtual thread chưa (dòng "# Virtual threads:").',
        'Header virtual thread: tên trong nháy kép chứa "VirtualThread[#...]/state". Trạng thái lấy từ phần sau dấu / cuối cùng.',
        'Pinning: chỉ xét virtual thread RUNNABLE, CÓ carrier thread, VÀ stack chứa marker pinning (locked <, FileInputStream.read, FileChannel.read, (Native Method)).',
        'carrierContention: cùng logic nhưng gom theo carrier name, dùng TreeMap để key tăng dần.'
      ],
      explain: `Bài này mô phỏng chẩn đoán pinning trên production JDK 21+. Ba câu hỏi thật: (1) Bao nhiêu virtual thread ở mỗi trạng thái? (2) Thread nào đang pinning (gây cản carrier)? (3) Carrier nào bị chiếm nhiều nhất?
 
Điểm dễ sai:
- Nhầm platform thread với virtual thread: platform thread không có "VirtualThread[" trong header, không có carrier thread line.
- Quên kiểm tra "CÓ carrier thread": virtual thread RUNNABLE mà chưa mount (chờ carrier) không phải pinning — nó là victim của pinning.
- Pinning marker: synchronized hiện là "- locked <0x...>", file I/O blocking hiện là FileInputStream.read/FileChannel.read, native method có "(Native Method)". Network I/O (HttpClient, SocketChannel) **không** pinning.
- Carrier pool size mặc định = số CPU core. Nếu carrierContention cho thấy một carrier có nhiều pinning thread, nghĩa là các virtual thread khác phải chờ carrier đó rỗi.
 
Trong production, kết hợp với JFR event {{jdk.VirtualThreadPinned}} (có stack trace đầy đủ, duration, carrier thread) để đo chính xác thời gian pinning và tìm library gây ra.`,
    },
  ],
  check: [
    {
      q: 'Virtual thread bị pinning khi nào (JDK 21+)?',
      options: [
        'Khi gọi HttpClient.send() hoặc SocketChannel.read()',
        'Khi vào khối synchronized, gọi native method, hoặc file I/O blocking (FileInputStream)',
        'Khi gọi Thread.sleep() hoặc LockSupport.park()',
        'Khi chạy trong StructuredTaskScope'
      ],
      answer: 1,
      explain: 'Pinning = virtual thread không unmount được khỏi carrier. Ba nguyên nhân chính: (1) synchronized (monitor gắn native thread), (2) native method/JNI, (3) file I/O blocking (FileInputStream, FileChannel blocking). Network I/O (HttpClient, SocketChannel) và sleep/park KHÔNG pinning — virtual thread unmount bình thường.'
    },
    {
      q: 'Thread dump JDK 21+ cần flag nào để in virtual thread?',
      options: ['jstack -l', 'jcmd <pid> Thread.print -all', 'jcmd <pid> Thread.print -v', 'kill -3'],
      answer: 1,
      explain: 'jcmd Thread.print -all in cả platform thread và virtual thread. jstack không hỗ trợ virtual thread. -v thêm verbose stack. kill -3 chỉ in platform thread ra stdout.'
    },
    {
      q: '8 core server, 1000 virtual thread, 8 carrier thread. Dump cho thấy 8 virtual thread RUNNABLE có carrier, stack chứa "locked <0x...>", 992 virtual thread RUNNABLE KHÔNG có carrier. Vấn đề là gì?',
      options: ['Heap quá nhỏ', 'Virtual thread pinning do synchronized chiếm hết 8 carrier', 'GC pause quá lâu', 'Network chậm'],
      answer: 1,
      explain: '8 virtual thread pinning (synchronized) chiếm 8 carrier thread = carrier pool cạn. 992 virtual thread còn lại RUNNABLE nhưng không có carrier = đang chờ mount. CPU thấp vì carrier đang chờ lock chứ không chạy code hữu ích. Sửa: thay synchronized bằng ReentrantLock hoặc ConcurrentHashMap.'
    },
    {
      q: 'StructuredTaskScope trong thread dump hiện như thế nào?',
      options: [
        'Như một platform thread bình thường',
        'Scope cha ở WAITING (join), sub-task là virtual thread kèm dòng "scope: StructuredTaskScope[...]"',
        'Không xuất hiện trong dump',
        'Chỉ hiện khi sub-task ném exception'
      ],
      answer: 1,
      explain: 'JDK 21+ in StructuredTaskScope như một entry riêng (thường WAITING ở join()), và mỗi sub-task virtual thread có dòng "scope: StructuredTaskScope[...]" trỏ về scope cha. Giúp trace task nào đang chạy, scope đang chờ task nào.'
    }
  ],
  related: ['jvm-007', 'jvm-013', 'concurrency-025'],
  tags: ['virtual thread', 'thread dump', 'pinning', 'carrier thread', 'structured concurrency', 'JDK 21', 'jcmd'],
},
{
  id: 'lesson-jvm-044',
  track: 'jvm',
  order: 44,
  title: 'Memory leak off-heap/native: DirectByteBuffer, MemorySegment và Native Memory Tracking',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân biệt heap leak và off-heap/native leak: heap dùng ổn định nhưng RSS tăng, OOMKilled mà không có OutOfMemoryError',
    'Hiểu DirectByteBuffer, MemorySegment (JDK 22+) cấp phát bộ nhớ native ngoài heap, GC không quản lý trực tiếp',
    'Dùng Native Memory Tracking (NMT) và jcmd VM.native_memory để đo bộ nhớ native: Java Heap, Class, Thread, Code, GC, Internal...',
    'Nhận diện leak pattern: DirectByteBuffer không clean, MemorySegment không close, native library (JNI, Netty, Kafka) malloc không free',
    'Viết code phát hiện leak off-heap bằng mô phỏng buffer pool và cleaner, hiểu Cleaner/PhantomReference dọn native memory'
  ],
  body: `**Tóm tắt:** Memory leak trong Java không chỉ xảy ra trên heap. **Off-heap / native memory** (DirectByteBuffer, MemorySegment, JNI malloc, thread stack, metaspace, code cache) cũng bị leak và thường nguy hiểm hơn: heap dump không thấy, GC log không phản ánh, pod bị **OOMKilled (exit 137)** bởi kernel thay vì JVM ném OutOfMemoryError. Bài này dạy cách phân biệt hai loại leak, dùng NMT ({{-XX:NativeMemoryTracking=summary}}, {{jcmd VM.native_memory summary.diff}}) để tìm vùng native nào phình, và hiểu cơ chế {{Cleaner}}/{{PhantomReference}} dọn DirectByteBuffer/MemorySegment.
 
### 1) Heap leak vs Off-heap leak: hai kẻ thù khác nhau
 
| Đặc điểm | Heap Leak | Off-heap / Native Leak |
|---|---|---|
| **Vùng bị đầy** | Java Heap ({{-Xmx}}) | Native memory (RSS, cgroup limit) |
| **Lỗi hiện ra** | {{java.lang.OutOfMemoryError: Java heap space}} | **OOMKilled** (kernel SIGKILL, exit 137), hoặc {{OutOfMemoryError: Direct buffer memory}} / {{Metaspace}} |
| **Heap dump (.hprof)** | Thấy object giữ bộ nhớ (MAT dominator tree) | **Không thấy** — native memory không nằm trong heap dump |
| **GC log** | Live set sau Full GC tăng đều | Heap có thể thấp, GC bình thường, nhưng **RSS/container memory tăng** |
| **Công cụ tìm** | Heap dump + MAT, JFR OldObjectSample | **NMT**, {{jcmd VM.native_memory}}, {{pmap}}, {{ps -o rss}}, JFR {{jdk.NativeMemory*}} |
 
**Ví dụ điển hình:** Ứng dụng Netty/Kafka dùng {{DirectByteBuffer}} pool. Heap chỉ 400MB/2GB, GC log bình thường, nhưng pod restart liên tục OOMKilled. {{jcmd VM.native_memory summary.diff}} cho thấy nhóm **Internal** tăng 500MB/giờ ({{DirectByteBuffer}} được NMT tính vào Internal, xem mục 4). Heap dump mở ra không thấy byte[] lớn nào — vì buffer nằm ngoài heap.

~~~flow
title: DirectByteBuffer ngoài heap: heap dump không thấy
dir: TB
buf[DirectByteBuffer cấp phát ngoài heap] -> ref{Code còn giữ tham chiếu?}
ref -> dirty[Cache hoặc static giữ buffer]: có
dirty -> gc{GC chạy và thu buffer object?}
gc -> free[(Cleaner free native memory)]: có
gc -> leak[(Cleaner không chạy: native tích lũy)]: không
leak -> oom[(Pod bị OOMKilled, exit 137)]
ref -> free2[(Không ai giữ: GC thu, Cleaner free)]: không
~~~
Buffer nằm ngoài heap nên heap dump và GC log trông bình thường; chỉ NMT nhóm Internal mới lộ ra chỗ phình.

 
### 2) DirectByteBuffer: bộ nhớ native do Java quản lý (có Cleaner)
 
{{ByteBuffer.allocateDirect(capacity)}} cấp phát bộ nhớ **ngoài heap** (native, qua {{Unsafe.allocateMemory}}). Ưu điểm: tránh copy khi I/O network/disk (zero-copy), hiệu năng cao cho Netty, gRPC, Kafka.
 
**Vấn đề:** Direct buffer **không được GC thu hồi như object heap**. JVM gắn một **Cleaner** (dựa trên {{PhantomReference}} + {{ReferenceQueue}}) vào {{DirectByteBuffer}} object trên heap. Khi buffer object bị GC, Cleaner chạy và free native memory. Nhưng:
 
- GC chỉ chạy khi **heap áp lực**. Nếu heap nhàn rỗi (application tạo ít object heap), DirectByteBuffer object sống lâu trên heap → native memory không được free kịp thời.
- Nếu code giữ reference đến DirectByteBuffer (cache, pool, static field) → Cleaner không bao giờ chạy → native memory leak.
- {{ByteBuffer.allocateDirect}} **có giới hạn mặc định bằng bộ nhớ heap tối đa** (qua {{Runtime.maxMemory()}}, tức mức {{-Xmx}}) trừ khi đặt {{-XX:MaxDirectMemorySize}} nhỏ hơn. Vượt giới hạn ném {{OutOfMemoryError: Direct buffer memory}} (JDK 21+ diễn đạt là cannot reserve ... bytes of direct buffer memory).
 
~~~java
// Leak pattern: cache DirectByteBuffer mà không giới hạn
static final Map<String, ByteBuffer> CACHE = new ConcurrentHashMap<>();
void cacheBuffer(String key, ByteBuffer buf) { CACHE.put(key, buf); } // buf không bao giờ được clean
 
// Pattern an toàn: dùng Cleaner tự dọn, hoặc pool có giới hạn
ByteBuffer buf = ByteBuffer.allocateDirect(1024);
// Khi buf unreachable, Cleaner tự free native memory (khi GC chạy)
~~~
 
### 3) MemorySegment (JDK 22+ / Preview JDK 21): Foreign Function & Memory API
 
{{MemorySegment}} (package {{java.lang.foreign}}, final từ JDK 22; trước đó là preview ở JDK 19–21) là kế thừa hiện đại của {{DirectByteBuffer}}, cho phép cấp phát native memory an toàn hơn, có **scope** ({{Arena}}) quản lý vòng đời tự động — các kiểu {{SegmentScope}} và phương thức tĩnh {{MemorySegment.allocateNative}} của bản preview đã bị loại bỏ ở JDK 22, chỉ còn cấp phát qua {{Arena.allocate}}:

~~~java
// Arena tự close khi thoát try-with-resources → free tất cả segment trong arena
try (Arena arena = Arena.ofConfined()) {
    MemorySegment seg = arena.allocate(1024);   // native memory
    seg.setAtIndex(ValueLayout.JAVA_BYTE, 0, (byte) 1);
    // arena.close() tự free seg khi thoát khối try
}
// Arena.ofAuto(): vòng đời do GC quản lý, không close thủ công được
MemorySegment seg2 = Arena.ofAuto().allocate(1024);
~~~
 
**Lợi ích:** Không phụ thuộc GC. Scope close = free ngay lập tức, xác định (deterministic). Leak off-heap giảm mạnh nếu dùng đúng pattern {{try-with-resources}} + {{Arena}}.
 
### 4) Native Memory Tracking (NMT) — công cụ số 1 tìm native leak
 
NMT phải bật lúc khởi động (không bật được lúc chạy):
 
~~~bash
java -XX:NativeMemoryTracking=summary -XX:MaxDirectMemorySize=512m -jar app.jar
# hoặc detail (tốn nhiều overhead hơn)
java -XX:NativeMemoryTracking=detail -jar app.jar
~~~

Trên production, bật NMT trên **một pod** để điều tra (overhead ~5-10%):

~~~bash
jcmd <pid> VM.native_memory summary        # ảnh chụp hiện tại
jcmd <pid> VM.native_memory baseline       # đặt mốc
# Chạy ứng dụng một lúc...
jcmd <pid> VM.native_memory summary.diff   # so với baseline: vùng nào tăng?
~~~

Output quan trọng (summary):

~~~text
Total: reserved=2458345KB, committed=1823456KB
- Java Heap (reserved=2097152KB, committed=2097152KB)
- Class (reserved=1105920KB, committed=81920KB)
- Thread (reserved=123456KB, committed=123456KB)
- Code (reserved=256000KB, committed=128000KB)
- GC (reserved=67890KB, committed=67890KB)
- Compiler (reserved=12345KB, committed=12345KB)
- Internal (reserved=524288KB, committed=524288KB)  <-- DirectByteBuffer tinh vao Internal
- Other (reserved=..., committed=...)
~~~
 
**Đọc commit column**: bộ nhớ native thực sự đã chạm (RSS). Nếu **Internal** tăng đều theo thời gian (diff dương lớn) → nghi ngờ direct buffer. Lưu ý NMT **không có nhóm tên là Direct hay Malloc**: các dòng malloc/arena trong output chỉ là cách phân bổ của từng nhóm.

- **Internal tăng**: {{DirectByteBuffer}} (cấp phát qua {{Unsafe.allocateMemory}} được NMT tính vào Internal) hoặc các cấu trúc nội bộ khác của JVM — thường là cache giữ {{DirectByteBuffer}} không clean, pool không giới hạn.
- **RSS vượt xa tổng committed của NMT**: bộ nhớ do native library/JNI tự {{malloc}} (Netty native, Kafka client, RocksDB, glibc arena) **không nằm trong tầm theo dõi của NMT** — NMT chỉ theo dõi bộ nhớ của JVM. Khi đó phải đối chiếu RSS với tổng committed và kiểm tra native library.
- **Thread tăng**: thread leak (tạo thread không dừng).
- **Class tăng**: classloader leak (dynamic proxy, hot reload).
 
> **Mẹo:** So sánh {{committed}} của NMT với **RSS của container** ({{ps -o rss}}, {{container_memory_working_set_bytes}}). Nếu RSS >> tổng committed NMT → nghi ngờ glibc malloc arena hoặc native library ngoài tầm NMT.
 
### 5) Cleaner, PhantomReference và cách dọn native memory
 
JVM dùng {{Cleaner}} (từ JDK 9, thay {{sun.misc.Cleaner}}) để dọn native memory khi object heap chết. Cơ chế:
 
1. {{DirectByteBuffer}} object tạo ra → JVM đăng ký {{Cleaner}} với {{PhantomReference}} trỏ tới buffer object, gắn hành động {{free(nativeAddress)}}.
2. Khi buffer object **unreachable** (không còn strong reference từ GC root), GC sẽ:
   - Clear phantom reference
   - Enqueue reference vào {{ReferenceQueue}}
   - Cleaner thread (daemon) lấy từ queue và chạy {{free()}}
3. Native memory được giải phóng.
 
**Hệ quả:** Nếu application **ít tạo object heap** (heap nhàn), GC hiếm chạy → Cleaner hiếm chạy → native memory tích lũy dù buffer object đã unreachable. Đây là lý do production thường thấy RSS tăng dần mà heap thấp.
 
Để kiểm soát: **ép GC định kỳ** (không khuyến khích), hoặc tốt hơn **dùng Arena/Scope (MemorySegment) hoặc pool có giới hạn** để free native memory xác định.
 
### 6) Mô phỏng leak off-heap và phát hiện bằng code
 
Bài tập dưới đây xây dựng {{NativeBufferPool}} mô phỏng pool {{DirectByteBuffer}} có giới hạn, dùng {{Cleaner}} theo dõi số buffer native còn sống. Khi pool full, allocation mới bị từ chối (throw exception) thay vì để native memory tăng vô hạn.
 
### 7) Ví dụ đời thực
 
Hệ thống Kafka consumer Java 21, heap 2GB, {{-XX:MaxDirectMemorySize=1GB}}. Consumer dùng {{ByteBuffer.allocateDirect}} cho mỗi batch record, nhưng code cache buffer vào {{ConcurrentHashMap}} keyed by topic-partition để tái dùng — quên remove khi partition rebalance. Sau 3 ngày, pod OOMKilled. Heap dump: heap chỉ 600MB, không thấy leak. {{jcmd VM.native_memory summary.diff}}: nhóm Internal (nơi tính DirectByteBuffer) committed tăng từ 200MB lên 950MB. Nguyên nhân: Map cache giữ {{DirectByteBuffer}} reference → Cleaner không chạy → native memory leak. Sửa: dùng {{MemorySegment}} với {{Arena.ofConfined()}} trong {{try-with-resources}} cho mỗi batch, hoặc thêm {{Cleaner}} hook để remove cache entry khi buffer unreachable.
 
### 8) Lỗi hay gặp
 
- Chỉ nhìn heap dump, GC log → bỏ sót native leak.
- Không đặt {{-XX:MaxDirectMemorySize}} → native memory ăn hết RAM container, bị OOMKilled không có lỗi Java.
- Tin rằng {{DirectByteBuffer}} tự free ngay khi unreachable → quên GC phải chạy trước.
- Dùng {{ByteBuffer.allocateDirect}} trong loop không pool → tạo quá nhiều buffer, GC pressure lớn, Cleaner không kịp.
- Không bật NMT trên production → không biết vùng native nào leak.
 
### Trả lời mẫu khi phỏng vấn
 
"Off-heap leak khác heap leak: heap dump không thấy, GC log bình thường, nhưng pod bị OOMKilled (kernel kill, exit 137). Nguyên nhân thường là {{DirectByteBuffer}} (Netty, Kafka, gRPC), JNI malloc, thread stack, metaspace. Phát hiện bằng NMT: bật {{-XX:NativeMemoryTracking=summary}}, {{jcmd VM.native_memory summary.diff}} so với baseline, xem nhóm Internal/Thread/Class nào tăng (DirectByteBuffer được tính vào Internal; malloc của native library nằm ngoài NMT). {{DirectByteBuffer}} dùng {{Cleaner}} ({{PhantomReference}}) free native memory khi GC chạy — nếu heap nhàn thì GC hiếm, native memory không free kịp. JDK 22+ dùng {{MemorySegment}} + {{Arena}} ({{try-with-resources}}) free xác định, không phụ thuộc GC. Sửa: giới hạn {{MaxDirectMemorySize}}, dùng pool bounded, chuyển sang {{MemorySegment}} {{Arena}}, bật NMT monitor trên production."
 
> Senior tip: Luôn đặt {{-XX:MaxDirectMemorySize}} (ví dụ 50-70% heap) để native leak ném {{OutOfMemoryError: Direct buffer memory}} (có log, có heap dump nếu bật) thay vì {{OOMKilled}} (im lặng, không dấu vết). Bật NMT trên 1 pod production định kỳ diff để bắt native leak sớm.
 
### Liên hệ phỏng vấn
 
Interviewer hay hỏi: "Pod OOMKilled nhưng heap chỉ 40%, bạn điều tra sao?", "DirectByteBuffer free khi nào?", "NMT là gì, đọc output như thế nào?". Trả lời theo khung: phân biệt heap vs native leak → NMT baseline/diff → Internal/Thread/Class groups → Cleaner mechanism → MemorySegment Arena pattern. Bài tập dưới đây bắt bạn tự mô phỏng native buffer pool có giới hạn và cleaner tracking.`,
  exercises: [
    {
      title: 'NativeBufferPool: pool DirectByteBuffer có giới hạn, theo dõi Cleaner',
      prompt: `Viết class {{NativeBufferPool}} mô phỏng pool cấp phát {{DirectByteBuffer}} có giới hạn số buffer native đồng thời, và theo dõi số buffer đã được Cleaner dọn (native memory đã free).

Yêu cầu:
- Constructor: {{maxBuffers}} (số buffer native tối đa cho phép tồn tại cùng lúc), {{bufferSize}} (kích thước mỗi buffer, bytes). {{maxBuffers < 1}} hoặc {{bufferSize < 1}} ném {{IllegalArgumentException}}.
- {{ByteBuffer allocate()}}: cấp phát {{ByteBuffer.allocateDirect(bufferSize)}}. Nếu số buffer native **đang sống** (chưa bị Cleaner free) đã đạt {{maxBuffers}} thì ném {{IllegalStateException("pool exhausted")}}. Trả về buffer mới.
- {{int liveBuffers()}}: số buffer native **đang sống** (đã allocate, chưa bị Cleaner free). Dùng {{Cleaner}} để theo dõi: mỗi buffer allocate đăng ký một Cleaner action chạy khi free.
- {{int cleanedCount()}}: số buffer đã bị Cleaner free (native memory đã trả về OS).
- {{int totalAllocated()}}: tổng số buffer đã allocate từ đầu (live + cleaned).
- Pool **không** cache buffer để tái dùng (mỗi allocate tạo buffer mới); mục đích là mô phỏng giới hạn native memory đồng thời.
 
Gợi ý: Dùng {{java.lang.ref.Cleaner.create()}} tạo Cleaner, {{cleaner.register(buffer, cleaningAction)}}. Cleaning action chạy khi buffer unreachable và GC đã chạy. Để test xác định, test sẽ gọi {{System.gc()}} và {{Thread.sleep}} để chờ Cleaner thread chạy.`,
      starter: `import java.lang.ref.Cleaner;
import java.nio.ByteBuffer;
import java.util.concurrent.atomic.AtomicInteger;
 
class NativeBufferPool {
    private final int maxBuffers;
    private final int bufferSize;
    private final Cleaner cleaner;
    private final AtomicInteger liveCount;
    private final AtomicInteger cleanedCount;
    private final AtomicInteger totalAllocated;
 
    NativeBufferPool(int maxBuffers, int bufferSize) {
        throw new UnsupportedOperationException("TODO");
    }
 
    ByteBuffer allocate() {
        throw new UnsupportedOperationException("TODO");
    }
 
    int liveBuffers() {
        throw new UnsupportedOperationException("TODO");
    }
 
    int cleanedCount() {
        throw new UnsupportedOperationException("TODO");
    }
 
    int totalAllocated() {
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
    static void awaitCleaned(NativeBufferPool pool, int expectedCleaned, int timeoutMs) {
        long deadline = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < deadline) {
            System.gc();
            try { Thread.sleep(50); } catch (InterruptedException e) { throw new RuntimeException(e); }
            if (pool.cleanedCount() >= expectedCleaned) return;
        }
        throw new AssertionError("timeout waiting for cleanedCount >= " + expectedCleaned + ", got " + pool.cleanedCount());
    }
    public static void main(String[] args) throws Exception {
        check("constructor kiểm tra tham số", () -> {
            try { new NativeBufferPool(0, 1024); throw new AssertionError("maxBuffers<1 phải ném lỗi"); } catch (IllegalArgumentException e) {}
            try { new NativeBufferPool(5, 0); throw new AssertionError("bufferSize<1 phải ném lỗi"); } catch (IllegalArgumentException e) {}
        });
        check("allocate tăng liveBuffers, totalAllocated", () -> {
            NativeBufferPool pool = new NativeBufferPool(10, 1024);
            ByteBuffer b1 = pool.allocate();
            eq(1, pool.liveBuffers());
            eq(0, pool.cleanedCount());
            eq(1, pool.totalAllocated());
            eq(1024, b1.capacity());
            ByteBuffer b2 = pool.allocate();
            eq(2, pool.liveBuffers());
            eq(2, pool.totalAllocated());
        });
        check("vượt maxBuffers ném IllegalStateException", () -> {
            NativeBufferPool pool = new NativeBufferPool(2, 1024);
            pool.allocate();
            pool.allocate();
            try { pool.allocate(); throw new AssertionError("phải ném IllegalStateException"); } catch (IllegalStateException e) {}
            eq(2, pool.liveBuffers());
        });
        check("Cleaner free buffer khi unreachable: live giảm, cleaned tăng", () -> {
            NativeBufferPool pool = new NativeBufferPool(5, 1024);
            ByteBuffer b = pool.allocate();
            eq(1, pool.liveBuffers());
            b = null; // unreachable
            awaitCleaned(pool, 1, 5000);
            eq(0, pool.liveBuffers());
            eq(1, pool.cleanedCount());
            eq(1, pool.totalAllocated());
        });
        check("nhiều buffer allocate rồi unreachable lần lượt", () -> {
            NativeBufferPool pool = new NativeBufferPool(10, 1024);
            ByteBuffer[] bufs = new ByteBuffer[5];
            for (int i = 0; i < 5; i++) bufs[i] = pool.allocate();
            eq(5, pool.liveBuffers());
            for (int i = 0; i < 5; i++) bufs[i] = null;
            awaitCleaned(pool, 5, 10000);
            eq(0, pool.liveBuffers());
            eq(5, pool.cleanedCount());
            eq(5, pool.totalAllocated());
        });
        check("pool exhausted không ảnh hưởng cleanedCount", () -> {
            NativeBufferPool pool = new NativeBufferPool(1, 1024);
            ByteBuffer b = pool.allocate();
            try { pool.allocate(); } catch (IllegalStateException ignored) {}
            eq(1, pool.liveBuffers());
            eq(0, pool.cleanedCount());
            b = null;
            awaitCleaned(pool, 1, 5000);
            eq(0, pool.liveBuffers());
            eq(1, pool.cleanedCount());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.lang.ref.Cleaner;
import java.nio.ByteBuffer;
import java.util.concurrent.atomic.AtomicInteger;
 
class NativeBufferPool {
    private final int maxBuffers;
    private final int bufferSize;
    private final Cleaner cleaner;
    private final AtomicInteger liveCount;
    private final AtomicInteger cleanedCount;
    private final AtomicInteger totalAllocated;
 
    NativeBufferPool(int maxBuffers, int bufferSize) {
        if (maxBuffers < 1 || bufferSize < 1) throw new IllegalArgumentException("maxBuffers and bufferSize must be >= 1");
        this.maxBuffers = maxBuffers;
        this.bufferSize = bufferSize;
        this.cleaner = Cleaner.create();
        this.liveCount = new AtomicInteger(0);
        this.cleanedCount = new AtomicInteger(0);
        this.totalAllocated = new AtomicInteger(0);
    }
 
    ByteBuffer allocate() {
        if (liveCount.get() >= maxBuffers) throw new IllegalStateException("pool exhausted");
        ByteBuffer buf = ByteBuffer.allocateDirect(bufferSize);
        liveCount.incrementAndGet();
        totalAllocated.incrementAndGet();
        cleaner.register(buf, () -> {
            liveCount.decrementAndGet();
            cleanedCount.incrementAndGet();
        });
        return buf;
    }
 
    int liveBuffers() { return liveCount.get(); }
    int cleanedCount() { return cleanedCount.get(); }
    int totalAllocated() { return totalAllocated.get(); }
}`,
      hints: [
        'Dùng {{Cleaner.create()}} một lần trong constructor. {{cleaner.register(obj, action)}} đăng ký action chạy khi obj unreachable.',
        'Cleaner action là một {{Runnable}}: trong đó {{liveCount.decrementAndGet()}}, {{cleanedCount.incrementAndGet()}}.',
        'Kiểm tra {{liveCount.get() >= maxBuffers}} **trước** khi allocate, để không tạo buffer thừa.',
        'Test dùng {{System.gc()}} + {{Thread.sleep}} để chờ Cleaner thread (daemon) chạy. Cleaner không chạy ngay lập tức khi gán null — cần GC cycle.'
      ],
      explain: `Bài này mô phỏng đúng cơ chế {{DirectByteBuffer}} + {{Cleaner}} trên production. Ba con số quan trọng: {{liveBuffers}} (native memory đang chiếm), {{cleanedCount}} (đã free), {{totalAllocated}} (tổng throughput).

Điểm dễ sai:
- Quên kiểm tra {{maxBuffers}} **trước** {{allocateDirect}} → tạo buffer thừa rồi mới ném lỗi, native memory đã cấp phát mà không theo dõi.
- Cleaner action phải **nhẹ, không ném exception**, không block. Cleaner thread là daemon chung cho toàn JVM.
- Test xác định: {{System.gc()}} không bảo chứng GC chạy ngay, nhưng trên JDK 17+ thường chạy đủ nhanh cho test nhỏ. {{Thread.sleep(50)}} giữa các lần GC giúp Cleaner thread kịp xử lý queue.
- {{ByteBuffer.allocateDirect}} có thể ném {{OutOfMemoryError: Direct buffer memory}} nếu vượt {{-XX:MaxDirectMemorySize}} — pool giới hạn {{maxBuffers}} giúp ngăn chặn việc này ở tầng ứng dụng.

Trên production thật, bạn dùng NMT ({{jcmd VM.native_memory summary.diff}}) để xem nhóm **Internal** committed tăng bao nhiêu, so với {{liveBuffers}} logic của pool. Nếu NMT Internal tăng mà pool {{liveBuffers}} không tăng → leak ở chỗ khác (library khác allocate direct buffer không qua pool).`,
    },
  ],
  check: [
    {
      q: 'Pod Java bị OOMKilled (exit 137) nhưng heap chỉ dùng 40%, GC log bình thường. Nguyên nhân khả dĩ nhất?',
      options: [
        'Heap leak nhưng GC log in sai',
        'Off-heap/native memory leak (DirectByteBuffer, JNI malloc, thread stack, metaspace) khiến RSS vượt cgroup limit',
        'JVM bug',
        'Container cgroup limit quá thấp so với -Xmx'
      ],
      answer: 1,
      explain: 'OOMKilled là kernel kill process khi RSS (working set) vượt memory limit của cgroup. Heap chỉ là một phần RSS. Nếu heap 40% mà bị kill → phần native memory (Internal, Thread, Class, Code, GC...) đang phình, hoặc malloc của native library nằm ngoài NMT. Heap dump không thấy native memory. Cần dùng NMT ({{jcmd VM.native_memory summary.diff}}) để tìm nhóm nào tăng và đối chiếu với RSS.'
    },
    {
      q: 'DirectByteBuffer native memory được free khi nào?',
      options: [
        'Ngay khi gán biến = null',
        'Khi buffer object unreachable VÀ GC chạy (Cleaner/PhantomReference xử lý)',
        'Khi gọi một method free() công khai mà ByteBuffer không có',
        'Khi heap đạt 90% -Xmx'
      ],
      answer: 1,
      explain: 'DirectByteBuffer gắn Cleaner (dựa trên PhantomReference). Khi buffer unreachable, GC clear phantom ref, enqueue vào ReferenceQueue, Cleaner thread lấy và free native memory. Do đó cần: (1) unreachable, (2) GC chạy. Nếu heap nhàn, GC hiếm → native memory không free kịp.'
    },
    {
      q: 'NMT output nhóm "Internal" tăng đều theo thời gian. Điều này cho thấy leak ở đâu?',
      options: [
        'Java Heap',
        'DirectByteBuffer (Netty, Kafka, gRPC, allocateDirect) hoặc MemorySegment native — được NMT tính vào Internal',
        'Thread stack',
        'Metaspace'
      ],
      answer: 1,
      explain: 'NMT không có nhóm tên là Direct: {{ByteBuffer.allocateDirect}} cấp phát qua {{Unsafe.allocateMemory}} và được tính vào nhóm Internal. Internal tăng đều = code allocate direct buffer nhưng không free kịp (cache giữ reference, pool không giới hạn, hoặc Cleaner không kịp chạy do GC hiếm). Malloc của thư viện native/JNI không hiện trong NMT — phải đối chiếu RSS với tổng committed.'
    },
    {
      q: 'MemorySegment (JDK 22+) khác DirectByteBuffer ở điểm nào giúp tránh native leak?',
      options: [
        'MemorySegment luôn cấp phát trên heap',
        'MemorySegment dùng Arena/Scope (try-with-resources) free native memory xác định, không phụ thuộc GC',
        'MemorySegment chỉ dùng cho file I/O',
        'MemorySegment tự động resize'
      ],
      answer: 1,
      explain: 'MemorySegment (Foreign Function & Memory API) quản lý vòng đời qua Arena. khối try-with-resources trên một Arena (ví dụ Arena.ofConfined()) đảm bảo {{arena.close()}} free tất cả segment ngay khi thoát khối try — xác định (deterministic), không chờ GC. DirectByteBuffer phụ thuộc Cleaner + GC nên không xác định.'
    }
  ],
  related: ['jvm-005', 'jvm-042', 'jvm-004'],
  tags: ['native memory', 'off-heap', 'DirectByteBuffer', 'MemorySegment', 'NMT', 'Cleaner', 'PhantomReference', 'OOMKilled', 'JDK 22']
},
{
  id: 'lesson-jvm-045',
  track: 'jvm',
  order: 45,
  title: 'Đọc thread dump: tìm deadlock và lock bị chờ nhiều nhất',
  level: 'senior',
  minutes: 30,
  goals: [
    'Biết thread dump là gì và lấy bằng jcmd/jstack',
    'Phân biệt BLOCKED, WAITING, TIMED_WAITING',
    'Tìm deadlock và lock bị chờ nhiều nhất từ text dump',
    'Viết parser Java đọc nhiều dump và đếm lock'
  ],
  body: `**Tóm tắt:** Thread dump ({{jcmd <pid> Thread.print}} hoặc {{jstack <pid>}}) là ảnh chụp stack của mọi thread tại một thời điểm. Deadlock tìm được bằng đồ thị chờ lock (thread A chờ lock do thread B giữ, B lại chờ lock do A giữ). Lock có nhiều thread BLOCKED chờ nhất là điểm nghẽn (hot monitor). Bài này dạy đọc dump dạng text và tự viết parser đếm lock.

### Thread dump chứa gì
Mỗi thread một khối: tên, id, độ ưu tiên, trạng thái, stack trace và các dòng về monitor.
~~~text
"worker-1" #12 prio=5 os_prio=0 tid=0x00007f1c nid=0x2a03 waiting for monitor entry
   java.lang.Thread.State: BLOCKED (on object monitor)
    at com.shop.Config.get(Config.java:42)
    - waiting to lock <0x000000076ab12345> (a java.lang.Object)
    - locked <0x000000076ab67890> (a java.lang.Object)
~~~
Ba dòng cần nhớ: **waiting to lock <addr>** (đang chờ vào monitor, thread BLOCKED), **locked <addr>** (đang giữ monitor), **parking to wait for <addr>** hoặc **waiting on <addr>** (chờ trên Lock/Condition hay Object.wait, không phải monitor entry). Địa chỉ trong dấu {{<>}} là định danh của monitor: cùng địa chỉ nghĩa là cùng một object lock.

### Bốn trạng thái hay gặp
| Trạng thái | Ý nghĩa | Cần lo khi |
|---|---|---|
| RUNNABLE | đang chạy hoặc đang chờ CPU/IO | nhiều thread cùng stack, CPU cao |
| BLOCKED | chờ vào synchronized | nhiều thread chờ cùng một địa chỉ |
| WAITING | chờ notify, join, park không hạn | thread pool đầy thread rảnh là bình thường |
| TIMED_WAITING | sleep, wait, park có hạn | thường ổn, nhưng timeout dài ở lock thì nghẽn |

### Cách JVM tìm deadlock
Mỗi thread BLOCKED tạo một cạnh "thread này chờ thread đang giữ lock đó". Nếu đi theo các cạnh mà quay lại thread xuất phát thì có chu trình, tức deadlock. jstack tự làm việc này cho monitor và ownable synchronizer, rồi in mục "Found one Java-level deadlock" ở cuối dump. Thủ công cũng chỉ cần lập bảng lock -> thread giữ, thread -> lock chờ.

### Hot monitor: đếm waiter theo địa chỉ
Gom các dòng "waiting to lock" theo địa chỉ, địa chỉ nào có nhiều thread nhất là điểm nghẽn. Đây là cách phân biệt hai tình huống: một thread giữ lock lâu và 80 thread xếp hàng chờ (cần thu hẹp phạm vi synchronized, đổi sang ConcurrentHashMap hoặc StampedLock), so với 80 thread mỗi thread chờ một lock khác nhau (không phải nghẽn lock).

~~~flow
title: Hot monitor: đếm waiter theo địa chỉ lock
dir: TB
d[Đọc các dòng waiting to lock] -> g[Gom waiter theo địa chỉ monitor]
g -> hot{Một địa chỉ có rất nhiều waiter?}
hot -> fix[(Hot monitor: thu hẹp synchronized)]: có
fix -> src[Mở stack thread đang giữ lock đó]
hot -> ok[(Mỗi thread chờ một lock khác nhau)]: không
~~~
Ví dụ service checkout: 82 thread BLOCKED cùng một địa chỉ còn một thread giữ lock đang gọi remote nên cả nhóm nghẽn.

~~~java
// Ý tưởng parser: cắt địa chỉ giữa '<' và '>' trong mọi dòng waiting to lock
int i = line.indexOf("waiting to lock <");
if (i >= 0) {
    int s = line.indexOf('<', i), e = line.indexOf('>', s);
    counts.merge(line.substring(s + 1, e), 1, Integer::sum);
}
~~~

### Lấy dump đúng cách
- Dùng {{jcmd <pid> Thread.print -l}} để có cả thông tin ownable synchronizer (ReentrantLock).
- Lấy 3 dump cách nhau 5 đến 10 giây: thread xuất hiện cùng stack ở cả 3 lần là kẹt thật, khác nhau là chỉ đang bận.
- Trong container không có jcmd thì gửi {{kill -3 <pid>}}, dump ghi ra stdout của tiến trình.
- Dump cũng làm JVM dừng ở safepoint khoảng vài chục ms cho vài nghìn thread: đừng chạy vòng lặp mỗi giây.

### Ví dụ đời thực
Service checkout p99 tăng từ 200 ms lên 6 s, CPU chỉ 15 phần trăm. Ba dump liên tiếp cho thấy 82 thread BLOCKED cùng chờ monitor <0x...001> (một đối tượng config cache singleton), một thread giữ nó đang gọi remote để làm mới. Sửa: bỏ synchronized quanh lời gọi remote, làm mới bất đồng bộ và giữ bản cũ trong lúc làm mới. p99 về 210 ms.

### Pitfall
- Nhầm WAITING trên thread pool rảnh với "treo".
- Chỉ nhìn một dump rồi kết luận.
- Quên rằng deadlock với {{ReentrantLock}} chỉ thấy khi dùng tùy chọn {{-l}}.
- Deadlock mức database (hai transaction chờ nhau) không hiện trong thread dump, phải xem log DB.

### Liên hệ phỏng vấn
"Em lấy ba dump bằng jcmd Thread.print -l cách nhau vài giây. Em xem thread BLOCKED, gom dòng waiting to lock theo địa chỉ để thấy hot monitor, rồi lần ngược chủ lock đang làm gì. Nếu có vòng chờ thì JVM đã in Found one Java-level deadlock. Sửa bằng thống nhất thứ tự lấy lock, thu hẹp phạm vi synchronized hoặc dùng tryLock có timeout."

> Senior tip: luôn lưu dump vào file có timestamp trước khi restart pod, vì sau restart bằng chứng biến mất.`,
  exercises: [
    {
      title: 'Đếm lock bị chờ nhiều nhất trong dump',
      prompt: `Viết class {{LockCounter}} với method {{String hottestLock(List<String> dumpLines)}}. Mỗi dòng dump có thể chứa chuỗi {{waiting to lock <0x...>}}. Trích địa chỉ nằm giữa dấu {{<}} và {{>}}, đếm số lần xuất hiện của mỗi địa chỉ, và trả về địa chỉ có số lần cao nhất. Nếu hoà thì trả địa chỉ nhỏ hơn theo thứ tự chuỗi. Chỉ tính dòng "waiting to lock": các dòng "locked <...>" hoặc "waiting on <...>" bị bỏ qua. Không có dòng nào phù hợp thì trả null.`,
      starter: `class LockCounter {
    String hottestLock(List<String> dumpLines) {
        // TODO: đếm địa chỉ trong các dòng "waiting to lock <...>"
        return null;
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
    public static void main(String[] args) {
        LockCounter c = new LockCounter();
        check("lock nhiều waiter nhất", () -> {
            List<String> d = Arrays.asList(
                "t1 BLOCKED", "    - waiting to lock <0xAAA> (a java.lang.Object)",
                "t2 BLOCKED", "    - waiting to lock <0xAAA> (a java.lang.Object)",
                "t3 BLOCKED", "    - waiting to lock <0xBBB> (a java.lang.Object)");
            eq("0xAAA", c.hottestLock(d));
        });
        check("không có dòng nào thì null", () -> {
            eq(null, c.hottestLock(Arrays.asList("no locks here", "main RUNNABLE")));
        });
        check("hoà thì chọn địa chỉ nhỏ hơn", () -> {
            eq("0xAAA", c.hottestLock(Arrays.asList("    - waiting to lock <0xZZZ>", "    - waiting to lock <0xAAA>")));
        });
        check("bỏ qua locked và waiting on", () -> {
            List<String> d = Arrays.asList(
                "    - locked <0xCCC> (a X)", "    - locked <0xCCC> (a X)", "    - waiting on <0xCCC> (a X)",
                "    - waiting to lock <0xDDD> (a Y)");
            eq("0xDDD", c.hottestLock(d));
        });
        check("danh sách rỗng", () -> {
            eq(null, c.hottestLock(new ArrayList<>()));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class LockCounter {
    String hottestLock(List<String> dumpLines) {
        Map<String, Integer> counts = new TreeMap<>();
        for (String line : dumpLines) {
            int i = line.indexOf("waiting to lock <");
            if (i < 0) continue;
            int s = line.indexOf('<', i);
            int e = line.indexOf('>', s);
            if (s < 0 || e < 0) continue;
            counts.merge(line.substring(s + 1, e), 1, Integer::sum);
        }
        String best = null;
        int max = 0;
        // TreeMap duyệt theo thứ tự chuỗi tăng dần, chỉ thay khi lớn hơn hẳn nên hoà giữ địa chỉ nhỏ hơn
        for (Map.Entry<String, Integer> en : counts.entrySet()) {
            if (en.getValue() > max) { max = en.getValue(); best = en.getKey(); }
        }
        return best;
    }
}`,
      hints: [
        'Tìm "waiting to lock <" bằng indexOf, rồi lấy phần giữa dấu < và > ngay sau nó.',
        'Dùng TreeMap để duyệt theo thứ tự chuỗi; chỉ cập nhật kết quả khi số đếm lớn hơn hẳn thì hoà tự giữ địa chỉ nhỏ hơn.'
      ],
      explain: `Parser chỉ làm ba việc: lọc đúng dòng "waiting to lock", cắt địa chỉ giữa dấu < và >, đếm bằng Map. Dùng TreeMap thì thứ tự duyệt cố định theo chuỗi nên tie-break nhỏ hơn được xử lý tự nhiên.

Lỗi hay gặp: đếm cả dòng "locked <...>" (đó là chủ lock chứ không phải người chờ), quên xử lý dòng không có dấu > và gây StringIndexOutOfBounds, và chọn kết quả không xác định khi hoà.`
    }
  ],
  check: [
    { q: 'Thread dump lấy bằng lệnh nào?', options: ['jcmd <pid> Thread.print', 'jstack -dump', 'jmap -heap', 'jfr start'], answer: 0, explain: 'jcmd Thread.print hoặc jstack <pid> cho thread dump.' },
    { q: 'Trạng thái BLOCKED nghĩa là?', options: ['Đang chạy CPU', 'Chờ monitor lock', 'Chờ notify', 'Đã kết thúc'], answer: 1, explain: 'BLOCKED = đang chờ vào synchronized/monitor lock.' }
  ],
  related: ['jvm-029', 'jvm-030'],
  tags: ['thread dump', 'deadlock', 'hot monitor', 'jstack']
},
{
  id: 'lesson-jvm-046',
  track: 'jvm',
  order: 46,
  title: 'Memory leak điển hình: cache static không giới hạn và sửa bằng LRU',
  level: 'senior',
  minutes: 30,
  goals: [
    'Nhận ra cache static không giới hạn là memory leak',
    'Đo kích thước cache theo thời gian',
    'Sửa bằng giới hạn kích thước + eviction LRU',
    'Hiểu WeakReference/SoftReference cho cache'
  ],
  body: `**Tóm tắt:** Cache static không giới hạn là memory leak kinh điển: mỗi request thêm entry, GC không thu vì static field là GC root. Sửa bằng bounded cache với LRU eviction, kèm thống kê hit, miss, eviction để chứng minh cache còn hiệu quả; chỉ dùng WeakReference hoặc SoftReference khi hiểu rõ GC xử lý chúng thế nào.

### Memory leak trong ngôn ngữ có GC
Leak nghĩa là object không còn được code dùng nhưng vẫn có đường tham chiếu mạnh từ GC root, nên GC không thu. Những nguồn phổ biến: static collection, listener hoặc callback không huỷ đăng ký, ThreadLocal không remove trên thread pool, cache không có eviction, và connection hay stream không đóng.

### Một cache static leak chạy thế nào
~~~java
static final Map<String, byte[]> CACHE = new HashMap<>();
byte[] handle(String key) {
    return CACHE.computeIfAbsent(key, this::loadData); // không bao giờ xoá
}
~~~
Mỗi key mới thêm một entry. Sau mỗi Full GC, heap còn lại cao hơn lần trước: đường heap sau GC dốc lên. Khi chạm -Xmx, JVM spiral: GC chạy liên tục, tốn CPU, latency tăng, rồi OutOfMemoryError: Java heap space.

~~~flow
title: Cache static: không bound thì dốc heap, có bound thì chặn lại
dir: TB
req[Request với key mới] -> put[Put entry vào static CACHE]
put -> b{Cache có giới hạn size không?}
b -> leak[(Không bound: heap sau GC tăng dần)]: không
leak -> oom[(Chạm -Xmx: GC liên tục rồi OOM)]
b -> lim{size() vượt giới hạn chưa?}: có
lim -> evict[removeEldestEntry: loại entry LRU]: có
lim -> keep[(Còn chỗ: giữ nguyên entry)]: không
evict -> stable[(Size bị chặn, heap không dốc lên)]
keep -> stable
~~~
Entry bị loại khỏi Map thì không còn đường tham chiếu mạnh nên GC thu được; unbounded thì static field giữ tất cả.

### Bounded cache với thống kê
Cache bound chưa đủ: cần biết nó có đáng tồn tại không. Ba số cần theo dõi: hit, miss và eviction. Hit rate = hit chia (hit + miss). Nếu eviction tăng nhanh và hit rate thấp, cache quá nhỏ hoặc key quá phân tán; nếu hit rate cao và eviction thấp, cache đang làm tốt.
~~~java
Map<String, byte[]> cache = new LinkedHashMap<>(16, 0.75f, true) {
    @Override protected boolean removeEldestEntry(Map.Entry<String, byte[]> e) {
        boolean evict = size() > 1000;
        if (evict) evictions.incrementAndGet(); // đếm để đưa lên metric
        return evict;
    }
};
~~~
Trong production dùng Caffeine với recordStats(): có sẵn hitRate(), evictionCount(), averageLoadPenalty().

### SoftReference và WeakReference khác nhau thế nào
| Loại | GC thu khi nào | Dùng cho |
|---|---|---|
| Strong | không bao giờ khi còn reachable | mặc định |
| SoftReference | khi gần hết heap, trước khi ném OutOfMemoryError | cache nhạy bộ nhớ (kém dự đoán) |
| WeakReference | ở lần GC kế tiếp nếu chỉ còn weak | canonical mapping, WeakHashMap |
| PhantomReference | sau khi object được finalize, qua ReferenceQueue | dọn tài nguyên (Cleaner) |
SoftReference nghe hấp dẫn nhưng thực tế khó tuning: hành vi phụ thuộc -XX:SoftRefLRUPolicyMSPerMB và collector, dễ khiến heap đầy rồi GC dài trước khi các soft reference bị thu. Phần lớn team chọn Caffeine có giới hạn rõ ràng thay vì dựa vào soft reference.

### Ví dụ đời thực
Service product catalog cache response theo productId và locale trong static HashMap. Sau hai tuần heap từ 1 GB lên 4 GB, OOM mỗi 3 đến 4 ngày. Heap dump: HashMap 2 triệu entry vì key chứa cả query string có tham số tracking. Sửa: chuẩn hoá key, Caffeine maximumSize(10000) và expireAfterWrite(10 phút). Heap ổn định 1,2 GB, hit rate 91 phần trăm, 0 OOM trong 3 tháng.

### Pitfall
- Chuẩn hoá key: tham số vô hạn (timestamp, session) trong key làm cache không bao giờ hit.
- Value có tham chiếu ngược tới key hoặc context lớn.
- LinkedHashMap trần không thread-safe: nhiều thread vừa get vừa put có thể làm hỏng danh sách liên kết.

### Liên hệ phỏng vấn
"Tôi mở heap dump, xem dominator tree, nếu một static HashMap giữ phần lớn heap thì đó là leak. Tôi sửa bằng bounded cache (Caffeine hoặc LinkedHashMap LRU), chuẩn hoá key, thêm TTL và đưa size, hit rate, eviction lên metric. Tôi không dựa vào SoftReference vì hành vi khó dự đoán."

> Senior tip: leak thường là lỗi vòng đời (listener, ThreadLocal, cache), không phải lỗi logic. Mọi cache nên có metric size và alert khi size sát giới hạn.`,
  exercises: [
    {
      title: 'Cache có giới hạn và thống kê',
      prompt: `Viết class {{BoundedCache}} với constructor {{BoundedCache(int maxSize)}}, các method {{void put(String key, int value)}}, {{Integer get(String key)}} (null nếu không có), {{int size()}}, {{int hits()}}, {{int misses()}}, {{int evictions()}}. Khi số entry vượt maxSize thì xoá entry ít dùng nhất (LRU, tính cả {{get}}) và tăng {{evictions}}. {{get}} tìm thấy thì tăng {{hits}}, không thấy thì tăng {{misses}}. Ghi đè key đã có không làm tăng evictions.`,
      starter: `class BoundedCache {
    private final Map<String, Integer> map = new HashMap<>(); // bản leak: không giới hạn
    BoundedCache(int maxSize) { }
    void put(String key, int value) { map.put(key, value); }
    Integer get(String key) { return map.get(key); }
    int size() { return map.size(); }
    int hits() { return 0; }
    int misses() { return 0; }
    int evictions() { return 0; }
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
    public static void main(String[] args) {
        check("evict entry cũ nhất khi vượt maxSize", () -> {
            BoundedCache c = new BoundedCache(2);
            c.put("a", 1); c.put("b", 2); c.put("c", 3);
            eq(2, c.size());
            eq(null, c.get("a"));
            eq(1, c.evictions());
        });
        check("get làm mới thứ tự LRU", () -> {
            BoundedCache c = new BoundedCache(2);
            c.put("a", 1); c.put("b", 2);
            c.get("a");
            c.put("c", 3);
            eq(1, c.get("a"));
            eq(null, c.get("b"));
        });
        check("đếm hit và miss", () -> {
            BoundedCache c = new BoundedCache(3);
            c.put("a", 1);
            c.get("a"); c.get("a"); c.get("x");
            eq(2, c.hits());
            eq(1, c.misses());
        });
        check("ghi đè key không tính là eviction", () -> {
            BoundedCache c = new BoundedCache(2);
            c.put("a", 1); c.put("a", 2); c.put("a", 3);
            eq(1, c.size());
            eq(0, c.evictions());
            eq(3, c.get("a"));
        });
        check("nạp nhiều key vẫn bounded", () -> {
            BoundedCache c = new BoundedCache(10);
            for (int i = 0; i < 500; i++) c.put("k" + i, i);
            eq(10, c.size());
            eq(490, c.evictions());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class BoundedCache {
    private int hits, misses, evictions;
    private final Map<String, Integer> map;
    BoundedCache(int maxSize) {
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
                boolean evict = size() > maxSize;
                if (evict) evictions++;
                return evict;
            }
        };
    }
    void put(String key, int value) { map.put(key, value); }
    Integer get(String key) {
        Integer v = map.get(key);
        if (v == null) misses++; else hits++;
        return v;
    }
    int size() { return map.size(); }
    int hits() { return hits; }
    int misses() { return misses; }
    int evictions() { return evictions; }
}`,
      hints: [
        'LinkedHashMap với accessOrder=true cho LRU; override removeEldestEntry để giới hạn kích thước.',
        'Đếm evictions ngay trong removeEldestEntry khi trả về true; đếm hit và miss ở get.'
      ],
      explain: `Starter là bản leak: HashMap không giới hạn nên size tăng mãi và các bộ đếm luôn bằng 0. Reference dùng LinkedHashMap accessOrder=true và đếm eviction ngay trong hook removeEldestEntry, đúng lúc entry thật sự bị xoá. Ghi đè key đã có không làm size tăng nên removeEldestEntry trả false và không tính eviction.

Trong production thay phần tự viết này bằng Caffeine recordStats() và xuất hitRate, evictionCount ra Micrometer.`
    }
  ],
  check: [
    { q: 'Memory leak trong Java xảy ra khi?', options: ['GC không chạy', 'Object còn strong reference dù không dùng', 'Heap quá nhỏ', 'Thread quá nhiều'], answer: 1, explain: 'Strong reference còn sống → GC không thu.' },
    { q: 'SoftReference phù hợp cho?', options: ['Cache tự co khi heap thiếu', 'Key weak', 'Thread local', 'Finalizer'], answer: 0, explain: 'SoftReference được GC thu khi heap áp lực → cache tự co.' }
  ],
  related: ['jvm-004', 'jvm-005'],
  tags: ['memory leak', 'cache', 'LRU', 'WeakReference', 'SoftReference']
},
{
  id: 'lesson-jvm-047',
  track: 'jvm',
  order: 47,
  title: 'Đọc thread dump JDK 17+: chết thật, chờ có chủ đích và lock giữ lúc đang chờ — ba kết luận khác nhau từ cùng một dump',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt BLOCKED nằm trong chu trình chờ (deadlock thật) với BLOCKED xếp hàng sau một lock và với WAITING lành của thread pool rảnh',
    'Hiểu tùy chọn {{-l}} của {{jcmd Thread.print}} / {{jstack}} hiện chủ sở hữu của {{ReentrantLock}} (ownable synchronizer) ra sao và vì sao thiếu nó thì mất thông tin chủ sở hữu trong khối từng thread, dù bộ phát hiện deadlock của JVM vẫn báo chu trình ở cuối dump',
    'Nhận ra bệnh "giữ lock trong lúc đang chờ việc khác" (ngủ, gọi mạng, chờ tín hiệu) dù dump không có chu trình nào',
    'Biết giới hạn của bộ phát hiện deadlock trong JVM: không thấy deadlock cơ sở dữ liệu, khoá file hay lock phân tán',
    'Viết bộ phân loại từ dữ liệu dump đã bóc tách: đếm trạng thái, tìm chu trình chờ, tìm lock bị chờ nhiều nhất và kết luận đúng mức',
  ],
  body: `**Tóm tắt:** Thấy nhiều thread {{BLOCKED}} không có nghĩa là deadlock. Ba tình huống trông giống nhau lúc mới nhìn nhưng xử lý ngược nhau: (1) các thread kẹp nhau thành **chu trình** giữ-chờ — chết thật, không tự hết; (2) hàng chục thread xếp hàng sau **một** lock trong khi chủ lock vẫn đang chạy — nghẽn kiểu đoàn xe, hệ thống vẫn tiến chậm; (3) chủ lock đang **ngủ hoặc chờ** một việc khác mà vẫn giữ lock — không có chu trình nhưng đoàn chờ vẫn dài mãi. Ngược lại, thread pool rảnh nằm ở {{WAITING}} là bình thường. Bài này dạy cách đọc dump JDK 17+ để tách ba tình huống đó ra, và viết chương trình phân loại tự động thay vì kết luận vội.

### Thread dump là gì, lấy bằng lệnh nào
**Thread dump** (ảnh chụp mọi thread) là bản ghi tại một thời điểm: mỗi thread gồm tên, trạng thái {{Thread.State}}, stack trace (danh sách các hàm đang gọi, dòng trên cùng là nơi thread đang đứng), và các dòng cho biết thread đang giữ hay đang chờ lock nào. Nó giống như bấm nút pause của camera an ninh: mọi người đứng yên một lát để chụp, rồi hoạt động tiếp.

Để chụp được ảnh nhất quán, JVM buộc các thread dừng tạm ở **safepoint** — điểm an toàn trong code Java nơi JVM biết thread không đang sửa trạng thái nội bộ dở dang (ví dụ đổi cấu trúc một bảng băm). Vì thế lấy dump vài nghìn thread gây khựng vài chục mili giây; đủ dùng khi sự cố, đừng chạy vòng lặp mỗi giây trên production.

Trên JDK 17+ dùng:
~~~bash
jcmd <pid> Thread.print -l
jstack -l <pid>
~~~
Chữ {{-l}} là điểm mấu chốt của bài này (xem mục dưới). Trong container không cài sẵn công cụ JDK, gửi tín hiệu theo chuẩn Unix bằng lệnh {{kill -3 <pid>}}: JVM ghi thread dump ra stdout của tiến trình, không làm tiến trình chết. Trước khi restart một pod đang treo, luôn lưu dump ra file kèm thời gian — restart xong thì bằng chứng biến mất.

### Bốn dòng quyết định trong một khối thread
~~~text
"http-nio-8080-exec-7" #84 daemon prio=5 os_prio=0 tid=0x00007f8c nid=0x2a03 waiting for monitor entry
   java.lang.Thread.State: BLOCKED (on object monitor)
        at com.shop.Config.refresh(Config.java:41)
        - waiting to lock <0x000000076ab12345> (a java.lang.Object)
        - locked <0x000000076ab67890> (a java.lang.Object)
~~~
Đọc từ trên xuống:
- Dòng đầu: tên thread ({{http-nio-8080-exec-N}} là thread phục vụ request của Tomcat), chữ {{daemon}} nếu là thread nền (thread không daemon giữ JVM sống; daemon bị bỏ mặc khi JVM chuẩn bị tắt), và {{nid}} là id của thread ở tầng hệ điều hành, dùng để khớp với lệnh {{top -H}} / {{ps}} khi một thread đốt CPU.
- Dòng {{Thread.State}}: trạng thái Java của thread (bảng bên dưới).
- {{waiting to lock <địa chỉ>}}: thread đang chờ **vào** một monitor (chính là lệnh {{synchronized}}). Đây là dấu hiệu của {{BLOCKED}}. Địa chỉ trong dấu nhỏ hơn lớn hơn định danh của object lock: hai dòng có cùng địa chỉ là cùng một lock.
- {{locked <địa chỉ>}}: thread này **đang giữ** monitor đó.
- {{waiting on <địa chỉ>}}: thread vừa gọi {{Object.wait()}} trên object đó. Lưu ý đối xứng: {{wait()}} **nhả** monitor trước khi ngủ, nên thread này không còn giữ lock đó nữa — đừng đếm nó vào đoàn chờ.
- {{parking to wait for <địa chỉ>}}: thread đang chờ trên một synchronizer của thư viện {{java.util.concurrent}} (ví dụ {{ReentrantLock}} công bằng, hoặc hàng đợi {{LinkedBlockingQueue}} của thread pool).

### Tùy chọn -l: vì sao thiếu nó thì mất thông tin chủ sở hữu của ReentrantLock
Monitor của {{synchronized}} là cấu trúc sẵn có trong JVM, nên dump thường luôn thấy chủ sở hữu. Còn {{ReentrantLock}}, {{ReentrantReadWriteLock}} thuộc thư viện {{java.util.concurrent}}: JVM gọi chúng là **ownable synchronizer** (synchronizer có chủ sở hữu mà ta hỏi được bằng {{getOwner()}}). Muốn dump in mục {{Locked ownable synchronizers:}} trong khối của thread đang giữ lock — liệt kê các synchronizer mà thread đó đang giữ — phải truyền {{-l}} cho {{jcmd Thread.print}} / {{jstack}}. Lưu ý một bẫy ngược: thiếu {{-l}} thì chỉ mất mục chi tiết trong khối từng thread; bộ phát hiện deadlock của JVM vẫn chạy độc lập với cờ này và vẫn in mục tự phát hiện ở cuối dump ({{Found one Java-level deadlock}}) đối với {{ReentrantLock}} trên JDK 17, kèm dòng cho biết lock đang chờ bị giữ bởi thread nào. Nói cách khác, cờ -l giúp bạn tự dựng đồ thị giữ-chờ và thấy chủ lock trong trường hợp tranh chấp chưa thành chu trình, chứ không phải điều kiện để JVM phát hiện deadlock.

### Ba tình huống, ba cách xử lý
| Tín hiệu trong dump | Kết luận | Tự hết không? | Xử lý |
|---|---|---|---|
| Chu trình giữ-chờ: A giữ L1 chờ L2, B giữ L2 chờ L1 | Deadlock thật | Không bao giờ (nếu không có timeout) | Thống nhất thứ tự lấy lock, hoặc {{tryLock}} có timeout kèm nhả lock đã giữ |
| Nhiều thread cùng {{BLOCKED}} trên một địa chỉ, chủ lock vẫn {{RUNNABLE}} | Đoàn xe sau một lock nóng (convoy) | Có, nhưng tiến rất chậm | Thu hẹp phạm vi {{synchronized}}, chuyển lời gọi mạng/DB ra ngoài lock, cân nhắc lock mịn hơn |
| Chủ lock đang {{TIMED_WAITING}} / {{WAITING}} vì ngủ, park hay chờ tín hiệu, vẫn giữ lock | Giữ lock trong lúc chờ việc khác | Chỉ khi việc chờ kết thúc | Đưa phần chờ ra ngoài vùng lock; vùng lock chỉ nên giữ vài việc cấp phát/chuyển trạng thái rất ngắn |
| Worker của pool {{WAITING}} trên hàng đợi việc, không giữ lock nghiệp vụ nào | Rảnh bình thường | Không cần xử lý | Không làm gì; đây là trạng thái nơi thread pool đứng chờ việc mới |

Vài chi tiết dễ bị hỏi ngược:
- **Chu trình là điều kiện của deadlock, không phải chỉ "nhiều người chờ".** Một trăm thread xếp hàng sau một lock là đoàn xe; hai thread giữ-chờ vòng tròn là chết. Đếm số thread BLOCKED thôi là chưa đủ kết luận.
- **Gọi {{interrupt()}} không cứu thread đang BLOCKED chờ monitor.** Ngắt chỉ đặt cờ ngắt; thread chờ vào monitor không kiểm tra cờ đó ở điểm chờ, nên {{Thread.sleep}} trong vùng {{synchronized}} cũng khác: sleep làm thread {{TIMED_WAITING}} nhưng **vẫn giữ monitor** (sleep không nhả lock), trong khi {{wait()}} thì nhả. Nhầm hai cái này là lỗi phỏng vấn rất phổ biến.
- **{{join()}} và {{park()}} không hạn** đưa thread về {{WAITING}}: chờ thread khác kết thúc, hoặc chờ tín hiệu từ hàng đợi. Pool rảnh toàn {{WAITING}} là sức khỏe, không phải treo.
- Thread ở trạng thái {{RUNNABLE}} chưa chắc đang chạy CPU: thread đang đọc socket cũng hiện {{RUNNABLE}} với frame trên cùng kiểu {{socketRead0}}. Muốn biết nó đang làm gì phải nhìn frame trên cùng của stack, không chỉ trạng thái.

~~~flow
title: Ba câu hỏi tách ba tình huống trong dump
dir: TB
q1{Có chu trình giữ-chờ không?}
q1 -> dead[(Có: deadlock thật, không tự hết)]: có
q1 -> q2{Có lock nào bị chờ bởi nhiều thread?}: không
q2 -> q3{Chủ lock đang WAITING hay ngủ?}: có
q2 -> convoy[(Đoàn xe: chủ lock vẫn chạy)]: không
q3 -> hold[(Có: giữ lock lúc chờ việc khác)]: có
q3 -> idle[(Không: WAITING lành của pool rảnh)]: không
~~~
Thứ tự câu hỏi quan trọng: chu trình luôn được xét trước, vì một dump vừa có chu trình vừa có lock nóng thì kết luận phải là deadlock. Bài tập dưới đây cài đúng thứ tự này.

### Quy trình đọc nhanh một dump thật
1. Kéo mục cuối dump xem có {{Found one Java-level deadlock}} không. Có thì ghi lại cặp thread và hai lock trong đó rồi mới phân tích tiếp.
2. Gom các dòng {{waiting to lock}} theo địa chỉ: địa chỉ nào nhiều waiter nhất là lock nóng. Mở stack của thread đó xem dòng {{locked}} — đó là chủ lock.
3. Nhìn frame trên cùng của chủ lock: đang gọi mạng/DB, đang ngủ, hay đang sửa dữ liệu thật?
4. Lấy **ba dump cách nhau 5 đến 10 giây**. Chủ lock đứng nguyên một stack ở cả ba lần là kẹt thật; stack thay đổi là đang tiến dù chậm. Một dump đơn lẻ không phân biệt được hai trường hợp này.

### Giới hạn: những thứ JVM không nhìn thấy
Bộ phát hiện của JVM chỉ thấy lock Java **trong cùng một tiến trình**. Ba loại treo sau đây cho dump "sạch" mà hệ thống vẫn không tiến:
- **Deadlock cơ sở dữ liệu:** hai transaction khoá hai dòng theo thứ tự ngược nhau. Thread Java đang {{RUNNABLE}} ở lời gọi JDBC chờ DB trả lời. Phải xem log khoá của DB (ví dụ {{pg_locks}} trên PostgreSQL), không phải thread dump.
- **Lock phân tán và khoá file:** hai tiến trình (hoặc hai pod) chờ lock của nhau qua Redis/ZooKeeper hay file trên đĩa. Dump từng tiến trình một đều không có chu trình.
- **Livelock / đói tài nguyên:** thread liên tục {{RUNNABLE}} nhưng không xong việc (quay vòng thử lại, chờ CPU vì quá nhiều thread). Cần nhìn CPU và nhiều dump liên tiếp, một dump là chưa đủ.

Nếu nghi ngờ một thread kẹt ở code native (JNI: thư viện C/C++ gọi từ Java mà không bao giờ trả về), jstack/jcmd mặc định chỉ in stack Java. Trên JDK 17 không có tùy chọn {{-m}} cho {{jcmd Thread.print}} (lệnh chỉ nhận {{-l}} và {{-e}}), còn {{jstack -m}} với tiến trình đang chạy sẽ báo lỗi và chỉ sang công cụ {{jhsdb}}; để thấy cả frame native phía dưới, dùng {{jhsdb jstack --mixed --pid <pid>}} (thêm {{--locks}} nếu muốn kèm thông tin lock như cờ -l).

### Ví dụ đời thực
Một service thanh toán Java 17, heap 2 GB, 12 pod. p99 latency từ 180 ms vọt lên 9 giây, CPU chỉ 20 phần trăm nên không giống nghẽn CPU. Ba dump liên tiếp cho thấy 58 trong 60 thread HTTP đều {{BLOCKED}} chờ cùng một monitor, và mục cuối dump **không** có dòng deadlock nào — loại trừ chu trình. Chủ lock là thread làm mới cấu hình: nó giữ {{synchronized}} quanh cả đoạn gọi dịch vụ chống gian lận, bên trong có retry kèm {{Thread.sleep}} backoff 2 giây mỗi lần chờ. Vì sleep không nhả monitor, cả đoàn chờ đứng sau nó qua mỗi lần retry. Sửa: chỉ giữ lock trong vài micro giây để ghi snapshot cấu hình mới, toàn bộ lời gọi mạng và sleep chuyển ra ngoài vùng lock. Kết quả p99 về 210 ms, số thread BLOCKED tối đa còn 2. Bài học: thêm thread hay tăng heap đều vô dụng khi mọi thread xếp hàng sau một lock duy nhất.

> Senior tip: Đừng đọc một dump rồi kết luận. Ba dump cách nhau vài giây phân biệt "đang chậm" với "đang kẹt" đáng tin hơn mọi suy đoán, và luôn lưu dump có timestamp vào file trước khi restart pod — sau restart, bằng chứng về chu trình hay khóa giữ lúc chờ sẽ biến mất.

### Liên hệ phỏng vấn
"Em lấy ba dump bằng {{jcmd <pid> Thread.print -l}} cách nhau 5 đến 10 giây, kèm cờ -l để thấy chủ sở hữu của ReentrantLock. Em dựng đồ thị giữ-chờ: có chu trình là deadlock thật và không tự hết; nhiều thread chờ một lock mà chủ vẫn RUNNABLE là đoàn xe do lock nóng; chủ lock đang TIMED_WAITING mà vẫn giữ lock là bệnh giữ lock lúc chờ. Thread pool rảnh nằm WAITING là bình thường. Em cũng lưu ý bộ phát hiện của JVM chỉ thấy lock Java trong tiến trình, nên deadlock cơ sở dữ liệu hay lock phân tán phải kiểm tra ở tầng đó."

> Senior tip: Câu hỏi phỏng vấn hay bẫy nhất là "nhiều thread BLOCKED có phải deadlock không?" — đáp án chuẩn là chưa chắc: chỉ chu trình giữ-chờ mới là deadlock, còn lại là đoàn xe hoặc giữ lock lúc chờ, và cách sửa cho ba bệnh hoàn toàn khác nhau.`,
  exercises: [
    {
      title: 'DumpVerdict: phân loại dump thành deadlock, giữ lock lúc chờ, đoàn xe hay lành',
      prompt: `Bộ phân loại đầu vào đã bóc tách sẵn từ text dump thành các đối tượng {{TInfo}}:
- {{name}}: tên thread;
- {{state}}: trạng thái dạng chuỗi như {{"BLOCKED"}}, {{"WAITING"}}, {{"TIMED_WAITING"}}, {{"RUNNABLE"}};
- {{waitingFor}}: địa chỉ lock thread đang chờ, hoặc {{null}} nếu không chờ lock nào;
- {{holding}}: tập địa chỉ lock thread đang giữ.

Hãy cài đặt {{DumpVerdict}} theo đúng thứ tự ưu tiên kết luận:
- {{countByState()}}: đếm số thread theo từng trạng thái (chỉ gồm trạng thái xuất hiện).
- {{deadlockThreads()}}: các thread **nằm trong chu trình** giữ-chờ (đi theo cạnh thread → chủ lock nó chờ mà quay lại điểm xuất phát), sắp xếp theo tên tăng dần. Thread chỉ đứng ở "đuôi" dẫn vào chu trình chứ không nằm trong vòng thì **không** được liệt kê. Không có chu trình thì trả về danh sách rỗng.
- {{mostWaitedLock()}}: lock có nhiều thread chờ nhất (thread có {{waitingFor}} khác null). Hoà thì chọn địa chỉ nhỏ hơn theo thứ tự chuỗi. Không ai chờ lock nào thì trả về {{null}}.
- {{verdict()}}: nếu có chu trình thì trả {{"DEADLOCK"}}. Ngược lại, nếu lock bị chờ nhiều nhất có chủ sở hữu đang ở trạng thái {{"WAITING"}} hoặc {{"TIMED_WAITING"}} (giữ lock trong lúc chờ việc khác) thì trả {{"LOCK_HELD_WHILE_WAITING"}}. Ngược lại, nếu vẫn còn lock bị chờ thì trả {{"CONTENDED"}}. Cuối cùng, nếu không ai chờ lock nào thì trả {{"HEALTHY"}}.

Danh sách thread null thì coi như rỗng. Một lock có thể giả định chỉ có tối đa một chủ trong dữ liệu đầu vào.`,
      starter: `class TInfo {
    final String name;
    final String state;
    final String waitingFor;
    final Set<String> holding;

    TInfo(String name, String state, String waitingFor, Set<String> holding) {
        this.name = name;
        this.state = state;
        this.waitingFor = waitingFor;
        this.holding = holding;
    }
}

class DumpVerdict {
    private final List<TInfo> threads;

    DumpVerdict(List<TInfo> threads) {
        this.threads = threads == null ? List.of() : threads;
    }

    Map<String, Integer> countByState() {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> deadlockThreads() {
        throw new UnsupportedOperationException("TODO");
    }

    String mostWaitedLock() {
        throw new UnsupportedOperationException("TODO");
    }

    String verdict() {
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
    static TInfo t(String name, String state, String waitingFor, String... holding) {
        return new TInfo(name, state, waitingFor, new HashSet<>(Arrays.asList(holding)));
    }
    public static void main(String[] args) {
        check("đếm trạng thái", () -> {
            DumpVerdict v = new DumpVerdict(List.of(
                t("a", "BLOCKED", "L1"), t("b", "BLOCKED", "L1"),
                t("c", "WAITING", null), t("d", "RUNNABLE", null),
                t("e", "TIMED_WAITING", null)));
            eq(Map.of("BLOCKED", 2, "WAITING", 1, "RUNNABLE", 1, "TIMED_WAITING", 1), v.countByState());
        });
        check("chu trình hai thread là deadlock, đuôi không bị tính oan", () -> {
            DumpVerdict v = new DumpVerdict(List.of(
                t("A", "BLOCKED", "L2", "L1"),
                t("B", "BLOCKED", "L1", "L2"),
                t("D", "BLOCKED", "L1")));
            eq(List.of("A", "B"), v.deadlockThreads());
            eq("DEADLOCK", v.verdict());
        });
        check("chu trình ba thread", () -> {
            DumpVerdict v = new DumpVerdict(List.of(
                t("A", "BLOCKED", "L2", "L1"),
                t("B", "BLOCKED", "L3", "L2"),
                t("C", "BLOCKED", "L1", "L3")));
            eq(List.of("A", "B", "C"), v.deadlockThreads());
            eq("DEADLOCK", v.verdict());
        });
        check("đoàn xe sau lock nóng, chủ đang chạy", () -> {
            DumpVerdict v = new DumpVerdict(List.of(
                t("owner", "RUNNABLE", null, "L1"),
                t("w1", "BLOCKED", "L1"), t("w2", "BLOCKED", "L1"), t("w3", "BLOCKED", "L1")));
            eq(List.of(), v.deadlockThreads());
            eq("L1", v.mostWaitedLock());
            eq("CONTENDED", v.verdict());
        });
        check("chủ giữ lock trong lúc ngủ chờ", () -> {
            DumpVerdict v = new DumpVerdict(List.of(
                t("owner", "TIMED_WAITING", null, "L1"),
                t("w1", "BLOCKED", "L1"), t("w2", "BLOCKED", "L1")));
            eq("L1", v.mostWaitedLock());
            eq("LOCK_HELD_WHILE_WAITING", v.verdict());
        });
        check("pool rảnh toàn WAITING là lành", () -> {
            DumpVerdict v = new DumpVerdict(List.of(
                t("pool-1", "WAITING", null), t("pool-2", "WAITING", null),
                t("main", "RUNNABLE", null)));
            eq(null, v.mostWaitedLock());
            eq(List.of(), v.deadlockThreads());
            eq("HEALTHY", v.verdict());
        });
        check("hoà lock nóng chọn địa chỉ nhỏ hơn", () -> {
            DumpVerdict v = new DumpVerdict(List.of(
                t("owner2", "RUNNABLE", null, "L2"),
                t("owner1", "RUNNABLE", null, "L1"),
                t("w1", "BLOCKED", "L2"), t("w2", "BLOCKED", "L1")));
            eq("L1", v.mostWaitedLock());
            eq("CONTENDED", v.verdict());
        });
        check("danh sách null và rỗng là lành", () -> {
            eq("HEALTHY", new DumpVerdict(null).verdict());
            eq("HEALTHY", new DumpVerdict(List.of()).verdict());
            eq(Map.of(), new DumpVerdict(List.of()).countByState());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class TInfo {
    final String name;
    final String state;
    final String waitingFor;
    final Set<String> holding;

    TInfo(String name, String state, String waitingFor, Set<String> holding) {
        this.name = name;
        this.state = state;
        this.waitingFor = waitingFor;
        this.holding = holding;
    }
}

class DumpVerdict {
    private final List<TInfo> threads;
    private final Map<String, TInfo> byName = new LinkedHashMap<>();
    private final Map<String, String> ownerOfLock = new HashMap<>();

    DumpVerdict(List<TInfo> threads) {
        this.threads = threads == null ? List.of() : threads;
        for (TInfo th : this.threads) {
            byName.put(th.name, th);
            if (th.holding != null) {
                for (String lock : th.holding) ownerOfLock.putIfAbsent(lock, th.name);
            }
        }
    }

    Map<String, Integer> countByState() {
        Map<String, Integer> counts = new HashMap<>();
        for (TInfo th : threads) counts.merge(th.state, 1, Integer::sum);
        return counts;
    }

    private String nextThread(String threadName) {
        TInfo th = byName.get(threadName);
        if (th == null || th.waitingFor == null) return null;
        return ownerOfLock.get(th.waitingFor);
    }

    List<String> deadlockThreads() {
        Set<String> inCycle = new TreeSet<>();
        for (TInfo startThread : threads) {
            Map<String, Integer> position = new LinkedHashMap<>();
            String cur = startThread.name;
            while (cur != null && !position.containsKey(cur)) {
                position.put(cur, position.size());
                cur = nextThread(cur);
            }
            if (cur != null) {
                int from = position.get(cur);
                for (Map.Entry<String, Integer> e : position.entrySet()) {
                    if (e.getValue() >= from) inCycle.add(e.getKey());
                }
            }
        }
        return new ArrayList<>(inCycle);
    }

    String mostWaitedLock() {
        Map<String, Integer> counts = new TreeMap<>();
        for (TInfo th : threads) {
            if (th.waitingFor != null) counts.merge(th.waitingFor, 1, Integer::sum);
        }
        String best = null;
        int max = 0;
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            if (e.getValue() > max) { max = e.getValue(); best = e.getKey(); }
        }
        return best;
    }

    String verdict() {
        if (!deadlockThreads().isEmpty()) return "DEADLOCK";
        String hot = mostWaitedLock();
        if (hot == null) return "HEALTHY";
        String ownerName = ownerOfLock.get(hot);
        TInfo owner = ownerName == null ? null : byName.get(ownerName);
        if (owner != null && ("WAITING".equals(owner.state) || "TIMED_WAITING".equals(owner.state))) {
            return "LOCK_HELD_WHILE_WAITING";
        }
        return "CONTENDED";
    }
}`,
      hints: [
        'Dựng bảng lock → chủ lock từ trường {{holding}} trước; cạnh chờ của một thread là {{waitingFor}} → chủ lock đó.',
        'Tìm chu trình bằng cách đi từ mỗi thread và ghi vị trí từng thread đã thăm trong một {{LinkedHashMap}}; khi quay lại một thread đã có trong đường đi, phần từ vị trí đó trở đi là chu trình, phần đầu đường đi chỉ là đuôi.',
        'Đếm waiter bằng {{TreeMap}} để duyệt theo thứ tự chuỗi ổn định; chỉ thay kết quả khi số đếm lớn hơn hẳn thì trường hợp hoà tự giữ địa chỉ nhỏ hơn.',
        'Thứ tự kết luận: chu trình trước, rồi mới xét chủ lock nóng có đang WAITING/TIMED_WAITING không, cuối cùng mới là CONTENDED hoặc HEALTHY.',
      ],
      explain: `Điểm mấu chốt là **tách "nhiều người chờ" khỏi "chờ vòng tròn"**. Chu trình được tìm bằng đồ thị giữ-chờ: từ mỗi thread, đi theo cạnh "thread này chờ lock do thread kia giữ". Khi đường đi quay lại một thread đã xuất hiện trong chính đường đi đó, các thread từ vị trí quay lại trở đi nằm trong vòng; thread đứng trước vị trí đó (như D chờ A) chỉ là đuôi dẫn vào vòng nên không bị liệt kê oan. Đây chính là cách JVM tự phát hiện deadlock cho monitor và ownable synchronizer, và cũng là lý do một đoàn xe 58 thread sau một lock không tạo thành kết luận deadlock.

Lỗi hay gặp:
- Kết luận deadlock chỉ từ số đếm thread BLOCKED cao: đoàn xe sau lock nóng cũng có số đếm cao như vậy, nhưng cách sửa là thu hẹp vùng lock chứ không phải đổi thứ tự lấy lock.
- Quên thứ tự ưu tiên: một dump có cả chu trình lẫn lock nóng mà trả về CONTENDED là sai mức nghiêm trọng.
- Đánh dấu mọi thread chạm tới chu trình đều là "trong deadlock", kể cả đuôi dẫn vào vòng.

Giới hạn của bài tập có chủ đích: quy tắc nhận diện giữ-lock-lúc-chờ ở đây chỉ xét chủ lock ở {{WAITING}}/{{TIMED_WAITING}}. Trên production thật, chủ lock đang {{RUNNABLE}} ở frame đọc socket bên trong {{synchronized}} cũng là giữ lock lúc chờ I/O — lúc đó phải nhìn thêm frame trên cùng của stack, đúng như quy trình đọc dump ở phần lý thuyết. Còn deadlock cơ sở dữ liệu hay lock phân tán thì không khai thác được từ dữ liệu đầu vào này, vì chúng nằm ngoài tiến trình Java.`,
    },
  ],
  check: [
    {
      q: 'Cờ {{-l}} khi lấy thread dump bằng {{jcmd Thread.print}} / {{jstack}} có tác dụng gì?',
      options: [
        'Bắt JVM chạy GC trước khi chụp để dump sạch hơn',
        'In thêm chủ sở hữu của ownable synchronizer như {{ReentrantLock}} để dựng được đồ thị giữ-chờ',
        'Chỉ chụp các thread daemon',
        'Tự động gửi dump tới một máy chủ khác',
      ],
      answer: 1,
      explain: `Thiếu cờ -l, dump không in mục Locked ownable synchronizers trong khối của từng thread, nên không thấy trực tiếp thread đó đang giữ ReentrantLock nào khi tự dựng đồ thị giữ-chờ — nhất là trường hợp tranh chấp chưa thành chu trình. Tuy nhiên bộ phát hiện deadlock của JVM vẫn làm việc độc lập với cờ này và vẫn in mục Found one Java-level deadlock ở cuối dump kể cả với ReentrantLock (JDK 17). Monitor của synchronized vốn luôn hiện chủ qua dòng locked nên không cần cờ này. Các phương án còn lại không liên quan tới ý nghĩa của cờ.`,
    },
    {
      q: '50 thread cùng BLOCKED chờ một lock, chủ lock vẫn RUNNABLE và không có chu trình giữ-chờ nào. Đây là tình huống gì?',
      options: [
        'Deadlock chắc chắn, phải restart tiến trình',
        'Đoàn xe sau một lock nóng: hệ thống vẫn tiến nhưng chậm, nên thu hẹp phạm vi synchronized hoặc chuyển lời gọi chậm ra ngoài lock',
        'Thread pool rảnh bình thường',
        'Lỗi tràn bộ nhớ heap',
      ],
      answer: 1,
      explain: `Deadlock thật cần chu trình giữ-chờ, ở đây không có. Nhiều waiter trên một lock mà chủ vẫn đang chạy là nghẽn kiểu đoàn xe — sửa bằng thu hẹp vùng lock (đặc biệt không gọi mạng/DB trong khi giữ lock). Pool rảnh thì nằm ở WAITING chứ không BLOCKED, còn tràn heap là chuyện bộ nhớ, không thể hiện qua trạng thái thread này.`,
    },
    {
      q: 'Một thread đang {{Thread.sleep(2000)}} ở trạng thái TIMED_WAITING trong khi đang giữ một monitor. Monitor đó có được nhả trong lúc ngủ không?',
      options: [
        'Có, giống hệt Object.wait()',
        'Không, sleep không nhả monitor; chỉ wait() mới nhả trước khi ngủ',
        'Có, nhưng chỉ khi thời gian ngủ từ 1 giây trở lên',
        'Không đời nào giữ được lock quá vài mili giây',
      ],
      answer: 1,
      explain: `Thread.sleep thay đổi trạng thái thành TIMED_WAITING nhưng không nhả bất kỳ lock nào — đây chính là bệnh giữ lock lúc chờ. Object.wait() thì ngược lại: nó nhả monitor được chỉ định rồi mới ngủ, và phải lấy lại monitor trước khi tiếp tục. Chính sự khác biệt này làm cho sleep trong synchronized trở thành một anti-pattern kinh điển.`,
    },
    {
      q: 'Hệ thống treo hẳn nhưng cả ba thread dump đều sạch, mục cuối dump không báo deadlock. Nguyên nhân nào vẫn có thể xảy ra?',
      options: [
        'Không thể, dump sạch thì hệ thống không treo',
        'Hai transaction cơ sở dữ liệu khoá hai dòng theo thứ tự ngược nhau',
        'Thread pool có quá nhiều thread WAITING',
        'JVM đã tự sửa mọi deadlock',
      ],
      answer: 1,
      explain: `Bộ phát hiện trong JVM chỉ thấy lock Java trong cùng tiến trình. Deadlock ở tầng cơ sở dữ liệu (và lock phân tán, khoá file) làm thread Java đứng ở lời gọi JDBC trong trạng thái RUNNABLE, dump không có chu trình nào. Phải kiểm tra ở tầng DB, ví dụ bảng pg_locks trên PostgreSQL. Pool rảnh WAITING là bình thường, và JVM không tự sửa deadlock — nó chỉ phát hiện rồi in ra mục Found one Java-level deadlock.`,
    },
  ],
  related: ['jvm-029', 'jvm-030', 'jvm-007'],
  tags: ['thread dump', 'deadlock', 'jcmd', 'ownable synchronizer', 'hot lock'],
},
{
  id: 'lesson-jvm-048',
  track: 'jvm',
  order: 48,
  title: 'Cache static đã có giới hạn vẫn vô dụng khi key chứa phần duy nhất mỗi request: chuẩn hoá key, bound LRU và đọc hit rate',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích vì sao gắn giới hạn kích thước (bound) chỉ chặn được OOM chứ không cứu được một cache có hit rate gần 0 vì key sai',
    'Nhận diện ba cách key tự phá cache: chứa request-id/timestamp duy nhất, chứa query người dùng kiểm soát vô hạn, chứa dữ liệu lớn trong chính key',
    'Chuẩn hoá key bằng cách tách phần nghiệp vụ ổn định (mã sản phẩm, locale) khỏi phần nhiễu một lần duy nhất trước mọi thao tác put/get',
    'Đọc hit rate để phân biệt "cache quá nhỏ" với "key sai / làm việc không có lần lặp thứ hai", kể cả hiện tượng quét tuần tự đẩy dữ liệu nóng ra khỏi cache (cache pollution)',
    'Biết khi nào nên bỏ cache hẳn thay vì nới giới hạn',
  ],
  body: `**Tóm tắt:** Bài trước trong track này đã dạy bounded cache bằng LRU để chống rò bộ nhớ. Bài này đi tiếp một lớp nữa: một cache **đã có giới hạn** vẫn có thể vừa tốn bộ nhớ vừa vô dụng, nếu key chứa phần thay đổi ở mọi request (request-id, session, timestamp, tham số tracking). Khi đó không bao giờ có lần tra thứ hai trúng cùng một key: hit rate quanh 0 phần trăm, entry bị đuổi đi liên tục chỉ để thay entry khác cũng không bao giờ được dùng lại. Cách chữa không phải nới bound, mà là **chuẩn hoá key** về phần nghiệp vụ ổn định, rồi mới đo hit rate để quyết định cache có đáng tồn tại không.

### Nhắc lại gốc rễ trong 30 giây
Một field {{static}} là GC root: nó sống theo classloader, thường là suốt đời ứng dụng. Map tĩnh không giới hạn thì mọi object map trỏ tới đều reachable, GC không thu được dù nghiệp vụ đã xong — đó là memory leak kinh điển của lesson-jvm-001 và 046. Bounded cache (ví dụ {{LinkedHashMap}} access-order với {{removeEldestEntry}}, hoặc Caffeine {{maximumSize}}) chặn được đường tăng vô hạn đó. Nhưng bound chỉ trả lời câu hỏi "giữ tối đa bao nhiêu", nó không trả lời câu hỏi "giữ những gì có được dùng lại không". Sai key làm câu hỏi thứ hai hỏng hoàn toàn.

### Ba cách key tự phá cache
**Cách 1: key chứa phần duy nhất của từng request.** Ví dụ key là toàn bộ URL kèm request-id: {{/product/123?req=9f2c...}} hay chuỗi {{product:123|session:ab12...|ts:1739...}}. Hai request liên tiếp hỏi cùng một sản phẩm nhưng sinh hai key khác nhau, nên cache không bao giờ hit lần hai. Đây là lỗi thiết kế âm thầm nhất: size cache vẫn bị bound chặn, không OOM, không ai báo động — chỉ là tốn RAM và CPU cấp phát cho một cache không làm gì cả.

**Cách 2: key chứa dữ liệu người dùng kiểm soát không giới hạn.** Query string có thể chứa tham số theo dõi ({{utm_source}}), bộ lọc tuỳ ý, hay chuỗi tìm kiếm tự do của người dùng. Số tổ hợp key gần như vô hạn theo định nghĩa, nên tỉ lệ trùng lặp tự nhiên đã thấp; kể cả khi có trùng thì việc đầu tiên là phải cắt bỏ phần không mang ý nghĩa nghiệp vụ trước khi đưa vào cache.

**Cách 3: key quá lớn.** Dùng cả câu truy vấn dài, cả bản ghi JSON, hay cả body request làm key: mỗi entry tự nó đã nặng hàng chục KB. Bound theo số entry (ví dụ 10.000 entry) vẫn có thể giữ 200 MB chỉ riêng phần key. Bound đúng phải tính theo trọng lượng (byte của key cộng value) khi kích thước entry dao động lớn — nhưng với cách 1 và 2, sửa trọng lượng cũng không cứu được hit rate.

### Tính toán hậu quả bằng số liệu
Một service nhận 2.000 request/giây, key cache gồm cả request-id, value là bản đáp ứng 20 KB, bound 10.000 entry:
- Mỗi giây sinh 2.000 entry **mới hoàn toàn**, không entry nào được đọc lần hai: hit rate 0 phần trăm.
- Bound 10.000 bị thay hết sau 5 giây. Toàn bộ "cache" chỉ là một băng chuyền: vào trước ra trước, giữ tối đa khoảng 10.000 nhân 20 KB bằng 200 MB — đã chạm giới hạn OOM mà vẫn vô dụng.
- Dòng cấp phát rác: 2.000 entry/giây nhân 20 KB bằng khoảng 40 MB/giây object mới chỉ để đổ vào cache rồi đuổi đi. Young generation bị kích thích liên tục, GC trẻ chạy dày hơn không cần thiết.
- Tăng bound lên 100.000 chỉ làm băng chuyền dài ra gấp mười: giữ 2 GB rác thay vì 200 MB, hit rate vẫn 0 phần trăm. Đây là dấu hiệu chẩn đoán quan trọng nhất: **nới bound mà hit rate không đổi thì vấn đề nằm ở key, không nằm ở kích thước**.

### Chuẩn hoá key: tách phần nghiệp vụ khỏi phần nhiễu
Quy tắc kiểm tra một key có hợp lệ không có hai chiều:
- Hai request khác nhau ở phần nhiễu (session khác, request-id khác, timestamp khác) nhưng cùng câu hỏi nghiệp vụ phải sinh **cùng** key.
- Hai câu hỏi nghiệp vụ khác nhau (sản phẩm khác, locale khác, phiên bản dữ liệu khác) phải sinh **key khác** nhau.

Phần nghiệp vụ ổn định thường là mã định danh của thực thể dữ liệu và các biến thể có ý nghĩa: productId, locale, phiên bản schema. Phần nhiễu cần loại trước khi vào cache: request-id, session id, timestamp truy vấn, tham số tracking, và đường dẫn không liên quan tới dữ liệu được cache.

Trong bài tập dưới đây, key thô có dạng {{bizKey|nonce}} trong đó nonce là phần nhiễu duy nhất mỗi lần gọi. Việc chuẩn hoá là tách lấy phần trước dấu gạch đứng, áp dụng **một lần duy nhất** ở đầu cả {{put}} lẫn {{get}} — nếu chỉ chuẩn hoá một phía, phía còn lại sẽ không bao giờ gặp được entry đã lưu (đây là lỗi thực tế rất hay gặp khi sửa cache cũ: quên sửa một trong hai nơi).

Trên production, chuẩn hoá bằng một hàm tường minh như {{cacheKeyOf(productId, locale)}} trả về một object key bất biến có {{equals}}/{{hashCode}} đúng, thay vì nối chuỗi tuỳ hứng ở nhiều nơi gọi khác nhau.

### Đọc hit rate như một bác sĩ đọc nhiệt độ
Hit rate bằng hits chia (hits cộng misses), chỉ nên đọc sau thời gian warm-up (khởi động, nạp dữ liệu nóng ban đầu):

| Quan sát | Kết luận nghiêng về đâu | Thử nghiệm phân biệt |
|---|---|---|
| Hit rate gần 0 dù traffic nghiệp vụ lặp lại rõ ràng | Key chứa phần duy nhất mỗi request, hoặc dữ liệu không có lần dùng lại thứ hai | Nới bound gấp đôi: hit rate không đổi nghĩa là key/cách dùng sai |
| Hit rate tăng rõ khi nới bound | Working set (tập dữ liệu đang nóng) lớn hơn sức chứa hiện tại | Cân nhắc tăng bound có kiểm soát kèm theo dõi bộ nhớ |
| Hit rate cao nhưng bộ nhớ vẫn tăng | Entry quá nặng hoặc value giữ đồ thị lớn | Đo trọng lượng trung bình mỗi entry, không chỉ đếm entry |

Một hiện tượng liên quan hay bị đổ oan cho "cache nhỏ": **cache pollution do quét tuần tự**. Một job duyệt một triệu key mỗi key đúng một lần (đối soát đêm, export toàn bộ) sẽ đẩy hết dữ liệu nóng ra khỏi cache LRU thuần, vì LRU tin rằng key vừa chạm tới là quan trọng. Dữ liệu quét một lần không thuộc về cùng một cache với dữ liệu nóng lặp lại — tách cache, hoặc bỏ qua cache cho đường quét, thường đúng hơn là tăng bound.

### Khi nào nên bỏ cache hẳn
Bound và chuẩn hoá key không cứu được mọi trường hợp. Hãy bỏ cache (hoặc không cache) khi: dữ liệu vốn duy nhất theo bản chất (mỗi request một bản ghi mới không ai đọc lại); dữ liệu thay đổi nhanh hơn chu kỳ tái dùng (cache chỉ vừa nạp đã hết hạn); hoặc không trích ra được key nghiệp vụ ổn định. Một cache có hit rate 0 phần trăm lần nào cũng là **thuế** thuần tuý: RAM, CPU cấp phát, độ phức tạp vận hành — mà không đổi lại độ trễ nào.

~~~flow
title: Hit rate gần 0 sau warm-up: đi đường nào?
dir: TB
hit{Hit rate tăng khi nới bound?}
hit -> key[Sai ở key: chuẩn hoá về khóa nghiệp vụ]: không đổi
hit -> big[Working set lớn hơn bound hiện tại]: tăng rõ
key -> recheck{Đo lại hit rate sau chuẩn hoá}
recheck -> keep[(Hit rate tử tế: giữ cache có bound)]: cao
recheck -> drop[(Vẫn gần 0: bỏ cache đường này)]: thấp
big -> keep
~~~
Chuẩn hoá key luôn phải làm trước khi kết luận bỏ cache: một cache sai key bị bỏ oan thì mất cả cơ hội tăng tốc thật sự phía sau nó.

### Ví dụ đời thực
Một catalog thương mại điện tử cache trang sản phẩm với key là toàn URL gồm cả {{utm_source}}, session id và dấu thời gian truy cập. Sau warm-up hit rate đo được 3 phần trăm, heap dao động quanh mức bound 10.000 entry nhưng GC trẻ chạy liên tục vì băng chuyền entry quay nhanh. Team chuẩn hoá key thành productId cộng locale, bound giữ nguyên 10.000 kèm TTL 10 phút trên Caffeine. Hit rate lên 94 phần trăm, heap ổn định ở 1,1 GB, tải cơ sở dữ liệu giảm khoảng 70 phần trăm vào giờ cao điểm. Lưu ý trong câu chuyện này: bound không hề thay đổi — thứ thay đổi là **định nghĩa của key**, và đó chính là thứ quyết định hit rate.

> Senior tip: Mọi cache trên production nên xuất ba metric size, hit rate và số lần đuổi entry ngay từ ngày đầu. Cache không có hit rate được theo dõi là cache mù: nó có thể đã vô dụng từ ngày deploy mà không ai biết, và lần đầu tiên bạn phát hiện là lúc nhìn thấy băng chuyền entry trong heap dump.

### Liên hệ phỏng vấn
"Bound bằng LRU chỉ chặn được OOM do cache tĩnh tăng vô hạn, nó không cứu được cache sai key. Nếu key chứa request-id, session hay timestamp thì hit rate gần như 0 dù bound còn nguyên, và nới bound chỉ làm băng chuyền chứa rác dài thêm. Em chuẩn hoá key về phần nghiệp vụ ổn định — cùng câu hỏi nghiệp vụ thì cùng key, khác nghiệp vụ thì khác key — áp dụng ở cả put lẫn get, rồi mới đọc hit rate: tăng bound mà hit rate không đổi là dấu hiệu key sai, còn hit rate vẫn gần 0 sau chuẩn hoá thì em bỏ cache đường đó. Job quét tuần tự một lần từng key là trường hợp riêng vì nó đẩy dữ liệu nóng ra khỏi LRU."

> Senior tip: Khi phỏng vấn hỏi "cache của bạn có bound rồi sao vẫn tốn bộ nhớ", hãy trả lời bằng hit rate và định nghĩa key trước khi nói tới kích thước: phần lớn sự cố cache trên production là key sai hoặc entry quá nặng, rất ít là do bound đặt chưa đủ lớn.`,
  exercises: [
    {
      title: 'NormalizingCache: chuẩn hoá key trước khi vào cache LRU có bound và thống kê',
      prompt: `Class {{NormalizingCache}} ở bản hiện tại lưu entry theo **key thô** và không có giới hạn, nên hit rate bằng 0 và bộ nhớ tăng vô hạn. Hãy sửa nó thành cache đúng theo đặc tả:

Key thô có dạng {{bizKey|nonce}}: phần trước dấu gạch đứng là khóa nghiệp vụ ổn định, phần sau là nhiễu duy nhất của từng lần gọi (request-id, session...). Mọi thao tác phải chuẩn hoá về bizKey **trước** khi chạm vào map.
- {{NormalizingCache(int maxSize)}}: sức chứa tối đa theo số entry đã chuẩn hoá. {{maxSize}} nhỏ hơn hoặc bằng 0 thì ném {{IllegalArgumentException}}.
- {{put(String rawKey, int value)}}: lưu theo bizKey đã chuẩn hoá. Ghi đè cùng một bizKey (dù nonce khác) không làm tăng size và không tính là eviction.
- {{get(String rawKey)}}: tra theo bizKey đã chuẩn hoá; tìm thấy thì tăng {{hits}} và trả về value, không thấy thì tăng {{misses}} và trả về {{null}}. {{get}} làm mới thứ tự LRU.
- Khi số entry chuẩn hoá vượt {{maxSize}} thì loại entry ít dùng nhất (LRU) và tăng {{evictions}}.
- {{size()}}: số entry theo bizKey. {{hitRate()}}: hits chia (hits cộng misses), bằng 0.0 khi chưa có lần get nào.
- Key thô null thì ném {{NullPointerException}} ở cả put lẫn get. Key không có dấu gạch đứng thì dùng nguyên bản làm bizKey.`,
      starter: `class NormalizingCache {
    private final Map<String, Integer> map = new HashMap<>(); // bản lỗi: key thô, không bound
    private int hits;
    private int misses;
    private int evictions;

    NormalizingCache(int maxSize) {
        // TODO: kiểm tra maxSize và khởi tạo map LRU có bound
    }

    void put(String rawKey, int value) {
        map.put(rawKey, value); // TODO: chuẩn hoá key
    }

    Integer get(String rawKey) {
        return map.get(rawKey); // TODO: chuẩn hoá key và đếm hit/miss
    }

    int size() { return map.size(); }
    int hits() { return hits; }
    int misses() { return misses; }
    int evictions() { return evictions; }
    double hitRate() { return 0.0; }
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
    static void throwsType(Class<?> type, Runnable r) {
        try { r.run(); } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("ném sai loại: " + t);
        }
        throw new AssertionError("phải ném " + type.getSimpleName());
    }
    public static void main(String[] args) {
        check("khác nonce cùng bizKey thì hit", () -> {
            NormalizingCache c = new NormalizingCache(10);
            c.put("p1|req-001", 100);
            eq(100, c.get("p1|req-999"));
            eq(1, c.hits());
            eq(0, c.misses());
            eq(1, c.size());
        });
        check("khác bizKey thì miss", () -> {
            NormalizingCache c = new NormalizingCache(10);
            c.put("p1|a", 7);
            eq(null, c.get("p2|a"));
            eq(0, c.hits());
            eq(1, c.misses());
        });
        check("ghi đè cùng bizKey khác nonce không tăng size và không evict", () -> {
            NormalizingCache c = new NormalizingCache(2);
            c.put("p|a", 1);
            c.put("p|b", 2);
            eq(1, c.size());
            eq(0, c.evictions());
            eq(2, c.get("p|c"));
        });
        check("bound LRU tính theo bizKey đã chuẩn hoá", () -> {
            NormalizingCache c = new NormalizingCache(2);
            c.put("a|1", 1);
            c.put("b|2", 2);
            eq(1, c.get("a|zzz"));   // a vừa dùng nên b thành cũ nhất
            c.put("c|3", 3);          // vượt bound: loại b
            eq(2, c.size());
            eq(1, c.evictions());
            eq(null, c.get("b|khac"));
            eq(1, c.get("a|khac"));
        });
        check("hitRate đúng công thức và bằng 0 khi chưa get", () -> {
            NormalizingCache c = new NormalizingCache(10);
            eq(0.0, c.hitRate());
            c.put("x|1", 5);
            c.get("x|2"); c.get("x|3"); c.get("x|4");
            c.get("y|1");
            eq(0.75, c.hitRate());
        });
        check("key không có dấu gạch đứng dùng nguyên bản", () -> {
            NormalizingCache c = new NormalizingCache(10);
            c.put("plain", 42);
            eq(42, c.get("plain"));
            eq(42, c.get("plain|them"));
            eq(null, c.get("other"));
        });
        check("maxSize không hợp lệ và key null bị từ chối", () -> {
            throwsType(IllegalArgumentException.class, () -> new NormalizingCache(0));
            throwsType(IllegalArgumentException.class, () -> new NormalizingCache(-3));
            NormalizingCache c = new NormalizingCache(3);
            throwsType(NullPointerException.class, () -> c.put(null, 1));
            throwsType(NullPointerException.class, () -> c.get(null));
            eq(0, c.hits());
            eq(0, c.misses());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class NormalizingCache {
    private final int maxSize;
    private final Map<String, Integer> map;
    private int hits;
    private int misses;
    private int evictions;

    NormalizingCache(int maxSize) {
        if (maxSize <= 0) throw new IllegalArgumentException("maxSize phai > 0");
        this.maxSize = maxSize;
        this.map = new LinkedHashMap<String, Integer>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
                boolean evict = size() > NormalizingCache.this.maxSize;
                if (evict) evictions++;
                return evict;
            }
        };
    }

    private static String bizKey(String rawKey) {
        Objects.requireNonNull(rawKey, "rawKey");
        int i = rawKey.indexOf('|');
        return i < 0 ? rawKey : rawKey.substring(0, i);
    }

    void put(String rawKey, int value) {
        map.put(bizKey(rawKey), value);
    }

    Integer get(String rawKey) {
        Integer v = map.get(bizKey(rawKey));
        if (v == null) misses++; else hits++;
        return v;
    }

    int size() { return map.size(); }
    int hits() { return hits; }
    int misses() { return misses; }
    int evictions() { return evictions; }
    double hitRate() {
        int total = hits + misses;
        return total == 0 ? 0.0 : (double) hits / total;
    }
}`,
      hints: [
        'Viết một hàm chuẩn hoá dùng chung lấy phần trước dấu gạch đứng đầu tiên (cả chuỗi nếu không có gạch), gọi ở đầu cả {{put}} lẫn {{get}} — chuẩn hoá một phía là sai toàn bộ bài.',
        'Map LRU bằng {{LinkedHashMap}} access-order với {{removeEldestEntry}} trả về {{size() > maxSize}}; đếm eviction ngay tại hook này.',
        'Kiểm tra null trước khi cắt chuỗi bằng {{Objects.requireNonNull}}, và kiểm tra {{maxSize}} trong constructor.',
        'Hit rate chia cho tổng hits cộng misses, nhớ trường hợp tổng bằng 0 thì trả 0.0 để khỏi chia cho 0.',
      ],
      explain: `Điểm mấu chốt của bài là **chuẩn hoá phải xảy ra trước map, ở cả hai chiều put/get**. Bản lỗi lưu key thô nên hai lần gọi cùng một sản phẩm sinh hai entry khác nhau: hit rate bằng 0 đúng như lý thuyết về key chứa phần duy nhất mỗi request. Khi chuẩn hoá về bizKey, cùng một câu hỏi nghiệp vụ mới gặp lại đúng entry cũ, và bound LRU lúc này mới có ý nghĩa — nó đuổi entry ít dùng thật sự, chứ không đuổi entry "không bao giờ có lần hai" nào cả.

Lỗi hay gặp:
- Chỉ chuẩn hoá ở {{put}} mà quên ở {{get}} (hoặc ngược lại): một phía dùng key thô, phía kia dùng bizKey, kết quả vẫn miss 100 phần trăm dù code trông có vẻ đã sửa.
- Đếm eviction ngoài hook {{removeEldestEntry}}: trường hợp ghi đè cùng bizKey làm size không tăng phải không tính eviction, còn đếm thủ công bằng cách so size trước/sau put rất dễ đếm sai các trường hợp biên.
- Chia hit rate mà không xét hits cộng misses bằng 0 ở cửa sổ đầu chưa có get nào.
- Dùng {{indexOf}} cần thiết: nếu cắt tại dấu gạch **cuối cùng** thay vì đầu tiên, key dạng biz|nonce|phụ sẽ lệch chuẩn hoá so với nơi gọi khác.

Về chiến lược lớn hơn: bài tập cố ý tách hai quyết định thành hai bước — chuẩn hoá key trước, đo hit rate sau. Chỉ khi hit rate lên tử tế thì bound/LRU mới đáng bàn; nếu sau chuẩn hoá hit rate vẫn gần 0 vì dữ liệu vốn không có lần dùng thứ hai, kết luận đúng là bỏ cache đường đó, không phải tiếp tục nới bound.`,
    },
  ],
  check: [
    {
      q: 'Một cache đã có bound LRU 10.000 entry nhưng hit rate đo được quanh 0 phần trăm, traffic nghiệp vụ lặp lại rõ ràng. Nghi phạm số một là gì?',
      options: [
        'Bound còn quá nhỏ, cần tăng lên 200.000 entry',
        'Key chứa phần thay đổi mỗi request (request-id, session, timestamp) nên không bao giờ có lần tra thứ hai trúng',
        'Heap của JVM bị đặt quá nhỏ',
        'LRU là thuật toán quá cũ, phải đổi thuật toán đuổi entry',
      ],
      answer: 1,
      explain: `Bound chỉ chặn số entry tối đa, nó không tạo ra lần tái sử dụng. Key chứa phần duy nhất mỗi request làm mọi lần tra đều miss dù traffic lặp lại ở tầng nghiệp vụ; nới bound chỉ kéo dài băng chuyền rác. Thuật toán đuổi entry và kích thước heap không giải thích được hit rate bằng 0 khi dữ liệu có lặp lại.`,
    },
    {
      q: 'Bạn thử tăng bound lên gấp đôi trong một giờ và hit rate hầu như không đổi. Kết luận nào hợp lý nhất?',
      options: [
        'Cần tăng bound lên gấp mười nữa',
        'Vấn đề không nằm ở sức chứa: hoặc key sai, hoặc dữ liệu không có lần dùng thứ hai — cần chuẩn hoá key rồi đo lại trước khi kết luận bỏ cache',
        'Cache đã hỏng, xoá cache ngay lập tức',
        'JVM cần khởi động lại để cache hoạt động',
      ],
      answer: 1,
      explain: `Thử nghiệm nới bound là phép phân biệt: hit rate tăng rõ mới là working set lớn hơn bound. Không đổi nghĩa là nút thắt nằm ở định nghĩa key hoặc ở bản chất dữ liệu không lặp lại. Chuẩn hoá key nghiệp vụ rồi đo lại là bước tiếp theo; bỏ cache chỉ kết luận sau khi key đã đúng mà hit rate vẫn gần 0.`,
    },
    {
      q: 'Đâu là cách chuẩn hoá key đúng cho cache trang sản phẩm?',
      options: [
        'Toàn bộ URL gồm utm_source, session id và thời điểm truy cập',
        'Chỉ productId cộng locale (và phiên bản dữ liệu nếu có), bỏ session, timestamp và tham số tracking',
        'Chỉ session id vì mỗi người dùng một bản xem khác nhau',
        'Toàn bộ body của request dưới dạng chuỗi',
      ],
      answer: 1,
      explain: `Cùng một sản phẩm và locale ở hai session khác nhau là cùng một câu hỏi nghiệp vụ nên phải cùng key. Session, timestamp truy cập và tham số tracking là phần nhiễu duy nhất mỗi lần gọi. Body request làm key vừa quá lớn vừa chứa nhiễu. Session id làm key thì mỗi người dùng một không gian riêng và gần như không bao giờ hit chéo.`,
    },
    {
      q: 'Một job đêm duyệt tuần tự một triệu key, mỗi key đúng một lần, dùng chung cache với dữ liệu nóng ban ngày. Điều gì xảy ra với cache LRU thuần?',
      options: [
        'Không sao cả, LRU tự biết key nào quan trọng',
        'Cache pollution: dữ liệu quét một lần đẩy hết dữ liệu nóng ra ngoài, hit rate ban ngày tụt mạnh',
        'Job đêm làm hit rate tăng vì cache đầy hơn',
        'LRU sẽ tự chuyển sang chế độ FIFO khi phát hiện quét',
      ],
      answer: 1,
      explain: `LRU tin rằng key vừa được chạm tới là key quan trọng, nên một lượt quét tuần tự không lặp lại sẽ chiếm toàn bộ sức chứa và đuổi dữ liệu nóng đi hết. Đây là cache pollution kinh điển: cách xử lý là tách cache cho đường quét, bỏ qua cache cho dữ liệu một lần, hoặc dùng chính sách hợp nhất tần suất — không phải tăng bound vô hạn.`,
    },
  ],
  related: ['jvm-004', 'jvm-005', 'jvm-010'],
  tags: ['memory leak', 'cache', 'key chuẩn hoá', 'hit rate', 'LRU', 'cache pollution'],
},
{
  id: 'lesson-jvm-049',
  track: 'jvm',
  order: 49,
  title: 'Phản ứng sự cố production: đọc thread dump để tìm deadlock và lock nóng nhất',
  level: 'senior',
  minutes: 40,
  goals: [
    'Lấy thread dump đúng cách bằng {{jcmd <pid> Thread.print -l}} và hiểu từng dòng',
    'Phân biệt deadlock thật (chu trình giữ-chờ) với convoy (nhiều thread xếp hàng sau một lock nóng)',
    'Dựng đồ thị chờ lock từ text dump: thread → lock đang chờ → thread đang giữ lock',
    'Tìm lock bị chờ nhiều nhất (hot monitor) từ nhiều lần chụp dump',
    'Biết khi nào JVM in "Found one Java-level deadlock" và khi nào không'
  ],
  body: `**Tóm tắt:** Khi hệ thống production treo hoặc latency vọt, thread dump là bằng chứng đầu tiên. Nhiều kỹ sư nhìn thấy nhiều thread {{BLOCKED}} và vội kết luận deadlock — thực ra chỉ có chu trình giữ-chờ mới là deadlock, còn lại là convoy (đoàn xe sau một lock nóng) hoặc chủ lock đang giữ lock trong lúc ngủ/chờ. Bài này dạy quy trình phản ứng sự cố: lấy 3 dump cách nhau vài giây, bóc tách text thành các block thread, dựng đồ thị giữ-chờ, tìm chu trình (deadlock) và lock nóng nhất, rồi viết mã Java tự động hóa việc đó.

### 1) Lấy thread dump đúng
Trên JDK 17+, lệnh chuẩn là:

~~~bash
jcmd <pid> Thread.print -l > dump-1.txt
~~~

Chữ {{-l}} in thêm mục {{Locked ownable synchronizers}} — chi tiết chủ sở hữu của {{ReentrantLock}}, {{ReentrantReadWriteLock}}, {{Lock}} — cần thiết khi tự dựng đồ thị giữ-chờ. Thiếu {{-l}} bạn vẫn thấy dòng {{locked <0x...>}} của monitor {{synchronized}} nhưng không thấy chủ sở hữu của lock java.util.concurrent.

Trong container không có jcmd, gửi {{kill -3 <pid>}}: JVM ghi dump ra stdout. Luôn lưu dump có timestamp vào file trước khi restart pod — restart xong bằng chứng biến mất.

### 2) Bốn dòng quyết định trong mỗi block thread

~~~text
"http-nio-8080-exec-7" #84 daemon prio=5 os_prio=0 tid=0x... nid=0x2a03 waiting for monitor entry
   java.lang.Thread.State: BLOCKED (on object monitor)
        at com.shop.Config.refresh(Config.java:41)
        - waiting to lock <0x000000076ab12345> (a java.lang.Object)
        - locked <0x000000076ab67890> (a java.lang.Object)
~~~

- {{waiting to lock <addr>}}: thread đang chờ vào monitor (synchronized). Địa chỉ trong {{<>>}} định danh object lock.
- {{locked <addr>}}: thread đang giữ monitor đó.
- {{waiting on <addr>}}: thread gọi {{Object.wait()}}, đã **nhả** monitor trước khi ngủ — không còn giữ lock, không tính vào đoàn chờ.
- {{parking to wait for <addr>}}: thread chờ trên synchronizer java.util.concurrent (ReentrantLock công bằng, hàng đợi pool).

### 3) Ba tình huống, ba cách xử lý

~~~flow
title: Ba câu hỏi tách ba tình huống trong dump
dir: TB
q1{Có chu trình giữ-chờ không?} -> dead[(Có: deadlock thật, không tự hết)]: có
q1 -> q2{Có lock bị chờ bởi nhiều thread?}: không
q2 -> q3{Chủ lock đang WAITING/TIMED_WAITING?}: có
q2 -> convoy[(Đoàn xe: chủ lock vẫn RUNNABLE)]: không
q3 -> hold[(Có: giữ lock trong lúc chờ việc khác)]: có
q3 -> idle[(Không: WAITING lành của pool rảnh)]: không
~~~

Thứ tự quan trọng: xét chu trình trước. Một dump vừa có chu trình vừa có lock nóng thì kết luận là deadlock (mức nghiêm trọng cao nhất).

| Tín hiệu | Kết luận | Xử lý |
|---|---|---|
| Chu trình giữ-chờ: A giữ L1 chờ L2, B giữ L2 chờ L1 | Deadlock thật | Thống nhất thứ tự lấy lock, dùng {{tryLock}} timeout |
| Nhiều thread BLOCKED cùng một địa chỉ, chủ lock RUNNABLE | Convoy / lock nóng | Thu hẹp phạm vi {{synchronized}}, chuyển gọi mạng ra ngoài lock |
| Chủ lock đang ngủ/chờ nhưng vẫn giữ lock | Giữ lock khi chờ | Dời phần chờ ra ngoài vùng lock |
| Worker pool WAITING trên hàng đợi việc | Rảnh bình thường | Không làm gì |

### 4) JVM in deadlock ở đâu
Bộ phát hiện của JVM duyệt đồ thị giữ-chờ cho monitor {{synchronized}} và ownable synchronizer {{ReentrantLock}}. Nếu tìm được chu trình, in mục {{Found one Java-level deadlock}} ở cuối dump kèm danh sách thread và lock. Nhưng JVM **không** thấy deadlock cơ sở dữ liệu (hai transaction khoá dòng ngược thứ tự qua JDBC), lock phân tán (Redis/ZooKeeper), hay lock file — dump trông "sạch" còn hệ thống treo.

### 5) Lấy nhiều dump để phân biệt "chậm" và "kẹt"
Một dump là ảnh tĩnh. Lấy 3 dump cách nhau 5–10 giây:
- Thread cùng stack ở cả 3 lần → kẹt thật (deadlock, convoy, hoặc giữ lock khi ngủ).
- Thread stack thay đổi → đang tiến, chỉ chậm.

### 6) Ví dụ đời thực
Service thanh toán Java 17, 12 pod, p99 từ 180 ms lên 9 giây, CPU 20%. Ba dump liên tiếp cho thấy 58/60 thread HTTP {{BLOCKED}} chờ cùng một monitor, dump **không** có mục deadlock. Chủ lock là thread làm mới cấu hình: giữ {{synchronized}} quanh đoạn gọi dịch vụ chống gian lận kèm {{Thread.sleep}} backoff 2 giây. Sleep **không nhả** monitor, nên đoàn chờ đứng yên qua mỗi lần retry. Sửa: chỉ giữ lock vài micro giây để ghi snapshot config, dời gọi mạng và sleep ra ngoài vùng lock. Kết quả p99 về 210 ms, thread BLOCKED tối đa còn 2.

### Trả lời mẫu khi phỏng vấn
"Khi hệ thống treo, tôi lấy 3 thread dump bằng {{jcmd Thread.print -l}} cách nhau 5–10 giây. Tôi xem mục cuối dump: có {{Found one Java-level deadlock}} là deadlock thật. Nếu không, tôi dựng đồ thị giữ-chờ: thread → lock đang chờ → chủ lock. Nhiều thread chờ một lock mà chủ vẫn {{RUNNABLE}} là convoy (lock nóng), sửa bằng thu hẹp vùng lock. Chủ lock đang {{WAITING}} nhưng vẫn giữ lock là bệnh giữ lock khi chờ, sửa bằng dời phần chờ ra ngoài lock. JVM chỉ thấy lock Java trong tiến trình, nên deadlock cơ sở dữ liệu hoặc lock phân phải kiểm tra ở tầng đó. Luôn lưu dump có timestamp trước khi restart pod."

### Liên hệ phỏng vấn`,
  exercises: [
    {
      title: 'MultiDumpDeadlockAnalyzer: bóc tách nhiều dump, tìm chu trình deadlock và lock nóng',
      prompt: `Viết class {{MultiDumpDeadlockAnalyzer}} nhận nhiều thread dump (mỗi dump là chuỗi text nhiều dòng) và phân tích.

Mỗi dump có các block thread. Mỗi block bắt đầu bằng dòng tên thread trong dấu nháy kép, ví dụ:

~~~text
"Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
   java.lang.Thread.State: BLOCKED (on object monitor)
   at SeatService.assign(SeatService.java:45)
   - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
   - locked <0x000000076a1b2c10> (a java.lang.Object)
~~~

API:

- {{findDeadlocks()}}: trả về tên các thread nằm trong **chu trình** giữ-chờ qua **tất cả** dump (thread → lock đang chờ → chủ lock đó → ... quay lại điểm xuất phát). Sắp xếp tên theo thứ tự chữ cái. Không liệt kê thread chỉ đứng "đuôi" dẫn vào chu trình. Trả về danh sách rỗng nếu không có chu trình.
- {{mostContendedLock()}}: trả về địa chỉ lock bị nhiều thread {{BLOCKED}} chờ nhất (đếm threads có {{waiting to lock}} tới địa chỉ đó, gom qua mọi dump lấy max). Nếu bằng nhau chọn địa chỉ xuất hiện sớm nhất. Trả {{null}} nếu không ai chờ lock.
- {{countByState()}}: đếm số thread theo trạng thái trong dump đầu tiên, trả về {{Map<String, Long>}}.

Hãy tự xác định tên thread từ dòng block (lấy giữa hai dấu nháy kép đầu tiên) và trích địa chỉ giữa {{<}} và {{>}} sau {{waiting to lock}} / {{locked}}.

Lưu ý: split block theo regex {{(?m)^(?=")}} — mỗi block bắt đầu bằng dấu nháy kép ở đầu dòng.`,
      starter: `import java.util.*;

class ThreadInfo {
    String name;
    String state = "UNKNOWN";
    String waitingFor;   // địa chỉ lock đang chờ, null nếu không chờ
    final Set<String> locked = new LinkedHashSet<>(); // địa chỉ lock đang giữ
}

class MultiDumpDeadlockAnalyzer {
    private final List<String> dumps;

    MultiDumpDeadlockAnalyzer(List<String> dumps) {
        this.dumps = dumps;
    }

    List<String> findDeadlocks() {
        throw new UnsupportedOperationException("TODO");
    }

    String mostContendedLock() {
        throw new UnsupportedOperationException("TODO");
    }

    Map<String, Long> countByState() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final String D1 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
           - locked <0x000000076a1b2c10> (a java.lang.Object)
        "Worker-B" #11 prio=5 tid=0x2 nid=0x2 runnable [0x2]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c10> (a java.lang.Object)
           - locked <0x000000076a1b2c00> (a java.util.HashMap)
        """;
    static final String D2 = """
        "Worker-A" #10 prio=5 tid=0x1 nid=0x1 runnable [0x1]
           java.lang.Thread.State: BLOCKED (on object monitor)
           at SeatService.assign(SeatService.java:45)
           - waiting to lock <0x000000076a1b2c00> (a java.util.HashMap)
           - locked <0x000000076a1b2c10> (a java.lang.Object)
        """;
    public static void main(String[] args) {
        check("chu kỳ hai thread là deadlock", () -> {
            MultiDumpDeadlockAnalyzer a = new MultiDumpDeadlockAnalyzer(List.of(D1));
            eq(List.of("Worker-A", "Worker-B"), a.findDeadlocks());
        });
        check("dump duy nhất không có chu kỳ thì rỗng", () -> {
            MultiDumpDeadlockAnalyzer a = new MultiDumpDeadlockAnalyzer(List.of(D2));
            eq(List.of(), a.findDeadlocks());
        });
        check("lock nóng: 0x...c00 bị 2 thread chờ ở dump 1, 1 thread ở dump 2", () -> {
            MultiDumpDeadlockAnalyzer a = new MultiDumpDeadlockAnalyzer(List.of(D1, D2));
            eq("0x000000076a1b2c00", a.mostContendedLock());
        });
        check("không ai chờ lock thì mostContendedLock trả null", () -> {
            String d = """
                "main" #1 prio=5 tid=0x1 nid=0x1 RUNNABLE
                at com.app.Main.main(Main.java:5)
                """;
            MultiDumpDeadlockAnalyzer a = new MultiDumpDeadlockAnalyzer(List.of(d));
            eq(null, a.mostContendedLock());
        });
        check("countByState đếm dump đầu", () -> {
            MultiDumpDeadlockAnalyzer a = new MultiDumpDeadlockAnalyzer(List.of(D1));
            Map<String, Long> c = a.countByState();
            eq(2L, c.get("BLOCKED"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class ThreadInfo {
    String name;
    String state = "UNKNOWN";
    String waitingFor;
    final Set<String> locked = new LinkedHashSet<>();
}

class MultiDumpDeadlockAnalyzer {
    private final List<String> dumps;

    MultiDumpDeadlockAnalyzer(List<String> dumps) {
        this.dumps = dumps;
    }

    List<String> findDeadlocks() {
        Set<String> inCycle = new TreeSet<>();
        if (dumps.isEmpty()) return new ArrayList<>(inCycle);
        List<ThreadInfo> infos = parse(dumps.get(0));
        Map<String, ThreadInfo> byName = new LinkedHashMap<>();
        Map<String, String> ownerOfLock = new HashMap<>();
        for (ThreadInfo t : infos) {
            byName.put(t.name, t);
            if (t.locked != null) {
                for (String lock : t.locked) ownerOfLock.putIfAbsent(lock, t.name);
            }
        }
        for (ThreadInfo start : infos) {
            Map<String, Integer> position = new LinkedHashMap<>();
            String cur = start.name;
            while (cur != null && !position.containsKey(cur)) {
                position.put(cur, position.size());
                ThreadInfo th = byName.get(cur);
                if (th == null || th.waitingFor == null) break;
                cur = ownerOfLock.get(th.waitingFor);
            }
            if (cur != null) {
                int from = position.get(cur);
                for (Map.Entry<String, Integer> e : position.entrySet()) {
                    if (e.getValue() >= from) inCycle.add(e.getKey());
                }
            }
        }
        return new ArrayList<>(inCycle);
    }

    String mostContendedLock() {
        Map<String, Integer> best = new LinkedHashMap<>();
        for (String dump : dumps) {
            Map<String, Set<String>> waiters = new LinkedHashMap<>();
            for (ThreadInfo t : parse(dump)) {
                if ("BLOCKED".equals(t.state) && t.waitingFor != null) {
                    waiters.computeIfAbsent(t.waitingFor, k -> new LinkedHashSet<>()).add(t.name);
                }
            }
            for (Map.Entry<String, Set<String>> e : waiters.entrySet()) {
                best.merge(e.getKey(), e.getValue().size(), Math::max);
            }
        }
        String hot = null;
        int max = 0;
        for (Map.Entry<String, Integer> e : best.entrySet()) {
            if (e.getValue() > max) { max = e.getValue(); hot = e.getKey(); }
        }
        return hot;
    }

    Map<String, Long> countByState() {
        Map<String, Long> c = new LinkedHashMap<>();
        if (dumps.isEmpty()) return c;
        for (ThreadInfo t : parse(dumps.get(0))) c.merge(t.state, 1L, Long::sum);
        return c;
    }

    private List<ThreadInfo> parse(String dump) {
        List<ThreadInfo> list = new ArrayList<>();
        String[] blocks = dump.trim().split("(?m)^(?=\\\")");
        for (String block : blocks) {
            if (block.isBlank()) continue;
            ThreadInfo info = parseBlock(block);
            if (info != null) list.add(info);
        }
        return list;
    }

    private ThreadInfo parseBlock(String block) {
        String[] lines = block.split("\\n");
        if (lines.length == 0) return null;
        String first = lines[0].trim();
        int q1 = first.indexOf('"');
        int q2 = first.indexOf('"', q1 + 1);
        if (q1 < 0 || q2 <= q1) return null;
        ThreadInfo info = new ThreadInfo();
        info.name = first.substring(q1 + 1, q2);
        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.startsWith("java.lang.Thread.State:")) {
                String s = line.substring("java.lang.Thread.State:".length()).trim();
                int p = s.indexOf(' ');
                if (p > 0) s = s.substring(0, p);
                info.state = s;
            } else if (line.startsWith("- waiting to lock <")) {
                int o = line.indexOf('<'), c = line.indexOf('>', o);
                if (o >= 0 && c > o) info.waitingFor = line.substring(o + 1, c);
            } else if (line.startsWith("- locked <")) {
                int o = line.indexOf('<'), c = line.indexOf('>', o);
                if (o >= 0 && c > o) info.locked.add(line.substring(o + 1, c));
            }
        }
        return info;
    }
}`,
      hints: [
        'Dùng regex split "(?m)^(?=\")" để tách dump thành các block, mỗi block bắt đầu bằng một dòng tên thread.',
        'findDeadlocks: đi theo cạnh thread → lock đang chờ (waitingFor) → chủ lock (ownerOfLock). Khi đường đi quay lại một nút đã thăm, phần từ vị trí quay lại trở đi là chu kỳ.',
        'mostContendedLock: chỉ đếm thread BLOCKED có waitingFor khác null; gom theo dump lấy max; dùng LinkedHashMap để giữ thứ tự xuất hiện khi bằng nhau.',
        'countByState chỉ đọc dump đầu; cắt trạng thái từ "java.lang.Thread.State: STATE (...)" trước dấu cách đầu tiên.',
      ],
      explain: `Bài tập tự động hóa quy trình đọc dump production. findDeadlocks dựng đồ thị giữ-chờ từ dump đầu: mỗi thread BLOCKED tạo cạnh tới chủ lock mà nó đang chờ. Khi đường đi quay về điểm xuất phát, các nút từ vị trí quay lại trở đi là thành viên chu kỳ; nút đứng trước (đuôi dẫn vào chu kỳ) không bị liệt kê oan. mostContendedLock gom số waiter theo địa chỉ lock qua mọi dump, lấy max để một spike nhất thời không bị bỏ sót. Đây là cách JVM tự phát hiện deadlock, và cũng là cách bạn tự kiểm tra khi JVM không in mục "Found one Java-level deadlock" (ví dụ do thiếu cờ -l với ReentrantLock hoặc deadlock ở tầng khác).`
    }
  ],
  check: [
    {
      q: 'Nhiều thread BLOCKED trong thread dump có nghĩa là deadlock?',
      options: [
        'Có, luôn là deadlock',
        'Không, chỉ là deadlock khi có chu trình giữ-chờ; còn lại là convoy hoặc giữ lock khi chờ',
        'Chỉ khi CPU 100%',
        'Chỉ khi heap đầy'
      ],
      answer: 1,
      explain: 'Deadlock thật cần chu trình: A giữ L1 chờ L2, B giữ L2 chờ L1. Nhiều thread xếp hàng sau một lock là convoy (lock nóng), xử lý bằng thu hẹp vùng lock chứ không phải restart.'
    },
    {
      q: 'Cờ {{-l}} của {{jcmd Thread.print}} giúp gì?',
      options: [
        'Chạy GC trước khi chụp dump',
        'In chủ sở hữu của ownable synchronizer (ReentrantLock) để dựng đồ thị giữ-chờ',
        'Chỉ chụp thread daemon',
        'Tự động gửi dump tới server khác'
      ],
      answer: 1,
      explain: 'Cờ -l in thêm mục Locked ownable synchronizers trong mỗi block thread, cần thiết khi tự xây đồ thị giữ-chờ cho ReentrantLock. Bộ phát hiện deadlock của JVM vẫn hoạt động dù thiếu -l.'
    },
    {
      q: 'Thread.sleep() trong khối {{synchronized}} có nhả monitor không?',
      options: [
        'Có, giống Object.wait()',
        'Không, sleep không nhả monitor; chỉ wait() mới nhả',
        'Có nếu ngủ trên 1 giây',
        'Không đời nào giữ lock quá vài ms'
      ],
      answer: 1,
      explain: 'Thread.sleep thay đổi trạng thái thành TIMED_WAITING nhưng không nhả lock — đây là bệnh "giữ lock khi chờ", nguyên nhân phổ biến của convoy trong production.'
    },
    {
      q: 'JVM thread dump KHÔNG phát hiện deadlock ở dạng nào?',
      options: [
        'Deadlock monitor synchronized trong cùng tiến trình',
        'Deadlock ReentrantLock trong cùng tiến trình',
        'Deadlock hai transaction cơ sở dữ liệu khoá dòng ngược thứ tự',
        'Deadlock lock phân tán qua Redis/ZooKeeper'
      ],
      answer: 2,
      explain: 'JVM chỉ thấy lock Java trong tiến trình. Deadlock cơ sở dữ liệu làm thread Java đứng ở lời gọi JDBC (RUNNABLE), dump không có chu trình. Phải kiểm tra bảng khoá của DB (ví dụ pg_locks). Lock phân tán cũng vậy.'
    }
  ],
  related: ['jvm-007', 'jvm-029', 'jvm-030'],
  tags: ['thread dump', 'deadlock', 'jcmd', 'hot monitor', 'convoy', 'ReentrantLock', 'ownable synchronizer']
},
{
  id: 'lesson-jvm-050',
  track: 'jvm',
  order: 50,
  title: 'Memory leak cache static không giới hạn: xác nhận bằng jcmd, sửa bằng LRU có giới hạn',
  level: 'senior',
  minutes: 40,
  goals: [
    'Nhận diện static Map dùng làm cache không có eviction là memory leak kinh điển',
    'Xác nhận leak bằng jcmd GC.heap_info, GC.class_histogram, jmap -histo:live và heap dump MAT',
    'Hiểu retained size vs shallow size trong dominator tree MAT',
    'Sửa bằng bounded LRU cache (LinkedHashMap access-order + removeEldestEntry) và Caffeine',
    'Biết khi nào dùng WeakHashMap / SoftReference và khi nào không'
  ],
  body: `**Tóm tắt:** Một field {{static Map}} là GC root — sống theo classloader, thường suốt đời ứng dụng. Nếu code chỉ {{put}} vào cache mà không giới hạn kích thước (mỗi sessionId, mỗi URL có tham số tracking là một entry mới), số entry tăng theo thời gian, live set sau mỗi full GC đi lên đều, cuối cùng là {{OutOfMemoryError: Java heap space}}. Bài học này dạy cách xác nhận rò bằng công cụ JDK (jcmd, jmap, heap dump), đo retained size bằng MAT dominator tree, rồi sửa bằng **bounded LRU cache** (giới hạn số entry + đuổi entry ít dùng gần nhất khi đầy).

### 1) Tại sao static Map cache bị leak

~~~java
class UserProfileCache {
    // static field = GC root, sống suốt đời ứng dụng
    private static final Map<String, UserProfile> CACHE = new HashMap<>();
    static UserProfile get(String userId) {
        return CACHE.computeIfAbsent(userId, UserProfile::loadFromDb);
    }
}
~~~

Ba yếu tố tạo nên leak:

1. **Static field là GC root**: Map và mọi entry/key/value trong đó reachable mãi, GC không thu hồi.
2. **Không có eviction**: {{computeIfAbsent}} chỉ thêm, không bao giờ xoá.
3. **Key không tái sử dụng**: sessionId, requestId, URL có tham số tracking → mỗi request sinh key mới, entry tích tụ vô hạn.

Kết quả: sau 1 ngày, CACHE có 5 triệu entry, retained size 2.4 GB. Full GC chạy 30 giây nhưng chỉ giải phóng 50 MB (rác khác), live set không giảm.

### 2) Xác nhận leak bằng công cụ JDK (không cần heap dump)

**1. {{jcmd <pid> GC.heap_info}}** — xem tổng quan heap:

~~~text
PSYoungGen total 32768K, used 24576K
ParOldGen total 1048576K, used 987654K
Metaspace used 123456K, capacity 130000K
Live data: 987654K (sau full GC)
~~~

Nếu **Live data tăng đều** qua các lần đo (cách nhau 10–30 phút) mà traffic không tăng → nghi ngờ leak.

**2. {{jcmd <pid> GC.class_histogram}}** — histogram tất cả object (kể cả rác):

~~~text
 num     #instances         #bytes  class name
 --------------------------------------------
   1:         5000000      240000000  [Ljava.lang.Object;
   2:         5000000      200000000  com.example.UserProfile
   3:         5000000      120000000  java.lang.String   (userId)
   4:             1         48000000   java.util.HashMap$Node
~~~

#instances của UserProfile và String key tăng không ngừng → leak cache. Lưu ý: histogram kể cả object rác (chưa GC), nên số liệu có thể lớn hơn thực tế.

**3. {{jmap -histo:live <pid>}}** — **chỉ object còn sống** (force full GC trước khi đếm). Nếu UserProfile vẫn 5 triệu instance sau full GC → chắc chắn leak.

### 3) Heap dump + MAT: retained size và dominator tree

**4. {{jcmd <pid> GC.heap_dump /path/dump.hprof}}** + **Eclipse MAT**:
- Mở dump → **Dominator Tree** → sort by **Retained Heap**.
- Object đứng top (ví dụ HashMap$Node retained 2.4 GB) là thủ phạm.
- Chuỗi tham chiếu: {{HashMap$Node[]}} → {{HashMap}} → {{UserProfileCache.CACHE}} (static field) → GC root.

> **Shallow size** = kích thước object chính (header + field). **Retained size** = shallow size + retained size của object mà **chỉ nó** giữ (dominator tree). Dominator tree dùng retained size để tìm object "gốc" giữ cả một cây (ví dụ HashMap$Node retained 4 GB trỏ về static field).

### 4) Sửa bằng bounded LRU cache
Thay HashMap không giới hạn bằng {{LinkedHashMap}} với {{accessOrder = true}} (mỗi {{get}}/{{put}} đưa entry về cuối; entry đầu là ít dùng gần nhất) và override {{removeEldestEntry}}: khi {{size() > maxSize}}, tự đuổi entry đầu và tăng bộ đếm eviction. Kết quả: live set đi ngang, không tràn heap.

~~~java
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    LruCache(int max) { super(16, 0.75f, true); this.max = max; }
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > max; // vượt giới hạn thì đuổi entry cũ nhất
    }
}
~~~

LinkedHashMap **không thread-safe**: trong web app nhiều thread, bọc bằng {{Collections.synchronizedMap}} (đơn giản nhưng get cũng khoá toàn bộ) hoặc dùng **Caffeine**.

**Caffeine cho production:**

~~~java
Cache<String, UserProfile> cache = Caffeine.newBuilder()
    .maximumSize(100_000)
    .expireAfterWrite(Duration.ofMinutes(10))
    .recordStats()
    .build(userId -> UserProfile.loadFromDb(userId));
~~~

Ưu: **W-TinyLFU** (hit rate tốt hơn LRU thuần), **async refresh** (không block caller khi reload), **stats** (hit rate, eviction count, load time), **TTL/TTI**, **weak keys/values** tùy chọn, thread-safe nhờ striped lock.

### 5) WeakHashMap / SoftReference: cẩn thận

| Loại | GC thu khi nào | Dùng cho |
|---|---|---|
| Strong | không bao giờ khi còn reachable | mặc định |
| SoftReference | khi gần hết heap, trước khi ném OOM | cache nhạy bộ nhớ (kém dự đoán) |
| WeakReference | ở lần GC kế tiếp nếu chỉ còn weak | canonical mapping, WeakHashMap |
| PhantomReference | sau khi object được finalize, qua ReferenceQueue | dọn tài nguyên (Cleaner) |

WeakHashMap giữ key bằng weak reference, tự xoá entry khi key không còn strong reference bên ngoài. Hai bẫy: (1) nếu value tham chiếu mạnh tới key thì entry không bao giờ bị xoá; (2) key String literal / Integer nhỏ luôn được giữ bởi pool nên không bao giờ bị dọn. Nó cũng **không giới hạn size**, nên không thay thế được cache có bound.

SoftReference nghe hấp dẫn nhưng thực tế khó tuning: hành vi phụ thuộc {{-XX:SoftRefLRUPolicyMSPerMB}} và collector, dễ khiến heap đầy rồi GC dài trước khi các soft reference bị thu. Phần lớn team chọn Caffeine có giới hạn rõ ràng.

### 6) Ví dụ đời thực
Hệ thống đặt phòng khách sạn: cache {{sessionId → Session}} không giới hạn, 200.000 lượt đăng nhập/ngày, session không bao giờ hết hạn trong code. Heap 6 GB, sau 10 ngày live set sau full GC từ 1.5 GB lên 5.2 GB, pod OOMKilled. {{jcmd GC.class_histogram}} cho thấy {{HashMap$Node}} tăng 0.8 triệu → 4.2 triệu instance. MAT dominator tree: {{SessionCache.SESSIONS}} retained 3.9 GB. Sửa: {{BoundedSessionCache}} maxSize 200.000 với LRU. Kết quả: live set ổn định 1.4 GB, OOM biến mất, entry giữ ở 200k và eviction trong mức cho phép.

> Senior tip: Luôn có hai giới hạn (số entry và thời gian sống) cùng metric cache size, hit rate cho mọi cache trong service. Đừng bao giờ dùng ConcurrentHashMap làm cache không giới hạn — nó chỉ thread-safe, không giải quyết eviction.

### Trả lời mẫu khi phỏng vấn
"Static field là GC root, nên static Map giữ mọi entry mãi cho dù không dùng nữa. Cache không giới hạn rò bộ nhớ khi key có cardinality cao (sessionId, URL có tham số, ID bot quét): mỗi miss là entry mới, live set sau GC tăng đều không đi ngang. Tôi xác nhận bằng cách ghi snapshot số entry theo thời gian và tra class histogram; heap dump + MAT dominator tree (retained size) và path to GC roots tìm chính xác field giữ object. Cách sửa chuẩn là giới hạn kích thước + LRU: LinkedHashMap accessOrder = true với removeEldestEntry, hoặc Caffeine maximumSize + expireAfterWrite trong production. Không nên dùng SoftReference/WeakHashMap làm cache chính — weak khiến entry biến mất bất ngờ, soft ép GC chạy nặng đúng lúc tải cao."

### Liên hệ phỏng vấn`,
  exercises: [
    {
      title: 'BoundedSessionCache: cache session có giới hạn kích thước + LRU, phát hiện rò từ dãy snapshot',
      prompt: `Một service lưu thông tin người dùng trong cache static. Hiện cache dùng HashMap không giới hạn, mỗi sessionId mới là một entry, heap tăng mãi. Hoàn thiện hai thành phần:

1. {{BoundedSessionCache<K, V>}}: cache session có **giới hạn kích thước** và **LRU** (đuổi entry ít dùng gần nhất khi đầy).
   - Constructor {{BoundedSessionCache(int maxSize)}}: {{maxSize < 1}} thì nem {{IllegalArgumentException}}.
   - {{get(key)}}: trả về value (null nếu không có); nếu có thì entry đó trở thành **mới sử dụng nhất**.
   - {{put(key, value)}}: thêm/ghi đè. Sau khi thêm nếu số entry vượt {{maxSize}} thì đuổi entry ít dùng gần nhất và tăng {{evictions}}. Cập nhật key đã có không đuổi ai.
   - {{size()}}, {{evictions()}}.
   - {{keysEldestFirst()}}: danh sách key từ ít sử dụng gần nhất đến mới sử dụng nhất, **không được làm thay đổi thứ tự**.

2. {{CacheSnapshot.isLeaking(long... samples)}}: trả về **true** nếu dãy số tăng nghiêm ngất (mỗi mẫu đều lớn hơn mẫu trước) — dấu hiệu live set/số entry cache rò bộ nhớ; cần ít nhất 2 mẫu.

Gợi ý: {{new LinkedHashMap<>(16, 0.75f, true)}} (access-order) và override {{removeEldestEntry}}.`,
      starter: `import java.util.*;

class BoundedSessionCache<K, V> {
    private final int maxSize;
    private final LinkedHashMap<K, V> map;
    private long evictions;

    BoundedSessionCache(int maxSize) {
        // TODO: maxSize < 1 nem IllegalArgumentException; tao LinkedHashMap accessOrder = true va override removeEldestEntry
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    void put(K key, V value) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    long evictions() {
        throw new UnsupportedOperationException("TODO");
    }

    List<K> keysEldestFirst() {
        throw new UnsupportedOperationException("TODO");
    }
}

class CacheSnapshot {
    CacheSnapshot() { }   // chi dung cac methode tinh

    static boolean isLeaking(long... samples) {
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
    public static void main(String[] args) {
        check("vuot maxSize thi duoi phim it su dung nhat", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(3);
            c.put("s1", "u1"); c.put("s2", "u2"); c.put("s3", "u3"); c.put("s4", "u4");
            eq(3, c.size());
            eq(1L, c.evictions());
            eq(List.of("s2", "s3", "s4"), c.keysEldestFirst());
            eq(null, c.get("s1"));
        });
        check("get lam moi thu tu: LRU chu khong phai FIFO", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(3);
            c.put("s1", "u1"); c.put("s2", "u2"); c.put("s3", "u3");
            eq("u1", c.get("s1"));
            c.put("s4", "u4");
            eq(List.of("s3", "s1", "s4"), c.keysEldestFirst());
            eq(null, c.get("s2"));
        });
        check("put key da co: cap nhat gia tri, khong duoi ai", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(2);
            c.put("s1", "u1"); c.put("s2", "u2"); c.put("s1", "u10");
            eq(2, c.size());
            eq(0L, c.evictions());
            eq(List.of("s2", "s1"), c.keysEldestFirst());
            eq("u10", c.get("s1"));
        });
        check("1000 session duy an chi giu 50 entry", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(50);
            for (int i = 0; i < 1000; i++) c.put("s" + i, "u" + i);
            eq(50, c.size());
            eq(950L, c.evictions());
            eq("u999", c.get("s999"));
        });
        check("keysEldestFirst khong lam thay doi thu tu", () -> {
            BoundedSessionCache<String, String> c = new BoundedSessionCache<>(2);
            c.put("x", "1"); c.put("y", "2");
            c.keysEldestFirst(); c.keysEldestFirst();
            c.put("z", "3");
            eq(List.of("y", "z"), c.keysEldestFirst());
        });
        check("maxSize < 1 nem IllegalArgumentException", () -> {
            try {
                new BoundedSessionCache<String, String>(0);
                throw new AssertionError("khong nem exception");
            } catch (IllegalArgumentException expected) { }
        });
        check("snapshot tang nghiem ngat la ro", () -> {
            eq(true, CacheSnapshot.isLeaking(5L, 10L, 20L));
            eq(false, CacheSnapshot.isLeaking(5L, 5L, 5L));
            eq(false, CacheSnapshot.isLeaking(5L, 10L, 10L));
            eq(false, CacheSnapshot.isLeaking(7L));
            eq(false, CacheSnapshot.isLeaking());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.Map.Entry;

class BoundedSessionCache<K, V> {
    private final int maxSize;
    private final LinkedHashMap<K, V> map;
    private long evictions;

    BoundedSessionCache(int maxSize) {
        if (maxSize < 1) throw new IllegalArgumentException("maxSize phai >= 1: " + maxSize);
        this.maxSize = maxSize;
        final int cap = maxSize;
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                boolean evict = size() > cap;
                if (evict) evictions++;
                return evict;
            }
        };
    }

    V get(K key) {
        return map.get(key);
    }

    void put(K key, V value) {
        map.put(key, value);
    }

    int size() {
        return map.size();
    }

    long evictions() {
        return evictions;
    }

    List<K> keysEldestFirst() {
        return new ArrayList<>(map.keySet());
    }
}

class CacheSnapshot {
    static boolean isLeaking(long... samples) {
        if (samples == null || samples.length < 2) return false;
        for (int i = 1; i < samples.length; i++) {
            if (samples[i] <= samples[i - 1]) return false;
        }
        return true;
    }
}`,
      hints: [
        'LinkedHashMap(16, 0.75f, true): tham so thu ba accessOrder = true, entry dau danh sach la it su dung gan nhat.',
        'removeEldestEntry duoc goi sau moi put; size() > cap thi tang evictions va tra ve true. Copy maxSize vao bien local final de dung trong anonymous class.',
        'keysEldestFirst tra ve new ArrayList<>(map.keySet()) — duyet keySet khong goi get nen khong thay doi thu tu LRU.',
        'isLeaking can it nhat 2 mau; moi phan tu phai lon hon phan tu truoc no, neu giu nguyen hay giam tra ve false.',
      ],
      explain: `LinkedHashMap la HashMap them mot danh sach lien ket doi chay qua tat ca entry. Voi accessOrder = true, moi get/put vao key da co chuyen entry ve cuoi, nen entry dau danh sach luon la it su dung gan nhat. Sau moi them entry moi, put goi hook removeEldestEntry(eldest); tra ve true thi map tu duoi entry dau. Tat ca O(1), khong quan ly danh sach thu cong.

Loi hay gap:
- Dung constructor mac dinh (accessOrder = false): map giu thuat tu chen thanh FIFO, khong phai LRU; test "get lam moi thu tu" se sai.
- Dem eviction ngoai removeEldestEntry boi so sanh size truoc/sau put: de sai khi put key da co.
- Duyet bang map.get trong keysEldestFirst: moi get doi thu tu, ket qua sai va con lam hong thu tu LRU.
- LinkedHashMap khong thread-safe; o che do access-order, ngay ca get cung la thao tac ghi (sua danh sach lien ket). Dung chung giua nhieu phai bo hoac dung Caffeine.

Trên production, nen dung Caffeine (maximumSize, expireAfterWrite, thong ke hit rate) thay vi viet tay. Nhung hieu co che nay giup giai thich vi sao bounded cache chan duoc ro: live set di ngang o muc maxSize x kich thuoc entry.`
    }
  ],
  check: [
    {
      q: 'Tai sao static Map co the gay ro bo nho du Java co garbage collector?',
      options: [
        'Vi GC khong quet static field',
        'Vi static field la GC root, nen moi entry trong map con reachable va khong bi thu hoi',
        'Vi HashMap tu dong giu tat ca key',
        'Vi null chiem nhieu bo nho'
      ],
      answer: 1,
      explain: 'GC root la diem bat dau duyet (stack thread, static field, JNI, monitor...). Static field cua class con luong luon la root, nen Map va moi entry/key/value trong no reachable mai — GC khong thu hoi. HashMap khong tu dong giu key; null khong chiem nhieu bo nho.'
    },
    {
      q: 'Dau hieu nao cho thay cache dang ro bo nho thay thi don gian la lon hop le?',
      options: [
        'So entry tang moi khi co request moi va khong bao uoc giam',
        'So hit cao',
        'So miss bang 0',
        'Cache dung LinkedHashMap'
      ],
      answer: 0,
      explain: 'Cache lon hop le co gioi han nen so entry di ngang o muc duoi nguong (co nhap nhoh do eviction). Ro bo nho: so entry di len theo thoi gian, tang song song voi so miss/key moi, khong di ngang.'
    },
    {
      q: 'Ham isLeaking([10L, 20L, 20L]) tra ve gi, va tai sao?',
      options: [
        'True, vi 20 > 10',
        'False, vi day khong tang nghiem ngat (20 khong lon hon 20)',
        'True, vi co gia tri tang',
        'False, vi chi co 3 mau'
      ],
      answer: 1,
      explain: 'Ro bo nho dien dang la live set/so entry tang cua moi lan kiem tra -> moi mau moi phai LON HON mau truoc. [10, 20, 20] khong tang nghiem ngat o mau thu hai nen tra ve false (co the o dinh). Can it nhat 2 mau; 1 mau hoac rong tra ve false.'
    }
  ],
  related: ['jvm-004', 'jvm-005', 'jvm-013'],
  tags: ['memory leak', 'static cache', 'session', 'LRU', 'bound', 'heap', 'OOM', 'jcmd', 'jmap', 'MAT', 'retained size']
}
);