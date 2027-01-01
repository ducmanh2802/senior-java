// Màn chơi thật (AGENTS.md mục 19): steps cho track jvm. Chỉ THÊM object vào push(...); id step-jvm-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-jvm-001',
  lesson: 'lesson-jvm-001',
  heading: 'Bốn mức "mạnh" của reference',
  type: 'predict',
  prompt: `Đoạn code tạo PhantomReference. Đoán kết quả in ra sau hai dòng println.`,
  code: `import java.lang.ref.*;
public class Main {
  public static void main(String[] args) {
    Object o = new Object();
    ReferenceQueue<Object> q = new ReferenceQueue<>();
    PhantomReference<Object> p = new PhantomReference<>(o, q);
    System.out.println(p.get() == null ? "null" : "object");
    System.out.println(q.poll() == null ? "chua-vao-queue" : "da-vao-queue");
  }
}`,
  options: ['NullPointerException', 'null rồi chua-vao-queue', 'null rồi da-vao-queue', 'object rồi chua-vao-queue'],
  answer: 1,
  explain: `**Đáp án đúng: null rồi chua-vao-queue.** Theo đặc tả JDK 17, {{PhantomReference.get()}} **luôn** trả về null, kể cả khi object còn sống, vì phantom không dùng để lấy lại object mà chỉ báo object đã chết hẳn. {{ReferenceQueue}} chỉ nhận reference khi object không còn reachable theo mọi cách khác; ở đây biến {{o}} vẫn là strong reference nên chưa có gì vào queue và {{q.poll()}} trả null.

Vì sao phương án khác sai:
- **NullPointerException**: {{get()}} trả null chứ không ném exception, nên phép so sánh {{p.get() == null}} chạy bình thường.
- **null rồi da-vao-queue**: muốn phantom vào queue thì object phải không còn strong/soft/weak reference nào khác; biến {{o}} còn sống trên stack nên chưa thể vào queue.
- **object rồi chua-vao-queue**: trái với đặc tả, {{PhantomReference.get()}} không bao giờ trả về object gốc.`
},
{
  id: 'step-jvm-002',
  lesson: 'lesson-jvm-001',
  heading: 'WeakHashMap bên trong',
  type: 'tapline',
  prompt: `Code dưới đây định dùng WeakHashMap làm canonical map cho key. Chạm vào dòng là gốc rễ của lỗi (đánh số dòng bắt đầu từ 1).`,
  code: `class MetaRegistry {
    private final Map<String, String> meta = new WeakHashMap<>();
    void remember() {
        String key = "account:42";
        meta.put(key, "active");
    }
}`,
  bad: [4],
  explain: `**Dòng 4 là lỗi.** {{"account:42"}} là String literal nên được **intern** và sống trong constant pool của class, gắn với classloader gần như suốt đời ứng dụng. Luôn có một strong reference tới nó, nên weak reference của {{WeakHashMap}} không bao giờ bị GC clear và entry không bao giờ được dọn. Muốn nó thực sự weak thì key phải là object do nghiệp vụ tạo ra và không còn ai giữ, ví dụ {{new SessionId(...)}} hoặc một object mới.

Các dòng khác không phải nguyên nhân: khai báo {{WeakHashMap}} là hợp lệ, {{put}} đúng cú pháp. Lỗi nằm ở **giá trị key được chọn**, không nằm ở thao tác put.`
},
{
  id: 'step-jvm-003',
  lesson: 'lesson-jvm-001',
  heading: 'Heap không phải một khối phẳng',
  type: 'order',
  prompt: `Sắp xếp hành trình của một object trong heap theo tuổi của nó.`,
  lines: [
    'Object mới được cấp phát trong Eden (thường qua TLAB của thread)',
    'Eden đầy, minor GC copy object còn sống sang Survivor và tăng tuổi',
    'Object sống qua nhiều lần minor GC được promote sang Old generation',
    'Old generation đầy dần, major/full GC dọn các object chết ở đó'
  ],
  explain: `**Thứ tự đúng:** object sinh ra ở Eden (vùng cấp phát cực nhanh bằng bump-pointer trong TLAB), khi Eden đầy thì minor GC copy object còn sống sang Survivor và tăng tuổi, object sống đủ lâu được promote sang Old generation, và Old generation là nơi major/full GC dọn các object sống lâu đã chết.

Vì sao thứ tự khác sai:
- Đặt **promote sang Old** trước **minor GC copy sang Survivor** là bỏ qua bước tăng tuổi: object phải sống sót qua các lần minor GC mới được thăng hạng.
- Đặt **major/full GC** trước **minor GC** là ngược chu kỳ: full GC chỉ cần thiết khi Old đầy dần sau khi các object đã được promote.
- Đặt **cấp phát ở Eden** sau bất kỳ bước GC nào là vô lý vì mọi object phải được sinh ra trước đã. Metaspace chứa metadata class nằm ngoài heap nên không nằm trong chuỗi này.`
},
{
  id: 'step-jvm-004',
  lesson: 'lesson-jvm-001',
  heading: 'Vì sao static Map là memory leak kinh điển',
  type: 'blank',
  prompt: `Điền tên method cần gọi trong finally để thread pool không giữ dữ liệu user qua các thread sống lâu.`,
  code: `static final ThreadLocal<UserCtx> CTX = new ThreadLocal<>();

void handle(Request req) {
    CTX.set(parse(req));
    try {
        process(req);
    } finally {
        CTX.___();
    }
}`,
  blanks: [['remove']],
  explain: `**Đáp án: remove.** Mỗi thread có một {{ThreadLocalMap}}; key là weak reference tới object {{ThreadLocal}}, còn value là **strong reference** tới {{UserCtx}}. Thread trong Tomcat hoặc {{ExecutorService}} sống suốt đời ứng dụng, nên nếu không xoá, value của request cũ nằm mãi trong thread và có thể bị request sau đọc nhầm. Gọi {{CTX.remove()}} trong {{finally}} bảo đảm dọn cả khi {{process}} ném exception.

Vì sao đáp án khác sai: {{set}} ghi giá trị chứ không xoá; {{clear}} không phải method của {{ThreadLocal}}; {{close}} cũng không tồn tại trên {{ThreadLocal}}. Chỉ {{remove}} xoá entry khỏi {{ThreadLocalMap}} của thread hiện tại.`
},
{
  id: 'step-jvm-005',
  lesson: 'lesson-jvm-002',
  heading: 'Pha mark: duyệt đồ thị',
  type: 'predict',
  prompt: `Đoạn code mô phỏng pha mark bằng stack, bắt đầu từ root 1. Đoán kết quả in ra.`,
  code: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    Map<Integer, List<Integer>> g = Map.of(
      1, List.of(2), 2, List.of(3), 3, List.of(1), 4, List.of(5));
    Deque<Integer> st = new ArrayDeque<>();
    Set<Integer> seen = new HashSet<>();
    st.push(1);
    while (!st.isEmpty()) {
      int x = st.pop();
      if (!seen.add(x)) continue;
      for (int y : g.get(x)) st.push(y);
    }
    System.out.println(seen.size() + " " + seen.contains(4));
  }
}`,
  options: ['5 false', '3 true', '3 false', '4 false'],
  answer: 2,
  explain: `**Đáp án đúng: 3 false.** Từ root 1 đi theo cạnh 1 → 2 → 3 → 1 tạo chu trình nhưng cả ba object đều reachable nên được đánh dấu, {{seen.size()}} bằng 3. Cụm 4 → 5 không có đường đi nào từ root 1 nên không được thăm, {{seen.contains(4)}} là false.

Vì sao phương án khác sai:
- **5 false**: đếm cả thành phần 4 → 5 dù nó không có đường đi từ root; GC chỉ mark theo reachability từ root.
- **3 true**: kích thước 3 đúng nhưng {{contains(4)}} phải là false vì 4 không reachable từ 1.
- **4 false**: kích thước sai; chỉ có 1, 2, 3 được duyệt nên là 3, không phải 4.`
},
{
  id: 'step-jvm-006',
  lesson: 'lesson-jvm-002',
  heading: 'Generational: tận dụng "hầu hết object chết trẻ"',
  type: 'blank',
  prompt: `Điền tên đơn vị trong bảng mà write barrier đánh dấu bẩn khi có tham chiếu old generation trỏ vào young generation.`,
  code: `// Khi ghi một tham chiếu từ old generation vào young generation,
// write barrier đánh dấu ___ tương ứng là bẩn (dirty)
// để minor GC chỉ cần quét phần đó thay vì quét cả old generation.`,
  blanks: [['card', 'card table']],
  explain: `**Đáp án: card** (card table). HotSpot dùng **card table** chia heap thành các card 512 byte, mỗi card một byte trạng thái; khi có tham chiếu old → young, write barrier đánh dấu card chứa tham chiếu là bẩn. Minor GC chỉ quét các card bẩn đó thay vì quét toàn bộ old generation. G1 còn dùng remembered set riêng cho từng region.

Vì sao đáp án khác sai:
- Không phải **region**: region là lát cắt heap của G1, còn cấu trúc đánh dấu tham chiếu chéo thế hệ ở mức chi tiết này là card/card table.
- Không phải **TLAB**: TLAB là vùng cấp phát theo thread trong Eden.
- Không phải **bit mark**: mark bit dùng cho pha mark để biết object sống, không phải để đánh dấu vùng có tham chiếu old → young.`
},
{
  id: 'step-jvm-007',
  lesson: 'lesson-jvm-002',
  heading: 'Pha sweep: trả object chết về tự do',
  type: 'order',
  prompt: `Sắp xếp các bước của mark-compact, một biến thể sweep có dồn bộ nhớ.`,
  lines: [
    'Pha mark: đánh dấu mọi object reachable từ GC root',
    'Tính địa chỉ mới cho từng object sống, dồn chúng về một đầu heap',
    'Cập nhật mọi tham chiếu đang trỏ tới object vừa bị di chuyển',
    'Cấp phát object mới bằng bump-pointer trên vùng liền mạch còn trống'
  ],
  explain: `**Thứ tự đúng:** phải mark trước để biết object nào còn sống; chỉ object sống mới được dọn chỗ và tính địa chỉ mới; sau khi dời phải cập nhật mọi con trỏ trỏ tới địa chỉ cũ; cuối cùng vùng trống phía sau trở thành một khối liền mạch để cấp phát bằng bump-pointer.

Vì sao thứ tự khác sai:
- Cập nhật tham chiếu trước khi biết địa chỉ mới thì không có giá trị nào để ghi.
- Cấp phát bump-pointer trước khi compaction sẽ ghi đè lên object sống chưa được dời.
- Dời object trước khi mark thì không biết object nào là rác để bỏ lại.`
},
{
  id: 'step-jvm-008',
  lesson: 'lesson-jvm-002',
  heading: 'Đọc GC log và tránh tuning mò',
  type: 'tapline',
  prompt: `Code service sau gọi System.gc() để "dọn cho sạch". Tìm dòng gây hại trên production.`,
  code: `class OrderService {
    private final ProductCache cache = new ProductCache();

    void refreshCache() {
        cache.reload();
        System.gc();
    }
}`,
  bad: [6],
  explain: `**Dòng 6 là lỗi.** {{System.gc()}} kích hoạt full GC (với G1 mặc định là stop-the-world, mark-compact/parallel). Gọi trong luồng nghiệp vụ làm tất cả thread ứng dụng dừng lại, gây latency spike, và không giải quyết nguyên nhân nếu live set lớn hoặc có leak. Cách đúng là bỏ lời gọi này, tìm hiểu vì sao heap đầy (đọc GC log, live set sau full GC, allocation rate) rồi sửa cache/code.

Các dòng khác không sai: khai báo cache và gọi {{reload()}} là nghiệp vụ bình thường. Lưu ý nếu muốn chặn triệt để có thể dùng {{-XX:+DisableExplicitGC}}, nhưng phải cẩn thận vì thư viện dùng {{ByteBuffer.allocateDirect}} (Netty, NIO) có thể dựa vào {{System.gc()}} để giải phóng direct buffer, tắt nó có thể gây {{OutOfMemoryError: Direct buffer memory}}.`
},
{
  id: 'step-jvm-009',
  lesson: 'lesson-jvm-003',
  heading: 'Một class đi qua ba chặng',
  type: 'order',
  prompt: `Sắp xếp đúng thứ tự các pha khi JVM nạp một class lần đầu.`,
  lines: [
    'Loading: classloader đọc bytecode, nạp metadata vào Metaspace',
    'Verification: kiểm tra bytecode hợp lệ và an toàn cho JVM',
    'Preparation: cấp phát static field và gán giá trị mặc định (0, false, null)',
    'Resolution: thay tham chiếu symbolic bằng tham chiếu thật',
    'Initialization: chạy static field initializer và static block theo thứ tự văn bản'
  ],
  explain: `**Thứ tự đúng:** Loading trước (đọc bytecode vào Metaspace), rồi tới Linking gồm Verification → Preparation → Resolution, cuối cùng là Initialization chạy code static. Resolution có thể được JVM làm lười (lúc dùng mới resolve) nhưng trong trình tự ba pha của Linking nó đứng sau Preparation và trước Initialization.

Vì sao thứ tự khác sai:
- Preparation trước Verification là gán static storage khi bytecode chưa được kiểm tra.
- Initialization trước Linking là chạy code khi vùng static chưa được cấp và tham chiếu chưa sẵn sàng.
- Đổi chỗ Resolution và Initialization sẽ chạy {{<clinit>}} trước khi các tham chiếu symbolic được thay bằng tham chiếu thật.`
},
{
  id: 'step-jvm-010',
  lesson: 'lesson-jvm-003',
  heading: 'Khi nào class được khởi tạo?',
  type: 'predict',
  prompt: `Parent khai báo static field X và static block in P; Child kế thừa Parent và có static block in C. Đoán output khi đọc Child.X.`,
  code: `public class Main {
  static class Parent {
    static int X = 1;
    static { System.out.println("P"); }
  }
  static class Child extends Parent {
    static { System.out.println("C"); }
  }
  public static void main(String[] args) {
    System.out.println(Child.X);
  }
}`,
  options: ['P rồi 1', 'P rồi C rồi 1', '1 rồi P', 'Chỉ in 1'],
  answer: 0,
  explain: `**Đáp án đúng: P rồi 1.** {{X}} được **khai báo ở Parent**, nên đọc {{Child.X}} là active use trên class khai báo field là Parent: JVM khởi tạo Parent (chạy static block in P, gán X = 1) rồi mới đọc được giá trị 1. Child không bị khởi tạo vì không có active use nào trên chính Child.

Vì sao phương án khác sai:
- **P rồi C rồi 1**: tưởng đọc qua tên Child sẽ khởi tạo Child; thực tế field nguyên thủy không phải constant variable nên chỉ Parent được init, Child không chạy static block.
- **1 rồi P**: static initializer của Parent phải chạy xong trước khi đọc field, nên P không thể in sau 1.
- **Chỉ in 1**: X không phải constant variable nên đọc nó là active use, chắc chắn Parent phải được khởi tạo và in P.`
},
{
  id: 'step-jvm-011',
  lesson: 'lesson-jvm-003',
  heading: 'Singleton: holder idiom và những cách sai',
  type: 'blank',
  prompt: `Điền từ khoá còn thiếu trong double-checked locking để object được publish an toàn giữa các thread.`,
  code: `class Repo {
    private static ___ Repo instance;

    static Repo get() {
        if (instance == null) {
            synchronized (Repo.class) {
                if (instance == null) {
                    instance = new Repo();
                }
            }
        }
        return instance;
    }
}`,
  blanks: [['volatile']],
  explain: `**Đáp án: volatile.** Trong double-checked locking, thiếu {{volatile}} thì thread đọc có thể thấy {{instance != null}} trước khi constructor ghi xong các field của object (do reordering và cache cục bộ). Từ khóa {{volatile}} tạo quan hệ happens-before giữa lần ghi trong synchronized và lần đọc ngoài synchronized, nên object được publish đầy đủ.

Vì sao đáp án khác sai:
- **final** không dùng được cho field gán muộn và không giải quyết việc publish qua tham chiếu static.
- **synchronized** không phải modifier hợp lệ cho field.
- **static** đã có sẵn trong khai báo và không liên quan visibility giữa các thread. Cách gọn hơn là dùng holder idiom để không phải viết double-checked locking.`
},
{
  id: 'step-jvm-012',
  lesson: 'lesson-jvm-003',
  heading: 'Classloader leak: kẻ giết Metaspace',
  type: 'tapline',
  prompt: `Một thư viện dùng chung giữ Class của webapp để làm registry. Tìm dòng gây classloader leak khi redeploy.`,
  code: `class PluginRegistry {
    private static final List<Class<?>> PLUGINS = new ArrayList<>();

    static void register(Class<?> pluginClass) {
        PLUGINS.add(pluginClass);
    }
}`,
  bad: [5],
  explain: `**Dòng 5 là lỗi.** {{Class<?>}} object giữ tham chiếu tới classloader đã nạp nó, và classloader giữ toàn bộ metadata class trong Metaspace. Thêm Class của webapp vào collection static của class dùng chung (do classloader cha nạp) khiến webapp classloader luôn reachable; khi redeploy nó không unload được, mỗi bản mới cộng thêm Metaspace tới khi {{OutOfMemoryError: Metaspace}}.

Cách sửa: có cơ chế unregister/clear khi shutdown webapp ({{ServletContextListener.contextDestroyed}}), hoặc lưu weak reference tới Class/classloader. Các dòng khác không phải gốc lỗi: khai báo list static là bình thường nếu nội dung được dọn đúng vòng đời; method register đúng cú pháp.`
},
{
  id: 'step-jvm-013',
  lesson: 'lesson-jvm-004',
  heading: 'Năm mẫu leak gặp nhiều nhất trên production',
  type: 'predict',
  prompt: `Key của HashSet bị sửa field tham gia hashCode sau khi add. Đoán kết quả in ra.`,
  code: `import java.util.*;
public class Main {
  static class Key {
    int id;
    Key(int id) { this.id = id; }
    public int hashCode() { return id; }
    public boolean equals(Object o) { return o instanceof Key k && k.id == id; }
  }
  public static void main(String[] args) {
    Set<Key> set = new HashSet<>();
    Key k = new Key(1);
    set.add(k);
    k.id = 2;
    set.remove(k);
    System.out.println(set.size());
  }
}`,
  options: ['0', '2', 'null', '1'],
  answer: 3,
  explain: `**Đáp án đúng: 1.** Khi {{add(k)}}, key nằm ở bucket ứng với hash 1. Sau đó {{k.id = 2}} làm {{hashCode()}} đổi thành 2 nhưng entry vẫn nằm ở bucket cũ. {{remove(k)}} tìm ở bucket 2 nên không thấy, entry bị kẹt lại và {{size()}} vẫn bằng 1. Đây là lý do key của HashMap/HashSet phải immutable.

Vì sao phương án khác sai:
- **0**: giả định remove tìm đúng entry, nhưng hashCode đã đổi nên remove trượt.
- **2**: không có phần tử nào được add thêm, nên không thể có 2 phần tử.
- **null**: {{size()}} trả về kiểu int nguyên thủy, không bao giờ null.`
},
{
  id: 'step-jvm-014',
  lesson: 'lesson-jvm-004',
  heading: 'Quy trình tìm leak trên môi trường thật',
  type: 'order',
  prompt: `Sắp xếp các bước điều tra memory leak trên production theo đúng trình tự.`,
  lines: [
    'Xác nhận live set sau GC tăng đều qua nhiều giờ hoặc nhiều ngày',
    'So sánh class histogram hai thời điểm bằng jcmd GC.class_histogram',
    'Rút pod khỏi load balancer rồi lấy heap dump bằng jcmd GC.heap_dump',
    'Mở file hprof trong Eclipse MAT, xem dominator tree sắp theo retained size',
    'Đọc Path to GC Roots để tìm field static hoặc ThreadLocal đang giữ object'
  ],
  explain: `**Thứ tự đúng:** xác nhận leak bằng live set trước; khi đã chắc là leak thì so histogram để thấy class nào tăng tuyến tính; sau đó lấy heap dump trên pod đã rút khỏi load balancer (vì dump gây stop-the-world và file lớn); phân tích bằng MAT theo retained size; cuối cùng đọc Path to GC Roots để chỉ ra dòng code giữ object.

Vì sao thứ tự khác sai:
- Lấy heap dump ngay khi chưa xác nhận leak tốn thời gian, gây STW và cần nhiều dung lượng đĩa một cách không cần thiết.
- Mở MAT trước khi có heap dump là không có dữ liệu để phân tích.
- Đọc Path to GC Roots trước khi xem dominator tree dễ nhìn vào object nhỏ không phải nguyên nhân chính; retained size giúp khoanh vùng trước.`
},
{
  id: 'step-jvm-015',
  lesson: 'lesson-jvm-004',
  heading: 'Triệu chứng: đáy của heap đi lên',
  type: 'blank',
  prompt: `Điền tham số lệnh jcmd để ghi heap dump của tiến trình 1234 ra file.`,
  code: `# Lấy heap dump của tiến trình 1234 ra /dumps/app.hprof
jcmd 1234 ___ /dumps/app.hprof`,
  blanks: [['GC.heap_dump']],
  explain: `**Đáp án: GC.heap_dump.** Cú pháp là {{jcmd <pid> GC.heap_dump <file>}}. Lệnh này gây stop-the-world và file .hprof lớn gần bằng heap đang dùng, nên lấy trên pod đã rút khỏi load balancer, ghi vào volume đủ chỗ.

Vì sao đáp án khác sai:
- {{GC.class_histogram}} chỉ in thống kê số instance theo class, không tạo file heap dump để phân tích trong MAT.
- {{Thread.print}} là thread dump, chỉ có stack của thread chứ không có object và tham chiếu.
- {{VM.native_memory}} là NMT, chỉ báo bộ nhớ native theo vùng, không có nội dung heap.`
},
{
  id: 'step-jvm-016',
  lesson: 'lesson-jvm-004',
  heading: 'Năm mẫu leak gặp nhiều nhất trên production',
  type: 'tapline',
  prompt: `Service đăng ký listener vào event bus singleton nhưng không gỡ. Tìm dòng gây leak.`,
  code: `class OrderService {
    private final EventBus bus;
    private final byte[] cacheBuffer = new byte[10_000_000];

    OrderService(EventBus bus) {
        this.bus = bus;
        bus.subscribe("ORDER_DONE", this::onDone);
    }

    void onDone(Event e) {
    }
}`,
  bad: [7],
  explain: `**Dòng 7 là lỗi.** Event bus sống lâu (singleton/static) giữ danh sách listener bằng strong reference. Lambda {{this::onDone}} bắt ngầm {{this}} của {{OrderService}}, nên bus giữ cả service và mọi field của nó, kể cả mảng {{cacheBuffer}} 10 MB, dù service đã hết vòng đời. Mỗi request tạo handler mới sẽ cộng dồn vô hạn. Cách sửa: {{subscribe}} trả về một handle (có {{close()}}), lưu lại và gọi {{unsubscribe}}/{{close}} khi service shutdown, hoặc dùng try-with-resources.

Các dòng khác không phải nguyên nhân: cấp phát buffer là bình thường, gán {{this.bus = bus}} là bình thường; lỗi nằm ở việc đăng ký mà không có bước huỷ tương ứng.`
},
{
  id: 'step-jvm-017',
  lesson: 'lesson-jvm-005',
  heading: 'Lập ngân sách bộ nhớ cho Pod',
  type: 'predict',
  prompt: `Pod limit 2048 MB, phần ngoài heap chiếm 205 + 200 + 128 + 192 + 240 MB theo tính toán trong code. Đoán dòng in ra.`,
  code: `public class Main {
  public static void main(String[] args) {
    long limit = 2048;
    long outside = 205 + 200 + 128 + 192 + 240;
    long heap = limit - outside;
    System.out.println(heap + " MB, " + Math.round(heap * 1000.0 / limit) / 10.0 + "%");
  }
}`,
  options: ['1083 MB, 43.2%', '760 MB, 37.1%', '2048 MB, 100.0%', '1083 MB, 52.9%'],
  answer: 3,
  explain: `**Đáp án đúng: 1083 MB, 52.9%.** Phần ngoài heap gồm headroom 205 + thread stack 200 + direct buffer 128 + metaspace 192 + code cache 240 = 965 MB. Heap còn lại 2048 - 965 = 1083 MB, chiếm 1083 / 2048 = 52.88% ≈ 52.9% limit.

Vì sao phương án khác sai:
- **1083 MB, 43.2%**: con số MB đúng nhưng phần trăm tính sai; 43.2% tương ứng khoảng 885 MB, không phải 1083 MB.
- **760 MB, 37.1%**: bỏ sót hoặc cộng sai các vùng ngoài heap; heap không thể là 760 nếu trừ đúng 965 MB từ 2048 MB.
- **2048 MB, 100.0%**: dành toàn bộ limit cho heap, bỏ qua phần ngoài heap, chắc chắn dẫn tới OOMKilled.`
},
{
  id: 'step-jvm-018',
  lesson: 'lesson-jvm-005',
  heading: 'JVM nhìn thấy container thế nào',
  type: 'blank',
  prompt: `Điền tên flag để heap tối đa bằng 70% memory limit của container.`,
  code: `# Trong container, đặt heap tối đa = 70% memory limit
java -XX:___=70 -jar app.jar`,
  blanks: [['MaxRAMPercentage']],
  explain: `**Đáp án: MaxRAMPercentage.** Từ JDK 10 (backport về 8u191), {{-XX:+UseContainerSupport}} bật mặc định và JVM đọc memory limit từ cgroup. {{-XX:MaxRAMPercentage=70}} đặt heap tối đa bằng 70% limit đó; đổi limit của pod không cần sửa flag.

Vì sao đáp án khác sai:
- {{InitialRAMPercentage}} là kích thước heap ban đầu (tương đương {{-Xms}} theo phần trăm), không phải mức tối đa.
- {{MinRAMPercentage}} không phải heap tối thiểu; nó chỉ được dùng khi bộ nhớ rất nhỏ (khoảng dưới 250 MB), nhiều người hiểu nhầm nên đặt sai.
- Nếu đặt cả {{-Xmx}} thì {{-Xmx}} thắng và giá trị phần trăm bị bỏ qua, nên dùng một kiểu thống nhất.`
},
{
  id: 'step-jvm-019',
  lesson: 'lesson-jvm-005',
  heading: 'Hai kiểu "hết bộ nhớ" khác nhau hoàn toàn',
  type: 'order',
  prompt: `Sắp xếp chuỗi sự kiện khi một pod Java bị kernel giết vì OOMKilled.`,
  lines: [
    'Tổng bộ nhớ tiến trình Java (heap cộng phần ngoài heap) vượt memory limit của cgroup',
    'Kernel Linux chỉ đếm RSS thật của container, không biết gì về tham số -Xmx',
    'Kernel gửi SIGKILL, tiến trình thoát với exit code 137',
    'Kubernetes ghi Reason: OOMKilled; không có stack trace, shutdown hook hay heap dump'
  ],
  explain: `**Thứ tự đúng:** phần bộ nhớ thật của tiến trình (heap + metaspace + thread stack + direct buffer + cấu trúc GC) vượt limit cgroup; kernel đếm RSS và không hiểu {{-Xmx}}; kernel gửi SIGKILL nên tiến trình chết ngay, exit code 137; Kubernetes ghi OOMKilled và không có log Java hay heap dump vì không có cơ hội chạy shutdown hook.

Vì sao thứ tự khác sai:
- Đặt **kernel gửi SIGKILL** trước khi vượt limit là không có lý do giết.
- Đặt **Kubernetes ghi OOMKilled** trước khi kernel giết là ngược: Kubernetes chỉ đọc lại lý do từ kernel/runtime.
- Nói kernel biết {{-Xmx}} là sai bản chất: {{-Xmx}} chỉ là giới hạn nội bộ JVM, còn kernel chỉ thấy trang RAM thật (RSS).`
},
{
  id: 'step-jvm-020',
  lesson: 'lesson-jvm-005',
  heading: 'Bộ nhớ của một tiến trình Java gồm những gì',
  type: 'tapline',
  prompt: `Pod có memory limit 2 GiB, 200 thread, direct buffer 128 MB. Tìm dòng cấu hình heap nguy hiểm.`,
  code: `#!/bin/sh
# Pod memory limit: 2 GiB
java -Xmx1800m -jar app.jar`,
  bad: [3],
  explain: `**Dòng 3 là lỗi.** {{-Xmx1800m}} chiếm gần hết 2 GiB limit (2048 MB), chỉ còn khoảng 248 MB cho metaspace (thường 100-250 MB), thread stack (200 thread ~200 MB), direct buffer 128 MB, code cache và cấu trúc GC. Tổng RSS vượt limit cgroup nên kernel gửi SIGKILL, tiến trình thoát exit code 137, {{kubectl describe pod}} ghi OOMKilled và **không có log Java, không heap dump**.

Cách sửa: đặt heap khoảng 55-70% limit bằng {{-XX:MaxRAMPercentage}} hoặc tính ngân sách như ví dụ, đồng thời đặt trần {{-XX:MaxMetaspaceSize}}, {{-XX:MaxDirectMemorySize}} và giới hạn kích thước thread pool. Hai dòng còn lại là shebang và chú thích, không phải nguyên nhân.`
},
{
  id: 'step-jvm-021',
  lesson: 'lesson-jvm-006',
  heading: 'Throughput và p99: hai con số phải tính, không đoán',
  type: 'predict',
  prompt: `6 giá trị pause (ms). Đoán p99 (nearest-rank) và p50 (trung vị) in ra.`,
  code: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    int[] pauses = {70, 20, 100, 5, 8, 6};
    int[] sorted = pauses.clone();
    Arrays.sort(sorted);
    int k99 = (int) Math.ceil(0.99 * sorted.length);
    int k50 = (int) Math.ceil(0.50 * sorted.length);
    System.out.println(sorted[k99 - 1] + " va " + sorted[k50 - 1]);
  }
}`,
  options: ['100 va 8', '100 va 20', '34 va 8', '70 va 8'],
  answer: 0,
  explain: `**Đáp án đúng: 100 va 8.** Sắp xếp tăng dần được [5, 6, 8, 20, 70, 100]. Nearest-rank cho p99: k = ceil(0.99 × 6) = ceil(5.94) = 6, lấy phần tử thứ 6 là 100 ms. p50: k = ceil(0.50 × 6) = 3, lấy phần tử thứ 3 là 8 ms.

Vì sao phương án khác sai:
- **100 va 20**: 20 là phần tử thứ 4, tương ứng p67 chứ không phải p50; trung vị của 6 số là trung bình hai số giữa (8 + 20) / 2 = 14 nếu nội suy, còn theo nearest-rank thì chọn phần tử thứ 3 là 8.
- **34 va 8**: 34 là trung bình cộng (209 / 6 ≈ 34.8), không phải p99; trung bình bị kéo bởi một pause 100 ms và che mất đuôi đáng lo.
- **70 va 8**: 70 là phần tử thứ 5, tương ứng p83; p99 phải là giá trị lớn nhất khi chỉ có 6 mẫu vì k = 6.`
},
{
  id: 'step-jvm-022',
  lesson: 'lesson-jvm-006',
  heading: 'Bật GC log trên JDK 17: unified logging',
  type: 'blank',
  prompt: `Điền selector để bật mọi tag bắt đầu bằng gc và in kèm decoration.`,
  code: `java -Xlog:___:file=/var/log/jvm/gc.log:time,uptime,level,tags:filecount=5,filesize=20m -jar app.jar`,
  blanks: [['gc*']],
  explain: `**Đáp án: gc*.** Trong unified logging từ JDK 9, {{gc*}} khớp mọi tag bắt đầu bằng gc: {{gc}}, {{gc+heap}}, {{gc+phases}}, {{gc+age}}... Phần sau dấu hai chấm là decoration {{time,uptime,level,tags}}; {{filecount=5,filesize=20m}} cho JVM tự xoay vòng 5 file, mỗi file 20 MB.

Vì sao đáp án khác sai:
- **gc** chỉ bật đúng tag {{gc}}, thiếu log chi tiết của các tag con như heap, phases, age.
- **gc+heap** chỉ bật một tag con về heap, bỏ mất các tag còn lại.
- Cú pháp kiểu {{-XX:+PrintGCDetails}} hoặc {{-verbose:gc}} là cờ cũ trước JDK 9, không phải selector của {{-Xlog}}.`
},
{
  id: 'step-jvm-023',
  lesson: 'lesson-jvm-006',
  heading: 'Từ con số tới quyết định',
  type: 'order',
  prompt: `Sắp xếp các bước suy luận từ GC log tới kết luận có memory leak.`,
  lines: [
    'Đọc dòng Pause Full thứ nhất: 700M->650M(1024M)',
    'Chờ tới lần Pause Full sau: 760M->710M(1024M)',
    'Thấy live set sau Full GC tăng từ 650M lên 710M',
    'Kết luận object sống tăng đều: nghi memory leak, lấy heap dump và phân tích MAT',
    'Không chỉ tăng -Xmx vì tăng heap chỉ dời ngày bị OOMKilled/OOM'
  ],
  explain: `**Thứ tự đúng:** ghi nhận live set sau một lần Pause Full; so với lần Pause Full kế tiếp; nhận ra live set tăng bậc thang (650M lên 710M) trên cùng heap 1024M; từ đó kết luận có object sống tăng đều tức là leak, cần heap dump và MAT; cuối cùng nhắc rằng tăng {{-Xmx}} chỉ hoãn ngày OOM chứ không sửa leak.

Vì sao thứ tự khác sai:
- Kết luận leak từ **một** lần Full GC là không đủ; phải so nhiều lần trên cùng cấu hình.
- Lấy live set từ Young GC là sai vì Young GC không quét old generation; số sau mũi tên của Young pause không phải live set đầy đủ.
- Tăng heap trước khi tìm nguyên nhân là tuning mò, chỉ kéo dài thời gian tới khi OOM.`
},
{
  id: 'step-jvm-024',
  lesson: 'lesson-jvm-006',
  heading: 'Ba lỗi hay gặp khi đọc log',
  type: 'tapline',
  prompt: `Đoạn code đếm số pause stop-the-world trong 3 dòng log. Tìm dòng logic sai.`,
  code: `String[] lines = {
  "GC(7) Pause Young (Normal) (G1 Evacuation Pause) 512M->128M(1024M) 8.123ms",
  "GC(8) Concurrent Mark Cycle 1500M->1100M(2048M) 45.2ms",
  "GC(9) Pause Full (G1 Compaction Pause) 900M->850M(1024M) 1200ms"
};
int pauseCount = 0;
for (String line : lines) {
  if (line.contains("GC(")) pauseCount++;
}
System.out.println(pauseCount);`,
  bad: [8],
  explain: `**Dòng 8 là lỗi.** Điều kiện chỉ kiểm tra {{contains("GC(")}} nên đếm cả dòng {{GC(8) Concurrent Mark Cycle}}, trong khi dòng này chạy song song với ứng dụng và **không phải** pause stop-the-world. Kết quả code in ra 3 trong khi số pause thật là 2 (Pause Young và Pause Full). Phải lọc thêm chữ {{Pause}} (và các dòng Pause Remark/Cleanup mới là pause ngắn của chu trình mark).

Các dòng khác không sai: khai báo mảng, biến đếm, vòng lặp và println đúng cú pháp. Nhớ phân biệt: **Concurrent Mark Cycle** không phải pause; **Pause Full**, **Pause Young**, **Pause Remark**, **Pause Cleanup** mới dừng thế giới.`
},
{
  id: 'step-jvm-025',
  lesson: 'lesson-jvm-007',
  heading: 'Deadlock là một chu trình trong đồ thị chờ',
  type: 'predict',
  prompt: `Map waitFor mô tả mỗi thread đang chờ thread nào (out-degree bằng 1). Đoán giá trị in ra sau vòng while dò chu trình.`,
  code: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    Map<String, String> waitFor = new HashMap<>();
    waitFor.put("T1", "T2");
    waitFor.put("T2", "T3");
    waitFor.put("T3", "T1");
    String cur = "T1";
    Set<String> seen = new HashSet<>();
    while (cur != null && seen.add(cur)) cur = waitFor.get(cur);
    System.out.println(cur);
  }
}`,
  options: ['null', 'T3', 'T1', 'T2'],
  answer: 2,
  explain: `**Đáp án đúng: T1.** Vòng lặp đi T1 → T2 → T3 → T1. Lần thứ tư {{seen.add("T1")}} trả về false nên vòng dừng lại với {{cur}} đang là T1, đó chính là nút chu trình quay về.

Vì sao phương án khác sai:
- **null**: nghĩ rằng chưa gặp thread nào chờ vô hạn, nhưng đồ thị có chu trình T1 → T2 → T3 → T1 nên không bao giờ chạm null.
- **T3**: sẽ là kết quả nếu chỉ in nút trước khi quay lại T1 hoặc nếu đi ngược chiều; ở đây bước cuối cùng gán {{cur}} thành T1 trước khi phép add fail.
- **T2**: tương tự, không phải nút đầu tiên bị lặp lại theo chiều chờ.`
},
{
  id: 'step-jvm-026',
  lesson: 'lesson-jvm-007',
  heading: 'Bốn trạng thái hay gặp và bẫy RUNNABLE',
  type: 'blank',
  prompt: `Thread thứ hai gọi method synchronized khi thread thứ nhất đang giữ monitor. Điền trạng thái java.lang.Thread.State của thread thứ hai trong thread dump.`,
  code: `class Counter {
    private int value;

    synchronized void inc() {
        value++;
    }
}

// Thread T1 đang chạy trong inc(), thread T2 vừa gọi inc()
// Trạng thái của T2 trong thread dump: java.lang.Thread.State: ___`,
  blanks: [['BLOCKED']],
  explain: `**Đáp án: BLOCKED.** Khi T2 muốn vào {{synchronized}} nhưng monitor đang do T1 giữ, JVM đặt T2 vào trạng thái {{BLOCKED (on object monitor)}}; trong dump sẽ có thêm dòng {{- waiting to lock <0x...>}}.

Vì sao đáp án khác sai:
- **WAITING**: dùng cho {{wait()}}, {{join()}}, {{park()}} không timeout; ở đó thread đã nhả monitor (với {{wait}}) và chờ được đánh thức, không phải chờ giành monitor.
- **TIMED_WAITING**: dùng cho {{sleep(t)}}, {{wait(t)}}, {{tryLock(t)}} có timeout.
- **RUNNABLE**: trạng thái "đang chạy hoặc chờ tài nguyên ở tầng OS" như socket read; không phải trạng thái chờ monitor bị giữ.`
},
{
  id: 'step-jvm-027',
  lesson: 'lesson-jvm-007',
  heading: 'Giải phẫu một entry',
  type: 'order',
  prompt: `Sắp xếp các bước đọc một entry BLOCKED trong thread dump để tìm thread đang giữ khoá.`,
  lines: [
    'Đọc dòng java.lang.Thread.State để xác nhận trạng thái chuẩn là BLOCKED',
    'Ghi lại địa chỉ monitor ở dòng waiting to lock (dạng 0x...)',
    'Tìm trong dump entry của thread đang có dòng locked đúng địa chỉ monitor đó',
    'Đọc stack của thread giữ khoá để xem nó đang làm gì, ví dụ RUNNABLE trong socketRead0'
  ],
  explain: `**Thứ tự đúng:** trạng thái chuẩn nằm ở dòng {{java.lang.Thread.State}}; dòng {{waiting to lock <0x...>}} cho biết thread đang chờ monitor nào; sau đó tìm thread có {{locked <0x...>}} cùng địa chỉ (owner); cuối cùng đọc stack của owner để biết nó đang giữ khoá làm gì, rất thường gặp là chờ I/O trong {{socketRead0}}.

Vì sao thứ tự khác sai:
- Đọc stack của owner trước khi biết địa chỉ monitor thì không xác định được owner nào.
- Dựa vào dòng mô tả {{waiting for lock condition}} thay cho State chuẩn dễ đoán sai trạng thái.
- Chỉ xem thread bị chặn mà bỏ qua owner thì không biết vì sao khoá lâu được giữ.`
},
{
  id: 'step-jvm-028',
  lesson: 'lesson-jvm-007',
  heading: 'Quy trình năm bước khi hệ thống chậm',
  type: 'tapline',
  prompt: `API chậm, CPU thấp, nhiều thread BLOCKED. Tìm dòng giữ khoá xuyên I/O gây kẹt cả pool.`,
  code: `class AccountService {
    private final AccountRepo repo;

    synchronized void transfer(String from, String to, long amount) {
        repo.callRemoteApi(from, to, amount);
    }
}`,
  bad: [4],
  explain: `**Dòng 4 là lỗi.** Đặt {{synchronized}} lên cả method khiến monitor của {{AccountService}} bị giữ suốt lần gọi HTTP/DB. Thread đầu tiên giữ khoá và đứng trong {{socketRead}} (vẫn hiện RUNNABLE), còn hàng trăm thread khác xếp hàng BLOCKED chờ monitor. Nhìn dump rất giống deadlock nhưng JVM không in "Found one Java-level deadlock" vì đây không phải chu trình, chỉ là một owner chậm giữ khoá quá lâu.

Cách sửa: không gọi I/O trong {{synchronized}}; chỉ khoá phần cập nhật state trong bộ nhớ, hoặc dùng {{tryLock(timeout)}} để có đường rút. Các dòng khác hợp lệ: khai báo repo và gọi remote API ngoài khoá là bình thường.`
},
{
  id: 'step-jvm-029',
  lesson: 'lesson-jvm-008',
  heading: '3) Cấu trúc bên trong Young generation: Eden + 2 Survivor',
  type: 'blank',
  prompt: `Điền tên vùng đệm cấp phát riêng cho mỗi thread trong Eden (viết tắt hoặc tên đầy đủ).`,
  code: `// Mỗi thread có một mảnh riêng trong Eden gọi là ___ (Thread-Local Allocation Buffer)
// để cấp phát object bằng bump-the-pointer mà không tranh chấp với thread khác.
// Vùng này giúp cấp phát trong Eden gần như miễn phí.`,
  blanks: [['TLAB', 'Thread-Local Allocation Buffer']],
  explain: `**Đáp án: TLAB** (Thread-Local Allocation Buffer). Mỗi thread được cấp một mảnh nhỏ trong Eden; thread tự tăng con trỏ trong mảnh của mình nên không phải đồng bộ với thread khác. Khi mảnh đầy, thread xin mảnh mới hoặc đi vào slow path.

Vì sao đáp án khác sai:
- **S0/S1** là hai vùng Survivor dùng để copy object sống qua minor GC, không phải vùng cấp phát riêng theo thread.
- **Metaspace** chứa metadata class ở bộ nhớ native, không nằm trong Eden.
- **Old generation** chứa object sống lâu, là vùng đích của promotion chứ không phải nơi cấp phát object mới.`
},
{
  id: 'step-jvm-030',
  lesson: 'lesson-jvm-008',
  heading: '5) Promotion (thăng hạng) sang Old generation: khi nào?',
  type: 'predict',
  prompt: `Object sống sót qua các minor GC, ngưỡng MaxTenuringThreshold là 3. Đoán dòng promote in ra khi điều kiện là age > threshold sau khi tăng tuổi.`,
  code: `public class Main {
  public static void main(String[] args) {
    int age = 0;
    int threshold = 3;
    for (int gc = 1; gc <= 5; gc++) {
      age++;
      if (age > threshold) {
        System.out.println("promote ở lần GC " + gc + ", age=" + age);
        break;
      }
    }
  }
}`,
  options: ['promote ở lần GC 3, age=3', 'promote ở lần GC 4, age=4', 'promote ở lần GC 5, age=5', 'không bao giờ promote'],
  answer: 1,
  explain: `**Đáp án đúng: promote ở lần GC 4, age=4.** Tuổi bắt đầu 0; sau GC 1 age=1 (1 > 3 sai); sau GC 2 age=2; sau GC 3 age=3 (3 > 3 vẫn sai); sau GC 4 age=4 (4 > 3 đúng) nên promote ở lần thứ 4.

Vì sao phương án khác sai:
- **lần GC 3, age=3**: nhầm điều kiện {{>=}} với {{>}}; với ngưỡng 3 thì tuổi 3 chưa vượt ngưỡng.
- **lần GC 5, age=5**: lùi thêm một nhịp nữa sau khi đã vượt, không khớp vòng lặp dừng sớm bằng break.
- **không bao giờ promote**: tuổi tăng tới 4 ở lần GC 4 nên điều kiện chắc chắn đúng.`
},
{
  id: 'step-jvm-031',
  lesson: 'lesson-jvm-008',
  heading: '7) Vì sao copy lại tốt (và đánh đổi gì)?',
  type: 'order',
  prompt: `Sắp xếp các bước khi collector copy object sống sang vùng đích và cập nhật tham chiếu.`,
  lines: [
    'Chỉ duyệt các object còn sống, bỏ qua hoàn toàn object chết',
    'Copy object sống sang vùng đích liền nhau nên không để lại lỗ hổng phân mảnh',
    'Ghi forwarding pointer ở bản cũ để tham chiếu cũ tìm được địa chỉ mới',
    'Cập nhật mọi tham chiếu đang trỏ tới object đã bị di chuyển'
  ],
  explain: `**Thứ tự đúng:** copy collector chỉ đụng tới object sống; chúng được dồn liền nhau vào vùng đích nên không có phân mảnh; bản cũ cần forwarding pointer để khi gặp tham chiếu cũ biết object đã dời đi đâu; cuối cùng mọi tham chiếu phải được cập nhật sang địa chỉ mới.

Vì sao thứ tự khác sai:
- Cập nhật tham chiếu trước khi copy và ghi forwarding pointer thì chưa có địa chỉ mới để trỏ tới.
- Dồn liền nhau trước khi biết object nào sống thì sẽ copy cả object chết, mất lợi thế chỉ chạm object sống.
- Đánh đổi của copy là cần vùng đích trống và công cập nhật/forwarding pointer; nếu bỏ bước forwarding thì tham chiếu cũ sẽ trỏ vào vùng đã bị coi là rỗng.`
},
{
  id: 'step-jvm-032',
  lesson: 'lesson-jvm-008',
  heading: '8) Lỗi hay gặp / dấu hiệu trên production',
  type: 'blank',
  prompt: `Đọc hai dòng GC log trên cùng heap 2 GB và điền kết luận (hai từ tiếng Anh).`,
  code: `// GC log: Pause Full 1.2G->1.0G(2G), lan sau Pause Full 1.5G->1.3G(2G)
// Live set sau moi lan don sach tang deu tren cung heap 2 GB.
// Ket luan: day la dau hieu cua ___ chu khong phai chi thieu heap.`,
  blanks: [['memory leak']],
  explain: `**Đáp án: memory leak.** Cùng một heap 2 GB nhưng live set sau mỗi lần Full GC tăng từ 1.0G lên 1.3G, tức ngày càng nhiều object sống không chết dù đã dọn sạch. Đó là định nghĩa của memory leak, không phải chỉ thiếu heap. Thiếu heap thuần túy sẽ có live set ổn định nhưng chiếm tỉ lệ cao trên heap; còn leak thì live set tăng đều theo thời gian và tăng heap chỉ dời ngày OOM.

Vì sao đáp án khác sai: **out of memory** chỉ là triệu chứng cuối cùng khi heap cạn, không phải kết luận từ độ dốc live set; **premature promotion** làm old đầy nhanh nhưng không làm live set sau Full GC tăng đều qua nhiều lần dọn sạch; **fragmentation** liên quan thiếu khối liền mạch chứ không làm tổng live set tăng.`
},
{
  id: 'step-jvm-033',
  lesson: 'lesson-jvm-009',
  heading: '1) Heap vs Stack vs Metaspace: Cái gì nằm ở đâu?',
  type: 'predict',
  prompt: `Đoạn code tạo object trong method. Đoán vùng chứa object và reference.`,
  code: `public class Main {
  static int counter = 0;
  void run() {
    int x = 5;
    Object o = new Object();
  }
  public static void main(String[] args) {
    Main m = new Main();
    m.run();
  }
}`,
  options: ['object o trong Stack, reference o trong Heap', 'object o trong Heap, reference o trong Stack frame của run', 'cả hai trong Metaspace', 'cả hai trong Stack'],
  answer: 1,
  explain: `**Đáp án đúng: object o trong Heap, reference o trong Stack frame của run.** Object tạo bằng new luôn nằm ở Heap; biến cục bộ o (reference) nằm trong stack frame của method run. Biến x nguyên thủy cũng nằm trong stack frame. Field static counter và metadata class nằm trong Metaspace.

Vì sao khác sai:
- **object trong Stack**: Java không cấp object trên stack (trừ scalar replacement của JIT, không phải ngữ nghĩa ngôn ngữ).
- **cả hai trong Metaspace**: Metaspace chứa metadata class, không chứa instance object.
- **cả hai trong Stack**: reference nằm stack nhưng object nằm heap.`
},
{
  id: 'step-jvm-034',
  lesson: 'lesson-jvm-010',
  heading: '2) Parent Delegation (ủy quyền cha) — quy tắc vàng',
  type: 'order',
  prompt: `Sắp xếp các bước khi load class com.example.Foo theo parent delegation.`,
  lines: [
    'AppClassLoader nhận yêu cầu load com.example.Foo',
    'AppClassLoader ủy quyền lên Extension/PlatformClassLoader',
    'PlatformClassLoader ủy quyền lên BootstrapClassLoader',
    'BootstrapClassLoader không tìm thấy Foo, trả về cho PlatformClassLoader',
    'PlatformClassLoader không tìm thấy, PlatformClassLoader trả về cho AppClassLoader',
    'AppClassLoader tự tìm và load Foo từ classpath của ứng dụng'
  ],
  explain: `**Thứ tự đúng:** bắt đầu từ classloader yêu cầu, đi lên cha Bootstrap, Bootstrap không có thì trả xuống, từng cha trả xuống, cuối cùng classloader ban đầu tự load. Đây là parent delegation: cha luôn được ưu tiên trước con.

Vì sao thứ tự khác sai:
- Con tự load trước khi hỏi cha là vi phạm delegation, dễ gây NoSuchMethodError/ClassCastException khi cùng class load hai bản.
- Bootstrap load được class ứng dụng là sai: Bootstrap chỉ load java.* và module JDK.
- Bỏ bước ủy quyền lên trên thì không đảm bảo class cốt lõi JDK không bị class ứng dụng ghi đè.`
},
{
  id: 'step-jvm-035',
  lesson: 'lesson-jvm-011',
  heading: '2) Deadlock',
  type: 'blank',
  prompt: `Điền tên công cụ JDK in ra "Found one Java-level deadlock" khi phân tích dump.`,
  code: `# Phân tích thread dump để tìm deadlock
jstack ___ /tmp/td.txt`,
  blanks: [['-l']],
  explain: `**Đáp án: -l.** {{jstack -l <pid>}} (hoặc {{jcmd <pid> Thread.print}}) in thêm thông tin lock và nếu có chu trình giữ-chờ sẽ báo "Found one Java-level deadlock". Dùng {{-l}} để có phần locked/locked ownable synchronizers.

Vì sao đáp án khác sai:
- {{-F}} buộc dump khi process không phản hồi (attach bằng signal), không phải flag tìm deadlock.
- {{-m}} in mixed mode (Java + native), không chuyên deadlock.
- Không có flag thì jstack vẫn in deadlock nếu có, nhưng {{-l}} cho thêm chi tiết lock cần thiết để đọc owner.`
},
{
  id: 'step-jvm-036',
  lesson: 'lesson-jvm-012',
  heading: '2) Cache static không giới hạn',
  type: 'tapline',
  prompt: `Cache static lưu mọi key và value mà không giới hạn. Tìm dòng gây rò bộ nhớ.`,
  code: `class Cache {
  private static final Map<String, Object> M = new HashMap<>();

  static void put(String k, Object v) {
    M.put(k, v);
  }
}`,
  bad: [2],
  explain: `**Dòng 2 là lỗi.** {{HashMap}} không có eviction, và là static nên sống suốt đời ứng dụng. Mỗi key/value mới được giữ mãi, kể cả khi không còn ai dùng, nên heap tăng đều và GC không thu lại được.

Cách sửa: dùng cache có bound (Caffeine/Guava) với maximumSize và expiry, hoặc WeakHashMap nếu phù hợp. Các dòng khác không phải nguyên nhân: khai báo method put đúng cú pháp.`
},
{
  id: 'step-jvm-037',
  lesson: 'lesson-jvm-013',
  heading: '3) Bốn trạng thái và bẫy lớn nhất: RUNNABLE',
  type: 'predict',
  prompt: `Thread đang đọc socket bị block ở read(). Đoán trạng thái thread dump.`,
  code: `// Thread đang gọi socketInputStream.read() bị block chờ dữ liệu từ mạng.
// Trạng thái trong jstack là gì?`,
  options: ['BLOCKED', 'WAITING', 'RUNNABLE', 'TIMED_WAITING'],
  answer: 2,
  explain: `**Đáp án đúng: RUNNABLE.** Thread đang chờ I/O ở tầng OS vẫn bị JVM báo là RUNNABLE vì JVM không phân biệt thread đang chạy CPU với thread chờ tài nguyên OS. Đây là bẫy lớn: nhiều thread RUNNABLE không có nghĩa CPU bận; cần xem stack (socketRead0) để biết thực chất đang chờ I/O.

Vì sao khác sai:
- **BLOCKED**: chỉ khi chờ monitor synchronized.
- **WAITING/TIMED_WAITING**: khi gọi wait/join/sleep/park.`
},
{
  id: 'step-jvm-038',
  lesson: 'lesson-jvm-014',
  heading: '2) Dấu hiệu leak trên đường heap',
  type: 'blank',
  prompt: `Điền tên trạng thái heap sau GC khi có leak (hai từ).`,
  code: `// Live set sau moi lan Full GC tang deu qua nhieu ngay.
// Day la dau hieu cua ___ .`,
  blanks: [['memory leak']],
  explain: `**Đáp án: memory leak.** Live set sau Full GC tăng đều theo thời gian là dấu hiệu rò bộ nhớ: object sống không chết dù đã dọn sạch. Thiếu heap thuần túy có live set ổn định nhưng chiếm tỉ lệ cao.`
},
{
  id: 'step-jvm-039',
  lesson: 'lesson-jvm-015',
  heading: '1) Cơ chế pool',
  type: 'order',
  prompt: `Sắp xếp các bước khi thread xin connection từ pool cạn kiệt.`,
  lines: [
    'Thread gọi dataSource.getConnection()',
    'Pool không còn connection rảnh',
    'Thread chờ tối đa connectionTimeout',
    'Nếu hết thời gian chờ, ném SQLException: Connection is not available',
    'Nếu có connection trả về, thread dùng rồi close() để trả lại pool'
  ],
  explain: `**Thứ tự đúng:** xin connection → pool cạn → chờ trong connectionTimeout → hết thời gian ném SQLException → nếu có thì dùng và trả lại bằng close(). close() trên connection mượn từ pool chỉ trả về pool, không đóng thật.

Vì sao thứ tự khác sai:
- Ném exception trước khi chờ là sai: phải chờ connectionTimeout trước.
- Trả lại pool trước khi dùng là vô nghĩa.`
},
{
  id: 'step-jvm-040',
  lesson: 'lesson-jvm-016',
  heading: '3) Dominator tree',
  type: 'predict',
  prompt: `Object A giữ reference tới B và C; B và C không ai khác giữ. Trong dominator tree, node nào dominate B?`,
  code: `// A -> B, A -> C; khong co tham chieu khac toi B hay C.
// Node nao dominate B trong dominator tree?`,
  options: ['root', 'A', 'B', 'C'],
  answer: 1,
  explain: `**Đáp án đúng: A.** Dominator tree: node X dominate Y nếu mọi đường từ GC root tới Y đều đi qua X. Vì B chỉ reachable qua A, nên A dominate B. Retained size của A bao gồm B và C (và đồ thị con của chúng).

Vì sao khác sai:
- **root**: root dominate mọi node nhưng không phải dominator trực tiếp; retained size tính theo dominator trực tiếp.
- **B/C**: một node không dominate chính nó theo nghĩa retained; retained size không tính chính nó.`
}
,
{
  id: 'step-jvm-041',
  lesson: 'lesson-jvm-017',
  heading: '7) Lỗi hay gặp',
  type: 'predict',
  prompt: 'Đoạn code nào có nguy cơ deadlock ngắt quãng?',
  code: 'void transfer(Account a, Account b) {\n  synchronized (a) {\n    synchronized (b) { move(a, b); }\n  }\n}',
  options: ['Không bao giờ deadlock', 'Deadlock nếu hai thread gọi transfer(a,b) và transfer(b,a) đồng thời', 'Chỉ livelock', 'Chỉ deadlock khi có 3 thread'],
  answer: 1,
  explain: 'Hai thread lock theo thứ tự ngược nhau tạo chu kỳ lock. Chỉ đúng khi cả hai thread chạy đồng thời và timing trùng; nếu không thì không deadlock. Livelock không áp dụng vì thread đứng yên. Deadlock có thể xảy ra với 2 thread.'
},
{
  id: 'step-jvm-042',
  lesson: 'lesson-jvm-017',
  heading: '3) Lock ordering',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý deadlock ngắt quãng theo thứ tự đúng:',
  lines: [
    'Lấy 3 thread dump cách 5 giây',
    'Nhóm thread theo locked/waiting to lock',
    'Tìm chu kỳ lock giữa các dump',
    'Sửa bằng lock ordering cố định'
  ],
  explain: 'Phải thu thập nhiều dump trước, sau đó phân tích chu kỳ, cuối cùng mới sửa. Đảo thứ tự sẽ không có dữ liệu để phân tích.'
},
{
  id: 'step-jvm-043',
  lesson: 'lesson-jvm-018',
  heading: '3) Classloader leak khi redeploy',
  type: 'predict',
  prompt: 'Classloader leak khi redeploy xảy ra vì sao?',
  code: 'class OldPlugin {}\n// redeploy: class loader cũ chưa được thu hồi\n// OldPlugin vẫn tham chiếu từ static field của class loader mới',
  options: ['Classloader cũ bị giữ vì còn reference (static field, thread, listener)', 'GC luôn thu classloader cũ', 'Leak chỉ khi app stop', 'Không leak nếu classloader mới'],
  answer: 0,
  explain: 'Classloader không thu hồi khi còn reference; redeploy tạo classloader mới, OldPlugin giữ qua static/thread/listener. GC không thu. Leak chỉ khi app stop không đủ vì app chạy tiếp.'
},
{
  id: 'step-jvm-044',
  lesson: 'lesson-jvm-018',
  heading: '4) Phát hiện',
  type: 'tapline',
  prompt: 'Dòng nào là nguyên nhân leak cần sửa?',
  code: 'public void handle(Request r) {\n  CTX.set(r.user);\n  process(r);\n  // TODO: cleanup\n}',
  bad: [4],
  explain: 'Dòng 4 thiếu CTX.remove(); phải gọi remove trong finally. Các dòng khác đúng.'
},
{
  id: 'step-jvm-045',
  lesson: 'lesson-jvm-019',
  heading: '2) Các trạng thái quan trọng',
  type: 'blank',
  prompt: 'Điền từ còn thiếu: thread đang chờ monitor lock có trạng thái ____.',
  code: 'Thread state when waiting for monitor lock: ___',
  blanks: [['BLOCKED']],
  explain: 'BLOCKED là trạng thái thread chờ monitor lock. RUNNABLE là đang chạy, WAITING là chờ signal.'
},
{
  id: 'step-jvm-046',
  lesson: 'lesson-jvm-019',
  heading: '3) Tìm deadlock',
  type: 'predict',
  prompt: 'JVM in deadlock section khi nào?',
  code: 'jstack pid | grep -i deadlock',
  options: ['Luôn in nếu có thread BLOCKED', 'Chỉ khi có chu kỳ lock tại thời điểm dump', 'Chỉ khi CPU cao', 'Chỉ khi OOM'],
  answer: 1,
  explain: 'Deadlock section chỉ xuất hiện nếu chu kỳ lock tồn tại đúng lúc chụp dump. Thread BLOCKED đơn lẻ không đủ. CPU cao/OOM không liên quan.'
},
{
  id: 'step-jvm-047',
  lesson: 'lesson-jvm-020',
  heading: '7) Lỗi hay gặp',
  type: 'predict',
  prompt: 'Static Map không bound gây leak vì sao?',
  code: 'static Map<String, Object> CACHE = new HashMap<>();',
  options: ['GC không thu được vì reference tĩnh còn sống', 'HashMap tự xóa khi đầy', 'GC xóa entry cũ', 'Không leak nếu dùng String key'],
  answer: 0,
  explain: 'Static field sống suốt đời class, GC không thu. HashMap không tự xóa. String key không giúp GC.'
},
{
  id: 'step-jvm-048',
  lesson: 'lesson-jvm-020',
  heading: '3) Sửa: bound + eviction',
  type: 'order',
  prompt: 'Sắp xếp các bước sửa cache leak:',
  lines: [
    'Đo heap và xác nhận leak',
    'Chọn bound tối đa entry',
    'Thêm eviction (LRU/TTL)',
    'Đo lại và so sánh'
  ],
  explain: 'Phải đo trước/sau để xác nhận. Eviction chỉ có ý nghĩa sau khi đặt bound.'
},
{
  id: 'step-jvm-049',
  lesson: 'lesson-jvm-021',
  heading: 'Ý nghĩa từng trạng thái thread',
  type: 'blank',
  prompt: 'Thread đang chạy trên CPU có trạng thái ____.',
  code: 'Running on CPU: ___',
  blanks: [['RUNNABLE']],
  explain: 'RUNNABLE bao gồm cả đang chạy và sẵn sàng chạy. BLOCKED/WAITING không chạy.'
},
{
  id: 'step-jvm-050',
  lesson: 'lesson-jvm-021',
  heading: 'Lock owner chain: ai nắm khoá, ai đang chờ',
  type: 'tapline',
  prompt: 'Dòng nào chỉ ra owner của lock?',
  code: '- locked <0x111> (a java.lang.Object)\n- waiting to lock <0x111> (a java.lang.Object)\n- parking to wait for <0x222>',
  bad: [2],
  explain: 'Dòng 2 là thread đang chờ lock, không phải owner. Dòng 1 là owner. Dòng 3 là park chờ condition, khác lock owner.'
},
{
  id: 'step-jvm-051',
  lesson: 'lesson-jvm-022',
  heading: 'Cache có bound: số lượng entry tối đa',
  type: 'predict',
  prompt: 'Bound cache nên đặt theo tiêu chí nào?',
  code: 'CacheBuilder.newBuilder().maximumSize(1000)',
  options: ['Số lớn nhất có thể', 'Theo bộ nhớ khả dụng và hit rate mong muốn', 'Luôn 100', 'Không cần bound nếu có TTL'],
  answer: 1,
  explain: 'Bound phải dựa trên bộ nhớ và hit rate; không phải số cố định. TTL không thay thế bound vì burst có thể vượt.'
},
{
  id: 'step-jvm-052',
  lesson: 'lesson-jvm-022',
  heading: 'TTL: thời gian tồn tại của entry',
  type: 'blank',
  prompt: 'Điền method đặt TTL trong Caffeine: expireAfter____.',
  code: 'CacheBuilder.newBuilder().expireAfter___(Duration.ofMinutes(5))',
  blanks: [['Write', 'write']],
  explain: 'expireAfterWrite đặt TTL từ lần ghi. expireAfterAccess đặt TTL từ lần truy cập. Chấp nhận Write/write.'
},
{
  id: 'step-jvm-053',
  lesson: 'lesson-jvm-022',
  heading: 'Kết hợp bound và TTL',
  type: 'order',
  prompt: 'Sắp xếp các bước thiết kế cache an toàn:',
  lines: [
    'Xác định dữ liệu và kích thước entry',
    'Đặt bound theo bộ nhớ',
    'Đặt TTL theo tần suất thay đổi',
    'Giám sát eviction và hit rate'
  ],
  explain: 'Phải biết kích thước entry trước khi đặt bound. Giám sát là bước cuối để điều chỉnh.'
},
{
  id: 'step-jvm-054',
  lesson: 'lesson-jvm-017',
  heading: '5) Ví dụ đời thực',
  type: 'predict',
  prompt: 'Dấu hiệu livelock trong thread dump là gì?',
  code: 'Thread state: RUNNABLE\nat retryLoop()',
  options: ['Thread BLOCKED mãi', 'Thread RUNNABLE retry liên tục không tiến', 'Thread WAITING', 'CPU 0%'],
  answer: 1,
  explain: 'Livelock: thread RUNNABLE, CPU cao, retry liên tục nhưng không tiến. Deadlock: BLOCKED/WAITING đứng yên. CPU 0% không phải livelock.'
}

,
{
  id: 'step-jvm-055',
  lesson: 'lesson-jvm-017',
  heading: '2) Vì sao cần nhiều dump',
  type: 'predict',
  prompt: 'Vì sao phải lấy nhiều thread dump trong deadlock ngắt quãng?',
  code: 'thread dump 1: no deadlock\nthread dump 2: no deadlock\nthread dump 3: deadlock section',
  options: ['Để thấy chu kỳ xuất hiện rồi biến mất qua các lần chụp', 'Để phát hiện OOM', 'Để tìm CPU core', 'Để xem heap'],
  answer: 0,
  explain: 'Một dump không chứng minh không có deadlock. Chu kỳ ngắn có thể rơi ra khỏi thời điểm chụp. Ba dump liên tiếp giúp thấy pattern xuất hiện và biến mất.'
},
{
  id: 'step-jvm-056',
  lesson: 'lesson-jvm-018',
  heading: '2) Listener không unregister',
  type: 'predict',
  prompt: 'Listener không unregister gây leak vì sao?',
  code: 'eventBus.register(this);\n// không gọi eventBus.unregister(this)',
  options: ['Reference từ singleton eventBus giữ tới listener', 'GC xóa listener tự động', 'Leak chỉ khi app stop', 'Không leak nếu listener nhẹ'],
  answer: 3,
  explain: 'Event bus thường là singleton giữ danh sách listener. Không unregister thì reference giữ listener và toàn bộ object nó trỏ tới, GC không thu.'
},
{
  id: 'step-jvm-057',
  lesson: 'lesson-jvm-018',
  heading: '2) Listener không unregister',
  type: 'predict',
  prompt: 'Cách chắc chắn nhất để tránh leak listener?',
  code: 'eventBus.register(listener);\ntry { handle(); } finally { eventBus.unregister(listener); }',
  options: ['Không cần unregister', 'Unregister trong finally', 'Dùng static listener', 'Chờ GC'],
  answer: 2,
  explain: 'finally đảm bảo unregister kể cả khi exception. Không unregister để lại reference. Chờ GC không chắc và có thể rất lâu.'
},
{
  id: 'step-jvm-058',
  lesson: 'lesson-jvm-019',
  heading: '4) Lock tranh chấp nhiều nhất',
  type: 'predict',
  prompt: 'Nếu một lock xuất hiện nhiều nhất ở nhiều thread BLOCKED, điều này cho thấy gì?',
  code: 'synchronized (LOCK) { ... }',
  options: ['Không có tranh chấp', 'Lock đó là hot spot, cần phân tích và có thể chia/coarsen', 'Chắc chắn deadlock', 'Chắc chắn OOM'],
  answer: 3,
  explain: 'Nhiều thread BLOCKED cùng một lock là contention cao. Có thể chia vùng, dùng lock nhiều hơn hoặc giảm thời gian giữ. Chỉ cần nhiều BLOCKED không đủ suy ra deadlock.'
},
{
  id: 'step-jvm-059',
  lesson: 'lesson-jvm-019',
  heading: '4) Lock tranh chấp nhiều nhất',
  type: 'predict',
  prompt: 'Top contended lock thường được lấy từ đâu?',
  code: 'jstack pid | grep -E "waiting to lock|locked <"',
  options: ['Từ số liệu CPU mỗi core', 'Từ stack trace thread trong dump', 'Từ log SQL', 'Từ file cấu hình'],
  answer: 3,
  explain: 'Dump cho biết thread nào locked và đang chờ lock trên một object. Đếm số lần xuất hiện cho thấy lock tranh chấp. CPU/SQL/log không trực tiếp cho lock identity.'
},
{
  id: 'step-jvm-060',
  lesson: 'lesson-jvm-020',
  heading: '2) Đo để xác nhận',
  type: 'predict',
  prompt: 'Đo heap như thế nào để xác nhận static cache leak?',
  code: 'jcmd pid GC.class_histogram | grep CACHE',
  options: ['Đo thời gian chạy', 'Đo retained size của object CACHE qua nhiều lần full GC', 'Đo số request', 'Đo CPU'],
  answer: 2,
  explain: 'Leak được xác nhận khi retained size tăng qua nhiều full GC dù không có reference ngoài. CPU/time/request không chứng minh leak.'
},
{
  id: 'step-jvm-061',
  lesson: 'lesson-jvm-020',
  heading: '2) Đo để xác nhận',
  type: 'predict',
  prompt: 'Khi nào nên kết luận có leak cache?',
  code: 'size: 10000 -> 50000 -> 50000',
  options: ['Khi size tăng mà không có thêm dữ liệu vào cache', 'Khi heap CPU cao', 'Khi cache có TTL', 'Khi app restart'],
  answer: 3,
  explain: 'Leak khi kích thước tăng suốt dù không thêm entry. Nếu số entry ổn định thì có thể cache đầy bình thường. TTL/CPU/restart không đủ.'
},
{
  id: 'step-jvm-062',
  lesson: 'lesson-jvm-021',
  heading: 'Mỗi dump là một chụp, không phải phim',
  type: 'predict',
  prompt: 'Vì sao cần ≥2 dump để kết luận deadlock chắc chắn?',
  code: 'dump1: A waiting B, B waiting A',
  options: ['Để xác nhận trạng thái ổn định qua thời gian', 'Để thấy CPU', 'Để tìm heap', 'Để xem số thread'],
  answer: 3,
  explain: 'Một dump có thể bị chụp ở thời điểm ngẫu nhiên. Hai dump giống nhau gần như xác nhận thread thực sự treo. Với deadlock ngắt quãng cần nhiều hơn.'
},
{
  id: 'step-jvm-063',
  lesson: 'lesson-jvm-021',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Trong ví dụ 2% giao dịch treo, bước đầu tiên nên làm?',
  code: '2% transactions hang intermittently',
  options: ['Sửa ngay mọi transaction', 'Lấy 3 dump và so sánh lock state', 'Restart server', 'Tắt logging'],
  answer: 2,
  explain: 'Trước khi sửa phải thu thập bằng chứng. 3 dump so sánh lock state là bước đầu tiên hợp lý. Sửa mù, restart hoặc tắt logging không giải quyết.'
},
{
  id: 'step-jvm-064',
  lesson: 'lesson-jvm-022',
  heading: 'Đồng hồ thủ công ({{nowMs}}) để kiểm thử xác định',
  type: 'predict',
  prompt: 'Đồng hồ thủ công giúp gì khi test TTL cache?',
  code: 'clock = () -> 1000;',
  options: ['Tăng tốc thời gian thực', 'Kiểm soát thời điểm TTL trơn tru để test xác định', 'Xoá cache luôn', 'Bỏ TTL'],
  answer: 1,
  explain: 'Clock giả lập cho phép nhảy thời gian mà không chờ 5 phút, test TTL/không chờ TTL xác định. Không xoá cache hay bỏ TTL.'
},
{
  id: 'step-jvm-065',
  lesson: 'lesson-jvm-023',
  heading: '3) Phát hiện pinning trong thread dump',
  type: 'predict',
  prompt: 'Dump 5000 virtual thread, 4800 có - locked <0x...>. Bước phát hiện pinning hợp lý nhất?',
  options: [
    'Đếm số virtual thread có - locked/native và chia tổng số virtual thread; tỷ lệ >10% đáng chú ý',
    'Đếm số thread BLOCKED',
    'Mở heap dump và tìm retained size',
    'Tăng -Xmx'
  ],
  answer: 0,
  explain: `**Đáp án đúng: đếm tỷ lệ virtual thread có dấu pinning (- locked hoặc native call) và so với tổng số virtual thread.** Quy trình: lọc virtual thread (nid=0x0), tìm - locked <0x...> hoặc native method trong stack, đếm số đang pinning; tỷ lệ >10% thường là vấn đề. Muốn biết carrier nào chạy chúng, xem platform thread có stack chứa VirtualThread.run/Continuation.yield.

Vì sao phương án khác sai: BLOCKED không dùng cho virtual thread (nó không block trên monitor OS), nên đếm BLOCKED không phát hiện pinning; heap dump cho retained size/heap, không cho trạng thái pinning; tăng -Xmx không sửa contention carrier.`
},
{
  id: 'step-jvm-066',
  lesson: 'lesson-jvm-023',
  heading: '5) So sánh: khi nào dùng virtual thread, khi nào dùng platform thread',
  type: 'blank',
  prompt: 'Công việc CPU-bound nặng, không I/O blocking. Điền từ chỉ loại thread phù hợp (không phải virtual thread).',
  code: '// CPU-bound: cần ___ thread, không dùng virtual thread',
  blanks: [['platform', 'Java platform', 'operating-system']],
  explain: `**Đáp án: platform thread (thread của OS).** Công việc CPU-bound phải chạy trên thread thật của hệ điều hành; số luồng nên theo số core. Virtual thread không thêm tính toán song song hơn core, và nếu code vừa CPU-bound vừa có synchronized/native thì còn nguy cơ pinning, nên không giúp gì.

Vì sao đáp án khác sai: 'virtual thread' sai vì virtual thread được thiết kế cho việc chờ I/O, không phải giải quyết CPU-bound; 'running' không phải loại thread; 'green' là khái niệm của coroutine/runtime khác, không phải thread của JVM.`
},
{
  id: 'step-jvm-067',
  lesson: 'lesson-jvm-023',
  heading: '6) Ví dụ đời thực',
  type: 'predict',
  prompt: '200k rps, deploy thư viện cũ dùng synchronized: dump 5000 virtual thread, 4800 đang - locked trên PaymentGateway.lock, carrier pool = số core bị chèn ép. Nguyên nhân chính?',
  options: [
    'Pinning: virtual thread vào synchronized bị ghim carrier, carrier pool chật nên throughput giảm',
    'GC full do heap đầy',
    'Deadlock giữa hai virtual thread',
    'Mất kết nối đến database'
  ],
  answer: 3,
  explain: `**Đáp án đúng: pinning do synchronized.** Dòng - locked <0x...> trong stack virtual thread là dấu hiệu virtual thread vào monitor và bị ghim vào carrier thread; carrier pool (mặc định bằng số core) không thể chạy virtual thread khác, nên 4800/5000 thread pinning làm throughput tụt và p99 nhảy. Đây là contention, không phải deadlock (không có chu kỳ giữ-chờ) và không phải GC/network.

Vì sao phương án khác sai: GC full không giải thích việc 4800 thread có - locked; deadlock cần chu kỳ thread giữ-chờ khoá, còn đây là mọi thread cùng chiếm carrier; mất kết nối DB sẽ hiện stack socket/JDBC, không phải - locked trên PaymentGateway.lock.`
},
{
  id: 'step-jvm-068',
  lesson: 'lesson-jvm-024',
  heading: '4) Kết hợp TTL + maxWeight + LRU — thứ tự ưu tiên dọn',
  type: 'order',
  prompt: 'Sắp xếp thứ tự dọn entry khi cache áp lực hoặc cần chèn entry mới.',
  lines: [
    'Entry hết hạn TTL: dọn trước, miễn phí và dữ liệu đã cũ',
    'Entry LRU theo weight: đuổi entry ít dùng gần nhất, ưu tiên entry lớn nếu cần giải phóng nhanh',
    'Entry fresh nhưng weight lớn: chỉ dọn khi thực sự cần chỗ'
  ],
  explain: `**Thứ tự đúng:** (1) entry hết hạn TTL vì dọn là tự động, dữ liệu đã cũ và không làm mất hit rate của dữ liệu còn fresh; (2) entry LRU theo weight vì đây là chi phí thấp và giữ được entry hot; khi muốn giải phóng nhanh thì ưu tiên entry lớn nhưng vẫn là LRU theo weight; (3) entry fresh nhưng weight lớn chỉ dọn khi thực sự cần chỗ, vì đuổi chúng làm mất dữ liệu còn dùng được.

Vì sao thứ tự khác sai: dọn entry fresh lớn trước hết là đánh đổi tệ (mất hit rate chỉ để nhường chỗ cho entry nhỏ); dọn TTL sau LRU là không tối ưu (TTL hết hạn vẫn là rác); bỏ bước LRU thì không có cơ chế giữ entry hot khi vượt maxWeight.`
},
{
  id: 'step-jvm-069',
  lesson: 'lesson-jvm-024',
  heading: '6) Đo retained size thực tế của cache',
  type: 'tapline',
  prompt: 'Code dùng để đo cache; dòng nào đo heap của toàn process chứ không phải retained size của cache (1-based)?',
  code: 'long retained = GraphLayout.parseInstance(cache).totalSize();\nlong heapUsed = Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory();\nlong entries = cache.size();',
  bad: [2],
  explain: `**Dòng 2 là heap của toàn process, không phải retained size của cache.** totalMemory() - freeMemory() là heap đang dùng của JVM, gồm mọi object; nó không tách riêng cache và thay đổi theo mọi hoạt động. Dòng 1 dùng JOL GraphLayout.parseInstance(cache).totalSize() ước tính kích thước object cache (shallow + referenced, chưa tính shared); dòng 3 là số entry, hữu ích nhưng là count không phải byte.

Vì sao dòng 1/3 không phải lỗi: dòng 1 đúng cho retained size ước tính (chính xác hơn bằng heap dump/MAT); dòng 3 chỉ số entry, cần đọc cùng byte để thấy entry lớn.`
},
{
  id: 'step-jvm-070',
  lesson: 'lesson-jvm-024',
  heading: '7) Ví dụ đời thực',
  type: 'predict',
  prompt: 'Pricing cache: RequestContext mutable giữ HttpServletRequest; sau 1 tuần heap 6GB, full GC 30s, MAT thấy ConcurrentHashMap$Node retained 4.2GB. Sau khi đổi key thành record PricingKey và Caffeine maximumWeight 200MB + weigher + expireAfterWrite 5m, kết quả?',
  options: [
    'Heap 400MB, full GC biến mất, p99 15ms',
    'Heap 6GB nhưng full GC nhanh hơn',
    'Heap 400MB nhưng p99 tăng vì TTL 5m',
    'Vẫn 4.2GB vì maxSize không theo weight'
  ],
  answer: 0,
  explain: `**Đáp án đúng: heap 400MB, full GC biến mất, p99 15ms.** Sửa cả hai lỗi: key immutable chỉ chứa identifier (record PricingKey) nên không còn entry kẹt bucket và không giữ HttpServletRequest; Caffeine maximumWeight 200MB + weigher giới hạn theo byte và evict theo W-TinyLFU, TTL 5m chặn dữ liệu cũ. Kết quả trong bài: heap 400MB, full GC biến mất, p99 15ms.

Vì sao phương án khác sai: heap 6GB vẫn là nguyên nhân chưa sửa; p99 tăng vì TTL 5m không phải hệ quả (TTL làm data mới hơn, không làm chậm); 4.2GB không thể còn nếu key và weight đã sửa vì entry không còn giữ object graph lớn.`
},
{
  id: 'step-jvm-071',
  lesson: 'lesson-jvm-025',
  heading: '1) Giải phẫu một entry trong dump',
  type: 'predict',
  prompt: 'ReentrantLock do thread X giữ; dump thấy X có Locked ownable synchronizers: - <0xB> (ReentrantLock$NonfairSync). Dòng nào cho biết X giữ khoá?',
  options: [
    '- locked <0xB> (a java.lang.Object)',
    '- waiting to lock <0xB>',
    'Locked ownable synchronizers: - <0xB> (ReentrantLock$NonfairSync)',
    'Thread.State: NEW'
  ],
  answer: 2,
  explain: `**Đáp án đúng: mục Locked ownable synchronizers.** ReentrantLock/Semaphore/Condition là ownable synchronizer, không phải monitor, nên không xuất hiện ở - locked hay - waiting to lock; holder của ReentrantLock được liệt kê ở Locked ownable synchronizers. - locked chỉ là monitor của synchronized; - waiting to lock là thread đang chờ khoá; NEW là trạng thái thread vừa tạo, chưa chạy.`
},
{
  id: 'step-jvm-072',
  lesson: 'lesson-jvm-025',
  heading: '4) Bốn trạng thái hay gặp và bẫy RUNNABLE',
  type: 'predict',
  prompt: 'Thread hiển thị RUNNABLE nhưng stack ở java.net.SocketInputStream.socketRead0, CPU pod chỉ 30%. Hiểu đúng nhất?',
  options: [
    'Thread đang blocked trên monitor',
    'RUNNABLE cũng nghĩa là đang chặn ở tầng OS; đây là chờ downstream, không phải CPU-bound',
    'Thread đã chết, chỉ còn zombie',
    'Thread đang đốt CPU nhưng chỉ chiếm 30%'
  ],
  answer: 1,
  explain: `**Đáp án đúng: RUNNABLE bao gồm cả việc đang chặn ở tầng OS; đây là chờ downstream.** RUNNABLE nghĩa là thread chạy hoặc sẵn sàng chạy; nó có thể đang block trong native read (socketRead0, JDBC) khi OS chưa cho CPU. CPU thấp + socketRead0 là chờ database/API khác, không phải CPU-bound và không phải deadlock (trừ khi thread đó giữ khoá xuyên I/O).

Vì sao phương án khác sai: BLOCKED là chờ monitor, không phải socketRead0; zombie/TERMINATED không còn chạy; đốt CPU 30% mâu thuẫn với stack đang chờ I/O.`
},
{
  id: 'step-jvm-073',
  lesson: 'lesson-jvm-026',
  heading: '5) Ví dụ đời thực',
  type: 'predict',
  prompt: 'Auth service: static ConcurrentHashMap tokenId+timestamp, 2.4M entry, retained 1.8GB, full GC mỗi 3 phút mỗi lần 18s, pod OOMKilled. Sau khi Caffeine maximumWeight 200MB, expireAfterWrite 15 phút, recordStats(), kết quả đo được?',
  options: [
    'Heap tăng tiếp, full GC mỗi 3 phút',
    'Heap ổn định 700MB, full GC biến mất, p99 420ms → 85ms, hit rate 90%',
    'Heap ổn định nhưng p99 tăng vì TTL 15 phút',
    'Live set tăng tiếp vì Caffeine không evict'
  ],
  answer: 1,
  explain: `**Đáp án đúng: heap ổn định 700MB, full GC biến mất, p99 420ms → 85ms, hit rate 90%.** Caffeine maximumWeight 200MB giới hạn tổng byte, expireAfterWrite 15 phút tự dọn entry cũ, recordStats() cho metric; live set đi ngang nên full GC hết. Đây là kết quả đo trong bài, không phải suy đoán.

Vì sao phương án khác sai: heap tăng tiếp và full GC mỗi 3 phút là triệu chứng của map không giới hạn chưa sửa; p99 tăng vì TTL 15 phút là sai (TTL làm data tươi, không làm chậm); live set tăng tiếp mâu thuẫn với eviction LRU/weight của Caffeine.`
},
{
  id: 'step-jvm-074',
  lesson: 'lesson-jvm-026',
  heading: 'Liên hệ phỏng vấn',
  type: 'predict',
  prompt: 'Bạn bị hỏi "cache của bạn nổ heap, 5 phút đầu làm gì?". Trả lời tốt nhất?',
  options: [
    'Tăng -Xmx và restart pod',
    'Lấy live set sau full GC, heap dump/MAT dominator tree theo retained size và path to GC roots tìm trường static',
    'Tắt GC cho nhanh',
    'Xoá toàn bộ cache và chờ'
  ],
  answer: 1,
  explain: `**Đáp án đúng: đo live set sau full GC và dùng heap dump/MAT theo retained size + path to GC roots.** Đường đi từ GC root tới trường static giữ map cho thấy chính xác thứ phải sửa (thêm bound/TTL/LRU, hoặc loại reference); restart chỉ che tạm, -Xmx làm full GC đắt hơn và giấu lỗi.

Vì sao phương án khác sai: tăng -Xmx trì hoãn OOM nhưng không sửa leak; tắt GC là vô lý và làm process chết nhanh; xoá cache có thể xóa dữ liệu cần mà không tìm được root, và leak có thể từ root khác.`
},
{
  id: 'step-jvm-075',
  lesson: 'lesson-jvm-026',
  heading: '2) Đo kích thước cache trước khi sửa',
  type: 'blank',
  prompt: 'Mỗi đợt request thêm 1000 entry, mỗi entry ước tính 400 byte. Sau 5 đợt, điền tổng entry và tổng byte ước tính.',
  code: '// Mỗi đợt thêm 1000 entry, mỗi entry ước tính 400 byte.\n// Sau 5 đợt: tổng entry = ___, tổng byte ước tính = ___',
  blanks: [['5000'], ['2000000', '2000000L']],
  explain: `**Đáp án: 5000 entry và 2000000 byte (≈ 1,9 MiB).** 5 đợt × 1000 entry = 5000; 5000 × 400 byte = 2.000.000 byte. Đây là đường tăng tuyến tính, đúng biểu hiện live set rò rỉ khi cache không giới hạn.

Vì sao đáp án khác sai: 1000/2000 là sau 1/2 đợt, không phải 5; 2.000.000 là byte, không phải KB/MB; nếu chia 1024 thì ≈ 1,95 MiB nhưng đề hỏi byte ước tính.`
},
{
  id: 'step-jvm-076',
  lesson: 'lesson-jvm-027',
  heading: 'Đọc trạng thái thread trong dump',
  type: 'predict',
  prompt: 'Thread hiển thị RUNNABLE. Điều gì đúng?',
  options: [
    'Có thể đang chạy hoặc đang sẵn sàng chạy; chưa chắc đang ăn CPU ngay',
    'Luôn đang ăn CPU 100%',
    'Luôn đang chờ khoá',
    'Luôn đã chết'
  ],
  answer: 0,
  explain: `**Đáp án đúng: RUNNABLE là running hoặc runnable/sẵn sàng, chưa chắc đang chiếm CPU tại khoảnh khắc.** Thread có thể đang block trong native read (socketRead0) và vẫn là RUNNABLE; việc đang ăn CPU thật được suy ra từ RUNNABLE lặp lại ở cùng frame qua nhiều dump.

Vì sao phương án khác sai: 100% CPU không phải định nghĩa RUNNABLE; BLOCKED là chờ monitor; TERMINATED/dead là thread đã kết thúc.`
},
{
  id: 'step-jvm-077',
  lesson: 'lesson-jvm-027',
  heading: 'Ba thủ phạm đốt CPU hay gặp',
  type: 'predict',
  prompt: 'Thread RUNNABLE CPU cao, heap ổn định, không regex lặp lại. Khả năng nào nhất?',
  options: [
    'Thuật toán O(n^2) hoặc boxing trên tập lớn',
    'Deadlock giữa hai thread',
    'GC full do heap đầy',
    'Thread đang chờ I/O'
  ],
  answer: 0,
  explain: `**Đáp án đúng: thuật toán O(n^2) hoặc boxing trên tập lớn.** Ba thủ phạm đốt CPU thường gặp là vòng lặp vô hạn/điều kiện dừng sai, ReDoS (regex backtracking) và thuật toán O(n^2)/boxing. Khi không regex lặp và heap ổn định, vòng lặp lồng nhau hoặc tự wrap boxed (Integer/Long) trong chu kỳ lớn là nghi ngờ đầu tiên; thread vẫn RUNNABLE và frame lặp ở cùng chỗ.

Vì sao phương án khác sai: deadlock cần chu kỳ giữ-chờ khoá và CPU thấp, không phải RUNNABLE 100%; GC full do heap đầy thì heap tăng/live set tăng và thường có full GC, không chỉ CPU cao; chờ I/O là BLOCKED/WAITING/TIMED_WAITING và CPU thấp.`
},
{
  id: 'step-jvm-078',
  lesson: 'lesson-jvm-027',
  heading: 'Liên hệ phỏng vấn',
  type: 'order',
  prompt: 'Sắp xếp thứ tự trả lời phỏng vấn khi hỏi "hệ thống chậm, CPU cao, bạn chẩn đoán thế nào?".',
  lines: [
    'Phân biệt treo: CPU thấp, nhiều WAITING/BLOCKED và có Found one Java-level deadlock',
    'Phân biệt đốt CPU: CPU cao, một thread RUNNABLE lặp lại ở cùng frame qua nhiều dump',
    'Khớp TID của top -H với nid hex để xác nhận thread thật sự ăn CPU',
    'Sửa tận gốc tại frame nóng: vòng lặp, regex an toàn hoặc thuật toán tuyến tính'
  ],
  explain: `**Thứ tự đúng:** (1) nêu hai hướng treo vs đốt CPU và dấu hiệu của mỗi hướng để interviewer thấy bạn phân biệt được; (2) chỉ ra đốt CPU khi CPU cao và một thread RUNNABLE lặp frame qua nhiều dump; (3) khớp TID hệ điều hành với nid hex để xác nhận thread đó thật sự ăn CPU; (4) đề xuất sửa tận gốc tại frame nóng thay vì tăng CPU/restart.

Vì sao thứ tự khác sai: sửa trước khi chẩn đoán là đoán mò; nhảy thẳng top -H mà chưa biết hướng treo/đốt CPU thì khó giải thích; bỏ bước khớp nid thì kết luận thread còn mơ hồ.`
},
{
  id: 'step-jvm-079',
  lesson: 'lesson-jvm-028',
  heading: 'Đo kích thước: nhìn số entry theo số miss',
  type: 'predict',
  prompt: 'Theo dõi cache theo thời gian. Kết quả nào là negative leak?',
  options: [
    'Số entry giảm khi số miss tăng',
    'Số entry và số miss đều 0',
    'Số entry tăng song song với số miss và không bao giờ giảm',
    'Số entry tăng theo số hit'
  ],
  answer: 2,
  explain: `**Đáp án đúng: số entry tăng song song với số miss và không bao giờ giảm.** Negative leak xảy ra khi mỗi miss là một key mới (bot, ID sai) và cache không giới hạn/static là GC root, nên entry null tích lũy; số hit không quyết định kích thước. Bounded cache sẽ đi ngang ở maxSize, không tăng mãi.

Vì sao phương án khác sai: entry giảm khi miss tăng là hệ quả eviction hợp lý; cả 0 không có cache hoạt động; tăng theo hit là positive entry, không phải negative leak.`
},
{
  id: 'step-jvm-080',
  lesson: 'lesson-jvm-028',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Shop dùng ConcurrentHashMap cache-aside, put cả khi db.load trả null. Bot crawl: heap 4GB đầy sau 6h, class_histogram ConcurrentHashMap$Node tăng 0.5M→8M, value chủ yếu null, live set tăng đều. Kết luận?',
  options: [
    'Cache positive bình thường, chỉ cần tăng maxSize',
    'Deadlock vì bot giữ lock',
    'CPU bound do bot tính toán',
    'Negative caching: mỗi miss là key mới, null vẫn được giữ vì static map là GC root → rò bộ nhớ'
  ],
  answer: 3,
  explain: `**Đáp án đúng: negative caching gây rò bộ nhớ.** Bot tạo nhiều key không tồn tại; mỗi miss là một entry mới, và vì map là field sống (GC root), value null vẫn được giữ; class_histogram Node tăng 0.5M→8M và live set tăng đều là dấu hiệu leak, không phải cache positive hợp lệ.

Vì sao phương án khác sai: tăng maxSize chỉ trì hoãn OOM và vẫn giữ entry rác; deadlock không giải thích Node tăng và live set đều; CPU bound không phải triệu chứng của bot crawl với null.`
},
{
  id: 'step-jvm-081',
  lesson: 'lesson-jvm-028',
  heading: 'Positive vs negative entry',
  type: 'blank',
  prompt: 'Dùng sentinel thay vì null để cache negative. Điền giá trị ghi vào cache.',
  code: 'static final Optional<Product> NOT_FOUND = Optional.empty();\n\nvoid putNegative(String id) {\n    cache.put(id, ___);\n}',
  blanks: [['NOT_FOUND', 'Optional.empty()']],
  explain: `**Đáp án: NOT_FOUND hoặc Optional.empty().** Negative entry nên là sentinel rõ ràng (Optional.empty() hoặc hằng số NOT_FOUND), không phải null: null vừa mơ hồ với "chưa cache" vừa có thể gây NPE khi gọi method. Vì cần phân biệt "chưa cache" (miss) với "đã cache nhưng không có" (negative), sentinel giúp trả về đúng nghĩa mà không phải query lại.

Vì sao đáp án khác sai: dùng null lại là negative caching kiểu cũ, dễ nhầm với miss và có thể NPE; để trống value không phải sentinel; bỏ cache thì không còn negative cache. Sentinel chỉ giải quyết cách biểu diễn; vẫn cần bound + TTL ở bước sửa tiếp theo.`
}

);
