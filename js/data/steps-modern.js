// Màn chơi thật (AGENTS.md mục 19): steps cho track modern. Chỉ THÊM object vào push(...); id step-modern-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-modern-901',
  lesson: 'lesson-modern-001',
  heading: 'Stream chạy lazy: nguồn → trung gian → cuối cùng',
  type: 'predict',
  prompt: 'Đoán output của đoạn pipeline này.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> names = new ArrayList<>(List.of("Ann", "Bob", "Carol", "Dan"));\n    names.stream()\n        .filter(n -> { System.out.println("loc " + n); return n.length() > 4; })\n        .findFirst()\n        .ifPresent(n -> System.out.println("chon " + n));\n  }\n}',
  options: ['loc Ann, loc Bob, loc Carol, chon Carol', 'loc Ann, loc Bob, loc Carol, loc Dan, chon Carol', 'chon Carol', 'Ném IllegalStateException'],
  answer: 0,
  explain: '**Vì sao:** filter/map là trung gian nên chỉ đăng ký, chỉ findFirst là terminal nên chạy. Stream đi theo chiều dọc: Ann không khớp (độ dài 3), Bob không khớp, Carol khớp nên findFirst dừng ngay; Dan không bị duyệt, nên không có "loc Dan". ifPresent in "chon Carol" vì có giá trị. Phương án 2 sai vì findFirst short-circuit, không duyệt hết; "chon Carol" đơn độc sai vì các loc cũng in; "Ném IllegalStateException" sai vì stream chỉ dùng một lần và đúng một terminal op.'
},
{
  id: 'step-modern-902',
  lesson: 'lesson-modern-001',
  heading: 'Stateless vs stateful',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.stream.*;\npublic class Main {\n  static Stream<Integer> forever() {\n    return Stream.iterate(1, n -> n + 1);\n  }\n  public static void main(String[] args) {\n    System.out.println(forever().limit(5).sorted().findFirst().orElse(-1));\n  }\n}',
  options: ['5', '1', 'Ném exception', 'Không kết thúc'],
  answer: 1,
  explain: '**Vì sao:** sorted là stateful, phải nhận hết phần tử của nguồn trước khi trả phần tử đầu; nhưng limit(5) đặt trước giới hạn nguồn ở 5 phần tử (1,2,3,4,5) nên sorted có dữ liệu để xếp và findFirst trả 1. Phương án "5" sai vì sorted sắp tăng dần, không phải lấy phần tử cuối; "Ném exception" sai vì không có lỗi; "Không kết thúc" sai vì nếu bỏ limit(5) thì sorted trên nguồn vô hạn sẽ treo, đúng như cảnh báo của bài.'
},
{
  id: 'step-modern-903',
  lesson: 'lesson-modern-001',
  heading: 'Collectors: nhóm và tổng hợp',
  type: 'blank',
  prompt: 'Điền merge function để toMap không ném lỗi khi key trùng.',
  code: 'Map<String, BigDecimal> total = orders.stream()\n    .collect(Collectors.toMap(Order::customer, Order::amount, ___));',
  blanks: [['BigDecimal::add', '(old, newV) -> newV']],
  explain: '**Vì sao:** bản ba tham số của toMap nhận hàm merge (giá trị đã lưu, giá trị mới) và phải trả giá trị giữ lại; BigDecimal::add cộng hai số tiền nên tổng không mất. Bản hai tham số dùng mặc định ném IllegalStateException với key trùng. Cách khác là groupingBy nếu muốn giữ cả danh sách đơn thay vì một con số.'
},
{
  id: 'step-modern-904',
  lesson: 'lesson-modern-001',
  heading: 'Parallel stream: chỉ dùng khi đủ lớn',
  type: 'order',
  prompt: 'Sắp xếp lại các nguyên nhân khiến parallel stream hại hiệu năng.',
  lines: [
    'Tác vụ block: HTTP, DB, file, vì worker chờ không tính CPU',
    'Nguồn chia kém: LinkedList, Stream.iterate, stream đọc I/O',
    'Dữ liệu nhỏ: chi phí chia việc và gộp kết quả lớn hơn phần tiết kiệm',
    'Side-effect không thread-safe: forEach thêm vào ArrayList thường',
    'Cách dùng đúng: collect hoặc executor riêng có giới hạn, không dùng commonPool cho I/O'
  ],
  explain: 'Thứ tự đúng: nguồn tác động (block, chia kém, cỡ dữ liệu) rồi mới tới lỗi side-effect, cuối là cách khắc phục. Parallel chia nguồn qua Spliterator và chạy trên ForkJoinPool.commonPool; nếu worker đang block thì pool chung bị nghẽn và các parallel stream khác trong JVM cũng chậm. Với I/O phải dùng executor riêng hoặc virtual thread, và luôn giới hạn đồng thời xuống DB.'
},
{
  id: 'step-modern-905',
  lesson: 'lesson-modern-002',
  heading: 'Vì sao có Optional',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    String name = null;\n    String upper = Optional.ofNullable(name).map(String::toUpperCase).orElse("chua co");\n    System.out.println(upper);\n  }\n}',
  options: ['null', 'CHUA CO', 'chua co', 'Ném NullPointerException'],
  answer: 2,
  explain: '**Vì sao:** ofNullable(null) cho Optional.empty(), map bỏ qua hàm nên vẫn rỗng, orElse trả giá trị mặc định "chua co". Phương án "null" sai vì không bao giờ trả null từ method Optional; "Ném NullPointerException" sai vì củaNullable chấp nhận null (khác of); "CHUA CO" sai vì chữ hoa/thường khác nhau và không có bước toUpperCase trên giá trị rỗng.'
},
{
  id: 'step-modern-906',
  lesson: 'lesson-modern-002',
  heading: 'Cách tạo',
  type: 'blank',
  prompt: 'Điền method dùng được khi giá trị có thể null.',
  code: 'Optional<String> a = Optional.___(value);',
  blanks: [['ofNullable', 'ofNullable()']],
  explain: '**Vì sao:** ofNullable(null) trả Optional.empty() thay vì ném như of. of đòi giá trị không null và ném NullPointerException nếu không; empty() dùng khi biết chắc không có giá trị. Chọn theo nguồn dữ liệu: từ tham số/biến có thể null thì ofNullable, từ nơi đã kiểm tra thì of.'
},
{
  id: 'step-modern-907',
  lesson: 'lesson-modern-002',
  heading: 'Chuỗi xử lý (không dùng get())',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Optional<String> a = Optional.of("bob");\n    Optional<String> b = a.map(s -> null);\n    System.out.println(b.isPresent() + " " + b.orElse("empty"));\n  }\n}',
  options: ['true null', 'false empty', 'Ném NullPointerException', 'false null'],
  answer: 1,
  explain: '**Vì sao:** map của Optional biến kết quả null thành Optional.empty() (đây là điểm khác biệt với map trên giá trị thường), nên b rỗng và orElse trả "empty". Phương án "true null" sai vì map không giữ null; "Ném NullPointerException" sai vì Optional.map không ném; "false null" sai vì orElse trả giá trị mặc định, không phải null.'
},
{
  id: 'step-modern-908',
  lesson: 'lesson-modern-002',
  heading: 'flatMap: xử lý Optional lồng nhau',
  type: 'blank',
  prompt: 'Điền method để nối hai Optional thành một.',
  code: 'Optional<Address> addr = opt.___(Main::address);',
  blanks: [['flatMap', 'flatMap()']],
  explain: '**Vì sao:** hàm trả về Optional nên cần flatMap để không tạo Optional<Optional<Address>>; map sẽ lồng hộp. flatMap áp hàm khi có giá trị và trả thẳng Optional kết quả, hoặc rỗng nếu hàm rỗng. Đây chính là flatMap của Stream, chỉ khác nguồn là Optional.'
},
{
  id: 'step-modern-909',
  lesson: 'lesson-modern-002',
  heading: 'Không nên',
  type: 'tapline',
  prompt: 'Tìm dòng gây NoSuchElementException.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Optional<String> opt = Optional.empty();\n    String value = opt.get();\n    System.out.println(value);\n  }\n}',
  bad: [5],
  explain: '**Dòng 5 là dòng sai:** get() trên Optional rỗng ném NoSuchElementException: No value present, message không nói thiếu gì. Dùng orElseThrow(() -> new NotFoundException("không tìm thấy user " + id)) để có message nghiệp vụ, hoặc orElse/orElseGet nếu caller chấp nhận giá trị mặc định. isPresent() rồi get() chỉ là null-check viết dài hơn.'
},
{
  id: 'step-modern-910',
  lesson: 'lesson-modern-002',
  heading: 'orElse vs orElseGet',
  type: 'predict',
  prompt: 'Đoán output, bao gồm cả biến đếm lần gọi hàm mặc định.',
  code: 'import java.util.*;\npublic class Main {\n  static int dbCalls = 0;\n  static String load() { dbCalls++; return "db"; }\n  public static void main(String[] args) {\n    Optional<String> opt = Optional.of("cache");\n    System.out.println(opt.orElse(load()) + " " + dbCalls);\n  }\n}',
  options: ['db 0', 'cache 0', 'db 1', 'cache 1'],
  answer: 3,
  explain: '**Vì sao:** mọi đối số được tính trước khi orElse được gọi, nên load() chạy một lần dù Optional có giá trị, in "cache 1". orElseGet(() -> load()) sẽ in "cache 0" vì lambda chỉ gọi khi rỗng. Phương án "db 1" sai vì Optional không thay giá trị bên trong; "db 0" sai vì load vẫn bị gọi.'
},
{
  id: 'step-modern-911',
  lesson: 'lesson-modern-003',
  heading: '1. Record pattern: bóc component ngay trong case',
  type: 'blank',
  prompt: 'Điền kiểu trong mẫu instanceof để lấy biến pattern.',
  code: 'record Card(String last4, long amount) {}\n\npublic class Main {\n  static String describe(Object p) {\n    if (p instanceof ___ c) {\n      return c.last4() + " " + c.amount();\n    }\n    return "none";\n  }\n  public static void main(String[] args) {\n    System.out.println(describe(new Card("1234", 900)));\n  }\n}',
  blanks: [['Card', 'Card']],
  explain: '**Vì sao:** instanceof pattern (Java 16) gán c là Card sau khi ép kiểu an toàn, nên không cần cast. Record pattern (Java 21) mạnh hơn ở chỗ bóc luôn component: case Card(String last4, long amount). Ở Java 17 vẫn dùng c.last4()/c.amount() như code trên; đây là bản "Java 17" của record pattern.'
},
{
  id: 'step-modern-912',
  lesson: 'lesson-modern-003',
  heading: '2. Guard when: điều kiện phụ cho một nhánh',
  type: 'order',
  prompt: 'Sắp xếp lại cách một switch có guard chọn nhánh.',
  lines: [
    'Kiểm tra p thuộc Card',
    'Kiểm tra guard c.amount() > 1000000',
    'Guard sai: bỏ qua nhánh này và thử nhánh Card kế tiếp',
    'Nhánh không guard nhận mọi Card còn lại và trả giá trị thường'
  ],
  explain: 'Thứ tự đúng: khớp kiểu trước, rồi đánh giá guard; guard sai không chọn nhánh mà đi tiếp tìm nhánh khác. Guard không phá exhaustive, nhưng compiler không suy luận guard phủ hết, nên mỗi kiểu phải có một nhánh không guard làm đáy. Nếu mọi nhánh của một kiểu đều có guard, switch bị coi là thiếu và báo lỗi biên dịch.'
},
{
  id: 'step-modern-913',
  lesson: 'lesson-modern-003',
  heading: '3. Exhaustiveness và cách compiler báo lỗi khi thêm subtype',
  type: 'order',
  prompt: 'Sắp xếp lại trình tự khi thêm một subtype mới vào sealed interface.',
  lines: [
    'Giữ sealed interface và liệt kê permits các subtype trực tiếp',
    'Switch pattern trên kiểu đó không có default',
    'Biên dịch: báo lỗi vì còn subtype mới chưa được phủ',
    'Thêm nhánh case cho subtype mới rồi biên dịch lại và chạy'
  ],
  explain: 'Thứ tự đúng: khai báo sealed/permits, viết switch đủ nhánh, biên dịch để thấy lỗi, rồi thêm nhánh. Với sealed, compiler biết chính xác tập subtype nên báo "the switch expression does not cover all possible input values" thay vì im lặng rơi vào else. Nếu có default, lợi ích này mất vì default nuốt subtype mới.'
},
{
  id: 'step-modern-914',
  lesson: 'lesson-modern-003',
  heading: '4. Java 17 làm được gì, Java 21 thêm gì',
  type: 'blank',
  prompt: 'Điền type con trực tiếp vào permits.',
  code: 'sealed interface Payment permits Card, ___ {}\nrecord Card(String last4, long amount) implements Payment {}\nrecord Transfer(String bank, long amount) implements Payment {}',
  blanks: [['Transfer', 'Transfer']],
  explain: '**Vì sao:** permits liệt kê các subtype trực tiếp được phép; Card và Transfer là hai record implements Payment nên phải liệt kê. Java 17 đã có sealed và record, chỉ thiếu switch pattern/record pattern/guard (Java 21, JEP 440/441). Bài tập biên dịch Java 17 nên dùng instanceof pattern và truy cập component bằng getter.'
},
{
  id: 'step-modern-915',
  lesson: 'lesson-modern-004',
  heading: 'Sơ đồ compose: andThen vs compose',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.function.Function;\npublic class Main {\n  public static void main(String[] args) {\n    Function<Integer, Integer> plus1 = n -> n + 1;\n    Function<Integer, Integer> times2 = n -> n * 2;\n    System.out.println(plus1.andThen(times2).apply(3) + " " + plus1.compose(times2).apply(3));\n  }\n}',
  options: ['7 8', '6 6', '8 7', '8 14'],
  answer: 2,
  explain: '**Vì sao:** andThen chạy n -> n+1 trước rồi *2: (3+1)*2 = 8; compose chạy n*2 trước rồi +1: 3*2+1 = 7. Phương án "7 8" đảo hai hàm; "6 6" sai vì cộng/trừ nhầm; "8 14" sai vì compose không nhân thêm 2 lần. Mẹo: andThen đọc "f rồi g", compose giống toán học f(g(x)) nên g chạy trước.'
},
{
  id: 'step-modern-916',
  lesson: 'lesson-modern-004',
  heading: 'Functional interface',
  type: 'blank',
  prompt: 'Điền kiểu trả về của phương thức trừu tượng duy nhất.',
  code: '@FunctionalInterface\ninterface Check<T> {\n    ___ (T t);\n}',
  blanks: [['boolean', 'Boolean']],
  explain: '**Vì sao:** functional interface là interface có đúng một phương thức trừu tượng (SAM); Check chỉ có test(T) nên lambda n -> n % 2 == 0 gán được. Default, static và method trùng Object không tính. @FunctionalInterface là tuỳ chọn nhưng giúp compiler báo lỗi khi thêm SAM thứ hai. java.util.function có Predicate, Function, Consumer, Supplier và bản primitive để tránh boxing.'
},
{
  id: 'step-modern-917',
  lesson: 'lesson-modern-004',
  heading: 'Method reference: 4 dạng',
  type: 'order',
  prompt: 'Sắp xếp lại bốn dạng method reference theo bảng của bài.',
  lines: [
    'Class::staticMethod: Objects::isNull tương đương x -> Objects.isNull(x)',
    'Class::instanceMethod: String::isEmpty tương đương s -> s.isEmpty()',
    'object::instanceMethod: this::validate tương đương x -> this.validate(x)',
    'Class::new: ArrayList::new tương đương () -> new ArrayList<>()'
  ],
  explain: 'Thứ tự đúng: static, instance trên lớp (tham số đầu là receiver), instance trên object (đã bám object), rồi constructor. Method reference chỉ rút gọn lambda gọi đúng một method; receiver của dạng object được lấy ngay khi tạo reference, nên nếu object null thì ném NPE tại dòng đó thay vì khi gọi.'
},
{
  id: 'step-modern-918',
  lesson: 'lesson-modern-004',
  heading: 'Pitfall',
  type: 'tapline',
  prompt: 'Tìm dòng gây NullPointerException ngay khi tạo method reference.',
  code: 'import java.util.function.Supplier;\npublic class Main {\n  public static void main(String[] args) {\n    StringBuilder sb = null;\n    Supplier<Integer> s = sb::length;\n    System.out.println(s.get());\n  }\n}',
  bad: [5],
  explain: '**Dòng 5 là dòng sai:** method reference bám sb và kiểm tra receiver ngay tại thời điểm đánh giá biểu diễn, nên sb null ném NPE tại dòng 5, không phải khi gọi s.get(). Lambda () -> sb.length() chỉ ném khi được gọi. Cùng lỗi này với lambda bắt biến cục bộ không effectively final: lambda chỉ đọc giá trị tại chỗ tạo nên không được gán lại.'
},
{
  id: 'step-modern-919',
  lesson: 'lesson-modern-004',
  heading: 'Comparator: sắp xếp và ghép điều kiện',
  type: 'predict',
  prompt: 'Đoán thứ tự in ra.',
  code: 'import java.util.*;\npublic class Main {\n  record Item(String name, int price) {}\n  public static void main(String[] args) {\n    List<Item> items = new ArrayList<>(List.of(new Item("a", 100), new Item("b", 200), new Item("c", 100)));\n    items.sort(Comparator.comparingInt(Item::price).reversed().thenComparing(Item::name));\n    for (Item i : items) System.out.print(i.name() + " ");\n  }\n}',
  options: ['b c a', 'a b c', 'c b a', 'b a c'],
  answer: 3,
  explain: '**Vì sao:** comparingInt(price).reversed() làm giảm dần theo giá: b (200) trước, rồi a và c đều 100; thenComparing(name) xếp hai bản ghi bằng giá theo tên tăng dần nên a trước c. Kết quả "b a c". Phương án "b c a" sai vì thenComparing đặt sau reversed nhưng vẫn là tie-breaker đúng theo tên, không đảo; "a b c" và "c b a" sai vì không giảm theo giá.'
},
{
  id: 'step-modern-920',
  lesson: 'lesson-modern-005',
  heading: 'Instant, LocalDate, ZonedDateTime',
  type: 'predict',
  prompt: 'Đoán output sau khi quy đổi sang múi giờ Việt Nam.',
  code: 'import java.time.*;\npublic class Main {\n  public static void main(String[] args) {\n    Instant instant = Instant.parse("2024-03-01T00:30:00Z");\n    ZonedDateTime vn = instant.atZone(ZoneId.of("Asia/Ho_Chi_Minh"));\n    System.out.println(vn.toLocalDate() + " " + vn.toLocalTime());\n  }\n}',
options: ['2024-03-01 00:30', '2024-03-01 07:30', '2024-03-02 07:30', 'Ném DateTimeException'],
  answer: 1,
  explain: '**Vì sao:** Instant là thời điểm UTC; atZone(Asia/Ho_Chi_Minh) đổi cùng mốc thời gian sang UTC+7, nên 00:30Z thành 07:30 cùng ngày. Phương án "00:30" sai vì vẫn là UTC chưa quy đổi; "2024-03-02 07:30" sai vì thêm một ngày không đúng; "Ném DateTimeException" sai vì zone và instant hợp lệ.'
},
{
  id: 'step-modern-921',
  lesson: 'lesson-modern-005',
  heading: 'DateTime formatter',
  type: 'blank',
  prompt: 'Điền method gắn múi giờ trước khi parse chuỗi không có múi giờ.',
  code: 'ZonedDateTime parsed = ZonedDateTime.parse("30/12/2024 17:00", fmt.___(ZoneId.of("Asia/Ho_Chi_Minh")));',
  blanks: [['withZone', 'withZone(ZoneId)']],
  explain: '**Vì sao:** chuỗi "30/12/2024 17:00" không chứa múi giờ, nên parse trực tiếp ra LocalDateTime rồi mới với zone; với ZonedDateTime.parse cần formatter đã có zone qua withZone, nếu không ném DateTimeParseException. DateTimeFormatter bất biến và thread-safe, nên khai báo static final dùng chung được; SimpleDateFormat cũ thì không.'
},
{
  id: 'step-modern-922',
  lesson: 'lesson-modern-005',
  heading: 'Bẫy kinh điển khi format',
  type: 'predict',
  prompt: 'Đoán output với mẫu YYYY (năm theo tuần).',
  code: 'import java.time.*;\nimport java.time.format.DateTimeFormatter;\npublic class Main {\n  public static void main(String[] args) {\n    ZonedDateTime z = Instant.parse("2024-12-30T10:00:00Z").atZone(ZoneId.of("Asia/Ho_Chi_Minh"));\n    DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/YYYY HH:mm");\n    System.out.println(z.format(fmt));\n  }\n}',
  options: ['30/12/2024 17:00', '31/12/2024 17:00', '30/12/2024 10:00', '30/12/2025 17:00'],
  answer: 3,
  explain: '**Vì sao:** YYYY là week-based year (năm theo tuần), không phải năm lịch; 30/12/2024 nằm ở tuần 1 của 2025 nên in ra 2025, giờ vẫn 17:00 sau khi quy đổi UTC+7. Phương án "30/12/2024 17:00" sai vì dùng YYYY; "31/12" sai vì không thêm ngày; "10:00" sai vì chưa quy đổi múi giờ. Luôn dùng yyyy hoặc uuuu.'
},
{
  id: 'step-modern-923',
  lesson: 'lesson-modern-005',
  heading: 'Cut-off ngân hàng',
  type: 'predict',
  prompt: 'Đoán ngày giá trị sau quy tắc 16:00 giờ VN và bỏ cuối tuần.',
  code: 'import java.time.*;\npublic class Main {\n  public static void main(String[] args) {\n    ZonedDateTime txn = LocalDateTime.of(2024, 12, 28, 16, 30)\n        .atZone(ZoneId.of("Asia/Ho_Chi_Minh"));\n    LocalDate day = txn.toLocalDate().plusDays(1);\n    while (day.getDayOfWeek() == DayOfWeek.SATURDAY || day.getDayOfWeek() == DayOfWeek.SUNDAY) {\n      day = day.plusDays(1);\n    }\n    System.out.println(day);\n  }\n}',
  options: ['2024-12-29', '2024-12-31', '2024-12-30', '2025-01-01'],
  answer: 2,
  explain: '**Vì sao:** giao dịch 28/12/2024 16:30 giờ VN sau cut-off 16:00 nên sang ngày hôm nay 29/12; 29/12 là Chủ Nhật nên cộng thêm 1 → 30/12/2024 (Thứ Hai). Phương án "29/12" sai vì bỏ cuối tuần; "31/12" và "01/01" sai vì không nhảy đúng bậc. Trong thực tế còn phải trừ ngày lễ từ bảng lịch nghỉ; code này chỉ xử lý cuối tuần như bài mô tả.'
},
{
  id: 'step-modern-924',
  lesson: 'lesson-modern-005',
  heading: 'Đừng gọi now() trực tiếp trong logic nghiệp vụ',
  type: 'blank',
  prompt: 'Điền nguồn đồng hồ được inject để test được thời gian.',
  code: 'import java.time.*;\n\npublic class Main {\n  static final Clock CLOCK = Clock.fixed(Instant.parse("2024-03-01T00:00:00Z"), ZoneId.of("UTC"));\n\n  static Instant now() {\n    return Instant.now(___);\n  }\n\n  public static void main(String[] args) {\n    System.out.println(now());\n  }\n}',
  blanks: [['CLOCK', 'clock']],
  explain: '**Vì sao:** Instant.now(clock) dùng Clock đã cho, nên với Clock.fixed kết quả luôn là 2024-03-01T00:00:00Z và test không phụ thuộc thời gian thật. Instant.now() dùng đồng hồ hệ thống (luôn UTC), còn LocalDate.now()/LocalDateTime.now() dùng múi giờ mặc định của máy, dễ khác nhau giữa dev và production. Nhận thời điểm làm tham số hoặc inject Clock là hai cách đúng.'
},
{
  id: 'step-modern-925',
  lesson: 'lesson-modern-006',
  heading: 'Collector thực chất là gì (vì sao không cộng dồn vào biến ngoài)',
  type: 'blank',
  prompt: 'Điền characteristics của collector trả về list ngay (không cần finisher).',
  code: 'Collector<String, ?, List<String>> c = Collector.of(\n    () -> new ArrayList<String>(),\n    (list, item) -> list.add(item),\n    (left, right) -> { left.addAll(right); return left; },\n    list -> list,\n    ___\n);',
  blanks: [['Collector.Characteristics.IDENTITY_FINISH', 'IDENTITY_FINISH']],
  explain: '**Vì sao:** IDENTITY_FINISH nói finisher trả về container nguyên trạng, nên stream có thể bỏ bước finisher và dùng container làm kết quả; với toList thì container là ArrayList và kết quả là list. Collector gồm supplier (tạo container mỗi luồng), accumulator (thêm phần tử), combiner (gộp hai container), finisher (biến container thành kết quả) và characteristics. Nhờ container riêng từng luồng rồi gộp, collect an toàn cả parallel mà không cần lock; cộng dồn vào biến ngoài thì không.'
},
{
  id: 'step-modern-926',
  lesson: 'lesson-modern-006',
  heading: 'groupingBy và downstream collector',
  type: 'blank',
  prompt: 'Điền downstream collector để đếm số phần tử mỗi nhóm.',
  code: 'Map<String, Long> soDon = orders.stream()\n    .collect(Collectors.groupingBy(Order::customerId, ___));',
  blanks: [['Collectors.counting()', 'counting()']],
  explain: '**Vì sao:** groupingBy(classifier, downstream) dùng downstream để quyết định giá trị của mỗi key; counting() đếm phần tử và trả Long. Bản một tham số mặc định downstream là toList (Map<K, List<T>>). Các downstream khác: summingLong, averagingDouble, mapping, filtering, maxBy, reducing, toCollection, joining, và groupingBy lồng. groupingByConcurrent dùng cho parallel khi cần an toàn.'
},
{
  id: 'step-modern-927',
  lesson: 'lesson-modern-006',
  heading: 'Thứ tự map: HashMap, LinkedHashMap hay TreeMap',
  type: 'order',
  prompt: 'Sắp xếp lại cách chọn map để báo cáo có thứ tự.',
  lines: [
    'Dùng groupingBy(f, TreeMap::new, downstream) để key tăng dần',
    'Dùng LinkedHashMap khi muốn thứ tự chèn do bạn kiểm soát',
    'Nếu cần thứ tự theo giá trị: gom xong, sắp entry rồi đổ vào LinkedHashMap mới',
    'Không dùng HashMap khi báo cáo in ra theo thứ tự'
  ],
  explain: 'Thứ tự đúng: chọn map theo yêu cầu (key tăng dần, thứ tự chèn, hay thứ tự theo giá trị) rồi mới gom. groupingBy mặc định HashMap, thứ tự duyệt không được đảm bảo và có thể đổi khi resize. TreeMap sắp key theo comparator, chi phí O(log n) mỗi chèn; muốn xếp theo doanh thu phải gom xong rồi sắp entry và dựng lại LinkedHashMap, vì mapFactory chỉ chạy trước khi có dữ liệu.'
},
{
  id: 'step-modern-928',
  lesson: 'lesson-modern-006',
  heading: 'toMap và IllegalStateException khi key trùng',
  type: 'tapline',
  prompt: 'Tìm dòng gây IllegalStateException vì key trùng.',
  code: 'import java.math.BigDecimal;\nimport java.util.*;\nimport java.util.stream.*;\npublic class Main {\n  record Order(String customer, BigDecimal amount) {}\n  public static void main(String[] args) {\n    List<Order> orders = List.of(\n        new Order("KH001", new BigDecimal("10")),\n        new Order("KH001", new BigDecimal("20")));\n    Map<String, BigDecimal> total = orders.stream()\n        .collect(Collectors.toMap(Order::customer, Order::amount));\n    System.out.println(total.get("KH001"));\n  }\n}',
  bad: [11],
  explain: '**Dòng 11 là dòng sai:** toMap hai tham số coi mỗi key như map.put và gặp key trùng thì ném IllegalStateException: Duplicate key KH001, nên chương trình không in gì. Sửa bằng ba tham số với merge BigDecimal::add, hoặc dùng groupingBy(Order::customer) nếu muốn giữ cả danh sách. Lưu ý toMap cũng ném NullPointerException khi value null (Map.merge không nhận null), nên lọc trước hoặc đổi sang groupingBy.'
},
{
  id: 'step-modern-929',
  lesson: 'lesson-modern-006',
  heading: 'partitioningBy: hai nhóm luôn tồn tại',
  type: 'blank',
  prompt: 'Điền downstream collector cho partitioningBy.',
  code: 'Map<Boolean, Long> t = orders.stream()\n    .collect(Collectors.partitioningBy(o -> o.amount().compareTo(new BigDecimal("1000")) > 0,\n        ___));',
  blanks: [['Collectors.counting()', 'counting()']],
  explain: '**Vì sao:** partitioningBy(predicate) luôn có cả khóa true và false; nhóm rỗng vẫn có danh sách rỗng, nên không cần getOrDefault. Downstream quyết định giá trị mỗi nhóm; counting() cho Long. Khác groupingBy thuần predicate: key Boolean có thể thiếu, còn partitioningBy có đủ hai. Chỉ chia được hai nhóm; ba nhóm trở lên phải dùng groupingBy với hàm phân lớp.'
},
{
  id: 'step-modern-930',
  lesson: 'lesson-modern-006',
  heading: 'teeing: hai thống kê trong một lượt duyệt',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.*;\nimport java.util.stream.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> nums = List.of(1, 2, 3, 4, 5);\n    String r = nums.stream().collect(Collectors.teeing(\n        Collectors.summingInt(Integer::intValue),\n        Collectors.averagingInt(Integer::intValue),\n        (sum, avg) -> sum + ":" + avg));\n    System.out.println(r);\n  }\n}',
  options: ['15 3.0', '15:3.0', '5 3.0', 'Ném IllegalArgumentException'],
  answer: 1,
  explain: '**Vì sao:** teeing gửi cùng stream cho hai collector rồi gộp bằng merger: summingInt cho 15, averagingInt cho 3.0, merger nối thành "15:3.0". Duyệt một lần thay vì hai vòng. Phương án "15 3.0" sai vì merger dùng dấu hai chấm; "5 3.0" sai vì 5 là số phần tử chứ không phải tổng; "Ném IllegalArgumentException" sai vì hai collector nhận cùng nguồn và loại trừ nhau không ở đây.'
},
{
  id: 'step-modern-931',
  lesson: 'lesson-modern-007',
  heading: 'Kiến trúc Fan-out: phát động 3 nguồn cùng lúc, chờ hết',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của một fan-out 3 nguồn.',
  lines: [
    'Xác định ba client gọi độc lập, không cần dữ liệu của nhau',
    'Phát động cả ba task trên executor I/O riêng, không chờ từng cái',
    'Gắn orTimeout và exceptionally cho từng nhánh để luôn có giá trị',
    'Dùng allOf để chờ cả ba xong, rồi join từng kết quả và gộp thành page'
  ],
  explain: 'Thứ tự đúng: xác định độc lập (nếu có phụ thuộc thì dùng thenCompose, không fan-out), phát động song song, chuẩn hoá lỗi/timeout từng nhánh, rồi allOf và join. allOf trả CompletableFuture<Void> nên phải giữ danh sách future để đọc giá trị. Nếu join trong vòng lặp quá sớm thì thành tuần tự; phải phát động hết trước khi chờ.'
},
{
  id: 'step-modern-932',
  lesson: 'lesson-modern-007',
  heading: 'Bài toán: 3 lần gọi, mỗi lần 200 ms',
  type: 'predict',
  prompt: 'Chọn mô tả đúng thời gian phản hồi.',
  options: [
    'Tuần tự: khoảng 600 ms; fan-out: khoảng 200 ms, bằng lần chậm nhất',
    'Tuần tự: khoảng 200 ms; fan-out: khoảng 600 ms',
    'Cả hai đều khoảng 600 ms vì phải chờ đủ ba cuộc gọi',
    'Cả hai đều khoảng 200 ms vì gọi song song'
  ],
  answer: 0,
  explain: '**Vì sao:** ba lần gọi độc lập, tuần tự cộng dồn 200+200+200 = 600 ms; phát động cùng lúc thì chờ cả ba, thời gian bằng nhánh chậm nhất 200 ms. Phương án "Tuần tự: khoảng 200 ms" đảo hai chế độ; phương án "Cả hai đều khoảng 600 ms" sai vì có thể chạy song song; phương án "Cả hai đều khoảng 200 ms" sai vì tuần tự vẫn 600 ms. Nếu nhánh có phụ thuộc (cần id của lần trước) thì không fan-out được, phải dùng thenCompose và thời gian sẽ cộng lại.'
},
{
  id: 'step-modern-933',
  lesson: 'lesson-modern-007',
  heading: 'CompletableFuture là gì, đọc từ gốc',
  type: 'blank',
  prompt: 'Điền executor phải truyền để tránh commonPool.',
  code: 'import java.util.concurrent.*;\n\npublic class Main {\n  static ExecutorService io = Executors.newFixedThreadPool(8);\n\n  public static void main(String[] args) {\n    var f = CompletableFuture.supplyAsync(() -> 21 * 2, ___);\n    System.out.println(f.join());\n  }\n}',
  blanks: [['io', 'io']],
  explain: '**Vì sao:** supplyAsync(task, executor) chạy task trên executor đã cho; không truyền thì dùng ForkJoinPool.commonPool, pool nhỏ (khoảng số CPU trừ một) và dùng chung cho toàn JVM, kể cả parallel stream. Gọi I/O chặn trên commonPool có thể nghẽn mọi việc khác. Truyền pool riêng có đặt tên thread để đọc jstack dễ; với I/O nên chọn cỡ theo tài nguyên phía sau, không theo số CPU.'
},
{
  id: 'step-modern-934',
  lesson: 'lesson-modern-007',
  heading: 'Fan-out rồi chờ: allOf',
  type: 'blank',
  prompt: 'Điền static method của CompletableFuture để chờ cả ba.',
  code: 'CompletableFuture<Void> done = CompletableFuture.___(a, b, c);',
  blanks: [['allOf', 'CompletableFuture.allOf']],
  explain: '**Vì sao:** allOf(a, b, c) trả CompletableFuture<Void>, chỉ báo đã xong tất cả, không chứa giá trị; phải giữ a, b, c rồi join từng cái sau allOf hoàn thành. Khi đó join ở bước sau không chặn vì mọi future đã xong. Nếu một nhánh lỗi, allOf hoàn thành với lỗi đó; vì vậy đã chuẩn hoá từng nhánh bằng exceptionally trước khi allOf.'
},
{
  id: 'step-modern-935',
  lesson: 'lesson-modern-007',
  heading: 'Timeout: orTimeout và completeOnTimeout (Java 9+)',
  type: 'tapline',
  prompt: 'Tìm dòng cho rằng timeout đã dừng công việc bên dưới.',
  code: 'import java.util.concurrent.*;\npublic class Main {\n  public static void main(String[] args) throws Exception {\n    CompletableFuture<String> f = CompletableFuture.supplyAsync(() -> {\n      try { Thread.sleep(1000); } catch (InterruptedException e) { }\n      return "done";\n    });\n    f.orTimeout(200, TimeUnit.MILLISECONDS);\n    try {\n      System.out.println(f.join());\n    } catch (RuntimeException e) {\n      System.out.println("timeout: " + e.getCause().getClass().getSimpleName());\n    }\n  }\n}',
  bad: [8],
  explain: '**Dòng 8 là dòng sai về hiểu biết:** orTimeout chỉ hoàn thành future bằng TimeoutException, không dừng lambda 1000 ms; join ném TimeoutException nhưng HTTP/thread vẫn chạy và chiếm tài nguyên. Muốn dừng thật phải đặt connect/read timeout ở tầng HTTP client (hoặc Future.cancel(true) trên task đã submit), vì CompletableFuture.cancel không interrupt công việc đang chạy. completeOnTimeout("N/A", ...) thì trả giá trị mặc định nhưng cũng không dừng work.'
},
{
  id: 'step-modern-936',
  lesson: 'lesson-modern-007',
  heading: 'Fallback từng nhánh trước khi gộp',
  type: 'predict',
  prompt: 'Đoán output.',
  code: 'import java.util.concurrent.*;\npublic class Main {\n  public static void main(String[] args) {\n    CompletableFuture<Integer> ok = CompletableFuture.completedFuture(10);\n    CompletableFuture<Integer> bad = new CompletableFuture<>();\n    bad.completeExceptionally(new IllegalStateException("boom"));\n    CompletableFuture<Integer> safe = bad.exceptionally(ex -> -1);\n    System.out.println(ok.join() + safe.join());\n  }\n}',
  options: ['0', '9', 'Ném IllegalStateException', '-1 10'],
  answer: 1,
  explain: '**Vì sao:** exceptionally biến future lỗi thành giá trị thay thế -1, nên safe.join() trả -1 và tổng là 9; lỗi không lan ra ngoài. Nếu thiếu exceptionally, allOf hoặc join sẽ ném CompletionException (bọc lỗi gốc). Phương án "0" sai vì không cộng; "Ném IllegalStateException" sai vì đã xử lý lỗi; "-1 10" sai vì chỉ in một tổng, và thứ tự trong code là ok trước.'
},
{
  id: 'step-modern-937',
  lesson: 'lesson-modern-008',
  heading: 'Vì sao không ném exception',
  type: 'order',
  prompt: 'Sắp xếp lại tiêu chí chọn exception hay Result.',
  lines: [
    'Lỗi bất thường: I/O hỏng, bug, điều kiện không thể xảy ra -> ném exception',
    'Lỗi nghiệp vụ caller phải xử lý: sai PIN, số dư không đủ -> trả Result',
    'Caller dùng pattern matching trên sealed Result, không catch',
    'Log/monitor vẫn dùng exception cho lỗi hạ tầng, có stack trace'
  ],
  explain: 'Thứ tự đúng: phân loại lỗi (bất thường so với nghiệp vụ), chọn cơ chế cho từng loại, cho caller xử lý khai báo, rồi giữ exception cho hạ tầng khi cần stack trace. Exception tốn chi phí tạo stack trace và dễ bị bỏ qua nếu không catch; Result làm phép thử rõ trong kiểu và sealed giúp compiler kiểm tra đủ nhánh. Đừng lạm dụng Result cho mọi thứ, vì code dài dòng và mất stack trace.'
},
{
  id: 'step-modern-938',
  lesson: 'lesson-modern-008',
  heading: 'Sealed Result',
  type: 'blank',
  prompt: 'Điền hai con type con trong permits.',
  code: 'sealed interface Result<T, E> permits ___ {}\nrecord Ok<T, E>(T value) implements Result<T, E> {}\nrecord Err<T, E>(E error) implements Result<T, E> {}',
  blanks: [['Ok, Err', 'Ok,Err']],
  explain: '**Vì sao:** sealed interface chỉ cho phép các type con liệt kê trong permits; Ok và Err là hai record implements Result nên phải liệt kê. Caller dùng switch pattern trên Result và compiler kiểm tra exhaustive; thêm subtype mới mà không cập nhật permits hay switch sẽ lỗi biên dịch. Err chứa lỗi có thể đọc được (mã, message) thay vì ném và mất stack trace.'
},
{
  id: 'step-modern-939',
  lesson: 'lesson-modern-008',
  heading: 'Khi nào dùng cái nào',
  type: 'predict',
  prompt: 'Đoán output khi hàm ném exception và caller catch.',
  code: 'public class Main {\n  static int balance(int balance, int amount) {\n    if (amount > balance) throw new IllegalArgumentException("so du khong du");\n    return balance - amount;\n  }\n  public static void main(String[] args) {\n    try {\n      System.out.println(balance(100, 150));\n    } catch (IllegalArgumentException e) {\n      System.out.println("ERR");\n    }\n  }\n}',
  options: ['-50', 'Ném unhandled', '0', 'ERR'],
  answer: 3,
  explain: '**Vì sao:** 150 > 100 nên hàm ném IllegalArgumentException, catch in "ERR" và chương trình kết thúc bình thường. Phương án "-50" sai vì không cho phép số dư âm (nếu cho, kết quả sẽ -50); "Ném unhandled" sai vì có catch; "0" sai vì không có phép trừ khi lỗi. Nếu đổi sang Result, caller không cần try/catch mà vẫn phải xử lý nhánh Err — đó là điểm khác biệt chính.'
},
{
  id: 'step-modern-940',
  lesson: 'lesson-modern-008',
  heading: 'Pitfall',
  type: 'tapline',
  prompt: 'Tìm dòng default che mất subtype mới.',
  code: 'enum Level { LOW, HIGH }\n\npublic class Main {\n  static String name(Level l) {\n    return switch (l) {\n      case LOW -> "low";\n      default -> "other";\n    };\n  }\n  public static void main(String[] args) {\n    System.out.println(name(Level.HIGH));\n  }\n}',
  bad: [7],
  explain: '**Dòng 7 là dòng sai về thiết kế:** default nuốt mọi giá trị không khớp, nên khi thêm LEVEL MEDIUM, name vẫn in "other" mà không lỗi. Với enum/sealed, hãy viết đủ nhánh và bỏ default để biên dịch báo thiếu nhánh; chỉ dùng default cho nhóm true "khác" thật sự có thể xảy ra. Kết quả trong ví dụ hiện tại là "other", nhưng sau khi thêm MEDIUM nó sẽ sai âm thầm.'
}
);