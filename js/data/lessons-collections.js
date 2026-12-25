/* Bài học track "collections". Schema & markup: AGENTS.md mục 12. lesson-collections-001 là bài MẪU (integrator viết). */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-collections-001',
  track: 'collections',
  order: 1,
  title: 'HashMap từ bên trong: hash, bucket, resize và hợp đồng equals/hashCode',
  level: 'mid',
  minutes: 25,
  goals: [
    'Giải thích được một lệnh {{put}} đi qua những bước nào và vì sao trung bình là O(1)',
    'Biết khi nào bucket chuyển thành cây đỏ-đen và vì sao resize tốn kém',
    'Viết đúng {{equals}}/{{hashCode}} cho một key và tránh lỗi key bị "mất" trong map',
  ],
  body: `### HashMap là một mảng các bucket
Bên trong {{HashMap}} là một mảng {{table}}, mỗi phần tử là một **bucket**. Khi gọi {{put(key, value)}}:

1. Tính {{key.hashCode()}} rồi **trộn bit**: {{h ^ (h >>> 16)}}. Lý do: chỉ số bucket chỉ dùng vài bit thấp, nên trộn 16 bit cao xuống giúp các key khác nhau ở bit cao không dồn vào cùng bucket.
2. Chỉ số bucket = {{(n - 1) & hash}} với {{n}} là kích thước mảng. Vì {{n}} luôn là **lũy thừa của 2**, phép AND này tương đương phép chia lấy dư nhưng nhanh hơn.
3. Nếu bucket trống: tạo node mới. Nếu đã có node: duyệt các node, node nào có {{hash}} bằng nhau **và** {{equals}} trả về true thì ghi đè value; không có thì thêm node mới vào cuối.

~~~flow
title: Đường đi của put(key, value)
dir: TB
put[put key, value] -> h[hash = h ^ h >>> 16]
h -> idx[i = (n - 1) & hash]
idx -> empty{Bucket i trống?}
empty -> newn[Tạo node mới]: có
empty -> walk[Duyệt node trong bucket]: không
walk -> same{Cùng hash và equals?}
same -> over[Ghi đè value cũ]: có
same -> tail[Thêm node vào cuối]: không
newn -> grow{size > threshold?}
tail -> grow
grow -> resize[resize: gấp đôi table]: có
~~~

~~~java
Map<String, Integer> m = new HashMap<>();   // table chưa được tạo: lazy, lần put đầu mới cấp phát 16 bucket
m.put("VCB", 1);   // hash("VCB") → bucket i
m.put("TCB", 2);   // khác bucket → O(1)
m.get("VCB");      // tính lại hash → đúng bucket → so equals → 1
~~~

**Vì sao trung bình O(1)?** Nếu hash phân tán đều, mỗi bucket chỉ có 0–1 node, nên {{get}} chỉ là tính hash cộng một lần so sánh. Trường hợp xấu nhất là mọi key cùng một bucket.

### Va chạm: danh sách liên kết rồi tới cây
Từ Java 8, một bucket bắt đầu là **danh sách liên kết**. Khi một bucket có **từ 8 node** (TREEIFY_THRESHOLD) **và** mảng đã có **ít nhất 64 bucket** (MIN_TREEIFY_CAPACITY), bucket đó chuyển thành **cây đỏ-đen**, nên tra cứu trong bucket giảm từ O(n) xuống O(log n). Nếu mảng còn nhỏ hơn 64, HashMap **resize** thay vì tạo cây, vì nhiều khả năng va chạm chỉ do mảng quá chật. Khi cây còn ≤ 6 node (sau resize), nó trở lại thành danh sách.

~~~flow
title: Một bucket đổi cấu trúc theo số node
dir: TB
col[Va chạm: nhiều key chung bucket] -> list[Danh sách liên kết, O(n)]
list -> many{Bucket có từ 8 node?}
many -> cap{Table có ít nhất 64 bucket?}: có
many --> list: chưa, giữ danh sách
cap -> tree[Cây đỏ-đen, O(log n)]: có
cap -> rs[Resize table thay vì treeify]: không
tree --> small[Còn ≤ 6 node sau resize: về list]
~~~

Cây cần so sánh được các key: nếu key implement {{Comparable}} thì dùng {{compareTo}}, nếu không HashMap dùng thứ tự phụ (tên class, {{identityHashCode}}). Đây là lý do một hệ thống bị tấn công **HashDoS** (gửi hàng nghìn key cùng hash) vẫn chịu được O(log n) thay vì sập vì O(n²).

### Resize: vì sao đắt và cách tránh
Khi số phần tử vượt **threshold = capacity × loadFactor** (mặc định 16 × 0.75 = 12), mảng được **gấp đôi** và mọi node được chia lại. Java 8 không tính lại hash: nó xem bit {{hash & oldCap}}: bằng 0 thì node ở nguyên chỉ số cũ, bằng 1 thì chuyển sang chỉ số cũ + oldCap. Dù vậy resize vẫn là O(n) và cấp phát mảng mới.

| Tình huống | Nên làm |
|---|---|
| Biết trước khoảng 10.000 phần tử | {{new HashMap<>(14_000)}} (≈ n / 0.75), hoặc {{HashMap.newHashMap(10_000)}} từ Java 19 |
| Map chỉ đọc sau khi tạo | {{Map.copyOf(...)}}: bất biến, gọn bộ nhớ hơn |
| Nhiều thread cùng ghi | {{ConcurrentHashMap}}, **không** dùng HashMap |

> HashMap không thread-safe. Ở Java 7, hai thread cùng resize có thể tạo vòng lặp trong danh sách khiến {{get}} chạy mãi (CPU 100%). Java 8 đã sửa vòng lặp đó nhưng vẫn có thể **mất dữ liệu** khi ghi đồng thời.

### Hợp đồng equals/hashCode
HashMap tìm bucket bằng {{hashCode}} rồi mới so {{equals}}, nên hai quy tắc bắt buộc:
- Nếu {{a.equals(b)}} thì {{a.hashCode() == b.hashCode()}}. Vi phạm thì hai key "bằng nhau" rơi vào hai bucket khác nhau và {{get}} trả về null.
- {{hashCode}} phải **ổn định** trong lúc object nằm trong map. Nếu key là object mutable và bạn đổi field tham gia tính hash **sau khi put**, entry vẫn nằm ở bucket cũ: {{get}} không tìm thấy nữa, nhưng entry vẫn chiếm bộ nhớ. Đây là một kiểu memory leak hay gặp.

~~~java
final class AccountKey {                   // final + field final: key bất biến
    private final String bankCode, accountNo;
    AccountKey(String bankCode, String accountNo) { this.bankCode = bankCode; this.accountNo = accountNo; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof AccountKey k)) return false;      // pattern matching (Java 16+)
        return bankCode.equals(k.bankCode) && accountNo.equals(k.accountNo);
    }
    @Override public int hashCode() { return Objects.hash(bankCode, accountNo); }  // dùng ĐÚNG các field của equals
}
~~~

Từ Java 16, {{record AccountKey(String bankCode, String accountNo)}} tự sinh {{equals}}/{{hashCode}}/{{toString}} đúng hợp đồng, nên đây là cách nên dùng cho key.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: vì sao capacity là lũy thừa của 2, khi nào treeify, vì sao {{ConcurrentHashMap}} không cho key null (không phân biệt được "không có" với "giá trị null" khi đọc đồng thời), và tình huống key mutable bị mất. Làm xong 2 bài tập dưới đây là bạn trả lời được cả bốn câu.`,
  exercises: [
    {
      title: 'Viết equals/hashCode cho key tài khoản',
      prompt: `Class {{AccountKey}} dùng làm key trong {{Map<AccountKey, Long>}} lưu số dư theo (mã ngân hàng, số tài khoản). Hiện nó chưa override {{equals}}/{{hashCode}}, nên hai object cùng giá trị bị coi là hai key khác nhau.

Hãy override **equals** và **hashCode** theo đúng hợp đồng: bằng nhau khi cùng {{bankCode}} và {{accountNo}}; {{equals(null)}} và so với kiểu khác trả về false. Giả sử hai field không bao giờ null.`,
      starter: `final class AccountKey {
    private final String bankCode;
    private final String accountNo;

    AccountKey(String bankCode, String accountNo) {
        this.bankCode = bankCode;
        this.accountNo = accountNo;
    }

    String bankCode() { return bankCode; }
    String accountNo() { return accountNo; }

    // TODO: override equals và hashCode
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        AccountKey a = new AccountKey("VCB", "0011001234567");
        AccountKey b = new AccountKey("VCB", "0011001234567");
        AccountKey c = new AccountKey("TCB", "0011001234567");
        check("equal values are equal", a.equals(b) && b.equals(a), "a.equals(b) phải true theo cả hai chiều");
        check("equal objects have equal hashCode", a.hashCode() == b.hashCode(), "hashCode khác nhau: " + a.hashCode() + " vs " + b.hashCode());
        check("different bank is not equal", !a.equals(c), "khác bankCode mà vẫn equals");
        check("equals(null) is false", !a.equals(null), "equals(null) phải false");
        check("equals other type is false", !a.equals("VCB0011001234567"), "so với String phải false");
        Map<AccountKey, Long> balances = new HashMap<>();
        balances.put(a, 5_000_000L);
        check("lookup with an equal key", Long.valueOf(5_000_000L).equals(balances.get(b)), "get(b) trả về " + balances.get(b));
        Set<AccountKey> set = new HashSet<>(List.of(a, b, c));
        check("HashSet removes duplicates", set.size() == 2, "size = " + set.size() + ", mong đợi 2");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `final class AccountKey {
    private final String bankCode;
    private final String accountNo;

    AccountKey(String bankCode, String accountNo) {
        this.bankCode = bankCode;
        this.accountNo = accountNo;
    }

    String bankCode() { return bankCode; }
    String accountNo() { return accountNo; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof AccountKey)) return false;
        AccountKey k = (AccountKey) o;
        return bankCode.equals(k.bankCode) && accountNo.equals(k.accountNo);
    }

    @Override public int hashCode() {
        return Objects.hash(bankCode, accountNo);
    }
}`,
      hints: [
        'equals: kiểm tra cùng tham chiếu, rồi kiểm tra kiểu bằng instanceof (instanceof với null luôn false), rồi so từng field.',
        'hashCode phải dùng đúng các field tham gia equals: {{Objects.hash(bankCode, accountNo)}}.',
      ],
      explain: `Lỗi hay gặp: chỉ override {{equals}} mà quên {{hashCode}}. Khi đó {{a.equals(b)}} là true nhưng hai object vẫn có {{hashCode}} mặc định (theo identity) khác nhau, nên {{get(b)}} tìm ở bucket khác và trả về null, còn HashSet giữ cả hai bản.

Dùng {{instanceof}} thay vì {{getClass() != o.getClass()}} là được ở đây vì class là {{final}} (không có subclass phá tính đối xứng). Trong code thật, {{record AccountKey(String bankCode, String accountNo)}} cho kết quả tương đương mà không phải viết tay.`,
    },
    {
      title: 'LRU cache 2 dòng với LinkedHashMap',
      prompt: `Viết {{LruCache<K, V>}} có sức chứa cố định: {{get}} trả về value (null nếu không có) và đánh dấu key là **vừa dùng**; {{put}} thêm/ghi đè và khi vượt sức chứa thì **loại key lâu nhất không dùng**; {{size}} trả về số phần tử.

Gợi ý mục tiêu: dùng {{LinkedHashMap}} ở chế độ **access-order** thay vì tự viết danh sách liên kết.`,
      starter: `class LruCache<K, V> {
    private final int capacity;

    LruCache(int capacity) {
        this.capacity = capacity;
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
        check("evicts least recently used", () -> {
            LruCache<String, Integer> c = new LruCache<>(2);
            c.put("a", 1); c.put("b", 2);
            c.get("a");          // a vừa dùng → b là lâu nhất
            c.put("c", 3);       // vượt sức chứa → loại b
            eq(null, c.get("b")); eq(1, c.get("a")); eq(3, c.get("c")); eq(2, c.size());
        });
        check("updating a key does not evict", () -> {
            LruCache<String, Integer> c = new LruCache<>(2);
            c.put("a", 1); c.put("b", 2); c.put("a", 10);
            eq(2, c.size()); eq(10, c.get("a")); eq(2, c.get("b"));
        });
        check("put refreshes recency", () -> {
            LruCache<String, Integer> c = new LruCache<>(2);
            c.put("a", 1); c.put("b", 2); c.put("a", 11);   // a mới được ghi → b lâu nhất
            c.put("c", 3);
            eq(null, c.get("b")); eq(11, c.get("a"));
        });
        check("capacity 1", () -> {
            LruCache<Integer, String> c = new LruCache<>(1);
            c.put(1, "x"); c.put(2, "y");
            eq(null, c.get(1)); eq("y", c.get(2)); eq(1, c.size());
        });
        check("missing key returns null", () -> eq(null, new LruCache<String, String>(3).get("none")));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class LruCache<K, V> {
    private final Map<K, V> map;

    LruCache(int capacity) {
        // accessOrder = true: mỗi get/put đưa entry về cuối danh sách
        this.map = new LinkedHashMap<K, V>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                return size() > capacity;   // gọi sau mỗi put: vượt sức chứa thì bỏ entry đầu (lâu nhất)
            }
        };
    }

    V get(K key) { return map.get(key); }

    void put(K key, V value) { map.put(key, value); }

    int size() { return map.size(); }
}`,
      hints: [
        'Constructor {{LinkedHashMap(initialCapacity, loadFactor, accessOrder)}}: truyền {{true}} để thứ tự lặp là thứ tự truy cập.',
        'Override {{removeEldestEntry}} trong một subclass ẩn danh: trả về {{size() > capacity}}.',
      ],
      explain: `{{LinkedHashMap}} giữ thêm một danh sách liên kết đôi qua mọi entry. Với {{accessOrder = true}}, mỗi {{get}}/{{put}} chuyển entry về cuối, nên entry đầu danh sách luôn là entry lâu nhất không dùng. {{put}} gọi {{removeEldestEntry}} sau khi thêm; trả về true thì entry đầu bị xoá. Mọi thao tác vẫn O(1).

Không thread-safe: dùng trong nhiều thread thì bọc {{Collections.synchronizedMap}} (chậm khi tranh chấp) hoặc dùng thư viện như Caffeine (thuật toán W-TinyLFU, hit rate tốt hơn LRU thuần). Chú ý: với access-order, ngay cả {{get}} cũng **thay đổi cấu trúc** map, nên lặp qua map trong lúc gọi {{get}} sẽ gây {{ConcurrentModificationException}}.`,
    },
  ],
  check: [
    {
      q: 'HashMap mặc định (capacity 16, loadFactor 0.75): mảng bucket được mở rộng từ 16 lên 32 khi nào?',
      options: ['Khi thêm phần tử thứ 13', 'Khi thêm phần tử thứ 16', 'Khi một bucket có 8 node', 'Khi thêm phần tử thứ 17'],
      answer: 0,
      explain: `Threshold = 16 × 0.75 = 12; khi size vượt 12 (tức phần tử thứ 13) thì mảng gấp đôi lên 32. (Lần put đầu tiên cũng gọi resize(), nhưng chỉ để cấp phát mảng 16 bucket do HashMap khởi tạo lười.) Bucket có 8 node chỉ dẫn tới treeify (nếu capacity ≥ 64) hoặc resize sớm, không phải điều kiện resize thông thường. 16 và 17 là nhầm với capacity.`,
    },
    {
      q: 'Key là object mutable; sau khi {{put}}, bạn đổi một field tham gia {{hashCode}}. Điều gì xảy ra?',
      options: ['HashMap tự di chuyển entry sang bucket mới', '{{get}} với key đó thường trả về null, còn entry vẫn chiếm bộ nhớ', 'Ném {{ConcurrentModificationException}}', 'Không ảnh hưởng gì vì HashMap so sánh bằng equals'],
      answer: 1,
      explain: `HashMap không biết key đã đổi: entry vẫn ở bucket tính theo hash cũ, còn {{get}} tính hash mới và tìm ở bucket khác. HashMap không tự di chuyển entry; CME chỉ xảy ra khi sửa cấu trúc lúc đang lặp; và equals chỉ được gọi **sau khi** đã chọn bucket theo hash.`,
    },
    {
      q: 'Bucket chuyển thành cây đỏ-đen khi nào (Java 8+)?',
      options: ['Ngay khi có va chạm', 'Khi bucket có từ 8 node và table có ít nhất 64 bucket', 'Khi size vượt threshold', 'Khi key implement Comparable'],
      answer: 1,
      explain: `Cần cả hai điều kiện: TREEIFY_THRESHOLD = 8 node trong bucket và MIN_TREEIFY_CAPACITY = 64; nếu table nhỏ hơn thì HashMap resize thay vì treeify. Va chạm đơn lẻ chỉ tạo danh sách; vượt threshold gây resize; Comparable chỉ giúp sắp xếp node trong cây chứ không quyết định treeify.`,
    },
  ],
  related: ['collections-001', 'collections-005', 'core-001'],
  tags: ['HashMap', 'equals', 'hashCode', 'LRU'],
},
{
  id: 'lesson-collections-002',
  track: 'collections',
  order: 2,
  title: 'ArrayList từ bên trong: mảng động, grow 1.5 lần và cái giá của remove giữa danh sách',
  level: 'mid',
  minutes: 25,
  goals: [
    'Mô tả được {{ArrayList}} lưu dữ liệu ra sao và capacity tăng theo công thức nào',
    'Nói đúng độ phức tạp của {{get}}, {{add}}, {{add(index, e)}}, {{remove(index)}}, {{contains}} và giải thích vì sao',
    'Tránh được các lỗi production: xoá trong vòng lặp, {{remove(int)}} với {{List<Integer>}}, giữ {{subList}} làm rò bộ nhớ',
  ],
  body: `### ArrayList chỉ là một mảng Object[] cộng một biến size
Bên trong {{ArrayList}} có đúng hai trường quan trọng: mảng {{Object[] elementData}} và số nguyên {{size}}. **Capacity** là độ dài mảng ({{elementData.length}}), còn **size** là số phần tử thực sự đang dùng. Các ô từ {{size}} trở đi luôn là {{null}}.

Vì dữ liệu nằm liền nhau trong một mảng, {{get(i)}} chỉ là kiểm tra chỉ số rồi đọc {{elementData[i]}}: **O(1)** thật sự, và còn rất thân thiện với CPU cache (đọc tuần tự các ô liền kề, CPU prefetch được). Đây là lý do trong thực tế {{ArrayList}} gần như luôn nhanh hơn {{LinkedList}}, kể cả ở nhiều thao tác mà lý thuyết Big-O nói {{LinkedList}} thắng.

### Grow: vì sao 1.5 lần mà không phải +1
Constructor không tham số **không** cấp phát ngay: nó gán một mảng rỗng dùng chung. Lần {{add}} đầu tiên mới tạo mảng **10 ô** (DEFAULT_CAPACITY). Khi mảng đầy, {{grow()}} tạo mảng mới lớn hơn rồi {{Arrays.copyOf}} toàn bộ sang:

~~~java
// JDK 17, ArrayList.grow (rút gọn): tăng thêm một nửa capacity cũ
int newCapacity = ArraysSupport.newLength(oldCapacity,
        minCapacity - oldCapacity,     // tối thiểu phải đủ chỗ
        oldCapacity >> 1);             // mong muốn: +50%
// thực chất: old + max(minGrowth, old >> 1)  →  10, 15, 22, 33, 49, 73, 109...
~~~

**Vì sao nhân theo tỉ lệ?** Nếu mỗi lần chỉ +1 ô, thêm n phần tử sẽ copy 1 + 2 + ... + n = O(n²) lần. Nhân với hệ số cố định (1.5) thì tổng số lần copy chỉ còn O(n), nên chi phí **trung bình (amortized)** mỗi {{add}} vào cuối là **O(1)**. Hệ số 1.5 thay vì 2 là thỏa hiệp: lãng phí bộ nhớ tối đa khoảng 33% thay vì 50%.

**ArrayList không tự co lại.** Thêm 1 triệu phần tử rồi {{clear()}} thì mảng 1 triệu ô vẫn còn đó (toàn null). Muốn trả bộ nhớ thì gọi {{trimToSize()}} hoặc tạo list mới.

### Vì sao remove giữa danh sách chậm
{{remove(index)}} phải **dồn** mọi phần tử phía sau lên một ô để lấp chỗ trống, rồi gán ô cuối thành null để GC thu hồi object:

~~~java
// JDK 17, ArrayList.fastRemove (rút gọn)
int newSize = size - 1;
if (newSize > i)
    System.arraycopy(es, i + 1, es, i, newSize - i);   // dịch (size - i - 1) phần tử
es[size = newSize] = null;                             // không gán null = giữ tham chiếu, rò bộ nhớ
~~~

{{System.arraycopy}} là intrinsic rất nhanh (gần như memmove), nhưng vẫn là **O(n - i)**: xoá ở đầu list 1 triệu phần tử là dịch gần 1 triệu ô. {{add(index, e)}} cũng vậy, theo chiều ngược lại. Còn xoá ở **cuối** thì không phải dịch gì: O(1).

~~~flow
title: Xoá giữa mảng: dồn phần tử sau lên trước
dir: TB
start{Xoá ở ô cuối cùng?}
start -> cheap[Chỉ gán null ô cuối]: có
start -> shift[Dịch phần tử phía sau lên một ô]: không
shift -> nullo[Ô cuối đặt null để GC thu hồi]
nullo -> done((Xong))
cheap -> done
~~~
Xoá ở cuối không phải dịch nên rẻ, ngược lại xoá ở đầu buộc dịch gần như cả mảng.

| Thao tác | Độ phức tạp | Vì sao |
|---|---|---|
| {{get(i)}} / {{set(i, e)}} | O(1) | truy cập mảng theo chỉ số |
| {{add(e)}} vào cuối | O(1) amortized | thỉnh thoảng grow O(n), chia đều ra |
| {{add(i, e)}} / {{remove(i)}} | O(n - i) | dịch các phần tử phía sau |
| {{remove(size - 1)}} | O(1) | không phải dịch |
| {{contains(o)}} / {{indexOf(o)}} / {{remove(Object)}} | O(n) | duyệt tuần tự, gọi {{equals}} |
| {{removeIf(pred)}} | O(n) | đánh dấu rồi dồn một lượt |

### Lỗi production hay gặp
- **Xoá trong vòng lặp bằng chỉ số** từ đầu đến cuối: sau khi xoá ô i, phần tử kế tiếp dịch về ô i và bị bỏ qua. Xoá từng cái bằng {{remove(0)}} trong vòng lặp là O(n²): 200 nghìn phần tử có thể mất nhiều giây. Dùng {{list.removeIf(...)}} (O(n)).
- **Sửa list trong for-each** ném {{ConcurrentModificationException}}: iterator so {{modCount}} của list với giá trị nó ghi nhớ lúc tạo.
- **{{remove(int)}} vs {{remove(Object)}}** với {{List<Integer>}}: {{list.remove(1)}} xoá phần tử ở **chỉ số 1**, không phải giá trị 1. Muốn xoá giá trị thì {{list.remove(Integer.valueOf(1))}}.
- **{{subList}} là view**: nó giữ tham chiếu tới cả mảng gốc. Cắt 10 phần tử từ list 1 triệu rồi cache lại là giữ cả 1 triệu phần tử trong bộ nhớ. Muốn tách hẳn thì {{new ArrayList<>(list.subList(a, b))}}. Sửa cấu trúc list gốc sau đó thì dùng subList sẽ ném CME.
- **{{Arrays.asList}}** trả về list kích thước cố định (bọc thẳng mảng): {{add}}/{{remove}} ném {{UnsupportedOperationException}}. {{List.of}} thì bất biến hoàn toàn và không cho null.
- **Không biết trước kích thước**: đọc 5 triệu dòng vào {{new ArrayList<>()}} sẽ grow khoảng 30 lần và tạo ra nhiều mảng rác lớn. Biết trước thì {{new ArrayList<>(expected)}} hoặc {{ensureCapacity}}.

> Bộ nhớ: {{ArrayList<Integer>}} tốn 4 byte cho mỗi tham chiếu (compressed oops) **cộng** 16 byte cho mỗi object Integer ngoài vùng cache -128..127. Với hàng chục triệu số, {{int[]}} (4 byte/phần tử) nhỏ hơn khoảng 5 lần.

### Liên hệ phỏng vấn
Câu kinh điển: "ArrayList hay LinkedList?". Trả lời senior: gần như luôn {{ArrayList}} (hoặc {{ArrayDeque}} cho hàng đợi), vì locality của mảng thắng việc LinkedList mỗi node tốn 24 byte và phải đuổi theo con trỏ; LinkedList chỉ "O(1)" khi bạn **đã đứng sẵn** ở node cần chèn. Interviewer còn hay hỏi: capacity mặc định, công thức grow, vì sao amortized O(1), và cách xoá nhiều phần tử an toàn. Bài tập dưới đây bắt bạn tự viết lại đúng các cơ chế đó.`,
  exercises: [
    {
      title: 'Tự viết MiniArrayList: add, get, remove và grow 1.5 lần',
      prompt: `Hoàn thiện {{MiniArrayList<E>}} mô phỏng đúng {{ArrayList}} của JDK:

- Ban đầu {{elementData}} là mảng rỗng (capacity 0, khởi tạo lười).
- {{add(e)}}: thêm vào cuối. Nếu mảng đầy: capacity 0 thì tạo mảng **10** ô; ngược lại capacity mới = {{old + (old >> 1)}}. Copy dữ liệu cũ sang mảng mới.
- {{add(index, e)}}: chèn tại {{index}} (cho phép {{index == size}}), dịch các phần tử phía sau sang phải. Grow giống {{add(e)}}.
- {{get(index)}}: trả về phần tử; {{index < 0}} hoặc {{index >= size}} thì ném {{IndexOutOfBoundsException}}.
- {{remove(index)}}: xoá và trả về phần tử, dồn các phần tử phía sau lên, **gán null ô cuối cũ** để không rò bộ nhớ. Kiểm tra chỉ số như {{get}}.
- Không bao giờ co mảng lại.

Các method {{size()}}, {{capacity()}}, {{slot(i)}} đã có sẵn để test nhìn vào bên trong.`,
      starter: `class MiniArrayList<E> {
    private static final Object[] EMPTY = new Object[0];
    private Object[] elementData = EMPTY;
    private int size;

    int size() { return size; }
    int capacity() { return elementData.length; }
    Object slot(int i) { return elementData[i]; }   // cho test nhìn thẳng vào mảng

    void add(E e) {
        throw new UnsupportedOperationException("TODO");
    }

    void add(int index, E e) {
        throw new UnsupportedOperationException("TODO");
    }

    E get(int index) {
        throw new UnsupportedOperationException("TODO");
    }

    E remove(int index) {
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
    static void throwsIoobe(Runnable r) {
        try { r.run(); } catch (IndexOutOfBoundsException e) { return; }
        throw new AssertionError("phải ném IndexOutOfBoundsException");
    }
    static MiniArrayList<Integer> filled(int n) {
        MiniArrayList<Integer> l = new MiniArrayList<>();
        for (int i = 0; i < n; i++) l.add(i);
        return l;
    }
    public static void main(String[] args) {
        check("lazy: first add allocates 10 slots", () -> {
            MiniArrayList<String> l = new MiniArrayList<>();
            eq(0, l.capacity());
            l.add("a");
            eq(10, l.capacity()); eq(1, l.size()); eq("a", l.get(0));
        });
        check("grows by 1.5x: 10 -> 15 -> 22 -> 33", () -> {
            MiniArrayList<Integer> l = filled(10);
            eq(10, l.capacity());
            l.add(10); eq(15, l.capacity());
            for (int i = 11; i < 16; i++) l.add(i);
            eq(22, l.capacity());
            for (int i = 16; i < 23; i++) l.add(i);
            eq(33, l.capacity());
            for (int i = 0; i < 23; i++) eq(i, l.get(i));
        });
        check("get out of range throws", () -> {
            MiniArrayList<Integer> l = filled(3);
            throwsIoobe(() -> l.get(3));
            throwsIoobe(() -> l.get(-1));
            throwsIoobe(() -> new MiniArrayList<String>().get(0));
        });
        check("remove middle shifts left and nulls old last slot", () -> {
            MiniArrayList<Integer> l = filled(5);          // 0 1 2 3 4
            eq(2, l.remove(2));                            // 0 1 3 4
            eq(4, l.size());
            eq(3, l.get(2)); eq(4, l.get(3));
            eq(null, l.slot(4));
            throwsIoobe(() -> l.remove(4));
        });
        check("remove first and last", () -> {
            MiniArrayList<String> l = new MiniArrayList<>();
            l.add("x"); l.add("y"); l.add("z");
            eq("x", l.remove(0)); eq("z", l.remove(1));
            eq(1, l.size()); eq("y", l.get(0));
            eq(null, l.slot(1)); eq(null, l.slot(2));
        });
        check("insert at front, middle and end", () -> {
            MiniArrayList<String> l = new MiniArrayList<>();
            l.add(0, "b");          // vào list rỗng
            l.add(0, "a");          // đầu
            l.add(2, "d");          // index == size
            l.add(2, "c");          // giữa
            eq(4, l.size());
            eq("a", l.get(0)); eq("b", l.get(1)); eq("c", l.get(2)); eq("d", l.get(3));
            throwsIoobe(() -> l.add(6, "z"));
        });
        check("insert triggers grow without losing data", () -> {
            MiniArrayList<Integer> l = filled(10);
            l.add(5, 99);
            eq(15, l.capacity()); eq(11, l.size());
            eq(4, l.get(4)); eq(99, l.get(5)); eq(5, l.get(6)); eq(9, l.get(10));
        });
        check("1000 adds then remove all: never shrinks", () -> {
            MiniArrayList<Integer> l = filled(1000);
            eq(1234, l.capacity());                         // 10,15,22,...,823,1234
            for (int i = 0; i < 1000; i++) eq(i, l.remove(0));
            eq(0, l.size()); eq(1234, l.capacity()); eq(null, l.slot(0));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class MiniArrayList<E> {
    private static final Object[] EMPTY = new Object[0];
    private Object[] elementData = EMPTY;
    private int size;

    int size() { return size; }
    int capacity() { return elementData.length; }
    Object slot(int i) { return elementData[i]; }

    private void growIfFull() {
        if (size < elementData.length) return;
        int old = elementData.length;
        int newCap = old == 0 ? 10 : old + (old >> 1);         // lazy 10, sau đó +50%
        elementData = Arrays.copyOf(elementData, newCap);       // O(n), nhưng hiếm
    }

    private void checkIndex(int index) {
        if (index < 0 || index >= size)
            throw new IndexOutOfBoundsException("Index " + index + " out of bounds for length " + size);
    }

    void add(E e) {
        growIfFull();
        elementData[size++] = e;
    }

    void add(int index, E e) {
        if (index < 0 || index > size)                           // cho phép index == size
            throw new IndexOutOfBoundsException("Index " + index + " out of bounds for length " + size);
        growIfFull();
        System.arraycopy(elementData, index, elementData, index + 1, size - index);  // dịch phải
        elementData[index] = e;
        size++;
    }

    @SuppressWarnings("unchecked")
    E get(int index) {
        checkIndex(index);
        return (E) elementData[index];
    }

    @SuppressWarnings("unchecked")
    E remove(int index) {
        checkIndex(index);
        E old = (E) elementData[index];
        int moved = size - index - 1;
        if (moved > 0) System.arraycopy(elementData, index + 1, elementData, index, moved);  // dồn trái
        elementData[--size] = null;                              // cho GC thu hồi
        return old;
    }
}`,
      hints: [
        'Viết một hàm phụ {{growIfFull()}}: nếu {{size == elementData.length}} thì tính capacity mới (0 → 10, còn lại {{old + (old >> 1)}}) và dùng {{Arrays.copyOf}}.',
        'Dịch phần tử bằng {{System.arraycopy(src, srcPos, dest, destPos, length)}}: nó xử lý đúng cả khi nguồn và đích chồng lên nhau trong cùng một mảng.',
        'Trong {{remove}}: số phần tử phải dồn là {{size - index - 1}}; sau đó {{elementData[--size] = null}}.',
      ],
      explain: `Ý chính: {{add}} vào cuối gần như luôn O(1), chỉ thỉnh thoảng phải copy toàn bộ khi grow; vì capacity tăng theo cấp số nhân (×1.5) nên tổng chi phí copy cho n lần add vẫn là O(n). {{add(index, e)}} và {{remove(index)}} phải dịch {{size - index}} phần tử, nên càng gần đầu list càng đắt.

Lỗi hay gặp:
- Quên {{elementData[--size] = null}}: ô cuối vẫn trỏ tới object đã "xoá", GC không thu hồi được (loitering reference). JDK cũng gán null đúng như vậy.
- Kiểm tra chỉ số bằng {{elementData.length}} thay vì {{size}}: {{get(size)}} sẽ trả về null thay vì ném lỗi.
- Tự dịch bằng vòng for từ trái sang phải khi **chèn**: ghi đè dữ liệu trước khi kịp copy. Muốn tự viết vòng lặp thì khi chèn phải chạy từ phải sang trái; {{System.arraycopy}} tự xử lý trường hợp chồng lấn.
- Tính {{old * 1.5}} bằng double: chậm hơn và dễ sai làm tròn; JDK dùng {{old >> 1}}.`,
    },
  ],
  check: [
    {
      q: '{{new ArrayList<>()}} rồi lần lượt add 11 phần tử. Capacity của mảng bên trong lúc này là bao nhiêu?',
      options: ['11', '15', '20', '16'],
      answer: 1,
      explain: `Lần add đầu cấp phát 10 ô. Phần tử thứ 11 làm mảng đầy nên grow thành {{10 + (10 >> 1)}} = 15. 20 là nhầm với hệ số 2 (như Vector mặc định), 16 là nhầm với HashMap, còn 11 là nghĩ ArrayList chỉ tăng đúng 1 ô mỗi lần.`,
    },
    {
      q: '{{List<Integer> l = new ArrayList<>(List.of(5, 1, 7));}} sau đó gọi {{l.remove(1)}}. Kết quả là gì?',
      options: ['[5, 7]: xoá phần tử ở chỉ số 1', '[5, 7]: xoá giá trị 1', '[1, 7]: xoá giá trị 5', 'Lỗi biên dịch vì mơ hồ'],
      answer: 0,
      explain: `Có hai overload {{remove(int index)}} và {{remove(Object o)}}. Đối số {{1}} là {{int}} nên khớp chính xác với {{remove(int)}}, không cần autoboxing, vì vậy xoá **chỉ số 1**, mà ở đây phần tử đó lại có giá trị 1 nên kết quả trông giống nhau. Phương án "xoá giá trị 1" sai cơ chế: với {{List.of(5, 3, 7)}} thì nó xoá 3. Không có lỗi biên dịch vì overload resolution ưu tiên khớp không cần boxing. Muốn xoá theo giá trị: {{l.remove(Integer.valueOf(1))}}.`,
    },
    {
      q: 'Vòng lặp {{while (!list.isEmpty()) list.remove(0);}} trên ArrayList 1 triệu phần tử chạy rất chậm. Vì sao?',
      options: ['Mỗi lần remove(0) phải dịch toàn bộ phần còn lại, tổng O(n²)', 'ArrayList co mảng lại sau mỗi lần remove', 'isEmpty() duyệt cả list nên O(n)', 'remove ném và bắt ConcurrentModificationException mỗi vòng'],
      answer: 0,
      explain: `{{remove(0)}} gọi {{System.arraycopy}} dịch {{size - 1}} phần tử, cộng dồn n + (n-1) + ... ≈ n²/2 lần dịch. ArrayList không bao giờ tự co mảng; {{isEmpty()}} chỉ so {{size == 0}} (O(1)); và không có iterator nên không có CME. Cách đúng: {{clear()}}, xoá từ cuối, hoặc dùng {{ArrayDeque}} nếu cần lấy ra từ đầu.`,
    },
  ],
  related: ['collections-003', 'collections-004', 'collections-008'],
  tags: ['ArrayList', 'dynamic array', 'amortized', 'System.arraycopy'],
},
{
  id: 'lesson-collections-003',
  track: 'collections',
  order: 3,
  title: 'ConcurrentHashMap: CAS, khoá theo bin, compute/merge nguyên tử và vì sao không cho null',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được một lệnh {{put}} của {{ConcurrentHashMap}} (Java 8+) khi nào dùng CAS, khi nào khoá, và khoá cái gì',
    'Nhận ra lỗi check-then-act và read-modify-write, sửa bằng {{merge}}/{{compute}}/{{putIfAbsent}}',
    'Biết các giới hạn: {{size()}} chỉ là ước lượng khi đang ghi, hàm trong {{compute}} chạy khi đang giữ khoá, không cho null',
  ],
  body: `### Vấn đề: HashMap mất dữ liệu khi nhiều thread cùng ghi
{{HashMap}} không có bất kỳ đồng bộ nào. Hai thread cùng {{put}} vào một bucket trống có thể cùng thấy bucket là null và cùng ghi node của mình: node ghi sau đè node ghi trước, một entry biến mất. Hai thread cùng resize có thể làm hỏng cấu trúc bảng. Còn đếm bằng {{map.put(k, map.get(k) + 1)}} thì mất cập nhật gần như chắc chắn khi có tranh chấp.

Cách cũ là bọc lại: {{Hashtable}} hay {{Collections.synchronizedMap}} dùng **một khoá cho cả map**, nên 32 thread cũng chỉ ghi được lần lượt từng thread một. {{ConcurrentHashMap}} giải quyết bằng cách **khoá nhỏ nhất có thể**.

### Java 8+: CAS cho bin trống, synchronized trên node đầu bin
Java 7 chia map thành 16 **Segment** (mỗi segment là một ReentrantLock). Java 8 viết lại hoàn toàn: chỉ còn một mảng {{Node[] table}} giống HashMap, và mỗi lệnh {{put}} đi theo các bước:

1. Tính hash (trộn bit như HashMap) và chỉ số bin. Bảng được tạo lười, cũng bằng CAS.
2. **Bin trống**: ghi node mới bằng **CAS** (compare-and-swap) lên ô của mảng, **không khoá gì cả**. Nếu CAS thua (thread khác vừa ghi), vòng lặp thử lại.
3. **Bin đang được chuyển khi resize** (node đầu là {{ForwardingNode}}, hash = MOVED): thread này **giúp** chuyển dữ liệu sang bảng mới rồi mới put. Resize được nhiều thread chia nhau làm, mỗi thread nhận một dải bin.
4. **Bin đã có node**: {{synchronized}} trên **node đầu của bin đó**, rồi duyệt danh sách (hoặc cây đỏ-đen nếu bin đã treeify, cùng ngưỡng 8/64 như HashMap) để ghi đè hoặc thêm node.
5. Tăng bộ đếm phần tử bằng CAS; khi tranh chấp cao thì đếm trên nhiều ô {{CounterCell}} (giống {{LongAdder}}).

~~~flow
title: put trong ConcurrentHashMap: CAS hay khoá bin
dir: TB
puts[put(key, value)] -> empty{Bin trống?}
empty -> cas[CAS ghi node mới, không khoá]: có
cas -> cnt[Tăng bộ đếm bằng CAS]
empty -> moved{Node đầu là ForwardingNode?}: không
moved -> help[Giúp resize sang bảng mới]: có
help -> puts: thử lại từ đầu
moved -> lock[synchronized trên node đầu bin]: không
lock -> cnt
cnt -> done((Xong))
~~~
Đa số put rơi vào nhánh CAS rẻ; chỉ khi tranh chấp cùng bin mới phải khoá trên node đầu bin đó.

~~~java
// Ý tưởng putVal (rút gọn từ JDK, không phải code đầy đủ)
if ((f = tabAt(tab, i)) == null) {
    if (casTabAt(tab, i, null, new Node<>(hash, key, value))) break;  // không khoá
} else if (f.hash == MOVED) {
    tab = helpTransfer(tab, f);                                     // giúp resize
} else {
    synchronized (f) { /* chỉ khoá bin i: các bin khác vẫn ghi song song */ }
}
~~~

**Vì sao thiết kế như vậy?** Với hash phân tán tốt, phần lớn bin có 0–1 node, nên đa số lệnh put rơi vào nhánh CAS rẻ. Hai thread chỉ chặn nhau khi ghi **cùng một bin**. Còn {{get}} **không khoá**: các trường {{val}} và {{next}} của Node là {{volatile}}, nên đọc luôn thấy dữ liệu đã được ghi đầy đủ.

### size() chỉ là ước lượng
{{size()}} cộng {{baseCount}} với mọi CounterCell. Trong lúc thread khác đang ghi, kết quả có thể đã cũ ngay khi trả về. Cần số lớn hơn {{Integer.MAX_VALUE}} thì dùng {{mappingCount()}}. Iterator là **weakly consistent**: không bao giờ ném {{ConcurrentModificationException}}, có thể thấy hoặc không thấy thay đổi xảy ra sau khi bắt đầu duyệt.

### Thao tác nguyên tử: đừng tự ghép get rồi put
Mỗi method đơn lẻ là thread-safe, nhưng **ghép hai lời gọi lại thì không**:

~~~java
// SAI: hai thread cùng đọc 5, cùng ghi 6 → mất một lần đếm
counts.put(word, counts.getOrDefault(word, 0L) + 1);
// ĐÚNG: đọc-sửa-ghi trong một thao tác, khoá bin trong lúc chạy hàm
counts.merge(word, 1L, Long::sum);

// SAI: check-then-act, hai thread cùng thấy "chưa có" → tạo 2 list, 1 bị mất
if (!byUser.containsKey(u)) byUser.put(u, new CopyOnWriteArrayList<>());
// ĐÚNG
byUser.computeIfAbsent(u, k -> new CopyOnWriteArrayList<>()).add(order);
~~~

| Method | Nguyên tử làm gì | Ghi chú |
|---|---|---|
| {{putIfAbsent(k, v)}} | thêm nếu chưa có | {{v}} luôn được tạo trước, kể cả khi không dùng |
| {{computeIfAbsent(k, f)}} | gọi {{f}} chỉ khi chưa có | dùng cho cache, multimap |
| {{compute(k, f)}} | đọc-sửa-ghi, {{f}} trả về null thì xoá key | linh hoạt nhất |
| {{merge(k, v, f)}} | chưa có thì đặt {{v}}, có rồi thì {{f(old, v)}} | đếm, cộng dồn |
| {{replace(k, old, new)}} / {{remove(k, v)}} | compare-and-set theo giá trị | optimistic update |

### Vì sao không cho null
{{ConcurrentHashMap}} ném {{NullPointerException}} với key hoặc value null. Lý do: nếu cho null thì {{get(k) == null}} có hai nghĩa ("không có key" hoặc "value là null"). Với HashMap bạn gọi thêm {{containsKey}} để phân biệt, nhưng trong môi trường đồng thời, giữa hai lời gọi đó thread khác có thể đã thêm hoặc xoá key, nên kết quả không còn tin được. Cấm null loại bỏ hẳn sự mơ hồ: null luôn nghĩa là "không có". Nhờ vậy {{compute}} cũng dùng được null với nghĩa "xoá key".

### Lỗi production hay gặp
- **Hàm trong {{compute}}/{{computeIfAbsent}} chạy khi đang giữ khoá bin**: gọi HTTP hay query DB trong đó sẽ chặn mọi thread khác ghi vào cùng bin. Tệ hơn, sửa **chính map đó** bên trong hàm (ví dụ computeIfAbsent lồng nhau) có thể ném {{IllegalStateException: Recursive update}} hoặc treo.
- **Một key cực nóng** (mọi thread cùng {{merge}} vào key "total") thì mọi thread xếp hàng trên một khoá. Dùng value là {{LongAdder}}: {{map.computeIfAbsent(k, x -> new LongAdder()).increment()}}.
- **Value mutable không thread-safe**: map an toàn không làm {{ArrayList}} nằm bên trong an toàn. Sửa value trong {{compute}}, hoặc dùng value thread-safe như {{ConcurrentHashMap.newKeySet()}}.
- Dựa vào {{size()}} hay {{isEmpty()}} để ra quyết định nghiệp vụ trong lúc map đang được ghi.

> Hiệu năng: ở Java 8, {{computeIfAbsent}} khoá bin ngay cả khi key đã có, nên cache "đọc nhiều" bị tranh chấp; JDK 9 đã thêm đường đi nhanh kiểm tra node đầu bin trước khi khoá. Trên Java 8, mẫu phổ biến là {{get}} trước, null mới {{computeIfAbsent}}.

### Liên hệ phỏng vấn
Interviewer hay hỏi: khác biệt Java 7 (Segment) và Java 8 (CAS + synchronized trên bin), vì sao {{get}} không cần khoá, vì sao {{size()}} không chính xác tuyệt đối, vì sao cấm null, và "code đếm này có thread-safe không" với một đoạn get-rồi-put trên ConcurrentHashMap. Câu trả lời senior luôn đi kèm: chọn đúng thao tác nguyên tử, giữ hàm trong compute ngắn, và dùng LongAdder cho key nóng.`,
  exercises: [
    {
      title: 'Đếm tần suất từ từ nhiều thread bằng merge',
      prompt: `Viết {{WordCounter}} được nhiều thread gọi đồng thời:

- {{add(word)}}: tăng số lần xuất hiện của {{word}} thêm 1. Phải đúng tuyệt đối khi 8 thread cùng gọi hàng trăm nghìn lần. {{word}} null thì ném {{NullPointerException}}.
- {{count(word)}}: số lần đã đếm, chưa có thì trả về 0.
- {{snapshot()}}: trả về một **bản sao** (thay đổi sau đó của counter không ảnh hưởng tới bản sao).

Starter đang dùng {{HashMap}}; nếu bạn viết {{put(w, get(w) + 1)}} kể cả trên ConcurrentHashMap thì test đa luồng sẽ báo mất cập nhật.`,
      starter: `class WordCounter {
    private final Map<String, Long> counts = new HashMap<>();   // TODO: HashMap không thread-safe

    void add(String word) {
        throw new UnsupportedOperationException("TODO");
    }

    long count(String word) {
        throw new UnsupportedOperationException("TODO");
    }

    Map<String, Long> snapshot() {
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
    // chạy task trên nhiều thread, cùng xuất phát nhờ latch để tối đa tranh chấp
    static void runConcurrently(int threads, IntConsumer task) {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<?>> fs = new ArrayList<>();
        try {
            for (int t = 0; t < threads; t++) {
                final int id = t;
                fs.add(pool.submit(() -> { start.await(); task.accept(id); return null; }));
            }
            start.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(20, TimeUnit.SECONDS)) throw new AssertionError("timeout: có thể bị deadlock");
            for (Future<?> f : fs) f.get();
        } catch (InterruptedException | ExecutionException e) {
            throw new AssertionError("task lỗi: " + (e.getCause() != null ? e.getCause() : e));
        } finally {
            pool.shutdownNow();
        }
    }
    public static void main(String[] args) {
        check("single thread counts", () -> {
            WordCounter c = new WordCounter();
            for (String w : "to be or not to be".split(" ")) c.add(w);
            eq(2L, c.count("to")); eq(2L, c.count("be")); eq(1L, c.count("or")); eq(1L, c.count("not"));
        });
        check("unknown word is 0", () -> eq(0L, new WordCounter().count("ghost")));
        check("null word throws NPE", () -> {
            try { new WordCounter().add(null); } catch (NullPointerException e) { return; }
            throw new AssertionError("add(null) phải ném NullPointerException");
        });
        check("8 threads hammer 4 hot words: no lost update", () -> {
            for (int round = 0; round < 3; round++) {
                WordCounter c = new WordCounter();
                String[] words = { "VND", "USD", "EUR", "JPY" };
                runConcurrently(8, id -> { for (int i = 0; i < 100_000; i++) c.add(words[i % 4]); });
                for (String w : words) eq(200_000L, c.count(w));
            }
        });
        check("8 threads insert 2000 distinct keys concurrently", () -> {
            WordCounter c = new WordCounter();
            runConcurrently(8, id -> { for (int r = 0; r < 10; r++) for (int i = 0; i < 2000; i++) c.add("acc-" + i); });
            Map<String, Long> s = c.snapshot();
            eq(2000, s.size());
            for (int i = 0; i < 2000; i++) eq(80L, s.get("acc-" + i));
        });
        check("snapshot is an independent copy", () -> {
            WordCounter c = new WordCounter();
            c.add("a"); c.add("a"); c.add("b");
            Map<String, Long> s = c.snapshot();
            c.add("a"); c.add("z");
            eq(2L, s.get("a")); eq(null, s.get("z")); eq(2, s.size());
            eq(3L, c.count("a"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class WordCounter {
    private final ConcurrentHashMap<String, Long> counts = new ConcurrentHashMap<>();

    void add(String word) {
        // merge là đọc-sửa-ghi nguyên tử: chưa có thì đặt 1, có rồi thì old + 1
        // ConcurrentHashMap tự ném NullPointerException khi key null
        counts.merge(word, 1L, Long::sum);
    }

    long count(String word) {
        return counts.getOrDefault(word, 0L);
    }

    Map<String, Long> snapshot() {
        return new HashMap<>(counts);   // copy; iterator weakly consistent nên không ném CME
    }
}`,
      hints: [
        'Đổi field sang {{ConcurrentHashMap<String, Long>}}. Bản thân việc đổi map chưa đủ: {{get}} rồi {{put}} vẫn là hai thao tác tách rời.',
        'Dùng {{counts.merge(word, 1L, Long::sum)}}: một lời gọi duy nhất, nguyên tử theo key.',
        'Snapshot: {{new HashMap<>(counts)}} tạo bản sao độc lập.',
      ],
      explain: `{{merge}} chạy toàn bộ "đọc giá trị cũ, cộng, ghi lại" trong lúc giữ khoá của bin chứa key (hoặc bằng một CAS nếu bin còn trống), nên không thread nào chen vào giữa được. Với HashMap thường, test đa luồng có thể mất cập nhật, ra số sai, thậm chí mất cả key khi hai thread cùng resize.

Lỗi hay gặp:
- Đổi sang ConcurrentHashMap nhưng vẫn viết {{counts.put(w, counts.getOrDefault(w, 0L) + 1)}}: hai thread cùng đọc 41, cùng ghi 42, mất một lần đếm. Test với 4 key nóng và 8 thread sẽ cho số nhỏ hơn 200000.
- Bọc mọi thứ bằng {{synchronized}} trên cả object: đúng nhưng mọi thread xếp hàng một khoá, mất ý nghĩa của ConcurrentHashMap.
- Trả về chính map bên trong ở {{snapshot()}}: người gọi thấy dữ liệu tiếp tục thay đổi và còn sửa được trạng thái nội bộ.

Khi vài key cực nóng (hàng triệu lần/giây), cả {{merge}} cũng tranh chấp trên một khoá bin; khi đó dùng {{ConcurrentHashMap<String, LongAdder>}} với {{computeIfAbsent(w, k -> new LongAdder()).increment()}}: LongAdder chia bộ đếm ra nhiều ô để các thread không đụng nhau.`,
    },
    {
      title: 'Registry phiên đăng nhập: multimap đồng thời bằng compute',
      prompt: `Một user có thể có nhiều phiên đăng nhập (web, mobile...). Viết {{SessionRegistry}} được nhiều thread gọi đồng thời:

- {{login(userId, sessionId)}}: thêm phiên cho user.
- {{logout(userId, sessionId)}}: xoá phiên; nếu user không còn phiên nào thì **xoá luôn key của user** khỏi map (không để lại set rỗng gây rò bộ nhớ).
- {{sessions(userId)}}: bản sao tập phiên hiện tại, user không có thì trả về tập rỗng.
- {{activeUsers()}}: số user đang có ít nhất một phiên.

Login và logout của **cùng một user** có thể chạy song song; không được mất phiên nào. Gợi ý: làm mọi thay đổi trên set **bên trong** {{compute}}/{{computeIfPresent}}.`,
      starter: `class SessionRegistry {
    private final Map<String, Set<String>> byUser = new HashMap<>();   // TODO

    void login(String userId, String sessionId) {
        throw new UnsupportedOperationException("TODO");
    }

    void logout(String userId, String sessionId) {
        throw new UnsupportedOperationException("TODO");
    }

    Set<String> sessions(String userId) {
        throw new UnsupportedOperationException("TODO");
    }

    int activeUsers() {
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
    static void runConcurrently(int threads, IntConsumer task) {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<?>> fs = new ArrayList<>();
        try {
            for (int t = 0; t < threads; t++) {
                final int id = t;
                fs.add(pool.submit(() -> { start.await(); task.accept(id); return null; }));
            }
            start.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(20, TimeUnit.SECONDS)) throw new AssertionError("timeout: có thể bị deadlock");
            for (Future<?> f : fs) f.get();
        } catch (InterruptedException | ExecutionException e) {
            throw new AssertionError("task lỗi: " + (e.getCause() != null ? e.getCause() : e));
        } finally {
            pool.shutdownNow();
        }
    }
    public static void main(String[] args) {
        check("login, logout, cleanup empty user", () -> {
            SessionRegistry r = new SessionRegistry();
            r.login("u1", "web"); r.login("u1", "mobile"); r.login("u2", "web");
            eq(Set.of("web", "mobile"), r.sessions("u1")); eq(2, r.activeUsers());
            r.logout("u1", "web"); eq(Set.of("mobile"), r.sessions("u1"));
            r.logout("u1", "mobile"); eq(Set.of(), r.sessions("u1")); eq(1, r.activeUsers());
        });
        check("unknown user and unknown session are no-ops", () -> {
            SessionRegistry r = new SessionRegistry();
            r.logout("ghost", "x");
            r.login("u", "a"); r.logout("u", "zzz");
            eq(Set.of(), r.sessions("ghost")); eq(Set.of("a"), r.sessions("u")); eq(1, r.activeUsers());
        });
        check("sessions() returns a copy", () -> {
            SessionRegistry r = new SessionRegistry();
            r.login("u", "a");
            Set<String> s = r.sessions("u");
            r.login("u", "b");
            eq(Set.of("a"), s);
        });
        check("concurrent logins: 8 threads x 100 users x 50 sessions", () -> {
            SessionRegistry r = new SessionRegistry();
            runConcurrently(8, id -> {
                for (int s = 0; s < 50; s++) for (int u = 0; u < 100; u++) r.login("user-" + u, "t" + id + "-s" + s);
            });
            eq(100, r.activeUsers());
            for (int u = 0; u < 100; u++) eq(400, r.sessions("user-" + u).size());
        });
        check("concurrent login and logout on the same users", () -> {
            for (int round = 0; round < 5; round++) {
                SessionRegistry r = new SessionRegistry();
                for (int u = 0; u < 20; u++) for (int s = 0; s < 200; s++) r.login("u" + u, "old-" + s);
                runConcurrently(8, id -> {
                    for (int s = 0; s < 200; s++) for (int u = 0; u < 20; u++) {
                        if (id % 2 == 0) { if (s % 4 == id / 2) r.logout("u" + u, "old-" + s); }
                        else r.login("u" + u, "new-" + id + "-" + s);
                    }
                });
                eq(20, r.activeUsers());
                for (int u = 0; u < 20; u++) eq(800, r.sessions("u" + u).size());   // 4 thread x 200 phiên mới
            }
        });
        check("all logouts in parallel leave no empty users", () -> {
            SessionRegistry r = new SessionRegistry();
            for (int u = 0; u < 50; u++) for (int s = 0; s < 80; s++) r.login("u" + u, "s" + s);
            runConcurrently(8, id -> { for (int u = 0; u < 50; u++) for (int s = id; s < 80; s += 8) r.logout("u" + u, "s" + s); });
            eq(0, r.activeUsers());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class SessionRegistry {
    private final ConcurrentHashMap<String, Set<String>> byUser = new ConcurrentHashMap<>();

    void login(String userId, String sessionId) {
        // thêm phiên NGAY TRONG compute: đang giữ khoá bin nên logout không thể xoá set giữa chừng
        byUser.compute(userId, (k, set) -> {
            if (set == null) set = ConcurrentHashMap.newKeySet();
            set.add(sessionId);
            return set;
        });
    }

    void logout(String userId, String sessionId) {
        // trả về null = xoá key; làm nguyên tử cùng với việc remove phiên
        byUser.computeIfPresent(userId, (k, set) -> {
            set.remove(sessionId);
            return set.isEmpty() ? null : set;
        });
    }

    Set<String> sessions(String userId) {
        Set<String> s = byUser.get(userId);
        return s == null ? Set.of() : Set.copyOf(s);
    }

    int activeUsers() {
        return byUser.size();
    }
}`,
      hints: [
        'Map nên là {{ConcurrentHashMap<String, Set<String>>}}, value là {{ConcurrentHashMap.newKeySet()}} để đọc an toàn từ {{sessions()}}.',
        'Logout: {{computeIfPresent(userId, (k, set) -> ...)}} xoá phiên rồi trả về null nếu set rỗng: trả về null nghĩa là xoá key.',
        'Login: đừng viết {{computeIfAbsent(...).add(...)}}: lệnh add chạy **sau** khi đã nhả khoá, logout có thể vừa xoá set đó khỏi map. Hãy {{add}} ngay bên trong {{compute}}.',
      ],
      explain: `Mấu chốt là mọi thay đổi trên set của một user đều diễn ra **bên trong** {{compute}}/{{computeIfPresent}}, tức là trong lúc giữ khoá bin của key đó. Nhờ vậy "thêm phiên" và "xoá phiên, set rỗng thì xoá user" không bao giờ đan xen.

Vì sao {{byUser.computeIfAbsent(u, k -> newKeySet()).add(s)}} (mẫu multimap phổ biến) lại sai ở đây? {{computeIfAbsent}} trả về set rồi **nhả khoá**, sau đó mới gọi {{add}}. Nếu đúng khoảnh khắc đó một thread logout xoá phiên cuối cùng và xoá key user, thì {{add}} ghi vào một set đã bị tách khỏi map: phiên mới bị mất một cách im lặng. Mẫu computeIfAbsent rồi add chỉ an toàn khi **không bao giờ xoá key**.

Lỗi hay gặp khác: dùng {{HashSet}} làm value rồi trả thẳng ra ngoài (thread đọc thấy set đang bị sửa), để lại set rỗng sau logout (map phình dần, rò bộ nhớ), hay {{if (set.isEmpty()) byUser.remove(userId)}} tách rời khỏi compute (có thể xoá mất user vừa login lại).`,
    },
  ],
  check: [
    {
      q: '{{ConcurrentHashMap}} (Java 8+) xử lý thế nào khi {{put}} vào một bin đang trống?',
      options: ['Khoá Segment chứa bin bằng ReentrantLock', 'synchronized trên toàn bộ map', 'Ghi node bằng CAS, không lấy khoá', 'synchronized trên mảng table'],
      answer: 2,
      explain: `Bin trống được ghi bằng CAS lên ô của mảng; thua CAS thì vòng lặp thử lại. Chỉ khi bin đã có node mới {{synchronized}} trên **node đầu bin**. Segment + ReentrantLock là thiết kế Java 7, đã bị bỏ ở Java 8. Khoá toàn map là cách của Hashtable/synchronizedMap. Khoá cả mảng table sẽ chặn mọi thread, ngược với mục tiêu của ConcurrentHashMap.`,
    },
    {
      q: 'Vì sao {{ConcurrentHashMap}} không cho key hoặc value null?',
      options: ['Vì hash của null không tính được', 'Vì {{get}} trả về null sẽ mơ hồ giữa "không có" và "value null", và không thể kiểm tra lại bằng containsKey một cách nguyên tử', 'Vì CAS không so sánh được với null', 'Vì null làm cây đỏ-đen mất cân bằng'],
      answer: 1,
      explain: `Trong map đồng thời, {{containsKey}} rồi {{get}} là hai thao tác tách rời, giữa chúng thread khác có thể thay đổi map, nên không có cách nào phân biệt chắc chắn hai nghĩa của null. HashMap vẫn tính hash cho null (cho bằng 0) nên "không tính được" là sai. CAS so sánh tham chiếu, null là giá trị hợp lệ (bin trống chính là null). Cây đỏ-đen không liên quan.`,
    },
    {
      q: 'Đoạn {{map.put(k, map.get(k) + 1)}} trên một {{ConcurrentHashMap<String, Integer>}} có key k sẵn. 2 thread cùng chạy, mỗi thread 1 lần. Kết quả có thể là gì?',
      options: ['Luôn tăng đúng 2 vì ConcurrentHashMap thread-safe', 'Có thể chỉ tăng 1 vì get và put là hai thao tác tách rời', 'Luôn ném ConcurrentModificationException', 'Deadlock vì put chờ get nhả khoá'],
      answer: 1,
      explain: `Mỗi method riêng lẻ là thread-safe, nhưng hai thread có thể cùng {{get}} ra 5 rồi cùng {{put}} 6: mất một lần tăng (lost update). Sửa bằng {{merge(k, 1, Integer::sum)}} hoặc {{compute}}. ConcurrentHashMap không ném CME, và {{get}} không lấy khoá nên không có deadlock.`,
    },
  ],
  related: ['collections-002', 'collections-004', 'concurrency-001'],
  tags: ['ConcurrentHashMap', 'CAS', 'merge', 'compute', 'thread-safety'],
},
{
  id: 'lesson-collections-004',
  track: 'collections',
  order: 4,
  title: 'TreeMap và NavigableMap: tra cứu theo khoảng và Comparator nhất quán với equals',
  level: 'mid',
  minutes: 25,
  goals: [
    'Giải thích TreeMap lưu dữ liệu bằng cây đỏ-đen và vì sao mọi thao tác là O(log n)',
    'Dùng đúng {{floorEntry}}/{{ceilingEntry}}/{{lowerEntry}}/{{higherEntry}} và các view {{headMap}}/{{tailMap}}/{{subMap}}',
    'Viết Comparator nhất quán với {{equals}}, không tràn số, và hiểu vì sao Comparator sai làm "mất" phần tử',
  ],
  body: `### TreeMap là cây nhị phân tìm kiếm tự cân bằng
{{TreeMap}} lưu mỗi entry trong một node có {{key}}, {{value}}, con trái, con phải, cha và một bit màu. Quy tắc của cây tìm kiếm: mọi key ở nhánh trái **nhỏ hơn** node, mọi key ở nhánh phải **lớn hơn**. Để tìm một key, ta xuất phát từ gốc, so sánh rồi rẽ trái hoặc phải, mỗi bước loại bỏ được cả một nhánh.

~~~flow
title: Tìm trong cây: mỗi bước bỏ một nhánh
dir: TB
root[Đứng ở node gốc] -> cmp{Key bằng node hiện tại?}
cmp -> hit((Tìm thấy key)): có
cmp -> dirq{Key nhỏ hơn hay lớn hơn?}: không
dirq -> left[Sang trái: key nhỏ hơn]: nhỏ hơn
dirq -> right[Sang phải: key lớn hơn]: lớn hơn
left -> cmp: còn node
right -> cmp: còn node
left -> miss((Không có key)): hết node
right -> miss: hết node
~~~
Cây cân bằng giữ chiều cao ngắn nên mỗi lần tìm chỉ cần vài chục lần so sánh thay vì duyệt cả danh sách.

Nếu chỉ chèn ngây thơ, dữ liệu đã sắp xếp sẽ biến cây thành một "danh sách" lệch hẳn sang một bên (O(n)). TreeMap dùng **cây đỏ-đen**: sau mỗi lần chèn/xoá, nó tô lại màu và xoay node để giữ chiều cao không quá khoảng 2·log2(n). Kết quả: {{get}}, {{put}}, {{remove}}, {{floorKey}}... đều **O(log n) trong trường hợp xấu nhất**. Một triệu key chỉ cần khoảng 20 đến 40 lần so sánh.

So với {{HashMap}} (O(1) trung bình), TreeMap chậm hơn và tốn bộ nhớ hơn (mỗi node có thêm 3 con trỏ), nhưng đổi lại có thứ mà HashMap không có: **thứ tự** và **tra cứu theo khoảng**.

### NavigableMap: hỏi "gần nhất" thay vì "đúng bằng"
| Method | Trả về key | Ví dụ với key 0, 100, 500 |
|---|---|---|
| {{floorKey(x)}} | lớn nhất **≤** x | floorKey(250) = 100, floorKey(100) = 100 |
| {{lowerKey(x)}} | lớn nhất **<** x | lowerKey(100) = 0 |
| {{ceilingKey(x)}} | nhỏ nhất **≥** x | ceilingKey(101) = 500 |
| {{higherKey(x)}} | nhỏ nhất **>** x | higherKey(500) = null |
| {{headMap(x, incl)}} / {{tailMap(x, incl)}} / {{subMap(a, ai, b, bi)}} | view theo khoảng | tailMap(100, true) = 100, 500 |
| {{firstEntry()}} / {{pollFirstEntry()}} / {{descendingMap()}} | đầu, lấy-và-xoá, đảo chiều | |

Các method {{...Entry}} trả về entry tương ứng. Không có key phù hợp thì trả về **null**, nên luôn phải kiểm tra null.

Bài toán kinh điển là **tra bậc**: biểu phí theo bậc số tiền, thuế luỹ tiến, giá có hiệu lực tại một thời điểm, tra dải IP:

~~~java
NavigableMap<Long, Long> feeByTier = new TreeMap<>();
feeByTier.put(0L, 1_100L);              // từ 0đ: phí 1.100đ
feeByTier.put(10_000_000L, 3_300L);     // từ 10 triệu: phí 3.300đ
feeByTier.put(500_000_000L, 11_000L);   // từ 500 triệu: phí 11.000đ
Map.Entry<Long, Long> e = feeByTier.floorEntry(25_000_000L);  // bậc 10 triệu → 3.300
// Không dùng Map: phải duyệt tuyến tính hoặc chuỗi if/else cứng trong code
~~~

Các view ({{headMap}}, {{subMap}}...) **không copy**: chúng nhìn thẳng vào cây gốc, sửa view là sửa map gốc, và {{put}} một key nằm ngoài khoảng của view sẽ ném {{IllegalArgumentException}}. Entry trả về từ {{floorEntry}} và các method tương tự là ảnh chụp bất biến: gọi {{setValue}} sẽ ném {{UnsupportedOperationException}}.

### TreeMap chỉ dùng compare, không dùng equals
Đây là điểm quan trọng nhất của bài. TreeMap quyết định hai key "bằng nhau" khi {{compare(a, b) == 0}}. Nó **không bao giờ gọi** {{equals}} hay {{hashCode}}. Vì vậy Comparator phải **nhất quán với equals**: {{compare(a, b) == 0}} khi và chỉ khi {{a.equals(b)}}. Vi phạm thì:

~~~java
// Comparator chỉ so số tiền: hai giao dịch khác nhau nhưng cùng 500.000đ bị coi là MỘT key
Set<Txn> ranking = new TreeSet<>(Comparator.comparingLong(Txn::amount).reversed());
ranking.add(new Txn("T1", 500_000));
ranking.add(new Txn("T2", 500_000));   // compare == 0 → add trả về false, T2 biến mất im lặng
// Sửa: thêm tiêu chí phụ phân biệt duy nhất
Comparator.comparingLong(Txn::amount).reversed().thenComparing(Txn::id);
~~~

Ví dụ ngược lại trong JDK: {{new BigDecimal("1.0")}} và {{new BigDecimal("1.00")}} **không** equals (khác scale) nhưng {{compareTo}} bằng 0. Bỏ cả hai vào {{HashSet}} được 2 phần tử, vào {{TreeSet}} chỉ còn 1. Với {{TreeMap.put}}, key cũ được giữ, chỉ value bị ghi đè.

### Lỗi production hay gặp
- **Comparator bằng phép trừ**: {{(a, b) -> a.amount() - b.amount()}} tràn số khi giá trị lớn hoặc âm (ví dụ hoàn tiền), cho dấu sai, làm cây sắp xếp sai và tra cứu "không thấy" key đang có. Dùng {{Long.compare}}, {{Comparator.comparingLong}}.
- **Key mutable**: đổi field tham gia so sánh sau khi put thì key nằm sai vị trí trong cây, {{get}} không tìm thấy, giống lỗi key mutable ở HashMap.
- **Null**: với thứ tự tự nhiên, {{put(null, v)}} ném {{NullPointerException}}. Cần null thì dùng {{Comparator.nullsFirst(...)}}.
- **Quên kiểm tra null** của {{floorEntry}} khi giá trị nhỏ hơn bậc thấp nhất, gây NPE ở tầng gọi.
- **Dùng chung giữa nhiều thread**: TreeMap không thread-safe. Cần NavigableMap đồng thời thì dùng {{ConcurrentSkipListMap}} (skip list, O(log n) kỳ vọng, không khoá khi đọc).

> Từ Java 21, {{TreeMap}} là một {{SequencedMap}}: có {{firstEntry()}}, {{lastEntry()}}, {{reversed()}}; nhưng {{putFirst}}/{{putLast}} ném {{UnsupportedOperationException}} vì vị trí do Comparator quyết định.

### Liên hệ phỏng vấn
Interviewer hay hỏi: khi nào chọn TreeMap thay vì HashMap (cần thứ tự hoặc truy vấn khoảng), độ phức tạp và vì sao (cây đỏ-đen cân bằng), và câu bẫy "TreeSet tự nhiên mất phần tử" để xem bạn có biết TreeMap so sánh bằng {{compare}} chứ không phải {{equals}}. Trả lời tốt sẽ kèm một use case thật như biểu phí theo bậc dùng {{floorEntry}}, đúng như bài tập dưới đây.`,
  exercises: [
    {
      title: 'Biểu phí chuyển tiền theo bậc số tiền bằng floorEntry',
      prompt: `Ngân hàng tính phí chuyển khoản theo bậc: mỗi bậc bắt đầu từ một mức tiền {{fromAmount}} (tính cả mức đó) và áp dụng cho tới mức của bậc kế tiếp. Viết {{FeeSchedule}}:

- {{addTier(fromAmount, fee)}}: thêm bậc; thêm lại cùng {{fromAmount}} thì ghi đè phí. {{fromAmount < 0}} thì ném {{IllegalArgumentException}}. Bậc có thể được thêm theo thứ tự bất kỳ.
- {{feeFor(amount)}}: phí của bậc có {{fromAmount}} **lớn nhất mà ≤ amount**. Nếu không có bậc nào như vậy (số tiền nhỏ hơn bậc thấp nhất, hoặc chưa có bậc nào) thì ném {{IllegalArgumentException}}.
- {{nextThreshold(amount)}}: mức bắt đầu của bậc kế tiếp **lớn hơn hẳn** {{amount}} (để báo khách "chuyển từ X trở lên sẽ đổi phí"), không có thì trả về null.

Mỗi thao tác phải là O(log n).`,
      starter: `class FeeSchedule {
    // TODO: chọn cấu trúc dữ liệu phù hợp

    void addTier(long fromAmount, long fee) {
        throw new UnsupportedOperationException("TODO");
    }

    long feeFor(long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    Long nextThreshold(long amount) {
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
    static FeeSchedule standard() {
        FeeSchedule s = new FeeSchedule();
        s.addTier(500_000_000L, 11_000L);     // thêm lộn xộn thứ tự
        s.addTier(0L, 1_100L);
        s.addTier(10_000_000L, 3_300L);
        return s;
    }
    public static void main(String[] args) {
        check("fee inside each tier", () -> {
            FeeSchedule s = standard();
            eq(1_100L, s.feeFor(0L)); eq(1_100L, s.feeFor(2_500_000L));
            eq(3_300L, s.feeFor(25_000_000L)); eq(11_000L, s.feeFor(2_000_000_000L));
        });
        check("boundaries are inclusive at fromAmount", () -> {
            FeeSchedule s = standard();
            eq(1_100L, s.feeFor(9_999_999L)); eq(3_300L, s.feeFor(10_000_000L));
            eq(3_300L, s.feeFor(499_999_999L)); eq(11_000L, s.feeFor(500_000_000L));
            eq(11_000L, s.feeFor(Long.MAX_VALUE));
        });
        check("below lowest tier or empty schedule throws", () -> {
            FeeSchedule s = new FeeSchedule();
            throwsIae(() -> s.feeFor(100L));
            s.addTier(1_000L, 500L);
            throwsIae(() -> s.feeFor(999L));
            eq(500L, s.feeFor(1_000L));
        });
        check("re-adding a tier overwrites its fee", () -> {
            FeeSchedule s = standard();
            s.addTier(10_000_000L, 2_200L);
            eq(2_200L, s.feeFor(10_000_000L)); eq(1_100L, s.feeFor(1L));
        });
        check("negative fromAmount rejected", () -> throwsIae(() -> new FeeSchedule().addTier(-1L, 100L)));
        check("nextThreshold is strictly greater", () -> {
            FeeSchedule s = standard();
            eq(0L, s.nextThreshold(-5L));
            eq(10_000_000L, s.nextThreshold(0L));
            eq(500_000_000L, s.nextThreshold(10_000_000L));
            eq(null, s.nextThreshold(500_000_000L));
            eq(null, new FeeSchedule().nextThreshold(1L));
        });
        check("10000 tiers", () -> {
            FeeSchedule s = new FeeSchedule();
            for (long i = 9_999; i >= 0; i--) s.addTier(i * 1_000L, i);
            eq(1_234L, s.feeFor(1_234_567L)); eq(9_999L, s.feeFor(50_000_000L));
            eq(1_235_000L, s.nextThreshold(1_234_567L));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class FeeSchedule {
    // key = mức bắt đầu của bậc, value = phí; TreeMap giữ key đã sắp xếp
    private final NavigableMap<Long, Long> tiers = new TreeMap<>();

    void addTier(long fromAmount, long fee) {
        if (fromAmount < 0) throw new IllegalArgumentException("fromAmount < 0: " + fromAmount);
        tiers.put(fromAmount, fee);                 // trùng key thì ghi đè
    }

    long feeFor(long amount) {
        Map.Entry<Long, Long> tier = tiers.floorEntry(amount);   // bậc lớn nhất <= amount, O(log n)
        if (tier == null) throw new IllegalArgumentException("Không có bậc phí cho số tiền " + amount);
        return tier.getValue();
    }

    Long nextThreshold(long amount) {
        return tiers.higherKey(amount);             // nhỏ nhất > amount, null nếu không có
    }
}`,
      hints: [
        'Dùng {{TreeMap<Long, Long>}}: key là mức bắt đầu của bậc, value là phí.',
        '{{floorEntry(amount)}} trả về bậc lớn nhất có key ≤ amount, hoặc null nếu amount nhỏ hơn mọi key.',
        'Bậc kế tiếp "lớn hơn hẳn" là {{higherKey}}, không phải {{ceilingKey}} (ceiling trả về chính amount nếu nó trùng một mức).',
      ],
      explain: `{{floorEntry}} chính là câu hỏi "bậc nào đang áp dụng cho số tiền này", trả lời trong O(log n) mà không cần chuỗi if/else hay duyệt danh sách. Thêm một bậc mới chỉ là một lệnh {{put}}, không phải sửa code; trong thực tế biểu phí thường được nạp từ DB hoặc config vào một TreeMap bất biến lúc khởi động.

Lỗi hay gặp:
- Dùng {{ceilingKey}} cho {{nextThreshold}}: khi amount đúng bằng một mức (10.000.000), ceiling trả về chính nó thay vì bậc kế tiếp.
- Quên kiểm tra {{floorEntry}} trả về null: gây {{NullPointerException}} khi unboxing thay vì một lỗi nghiệp vụ rõ ràng.
- Dùng {{HashMap}} rồi duyệt mọi key để tìm bậc: đúng kết quả nhưng O(n) và phụ thuộc thứ tự lặp không xác định nếu viết sai.
- Dùng {{double}} cho tiền: luôn dùng {{long}} (đơn vị nhỏ nhất) hoặc {{BigDecimal}}.`,
    },
    {
      title: 'Comparator xếp hạng giao dịch nhất quán với equals',
      prompt: `Hệ thống giám sát cần bảng xếp hạng giao dịch theo **số tiền giảm dần** bằng {{TreeSet<Txn>}}. Phiên bản hiện tại dùng {{Comparator.comparingLong(Txn::amount).reversed()}} và báo cáo bị **thiếu giao dịch** mỗi khi hai giao dịch cùng số tiền.

Viết {{Rankings.byAmountDesc()}} trả về Comparator:
- Số tiền lớn xếp trước. Số tiền có thể âm (hoàn tiền) và có thể là {{Long.MIN_VALUE}}/{{Long.MAX_VALUE}}: không được tràn số.
- Cùng số tiền thì {{id}} nhỏ hơn (thứ tự chữ cái) xếp trước.
- Nhất quán với {{equals}} của record: {{compare(a, b) == 0}} khi và chỉ khi {{a.equals(b)}}.`,
      starter: `record Txn(String id, long amount) {}

class Rankings {
    static Comparator<Txn> byAmountDesc() {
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
    static List<String> ids(Collection<Txn> c) {
        List<String> r = new ArrayList<>();
        for (Txn t : c) r.add(t.id());
        return r;
    }
    public static void main(String[] args) {
        check("larger amount first", () -> {
            TreeSet<Txn> s = new TreeSet<>(Rankings.byAmountDesc());
            s.add(new Txn("A", 100)); s.add(new Txn("B", 900)); s.add(new Txn("C", 500));
            eq(List.of("B", "C", "A"), ids(s));
        });
        check("equal amounts are all kept, ordered by id", () -> {
            TreeSet<Txn> s = new TreeSet<>(Rankings.byAmountDesc());
            s.add(new Txn("T3", 500_000)); s.add(new Txn("T1", 500_000)); s.add(new Txn("T2", 500_000)); s.add(new Txn("T0", 1));
            eq(4, s.size());
            eq(List.of("T1", "T2", "T3", "T0"), ids(s));
        });
        check("extreme and negative amounts do not overflow", () -> {
            TreeSet<Txn> s = new TreeSet<>(Rankings.byAmountDesc());
            s.add(new Txn("min", Long.MIN_VALUE)); s.add(new Txn("max", Long.MAX_VALUE));
            s.add(new Txn("refund", -1)); s.add(new Txn("zero", 0)); s.add(new Txn("big", 3_000_000_000L));
            eq(List.of("max", "big", "zero", "refund", "min"), ids(s));
        });
        check("consistent with equals", () -> {
            Comparator<Txn> c = Rankings.byAmountDesc();
            Txn[] xs = { new Txn("A", 5), new Txn("A", 5), new Txn("B", 5), new Txn("A", 6), new Txn("A", -5) };
            for (Txn a : xs) for (Txn b : xs) {
                boolean same = c.compare(a, b) == 0;
                if (same != a.equals(b)) throw new AssertionError("compare(" + a + ", " + b + ") = " + c.compare(a, b) + " nhưng equals = " + a.equals(b));
                if (Integer.signum(c.compare(a, b)) != -Integer.signum(c.compare(b, a))) throw new AssertionError("không phản xứng: " + a + " vs " + b);
            }
        });
        check("TreeMap lookup with an equal key", () -> {
            TreeMap<Txn, String> m = new TreeMap<>(Rankings.byAmountDesc());
            m.put(new Txn("X", 700), "flagged");
            eq("flagged", m.get(new Txn("X", 700)));
            eq(null, m.get(new Txn("Y", 700)));
            eq(1, m.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Txn(String id, long amount) {}

class Rankings {
    static Comparator<Txn> byAmountDesc() {
        // comparingLong dùng Long.compare bên trong: không trừ nên không tràn số
        return Comparator.comparingLong(Txn::amount).reversed()
                .thenComparing(Txn::id);   // tiêu chí phụ: phân biệt hai giao dịch cùng số tiền
    }
}`,
      hints: [
        'Bắt đầu từ {{Comparator.comparingLong(Txn::amount).reversed()}}; nó dùng {{Long.compare}} nên an toàn với giá trị cực trị.',
        'Thêm {{.thenComparing(Txn::id)}}: hai giao dịch chỉ "bằng nhau" khi cùng cả số tiền lẫn id, đúng như equals của record.',
      ],
      explain: `TreeSet coi hai phần tử là trùng khi {{compare == 0}}, nên Comparator chỉ so số tiền khiến giao dịch thứ hai cùng số tiền bị {{add}} trả về false và biến mất khỏi báo cáo, không có exception nào. Thêm tiêu chí phụ là {{id}} (duy nhất) làm Comparator nhất quán với equals.

Thứ tự trong chuỗi quan trọng: {{comparingLong(...).reversed().thenComparing(Txn::id)}} chỉ đảo chiều số tiền. Nếu viết {{comparingLong(...).thenComparing(Txn::id).reversed()}} thì cả id cũng bị đảo (T3 trước T1).

Lỗi hay gặp:
- {{(a, b) -> (int) (b.amount() - a.amount())}}: hiệu của hai long có thể tràn, và ép về int cắt mất 32 bit cao, nên 3.000.000.000 so với 0 có thể ra số âm. Kết quả: cây sắp sai, {{contains}} trả về false với phần tử đang có, và {{Collections.sort}} đôi khi ném "Comparison method violates its general contract".
- Viết tay {{-Long.compare(a, b)}} vẫn đúng, nhưng {{-a.compareTo(b)}} với một compareTo tự viết trả về {{Integer.MIN_VALUE}} thì đổi dấu vẫn ra chính nó. Dùng {{reversed()}} hoặc đảo tham số {{Long.compare(b, a)}} an toàn hơn.`,
    },
  ],
  check: [
    {
      q: 'Thêm {{new BigDecimal("1.0")}} và {{new BigDecimal("1.00")}} vào một {{HashSet}} và một {{TreeSet}}. Kích thước mỗi set là bao nhiêu?',
      options: ['HashSet 1, TreeSet 1', 'HashSet 2, TreeSet 2', 'HashSet 2, TreeSet 1', 'HashSet 1, TreeSet 2'],
      answer: 2,
      explain: `{{BigDecimal.equals}} so cả giá trị lẫn scale nên "1.0" và "1.00" khác nhau, và hashCode cũng khác: HashSet giữ 2. {{compareTo}} chỉ so giá trị nên trả về 0: TreeSet coi là trùng, giữ 1. Đây là ví dụ kinh điển của thứ tự tự nhiên **không** nhất quán với equals. Các phương án còn lại giả định hai set dùng cùng một tiêu chí so sánh, điều không đúng.`,
    },
    {
      q: 'TreeMap có các key 0, 100, 500. {{floorKey(100)}} và {{lowerKey(100)}} lần lượt trả về gì?',
      options: ['100 và 0', '0 và 0', '100 và 100', '100 và null'],
      answer: 0,
      explain: `floor là "lớn nhất ≤ x" nên lấy chính 100; lower là "lớn nhất < x" (chặt) nên lấy 0. null chỉ xảy ra khi không có key nào nhỏ hơn, ví dụ {{lowerKey(0)}}. Nhầm floor với lower là lỗi biên phổ biến khi tính biểu phí theo bậc.`,
    },
    {
      q: 'Comparator {{(a, b) -> (int) (a.amount() - b.amount())}} với {{amount}} kiểu long. Vấn đề là gì?',
      options: ['Không có vấn đề, chỉ chậm hơn Long.compare', 'Phép trừ có thể tràn và ép kiểu cắt bit, cho dấu sai nên TreeMap/sort hoạt động sai', 'Lỗi biên dịch vì lambda không trả về int', 'Chỉ sai khi amount bằng 0'],
      answer: 1,
      explain: `Hiệu của hai long có thể vượt phạm vi long (ví dụ MAX và số âm), còn ép về int thì bỏ 32 bit cao: hiệu 3.000.000.000 thành một số âm. Dấu sai làm vi phạm hợp đồng compare: cây sắp sai chỗ, tìm không thấy key, sort có thể ném IllegalArgumentException. Lambda có ép {{(int)}} nên biên dịch bình thường; còn giá trị 0 là trường hợp vô hại nhất.`,
    },
  ],
  related: ['collections-006', 'collections-013', 'core-012'],
  tags: ['TreeMap', 'NavigableMap', 'Comparator', 'floorEntry', 'BigDecimal'],
},
{
  id: 'lesson-collections-005',
  track: 'collections',
  order: 5,
  title: 'PriorityQueue (heap) và ArrayDeque: top-K trên luồng dữ liệu và cửa sổ trượt',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô tả binary heap nằm trong một mảng, vì sao {{offer}}/{{poll}} là O(log n) còn {{peek}} là O(1)',
    'Giải bài top-K trên luồng dữ liệu lớn bằng min-heap kích thước K với O(n log K) thời gian và O(K) bộ nhớ',
    'Chọn {{ArrayDeque}} thay cho {{Stack}}/{{LinkedList}}, và dùng deque đơn điệu cho bài cửa sổ trượt O(n)',
  ],
  body: `### PriorityQueue là binary heap nằm trong một mảng
{{PriorityQueue}} không sắp xếp toàn bộ dữ liệu. Nó chỉ giữ **tính chất heap**: mỗi node nhỏ hơn hoặc bằng hai con của nó (min-heap theo thứ tự tự nhiên hoặc Comparator). Vì vậy phần tử nhỏ nhất luôn ở **gốc**, còn các phần tử khác chỉ "gần đúng" thứ tự.

Cây heap là cây nhị phân **đầy đủ** nên được lưu gọn trong mảng {{Object[] queue}} mà không cần con trỏ: node ở chỉ số {{i}} có con ở {{2i + 1}} và {{2i + 2}}, cha ở {{(i - 1) / 2}}.

Ví dụ mảng {{[1, 3, 2, 7, 4, 5]}} (chỉ số 0 đến 5) chính là cây dưới đây. Mỗi node ghi "giá trị · chỉ số"; con của node {{3}} (i=1) nằm ở i=3 (giá trị 7) và i=4 (giá trị 4):

~~~flow
title: Min-heap [1, 3, 2, 7, 4, 5] lưu phẳng trong mảng
dir: TB
r0((1 · i=0)) -> r1((3 · i=1)): 2i + 1
r0 -> r2((2 · i=2)): 2i + 2
r1 -> r3((7 · i=3)): 2i + 1
r1 -> r4((4 · i=4)): 2i + 2
r2 -> r5((5 · i=5)): 2i + 1
~~~

- {{offer(e)}}: đặt {{e}} vào cuối mảng rồi **sift-up**: so với cha, nhỏ hơn thì đổi chỗ, lặp lại. Tối đa chiều cao cây: **O(log n)**.
- {{poll()}}: lấy gốc, đưa phần tử cuối lên gốc rồi **sift-down**: đổi chỗ với con nhỏ hơn cho tới khi đúng vị trí. **O(log n)**.
- {{peek()}}: đọc {{queue[0]}}: **O(1)**.
- {{remove(o)}} / {{contains(o)}}: phải duyệt tuyến tính: **O(n)**.
- {{new PriorityQueue<>(collection)}}: dựng heap từ dưới lên (heapify) trong **O(n)**, nhanh hơn n lần {{offer}}.

Capacity mặc định là 11; khi đầy, mảng tăng gần gấp đôi lúc còn nhỏ (dưới 64) và thêm 50% lúc đã lớn.

### Những điều PriorityQueue KHÔNG làm
- **Iterator và toString không theo thứ tự ưu tiên**: in một PriorityQueue ra là in mảng heap. Muốn lấy theo thứ tự thì {{poll}} lần lượt.
- **Không ổn định**: hai phần tử bằng nhau ra theo thứ tự bất kỳ. Cần FIFO khi bằng nhau thì thêm số thứ tự vào Comparator.
- **Không tự sắp lại khi phần tử thay đổi**: sửa field làm thay đổi độ ưu tiên của một phần tử đang nằm trong heap sẽ phá tính chất heap. Phải {{remove}} rồi {{offer}} lại.
- Không cho {{null}}, không thread-safe. Bản đồng thời là {{PriorityBlockingQueue}}, nhưng nó **không giới hạn kích thước**: producer nhanh hơn consumer thì heap phình đến OutOfMemoryError.
- Muốn max-heap: {{new PriorityQueue<>(Comparator.reverseOrder())}}.

### Top-K trên luồng dữ liệu: min-heap kích thước K
Cần 100 giao dịch lớn nhất trong 100 triệu giao dịch đọc dần từ Kafka hay file? Sắp xếp tất cả tốn O(n log n) và phải giữ cả n phần tử trong RAM. Mẹo là giữ một **min-heap chỉ K phần tử**: gốc là giao dịch **nhỏ nhất trong top hiện tại**, tức "ngưỡng vào top".

~~~java
PriorityQueue<Long> heap = new PriorityQueue<>();   // min-heap: gốc = nhỏ nhất trong top-K
for (long amount : stream) {
    if (heap.size() < k) heap.offer(amount);
    else if (amount > heap.peek()) {               // lớn hơn ngưỡng: thay chỗ phần tử nhỏ nhất
        heap.poll();
        heap.offer(amount);
    }                                               // nhỏ hơn ngưỡng: bỏ qua trong O(1)
}
~~~

Vì sao dùng **min**-heap cho bài tìm phần tử **lớn** nhất? Vì ta cần loại nhanh phần tử yếu nhất trong top, và nó nằm ngay ở gốc. Thời gian O(n log K), bộ nhớ O(K). Với K = 100, log K ≈ 7, gần như tuyến tính.

### ArrayDeque: mảng vòng cho cả stack lẫn queue
{{ArrayDeque}} là một mảng vòng với hai chỉ số {{head}} và {{tail}}. Thêm/lấy ở cả hai đầu chỉ là dịch chỉ số theo modulo độ dài mảng, nên **O(1)** (amortized vì thỉnh thoảng mảng phải grow). Nó không cho {{null}} vì dùng null để đánh dấu ô trống.

| Cấu trúc | Làm stack/queue | Vấn đề |
|---|---|---|
| {{Stack}} | {{push}}/{{pop}} | kế thừa {{Vector}}: mọi method {{synchronized}}, lộ cả {{get(i)}}, {{add(i, e)}} phá trừu tượng stack |
| {{LinkedList}} | Deque đầy đủ | mỗi phần tử một node 24 byte, đuổi con trỏ, cache locality kém |
| {{ArrayDeque}} | Deque đầy đủ | nhanh nhất cho đơn luồng; không null, không thread-safe |
| {{ArrayBlockingQueue}} / {{LinkedBlockingDeque}} | producer-consumer | có khoá và chặn khi đầy/rỗng, dùng khi nhiều thread |

Javadoc của ArrayDeque ghi rõ: nhiều khả năng nhanh hơn {{Stack}} khi dùng làm stack và nhanh hơn {{LinkedList}} khi dùng làm queue. Dùng làm stack thì gọi {{push}}/{{pop}}/{{peek}} (thao tác ở đầu); làm queue thì {{offer}}/{{poll}}. Mỗi thao tác có hai biến thể: {{addFirst}}/{{removeFirst}} ném exception khi lỗi, {{offerFirst}}/{{pollFirst}} trả về false/null.

### Cửa sổ trượt với deque đơn điệu
Bài "giá trị lớn nhất trong mỗi cửa sổ k phần tử liên tiếp" (độ trễ cao nhất trong k request gần nhất, giá cao nhất trong k phút): cách ngây thơ là O(n·k). Dùng deque chứa **chỉ số**, giữ các giá trị tương ứng **giảm dần** từ đầu tới cuối:

1. Bỏ ở đầu deque chỉ số đã trượt ra khỏi cửa sổ.
2. Bỏ ở cuối deque mọi chỉ số có giá trị ≤ giá trị mới: chúng không bao giờ còn là max được nữa, vì phần tử mới vừa lớn hơn vừa ở lâu hơn trong cửa sổ.
3. Thêm chỉ số mới vào cuối; đầu deque chính là max của cửa sổ.

Mỗi chỉ số vào deque một lần và ra tối đa một lần, nên tổng cộng **O(n)**.

> Lỗi production hay gặp: dùng {{Stack}} vì "tên dễ hiểu" (trả giá synchronized trên đường nóng), in PriorityQueue ra log rồi tưởng nó đã sắp xếp, dùng PriorityBlockingQueue không giới hạn làm hàng đợi job, và thêm {{null}} vào ArrayDeque gây NPE ở chỗ khó đoán.

### Liên hệ phỏng vấn
Interviewer hay hỏi: heap lưu trong mảng thế nào và độ phức tạp từng thao tác, top-K vì sao dùng min-heap và tốn bao nhiêu bộ nhớ, vì sao {{Stack}} bị khuyên tránh, và bài sliding window maximum. Câu hỏi đào sâu kiểu senior: top-K **phân tán** (mỗi node tính top-K cục bộ rồi gộp các heap lại, vì top-K toàn cục chắc chắn nằm trong hợp của các top-K cục bộ), và khi nào cần heap có hỗ trợ cập nhật độ ưu tiên (Dijkstra) mà PriorityQueue không có.`,
  exercises: [
    {
      title: 'Top-K giao dịch lớn nhất trên luồng dữ liệu',
      prompt: `Viết {{TopKTracker}} nhận lần lượt các giao dịch từ một luồng rất dài và luôn trả lời được "K giao dịch lớn nhất tính đến lúc này":

- Constructor {{TopKTracker(k)}}: {{k <= 0}} thì ném {{IllegalArgumentException}}.
- {{offer(txn)}}: nhận một giao dịch. Chỉ được giữ **tối đa k** giao dịch trong bộ nhớ (test kiểm tra qua {{retained()}}).
- {{top()}}: danh sách tối đa k giao dịch lớn nhất, sắp **giảm dần theo amount**; cùng amount thì {{id}} nhỏ hơn đứng trước (và được ưu tiên giữ lại). Gọi {{top()}} **không** được làm thay đổi trạng thái.
- {{retained()}}: số giao dịch đang giữ.

Mục tiêu O(log k) cho mỗi {{offer}}.`,
      starter: `record Txn(String id, long amount) {}

class TopKTracker {
    private final int k;

    TopKTracker(int k) {
        this.k = k;
    }

    void offer(Txn t) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Txn> top() {
        throw new UnsupportedOperationException("TODO");
    }

    int retained() {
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
    static List<String> ids(List<Txn> l) {
        List<String> r = new ArrayList<>();
        for (Txn t : l) r.add(t.id());
        return r;
    }
    public static void main(String[] args) {
        check("top 3 of 8", () -> {
            TopKTracker t = new TopKTracker(3);
            long[] a = { 50, 900, 20, 700, 300, 1000, 10, 650 };
            for (int i = 0; i < a.length; i++) t.offer(new Txn("T" + i, a[i]));
            eq(List.of("T5", "T1", "T3"), ids(t.top()));
            eq(3, t.retained());
        });
        check("fewer than k items", () -> {
            TopKTracker t = new TopKTracker(5);
            eq(List.of(), t.top());
            t.offer(new Txn("a", 1)); t.offer(new Txn("b", 3));
            eq(List.of("b", "a"), ids(t.top()));
        });
        check("ties: smaller id wins and comes first", () -> {
            TopKTracker t = new TopKTracker(2);
            t.offer(new Txn("C", 100)); t.offer(new Txn("B", 100)); t.offer(new Txn("D", 100)); t.offer(new Txn("A", 100));
            eq(List.of("A", "B"), ids(t.top()));
        });
        check("k = 1 and negative amounts", () -> {
            TopKTracker t = new TopKTracker(1);
            t.offer(new Txn("r1", -500)); t.offer(new Txn("r2", -20)); t.offer(new Txn("r3", -300));
            eq(List.of("r2"), ids(t.top()));
        });
        check("top() does not consume", () -> {
            TopKTracker t = new TopKTracker(2);
            t.offer(new Txn("x", 5)); t.offer(new Txn("y", 9));
            eq(t.top(), t.top());
            t.offer(new Txn("z", 7));
            eq(List.of("y", "z"), ids(t.top()));
        });
        check("invalid k", () -> {
            try { new TopKTracker(0); } catch (IllegalArgumentException e) { return; }
            throw new AssertionError("k = 0 phải ném IllegalArgumentException");
        });
        check("200000-item stream matches full sort, memory bounded", () -> {
            Random rnd = new Random(42);
            TopKTracker t = new TopKTracker(100);
            List<Txn> all = new ArrayList<>();
            for (int i = 0; i < 200_000; i++) {
                Txn x = new Txn(String.format("TX%06d", i), rnd.nextInt(5_000_000));
                all.add(x); t.offer(x);
                if (t.retained() > 100) throw new AssertionError("giữ " + t.retained() + " > k phần tử");
            }
            all.sort(Comparator.comparingLong(Txn::amount).reversed().thenComparing(Txn::id));
            eq(all.subList(0, 100), t.top());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Txn(String id, long amount) {}

class TopKTracker {
    // "tốt hơn" = amount lớn hơn, cùng amount thì id nhỏ hơn
    private static final Comparator<Txn> BEST_FIRST =
            Comparator.comparingLong(Txn::amount).reversed().thenComparing(Txn::id);

    private final int k;
    private final PriorityQueue<Txn> heap;   // gốc = giao dịch KÉM nhất trong top hiện tại

    TopKTracker(int k) {
        if (k <= 0) throw new IllegalArgumentException("k must be > 0");
        this.k = k;
        this.heap = new PriorityQueue<>(k, BEST_FIRST.reversed());   // min-heap theo "độ tốt"
    }

    void offer(Txn t) {
        if (heap.size() < k) {
            heap.offer(t);
        } else if (BEST_FIRST.compare(t, heap.peek()) < 0) {        // t tốt hơn phần tử kém nhất
            heap.poll();                                             // O(log k)
            heap.offer(t);                                           // O(log k)
        }
    }

    List<Txn> top() {
        List<Txn> result = new ArrayList<>(heap);   // copy: không đụng vào heap
        result.sort(BEST_FIRST);                    // O(k log k), iterator của heap không có thứ tự
        return result;
    }

    int retained() {
        return heap.size();
    }
}`,
      hints: [
        'Dùng một {{PriorityQueue<Txn>}} mà gốc là giao dịch **kém nhất** trong top: so sánh theo amount tăng dần, cùng amount thì id **giảm dần**.',
        'Khi heap đã đủ k: chỉ khi giao dịch mới tốt hơn {{heap.peek()}} mới {{poll}} rồi {{offer}}.',
        '{{top()}}: copy heap sang một ArrayList rồi sort; đừng {{poll}} trên heap thật, và đừng tin thứ tự của iterator.',
      ],
      explain: `Heap giữ đúng k phần tử, gốc là "ngưỡng vào top". Giao dịch mới kém hơn ngưỡng bị loại trong O(1) chỉ bằng một lần {{peek}}; tốt hơn thì thay chỗ ngưỡng trong O(log k). Tổng O(n log k) thời gian và O(k) bộ nhớ, nên chạy được trên luồng vô hạn.

Định nghĩa thứ tự **một lần** ({{BEST_FIRST}}) rồi đảo ngược cho heap giúp hai nơi (heap và kết quả) không bao giờ lệch nhau, kể cả quy tắc phá hoà theo id.

Lỗi hay gặp:
- Dùng max-heap chứa mọi phần tử rồi poll k lần: đúng nhưng O(n) bộ nhớ, test {{retained()}} sẽ bắt.
- Trả về {{new ArrayList<>(heap)}} mà không sort: iterator của PriorityQueue duyệt theo mảng heap, không theo thứ tự.
- Cài {{top()}} bằng cách poll hết heap: lần gọi thứ hai trả về rỗng.
- Quên phá hoà: với các amount bằng nhau, phần tử nào được giữ lại sẽ phụ thuộc thứ tự đến, kết quả không xác định.`,
    },
    {
      title: 'Giá trị lớn nhất trong cửa sổ trượt bằng ArrayDeque',
      prompt: `Hệ thống giám sát cần **độ trễ cao nhất trong mỗi k request liên tiếp**. Viết {{Windows.maxInWindows(int[] values, int k)}} trả về mảng gồm {{values.length - k + 1}} giá trị, phần tử thứ i là max của {{values[i]}} .. {{values[i + k - 1]}}.

- {{k <= 0}}: ném {{IllegalArgumentException}}.
- {{values.length < k}} (kể cả mảng rỗng): trả về mảng rỗng.
- Yêu cầu **O(n)** bằng một {{ArrayDeque<Integer>}} chứa chỉ số (deque đơn điệu), không dùng cách duyệt lại k phần tử cho mỗi cửa sổ.

Ví dụ: {{[1, 3, -1, -3, 5, 3, 6, 7]}}, k = 3 → {{[3, 3, 5, 5, 6, 7]}}.`,
      starter: `class Windows {
    static int[] maxInWindows(int[] values, int k) {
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
    static void eqArr(int[] expected, int[] actual) {
        if (!Arrays.equals(expected, actual)) throw new AssertionError("expected " + Arrays.toString(expected) + " got " + Arrays.toString(actual));
    }
    static int[] brute(int[] v, int k) {
        if (v.length < k) return new int[0];
        int[] r = new int[v.length - k + 1];
        for (int i = 0; i + k <= v.length; i++) {
            int m = Integer.MIN_VALUE;
            for (int j = i; j < i + k; j++) m = Math.max(m, v[j]);
            r[i] = m;
        }
        return r;
    }
    public static void main(String[] args) {
        check("classic example", () -> eqArr(new int[] { 3, 3, 5, 5, 6, 7 }, Windows.maxInWindows(new int[] { 1, 3, -1, -3, 5, 3, 6, 7 }, 3)));
        check("k = 1 returns the input", () -> eqArr(new int[] { 4, -2, 9 }, Windows.maxInWindows(new int[] { 4, -2, 9 }, 1)));
        check("k = n returns one max", () -> eqArr(new int[] { 9 }, Windows.maxInWindows(new int[] { 4, 9, -2, 8 }, 4)));
        check("shorter than k or empty", () -> {
            eqArr(new int[0], Windows.maxInWindows(new int[] { 1, 2 }, 3));
            eqArr(new int[0], Windows.maxInWindows(new int[0], 1));
        });
        check("k <= 0 throws", () -> {
            try { Windows.maxInWindows(new int[] { 1 }, 0); } catch (IllegalArgumentException e) { return; }
            throw new AssertionError("k = 0 phải ném IllegalArgumentException");
        });
        check("duplicates, increasing and decreasing runs", () -> {
            eqArr(new int[] { 4, 4, 4, 4 }, Windows.maxInWindows(new int[] { 4, 4, 4, 2, 4 }, 2));
            eqArr(new int[] { 3, 4, 5 }, Windows.maxInWindows(new int[] { 1, 2, 3, 4, 5 }, 3));
            eqArr(new int[] { 5, 4, 3 }, Windows.maxInWindows(new int[] { 5, 4, 3, 2, 1 }, 3));
            eqArr(new int[] { Integer.MIN_VALUE, Integer.MAX_VALUE }, Windows.maxInWindows(new int[] { Integer.MIN_VALUE, Integer.MIN_VALUE, Integer.MAX_VALUE }, 2));
        });
        check("random arrays match brute force", () -> {
            Random rnd = new Random(7);
            for (int t = 0; t < 300; t++) {
                int n = rnd.nextInt(60), k = 1 + rnd.nextInt(10);
                int[] v = new int[n];
                for (int i = 0; i < n; i++) v[i] = rnd.nextInt(41) - 20;
                eqArr(brute(v, k), Windows.maxInWindows(v, k));
            }
        });
        check("large input", () -> {
            Random rnd = new Random(11);
            int[] v = new int[300_000];
            for (int i = 0; i < v.length; i++) v[i] = rnd.nextInt(1_000_000);
            eqArr(brute(v, 50), Windows.maxInWindows(v, 50));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Windows {
    static int[] maxInWindows(int[] values, int k) {
        if (k <= 0) throw new IllegalArgumentException("k must be > 0");
        int n = values.length;
        if (n < k) return new int[0];
        int[] result = new int[n - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();      // chỉ số, giá trị giảm dần từ đầu tới cuối
        for (int i = 0; i < n; i++) {
            if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();       // trượt ra khỏi cửa sổ
            while (!dq.isEmpty() && values[dq.peekLast()] <= values[i]) dq.pollLast();  // không bao giờ còn là max
            dq.offerLast(i);
            if (i >= k - 1) result[i - k + 1] = values[dq.peekFirst()];         // đầu deque = max
        }
        return result;
    }
}`,
      hints: [
        'Deque lưu **chỉ số** chứ không lưu giá trị, để biết phần tử nào đã trượt ra khỏi cửa sổ (chỉ số ≤ i - k).',
        'Trước khi thêm i: bỏ ở cuối mọi chỉ số có giá trị ≤ {{values[i]}}. Như vậy giá trị trong deque luôn giảm dần và đầu deque là max.',
        'Bắt đầu ghi kết quả khi {{i >= k - 1}}, vào ô {{i - k + 1}}.',
      ],
      explain: `Tại sao bỏ được phần tử ở cuối deque khi gặp giá trị lớn hơn hoặc bằng? Vì phần tử mới vừa **lớn hơn hoặc bằng**, vừa **rời cửa sổ muộn hơn**, nên trong mọi cửa sổ tương lai chứa phần tử cũ thì phần tử mới cũng có mặt và không nhỏ hơn. Phần tử cũ không bao giờ là đáp án duy nhất nữa. Mỗi chỉ số vào deque một lần và ra tối đa một lần, nên tổng là O(n) dù có vòng while lồng bên trong.

Lỗi hay gặp:
- Lưu giá trị thay vì chỉ số: không biết khi nào phần tử hết hạn, nhất là khi có giá trị trùng.
- Dùng {{PriorityQueue}}: cũng ra kết quả nhưng xoá phần tử hết hạn là {{remove(o)}} O(k), tổng O(n·k); hoặc phải xoá lười (lazy deletion) rồi O(n log n).
- Dùng {{Stack}}/{{LinkedList}}: đúng nhưng chậm hơn {{ArrayDeque}}. Lưu ý {{Deque<Integer>}} so sánh {{dq.peekFirst() <= i - k}} là unboxing nên an toàn; nhưng so hai {{Integer}} bằng {{==}} thì sai ngoài vùng cache -128..127.`,
    },
  ],
  check: [
    {
      q: 'Bạn {{offer}} lần lượt 5, 1, 4, 2 vào một {{PriorityQueue<Integer>}} rồi {{System.out.println(pq)}}. Điều nào đúng?',
      options: ['Luôn in [1, 2, 4, 5]', 'In theo thứ tự mảng heap bên trong, ví dụ [1, 2, 4, 5] hoặc không theo thứ tự tăng dần; chỉ phần tử đầu chắc chắn là nhỏ nhất', 'In theo thứ tự thêm vào [5, 1, 4, 2]', 'Ném UnsupportedOperationException vì PriorityQueue không hỗ trợ toString'],
      answer: 1,
      explain: `{{toString}} dùng iterator, mà iterator duyệt mảng heap theo chỉ số. Mảng heap chỉ đảm bảo {{queue[0]}} là nhỏ nhất; các vị trí khác chỉ thoả tính chất heap. Ở ví dụ này kết quả là [1, 2, 4, 5] một cách tình cờ (với 5, 1, 4, 2, 3 thì ra [1, 2, 4, 5, 3]). Nó không giữ thứ tự thêm vào, và toString hoạt động bình thường. Muốn có thứ tự thì poll lần lượt.`,
    },
    {
      q: 'Tìm 100 giao dịch lớn nhất trong 100 triệu giao dịch đọc dần từ luồng. Cách nào tối ưu và độ phức tạp là gì?',
      options: ['Max-heap chứa tất cả rồi poll 100 lần: O(n) bộ nhớ', 'Sort toàn bộ: O(n log n) thời gian, O(n) bộ nhớ', 'Min-heap giữ 100 phần tử: O(n log K) thời gian, O(K) bộ nhớ', 'TreeSet chứa tất cả: O(n log n)'],
      answer: 2,
      explain: `Min-heap kích thước K có gốc là ngưỡng vào top: phần tử nhỏ hơn bị loại sau một lần peek, lớn hơn thì thay gốc trong O(log K). Bộ nhớ chỉ K phần tử nên chạy được trên luồng. Ba cách còn lại đều phải giữ cả 100 triệu phần tử trong RAM; sort và TreeSet còn tốn O(n log n), và TreeSet với comparator chỉ theo amount còn làm mất các giao dịch bằng tiền.`,
    },
    {
      q: 'Vì sao khuyên dùng {{ArrayDeque}} thay cho {{Stack}} làm stack?',
      options: ['Stack không có method pop', 'Stack kế thừa Vector: mọi method synchronized gây tốn kém không cần thiết, và lộ các method truy cập theo chỉ số phá trừu tượng stack', 'ArrayDeque thread-safe còn Stack thì không', 'ArrayDeque cho phép phần tử null còn Stack thì không'],
      answer: 1,
      explain: `{{Stack extends Vector}} nên mỗi push/pop đều lấy khoá, và cho phép {{get(i)}}, {{add(i, e)}}, {{remove(i)}} trên "stack". ArrayDeque là mảng vòng không khoá, nhanh hơn. Ngược lại với các phương án sai: Stack có pop; ArrayDeque **không** thread-safe; và ArrayDeque **cấm** null (Stack thì cho phép).`,
    },
  ],
  related: ['collections-009', 'collections-010', 'collections-007'],
  tags: ['PriorityQueue', 'heap', 'top-K', 'ArrayDeque', 'sliding window'],
},
{
  id: 'lesson-collections-006',
  track: 'collections',
  order: 6,
  title: 'Iterator từ bên trong: modCount, fail-fast, removeIf, ListIterator và tự viết một Iterable',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích {{ConcurrentModificationException}} sinh ra từ {{modCount}}/{{expectedModCount}} và vì sao code sai vẫn có thể KHÔNG ném exception',
    'Kể được 4 cách xoá phần tử an toàn khi đang lặp và chi phí của từng cách trên {{ArrayList}}/{{HashMap}}',
    'Phân biệt iterator fail-fast, snapshot ({{CopyOnWriteArrayList}}) và weakly consistent ({{ConcurrentHashMap}})',
    'Viết một {{Iterable}}/{{Iterator}} đúng hợp đồng và vì sao {{hasNext}} phải idempotent',
  ],
  body: `### for-each chỉ là Iterator đội lốt
{{orders}} là một {{Collection}} thì vòng {{for (Order o : orders)}} được compiler dịch thành đúng ba bước: gọi {{orders.iterator()}}, lặp {{while (it.hasNext())}}, rồi {{Order o = it.next()}}. Không có gì khác, nên mọi quy tắc của {{Iterator}} đều áp dụng cho for-each. Ngoại lệ duy nhất: lặp trên **mảng** thì compiler dùng chỉ số {{0..length-1}}, không có iterator nên cũng không có fail-fast.

{{Iterator}} có ba method và một hợp đồng mà Javadoc nói rõ nhưng ít người đọc:

1. {{hasNext()}} gọi bao nhiêu lần cũng được và **không được làm đổi trạng thái**. Muốn vậy iterator thật phải **đọc trước (prefetch)** phần tử kế tiếp vào một field, còn {{next()}} chỉ việc trả field đó.
2. {{next()}} ném {{NoSuchElementException}} khi đã cạn, chứ không trả {{null}}.
3. {{remove()}} chỉ hợp lệ sau một {{next()}} thành công và **tối đa một lần cho mỗi lần {{next()}}**; gọi sai thì ném {{IllegalStateException}}.

### modCount và expectedModCount: gốc của ConcurrentModificationException
Mỗi {{ArrayList}}, {{HashMap}}, {{LinkedHashMap}}, {{TreeMap}} đều có một field {{int modCount}} tăng lên mỗi lần **thay đổi cấu trúc**: {{add}}, {{remove}}, {{clear}}, {{put}} một key **chưa có** trong map. Khi bạn gọi {{iterator()}}, iterator chép {{modCount}} vào {{expectedModCount}} của riêng nó, rồi so hai giá trị ở mỗi bước:

~~~flow
title: Iterator phát hiện sửa cấu trúc nhờ modCount
dir: TB
sinh[Iterator được tạo] -> chep[Chép modCount lúc bắt đầu]
chep -> nxt[next được gọi]
nxt -> bang{modCount còn bằng expected?}
bang -> lay[Lấy phần tử kế tiếp]: có
bang -> cme((Ném ConcurrentModificationException)): không
lay -> nxt: gọi tiếp
~~~
Chỉ next() kiểm tra modCount, còn hasNext() thì không, nên có trường hợp (ví dụ xoá phần tử kế cuối) vòng lặp kết thúc mà không ném lỗi, dù code vẫn sai.

~~~java
// Phóng thích HashMap.KeyIterator.nextNode() va ArrayList.Itr.next()
public E next() {
    if (modCount != expectedModCount)
        throw new ConcurrentModificationException();   // "collection đã đổi từ lúc tôi bắt đầu lặp"
    ...
}
~~~

Ba hệ quả mà ứng viên hay trả lời sai:

- **Một thread cũng ném được CME.** Tên exception gợi tới race, nhưng đây là cơ chế *fail-fast* để bắt lỗi logic: sửa cấu trúc bằng con đường khác iterator ({{map.remove(k)}}, {{list.remove(o)}}, {{list.add(...)}}) làm {{modCount}} nhảy, và iterator phát hiện ở lần {{next()}} kế tiếp.
- **Không phải mọi thao tác sửa đều bị cấm.** {{list.set(i, x)}}, {{entry.setValue(v)}} và {{put}} đè lên key đã có **không** đổi {{modCount}}, nên vẫn an toàn khi đang lặp.
- **Code sai có thể im lặng.** Việc kiểm tra nằm trong {{next()}}, nên nếu phần tử bạn xoá là phần tử **cuối cùng** được duyệt thì không còn lệnh {{next()}} nào nữa để mà ném exception. Vòng lặp dừng, kết quả đúng, unit test xanh. Ngày mai dữ liệu có thêm một dòng nữa thì system crash. Đây là lý do câu "đoạn này có ném CME không" phải trả lời bằng {{modCount}}, không bằng cảm giác.

{{modCount}} là {{int}} thường, không {{volatile}} và không được cập nhật nguyên tử, nên trong hệ thống nhiều thread nó chỉ là heuristic: có khi không phát hiện ra race, có khi báo oan. CME **không** phải một cơ chế đồng bộ hoá.

### Bốn cách xoá phần tử khi đang lặp
~~~java
List<Order> orders = new ArrayList<>(loaded);

orders.removeIf(o -> o.ageSeconds() > 300);                        // 1. Ngắn nhất (JDK 8+)

for (Iterator<Order> it = orders.iterator(); it.hasNext(); )       // 2. Iterator.remove: chuẩn, dùng cho mọi Collection
    if (it.next().ageSeconds() > 300) it.remove();

for (ListIterator<Order> it = orders.listIterator(orders.size()); it.hasPrevious(); )
    if (it.previous().ageSeconds() > 300) it.remove();             // 3. ListIterator: đi ngược được

for (int i = orders.size() - 1; i >= 0; i--)                       // 4. Không dùng iterator: chỉ số lùi
    if (orders.get(i).ageSeconds() > 300) orders.remove(i);
~~~

| Cách | An toàn? | Chi phí trên {{ArrayList}} | Ghi chú |
|---|---|---|---|
| {{removeIf(p)}} | Có | một vòng duyệt + **một** lần nén mảng | nhanh hơn hẳn xoá từng cái; vẫn tăng {{modCount}} nên iterator tạo trước đó sẽ CME nếu dùng tiếp |
| {{Iterator.remove()}} | Có | O(n) cho mỗi lần xoá ở giữa (phải dời phần tử) | for-each không cho chạm vào iterator, nên phải viết vòng {{for}} cổ điển |
| Chỉ số **lùi** + {{remove(i)}} | Có | O(n) mỗi lần | không có iterator thì không có CME; đi lùi để phần tử chưa xét không bị nhảy chỉ số |
| Chỉ số **thuận** + {{remove(i)}} | **Sai** | — | phần tử bên phải trượt vào chỉ số {{i}} và bị bỏ qua vĩnh viễn; **không có exception nào báo** |
| Copy rồi mới xoá ({{new ArrayList<>(src)}}, {{src.toArray()}}) | Có | O(n) bộ nhớ | bản copy là snapshot: ghi vào {{src}} sau đó sẽ không thấy |
| {{subList(from, to).clear()}} | Có (List) | O(n) | cắt nguyên một khoảng; được tính là sửa cấu trúc list gốc |

Vì sao xoá ở giữa đắt: {{ArrayList}} giữ phần tử trong một mảng liên tục, nên {{remove(i)}} phải {{System.arraycopy}} toàn bộ đuôi mảng. Cần bỏ nhiều phần tử thì **dựng danh sách mới** rẻ hơn rất nhiều so với xoá lần lượt trên danh sách cũ.

### ListIterator: iterator hai chiều của List
{{ListIterator}} là iterator biết đi ngược và chèn được: {{previous}}, {{hasPrevious}}, {{nextIndex}}/{{previousIndex}}, {{add(e)}}, {{set(e)}}. {{listIterator(i)}} đặt con trỏ ngay **trước** chỉ số {{i}}. Hai điều hay bị hỏi:
- {{add(e)}} chèn **phía trước** con trỏ, và {{next()}} kế tiếp **không** trả lại phần tử vừa chèn (muốn thấy lại thì phải {{previous}}). Nhờ đó vòng lặp "duyệt và chèn" không bị lặp vô hạn.
- {{set(e)}} thay đúng phần tử vừa được trả về, **không** đổi {{modCount}}, nên an toàn khi đang lặp.

### View: sửa qua view là sửa collection nền
{{subList}}, {{keySet}}, {{values}}, {{entrySet}} và map trả về từ {{Collectors.groupingBy}} **không chứa dữ liệu riêng** — chúng là cửa nhìn vào collection gốc. Thay đổi qua view làm {{modCount}} của gốc nhảy, và ngược lại.

~~~java
List<String> ids = new ArrayList<>(List.of("a", "b", "c", "d"));
List<String> tail = ids.subList(1, 3);   // view: ["b", "c"]
ids.add("e");                            // sửa cấu trúc list gốc
tail.remove(0);                          // ConcurrentModificationException: view bị vô hiệu hoá
~~~

Hai bẫy kinh điển:
- Service trả {{bigList.subList(0, 10)}} với lý do "tiết kiệm bộ nhớ". View giữ tham chiếu tới **cả mảng gốc**, nên 10 bản ghi hiển thị vẫn làm sống hàng triệu object — một kiểu memory leak rất khó nhìn ra trong heap dump. Muốn cắt thì copy: {{List.copyOf(...)}} hoặc {{new ArrayList<>(...)}}.
- {{map.keySet().removeAll(other)}} và {{map.values().removeIf(...)}} **có** sửa map gốc; còn {{new ArrayList<>(map.keySet())}} là bản sao, sửa bao nhiêu cũng không chạm tới map.

### Nhiều thread: fail-fast, snapshot hay weakly consistent
| Lớp | Tính chất iterator | Hệ quả |
|---|---|---|
| {{ArrayList}}, {{HashMap}}, {{HashSet}}, {{LinkedList}}, {{TreeMap}} | fail-fast | nhiều thread vừa đọc vừa ghi là undefined behaviour; CME chỉ là triệu chứng, không phải hợp đồng |
| {{CopyOnWriteArrayList}}, {{CopyOnWriteArraySet}} | snapshot | iterator duyệt mảng tại thời điểm tạo, không bao giờ CME; mỗi lần ghi phải copy cả mảng nên chỉ hợp với đọc nhiều – ghi ít (danh sách listener) |
| {{ConcurrentHashMap}}, {{ConcurrentSkipListMap}}, {{ConcurrentLinkedQueue}} | weakly consistent | có thể thấy hoặc không thấy các ghi xảy ra đồng thời, không trùng phần tử, không CME, cũng không hứa thấy hết |
| {{Hashtable}}, {{Collections.synchronizedList(...)}} | fail-fast | vẫn phải bọc cả vòng lặp trong khối {{synchronized (list)}}, nếu không vẫn CME |

Câu trả lời senior: trong hệ thống nhiều thread, đừng "sửa cho hết CME" bằng cách bắt exception rồi chạy lại; hãy đổi cấu trúc dữ liệu, hoặc đồng bộ hoá **cả khối lặp**.

### Tự viết Iterable và Iterator
~~~java
final class Countdown implements Iterable<Integer> {
    private final int from;
    Countdown(int from) { this.from = from; }

    @Override public Iterator<Integer> iterator() {
        return new Iterator<>() {
            private int next = from;                                 // prefetch: "next" là phần tử sẽ được trả
            @Override public boolean hasNext() { return next >= 1; }  // idempotent, gọi bao lần cũng vậy
            @Override public Integer next() {
                if (!hasNext()) throw new NoSuchElementException();
                return next--;                                        // trả 3, rồi 2, rồi 1
            }
        };
    }
}
for (int i : new Countdown(3)) System.out.print(i);   // in ra 321
~~~

{{Iterable}} là "thứ có thể **bắt đầu** một lượt duyệt"; {{Iterator}} là "một lượt duyệt đang chạy". Mỗi lệnh {{iterator()}} trả một object mới, nên bạn lặp được hai lần và lặp đồng thời bằng hai iterator độc lập — đó là lý do {{Collection}} kế thừa {{Iterable}} chứ không kế thừa {{Iterator}}. Muốn {{stream()}} và {{parallelStream()}} chia việc tốt trên class tự viết thì override thêm {{spliterator()}}; nếu không, mặc định là {{Spliterators.spliteratorUnknownSize}} nên gần như không tách đôi được.

> Ba dòng code từng làm hỏng ca trực: (1) {{for (String k : map.keySet()) if (bad(k)) map.remove(k);}} chạy trơn với 3 key và ném CME với 5000 key; (2) {{removeIf}} trên {{Arrays.asList(...)}} ném {{UnsupportedOperationException}} — đây là lỗi **khác hẳn** CME: danh sách này cố định kích thước, chỉ {{set}} được, muốn thêm/bớt thì bọc {{new ArrayList<>(...)}}; (3) một iterator tự viết cài {{hasNext()}} theo kiểu "đọc thử một dòng từ socket" (nó ăn luôn bản tin): gọi hai lần là mất dữ liệu trong im lặng, không exception nào báo.

### Liên hệ phỏng vấn
Bộ câu hỏi thường gặp và ý phải chạm: "Đoạn này có ném {{ConcurrentModificationException}} không?" — so {{modCount}} với {{expectedModCount}}, nhớ rằng chỉ {{next()}} mới kiểm tra nên có thể sai mà không nổ; "Xoá phần tử thỏa mãn khi đang lặp bằng cách nào?" — {{removeIf}} hoặc {{Iterator.remove}}, đừng {{list.remove(o)}} trong for-each; "Fail-fast khác snapshot và weakly consistent thế nào?"; "Vì sao {{Iterator.remove}} bắt buộc gọi sau {{next}}?" — iterator phải biết phần tử nào là "vừa trả về" và phải chừa đường báo {{IllegalStateException}} khi xoá hai lần; "Khi nào cần {{ListIterator}}?" — đi ngược, chèn hoặc sửa ngay tại con trỏ. Câu hỏi liên quan trong ngân hàng: collections-004, collections-029, collections-024.`,
  exercises: [
    {
      title: 'Dọn phiên đăng nhập hết hạn mà không vỡ vòng lặp',
      prompt: `{{SessionStore}} giữ bản đồ {{id -> thời điểm thấy gần nhất}} của các phiên đang hoạt động. Cần viết hai method:

- {{removeExpired(cutoff)}}: xoá mọi entry có giá trị **nhỏ hơn** {{cutoff}} và trả về số entry đã xoá. Không được ném {{ConcurrentModificationException}}, không được để sót, gọi lại lần hai phải trả về 0.
- {{liveIds(cutoff)}}: trả về **danh sách bản sao** các id còn sống (giá trị {{>= cutoff}}), sắp tăng dần theo id. Method này **không** được xoá gì khỏi map, và danh sách trả về phải là snapshot: sau khi gọi, map có đổi thì danh sách cũ vẫn nguyên.

{{touch}}, {{lastSeen}}, {{size}} đã viết sẵn. Gợi ý mục tiêu: muốn xoá trong lúc lặp thì phải xoá **thông qua chính iterator** ({{Iterator.remove}}), không gọi {{map.remove(key)}}.`,
      starter: `class SessionStore {
    private final Map<String, Long> lastSeenAt = new HashMap<>();

    void touch(String sessionId, long when) {
        lastSeenAt.put(sessionId, when);
    }

    long lastSeen(String sessionId) {
        return lastSeenAt.getOrDefault(sessionId, -1L);   // -1 = không có phiên
    }

    int size() {
        return lastSeenAt.size();
    }

    int removeExpired(long cutoff) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> liveIds(long cutoff) {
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
        check("xoá đúng các entry hết hạn", () -> {
            SessionStore s = new SessionStore();
            s.touch("A", 10); s.touch("B", 50); s.touch("C", 20); s.touch("D", 90);
            eq(2, s.removeExpired(30));
            eq(2, s.size());
            eq(-1L, s.lastSeen("A"));
            eq(-1L, s.lastSeen("C"));
            eq(50L, s.lastSeen("B"));
            eq(90L, s.lastSeen("D"));
        });
        check("store rỗng và không có gì hết hạn", () -> {
            eq(0, new SessionStore().removeExpired(5));
            SessionStore s = new SessionStore();
            s.touch("X", 100);
            eq(0, s.removeExpired(100));
            eq(1, s.size());
        });
        check("tất cả hết hạn", () -> {
            SessionStore s = new SessionStore();
            s.touch("A", 1); s.touch("B", 2); s.touch("C", 3);
            eq(3, s.removeExpired(4));
            eq(0, s.size());
            eq(List.of(), s.liveIds(0));
        });
        check("5000 entry, 1/3 hết hạn: không CME, không sót", () -> {
            SessionStore s = new SessionStore();
            for (int i = 0; i < 5000; i++) s.touch(String.format("K%04d", i), i % 3 == 0 ? 5L : 100L);
            eq(1667, s.removeExpired(10));
            eq(3333, s.size());
            for (int i = 0; i < 5000; i++) {
                long seen = s.lastSeen(String.format("K%04d", i));
                if (i % 3 == 0 && seen != -1L) throw new AssertionError("K" + i + " phải bị xoá");
                if (i % 3 != 0 && seen != 100L) throw new AssertionError("K" + i + " không được xoá");
            }
        });
        check("liveIds: đã sắp xếp, chỉ còn phiên sống, không xoá gì", () -> {
            SessionStore s = new SessionStore();
            s.touch("bbb", 100); s.touch("aaa", 5); s.touch("ccc", 200); s.touch("ddd", 1);
            eq(List.of("bbb", "ccc"), s.liveIds(50));
            eq(4, s.size());
            eq(List.of("aaa", "bbb", "ccc", "ddd"), s.liveIds(1));
            eq(List.of(), s.liveIds(1000));
        });
        check("liveIds trả snapshot chứ không phải view", () -> {
            SessionStore s = new SessionStore();
            s.touch("A", 10); s.touch("B", 20);
            List<String> before = s.liveIds(0);
            s.touch("C", 30);
            eq(1, s.removeExpired(15));
            eq(List.of("A", "B"), before);
            eq(List.of("B", "C"), s.liveIds(0));
        });
        check("removeExpired idempotent", () -> {
            SessionStore s = new SessionStore();
            s.touch("A", 1); s.touch("B", 2); s.touch("C", 9);
            eq(2, s.removeExpired(5));
            eq(0, s.removeExpired(5));
            eq(List.of("C"), s.liveIds(5));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class SessionStore {
    private final Map<String, Long> lastSeenAt = new HashMap<>();

    void touch(String sessionId, long when) {
        lastSeenAt.put(sessionId, when);
    }

    long lastSeen(String sessionId) {
        return lastSeenAt.getOrDefault(sessionId, -1L);
    }

    int size() {
        return lastSeenAt.size();
    }

    int removeExpired(long cutoff) {
        int removed = 0;
        Iterator<Map.Entry<String, Long>> it = lastSeenAt.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Long> e = it.next();
            if (e.getValue() < cutoff) {
                it.remove();            // xoá qua iterator: modCount được chỉnh lại cho chính iterator
                removed++;              // map.remove(e.getKey()) ở đây sẽ ném CME ở bước sau
            }
        }
        return removed;
    }

    List<String> liveIds(long cutoff) {
        List<String> ids = new ArrayList<>();
        for (Map.Entry<String, Long> e : lastSeenAt.entrySet())   // chỉ đọc, không sửa cấu trúc: an toàn
            if (e.getValue() >= cutoff) ids.add(e.getKey());
        ids.sort(Comparator.naturalOrder());                     // sort tại chỗ trên bản sao của riêng mình
        return ids;
    }
}`,
      hints: [
        'Lấy {{Iterator<Map.Entry<String, Long>>>}} từ {{lastSeenAt.entrySet().iterator()}}, rồi {{it.remove()}} khi gặp entry hết hạn — đây là cách duy nhất xoá an toàn ngay trong lúc lặp.',
        'Không được gọi {{lastSeenAt.remove(key)}} bên trong vòng lặp for-each trên {{entrySet()}}.',
        '{{liveIds}}: gom vào một {{ArrayList}} **mới** (thế là có snapshot), sau đó {{sort}}; đừng trả {{new ArrayList<>(map.keySet())}} mà không lọc, và đừng xoá gì cả.',
      ],
      explain: `Cách sai hay gặp là {{for (Map.Entry<...> e : map.entrySet()) if (hết hạn) map.remove(e.getKey());}}. {{map.remove}} làm {{modCount}} tăng, còn {{expectedModCount}} mà iterator đã chép lúc tạo thì đứng yên — nhưng chỗ kiểm tra nằm trong {{next()}}, nên lỗi chỉ nổ khi **còn** phần tử để bước tiếp. Store 3 key mà key bị xoá là key cuối thì code "chạy đúng", sang 5000 key là {{ConcurrentModificationException}}. Test 5000 entry ở trên tồn tại chính vì lý do đó.

Ba bản sửa đều đạt: {{Iterator.remove}} (cách trong lời giải), {{lastSeenAt.entrySet().removeIf(...)}} (đọc gọn hơn, vẫn là một vòng duyệt), hoặc duyệt qua **bản sao** {{new ArrayList<>(map.entrySet())}} rồi {{map.remove(k)}} — bản sao là snapshot nên không có iterator nào bị vô hiệu.

Bài học kèm theo: muốn có danh sách an toàn để trả về phía ngoài thì phải **copy**; trả {{keySet}}, {{values}}, {{entrySet}} hay {{subList}} nghĩa là trả một cửa nhìn vào trạng thái bên trong, và caller (hoặc một thread khác) có thể làm nó đổi ngay sau khi bạn đã kiểm tra.`,
    },
    {
      title: 'Tự viết PeekingIterator: lookahead một phần tử',
      prompt: `Bài "tách câu" cần biết phần tử **kế tiếp** là gì mà chưa được phép tiêu thụ nó. Class {{Iterator}} gốc không có {{peek}}, nên hãy viết {{PeekingIterator}} bao một {{Iterator}} khác:

- Constructor nhận {{Iterator<T> src}}.
- {{hasNext()}}: còn phần tử hay không; **gọi bao nhiêu lần cũng không được làm thay đổi** gì cả (kể cả với {{src}}).
- {{peek()}}: trả phần tử kế tiếp mà **không** tiêu thụ. Không còn phần tử thì ném {{NoSuchElementException}}.
- {{next()}}: trả phần tử kế tiếp (nếu {{peek()}}/hasNext đã đọc trước thì trả phần tử đã đọc trước đó, {{src}} không được tiến thêm). Hết thì ném {{NoSuchElementException}}.
- {{remove()}}: gỡ khỏi collection nguồn phần tử mà {{next()}} gần nhất đã trả. Ném {{IllegalStateException}} nếu {{next()}} chưa được gọi kể từ lúc tạo hoặc kể từ lần {{remove()}} gần nhất.

Ghi nhớ hợp đồng {{Iterator}}: {{hasNext}} idempotent, {{next}} báo cạn bằng exception chứ không trả {{null}}, {{remove}} chỉ chạy sau {{next}}.`,
      starter: `class PeekingIterator<T> implements Iterator<T> {
    private final Iterator<T> src;

    PeekingIterator(Iterator<T> src) {
        this.src = src;
    }

    @Override public boolean hasNext() {
        throw new UnsupportedOperationException("TODO");
    }

    T peek() {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public T next() {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public void remove() {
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
    static PeekingIterator<String> of(String... items) {
        return new PeekingIterator<>(new ArrayList<>(List.of(items)).iterator());
    }
    static List<String> drain(PeekingIterator<String> it) {
        List<String> out = new ArrayList<>();
        while (it.hasNext()) out.add(it.next());
        return out;
    }
    public static void main(String[] args) {
        check("peek không tiêu thụ, hasNext idempotent", () -> {
            PeekingIterator<String> it = of("a", "b", "c");
            eq("a", it.peek());
            for (int i = 0; i < 3; i++) { eq(true, it.hasNext()); eq("a", it.peek()); }
            eq("a", it.next());
            eq("b", it.next());
            eq("c", it.next());
            eq(false, it.hasNext());
            eq(false, it.hasNext());
        });
        check("drain sau peek vẫn đúng thứ tự và đủ phần tử", () -> {
            PeekingIterator<String> it = of("1", "2", "3", "4");
            eq("1", it.peek());
            eq(List.of("1", "2", "3", "4"), drain(it));
        });
        check("iterator rỗng", () -> {
            PeekingIterator<String> it = of();
            eq(false, it.hasNext());
            try { it.peek(); } catch (NoSuchElementException e) { return; }
            throw new AssertionError("peek trên iterator rỗng phải ném NoSuchElementException");
        });
        check("next khi đã cạn ném NoSuchElementException", () -> {
            PeekingIterator<String> it = of("x");
            eq("x", it.next());
            try { it.next(); } catch (NoSuchElementException e) { return; }
            throw new AssertionError("next khi cạn phải ném NoSuchElementException");
        });
        check("remove gỡ đúng phần tử next vừa trả", () -> {
            List<String> src = new ArrayList<>(List.of("a", "b", "c", "d"));
            PeekingIterator<String> it = new PeekingIterator<>(src.iterator());
            eq("a", it.next());
            it.remove();
            eq(List.of("b", "c", "d"), src);
            eq("b", it.peek());
            eq("b", it.next());
            it.remove();
            eq(List.of("c", "d"), src);
            eq(List.of("c", "d"), drain(it));
        });
        check("remove sai thời điểm ném IllegalStateException", () -> {
            PeekingIterator<String> it = of("a", "b");
            try { it.remove(); throw new AssertionError("remove khi chưa next phải ném IllegalStateException"); }
            catch (IllegalStateException expected) { }
            it.next();
            it.remove();
            try { it.remove(); throw new AssertionError("remove hai lần phải ném IllegalStateException"); }
            catch (IllegalStateException expected) { }
        });
        check("dùng lookahead để tách câu theo dấu chấm", () -> {
            PeekingIterator<String> it = of("a", "b", ".", "c", ".", "d");
            List<List<String>> sentences = new ArrayList<>();
            List<String> current = new ArrayList<>();
            while (it.hasNext()) {
                if (it.peek().equals(".")) { it.next(); sentences.add(current); current = new ArrayList<>(); }
                else current.add(it.next());
            }
            if (!current.isEmpty()) sentences.add(current);
            eq(List.of(List.of("a", "b"), List.of("c"), List.of("d")), sentences);
        });
        check("1000 phần tử, trộn peek/hasNext/next", () -> {
            List<String> data = new ArrayList<>();
            for (int i = 0; i < 1000; i++) data.add("v" + i);
            PeekingIterator<String> it = new PeekingIterator<>(data.iterator());
            int seen = 0;
            while (it.hasNext()) {
                String peeked = it.peek();
                eq(peeked, it.next());
                it.hasNext();
                seen++;
            }
            eq(1000, seen);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class PeekingIterator<T> implements Iterator<T> {
    private final Iterator<T> src;
    private T cached;              // phần tử đã đọc trước
    private boolean hasCached;
    private boolean canRemove;     // true khi next() vừa trả một phần tử

    PeekingIterator(Iterator<T> src) {
        this.src = src;
    }

    private void prefetch() {
        if (!hasCached && src.hasNext()) {   // chỉ tiến trên src khi chưa giữ sẵn phần tử nào
            cached = src.next();
            hasCached = true;
        }
    }

    @Override public boolean hasNext() {
        prefetch();                 // đọc trước một phần tử để hasNext không đổi trạng thái thêm nữa
        return hasCached;
    }

    T peek() {
        if (!hasNext()) throw new NoSuchElementException();
        return cached;
    }

    @Override public T next() {
        if (!hasNext()) throw new NoSuchElementException();
        T value = cached;
        cached = null;              // giúp GC
        hasCached = false;
        canRemove = true;           // src đang "trỏ" đúng vào phần tử vừa trả
        return value;
    }

    @Override public void remove() {
        if (!canRemove) throw new IllegalStateException("remove() chi goi sau next()");
        canRemove = false;
        src.remove();
    }
}`,
      hints: [
        'Giữ ba state: {{cached}}, {{hasCached}}, {{canRemove}}. {{prefetch()}} chỉ lấy một phần tử từ {{src}} khi {{hasCached}} còn false — đó là cách biến {{hasNext}} thành idempotent.',
        '{{next()}} phải trả {{cached}} nếu có, **không** gọi {{src.next()}} lần nữa; nếu không, {{peek()}} rồi {{next()}} sẽ làm mất một phần tử.',
        '{{remove()}}: {{canRemove}} false thì ném {{IllegalStateException}}; nếu không thì gọi {{src.remove()}}, vì {{src}} chưa tiến thêm sau khi {{next()}} trả {{cached}}.',
      ],
      explain: `Toàn bộ kỹ thuật nằm ở chỗ **đọc trước một phần tử vào field**. Không làm vậy thì {{hasNext}} buộc phải "nhìn" vào {{src}} mà không lấy, mà {{Iterator}} thì không có {{peek}} — đó chính xác là lý do class này tồn tại (Guava có {{PeekingIterator}}, JDBC và các parser dòng cũng cùng khuôn).

Hai bug hay gặp khi tự viết:
- {{next()}} gọi {{src.next()}} mà quên trả {{cached}}: mọi phần tử đã {{peek}} bị ăn cắp, {{hasNext}} trả true nhưng dữ liệu đã mất.
- Đặt {{canRemove = true}} ngay sau {{peek}}: {{src.remove()}} khi đó sẽ xoá phần tử mà caller **chưa từng thấy**.

Lưu ý về thread: {{PeekingIterator}} không hề làm việc duyệt trở nên thread-safe. Nếu {{src}} là iterator của {{ArrayList}} và một thread khác đang ghi, bạn vẫn nhận {{ConcurrentModificationException}} (hoặc kết quả sai với {{HashMap}}). Muốn an toàn khi chia sẻ thì duyệt snapshot ({{List.copyOf}}) hoặc dùng collection weakly consistent.`,
    },
  ],
  check: [
    {
      q: 'Vòng lặp {{for (String k : map.keySet()) if (bad(k)) map.remove(k);}} trên {{HashMap}} 3 key. Điều gì đúng nhất?',
      options: ['Luôn ném {{ConcurrentModificationException}} ngay lần xoá đầu tiên', 'Có thể chạy trọn vẹn nếu key bị xoá là key cuối cùng được duyệt; có thêm phần tử đứng sau thì mới ném CME', 'Không bao giờ ném CME vì {{HashMap}} thread-safe với for-each', 'Luôn để lại entry đã bị xoá một nửa'],
      answer: 1,
      explain: `Kiểm tra {{modCount != expectedModCount}} nằm trong {{next()}}/{{hasNext}} của iterator, không nằm trong {{map.remove}}. Nếu không còn phần tử nào để bước tới, vòng lặp kết thúc bình thường và code trông như đúng. CME không phải bảo chứng cho tính đúng đắn, và HashMap cũng chẳng thread-safe; cách sửa là {{Iterator.remove}} hoặc {{entrySet().removeIf}}.`,
    },
    {
      q: 'Trong lúc đang lặp {{List}} bằng for-each, thao tác nào **không** làm thay đổi {{modCount}} (nên không gây CME)?',
      options: ['{{list.add(e)}}', '{{list.remove(o)}}', '{{list.set(i, x)}}', '{{list.clear()}}'],
      answer: 2,
      explain: `{{set}} chỉ thay giá trị tại một ô có sẵn, số phần tử không đổi nên {{modCount}} đứng yên. {{add}}, {{remove}}, {{clear}} là thay đổi cấu trúc; {{add}}/{{remove}} còn làm các iterator đang sống ném CME ở bước kế tiếp. Muốn chèn khi đang lặp thì dùng {{ListIterator.add}}.`,
    },
    {
      q: 'Iterator của {{ConcurrentHashMap}} so với iterator của {{HashMap}} khác nhau chỗ nào khi có thread khác đang ghi?',
      options: ['Cả hai đều ném CME, chỉ khác mức thường xuyên', '{{ConcurrentHashMap}} là weakly consistent: không ném CME, có thể thấy hoặc không thấy các ghi đồng thời; iterator {{HashMap}} fail-fast và hành vi khi ghi cạnh tranh là không xác định', '{{ConcurrentHashMap}} luôn thấy mọi ghi nên an toàn tuyệt đối', 'Iterator {{ConcurrentHashMap}} tạo bản copy toàn bộ map'],
      answer: 1,
      explain: `Weakly consistent nghĩa là: không exception, không trùng phần tử, nhưng không có cam kết thấy hết các thay đổi xảy ra đồng thời. Bản copy toàn bộ là {{CopyOnWriteArrayList}} (mỗi lần **ghi** mới copy). {{HashMap}} không được thiết kế cho ghi cạnh tranh: CME chỉ là triệu chứng may mà có.`,
    },
  ],
  related: ['collections-004', 'collections-029', 'collections-024'],
  tags: ['Iterator', 'ConcurrentModificationException', 'removeIf', 'ListIterator', 'Iterable'],
},
{
  id: 'lesson-collections-007',
  track: 'collections',
  order: 7,
  title: 'Sắp xếp trong Java: Comparable hay Comparator, TimSort ổn định và lỗi "violates its general contract"',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt {{Comparable}} (thứ tự tự nhiên, chỉ một) và {{Comparator}} (chiến lược, nhiều cái) và chọn đúng cái nào cho class nào',
    'Giải thích TimSort: ổn định, thích nghi với dữ liệu gần sắp xếp, và ba điều kiện hợp đồng comparator',
    'Viết comparator không tràn số, không NPE với null, có tie-breaker để kết quả xác định',
    'Xử lý đúng khi sort dữ liệu lớn: external merge sort, đẩy ORDER BY xuống DB, và vì sao tie-breaker quyết định cả phân trang',
  ],
  body: `### Hai đường để nói "sắp xếp theo gì"
{{Comparable<T>}} là **thứ tự tự nhiên** của chính class: một class chỉ có một, và nó là thứ tự mà {{list.sort()}}, {{TreeMap}}/{{TreeSet}} (khi không truyền comparator) dùng. {{Comparator<T>}} là chiến lược **mua ngoài**: muốn bao nhiêu cũng được, không phải sửa class đang sort — đây cũng là lựa chọn duy nhất khi bạn sort {{String}}, {{Instant}} hay entity của thư viện mà không sửa được mã nguồn.

~~~java
record Transfer(String id, long amountCents, Instant createdAt) implements Comparable<Transfer> {
    @Override public int compareTo(Transfer o) {
        return Long.compare(amountCents, o.amountCents);   // KHÔNG viết (int)(a - b): long trừ long rồi ép về int sẽ tràn
    }
}

// Báo cáo tổng kết: tiền giảm dần; bằng tiền thì tạo sớm hơn đứng trước; vẫn bằng thì theo id
static final Comparator<Transfer> REPORT =
        Comparator.comparingLong(Transfer::amountCents).reversed()
                  .thenComparing(Transfer::createdAt)
                  .thenComparing(Transfer::id);

List<Transfer> rows = load();
rows.sort(REPORT);                       // Java 8+: List.sort; Collections.sort(rows, REPORT) tương đương
~~~

Cách chọn không mơ hồ: nếu **cả hệ thống** coi một thứ tự là mặc định (id, timestamp, mức độ ưu tiên) thì đặt vào {{Comparable}}. Nếu thứ tự phụ thuộc màn hình, báo cáo, người dùng thì dùng {{Comparator}}. Đừng nhét thứ tự của một màn hình vào {{Comparable}} rồi về sau đổi ý: mọi {{TreeMap}} đang chạy theo thứ tự cũ phải dựng lại từ đầu.

### TimSort: thứ mà {{List.sort}} thật sự chạy
{{ArrayList.sort}} và {{Arrays.sort(Object[])}} (Java 7+) dùng **TimSort**: nó quét tìm các đoạn đã được sắp sẵn ({{run}}), cộng thêm phần tử vào các đoạn ngắn bằng binary insertion sort, rồi **trộn** các đoạn. Ba tính chất cần nằm lòng:

- **Ổn định**: hai phần tử mà comparator trả 0 giữ nguyên thứ tự tương đối như đầu vào. Hệ quả thực dụng: sort theo lương trên danh sách đã sort theo tên thì người cùng lương vẫn theo tên; và muốn "sort nhiều tiêu chí" chỉ cần sort từ tiêu chí phụ đến tiêu chí chính.
- **Thích nghi**: dữ liệu gần sắp xếp thì gần O(n); xấu nhất vẫn O(n log n) và cần bộ nhớ tạm cỡ n/2.
- **Chỉ là thuật toán của sort**, không phải của {{PriorityQueue}}. Heap **không ổn định**: hai job cùng priority sẽ ra thứ tự phụ thuộc vào vị trí trong mảng heap, nghĩa là không xác định giữa hai lần chạy.

Cảnh báo hay bị hỏi nhất: {{Arrays.sort(int[])}}/{{Arrays.sort(long[])}} dùng **dual-pivot quicksort**, **không ổn định**. Chỉ sort trên object (mảng wrapper, {{List}}) mới được bảo đảm ổn định.

### Ba điều kiện hợp đồng, và vì sao lỗi chỉ nổ trên production
Comparator phải là một **thứ tự toàn phần yếu** (total preorder). Với mọi {{x, y, z}}:

~~~text
1) doi xung:    sgn(compare(x, y)) == -sgn(compare(y, x))
2) bac cau:     compare(x, y) > 0  va  compare(y, z) > 0  =>  compare(x, z) > 0
3) tuong duong bac cau: compare(x, y) == 0 => sgn(compare(x, z)) == sgn(compare(y, z))
~~~

TimSort trộn các đoạn theo giả định này. Khi phát hiện không thể tìm được vị trí chèn hợp lý, nó **dừng và ném** {{IllegalArgumentException: Comparison method violates its general contract!}}. Điểm làm người ta hoang mang: vụ nổ **phụ thuộc dữ liệu và độ lớn**. Danh sách 5 phần tử có thể không bao giờ ném; 10 000 phần tử "gần sắp xếp" thì ném. Đó là lý do loại bug này thường xuất hiện lần đầu ở production chứ không trong unit test.

Bốn nguồn lỗi phổ biến:
1. **Trừ số rồi ép về int**: {{(int) (a.amount - b.amount)}} — hiệu đúng 3 000 000 000 bị cắt thành số âm; với {{int}} cũng tràn vì {{Integer.MIN_VALUE - 1}} là số dương. Dùng {{Integer.compare}}, {{Long.compare}}, {{Comparator.comparingLong}}.
2. **{{double}}/{{float}} và {{NaN}}**: mọi so sánh với {{NaN}} đều false nên tính đối xứng bị phá. Dùng {{Double.compare}} và lọc {{NaN}}/{{Infinity}} trước khi sort.
3. **Key thay đổi trong lúc sort**: comparator đọc field mà thread khác đang ghi, hoặc gọi {{LocalDate.now()}}, hoặc tính lại một giá trị đắt (giá từ DB). Kết quả không còn là hàm của hai đối số. Cách sửa: chốt (materialize) key trước khi sort — biến mỗi phần tử thành {{record Keyed(long key, DomainItem item)}} rồi sort theo {{key}}.
4. **{{reversed()}} đặt sai chỗ**: {{comparing(a).thenComparing(b).reversed()}} đảo **cả hai** tiêu chí. Muốn đảo một tiêu chí thì {{comparing(a).reversed().thenComparing(b)}}.

### Số, null, chuỗi và tiếng Việt
| Nhu cầu | Viết đúng |
|---|---|
| {{int}}/{{long}}/{{double}} | {{comparingInt}}, {{comparingLong}}, {{comparingDouble}} — hoặc {{Integer.compare}}…; đừng trừ |
| {{boolean}} ưu tiên trước | {{comparingInt(x -> x.isUrgent() ? 0 : 1)}} hoặc {{Comparator.comparing(X::isUrgent).reversed()}} |
| Key có thể null | {{Comparator.nullsLast(Comparator.naturalOrder())}} cho **chính comparator**, {{Comparator.comparing(f, Comparator.nullsLast(naturalOrder()))}} khi **field** null |
| Bỏ qua hoa thường | {{String.CASE_INSENSITIVE_ORDER}} hoặc {{Comparator.comparing(X::name, String.CASE_INSENSITIVE_ORDER)}} |
| Tiếng Việt / đa ngữ | {{Collator.getInstance(Locale.forLanguageTag("vi"))}}, bọc bằng {{Comparator.comparing(X::name, collator)}} |

{{String.compareTo}} so sánh theo **code unit UTF-16**, nên "Zoo" nhỏ hơn "apple" và các dấu tiếng Việt ("á", "à", "ả") nằm cách xa chữ gốc. Thêm nữa, "é" dạng tổ hợp (NFD: {{e}} + dấu sắc, hai code point) và "é" dạng phối sẵn (NFC: một code point) nhìn giống hệt nhau nhưng {{compareTo}} trả về **khác 0** — chỉ cần một nguồn dữ liệu chuẩn hoá kiểu khác là việc ghép khoá, sort, {{contains}} sai âm thầm. Với tên người dùng: {{Normalizer.normalize(s, Normalizer.Form.NFC)}} rồi so bằng {{Collator}}.

### Sort rồi phân trang: cùng một lỗi, hai tầng
Cũng điều kiện "phải có tie-breaker" áp dụng cho {{ORDER BY}} trong DB. Nếu thứ tự không xác định, hai lần chạy cùng query có thể trả thứ tự khác nhau giữa hai trang, và kết quả là một bản ghi xuất hiện **hai lần** trong khi bản ghi khác **không bao giờ** xuất hiện:

~~~seq
title: Phan trang khong co tie-breaker
actors: Client | API | DB
Client -> API: GET /txns?page=1
API -> DB: ORDER BY amount DESC LIMIT 20
DB --> API: 20 dòng, nhiều dòng bằng amount
API --> Client: trang 1
Client -> API: GET /txns?page=2
API -> DB: ORDER BY amount DESC LIMIT 20 OFFSET 20
DB --> API: thu tu giua cac dong bang nhau co the khac lan 1
API --> Client: 1 dong lap lai, 1 dong bi thieu
note API..DB: Them tie-breaker: ORDER BY amount DESC, id
~~~

Trong app thì tương đương: comparator "không đầy đủ" + {{subList(page*size, ...)}}, hoặc sort lại một danh sách đã đổi trong lúc user lật trang. Fix luôn là thêm khóa duy nhất vào cuối comparator / {{ORDER BY}}.

### Dữ liệu không vừa RAM
- **Đẩy xuống nơi có dữ liệu**: {{ORDER BY}} trong DB với cursor pagination ({{WHERE (amount, id) < (:a, :i)}}), hoặc sort trong Elasticsearch/Spark.
- **External merge sort**: đọc từng chunk vừa bộ nhớ, sort bằng TimSort, ghi ra file tạm; sau đó trộn K file bằng **một {{PriorityQueue}} chứa head của mỗi file** (bài lesson-collections-005). tổng O(n log K) thời gian, O(K) bộ nhớ.
- **Chỉ cần top-K**: đừng sort hết. Giữ min-heap K phần tử, O(n log K) thời gian và O(K) bộ nhớ.
- Nếu bắt buộc sort tại chỗ trên danh sách khổng lồ, nhớ {{List.sort}} cần bộ nhớ tạm, và mỗi phần tử {{Long}}/{{Integer}} trong {{List}} còn tốn 16 byte cho object wrapper.

> Lỗi hay gặp ngoài production: {{List.of(...).sort(cmp)}} và {{Collectors.toUnmodifiableList().sort(...)}} ném {{UnsupportedOperationException}} vì list bất biến không cho {{set}} — phải copy: {{new ArrayList<>(immutable)}} rồi sort. Ngược lại, {{Arrays.asList(...)}} **sort được** (nó là view cố định kích thước, cho phép {{set}}) và sort này thay đổi cả mảng gốc, một cái bẫy khó ngờ: "danh sách gốc của tôi sao đổi?".

### Liên hệ phỏng vấn
Câu hay hỏi: "So sánh {{Comparable}} và {{Comparator}}, khi nào dùng cái nào?" — phải nói được là {{Comparable}} là thứ tự tự nhiên duy nhất và được {{TreeMap}} dùng khi không truyền gì; "Sort có ổn định không, ổn định nghĩa là gì, ở đâu không ổn định?" — TimSort ổn định, heap và {{Arrays.sort(int[])}} thì không; "Viết comparator cho {{long}}, vì sao không trừ?" — vì tràn; "Lỗi Comparison method violates its general contract nghĩa là gì và bạn debug thế nào?" — chỉ ra 3 điều kiện hợp đồng, nói vì sao nó phụ thuộc dữ liệu, và mô tả cách cô lập comparator rồi fuzz nó bằng bộ ba ngẫu nhiên; "10 triệu bản ghi, sort trong 2 GB RAM?" — external merge sort hoặc đẩy xuống DB. Câu hỏi liên quan: collections-013, collections-020, collections-030.`,
  exercises: [
    {
      title: 'Comparator tổng thứ tự cho bảng xếp hạng',
      prompt: `{{Ordering}} là nơi duy nhất định nghĩa thứ tự hiển thị bảng xếp hạng. Viết hai thứ:

- {{byScore()}} trả một {{Comparator<Player>}}: {{points}} **giảm dần**; bằng điểm thì {{penalties}} **tăng dần** (ít phạt hơn đứng trước); vẫn bằng thì {{id}} **tăng dần**. Tiêu chí cuối phải đảm bảo comparator chỉ trả 0 khi hai đối tượng giống hệt nhau về ba tiêu chí đó, nên {{List.sort}} không bao giờ phải đoán thứ tự.
- {{sorted(players)}} trả **danh sách mới** đã sắp theo {{byScore()}}, giữ nguyên thứ tự các phần tử bằng nhau còn lại, **không được sửa** danh sách đầu vào và **bỏ qua** các phần tử {{null}} trong đầu vào (không được ném {{NullPointerException}}).

Ràng buộc kỹ thuật: {{points}} là {{long}} nên cấm mọi phép trừ rồi ép kiểu về {{int}}; comparator của bạn phải chạy an toàn với {{Long.MIN_VALUE}} và {{Long.MAX_VALUE}}.`,
      starter: `record Player(String id, String team, long points, int penalties) {}

class Ordering {
    static Comparator<Player> byScore() {
        throw new UnsupportedOperationException("TODO");
    }

    static List<Player> sorted(List<Player> players) {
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
    static Comparator<Player> C = Ordering.byScore();
    static void before(Player first, Player second) {
        int c = C.compare(first, second);
        if (c >= 0) throw new AssertionError(first.id() + " phải đứng trước " + second.id() + " (compare = " + c + ")");
    }
    static void tied(Player a, Player b) {
        int c = C.compare(a, b);
        if (c != 0) throw new AssertionError(a.id() + " và " + b.id() + " phải bằng nhau theo comparator (compare = " + c + ")");
    }
    static String ids(List<Player> l) {
        StringBuilder sb = new StringBuilder();
        for (Player p : l) sb.append(p.id()).append(' ');
        return sb.toString().trim();
    }
    public static void main(String[] args) {
        check("thứ tự chính và tie-break theo penalties", () -> {
            List<Player> in = new ArrayList<>(List.of(
                    new Player("p3", "B", 100, 2),
                    new Player("p1", "A", 300, 5),
                    new Player("p2", "A", 300, 1),
                    new Player("p4", "C", 100, 2)));
            eq("p2 p1 p3 p4", ids(Ordering.sorted(in)));
        });
        check("vẫn bằng thì theo id tăng dần", () -> {
            List<Player> in = List.of(new Player("z", "A", 50, 0), new Player("a", "B", 50, 0), new Player("m", "A", 50, 0));
            eq("a m z", ids(Ordering.sorted(in)));
        });
        check("long extremes: không được phép trừ", () -> {
            List<Player> in = new ArrayList<>(List.of(
                    new Player("lo", "A", Long.MIN_VALUE, 0),
                    new Player("hi", "A", Long.MAX_VALUE, 0),
                    new Player("mid", "A", 4_000_000_000L, 0),
                    new Player("neg", "A", -4_000_000_000L, 0)));
            eq("hi mid neg lo", ids(Ordering.sorted(in)));
            before(new Player("h", "A", Long.MAX_VALUE, 0), new Player("l", "A", Long.MIN_VALUE, 0));
            before(new Player("m", "A", 4_000_000_000L, 0), new Player("n", "A", -4_000_000_000L, 0));
        });
        check("sorted khong sua danh sach dau vao", () -> {
            List<Player> in = new ArrayList<>(List.of(new Player("a", "A", 1, 0), new Player("b", "B", 9, 0)));
            List<Player> snapshot = new ArrayList<>(in);
            List<Player> out = Ordering.sorted(in);
            eq(snapshot, in);                                   // đầu vào còn nguyên thứ tự cũ
            eq("b a", ids(out));
            if (out == in) throw new AssertionError("sorted phải trả danh sách mới");
            out.remove(0);                                      // sửa kết quả thì input không được đổi theo
            eq(snapshot, in);
            eq(2, in.size());
        });
        check("loc null khong NPE", () -> {
            List<Player> in = new ArrayList<>(Arrays.asList(new Player("a", "A", 5, 0), null, new Player("b", "B", 7, 0), null));
            eq("b a", ids(Ordering.sorted(in)));
            eq(List.of(), Ordering.sorted(new ArrayList<>()));
        });
        check("hợp đồng: chỉ bằng nhau khi cả ba tiêu chí giống nhau", () -> {
            Player x = new Player("x", "A", 10, 3);
            Player y = new Player("x", "ZZZ", 10, 3);   // team không tham gia comparator
            tied(x, y);
            tied(x, x);
            before(x, new Player("x", "A", 10, 4));              // phạt nhiều hơn đứng sau
            before(new Player("w", "A", 10, 3), x);              // cùng điểm/phạt, id "w" nhỏ hơn đứng trước
            before(new Player("x", "A", 11, 99), x);             // nhiều điểm hơn đứng trước, bất kể phạt
        });
        check("fuzz 4000 tam: doi xung va bac cau", () -> {
            Random rnd = new Random(7);
            List<Player> pool = new ArrayList<>();
            for (int i = 0; i < 200; i++)
                pool.add(new Player("P" + i, "T" + (i % 5), rnd.nextInt(21) - 10L * (i % 7), rnd.nextInt(4)));
            for (int t = 0; t < 4000; t++) {
                Player a = pool.get(rnd.nextInt(pool.size())), b = pool.get(rnd.nextInt(pool.size())), c = pool.get(rnd.nextInt(pool.size()));
                int ab = Integer.signum(C.compare(a, b)), ba = Integer.signum(C.compare(b, a));
                if (ab != -ba) throw new AssertionError("khong doi xung: " + a.id() + " " + b.id() + " -> " + ab + "/" + ba);
                int bc = Integer.signum(C.compare(b, c)), ac = Integer.signum(C.compare(a, c));
                if (ab > 0 && bc > 0 && !(ac > 0)) throw new AssertionError("mat tinh bac cau: " + a.id() + "," + b.id() + "," + c.id());
                if (ab == 0 && ac != Integer.signum(C.compare(b, c))) throw new AssertionError("tuong duong khong bac cau: " + a.id() + "," + b.id() + "," + c.id());
            }
        });
        check("20000 phần tử nhiều bằng nhau: sort không ném exception", () -> {
            Random rnd = new Random(11);
            List<Player> in = new ArrayList<>();
            for (int i = 0; i < 20000; i++) in.add(new Player(String.format("N%05d", i), "T", rnd.nextInt(3), rnd.nextInt(3)));
            List<Player> out = Ordering.sorted(in);
            eq(20000, out.size());
            for (int i = 1; i < out.size(); i++)
                if (C.compare(out.get(i - 1), out.get(i)) > 0) throw new AssertionError("le chenh tai " + i);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Player(String id, String team, long points, int penalties) {}

class Ordering {
    static Comparator<Player> byScore() {
        return Comparator.comparingLong(Player::points).reversed()   // points giảm dần; so sánh bằng Long.compare bên trong
                .thenComparingInt(Player::penalties)                 // bằng điểm: ít phạt đứng trước
                .thenComparing(Player::id);                          // tie-breaker cuối: thứ tự là toàn phần
    }

    static List<Player> sorted(List<Player> players) {
        List<Player> copy = new ArrayList<>(players.size());
        for (Player p : players) if (p != null) copy.add(p);         // input là của caller: không đụng tới
        copy.sort(byScore());                                        // List.sort = TimSort, ổn định
        return copy;
    }
}`,
      hints: [
        'Dùng {{Comparator.comparingLong(Player::points).reversed()}}, đừng viết {{(int) (a.points() - b.points())}}.',
        'Chuỗi {{thenComparing}} áp dụng theo thứ tự từ trái qua phải; {{reversed()}} đặt ngay sau {{comparingLong}} để chỉ đảo tiêu chí điểm.',
        '{{sorted}}: tạo {{ArrayList}} mới rồi {{sort}} trên danh sách đó. Gọi {{players.sort(...)}} là sửa của caller; {{new ArrayList<>(players)}} vẫn giữ các {{null}} nên phải lọc.',
      ],
      explain: `{{comparingLong}} và {{thenComparingInt}} bên trong gọi {{Long.compare}}/{{Integer.compare}}, nên không bao giờ tràn; đó là lý do Javadoc của {{Comparator}} khuyên đừng bao giờ so số bằng phép trừ. Tie-breaker {{id}} làm thứ tự thành **toàn phần**: comparator không trả 0 cho hai người khác nhau, nên kết quả sort không phụ thuộc thứ tự đầu vào — điều kiện cần nếu bạn định phân trang danh sách bằng {{subList}}.

{{reversed()}} đặt ở giữa chỉ đảo tiêu chí phía trước nó. Nếu viết {{comparingLong(points).thenComparingInt(penalties).reversed()}} thì penalties bị đảo theo thành "nhiều phạt đứng trước" — một bug rất khó nhìn trong code review.

Hai lỗi hay gặp với {{sorted}}: {{return players.stream().sorted(cmp).toList()}} thì đúng nhưng {{players.sort(cmp)}} thì làm đổi danh sách của caller; và {{new ArrayList<>(players).removeAll(List.of(null))}} — được, nhưng đừng dùng cách này trong code sản xuất vì nó đọc như đang sửa dữ liệu.

Nếu danh sách lớn tới mức sort chiếm RAM, đừng copy thêm một lần nữa: sort theo index ({{Integer[]}} trỏ vào danh sách gốc) hoặc đẩy {{ORDER BY}} xuống DB.`,
    },
    {
      title: 'Sort ổn định và hạng dense cho hàng đợi job',
      prompt: `Đầu vào là danh sách job **đã theo thứ tự gửi** ({{submittedAt}} tăng dần). Viết:

- {{byPriority(jobs)}}: danh sách **mới**, sắp theo {{priority}} giảm dần, **chỉ** theo tiêu chí đó. Vì {{List.sort}} ổn định, hai job cùng {{priority}} phải ra đúng thứ tự gửi — đây là điều test bắt bạn chứng minh (dùng {{PriorityQueue}} sẽ không ổn định và fail). Không được sửa danh sách đầu vào.
- {{rankByPriority(jobs)}}: map {{id -> hạng}} theo kiểu **dense rank**: priority cao nhất là hạng 1, mọi job cùng priority **chia sẻ cùng hạng**, hạng kế tiếp là hạng + 1 dù khoảng cách priority lớn tới đâu (100, 50, 50, 1 → 1, 2, 2, 3). Không được sửa đầu vào; job trùng {{id}} thì một hạng duy nhất.

{{priority}} là {{int}}, có thể âm, có thể bằng {{Integer.MIN_VALUE}} hoặc {{Integer.MAX_VALUE}}.`,
      starter: `record Job(String id, int priority, long submittedAt) {}

class Scheduler {
    static List<Job> byPriority(List<Job> jobs) {
        throw new UnsupportedOperationException("TODO");
    }

    static Map<String, Integer> rankByPriority(List<Job> jobs) {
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
    static long seq = 0;
    static Job j(String id, int p) { return new Job(id, p, seq++); }   // submittedAt = thứ tự gửi
    static String ids(List<Job> l) {
        StringBuilder sb = new StringBuilder();
        for (Job x : l) sb.append(x.id()).append(' ');
        return sb.toString().trim();
    }
    public static void main(String[] args) {
        check("on dinh: hai job cung priority giu thu tu gui", () -> {
            List<Job> in = List.of(j("a", 5), j("b", 10), j("c", 5), j("d", 10), j("e", 1));
            eq("b d a c e", ids(Scheduler.byPriority(in)));
        });
        check("khong sua dau vao, danh sach moi doc lap", () -> {
            List<Job> in = new ArrayList<>(List.of(j("a", 1), j("b", 9)));
            List<Job> before = new ArrayList<>(in);
            eq(before, in);
            eq(9, Scheduler.byPriority(in).get(0).priority());
            eq(before, in);
        });
        check("extreme int: không được phép trừ", () -> {
            List<Job> in = List.of(j("x", Integer.MIN_VALUE), j("y", Integer.MAX_VALUE), j("z", -1), j("w", 0));
            eq("y w z x", ids(Scheduler.byPriority(in)));
            eq(List.of(), Scheduler.byPriority(List.of()));
        });
        check("dense rank: khoảng cách priority không tính đến hạng", () -> {
            List<Job> in = List.of(j("h", 100), j("g", 50), j("f", 50), j("e", 1));
            Map<String, Integer> r = Scheduler.rankByPriority(in);
            eq(4, r.size());
            eq(1, r.get("h")); eq(2, r.get("g")); eq(2, r.get("f")); eq(3, r.get("e"));
        });
        check("dense rank: moi bang nhau cung hang 1", () -> {
            List<Job> in = List.of(j("a", 7), j("b", 7), j("c", 7));
            Map<String, Integer> r = Scheduler.rankByPriority(in);
            eq(1, r.get("a")); eq(1, r.get("b")); eq(1, r.get("c"));
        });
        check("rank doc lap voi thu tu dau vao", () -> {
            List<Job> a = List.of(j("h", 100), j("g", 50), j("f", 50), j("e", 1));
            List<Job> b = List.of(j("e", 1), j("f", 50), j("g", 50), j("h", 100));
            eq(Scheduler.rankByPriority(a), Scheduler.rankByPriority(b));
        });
        check("rank với priority âm, đầu vào rỗng và một job", () -> {
            eq(Map.of(), Scheduler.rankByPriority(List.of()));
            eq(Map.of("only", 1), Scheduler.rankByPriority(List.of(j("only", -5))));
            Map<String, Integer> r = Scheduler.rankByPriority(List.of(j("p", Integer.MIN_VALUE), j("q", -1), j("s", Integer.MAX_VALUE)));
            eq(1, r.get("s")); eq(2, r.get("q")); eq(3, r.get("p"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Job(String id, int priority, long submittedAt) {}

class Scheduler {
    private static final Comparator<Job> PRIORITY_DESC = (x, y) -> Integer.compare(y.priority(), x.priority());

    static List<Job> byPriority(List<Job> jobs) {
        List<Job> copy = new ArrayList<>(jobs);
        copy.sort(PRIORITY_DESC);        // TimSort ổn định: phần tử bằng nhau giữ nguyên thứ tự đầu vào
        return copy;                     // chưa cần tie-breaker: ta đang dựa vào tính ổn định của TimSort
    }

    static Map<String, Integer> rankByPriority(List<Job> jobs) {
        Map<String, Integer> ranks = new LinkedHashMap<>();
        int rank = 0;
        int previousPriority = 0;
        boolean firstOfRun = true;
        for (Job job : byPriority(jobs)) {
            if (firstOfRun || job.priority() != previousPriority) {
                rank++;                                   // dense rank: bước nhảy luôn là 1
                previousPriority = job.priority();
                firstOfRun = false;
            }
            ranks.put(job.id(), rank);
        }
        return ranks;
    }
}`,
      hints: [
        '{{copy.sort(cmp)}} chứ không phải {{new PriorityQueue<>(cmp)}}: heap không ổn định, hai job cùng priority sẽ ra thứ tự phụ thuộc vào cách sift-up.',
        'So sánh {{int}} bằng {{Integer.compare(y.priority(), x.priority())}} để giảm dần mà không tràn.',
        '{{rankByPriority}}: lặp danh sách đã sort, tăng {{rank}} chỉ khi priority đổi; dùng {{LinkedHashMap}} nếu bạn muốn thứ tự lặp của map cũng theo hạng.',
      ],
      explain: `Bài này có hai tầng. Tầng thứ nhất là **tính ổn định**: comparator cố ý trả 0 cho mọi cặp cùng priority, nên thứ tự quyết định là thứ tự đầu vào — đúng những gì {{List.sort}} (TimSort) hứa và {{PriorityQueue}} không hứa. Đây là cách dùng ổn định trong thực tế: sort theo lương trên danh sách đã sort theo tên, hoặc "job gửi trước được xử lý trước trong cùng mức ưu tiên".

Tầng thứ hai là **dense rank**: hạng chỉ tăng khi priority đổi, nên khoảng cách điểm (100 so với 1) không làm nhảy hạng. Muốn "competition rank" (1, 2, 2, 4) thì cộng số phần tử đã qua thay vì 1.

Lỗi kinh điển: viết {{x.priority() - y.priority()}} thay cho {{Integer.compare}} — với {{Integer.MIN_VALUE}} thì phép trừ tràn thành số dương, comparator mất tính bắc cầu, và {{List.sort}} có thể ném {{IllegalArgumentException: Comparison method violates its general contract}}. Nếu bạn không muốn dựa vào tính ổn định của {{List.sort}} (vì ai đó có thể đổi cách sort, hoặc cần kết quả giống hệt nhau trên mọi máy), hãy thêm {{thenComparingLong(Job::submittedAt)}} để thứ tự trở nên xác định tuyệt đối.`,
    },
  ],
  check: [
    {
      q: 'Danh sách {{List<Job>}} đã sort theo {{name}} tăng dần. Bạn {{sort}} lại theo {{score}} giảm dần bằng comparator chỉ chứa {{score}}. Với hai job cùng {{score}}, thứ tự kết quả là gì?',
      options: ['Ngẫu nhiên, vì sort không đảm bảo gì', 'Giữ nguyên thứ tự theo {{name}} vì {{List.sort}} dùng TimSort ổn định', 'Luôn theo thứ tự thêm vào ban đầu, trước cả lần sort theo name', 'Java tự thêm tie-breaker theo {{hashCode}}'],
      answer: 1,
      explain: `{{List.sort}}/{{Collections.sort}} (object) dùng TimSort và được đặc tả là **ổn định**: phần tử so sánh bằng nhau giữ thứ tự tương đối đầu vào, nên danh sách vẫn còn "dấu" của lần sort theo tên. Muốn chắc chắn không phụ thuộc, hãy thêm tie-breaker vào comparator. {{PriorityQueue}} thì không ổn định.`,
    },
    {
      q: 'Comparator {{(a, b) -> (int) (a.longField - b.longField)}} có vấn đề gì?',
      options: ['Không có vấn đề, chỉ chậm hơn một chút', 'Hiệu {{long}} bị ép về {{int}}: hai giá trị cách nhau hơn 2^31 cho dấu sai, phá tính bắc cầu và có thể ném "Comparison method violates its general contract" khi sort', 'Chỉ sai khi một trong hai giá trị là số âm', 'Không biên dịch được vì lambda thiếu kiểu'],
      answer: 1,
      explain: `Ép {{long}} về {{int}} giữ lại 32 bit thấp, nên {{Long.MAX_VALUE}} thành -1 và dấu sai. Hệ quả không chỉ là thứ tự lộn xộn mà còn là {{IllegalArgumentException}} từ TimSort, và vì vụ nổ phụ thuộc dữ liệu nên nó có thể chỉ xảy ra trên production. Đúng là {{Comparator.comparingLong(X::longField)}} hoặc {{Long.compare}}.`,
    },
    {
      q: 'Vì sao {{List.of("b", "a").sort(Comparator.naturalOrder())}} ném exception, trong khi {{Arrays.asList("b", "a").sort(Comparator.naturalOrder())}} chạy được?',
      options: ['Vì {{List.of}} không chấp nhận {{Comparator}} tự nhiên', 'Vì {{List.of}} trả danh sách bất biến: {{sort}} phải ghi lại phần tử bằng {{set}}, mà {{set}} ném {{UnsupportedOperationException}}; {{Arrays.asList}} cấm thêm/xoá nhưng cho phép {{set}}', 'Vì {{Arrays.asList}} trả về một bản copy nên luôn an toàn', 'Vì {{sort}} chỉ hoạt động với {{ArrayList}}'],
      answer: 1,
      explain: `{{List.sort}} được cài đặt bằng cách đọc ra mảng, sắp xếp, rồi ghi lại vào từng vị trí qua {{set}}. Danh sách bất biến của {{List.of}}, {{copyOf}}, {{toUnmodifiableList}} chặn {{set}} nên nhận {{UnsupportedOperationException}} — phải copy ra {{ArrayList}} trước. {{Arrays.asList}} là view **cố định kích thước** của mảng: {{add}}/{{remove}} bị cấm nhưng {{set}} thì được, nên sort chạy và làm đổi luôn mảng gốc. {{nullsLast}} không liên quan ở đây.`,
    },
  ],
  related: ['collections-013', 'collections-020', 'collections-030'],
  tags: ['Comparable', 'Comparator', 'TimSort', 'stable sort', 'Collator'],
},
{
  id: 'lesson-collections-008',
  track: 'collections',
  order: 8,
  title: 'Tự cài HashMap nhỏ: hash spreading, bucket, va chạm và resize',
  level: 'senior',
  minutes: 35,
  goals: [
    'Lần theo được {{put}} và {{get}} từ {{hashCode}} tới bucket, rồi tới {{equals}}',
    'Tự cài map dùng chaining, capacity lũy thừa của 2 và resize mà không làm mất dữ liệu',
    'Giải thích được treeify của JDK 17 giúp gì và vì sao không nên tự thay {{HashMap}} bằng bản đồ chơi'
  ],
  body: `**Tóm tắt:** {{HashMap}} biến key thành một chỉ số bucket bằng hash, rồi tìm key trong bucket đó bằng {{equals}}. Hash phân tán tốt cho thao tác trung bình gần O(1); va chạm, resize và hợp đồng {{equals}}/{{hashCode}} giải thích phần lớn lỗi thực tế.

### Từ điển thuật ngữ bằng một ví dụ
Hãy tưởng tượng tủ hồ sơ có nhiều ngăn:
- **Hash (mã băm):** một số nguyên do {{hashCode()}} trả về, giống mã phân loại hồ sơ. Nó không phải ID duy nhất: hai key khác nhau có thể cùng mã.
- **Bucket (ngăn):** một vị trí trong mảng nội bộ. Nhiều key có thể phải dùng chung một ngăn.
- **Collision (va chạm):** hai key rơi vào cùng bucket; map phải so sánh chúng thay vì giả định chúng là một.
- **Capacity (sức chứa bảng):** số bucket, không phải số phần tử tối đa.
- **Load factor (hệ số tải):** ngưỡng trung bình cho biết bảng đã đủ đông để mở rộng; mặc định của {{HashMap}} là 0.75.

### Một lệnh put đi qua những bước nào?
Trong OpenJDK 17, bảng bucket được cấp phát lười: tạo {{new HashMap<>()}} chưa cần lập tức có mảng 16 ô; lần thêm đầu tiên mới tạo bảng. Khi thêm một cặp key/value:
1. Tính {{key.hashCode()}}. HashMap trộn thêm các bit cao vào bit thấp bằng {{h ^ (h >>> 16)}}. Vì capacity là lũy thừa của 2, phép chọn bucket chỉ nhìn các bit thấp; trộn giúp thông tin ở bit cao cũng ảnh hưởng tới vị trí.
2. Tính {{index = (capacity - 1) & hash}}. Với capacity 16, mask là 15 (nhị phân 1111), nên chỉ bốn bit thấp xác định bucket.
3. Nếu bucket trống, tạo node. Nếu đã có node, so hash trước để loại nhanh phần lớn ứng viên, sau đó dùng {{equals}} để xác nhận key. Cùng hash **không đồng nghĩa** cùng key.
4. Nếu key đã có, thay value; nếu chưa, thêm node và có thể resize khi số phần tử vượt threshold.

~~~flow
title: put: hash chọn bucket, equals xác nhận key
dir: TB
put[put(key, value)] -> hash[Tính hash và trộn bit cao]
hash -> idx[Tính index bằng mask]
idx -> empty{Bucket trống?}
empty -> newn[Tạo node mới]: có
empty -> walk{Duyệt node, so hash rồi equals}: không
walk -> same{Đã có key này?}
same -> over[Ghi đè value cũ]: có
same -> them[Thêm node vào cuối bucket]: chưa có
newn -> grow{Vượt threshold?}
them -> grow
grow -> resize[Resize: gấp đôi bảng]: có
grow -> done((Xong)): không
resize -> done
~~~
Hash chỉ chọn bucket và thu hẹp ứng viên; equals mới quyết định ghi đè hay thêm node mới.

~~~java
Map<String, Integer> counts = new HashMap<>();
counts.put("tea", 1);          // hash → bucket → node mới
counts.put("tea", 2);          // cùng key: cập nhật value, không tăng size
int n = counts.get("tea");     // tính bucket rồi so key; n = 2
~~~

### Vì sao capacity là lũy thừa của 2?
Với bảng 16 bucket, {{(16 - 1) & hash}} là một phép AND bit rẻ, tương đương {{hash % 16}} khi xét phần dư không âm. Bit mask chỉ cho kết quả đúng khi capacity là lũy thừa của 2. Nếu capacity 12, {{11 & hash}} không phân bố đều như phép chia dư cho 12. Đây là lựa chọn kỹ thuật của HashMap, không phải yêu cầu của mọi hash table.

Hiệu năng O(1) là **trung bình**, không phải lời hứa cho mọi input. Nếu 100.000 key dồn vào một bucket dạng danh sách, một lần tìm có thể phải so sánh gần 100.000 node. Đó là lý do phải thiết kế {{hashCode}} phân bố tốt và không được xem hash như khóa duy nhất.

### Va chạm, treeify và giới hạn của cây
Ban đầu bucket là danh sách liên kết: mỗi node giữ hash, key, value và liên kết tới node tiếp theo. Từ Java 8, khi bucket quá dài và bảng đã đủ lớn (ngưỡng treeify là 8 node, bảng tối thiểu 64 bucket), HashMap có thể đổi bucket đó thành cây đỏ-đen. Cây đỏ-đen là cây tìm kiếm tự cân bằng; với các key so sánh được, tìm kiếm trong bucket thường gần O(log n) thay vì O(n).

Nếu bảng còn nhỏ hơn 64 bucket, HashMap ưu tiên resize: nhiều va chạm khi bảng bé có thể chỉ vì thiếu bucket. Key có cùng hash nhưng không có thứ tự tự nhiên cũng không biến thành bảo đảm O(log n) tuyệt đối cho mọi phép tìm; tree bin có xử lý phụ và trường hợp khó hơn. Vì thế treeify giảm rủi ro va chạm nặng, nhưng không thay cho giới hạn request, kiểm tra đầu vào hay key tốt. Khi bucket giảm đủ nhỏ, cây có thể lại thành danh sách.

### Resize: đắt một lần để rẻ nhiều lần
Threshold mặc định là {{capacity × 0.75}}: bảng 16 bucket có ngưỡng 12; khi thêm phần tử thứ 13, bảng thường tăng lên 32. Tất cả node phải được phân bố lại, nên một lần resize tốn O(n), nhưng các lần tăng gấp đôi làm chi phí thêm phần tử tính trung bình vẫn O(1) amortized (trung bình dài hạn).

Trong JDK 8+, hash đã lưu trong node không cần tính lại từ key. Khi capacity tăng từ {{oldCap}} lên gấp đôi, node hoặc ở nguyên bucket cũ, hoặc chuyển sang {{oldIndex + oldCap}}; bit {{hash & oldCap}} phân biệt hai nhóm. Bản MiniHashMap ở bài tập sẽ tính lại chỉ số từ hash đã lưu để code dễ đọc, nhưng vẫn không gọi lại {{key.hashCode()}}.

| Tình huống | Điều cần nhớ |
|---|---|
| Nạp trước 100.000 entry | Chọn capacity ban đầu phù hợp để giảm resize; {{new HashMap<>(100_000)}} là capacity, không phải ngưỡng đủ 100.000 phần tử ở load factor 0.75 |
| Key là object tự viết | Nếu {{a.equals(b)}} thì bắt buộc {{a.hashCode() == b.hashCode()}} |
| Field của key đổi sau {{put}} | Entry nằm ở bucket cũ, {{get}} tính hash mới và thường không tìm ra; dùng key bất biến |
| Nhiều thread cùng ghi | {{HashMap}} không thread-safe; dùng {{ConcurrentHashMap}} khi phù hợp, không dựa vào treeify |

### Ví dụ đời thực
Một dịch vụ gom số dư theo {{AccountKey}} cho báo cáo cuối ngày. Sau khi thêm mã chi nhánh vào {{equals}} nhưng quên đưa field đó vào {{hashCode}}, hai object bằng nhau có thể vào bucket khác nhau; truy vấn bằng object mới trả về thiếu dữ liệu dù log nhìn thấy cả hai mã. Cách điều tra là kiểm tra cặp key cụ thể: {{equals}}, hash, bucket dự kiến và số entry; không chỉ nhìn tổng {{size}}. Bản sửa đưa cùng tập field vào cả hai method, hoặc dùng record bất biến, rồi thêm test rằng hai instance bằng nhau có thể tìm cùng entry trong HashMap. Đây là ví dụ tình huống điển hình; ngưỡng hash table không phải chỉ số hiệu năng đo được của hệ thống.

### Trả lời mẫu khi phỏng vấn
“Tôi giải thích HashMap theo luồng put/get. HashMap lấy hashCode, trộn bit cao xuống thấp rồi dùng mask với capacity lũy thừa của hai để chọn bucket. Trong bucket, hash giúp loại ứng viên nhanh nhưng equals mới quyết định hai key có bằng nhau hay không. Vì vậy hợp đồng bắt buộc là key bằng nhau phải có cùng hashCode, và các field dùng làm key nên bất biến. Va chạm thường được lưu thành danh sách; từ Java 8, bucket đủ dài trong bảng đủ lớn có thể thành cây đỏ-đen để giảm chi phí tìm kiếm, còn bảng nhỏ thì ưu tiên resize. Resize tăng capacity gấp đôi và phân bố lại node, nên có một lần O(n), nhưng thao tác thêm vẫn O(1) trung bình amortized. Trong production tôi đặt initial capacity nếu biết kích thước, theo dõi phân bố key và không dùng HashMap cho ghi đồng thời; khi cần tôi chọn ConcurrentHashMap hoặc cache chuyên dụng.”

> Senior tip: Nếu size ổn định mà CPU tăng quanh {{get}}/{{put}}, đo phân bố hash và độ dài bucket trước khi tăng heap. Đừng cố chữa hash kém bằng capacity rất lớn: bảng thưa tiêu tốn bộ nhớ, còn key mutable vẫn có thể làm entry “mất”.

### Liên hệ phỏng vấn
Hãy tự vẽ đường đi {{put}}: {{hashCode → spread → index → bucket → equals → insert/update → threshold}}. Khi được hỏi tại sao O(1), nói rõ đó là trung bình dưới giả định hash phân tán; khi được hỏi treeify, nêu cả điều kiện bucket dài và capacity tối thiểu, không tuyên bố mọi va chạm đều chắc chắn O(log n).`,
  exercises: [
    {
      title: 'Cài MiniHashMap bằng bucket và danh sách va chạm',
      prompt: `Hãy hoàn thiện {{MiniHashMap<K,V>}} dùng một mảng bucket và chaining (mỗi bucket là danh sách node). Key và value không được null. Map có capacity ban đầu là lũy thừa của 2, ngưỡng tải 0.75, {{put}} trả value cũ (hoặc null), cập nhật key bằng nhau không làm tăng {{size}}, {{get}} trả null nếu chưa có key, và resize phải giữ nguyên mọi cặp đã lưu. Không cần cài treeify; hãy ghi nhớ đây là phần giản lược để học.`,
      starter: `class MiniHashMap<K, V> {
    MiniHashMap(int initialCapacity) {
        throw new UnsupportedOperationException("TODO");
    }

    V put(K key, V value) {
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    int capacity() {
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
    static final class Key {
        final String text;
        final int hash;
        Key(String text, int hash) { this.text = text; this.hash = hash; }
        @Override public int hashCode() { return hash; }
        @Override public boolean equals(Object o) {
            return o instanceof Key k && hash == k.hash && text.equals(k.text);
        }
    }
    public static void main(String[] args) {
        check("separate keys in the same bucket", () -> {
            MiniHashMap<Key, String> m = new MiniHashMap<>(4);
            m.put(new Key("a", 1), "one");
            m.put(new Key("b", 1), "two");
            eq("one", m.get(new Key("a", 1)));
            eq("two", m.get(new Key("b", 1)));
            eq(null, m.get(new Key("missing", 1)));
            eq(2, m.size());
        });
        check("equal key replaces value without growing", () -> {
            MiniHashMap<Key, Integer> m = new MiniHashMap<>(4);
            eq(null, m.put(new Key("same", 7), 10));
            eq(Integer.valueOf(10), m.put(new Key("same", 7), 20));
            eq(Integer.valueOf(20), m.get(new Key("same", 7)));
            eq(1, m.size());
        });
        check("resize retains entries and doubles power-of-two capacity", () -> {
            MiniHashMap<Integer, String> m = new MiniHashMap<>(4);
            for (int i = 0; i < 4; i++) m.put(i, "v" + i);
            eq(8, m.capacity());
            eq(4, m.size());
            for (int i = 0; i < 4; i++) eq("v" + i, m.get(i));
        });
        check("negative hashes and high-bit hashes remain findable", () -> {
            MiniHashMap<Key, String> m = new MiniHashMap<>(16);
            m.put(new Key("negative", -17), "n");
            m.put(new Key("high", 0x10001), "h");
            eq("n", m.get(new Key("negative", -17)));
            eq("h", m.get(new Key("high", 0x10001)));
        });
        check("rejects null keys and values", () -> {
            MiniHashMap<String, String> m = new MiniHashMap<>(2);
            try { m.put(null, "x"); throw new AssertionError("null key accepted"); }
            catch (NullPointerException expected) { }
            try { m.put("x", null); throw new AssertionError("null value accepted"); }
            catch (NullPointerException expected) { }
            eq(0, m.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class MiniHashMap<K, V> {
    private static final class Node<K, V> {
        final int hash;
        final K key;
        V value;
        Node<K, V> next;
        Node(int hash, K key, V value, Node<K, V> next) {
            this.hash = hash; this.key = key; this.value = value; this.next = next;
        }
    }

    private Node<K, V>[] table;
    private int size;
    private int threshold;

    @SuppressWarnings("unchecked")
    MiniHashMap(int initialCapacity) {
        if (initialCapacity < 1) throw new IllegalArgumentException("initialCapacity");
        int capacity = 1;
        while (capacity < initialCapacity) capacity <<= 1;
        capacity = Math.max(2, capacity);
        table = (Node<K, V>[]) new Node[capacity];
        threshold = Math.max(1, capacity * 3 / 4);
    }

    private static int spread(Object key) {
        int h = key.hashCode();
        return h ^ (h >>> 16);
    }

    V put(K key, V value) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        int hash = spread(key);
        int index = (table.length - 1) & hash;
        for (Node<K, V> n = table[index]; n != null; n = n.next) {
            if (n.hash == hash && n.key.equals(key)) {
                V old = n.value;
                n.value = value;
                return old;
            }
        }
        if (size + 1 > threshold) {
            resize();
            index = (table.length - 1) & hash;
        }
        table[index] = new Node<>(hash, key, value, table[index]);
        size++;
        return null;
    }

    V get(K key) {
        Objects.requireNonNull(key, "key");
        int hash = spread(key);
        for (Node<K, V> n = table[(table.length - 1) & hash]; n != null; n = n.next)
            if (n.hash == hash && n.key.equals(key)) return n.value;
        return null;
    }

    @SuppressWarnings("unchecked")
    private void resize() {
        Node<K, V>[] old = table;
        table = (Node<K, V>[]) new Node[old.length * 2];
        for (Node<K, V> head : old) {
            while (head != null) {
                Node<K, V> next = head.next;
                int index = head.hash & (table.length - 1);
                head.next = table[index];
                table[index] = head;
                head = next;
            }
        }
        threshold = Math.max(1, table.length * 3 / 4);
    }

    int size() { return size; }
    int capacity() { return table.length; }
}`,
      hints: [
        'Mỗi node cần lưu hash đã trộn, key, value và node kế tiếp. Chọn bucket bằng {{(table.length - 1) & hash}} rồi duyệt danh sách.',
        'Trong bucket, chỉ cập nhật khi cả hash trùng và {{n.key.equals(key)}} đúng; cùng hash chưa đủ. Kiểm tra key/value null trước khi sửa map.',
        'Resize: cấp phát mảng gấp đôi, chuyển từng node theo hash đã lưu, sau đó cập nhật threshold. Nếu thêm key mới làm {{size + 1 > threshold}}, tính lại index sau resize.'
      ],
      explain: `### Cách hiện thực
{{Node}} giữ bốn thứ: hash đã trộn, key, value và liên kết {{next}}. Mảng {{table}} trỏ tới đầu từng danh sách. {{put}} duyệt bucket trước để tìm key bằng nhau; chỉ khi không có mới kiểm tra ngưỡng và thêm node. Như vậy cập nhật value không làm size tăng, cũng không resize vô ích.

### Resize và các góc cạnh
Capacity được làm tròn lên lũy thừa của 2 để mask chọn bucket đúng. Sau khi mảng tăng gấp đôi, chỉ số được tính lại từ hash đã lưu, không gọi lại {{hashCode}}. Ví dụ hai key va chạm vẫn được giữ như hai node khác nhau; test kiểm tra cả chúng trước và sau khi resize. Hash âm không phải trường hợp đặc biệt: AND với mask vẫn tạo chỉ số không âm.

### Khác với HashMap của JDK
Bản học tập chỉ dùng danh sách và không hỗ trợ xóa, null, cây, tối ưu bộ nhớ, xử lý cực đại capacity hay thread safety. {{HashMap}} thật có nhiều nhánh tối ưu và tree bin. Không dùng code bài tập này trong production. Đặc biệt, test null ở đây là hợp đồng do đề chọn; {{HashMap}} chuẩn cho phép một key null và nhiều value null.`,
    }
  ],
  check: [
    {
      q: 'Trong bucket có hai key khác nhau nhưng cùng {{hashCode}}. HashMap dùng điều gì để quyết định có phải cùng key không?',
      options: ['Chỉ so sánh {{hashCode}} vì hash là duy nhất', 'So sánh {{equals}} sau khi xét hash', 'So sánh {{toString}}', 'Luôn ghi đè node cũ'],
      answer: 1,
      explain: 'B đúng: hash chọn bucket và giúp lọc ứng viên; {{equals}} quyết định key có bằng nhau không. A sai vì collision là hợp lệ, hash không duy nhất. C sai vì {{toString}} không thuộc hợp đồng map. D sai vì key khác nhau cùng bucket phải cùng tồn tại.',
    },
    {
      q: 'Bảng có capacity 16, load factor 0.75, size đang là 12. Điều gì thường xảy ra khi thêm một key mới?',
      options: ['Resize lên 32 vì size vượt threshold 12', 'Treeify mọi bucket vì capacity đạt 16', 'Từ chối put vì map đã đầy', 'Không resize cho tới phần tử thứ 17'],
      answer: 0,
      explain: 'A đúng: threshold là 16 × 0.75 = 12; thêm phần tử mới làm size thành 13 nên bảng tăng gấp đôi. B sai vì treeify phụ thuộc độ dài một bucket và capacity tối thiểu 64. C sai vì threshold không phải giới hạn cứng. D nhầm capacity với số entry.',
    },
    {
      q: 'Vì sao {{HashMap}} dùng capacity là lũy thừa của 2?',
      options: ['Để mọi hashCode trở thành duy nhất', 'Để không cần gọi {{equals}}', 'Để chọn bucket bằng mask bit thấp một cách rẻ', 'Để ngăn key null'],
      answer: 2,
      explain: 'C đúng: {{(capacity - 1) & hash}} chọn bucket nhanh khi capacity là lũy thừa của 2. A sai vì vẫn có collision. B sai vì hash trùng vẫn cần {{equals}}. D sai vì null key không liên quan tới capacity; HashMap còn hỗ trợ null key.',
    }
  ],
  related: ['collections-001', 'collections-014', 'collections-031'],
  tags: ['HashMap', 'hash spreading', 'bucket', 'resize', 'treeify']
},
{
  id: 'lesson-collections-009',
  track: 'collections',
  order: 9,
  title: 'LinkedHashMap access-order: LRU cache có giới hạn trọng lượng',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được {{LinkedHashMap}} nối entry theo thứ tự chèn hoặc thứ tự truy cập bên cạnh cấu trúc tra cứu',
    'Cài cache LRU có giới hạn trọng lượng, cập nhật trọng lượng khi thay key và loại nhiều entry theo thứ tự cũ nhất',
    'Nhận ra {{get}} trong access-order là thao tác làm đổi thứ tự, và chọn giải pháp production khi cần concurrency hoặc TTL'
  ],
  body: `**Tóm tắt:** {{LinkedHashMap}} kết hợp tra cứu theo hash với một danh sách liên kết giữ thứ tự entry. Chọn {{accessOrder=true}} thì thao tác truy cập đưa entry về cuối; entry ở đầu là ít được dùng gần đây nhất, phù hợp để xây cache LRU có giới hạn.

### Thuật ngữ và mô hình
- **Cache (bộ nhớ đệm):** giữ bản sao dữ liệu hay dùng để giảm việc đọc nguồn chậm hơn, ví dụ lưu hồ sơ khách vừa xem thay vì truy vấn database mỗi lần.
- **Eviction (loại bỏ):** bỏ entry khi cache chạm giới hạn.
- **LRU (Least Recently Used):** chính sách bỏ entry lâu nhất chưa được dùng. “Cũ” nói về lần truy cập, không nhất thiết thời điểm tạo.
- **Weight (trọng lượng):** ước lượng dung lượng của một entry. Nếu mỗi giá trị có kích thước rất khác nhau, giới hạn số entry không giới hạn tốt lượng bộ nhớ.

### Hai cấu trúc cùng hoạt động
{{HashMap}} giải quyết “key này ở đâu?” bằng hash và bucket. {{LinkedHashMap}} thêm hai liên kết trước/sau cho mỗi entry để duyệt được thứ tự. Constructor {{new LinkedHashMap<>(initialCapacity, loadFactor, true)}} bật access-order; truyền {{false}} (hoặc dùng constructor thường) giữ insertion-order, tức thứ tự thêm vào.

Khi đọc key trong access-order, entry được nối lại về cuối như vừa dùng. Hình dung hàng đợi: đầu là người chờ lâu nhất; cuối là người vừa được phục vụ.

~~~text
Trước get(A):  đầu [B] -> [C] -> [A] cuối
Sau get(B):    đầu [C] -> [A] -> [B] cuối
Thêm D, cần bỏ 1: loại C
~~~

### Vì sao callback removeEldestEntry chưa đủ cho mọi giới hạn?
Với giới hạn **số entry**, subclass có thể override {{removeEldestEntry}} và trả về {{size() > maxEntries}}; callback được gọi sau {{put}} để bỏ entry đầu nếu vượt ngưỡng. Đây là cách ngắn cho cache đơn giản.

Với **weight budget**, một lần thêm có thể buộc bỏ nhiều entry. Ví dụ budget 6; cache đang có A=2, B=2, C=2; thêm D=4 làm tổng 10. Cần bỏ B và C (cũ nhất) mới còn A+D=6. {{removeEldestEntry}} chỉ quyết định bỏ entry già nhất sau lần put, nên vòng lặp iterator rõ ràng hơn: trừ trọng lượng entry đầu, {{iterator.remove()}}, lặp tới khi tổng không vượt budget.

~~~flow
title: Vượt budget: loại entry cũ nhất lặp lại
dir: TB
them[Thêm entry mới, tổng vượt budget] -> dau[Lấy entry ở đầu: cũ nhất]
dau -> bo[Bỏ entry và trừ trọng lượng]
bo -> vuot{Tổng còn vượt budget?}
vuot -> dau: có, bỏ tiếp
vuot -> dung((Vừa budget, dừng)): không
~~~
Vì một entry mới có thể nặng, cần lặp lại việc loại entry đầu cho tới khi tổng trọng lượng vừa budget.

### Ví dụ code: cache có trọng lượng
~~~java
LinkedHashMap<String, Cell<String>> map =
        new LinkedHashMap<>(16, 0.75f, true);
Cell<String> hit = map.get("customer:42"); // hit được chuyển thành mới dùng nhất
// Sau put, lặp từ entrySet().iterator().next() và bỏ eldest
// cho tới khi totalWeight <= maxWeight.
~~~

{{Cell}} ở ví dụ chứa value và trọng lượng do ứng dụng ước tính. Trọng lượng không phải số byte JVM chính xác. Một cache có thể ước lượng theo kích thước payload, số trang, hoặc chi phí lưu trữ; phải thống nhất đơn vị và tránh cộng tràn số. Bài tập dùng số nguyên dương và tổng kiểu {{long}}.

### Trình tự đúng khi put/update
1. Xác nhận key/value hợp lệ, weight dương và không lớn hơn budget. Kiểm tra trước khi thay entry cũ để đầu vào không hợp lệ không làm hỏng cache.
2. Nếu key đã có, lấy trọng lượng cũ và trừ khỏi tổng. {{get}} cũng làm key thành mới dùng nhất; sau đó {{put}} value mới để entry vẫn nằm cuối.
3. Cộng weight mới, rồi duyệt từ entry đầu loại từng entry cho đến khi tổng vừa giới hạn.
4. Khi evict, cập nhật tổng cùng lúc với xóa entry. Nếu quên bước này, cache nghĩ đã còn trống trong khi thực tế giữ quá nhiều dữ liệu.

### Bẫy: get không còn là đọc thuần
Với access-order, {{get}} thay đổi liên kết và có thể tăng {{modCount}}. Nếu đang dùng iterator rồi gọi {{get}} trên cùng map, iterator có thể ném {{ConcurrentModificationException}} dù không thêm/xóa key theo cách thông thường. {{containsKey}} kiểm tra có key nhưng không cập nhật recency, nên không thay được {{get}} khi muốn tính đó là sử dụng.

{{LinkedHashMap}} không thread-safe. Cả {{get}} cũng sửa thứ tự, nên nhiều thread chỉ đọc vẫn có thể tranh chấp. Bọc mỗi thao tác map mà bỏ quên biến {{totalWeight}} bên ngoài vẫn không bảo vệ invariant tổng trọng lượng. Cần đồng bộ toàn bộ thao tác compound hoặc chọn cache concurrent đã xử lý eviction, chẳng hạn Caffeine.

### Ví dụ đời thực
Một API giữ response hồ sơ khách hàng trong cache để giảm truy vấn database. Giới hạn 10.000 key chưa chắc an toàn nếu một số response có ảnh đại diện hoặc lịch sử lớn; cache có thể chiếm heap vượt dự kiến. Nhóm có thể gán weight theo kích thước payload, đặt budget, theo dõi hit rate (tỷ lệ request được cache đáp ứng), eviction và heap. Nếu hit rate thấp, đừng chỉ tăng budget: dữ liệu có thể không có locality (các key cũ không được dùng lại), hoặc LRU thuần không hợp workload. Con số và budget cần đo theo hệ thống thật; đây là cách điều tra, không phải ngưỡng khuyến nghị cố định.

### Trả lời mẫu khi phỏng vấn
“LinkedHashMap giữ hash table để tra cứu và danh sách liên kết đôi để giữ thứ tự. Với access-order, get và put key đã tồn tại đưa entry về cuối, còn đầu danh sách là entry ít được dùng gần đây nhất. Cache giới hạn số entry có thể dùng removeEldestEntry. Nếu giới hạn theo weight, một lần thêm có thể cần loại nhiều entry, nên tôi cập nhật tổng trọng lượng rồi lặp từ eldest bằng iterator cho đến khi dưới budget. Tôi validate weight trước khi thay entry và cập nhật cả totalWeight khi update hoặc eviction. Điểm dễ bỏ sót là access-order get làm thay đổi cấu trúc, nên LinkedHashMap không thread-safe kể cả luồng chỉ đọc. Với production cần concurrency, TTL, thống kê và tải cache, tôi thường chọn Caffeine; tôi đo hit rate và eviction trước khi thay chính sách.”

> Senior tip: Đặt budget dựa trên heap thực đo và thêm headroom cho GC, không quy đổi weight thành byte chính xác nếu chưa tính overhead của object, key và node.

### Liên hệ phỏng vấn
Nói rõ khác nhau giữa insertion-order và access-order; mô tả danh sách đầu/c cuối trước và sau {{get}}; giải thích vì sao update không được tính thành hai entry; và chỉ ra rằng LRU không có TTL (hết hạn theo thời gian), đồng thời không tự giải quyết cache stampede (nhiều request cùng tải một key bị thiếu).`,
  exercises: [
    {
      title: 'Cài weighted LRU bằng LinkedHashMap',
      prompt: `Hoàn thiện {{WeightedLruCache<K,V>}}. Cache có tổng weight tối đa, mỗi value có weight nguyên dương. {{get}} trả value hoặc null và làm entry thành vừa được dùng; {{containsKey}} không đổi thứ tự; {{put}} thay entry cũ đúng weight, rồi bỏ một hay nhiều entry ít được dùng nhất đến khi tổng không vượt budget. Key/value null, weight không dương hoặc weight lớn hơn budget phải ném exception và không làm thay đổi cache.`,
      starter: `class WeightedLruCache<K, V> {
    WeightedLruCache(int maxWeight) {
        throw new UnsupportedOperationException("TODO");
    }

    V get(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean containsKey(K key) {
        throw new UnsupportedOperationException("TODO");
    }

    void put(K key, V value, int weight) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    long currentWeight() {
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
        check("get refreshes recency before weighted eviction", () -> {
            WeightedLruCache<String, String> c = new WeightedLruCache<>(5);
            c.put("A", "a", 2); c.put("B", "b", 2);
            eq("a", c.get("A"));
            c.put("C", "c", 3);
            eq(false, c.containsKey("B"));
            eq("a", c.get("A")); eq("c", c.get("C"));
            eq(2, c.size()); eq(5L, c.currentWeight());
        });
        check("one put may evict multiple eldest entries", () -> {
            WeightedLruCache<String, Integer> c = new WeightedLruCache<>(6);
            c.put("A", 1, 2); c.put("B", 2, 2); c.put("C", 3, 2);
            c.get("A");
            c.put("D", 4, 4);
            eq(false, c.containsKey("B")); eq(false, c.containsKey("C"));
            eq(true, c.containsKey("A")); eq(true, c.containsKey("D"));
            eq(2, c.size()); eq(6L, c.currentWeight());
        });
        check("updating key replaces old weight and value", () -> {
            WeightedLruCache<String, String> c = new WeightedLruCache<>(5);
            c.put("A", "old", 2); c.put("B", "b", 2);
            c.put("A", "new", 3);
            eq("new", c.get("A")); eq(5L, c.currentWeight()); eq(2, c.size());
            c.put("C", "c", 2);
            eq(false, c.containsKey("B"));
            eq(5L, c.currentWeight());
        });
        check("invalid overweight put does not modify existing cache", () -> {
            WeightedLruCache<String, String> c = new WeightedLruCache<>(4);
            c.put("A", "a", 2);
            try { c.put("B", "b", 5); throw new AssertionError("overweight accepted"); }
            catch (IllegalArgumentException expected) { }
            eq(true, c.containsKey("A")); eq(false, c.containsKey("B"));
            eq(1, c.size()); eq(2L, c.currentWeight());
        });
        check("containsKey does not refresh recency", () -> {
            WeightedLruCache<String, Integer> c = new WeightedLruCache<>(3);
            c.put("A", 1, 1); c.put("B", 2, 1); c.put("C", 3, 1);
            eq(true, c.containsKey("A"));
            c.put("D", 4, 1);
            eq(false, c.containsKey("A"));
            eq(3L, c.currentWeight());
        });
        check("rejects invalid budget, key, value, and weight", () -> {
            try { new WeightedLruCache<String, String>(0); throw new AssertionError("zero budget accepted"); }
            catch (IllegalArgumentException expected) { }
            WeightedLruCache<String, String> c = new WeightedLruCache<>(3);
            try { c.put("A", "a", 0); throw new AssertionError("zero weight accepted"); }
            catch (IllegalArgumentException expected) { }
            try { c.put(null, "a", 1); throw new AssertionError("null key accepted"); }
            catch (NullPointerException expected) { }
            try { c.put("A", null, 1); throw new AssertionError("null value accepted"); }
            catch (NullPointerException expected) { }
            eq(0, c.size()); eq(0L, c.currentWeight());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record CacheCell<V>(V value, int weight) {}

class WeightedLruCache<K, V> {
    private final int maxWeight;
    private final LinkedHashMap<K, CacheCell<V>> entries =
            new LinkedHashMap<>(16, 0.75f, true);
    private long totalWeight;

    WeightedLruCache(int maxWeight) {
        if (maxWeight <= 0) throw new IllegalArgumentException("maxWeight");
        this.maxWeight = maxWeight;
    }

    V get(K key) {
        CacheCell<V> cell = entries.get(Objects.requireNonNull(key, "key"));
        return cell == null ? null : cell.value();
    }

    boolean containsKey(K key) {
        return entries.containsKey(Objects.requireNonNull(key, "key"));
    }

    void put(K key, V value, int weight) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        if (weight <= 0 || weight > maxWeight) throw new IllegalArgumentException("weight");
        CacheCell<V> old = entries.get(key); // existing key becomes most-recently-used
        if (old != null) totalWeight -= old.weight();
        entries.put(key, new CacheCell<>(value, weight));
        totalWeight += weight;
        evictToBudget();
    }

    private void evictToBudget() {
        Iterator<Map.Entry<K, CacheCell<V>>> it = entries.entrySet().iterator();
        while (totalWeight > maxWeight) {
            Map.Entry<K, CacheCell<V>> eldest = it.next();
            totalWeight -= eldest.getValue().weight();
            it.remove();
        }
    }

    int size() { return entries.size(); }
    long currentWeight() { return totalWeight; }
}`,
      hints: [
        'Dùng {{new LinkedHashMap<>(16, 0.75f, true)}}; boolean cuối bật access-order. Gói value cùng weight trong một record để không bị lệch hai map riêng.',
        'Trước khi thay key, trừ weight cũ; sau khi thêm value mới, cộng weight mới. Dùng {{long}} cho tổng để phép cộng trung gian không tràn int.',
        'Duyệt từ {{entrySet().iterator().next()}} tới khi vừa budget; giảm tổng rồi gọi {{iterator.remove()}}. {{containsKey}} không làm mới recency; {{get}} thì có.',
        'Validate tất cả đầu vào trước khi sửa map. Nếu key đã tồn tại mà weight mới lớn hơn budget, đề yêu cầu ném lỗi và giữ entry cũ nguyên vẹn.'
      ],
      explain: `### Cơ chế LRU
Tham số access-order là {{true}}. Do đó {{get}} đưa entry vừa đọc về cuối danh sách và {{entrySet}} duyệt từ ít dùng gần đây nhất tới vừa dùng. Khi tổng weight vượt budget, iterator xóa eldest từng cái; một lần put có thể phải xóa nhiều entry.

### Cập nhật đúng invariant
Invariant là {{totalWeight}} luôn bằng tổng weight của mọi entry còn trong map và không âm. Khi thay key, phải trừ weight cũ đúng một lần rồi cộng weight mới. Việc kiểm tra null/weight diễn ra trước mọi thay đổi để lỗi đầu vào không để lại cache nửa cập nhật. Tổng dùng {{long}} để tránh tràn khi weight cộng dồn.

### Lỗi dễ mắc
- Chỉ xóa một entry: không đủ nếu entry mới nặng hơn phần ngân sách còn lại; dùng vòng lặp.
- Quên trừ weight cũ khi update: tổng ảo tăng dần dù size không đổi.
- Gọi {{containsKey}} rồi nghĩ key vừa dùng: phương thức này không đổi thứ tự; chỉ {{get}} là truy cập trong hợp đồng bài.
- Dùng {{LinkedHashMap}} cho nhiều thread mà không khóa cả map lẫn totalWeight: có thể hỏng thứ tự và invariant.

Cache này không có TTL, tải dữ liệu khi miss, chống cache stampede hay đồng bộ. Trong ứng dụng thực tế, chọn Caffeine nếu cần concurrency, eviction theo weight, expiration và thống kê; định nghĩa weigher theo chi phí hợp lý và theo dõi hit rate.`,
    }
  ],
  check: [
    {
      q: 'Với {{new LinkedHashMap<>(16, 0.75f, true)}}, điều gì thường xảy ra sau khi gọi {{get(key)}} thành công?',
      options: ['Entry bị xóa khỏi map', 'Entry chuyển về cuối thứ tự, thành entry mới được dùng gần đây nhất', 'Capacity tăng gấp đôi', 'Map tự hết hạn entry theo thời gian'],
      answer: 1,
      explain: 'B đúng: tham số true bật access-order, get thành công cập nhật vị trí entry. A sai vì đọc không xóa. C sai vì resize phụ thuộc capacity/threshold, không phụ thuộc get. D sai vì LinkedHashMap không có TTL.',
    },
    {
      q: 'Cache có budget 6, đang chứa A=2, B=2, C=2 theo thứ tự cũ tới mới. Sau khi thêm D=4, vì sao cần vòng lặp eviction?',
      options: ['Vì phải xóa cả A, B, C để còn D', 'Vì một entry có thể khiến tổng vượt budget nhiều hơn trọng lượng của eldest, nên có thể phải xóa B và C', 'Vì LinkedHashMap không hỗ trợ iterator.remove', 'Vì weight chỉ có ý nghĩa khi map không có thứ tự'],
      answer: 1,
      explain: 'B đúng: tổng mới là 10; bỏ B được 8 vẫn quá 6, bỏ tiếp C còn A+D=6. A sai vì chỉ cần bỏ tới khi đủ budget. C sai vì Iterator hỗ trợ remove phần tử hiện tại. D sai vì access-order chính là thứ xác định entry cần bỏ trước.',
    },
    {
      q: 'Trong access-order map, {{containsKey(key)}} khác {{get(key)}} thế nào?',
      options: ['Cả hai luôn đưa key về cuối', '{{containsKey}} kiểm tra tồn tại mà không làm mới recency; {{get}} thành công thì có', '{{get}} xóa key còn {{containsKey}} cập nhật value', 'Không có khác biệt trong LinkedHashMap'],
      answer: 1,
      explain: 'B đúng: containsKey không phải thao tác truy cập làm đổi thứ tự; get thành công thay liên kết để entry thành mới nhất. A và D sai vì bỏ qua khác biệt access-order. C sai vì get không xóa hay đổi value.',
    }
  ],
  related: ['collections-005', 'collections-028', 'collections-001'],
  tags: ['LinkedHashMap', 'LRU', 'cache', 'eviction', 'weight']
},
{
  id: 'lesson-collections-010',
  track: 'collections',
  order: 10,
  title: 'LinkedHashMap LRU cache và PriorityQueue min-heap cho Top-K',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được LRU cache là gì, vì sao cần eviction, và cài LRU đơn giản bằng {{LinkedHashMap}} với {{accessOrder}} và {{removeEldestEntry}}',
    'Hiểu {{PriorityQueue}} trong Java là min-heap (heap tối thiểu), cách nó giữ phần tử nhỏ nhất ở đầu, và dùng heap kích thước k để tìm top-K phần tử lớn nhất',
    'Phân tích độ phức tạp thời gian/bộ nhớ của hai cách (heap top-K và sắp xếp toàn bộ) và chọn cách phù hợp khi phỏng vấn'
  ],
  body: `**Tóm tắt:** LRU (Least Recently Used - ít được dùng gần đây nhất) cache lưu dữ liệu hay dùng và tự loại phần tử lâu nhất chưa được truy cập khi đầy; {{LinkedHashMap}} làm được điều này nhờ thứ tự truy cập và {{removeEldestEntry}}. Top-K (lấy K phần tử lớn nhất) thường dùng {{PriorityQueue}} như min-heap kích thước K để đạt O(n log k) thay vì O(n log n) khi sắp xếp cả mảng.

### Thuật ngữ cơ bản
- **Cache (bộ nhớ đệm):** nơi lưu tạm kết quả hay dùng để lần sau lấy nhanh hơn, giống để cuốn sách hay đọc trên bàn thay vì chạy xuống kho mỗi lần.
- **Eviction (loại bỏ):** khi cache đầy, phải bỏ bớt phần tử để nhường chỗ.
- **LRU (Least Recently Used):** chính sách loại phần tử lâu nhất chưa được dùng. "Dùng" ở đây là thao tác đọc/ghi truy cập phần tử đó.
- **Heap (đống):** cấu trúc dữ liệu dạng cây nhị phân gần hoàn chỉnh thỏa tính chất heap. **Min-heap**: phần tử nhỏ nhất luôn ở gốc (đầu). **Max-heap**: phần tử lớn nhất ở gốc.
- **Top-K:** bài toán lấy K phần tử lớn nhất (hoặc nhỏ nhất) trong một tập dữ liệu.

### Phần 1: LinkedHashMap làm LRU cache đơn giản

#### Cái gì và vì sao cần
Giả sử bạn có API trả thông tin sản phẩm. Mỗi lần gọi database mất 20ms, trong khi đọc từ bộ nhớ chỉ vài micro-giây. Nếu 1000 request cùng hỏi sản phẩm hot, cache giúp tránh 999 lần truy vấn lặp. Nhưng bộ nhớ hữu hạn: cache không thể lớn vô hạn, nên cần chính sách eviction. LRU là lựa chọn phổ biến vì dữ liệu vừa dùng thường có xu hướng được dùng lại sớm (tính cục bộ - locality).

#### LinkedHashMap hoạt động thế nào
{{HashMap}} cho tra cứu theo key nhanh (trung bình O(1)) nhưng không nhớ thứ tự truy cập. {{LinkedHashMap}} kế thừa {{HashMap}} và thêm một **danh sách liên kết đôi** nối các entry theo thứ tự. Có hai chế độ:
- **Insertion-order (mặc định):** thứ tự theo lần thêm key lần đầu.
- **Access-order:** bật bằng {{new LinkedHashMap<>(initialCapacity, loadFactor, true)}}. Mỗi lần {{get(key)}} hoặc {{put(key, value)}} với key đã tồn tại sẽ đưa entry đó về **cuối** danh sách (coi như mới dùng nhất). Entry ở **đầu** danh sách là entry ít được dùng gần đây nhất - ứng viên bị loại.

~~~text
capacity = 3, access-order = true
put(A): [A]
put(B): [A, B]
put(C): [A, B, C]
get(A): [B, C, A]      (A vừa được dùng nên chuyển về cuối)
put(D): đầy -> bỏ B (đầu) -> [C, A, D]
~~~

#### removeEldestEntry
{{LinkedHashMap}} có phương thức protected {{removeEldestEntry(Map.Entry<K,V> eldest)}} được gọi **sau mỗi lần {{put}}** (thêm hoặc cập nhật). Mặc định trả {{false}} (không xóa). Ta tạo subclass/anonymous class và override để trả {{size() > capacity}}: khi vượt sức chứa, entry đầu (eldest - lâu nhất chưa dùng trong access-order) sẽ bị tự động xóa.

~~~java
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    LruCache(int capacity) {
        // initialCapacity 16, loadFactor 0.75, accessOrder = true
        super(16, 0.75f, true);
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity; // true -> tự xóa entry đầu
    }
}
~~~

#### Lưu ý quan trọng
- {{get}} trong access-order **thay đổi cấu trúc** map (di chuyển node trong danh sách liên kết), nên {{LinkedHashMap}} không thread-safe ngay cả khi nhiều thread chỉ đọc. Môi trường đa luồng cần {{Collections.synchronizedMap}} (khóa thô, chậm khi tranh chấp cao) hoặc thư viện cache chuyên dụng như Caffeine (có concurrency, TTL, thống kê).
- {{removeEldestEntry}} phù hợp giới hạn số phần tử. Nếu cần giới hạn theo dung lượng byte/weight hoặc TTL (thời gian sống), cần logic phức tạp hơn.
- {{null}} key/value: {{LinkedHashMap}} cho phép như {{HashMap}}, nhưng trong thiết kế cache thực tế thường tránh null để phân biệt "không có trong cache" với "giá trị là null".

### Phần 2: PriorityQueue min-heap cho Top-K

#### Cái gì và vì sao cần
Bài toán: có mảng N số, cần lấy K số lớn nhất. Cách ngây thơ là sắp xếp giảm dần rồi lấy K phần tử đầu: O(n log n). Khi N rất lớn (ví dụ 10 triệu log truy cập, lấy 100 request chậm nhất) và K nhỏ, ta muốn tốt hơn.

#### PriorityQueue trong Java là min-heap
{{PriorityQueue}} (hàng đợi ưu tiên) trong {{java.util}} là một **min-heap** theo thứ tự tự nhiên (natural ordering) hoặc theo {{Comparator}} cung cấp. Phần tử "nhỏ nhất" (ưu tiên cao nhất theo comparator) luôn nằm ở đầu và được lấy ra bởi {{peek()}}/{{poll()}}. Các thao tác chính:
- {{offer(e)}} / {{add(e)}}: thêm phần tử, O(log n) (n là số phần tử trong heap) do phải vun đống (sift up).
- {{poll()}}: lấy và xóa phần tử đầu (nhỏ nhất), O(log n) do sift down.
- {{peek()}}: xem phần tử đầu, O(1).
- {{size()}}: O(1).

Lưu ý: duyệt {{PriorityQueue}} bằng iterator/for-each **không** cho thứ tự tăng dần; chỉ {{poll()}} liên tiếp mới ra thứ tự.

#### Chiến lược Top-K lớn nhất bằng min-heap kích thước K
Ý tưởng: giữ một min-heap chỉ chứa K phần tử lớn nhất đã thấy. Phần tử ở đầu heap là "nhỏ nhất trong nhóm ứng viên top-K" - ngưỡng để vào top.
1. Duyệt từng số {{x}} trong mảng.
2. Thêm {{x}} vào heap: {{offer(x)}}.
3. Nếu {{heap.size() > k}}, bỏ phần tử nhỏ nhất: {{poll()}}. Như vậy heap luôn giữ tối đa K phần tử lớn nhất tính đến hiện tại.
4. Sau khi duyệt hết, heap chứa đúng K phần tử lớn nhất. Lấy ra và sắp xếp theo yêu cầu.

~~~flow
title: Top-K bằng min-heap kích thước K
dir: TB
doc[Đọc phần tử x tiếp theo] -> offer[offer(x) vào heap]
offer -> vuot{Heap vượt K phần tử?}
vuot -> poll[poll bỏ phần tử nhỏ nhất]: có
poll -> con{Còn phần tử chưa đọc?}
vuot -> con: không
con -> doc: có, đọc tiếp
con -> done((Heap giữ K phần tử lớn nhất)): không
~~~
Đầu heap là ngưỡng nhỏ nhất trong nhóm ứng viên, nên phần tử mới phải lớn hơn ngưỡng mới ở lại được.

~~~java
PriorityQueue<Integer> minHeap = new PriorityQueue<>(); // min-heap mặc định
for (int x : nums) {
    minHeap.offer(x);
    if (minHeap.size() > k) {
        minHeap.poll(); // loại phần tử nhỏ nhất trong heap
    }
}
// minHeap đang giữ k phần tử lớn nhất
~~~

#### Độ phức tạp
- Mỗi phần tử có thể {{offer}} và {{poll}}: O(log k) mỗi thao tác vì heap có tối đa K+1 phần tử.
- Tổng thời gian: **O(n log k)**. Bộ nhớ phụ: **O(k)** cho heap.
- So sánh: sắp xếp toàn bộ mảng là O(n log n) thời gian và O(log n) đến O(n) bộ nhớ tùy thuật toán. Khi k nhỏ hơn nhiều so với n (ví dụ k=10, n=1.000.000), log k rất nhỏ nên O(n log k) nhanh hơn đáng kể.
- Nếu k gần bằng n, lợi thế giảm; đôi khi sắp xếp hoặc thuật toán chọn (Quickselect trung bình O(n)) phù hợp hơn. Trong phỏng vấn, hãy nêu trade-off.

### Ví dụ đời thực
Hệ thống giám sát cần hiển thị "10 endpoint chậm nhất trong 5 phút" từ hàng trăm nghìn request: dùng min-heap kích thước 10 để cập nhật top chậm nhất với chi phí thấp mỗi request. LRU cache dùng cho cache trang sản phẩm: khi người dùng xem sản phẩm mới, entry cũ ít được xem bị đẩy ra, giữ bộ nhớ ổn định.

### Lỗi hay gặp
- Nhầm {{PriorityQueue}} là max-heap: mặc định là min-heap. Muốn max-heap dùng {{new PriorityQueue<>(Comparator.reverseOrder())}}.
- Nghĩ iterator của {{PriorityQueue}} cho thứ tự đã sắp: không đúng, phải {{poll()}} dần.
- Trong LRU, quên đặt {{accessOrder=true}}: map sẽ theo insertion-order, {{get}} không làm mới recency.
- Không xử lý k <= 0, k > n hoặc mảng rỗng theo yêu cầu đề bài.

### Liên hệ phỏng vấn
Trình bày rõ: "Tôi dùng LinkedHashMap(accessOrder=true) và override removeEldestEntry để khi size vượt capacity thì tự bỏ entry đầu - entry LRU. get/put trung bình O(1). Với top-K lớn nhất, tôi duy trì min-heap kích thước K: thêm phần tử, nếu vượt K thì poll phần tử nhỏ nhất. Kết quả là O(n log k) thay vì O(n log n). Tôi cũng nêu hạn chế: LinkedHashMap không thread-safe, PriorityQueue không đảm bảo thứ tự khi duyệt." Nói được trade-off và độ phức tạp là điểm cộng lớn.

> Senior tip: Trong production, cache LRU thuần dễ bị "cache pollution" khi có truy cập quét một lần (scan) làm đẩy dữ liệu hot ra ngoài; thư viện như Caffeine dùng chính sách TinyLFU/W-TinyLFU để giữ tần suất tốt hơn. Với top-K trên dữ liệu phân tán/stream, cân nhắc thuật toán xấp xỉ hoặc cấu trúc chuyên dụng.`,
  exercises: [
    {
      title: 'Cài LruCache bằng LinkedHashMap và removeEldestEntry',
      prompt: `Hoàn thiện {{LruCache<K,V>}} với sức chứa {{capacity}} (số phần tử tối đa, capacity >= 1).
- {{V get(K key)}}: trả về value nếu có, ngược lại {{null}}. Nếu key tồn tại, thao tác này phải coi như "vừa dùng" (làm mới recency).
- {{void put(K key, V value)}}: thêm hoặc cập nhật key. Nếu sau thao tác số phần tử vượt capacity thì tự loại bỏ entry ít được dùng gần đây nhất.
- {{int size()}}: trả về số phần tử hiện có.
Gợi ý: dùng {{LinkedHashMap}} với {{accessOrder=true}} và override {{removeEldestEntry}}.`,
      starter: `class LruCache<K, V> {
    LruCache(int capacity) {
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
        check("evicts least recently used after get", () -> {
            LruCache<String, Integer> c = new LruCache<>(2);
            c.put("a", 1);
            c.put("b", 2);
            eq(1, c.get("a"));
            c.put("c", 3);
            eq(null, c.get("b"));
            eq(1, c.get("a"));
            eq(3, c.get("c"));
            eq(2, c.size());
        });
        check("put updates value and refreshes recency", () -> {
            LruCache<String, Integer> c = new LruCache<>(2);
            c.put("a", 1);
            c.put("b", 2);
            c.put("a", 10);
            eq(2, c.size());
            c.put("c", 3);
            eq(null, c.get("b"));
            eq(10, c.get("a"));
            eq(3, c.get("c"));
        });
        check("capacity one and missing key", () -> {
            LruCache<Integer, String> c = new LruCache<>(1);
            eq(null, c.get(99));
            c.put(1, "x");
            c.put(2, "y");
            eq(null, c.get(1));
            eq("y", c.get(2));
            eq(1, c.size());
        });
        check("access order moves multiple keys correctly", () -> {
            LruCache<String, String> c = new LruCache<>(3);
            c.put("a", "A");
            c.put("b", "B");
            c.put("c", "C");
            eq("A", c.get("a"));
            eq("B", c.get("b"));
            c.put("d", "D");
            eq(null, c.get("c"));
            eq("A", c.get("a"));
            eq("B", c.get("b"));
            eq("D", c.get("d"));
            eq(3, c.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int capacity;

    LruCache(int capacity) {
        super(16, 0.75f, true); // accessOrder = true
        this.capacity = capacity;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > capacity;
    }

    @Override
    public V get(Object key) {
        return super.get(key);
    }

    @Override
    public V put(K key, V value) {
        return super.put(key, value);
    }

    @Override
    public int size() {
        return super.size();
    }
}`,
      hints: [
        'Kế thừa {{LinkedHashMap<K,V>}} và gọi {{super(16, 0.75f, true)}} trong constructor; tham số thứ ba {{true}} bật access-order.',
        'Override {{removeEldestEntry}} và trả về {{size() > capacity}}. Phương thức này được {{LinkedHashMap}} gọi sau mỗi lần {{put}}.',
        'Với access-order, {{get}} của {{LinkedHashMap}} đã tự đưa entry truy cập về cuối, nên bạn có thể dùng trực tiếp {{super.get(key)}}.'
      ],
      explain: `### Ý tưởng
{{LinkedHashMap}} đã có sẵn hash table (tra cứu O(1) trung bình) và danh sách liên kết đôi (duy trì thứ tự). Khi bật access-order, mỗi lần {{get}}/{{put}} (key tồn tại) di chuyển entry về cuối danh sách. Entry ở đầu là ít được dùng gần đây nhất.

### Vì sao removeEldestEntry đủ cho giới hạn số phần tử
Sau mỗi {{put}}, {{LinkedHashMap}} gọi {{removeEldestEntry(eldest)}} với entry đầu danh sách. Nếu trả {{true}}, entry đó bị xóa. Vì mỗi {{put}} chỉ tăng tối đa 1 phần tử, kiểm tra {{size() > capacity}} là đủ để đảm bảo không vượt sức chứa.

### Lỗi hay gặp
- Quên {{accessOrder=true}}: cache sẽ loại theo thứ tự chèn, không phải LRU.
- Override {{get}} nhưng không gọi {{super.get}}: có thể mất cập nhật recency. Cách an toàn là dùng {{super.get(key)}}.
- Dùng trong đa luồng không đồng bộ: {{get}} làm thay đổi cấu trúc nên race condition có thể hỏng danh sách liên kết.`
    },
    {
      title: 'Top-K phần tử lớn nhất bằng PriorityQueue min-heap',
      prompt: `Viết phương thức {{static List<Integer> largest(int[] nums, int k)}} trả về danh sách gồm {{k}} phần tử lớn nhất trong {{nums}}, sắp xếp **giảm dần** (phần tử lớn nhất đứng đầu).
- Nếu {{k <= 0}} trả về danh sách rỗng.
- Nếu {{k >= nums.length}} trả về tất cả phần tử của mảng sắp xếp giảm dần.
- Nên dùng {{PriorityQueue}} theo chiến lược min-heap kích thước k để đạt O(n log k).`,
      starter: `class TopK {
    static List<Integer> largest(int[] nums, int k) {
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
        check("basic top 3", () -> {
            eq(Arrays.asList(9, 7, 5), TopK.largest(new int[]{3, 1, 5, 7, 9, 2}, 3));
        });
        check("k larger than array and duplicates", () -> {
            eq(Arrays.asList(5, 5, 4, 1), TopK.largest(new int[]{5, 1, 5, 4}, 10));
        });
        check("k zero or negative and single element", () -> {
            eq(Collections.emptyList(), TopK.largest(new int[]{1, 2, 3}, 0));
            eq(Collections.emptyList(), TopK.largest(new int[]{1, 2, 3}, -2));
            eq(Arrays.asList(42), TopK.largest(new int[]{42}, 1));
        });
        check("negative numbers", () -> {
            eq(Arrays.asList(-1, -2, -5), TopK.largest(new int[]{-5, -1, -10, -2, -7}, 3));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class TopK {
    static List<Integer> largest(int[] nums, int k) {
        if (k <= 0) return Collections.emptyList();
        int limit = Math.min(k, nums.length);
        PriorityQueue<Integer> minHeap = new PriorityQueue<>();
        for (int x : nums) {
            minHeap.offer(x);
            if (minHeap.size() > limit) {
                minHeap.poll();
            }
        }
        List<Integer> result = new ArrayList<>(minHeap.size());
        while (!minHeap.isEmpty()) {
            result.add(minHeap.poll());
        }
        Collections.reverse(result);
        return result;
    }
}`,
      hints: [
        'Tạo {{PriorityQueue<Integer>}} mặc định (min-heap). Duyệt mảng, {{offer}} từng phần tử; nếu {{size() > k}} thì {{poll()}} để bỏ phần tử nhỏ nhất đang giữ.',
        'Sau vòng lặp, heap chứa các phần tử lớn nhất nhưng {{poll()}} sẽ trả ra theo thứ tự tăng dần. Thu vào list rồi đảo ngược ({{Collections.reverse}}) để có thứ tự giảm dần.',
        'Xử lý sớm các trường hợp {{k <= 0}} (trả rỗng) và giới hạn số phần tử cần giữ bằng {{Math.min(k, nums.length)}}.'
      ],
      explain: `### Vì sao dùng min-heap để lấy phần tử lớn nhất?
Ta muốn giữ K phần tử lớn nhất đã gặp. Trong nhóm K phần tử đó, phần tử nhỏ nhất là "rào cản": số mới chỉ xứng đáng vào top-K nếu nó lớn hơn rào cản này. Min-heap cho phép lấy rào cản ({{peek}}/{{poll}}) trong O(1)/O(log k). Khi gặp số mới, thêm vào và nếu quá K thì bỏ nhỏ nhất, đảm bảo heap luôn giữ K số lớn nhất.

### Độ phức tạp
- Thời gian: mỗi phần tử thực hiện {{offer}} và có thể {{poll}} trên heap kích thước tối đa K+1, nên O(log k) mỗi phần tử, tổng **O(n log k)**. Bộ nhớ phụ: **O(k)** cho heap và danh sách kết quả.

### Lỗi hay gặp
- Dùng max-heap rồi lấy K phần tử đầu mà không giới hạn kích thước heap: vẫn đúng nhưng giữ cả n phần tử, tốn O(n) bộ nhớ.
- Quên đảo thứ tự kết quả: {{poll()}} từ min-heap trả phần tử từ nhỏ đến lớn trong nhóm top-K.
- Không xử lý {{k <= 0}} hoặc mảng rỗng dẫn đến kết quả sai hoặc lỗi.`
    }
  ],
  check: [
    {
      q: 'Trong {{LinkedHashMap}} tạo với {{new LinkedHashMap<>(16, 0.75f, true)}}, {{removeEldestEntry}} được gọi khi nào và entry "eldest" là entry nào?',
      options: [
        'Được gọi sau mỗi {{get}}, eldest là entry mới truy cập nhất',
        'Được gọi sau mỗi {{put}} (chèn/cập nhật), eldest là entry ở đầu danh sách - ít được dùng gần đây nhất khi access-order bật',
        'Được gọi tự động theo chu kỳ thời gian, eldest là entry cũ nhất theo thời gian tạo',
        'Chỉ được gọi khi gọi {{remove()}} thủ công, eldest là key nhỏ nhất'
      ],
      answer: 1,
      explain: 'B đúng: {{LinkedHashMap}} gọi {{removeEldestEntry}} sau mỗi thao tác {{put}} để cho phép tự loại entry đầu. Với access-order=true, đầu danh sách là entry ít được dùng gần đây nhất (LRU). A sai vì không gọi sau mỗi get. C sai vì không có cơ chế thời gian/TTL. D sai vì không phụ thuộc {{remove()}} thủ công hay giá trị key.'
    },
    {
      q: '{{PriorityQueue<Integer>}} mặc định trong Java có tính chất gì?',
      options: [
        'Là max-heap, {{poll()}} trả phần tử lớn nhất',
        'Là min-heap, {{peek()}}/{{poll()}} làm việc với phần tử nhỏ nhất theo thứ tự tự nhiên',
        'Luôn duyệt phần tử theo thứ tự tăng dần khi dùng for-each',
        'Mọi thao tác {{offer}}, {{poll}}, {{peek}} đều O(1)'
      ],
      answer: 1,
      explain: 'B đúng: {{PriorityQueue}} mặc định dùng natural ordering và là min-heap, nên đầu hàng đợi là phần tử nhỏ nhất. A sai vì mặc định không phải max-heap. C sai vì iterator không đảm bảo thứ tự sắp xếp. D sai vì {{offer}} và {{poll}} là O(log n), chỉ {{peek}} là O(1).'
    },
    {
      q: 'Tìm K phần tử lớn nhất trong mảng N phần tử bằng min-heap kích thước K có độ phức tạp thời gian và bộ nhớ phụ là gì (giả sử K <= N)?',
      options: [
        'Thời gian O(n log n), bộ nhớ O(n)',
        'Thời gian O(n log k), bộ nhớ O(k)',
        'Thời gian O(n), bộ nhớ O(1)',
        'Thời gian O(k log n), bộ nhớ O(n)'
      ],
      answer: 1,
      explain: 'B đúng: mỗi trong N phần tử được thêm/bỏ khỏi heap kích thước tối đa K với chi phí O(log k), tổng O(n log k); heap giữ tối đa K phần tử nên bộ nhớ phụ O(k). A giống sắp xếp toàn bộ. C và D không phản ánh đúng chi phí thao tác heap.'
    }
  ],
  related: ['collections-001', 'collections-005', 'collections-007'],
  tags: ['LinkedHashMap', 'LRU', 'removeEldestEntry', 'PriorityQueue', 'heap', 'top-k', 'complexity']
},
  {
    id: 'lesson-collections-011',
    track: 'collections',
    order: 11,
    title: 'TreeMap và NavigableMap: tra cứu theo thứ tự và tìm khung giờ trống',
    level: 'senior',
    minutes: 25,
    goals: [
      'Hiểu TreeMap lưu trữ theo thứ tự key và các thao tác NavigableMap (floorEntry, ceilingEntry, subMap)',
      'Dùng floorEntry để tra biểu phí theo bậc và tìm khung giờ trống',
      'Phân biệt HashMap (O(1) trung bình) với TreeMap (O(log n) nhưng có thứ tự) và chọn đúng khi phỏng vấn'
    ],
    body: `**Tóm tắt:** TreeMap lưu các entry theo thứ tự key tăng dần trong cây đỏ-đen, nên ngoài tra cứu theo key còn tra cứu theo lân cận: floorEntry (lớn nhất <= key), ceilingEntry (nhỏ nhất >= key), subMap (khoảng). Dùng khi cần dữ liệu có thứ tự hoặc tìm phần tử gần nhất, ví dụ biểu phí theo bậc và lịch trống.

### Thuật ngữ cơ bản
- **TreeMap**: Map trong Java dùng cây đỏ-đen, key phải Comparable hoặc có Comparator. Mọi thao tác cơ bản (put/get/remove) là O(log n).
- **NavigableMap**: interface mở rộng SortedMap, thêm các phương thức dò theo thứ tự: lower/floor/ceiling/higher Entry, descendingMap, subMap.
- **Entry**: một cặp key-value trong Map.
- **Red-black tree (cây đỏ-đen)**: cây nhị phân tìm kiếm tự cân bằng; đảm bảo chiều cao O(log n) nên thao tác luôn logarit.

### Phần 1: floorEntry tra biểu phí theo bậc
Biểu phí theo số lượng: 0-100: 5.0, 101-500: 4.0, 501-1000: 3.0, >1000: 2.5. Với TreeMap<Integer, Double> tier, key là ngưỡng dưới inclusive. floorEntry(qty) trả entry có key lớn nhất <= qty.

~~~flow
title: floorEntry(qty) chọn bậc có key lớn nhất ≤ qty
dir: TB
q[floorEntry(qty)] -> t[Cây đỏ-đen]
t -> n{Có khóa ≤ qty?}
n -> v[Entry có khóa lớn nhất ≤ qty]: có
n -> z[null]: không
v -> r[Giá trị của bậc]
~~~
floorEntry(qty) trả entry có key lớn nhất ≤ qty, hoặc null nếu qty nhỏ hơn mọi key.

~~~java
TreeMap<Integer, Double> tier = new TreeMap<>();
tier.put(0, 5.0); tier.put(101, 4.0); tier.put(501, 3.0); tier.put(1001, 2.5);
Map.Entry<Integer, Double> e = tier.floorEntry(qty);
double price = (e == null) ? 2.5 : e.getValue();
~~~

### Phần 2: tìm khung giờ trống
Lịch bận lưu TreeMap<Instant, Instant> (bắt đầu -> kết thúc) sorted by start. Muốn đặt cuộc họp duration D bắt đầu sau now. Duyệt các khoảng trống giữa các sự kiện.

~~~flow
title: Tìm khe trống: nhảy qua cuộc bận rồi quét tailMap
dir: TB
s[Bắt đầu xét từ now] -> f[floorEntry(now)]
f -> cur{now nằm trong cuộc bận?}
cur -> jump[Con trỏ nhảy tới kết thúc cuộc bận]: có
cur -> scan[Duyệt tailMap từ con trỏ]: không
jump -> scan: rồi quét tiếp
scan -> gap{Khe trống đủ dài?}
gap -> found((Chọn khe trống này)): có
gap -> nxt[Con trỏ qua cuộc bận kế]: không
nxt -> scan: quét khe tiếp
~~~
Nếu now đang nằm trong một cuộc bận thì con trỏ nhảy qua cuộc đó; sau đó quét các khe trống theo thứ tự cho tới khi gặp khe đủ dài để đặt họp.

~~~java
TreeMap<Instant, Instant> busy = new TreeMap<>();
Instant now = Instant.now();
Map.Entry<Instant, Instant> prev = busy.floorEntry(now);
Instant cursor = (prev != null && prev.getValue().isAfter(now)) ? prev.getValue() : now;
// tailMap(cursor, true): inclusive - bao gồm cuộc họp bắt đầu ngay lúc cursor
for (Map.Entry<Instant, Instant> e : busy.tailMap(cursor, true).entrySet()) {
    if (Duration.between(cursor, e.getKey()).toMinutes() >= D) break; // tìm thấy khe trống
    cursor = e.getValue().isAfter(cursor) ? e.getValue() : cursor;
}
// nếu vòng lặp kết thúc không break -> khe trống ở cuối ngày (cursor đến hết ngày)
~~~

### So sánh HashMap vs TreeMap
| Tiêu chí | HashMap | TreeMap |
|---|---|---|
| Tra cứu key chính xác | O(1) trung bình | O(log n) |
| Thứ tự key | không | có |
| floor/ceiling/subMap | không | có |
| Key null | cho phép (1 null) | không (trừ khi Comparator cho phép) |
| Bộ nhớ | ít hơn | nhiều (node + màu) |

### Ví dụ đời thực
Hệ thống tính phí vận chuyển theo trọng lượng dùng TreeMap với key là ngưỡng dưới inclusive (0, 501, 1001...). Khi khách đặt hàng 7.3kg, floorEntry(7) trả key 0 -> mức phí đầu tiên. Khi thêm bậc mới chỉ put thêm, không sửa code. Lịch phòng họp: tìm slot 60 phút trống trong ngày dùng TreeMap các cuộc họp theo start time.

### Lỗi hay gặp
- Dùng TreeMap khi chỉ cần lookup chính xác -> chậm hơn HashMap không cần thiết.
- Key không Comparable và không truyền Comparator -> ClassCastException.
- floorEntry trả null khi key nhỏ hơn mọi key -> NPE nếu không check.
- subMap mặc định half-open [from, to) -> off-by-one nếu muốn inclusive cả hai đầu (dùng subMap(from, true, to, true)).
- Mutate key sau khi put (key mutable) -> entry mất vì vị trí cây không còn khớp.

### Trả lời mẫu khi phỏng vấn
"TreeMap là Map dựa trên cây đỏ-đen, giữ key theo thứ tự tự nhiên hoặc Comparator. Ngoài get/put O(log n), nó cung cấp NavigableMap với floorEntry, ceilingEntry, lowerEntry, higherEntry và subMap, rất hữu dụng cho bài toán tìm phần tử gần nhất như biểu phí theo bậc, lịch trống, hoặc giá trị gần nhất trong time-series. So với HashMap O(1) trung bình nhưng không có thứ tự, tôi chọn TreeMap khi cần dò lân cận hoặc duyệt có thứ tự; nếu chỉ lookup chính xác và không cần thứ tự, HashMap nhanh hơn và tiết kiệm bộ nhớ. Cần chú ý key phải Comparable và floorEntry có thể null."

> Senior tip: Trong production, nếu cần cả lookup O(1) và dò thứ tự, cân nhắc giữ hai cấu trúc (HashMap + TreeMap) hoặc dùng ConcurrentSkipListMap cho đa luồng; TreeMap không thread-safe, với truy cập đồng thời dùng Collections.synchronizedSortedMap hoặc ConcurrentSkipListMap.
`,
    exercises: [
      {
        title: 'Tra biểu phí theo bậc bằng floorEntry',
        prompt: 'Viết phương thức priceFor trả về đơn giá theo số lượng dùng TreeMap và floorEntry. Quy tắc: 0-100: 5.0, 101-500: 4.0, 501-1000: 3.0, >1000: 2.5. qty âm trả -1.',
        starter: 'import java.util.*;\n\nclass Solution {\n    public double priceFor(int qty) {\n        TreeMap<Integer, Double> tier = new TreeMap<>();\n        tier.put(0, 5.0);\n        tier.put(101, 4.0);\n        tier.put(501, 3.0);\n        tier.put(1001, 2.5);\n        // TODO: dùng floorEntry; qty < 0 -> -1\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        int pass = 0, total = 0;\n        total++; if (Math.abs(s.priceFor(0) - 5.0) < 1e-9) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: " + s.priceFor(0));\n        total++; if (Math.abs(s.priceFor(100) - 5.0) < 1e-9) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: " + s.priceFor(100));\n        total++; if (Math.abs(s.priceFor(101) - 4.0) < 1e-9) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3: " + s.priceFor(101));\n        total++; if (Math.abs(s.priceFor(500) - 4.0) < 1e-9) { pass++; System.out.println("PASS t4"); } else System.out.println("FAIL t4: " + s.priceFor(500));\n        total++; if (Math.abs(s.priceFor(501) - 3.0) < 1e-9) { pass++; System.out.println("PASS t5"); } else System.out.println("FAIL t5: " + s.priceFor(501));\n        total++; if (Math.abs(s.priceFor(1000) - 3.0) < 1e-9) { pass++; System.out.println("PASS t6"); } else System.out.println("FAIL t6: " + s.priceFor(1000));\n        total++; if (Math.abs(s.priceFor(1001) - 2.5) < 1e-9) { pass++; System.out.println("PASS t7"); } else System.out.println("FAIL t7: " + s.priceFor(1001));\n        total++; if (Math.abs(s.priceFor(9999) - 2.5) < 1e-9) { pass++; System.out.println("PASS t8"); } else System.out.println("FAIL t8: " + s.priceFor(9999));\n        total++; if (Math.abs(s.priceFor(-5) - (-1.0)) < 1e-9) { pass++; System.out.println("PASS t9"); } else System.out.println("FAIL t9: " + s.priceFor(-5));\n        System.out.println("RESULT " + pass + "/" + total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public double priceFor(int qty) {\n        if (qty < 0) return -1.0;\n        TreeMap<Integer, Double> tier = new TreeMap<>();\n        tier.put(0, 5.0);\n        tier.put(101, 4.0);\n        tier.put(501, 3.0);\n        tier.put(1001, 2.5);\n        Map.Entry<Integer, Double> e = tier.floorEntry(qty);\n        return (e == null) ? 2.5 : e.getValue();\n    }\n}',
        hints: ['floorEntry(key) trả entry có key lớn nhất <= key', 'qty < 0 thì trả -1 trước khi tra map'],
        explain: 'Dùng TreeMap floorEntry để tìm bậc phù hợp. Starter throw TODO nên không pass; reference pass 100%.'
      }
    ],
    check: [
      {
        q: 'TreeMap trong Java dựa trên cấu trúc dữ liệu nào?',
        options: ['Hash table + linked list/tree', 'Cây đỏ-đen (red-black tree)', 'Skip list', 'Mảng sắp xếp'],
        answer: 1,
        explain: 'TreeMap dùng cây đỏ-đen tự cân bằng, đảm bảo O(log n) cho put/get/remove và giữ key theo thứ tự.'
      },
      {
        q: 'floorEntry(50) trên TreeMap có key [0, 100, 500] trả về gì?',
        options: ['Entry key=100', 'Entry key=0', 'null', 'Entry key=500'],
        answer: 1,
        explain: 'floorEntry trả entry có key lớn nhất <= 50, tức key=0. Nếu không có key <= 50 thì trả null.'
      }
    ],
    related: ['collections-001', 'collections-005'],
    tags: ['TreeMap', 'NavigableMap', 'floorEntry', 'red-black tree', 'ordered map']
  },
  {
    id: 'lesson-collections-012',
    track: 'collections',
    order: 12,
    title: 'Iterator fail-fast và ConcurrentModificationException',
    level: 'mid',
    minutes: 20,
    goals: [
      'Hiểu cơ chế modCount và fail-fast của Iterator trong HashMap/ArrayList',
      'Biết cách xóa phần tử đúng: removeIf, iterator.remove',
      'Phân biệt fail-fast (ném CME) với fail-safe (copy-on-write) và chọn đúng cấu trúc cho đa luồng'
    ],
    body: `**Tóm tắt:** Iterator của ArrayList/HashMap là fail-fast: nếu collection bị sửa cấu trúc (thêm/xóa) trong lúc đang duyệt mà không qua chính iterator đó, modCount thay đổi và iterator ném ConcurrentModificationException (CME) ở lần next() tiếp theo. Cách xóa đúng là iterator.remove() hoặc removeIf(...).

### Thuật ngữ cơ bản
- **Iterator**: đối tượng cho phép duyệt từng phần tử của collection (hasNext/next).
- **modCount (modification count)**: bộ đếm số lần cấu trúc collection thay đổi (add/remove/clear...). Trong ArrayList là {{protected transient}}, trong HashMap là {{transient}} (package-private).
- **Fail-fast**: phát hiện lỗi ngay khi có thể, ném exception thay vì cho kết quả sai im lặng.
- **Fail-safe (snapshot)**: iterator làm việc trên bản sao, không ném CME nhưng thấy dữ liệu cũ (CopyOnWriteArrayList, CopyOnWriteArraySet).
- **Weakly consistent**: iterator có thể thấy một phần thay đổi xảy ra sau khi tạo, không ném CME (ConcurrentHashMap, ConcurrentSkipListMap).
- **CME (ConcurrentModificationException)**: exception ném khi phát hiện sửa đổi cấu trúc không qua iterator đang duyệt.

### Cơ chế modCount
Khi tạo iterator, nó lưu expectedModCount = collection.modCount. Mỗi lần next(), iterator kiểm tra modCount == expectedModCount; nếu khác, ném CME. Khi gọi iterator.remove(), nó tự cập nhật cả modCount và expectedModCount nên không ném. Khi gọi collection.remove(...) trực tiếp trong vòng for-each, modCount tăng nhưng expectedModCount không -> CME ở next() tiếp theo.

~~~flow
title: Sửa đúng giữ hai số bằng nhau, sửa sai làm lệch
dir: TB
mk[Tạo iterator] -> cp[expectedModCount = modCount] -> nxt[next() kiểm tra]
direct[Sửa trực tiếp bằng list.remove] -> skew[modCount tăng, expected đứng yên]
skew -> nxt: lần next() sau
viait[it.remove()] -> sync[Cả hai số cùng tăng]
sync -> nxt: không lệch
nxt -> eq{Hai số còn bằng nhau?}
eq -> cont[Trả phần tử kế tiếp]: có
eq -> cme((Ném CME)): không
~~~
iterator.remove() cập nhật cả hai số nên không lệch; còn sửa trực tiếp (list.remove) chỉ tăng modCount nên lần next() sau sẽ ném CME.

~~~java
List<String> list = new ArrayList<>(Arrays.asList("a","b","c"));
for (String s : list) {
    if (s.equals("b")) list.remove(s);
}
// -> ConcurrentModificationException
~~~

### Cách xóa đúng
1. iterator.remove():
~~~java
Iterator<String> it = list.iterator();
while (it.hasNext()) {
    if (it.next().equals("b")) it.remove();
}
~~~
2. removeIf (Java 8+, ngắn gọn):
~~~java
list.removeIf(s -> s.equals("b"));
~~~
removeIf tự quản lý iterator và modCount, an toàn.
3. Thu thập index cần xóa rồi xóa từ cuối lên đầu (với ArrayList) để index không lệch.
4. Stream filter tạo list mới: list = list.stream().filter(...).collect(Collectors.toList()).

### Fail-fast vs Fail-safe vs Weakly consistent

~~~flow
title: Ba kiểu iterator khi collection bị sửa
dir: TB
ff[ArrayList, HashMap] -> ffi[Iterator fail-fast]: sửa không qua iterator
ffi -> cme((Ném ConcurrentModificationException))
cow[(CopyOnWriteArrayList)] -> snap[Iterator duyệt bản snapshot]: không ném CME
chm[(ConcurrentHashMap)] -> weak[Iterator weakly consistent]: không ném CME
~~~
ArrayList/HashMap ném CME khi sửa không qua iterator; các collection concurrent thì iterator không ném CME (snapshot hoặc weakly consistent).

- ArrayList/HashMap/TreeSet: **fail-fast** iterator, ném CME khi phát hiện sửa đổi cấu trúc.
- CopyOnWriteArrayList/CopyOnWriteArraySet: **fail-safe (snapshot)** iterator, làm việc trên bản sao tại thời điểm tạo, không ném CME, phù hợp đọc nhiều ghi ít.
- ConcurrentHashMap/ConcurrentSkipListMap: **weakly consistent** iterator, có thể thấy một số thay đổi xảy ra sau khi tạo, không ném CME, phù hợp đa luồng hiệu năng cao.

### Ví dụ đời thực
Service lọc request theo blacklist IP: mỗi request đến, duyệt danh sách IP bị chặn để log. Nếu **cùng luồng đó** (ví dụ code log viết sai) xóa IP khỏi danh sách trong lúc đang duyệt, fail-fast ném CME -> request lỗi 500. Giải pháp: dùng CopyOnWriteArrayList cho blacklist (đọc nhiều, ghi ít), hoặc snapshot copy trước khi duyệt ({{new ArrayList<>(list)}}), hoặc dùng {{removeIf}} trong cùng một thao tác.

### Lỗi hay gặp
- Xóa trong for-each enhanced -> CME.
- Nghĩ removeIf ném CME -> không, removeIf tự xử lý.
- Dùng fail-safe/weakly consistent collection cho mọi trường hợp -> tốn bộ nhớ (copy) hoặc không thấy cập nhật realtime.
- ConcurrentModificationException không chỉ do đa luồng: một thread tự sửa trong lúc duyệt cũng ném.
- modCount trong ArrayList là {{protected transient}}, trong HashMap là {{transient}} (package-private); không nên tự đọc trong code production.

### Trả lời mẫu khi phỏng vấn
"Iterator của ArrayList và HashMap là fail-fast: nó lưu expectedModCount khi tạo và kiểm tra ở mỗi next(); nếu collection bị sửa cấu trúc không qua iterator, modCount lệch và ném ConcurrentModificationException. Đây là cơ chế phát hiện lỗi sớm, không phải thread-safe thực sự. Để xóa phần tử khi duyệt, dùng iterator.remove() hoặc removeIf (Java 8). Với đa luồng đọc nhiều ghi ít, dùng CopyOnWriteArrayList (fail-safe, snapshot) hoặc ConcurrentHashMap (weakly consistent). Cần phân biệt: CME có thể xảy ra ngay cả trong một thread nếu sửa trong for-each; fail-safe dùng bản sao, weakly consistent có thể thấy một phần thay đổi mới."

> Senior tip: Trong code review, thấy for-each kèm collection.remove bên trong là red flag; thay bằng removeIf hoặc collect vào list mới. Với collection lớn, removeIf hiệu quả hơn vì xóa tại chỗ và tránh cấp phát list mới.
`,
    exercises: [
      {
        title: 'Xóa phần tử đúng cách bằng removeIf',
        prompt: 'Viết phương thức removeNegative xóa mọi số âm khỏi list bằng removeIf và trả về số lượng đã xóa.',
        starter: 'import java.util.*;\n\nclass Solution {\n    public int removeNegative(List<Integer> nums) {\n        // TODO: dùng removeIf, trả số phần tử đã xóa\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        int pass = 0, total = 0;\n        List<Integer> a = new ArrayList<>(Arrays.asList(1, -2, 3, -4, 5));\n        total++; int r = s.removeNegative(a); if (r == 2 && a.equals(Arrays.asList(1,3,5))) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: r=" + r + " " + a);\n        List<Integer> b = new ArrayList<>(Arrays.asList(-1,-2,-3));\n        total++; r = s.removeNegative(b); if (r == 3 && b.isEmpty()) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: r=" + r + " " + b);\n        List<Integer> c = new ArrayList<>(Arrays.asList(1,2,3));\n        total++; r = s.removeNegative(c); if (r == 0 && c.equals(Arrays.asList(1,2,3))) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3: r=" + r + " " + c);\n        List<Integer> d = new ArrayList<>();\n        total++; r = s.removeNegative(d); if (r == 0 && d.isEmpty()) { pass++; System.out.println("PASS t4"); } else System.out.println("FAIL t4: r=" + r);\n        System.out.println("RESULT " + pass + "/" + total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public int removeNegative(List<Integer> nums) {\n        int before = nums.size();\n        nums.removeIf(n -> n < 0);\n        return before - nums.size();\n    }\n}',
        hints: ['removeIf nhận Predicate; đếm số xóa = size trước - size sau'],
        explain: 'removeIf xóa tại chỗ và tự quản lý modCount, an toàn. Starter throw TODO nên không pass.'
      }
    ],
    check: [
      {
        q: 'Khi nào ném ConcurrentModificationException?',
        options: ['Khi duyệt collection và sửa cấu trúc không qua iterator', 'Khi hai thread cùng đọc', 'Khi iterator hết phần tử', 'Khi collection rỗng'],
        answer: 0,
        explain: 'CME ném khi modCount thay đổi không qua chính iterator đang duyệt (kể cả một thread).'
      },
      {
        q: 'Cấu trúc nào có iterator fail-safe (không ném CME)?',
        options: ['ArrayList', 'HashMap', 'CopyOnWriteArrayList', 'TreeSet'],
        answer: 2,
        explain: 'CopyOnWriteArrayList iterator làm việc trên snapshot, không ném CME; phù hợp đọc nhiều ghi ít.'
      }
    ],
    related: ['collections-001', 'collections-003'],
    tags: ['Iterator', 'ConcurrentModificationException', 'modCount', 'removeIf', 'fail-fast', 'fail-safe']
  },
  {
    id: 'lesson-collections-013',
    track: 'collections',
    order: 13,
    title: 'TreeMap nâng cao: range query, Comparator tuỳ biến và ConcurrentSkipListMap',
    level: 'senior',
    minutes: 25,
    goals: [
      'Dùng subMap/headMap/tailMap để truy vấn khoảng và đếm phần tử trong range',
      'Tạo TreeMap với Comparator tuỳ biến (ví dụ key là object) và hiểu descendingMap/reverseOrder',
      'Chọn giữa TreeMap và ConcurrentSkipListMap cho bài toán đa luồng cần thứ tự'
    ],
    body: `**Tóm tắt:** Ngoài floorEntry, TreeMap còn có subMap/headMap/tailMap trả về view theo khoảng key, và descendingMap để duyệt ngược. Với đa luồng cần thứ tự, dùng ConcurrentSkipListMap (lock-free skip list) thay vì TreeMap (không thread-safe).

### Thuật ngữ cơ bản
- **subMap(from, to)**: view các entry có key trong [from, to) (half-open mặc định).
- **headMap(to)**: các entry có key < to.
- **tailMap(from)**: các entry có key >= from.
- **descendingMap()**: view thứ tự ngược lại.
- **Comparator**: đối tượng so sánh key; nếu key không Comparable thì bắt buộc truyền Comparator vào constructor TreeMap.
- **ConcurrentSkipListMap**: Map có thứ tự, thread-safe, dựa trên skip list; O(log n) cho get/put/remove.

### Range query với subMap
Đếm số đơn hàng có giá trong [100, 500) dùng subMap(from, true, to, false).size() hoặc duyệt.

~~~flow
title: subMap(from, true, to, false) lấy khoảng giá
dir: TB
m[Map giá và số đơn] -> r[subMap view: giá từ 100 đến dưới 500]
r -> t[Duyệt values() để cộng count]
~~~
subMap(from, true, to, false) chọn phạm vi [100, 500) rồi duyệt values() để cộng count.

~~~java
TreeMap<Integer, Integer> priceCount = new TreeMap<>();
// priceCount: price -> count
SortedMap<Integer, Integer> range = priceCount.subMap(100, true, 500, false);
int total = 0;
for (int c : range.values()) total += c;
~~~

### Comparator tuỳ biến
Key là object (ví dụ Product với name + price) không Comparable. Truyền Comparator:

~~~java
TreeMap<Product, Integer> byPrice = new TreeMap<>(Comparator.comparingInt(Product::price));
~~~

### descendingMap và reverseOrder
TreeMap<Integer,String> m = new TreeMap<>();
m.put(1,"a"); m.put(3,"c");
NavigableMap<Integer,String> desc = m.descendingMap(); // 3->c, 1->a
// desc là view, sửa desc thì sửa m.

### ConcurrentSkipListMap
Khi nhiều thread đọc/ghi Map có thứ tự, TreeMap cần synchronized SortedMap (khóa toàn collection) chậm. ConcurrentSkipListMap dùng skip list lock-free, iterator weakly consistent (không ném CME), phù hợp cache theo thời gian với nhiều reader.

~~~flow
title: Chọn Map: cần thứ tự và một luồng hay nhiều luồng
dir: TB
q{Cần giữ thứ tự khóa?} -> hm[HashMap; đa luồng: ConcurrentHashMap]: không
q -> mt{Nhiều thread cùng ghi?}: có
mt -> cs[ConcurrentSkipListMap]: có
mt -> tm[TreeMap]: không
~~~
Không cần thứ tự thì HashMap (đa luồng thì ConcurrentHashMap); cần thứ tự mà một luồng ghi thì TreeMap, còn nhiều luồng cùng ghi thì ConcurrentSkipListMap.

### Ví dụ đời thực
Báo cáo doanh thu theo khoảng giá: lưu TreeMap<priceBand, count>, dùng subMap để lấy tổng trong [100,500) trong O(log n + k). Cache session theo expiry: ConcurrentSkipListMap<Instant, Session> để evict các session hết hạn bằng headMap(now).clear().

### Lỗi hay gặp
- subMap mặc định [from, to) -> off-by-one; dùng subMap(from, true, to, true) nếu muốn inclusive cả hai.
- Sửa view subMap/descendingMap thì sửa map gốc (và ngược lại) -> bất ngờ.
- Key mutable sau khi put -> entry mất vì vị trí cây không khớp.
- Dùng TreeMap trong đa luồng không đồng bộ -> race, NPE, cây hỏng.
- ConcurrentSkipListMap không cho null key.

### Trả lời mẫu khi phỏng vấn
"TreeMap ngoài floor/ceiling còn có subMap/headMap/tailMap cho range query O(log n + k) và descendingMap cho duyệt ngược. Khi key không Comparable, truyền Comparator. Với đa luồng cần thứ tự, tôi chọn ConcurrentSkipListMap: lock-free, iterator weakly consistent, phù hợp cache theo thời gian; TreeMap thì phải bọc synchronized và iterator fail-fast."

> Senior tip: Nếu chỉ cần range count thường xuyên, cân nhắc Fenwick tree / segment tree cho O(log n) count; TreeMap.subMap().size() là O(k) để duyệt, không O(1).
`,
    exercises: [
      {
        title: 'Đếm số entry trong khoảng giá dùng subMap',
        prompt: 'Viết phương thức countInRange nhận TreeMap<Integer,Integer> (price -> count) và hai đầu from,to (inclusive cả hai) trả về tổng count các price trong [from,to].',
        starter: 'import java.util.*;\n\nclass Solution {\n    public int countInRange(TreeMap<Integer,Integer> m, int from, int to) {\n        // TODO: dùng subMap(from, true, to, true)\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        TreeMap<Integer,Integer> m = new TreeMap<>();\n        m.put(50,2); m.put(100,3); m.put(250,1); m.put(500,4); m.put(600,2);\n        int pass=0,total=0;\n        total++; if (s.countInRange(m,100,500)==8) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: "+s.countInRange(m,100,500));\n        total++; if (s.countInRange(m,0,49)==0) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: "+s.countInRange(m,0,49));\n        total++; if (s.countInRange(m,600,600)==2) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3: "+s.countInRange(m,600,600));\n        total++; if (s.countInRange(m,700,900)==0) { pass++; System.out.println("PASS t4"); } else System.out.println("FAIL t4: "+s.countInRange(m,700,900));\n        System.out.println("RESULT "+pass+"/"+total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public int countInRange(TreeMap<Integer,Integer> m, int from, int to) {\n        SortedMap<Integer,Integer> r = m.subMap(from, true, to, true);\n        int total = 0;\n        for (int c : r.values()) total += c;\n        return total;\n    }\n}',
        hints: ['subMap(from, true, to, true) inclusive cả hai đầu', 'duyệt values() để cộng'],
        explain: 'Dùng subMap inclusive cả hai đầu rồi cộng values. Starter throw TODO nên không pass; reference pass 100%.'
      }
    ],
    check: [
      {
        q: 'subMap(from, to) mặc định inclusive đầu nào?',
        options: ['[from, to] cả hai', '[from, to) from inclusive, to exclusive', '(from, to] from exclusive, to inclusive', '(from, to) cả hai exclusive'],
        answer: 1,
        explain: 'subMap(from,to) mặc định half-open [from,to). Dùng subMap(from,true,to,true) để inclusive cả hai.'
      },
      {
        q: 'Cấu trúc nào thread-safe, có thứ tự, iterator weakly consistent?',
        options: ['TreeMap', 'HashMap', 'ConcurrentSkipListMap', 'LinkedHashMap'],
        answer: 2,
        explain: 'ConcurrentSkipListMap là Map có thứ tự, thread-safe, dựa trên skip list, iterator weakly consistent.'
      }
    ],
    related: ['collections-005', 'collections-007'],
    tags: ['TreeMap', 'subMap', 'Comparator', 'ConcurrentSkipListMap', 'range query']
  },
  {
    id: 'lesson-collections-014',
    track: 'collections',
    order: 14,
    title: 'Fail-fast sâu hơn: modCount, CME đa luồng và iterator an toàn',
    level: 'senior',
    minutes: 20,
    goals: [
      'Hiểu modCount và expectedModCount hoạt động thế nào trong ArrayList/HashMap',
      'Nhận biết CME không chỉ do đa luồng mà còn do sửa trong lúc duyệt',
      'Chọn iterator an toàn: snapshot copy, removeIf, ConcurrentHashMap/weakly consistent'
    ],
    body: `**Tóm tắt:** Fail-fast iterator lưu expectedModCount khi tạo; mỗi next() so sánh với modCount. Nếu khác (do add/remove/clear) thì ném CME. CME xảy ra cả trong một thread nếu sửa collection trong lúc duyệt. Cách an toàn: snapshot copy, removeIf, hoặc collection weakly consistent.

### Thuật ngữ cơ bản
- **modCount**: bộ đếm sửa đổi cấu trúc trong AbstractList/HashMap.
- **expectedModCount**: giá trị modCount mà iterator kỳ vọng; lưu lúc tạo iterator.
- **checkForComodification()**: phương thức iterator kiểm tra modCount == expectedModCount.
- **Snapshot**: bản sao collection tại một thời điểm, duyệt trên snapshot không bị CME.
- **Weakly consistent iterator**: có thể thấy một phần thay đổi sau khi tạo, không ném CME (ConcurrentHashMap).

### Cơ chế chi tiết
Khi gọi list.iterator(), iterator.expectedModCount = list.modCount. Mỗi next() gọi checkForComodification(): nếu modCount != expectedModCount throw new ConcurrentModificationException. Khi gọi it.remove(), iterator tự giảm modCount? Thực ra it.remove() gọi list.remove và đồng bộ expectedModCount = modCount. Khi gọi list.add/remove trực tiếp, modCount tăng nhưng expectedModCount không -> CME ở next() sau.

### CME trong đa luồng
Hai thread cùng sửa ArrayList: thread A đang duyệt, thread B add -> modCount thay đổi -> thread A next() ném CME. Nhưng CME là best-effort, không đảm bảo luôn ném; có thể thấy dữ liệu sai im lặng. Vì vậy không dùng CME để đồng bộ; dùng collection thread-safe.

~~~seq
title: Hai luồng cùng sửa một ArrayList
actors: Thread A | ArrayList | Thread B
Thread A -> ArrayList: iterator(), expected = modCount
Thread A -> ArrayList: next() trả phần tử thứ nhất
Thread B -> ArrayList: add() làm modCount tăng
Thread A -> ArrayList: next() kiểm tra hai số
ArrayList --> Thread A: ném CME hoặc cho dữ liệu sai
~~~
CME là tín hiệu may rủi (best-effort): có lúc ném lỗi, có lúc thread A đọc thấy dữ liệu sai mà không báo gì, nên không dùng CME để đồng bộ.

### Pattern an toàn

~~~flow
title: Bốn cách an toàn khi sửa lúc duyệt
dir: TB
a[Duyệt bản sao snapshot] -> ok((Không ném CME))
b[removeIf] -> ok
c[Duyệt chỉ số từ cuối rồi remove] -> ok
d[Collection weakly consistent] -> ok
~~~
Mỗi cách hoặc không sửa cấu trúc collection đang được iterator duyệt, hoặc dùng iterator không kiểm tra modCount, nên không ném CME.

1. Snapshot copy: for (X x : new ArrayList<>(list)) { ... } duyệt trên bản sao; sửa list gốc không ảnh hưởng.
2. removeIf: list.removeIf(pred) tự quản lý iterator.
3. Thu thập rồi xóa từ cuối lên đầu: indices sort desc, remove.
4. Dùng collection weakly consistent cho đa luồng: ConcurrentHashMap, ConcurrentSkipListMap, CopyOnWriteArrayList (đọc nhiều ghi ít).

### Ví dụ đời thực
Job scheduler duyệt danh sách job đang chạy để cancel theo điều kiện; nếu job tự remove chính nó khỏi danh sách trong lúc duyệt, CME. Fix: snapshot copy trước khi duyệt, hoặc dùng CopyOnWriteArrayList (job list nhỏ, cancel ít).

### Lỗi hay gặp
- Nghĩ CME chỉ do đa luồng -> thực ra một thread tự sửa cũng ném.
- Bắt CME và retry -> không xử lý gốc; nên dùng collection phù hợp.
- Dùng CopyOnWriteArrayList cho ghi nhiều -> tốn bộ nhớ copy mỗi write.
- ConcurrentHashMap iterator không phản ánh chính xác size() trong đa luồng (weakly consistent) -> không dùng size() để điều kiện dừng chính xác.

### Trả lời mẫu khi phỏng vấn
"Fail-fast iterator lưu expectedModCount và checkForComodification mỗi next(). CME ném khi modCount thay đổi do add/remove/clear không qua chính iterator. Xảy ra cả trong một thread. Cách an toàn: snapshot copy, removeIf, hoặc collection weakly consistent (ConcurrentHashMap/CopyOnWriteArrayList) cho đa luồng. CME là best-effort, không thay thế đồng bộ."

> Senior tip: Trong production, log CME kèm stack trace để tìm chỗ sửa collection trong lúc duyệt; fix bằng removeIf hoặc snapshot, đừng chỉ catch.
`,
    exercises: [
      {
        title: 'Xóa an toàn trong lúc duyệt',
        prompt: 'Viết phương thức removeNegatives nhận List<Integer> và xóa các số âm, trả về list đã sửa. Dùng removeIf.',
        starter: 'import java.util.*;\n\nclass Solution {\n    public List<Integer> removeNegatives(List<Integer> list) {\n        // TODO: dùng removeIf\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        int pass=0,total=0;\n        List<Integer> a = new ArrayList<>(Arrays.asList(1,-2,3,-4,0));\n        List<Integer> r = s.removeNegatives(a);\n        total++; if (r.equals(Arrays.asList(1,3,0))) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: "+r);\n        total++; if (a.equals(Arrays.asList(1,3,0))) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: "+a);\n        List<Integer> b = new ArrayList<>();\n        total++; if (s.removeNegatives(b).isEmpty()) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3");\n        List<Integer> c = new ArrayList<>(Arrays.asList(-1,-2));\n        total++; if (s.removeNegatives(c).isEmpty()) { pass++; System.out.println("PASS t4"); } else System.out.println("FAIL t4");\n        System.out.println("RESULT "+pass+"/"+total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public List<Integer> removeNegatives(List<Integer> list) {\n        list.removeIf(x -> x < 0);\n        return list;\n    }\n}',
        hints: ['removeIf nhận Predicate', 'xóa tại chỗ và trả về cùng list'],
        explain: 'removeIf tự quản lý iterator và modCount, an toàn. Starter throw TODO nên không pass; reference pass 100%.'
      }
    ],
    check: [
      {
        q: 'CME có thể xảy ra trong trường hợp nào?',
        options: ['Chỉ khi hai thread cùng sửa', 'Khi một thread sửa collection trong lúc đang duyệt nó', 'Khi collection rỗng', 'Khi iterator hết phần tử'],
        answer: 1,
        explain: 'CME xảy ra khi modCount thay đổi không qua chính iterator đang duyệt, kể cả một thread.'
      },
      {
        q: 'Iterator của ConcurrentHashMap là loại nào?',
        options: ['Fail-fast', 'Fail-safe (snapshot)', 'Weakly consistent', 'Blocking'],
        answer: 2,
        explain: 'ConcurrentHashMap iterator là weakly consistent: có thể thấy một phần thay đổi sau khi tạo, không ném CME.'
      }
    ],
    related: ['collections-001', 'collections-003'],
    tags: ['fail-fast', 'modCount', 'CME', 'removeIf', 'ConcurrentHashMap', 'snapshot']
  },
  {
    id: 'lesson-collections-015',
    track: 'collections',
    order: 15,
    title: 'TreeMap và NavigableMap: tra cứu theo bậc và tìm khung giờ trống',
    level: 'senior',
    minutes: 25,
    goals: [
      'Giải thích được TreeMap lưu dữ liệu theo thứ tự khóa (cây đỏ-đen) và vì sao get/put/remove là O(log n) trong trường hợp xấu nhất',
      'Dùng đúng floorEntry, ceilingEntry, lowerEntry, higherEntry và headMap/tailMap/subMap',
      'Viết comparator nhất quán với equals, tránh lỗi mất entry im lặng, và biết TreeMap không thread-safe',
    ],
    body: `**Tóm tắt:** {{TreeMap}} là một {{Map}} (bản đồ, cấu trúc tra cứu khóa → giá trị) giữ các cặp khóa-giá trị đã **sắp xếp theo khóa**, giống danh bạ điện thoại in sách đã xếp theo bảng chữ cái. Ngoài tra cứu chính xác O(log n), nó còn trả lời "phần tử gần nhất" và "khoảng giá trị". {{NavigableMap}} là giao diện mở rộng {{SortedMap}} (Map đã sắp xếp), thêm các phương thức dò theo thứ tự như {{floorEntry}}/{{ceilingEntry}} và các view khoảng {{subMap}}/{{headMap}}/{{tailMap}}. Bài viết đi từ ý tưởng cây đỏ-đen đến hai bài toán thực tế: tra biểu phí theo bậc và tìm khung giờ trống trong lịch, rồi chỉ ra lỗi comparator và vấn đề đa luồng.

### TreeMap và cây đỏ-đen: bản đồ đã sắp xếp

~~~flow
title: floorEntry(qty) chọn bậc có ngưỡng lớn nhất ≤ qty
dir: TB
q[floorEntry(qty)] -> t[Cây đỏ-đen]
t -> n{Có khóa ≤ qty?}
n -> v[Entry có ngưỡng lớn nhất ≤ qty]: có
n -> z[null]: không
v -> r[Giá trị của bậc]
~~~
floorEntry(qty) trả entry có ngưỡng lớn nhất ≤ qty, hoặc null nếu qty nhỏ hơn mọi ngưỡng.

**{{TreeMap}} là gì?** Một loại {{Map}} mà mọi khóa luôn được xếp theo thứ tự tăng dần, nên bạn không cần quét toàn bộ bản đồ để tìm một khóa hoặc dò các khóa lân cận.

**Cây đỏ-đen (red-black tree) là gì?** Cây nhị phân tìm kiếm tự cân bằng: mỗi nút lưu một khóa, có nút trái nhỏ hơn và nút phải lớn hơn; mỗi nút tô màu đỏ hoặc đen. Sau mỗi lần thêm/xoá, {{TreeMap}} đổi màu và xoay nút để chiều cao cây không vượt quá khoảng 2 × log2(số nút). Vậy 1.000.000 khóa chỉ cần khoảng 20-40 lần so sánh để tìm, thêm hoặc xoá. Mọi thao tác {{get}}, {{put}}, {{remove}} của {{TreeMap}} là **O(log n)** trong trường hợp xấu nhất, chậm hơn {{HashMap}} trung bình O(1) nhưng đổi lại có thứ tự và tra cứu gần nhất.

So sánh nhanh:
- {{HashMap}}: tra cứu chính xác nhanh, không giữ thứ tự, không có floorEntry/ceilingEntry.
- {{TreeMap}}: tra cứu O(log n), giữ thứ tự khóa, có toàn bộ công cụ dò lân cận và khoảng.

### NavigableMap: hỏi 'gần nhất' thay vì 'đúng bằng'
{{NavigableMap}} là giao diện mở rộng {{SortedMap}}, thêm các phương thức dò theo thứ tự:

| Phương thức | Ý nghĩa | Ví dụ với khóa 0, 100, 500 |
|---|---|---|
| {{floorEntry(x)}} | mục có khóa lớn nhất **≤** x | floorEntry(250) → khóa 100; floorEntry(100) → khóa 100 |
| {{lowerEntry(x)}} | mục có khóa lớn nhất **<** x | lowerEntry(100) → khóa 0 |
| {{ceilingEntry(x)}} | mục có khóa nhỏ nhất **≥** x | ceilingEntry(101) → khóa 500 |
| {{higherEntry(x)}} | mục có khóa nhỏ nhất **>** x | higherEntry(500) → null |

{{floorKey}}/{{lowerKey}}/{{ceilingKey}}/{{higherKey}} tương tự nhưng trả về khóa thay vì mục. Không có mục phù hợp thì trả về **null**, nên phải kiểm tra null trước khi lấy giá trị, tránh {{NullPointerException}}.

~~~java
NavigableMap<Long, Long> feeByTier = new TreeMap<>();
feeByTier.put(0L, 1_100L);          // từ 0 đồng: phí 1.100 đồng
feeByTier.put(10_000_000L, 3_300L); // từ 10 triệu: phí 3.300 đồng
feeByTier.put(500_000_000L, 11_000L); // từ 500 triệu: phí 11.000 đồng
Map.Entry<Long, Long> e = feeByTier.floorEntry(25_000_000L); // bậc 10 triệu → 3.300
if (e != null) System.out.println(e.getValue()); // 3300
~~~

### Tra biểu phí theo bậc bằng floorEntry
**Biểu phí theo bậc là gì?** Quy tắc tính phí phụ thuộc vào khoảng số tiền: ví dụ chuyển khoản từ 0-10 triệu phí 1.100, từ 10-500 triệu phí 3.300, trên 500 triệu phí 11.000. Mỗi bậc có một **ngưỡng dưới** (tính cả ngưỡng đó) và áp dụng cho tới ngưỡng của bậc kế tiếp.

Vì sao dùng {{TreeMap}}? Khóa là ngưỡng dưới (inclusive), value là phí. {{floorEntry(sốTiền)}} trả về bậc có ngưỡng lớn nhất không quá số tiền — chính bậc đang áp dụng. Không cần chuỗi if/else dài, thêm bậc mới chỉ là một lệnh {{put}}, không phải sửa code.

**Lỗi hay gặp:** dùng {{ceilingEntry}} để tìm "bậc kế tiếp lớn hơn số tiền" thì sai khi số tiền chính bằng một ngưỡng (ceiling trả về chính ngưỡng đó). Phải dùng {{higherKey}}. Quên kiểm tra null của {{floorEntry}} khi số tiền nhỏ hơn ngưỡng thấp nhất gây {{NullPointerException}} khi unboxing.

### Tìm khung giờ trống trong lịch
**Khung giờ trống là gì?** Khoảng thời gian không có cuộc hẹn nào, đủ dài để đặt một cuộc hẹn mới. Ví dụ phòng họp bận từ 9:00-10:00 và 14:00-15:30, muốn đặt cuộc hẹn 60 phút sau 8:00 → khung trống đầu tiên là 10:00-11:00.

Lưu các khoảng bận trong {{TreeMap<Long, Long>}}: khóa là phút bắt đầu (tính từ nửa đêm), value là phút kết thúc. Tìm khung trống sớm nhất sau {{now}} đủ dài {{duration}} phút:

1. {{floorEntry(now)}} tìm khoảng bận chứa {{now}} (nếu có). Nếu {{now}} đang nằm trong một cuộc bận, con trỏ nhảy đến kết thúc cuộc đó; vì các khoảng có thể chồng chéo, hãy nhảy và kiểm tra lại cho đến khi con trỏ rảnh.
2. Duyệt {{tailMap(conTrỏ, true)}} (view các khoảng bắt đầu từ con trỏ, bao gồm cả ngưỡng): khoảng trống giữa kết thúc cuộc trước và bắt đầu cuộc sau. Nếu khoảng dài đủ ≥ duration → tìm thấy.
3. Nếu duyệt hết chưa tìm thấy, khung trống nằm sau cuộc bận cuối cùng.

Ví dụ số liệu: bận [540, 600] (9:00-10:00) và [840, 930] (14:00-15:30), now = 480 (8:00), duration = 60 → floorEntry(480) = null, con trỏ = 480; khoảng trống đầu tiên [480, 540] dài 60 phút → tìm thấy ngay 8:00.

~~~java
static Long freeSlot(TreeMap<Long, Long> busy, long now, long duration) {
    long cursor = now;
    // Khoảng bận có thể chồng chéo: nhảy con trỏ qua mọi đoạn đang chứa nó
    for (;;) {
        long furthest = cursor;
        for (Map.Entry<Long, Long> e : busy.headMap(cursor, true).entrySet()) {
            if (e.getValue() > furthest) furthest = e.getValue();
        }
        if (furthest == cursor) break;
        cursor = furthest;
    }
    for (Map.Entry<Long, Long> e : busy.tailMap(cursor, true).entrySet()) {
        if (e.getKey() - cursor >= duration) return cursor;
        if (e.getValue() > cursor) cursor = e.getValue();
    }
    return cursor + duration <= 1_440 ? cursor : null;
}
~~~

### subMap/headMap/tailMap là view, không sao chép
{{headMap(khôngGiớiHạn)}} trả các mục khóa < giới hạn; {{tailMap(khởiĐầu)}} trả các mục khóa >= khởi đầu; {{subMap(từ, đến)}} trả [từ, đến) (gồm đầu, không gồm đuôi). Hai tham số boolean bổ sung {{subMap(từ, cóTừ, đến, cóĐến)}} chọn có gồm cả hai đầu hay không.

Quan trọng: các view này **không sao chép** — chúng nhìn thẳng vào cây gốc. Sửa qua view là sửa bản gốc; {{put}} một khóa nằm ngoài khoảng của view ném {{IllegalArgumentException}}. Mục trả về từ {{floorEntry}} là ảnh chụp bất biến: gọi {{setValue}} ném {{UnsupportedOperationException}}.

### Comparator phải nhất quán với equals — lỗi mất entry im lặng
{{TreeMap}} quyết định hai khóa "giống nhau" khi {{compare(a, b) == 0}}. Nó **không bao giờ gọi** {{equals}} hay {{hashCode}}. Nếu comparator trả 0 cho hai object khác nhau (theo equals), {{TreeMap}} coi chúng là cùng một khóa: mục thứ nhất được giữ, mục thứ hai bị **ghi đè im lặng**, dữ liệu biến mất mà không có exception.

Ví dụ sai: comparator chỉ so sánh giờ bắt đầu của ca làm việc. Hai ca khác nhau cùng 9:00 → compare == 0 → ca thứ hai bị bỏ.

~~~flow
title: Comparator trả 0 làm hai ca khác nhau trùng thành một
dir: TB
p1[put ca-sang lúc 9:00] -> t1[TreeMap nhận khóa 9:00]
t1 -> p2[put ca-chiều lúc 9:00]
p2 -> cmp{compare chỉ theo giờ bắt đầu?}
cmp -> same[compare == 0 nên coi là một khóa]: có
same -> over[Ghi đè giá trị, size vẫn là 1]
over -> lost((Ca chiều biến mất im lặng))
~~~
Comparator phải phân biệt được hai object khác nhau: thêm mã ca làm tiêu chí phụ (tie-breaker) để compare không trả 0 cho hai ca khác nhau.

~~~java
// SAI: hai ca cùng giờ bị coi là trùng khóa
NavigableMap<Shift, String> shifts = new TreeMap<>(Comparator.comparingInt(Shift::startMinute));
shifts.put(new Shift("ca-sang", 540), "An");   // 9:00
shifts.put(new Shift("ca-chiều", 540), "Bình"); // 9:00, khác ca cùng giờ
System.out.println(shifts.size()); // 1, "ca-chiều" mất hết
~~~

Sửa: thêm tiêu chí phân biệt duy nhất (mã ca) làm tie-breaker, nên dùng comparator chuẩn như {{Long.compare}} (không trừ, tránh tràn số) và comparator phải nhất quán với equals: compare == 0 khi và chỉ khi equals == true.

Lỗi khác: Comparator viết tay bằng phép trừ {{a.amount - b.amount}} có thể **tràn số** khi giá trị lớn hoặc âm, cho dấu sai, làm cây sắp sai và tra cứu "không thấy" khóa đang có. Dùng {{Comparator.comparingLong}} hoặc {{Long.compare}}.

### Key mutable và luồng cùng ghi
Nếu sửa field tham gia so sánh của key sau khi {{put}}, entry nằm sai nhánh trong cây, {{get}} không tìm thấy. Chỉ dùng khóa **immutable** (bất biến, không đổi sau khi tạo) như {{String}}, {{Long}}, record có thành phần bất biến.

{{TreeMap}} **không thread-safe**: nhiều luồng cùng ghi có thể làm hỏng cây; iterator là fail-fast (ném {{ConcurrentModificationException}} khi phát hiện cấu trúc đổi trong lúc duyệt). Cần bản đồ có thứ tự và an toàn đồng thời thì dùng {{ConcurrentSkipListMap}} (xây dựng trên skip list, cấu trúc liên kết có nhiều tầng giúp tìm kiếm O(log n) kỳ vọng, iterator weakly consistent: có thể thấy hoặc không thấy thay đổi đồng thời, không ném CME, nhưng không cho khóa null).

### Ví dụ đời thực
Hệ thống đặt lịch khám bệnh của một phòng khám: khoảng 5.000 đặt lịch/ngày, mỗi khung 30 phút. Ban đầu comparator chỉ so sánh giờ bắt đầu, bỏ qua mã bệnh nhân. Hai bệnh nhân đặt cùng 14:00 → comparator trả 0 → {{TreeMap}} giữ ca đầu, ca thứ hai biến mất im lặng. Triệu chứng: 200 ca trong tháng bị "mất", bệnh nhân đến hẹn mà không thấy trong hệ thống, phòng khám phải hoàn lại hơn 45 triệu đồng phí khám đã trước thanh toán. Điều tra: in ra {{shifts.size()}} so với số ca trong database (200 vs 1.200), thấy các cặp ca có compare == 0 nhưng khác equals. Sửa comparator bằng {{Comparator.comparingInt(Shift::startMinute).thenComparing(Shift::patientId)}}. Sau đó size khớp database, không còn ca bị mất.

### Trả lời mẫu khi phỏng vấn
"TreeMap là Map được xây dựng trên cây đỏ-đen tự cân bằng, giữ khóa theo thứ tự, nên get/put/remove đều O(log n) cả trong trường hợp xấu nhất. Ngoài tra cứu chính xác, NavigableMap cung cấp floorEntry (khóa lớn nhất <= x), ceilingEntry (khóa nhỏ nhất >= x), lowerEntry, higherEntry và các view subMap/headMap/tailMap — rất hữu ích cho biểu phí theo bậc, lịch trống, time-series. TreeMap không gọi equals, chỉ gọi compare, nên comparator phải nhất quán với equals; nếu không, hai khóa khác nhau có thể bị coi là trùng và mất dữ liệu im lặng. TreeMap không thread-safe; cần đồng thời và thứ tự thì dùng ConcurrentSkipListMap. Nếu chỉ cần tra cứu chính xác O(1) trung bình và không cần thứ tự, HashMap nhanh hơn và nhẹ hơn."

> Senior tip: Comparator trả 0 cho hai object khác nhau là nút nút làm TreeMap "ăn" mục mà không báo lỗi. Luôn viết unit test: put hai object khác nhau nhưng comparator trả 0, assert size tăng 2; và test floorEntry trả null ở biên dưới.

### Liên hệ phỏng vấn
Interviewer hay hỏi: khi nào chọn TreeMap thay vì HashMap (cần thứ tự hoặc tra cứu gần nhất/khoảng), độ phức tạp O(log n) vì sao (cây đỏ-đen cân bằng), floorEntry vs ceilingEntry vs higherEntry khác nhau thế nào, và câu bẫy comparator trả 0 cho hai key khác nhau làm mất entry. Câu trả lời giỏi nêu ví dụ thực như biểu phí theo bậc (floorEntry) hoặc lịch trống (tailMap), và nhớ kiểm tra null của floorEntry.
`,
    exercises: [
      {
        title: 'Biểu phí vận chuyển theo trọng lượng bằng floorEntry',
        prompt: `Viết {{FeeSchedule}} quản lý biểu phí vận chuyển theo trọng lượng:
- {{addTier(fromKg, fee)}}: thêm bậc, {{fromKg}} là trọng lượng dưới tính cả ngưỡng đó (kg, nguyên không âm). {{fromKg < 0}} ném {{IllegalArgumentException}}. Thêm lại cùng ngưỡng thì ghi đè phí. Các bậc có thể thêm theo thứ tự bất kỳ.
- {{feeFor(weightKg)}}: phí của bậc có ngưỡng **lớn nhất không quá** {{weightKg}}. Nếu không có bậc nào (trọng lượng âm, hoặc chưa có bậc) ném {{IllegalArgumentException}}.
- {{nextThreshold(weightKg)}}: ngưỡng bậc kế tiếp **lớn hơn hẳn** {{weightKg}} (để thông báo khách "từ X kg trở lại đổi phí"), không có thì trả về null.
Mọi thao tác phải là O(log n).`,
        starter: `class FeeSchedule {
    // TODO: chọn cấu trúc dữ liệu và hoàn thiện

    void addTier(long fromKg, long fee) {
        throw new UnsupportedOperationException("TODO");
    }

    long feeFor(long weightKg) {
        throw new UnsupportedOperationException("TODO");
    }

    Long nextThreshold(long weightKg) {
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
    static FeeSchedule standard() {
        FeeSchedule s = new FeeSchedule();
        s.addTier(500L, 11_000L);   // thêm lộn xộn thứ tự
        s.addTier(0L, 1_100L);
        s.addTier(10_000L, 3_300L);
        return s;
    }
    public static void main(String[] args) {
        check("fee inside each tier", () -> {
            FeeSchedule s = standard();
            eq(1_100L, s.feeFor(0L)); eq(1_100L, s.feeFor(499L));
            eq(11_000L, s.feeFor(5_000L)); eq(3_300L, s.feeFor(25_000L));
            eq(3_300L, s.feeFor(2_000_000_000L));
        });
        check("boundaries inclusive at fromKg", () -> {
            FeeSchedule s = standard();
            eq(1_100L, s.feeFor(499L)); eq(11_000L, s.feeFor(500L));
            eq(11_000L, s.feeFor(9_999L)); eq(3_300L, s.feeFor(10_000L));
        });
        check("below lowest tier or empty throws", () -> {
            FeeSchedule s = new FeeSchedule();
            throwsIae(() -> s.feeFor(100L));
            s.addTier(1_000L, 500L);
            throwsIae(() -> s.feeFor(999L));
            eq(500L, s.feeFor(1_000L));
        });
        check("re-adding a tier overwrites fee", () -> {
            FeeSchedule s = standard();
            s.addTier(10_000L, 2_200L);
            eq(2_200L, s.feeFor(10_000L)); eq(1_100L, s.feeFor(1L));
        });
        check("negative fromKg rejected", () -> throwsIae(() -> new FeeSchedule().addTier(-1L, 100L)));
        check("nextThreshold is strictly greater", () -> {
            FeeSchedule s = standard();
            eq(0L, s.nextThreshold(-5L));
            eq(500L, s.nextThreshold(0L));
            eq(10_000L, s.nextThreshold(500L));
            eq(null, s.nextThreshold(10_000L));
            eq(500L, s.nextThreshold(1L));
            eq(null, new FeeSchedule().nextThreshold(1L));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class FeeSchedule {
    // key = ngưỡng dưới của bậc, value = phí; TreeMap giữ nguyên thứ tự khóa
    private final NavigableMap<Long, Long> tiers = new TreeMap<>();

    void addTier(long fromKg, long fee) {
        if (fromKg < 0) throw new IllegalArgumentException("fromKg < 0: " + fromKg);
        tiers.put(fromKg, fee);                 // trung khóa thì ghi đè
    }

    long feeFor(long weightKg) {
        if (weightKg < 0) throw new IllegalArgumentException("weightKg < 0: " + weightKg);
        Map.Entry<Long, Long> tier = tiers.floorEntry(weightKg); // bậc lớn nhất <= trọng lượng, O(log n)
        if (tier == null) throw new IllegalArgumentException("Không có bậc phí cho trọng lượng " + weightKg);
        return tier.getValue();
    }

    Long nextThreshold(long weightKg) {
        return tiers.higherKey(weightKg);       // nhỏ nhất > trọng lượng, null nếu không có
    }
}`,
        hints: [
        'Dùng {{TreeMap<Long, Long>}}: key là ngưỡng dưới của bậc (kg), value là phí.',
        '{{floorEntry(weightKg)}} trả về bậc lớn nhất có key <= weightKg, hoặc null nếu weightKg nhỏ hơn mọi key.',
        'Bậc kế tiếp "lớn hơn hẳn" là {{higherKey}}, không phải {{ceilingKey}} (ceiling trả về chính weightKg nếu nó trùng một ngưỡng).',
      ],
        explain: `{{floorEntry}} chính là câu hỏi "bậc nào đang áp dụng cho trọng lượng này", trả lời trong O(log n) không cần chuỗi if/else. Thêm bậc mới chỉ là một lệnh {{put}}; trong thực tế biểu phí thường được nạp từ DB vào TreeMap lúc khởi động.

Lỗi hay gặp:
- Dùng {{ceilingKey}} cho {{nextThreshold}}: khi trọng lượng đúng bằng một ngưỡng, ceiling trả về chính ngưỡng đó thay vì bậc kế tiếp.
- Quên kiểm tra {{floorEntry}} trả về null: gây {{NullPointerException}} khi unboxing thay vì lỗi nghiệp vụ rõ ràng.
- Dùng {{HashMap}} rồi duyệt mọi key: đúng kết quả nhưng O(n) và phụ thuộc thứ tự lặp.
- Dùng {{double}} cho tiền: luôn dùng {{long}} (đơn vị nhỏ nhất) hoặc {{BigDecimal}}.
`,
      },
      {
        title: 'Tìm khung giờ trống sớm nhất trong danh sách khoảng bận',
        prompt: `Lịch bận lưu các khoảng [bắt đầu, kết thúc) tính bằng phút từ nửa đêm. Viết {{Calendar.freeSlot(busy, now, duration)}}:
- {{busy}} là {{TreeMap<Long, Long>}} (khóa = phút bắt đầu, value = phút kết thúc). Các khoảng có thể chồng chéo.
- Trả về phút bắt đầu của khung trống sớm nhất **≥ now** dài ít nhất {{duration}} phút, hoặc null nếu không tìm thấy trong ngày (giả sử ngày chạy từ 0 đến 1_440 phút).
- Không được sửa {{busy}}.
Gợi ý: dùng {{floorEntry(now)}} để tìm khoảng chứa now, rồi duyệt {{tailMap}} từ con trỏ.`,
        starter: `import java.util.*;

class Calendar {
    static Long freeSlot(TreeMap<Long, Long> busy, long now, long duration) {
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
    static TreeMap<Long, Long> busy(Object... pairs) {
        TreeMap<Long, Long> m = new TreeMap<>();
        for (int i = 0; i < pairs.length; i += 2) m.put((Long) pairs[i], (Long) pairs[i + 1]);
        return m;
    }
    public static void main(String[] args) {
        check("khung trống ngay sau now", () -> {
            TreeMap<Long, Long> b = busy(540L, 600L, 840L, 930L);
            eq(Long.valueOf(480L), Calendar.freeSlot(b, 480, 60));
        });
        check("now nằm trong khoảng bận, nhảy đến kết thúc", () -> {
            TreeMap<Long, Long> b = busy(540L, 600L, 840L, 930L);
            eq(Long.valueOf(600L), Calendar.freeSlot(b, 570, 30));
        });
        check("khoảng trống giữa hai khoảng bận", () -> {
            TreeMap<Long, Long> b = busy(540L, 600L, 840L, 930L);
            eq(Long.valueOf(600L), Calendar.freeSlot(b, 600, 200));
            eq(Long.valueOf(930L), Calendar.freeSlot(b, 600, 330));
        });
        check("không còn thừa ngày", () -> {
            TreeMap<Long, Long> b = busy(0L, 1_440L);
            eq(null, Calendar.freeSlot(b, 100, 10));
        });
        check("duration bằng chính khoảng trống", () -> {
            TreeMap<Long, Long> b = busy(540L, 600L);
            eq(Long.valueOf(600L), Calendar.freeSlot(b, 600, 100));
        });
        check("không sửa map gốc", () -> {
            TreeMap<Long, Long> b = busy(540L, 600L);
            TreeMap<Long, Long> before = new TreeMap<>(b);
            Calendar.freeSlot(b, 480, 60);
            eq(before, b);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.*;

class Calendar {
    static Long freeSlot(TreeMap<Long, Long> busy, long now, long duration) {
        Map.Entry<Long, Long> cur = busy.floorEntry(now);
        long start = (cur != null && cur.getValue() > now) ? cur.getValue() : now;
        for (Map.Entry<Long, Long> e : busy.tailMap(start, true).entrySet()) {
            if (e.getKey() - start >= duration) return start;
            if (e.getValue() > start) start = e.getValue();
        }
        return start + duration <= 1_440 ? start : null;
    }
}`,
        hints: [
        '{{floorEntry(now)}} trả khoảng bận chứa now (nếu có); nếu now đang nằm trong một khoảng bận, con trỏ nhảy đến kết thúc khoảng đó.',
        'Duyệt {{tailMap(start, true)}}: khoảng trống giữa kết thúc khoảng trước và bắt đầu khoảng kế. Nếu e.getKey() - start >= duration thì đã tìm thấy.',
        'Cập nhật start = max(start, e.getValue()) sau mỗi khoảng bận; nếu vòng lặp kết thúc không break, khung trống ở cuối ngày.',
      ],
        explain: `floorEntry(now) tìm khoảng bận chứa now (hoặc khoảng gần nhất trước now). Nếu now nằm trong khoảng bận, chỉ có thể bắt đầu sau khi khoảng đó kết thúc. tailMap(start, true) duyệt các khoảng bắt đầu từ start, khoảng trống giữa kết thúc khoảng trước và bắt đầu khoảng sau chính là ứng viên. Mỗi khoảng vào vòng lặp một lần, tổng O(log n + k) với k là số khoảng quét.

Lỗi hay gặp:
- Quên điều kiện now nằm trong khoảng bận (cur.getValue() > now) thì trả về now dù now đang bận.
- Dùng {{tailMap(now)}} rồi để start không dịch qua các khoảng bận trước now.
- Sửa map gốc khi duyệt view (không xảy ra ở đây vì chỉ đọc, nhưng lưu ý subMap là view).
`,
      },
    ],
    check: [
      {
        q: '{{TreeMap}} có các khóa 0, 100, 500. {{floorKey(100)}} và {{lowerKey(100)}} lần lượt trả về gì?',
        options: ['100 và 0', '0 và 0', '100 và 100', '100 và null'],
        answer: 0,
        explain: `floor là "lớn nhất ≤ x" nên lấy chính 100; lower là "lớn nhất < x" (chặt) nên lấy 0. null chỉ xảy ra khi không có khóa nào nhỏ hơn, ví dụ {{lowerKey(0)}}.`,
      },
      {
        q: 'Dùng {{TreeMap}} để tra biểu phí theo bậc với {{floorEntry}}. Sai lầm phổ biến là gì?',
        options: ['Dùng {{ceilingEntry}} để tìm bậc kế tiếp, nhưng khi số tiền bằng đúng ngưỡng thì ceiling trả về chính ngưỡng đó', 'floorEntry luôn trả null', 'TreeMap không được thêm bậc mới sau khi khởi tạo', 'Phải sắp xếp các bậc thêm vào trước khi put'],
        answer: 0,
        explain: `Bậc kế tiếp "lớn hơn hẳn số tiền" là {{higherKey}}; {{ceilingKey}} trả về chính số tiền nếu số tiền trùng một ngưỡng. floorEntry không luôn null; thêm bậc mới chỉ cần put; TreeMap tự sắp xếp, không cần sắp xếp trước.`,
      },
      {
        q: '{{TreeMap}} xác định hai khóa "giống nhau" bằng cách nào, và nguy hiểm nếu comparator không nhất quán với equals?',
        options: ['Gọi equals, và hai khóa equals true luôn được lưu cả hai', 'Gọi compare(a,b) == 0 để coi là cùng khóa; nếu comparator trả 0 cho hai object khác nhau, mục thứ hai bị ghi đè mất hết', 'Gọi hashCode, nếu hash khác nhau thì lưu cả hai', 'Không xác định, lưu cả hai đều'],
        answer: 1,
        explain: `TreeMap không bao giờ gọi equals/hashCode; chỉ sử dụng compare. compare == 0 được coi là cùng khóa, nên mục thứ nhất được giữ, mục thứ hai bị ghi đè. Cách sửa: thêm tiêu chí phân biệt duy nhất (tie-breaker) và dùng Long.compare/Comparator.comparingLong để tránh tràn số.`,
      },
      {
        q: 'Cấu trúc nào có thứ tự, an toàn đồng thời, iterator không ném ConcurrentModificationException?',
        options: ['{{TreeMap}}', '{{HashMap}}', '{{ConcurrentSkipListMap}}', '{{LinkedHashMap}}'],
        answer: 2,
        explain: `ConcurrentSkipListMap là Map có thứ tự, an toàn đồng thời, được xây dựng trên skip list; iterator weakly consistent: không ném CME, có thể thấy hoặc không thấy thay đổi đồng thời. TreeMap không an toàn đồng thời; LinkedHashMap không an toàn đồng thời (iterator fail-fast).`,
      },
    ],
    related: ['collections-006', 'collections-001'],
    tags: ['TreeMap', 'NavigableMap', 'floorEntry', 'red-black tree', 'comparator', 'subMap'],
  },
  {
    id: 'lesson-collections-016',
    track: 'collections',
    order: 16,
    title: 'Xoá và sửa phần tử đúng cách khi đang duyệt collection',
    level: 'mid',
    minutes: 25,
    goals: [
      'Chọn đúng cách xoá phần tử khi đang lặp: {{iterator.remove()}}, {{removeIf()}}, chỉ số lui, hay lặp bản sao',
      'Dùng {{ListIterator.set()}} để sửa giá trị phần tử tại con trỏ mà không gây {{ConcurrentModificationException}}',
      'So sánh chi phí thời gian và bộ nhớ của mỗi cách, biết khi nào dùng {{CopyOnWriteArrayList}}',
    ],
    body: `**Tóm tắt:** Khi cần xoá hoặc sửa phần tử trong khi đang duyệt một collection, sai cách thì code có thể **không ném exception** mà lại bỏ qua phần tử — lỗi "im lặng" chỉ lộ ra khi dữ liệu thực tế nhiều hơn. Bài 012 đã dạy cơ chế modCount khiến Iterator ném ConcurrentModificationException (CME); bài này tập trung vào **làm gì**: năm cách xoá/sửa đúng khi đang lặp (iterator.remove(), removeIf(), ListIterator.set(), lặp bản sao, CopyOnWriteArrayList) và chi phí mỗi cách, để chọn nhanh trong phỏng vấn và trên production.

### 1. Vì sao lặp rồi sửa lại là điểm yếu
Vòng {{for (Order o : orders)}} được compiler dịch thành gọi {{orders.iterator()}} rồi lặp {{hasNext()}}/{{next()}}. Nếu bên trong vòng bạn gọi {{orders.remove(o)}} (không qua chính iterator), trường {{modCount}} tăng nhưng {{expectedModCount}} mà iterator đã ghi nhớ lúc tạo đứng yên. Kiểm tra chỉ nằm trong {{next()}}, nên:
- Nếu còn phần tử sau: lần {{next()}} tiếp theo ném **ConcurrentModificationException**.
- Nếu phần tử bị xoá là phần tử **cuối cùng** được duyệt: vòng lặp kết thúc bình thường, code trông đúng, xanh cả unit test; đến ngày dữ liệu thêm một dòng nữa thì hệ thống crash.

Lưu ý: vòng lặp trên **mảng** (ví dụ {{String[]}}) compiler dùng chỉ số, không có iterator, do đó cũng không có CME — nhưng đó là mảng, không phải collection.

~~~java
List<String> blacklist = new ArrayList<>(List.of("1.2.3.4", "5.6.7.8"));
for (String ip : blacklist) {
    if (shouldUnblock(ip)) blacklist.remove(ip);   // KHÔNG qua iterator -> nguy hiểm
}
// Có thể ném CME, hoặc im lặng bỏ qua IP kế tiếp
~~~

### 2. Xoá phần tử: 3 cách an toàn và cách sai

**Cách 1: {{iterator.remove()}}** — chuẩn, dùng cho mọi Collection. Gọi ngay sau một {{next()}} thành công, tối đa một lần cho mỗi phần tử:

~~~java
Iterator<Order> it = orders.iterator();
while (it.hasNext()) {
    if (it.next().isExpired()) it.remove();   // xoá qua iterator, cập nhật modCount cùng lúc
}
~~~

**Cách 2: {{removeIf(predicate)}}** — Java 8+, ngắn gọn và là lựa chọn đầu tiên khi xoá nhiều phần tử:

~~~java
orders.removeIf(o -> o.isExpired());
~~~

removeIf duyệt một lần, xoá tại chỗ, tự quản lý iterator và modCount: **O(n) thời gian, O(1) bộ nhớ thêm**.

**Cách 3: chỉ số lui + remove(i)** — chỉ cho ArrayList. Lặp từ cuối về đầu, xoá chỉ số i không làm lệch các chỉ số chưa xét:

~~~java
for (int i = orders.size() - 1; i >= 0; i--) {
    if (orders.get(i).isExpired()) orders.remove(i);
}
~~~

Mỗi {{remove(i)}} ở giữa danh sách phải {{System.arraycopy}} dịch phần sau, nên tổng thể **O(n²)** trường hợp xấu nhất (xoá hầu hết phần tử). Chỉ dùng khi danh sách ngắn hoặc ít phần tử bị xoá.

**Cách sai: chỉ số thuận + remove(i)** — sau khi xoá ở chỉ số i, phần tử bên phải dịch về chỉ số i, nhưng {{i}} đã tăng lên nên phần tử đó bị **bỏ qua vĩnh viễn**, và **không có exception báo**:

~~~
ban đầu: [a, b, c]       i=0: a giữ, i=1: xoá b -> [a, c], i=2: c bị bỏ qua, kết thúc
~~~

Lỗi tương tự với {{for (int i = 0; i < list.size(); i++) if (...) list.remove(i);}}. Nếu phần tử cần xoá ở cuối cùng, vòng lặp kết thúc ngay sau đó và trông như đúng.

| Cách xoá | Thời gian | Bộ nhớ thêm | Khi nào dùng |
|---|---|---|---|
| {{iterator.remove()}} | O(n) | O(1) | Xoá ít phần tử, mọi loại Collection |
| {{removeIf()}} | O(n) | O(1) | Xoá nhiều phần tử, code ngắn gọn (mục tiêu đầu tiên) |
| Chỉ số lui + remove(i) | O(n²) xấu nhất | O(1) | Chỉ ArrayList, danh sách ngắn |
| Lặp bản sao (xem mục 4) | O(n) | O(n) | Cần sửa cả list gốc trong vòng lặp |

### 3. Sửa giá trị phần tử: ListIterator.set()
Khi không muốn xoá mà **sửa giá trị** phần tử đang được con trỏ chỉ đến, dùng {{ListIterator}} (mở rộng {{Iterator}}): có thêm {{previous()}}, {{previousIndex()}}, {{nextIndex()}}, {{add()}}, {{set()}}. Ví dụ chuẩn hóa thẻ sản phẩm:

~~~java
List<String> tags = new ArrayList<>(List.of(" Java ", "SPRING", "java "));
ListIterator<String> it = tags.listIterator();
while (it.hasNext()) {
    String goc = it.next();
    String hoa = goc.trim().toLowerCase(java.util.Locale.ROOT);
    if (!hoa.equals(goc)) it.set(hoa);   // sửa tại chỗ, không đổi số phần tử
}
// tags = ["java", "spring", "java"]
~~~

Quan trọng: {{set()}} chỉ hợp lệ sau một {{next()}}/{{previous()}} thành công và tối đa một lần cho mỗi lần di chuyển; gọi lại {{set()}} trước khi di chuyển ném {{IllegalStateException}}. {{set()}} **thay giá trị ô có sẵn**, số phần tử không đổi nên **không làm modCount nhảy** — do đó được phép sửa giá trị trong khi đang lặp mà không bị CME.

~~~flow
title: ListIterator.set() chỉ hợp lệ sau next()/previous()
dir: TB
it[ListIterator] -> n{Đã next() hoặc previous() thành công?}
n -> s[set(hoa) tại con trỏ]: có
n -> e[IllegalStateException]: gọi set() trước khi di chuyển
s -> d[Số phần tử không đổi]
~~~
set() thay giá trị ô có sẵn, số phần tử không đổi nên không làm modCount nhảy.

### 4. Không muốn lo CME: lặp qua một bản sao
Nếu bên trong vòng lặp bạn cần **thêm/xoá phần tử của chính list đó** (ví dụ xử lý đơn hàng mới sinh ra thêm đơn hàng), hãy lặp qua một bản sao:

~~~java
for (Order o : new ArrayList<>(orders)) {   // bản sao, O(n) bộ nhớ
    if (o.isUrgent()) orders.add(createFollowUp(o));   // sửa gốc không ảnh hưởng vòng lặp
}
~~~

Bản sao thấy dữ liệu tại thời điểm tạo; thay đổi sau đó của {{orders}} không hiện trong vòng lặp. Phù hợp với danh sách vừa và nhỏ; danh sách lớn thì tốn bộ nhớ và bạn phải tự quyết định xem có xử lý được phần tử thêm vào hay không.

### 5. Đa luồng: CopyOnWriteArrayList (fail-safe, snapshot)
Iterator của ArrayList là fail-fast (ném CME). Nếu cần nhiều luồng **đọc cùng lúc, ghi hiếm**, dùng {{CopyOnWriteArrayList}}: mỗi lần ghi (add/remove/set) phải **copy toàn bộ mảng** O(n), nhưng iterator lặp trên mảng tại thời điểm tạo, **không bao giờ ném CME**, thấy dữ liệu cũ. Phù hợp danh sách listener, danh sách IP whitelist đọc nhiều ghi ít. Không dùng cho danh sách lớn ghi thường xuyên.

### 6. Ví dụ đời thực
Hệ thống xử lý đơn hàng hết hạn: mỗi phút quét khoảng 50.000 đơn trong {{ArrayList<Order>}}, xoá đơn đã giao để giải phóng bộ nhớ. Ban đầu viết {{for (Order o : orders) if (o.delivered()) orders.remove(o);}} — chạy xanh trong môi trường test ít dữ liệu, nhưng production có hàng chục nghìn đơn: phần tử bị xoá ở giữa danh sách, {{remove}} dịch phần sau, vòng lặp bỏ qua đơn kế tiếp, hàng trăm đơn "không bao giờ bị xoá" và bộ nhớ tăng dần. Sửa bằng {{orders.removeIf(o -> o.delivered())}}: duyệt một lần, xoá tại chỗ, CPU giảm từ 100% xuống mức bình thường, bộ nhớ ổn định sau khi sửa.

### 7. Lỗi hay gặp
- Xoá trong for-each bằng {{collection.remove()}} -> CME hoặc bỏ qua phần tử.
- Chỉ số thuận + remove(i) -> bỏ phần tử, im lặng, không có exception.
- Gọi {{iterator.remove()}} hai lần liên tiếp hoặc trước {{next()}} -> {{IllegalStateException}}.
- Dùng {{CopyOnWriteArrayList}} cho mọi danh sách -> mỗi ghi copy toàn bộ mảng, đắt với danh sách lớn.
- Lặp bản sao rồi tưởng thấy dữ liệu mới nhất -> bản sao là dữ liệu tại thời điểm tạo.

### Trả lời mẫu khi phỏng vấn
"Khi duyệt collection và cần xoá phần tử, tôi không gọi collection.remove() trong for-each: modCount sẽ lệch so với expectedModCount và ném ConcurrentModificationException, hoặc còn tệ hơn là im lặng bỏ qua phần tử khi phần tử đó nằm cuối danh sách. Tôi ưu tiên removeIf() (Java 8) khi xoá nhiều phần tử — O(n), xoá tại chỗ — hoặc iterator.remove() khi cần logic phức tạp hơn. Nếu cần sửa giá trị phần tử tại con trỏ, ListIterator.set() không tăng modCount nên an toàn. Cần sửa list gốc trong lúc lặp thì lặp bản sao new ArrayList<>(list). Đa luồng đọc nhiều ghi ít thì CopyOnWriteArrayList, nhưng mỗi ghi phải copy toàn bộ mảng nên chỉ dùng cho danh sách vừa và nhỏ."

> Senior tip: Trong code review, thấy for-each kèm collection.remove bên trong là red flag; thay bằng removeIf hoặc collect vào danh sách mới. Với danh sách lớn, removeIf hiệu quả hơn vì xoá tại chỗ, không cấp phát danh sách mới và không làm GC dồn dập.
`,
    exercises: [
      {
        title: 'Loại sản phẩm hết hàng khỏi danh sách không bỏ qua phần tử',
        prompt: `Kho hàng cần lọc danh sách {{Product}}: xoá tất cả sản phẩm có {{stock == 0}} và trả về số lượng đã xoá. Cần thực hiện đúng: nếu hai sản phẩm hết hàng liên ke nhau, cả hai phải bị xoá; sản phẩm hết hàng ở cuối cùng cũng phải bị xoá, không được bỏ qua.`,
        starter: `record Product(String id, int stock) {}

class StockRemover {
    static int removeOutOfStock(List<Product> list) {
        // TODO: xoá hết sản phẩm stock == 0, không được bỏ qua phần tử liên ke hoặc phần tử cuối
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
    static Product p(String id, int stock) { return new Product(id, stock); }
    static List<String> ids(List<Product> list) {
        List<String> r = new ArrayList<>();
        for (Product x : list) r.add(x.id());
        return r;
    }
    public static void main(String[] args) {
        check("hai sản phẩm hết hàng liên ke ca hai bi xoa", () -> {
            List<Product> list = new ArrayList<>(List.of(p("A", 0), p("B", 0), p("C", 5)));
            eq(2, StockRemover.removeOutOfStock(list));
            eq(List.of("C"), ids(list));
        });
        check("san pham het hang o cuoi cung bi xoa", () -> {
            List<Product> list = new ArrayList<>(List.of(p("A", 5), p("B", 0)));
            eq(1, StockRemover.removeOutOfStock(list));
            eq(List.of("A"), ids(list));
        });
        check("khong co san pham het hang", () -> {
            List<Product> list = new ArrayList<>(List.of(p("A", 1), p("B", 2)));
            eq(0, StockRemover.removeOutOfStock(list));
            eq(List.of("A", "B"), ids(list));
        });
        check("danh sach rong", () -> eq(0, StockRemover.removeOutOfStock(new ArrayList<>())));
        check("tat ca het hang", () -> {
            List<Product> list = new ArrayList<>(List.of(p("A", 0), p("B", 0)));
            eq(2, StockRemover.removeOutOfStock(list));
            eq(List.of(), ids(list));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `record Product(String id, int stock) {}

class StockRemover {
    static int removeOutOfStock(List<Product> list) {
        int before = list.size();
        list.removeIf(p -> p.stock() == 0);
        return before - list.size();
    }
}`,
        hints: [
        'Dùng {{list.removeIf(p -> p.stock() == 0)}}: xoá tại chỗ, tự quản lý iterator và modCount.',
        'Đếm số đã xoá = size trước - size sau.',
        'Khoảng sai hay gặp: lặp chỉ số thuận từ đầu đến cuối và gọi {{list.remove(i)}} bỏ qua phần tử đứng sau phần tử vừa xoá, và phần tử cuối cùng có thể không bao giờ được xét.',
      ],
        explain: `Cách sai: for (int i = 0; i < list.size(); i++) if (list.get(i).stock() == 0) list.remove(i);. Sau remove(i), phần tử ở i+1 dịch sang i, nhưng tăng i lên 1 => phần tử đó bị bỏ qua. Nếu phần tử hết hàng là phần tử cuối cùng, vòng lặp kết thúc ngay sau đó và không có exception báo lỗi. Test "hai sản phẩm liên ke" và "sản phẩm ở cuối" tồn tại chính vì lý do đó.

{{removeIf}} duyệt một lần, xoá từng phần tử thỏa mãn, nên chạy O(n) và không bỏ phần tử nào.

Lỗi hay gặp:
- Duyệt for-each và gọi {{list.remove(o)}} -> CME.
- Dùng chỉ số thuận và xoá -> bỏ phần tử, không có exception.
- Trả về danh sách mới thay đổi danh sách cũ có lạc nhiều yếu tố ngoài muốn.
`,
      },
      {
        title: 'Xoá trung lập trang web lượt xem, giữ lần đầu tiên',
        prompt: `Hệ thống lưu thẻ sản phẩm (tag) như {{" Java "}}, {{"SPRING"}}. Viết {{TagNormalizer.normalize(List<String> tags)}}:
- Lặp bằng {{ListIterator}}; cho mỗi thẻ: xóa khoảng trắng hai đầu và chuyển về chữ thường.
- Sửa trực tiếp trên danh sách bằng {{ListIterator.set}} (không tạo danh sách mới), trả về số thẻ bị thay đổi.
- Không được dùng {{remove}} hay tạo danh sách mới trong vòng lặp.`,
        starter: `import java.util.*;

class TagNormalizer {
    static int normalize(List<String> tags) {
        // TODO: dùng ListIterator.set để trim + toLowerCase, trả về số thẻ đã đổi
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
        check("chuan hoa cac tag khac nhau", () -> {
            List<String> tags = new ArrayList<>(List.of(" Java ", "SPRING", "java "));
            eq(3, TagNormalizer.normalize(tags));
            eq(List.of("java", "spring", "java"), tags);
        });
        check("đã chuẩn hóa thì không đổi gì", () -> {
            List<String> tags = new ArrayList<>(List.of("java", "spring"));
            eq(0, TagNormalizer.normalize(tags));
            eq(List.of("java", "spring"), tags);
        });
        check("danh sach rong", () -> eq(0, TagNormalizer.normalize(new ArrayList<>())));
        check("mot tag co khoang trang", () -> {
            List<String> tags = new ArrayList<>(List.of("  Kafka  "));
            eq(1, TagNormalizer.normalize(tags));
            eq(List.of("kafka"), tags);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.*;

class TagNormalizer {
    static int normalize(List<String> tags) {
        int changed = 0;
        ListIterator<String> it = tags.listIterator();
        while (it.hasNext()) {
            String goc = it.next();
            String hoa = goc.trim().toLowerCase(java.util.Locale.ROOT);
            if (!hoa.equals(goc)) {
                it.set(hoa);
                changed++;
            }
        }
        return changed;
    }
}`,
        hints: [
        'ListIterator<String> it = tags.listIterator(); trong while (it.hasNext()) lấy it.next(), chuẩn hóa, nếu khác thì it.set(hoa) và tăng changed.',
        'toLowerCase(Locale.ROOT) tránh hành vi tùy locale (ví dụ tiếng Turkic).',
        'set() thay giá trị tại con trỏ, không thêm/xoá phần tử nên không làm modCount nhảy.',
      ],
        explain: `ListIterator.set() thay giá trị ở con trỏ vừa trả về, số phần tử không đổi nên modCount không tăng — do đó được phép sửa giá trị trong khi đang lặp mà không bị CME.

Cách sai: chỉ số thuận + list.set(i, ...) chạy được nhưng bài này yêu cầu dùng ListIterator.set. Nếu cần xoá thay vì sửa thì dùng removeIf hoặc iterator.remove.

Lỗi hay gặp:
- Gọi set() hai lần liên tiếp trước khi it.next()/it.previous() -> IllegalStateException.
- toLowerCase() không theo locale có thể kết quả khác trên tiếng Turkic (ví dụ "I" -> "i" vs "ı"); dùng Locale.ROOT.
`,
      },
    ],
    check: [
      {
        q: 'Duyệt {{ArrayList}} bằng for-each và xoá phần tử thỏa điều kiện. Cách an toàn là gì?',
        options: ['Gọi {{list.remove(o)}} ngay trong vòng lặp', 'Dùng {{iterator.remove()}} hoặc {{removeIf()}} (cả hai)', 'Dùng chỉ số thuận từ 0 đến cuối', 'Chỉ an toàn khi chỉ xoá 1 phần tử'],
        answer: 1,
        explain: `list.remove(o) trong for-each thay đổi cấu trúc không qua iterator -> CME (hoặc bỏ qua phần tử nếu là phần tử cuối). iterator.remove() và removeIf() tự cập nhật modCount, an toàn. Chỉ số thuận bỏ qua phần tử đứng sau phần tử vừa xoá.`,
      },
      {
        q: 'Trong lúc đang lặp, thao tác nào **không** làm tăng {{modCount}} nên không gây CME?',
        options: ['{{list.add(e)}}', '{{list.remove(o)}}', '{{list.set(i, x)}} (gần đây)', '{{list.clear()}}'],
        answer: 2,
        explain: `set chỉ thay giá trị ô có sẵn, số phần tử không đổi nên modCount đứng yên. add, remove, clear là thay đổi cấu trúc. Muốn chèn khi đang lặp thì dùng ListIterator.add.`,
      },
      {
        q: 'Vòng {{for (int i = 0; i < list.size(); i++) if (...) list.remove(i);}} trên ["a","b","c"] xoá "b". Điều gì xảy ra?',
        options: ['Xoá đúng "b", còn ["a","c"]', 'Bỏ qua "c" vì phần tử dịch về chỉ số 1 còn i đã tăng lên 2', 'Ném CME ngay', 'Xoá cả "b" và "c"'],
        answer: 1,
        explain: `Sau remove(1), danh sách thành ["a","c"], "c" dịch về chỉ số 1 còn i đã tăng lên 2 nên vòng lặp kết thúc và "c" bị bỏ qua. Không ném exception. Đây là lỗi "im lặng".`,
      },
      {
        q: '{{CopyOnWriteArrayList}} phù hợp nhất trường hợp nào?',
        options: ['Danh sách lớn, ghi liên tục', 'Đọc nhiều, ghi ít (ví dụ danh sách listener)', 'Muốn iterator thấy dữ liệu mới nhất liên tục', 'Cần sắp xếp tự động phần tử'],
        answer: 1,
        explain: `Mỗi lần ghi phải copy toàn bộ mảng (O(n)), nên chỉ đọc nhiều ghi ít, danh sách vừa và nhỏ. Iterator là fail-safe snapshot, không ném CME, nhưng thấy dữ liệu cũ tại thời điểm tạo.`,
      },
    ],
    related: ['collections-004', 'collections-017'],
    tags: ['Iterator', 'removeIf', 'ListIterator', 'CopyOnWriteArrayList', 'ConcurrentModificationException', 'fail-safe'],
  },
  {
    id: 'lesson-collections-017',
    track: 'collections',
    order: 17,
    title: 'TreeMap làm chỉ mục thời gian: tra "tại thời điểm T" bằng floorEntry và cửa sổ sự kiện bằng headMap/tailMap',
    level: 'senior',
    minutes: 30,
    goals: [
      'Giải thích được vì sao TreeMap (cây đỏ-đen) hợp với dữ liệu có mốc thời gian và vì sao floorEntry trả lời "tại thời điểm T thì giá trị nào đang áp dụng" trong O(log n)',
      'Dùng tailMap/headMap/subMap làm cửa sổ sự kiện, và biết headMap(cutoff).clear() xoá hàng loạt dữ liệu cũ ngay trên view',
      'Tránh các bẫy: key mutable, comparator không nhất quán với equals, floorEntry trả null, và TreeMap không thread-safe (dùng ConcurrentSkipListMap)',
    ],
    body: `**Tóm tắt:** {{TreeMap}} giữ khóa đã sắp xếp nên ngoài tra cứu chính xác, nó trả lời được câu "tại thời điểm T thì giá trị là gì" bằng {{floorEntry}}: lưu mọi lần thay đổi kèm mốc thời gian làm khóa, rồi hỏi phần tử lân cận. Các view {{tailMap}}/{{headMap}}/{{subMap}} là cửa sổ nhìn thẳng vào cây: dùng để lấy "các sự kiện N phút gần đây" và để **xoá hàng loạt** gọn bằng {{headMap(cutoff).clear()}}.

### Từ điển thuật ngữ (đọc lần đầu)
- **Tra cứu theo mốc thời gian (point-in-time):** hỏi "lúc 14:30 hệ thống đang áp dụng giá nào", dù giá đã đổi nhiều lần trong ngày. Giống xem lại bảng giá dán trên tường theo từng mốc.
- **Thời điểm có hiệu lực (effective time):** mốc mà một giá trị bắt đầu đúng, ví dụ 09:00 áp dụng giá mới.
- **View (cửa nhìn):** một "cửa sổ" trỏ vào dữ liệu gốc, không chép dữ liệu. Sửa qua view là sửa gốc.
- **Eviction (loại bỏ):** dọn bớt dữ liệu cũ khỏi bộ nhớ để không phình to.

### Vì sao TreeMap hợp với dữ liệu có mốc thời gian
{{HashMap}} chỉ trả lời "key này ra giá trị gì" và không giữ thứ tự. Nhưng rất nhiều bài toán cần hỏi **lân cận**: giá trị gần nhất trước một thời điểm, sự kiện trong một khoảng, phần tử mới nhất. {{TreeMap}} dùng **cây đỏ-đen** (cây nhị phân tìm kiếm tự cân bằng, luôn giữ chiều cao khoảng log n) nên {{get}}/{{put}}/{{remove}}/{{floorEntry}} đều **O(log n)** trong trường hợp xấu nhất, và khóa luôn được duyệt theo thứ tự tăng dần.

### floorEntry trả lời "tại thời điểm T"
Ý tưởng: khóa là mốc thời gian có hiệu lực, value là giá trị áp dụng từ mốc đó. {{floorEntry(T)}} trả về entry có khóa **lớn nhất mà ≤ T** — chính giá trị đang có hiệu lực tại T. Nếu T nhỏ hơn mọi mốc thì trả về {{null}} (chưa có dữ liệu), phải kiểm tra null.

~~~flow
title: floorEntry(T) trả giá trị đang có hiệu lực tại T
dir: TB
q[floorEntry(T)] -> t[Cây đỏ-đen]
t -> n{Có khóa ≤ T?}
n -> v[Entry có khóa lớn nhất ≤ T]: có
n -> z[null]: không
v -> r[Giá trị đang hiệu lực tại T]
~~~
floorEntry(T) trả entry có khóa lớn nhất ≤ T, hoặc null nếu T nhỏ hơn mọi khóa.

~~~java
NavigableMap<Long, Long> rate = new TreeMap<>();
rate.put(100L, 10L);   // từ mốc 100: giá 10
rate.put(200L, 20L);   // từ mốc 200: giá 20
rate.put(300L, 30L);   // từ mốc 300: giá 30
rate.floorEntry(250L).getValue();   // 20  (mốc 200 đang áp dụng)
rate.floorEntry(100L).getValue();   // 10  (đúng mốc 100)
rate.floorEntry(99L);               // null (chưa có mốc nào <= 99)
~~~

Ghi đè cùng một mốc chỉ là một lệnh {{put}}: {{rate.put(200L, 99L)}} thay giá tại mốc 200, không làm tăng số entry.

### tailMap/headMap: cửa sổ sự kiện và xoá hàng loạt
- {{tailMap(cutoff, true)}} trả view các entry có khóa **≥ cutoff**: "các sự kiện từ cutoff trở đi". Bọc {{new ArrayList<>(...)}} để chép ra danh sách độc lập (snapshot) trước khi trả cho nơi khác.
- {{headMap(cutoff, false)}} trả view các entry có khóa **< cutoff**. Gọi {{.clear()}} trên view này **xoá thật** các entry đó khỏi cây gốc — cách gọn để dọn dữ liệu cũ, O(k) với k là số phần tử bị xoá. Đây là điểm khác hẳn {{subList}}: nhiều người tưởng view chỉ để đọc, nhưng {{headMap(...).clear()}} là thao tác ghi hợp lệ.

~~~flow
title: headMap(cutoff).clear() xoá dữ liệu cũ khỏi cây gốc
dir: TB
tree[(Cây sự kiện gốc)] -> view[headMap(cutoff): khóa nhỏ hơn cutoff]
view -> clr[clear() trên view]
clr -> del[Xoá thật các entry cũ khỏi cây]
del -> left[Cây gốc chỉ còn từ cutoff]
~~~
View không chép dữ liệu nên clear() trên headMap xoá thật trong cây gốc; phần còn lại là các sự kiện từ cutoff trở đi.

~~~java
NavigableMap<Long, String> events = new TreeMap<>();
events.put(10L, "a"); events.put(20L, "b"); events.put(30L, "c");
events.tailMap(20L, true).values();              // [b, c]  (>= 20)
int n = events.headMap(20L, false).size();       // 1 (chỉ "a" < 20)
events.headMap(20L, false).clear();              // xoá "a" khỏi events
events.size();                                   // 2
~~~

### subMap: lát cắt hai đầu
{{subMap(from, true, to, true)}} trả view các khóa trong **[from, to]** (bao gồm cả hai đầu). Bỏ hai tham số boolean, mặc định là [from, to) (gồm from, không gồm to) — một bẫy off-by-one kinh điển. Luôn chép ra {{ArrayList}} nếu cần một bản không đổi theo thời gian.

### descendingMap và lastEntry: mới nhất trước
{{descendingMap()}} trả view duyệt theo thứ tự **giảm dần**; {{lastEntry()}}/{{pollLastEntry()}} lấy entry khóa lớn nhất (mới nhất) mà không cần duyệt. Hữu ích khi cần "sự kiện mới nhất" hoặc "mười sự kiện gần nhất".

### Bẫy hay gặp
- **Key mutable:** nếu khóa là object và bạn đổi field tham gia so sánh sau khi {{put}}, entry nằm sai nhánh, {{floorEntry}} không tìm thấy. Dùng khóa bất biến ({{Long}}, {{Instant}}, record).
- **Comparator phải nhất quán với {{equals}}:** {{TreeMap}} chỉ dùng {{compare}}, không dùng {{equals}}/{{hashCode}}. Nếu comparator trả 0 cho hai khóa khác nhau, entry thứ hai bị ghi đè **im lặng**. Khi khóa là object, thêm tiêu chí phụ (tie-breaker) duy nhất.
- **Quên kiểm tra null của {{floorEntry}}:** gây {{NullPointerException}} khi unbox.
- **Tưởng view chỉ để đọc:** {{headMap(...).clear()}} và {{subMap(...).clear()}} sửa cây gốc.
- **Đa luồng:** {{TreeMap}} không thread-safe; cần bản đồ có thứ tự và an toàn đồng thời thì dùng {{ConcurrentSkipListMap}} (iterator weakly consistent, không ném {{ConcurrentModificationException}}).

### Ví dụ đời thực
Một hệ thống giá vé máy bay lưu lịch sử giá theo mốc hiệu lực: khoảng 5.000 lần đổi giá mỗi ngày, mỗi lần một entry {{TreeMap<mốc, giá>}}. Khi khách hỏi "giá lúc 14:30", {{floorEntry(14:30)}} trả về mức đang áp dụng trong O(log n), không phải quét 5.000 dòng. Ban quản trị muốn "xoá dữ liệu trước 00:00 hôm nay" để giảm bộ nhớ: chỉ một lệnh {{headMap(0h, false).clear()}}. Một bug từng gặp: khóa dùng {{Date}} (mutable) và bị đổi sau khi put, khiến {{floorEntry}} trả sai mức giá cho khoảng 300 truy vấn; sửa bằng cách chuyển sang {{Instant}} bất biến.

### Trả lời mẫu khi phỏng vấn
"TreeMap là Map trên cây đỏ-đen, giữ khóa theo thứ tự nên O(log n) và trả lời được truy vấn lân cận. Với dữ liệu có mốc hiệu lực, tôi lưu khóa là thời điểm, value là giá trị, rồi dùng floorEntry để hỏi 'tại thời điểm T thì giá trị nào đang áp dụng'; nếu T nhỏ hơn mọi mốc thì floorEntry trả null nên tôi kiểm tra null. tailMap cho cửa sổ 'từ cutoff trở đi', còn headMap(cutoff).clear() xoá hàng loạt dữ liệu cũ ngay trên view. View không chép dữ liệu nên phải cẩn thận: clear trên view là sửa gốc. TreeMap không thread-safe, cần đồng thời thì dùng ConcurrentSkipListMap."

> Senior tip: Luôn đóng gói kết quả truy vấn bằng {{new ArrayList<>(view)}} khi trả ra ngoài, nếu không caller sẽ thấy dữ liệu đổi ngay dưới chân. Và viết unit test cho biên: floorEntry nhỏ hơn mốc đầu (null) và headMap.clear() trên cây rỗng.

### Liên hệ phỏng vấn
Interviewer hay hỏi: khi nào dùng TreeMap thay HashMap (cần thứ tự hoặc truy vấn lân cận), floorEntry/ceilingEntry/lower/higher khác nhau ra sao, vì sao O(log n), và bẫy comparator trả 0 làm mất entry. Câu hỏi đào sâu: "thiết kế API tra giá theo thời gian" (chính là floorEntry) và "xoá dữ liệu cũ hiệu quả" (headMap.clear). Hai bài tập dưới đây bắt bạn cài đúng hai kỹ thuật đó.`,
    exercises: [
      {
        title: 'Lịch sử giá trị theo mốc: setAt, valueAt và lát cắt khoảng',
        prompt: `Viết {{RateHistory}} lưu lịch sử các giá trị theo mốc thời gian (đơn vị phút, kiểu {{long}}):
- {{setAt(effectiveAt, value)}}: ghi giá trị có hiệu lực từ {{effectiveAt}}; thêm lại cùng mốc thì ghi đè, không tăng số entry.
- {{valueAt(at)}}: giá trị đang có hiệu lực tại {{at}} = giá trị ở mốc **lớn nhất mà ≤ at**; nếu chưa có mốc nào như vậy thì trả về {{null}}.
- {{valuesBetween(from, to)}}: danh sách các giá trị có mốc trong **[from, to]** (bao gồm cả hai đầu), theo thứ tự mốc tăng dần; phải là bản sao độc lập.
- {{size()}}: số mốc đang lưu.
Mọi thao tác tra cứu phải là O(log n).`,
        starter: `class RateHistory {
    void setAt(long effectiveAt, long value) {
        throw new UnsupportedOperationException("TODO");
    }

    Long valueAt(long at) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Long> valuesBetween(long from, long to) {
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
    public static void main(String[] args) {
        check("valueAt finds the rate effective at that time", () -> {
            RateHistory h = new RateHistory();
            h.setAt(100L, 10L); h.setAt(200L, 20L); h.setAt(300L, 30L);
            eq(Long.valueOf(20L), h.valueAt(250L));
            eq(Long.valueOf(10L), h.valueAt(100L));
            eq(Long.valueOf(30L), h.valueAt(300L));
            eq(Long.valueOf(30L), h.valueAt(9_999L));
        });
        check("before the first effective time returns null", () -> {
            RateHistory h = new RateHistory();
            h.setAt(100L, 10L);
            eq(null, h.valueAt(99L));
            eq(null, new RateHistory().valueAt(1L));
        });
        check("setting the same time overwrites without growing", () -> {
            RateHistory h = new RateHistory();
            h.setAt(200L, 20L); h.setAt(200L, 99L);
            eq(Long.valueOf(99L), h.valueAt(200L));
            eq(1, h.size());
        });
        check("valuesBetween is inclusive on both ends", () -> {
            RateHistory h = new RateHistory();
            h.setAt(100L, 10L); h.setAt(200L, 20L); h.setAt(300L, 30L);
            eq(List.of(20L, 30L), h.valuesBetween(150L, 300L));
            eq(List.of(10L, 20L), h.valuesBetween(100L, 200L));
            eq(List.of(), h.valuesBetween(400L, 500L));
        });
        check("valuesBetween returns an independent snapshot", () -> {
            RateHistory h = new RateHistory();
            h.setAt(100L, 10L); h.setAt(200L, 20L);
            List<Long> before = h.valuesBetween(0L, 1_000L);
            h.setAt(300L, 30L);
            eq(List.of(10L, 20L), before);
            eq(List.of(10L, 20L, 30L), h.valuesBetween(0L, 1_000L));
        });
        check("many entries and size", () -> {
            RateHistory h = new RateHistory();
            for (long t = 0; t < 1000; t++) h.setAt(t * 10L, t);
            eq(1000, h.size());
            eq(Long.valueOf(123L), h.valueAt(1_239L));
            eq(Long.valueOf(999L), h.valueAt(100_000L));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class RateHistory {
    private final NavigableMap<Long, Long> rates = new TreeMap<>();

    void setAt(long effectiveAt, long value) {
        rates.put(effectiveAt, value);                  // trùng mốc thì ghi đè
    }

    Long valueAt(long at) {
        Map.Entry<Long, Long> e = rates.floorEntry(at); // mốc lớn nhất <= at, O(log n)
        return e == null ? null : e.getValue();
    }

    List<Long> valuesBetween(long from, long to) {
        return new ArrayList<>(rates.subMap(from, true, to, true).values()); // chép ra snapshot
    }

    int size() {
        return rates.size();
    }
}`,
        hints: [
          'Dùng {{TreeMap<Long, Long>}}: khóa là mốc hiệu lực, value là giá trị.',
          '{{floorEntry(at)}} trả mốc lớn nhất ≤ at, hoặc null nếu at nhỏ hơn mọi mốc — nhớ kiểm tra null.',
          '{{valuesBetween}}: {{subMap(from, true, to, true)}} bao gồm cả hai đầu; bọc {{new ArrayList<>(...)}} để trả bản sao độc lập.',
        ],
        explain: `{{floorEntry}} chính là câu hỏi "giá trị nào đang áp dụng tại thời điểm này", trả lời trong O(log n) mà không cần quét danh sách. Thêm một mốc mới chỉ là một lệnh {{put}}; trong thực tế lịch sử giá thường được nạp từ DB vào một TreeMap.

Lỗi hay gặp:
- Dùng {{ceilingKey}} thay vì {{floorEntry}}: ceiling trả mốc **lớn hơn hoặc bằng**, sai khi hỏi "đang áp dụng".
- Quên kiểm tra {{floorEntry}} null: gây {{NullPointerException}} khi unbox thay vì một lỗi nghiệp vụ rõ ràng.
- Trả thẳng view {{subMap(...).values()}} ra ngoài: caller thấy dữ liệu đổi theo thời gian; phải {{new ArrayList<>(...)}}.
- Dùng {{double}} cho tiền: luôn dùng {{long}} (đơn vị nhỏ nhất) hoặc {{BigDecimal}}.`,
      },
      {
        title: 'Cửa sổ sự kiện gần đây: tailMap để đọc, headMap để dọn',
        prompt: `Viết {{RecentEvents}} lưu các sự kiện theo mốc thời gian ({{long}}):
- {{add(time, event)}}: thêm sự kiện; thêm lại cùng {{time}} thì ghi đè.
- {{eventsSince(cutoff)}}: danh sách sự kiện có {{time ≥ cutoff}}, theo thứ tự thời gian tăng dần; là bản sao độc lập.
- {{evictOlderThan(cutoff)}}: xoá mọi sự kiện có {{time < cutoff}} và trả về số đã xoá (dùng view {{headMap}}).
- {{latestTime()}}: mốc lớn nhất hiện có, {{null}} nếu rỗng.
- {{size()}}: số sự kiện đang giữ.`,
        starter: `class RecentEvents {
    void add(long time, String event) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> eventsSince(long cutoff) {
        throw new UnsupportedOperationException("TODO");
    }

    int evictOlderThan(long cutoff) {
        throw new UnsupportedOperationException("TODO");
    }

    Long latestTime() {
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
    public static void main(String[] args) {
        check("eventsSince returns events at or after cutoff in order", () -> {
            RecentEvents r = new RecentEvents();
            r.add(10L, "a"); r.add(20L, "b"); r.add(30L, "c");
            eq(List.of("b", "c"), r.eventsSince(20L));
            eq(List.of("a", "b", "c"), r.eventsSince(0L));
            eq(List.of(), r.eventsSince(40L));
        });
        check("evictOlderThan removes strictly older and counts them", () -> {
            RecentEvents r = new RecentEvents();
            r.add(10L, "a"); r.add(20L, "b"); r.add(30L, "c");
            eq(1, r.evictOlderThan(20L));
            eq(2, r.size());
            eq(List.of("b", "c"), r.eventsSince(0L));
        });
        check("evict on empty or nothing older returns 0", () -> {
            RecentEvents r = new RecentEvents();
            eq(0, r.evictOlderThan(100L));
            r.add(50L, "x");
            eq(0, r.evictOlderThan(50L));
            eq(1, r.size());
        });
        check("latestTime returns the newest key or null", () -> {
            RecentEvents r = new RecentEvents();
            eq(null, r.latestTime());
            r.add(10L, "a"); r.add(30L, "c"); r.add(20L, "b");
            eq(Long.valueOf(30L), r.latestTime());
        });
        check("eventsSince returns a snapshot copy", () -> {
            RecentEvents r = new RecentEvents();
            r.add(10L, "a"); r.add(20L, "b");
            List<String> before = r.eventsSince(0L);
            r.add(30L, "c");
            eq(List.of("a", "b"), before);
            eq(3, r.size());
        });
        check("re-adding the same time overwrites the event", () -> {
            RecentEvents r = new RecentEvents();
            r.add(10L, "old"); r.add(10L, "new"); r.add(20L, "b");
            eq(2, r.size());
            eq(List.of("new", "b"), r.eventsSince(0L));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class RecentEvents {
    private final NavigableMap<Long, String> events = new TreeMap<>();

    void add(long time, String event) {
        events.put(time, event);                          // trùng mốc thì ghi đè
    }

    List<String> eventsSince(long cutoff) {
        return new ArrayList<>(events.tailMap(cutoff, true).values()); // >= cutoff, snapshot
    }

    int evictOlderThan(long cutoff) {
        NavigableMap<Long, String> old = events.headMap(cutoff, false); // view các khóa < cutoff
        int n = old.size();
        old.clear();                                      // clear trên view = xoá thật khỏi events
        return n;
    }

    Long latestTime() {
        Map.Entry<Long, String> e = events.lastEntry();   // khóa lớn nhất, O(log n)
        return e == null ? null : e.getKey();
    }

    int size() {
        return events.size();
    }
}`,
        hints: [
          'Dùng {{TreeMap<Long, String>}}: khóa là mốc thời gian, value là sự kiện.',
          '{{eventsSince}}: {{tailMap(cutoff, true)}} cho các khóa ≥ cutoff; bọc {{new ArrayList<>(...)}} để trả snapshot.',
          '{{evictOlderThan}}: {{headMap(cutoff, false)}} là view các khóa < cutoff; gọi {{.clear()}} để xoá thật, đếm số phần tử trước khi clear.',
          '{{latestTime}}: {{lastEntry()}} trả entry khóa lớn nhất, null nếu rỗng.',
        ],
        explain: `{{headMap(cutoff, false).clear()}} là cách ngắn và nhanh để dọn dữ liệu cũ: view trỏ thẳng vào cây, {{clear()}} trên view xoá các entry đó khỏi cây gốc. Đây là điểm nhiều người bỏ qua — họ tưởng view chỉ để đọc.

Lỗi hay gặp:
- Dùng {{tailMap(cutoff)}} (mặc định đã gồm cutoff) nhưng nhầm với "lớn hơn hẳn" — bài này cần ≥ cutoff nên {{tailMap(cutoff, true)}} là đúng.
- Quên rằng {{evictOlderThan}} phải đếm **trước** khi clear (sau clear thì size đã đổi).
- Trả thẳng view ra ngoài thay vì {{new ArrayList<>(...)}}.
- Dùng {{TreeMap}} cho nhiều thread: cần {{ConcurrentSkipListMap}} (có headMap/tailMap và an toàn đồng thời).`,
      },
    ],
    check: [
      {
        q: '{{TreeMap}} có các mốc 100, 200, 300. {{floorEntry(250)}} và {{ceilingEntry(250)}} lần lượt trả về mốc nào?',
        options: ['200 và 300', '300 và 200', '200 và 200', '100 và 300'],
        answer: 0,
        explain: `floor là "lớn nhất ≤ x" nên lấy 200; ceiling là "nhỏ nhất ≥ x" nên lấy 300. Đây là lý do bài "giá trị đang áp dụng tại thời điểm T" dùng floorEntry, còn "bậc kế tiếp lớn hơn hẳn" dùng higherKey chứ không phải ceiling.`,
      },
      {
        q: 'Gọi {{events.headMap(cutoff, false).clear()}} trên một {{TreeMap}} sự kiện. Điều gì xảy ra?',
        options: ['Không làm gì vì view chỉ để đọc', 'Xoá thật mọi entry có khóa < cutoff khỏi map gốc', 'Chỉ xoá entry đầu tiên', 'Ném UnsupportedOperationException'],
        answer: 1,
        explain: `headMap trả view nhìn thẳng vào cây; {{clear()}} trên view là thao tác ghi hợp lệ, xoá mọi entry có khóa < cutoff khỏi map gốc (O(k)). Đây là cách dọn dữ liệu cũ gọn nhất. Các phương án còn lại hiểu sai bản chất view.`,
      },
      {
        q: 'Vì sao {{floorEntry}} có thể trả về {{null}} và phải xử lý thế nào?',
        options: ['Vì TreeMap luôn rỗng sau khi put', 'Vì không có khóa nào ≤ thời điểm hỏi (thời điểm nhỏ hơn mọi mốc); phải kiểm tra null trước khi lấy value', 'Vì floorEntry không hỗ trợ khóa Long', 'Vì comparator bị thiếu'],
        answer: 1,
        explain: `floorEntry trả null khi không có entry nào có khóa ≤ thời điểm hỏi, ví dụ hỏi mốc 50 khi mốc nhỏ nhất là 100. Unbox null sang long sẽ ném NullPointerException, nên phải kiểm tra null và trả về một giá trị mặc định hoặc báo lỗi nghiệp vụ.`,
      },
    ],
    related: ['collections-006', 'collections-011', 'collections-013'],
    tags: ['TreeMap', 'NavigableMap', 'floorEntry', 'headMap', 'tailMap', 'point-in-time'],
  },
  {
    id: 'lesson-collections-018',
    track: 'collections',
    order: 18,
    title: 'Tự cài danh sách fail-fast: modCount, expectedModCount và iterator đúng hợp đồng',
    level: 'senior',
    minutes: 30,
    goals: [
      'Giải thích được {{ConcurrentModificationException}} sinh ra từ {{modCount}}/{{expectedModCount}} và vì sao code sai vẫn có thể KHÔNG ném exception',
      'Tự cài một {{Iterator}} đúng hợp đồng: {{hasNext}} idempotent, {{next}} ném {{NoSuchElementException}} khi cạn, {{remove}} chỉ sau {{next}} và cập nhật {{expectedModCount}}',
      'Phân biệt iterator fail-fast, snapshot ({{CopyOnWriteArrayList}}) và weakly consistent ({{ConcurrentHashMap}}), và chọn cách xoá an toàn ({{removeIf}}, {{iterator.remove}})',
    ],
    body: `**Tóm tắt:** {{Iterator}} của {{ArrayList}}/{{HashMap}} là **fail-fast**: nếu collection bị sửa cấu trúc (thêm/xoá) trong lúc đang duyệt mà không qua chính iterator, trường {{modCount}} đổi và iterator ném {{ConcurrentModificationException}} (CME) ở lần {{next()}} kế tiếp. Cách xoá đúng là {{iterator.remove()}} hoặc {{removeIf(...)}}; cách sai "chỉ số thuận + remove" không ném gì cả mà **bỏ qua phần tử** một cách im lặng. Bài này đi từ cơ chế {{modCount}} đến hợp đồng iterator, rồi phân biệt fail-fast / fail-safe (snapshot) / weakly consistent.

### Thuật ngữ (đọc lần đầu)
- **Iterator (bộ lặp):** đối tượng duyệt từng phần tử bằng {{hasNext()}} (còn phần tử không) và {{next()}} (trả phần tử kế).
- **modCount (bộ đếm sửa đổi):** số nguyên trong collection tăng mỗi lần cấu trúc đổi (add/remove/clear).
- **expectedModCount:** bản sao {{modCount}} mà iterator ghi nhớ lúc tạo.
- **Fail-fast:** "báo lỗi sớm" — phát hiện sửa đổi lúc đang duyệt thì ném exception, thay vì cho kết quả sai.
- **Fail-safe / snapshot:** duyệt trên bản sao tại thời điểm tạo, không bao giờ ném CME.
- **Weakly consistent:** có thể thấy hoặc không thấy thay đổi đồng thời, không ném CME.

### for-each chính là iterator
Khi {{orders}} là một {{Collection}}, vòng {{for (Order o : orders)}} được compiler dịch thành: gọi {{orders.iterator()}}, lặp {{while (it.hasNext())}}, rồi {{Order o = it.next()}}. Vì vậy mọi quy tắc của {{Iterator}} áp dụng cho for-each. Ngoại lệ: lặp trên **mảng** dùng chỉ số {{0..length-1}}, không có iterator nên không có CME.

### modCount và expectedModCount: gốc của CME
Mỗi {{ArrayList}}/{{HashMap}}/{{TreeMap}} có {{int modCount}} tăng mỗi lần thay đổi cấu trúc. Khi gọi {{iterator()}}, iterator chép {{modCount}} vào {{expectedModCount}} của nó, rồi so hai giá trị ở mỗi bước:

~~~java
public E next() {
    if (modCount != expectedModCount)
        throw new ConcurrentModificationException();  // collection đã đổi từ lúc bắt đầu lặp
    ...
}
~~~

Ba hệ quả hay bị trả lời sai:
- **Một thread cũng ném được CME.** Đây là cơ chế bắt lỗi logic, không phải race: {{list.remove(o)}} trong for-each làm {{modCount}} nhảy, iterator phát hiện ở {{next()}} kế.

~~~flow
title: next() kiểm tra modCount trước khi trả phần tử
dir: TB
n[next()] -> c{modCount == expectedModCount?}
c -> k[Trả phần tử tiếp theo]: có
c -> x[ConcurrentModificationException]: không
k -> d[Iterator tiếp tục]
~~~
Nếu modCount thay đổi không qua iterator thì ném CME ở next().

- **Không phải mọi thao tác đều bị cấm.** {{list.set(i, x)}} và {{entry.setValue(v)}} **không** đổi {{modCount}}, nên vẫn an toàn khi đang lặp.
- **Code sai có thể im lặng.** Kiểm tra nằm trong {{next()}}; nếu phần tử bị xoá là phần tử **cuối cùng** được duyệt thì không còn {{next()}} nào để ném. Vòng lặp dừng, kết quả đúng, test xanh — đến khi dữ liệu thêm một dòng thì sự cố.

### Bốn cách, một cách sai im lặng
~~~java
orders.removeIf(o -> o.isExpired());                       // 1. ngắn nhất (JDK 8+), O(n)

Iterator<Order> it = orders.iterator();                    // 2. chuẩn cho mọi Collection
while (it.hasNext())
    if (it.next().isExpired()) it.remove();

for (int i = orders.size() - 1; i >= 0; i--)               // 3. chỉ số LÙI, chỉ ArrayList
    if (orders.get(i).isExpired()) orders.remove(i);

for (int i = 0; i < orders.size(); i++)                    // 4. SAI: chỉ số THUẬN
    if (orders.get(i).isExpired()) orders.remove(i);       //    bỏ qua phần tử kế, không ném gì
~~~

Cách 4 sai vì sau {{remove(i)}} phần tử bên phải dịch về ô {{i}}, nhưng {{i++}} đã nhảy qua nó. Nếu phần tử cần xoá ở cuối, vòng lặp kết thúc ngay và **không có exception nào** báo. Xoá nhiều phần tử thì dựng danh sách mới ({{removeIf}}) rẻ hơn nhiều so với {{remove(i)}} lặp lại (mỗi lần phải {{System.arraycopy}} đuôi mảng).

### Fail-fast là best-effort, không phải đồng bộ
{{modCount}} là {{int}} thường, không {{volatile}}, không cập nhật nguyên tử. Trong hệ thống nhiều thread, CME chỉ là *heuristic*: có khi không phát hiện race, có khi báo oan. Đừng dùng CME để đồng bộ; hãy đổi cấu trúc dữ liệu hoặc đồng bộ **cả khối lặp**.

### Fail-safe (snapshot) và weakly consistent
| Cấu trúc | Tính chất iterator | Hệ quả |
|---|---|---|
| {{ArrayList}}, {{HashMap}}, {{TreeMap}} | fail-fast | đọc/ghi đồng thời là không xác định; CME là triệu chứng |
| {{CopyOnWriteArrayList}}, {{CopyOnWriteArraySet}} | fail-safe (snapshot) | duyệt bản sao lúc tạo, không CME; mỗi lần ghi copy cả mảng, hợp đọc nhiều ghi ít |
| {{ConcurrentHashMap}}, {{ConcurrentSkipListMap}} | weakly consistent | thấy hoặc không thấy thay đổi đồng thời, không CME, không hứa thấy hết |

### Hợp đồng Iterator khi tự viết
- {{hasNext()}} phải **idempotent** (gọi bao lần cũng không đổi trạng thái) và ném CME nếu {{modCount}} đã đổi.
- {{next()}} ném {{NoSuchElementException}} khi cạn, không trả {{null}}.
- {{remove()}} chỉ hợp lệ **sau một {{next()}}** và tối đa một lần mỗi {{next()}}; sai thì ném {{IllegalStateException}}. Sau {{remove}}, iterator phải cập nhật {{expectedModCount = modCount}} để không tự ném CME.

### Ví dụ đời thực
Một job scheduler duyệt danh sách job đang chạy để huỷ job quá hạn. Nếu job tự {{remove}} chính nó khỏi danh sách trong lúc vòng lặp đang chạy, fail-fast ném CME → cả batch lỗi 500. Triệu chứng khó chịu: danh sách 3 job chạy trơn (job bị xoá là job cuối), lên 5.000 job thì nổ. Sửa: dùng {{removeIf}} hoặc {{CopyOnWriteArrayList}} (job ít, huỷ thưa), hoặc snapshot {{new ArrayList<>(jobs)}} trước khi duyệt.

### Trả lời mẫu khi phỏng vấn
"Iterator của ArrayList/HashMap fail-fast: lưu expectedModCount lúc tạo, so với modCount ở mỗi next(); khác nhau thì ném CME. CME xảy ra cả trong một thread nếu sửa trong for-each, và vì kiểm tra nằm ở next() nên có thể sai mà không nổ nếu phần tử xoá là cuối cùng. Để xoá khi duyệt, tôi dùng removeIf hoặc iterator.remove, không dùng list.remove trong for-each. Với đa luồng, fail-fast không phải đồng bộ; tôi chọn CopyOnWriteArrayList cho đọc nhiều ghi ít, hoặc ConcurrentHashMap weakly consistent, hoặc snapshot trước khi duyệt."

> Senior tip: Thấy for-each kèm collection.remove bên trong là red flag trong code review. Với danh sách lớn, removeIf hiệu quả hơn vì xoá tại chỗ, tránh cấp phát list mới và tránh O(n²) của remove(i) lặp.

### Liên hệ phỏng vấn
Câu hay hỏi: "Đoạn này có ném CME không?" (so modCount với expectedModCount, nhớ chỉ next() kiểm tra), "Xoá phần tử khi đang lặp thế nào?" (removeIf / iterator.remove), "Fail-fast khác snapshot và weakly consistent ra sao?", "Vì sao iterator.remove bắt buộc sau next()?". Hai bài tập dưới đây bắt bạn **tự cài** một danh sách fail-fast với modCount và một log dùng snapshot, để hiểu tận gốc.`,
    exercises: [
      {
        title: 'Tự cài FailFastList: modCount và iterator đúng hợp đồng',
        prompt: `Hoàn thiện {{FailFastList<E>}} mô phỏng đúng cơ chế fail-fast của {{ArrayList}}:
- {{add(e)}}: thêm vào cuối, tăng {{modCount}}.
- {{set(index, e)}}: thay phần tử, trả về giá trị cũ; **không** đổi {{modCount}}.
- {{get(index)}}: trả phần tử tại chỉ số; {{size()}}: số phần tử; {{toArray()}}: bản sao mảng tại thời điểm gọi (snapshot).
- {{iterator()}}: iterator có {{expectedModCount}} chép từ {{modCount}} lúc tạo; {{hasNext}}/{{next}} ném {{ConcurrentModificationException}} nếu {{modCount}} đã đổi; {{next}} ném {{NoSuchElementException}} khi cạn; {{remove}} chỉ hợp lệ sau {{next}}, xoá đúng phần tử vừa trả, cập nhật {{expectedModCount = modCount}}; gọi sai thời điểm ném {{IllegalStateException}}.
Dùng mảng {{Object[]}} làm kho, tự grow khi đầy.`,
        starter: `class FailFastList<E> implements Iterable<E> {
    FailFastList() {
        throw new UnsupportedOperationException("TODO");
    }

    void add(E e) {
        throw new UnsupportedOperationException("TODO");
    }

    E set(int index, E e) {
        throw new UnsupportedOperationException("TODO");
    }

    E get(int index) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    Object[] toArray() {
        throw new UnsupportedOperationException("TODO");
    }

    public Iterator<E> iterator() {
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
        check("add during for-each throws CME", () -> {
            FailFastList<Integer> list = new FailFastList<>();
            list.add(1); list.add(2);
            try {
                for (Integer x : list) { list.add(99); }
                throw new AssertionError("phải ném ConcurrentModificationException");
            } catch (ConcurrentModificationException expected) { }
        });
        check("set during iteration does not throw", () -> {
            FailFastList<String> list = new FailFastList<>();
            list.add("a"); list.add("b"); list.add("c");
            for (String s : list) { list.set(0, "X"); }
            eq("X", list.get(0));
            eq(3, list.size());
        });
        check("iterator.remove removes the right element", () -> {
            FailFastList<String> list = new FailFastList<>();
            list.add("a"); list.add("b"); list.add("c"); list.add("d");
            Iterator<String> it = list.iterator();
            while (it.hasNext()) if (it.next().equals("b")) it.remove();
            eq(3, list.size());
            eq("a", list.get(0)); eq("c", list.get(1)); eq("d", list.get(2));
        });
        check("remove before next and double remove throw IllegalStateException", () -> {
            FailFastList<String> list = new FailFastList<>();
            list.add("a"); list.add("b");
            Iterator<String> it = list.iterator();
            try { it.remove(); throw new AssertionError("remove trước next phải ném IllegalStateException"); }
            catch (IllegalStateException expected) { }
            it.next(); it.remove();
            try { it.remove(); throw new AssertionError("remove hai lần phải ném IllegalStateException"); }
            catch (IllegalStateException expected) { }
        });
        check("next past the end throws NoSuchElementException", () -> {
            FailFastList<String> list = new FailFastList<>();
            list.add("a");
            Iterator<String> it = list.iterator();
            it.next();
            try { it.next(); throw new AssertionError("next khi cạn phải ném NoSuchElementException"); }
            catch (NoSuchElementException expected) { }
        });
        check("toArray is a snapshot unaffected by later add", () -> {
            FailFastList<String> list = new FailFastList<>();
            list.add("a"); list.add("b"); list.add("c");
            Object[] snap = list.toArray();
            list.add("d");
            eq(3, snap.length);
            eq("a", snap[0]); eq("b", snap[1]); eq("c", snap[2]);
            eq(4, list.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class FailFastList<E> implements Iterable<E> {
    private Object[] data = new Object[4];
    private int size;
    private int modCount;

    FailFastList() {
    }

    private void grow() {
        if (size < data.length) return;
        data = Arrays.copyOf(data, data.length == 0 ? 4 : data.length * 2);
    }

    void add(E e) {
        grow();
        data[size++] = e;
        modCount++;
    }

    @SuppressWarnings("unchecked")
    E get(int index) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException("" + index);
        return (E) data[index];
    }

    @SuppressWarnings("unchecked")
    E set(int index, E e) {
        if (index < 0 || index >= size) throw new IndexOutOfBoundsException("" + index);
        E old = (E) data[index];
        data[index] = e;
        return old;                                  // set KHÔNG đổi modCount
    }

    int size() {
        return size;
    }

    Object[] toArray() {
        return Arrays.copyOf(data, size);            // snapshot tại thời điểm gọi
    }

    public Iterator<E> iterator() {
        return new Iterator<E>() {
            private int cursor = 0;
            private int expectedModCount = modCount;
            private int last = -1;                   // chỉ số phần tử next() vừa trả

            public boolean hasNext() {
                if (modCount != expectedModCount) throw new ConcurrentModificationException();
                return cursor < size;
            }

            @SuppressWarnings("unchecked")
            public E next() {
                if (!hasNext()) throw new NoSuchElementException();
                last = cursor;
                return (E) data[cursor++];
            }

            public void remove() {
                if (last < 0) throw new IllegalStateException("remove truoc next");
                if (modCount != expectedModCount) throw new ConcurrentModificationException();
                int moved = size - last - 1;
                if (moved > 0) System.arraycopy(data, last + 1, data, last, moved); // dồn trái
                data[--size] = null;                 // cho GC thu hồi
                cursor = last;                       // phần tử kế vừa dịch về last
                last = -1;
                modCount++;
                expectedModCount = modCount;         // iterator tự đồng bộ để không tự ném CME
            }
        };
    }
}`,
        hints: [
          'Giữ ba field: {{Object[] data}}, {{int size}}, {{int modCount}}. {{add}} tăng modCount; {{set}} thì không.',
          'Trong iterator: {{expectedModCount}} chép từ {{modCount}} lúc tạo; {{hasNext}}/{{next}} so sánh và ném {{ConcurrentModificationException}} nếu lệch.',
          '{{remove}}: kiểm tra {{last < 0}} (chưa next hoặc đã remove) thì ném {{IllegalStateException}}; dồn mảng bằng {{System.arraycopy}}, rồi {{modCount++; expectedModCount = modCount;}}.',
        ],
        explain: `Toàn bộ cơ chế fail-fast nằm ở một dòng: {{if (modCount != expectedModCount) throw new ConcurrentModificationException();}}. {{add}}/{{remove}} làm {{modCount}} nhảy; {{set}} thì không, nên set trong for-each an toàn. {{iterator.remove}} cập nhật cả {{expectedModCount}} nên không tự ném.

Vì sao "chỉ số thuận + remove(i)" nguy hiểm: sau {{remove(i)}} phần tử kế dịch về {{i}}, vòng {{i++}} bỏ qua nó; nếu phần tử cần xoá ở cuối thì vòng lặp kết thúc mà không exception nào — đúng kiểu bug "test xanh, production nổ".

Lỗi hay gặp khi tự viết:
- {{remove}} quên đặt {{last = -1}}: gọi {{remove}} hai lần không ném {{IllegalStateException}}.
- {{remove}} quên cập nhật {{expectedModCount}}: chính iterator ném CME ở bước sau dù bạn xoá hợp lệ.
- {{hasNext}} không idempotent (ví dụ đọc trước một phần tử rồi "ăn" mất): gọi hai lần là mất dữ liệu.`,
      },
      {
        title: 'Log dùng snapshot: append và chụp bản không đổi',
        prompt: `Viết {{SnapshotLog}} lưu các dòng log theo thứ tự:
- {{append(line)}}: thêm một dòng vào cuối.
- {{snapshot()}}: trả về **bản sao bất biến** ({{List.copyOf}}) của các dòng tại thời điểm gọi; thay đổi log sau đó không ảnh hưởng bản đã chụp, và không sửa được bản đã chụp.
- {{size()}}: số dòng hiện có.`,
        starter: `class SnapshotLog {
    SnapshotLog() {
        throw new UnsupportedOperationException("TODO");
    }

    void append(String line) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> snapshot() {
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
    public static void main(String[] args) {
        check("snapshot is independent of later appends", () -> {
            SnapshotLog log = new SnapshotLog();
            log.append("a"); log.append("b");
            List<String> snap = log.snapshot();
            log.append("c");
            eq(List.of("a", "b"), snap);
            eq(3, log.size());
        });
        check("snapshot is unmodifiable", () -> {
            SnapshotLog log = new SnapshotLog();
            log.append("a");
            List<String> snap = log.snapshot();
            try { snap.add("x"); throw new AssertionError("snapshot phải bất biến"); }
            catch (UnsupportedOperationException expected) { }
        });
        check("two snapshots capture different moments", () -> {
            SnapshotLog log = new SnapshotLog();
            log.append("a");
            List<String> first = log.snapshot();
            log.append("b");
            List<String> second = log.snapshot();
            eq(List.of("a"), first);
            eq(List.of("a", "b"), second);
            eq(2, log.size());
        });
        check("empty log snapshot is empty", () -> {
            SnapshotLog log = new SnapshotLog();
            eq(List.of(), log.snapshot());
            eq(0, log.size());
        });
        check("many appends keep order", () -> {
            SnapshotLog log = new SnapshotLog();
            for (int i = 0; i < 1000; i++) log.append("line-" + i);
            List<String> snap = log.snapshot();
            eq(1000, snap.size());
            eq("line-0", snap.get(0));
            eq("line-999", snap.get(999));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class SnapshotLog {
    private final List<String> lines = new ArrayList<>();

    SnapshotLog() {
    }

    void append(String line) {
        lines.add(line);
    }

    List<String> snapshot() {
        return List.copyOf(lines);                   // bản sao bất biến tại thời điểm gọi
    }

    int size() {
        return lines.size();
    }
}`,
        hints: [
          'Kho lưu bằng {{ArrayList<String>}}; {{append}} chỉ {{add}} vào cuối.',
          '{{snapshot}}: {{List.copyOf(lines)}} tạo bản sao bất biến, tách khỏi log gốc.',
        ],
        explain: `{{List.copyOf}} chép các phần tử vào một danh sách mới và đánh dấu bất biến. Vì bản chụp là bản sao, append sau đó không làm đổi nó; và vì bất biến, caller không sửa được — đúng tinh thần "snapshot" của {{CopyOnWriteArrayList}}: iterator duyệt trên ảnh chụp tại thời điểm tạo, không ném {{ConcurrentModificationException}}.

Lỗi hay gặp:
- Trả thẳng {{lines}} (hoặc {{new ArrayList<>(lines)}}) rồi caller sửa: log gốc bị thay đổi ngoài ý muốn. {{List.copyOf}} chặn điều đó.
- Dùng {{Collections.unmodifiableList(lines)}}: đây chỉ là view bọc ngoài, vẫn nhìn thấy thay đổi của log gốc — không phải snapshot. Muốn snapshot phải chép hẳn.`,
      },
    ],
    check: [
      {
        q: 'Vòng lặp {{for (String k : map.keySet()) if (bad(k)) map.remove(k);}} trên {{HashMap}} 3 khóa. Điều gì đúng nhất?',
        options: ['Luôn ném {{ConcurrentModificationException}} ngay lần xoá đầu', 'Có thể chạy trọn vẹn nếu khóa bị xoá là khóa cuối cùng được duyệt; có thêm phần tử đứng sau thì mới ném CME', 'Không bao giờ ném CME vì {{HashMap}} thread-safe với for-each', 'Luôn để lại entry đã bị xoá một nửa'],
        answer: 1,
        explain: `Kiểm tra {{modCount != expectedModCount}} nằm trong {{next()}}/{{hasNext}} của iterator, không nằm trong {{map.remove}}. Nếu không còn phần tử nào để bước tới, vòng lặp kết thúc bình thường và code trông như đúng. CME không phải bảo chứng cho tính đúng đắn, và HashMap không thread-safe; cách sửa là {{Iterator.remove}} hoặc {{entrySet().removeIf}}.`,
      },
      {
        q: 'Trong lúc lặp {{List}} bằng for-each, thao tác nào **không** đổi {{modCount}} (nên không gây CME)?',
        options: ['{{list.add(e)}}', '{{list.remove(o)}}', '{{list.set(i, x)}}', '{{list.clear()}}'],
        answer: 2,
        explain: `{{set}} chỉ thay giá trị tại một ô có sẵn, số phần tử không đổi nên {{modCount}} đứng yên. {{add}}, {{remove}}, {{clear}} là thay đổi cấu trúc; {{add}}/{{remove}} còn làm iterator đang sống ném CME ở bước kế. Muốn chèn khi đang lặp thì dùng {{ListIterator.add}}.`,
      },
      {
        q: 'Iterator của {{ConcurrentHashMap}} khác iterator của {{HashMap}} thế nào khi có thread khác ghi?',
        options: ['Cả hai đều ném CME, chỉ khác mức thường xuyên', '{{ConcurrentHashMap}} là weakly consistent: không ném CME, có thể thấy hoặc không thấy ghi đồng thời; iterator {{HashMap}} fail-fast và hành vi khi ghi cạnh tranh là không xác định', '{{ConcurrentHashMap}} luôn thấy mọi ghi nên an toàn tuyệt đối', 'Iterator {{ConcurrentHashMap}} tạo bản copy toàn bộ map'],
        answer: 1,
        explain: `Weakly consistent nghĩa là không exception, không trùng phần tử, nhưng không cam kết thấy hết thay đổi đồng thời. Bản copy toàn bộ là {{CopyOnWriteArrayList}} (mỗi lần **ghi** mới copy). {{HashMap}} không thiết kế cho ghi cạnh tranh: CME chỉ là triệu chứng may mà có.`,
      },
    ],
    related: ['collections-004', 'collections-024', 'collections-029'],
    tags: ['Iterator', 'ConcurrentModificationException', 'modCount', 'fail-fast', 'snapshot', 'removeIf'],
  },
  {
    id: 'lesson-collections-019',
    track: 'collections',
    order: 19,
    title: 'Map view và danh sách cố kích thước: xoá qua entrySet/keySet, List.of và Arrays.asList',
    level: 'mid',
    minutes: 25,
    goals: [
      'Nêu được entrySet/keySet/values là view của map: sửa qua view ảnh hưởng ngay bản gốc',
      'Biết dùng entrySet.removeIf và iterator.remove để xoá khi duyệt mà không ném ConcurrentModificationException',
      'Phân biệt List.of/Arrays.asList (kích thước cố định) với ArrayList có thể thay đổi, và subMap ranh giới ném IllegalArgumentException',
    ],
    body: `### Map view: cửa sổ nhìn vào bản gốc
Các method {{entrySet()}}, {{keySet()}} và {{values()}} của {{Map}} trả về **view** (cửa sổ) nhìn vào bản đồ gốc, không phải bản sao. Thêm/sửa/xoá qua view đều tác động ngay bản gốc, và ngược lại:

~~~flow
title: Map view là cửa sổ vào bản gốc
dir: TB
goc[(HashMap gốc)] -> view[entrySet / keySet / values]
view -> sua[Sửa qua view: removeIf, remove]
sua -> goc: bản gốc đổi theo
goc -> hien[View thấy ngay thay đổi]: put trên bản gốc
hien -> view: dữ liệu mới nhất
~~~
Sửa qua view hay sửa trực tiếp trên bản gốc đều thấy ở cả hai phía, vì view chỉ là cửa sổ trỏ vào cùng một dữ liệu.

- {{map.entrySet().removeIf(e -> e.getValue().isExpired())}}: xoá các entry thoả điều kiện, bản gốc bị thu nhỏ.
- {{map.keySet().remove("user-1")}}: xoá entry có key "user-1" khỏi bản gốc.
- {{map.values().removeIf(v -> v == null)}}: xoá entry có value null.
- {{map.put("x", 1)}}: thêm/sửa trực tiếp trên bản gốc.

~~~java
Map<String, Integer> cart = new HashMap<>();
cart.put("VCB", 10); cart.put("TCB", 20);
cart.entrySet().removeIf(e -> e.getValue() < 15);   // xoá VCB khỏi cart gốc
// cart bây giờ chỉ còn {TCB=20}
cart.keySet().remove("TCB");                        // cart thành rỗng
~~~

**Bẫy quan trọng:** view không hỗ trợ thao tác sẽ làm thay đổi cấu trúc nếu bản gốc không hỗ trợ. Với {{Map.of}} hay {{Map.copyOf}} (bất biến), gọi {{entrySet().add}} ném {{UnsupportedOperationException}}. Với view của TreeMap, thêm key nằm ngoài ranh giới (qua {{subMap}}/{{headMap}}/{{tailMap}}) ném {{IllegalArgumentException}}.

### Xoá khi duyệt mà không ném CME
Vòng for-each kèm {{map.remove(key)}} ném {{ConcurrentModificationException}} vì iterator fail-fast phát hiện {{modCount}} đổi. Cách đúng:

~~~java
// SAI: ném ConcurrentModificationException
for (String u : sessions.keySet()) {
    if (inactive(u)) sessions.remove(u);
}

// ĐÚNG 1: entrySet.removeIf (ngắn gọn, JDK 8+)
sessions.entrySet().removeIf(e -> inactive(e.getKey()));

// ĐÚNG 2: iterator.remove (khi cần logic phức tạp hơn)
Iterator<Map.Entry<String, Session>> it = sessions.entrySet().iterator();
while (it.hasNext()) {
    Map.Entry<String, Session> e = it.next();
    if (inactive(e.getKey())) it.remove();
}
~~~

{{removeIf}} và {{iterator.remove}} đều cập nhật {{expectedModCount}} của iterator nội bộ, nên không ném CME. Chú ý: {{keySet().removeIf}} cũng hoạt động tương tự.

### Danh sách cố kích thước: List.of và Arrays.asList
{{List.of(a, b, c)}} (Java 9+) và {{Arrays.asList(a, b, c)}} tạo danh sách **không thể thay đổi kích thước**:

- {{List.of}}: bất biến hoàn toàn — {{add}}, {{remove}}, {{set}} đều ném {{UnsupportedOperationException}}, và cấm null.
- {{Arrays.asList}}: không cho {{add}}/{{remove}} (ném {{UnsupportedOperationException}}), nhưng {{set}} được phép và thay đổi mảng gốc bọc bên trong. Còn cho null.

~~~java
List<String> fixed = List.of("a", "b");   // bất biến
fixed.add("c");                           // UnsupportedOperationException
fixed.set(0, "x");                        // UnsupportedOperationException

List<String> fixed2 = Arrays.asList("a", "b");  // cố kích thước
fixed2.set(0, "x");                         // OK: thay "a" thành "x", mảng gốc đổi theo
fixed2.add("c");                          // UnsupportedOperationException
~~~

Không chộn trộn với {{new ArrayList<>(List.of(...))}}: đó là bản sao **có thể thay đổi**. Nếu cần danh sách chỉ đọc nhưng có thể wrapper lại, dùng {{Collections.unmodifiableList}} (chỉ chặn ghi qua view, bản gốc vẫn đổi được nếu còn tham chiếu) — khác {{List.of}} là bản sao thực sự.

### subMap ranh giới
TreeMap cung cấp {{subMap}}, {{headMap}}, {{tailMap}} dưới dạng view. Thêm key nằm ngoài khoảng được khai báo ném {{IllegalArgumentException}} ngay lập tức, bảo vệ tính toàn vẹn của khoảng:

~~~java
NavigableMap<Integer, String> byHour = new TreeMap<>();
byHour.put(9, "sang"); byHour.put(12, "trua"); byHour.put(18, "chieu");
NavigableMap<Integer, String> window = byHour.subMap(9, true, 18, false);   // [9, 18)
window.put(20, "toi");   // IllegalArgumentException: 20 nằm ngoài [9, 18)
~~~

View vẫn là cửa sổ vào bản gốc: xoá qua {{window}} cũng xoá khỏi {{byHour}}.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "entrySet.removeIf có ảnh hưởng map gốc không?" (có, view là bản gốc), "List.of và Arrays.asList khác nhau ở chỗ nào?" (List.of bất biến hoàn toàn cấm null, Arrays.asList cố kích thước cho phép set và null), "Vòng for-each xóa phần tử map ném CME không?" (có, dùng removeIf/iterator.remove), và "subMap thêm key ngoài khoảng ra sao?" (IllegalArgumentException). Hai bài tập dưới đây bắt bạn thực hành view xoá và danh sách cố kích thước.`,
    exercises: [
      {
        title: 'Cửa hàng chính sách cố kích thước bằng List.of',
        prompt: `Viết {{FixedSizePolicyStore}} lưu danh sách chính sách ({{String}}) với kích thước cố định được xác định khi tạo:

- Constructor nhận {{String... initial}} và lưu bằng {{List.of(initial)}} (bất biến, cố kích thước).
- {{add(policy)}}: cố thêm chính sách. Vì danh sách cố kích thước, phải ném {{UnsupportedOperationException}}.
- {{remove(policy)}}: cố xoá chính sách. Phải ném {{UnsupportedOperationException}}.
- {{set(index, policy)}}: cố thay giá trị tại chỉ số. Phải ném {{UnsupportedOperationException}}.
- {{list()}}: trả về danh sách gốc (bản tham chiếu đến {{List.of}} đã lưu).

Starter đang dùng {{ArrayList}} sao chép (có thể thay đổi), nên các method ghi không ném exception — test sẽ thất bại.`,
        starter: `class FixedSizePolicyStore {
    private final List<String> policies;

    FixedSizePolicyStore(String... initial) {
        this.policies = new ArrayList<>(List.of(initial));   // SAO CHÉP MUTABLE: sai
    }

    boolean add(String policy) {
        policies.add(policy);        // không ném, vi phạm cố kích thước
        return true;
    }

    boolean remove(String policy) {
        return policies.remove(policy);
    }

    String set(int index, String policy) {
        return policies.set(index, policy);
    }

    List<String> list() {
        return policies;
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
    static void throwsUoe(Runnable r) {
        try { r.run(); } catch (UnsupportedOperationException e) { return; }
        throw new AssertionError("phải ném UnsupportedOperationException");
    }
    public static void main(String[] args) {
        FixedSizePolicyStore store = new FixedSizePolicyStore("a", "b");
        check("khoi tao luu danh sach ban dau", () -> eq(List.of("a", "b"), store.list()));
        check("add nem UnsupportedOperationException", () -> throwsUoe(() -> store.add("c")));
        check("danh sach khong doi sau add that bai", () -> eq(List.of("a", "b"), store.list()));
        check("remove nem UnsupportedOperationException", () -> throwsUoe(() -> store.remove("a")));
        check("set nem UnsupportedOperationException", () -> throwsUoe(() -> store.set(0, "x")));
        check("store rong cung co kich thuoc co dinh", () -> {
            FixedSizePolicyStore empty = new FixedSizePolicyStore();
            throwsUoe(() -> empty.add("x"));
            eq(List.of(), empty.list());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class FixedSizePolicyStore {
    private final List<String> policies;

    FixedSizePolicyStore(String... initial) {
        this.policies = List.of(initial);   // bat bien, co kich thuoc co dinh
    }

    boolean add(String policy) {
        return policies.add(policy);   // List.of nem UnsupportedOperationException
    }

    boolean remove(String policy) {
        return policies.remove(policy); // List.of nem UnsupportedOperationException
    }

    String set(int index, String policy) {
        return policies.set(index, policy); // List.of nem UnsupportedOperationException
    }

    List<String> list() {
        return policies;
    }
}`,
        hints: [
          'Luu bang {{List.of(initial)}}: danh sach bat bien, {{add}}/{{remove}}/{{set}} tu nem {{UnsupportedOperationException}}.',
          'Khong dung {{new ArrayList<>(...)}}: do la ban sao co the thay doi.',
        ],
        explain: `{{List.of}} tao danh sach bat bien: bat ky thao tac thay doi kich thuc hoac gan phan tu deu nem {{UnsupportedOperationException}}. Starter sai vi sao chep sang {{ArrayList}} (mutable), nen {{add}} thuc hien thanh cong va khong nem exception — vi pham yeu cau "co kich thuoc co dinh". Tham chieu tra ve boi {{list()}} van la danh sach {{List.of}} bat bien, caller khong the sua duoc.

Loi hay gap: nghĩ {{Arrays.asList}} cung bat bien hoan toan. {{Arrays.asList}} cam {{add}}/{{remove}} nhung cho phep {{set}} va cam null (con {{List.of}} cam ca {{set}} va null).`,
      },
      {
        title: 'Duyet phien het han qua Map view khong nem CME',
        prompt: `Viet {{SessionCleanup}} duyet cac phien dang nhap het han tu {{Map<String, Set<String>>}} (userId → tap sessionId):

- {{expireUsers(map, predicate)}}: xoá toan bo entry cua cac user thoa {{predicate}} bang {{entrySet().removeIf}}. Phai tac nguc ngay ban do goc (khong tao map moi).
- {{expireSession(map, userId, sessionId)}}: xoá mot sessionId khoi tap cua user. Neu user khong con session nao thi xoá luon key user khoi ban goc (tranh rong rot bo nho).
- {{remaining(map)}}: tra ve ban sao cua ban do hien tai ({{new HashMap<>(map)}}) de caller kiem tra.

Starter dang tao ban moi roi tra ve, khong thay doi ban goc — test phat hien ban goc van giu cac entry het han.`,
        starter: `class SessionCleanup {
    boolean expireUsers(Map<String, Set<String>> map, Predicate<String> predicate) {
        Map<String, Set<String>> copy = new HashMap<>(map);   // SAI: lam tren ban sao
        copy.entrySet().removeIf(e -> predicate.test(e.getKey()));
        return false;
    }

    boolean expireSession(Map<String, Set<String>> map, String userId, String sessionId) {
        Set<String> sessions = map.get(userId);
        if (sessions == null) return false;
        boolean removed = sessions.remove(sessionId);
        return removed;
    }

    Map<String, Set<String>> remaining(Map<String, Set<String>> map) {
        return new HashMap<>(map);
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
        SessionCleanup c = new SessionCleanup();
        check("expireUsers tac dong ban goc", () -> {
            Map<String, Set<String>> map = new HashMap<>();
            map.put("u1", new HashSet<>(List.of("s1", "s2")));
            map.put("u2", new HashSet<>(List.of("s3")));
            c.expireUsers(map, u -> u.equals("u1"));
            eq(false, map.containsKey("u1"));
            eq(true, map.containsKey("u2"));
            eq(1, map.size());
        });
        check("expireSession xoa session va key user khi rong", () -> {
            Map<String, Set<String>> map = new HashMap<>();
            map.put("u1", new HashSet<>(List.of("s1")));
            eq(true, c.expireSession(map, "u1", "s1"));
            eq(false, map.containsKey("u1"));
            eq(0, map.size());
        });
        check("expireSession session khong ton tai", () -> {
            Map<String, Set<String>> map = new HashMap<>();
            map.put("u1", new HashSet<>(List.of("s1")));
            eq(false, c.expireSession(map, "u1", "s999"));
            eq(true, map.containsKey("u1"));
        });
        check("remaining la ban sao doc lap", () -> {
            Map<String, Set<String>> map = new HashMap<>();
            map.put("u1", new HashSet<>(List.of("s1")));
            Map<String, Set<String>> snap = c.remaining(map);
            map.put("u2", new HashSet<>(List.of("s2")));
            eq(1, snap.size());
            eq(2, map.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class SessionCleanup {
    boolean expireUsers(Map<String, Set<String>> map, Predicate<String> predicate) {
        return map.entrySet().removeIf(e -> predicate.test(e.getKey()));   // tac dong ban goc
    }

    boolean expireSession(Map<String, Set<String>> map, String userId, String sessionId) {
        Set<String> sessions = map.get(userId);
        if (sessions == null) return false;
        boolean removed = sessions.remove(sessionId);
        if (removed && sessions.isEmpty()) map.remove(userId);   // tranh set rong rot bo nho
        return removed;
    }

    Map<String, Set<String>> remaining(Map<String, Set<String>> map) {
        return new HashMap<>(map);   // ban sao doc lap
    }
}`,
        hints: [
          'Dung {{map.entrySet().removeIf(e -> predicate.test(e.getKey()))}}: view entrySet la ban goc, removeIf cap nhat ban do.',
          'Sau xoa session, neu tap rong thi {{map.remove(userId)}} de khong de lai key mang set rong.',
          '{{remaining}} phai tra {{new HashMap<>(map)}} (ban sao), khong tra thuc ban do goc.',
        ],
        explain: `{{entrySet()}} la view cua ban do goc: {{removeIf}} xoa entry truc tiep tren map, nen ban goc bi thu nho. Starter sai vi lam tren ban sao {{HashMap<>(map)}} roi tra false, ban goc khong doi. Luu nut iterator tren entrySet trong luc removeIf se nem CME, nen dung removeIf thay vi for-each kem remove. Việc xoá key user khi tap session rong tranh rot bo nho do so luong key khong kiem soat tang len.

Loi hay gap: dung for-each tren {{keySet()}} roi {{map.remove}} nem {{ConcurrentModificationException}}. Dung {{entrySet().removeIf}} hoac {{iterator.remove}} la dung.`,
      },
    ],
    check: [
      {
        q: '{{List.of("a", "b")}} sau do goi {{add("c")}}. Ket qua?',
        options: ['["a", "b", "c"]', 'Nem {{UnsupportedOperationException}}', '["a", "b"] khong doi va khong nem', 'Loi bien dich'],
        answer: 1,
        explain: `{{List.of}} tao danh sach bat bien; {{add}} nem {{UnsupportedOperationException}} ngay. Danh sach khong doi.`,
      },
      {
        q: '{{Arrays.asList("a", "b")}} sau do goi {{set(0, "x")}} roi {{add("c")}}. Ket qua?',
        options: ['["x", "b"] roi nem {{UnsupportedOperationException}} tai add', '["a", "b", "c"]', 'Nem {{UnsupportedOperationException}} tai set', '["x", "b", "c"]'],
        answer: 0,
        explain: `{{Arrays.asList}} co kich thuoc co dinh: {{set}} duoc phep va thay mang goc, {{add}} nem {{UnsupportedOperationException}}. Ket qua ["x", "b"], add nem.`,
      },
      {
        q: 'Vong lap {{for (String u : map.keySet()) if (old(u)) map.remove(u);}} tren {{HashMap}}. Dieu gi xay ra?',
        options: ['Luon nem {{ConcurrentModificationException}}', 'Co the chay tron neu key bi xoa la phan tu cuoi cung duoc duyet, khong nem gi', 'Khong bao gi nem CME vi HashMap thread-safe', 'Bi xoa nua entry'],
        answer: 1,
        explain: `Kiem tra {{modCount}} nam trong {{next()}} cua iterator; neu khong con phan tu de buoc toi thi vong lap ket thuc binh thuong. Cach dung la {{keySet().removeIf}} hoac {{iterator.remove}}.`,
      },
      {
        q: 'TreeMap {{subMap(9, true, 18, false)}} roi goi {{put(20, "x")}}. Ket qua?',
        options: ['Them 20 thanh cong', 'Nem {{IllegalArgumentException}} vi 20 nam ngoai [9, 18)', 'Tu dich 20 ve 18', 'Nem {{ConcurrentModificationException}}'],
        answer: 1,
        explain: `subMap la view ranh gio [9, 18); them key ngoai khoang nem {{IllegalArgumentException}} ngay de bao ve toan van cua khoang.`,
      },
    ],
    related: ['collections-004', 'collections-013', 'collections-001'],
    tags: ['Map view', 'removeIf', 'List.of', 'Arrays.asList', 'subMap'],
  },
  {
    id: 'lesson-collections-020',
    track: 'collections',
    order: 20,
    title: 'WeakHashMap va IdentityHashMap: cache theo tham chieu yeu va so sanh danh tinh',
    level: 'senior',
    minutes: 25,
    goals: [
      'Giai thich duoc WeakHashMap key la WeakReference: entry bi mat khi key khong con strong reference, khong thread-safe',
      'Biet IdentityHashMap dung == thay vi equals/hashCode, phu hop duyet do thi va proxy',
      'Phan biet weak key va weak value, va tai sao WeakHashMap khong tu don ngay lap tuc',
    ],
    body: `### WeakHashMap: key là tham chiếu yếu
{{WeakHashMap}} là một {{Map}} mà key được bỏ trong {{WeakReference}}. Khi một key không còn strong reference ở bất cứ đâu ngoài chính map, GC sẽ xóa weak reference => entry bị loại bỏ ở lần truy cập kế tiếp (hoặc trong {{expungeStaleEntries}}).

~~~flow
title: WeakHashMap: khi nào entry biến mất?
dir: TB
key[Key của entry] -> strong{Còn strong ref ở nơi khác?}
strong -> alive[Entry còn sống]: còn
strong -> gc[GC dọn WeakReference]: không còn
gc -> next[Lần truy cập kế tiếp]: dọn entry cũ
next -> gone((Entry tự biến mất))
~~~
Entry không luôn biến mất ngay: chỉ khi GC đã dọn weak reference và map được truy cập để dọn entry cũ.

~~~java
Map<Class<?>, Meta> cache = new WeakHashMap<>();
Meta getMeta(Class<?> clazz) {
    return cache.computeIfAbsent(clazz, Meta::new);
}
~~~

- Entry: key gói trong {{WeakReference}}, value giữ **strong reference**.
- GC chỉ xóa key khi không còn strong reference khác. **Không tự dọn ngay lập tức**: entry cụ thể vẫn được {{size()}} tính cho đến khi bản tin được dọn.
- Value **không** weak. Nếu value giữ strong reference ngược về key, key sẽ không bao gi bị GC (vòng tham chiếu strong).
- {{null}} key và {{null}} value đều được phép.
- Không thread-safe.

Use case điển hình: lưu metadata cho {{Class}} (ví dụ annotation, thông tin reflection). Khi {{ClassLoader}} unload class, key mất strong reference => entry tự biến mất, tránh rớt bộ nhớ metaspace.

### IdentityHashMap: so sánh theo danh tính
{{IdentityHashMap}} dùng {{==}} (danh tính/object identity) thay vì {{equals}}/{{hashCode}} để định danh key. Hai object khác nhau dù có nội dung giống hệt nhau vẫn là hai key khác.

~~~java
Map<LabeledNode, String> byContent = new HashMap<>();
byContent.put(new LabeledNode("A"), "một");   // a1
byContent.put(new LabeledNode("A"), "hai");   // a2 có equals bằng a1 -> ghi đè
// byContent.size() == 1

Map<LabeledNode, String> byIdentity = new IdentityHashMap<>();
byIdentity.put(new LabeledNode("A"), "một");
byIdentity.put(new LabeledNode("A"), "hai");
// byIdentity.size() == 2 (hai key khác nhau theo ==)
~~~

Use case: duyệt đồ thị (tránh hai nút "bằng theo nội dung" bị coi là một), proxy, mock framework, và bất cứ nơi đâu cần phân biệt object theo địa chỉ bộ nhớ thay vì giá trị. Không thread-safe.

### Weak key vs weak value
- WeakHashMap chỉ làm **key** yếu. Value còn strong => nếu value chứa strong reference ngược về key, key không bao gi bị GC.
- Muốn cả hai yếu thì cần tự quản lý {{WeakReference}} cho value (ví dụ giá trị là {{WeakReference<Dữ liệu lớn>}}).

### Ví điều thực
Một container DI lưu metadata Reflection cho hàng nghìn {{Class}}. Dùng {{HashMap}} thì metadata tồn vin viien cùng container, ngay khi class đã bị unload => rớt bộ nhớ metaspace. Dùng {{WeakHashMap<Class<?>, Meta>>}} thì khi class không còn được dùng ở đâu khác, entry tự biến mất ở lần truy cập kế. Cảnh báo: nếu {{Meta}} giữ strong reference ngược về {{Class}}, key sẽ không bao gi bị thu gom — phải kiểm tra cả hai chiều.

### Trả lời mẫu khi pham vấn
"WeakHashMap là map có key là weak reference: khi key không còn strong reference ở nơi khác, GC sẽ xóa entry, rất hợp cache metadata cho Class để tránh rớt metaspace khi ClassLoader unload. Nhược điểm là không tự dọn ngay, size có thể chưa chính xác, và value không phải weak nên việc value giữ strong ref về key sẽ chắn GC. IdentityHashMap dùng == thay vì equals/hashCode, dùng cần phân biệt hai object có nội dung giống nhau, ví dụ duyệt đồ thị. Cả hai không thread-safe."

> Senior tip: WeakHashMap giải thích rớt bộ nhớ do key, không phải do value. Nếu value là object lớn và giữ strong reference ngược về key, bạn vẫn rớt bộ nhớ — hiếm kiểm tra cả hai chiều hoặc dùng WeakReference cho value cũng. IdentityHashMap chỉ dùng khi thực cần so sánh theo địa chỉ, đừng dùng làm "HashMap nhanh hơn" vì mục đích khác nhau.

### Liet he pham vấn
Câu hay hỏi: "WeakHashMap tự xóa entry ngay khi key không còn được tham chiếu không?" (không, chỉ khi GC chạy và khi truy cập/expunge), "Value trong WeakHashMap có yếu không?" (không, chỉ key yếu), "IdentityHashMap khác HashMap ở điểm nào khi class đã override equals?" (HashMap dùng equals, IdentityHashMap dùng ==, nên hai object nội dung giống nhau là 1 key trong HashMap nhưng 2 key trong IdentityHashMap), "Cả hai có thread-safe không?" (không). Hai bài tập dưới đây bắt bạn viết IdentityHashMap cho đồ thị và WeakHashMap cho cache cơ bản.`,
    exercises: [
      {
        title: 'Duyet do thi bang IdentityHashMap de phan biet nut cung noi dung',
        prompt: `Viet {{IdentityGraphTraversal}} dem so nut **khac nhau theo danh tinh** co the den duoc tu mot nut bat dau, trong mot do thi huong co cac nut {{LabeledNode}}:

- {{LabeledNode}} co field {{label}} va override {{equals}}/{{hashCode}} theo {{label}} (hai nut cung nhan duoc HashMap coi la bang).
- {{countReachable(Node start)}}: duyet BFS/DFS, dung {{IdentityHashMap<Node, Boolean>}} lam tap visited de **khong gop** hai nut khac nhau du cung {{label}}. Tra so nut da duyet (bao gom nut bat dau).
- Do thi duoc mo ta bang {{Map<Node, List<Node>>}} (moi nut -> danh sach nut ke).

Starter dung {{HashMap}} lam visited, nen hai nut cung nhan bi gop va sai so khi do thi co nhieu nut cung nhan.`,
        starter: `class LabeledNode {
    final String label;
    LabeledNode(String label) { this.label = label; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof LabeledNode)) return false;
        return label.equals(((LabeledNode) o).label);
    }
    @Override public int hashCode() { return label.hashCode(); }
}

class IdentityGraphTraversal {
    private final Map<LabeledNode, List<LabeledNode>> graph;
    IdentityGraphTraversal(Map<LabeledNode, List<LabeledNode>> graph) { this.graph = graph; }

    int countReachable(LabeledNode start) {
        Set<LabeledNode> visited = new HashSet<>();   // SAI: gop nut cung nhan
        Deque<LabeledNode> stack = new ArrayDeque<>();
        stack.push(start);
        while (!stack.isEmpty()) {
            LabeledNode n = stack.pop();
            if (!visited.add(n)) continue;
            List<LabeledNode> neighbors = graph.get(n);
            if (neighbors != null) stack.addAll(neighbors);
        }
        return visited.size();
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
        LabeledNode a1 = new LabeledNode("A");
        LabeledNode a2 = new LabeledNode("A");  // cung noi dung, khac danh tinh
        LabeledNode s = new LabeledNode("S");
        Map<LabeledNode, List<LabeledNode>> graph = new HashMap<>();
        graph.put(s, List.of(a1, a2));
        graph.put(a1, List.of());
        graph.put(a2, List.of());
        IdentityGraphTraversal t = new IdentityGraphTraversal(graph);
        check("cac nut cung nhan nhung khac danh tinh deu duoc dem", () -> eq(3, t.countReachable(s)));
        check("tat ca nhan khac nhau van dem dung", () -> {
            LabeledNode x = new LabeledNode("X");
            LabeledNode y = new LabeledNode("Y");
            Map<LabeledNode, List<LabeledNode>> g2 = new HashMap<>();
            g2.put(x, List.of(y));
            g2.put(y, List.of());
            IdentityGraphTraversal t2 = new IdentityGraphTraversal(g2);
            eq(2, t2.countReachable(x));
        });
        check("mot nut duy nhat tra 1", () -> {
            LabeledNode solo = new LabeledNode("Solo");
            Map<LabeledNode, List<LabeledNode>> g3 = new HashMap<>();
            g3.put(solo, List.of());
            IdentityGraphTraversal t3 = new IdentityGraphTraversal(g3);
            eq(1, t3.countReachable(solo));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class LabeledNode {
    final String label;
    LabeledNode(String label) { this.label = label; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof LabeledNode)) return false;
        return label.equals(((LabeledNode) o).label);
    }
    @Override public int hashCode() { return label.hashCode(); }
}

class IdentityGraphTraversal {
    private final Map<LabeledNode, List<LabeledNode>> graph;
    IdentityGraphTraversal(Map<LabeledNode, List<LabeledNode>> graph) { this.graph = graph; }

    int countReachable(LabeledNode start) {
        Set<LabeledNode> visited = Collections.newSetFromMap(new IdentityHashMap<LabeledNode, Boolean>());  // phan biet theo danh tinh
        Deque<LabeledNode> stack = new ArrayDeque<>();
        stack.push(start);
        while (!stack.isEmpty()) {
            LabeledNode n = stack.pop();
            if (!visited.add(n)) continue;
            List<LabeledNode> neighbors = graph.get(n);
            if (neighbors != null) stack.addAll(neighbors);
        }
        return visited.size();
    }
}`,
        hints: [
          'Dung {{IdentityHashMap<LabeledNode, Boolean>}} lam tap visited de phan biet theo dia chi, khong gop nut cung nhan.',
          'HashMap dung equals/hashCode, nen hai nut cung nhan bi coi la mot.',
        ],
        explain: `IdentityHashMap dung == (danh tinh) thay vi equals/hashCode, nen hai LabeledNode khac nhau cung nhan "A" van la hai key rieng biet. Starter dung HashMap, va vi LabeledNode override equals theo label, hai nut a1/a2 bi gop thanh mot — dem tra 2 thay vi 3. Deque la cau truc hang doi cho DFS, thuoc java.util.*.`,
      },
      {
        title: 'Cache co ban bang WeakHashMap: null key, put/get/remove/size',
        prompt: `Viet {{WeakRefCache<K, V>}} bao xung quanh {{WeakHashMap}}:

- {{put(K k, V v)}}: luu cap gia tri.
- {{get(K k)}}: tra gia tri, khong co thi tra null.
- {{remove(K k)}}: xoá, tra true neu co key.
- {{size()}}: so entry hien tai.
- {{containsKey(K k)}}: kiem tra key.

Starter tat ca method ném {{UnsupportedOperationException}}("TODO"), test se that bai.`,
        starter: `class WeakRefCache<K, V> {
    private final Map<K, V> cache = new WeakHashMap<>();

    void put(K k, V v) {
        throw new UnsupportedOperationException("TODO");
    }

    V get(K k) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean remove(K k) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean containsKey(K k) {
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
        WeakRefCache<String, String> c = new WeakRefCache<>();
        check("khoa null duoc phep va lay duoc", () -> {
            c.put(null, "root");   // WeakHashMap cho phep null key
            eq("root", c.get(null));
            eq(true, c.containsKey(null));
            eq(1, c.size());
        });
        check("nhap va lay nhieu khoa", () -> {
            c.put("a", "1"); c.put("b", "2");
            eq(3, c.size());
            eq("1", c.get("a"));
            eq("2", c.get("b"));
            eq(null, c.get("missing"));
        });
        check("xoa tra true va giam kich thuoc", () -> {
            eq(true, c.remove("a"));
            eq(2, c.size());
            eq(null, c.get("a"));
        });
        check("xoa khoa khong co tra false", () -> eq(false, c.remove("missing")));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class WeakRefCache<K, V> {
    private final Map<K, V> cache = new WeakHashMap<>();

    void put(K k, V v) { cache.put(k, v); }
    V get(K k) { return cache.get(k); }
    boolean remove(K k) {
        boolean had = cache.containsKey(k);   // kiem tra key truoc khi xoa
        cache.remove(k);
        return had;                            // true neu key ton tai, ke ca value null
    }
    int size() { return cache.size(); }
    boolean containsKey(K k) { return cache.containsKey(k); }
}`,
        hints: [
          'Luu bang {{new WeakHashMap<>()}}: chap nhan null key, put/get/remove/size truyen thang.',
          'remove tra true neu key ton tai (dung containsKey truoc khi xoa, vi value co the la null).',
        ],
        explain: `WeakHashMap chap nhan null key (khac TreeMap thu tu tu nhien) va null value. Tat ca method thuc thao tac truc tiep tren map WeakHashMap nhu nhan thuong. Starter tat ca ném UnsupportedOperationException nen tat ca test that bai. Vi GC chi xoa entry khi key khong con strong reference, test khong dieu chinh GC va chi kiem tra row thao tac co ban (deterministic).`,
      },
    ],
    check: [
      {
        q: 'WeakHashMap key khong con strong reference, entry bi xoa khi nao?',
        options: ['Ngay lap tuc', 'Khi GC chay va khi truy cap/expungeStaleEntries', 'Khong bao gi', 'Khi value bi xoa'],
        answer: 1,
        explain: `WeakHashMap khong tu don ngay; entry bi xoa khi GC thu gom weak key va khi map tiep tuc truy cap hoac expungeStaleEntries.`,
      },
      {
        q: 'IdentityHashMap voi hai object noi dung giong nhau nhung class da override equals?',
        options: ['Coi la 1 key', 'Coi la 2 key vi dung ==', 'Loi bien dich', 'Coi la 1 key chi neu hashCode giong'],
        answer: 1,
        explain: `IdentityHashMap dung == (danh tinh), khong dung equals/hashCode, nen hai object khac nhau la 2 key.`,
      },
      {
        q: 'Value trong WeakHashMap giu strong reference ngươc ve key thi sao?',
        options: ['Key van bi GC', 'Key khong bao gi bi GC vi strong reference ngươc', 'Nem NullPointerException', 'Value tu chuyen thanh weak'],
        answer: 1,
        explain: `Chi key yeu; value strong giu key song ma, nen key khong bao gi duoc GC.`,
      },
      {
        q: 'Ca WeakHashMap va IdentityHashMap co thread-safe khong?',
        options: ['Co', 'Khong', 'Chi WeakHashMap', 'Chi IdentityHashMap'],
        answer: 1,
        explain: `Ca hai khong thread-safe.`,
      },
    ],
    related: ['collections-012', 'collections-001'],
    tags: ['WeakHashMap', 'IdentityHashMap', 'weak reference', 'cache', 'identity'],
  },
  {
    id: 'lesson-collections-021',
    track: 'collections',
    order: 21,
    title: 'TreeMap va NavigableMap: sap xep theo key va cac phep tim kiem theo khoang',
    level: 'senior',
    minutes: 25,
    goals: [
      'Giai thich duoc TreeMap luu phan tu theo cay do-den va vi sao moi thao tac O(log n)',
      'Dung floorEntry, ceilingEntry, subMap, headMap, tailMap dung cach',
      'Tra bieu phi theo bac va tim khung gio trong bang TreeMap'
    ],
    body: `### TreeMap là một cây đỏ-đen sắp xếp theo key

{{TreeMap}} lưu các entry theo **thứ tự key** (tăng dần theo {{Comparable}} hoặc {{Comparator}}), bên trong là **cây đỏ-đen** tự cân bằng. Mỗi thao tác {{get}}/{{put}}/{{remove}} đều O(log n) vì phải đi từ gốc xuống lá.

Khác với {{HashMap}}:
- {{HashMap}}: không thứ tự, O(1) trung bình, cần {{equals}}/{{hashCode}}.
- {{TreeMap}}: có thứ tự, O(log n), cần key {{Comparable}} hoặc {{Comparator}}; key null không được phép (trừ khi dùng Comparator xử lý null).

### NavigableMap: tìm kiếm theo khoảng

{{TreeMap}} implement {{NavigableMap}}, bổ sung nhiều phương thức hữu ích:

| Phương thức | Ý nghĩa |
|---|---|
| {{floorEntry(k)}} | entry có key lớn nhất **<= k** |
| {{ceilingEntry(k)}} | entry có key nhỏ nhất **>= k** |
| {{lowerEntry(k)}} | entry có key **< k** (nghiêm ngặt) |
| {{higherEntry(k)}} | entry có key **> k** (nghiêm ngặt) |
| {{firstEntry()}} / {{lastEntry()}} | nhỏ nhất / lớn nhất |
| {{subMap(from, to)}} | view các entry trong khoảng [from, to) |
| {{headMap(to)}} / {{tailMap(from)}} | view phần trước / sau |

Các phương thức {{*Map}} trả về **view** (không phải bản sao): sửa view sẽ ảnh hưởng map gốc, và ngược lại.

### Trả biểu phí theo bậc (floorEntry)

Biểu phí chuyển tiền theo bậc: từ 0 đến 10 triệu phí 5000, 10-50 triệu phí 10000, trên 50 triệu phí 20000. Dùng {{floorEntry}} để tìm bậc phù hợp với số tiền:

~~~java
NavigableMap<Long, Long> feeByTier = new TreeMap<>();
feeByTier.put(0L, 5_000L);
feeByTier.put(10_000_000L, 10_000L);
feeByTier.put(50_000_000L, 20_000L);

long amount = 35_000_000L;
Map.Entry<Long, Long> tier = feeByTier.floorEntry(amount);  // key 10_000_000
long fee = tier.getValue();   // 10000
~~~

{{floorEntry}} trả về null nếu không có key <= amount (ví dụ amount âm), nên cần kiểm tra null.

~~~flow
title: floorEntry(35 triệu) chọn bậc phí nào?
dir: TB
amt[amount = 35.000.000] -> cay[Cây TreeMap: 0, 10tr, 50tr]
cay -> cand{Có key <= amount?}
cand -> pick[Key lớn nhất <= amount: 10tr]: có
cand -> retNull((Trả null)): không
pick -> fee[Tier 10tr: phí 10000]
~~~
floorEntry lấy mốc lớn nhất không vượt số tiền, nên 35 triệu rơi vào bậc bắt đầu từ 10 triệu.

### Tìm khung giờ trống

Cho danh sách các cuộc họp đã đặt (start, end), tìm khung giờ trống đầu tiên có độ dài cần thiết. Sắp xếp theo start bằng TreeMap, rồi duyệt.

~~~java
TreeMap<Integer, Integer> bookings = new TreeMap<>();  // start -> end
bookings.put(9, 10); bookings.put(11, 12); bookings.put(14, 16);
int need = 1;   // cần 1 giờ trống
int cursor = 9;  // bắt đầu ngay
for (Map.Entry<Integer, Integer> e : bookings.entrySet()) {
    if (e.getKey() - cursor >= need) { /* tìm thấy khung [cursor, cursor+need) */ break; }
    cursor = Math.max(cursor, e.getValue());
}
~~~

### Lỗi hay gặp

- Key null: {{TreeMap}} ném {{NullPointerException}} khi put null key (trừ khi Comparator xử lý null).
- Sửa key sau khi put: cây sắp xếp theo key cũ, entry "mất" khỏi cây.
- Dùng {{subMap}} rồi gọi {{put}} với key ngoài khoảng: ném {{IllegalArgumentException}}.
- Iterating và sửa cây đồng thời: {{ConcurrentModificationException}}.

### Liên hệ phỏng vấn

Interviewer hay hỏi: khi nào chọn TreeMap thay vì HashMap, floorEntry dùng để làm gì, subMap có phải bản sao không, và vì sao key phải Comparable. Trả lời: chọn TreeMap khi cần dữ liệu sắp xếp hoặc truy vấn theo khoảng; floorEntry trả về entry lớn nhất <= k; subMap là view; key phải có thứ tự.`,
    exercises: [
      {
        title: 'Tra bieu phi theo bac bang floorEntry',
        prompt: 'Hoan thanh class {{FeeTier}} co phuong thuc {{feeFor(amount)}} tra phi chuyen tien theo bang bac: 0-10 trieu phi 5000, 10-50 trieu phi 10000, >= 50 trieu phi 20000. Dung {{TreeMap}} va {{floorEntry}}. Neu amount am, nem {{IllegalArgumentException}}.',
        starter: 'class FeeTier {\n    private final java.util.NavigableMap<Long, Long> tiers = new java.util.TreeMap<>();\n\n    FeeTier() {\n        // TODO: nap cac bac phi\n    }\n\n    long feeFor(long amount) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, java.util.function.Supplier<Boolean> r) {\n        total++;\n        try { if (r.get()) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name); }\n        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }\n    }\n    public static void main(String[] args) {\n        FeeTier f = new FeeTier();\n        check("0 -> 5000", () -> f.feeFor(0) == 5000);\n        check("9_999_999 -> 5000", () -> f.feeFor(9_999_999) == 5000);\n        check("10_000_000 -> 10000", () -> f.feeFor(10_000_000) == 10000);\n        check("49_999_999 -> 10000", () -> f.feeFor(49_999_999) == 10000);\n        check("50_000_000 -> 20000", () -> f.feeFor(50_000_000) == 20000);\n        check("100_000_000 -> 20000", () -> f.feeFor(100_000_000) == 20000);\n        boolean[] thrown = {false};\n        try { f.feeFor(-1); } catch (IllegalArgumentException e) { thrown[0] = true; }\n        check("negative throws", () -> thrown[0]);\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
        reference: 'class FeeTier {\n    private final java.util.NavigableMap<Long, Long> tiers = new java.util.TreeMap<>();\n\n    FeeTier() {\n        tiers.put(0L, 5_000L);\n        tiers.put(10_000_000L, 10_000L);\n        tiers.put(50_000_000L, 20_000L);\n    }\n\n    long feeFor(long amount) {\n        if (amount < 0) throw new IllegalArgumentException("amount < 0");\n        java.util.Map.Entry<Long, Long> e = tiers.floorEntry(amount);\n        if (e == null) throw new IllegalArgumentException("no tier");\n        return e.getValue();\n    }\n}',
        hints: ['floorEntry(amount) tra ve entry co key lon nhat <= amount.', 'Kiem tra null truoc khi getValue.'],
        explain: 'Dung TreeMap sap xep theo key (so tien). floorEntry tim bac phu hop. Kiem tra amount am. Trong thuc te, bieu phi co the thay doi theo ngay: dung subMap de lay cac bac trong mot khoang thoi gian.'
      },
      {
        title: 'Tim khung gio trong dau tien',
        prompt: 'Cho danh sach cac cuoc hop da dat (start, end) trong mot ngay (8-18), tim khung gio trong dau tien co do dai {{need}} gio. Tra ve start cua khung gio, hoac -1 neu khong co. Dung TreeMap<Integer,Integer> (start->end).',
        starter: 'class FreeSlot {\n    static int find(java.util.TreeMap<Integer, Integer> bookings, int need) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name);\n    }\n    public static void main(String[] args) {\n        java.util.TreeMap<Integer, Integer> b1 = new java.util.TreeMap<>();\n        b1.put(9, 10); b1.put(11, 12); b1.put(14, 16);\n        check("gap 9? no, first free 10", FreeSlot.find(b1, 1) == 10);\n        java.util.TreeMap<Integer, Integer> b2 = new java.util.TreeMap<>();\n        b2.put(9, 12); b2.put(13, 15);\n        check("free 12-13", FreeSlot.find(b2, 1) == 12);\n        java.util.TreeMap<Integer, Integer> b3 = new java.util.TreeMap<>();\n        b3.put(9, 18);\n        check("full day -> -1", FreeSlot.find(b3, 1) == -1);\n        java.util.TreeMap<Integer, Integer> b4 = new java.util.TreeMap<>();\n        check("empty -> 8", FreeSlot.find(b4, 2) == 8);\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
        reference: 'class FreeSlot {\n    static int find(java.util.TreeMap<Integer, Integer> bookings, int need) {\n        int cursor = bookings.isEmpty() ? 8 : bookings.firstKey();\n        for (java.util.Map.Entry<Integer, Integer> e : bookings.entrySet()) {\n            if (e.getKey() - cursor >= need) return cursor;\n            cursor = Math.max(cursor, e.getValue());\n        }\n        if (18 - cursor >= need) return cursor;\n        return -1;\n    }\n}',
        hints: ['Duyet theo thu tu start (TreeMap tu dong sap xep).', 'Cap nhat cursor = max(cursor, end) sau moi cuoc hop.'],
        explain: 'TreeMap dam bao duyet theo thu tu start. Sau vong lap, kiem tra khoang con lai den 18h. Trong thuc te, can xu ly cuoc hop giao nhau (overlap) va cuoc hop ngoai gio (trước 8h hoac sau 18h).'
      }
    ],
    check: [
      {
        q: 'floorEntry(k) tra ve gi?',
        options: ['Entry co key nho nhat >= k', 'Entry co key lon nhat <= k', 'Entry co key nho nhat > k', 'Ban sao cua map trong [k, ...)'],
        answer: 1,
        explain: 'floor = san (duoi): key lon nhat <= k. ceiling la tran (tren): key nho nhat >= k.'
      },
      {
        q: 'subMap(from, to) tra ve gi?',
        options: ['Ban sao doc lap', 'View cua map goc trong [from, to)', 'View trong (from, to)', 'List cac key'],
        answer: 1,
        explain: 'subMap tra ve view (khong phai ban sao). Sua view anh huong map goc. Khoang mac dinh la [from, to) (bao gom from, loai to).'
      },
      {
        q: 'TreeMap co cho key null khong (mac dinh)?',
        options: ['Co', 'Khong, nem NullPointerException', 'Chi khi dung Comparator', 'Chi khi map rong'],
        answer: 1,
        explain: 'Mac dinh key phai Comparable, null khong Comparable nen nem NPE. Neu truyen Comparator xu ly null thi co the cho phep.'
      }
    ],
    related: ['collections-004', 'collections-001'],
    tags: ['TreeMap', 'NavigableMap', 'floorEntry', 'subMap', 'sorted map']
  },
  {
    id: 'lesson-collections-023',
    track: 'collections',
    order: 23,
    title: 'Chon tap hop phu hop: tra cuu, khoa null, luong tuong dong',
    level: 'mid',
    minutes: 40,
    goals: [
      'Biet khi chon HashMap, TreeMap, LinkedHashMap, EnumMap, IdentityHashMap, WeakHashMap',
      'Hieu rang HashMap va LinkedHashMap cho phep 1 khoa null va gia tri null, con TreeMap mac dinh khong cho phep khoa null nhung cho phep gia tri null',
      'Tim hieu cac tap hop dong bo: Collections.synchronizedMap, ConcurrentHashMap, CopyOnWriteArrayList'
    ],
    body: `### Tap hop la cai gi?

Mot **tap hop (collection)** la lop luu tru nhieu doi tuong, thao tac chung: them, xoa, tim kiem, duyet. Nhung moi loai duoc thiet ke cho nhung muc tieu khac nhau, nen chon sai loai se lam cham he thong hoac gap loi.

Bai nay neu ban la dev Java khoang 4 nam, chua lam sau nhieu cong nghe phuc tap, muon cai nghieng tap hop java.util co ban de tra loi phan mang trong phan van.

Chung ta se xem 6 lop nhat su dung va 3 lop dong bo, qua muc tieu: **tra cuu nhanh, khoa null, luong tuong dong, bo nho thue, thu tu**. Moi lop ke vi du code, khi nao dung / khong dung, va loi thuc te.

### 1. HashMap - bang bam: tra cuu O(1), khong thu tu

{{HashMap<K, V>}} luu tung cap (khoa, gia tri) vao mot **bucket** duoc xac dinh bang ma bam (hash code) cua khoa. Tra cuu: tinh hash cua khoa, nhay den bucket, duyet danh sach lien ket trong bucket (cay neu nhieu phan tu) de tim khoa bang {{equals}}.

**Dau tien:** {{hashCode}} xac dinh bucket, {{equals}} xac dinh xem hai khoa co **giong nhau** khong. Hai doi tuong co equals true phai co cung hashCode. Neu ban ghi de equals khong ghi de hashCode, hai khoa "bang nhau" co the roi vao bucket khac, **HashMap se khong bao gio tim thay**.

~~~java
Map<String, Integer> tuoi = new HashMap<>();
tuoi.put("An", 25);
tuoi.put("Binh", 30);
int n = tuoi.get("An");   // 25, O(1) trung binh
~~~

Khi nhieu khoa roi cung mot bucket (hash trung nhau), danh sach lien ket dai len; Java 8+ chuyen thanh cay neu qua 8 phan tu, kiem tra O(log n) thay vi O(n). Nhung neu hashCode kem (luon tra ve 1), nhieu khoa roi cung mot bucket nen thao tac cham hon nhieu so voi O(1) binh thuong, du Java 8+ da chuyen bin thanh cay khi qua 8 phan tu.

- **Khoa null:** HashMap cho phep **1 khoa null** (o bucket 0), nhung **gia tri null cho phep nhieu**. Neu {{get}} tra ve null, ban khong biet khoa khong ton tai hay gia tri chinh la null -> can dung {{containsKey}}.
- **Khong thread-safe:** 2 luot ghi cung luc co the mat du lieu.
- **Khong bao dam thu tu** duyet.

**Khi dung:** luu cache, dem tan suat, map ID -> thong tin, tra cuu theo ID. **Khong dung:** can sap xep, can lay khoan gia tri gan nhau, duoc chia sua giua nhieu luot.
### 2. TreeMap - cay do-den: sap xep, tra cuu khoan O(log n)

{{TreeMap<K, V>}} luu entry theo **thu tu tang dan cua khoa** (dung {{Comparable}} hoac {{Comparator}}), voi cau truc **cay nhi phan tim kiem do-den den** (moi them/xoa can bang lai de chieu cao it hon 2log2(n)). Tat ca thao tac {{get}}/{{put}}/{{remove}}/{{floorKey}}/{{ceilingKey}} la O(log n).

~~~java
NavigableMap<Long, Long> phi = new TreeMap<>();
phi.put(0L, 5_000L);
phi.put(10_000_000L, 10_000L);
phi.put(50_000_000L, 20_000L);
Map.Entry<Long, Long> m = phi.floorEntry(35_000_000L); // key 10_000_000 -> phi 10000
~~~

{{floorKey(k)}} tra ve kho lon nhat <= k, {{ceilingKey(k)}} tra ve kho nho nhat >= k, {{subMap(a, b)}} tra ve view khoang [a, b) (sua view chinh sua map goc).

- **Khoa null:** khong phep (nem {{NullPointerException}}) neu dung Comparable mac dinh.
- **Khoa phai co thu tu:** kho phai trien khai {{Comparable}} hoac ban phai cung cap {{Comparator}}. Neu comparator khong nhat quan voi equals (hai khoa khac nhau theo equals nhung compare tra 0), TreeMap coi chung la mot khoa -> bi ghi de gia tri.
- **Cham hon HashMap** ve toc do va bo nho (moi node them 3 con tro).
- **Khong thread-safe.**

**Khi dung:** tra cuu khoan (muc gia, ngay thang, ky tu), sap xep tu dong, bieu phi theo bac. **Khong dung:** chi can tra cuu theo ID khac khoang.

### 3. LinkedHashMap - ket hop bang bam va danh sach lien ket

{{LinkedHashMap}} nhung giu them mot danh sach lien ket giua cac entry, nen co 2 che do:

- **Thu tu chen (mac dinh):** duyet theo thu tu them vao.
- **Thu su dung (access-order):** tat ca lan {{get}} di chuyen entry ve cuoi danh sach.

~~~java
Map<String, Integer> lru = new LinkedHashMap<>(16, 0.75f, true); // access-order
lru.put("A", 1); lru.put("B", 2);
lru.get("A");   // A di ve cuoi -> B tro thanh entry cu nhat, chua bi xoa o day
boolean removeEldest = lru.size() > 100;  // dieu kien de ghi de removeEldestEntry: khi put phan tu moi, neu true thi entry cu nhat (B) bi xoa
~~~

Access-order co tac dung cu: {{get}} thay doi cau truc danh sach lien ket, nen **modCount tang**, va neu ban duyet map cung luc thi gap {{ConcurrentModificationException}}. Su dung access-order cho **LRU cache** (xoa phan tu cu nhat nhat).

- Cho phep **1 khoa null** va gia tri null.
- **Khong thread-safe** boi mac dinh.

**Khi dung:** LRU cache, duyet theo thu tu chen/giu nguyen thu tu. **Khong dung:** can tra cuu khoan.
### 4. EnumMap - mang dich chen cho enum

{{EnumMap<K extends Enum<K>, V>}} dung mot **mang** chi duoc trong khong gian, chi muc la enum ordinal. Nhanh hon HashMap va khong can hashCode/equals.

~~~java
EnumMap<TrangThai, Integer> dem = new EnumMap<>(TrangThai.class);
dem.put(TrangThai.MOI, 5);
dem.get(TrangThai.DANG_XU_LY);
~~~

- **Khoa khong duoc null** (NPE).
- Chi nhan enum thanh khoa.
- **Khong thread-safe.**

**Khi dung:** dem tan suat theo trang thai enum, mapping loai -> gia tri, enum la khoa.

### 5. IdentityHashMap - so sanh bang tham chieu (==)

{{IdentityHashMap}} so sanh kho bang {{==}} (tham chieu) va {{System.identityHashCode}}, **khong dung equals/hashCode**. Hai doi tuong co noi dung giong nhau nhung khac bien tham chieu thi coi kho khac.

~~~java
Map<String, Integer> idMap = new IdentityHashMap<>();
String a = new String("x");
String b = new String("x");
idMap.put(a, 1);
idMap.put(b, 2);   // a va b la 2 kho khac (khac tham chieu)
idMap.get(a);   // 1, khong phai 2
~~~

Hien thay su dung: luu danh dau trang thai cua doi tuong (vd: da duoc xu ly chua) khong can anh huong den equals cua lop do.

- Cho phep khoa null.
- **Khong thread-safe.**

### 6. WeakHashMap - khoa tu dong xoa khi khong con duoc tham chieu

{{WeakHashMap}} luu kho thong qua {{WeakReference}}: neu kho khong con duoc tham chieu o dau nua (chi con weak reference), GC co the thu hoi va entry tu dong bi xoa (qua {{ReferenceQueue}}).

~~~java
Map<KhachHang, CacheData> cache = new WeakHashMap<>();
cache.put(khach, data);
khach = null; System.gc();  // entry co the bi xoa sau GC
~~~

Dung cho **cache bo nho thue**: khi client object bi xoa, cache entry cu cung bo di, khong lam bi mat bo nho.

- Cho phep khoa null.
- Vong lap va kich thuoc co the thay doi sau GC, **khong du bao dam**.
- **Khong thread-safe.**

**Khi dung:** cache bo nho thue, mapping doi tuong -> metadata tach bie. **Khong dung:** can du lieu duoc luu tru vien vien.

### 7. Tap hop dong bo

Java cung cap lop dong bo thong qua **decorator** va lop dong bo chinh thuc:

| Loai | Cach tao | Diep vien / tuong dong |
|---|---|---|
| Dong bo tuy minh | Collections.synchronizedMap(new HashMap<>()) | Moi phuong thuc duoc khop, nhung iterator phai dong bo tay |
| Dong bo cao cap | ConcurrentHashMap | Khong khop toan bo, tranh chap theo bucket, cho phep doc ghi song song |
| Danh sach sao chep | CopyOnWriteArrayList | Moi ghi sao chep mang toan bo, iterator du lieu chay chot |

{{Collections.synchronizedMap}} dien vao mot {{HashMap}} va **khop tat ca phuong thuc boi mot doi tuong mutex chung**. Nhung neu ban lay iterator va duyet, iterator khong duoc khop -> ban phai bo vong lap vao mot {{synchronized}} block (khoá toan bo map). Neu khong, gap {{ConcurrentModificationException}} hoac ket qua sai.

{{ConcurrentHashMap}} (Java 5+, tu Java 8 chi khoan buoc tai muc bucket) cho phep nhieu luot doc va ghi cung luc, khong nem CME, iterator **weakly consistent** (co the thay hoac khong thay thay doi sau khi bat dau duyet). **Khong cho phep khoa null hay gia tri null** (NPE).

~~~java
ConcurrentHashMap<String, Integer> dem = new ConcurrentHashMap<>();
dem.merge("A", 1, Integer::sum);   // cong don an toan khong can khoa tay
~~~

{{CopyOnWriteArrayList}} moi lan them/xoa sao chep toan bo mang, phu hop danh sach **doc nhieu, ghi it**, iterator khong bao gi nem CME. Ghi cham (O(n) sao chep).

### 8. Liet ke co ban khac

- {{ArrayList}}: mang co kich thuoc thay doi, truy chi so O(1), them vao cuoi O(1) amortized, chen/xoa o giua O(n).
- {{LinkedList}}: danh sach lien ket kep, chen/xoa O(1) neu co vi tri, nhung truy chi so O(n), bo nho lon hon.
- {{HashSet}} / {{LinkedHashSet}} / {{TreeSet}}: set dung map xuong dan, khong trung lap.
- {{PriorityQueue}}: hang doi uu tien (min-heap), {{poll}} lay phan tu nho nhat O(log n), {{peek}} O(1), iterator khong sap xep.
- {{ArrayDeque}}: hang doi doi huong, them xoa 2 dau O(1), khong cho phep null.
- {{TreeSet}}: sap xep, dung TreeMap xuong dan.

### Loi hay gap

- Ghi de equals khong ghi de hashCode -> HashMap khong tim thay.
- Dung TreeMap voi kho null hoac Comparator khong nhat quan equals -> NPE hoac bi ghi de.
- Dung ConcurrentHashMap voi khoa null/gia tri null -> NPE.
- Duyet HashMap trong khi luot khac them/xoa (khong dung iterator.remove) -> CME.
- Dung WeakHashMap nhu cache du lieu can lien tuc -> entry mat khoi GC.
- Su dung LinkedHashMap access-order va duyet cung luc -> CME.

### Tra loi phan van

> Interviewer: "Neu can luu ID user -> thong tin profile, tra cuu theo ID, nhieu luot doc, co the ghi song song, ban chon gi?"
> Tra loi: Dung {{ConcurrentHashMap<String, UserProfile>}}. Tra cuu theo ID O(1) trung binh, cho phep nhieu luot doc ghi song song khong khoa toan bo, iterator khong nem CME, tro te cho truong hop doc nhieu ghi it. Neu can sap xep theo ID, chuyen sang TreeMap nhung chap nhan O(log n) va khong thread-safe (bo sung wrapper hoac khoa tay).

### Lien he phong van

Viet lop {{Picks}} chua 3 phuong thuc tra cuu trong tap hop, xem chi tiet o bai tap duoi.

~~~flow
title: Chon tap hop hop le
dir: TB
bat[Can luu khoa -> gia tri] -> hoa1{Khoa la enum?}
hoa1 -> enumMap[EnumMap: mang ordinal, nhanh]: co
hoa1 -> hoa2{Can tra cuu theo khoan / sap xud?}
hoa2 -> treeMap[TreeMap: O(log n), cay do-den]: co
hoa2 -> hoa3{Can doc ghi song song nhieu luot?}
hoa3 -> conc[ConcurrentHashMap]: co
hoa3 -> hm[HashMap: O(1), khong thu tu]: khong
hm -> idmap[IdentityHashMap neu so sanh tham chieu]
hm -> weak[WeakHashMap neu cache bo nho thue]
~~~

Moi nut trong bo loc duong dien cho mot loai tap hop, muoi duoc chon qua nhieu yeu cau (kieu khoa, thu tu, luong tuong dong, bo nho thue).
`,
    exercises: [{
      title: 'Tra cuu phan tu thu N trong danh sach theo chieu ung dung',
      prompt: `Viet lop {{Picks}} chua:
- {{pickNth(list, n)}}: tra ve phan tu chi so {{n}} (0-based) hoac {{null}} neu vuot khoang. Dung khi danh sach duoc chon bang ten (vd: ArrayList).
- {{pickNthRandom(list)}}: tra ve mot phan tu ngau nhien, hoac {{null}} neu danh sach rong.
- {{pickNthTimed(list, n, timeoutSec)}}: tra ve phan tu chi so {{n}} nhung dung {{ExecutorService}} voi thoi gian cho phep; neu vuot {{timeoutSec}} giay tra ve {{null}}.

Tat ca phuong thuc phai xu ly danh sach null/rong, chi so am/qua lon.
`,
      starter: `class Picks {
    static String pickNth(java.util.List<String> list, int n) {
        throw new UnsupportedOperationException("TODO");
    }

    static String pickNthRandom(java.util.List<String> list) {
        throw new UnsupportedOperationException("TODO");
    }

    static String pickNthTimed(java.util.List<String> list, int n, int timeoutSec) {
        throw new UnsupportedOperationException("TODO");
    }
}
`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name); }
    public static void main(String[] args) {
        java.util.List<String> l = java.util.Arrays.asList("a", "b", "c");
        check("pickNth 0", "a".equals(Picks.pickNth(l, 0)));
        check("pickNth 2", "c".equals(Picks.pickNth(l, 2)));
        check("pickNth out", Picks.pickNth(l, 5) == null);
        check("pickNth neg", Picks.pickNth(l, -1) == null);
        java.util.List<String> empty = java.util.Collections.emptyList();
        check("random empty", Picks.pickNthRandom(empty) == null);
        check("timed ok", "b".equals(Picks.pickNthTimed(l, 1, 5)));
        check("timed out", Picks.pickNthTimed(l, 1, 0) == null);
        check("timed null list", Picks.pickNthTimed(null, 0, 5) == null);
        System.out.println("RESULT " + passed + "/" + total);
    }
}
`,
      reference: `class Picks {
    static String pickNth(java.util.List<String> list, int n) {
        if (list == null || n < 0 || n >= list.size()) return null;
        return list.get(n);
    }

    static String pickNthRandom(java.util.List<String> list) {
        if (list == null || list.isEmpty()) return null;
        return list.get(java.util.concurrent.ThreadLocalRandom.current().nextInt(list.size()));
    }

    static String pickNthTimed(java.util.List<String> list, int n, int timeoutSec) {
        if (list == null || n < 0 || n >= list.size() || timeoutSec <= 0) return null;
        java.util.concurrent.ExecutorService ex = java.util.concurrent.Executors.newSingleThreadExecutor();
        try {
            java.util.concurrent.Future<String> f = ex.submit(() -> list.get(n));
            return f.get(timeoutSec, java.util.concurrent.TimeUnit.SECONDS);
        } catch (Exception e) {
            return null;
        } finally {
            ex.shutdownNow();
        }
    }
}
`,
      hints: ['Kiem tra null va khoang chi so truoc khi goi list.get.', 'pickNthRandom dung ThreadLocalRandom.current().nextInt(size).', 'pickNthTimed dung ExecutorService.submit + Future.get(timeout, unit), cuoi cung shutdownNow.'],
      explain: 'pickNth tra ve phan tu theo chi so neu hop le. pickNthRandom chon chi so ngau nhien. pickNthTimed chay lay phan tu tren mot luot ngan, dung Future.get voi thoi gian han de tranh cho block vinh vien. Muc tieu: tap quen voi List API va luot xu ly co thoi gian han.'
    }],
    check: [
      {
        q: 'HashMap tra ve null co nghia gi?',
        options: ['Khoa khong ton tai', 'Gia tri chinh la null hoac khoa khong ton tai, can containsKey', 'Loi bieu tuong', 'Chac chan khoa ton tai'],
        answer: 1,
        explain: 'HashMap cho phep gia tri null, nen get() tra null khong xac dinh duoc khoa co ton tai khong. Dung containsKey(key) de phan biet.'
      },
      {
        q: 'TreeMap khong cho phep gi boi mac dinh?',
        options: ['Gia tri null', 'Khoa null', 'Khoa trung lap', 'Khoa co Comparator'],
        answer: 1,
        explain: 'TreeMap mac dinh dung Comparable, khoa null nem NullPointerException.'
      },
      {
        q: 'ConcurrentHashMap khong cho phep gi?',
        options: ['Khoa null hoac gia tri null', 'Doc ghi song song', 'Iterator', 'removeEldestEntry'],
        answer: 0,
        explain: 'ConcurrentHashMap khong chap nhan khoa null hay gia tri null (NPE), nhung cho phep doc ghi song song va iterator khong nem CME.'
      },
      {
        q: 'Lop nao tu dong xoa entry khi khoa khong con duoc tham chieu?',
        options: ['HashMap', 'TreeMap', 'WeakHashMap', 'LinkedHashMap'],
        answer: 2,
        explain: 'WeakHashMap luu kho bang WeakReference, GC co the thu hoi kho va entry bi xoa qua ReferenceQueue. Dung cho cache bo nho thue.'
      }
    ],
    related: ['collections-001', 'collections-004'],
    tags: ['HashMap', 'TreeMap', 'LinkedHashMap', 'ConcurrentHashMap', 'EnumMap', 'IdentityHashMap', 'WeakHashMap', 'CopyOnWriteArrayList']
  },
  {
    id: 'lesson-collections-022',
    track: 'collections',
    order: 22,
    title: 'Iterator fail-fast va ConcurrentModificationException: sua cau truc dung cach',
    level: 'mid',
    minutes: 20,
    goals: [
      'Giai thich duoc vi sao ConcurrentModificationException xay ra (modCount)',
      'Biet 3 cach sua cau truc an toan: iterator.remove, removeIf, copy-then-modify',
      'Tranh loi sua cau truc trong for-each'
    ],
    body: `### Fail-fast là gì

Khi bạn đang lặp qua một collection ({{for-each}}, {{Iterator}}) và đồng thời **sửa cấu trúc** (thêm/xóa phần tử) bằng cách khác iterator, Java ném {{ConcurrentModificationException}} (CME). Đây là hành vi **fail-fast**: phát hiện lỗi sớm thay vì để dữ liệu hỏng.

### Vì sao xảy ra: modCount

Bên trong {{ArrayList}}, {{HashMap}}... có một biến {{modCount}} (modification count). Mỗi lần sửa cấu trúc (add/remove), {{modCount}} tăng lên 1. Khi tạo {{Iterator}}, nó lưu {{expectedModCount = modCount}}. Mỗi bước {{next()}}, iterator kiểm tra {{modCount == expectedModCount}}; nếu khác, ném CME.

~~~flow
title: modCount lệch thì next() ném CME
dir: TB
sua[Sửa cấu trúc: add / remove] -> mc[modCount tăng lên 1]
mc -> cmp{modCount == expectedModCount?}
cmp -> cme((Ném ConcurrentModificationException)): sai
cmp -> ok[Tiếp tục duyệt]: đúng
~~~
Iterator phát hiện lệch khi gọi next(), nên vòng lặp sửa trực tiếp thường nổ ở bước duyệt kế tiếp.

~~~java
List<String> list = new ArrayList<>(List.of("a", "b", "c"));
for (String s : list) {          // dùng iterator ngầm
    if (s.equals("b")) list.remove(s);   // sửa cấu trúc trực tiếp -> modCount tăng
}
// lần next() tiếp theo: modCount != expectedModCount -> CME
~~~

Lưu ý: CME **không** đảm bảo phát hiện mọi trường hợp sửa cấu trúc đồng thời; nó chỉ là "best effort". Một số collection (concurrent) không ném CME mà trả về kết quả "weakly consistent".

### 3 cách sửa đúng

**1. iterator.remove()** — xóa phần tử hiện tại qua iterator:

~~~java
Iterator<String> it = list.iterator();
while (it.hasNext()) {
    if (it.next().equals("b")) it.remove();   // remove qua iterator, cập nhật expectedModCount
}
~~~

**2. removeIf (Java 8+)** — ngắn gọn nhất:

~~~java
list.removeIf(s -> s.equals("b"));
~~~

**3. Copy rồi sửa** — khi cần sửa phức tạp:

~~~java
List<String> copy = new ArrayList<>(list);
for (String s : copy) { if (cond(s)) list.remove(s); }
~~~

### Lỗi hay gặp

- Sửa cấu trúc trong for-each: CME.
- Gọi {{list.remove(obj)}} trong khi đang lặp: CME.
- Dùng {{removeIf}} nhưng predicate có side-effect sửa list: vẫn CME.
- {{ConcurrentModificationException}} cũng xảy ra khi 2 thread cùng sửa 1 ArrayList không đồng bộ.

### Liên hệ phỏng vấn

Interviewer hay hỏi: vì sao CME xảy ra, modCount là gì, cách xóa phần tử đúng, và sự khác nhau giữa fail-fast và weakly consistent. Trả lời: CME do modCount mismatch; xóa đúng bằng iterator.remove hoặc removeIf; concurrent collection như CopyOnWriteArrayList/ConcurrentHashMap là weakly consistent, không ném CME.

### Thêm về modCount và iterator

{{modCount}} tăng mỗi khi thêm/xóa/clear. {{expectedModCount}} lưu khi tạo iterator. Kiểm tra chỉ trong next() và hasNext(), nên nếu không còn phần tử thì không ném. remove() chỉ được gọi 1 lần sau next(). ListIterator.add/set không làm modCount tăng (set) hoặc tăng (add). Copy-on-write dùng snapshot nên không ném CME.

### Ví dụ thực tế

Trong code production, khi lọc danh sách theo điều kiện, dùng removeIf để đơn giản và an toàn. Khi cần sửa giá trị trong lúc duyệt, dùng ListIterator.set. Khi cần thread-safety, dùng CopyOnWriteArrayList (đọc nhiều ghi ít) hoặc collection concurrent. Luôn kiểm tra null và kích thước rỗng.`,
    exercises: [
      {
        title: 'Xoa cac so chan dung removeIf',
        prompt: 'Hoan thanh {{removeEvens(list)}} xoa tat ca so chan trong list, tra ve so luong da xoa. Dung {{removeIf}}.',
        starter: 'class Evens {\n    static int removeEvens(java.util.List<Integer> list) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name);\n    }\n    public static void main(String[] args) {\n        java.util.List<Integer> l1 = new java.util.ArrayList<>(java.util.List.of(1,2,3,4,5,6));\n        check("remove evens count", Evens.removeEvens(l1) == 3);\n        check("remaining", l1.equals(java.util.List.of(1,3,5)));\n        java.util.List<Integer> l2 = new java.util.ArrayList<>(java.util.List.of(1,3,5));\n        check("no evens", Evens.removeEvens(l2) == 0);\n        check("unchanged", l2.equals(java.util.List.of(1,3,5)));\n        java.util.List<Integer> l3 = new java.util.ArrayList<>();\n        check("empty", Evens.removeEvens(l3) == 0);\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
        reference: 'class Evens {\n    static int removeEvens(java.util.List<Integer> list) {\n        int before = list.size();\n        list.removeIf(n -> n % 2 == 0);\n        return before - list.size();\n    }\n}',
        hints: ['removeIf tra ve boolean; dem so luong bang size truoc/sau.'],
        explain: 'removeIf (Java 8+) la cach ngan gon nhat, xu ly iterator.remove ben trong. Predicate phai pure (khong side-effect).'
      },
      {
        title: 'Xoa bang iterator.remove',
        prompt: 'Hoan thanh {{removeNegatives(list)}} xoa tat ca so am bang {{Iterator.remove()}} (khong dung removeIf).',
        starter: 'class Negatives {\n    static void removeNegatives(java.util.List<Integer> list) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name);\n    }\n    public static void main(String[] args) {\n        java.util.List<Integer> l1 = new java.util.ArrayList<>(java.util.List.of(-1, 2, -3, 4));\n        Negatives.removeNegatives(l1);\n        check("remove negatives", l1.equals(java.util.List.of(2, 4)));\n        java.util.List<Integer> l2 = new java.util.ArrayList<>(java.util.List.of(1, 2, 3));\n        Negatives.removeNegatives(l2);\n        check("no negatives", l2.equals(java.util.List.of(1, 2, 3)));\n        java.util.List<Integer> l3 = new java.util.ArrayList<>(java.util.List.of(-1, -2));\n        Negatives.removeNegatives(l3);\n        check("all negatives", l3.isEmpty());\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
        reference: 'class Negatives {\n    static void removeNegatives(java.util.List<Integer> list) {\n        java.util.Iterator<Integer> it = list.iterator();\n        while (it.hasNext()) {\n            if (it.next() < 0) it.remove();\n        }\n    }\n}',
        hints: ['Goi it.next() truoc, roi it.remove() neu dieu kien dung.', 'remove() chi duoc goi 1 lan sau moi next().'],
        explain: 'iterator.remove() xoa phan tu vua tra ve boi next(), va cap nhat expectedModCount. Goi remove() 2 lan lien tiep (khong co next() o giua) nem IllegalStateException.'
      }
    ],
    check: [
      {
        q: 'ConcurrentModificationException xay ra vi?',
        options: ['Thread khac cung sua collection', 'modCount thay doi trong luc dang lap', 'Collection day', 'Key null'],
        answer: 1,
        explain: 'Khi sua cau truc (add/remove) trong luc dang lap qua iterator, modCount tang, khong khop expectedModCount -> CME. CME cung co the do thread khac, nhung nguyen nhan truc tiep la modCount mismatch.'
      },
      {
        q: 'Cach xoa phan tu dung khi dang lap la?',
        options: ['list.remove(obj) trong for-each', 'iterator.remove() hoac removeIf', 'list.clear() roi add lai', 'Dung index loop nguoc'],
        answer: 1,
        explain: 'iterator.remove() hoac removeIf cap nhat modCount dung cach. list.remove trong for-each gay CME.'
      },
      {
        q: 'removeIf tra ve gi?',
        options: ['void', 'boolean (co phan tu bi xoa khong)', 'so luong da xoa', 'List moi'],
        answer: 1,
        explain: 'removeIf tra ve boolean: true neu co it nhat mot phan tu bi xoa. De dem so luong, so sanh size truoc/sau.'
      }
    ],
    related: ['collections-001', 'collections-002'],
    tags: ['Iterator', 'ConcurrentModificationException', 'modCount', 'removeIf', 'fail-fast']
  },
  {
    id: 'lesson-collections-024',
    track: 'collections',
    order: 24,
    title: 'TreeMap và NavigableMap: duyệt ngược và lấy-xoá nguyên tử (descendingMap, pollFirstEntry, pollLastEntry)',
    level: 'senior',
    minutes: 25,
    goals: [
      'Hiểu descendingMap/descendingKeySet/descendingIterator duyệt TreeMap từ khóa lớn nhất về nhỏ nhất',
      'Dùng pollFirstEntry/pollLastEntry để lấy và xoá entry ở đầu/cuối cây trong một thao tác',
      'Kết hợp headMap với descendingIterator để lấy N sự kiện mới nhất trước thời điểm T',
      'Biết TreeMap không thread-safe và khi nào chọn ConcurrentSkipListMap'
    ],
    body: `**Tóm tắt:** TreeMap (cây đỏ-đen) không chỉ duyệt từ khóa nhỏ nhất lên lớn nhất. NavigableMap cung cấp {{descendingMap}}/{{descendingKeySet}}/{{descendingIterator}} để duyệt ngược (từ lớn nhất về nhỏ nhất), và {{pollFirstEntry}}/{{pollLastEntry}} để lấy và xoá entry ở hai đầu cây trong một thao tác. Hai công cụ này rất hữu dụng cho lấy N sự kiện gần nhất trước thời gian T, xử lý hàng đợi hết hạn và top-N theo khóa.

### Duyệt ngược với descendingMap/descendingKeySet/descendingIterator
{{descendingMap()}} trả về một view của TreeMap với thứ tự ngược: khóa lớn nhất trở thành đầu tiên. {{descendingKeySet()}} trả về Set view, {{descendingIterator()}} trả về Iterator đi từ lớn nhất xuống nhỏ nhất. Tất cả đều là view, không sao chép dữ liệu, nên sửa qua view là sửa cây gốc.

Ví dụ lấy 3 khóa lớn nhất:
~~~java
TreeMap<Long, String> events = new TreeMap<>();
events.put(100L, "A"); events.put(200L, "B"); events.put(300L, "C");
Iterator<Long> it = events.descendingKeySet().iterator();
while (it.hasNext()) System.out.println(it.next()); // 300, 200, 100
~~~

Kết hợp với {{headMap}}: lấy N sự kiện mới nhất có thời gian <= beforeTime
~~~java
NavigableMap<Long, String> before = events.headMap(beforeTime, true);
Iterator<Map.Entry<Long, String>> it = before.descendingIterator();
int count = 0;
while (it.hasNext() && count < n) {
    System.out.println(it.next().getValue());
    count++;
}
~~~

### Lấy và xoá nguyên tử: pollFirstEntry/pollLastEntry
{{pollFirstEntry()}} lấy entry có khóa nhỏ nhất và xoá nó khỏi cây trong một thao tác; trả null nếu cây rỗng. {{pollLastEntry()}} tương tự cho khóa lớn nhất. Khác với {{firstEntry()}}/{{lastEntry()}} (chỉ xem, không xoá), poll* thao tác đọc + xoá nguyên tử — rất hữu dụng cho hàng đợi ưu tiên và xử lý sự kiện hết hạn.

~~~java
// Xử lý tác vụ hết hạn (key = thời gian hết hạn, value = số lượng)
long total = 0;
Map.Entry<Long, Integer> e = expiry.pollFirstEntry();
while (e != null && e.getKey() <= now) {
    total += e.getValue();
    e = expiry.pollFirstEntry();
}
~~~

Lưu ý: {{pollFirstEntry()}} đã xoá entry, nên không thể xem rồi quyết định. Nếu chỉ muốn peek dùng {{firstEntry()}}/{{lastEntry()}}.

### So sánh: floorEntry/ceilingEntry (chỉ đọc) vs poll (đọc + xoá)
| Phương thức | Thao tác | Cây bị thay đổi | Dùng khi |
|---|---|---|---|
| {{floorEntry}}/{{ceilingEntry}} | đọc entry gần nhất | không | tra cứu, báo giá, tìm lân cận |
| {{pollFirstEntry}}/{{pollLastEntry}} | đọc + xoá entry đầu/cuối | có | xử lý hết hạn, hàng đợi, top-N lấy ra |

### Lỗi hay gặp
- {{descendingMap}} view không sao chép: xóa qua view xóa cây gốc.
- {{pollFirstEntry}} trả null khi cây rỗng, phải kiểm tra null trước khi {{getKey}}/{{getValue}}.
- {{firstEntry()}} trả entry bất biến: {{setValue()}} ném {{UnsupportedOperationException}}.
- TreeMap không thread-safe: nhiều thread cùng {{pollFirstEntry}} có thể race; dùng {{ConcurrentSkipListMap}} hoặc đồng bộ hóa.

### Ví dụ đời thực
Hệ thống xử lý hàng triệu sự kiện cảm biến, mỗi sự kiện có timestamp. Cần lấy 100 sự kiện mới nhất trước mốc T để phân tích: dùng {{headMap(T, true).descendingIterator()}} và dừng sau 100 phần tử — không quét toàn bộ cây. Hệ thống xử lý coupon hết hạn: TreeMap<expiryTime, couponId>, mỗi phút gọi {{pollFirstEntry()}} khi key <= now để hủy coupon — O(log n) mỗi lần, không quét hết danh sách.

### Trả lời mẫu khi phỏng vấn
Khi cần duyệt TreeMap theo thứ tự ngược, tôi dùng descendingMap() hoặc descendingIterator(), cả hai là view không sao chép nên O(1) để tạo. Nếu cần lấy và xử lý entry ở đầu hoặc cuối cây (ví dụ tác vụ hết hạn, hàng đợi ưu tiên), tôi dùng pollFirstEntry() hoặc pollLastEntry() — thao tác đọc và xoá nguyên tử, trả null nếu rỗng. Phân biệt rõ với firstEntry()/lastEntry() chỉ peek không xoá, và với floorEntry/ceilingEntry chỉ đọc không thay đổi cây. TreeMap không an toàn đa luồng, nên với truy cập đồng thời tôi dùng ConcurrentSkipListMap hoặc khóa toàn bộ khối lặp.

> Senior tip: pollFirstEntry/pollLastEntry là O(log n) và thao tác trực tiếp trên cây, không tạo iterator. Nếu cần lấy hàng loạt nhiều entry từ đầu cây, gọi pollFirstEntry() lặp lại từng cái tốn O(k log n); khi k lớn có thể không hiệu quả bằng cách duyệt iterator rồi xóa riêng. Chọn theo kích thước batch.

### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'Lấy N sự kiện mới nhất trước thời điểm T bằng descendingIterator',
        prompt: 'Viết phương thức topNBefore(TreeMap<Long, String> events, long beforeTime, int n) trả về tối đa n mô tả của các sự kiện có thời gian <= beforeTime, được sắp xếp mới nhất trước (khóa lớn nhất trước). Dùng headMap(beforeTime, true) và descendingMap/descendingIterator. beforeTime < 0 hoặc n <= 0 trả danh sách rỗng.',
        starter: 'import java.util.*;\n\nclass Solution {\n    public List<String> topNBefore(TreeMap<Long, String> events, long beforeTime, int n) {\n        // TODO: dùng headMap(beforeTime, true) + descendingMap để lấy tối đa n sự kiện mới nhất\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        int pass = 0, total = 0;\n        TreeMap<Long, String> ev1 = new TreeMap<>();\n        ev1.put(100L, "A"); ev1.put(200L, "B"); ev1.put(300L, "C"); ev1.put(400L, "D");\n        total++; java.util.List<String> r1 = s.topNBefore(ev1, 350L, 2);\n        if (r1.equals(java.util.List.of("C", "B"))) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: " + r1);\n        total++; java.util.List<String> r2 = s.topNBefore(new TreeMap<>(), 100L, 5);\n        if (r2.isEmpty()) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: " + r2);\n        total++; java.util.List<String> r3 = s.topNBefore(ev1, 50L, 5);\n        if (r3.isEmpty()) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3: " + r3);\n        total++; java.util.List<String> r4 = s.topNBefore(ev1, 200L, 10);\n        if (r4.equals(java.util.List.of("B", "A"))) { pass++; System.out.println("PASS t4"); } else System.out.println("FAIL t4: " + r4);\n        total++; java.util.List<String> r5 = s.topNBefore(ev1, 300L, 0);\n        if (r5.isEmpty()) { pass++; System.out.println("PASS t5"); } else System.out.println("FAIL t5: " + r5);\n        System.out.println("RESULT " + pass + "/" + total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public List<String> topNBefore(TreeMap<Long, String> events, long beforeTime, int n) {\n        List<String> result = new ArrayList<>();\n        if (n <= 0) return result;\n        NavigableMap<Long, String> before = events.headMap(beforeTime, true);\n        for (Map.Entry<Long, String> e : before.descendingMap().entrySet()) {\n            if (result.size() >= n) break;\n            result.add(e.getValue());\n        }\n        return result;\n    }\n}',
        hints: ['headMap(beforeTime, true) lấy các sự kiện có thời gian <= beforeTime', 'descendingMap() đảo ngược thứ tự để lấy mới nhất trước', 'Dùng for-each trên entrySet() và dừng khi đủ n phần tử'],
        explain: 'Starter throw TODO nên không pass. Reference dùng headMap để lọc sự kiện trước mốc, descendingMap() đảo thứ tự, for-each lấy tối đa n phần tử mới nhất đầu tiên.'
      },
      {
        title: 'Xoá tác vụ hết hạn bằng pollFirstEntry',
        prompt: 'Viết phương thức drainExpired(TreeMap<Long, Integer> expiry, long now) xoá và trả về tổng số lượng (value) của các entry có khóa <= now. Dùng firstEntry() để peek và pollFirstEntry() để lấy-xoá nguyên tử. Nếu cây rỗng hoặc không có entry hết hạn, trả 0.',
        starter: 'import java.util.*;\n\nclass Solution {\n    public long drainExpired(TreeMap<Long, Integer> expiry, long now) {\n        // TODO: dùng firstEntry() peek và pollFirstEntry() lấy-xoá entry có key <= now\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        int pass = 0, total = 0;\n        TreeMap<Long, Integer> ex1 = new TreeMap<>();\n        ex1.put(10L, 5); ex1.put(20L, 3); ex1.put(30L, 2);\n        total++; long r1 = s.drainExpired(ex1, 25L);\n        if (r1 == 8L && ex1.size() == 1 && ex1.firstKey() == 30L) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: " + r1 + " size=" + ex1.size());\n        total++; long r2 = s.drainExpired(new TreeMap<>(), 100L);\n        if (r2 == 0L) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: " + r2);\n        total++; TreeMap<Long, Integer> ex3 = new TreeMap<>();\n        ex3.put(100L, 10); ex3.put(200L, 20);\n        long r3 = s.drainExpired(ex3, 50L);\n        if (r3 == 0L && ex3.size() == 2) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3: " + r3 + " size=" + ex3.size());\n        total++; TreeMap<Long, Integer> ex4 = new TreeMap<>();\n        ex4.put(10L, 1); ex4.put(20L, 2); ex4.put(30L, 3);\n        long r4 = s.drainExpired(ex4, 30L);\n        if (r4 == 6L && ex4.isEmpty()) { pass++; System.out.println("PASS t4"); } else System.out.println("FAIL t4: " + r4 + " size=" + ex4.size());\n        total++; TreeMap<Long, Integer> ex5 = new TreeMap<>();\n        ex5.put(10L, 5); ex5.put(20L, 3);\n        long r5 = s.drainExpired(ex5, 20L);\n        if (r5 == 8L && ex5.isEmpty()) { pass++; System.out.println("PASS t5"); } else System.out.println("FAIL t5: " + r5 + " size=" + ex5.size());\n        System.out.println("RESULT " + pass + "/" + total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public long drainExpired(TreeMap<Long, Integer> expiry, long now) {\n        long total = 0;\n        Map.Entry<Long, Integer> e = expiry.firstEntry();\n        while (e != null && e.getKey() <= now) {\n            total += e.getValue();\n            expiry.pollFirstEntry();\n            e = expiry.firstEntry();\n        }\n        return total;\n    }\n}',
        hints: ['firstEntry() peek entry có khóa nhỏ nhất mà không xoá', 'pollFirstEntry() lấy và xoá entry đầu tiên, trả null nếu rỗng', 'Lặp finché entry đầu tiên có key <= now'],
        explain: 'Starter throw TODO nên không pass. Reference dùng firstEntry() để peek, pollFirstEntry() để lấy-xoá, cộng dồn value của các entry hết hạn (key <= now).'
      }
    ],
    check: [
      {
        q: 'descendingMap() trên TreeMap trả về gì?',
        options: ['Bản sao của TreeMap theo thứ tự ngược', 'View của TreeMap theo thứ tự ngược', 'TreeMap mới đã sx ngược', 'null'],
        answer: 1,
        explain: 'descendingMap() trả về view (không sao chép dữ liệu), nhìn cùng cây gốc nhưng thứ tự ngược. Sửa qua view là sửa cây gốc.'
      },
      {
        q: 'pollFirstEntry() trả về gì khi TreeMap rỗng?',
        options: ['NoSuchElementException', 'null', 'Entry đầu tiên', 'IllegalStateException'],
        answer: 1,
        explain: 'pollFirstEntry() trả null khi cây rỗng, khác với firstEntry() ném NoSuchElementException. Phải kiểm tra null trước khi lấy getKey/getValue.'
      }
    ],
    related: ['collections-011', 'collections-004'],
    tags: ['TreeMap', 'NavigableMap', 'descendingMap', 'pollFirstEntry', 'pollLastEntry', 'headMap']
  },
  {
    id: 'lesson-collections-025',
    track: 'collections',
    order: 25,
    title: 'Iterator fail-fast sâu hơn: CME khi nào đến khi nào không, sửa cấu trúc vs sửa giá trị, Map view',
    level: 'senior',
    minutes: 25,
    goals: [
      'Hiểu ConcurrentModificationException không chỉ do đa luồng, mà cả trong một thread khi sửa cấu trúc bằng đường dẫn khác',
      'Biết next() kiểm tra modCount nhưng hasNext() không, dẫn đến lỗi im lặng khi xoá phần tử cuối cùng',
      'Phân biệt sửa cấu trúc (tăng modCount, gây CME) và sửa giá trị (không tăng modCount, an toàn khi đang lặp)',
      'Dùng iterator.remove() trên Map view (entrySet/keySet/values) an toàn hơn map.remove() trong khi đang lặp'
    ],
    body: `**Tóm tắt:** ConcurrentModificationException (CME) không chỉ xuất hiện khi nhiều thread cùng sửa; ngay cả trong một thread, sửa cấu trúc collection bằng đường dẫn khác (list.add, map.remove) trong khi đang lặp cũng gây CME. Iterator.fail-fast chỉ là một heuristic: modCount được kiểm tra trong next(), không phải trong hasNext(), nên có thể xoá phần tử cuối cùng mà không ném exception. Bài này đi sâu vào những trường hợp CME đến và không đến, sự khác biệt giữa sửa cấu trúc và sửa giá trị, và cách xử lý an toàn khi duyệt Map view.

### CME trong một thread: không chỉ là lỗi đa luồng
Tên exception gợi ý race condition, nhưng cơ chế fail-fast trước hết là để bắt lỗi logic trong một thread. ArrayList giữ modCount tăng mỗi lần thay đổi cấu trúc (add, remove, clear). Khi tạo iterator, expectedModCount được chép từ modCount. Mỗi lần next() được gọi, iterator so sánh hai giá trị; nếu khác -> ném CME.

~~~java
List<String> ids = new ArrayList<>(List.of("a", "b", "c"));
for (String id : ids) {
    if (id.equals("b")) ids.add("d"); // sửa cấu trúc bằng đường dẫn khác
}
// CME được ném ở lần next() tiếp theo sau add
~~~

for-each cũng dùng iterator bên trong, nên bị ảnh hưởng như vòng for với iterator thủ công.

### next() kiểm tra modCount, hasNext() không
CME chỉ được ném khi next() được gọi. Điều này dẫn đến bẫy kinh điển: nếu phần tử bị xoá là phần tử cuối cùng của vòng lặp, không còn lệnh next() nào nữa để phát hiện, vòng lặp kết thúc bình thường mà kết quả vẫn đúng — unit test xanh, production có thể hỏng ngày mai khi dữ liệu thay đổi.

~~~java
List<String> list = new ArrayList<>(List.of("a", "b"));
Iterator<String> it = list.iterator();
it.next(); // "a"
it.remove(); // xoá "a", modCount tăng
it.hasNext(); // true, không kiểm tra modCount
it.next(); // "b", modCount đã được kiểm tra ở đây
~~~

### Sửa cấu trúc vs sửa giá trị: những gì an toàn khi đang lặp
Không phải mọi thao tác "sửa" đều làm modCount nhảy:
- Sửa cấu trúc (tăng modCount, gây CME nếu đang lặp): add, remove, clear, put key mới vào Map.
- Sửa giá trị (không tăng modCount, an toàn khi đang lặp): list.set(i, x), entry.setValue(v), put đè lên key đã có trong Map.

Ví dụ an toàn: cập nhật trạng thái đơn hàng trong khi duyệt
~~~java
for (Order o : orders) {
    if (o.isCancelled()) o.setStatus(OrderStatus.CANCELLED); // set giá trị, an toàn
}
~~~

Ví dụ bị CME: xoá đơn đã hủy trong khi duyệt
~~~java
for (Order o : orders) { // CME nếu orders.remove(o) được gọi
    if (o.isCancelled()) orders.remove(o);
}
~~~

### Map view: entrySet, keySet, values là cửa nhìn vào bản gốc
Iterator của map.entrySet(), keySet(), values() chia sẻ modCount của map. Xoá qua iterator.remove() trên entry iterator là an toàn (cập nhật modCount cho cả map và iterator), nhưng xoá qua map.remove(key) trong khi đang lặp entrySet khiến iterator khác ném CME.

~~~java
Map<String, Integer> map = new HashMap<>();
map.put("a", 1); map.put("b", 2);
for (Map.Entry<String, Integer> e : map.entrySet()) {
    if (e.getValue() > 1) map.remove(e.getKey()); // CME: sửa cấu trúc bằng đường khác
}
// Đúng: dùng iterator.remove()
for (Iterator<Map.Entry<String, Integer>> it = map.entrySet().iterator(); it.hasNext(); ) {
    Map.Entry<String, Integer> e = it.next();
    if (e.getValue() > 1) it.remove(); // an toàn
}
~~~

### CME là heuristic, không phải hợp đồng
modCount là int thường, không volatile, không cập nhật nguyên tử. Trong hệ thống nhiều thread, CME chỉ là triệu chứng: có khi không phát hiện race, có khi báo oan. CME không phải cơ chế đồng bộ hóa. Trong đa luồng, phải khóa toàn bộ khối lặp hoặc dùng cấu trúc an toàn (ConcurrentHashMap, CopyOnWriteArrayList).

### Lỗi hay gặp
- Dùng for-each và gọi collection.remove() bên trong -> CME.
- Bắt CME rồi chạy lại vòng lặp -> che lỗi, không xử lý nguyên nhân.
- Dùng map.remove(key) trong vòng lặp for-each trên entrySet -> CME.
- Suy rằng CME chỉ xảy ra trong đa luồng -> bỏ qua lỗi logic đơn luồng.

### Ví dụ đời thực
Hệ thống xử lý đơn hàng: duyệt danh sách đơn hàng để cập nhật trạng thái (set, an toàn), đồng thời đơn bị hủy được chuyển sang hàng đợi khác (remove, gây CME nếu dùng for-each). Sửa bằng cách dùng iterator.remove() cho đơn bị hủy, và setStatus() cho đơn còn lại. Trong hệ thống nhiều đơn xử lý song song, dùng ConcurrentHashMap hoặc khóa danh sách trong toàn bộ thời gian duyệt.

### Trả lời mẫu khi phỏng vấn
ConcurrentModificationException không chỉ do nhiều thread; ngay cả trong một thread, sửa cấu trúc collection bằng đường dẫn khác khi đang lặp cũng gây CME. Iterator kiểm tra modCount trong next(), không phải trong hasNext(), nên xoá phần tử cuối cùng có thể không ném lỗi. Khi cần xoá phần tử trong khi duyệt, tôi dùng iterator.remove() hoặc removeIf nếu không cần iterator khác. Sửa giá trị qua list.set() hoặc entry.setValue() không tăng modCount nên an toàn. Trong đa luồng, CME là heuristic không phải hợp đồng, nên tôi đồng bộ hóa toàn bộ khối lặp hoặc dùng ConcurrentHashMap/CopyOnWriteArrayList tùy tình huống.

> Senior tip: Khi xoá nhiều phần tử, removeIf thường nhanh hơn iterator.remove() trên ArrayList vì chỉ nén mảng một lần. Nhưng removeIf cũng tăng modCount, nên bất kỳ iterator nào được tạo trước đó và dùng tiếp sẽ ném CME. Nếu cần xoá và duyệt cùng lúc, hãy chọn iterator.remove() hoặc tạo danh sách mới thay vì sửa chỗ tại.

### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'Xoá đơn đã hủy trong khi duyệt bằng iterator.remove',
        prompt: 'Viết phương thức removeCancelled(List<String> orders) xoá tất cả phần tử có giá trị "CANCELLED" trong khi duyệt bằng iterator.remove(). Trả về số lượng phần tử đã xoá. KHÔNG dùng for-each kết hợp orders.remove() (sẽ gây CME).',
        starter: 'import java.util.*;\n\nclass Solution {\n    public int removeCancelled(List<String> orders) {\n        // TODO: dùng iterator.remove() xoá phần tử "CANCELLED", trả về số lượng đã xoá\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        int pass = 0, total = 0;\n        java.util.List<String> o1 = new java.util.ArrayList<>(java.util.List.of("A", "CANCELLED", "B", "CANCELLED", "C"));\n        total++; int r1 = s.removeCancelled(o1);\n        if (r1 == 2 && o1.equals(java.util.List.of("A", "B", "C"))) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: r=" + r1 + " list=" + o1);\n        total++; java.util.List<String> o2 = new java.util.ArrayList<>(java.util.List.of("X", "Y", "Z"));\n        int r2 = s.removeCancelled(o2);\n        if (r2 == 0 && o2.equals(java.util.List.of("X", "Y", "Z"))) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: r=" + r2 + " list=" + o2);\n        total++; java.util.List<String> o3 = new java.util.ArrayList<>(java.util.List.of("CANCELLED", "CANCELLED"));\n        int r3 = s.removeCancelled(o3);\n        if (r3 == 2 && o3.isEmpty()) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3: r=" + r3 + " size=" + o3.size());\n        total++; java.util.List<String> o4 = new java.util.ArrayList<>(java.util.List.of("CANCELLED"));\n        int r4 = s.removeCancelled(o4);\n        if (r4 == 1 && o4.isEmpty()) { pass++; System.out.println("PASS t4"); } else System.out.println("FAIL t4: r=" + r4 + " size=" + o4.size());\n        System.out.println("RESULT " + pass + "/" + total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public int removeCancelled(List<String> orders) {\n        int removed = 0;\n        Iterator<String> it = orders.iterator();\n        while (it.hasNext()) {\n            if ("CANCELLED".equals(it.next())) {\n                it.remove();\n                removed++;\n            }\n        }\n        return removed;\n    }\n}',
        hints: ['Dùng Iterator<String> it = orders.iterator()', 'Gọi it.next() rồi kiểm tra giá trị, nếu là "CANCELLED" gọi it.remove()', 'it.remove() xoá phần tử vừa trả về bởi it.next(), cập nhật modCount đúng cách'],
        explain: 'Starter throw TODO nên không pass. Reference dùng iterator để duyệt và it.remove() xoá phần tử đã hủy, cập nhật modCount nên không gây CME.'
      },
      {
        title: 'Xoá entry của Map qua entrySet iterator',
        prompt: 'Viết phương thức removeNonPositive(Map<String, Integer> map) xoá tất cả entry có giá trị <= 0 bằng iterator trên map.entrySet(). Trả về số lượng entry đã xoá. KHÔNG dùng map.remove(key) trong vòng lặp for-each (sẽ gây CME).',
        starter: 'import java.util.*;\n\nclass Solution {\n    public int removeNonPositive(Map<String, Integer> map) {\n        // TODO: dùng iterator trên map.entrySet(), gọi it.remove() cho entry có value <= 0\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
        tests: 'public class Main {\n    public static void main(String[] args) {\n        Solution s = new Solution();\n        int pass = 0, total = 0;\n        java.util.Map<String, Integer> m1 = new java.util.HashMap<>();\n        m1.put("a", 1); m1.put("b", 0); m1.put("c", -1); m1.put("d", 2);\n        total++; int r1 = s.removeNonPositive(m1);\n        if (r1 == 2 && m1.equals(java.util.Map.of("a", 1, "d", 2))) { pass++; System.out.println("PASS t1"); } else System.out.println("FAIL t1: r=" + r1 + " map=" + m1);\n        total++; java.util.Map<String, Integer> m2 = new java.util.HashMap<>();\n        m2.put("x", 5); m2.put("y", 10);\n        int r2 = s.removeNonPositive(m2);\n        if (r2 == 0 && m2.size() == 2) { pass++; System.out.println("PASS t2"); } else System.out.println("FAIL t2: r=" + r2 + " size=" + m2.size());\n        total++; java.util.Map<String, Integer> m3 = new java.util.HashMap<>();\n        m3.put("p", 0); m3.put("q", -5);\n        int r3 = s.removeNonPositive(m3);\n        if (r3 == 2 && m3.isEmpty()) { pass++; System.out.println("PASS t3"); } else System.out.println("FAIL t3: r=" + r3 + " size=" + m3.size());\n        System.out.println("RESULT " + pass + "/" + total);\n    }\n}',
        reference: 'import java.util.*;\n\nclass Solution {\n    public int removeNonPositive(Map<String, Integer> map) {\n        int removed = 0;\n        Iterator<Map.Entry<String, Integer>> it = map.entrySet().iterator();\n        while (it.hasNext()) {\n            Map.Entry<String, Integer> e = it.next();\n            if (e.getValue() <= 0) {\n                it.remove();\n                removed++;\n            }\n        }\n        return removed;\n    }\n}',
        hints: ['Dùng Iterator<Map.Entry<String, Integer>> it = map.entrySet().iterator()', 'Kiểm tra e.getValue() <= 0 rồi gọi it.remove()', 'it.remove() trên entry iterator an toàn và cập nhật modCount của map'],
        explain: 'Starter throw TODO nên không pass. Reference dùng iterator trên entrySet để xoá entry có giá trị <= 0, it.remove() an toàn không gây CME.'
      }
    ],
    check: [
      {
        q: 'ConcurrentModificationException được ném ở phương thức nào của Iterator?',
        options: ['hasNext()', 'next()', 'remove()', 'iterator()'],
        answer: 1,
        explain: 'CME chỉ được ném trong next() khi modCount khác expectedModCount. hasNext() không kiểm tra modCount, nên xoá phần tử cuối cùng có thể không ném lỗi.'
      },
      {
        q: 'Thao tác nào KHÔNG tăng modCount, do đó an toàn khi đang lặp?',
        options: ['list.add(x)', 'list.remove(x)', 'list.set(i, x)', 'list.clear()'],
        answer: 2,
        explain: 'list.set(i, x) sửa giá trị thay phần tử, không thay đổi cấu trúc nên không tăng modCount. add, remove, clear thay đổi cấu trúc và tăng modCount.'
      },
      {
        q: 'Dùng map.remove(key) trong vòng lặp for-each trên map.entrySet() có gì xảy ra?',
        options: ['An toàn', 'ConcurrentModificationException', 'NullPointerException', 'Không có gì'],
        answer: 1,
        explain: 'map.remove(key) là sửa cấu trúc bằng đường dẫn khác, làm modCount của map nhảy nhưng iterator trên entrySet không biết -> CME ở lần next() tiếp theo. Phải dùng iterator.remove().'
      }
    ],
    related: ['collections-004', 'collections-011'],
    tags: ['Iterator', 'ConcurrentModificationException', 'modCount', 'fail-fast', 'entrySet', 'map.remove']
  },
{
  id: 'lesson-collections-026',
  track: 'collections',
  order: 26,
  title: 'TreeMap và NavigableMap theo thời gian thật: múi giờ, DST và cửa sổ bán mở',
  level: 'senior',
  minutes: 25,
  goals: [
    'Phân biệt Instant, LocalDateTime và ZonedDateTime/OffsetDateTime, và biết kiểu nào dùng để lưu sự kiện, kiểu nào dùng để hiển thị lịch hẹn',
    'Giải thích DST: một ngày có 23 hoặc 25 giờ, gap (khoảng trống) và overlap (trùng), và cách ZoneRules phát hiện',
    'Dùng subMap/headMap/tailMap bán mở [from, to) để báo cáo theo ngày/mốc mà không trùng lặp ở mốc biên',
    'Tìm khung giờ trống bằng TreeMap với con trỏ, xử lý booking bắt đầu trước cửa sổ làm việc'
  ],
  body: `**Tóm tắt:** {{TreeMap}} là {{Map}} giữ cặp khóa-giá trị đã sắp xếp theo khóa, nên nó không chỉ tra đúng một giá trị mà còn trả lời câu hỏi "mốc gần nhất" và "khoảng". Với dữ liệu thời gian, quyết định then chốt là chọn đúng kiểu thời điểm: {{Instant}} là một điểm trên dòng thời gian tuyệt đối (UTC), {{LocalDateTime}} là đồng hồ trên tường mà không kèm múi giờ, còn {{ZonedDateTime}} là đồng hồ kèm quy tắc múi giờ, kể cả chuyển giờ mùa xuân/autumn. Một ngày ở múi giờ có DST chỉ có 23 hoặc 25 giờ, nên cửa sổ ngày phải bán mở từ 00:00 đến 00:00 hôm sau và tính bằng mốc có zone, không được giả định 24 giờ. Bài này đi từ ba kiểu thời điểm, qua DST và {{subMap}}, đến bài tìm khung giờ trống bằng TreeMap.

### Ba kiểu thời điểm và vì sao không thay nhau

{{Instant}} là một điểm trên dòng thời gian tuyệt đối, đo bằng giây (và nano) tính từ 1970-01-01T00:00:00Z. Nó không có múi giờ và không có "giờ địa phương": {{Instant.parse("2026-03-08T07:30:00Z")}} luôn là 07:30 UTC, bất kể ai ở đâu. Dùng để lưu timestamp sự kiện, so sánh, tính độ trễ, làm mốc cho metric.

{{LocalDateTime}} là ngày + giờ + phút + nano trên đồng hồ "trên tường", nhưng không nói đây là giờ của đâu. {{LocalDateTime.of(2026, 3, 8, 3, 30)}} chỉ là một con số; nó có thể là 03:30 ở New York, 08:30 ở Berlin, hoặc 10:30 ở Tokyo, và ba giá trị đó là ba Instant khác nhau. Vì vậy không được so sánh hai LocalDateTime với ý nghĩa "thời điểm thực" khi chúng có thể đến từ hai múi giờ.

{{ZonedDateTime}} là {{LocalDateTime}} cộng {{ZoneId}} (quy tắc múi giờ, gồm lịch DST). {{OffsetDateTime}} là {{LocalDateTime}} cộng một offset cố định, không biết lịch DST. Khi bạn cần "lúc này là mấy giờ ở khu vực đó" hoặc một sự kiện có quy tắc múi giờ, dùng {{ZonedDateTime}}; khi chỉ cần offset tại một thời điểm, {{OffsetDateTime}} đủ.

Ví dụ cụ thể: {{Instant.parse("2026-03-08T07:30:00Z")}} là 07:30 UTC. Ở New York (múi giờ -04:00 sau khi DST bắt đầu lúc 07:00 UTC) đó là 03:30; ở Berlin (CET, +01:00, vì DST châu Âu bắt đầu 29/3) đó là 08:30. Cùng một Instant, hai LocalDateTime khác nhau. Nếu bạn chỉ lưu {{LocalDateTime}} "2026-03-08T03:30" mà không kèm zone, người sau không biết đó là giờ nào; nếu bạn lưu {{Instant}} thì luôn xác định được.

Quy tắc thực tế: sự kiện/log/metric dùng {{Instant}} hoặc {{OffsetDateTime}}; lịch hẹn, ca làm việc, "mở cửa 08:00–17:00" dùng {{LocalDateTime}} kèm {{ZoneId}} riêng (vì khách quan sát đồng hồ địa phương); khi hiển thị, chuyển theo zone người dùng.

~~~java
Instant t = Instant.parse("2026-03-08T07:30:00Z");
System.out.println(t.atZone(ZoneId.of("America/New_York"))); // 2026-03-08T03:30:00-04:00[America/New_York]
System.out.println(t.atZone(ZoneId.of("Europe/Berlin")));     // 2026-03-08T08:30:00+01:00[Europe/Berlin]
System.out.println(t.toInstant());                            // cùng Instant, không đổi
~~~

### DST: ngày 23/25 giờ, gap và overlap

DST (daylight saving time, giờ tiết kiệm điện) là việc bù/ngược giờ một giờ trong một số tuần để ban ngày có nhiều ánh sáng hơn. Ở Mỹ, 2026 DST bắt đầu Chủ nhật 8/3 và kết thúc Chủ nhật 1/11; ở châu Âu là 29/3 và 25/10. Không phải múi giờ nào cũng có DST: UTC và Asia/Ho_Chi_Minh không có.

Có hai tình huống đặc biệt:

- **Gap (khoảng trống):** ngày 8/3 lúc 02:00 đồng hồ nhảy sang 03:00, nên 02:00–03:00 không tồn tại. {{LocalDateTime.of(2026, 3, 8, 2, 30).atZone(ZoneId.of("America/New_York"))}} không ném exception; JDK dời thời gian về sau theo gap, cho ra 03:30 với offset -04:00. Nếu bạn tự cộng 1 giờ trên LocalDateTime, bạn có thể ra một "lúc" không tồn tại.
- **Overlap (trùng):** ngày 1/11, 01:00–02:00 xảy ra hai lần (lần đầu -04:00, lần sau -05:00). {{atZone}} chọn offset trước (lần đầu). Nếu bạn cần biết có trùng, dùng {{ZoneId.getRules().getValidOffsets(localDateTime)}}: trả về 0 offset cho gap, 2 offset cho overlap, 1 offset cho lúc bình thường.

Một ngày tính bằng mốc có zone là độ dài thực tế:

~~~java
ZoneId ny = ZoneId.of("America/New_York");
LocalDate gapDay = LocalDate.of(2026, 3, 8);
LocalDate overlapDay = LocalDate.of(2026, 11, 1);
System.out.println(Duration.between(gapDay.atStartOfDay(ny), gapDay.plusDays(1).atStartOfDay(ny)).toHours()); // 23
System.out.println(Duration.between(overlapDay.atStartOfDay(ny), overlapDay.plusDays(1).atStartOfDay(ny)).toHours()); // 25
System.out.println(LocalDateTime.of(2026, 3, 8, 2, 30).atZone(ny)); // 2026-03-08T03:30:00-04:00[America/New_York]
System.out.println(ny.getRules().getValidOffsets(LocalDateTime.of(2026, 3, 8, 2, 30)).size()); // 0 (gap)
System.out.println(ny.getRules().getValidOffsets(LocalDateTime.of(2026, 11, 1, 1, 30)).size()); // 2 (overlap)
~~~

{{atStartOfDay(zone)}} (có zone) xử lý cả trường hợp 00:00 bị gap/overlap ở một số múi giờ; {{atStartOfDay()}} (không zone) chỉ là 00:00 local và không biết quy tắc. {{plusDays(1)}} trên {{LocalDateTime}} là +1 ngày lịch, không phải +24 giờ tuyệt đối; trên {{Instant}}, {{plus(1, ChronoUnit.DAYS)}} là +24 giờ. Đừng dùng {{LocalDateTime.plusDays}} để suy ra mốc instant của ranh giới ngày nếu cần chính xác theo giờ địa phương.

### Cửa sổ bán mở: [from, to) là mặc định

{{NavigableMap.subMap(from, to)}} tương đương {{subMap(from, true, to, false)}}, tức cửa sổ bán mở **từ (bao gồm) đến (không bao gồm)**: khóa bằng {{from}} nằm trong, khóa bằng {{to}} không nằm. {{headMap(to)}} là {{< to}} (loại {{to}}), {{tailMap(from)}} là {{>= from}} (bao gồm {{from}}). Bạn có thể chỉ định rõ bằng {{subMap(from, fromInclusive, to, toInclusive)}}.

Lý do bán mở rất thực tế: nếu bạn lấy cửa sổ ngày [00:00 hôm nay, 00:00 mai] **cả hai đầu đều bao gồm**, một booking bắt đầu đúng 00:00 mai sẽ bị tính cả trong hôm nay và hôm mai. Với [00:00 hôm nay, 00:00 mai), booking lúc 00:00 mai chỉ thuộc hôm mai.

~~~java
NavigableMap<LocalDateTime, Booking> byStart = new TreeMap<>();
LocalDate day = LocalDate.of(2026, 3, 8);
LocalDateTime from = day.atStartOfDay();
LocalDateTime to = day.plusDays(1).atStartOfDay();
NavigableMap<LocalDateTime, Booking> today = byStart.subMap(from, true, to, false); // [from, to)
~~~

Cửa sổ là **view sống**: thay đổi {{byStart}} ({{put}}/{{remove}}) là nhìn thấy ngay trong {{today}}, và ngược lại. Vì vậy không sửa cấu trúc {{byStart}} trong khi lặp {{today}} (sẽ gây CME); nếu cần lặp chắc chắn, lặp bản sao hoặc chặn sửa trong suốt lặp. Cửa sổ với {{from}} > {{to}} ném {{IllegalArgumentException}}; cửa sổ rỗng {{from}} = {{to}} với bán mở vẫn hợp lệ.

### Tìm khung giờ trống bằng TreeMap

Giả sử {{TreeMap<LocalDateTime, LocalDateTime> bookings}} với khóa là bắt đầu booking, giá trị là kết thúc, và các booking không chồng lấn. Muốn tìm khung trống dài nhất/đầu tiên trong [workStart, workEnd) của một ngày:

1. Tạo con trỏ {{cursor}} = {{workStart}}.
2. Xem booking nào bắt đầu trước {{workStart}} và kết thúc sau {{workStart}} (dùng {{headMap(workStart, false).lastEntry()}}); nếu có, đặt {{cursor}} = kết thúc booking đó, vì nó đang chiếm từ {{workStart}}.
3. Duyệt {{subMap(workStart, workEnd)}} theo thứ tự khóa. Với mỗi booking:
   - nếu nó kết thúc trước hoặc đúng {{cursor}}: bỏ qua (đã nằm trong quá khứ của con trỏ);
   - nếu nó bắt đầu sau {{cursor}}: khoảng trống {{cursor}} → {{booking.start}}; nếu đủ dài thì trả về {{cursor}};
   - đặt {{cursor}} = max({{cursor}}, {{booking.end}}).
4. Sau vòng lặp, kiểm tra khoảng {{cursor}} → {{workEnd}}; đủ dài thì trả về {{cursor}}, không thì {{null}}.

Độ phức tạp: tìm cửa sổ O(log n) ({{subMap}}) và duyệt k booking trong ngày O(k), thay vì quét toàn bộ n booking. Vì TreeMap sắp xếp theo khóa, lần duyệt này tự đúng thứ tự thời gian; không cần sort lại.

Ví dụ, khung làm việc 08:00–12:00, booking 08:00–09:00 và 10:00–11:00, cần 1 giờ:

~~~
08:00  [B1 08:00-09:00]
09:00        (trống 1 giờ)
10:00              [B2 10:00-11:00]
11:00                    (trống)
12:00
~~~

Khung trống sớm nhất 1 giờ là 09:00–10:00, vì B1 kết thúc đúng 09:00 và cửa sổ bán mở không coi đó là chồng lấn. Nếu B2 bắt đầu 09:00 thay vì 10:00 thì 09:00 không còn trống.

Với biểu phí theo bậc (0đ/10 triệu/500 triệu...), {{floorEntry(amount)}} trả bậc có ngưỡng lớn nhất ≤ amount và là công cụ đúng; bài 015 có bài tập đầy đủ về phần này. Bài này giữ trọng tâm thời gian, nhưng cùng nguyên tắc: chọn mốc đúng (floor/ceiling/lower/higher) và dùng cửa sổ bán mở.

### Lỗi hay gặp

- Lưu {{LocalDateTime}} cho sự kiện cần so sánh tuyệt đối rồi so sánh như thời điểm: hai giá trị có thể là cùng một Instant hoặc khác Instant mà không ai biết. Dùng {{Instant}}/{{ZonedDateTime}} cho mốc, {{LocalDateTime}} + zone cho lịch.
- Tạo booking nằm trong gap (02:30 ngày 8/3 ở New York) rồi chuyển sang Instant: JDK dịch sang 03:30, nên booking "nhảy" giờ và có thể trùng/khớp sai. Kiểm tra {{getValidOffsets}} trước khi chấp nhận, hoặc lưu {{ZonedDateTime}}/{{Instant}} và validate.
- Cửa sổ inclusive cả hai đầu: booking đúng mốc biên bị đếm hai lần hoặc trùng với ngày kề.
- Dùng {{TreeMap}} đa luồng: nó không thread-safe. Nếu nhiều thread đọc/ghi, dùng {{Collections.synchronizedNavigableMap}} (khóa toàn bộ) hoặc {{ConcurrentSkipListMap}} (đọc/ghi nguyên tử, vẫn sắp xếp); bài 024 nói về {{pollFirstEntry}} và {{ConcurrentSkipListMap}}.
- Nhầm "1 giờ" của đồng hồ với 1 giờ Duration: với lịch hẹn, đồng hồ địa phương là thứ khách thấy; với SLA/billing vắt qua DST, phải dùng {{Instant}} và {{Duration}}, vì 1 ngày có thể 23/25 giờ.

### Ví dụ đời thực

Hệ thống đặt lịch chăm sóc khách hàng ở Mỹ, khoảng 50.000 cuộc hẹn/tháng, dashboard báo cáo theo ngày địa phương. Trước DST, báo cáo ngày 7/3 khớp với log. Sau 8/3, người vận hành thấy báo cáo ngày 8/3 thiếu 1 giờ so với danh sách log, trong khi một cuộc hẹn 02:30 trong log đã bị chuyển thành 03:30 và bị tính sang khung khác. Nguyên nhân: báo cáo dùng cố định 24 giờ và cửa sổ inclusive, còn dữ liệu hẹn là LocalDateTime; 02:30 không tồn tại trong gap, khi chuyển sang Instant JDK dịch lên 03:30. Điều tra: in {{getValidOffsets}} cho 02:30 (rỗng) và đo độ dài ngày bằng {{Duration.between(atStartOfDay(zone), ...)}} (23). Xử lý: dùng cửa sổ bán mở [00:00, 00:00 hôm sau) theo zone, validate booking không nằm trong gap, và tính metric/SLA bằng {{Instant}} + {{Duration}}. Kết quả: báo cáo khớp danh sách, thời gian SLA không bị lệch, và test có thêm hai ca 23/25 giờ để chống lỗi này.

### Trả lời mẫu khi phỏng vấn

"Khi dữ liệu có thời gian, tôi phân biệt ba thứ: Instant là điểm tuyệt đối trên UTC, LocalDateTime là đồng hồ tại chỗ không kèm múi giờ, và ZonedDateTime là lúc có quy tắc múi giờ. Với sự kiện tôi lưu Instant hoặc OffsetDateTime; với lịch hẹn tôi dùng LocalDateTime kèm ZoneId vì khách quan sát đồng hồ địa phương. Với báo cáo theo ngày, tôi không cộng 24 giờ: tôi lấy atStartOfDay(zone) của ngày và ngày kế tiếp rồi tính Duration, vì DST có ngày 23 hoặc 25 giờ. Với TreeMap, tôi dùng cửa sổ bán mở từ 00:00 đến 00:00 hôm sau để cuộc hẹn đúng nửa đêm không bị tính hai lần. Tìm khung trống tôi duyệt subMap của ngày theo thứ tự, giữ con trỏ và kiểm tra khoảng trống; độ phức tạp là O(log n) cộng số booking trong ngày."

> Senior tip: Với múi giờ có DST, đừng dùng 24 * 60 * 60 * 1000 để tính mốc ngày; hãy dùng atStartOfDay(zone) và Duration. Và đừng dùng LocalDateTime làm khóa khi cần so sánh giữa các múi giờ — hãy đổi sang Instant hoặc ZonedDateTime.

### Liên hệ phỏng vấn
`,
  exercises: [
    {
      title: 'Tìm khung giờ trống sớm nhất trong một ngày',
      prompt: 'Viết phương thức findFreeSlot(TreeMap<LocalDateTime, LocalDateTime> bookings, LocalDate day, Duration length, LocalTime workStart, LocalTime workEnd) trả về LocalDateTime đầu tiên trong [workStart, workEnd) của ngày day mà một khung dài length còn trống, hoặc null nếu không có. bookings có khóa là bắt đầu booking và giá trị là kết thúc; booking là nửa mở [start, end), nên booking kết thúc đúng lúc khung bắt đầu không chồng lấn, và booking bắt đầu đúng lúc khung kết thúc cũng không chồng lấn. Booking bắt đầu trước workStart nhưng kết thúc sau workStart vẫn chiếm từ workStart. Trả về null nếu length <= 0 hoặc workEnd <= workStart. Phải sửa không dùng dữ liệu ngoài cửa sổ làm việc.',
      starter: `import java.util.*;
import java.time.*;

class Solution {
    static LocalDateTime findFreeSlot(TreeMap<LocalDateTime, LocalDateTime> bookings, LocalDate day, Duration length, LocalTime workStart, LocalTime workEnd) {
        // TODO: dùng subMap cửa sổ bán mở [workStart, workEnd) của ngày và duyệt theo thứ tự để tìm khoảng trống đủ dài
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, java.util.function.BooleanSupplier c) {
        total++;
        try {
            if (c.getAsBoolean()) { passed++; System.out.println("PASS " + name); }
            else System.out.println("FAIL " + name);
        } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static LocalDateTime slot(TreeMap<LocalDateTime, LocalDateTime> b, String day, java.time.Duration len, String ws, String we) {
        return Solution.findFreeSlot(b, LocalDate.parse(day), len, LocalTime.parse(ws), LocalTime.parse(we));
    }
    static void eq(String name, LocalDateTime expected, LocalDateTime actual) {
        check(name, () -> expected == null ? actual == null : expected.equals(actual));
    }
    public static void main(String[] args) {
        TreeMap<LocalDateTime, LocalDateTime> empty = new TreeMap<>();
        eq("khong co booking -> 08:00", LocalDateTime.of(2026, 3, 8, 8, 0), slot(empty, "2026-03-08", Duration.ofHours(1), "08:00", "17:00"));
        TreeMap<LocalDateTime, LocalDateTime> two = new TreeMap<>();
        two.put(LocalDateTime.of(2026, 3, 8, 8, 0), LocalDateTime.of(2026, 3, 8, 9, 0));
        two.put(LocalDateTime.of(2026, 3, 8, 11, 0), LocalDateTime.of(2026, 3, 8, 12, 0));
        eq("hai booking chen nhau, can 2 gio -> 09:00", LocalDateTime.of(2026, 3, 8, 9, 0), slot(two, "2026-03-08", Duration.ofHours(2), "08:00", "17:00"));
        TreeMap<LocalDateTime, LocalDateTime> one = new TreeMap<>();
        one.put(LocalDateTime.of(2026, 3, 8, 8, 0), LocalDateTime.of(2026, 3, 8, 9, 0));
        eq("booking ket thuc duoc 09:00, can 1 gio -> 09:00", LocalDateTime.of(2026, 3, 8, 9, 0), slot(one, "2026-03-08", Duration.ofHours(1), "08:00", "17:00"));
        TreeMap<LocalDateTime, LocalDateTime> full = new TreeMap<>();
        full.put(LocalDateTime.of(2026, 3, 8, 8, 0), LocalDateTime.of(2026, 3, 8, 17, 0));
        eq("gio che trong -> null", null, slot(full, "2026-03-08", Duration.ofHours(1), "08:00", "17:00"));
        TreeMap<LocalDateTime, LocalDateTime> before = new TreeMap<>();
        before.put(LocalDateTime.of(2026, 3, 8, 7, 0), LocalDateTime.of(2026, 3, 8, 9, 0));
        eq("booking truoc window lock tu 08:00 -> 09:00", LocalDateTime.of(2026, 3, 8, 9, 0), slot(before, "2026-03-08", Duration.ofHours(1), "08:00", "17:00"));
        TreeMap<LocalDateTime, LocalDateTime> after = new TreeMap<>();
        after.put(LocalDateTime.of(2026, 3, 8, 9, 0), LocalDateTime.of(2026, 3, 8, 10, 0));
        eq("con thuc o truoc booking -> 08:00", LocalDateTime.of(2026, 3, 8, 8, 0), slot(after, "2026-03-08", Duration.ofHours(1), "08:00", "17:00"));
        eq("length 0 -> null", null, slot(one, "2026-03-08", Duration.ZERO, "08:00", "17:00"));
        eq("workEnd <= workStart -> null", null, slot(one, "2026-03-08", Duration.ofHours(1), "17:00", "17:00"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.time.*;

class Solution {
    static LocalDateTime findFreeSlot(TreeMap<LocalDateTime, LocalDateTime> bookings, LocalDate day, Duration length, LocalTime workStart, LocalTime workEnd) {
        if (length == null || length.isZero() || length.isNegative()) return null;
        if (workStart == null || workEnd == null || !workEnd.isAfter(workStart)) return null;
        LocalDateTime winStart = day.atTime(workStart);
        LocalDateTime winEnd = day.atTime(workEnd);
        LocalDateTime cursor = winStart;
        Map.Entry<LocalDateTime, LocalDateTime> before = bookings.headMap(winStart, false).lastEntry();
        if (before != null && before.getValue().isAfter(winStart)) cursor = before.getValue();
        for (Map.Entry<LocalDateTime, LocalDateTime> e : bookings.subMap(winStart, winEnd).entrySet()) {
            LocalDateTime bStart = e.getKey();
            LocalDateTime bEnd = e.getValue();
            if (bEnd.isBefore(cursor) || bEnd.equals(cursor)) continue;
            if (bStart.isAfter(cursor)) {
                if (Duration.between(cursor, bStart).compareTo(length) >= 0) return cursor;
            }
            if (bEnd.isAfter(cursor)) cursor = bEnd;
        }
        if (cursor.isBefore(winEnd) && Duration.between(cursor, winEnd).compareTo(length) >= 0) return cursor;
        return null;
    }
}`,
      hints: [
        'Tạo winStart = day.atTime(workStart), winEnd = day.atTime(workEnd); dùng bookings.headMap(winStart, false).lastEntry() để xử lý booking bắt đầu trước cửa sổ.',
        'Duyệt bookings.subMap(winStart, winEnd) (bán mở, nên booking bắt đầu đúng winEnd không lọt vào ngày này) và giữ cursor là mốc trống sớm nhất hiện tại.',
        'Trả về cursor ngay khi bStart sau cursor và khoảng trống đủ dài; cuối cùng kiểm tra từ cursor đến winEnd.'
      ],
      explain: `Starter throw TODO nên không pass. Reference xử lý booking bắt đầu trước cửa sổ bằng headMap(winStart, false).lastEntry(), rồi duyệt subMap bán mở [winStart, winEnd), giữ cursor và trả về khoảng trống đầu tiên đủ dài; cuối cùng kiểm tra phần còn lại đến winEnd. Hai test biên ở đây là booking kết thúc đúng 09:00 và booking bắt đầu trước 08:00 nhưng qua 08:00, cả hai đều phải xử lý đúng theo cửa sổ nửa mở.`
    },
    {
      title: 'Độ dài một ngày và DST theo múi giờ',
      prompt: 'Viết hai phương thức: (1) long hoursInDay(ZoneId zone, LocalDate day) trả về số giờ giữa 00:00 ngày day và 00:00 ngày kế tiếp theo zone (dùng atStartOfDay(zone), không giả định 24 giờ). (2) String dstKind(ZoneId zone, LocalDateTime dt) trả về "NONE" nếu dt tồn tại duy nhất, "GAP" nếu dt không tồn tại (gap), "OVERLAP" nếu dt xảy ra hai lần. Dùng zone.getRules().getValidOffsets(dt): danh sách rỗng là GAP, hai offset là OVERLAP, một offset là NONE.',
      starter: `import java.time.*;
import java.util.*;

class Solution {
    static long hoursInDay(ZoneId zone, LocalDate day) {
        // TODO: tính độ dài ngày bằng atStartOfDay(zone) của ngày và ngày kế tiếp
        throw new UnsupportedOperationException("TODO");
    }

    static String dstKind(ZoneId zone, LocalDateTime dt) {
        // TODO: dùng getValidOffsets để phân NONE/GAP/OVERLAP
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static void eqHours(String name, ZoneId zone, LocalDate day, long expected) {
        check(name, Solution.hoursInDay(zone, day) == expected);
    }
    static void eqKind(String name, ZoneId zone, String dt, String expected) {
        check(name, expected.equals(Solution.dstKind(zone, LocalDateTime.parse(dt))));
    }
    public static void main(String[] args) {
        ZoneId utc = ZoneId.of("UTC");
        ZoneId ny = ZoneId.of("America/New_York");
        ZoneId berlin = ZoneId.of("Europe/Berlin");
        eqHours("UTC 15/01/2026 -> 24", utc, LocalDate.of(2026, 1, 15), 24);
        eqHours("New York 08/03/2026 (bắt đầu DST) -> 23", ny, LocalDate.of(2026, 3, 8), 23);
        eqHours("New York 01/11/2026 (kết thúc DST) -> 25", ny, LocalDate.of(2026, 11, 1), 25);
        eqHours("Berlin 29/03/2026 -> 23", berlin, LocalDate.of(2026, 3, 29), 23);
        eqHours("Berlin 25/10/2026 -> 25", berlin, LocalDate.of(2026, 10, 25), 25);
        eqKind("gap 02:30 New York 08/03 -> GAP", ny, "2026-03-08T02:30", "GAP");
        eqKind("overlap 01:30 New York 01/11 -> OVERLAP", ny, "2026-11-01T01:30", "OVERLAP");
        eqKind("UTC 15/01 12:00 -> NONE", utc, "2026-01-15T12:00", "NONE");
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.util.*;

class Solution {
    static long hoursInDay(ZoneId zone, LocalDate day) {
        return Duration.between(day.atStartOfDay(zone), day.plusDays(1).atStartOfDay(zone)).toHours();
    }

    static String dstKind(ZoneId zone, LocalDateTime dt) {
        List<ZoneOffset> offsets = zone.getRules().getValidOffsets(dt);
        if (offsets.isEmpty()) return "GAP";
        if (offsets.size() > 1) return "OVERLAP";
        return "NONE";
    }
}`,
      hints: [
        'hoursInDay: Duration.between(day.atStartOfDay(zone), day.plusDays(1).atStartOfDay(zone)).toHours(). atStartOfDay(zone) biết quy tắc DST, atStartOfDay() không.',
        'dstKind: zone.getRules().getValidOffsets(dt) trả List<ZoneOffset>; rỗng = GAP, size > 1 = OVERLAP, size 1 = NONE.',
        'Kiểm tra theo giờ thật: New York 08/03/2026 là 23 giờ, 01/11/2026 là 25 giờ; Berlin tương ứng 29/03 và 25/10.'
      ],
      explain: `Starter throw TODO nên không pass. Reference dùng atStartOfDay(zone) cho hai ranh giới ngày rồi tính Duration (đây là lý do 08/03 là 23 giờ và 01/11 là 25 giờ ở New York), và getValidOffsets để phân GAP/OVERLAP/NONE. Test dùng múi giờ có DST thật nên bắt được lỗi "mỗi ngày 24 giờ".`
    }
  ],
  check: [
    {
      q: 'subMap(from, to) trên NavigableMap có tính chất cửa sổ nào?',
      options: [
        '[from, to] cả hai đầu bao gồm',
        '[from, to) từ bao gồm, to loại',
        '(from, to] từ loại, to bao gồm',
        '(from, to) cả hai loại'
      ],
      answer: 1,
      explain: 'subMap(from, to) tương đương subMap(from, true, to, false), nên từ bao gồm và to loại. headMap(to) cũng loại to, tailMap(from) bao gồm from.'
    },
    {
      q: 'Ngày 2026-03-08 ở America/New_York có bao nhiêu giờ giữa 00:00 và 00:00 hôm sau?',
      options: ['23', '24', '25', '26'],
      answer: 0,
      explain: 'DST bắt đầu 8/3/2026 lúc 02:00, đồng hồ nhảy sang 03:00 nên ngày đó chỉ có 23 giờ. 1/11/2026 là 25 giờ khi hết DST.'
    },
    {
      q: 'Kết quả của LocalDateTime.of(2026, 3, 8, 2, 30).atZone(ZoneId.of("America/New_York")) là gì?',
      options: ['02:30-05:00', '03:30-04:00', 'Ném DateTimeException', '01:30-05:00'],
      answer: 1,
      explain: '02:30 nằm trong gap 02:00-03:00 không tồn tại; JDK dời thời gian về sau 1 giờ thành 03:30 với offset -04:00 (EDT). Không ném exception.'
    }
  ],
  related: [
    'collections-004',
    'collections-011',
    'collections-015',
    'collections-017',
    'collections-024'
  ],
  tags: [
    'TreeMap',
    'NavigableMap',
    'java.time',
    'ZoneId',
    'DST',
    'subMap',
    'half-open'
  ]
},
{
  id: 'lesson-collections-027',
  track: 'collections',
  order: 27,
  title: 'Iterator fail-fast và modCount: xoá đúng cách, stream không xoá, chi phí thật',
  level: 'senior',
  minutes: 25,
  goals: [
    'Giải thích modCount/expectedModCount ở mức implementation và vì sao fail-fast là heuristic, không phải đồng bộ',
    'So sánh removeIf, iterator.remove và lặp bản sao theo chi phí thật, kể cả việc removeIf không thu nhỏ capacity',
    'Phân biệt stream/filter/collect (bản sao, không sửa gốc) với forEach (không xoá được, vẫn fail-fast)',
    'Nhận ra khi removeIf không đủ vì điều kiện cần nhìn xung quanh, và dùng iterator có trạng thái'
  ],
  body: `**Tóm tắt:** Iterator fail-fast là cơ chế phát hiện lỗi, không phải đồng bộ: iterator của {{ArrayList}} ghi nhớ {{expectedModCount}} và so với {{modCount}} trong {{next()}}, nên sửa cấu trúc bằng đường dẫn khác có thể ném {{ConcurrentModificationException}}; nhưng nó không đảm bảo luôn ném (hasNext của ArrayList không kiểm tra, phần tử cuối có thể lọt) và không bảo đảm an toàn khi có nhiều thread. Bài này đi sâu cơ chế, so sánh chi phí xoá: {{removeIf}} nén mảng một lượt nên O(n) tổng, còn {{iterator.remove()}} trên ArrayList mỗi lần là một remove(i) và phải dịch phần sau, nên xoá k phần tử rải rác là O(k·n) trong trường hợp xấu. Sau đó giải thích stream/filter/collect là bản sao không sửa gốc, trong khi forEach không xoá được và vẫn fail-fast, và chỉ ra khi removeIf không đủ vì điều kiện cần nhìn xung quanh — khi đó cần iterator có trạng thái.

### modCount và expectedModCount: cơ chế thật

{{ArrayList}} giữ một trường {{modCount}} tăng mỗi lần thay đổi cấu trúc (add, remove, clear). Khi gọi {{iterator()}}, iterator bắt chước giá trị này vào {{expectedModCount}}. Mỗi lần {{next()}}, iterator so hai giá trị; nếu lệch thì ném {{ConcurrentModificationException}}. {{hasNext()}} của ArrayList chỉ kiểm tra {{cursor != size}}, không kiểm tra modCount, nên xoá phần tử cuối cùng có thể không ném lỗi và vòng lặp kết thúc bình thường.

Rút gọn (chỉ giữ phần kiểm tra, không phải code JDK đầy đủ):

~~~java
// trong ArrayList.Itr (JDK 17, rút gọn)
private int cursor = 0;
private int lastRet = -1;
private int expectedModCount = modCount; // modCount thuộc ArrayList

public boolean hasNext() {
    return cursor != size; // không kiểm tra modCount
}

public E next() {
    if (modCount != expectedModCount) throw new ConcurrentModificationException();
    // ... trả về phần tử tại cursor rồi cursor++
}
~~~

{{iterator.remove()}} gọi remove(i) của ArrayList (dịch phần sau) rồi cập nhật lại {{expectedModCount}} = {{modCount}} và đặt {{lastRet}} = -1, nên nó an toàn. Gọi remove hai lần liên tiếp hoặc trước next() sẽ ném {{IllegalStateException}} vì {{lastRet}} không còn chỉ phần tử vừa trả về. Một chi tiết dễ nhầm: ở JDK 17, cả {{ArrayList.Itr.hasNext()}} và {{HashMap.HashIterator.hasNext()}} không kiểm tra {{modCount}} (kiểm tra nằm ở {{next()}}), nên nếu chỉ gọi hasNext sau khi sửa cấu trúc thì có thể không thấy lỗi; một số collection/implementation khác có thể kiểm tra ở hasNext. Đây là chi tiết implementation, hợp đồng chỉ nói "nếu bị sửa cấu trúc trong khi lặp thì có thể ném CME", không hứa "luôn ném" hay "không ném". Vì vậy không được dựa vào việc CME có xuất hiện hay không để quyết định đúng/sai.

### Stream/Spliterator: stream không xoá

{{stream()}} trả về một đối tượng stream để duyệt/lọc/ánh xạ; thao tác trung gian (filter, map, peek) là lazy, chỉ chạy khi có thao tác kết thúc (collect, toList, forEach, count...). Stream **không có remove**: nó chỉ đọc nguồn, nên không thể thu nhỏ danh sách gốc. {{list.stream().filter(...).collect(Collectors.toList())}} hoặc {{toList()}} (Java 16) tạo một danh sách mới; danh sách gốc giữ nguyên. {{toList()}} trả list bất biến, {{Collectors.toList()}} thường trả list có thể sửa (không phải contract tuyệt đối).

{{forEach(Consumer)}} là thao tác kết thúc nhưng không xoá được; nếu trong Consumer bạn gọi {{list.remove(...)}} thì có thể ném CME hoặc hành vi phụ thuộc collection/implementation, nên không làm vậy. {{peek}} cũng chỉ để side effect (log), không dùng để sửa cấu trúc. Với parallel stream trên collection dùng chung, spliterator có thể chạy nhiều phần và sửa collection song song là không an toàn: kết quả không được đảm bảo, có thể CME hoặc thiếu/thừa phần tử.

~~~java
List<String> orders = new ArrayList<>(List.of("A", "B", "C"));
List<String> cancelled = orders.stream().filter(o -> o.equals("B")).toList(); // bản mới, orders vẫn 3 phần tử
orders.forEach(o -> { if (o.equals("B")) orders.remove(o); }); // SAI: CME hoặc bỏ qua phần tử
~~~

Nếu cần danh sách mới mà không sửa gốc, stream là lựa chọn sạch; nếu cần gốc bị thu nhỏ, phải dùng {{removeIf}} hoặc iterator, không phải stream.

### Ba cách xoá và chi phí thật

| Cách | Thời gian | Bộ nhớ thêm | Ghi chú |
|---|---|---|---|
| {{removeIf(predicate)}} | O(n) tổng | O(1) | Một lượt duyệt và nén phần tử còn lại; không cấp phát danh sách mới; không thu nhỏ capacity của {{ArrayList}} |
| {{iterator.remove()}} | O(k·n) worst (k lần xoá, mỗi lần dịch phần sau) | O(1) | Tốt khi xoá ít; trên {{LinkedList}} mỗi remove là O(1) nhưng duyệt vẫn O(n) |
| Chỉ số lui + remove(i) | O(k·n) worst | O(1) | Chỉ ArrayList; dễ sai nếu lặp thuận |
| Lặp bản sao {{new ArrayList<>(list)}} | O(n) | O(n) | Dùng khi cần sửa gốc trong vòng lặp (thêm phần tử mới) hoặc collection không hỗ trợ xoá qua iterator |

Cẩn thận với bảng gọn "iterator.remove O(n)": trên ArrayList, mỗi lần xoá ở giữa là một {{remove(i)}} và {{System.arraycopy}} phần sau, nên nếu xoá 5.000 phần tử rải rác trong danh sách 50.000, tổng dịch chuyển có thể cỡ 5.000 × trung bình 25.000 ≈ 125 triệu phần tử; {{removeIf}} chỉ đọc ~50.000 phần tử và nén một lượt. Với LinkedList, ngược lại: iterator.remove O(1) mỗi phần tử nhưng duyệt O(n), nên "cách nào nhanh" phụ thuộc triển khai và vị trí xoá.

Một cái bẫy production: {{removeIf}} không thu nhỏ mảng bên trong của {{ArrayList}}. Nếu danh sách ban đầu 1.000.000 phần tử và bạn xoá 90%, size giảm nhưng capacity có thể vẫn ~1.000.000; bộ nhớ không tự về lại. Nếu bộ nhớ là vấn đề, gọi {{trimToSize()}} hoặc tạo {{ArrayList}} mới. Ngoài ra, {{Arrays.asList}} và {{List.of}} là danh sách cố định kích thước: {{removeIf}} ném {{UnsupportedOperationException}}, không phải CME.

### Khi removeIf không đủ: điều kiện cần ngữ cảnh

{{removeIf}} nhận predicate trên một phần tử; nó không biết phần tử vừa giữ trước đó hoặc phần tử sau. Ví dụ "giữ một phần tử đầu của mỗi chuỗi trùng liền kề" không thể diễn đạt gọn bằng predicate thuần: nếu bạn dùng biến ngoài {{prev}} và cập nhật trong predicate, bạn phụ thuộc thứ tự và số lần gọi, không phải hợp đồng. Đúng cách là iterator và {{prev}} ở ngoài vòng lặp:

~~~java
static List<String> dedupeConsecutive(List<String> list) {
    if (list.isEmpty()) return list;
    Iterator<String> it = list.iterator();
    String prev = it.next();          // phần tử đầu tiên luôn giữ
    while (it.hasNext()) {
        String cur = it.next();
        if (cur.equals(prev)) it.remove(); // trùng liền kề: bỏ, prev giữ nguyên
        else prev = cur;                    // phần tử mới: giữ và cập nhật prev
    }
    return list;
}
~~~

Với [a, a, b, b, b, c], kết quả [a, b, c]: lần gặp a thứ hai, {{cur.equals(prev)}} true nên {{it.remove()}}, {{prev}} vẫn là a; gặp b thì prev = b, các b sau bị bỏ, c thì prev = c. {{it.remove()}} chỉ được gọi sau một {{next()}} thành công và tối đa một lần cho mỗi phần tử. Nếu điều kiện cần nhìn cả trái và phải (ví dụ bỏ phần tử khi cả hai hàng xóm đều thỏa điều kiện), dùng iterator có trạng thái hoặc lặp hai chặng/bản sao; đừng cố ép vào predicate.

### Ví dụ đời thực

Hệ thống dọn dẹp đơn hàng mỗi 5 phút: danh sách ~50.000 đơn, khoảng 5.000 đơn đã hủy. Bán đầu dùng iterator.remove() cho từng đơn hủy; mỗi lần xoá ở giữa làm dịch phần còn lại, tổng lượng dịch cỡ vài chục triệu đến hơn 100 triệu phần tử, và thời gian dọn tăng theo thứ hai bậc khi danh sách phình. Đổi sang {{removeIf(o -> o.isCancelled())}}: một lượt, không cấp phát danh sách mới, thời gian gần như tuyến tính. Nếu danh sách gốc 1.000.000 phần tử và chỉ còn ~100.000, size giảm nhưng capacity có thể còn ~1.000.000; nếu đây là cache giữ lâu, gọi trimToSize hoặc thay bằng danh sách mới để trả bộ nhớ. Cuối cùng, nếu danh sách là {{Arrays.asList}}/{{List.of}} (cố định kích thước), removeIf ném UnsupportedOperationException — lỗi này rất hay gặp khi code nhận List từ một API trả về danh sách không đổi.

### Lỗi hay gặp

- for-each và gọi {{collection.remove()}} bên trong: CME hoặc bỏ qua phần tử (đặc biệt phần tử cuối).
- {{iterator.remove()}} hai lần liên tiếp hoặc trước {{next()}}: {{IllegalStateException}}.
- {{removeIf}} trên danh sách cố định kích thước: {{UnsupportedOperationException}}.
- Predicate của removeIf có side effect/đọc biến ngoài thay đổi theo lượt: kết quả phụ thuộc thứ tự/gọi; nên predicate là hàm thuần.
- Dùng {{stream().filter().collect(toList())}} rồi tưởng danh sách gốc đã bị lọc: gốc không đổi.
- Dùng {{CopyOnWriteArrayList}} cho danh sách lớn ghi thường xuyên: mỗi lần ghi copy toàn bộ mảng, đắt.

### Trả lời mẫu khi phỏng vấn

"Khi cần xoá trong khi lặp, tôi không gọi list.remove() trong for-each: modCount của ArrayList tăng mà iterator giữ expectedModCount cũ, nên next() sau đó ném ConcurrentModificationException; nếu phần tử bị xoá là phần tử cuối và hasNext không kiểm tra thì có thể im lặng. Ưu tiên removeIf khi xoá nhiều phần tử: một lượt nén mảng, O(n) tổng, không cấp phát danh sách mới. Nếu cần logic phức tạp hoặc nhìn xung quanh, dùng iterator và it.remove() ngay sau next(); nhưng nhớ mỗi lần remove trên ArrayList lại dịch phần sau, nên xoá nhiều phần tử rải rác có thể O(k·n). Nếu cần sửa list gốc trong lúc lặp và danh sách lớn, tôi lặp bản sao new ArrayList<>(list) hoặc dùng stream filter collect nếu chỉ cần bản mới. Với stream: filter().collect(toList()) không sửa gốc, forEach không xoá được. Với đa luồng, fail-fast không phải đồng bộ; dùng ConcurrentHashMap/CopyOnWriteArrayList hoặc khóa."

> Senior tip: Trong code review, removeIf là mặc định cho "xoá theo điều kiện"; iterator.remove() chỉ khi cần ngữ cảnh (nhìn trước/sau) hoặc collection không có removeIf. Và nhớ removeIf không thu nhỏ capacity của ArrayList — nếu bộ nhớ là vấn đề, trimToSize hoặc tạo list mới.

### Liên hệ phỏng vấn
`,
  exercises: [
    {
      title: 'Xoá đơn đã hủy bằng removeIf và trả về số lượng',
      prompt: 'Viết phương thức removeCancelled(List<String> orders) xoá chính list truyền vào những phần tử bằng "CANCELLED" bằng removeIf và trả về số lượng phần tử đã xoá. Phải sửa trực tiếp list, không tạo bản mới; nếu list là danh sách cố định kích thước (ví dụ Arrays.asList) thì phương thức được phép ném UnsupportedOperationException. Trả về số lượng đã xoá.',
      starter: `import java.util.*;

class Solution {
    static int removeCancelled(List<String> orders) {
        // TODO: dùng orders.removeIf(...) để xoá trực tiếp list, trả về số lượng đã xoá
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static void eq(String name, int expected, int actual) {
        check(name, expected == actual);
    }
    public static void main(String[] args) {
        Solution s = new Solution();
        List<String> o1 = new ArrayList<>(List.of("A", "CANCELLED", "B", "CANCELLED", "C"));
        eq("2 đơn hủy, còn A B C", 2, s.removeCancelled(o1));
        check("nội dung còn lại", o1.equals(List.of("A", "B", "C")));
        List<String> o2 = new ArrayList<>(List.of("X", "Y", "Z"));
        eq("khong co don huy -> 0", 0, s.removeCancelled(o2));
        check("nội dung không đổi", o2.equals(List.of("X", "Y", "Z")));
        List<String> o3 = new ArrayList<>(List.of("CANCELLED", "CANCELLED"));
        eq("tat ca huy -> 2", 2, s.removeCancelled(o3));
        check("da rong", o3.isEmpty());
        List<String> empty = new ArrayList<>();
        eq("danh sach rong -> 0", 0, s.removeCancelled(empty));
        check("danh sach rong van rong", empty.isEmpty());
        boolean fixedSizeThrew = false;
        try {
            s.removeCancelled(Arrays.asList("A", "CANCELLED"));
        } catch (UnsupportedOperationException expected) {
            fixedSizeThrew = true;
        }
        check("danh sach co dinh kich thuoc ném UnsupportedOperationException", fixedSizeThrew);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Solution {
    static int removeCancelled(List<String> orders) {
        int before = orders.size();
        orders.removeIf(x -> "CANCELLED".equals(x));
        return before - orders.size();
    }
}`,
      hints: [
        'Ghi nhận size trước, rồi orders.removeIf(x -> "CANCELLED".equals(x)), rồi trả về size trước - size sau.',
        'removeIf tự quản lý iterator và modCount, nên an toàn khi đang lặp bên trong nó; nó sửa trực tiếp list truyền vào.',
        'Arrays.asList là danh sách cố định kích thước, removeIf sẽ ném UnsupportedOperationException; đây là hành vi đúng, không phải lỗi code.'
      ],
      explain: `Starter throw TODO nên không pass. Reference dùng removeIf để xoá trực tiếp list và trả before - size. Test cuối kiểm tra danh sách cố định kích thước ném UnsupportedOperationException, đúng với Arrays.asList/List.of; nó không phải CME mà là lỗi thao tác không hỗ trợ.`
    },
    {
      title: 'Giữ một phần tử trong mỗi chuỗi trùng liền kề bằng iterator',
      prompt: 'Viết phương thức dedupeConsecutive(List<String> list) sửa chính list để chỉ giữ một phần tử trong mỗi chuỗi phần tử liền kề giống nhau (so sánh bằng equals) và trả về chính list. Dùng Iterator + it.remove(); không tạo danh sách mới. Danh sách rỗng thì trả về rỗng. Ví dụ [a, a, b, b, b, c] -> [a, b, c].',
      starter: `import java.util.*;

class Solution {
    static List<String> dedupeConsecutive(List<String> list) {
        // TODO: dùng Iterator và it.remove() để chỉ giữ một phần tử trong mỗi chuỗi trùng liền kề
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static void eq(String name, List<String> expected, List<String> actual) {
        check(name, expected.equals(actual));
    }
    public static void main(String[] args) {
        Solution s = new Solution();
        List<String> t1 = new ArrayList<>(List.of("a", "a", "b", "b", "b", "c"));
        check("tra ve cung list", s.dedupeConsecutive(t1) == t1);
        eq("a b c", List.of("a", "b", "c"), t1);
        List<String> t2 = new ArrayList<>(List.of("a"));
        eq("mot phan tu", List.of("a"), s.dedupeConsecutive(t2));
        List<String> t3 = new ArrayList<>();
        eq("danh sach rong", List.of(), s.dedupeConsecutive(t3));
        List<String> t4 = new ArrayList<>(List.of("a", "a", "a"));
        eq("ba phan tu cung nhau -> mot", List.of("a"), s.dedupeConsecutive(t4));
        List<String> t5 = new ArrayList<>(List.of("a", "b", "a"));
        eq("khong lien ke, giu ca 3", List.of("a", "b", "a"), s.dedupeConsecutive(t5));
        List<String> t6 = new ArrayList<>(List.of("x", "x", "y", "y", "z", "z"));
        eq("x y z", List.of("x", "y", "z"), s.dedupeConsecutive(t6));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Solution {
    static List<String> dedupeConsecutive(List<String> list) {
        if (list.isEmpty()) return list;
        Iterator<String> it = list.iterator();
        String prev = it.next();
        while (it.hasNext()) {
            String cur = it.next();
            if (cur.equals(prev)) it.remove();
            else prev = cur;
        }
        return list;
    }
}`,
      hints: [
        'Lấy prev = it.next() cho phần tử đầu; sau đó lặp hasNext/next. Nếu cur equals prev thì it.remove(), ngược lại prev = cur.',
        'prev là phần tử vừa giữ, nên sau it.remove() prev không đổi; it.remove() chỉ được gọi sau next() và một lần cho mỗi phần tử.',
        'Danh sách rỗng phải trả về sớm để không gọi it.next() trên iterator rỗng.'
      ],
      explain: `Starter throw TODO nên không pass. Reference giữ prev là phần tử vừa giữ và dùng it.remove() ngay sau next() khi phần tử hiện tại trùng liền kề; vì remove không đổi prev nên chuỗi a,a,a chỉ còn một a. Test "không liền ke" và "tra ve cung list" bắt lỗi bỏ qua phần tử hoặc tạo danh sách mới.`
    }
  ],
  check: [
    {
      q: 'Gọi removeIf trên danh sách do Arrays.asList(...) tạo ra thì sao?',
      options: ['Ném ConcurrentModificationException', 'Ném UnsupportedOperationException', 'Tự động tạo danh sách mới', 'Xoá thành công vì list là List'],
      answer: 1,
      explain: 'Arrays.asList trả về danh sách cố định kích thước: remove không hỗ trợ, nên removeIf (dùng iterator.remove) ném UnsupportedOperationException. Đây không phải CME.'
    },
    {
      q: 'Sau khi removeIf xoá phần lớn phần tử trong một ArrayList, capacity/mảng bên trong có tự thu nhỏ không?',
      options: ['Có, tự động sau mỗi lần xoá', 'Không; size giảm nhưng mảng/capacity có thể giữ nguyên, cần trimToSize hoặc list mới', 'Có, nhưng chỉ khi xoá đúng 1 phần tử', 'Không, vì ArrayList không có capacity'],
      answer: 1,
      explain: 'removeIf nén phần tử còn lại nhưng không thu nhỏ elementData; size giảm, capacity có thể giữ nguyên. Nếu bộ nhớ là vấn đề, gọi trimToSize() hoặc tạo ArrayList mới.'
    },
    {
      q: 'list.stream().filter(p).collect(Collectors.toList()) có sửa danh sách gốc list không?',
      options: ['Có, stream sửa trực tiếp list', 'Không, nó tạo danh sách mới; list gốc giữ nguyên', 'Có nhưng chỉ khi dùng parallelStream', 'Tùy quyết định của predicate'],
      answer: 1,
      explain: 'Stream chỉ đọc nguồn và collect tạo danh sách mới; list gốc không bị sửa. Muốn gốc bị lọc phải dùng removeIf/iterator hoặc gán lại list = list.stream()...'
    }
  ],
  related: [
    'collections-006',
    'collections-012',
    'collections-016',
    'collections-019',
    'collections-025'
  ],
  tags: [
    'Iterator',
    'modCount',
    'ConcurrentModificationException',
    'removeIf',
    'stream',
    'ArrayList'
  ]
},
{
  id: 'lesson-collections-028',
  track: 'collections',
  order: 28,
  title: 'NavigableMap: tra cuu hai chieu va view khoang, bat trai IllegalArgumentException',
  level: 'senior',
  minutes: 25,
  goals: [
    'Dung {{floorEntry}}/{{ceilingEntry}}/{{lowerEntry}}/{{higherEntry}} de tra cuu phan tu gan nhat theo ca hai chieu',
    'Dung {{subMap}}/{{headMap}}/{{tailMap}} de truy van doan key, hieu ran gioi inclusive/exclusive',
    'Nhan ra view khong phai ban sao: sua qua view sua ban goc, va put key ngoai ran gioi nem {{IllegalArgumentException}}',
    'Phan biet TreeMap (O(log n), co thu tu) voi HashMap (O(1), khong thu tu) va chon dung truong hop'
  ],
  body: `**Tom tat:** {{NavigableMap}} (trien khai pho bien la {{TreeMap}}) khong chi tra cuu chinh xac theo key, ma con do lan can theo ca hai chieu: {{floorEntry}} tra entry co key lon nhat khong vuot qua key cho san, {{ceilingEntry}} tra entry co key nho nhat khong thap hon key cho san, cung {{lowerEntry}} va {{higherEntry}}. Kem cac view doan key {{subMap}}, {{headMap}}, {{tailMap}} giup truy van khoang ma khong sao chep du lieu. Bài tap tap trung tra cuu hai chieu de tim "phan tu gan nhat ph hop yeu cau" va neu ro bat trai {{IllegalArgumentException}} khi chen key ngoai ran gioi cua mot view khoang.

### Tra cuu hai chieu: floor, ceiling, lower, higher

{{TreeMap}} giu key theo thu tu tang dan, nen ngoai {{get}}/{{put}} O(log n) ta co them bon phuong thuc do lan can:

- {{floorEntry(key)}}: entry co key lon nhat <= key, hoac null neu khong co key nao <= key.
- {{ceilingEntry(key)}}: entry co key nho nhat >= key, hoac null neu khong co key nao >= key.
- {{lowerEntry(key)}}: entry co key lon nhat < key.
- {{higherEntry(key)}}: entry co key nho nhat > key.

Moi method O(log n) vi di tu goc cay xuong lac, moi buoc loai bo mot nhanh. Dung khi can "tim khung gio som nhat khong truoc bay gio" (ceilingEntry), "muc phi bac lon nhat khong vuot so tien" (floorEntry), hoac "ma ghe san co nho nhat lon hon hoac bang ma yeu cau" (ceilingEntry).

~~~java
TreeMap<Integer, String> ghe = new TreeMap<>();
ghe.put(1, "da dat");
ghe.put(3, "trong");
ghe.put(5, "trong");
ghe.put(8, "da dat");

// ghe san co nho nhat >= 4: key 5
Map.Entry<Integer, String> e = ghe.ceilingEntry(4); // 5=trong

// ghe lon nhat <= 6: key 5
Map.Entry<Integer, String> f = ghe.floorEntry(6); // 5=trong

// ghe lon nhat < 5: key 3
Map.Entry<Integer, String> h = ghe.lowerEntry(5); // 3=trong

// ghe nho nhat > 3: key 5
Map.Entry<Integer, String> k = ghe.higherEntry(3); // 5=trong
~~~

Luu kiem: voi {{TreeMap}}, entry tra ve tu cac method nay la **node truc tiep tren cay**, khong phai anh chup: goi {{setValue}} cap nhat gia tri trong map goc. Luon kiem tra null truoc khi truy cap {{getKey}}/{{getValue}} de tranh {{NullPointerException}}.

### View doan key: subMap, headMap, tailMap

Ba view nay tra ve mot "cua so" nhin vao doan key cua ban goc, **khong sao chep**:

- {{subMap(from, fromInclusive, to, toInclusive)}}: entry co key trong doan [from, to] tu ran gioi.
- {{headMap(to, inclusive)}}: entry co key < to (hoac <= to neu inclusive).
- {{tailMap(from, inclusive)}}: entry co key >= from.

~~~java
TreeMap<Integer, Integer> giaSoLuong = new TreeMap<>();
giaSoLuong.put(0, 5000);
giaSoLuong.put(101, 4000);
giaSoLuong.put(501, 3000);
giaSoLuong.put(1001, 2500);

// don co gia trong [100, 500): key 101
SortedMap<Integer, Integer> khoang = giaSoLuong.subMap(100, true, 500, false);
// khoang co mot entry: 101=4000

// tat ca bac tu 501 tro len
SortedMap<Integer, Integer> tren501 = giaSoLuong.tailMap(501, true);
// 501=3000, 1001=2500
~~~

subMap mac dinh neu dung hai tham so {{subMap(from, to)}} la nua mo [from, to) (from inclusive, to exclusive). Muon inclusive ca hai dau phai goi {{subMap(from, true, to, true)}}.

### Bat trai: view khong phai ban sao, va put ngoai ran gioi

Sua qua view sua ngay ban goc, va nguoc lai. Quan trong hon: **chen key ngoai ran gioi cua view nem {{IllegalArgumentException}}**, ngay khi key do hop le voi ban goc.

~~~java
SortedMap<Integer, Integer> view = giaSoLuong.subMap(100, true, 500, false);
view.put(700, 3500); // IllegalArgumentException: 700 nam ngoai [100, 500)
~~~

Day la loi hay bo qua khi code nhan mot view duoi tham so roi bat dau put key tu do. Nguoc lai, put key nam trong ran gioi qua view cap nhat ban goc.

### Vi du doi thuc

He thuan dat ghe teatro: khach yeu cau ghe so >= X, he thuan can gan ghe san co nho nhat tho ma n. Dung {{ceilingEntry(X)}} tim ghe dau tien >= X, roi neu ghe do da ban (gia tri "da dat") dung {{higherEntry}} nhay sang ghe ke tiep cho den khi gap "trong" hoac het ghe. Neu can in danh sach ghe trong mot khu vuc (ma 100 den 500), dung {{subMap(100, true, 500, true)}} roi duyet. TreeMap duy tri thu tu ma ghe tu dong, khong can sort lai moi lan tra cuu.

### Loi hay gap

- Quen kiem tra null tu {{floorEntry}}/{{ceilingEntry}} khi gia tri nam ngoai pham vi key -> {{NullPointerException}} khi unboxing hoac truy cap {{getKey}}.
- Dung {{subMap}} hai tham so nham ran gioi: mac dinh la [from, to), off-by-one neu muon bao ca hai dau.
- Put key ngoai ran gioi cua view -> {{IllegalArgumentException}}, khong phai insert thanh cong im lang.
- Suy nghia view la ban sao: sua qua view sua ban goc, gay surprend cho doan code khac dang doc ban goc.
- Chon TreeMap chi de tra cuu chinh xac theo key: chua hon HashMap va tuc bo nho hon, chi nen dung khi can thu tu hoac tra cuu lan can.

### Tra loi sample khi phong vien

"Khi can tim phan tu gan nhat theo key thay lai chinh xac, em dung TreeMap (NavigableMap): {{ceilingEntry}} tim phan tu nho nhat khong nho hon key, {{floorEntry}} tim lon nhat khong vuot qua, moi thao tac O(log n) tren cay do-den. Neu can xem mot doan key, dung {{subMap}}/{{headMap}}/{{tailMap}} — day la view, khong sao chep, nen sua qua view sua ban goc va chen key ngoai ran gioi nem {{IllegalArgumentException}}. Em luon kiem tra null truoc khi lay entry va chi chon TreeMap khi thuc su can thu tu hoac truy van khoang; tra cuu chinh xac don thuan em dung HashMap. Voi da luong can thu tu, em dung {{ConcurrentSkipListMap}} thay vi boc TreeMap bang lock."

> Senior tip: TreeMap khong thong tu; neu nhieu thread doc/ghi va can con thu tu, dung {{ConcurrentSkipListMap}} (skip list, O(log n) ky vang, doc khong khoa). Thran {{Collections.synchronizedSortedMap}} vi khoa toan bo ban tren moi thao tac, de gay bo that.

### Lien he phong vien
`,
  exercises: [
    {
      title: 'Tim ghe san co nho nhat >= yeu cau bang ceilingEntry',
      prompt: 'Viet phuong thuc findAvailableSeat(TreeMap<Integer, String> seats, int requestedSeat) tra ve ma ghe san co (gia tri "trong") nho nhat lon hon hoac bang requestedSeat. Neu ghe ceilingEntry(requestedSeat) da ban ("da dat"), dung higherEntry nhay sang ghe ke tiep cho den khi tim duoc "trong" hoac het ghe, thi tra ve -1. Khong sao chep map, chi doc.',
      starter: `import java.util.*;

class Solution {
    static int findAvailableSeat(TreeMap<Integer, String> seats, int requestedSeat) {
        // TODO: dung ceilingEntry va higherEntry de tim ghe trong >= requestedSeat, tra ve -1 neu khong co
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static void eq(String name, int expected, int actual) {
        check(name, expected == actual);
    }
    public static void main(String[] args) {
        Solution s = new Solution();
        TreeMap<Integer, String> ghe = new TreeMap<>();
        ghe.put(1, "da dat");
        ghe.put(3, "trong");
        ghe.put(5, "trong");
        ghe.put(8, "da dat");
        eq("yeu cau 4 -> ghe 5 trong", 5, s.findAvailableSeat(ghe, 4));
        eq("yeu cau 3 -> ghe 3 trong", 3, s.findAvailableSeat(ghe, 3));
        eq("yeu cau 6 -> khong co (8 da dat, het)", -1, s.findAvailableSeat(ghe, 6));
        eq("yeu cau 9 -> khong co", -1, s.findAvailableSeat(ghe, 9));
        eq("yeu cau 0 -> ghe 3 trong", 3, s.findAvailableSeat(ghe, 0));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Solution {
    static int findAvailableSeat(TreeMap<Integer, String> seats, int requestedSeat) {
        Map.Entry<Integer, String> e = seats.ceilingEntry(requestedSeat);
        while (e != null && !"trong".equals(e.getValue())) {
            e = seats.higherEntry(e.getKey());
        }
        return e == null ? -1 : e.getKey();
    }
}`,
      hints: [
        'Dung seats.ceilingEntry(requestedSeat) de lay ghe dau tien >= yeu cau.',
        'Neu gia tri cua entry do la "da dat", goi seats.higherEntry(e.getKey()) de nhay sang ghe ke tiep, lap cho den khi gap "trong" hoac e null.',
        'Tra ve -1 khi e null (khong con ghe nao).'
      ],
      explain: `Starter throw TODO nen khong pass. Reference dung ceilingEntry de dinh vi ghe dau tien >= yeu cau, roi vong lap while dung higherEntry de vuot qua cac ghe da ban cho den khi gap "trong" hoac het ghe (e null), tra ve -1. Khong sao chep map, chi doc va duyet theo thu tu key cua TreeMap.`
    }
  ],
  check: [
    {
      q: 'TreeMap co key 10, 50, 200. {{ceilingEntry(30)}} tra ve entry key nao?',
      options: ['10', '30', '50', 'null'],
      answer: 2,
      explain: 'ceilingEntry tra entry co key nho nhat >= 30, tuc key 50. floorEntry(30) moi tra key 10.'
    },
    {
      q: '{{subMap(100, true, 500, false)}} tren TreeMap bao gom key nao?',
      options: ['key >= 100 va key < 500', 'key > 100 va key <= 500', 'key >= 100 va key <= 500', 'key > 100 va key < 500'],
      answer: 0,
      explain: 'Tham so thu tu la inclusive cho ran gioi cuoi. false co nghia key < 500, con true cho tham so thu ba co nghia key >= 100. Vay doan la [100, 500).'
    },
    {
      q: 'Goi {{view.put(700, ...)}} no view la {{subMap(100, true, 500, false)}} thi sao?',
      options: ['Them thanh cong va cap nhat ban goc', 'Nem IllegalArgumentException vi 700 ngoai ran gioi cua view', 'Tao mot map moi chua 700', 'Chi them vao view khong su dung ban goc'],
      answer: 1,
      explain: 'View co ran gioi [100, 500), chen key 700 ngoai ran gioi nem IllegalArgumentException. Chi chen duoc key trong [100, 500).'
    },
    {
      q: '{{descendingMap()}} cua TreeMap dung lam gi?',
      options: ['Sao chep map dao nguoc tra ve map moi', 'Tra ve view duyet tu key lon ve nho, khong sao chep', 'Xoa het entry va tra ve danh sach da xoa', 'Chi dung duoc voi HashMap'],
      answer: 1,
      explain: 'descendingMap() tra ve view hien thi cac entry theo thuoc nghich, khong sao chep du lieu; sua view sua ban goc.'
    }
  ],
  related: [
    'collections-006',
    'collections-043'
  ],
  tags: [
    'TreeMap',
    'NavigableMap',
    'ceilingEntry',
    'floorEntry',
    'subMap',
    'NavigableMap view'
  ]
},
{
  id: 'lesson-collections-029',
  track: 'collections',
  order: 29,
  title: 'Fail-fast tren Map: xoa entry qua iterator, iterator.remove vs Collect, ConcurrentHashMap khong nem CME',
  level: 'senior',
  minutes: 25,
  goals: [
    'Giai thich HashMap fail-fast qua modCount/expectedModCount khi lap entrySet',
    'Xoa entry dung dung iterator.remove() o entrySet iterator, khong goi map.remove() trong for-each',
    'Phan biet HashMap (fail-fast, co the nem CME) voi ConcurrentHashMap (weakly consistent, khong nem CME)',
    'Biet CME la heuristic, khong bao dong, khong duoc duoc dung de dong bo'
  ],
  body: `**Tom tat:** Viec xoa phan tu trong luc duyet Map la nguyen nhan pho bien cua {{ConcurrentModificationException}}. HashMap (va it nhat cac collection JDK) la fail-fast: iterator chep {{modCount}} vao {{expectedModCount}} khi tao, roi so hai gia tri o moi buoc; sua cau truc bang duong dan khac (map.remove, put key moi...) lam tre chenh va next() nem CME. Cach an toan la lap qua {{entrySet().iterator()}} va goi {{iterator.remove()}} (cap nhat expectedModCount), hoac thu tap key can xoa roi xoa sau khi lap xong. {{ConcurrentHashMap}} khac: weakly consistent, khong nem CME khi co thread khac sua, nhung ket qua duyet co the thay hoac khong thay phan tu moi.

### Fail-fast cua HashMap khi lap entrySet

HashMap co truong {{modCount}} tang moi lan thay doi cau truc (put key moi, remove, clear). Khi goi {{entrySet().iterator()}}, iterator chep gia tri nay vao {{expectedModCount}} cua minh. Moi buoc {{next()}}, so sanh; neu lech nem {{ConcurrentModificationException}}.

~~~java
Map<String, Long> sanPham = new HashMap<>();
sanPham.put("a", 100L);
sanPham.put("b", 200L);
sanPham.put("c", 50L);

// SAI: goi map.remove trong for-each
for (Map.Entry<String, Long> e : sanPham.entrySet()) {
    if (e.getValue() < 150) sanPham.remove(e.getKey()); // co the nem ConcurrentModificationException
}
~~~

Vong lap for-each tao iterator an, goi {{next()}} moi vong; sau khi {{sanPham.remove}} thay {{modCount}} ma iterator giu {{expectedModCount}} cu, {{next()}} tiep theo nem CME. Con phan tu cuoi co the bo qua vi {{hasNext}} cua mot so implementation khong kiem tra modCount (tuong tu ArrayList, xem bai 027).

### Cach xoa dung dung: iterator.remove()

~~~java
static int removeExpired(Map<String, Long> sessions, long now) {
    int count = 0;
    Iterator<Map.Entry<String, Long>> it = sessions.entrySet().iterator();
    while (it.hasNext()) {
        Map.Entry<String, Long> e = it.next();
        if (e.getValue() < now) {
            it.remove(); // cap nhat expectedModCount, an toan
            count++;
        }
    }
    return count;
}
~~~

{{iterator.remove()}} xoa entry vua tra ve tu {{next()}} va cap nhat lai {{expectedModCount}} = {{modCount}}, nen tuc tuc lap an toan. Chi duoc goi sau mot {{next()}} thanh cong va toi da mot lan cho moi phan tu; goi hai lan lien tiep hoac truoc {{next()}} nem {{IllegalStateException}}.

Cach khac: thu tap key can xoa vao danh sach, roi xoa sau khi lap xong (dung khi logic phuc hoac can xoa nhieu lan):

~~~java
List<String> canXoa = new ArrayList<>();
for (Map.Entry<String, Long> e : sessions.entrySet()) {
    if (e.getValue() < now) canXoa.add(e.getKey());
}
for (String k : canXoa) sessions.remove(k);
~~~

### ConcurrentHashMap: khong nem CME nhung weakly consistent

{{ConcurrentHashMap}} cho phep nhieu thread doc/ghi khong khoa toan bo. Iterator cua no weakly consistent: **khong nem CME** ngay khi thread khac sua ban do trong luc duyet, nhung ket qua co the thay hoac khong thay phan tu duoc them/xoa sau khi iterator bat dau, va khong chuc tham thay moi thay doi. Khong dung khi can xem anh chup nhat qua; muon nhat qua thi sao chep ra danh sach moi hoac dong hoa ro rang.

### CME la heuristic, khong bao dong

Fail-fast chi la "nen nem khi phat hien", khong phai hop dong "luong nem". Khong duoc duong vao viec CME co xuat phat hay khong de quyet dinh code dung/sai. Vi sao, da luong doc/ghi Map thuong la undefined behaviour; dung {{ConcurrentHashMap}} hoac khoa ro rang, khong duong vao CME de phat hien loi da luong.

### Vi du doi thuc

Cache phien lam viec: {{Map<String, Long> session -> thoi gian het han}}. Moi phút Job don dep xoa phien het han (gia tri < now). Ban dau dung for-each + map.remove, hay gap CME khi so phien nhieu va Job chay songong voi thread them/xoa session. Doi sang iterator.remove() trong entrySet iterator: xoa an toan, khong CME, tra ve so luong da xoa. Neu can duyet danh sach nhieu lan trong mot ca, sao chep entrySet ra ArrayList moi xu ly ngoai de tranh tranh lap giua cac lan duyet.

### Loi hay gap

- Goi {{map.remove(key)}} trong for-each qua entrySet/keySet: CME hoac bo qua phan tu cuoi.
- Goi {{iterator.remove()}} hai lan lien tiep hoac truoc {{next()}}: {{IllegalStateException}}.
- Suy nghia CME luon xay ra khi co sua doi: fail-fast chi co the nem, khong bao dong.
- Dung HashMap cho du lieu duoc nhieu thread doc/ghi cung luc: undefined behaviour, can ConcurrentHashMap hoac khoa.
- Dung iterator.remove() tren entrySet cua map khong support remove (hiem): UnsupportedOperationException.

### Tra loi sample khi phong vien

"Khi can xoa entry trong Map trong luc duyet, khong goi map.remove() trong for-each: modCount cua HashMap tang thay iterator giu expectedModCount cu, tiep tuc next() nem ConcurrentModificationException. Cai an toan la lap qua entrySet().iterator() va goi iterator.remove() ngay sau next() khi phan tu thoa dieu kien; iterator.remove() cap nhat expectedModCount nen tiep tuc lap an toan. Hoac thu nhap key can xoa vao danh sach, xoa sau khi lap xong. Neu can nhieu thread sua cung luc, dung ConcurrentHashMap: no khong nem CME (weakly consistent) nhung ket qua duyet co the thay hoac khong thay thay doi moi. CME chi la heuristic, khong bao dong, khong duoc dung de dong bo da luong."

> Senior tip: Code review thay for-each + map.remove() trong Map, khuyen nghich iterator.remove() hoac collect key can xoa roi xoa sau. Neu can nhieu thread, doi sang ConcurrentHashMap thay HashMap; khong dam bao vao vi CME khong xuat phat.

### Lien he phong vien
`,
  exercises: [
    {
      title: 'Xoa phien het han trong Map bang entrySet iterator',
      prompt: 'Viet phuong thuc removeExpired(Map<String, Long> sessions, long now) xoa tat ca entry co gia tri (thoi gian het han) nho hon now, dung entrySet().iterator() va iterator.remove(); tra ve so luong entry da xoa. Sua chinh map truyen vao, khong tao map moi.',
      starter: `import java.util.*;

class Solution {
    static int removeExpired(Map<String, Long> sessions, long now) {
        // TODO: lap qua entrySet().iterator(), xoa entry co getValue() < now bang iterator.remove(), tra ve so da xoa
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static void eq(String name, int expected, int actual) {
        check(name, expected == actual);
    }
    public static void main(String[] args) {
        Solution s = new Solution();
        Map<String, Long> m1 = new HashMap<>();
        m1.put("a", 100L); m1.put("b", 200L); m1.put("c", 50L);
        eq("het han a va c, tra ve 2", 2, s.removeExpired(m1, 150L));
        check("con lai chi b=200", m1.size() == 1 && m1.get("b") == 200L);
        Map<String, Long> m2 = new HashMap<>();
        m2.put("x", 10L); m2.put("y", 20L);
        eq("tat ca het han, tra ve 2", 2, s.removeExpired(m2, 100L));
        check("map trong", m2.isEmpty());
        Map<String, Long> m3 = new HashMap<>();
        m3.put("p", 500L);
        eq("khong co het han, tra ve 0", 0, s.removeExpired(m3, 100L));
        check("map khong doi", m3.size() == 1 && m3.get("p") == 500L);
        Map<String, Long> m4 = new HashMap<>();
        eq("map rong, tra ve 0", 0, s.removeExpired(m4, 100L));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Solution {
    static int removeExpired(Map<String, Long> sessions, long now) {
        int count = 0;
        Iterator<Map.Entry<String, Long>> it = sessions.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Long> e = it.next();
            if (e.getValue() < now) {
                it.remove();
                count++;
            }
        }
        return count;
    }
}`,
      hints: [
        'Dung sessions.entrySet().iterator() de lap.',
        'Khi e.getValue() < now goi it.remove() de xoa an toan va tang bien dem.',
        'Tra ve so luong da xoa cuoi cung.'
      ],
      explain: `Starter throw TODO nen khong pass. Reference lap qua entrySet iterator, xoa entry het han bang iterator.remove() (cap nhat expectedModCount, an toan) va tra bo dem. Test kiem tra map chua chinh xac sau khi xoa.`
    }
  ],
  check: [
    {
      q: 'Lap qua HashMap qua entrySet().iterator() va goi map.remove(key) trong vong lap thi sao?',
      options: ['An toan, xoa thanh cong', 'Co the nem ConcurrentModificationException hoac bo qua phan tu', 'Tu dong tao map moi', 'Chi xoa duoc phan tu dau tien'],
      answer: 1,
      explain: 'map.remove thay doi modCount trong khi iterator giu expectedModCount cu, tiep tuc next() nem CME; phan tu cuoi con co the bo qua.'
    },
    {
      q: 'Goi iterator.remove() hai lan lien tiep (hoac truoc next()) thi sao?',
      options: ['Xoa hai phan tu lien tiep', 'Nem IllegalStateException', 'Khong xao gi ca', 'Nem ConcurrentModificationException'],
      answer: 1,
      explain: 'iterator.remove() chi duoc goi sau mot next() thanh cong va toi da mot lan cho moi phan tu; hai lan lan tiep nem IllegalStateException.'
    },
    {
      q: 'ConcurrentHashMap khi co thread khac sua map trong luc duyet thi sao?',
      options: ['Nem ConcurrentModificationException', 'Khong nem CME, ket qua duyet co the thay hoac khong thay thay doi (weakly consistent)', 'Dong khoa toan bo map', 'Tu dong sao chep map roi moi duyet'],
      answer: 1,
      explain: 'ConcurrentHashMap la weakly consistent: khong nem CME nhung ket qua co the thay hoac khong thay phan tu duoc them/xoa sau khi iterator bat dau.'
    },
    {
      q: 'Fail-fast (ConcurrentModificationException) la gi?',
      options: ['Luong dong bo hoan toan', 'Co che phat hien sua doi kieu cau truc trong luc lap, chi co the nem khong bao dong', 'Buoc phai xay ra khi co it nhat hai thread sua cung luc', 'Chua xay ra voi HashMap'],
      answer: 1,
      explain: 'Fail-fast la heuristic "nen nem khi phat hien", khong phai hop dong luong nem. Khong duoc duong vao CME de chinh sua/code dong bo.'
    }
  ],
  related: [
    'collections-006',
    'collections-012',
    'collections-019'
  ],
  tags: [
    'HashMap',
    'ConcurrentModificationException',
    'fail-fast',
    'iterator.remove',
    'entrySet',
    'ConcurrentHashMap'
  ],
},
{
  id: 'lesson-collections-030',
  track: 'collections',
  order: 30,
  title: 'TreeMap/NavigableMap: tra cứu khoảng, floorEntry cho bậc phí và tìm khung giờ trống',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được TreeMap/NavigableMap hoạt động thế nào và các method truy vấn gần đúng (floorEntry, ceilingKey, subMap…)',
    'Áp dụng floorEntry để tra cứu bậc phí O(log n) và dùng lowerKey/higherKey để tìm khung giờ trống giữa các đặt chỗ',
    'Biết subMap/headMap/tailMap là view, comparator phải nhất quán với equals, và BigDecimal là bẫy làm key TreeMap'
  ],
  body: `### TreeMap và NavigableMap: cây đỏ-đen, truy vấn O(log n)

{{TreeMap}} triển khai {{NavigableMap}} và {{SortedMap}}, dựa trên cây đỏ-đen. Mọi thao tác {{put}}/{{get}}/{{remove}} là O(log n), và key luôn được giữ theo thứ tự (theo {{Comparable}} tự nhiên hoặc {{Comparator}} truyền vào). Vì có thứ tự, TreeMap hỗ trợ các truy vấn "gần đúng" mà HashMap không làm được:

- {{floorEntry(k)}} / {{floorKey(k)}}: entry lớn nhất có key ≤ k
- {{ceilingEntry(k)}} / {{ceilingKey(k)}}: entry nhỏ nhất có key ≥ k
- {{lowerEntry(k)}} / {{lowerKey(k)}}: entry lớn nhất có key < k
- {{higherEntry(k)}} / {{higherKey(k)}}: entry nhỏ nhất có key > k
- {{firstEntry}} / {{lastEntry}}, {{pollFirstEntry}} / {{pollLastEntry}}: phần tử đầu/cuối, poll sẽ xoá
- {{subMap(from, to)}}, {{headMap(k)}}, {{tailMap(k)}}: view của khoảng key

### Use case 1: tra cứu bậc phí bằng floorEntry

Hệ thống thu phí giao dịch có bảng bậc: dưới 1 triệu → 0,5%, 1–5 triệu → 0,3%, trên 5 triệu → 0,1%. Lưu vào {{TreeMap<BigDecimal, FeeTier>}} với key là ngưỡng dưới của mỗi bậc. Khi tính phí cho số tiền {{amount}}, gọi {{tierMap.floorEntry(amount)}} để tìm bậc phù hợp:

~~~java
TreeMap<BigDecimal, FeeTier> tiers = new TreeMap<>();
tiers.put(new BigDecimal("0"), new FeeTier("Dưới 1 triệu", new BigDecimal("0.005")));
tiers.put(new BigDecimal("1_000_000"), new FeeTier("1–5 triệu", new BigDecimal("0.003")));
tiers.put(new BigDecimal("5_000_000"), new FeeTier("Trên 5 triệu", new BigDecimal("0.001")));

BigDecimal amount = new BigDecimal("3_500_000");
FeeTier tier = tiers.floorEntry(amount).getValue(); // 1–5 triệu, 0,3%
~~~

Lưu ý: {{new BigDecimal("1.0")}} và {{new BigDecimal("1.00")}} có {{compareTo}} bằng 0 nhưng {{equals}} khác nhau, nên nếu làm key TreeMap sẽ bị gộp thành một key. Luôn chuẩn hoá scale trước khi put (xem thêm câu hỏi collections-006).

### Use case 2: tìm khung giờ trống giữa các đặt chỗ

Ứng dụng đặt lịch hẹn lưu các khoảng đã đặt vào {{TreeMap<Long, String>}} (key = timestamp bắt đầu, value = mã khách hàng). Khách muốn đặt khung 30 phút, cần tìm khoảng trống dài đủ giữa hai đặt chỗ liền nhau. Dùng {{lowerKey(now)}} và {{higherKey(now)}} hoặc lặp qua {{entrySet()}} để tìm khoảng trống:

~~~java
TreeMap<Long, String> bookings = new TreeMap<>();
bookings.put(32_400_000L, "KH001");   // 09:00
bookings.put(36_000_000L, "KH002");  // 10:00
bookings.put(50_400_000L, "KH003");  // 14:00

// Tìm khung trống trước 10:00: lowerKey(10_00) = 09:00, khoảng trống 09:00–10:00
Long start = bookings.lowerKey(10_00L); // 09:00
Long end = bookings.higherKey(start);   // 10:00
long gapMinutes = (end - start) / 60_000; // 60 phút
~~~

Nếu cần tìm tất cả khoảng trống, lặp adjacent pairs trong {{entrySet()}}: entry hiện tại là cuối của khoảng trước, entry kế tiếp là đầu của khoảng sau.

### View, không phải bản sao

{{subMap}}, {{headMap}}, {{tailMap}} trả về **view**: sửa qua view ảnh hưởng map gốc, và ngược lại. Thêm key ngoài phạm vi của view qua view sẽ ném {{IllegalArgumentException}}. Đây là lợi ích khi muốn lọc và thay đổi tại chỗ, nhưng cẩn thận khi truyền view ra ngoài module.

### Comparator phải nhất quán với equals

TreeMap không dùng {{equals}}/{{hashCode}}, chỉ dùng comparator. Nếu comparator trả 0 cho hai object mà {{equals}} cho là khác, TreeMap coi là cùng một key: {{put}} sau ghi đè {{put}} trước, {{size()}} không tăng, không ném exception — lỗi mất dữ liệu âm thầm. Luôn đảm bảo {{compare(a,b)==0 ⇔ a.equals(b)}}.

### Ví dụ đời thực

Hệ thống thanh toán hàng tuần xử lý 2 triệu giao dịch. Ban đầu tính phí bằng if-else chain dài, mỗi giao dịch duyệt 10 điều kiện → CPU cao. Đổi sang {{TreeMap<BigDecimal, FeeTier>}} + {{floorEntry}}: mỗi tra cứu O(log 3) ≈ 2 lần so sánh, CPU giảm rõ rệt. Thêm yêu cầu mới: người dùng muốn xem "khung giờ giao dịch cao nhất" trong ngày (khoảng có nhiều giao dịch nhất). Lưu timestamp giao dịch vào TreeMap, dùng {{subMap(startOfDay, endOfDay)}} để lọc, rồi duyệt adjacent pairs tìm khoảng trống dài nhất → gợi ý khung giờ khuyến mãi.

### Trả lời mẫu khi phỏng vấn

"Tôi dùng TreeMap/NavigableMap khi cần tra cứu theo khoảng hoặc tìm phần tử gần nhất. Ví dụ bậc phí: lưu ngưỡng dưới làm key trong TreeMap, gọi floorEntry(amount) để lấy bậc phù hợp, O(log n). Và khi tìm khung giờ trống giữa các đặt chỗ: lưu timestamp bắt đầu làm key, dùng lowerKey/higherKey để tìm entry liền kề, khoảng trống là khoảng giữa chúng. Lưu ý quan trọng là TreeMap dùng comparator chứ không phải equals/hashCode, nên comparator phải nhất quán với equals để tránh mất dữ liệu âm thầm. Các method subMap/headMap/tailMap là view, sửa qua view ảnh hưởng map gốc."

### Liên hệ phỏng vấn

Câu hỏi có thể gặp: "TreeMap vs HashMap: khi nào chọn cái nào?", "Comparator không nhất quán với equals gây hậu quả gì?", "subMap là view hay bản sao, và điều đó ảnh hưởng gì trong code đa luồng?"
`,
  exercises: [
    {
      title: 'Tra cứu bậc phí bằng TreeMap.floorEntry',
      prompt: 'Viết phương thức findTier(TreeMap<BigDecimal, FeeTier> tiers, BigDecimal amount) trả về FeeTier phù hợp nhất có ngưỡng dưới ≤ amount bằng floorEntry. Trả về null nếu amount nhỏ hơn ngưỡng thấp nhất trong bảng.',
      starter: `import java.math.BigDecimal;
import java.util.*;

class FeeTier {
    String name;
    BigDecimal rate;
    FeeTier(String name, BigDecimal rate) { this.name = name; this.rate = rate; }
}

class Solution {
    static FeeTier findTier(TreeMap<BigDecimal, FeeTier> tiers, BigDecimal amount) {
        // TODO: tra cứu bậc phí bằng floorEntry(amount), trả về null nếu amount nhỏ hơn ngưỡng thấp nhất
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static void eq(String name, int expected, int actual) {
        check(name, expected == actual);
    }
    public static void main(String[] args) {
        TreeMap<BigDecimal, FeeTier> tiers = new TreeMap<>();
        tiers.put(new BigDecimal("0"), new FeeTier("Mien phi", BigDecimal.ZERO));
        tiers.put(new BigDecimal("1000000"), new FeeTier("Bac 1", new BigDecimal("0.005")));
        tiers.put(new BigDecimal("5000000"), new FeeTier("Bac 2", new BigDecimal("0.003")));
        Solution s = new Solution();
        check("duoi nguong dau, tra ve null", s.findTier(tiers, new BigDecimal("-100")) == null);
        check("nguong dau bang 0, tra ve Mien phi", s.findTier(tiers, new BigDecimal("0")).name.equals("Mien phi"));
        check("500 nghin, tra ve Mien phi", s.findTier(tiers, new BigDecimal("500000")).name.equals("Mien phi"));
        check("1 trieu, tra ve Bac 1", s.findTier(tiers, new BigDecimal("1000000")).name.equals("Bac 1"));
        check("3 trieu 5, tra ve Bac 1", s.findTier(tiers, new BigDecimal("3500000")).name.equals("Bac 1"));
        check("5 trieu, tra ve Bac 2", s.findTier(tiers, new BigDecimal("5000000")).name.equals("Bac 2"));
        check("10 trieu, tra ve Bac 2", s.findTier(tiers, new BigDecimal("10000000")).name.equals("Bac 2"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.math.BigDecimal;
import java.util.*;

class FeeTier {
    String name;
    BigDecimal rate;
    FeeTier(String name, BigDecimal rate) { this.name = name; this.rate = rate; }
}

class Solution {
    static FeeTier findTier(TreeMap<BigDecimal, FeeTier> tiers, BigDecimal amount) {
        Map.Entry<BigDecimal, FeeTier> e = tiers.floorEntry(amount);
        return e == null ? null : e.getValue();
    }
}`,
      hints: [
        'Goi tiers.floorEntry(amount) de lay entry co key lon nhat <= amount.',
        'Neu floorEntry tra ve null (amount nho hon tat ca key), tra ve null.',
        'Nguoc lai tra ve e.getValue().'
      ],
      explain: `Starter throw TODO nen khong pass. Reference goi floorEntry(amount) de tra cuc bậc phí, tra ve null neu khong co entry nao thoa. Test kiem tra cac truong hop: duoi nguong dau, bang nguong, giua hai nguong, tren nguong cao nhat.`
    }
  ],
  check: [
    {
      q: 'TreeMap.floorEntry(k) tra ve gi khi khong co key nao <= k?',
      options: ['null', 'Nem NoSuchElementException', 'Tra ve entry nho nhat', 'Tra ve entry lon nhat'],
      answer: 0,
      explain: 'floorEntry tra ve entry co key lon nhat <= k, hoac null neu khong co key nao thoa man. Khong nem exception.'
    },
    {
      q: 'subMap/headMap/tailMap cua TreeMap la gi?',
      options: ['Ban sao doc lap', 'View, sua qua view anh huong map goc', 'Chi doc hoan toan', 'Tu dong sap xep nguoc'],
      answer: 1,
      explain: 'subMap/headMap/tailMap tra ve view: sua qua view anh huong map goc, va them key ngoai pham vi qua view nem IllegalArgumentException.'
    },
    {
      q: 'Vi sao comparator cua TreeMap phai nhat quan voi equals?',
      options: ['De tranh nem exception', 'De tranh mat du lieu am tham khi comparator tra 0 nhung equals khac', 'De tang toc do', 'De ho tro null key'],
      answer: 1,
      explain: 'TreeMap dung comparator ch khong dung equals/hashCode. Neu comparator tra 0 cho hai object nhung equals cho la khac, TreeMap coi cung mot key: put sau ghi de put truoc, size khong tang, khong nem exception.'
    },
    {
      q: 'floorEntry vs lowerEntry khac nhau the nao?',
      options: ['floorEntry tra key <= k, lowerEntry tra key < k', 'Nguoc lai', 'Giong nhau', 'floorEntry chi dung voi Integer'],
      answer: 0,
      explain: 'floorEntry(k): key lon nhat <= k; lowerEntry(k): key lon nhat < k. ceilingEntry(k): key nho nhat >= k; higherEntry(k): key nho nhat > k.'
    }
  ],
  related: [
    'collections-006'
  ],
  tags: [
    'TreeMap',
    'NavigableMap',
    'floorEntry',
    'BigDecimal',
    'bieu phi',
    'khung gio'
  ]
},
{
  id: 'lesson-collections-031',
  track: 'collections',
  order: 31,
  title: 'Iterator fail-fast, ConcurrentModificationException va modCount: xoa an toan ke nhat ky truoc khi xoa',
  level: 'senior',
  minutes: 30,
  goals: [
    'Biet nguyen han ConcurrentModificationException va tai sao for-each + remove() sai',
    'Ap dung iterator.remove() de xoa an toan ke ghi log truoc khi xoa, va removeIf() khi khong can audit',
    'Giai thich modCount ben trong, tai sao CME la best-effort khong dung cho da luong, va dung collection concurrent khi nao'
  ],
  body: `### Iterator fail-fast va ConcurrentModificationException

Java collection nhu {{ArrayList}}, {{HashMap}}, {{HashSet}} co field {{modCount}} (int, khong volatile) tang moi khi cau truc thay doi (them/xoa/resize). Iterator luu {{expectedModCount}} khi tao. Moi lan {{next()}} hay {{remove()}} so sanh: neu lech -> nem {{ConcurrentModificationException}}. Day la best-effort detection (chi co the nem, khong bao dam), xay ra ca voi mot thread:

~~~java
List<String> orders = new ArrayList<>(List.of("A", "B", "C"));
for (String o : orders) {       // compiler dich thanh Iterator
    if (o.equals("B")) orders.remove(o); // CME khi next() lan sau
}
~~~

Cach dung: {{Iterator.remove()}} xoa phan tu vua tra ve tu {{next()}} va cap nhat {{expectedModCount}}:

~~~java
Iterator<String> it = orders.iterator();
while (it.hasNext()) {
    String o = it.next();
    if (o.equals("B")) it.remove(); // an toan
}
~~~

Hoac g hon hon voi {{removeIf}} (Java 8+):

~~~java
orders.removeIf(o -> o.equals("B")); // O(n) tong, chi dich mang mot lan
~~~

### removeIf vs iterator.remove: khi nao chon cai nao?

| Tieu chi | iterator.remove() | removeIf() |
|---|---|---|
| Can xem gia tri truoc khi xoa | Co (giu bien tham chieu) | Khong truc tiep |
| Nhieu lan xoa trong mot vong lap | Moi lan O(1) nhung dich mang -> O(n2) tong | O(n) tong, dich mang mot lan |
| Ghi log audit truoc khi xoa | De: log truoc khi goi it.remove() | Kho hon: can stream/peek truoc |
| Map | entrySet().iterator().remove() | entrySet().removeIf() |

### Use case: kho hang xoa san product het hang ke nhat ky

He thong kho hang giu {{List<Product> products}}. Moi dem batch xoa san product het hang (stock == 0) va ghi log ma san product truoc khi xoa de doi soat. Can capture data truoc khi xoa:

~~~java
class Product {
    String code; int stock;
    Product(String code, int stock) { this.code = code; this.stock = stock; }
}

List<Product> products = new ArrayList<>();
// ... them du lieu

List<String> daXoa = new ArrayList<>();
Iterator<Product> it = products.iterator();
while (it.hasNext()) {
    Product p = it.next();
    if (p.stock == 0) {
        daXoa.add(p.code);   // lay truoc khi xoa
        it.remove();          // xoa an toan
    }
}
// ghi log daXoa
~~~

Voi {{removeIf}}, khong the lay gia tri truoc khi xoa truc tiep. Neu chi can xoa ma khong can audit, removeIf nhanh hon va gon hon. Neu can audit, iterator.remove() la lua chon phu hop.

### modCount ben trong

{{modCount}} la field {{int}} thuong trong {{AbstractList}} va {{HashMap}}, tang khi cau truc thay doi. Khong phai {{volatile}}: trong da luong, thread khac co the khong thay gia tri moi => CME khong duoc bao dam, du lieu co the hONG lag silence. Vi sao:
- Khong dung CME lam co che dong bo
- Da luong: dung {{ConcurrentHashMap}} (iterator weakly consistent, khong nem CME) hoac {{CopyOnWriteArrayList}} (iterator tren snapshot)
- {{Collections.synchronizedList}}: iterator van fail-fast, phai tu {{synchronized(list)}} quanh ca vong lap

### Vi du doi thuc

Batch phuc hoi don hang het hang chay moi nua dem xoa 300.000 don trong {{ArrayList}}. Code cu dung for-each + {{list.remove(order)}} => CME o lan next() sau, batch dung giua chuan, bo sot nhieu don. Dev bat exception va bo qua => van bo sot. Sua bang {{orders.removeIf(Order::isExpired)}}: O(n) tong, thoi gian giam ro riet. Sau do them yeu cau audit: ghi ma don truoc khi xoa. Doi sang iterator.remove() de capture ma don truoc khi xoa, thoi gian tang nhẹ (van O(n2) do dich mang moi lan nhung ban ghi it) va du lieu audit chinh xac.

### Tra loi sample khi phong vien

"Khi can xoa phan tu trong luc duyet collection, khong dung collection.remove() trong for-each vi compiler dich for-each thanh Iterator, va remove ngoai iterator lam modCount lech, lan next() sau nem ConcurrentModificationException. Cach an toan: dung iterator.remove() sau next() de xoa phan tu vua duyet va cap nhat expectedModCount, hoac removeIf() cho ArrayList (O(n) tong, dich mang mot lan). Neu can lay du lieu truoc khi xoa (như audit log), iterator.remove() thich hop hon. modCount khong volatile nen CME chi la best-effort, khong dung de dong bo da luong; da luong dung ConcurrentHashMap hoac CopyOnWriteArrayList."

### Lien he phong vien

Cau hoi co the gap: "removeIf cua ArrayList dat O(n) the nao?", "iterator.remove() goi hai lan lien tiep thi sao?", "ConcurrentHashMap iterator co nem CME khong, va thay du lieu nao?"
`,
  exercises: [
    {
      title: 'Xoa phien het han trong Map ke nhat ky truoc khi xoa',
      prompt: 'Viet phuong thuc removeExpiredAndLog(Map<String, Long> sessions, long now, List<String> log) xoa tat ca entry co gia tri (thoi gian het han) nho hon now, dung entrySet().iterator() va iterator.remove(); them key vao log truoc khi xoa; tra ve so luong entry da xoa.',
      starter: `import java.util.*;

class Solution {
    static int removeExpiredAndLog(Map<String, Long> sessions, long now, List<String> log) {
        // TODO: lap qua entrySet().iterator(), neu getValue() < now thi them key vao log, goi it.remove(), tra ve so da xoa
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); } else System.out.println("FAIL " + name);
    }
    static void eq(String name, int expected, int actual) {
        check(name, expected == actual);
    }
    public static void main(String[] args) {
        Solution s = new Solution();
        Map<String, Long> m1 = new HashMap<>();
        m1.put("a", 100L); m1.put("b", 200L); m1.put("c", 50L);
        List<String> log1 = new ArrayList<>();
        eq("xoa a va c, tra ve 2", 2, s.removeExpiredAndLog(m1, 150L, log1));
        check("con lai chi b", m1.size() == 1 && m1.get("b") == 200L);
        check("log co a va c", log1.contains("a") && log1.contains("c") && log1.size() == 2);
        Map<String, Long> m2 = new HashMap<>();
        m2.put("x", 10L); m2.put("y", 20L);
        List<String> log2 = new ArrayList<>();
        eq("tat ca het han", 2, s.removeExpiredAndLog(m2, 100L, log2));
        check("map trong", m2.isEmpty());
        check("log co x va y", log2.contains("x") && log2.contains("y"));
        Map<String, Long> m3 = new HashMap<>();
        m3.put("p", 500L);
        List<String> log3 = new ArrayList<>();
        eq("khong het han", 0, s.removeExpiredAndLog(m3, 100L, log3));
        check("map khong doi", m3.size() == 1 && m3.get("p") == 500L);
        check("log trong", log3.isEmpty());
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Solution {
    static int removeExpiredAndLog(Map<String, Long> sessions, long now, List<String> log) {
        int count = 0;
        Iterator<Map.Entry<String, Long>> it = sessions.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Long> e = it.next();
            if (e.getValue() < now) {
                log.add(e.getKey());
                it.remove();
                count++;
            }
        }
        return count;
    }
}`,
      hints: [
        'Dung sessions.entrySet().iterator() de lap.',
        'Khi e.getValue() < now: them e.getKey() vao log truoc, sau do goi it.remove() de xoa an toan.',
        'Tra ve so luong da xoa cuoi cung.'
      ],
      explain: `Starter throw TODO nen khong pass. Reference lap qua entrySet iterator, neu entry het han thi them key vao log truoc, goi it.remove() (cap nhat expectedModCount, an toan) va tra bo dem. Test kiem tra map chua chinh xac sau khi xoa va log chua cac key da xoa.`
    }
  ],
  check: [
    {
      q: 'Goi list.remove() truc tiep trong for-each thi sao?',
      options: ['An toan, xoa thanh cong', 'Co the nem ConcurrentModificationException', 'Tu dong tao list moi', 'Chi xoa duoc phan tu dau tien'],
      answer: 1,
      explain: 'For-each duoc compiler dich thanh Iterator. Goi list.remove() ngoai iterator lam modCount lech, lan next() sau nem ConcurrentModificationException.'
    },
    {
      q: 'iterator.remove() co the goi khi nao?',
      options: ['Truoc next()', 'Sau mot next() thanh cong, toi da mot lan cho moi phan tu', 'Bat cu luc nao', 'Chi sau khi hasNext() tra ve false'],
      answer: 1,
      explain: 'iterator.remove() chi duoc goi sau mot next() thanh cong va toi da mot lan cho moi phan tu; goi hai lan lien tiep hoac truoc next() nem IllegalStateException.'
    },
    {
      q: 'removeIf() cua ArrayList co do phuc tap tong the la?',
      options: ['O(n2)', 'O(n)', 'O(1)', 'O(log n)'],
      answer: 1,
      explain: 'removeIf dit cac phan tu can giu ve dau mang va dich mang mot lan, O(n) tong. Voi ArrayList, nhanh hon iterator.remove() nhieu lan khi xoa nhieu phan tu.'
    },
    {
      q: 'modCount la gi va tai sao khong volatile?',
      options: ['Field tang khi cau truc thay doi, khong volatile nen da luong co the khong thay gia tri moi', 'Field giam khi xoa', 'Chi dung trong HashMap', 'Luon chinh xac trong da luong'],
      answer: 0,
      explain: 'modCount la field int trong AbstractList/HashMap, tang khi them/xoa/resize. Khong volatile: thread khac co the khong thay gia tri moi, CME khong bao dam phat hien, du lieu co the hONG lag silence.'
    }
  ],
  related: [
    'collections-004'
  ],
  tags: [
    'Iterator',
    'ConcurrentModificationException',
    'fail-fast',
    'removeIf',
    'iterator.remove',
    'modCount',
    'audit'
  ]
},
{
  id: 'lesson-collections-032',
  track: 'collections', order: 32,
  title: 'TreeMap và NavigableMap: thứ tự, null key và Comparator nhất quán',
  level: 'senior',
  minutes: 25,
  goals: ['Hiểu TreeMap sắp xếp theo key và yêu cầu Comparator nhất quán với equals', 'Biết vì sao null key không được phép và cách xử lý key null', 'Áp dụng descendingMap và subMap view đúng cách'],
  body: `**Tóm tắt:** TreeMap giữ key theo thứ tự tự nhiên hoặc Comparator; mọi thao tác O(log n); null key không cho phép.

### TreeMap giữ thứ tự như thế nào

TreeMap là cây đỏ-đen (red-black tree). Mỗi node lưu key, value, màu. Khi put, nó so sánh key bằng Comparable (thứ tự tự nhiên) hoặc Comparator do bạn cung cấp, rồi chèn vào vị trí đúng. Kết quả: keySet() trả về theo thứ tự tăng dần. Vì vậy TreeMap không phải HashMap: HashMap O(1) trung bình nhưng không có thứ tự; TreeMap O(log n) nhưng có thứ tự. Cây đỏ-đen tự cân bằng nên chiều cao O(log n), mọi thao tác put/get/remove đều O(log n). Khi cần duyệt theo thứ tự, TreeMap hiệu quả hơn HashMap + sort vì sort lại O(n log n) mỗi lần.

### Comparator nhất quán với equals

TreeMap coi hai key là "bằng nhau" nếu compareTo trả 0, chứ không dùng equals. Nếu Comparator không nhất quán với equals (tức a.equals(b) true nhưng compareTo 0 false, hoặc ngược lại), collection sẽ chứa các key mà equals coi là trùng — vi phạm contract của Set/Map. Quy tắc: nếu compareTo trả 0 thì equals phải trả true (hoặc ít nhất không được mâu thuẫn) để Map hoạt động đúng.

### null key

TreeMap không cho phép null key khi dùng thứ tự tự nhiên (vì compareTo null ném NPE). Nếu dùng Comparator xử lý null (Comparator.nullsFirst/naturalOrder()), bạn có thể put null. Nhưng khi đó các phép so sánh khác (floorEntry, ceilingEntry) phải xử lý null cẩn thận. Thực tế: tránh null key, dùng Optional hoặc sentinel value.

### descendingMap và subMap view

descendingMap() trả view ngược thứ tự, chia sẻ cùng backing store — sửa qua view sẽ sửa gốc. subMap(from, to) trả view trong khoảng. Vì là view, iterator có thể throw CME nếu gốc thay đổi cấu trúc. Luôn nhớ: view không phải bản sao.

### Ví dụ đời thực

Catalog sản phẩm sắp xếp theo mã SKU. Dùng TreeMap<String, Product> để in danh sách theo mã. Khi cần "sản phẩm có mã lớn nhất nhỏ hơn X", dùng floorEntry. Nếu vô tình dùng HashMap, không thể làm được mà không sort lại.

### Trả lời mẫu khi phỏng vấn

TreeMap là Map có thứ tự dựa trên key, cài đặt bằng cây đỏ-đen, mọi thao tác O(log n). Nó không cho null key với thứ tự tự nhiên. Comparator phải nhất quán với equals để tránh key trùng lặp sai. descendingMap và subMap là view chia sẻ backing store, không phải bản sao.

> Senior tip: Nếu chỉ cần thứ tự chèn, dùng LinkedHashMap O(1); nếu cần thứ tự key, TreeMap O(log n); nếu cần thread-safe có thứ tự, ConcurrentSkipListMap.

### Liên hệ phỏng vấn

TreeMap và NavigableMap là công cụ tra cứu theo thứ tự; hiểu rõ Comparator và view giúp tránh bug tinh vi.`,
  exercises: [{
    title: 'Kiểm tra thứ tự và null key',
    prompt: `Viết chương trình kiểm tra TreeMap sắp xếp key theo thứ tự tự nhiên và từ chối null key.`,
    starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        // TODO: tạo TreeMap<Integer,String>, put 3,1,2; in keySet; thử put null và bắt NPE
        throw new UnsupportedOperationException("TODO");
    }
}`,
    tests: `public class Main {
    public static void main(String[] args) {
        TreeMap<Integer,String> m = new TreeMap<>();
        m.put(3,"c"); m.put(1,"a"); m.put(2,"b");
        System.out.println("PASS order:" + m.keySet());
        try { m.put(null,"x"); System.out.println("FAIL no-npe"); }
        catch (NullPointerException e) { System.out.println("PASS npe"); }
        System.out.println("PASS descending:" + m.descendingMap().keySet());
        System.out.println("RESULT 3/3");
    }
}`,
    reference: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        TreeMap<Integer,String> m = new TreeMap<>();
        m.put(3,"c"); m.put(1,"a"); m.put(2,"b");
        System.out.println("PASS order:" + m.keySet());
        try { m.put(null,"x"); System.out.println("FAIL no-npe"); }
        catch (NullPointerException e) { System.out.println("PASS npe"); }
        System.out.println("PASS descending:" + m.descendingMap().keySet());
        System.out.println("RESULT 3/3");
    }
}`,
    hints: ['TreeMap với thứ tự tự nhiên không cho null key'],
    explain: `TreeMap sắp xếp key tự động; null key ném NPE.`
  }],
  check: [{ q: 'TreeMap có cho null key với thứ tự tự nhiên không?', options: ['Có', 'Không', 'Tùy phiên bản', 'Chỉ khi size nhỏ'], answer: 1, explain: 'Không, ném NPE.' }, { q: 'TreeMap.get có độ phức tạp bao nhiêu?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 1, explain: 'O(log n) do cây đỏ-đen.' }, { q: 'descendingMap() trả về gì?', options: ['Bản sao', 'View chia sẻ backing store', 'Iterator', 'Set'], answer: 1, explain: 'View chia sẻ cùng backing store.' }],
  related: [],
  tags: ['treemap', 'navigablemap', 'comparator']
},
{
  id: 'lesson-collections-033',
  track: 'collections', order: 33,
  title: 'Iterator an toàn: removeIf, iterator.remove và ConcurrentModificationException',
  level: 'mid',
  minutes: 20,
  goals: ['Phân biệt iterator.remove và removeIf', 'Hiểu CME và modCount', 'Biết khi nào dùng collection concurrent'],
  body: `**Tóm tắt:** Khi duyệt collection và cần xoá, dùng iterator.remove() hoặc removeIf(); không gọi collection.remove() trong for-each.

### Vấn đề

for-each dùng Iterator ngầm. Gọi list.remove() trong vòng lặp làm modCount tăng, Iterator phát hiện và ném CME. Đây là best-effort, không đảm bảo thread-safety. modCount là counter số lần sửa cấu trúc. Iterator lưu expectedModCount lúc tạo. Mỗi next() kiểm tra modCount == expectedModCount; nếu khác ném CME. Cơ chế này chỉ phát hiện best-effort, không đồng bộ thread.

### iterator.remove()

Xoá phần tử vừa trả về từ next() và cập nhật expectedModCount. An toàn trong một thread. Phải gọi next() trước remove(), nếu không IllegalStateException. remove() chỉ xoá phần tử cuối cùng trả về, không xoá phần tử khác. Đây là cách duy nhất xoá an toàn khi cần xử lý từng phần tử trong vòng lặp.

### removeIf

Java 8+ cung cấp removeIf(Predicate). Nó duyệt một lần, xoá nhiều phần tử, O(n) tổng. Phù hợp khi không cần audit từng phần tử. removeIf trên ArrayList compact mảng một lần; iterator.remove compact mỗi lần -> O(n^2) nếu xoá nhiều. removeIf nhận Predicate và trả về boolean cho biết có phần tử bị xoá. Nó dùng Iterator ngầm và gọi remove() an toàn. removeIf cũng ném CME nếu danh sách bị sửa cấu trúc trong khi removeIf đang chạy.

### Khi nào dùng concurrent collection

CME không phải cơ chế đồng bộ đa luồng. Nếu nhiều thread cùng sửa, dùng CopyOnWriteArrayList hoặc ConcurrentHashMap, hoặc synchronize bên ngoài. CopyOnWriteArrayList copy toàn bộ mảng khi sửa, đọc không lock. ConcurrentHashMap dùng lock striping. CME chỉ phát hiện sửa cấu trúc trong cùng thread; không bảo vệ đa luồng.

### Ví dụ đời thực

Batch job xoá đơn hàng đã xử lý. Nếu chỉ xoá, dùng removeIf. Nếu cần ghi log mã đơn trước khi xoá, dùng iterator.remove() để capture giá trị. Trong service batch, load list đơn hàng, removeIf theo status DONE; nếu cần audit từng đơn, iterator.remove với log.

### Trả lời mẫu khi phỏng vấn

Khi duyệt và xoá, không gọi collection.remove trong for-each vì CME. Dùng iterator.remove cho từng phần tử cần audit, removeIf cho xoá hàng loạt. CME là best-effort detection, không thay thế đồng bộ đa luồng. Hiểu modCount và expectedModCount giúp debug lỗi CME.

> Senior tip: removeIf trên ArrayList compact mảng một lần; iterator.remove compact mỗi lần -> O(n^2) nếu xoá nhiều. Chọn đúng API để hiệu năng.

### Liên hệ phỏng vấn

Xoá an toàn khi duyệt là kỹ năng cơ bản; chọn đúng API giúp hiệu năng và tránh CME. Phỏng vấn hay hỏi sự khác biệt và độ phức tạp.`,
  exercises: [{
    title: 'Xoá an toàn',
    prompt: `Tạo list số, xoá số chẵn bằng removeIf và in kết quả.`,
    starter: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        // TODO: list 1..6, removeIf số chẵn, in list
        throw new UnsupportedOperationException("TODO");
    }
}`,
    tests: `public class Main {
    public static void main(String[] args) {
        List<Integer> l = new ArrayList<>(List.of(1,2,3,4,5,6));
        l.removeIf(x -> x % 2 == 0);
        System.out.println("PASS " + l);
        System.out.println("PASS size:" + l.size());
        System.out.println("PASS contains3:" + l.contains(3));
        System.out.println("RESULT 3/3");
    }
}`,
    reference: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> l = new ArrayList<>(List.of(1,2,3,4,5,6));
        l.removeIf(x -> x % 2 == 0);
        System.out.println("PASS " + l);
        System.out.println("PASS size:" + l.size());
        System.out.println("PASS contains3:" + l.contains(3));
        System.out.println("RESULT 3/3");
    }
}`,
    hints: ['removeIf nhận Predicate'],
    explain: `removeIf xoá phần tử thoả điều kiện.`
  }],
  check: [{ q: 'Gọi list.remove trong for-each có an toàn không?', options: ['Có', 'Không, có thể CME', 'Chỉ với ArrayList', 'Chỉ single thread'], answer: 1, explain: 'Không, có thể ném CME.' }, { q: 'removeIf có độ phức tạp tổng là?', options: ['O(n^2)', 'O(n)', 'O(log n)', 'O(1)'], answer: 1, explain: 'O(n) tổng, compact một lần.' }, { q: 'iterator.remove() yêu cầu gì trước?', options: ['Không yêu cầu', 'Phải gọi next() trước', 'Phải lock', 'Phải synchronize'], answer: 1, explain: 'Phải gọi next() trước, nếu không IllegalStateException.' }],
  related: [],
  tags: ['iterator', 'failfast', 'removeif']
}
);
