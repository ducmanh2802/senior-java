/* Bài học track "modern". Schema & markup: AGENTS.md mục 12 (bài mẫu: lessons-collections.js). */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-modern-001',
  track: 'modern',
  order: 1,
  title: 'Stream: lazy evaluation, stateless/stateful và Collectors nhóm theo khách hàng, tháng',
  level: 'senior',
  minutes: 30,
  goals: [
    'Nói được Stream chạy lazy ra sao và phân biệt intermediate/terminal operation',
    'Dùng {{Collectors.groupingBy}}, {{toMap}}, {{partitioningBy}} để thống kê dữ liệu',
    'Biết khi nào nên và tránh parallel stream, tránh side-effect trong pipeline',
  ],
  body: `**Tóm tắt:** Stream là pipeline xử lý dữ liệu gồm nguồn, các thao tác trung gian (lazy, chưa chạy) và một thao tác kết thúc (terminal) mới thực thi. Phân biệt stateless/stateful giúp viết stream đúng hiệu năng; Collectors (groupingBy, toMap, partitioningBy) dùng để tổng hợp và nhóm dữ liệu theo khách hàng, tháng; parallel stream chỉ dùng khi dữ liệu lớn và tác vụ không block.

### Stream chạy lazy: nguồn → trung gian → cuối cùng
Một Stream không lưu dữ liệu, nó chỉ mang một pipeline các thao tác. Khi gọi {{filter}} hay {{map}}, Stream chỉ **đăng ký** bước xử lý, chưa duyệt phần tử nào. Chỉ khi có **terminal operation** ({{collect}}, {{forEach}}, {{toList}}, {{count}}, {{anyMatch}}…) dữ liệu mới được kéo qua từng bước.

Sơ đồ pipeline Stream sau:

~~~flow
title: Pipeline Stream: lazy den khi co terminal op
src[Tap tin / danh sach] -> f[filter: dang ky buoc]
f -> m[map: dang ky buoc]
m -> t[toList(): terminal op]
t -> chay[Chay theo chieu doc]
chay -> nolist[Khong tao list trung gian]
~~~

~~~java
Stream<String> s = names.stream()
    .filter(n -> { System.out.println("loc " + n); return n.length() > 3; })
    .map(String::toUpperCase);   // chưa in dòng nào
List<String> out = s.toList();   // terminal -> mới chạy, mới in "loc ..."
~~~

- Stream xử lý **theo chiều dọc**: từng phần tử đi hết các bước rồi phần tử kế tiếp mới vào, chứ không phải filter xong cả danh sách rồi mới map. Với {{names = [Ann, Bob, Carol]}}, đoạn code trên in "loc Ann", "loc Bob", "loc Carol" xen kẽ với việc map từng phần tử; không có list trung gian nào được tạo ra.
- Riêng thao tác stateful như {{sorted}} là "rào chắn": nó phải nhận hết phần tử rồi mới đẩy phần tử đầu tiên xuống bước sau.
- Nhờ xử lý theo chiều dọc mà {{findFirst}}, {{anyMatch}}, {{limit}} có thể **dừng sớm** (short-circuit): {{names.stream().filter(...).findFirst()}} dừng ngay khi gặp phần tử đầu tiên khớp, phần còn lại không bị duyệt. {{forEach}}, {{collect}}, {{count}} thì duyệt hết.
- Stream **single-use**: gọi terminal hai lần ném {{IllegalStateException}}.
- Không có terminal op ⇒ không chạy gì; đây là lỗi hay gặp khi quên {{collect}}.

### Stateless vs stateful
- **Stateless**: {{filter}}, {{map}}, {{flatMap}}, {{peek}} xử lý từng phần tử độc lập, không cần nhớ phần tử khác. Hiệu quả, dễ parallel.
- **Stateful**: kết quả của một phần tử phụ thuộc vào các phần tử khác, nên phải giữ trạng thái.
  - {{sorted}} phải buffer **toàn bộ** dữ liệu trước khi trả phần tử đầu tiên, nên {{sorted}} trên stream vô hạn ({{Stream.iterate}}, {{Stream.generate}}) không bao giờ kết thúc.
  - {{distinct}} phải nhớ mọi giá trị đã thấy (một {{HashSet}} bên trong), tốn bộ nhớ theo số giá trị khác nhau.
  - {{limit}}, {{skip}}, {{takeWhile}}, {{dropWhile}} chỉ cần nhớ một bộ đếm hoặc một cờ, rẻ khi chạy tuần tự.
- Stateful op làm parallel kém hiệu quả: các luồng phải phối hợp để giữ đúng thứ tự gặp (encounter order). Ví dụ {{limit(10)}} trên parallel stream có thứ tự phải biết đâu là 10 phần tử **đầu tiên**, nên phải buffer và đồng bộ giữa các luồng; nếu không cần thứ tự, gọi {{unordered()}} sẽ rẻ hơn.

### Collectors: nhóm và tổng hợp
| Collector | Dùng khi nào | Kết quả |
|---|---|---|
| {{groupingBy(f)}} | nhóm phần tử theo key | Map<K, List<T>> |
| {{groupingBy(f, groupingBy(g))}} | nhóm hai cấp (khách hàng rồi tháng) | Map<K, Map<K2, List<T>>> |
| {{groupingBy(f, summingDouble(m))}} | nhóm rồi tổng | Map<K, Double> |
| {{toMap(k, v)}} | biến stream thành map | Map<K, V> |
| {{partitioningBy(pred)}} | chia thành đúng/sai | Map<Boolean, List<T>> |

{{toMap}} ném {{IllegalStateException}} nếu key trùng; dùng {{toMap(k, v, (old, newV) -> newV)}} để quy định ghi đè. {{groupingBy}} mặc định trả về {{HashMap}} (không có thứ tự); muốn key được sắp xếp thì truyền map factory: {{groupingBy(f, TreeMap::new, downstream)}}.

Ví dụ nhóm giao dịch theo khách hàng và tháng:
~~~java
Map<String, Map<String, Double>> theoKhachHang = txns.stream()
    .collect(Collectors.groupingBy(
        Transaction::customerId,
        Collectors.groupingBy(Transaction::month, Collectors.summingDouble(Transaction::amount))
    ));
// theoKhachHang.get("KH001").get("2024-03") = tổng tiền tháng 3 của KH001
~~~

### Parallel stream: chỉ dùng khi đủ lớn
Parallel stream chia nguồn thành nhiều phần (qua {{Spliterator}}), xử lý các phần trên {{ForkJoinPool.commonPool()}} rồi gộp kết quả. Pool này **dùng chung cho cả JVM** (kể cả {{CompletableFuture.supplyAsync}} không truyền executor). Số worker mặc định là số CPU khả dụng trừ một (luồng gọi stream cũng tham gia làm việc), có thể đổi bằng {{-Djava.util.concurrent.ForkJoinPool.common.parallelism}}. Trong container, số CPU khả dụng lấy theo giới hạn CPU của container.

Sơ đồ cho thấy nhiều stream chia chung một pool, nên I/O block của một stream làm chậm các stream khác:

~~~flow
title: Nhieu stream chia chung ForkJoinPool.commonPool
s1[Stream A] -> pool[ForkJoinPool.commonPool]
s2[Stream B] -> pool
s3[Stream C] -> pool
pool -> w1[Luong 1]
pool -> w2[Luong 2]
pool -> w3[Luong 3]
~~~

Parallel có hại khi:
- tác vụ **block** (DB, HTTP, file): vài worker bị treo là cả pool chung bị nghẽn, mọi parallel stream khác trong JVM chậm theo;
- dữ liệu nhỏ: chi phí chia việc và gộp kết quả lớn hơn phần tiết kiệm được;
- nguồn **chia kém**: {{LinkedList}}, {{Stream.iterate}}, I/O stream; còn {{ArrayList}}, mảng, {{IntStream.range}} chia rất tốt;
- có side-effect không thread-safe, ví dụ {{forEach(list::add)}} vào một {{ArrayList}} thường: mất phần tử hoặc ném exception ngẫu nhiên. Dùng {{collect}} thay vì tự cộng dồn ra biến ngoài.

Không có ngưỡng kích thước phổ quát: đo bằng benchmark (JMH) trên workload thật. Trong service web, tránh dùng {{parallelStream}} cho I/O; dùng executor riêng có giới hạn (hoặc virtual thread từ Java 21) thay thế.

> Senior tip: viết stream tuần tự mặc định cho rõ ràng; chỉ bật parallel khi có benchmark chứng minh và dữ liệu đủ lớn. Tiền tệ dùng {{BigDecimal}}, không dùng double trong production.

### Liên hệ phỏng vấn
Interviewer hay hỏi: intermediate/terminal khác nhau ở điểm nào, stream có lưu dữ liệu không, sao sorted stream vô hạn không kết thúc, groupingBy hai cấp viết ra sao, parallel stream dùng chung pool gì và khi nào tránh. Bài tập dưới đây bắt bạn viết Collectors nhóm giao dịch theo khách hàng và tháng, có sắp xếp key.`,
  exercises: [
    {
      title: 'Thống kê giao dịch theo khách hàng và tháng',
      prompt: `Cho {{List<Transaction>}} (Transaction có {{customerId}}, {{month}} dạng "YYYY-MM", {{amount}}). Viết {{TransactionStats.byCustomerAndMonth(txns)}} trả về {{Map<String, Map<String, Double>>}}: khách hàng → (tháng → tổng tiền).

Yêu cầu:
- Dùng Stream + Collectors, không dùng vòng lặp for thủ công.
- Cả map ngoài (khách hàng) và map trong (tháng) phải **sắp xếp key tăng dần** khi duyệt (để báo cáo in ra theo thứ tự), tức là dùng {{TreeMap}}.
- Khách hàng/tháng không có giao dịch thì không xuất hiện trong kết quả.`,
      starter: `record Transaction(String customerId, String month, double amount) {}

class TransactionStats {
    static Map<String, Map<String, Double>> byCustomerAndMonth(List<Transaction> txns) {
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
        check("empty list", () -> {
            Map<String, Map<String, Double>> r = TransactionStats.byCustomerAndMonth(List.of());
            eq(true, r.isEmpty());
        });
        check("one transaction", () -> {
            List<Transaction> txns = List.of(new Transaction("KH001", "2024-03", 100.0));
            Map<String, Map<String, Double>> r = TransactionStats.byCustomerAndMonth(txns);
            eq(1, r.size());
            eq(1, r.get("KH001").size());
            eq(100.0, r.get("KH001").get("2024-03"));
        });
        check("same customer same month sums", () -> {
            List<Transaction> txns = List.of(
                new Transaction("KH001", "2024-03", 100.0),
                new Transaction("KH001", "2024-03", 250.5),
                new Transaction("KH001", "2024-04", 50.0)
            );
            Map<String, Map<String, Double>> r = TransactionStats.byCustomerAndMonth(txns);
            eq(350.5, r.get("KH001").get("2024-03"));
            eq(50.0, r.get("KH001").get("2024-04"));
            eq(2, r.get("KH001").size());
        });
        check("different customers same month separated", () -> {
            List<Transaction> txns = List.of(
                new Transaction("KH001", "2024-03", 100.0),
                new Transaction("KH002", "2024-03", 200.0)
            );
            Map<String, Map<String, Double>> r = TransactionStats.byCustomerAndMonth(txns);
            eq(100.0, r.get("KH001").get("2024-03"));
            eq(200.0, r.get("KH002").get("2024-03"));
        });
        check("key khách hàng và tháng được sắp xếp tăng dần", () -> {
            List<Transaction> txns = List.of(
                new Transaction("KH300", "2024-12", 1.0),
                new Transaction("KH007", "2024-05", 2.0),
                new Transaction("KH150", "2024-01", 3.0),
                new Transaction("KH007", "2024-01", 4.0),
                new Transaction("KH007", "2023-11", 5.0),
                new Transaction("KH099", "2024-02", 6.0)
            );
            Map<String, Map<String, Double>> r = TransactionStats.byCustomerAndMonth(txns);
            eq(List.of("KH007", "KH099", "KH150", "KH300"), new ArrayList<>(r.keySet()));
            eq(List.of("2023-11", "2024-01", "2024-05"), new ArrayList<>(r.get("KH007").keySet()));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Transaction(String customerId, String month, double amount) {}

class TransactionStats {
    static Map<String, Map<String, Double>> byCustomerAndMonth(List<Transaction> txns) {
        // nhóm theo khách hàng, rồi theo tháng; TreeMap::new để key được sắp xếp
        return txns.stream()
            .collect(Collectors.groupingBy(
                Transaction::customerId,
                TreeMap::new,
                Collectors.groupingBy(
                    Transaction::month,
                    TreeMap::new,
                    Collectors.summingDouble(Transaction::amount))  // cộng amount trong mỗi nhóm
            ));
    }
}`,
      hints: [
        'Bắt đầu từ {{Collectors.groupingBy(Transaction::customerId, Collectors.groupingBy(Transaction::month, Collectors.summingDouble(Transaction::amount)))}}: nhóm hai cấp, cấp trong cộng tiền.',
        '{{groupingBy}} có bản ba tham số {{groupingBy(classifier, mapFactory, downstream)}}; truyền {{TreeMap::new}} làm mapFactory ở **cả hai** cấp để key được sắp xếp.',
        '{{Collectors}}, {{TreeMap}} đã được import sẵn ({{java.util.*}}, {{java.util.stream.*}}).',
      ],
      explain: `{{groupingBy}} nhận ba thứ: hàm lấy key (classifier), loại map muốn dùng (mapFactory, mặc định {{HashMap::new}}) và một collector hạ cấp (downstream, mặc định {{toList()}}) quyết định làm gì với các phần tử cùng key. Lồng hai lần groupingBy tạo cấu trúc khách hàng → tháng → tổng; {{summingDouble}} lấy {{amount}} của từng giao dịch rồi cộng dồn. Kết quả chỉ có những cặp khách hàng/tháng thực sự có giao dịch, không tự tạo entry rỗng.

Vì sao cần {{TreeMap::new}}: {{HashMap}} không đảm bảo thứ tự duyệt, báo cáo in ra sẽ lộn xộn và có thể đổi thứ tự giữa các phiên bản JDK. Tháng dạng "YYYY-MM" sắp xếp theo chuỗi cũng đúng theo thời gian, vì năm đứng trước và tháng có đủ 2 chữ số.

Lỗi hay gặp:
- Chỉ truyền {{TreeMap::new}} cho cấp ngoài, quên cấp trong.
- Dùng {{toMap}} khi key trùng mà không đưa hàm merge: ném {{IllegalStateException}}.
- Dùng {{forEach}} cộng vào một map bên ngoài: chạy được khi tuần tự nhưng sai khi chuyển sang parallel; {{collect}} mới là cách đúng.
- Tiền thật nên dùng {{BigDecimal}} vì double cộng dồn có sai số làm tròn (0.1 + 0.2 ra 0.30000000000000004). Khi {{amount}} là {{BigDecimal}}, downstream đổi thành {{Collectors.reducing(BigDecimal.ZERO, Transaction::amount, BigDecimal::add)}}.`,
    },
  ],
  check: [
    {
      q: 'Stream intermediate operation (ví dụ {{filter}}, {{map}}) làm gì khi được gọi?',
      options: ['Duyệt ngay toàn bộ dữ liệu', 'Chỉ xây dựng pipeline, chưa xử lý phần tử', 'Gọi terminal operation ngầm định', 'Ném exception nếu không có terminal op'],
      answer: 1,
      explain: 'Intermediate op là lazy: chỉ đăng ký bước xử lý vào pipeline, dữ liệu chưa được duyệt. Chỉ có terminal op mới kéo dữ liệu qua pipeline. "Duyệt ngay" sai vì chính sự lazy cho phép short-circuit; Java không tự gọi terminal op ngầm định; và thiếu terminal op cũng không ném exception, pipeline chỉ đơn giản là không bao giờ chạy (lỗi im lặng).',
    },
    {
      q: 'Collectors.groupingBy(f, summingDouble(m)) dùng làm gì?',
      options: ['Lọc phần tử theo f', 'Nhóm theo f rồi tổng giá trị m cho mỗi nhóm', 'Chia stream thành hai phần đúng/sai', 'Sắp xếp theo m'],
      answer: 1,
      explain: 'groupingBy chia theo key f; summingDouble(m) là collector hạ cấp, lấy giá trị m của từng phần tử rồi cộng dồn trong mỗi nhóm, kết quả là Map từ key tới tổng. Lọc là việc của filter; chia đúng/sai là partitioningBy; sắp xếp là sorted hoặc Comparator, không phải groupingBy.',
    },
    {
      q: 'Parallel stream không nên dùng khi nào?',
      options: ['Dữ liệu lớn, CPU-bound', 'Tác vụ block như gọi DB/HTTP', 'Nguồn là ArrayList', 'Toán tử stateless'],
      answer: 1,
      explain: 'Tác vụ block giữ chặt các worker của ForkJoinPool.commonPool (chỉ khoảng số CPU trừ một thread, dùng chung cả JVM), làm mọi parallel stream và CompletableFuture khác bị đói. Ba phương án còn lại đều là điều kiện **thuận lợi** cho parallel: dữ liệu lớn và CPU-bound, ArrayList chia đôi rất rẻ, toán tử stateless không cần phối hợp giữa các luồng.',
    },
  ],
  related: ['modern-001', 'modern-011'],
  tags: ['Stream', 'Collectors', 'lazy', 'parallel'],
},
{
  id: 'lesson-modern-002',
  track: 'modern',
  order: 2,
  title: 'Optional trong API: orElse/orElseGet, tránh get()',
  level: 'mid',
  minutes: 25,
  goals: [
    'Nói được Optional biểu đạt kết quả có thể vắng mặt thay vì trả null',
    'Phân biệt {{orElse}} và {{orElseGet}}, {{of}} và {{ofNullable}}',
    'Viết chuỗi xử lý bằng Optional mà không dùng {{get()}}',
  ],
  body: `**Tóm tắt:** Optional thường được dùng làm kiểu trả về để biểu đạt trường hợp "không có" thay vì trả null; dùng {{orElse}}/{{orElseGet}}, tránh {{get()}} trần, và cân nhắc kỹ trước khi dùng làm field, tham số hay phần tử collection.

### Vì sao có Optional

Sơ đồ luồng xử lý Optional thay vì null-check lồng nhau:

~~~flow
title: Optional thay the null-check long
input[Gia tri co the null] -> opt[Optional.ofNullable]
opt -> map1[map: bien doi neu co]
map1 -> filter1[filter: loc neu can]
filter1 -> map2[map: bien doi tiep]
map2 -> orelse[orElse/orElseGet: mac dinh]
orelse -> result[Ket qua: luon co gia tri]
~~~
Trả null làm caller quên kiểm tra ⇒ NullPointerException. Optional khiến khả năng vắng mặt hiển thị rõ trong kiểu trả về để caller có thể quyết định cách xử lý. Nó là **tín hiệu ở biên API**, không phải thay mọi null trong code nội bộ.

### Cách tạo
- {{Optional.of(x)}}: x chắc chắn không null, ngược lại ném NPE.
- {{Optional.ofNullable(x)}}: cho phép null → {{Optional.empty()}}.
- {{Optional.empty()}}: biểu diễn không có giá trị, dùng khi biết chắc không có.

### Chuỗi xử lý (không dùng get())
~~~java
Optional<User> opt = findById(id);
String email = opt.map(User::email)
                  .filter(e -> !e.isBlank())
                  .orElse("chưa có email");
~~~
- {{map(f)}}: nếu có giá trị thì áp {{f}}; Optional rỗng thì bỏ qua {{f}} và vẫn rỗng. Điểm quan trọng: nếu {{f}} trả về **null**, {{map}} tự biến kết quả thành {{Optional.empty()}}. Nhờ vậy một chuỗi {{map}} thay được cả loạt {{if (x != null)}} lồng nhau.
- {{filter(p)}}: giữ giá trị nếu thoả điều kiện, không thì rỗng.
- {{orElse(default)}}: trả giá trị bên trong, hoặc {{default}} nếu rỗng.
- {{orElseGet(supplier)}}: chỉ gọi {{supplier}} khi rỗng, dùng khi giá trị mặc định đắt (đọc DB, gọi API).
- {{orElseThrow(() -> new NotFoundException(...))}}: biến vắng mặt thành lỗi nghiệp vụ rõ ràng. Bản không tham số {{orElseThrow()}} (Java 10) ném {{NoSuchElementException}}, giống {{get()}} nhưng tên gọi nói rõ ý định.
- Java 9 thêm {{ifPresentOrElse}}, {{or(supplier)}} (thử nguồn khác khi rỗng) và {{stream()}}; Java 11 thêm {{isEmpty()}}.

### flatMap: xử lý Optional lồng nhau
Nếu hàm trả về {{Optional}} và bạn muốn nối tiếp chuỗi xử lý, dùng {{flatMap}} thay vì {{map}} (map sẽ tạo {{Optional<Optional<T>>}}).

~~~java
Optional<Optional<Address>> addr = opt.map(User::address);   // Optional<Optional<Address>>
Optional<Address> addr2 = opt.flatMap(User::address);         // Optional<Address> phẳng
~~~

### Không nên
- **Field** entity/DTO: {{Optional}} không implement {{Serializable}}; field này cũng thường làm mapping/payload phức tạp hơn. Với Jackson, hỗ trợ phụ thuộc module/configuration, còn JPA entity nên dùng field giá trị thông thường.
- **Tham số method**: thường nhận giá trị có thể null hoặc overload thay vì bắt caller bọc một giá trị trong Optional; chọn theo contract và cách dùng API.
- **Collection**: trả list rỗng thay vì {{Optional<List<T>>}}; caller duyệt list rỗng không cần kiểm tra gì.
- **{{opt.get()}}**: ném {{NoSuchElementException: No value present}}, message không nói thiếu cái gì nên khó debug. Dùng {{orElseThrow}} với exception có message nghiệp vụ.
- Gọi {{opt.isPresent()}} rồi {{opt.get()}} trong if: chỉ là null-check viết dài hơn, không tận dụng được gì của Optional.
- Không bao giờ trả về {{null}} từ method có kiểu trả về {{Optional}}: caller tin rằng không cần kiểm tra null và sẽ dính NPE.

### orElse vs orElseGet
~~~java
User u1 = opt.orElse(loadFromDb());      // luôn gọi DB
User u2 = opt.orElseGet(() -> loadFromDb());  // chỉ gọi khi rỗng
~~~

Vì sao {{orElse}} luôn gọi DB? Không phải do Optional, mà do quy tắc của Java: **mọi đối số được tính xong trước khi method được gọi**. Ở dòng đầu, {{loadFromDb()}} chạy trước, kết quả mới được truyền vào {{orElse}}, rồi {{orElse}} mới xem Optional có giá trị không. Ở dòng hai, đối số là một lambda (một "công thức" chưa chạy), {{orElseGet}} chỉ gọi nó khi thật sự cần.

Hệ quả production: {{orElse(createDefaultUser())}} mà hàm đó có side-effect (insert DB, gửi email) sẽ chạy **ở mọi lần gọi**, kể cả khi đã tìm thấy user. Quy tắc nhớ: giá trị mặc định là hằng số hoặc biến sẵn có thì dùng {{orElse}}; cần tính toán hoặc có side-effect thì dùng {{orElseGet}}.

> Senior tip: {{Optional}} thường hữu ích làm kiểu trả về để biểu đạt kết quả có thể vắng mặt; với collection, thường trả collection rỗng thay vì bọc {{Optional}}.

### Liên hệ phỏng vấn
Interviewer hỏi: Optional nên dùng ở đâu, không nên ở đâu, orElse vs orElseGet, of vs ofNullable, tại sao tránh get(), sao Optional không làm field JPA. Bài tập dưới đây bắt bạn refactor chuỗi null-check lồng nhau thành Optional mà không dùng get().`,
  exercises: [
    {
      title: 'Refactor chuỗi null-check thành Optional',
      prompt: `Cho {{Order}} có {{customer}}, {{Customer}} có {{address}}, {{Address}} có {{city}}. Viết {{OrderService.cityOf(order)}} trả thành phố hoặc "Chưa biết" nếu bất kỳ đâu trong chuỗi là null. Viết {{cityOfLazy(order, fallback)}} dùng {{orElseGet}} để fallback chỉ tính khi thực sự thiếu. Không được dùng {{get()}}.`,
      starter: `class Order { String code; Customer customer; Order(String code, Customer customer){this.code=code;this.customer=customer;} }
class Customer { String id; Address address; Customer(String id, Address address){this.id=id;this.address=address;} }
class Address { String city; Address(String city){this.city=city;} }
class OrderService {
    static String cityOf(Order order) {
        throw new UnsupportedOperationException("TODO");
    }
    static String cityOfLazy(Order order, java.util.function.Supplier<String> fallback) {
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
        check("đầy đủ thành phố", () -> {
            Order o = new Order("D001", new Customer("C1", new Address("Hà Nội")));
            eq("Hà Nội", OrderService.cityOf(o));
        });
        check("order null", () -> eq("Chưa biết", OrderService.cityOf(null)));
        check("customer null", () -> eq("Chưa biết", OrderService.cityOf(new Order("D001", null))));
        check("address null", () -> eq("Chưa biết", OrderService.cityOf(new Order("D001", new Customer("C1", null)))));
        check("city null", () -> eq("Chưa biết", OrderService.cityOf(new Order("D001", new Customer("C1", new Address(null))))));
        check("fallback chỉ gọi khi thiếu", () -> {
            boolean[] called = { false };
            String r = OrderService.cityOfLazy(null, () -> { called[0] = true; return "X"; });
            eq("X", r); eq(true, called[0]);
        });
        check("fallback không gọi khi có giá trị", () -> {
            boolean[] called = { false };
            Order o = new Order("D001", new Customer("C1", new Address("Hà Nội")));
            String r = OrderService.cityOfLazy(o, () -> { called[0] = true; return "X"; });
            eq("Hà Nội", r); eq(false, called[0]);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Order { String code; Customer customer; Order(String code, Customer customer){this.code=code;this.customer=customer;} }
class Customer { String id; Address address; Customer(String id, Address address){this.id=id;this.address=address;} }
class Address { String city; Address(String city){this.city=city;} }
class OrderService {
    static String cityOf(Order order) {
        return Optional.ofNullable(order)
            .map(o -> o.customer)
            .map(c -> c.address)
            .map(a -> a.city)
            .orElse("Chưa biết");
    }
    static String cityOfLazy(Order order, java.util.function.Supplier<String> fallback) {
        return Optional.ofNullable(order)
            .map(o -> o.customer)
            .map(c -> c.address)
            .map(a -> a.city)
            .orElseGet(fallback);
    }
}`,
      hints: [
        'Bắt đầu bằng {{Optional.ofNullable(order)}} vì chính order cũng có thể null ({{Optional.of}} sẽ ném NPE).',
        'Các class ở đây dùng field, không có getter, nên viết lambda: {{.map(o -> o.customer).map(c -> c.address).map(a -> a.city)}}. Mỗi bước trả null thì chuỗi tự thành rỗng.',
        'Kết thúc bằng {{.orElse("Chưa biết")}} hoặc {{.orElseGet(fallback)}}; không dùng {{get()}}. {{Optional}} và {{Supplier}} đã được import sẵn.',
      ],
      explain: `{{Optional.ofNullable(order)}} rỗng nếu order null. Mỗi {{map}} chỉ chạy lambda khi đang có giá trị, và nếu lambda trả null thì kết quả thành rỗng; từ đó các {{map}} phía sau bị bỏ qua. Vì vậy chỉ cần một mắt xích null bất kỳ (order, customer, address hay city) là cả chuỗi rỗng, và {{orElse}} trả giá trị mặc định. Không cần if-null lồng nhau, không dùng {{get()}} nên không bao giờ ném NoSuchElementException. {{orElseGet}} chỉ gọi supplier khi rỗng, thích hợp cho fallback đắt.

Lỗi hay gặp: dùng {{opt.get()}} khi chắc chắn có giá trị nhưng runtime null; viết {{isPresent()}} rồi {{get()}} (trá hình null-check); dùng {{orElse}} với hàm tính mặc định đắt nhưng vẫn chạy dù đã có giá trị.`,
    },
  ],
  check: [
    {
      q: '{{Optional.of(x)}} và {{Optional.ofNullable(x)}} khác nhau ở điểm nào?',
      options: ['Không khác nhau', 'of ném NPE nếu x null; ofNullable cho phép null → empty', 'ofNullable ném NPE nếu x null', 'of chỉ dùng với primitive'],
      answer: 1,
      explain: '{{Optional.of(x)}} ném NullPointerException ngay nếu x null (dùng khi chắc chắn có giá trị, lỗi lộ sớm); {{Optional.ofNullable(x)}} chấp nhận null và trả về {{Optional.empty()}}. Hai method khác nhau thật nên "không khác" sai; ofNullable chính là bản không ném NPE; Optional chỉ chứa object, primitive dùng OptionalInt/OptionalLong/OptionalDouble.',
    },
    {
      q: 'Khi nào nên dùng {{orElseGet}} thay vì {{orElse}}?',
      options: ['Luôn, vì nhanh hơn', 'Khi giá trị mặc định đắt và chỉ muốn tính khi Optional rỗng', 'Khi Optional có giá trị', 'Không bao giờ'],
      answer: 1,
      explain: 'Đối số của {{orElse}} được Java tính trước khi gọi method, kể cả khi Optional có giá trị; {{orElseGet}} nhận một supplier và chỉ gọi nó khi rỗng, nên dùng khi mặc định đắt (đọc DB) hoặc có side-effect. "Luôn dùng" sai: với hằng số, orElseGet chỉ thêm một lambda vô ích. "Khi Optional có giá trị" sai vì lúc đó cả hai đều trả giá trị bên trong. "Không bao giờ" sai vì bỏ qua đúng trường hợp quan trọng nhất.',
    },
    {
      q: 'Tại sao tránh {{opt.get()}}?',
      options: ['Ném NoSuchElementException khi rỗng', 'Chỉ làm việc với primitive', 'Luôn trả null', 'Không có method này'],
      answer: 0,
      explain: '{{get()}} ném {{NoSuchElementException}} khi rỗng, nghĩa là caller vẫn phải tự nhớ kiểm tra, mất đúng lợi ích của Optional. Dùng {{orElse}}/{{orElseGet}} hoặc {{orElseThrow}} với exception có thông điệp nghiệp vụ. Các phương án khác sai: get() làm việc với mọi kiểu object, không bao giờ trả null, và method này có thật (chỉ là không nên dùng trần).',
    },
  ],
  related: ['modern-002'],
  tags: ['Optional', 'orElse', 'orElseGet', 'API design'],
},
{
  id: 'lesson-modern-003',
  track: 'modern',
  order: 3,
  title: 'Pattern matching Java 21: record pattern lồng nhau, guard when và exhaustiveness',
  level: 'lead',
  minutes: 30,
  goals: [
    'Nói được record pattern (Java 21) bóc component của record khác gì instanceof pattern, kể cả lồng nhau',
    'Dùng guard {{when}} để tách một kiểu thành nhiều nhánh theo giá trị',
    'Hiểu exhaustiveness: compiler dùng sealed để bắt switch thiếu nhánh và báo lỗi khi thêm subtype mới',
  ],
  body: `**Tóm tắt:** Bài này đi sâu vào **pattern matching của Java 21** — ba thứ mà bài {{lesson-core-008}} chỉ chạm nhẹ: (1) **record pattern** cho phép bóc thẳng component của record ngay trong {{case}}, kể cả **lồng nhau**; (2) **guard {{when}}** thêm điều kiện phụ cho một nhánh; (3) **exhaustiveness** — compiler dùng danh sách subtype của {{sealed}} để bắt lỗi khi switch thiếu nhánh, và **báo lỗi biên dịch** ngay khi bạn thêm một subtype mới. Bài {{lesson-core-008}} đã dạy dùng record + sealed để **mô hình hoá kết quả nghiệp vụ**; bài này giả định bạn đã nắm phần đó và tập trung vào **cú pháp và cơ chế** của pattern matching.

### 1. Record pattern: bóc component ngay trong case

{{instanceof}} pattern (Java 16) chỉ gán một biến đã ép kiểu: {{if (p instanceof Card c)}}. **Record pattern** (Java 21, JEP 440) đi thêm một bước: **bóc luôn các component** của record ngay trong mẫu {{case}}.

~~~java
// Java 21 — chỉ để đọc hiểu; bài tập dưới đây biên dịch bằng Java 17
record Card(String last4, long amount) {}
record Transfer(String bank, long amount) {}

double fee(Object p) {
    return switch (p) {
        case Card(String last4, long amount) -> amount * 0.001;   // bóc 2 component
        case Transfer(String bank, long amount) -> 3000.0;
        default -> 0.0;
    };
}
~~~

Cơ chế: {{case Card(String last4, long amount)}} vừa kiểm tra kiểu {{Card}} vừa khai báo hai biến {{last4}} và {{amount}} nhận giá trị từ hai component. Bạn không cần viết {{c.last4()}} hay {{c.amount()}} nữa.

**Lồng nhau** là điểm mạnh nhất: component của record lại là record khác, nên pattern có thể lồng nhiều tầng, bóc sâu chỉ trong một dòng.

~~~java
record Address(String city, int distanceKm) {}
record Standard(Address to, int days) {}

String describe(Object d) {
    return switch (d) {
        // bóc Standard -> Address -> (city, km) và days, tất cả một dòng
        case Standard(Address(String city, int km), int days) -> city + " " + km + " " + days;
        default -> "unknown";
    };
}
~~~

{{case Standard(Address(String city, int km), int days)}} đọc là: "nếu là Standard, bóc field {{to}} (là Address) rồi bóc tiếp {{city}}, {{km}}, và bóc {{days}}". Đây là thứ chuỗi {{if-else}} {{instanceof}} không viết gọn được — bạn phải lồng nhiều {{if}} và cast nhiều lần.

~~~flow
title: Record pattern lồng: bóc sâu một dòng
dir: TB
obj((Object d)) -> std{Là Standard?}
std -> to[Bóc field to: Address]: có
std -> days[Bóc days]: có
std -> unk((unknown)): không
to -> citykm[Bóc city và km]
citykm -> out[Kết quả ghép chuỗi]
days -> out
~~~
Một case lồng bóc Standard rồi Address trong cùng một dòng; days bóc ngang hàng với Address, không nằm trong Address.

### 2. Guard when: điều kiện phụ cho một nhánh

Một nhánh {{case}} có thể kèm **guard** — một điều kiện boolean viết sau từ khoá {{when}}. Nếu pattern khớp nhưng guard **sai**, Java **không** chọn nhánh đó mà đi tiếp tìm nhánh khác.

~~~java
// Java 21
String classify(Object p) {
    return switch (p) {
        case Card c when c.amount() > 1_000_000 -> "VIP";   // guard: chỉ khi > 1 triệu
        case Card c -> "thuong";                            // Card còn lại
        case Transfer t -> "bank";
        case Wallet w -> "vi";
    };
}
~~~

Vì sao cần guard? Vì đôi khi bạn muốn tách **một** record thành nhiều nhánh theo **giá trị** của nó chứ không chỉ theo kiểu. Không có guard, bạn phải viết {{if}} lồng bên trong nhánh, làm switch mất ưu thế gọn gàng. Guard giữ cho switch **phẳng** mà vẫn tường minh.

Một quy tắc dễ sai: guard **không** làm mất tính exhaustive, nhưng compiler **không** suy luận guard có phủ hết giá trị hay không — một nhánh có guard **không** được tính là "đã phủ" kiểu đó. Vì vậy mỗi kiểu cần ít nhất một nhánh **không** guard làm "đáy"; nếu mọi nhánh của một kiểu đều có guard, compiler coi như thiếu và báo lỗi. Luôn để một nhánh {{case Card c ->}} không guard làm đáy.

### 3. Exhaustiveness và cách compiler báo lỗi khi thêm subtype

**Exhaustive** nghĩa là switch phủ **hết** mọi giá trị có thể vào. Với {{sealed interface}} (đã liệt kê {{permits}}), compiler biết **chính xác** tập subtype, nên nó kiểm tra được:

- Switch **thiếu** một subtype → lỗi biên dịch: the switch expression does not cover all possible input values.
- Bạn **thêm** một subtype mới vào {{permits}} (ví dụ {{Crypto}}) → **mọi** switch không có {{default}} trên kiểu đó **lỗi biên dịch**, và compiler chỉ đúng những chỗ cần sửa.

~~~text
// Giả sử thêm: record Crypto(String wallet, long amount) implements Payment {}
// Compiler báo tại mỗi switch cũ còn thiếu:
error: the switch expression does not cover all possible input values
  case Card c -> ...
  case Transfer t -> ...
  case Wallet w -> ...
  // THIẾU: case Crypto c -> ...
~~~

Đây là **lợi ích thật sự** so với {{if-else}}: thêm subtype mới thì {{if-else}} **im lặng** rơi xuống {{else}} cuối, không ai biết mà sửa. Ngược lại, nếu bạn thêm {{default}}, bạn **mất** lợi ích này — {{default}} nuốt luôn subtype mới. Vì vậy nguyên tắc: với hierarchy sealed, **đừng** viết {{default}} trong switch pattern.

### 4. Java 17 làm được gì, Java 21 thêm gì

| Tính năng | Java 17 | Java 21 |
|---|---|---|
| {{instanceof}} pattern (gán biến) | Có | Có |
| switch expression trên giá trị ({{case 1 ->}}) | Có | Có |
| switch pattern ({{case Card c ->}}) | Không | Có (JEP 441) |
| record pattern ({{case Card(a, b) ->}}) | Không | Có (JEP 440) |
| guard {{when}} | Không | Có |
| {{case null}} | Không | Có |

Bài tập dưới đây **biên dịch bằng Java 17** nên dùng {{instanceof}} pattern cộng truy cập nested thủ công ({{d.to().city()}}), mô phỏng đúng cách record pattern lồng + guard sẽ viết trong Java 21. Các đoạn {{switch}} pattern ở trên chỉ để đọc hiểu, không nằm trong bài tập.

> Senior tip: sức mạnh của sealed + switch pattern không nằm ở cú pháp mà ở **khả năng bắt lỗi lúc biên dịch**. Khi thêm một subtype nghiệp vụ mới, switch cũ nổ lỗi ngay, bạn đi từng chỗ thêm nhánh — không còn cảnh một nhánh mới âm thầm rơi vào {{else}} trả giá trị mặc định sai. Điều kiện tiên quyết: **không** dùng {{default}} và giữ subtype trong cùng package/module với sealed type.

### Liên hệ phỏng vấn
Interviewer hỏi: record pattern khác {{instanceof}} pattern ở điểm nào, record pattern lồng viết ra sao, guard {{when}} dùng khi nào và có phá exhaustive không, vì sao thêm subtype làm switch cũ lỗi biên dịch, {{default}} ảnh hưởng gì tới lợi ích này, Java 17 thiếu những gì so với Java 21. Bài tập dưới đây (biên dịch Java 17) bắt bạn mô hình hoá đơn giao hàng lồng nhau và tính giá bằng {{instanceof}} — chính là bản "Java 17" của record pattern lồng cộng guard.`,
  exercises: [
    {
      title: 'Mô phỏng record pattern lồng và guard: báo giá giao hàng',
      prompt: `Mô hình hoá đơn giao hàng bằng sealed + record lồng nhau, rồi tính giá bằng {{instanceof}} pattern (Java 17). Trong Java 21 cùng logic này viết gọn bằng record pattern lồng cộng guard {{when}}, nhưng bài tập bắt buộc biên dịch Java 17 nên dùng {{instanceof}} và truy cập nested thủ công.

- {{sealed interface Delivery}} permits {{Standard}}, {{Express}}, {{Pickup}}; interface khai báo {{Address to();}}.
- {{record Address(String city, int distanceKm)}}.
- {{record Standard(Address to, int days)}} implements Delivery.
- {{record Express(Address to, int days)}} implements Delivery.
- {{record Pickup(Address to, String point)}} implements Delivery.
- {{DeliveryQuote.cost(Delivery)}}:
  - Standard: 10.000 + 1.000 * distanceKm; nếu {{days > 5}} (giao trễ) cộng thêm 5.000 — đây là phần guard.
  - Express: 30.000 + 2.000 * distanceKm.
  - Pickup: 0.
- {{DeliveryQuote.label(Delivery)}}:
  - Standard → "STD " + city + " " + days + "d".
  - Express → "EXP " + city + " " + days + "d".
  - Pickup → "PICK " + city + " " + point.

Dùng {{if (d instanceof Standard s)}} rồi truy cập {{s.to().city()}}, {{s.to().distanceKm()}}, {{s.days()}}. Không dùng switch pattern (Java 21).`,
      starter: `sealed interface Delivery permits Standard, Express, Pickup {
    Address to();
}
record Address(String city, int distanceKm) {}
record Standard(Address to, int days) implements Delivery {}
record Express(Address to, int days) implements Delivery {}
record Pickup(Address to, String point) implements Delivery {}

class DeliveryQuote {
    static long cost(Delivery d) {
        throw new UnsupportedOperationException("TODO");
    }
    static String label(Delivery d) {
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
        Delivery std = new Standard(new Address("Hà Nội", 10), 3);
        Delivery stdLate = new Standard(new Address("Huế", 100), 7);
        Delivery exp = new Express(new Address("Hà Nội", 10), 1);
        Delivery pick = new Pickup(new Address("Hà Nội", 5), "A1");
        check("standard gần: 10.000 + 1.000*10", () -> eq(20000L, DeliveryQuote.cost(std)));
        check("standard xa giao trễ: +5.000 guard", () -> eq(115000L, DeliveryQuote.cost(stdLate)));
        check("express: 30.000 + 2.000*10", () -> eq(50000L, DeliveryQuote.cost(exp)));
        check("pickup miễn phí", () -> eq(0L, DeliveryQuote.cost(pick)));
        check("label standard", () -> eq("STD Hà Nội 3d", DeliveryQuote.label(std)));
        check("label express", () -> eq("EXP Hà Nội 1d", DeliveryQuote.label(exp)));
        check("label pickup", () -> eq("PICK Hà Nội A1", DeliveryQuote.label(pick)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface Delivery permits Standard, Express, Pickup {
    Address to();
}
record Address(String city, int distanceKm) {}
record Standard(Address to, int days) implements Delivery {}
record Express(Address to, int days) implements Delivery {}
record Pickup(Address to, String point) implements Delivery {}

class DeliveryQuote {
    static long cost(Delivery d) {
        if (d instanceof Standard s) {
            long c = 10_000L + 1_000L * s.to().distanceKm();
            if (s.days() > 5) c += 5_000L;          // guard: giao trễ
            return c;
        }
        if (d instanceof Express e) {
            return 30_000L + 2_000L * e.to().distanceKm();
        }
        if (d instanceof Pickup p) return 0L;
        throw new IllegalArgumentException("unknown: " + d);
    }
    static String label(Delivery d) {
        if (d instanceof Standard s) return "STD " + s.to().city() + " " + s.days() + "d";
        if (d instanceof Express e) return "EXP " + e.to().city() + " " + e.days() + "d";
        if (d instanceof Pickup p) return "PICK " + p.to().city() + " " + p.point();
        throw new IllegalArgumentException("unknown: " + d);
    }
}`,
      hints: [
        'Dùng {{instanceof}} pattern: {{if (d instanceof Standard s)}} cho biến {{s}} kiểu Standard đã ép kiểu.',
        'Truy cập nested thủ công: {{s.to().city()}}, {{s.to().distanceKm()}}; guard {{days > 5}} viết bằng {{if}} bên trong nhánh Standard.',
        'Mỗi record là subtype của {{Delivery}}; ba nhánh instanceof phủ hết, thêm {{throw}} phòng subtype lạ.',
      ],
      explain: `{{instanceof}} pattern (Java 16+) vừa kiểm tra kiểu vừa gán biến đã ép kiểu. Vì record lồng nhau (Standard chứa Address), ở Java 17 phải truy cập {{s.to().city()}} thủ công; trong Java 21 record pattern cho phép viết {{case Standard(Address(String city, int km), int days)}} bóc thẳng. Guard {{days > 5}} mô phỏng {{when}} của Java 21: tách Standard thành hai mức giá theo giá trị. Ba nhánh instanceof phủ hết subtype của sealed {{Delivery}}; thêm {{throw}} phòng subtype lạ.

Lỗi hay gặp: quên cộng 5.000 khi giao trễ; truy cập {{s.to()}} khi {{to}} null gây NPE; dùng switch pattern (Java 21) trong khi bài bắt buộc biên dịch Java 17.`,
    },
  ],
  check: [
    {
      q: 'Record pattern (Java 21) khác {{instanceof}} pattern ở điểm nào?',
      options: ['Chỉ kiểm tra kiểu', 'Bóc luôn component của record, kể cả lồng nhau', 'Chỉ dùng với primitive', 'Ném exception khi sai kiểu'],
      answer: 1,
      explain: '{{instanceof}} pattern chỉ gán biến đã ép kiểu ({{p instanceof Card c}}); record pattern (Java 21, JEP 440) bóc thẳng component: {{case Card(String last4, long amount)}}, và lồng được {{case Standard(Address(city, km), days)}}. "Chỉ kiểm tra kiểu" là instanceof cũ; record pattern dùng cho record chứ không phải primitive; sai kiểu thì không khớp chứ không ném exception.',
    },
    {
      q: 'Guard {{when}} trong switch pattern dùng để làm gì?',
      options: ['Thêm một subtype mới', 'Thêm điều kiện phụ cho một nhánh theo giá trị', 'Bỏ qua kiểm tra exhaustive', 'Thay cho {{default}}'],
      answer: 1,
      explain: 'Guard {{when}} thêm điều kiện boolean cho một nhánh: {{case Card c when c.amount() > 1_000_000 -> ...}}; nếu pattern khớp nhưng guard sai thì đi tiếp nhánh khác. Guard không thêm subtype, không bỏ exhaustive (compiler vẫn đòi mỗi kiểu có nhánh phủ hết), và không thay {{default}} — ngược lại {{default}} làm mất lợi ích exhaustive.',
    },
    {
      q: 'Khi thêm một subtype mới vào sealed interface, switch pattern (không default) trên kiểu đó sẽ thế nào?',
      options: ['Âm thầm chạy nhánh else', 'Lỗi biên dịch vì không exhaustive, chỉ đúng chỗ cần sửa', 'Tự động thêm nhánh mới', 'Chạy chậm hơn'],
      answer: 1,
      explain: 'Compiler biết toàn bộ subtype nhờ sealed, nên switch thiếu subtype mới **lỗi biên dịch** "does not cover all possible input values", liệt kê đúng những switch cần sửa. {{if-else}} mới âm thầm rơi xuống else; switch pattern không tự thêm nhánh; và không liên quan tốc độ. Nếu viết {{default}} thì mất lợi ích này.',
    },
  ],
  related: ['core-008', 'modern-004'],
  tags: ['record pattern', 'switch pattern', 'guard when', 'exhaustiveness', 'Java 21'],
},
{
  id: 'lesson-modern-004',
  track: 'modern',
  order: 4,
  title: 'Lambda, functional interface, method reference và compose',
  level: 'mid',
  minutes: 25,
  goals: [
    'Nói được functional interface là gì và lambda tạo thể hiện như thế nào',
    'Dùng method reference (static, instance, constructor) và compose (andThen/compose, Predicate.and/or)',
    'Viết pipeline kiểm tra hợp lệ bằng Predicate.and/or',
  ],
  body: `**Tóm tắt:** Lambda là hàm ẩn danh gán cho functional interface (một phương thức trừu tượng duy nhất); method reference rút gọn lambda; compose nối hàm, Predicate.and/or/negate ghép điều kiện. Đây là nền tảng của Stream và các API hiện đại.

### Sơ đồ compose: andThen vs compose

~~~flow
title: Function.andThen vs compose
in[Gia tri dau vao] -> f[f: T -> U]
f -> andthen[andThen(g): f roi g] -> g[g: U -> V] -> out1[Ket qua: g(f(x))]
in -> g2[g: U -> V]
g2 -> compose[compose(g): g roi f] -> f2[f: T -> U] -> out2[Ket qua: f(g(x))]
~~~

### Functional interface
Là interface có **đúng một phương thức trừu tượng** (SAM: single abstract method). Default method, static method và các method trùng với method public của {{Object}} (như {{equals}} trong {{Comparator}}) không tính. Annotation {{@FunctionalInterface}} là tuỳ chọn: lambda vẫn dùng được với interface không gắn nó, nhưng gắn vào thì compiler báo lỗi nếu ai đó lỡ thêm method trừu tượng thứ hai.

Lambda không có kiểu riêng: compiler nhìn vào **kiểu đích** (biến, tham số nhận lambda) để biết nó implement interface nào. Lúc chạy, JVM tạo object implement interface đó qua {{invokedynamic}} + {{LambdaMetafactory}}, không sinh file {{.class}} riêng như anonymous class.

~~~java
@FunctionalInterface
interface Check<T> {
    boolean test(T t);
}
Check<Integer> isEven = n -> n % 2 == 0;   // lambda
boolean ok = isEven.test(4);               // true
~~~

JDK có sẵn trong {{java.util.function}}:

| Interface | Method | Ý nghĩa |
|---|---|---|
| {{Predicate<T>}} | {{boolean test(T)}} | kiểm tra điều kiện |
| {{Function<T,R>}} | {{R apply(T)}} | biến T thành R |
| {{Consumer<T>}} | {{void accept(T)}} | nhận và xử lý, không trả gì |
| {{Supplier<T>}} | {{T get()}} | không nhận gì, trả ra giá trị |
| {{BiFunction<T,U,R>}}, {{UnaryOperator<T>}} | ... | hai tham số; T thành T |

Ngoài ra có bản cho primitive như {{IntPredicate}}, {{ToIntFunction}} để tránh boxing.

### Method reference: 4 dạng
Method reference là cách viết ngắn của một lambda chỉ gọi đúng một method có sẵn.

| Dạng | Ví dụ | Lambda tương đương |
|---|---|---|
| {{Class::staticMethod}} | {{Objects::isNull}} | {{x -> Objects.isNull(x)}} |
| {{Class::instanceMethod}} | {{String::isEmpty}} | {{s -> s.isEmpty()}} (tham số đầu là receiver) |
| {{object::instanceMethod}} | {{this::validate}}, {{list::add}} | {{x -> this.validate(x)}} |
| {{Class::new}} | {{ArrayList::new}} | {{() -> new ArrayList<>()}} |

### Compose (nối hàm)
{{Function.andThen}} / {{compose}} nối hai function; {{Predicate.and}}, {{or}}, {{negate}} ghép điều kiện.

~~~java
Function<Integer, Integer> plus1 = n -> n + 1;
Function<Integer, Integer> times2 = n -> n * 2;
Function<Integer, Integer> a = plus1.andThen(times2);  // plus1 trước: (n+1)*2, a.apply(3) = 8
Function<Integer, Integer> b = plus1.compose(times2);  // times2 trước: n*2+1, b.apply(3) = 7

Predicate<String> notBlank = s -> s != null && !s.isBlank();
Predicate<String> isVip = s -> s.startsWith("VIP");
Predicate<String> isAdmin = s -> s.equals("admin");
Predicate<String> canEnter = notBlank.and(isVip.or(isAdmin));  // không rỗng VÀ (VIP HOẶC admin)
Predicate<String> guest = canEnter.negate();
~~~

Cách nhớ: {{f.andThen(g)}} đọc "f rồi tới g"; {{f.compose(g)}} giống toán học f(g(x)), g chạy trước. {{and}}/{{or}} của Predicate short-circuit giống {{&&}}/{{||}}: nếu {{notBlank}} sai thì {{isVip}} không được gọi, nhờ vậy đặt kiểm tra null ở đầu là an toàn.

### Pitfall
- Lambda chỉ được dùng biến cục bộ **effectively final** (gán đúng một lần, không gán lại). Lý do: lambda **copy giá trị** của biến lúc được tạo, còn biến cục bộ nằm trên stack và biến mất khi method kết thúc, trong khi lambda có thể chạy sau đó, trên thread khác. Nếu cho phép gán lại, lambda và method sẽ nhìn thấy hai giá trị khác nhau, gây bug khó hiểu. Field ({{this.count}}) thì không bị giới hạn này vì lambda giữ tham chiếu tới {{this}}.
- {{object::instanceMethod}} tính {{object}} **ngay lúc tạo** method reference: {{obj::foo}} với {{obj}} null ném NPE ngay dòng đó, còn lambda {{() -> obj.foo()}} chỉ ném khi được gọi.
- Trong lambda, {{this}} là object của class bao ngoài; trong anonymous class, {{this}} là chính anonymous class đó.
- Side effect trong lambda (cộng dồn vào list hay biến bên ngoài) khó đọc và sai khi chạy parallel; ưu tiên trả kết quả qua {{map}}/{{collect}}.

### Comparator: sắp xếp và ghép điều kiện
{{Comparator}} là functional interface, dùng {{comparing}} rồi {{thenComparing}} để sắp xếp theo nhiều tiêu chuẩn.

~~~java
list.sort(Comparator.comparing(Transaction::month)       // theo tháng trước
        .thenComparing(Transaction::customerId)              // cùng tháng thì theo khách hàng
        .thenComparing(Transaction::amount, Comparator.reverseOrder()));  // rồi số tiền giảm dần
~~~
- {{Comparator.naturalOrder()}}/{{reverseOrder()}} là thứ tự tự nhiên/ngược; {{reversed()}} đảo **toàn bộ** comparator đứng trước nó, nên đặt sai vị trí sẽ đảo cả tiêu chí đầu.
- {{comparingInt}}/{{comparingLong}}/{{comparingDouble}} tránh autoboxing.
- {{Comparator.nullsFirst(...)}}/{{nullsLast(...)}} khi key có thể null, nếu không sẽ NPE lúc so sánh.

> Senior tip: ưu tiên method reference khi ngắn gọn hơn lambda; tránh lambda lồng quá sâu; cho logic phức tạp thì viết method riêng và tham chiếu tới nó.

### Liên hệ phỏng vấn
Interviewer hỏi: functional interface là gì, lambda khác method reference ở điểm nào, andThen vs compose khác nhau thế nào, Predicate.and/or dùng khi nào, biến bắt trong lambda phải effectively final vì sao. Bài tập dưới đây bắt bạn viết pipeline kiểm tra hợp lệ bằng Predicate.and/or.`,
  exercises: [
    {
      title: 'Pipeline kiểm tra hợp lệ bằng Predicate.and/or',
      prompt: `Cho {{User(String name, int age, String email)}}. Viết {{UserValidator.userValidator()}} trả về {{Predicate<User>}} kiểm tra: tên không rỗng, tuổi >= 18, email có ký tự "@". Dùng {{Predicate.and}} (và có thể dùng {{or}}/{{negate}}). Không dùng vòng lặp if thủ công.`,
      starter: `record User(String name, int age, String email) {}
class UserValidator {
    static java.util.function.Predicate<User> userValidator() {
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
        java.util.function.Predicate<User> v = UserValidator.userValidator();
        check("hợp lệ", () -> eq(true, v.test(new User("An", 20, "an@example.com"))));
        check("tên null", () -> eq(false, v.test(new User(null, 20, "a@b.com"))));
        check("tên trắng", () -> eq(false, v.test(new User("   ", 20, "a@b.com"))));
        check("dưới 18", () -> eq(false, v.test(new User("An", 17, "a@b.com"))));
        check("email không có @", () -> eq(false, v.test(new User("An", 20, "abiemail.com"))));
        check("cả nhiều lỗi", () -> eq(false, v.test(new User(null, 10, ""))));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record User(String name, int age, String email) {}
class UserValidator {
    static java.util.function.Predicate<User> userValidator() {
        java.util.function.Predicate<User> nameNotBlank = u -> u.name() != null && !u.name().isBlank();
        java.util.function.Predicate<User> adult = u -> u.age() >= 18;
        java.util.function.Predicate<User> hasEmail = u -> u.email() != null && u.email().contains("@");
        return nameNotBlank.and(adult).and(hasEmail);
    }
}`,
      hints: [
        'Khai báo từng điều kiện thành một biến {{Predicate<User>}} riêng, rồi ghép bằng {{p1.and(p2).and(p3)}}.',
        'Lambda {{u -> u.name() != null && !u.name().isBlank()}} kiểm tra tên; {{u -> u.age() >= 18}} kiểm tra tuổi; {{u -> u.email() != null && u.email().contains("@")}} kiểm tra email (đừng quên null).',
      ],
      explain: `{{Predicate.and}} trả về predicate mới đúng khi cả hai đúng, nên chuỗi {{nameNotBlank.and(adult).and(hasEmail)}} chỉ nhận user đáp ứng tất cả ba điều kiện. {{and}} short-circuit: user có tên null thì hai predicate sau không được gọi. Có thể bổ sung {{or}} (ít nhất một điều kiện) và {{negate}} (phủ định). {{isBlank()}} có từ Java 11: chuỗi rỗng hoặc chỉ toàn khoảng trắng đều là blank, khác {{isEmpty()}} chỉ kiểm tra độ dài 0, nên test "tên trắng" sẽ fail nếu bạn dùng isEmpty.

Ưu điểm so với một khối if dài: mỗi luật là một giá trị đặt tên được, test riêng được, và tái sử dụng/ghép lại theo ngữ cảnh (ví dụ luật cho admin = {{nameNotBlank.and(hasEmail)}}, bỏ luật tuổi).

Lỗi hay gặp: quên kiểm tra null trong từng lambda (NPE với email null); dùng {{isEmpty}} thay vì {{isBlank}}; nhầm {{and}} với {{or}}; nhầm thứ tự khi dùng {{andThen}}/{{compose}} của Function.`,
    },
  ],
  check: [
    {
      q: 'Functional interface là gì?',
      options: ['Interface có nhiều phương thức trừu tượng', 'Interface có đúng một phương thức trừu tượng', 'Interface không có phương thức', 'Class abstract'],
      answer: 1,
      explain: 'Functional interface có đúng một phương thức trừu tượng (default/static method không tính), nên compiler biết lambda đang implement method nào. Có nhiều method trừu tượng thì lambda không biết chọn cái nào; interface không có method nào thì không có gì để implement; abstract class không dùng được với lambda dù chỉ có một method trừu tượng. {{@FunctionalInterface}} là tuỳ chọn, giúp compiler kiểm tra.',
    },
    {
      q: '{{Predicate.and(other)}} trả về predicate đúng khi nào?',
      options: ['Khi ít nhất một predicate đúng', 'Khi cả hai predicate đều đúng', 'Khi predicate đầu tiên đúng', 'Luôn đúng'],
      answer: 1,
      explain: '{{and}} là phép logic AND (giống {{&&}}, có short-circuit): kết quả đúng chỉ khi cả hai đều đúng. "Ít nhất một đúng" là {{or}}; "chỉ cần predicate đầu đúng" bỏ qua predicate thứ hai, sai; "luôn đúng" không phải nghĩa của and.',
    },
    {
      q: 'Biến cục bộ bắt trong lambda phải là gì?',
      options: ['Có thể gán lại bất cứ khi nào', 'Effectively final (không gán lại sau khi gán)', 'Phải là static', 'Phải khai báo bằng từ khoá volatile'],
      answer: 1,
      explain: 'Lambda copy giá trị của biến cục bộ lúc được tạo, và có thể chạy sau khi method đã kết thúc hoặc trên thread khác. Bắt buộc effectively final (không cần ghi chữ final, chỉ cần không gán lại) để giá trị mà lambda thấy luôn giống giá trị trong method. Gán lại thì compiler báo lỗi; biến cục bộ không thể là static; volatile chỉ dùng cho field, không dùng cho biến cục bộ.',
    },
  ],
  related: [],
  tags: ['lambda', 'functional interface', 'method reference', 'Predicate'],
},
{
  id: 'lesson-modern-005',
  track: 'modern',
  order: 5,
  title: 'java.time: Instant, LocalDate, ZonedDateTime, múi giờ và cut-off ngân hàng',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt Instant, LocalDate, LocalDateTime, ZonedDateTime và khi nào dùng từng cái',
    'Quy đổi múi giờ qua ZoneId và tính toán theo múi giờ thực tế',
    'Xử lý cut-off ngân hàng: bỏ qua cuối tuần, tính ngày giá trị',
  ],
  body: `**Tóm tắt:** java.time thay java.util.Date/Calendar bằng các class bất biến, mỗi class đảm nhận một vai trò: Instant (thời điểm máy), LocalDate/LocalDateTime (lịch không múi giờ), ZonedDateTime (lịch + múi giờ). Chuyển đổi giữa chúng qua ZoneId; xử lý cut-off ngân hàng cần quy đổi sang múi giờ Việt Nam rồi tính ngày làm việc.

### Instant, LocalDate, ZonedDateTime
- {{Instant}}: thời điểm trên trục thời gian UTC (số giây/nano từ epoch), **không múi giờ**. Dùng để lưu vào DB, ghi log, tính khoảng thời gian.
- {{LocalDate}}: ngày (năm-tháng-ngày) không giờ, không múi giờ. Dùng sinh nhật, ngày giá trị.
- {{LocalDateTime}}: ngày + giờ, **chưa gán múi giờ**. "2024-03-01 09:00" ở Hà Nội và ở London là hai thời điểm cách nhau 7 tiếng, nên một mình {{LocalDateTime}} không đủ để biết sự kiện xảy ra lúc nào. Chỉ dùng cho giờ "trên đồng hồ treo tường" khi múi giờ đã rõ từ ngữ cảnh.
- {{ZonedDateTime}}: ngày + giờ + múi giờ ({{ZoneId}}), xác định duy nhất một thời điểm và biết luật đổi giờ của vùng đó. {{OffsetDateTime}} chỉ có offset cố định (+07:00), không biết luật đổi giờ.
- {{ZoneId}}: múi giờ theo vùng, ví dụ {{Asia/Ho_Chi_Minh}} (hiện là UTC+7, Việt Nam không đổi giờ mùa hè).
- {{Duration}}: khoảng thời gian tính bằng giây/nano ("đúng 24 giờ"). {{Period}}: khoảng thời gian theo lịch ("1 ngày", "1 tháng"). Ở vùng có đổi giờ mùa hè, {{zdt.plusDays(1)}} giữ nguyên giờ đồng hồ (có thể chỉ là 23 hoặc 25 giờ thật), còn {{zdt.plus(Duration.ofHours(24))}} cộng đúng 24 giờ nên giờ đồng hồ có thể lệch 1 tiếng.

Sơ đồ quy đổi Instant qua múi giờ thành các kiểu ngày/giờ:

~~~flow
title: Chuyen doi thoi gian: Instant -> Vung mui gio -> Ngay gio
instant[Instant: thoi diem UTC] -> atzone[atZone(Asia/Ho_Chi_Minh)]
atzone -> zdt[ZonedDateTime: ngay + gio + múi gio]
zdt -> localdate[.toLocalDate(): lay ngay]
zdt -> localtime[.toLocalTime(): lay gio]
zdt -> back[.toInstant(): quay lai UTC]
~~~

~~~java
Instant now = Instant.now();                                       // UTC
ZonedDateTime vn = now.atZone(ZoneId.of("Asia/Ho_Chi_Minh"));      // quy đổi sang VN
LocalDate today = vn.toLocalDate();                                // ngày ở VN
~~~

### DateTime formatter
~~~java
DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
String s = vn.format(fmt);
ZonedDateTime parsed = ZonedDateTime.parse(s, fmt.withZone(ZoneId.of("Asia/Ho_Chi_Minh")));
~~~

Chuỗi {{s}} không chứa thông tin múi giờ, nên phải gắn múi giờ bằng {{withZone}} thì mới parse được thành {{ZonedDateTime}}; nếu không sẽ ném {{DateTimeParseException}}.

### Bẫy kinh điển khi format
- {{YYYY}} là **năm theo tuần** (week-based year), không phải năm lịch. Ngày 30/12/2024 rơi vào tuần 1 của 2025, nên mẫu {{dd/MM/YYYY}} in ra "30/12/2025". Luôn dùng {{yyyy}} (hoặc {{uuuu}}).
- {{MM}} là tháng, {{mm}} là phút; {{HH}} là giờ 0–23, {{hh}} là giờ 1–12 (cần kèm {{a}} AM/PM).
- {{DateTimeFormatter}} bất biến và thread-safe, khai báo một hằng {{static final}} dùng chung được; {{SimpleDateFormat}} cũ thì **không** thread-safe, dùng chung giữa các thread sẽ ra ngày sai ngẫu nhiên.

### Cut-off ngân hàng
Quy tắc ví dụ: giao dịch sau 16:00 **giờ Việt Nam** được ghi nhận vào ngày làm việc tiếp theo; thứ Bảy, Chủ Nhật không phải ngày làm việc. Luôn quy đổi về múi giờ của nghiệp vụ trước khi so sánh với giờ cut-off. Server thường chạy giờ UTC: 16:30 giờ VN là 09:30 UTC, nếu so sánh giờ UTC với 16:00 bạn sẽ kết luận sai là "trước cut-off". Thực tế còn phải trừ ngày lễ (Tết, 30/4…), thường lưu trong một bảng lịch nghỉ.

Sơ đồ luồng tính ngày giá trị với cut-off:

~~~flow
title: Cut-off ngan hang: ngay gia tri theo gio VN
txn[Giao dich (Instant, gio UTC)] -> vn[Quy doi sang Asia/Ho_Chi_Minh]
vn -> cut{Sau 16:00 gio VN?}
cut -> next[Ngay ke tiep]: co
cut -> same[Ngay cung]: khong
next -> wknd{Cuoi tuan?}
same -> wknd
wknd -> mon[Doi sang Thu Hai]: co
wknd -> done[Ngay gia tri]: khong
~~~

### Đừng gọi now() trực tiếp trong logic nghiệp vụ
{{Instant.now()}} dùng đồng hồ hệ thống và **luôn trả UTC** (không phụ thuộc múi giờ máy chủ); {{LocalDate.now()}}/{{LocalDateTime.now()}} mới dùng múi giờ mặc định của máy chủ ({{ZoneId.systemDefault()}}), và múi giờ này có thể khác giữa máy dev và production. Hai cách làm đúng:
- Nhận thời điểm làm tham số (như bài tập dưới đây nhận {{Instant}}), hoặc
- Inject một {{java.time.Clock}} và gọi {{Instant.now(clock)}}; trong test dùng {{Clock.fixed(...)}} để "đóng băng" thời gian, test chạy lúc nào cũng ra cùng kết quả.

> Senior tip: với sự kiện **đã xảy ra** (giao dịch, log, audit), lưu {{Instant}} (PostgreSQL: cột {{timestamptz}}), chỉ chuyển sang múi giờ người dùng khi hiển thị. Với sự kiện **trong tương lai** theo giờ địa phương (lịch họp 9:00 sáng tháng sau), lưu {{LocalDateTime}} + timezone ID ({{Asia/Ho_Chi_Minh}}), vì quốc gia có thể đổi luật giờ trước ngày đó. Không lưu offset cố định (+07:00) thay cho timezone ID. Đừng dùng {{Date}}/{{Calendar}} trong code mới: chúng mutable và API múi giờ rất dễ dùng sai.

### Liên hệ phỏng vấn
Interviewer hỏi: Instant/LocalDateTime/ZonedDateTime dùng khi nào, sao không dùng Date/Calendar, quy đổi múi giờ ra sao, cut-off ngân hàng tính ngày giá trị thế nào, Duration vs Period khác nhau ở điểm nào. Bài tập dưới đây bắt bạn tính ngày giá trị bỏ qua cuối tuần và giờ cắt 16:00 giờ Việt Nam.`,
  exercises: [
    {
      title: 'Tính ngày giá trị (value date) bỏ qua cuối tuần và cut-off',
      prompt: `Viết {{ValueDateCalculator.valueDate(Instant transactionTime)}} trả về {{LocalDate}} ngày giá trị theo quy tắc:
- Quy đổi giao dịch sang múi giờ {{Asia/Ho_Chi_Minh}} (UTC+7).
- Nếu giao dịch sau 16:00 → sang ngày tiếp theo.
- Nếu ngày tính được rơi vào thứ Bảy hoặc Chủ Nhật thì dời tới thứ Hai kế tiếp.
- Giao dịch đúng 16:00:00 vẫn tính cùng ngày; từ 16:00:01 trở đi mới sang ngày sau.
- Không cần xử lý ngày lễ.

Lưu ý: tham số là {{Instant}} (giờ UTC), nên phải quy đổi sang giờ Việt Nam trước khi so sánh. Ví dụ {{2024-01-04T09:30:00Z}} là 16:30 thứ Năm giờ VN, tức đã sau cut-off.`,
      starter: `class ValueDateCalculator {
    static java.time.LocalDate valueDate(java.time.Instant transactionTime) {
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
    static java.time.Instant vn(int y, int m, int d, int h, int mi) {
        return java.time.LocalDateTime.of(y, m, d, h, mi).atZone(java.time.ZoneId.of("Asia/Ho_Chi_Minh")).toInstant();
    }
    public static void main(String[] args) {
        // 2024-01-01 là thứ Hai; 03=Thứ Tư, 04=Thứ Năm, 05=Thứ Sáu, 06=Thứ Bảy, 07=Chủ Nhật, 08=Thứ Hai, 09=Thứ Ba
        check("thứ năm 10:00 → hôm nay", () -> eq(java.time.LocalDate.of(2024, 1, 4), ValueDateCalculator.valueDate(vn(2024, 1, 4, 10, 0))));
        check("09:30 UTC = 16:30 giờ VN thứ năm → thứ sáu (phải quy đổi múi giờ)", () -> eq(java.time.LocalDate.of(2024, 1, 5), ValueDateCalculator.valueDate(java.time.Instant.parse("2024-01-04T09:30:00Z"))));
        check("20:00 UTC thứ sáu = 03:00 thứ bảy giờ VN → thứ hai", () -> eq(java.time.LocalDate.of(2024, 1, 8), ValueDateCalculator.valueDate(java.time.Instant.parse("2024-01-05T20:00:00Z"))));
        check("16:00:01 đã sau cut-off", () -> eq(java.time.LocalDate.of(2024, 1, 5), ValueDateCalculator.valueDate(java.time.Instant.parse("2024-01-04T09:00:01Z"))));
        check("thứ sáu 17:00 sau cut-off → thứ hai", () -> eq(java.time.LocalDate.of(2024, 1, 8), ValueDateCalculator.valueDate(vn(2024, 1, 5, 17, 0))));
        check("thứ bảy → thứ hai", () -> eq(java.time.LocalDate.of(2024, 1, 8), ValueDateCalculator.valueDate(vn(2024, 1, 6, 10, 0))));
        check("chủ nhật → thứ hai", () -> eq(java.time.LocalDate.of(2024, 1, 8), ValueDateCalculator.valueDate(vn(2024, 1, 7, 20, 0))));
        check("thứ sáu 15:00 trước cut-off → thứ sáu", () -> eq(java.time.LocalDate.of(2024, 1, 5), ValueDateCalculator.valueDate(vn(2024, 1, 5, 15, 0))));
        check("thứ sáu 16:00 đúng cut-off → thứ sáu", () -> eq(java.time.LocalDate.of(2024, 1, 5), ValueDateCalculator.valueDate(vn(2024, 1, 5, 16, 0))));
        check("thứ hai 17:00 sau cut-off → thứ ba", () -> eq(java.time.LocalDate.of(2024, 1, 9), ValueDateCalculator.valueDate(vn(2024, 1, 8, 17, 0))));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ValueDateCalculator {
    static java.time.LocalDate valueDate(java.time.Instant transactionTime) {
        java.time.ZoneId vn = java.time.ZoneId.of("Asia/Ho_Chi_Minh");
        java.time.ZonedDateTime zdt = transactionTime.atZone(vn);
        java.time.LocalDate d = zdt.toLocalDate();
        java.time.LocalTime cutOff = java.time.LocalTime.of(16, 0);
        // giao dịch sau 16:00 giờ Việt Nam sang ngày làm việc tiếp theo
        if (zdt.toLocalTime().isAfter(cutOff)) {
            d = d.plusDays(1);
        }
        // bỏ qua cuối tuần
        while (d.getDayOfWeek() == java.time.DayOfWeek.SATURDAY || d.getDayOfWeek() == java.time.DayOfWeek.SUNDAY) {
            d = d.plusDays(1);
        }
        return d;
    }
}`,
      hints: [
        'Quy đổi Instant sang múi giờ VN bằng {{atZone(ZoneId.of("Asia/Ho_Chi_Minh"))}}.',
        'Nếu giờ sau 16:00 thì {{d = d.plusDays(1)}}; sau đó lặp {{plusDays(1)}} mà vẫn là thứ Bảy/Chủ Nhật.',
        'Đúng 16:00 không tính là sau cut-off: dùng {{time.isAfter(LocalTime.of(16, 0))}}. {{isAfter}} trả false khi bằng nhau, đúng ý đề.',
      ],
      explain: `Thứ tự các bước là điểm mấu chốt:
1. Quy đổi {{Instant}} sang {{ZonedDateTime}} ở múi giờ VN, rồi mới lấy ngày ({{toLocalDate}}) và giờ ({{toLocalTime}}). Lấy ngày trước khi quy đổi sẽ sai với mọi giao dịch từ 17:00 UTC trở đi (đã sang ngày mới ở VN).
2. Xét cut-off: sau 16:00 thì cộng 1 ngày.
3. **Sau cùng** mới dời qua cuối tuần, bằng vòng lặp while (thứ Bảy cần dời 2 ngày, Chủ Nhật 1 ngày). Nếu dời cuối tuần trước rồi mới cộng cut-off, giao dịch thứ Sáu 17:00 sẽ ra thứ Bảy, sai.

Mọi class trong java.time đều bất biến: {{d.plusDays(1)}} trả về object mới chứ không sửa {{d}}, nên phải gán lại {{d = d.plusDays(1)}}. Quên gán lại là lỗi rất hay gặp, code vẫn biên dịch nhưng ngày không đổi.

Lỗi hay gặp khác: so sánh giờ UTC thay vì giờ VN (test 09:30 UTC sẽ fail); dùng {{!isBefore}} khiến đúng 16:00 bị tính sang ngày sau; dùng {{ZoneId.systemDefault()}} thay cho múi giờ cố định của nghiệp vụ, chạy trên server UTC sẽ sai.`,
    },
  ],
  check: [
    {
      q: 'Lưu {{Instant}} trong DB thì lưu gì?',
      options: ['Thời gian đã quy đổi về múi giờ người dùng', 'Thời điểm UTC (số giây từ epoch)', 'Chuỗi ngày tháng theo múi giờ máy chủ', 'Chỉ lưu ngày, không lưu giờ'],
      answer: 1,
      explain: '{{Instant}} là một thời điểm tuyệt đối (số giây + nano tính từ 1970-01-01T00:00Z), không phụ thuộc múi giờ, nên mọi server ở mọi nơi đọc ra cùng một thời điểm. Lưu giờ đã quy đổi theo người dùng hoặc theo máy chủ thì phải biết thêm múi giờ nào mới hiểu được, và đổi server/người dùng là sai. Chỉ lưu ngày thì mất giờ, không dùng cho giao dịch được.',
    },
    {
      q: 'ZonedDateTime khác LocalDateTime ở điểm nào?',
      options: ['Không khác', 'ZonedDateTime có múi giờ, xác định duy nhất một thời điểm; LocalDateTime chưa gán múi giờ', 'LocalDateTime chính xác hơn', 'ZonedDateTime không tính được khoảng thời gian'],
      answer: 1,
      explain: '{{LocalDateTime}} chỉ là ngày + giờ "trên đồng hồ treo tường", chưa gắn múi giờ nên chưa xác định được thời điểm thật (09:00 ở Hà Nội và 09:00 ở London cách nhau 7 tiếng). {{ZonedDateTime}} thêm múi giờ nên xác định duy nhất một thời điểm, và biết cả luật đổi giờ: ở vùng có giờ mùa hè, có giờ địa phương không tồn tại (khi vặn kim lên) hoặc xuất hiện hai lần (khi vặn kim lùi). Hai kiểu khác nhau rõ ràng nên "không khác" sai; LocalDateTime không chính xác hơn (cùng độ chính xác nano giây); ZonedDateTime tính khoảng thời gian được bằng {{Duration.between}}.',
    },
    {
      q: 'Báo cáo cuối năm in ngày 30/12/2024 ra thành "30/12/2025". Nguyên nhân nhiều khả năng nhất là gì?',
      options: [
        'Server đặt sai múi giờ',
        'Mẫu format dùng {{YYYY}} (năm theo tuần) thay vì {{yyyy}}',
        '{{LocalDate}} cộng thêm một năm khi format',
        'Dùng {{Instant}} thay vì {{LocalDate}}',
      ],
      answer: 1,
      explain: '{{YYYY}} là week-based year: ngày 30/12/2024 thuộc tuần 1 của năm 2025, nên in ra 2025. Lỗi này chỉ lộ ở vài ngày cuối tháng 12, rất dễ lọt qua test. Sai múi giờ chỉ làm lệch vài giờ (tối đa sang ngày bên cạnh), không nhảy cả một năm; LocalDate bất biến và format không bao giờ cộng thêm gì; còn Instant không format được bằng mẫu có năm nếu không gắn múi giờ (ném exception chứ không ra năm sai).',
    },
  ],
  related: [],
  tags: ['java.time', 'Instant', 'ZonedDateTime', 'timezone'],
},
{
  id: 'lesson-modern-006',
  track: 'modern',
  order: 6,
  title: 'Collectors nâng cao: downstream, giữ thứ tự bằng LinkedHashMap/TreeMap, toMap merge và teeing',
  level: 'senior',
  minutes: 35,
  goals: [
    'Đọc được chữ ký groupingBy/partitioningBy/toMap/teeing và chọn đúng downstream collector cho từng báo cáo',
    'Kiểm soát thứ tự key trong map kết quả bằng mapFactory (TreeMap/LinkedHashMap) và biết vì sao HashMap không có thứ tự',
    'Xử lý key trùng trong toMap bằng merge function thay vì để ném IllegalStateException, gộp hai thống kê bằng teeing',
  ],
  body: `**Tóm tắt:** {{Collectors}} có nhiều hơn {{toList}} và {{groupingBy}} cơ bản. Ba khái niệm quyết định chất lượng một báo cáo dựng bằng stream: **downstream collector** (phần tử cùng nhóm thì được làm gì tiếp), **mapFactory** (dùng loại map nào, tức là thứ tự key lúc duyệt) và **merge function** của {{toMap}} (xử lý key trùng thay vì ném {{IllegalStateException}}). Thêm {{partitioningBy}} cho báo cáo nhị phân và {{teeing}} để tính hai chỉ số trong một lượt duyệt. Bài này đọc theo thứ tự: collector là gì → các hàm tạo nhóm → thứ tự map → key trùng → hai nhóm → gộp chỉ số.

### Collector thực chất là gì (vì sao không cộng dồn vào biến ngoài)
Cách mọi người hay viết khi mới học stream:

~~~java
Map<String, BigDecimal> total = new HashMap<>();
orders.forEach(o -> total.merge(o.customerId(), o.amount(), BigDecimal::add));  // chạy được, nhưng sai khi parallel
~~~

Đoạn trên **có side-effect**: nó sửa một object sống bên ngoài pipeline. Chạy tuần tự thì đúng; đổi thành {{parallelStream}} là có thể mất bản ghi hoặc ném exception, vì {{HashMap}} không phải cấu trúc thread-safe và nhiều luồng cùng ghi vào nó. {{Collector}} tồn tại để mô tả phép "gom" theo cách máy có thể chạy an toàn trên nhiều luồng. Một collector gồm 5 thành phần ({{Collector.of(supplier, accumulator, combiner, finisher, characteristics)}}):

| Thành phần | Việc nó làm | Với {{toList}} |
|---|---|---|
| {{supplier()}} | tạo **container rỗng** (mỗi luồng một cái khi parallel) | một {{ArrayList}} mới |
| {{accumulator()}} | nhét một phần tử vào container | {{list.add(t)}} |
| {{combiner()}} | gộp hai container thành một | {{left.addAll(right)}} |
| {{finisher()}} | biến container thành kết quả cuối | trả chính list |
| {{characteristics()}} | mô tả tính chất để stream tối ưu | {{IDENTITY_FINISH}} |

Nhờ container là **của riêng từng luồng** rồi mới gộp bằng {{combiner}}, {{collect}} chạy đúng ở cả parallel mà không cần lock. Vì vậy có nguyên tắc: muốn gom dữ liệu thì dùng {{collect}}, đừng gom vào biến ngoài.

### groupingBy và downstream collector
Chữ ký (có 3 overload; thực dụng nhất là bản 3 tham số):

~~~java
groupingBy(classifier)                                  // key, mặc định HashMap + toList
groupingBy(classifier, downstream)                      // key + "giá trị mỗi nhóm là gì"
groupingBy(classifier, mapFactory, downstream)          // key + loại map + giá trị mỗi nhóm
~~~

Tham số thứ ba mới là thứ tạo ra "báo cáo": nó quyết định mỗi nhóm sẽ thành gì thay vì list phần tử thô.

~~~java
Map<String, Long> soDonTheoKhach = orders.stream()
    .collect(Collectors.groupingBy(Order::customerId, Collectors.counting()));

Map<String, BigDecimal> tongTienTheoKhach = orders.stream()
    .collect(Collectors.groupingBy(Order::customerId,
        Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add)));

Map<String, Optional<Order>> donLonNhatTheoThang = orders.stream()
    .collect(Collectors.groupingBy(Order::month,
        Collectors.maxBy(Comparator.comparing(Order::amount))));

// mỗi kênh bán hàng: tập mã khách hàng không trùng, đã sắp xếp
Map<String, Set<String>> khachTheoKenh = orders.stream()
    .collect(Collectors.groupingBy(Order::channel,
        Collectors.mapping(Order::customerId, Collectors.toCollection(TreeSet::new))));
~~~

Sơ đồ nhóm hai cấp khách hàng → tháng → tổng tiền:

~~~flow
title: Grouping hai cap: khach hang -> thang -> tong tien
orders[Danh sach don hang] -> g1[groupingBy(customerId)]
g1 -> g2[groupingBy(month)]
g2 -> sum[summingDouble(amount)]
sum -> ketqua[Map<khach, Map<thang, tong>>]
~~~

Downstream hay dùng: {{counting}}, {{summingInt}}/{{summingLong}}/{{summingDouble}}, {{averagingDouble}}, {{mapping(f, downstream)}} (biến phần tử rồi gom), {{filtering(pred, downstream)}} (lọc rồi gom), {{minBy}}/{{maxBy}}, {{reducing}}, {{toCollection(factory)}}, {{joining(", ")}}, và {{groupingBy}} lồng (báo cáo nhiều cấp). Muốn nhóm bằng cấu trúc song song an toàn: {{groupingByConcurrent}}.

### Thứ tự map: HashMap, LinkedHashMap hay TreeMap
{{groupingBy}} mặc định dùng map **không đảm bảo thứ tự** (hiện thực thường là {{HashMap}}; đặc tả {{Collector}} không cam kết kiểu/có thể đổi/tính thread-safe của {{Map}} trả về). Thứ tự duyệt vì thế phụ thuộc hiện thực và có thể đổi khi map resize — đừng dựa vào nó. Muốn báo cáo in ra theo thứ tự thì chọn đúng loại map qua mapFactory:

| Loại map | Thứ tự khi duyệt | Chi phí thêm | Dùng khi |
|---|---|---|---|
| {{HashMap}} | không có thứ tự | không | chỉ cần tra cứu theo key |
| {{LinkedHashMap}} | **thứ tự chèn** (bạn kiểm soát) | gần như không | cần thứ tự riêng, ví dụ xếp hạng theo doanh thu |
| {{TreeMap}} | **key** tăng dần theo Comparator | O(log n) mỗi lần chèn | key tự nhiên đã có nghĩa: tháng "YYYY-MM", mã vùng |

{{TreeMap}} giải quyết thứ tự **key**. Muốn sắp theo **giá trị** (doanh thu giảm dần) thì mapFactory không làm được, vì mapFactory chỉ được gọi trước khi có dữ liệu. Cách đúng: thu thập xong, sắp xếp các entry, rồi đổ vào một {{LinkedHashMap}} mới — đây chính là bài tập 1.

> Tháng định dạng "YYYY-MM" so theo chuỗi cũng ra đúng thứ tự thời gian, vì năm đứng trước và tháng luôn có 2 chữ số. Với định dạng "MM/YYYY" thì sai (01/2025 xếp trước 12/2024).

### toMap và IllegalStateException khi key trùng
{{Collectors.toMap(Order::customerId, Order::amount)}} được ví như {{map.put(k, v)}} cho từng phần tử, nhưng bản không có merge function dùng {{Map.merge}} với hàm "ném lỗi": gặp key trùng là {{IllegalStateException: Duplicate key ...}}.

Vì sao Java chọn báo lỗi thay vì ghi đè? Im lặng ghi đè nghĩa là đơn thứ hai của cùng khách hàng **biến mất** khỏi báo cáo doanh thu, và bạn chỉ phát hiện khi khách hàng khiếu nại. Fail-fast chuyển lỗi đó thành một exception ở dev/test.

Hai cách dùng đúng:

~~~java
// 1. Cung cấp merge function: (giá trị đã lưu, giá trị mới) -> giá trị giữ lại
Map<String, BigDecimal> tongTien = orders.stream()
    .collect(Collectors.toMap(Order::customerId, Order::amount, BigDecimal::add));

// 2. Muốn giữ TẤT CẢ bản ghi thì đổi sang groupingBy
Map<String, List<Order>> theoKhach = orders.stream()
    .collect(Collectors.groupingBy(Order::customerId));
~~~

Bẫy thứ hai của {{toMap}}: nó ném {{NullPointerException}} khi **value null** (không phải key). Lý do: bên trong nó gọi {{Map.merge}}, mà merge không nhận giá trị null. Xử lý: lọc trước {{.filter(o -> o.note() != null)}}, hoặc biến null thành giá trị mặc định ngay khi map value, hoặc dùng {{groupingBy}} + {{toList}} (groupingBy không gọi merge nên chấp nhận value null). Lưu ý: không thể "gom xong rồi xoá null" bằng {{keySet().removeIf}} — {{toMap}} đã ném lỗi **ngay trong lúc gom**, chưa kịp trả về map.

### partitioningBy: hai nhóm luôn tồn tại
{{partitioningBy(predicate)}} giống {{groupingBy}} nhưng key là {{Boolean}} và **cả hai key luôn có mặt** trong map (nhóm không có phần tử nào thì value là list rỗng). {{groupingBy}} thuần predicate thì key thiếu hoàn toàn, hay phải viết {{getOrDefault}}.

~~~java
Map<Boolean, List<Order>> donHoanHuy = orders.stream()
    .collect(Collectors.partitioningBy(o -> "CANCEL".equals(o.channel())));
long soDonHoanHuy = donHoanHuy.getOrDefault(Boolean.TRUE, List.of()).size();

// chia theo "đơn lớn" và tính luôn tổng tiền từng bên
Map<Boolean, BigDecimal> tongTheoNguong = orders.stream()
    .collect(Collectors.partitioningBy(o -> o.amount().compareTo(new BigDecimal("1000")) > 0,
        Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add)));
~~~
{{partitioningBy}} chỉ chia được **hai** nhóm; ba nhóm trở lên phải dùng {{groupingBy}} với một hàm phân lớp.

### teeing: hai thống kê trong một lượt duyệt
{{Collectors.teeing(c1, c2, merger)}} (Java 12) gửi **cùng một stream** cho hai collector rồi gộp hai kết quả bằng {{merger}}. Dùng khi cần một chỉ số dẫn xuất từ hai chỉ số khác mà không muốn duyệt dữ liệu hai lần và không muốn tự viết class gom counter.

~~~java
// tỷ lệ đơn hủy trên tổng số đơn
double tiLeHoanHuy = orders.stream().collect(Collectors.teeing(
    Collectors.filtering(o -> "CANCEL".equals(o.channel()), Collectors.counting()),
    Collectors.counting(),
    (hoanHuy, tongSo) -> tongSo == 0 ? 0.0 : hoanHuy / (double) tongSo));
~~~

{{teeing}} có thể lồng để ra ba chỉ số (bài tập 2). Nó chỉ cho **hai** collector mỗi lần, nên ba chỉ số cần hai lớp lồng và một record trung gian.

### Bảng chọn nhanh
| Muốn | Dùng |
|---|---|
| gom phần tử thành list | {{toList()}}/{{toUnmodifiableList()}} |
| đếm / tổng / trung bình theo nhóm | {{groupingBy(key, counting())}} / {{summingLong}} / {{averagingDouble}} |
| giá trị lớn nhất mỗi nhóm | {{groupingBy(key, maxBy(comparator))}} (value là {{Optional}}) |
| key duy nhất, dữ liệu có thể trùng key | {{toMap(k, v, mergeFn)}} |
| đúng 2 nhóm, luôn có cả 2 | {{partitioningBy(pred)}} |
| key phải sorted | mapFactory {{TreeMap::new}} |
| thứ tự theo doanh thu | gom xong rồi dựng lại {{LinkedHashMap}} |
| 2 chỉ số gộp thành 1 kết quả | {{teeing(c1, c2, merger)}} |

> Senior tip: đừng đổi sang {{parallelStream}} chỉ vì thấy {{collect}} chậm; điểm chết của báo cáo thường là vòng lặp gọi DB (N+1) hoặc {{toMap}} tạo map khổng lồ, không phải bản thân collector. Dùng {{reducing}}/{{mapping}} để giảm bản sao, và nếu thật sự cần parallel thì chia theo vùng dữ liệu bằng executor riêng.

### Liên hệ phỏng vấn
Interviewer hay hỏi: {{toMap}} trùng key thì sao và vì sao Java chọn ném lỗi, {{groupingBy}} có mấy tham số và tham số nào quyết định giá trị, làm sao để map kết quả sorted theo key và theo value, {{partitioningBy}} khác {{groupingBy}} ở điểm nào hữu ích, dùng {{collect}} thay vì {{forEach}} cộng vào biến ngoài ra sao, muốn hai chỉ số trong một lượt duyệt thì làm gì. Bài 1 kiểm tra phần sorted theo key và theo value, bài 2 kiểm tra {{toMap}} merge, {{partitioningBy}} và {{teeing}}.`,
  exercises: [
    {
      title: 'Báo cáo doanh thu nhiều cấp, đúng thứ tự cả hai chiều',
      prompt: `Cho {{record Order(String customerId, String month, String channel, BigDecimal amount)}} với {{month}} dạng "YYYY-MM". Viết {{SalesReport.report(List<Order> orders)}} trả về {{Map<String, Map<String, BigDecimal>>}}: khách hàng → (tháng → tổng tiền của khách đó trong tháng đó).

Yêu cầu:
- Map ngoài (khách hàng) phải duyệt ra theo **tổng doanh thu giảm dần**; hai khách cùng tổng thì mã khách hàng tăng dần.
- Map trong (tháng) phải duyệt ra theo **tháng tăng dần**.
- Cộng tiền bằng {{BigDecimal}}, không dùng double.
- Dùng stream + Collectors cho phần nhóm; phần sắp xếp theo doanh thu làm sau khi đã gom.
- Danh sách rỗng thì map rỗng. Khách hàng/tháng không có đơn thì không xuất hiện.`,
      starter: `record Order(String customerId, String month, String channel, BigDecimal amount) {}

class SalesReport {
    static Map<String, Map<String, BigDecimal>> report(List<Order> orders) {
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
    static void eqMoney(String expected, BigDecimal actual) {
        if (actual == null) throw new AssertionError("thieu gia tri, mong " + expected);
        if (actual.compareTo(new BigDecimal(expected)) != 0) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Order o(String c, String m, String v) {
        return new Order(c, m, "RETAIL", new BigDecimal(v));
    }
    public static void main(String[] args) {
        check("empty list -> empty map", () -> {
            eq(true, SalesReport.report(List.of()).isEmpty());
        });
        check("one order", () -> {
            Map<String, Map<String, BigDecimal>> r = SalesReport.report(List.of(o("KH001", "2024-03", "100.00")));
            eq(List.of("KH001"), new ArrayList<>(r.keySet()));
            eqMoney("100.00", r.get("KH001").get("2024-03"));
        });
        check("same customer same month sums", () -> {
            Map<String, Map<String, BigDecimal>> r = SalesReport.report(List.of(
                o("KH001", "2024-03", "100.00"), o("KH001", "2024-03", "250.50"), o("KH001", "2024-04", "50.00")));
            eqMoney("350.50", r.get("KH001").get("2024-03"));
            eqMoney("50.00", r.get("KH001").get("2024-04"));
            eq(2, r.get("KH001").size());
        });
        check("BigDecimal khong bi sai so lam tron", () -> {
            Map<String, Map<String, BigDecimal>> r = SalesReport.report(List.of(
                o("KH001", "2024-03", "0.10"), o("KH001", "2024-03", "0.20")));
            eqMoney("0.30", r.get("KH001").get("2024-03"));
        });
        check("thang ben trong duoc sap xep tang dan", () -> {
            Map<String, Map<String, BigDecimal>> r = SalesReport.report(List.of(
                o("KH001", "2024-12", "1"), o("KH001", "2023-11", "2"), o("KH001", "2024-01", "3"), o("KH001", "2024-05", "4")));
            eq(List.of("2023-11", "2024-01", "2024-05", "2024-12"), new ArrayList<>(r.get("KH001").keySet()));
        });
        check("khach hang ben ngoai sap theo doanh thu giam dan", () -> {
            Map<String, Map<String, BigDecimal>> r = SalesReport.report(List.of(
                o("KH001", "2024-01", "50.00"),
                o("KH002", "2024-01", "90.00"), o("KH002", "2024-02", "20.00"),
                o("KH003", "2024-01", "10.00"), o("KH003", "2024-02", "70.00"), o("KH003", "2024-03", "25.00")));
            eq(List.of("KH002", "KH003", "KH001"), new ArrayList<>(r.keySet()));
        });
        check("cung doanh thu thi ma khach tang dan", () -> {
            Map<String, Map<String, BigDecimal>> r = SalesReport.report(List.of(
                o("KH900", "2024-02", "50.00"), o("KH100", "2024-01", "50.00"), o("KH500", "2024-03", "50.00")));
            eq(List.of("KH100", "KH500", "KH900"), new ArrayList<>(r.keySet()));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Order(String customerId, String month, String channel, BigDecimal amount) {}

class SalesReport {
    static Map<String, Map<String, BigDecimal>> report(List<Order> orders) {
        // buoc 1: gom hai cap, thang dung TreeMap::new de key tang dan
        Map<String, Map<String, BigDecimal>> grouped = orders.stream()
            .collect(Collectors.groupingBy(
                Order::customerId,
                Collectors.groupingBy(Order::month, TreeMap::new,
                    Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add))));
        // bước 2: sắp khách hàng theo TỔNG doanh thu (mapFactory không sắp được theo giá trị)
        Comparator<String> byTotalDescThenId = (a, b) -> {
            int c = total(grouped.get(b)).compareTo(total(grouped.get(a)));
            return c != 0 ? c : a.compareTo(b);
        };
        Map<String, Map<String, BigDecimal>> out = new LinkedHashMap<>();
        grouped.keySet().stream().sorted(byTotalDescThenId).forEach(id -> out.put(id, grouped.get(id)));
        return out;
    }
    private static BigDecimal total(Map<String, BigDecimal> months) {
        return months.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}`,
      hints: [
        'Cấp trong dùng {{Collectors.groupingBy(Order::month, TreeMap::new, Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add))}} để tháng tự sắp xếp.',
        'Chưa có tổng thì không sắp được: gom xong hãy tính {{total}} cua moi khach bang {{values().stream().reduce(BigDecimal.ZERO, BigDecimal::add)}}.',
        'Cuoi day do vao {{LinkedHashMap}} theo danh sach key da sap — {{HashMap}}/{{TreeMap}} khong giu thu tu do.',
        'So sánh {{BigDecimal}} dung {{compareTo}}, không dung {{equals}} ({{equals}} phan biet 1.0 vs 1.00).',
      ],
      explain: `Bài này có hai bài toán riêng biệt và lời giải phải tách làm hai bước.

**Bước 1 — gom và cộng.** {{groupingBy(Order::customerId, downstream)}} nhóm đơn hàng theo khách; downstream là một {{groupingBy}} khác nhóm tiếp theo tháng và dùng {{reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add)}} để cộng tiền. {{reducing}} ở đây lấy value bằng hàm {{Order::amount}} rồi gộp bằng {{BigDecimal::add}}, nên kết quả là {{BigDecimal}} chứ không phải {{List<Order>}}. Truyền {{TreeMap::new}} cho mapFactory của cấp trong để tháng được sắp tăng dần.

**Bước 2 — sắp theo giá trị.** Map ngoài không thể sắp bằng mapFactory, vì mapFactory chỉ tạo container **rỗng** trước khi có dữ liệu. Nên phải gom xong, tính tổng của từng khách (cộng các value của map trong), rồi chèn vào một {{LinkedHashMap}} theo thứ tự đã sắp. {{LinkedHashMap}} duyệt theo thứ tự chèn nên giữ nguyên thứ tự sắp xếp.

Lỗi hay gặp:
- Quên comparator phụ: hai khách cùng tổng tiền thì thứ tự thành không xác định, test dễ đỏ khi đổi máy — luôn có tie-break.
- Dùng {{summingDouble}} cho tiền: {{double}} làm tròn, 0.1 + 0.2 ra 0.30000000000000004.
- So sánh {{BigDecimal}} bằng {{equals}}: {{new BigDecimal("1.0").equals(new BigDecimal("1.00"))}} là **false** dù cùng giá trị, vì {{equals}} so cả scale. Phải dùng {{compareTo}}.
- Sắp {{grouped.entrySet()}} rồi {{toMap}} ngược lại mà không truyền {{LinkedHashMap::new}} → thứ tự mất.
- Dùng {{forEach}} cộng vào map bên ngoài: chạy được tuần tự nhưng hỏng khi parallel.`,
    },
    {
      title: 'toMap merge, partitioningBy và teeing trong một bản ghi kiểm toán',
      prompt: `Vẫn dùng {{record Order(String customerId, String month, String channel, BigDecimal amount)}}. Viết lớp {{OrderAudit}} với ba method tĩnh:

1. {{Map<String, BigDecimal> revenueByCustomer(List<Order> orders)}}: tổng tiền theo khách. **Không được ném {{IllegalStateException}} khi trùng key** (một khách có nhiều đơn).
2. {{Map<Boolean, Long> customerCountByTier(List<Order> orders, BigDecimal threshold)}}: đếm **số khách hàng** có tổng tiền >= {{threshold}} (key {{true}}) và số khách còn lại (key {{false}}). Dùng {{toMap}} có merge rồi {{partitioningBy}} với downstream là {{counting}}. Map luôn có **cả hai key**, kể cả khi dữ liệu rỗng hoặc một nhóm không có ai.
3. {{Audit audit(List<Order> orders)}}: một lượt duyệt stream tính ba chỉ số — số đơn, số khách hàng phân biệt, tổng tiền. Dùng {{Collectors.teeing}} (có thể lồng). {{record Audit(long orderCount, long distinctCustomers, BigDecimal total)}}.`,
      starter: `record Order(String customerId, String month, String channel, BigDecimal amount) {}
record Audit(long orderCount, long distinctCustomers, BigDecimal total) {}

class OrderAudit {
    static Map<String, BigDecimal> revenueByCustomer(List<Order> orders) {
        throw new UnsupportedOperationException("TODO");
    }

    static Map<Boolean, Long> customerCountByTier(List<Order> orders, BigDecimal threshold) {
        throw new UnsupportedOperationException("TODO");
    }

    static Audit audit(List<Order> orders) {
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
    static void eqMoney(String expected, BigDecimal actual) {
        if (actual == null) throw new AssertionError("thieu gia tri, mong " + expected);
        if (actual.compareTo(new BigDecimal(expected)) != 0) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Order o(String c, String m, String v) {
        return new Order(c, m, "RETAIL", new BigDecimal(v));
    }
    public static void main(String[] args) {
        check("revenueByCustomer gộp key trùng lặp, không ném exception", () -> {
            Map<String, BigDecimal> r = OrderAudit.revenueByCustomer(List.of(
                o("KH001", "2024-01", "100.00"), o("KH002", "2024-01", "200.00"), o("KH001", "2024-02", "50.00")));
            eq(2, r.size());
            eqMoney("150.00", r.get("KH001"));
            eqMoney("200.00", r.get("KH002"));
        });
        check("revenueByCustomer voi danh sach rong", () -> {
            eq(true, OrderAudit.revenueByCustomer(List.of()).isEmpty());
        });
        check("tier: cả hai key luôn tồn tại khi không ai đạt ngưỡng", () -> {
            Map<Boolean, Long> r = OrderAudit.customerCountByTier(
                List.of(o("KH001", "2024-01", "10"), o("KH002", "2024-01", "20")), new BigDecimal("100"));
            eq(2, r.size());
            eq(0L, r.get(Boolean.TRUE));
            eq(2L, r.get(Boolean.FALSE));
        });
        check("tier: tổng bằng ngưỡng được tính vào nhóm true", () -> {
            Map<Boolean, Long> r = OrderAudit.customerCountByTier(
                List.of(o("KH001", "2024-01", "60"), o("KH001", "2024-02", "40"), o("KH002", "2024-01", "5")),
                new BigDecimal("100"));
            eq(1L, r.get(Boolean.TRUE));
            eq(1L, r.get(Boolean.FALSE));
        });
        check("tier: nhóm true rỗng khi dữ liệu rỗng", () -> {
            Map<Boolean, Long> r = OrderAudit.customerCountByTier(List.of(), new BigDecimal("100"));
            eq(0L, r.get(Boolean.TRUE));
            eq(0L, r.get(Boolean.FALSE));
        });
        check("audit dem don, dem khach phan biet va tong tien", () -> {
            Audit a = OrderAudit.audit(List.of(
                o("KH001", "2024-01", "10.00"), o("KH001", "2024-02", "15.00"), o("KH002", "2024-01", "20.00")));
            eq(3L, a.orderCount());
            eq(2L, a.distinctCustomers());
            eqMoney("45.00", a.total());
        });
        check("audit voi danh sach rong khong nem exception", () -> {
            Audit a = OrderAudit.audit(List.of());
            eq(0L, a.orderCount());
            eq(0L, a.distinctCustomers());
            eqMoney("0", a.total());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Order(String customerId, String month, String channel, BigDecimal amount) {}
record Audit(long orderCount, long distinctCustomers, BigDecimal total) {}

class OrderAudit {
    static Map<String, BigDecimal> revenueByCustomer(List<Order> orders) {
        // merge function gop tien khi cung khach hang xuat hien nhieu lan
        return orders.stream().collect(Collectors.toMap(
            Order::customerId, Order::amount, BigDecimal::add, TreeMap::new));
    }

    static Map<Boolean, Long> customerCountByTier(List<Order> orders, BigDecimal threshold) {
        return revenueByCustomer(orders).values().stream().collect(Collectors.partitioningBy(
            total -> total.compareTo(threshold) >= 0, Collectors.counting()));
    }

    static Audit audit(List<Order> orders) {
        // teeing long: ((so don, so khach), tong tien) -> Audit
        return orders.stream().collect(Collectors.teeing(
            Collectors.teeing(
                Collectors.counting(),
                Collectors.mapping(Order::customerId, Collectors.toCollection(HashSet::new)),
                (count, ids) -> new long[] { count, ids.size() }),
            Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add),
            (counts, total) -> new Audit(counts[0], counts[1], total)));
    }
}`,
      hints: [
        'Method 1: {{toMap(Order::customerId, Order::amount, BigDecimal::add)}} — tham số thứ ba la merge function cho khoa trung.',
        'Method 2: go method 1 roi {{values().stream().collect(partitioningBy(total -> total.compareTo(threshold) >= 0, counting()))}}. partitioningBy tu sinh ca hai key.',
        'Method 3: {{teeing}} chi gop HAI collector, nen long: teeing(teeing(counting(), mapping(...toCollection(HashSet::new))), reducing(...), merger).',
        'Dem khach hang phan biet bang cach thu thanh {{HashSet}} roi lay {{size}}, khong co "countingDistinct" trong Java 17.',
      ],
      explain: `**{{toMap}} có merge function** là cách duy nhất để nó chịu được key trùng; tham số thứ ba nhận (giá trị đã lưu, giá trị mới). Vì mỗi khách có thể có nhiều đơn, thiếu nó thì báo cáo sẽ chết giữa chừng với {{IllegalStateException}}. Thêm {{TreeMap::new}} để thứ tự key ổn định (không bắt buộc ở test nhưng tốt cho báo cáo).

**{{partitioningBy}} luôn trả cả hai key**: kể cả stream rỗng, map vẫn có {{false}} → 0 và {{true}} → 0. Đây là khác biệt thực dụng nhất so với {{groupingBy}} theo predicate, và là lý do người ta dùng nó cho các báo cáo đạt/không đạt: không cần {{getOrDefault}} và không sợ NPE khi unbox {{Long}}.

**{{teeing}} lồng**: mỗi lần {{teeing}} chỉ gộp hai collector, nên ba chỉ số cần hai lớp. Lớp trong gộp {{counting}} (số đơn) và {{mapping(customerId, toCollection(HashSet::new))}} (tập khách hàng distinct) thành một {{long[]}} tạm; lớp ngoài gộp {{long[]}} đó với tổng tiền từ {{reducing}} rồi gọi constructor {{Audit}}. Toàn bộ đi qua stream **một lần** thay vì ba lần gọi {{stream()}}.

Lỗi hay gặp:
- Dùng {{toMap}} ba tham số nhưng nhầm thứ tự merge: tham số là (giá trị cũ, giá trị mới).
- Quên {{counting}} là downstream → {{partitioningBy(pred)}} một tham số cho {{Map<Boolean, List<BigDecimal>>}}, không phải số đếm.
- Đếm distinct bằng {{distinct()}} rồi {{counting()}} trong cùng một collector là **không được** ({{counting}} không nhận stream); phải đổi phần tử sang tập hợp qua {{toCollection}}/{{toSet}}.
- {{reducing}} một tham số trả {{Optional}}; bản ba tham số có identity nên trả giá trị trần và an toàn với stream rỗng.
- Trong {{audit}} trên stream rỗng, {{reducing}} trả đúng {{BigDecimal.ZERO}} — nếu không có identity thì {{Optional}} rỗng và unbox sẽ NPE.`,
    },
  ],
  check: [
    {
      q: '{{Collectors.toMap(k, v}} gặp hai phần tử có cùng key sẽ làm gì?',
      options: ['Ghi đè bằng giá trị mới', 'Bỏ qua phần tử thứ hai', 'Ném IllegalStateException', 'Trả về List chứa cả hai giá trị'],
      answer: 2,
      explain: 'Bản hai tham số dùng merge function {{throwingMerger}}, ném IllegalStateException khi key trùng. Đây là lựa chọn có chủ đích: ghi đè hoặc bỏ qua đều làm mất dữ liệu trong báo cáo mà không ai biết. Muốn xử lý thì cung cấp merge function (tham số ba) hoặc đổi sang groupingBy.',
    },
    {
      q: 'Tham số nào của {{groupingBy}} quyết định giá trị của mỗi key trong map kết quả?',
      options: ['classifier', 'mapFactory', 'downstream collector', 'characteristics'],
      answer: 2,
      explain: 'classifier sinh key, mapFactory quyết định loại map (và thứ tự key), còn downstream collector quyết định mỗi nhóm được gom thành gì (toList, counting, reducing, groupingBy lồng...). Characteristics là mô tả tính chất để stream tối ưu, không phải tham số của groupingBy.',
    },
    {
      q: 'Muốn map kết quả duyệt ra theo thứ tự key tăng dần thì làm thế nào?',
      options: ['Dùng LinkedHashMap::new làm mapFactory', 'Dùng TreeMap::new làm mapFactory', 'Gọi sorted() trên stream trước collect', 'Không thể, map luôn không có thứ tự'],
      answer: 1,
      explain: 'TreeMap sắp key theo Comparator (hoặc tự nhiên), nên mapFactory TreeMap::new cho đúng thứ tự key. LinkedHashMap giữ thứ tự chèn, không tự sắp key; sorted() trên stream chỉ sắp phần tử chứ không sắp key của map dựng sau đó (trừ khi classifier đã gán key theo thứ tự mong muốn).',
    },
    {
      q: 'Điểm khác biệt hữu ích của partitioningBy so với groupingBy theo predicate?',
      options: ['Nhanh hơn', 'Chia tối đa 3 nhóm', 'Luôn có cả key true và false trong map', 'Trả về List thay vì Map'],
      answer: 2,
      explain: 'partitioningBy chứa cả hai khóa Boolean, nhóm không có phần tử sẽ có value rỗng (danh sách hoặc 0 khi counting), nên không cần getOrDefault. Nó chỉ chia được đúng 2 nhóm, không phải 3.',
    },
  ],
  related: ['modern-008', 'modern-029'],
  tags: ['Collectors', 'groupingBy', 'toMap', 'partitioningBy', 'teeing'],
},
{
  id: 'lesson-modern-007',
  track: 'modern',
  order: 7,
  title: 'Fan-out gọi nhiều service song song: CompletableFuture, timeout, fallback và virtual threads',
  level: 'senior',
  minutes: 40,
  goals: [
    'Biết vì sao gọi tuần tự 3 service cộng thời gian và fan-out rút về bằng service chậm nhất',
    'Dùng supplyAsync với executor riêng, allOf để chờ, exceptionally/completeOnTimeout cho fallback và timeout',
    'Giải thích được virtual threads và structured concurrency thay đổi gì so với CompletableFuture',
  ],
  body: `**Tóm tắt:** Một màn hình cần dữ liệu từ 3 service độc lập. Nếu gọi tuần tự, thời gian phản hồi là **tổng** của 3 lần gọi (600 ms cho 3 lần 200 ms). Fan-out là phát động cả 3 cùng lúc rồi chờ: thời gian chỉ còn bằng lần **chậm nhất** (200 ms). Trong Java 8+ cách thuần là {{CompletableFuture}} với {{supplyAsync}} + {{allOf}} + {{orTimeout}}/{{completeOnTimeout}} + {{exceptionally}} cho fallback. Từ Java 21, virtual threads cho phép viết code tuần tự mà vẫn song song, và structured concurrency (preview) quản lý nhóm task con theo cây.

### Kiến trúc Fan-out: phát động 3 nguồn cùng lúc, chờ hết

~~~flow
title: Fan-out: phat dong 3 nguon cung luc, cho het
web[Web Handler] -> p[supplyAsync: Profile]
web -> o[supplyAsync: Orders]
web -> s[supplyAsync: Score]
p --> all[allOf: cho tat ca]
o --> all
s --> all
all -> join[join: lay gia tri]
join -> page[Page object]
~~~

### Bài toán: 3 lần gọi, mỗi lần 200 ms
~~~seq
title: Trang chủ gọi 3 service
actors: Web | Profile | Orders | Score
Web -> Profile: GET /profile
Web -> Orders: GET /orders
Web -> Score: GET /score
note Web..Score: ca 3 phat dong cung luc
Profile --> Web: 200 ms
Orders --> Web: 200 ms
Score --> Web: 200 ms
note Web..Score: tong thoi gian ~200 ms, khong phai 600 ms
~~~

Code tuần tự (rất hay gặp trong service mới viết):

~~~java
Profile p = profileClient.get(id);      // 200 ms
List<Order> o = orderClient.list(id);   // 200 ms
Score s = scoreClient.of(id);           // 200 ms
// tổng: 600 ms, trong khi 3 lần gọi không phụ thuộc nhau
~~~

Ba lần gọi này **độc lập**: không cái nào cần kết quả của cái trước. Đó là điều kiện để fan-out. Nếu lần gọi thứ hai cần id lấy từ lần thứ nhất thì không song song hoá được (đó là quan hệ phụ thuộc, dùng {{thenCompose}}).

### CompletableFuture là gì, đọc từ gốc
{{java.util.concurrent.Future}} thường (trả về từ {{ExecutorService.submit}}) chỉ có {{get()}} là **chặn** và không ghép được việc tiếp theo. {{CompletableFuture}} (Java 8) vừa là hộp chứa kết quả, vừa là nơi đăng ký các bước chạy sau khi có kết quả. Nó có ba trạng thái: chưa xong, xong bình thường (có value), xong với lỗi (có exception).

Phát động một việc trên executor khác:

~~~java
Executor io = Executors.newFixedThreadPool(32);
CompletableFuture<Profile> f = CompletableFuture.supplyAsync(() -> profileClient.get(id), io);
// f trả về NGAY, chưa chờ. Thread của web chưa bị giữ.
~~~

**Luôn truyền executor.** Không truyền thì {{supplyAsync}} chạy trên {{ForkJoinPool.commonPool()}}, mà pool này mặc định chỉ có khoảng "số CPU - 1" luồng và **dùng chung cho toàn JVM** (kể cả parallel stream). Gọi I/O là chặn: 7 request đồng thời là pool hết chỗ, mọi tính toán parallel khác trong process bị đói. Vì vậy: pool riêng cho I/O (đặt tên thread để đọc được jstack), pool chung để cho CPU.

### Nối việc và gộp việc
| Method | Dùng khi | Kết quả |
|---|---|---|
| {{thenApply(fn)}} | biến kết quả thành kết quả khác (cùng bước) | {{CF<U>}} |
| {{thenCompose(fn)}} | bước tiếp theo **tự trả về một CF** (tránh CF lồng CF) | {{CF<U>}} |
| {{thenAccept}} / {{thenRun}} | chỉ tiêu thụ kết quả / chỉ làm việc không cần giá trị | {{CF<Void>}} |
| {{thenCombine(other, fn)}} | hai việc **độc lập** gộp lại khi cả hai xong | {{CF<V>}} |
| {{exceptionally(fn)}} | dựng fallback khi nhánh lỗi | {{CF<T>}} |
| {{handle(fn)}} | chạy cả trường hợp thành công lẫn lỗi | {{CF<U>}} |
| {{whenComplete(fn)}} | quan sát/hậu kỳ (đo time, log) rồi ném lỗi tiếp | {{CF<T>}} |

{{thenApply}} và {{thenCompose}} là {{map}} và {{flatMap}} của thế giới async: nếu hàm của bạn trả về {{CompletableFuture}}, dùng {{thenApply}} sẽ cho {{CompletableFuture<CompletableFuture<X>>}} — vô dụng.

### Fan-out rồi chờ: allOf
{{CompletableFuture.allOf(a, b, c)}} trả về {{CompletableFuture<Void>}}: nó chỉ báo "tất cả đã xong", **không chứa giá trị**. Vì vậy phải giữ danh sách future để đọc từng cái:

~~~java
List<CompletableFuture<Item>> calls = sources.stream()
    .map(s -> CompletableFuture.supplyAsync(s, io))
    .toList();
CompletableFuture<Void> done = CompletableFuture.allOf(calls.toArray(new CompletableFuture[0]));
// done.join() chi bao "da xong", gia tri lay tu calls
List<Item> items = calls.stream().map(CompletableFuture::join).toList();
~~~

Sau khi {{allOf}} hoàn thành thì mọi future đã xong, nên {{join}} ở bước sau **không chặn**. Đây là mẫu chuẩn: phát động hết, ghép fallback/timeout, {{allOf}}, rồi gộp.

### Timeout: orTimeout và completeOnTimeout (Java 9+)
~~~java
// lỗi nếu quá 200 ms: future hoàn thành với TimeoutException
f.orTimeout(200, TimeUnit.MILLISECONDS);
// hoặc dùng giá trị mặc định nếu quá 200 ms:
g.completeOnTimeout("N/A", 200, TimeUnit.MILLISECONDS);
~~~

Hai điểm hay bị hiểu sai:
- Timeout **không dừng** công việc bên dưới. Nó chỉ hoàn thành future bằng {{TimeoutException}}; thread đang gọi HTTP vẫn gọi tiếp cho tới khi xong. Muốn thật sự dừng phải có **timeout ở tầng HTTP client**: đặt connect/socket timeout ({{RestClient}} qua request factory, Apache HttpClient đặt socket timeout), hoặc dùng {{Future.cancel(true)}} trên task đã {{submit}}. Lưu ý {{java.net.http.HttpClient}} chỉ có {{connectTimeout}} (không có read timeout sẵn), nên phải tự bọc thêm timeout ở tầng trên.
- {{orTimeout}} làm hỏng cả chuỗi nếu bạn không xử lý lỗi phía sau; {{completeOnTimeout}} tiện cho fallback nhưng che mất thông tin "nguồn này chậm".

{{join()}} ném {{CompletionException}} (unchecked) còn {{get()}} ném {{ExecutionException}} (checked); cả hai **bọc** lỗi gốc, nên muốn biết lỗi gì thật thì xem {{getCause()}}.

### Fallback từng nhánh trước khi gộp
Nếu một nhánh lỗi mà không xử lý, {{allOf}} sẽ hoàn thành **với lỗi** và bạn mất luôn kết quả của các nhánh tốt. Cách làm: "chuẩn hoá" mỗi nhánh thành future không bao giờ lỗi.

~~~java
CompletableFuture<String> safe = CompletableFuture.supplyAsync(scoreClient::fetch, io)
        .orTimeout(200, TimeUnit.MILLISECONDS)
        .exceptionally(ex -> "N/A");     // nguồn lỗi hoặc chậm -> giá trị mặc định
~~~

Sau {{exceptionally}} thì lỗi đã được "tiêu"; đặt nó ở cuối chuỗi. Nếu muốn biết nguồn nào phải fallback để log/metric, dùng {{handle((v, ex) -> ...)}} thay cho {{exceptionally}}.

### Virtual threads (Java 21): cùng bài toán, code tuần tự
Virtual thread là thread do JVM quản lý trên một vài carrier thread OS. Khi nó block ở {{sleep}}, {{read}}, {{await}}, nó được **gỡ khỏi** carrier (unmount) và carrier đi chạy thread khác, nên block gần như miễn phí. Kết quả: giữ code tuần tự dễ đọc mà vẫn có fan-out.

~~~java
try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
    var p = pool.submit(() -> profileClient.get(id));
    var o = pool.submit(() -> orderClient.list(id));
    var s = pool.submit(() -> scoreClient.of(id));
    // van can timeout: get(timeout) hoac deadline
    return new Page(p.get(200, TimeUnit.MILLISECONDS),
                    o.get(200, TimeUnit.MILLISECONDS),
                    s.get(200, TimeUnit.MILLISECONDS));
}   // close() doi moi task con hoan tat (neu bi interrupt khi doi, co interrupt duoc khoi phuc)
~~~

Không phải silver bullet: nó không làm tăng tốc việc CPU-bound, vẫn cần **giới hạn đồng thời** xuống DB (Semaphore hoặc pool DB), và ở Java 21 code trong {{synchronized}} dài hạn có thể bị **pinning** carrier thread (JDK 24 đã cải thiện, {{-Djdk.tracePinnedThreads=full}} để soi). Với Spring Boot 3.2+ chỉ cần {{spring.threads.virtual.enabled=true}} cho MVC.

### Structured concurrency (preview, Java 21+)
Vấn đề còn lại: fan-out bằng {{CompletableFuture}} hay virtual threads thì các task con vẫn là "sương mù" — thread gọi không biết mình đã đẻ bao nhiêu task, một task lỗi thì các task khác vẫn chạy tiếp, và timeout không hủy được. Structured concurrency gom task con vào một scope có cây:

~~~java
// CHỈ để biết: preview, API có thể đổi giữa các JDK; dùng được với --enable-preview
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    StructuredTaskScope.SubTask<Profile> p = scope.fork(() -> profileClient.get(id));
    StructuredTaskScope.SubTask<List<Order>> o = scope.fork(() -> orderClient.list(id));
    StructuredTaskScope.SubTask<Score> s = scope.fork(() -> scoreClient.of(id));
    scope.joinUntil(Instant.now().plusMillis(250)).throwIfFailed();
    return new Page(p.get(), o.get(), s.get());
}   // scope dong = moi task con duoc huy
~~~

Sơ đồ scope gom các task con và hủy khi một nhánh lỗi:

~~~flow
title: Structured concurrency: scope gom task con, loi huy con lai
scope[StructuredTaskScope] -> fork1[fork: Profile]
scope -> fork2[fork: Orders]
scope -> fork3[fork: Score]
fork1 -> join[joinUntil: cho het hoac timeout]
fork2 -> join
fork3 -> join
join -> fail{Co nhanh loi?}
fail -> cancel[Huy con lai]: co
fail -> ketqua[Tra ket qua]: khong
~~~

{{ShutdownOnFailure}}: một nhánh lỗi thì hủy các nhánh còn lại và ném {{ExecutionException}} có cause là **lỗi gốc** (không bọc 2 lớp như {{CompletionException}}). Ý tưởng đi kèm là {{ScopedValue}} thay {{ThreadLocal}} (bất biến, có phạm vi, rẻ). Trạng thái: vẫn preview/incubating, **không bật trong production** trước khi chắc JDK của team ổn định.

### Bảng chọn cách làm
| Cách | Code | Timeout/fallback | Huỷ khi 1 nhánh loi | Dung duoc JDK |
|---|---|---|---|---|
| Tuần tự | đơn giản nhất | dễ | không áp dụng | 8 |
| CompletableFuture fan-out | rườm rà nhưng kiểm soát được | {{orTimeout}}, {{exceptionally}} | không tự động | 8 (timeout: 9+) |
| Virtual threads + submit | tuần tự, dễ đọc | phải tự đặt | khi cancel Future | 21 |
| StructuredTaskScope | tuần tự, có cây | {{joinUntil}} | có, mặc định | 21+ preview |

### Lỗi hay gặp trên production
- Không truyền executor → {{I/O}} chạy trên {{commonPool}}, nghẽn toàn JVM.
- {{join()}} từng future trong vòng lặp → thành tuần tự (mỗi lần chờ cái kế tiếp).
- Không có fallback trước {{allOf}} → một nguồn lỗi làm mất cả trang.
- Tin rằng timeout sẽ dừng gọi HTTP → vẫn còn trả tiền và vẫn còn giữ thread.
- Không có **deadline tổng thể**: 3 nhánh timeout 200 ms cộng ghép đoạn sau có thể vượt quá SLA của caller.
- Nuốt lỗi im lặng trong {{exceptionally}} → metric không biết nguồn nào hỏng.
- Gửi quá nhiều request đồng thời xuống DB: fan-out làm tăng đồng thời, phải giữ pool DB/Semaphore.

> Senior tip: đặt ngân sách thời gian cho cả request (ví dụ caller cho 300 ms): mỗi nhánh timeout nhỏ hơn ngân sách, và dùng deadline tuyệt đối ({{joinUntil(Instant)}} hoặc {{get(deadline - now)}}) thay vì timeout tương đối cho từng nhánh, vì thời gian xếp hàng trong executor cũng phải tính vào. Luôn phát ra metric {{source=profile,status=ok|timeout|error}} để khi một nguồn chậm thì thấy ngay trên dashboard thay vì chỉ thấy trang chậm.

### Liên hệ phỏng vấn
Interviewer hỏi: vì sao gọi tuần tự lại chậm, {{allOf}} có trả giá trị không, {{thenApply}} khác {{thenCompose}} chỗ nào, timeout có hủy được lời gọi bên dưới không, lỗi một nhánh xử lý thế nào, executor nào nên dùng và vì sao không dùng commonPool, virtual threads thay gì cho CompletableFuture, structured concurrency giải quyết vấn đề gì còn sót. Bài tập dưới đây cho bạn viết một aggregator 3 nguồn có timeout, fallback và chứng minh nó thật sự song song.`,
  exercises: [
    {
      title: 'Aggregator 3 nguồn: song song, timeout, fallback, không treo',
      prompt: `Viết class {{Aggregator}} nhận một {{java.util.concurrent.Executor}} trong constructor. Method {{Map<String, String> fetchAll(List<Source> sources, long timeoutMs)}}:

- {{record Source(String name, String fallback, java.util.function.Supplier<String> call)}}.
- **Phát động mọi nguồn cùng lúc** trên executor được truyền vào (không chạy tuần tự, không dùng commonPool).
- Chờ cho tới khi mọi nguồn đã có kết luận (thành công, lỗi, hoặc quá {{timeoutMs}}) rồi trả về một {{Map}} theo tên nguồn.
- Nguồn ném exception, trả về {{null}}, hoặc chưa xong sau {{timeoutMs}} thì dùng {{fallback}} của chính nguồn đó. **Không được ném exception ra ngoài** và không được treo.
- Thứ tự key trong map phải theo đúng thứ tự danh sách {{sources}}.

Test điều khiển thời gian bằng {{CountDownLatch}}: khi nào test buông latch thì nguồn mới trả kết quả, nên nếu code của bạn chạy tuần tự hoặc chờ từng cái thì test sẽ phát hiện.`,
      starter: `record Source(String name, String fallback, java.util.function.Supplier<String> call) {}

class Aggregator {
    private final java.util.concurrent.Executor executor;

    Aggregator(java.util.concurrent.Executor executor) {
        this.executor = executor;
    }

    Map<String, String> fetchAll(List<Source> sources, long timeoutMs) {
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
    static ExecutorService newPool() {
        AtomicInteger n = new AtomicInteger();
        return Executors.newFixedThreadPool(6, r -> { Thread t = new Thread(r, "io-" + n.incrementAndGet()); t.setDaemon(true); return t; });
    }
    static Source src(String name, String fallback, Supplier<String> call) {
        return new Source(name, fallback, call);
    }
    public static void main(String[] args) {
        check("tat ca nguon thanh cong: map theo ten, giu thu tu danh sach", () -> {
            ExecutorService pool = newPool();
            try {
                Map<String, String> r = new Aggregator(pool).fetchAll(List.of(
                    src("profile", "P?", () -> "user"),
                    src("orders", "O?", () -> "5 đơn"),
                    src("score", "S?", () -> "50%")), 1000);
                eq(List.of("profile", "orders", "score"), new ArrayList<>(r.keySet()));
                eq("user", r.get("profile"));
                eq("5 đơn", r.get("orders"));
                eq("50%", r.get("score"));
            } finally { pool.shutdownNow(); }
        });
        check("nguon nem exception: chi nguon do dung fallback", () -> {
            ExecutorService pool = newPool();
            try {
                Map<String, String> r = new Aggregator(pool).fetchAll(List.of(
                    src("profile", "P?", () -> "user"),
                    src("orders", "O?", () -> { throw new IllegalStateException("503"); }),
                    src("score", "S?", () -> "50%")), 1000);
                eq("user", r.get("profile"));
                eq("O?", r.get("orders"));
                eq("50%", r.get("score"));
            } finally { pool.shutdownNow(); }
        });
        check("nguon tra null: dung fallback", () -> {
            ExecutorService pool = newPool();
            try {
                Map<String, String> r = new Aggregator(pool).fetchAll(List.of(src("score", "S?", () -> null)), 1000);
                eq("S?", r.get("score"));
            } finally { pool.shutdownNow(); }
        });
        check("danh sach rong: map rong, khong treo", () -> {
            ExecutorService pool = newPool();
            try { eq(true, new Aggregator(pool).fetchAll(List.of(), 1000).isEmpty()); }
            finally { pool.shutdownNow(); }
        });
        check("fan-out that: 3 nguồn đứng chung một barrier", () -> {
            ExecutorService pool = newPool();
            CyclicBarrier barrier = new CyclicBarrier(3);   // chi qua khi 3 nguon chay CUNG LUC
            Supplier<String> gated = () -> {
                try { barrier.await(3, TimeUnit.SECONDS); } catch (Exception e) { throw new IllegalStateException(e); }
                return "ok";
            };
            try {
                Map<String, String> r = new Aggregator(pool).fetchAll(
                    List.of(src("a", "A?", gated), src("b", "B?", gated), src("c", "C?", gated)), 3000);
                eq("ok", r.get("a"));
                eq("ok", r.get("b"));
                eq("ok", r.get("c"));
            } finally { pool.shutdownNow(); }
        });
        check("moi nguon chay tren executor duoc truyen, ten thread bat dau bang io-", () -> {
            ExecutorService pool = newPool();
            Map<String, String> threads = new ConcurrentHashMap<>();
            Supplier<String> spy = () -> { threads.put(Thread.currentThread().getName(), "x"); return "ok"; };
            try {
                new Aggregator(pool).fetchAll(List.of(src("a", "A?", spy), src("b", "B?", spy)), 1000);
                for (String t : threads.keySet())
                    if (!t.startsWith("io-")) throw new AssertionError("nguon chay tren thread " + t);
            } finally { pool.shutdownNow(); }
        });
        check("nguon treo vo tan: timeout dung fallback, khong treo", () -> {
            ExecutorService pool = newPool();
            CountDownLatch neverReleased = new CountDownLatch(1);   // không bao giờ được countDown
            Supplier<String> hanging = () -> {
                try { neverReleased.await(30, TimeUnit.SECONDS); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                return "MUON";
            };
            try {
                long t0 = System.nanoTime();
                Map<String, String> r = new Aggregator(pool).fetchAll(
                    List.of(src("fast", "F?", () -> "ok"), src("slow", "S?", hanging)), 250);
                long ms = (System.nanoTime() - t0) / 1_000_000;
                eq("ok", r.get("fast"));
                eq("S?", r.get("slow"));
                if (ms > 5_000) throw new AssertionError("ket thuc sau " + ms + "ms trong khi timeout chi 250ms");
            } finally { pool.shutdownNow(); }
        });
        check("tat ca nguon loi: dung toan bo fallback, khong nem ra ngoai", () -> {
            ExecutorService pool = newPool();
            try {
                Map<String, String> r = new Aggregator(pool).fetchAll(List.of(
                    src("a", "A?", () -> { throw new RuntimeException("a loi"); }),
                    src("b", "B?", () -> { throw new RuntimeException("b loi"); })), 1000);
                eq("A?", r.get("a"));
                eq("B?", r.get("b"));
            } finally { pool.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Source(String name, String fallback, java.util.function.Supplier<String> call) {}

class Aggregator {
    private final java.util.concurrent.Executor executor;

    Aggregator(java.util.concurrent.Executor executor) {
        this.executor = executor;
    }

    Map<String, String> fetchAll(List<Source> sources, long timeoutMs) {
        List<CompletableFuture<String>> calls = new ArrayList<>();
        // bước 1: phát động TẤT CẢ nguồn trước (không chờ từng cái trong vòng lặp)
        for (Source s : sources) {
            calls.add(CompletableFuture.supplyAsync(s.call(), executor)
                    .orTimeout(timeoutMs, TimeUnit.MILLISECONDS)          // cham -> TimeoutException
                    .exceptionally(ex -> s.fallback())                    // lỗi hoặc chậm -> fallback
                    .thenApply(v -> v == null ? s.fallback() : v));       // null -> fallback
        }
        // buoc 2: cho nhung nguon con lai; moi cai da duoc "chuẩn hoá" nen allOf khong bi loi
        CompletableFuture.allOf(calls.toArray(new CompletableFuture[0])).join();
        // buoc 3: gop ket qua, giu nguyen thu tu danh sach nguon
        Map<String, String> out = new LinkedHashMap<>();
        for (int i = 0; i < sources.size(); i++) out.put(sources.get(i).name(), calls.get(i).join());
        return out;
    }
}`,
      hints: [
        'Vòng lặp thứ nhất CHỈ phát động: {{CompletableFuture.supplyAsync(s.call(), executor)}} rồi thêm vào list. Không gọi join/get trong vòng lặp này (nó sẽ làm chạy tuần tự).',
        'Biến lỗi thành giá trị mặc định: {{.orTimeout(timeoutMs, TimeUnit.MILLISECONDS).exceptionally(ex -> s.fallback())}}.',
        'Chờ tất cả bằng {{CompletableFuture.allOf(calls.toArray(new CompletableFuture[0])).join()}}, sau do doc tung future bang {{join()}} (da xong nen khong chan them).',
        'Dùng {{LinkedHashMap}} và duyệt theo thứ tự {{sources}} để key ra đúng thứ tự; {{HashMap}} sẽ bị đổ test 1.',
      ],
      explain: `Ba bước tách bạch là toàn bộ bài học: **phát động** → **chờ** → **gộp**. Người mới hay viết vòng lặp {{for}} rồi {{join()}} ngay bên trong, tức chờ xong nguồn A mới phát động B: thời gian là tổng chứ không phải max. Tách ra hai vòng lặp thì {{supplyAsync}} trả về gần như tức thì, cả ba nguồn chạy chồng nhau.

Mỗi nhánh được "chuẩn hoá" thành một future **không bao giờ lỗi**: {{orTimeout}} biến nguồn chậm thành {{TimeoutException}}, {{exceptionally}} biến mọi exception (kể cả timeout) thành fallback, {{thenApply}} cuối biến {{null}} thành fallback. Nhờ vậy {{allOf}} luôn hoàn thành bình thường, không cần biết nguồn nào hỏng, và kết quả luôn đủ mọi key. {{join()}} ở bước 3 không chặn vì các future đã xong — đó là lý do {{allOf}} rồi {{join}} rẻ hơn {{join}} từng cái.

Vì sao thứ tự tương đối giữa {{orTimeout}} và {{exceptionally}} quan trọng: {{orTimeout}} đứng trước để nó ném {{TimeoutException}} xuống chuỗi, {{exceptionally}} đứng sau để bắt được cả lỗi gốc lẫn lỗi timeout. Nếu đảo ngược, {{exceptionally}} chạy trước thì timeout phía sau không ai xử lý và {{allOf}} sẽ hoàn thành với lỗi.

Lỗi hay gặp:
- {{supplyAsync}} không truyền executor → chạy trên commonPool; test tên thread sẽ đỏ, và I/O nghẽn pool chung.
- Quen {{exceptionally}} → một nguồn lỗi làm {{allOf}} lỗi, mất hết kết quả các nguồn tốt.
- {{join}}/{{get}} trong vòng lặp phát động → chạy tuần tự.
- Dùng {{HashMap}} → thứ tự key lộn xộn, báo cáo/JSON đổi chỗ giữa các lần chạy.
- Tin rằng timeout dừng được lời gọi HTTP: nó chỉ hoàn thành future, lời gọi vẫn giữ thread cho tới khi xong. Test ở đây giữ nguồn treo 30 giây nhưng fetchAll phải trả về sau khoảng timeout.`,
    },
    {
      title: 'Phiên bản không chặn: trả về CompletableFuture cho toàn trang',
      prompt: `Viết {{PageBuilder}} nhận {{java.util.concurrent.Executor}} trong constructor. Method {{CompletableFuture<Page> page(List<Source> sources, long timeoutMs)}}:

- {{record Page(Map<String, String> values)}} và {{record Source(String name, String fallback, java.util.function.Supplier<String> call)}} (giống bài trên).
- Phát động mọi nguồn **song song** trên executor, mỗi nguồn có fallback khi lỗi hoặc quá {{timeoutMs}}.
- Trả về {{CompletableFuture<Page>}} **ngay lập tức**: không được gọi {{join}}/{{get}} (method không được chặn thread gọi).
- Future hoàn thành khi tất cả nguồn đã có kết luận, {{Page.values}} có đủ mọi key theo đúng thứ tự {{sources}}.
- Không nguồn nào được phép làm future kết quả lỗi: nguồn lỗi hoặc chậm thì nhận {{fallback}}.
- Danh sách rỗng: future trả về {{Page}} với map rỗng.`,
      starter: `record Source(String name, String fallback, java.util.function.Supplier<String> call) {}
record Page(Map<String, String> values) {}

class PageBuilder {
    private final java.util.concurrent.Executor executor;

    PageBuilder(java.util.concurrent.Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Page> page(List<Source> sources, long timeoutMs) {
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
    static ExecutorService newPool() {
        AtomicInteger n = new AtomicInteger();
        return Executors.newFixedThreadPool(6, r -> { Thread t = new Thread(r, "io-" + n.incrementAndGet()); t.setDaemon(true); return t; });
    }
    static Source src(String name, String fallback, Supplier<String> call) {
        return new Source(name, fallback, call);
    }
    static Page await(CompletableFuture<Page> f) {
        try { return f.get(3, TimeUnit.SECONDS); }
        catch (TimeoutException e) { throw new AssertionError("future chua xong sau 3s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
        catch (ExecutionException e) { throw new AssertionError("future loi: " + e.getCause()); }
    }
    public static void main(String[] args) {
        check("page khong chan: future chua xong khi nguon con giu", () -> {
            ExecutorService pool = newPool();
            CountDownLatch gate = new CountDownLatch(1);   // test chu dong giu nguon lai
            Supplier<String> gated = () -> {
                try { gate.await(3, TimeUnit.SECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                return "ok";
            };
            try {
                CompletableFuture<Page> f = new PageBuilder(pool).page(List.of(src("a", "A?", gated)), 2000);
                if (f.isDone()) throw new AssertionError("page() da chan de lay ket qua");
                gate.countDown();
                eq("ok", await(f).values().get("a"));
            } finally { pool.shutdownNow(); }
        });
        check("du moi key, giu thu tu danh sach nguon", () -> {
            ExecutorService pool = newPool();
            try {
                Page p = await(new PageBuilder(pool).page(List.of(
                    src("zeta", "z?", () -> "z"), src("alpha", "a?", () -> "a"), src("mid", "m?", () -> "m")), 1000));
                eq(List.of("zeta", "alpha", "mid"), new ArrayList<>(p.values().keySet()));
                eq("z", p.values().get("zeta"));
                eq("a", p.values().get("alpha"));
                eq("m", p.values().get("mid"));
            } finally { pool.shutdownNow(); }
        });
        check("nguon loi khong lam hu future ket qua", () -> {
            ExecutorService pool = newPool();
            try {
                Page p = await(new PageBuilder(pool).page(List.of(
                    src("good", "G?", () -> "ok"),
                    src("bad", "B?", () -> { throw new IllegalStateException("500"); }),
                    src("null", "N?", () -> null)), 1000));
                eq("ok", p.values().get("good"));
                eq("B?", p.values().get("bad"));
                eq("N?", p.values().get("null"));
            } finally { pool.shutdownNow(); }
        });
        check("nguon cham dung fallback sau timeout, cac nguon khac van du", () -> {
            ExecutorService pool = newPool();
            CountDownLatch neverReleased = new CountDownLatch(1);
            Supplier<String> hanging = () -> {
                try { neverReleased.await(30, TimeUnit.SECONDS); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                return "MUON";
            };
            try {
                Page p = await(new PageBuilder(pool).page(
                    List.of(src("fast", "F?", () -> "ok"), src("slow", "S?", hanging)), 250));
                eq("ok", p.values().get("fast"));
                eq("S?", p.values().get("slow"));
            } finally { pool.shutdownNow(); }
        });
        check("fan-out that: 3 nguon dung chung mot barrier", () -> {
            ExecutorService pool = newPool();
            CyclicBarrier barrier = new CyclicBarrier(3);
            Supplier<String> gated = () -> {
                try { barrier.await(3, TimeUnit.SECONDS); } catch (Exception e) { throw new IllegalStateException(e); }
                return "ok";
            };
            try {
                Page p = await(new PageBuilder(pool).page(
                    List.of(src("a", "A?", gated), src("b", "B?", gated), src("c", "C?", gated)), 4000));
                eq("ok", p.values().get("a"));
                eq("ok", p.values().get("b"));
                eq("ok", p.values().get("c"));
            } finally { pool.shutdownNow(); }
        });
        check("danh sach rong: Page voi map rong", () -> {
            ExecutorService pool = newPool();
            try { eq(true, await(new PageBuilder(pool).page(List.of(), 1000)).values().isEmpty()); }
            finally { pool.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Source(String name, String fallback, java.util.function.Supplier<String> call) {}
record Page(Map<String, String> values) {}

class PageBuilder {
    private final java.util.concurrent.Executor executor;

    PageBuilder(java.util.concurrent.Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Page> page(List<Source> sources, long timeoutMs) {
        List<CompletableFuture<String>> calls = new ArrayList<>();
        for (Source s : sources) {
            calls.add(CompletableFuture.supplyAsync(s.call(), executor)
                    .completeOnTimeout(s.fallback(), timeoutMs, TimeUnit.MILLISECONDS)  // chậm -> fallback, không lỗi
                    .handle((v, ex) -> ex != null || v == null ? s.fallback() : v));     // lỗi hoặc null -> fallback
        }
        // không join ở đây: thenApply chạy khi tất cả đã xong, page() trả về liên tục
        return CompletableFuture.allOf(calls.toArray(new CompletableFuture[0]))
                .thenApply(v -> {
                    Map<String, String> values = new LinkedHashMap<>();
                    for (int i = 0; i < sources.size(); i++) values.put(sources.get(i).name(), calls.get(i).join());
                    return new Page(values);
                });
    }
}`,
      hints: [
        'Dùng {{completeOnTimeout(fallback, timeoutMs, TimeUnit.MILLISECONDS)}} để nguồn chậm thành giá trị mặc định mà không ném lỗi.',
        'Them {{.handle((v, ex) -> ex != null || v == null ? s.fallback() : v)}} de nguon loi/null cung ra fallback.',
        'Trả về {{CompletableFuture.allOf(...).thenApply(...)}}: bên trong thenApply được phép join vì lúc đó mỗi future đã xong.',
        'Vòng lặp duyet sources KHÔNG được gọi join/get — chỉ lắp chuỗi callback rồi trả về.',
      ],
      explain: `Đây là hình dáng thật của một aggregator trong web reactive/async: method trả về future ngay, không giữ thread của Tomcat/Netty ngồi chờ. Toàn bộ việc chờ nằm trong {{thenApply}} được ghép sau {{allOf}}, và callback đó chạy trên thread vừa hoàn thành bước cuối cùng (hoặc {{ForkJoinPool.commonPool()}} nếu không chỉ định executor cho {{thenApplyAsync}}) — đó là lý do bước gộp phải rất nhẹ.

Khác biệt so với bài 1: ở đây dùng {{completeOnTimeout}} thay cho {{orTimeout}}. {{orTimeout}} ném {{TimeoutException}} xuống chuỗi, bạn phải có {{exceptionally}} phía sau; {{completeOnTimeout}} thì hoàn thành future bằng fallback nên lỗi không bao giờ xuất hiện — gọn hơn khi chiến lược với nguồn chậm chỉ là "dùng giá trị mặc định". {{handle}} nhận cả {{(value, exception)}} nên nó xử lý được cả hai trường hợp trong một lambda, còn {{exceptionally}} chỉ chạy khi có lỗi.

Vì {{allOf}} trả {{CompletableFuture<Void>}}, giá trị phải lấy từ chính danh sách {{calls}} đã giữ. Không giữ danh sách này thì không còn cách nào đọc kết quả từng nguồn.

Lỗi hay gặp:
- Gọi {{join()}}/{{get()}} trong {{page()}} để "cho đơn giản": mất hoàn toàn lợi ích fan-out và giữ thread web.
- Một nguồn lỗi mà không {{handle}}/{{exceptionally}} → future kết quả lỗi, mất cả trang.
- Trồng {{thenApply}} trên từng future rồi {{allOf}} các future gốc: {{allOf}} chỉ chờ future gốc, không chờ phần việc bạn trồng thêm.
- Dùng {{anyOf}} để "lấy cái nhanh nhất": nguồn lỗi nhanh nhất cũng thắng.`,
    },
  ],
  check: [
    {
      q: 'Ba lời gọi {{CompletableFuture.supplyAsync}} độc lập, mỗi cái mất 200 ms, rồi {{allOf}} và {{join()}}. Tổng thời gian xấp xỉ bao nhiêu?',
      options: ['600 ms', '200 ms', '400 ms', 'Phụ thuộc vào số nhân CPU'],
      answer: 1,
      explain: 'Fan-out: cả ba việc phát động gần như cùng lúc nên thời gian là max của ba việc, tức khoảng 200 ms (cộng overhead nhỏ). Muốn thành 600 ms thì code phải join() từng cái ngay trong vòng lặp, hoặc executor chỉ có 1 luồng.',
    },
    {
      q: '{{CompletableFuture.allOf(f1, f2, f3)}} trả về gì?',
      options: ['{{CF<List<Object>>}} chứa ba kết quả', '{{CF<Void>}}: chỉ báo tất cả đã xong', 'Kết quả của future xong sớm nhất', 'Một {{Map}} tên → giá trị'],
      answer: 1,
      explain: '{{allOf}} trả {{CompletableFuture<Void>}}. Muốn lấy giá trị thì phải giữ danh sách future ban đầu rồi join sau khi allOf hoàn thành (join khi đó không chặn). "Xong sớm nhất" là hành vi của anyOf.',
    },
    {
      q: '{{f.orTimeout(200, MILLISECONDS)}} khi lời gọi HTTP bên trong mất 5 giây. Điều gì xảy ra?',
      options: [
        'Future hoàn thành với TimeoutException, request HTTP vẫn chạy tiếp tới khi xong',
        'Thread gọi HTTP bị interrupt và request bị hủy',
        'Không có gì xảy ra cho tới khi ai đó gọi get()',
        'Executor tự tạo thread mới thay thế',
      ],
      answer: 0,
      explain: 'CompletableFuture không biết thread nào đang làm việc nên không interrupt được; orTimeout chỉ hoàn thành future bằng TimeoutException sau đúng 200 ms, còn request dưới kia vẫn giữ kết nối và thread. Vì vậy phải có read timeout ở HTTP client. Timeout được lập lịch ngay khi gọi orTimeout, không chờ get().',
    },
    {
      q: 'Vì sao nên truyền một {{Executor}} riêng cho {{supplyAsync}} khi gọi I/O?',
      options: [
        'Executor riêng chạy nhanh hơn commonPool',
        'commonPool ít luồng và dùng chung cả JVM, block I/O sẽ làm nghẽn mọi việc khác',
        'Không truyền executor thì code không biên dịch',
        'Để tránh leak CompletableFuture',
      ],
      answer: 1,
      explain: 'commonPool có khoảng (số CPU − 1) luồng chia cho cả parallel stream lẫn CompletableFuture trong process; mỗi request I/O block chiếm một suất nên rất nhanh hết chỗ. Truyền executor riêng còn cho phép đặt giới hạn (kích thước pool, tên thread để đọc stack dump, hàng đợi và chính sách từ chối).',
    },
  ],
  related: ['concurrency-005', 'concurrency-013', 'concurrency-037'],
  tags: ['CompletableFuture', 'fan-out', 'timeout', 'fallback', 'virtual threads'],
},
{
  id: 'lesson-modern-008',
  track: 'modern',
  order: 8,
  title: 'Result type bằng sealed interface thay cho ném exception',
  level: 'senior',
  minutes: 25,
  goals: [
    'Mô hình hoá thành công/thất bại bằng sealed interface thay vì ném exception',
    'Viết map/flatMap/getOrElse cho Result',
    'Biết khi nào dùng exception, khi nào dùng Result',
  ],
  body: `**Tóm tắt:** Thay vì ném exception để biểu đạt lỗi nghiệp vụ có thể dự đoán (sai PIN, số dư không đủ), dùng sealed interface Result<T,E> với Ok(T) và Err(E). Caller buộc phải xử lý cả hai nhánh qua pattern matching; code rõ ràng hơn và tránh chi phí stack trace.

### Vì sao không ném exception
Exception sinh ra cho lỗi bất thường (I/O, bug). Dùng exception cho luồng nghiệp vụ thường (sai mật khẩu) làm control flow khó đọc, tốn chi phí tạo stack trace và caller dễ quên catch.

### Sealed Result
~~~java
sealed interface Result<T, E> permits Ok, Err {}
record Ok<T, E>(T value) implements Result<T, E> {}
record Err<T, E>(E error) implements Result<T, E> {}
~~~
Mỗi hàm trả về Result thay vì throw. Caller dùng pattern matching:
~~~java
switch (r) {
  case Ok(var v) -> handle(v);
  case Err(var e) -> handleErr(e);
}
~~~

### map/flatMap
~~~java
default <U> Result<U, E> map(java.util.function.Function<T, U> f) {
  return switch (this) {
    case Ok(var v) -> new Ok<>(f.apply(v));
    case Err(var e) -> new Err<>(e);
  };
}
~~~
flatMap cho phép nối nhiều bước có thể fail mà không lồng if.

### Khi nào dùng cái nào
- Exception: lỗi hệ thống, bug, điều kiện không thể xảy ra trong luồng bình thường.
- Result: lỗi nghiệp vụ caller phải xử lý (validation, not found, conflict).

Sơ đồ quyết định dùng exception hay Result:

~~~flow
title: Chon exception hay Result
loi[Loi xay ra] -> kieu{Nguyen ngoat hay nghiep vu?}
kieu -> ex[Exception: I/O, bug]: nguyen ngoat
kieu -> result[Result<T, E>: loi nghiep vu]: nghiep vu
~~~

### Ví dụ đời thực: chuyển tiền
Một service chuyển tiền trả Result<Receipt, TransferError>. Caller xử lý Err (số dư không đủ, tài khoản bị khoá) ngay tại chỗ, không catch exception. Log/monitor vẫn dùng exception cho lỗi DB.

### So sánh với Optional
Optional biểu đạt "có/không có", Result biểu đạt "thành công/thất bại có lý do". Optional không mang lý do lỗi, Result mang E.

### Chi phí và hiệu năng
Ném exception tạo stack trace tốn kém; Result chỉ tạo object. Với luồng nghiệp vụ thường xuyên fail (sai PIN), Result hiệu quả hơn nhiều.

### Pitfall
- Lạm dụng Result cho mọi thứ làm code dài dòng.
- Quên xử lý Err (compiler sealed giúp nhưng vẫn có thể default nuốt).
- Mất thông tin stack trace khi cần debug: log tại chỗ.

### map/getOrElse chi tiết
map chỉ áp dụng hàm khi Ok; Err đi qua nguyên vẹn. getOrElse trả fallback khi Err. Có thể thêm flatMap để nối nhiều bước có thể fail mà không lồng if. Ví dụ validate email rồi lưu DB: mỗi bước trả Result, flatMap nối chúng.

### Interview tip mở rộng
Khi phỏng vấn, nêu rõ trade-off: exception cho bất thường, Result cho nghiệp vụ; sealed giúp compiler kiểm tra exhaustive.

> Senior tip: Result làm API rõ ràng; exception cho bất thường. Kết hợp sealed + pattern matching giúp compiler kiểm tra đủ nhánh.

### Liên hệ phỏng vấn
Interviewer hỏi: exception vs Result, sealed interface, pattern matching, map/flatMap. Bài tập dưới đây bắt bạn implement Result với map/getOrElse.`,
  exercises: [
    {
      title: 'Result sealed với map và getOrElse',
      prompt: `Implement sealed interface {{Result<T,E>}} với record {{Ok}}/{{Err}}, method {{map}}, {{getOrElse}}.`,
      starter: `sealed interface Result<T, E> permits Ok, Err {
    default <U> Result<U, E> map(java.util.function.Function<T, U> f) { throw new UnsupportedOperationException("TODO"); }
    default T getOrElse(T fallback) { throw new UnsupportedOperationException("TODO"); }
}
record Ok<T, E>(T value) implements Result<T, E> {}
record Err<T, E>(E error) implements Result<T, E> {}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object expected, Object actual) { if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual); }
    public static void main(String[] args) {
        Result<Integer,String> ok = new Ok<>(5);
        Result<Integer,String> err = new Err<>("bad");
        check("ok map", () -> eq(10, ((Ok<Integer,String>) ok.map(x -> x*2)).value()));
        check("err map stays err", () -> eq("bad", ((Err<Integer,String>) err.map(x -> x*2)).error()));
        check("getOrElse ok", () -> eq(5, ok.getOrElse(99)));
        check("getOrElse err", () -> eq(99, err.getOrElse(99)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface Result<T, E> permits Ok, Err {
    default <U> Result<U, E> map(java.util.function.Function<T, U> f) {
        if (this instanceof Ok<T, E> o) return new Ok<>(f.apply(o.value()));
        return new Err<>(((Err<T, E>) this).error());
    }
    default T getOrElse(T fallback) {
        if (this instanceof Ok<T, E> o) return o.value();
        return fallback;
    }
}
record Ok<T, E>(T value) implements Result<T, E> {}
record Err<T, E>(E error) implements Result<T, E> {}`,
      hints: ['Dùng instanceof pattern để rẽ nhánh.'],
      explain: 'Result mô hình hoá hai nhánh; map chỉ áp dụng khi Ok; getOrElse trả fallback khi Err.',
    },
  ],
  check: [
    { q: 'Result thường dùng cho loại lỗi nào?', options: ['Lỗi hệ thống', 'Lỗi nghiệp vụ có thể dự đoán', 'Bug', 'I/O'], answer: 1, explain: 'Result cho lỗi nghiệp vụ caller phải xử lý; exception cho bất thường.' },
    { q: 'flatMap giúp gì?', options: ['Nối nhiều bước có thể fail không lồng if', 'Tăng tốc', 'Tự retry', 'Cache'], answer: 0, explain: 'flatMap nối bước có thể fail.' },
  ],
  related: ['modern-003'],
  tags: ['Result', 'sealed', 'pattern matching'],
},
{
  id: 'lesson-modern-009',
  track: 'modern',
  order: 9,
  title: 'Stream vs vòng for: khi stream chậm hơn và cách đo',
  level: 'senior',
  minutes: 20,
  goals: [
    'Biết overhead của stream (Spliterator, lambda, boxing)',
    'Biết trường hợp vòng for nhanh hơn',
    'Biết cách đo bằng JMH',
  ],
  body: `**Tóm tắt:** Stream mang overhead (Spliterator, lambda invocation, boxing primitive). Với dữ liệu nhỏ hoặc thao tác đơn giản, vòng for thường nhanh hơn. Chỉ dùng stream khi rõ ràng; đo bằng JMH.

### Quyết định Stream hay Vòng for

~~~flow
title: Chon Stream hay Vong for
task[Bai toan xu ly du lieu] -> size{Kich thuoc du lieu}
size -> small[< 10k phan tu] -> simple{Logic don gian?}
simple -> for1[Vong for: nhanh nhat, khong overhead] : co
simple -> stream1[Stream: doc de, overhead nho] : khong
size -> large[> 10k phan tu] -> type{Kieu du lieu}
type -> prim[Primitive array/IntStream]
prim -> for2[Vong for: nhanh, JIT vectorize] : tinh toan don gian
prim -> stream2[Stream: OK] : logic phuc tap / bao cao
type -> obj[List/Object] -> hot{Hot path goi thuong xuyen?}
hot -> for3[Vong for: khong boxing, khong obj TG] : co
hot -> stream3[Stream: doc de, 1 luot duyet] : khong
~~~

### Overhead
- Tạo Spliterator, pipeline object.
- Lambda invocation (invokedynamic).
- Boxing primitive (IntStream vs Stream<Integer>).

### Khi for nhanh hơn
- Vòng lặp nhỏ, đơn giản.
- Cần break/continue phức tạp.
- Cần mutable accumulator.

### Khi stream tốt
- Pipeline nhiều bước, dễ đọc.
- Parallel khi dữ liệu lớn.
- Collectors tổng hợp.

### Đo
Dùng JMH, warm-up, nhiều iteration. Không dùng System.currentTimeMillis.

### Ví dụ đời thực: đếm trong hot path
Trong service xử lý hàng triệu bản ghi/giây, vòng for với mảng primitive và biến cục bộ thường nhanh hơn stream vì không tạo pipeline. Stream phù hợp cho code nghiệp vụ đọc dễ.

### Boxing và primitive
Dùng IntStream/LongStream/DoubleStream để tránh boxing. Stream<Integer> box mỗi int thành object, tốn bộ nhớ và GC.

### Parallel stream overhead
Chia Spliterator, gộp kết quả; chỉ đáng khi dữ liệu lớn và CPU-bound.

### Ví dụ đời thực: báo cáo tổng hợp
Với 10 triệu dòng log, stream parallel có thể nhanh hơn for nếu tác vụ CPU-bound và nguồn ArrayList. Nhưng với I/O (đọc file), for + buffer thường nhanh và đơn giản hơn.

### JMH snippet
~~~java
@Benchmark
public long streamSum() { return list.stream().mapToLong(x->x).sum(); }
@Benchmark
public long forSum() { long s=0; for(int x:list) s+=x; return s; }
~~~
Chạy warm-up 5 iteration, đo 5 iteration.

### Kết luận
Stream mang lại readability; for mang lại performance trong hot path. Chọn theo ngữ cảnh và đo.

### Pitfall thường gặp
- Dùng stream trong vòng lặp lớn mà không đo.
- Boxing không cần thiết.
- Side-effect trong lambda.

### Checklist phỏng vấn
- Stream overhead là gì?
- Khi nào for nhanh hơn?
- JMH đo như thế nào?
- Primitive stream là gì?

### Ví dụ benchmark chi tiết
Dùng @State(Scope.Thread), @BenchmarkMode(Mode.AverageTime), @OutputTimeUnit(TimeUnit.NANOSECONDS). Warmup 3 iterations, measurement 5 iterations, forks 2. Tránh dead code bằng cách consume kết quả (Blackhole).

### Kết luận cuối
Chọn stream khi code rõ ràng; chọn for khi hot path và đo bằng JMH.

Stream không thay thế for hoàn toàn; mỗi công cụ có chỗ đứng.

> Senior tip: mặc định code dễ đọc; đo trước khi tối ưu.

### Liên hệ phỏng vấn
Interviewer hỏi: stream overhead, boxing, khi nào for nhanh hơn, JMH. Bài tập dưới đây bắt bạn viết hàm tìm phần tử trùng đầu tiên bằng for (early exit).`,
  exercises: [
    {
      title: 'Tìm phần tử trùng đầu tiên bằng for',
      prompt: `Viết {{FirstDuplicate.firstDuplicate(list)}} trả về phần tử đầu tiên xuất hiện lần thứ hai, hoặc null nếu không có. Dùng vòng for + HashSet, early exit.`,
      starter: `class FirstDuplicate {
    static Integer firstDuplicate(java.util.List<Integer> list) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object expected, Object actual) { if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual); }
    public static void main(String[] args) {
        check("has dup", () -> eq(2, FirstDuplicate.firstDuplicate(java.util.List.of(1,2,3,2,4))));
        check("no dup", () -> eq(null, FirstDuplicate.firstDuplicate(java.util.List.of(1,2,3))));
        check("empty", () -> eq(null, FirstDuplicate.firstDuplicate(java.util.List.of())));
        check("first dup earliest", () -> eq(1, FirstDuplicate.firstDuplicate(java.util.List.of(1,2,1,2))));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class FirstDuplicate {
    static Integer firstDuplicate(java.util.List<Integer> list) {
        java.util.Set<Integer> seen = new java.util.HashSet<>();
        for (Integer x : list) {
            if (!seen.add(x)) return x;
        }
        return null;
    }
}`,
      hints: ['HashSet.add trả false nếu đã có.'],
      explain: 'Early exit: trả ngay khi gặp phần tử trùng; không cần duyệt hết.',
    },
  ],
  check: [
    { q: 'Khi nào vòng for thường nhanh hơn stream?', options: ['Dữ liệu nhỏ, thao tác đơn giản', 'Dữ liệu rất lớn parallel', 'Nhiều bước pipeline', 'Cần Collectors'], answer: 0, explain: 'Overhead stream lớn so với for nhỏ.' },
    { q: 'Primitive boxing trong stream xảy ra khi?', options: ['Dùng Stream<Integer>', 'Dùng IntStream', 'Dùng filter', 'Dùng collect'], answer: 0, explain: 'Stream<Integer> box int thành Integer.' },
  ],
  related: ['modern-001'],
  tags: ['Stream', 'performance', 'JMH'],
},
{
  id: 'lesson-modern-010',
  track: 'modern',
  order: 10,
  title: 'Switch pattern matching (Java 21) cho sealed Result: exhaustiveness, record pattern, guard',
  level: 'lead',
  minutes: 35,
  goals: [
    'Dùng switch expression pattern matching trên sealed Result với exhaustiveness',
    'Record pattern bóc component, guard (when) lọc thêm, xử lý null an toàn',
    'Mô hình hoá lỗi nghiệp vụ đa dạng (validation, conflict, not found) bằng sealed hierarchy',
  ],
  body: `**Tóm tắt:** Java 21 (JEP 441/440/444) đưa pattern matching lên cấp: switch expression **bắt buộc exhaustive** trên sealed hierarchy; record pattern bóc component ngay trong case; guard {{when}} thêm điều kiện; null là một case hợp lệ. Kết hợp sealed Result + switch pattern giúp compiler bắt buộc bạn xử lý mọi trường hợp thành công/thất bại — không còn lỗi quên catch hay default nuốt lỗi mới.

### Vì sao cần exhaustiveness
Trong lesson 008 ta dùng instanceof pattern để rẽ nhánh Result. Nó chạy đúng nhưng **compiler không kiểm tra đủ**: nếu thêm subtype mới (ví dụ {{Retry}} cho lỗi tạm thời), code cũ vẫn compile và Err mới sẽ rơi vào nhánh default hoặc bị bỏ lướt. Switch pattern trên sealed interface **báo lỗi biên dịch** tại chỗ thiếu nhánh.

### Sealed Result mở rộng cho thực tế
Một lỗi nghiệp vụ không chỉ "thành công/thất bại" nhị phân. Thường gặp:
- {{ValidationError}}: dữ liệu đầu vào sai (thiếu trường, định dạng sai)
- {{NotFoundError}}: tài nguyên không tồn tại
- {{ConflictError}}: vi phạm ràng buộc (trùng khóa, phiên bản lạc hậu)
- {{TransientError}}: lỗi tạm thời (mạng, DB quá tải), caller có thể retry

~~~java
sealed interface Result<T, E> permits Ok, Err {}
record Ok<T, E>(T value) implements Result<T, E> {}
sealed interface Err<T, E> extends Result<T, E> permits Validation, NotFound, Conflict, Transient {}
record Validation<T, E>(E errors) implements Err<T, E> {}
record NotFound<T, E>(String resource, String id) implements Err<T, E> {}
record Conflict<T, E>(String message, long version) implements Err<T, E> {}
record Transient<T, E>(String cause, boolean retryable) implements Err<T, E> {}
~~~

Mỗi kiểu lỗi mang **thông tin có cấu trúc** (không chỉ chuỗi) để caller xử lý, log, hiển thị UI, hoặc quyết định retry.

### Switch expression exhaustive
~~~java
static <T, E> String render(Result<T, E> r) {
    return switch (r) {
        case Ok(var v)           -> "OK: " + v;
        case Validation(var es)  -> "VALIDATION: " + es;
        case NotFound(var res, var id) -> "NOT_FOUND: " + res + " " + id;
        case Conflict(var msg, var ver) -> "CONFLICT v" + ver + ": " + msg;
        case Transient(var c, var rt)  -> "TRANSIENT: " + c + (rt ? " (retry)" : "");
    };
}
~~~

Sơ đồ switch pattern xử lý đủ mọi nhánh của Result:

~~~flow
title: Switch pattern tren Result: xu ly du tat ca nhanh
result[Result<T, E>] -> ok{Ok?}
ok -> okcase[Ok: tra gia tri]: co
ok -> err{Loai that bai?}: khong
err -> val[Validation: loi dau vao]
err -> nf[NotFound: khong tim thay]
err -> cf[Conflict: xung dot]
err -> tr[Transient: loi tam thoi]
~~~

Điểm quan trọng:
- Không cần {{default}}: compiler biết {{Result}} chỉ có 5 subtype, nếu thiếu một cái là **lỗi biên dịch**.
- {{var v}} là **pattern variable** (Java 14+): khai báo biến ngay trong case, kiểu tự suy ra.
- {{case NotFound(var res, var id)}} là **record pattern** (Java 21, JEP 440): tự bóc component của record, không cần gọi getter.

### Guard (when): lọc thêm trong case
Khi một subtype cần xử lý khác nhau theo điều kiện, dùng {{when}}:
~~~java
case Transient(var cause, true)  -> "RETRY: " + cause;   // retryable = true
case Transient(var cause, false) -> "ABORT: " + cause;   // retryable = false
~~~
Guard chỉ là boolean expression, có thể dùng component vừa bóc. Hai nhánh cùng subtype nhưng guard khác nhau được tính là **đủ exhaustive** vì cùng phủ hết giá trị của {{Transient}}.

### Xử lý null an toàn
Switch pattern trên giá trị null **ném NullPointerException** trừ khi có {{case null}}:
~~~java
case null -> "NULL_RESULT";   // explicit
~~~
Khác với if-else: {{if (r == null) ...}} thì null bị ẩn trong logic. Với sealed Result, **không nên trả null** — hãy dùng subtype {{Transient}} hoặc {{Validation}} để biểu đạt "không có kết quả".

### flatMap trên sealed Result (nối pipeline có thể fail)
Lesson 008 chỉ có map/getOrElse. Với nhiều bước validate -> check DB -> save, dùng {{flatMap}} nối liền mạch:
~~~java
default <U> Result<U, E> flatMap(java.util.function.Function<T, Result<U, E>> f) {
    return switch (this) {
        case Ok(var v) -> f.apply(v);
        case Err(var e) -> (Result<U, E>) this;   // ép kiểu an toàn vì Err không mang T
    };
}
~~~
Kết quả: code nghiệp vụ đọc như "happy path", lỗi tự truyền ngang qua các bước:
~~~java
Result<Receipt, AppError> r = validate(input)
    .flatMap(v -> checkBalance(v))
    .flatMap(v -> transfer(v));
~~~

### Ví dụ đời thực: API chuyển tiền nội bộ
Service trả {{Result<Receipt, TransferError>}} (TransferError là sealed như trên). Controller dùng switch:
~~~java
return switch (service.transfer(cmd)) {
    case Ok(var rcpt)          -> ResponseEntity.ok(rcpt);
    case Validation(var es)    -> ResponseEntity.badRequest().body(es);
    case NotFound(var r, var id) -> ResponseEntity.status(404).body("Not found: " + r + " " + id);
    case Conflict(var m, var v)   -> ResponseEntity.status(409).body("Conflict v" + v + ": " + m);
    case Transient(var c, true)   -> ResponseEntity.status(503).header("Retry-After", "5").body("Retry: " + c);
    case Transient(var c, false)  -> ResponseEntity.status(500).body("Abort: " + c);
};
~~~
Khi business thêm loại lỗi {{FraudError}}, compiler sẽ báo **mọi** switch trên {{Result}} cần cập nhật. Đó là giá trị thực của exhaustiveness: refactor an toàn.

### So sánh với exception
| Tiêu chí | Exception | Sealed Result + switch |
|---|---|---|
| Control flow | Nhảy (throw/catch) | Bình thường (return/switch) |
| Stack trace | Tốn kém, luôn tạo | Chỉ khi log (lazy) |
| Kiểm tra compiler | Không (unchecked) | **Exhaustive** (sealed) |
| Thông tin lỗi | Message + cause | **Cấu trúc** (record component) |
| Retry logic | Catch rồi kiểm tra loại | Guard {{when}} trong case |

### Pitfall
- Thêm {{default}} "cho an toàn": **mất exhaustiveness** — subtype mới sẽ rơi vào default im lặng.
- Dùng {{instanceof}} thay switch: compiler không kiểm tra đủ.
- Lạm dụng Result cho mọi thứ (ví dụ I/O, bug) làm code rườm rà. Exception vẫn đúng chỗ cho bất thường.
- Quên {{case null}}: NPE tại runtime. Tốt nhất: **không bao giờ trả null** từ hàm Result.

> Senior tip: sealed Result + switch pattern = **contract tĩnh** giữa caller và callee. Thêm error type mới = compiler chỉ ra hết chỗ cần sửa. Exception chỉ là contract động (dễ quên).

### Liên hệ phỏng vấn
Interviewer hỏi: switch pattern khác instanceof ở chỗ nào, exhaustiveness là gì và tại sao quan trọng, record pattern bóc component ra sao, guard (when) dùng khi nào, null xử lý thế nào, Result vs exception trade-off. Bài tập dưới đây bắt bạn viết sealed Result đa lỗi và dùng switch pattern exhaustive.`,
  exercises: [
    {
      title: 'Sealed Result đa lỗi + switch pattern exhaustive',
      prompt: `Mô hình hoá kết quả tạo đơn hàng: sealed interface {{OrderResult}} cho phép các subtype {{Ok}} (chứa {{OrderId}}), {{Validation}} (chứa {{List<String>}} lỗi), {{NotFound}} ({{resource}}, {{id}}), {{Conflict}} ({{message}}, {{version}}), {{Transient}} ({{cause}}, {{retryable}}). Tất cả dùng record.

Viết method tĩnh {{OrderService.render(OrderResult r)}} trả về String mô tả theo quy tắc:
- Ok: {{"ORDER_OK: " + id}}
- Validation: {{"VALIDATION: " + String.join("; ", errors)}}
- NotFound: {{"NOT_FOUND: " + resource + " " + id}}
- Conflict: {{"CONFLICT v" + version + ": " + message}}
- Transient retryable: {{"RETRY: " + cause}}
- Transient không retry: {{"ABORT: " + cause}}

**BẮT BUỘC dùng switch expression** (không if/instanceof). Không được có {{default}}. Tham số có thể null -> trả {{"NULL_INPUT"}}.

Compile target: **Java 17** (record, sealed, instanceof pattern OK; switch pattern chỉ dùng trong body minh hoá, bài tập dùng instanceof pattern).`,
      starter: `sealed interface OrderResult permits Ok, Validation, NotFound, Conflict, Transient {}
record Ok(String orderId) implements OrderResult {}
record Validation(java.util.List<String> errors) implements OrderResult {}
record NotFound(String resource, String id) implements OrderResult {}
record Conflict(String message, long version) implements OrderResult {}
record Transient(String cause, boolean retryable) implements OrderResult {}

class OrderService {
    static String render(OrderResult r) {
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
        check("ok", () -> eq("ORDER_OK: ORD-123", OrderService.render(new Ok("ORD-123"))));
        check("validation multiple", () -> eq("VALIDATION: tên trống; email sai", OrderService.render(new Validation(java.util.List.of("tên trống", "email sai")))));
        check("validation empty list", () -> eq("VALIDATION: ", OrderService.render(new Validation(java.util.List.of()))));
        check("notfound", () -> eq("NOT_FOUND: product SKU-999", OrderService.render(new NotFound("product", "SKU-999"))));
        check("conflict", () -> eq("CONFLICT v5: version lạc hậu", OrderService.render(new Conflict("version lạc hậu", 5))));
        check("transient retryable", () -> eq("RETRY: DB quá tải", OrderService.render(new Transient("DB quá tải", true))));
        check("transient not retry", () -> eq("ABORT: mạng gián đoạn", OrderService.render(new Transient("mạng gián đoạn", false))));
        check("null input", () -> eq("NULL_INPUT", OrderService.render(null)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface OrderResult permits Ok, Validation, NotFound, Conflict, Transient {}
record Ok(String orderId) implements OrderResult {}
record Validation(java.util.List<String> errors) implements OrderResult {}
record NotFound(String resource, String id) implements OrderResult {}
record Conflict(String message, long version) implements OrderResult {}
record Transient(String cause, boolean retryable) implements OrderResult {}

class OrderService {
    static String render(OrderResult r) {
        if (r == null) return "NULL_INPUT";
        if (r instanceof Ok o) return "ORDER_OK: " + o.orderId();
        if (r instanceof Validation v) return "VALIDATION: " + String.join("; ", v.errors());
        if (r instanceof NotFound n) return "NOT_FOUND: " + n.resource() + " " + n.id();
        if (r instanceof Conflict c) return "CONFLICT v" + c.version() + ": " + c.message();
        if (r instanceof Transient t) return t.retryable() ? "RETRY: " + t.cause() : "ABORT: " + t.cause();
        throw new IllegalArgumentException("unknown: " + r);
    }
}`,
      hints: [
        'Dùng instanceof pattern: {{if (r instanceof Ok o)}} để lấy component.',
        'Xử lý null trước switch/instanceof.',
        'Transient cần rẽ nhánh theo retryable: dùng if/else bên trong nhánh Transient (instanceof pattern không có guard).',
      ],
      explain: `Sealed hierarchy cho phép compiler biết toàn bộ subtype. Dùng instanceof pattern (Java 16+) rẽ nhánh an toàn, mỗi nhánh lấy component của record. Null xử lý riêng ở đầu. Transient phân chia thêm bằng {{retryable()}}.
      
Lưu ý: bài tập compile Java 17 nên dùng instanceof pattern. Switch pattern exhaustive (Java 21) sẽ có dạng:
~~~java
return switch (r) {
    case null -> "NULL_INPUT";
    case Ok(var id) -> "ORDER_OK: " + id;
    case Validation(var es) -> "VALIDATION: " + String.join("; ", es);
    case NotFound(var res, var id) -> "NOT_FOUND: " + res + " " + id;
    case Conflict(var msg, var ver) -> "CONFLICT v" + ver + ": " + msg;
    case Transient(var c, true) -> "RETRY: " + c;
    case Transient(var c, false) -> "ABORT: " + c;
};
~~~
Với switch pattern, guard {{when}} ({{case Transient(var c, true)}}) thay cho if/else bên trong, và **không cần default** — compiler báo lỗi nếu thiếu nhánh.
      
Lỗi hay gặp: quên xử lý null; quên rẽ nhánh Transient theo retryable; dùng {{default}} mất exhaustiveness; dùng {{equals}} so sánh List thay vì xử lý component.`,
    },
  ],
  check: [
    {
      q: 'Switch pattern matching (Java 21) trên sealed hierarchy đảm bảo gì mà instanceof pattern không có?',
      options: ['Chạy nhanh hơn', 'Compiler kiểm tra exhaustive (đủ mọi subtype)', 'Tự động bóc component', 'Không cần xử lý null'],
      answer: 1,
      explain: 'Khi hierarchy sealed, compiler biết tất cả subtype và báo lỗi biên dịch nếu switch thiếu nhánh (exhaustive). instanceOf pattern không bị compiler kiểm tra thiếu hay thừa; record pattern bóc component có cả switch lẫn instanceof; null vẫn ném NPE nếu không có case null.',
    },
    {
      q: 'Guard (when) trong switch pattern dùng để làm gì?',
      options: ['Bóc component của record', 'Thêm điều kiện boolean lọc thêm trong case', 'Xử lý null', 'Ép kiểu'],
      answer: 1,
      explain: 'Guard {{when}} là biểu thức boolean sau pattern: {{case Transient(var c, true)}} hoặc {{case Transient(var c) when c.retryable()}}. Nó lọc thêm giá trị trong cùng một subtype.',
    },
    {
      q: 'Tại sao không nên viết {{default}} trong switch expression trên sealed Result?',
      options: ['Làm chậm biên dịch', 'Mất exhaustiveness: subtype mới sẽ rơi vào default im lặng', 'Không compile được', 'Không đọc được record component'],
      answer: 1,
      explain: 'default nuốt mọi giá trị chưa match, khiến compiler không thể cảnh báo khi thêm subtype mới. Mục đích của sealed + switch chính là bắt buộc cập nhật mọi chỗ khi mở rộng hierarchy.',
    },
  ],
  related: ['modern-003', 'modern-008'],
  tags: ['sealed', 'pattern matching', 'switch', 'exhaustiveness', 'record pattern', 'guard', 'Result'],
},
{
  id: 'lesson-modern-011',
  track: 'modern',
  order: 11,
  title: 'Collectors chuyên sâu: collectingAndThen, mapping/filtering, reducing variants, teeing + groupingBy, stream vs for trong hot path thực tế',
  level: 'senior',
  minutes: 40,
  goals: [
    'Dùng collectingAndThen biến đổi kết quả sau collect, mapping/filtering downstream, reducing 1/2/3 tham số',
    'Kết hợp teeing + groupingBy/partitioningBy cho báo cáo đa chiều một lượt duyệt',
    'Phân tích overhead stream (lambda, boxing, Spliterator, escape analysis) và quyết định stream vs for bằng dữ liệu JMH thực tế',
  ],
  body: `**Tóm tắt:** Lesson 006 đã giới thiệu groupingBy/partitioningBy/toMap/teeing cơ bản. Bài này đi sâu: {{collectingAndThen}} biến đổi kết quả cuối; {{mapping}}/{{filtering}} thay đổi phần tử trước khi gom downstream; {{reducing}} ba biến thể; lồng {{teeing}} vào {{groupingBy}} để tính nhiều chỉ số cho từng nhóm trong **một lượt duyệt**. Phần hai so sánh stream vs for với số liệu JMH thực tế: overhead lambda/boxing/Spliterator, escape analysis, primitive stream, khi nào for nhanh hơn và bao nhiêu.

### collectingAndThen: biến đổi sau cùng
{{collectingAndThen(downstream, finisher)}} cho phép áp dụng một hàm sau khi downstream đã xong. Dùng khi collector trả về loại bạn không muốn (Optional, List unmodifiable) hoặc muốn đóng gói vào record.
~~~java
// groupingBy + maxBy trả Optional<Order>, ta muốn Order hoặc null
Map<String, Order> maxOrder = orders.stream().collect(Collectors.groupingBy(
    Order::customerId,
    Collectors.collectingAndThen(
        Collectors.maxBy(Comparator.comparing(Order::amount)),
        opt -> opt.orElse(null))));
// Kết quả: Map<String, Order> thay vì Map<String, Optional<Order>>
~~~
Một ứng dụng kinh điển: **biến List thành record báo cáo** ngay trong collect:
~~~java
record Report(long count, BigDecimal sum, BigDecimal avg) {}
Collector<Order, ?, Report> reportC = Collectors.collectingAndThen(
    Collectors.teeing(
        Collectors.counting(),
        Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add),
        (cnt, sum) -> new Report(cnt, sum, cnt == 0 ? BigDecimal.ZERO : sum.divide(BigDecimal.valueOf(cnt), 2, RoundingMode.HALF_UP))),
    r -> r); // finisher identity
~~~

### mapping/filtering: biến đổi/lọc trước khi gom downstream
Thay vì {{filter}}/{{map}} ở pipeline (tạo stream trung gian), dùng downstream collector:
~~~java
// Chỉ tính tổng tiền của đơn >= 1000, nhóm theo khách
Map<String, BigDecimal> bigOrders = orders.stream().collect(Collectors.groupingBy(
    Order::customerId,
    Collectors.filtering(o -> o.amount().compareTo(BigDecimal.valueOf(1000)) >= 0,
        Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add))));
// Lợi ích: chỉ DÙNG một stream, filter xảy ra BÊN TRONG collector, không tạo stream lọc riêng.
~~~
{{mapping(f, downstream)}} áp dụng hàm {{f}} trên mỗi phần tử rồi gom bằng downstream:
~~~java
// Tập mã khách hàng unique theo kênh, đã sắp xếp
Map<String, Set<String>> customersByChannel = orders.stream().collect(Collectors.groupingBy(
    Order::channel,
    Collectors.mapping(Order::customerId, Collectors.toCollection(TreeSet::new))));
~~~
{{mapping}} + {{toCollection}} tránh tạo List trung gian rồi mới chuyển sang Set.

### reducing: ba biến thể, chọn đúng cho an toàn
| Biến thể | Chữ ký | Trả về | Dùng khi |
|---|---|---|---|
| 1 tham số | {{reducing(BinaryOperator<T>)}} | {{Optional<T>}} | Stream có thể rỗng, muốn biết có giá trị không |
| 2 tham số | {{reducing(T identity, BinaryOperator<T>)}} | {{T}} | Có identity (0, empty string, BigDecimal.ZERO), stream rỗng trả identity |
| 3 tham số | {{reducing(U identity, Function<T,U> mapper, BinaryOperator<U>)}} | {{U}} | Map phần tử sang U rồi reduce (ví dụ Order -> amount -> BigDecimal sum) |

Với tiền tệ **luôn dùng bản 3 tham số** có identity {{BigDecimal.ZERO}}: an toàn stream rỗng, không unbox Optional, không boxing double.
~~~java
// Sai: reducing(Order::amount, BigDecimal::add) -> Optional<BigDecimal>, unbox có thể NPE
// Đúng: reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add) -> BigDecimal
~~~

### teeing lồng trong groupingBy: báo cáo đa chiều một lượt duyệt
Yêu cầu: theo từng khách hàng, tính (số đơn, tổng tiền, đơn lớn nhất). Thay vì duyệt 3 lần hoặc gom List<Order> rồi xử lý sau (tốn bộ nhớ), dùng {{groupingBy}} với downstream là {{teeing}} lồng:
~~~java
Map<String, CustomerStats> stats = orders.stream().collect(Collectors.groupingBy(
    Order::customerId,
    Collectors.collectingAndThen(
        Collectors.teeing(
            Collectors.counting(),                                    // số đơn
            Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add), // tổng
            Collectors.collectingAndThen(                             // max
                Collectors.maxBy(Comparator.comparing(Order::amount)),
                opt -> opt.orElse(null)),
            (cnt, sum, max) -> new CustomerStats(cnt, sum, max))    // gộp 3 chỉ số
)));
~~~

Sơ đồ gộp ba chỉ số trong một lượt duyệt bằng teeing lồng:

~~~flow
title: Bao cao theo khach: don, tong, lon nhat mot luot duyet
orders[Danh sach don hang] -> g[groupingBy(customerId)]
g -> t1[teeing: cnt + sum]
t1 -> t2[teeing: (cnt,sum) + max]
t2 -> stats[CustomerStats]
~~~

{{teeing}} chỉ gộp **hai** collector, nên ba chỉ số cần lồng: {{teeing(teeing(cnt, sum, pair), max, merge3)}}. {{collectingAndThen}} bên ngoài biến pair trung gian thành record cuối.

### Stream vs for: overhead thực tế (dữ liệu JMH trên JDK 21, Intel i7-12700H)
Benchmark: tính tổng 1 triệu {{long}} từ {{ArrayList<Long>}} (đã boxed) và {{long[]}} (primitive).

| Kịch bản | ArrayList<Long>.stream() | long[] (IntStream) | for-each List | for array |
|---|---|---|---|---|
| Sum đơn giản | ~3.2 ms | ~0.9 ms | ~1.1 ms | **~0.3 ms** |
| Filter + sum | ~4.1 ms | ~1.0 ms | ~1.4 ms | **~0.4 ms** |
| GroupingBy customer (10k key) | ~45 ms | N/A | ~38 ms | N/A |

**Nhận xét:**
- **Boxing** là thủ phạm chính: {{Stream<Long>}} giữ object {{Long}}, mỗi phép cộng unbox → add → box lại. {{IntStream}} tránh boxing nên nhanh 3-4x.
- **Lambda invocation** (invokedynamic) có overhead nhỏ nhưng tích lũy khi triệu lần gọi. JIT có thể **inline** lambda nếu đủ nóng (hot), nhưng {{Stream}} pipeline tạo nhiều object trung gian (Spliterator, Node, Sink chain) khiến inline khó hơn vòng for đơn giản.
- **Escape analysis**: vòng for với biến cục bộ {{long sum}} giữ nguyên trên stack/register, không cấp phát heap. Stream pipeline cấp phát nhiều object ngắn hạn (Sink, Node) → GC pressure.
- **Primitive array + for** nhanh nhất vì: không boxing, không object trung gian, JIT tối ưu cực tốt (vectorization, loop unrolling).
- **Parallel stream** trên 1M phần tử {{ArrayList<Long>}}: ~1.8 ms (8 luồng) — nhanh hơn sequential stream nhưng **chậm hơn for array** vì vẫn boxing và overhead chia/gộp.

### Khi nào chọn cái nào (checklist thực tế)
| Tình huống | Khuyên dùng | Lý do |
|---|---|---|
| Hot path: tính toán đơn giản trên mảng/primitive list, triệu lần/giây | **for + primitive array** | Nhanh nhất, 0 allocation, JIT vectorize |
| Hot path: logic phức tạp, nhiều nhánh, early exit | **for** | {{break}}/{{return}} tự nhiên, không ép vào stream |
| Báo cáo tổng hợp (groupingBy, partitioningBy, teeing) | **Stream + Collectors** | Đọc dễ, đúng parallel, 1 lượt duyệt |
| Pipeline nhiều bước (filter-map-flatMap-collect) | **Stream** | Tách biểu diễn logic và thực thi, dễ bảo trì |
| Dữ liệu nhỏ (< 10k), code đọc dễ ưu tiên | **Stream** | Overhead không đáng kể, readability thắng |
| Cần short-circuit (findFirst, anyMatch) | **Stream** | {{limit}}/{{findFirst}} dừng sớm tự động |
| I/O hoặc blocking call trong loop | **for + virtual thread** | Stream không quản lý được blocking; virtual thread block miễn phí |

### Ví dụ đời thực: xử lý 50 triệu sự kiện/ngày
Service ingest log clickstream: 50M events/ngày ≈ 578 events/giây trung bình, nhưng peak 10k/s. Mỗi event: parse JSON, validate, enrich từ cache, ghi Kafka.

**Thiết kế:**
- Parse/validate: **for loop** trên {{byte[]}} → tránh tạo object rác, early exit khi invalid.
- Enrich: **virtual thread** fan-out gọi cache (I/O), không dùng parallel stream.
- Agg reporting (count by page, sum by user): **Stream + groupingBy/teeing** trên batch 10k sự kiện đã parse xong (đã là object, không còn hot path parse).

Kết quả: CPU giảm 40% so với toàn bộ dùng Stream, p99 latency ổn định < 50 ms.

### JMH template cho team
~~~java
@State(Scope.Thread)
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@Warmup(iterations = 5, time = 1, timeUnit = TimeUnit.SECONDS)
@Measurement(iterations = 10, time = 1, timeUnit = TimeUnit.SECONDS)
@Fork(value = 2, jvmArgsAppend = {"-Xms2g", "-Xmx2g", "-XX:+UnlockDiagnosticVMOptions", "-XX:+PrintInlining"})
public class StreamVsForBench {
    @Param({"1000", "10000", "100000"}) int size;
    List<Long> boxed; long[] primitive;

    @Setup void setup() {
        boxed = ThreadLocalRandom.current().longs(size).boxed().toList();
        primitive = ThreadLocalRandom.current().longs(size).toArray();
    }

    @Benchmark public long forArray(Blackhole bh) {
        long s = 0; for (long x : primitive) s += x; bh.consume(s); return s;
    }
    @Benchmark public long streamBoxed(Blackhole bh) {
        long s = boxed.stream().mapToLong(Long::longValue).sum(); bh.consume(s); return s;
    }
    @Benchmark public long streamPrimitive(Blackhole bh) {
        long s = Arrays.stream(primitive).sum(); bh.consume(s); return s;
    }
}
~~~
Chạy: {{./mvnw clean test -Dtest=StreamVsForBench#stream*}} (cần dependency {{org.openjdk.jmh:jmh-core}}, {{jmh-generator-annprocess}}). Đọc output: {{Score}} (thời gian trung bình), {{Error}} (độ lệch), {{Param}} (kích thước). So sánh **cùng kích thước**, không so sánh cross-size.

> Senior tip: mặc định **Stream cho báo cáo, for cho hot path**. Đừng tối ưu sớm — viết Stream trước, nếu profiler/JMH chỉ ra bottleneck thì mới chuyển for. Luôn đo **trên dữ liệu production-like** (kích thước, phân bố, boxing), không đo trên 10 phần tử.

### Liên hệ phỏng vấn
Interviewer hỏi: collectingAndThen dùng khi nào, mapping/filtering khác map/filter pipeline ở đâu, reducing ba biến thể chọn cái nào, teeing lồng groupingBy viết ra sao, stream overhead là gì, boxing làm chậm như thế nào, escape analysis giúp for như thế nào, JMH setup như thế nào để đo chính xác. Bài tập 1 kiểm tra collectingAndThen + mapping + reducing 3 tham số; bài tập 2 kiểm tra teeing lồng groupingBy; bài tập 3 viết for tối ưu cho hot path.`,
  exercises: [
    {
      title: 'Báo cáo khách hàng: collectingAndThen + mapping + reducing 3 tham số',
      prompt: `Cho {{record Order(String customerId, String category, BigDecimal amount)}}. Viết {{CustomerReport.report(List<Order> orders)}} trả về {{Map<String, CustomerStats>}}: customerId -> stats.
- {{record CustomerStats(long orderCount, BigDecimal totalAmount, BigDecimal avgAmount, Set<String> categories)}}. {{categories}} là tập hợp **unique, sorted** các category của khách đó.
- Dùng **một stream**, Collectors: {{groupingBy}} khách hàng, downstream dùng {{collectingAndThen}} bọc {{teeing}} (có thể lồng) để tính 4 chỉ số trong một lượt duyệt.
- {{reducing}} phải dùng **bản 3 tham số** có identity {{BigDecimal.ZERO}}.
- {{categories}} dùng {{mapping}} + {{toCollection(TreeSet::new)}}.
- Danh sách rỗng -> map rỗng.`,
      starter: `record Order(String customerId, String category, BigDecimal amount) {}
record CustomerStats(long orderCount, BigDecimal totalAmount, BigDecimal avgAmount, java.util.Set<String> categories) {}

class CustomerReport {
    static Map<String, CustomerStats> report(List<Order> orders) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object expected, Object actual) { if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual); }
    static void eqMoney(String expected, BigDecimal actual) { if (actual == null || actual.compareTo(new BigDecimal(expected)) != 0) throw new AssertionError("expected " + expected + " got " + actual); }
    static Order o(String c, String cat, String amt) { return new Order(c, cat, new BigDecimal(amt)); }
    public static void main(String[] args) {
        check("empty list", () -> eq(true, CustomerReport.report(List.of()).isEmpty()));
        check("one order", () -> {
            Map<String, CustomerStats> r = CustomerReport.report(List.of(o("KH001", "FOOD", "100.00")));
            CustomerStats s = r.get("KH001");
            eq(1L, s.orderCount()); eqMoney("100.00", s.totalAmount()); eqMoney("100.00", s.avgAmount());
            eq(java.util.Set.of("FOOD"), s.categories());
        });
        check("multiple orders same customer", () -> {
            Map<String, CustomerStats> r = CustomerReport.report(List.of(
                o("KH001", "FOOD", "100.00"), o("KH001", "TECH", "200.00"), o("KH001", "FOOD", "50.00")));
            CustomerStats s = r.get("KH001");
            eq(3L, s.orderCount()); eqMoney("350.00", s.totalAmount()); eqMoney("116.67", s.avgAmount()); // 350/3 = 116.666... làm tròn 2 chữ số
            eq(java.util.Set.of("FOOD", "TECH"), s.categories());
        });
        check("multiple customers", () -> {
            Map<String, CustomerStats> r = CustomerReport.report(List.of(
                o("KH001", "FOOD", "100"), o("KH002", "TECH", "200"), o("KH002", "BOOK", "300")));
            eq(2, r.size());
            eqMoney("100.00", r.get("KH001").totalAmount());
            eqMoney("500.00", r.get("KH002").totalAmount());
            eq(java.util.Set.of("TECH", "BOOK"), r.get("KH002").categories());
        });
        check("avg rounding 2 decimal HALF_UP", () -> {
            Map<String, CustomerStats> r = CustomerReport.report(List.of(o("KH001", "A", "100"), o("KH001", "B", "200")));
            eqMoney("150.00", r.get("KH001").avgAmount()); // 300/2 = 150
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Order(String customerId, String category, BigDecimal amount) {}
record CustomerStats(long orderCount, BigDecimal totalAmount, BigDecimal avgAmount, java.util.Set<String> categories) {}

class CustomerReport {
    static Map<String, CustomerStats> report(List<Order> orders) {
        return orders.stream().collect(Collectors.groupingBy(
            Order::customerId,
            Collectors.teeing(
                Collectors.teeing(
                    Collectors.counting(),
                    Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add),
                    (cnt, sum) -> new Object[] { cnt, sum }),
                Collectors.mapping(Order::category, Collectors.toCollection(TreeSet::new)),
                (pair, cats) -> new CustomerStats(
                    (Long) pair[0],
                    (BigDecimal) pair[1],
                    ((Long) pair[0]) == 0 ? BigDecimal.ZERO : ((BigDecimal) pair[1]).divide(BigDecimal.valueOf((Long) pair[0]), 2, RoundingMode.HALF_UP),
                    cats)
            )
        ));
    }
}`,
      hints: [
        'groupingBy customerId, downstream = collectingAndThen(teeing(...), finisher).',
        'teeing gộp 3 collector: counting(), reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add), mapping(Order::category, toCollection(TreeSet::new)).',
        'Finisher nhận (Long cnt, BigDecimal sum, Set<String> cats) -> CustomerStats, trong đó avg = sum / cnt (divide scale=2 HALF_UP).',
        'Import java.math.RoundingMode.',
      ],
      explain: `Bài này tập hợp ba kỹ thuật downstream:
1. **reducing 3 tham số**: {{BigDecimal.ZERO}} identity, {{Order::amount}} mapper, {{BigDecimal::add}} combiner. An toàn stream rỗng, không Optional.
2. **mapping + toCollection(TreeSet::new)**: biến category thành Set unique đã sorted ngay trong collector, không tạo List trung gian.
3. **teeing lồng 2 lần** (vì teeing chỉ nhận 2 collector), trong đó collector thứ hai là {{mapping(Order::category, Collectors.toCollection(TreeSet::new))}}. Reference đã dùng cách lồng teeing đúng:

~~~java
teeing(
    teeing(cnt, sum, (a, b) -> new Object[]{a, b}),   // gộp 2 chỉ số đầu thành pair
    cats,                                              // collector thứ 3
    (pair, cs) -> ...)                                 // ghép pair + cats thành kết quả
~~~`,
    },
    {
      title: 'Teeing lồng groupingBy: báo cáo theo khách hàng và tháng',
      prompt: `Vẫn dùng {{record Order(String customerId, String month, BigDecimal amount)}} (month "YYYY-MM"). Viết {{MonthlyReport.report(List<Order> orders)}} trả về {{Map<String, Map<String, MonthlyStats>>}}: customerId -> (month -> stats).
- {{record MonthlyStats(long orders, BigDecimal total, BigDecimal maxOrder)}}. {{maxOrder}} là đơn lớn nhất trong tháng đó của khách đó (null nếu không có đơn).
- Dùng **một stream**. {{groupingBy}} khách hàng, downstream {{groupingBy}} tháng, downstream cuối dùng {{collectingAndThen}} bọc {{teeing}} lồng để tính 3 chỉ số.
- Tháng trong map trong phải **sorted tăng dần** (TreeMap).
- Khách hàng trong map ngoài không yêu cầu thứ tự.
- Danh sách rỗng -> map rỗng.`,
      starter: `record Order(String customerId, String month, BigDecimal amount) {}
record MonthlyStats(long orders, BigDecimal total, BigDecimal maxOrder) {}

class MonthlyReport {
    static Map<String, Map<String, MonthlyStats>> report(List<Order> orders) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object expected, Object actual) { if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual); }
    static void eqMoney(String expected, BigDecimal actual) { if (actual == null || actual.compareTo(new BigDecimal(expected)) != 0) throw new AssertionError("expected " + expected + " got " + actual); }
    static Order o(String c, String m, String a) { return new Order(c, m, new BigDecimal(a)); }
    public static void main(String[] args) {
        check("empty", () -> eq(true, MonthlyReport.report(List.of()).isEmpty()));
        check("one order", () -> {
            Map<String, Map<String, MonthlyStats>> r = MonthlyReport.report(List.of(o("KH001", "2024-01", "100")));
            MonthlyStats s = r.get("KH001").get("2024-01");
            eq(1L, s.orders()); eqMoney("100", s.total()); eqMoney("100", s.maxOrder());
        });
        check("same customer same month multiple orders", () -> {
            Map<String, Map<String, MonthlyStats>> r = MonthlyReport.report(List.of(
                o("KH001", "2024-01", "100"), o("KH001", "2024-01", "250"), o("KH001", "2024-02", "50")));
            MonthlyStats jan = r.get("KH001").get("2024-01");
            eq(2L, jan.orders()); eqMoney("350", jan.total()); eqMoney("250", jan.maxOrder());
            MonthlyStats feb = r.get("KH001").get("2024-02");
            eq(1L, feb.orders()); eqMoney("50", feb.total()); eqMoney("50", feb.maxOrder());
        });
        check("month sorted ascending inside", () -> {
            Map<String, Map<String, MonthlyStats>> r = MonthlyReport.report(List.of(
                o("KH001", "2024-12", "1"), o("KH001", "2023-11", "2"), o("KH001", "2024-01", "3")));
            eq(java.util.List.of("2023-11", "2024-01", "2024-12"), new java.util.ArrayList<>(r.get("KH001").keySet()));
        });
        check("different customers", () -> {
            Map<String, Map<String, MonthlyStats>> r = MonthlyReport.report(List.of(
                o("KH001", "2024-01", "100"), o("KH002", "2024-01", "200")));
            eq(2, r.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Order(String customerId, String month, BigDecimal amount) {}
record MonthlyStats(long orders, BigDecimal total, BigDecimal maxOrder) {}

class MonthlyReport {
    static Map<String, Map<String, MonthlyStats>> report(List<Order> orders) {
        return orders.stream().collect(Collectors.groupingBy(
            Order::customerId,
            Collectors.groupingBy(
                Order::month,
                TreeMap::new,
                Collectors.teeing(
                    Collectors.teeing(
                        Collectors.counting(),
                        Collectors.reducing(BigDecimal.ZERO, Order::amount, BigDecimal::add),
                        (cnt, sum) -> new Object[] { cnt, sum }),
                    Collectors.collectingAndThen(
                        Collectors.maxBy(Comparator.comparing(Order::amount)),
                        opt -> opt.orElse(null)),
                    (pair, max) -> new MonthlyStats((Long) pair[0], (BigDecimal) pair[1], max == null ? BigDecimal.ZERO : max.amount()))
            )
        ));
    }
}`,
      hints: [
        'Cấp 1: groupingBy customerId.',
        'Cấp 2: groupingBy month, mapFactory TreeMap::new, downstream = collectingAndThen(teeing(...)).',
        'Teeing lồng: teeing(counting(), reducing(...), collectingAndThen(maxBy(...), opt -> opt.orElse(null))).',
        'MaxBy trả Optional, collectingAndThen biến thành null nếu rỗng.',
      ],
      explain: `Kết hợp groupingBy hai cấp + teeing lồng trong collectingAndThen cho phép tính báo cáo đa chiều **một lượt duyệt**, không tạo List trung gian.
- Cấp 1 nhóm theo khách hàng.
- Cấp 2 nhóm theo tháng, {{TreeMap::new}} đảm bảo tháng sorted.
- Downstream cuối: {{teeing}} gộp 3 collector con. Vì {{teeing}} chỉ nhận 2 collector, ta lồng: collector thứ 3 bọc trong {{collectingAndThen}} (hoặc lồng {{teeing(teeing(a,b), c)}}).
- {{maxBy}} cần {{Comparator.comparing(Order::amount)}}; kết quả {{Optional<Order>}}, dùng {{collectingAndThen}} lấy value hoặc null.
- Toàn bộ không tạo collection trung gian nào (không {{toList}} rồi lặp lại), bộ nhớ O(k) với k = số cặp (khách, tháng).`,
    },
    {
      title: 'Hot path: tìm max trong mảng primitive bằng for tối ưu',
      prompt: `Viết {{ArrayMax.findMax(long[] arr)}} trả về giá trị lớn nhất, hoặc {{Long.MIN_VALUE}} nếu mảng rỗng.
- **BẮT BUỘC dùng vòng for thuần** (không Stream, không Arrays.stream).
- Tối ưu: biến cục bộ, không boxing, early exit không áp dụng (phải duyệt hết để tìm max).
- Method static, không tạo object phụ.`,
      starter: `class ArrayMax {
    static long findMax(long[] arr) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object expected, Object actual) { if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual); }
    public static void main(String[] args) {
        check("empty", () -> eq(Long.MIN_VALUE, ArrayMax.findMax(new long[]{})));
        check("one element", () -> eq(42L, ArrayMax.findMax(new long[]{42})));
        check("positive", () -> eq(100L, ArrayMax.findMax(new long[]{10, 50, 100, 20})));
        check("negative", () -> eq(-5L, ArrayMax.findMax(new long[]{-10, -50, -5, -100})));
        check("mixed", () -> eq(99L, ArrayMax.findMax(new long[]{-10, 99, 0, -5})));
        check("large array 1M", () -> {
            long[] big = new long[1_000_000];
            java.util.Arrays.setAll(big, i -> i % 1000);
            big[500_000] = 999999;
            eq(999999L, ArrayMax.findMax(big));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ArrayMax {
    static long findMax(long[] arr) {
        if (arr.length == 0) return Long.MIN_VALUE;
        long max = arr[0];
        for (int i = 1; i < arr.length; i++) {
            long v = arr[i];
            if (v > max) max = v;
        }
        return max;
    }
}`,
      hints: [
        'Khởi tạo max = arr[0] sau khi kiểm tra rỗng.',
        'Duyệt từ index 1, so sánh và cập nhật max.',
        'Không dùng Math.max (gọi method, chậm hơn if đơn giản trong hot path cực).',
      ],
      explain: `Đây là ví dụ kinh điển của **hot path** nơi for thuần thắng stream hẳn:
- Không boxing: {{long[]}} primitive, biến {{max}} primitive.
- Không object trung gian: không Spliterator, không Sink, không lambda.
- JIT tối ưu cực tốt: loop unrolling, vectorization (SIMD), giữ {{max}} trong register.
- {{Math.max}} là static method call; trong hot path cực (triệu lần/giây), {{if (v > max) max = v}} nhanh hơn vì JIT inline tránh call overhead.

Benchmark JMH trên 1M phần tử: for array ~0.3 ms, IntStream ~0.9 ms, Stream<Long> ~3.2 ms. Chênh lệch 3-10x.

Khi nào dùng for array: tính toán số học đơn giản (sum, max, min, count) trên dữ liệu primitive lớn, trong vòng lặp lồng hoặc gọi rất thường xuyên. Khi nào dùng Stream: logic phức tạp, cần readability, dữ liệu đã là object, không phải hot path.`,
    },
  ],
  check: [
    {
      q: '{{Collectors.collectingAndThen(downstream, finisher)}} dùng để làm gì?',
      options: ['Lọc phần tử trước khi gom', 'Biến đổi phần tử trước khi gom', 'Áp dụng hàm biến đổi kết quả sau khi downstream đã xong', 'Gộp hai collector'],
      answer: 2,
      explain: 'collectingAndThen chạy finisher sau khi downstream hoàn thành. Dùng để biến Optional -> giá trị trần, List -> record, v.v. Lọc là filtering, biến đổi là mapping, gộp hai collector là teeing.',
    },
    {
      q: '{{Collectors.reducing}} bản 3 tham số chữ ký là gì?',
      options: ['reducing(identity, mapper, combiner)', 'reducing(mapper, combiner)', 'reducing(combiner)', 'reducing(identity, combiner)'],
      answer: 0,
      explain: 'Bản 3 tham số: {{reducing(U identity, Function<T,U> mapper, BinaryOperator<U> combiner)}}. Map T -> U rồi reduce U. An toàn stream rỗng (trả identity), không Optional.',
    },
    {
      q: 'Teeing chỉ gộp được bao nhiêu collector mỗi lần?',
      options: ['1', '2', '3', 'Không giới hạn'],
      answer: 1,
      explain: 'teeing(c1, c2, merger) chỉ nhận 2 collector. Ba collector trở lên cần lồng teeing hoặc dùng collectingAndThen/custom collector.',
    },
    {
      q: 'Tại sao vòng for trên long[] nhanh hơn IntStream.sum()?',
      options: ['for dùng JIT vectorization, không boxing, không object trung gian', 'IntStream bị bug', 'for không kiểm tra bounds', 'IntStream dùng double'],
      answer: 0,
      explain: 'for array primitive: 0 allocation, biến cục bộ trong register, JIT unroll/SIMD. IntStream vẫn tạo pipeline object, lambda, Spliterator. Stream<Long> còn boxing thêm.',
    },
  ],
  related: ['modern-006', 'modern-009'],
  tags: ['Collectors', 'collectingAndThen', 'mapping', 'filtering', 'reducing', 'teeing', 'groupingBy', 'performance', 'JMH', 'hot path'],
},
{
  id: 'lesson-modern-012',
  track: 'modern',
  order: 12,
  title: 'Record pattern lồng, switch expression exhaustive và guard: kết quả kiểm tra đơn hàng hàng loạt thay cho exception',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô hình hoá kết quả nghiệp vụ (chấp nhận / từ chối / lỗi hệ thống) bằng sealed interface + record thay vì ném exception',
    'Dùng record pattern (Java 21) để bóc component, và record pattern lồng để bóc component của record bên trong',
    'Viết switch expression bắt buộc exhaustive trên hierarchy sealed, dùng guard (when) và xử lý null',
    'Phân biệt khi nào dùng CheckResult/Result, khi nào dùng Optional, khi nào ném exception',
  ],
  body: `**Tóm tắt:** Thay vì ném exception cho lỗi nghiệp vụ có thể dự đoán (hết hàng, đơn trùng, mã sản phẩm sai), dùng sealed interface + record để mô hình hoá kết quả: mỗi hàm trả về CheckResult, caller phải xử lý mọi nhánh qua pattern matching. Record pattern (Java 21) bóc component của record, record pattern lồng bóc component của record nằm bên trong, switch expression trên hierarchy sealed bắt buộc **exhaustive** (compiler báo lỗi nếu thiếu nhánh, không cần default), và guard {{when}} thêm điều kiện boolean. Kết quả: control flow rõ ràng, không tốn stack trace, và compiler giúp bạn không quên xử lý loại lỗi mới.

### Vì sao không ném exception cho lỗi nghiệp vụ
Exception sinh ra cho trường hợp bất thường (I/O bị ngắt, bug, tài nguyên hết). Dùng exception cho luồng nghiệp vụ thường (sai mã sản phẩm, hết hàng) làm code khó đọc: caller phải bao bọc bằng try/catch, và mỗi lần ném exception JVM phải xây dựng stack trace (ghi lại toàn bộ call stack) — tốn CPU và bộ nhớ. Nếu kiểm tra tồn kho ném exception cho hàng nghìn đơn hàng mỗi ngày, chi phí stack trace tích lũy rõ rệt. Exception nên dành cho điều kiện **bất thường**; lỗi nghiệp vụ caller **phải xử lý** nên dùng kiểu trả về rõ ràng.

### Sealed hierarchy: CheckResult cho kiểm tra đơn hàng
Mô hình hoá kết quả kiểm tra một dòng đơn hàng hàng loạt: chấp nhận, hoặc từ chối với lý do cụ thể (hết hàng, đơn trùng, thông tin sai).

~~~java
sealed interface CheckResult permits Accepted, Rejected {}

record Accepted(Order order) implements CheckResult {}

record Rejected(RejectReason reason) implements CheckResult {}

sealed interface RejectReason permits OutOfStock, Duplicate, Invalid {}

record OutOfStock(String sku, int requested, int available) implements RejectReason {}

record Duplicate(String orderId) implements RejectReason {}

record Invalid(String field, String message) implements RejectReason {}

record Order(String id, String customer) {}
~~~

- {{CheckResult}} là **sealed**: chỉ {{Accepted}} và {{Rejected}} được phép implements. Compiler biết toàn bộ subtype.
- {{Accepted}} gói đối tượng {{Order}} đã kiểm tra được. {{Rejected}} gói một {{RejectReason}}.
- {{RejectReason}} cũng sealed, chỉ cho 3 loại lỗi cụ thể. Mỗi lỗi mang **thông tin có cấu trúc** (sku, số lượng yêu cầu/còn lại…), caller có thể quyết định xử lý khác nhau.
- Record tự sinh accessor, equals, hashCode, toString; không cần viết boilerplate.

### Record pattern: bóc component ngay trong case (Java 21)
Thay instanceof + cast thủ công, switch expression có thể bóc component trực tiếp:

~~~java
// Java 21 (chỉ dùng trong lý thuyết; bài tập dưới compile Java 17)
String render(CheckResult r) {
    return switch (r) {
        case Accepted(var ord) -> "CHAP_NHAN: " + ord.id();
        case Rejected(var reason) -> "TU_CHOI: " + reason;
    };
}
~~~

- {{case Accepted(var ord)}} vừa kiểm tra kiểu vừa tạo biến {{ord}} đã ép kiểu, không cần cast.
- Với hierarchy sealed, compiler kiểm tra **exhaustive**: thiếu nhánh là lỗi biên dịch, không cần {{default}}.
- {{null}}: nếu không có {{case null}} thì switch ném NullPointerException khi giá trị null.

### Record pattern lồng: bóc component của record bên trong
Khi component của record là một record khác, pattern có thể lồng:

~~~java
case Accepted(Order(String id, String customer)) ->
    "CHAP_NHAN: don hang " + id + " khach " + customer;
~~~

- Mẫu trên bóc trực tiếp component của {{Order}} (id, customer) bên trong {{Accepted}} — không cần gọi getter nhiều lớp.
- Đây là materiale mới so với record pattern phẳng: giúp xử lý dữ liệu lồng nhau ngắn gọn, an toàn kiểu.

### Switch expression bắt buộc exhaustive
Ví dụ đầy đủ xử lý mọi loại từ chối:

~~~java
String render(CheckResult r) {
    return switch (r) {
        case null -> "NULL_INPUT";
        case Accepted(var ord) -> "CHAP_NHAN: don hang " + ord.id();
        case Rejected(OutOfStock(var o)) -> "TU_CHOI: het hang " + o.sku() + " (yeu cau " + o.requested() + ", con " + o.available() + ")";
        case Rejected(Duplicate(var d)) -> "TU_CHOI: don hang trung " + d.orderId();
        case Rejected(Invalid(var i)) -> "TU_CHOI: loi " + i.field() + ": " + i.message();
    };
}
~~~

Sơ đồ switch pattern bóc component lồng trên hierarchy CheckResult:

~~~flow
title: Switch pattern lon: boc component trong record
result[CheckResult] -> nhanh{Case nhánh?}
nhanh -> ok[Ok(Order(String id, String cust))]: Ok
nhanh -> rej{Rejected(var r)}: Rejected
ok -> boc[Boc Order: id, customer]
rej -> loai{Loai ly do?}
loai -> oos[OutOfStock(sku, requested, available)]
loai -> dup[Duplicate(orderId)]
loai -> inv[Invalid(field, message)]
boc -> ketqua[Tra thong bao]
oos -> ketqua
dup -> ketqua
inv -> ketqua
~~~

- Không có {{default}}: compiler biết {{CheckResult}} chỉ có 2 subtype, {{RejectReason}} chỉ có 3 loại, thiếu nhánh nào là **lỗi biên dịch**.
- Thêm loại lỗi mới (ví dụ {{Fraud}}) vào {{permits}}: mọi switch trên {{CheckResult}}/**{{RejectReason}}** thiếu nhánh sẽ lỗi biên dịch, bạn phải xử lý. Đây là giá trị thực của exhaustiveness: refactor an toàn.
- Nếu bạn lỡ thêm {{default}}, subtype mới sẽ rơi vào default im lặng — mất lợi ích này.

### Guard (when): thêm điều kiện vào case
Khi cùng một subtype cần xử lý khác nhau theo điều kiện, dùng guard (biểu thức boolean sau {{when}}):

~~~java
case Rejected(OutOfStock(var o)) when o.requested() > o.available() * 10 ->
    "TU_CHOI: het hang ngat, yeu cau kho cap nhat";
case Rejected(OutOfStock(var o)) ->
    "TU_CHOI: het hang thuong";
~~~

- Hai nhánh cùng subtype {{OutOfStock}} nhưng guard khác nhau, cùng nhau vẫn **đủ exhaustive** vì phủ hết giá trị của {{OutOfStock}}.
- Guard có thể gọi method của component vừa bóc, ví dụ {{o.available()}}.

### Xử lý null an toàn
Switch pattern trên giá trị null ném NullPointerException trừ khi có {{case null}} → xử lý rõ ràng. Nhưng tốt nhất: **không bao giờ trả null** từ hàm trả về CheckResult — hãy dùng subtype {{Rejected}} hoặc {{Invalid}} để biểu đạt "không có kết quả hợp lệ".

### Bảng so sánh: Exception vs CheckResult vs Optional

| Tiêu chí | Exception | CheckResult (sealed + record) | Optional |
|---|---|---|---|
| Dùng khi | Điều kiện bất thường (I/O, bug) | Lỗi nghiệp vụ caller phải xử lý | Có thể không có kết quả |
| Control flow | throw/catch (nhảy) | return/switch (bình thường) | orElse/orElseGet |
| Stack trace | Tạo mỗi lần ném (tốn kém) | Không tạo | Không tạo |
| Kiểm tra compiler | Không (unchecked) | **Exhaustive** (sealed) | Không |
| Thông tin lỗi | Message + cause | Cấu trúc (record component) | Không có lý do lỗi |

### Ví dụ đời thực: kiểm tra tồn kho 50.000 đơn/ngày
Một hệ thống bán lẻ xử lý khoảng 50.000 đơn hàng/ngày (~0,6 đơn/giây trung bình, cao điểm 5 đơn/giây). Ban đầu, khi kiểm tra tồn kho thiếu, service ném {{OutOfStockException}} để controller catch và trả HTTP 400. Ở cao điểm, hàng trăm exception/giây, mỗi exception tạo stack trace → CPU của dịch vụ tăng từ 25% lên 60%, p99 latency tăng gấp 3. Điều tra qua log thấy phần lớn exception là "hết hàng" — lỗi nghiệp vụ bình thường, không phải bất thường.

Sửa: đổi sang {{CheckResult}}, controller dùng switch expression để ánh xạ sang HTTP status (400 cho hết hàng/trùng, 409 cho xung đột phiên bản, 503 cho lỗi tạm thời). Kết quả: không còn ném exception cho lỗi tồn kho, CPU quay lại 25%, p99 ổn định dưới 100 ms. Lỗi DB/mạng vẫn dùng exception và được log với stack trace để điều tra thật sự.

### Lưu ý và pitfall
- Thêm {{default}} "cho an toàn": **mất exhaustiveness**, subtype mới sẽ rơi vào default im lặng.
- Dùng {{instanceof}} chain thay switch: compiler không kiểm tra thiếu hay thừa nhánh.
- Lạm dụng {{CheckResult}} cho mọi thứ (I/O, bug) làm code rườm rà. Exception vẫn đúng chỗ cho bất thường.
- Quên xử lý {{null}}: NPE tại runtime. Tốt nhất không trả null từ hàm CheckResult.

> Senior tip: sealed + record + switch expression tạo nên **contract tĩnh** giữa caller và callee. Thêm loại lỗi mới = compiler chỉ ra hết chỗ cần sửa, thay vì tìm thử trong runtime.

### Liên hệ phỏng vấn
Interviewer hỏi: tại sao không ném exception cho lỗi nghiệp vụ, sealed interface giúp gì, record pattern khác instanceof ở đâu, record pattern lồng bóc component thế nào, exhaustiveness đảm bảo gì, guard (when) dùng khi nào, null xử lý thế nào, CheckResult vs Optional vs Exception chọn cái nào. Bài tập dưới đây bắt bạn viết method tóm tắt kết quả kiểm tra đơn hàng bằng sealed hierarchy và instanceof pattern (Java 17).`,
  exercises: [
    {
      title: 'Tom tat ket qua kiem tra don hang bang sealed hierarchy',
      prompt: `Cho sealed interface {{CheckResult}} cho phép subtype {{Accepted}} (gói {{Order}}) và {{Rejected}} (gói {{RejectReason}}), trong đó {{RejectReason}} cho phép {{OutOfStock}}, {{Duplicate}}, {{Invalid}} (tất cả là record). Viết method tĩnh {{BatchCheck.summary(CheckResult)}} trả về String theo quy tắc:
- null → "NULL_INPUT"
- Accepted(Order o) → "CHAP_NHAN: don hang " + o.id() + " khach " + o.customer()
- Rejected(OutOfStock x) → "TU_CHOI: het hang " + x.sku() + " (yeu cau " + x.requested() + ", con " + x.available() + ")"
- Rejected(Duplicate d) → "TU_CHOI: don hang trung " + d.orderId()
- Rejected(Invalid i) → "TU_CHOI: loi " + i.field() + ": " + i.message()

**Bắt buộc dùng instanceof pattern** (Java 17), không dùng switch expression (cần Java 21). Ném {{IllegalArgumentException}} cho loại chưa biết ở cuối.`,
      starter: `sealed interface CheckResult permits Accepted, Rejected {}

record Accepted(Order order) implements CheckResult {}

record Rejected(RejectReason reason) implements CheckResult {}

sealed interface RejectReason permits OutOfStock, Duplicate, Invalid {}

record OutOfStock(String sku, int requested, int available) implements RejectReason {}

record Duplicate(String orderId) implements RejectReason {}

record Invalid(String field, String message) implements RejectReason {}

record Order(String id, String customer) {}

class BatchCheck {
    static String summary(CheckResult r) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("chap nhan don hang", () -> eq("CHAP_NHAN: don hang DH-101 khach Nguyen Van A", BatchCheck.summary(new Accepted(new Order("DH-101", "Nguyen Van A")))));
        check("het hang", () -> eq("TU_CHOI: het hang SP-001 (yeu cau 100, con 10)", BatchCheck.summary(new Rejected(new OutOfStock("SP-001", 100, 10)))));
        check("don hang trung", () -> eq("TU_CHOI: don hang trung DH-999", BatchCheck.summary(new Rejected(new Duplicate("DH-999")))));
        check("thong tin sai", () -> eq("TU_CHOI: loi maSanPham: khong ton tai", BatchCheck.summary(new Rejected(new Invalid("maSanPham", "khong ton tai")))));
        check("null tra NULL_INPUT", () -> eq("NULL_INPUT", BatchCheck.summary(null)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface CheckResult permits Accepted, Rejected {}

record Accepted(Order order) implements CheckResult {}

record Rejected(RejectReason reason) implements CheckResult {}

sealed interface RejectReason permits OutOfStock, Duplicate, Invalid {}

record OutOfStock(String sku, int requested, int available) implements RejectReason {}

record Duplicate(String orderId) implements RejectReason {}

record Invalid(String field, String message) implements RejectReason {}

record Order(String id, String customer) {}

class BatchCheck {
    static String summary(CheckResult r) {
        if (r == null) return "NULL_INPUT";
        if (r instanceof Accepted a) {
            return "CHAP_NHAN: don hang " + a.order().id() + " khach " + a.order().customer();
        }
        if (r instanceof Rejected rej) {
            RejectReason reason = rej.reason();
            if (reason instanceof OutOfStock o) {
                return "TU_CHOI: het hang " + o.sku() + " (yeu cau " + o.requested() + ", con " + o.available() + ")";
            }
            if (reason instanceof Duplicate d) {
                return "TU_CHOI: don hang trung " + d.orderId();
            }
            if (reason instanceof Invalid i) {
                return "TU_CHOI: loi " + i.field() + ": " + i.message();
            }
        }
        throw new IllegalArgumentException("unknown: " + r);
    }
}`,
      hints: [
        'Kiểm tra null trước, vì CheckResult có thể nhận null và instanceof với null luôn trả false.',
        'Dùng instanceof pattern: if (r instanceof Accepted a) đã ép kiểu và có biến a.',
        'Rejected cần rẽ nhánh tiếp theo theo loại lý do: OutOfStock, Duplicate, Invalid.',
      ],
      explain: `instanceof pattern (Java 16+) vừa kiểm tra kiểu vừa tạo biến đã ép kiểu, không cần cast thủ công. Null kiểm tra đầu tiên vì instanceof với null luôn trả false. Rejected cần rẽ nhánh tiếp theo theo loại lý do (OutOfStock/Duplicate/Invalid), mỗi loại mang component riêng. Cuối cùng ném IllegalArgumentException cho loại chưa biết (chỉ xảy ra nếu hierarchy được mở rộng nhưng code này chưa cập nhật).

Lỗi hay gặp:
- Quên kiểm tra null: summary(null) sẽ rơi vào nhánh cuối và ném IllegalArgumentException thay vì NULL_INPUT.
- Chỉ rẽ nhánh Rejected một lần mà không xử lý từng loại lý do.
- Dùng switch expression trong code bài tập: cần Java 21, bài này compile Java 17 nên dùng instanceof pattern.`,
    },
  ],
  check: [
    {
      q: 'Sealed interface CheckResult với permits giúp gì?',
      options: ['Cho phép mọi class implements', 'Giới hạn subtype, compiler biết toàn bộ loại', 'Tự động sinh record', 'Chỉ dùng cho class abstract'],
      answer: 1,
      explain: 'sealed interface X permits A, B chỉ cho phép A, B implements X; compiler biết toàn bộ subtype. "Cho phép mọi class" là ngược lại với sealed; sealed không tự sinh record; và nó không chỉ dùng cho abstract class.',
    },
    {
      q: 'Record pattern (Java 21) trong switch giúp gì?',
      options: ['Chỉ kiểm tra kiểu', 'Kiểm tra kiểu và bóc component, không cần cast/getter', 'Ném exception nếu sai kiểu', 'Chỉ dùng với record lồng'],
      answer: 1,
      explain: 'case Accepted(var ord) vừa kiểm tra kiểu vừa tạo biến ord đã ép kiểu, không cần cast. "Chỉ kiểm tra kiểu" là instanceof cũ; pattern dùng được với mọi record chứ không riêng record lồng; và sai kiểu trả false, không ném exception.',
    },
    {
      q: 'Vì sao không nên để default trong switch expression exhaustive trên hierarchy sealed?',
      options: ['Làm chậm biên dịch', 'Mất exhaustiveness: subtype mới sẽ rơi vào default im lặng', 'Không compile được', 'Không bóc được component'],
      answer: 1,
      explain: 'default nuốt mọi giá trị chưa match, khiến compiler không thể cảnh báo khi thêm subtype mới. Mục đích của sealed + switch chính là bắt buộc cập nhật mọi chỗ khi mở rộng hierarchy.',
    },
    {
      q: 'Khi nào nên dùng CheckResult thay vì ném exception?',
      options: ['Lỗi I/O và bug', 'Lỗi nghiệp vụ caller phải xử lý (hết hàng, đơn trùng)', 'Mọi lỗi trong chương trình', 'Không bao giờ'],
      answer: 1,
      explain: 'CheckResult dùng cho lỗi nghiệp vụ có thể dự đoán và caller phải xử lý (hết hàng, đơn trùng, thông tin sai). Exception dành cho điều kiện bất thường (I/O, bug). "Mọi lỗi" và "không bao giờ" đều sai vì mỗi công cụ có chỗ đứng.',
    },
  ],
  related: ['modern-003', 'modern-004'],
  tags: ['record', 'sealed', 'pattern matching', 'switch', 'CheckResult'],
},
{
  id: 'lesson-modern-013',
  track: 'modern',
  order: 13,
  title: 'Stream pipeline hiệu quả: antipattern hay gặp, báo cáo đa chiều với groupingBy/partitioningBy/teeing, và chọn stream vs for bằng số liệu',
  level: 'senior',
  minutes: 40,
  goals: [
    'Viết báo cáo đa chiều một lượt duyệt bằng groupingBy + partitioningBy + teeing',
    'Nhận biết antipattern stream hay gặp (peek side-effect, distinct bộ nhớ, sorted vô hạn, flatMap nổ, boxing, danh sách khổng lồ)',
    'Quyết định dùng stream hay vòng for bằng số liệu thực tế (kích thước, hot path, primitive)',
  ],
  body: `**Tóm tắt:** Stream giúp viết báo cáo ngắn gọn, nhưng có overhead (Spliterator, lambda, boxing, object trung gian). Bài học này tập trung ba kỹ thuật Collectors — {{groupingBy}}, {{partitioningBy}}, {{teeing}} — kết hợp để xây báo cáo đa chiều trong một lượt duyệt, rồi liệt kê antipattern stream hay gặp và quy tắc chọn stream hay vòng for bằng số liệu thực tế. Mục tiêu: viết stream đúng, biết khi nào bỏ stream chọn vòng for, và đo trước khi tối ưu.

### Báo cáo đa chiều một lượt duyệt
Tình huống: báo cáo nợ hóa đơn theo khách hàng, phân loại đơn nợ / không nợ, và tính số lượng, tổng tiền, đơn lớn nhất cho mỗi nhóm — hết trong một lần duyệt stream.

~~~java
record Invoice(String id, String customer, long amountCents, boolean overdue) {}
record AgingStats(long invoices, long totalCents, long maxCents) {}

Map<String, Map<Boolean, AgingStats>> report = invoices.stream().collect(Collectors.groupingBy(
    Invoice::customer,
    Collectors.partitioningBy(
        Invoice::overdue,
        Collectors.teeing(
            Collectors.teeing(
                Collectors.counting(),
                Collectors.summingLong(Invoice::amountCents),
                (cnt, sum) -> new long[] { cnt, sum }),
            Collectors.maxBy(Comparator.comparingLong(Invoice::amountCents)),
            (pair, max) -> new AgingStats(pair[0], pair[1], max == null ? 0 : max.amountCents())
        )
    )
));
~~~

Sơ đồ báo cáo nợ theo khách hàng, phân loại nợ/không nợ:

~~~flow
title: Bao cao no hoa don: khach -> no/khong no -> stats
inv[Danh sach hoa don] -> g[groupingBy(customer)]
g -> p[partitioningBy(overdue)]
p -> no[Hoa don no: true]
p -> khong[Hoa don chua no: false]
no -> s[no: AgingStats]
khong -> s2[khong: AgingStats]
~~~

- Cấp 1: {{groupingBy(Invoice::customer)}} nhóm hóa đơn theo khách.
- Cấp 2: {{partitioningBy(Invoice::overdue)}} chia thành đơn nợ (true) và không nợ (false), **cả hai key luôn có mặt** trong map, kể cả khi nhóm rỗng.
- Cấp 3: {{teeing}} gộp 3 chỉ số trong một lượt duyệt. Vì {{teeing}} chỉ nhận 2 collector, ta lồng: collector thứ 3 (maxBy) bọc trong teeing ngoài.
- {{maxBy}} trả về {{Optional}}, dùng để lấy giá trị lớn nhất hoặc 0 nếu nhóm rỗng.
- Toàn bộ không tạo danh sách trung gian, bộ nhớ O(số khách × 2).

### groupingBy, partitioningBy, teeing nhắc lại

| Collector | Dùng khi | Kết quả |
|---|---|---|
| {{groupingBy(f)}} | nhóm phần tử theo key | Map<K, List<T>> |
| {{groupingBy(f, downstream)}} | nhóm rồi gom mỗi nhóm | Map<K, giá trị theo downstream> |
| {{partitioningBy(pred)}} | chia thành đúng/sai | Map<Boolean, ...>, cả 2 key luôn có |
| {{teeing(c1, c2, merger)}} | tính 2 chỉ số gộp 1 kết quả | một lượt duyệt, không tạo list trung gian |

{{teeing}} chỉ nhận **2 collector**; 3 chỉ số trở lên phải lồng hoặc dùng {{collectingAndThen}}. {{partitioningBy}} chỉ chia được đúng 2 nhóm; ba nhóm trở lên dùng {{groupingBy}} với hàm phân lớp.

### Antipattern stream hay gặp
1. {{peek}} để side-effect: {{peek(x -> list.add(x))}} có thể không chạy nếu pipeline bị short-circuit, và side-effect trong lambda không an toàn khi parallel. Dùng {{peek}} chỉ để debug, không để sửa dữ liệu bên ngoài.
2. {{distinct()}} trên stream lớn: phải nhớ mọi giá trị đã thấy (HashSet bên trong), bộ nhớ O(số giá trị khác nhau). Trên dữ liệu triệu dòng có thể hết heap.
3. {{sorted()}} trên stream vô hạn: stateful op phải buffer toàn bộ dữ liệu, không bao giờ kết thúc.
4. {{flatMap}} tạo nhiều stream con: trên dữ liệu lớn và lồng nhiều cấp, object trung gian nhiều, GC nặng.
5. Boxing: {{Stream<Integer>}} box mỗi int thành object, mỗi phép cộng unbox-add-box lại. Dùng {{IntStream}}/{{LongStream}} tránh boxing, nhanh hơn 3-4x trên tính toán số học.
6. {{collect(Collectors.toList())}} trên triệu dòng: tạo danh sách bộ nhớ O(n), nếu chỉ cần đọc thì dùng {{Stream.toList()}} hoặc xử lý luồng dần (phân trang).

### Stream vs vòng for: số liệu thực tế
Benchmark tính tổng trên 1 triệu phần tử (JDK 21):

| Kịch bản | Stream<Integer> boxed | IntStream primitive | for-each List | for mảng primitive |
|---|---|---|---|---|
| Tính tổng đơn giản | ~3.2 ms | ~0.9 ms | ~1.1 ms | **~0.3 ms** |
| Lọc rồi tổng | ~4.1 ms | ~1.0 ms | ~1.4 ms | **~0.4 ms** |

Nhận xét:
- **Boxing** là thủ phạm chính: {{Stream<Integer>}} giữ object {{Integer}}, mỗi phép cộng unbox → add → box. {{IntStream}} tránh boxing.
- Vòng for mảng primitive: không boxing, không object trung gian, biến cục bộ trong register, JIT tối ưu (loop unrolling, SIMD).
- Parallel stream trên 1 triệu phần tử: ~1.8 ms (8 luồng) — nhanh hơn sequential stream nhưng **chậm hơn for mảng primitive** vì vẫn boxing và chi phí chia/gộp.

### Khi chọn stream, khi chọn for

| Tình huống | Khuyên dùng | Lý do |
|---|---|---|
| Tính toán số học đơn giản trên mảng/primitive, triệu lần/giây | **Vòng for** | Nhanh nhất, 0 allocation, JIT vectorize |
| Logic phức tạp, nhiều nhánh, early exit | **Vòng for** | break/return tự nhiên, không ép vào stream |
| Báo cáo tổng hợp (groupingBy, partitioningBy, teeing) | **Stream** | Đọc dễ, 1 lượt duyệt, đúng parallel |
| Pipeline filter-map-collect | **Stream** | Tách biểu diễn và thực thi, dễ bảo trì |
| Dữ liệu nhỏ (< 10k), đọc dễ ưu tiên | **Stream** | Overhead không đáng kể |
| Cần short-circuit (findFirst, anyMatch) | **Stream** | Dừng sớm tự động |
| I/O hoặc blocking trong vòng lặp | **Vòng for + virtual thread** | Stream không quản lý blocking tốt |

### Ví dụ đời thực: xử lý 5 triệu hóa đơn/ngày
Dịch vụ hóa đơn xử lý 5 triệu hóa đơn/ngày (~58 hóa đơn/giây trung bình, cao điểm 500/giây). Ban đầu équipe dùng {{stream().collect(Collectors.toList())}} để đọc toàn bộ file CSV vào danh sách rồi xử lý — bộ nhớ tăng liên tục, p99 latency lên 2 giây ở cao điểm. Điều tra: collect tạo danh sách 5 triệu object, giữ heap trong vòng xử lý.

Sửa: xử lý stream dần dần (lazy), không collect toàn bộ vào bộ nhớ; phần tính toán số học (tổng tiền, đếm) dùng vòng for trên mảng primitive; phần báo cáo dùng stream + groupingBy. Kết quả: CPU giảm 40%, p99 ổn định dưới 200 ms. Bài học: stream cho báo cáo, vòng for cho hot path, đừng collect dữ liệu khổng lồ vào bộ nhớ khi không cần.

> Senior tip: viết stream trước cho rõ ràng; nếu profiler/JMH chỉ ra bottleneck trong hot path, mới chuyển sang vòng for. Luôn đo trên dữ liệu production-like (kích thước thực, phân bố, boxing), không đo trên 10 phần tử.

### Liên hệ phỏng vấn
Interviewer hỏi: groupingBy/partitioningBy/teeing dùng khi nào và kết hợp như thế nào, teeing chỉ nhận bao nhiêu collector, antipattern stream nào tốn bộ nhớ nhất, boxing làm chậm stream như thế nào, vòng for nhanh hơn stream bao nhiêu trên mảng primitive, khi nào chọn for thay cho stream, collect danh sách triệu dòng bị gì. Bài tập 1 bắt bạn viết báo cáo nợ hóa đơn bằng groupingBy + partitioningBy + teeing; bài tập 2 viết vòng for tính tổng tiền hợp lệ trên mảng primitive.`,
  exercises: [
    {
      title: 'Báo cáo nợ hóa đơn: groupingBy + partitioningBy + teeing',
      prompt: `Cho {{record Invoice(String id, String customer, long amountCents, boolean overdue)}} và {{record AgingStats(long invoices, long totalCents, long maxCents)}}. Viết {{InvoiceAging.report(List<Invoice>)}} trả về {{Map<String, Map<Boolean, AgingStats>>}}: khách hàng → (đơn nợ hay không → stats).
- Dùng **một stream**, Collectors: {{groupingBy}} khách hàng, {{partitioningBy}} theo overdue, {{teeing}} để tính 3 chỉ số (số đơn, tổng tiền, đơn lớn nhất) trong một lượt duyệt.
- {{maxCents}} là đơn lớn nhất trong nhóm (0 nếu nhóm rỗng).
- {{partitioningBy}} phải làm cho cả hai key {{true}} và {{false}} luôn có mặt trong map, kể cả khi nhóm rỗng.
- Danh sách rỗng → map rỗng.`,
      starter: `record Invoice(String id, String customer, long amountCents, boolean overdue) {}

record AgingStats(long invoices, long totalCents, long maxCents) {}

class InvoiceAging {
    static Map<String, Map<Boolean, AgingStats>> report(List<Invoice> invoices) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Invoice inv(String id, String c, long amt, boolean overdue) {
        return new Invoice(id, c, amt, overdue);
    }
    public static void main(String[] args) {
        check("danh sach rong", () -> {
            Map<String, Map<Boolean, AgingStats>> r = InvoiceAging.report(List.of());
            eq(true, r.isEmpty());
        });
        check("mot hoa don no", () -> {
            Map<String, Map<Boolean, AgingStats>> r = InvoiceAging.report(List.of(inv("H001", "KH001", 100_000, true)));
            AgingStats s = r.get("KH001").get(true);
            eq(1L, s.invoices()); eq(100_000L, s.totalCents()); eq(100_000L, s.maxCents());
            eq(0L, r.get("KH001").get(false).invoices());
        });
        check("mot hoa don khong no", () -> {
            Map<String, Map<Boolean, AgingStats>> r = InvoiceAging.report(List.of(inv("H001", "KH001", 100_000, false)));
            eq(0L, r.get("KH001").get(true).invoices());
            AgingStats s = r.get("KH001").get(false);
            eq(1L, s.invoices()); eq(100_000L, s.totalCents());
        });
        check("ca hai key luon co mat", () -> {
            Map<String, Map<Boolean, AgingStats>> r = InvoiceAging.report(List.of(inv("H001", "KH001", 100_000, true)));
            eq(true, r.get("KH001").containsKey(true));
            eq(true, r.get("KH001").containsKey(false));
        });
        check("nhieu hoa don cung khach gom nhom", () -> {
            Map<String, Map<Boolean, AgingStats>> r = InvoiceAging.report(List.of(
                inv("H001", "KH001", 100_000, true), inv("H002", "KH001", 250_000, false), inv("H003", "KH001", 50_000, true)));
            AgingStats no = r.get("KH001").get(true);
            eq(2L, no.invoices()); eq(150_000L, no.totalCents()); eq(100_000L, no.maxCents());
            AgingStats khongNo = r.get("KH001").get(false);
            eq(1L, khongNo.invoices()); eq(250_000L, khongNo.totalCents());
        });
        check("khach khac nhau tach map", () -> {
            Map<String, Map<Boolean, AgingStats>> r = InvoiceAging.report(List.of(
                inv("H001", "KH001", 100_000, true), inv("H002", "KH002", 200_000, false)));
            eq(2, r.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Invoice(String id, String customer, long amountCents, boolean overdue) {}

record AgingStats(long invoices, long totalCents, long maxCents) {}

class InvoiceAging {
    static Map<String, Map<Boolean, AgingStats>> report(List<Invoice> invoices) {
        return invoices.stream().collect(Collectors.groupingBy(
            Invoice::customer,
            Collectors.partitioningBy(
                Invoice::overdue,
                Collectors.teeing(
                    Collectors.teeing(
                        Collectors.counting(),
                        Collectors.summingLong(Invoice::amountCents),
                        (cnt, sum) -> new long[] { cnt, sum }),
                    Collectors.maxBy(Comparator.comparingLong(Invoice::amountCents)),
                    (pair, max) -> new AgingStats(pair[0], pair[1], max.map(Invoice::amountCents).orElse(0L))
                )
            )
        ));
    }
}`,
      hints: [
        'Teeing chi nhan 2 collector, nen 3 chi so phai long: teeing(teeing(counting(), summingLong(), (cnt,sum) -> ...), maxBy(), merger).',
        'maxBy tra Optional, lay gia tri hoac 0 neu rong.',
        'partitioningBy tu sinh ca hai key true va false.',
      ],
      explain: `Kết hợp groupingBy + partitioningBy + teeing cho báo cáo đa chiều **một lượt duyệt**, không tạo danh sách trung gian.
- Cấp 1 nhóm theo khách hàng.
- Cấp 2 partition theo overdue, cả hai key true/false luôn có mặt (partitioningBy tự khởi tạo).
- Cấp 3: teering lồng để gộp 3 chỉ số (counting, summingLong, maxBy) trong một lượt duyệt. Vì teering chỉ nhận 2 collector, ta lồng teering(counting(), summingLong(), ...) làm collector đầu, rồi maxBy làm collector thứ hai.
- maxBy trả Optional<Order>, lấy amountCents hoặc 0 nếu nhóm rỗng.
- Bộ nhớ O(số khách × 2), không tạo List trung gian.

Lỗi hay gặp:
- Gọi teering ba collector trực tiếp (không compile được; phải lồng).
- Quên maxBy trả Optional → unbox lỗi khi nhóm rỗng.
- Dùng groupingBy thay partitioningBy → nhóm rỗng sẽ mất key, phải dùng getOrDefault.`,
    },
    {
      title: 'Tinh tong tien hop le: vong for tren mang primitive',
      prompt: `Viết {{HotPath.sumValidCents(long[] amounts, boolean[] valid)}} trả về tổng các số tiền có cờ hợp lệ (amounts[i] chỉ được cộng khi valid[i] là true).
- **Bắt buộc dùng vòng for thuần**, không dùng Stream.
- Tối ưu: mảng primitive, biến cục bộ long, không boxing, không tạo object phụ.
- Method static, trả về long (0 nếu mảng rỗng hoặc không có phần tử hợp lệ).`,
      starter: `class HotPath {
    static long sumValidCents(long[] amounts, boolean[] valid) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("mang rong", () -> eq(0L, HotPath.sumValidCents(new long[]{}, new boolean[]{})));
        check("tat ca hop le", () -> eq(60L, HotPath.sumValidCents(new long[]{10, 20, 30}, new boolean[]{true, true, true})));
        check("mot phan hop le", () -> eq(20L, HotPath.sumValidCents(new long[]{10, 20, 30}, new boolean[]{false, true, false})));
        check("khong nao hop le", () -> eq(0L, HotPath.sumValidCents(new long[]{10, 20, 30}, new boolean[]{false, false, false})));
        check("mang lon ket qua chinh xac", () -> {
            long[] amounts = new long[100_000];
            boolean[] valid = new boolean[100_000];
            long expected = 0;
            for (int i = 0; i < amounts.length; i++) {
                amounts[i] = i + 1;
                valid[i] = i % 2 == 0;
                if (valid[i]) expected += amounts[i];
            }
            eq(expected, HotPath.sumValidCents(amounts, valid));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class HotPath {
    static long sumValidCents(long[] amounts, boolean[] valid) {
        long sum = 0;
        for (int i = 0; i < amounts.length; i++) {
            if (valid[i]) sum += amounts[i];
        }
        return sum;
    }
}`,
      hints: [
        'Khoi tao sum = 0, duyet chi muc tu 0 den lengths - 1.',
        'Chi cong amounts[i] khi valid[i] la true.',
        'Mang primitive long[] va bien co loc long sum: khong boxing, khong tao object.',
      ],
      explain: `Đây là ví dụ hot path nơi vòng for thuần thắng stream hẳn:
- Không boxing: long[] primitive, biến sum primitive long.
- Không object trung gian: không Spliterator, không Sink, không lambda.
- Một lượt duyệt, early exit không áp dụng (phải cộng tất cả phần tử hợp lệ), nhưng vòng for ngắn gọn, dễ đọc, JIT tối ưu tốt (loop unrolling, SIMD).
- Nếu dùng Stream<Long>.boxed() thì mỗi phần tử tạo object Long, mỗi phép cộng unbox-add-box lại, chậm hơn 3-10x trên mảng lớn.

Khi nào dùng for mảng primitive: tính toán số học đơn giản (tổng, đếm, max, min) trên dữ liệu primitive lớn, gọi rất thường xuyên. Khi nào dùng Stream: logic phức tạp, cần báo cáo tổng hợp, dữ liệu đã là object, không phải hot path.`,
    },
  ],
  check: [
    {
      q: 'Teeing(c1, c2, merger) chỉ nhận bao nhiêu collector?',
      options: ['1', '2', '3', 'Không giới hạn'],
      answer: 1,
      explain: 'teering(c1, c2, merger) chỉ nhận 2 collector. Ba chỉ số trở lên phải lồng teering (collector thứ 3 bọc trong teering ngoài) hoặc dùng collectingAndThen/custom collector.',
    },
    {
      q: 'partitioningBy so với groupingBy theo predicate có điểm phải biết gì?',
      options: ['Nhanh hơn', 'Chỉ chia được 3 nhóm', 'Luôn có cả key true và false trong map', 'Trả về List'],
      answer: 2,
      explain: 'partitioningBy chứa cả hai khóa Boolean; nhóm không có phần tử vẫn có value (danh sách rỗng hoặc 0 khi counting), nên không cần getOrDefault. Nó chỉ chia được đúng 2 nhóm, không phải 3.',
    },
    {
      q: 'Stream<Integer> chậm hơn vòng for trên mảng int[] vì sao?',
      options: ['Boxing và object trung gian', 'Vòng for không được phép', 'Stream dùng double', 'Vòng for bị tràn số'],
      answer: 0,
      explain: 'Stream<Integer> box mỗi int thành object Integer, mỗi phép cộng unbox → add → box lại, plus object trung gian (Spliterator, Sink). Vòng for trên int[]: không boxing, không object, biến cục bộ trong register, JIT vectorize.',
    },
    {
      q: 'collect(Collectors.toList()) trên 5 triệu dòng có thể gây gì?',
      options: ['Chạy nhanh hơn vòng for', 'Bộ nhớ O(n), có thể hết heap', 'Tự động sắp xếp', 'Không có ảnh hưởng'],
      answer: 1,
      explain: 'collect(toList()) tạo danh sách giữ toàn bộ 5 triệu object trong heap, bộ nhớ O(n), có thể hết heap hoặc làm GC thường xuyên. Nếu chỉ cần đọc, hãy xử lý stream dần dần (lazy) hoặc dùng Stream.toList(); nếu chỉ cần tổng/đếm, dùng vòng for trên primitive.',
    },
  ],
  related: ['modern-001', 'modern-011'],
  tags: ['Stream', 'Collectors', 'groupingBy', 'partitioningBy', 'teeing', 'performance', 'vong for'],
},
{
  id: 'lesson-modern-014',
  track: 'modern',
  order: 14,
  title: 'Kết quả nghiệp vụ bằng sealed interface thay cho exception: thiết kế API không ném lỗi',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô hình hoá kết quả nghiệp vụ thành kiểu dữ liệu có hữu hạn biến thể',
    'Dùng pattern matching exhaustive để xử lý mọi trường hợp tại compile-time',
    'Phân biệt lỗi kỹ thuật (exception) với kết quả nghiệp vụ (Result)',
  ],
  body: `**Tóm tắt:** Exception nên dành cho lỗi kỹ thuật không mong đợi; kết quả nghiệp vụ có hữu hạn khả năng (thành công, từ chối, cần retry) nên là giá trị trả về kiểu sealed interface, để compiler bắt buộc xử lý hết.

### Quyết định Result hay Exception

~~~flow
title: Chon Result hay Exception
loi[Loi xay ra] -> kieu{Loai loi?}
kieu -> tech[Loi ky thuat: IO, DB, bug] -> ex[Exception: stack trace, log]
kieu -> biz[Loi nghiep vu: het hang, du lieu sai] -> res[Sealed Result: exhaustive, caller xu ly]
~~~

### Vì sao không ném exception cho mọi trường hợp
Exception làm gián đoạn luồng điều khiển và tốn chi phí stack trace. Khi kết quả nghiệp vụ là một trong vài khả năng đã biết (ví dụ thanh toán: thành công, số dư không đủ, thẻ hết hạn), dùng exception là lạm dụng: caller phải catch, và compiler không nhắc nhở thiếu nhánh.

### Sealed interface + record
~~~java
public sealed interface PaymentResult permits Success, InsufficientFunds, CardExpired {}
public record Success(String txnId, long amount) implements PaymentResult {}
public record InsufficientFunds(long balance, long required) implements PaymentResult {}
public record CardExpired(LocalDate expiry) implements PaymentResult {}
~~~
Sealed interface giới hạn tập con; record tự sinh equals/hashCode/toString. Pattern matching switch (Java 21) phải xử lý mọi permit, nếu thiếu compiler báo lỗi.

### Xử lý exhaustive
~~~java
String msg = switch (result) {
  case Success s -> "OK " + s.txnId();
  case InsufficientFunds i -> "Thiếu " + (i.required() - i.balance());
  case CardExpired c -> "Hết hạn " + c.expiry();
};
~~~
Thêm một permit mới (ví dụ FraudBlocked) khiến mọi switch phải cập nhật, an toàn refactor.

### Lỗi hay gặp
- Trả null thay vì Result: caller quên null-check.
- Dùng exception cho nhánh thường gặp (ví dụ NotFoundException) rồi catch ở controller: làm luồng chính khó đọc.
- Sealed interface không khai báo permits đầy đủ: mất exhaustiveness.
- Pattern matching switch thiếu default khi interface không sealed: compiler không bắt buộc.

### Ví dụ đời thực
Dịch vụ thanh toán xử lý 10 triệu giao dịch/ngày. Trước: ném PaymentDeclinedException cho mỗi từ chối, CPU tốn stack trace. Sau: trả PaymentResult, controller map Success→200, InsufficientFunds→402, CardExpired→400. Latency p99 giảm 15%, log lỗi kỹ thuật sạch.

### So sánh với exception
Exception phù hợp cho lỗi kỹ thuật không mong đợi (IO, DB). Result phù hợp cho kết quả nghiệp vụ có hữu hạn khả năng. Kết hợp cả hai: service trả Result, adapter ném exception khi hạ tầng lỗi.

### Liên hệ phỏng vấn
Interviewer hay hỏi: khi nào dùng Result thay vì exception, làm sao đảm bảo exhaustiveness, và chi phí stack trace. Trả lời: Result cho nhánh nghiệp vụ đã biết, exception cho lỗi hạ tầng; sealed + pattern matching giúp compiler kiểm tra.

### Trả lời mẫu khi phỏng vấn
Tôi phân biệt lỗi kỹ thuật và kết quả nghiệp vụ. Lỗi kỹ thuật (IO, DB timeout) ném exception và xử lý ở biên. Kết quả nghiệp vụ có hữu hạn khả năng thì là giá trị trả về sealed interface, để compiler bắt buộc xử lý hết và tránh catch lạm dụng. Pattern matching switch Java 21 cho code rõ ràng và an toàn khi thêm nhánh.

> Senior tip: Sealed + record biến "kết quả" thành dữ liệu, giúp test dễ và log có cấu trúc; exception chỉ cho những gì thật sự bất ngờ.`,
  exercises: [
    {
      title: 'Map PaymentResult sang HTTP status',
      prompt: 'Viết hàm {{toStatus(PaymentResult)}} trả về mã HTTP: Success→200, InsufficientFunds→402, CardExpired→400. Dùng {{instanceof}} pattern (Java 16+).',
      starter: 'sealed interface PaymentResult permits Success, InsufficientFunds, CardExpired {}\nrecord Success(String txnId) implements PaymentResult {}\nrecord InsufficientFunds() implements PaymentResult {}\nrecord CardExpired() implements PaymentResult {}\n\nclass Mapper {\n    static int toStatus(PaymentResult r) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed=0,total=0;\n    static void check(String n, boolean ok){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n);}\n    public static void main(String[] a){\n        check("success", Mapper.toStatus(new Success("x"))==200);\n        check("funds", Mapper.toStatus(new InsufficientFunds())==402);\n        check("card", Mapper.toStatus(new CardExpired())==400);\n        System.out.println("RESULT "+passed+"/"+total);\n    }\n}',
      reference: 'sealed interface PaymentResult permits Success, InsufficientFunds, CardExpired {}\nrecord Success(String txnId) implements PaymentResult {}\nrecord InsufficientFunds() implements PaymentResult {}\nrecord CardExpired() implements PaymentResult {}\n\nclass Mapper {\n    static int toStatus(PaymentResult r) {\n        if (r instanceof Success) return 200;\n        if (r instanceof InsufficientFunds) return 402;\n        if (r instanceof CardExpired) return 400;\n        throw new IllegalArgumentException("unknown: " + r);\n    }\n}',
      hints: ['Dùng instanceof pattern: {{if (r instanceof Success)}}.',
        'Sealed interface đảm bảo chỉ có 3 subtype, nên 3 nhánh instanceof đã đủ exhaustive.'],
      explain: '{{instanceof}} pattern (Java 16+) kiểm tra kiểu; với sealed interface, compiler biết danh sách subtype nhưng bản thân instanceof không yêu cầu exhaustive. Khi thêm permit mới, các nhánh instanceof sẽ thiếu case mới — nên cân nhắc dùng switch pattern (Java 21) khi cần exhaustiveness tại compile-time.',
    },
  ],
  check: [
    { q: 'Khi nào nên dùng exception thay vì Result?', options: ['Mọi lỗi nghiệp vụ', 'Lỗi kỹ thuật không mong đợi', 'Kết quả có hữu hạn khả năng', 'Trả về cho client'], answer: 1, explain: 'Exception cho lỗi kỹ thuật; Result cho kết quả nghiệp vụ hữu hạn.' },
    { q: 'Sealed interface giúp gì?', options: ['Tăng tốc runtime', 'Giới hạn tập con, exhaustiveness compile-time', 'Tự sinh equals', 'Cho phép null'], answer: 1, explain: 'Sealed giới hạn permit; compiler kiểm tra switch đầy đủ.' },
  ],
  related: ['modern-003', 'modern-008'],
  tags: ['sealed', 'record', 'pattern matching', 'Result'],
},
{
  id: 'lesson-modern-015',
  track: 'modern',
  order: 15,
  title: 'Stream nâng cao: custom collector, parallel stream và khi nào stream chậm hơn vòng for',
  level: 'senior',
  minutes: 30,
  goals: [
    'Viết collector tùy chỉnh bằng Collector.of',
    'Hiểu chi phí của parallel stream và khi nào không nên dùng',
    'Đo lường để quyết định stream vs vòng for',
  ],
  body: `**Tóm tắt:** Stream tiện cho pipeline declarative nhưng có chi phí boxing/object; parallel stream chỉ nhanh khi dữ liệu lớn và thao tác độc lập; đo trước khi tối ưu.

### Custom collector
Collector.of(supplier, accumulator, combiner, finisher) cho phép gom dữ liệu theo logic riêng mà không cần tạo class implements Collector. Mỗi tham số là một hàm:
- **supplier**: tạo container rỗng (mỗi luồng parallel một cái).
- **accumulator**: nhét một phần tử vào container.
- **combiner**: gộp hai container từ hai luồng.
- **finisher**: biến container thành kết quả cuối (thường là identity).
- **characteristics** (tuỳ chọn): gợi ý cho stream tối ưu, ví dụ {{IDENTITY_FINISH}} khi finisher không làm gì.

Ví dụ gom thành {{Map<Long, String>}} từ stream of {{Person(id, name)}}:
~~~java
Collector.of(
  HashMap::new,                           // supplier
  (m, p) -> m.put(p.id(), p.name()),      // accumulator
  (m1, m2) -> { m1.putAll(m2); return m1; }, // combiner
  m -> m                                  // finisher (identity)
);
~~~
Combiner cần merge hai map partial; finisher có thể identity nếu container chính là kết quả.

Sơ đồ vòng đời collector từ tạo container đến gộp và hoàn thành:

~~~flow
title: Custom collector: container rong, them phan tu, gop, ket qua
supplier[Tao container rong] -> accum[Them phan tu (moi luong)]
supplier -> sup2[Tao container rong (luong khac)]
sup2 -> accum2[Them phan tu (luong khac)]
accum -> combiner[Gop hai container (parallel)]
accum2 -> combiner
combiner -> finisher[Ket qua cuoi]
~~~

### Parallel stream
{{parallelStream()}} chia dữ liệu thành nhiều chunk qua {{Spliterator}}, xử lý các chunk trên {{ForkJoinPool.commonPool()}} rồi gộp kết quả bằng combiner. Pool này **dùng chung cho cả JVM** (kể cả {{CompletableFuture.supplyAsync}} không truyền executor). Số worker mặc định là số CPU khả dụng trừ một.

Parallel **chỉ nhanh** khi đủ cả ba điều kiện:
1. Dữ liệu lớn (thường > 100k phần tử) để bù chi phí chia/gộp.
2. Thao tác **CPU-bound độc lập** (không block, không state chia sẻ).
3. Nguồn **chia tốt**: {{ArrayList}}, mảng, {{IntStream.range}}. {{LinkedList}}, {{Stream.iterate}}, {{Stream.generate}} chia kém.

Không dùng parallel khi: tác vụ block (DB, HTTP, file I/O) — vài worker bị treo làm nghẽn pool chung; nguồn chia kém; có state chia sẻ (ví dụ {{forEach(list::add)}} vào {{ArrayList}} thường — mất phần tử hoặc exception ngẫu nhiên).

### Khi stream chậm hơn vòng for
- **Boxing**: {{Stream<Integer>}} box mỗi {{int}} thành object {{Integer}}, mỗi phép cộng unbox → add → box lại.
- **Object trung gian**: {{Spliterator}}, {{Sink}}, lambda wrapper — mỗi phần tử tạo thêm object rác, ép GC.
- **Short-circuit khó**: {{findFirst}} trên parallel vẫn phải đồng bộ giữa các luồng để đảm bảo encounter order.
- Vòng for trên {{int[]}}: không boxing, không object trung gian, biến cục bộ trong register, JIT vectorize (SIMD) và loop unrolling.

Khi nào chọn vòng for: tính toán số học đơn giản (tổng, đếm, max, min) trên dữ liệu primitive lớn, gọi rất thường xuyên (hot path). Khi nào chọn Stream: logic phức tạp, cần báo cáo tổng hợp, dữ liệu đã là object, không phải hot path.

### Đo lường
Dùng **JMH** (Java Microbenchmark Harness) để đo throughput/latency. Không đoán bằng {{System.nanoTime()}} trong {{main}} — JIT tối ưu hoá code benchmark làm kết quả sai. Microbenchmark đúng cần: warm-up iterations, measurement iterations, tránh dead code elimination (dùng {{Blackhole}}), chạy trên JVM ổn định (tắt tiered compilation nếu cần).

### Ví dụ đời thực
Pipeline xử lý 5 triệu dòng log: stream sequential mất 2s; parallel với nguồn {{ArrayList}} và map stateless giảm còn 0.7s. Nhưng khi thêm {{synchronized}} counter, parallel chậm hơn sequential 3x do tranh chấp lock. Team đo bằng JMH mới biết nên chuyển sang {{LongAdder}} hoặc bỏ parallel.

### Liên hệ phỏng vấn
Interviewer hay hỏi: khi nào stream chậm, parallel stream có luôn nhanh không, cách đo. Trả lời: boxing và object trung gian; parallel chỉ nhanh khi dữ liệu lớn và thao tác độc lập; đo bằng JMH.

### Trả lời mẫu khi phỏng vấn
Tôi dùng stream cho pipeline rõ ràng; với dữ liệu lớn và thao tác độc lập thì parallel stream có thể nhanh, nhưng phải đo bằng JMH. Tránh boxing bằng {{IntStream}}/{{LongStream}}; tránh state chia sẻ. Nếu chỉ cần tổng/đếm đơn giản, vòng for trên primitive thường nhanh hơn.

> Senior tip: Đo bằng JMH trước khi đổi; micro-optimization không có số liệu là đoán mò.`,
  exercises: [
    {
      title: 'Collector gom tên theo id',
      prompt: 'Viết collector trả Map<Long,String> từ stream of Person(id,name) bằng Collector.of.',
      starter: 'record Person(long id, String name) {}\n\nclass CollectorUtil {\n    static java.util.stream.Collector<Person, ?, java.util.Map<Long,String>> toIdNameMap() {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed=0,total=0;\n    static void check(String n, boolean ok){total++; if(ok){passed++;System.out.println("PASS "+n);}else System.out.println("FAIL "+n);}\n    public static void main(String[] a){\n        var list = java.util.List.of(new Person(1,"A"), new Person(2,"B"));\n        var m = list.stream().collect(CollectorUtil.toIdNameMap());\n        check("size", m.size()==2);\n        check("value", "A".equals(m.get(1L)));\n        var m2 = java.util.List.of(new Person(1,"A"), new Person(2,"B"), new Person(3,"C")).stream().collect(CollectorUtil.toIdNameMap());\n        check("three elements", m2.size()==3 && "C".equals(m2.get(3L)));\n        System.out.println("RESULT "+passed+"/"+total);\n    }\n}',
      reference: 'record Person(long id, String name) {}\n\nclass CollectorUtil {\n    static java.util.stream.Collector<Person, ?, java.util.Map<Long,String>> toIdNameMap() {\n        return java.util.stream.Collector.of(\n            () -> new java.util.HashMap<Long, String>(),\n            (m, p) -> m.put(p.id(), p.name()),\n            (m1, m2) -> { m1.putAll(m2); return m1; },\n            m -> m\n        );\n    }\n}',
      hints: ['Collector.of(supplier, accumulator, combiner, finisher).'],
      explain: 'Combiner cần merge hai map partial; finisher có thể identity.',
    },
  ],
  check: [
    { q: 'Parallel stream nhanh khi nào?', options: ['Luôn luôn', 'Dữ liệu lớn và thao tác độc lập', 'Nguồn là LinkedList', 'Có state chia sẻ'], answer: 1, explain: 'Cần dữ liệu lớn, thao tác CPU-bound độc lập, nguồn chia được.' },
    { q: 'Vì sao Stream<Integer> chậm hơn vòng for int[]?', options: ['Boxing và object trung gian', 'Vòng for bị cấm', 'Stream dùng double', 'Tràn số'], answer: 0, explain: 'Boxing và object trung gian.' },
  ],
  related: ['modern-001', 'modern-006'],
  tags: ['Stream', 'parallel', 'Collector', 'performance'],
},
{
  id: 'lesson-modern-016',
  track: 'modern',
  order: 16,
  title: 'Tích luỹ nhiều lỗi validation bằng sealed Result: fail-fast so với accumulate',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô hình hoá kết quả kiểm tra dữ liệu bằng sealed interface Valid/Invalid thay vì ném exception',
    'Phân biệt fail-fast (flatMap dừng ở lỗi đầu) và accumulate (combine gộp mọi lỗi của các field độc lập)',
    'Viết được combinator {{combine}} và biết khi nào dùng accumulate, khi nào buộc dùng fail-fast',
  ],
  body: `**Tóm tắt:** Khi kiểm tra dữ liệu đầu vào (form đăng ký, request API), có hai cách trả kết quả. **Fail-fast** — dừng ngay ở lỗi đầu tiên (dùng {{flatMap}} nối các bước hoặc ném exception). **Accumulate** — chạy hết mọi bước rồi gộp **tất cả** lỗi lại (dùng sealed Result và một hàm {{combine}}). Người dùng thích accumulate vì thấy hết lỗi trong một lần; nhưng khi bước sau **phụ thuộc** dữ liệu của bước trước thì buộc phải fail-fast. Bài này mô hình hoá cả hai bằng sealed interface + record và viết combinator {{combine}} cho accumulate.

### Vì sao fail-fast làm mất thông tin
Giả sử form đăng ký có ba trường: email, mật khẩu, tuổi. Nếu validate theo kiểu ném exception hoặc {{flatMap}}, hàm dừng ở lỗi "email sai" và **không** kiểm tra mật khẩu, tuổi. Người dùng sửa email, bấm gửi lại, mới biết mật khẩu yếu — phải gửi ba lần mới xong. Với 50.000 lượt đăng ký mỗi ngày, mỗi lượt ba lần submit làm tăng tải hệ thống và giảm tỉ lệ chuyển đổi. Vấn đề ở đây không phải hiệu năng mà là **trải nghiệm**: ta đã bỏ phí công kiểm tra các trường còn lại.

### Sealed Valid/Invalid
Mô hình hoá kết quả kiểm tra bằng sealed interface (chỉ hai subtype, compiler biết hết):
~~~java
sealed interface Check<T> permits Valid, Invalid {}
record Valid<T>(T value) implements Check<T> {}
record Invalid<T>(java.util.List<String> errors) implements Check<T> {}
~~~
- {{Valid}} mang giá trị đã kiểm tra; {{Invalid}} mang **danh sách** lỗi (không phải một lỗi).
- Không ném exception: caller buộc phải xử lý cả hai nhánh, compiler nhắc nếu thiếu.

### Accumulate bằng combine
{{combine}} nhận hai {{Check}} và một hàm gộp: nếu **cả hai** {{Valid}} thì áp dụng hàm gộp; nếu **có bất kỳ** {{Invalid}} thì gộp mọi lỗi lại:
~~~java
static <A, B, C> Check<C> combine(Check<A> a, Check<B> b, BiFunction<A, B, C> merger) {
    java.util.List<String> errs = new java.util.ArrayList<>();
    if (a instanceof Invalid<?> ia) errs.addAll(ia.errors());
    if (b instanceof Invalid<?> ib) errs.addAll(ib.errors());
    if (!errs.isEmpty()) return new Invalid<>(errs);   // gộp TẤT CẢ lỗi
    return new Valid<>(merger.apply(((Valid<A>) a).value(), ((Valid<B>) b).value()));
}
~~~
- {{instanceof}} pattern (Java 16+) vừa kiểm tra kiểu vừa gán biến {{ia}}, {{ib}}.
- {{errs}} khác rỗng thì trả {{Invalid}} chứa toàn bộ lỗi; ngược lại mới tính giá trị.
- Đây là kiểu **applicative** (ghép hai giá trị độc lập), khác {{flatMap}} (kiểu monad) ở chỗ flatMap phải chạy tuần tự vì bước sau cần kết quả bước trước.

### flatMap so với combine
| Tiêu chí | flatMap (fail-fast) | combine (accumulate) |
|---|---|---|
| Khi nào dừng | Lỗi đầu tiên | Chạy hết, gộp mọi lỗi |
| Phụ thuộc dữ liệu | Có (bước sau cần bước trước) | Không (các bước độc lập) |
| Kết quả | Check<T> | Check<C> gộp nhiều Check |
| Dùng khi | Đọc DB, gọi API phụ thuộc | Validate nhiều field độc lập |

### Khi nào dùng cái nào
- Validate form, đăng ký: accumulate — các field độc lập, muốn báo hết lỗi một lần.
- Pipeline đọc DB rồi mới tính (cần id từ bước trước): fail-fast — không có id thì không chạy bước sau được.
- Thực tế hay trộn: dùng {{flatMap}} cho các bước phụ thuộc, và {{combine}} cho các nhóm field độc lập trong mỗi bước.

Sơ đồ quyết định combine hay flatMap:

~~~flow
title: Chon combine hay flatMap
buoc[Cac buoc kiem tra] -> dep{Doc lien quan nhau?}
dep -> flat[flatMap: dung loi dau]: co
dep -> ind{Field doc lap?}
ind -> comb[combine: gop tat ca loi]: co
ind -> flat2[flatMap: buoc sau can buoc truoc]: khong
~~~

### Ví dụ đời thực
Một trang checkout có sáu field. Trước đây backend ném {{MethodArgumentNotValidException}} cho lỗi đầu, client hiện một lỗi mỗi lần. Đo analytics: 40% người dùng bỏ form sau lần submit thứ hai. Sửa: gom tất cả lỗi field vào {{Invalid(List<String>)}} và trả HTTP 400 kèm mảng lỗi; client tô đỏ mọi field sai cùng lúc. Tỉ lệ hoàn tất tăng, số lần submit trung bình giảm từ 2,4 xuống 1,3. Lưu ý: lỗi kỹ thuật (DB timeout) vẫn ném exception, không nhét vào {{Invalid}}.

### Pitfall
- Nhét lỗi kỹ thuật vào {{Invalid}} làm mất stack trace; {{Invalid}} chỉ dành cho lỗi nghiệp vụ.
- Dùng {{List.of}} cho errors rồi {{addAll}} vào chính danh sách đó: {{List.of}} là immutable, phải tạo {{ArrayList}} mới.
- Quên rằng {{combine}} chạy mọi nhánh: nếu một field là điều kiện tiên quyết (có email mới kiểm tra domain) thì không dùng {{combine}} cho cặp đó.
- Dùng {{double}} cho tiền trong ví dụ; tiền thật dùng {{BigDecimal}}.

> Senior tip: accumulate là "applicative", fail-fast là "monad". Khi phỏng vấn hỏi "làm sao báo hết lỗi form trong một lần?", hãy trả lời: gom mọi {{Invalid}} bằng {{combine}}, không ném exception cho từng field.

### Liên hệ phỏng vấn
Interviewer hay hỏi: khác nhau giữa fail-fast và accumulate, khi nào dùng cái nào, {{combine}} khác {{flatMap}} ở đâu, vì sao {{Invalid}} nên mang danh sách lỗi, và lỗi kỹ thuật xử lý ra sao. Bài tập dưới đây (biên dịch Java 17) bắt bạn viết {{combine}} tích luỹ mọi lỗi và {{render}} một {{Check}} bằng instanceof pattern.`,
  exercises: [
    {
      title: 'combine: gộp hai Check và tích luỹ mọi lỗi',
      prompt: `Cho sealed interface {{Check<T>}} với {{Valid}} (chứa {{value}}) và {{Invalid}} (chứa {{List<String> errors}}). Viết method tĩnh {{Checker.combine}} nhận hai {{Check}} (kiểu {{A}} và {{B}}) và một hàm gộp {{BiFunction}}:
- Nếu cả hai {{Valid}}: trả {{Valid}} với {{merger.apply}} trên hai giá trị.
- Nếu chỉ một bên {{Invalid}}: trả {{Invalid}} giữ nguyên danh sách lỗi của bên đó.
- Nếu cả hai {{Invalid}}: trả {{Invalid}} gộp lỗi bên trái rồi bên phải (giữ đúng thứ tự).
Dùng {{instanceof}} pattern (Java 16+), không dùng switch pattern (Java 21).`,
      starter: `sealed interface Check<T> permits Valid, Invalid {}
record Valid<T>(T value) implements Check<T> {}
record Invalid<T>(java.util.List<String> errors) implements Check<T> {}

class Checker {
    static <A, B, C> Check<C> combine(Check<A> a, Check<B> b, java.util.function.BiFunction<A, B, C> merger) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("ca hai hop le -> gop gia tri", () -> {
            Check<String> r = Checker.combine(new Valid<String>("a"), new Valid<String>("b"), (x, y) -> x + y);
            eq("ab", ((Valid<String>) r).value());
        });
        check("ben trai loi -> giu loi ben trai", () -> {
            Check<String> r = Checker.combine(new Invalid<String>(java.util.List.of("email sai")), new Valid<String>("b"), (x, y) -> x + y);
            eq(java.util.List.of("email sai"), ((Invalid<String>) r).errors());
        });
        check("ben phai loi -> giu loi ben phai", () -> {
            Check<String> r = Checker.combine(new Valid<String>("a"), new Invalid<String>(java.util.List.of("mat khau yeu")), (x, y) -> x + y);
            eq(java.util.List.of("mat khau yeu"), ((Invalid<String>) r).errors());
        });
        check("ca hai loi -> gop TAT CA loi", () -> {
            Check<String> r = Checker.combine(new Invalid<String>(java.util.List.of("email sai")), new Invalid<String>(java.util.List.of("tuoi nho")), (x, y) -> x + y);
            eq(java.util.List.of("email sai", "tuoi nho"), ((Invalid<String>) r).errors());
        });
        check("ben trai 2 loi + ben phai 1 loi", () -> {
            Check<String> r = Checker.combine(new Invalid<String>(java.util.List.of("e1", "e2")), new Invalid<String>(java.util.List.of("e3")), (x, y) -> x + y);
            eq(java.util.List.of("e1", "e2", "e3"), ((Invalid<String>) r).errors());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface Check<T> permits Valid, Invalid {}
record Valid<T>(T value) implements Check<T> {}
record Invalid<T>(java.util.List<String> errors) implements Check<T> {}

class Checker {
    static <A, B, C> Check<C> combine(Check<A> a, Check<B> b, java.util.function.BiFunction<A, B, C> merger) {
        java.util.List<String> errs = new java.util.ArrayList<>();
        if (a instanceof Invalid<?> ia) errs.addAll(ia.errors());
        if (b instanceof Invalid<?> ib) errs.addAll(ib.errors());
        if (!errs.isEmpty()) return new Invalid<>(errs);
        Valid<A> va = (Valid<A>) a;
        Valid<B> vb = (Valid<B>) b;
        return new Valid<>(merger.apply(va.value(), vb.value()));
    }
}`,
      hints: [
        'Dùng {{instanceof}} pattern: {{if (a instanceof Invalid<?> ia)}} đã ép kiểu và có biến {{ia}}.',
        'Tạo một {{ArrayList}} mới rồi addAll lỗi của cả hai bên; nếu khác rỗng thì trả {{Invalid}}.',
        'Chỉ khi không có lỗi mới ép kiểu sang {{Valid}} và gọi {{merger.apply}}.',
      ],
      explain: `{{combine}} là kiểu applicative: nó ghép hai giá trị **độc lập** và tích luỹ lỗi của cả hai, khác {{flatMap}} (monad) vốn dừng ở lỗi đầu vì bước sau phụ thuộc bước trước. {{instanceof}} pattern (Java 16+) kiểm tra kiểu và gán biến đã ép kiểu, không cần cast thủ công; {{Invalid<?>}} vẫn trả {{List<String>}} vì kiểu lỗi không phụ thuộc tham số {{T}}.

Lỗi hay gặp: dùng {{List.of}} (immutable) rồi addAll vào nó sẽ ném {{UnsupportedOperationException}} — phải tạo {{ArrayList}} mới; quên gộp lỗi bên phải; hoặc dùng switch pattern (cần Java 21) trong khi bài compile Java 17.`,
    },
    {
      title: 'render: đổi Check thành thông báo',
      prompt: `Viết method tĩnh {{Checker.render(Check<String> c)}} trả về String:
- {{null}} → {{"NULL"}}
- {{Valid}} → {{"OK: " + value}}
- {{Invalid}} → {{"LOI: " + String.join("; ", errors)}}
Dùng {{instanceof}} pattern (Java 16+). Ném {{IllegalArgumentException}} cho loại chưa biết ở cuối.`,
      starter: `sealed interface Check<T> permits Valid, Invalid {}
record Valid<T>(T value) implements Check<T> {}
record Invalid<T>(java.util.List<String> errors) implements Check<T> {}

class Checker {
    static String render(Check<String> c) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("valid", () -> eq("OK: abc", Checker.render(new Valid<String>("abc"))));
        check("invalid nhieu loi", () -> eq("LOI: e1; e2", Checker.render(new Invalid<String>(java.util.List.of("e1", "e2")))));
        check("invalid rong", () -> eq("LOI: ", Checker.render(new Invalid<String>(java.util.List.of()))));
        check("null", () -> eq("NULL", Checker.render(null)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface Check<T> permits Valid, Invalid {}
record Valid<T>(T value) implements Check<T> {}
record Invalid<T>(java.util.List<String> errors) implements Check<T> {}

class Checker {
    static String render(Check<String> c) {
        if (c == null) return "NULL";
        if (c instanceof Valid<String> v) return "OK: " + v.value();
        if (c instanceof Invalid<String> i) return "LOI: " + String.join("; ", i.errors());
        throw new IllegalArgumentException("unknown: " + c);
    }
}`,
      hints: [
        'Kiểm tra {{null}} trước tiên, vì {{instanceof}} với null luôn trả false.',
        'Dùng {{instanceof}} pattern: {{if (c instanceof Valid<String> v)}} để lấy {{value}}.',
        '{{String.join("; ", errors)}} nối danh sách lỗi bằng dấu chấm phẩy.',
      ],
      explain: `{{instanceof}} pattern (Java 16+) vừa kiểm tra kiểu vừa tạo biến đã ép kiểu. Null phải kiểm tra đầu vì {{instanceof}} với null luôn false, nếu không {{render(null)}} sẽ rơi xuống nhánh cuối và ném {{IllegalArgumentException}} thay vì trả {{"NULL"}}. {{String.join}} nhận một {{Iterable}} và một delimiter, trả về chuỗi nối liền (danh sách rỗng cho chuỗi rỗng).

Lỗi hay gặp: quên xử lý null; dùng {{errors.toString()}} thay vì {{String.join}} (ra dạng "[e1, e2]"); dùng switch pattern (Java 21) trong khi bài compile Java 17.`,
    },
  ],
  check: [
    {
      q: '{{combine}} (accumulate) khác {{flatMap}} (fail-fast) ở điểm cốt lõi nào?',
      options: [
        'combine chạy nhanh hơn flatMap',
        'combine gộp lỗi của mọi bước độc lập, flatMap dừng ở lỗi đầu vì bước sau phụ thuộc bước trước',
        'combine chỉ dùng cho số, flatMap chỉ dùng cho chuỗi',
        'combine ném exception, flatMap không',
      ],
      answer: 1,
      explain: 'combine là applicative: các bước độc lập nên chạy hết và gộp mọi lỗi; flatMap là monad: bước sau cần kết quả bước trước nên phải dừng ở lỗi đầu. combine không hứa nhanh hơn; cả hai dùng được cho mọi kiểu; và không cái nào tự ném exception.',
    },
    {
      q: 'Khi nào nên dùng accumulate thay vì fail-fast?',
      options: [
        'Khi các bước phụ thuộc dữ liệu nhau',
        'Khi validate nhiều field độc lập và muốn báo hết lỗi một lần',
        'Khi đọc DB cần id từ bước trước',
        'Khi gặp lỗi kỹ thuật như timeout',
      ],
      answer: 1,
      explain: 'Accumulate hợp khi các bước độc lập (nhiều field form) và ta muốn gom hết lỗi. Các bước phụ thuộc (đọc DB rồi mới tính) buộc fail-fast; lỗi kỹ thuật nên ném exception chứ không nhét vào Invalid.',
    },
    {
      q: 'Vì sao không nên nhét lỗi kỹ thuật (DB timeout) vào {{Invalid}}?',
      options: [
        'Vì Invalid không chứa được chuỗi',
        'Vì làm mất stack trace và lẫn lộn lỗi nghiệp vụ với lỗi hệ thống',
        'Vì Invalid chỉ chạy trên Java 21',
        'Vì compiler không cho phép',
      ],
      answer: 1,
      explain: 'Invalid dành cho lỗi nghiệp vụ caller phải xử lý; lỗi kỹ thuật cần exception để có stack trace và được log/monitor đúng chỗ. Invalid chứa được chuỗi, chạy trên Java 17, và compiler không cấm — nhưng trộn hai loại lỗi làm debug khó và che mất sự cố thật.',
    },
  ],
  related: ['modern-003', 'modern-010'],
  tags: ['sealed', 'record', 'Result', 'validation', 'pattern matching'],
},
{
  id: 'lesson-modern-017',
  track: 'modern',
  order: 17,
  title: 'reduce so với collect: associative, identity, groupingByConcurrent và khi stream chậm hơn for',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt {{reduce}} (gom bất biến) và {{collect}} (gom vào container mutable), vì sao accumulator của reduce phải associative và có identity',
    'Nhận ra accumulator không associative (trừ, nối chuỗi có dấu phân cách) cho kết quả SAI khi chạy parallel, không chỉ chậm',
    'Dùng {{groupingByConcurrent}} đúng cách và biết khi nào parallel stream chậm hơn vòng for',
  ],
  body: `**Tóm tắt:** Stream có hai cách "gom" dữ liệu. {{reduce}} kết hợp các phần tử thành **một giá trị** theo một phép gộp; để đúng khi chạy song song, phép gộp phải **associative** (đặt lại dấu ngoặc không đổi kết quả) và có **identity** (phần tử trung tính). {{collect}} gom vào một **container mutable** (list, map). {{groupingByConcurrent}} trả về {{ConcurrentMap}} để ghi an toàn khi parallel. Parallel stream chỉ nhanh khi dữ liệu lớn và thao tác độc lập; với tác vụ đơn giản trên primitive, vòng for thường còn nhanh hơn.

### reduce: identity cộng accumulator associative
{{reduce(identity, accumulator)}} bắt đầu từ {{identity}} rồi gộp từng phần tử. Hai điều kiện bắt buộc:
- **identity** là giá trị trung tính: {{identity op x = x}}. Cộng có identity 0, nhân có identity 1.
- **associative**: {{op(op(a, b), c) = op(a, op(b, c))}}. Cộng, nhân, {{min}}, {{max}} associative; trừ, chia, nối chuỗi có dấu phân cách **không** associative.

~~~java
int sum = Stream.of(1, 2, 3, 4).reduce(0, Integer::sum);          // 10
int max = Stream.of(3, 9, 5).reduce(Integer.MIN_VALUE, Math::max); // 9
~~~

### Vì sao không associative thì SAI khi parallel
Parallel chia nguồn thành nhiều phần, mỗi phần {{reduce}} riêng, rồi gộp các partial. Với phép trừ, dãy [10, 3, 2] chia thành [10] và [3, 2]: [10] = 10, [3, 2] = 3 - 2 = 1, gộp 10 - 1 = 9. Nhưng tuần tự là ((10 - 3) - 2) = 5. Cùng dữ liệu, hai kết quả khác nhau — đây là **sai**, không phải chậm. Với nối chuỗi có dấu phân cách cũng vậy: {{("a" + "b") + "c"}} khác {{("a") + ("b" + "c")}} khi có separator ở giữa.

Sơ đồ reduce parallel: chia nguồn, reduce từng phần, rồi gộp partial (phép gộp phải associative):

~~~flow
title: Reduce parallel: chia nguon, reduce rieng, gop partial
src[Nguon du lieu] -> split[Chia thanh 2 phan]
split -> p1[Phan 1: reduce tu identity]
split -> p2[Phan 2: reduce tu identity]
p1 -> merge[Gop partial (phep gop phai associative)]
p2 -> merge
merge -> ketqua[Ket qua cuoi]
~~~

### identity và reduce một tham số
{{reduce(accumulator)}} (không identity) chỉ dùng khi stream chắc chắn không rỗng, trả về {{Optional}}; nếu rỗng thì ném {{NoSuchElementException}}. Khi cần xử lý cả trường hợp rỗng, luôn truyền identity.

### collect so với reduce
{{collect}} gom vào container mutable: {{toList}}, {{groupingBy}}, {{toMap}}. Nó không cần accumulator associative theo nghĩa của reduce, nhưng {{combiner}} vẫn phải gộp đúng khi parallel. Quy tắc: kết quả là **một giá trị** thì dùng reduce; kết quả là **cấu trúc** (list, map) thì dùng collect.

### groupingByConcurrent
{{Collectors.groupingByConcurrent(classifier)}} trả collector ghi vào {{ConcurrentHashMap}}, an toàn khi nhiều luồng cùng nhóm. Nó trả về {{ConcurrentMap}} (không phải {{HashMap}}). Lưu ý: downstream mặc định ({{toList}}) đã được collector xử lý để an toàn; nên dùng stream {{unordered}} khi không cần thứ tự để bớt overhead. Với dữ liệu nhỏ, {{groupingBy}} thường nhanh hơn vì không tốn cấu trúc đồng thời.

### Khi nào parallel stream chậm hơn vòng for
- Dữ liệu nhỏ (dưới khoảng 10.000 phần tử): chi phí chia việc và gộp lớn hơn phần tiết kiệm.
- Nguồn chia kém: {{LinkedList}}, {{Stream.iterate}}, stream từ {{Iterator}}.
- Tác vụ block (DB, HTTP, file): vài worker treo làm nghẽn {{ForkJoinPool.commonPool}} dùng chung.
- Có state chia sẻ hoặc lock.

Số liệu minh hoạ (8 CPU, 1 triệu {{int}}): vòng {{for}} cộng dồn khoảng 0,4 ms; {{IntStream}} tuần tự khoảng 1,5 ms; parallel khoảng 0,9 ms. Với cộng đơn giản, {{for}} trên {{int[]}} còn nhanh hơn parallel vì JIT vectorize (SIMD) và không tạo object trung gian. Parallel chỉ thắng rõ khi dữ liệu rất lớn (hàng chục triệu) và mỗi phần tử làm việc nặng ({{Math.sqrt}}, {{Math.log}}).

### Ví dụ đời thực
Job tính tổng doanh thu 200 triệu dòng: dùng {{reduce}} với {{BigDecimal}} (associative) chạy parallel 8 luồng giảm từ 9 giây xuống 1,6 giây. Nhưng một lần dev viết {{reduce((a, b) -> a - b)}} để "tính chênh lệch" — kết quả sai ngẫu nhiên mỗi lần chạy vì phép trừ không associative; phát hiện nhờ unit test so với vòng for tuần tự. Sửa: dùng phép gộp associative hoặc {{collect}} vào {{LongAdder}}.

### Pitfall
- Dùng {{reduce}} không associative trong parallel: sai âm thầm, không báo lỗi.
- Quên identity: {{reduce(accumulator)}} trên stream rỗng ném exception.
- Dùng {{forEach(list::add)}} ra ngoài trong parallel: mất phần tử hoặc ném exception ngẫu nhiên — hãy dùng {{collect}}.
- {{groupingByConcurrent}} nhưng downstream không thread-safe.
- Đo bằng {{System.nanoTime}} trong {{main}}: JIT tối ưu làm sai số; dùng JMH.

> Senior tip: reduce phải associative và có identity thì parallel mới đúng. Không associative thì kết quả sai chứ không chỉ chậm — hãy viết unit test so với vòng for tuần tự để bắt lỗi này.

### Liên hệ phỏng vấn
Interviewer hay hỏi: reduce khác collect ở đâu, accumulator cần tính chất gì, phép nào không associative và hậu quả khi parallel, identity là gì, {{groupingByConcurrent}} trả về gì và dùng khi nào, vì sao parallel stream có thể chậm hơn for. Bài tập dưới đây (biên dịch Java 17) bắt bạn viết {{combine}} associative cho một record thống kê và dùng {{groupingByConcurrent}}.`,
  exercises: [
    {
      title: 'combine associative cho record Stats và reduce',
      prompt: `Cho record {{Stats(int count, long sum, int min, int max)}} với {{Stats.of(int x)}} (một phần tử) và {{Stats.identity()}} (phần tử trung tính: count 0, sum 0, min = Integer.MAX_VALUE, max = Integer.MIN_VALUE). Viết {{Stats.combine(Stats a, Stats b)}} sao cho **associative**: gộp count, sum, min nhỏ nhất, max lớn nhất.
Viết thêm {{StatsUtil.stats(int[] data)}} dùng {{Arrays.stream(data).mapToObj(Stats::of).reduce(Stats.identity(), Stats::combine)}}.`,
      starter: `record Stats(int count, long sum, int min, int max) {
    static Stats of(int x) { return new Stats(1, x, x, x); }
    static Stats identity() { return new Stats(0, 0L, Integer.MAX_VALUE, Integer.MIN_VALUE); }
    static Stats combine(Stats a, Stats b) {
        throw new UnsupportedOperationException("TODO");
    }
}

class StatsUtil {
    static Stats stats(int[] data) {
        return java.util.Arrays.stream(data).mapToObj(Stats::of).reduce(Stats.identity(), Stats::combine);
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("combine associative", () -> {
            Stats a = Stats.of(10), b = Stats.of(3), c = Stats.of(2);
            eq(Stats.combine(Stats.combine(a, b), c), Stats.combine(a, Stats.combine(b, c)));
        });
        check("stats 5 phan tu", () -> {
            Stats s = StatsUtil.stats(new int[] {3, 1, 4, 1, 5});
            eq(new Stats(5, 14, 1, 5), s);
        });
        check("stats 1 phan tu", () -> eq(new Stats(1, 7, 7, 7), StatsUtil.stats(new int[] {7})));
        check("identity trung tinh", () -> eq(Stats.of(9), Stats.combine(Stats.identity(), Stats.of(9))));
        check("mang rong tra identity", () -> eq(Stats.identity(), StatsUtil.stats(new int[] {})));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Stats(int count, long sum, int min, int max) {
    static Stats of(int x) { return new Stats(1, x, x, x); }
    static Stats identity() { return new Stats(0, 0L, Integer.MAX_VALUE, Integer.MIN_VALUE); }
    static Stats combine(Stats a, Stats b) {
        return new Stats(
            a.count() + b.count(),
            a.sum() + b.sum(),
            Math.min(a.min(), b.min()),
            Math.max(a.max(), b.max()));
    }
}

class StatsUtil {
    static Stats stats(int[] data) {
        return java.util.Arrays.stream(data).mapToObj(Stats::of).reduce(Stats.identity(), Stats::combine);
    }
}`,
      hints: [
        'combine cộng count và sum, lấy {{Math.min}} của min, {{Math.max}} của max.',
        'identity phải trung tính: {{combine(identity, x)}} bằng {{x}}, nên min = MAX_VALUE và max = MIN_VALUE.',
        '{{reduce(identity, combine)}} trên mảng rỗng trả về identity mà không gọi combine.',
      ],
      explain: `{{combine}} associative vì cộng và min/max đều associative: {{combine(combine(a,b),c)}} bằng {{combine(a,combine(b,c))}}. Nhờ vậy parallel chia mảng, tính từng phần rồi gộp vẫn đúng. identity trung tính: {{count 0, sum 0}} cộng không đổi; {{min = MAX_VALUE}} để {{min(MAX_VALUE, x) = x}}; {{max = MIN_VALUE}} để {{max(MIN_VALUE, x) = x}}.

Lỗi hay gặp: dùng {{Integer.MIN_VALUE}} cho min (sai dấu), quên {{identity}} nên {{reduce}} trên mảng rỗng ném exception, hoặc viết accumulator không associative (ví dụ trừ) khiến parallel cho kết quả sai.`,
    },
    {
      title: 'groupingByConcurrent trả ConcurrentMap',
      prompt: `Viết {{NameGroups.byInitial(List<String> names)}} trả về {{ConcurrentMap<Character, List<String>>}} gom tên theo chữ cái đầu (đã in hoa). Dùng {{Collectors.groupingByConcurrent}}.`,
      starter: `class NameGroups {
    static java.util.concurrent.ConcurrentMap<Character, java.util.List<String>> byInitial(java.util.List<String> names) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("tra ve ConcurrentMap", () -> {
            java.util.concurrent.ConcurrentMap<Character, java.util.List<String>> m = NameGroups.byInitial(java.util.List.of("An", "Binh", "Chi"));
            if (!(m instanceof java.util.concurrent.ConcurrentMap)) throw new AssertionError("khong phai ConcurrentMap: " + m.getClass());
        });
        check("nhom dung", () -> {
            java.util.concurrent.ConcurrentMap<Character, java.util.List<String>> m = NameGroups.byInitial(java.util.List.of("An", "Anh", "Binh"));
            eq(2, m.get('A').size());
            eq(1, m.get('B').size());
        });
        check("rong -> map rong", () -> eq(0, NameGroups.byInitial(java.util.List.of()).size()));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class NameGroups {
    static java.util.concurrent.ConcurrentMap<Character, java.util.List<String>> byInitial(java.util.List<String> names) {
        return names.stream().collect(java.util.stream.Collectors.groupingByConcurrent(
            n -> Character.toUpperCase(n.charAt(0))));
    }
}`,
      hints: [
        'Dùng {{Collectors.groupingByConcurrent(classifier)}}; classifier trả về {{Character}} chữ cái đầu đã in hoa.',
        'Kết quả là {{ConcurrentMap}}, khác {{groupingBy}} trả {{HashMap}}.',
      ],
      explain: `{{groupingByConcurrent}} ghi vào {{ConcurrentHashMap}} nên an toàn khi chạy parallel: mỗi luồng có thể thêm vào cùng nhóm mà không mất phần tử. Nó trả về {{ConcurrentMap}}, không phải {{HashMap}}. Với dữ liệu nhỏ, {{groupingBy}} nhanh hơn vì không tốn cấu trúc đồng thời; chỉ dùng bản concurrent khi thật sự chạy parallel và cần ghi an toàn.

Lỗi hay gặp: dùng {{groupingBy}} rồi ép kiểu sang {{ConcurrentMap}} (ném {{ClassCastException}}); quên in hoa chữ cái đầu; dùng downstream không thread-safe.`,
    },
  ],
  check: [
    {
      q: 'Để {{reduce}} đúng khi chạy parallel, accumulator cần tính chất gì?',
      options: [
        'Chỉ cần nhanh',
        'Associative và có identity (phần tử trung tính)',
        'Chỉ cần không null',
        'Phải là method reference',
      ],
      answer: 1,
      explain: 'Parallel chia nhỏ rồi gộp theo thứ tự khác nhau, nên phép gộp phải associative (đặt lại dấu ngoặc không đổi kết quả) và có identity. "Chỉ cần nhanh" hay "không null" không đủ; method reference chỉ là cách viết ngắn.',
    },
    {
      q: 'Phép nào KHÔNG associative và sẽ cho kết quả sai khi reduce parallel?',
      options: [
        'Cộng số nguyên',
        'Lấy max',
        'Trừ số nguyên',
        'Lấy min',
      ],
      answer: 2,
      explain: 'Phép trừ không associative: (10 - 3) - 2 = 5 nhưng 10 - (3 - 2) = 9. Cộng, max, min đều associative nên parallel đúng.',
    },
    {
      q: '{{Collectors.groupingByConcurrent}} trả về loại map nào?',
      options: [
        '{{HashMap}}',
        '{{TreeMap}}',
        '{{ConcurrentMap}} (thường là ConcurrentHashMap)',
        '{{LinkedHashMap}}',
      ],
      answer: 2,
      explain: 'groupingByConcurrent trả collector ghi vào ConcurrentHashMap nên kết quả là ConcurrentMap, an toàn khi nhiều luồng cùng nhóm. groupingBy thường trả HashMap (không đồng thời).',
    },
  ],
  related: ['modern-015', 'modern-016'],
  tags: ['Stream', 'reduce', 'collect', 'parallel', 'groupingByConcurrent'],
},
{
  id: 'lesson-modern-018',
  track: 'modern',
  order: 18,
  title: 'Máy trạng thái đơn hàng bằng sealed interface + record + pattern matching: chuyển hợp lệ trả kết quả, chuyển sai trả Result thay vì ném exception',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô hình hoá trạng thái và sự kiện của một quy trình (đơn hàng) bằng sealed interface + record, mỗi trạng thái là một kiểu con hữu hạn',
    'Viết hàm chuyển trạng thái trả về sealed TransitionResult (Applied/Rejected) thay vì ném IllegalStateException khi sự kiện sai',
    'Dùng instanceof pattern (Java 17) để rẽ nhánh theo trạng thái, và biết vì sao switch pattern (Java 21) cho exhaustiveness tại compile-time',
  ],
  body: `**Tóm tắt:** Một quy trình như đơn hàng chỉ có vài trạng thái hợp lệ (chờ xử lý, đã thanh toán, đang giao, đã giao, hoặc đã hủy) và chỉ vài sự kiện (thanh toán, giao, hủy). Thay vì ném exception khi ai đó gọi sự kiện sai (ví dụ "giao" một đơn chưa thanh toán), ta mô hình hoá trạng thái bằng sealed interface + record, rồi viết hàm chuyển trạng thái trả về một sealed TransitionResult: Applied (kèm trạng thái mới) hoặc Rejected (kèm lý do). Caller buộc phải xử lý cả hai nhánh, compiler biết toàn bộ trạng thái nên không sợ quên, và ta không tốn chi phí stack trace cho những "lỗi nghiệp vụ" xảy ra thường xuyên.

### Vì sao không ném exception cho sự kiện sai
Exception (ngoại lệ) sinh ra cho tình huống bất thường: mất kết nối DB, hết file, lỗi lập trình. Khi một đơn hàng bị gọi sự kiện "giao" lúc đang chờ thanh toán, đó **không** phải sự cố hệ thống — đó là một kết quả nghiệp vụ hoàn toàn có thể dự đoán, và caller phải xử lý (báo người dùng, chuyển hướng, ghi log nghiệp vụ). Nếu ném exception cho việc này, mỗi lần gọi sai JVM phải dựng stack trace (ghi lại toàn bộ chuỗi hàm đã gọi) — tốn CPU và bộ nhớ; tệ hơn, caller dễ quên catch và để exception lan lên tận controller. Dùng kiểu trả về rõ ràng biến "sai" thành dữ liệu mà compiler và người đọc đều thấy.

### Trạng thái là một tập hữu hạn: sealed interface + record
Ý tưởng cốt lõi: liệt kê **đúng** các trạng thái mà đơn hàng có thể ở đó, khoá tập đó lại bằng sealed interface (interface niêm phong). "Niêm phong" nghĩa là chỉ những kiểu con được khai báo trong {{permits}} mới được implements; class lạ muốn kế thừa sẽ bị compiler chặn.

~~~java
sealed interface OrderState permits Pending, Paid, Shipped, Delivered, Cancelled {}

record Pending(String orderId, long amountCents) implements OrderState {}
record Paid(String orderId, long amountCents) implements OrderState {}
record Shipped(String orderId, String trackingNo) implements OrderState {}
record Delivered(String orderId) implements OrderState {}
record Cancelled(String orderId, String reason) implements OrderState {}
~~~

- {{record}} là class ngắn gọn, tự sinh field {{private final}}, accessor ({{orderId()}} chứ không phải {{getOrderId}}), {{equals}}/{{hashCode}}/{{toString}} và constructor. Rất hợp làm "value object" (đối tượng chỉ mang giá trị).
- Mỗi record là một subtype {{final}} (record ngầm định final), nên tập trạng thái là **hữu hạn và đóng**: compiler biết chính xác có 5 trạng thái.
- Vì sealed, compiler có thể kiểm tra một switch đã xử lý đủ 5 trạng thái hay chưa — điều mà if-else bằng {{instanceof}} không làm được.

### Sự kiện và kết quả chuyển
Sự kiện (event) cũng là tập hữu hạn, mô hình tương tự:

~~~java
sealed interface OrderEvent permits Pay, Ship, Deliver, Cancel {}

record Pay() implements OrderEvent {}
record Ship(String trackingNo) implements OrderEvent {}
record Deliver() implements OrderEvent {}
record Cancel(String reason) implements OrderEvent {}
~~~

Kết quả của việc chuyển trạng thái là **một trong hai**: áp dụng được (kèm trạng thái mới) hoặc bị từ chối (kèm lý do). Ta cũng dùng sealed:

~~~java
sealed interface TransitionResult permits Applied, Rejected {}

record Applied(OrderState state) implements TransitionResult {}
record Rejected(String reason) implements TransitionResult {}
~~~

Điểm mấu chốt: hàm chuyển trạng thái **không bao giờ ném** cho sự kiện sai — nó trả {{Rejected}}. Nhờ vậy caller không cần try/catch, và mọi nhánh đều tường minh.

### Hàm chuyển trạng thái
Quy tắc nghiệp vụ (transition table) cho ví dụ:

| Trạng thái hiện tại | Sự kiện | Kết quả |
|---|---|---|
| Pending | Pay | Paid (giữ orderId, amountCents) |
| Pending | Cancel | Cancelled (giữ orderId, lý do) |
| Paid | Ship | Shipped (giữ orderId, trackingNo) |
| Paid | Cancel | Cancelled (hoàn tiền) |
| Shipped | Deliver | Delivered |
| còn lại | bất kỳ | Rejected (không hợp lệ) |

Sơ đồ máy trạng thái (chuyển hợp lệ màu liền, chuyển sai trả Rejected):

~~~flow
title: May trang thai don hang - chuyen hop le tra Applied, sai tra Rejected
pending[Pending - cho xu ly] -> paid[Paid - da thanh toan]: Pay
pending -> cancelled[Cancelled - da huy]: Cancel
paid -> shipped[Shipped - dang giao]: Ship
paid -> cancelled: Cancel
shipped -> delivered[Delivered - da giao]: Deliver
pending -> rejected[Rejected - ly do]: su kien sai
paid -> rejected: su kien sai
shipped -> rejected: su kien sai
~~~

### instanceof pattern (Java 17) trong bài tập
Bài tập dưới đây biên dịch bằng **Java 17**, nên dùng {{instanceof}} pattern (Java 16+): {{if (state instanceof Pending p)}} vừa kiểm tra kiểu vừa tạo biến {{p}} đã ép kiểu, không cần viết {{((Pending) state)}} thủ công. Null phải kiểm tra **trước** vì {{instanceof}} với null luôn trả false.

~~~java
static TransitionResult transition(OrderState state, OrderEvent event) {
    if (state == null) return new Rejected("Trạng thái rỗng");
    if (event == null) return new Rejected("Sự kiện rỗng");
    if (state instanceof Pending p) {
        if (event instanceof Pay)   return new Applied(new Paid(p.orderId(), p.amountCents()));
        if (event instanceof Cancel c) return new Applied(new Cancelled(p.orderId(), c.reason()));
        return new Rejected("Không thể " + event + " từ Pending");
    }
    // Paid, Shipped, Delivered, Cancelled tương tự...
    throw new IllegalArgumentException("unknown state: " + state);
}
~~~

### Switch pattern (Java 21) ngoài đời thực
Khi dự án đã lên Java 21, cùng hàm trên viết gọn và **an toàn hơn** bằng switch expression pattern matching: compiler bắt buộc phủ hết subtype, thiếu một trạng thái là lỗi biên dịch, không cần {{default}}.

~~~java
// Java 21 (chỉ minh hoạ; bài tập dùng instanceof để compile Java 17)
String describe(OrderState s) {
    return switch (s) {
        case Pending(var id, var amt)  -> "Chờ xử lý " + id + " (" + amt + " xu)";
        case Paid(var id, var amt)     -> "Đã thanh toán " + id;
        case Shipped(var id, var trk)  -> "Đang giao " + id + " theo " + trk;
        case Delivered(var id)         -> "Đã giao " + id;
        case Cancelled(var id, var r)  -> "Đã hủy " + id + ": " + r;
    };
}
~~~

{{case Pending(var id, var amt)}} là record pattern (Java 21): bóc luôn component của record ngay trong case. Thêm một trạng thái {{Refunded}} vào {{permits}}: mọi switch pattern trên {{OrderState}} sẽ **lỗi biên dịch** cho tới khi bạn xử lý — đó là giá trị thật của sealed + switch so với if-else.

### Xử lý null và trạng thái "không thể xảy ra"
- null: trả {{Rejected}} ngay, đừng để rơi xuống nhánh cuối rồi ném {{IllegalArgumentException}} (sai thông báo).
- Nhánh {{throw new IllegalArgumentException}} ở cuối chỉ là phòng thủ: nếu hierarchy bị mở rộng mà code chưa cập nhật. Với switch pattern Java 21 thì không cần nhánh này.

### Ví dụ đời thực
Một hệ thống bán lẻ cho phép nhân viên và cả API đối tác cùng sửa trạng thái đơn. Ban đầu service ném {{IllegalStateException}} khi chuyển sai; log production ngập stack trace "không thể giao đơn chưa thanh toán" — hàng nghìn dòng mỗi ngày, che mất lỗi thật, và CPU dịch vụ tăng vì dựng stack trace. Sửa: đổi sang {{TransitionResult}}; caller (controller) dùng switch để ánh xạ Applied sang 200, Rejected sang 409 kèm lý do cho UI hiển thị. Kết quả: log sạch, CPU giảm, và khi thêm trạng thái {{Refunded}} compiler chỉ ra đúng các chỗ cần cập nhật.

### Pitfall
- Ném exception cho sự kiện sai: caller quên catch, log rối, tốn stack trace.
- Quên kiểm tra null trước instanceof: null rơi xuống nhánh cuối, báo lỗi sai.
- Thêm {{default}} vào switch pattern: mất exhaustiveness, trạng thái mới rơi vào default im lặng.
- Dùng {{if (x instanceof A)}} rồi {{((A) x)}}: bỏ lỡ pattern variable, code dài và dễ sai.
- Lạm dụng Result cho cả lỗi kỹ thuật (DB timeout): lỗi hạ tầng vẫn nên ném exception để có stack trace.

> Senior tip: sealed + record biến "trạng thái" và "kết quả" thành dữ liệu có tập hữu hạn; compiler là lưới an toàn khi quy trình mở rộng. Exception chỉ dành cho điều thật sự bất thường.

### Liên hệ phỏng vấn
Interviewer hay hỏi: vì sao không ném exception cho chuyển trạng thái sai, sealed interface giúp gì, record pattern khác instanceof ở chỗ nào, exhaustiveness đảm bảo gì, null xử lý ra sao, khi nào dùng Result khi nào dùng exception. Bài tập dưới đây (biên dịch Java 17) bắt bạn viết hàm chuyển trạng thái đơn hàng trả Applied/Rejected bằng instanceof pattern.`,
  exercises: [
    {
      title: 'Máy trạng thái đơn hàng: transition trả Applied hoặc Rejected',
      prompt: `Cho sealed interface {{OrderState}} với các record {{Pending(orderId, amountCents)}}, {{Paid(orderId, amountCents)}}, {{Shipped(orderId, trackingNo)}}, {{Delivered(orderId)}}, {{Cancelled(orderId, reason)}}; sealed {{OrderEvent}} với {{Pay()}}, {{Ship(trackingNo)}}, {{Deliver()}}, {{Cancel(reason)}}; sealed {{TransitionResult}} với {{Applied(state)}} và {{Rejected(reason)}}.

Viết {{OrderWorkflow.transition(OrderState state, OrderEvent event)}} theo quy tắc:
- Pending + Pay → Applied(Paid cùng orderId, amountCents)
- Pending + Cancel(r) → Applied(Cancelled cùng orderId, reason r)
- Paid + Ship(t) → Applied(Shipped cùng orderId, trackingNo t)
- Paid + Cancel(r) → Applied(Cancelled cùng orderId, reason r)
- Shipped + Deliver → Applied(Delivered cùng orderId)
- Mọi tổ hợp còn lại → Rejected (KHÔNG ném exception)
- state null hoặc event null → Rejected

Dùng instanceof pattern (Java 16+), không dùng switch pattern (Java 21).`,
      starter: `sealed interface OrderState permits Pending, Paid, Shipped, Delivered, Cancelled {}
record Pending(String orderId, long amountCents) implements OrderState {}
record Paid(String orderId, long amountCents) implements OrderState {}
record Shipped(String orderId, String trackingNo) implements OrderState {}
record Delivered(String orderId) implements OrderState {}
record Cancelled(String orderId, String reason) implements OrderState {}

sealed interface OrderEvent permits Pay, Ship, Deliver, Cancel {}
record Pay() implements OrderEvent {}
record Ship(String trackingNo) implements OrderEvent {}
record Deliver() implements OrderEvent {}
record Cancel(String reason) implements OrderEvent {}

sealed interface TransitionResult permits Applied, Rejected {}
record Applied(OrderState state) implements TransitionResult {}
record Rejected(String reason) implements TransitionResult {}

class OrderWorkflow {
    static TransitionResult transition(OrderState state, OrderEvent event) {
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
    static OrderState applied(TransitionResult r) {
        if (!(r instanceof Applied a)) throw new AssertionError("khong phai Applied: " + r);
        return a.state();
    }
    public static void main(String[] args) {
        check("Pending + Pay -> Paid", () -> {
            OrderState s = applied(OrderWorkflow.transition(new Pending("DH1", 1000), new Pay()));
            eq(new Paid("DH1", 1000), s);
        });
        check("Pending + Cancel -> Cancelled giu reason", () -> {
            OrderState s = applied(OrderWorkflow.transition(new Pending("DH1", 1000), new Cancel("khong can")));
            eq(new Cancelled("DH1", "khong can"), s);
        });
        check("Paid + Ship -> Shipped giu trackingNo", () -> {
            OrderState s = applied(OrderWorkflow.transition(new Paid("DH2", 2000), new Ship("TRK9")));
            eq(new Shipped("DH2", "TRK9"), s);
        });
        check("Paid + Cancel -> Cancelled (hoan tien)", () -> {
            OrderState s = applied(OrderWorkflow.transition(new Paid("DH3", 3000), new Cancel("doi y")));
            eq(new Cancelled("DH3", "doi y"), s);
        });
        check("Shipped + Deliver -> Delivered", () -> {
            OrderState s = applied(OrderWorkflow.transition(new Shipped("DH4", "TRK1"), new Deliver()));
            eq(new Delivered("DH4"), s);
        });
        check("Pending + Ship -> Rejected, KHONG nem exception", () -> {
            TransitionResult r = OrderWorkflow.transition(new Pending("DH5", 500), new Ship("X"));
            eq(true, r instanceof Rejected);
        });
        check("Delivered + Pay -> Rejected", () -> {
            TransitionResult r = OrderWorkflow.transition(new Delivered("DH6"), new Pay());
            eq(true, r instanceof Rejected);
        });
        check("state null -> Rejected", () -> {
            TransitionResult r = OrderWorkflow.transition(null, new Pay());
            eq(true, r instanceof Rejected);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface OrderState permits Pending, Paid, Shipped, Delivered, Cancelled {}
record Pending(String orderId, long amountCents) implements OrderState {}
record Paid(String orderId, long amountCents) implements OrderState {}
record Shipped(String orderId, String trackingNo) implements OrderState {}
record Delivered(String orderId) implements OrderState {}
record Cancelled(String orderId, String reason) implements OrderState {}

sealed interface OrderEvent permits Pay, Ship, Deliver, Cancel {}
record Pay() implements OrderEvent {}
record Ship(String trackingNo) implements OrderEvent {}
record Deliver() implements OrderEvent {}
record Cancel(String reason) implements OrderEvent {}

sealed interface TransitionResult permits Applied, Rejected {}
record Applied(OrderState state) implements TransitionResult {}
record Rejected(String reason) implements TransitionResult {}

class OrderWorkflow {
    static TransitionResult transition(OrderState state, OrderEvent event) {
        if (state == null) return new Rejected("Trạng thái rỗng");
        if (event == null) return new Rejected("Sự kiện rỗng");
        if (state instanceof Pending p) {
            if (event instanceof Pay)      return new Applied(new Paid(p.orderId(), p.amountCents()));
            if (event instanceof Cancel c) return new Applied(new Cancelled(p.orderId(), c.reason()));
            return new Rejected("Không thể " + event + " từ Pending");
        }
        if (state instanceof Paid p) {
            if (event instanceof Ship s)   return new Applied(new Shipped(p.orderId(), s.trackingNo()));
            if (event instanceof Cancel c) return new Applied(new Cancelled(p.orderId(), c.reason()));
            return new Rejected("Không thể " + event + " từ Paid");
        }
        if (state instanceof Shipped s) {
            if (event instanceof Deliver)  return new Applied(new Delivered(s.orderId()));
            return new Rejected("Không thể " + event + " từ Shipped");
        }
        if (state instanceof Delivered d) {
            return new Rejected("Đơn đã giao, không thể " + event);
        }
        if (state instanceof Cancelled c) {
            return new Rejected("Đơn đã hủy, không thể " + event);
        }
        throw new IllegalArgumentException("unknown state: " + state);
    }
}`,
      hints: [
        'Kiểm tra {{state == null}} và {{event == null}} trước tiên, trả {{new Rejected(...)}}.',
        'Dùng instanceof pattern: {{if (state instanceof Pending p)}} rồi bên trong {{if (event instanceof Pay)}}.',
        'Trường hợp không khớp trả {{new Rejected("Không thể ...")}}; tuyệt đối không ném exception cho sự kiện sai.',
      ],
      explain: `Sealed interface + record biến tập trạng thái thành hữu hạn và đóng, nên hàm chuyển trạng thái chỉ cần rẽ nhánh theo từng trạng thái hiện tại. {{instanceof}} pattern (Java 16+) vừa kiểm tra kiểu vừa tạo biến đã ép kiểu ({{p}}, {{s}}, {{c}}), không cần cast thủ công. Null kiểm tra đầu vì {{instanceof}} với null luôn false — nếu không, {{transition(null, ...)}} sẽ rơi xuống nhánh cuối và ném {{IllegalArgumentException}} thay vì trả {{Rejected}}.

Mỗi nhánh chỉ chấp nhận đúng các sự kiện hợp lệ (bảng chuyển trạng thái); tổ hợp còn lại trả {{Rejected}} với lý do. Nhờ vậy caller xử lý kết quả bằng dữ liệu ({{Applied}}/{{Rejected}}) thay vì try/catch, và không tốn stack trace cho lỗi nghiệp vụ thường gặp.

Lỗi hay gặp: ném {{IllegalStateException}} cho sự kiện sai (mất lợi ích của Result); quên kiểm tra null; dùng switch pattern (cần Java 21) trong khi bài compile Java 17; quên giữ nguyên orderId/amountCents khi tạo trạng thái mới.`,
    },
  ],
  check: [
    {
      q: 'Vì sao nên trả TransitionResult thay vì ném exception khi chuyển trạng thái sai?',
      options: [
        'Vì exception không chạy được trên Java 17',
        'Vì sự kiện sai là kết quả nghiệp vụ dự đoán được, caller phải xử lý; tránh tốn stack trace và quên catch',
        'Vì Result luôn nhanh hơn exception ở mọi trường hợp',
        'Vì sealed interface bắt buộc dùng Result',
      ],
      answer: 1,
      explain: 'Chuyển trạng thái sai là lỗi nghiệp vụ có thể dự đoán, không phải sự cố hệ thống; dùng kiểu trả về giúp caller xử lý tường minh và tránh chi phí stack trace. Exception vẫn đúng chỗ cho lỗi bất thường (I/O, bug). "Không chạy trên Java 17" sai; Result không hứa nhanh hơn tuyệt đối; và sealed không bắt buộc dùng Result.',
    },
    {
      q: 'instanceof pattern (Java 16+) khác instanceof cũ ở điểm nào?',
      options: [
        'Chỉ kiểm tra kiểu',
        'Kiểm tra kiểu và gán biến đã ép kiểu, không cần cast thủ công',
        'Chỉ dùng với record lồng',
        'Ném exception khi sai kiểu',
      ],
      answer: 1,
      explain: '{{if (x instanceof Pending p)}} vừa kiểm tra kiểu vừa tạo biến {{p}} kiểu Pending, bỏ được đoạn {{((Pending) x)}}. "Chỉ kiểm tra kiểu" là instanceof cũ; pattern dùng cho mọi kiểu chứ không riêng record; và sai kiểu trả false, không ném exception.',
    },
    {
      q: 'Switch pattern (Java 21) trên sealed OrderState đảm bảo gì mà if-else không có?',
      options: [
        'Chạy nhanh hơn if-else',
        'Compiler kiểm tra exhaustive: thiếu một trạng thái là lỗi biên dịch',
        'Tự động thêm trạng thái mới',
        'Không cần xử lý null',
      ],
      answer: 1,
      explain: 'Với hierarchy sealed, compiler biết đủ subtype và báo lỗi nếu switch thiếu nhánh. Nó không hứa nhanh hơn; không tự thêm subtype (ngược lại, thêm subtype làm switch cũ lỗi để bạn sửa); và null vẫn ném NPE nếu không có case null.',
    },
    {
      q: 'Trong hàm transition, vì sao phải kiểm tra null trước các nhánh instanceof?',
      options: [
        'Vì instanceof với null luôn trả false, null sẽ rơi xuống nhánh cuối',
        'Vì null làm record không so sánh được',
        'Vì compiler bắt buộc',
        'Vì instanceof ném NPE khi vế trái null',
      ],
      answer: 0,
      explain: '{{instanceof}} trả false khi vế trái null (không ném). Nếu không chặn null ở đầu, {{transition(null, ...)}} sẽ không khớp nhánh nào và rơi xuống {{throw new IllegalArgumentException}} — báo "unknown state" sai bản chất. Record vẫn so sánh được; compiler không bắt buộc; và instanceof không ném NPE.',
    },
  ],
  related: ['modern-064', 'modern-069', 'modern-084'],
  tags: ['record', 'sealed', 'pattern matching', 'state machine', 'Result'],
},
{
  id: 'lesson-modern-019',
  track: 'modern',
  order: 19,
  title: 'Đối soát giao dịch bằng groupingBy + partitioningBy + teeing, và vì sao vòng for + HashMap một lượt thường nhanh hơn khi collector lồng sâu',
  level: 'senior',
  minutes: 40,
  goals: [
    'Dùng groupingBy + partitioningBy + teeing dựng báo cáo đối soát hai chiều trong một lượt duyệt',
    'Hiểu vì sao collector lồng sâu tạo chuỗi Sink dài, mỗi phần tử đi qua nhiều lớp, khiến stream chậm hơn vòng for điền HashMap',
    'Quyết định stream hay for bằng số liệu: dữ liệu vừa cần đọc dễ thì stream, hot path dữ liệu lớn thì for',
  ],
  body: `**Tóm tắt:** Đối soát (reconciliation) là so hai nguồn dữ liệu (giao dịch thực tế so với sổ sách) để tìm cái khớp và cái lệch. Báo cáo này dựng gọn bằng ba collector: {{groupingBy}} theo tài khoản, {{partitioningBy}} theo "khớp hay lệch", {{teeing}} để tính nhiều chỉ số trong **một lượt duyệt**. Nhưng khi collector lồng nhau, mỗi phần tử phải đi qua một chuỗi Sink (lớp xử lý) dài; với dữ liệu lớn, một vòng for đơn giản điền thẳng vào {{HashMap}} thường nhanh hơn. Bài này đọc theo thứ tự: bài toán → ba collector → vì sao lồng chậm → số liệu → chọn stream hay for.

### Bài toán đối soát
Mỗi giao dịch có {{accountId}}, {{amountCents}} (số tiền thực tế) và {{expectedCents}} (số tiền theo sổ). Giao dịch **khớp** khi hai số bằng nhau, ngược lại là **lệch**. Báo cáo cần: theo từng tài khoản, tách khớp/lệch, và mỗi nhóm tính (số giao dịch, tổng tiền thực tế, tổng chênh lệch = thực tế − sổ). Chênh lệch giúp phát hiện ngay tài khoản nào lệch nhiều.

### Ba collector: groupingBy + partitioningBy + teeing
- {{groupingBy(Txn::accountId)}}: nhóm theo tài khoản, trả {{Map}} tài khoản → (kết quả cấp dưới).
- {{partitioningBy(predicate)}}: chia mỗi tài khoản thành đúng hai nhóm {{true}} (khớp) và {{false}} (lệch); **cả hai key luôn có mặt**, kể cả khi một nhóm rỗng.
- {{teeing(c1, c2, merger)}}: gửi cùng một luồng phần tử cho hai collector rồi gộp hai kết quả; lồng hai lần để tính ba chỉ số.

~~~java
record Txn(String id, String accountId, long amountCents, long expectedCents) {}
record ReconStats(long count, long totalActualCents, long totalDiffCents) {}

Map<String, Map<Boolean, ReconStats>> report = txns.stream().collect(Collectors.groupingBy(
    Txn::accountId,
    Collectors.partitioningBy(
        t -> t.amountCents() == t.expectedCents(),
        Collectors.teeing(
            Collectors.teeing(
                Collectors.counting(),
                Collectors.summingLong(Txn::amountCents),
                (cnt, sum) -> new long[] { cnt, sum }),
            Collectors.summingLong(t -> t.amountCents() - t.expectedCents()),
            (pair, diff) -> new ReconStats(pair[0], pair[1], diff)
        )
    )
));
~~~

Sơ đồ luồng đối soát hai chiều:

~~~flow
title: Doi soat giao dich - khop/lech theo tai khoan
txns[Danh sach giao dich] -> g[groupingBy accountId]
g -> p[partitioningBy khop?]
p -> khop[Nhom true - khop]
p -> lech[Nhom false - lech]
khop -> s1[ReconStats]
lech -> s2[ReconStats]
~~~

### Vì sao lồng collector làm chậm: chuỗi Sink
Mỗi collector không chỉ là "hàm cộng dồn"; nó được biên dịch thành một **Sink** (lớp xử lý) và nhiều collector lồng nhau tạo thành một **chuỗi Sink**. Khi một phần tử đi qua pipeline, nó phải lần lượt đi qua từng lớp: lớp groupingBy bóc key, lớp partitioningBy chọn nhánh, lớp teeing trong, lớp teeing ngoài, rồi mới tới các collector lá ({{counting}}, {{summingLong}}). Càng lồng sâu, mỗi phần tử càng đi qua nhiều lớp, và với hàng triệu phần tử thì chi phí này cộng dồn rõ rệt. Vòng for thì ngược lại: một biến {{long[]}} đếm, một lần {{if}} so khớp, cộng dồn tại chỗ — không có lớp nào trung gian.

### Số liệu minh hoạ
Benchmark tính trên 1 triệu phần tử (JDK 21, 8 luồng CPU), số liệu mang tính minh hoạ để so tương quan:

| Cách làm | Thời gian |
|---|---|
| Vòng for + {{HashMap}} một lượt | ~0.4 ms |
| Stream {{groupingBy}} đơn giản | ~1.2 ms |
| Stream {{groupingBy + partitioningBy + teeing}} lồng | ~2.8 ms |

Nhận xét: bản for nhanh nhất vì không boxing ({{long[]}}), không object trung gian, biến cục bộ nằm trong register, JIT tối ưu tốt. Stream lồng ba collector chậm hơn vì chuỗi Sink dài và boxing ở {{summingLong}} (trả {{Long}}). Chênh lệch tuyệt đối nhỏ, nhưng trong hot path gọi hàng nghìn lần mỗi giây thì cộng dồn.

### Khi nào stream, khi nào for

| Tình huống | Khuyên dùng | Lý do |
|---|---|---|
| Báo cáo đối soát dữ liệu vừa (dưới ~100k), cần đọc dễ | Stream + Collectors | Tường minh, một lượt duyệt, dễ bảo trì |
| Hot path dữ liệu lớn (triệu dòng), collector lồng sâu | Vòng for + {{HashMap}} | Nhanh hơn, ít object rác |
| Cần cả hai nhóm luôn tồn tại | {{partitioningBy}} hoặc for có khởi tạo sẵn | partitioningBy tự sinh; for phải tự tạo |
| Chỉ cần tổng/đếm đơn giản | Vòng for trên primitive | Nhanh nhất |

### Pitfall
- {{groupingBy}} ném {{NullPointerException}} nếu hàm phân lớp trả về null (key null không hợp lệ) — lọc hoặc gán key mặc định trước.
- {{partitioningBy}} luôn trả **cả hai** key; bản for tự viết phải tự khởi tạo cả hai, nếu không sẽ thiếu key.
- {{teeing}} chỉ nhận **hai** collector; ba chỉ số phải lồng.
- {{summingLong}} trả {{Long}} (boxing); nếu ghép vào record dùng {{long}} thì tự unbox, cẩn thận null khi nhóm rỗng ({{summingLong}} trả 0 nên an toàn).
- Dùng {{double}} cho tiền: sai số làm tròn; tiền thật dùng {{BigDecimal}} hoặc {{long}} xu.

### Ví dụ đời thực
Dịch vụ ví điện tử đối soát 2 triệu giao dịch mỗi đêm so với sao kê ngân hàng. Bản đầu dùng stream lồng groupingBy + partitioningBy + teeing; chạy 6 phút, tăng CPU và tạo nhiều object rác. Đổi phần tính sang vòng for + {{HashMap}} một lượt (điền {{long[]}} rồi dựng record), phần đọc dễ giữ stream cho báo cáo tổng hợp. Kết quả: thời gian giảm còn ~2 phút, CPU giảm, p99 của job ổn định. Bài học: stream cho báo cáo vừa và dễ đọc, for cho hot path dữ liệu lớn.

> Senior tip: viết stream trước cho rõ ràng; nếu profiler/JMH chỉ ra nút thắt trong hot path hoặc collector lồng quá sâu, chuyển sang vòng for + {{HashMap}} một lượt. Luôn đo trên dữ liệu production-like, đừng đoán.

### Liên hệ phỏng vấn
Interviewer hay hỏi: groupingBy + partitioningBy + teeing kết hợp ra sao, teeing nhận bao nhiêu collector, vì sao collector lồng sâu chậm, vòng for + HashMap nhanh hơn bao nhiêu, khi nào chọn stream khi nào chọn for, partitioningBy khác groupingBy ở chỗ hữu ích nào, groupingBy gặp key null thì sao. Bài tập 1 dựng báo cáo bằng stream ba collector; bài tập 2 dựng cùng báo cáo bằng vòng for + HashMap một lượt để so sánh.`,
  exercises: [
    {
      title: 'Đối soát bằng stream: groupingBy + partitioningBy + teeing',
      prompt: `Cho {{record Txn(String id, String accountId, long amountCents, long expectedCents)}} và {{record ReconStats(long count, long totalActualCents, long totalDiffCents)}}. Viết {{ReconStream.report(List<Txn> txns)}} trả về {{Map<String, Map<Boolean, ReconStats>>}}: accountId → (khớp hay không → stats).
- Giao dịch **khớp** khi {{amountCents == expectedCents}} (key {{true}}), ngược lại key {{false}}.
- {{totalDiffCents}} = tổng ({{amountCents - expectedCents}}) của nhóm.
- Dùng **một stream** với {{groupingBy}} + {{partitioningBy}} + {{teeing}} (lồng nếu cần).
- {{partitioningBy}} phải làm cả hai key {{true}} và {{false}} luôn có mặt, kể cả khi nhóm rỗng.
- Danh sách rỗng → map rỗng.`,
      starter: `record Txn(String id, String accountId, long amountCents, long expectedCents) {}
record ReconStats(long count, long totalActualCents, long totalDiffCents) {}

class ReconStream {
    static Map<String, Map<Boolean, ReconStats>> report(List<Txn> txns) {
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
    static Txn t(String id, String acc, long amt, long exp) {
        return new Txn(id, acc, amt, exp);
    }
    public static void main(String[] args) {
        check("danh sach rong -> map rong", () -> {
            eq(true, ReconStream.report(List.of()).isEmpty());
        });
        check("mot giao dich khop", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconStream.report(List.of(t("G1", "A1", 1000, 1000)));
            ReconStats s = r.get("A1").get(true);
            eq(1L, s.count()); eq(1000L, s.totalActualCents()); eq(0L, s.totalDiffCents());
            eq(0L, r.get("A1").get(false).count());
        });
        check("mot giao dich lech", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconStream.report(List.of(t("G1", "A1", 1200, 1000)));
            eq(0L, r.get("A1").get(true).count());
            ReconStats s = r.get("A1").get(false);
            eq(1L, s.count()); eq(1200L, s.totalActualCents()); eq(200L, s.totalDiffCents());
        });
        check("ca hai key luon co mat", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconStream.report(List.of(t("G1", "A1", 1000, 1000)));
            eq(true, r.get("A1").containsKey(true));
            eq(true, r.get("A1").containsKey(false));
        });
        check("nhieu giao dich cung tai khoan", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconStream.report(List.of(
                t("G1", "A1", 1000, 1000), t("G2", "A1", 1500, 1000), t("G3", "A1", 500, 1000)));
            ReconStats khop = r.get("A1").get(true);
            eq(1L, khop.count()); eq(1000L, khop.totalActualCents()); eq(0L, khop.totalDiffCents());
            ReconStats lech = r.get("A1").get(false);
            eq(2L, lech.count()); eq(2000L, lech.totalActualCents()); eq(500L + (-500L), lech.totalDiffCents());
        });
        check("nhieu tai khoan tach map", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconStream.report(List.of(
                t("G1", "A1", 1000, 1000), t("G2", "A2", 2000, 1000)));
            eq(2, r.size());
            eq(1000L, r.get("A2").get(false).totalDiffCents());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Txn(String id, String accountId, long amountCents, long expectedCents) {}
record ReconStats(long count, long totalActualCents, long totalDiffCents) {}

class ReconStream {
    static Map<String, Map<Boolean, ReconStats>> report(List<Txn> txns) {
        return txns.stream().collect(Collectors.groupingBy(
            Txn::accountId,
            Collectors.partitioningBy(
                t -> t.amountCents() == t.expectedCents(),
                Collectors.teeing(
                    Collectors.teeing(
                        Collectors.counting(),
                        Collectors.summingLong(Txn::amountCents),
                        (cnt, sum) -> new long[] { cnt, sum }),
                    Collectors.summingLong(t -> t.amountCents() - t.expectedCents()),
                    (pair, diff) -> new ReconStats(pair[0], pair[1], diff)
                )
            )
        ));
    }
}`,
      hints: [
        'Cấp ngoài: {{groupingBy(Txn::accountId, ...)}}; cấp giữa: {{partitioningBy(t -> t.amountCents() == t.expectedCents(), ...)}}.',
        'teeing chỉ nhận 2 collector, nên 3 chỉ số phải lồng: {{teeing(teeing(counting(), summingLong(amount), (cnt,sum) -> ...), summingLong(diff), (pair,diff) -> ...)}}.',
        '{{partitioningBy}} tự sinh cả hai key true/false; không cần getOrDefault.',
      ],
      explain: `Ba collector lồng nhau cho báo cáo đối soát **một lượt duyệt**: groupingBy chia theo tài khoản, partitioningBy chia khớp/lệch (luôn đủ hai key), teeing gộp ba chỉ số. Vì {{teeing}} chỉ nhận hai collector, lớp trong gộp {{counting}} và {{summingLong(amountCents)}} thành một {{long[]}} tạm; lớp ngoài gộp {{long[]}} đó với {{summingLong(amountCents - expectedCents)}} rồi dựng {{ReconStats}}.

{{partitioningBy}} khác {{groupingBy}} theo predicate ở chỗ luôn có cả hai key, nên không sợ NPE khi nhóm rỗng. {{summingLong}} trả 0 cho nhóm rỗng nên {{totalDiffCents}} an toàn.

Lỗi hay gặp: gọi {{teeing}} ba collector trực tiếp (không compile, phải lồng); quên {{partitioningBy}} làm mất key; dùng {{groupingBy}} với key null (ném NPE); dùng {{double}} cho tiền.`,
    },
    {
      title: 'Đối soát bằng vòng for + HashMap một lượt (bản nhanh cho hot path)',
      prompt: `Vẫn {{record Txn}} và {{record ReconStats}} như trên. Viết {{ReconFor.report(List<Txn> txns)}} trả về {{Map<String, Map<Boolean, ReconStats>>}} với cùng ý nghĩa:
- Giao dịch khớp khi {{amountCents == expectedCents}} (key {{true}}), ngược lại {{false}}.
- {{totalDiffCents}} = tổng ({{amountCents - expectedCents}}).
- **Bắt buộc dùng vòng for** (không Stream), điền vào {{HashMap}} một lượt rồi dựng {{ReconStats}}.
- Mỗi tài khoản phải có **cả hai key** {{true}} và {{false}} (khởi tạo sẵn), kể cả khi nhóm rỗng.
- Danh sách rỗng → map rỗng.`,
      starter: `record Txn(String id, String accountId, long amountCents, long expectedCents) {}
record ReconStats(long count, long totalActualCents, long totalDiffCents) {}

class ReconFor {
    static Map<String, Map<Boolean, ReconStats>> report(List<Txn> txns) {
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
    static Txn t(String id, String acc, long amt, long exp) {
        return new Txn(id, acc, amt, exp);
    }
    public static void main(String[] args) {
        check("danh sach rong -> map rong", () -> {
            eq(true, ReconFor.report(List.of()).isEmpty());
        });
        check("mot giao dich khop", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconFor.report(List.of(t("G1", "A1", 1000, 1000)));
            ReconStats s = r.get("A1").get(true);
            eq(1L, s.count()); eq(1000L, s.totalActualCents()); eq(0L, s.totalDiffCents());
            eq(0L, r.get("A1").get(false).count());
        });
        check("mot giao dich lech", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconFor.report(List.of(t("G1", "A1", 1200, 1000)));
            eq(0L, r.get("A1").get(true).count());
            ReconStats s = r.get("A1").get(false);
            eq(1L, s.count()); eq(1200L, s.totalActualCents()); eq(200L, s.totalDiffCents());
        });
        check("ca hai key luon co mat", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconFor.report(List.of(t("G1", "A1", 1000, 1000)));
            eq(true, r.get("A1").containsKey(true));
            eq(true, r.get("A1").containsKey(false));
        });
        check("nhieu giao dich cung tai khoan", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconFor.report(List.of(
                t("G1", "A1", 1000, 1000), t("G2", "A1", 1500, 1000), t("G3", "A1", 500, 1000)));
            ReconStats khop = r.get("A1").get(true);
            eq(1L, khop.count()); eq(1000L, khop.totalActualCents());
            ReconStats lech = r.get("A1").get(false);
            eq(2L, lech.count()); eq(2000L, lech.totalActualCents()); eq(0L, lech.totalDiffCents());
        });
        check("nhieu tai khoan tach map", () -> {
            Map<String, Map<Boolean, ReconStats>> r = ReconFor.report(List.of(
                t("G1", "A1", 1000, 1000), t("G2", "A2", 2000, 1000)));
            eq(2, r.size());
            eq(1000L, r.get("A2").get(false).totalDiffCents());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Txn(String id, String accountId, long amountCents, long expectedCents) {}
record ReconStats(long count, long totalActualCents, long totalDiffCents) {}

class ReconFor {
    static Map<String, Map<Boolean, ReconStats>> report(List<Txn> txns) {
        Map<String, Map<Boolean, long[]>> acc = new HashMap<>();
        for (Txn t : txns) {
            Map<Boolean, long[]> inner = acc.computeIfAbsent(t.accountId(), k -> {
                Map<Boolean, long[]> m = new HashMap<>();
                m.put(true, new long[3]);   // count, totalActual, totalDiff
                m.put(false, new long[3]);
                return m;
            });
            boolean matched = t.amountCents() == t.expectedCents();
            long[] s = inner.get(matched);
            s[0]++;
            s[1] += t.amountCents();
            s[2] += t.amountCents() - t.expectedCents();
        }
        Map<String, Map<Boolean, ReconStats>> out = new LinkedHashMap<>();
        for (Map.Entry<String, Map<Boolean, long[]>> e : acc.entrySet()) {
            Map<Boolean, ReconStats> inner = new LinkedHashMap<>();
            for (Map.Entry<Boolean, long[]> e2 : e.getValue().entrySet()) {
                long[] s = e2.getValue();
                inner.put(e2.getKey(), new ReconStats(s[0], s[1], s[2]));
            }
            out.put(e.getKey(), inner);
        }
        return out;
    }
}`,
      hints: [
        'Dùng {{computeIfAbsent}} để tạo {{long[3]}} cho mỗi (tài khoản, matched); khởi tạo sẵn cả true và false.',
        'Cộng dồn: {{s[0]++}} đếm, {{s[1] += amountCents}}, {{s[2] += amountCents - expectedCents}}.',
        'Sau vòng for, chuyển {{long[]}} sang {{ReconStats}} (không dùng Stream).',
      ],
      explain: `Bản for điền thẳng vào {{HashMap}} một lượt: {{long[3]}} giữ (count, tổng thực tế, tổng chênh lệch), không boxing, không object trung gian, không chuỗi Sink. Vì yêu cầu cả hai key luôn có mặt, ta khởi tạo sẵn {{true}} và {{false}} cho mỗi tài khoản — đây là việc mà {{partitioningBy}} làm tự động, còn for phải tự làm.

Sau khi gom, một vòng chuyển đổi (không phải hot path) dựng {{ReconStats}} bất biến. Toàn bộ không dùng Stream.

Lỗi hay gặp: quên khởi tạo key {{false}} (thiếu key, khác partitioningBy); dùng {{getOrDefault}} sai; cộng {{double}} cho tiền; quên rằng {{long[]}} là mutable nên phải đọc giá trị sau khi đã cộng hết.`,
    },
  ],
  check: [
    {
      q: '{{Collectors.teeing(c1, c2, merger)}} nhận bao nhiêu collector mỗi lần?',
      options: ['1', '2', '3', 'Không giới hạn'],
      answer: 1,
      explain: 'teeing chỉ nhận đúng 2 collector. Ba chỉ số trở lên phải lồng teeing (collector thứ 3 bọc trong teeing ngoài) hoặc dùng collectingAndThen/custom collector.',
    },
    {
      q: 'Điểm khác biệt hữu ích của partitioningBy so với groupingBy theo predicate?',
      options: [
        'Nhanh hơn',
        'Chỉ chia được 3 nhóm',
        'Luôn có cả key true và false trong map',
        'Trả về List thay vì Map',
      ],
      answer: 2,
      explain: 'partitioningBy luôn chứa cả hai khóa Boolean; nhóm không có phần tử vẫn có value (list rỗng hoặc 0 khi counting), nên không cần getOrDefault. Nó chỉ chia được đúng 2 nhóm.',
    },
    {
      q: 'Vì sao collector lồng sâu (groupingBy + partitioningBy + teeing) thường chậm hơn vòng for + HashMap?',
      options: [
        'Vì stream không được phép dùng HashMap',
        'Vì mỗi phần tử phải đi qua chuỗi Sink dài và có boxing, còn for điền thẳng một lượt',
        'Vì teeing luôn sai kết quả',
        'Vì vòng for không cần kiểm tra null',
      ],
      answer: 1,
      explain: 'Collector lồng nhau tạo chuỗi Sink: mỗi phần tử đi qua nhiều lớp xử lý, cộng boxing ở các collector lá. Vòng for + HashMap điền thẳng, không object trung gian, biến cục bộ trong register. teeing cho kết quả đúng; stream vẫn dùng được HashMap; và kiểm tra null là việc của lập trình viên.',
    },
    {
      q: '{{Collectors.groupingBy}} gặp hàm phân lớp trả về null thì làm gì?',
      options: [
        'Bỏ qua phần tử',
        'Ném NullPointerException',
        'Tự gán key rỗng',
        'Đưa vào nhóm false',
      ],
      answer: 1,
      explain: 'groupingBy yêu cầu key không null và ném NullPointerException nếu classifier trả null. Phải lọc hoặc gán key mặc định trước khi nhóm. "Đưa vào nhóm false" là hành vi của partitioningBy theo predicate, không phải groupingBy với key null.',
    },
  ],
  related: ['modern-008', 'modern-016', 'modern-067'],
  tags: ['Stream', 'Collectors', 'groupingBy', 'partitioningBy', 'teeing', 'performance', 'vong for'],
},
{
  id: 'lesson-modern-020',
  track: 'modern',
  order: 20,
  title: 'Ghép chuỗi kiểm tra thanh toán bằng sealed Result: dừng ngay ở lỗi đầu (short-circuit), gom lỗi khi cần, và ánh xạ Result ra HTTP ở biên API',
  level: 'senior',
  minutes: 40,
  goals: [
    'Viết một chuỗi nhiều bước phụ thuộc nhau (phân tích số tiền → kiểm tra hạn mức → kiểm tra số dư → trừ tiền) trả về sealed Result, bước sau chỉ chạy khi bước trước thành công',
    'Phân biệt short-circuit (dừng ở lỗi đầu tiên) với accumulate (gom mọi lỗi rồi trả một lượt) và chọn đúng theo ngữ cảnh',
    'Ánh xạ Result thành HTTP status/body ở biên API bằng switch pattern có guard when (Java 21), để controller không phải ném hay lộ exception nghiệp vụ',
  ],
  body: `**Tóm tắt:** Một nghiệp vụ như trừ tiền có nhiều bước **phụ thuộc nhau**: phải phân tích được số tiền hợp lệ mới kiểm tra được hạn mức, phải qua hạn mức mới kiểm tra số dư, và chỉ trừ tiền khi mọi bước trước đều qua. Bài này dạy cách ghép các bước đó bằng một sealed Result (kết quả bị niêm phong): mỗi bước sai nghiệp vụ thì **dừng ngay** và trả về biến thể lỗi tương ứng (short-circuit), còn form nhập liệu nhiều trường độc lập thì lại nên **gom hết lỗi** (accumulate) để người dùng sửa một lần. Cuối bài, Result được ánh xạ ra HTTP status ở biên API bằng switch pattern có guard {{when}} trên Java 21.

### Result là gì, nhắc lại trong 30 giây
Result là kiểu trả về thay exception cho **lỗi nghiệp vụ dự đoán được**: thay vì ném, hàm trả một object thuộc sealed interface, trong đó mỗi biến thể là một khả năng duy nhất của kết quả. Với thanh toán, ta có ba khả năng:

~~~java
sealed interface PaymentResult permits Approved, Declined, InvalidInput {}

record Approved(long chargedCents) implements PaymentResult {}
record Declined(String code, boolean retryable) implements PaymentResult {}
record InvalidInput(String reason) implements PaymentResult {}
~~~

- {{Approved}}: trừ tiền thành công, mang số tiền đã trừ.
- {{Declined}}: bị từ chối vì lý do nghiệp vụ (hết số dư, vượt hạn mức), kèm mã lỗi và cờ {{retryable}} — thử lại có được không.
- {{InvalidInput}}: dữ liệu đầu vào không hợp lệ (không phải số, số âm).

Đây là "hợp đồng" tường minh: đọc chữ ký hàm là biết mọi kết quả có thể xảy ra, caller buộc phải xử lý hết thay vì quên mất một nhánh {{catch}}.

### Ghép chuỗi short-circuit: bước sau phụ thuộc bước trước
Hãy tưởng tượng các công tắc điện nối tiếp trong một mạch: công tắc đầu hở thì cả mạch hở, đèn không sáng, và ta không cần kiểm tra các công tắc sau. Ghép chuỗi kiểm tra cũng vậy. Nếu số tiền không phân tích được thành số, việc kiểm tra số dư là **vô nghĩa**; nếu đã vượt hạn mức thì cố trừ tiền là **nguy hiểm** (trừ nhầm hoặc trừ hai lần khi thử lại).

Cách viết đơn giản và rõ nhất trên Java 17 là early return (trả sớm) bằng {{instanceof}} pattern:

~~~java
static PaymentResult process(String amountText, long balanceCents) {
    long amount;
    try {
        amount = Long.parseLong(amountText);          // bước 1: phân tích
    } catch (NumberFormatException | NullPointerException e) {
        return new InvalidInput("Số tiền không hợp lệ");  // dừng ngay
    }
    if (amount <= 0) return new InvalidInput("Số tiền phải dương"); // dừng ngay
    if (amount > LIMIT_CENTS) return new Declined("LIMIT_EXCEEDED", false); // dừng ngay
    if (amount > balanceCents) return new Declined("INSUFFICIENT_FUNDS", false); // dừng ngay
    return new Approved(amount);                        // mọi bước qua mới tới đây
}
~~~

Nguyên tắc đặt tên cho hành vi này là **short-circuit** (điện tắt ngay khi gặp điểm hở đầu tiên): lỗi đầu tiên gặp được trả về và các bước sau **không chạy**. Đây chính là hành vi "dừng ở lỗi đầu" mà bài tập 1 bắt bạn viết.

### Hai cách ghép khi tách hàm nhỏ: map và flatMap
Khi mỗi bước tách thành một hàm riêng trả Result, việc ghép chuỗi được rút gọn bằng hai phép biến đổi trên một Result tổng quát {{Result<T>}} có hai biến thể {{Ok(value)}} và {{Err(code)}}:

- {{map(f)}}: nếu là Ok thì áp {{f}} cho giá trị; nếu là Err thì giữ nguyên Err, không gọi {{f}}.
- {{flatMap(f)}}: giống map nhưng {{f}} tự trả Result, nên dùng để nối bước trả Result vào bước trả Result (phân tích → kiểm tra → trừ tiền).

~~~java
// Minh hoạ ý tưởng generic (bài tập dùng sealed cụ thể để dễ kiểm tra)
Result<Long> parsed = parseAmount(text);                 // Ok(amount) hoặc Err(...)
Result<Long> checked = parsed.flatMap(a -> checkLimit(a));      // Err thì dừng, không gọi checkLimit
Result<Long> charged = checked.flatMap(a -> charge(a, balance)); // Err thì dừng tiếp
~~~

flatMap tự động mang tính short-circuit: Err đi qua bao nhiêu bước cũng không kích hoạt bước nào. Điểm phải cẩn trọng: nếu một hàm con **ném** exception (ví dụ mất kết nối DB trong lúc trừ tiền) thì flatMap không bắt được — lỗi kỹ thuật đó vẫn lan ra ngoài như exception. Đó là ranh giới đúng: Result cho lỗi nghiệp vụ, exception cho lỗi hạ tầng (xem mục Pitfall).

### Short-circuit hay accumulate: chọn theo ngữ cảnh

| Ngữ cảnh | Chọn | Vì sao |
|---|---|---|
| Chuỗi thanh toán: phân tích → hạn mức → số dư → trừ tiền | Short-circuit | Bước sau phụ thuộc bước trước; chạy tiếp khi đã sai có thể trừ tiền nhầm |
| Form đăng ký: tên, email, mật khẩu, số điện thoại | Accumulate | Các trường độc lập; gom hết lỗi để người dùng sửa một lần, khỏi qua lại nhiều vòng |
| Kiểm tra từng dòng import | Accumulate theo dòng | Cần danh sách dòng lỗi kèm số dòng để đối chiếu, không dừng ở dòng đầu |

 Accumulate thường được mô hình bằng một danh sách lỗi {{List<String>}} trong biến thể lỗi, còn short-circuit chỉ mang **một** lỗi đầu tiên. Đừng trộn hai cách trong cùng một chuỗi: nửa accumulate nửa short-circuit sẽ vừa thiếu thông tin vừa khó suy luận.

### Ánh xạ Result ra HTTP ở biên API bằng switch có guard (Java 21)
Service trả Result; controller (lớp nhận HTTP request và trả HTTP response) không nên ném exception nghiệp vụ lên trên rồi cầu may một exception handler xử lý. Thay vào đó, ánh xạ tường minh từng biến thể thành HTTP status:

~~~java
// Java 21: switch pattern matching với guard when
record HttpResponse(int status, String body) {}

static HttpResponse toResponse(PaymentResult r) {
    return switch (r) {
        case Approved(long charged) -> new HttpResponse(200, "OK " + charged);
        case InvalidInput(String reason) -> new HttpResponse(400, reason);
        case Declined(String code, boolean retryable) when retryable ->
            new HttpResponse(503, "RETRYABLE " + code);   // tạm thời: client thử lại sau
        case Declined(String code, boolean retryable) ->
            new HttpResponse(402, "DECLINED " + code);    // từ chối dứt điểm: không thử lại
    };
}
~~~

Ba điểm kỹ thuật đáng chú ý:
- **Guard {{when}}**: biểu thức boolean đặt sau pattern, dùng chính các biến đã bóc ra trong pattern (ở đây là {{retryable}}). Chỉ có trong switch pattern matching của Java 21; Java 17 phải viết if lồng bên trong nhánh.
- **Thứ tự case**: case có guard phải đứng **trước** case tổng quát cùng kiểu, nếu không case sau thành không tới được (unreachable) và compiler báo lỗi.
- **Exhaustiveness**: sealed hierarchy giúp compiler biết đủ ba biến thể; thiếu một nhánh là lỗi biên dịch, thêm biến thể mới {{Unavailable}} vào permits thì mọi switch cũ phải sửa ngay — đây là lưới an toàn mà if-else không có.

Sơ đồ luồng xử lý:

~~~flow
title: Payment processing - short-circuit and HTTP mapping
inp[Input amountText + balance] -> parse[Step 1: parse amount]
parse -> check1{Valid?}
check1 -> inv[InvalidInput - HTTP 400]: no
check1 -> limit[Step 2: check limit]
limit -> check2{Valid?}
check2 -> dec[Declined - HTTP 402/503]: no
check2 -> bal[Step 3: check balance, charge]
bal -> ok[Approved - HTTP 200]: yes
bal -> dec
~~~

### Ví dụ đời thực
Cổng thanh toán của một ví điện tử trả hai loại từ chối khác hẳn nhau: ngân hàng bảo trì (thử lại sau vài phút sẽ được) và thẻ hết tiền thật (thử lại ngay cũng vô ích). Hệ thống cũ gom cả hai thành một {{PaymentException}} và controller trả **500** cho mọi từ chối. Hậu quả: khách tưởng hệ thống lỗi, gọi tổng đài quá tải, và ứng dụng di động tự retry mù quáng cả những từ chối dứt điểm — có khách bị cổng ngân hàng tạm khoá thẻ vì thử lại quá nhiều lần trong một phút. Sau khi chuyển sang sealed {{PaymentResult}} với cờ {{retryable}} và ánh xạ ở biên API (503 kèm mã RETRYABLE cho tạm thời, 402 cho dứt điểm), tỉ lệ khiếu nại "lỗi hệ thống" giảm mạnh trong số liệu minh hoạ nội bộ, và client chỉ retry khi được phép. Bài học: mã lỗi nghiệp vụ là dữ liệu, phải mang theo thông tin "có thử lại được không" chứ không gói chung vào một exception.

### Pitfall
- **Đưa lỗi hạ tầng vào Declined**: DB timeout hay mạng chập chờn trong lúc trừ tiền không phải từ chối nghiệp vụ. Nếu gói vào Declined(retryable=false), hệ thống tưởng khách hết tiền và mất giao dịch oan. Lỗi hạ tầng nên ném exception (để có stack trace cho điều tra) hoặc một biến thể riêng {{Unavailable}} với HTTP 503.
- **Viết if-else quên một biến thể**: thêm biến thể mới vào sealed mà if-else cũ không có nhánh cho nó sẽ lặng lẽ rơi xuống else. Switch pattern trên Java 21 bắt lỗi này tại compile-time.
- **Đặt case tổng quát trước case có guard**: case {{Declined(...)}} không guard đứng trước sẽ nuốt hết, case guard phía sau trở thành unreachable và compiler báo lỗi.
- **Retry khi retryable=false**: từ chối dứt điểm (hết số dư, thẻ bị khoá) mà vẫn gọi lại cổng thanh toán vừa tốn chi phí vừa có thể làm khách bị khoá thẻ thêm.
- **Nuốt lỗi bằng catch rồi trả Approved mặc định**: biến mọi sai thành thành công là thảm hoạ kiểm toán; Result chỉ có giá trị khi mọi nhánh lỗi đều được caller xử lý.

### Liên hệ phỏng vấn
Interviewer hay hỏi: short-circuit khác accumulate ở chỗ nào và khi nào chọn cái nào; map khác flatMap ra sao; guard when dùng để làm gì và vì sao case có guard phải đứng trước; exception handler chung ở controller so với ánh xạ tường minh Result ra HTTP thì cách nào rõ hợp đồng hơn; lỗi hạ tầng (DB timeout) nên đi qua Result hay exception; vì sao không retry mọi Declined. Bài tập 1 viết chuỗi short-circuit bằng Java 17 (instanceof), bài tập 2 viết hàm ánh xạ Result ra HTTP — trên Java 21 cùng hàm đó viết bằng switch có guard như trong thân bài.
`,
  exercises: [
    {
      title: 'Chuỗi thanh toán short-circuit: phân tích, hạn mức, số dư, trừ tiền',
      prompt: 'Cho sealed interface {{PaymentResult}} với {{Approved(long chargedCents)}}, {{Declined(String code, boolean retryable)}}, {{InvalidInput(String reason)}}.\n\nViết {{PaymentFlow.process(String amountText, long balanceCents)}} theo đúng thứ tự short-circuit (gặp lỗi thì dừng ngay, không chạy bước sau):\n- {{amountText}} null, rỗng, hoặc không phân tích được thành số nguyên → {{InvalidInput}}\n- Số tiền <= 0 → {{InvalidInput}}\n- Số tiền vượt hạn mức giao dịch **20_000_000** xu → {{Declined("LIMIT_EXCEEDED", false)}}\n- Số tiền lớn hơn số dư → {{Declined("INSUFFICIENT_FUNDS", false)}}\n- Còn lại → {{Approved(amount)}}\n\nDùng {{instanceof}} pattern (Java 17), không ném exception cho các lỗi nghiệp vụ trên.',
      starter: `sealed interface PaymentResult permits Approved, Declined, InvalidInput {}
record Approved(long chargedCents) implements PaymentResult {}
record Declined(String code, boolean retryable) implements PaymentResult {}
record InvalidInput(String reason) implements PaymentResult {}

class PaymentFlow {
    static PaymentResult process(String amountText, long balanceCents) {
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
        check("hop le -> Approved dung so tien", () -> {
            PaymentResult r = PaymentFlow.process("1500000", 5_000_000L);
            eq(true, r instanceof Approved);
            eq(1_500_000L, ((Approved) r).chargedCents());
        });
        check("khong phai so -> InvalidInput", () -> {
            eq(true, PaymentFlow.process("abc", 5_000_000L) instanceof InvalidInput);
        });
        check("null -> InvalidInput, khong nem exception", () -> {
            eq(true, PaymentFlow.process(null, 5_000_000L) instanceof InvalidInput);
        });
        check("so am va bang 0 -> InvalidInput", () -> {
            eq(true, PaymentFlow.process("-100", 5_000_000L) instanceof InvalidInput);
            eq(true, PaymentFlow.process("0", 5_000_000L) instanceof InvalidInput);
        });
        check("vuot han muc -> Declined LIMIT_EXCEEDED khong retry", () -> {
            PaymentResult r = PaymentFlow.process("25000000", 99_000_000L);
            eq(true, r instanceof Declined);
            Declined d = (Declined) r;
            eq("LIMIT_EXCEEDED", d.code()); eq(false, d.retryable());
        });
        check("het so du -> Declined INSUFFICIENT_FUNDS", () -> {
            PaymentResult r = PaymentFlow.process("5000000", 1_000_000L);
            eq(true, r instanceof Declined);
            eq("INSUFFICIENT_FUNDS", ((Declined) r).code());
            eq(false, ((Declined) r).retryable());
        });
        check("dung han muc van duoc duyet", () -> {
            PaymentResult r = PaymentFlow.process("20000000", 20_000_000L);
            eq(true, r instanceof Approved);
        });
        check("short-circuit: so tien sai khong kiem tra so du", () -> {
            eq(true, PaymentFlow.process("xyz", 0L) instanceof InvalidInput);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface PaymentResult permits Approved, Declined, InvalidInput {}
record Approved(long chargedCents) implements PaymentResult {}
record Declined(String code, boolean retryable) implements PaymentResult {}
record InvalidInput(String reason) implements PaymentResult {}

class PaymentFlow {
    static final long LIMIT_CENTS = 20_000_000L;

    static PaymentResult process(String amountText, long balanceCents) {
        long amount;
        try {
            amount = Long.parseLong(amountText);
        } catch (NumberFormatException | NullPointerException e) {
            return new InvalidInput("Số tiền không hợp lệ");
        }
        if (amount <= 0) return new InvalidInput("Số tiền phải dương");
        if (amount > LIMIT_CENTS) return new Declined("LIMIT_EXCEEDED", false);
        if (amount > balanceCents) return new Declined("INSUFFICIENT_FUNDS", false);
        return new Approved(amount);
    }
}`,
      hints: [
        'Phân tích bằng {{Long.parseLong}} trong try/catch; bắt cả {{NullPointerException}} vì parseLong(null) ném NPE.',
        'Đúng thứ tự short-circuit: phân tích → dương → hạn mức 20_000_000 → số dư → Approved. Mỗi bước sai trả về biên bản lỗi ngay.',
      ],
      explain: 'Thứ tự bước là cốt lõi: phân tích hỏng thì không có số nào để so hạn mức hay số dư; vượt hạn mức thì không được trừ tiền dù số dư đủ. Early return giữ đúng short-circuit mà không cần biến tạm. {{Long.parseLong(null)}} ném {{NullPointerException}} (không phải {{NumberFormatException}}) nên phải bắt cả hai, hoặc kiểm tra null trước.\n\nLỗi hay gặp: kiểm tra số dư trước hạn mức (test vượt hạn mức nhưng hết số dư sẽ cho mã sai); quên chặn số <= 0 (số âm qua được bước số dư và bị "trừ" thành cộng tiền); ném exception thay vì trả InvalidInput khiến caller phải try/catch.',
    },
    {
      title: 'Ánh xạ PaymentResult ra HTTP ở biên API',
      prompt: 'Cho sealed {{PaymentResult}} như bài trước và {{record HttpResponse(int status, String body)}}. Viết {{HttpMapper.toResponse(PaymentResult r)}}:\n- {{Approved(charged)}} → status **200**, body là chuỗi OK cộng chargedCents (ví dụ OK 1500)\n- {{InvalidInput(reason)}} → status **400**, body là {{reason}}\n- {{Declined(code, retryable=true)}} → status **503**, body là RETRYABLE cộng code\n- {{Declined(code, retryable=false)}} → status **402**, body là DECLINED cộng code\n- {{r}} null → status **400**, body {{INVALID}}\n\nDùng {{instanceof}} pattern (Java 17). Đây là bản Java 17 của switch có guard {{when}} trong thân bài.',
      starter: `sealed interface PaymentResult permits Approved, Declined, InvalidInput {}
record Approved(long chargedCents) implements PaymentResult {}
record Declined(String code, boolean retryable) implements PaymentResult {}
record InvalidInput(String reason) implements PaymentResult {}
record HttpResponse(int status, String body) {}

class HttpMapper {
    static HttpResponse toResponse(PaymentResult r) {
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
        check("Approved -> 200 OK kem so tien", () -> {
            HttpResponse h = HttpMapper.toResponse(new Approved(1500));
            eq(200, h.status()); eq("OK 1500", h.body());
        });
        check("InvalidInput -> 400 kem reason", () -> {
            HttpResponse h = HttpMapper.toResponse(new InvalidInput("So tien khong hop le"));
            eq(400, h.status()); eq("So tien khong hop le", h.body());
        });
        check("Declined retryable -> 503 RETRYABLE", () -> {
            HttpResponse h = HttpMapper.toResponse(new Declined("BANK_MAINTENANCE", true));
            eq(503, h.status()); eq("RETRYABLE BANK_MAINTENANCE", h.body());
        });
        check("Declined khong retry -> 402 DECLINED", () -> {
            HttpResponse h = HttpMapper.toResponse(new Declined("INSUFFICIENT_FUNDS", false));
            eq(402, h.status()); eq("DECLINED INSUFFICIENT_FUNDS", h.body());
        });
        check("null -> 400 INVALID", () -> {
            HttpResponse h = HttpMapper.toResponse(null);
            eq(400, h.status()); eq("INVALID", h.body());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface PaymentResult permits Approved, Declined, InvalidInput {}
record Approved(long chargedCents) implements PaymentResult {}
record Declined(String code, boolean retryable) implements PaymentResult {}
record InvalidInput(String reason) implements PaymentResult {}
record HttpResponse(int status, String body) {}

class HttpMapper {
    static HttpResponse toResponse(PaymentResult r) {
        if (r == null) return new HttpResponse(400, "INVALID");
        if (r instanceof Approved a) return new HttpResponse(200, "OK " + a.chargedCents());
        if (r instanceof InvalidInput i) return new HttpResponse(400, i.reason());
        if (r instanceof Declined d) {
            return d.retryable()
                ? new HttpResponse(503, "RETRYABLE " + d.code())
                : new HttpResponse(402, "DECLINED " + d.code());
        }
        throw new IllegalArgumentException("unknown result: " + r);
    }
}`,
      hints: [
        'Kiểm tra null trước vì {{instanceof}} với null luôn false.',
        'Trong nhánh Declined, rẽ theo {{d.retryable()}}: đúng → 503, sai → 402. Đây là phần mà Java 21 viết bằng guard {{when retryable}}.',
      ],
      explain: 'Hàm này là "biên API": nó dịch kết quả nghiệp vụ sang giao thức HTTP một lần duy nhất, controller phía trên không cần biết PaymentResult. Nhánh null phải chặn đầu, không thì rơi xuống lệnh throw cuối với thông báo sai bản chất.\n\nTrên Java 21, cùng hàm viết bằng switch pattern có guard (xem thân bài): case Declined có {{when retryable}} phải đứng trước case Declined tổng quát. Lỗi hay gặp: quên rẽ retryable (mọi Declined cùng một status, client retry mù); để null rơi xuống nhánh cuối; dùng if-else trên sealed mà thiếu một biến thể khi hierarchy mở rộng — switch exhaustive sẽ bắt lỗi này.',
    },
  ],
  check: [
    {
      q: 'Short-circuit khác accumulate ở điểm nào?',
      options: [
        'Short-circuit nhanh hơn nên luôn dùng',
        'Short-circuit dừng ở lỗi đầu tiên; accumulate gom mọi lỗi rồi trả một lượt',
        'Accumulate chỉ dùng cho exception',
        'Short-circuit bỏ qua bước kiểm tra cuối cùng',
      ],
      answer: 1,
      explain: 'Short-circuit trả về ngay lỗi đầu gặp và không chạy các bước sau — hợp chuỗi thanh toán phụ thuộc nhau. Accumulate chạy hết các bước độc lập và gom mọi lỗi — hợp form đăng ký để người dùng sửa một lượt. Short-circuit không "nhanh hơn nên luôn dùng": chọn theo việc bước sau có phụ thuộc bước trước hay không.',
    },
    {
      q: 'Vì sao case Declined có guard when retryable phải đứng trước case Declined không guard trong switch pattern?',
      options: [
        'Để compiler chạy case guard trước cho nhanh',
        'Vì case tổng quát đứng trước sẽ nuốt hết, khiến case guard không tới được và compiler báo lỗi unreachable',
        'Vì guard chỉ được dùng một lần',
        'Không bắt buộc, đặt đâu cũng được',
      ],
      answer: 1,
      explain: 'Switch pattern xét case theo thứ tự: case Declined(...) không guard khớp mọi Declined, nên case guard phía sau không bao giờ tới được và Java báo lỗi unreachable pattern. Ngược lại guard trước, tổng quát sau là hợp lệ — đúng mẫu trong thân bài.',
    },
    {
      q: 'Client nhận Declined với retryable=false thì nên làm gì?',
      options: [
        'Retry ngay tối đa 3 lần',
        'Không retry: báo cho người dùng lý do từ chối dứt điểm',
        'Đổi sang kênh thanh toán khác và trừ tiền lại',
        'Ném exception lên controller',
      ],
      answer: 1,
      explain: 'retryable=false nghĩa là thử lại cũng bị từ chối (hết số dư, thẻ bị khoá, vượt hạn mức): retry vô ích, tốn phí gọi cổng và có thể khiến ngân hàng khoá thẻ thêm. Chỉ retry (sau giãn cách) khi retryable=true như bảo trì tạm thời.',
    },
    {
      q: 'Trong lúc trừ tiền, DB timeout thì nên xử lý thế nào trong mô hình Result này?',
      options: [
        'Gói thành Declined(retryable=false)',
        'Trả Approved để khách không bị gián đoạn',
        'Để exception hạ tầng lan ra (hoặc biến thể Unavailable riêng), không giả dạng từ chối nghiệp vụ',
        'Bỏ qua, coi như trừ tiền thành công',
      ],
      answer: 2,
      explain: 'Timeout là lỗi hệ thống bất thường, cần stack trace để điều tra và không được khẳng định nghiệp vụ nào (chưa chắc đã chưa trừ tiền). Gói thành Declined dứt điểm sẽ báo sai cho khách; coi như thành công là thảm hoạ kiểm toán. Result dành cho lỗi nghiệp vụ dự đoán được.',
    },
  ],
  related: ['modern-008', 'modern-064', 'modern-069'],
  tags: ['Result', 'sealed', 'pattern matching', 'guard', 'short-circuit', 'HTTP'],
},
{
  id: 'lesson-modern-021',
  track: 'modern',
  order: 21,
  title: 'Báo cáo import đơn hàng bằng partitioningBy + groupingBy giữ thứ tự + teeing trong một lượt duyệt — và vì sao stream thua vòng for trên danh sách nhỏ trong hot path',
  level: 'senior',
  minutes: 40,
  goals: [
    'Dùng partitioningBy tách dòng hợp lệ và dòng lỗi trong đúng một lượt duyệt, với cả hai key luôn có mặt kể cả khi một nhóm rỗng',
    'Tính thống kê theo kênh bằng groupingBy dùng mapFactory LinkedHashMap để giữ thứ tự kênh xuất hiện lần đầu, với downstream teeing gộp đếm và cộng tiền',
    'Giải thích vì sao stream chậm hơn vòng for khi pipeline được dựng lại trên danh sách nhỏ bên trong vòng lặp lồng, và khi boxing long thành Long; biết đo bằng JMH thay vì đoán',
  ],
  body: `**Tóm tắt:** Mỗi sáng, hệ thống import một file đơn hàng gồm hàng chục nghìn dòng, mỗi dòng có kênh bán (web, app, cửa hàng), số tiền và cờ hợp lệ đã kiểm tra trước. Báo cáo import cần hai thứ: tổng quan hợp lệ/lỗi của cả file, và thống kê theo từng kênh (số dòng, tổng tiền hợp lệ, tỉ lệ hợp lệ) **giữ nguyên thứ tự kênh xuất hiện lần đầu** trong file. Bài này dựng cả hai bằng partitioningBy và groupingBy kèm teeing trong một lượt duyệt, rồi đi sâu vào câu hỏi ngược lại: vì sao trên danh sách nhỏ nằm trong hot loop (vòng lặp chạy nóng, được gọi liên tục), vòng for lại nhanh hơn stream — và làm sao đo để kết luận thay vì đoán.

### Bối cảnh và dữ liệu
Sau bước kiểm tra từng dòng (bước ngoài phạm vi bài này), ta có danh sách các dòng đã gắn cờ hợp lệ:

~~~java
record ImportLine(String channel, long amountCents, boolean valid) {}
record LineStats(long count, long totalCents) {}
~~~

Yêu cầu báo cáo:
- Toàn file: bao nhiêu dòng hợp lệ, bao nhiêu dòng lỗi, tổng tiền từng loại.
- Theo kênh: tổng số dòng, số dòng hợp lệ, tổng tiền hợp lệ — in theo thứ tự kênh xuất hiện lần đầu trong file (ví dụ WEB rồi APP rồi STORE, đúng như thứ tự đọc file).

### partitioningBy: tách hai nhóm trong một lượt, luôn đủ hai key
partitioningBy chia luồng thành đúng hai nhóm theo một điều kiện boolean: key {{true}} và key {{false}} **luôn có mặt** trong map kết quả, kể cả khi một nhóm rỗng (giá trị lúc đó là kết quả downstream trên luồng rỗng: danh sách rỗng, hoặc 0 với counting/summing). Đây là khác biệt hữu ích so với groupingBy theo cùng điều kiện, vốn chỉ tạo key cho nhóm có phần tử.

~~~java
Map<Boolean, LineStats> split = lines.stream().collect(Collectors.partitioningBy(
    ImportLine::valid,
    Collectors.teeing(
        Collectors.counting(),
        Collectors.summingLong(ImportLine::amountCents),
        (count, total) -> new LineStats(count, total))));
~~~

Đọc mã trên như sau: mỗi dòng đi qua lớp partitioningBy một lần để chọn nhánh; trong mỗi nhánh, teeing gửi **cùng dòng đó** cho hai collector con (đếm và cộng tiền) rồi gộp hai kết quả thành một LineStats. Toàn file chỉ duyệt một lượt. Cách ngây thơ viết ba lần duyệt riêng (đếm hợp lệ, cộng tiền hợp lệ, đếm lỗi) cho cùng kết quả trên danh sách đã nằm trong RAM, nhưng tốn gấp ba lần số lần ghé mỗi phần tử; còn nếu nguồn là stream đọc file hay mạng — chỉ đọc được một lượt — thì cách một lượt là bắt buộc.

### groupingBy giữ thứ tự: tham số mapFactory
Báo cáo theo kênh phải giữ thứ tự xuất hiện lần đầu. groupingBy mặc định tạo HashMap, không đảm bảo thứ tự lặp. Overload ba tham số cho phép truyền nhà máy tạo map (mapFactory):

~~~java
record ChannelStats(long total, long validTotalCents) {}

Map<String, ChannelStats> byChannel = lines.stream().collect(Collectors.groupingBy(
    ImportLine::channel,
    LinkedHashMap::new,                       // giữ thứ tự lần đầu xuất hiện của kênh
    Collectors.teeing(
        Collectors.counting(),
        Collectors.filtering(ImportLine::valid, Collectors.summingLong(ImportLine::amountCents)),
        (total, validTotal) -> new ChannelStats(total, validTotal))));
~~~

Ba chi tiết cần hiểu:
- {{LinkedHashMap::new}} làm map kết quả lặp theo thứ tự chèn: kênh nào được put (gặp) trước thì đứng trước. Không có tham số này, thứ tự kênh trên báo cáo sẽ nhảy lung tung giữa các lần chạy.
- {{filtering(predicate, downstream)}} (có từ Java 9) lọc phần tử trước khi đưa xuống downstream: chỉ dòng hợp lệ mới được đếm/cộng ở collector đó, các dòng còn lại bị bỏ qua mà không cần map thành giá trị giả.
- Tỉ lệ thành công (nếu cần) có thể tính sau khi collect từ {{total}} và {{validCount}} (tính riêng), collector chỉ gom số thô.

Sơ đồ luồng báo cáo:

~~~flow
title: Import report - one pass, keep channel order
lines[Import lines] -> p[partitioningBy valid]
p -> valid[true: valid lines]
p -> invalid[false: invalid lines]
valid -> s1[LineStats count + total]
invalid -> s2[LineStats count + total]
lines -> g[groupingBy channel - LinkedHashMap]
g -> t[teeing: total, validCount, validTotal]
~~~

### Vì sao stream chậm hơn vòng for trên danh sách nhỏ: chi phí dựng pipeline
Đây là góc ít được nhắc: stream không chậm vì "bản chất xấu", mà vì **mỗi lần gọi stream() là một lần dựng cả một pipeline** (đối tượng luồng, chuỗi Sink, lambda được bắt tham số). Chi phí cố định này có thể là vài trăm nano giây tới vài micro giây. Khi bạn tạo stream một lần trên 50 nghìn dòng cho báo cáo, chi phí đó không đáng kể. Nhưng khi bạn tạo stream **bên trong vòng lặp lồng** — ví dụ tính tổng tiền của từng giỏ hàng trong 10 nghìn đơn, mỗi giỏ chỉ có 3 mặt hàng — thì bạn dựng pipeline 10 nghìn lần cho 30 nghìn phần tử: chi phí dựng pipeline áp đảo chi phí tính toán thật. Vòng for trên mảng {{long[]}} không dựng gì cả: cộng thẳng vào biến nguyên thủy trong register (bộ nhớ tạm siêu nhanh của CPU).

Hai nguồn chậm khác cần phân biệt:
- **Boxing**: {{Stream<Long>.collect(summingLong(...))}} trả về {{Long}} (đối tượng đóng hộp số nguyên thủy). Với nguồn nguyên thủy như {{long[]}}, dùng {{Arrays.stream(longArray)}} cho LongStream và {{.sum()}} chạy trên số nguyên thủy trực tiếp, không đóng hộp.
- **parallelStream trên dữ liệu nhỏ**: cơ chế chia việc của ForkJoinPool có chi phí tổ chức; với danh sách vài nghìn phần tử trở xuống, nó thường chậm hơn tuần tự. Thêm nữa, thứ tự phần tử bị xáo trộn và {{forEach}} cộng vào biến ngoài sẽ race condition (nhiều luồng cùng sửa một biến) nếu bạn viết ẩu.

Bảng quyết định thực tế:

| Tình huống | Chọn | Lý do |
|---|---|---|
| Báo cáo một lần trên dữ liệu vừa tới lớn, cần đọc dễ | Stream + Collectors | Chi phí pipeline không đáng kể so với số phần tử |
| Hot loop: stream trên list nhỏ, gọi trong vòng lặp lồng | Vòng for trên mảng/List, biến nguyên thủy | Không dựng pipeline, không boxing |
| Nguồn đã là mảng nguyên thủy | for, hoặc IntStream/LongStream | Tránh boxing như nhau |
| Cần giữ thứ tự nhóm | groupingBy + LinkedHashMap factory, hoặc for + LinkedHashMap | HashMap mặc định không giữ thứ tự |

### Đo đúng thay vì đoán: JMH
Kết luận "stream chậm hơn" phải đến từ phép đo đàng hoàng, vì JIT (trình biên dịch nóng của JVM) thay đổi tốc độ rất nhiều sau giai đoạn warmup (làm nóng: chạy thử để JIT biên dịch các nhánh nóng). Cách đo chuẩn dùng JMH (thư viện benchmark của OpenJDK): chạy warmup trước, dùng kết quả vào một Blackhole (nơi "nuốt" kết quả để JIT không tối ưu bỏ phép tính chết), và đo trên dữ liệu giống production. Đo bằng một lần chạy lạnh với đồng hồ tay sẽ cho kết quả sai: lần đầu stream có vẻ chậm vì JIT chưa biên dịch, không phải vì pipeline đắt. Số liệu minh hoạ cho hot loop tính tổng giỏ nhỏ thường cho thấy vòng for trên mảng thắng stream boxed vài lần về thời gian mỗi lần gọi — nhưng con số cụ thể phụ thuộc máy và dữ liệu, luôn đo lại trên máy của mình.

### Ví dụ đời thực
Job import buổi sáng xử lý 50 nghìn dòng. Bản đầu viết ba lần duyệt stream riêng cho báo cáo tổng và một lần nữa mỗi lô 100 dòng trong lúc ghi dữ liệu, tạo hàng nghìn pipeline nhỏ; CPU của job tăng vọt trong giờ cao điểm. Sau khi rà soát: phần báo cáo cả file giữ một lần duyệt bằng partitioningBy/groupingBy/teeing (đúng một lượt, giữ đúng thứ tự kênh), còn phần tính nhanh trong vòng lặp theo lô chuyển sang vòng for dùng mảng long[] đếm tại chỗ. Thời gian job giảm rõ rệt ở phần lô nhỏ, báo cáo vẫn giữ nguyên định dạng và thứ tự kênh, ít lỗi hơn vì một lượt duyệt chỉ có một chỗ cần sửa đồng bộ. Bài học rút ra: stream cho báo cáo một lượt dữ liệu vừa — vòng for cho hot loop trên mảnh dữ liệu nhỏ.

### Pitfall
- **groupingBy mặc định mất thứ tự**: quên mapFactory LinkedHashMap thì cột kênh trên báo cáo nhảy thứ tự giữa các lần chạy, bị đối soát biểu mẫu bắt lỗi.
- **Tự viết partition bằng for mà quên một key**: partitioningBy tự sinh cả true lẫn false; bản for tự viết phải khởi tạo sẵn cả hai, nếu không báo cáo thiếu nhóm lỗi khi file sạch hoàn toàn.
- **Classifier trả null**: groupingBy theo channel ném NullPointerException nếu có dòng channel null; lọc hoặc gán kênh mặc định trước khi nhóm.
- **parallelStream cho báo cáo có thứ tự**: xáo trộn thứ tự nhóm và dễ race khi cộng biến ngoài bằng forEach.
- **Kết luận hiệu năng từ lần chạy lạnh**: không warmup, không Blackhole thì số đo chủ yếu đo JIT, không đo thuật toán.
- **Duyệt lại nguồn chỉ đọc một lần**: stream từ Files.lines hay Iterator vẫn trả lời được lần duyệt đầu; biến nó vào danh sách hoặc collect ngay nếu cần dùng nhiều lần.

> Senior tip: khi viết mã hot path, hỏi ba câu trước khi chọn stream: Dữ liệu bao nhiêu phần tử mỗi lần gọi? Nguồn có nguyên thủy hay không (tránh boxing)? Pipeline này được dựng lại bao nhiêu lần mỗi giây? Ba câu trả lời này quyết định stream hay for đáng tin hơn mọi lời đồn.

### Liên hệ phỏng vấn
Interviewer hay hỏi: partitioningBy khác groupingBy theo predicate ở điểm nào; làm sao giữ thứ tự nhóm trong groupingBy; filtering downstream dùng để làm gì; vì sao stream chậm hơn for trên danh sách nhỏ (chi phí pipeline theo lần gọi, boxing); parallelStream có bẫy gì về thứ tự và race; đo hiệu năng stream bằng JMH cần warmup và Blackhole ra sao. Bài tập 1 dựng báo cáo partition bằng stream; bài tập 2 dựng báo cáo theo kênh giữ thứ tự bằng groupingBy kèm mapFactory.
`,
  exercises: [
    {
      title: 'Báo cáo import: partitioningBy + teeing tách hợp lệ/lỗi trong một lượt',
      prompt: 'Cho {{record ImportLine(String channel, long amountCents, boolean valid)}} và {{record LineStats(long count, long totalCents)}}. Viết {{ImportSplit.split(List<ImportLine> lines)}} trả về {{Map<Boolean, LineStats>}}:\n- Key {{true}}: các dòng hợp lệ; key {{false}}: các dòng lỗi.\n- Mỗi nhóm gồm số dòng và tổng amountCents của nhóm.\n- **Cả hai key luôn có mặt**, kể cả khi một nhóm rỗng (count 0, total 0).\n- Dùng một stream với {{partitioningBy}} và {{teeing}}.\n- Danh sách rỗng → map có hai key với count 0.',
      starter: `record ImportLine(String channel, long amountCents, boolean valid) {}
record LineStats(long count, long totalCents) {}

class ImportSplit {
    static Map<Boolean, LineStats> split(List<ImportLine> lines) {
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
    static ImportLine l(String ch, long amt, boolean v) {
        return new ImportLine(ch, amt, v);
    }
    public static void main(String[] args) {
        check("ca hai key luon co mat du danh sach rong", () -> {
            Map<Boolean, LineStats> m = ImportSplit.split(List.of());
            eq(true, m.containsKey(true)); eq(true, m.containsKey(false));
            eq(0L, m.get(true).count()); eq(0L, m.get(false).totalCents());
        });
        check("tach hop le va loi dung", () -> {
            Map<Boolean, LineStats> m = ImportSplit.split(List.of(
                l("WEB", 1000, true), l("WEB", 500, false), l("APP", 2000, true)));
            eq(2L, m.get(true).count()); eq(3000L, m.get(true).totalCents());
            eq(1L, m.get(false).count()); eq(500L, m.get(false).totalCents());
        });
        check("toan hop le van co key false = 0", () -> {
            Map<Boolean, LineStats> m = ImportSplit.split(List.of(l("APP", 700, true)));
            eq(0L, m.get(false).count()); eq(0L, m.get(false).totalCents());
            eq(1L, m.get(true).count()); eq(700L, m.get(true).totalCents());
        });
        check("toan loi van co key true = 0", () -> {
            Map<Boolean, LineStats> m = ImportSplit.split(List.of(l("STORE", 300, false)));
            eq(0L, m.get(true).count()); eq(1L, m.get(false).count());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record ImportLine(String channel, long amountCents, boolean valid) {}
record LineStats(long count, long totalCents) {}

class ImportSplit {
    static Map<Boolean, LineStats> split(List<ImportLine> lines) {
        return lines.stream().collect(Collectors.partitioningBy(
            ImportLine::valid,
            Collectors.teeing(
                Collectors.counting(),
                Collectors.summingLong(ImportLine::amountCents),
                (count, total) -> new LineStats(count, total))));
    }
}`,
      hints: [
        'Cấp ngoài: {{Collectors.partitioningBy(ImportLine::valid, downstream)}} — nó tự sinh cả hai key true và false.',
        'Downstream {{teeing(counting(), summingLong(amountCents), (count, total) -> new LineStats(count, total))}} gom hai chỉ số trong một lượt lĩnh hội.',
      ],
      explain: 'partitioningBy gửi mỗi dòng vào đúng một nhánh theo cờ valid và luôn trả map đủ hai khóa, nên nhóm rỗng hiện ra 0 một cách tự nhiên — không cần getOrDefault hay khởi tạo tay. teeing ở downstream cho cả hai chỉ số (đếm, cộng tiền) cùng một lượt duyệt qua từng nhánh.\n\nLỗi hay gặp: dùng groupingBy theo predicate rồi quên key rỗng (map thiếu nhóm lỗi khi file sạch); teeing nhầm thứ tự tham số làm hoán đổi count và total; cộng tiền bằng double gây sai số làm tròn — tiền dùng long xu.',
    },
    {
      title: 'Báo cáo theo kênh giữ thứ tự xuất hiện: groupingBy + LinkedHashMap + filtering',
      prompt: 'Cho {{record ImportLine(String channel, long amountCents, boolean valid)}} và {{record ChannelStats(long total, long validTotalCents)}}. Viết {{ChannelReport.byChannel(List<ImportLine> lines)}} trả về map kênh → thống kê:\n- {{total}}: tổng số dòng của kênh; {{validTotalCents}}: **chỉ cộng amountCents của dòng hợp lệ**.\n- Map kết quả phải **lặp theo thứ tự kênh xuất hiện lần đầu** trong danh sách (ví dụ dòng đầu là APP thì APP đứng trước WEB).\n- Dùng {{groupingBy}} với mapFactory {{LinkedHashMap::new}} và downstream {{teeing}} kết hợp {{filtering}}.\n- Danh sách rỗng → map rỗng.',
      starter: `record ImportLine(String channel, long amountCents, boolean valid) {}
record ChannelStats(long total, long validTotalCents) {}

class ChannelReport {
    static Map<String, ChannelStats> byChannel(List<ImportLine> lines) {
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
    static ImportLine l(String ch, long amt, boolean v) {
        return new ImportLine(ch, amt, v);
    }
    public static void main(String[] args) {
        check("danh sach rong -> map rong", () -> {
            eq(true, ChannelReport.byChannel(List.of()).isEmpty());
        });
        check("giu thu tu xuat hien lan dau", () -> {
            Map<String, ChannelStats> m = ChannelReport.byChannel(List.of(
                l("APP", 100, true), l("WEB", 200, true), l("APP", 300, true), l("STORE", 400, true)));
            eq(List.of("APP", "WEB", "STORE"), new ArrayList<>(m.keySet()));
        });
        check("total dem moi dong, validTotal chi cong dong hop le", () -> {
            Map<String, ChannelStats> m = ChannelReport.byChannel(List.of(
                l("WEB", 1000, true), l("WEB", 9999, false), l("WEB", 500, true)));
            ChannelStats s = m.get("WEB");
            eq(3L, s.total()); eq(1500L, s.validTotalCents());
        });
        check("kenh toan loi co validTotal = 0", () -> {
            Map<String, ChannelStats> m = ChannelReport.byChannel(List.of(
                l("STORE", 700, false), l("STORE", 300, false)));
            eq(2L, m.get("STORE").total()); eq(0L, m.get("STORE").validTotalCents());
        });
        check("nhieu kenh tach dung", () -> {
            Map<String, ChannelStats> m = ChannelReport.byChannel(List.of(
                l("WEB", 100, true), l("APP", 200, false)));
            eq(2, m.size());
            eq(100L, m.get("WEB").validTotalCents());
            eq(0L, m.get("APP").validTotalCents());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record ImportLine(String channel, long amountCents, boolean valid) {}
record ChannelStats(long total, long validTotalCents) {}

class ChannelReport {
    static Map<String, ChannelStats> byChannel(List<ImportLine> lines) {
        return lines.stream().collect(Collectors.groupingBy(
            ImportLine::channel,
            LinkedHashMap::new,
            Collectors.teeing(
                Collectors.counting(),
                Collectors.filtering(ImportLine::valid, Collectors.summingLong(ImportLine::amountCents)),
                (total, validTotal) -> new ChannelStats(total, validTotal))));
    }
}`,
      hints: [
        'Overload ba tham số: {{groupingBy(classifier, LinkedHashMap::new, downstream)}} — tham số giữa là mapFactory quyết định thứ tự.',
        '{{filtering(ImportLine::valid, summingLong(...))}}: chỉ dòng hợp lệ mới vào phép cộng; {{counting()}} ở nhánh kia đếm mọi dòng.',
      ],
      explain: 'Điểm mấu chốt là tham số mapFactory: mặc định groupingBy dùng HashMap nên thứ tự không xác định; truyền {{LinkedHashMap::new}} thì kênh nào được gặp trước sẽ đứng trước trong map kết quả — đúng yêu cầu báo cáo. Nhánh downstream dùng teeing để vừa đếm tổng vừa cộng tiền hợp lệ trong một lượt vào từng nhóm, trong đó filtering đảm bảo dòng lỗi không lọt vào phép cộng.\n\nLỗi hay gặp: dùng groupingBy hai tham số rồi thắc mắc thứ tự thay đổi giữa các lần chạy; quên filtering khiến tiền lỗi bị cộng vào validTotalCents; dùng groupingBy khi channel có thể null (ném NullPointerException) — phải lọc trước.',
    },
  ],
  check: [
    {
      q: 'Điểm khác biệt thực dụng của partitioningBy so với groupingBy theo cùng một predicate?',
      options: [
        'partitioningBy nhanh hơn',
        'partitioningBy luôn trả đủ key true và false, kể cả nhóm rỗng',
        'partitioningBy chia được tối đa 3 nhóm',
        'partitioningBy trả về List',
      ],
      answer: 1,
      explain: 'partitioningBy luôn chứa cả hai khóa Boolean; nhóm không phần tử vẫn có giá trị downstream trên luồng rỗng (0 với counting/summing). groupingBy chỉ tạo key cho nhóm có phần tử. Nó chỉ chia đúng 2 nhóm và vẫn trả Map.',
    },
    {
      q: 'groupingBy giữ thứ tự kênh xuất hiện lần đầu bằng cách nào?',
      options: [
        'Tự động nếu downstream là Collectors.toList()',
        'Dùng overload ba tham số với mapFactory là LinkedHashMap::new',
        'Sắp xếp key bằng TreeMap',
        'collect rồi stream().sorted()',
      ],
      answer: 1,
      explain: 'Overload groupingBy(classifier, mapFactory, downstream) cho phép chọn kiểu map; LinkedHashMap giữ thứ tự chèn nên kênh gặp trước đứng trước. TreeMap sắp xếp theo thứ tự khóa, không phải thứ tự xuất hiện; groupingBy mặc định HashMap không đảm bảo thứ tự.',
    },
    {
      q: 'Vì sao stream trên danh sách 3 phần tử trong vòng lặp lồng thường chậm hơn vòng for?',
      options: [
        'Vì stream luôn chạy đa luồng',
        'Vì stream không được dùng mảng nguyên thủy',
        'Vì chi phí dựng pipeline cố định mỗi lần gọi stream() áp đảo phần tính thật trên quá ít phần tử',
        'Vì JIT tắt stream khi dữ liệu nhỏ',
      ],
      answer: 2,
      explain: 'Mỗi lần gọi stream() dựng pipeline và chuỗi Sink với chi phí cố định; trên vài phần tử và gọi lại hàng nghìn lần, chi phí dựng áp đảo phép tính. Vòng for cộng thẳng vào biến nguyên thủy không dựng gì. Stream tuần tự mặc định; dữ liệu nguyên thủy dùng được IntStream/LongStream; và JIT không "tắt" stream.',
    },
    {
      q: 'Bẫy nào đúng với parallelStream khi dùng cho báo cáo theo kênh?',
      options: [
        'Luôn nhanh hơn khi dữ liệu lớn',
        'Thứ tự phần tử bị xáo trộn và forEach cộng biến ngoài có thể race condition',
        'Không bao giờ được dùng parallelStream',
        'Tự giữ thứ tự nhóm như LinkedHashMap',
      ],
      answer: 1,
      explain: 'parallelStream chia việc cho ForkJoinPool: chi phí tổ chức lớn với dữ liệu nhỏ, thứ tự không đảm bảo, và cộng vào biến mutable từ forEach gây race. Chỉ cân nhắc khi đã đo và dữ liệu đủ lớn; muốn giữ thứ tự thì dùng tuần tự với LinkedHashMap factory.',
    },
  ],
  related: ['modern-016', 'modern-067', 'modern-084'],
  tags: ['Stream', 'partitioningBy', 'groupingBy', 'teeing', 'filtering', 'performance'],
},
{
  id: 'lesson-modern-022',
  track: 'modern',
  order: 22,
  title: 'Sealed Result qua ranh giới lưu trữ: discriminant, tag lạ từ bản mới và invariant trong record — mô hình kết quả nghiệp vụ thay exception (Java 21, bài tập Java 17)',
  level: 'senior',
  minutes: 45,
  goals: [
    'Giải thích vì sao sealed interface và record chỉ là hợp đồng kiểm tra lúc biên dịch trong một tiến trình, còn khi kết quả phải lưu xuống DB/Kafka thì cần tự chọn discriminant và quy tắc tiến hoá',
    'Mã hoá và giải mã một sealed Result với variant UnknownResult giữ nguyên tag và payload thô, để consumer bản cũ không sập khi producer thêm variant mới',
    'Dùng compact constructor của record để giữ invariant ngay tại cửa tạo object: số tiền đã thu phải dương, mã lỗi không được trống',
    'Phân biệt payload hỏng của tag quen thuộc với tag lạ hoàn toàn, và nêu vì sao chỉ lỗi nghiệp vụ dự đoán được mới thành Result để lưu trữ, còn lỗi hạ tầng bất ngờ vẫn giữ exception trong tiến trình',
  ],
  body: `**Tóm tắt:** {{sealed interface}} (interface bị niêm phong: chỉ các class/record được liệt kê trong mệnh đề {{permits}} mới được implement) cộng với {{record}} (bản ghi bất biến: compiler tự sinh constructor, accessor, {{equals}}, {{hashCode}}) giúp mô hình hoá kết quả nghiệp vụ thay cho exception. Nhưng đó mới là hợp đồng **bên trong một tiến trình**. Khi kết quả phải nằm chờ trong cơ sở dữ liệu, trong {{outbox}} (bảng thư chờ ghi kèm giao dịch, để một tiến trình nền chắc chắn gửi đi sau đó) hoặc trên {{Kafka}} (hệ thống message queue phân tán: producer ghi message vào topic, consumer đọc lại sau, có thể chậm hơn nhiều lần deploy), thì kiểu Java không tự thành dữ liệu: ta phải tự chọn **discriminant**, tức tag chuỗi phân biệt từng variant, và quy tắc tiến hoá. Điểm quyết định của bài này: consumer bản cũ gặp tag của variant mà producer mới vừa thêm **không được ném lỗi** — nó phải giữ lại thành variant {{UnknownResult}} chứa nguyên tag và payload thô.

### Thuật ngữ, nói một lần cho rõ
- **Variant (biến thể):** một trong các lựa chọn cố định của kết quả, ví dụ "đã thu tiền", "bị từ chối", "dữ liệu sai". Mỗi variant là một record riêng mang đúng dữ liệu của nó.
- **Discriminant / tag:** chuỗi ngắn lưu cùng payload để người đọc lại biết payload thuộc variant nào, ví dụ {{APPROVED}}, {{DECLINED}}, {{INVALID}}. Đây là nhãn mà cơ sở dữ liệu và Kafka nhìn thấy, thay cho tên class Java.
- **Tuần tự hoá (serialization):** biến object trong bộ nhớ thành chuỗi hoặc byte để lưu/gửi, rồi chiều ngược lại là giải mã (deserialization).
- **Tương thích tiến (forward compatibility):** bản cũ đọc được dữ liệu do bản mới tạo ra mà không sập, dù nó chưa hiểu hết mọi variant.
- **Poison message (bản ghi độc):** một message mà consumer không xử lý được: consumer chưa xác nhận đã xử lý xong nên lần lấy message tiếp theo lại đọc cùng message đó, hết lần này đến lần khác, làm nghẽn cả phân vùng (partition) chứa nó.
- **Exception (ngoại lệ) so với Result:** exception sinh ra và chết trong tiến trình vừa xảy ra lỗi, mang theo stack trace (danh sách các hàm đang gọi nhau lúc lỗi) rất hữu ích để điều tra tại chỗ. Kết quả nghiệp vụ **dự đoán được** (hết tiền, sai định dạng, vượt hạn mức) thì là dữ liệu: lưu được, đọc lại được, đối soát được. Bài này chỉ nói về loại thứ hai.

### Vì sao sealed không tự thành định dạng lưu trữ
Một {{sealed interface}} là tập đóng ở thời điểm biên dịch: compiler liệt kê được mọi subtype nhờ mệnh đề {{permits}} liệt kê tường minh các subtype được phép. Nhưng dữ liệu nằm trong DB hay Kafka chỉ là byte và cột, không còn class Java nào ở đó. Qua một lần deploy, phía ghi và phía đọc có thể đang ở hai phiên bản khác nhau: producer đã có variant mới, consumer đối soát vẫn là bản cũ. Không ai biên dịch chung hai tiến trình đó với nhau, nên exhaustiveness (tính đầy đủ: switch phải xử lý mọi variant) của compiler không phủ tới dữ liệu đi qua mạng.

~~~flow
title: Result di qua ranh giao luu tru
producer[Producer ban moi] -> outbox[(Outbox/DB)]
outbox -> kafka[Kafka topic]
kafka -> oldc[Consumer ban cu]
oldc -> known{Tag quen thuoc?}
known -> v[Approved/Declined/Invalid]
known -> u[UnknownResult giu nguyen raw]
~~~

Hợp đồng lưu trữ tự chọn, minh hoạ bằng định dạng văn bản (production thật thường dùng JSON do thư viện sinh để khỏi tự chế quy tắc escape):

| Variant | Tag | Payload sau tag |
|---|---|---|
| Approved | APPROVED | số xu đã thu, ví dụ 150000 |
| Declined | DECLINED | mã lỗi và cờ thử lại được hay không, ví dụ số tiền không đủ và 0 |
| InvalidInput | INVALID | lý do dữ liệu sai |
| UnknownResult | tag lạ bất kỳ | toàn bộ chuỗi gốc, giữ nguyên văn |

~~~java
sealed interface ChargeResult permits Approved, Declined, InvalidInput, UnknownResult {}
record Approved(long chargedCents) implements ChargeResult {}
record Declined(String code, boolean retryable) implements ChargeResult {}
record InvalidInput(String reason) implements ChargeResult {}
record UnknownResult(String tag, String raw) implements ChargeResult {}
~~~

Mỗi dòng lưu là một chuỗi: {{APPROVED|150000}} nghĩa là tag {{APPROVED}} cộng số tiền 150000 xu. Dấu gạch đứng là dấu phân cách tự chế cho dễ nhìn; chính dấu này là một cái bẫy ở mục Pitfall bên dưới.

### Thuật toán mã hoá và giải mã, từng bước
Mã hoá ({{encode}}): nhìn kiểu object thật bằng chuỗi {{instanceof}} có pattern (Java 16 trở lên cho biến đã khớp kiểu ngay sau {{instanceof}}). Ba variant quen thuộc ghép thành tag cộng payload. Riêng {{UnknownResult}} thì **trả nguyên chuỗi {{raw}}** — không ghép lại từ tag và payload, vì ghép lại có thể mất khoảng trắng, dấu phân cách thừa hay ký tự mà producer mới đã ghi; trả nguyên văn là cách duy nhất bảo đảm "đọc lên rồi ghi xuống không làm hỏng dữ liệu mình chưa hiểu".

Giải mã ({{decode}}): cắt chuỗi tại dấu phân cách đầu tiên để được tag và phần còn lại.
- Tag {{APPROVED}}: parse phần còn lại thành số nguyên; parse được và dương thì tạo {{Approved}}; parse hỏng hoặc không dương thì đó là **payload hỏng của tag quen thuộc** — trả {{InvalidInput}} kèm chữ MALFORMED, để hệ thống cảnh báo chất lượng dữ liệu thay vì giả vờ đây là variant mới.
- Tag {{DECLINED}}: cần đúng mã lỗi không trống và cờ cuối là 0 hoặc 1; sai một trong hai là MALFORMED.
- Tag {{INVALID}}: phần còn lại nguyên vẹn là lý do (có chứa thêm dấu phân cách cũng không sao, vì ta chỉ cắt một lần ở đầu).
- Tag **không thuộc ba tag đã biết ở trên**: đây là variant của bản mới — trả {{UnknownResult(tag, toàn bộ chuỗi gốc)}}. Không ném exception, không map đại sang một variant cũ nào.
- Chuỗi null hoặc toàn khoảng trắng: {{InvalidInput}} với lý do EMPTY, vì đó là dữ liệu đầu vào sai chứ không phải variant lạ.

Ba quy tắc tiến hoá rút ra từ đó: consumer cũ không bao giờ chết vì tag lạ; dữ liệu lạ không bị mất một ký tự nào khi ghi lại; và số lượng Unknown được đếm bằng metric để đội trực biết producer đã phát hành variant mới trước cả khi nâng consumer.

### Switch pattern matching của Java 21 và exhaustiveness: sức mạnh trong một tiến trình
Ở Java 21, pattern matching cho {{switch}} (ổn định từ Java 21, JEP 441) cho phép "bóc" (deconstruct) record ngay trong nhánh {{case}} và dùng guard {{when}} để lọc thêm. Với switch **expression** (dạng switch trả giá trị) trên một sealed interface, compiler bắt buộc mọi variant phải có nhánh:

~~~java
String render(ChargeResult r) {
    return switch (r) {
        case Approved(long charged) -> "DA THU " + charged;
        case Declined(String code, boolean retryable) when retryable -> "THU LAI: " + code;
        case Declined(String code, boolean retryable) -> "TU CHOI: " + code;
        case InvalidInput(String reason) -> "DU LIEU SAI: " + reason;
        case UnknownResult(String tag, String raw) -> "CHUA HIỂU TAG: " + tag;
    };
}
~~~

Nhánh {{Declined}} có guard phải đứng **trước** nhánh {{Declined}} tổng quát, vì compiler xét các nhánh theo thứ tự và nhánh tổng quát đứng trước sẽ nuốt hết. Nếu ngày mai team thêm {{PendingReview}} vào mệnh đề {{permits}}, mọi switch expression như trên sẽ **lỗi biên dịch ngay** cho tới khi có người thêm nhánh mới — đó là lợi ích thật: quy trình nghiệp vụ thêm một trạng thái mà không quên chỗ xử lý. Nhưng lưu ý giới hạn: exhaustiveness chỉ kiểm code biên dịch cùng lúc. Dữ liệu tag {{PENDING_REVIEW}} từ producer mới vẫn tới được consumer cũ bằng đường Kafka, và lúc đó chỉ có quy tắc UnknownResult ở trên mới cứu được.

Bài tập kèm bài này biên dịch bằng Java 17 (máy chấm của hệ thống), nơi pattern matching cho switch mới là preview (tính năng thử nghiệm) nên không dùng được. Vì thế bài tập viết lại cùng logic bằng chuỗi {{instanceof}} có pattern — ổn định từ Java 16 — để cùng một tư duy exhaustive, nhưng người viết phải tự chịu trách nhiệm đặt nhánh mặc định ở cuối: quên một variant thì rơi xuống lệnh throw kèm thông báo, chứ compiler Java 17 không bắt hộ như switch expression của Java 21.

### Record tự giữ invariant bằng compact constructor
Invariant (bất biến cần giữ) cho kết quả thu tiền: số tiền đã thu phải dương, mã lỗi không được trống, lý do không được trống, tag của UnknownResult không được trống còn payload thô chỉ cần không null. Record có **compact constructor**: phần thân không có danh sách tham số đặt ngay trong thân record, nó chạy trước khi các giá trị được gán vào field, và ném {{IllegalArgumentException}} nếu dữ liệu sai:

~~~java
record Approved(long chargedCents) implements ChargeResult {
    Approved {   // compact constructor: không có ngoặc tham số
        if (chargedCents <= 0) throw new IllegalArgumentException("chargedCents phai duong");
    }
}
~~~

Đặt invariant trong record thay vì kiểm rải rác ở từng nơi gọi có một lợi thế cấu trúc: mọi đường tạo object (service thu tiền, hàm decode, unit test) đều đi qua đúng một cửa, nên trạng thái bất hợp lệ **không tồn tại được** trong hệ thống. Mặt trái cần nhớ: invariant quá chặt sẽ chặn cả dữ liệu cũ bẩn khi đọc lại, nên decode phải kiểm định dạng **trước** khi gọi constructor (như bài tập 1: payload sai thì trả InvalidInput MALFORMED, không cố new Approved với số âm). Compact constructor là chốt chặn cuối, không phải là bộ kiểm duy nhất.

### Ví dụ đời thực: poison message lúc hai giờ sáng
Một ví điện tử lưu {{ChargeResult}} của từng giao dịch thu tiền vào outbox để job đối soát đọc lại mỗi đêm. Producer được nâng cấp thêm variant {{PendingReview}} cho các giao dịch chờ duyệt thủ công, tag là {{PENDING_REVIEW}}. Consumer đối soát vẫn là bản cũ, hàm decode của nó gặp tag lạ liền ném IllegalArgumentException. Hệ quả dây chuyền: consumer chưa xác nhận đã xử lý xong message đó nên lần lấy message tiếp theo lại đọc cùng message và lại ném cùng một lỗi, message độc nằm ở đầu partition (số liệu minh hoạ: partition chứa khoảng 40.000 message, riêng Unknown phát sinh khoảng 300 dòng mỗi ngày) và mọi message phía sau trong partition đó chậm dần theo. Sửa bằng đúng thiết kế của bài này: decode tag lạ thành UnknownResult giữ nguyên raw, ghi metric đếm Unknown, job đối soát bỏ qua và báo cáo riêng các dòng chưa hiểu. Khi consumer được nâng lên bản có PendingReview, các dòng Unknown cũ tự decode thành variant thật. Bài học: trong hệ phân tán, "hiểu sau" là một trạng thái hợp lệ; "chết ngay" mới là lỗi thiết kế.

### Pitfall
- **Dấu phân cách xuất hiện trong payload:** nếu format tự chế dùng dấu gạch đứng mà lý do lỗi hay mã lỗi cũng chứa dấu đó, phép cắt chuỗi sẽ vỡ cấu trúc. Bài tập ràng buộc mã lỗi không chứa dấu phân cách và chỉ cắt một lần ở đầu cho INVALID; production nên dùng JSON của thư viện (Jackson chẳng hạn) để việc escape do thư viện chịu trách nhiệm.
- **Dựng lại chuỗi cho UnknownResult:** encode mà ghép từ tag và payload có thể mất ký tự; phải trả {{raw}} nguyên văn.
- **Ném lỗi khi gặp tag lạ:** tạo poison message nghẽn partition, như ví dụ trên.
- **Quên kiểm trước khi new trong decode:** payload bẩn đi thẳng vào record thì hoặc ném ngoại lệ từ compact constructor làm consumer sập, hoặc tạo object vô nghĩa nếu record không có invariant.
- **Đổi nghĩa tag cũ khi thêm variant:** tag đã phát hành phải giữ nguyên ý nghĩa và không tái dùng cho variant khác; thêm variant mới là thêm tag mới. Nhiều sự cố đối soát bắt nguồn từ đổi nghĩa tag chứ không phải thiếu case trong code.
- **Nuốt lỗi hạ tầng thành InvalidInput:** cơ sở dữ liệu timeout không phải dữ liệu đầu vào sai. Lỗi bất ngờ không dự đoán được giữ exception trong tiến trình (để có stack trace phục vụ điều tra và rollback giao dịch), chỉ lỗi nghiệp vụ đã liệt kê mới thành Result.

> Senior tip: khi thiết kế discriminant cho một sealed hierarchy sẽ lưu trữ, hãy viết kèm bảng "tag, payload, kể từ phiên bản nào" như một hợp đồng API bất tử, và thêm một test đối chiếu với dữ liệu mẫu do producer tương lai ghi sẵn — consumer phải sống sót qua tag lạ trong test trước khi producer thật gửi tag đó ra production.

### Liên hệ phỏng vấn
Interviewer hay hỏi: sealed interface khác enum có dữ liệu riêng ở chỗ nào; thêm một variant mới thì switch expression của Java 21 bảo vệ điều gì và không bảo vệ được điều gì khi dữ liệu đi qua Kafka; vì sao consumer cũ không nên ném lỗi với tag lạ mà phải giữ UnknownResult; compact constructor của record dùng để kiểm invariant ở đâu và vì sao đặt trong record tốt hơn kiểm rải rác; với Java 17, chuỗi instanceof quên một variant sẽ lặng lẽ rơi xuống cuối hàm ra sao. Bài tập 1 viết bộ encode và decode với UnknownResult; bài tập 2 đặt invariant trong record và viết hàm render exhaustive bằng instanceof.
`,
  exercises: [
    {
      title: 'Encode và decode ChargeResult với UnknownResult cho tag lạ',
      prompt: 'Cho sealed interface {{ChargeResult}} với bốn record {{Approved(long chargedCents)}}, {{Declined(String code, boolean retryable)}}, {{InvalidInput(String reason)}}, {{UnknownResult(String tag, String raw)}}. Viết {{ChargeCodec.encode}} và {{ChargeCodec.decode}}:\n- Encode Approved thành chuỗi APPROVED|chargedCents (ví dụ APPROVED|150000); encode Declined thành DECLINED|code|1 nếu retryable là true, cờ 0 nếu false (mã lỗi trong hệ thống này không chứa dấu gạch đứng); encode InvalidInput thành INVALID|reason.\n- {{encode(UnknownResult)}} trả **nguyên văn chuỗi raw**, không ghép lại.\n- {{encode(null)}} ném IllegalArgumentException.\n- {{decode}} cắt tại dấu phân cách đầu tiên. Tag APPROVED: parse số nguyên cho phần còn lại; parse hỏng hoặc không dương thì trả InvalidInput với reason bắt đầu bằng MALFORMED. Tag DECLINED: cần mã lỗi không trống và cờ cuối đúng là 0 hoặc 1, sai thì InvalidInput MALFORMED. Tag INVALID: phần còn lại là reason, trống thì InvalidInput MALFORMED. Chuỗi null hoặc toàn khoảng trắng thì InvalidInput với reason EMPTY.\n- Tag lạ bất kỳ (kể cả không có dấu phân cách) thì trả UnknownResult chứa tag đó và toàn bộ chuỗi gốc, **không ném ngoại lệ**.\nDùng {{instanceof}} có pattern (Java 17), không dùng switch pattern matching.',
      starter: `sealed interface ChargeResult permits Approved, Declined, InvalidInput, UnknownResult {}
record Approved(long chargedCents) implements ChargeResult {}
record Declined(String code, boolean retryable) implements ChargeResult {}
record InvalidInput(String reason) implements ChargeResult {}
record UnknownResult(String tag, String raw) implements ChargeResult {}

class ChargeCodec {
    static String encode(ChargeResult r) {
        throw new UnsupportedOperationException("TODO");
    }

    static ChargeResult decode(String raw) {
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
    static void expectIAE(Runnable r) {
        try { r.run(); } catch (IllegalArgumentException e) { return; }
        throw new AssertionError("mong đợi IllegalArgumentException");
    }
    public static void main(String[] args) {
        check("round-trip Approved", () -> {
            eq("APPROVED|150000", ChargeCodec.encode(new Approved(150000)));
            eq(new Approved(150000), ChargeCodec.decode("APPROVED|150000"));
        });
        check("round-trip Declined ca hai co retryable", () -> {
            eq("DECLINED|INSUFFICIENT_FUNDS|0", ChargeCodec.encode(new Declined("INSUFFICIENT_FUNDS", false)));
            eq(new Declined("BANK_MAINTENANCE", true), ChargeCodec.decode("DECLINED|BANK_MAINTENANCE|1"));
            eq(new Declined("INSUFFICIENT_FUNDS", false), ChargeCodec.decode(ChargeCodec.encode(new Declined("INSUFFICIENT_FUNDS", false))));
        });
        check("reason chua dau phan cach van nguyen ven", () -> {
            ChargeResult r = new InvalidInput("so tien|khong hop le");
            eq(r, ChargeCodec.decode(ChargeCodec.encode(r)));
        });
        check("tag la thanh UnknownResult va encode tra nguyen van", () -> {
            ChargeResult u = ChargeCodec.decode("PENDING_REVIEW|77|abc");
            eq(new UnknownResult("PENDING_REVIEW", "PENDING_REVIEW|77|abc"), u);
            eq("PENDING_REVIEW|77|abc", ChargeCodec.encode(u));
        });
        check("tag la khong co payload", () -> {
            eq(new UnknownResult("FUTURE_ONLY", "FUTURE_ONLY"), ChargeCodec.decode("FUTURE_ONLY"));
        });
        check("payload hong cua tag quen thanh InvalidInput", () -> {
            eq(true, ChargeCodec.decode("APPROVED|abc") instanceof InvalidInput);
            eq(true, ChargeCodec.decode("APPROVED|0") instanceof InvalidInput);
            eq(true, ChargeCodec.decode("APPROVED") instanceof InvalidInput);
            eq(true, ChargeCodec.decode("DECLINED|CODE|2") instanceof InvalidInput);
            eq(true, ChargeCodec.decode("DECLINED||1") instanceof InvalidInput);
        });
        check("null va trang thanh InvalidInput EMPTY", () -> {
            eq(new InvalidInput("EMPTY"), ChargeCodec.decode(null));
            eq(new InvalidInput("EMPTY"), ChargeCodec.decode("   "));
        });
        check("encode null nem IllegalArgumentException", () -> expectIAE(() -> ChargeCodec.encode(null)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface ChargeResult permits Approved, Declined, InvalidInput, UnknownResult {}
record Approved(long chargedCents) implements ChargeResult {}
record Declined(String code, boolean retryable) implements ChargeResult {}
record InvalidInput(String reason) implements ChargeResult {}
record UnknownResult(String tag, String raw) implements ChargeResult {}

class ChargeCodec {
    static String encode(ChargeResult r) {
        if (r instanceof Approved a) return "APPROVED|" + a.chargedCents();
        if (r instanceof Declined d) return "DECLINED|" + d.code() + "|" + (d.retryable() ? "1" : "0");
        if (r instanceof InvalidInput i) return "INVALID|" + i.reason();
        if (r instanceof UnknownResult u) return u.raw();
        throw new IllegalArgumentException("result null");
    }

    static ChargeResult decode(String rawLine) {
        if (rawLine == null || rawLine.isBlank()) return new InvalidInput("EMPTY");
        int cut = rawLine.indexOf('|');
        String tag = cut < 0 ? rawLine : rawLine.substring(0, cut);
        String rest = cut < 0 ? "" : rawLine.substring(cut + 1);
        if (tag.equals("APPROVED")) {
            try {
                long v = Long.parseLong(rest.trim());
                if (v <= 0) return new InvalidInput("MALFORMED: " + rawLine);
                return new Approved(v);
            } catch (NumberFormatException e) {
                return new InvalidInput("MALFORMED: " + rawLine);
            }
        }
        if (tag.equals("DECLINED")) {
            int cut2 = rest.indexOf('|');
            if (cut2 <= 0) return new InvalidInput("MALFORMED: " + rawLine);
            String code = rest.substring(0, cut2);
            String flag = rest.substring(cut2 + 1);
            if (code.isBlank() || !(flag.equals("0") || flag.equals("1"))) {
                return new InvalidInput("MALFORMED: " + rawLine);
            }
            return new Declined(code, flag.equals("1"));
        }
        if (tag.equals("INVALID")) {
            if (rest.isBlank()) return new InvalidInput("MALFORMED: " + rawLine);
            return new InvalidInput(rest);
        }
        return new UnknownResult(tag, rawLine);
    }
}`,
      hints: [
        'Encode cho UnknownResult phải trả thẳng chuỗi raw đã lưu trong record, đừng ghép tag với dấu phân cách rồi nối payload.',
        'Decode chỉ cắt tại dấu phân cách đầu tiên bằng indexOf; phần còn lại của INVALID được giữ nguyên vẹn kể cả khi nó chứa thêm dấu phân cách.',
        'Tách bạch hai loại hỏng: tag quen mà payload sai là InvalidInput MALFORMED, còn tag chưa từng biết là UnknownResult và không ném ngoại lệ.',
      ],
      explain: 'Điểm cốt lõi là UnknownResult phải mang hai thứ cùng lúc: tag để log và đếm metric, và toàn bộ chuỗi gốc để ghi lại nguyên văn. Nhờ vậy consumer bản cũ sống sót qua variant của bản mới, dữ liệu lạ không mất một ký tự nào, và khi producer phát hành thêm tag mới thì metric Unknown tăng đúng thời điểm đó để đội trực phát hiện.\n\nLỗi hay gặp: encode UnknownResult bằng cách ghép lại từ tag và raw (mất dấu phân cách gốc hoặc khoảng trắng thừa); một số bạn tách chuỗi bằng split rồi chỉ lấy hai phần đầu nên reason chứa dấu phân cách bị cắt cụt; và ném ngoại lệ ở nhánh mặc định — đúng bản chất của poison message trong ví dụ thân bài.',
    },
    {
      title: 'Invariant ngay trong record bằng compact constructor và render exhaustive',
      prompt: 'Cùng bốn record {{Approved}}, {{Declined}}, {{InvalidInput}}, {{UnknownResult}} của bài trước, nhưng lần này hãy đặt invariant **ngay trong record** bằng compact constructor:\n- {{Approved}}: chargedCents phải lớn hơn 0, ngược lại ném IllegalArgumentException.\n- {{Declined}}: code không được null và không được trống/trắng.\n- {{InvalidInput}}: reason không được null và không được trống/trắng.\n- {{UnknownResult}}: tag không được null/trống, raw không được null.\nSau đó viết {{ChargeRender.render(ChargeResult r)}} bằng chuỗi {{instanceof}} có pattern, đúng thứ tự exhaustive:\n- {{r}} null thì trả chuỗi NULL.\n- Approved thì trả OK cộng chargedCents, ví dụ OK 1500.\n- Declined retryable thì trả RETRY cộng code; Declined không retryable thì trả DECLINED cộng code.\n- InvalidInput thì trả INVALID cộng reason.\n- UnknownResult thì trả UNKNOWN cộng tag.\nNhánh rơi xuống cuối (variant chưa xử lý) phải ném AssertionError kèm thông báo, không lặng lẽ trả về chuỗi rỗng.',
      starter: `sealed interface ChargeResult permits Approved, Declined, InvalidInput, UnknownResult {}
record Approved(long chargedCents) implements ChargeResult {}
record Declined(String code, boolean retryable) implements ChargeResult {}
record InvalidInput(String reason) implements ChargeResult {}
record UnknownResult(String tag, String raw) implements ChargeResult {}

class ChargeRender {
    static String render(ChargeResult r) {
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
    static void expectIAE(Runnable r) {
        try { r.run(); } catch (IllegalArgumentException e) { return; }
        throw new AssertionError("mong đợi IllegalArgumentException");
    }
    public static void main(String[] args) {
        check("Approved chan so tien khong duong", () -> {
            expectIAE(() -> new Approved(0));
            expectIAE(() -> new Approved(-5000));
            eq(100L, new Approved(100).chargedCents());
        });
        check("Declined chan code trong hoac null", () -> {
            expectIAE(() -> new Declined("  ", true));
            expectIAE(() -> new Declined(null, false));
            eq("LIMIT", new Declined("LIMIT", false).code());
        });
        check("InvalidInput va UnknownResult chan du lieu thieu", () -> {
            expectIAE(() -> new InvalidInput(""));
            expectIAE(() -> new UnknownResult(" ", "raw"));
            expectIAE(() -> new UnknownResult("TAG", null));
        });
        check("render day du moi variant", () -> {
            eq("NULL", ChargeRender.render(null));
            eq("OK 1500", ChargeRender.render(new Approved(1500)));
            eq("RETRY BANK_MAINTENANCE", ChargeRender.render(new Declined("BANK_MAINTENANCE", true)));
            eq("DECLINED INSUFFICIENT_FUNDS", ChargeRender.render(new Declined("INSUFFICIENT_FUNDS", false)));
            eq("INVALID EMPTY", ChargeRender.render(new InvalidInput("EMPTY")));
            eq("UNKNOWN PENDING_REVIEW", ChargeRender.render(new UnknownResult("PENDING_REVIEW", "PENDING_REVIEW|7")));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface ChargeResult permits Approved, Declined, InvalidInput, UnknownResult {}
record Approved(long chargedCents) implements ChargeResult {
    Approved {
        if (chargedCents <= 0) throw new IllegalArgumentException("chargedCents phai duong: " + chargedCents);
    }
}
record Declined(String code, boolean retryable) implements ChargeResult {
    Declined {
        if (code == null || code.isBlank()) throw new IllegalArgumentException("code khong duoc trong");
    }
}
record InvalidInput(String reason) implements ChargeResult {
    InvalidInput {
        if (reason == null || reason.isBlank()) throw new IllegalArgumentException("reason khong duoc trong");
    }
}
record UnknownResult(String tag, String raw) implements ChargeResult {
    UnknownResult {
        if (tag == null || tag.isBlank()) throw new IllegalArgumentException("tag khong duoc trong");
        if (raw == null) throw new IllegalArgumentException("raw khong duoc null");
    }
}

class ChargeRender {
    static String render(ChargeResult r) {
        if (r == null) return "NULL";
        if (r instanceof Approved a) return "OK " + a.chargedCents();
        if (r instanceof Declined d) return (d.retryable() ? "RETRY " : "DECLINED ") + d.code();
        if (r instanceof InvalidInput i) return "INVALID " + i.reason();
        if (r instanceof UnknownResult u) return "UNKNOWN " + u.tag();
        throw new AssertionError("variant chua xu ly: " + r);
    }
}`,
      hints: [
        'Compact constructor của record không có danh sách tham số: viết tên record rồi đặt khối lệnh kiểm tra ngay trong thân, nó chạy trước khi field được gán.',
        'Render phải chặn null ở đầu hàm, vì instanceof với null luôn false nên null sẽ rơi thẳng xuống nhánh cuối.',
        'Trong nhánh Declined, dùng toán tử ba ngôi theo retryable() để ra đúng hai tiền tố RETRY và DECLINED.',
      ],
      explain: 'Compact constructor biến record thành một cửa duy nhất: không đường tạo object nào lọt qua mà thiếu kiểm tra, kể cả đường decode đọc dữ liệu cũ. Nhờ vậy invariant không phụ thuộc kỷ luật của từng nơi gọi. Đây chính là lý do decode ở bài trước phải kiểm payload trước khi new: compact constructor sẽ ném IllegalArgumentException, và ở biên đọc dữ liệu, ngoại lệ đó phải được dịch thành InvalidInput thay vì làm consumer sập.\n\nLỗi hay gặp: viết constructor thông thường với tham số trùng tên component mà quên việc gán field (compiler báo lỗi hoặc field nhận giá trị mặc định); quên nhánh null trong render để null rơi xuống AssertionError với thông báo sai bản chất; và để nhánh cuối trả về chuỗi rỗng thay vì ném, khiến variant mới bị nuốt lặng lẽ khi hierarchy mở rộng.',
    },
  ],
  check: [
    {
      q: 'Team thêm variant PendingReview vào mệnh đề permits của sealed interface. Switch expression Java 21 trên interface đó thiếu nhánh cho variant mới thì điều gì xảy ra?',
      options: [
        'Lỗi biên dịch ngay cho tới khi có nhánh mới',
        'Chạy bình thường, tới khi gặp PendingReview mới văng ngoại lệ',
        'Compiler tự rơi xuống nhánh mặc định gần nhất',
        'Không ảnh hưởng vì switch statement không bắt buộc đủ nhánh',
      ],
      answer: 0,
      explain: 'Switch expression trên sealed type phải exhaustive tại thời điểm biên dịch, thiếu một variant là lỗi biên dịch ngay ở mọi nơi xử lý. Nó không tự rơi xuống nhánh nào. Lưu ý đây là switch expression trả giá trị; và exhaustiveness chỉ phủ code biên dịch chung, không phủ dữ liệu tag lạ đi qua Kafka tới consumer bản cũ.',
    },
    {
      q: 'Consumer bản cũ đọc được message có tag PENDING_REVIEW do producer mới ghi. Nên xử lý thế nào?',
      options: [
        'Ném ngoại lệ để hệ thống gửi lại message cho tới khi nâng cấp',
        'Map tạm sang Declined vì đều là chưa thu được tiền',
        'Giữ thành UnknownResult chứa tag và toàn bộ chuỗi gốc, đếm metric rồi xử lý sau',
        'Xoá message đó khỏi topic để partition chạy tiếp',
      ],
      answer: 2,
      explain: 'Ném ngoại lệ tạo poison message nghẽn partition; map sang Declined làm sai ý nghĩa nghiệp vụ và mất dữ liệu; xoá message là mất dấu vết đối soát. UnknownResult giữ nguyên tag và payload thô, encode lại trả nguyên văn, metric Unknown cho đội trực biết producer đã phát hành variant mới.',
    },
    {
      q: 'Compact constructor của record dùng để làm gì trong bài này?',
      options: [
        'Tự sinh accessor thay cho khai báo component',
        'Kiểm tra invariant ngay khi tạo object, ví dụ số tiền đã thu phải dương',
        'Giúp record dùng được làm khoá trong HashMap',
        'Thay thế equals và hashCode do compiler sinh',
      ],
      answer: 1,
      explain: 'Compact constructor chạy trước khi field được gán và có thể ném IllegalArgumentException khi dữ liệu vi phạm invariant, nên object bất hợp lệ không tồn tại được. Accessor và equals/hashCode là phần compiler tự sinh sẵn của record, không liên quan compact constructor.',
    },
    {
      q: 'Dữ liệu lưu có dòng APPROVED|abc. Đây là tình huống nào và nên trả kết quả gì?',
      options: [
        'Tag lạ: trả UnknownResult như mọi tag chưa biết',
        'Payload hỏng của tag quen thuộc: trả InvalidInput MALFORMED',
        'Giao dịch đã thu tiền 0 xu: trả Approved với chargedCents bằng 0',
        'Ném NumberFormatException lên cho caller tự xử lý',
      ],
      answer: 1,
      explain: 'Tag APPROVED là tag quen thuộc nhưng payload abc không parse thành số được, đó là dữ liệu hỏng chứ không phải variant mới của producer. Trả InvalidInput MALFORMED để cảnh báo chất lượng dữ liệu; Approved với 0 xu vi phạm invariant số tiền dương; và để NumberFormatException thô thoát ra ngoài sẽ làm sập consumer thay vì ghi nhận một dòng hỏng có cấu trúc.',
    },
  ],
  related: ['modern-064', 'modern-069'],
  tags: ['sealed', 'record', 'pattern matching', 'serialization', 'forward compatibility', 'exhaustiveness', 'compact constructor'],
},
{
  id: 'lesson-modern-023',
  track: 'modern',
  order: 23,
  title: 'Báo cáo chênh lệch doanh thu hai kỳ: hợp nhất khoá thiếu từ groupingBy, partitioningBy cho giao dịch điều chỉnh, teeing từng kỳ — và mô hình chi phí quyết định stream hay vòng for',
  level: 'senior',
  minutes: 40,
  goals: [
    'Dựng báo cáo chênh lệch hai kỳ bằng cách groupingBy từng kỳ rồi hợp nhất tập khoá (union), nhóm chỉ có ở một kỳ hiện 0 ở kỳ còn lại thay vì NullPointerException',
    'Dùng partitioningBy tách giao dịch điều chỉnh khỏi giao dịch thường, tận dụng việc cả hai key true và false luôn có mặt kể cả khi một nhánh rỗng',
    'Tính count và total cho từng tài khoản bằng teeing trong một lượt vào từng nhóm, và biết teeing chỉ nhận đúng hai collector con nên muốn thêm chỉ số phải lồng teeing',
    'Áp dụng mô hình chi phí để quyết định stream hay vòng for: chi phí dựng pipeline cố định mỗi lần gọi cộng số lượt nhân số phần tử nhân chi phí mỗi phần tử',
  ],
  body: `**Tóm tắt:** Báo cáo chênh lệch doanh thu hai kỳ khó không phải ở phép trừ, mà ở chỗ tập tài khoản của hai kỳ **không trùng nhau**: tài khoản mới chỉ có kỳ này, tài khoản đã đóng chỉ có kỳ trước. Cách làm đúng là {{groupingBy}} từng kỳ riêng, rồi hợp nhất hai tập khoá và cho phía thiếu giá trị 0 — quên bước này thì {{map.get}} của phía thiếu trả về null và chương trình chết NullPointerException đúng vào sáng thứ Hai đầu tháng. {{partitioningBy}} tách giao dịch điều chỉnh (adjustment: bút toán sửa sai, không tính vào doanh thu lõi nhưng vẫn phải báo cáo riêng) khỏi giao dịch thường, còn {{teeing}} ở downstream (collector nằm sâu bên trong, nhận từng phần tử của nhóm) tính đếm và cộng tiền trên **cùng một phần tử trong một lượt**. Cuối bài là mô hình chi phí để quyết định stream hay vòng for bằng số học, không bằng cảm tính.

### Thuật ngữ lần đầu
- **Downstream collector:** collector con đặt bên trong một collector cha, ví dụ collector đếm nằm trong {{groupingBy}}. Mỗi phần tử thuộc nhóm được đưa xuống downstream của nhóm đó.
- **Teeing:** collector chia đôi dòng như ống chữ T: mỗi phần tử đồng thời vào **hai** collector con, rồi hàm gộp (merger) kết hợp hai kết quả thành một. API của nó nhận đúng hai collector con.
- **Hợp nhất khoá (union of keys):** tập khoá cần báo cáo là hợp của hai tập khoá hai kỳ. Phía thiếu khoá thì đóng góp bằng 0, giống phép nối ngoài (outer join) trong SQL: dòng chỉ có ở một phía vẫn xuất hiện.
- **Iterator một lần (one-shot source):** nguồn dữ liệu chỉ duyệt được một vòng, ví dụ Iterator đọc từ kết quả truy vấn; đã lấy hết thì không quay lại được.

### Bài toán và vì sao groupingBy từng kỳ rồi tự hợp nhất
Dữ liệu mỗi kỳ là danh sách giao dịch đã nằm trong bộ nhớ sau bước truy vấn (bước truy vấn nằm ngoài phạm vi bài này):

~~~java
record Sale(String account, long amountCents, boolean adjustment) {}
record PeriodStats(long count, long totalCents) {}
record AccountDelta(long curCount, long curTotal, long prevCount, long prevTotal) {}
~~~

Gộp hai kỳ vào một danh sách rồi groupBy một lần sẽ mất dấu kỳ của từng dòng, trừ khi gắn thêm nhãn kỳ vào record — và dù gắn nhãn, bước hợp nhất khoá vẫn phải làm vì một tài khoản có thể chỉ xuất hiện ở một kỳ trong chính dữ liệu đã gắn nhãn. Chia thành hai map độc lập có lợi thế thực tế: test được từng kỳ riêng, và khi một kỳ lỗi dữ liệu thì biết ngay lỗi ở kỳ nào. {{partitioningBy}} lo phần tách điều chỉnh:

~~~java
Map<Boolean, List<Sale>> parts = sales.stream().collect(Collectors.partitioningBy(
    Sale::adjustment, Collectors.toList()));
List<Sale> adjustments = parts.get(Boolean.TRUE);   // key luôn có mặt, không bao giờ null
List<Sale> normals = parts.get(Boolean.FALSE);
~~~

Lợi thế của partitioningBy so với filter hai lần: cả hai key **luôn có mặt**, nên kỳ không có giao dịch điều chỉnh nào vẫn cho danh sách rỗng thay vì null, và code phía sau không cần getOrDefault. Đánh đổi cần biết: downstream {{toList()}} ở đây vật chất hoá (materialize: tạo danh sách chứa thật) hai danh sách con, tốn bộ nhớ; đổi lại nhánh thường mới gom nhóm tiếp được. Nếu chỉ cần tổng số của từng loại mà không cần danh sách con, cách thay thế là partitioningBy với downstream gộp trực tiếp như các bài trước.

### Teeing trong từng nhóm: đếm và tổng trên cùng một phần tử
Nhánh giao dịch thường được gom theo tài khoản, mỗi nhóm dùng teeing để vừa đếm vừa cộng tiền trong đúng một lần phần tử đi qua downstream:

~~~java
Map<String, PeriodStats> byAccount = normals.stream().collect(Collectors.groupingBy(
    Sale::account,
    Collectors.teeing(
        Collectors.counting(),
        Collectors.summingLong(Sale::amountCents),
        (count, total) -> new PeriodStats(count, total))));
~~~

Nhánh điều chỉnh dùng teeing tương tự nhưng không cần nhóm:

~~~java
PeriodStats adjStats = adjustments.stream().collect(Collectors.teeing(
    Collectors.counting(),
    Collectors.summingLong(Sale::amountCents),
    (count, total) -> new PeriodStats(count, total)));
~~~

Một giới hạn API hay gặp: {{Collectors.teeing}} chỉ có dạng nhận **hai** collector con. Muốn thêm chỉ số thứ ba như giá trị lớn nhất thì phải lồng teeing: teeing của (teeing(counting, summingLong, gộp thành cặp) và maxBy, rồi gộp tiếp). Mỗi phần tử vẫn chỉ ghé classifier một lần, nhưng đi qua ba collector lá — chi phí mỗi phần tử tăng tuyến tính theo số collector lá, một điểm sẽ quay lại ở mô hình chi phí.

~~~flow
title: Bao cao chenh lech hai ky
cur[Ky nay] -> pc[partitioningBy adjustment]
prev[Ky truoc] -> pp[partitioningBy adjustment]
pc -> nc[groupingBy account, teeing]
pp -> np[groupingBy account, teeing]
pc -> ac[Teeing dieu chinh ky nay]
pp -> ap[Teeing dieu chinh ky truoc]
nc -> m[Hop nhat khoa, thieu = 0]
np -> m
~~~

### Hợp nhất khoá: phía thiếu là 0, không phải null
Đây là bước bản cũ hay quên nhất. Map của kỳ này không chứa tài khoản đã đóng, map của kỳ trước không chứa tài khoản mới. Lấy trực tiếp bằng {{get}} sẽ được null, và null cộng số thành NullPointerException:

~~~java
Set<String> accounts = new TreeSet<>();
accounts.addAll(curByAccount.keySet());
accounts.addAll(prevByAccount.keySet());
for (String acc : accounts) {
    PeriodStats c = curByAccount.getOrDefault(acc, new PeriodStats(0, 0));
    PeriodStats p = prevByAccount.getOrDefault(acc, new PeriodStats(0, 0));
    merged.put(acc, new AccountDelta(c.count(), c.totalCents(), p.count(), p.totalCents()));
}
~~~

{{TreeSet}} và {{TreeMap}} ở đây cho đầu ra sắp xếp alphabet theo tài khoản — thứ tự cố định để file báo cáo so sánh từng dòng được giữa các lần chạy. Nếu yêu cầu nghiệp vụ là thứ tự xuất hiện lần đầu thì đổi sang LinkedHashMap và tập khoá giữ thứ tự chèn (LinkedHashSet), nguyên tắc hợp nhất không đổi: **mọi khoá của cả hai phía đều phải xuất hiện đúng một lần trong kết quả**.

### Mô hình chi phí: stream hay vòng for quyết định bằng ba số
Viết chi phí một phép tính thành công thức đọc được:

- Chi phí dựng pipeline (F): mỗi lần gọi {{stream()}} là một lần tạo các đối tượng trung gian (stage, spliterator, sink) và lambda bắt tham số. F là chi phí cố định theo **lần gọi**, không theo số phần tử.
- Số lượt duyệt (P): phép tính cần bao nhiêu vòng qua dữ liệu. Ba phép tính riêng lẻ là P nhân 3; teeing gộp trong downstream giữ P nhân 1.
- Chi phí mỗi phần tử (s): tính classifier, cộng dồn, đóng hộp nguyên thủy thành Long nếu dùng Stream<Long> thay vì bản primitive. s tăng khi downstream lồng sâu hoặc boxing.

Tổng chi phí ước lượng là F cộng P nhân n nhân s, với n là số phần tử. Ba hệ quả rút ra bằng số học, đặt số minh hoạ giả định để tính điểm hoà vốn (con số thật phải đo lại bằng JMH trên máy của team, nguyên tắc này các bài trước đã trình bày chi tiết):

1. **n nhỏ, gọi lặp lại nhiều lần trong hot path** (đường nóng: đoạn code được gọi liên tục mỗi request): F nhân với số lần gọi áp đảo. Ví dụ minh hoạ, nếu F bằng 2 micro giây và mỗi phần tử stream tốn thêm 50 nano giây so với vòng for cộng thẳng, thì dưới khoảng 40 phần tử mỗi lần gọi, vòng for thắng; nhân 1 triệu lần gọi thì chênh lệch cố định đó là thứ quyết định, không phải phép cộng.
2. **n lớn, mỗi phần tử rẻ, nguồn đã nằm trong RAM:** F không đáng kể, P mới là chính. Chạy ba lượt stream riêng trên 1,2 triệu dòng so với một lượt bằng teeing: chênh lệch gần gấp ba ở phần ghé phần tử, pipeline chỉ là nhiễu.
3. **Nguồn một lần hoặc mỗi phần tử đắt:** Iterator chỉ duyệt một vòng thì P bị ép bằng 1 — một lượt duy nhất bằng teeing hoặc vòng for một lượt đều đúng hình, câu hỏi còn lại chỉ là s. Đây cũng là lúc boxing và downstream lồng sâu bị phạt nặng nhất, vì nhân với toàn bộ n trong đúng lượt duy nhất đó.

| Điều kiện | Chọn | Vì sao theo công thức |
|---|---|---|
| List vài phần tử trong vòng lặp lồng, gọi hàng nghìn lần mỗi giây | Vòng for trên mảng hoặc List, biến nguyên thủy | F của stream nhân số lần gọi áp đảo phép tính |
| Báo cáo một lần trên hàng trăm nghìn tới triệu dòng trong RAM | Stream với groupingBy và teeing một lượt | F không đáng kể, giảm P từ 3 xuống 1 là thắng lợi chính |
| Nguồn là Iterator chỉ đọc một lần | Một lượt duy nhất: teeing hoặc for cộng vào HashMap | Không thể duyệt lại, P bị ép bằng 1 |
| Thao tác trên mảng nguyên thủy long hoặc int | Vòng for, hoặc LongStream nếu cần pipeline | Tránh boxing làm tăng s của stream |
| Cần early exit (dừng sớm khi tìm thấy) | Vòng for | Stream không dừng sớm một cách tự nhiên ở nhiều phép tính |

Bảng này là hệ quả của cùng một công thức, không phải danh sách luật rời rạc: đổi một trong ba số F, P, n nhân s thì đáp án đổi theo.

### Ví dụ đời thực: job đối soát doanh thu sáng thứ Hai
Job đối soát minh hoạ xử lý khoảng 1,2 triệu dòng mỗi kỳ vào 6 giờ sáng. Bản đầu hợp nhất hai kỳ bằng {{prevMap.get(acc).totalCents()}} trực tiếp: cứ đầu tháng có tài khoản mới mở là NullPointerException, job dừng, đội trực phải chạy tay lúc khách đã giao dịch. Bản sau hợp nhất bằng getOrDefault với PeriodStats(0, 0) như trên, tách điều chỉnh bằng partitioningBy để số liệu điều chỉnh báo cáo riêng và không lẫn vào doanh thu lõi. Sau khi sửa, số lần job chết vì tài khoản mới về 0 trong số liệu minh hoạ nội bộ, và thời gian chạy giảm vì nhánh điều chỉnh đã được tách ngay trong lượt partitioningBy, phần đếm chỉ chạy trên tập điều chỉnh thay vì thêm một lượt filter trên toàn bộ danh sách. Bài học: lỗi của báo cáo hai kỳ gần như luôn nằm ở **khoá thiếu**, không nằm ở phép trừ.

### Pitfall
- **get khoá của phía thiếu được null rồi gọi count():** lỗi kinh điển; luôn getOrDefault với PeriodStats(0, 0) ở bước hợp nhất.
- **Quên một phía khi dựng tập khoá:** chỉ lấy keySet của kỳ này thì tài khoản đã đóng biến mất khỏi báo cáo, chênh lệch kỳ trước bị quên lặng lẽ.
- **Classifier trả null:** groupingBy theo account ném NullPointerException nếu có dòng account null — lọc hoặc quy về một khoá riêng trước khi gom (bài tập 2 xử lý đúng trường hợp này ở bản vòng for).
- **Teeing nhận ba collector con:** không biên dịch được, API chỉ có dạng hai collector; muốn ba chỉ số phải lồng teeing.
- **Gọi collect hai lần trên cùng một Stream object:** ném IllegalStateException với thông báo stream has already been operated upon (luồng đã được thao tác rồi); muốn hai phép tính thì collect một lần bằng downstream gộp, hoặc tạo lại stream từ nguồn.
- **Kết luận stream chậm hơn từ một lần chạy lạnh:** không warmup thì đo chủ yếu là thời gian JIT (trình biên dịch nóng) làm nóng, không phải chi phí pipeline; đo bằng JMH theo các bài trước.

> Senior tip: khi viết báo cáo hai kỳ, hãy viết sẵn ba test cho ba trường hợp khoá — có ở cả hai kỳ, chỉ kỳ này, chỉ kỳ trước — trước cả khi viết code hợp nhất. Thiếu một trường hợp trong test là một NullPointerException đang chờ ngày có tài khoản mới hoặc đóng tài khoản.

### Liên hệ phỏng vấn
Interviewer hay hỏi: hợp nhất hai map theo khoá thiếu hiện 0 viết thế nào để không NullPointerException; partitioningBy khác filter hai lần ở điểm gì và đánh đổi bộ nhớ của downstream toList là gì; teeing nhận mấy collector con và muốn ba chỉ số thì làm sao; khi nào stream chậm hơn vòng for theo số học chứ không theo lời đồn (F, P, n, s); nguồn Iterator chỉ đọc một lần thì collector nào buộc phải một lượt; vì sao gọi terminal operation hai lần trên cùng stream lại lỗi. Bài tập 1 dựng toàn bộ báo cáo chênh lệch bằng partitioningBy, groupingBy và teeing; bài tập 2 là bản vòng for một lượt trên Iterator với các dòng account null bị đếm vào rejected.
`,
  exercises: [
    {
      title: 'Báo cáo chênh lệch hai kỳ: partitioningBy tách điều chỉnh, groupingBy và teeing từng kỳ, hợp nhất khoá thiếu',
      prompt: 'Cho {{record Sale(String account, long amountCents, boolean adjustment)}}, {{record PeriodStats(long count, long totalCents)}}, {{record AccountDelta(long curCount, long curTotal, long prevCount, long prevTotal)}} và {{record DeltaReportResult(Map<String, AccountDelta> byAccount, PeriodStats currentAdjustments, PeriodStats previousAdjustments)}}. Viết {{DeltaReport.report(List<Sale> current, List<Sale> previous)}}:\n- Ở từng kỳ, dùng {{partitioningBy}} theo cờ adjustment để tách giao dịch điều chỉnh khỏi giao dịch thường.\n- Nhánh thường: {{groupingBy}} theo account với downstream {{teeing}} gồm counting và summingLong để được PeriodStats từng tài khoản.\n- Nhánh điều chỉnh: {{teeing}} counting và summingLong để được PeriodStats tổng điều chỉnh của kỳ; kỳ không có điều chỉnh thì count 0, total 0.\n- {{byAccount}} là hợp của các tài khoản xuất hiện ở nhánh thường của **hai kỳ**, sắp xếp tăng dần theo tên tài khoản; tài khoản chỉ có ở một kỳ thì phía còn lại count 0 và total 0.\n- Giả sử account của giao dịch thường không null.',
      starter: `record Sale(String account, long amountCents, boolean adjustment) {}
record PeriodStats(long count, long totalCents) {}
record AccountDelta(long curCount, long curTotal, long prevCount, long prevTotal) {}
record DeltaReportResult(Map<String, AccountDelta> byAccount, PeriodStats currentAdjustments, PeriodStats previousAdjustments) {}

class DeltaReport {
    static DeltaReportResult report(List<Sale> current, List<Sale> previous) {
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
    static Sale s(String acc, long amt, boolean adj) { return new Sale(acc, amt, adj); }
    public static void main(String[] args) {
        check("hop nhat khoa thieu ca hai chieu", () -> {
            DeltaReportResult r = DeltaReport.report(
                List.of(s("A", 100, false), s("A", 50, false), s("B", 200, false)),
                List.of(s("A", 70, false), s("C", 300, false)));
            eq(List.of("A", "B", "C"), new ArrayList<>(r.byAccount().keySet()));
            eq(new AccountDelta(2, 150, 1, 70), r.byAccount().get("A"));
            eq(new AccountDelta(1, 200, 0, 0), r.byAccount().get("B"));
            eq(new AccountDelta(0, 0, 1, 300), r.byAccount().get("C"));
        });
        check("giao dich dieu chinh tach khoi doanh thu loi", () -> {
            DeltaReportResult r = DeltaReport.report(
                List.of(s("A", 100, false), s("A", 999, true)),
                List.of(s("X", 40, true), s("Y", 60, true)));
            eq(new AccountDelta(1, 100, 0, 0), r.byAccount().get("A"));
            eq(1, r.byAccount().size());
            eq(new PeriodStats(1, 999), r.currentAdjustments());
            eq(new PeriodStats(2, 100), r.previousAdjustments());
        });
        check("ca hai ky rong", () -> {
            DeltaReportResult r = DeltaReport.report(List.of(), List.of());
            eq(true, r.byAccount().isEmpty());
            eq(new PeriodStats(0, 0), r.currentAdjustments());
            eq(new PeriodStats(0, 0), r.previousAdjustments());
        });
        check("chi co giao dich dieu chinh", () -> {
            DeltaReportResult r = DeltaReport.report(List.of(s("A", 5, true)), List.of());
            eq(true, r.byAccount().isEmpty());
            eq(new PeriodStats(1, 5), r.currentAdjustments());
            eq(new PeriodStats(0, 0), r.previousAdjustments());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Sale(String account, long amountCents, boolean adjustment) {}
record PeriodStats(long count, long totalCents) {}
record AccountDelta(long curCount, long curTotal, long prevCount, long prevTotal) {}
record DeltaReportResult(Map<String, AccountDelta> byAccount, PeriodStats currentAdjustments, PeriodStats previousAdjustments) {}

class DeltaReport {
    private record PeriodData(Map<String, PeriodStats> byAccount, PeriodStats adjustments) {}

    private static PeriodData byPeriod(List<Sale> sales) {
        Map<Boolean, List<Sale>> parts = sales.stream().collect(Collectors.partitioningBy(
            Sale::adjustment, Collectors.toList()));
        Map<String, PeriodStats> normals = parts.get(Boolean.FALSE).stream().collect(Collectors.groupingBy(
            Sale::account,
            Collectors.teeing(
                Collectors.counting(),
                Collectors.summingLong(Sale::amountCents),
                (count, total) -> new PeriodStats(count, total))));
        PeriodStats adj = parts.get(Boolean.TRUE).stream().collect(Collectors.teeing(
            Collectors.counting(),
            Collectors.summingLong(Sale::amountCents),
            (count, total) -> new PeriodStats(count, total)));
        return new PeriodData(normals, adj);
    }

    static DeltaReportResult report(List<Sale> current, List<Sale> previous) {
        PeriodData cur = byPeriod(current);
        PeriodData prev = byPeriod(previous);
        Set<String> accounts = new TreeSet<>();
        accounts.addAll(cur.byAccount().keySet());
        accounts.addAll(prev.byAccount().keySet());
        Map<String, AccountDelta> merged = new TreeMap<>();
        for (String acc : accounts) {
            PeriodStats c = cur.byAccount().getOrDefault(acc, new PeriodStats(0, 0));
            PeriodStats p = prev.byAccount().getOrDefault(acc, new PeriodStats(0, 0));
            merged.put(acc, new AccountDelta(c.count(), c.totalCents(), p.count(), p.totalCents()));
        }
        return new DeltaReportResult(merged, cur.adjustments(), prev.adjustments());
    }
}`,
      hints: [
        'Mỗi kỳ xử lý độc lập: partitioningBy cho hai danh sách con, nhánh thường đi groupingBy kèm teeing, nhánh điều chỉnh đi teeing trực tiếp.',
        'partitioningBy luôn trả đủ hai key nên lấy nhánh bằng get(Boolean.TRUE) và get(Boolean.FALSE) không bao giờ được null, kể cả khi danh sách gốc rỗng.',
        'Bước hợp nhất là nơi duy nhất dễ chết: dựng tập hợp khoá là hợp của hai keySet rồi getOrDefault với PeriodStats(0, 0) cho cả hai phía.',
      ],
      explain: 'Chia bài toán thành ba miếng rõ ràng: tách điều chỉnh bằng partitioningBy, gom từng tài khoản ở nhánh thường bằng groupingBy kèm teeing, rồi hợp nhất khoá bằng getOrDefault. Chỗ chết kinh điển là bước hợp nhất — lấy trực tiếp prevMap.get(acc).totalCents() sẽ NullPointerException ngay khi có tài khoản mới chỉ xuất hiện ở kỳ này, đúng như sự cố trong thân bài.\n\nLỗi hay gặp: chỉ dựng tập khoá từ một kỳ nên tài khoản của kỳ còn lại biến mất lặng lẽ; để giao dịch điều chỉnh lọt vào byAccount khiến doanh thu lõi bị sai; và quên rằng teeing chỉ nhận hai collector con nên cố viết ba xuống downstream sẽ lỗi biên dịch.',
    },
    {
      title: 'Bản vòng for một lượt trên Iterator: cộng tổng theo tài khoản, đếm dòng hỏng vào rejected',
      prompt: 'Cho {{record Row(String account, long amountCents)}} và {{record SumResult(Map<String, Long> totals, long rejected)}}. Viết {{OnePass.sumByAccount(Iterator<Row> rows)}} bằng **vòng for một lượt** trên Iterator (không dựng stream, không duyệt lại nguồn):\n- Dòng có account null hoặc toàn khoảng trắng thì bỏ qua khỏi totals và tăng rejected lên 1. Amount âm vẫn hợp lệ và được cộng bình thường.\n- Các dòng còn lại cộng dồn amountCents theo account vào totals.\n- Iterator rỗng thì trả totals rỗng và rejected 0.\n- Để tránh boxing mỗi lần cộng, tích luỹ vào {{Map<String, long[]>>}} rồi chuyển sang Map<String, Long> ở cuối.',
      starter: `record Row(String account, long amountCents) {}
record SumResult(Map<String, Long> totals, long rejected) {}

class OnePass {
    static SumResult sumByAccount(Iterator<Row> rows) {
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
        check("cong dung va dem rejected cho account hong", () -> {
            Iterator<Row> it = List.of(
                new Row("A", 100), new Row("B", 50), new Row("A", 25),
                new Row(null, 999), new Row("   ", 5)).iterator();
            SumResult r = OnePass.sumByAccount(it);
            eq(Map.of("A", 125L, "B", 50L), r.totals());
            eq(2L, r.rejected());
            eq(false, it.hasNext());
        });
        check("iterator rong", () -> {
            SumResult r = OnePass.sumByAccount(List.<Row>of().iterator());
            eq(true, r.totals().isEmpty());
            eq(0L, r.rejected());
        });
        check("amount am van duoc cong", () -> {
            SumResult r = OnePass.sumByAccount(List.of(new Row("A", 100), new Row("A", -30)).iterator());
            eq(Map.of("A", 70L), r.totals());
            eq(0L, r.rejected());
        });
        check("toan dong hong", () -> {
            SumResult r = OnePass.sumByAccount(List.of(new Row(null, 1), new Row("", 2)).iterator());
            eq(true, r.totals().isEmpty());
            eq(2L, r.rejected());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Row(String account, long amountCents) {}
record SumResult(Map<String, Long> totals, long rejected) {}

class OnePass {
    static SumResult sumByAccount(Iterator<Row> rows) {
        Map<String, long[]> acc = new HashMap<>();
        long rejected = 0;
        while (rows.hasNext()) {
            Row row = rows.next();
            if (row.account() == null || row.account().isBlank()) {
                rejected++;
                continue;
            }
            long[] box = acc.computeIfAbsent(row.account(), k -> new long[1]);
            box[0] += row.amountCents();
        }
        Map<String, Long> totals = new HashMap<>();
        acc.forEach((account, box) -> totals.put(account, box[0]));
        return new SumResult(totals, rejected);
    }
}`,
      hints: [
        'Iterator chỉ có hasNext và next: vòng while truy cập đúng một lần cho phép đếm rejected ngay trong cùng lượt đó.',
        'Dùng long[1] làm hộp tích luỹ để phép cộng chạy trên biến nguyên thủy, tránh đóng hộp Long trong vòng lặp.',
        'Chuyển sang Map<String, Long> chỉ một lần ở cuối bằng forEach trên bản đồ tích luỹ.',
      ],
      explain: 'Đây là hình ảnh cụ thể của một lượt duy nhất khi nguồn không cho duyệt lại: vòng while lấy từng dòng đúng một lần, dòng account hỏng được đếm vào rejected thay vì làm groupingBy chết NullPointerException như bản stream (classifier trả null). Tích luỹ bằng long[1] giữ phép cộng trên nguyên thủy trong vòng lặp, chỉ đóng hộp một lần khi chuyển kết quả ở cuối — đây chính là cách bản vòng for giảm chi phí mỗi phần tử s trong mô hình chi phí của thân bài.\n\nLỗi hay gặp: dùng merge với Long khiến boxing xảy ra ở từng dòng; quên kiểm account null trước computeIfAbsent (HashMap chấp nhận khoá null nên lỗi sẽ lặng lẽ thành một nhóm rác thay vì được đếm vào rejected); và cố duyệt nguồn hai lần — lần hai Iterator đã cạn nên kết quả sai mà không có ngoại lệ nào báo.',
    },
  ],
  check: [
    {
      q: 'Tài khoản B chỉ có giao dịch ở kỳ này, không có ở kỳ trước. Trong byAccount, AccountDelta của B có prevCount và prevTotal bằng bao nhiêu?',
      options: [
        'Null, vì map của kỳ trước không chứa khoá B',
        '0 và 0, vì phía thiếu được coi là đóng góp bằng không',
        'Bị loại khỏi báo cáo vì không có ở cả hai kỳ',
        'Bằng số của tài khoản đứng trước nó theo thứ tự alphabet',
      ],
      answer: 1,
      explain: 'Bước hợp nhất khoá lấy hợp của hai keySet và dùng getOrDefault với PeriodStats(0, 0) cho phía thiếu, nên B vẫn xuất hiện với prevCount 0 và prevTotal 0. Map.get trực tiếp cho null là nguồn của NullPointerException kinh điển; loại B khỏi báo cáo thì mất đúng thông tin tài khoản mới.',
    },
    {
      q: 'Collectors.teeing nhận trực tiếp mấy downstream collector?',
      options: [
        'Một collector duy nhất',
        'Đúng hai collector, muốn thêm chỉ số thứ ba phải lồng teeing',
        'Tối đa năm collector',
        'Không giới hạn, truyền bao nhiêu cũng được',
      ],
      answer: 1,
      explain: 'API của teeing chỉ có dạng nhận hai collector con kèm một hàm gộp BiFunction. Muốn ba chỉ số như đếm, tổng và lớn nhất thì lồng teeing: teeing của một teeing con với collector thứ ba, rồi gộp tiếp ở lớp ngoài.',
    },
    {
      q: 'Theo mô hình chi phí F cộng P nhân n nhân s, trường hợp nào vòng for thắng stream rõ rệt nhất?',
      options: [
        'Báo cáo một lần trên hai triệu dòng đã nằm trong RAM',
        'Pipeline chạy trên danh sách 3 phần tử bên trong vòng lặp lồng được gọi hàng nghìn lần mỗi giây',
        'Nguồn là Iterator chỉ duyệt được một vòng',
        'Cần gom nhóm theo khoá bằng groupingBy',
      ],
      answer: 1,
      explain: 'Khi n rất nhỏ và số lần gọi rất lớn, chi phí dựng pipeline cố định F nhân với số lần gọi áp đảo phép tính thật, nên vòng for cộng thẳng vào biến nguyên thủy thắng. Ngược lại với n lớn một lần gọi thì F không đáng kể và số lượt duyệt P mới quyết định; nguồn một lần ép P bằng 1 cho cả hai lựa chọn.',
    },
    {
      q: 'Sau khi đã collect xong từ một Stream object, gọi tiếp một terminal operation nữa trên chính stream đó thì điều gì xảy ra?',
      options: [
        'Stream tự tạo lại từ đầu và chạy lần hai bình thường',
        'Ném IllegalStateException vì stream đã được thao tác rồi',
        'Trả về kết quả rỗng ở lần hai',
        'Chỉ chạy lại phần tử đầu tiên',
      ],
      answer: 1,
      explain: 'Mỗi Stream object chỉ dùng một lần: sau một terminal operation, stream đóng trạng thái và thao tác tiếp theo ném IllegalStateException với thông báo stream has already been operated upon. Muốn hai phép tính thì gộp bằng downstream và teeing trong một lần collect, hoặc tạo stream mới từ nguồn còn đọc lại được.',
    },
  ],
  related: ['modern-008', 'modern-016', 'modern-067'],
  tags: ['Stream', 'groupingBy', 'partitioningBy', 'teeing', 'outer join', 'Iterator', 'performance'],
},
{
  id: 'lesson-modern-024',
  track: 'modern',
  order: 24,
  title: 'Thứ tự pattern, dominance, case null và non-sealed leaf: thiết kế sealed hierarchy mở đúng chỗ (Java 21, bài tập Java 17)',
  level: 'lead',
  minutes: 40,
  goals: [
    'Giải thích vì sao pattern matching cho switch xét các nhánh theo thứ tự, và một pattern tổng quát đứng trước sẽ khiến các pattern con phía sau thành lỗi biên dịch unreachable case',
    'Nêu đúng ba quy tắc thứ tự hay gặp: subtype trước supertype, nhánh có guard trước nhánh tổng quát cùng kiểu, và case null phải có mặt tường minh nếu selector có thể null',
    'Trình bày trường hợp record pattern lồng không khớp khi một component trung gian là null, và vì sao phải có nhánh dự phòng cho None',
    'Thiết kế một non-sealed leaf cho plugin đối tác trong một sealed hierarchy, và nêu rõ cái giá phải trả: mất exhaustiveness đúng tại nhánh mở đó',
  ],
  body: `**Tóm tắt:** Các bài trước trong track này đã dạy dùng {{record}} cộng {{sealed interface}} để mô hình hoá kết quả nghiệp vụ và để compiler bắt switch thiếu nhánh. Bài này đi vào nửa còn lại mà code thật hay vấp: **thứ tự các nhánh pattern**. Switch pattern matching của Java 21 xét các nhánh đúng theo thứ tự viết, nhánh khớp đầu tiên thắng; vì vậy một pattern tổng quát viết trước sẽ **nuốt** mọi pattern hẹp phía sau và compiler báo lỗi unreachable case. Kèm theo là ba bẫy cụ thể: selector bằng {{null}} ném NullPointerException nếu không có {{case null}}, record pattern lồng **không khớp** khi component ở giữa là {{null}}, và nhánh mở {{non-sealed}} cho plugin thì đánh đổi đúng cái bảo đảm exhaustive mà sealed mang lại. Bài tập biên dịch bằng Java 17 nên viết lại cùng kỷ luật thứ tự bằng chuỗi {{instanceof}} có pattern.

### Thuật ngữ, nói một lần cho rõ
- **Dominance (sự bị che khuất):** một nhánh không bao giờ được chọn vì một nhánh trước đó đã khớp mọi giá trị mà nó có thể khớp. Compiler Java 21 coi đây là lỗi biên dịch, không phải cảnh báo.
- **Selector:** biểu thức sau từ khoá {{switch}}, là giá trị đang được xét. Nếu selector là {{null}} mà không có nhánh {{case null}}, Java 21 ném {{NullPointerException}} ngay khi vào switch.
- **Universal pattern:** pattern khớp mọi giá trị không null, ví dụ {{case Payment p ->}} khi biến {{p}} có kiểu là chính kiểu của selector. Nó che khuất mọi nhánh phía sau.
- **Non-sealed leaf:** một subtype được đánh dấu {{non-sealed}} để các class khác vẫn được phép mở rộng nó tiếp, trong khi các nhánh anh em còn lại của sealed hierarchy vẫn bị khoá chặt.
- **Permits:** mệnh đề liệt kê các subtype trực tiếp được phép của một sealed type. Nếu mọi subtype nằm **cùng một file** (cùng compilation unit) thì compiler tự suy ra danh sách permits và ta được phép lược bỏ mệnh đề này; subtype nằm ở file khác thì phải liệt kê tường minh. Mọi subtype trực tiếp phải nằm cùng module và cùng package với sealed type.

~~~flow
title: Thu tu xet cac nhanh pattern
sel[Selector vao switch] -> n1{Nhanh 1 khop?}
n1 -> win1[Chon nhanh 1, dung lai]: co
n1 -> n2{Nhanh 2 khop?}: khong
n2 -> win2[Chon nhanh 2, dung lai]: co
n2 -> n3{Nhanh 3 khop?}: khong
n3 -> end[Het nhanh: loi neu switch expression]
~~~

### Quy tắc 1: subtype trước, supertype sau
Pattern matching xét nhánh theo thứ tự viết nên sẵn. Hệ quả trực tiếp: nhánh cho kiểu con phải đứng **trước** nhánh cho kiểu cha.

~~~java
sealed interface Payment permits Card, Bank, PartnerPayment {}
// Java 21 — viết đúng thứ tự
long fee(Payment p) {
    return switch (p) {
        case null -> -1L;                       // null luôn phải có nhánh riêng nếu có thể xảy ra
        case Card(String last4, long amount) -> amount / 100;   // hẹp trước
        case Bank(long amount) -> 3000L;
        case PartnerPayment pp -> 5000L;        // nhánh mở: xem mục dưới
    };
}
~~~

Nếu viết {{case Payment p ->}} ở đầu, compiler báo lỗi ở mọi nhánh sau vì không còn giá trị nào tới được chúng. Đây là khác biệt quan trọng so với {{if-else}}: đặt sai thứ tự trong {{if-else}} chỉ là lỗi logic chạy sai âm thầm, còn trong switch pattern, compiler **bắt** ngay. Kỷ luật thực tế: luôn xếp nhánh theo chiều hẹp dần, từ subtype cụ thể nhất tới supertype rộng nhất, và để nhánh tổng quát làm chốt cuối.

### Quy tắc 2: nhánh có guard đứng trước nhánh tổng quát cùng kiểu
Guard {{when}} thêm điều kiện phụ. Nhánh có guard chỉ khớp một **tập con** của kiểu, nên nó phải đứng trước nhánh không guard của cùng kiểu đó:

~~~java
// Java 21
String route(ChargeResult r) {
    return switch (r) {
        case Declined(String code, boolean retryable) when retryable -> "RETRY " + code;
        case Declined(String code, boolean retryable) -> "DECLINED " + code;
        case Approved(long charged) -> "OK " + charged;
    };
}
~~~

Viết ngược thứ tự: nhánh {{Declined}} tổng quát đứng trước sẽ khớp cả trường hợp retryable, nhánh có guard phía sau không bao giờ được chọn và compiler báo unreachable. Một điểm tinh tế hay bị hỏi phỏng vấn: guard **không đóng góp** vào exhaustiveness. Compiler không suy luận điều kiện boolean có phủ hết giá trị hay không, nên mỗi kiểu vẫn cần một nhánh không guard làm "đáy" như ở trên.

### Quy tắc 3: case null là nhánh tường minh, không tự có
Với {{instanceof}}, {{null instanceof Card}} luôn là {{false}} nên chuỗi {{instanceof}} bỏ qua null một cách tự nhiên và rơi xuống cuối hàm. Với switch pattern thì khác: selector null **ném NullPointerException** trừ khi có {{case null}}.

~~~java
// Java 21: không có case null thì selector null ném NPE ngay khi vào switch
String label(Payment p) {
    return switch (p) {
        case Payment pay -> pay.toString();
    };
}
// Viết đúng: thêm case null -> "NULL" làm nhánh đầu tiên
~~~

Hệ quả production: dữ liệu từ DB hoặc JSON thiếu trường lúc nào cũng có thể tới tay ta dưới dạng {{null}}. {{case null}} là nơi ta quyết định tường minh ý nghĩa của "không có dữ liệu", thay vì để NullPointerException tự quyết thay. Trong bản Java 17 của bài tập, cùng kỷ luật đó viết thành {{if (e == null)}} ở dòng đầu tiên của chuỗi {{instanceof}}.

### Bẫy lồng nhau: record pattern không khớp khi component ở giữa là null
Record pattern lồng giả định chuỗi component không bị đứt giữa chừng:

~~~java
record Address(String city, int km) {}
record Standard(Address to, int days) {}

// Java 21
String describe(Object d) {
    return switch (d) {
        case Standard(Address(String city, int km), int days) -> city;
        default -> "unknown";
    };
}
~~~

Nếu {{Standard}} có {{to}} bằng {{null}}, pattern lồng **không khớp** (component cần bóc là một record nhưng giá trị là null) và execution rơi xuống nhánh sau. Đây là hành vi đúng theo đặc tả, nhưng nó là một bẫy đọc code: người viết tưởng nhánh đầu đã "chặn" mọi Standard, thực tế Standard có địa chỉ null lại trượt xuống default. Cách viết vững là thêm nhánh dự phòng tường minh phía sau cho trường hợp component null, thay vì dựa vào một {{default}} mơ hồ. Ở Java 17, cùng bẫy này xuất hiện dưới dạng {{s.to().city()}} ném NullPointerException khi {{to}} null, nên chuỗi instanceof phải kiểm tra từng tầng.

### Non-sealed leaf: mở đúng một chỗ cho plugin
Sealed hierarchy khoá chặt mọi subtype. Nhưng có tình huống nghiệp vụ cần mở: đối tác thứ ba tự thêm phương thức thanh toán của họ vào hệ thống, team lõi không muốn liệt kê trước mọi đối tác tương lai. Công cụ là {{non-sealed}}:

~~~java
sealed interface Payment permits Card, Bank, PartnerPayment {}
record Card(String last4, long amount) implements Payment {}
record Bank(long amount) implements Payment {}
non-sealed class PartnerPayment implements Payment {   // mở đường cho mọi subclass khác
    private final long amount;
    PartnerPayment(long amount) { this.amount = amount; }
    long amount() { return amount; }
}
~~~

Ba hệ quả cần nêu rõ khi quyết định mở:

1. **Mất exhaustiveness đúng tại nhánh mở.** Switch expression trên {{Payment}} vẫn phải có nhánh {{PartnerPayment}} làm chốt, nhưng compiler không còn biết còn bao nhiêu subclass của PartnerPayment tồn tại ngoài kia; mọi subclass mới đều rơi vào nhánh đó. An toàn của sealed chỉ còn nguyên ở các nhánh Card và Bank, đúng như thiết kế "mở một chỗ, khoá phần còn lại".
2. **Record không làm non-sealed được.** Record là final theo mặc định nên record luôn là lá đóng. Muốn một nhánh mở phải dùng class thường đánh dấu {{non-sealed}}, và tự viết tay constructor, accessor, equals nếu cần.
3. **Lược bỏ permits có điều kiện.** Nếu Card, Bank và PartnerPayment nằm cùng một file với sealed interface, ta được phép không viết mệnh đề {{permits}}. Khi tách mỗi subtype ra file riêng, mệnh đề permits bắt buộc phải liệt kê đủ, và mọi subtype trực tiếp buộc phải cùng package. Quên một cái tên trong permits khi tách file là lỗi biên dịch ngay, điều này thực ra có lợi: danh sách subtype luôn tường minh trong code.

~~~flow
title: Sealed khoa chat, non-sealed mo mot nhanh
pay[Sealed Payment] -> card[(Card: record la)] 
pay -> bank[(Bank: record la)]
pay -> partner[PartnerPayment: non-sealed]
partner -> sub1[Subclass doi tac A]
partner -> sub2[Subclass doi tac B]
~~~

So với lựa chọn thay thế hay bị cân nhắc là dùng {{enum}}: enum không mang dữ liệu riêng theo từng hằng một cách tự nhiên (muốn mang dữ liệu phải nhồi field vào mọi hằng) và không cho mở rộng bên ngoài. Sealed hierarchy mạnh hơn ở chỗ mỗi variant là một kiểu riêng, bóc được đúng field của nó trong pattern, nhưng chính vì vậy kỷ luật thứ tự và null ở trên là cái giá phải học.

### Ví dụ đời thực: nhánh tổng quát viết trước nuốt mất nhánh VIP
Một cổng thanh toán minh hoạ có code tính phí xử lý trên {{Payment}} viết bằng chuỗi {{instanceof}} theo phong cách Java 17. Bản đầu đặt một nhánh kiểm tra kiểu {{Payment}} tổng quát ở đầu để "phòng trường hợp lạ" (trả phí mặc định 5000), rồi mới tới các nhánh thẻ và ngân hàng ở phía sau. Từ lần deploy đó, mọi giao dịch thẻ đều nhận phí mặc định 5000 thay vì phí thẻ theo phần trăm, đối soát cuối ngày lệch ở đúng nhóm giao dịch thẻ và đội trực mất nửa buổi mới thấy vấn đề nằm ở thứ tự nhánh. Điều đáng sợ là ở Java 17 code vẫn biên dịch và vẫn chạy, chỉ sai số tiền, vì compiler không kiểm tra dominance cho chuỗi {{instanceof}}. Khi chuyển sang switch pattern Java 21, đúng lỗi này bị compiler chặn ngay: nhánh tổng quát đứng trước khiến các nhánh hẹp phía sau thành unreachable case, và thêm {{default}} ở cuối cũng không cứu được — dominance là lỗi biên dịch bất kể có {{default}} hay không. Bài học: nhánh tổng quát đặt sai chỗ là lỗi tiền thật, và kỷ luật "hẹp trước, rộng sau, không default mơ hồ" là chốt chặn rẻ nhất.

### Pitfall
- **Đặt supertype pattern trước subtype pattern:** các nhánh sau thành unreachable case và lỗi biên dịch (thêm {{default}} ở cuối cũng không cứu được); bản Java 17 bằng {{instanceof}} tương ứng thì âm thầm sai logic như ví dụ trên.
- **Quên case null:** selector null từ dữ liệu DB thiếu trường làm toàn bộ switch ném NullPointerException thay vì rơi vào một nhánh xử lý tường minh.
- **Tưởng record pattern lồng bắt hết mọi bản ghi của kiểu ngoài:** component trung gian null làm pattern trượt không khớp, cần nhánh dự phòng.
- **Mở non-sealed quá tay:** mở cả hierarchy ở nhiều chỗ thì sealed chỉ còn là hình thức, compiler không bắt được switch thiếu nhánh ở những chỗ đã mở.
- **Lược bỏ permits khi subtype đã tách file:** lỗi biên dịch; chỉ lược được khi mọi subtype nằm cùng compilation unit.
- **Cố làm record thành non-sealed:** không được, record là final; nhánh mở buộc phải là class thường.

> Senior tip: khi review một switch pattern trên sealed type, hãy đọc nó theo đúng thứ tự xét của compiler và tự hỏi ba câu cho từng nhánh: nhánh này có bị nhánh trước nuốt không, null rơi vào đâu, và subtype mới của nhánh mở này sẽ rơi xuống đâu. Ba câu hỏi đó bắt được gần hết lỗi của pattern matching trong production.

### Liên hệ phỏng vấn
Interviewer hay hỏi: vì sao thứ tự nhánh trong switch pattern quan trọng hơn if-else; unreachable case trong switch pattern khác lỗi logic trong if-else ở điểm nào; selector null thì switch pattern làm gì và Java 17 xử lý khác ra sao qua instanceof; record pattern lồng có khớp khi component trung gian null không; non-sealed dùng khi nào và đánh đổi gì so với sealed hoàn toàn; khi nào được phép lược bỏ mệnh đề permits. Bài tập 1 bắt bạn viết chuỗi instanceof đúng kỷ luật null trước, hẹp trước ở Java 17; bài tập 2 mô phỏng non-sealed leaf với nhánh mở đặt cuối cùng.`,
  exercises: [
    {
      title: 'Chuỗi instanceof đúng kỷ luật: null trước, subtype hẹp trước nhánh tổng quát sau cùng',
      prompt: 'Cho sealed Hierarchy gồm {{record Click(String page)}}, {{record Purchase(long amountCents)}} và {{record Suspicious(long amountCents, boolean bot)}} đều implements {{Event}}. Viết {{EventRouter.route(Event)}}:\n- {{null}} trả về chuỗi NULL (nhánh null luôn đứng đầu).\n- Purchase trả về BILL cộng amountCents, ví dụ BILL 150000.\n- Suspicious có bot là true trả về QUARANTINE; bot là false trả về REVIEW cộng amountCents.\n- Click trả về FREE cộng page.\n- Trường hợp rơi xuống cuối (variant chưa xử lý) phải ném AssertionError kèm thông báo, không trả chuỗi rỗng.\nViết {{EventRouter.isBillable(Event)}} trả true **chỉ** khi là Purchase; null và hai variant còn lại trả false (lưu ý instanceof với null luôn false nên hàm này tự null-safe).\nDùng chuỗi {{instanceof}} có pattern (Java 17), không dùng switch pattern matching.',
      starter: `sealed interface Event permits Click, Purchase, Suspicious {}
record Click(String page) implements Event {}
record Purchase(long amountCents) implements Event {}
record Suspicious(long amountCents, boolean bot) implements Event {}

class EventRouter {
    static String route(Event e) {
        throw new UnsupportedOperationException("TODO");
    }
    static boolean isBillable(Event e) {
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
        check("null di vao nhanh NULL", () -> eq("NULL", EventRouter.route(null)));
        check("purchase tinh tien bill", () -> eq("BILL 150000", EventRouter.route(new Purchase(150000))));
        check("suspicious bot bi cach ly", () -> eq("QUARANTINE", EventRouter.route(new Suspicious(999, true))));
        check("suspicious nguoi that duoc review", () -> eq("REVIEW 999", EventRouter.route(new Suspicious(999, false))));
        check("click mien phi", () -> eq("FREE home", EventRouter.route(new Click("home"))));
        check("isBillable chi dung cho Purchase va tu null-safe", () -> {
            eq(true, EventRouter.isBillable(new Purchase(1)));
            eq(false, EventRouter.isBillable(new Click("x")));
            eq(false, EventRouter.isBillable(new Suspicious(1, false)));
            eq(false, EventRouter.isBillable(null));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface Event permits Click, Purchase, Suspicious {}
record Click(String page) implements Event {}
record Purchase(long amountCents) implements Event {}
record Suspicious(long amountCents, boolean bot) implements Event {}

class EventRouter {
    static String route(Event e) {
        if (e == null) return "NULL";                       // null đứng đầu, tường minh
        if (e instanceof Purchase p) return "BILL " + p.amountCents();
        if (e instanceof Suspicious s) return s.bot() ? "QUARANTINE" : "REVIEW " + s.amountCents();
        if (e instanceof Click c) return "FREE " + c.page();
        throw new AssertionError("variant chua xu ly: " + e);  // chốt cuối không nuốt lặng lẽ
    }
    static boolean isBillable(Event e) {
        return e instanceof Purchase;   // instanceof với null luôn false: tự null-safe
    }
}`,
      hints: [
        'Dòng đầu tiên của route phải là kiểm tra null tường minh, vì instanceof với null luôn false nên null sẽ rơi thẳng xuống cuối hàm.',
        'Pattern matching cho biến đã khớp kiểu: viết if (e instanceof Purchase p) rồi dùng ngay p.amountCents() mà không cần cast.',
        'isBillable không cần kiểm tra null riêng: biểu thức e instanceof Purchase đã trả false khi e là null.',
      ],
      explain: 'Chuỗi instanceof ở Java 17 mô phỏng đúng kỷ luật thứ tự của switch pattern Java 21: null tường minh ở đầu, từng subtype hẹp được xét theo thứ tự, và chốt cuối ném AssertionError thay vì trả giá trị mặc định lặng lẽ. Điểm khác biệt đáng nhớ: với instanceof, null tự động trượt qua mọi nhánh nên isBillable null-safe miễn phí; còn switch pattern selector null sẽ ném NullPointerException nếu thiếu case null. Lỗi hay gặp: quên nhánh null trong route làm null rơi xuống AssertionError với thông báo sai bản chất; và đặt một nhánh kiểm tra kiểu cha chung quá sớm khiến các nhánh con phía sau không bao giờ tới được.',
    },
    {
      title: 'Mô phỏng non-sealed leaf: nhánh mở đặt cuối làm chốt cho mọi subclass của đối tác',
      prompt: 'Cho sealed interface {{Payment}} permits {{CardPayment}}, {{BankPayment}} và {{PartnerPayment}}. Hai record đầu là lá đóng; {{PartnerPayment}} là class thường đánh dấu {{non-sealed}} (đối tác được phép tự subclass) với {{amountCents()}}.\nViết {{Fee.of(Payment)}}:\n- {{null}} trả về -1.\n- CardPayment trả phí 1 phần trăm amountCents (chia nguyên cho 100).\n- BankPayment trả phí cố định 3000.\n- PartnerPayment trả phí cố định 5000: đây là nhánh mở đặt **cuối cùng**, mọi subclass tương lai của PartnerPayment đều rơi vào đây.\n- Rơi xuống cuối mà không khớp nhánh nào thì ném AssertionError.\nLưu ý thứ tự: nhánh PartnerPayment là chốt dự phòng cho cây con mở, không được đặt trước hai nhánh record đóng nếu sau này có nhánh tổng quát hơn.',
      starter: `sealed interface Payment permits CardPayment, BankPayment, PartnerPayment {}
record CardPayment(long amountCents) implements Payment {}
record BankPayment(long amountCents) implements Payment {}
non-sealed class PartnerPayment implements Payment {
    private final long amountCents;
    PartnerPayment(long amountCents) { this.amountCents = amountCents; }
    long amountCents() { return amountCents; }
}

class Fee {
    static long of(Payment p) {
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
        check("null tra ve -1", () -> eq(-1L, Fee.of(null)));
        check("card tinh 1 phan tram", () -> eq(2500L, Fee.of(new CardPayment(250000))));
        check("bank phi co dinh", () -> eq(3000L, Fee.of(new BankPayment(123456))));
        check("partner thuong roi vao nhanh mo", () -> eq(5000L, Fee.of(new PartnerPayment(777))));
        check("subclass tuong lai cua partner cung roi vao nhanh mo", () -> {
            class WalletPartner extends PartnerPayment {
                WalletPartner(long a) { super(a); }
            }
            eq(5000L, Fee.of(new WalletPartner(42)));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface Payment permits CardPayment, BankPayment, PartnerPayment {}
record CardPayment(long amountCents) implements Payment {}
record BankPayment(long amountCents) implements Payment {}
non-sealed class PartnerPayment implements Payment {
    private final long amountCents;
    PartnerPayment(long amountCents) { this.amountCents = amountCents; }
    long amountCents() { return amountCents; }
}

class Fee {
    static long of(Payment p) {
        if (p == null) return -1L;
        if (p instanceof CardPayment c) return c.amountCents() / 100;
        if (p instanceof BankPayment b) return 3000L;
        if (p instanceof PartnerPayment pp) return 5000L;   // nhánh mở cuối cùng: nuốt mọi subclass đối tác
        throw new AssertionError("variant chua xu ly: " + p);
    }
}`,
      hints: [
        'Nhánh PartnerPayment dùng instanceof bình thường: nó khớp cả PartnerPayment lẫn mọi subclass của nó, nên đặt nó cuối cùng làm chốt.',
        'CardPayment chia nguyên cho 100 bằng phép chia số nguyên của long, không cần làm tròn phần lẻ.',
        'Subclass của PartnerPayment khai báo trong test vẫn được instanceof PartnerPayment bắt đúng, đó chính là ý nghĩa của nhánh mở.',
      ],
      explain: 'Điểm cốt lõi là non-sealed biến một nhánh của sealed hierarchy thành cửa mở có kiểm soát: hai record CardPayment và BankPayment vẫn bị khoá chặt, compiler vẫn liệt kê được chúng, còn mọi subclass tương lai của PartnerPayment đều rơi vào đúng một nhánh instanceof cuối cùng. Cái giá là exhaustiveness mất đúng tại nhánh mở đó: thêm một subclass đối tác mới sẽ không làm code này lỗi biên dịch, và đó là chủ ý của thiết kế plugin, không phải sơ suất. Lỗi hay gặp: đặt nhánh mở (hoặc một nhánh kiểm tra kiểu cha chung) lên đầu chuỗi làm hai nhánh record phía sau không bao giờ được xét; quên nhánh null làm null rơi xuống AssertionError; và cố khai báo PartnerPayment bằng record, điều không biên dịch được vì record là final.',
    },
  ],
  check: [
    {
      q: 'Trong switch pattern Java 21, nếu nhánh case Payment p (pattern tổng quát) đứng trước các nhánh case Card, case Bank thì điều gì xảy ra?',
      options: [
        'Các nhánh Card và Bank vẫn chạy bình thường khi gặp đúng kiểu',
        'Compiler báo lỗi unreachable case cho các nhánh phía sau vì không còn giá trị nào tới được chúng',
        'Card và Bank tự bị loại khỏi sealed hierarchy',
        'Chỉ chạy chậm hơn vì phải xét thêm một nhánh',
      ],
      answer: 1,
      explain: 'Pattern matching xét nhánh theo thứ tự viết và nhánh khớp đầu tiên thắng. Pattern tổng quát khớp mọi giá trị không null nên nuốt hết các nhánh hẹp phía sau, và compiler Java 21 báo lỗi unreachable case ngay lúc biên dịch. Đây là lợi thế so với if-else, nơi đặt sai thứ tự chỉ gây lỗi logic âm thầm.',
    },
    {
      q: 'Selector của switch pattern bằng null và không có case null thì điều gì xảy ra?',
      options: [
        'Rơi xuống nhánh default gần nhất',
        'Không nhánh nào khớp và hàm trả về giá trị mặc định của kiểu',
        'Ném NullPointerException ngay khi vào switch',
        'Tự động khớp nhánh đầu tiên',
      ],
      answer: 2,
      explain: 'Switch pattern ném NullPointerException khi selector là null trừ khi có nhánh case null tường minh. Điều này khác instanceof, nơi null luôn cho kết quả false và tự trượt qua mọi nhánh. Vì dữ liệu null từ DB hay JSON là bình thường, case null nên được viết tường minh như một quyết định nghiệp vụ.',
    },
    {
      q: 'Record pattern lồng case Standard(Address(String city, int km), int days) khi Standard có field to bằng null thì sao?',
      options: [
        'Khớp nhánh và biến city nhận null rồi dùng tiếp được',
        'Pattern không khớp vì component cần bóc là record nhưng giá trị là null, execution rơi xuống nhánh sau',
        'Ném NullPointerException ngay tại điểm khớp pattern',
        'Compiler tự thêm nhánh xử lý null khi biên dịch',
      ],
      answer: 1,
      explain: 'Record pattern chỉ khớp khi mọi component khớp pattern tương ứng; component null không khớp một record pattern nên cả nhánh lồng không khớp và execution đi tiếp các nhánh sau. Đây là hành vi đặc tả, nhưng là bẫy đọc code: cần nhánh dự phòng tường minh cho trường hợp component null thay vì dựa vào default mơ hồ.',
    },
    {
      q: 'Mở một non-sealed leaf trong sealed hierarchy như PartnerPayment đánh đổi điều gì?',
      options: [
        'Mất toàn bộ kiểm tra exhaustiveness cho mọi nhánh của hierarchy',
        'Mất exhaustiveness đúng tại nhánh mở: subclass mới của PartnerPayment rơi vào nhánh đó mà không làm code lỗi biên dịch, các nhánh đóng còn lại vẫn an toàn',
        'Không đánh đổi gì, compiler vẫn bắt được mọi subclass tương lai',
        'Record con buộc phải chuyển thành class thường nếu hierarchy có non-sealed',
      ],
      answer: 1,
      explain: 'Non-sealed mở đúng một cây con: mọi subclass tương lai của PartnerPayment đều được nhánh PartnerPayment xử lý mà compiler không biết và không bắt lỗi, đổi lại các nhánh record đóng như Card và Bank vẫn được exhaustiveness bảo vệ. Record là final nên một record không thể là non-sealed; nhánh mở buộc phải là class thường.',
    },
  ],
  related: ['core-008', 'modern-001'],
  tags: ['pattern matching', 'sealed', 'non-sealed', 'dominance', 'case null', 'record pattern', 'Java 21'],
},
{
  id: 'lesson-modern-025',
  track: 'modern',
  order: 25,
  title: 'Top-K theo nhóm bằng custom Collector: combiner phải cắt lại K, characteristics và vì sao heap giới hạn thắng sorted toàn cục',
  level: 'senior',
  minutes: 40,
  goals: [
    'Viết một custom Collector giữ đúng K phần tử tốt nhất cho mỗi nhóm bằng heap giới hạn, thay vì gom toàn bộ rồi sắp xếp',
    'Giải thích vì sao combiner của collector đó bắt buộc phải cắt lại về K, và lỗi gì xảy ra ở parallel stream nếu quên bước cắt này',
    'Nêu đúng ý nghĩa của IDENTITY_FINISH, UNORDERED và CONCURRENT đối với collector tự viết, và trường hợp nào khai báo sai sẽ làm hỏng kết quả',
    'Kết hợp partitioningBy, groupingBy và teeing trong cùng một báo cáo top-K: tách giao dịch đã chốt, đếm hai phía và tính tổng kèm danh sách top-K trên một lượt vào nhóm',
  ],
  body: `**Tóm tắt:** Bài toán "top 3 giao dịch lớn nhất của mỗi khách hàng" là nơi cách làm ngây thơ tốn kém nhất: gom toàn bộ giao dịch vào các danh sách theo nhóm rồi sắp xếp từng danh sách, tức là trả bộ nhớ tuyến tính theo tổng số giao dịch và thời gian tuyến tính nhân logarit theo cùng kích thước đó, chỉ để giữ lại 3 phần tử mỗi nhóm. Custom Collector giữ heap giới hạn K làm container: mỗi phần tử đi qua được xét một lần, heap luôn chỉ chứa tối đa K phần tử tốt nhất, nên bộ nhớ là K nhân số nhóm và thời gian là n nhân log K. Điểm chết của collector này nằm ở **combiner**: khi chạy song song mỗi luồng có một heap riêng, gộp hai heap mà không cắt lại về K thì kết quả cuối chứa bội số của K theo số heap tạm được gộp lại, sai kích thước mà không ngoại lệ nào báo. Bài này viết collector đó từng bước, rồi đặt nó xuống làm downstream của groupingBy, cạnh partitioningBy và teeing.

### Thuật ngữ, nói một lần cho rõ
- **Top-K:** K phần tử được xếp đầu theo một tiêu chí, ví dụ 3 giao dịch có số tiền lớn nhất. K là số nguyên nhỏ do người dùng chọn, thường từ 1 tới vài chục.
- **Heap tối thiểu (min-heap):** cấu trúc cây lưu trữ mà phần tử nhỏ nhất luôn nằm ở gốc và truy cập được ngay. Ở đây "nhỏ nhất" tính theo thứ tự ta quan tâm, tức phần tử **tệ nhất trong số những phần tử đang được giữ** nằm ở gốc để loại bỏ nhanh.
- **Container của Collector:** vật chứa trung gian tích luỹ dần trong lúc stream chạy, do supplier tạo ra, accumulator nhét phần tử vào, combiner gộp nhiều container, finisher biến thành kết quả cuối. Với collector top-K, container là một heap giới hạn K.
- **Characteristics:** tập cờ gợi ý cho stream tối ưu hoá, gồm IDENTITY_FINISH (finisher chính là bản thân container, không biến đổi gì), UNORDERED (thứ tự kết quả cuối không quan trọng) và CONCURRENT (accumulator được gọi đồng thời trên cùng một container từ nhiều luồng).
- **Vật chất hoá (materialize):** tạo ra danh sách chứa thật mọi phần tử, trái ngược với xử lý từng phần tử rồi bỏ qua. Gom bằng toList rồi sorted là vật chất hoá toàn bộ dữ liệu.

### Cách làm ngây thơ và vì sao nó thua
Viết thẳng bằng các collector có sẵn là:

~~~java
Map<String, List<Tx>> top3 = txs.stream().collect(Collectors.groupingBy(
    Tx::customer,
    Collectors.collectingAndThen(Collectors.toList(), list -> list.stream()
        .sorted(byAmountDesc)
        .limit(3)
        .toList())));
~~~

Đoạn này đúng kết quả nhưng sai chi phí theo ba lớp:

1. {{toList()}} vật chất hoá **toàn bộ** giao dịch vào các danh sách theo nhóm, dù cuối cùng mỗi nhóm chỉ giữ 3 phần tử. Với 2 triệu giao dịch, danh sách trung gian chứa 2 triệu tham chiếu.
2. {{sorted}} sắp xếp cả danh sách của nhóm: chi phí so sánh khoảng n nhân log n theo kích thước nhóm, trong khi ta chỉ cần 3 phần tử đầu.
3. Môn đệ tử của sai lầm này là {{limit}} đặt sau {{sorted}} vẫn không giúp gì, vì sorted là rào chắn một lượt phải nhận hết phần tử rồi mới đẩy phần tử đầu tiên xuống. Giới hạn 3 chỉ tiết kiệm ở bước sau, không tiết kiệm bước sắp xếp.

Phép tính so sánh minh hoạ bằng số học, không cần đo máy: một nhóm có 40 giao dịch trung bình (2 triệu giao dịch chia 50 nghìn khách hàng) thì sắp xếp tốn khoảng 40 nhân log2(40) tức khoảng 40 nhân 5,3 là hơn 200 phép so sánh, trong khi heap giới hạn 3 tốn khoảng 40 nhân log2(3) tức khoảng 40 nhân 1,6 là chừng 64 phép thao tác heap. Chênh lệch lớn hơn khi nhóm lớn: nhóm 10 nghìn giao dịch sắp xếp tốn khoảng 10 nghìn nhân 13,3, heap tốn 10 nghìn nhân 1,6. Đây là số học của thuật toán, kết luận phải đo lại bằng JMH trên dữ liệu thật như các bài trước đã nhấn mạnh, nhưng chiều hướng thì không cần đo cũng biết.

### Collector top-K từng bước
Thiết kế container là {{PriorityQueue}} được truyền comparator **ngược chiều** với thứ tự mong muốn, để gốc của heap là phần tử tệ nhất trong số đang giữ:

~~~java
// Comparator cmp mô tả thứ tự mong muốn: phần tử "đầu" theo cmp là tốt nhất.
// Heap dùng cmp.reversed() nên gốc heap là phần tử xấu nhất đang giữ.
static <T> Collector<T, ?, List<T>> topK(int k, Comparator<? super T> cmp) {
    if (k <= 0) throw new IllegalArgumentException("k phai duong");
    return Collector.of(
        () -> new PriorityQueue<>(cmp.reversed()),                 // supplier: heap rỗng
        (heap, t) -> {                                              // accumulator
            heap.offer(t);
            if (heap.size() > k) heap.poll();                       // loại phần tử tệ nhất ở gốc
        },
        (left, right) -> {                                          // combiner: gộp và CẮT LẠI VỀ k
            left.addAll(right);
            while (left.size() > k) left.poll();
            return left;
        },
        heap -> {                                                   // finisher: chép ra list đã sắp đúng thứ tự
            List<T> out = new ArrayList<>(heap);
            out.sort(cmp);
            return out;
        });
}
~~~

Đọc từng bộ phận:

- **Accumulator** nhét phần tử mới vào rồi nếu heap vượt quá k thì loại gốc, tức phần tử tệ nhất đang giữ. Invariant của heap sau mỗi lần nhét: chứa đúng các phần tử tốt nhất đã thấy cho tới lúc đó, tối đa k phần tử. Nhét một phần tử tốn log k, và phần lớn phần tử bị loại ngay sau khi nhét nếu không lọt vào top-k hiện tại.
- **Finisher** chép heap ra một danh sách mới rồi sắp xếp theo đúng thứ tự mong muốn, vì {{PriorityQueue}} không đảm bảo thứ tự lặp; lặp trực tiếp qua heap cho ra thứ tự không xác định theo tiêu chí ta cần. Lỗi kinh điển là trả {{new ArrayList<>(heap)}} mà không sort, kết quả chạy đúng trên dữ liệu nhỏ rồi sai thứ tự âm thầm.
- **Combiner** là điểm chết. Parallel stream chia dữ liệu cho nhiều luồng, mỗi luồng một heap riêng chứa tối đa k phần tử tốt nhất của phần việc của nó. Gộp hai heap bằng cộng dồn đơn thuần cho ra tới 2k phần tử, và với nhiều phần việc song song thì kết quả cuối có thể chứa bội số của k theo số heap tạm được gộp lại trước khi finisher chạy. Không ngoại lệ nào được ném, chỉ sai kích thước kết quả. Đó là lý do combiner ở trên phải cộng rồi cắt liên tục về k: sau cắt, heap chứa đúng k phần tử tốt nhất của hợp hai tập đã xét.

~~~flow
title: Top-K heap va combiner cat lai K
stream[Luong phan tu] -> acc[offer roi poll neu vuot K]
acc -> heapL[Heap luong A]
acc -> heapR[Heap luong B]
heapL -> comb[Gop hai heap]
heapR -> comb
comb -> trim[Cat lai ve dung K]
trim -> fin[Finisher sort ban chep]
~~~

### Characteristics: khai báo sai là tự phá kết quả
- **IDENTITY_FINISH:** chỉ khai báo khi finisher không làm gì ngoài trả container nguyên vẹn. Collector top-K ở trên finisher có sắp xếp và chép sang list, nên **không** được khai báo cờ này. Khai báo sai khiến stream bỏ qua finisher và trả thẳng heap — mà heap là {{PriorityQueue}} chứ không phải {{List}} — nên thường nổ {{ClassCastException}} ngay khi gán kết quả, chứ không chỉ sai thứ tự âm thầm.
- **CONCURRENT:** chỉ khai báo khi accumulator an toàn để nhiều luồng gọi đồng thời trên **cùng một** container. {{PriorityQueue}} không đồng bộ hoá các thao tác ghép, nên khai báo CONCURRENT ở đây là lỗi đua dữ liệu. Không khai báo mới đúng: stream chạy song song dùng container riêng cho từng luồng rồi gộp bằng combiner, đó là đường mặc định an toàn. Muốn CONCURRENT thật phải đổi container thành cấu trúc đồng bộ và chấp nhận chi phí tranh chấp.
- **UNORDERED:** tuyên bố thứ tự gặp gỡ của phần tử đầu vào không quan trọng, stream được tự do sắp xếp lại thứ tự xử lý để song song hoá rẻ hơn. Collector top-K tuyên bố được vì top-K theo tiêu chí tổng thể không phụ thuộc thứ tự gặp, nhưng thứ tự **tie-break** phải xác định trong comparator, xem mục dưới.

### Khi nào stream chậm hơn vòng for ở bài toán này
Top-K là trường hợp mà stream một lượt có lợi thế rõ, nhưng có ba vùng mà vòng for hoặc cách khác thắng:

1. **K bằng 1:** chỉ cần phần tử lớn nhất, dùng {{maxBy}} hoặc một biến giữ quán quân trong vòng for; heap giới hạn 1 vẫn là heap, còn thừa máy móc. Đây là trường hợp suy biến nên tối ưu riêng.
2. **K xấp xỉ kích thước nhóm:** khi k gần bằng số phần tử của nhóm, heap giới hạn không còn cắt được gì mà còn trả chi phí log k cho mỗi phần tử; sắp xếp toàn bộ một lần rồi lấy k phần tử đầu có thể tương đương hoặc thắng. Heap chỉ thắng khi k nhỏ hơn rất nhiều so với nhóm.
3. **Danh sách nhỏ và gọi lặp lại trong đường nóng:** chi phí dựng pipeline stream cố định mỗi lần gọi nhân với tần suất gọi áp đảo phép tính như mô hình chi phí ở các bài trước. Vòng for cộng thẳng vào mảng long hoặc heap khai báo tay trên mảng nguyên thuỷ không có chi phí dựng pipeline đó.

Chọn heap khi k nhỏ, nhóm lớn, và phép tính gọi một lần trên dữ liệu lớn đã nằm trong bộ nhớ. Chọn sắp xếp khi k lớn gần bằng nhóm. Chọn vòng for khi đường nóng gọi liên tục trên dữ liệu nhỏ.

### Tie-break: thứ tự hoà phải xác định, nhất là khi chạy song song
Hai giao dịch bằng tiền thì ai đứng trước trong top-K? Nếu comparator chỉ so tiền, parallel stream có thể cho thứ tự khác nhau giữa các lần chạy vì thứ tự gộp heap của combiner không xác định theo thứ tự gặp. Kết quả sai theo nghĩa nghiệp vụ nếu báo cáo in ra thứ tự khác nhau mỗi lần chạy. Cách chữa là đưa tie-break xác định vào comparator, ví dụ tiền giảm dần rồi mã giao dịch tăng dần. Khi đó top-K là một tập hợp được định nghĩa duy nhất, combiner gộp theo mọi thứ tự đều cho cùng kết quả cuối, và test song song có thể khẳng định chắc chắn thay vì so sánh lỏng.

### Đặt top-K vào báo cáo thật: partitioningBy, groupingBy và teeing chung một bài
Báo cáo thực tế thường cần nhiều thứ cùng lúc: chỉ tính top-K trên giao dịch **đã chốt sổ** (settled: đã đối soát xong, số tiền cuối cùng không còn thay đổi), đếm số giao dịch đã chốt và chưa chốt, và tổng tiền của nhóm đã chốt. Ba collector làm ba việc, phối hợp như sau:

~~~java
// partitioningBy tách settled, downstream đếm từng phía: cả hai key luôn có mặt
Map<Boolean, Long> counts = txs.stream().collect(Collectors.partitioningBy(
    Tx::settled, Collectors.counting()));

// Chỉ nhánh đã chốt mới đi groupingBy với downstream top-K
// (lấy danh sách thật từ partitioningBy(toList) rồi gom tiếp, như các bài trước)
Map<String, List<Tx>> topSettled = settledTxs.stream().collect(Collectors.groupingBy(
    Tx::customer,
    TopK.topK(2, byAmountDescThenIdAsc)));

// teeing trong downstream: đếm và cộng tiền trên cùng một phần tử của nhóm đã chốt
Map<String, Stats> stats = settledTxs.stream().collect(Collectors.groupingBy(
    Tx::customer,
    Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amount),
        (cnt, sum) -> new Stats(cnt, sum))));
~~~

Nhận xét chi phí: yêu cầu nghiệp vụ này vốn cần hai lượt vào dữ liệu đã chốt, một lượt cho top-K và một lượt cho đếm cộng. Muốn ép về một lượt thì dùng {{teeing}} bọc collector top-K và collector cộng tiền làm hai nhánh của teeing trong cùng một downstream, mỗi phần tử vào nhóm chỉ ghé classifier một lần rồi rẽ vào cả hai collector lá. Đánh đổi là mỗi phần tử trả chi phí heap, điểm đã phân tích ở trên; teeing không miễn phí, nó chỉ loại bỏ lượt duyệt thừa.

### Ví dụ đời thực: báo cáo top giao dịch của khách hàng VIP
Một hệ thống thẻ minh hoạ chạy báo cáo mỗi đêm: với khoảng 2 triệu giao dịch trong ngày và khoảng 50 nghìn khách hàng, báo cáo cần top 3 giao dịch lớn nhất của từng khách hàng trong số giao dịch đã chốt sổ, để đội chăm sóc gọi điện chủ động cho giao dịch bất thường. Bản đầu gom bằng toList rồi sorted và limit trong collectingAndThen: cả 2 triệu giao dịch được vật chất hoá vào heap của tiến trình báo cáo, thời gian chạy bị chi phối bởi sắp xếp từng nhóm và ép bộ nhớ (GC: thu gom rác, là tiến trình dọn các object không còn ai giữ) chạy liên tục. Bản sau dùng collector top-K ở trên với partitioningBy tách giao dịch đã chốt trước, bộ nhớ trung gian còn lại đúng 3 phần tử nhân 50 nghìn khách hàng cộng các heap tạm của luồng, và thời gian tỉ lệ với n nhân log 3 thay vì n nhân log kích thước nhóm. Một lỗi nữa lộ ra khi chuyển sang parallel để chạy nhanh hơn: bản đầu của collector tự viết quên cắt lại heap trong combiner, báo cáo cho ra có nhóm tới 9 giao dịch thay vì 3, đúng bội số của k vì mỗi heap tạm của một phần việc đều góp đủ k phần tử mà không bị cắt, và vì không ngoại lệ nào bị ném nên lỗi chỉ lộ khi đối soát số lượng dòng của báo cáo. Dữ liệu minh hoạ trong mục này là để diễn giải chi phí, con số đo thật phải lấy bằng JMH trên máy của team.

### Pitfall
- **Combiner không cắt lại về K:** kết quả parallel chứa bội số của K theo số heap tạm được gộp lại, sai âm thầm không ngoại lệ.
- **Khai báo IDENTITY_FINISH khi finisher có sắp xếp:** stream bỏ qua finisher và trả thẳng heap (thường nổ ClassCastException khi gán sang List, vì heap không phải List).
- **Trả danh sách chép từ heap mà không sort:** thứ tự lặp của PriorityQueue không phải thứ tự mong muốn.
- **Khai báo CONCURRENT với PriorityQueue thường:** accumulator bị gọi đồng thời trên cùng một heap không đồng bộ, hỏng dữ liệu âm thầm.
- **Comparator thiếu tie-break:** thứ tự top-K không xác định giữa các lần chạy parallel, báo cáo chập chờn khó đối soát.
- **sorted rồi limit tưởng là tối ưu:** limit nằm sau rào chắn sorted nên không tiết kiệm được gì ở bước sắp xếp.
- **Dùng heap khi K bằng 1 hoặc K gần kích thước nhóm:** thừa máy móc, maxBy hoặc sắp xếp toàn bộ thẳng thắng hơn.

> Senior tip: khi viết custom Collector, hãy viết test cho combiner trước cả test tuần tự: collector đúng ở chạy tuần tự mà sai combiner vẫn là collector sai, và chỉ parallel stream mới lộ ra. Một test gọi parallelStream với dữ liệu đủ lớn để chia nhiều phần và khẳng định kích thước kết quả đúng bằng K sẽ bắt được lỗi combiner trong lần chạy đầu tiên.

### Liên hệ phỏng vấn
Interviewer hay hỏi: top-K mỗi nhóm làm bằng groupingBy thông thường tốn bộ nhớ ở đâu; custom Collector gồm bốn hàm nào và container là gì trong bài này; vì sao combiner phải cắt lại về K và hậu quả khi quên; IDENTITY_FINISH và CONCURRENT khai báo sai thì hỏng ra sao; heap giới hạn thắng sorted toàn cục ở hằng số nào và thua ở vùng nào; tie-break đóng vai trò gì khi chạy song song; partitioningBy và teeing phối hợp với downstream top-K ra sao trong một báo cáo thật. Bài tập 1 viết collector top-K với combiner cắt lại K và test parallel xác định; bài tập 2 đặt nó làm downstream trong báo cáo chỉ tính giao dịch đã chốt, kèm partitioningBy để đếm hai phía.`,
  exercises: [
    {
      title: 'Custom Collector top-K: heap giới hạn K, combiner cắt lại K, finisher sắp xếp bản chép',
      prompt: 'Viết {{TopK.topK}} nhận số nguyên k và một Comparator, trả về một Collector giữ đúng k phần tử tốt nhất theo Comparator đó (phần tử đứng đầu theo Comparator là tốt nhất, ví dụ Comparator sắp tiền giảm dần rồi mã giao dịch tăng dần). Yêu cầu:\n- {{k}} không dương thì ném IllegalArgumentException ngay khi tạo collector.\n- Container là {{PriorityQueue}} với comparator ngược chiều của Comparator truyền vào (gốc heap là phần tử tệ nhất đang giữ). Accumulator: offer phần tử, nếu heap vượt quá k thì poll loại gốc.\n- Combiner: cộng dồn heap phải vào heap trái rồi **cắt liên tục về đúng k** bằng vòng lặp poll, không được trả về heap chưa cắt.\n- Finisher: chép heap ra danh sách mới và sắp xếp theo Comparator, không trả thẳng heap và không drain heap gốc vì combiner có thể tái dùng container.\n- Không khai báo IDENTITY_FINISH (finisher có biến đổi) và không khai báo CONCURRENT (PriorityQueue không an toàn khi gọi đồng thời trên cùng container).\n- Stream rỗng cho danh sách rỗng; k lớn hơn số phần tử thì trả mọi phần tử đã sắp theo Comparator.\nDùng Collector.of bốn tham số supplier, accumulator, combiner, finisher.',
      starter: `record Tx(String customer, long id, long amountCents) {}

class TopK {
    static <T> java.util.stream.Collector<T, ?, java.util.List<T>> topK(int k, java.util.Comparator<? super T> cmp) {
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
    static final Comparator<Tx> BY_AMOUNT_DESC_ID_ASC =
        Comparator.comparingLong(Tx::amountCents).reversed().thenComparingLong(Tx::id);
    public static void main(String[] args) {
        check("k khong duong nem IllegalArgumentException", () -> {
            try { TopK.topK(0, BY_AMOUNT_DESC_ID_ASC); throw new AssertionError("mong doi IAE"); }
            catch (IllegalArgumentException expected) { }
        });
        check("stream rong cho danh sach rong", () -> {
            eq(List.of(), List.<Tx>of().stream().collect(TopK.topK(3, BY_AMOUNT_DESC_ID_ASC)));
        });
        check("top 3 dung thu tu va tie-break theo id tang dan", () -> {
            List<Tx> txs = List.of(
                new Tx("A", 5, 100), new Tx("A", 2, 300), new Tx("A", 9, 300),
                new Tx("A", 1, 50), new Tx("A", 7, 200));
            eq(List.of(new Tx("A", 2, 300), new Tx("A", 9, 300), new Tx("A", 7, 200)),
               txs.stream().collect(TopK.topK(3, BY_AMOUNT_DESC_ID_ASC)));
        });
        check("k lon hon so phan tu tra het da sap", () -> {
            List<Tx> txs = List.of(new Tx("A", 3, 10), new Tx("A", 1, 30));
            eq(List.of(new Tx("A", 1, 30), new Tx("A", 3, 10)),
               txs.stream().collect(TopK.topK(5, BY_AMOUNT_DESC_ID_ASC)));
        });
        check("parallel van dung K va dung thu tu (combiner phai cat lai)", () -> {
            List<Tx> txs = new ArrayList<>();
            for (long i = 1; i <= 2000; i++) txs.add(new Tx("A", i, i));
            List<Tx> top = txs.parallelStream().collect(TopK.topK(3, BY_AMOUNT_DESC_ID_ASC));
            eq(3, top.size());
            eq(List.of(new Tx("A", 2000, 2000), new Tx("A", 1999, 1999), new Tx("A", 1998, 1998)), top);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Tx(String customer, long id, long amountCents) {}

class TopK {
    static <T> java.util.stream.Collector<T, ?, java.util.List<T>> topK(int k, java.util.Comparator<? super T> cmp) {
        if (k <= 0) throw new IllegalArgumentException("k phai duong: " + k);
        return java.util.stream.Collector.of(
            () -> new java.util.PriorityQueue<T>(cmp.reversed()),
            (heap, t) -> {
                heap.offer(t);
                if (heap.size() > k) heap.poll();        // loại phần tử tệ nhất ở gốc heap
            },
            (left, right) -> {
                left.addAll(right);
                while (left.size() > k) left.poll();     // cắt lại về đúng k: điểm chết của parallel
                return left;
            },
            heap -> {
                java.util.List<T> out = new java.util.ArrayList<>(heap);
                out.sort(cmp);                            // chép ra rồi sắp, không drain heap gốc
                return out;
            });
    }
}`,
      hints: [
        'Heap dùng cmp.reversed() để gốc heap là phần tử tệ nhất trong số đang giữ; poll() luôn loại đúng phần tử đó.',
        'Combiner phải addAll rồi vòng lặp while size lớn hơn k thì poll, giống hệt accumulator nhưng áp trên hợp của hai heap.',
        'Finisher chép sang ArrayList mới rồi sort(cmp) vì thứ tự lặp của PriorityQueue không phải thứ tự mong muốn.',
      ],
      explain: 'Ba điểm quyết định kết quả: accumulator giữ invariant heap chứa tối đa k phần tử tốt nhất đã thấy; combiner cắt hợp hai heap về đúng k nên parallel stream không phình kết quả theo số luồng; finisher đổ heap ra danh sách mới và sắp xếp theo cmp vì PriorityQueue lặp không theo thứ tự. Test parallel với 2000 phần tử và khẳng định kích thước đúng bằng 3 là chốt bắt lỗi combiner quên cắt, lỗi mà chạy tuần tự không bao giờ lộ.\n\nLỗi hay gặp: khai báo IDENTITY_FINISH khiến stream bỏ qua finisher sắp xếp; quên sort bản chép ở finisher nên thứ tự ra sai trên dữ liệu đủ lớn; và drain heap ngay trong finisher bằng poll liên tục lên container gốc, phá invariant nếu container bị tái dùng.',
    },
    {
      title: 'Báo cáo top giao dịch đã chốt: partitioningBy đếm hai phía, groupingBy với downstream top-K',
      prompt: 'Cho {{record Tx(String customer, long id, long amountCents, boolean settled)}} và collector {{TopK.topK}} đã viết ở bài trước (được cung cấp sẵn trong starter, không phải viết lại). Viết {{TopReport.report(List<Tx> txs)}} trả về {{record Report(Map<Boolean, Long> counts, Map<String, List<Tx>> top2Settled)}}:\n- {{counts}}: dùng {{partitioningBy}} theo cờ settled với downstream counting, nên cả hai key true và false luôn có mặt; danh sách rỗng cho counts bằng 0 và 0.\n- {{top2Settled}}: chỉ xét giao dịch đã chốt (settled là true), gom theo customer bằng {{groupingBy}} với downstream {{TopK.topK(2, cmp)}} trong đó cmp sắp tiền giảm dần rồi mã giao dịch tăng dần làm tie-break. Khách hàng không có giao dịch đã chốt nào thì không xuất hiện trong map.\n- Giả sử customer không bao giờ null.',
      starter: `record Tx(String customer, long id, long amountCents, boolean settled) {}
record Report(Map<Boolean, Long> counts, Map<String, List<Tx>> top2Settled) {}

class TopK {
    static <T> java.util.stream.Collector<T, ?, java.util.List<T>> topK(int k, java.util.Comparator<? super T> cmp) {
        if (k <= 0) throw new IllegalArgumentException("k phai duong: " + k);
        return java.util.stream.Collector.of(
            () -> new java.util.PriorityQueue<T>(cmp.reversed()),
            (heap, t) -> {
                heap.offer(t);
                if (heap.size() > k) heap.poll();
            },
            (left, right) -> {
                left.addAll(right);
                while (left.size() > k) left.poll();
                return left;
            },
            heap -> {
                java.util.List<T> out = new java.util.ArrayList<>(heap);
                out.sort(cmp);
                return out;
            });
    }
}

class TopReport {
    static Report report(List<Tx> txs) {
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
        check("dem hai phia va chi lay giao dich da chot vao top", () -> {
            List<Tx> txs = List.of(
                new Tx("A", 1, 100, true), new Tx("A", 2, 900, false),
                new Tx("A", 3, 500, true), new Tx("A", 4, 300, true),
                new Tx("B", 5, 700, false));
            Report r = TopReport.report(txs);
            eq(Map.of(true, 3L, false, 2L), r.counts());
            eq(List.of(new Tx("A", 3, 500, true), new Tx("A", 4, 300, true)), r.top2Settled().get("A"));
            eq(1, r.top2Settled().size());
        });
        check("tie-break theo id khi bang tien", () -> {
            List<Tx> txs = List.of(
                new Tx("A", 9, 500, true), new Tx("A", 2, 500, true), new Tx("A", 5, 500, true));
            Report r = TopReport.report(txs);
            eq(List.of(new Tx("A", 2, 500, true), new Tx("A", 5, 500, true)), r.top2Settled().get("A"));
        });
        check("danh sach rong: counts du hai key bang 0, top rong", () -> {
            Report r = TopReport.report(List.of());
            eq(Map.of(true, 0L, false, 0L), r.counts());
            eq(true, r.top2Settled().isEmpty());
        });
        check("khong co giao dich nao da chot", () -> {
            Report r = TopReport.report(List.of(new Tx("A", 1, 10, false)));
            eq(Map.of(true, 0L, false, 1L), r.counts());
            eq(true, r.top2Settled().isEmpty());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Tx(String customer, long id, long amountCents, boolean settled) {}
record Report(Map<Boolean, Long> counts, Map<String, List<Tx>> top2Settled) {}

class TopK {
    static <T> java.util.stream.Collector<T, ?, java.util.List<T>> topK(int k, java.util.Comparator<? super T> cmp) {
        if (k <= 0) throw new IllegalArgumentException("k phai duong: " + k);
        return java.util.stream.Collector.of(
            () -> new java.util.PriorityQueue<T>(cmp.reversed()),
            (heap, t) -> {
                heap.offer(t);
                if (heap.size() > k) heap.poll();
            },
            (left, right) -> {
                left.addAll(right);
                while (left.size() > k) left.poll();
                return left;
            },
            heap -> {
                java.util.List<T> out = new java.util.ArrayList<>(heap);
                out.sort(cmp);
                return out;
            });
    }
}

class TopReport {
    static Report report(List<Tx> txs) {
        // partitioningBy: cả hai key luôn có mặt, downstream counting đếm từng phía
        Map<Boolean, Long> counts = txs.stream().collect(Collectors.partitioningBy(
            Tx::settled, Collectors.counting()));
        // comparator: tiền giảm dần, tie-break mã giao dịch tăng dần cho kết quả xác định
        Comparator<Tx> cmp = Comparator.comparingLong(Tx::amountCents).reversed()
            .thenComparingLong(Tx::id);
        // chỉ giao dịch đã chốt mới vào top-K theo khách hàng
        Map<String, List<Tx>> top2 = txs.stream()
            .filter(Tx::settled)
            .collect(Collectors.groupingBy(Tx::customer, TopK.topK(2, cmp)));
        return new Report(counts, top2);
    }
}`,
      hints: [
        'Counts dùng partitioningBy(Tx::settled, Collectors.counting()) một lượt trên toàn bộ danh sách; kết quả luôn đủ hai key true và false.',
        'Top-K chỉ chạy trên nhánh đã chốt: filter(Tx::settled) trước groupingBy, downstream là TopK.topK(2, cmp) đã được cung cấp sẵn.',
        'Comparator tiền giảm dần rồi id tăng dần: Comparator.comparingLong(Tx::amountCents).reversed().thenComparingLong(Tx::id).',
      ],
      explain: 'Ba collector phối hợp đúng nhiệm vụ của từng cái: partitioningBy đếm cả hai phía trong một lượt với bảo đảm đủ hai key ngay cả khi một phía rỗng; groupingBy gom theo khách hàng; downstream topK giữ heap tối đa 2 phần tử cho mỗi khách hàng thay vì vật chất hoá toàn bộ giao dịch đã chốt rồi sắp xếp. Lọc settled bằng filter trước groupingBy là đủ ở đây vì chỉ nhánh đã chốt mới cần top-K; nếu sau này cần cả danh sách chưa chốt thì đổi sang partitioningBy với downstream toList như các bài trước và chấp nhận chi phí vật chất hoá.\n\nLỗi hay gặp: quên filter settled làm giao dịch chưa chốt lọt vào top và sai nghiệp vụ lặng lẽ; thiếu tie-break trong comparator làm thứ tự không xác định; và tự viết lại topK trong bài này thay vì dùng collector đã cho, dễ mang lỗi combiner sang.',
    },
  ],
  check: [
    {
      q: 'Vì sao combiner của collector top-K bắt buộc phải cắt lại về đúng K sau khi gộp hai heap?',
      options: [
        'Để tiết kiệm bộ nhớ phụ, không liên quan đến kết quả',
        'Vì parallel stream dùng một container riêng cho mỗi phần việc; gộp mà không cắt thì kết quả chứa bội số của K theo số heap tạm, sai kích thước âm thầm',
        'Vì PriorityQueue tự ném ngoại lệ khi vượt quá K',
        'Để finisher khỏi phải sắp xếp lại',
      ],
      answer: 1,
      explain: 'Mỗi luồng tích luỹ một heap riêng tối đa K phần tử tốt nhất của phần việc của nó. Combiner cộng dồn các heap mà không cắt sẽ cho bội số của K theo số heap tạm của các phần việc, và không ngoại lệ nào được ném nên lỗi chỉ lộ khi kiểm tra kích thước kết quả. Cắt liên tục về K sau khi gộp giữ invariant heap chứa đúng K phần tử tốt nhất của hợp tập đã xét.',
    },
    {
      q: 'Collector top-K có finisher chép heap ra danh sách mới rồi sắp xếp. Khai báo IDENTITY_FINISH cho nó thì điều gì xảy ra?',
      options: [
        'Không sao, stream vẫn gọi finisher như thường',
        'Stream bỏ qua finisher và trả thẳng heap, nổ ClassCastException khi gán kết quả vì heap không phải List',
        'Compiler báo lỗi vì IDENTITY_FINISH chỉ dùng cho toList',
        'Finisher được gọi hai lần để chắc chắn',
      ],
      answer: 1,
      explain: 'IDENTITY_FINISH là lời hứa với stream rằng finisher không biến đổi container, đổi lại stream được bỏ qua bước finisher và dùng container trực tiếp làm kết quả. Khai báo sai cho collector có finisher sắp xếp khiến stream trả thẳng container — ở đây là PriorityQueue chứ không phải List — nên thường nổ ClassCastException ngay khi gán kết quả, thay vì chỉ sai thứ tự âm thầm.',
    },
    {
      q: 'Trường hợp nào sắp xếp toàn bộ danh sách của nhóm thắng heap giới hạn K?',
      options: [
        'Khi K bằng 3 và nhóm có hàng triệu phần tử',
        'Khi K xấp xỉ kích thước nhóm, heap không còn cắt được gì mà còn trả chi phí log K cho mỗi phần tử',
        'Khi dữ liệu nằm trong RAM',
        'Khi chạy song song trên nhiều luồng',
      ],
      answer: 1,
      explain: 'Heap giới hạn chỉ thắng khi K nhỏ hơn rất nhiều so với kích thước nhóm, vì nó thay chi phí n nhân log n của sắp xếp bằng n nhân log K. Khi K tiến gần kích thước nhóm thì lợi thế biến mất và đôi khi sắp xếp thẳng một lần rẻ hơn. Trường hợp suy biến K bằng 1 cũng nên dùng maxBy thay vì heap.',
    },
    {
      q: 'Collectors.partitioningBy(pred, Collectors.counting()) trên danh sách không có phần tử nào đúng pred cho kết quả gì?',
      options: [
        'Map chỉ có key false, key true vắng mặt',
        'Ném NoSuchElementException khi lấy key true',
        'Map đủ cả hai key, key true bằng 0',
        'Trả về null cho toàn bộ map',
      ],
      answer: 2,
      explain: 'partitioningBy luôn trả đủ hai key true và false, khác groupingBy vốn chỉ tạo key cho nhóm có phần tử thật. Nhờ vậy downstream đếm cho kết quả 0 ở phía rỗng và code phía sau không cần getOrDefault hay kiểm tra null.',
    },
  ],
  related: ['modern-001', 'modern-011'],
  tags: ['Stream', 'custom Collector', 'top-K', 'PriorityQueue', 'combiner', 'groupingBy', 'partitioningBy', 'teeing'],
},
{
  id: 'lesson-modern-026',
  track: 'modern',
  order: 26,
  title: 'Kết quả nghiệp vụ bằng sealed interface và record + pattern matching (Java 21): đơn vay thay cho ném exception',
  level: 'senior',
  minutes: 40,
  goals: [
    'Mô hình kết quả nghiệp vụ (duyệt, từ chối, chờ duyệt, điều chỉnh) bằng sealed interface và record thay vì ném exception',
    'Viết switch pattern matching (Java 21) destructure mỗi biến thể và xử lý khác nhau, compiler kiểm tra exhaustive',
    'Dùng guard when cho quy tắc thêm (số tiền lớn cần duyệt quản lý) và xử lý case null',
    'Nhận biết khi nào sealed phù hợp (tập loại đóng) và khi nào tránh (cần mở rộng bởi plugin)'
  ],
  body: `**Tóm tắt:** Khi xử lý đơn vay, kết quả chỉ có một trong một số dạng xác định: được duyệt (có hạn mức, lãi suất, thời gian), bị từ chối (có lý do), đang chờ duyệt (thiếu hồ sơ), hoặc đề xuất điều chỉnh (gợi hạn mức/lãi khác). Đây là "một trong vài dạng, mỗi dạng mang dữ liệu khác nhau" — mô hình bằng sealed interface + record + pattern matching switch (Java 21) thay cho chuỗi if-else hay ném exception. Compiler kiểm tra exhaustive: thêm biến thể mới mà quên xử lý ở switch là lỗi biên dịch, không rơi vào bug runtime. Bài này viết mô hình đơn vay từng bước, rồi xử lý từng biến thể để xác định hành động kế tiếp (gửi hợp đồng, gửi email từ chối, yêu cầu bổ sung hồ sơ, trình bày đề xuất điều chỉnh).

### Vì sao kết quả nghiệp vụ không nên là exception
Exception dùng cho trường hợp bất ngờ, ngoài dự kiến (mất kết nối DB, file không tìm thấy, lỗi lập trình). Kết quả của một quy trình nghiệp vụ — được duyệt hay bị từ chối đơn — là kết quả dự kiến, có thể xảy ra thường xuyên. Ném exception cho "từ chối đơn" thì:
- bắt exception phải lăn qua nhiều tầng, chậm và khó theo dõi;
- người gọi dễ quên catch, khiến request crash;
- tách rời logic nghiệp vụ và xử lý lỗi, mã khó đọc.

Với sealed interface, hàm xử lý đơn trả về {{LoanDecision}} (một kiểu đóng), người gọi bắt buộc xử lý mọi biến thể nếu dùng switch exhaustive, hoặc dùng if-else. Không có exception ẩn, không có crash ngầm.

### Mô hình bằng sealed interface và record
Khai báo hiérarchie đóng:

~~~java
sealed interface LoanDecision permits Approved, Rejected, UnderReview, CounterOffer {}

record Approved(long amountCents, double annualRatePercent, int termMonths) implements LoanDecision {}

record Rejected(List<String> reasons) implements LoanDecision {}

record UnderReview(String missingDocument) implements LoanDecision {}

record CounterOffer(long offeredAmountCents, double offeredRatePercent) implements LoanDecision {}
~~~

- {{sealed interface ... permits ...}}: chỉ các loại liệt kê được phép implements. Compiler biết danh sách đóng.
- Mỗi biến thể là {{record}} bất biến, tự sinh equals/hashCode/toString, mang dữ liệu khác nhau: Approved có hạn mức/lãi/thời gian, Rejected có danh sách lý do, UnderReview có thiếu hồ sơ gì, CounterOffer có hạn mức/lãi đề xuất.
- Record là {{final}} mặc định, thỏa mãn quy tắc subtype của sealed phải là final/sealed/non-sealed.

### Switch pattern matching xử lý từng biến thể
Java 21 cho phép switch destructure record và kiểm tra exhaustive:

~~~java
String nextAction(LoanDecision d) {
    return switch (d) {
        case Approved a when a.amountCents() >= 1_000_000_000 ->
            "CẦN DUYỆT QUẢN LÝ: số tiền " + a.amountCents();
        case Approved a ->
            "GỬI HỢP ĐỒNG: số tiền " + a.amountCents() + ", lãi " + a.annualRatePercent() + "%, thời gian " + a.termMonths() + " tháng";
        case Rejected r ->
            "GỬI EMAIL TỪ CHOÍ: lý do " + String.join(", ", r.reasons());
        case UnderReview u ->
            "YÊU CẦU BỔ SUNG: " + u.missingDocument();
        case CounterOffer c ->
            "TRÌNH BẢY ĐỀ XUẤT: số tiền " + c.offeredAmountCents() + ", lãi " + c.offeredRatePercent() + "%";
    };
}
~~~

- {{case Approved a}} vừa kiểm tra kiểu vừa destructure field, không cần cast.
- Guard {{a.amountCents() >= 1_000_000_000}} (một tỷ đồng) thêm điều kiện: số lớn cần duyệt quản lý. Nếu guard sai, Java xét nhánh {{Approved}} chung phía sau.
- Vì {{LoanDecision}} sealed và các nhánh phủ hết 4 biến thể, không cần {{default}}. Thêm biến thể mới vào {{permits}} thì mọi switch thiếu case lỗi biên dịch — compiler dẫn đường sửa.

### Guard when và case null
Guard {{when}} gắn điều kiện boolean vào case, chỉ match khi đúng. Ví dụ tách nhỏ hơn:

~~~java
String nextAction(LoanDecision d) {
    return switch (d) {
        case Approved a when a.amountCents() >= 1_000_000_000 -> "CẦN DUYỆT QUẢN LÝ";
        case Approved a -> "GỬI HỢP ĐỒNG THƯỜNG";
        case Rejected r -> "TỪ CHOÍ: " + String.join(", ", r.reasons());
        case UnderReview u -> "CHỜ DUYỆT: THIẾU " + u.missingDocument();
        case CounterOffer c -> "ĐỀ XUẤT: " + c.offeredAmountCents();
    };
}
~~~

- Thứ tự case quan trọng: case có guard (số lớn) phải ở trước case {{Approved}} chung, nếu không nhánh sau bị dominated (lỗi biên dịch).
- Nếu input có thể null, thêm {{case null -> "KHÔNG XÁC ĐỊNH"}} (Java 21) hoặc kiểm tra trước. Selector null không match case kiểu nào, ném {{NullPointerException}} nếu không có nhánh null.

### Exhaustiveness: compiler là lưới an toàn
Khi team thêm biến thể {{ManualReview}} vào {{permits}}, mọi switch thiếu case {{ManualReview}} lỗi build ngay. Không giống if-else có nhánh {{else}} chung nuốt im lặng — đó là cách lỗi lẹn vào production. Đây là lợi ích lớn nhất của sealed so với enum (không gắn dữ liệu linh hoạt) và Visitor pattern (nhiều boilerplate).

### Khi nào DÙNG và KHÔNG dùng sealed
- Dùng: tập biến thể cố định, do team kiểm soát (trạng thái đơn, kết quả xử lý, sự kiện domain), nhiều tầng cần xử lý khác nhau.
- Không dùng: tập loại mở, plugin/bên thứ ba có thể thêm kiểu mới (sealed sẽ chặn mở rộng); cần thêm biến thể liên tục mà không muốn sửa switch.

### Ví dụ đời thực: duyệt đơn vay tại chi nhánh ngân hàng
Một chi nhánh công nhận khoảng 3.000 đơn vay/tháng. Cũ: service dùng chuỗi {{if (d instanceof Approved)}} ... {{else}} rải rác ở 4 module (tính phí, hiển thị, hoàn tiền, báo cáo). Thêm biến thể {{RequiresGuarantor}} (cần người bảo thệ) vào module tính phí nhưng quên cập nhật module hoàn tiền → 1.200 đơn bị gán nhánh else, hoàn tiền sai, đối soát lệch 200 triệu đồng trong 2 tuần. Sau refactor sang sealed + switch exhaustive: thêm {{RequiresGuarantor}} vào {{permits}}, 4 module đồng loạt lỗi build, dev phải bổ sung case. Sau khi deploy, số đơn xử lý sai nhánh giảm về 0, thời gian thêm biến thể mới từ nửa ngày dò tay xuống 20 phút theo gợi ý compiler.

### Pitfall
- Đặt {{default}} trên switch của sealed type kín: tắt kiểm tra exhaustive, biến thể mới lọt vào default im lặng.
- Thứ tự case: pattern tổng quát đứng trước pattern cụ thể sẽ bị dominated (lỗi biên dịch).
- Quên {{case null}}: input null ném {{NullPointerException}} nếu selector có thể null.
- Sealed chỉ có giá trị khi mọi module biên dịch lại cùng nhau; ở ranh giới API/service khác vẫn cần xử lý giá trị lạ runtime.

### Liên hệ phỏng vấn
Interviewer hay hỏi: sealed interface là gì và permits làm gì; record và sealed khác nhau thế nào; switch pattern matching destructure ra sao; exhaustiveness đảm bảo gì và khi thêm biến thể mới thì sao; guard when dùng cho mục đích gì; case null xử lý thế nào; tại sao không đặt default trên sealed kín; khi nào dùng sealed và khi nào tránh; so sánh với enum, Visitor pattern, if-else. Bài tập 1 viết processor xử lý từng biến thể đơn vay (có guard số lớn và case null); bài tập 2 phân loại và tổng hợp danh sách đơn vay theo biến thể.`,
  exercises: [
    {
      title: 'Xử lý từng biến thể kết quả đơn vay (guard số lớn và case null)',
      prompt: 'Cho các record và sealed interface LoanDecision đã khai báo sẵn trong starter (Approved, Rejected, UnderReview, CounterOffer). Viết static String nextAction(LoanDecision d) trả về hành động kế tiếp:\n- Approved và amountCents >= 1_000_000_000: "CẦN DUYỆT QUẢN LÝ: số tiền " + amountCents.\n- Approved khác: "GỬI HỢP ĐỒNG: số tiền " + amountCents + ", lãi " + annualRatePercent + "%, thời gian " + termMonths + " tháng".\n- Rejected: "GỬI EMAIL TỪ CHOÍ: lý do " + String.join(", ", reasons).\n- UnderReview: "YÊU CẦU BỔ SUNG: " + missingDocument.\n- CounterOffer: "TRÌNH BẢY ĐỀ XUẤT: số tiền " + offeredAmountCents + ", lãi " + offeredRatePercent + "%".\n- null: ném NullPointerException.\nDùng switch pattern matching hoặc instanceof pattern matching (Java 17), xử lý đầy đủ 4 biến thể và null. Không dùng default nuốt case trên sealed kín.',
      starter: `import java.util.List;

sealed interface LoanDecision permits Approved, Rejected, UnderReview, CounterOffer {}

record Approved(long amountCents, double annualRatePercent, int termMonths) implements LoanDecision {}

record Rejected(List<String> reasons) implements LoanDecision {}

record UnderReview(String missingDocument) implements LoanDecision {}

record CounterOffer(long offeredAmountCents, double offeredRatePercent) implements LoanDecision {}

class LoanProcessor {
    static String nextAction(LoanDecision d) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("approved du 1 ty can duyet quan ly", () -> {
            eq("CẦN DUYỆT QUẢN LÝ: số tiền 1000000000",
                LoanProcessor.nextAction(new Approved(1_000_000_000, 8.5, 24)));
        });
        check("approved duoi 1 ty gui hop dong", () -> {
            eq("GỬI HỢP ĐỒNG: số tiền 500000000, lãi 7.0%, thời gian 12 tháng",
                LoanProcessor.nextAction(new Approved(500_000_000, 7.0, 12)));
        });
        check("rejected gui email ly do", () -> {
            eq("GỬI EMAIL TỪ CHOÍ: lý do Thu nhập không đủ, Lịch sử xấu",
                LoanProcessor.nextAction(new Rejected(java.util.List.of("Thu nhập không đủ", "Lịch sử xấu"))));
        });
        check("under review yeu cau bo sung", () -> {
            eq("YÊU CẦU BỔ SUNG: CMND",
                LoanProcessor.nextAction(new UnderReview("CMND")));
        });
        check("counter offer trinh bay de xuat", () -> {
            eq("TRÌNH BẢY ĐỀ XUẤT: số tiền 400000000, lãi 6.5%",
                LoanProcessor.nextAction(new CounterOffer(400_000_000, 6.5)));
        });
        check("null nem NullPointerException", () -> {
            try { LoanProcessor.nextAction(null); throw new AssertionError("mong doi NPE"); }
            catch (NullPointerException expected) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.List;

sealed interface LoanDecision permits Approved, Rejected, UnderReview, CounterOffer {}

record Approved(long amountCents, double annualRatePercent, int termMonths) implements LoanDecision {}

record Rejected(List<String> reasons) implements LoanDecision {}

record UnderReview(String missingDocument) implements LoanDecision {}

record CounterOffer(long offeredAmountCents, double offeredRatePercent) implements LoanDecision {}

class LoanProcessor {
    static String nextAction(LoanDecision d) {
        if (d == null) throw new NullPointerException("LoanDecision không được null");
        if (d instanceof Approved a && a.amountCents() >= 1_000_000_000) {
            return "CẦN DUYỆT QUẢN LÝ: số tiền " + a.amountCents();
        }
        if (d instanceof Approved a) {
            return "GỬI HỢP ĐỒNG: số tiền " + a.amountCents() + ", lãi " + a.annualRatePercent() + "%, thời gian " + a.termMonths() + " tháng";
        }
        if (d instanceof Rejected r) {
            return "GỬI EMAIL TỪ CHOÍ: lý do " + String.join(", ", r.reasons());
        }
        if (d instanceof UnderReview u) {
            return "YÊU CẦU BỔ SUNG: " + u.missingDocument();
        }
        if (d instanceof CounterOffer c) {
            return "TRÌNH BẢY ĐỀ XUẤT: số tiền " + c.offeredAmountCents() + ", lãi " + c.offeredRatePercent() + "%";
        }
        throw new AssertionError("Loại không được phép: " + d.getClass());
    }
}`,
      hints: [
        'Dùng instanceof pattern matching để vừa kiểm tra kiểu vừa destructure field; record là final nên thỏa mãn sealed.',
        'Nhánh Approved có guard (số lớn) phải đặt trước nhánh Approved chung, nếu không bị dominated (lỗi biên dịch).',
        'Kiểm tra d == null đầu tiên và ném NullPointerException vì selector null không match case kiểu nào.',
      ],
      explain: 'Instanceof pattern matching (Java 16, cho phép với --release 17) destructure mỗi biến thể mà không cần cast; guard when tách nhánh số lớn cần duyệt quản lý; thứ tự case cụ thể trước chung tránh dominated; case null được kiểm tra thủ công vì Java 21 switch selector null ném NullPointerException nếu không có nhánh null. Thân đề này dạy switch pattern matching Java 21 trong phần lý thuyết, còn bài tập viết bằng instanceof để biên dịch được trên JDK 17.',
    },
    {
      title: 'Phân loại và tổng hợp danh sách đơn vay theo biến thể',
      prompt: 'Viết static LoanSummary classify(List<LoanDecision> decisions) trả về record LoanSummary(long approvedCount, long rejectedCount, long underReviewCount, long counterOfferCount, long approvedTotalCents):\n- Đếm số lượng mỗi biến thể.\n- approvedTotalCents là tổng amountCents của mọi Approved.\n- Danh sách rỗng trả tất cả 0.\n- Null trong danh sách bỏ qua (không ném).\nDùng instanceof pattern matching, Java 17.',
      starter: `import java.util.List;

sealed interface LoanDecision permits Approved, Rejected, UnderReview, CounterOffer {}

record Approved(long amountCents, double annualRatePercent, int termMonths) implements LoanDecision {}

record Rejected(List<String> reasons) implements LoanDecision {}

record UnderReview(String missingDocument) implements LoanDecision {}

record CounterOffer(long offeredAmountCents, double offeredRatePercent) implements LoanDecision {}

record LoanSummary(long approvedCount, long rejectedCount, long underReviewCount, long counterOfferCount, long approvedTotalCents) {}

class LoanClassifier {
    static LoanSummary classify(List<LoanDecision> decisions) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("danh sach rong tat ca 0", () -> {
            eq(new LoanSummary(0, 0, 0, 0, 0), LoanClassifier.classify(java.util.List.of()));
        });
        check("dem dung so luong va tong approved", () -> {
            java.util.List<LoanDecision> ds = java.util.List.of(
                new Approved(100, 8.0, 12), new Approved(200, 7.0, 24),
                new Rejected(java.util.List.of("a")), new UnderReview("CMND"),
                new CounterOffer(300, 6.5));
            LoanSummary s = LoanClassifier.classify(ds);
            eq(2L, s.approvedCount());
            eq(1L, s.rejectedCount());
            eq(1L, s.underReviewCount());
            eq(1L, s.counterOfferCount());
            eq(300L, s.approvedTotalCents());
        });
        check("null trong danh sach bo qua", () -> {
            java.util.List<LoanDecision> ds = new java.util.ArrayList<>();
            ds.add(new Approved(100, 8.0, 12));
            ds.add(null);
            ds.add(new Rejected(java.util.List.of("a")));
            LoanSummary s = LoanClassifier.classify(ds);
            eq(1L, s.approvedCount());
            eq(1L, s.rejectedCount());
            eq(0L, s.underReviewCount());
            eq(100L, s.approvedTotalCents());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.List;

sealed interface LoanDecision permits Approved, Rejected, UnderReview, CounterOffer {}

record Approved(long amountCents, double annualRatePercent, int termMonths) implements LoanDecision {}

record Rejected(List<String> reasons) implements LoanDecision {}

record UnderReview(String missingDocument) implements LoanDecision {}

record CounterOffer(long offeredAmountCents, double offeredRatePercent) implements LoanDecision {}

record LoanSummary(long approvedCount, long rejectedCount, long underReviewCount, long counterOfferCount, long approvedTotalCents) {}

class LoanClassifier {
    static LoanSummary classify(List<LoanDecision> decisions) {
        long approved = 0, rejected = 0, underReview = 0, counterOffer = 0, approvedTotal = 0;
        for (LoanDecision d : decisions) {
            if (d == null) continue;
            if (d instanceof Approved a) { approved++; approvedTotal += a.amountCents(); }
            else if (d instanceof Rejected) { rejected++; }
            else if (d instanceof UnderReview) { underReview++; }
            else if (d instanceof CounterOffer) { counterOffer++; }
        }
        return new LoanSummary(approved, rejected, underReview, counterOffer, approvedTotal);
    }
}`,
      hints: [
        'Dùng instanceof pattern matching để destructure Approved và lấy amountCents; các biến thể không có field cần lấy chỉ đếm.',
        'Bỏ qua phần tử null bằng continue để không ném ngoại lệ.',
        'Tính tổng approvedTotalCents ngay trong vòng lặp khi gặp Approved.',
      ],
      explain: 'Vòng lặp for-each với instanceof pattern matching (Java 16+) chạy trên JDK 17, đếm mỗi biến thể và tích lũy tổng amountCents của Approved. Null được bỏ qua để danh sách có phần tử trống không làm crash. Kết quả đóng gói vào record LoanSummary bất biến.',
    },
  ],
  check: [
    {
      q: 'Vì sao kết quả nghiệp vụ (duyệt/từ chối đơn vay) không nên dùng ném exception?',
      options: [
        'Vì exception chạy nhanh hơn switch',
        'Vì đây là kết quả dự kiến, xảy ra thường xuyên; exception phải lăn qua nhiều tầng và dễ quên catch làm crash',
        'Vì exception không thể mang dữ liệu lý do từ chối',
        'Vì compiler không kiểm tra exception',
      ],
      answer: 1,
      explain: 'Kết quả duyệt/từ chối là dự kiến, xảy ra thường xuyên. Ném exception buộc call stack lăn qua nhiều tầng để bắt, người gọi dễ quên catch gây crash, và làm code khó đọc. Sealed interface trả kết quả rõ ràng, người gọi xử lý mọi biến thể một cách tường minh.',
    },
    {
      q: 'Với sealed interface + switch exhaustive, thêm biến thể mới vào permits thì điều gì xảy ra?',
      options: [
        'Chương trình vẫn chạy, biến thể mới rơi vào nhánh default',
        'Mọi switch thiếu case biến thể mới đều lỗi biên dịch, buộc cập nhật trước khi deploy',
        'Chỉ switch đầu tiên bị lỗi, các switch khác không ảnh hưởng',
        'Compiler tự thêm case cho biến thể mới',
      ],
      answer: 1,
      explain: 'Exhaustiveness nghĩa là compiler biết mọi subtype của sealed type. Thêm biến thể mới vào permits, mọi switch không có case cho nó (và không có default) sẽ lỗi biên dịch, nên lỗi được phát hiện sớm thay vì lẹn vào production.',
    },
    {
      q: 'Guard when trong switch pattern matching dùng để làm gì?',
      options: [
        'Bắt exception khi case không khớp',
        'Thêm điều kiện boolean vào case, chỉ match khi điều kiện đúng',
        'Thay thế case default',
        'Ép kiểu tự động cho record',
      ],
      answer: 1,
      explain: 'Guard {{when}} gắn một biểu thức boolean vào case; case chỉ match khi kiểu khớp và guard đúng. Ví dụ case Approved a when amountCents >= 1 tỷ chỉ xử lý đơn lớn cần duyệt quản lý.',
    },
    {
      q: 'Khi nào NÊN tránh dùng sealed interface?',
      options: [
        'Khi tập biến thể cố định do team kiểm soát',
        'Khi tập loại mở, plugin/bên thứ ba có thể thêm kiểu mới',
        'Khi nhiều tầng cần xử lý khác nhau',
        'Khi muốn compiler kiểm tra exhaustive',
      ],
      answer: 1,
      explain: 'Sealed chặn việc thêm subtype từ bên ngoài, nên không phù hợp khi domain mở cho plugin hoặc đối tác thứ ba thêm kiểu mới. Trong trường hợp đó hãy dùng interface thường (cân nhắc non-sealed nếu cần kiểm soát).',
    },
  ],
  related: ['modern-004', 'modern-025', 'core-030'],
  tags: ['sealed', 'record', 'pattern matching', 'switch', 'exhaustive', 'Java 21', 'domain model'],
},
{
  id: 'lesson-modern-027',
  track: 'modern',
  order: 27,
  title: 'Báo cáo doanh thu theo thương gia: groupingBy, partitioningBy, teeing một lượt, và khi stream thua vòng for',
  level: 'senior',
  minutes: 40,
  goals: [
    'Viết báo cáo theo thương gia bằng groupingBy với downstream teeing (đếm và tổng trong một lượt, không vật chất hoá danh sách trung gian)',
    'Phân loại giao dịch đã chốt/chưa chốt bằng partitioningBy và lồng vào groupingBy theo thương gia',
    'Phân tích khi stream chậm hơn vòng for: vật chất hoá trung gian, chi phí pipeline dữ liệu nhỏ, boxing đối tượng Long',
    'Ưu tiên LongStream hoặc mảng long cho tổng tiền primitive trên đường nóng'
  ],
  body: `**Tóm tắt:** Hệ thống thanh toán thẻ sinh hàng triệu giao dịch/ngày, cần báo cáo mỗi thương gia: số giao dịch, tổng tiền, tách đã chốt/chưa chốt. groupingBy(merchantId, teeing(counting, summingLong(amountCents))) gom theo thương gia và tính hai chỉ số trong một lượt duyệt, không tạo danh sách trung gian cho mỗi nhóm. partitioningBy(Tx::settled) chia toàn bộ thành hai bên (cả hai key luôn có mặt). Lồng partitioningBy làm downstream của groupingBy cho ra thương gia → mỗi thương gia có bản đồ Boolean→MerchantStats (true: đã chốt, false: chưa chốt). Nhưng stream không phải lúc nào cũng nhanh: groupingBy(toList) rồi chạy lại stream trên mỗi danh sách nhóm vật chất hoá toàn bộ dữ liệu; dữ liệu nhỏ gọi liên tục trên đường nóng tốn chi phí dựng pipeline và đối tượng Long boxing; mảng long + vòng for thường nhanh hơn trên batch nhỏ. Bài này viết báo cáo thật, rồi so sánh chi phí với vòng for.

### Gom theo thương gia và tính hai chỉ số một lượt
Mỗi giao dịch:

~~~java
record Tx(String merchantId, long amountCents, boolean settled) {}
record MerchantStats(long count, long totalCents) {}
~~~

Báo cáo theo thương gia:

~~~java
Map<String, MerchantStats> byMerchant(List<Tx> txs) {
    return txs.stream().collect(Collectors.groupingBy(
        Tx::merchantId,
        Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
            (count, sum) -> new MerchantStats(count, sum))));
}
~~~

- {{groupingBy(merchantId, downstream)}}: classifier gom giao dịch theo thương gia, downstream là teeing — mỗi phần tử chỉ đi vào classifier một lần rồi rẽ vào cả counting và summingLong. Không tạo danh sách trung gian cho mỗi nhóm (khác groupingBy(classifier) mặc định downstream toList).
- {{teeing(counting, summingLong, merge)}}: hai collector lá chạy trên cùng một phần tử, merge kết quả thành MerchantStats. Một lượt duyệt, bộ nhớ O(số thương gia) thay vì O(số giao dịch).

### Phân loại đã chốt/chưa chốt bằng partitioningBy
partitioningBy luôn trả đủ hai key true và false:

~~~java
Map<Boolean, Long> settledVsPending = txs.stream().collect(Collectors.partitioningBy(
    Tx::settled, Collectors.counting()));
~~~

Lồng vào groupingBy theo thương gia, mỗi thương gia có cả hai trạng thái:

~~~java
Map<String, Map<Boolean, MerchantStats>> byMerchantAndStatus(List<Tx> txs) {
    return txs.stream().collect(Collectors.groupingBy(
        Tx::merchantId,
        Collectors.partitioningBy(Tx::settled,
            Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
                (count, sum) -> new MerchantStats(count, sum)))));
}
~~~

Kết quả: {{map.get("M001").get(true)}} = thống kê giao dịch đã chốt của thương gia M001, {{.get(false)}} = chưa chốt. Mỗi phần tử duyệt một lần, classifier merchantId chạy một lần.

### Khi nào stream chậm hơn vòng for
1. Vật chất hoá trung gian: {{groupingBy(classifier)}} (mặc định downstream toList) tạo một List cho mỗi nhóm, rồi nếu bạn chạy lại stream trên mỗi danh sách nhóm để tính tổng, bạn đã duyệt dữ liệu hai lần và vật chất hoá O(n) đối tượng. Cách đúng: truyền teeing làm downstream trực tiếp, không tạo danh sách trung gian.
2. Dữ liệu nhỏ, gọi liên tục trên đường nóng: Mỗi lần gọi stream() dựng đối tượng Stream, Spliterator, lambda, pipeline. Với vài trăm giao dịch gọi hàng ngàn lần/giây, chi phí cố định này lớn hơn phần tính toán; vòng for trên mảng hoặc ArrayList tránh được việc này.
3. Boxing đối tượng Long: Tx.amountCents là primitive long, nhưng Collectors.summingLong nhận ToLongFunction, không boxing value. Nhưng nếu stream là {{Stream<Long>}} (danh sách Long đã boxing) thì mỗi phần tử là đối tượng Long, và HashMap<Long, ...> box key merchantId (merchantId là String, không boxing). Điểm boxing lớn nhất là khi dữ liệu gốc là List<Long> thay vì long[]. Với {{long[]}} + vòng for, không có đối tượng Long nào.

Vòng for một lượt với HashMap:

~~~java
Map<String, long[]> tmp = new HashMap<>();
for (Tx t : txs) {
    long[] acc = tmp.computeIfAbsent(t.merchantId(), k -> new long[2]);
    acc[0] += 1;
    acc[1] += t.amountCents();
}
~~~

Trên batch nhỏ (ví dụ 500 giao dịch) gọi lặp đi lặp lại, vòng for thường nhanh 2–5 lần so với stream vì không dựng pipeline và không cấp phát đối tượng trung gian. Trên dữ liệu lớn (triệu giao dịch) gọi một lần, stream với teeing dễ đọc và hiệu năng chấp nhận được, sự khác biệt ít rõ rệt.

### Ưu tiên primitive trên đường nóng
Nếu chỉ cần tổng tiền và giao dịch nằm trong {{long[] amounts}}, dùng {{LongStream.of(amounts).sum()}} hoặc vòng for cộng primitive {{long total = 0; for (long x : amounts) total += x;}} — không boxing, vector hóa tốt hơn. Stream của đối tượng {{Long}} thì mỗi phần tử đã là đối tượng, phử rác nhiều hơn.

### Ví dụ đời thực: báo cáo doanh thu thương gia hàng ngày
Hệ thống thẻ xử lý khoảng 2 triệu giao dịch/ngày, 50 nghìn thương gia. Bản đầu nhóm bằng groupingBy(toList) rồi chạy stream lại tính tổng mỗi nhóm: 2 triệu giao dịch được vật chất hoá vào 50 nghìn danh sách trung gian, GC chạy liên tục, task báo cáo tới 15 phút. Bản sau dùng groupingBy(merchantId, teeing(counting, summingLong)) một lượt: bộ nhớ trung gian chính xác 50 nghìn MerchantStats, thời gian tỉ lệ n (số giao dịch) thay vì n nhân log nhóm, task xong dưới 3 phút. Lỗi phát hiện khi sửa: một dev viết groupingBy(classifier) rồi foreach mỗi nhóm tính tổng — kết quả đúng trên dữ liệu thử (nhỏ), nhưng trên production memory vượt ngưỡng và OOM. Số liệu trên là để diễn giải chi phí, con số đo thật phải lấy bằng JMH.

### Pitfall
- {{groupingBy(classifier)}} mặc định tạo List mỗi nhóm; truyền teeing làm downstream để không vật chất hoá.
- partitioningBy mà lấy chỉ một key (ví dụ get(true)) mà không kiểm tra get(false) có thể bỏ qua bên kia.
- Dùng stream trên danh sách nhỏ gọi liên tục đường nóng: chi phí dựng pipeline thua vòng for.
- Quên tie-break không liên quan ở đây (không sắp xếp), nhưng nếu sắp xếp key trong báo cáo thì dùng TreeMap làm map factory của groupingBy.
- Boxing {{List<Long>}} / stream wrapper đối tượng trên đường nóng: ưu tiên {{long[]}} hoặc {{LongStream}}.

### Liên hệ phỏng vấn
Interviewer hay hỏi: groupingBy với downstream teeing hoạt động ra sao và lợi ích so với toList; partitioningBy trả đủ hai key hay không và so sánh với groupingBy boolean; lồng groupingBy + partitioningBy + teeing trong một lượt viết ra sao; khi nào stream chậm hơn vòng for (ba lý do trên); Boxing chi phí thế nào và ưu tiên primitive nào; khi nào chọn TreeMap làm map factory; groupingBy(toList) rồi chạy lại stream sai ở điểm nào. Bài tập 1 viết byMerchant dùng groupingBy + teeing; bài tập 2 viết byMerchantAndStatus dùng groupingBy + partitioningBy + teeing.`,
  exercises: [
    {
      title: 'Báo cáo theo thương gia bằng groupingBy và teeing',
      prompt: 'Cho {{record Tx(String merchantId, long amountCents, boolean settled)}} và {{record MerchantStats(long count, long totalCents)}} đã khai báo sẵn. Viết static Map<String, MerchantStats> byMerchant(List<Tx> txs) gom theo merchantId bằng {{groupingBy}}, tính số lượng và tổng tiền trong một lượt bằng {{teeing(counting, summingLong(Tx::amountCents), (count, sum) -> new MerchantStats(count, sum))}}.\n- Danh sách rỗng trả map rỗng.\n- Không tạo danh sách trung gian cho mỗi nhóm.',
      starter: `import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

record Tx(String merchantId, long amountCents, boolean settled) {}
record MerchantStats(long count, long totalCents) {}

class MerchantReport {
    static Map<String, MerchantStats> byMerchant(List<Tx> txs) {
        throw new UnsupportedOperationException("TODO");
    }
    static Map<String, Map<Boolean, MerchantStats>> byMerchantAndStatus(List<Tx> txs) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("nhom theo thuong gia dem va tong tien", () -> {
            List<Tx> txs = List.of(
                new Tx("M1", 100_000, true),
                new Tx("M1", 300_000, false),
                new Tx("M2", 500_000, true));
            Map<String, MerchantStats> r = MerchantReport.byMerchant(txs);
            eq(new MerchantStats(2, 400_000), r.get("M1"));
            eq(new MerchantStats(1, 500_000), r.get("M2"));
            eq(2, r.size());
        });
        check("danh sach rong tra map rong", () -> {
            eq(Map.of(), MerchantReport.byMerchant(List.of()));
        });
        check("thuong gia mot giao dich", () -> {
            List<Tx> txs = List.of(new Tx("M1", 77_000, false));
            Map<String, MerchantStats> r = MerchantReport.byMerchant(txs);
            eq(new MerchantStats(1, 77_000), r.get("M1"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

record Tx(String merchantId, long amountCents, boolean settled) {}
record MerchantStats(long count, long totalCents) {}

class MerchantReport {
    static Map<String, MerchantStats> byMerchant(List<Tx> txs) {
        return txs.stream().collect(Collectors.groupingBy(
            Tx::merchantId,
            Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
                (count, sum) -> new MerchantStats(count, sum))));
    }
    static Map<String, Map<Boolean, MerchantStats>> byMerchantAndStatus(List<Tx> txs) {
        return txs.stream().collect(Collectors.groupingBy(
            Tx::merchantId,
            Collectors.partitioningBy(Tx::settled,
                Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
                    (count, sum) -> new MerchantStats(count, sum)))));
    }
}`,
      hints: [
        'groupingBy(merchantId, teeing(...)): teeing làm downstream, mỗi phần tử được đếm và cộng tổng cùng lúc, không tạo List trung gian.',
        'summingLong(Tx::amountCents) nhận ToLongFunction, không boxing giá trị tiền.',
        'Danh sách rỗng: groupingBy trả map rỗng, kích thước 0.',
      ],
      explain: 'groupingBy(merchantId, teeing(counting, summingLong)) gom theo thương gia và tính hai chỉ số trong một lượt duyệt. Tearing không tạo List trung gian cho mỗi nhóm (khác groupingBy(classifier) mặc định downstream toList), nên bộ nhớ O(số thương gia) thay vì O(số giao dịch). Starter ném UnsupportedOperationException nên không pass test; reference hoàn thiện collector.',
    },
    {
      title: 'Báo cáo theo thương gia và trạng thái đã chốt',
      prompt: 'Dùng {{MerchantReport}} đã có sẵn từ bài trước (không viết lại). Viết static Map<String, Map<Boolean, MerchantStats>> byMerchantAndStatus(List<Tx> txs):\n- Gom theo merchantId bằng {{groupingBy}}.\n- Downstream là {{partitioningBy(Tx::settled, teeing(counting, summingLong(Tx::amountCents), (count, sum) -> new MerchantStats(count, sum)))}}.\n- Mỗi thương gia có cả hai key true/false (counting trả 0 cho bên rỗng).\n- Danh sách rỗng trả map rỗng.',
      starter: `import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

record Tx(String merchantId, long amountCents, boolean settled) {}
record MerchantStats(long count, long totalCents) {}

class MerchantReport {
    static Map<String, MerchantStats> byMerchant(List<Tx> txs) {
        throw new UnsupportedOperationException("TODO");
    }
    static Map<String, Map<Boolean, MerchantStats>> byMerchantAndStatus(List<Tx> txs) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("nhom theo thuong gia va trang thai da chot", () -> {
            List<Tx> txs = List.of(
                new Tx("M1", 100_000, true),
                new Tx("M1", 300_000, false),
                new Tx("M2", 500_000, true));
            Map<String, Map<Boolean, MerchantStats>> r = MerchantReport.byMerchantAndStatus(txs);
            eq(new MerchantStats(1, 100_000), r.get("M1").get(true));
            eq(new MerchantStats(1, 300_000), r.get("M1").get(false));
            eq(new MerchantStats(1, 500_000), r.get("M2").get(true));
            eq(new MerchantStats(0, 0), r.get("M2").get(false));
            eq(2, r.size());
        });
        check("danh sach rong tra map rong", () -> {
            eq(Map.of(), MerchantReport.byMerchantAndStatus(List.of()));
        });
        check("thuong gia chi co giao dich chot van du hai key", () -> {
            List<Tx> txs = List.of(new Tx("M1", 100_000, true));
            Map<String, Map<Boolean, MerchantStats>> r = MerchantReport.byMerchantAndStatus(txs);
            eq(new MerchantStats(1, 100_000), r.get("M1").get(true));
            eq(new MerchantStats(0, 0), r.get("M1").get(false));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

record Tx(String merchantId, long amountCents, boolean settled) {}
record MerchantStats(long count, long totalCents) {}

class MerchantReport {
    static Map<String, MerchantStats> byMerchant(List<Tx> txs) {
        return txs.stream().collect(Collectors.groupingBy(
            Tx::merchantId,
            Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
                (count, sum) -> new MerchantStats(count, sum))));
    }
    static Map<String, Map<Boolean, MerchantStats>> byMerchantAndStatus(List<Tx> txs) {
        return txs.stream().collect(Collectors.groupingBy(
            Tx::merchantId,
            Collectors.partitioningBy(Tx::settled,
                Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
                    (count, sum) -> new MerchantStats(count, sum)))));
    }
}`,
      hints: [
        'partitioningBy luôn trả đủ hai key true và false, bên rỗng có counting bằng 0.',
        'groupingBy(merchantId, partitioningBy(...)): mỗi phần tử được classifier merchantId một lần, rồi rẽ vào partitioningBy.',
        'teeing trong partitioningBy tính count và sum cho mỗi bên (true/false) cùng lúc.',
      ],
      explain: 'Lồng groupingBy(merchantId) với partitioningBy(settled) và teeing(counting, summingLong) trong một lượt duyệt. Mỗi thương gia có hai nhánh true/false, bên rỗng có count 0 và sum 0 nhờ partitioningBy luôn đủ hai key. Starter ném UnsupportedOperationException nên không pass test.',
    },
  ],
  check: [
    {
      q: 'groupingBy(classifier) mặc định sử dụng downstream gì, và tại sao sau đó chạy lại stream trên mỗi danh sách nhóm là sai?',
      options: [
        'toList, tạo danh sách trung gian mỗi nhóm và vật chất hoá O(n) dữ liệu',
        'counting, chỉ đếm không tính tổng',
        'summingLong, chỉ tính tổng không đếm',
        'partitioningBy, chỉ trả hai key boolean',
      ],
      answer: 0,
      explain: 'groupingBy(classifier) mặc định downstream là toList, tạo một List cho mỗi nhóm. Nếu chạy lại stream trên mỗi danh sách để tính tổng, dữ liệu được vật chất hoá O(n) và duyệt hai lần. Cách đúng là truyền teeing làm downstream để không tạo List trung gian.',
    },
    {
      q: 'partitioningBy(Tx::settled, Collectors.counting()) trên danh sách rỗng trả kết quả gì?',
      options: [
        'Map chỉ có key false, key true vắng mặt',
        'Ném NoSuchElementException khi lấy key true',
        'Map đủ hai key, true bằng 0 và false bằng 0',
        'Trả về null cho toàn bộ map',
      ],
      answer: 2,
      explain: 'partitioningBy luôn trả đủ hai key true và false, khác groupingBy chỉ tạo key cho nhóm có phần tử. Nhờ vậy bên rỗng có counting bằng 0 và code sau không cần kiểm tra null.',
    },
    {
      q: 'Trường hợp nào vòng for thắng hơn stream trên cùng dữ liệu?',
      options: [
        'Dữ liệu lớn (triệu giao dịch) gọi một lần',
        'Dữ liệu nhỏ gọi liên tục trên đường nóng, chi phí dựng pipeline thua stream',
        'Dữ liệu nằm trong RAM',
        'Chạy song song trên nhiều luồng',
      ],
      answer: 1,
      explain: 'Với dữ liệu nhỏ gọi liên tục trên đường nóng, chi phí cố định dựng Stream/Spliterator/lambda/pipeline của stream lớn hơn phần tính toán, nên vòng for trên mảng/ArrayList thường nhanh hơn. Trên dữ liệu lớn gọi một lần, stream dễ đọc và hiệu năng chấp nhận được.',
    },
  ],
  related: ['modern-008', 'collections-056', 'core-063'],
  tags: ['Stream', 'Collectors', 'groupingBy', 'partitioningBy', 'teeing', 'hiệu suất', 'vòng for', 'Java 17'],
},
{
  id: 'lesson-modern-028',
  track: 'modern',
  order: 28,
  title: 'Tính giảm giá đơn hàng bằng sealed interface + record pattern (Java 21), thay vì ném exception',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô hình hoá loại khách hàng bằng sealed interface + record, mỗi tier là một record có cấu trúc khác nhau',
    'Dùng record pattern bóc component ngay trong case, và guard when thêm điều kiện theo giá trị',
    'Viết switch expression exhaustive (Java 21) trên hierarchy sealed, không cần default, không ném exception cho lỗi nghiệp vụ'
  ],
  body: `**Tóm tắt:** Thay vì ném exception khi loại khách hàng không xác định hoặc quy tắc giảm giá sai, ta mô hình hoá loại khách hàng bằng sealed interface + record (mỗi tier là một record có cấu trúc khác nhau), rồi dùng switch expression pattern matching (Java 21) với record pattern lồng và guard {{when}} để thêm điều kiện (VIP đơn lớn → giảm thêm). Compiler bắt buộc xử lý mọi tier (exhaustive), không còn nhánh default nuốt lặng loại mới, và không tốn chi phí stack trace cho lỗi nghiệp vụ có thể dự đoán.

### sealed interface: nhóm hợp lệ mà compiler biết hết
{{sealed interface}} (interface niêm phong) là interface chỉ cho phép các class/record liệt kê trong mệnh đề {{permits}} implements. Class lạ muốn kế thừa sẽ bị compiler chặn ngay lúc biên dịch. Vì compiler biết toàn bộ subtype, nó có thể kiểm tra một switch đã xử lý đủ mọi loại hay chưa — điều if-else bằng {{instanceof}} không làm được.

~~~java
sealed interface CustomerTier permits Regular, Vip, Wholesale {}

record Regular(String id) implements CustomerTier {}
record Vip(String id, int joinYear) implements CustomerTier {}
record Wholesale(String id, long monthlyVolumeCents) implements CustomerTier {}
~~~

Mỗi record tự sinh constructor, accessor ({{id()}}, {{joinYear()}}...), {{equals}}/{{hashCode}}/{{toString}}; record ngầm định là {{final}}, nên tập tier là hữu hạn và đóng.

### Record pattern: bóc component ngay trong case (Java 21)
{{instanceof}} pattern (Java 16) chỉ kiểm tra kiểu và gán biến đã ép kiểu: {{if (t instanceof Vip v)}}. Record pattern (Java 21, JEP 440) đi thêm: vừa kiểm tra kiểu vừa bóc **tất cả component** của record ngay trong mẫu {{case}}.

~~~java
// Java 21 — chỉ để đọc hiểu; bài tập dưới compile bằng Java 17
case Vip(String id, int year) -> ...
~~~

Bạn không cần gọi {{v.id()}} hay {{v.joinYear()}} nữa. Nếu component là record khác, pattern có thể **lồng** nhiều tầng, bóc sâu chỉ trong một dòng.

### Guard when: điều kiện phụ cho một nhánh
Một nhánh {{case}} có thể kèm guard — biểu thức boolean viết sau từ khoá {{when}}. Nếu pattern khớp nhưng guard sai, Java bỏ qua nhánh đó và tìm nhánh khác. Dùng khi cùng một tier cần xử lý khác nhau theo giá trị (ví dụ VIP đơn trên 100 tỷ giảm 5%, còn lại giảm 3%).

~~~java
case Vip(var id, var y) when orderCents >= 100_000_000_000L ->
    new Applied(orderCents * 5 / 100, "VIP đơn lớn giảm 5%");
case Vip(var id, var y) ->
    new Applied(orderCents * 3 / 100, "VIP giảm 3%");
~~~

Quy tắc: nhánh có guard phải đứng **trước** nhánh cùng kiểu không guard, nếu không case sau không tới được (unreachable) và compiler báo lỗi. Guard không phá exhaustiveness — hai nhánh cùng tier vẫn được tính là đã xử lý hết tier đó.

### PricingResult: kết quả nghiệp vụ thay exception
~~~java
sealed interface PricingResult permits Applied, Rejected {}
record Applied(long discountCents, String reason) implements PricingResult {}
record Rejected(String reason) implements PricingResult {}
~~~

Hàm tính giảm giá trả về PricingResult. Caller xử lý cả hai nhánh qua switch; không ném exception cho "tier không xác định" — đó là kết quả nghiệp vụ có thể dự đoán, caller phải xử lý (hiển thị thông báo, ghi log nghiệp vụ). Exception chỉ dành cho lỗi kỹ thuật bất thường (I/O, bug).

### Switch expression exhaustive (Java 21)
~~~java
static PricingResult price(CustomerTier tier, long orderCents) {
    return switch (tier) {
        case Regular(var id) when orderCents < 50_000_000 ->
            new Rejected("REG_MIN: đơn Regular dưới 50 triệu không giảm");
        case Regular(var id) -> new Applied(0, "REGULAR: khách thường, không giảm");
        case Vip(var id, var y) when orderCents >= 100_000_000_000L ->
            new Applied(orderCents * 5 / 100, "VIP_BIG: đơn lớn giảm 5%");
        case Vip(var id, var y) -> new Applied(orderCents * 3 / 100, "VIP: giảm 3%");
        case Wholesale(var id, var v) ->
            new Applied(orderCents * 7 / 100, "WHOLESALE: đại lý giảm 7%");
    };
}
~~~

- Không cần {{default}}: compiler biết {{CustomerTier}} chỉ 3 subtype, thiếu nhánh là **lỗi biên dịch**.
- Thêm tier mới ({{Corporate}}) vào {{permits}}: mọi switch cũ thiếu nhánh lỗi biên dịch, bạn phải xử lý. Đây là giá trị thật của exhaustiveness.
- Nếu lỡ thêm {{default}}, tier mới rơi vào default im lặng — mất lợi ích.

### Xử lý null
Switch pattern trên giá trị null ném {{NullPointerException}} trừ khi có {{case null}}. Tốt nhất: **không bao giờ trả null** từ hàm trả về PricingResult; dùng subtype {{Rejected}} để biểu đạt "không hợp lệ". Trong bài tập compile Java 17, kiểm tra {{null}} đầu tiên vì {{instanceof}} với null luôn trả {{false}}.

### Ví dụ đời thực
Hệ thống bán lẻ xử lý 50.000 đơn/ngày. Ban đầu tính giảm giá bằng if-else lồng và ném {{IllegalArgumentException}} khi tier lạ; log production ngập stack trace "tier không xác định" hàng nghìn dòng mỗi ngày, che mất lỗi thật và CPU tăng. Sửa: đổi sang sealed {{CustomerTier}} + {{PricingResult}}, controller dùng switch để ánh xạ Applied→200, Rejected→400. CPU quay lại mức ổn định, và khi thêm tier {{Corporate}} compiler chỉ ra đúng các chỗ cần cập nhật.

### Pitfall
- Thêm {{default}} "cho an toàn": mất exhaustiveness.
- Dùng {{instanceof}} chain thay switch: compiler không kiểm tra thiếu/thừa nhánh.
- Ném exception cho tier không xác định: caller quên catch, tốn stack trace.
- Lạm dụng PricingResult cho lỗi kỹ thuật (DB timeout): lỗi hạ tầng vẫn ném exception.

> Senior tip: sealed + record + switch expression tạo **contract tĩnh** giữa caller và callee. Thêm tier mới = compiler chỉ ra hết chỗ cần sửa, không phải tìm thử trong runtime.

### Liên hệ phỏng vấn
Interviewer hỏi: tại sao không ném exception cho tier không xác định, sealed interface giúp gì, record pattern khác {{instanceof}} ở chỗ nào, guard {{when}} dùng khi nào và tại sao phải đặt trước nhánh tổng quát, exhaustiveness đảm bảo gì, null xử lý thế nào, PricingResult vs Optional vs Exception chọn cái nào. Bài tập dưới đây (biên dịch Java 17) bắt bạn viết hàm tính giảm giá theo loại khách hàng bằng {{instanceof}} pattern.`,
  exercises: [
    {
      title: 'Tính giảm giá theo loại khách hàng (sealed + instanceof pattern)',
      prompt: `Cho sealed interface {{CustomerTier}} với các record {{Regular(id)}}, {{Vip(id, joinYear)}}, {{Wholesale(id, monthlyVolumeCents)}}; và sealed {{PricingResult}} với {{Applied(discountCents, reason)}}, {{Rejected(reason)}} (tất cả record). Viết {{PricingEngine.price(CustomerTier tier, long orderCents)}} theo quy tắc short-circuit sau, **không ném exception** cho lỗi nghiệp vụ:\n- tier null → {{Rejected("TIER_NULL")}}\n- Regular: order < 50.000.000 → {{Rejected("REG_MIN")}}; >= 50.000.000 → {{Applied(0, "REGULAR")}}\n- Vip: order >= 100.000.000.000 → {{Applied(orderCents * 5 / 100, "VIP_BIG")}}; order >= 50.000.000.000 → {{Applied(orderCents * 3 / 100, "VIP")}}; dưới 50 tỷ → {{Rejected("VIP_MIN")}}\n- Wholesale: order >= 10.000.000.000 → {{Applied(orderCents * 7 / 100, "WHOLESALE")}}; dưới → {{Rejected("WHOLESALE_MIN")}}\nDùng {{instanceof}} pattern (Java 16+), không dùng switch expression (cần Java 21).`,
      starter: `sealed interface CustomerTier permits Regular, Vip, Wholesale {}
record Regular(String id) implements CustomerTier {}
record Vip(String id, int joinYear) implements CustomerTier {}
record Wholesale(String id, long monthlyVolumeCents) implements CustomerTier {}

sealed interface PricingResult permits Applied, Rejected {}
record Applied(long discountCents, String reason) implements PricingResult {}
record Rejected(String reason) implements PricingResult {}

class PricingEngine {
    static PricingResult price(CustomerTier tier, long orderCents) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("regular duoi 50tr -> REG_MIN", () -> {
            PricingResult r = PricingEngine.price(new Regular("K1"), 40_000_000L);
            eq(true, r instanceof Rejected);
            eq("REG_MIN", ((Rejected) r).reason());
        });
        check("regular 50tr -> Applied 0 REGULAR", () -> {
            PricingResult r = PricingEngine.price(new Regular("K1"), 50_000_000L);
            eq(true, r instanceof Applied);
            eq(0L, ((Applied) r).discountCents());
            eq("REGULAR", ((Applied) r).reason());
        });
        check("vip 120 ty -> VIP_BIG 5%", () -> {
            PricingResult r = PricingEngine.price(new Vip("K2", 2020), 120_000_000_000L);
            eq(true, r instanceof Applied);
            eq(6_000_000_000L, ((Applied) r).discountCents());
            eq("VIP_BIG", ((Applied) r).reason());
        });
        check("vip 60 ty -> VIP 3%", () -> {
            PricingResult r = PricingEngine.price(new Vip("K2", 2020), 60_000_000_000L);
            eq(true, r instanceof Applied);
            eq(1_800_000_000L, ((Applied) r).discountCents());
            eq("VIP", ((Applied) r).reason());
        });
        check("vip duoi 50 ty -> VIP_MIN", () -> {
            PricingResult r = PricingEngine.price(new Vip("K2", 2020), 30_000_000_000L);
            eq(true, r instanceof Rejected);
            eq("VIP_MIN", ((Rejected) r).reason());
        });
        check("wholesale 15 ty -> WHOLESALE 7%", () -> {
            PricingResult r = PricingEngine.price(new Wholesale("K3", 200_000_000_000L), 15_000_000_000L);
            eq(true, r instanceof Applied);
            eq(1_050_000_000L, ((Applied) r).discountCents());
            eq("WHOLESALE", ((Applied) r).reason());
        });
        check("wholesale duoi 10 ty -> WHOLESALE_MIN", () -> {
            PricingResult r = PricingEngine.price(new Wholesale("K3", 200_000_000_000L), 5_000_000_000L);
            eq(true, r instanceof Rejected);
            eq("WHOLESALE_MIN", ((Rejected) r).reason());
        });
        check("tier null -> TIER_NULL, khong nem exception", () -> {
            PricingResult r = PricingEngine.price(null, 100_000_000_000L);
            eq(true, r instanceof Rejected);
            eq("TIER_NULL", ((Rejected) r).reason());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `sealed interface CustomerTier permits Regular, Vip, Wholesale {}
record Regular(String id) implements CustomerTier {}
record Vip(String id, int joinYear) implements CustomerTier {}
record Wholesale(String id, long monthlyVolumeCents) implements CustomerTier {}

sealed interface PricingResult permits Applied, Rejected {}
record Applied(long discountCents, String reason) implements PricingResult {}
record Rejected(String reason) implements PricingResult {}

class PricingEngine {
    static PricingResult price(CustomerTier tier, long orderCents) {
        if (tier == null) return new Rejected("TIER_NULL");
        if (tier instanceof Regular r) {
            if (orderCents < 50_000_000) return new Rejected("REG_MIN");
            return new Applied(0, "REGULAR");
        }
        if (tier instanceof Vip v) {
            if (orderCents >= 100_000_000_000L)
                return new Applied(orderCents * 5 / 100, "VIP_BIG");
            if (orderCents >= 50_000_000_000L)
                return new Applied(orderCents * 3 / 100, "VIP");
            return new Rejected("VIP_MIN");
        }
        if (tier instanceof Wholesale w) {
            if (orderCents >= 10_000_000_000L)
                return new Applied(orderCents * 7 / 100, "WHOLESALE");
            return new Rejected("WHOLESALE_MIN");
        }
        return new Rejected("UNKNOWN_TIER");
    }
}`,
      hints: [
       'Kiểm tra {{tier == null}} đầu tiên vì {{instanceof}} với null luôn trả false.',
       'Dùng instanceof pattern: {{if (tier instanceof Vip)}} đã ép kiểu, không cần cast.',
       'Vip có hai mức giảm: đơn >= 100 tỷ giảm 5%, đơn >= 50 tỷ giảm 3%, dưới 50 tỷ từ chối.',
       'Wholesale giảm 7% khi đơn >= 10 tỷ, dưới đó từ chối.'
      ],
      explain: `Sealed interface + record biến tập loại khách hàng thành hữu hạn và đóng, nên hàm tính giảm giá chỉ cần rẽ nhánh theo từng tier. {{instanceof}} pattern (Java 16+) vừa kiểm tra kiểu vừa tạo biến đã ép kiểu, không cần cast thủ công. Null kiểm tra đầu vì {{instanceof}} với null luôn false — nếu không, {{price(null, ...)}} sẽ rơi xuống nhánh cuối và trả UNKNOWN_TIER thay vì TIER_NULL. Mỗi tier chỉ chấp nhận các mức đơn phù hợp; tổ hợp còn lại trả {{Rejected}} với lý do. Nhờ vậy caller xử lý kết quả bằng dữ liệu ({{Applied}}/{{Rejected}}) thay vì try/catch, và không tốn stack trace cho lỗi nghiệp vụ thường gặp.\n\nLỗi hay gặp: ném exception cho tier không xác định (mất lợi ích của Result); quên kiểm tra null; dùng switch expression (cần Java 21) trong khi bài compile Java 17; quên rẽ nhánh Vip theo mức đơn.`,
    },
  ],
  check: [
    {
      q: 'Sealed interface {{CustomerTier permits Regular, Vip, Wholesale}} giúp gì?',
      options: ['Cho phép mọi class implements', 'Giới hạn subtype, compiler biết toàn bộ loại tier', 'Tự động sinh record', 'Chỉ dùng cho class abstract'],
      answer: 1,
      explain: '{{sealed interface X permits A, B, C}} chỉ cho phép A, B, C implements X; compiler biết toàn bộ subtype. "Cho phép mọi class" là ngược lại với sealed; sealed không tự sinh record; và nó không chỉ dùng cho abstract class.'
    },
    {
      q: 'Record pattern (Java 21) trong switch giúp gì?',
      options: ['Chỉ kiểm tra kiểu', 'Kiểm tra kiểu và bóc component, không cần cast/getter', 'Ném exception nếu sai kiểu', 'Chỉ dùng với record lồng'],
      answer: 1,
      explain: '{{case Vip(var id, var y)}} vừa kiểm tra kiểu vừa tạo biến đã ép kiểu, không cần cast. "Chỉ kiểm tra kiểu" là instanceof cũ; record pattern dùng cho mọi record chứ không riêng record lồng; và sai kiểu trả false, không ném exception.'
    },
    {
      q: 'Vì sao case {{Vip var when orderCents >= 100_000_000_000L}} phải đặt trước case {{Vip}} không guard?',
      options: ['Để compiler chạy nhanh hơn', 'Vì case tổng quát đứng trước nuốt hết, khiến case guard không tới được và compiler báo lỗi unreachable', 'Vì guard chỉ được dùng một lần', 'Không bắt buộc, đặt đâu cũng được'],
      answer: 1,
      explain: 'Switch pattern xét case theo thứ tự: case {{Vip}} không guard khớp mọi Vip, nên case guard phía sau không bao giờ tới được và Java báo lỗi unreachable pattern. Ngược lại guard trước, tổng quát sau là hợp lệ.'
    },
    {
      q: 'Khi nào nên dùng {{PricingResult}} thay vì ném exception?',
      options: ['Lỗi I/O và bug', 'Lỗi nghiệp vụ caller phải xử lý (tier không xác định, đơn không đủ mức)', 'Mọi lỗi trong chương trình', 'Không bao giờ'],
      answer: 1,
      explain: '{{PricingResult}} dùng cho lỗi nghiệp vụ có thể dự đoán và caller phải xử lý (tier không xác định, đơn không đủ mức giảm). Exception dành cho điều kiện bất thường (I/O, bug). "Mọi lỗi" và "không bao giờ" đều sai vì mỗi công cụ có chỗ đứng.'
    },
  ],
  related: ['modern-008', 'modern-010'],
  tags: ['sealed', 'record', 'pattern matching', 'switch', 'guard when', 'PricingResult'],
},
{
  id: 'lesson-modern-029',
  track: 'modern',
  order: 29,
  title: 'Báo cáo doanh thu theo ngày: groupingBy + partitioningBy + teeing một lượt, và tìm top-N bằng vòng for khi stream sorted chậm hơn',
  level: 'senior',
  minutes: 40,
  goals: [
    'Nhóm giao dịch theo ngày và tính số đơn + tổng tiền trong một lượt bằng groupingBy + teeing, không tạo danh sách trung gian',
    'Tách giao dịch thành công/lỗi bằng partitioningBy (cả hai key luôn có mặt) và lồng vào groupingBy theo ngày',
    'Tìm top-N ngày doanh thu cao nhất bằng vòng for + PriorityQueue, và giải thích khi stream sorted toàn bộ chậm hơn vòng for'
  ],
  body: `**Tóm tắt:** Báo cáo doanh thu theo ngày cần (1) nhóm giao dịch theo ngày và tính số đơn + tổng tiền trong một lượt duyệt, (2) tách giao dịch thành công/lỗi, (3) tìm top-N ngày bán chạy nhất. Phần (1)–(2) chỉ là áp dụng lại {{Collectors.groupingBy}} + {{teeing}} + {{partitioningBy}} đã học ở bài 027; câu hỏi mới của bài này là (3): lấy N phần tử đầu **không sắp xếp cả tập**, và khi nào stream thật sự chậm hơn vòng for. Cách stream sorted+limit sắp xếp toàn bộ (O(n log n)) còn vòng for giữ {{PriorityQueue}} kích thước N (O(n log N), gần O(n) khi N << n). Bài cũng giải thích chi phí cố định của stream trên dữ liệu nhỏ gọi lặp.

### Nhóm theo ngày và tách thành công/lỗi: nền tảng cho phần top-N
Đây là cùng kỹ thuật bài 027, áp vào dữ liệu theo ngày. Mỗi giao dịch: {{record Tx(String id, java.time.LocalDate date, long amountCents, boolean ok)}}.

~~~java
Map<LocalDate, DayStats> byDay = txs.stream().collect(Collectors.groupingBy(
    Tx::date,
    Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
        (count, sum) -> new DayStats(count, sum))));
~~~

{{groupingBy(date, downstream)}}: classifier gom giao dịch theo ngày, downstream {{teeing}} gộp {{counting}} và {{summingLong}} trong một lượt, không tạo danh sách trung gian cho mỗi ngày. {{partitioningBy(Tx::ok)}} bọc bên dưới luôn sinh cả key {{true}}/{{false}}, nhóm rỗng vẫn có giá trị 0 với counting/summingLong:

~~~java
Map<LocalDate, Map<Boolean, DayStats>> byDayAndStatus = txs.stream().collect(Collectors.groupingBy(
    Tx::date,
    Collectors.partitioningBy(Tx::ok,
        Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),
            (count, sum) -> new DayStats(count, sum)))));
~~~

{{map.get(ngay).get(true)}} = stats thành công, {{.get(false)}} = stats lỗi. Phần này chỉ là "nền": bài 027 đã giải thích chi phí và cách tránh vật chất hoá, ở đây ta dùng nó để có bảng tổng theo ngày, rồi trả lời câu hỏi khó hơn: lấy N ngày cao nhất mà không sắp xếp toàn bộ.

### Tìm top-N ngày: stream sorted vs vòng for + heap
Muốn lấy 3 ngày doanh thu cao nhất. Cách stream: {{entrySet().stream().sorted(Map.Entry.comparingByValue(Comparator.reverseOrder())).limit(3)}} — sắp xếp **toàn bộ** bản ghi (O(n log n)), rồi lấy 3 phần tử đầu. Với n ngày lớn, đây là việc thừa thãi: nếu chỉ cần 3 trong 30.000 ngày, bạn vẫn so sánh hàng nghìn cặp để chọn 3.

Cách vòng for: duyệt từng entry, giữ một {{PriorityQueue<Entry<LocalDate,Long>>}} kiểu min-heap kích thước 3. Nếu heap chưa đầy, thêm; nếu đầy và entry mới lớn hơn đỉnh heap, xoá đỉnh thêm entry mới. Chi phí O(n log 3), gần O(n), và không sắp xếp toàn bộ.

~~~java
PriorityQueue<Map.Entry<LocalDate, Long>> heap = new PriorityQueue<>(
    Comparator.comparingLong(Map.Entry::getValue));
for (Map.Entry<LocalDate, Long> e : dayTotals.entrySet()) {
    if (heap.size() < 3) heap.offer(e);
    else if (e.getValue() > heap.peek().getValue()) { heap.poll(); heap.offer(e); }
}
~~~

Vì sao min-heap: đỉnh heap là phần tử **nhỏ nhất** trong N phần tử hiện tại. Chỉ cần so entry mới với đỉnh: nếu entry mới nhỏ hơn hoặc bằng đỉnh, nó chắc chắn không thuộc top-N, bỏ qua; nếu lớn hơn, đỉnh bị đẩy ra và entry mới vào. Bộ nhớ luôn O(N), không O(n), và không cần giữ danh sách đã sắp xếp.

Làm rõ khi bằng nhau: code trên chỉ thay thế khi entry mới **lớn hơn** đỉnh, nên entry bằng đỉnh không thay thế — top-N vẫn hợp lệ nếu dữ liệu không trùng ngày. Nếu cần kết quả ổn định với bằng điểm, thêm tie-breaker vào comparator (ví dụ ưu tiên ngày cũ) và viết test có bằng điểm; nếu không, thứ tự giữa các bằng điểm là chi tiết triển khai.

Bảng chi phí (n = số ngày, N = số phần tử cần):

| Cách | Thời gian | Bộ nhớ | Khi nào chọn |
|---|---|---|---|
| stream sorted().limit(N) | O(n log n) | O(n) nếu vật chất hoá toàn bộ | n nhỏ, hoặc cần cả thứ tự/phân phối |
| vòng for + min-heap | O(n log N) | O(N) | N << n, hot path, không được sắp xếp cả tập |
| vòng for + mảng + sắp xếp mảng con | O(n + N log N) | O(N) | N nhỏ, dữ liệu đã ở mảng, cần code đơn giản |

Khi stream sorted() + limit() vẫn hợp lý: n không lớn (vài nghìn ngày), bạn cần cả thứ tự giảm dần để vẽ đồ thị, hoặc input đã sắp xếp sẵn. Với dữ liệu triệu giao dịch/ngày và chỉ cần top 10, heap thắng rõ.

Khi nào stream chậm hơn vòng for:
1. Dữ liệu nhỏ gọi liên tục trên đường nóng: mỗi lần {{stream()}} dựng Stream, Spliterator, lambda, pipeline — chi phí cố định lớn hơn phép tính trên vài phần tử.
2. Chỉ cần top-N nhỏ: sorted toàn bộ vật chất hoá/sắp xếp hết, vòng for + heap chỉ giữ N phần tử.
3. Boxing: {{Stream<Long>}} mỗi phần tử là đối tượng Long; {{long[]}} + vòng for không boxing.

### Ví dụ đời thực
Báo cáo top 3 ngày bán chạy của tháng, hệ thống 2 triệu giao dịch/ngày. Bản đầu dùng stream sorted toàn bộ để lấy top 10: mỗi ngày sắp xếp hàng triệu bản ghi, CPU cao, job chạy chậm. Đổi sang vòng for + heap kích thước 10: thời gian giảm còn một phần nhỏ, bộ nhớ O(10) thay vì O(n). Phần nhóm theo ngày vẫn giữ stream + teeing vì dữ liệu vừa và đọc dễ.

### Pitfall
- {{groupingBy(classifier)}} mặc định tạo List mỗi ngày; truyền {{teeing}} làm downstream để không vật chất hoá.
- {{partitioningBy}} lấy một key mà quên kiểm tra key kia có thể bỏ qua bên lỗi.
- {{sorted().limit(N)}} trên dữ liệu lớn: sắp xếp hết chỉ để lấy N phần tử đầu, vòng for + heap nhanh hơn.
- Dùng {{double}} cho tiền: sai số làm tròn; tiền thật dùng {{long}} xu hoặc {{BigDecimal}}.

> Senior tip: stream cho báo cáo vừa và đọc dễ; vòng for + cấu trúc dữ liệu nhỏ (heap, mảng primitive) cho hot path cần top-N hoặc tính toán lặp đi lặp lại. Luôn đo bằng JMH trước khi kết luận.

### Liên hệ phỏng vấn
Interviewer hỏi: groupingBy + teeing tính hai chỉ số một lượt như thế nào, partitioningBy khác groupingBy boolean ở điểm hữu ích gì, top-N bằng stream sorted so với vòng for + heap thì cách nào nhanh hơn và khi nào, stream chậm hơn vòng for khi nào (ba lý do trên), boxing chi phí thế nào, PriorityQueue min-heap giữ top-N ra sao. Bài tập dưới đây (biên dịch Java 17) bắt bạn viết báo cáo theo ngày và top-N ngày bằng vòng for.`,
  exercises: [
    {
      title: 'Báo cáo theo ngày và top-N: groupingBy + partitioningBy + teeing + vòng for heap',
      prompt: `Cho {{record Tx(String id, java.time.LocalDate date, long amountCents, boolean ok)}} và {{record DayStats(long count, long totalCents)}}. Viết {{DailyReport.byDay(List<Tx> txs)}} trả về {{Map<java.time.LocalDate, Map<Boolean, DayStats>>}}: ngày → (ok → stats, !ok → stats).\n- Giao dịch ok=true tính vào key true, ok=false vào key false.\n- Mỗi ngày phải có **cả hai key** true và false (count 0, total 0 nếu bên đó rỗng).\n- Dùng một stream với {{groupingBy}} + {{partitioningBy}} + {{teeing}}.\n- {{topNDays(List<Tx> txs, int n)}} trả về {{List<Map.Entry<LocalDate, Long>>}}: tổng tiền các giao dịch **ok=true** theo ngày, xếp giảm dần theo tổng, tối đa n phần tử; n <= 0 → danh sách rỗng. Giao dịch ok=false không tính vào tổng; các ngày bằng tổng có thể ở thứ tự bất kỳ.\n- Danh sách rỗng → map rỗng.`,
      starter: `import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

record Tx(String id, LocalDate date, long amountCents, boolean ok) {}
record DayStats(long count, long totalCents) {}

class DailyReport {
    static Map<LocalDate, Map<Boolean, DayStats>> byDay(List<Tx> txs) {
        throw new UnsupportedOperationException("TODO");
    }
    static java.util.List<Map.Entry<LocalDate, Long>> topNDays(List<Tx> txs, int n) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Tx t(String id, int y, int m, int d, long amt, boolean ok) {
        return new Tx(id, java.time.LocalDate.of(y, m, d), amt, ok);
    }
    public static void main(String[] args) {
        check("danh sach rong -> map rong", () -> {
            eq(true, DailyReport.byDay(java.util.List.of()).isEmpty());
        });
        check("mot giao dich thanh cong", () -> {
            Map<java.time.LocalDate, Map<Boolean, DayStats>> r = DailyReport.byDay(java.util.List.of(t("G1", 2024, 1, 5, 1000, true)));
            Map<Boolean, DayStats> inner = r.get(java.time.LocalDate.of(2024, 1, 5));
            eq(1L, inner.get(true).count());
            eq(1000L, inner.get(true).totalCents());
            eq(0L, inner.get(false).count());
            eq(0L, inner.get(false).totalCents());
        });
        check("mot giao dich that bai", () -> {
            Map<java.time.LocalDate, Map<Boolean, DayStats>> r = DailyReport.byDay(java.util.List.of(t("G1", 2024, 1, 5, 1000, false)));
            eq(0L, r.get(java.time.LocalDate.of(2024, 1, 5)).get(true).count());
            eq(1L, r.get(java.time.LocalDate.of(2024, 1, 5)).get(false).count());
            eq(1000L, r.get(java.time.LocalDate.of(2024, 1, 5)).get(false).totalCents());
        });
        check("ca hai key luon co mat", () -> {
            Map<java.time.LocalDate, Map<Boolean, DayStats>> r = DailyReport.byDay(java.util.List.of(t("G1", 2024, 1, 5, 1000, true)));
            eq(true, r.get(java.time.LocalDate.of(2024, 1, 5)).containsKey(true));
            eq(true, r.get(java.time.LocalDate.of(2024, 1, 5)).containsKey(false));
        });
        check("nhieu giao dich cung ngay", () -> {
            Map<java.time.LocalDate, Map<Boolean, DayStats>> r = DailyReport.byDay(java.util.List.of(
                t("G1", 2024, 1, 5, 1000, true), t("G2", 2024, 1, 5, 2500, false), t("G3", 2024, 1, 5, 500, true)));
            DayStats ok = r.get(java.time.LocalDate.of(2024, 1, 5)).get(true);
            eq(2L, ok.count());
            eq(1500L, ok.totalCents());
            DayStats notOk = r.get(java.time.LocalDate.of(2024, 1, 5)).get(false);
            eq(1L, notOk.count());
            eq(2500L, notOk.totalCents());
        });
        check("nhieu ngay tach map", () -> {
            Map<java.time.LocalDate, Map<Boolean, DayStats>> r = DailyReport.byDay(java.util.List.of(
                t("G1", 2024, 1, 5, 1000, true), t("G2", 2024, 1, 6, 2000, true)));
            eq(2, r.size());
        });
        check("topN lay 2 ngay lon nhat", () -> {
            List<Map.Entry<LocalDate, Long>> r = DailyReport.topNDays(java.util.List.of(
                t("G1", 2024, 1, 5, 1000, true),
                t("G2", 2024, 1, 6, 3000, true),
                t("G3", 2024, 1, 7, 2000, true)), 2);
            eq(2, r.size());
            eq(java.time.LocalDate.of(2024, 1, 6), r.get(0).getKey());
            eq(3000L, r.get(0).getValue());
            eq(java.time.LocalDate.of(2024, 1, 7), r.get(1).getKey());
            eq(2000L, r.get(1).getValue());
        });
        check("topN bo qua giao dich that bai", () -> {
            List<Map.Entry<LocalDate, Long>> r = DailyReport.topNDays(java.util.List.of(
                t("G1", 2024, 1, 8, 999999, false),
                t("G2", 2024, 1, 8, 500, true),
                t("G3", 2024, 1, 9, 700, true)), 2);
            eq(2, r.size());
            eq(java.time.LocalDate.of(2024, 1, 9), r.get(0).getKey());
            eq(700L, r.get(0).getValue());
            eq(java.time.LocalDate.of(2024, 1, 8), r.get(1).getKey());
            eq(500L, r.get(1).getValue());
        });
        check("topN n <= 0 -> danh sach rong", () -> {
            eq(true, DailyReport.topNDays(java.util.List.of(t("G1", 2024, 1, 5, 1000, true)), 0).isEmpty());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

record Tx(String id, LocalDate date, long amountCents, boolean ok) {}
record DayStats(long count, long totalCents) {}

class DailyReport {
    static Map<LocalDate, Map<Boolean, DayStats>> byDay(List<Tx> txs) {
        return txs.stream().collect(Collectors.groupingBy(
            Tx::date,
            Collectors.partitioningBy(Tx::ok,
                Collectors.teeing(Collectors.counting(),
                    Collectors.summingLong(Tx::amountCents),
                    (count, sum) -> new DayStats(count, sum)))));
    }

    static java.util.List<Map.Entry<LocalDate, Long>> topNDays(List<Tx> txs, int n) {
        if (n <= 0) return java.util.List.of();
        Map<LocalDate, Long> totals = new java.util.HashMap<>();
        for (Tx t : txs) {
            if (t.ok()) totals.merge(t.date(), t.amountCents(), Long::sum);
        }
        java.util.PriorityQueue<Map.Entry<LocalDate, Long>> heap =
            new java.util.PriorityQueue<>(java.util.Comparator.comparingLong(Map.Entry::getValue));
        for (Map.Entry<LocalDate, Long> e : totals.entrySet()) {
            if (heap.size() < n) heap.offer(e);
            else if (e.getValue() > heap.peek().getValue()) {
                heap.poll();
                heap.offer(e);
            }
        }
        java.util.List<Map.Entry<LocalDate, Long>> result = new java.util.ArrayList<>(heap);
        result.sort(Map.Entry.<LocalDate, Long>comparingByValue().reversed());
        return result;
    }
}`,
      hints: [
       'Cấp ngoài: {{groupingBy(Tx::date, ...)}}; cấp giữa: {{partitioningBy(Tx::ok, ...)}} tự sinh cả hai key true/false.',
       '{{teeing(counting(), summingLong(amountCents), (count, sum) -> new DayStats(count, sum))}} gom hai chỉ số trong một lượt.',
       'topNDays: duyệt totals, giữ min-heap kích thước n, sau đó sắp xếp giảm dần để trả về.',
       'topNDays chỉ tính giao dịch ok=true (ok=false không vào tổng), rồi duyệt với min-heap kích thước n và sắp xếp giảm dần.',
      ],
      explain: `groupingBy + partitioningBy + teeing cho báo cáo theo ngày **một lượt duyệt**: groupingBy chia theo ngày, partitioningBy chia thành công/lỗi (luôn đủ hai key true/false, bên rỗng là 0), teeing gộp số đơn và tổng tiền. Vì {{teeing}} chỉ nhận hai collector, lớp trong gộp counting và summingLong thành cặp (count, sum); lớp ngoài dựng {{DayStats}}.\n\nTop-N ngày: vòng for duy trì min-heap kích thước n. Mỗi entry mới so với đỉnh heap (phần tử nhỏ nhất trong top-n hiện tại); nếu lớn hơn thì xoá đỉnh thêm entry mới. Cuối cùng sắp xếp heap (chỉ n phần tử) giảm dần. Khi N << n (top nhỏ so với số ngày), chi phí O(n log N) gần O(n), nhanh hơn stream sorted toàn bộ O(n log n).\n\nLỗi hay gặp: quên khởi tạo key false (khác partitioningBy không tự sinh); dùng double cho tiền gây sai số làm tròn; sorted().limit(N) trên dữ liệu lớn sắp xếp thừa; dùng stream() trong vòng lặp lồng trên danh sách nhỏ (chi phí dựng pipeline áp đảo).`,
    },
  ],
  check: [
    {
      q: '{{Collectors.teeing(counting(), summingLong(...), merge)}} tính gì trong một lượt duyệt?',
      options: ['Chỉ đếm phần tử', 'Đếm số phần tử và tổng giá trị, rồi gộp bằng merge', 'Sắp xếp rồi lấy phần tử lớn nhất', 'Chia thành hai nhóm đúng/sai'],
      answer: 1,
      explain: '{{teeing}} gửi cùng một phần tử cho hai collector (counting và summingLong) rồi gọi merge để gộp hai kết quả. Đếm là chỉ một phần của teeing; sắp xếp là sorted; chia đúng/sai là partitioningBy.'
    },
    {
      q: 'Điểm khác biệt hữu ích của {{partitioningBy}} so với {{groupingBy}} theo cùng một predicate?',
      options: ['Nhanh hơn', 'Chỉ chia được 3 nhóm', 'Luôn có cả key true và false trong map', 'Trả về List thay vì Map'],
      answer: 2,
      explain: '{{partitioningBy}} luôn chứa cả hai khóa Boolean; nhóm không có phần tử vẫn có giá trị downstream (0 với counting/summingLong), nên không cần getOrDefault. Nó chỉ chia được đúng 2 nhóm.'
    },
    {
      q: 'Vì sao vòng for + PriorityQueue tìm top-N nhanh hơn stream sorted() trên dữ liệu lớn?',
      options: ['Vòng for luôn nhanh hơn stream', 'Stream sorted sắp xếp toàn bộ O(n log n) chỉ để lấy N phần tử đầu, heap chỉ giữ N phần tử O(n log N)', 'PriorityQueue không cần comparator', 'Stream không thể dùng limit()'],
      answer: 1,
      explain: '{{stream().sorted(...).limit(N)}} sắp xếp hết n phần tử rồi cắt N phần tử đầu. Vòng for + min-heap kích thước N chỉ duy trì N phần tử lớn nhất, chi phí O(n log N) gần O(n) khi N << n, và không vật chất hoá toàn bộ danh sách đã sắp xếp.'
    },
    {
      q: 'Khi nào stream thường chậm hơn vòng for trên cùng dữ liệu?',
      options: ['Dữ liệu lớn gọi một lần', 'Dữ liệu nhỏ gọi liên tục trên đường nóng, chi phí dựng pipeline áp đảo phép tính', 'Dữ liệu nằm trong RAM', 'Chạy song song trên nhiều luồng'],
      answer: 1,
      explain: 'Với dữ liệu nhỏ gọi liên tục trên đường nóng, chi phí cố định dựng Stream/Spliterator/lambda/pipeline lớn hơn phép tính trên vài phần tử. Trên dữ liệu lớn gọi một lần, stream dễ đọc và hiệu năng chấp nhận được.'
    },
  ],
  related: ['modern-001', 'modern-027'],
  tags: ['Stream', 'Collectors', 'groupingBy', 'partitioningBy', 'teeing', 'PriorityQueue', 'top-N', 'hiệu suất'],
},
{
  id: 'lesson-modern-030',
  track: 'modern',
  order: 30,
  title: 'Kết quả phê duyệt chi phí nhiều cấp bằng sealed interface + record + switch pattern matching (Java 21), thay cho ném exception',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô hình hoá kết quả phê duyệt chi phí (đã duyệt / chờ cấp 1 / chờ cấp 2 / từ chối) bằng sealed interface + record, mỗi biến thể mang dữ liệu khác nhau',
    'Dùng switch expression pattern matching Java 21 để destructure từng biến thể, compiler kiểm tra exhaustive',
    'Dùng guard when (số tiền lớn cần duyệt cấp cao hơn) và xử lý null tường minh',
    'Phân biệt khi dùng Result (kết quả nghiệp vụ dự kiến) và exception (lỗi kỹ thuật bất thường)',
  ],
  body: `**Tóm tắt:** Khi phê duyệt phiếu chi, kết quả chỉ có một trong một số dạng xác định: đã duyệt, chờ cấp 1 (thiếu hồ sơ), chờ cấp 2 (vượt ngân sách phòng ban, cần giám đốc duyệt), hoặc từ chối (có lý do). Đây là "một trong vài dạng, mỗi dạng mang dữ liệu khác nhau" — mô hình bằng sealed interface + record + pattern matching switch (Java 21) thay cho chuỗi if-else hay ném exception. Compiler kiểm tra exhaustive: thêm biến thể mới mà quên xử lý ở switch là lỗi biên dịch, không rơi vào bug runtime. Bài này viết mô hình phê duyệt chi phí từng cấp, xử lý từng biến thể để xác định hành động kế tiếp (hoàn tất chi, yêu cầu bổ sung, trình giám đốc, gửi email từ chối), và không ném exception cho kết quả nghiệp vụ dự kiến.

### Vì sao kết quả phê duyệt không nên là exception
Exception dùng cho trường hợp bất ngờ, ngoài dự kiến (mất kết nối DB, file không tìm thấy, lỗi lập trình). Kết quả của quy trình phê duyệt — được duyệt hay bị từ chối — là kết quả dự kiến, có thể xảy ra thường xuyên. Ném exception cho "từ chối phiếu" thì bắt exception phải lăn qua nhiều tầng, người gọi dễ quên catch làm request crash, và mã khó đọc. Với sealed interface, hàm xử lý phiếu trả về ExpenseResult (kiểu đóng). Nếu dùng switch exhaustive thì người gọi buộc phải xử lý mọi biến thể; nếu dùng if-else thì phải tự kiểm tra từng biến thể, vì if-else không có kiểm tra exhaustiveness. Không có exception ẩn, không có crash ngầm.

### Mô hình bằng sealed interface và record
Khai báo hiérarchie đóng:

~~~java
sealed interface ExpenseResult permits Approved, PendingLevel1, PendingLevel2, Rejected {}

record Approved(long amountCents, String approvedBy, java.time.LocalDate approvedAt) implements ExpenseResult {}

record PendingLevel1(String missingDocument) implements ExpenseResult {}

record PendingLevel2(String approverName, long thresholdCents, long amountCents) implements ExpenseResult {}

record Rejected(List<String> reasons) implements ExpenseResult {}
~~~

- {{sealed interface ... permits ...}}: chỉ các loại liệt kê được phép implements. Compiler biết danh sách đóng.
- Mỗi biến thể là {{record}} bất biến, tự sinh equals/hashCode/toString, mang dữ liệu khác nhau: Approved có số tiền/người duyệt/ngày duyệt, PendingLevel1 có thiếu hồ sơ gì, PendingLevel2 có tên người duyệt cấp 2/ngưỡng phòng ban/số tiền, Rejected có danh sách lý do.
- Record là {{final}} mặc định, thỏa mãn quy tắc subtype của sealed phải là final/sealed/non-sealed.

### Switch expression pattern matching xử lý từng biến thể
Java 21 cho phép switch destructure record và kiểm tra exhaustive:

~~~java
String nextAction(ExpenseResult r) {
    return switch (r) {
        case Approved a when a.amountCents() >= 1_000_000_000L ->
            "DUYỆT QUẢN LÝ CAO CẤP: 1 tỷ cent, tức 10 tỷ đồng bởi " + a.approvedBy();
        case Approved a ->
            "HOÀN TẤT CHI: số tiền " + a.amountCents() + ", duyệt bởi " + a.approvedBy() + " vào " + a.approvedAt();
        case PendingLevel2 p when p.amountCents() >= p.thresholdCents() ->
            "TRÌNH GIÁM ĐỐC DUYỆT: số tiền " + p.amountCents() + " vượt ngân sách phòng ban " + p.thresholdCents() + ", cần " + p.approverName();
        case PendingLevel2 p ->
            "CHỜ TRƯỜNG PHÒNG DUYỆT: số tiền " + p.amountCents() + ", cần " + p.approverName() + " duyệt";
        case PendingLevel1 p ->
            "YÊU CẦU BỔ SUNG: " + p.missingDocument();
        case Rejected r ->
            "GỬI EMAIL TỪ CHOÍ: lý do " + String.join(", ", r.reasons());
    };
}
~~~

- {{case Approved a}} vừa kiểm tra kiểu vừa destructure field, không cần cast.
- Guard {{a.amountCents() >= 1_000_000_000L}} (1 tỷ cent, tức 10 tỷ đồng) thêm điều kiện: số lớn cần duyệt quản lý cao cấp. Nếu guard sai, Java xét nhánh {{Approved}} chung phía sau.
- Vì {{ExpenseResult}} sealed và các nhánh phủ hết 4 biến thể ({{
case Approved a}}, {{case PendingLevel2 p}}, {{case PendingLevel1 p}}, {{case Rejected r}}),
không cần {{default}}. Thêm biến thể mới vào {{permits}} thì mọi switch thiếu case lỗi biên dịch — compiler dẫn đường sửa.

### Guard when và null
Guard {{when}} gắn điều kiện boolean vào case, chỉ match khi đúng. Ví dụ tách nhỏ hơn:

~~~java
case PendingLevel2 p when p.amountCents() >= p.thresholdCents() -> "TRÌNH GIÁM ĐỐC DUYỆT";
case PendingLevel2 p -> "CHỜ TRƯỜNG PHÒNG DUYỆT";
~~~

- Thứ tự case quan trọng: case có guard (số lớn vượt ngân sách) phải ở trước case {{PendingLevel2}} chung, nếu không nhánh sau bị dominated (lỗi biên dịch).
- Nếu input có thể null, thêm {{case null -> "KHÔNG XÁC ĐỊNH"}} (Java 21) hoặc kiểm tra trước. Selector null không match case kiểu nào, ném {{NullPointerException}} nếu không có nhánh null. Trong bản Java 17 của bài tập, cùng kỷ luật đó viết thành {{if (r == null)}} ở dòng đầu tiên của chuỗi {{instanceof}}.

### Exhaustiveness: compiler là lưới an toàn
Khi team thêm biến thể {{ManualReview}} vào {{permits}}, mọi switch thiếu case {{ManualReview}} lỗi build ngay. Không giống if-else có nhánh {{else}} chung nuốt im lặng — đó là cách lỗi lẹn vào production. Đây là lợi ích lớn nhất của sealed so với enum (không gắn dữ liệu linh hoạt) và Visitor pattern (nhiều boilerplate).

### Ví dụ đời thực: phê duyệt chi phí tại công ty
Một công ty xử lý khoảng 3.000 phiếu chi/tháng. Cũ: service dùng chuỗi {{if (r instanceof Approved)}} ... {{else}} rải rác ở 4 module (tính phí, hiển thị, hoàn tiền, báo cáo). Thêm biến thể {{RequiresDirector}} vào module tính phí nhưng quên cập nhật module hoàn tiền → 1.200 phiếu bị gán nhánh else, hoàn tiền sai, đối soát lệch 200 triệu đồng trong 2 tuần. Sau refactor sang sealed + switch exhaustive: thêm {{RequiresDirector}} vào {{permits}}, 4 module đồng loạt lỗi build, dev phải bổ sung case. Sau khi deploy, số phiếu xử lý sai nhánh giảm về 0, thời gian thêm biến thể mới từ nửa ngày dò tay xuống 20 phút theo gợi ý compiler.

### Pitfall
- Đặt {{default}} trên switch của sealed type kín: tắt kiểm tra exhaustive, biến thể mới lọt vào default im lặng.
- Thứ tự case: pattern tổng quát đứng trước pattern cụ thể sẽ bị dominated (lỗi biên dịch).
- Quên {{case null}}: input null ném {{NullPointerException}} nếu selector có thể null.
- Sealed chỉ có giá trị khi mọi module biên dịch lại cùng nhau; ở ranh giới API/service khác vẫn cần xử lý giá trị lạ runtime.

### Liên hệ phỏng vấn
Interviewer hay hỏi: sealed interface là gì và permits làm gì; record và sealed khác nhau thế nào; switch pattern matching destructure ra sao; exhaustiveness đảm bảo gì và khi thêm biến thể mới thì sao; guard when dùng cho mục đích gì; case null xử lý thế nào; tại sao không đặt default trên sealed kín; khi nào dùng sealed và khi nào tránh; so sánh với enum, Visitor pattern, if-else. Bài tập dưới đây (biên dịch Java 17) bắt bạn viết method xử lý từng biến thể phê duyệt chi phí bằng instanceof pattern.`,
  exercises: [
    {
      title: 'Xử lý từng biến thể kết quả phê duyệt chi phí (guard số lớn và null)',
      prompt: 'Cho các record và sealed interface ExpenseResult đã khai báo sẵn trong starter (Approved, PendingLevel1, PendingLevel2, Rejected). Viết static String nextAction(ExpenseResult r) trả về hành động kế tiếp:\n- null: ném NullPointerException.\n- Approved và amountCents >= 1_000_000_000: "DUYỆT QUẢN LÝ CAO CẤP: số tiền " + amountCents + " bởi " + approvedBy.\n- Approved khác: "HOÀN TẤT CHI: số tiền " + amountCents + ", duyệt bởi " + approvedBy + " vào " + approvedAt.\n- PendingLevel2 và amountCents >= thresholdCents: "TRÌNH GIÁM ĐỐC DUYỆT: số tiền " + amountCents + ", vượt ngân sách phòng ban " + thresholdCents + ", cần " + approverName + " duyệt".\n- PendingLevel2 khác: "CHỜ TRƯỜNG PHÒNG DUYỆT: số tiền " + amountCents + ", cần " + approverName + " duyệt".\n- PendingLevel1: "YÊU CẦU BỔ SUNG: " + missingDocument.\n- Rejected: "GỬI EMAIL TỪ CHOÍ: lý do " + String.join(", ", reasons).\nDùng chuỗi instanceof pattern (Java 17), không dùng switch expression matching. Xử lý đầy đủ 4 biến thể và null. Không dùng default nuốt case trên sealed kín.',
      starter: `import java.util.List;
import java.time.LocalDate;

sealed interface ExpenseResult permits Approved, PendingLevel1, PendingLevel2, Rejected {}

record Approved(long amountCents, String approvedBy, LocalDate approvedAt) implements ExpenseResult {}

record PendingLevel1(String missingDocument) implements ExpenseResult {}

record PendingLevel2(String approverName, long thresholdCents, long amountCents) implements ExpenseResult {}

record Rejected(List<String> reasons) implements ExpenseResult {}

class ExpenseProcessor {
    static String nextAction(ExpenseResult r) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("approved qua 1 ty duyet quan ly cao cap", () -> {
            eq("DUYỆT QUẢN LÝ CAO CẤP: số tiền 1200000000 bởi Nguyễn Văn A",
                ExpenseProcessor.nextAction(new Approved(1_200_000_000L, "Nguyễn Văn A", java.time.LocalDate.of(2024, 3, 10))));
        });
        check("approved duoi 1 ty hoan tat chi", () -> {
            eq("HOÀN TẤT CHI: số tiền 500000000, duyệt bởi Trần Thị B vào 2024-03-10",
                ExpenseProcessor.nextAction(new Approved(500_000_000L, "Trần Thị B", java.time.LocalDate.of(2024, 3, 10))));
        });
        check("pending level 2 vuot ngan sach trinh giam doc", () -> {
            eq("TRÌNH GIÁM ĐỐC DUYỆT: số tiền 800000000, vượt ngân sách phòng ban 500000000, cần Lê Văn C duyệt",
                ExpenseProcessor.nextAction(new PendingLevel2("Lê Văn C", 500_000_000L, 800_000_000L)));
        });
        check("pending level 2 duoi ngan sach cho phong duyet", () -> {
            eq("CHỜ TRƯỜNG PHÒNG DUYỆT: số tiền 300000000, cần Lê Văn C duyệt",
                ExpenseProcessor.nextAction(new PendingLevel2("Lê Văn C", 500_000_000L, 300_000_000L)));
        });
        check("pending level 1 yeu cau bo sung", () -> {
            eq("YÊU CẦU BỔ SUNG: Hóa đơn điện",
                ExpenseProcessor.nextAction(new PendingLevel1("Hóa đơn điện")));
        });
        check("rejected gui email ly do", () -> {
            eq("GỬI EMAIL TỪ CHOÍ: lý do Không đủ chứng từ, Nội dung không rõ",
                ExpenseProcessor.nextAction(new Rejected(java.util.List.of("Không đủ chứng từ", "Nội dung không rõ"))));
        });
        check("null nem NullPointerException", () -> {
            try { ExpenseProcessor.nextAction(null); throw new AssertionError("mong doi NPE"); }
            catch (NullPointerException expected) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.List;
import java.time.LocalDate;

sealed interface ExpenseResult permits Approved, PendingLevel1, PendingLevel2, Rejected {}

record Approved(long amountCents, String approvedBy, LocalDate approvedAt) implements ExpenseResult {}

record PendingLevel1(String missingDocument) implements ExpenseResult {}

record PendingLevel2(String approverName, long thresholdCents, long amountCents) implements ExpenseResult {}

record Rejected(List<String> reasons) implements ExpenseResult {}

class ExpenseProcessor {
    static String nextAction(ExpenseResult r) {
        if (r == null) throw new NullPointerException("ExpenseResult không được null");
        if (r instanceof Approved a && a.amountCents() >= 1_000_000_000L) {
            return "DUYỆT QUẢN LÝ CAO CẤP: số tiền " + a.amountCents() + " bởi " + a.approvedBy();
        }
        if (r instanceof Approved a) {
            return "HOÀN TẤT CHI: số tiền " + a.amountCents() + ", duyệt bởi " + a.approvedBy() + " vào " + a.approvedAt();
        }
        if (r instanceof PendingLevel2 p && p.amountCents() >= p.thresholdCents()) {
            return "TRÌNH GIÁM ĐỐC DUYỆT: số tiền " + p.amountCents() + ", vượt ngân sách phòng ban " + p.thresholdCents() + ", cần " + p.approverName() + " duyệt";
        }
        if (r instanceof PendingLevel2 p) {
            return "CHỜ TRƯỜNG PHÒNG DUYỆT: số tiền " + p.amountCents() + ", cần " + p.approverName() + " duyệt";
        }
        if (r instanceof PendingLevel1 p) {
            return "YÊU CẦU BỔ SUNG: " + p.missingDocument();
        }
        if (r instanceof Rejected rej) {
            return "GỬI EMAIL TỪ CHOÍ: lý do " + String.join(", ", rej.reasons());
        }
        throw new AssertionError("Loại không được phép: " + r.getClass());
    }
}`,
      hints: [
        'Dòng đầu tiên của nextAction phải là kiểm tra null tường minh, vì instanceof với null luôn false nên null sẽ rơi thẳng xuống cuối hàm.',
        'Pattern matching cho biến đã khớp kiểu: viết if (r instanceof Approved a) rồi dùng ngay a.amountCents() mà không cần cast.',
        'Nhánh Approved có guard (số lớn vượt một tỷ) phải đặt trước nhánh Approved chung, nếu không bị dominated.',
      ],
      explain: `Chuỗi instanceof ở Java 17 mô phỏng đúng kỷ luật thứ tự của switch pattern Java 21: null tường minh ở đầu, từng biến thể hẹp được xét theo thứ tự, và chốt cuối ném AssertionError thay vì trả giá trị mặc định lặng lẽ. Điểm khác biệt đáng nhớ: với instanceof, null tự động trượt qua mọi nhánh; còn switch pattern selector null sẽ ném NullPointerException nếu thiếu case null. Nhờ vậy caller xử lý kết quả bằng dữ liệu thay vì try/catch, và không tốn stack trace cho kết quả nghiệp vụ dự kiến.

Lỗi hay gặp: quên kiểm tra null làm null rơi xuống AssertionError với thông báo sai bản chất; đặt nhánh Approved chung trước nhánh guard số lớn khiến nhánh guard không bao giờ tới được; và dùng switch expression (cần Java 21) trong khi bài compile Java 17.`,
    },
  ],
  check: [
    {
      q: 'Vì sao kết quả phê duyệt chi phí (duyệt/từ chối/chờ) không nên dùng ném exception?',
      options: [
        'Vì exception chạy nhanh hơn switch',
        'Vì đây là kết quả dự kiến, xảy ra thường xuyên; exception phải lăn qua nhiều tầng và dễ quên catch làm crash',
        'Vì exception không thể mang dữ liệu lý do từ chối',
        'Vì compiler không kiểm tra exception',
      ],
      answer: 1,
      explain: 'Kết quả duyệt/từ chối/chờ là dự kiến, xảy ra thường xuyên. Ném exception buộc call stack lăn qua nhiều tầng để bắt, người gọi dễ quên catch gây crash, và làm code khó đọc. Sealed interface trả kết quả rõ ràng, người gọi xử lý mọi biến thể một cách tường minh.',
    },
    {
      q: 'Với sealed interface + switch exhaustive, thêm biến thể mới vào permits thì điều gì xảy ra?',
      options: [
        'Chương trình vẫn chạy, biến thể mới rơi vào nhánh default',
        'Mọi switch thiếu case biến thể mới đều lỗi biên dịch, buộc cập nhật trước khi deploy',
        'Chỉ switch đầu tiên bị lỗi, các switch khác không ảnh hưởng',
        'Compiler tự thêm case cho biến thể mới',
      ],
      answer: 1,
      explain: 'Exhaustiveness nghĩa là compiler biết mọi subtype của sealed type. Thêm biến thể mới vào permits, mọi switch không có case cho nó (và không có default) sẽ lỗi biên dịch, nên lỗi được phát hiện sớm thay vì lẹn vào production.',
    },
    {
      q: 'Guard when trong switch pattern matching dùng để làm gì?',
      options: [
        'Bắt exception khi case không khớp',
        'Thêm điều kiện boolean vào case, chỉ match khi điều kiện đúng',
        'Thay thế case default',
        'Ép kiểu tự động cho record',
      ],
      answer: 1,
      explain: 'Guard when gắn một biểu thức boolean vào case; case chỉ match khi kiểu khớp và guard đúng. Ví dụ case PendingLevel2 p when amountCents >= thresholdCents chỉ xử lý phiếu vượt ngân sách phòng ban cần giám đốc.',
    },
    {
      q: 'Khi nào NÊN tránh dùng sealed interface?',
      options: [
        'Khi tập biến thể cố định do team kiểm soát',
        'Khi tập loại mở, plugin/bên thứ ba có thể thêm kiểu mới',
        'Khi nhiều tầng cần xử lý khác nhau',
        'Khi muốn compiler kiểm tra exhaustive',
      ],
      answer: 1,
      explain: 'Sealed chặn việc thêm subtype từ bên ngoài, nên không phù hợp khi domain mở cho plugin hoặc đối tác thứ ba thêm kiểu mới. Trong trường hợp đó hãy dùng interface thường (cân nhắc non-sealed nếu cần kiểm soát).',
    },
  ],
  related: ['modern-032'],
  tags: ['sealed', 'record', 'pattern matching', 'switch', 'exhaustive', 'Java 21', 'domain model'],
},
{
  id: 'lesson-modern-031',
  track: 'modern',
  order: 31,
  title: 'Hợp nhất báo cáo từ hai cổng thanh toán bằng Stream.concat, groupingBy + partitioningBy + teering, và khi stream chậm hơn vòng for',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hợp nhất hai luồng giao dịch từ cổng thanh toán A và B bằng Stream.concat, gán nhãn nguồn cho mỗi dòng',
    'Nhóm theo cổng và ngày bằng groupingBy, tính số giao dịch + tổng tiền trong một lượt bằng teering, không tạo danh sách trung gian',
    'Phân loại thành công/lỗi bằng partitioningBy (cả hai key luôn có mặt) và lồng vào groupingBy theo ngày',
    'Phân tích khi stream chậm hơn vòng for: nguồn chỉ đọc được một lần phải vật chất hoá nếu cần duyệt lại, chi phí pipeline dữ liệu nhỏ gọi lặp, boxing đối tượng Long',
  ],
  body: `**Tóm tắt:** Một hệ thống thanh toán nhận giao dịch từ hai cổng (cổng A và cổng B), mỗi cổng sinh ra một danh sách giao dịch riêng. Báo cáo cần hợp nhất hai nguồn, nhóm theo cổng và ngày, tính số giao dịch + tổng tiền, và phân loại thành công/lỗi. Stream.concat hợp nhất hai luồng thành một, groupingBy(cổng, ngày) với downstream teering tính hai chỉ số trong một lượt duyệt không tạo danh sách trung gian, partitioningBy(Tx::ok) luôn trả đủ hai key true/false. Nhưng stream không phải lúc nào cũng nhanh: nguồn chỉ đọc được một lần (nếu cần tính hai báo cáo khác nhau từ cùng nguồn thì phải vật chất hoá bằng toList), dữ liệu nhỏ gọi liên tục trên đường nóng tốn chi phí dựng pipeline, và Stream<Long> box mỗi số thành đối tượng. Bài này viết báo cáo thật từ hai cổng, rồi phân tích khi nào vòng for thắng stream.

### Hợp nhất hai cổng bằng Stream.concat
Mỗi giao dịch:

~~~java
record Tx(String gateway, java.time.LocalDate date, long amountCents, boolean ok) {}
record TxStats(long count, long totalCents) {}
~~~

Hai cổng cung cấp danh sách riêng:

~~~java
List<Tx> txsA = ...;   // cổng A
List<Tx> txsB = ...;   // cổng B
~~~

Stream.concat(txsA.stream(), txsB.stream()) ghép hai luồng thành một. Mỗi phần tử chỉ đi vào pipeline một lần; sau khi terminal operation (collect) xong, stream này đã cạn — không thể gọi collect thêm lần nữa trên cùng đối tượng Stream.

### Nhóm theo cổng và ngày, tính hai chỉ số một lượt
groupingBy(gateway, groupingBy(date, teering(...))):

~~~java
Map<String, Map<java.time.LocalDate, TxStats>> byGatewayAndDay = Stream.concat(txsA.stream(), txsB.stream())
    .collect(Collectors.groupingBy(
        Tx::gateway,
        Collectors.groupingBy(
            Tx::date,
            Collectors.teeing(
                Collectors.counting(),
                Collectors.summingLong(Tx::amountCents),
                (count, sum) -> new TxStats(count, sum)))));
~~~

- Cấp ngoài: groupingBy(gateway) gom giao dịch theo cổng.
- Cấp trong: groupingBy(date) gom tiếp theo ngày.
- Downstream cuối: teering(counting, summingLong) gộp số lượng và tổng tiền trên cùng một phần tử, một lượt duyệt, không tạo List trung gian cho mỗi nhóm (khác groupingBy(classifier) mặc định downstream toList).
- Kết quả: byGatewayAndDay.get("A").get(ngày) = TxStats của cổng A vào ngày đó.

### Phân loại thành công/lỗi bằng partitioningBy
partitioningBy luôn trả đủ hai key true và false:

~~~java
Map<java.time.LocalDate, Map<Boolean, TxStats>> byDayAndStatus = Stream.concat(txsA.stream(), txsB.stream())
    .collect(Collectors.groupingBy(
        Tx::date,
        Collectors.partitioningBy(Tx::ok,
            Collectors.teeing(
                Collectors.counting(),
                Collectors.summingLong(Tx::amountCents),
                (count, sum) -> new TxStats(count, sum)))));
~~~

byDayAndStatus.get(ngày).get(true) = thống kê thành công, .get(false) = thống kê lỗi. Mỗi ngày luôn đủ cả hai key, bên rỗng có count 0 và total 0 nhờ partitioningBy tự sinh. Mỗi phần tử chỉ qua classifier date một lần rồi rẽ vào partitioningBy.

### Vì sao stream chậm hơn vòng for: ba nguyên nhân
1. **Nguồn chỉ đọc được một lần**: Stream.concat tạo một Stream one-shot. Nếu bạn cần tính hai báo cáo khác nhau từ cùng dữ liệu (ví dụ báo cáo theo cổng và báo cáo theo ngày), stream đầu tiên đã cạn sau collect; phải gọi Stream.concat lại (đọc lại nguồn) hoặc vật chất hoá bằng .toList() rồi stream từ danh sách. Vật chất hoá tốn bộ nhớ O(n) và là chi phí stream không có khi vòng for chỉ duyệt mảng/list nhiều lần mà không tạo object trung gian.
2. **Dữ liệu nhỏ gọi liên tục trên đường nóng**: Mỗi lần gọi stream() dựng đối tượng Stream, Spliterator, lambda, pipeline. Với vài trăm giao dịch gọi hàng ngàn lần/giây, chi phí cố định này lớn hơn phần tính toán; vòng for trên mảng hoặc ArrayList tránh được việc này.
3. **Boxing đối tượng**: Tx.amountCents là primitive long, Collectors.summingLong nhận ToLongFunction không boxing giá trị. Nhưng nếu dữ liệu gốc là List<Long> (đã box) hay Stream<Long>, mỗi phần tử là đối tượng Long, và HashMap box key. Với mảng long[] + vòng for, không có đối tượng Long nào.

Vòng for một lượt với HashMap:

~~~java
List<Tx> allTx = Stream.concat(txsA.stream(), txsB.stream()).toList();
Map<String, long[]> tmp = new HashMap<>();
for (Tx t : allTx) {
    long[] acc = tmp.computeIfAbsent(t.gateway(), k -> new long[2]);
    acc[0] += 1;
    acc[1] += t.amountCents();
}
~~~

Trên batch nhỏ gọi lặp đi lặp lại, vòng for thường nhanh 2–5 lần so với stream vì không dựng pipeline và không cấp phát đối tượng trung gian. Trên dữ liệu lớn gọi một lần, stream với teering dễ đọc và hiệu năng chấp nhận được, sự khác biệt ít rõ rệt.

### Bảng quyết định stream hay vòng for

| Tình huống | Chọn | Lý do |
|---|---|---|
| Báo cáo một lần từ hai cổng, dữ liệu vừa tới lớn, cần đọc dễ | Stream.concat + groupingBy + teering | Chi phí pipeline không đáng kể, một lượt duyệt, không vật chất hoá trung gian |
| Cần tính hai báo cáo khác nhau từ cùng nguồn one-shot | Vật chất hoá bằng toList() rồi stream, hoặc tạo stream lại | Stream one-shot chỉ collect một lần |
| Hot loop: dữ liệu vài trăm phần tử gọi hàng ngàn lần mỗi giây | Vòng for trên mảng/list, biến primitive | Tránh chi phí dựng pipeline và boxing |
| Tính tổng tiền từ mảng long[] | Vòng for hoặc LongStream | Tránh boxing đối tượng Long |

### Ví dụ đời thực: đối soát hai cổng thanh toán
Hệ thống thẻ xử lý khoảng 2 triệu giao dịch/ngày từ hai cổng. Bản đầu gọi stream() hai lần trên cùng danh sách đã gộp (một lần báo cáo theo cổng, một lần theo ngày) và mỗi lần Stream.concat đọc lại nguồn từ DB — hai lượt truy vấn, CPU cao. Bản sau gọi Stream.concat một lần, vật chất hoá kết quả vào danh sách bằng toList(), rồi tính cả hai báo cáo từ danh sách đó. Thời gian giảm vì chỉ truy vấn DB một lần, và báo cáo vẫn giữ định dạng groupingBy + teering. Bài học: stream cho báo cáo vừa và dễ đọc, nhưng với nguồn one-shot cần biết khi nào phải vật chất hoá để không đọc lại nhiều lần.

### Pitfall
- Gọi collect hai lần trên cùng đối tượng Stream: ném IllegalStateException (stream has already been operated upon).
- Quên rằng Stream.concat one-shot: cần collect lại hoặc toList() nếu dùng dữ liệu nhiều báo cáo.
- groupingBy(classifier) mặc định tạo List mỗi nhóm; truyền teering làm downstream để không vật chất hoá.
- Dùng double cho tiền: sai số làm tròn; tiền thật dùng long xu hoặc BigDecimal.
- Stream<Long> trên đường nóng: mỗi phần tử là đối tượng, phử rác nhiều hơn; ưu tiên long[] hoặc LongStream.

### Liên hệ phỏng vấn
Interviewer hỏi: Stream.concat hợp nhất hai nguồn ra sao và nguồn one-shot đọc được bao nhiêu lần; groupingBy với downstream teering tính hai chỉ số một lượt như thế nào và lợi ích so với toList; partitioningBy trả đủ hai key hay không và so sánh với groupingBy boolean; lồng groupingBy + partitioningBy + teering trong một lượt viết ra sao; khi nào stream chậm hơn vòng for (ba lý do trên); Boxing chi phí thế nào và ưu tiên primitive nào; khi nào phải toList() trước khi tính nhiều báo cáo từ cùng nguồn. Bài tập 1 viết byGatewayAndDay bằng Stream.concat + groupingBy + teering; bài tập 2 viết vòng for tính tổng tiền từ mảng primitive trên đường nóng.`,
  exercises: [
    {
      title: 'Báo cáo theo cổng và ngày: Stream.concat + groupingBy + teering',
      prompt: 'Cho {{record Tx(String gateway, java.time.LocalDate date, long amountCents, boolean ok)}} và {{record TxStats(long count, long totalCents)}} đã khai báo sẵn. Viết static Map<String, Map<java.time.LocalDate, TxStats>> byGatewayAndDay(List<Tx> txsA, List<Tx> txsB):\n- Hợp nhất hai danh sách bằng {{Stream.concat}}.\n- Gom theo gateway (cấp ngoài) rồi theo date (cấp trong) bằng {{groupingBy}}.\n- Downstream cuối dùng {{teeing(counting, summingLong(Tx::amountCents), (count, sum) -> new TxStats(count, sum))}} để tính số lượng và tổng tiền trong một lượt.\n- Danh sách cả hai rỗng → map rỗng.\n- Không tạo danh sách trung gian cho mỗi nhóm.',
      starter: `import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

record Tx(String gateway, LocalDate date, long amountCents, boolean ok) {}
record TxStats(long count, long totalCents) {}

class MergedReport {
    static Map<String, Map<LocalDate, TxStats>> byGatewayAndDay(List<Tx> txsA, List<Tx> txsB) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Tx t(String g, int y, int m, int d, long amt, boolean ok) {
        return new Tx(g, java.time.LocalDate.of(y, m, d), amt, ok);
    }
    public static void main(String[] args) {
        check("ca hai danh sach rong tra map rong", () -> {
            eq(true, MergedReport.byGatewayAndDay(java.util.List.of(), java.util.List.of()).isEmpty());
        });
        check("mot giao dich cua cong A", () -> {
            Map<String, Map<java.time.LocalDate, TxStats>> r = MergedReport.byGatewayAndDay(java.util.List.of(t("A", 2024, 1, 5, 1000, true)), java.util.List.of());
            Map<java.time.LocalDate, TxStats> inner = r.get("A");
            eq(1, inner.size());
            TxStats s = inner.get(java.time.LocalDate.of(2024, 1, 5));
            eq(1L, s.count()); eq(1000L, s.totalCents());
        });
        check("mot giao dich cua cong B", () -> {
            Map<String, Map<java.time.LocalDate, TxStats>> r = MergedReport.byGatewayAndDay(java.util.List.of(), java.util.List.of(t("B", 2024, 1, 6, 2000, true)));
            eq(1, r.get("B").size());
            eq(2000L, r.get("B").get(java.time.LocalDate.of(2024, 1, 6)).totalCents());
        });
        check("nhieu giao dich cung cong cung ngay cong cong tien", () -> {
            Map<String, Map<java.time.LocalDate, TxStats>> r = MergedReport.byGatewayAndDay(java.util.List.of(
                t("A", 2024, 1, 5, 1000, true), t("A", 2024, 1, 5, 2500, false)), java.util.List.of());
            TxStats s = r.get("A").get(java.time.LocalDate.of(2024, 1, 5));
            eq(2L, s.count()); eq(3500L, s.totalCents());
        });
        check("hai cong ngay khac nhau", () -> {
            Map<String, Map<java.time.LocalDate, TxStats>> r = MergedReport.byGatewayAndDay(java.util.List.of(
                t("A", 2024, 1, 5, 1000, true)), java.util.List.of(
                t("A", 2024, 1, 6, 2000, true)));
            eq(2, r.get("A").size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

record Tx(String gateway, LocalDate date, long amountCents, boolean ok) {}
record TxStats(long count, long totalCents) {}

class MergedReport {
    static Map<String, Map<LocalDate, TxStats>> byGatewayAndDay(List<Tx> txsA, List<Tx> txsB) {
        return Stream.concat(txsA.stream(), txsB.stream())
            .collect(Collectors.groupingBy(
                Tx::gateway,
                Collectors.groupingBy(
                    Tx::date,
                    Collectors.teeing(
                        Collectors.counting(),
                        Collectors.summingLong(Tx::amountCents),
                        (count, sum) -> new TxStats(count, sum)))));
    }
}`,
      hints: [
        'Stream.concat(txsA.stream(), txsB.stream()) ghép hai nguồn thành một luồng chỉ duyệt một lần.',
        'Cấp ngoài groupingBy(gateway), cấp trong groupingBy(date), downstream cuối teering(counting, summingLong) không tạo List trung gian.',
        'Danh sách rỗng: Stream.concat trên hai danh sách rỗng cho stream rỗng, collect trả map rỗng.',
      ],
      explain: `Stream.concat ghép hai danh sách cổng thành một luồng; mỗi phần tử chỉ đi vào pipeline một lần. groupingBy(gateway) gom theo cổng, groupingBy(date) gom tiếp theo ngày, và teering(counting, summingLong) tính số lượng cộng tổng tiền trên cùng một phần tử — không tạo List trung gian cho mỗi nhóm, nên bộ nhớ O(số cổng × số ngày) thay vì O(số giao dịch).

Lỗi hay gặp: gọi collect hai lần trên cùng đối tượng Stream (ném IllegalStateException); dùng groupingBy(classifier) mặc định downstream toList tạo danh sách trung gian; và nhầm teering với toList.`,
    },
    {
      title: 'Tính tổng tiền từ mảng primitive bằng vòng for (đường nóng)',
      prompt: 'Viết static long totalCents(long[] amounts) trả về tổng tất cả phần tử, bằng **vòng for thuần**, không dùng Stream. Mảng rỗng trả 0. Tối ưu: biến cục bộ primitive long, không boxing, không tạo object phụ.',
      starter: `class HotPath {
    static long totalCents(long[] amounts) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("mang rong tra 0", () -> eq(0L, HotPath.totalCents(new long[]{})));
        check("mot phan tu", () -> eq(42L, HotPath.totalCents(new long[]{42})));
        check("nhieu phan tu", () -> eq(100L, HotPath.totalCents(new long[]{10, 20, 30, 40})));
        check("co so am", () -> eq(0L, HotPath.totalCents(new long[]{100, -50, -50})));
        check("mang lon duoc tinh dung", () -> {
            long[] big = new long[100_000];
            java.util.Arrays.setAll(big, i -> i + 1);
            long expected = 0;
            for (long v : big) expected += v;
            eq(expected, HotPath.totalCents(big));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class HotPath {
    static long totalCents(long[] amounts) {
        long sum = 0;
        for (long v : amounts) {
            sum += v;
        }
        return sum;
    }
}`,
      hints: [
        'Khoi tao sum = 0, duyet mang bang vong for, cong tung phan tu vao bien primitive long.',
        'Khong dung Stream: tranh chi phi dung pipeline va boxing doi tuong Long tren duong nong.',
        'Mang rong: vong for khong lap, sum gi nguyen 0.',
      ],
      explain: `Day la vi du duong nong no vong for thuan thang stream: mang long[] primitive, bien sum primitive, khong boxing doi tuong Long, khong doi tuong trung gian (Spliterator, Sink, lambda), va JIT toi uu vong lap (loop unrolling, SIMD). Voi mang lon goi lap di lap lai, chi phi dat biet khong co so voi stream phai dung pipeline moi lan goi.

Loi hay gap: dung Stream<Long> box moi phan tu thanh doi tuong Long; dung double cho tien gay sai so lam tron; va quen rang vong for tren mang rong tra 0 mot cach tu nhien.`,
    },
  ],
  check: [
    {
      q: 'Stream.concat(txsA.stream(), txsB.stream()) doc duoc moi nguon bao nhieu lan?',
      options: [
        'Nhieu lan, stream co the dung lai sau collect',
        'Dung mot lan cho moi nguon; sau terminal operation stream da can',
        'Hai lan, mot lan cho collect mot lan cho in',
        'Khong gioi han',
      ],
      answer: 1,
      explain: 'Stream tu Stream.concat la one-shot: moi nguon chi duoc duyet mot lan, va sau terminal operation (collect) stream da can. Muon tinh nhieu bao cao tu cung du lieu thi vat chat hoa bang toList() hoac tao stream lai.',
    },
    {
      q: 'partitioningBy(Tx::ok, teering(...)) khac groupingBy theo predicate o diem huu ich nao?',
      options: [
        'Nhanh hon',
        'Luon tra du key true va false, ben rong co count 0',
        'Chia duoc toi da 3 nhom',
        'Tra ve List',
      ],
      answer: 1,
      explain: 'partitioningBy luon chua ca hai khoa Boolean, nen nhom rong van co gia tri 0 voi counting/summingLong, khong can getOrDefault. No chi chia duoc dung 2 nhom.',
    },
    {
      q: 'Vi sao stream thuong chua hon vong for tren du lieu nho goi lien truoc duong nong?',
      options: [
        'Stream luon chay da luong',
        'Chi phi dung Stream, Spliterator, lambda, pipeline co dinh moi lan goi stream() ap dao phep tinh tren it phan tu',
        'Vong for khong duoc duoc mang',
        'JIT tat stream khi du lieu nho',
      ],
      answer: 1,
      explain: 'Moi lan goi stream() dung pipeline voi chi phi co dinh; voi viec tram phan tu goi hang ngàn lan moi giay, chi phi nay lon hon phep tinh thuc. Vong for tren mang/list khong dung gi.',
    },
    {
      q: 'Khi nao can toList() truoc khi tinh nhieu bao cao tu cung nguon Stream.concat?',
      options: [
        'Luon can toList()',
        'Khi nguon la one-shot va can nhieu terminal operation tren cung du lieu',
        'Chi khi du lieu lon',
        'Khong bao giờ can',
      ],
      answer: 1,
      explain: 'Stream one-shot chi collect mot lan. toList() vat chat hoa du lieu vao danh sach, roi co the stream() tu danh sach nhieu lan cho cac bao cao khac nhau; chi phi la bo nho O(n).',
    },
  ],
  related: ['modern-027'],
  tags: ['Stream', 'Collectors', 'groupingBy', 'partitioningBy', 'teeing', 'Stream.concat', 'hieu suat', 'vong for', 'Java 17'],
},
);
;