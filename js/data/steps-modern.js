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
},
{
  id: 'step-modern-941',
  lesson: 'lesson-modern-009',
  heading: 'Đo',
  type: 'predict',
  prompt: 'Bạn đo một phép tính 1 triệu vòng for và thấy lần đầu 12 ms, lần sau 0.4 ms. Vì sao không nên tin con số 12 ms?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    long start = System.nanoTime();\n    long sum = 0;\n    for (int i = 0; i < 1_000_000; i++) sum += i;\n    long ms = (System.nanoTime() - start) / 1_000_000;\n    System.out.println(sum + " " + ms);\n  }\n}',
  options: ['JIT vừa biên dịch và nạp lớp, chưa ổn định', 'máy yếu hơn ở lần đo đầu', 'dùng System.nanoTime sai', 'không in được ra màn hình'],
  answer: 0,
  explain: '**Vì sao:** JIT (Just-In-Time compiler) là trình biên dịch chạy ngay khi chương trình chạy, không phải biên dịch trước. Lần đầu gồm nạp lớp, phân bổ, biên dịch bản C1 (nhanh, tối ưu ít) rồi có thể C2 (tối ưu nhiều) khi code đã nóng; tất cả này nằm trong thời gian đo. 12 ms là thời gian "đóng gói" gồm cả việc tối ưu, không phải thời gian thuật toán ổn định; 0.4 ms là bản đã ổn định. nanoTime là đồng hồ monotonic (tăng một chiều, không nhảy theo giờ hệ thống), dùng đúng để đo thời lượng, nhưng một phép đo duy nhất không đủ: cần warm-up nhiều iteration rồi measurement nhiều iteration, tốt nhất dùng JMH (Java Microbenchmark Harness). Phương án 2 sai vì cùng máy và cùng code; 3 sai vì nanoTime đúng chỗ; 4 sai vì chương trình in bình thường.'
},
{
  id: 'step-modern-942',
  lesson: 'lesson-modern-009',
  heading: 'Ví dụ benchmark chi tiết',
  type: 'order',
  prompt: 'Sắp xếp lại các bước viết một benchmark JMH đáng tin.',
  lines: [
    'Chạy warm-up nhiều iteration rồi measurement nhiều iteration, forks nhiều',
    'Gắn @Benchmark trên method cần đo và chọn @BenchmarkMode(Mode.AverageTime)',
    'Chạy trên JVM ổn định, dữ liệu production-like và so nhiều bản implement',
    'Ghi class benchmark với @State(Scope.Thread) khi method dùng trạng thái theo luồng',
    'Dùng Blackhole hoặc trả về kết quả để JIT không coi kết quả là dead code'
  ],
  explain: 'Thứ tự đúng: khai báo class và trạng thái, gắn annotation benchmark, chống dead code, cấu hình iteration/fork, rồi chạy môi trường ổn định và so sánh. JMH là bộ công cụ microbenchmark của OpenJDK; @Benchmark đánh dấu method sẽ được đo, @BenchmarkMode(Mode.AverageTime) lấy thời gian trung bình mỗi lần gọi (Mode.Throughput lấy số lần gọi trên đơn vị thời gian), @OutputTimeUnit chọn đơn vị. @State(Scope.Thread) tạo một bản trạng thái riêng cho mỗi worker, tránh hai luồng dùng chung biến không an toàn; Scope.Benchmark dùng chung khi cần cố ý chia sẻ. Warm-up để JIT tiến tới trạng thái ổn định, measurement là các lần đo được báo cáo, forks chạy nhiều JVM riêng để giảm ảnh hưởng lẫn giữa các lần chạy. Blackhole (hoặc trả giá trị) làm JIT không xoá bỏ việc tính vì thấy kết quả được dùng; nếu không, dead code elimination có thể "đo" một vòng for rỗng và cho kết quả giả. Không đo bằng nanoTime trong main: thiếu warm-up, JIT có thể thay đổi code giữa các lần, và máy có thể đang làm việc khác.'
},
{
  id: 'step-modern-943',
  lesson: 'lesson-modern-009',
  heading: 'Boxing và primitive',
  type: 'blank',
  prompt: 'Điền method chuyển Stream<Integer> sang primitive int để sum không boxing.',
  code: 'import java.util.List;\n\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> nums = List.of(1, 2, 3, 4, 5);\n    int total = nums.stream().___(Integer::intValue).sum();\n    System.out.println(total);\n  }\n}',
  blanks: [['mapToInt', 'mapToInt']],
  explain: '**Vì sao:** mapToInt nhận một hàm chuyển mỗi phần tử sang int và trả về IntStream, là luồng primitive kiểu int. sum() trên IntStream cộng số nguyên primitive, không tạo Integer cho từng kết quả. Nếu dùng map, kết quả là Stream<Integer> (vẫn box) và Stream<Integer> không có sum() trực tiếp; bạn phải mapToLong/reduce và mỗi bước có thể unbox-add-box lại. Boxing là đóng gói một giá trị primitive int thành đối tượng Integer để nó có thể nằm trong collection/stream generic; ngược lại unbox là lấy int ra. Lưu ý trung thực: List.of(1,2,3) đã tạo Integer khi xây list, nên lợi ích chính là không box lại trong pipeline và không giữ Stream<Integer>; với int[] thì vòng for là tốt hơn vì không có source box nào cả. Với số lớn dùng mapToLong/LongStream, với số thực dùng mapToDouble/DoubleStream để tránh mất chính xác.'
},
{
  id: 'step-modern-944',
  lesson: 'lesson-modern-009',
  heading: 'Parallel stream overhead',
  type: 'tapline',
  prompt: 'Tìm dòng gây mất dữ liệu khi chạy parallel: kết quả data.size() có thể nhỏ hơn 1.000.000.',
  code: 'import java.util.*;\nimport java.util.stream.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> data = new ArrayList<>();\n    IntStream.range(0, 1_000_000).parallel().forEach(i -> data.add(i));\n    System.out.println(data.size());\n  }\n}',
  bad: [7],
  explain: '**Dòng 7 là nguồn lỗi:** parallel() chia nguồn thành nhiều chunk và chạy trên ForkJoinPool.commonPool (pool dùng chung cho JVM), trong khi mỗi chunk gọi data.add(i) lên cùng một ArrayList. ArrayList không thread-safe: nó không có lock, và add có thể ghi vào index trùng hoặc đọc mảng đang mở rộng, nên có thể mất phần tử hoặc lỗi ArrayIndexOutOfBoundsException; vì vậy size() thường nhỏ hơn 1.000.000. Ngoài ra mỗi i vẫn bị box thành Integer, và side-effect trong lambda không an toàn khi parallel. Cách đúng: dùng collector an toàn (ví dụ groupingBy/teeing hoặc toList), một container thread-safe phù hợp, hoặc vòng for đơn luồng nếu chỉ cần tập hợp; với I/O phải dùng executor riêng/virtual thread, không dùng commonPool. commonPool cũng bị chiếm bởi CompletableFuture.supplyAsync không truyền executor, nên một tác vụ block có thể làm chậm cả parallel stream khác trong JVM.'
},
{
  id: 'step-modern-945',
  lesson: 'lesson-modern-010',
  heading: 'Xử lý null an toàn',
  type: 'tapline',
  prompt: 'Chạm vào các dòng gây lỗi khi khách hàng không tồn tại.',
  code: 'record Order(String name) {}\n\nclass OrderService {\n  static Order find(String id) { return null; }\n\n  static String name(Order o) { return o.name(); }\n\n  public static void main(String[] args) {\n    Order o = find("X1");\n    System.out.println(name(o));\n  }\n}',
  bad: [4, 10],
  explain: '**Dòng 4** trả null cho "không tìm thấy", nhưng kiểu Order không có cách nào phân biệt "không có" với "có nhưng null" (Order không null); mọi người gọi sau đều phải tự kiểm tra. **Dòng 10** truyền o null vào name, rồi dòng 6 gọi o.name() trên null và ném NullPointerException. Cách tốt: trả Optional<Order> (Optional là bao bì nói có/không có giá trị, không phải khoá chung cho mọi null) hoặc Result/CheckResult để mô hình hóa lỗi nghiệp vụ, và caller xử lý tường minh. Nếu API buộc trả null, hãy ghi rõ trong tài liệu và kiểm tra ngay đầu phương thức; nhưng với truy vấn, Optional/Result rõ ràng hơn. Lưu ý Optional không nên dùng làm field/parameter của entity vì tăng phức tạp và gây khó serialize; nó dùng tốt ở tầng trả về "có hoặc không". Với switch pattern Java 21, case null xử lý null của chính giá trị đang switch, không thay thế được việc kiểm tra object con là null.'
},
{
  id: 'step-modern-946',
  lesson: 'lesson-modern-010',
  heading: 'flatMap trên sealed Result (nối pipeline có thể fail)',
  type: 'blank',
  prompt: 'Điền method nối hai bước: bước sau nhận giá trị của bước trước và trả Result mới.',
  code: 'var r = validate(input)\n    .___(v -> checkBalance(v))\n    .___(v -> transfer(v));',
  blanks: [['flatMap', 'flatMap'], ['flatMap', 'flatMap']],
  explain: '**Vì sao:** flatMap nhận một hàm trả lại Result và "phẳng" một cấp: nếu bước trước là Ok(value) thì gọi hàm và dùng Result trả về; nếu là Err thì truyền lỗi ngang và bỏ qua các bước sau (short-circuit). Nếu dùng map mà hàm trả Result, bạn sẽ có Result<Result<Order, AppError>, AppError> (một Result lồng trong Result), khó đọc và khó trích giá trị; flatMap trả về Result phẳng. Điểm cần nhớ: map biến giá trị, flatMap nối bước có thể fail; cả hai đều giữ kiểu Err và không ném exception cho lỗi nghiệp vụ. Trong bài, validate/checkBalance/transfer trả cùng một kiểu AppError nên chuỗi thành công; nếu mỗi bước có loại lỗi khác, phải chọn kiểu cha hoặc chuyển đổi lỗi. Nếu bước không phụ thuộc bước trước, có thể dùng hai phép toán độc lập/combine thay vì nối tuần tự.'
},
{
  id: 'step-modern-947',
  lesson: 'lesson-modern-010',
  heading: 'Ví dụ đời thực: API chuyển tiền nội bộ',
  type: 'predict',
  prompt: 'Đoán output khi lỗi là Transient("DB quá tải", true).',
  code: 'sealed interface TransferError permits Transient, Conflict {}\nrecord Transient(String cause, boolean retryable) implements TransferError {}\nrecord Conflict(String message, long version) implements TransferError {}\n\npublic class Main {\n  static int status(TransferError e) {\n    if (e instanceof Transient t && t.retryable()) return 503;\n    if (e instanceof Transient t) return 500;\n    if (e instanceof Conflict c) return 409;\n    return 500;\n  }\n\n  public static void main(String[] args) {\n    System.out.println(status(new Transient("DB quá tải", true)));\n  }\n}',
  options: ['500', '409', 'Ném NullPointerException', '503'],
  answer: 3,
  explain: '**Vì sao:** instanceof pattern (Java 16) kiểm tra kiểu và gán t là Transient; vế sau {{t.retryable()}} đúng nên trả 503. 503 Service Unavailable là mã hợp lý cho lỗi tạm thời có thể thử lại, và API thật nên kèm header Retry-After; 500 là lỗi máy chủ không thử lại, 409 Conflict cho xung đột phiên bản, không áp dụng cho Transient. Không NullPointerException vì e không null và instanceof trả false thay vì ném khi null (nhưng nếu e null thì đây là lỗi thiết kế: nên chặn null ở tầng service). Phương án 500 sai vì nhánh retryable được kiểm tra trước; 409 sai vì e không Conflict; NPE sai vì không có phép gọi trên null. Lưu ý biến pattern t chỉ có phạm vi trong biểu thức instanceof, không dùng được ngoài nó; và thứ tự nhánh quan trọng: nhánh rộng hơn phải sau nhánh hẹp.'
},
{
  id: 'step-modern-948',
  lesson: 'lesson-modern-011',
  heading: 'reducing: ba biến thể, chọn đúng cho an toàn',
  type: 'blank',
  prompt: 'Điền tên overload reduce ba tham số để tổng tiền an toàn cho danh sách rỗng.',
  code: 'import java.math.BigDecimal;\nimport java.util.List;\nimport java.util.stream.Collectors;\n\npublic class Main {\n  public static void main(String[] args) {\n    List<Order> orders = List.of();\n    BigDecimal total = orders.stream().collect(\n        Collectors.___(BigDecimal.ZERO, Order::amount, BigDecimal::add));\n    System.out.println(total);\n  }\n}',
  blanks: [['reducing', 'reducing']],
  explain: '**Vì sao:** bản ba tham số của Collectors.reducing là reducing(U identity, Function<T,U> mapper, BinaryOperator<U> operator): nó ánh xạ mỗi Order sang BigDecimal bằng Order::amount rồi gộp bằng BigDecimal::add, bắt đầu từ identity BigDecimal.ZERO, và trả về BigDecimal (không Optional) khi dùng kèm collect. Stream rỗng trả identity, nên tổng bằng 0 và không cần orElse. Một tham số reduce(BinaryOperator) trả Optional<T> (cần orElse/orElseGet), hai tham số reduce(identity, operator) trả U nhưng không ánh xạ T sang U; nếu bạn còn là Stream<Order> thì hai tham số không khớp kiểu tiền. Với tiền luôn dùng BigDecimal, không double (double lỗi thời gian thủng và không đúng với đồng). Identity phải là phần tử trung tính của phép gộp: ZERO cho cộng, 1 cho nhân. Lỗi hay gặp: dùng double, dùng reducing 1 tham số rồi unbox Optional có thể NPE, hoặc identity không trung tính khiến kết quả sai.'
},
{
  id: 'step-modern-949',
  lesson: 'lesson-modern-011',
  heading: 'Khi nào chọn cái nào (checklist thực tế)',
  type: 'predict',
  prompt: 'Bạn phải tính tổng 10 triệu long trong mảng primitive và gọi hàm này 1 triệu lần/giây. Bản nào phù hợp nhất?',
  options: ['Stream<Long> với mapToLong', 'parallelStream() trên ArrayList<Long>', 'Vòng for trên long[] với biến long sum', 'collect(Collectors.toList()) rồi sum'],
  answer: 2,
  explain: '**Vì sao:** đây là hot path (gọi rất thường xuyên, phụ thuộc độ trễ/throughput) với dữ liệu primitive và chỉ một phép cộng đơn giản. Vòng for trên long[] không boxing, không tạo Spliterator/Sink/lambda, biến sum nằm trong register, JIT có thể unroll vòng và vectorize (SIMD) để xử lý nhiều phần tử mỗi lệnh. Stream<Long>/mapToLong vẫn box từng int/long thành object khi nguồn là ArrayList<Long> và có overhead pipeline; parallelStream thêm chi phí chia/gộp và dùng commonPool, trên dữ liệu đã object còn tệ hơn; collect(toList) cấp phát O(n) và làm mất lợi ích luồng. Đo bằng JMH/profiler trên dữ liệu production-like để chắc chắn, vì CPU/JVM có thể đổi kết quả; nếu logic phức tạp hoặc cần báo cáo nhiều nhóm thì stream có thể vẫn hợp lý dù chậm hơn một chút.'
},
{
  id: 'step-modern-950',
  lesson: 'lesson-modern-011',
  heading: 'Ví dụ đời thực: xử lý 50 triệu sự kiện/ngày',
  type: 'tapline',
  prompt: 'Tìm dòng dùng nguồn I/O block trên commonPool trong đường ingest 50 triệu sự kiện/ngày.',
  code: 'import java.util.*;\nimport java.util.stream.*;\n\npublic class Main {\n  static class Event { String id; Event(String id) { this.id = id; } }\n  static class Cache { void enrich(Event e) { } }\n  static final Cache cache = new Cache();\n  static List<Event> loadEvents() { return List.of(); }\n\n  public static void main(String[] args) {\n    List<Event> events = loadEvents();\n    events.parallelStream().forEach(e -> cache.enrich(e));\n    System.out.println("done " + events.size());\n  }\n}',
  bad: [12],
  explain: '**Dòng 12** chạy parallelStream cho tác vụ enrich gọi cache (I/O/block). Parallel stream chia việc trên ForkJoinPool.commonPool, mặc định gần bằng số CPU trừ một; nếu vài worker bị block khi chờ cache/network, pool hết thread có sẵn và các tác vụ khác (kể cả parallel stream và CompletableFuture không có executor riêng) bị chậm hoặc treo. Với I/O phải dùng virtual thread (Java 21) hoặc executor riêng có giới hạn, batch, và có timeout; parallel stream chỉ hợp với thao tác CPU-bound độc lập, nguồn chia tốt, không block. Code Java 17 không có virtual thread, nên dùng executor riêng/Thread pool giới hạn; nếu chạy Java 21, virtual thread phù hợp hơn cho I/O nhiều. Ngoài ra forEach side-effect trên danh sách/events cần chắc an toàn và thứ tự không đảm bảo.'
},
{
  id: 'step-modern-951',
  lesson: 'lesson-modern-012',
  heading: 'Vì sao không ném exception cho lỗi nghiệp vụ',
  type: 'predict',
  prompt: 'Bạn kiểm tra 50.000 đơn/ngày và ném exception cho từng đơn hết hàng. Vì sao cách này tệ hơn trả Result?',
  code: 'class Order { String sku; int qty; Order(String s, int q) { sku = s; qty = q; } }\nclass Stock { boolean has(String sku) { return !sku.equals("B"); } }\nclass OutOfStockException extends RuntimeException { OutOfStockException(String s) { super(s); } }\npublic class Main {\n  public static void main(String[] args) {\n    Order[] orders = { new Order("A", 1), new Order("B", 5) };\n    Stock stock = new Stock();\n    for (Order o : orders) {\n      if (!stock.has(o.sku)) throw new OutOfStockException(o.sku);\n    }\n  }\n}',
  options: ['Exception nhanh hơn vì không cần trả về', 'Mỗi lỗi nghiệp vụ tạo stack trace và dừng vòng lặp, nên chỉ thấy lỗi đầu', 'Hết hàng là lỗi kỹ thuật không thể dự đoán', 'Ném exception không tốn tài nguyên'],
  answer: 1,
  explain: '**Vì sao:** khi ném exception, JVM ghi lại stack trace (toàn bộ chuỗi gọi hàm) và dọn dẹp frame cho đến khi có catch; chi phí này không nhỏ và tăng theo số lỗi. Ngoài ra exception phá vỡ luồng điều khiển: vòng for dừng ở đơn đầu tiên trừ nơi nào có catch và tiếp tục, nên thường client chỉ thấy một lỗi và các đơn sau chưa được kiểm tra. Result/CheckResult là giá trị trả về: bạn duyệt hết các đơn, gom mọi lý do từ chối (OutOfStock với sku, requested, available) và trả một lần, nên UX tốt hơn và đo lường được bao nhiêu đơn lỗi. Exception vẫn đúng cho bất thường thật: I/O lỗi, DB timeout, bug — những thứ caller không "xử lý nghiệp vụ" mà nên lỗi hệ thống, log/alert. Phương án 1 sai vì exception chậm hơn, không nhanh; 3 sai vì hết hàng là lỗi nghiệp vụ dự đoán được; 4 sai vì exception tốn tài nguyên.'
},
{
  id: 'step-modern-952',
  lesson: 'lesson-modern-012',
  heading: 'Sealed hierarchy: CheckResult cho kiểm tra đơn hàng',
  type: 'blank',
  prompt: 'Điền subtype trực tiếp còn thiếu vào permits.',
  code: 'sealed interface CheckResult permits Accepted, ___ {}\nrecord Accepted(Order order) implements CheckResult {}\nrecord Rejected(RejectReason reason) implements CheckResult {}',
  blanks: [['Rejected', 'Rejected']],
  explain: '**Vì sao:** sealed liệt kê các subtype trực tiếp được phép implements; Accepted và Rejected là hai record implement CheckResult nên phải liệt kê. Sealed có từ Java 17, chỉ áp dụng cho class/interface/record, và danh sách permits phải khai báo rõ (hoặc cùng package/module với chế độ không liệt kê). Lợi ích: compiler biết toàn bộ subtype, nên switch pattern exhaustive báo lỗi nếu thiếu nhánh, và thêm subtype mới sẽ chỉ ra mọi chỗ cần cập nhật. RejectReason cũng sealed với OutOfStock, Duplicate, Invalid, nên có thể rẽ nhánh theo từng lý do và mang component có cấu trúc (sku, requested, available) thay vì chỉ chuỗi. Record tự sinh accessor, equals, hashCode, toString; không cần boilerplate. Lỗi hay gặp: quên permits (mất exhaustiveness), để class không-sealed lọt vào, hoặc dùng default trong switch làm mất lợi ích này.'
},
{
  id: 'step-modern-953',
  lesson: 'lesson-modern-012',
  heading: 'Ví dụ đời thực: kiểm tra tồn kho 50.000 đơn/ngày',
  type: 'tapline',
  prompt: 'Tìm dòng khiến batch chỉ báo một lỗi và dừng kiểm tra các đơn còn lại.',
  code: 'import java.util.*;\n\npublic class Main {\n  static class Stock { int available(String sku) { return sku.equals("A") ? 10 : 0; } }\n  static final Stock stock = new Stock();\n  static class Order { String sku; int qty; Order(String s, int q) { sku = s; qty = q; } }\n\n  public static void main(String[] args) {\n    List<Order> orders = List.of(new Order("A", 1), new Order("B", 5));\n    for (Order o : orders) {\n      if (stock.available(o.sku) < o.qty) throw new IllegalStateException("out of stock " + o.sku);\n    }\n    System.out.println("ok");\n  }\n}',
  bad: [11],
  explain: '**Dòng 11** ném exception ở đơn đầu thiếu hàng, nên vòng for dừng ngay và chương trình không kiểm tra các đơn sau; client chỉ thấy một lỗi, không biết đơn nào khác cũng hết. Với batch 50.000 đơn/ngày, nên xử lý mỗi đơn, gom Rejected(reason) vào một danh sách (ví dụ Invalid/OutOfStock/Duplicate) và trả tất cả kèm thông tin có cấu trúc, hoặc nếu chỉ cần chặn toàn bộ thì vẫn nên gom lỗi để báo cáo. Exception vẫn dùng cho lỗi không thể tiếp tục (DB timeout) khi không có dữ liệu để xử lý; và với tồn kho chung nhiều thread, phải chắc kiểm tra/giảm hàng ở một chỗ nguyên tử (lock/optimistic version) để tránh hai đơn cùng lấy quá tồn kho. Code trên là minh hoạ đơn luồng; trong thực tế stock cần có đồng bộ và nguồn dữ liệu chung.'
},
{
  id: 'step-modern-954',
  lesson: 'lesson-modern-013',
  heading: 'Antipattern stream hay gặp',
  type: 'predict',
  prompt: 'Đoán output: peek có chạy cho những phần tử nào trước khi findFirst dừng?',
  code: 'import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> nums = List.of(1, 2, 3, 4, 5);\n    List<Integer> seen = new ArrayList<>();\n    nums.stream()\n        .peek(n -> seen.add(n))\n        .filter(n -> n % 2 == 0)\n        .findFirst()\n        .ifPresent(n -> System.out.println("even " + n));\n    System.out.println("seen " + seen.size());\n  }\n}',
  options: ['even 2, seen 5', 'even 2, seen 2', 'seen 5', 'Ném IllegalStateException'],
  answer: 1,
  explain: '**Vì sao:** peek là op trung gian (không chạy ngay khi khai báo) và chỉ chạy cho các phần tử mà terminal op thực sự tiêu thụ. findFirst là short-circuit: nó dừng ở phần tử đầu khớp. Dòng 1: peek thêm 1, filter loại (lẻ). Dòng 2: peek thêm 2, filter qua, findFirst trả 2 và dừng; 3,4,5 không bị peek. Vì vậy in "even 2" rồi "seen 2". Phương án seen 5 là nếu terminal duyệt hết (ví dụ count hoặc forEach không short-circuit); seen 5 sai vì chặn sớm; NPE sai vì không có phép gọi trên null. Lưu ý: peek dùng cho side-effect là antipattern, đặc biệt parallel (thứ tự không đảm bảo, seen.size() có thể khác và mất an toàn); dùng map/filter/collect cho dữ liệu, peek chỉ để debug. Với sequential, thứ tự encounter order là 1,2,3,4,5.'
},
{
  id: 'step-modern-955',
  lesson: 'lesson-modern-013',
  heading: 'Khi chọn stream, khi chọn for',
  type: 'order',
  prompt: 'Sắp xếp lại các bước quyết định stream hay vòng for.',
  lines: [
    'Nếu không: dùng stream cho báo cáo tổng hợp hoặc pipeline nhiều bước',
    'Xác định đây có phải hot path (gọi rất thường xuyên) và dữ liệu primitive?',
    'Đo bằng JMH/profiler trên dữ liệu production-like để xác nhận lựa chọn',
    'Chỉ cần tổng/đếm/max/min, không cần pipeline nhiều bước?',
    'Nếu cả hai đúng: dùng vòng for với biến cục bộ primitive, không boxing'
  ],
  explain: 'Thứ tự đúng: hỏi hai điều kiện quyết định (hot path + primitive, và việc chỉ cần tổng hợp đơn giản), rồi chọn for nếu cả hai đúng, stream nếu không, cuối đo để xác nhận. Hot path nghĩa là hàm được gọi rất thường xuyên và độ trễ/throughput quan trọng; overhead của stream (Spliterator, lambda, boxing, object trung gian) có thể lẻ tẻ nhỏ nhưng tích lũy. Vòng for trên mảng primitive không box, không object trung gian, biến cục bộ trong register, JIT unroll/vectorize. Nếu cần groupingBy/partitioningBy/teeing, pipeline nhiều bước hoặc logic phức tạp, stream thường đọc hơn và vẫn đúng; overhead không đáng kể với dữ liệu nhỏ. Đo bằng JMH/profiler trên dữ liệu production-like (kích thước, phân bố, boxing) trước khi tối ưu, vì kết quả phụ thuộc CPU/JVM và không suy ra từ 10 phần tử. Đừng tối ưu sớm khi chưa có profiler.'
},
{
  id: 'step-modern-956',
  lesson: 'lesson-modern-013',
  heading: 'Ví dụ đời thực: xử lý 5 triệu hóa đơn/ngày',
  type: 'tapline',
  prompt: 'Tìm dòng khiến toàn bộ 5 triệu hóa đơn nằm trong bộ nhớ trước khi tính tổng.',
  code: 'import java.nio.file.*;\nimport java.util.*;\nimport java.util.stream.*;\n\npublic class Main {\n  public static void main(String[] args) throws Exception {\n    List<Invoice> invoices = Files.lines(Path.of("invoices.csv"))\n        .map(Invoice::parse)\n        .collect(Collectors.toList());\n    long total = invoices.stream().mapToLong(Invoice::amountCents).sum();\n    System.out.println(total);\n  }\n}',
  bad: [9],
  explain: '**Dòng 9** là terminal collect(toList): nó ép toàn bộ chuỗi lazy thành một List<Invoice>, nên 5 triệu object Invoice cùng các dữ liệu con được giữ trong heap trong suốt xử lý (O(n)), gây GC thường xuyên và p99 tăng; dòng 7-8 chỉ xây pipeline lazy, chưa chạy. Cách đúng: nếu chỉ cần tổng/đếm, dùng collector tổng hợp trực tiếp trên stream (counting/summing) hoặc vòng for sau khi parse, không lưu list; nếu cần nhiều chỉ số, dùng teeing/groupingBy một lượt; nếu cần truy cập lại/phân trang, hãy thu nhỏ hoặc chia batch. Stream.toList() cũng trả một list nên không giải quyết vấn đề bộ nhớ với dữ liệu khổng lồ; nó chỉ immutable và gọn hơn. Với file lớn, xử lý theo chunk/phân trang và giới hạn bộ nhớ; lỗi I/O vẫn nên xử lý bằng exception ở tầng hạ tầng.'
},
{
  id: 'step-modern-957',
  lesson: 'lesson-modern-014',
  heading: 'Sealed interface + record',
  type: 'blank',
  prompt: 'Điền subtype còn thiếu vào permits.',
  code: 'public sealed interface PaymentResult permits Success, InsufficientFunds, ___ {}\npublic record Success(String txnId, long amount) implements PaymentResult {}\npublic record InsufficientFunds(long balance, long required) implements PaymentResult {}\npublic record CardExpired(LocalDate expiry) implements PaymentResult {}',
  blanks: [['CardExpired', 'CardExpired']],
  explain: '**Vì sao:** permits liệt kê các subtype trực tiếp được phép; Success, InsufficientFunds, CardExpired là ba record implement PaymentResult nên phải đủ. Sealed (Java 17) giới hạn tập con và cho compiler biết exhaustive; record tự sinh accessor/equals/hashCode/toString và là final, không thể extend. Khi thêm FraudBlocked, phải thêm vào permits và mọi switch pattern không default sẽ lỗi biên dịch, buộc cập nhật; nếu có default, lỗi biến mất nhưng subtype mới có thể bị xử lý sai im lặng. Pattern matching switch (Java 21) là nơi tận dụng exhaustiveness; ở Java 17 vẫn dùng instanceof pattern nhưng compiler không bắt thiếu nhánh. Sealed không tự động sinh record, không cho phép null thay thế subtype, và chỉ giới hạn kế thừa trực tiếp (subtype có thể là class/record/interface tùy khai báo).'
},
{
  id: 'step-modern-958',
  lesson: 'lesson-modern-014',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Dịch vụ thanh toán 10 triệu giao dịch/ngày: trước ném PaymentDeclinedException cho từng từ chối, sau trả PaymentResult. Kết quả nào đúng?',
  options: ['luon nhanh hon gap nhieu lan', 'khong can log loi nghiep vu nua', 'p99 giảm kha thi va log ky thuat sach hon vi khong tao stack trace cho loi nghiep vu', 'exception phai bo hoan to khoi code'],
  answer: 2,
  explain: '**Vì sao:** mỗi lần ném exception tạo stack trace và unwind frame; với lượng từ chối lớn (lỗi nghiệp vụ thường gặp) chi phí này tích lũy và làm nhiễu log. Trả Result làm luồng thành công/biến thể chạy bình thường, controller map Success→200, InsufficientFunds→402, CardExpired→400, nên p99 giảm (trường hợp này ~15%) và log chỉ còn lỗi kỹ thuật thật. Không phải "luôn nhanh hơn gấp nhiều lần": kết quả phụ thuộc tỉ lệ lỗi, chi phí xử lý nghiệp vụ và hệ thống; nếu từ chối rất ít, khác biệt nhỏ. Không bỏ log lỗi nghiệp vụ: vẫn cần audit/monitor, chỉ khác là không ném exception. Không bỏ exception khỏi code: lỗi hạ tầng/bug vẫn ném và được xử lý ở biên; Result chỉ cho kết quả nghiệp vụ hữu hạn. Phương án 2-4 đều là khái niệm sai hoặc quá tuyệt đối.'
},
{
  id: 'step-modern-959',
  lesson: 'lesson-modern-014',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng vi phạm nguyên tắc "không trả null cho Result".',
  code: 'class PaymentService {\n  PaymentResult pay(String txnId) { return null; }\n\n  int status(PaymentResult r) {\n    if (r instanceof Success) return 200;\n    return 500;\n  }\n}',
  bad: [2, 5],
  explain: '**Dòng 2** trả null dù kiểu PaymentResult đã mô hình hóa các khả năng; null không phải một subtype và caller không biết nó là "không tìm thấy", "lỗi" hay "bug". **Dòng 5** gọi instanceof trên null (instanceof với null trả false, không ném) rồi rơi vào return 500, che lỗi thành lỗi máy chủ chung. Sửa: trả một subtype hợp lệ (ví dụ NotFound/Transient/Validation) hoặc ném exception cho lỗi kỹ thuật ở biên, và không bao giờ để null rò ra khỏi service. Nếu phải giữ null ở tầng nội bộ, chặn ở biên bằng Objects.requireNonNull hoặc Optional/Result; test phải bao gồm ca "không tìm thấy". Lỗi khác: sealed không khai báo đầy đủ permits, switch thiếu nhánh, hoặc dùng exception cho nhánh nghiệp vụ thường gặp; và default trong switch exhaustive làm mất cảnh báo khi thêm subtype.'
},
{
  id: 'step-modern-960',
  lesson: 'lesson-modern-015',
  heading: 'Custom collector',
  type: 'blank',
  prompt: 'Điền supplier tạo map rỗng cho collector gom Person theo id.',
  code: 'import java.util.*;\nimport java.util.stream.*;\n\nrecord Person(long id, String name) {}\n\npublic class Main {\n  static Collector<Person, ?, Map<Long, String>> toIdNameMap() {\n    return Collector.of(\n        ___,\n        (m, p) -> m.put(p.id(), p.name()),\n        (m1, m2) -> { m1.putAll(m2); return m1; },\n        m -> m\n    );\n  }\n}',
  blanks: [['() -> new HashMap<Long, String>()', '() -> new HashMap<Long, String>()']],
  explain: '**Vì sao:** Collector.of(supplier, accumulator, combiner, finisher): supplier tạo container rỗng cho mỗi "tập" (trong parallel, mỗi luồng/segment một cái), accumulator thêm một Person vào map (put trả giá trị cũ nhưng ta bỏ qua), combiner gộp hai map partial khi gộp kết quả parallel (putAll), finisher biến container thành kết quả cuối (ở đây identity vì map đã đúng kiểu). Lambda () -> new HashMap<Long, String>() là supplier tạo map rỗng có kiểu tường minh; HashMap::new cũng là hàm khởi tạo rỗng nhưng có thể không suy ra kiểu trong ngữ cảnh Collector.of này, nên lambda tường minh an toàn hơn. Map không thread-safe nhưng trong parallel stream mỗi thread có container riêng, combiner gộp sau; nếu dùng shared mutable state thì phải đồng bộ. Có thể thêm Characteristics(IDENTITY_FINISH) khi finisher identity để tối ưu, nhưng cần đúng ngữ cảnh. Lỗi hay gặp: combiner không merge đúng (vd tạo map mới và bỏ partial), finisher không identity nhưng quên, hoặc supplier trả container dùng chung.'
},
{
  id: 'step-modern-961',
  lesson: 'lesson-modern-015',
  heading: 'Parallel stream',
  type: 'tapline',
  prompt: 'Tìm dòng làm parallel chậm hơn do tranh chấp khóa ở mỗi phần tử.',
  code: 'import java.util.*;\nimport java.util.stream.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> nums = IntStream.range(0, 200_000).boxed().collect(Collectors.toList());\n    long[] counter = new long[1];\n    nums.parallelStream().forEach(n -> { synchronized (counter) { counter[0]++; } });\n    System.out.println(counter[0]);\n  }\n}',
  bad: [8],
  explain: '**Dòng 8** dùng synchronized cho từng phần tử trong luồng parallel: mỗi lần increment phải xin khóa, các luồng chờ nhau, nên tranh chấp lock làm parallel chậm hơn sequential (trường hợp trong bài có thể chậm ~3x). Đồng thời counter là mảng shared, khóa chỉ bảo vệ vùng nhỏ; nếu logic phức tạp hơn thì dễ sai. Cách đúng: cho mỗi phần tử công việc độc lập, dùng collector/thread-safe accumulation (LongAdder cho bộ đếm, AtomicLong khi cần), hoặc sequential nếu dữ liệu nhỏ/block; LongAdder dùng striping để giảm tranh chấp và phù hợp đếm nhiều thread. Parallel chỉ đáng khi dữ liệu lớn, CPU-bound độc lập, nguồn chia tốt (ArrayList/mang/IntStream.range), không block; nguồn LinkedList/Stream.iterate chia kém và commonPool dùng chung. Đo bằng JMH trước khi chuyển parallel.'
},
{
  id: 'step-modern-962',
  lesson: 'lesson-modern-015',
  heading: 'Khi stream chậm hơn vòng for',
  type: 'blank',
  prompt: 'Điền method chuyển Stream<Integer> sang primitive int để sum không boxing.',
  code: 'import java.util.List;\n\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> nums = List.of(1, 2, 3, 4, 5);\n    int total = nums.stream().___(Integer::intValue).sum();\n    System.out.println(total);\n  }\n}',
  blanks: [['mapToInt', 'mapToInt']],
  explain: '**Vì sao:** mapToInt trả IntStream (primitive int), và sum() trên IntStream cộng primitive mà không tạo Integer cho từng phần tử kết quả. Nếu dùng map, bạn có Stream<Integer> (box) và không có sum() trực tiếp; phải mapToLong/reduce và có thể unbox-add-box lại. Boxing là nút đóng gói primitive vào đối tượng để lưu trong collection/stream generic; unbox là ngược lại. Lưu ý: List<Integer> đã chứa Integer từ trước, nên gain là ở pipeline (không box lại, không giữ Stream<Integer>), không phải source; với int[] thì vòng for vẫn tốt hơn vì không có source box. Với BigDecimal/double dùng overload tương ứng (mapToDouble, mapToLong) và cẩn thận mất chính xác với tiền.'
},
{
  id: 'step-modern-963',
  lesson: 'lesson-modern-016',
  heading: 'Accumulate bằng combine',
  type: 'blank',
  prompt: 'Điền hai dòng gom lỗi vào danh sách chung.',
  code: 'static <A, B, C> Check<C> combine(Check<A> a, Check<B> b, java.util.function.BiFunction<A, B, C> merger) {\n    java.util.List<String> errs = new java.util.ArrayList<>();\n    if (a instanceof Invalid<?> ia) ___;\n    if (b instanceof Invalid<?> ib) ___;\n    if (!errs.isEmpty()) return new Invalid<>(errs);\n    Valid<A> va = (Valid<A>) a;\n    Valid<B> vb = (Valid<B>) b;\n    return new Valid<>(merger.apply(va.value(), vb.value()));\n}',
  blanks: [['errs.addAll(ia.errors())', 'errs.addAll(ia.errors())'], ['errs.addAll(ib.errors())', 'errs.addAll(ib.errors())']],
  explain: '**Vì sao:** combine là kiểu applicative: hai Check độc lập nên chạy hết và gộp mọi lỗi. Dòng 3 addAll lỗi của a (nếu a Invalid) vào errs; dòng 4 addAll lỗi của b; nếu errs khác rỗng trả Invalid giữ toàn bộ lỗi (thứ tự trái rồi phải), ngược lại mới merge giá trị bằng merger. Dùng ArrayList mới vì List.of là immutable, addAll sẽ ném UnsupportedOperationException. instanceof pattern (Java 16) kiểm tra kiểu và gán ia/ib đã ép kiểu; Invalid<?> vẫn có errors() là List<String> vì kiểu lỗi không phụ thuộc T. Nếu cả hai Valid thì cast an toàn (đã biết không lỗi) và gọi merger. Lỗi hay gặp: chỉ gộp một bên, đảo thứ tự lỗi, dùng List.of rồi addAll, hoặc nhét lỗi kỹ thuật vào Invalid (phải ném exception cho lỗi hạ tầng).'
},
{
  id: 'step-modern-964',
  lesson: 'lesson-modern-016',
  heading: 'flatMap so với combine',
  type: 'predict',
  prompt: 'Nếu lỗi tuổi chỉ kiểm tra được sau khi email đã hợp lệ (cần email để xác định miền), cách nào đúng?',
  options: ['combine (accumulate) vì hai field độc lập', 'List.of() de gom loi', 'return null neu email sai', 'flatMap (fail-fast) vì bước sau phụ thuộc bước trước'],
  answer: 3,
  explain: '**Vì sao:** bước tuổi phụ thuộc giá trị email đã hợp lệ, nên đây là dạng phụ thuộc (monad/flatMap): chỉ khi email Valid mới chạy kiểm tra tuổi, và gặp Invalid thì dừng, không chạy bước sau. combine (applicative) giả định các bước độc lập và chạy hết cả hai; nếu tuổi cần email để xác định miền, combine vẫn chạy kiểm tra tuổi với email chưa hợp lệ, có thể sinh lỗi sai hoặc làm việc vô ích. flatMap phù hợp pipeline đọc DB/API/validate phụ thuộc; combine phù hợp nhiều field độc lập (email, mật khẩu, tuổi riêng biệt) muốn báo hết lỗi. Không dùng List.of để gom lỗi (immutable, addAll lỗi) và không trả null vì caller mất tường minh. Thực tế hay trộn: combine các field độc lập trong một bước, flatMap giữa các bước phụ thuộc.'
},
{
  id: 'step-modern-965',
  lesson: 'lesson-modern-016',
  heading: 'Pitfall',
  type: 'tapline',
  prompt: 'Tìm các dòng gây lỗi khi combine hai Invalid vì danh sách lỗi là immutable.',
  code: 'static Check<String> combine(Check<String> a, Check<String> b, java.util.function.BiFunction<String, String, String> merger) {\n    java.util.List<String> errs = java.util.List.of();\n    if (a instanceof Invalid<?> ia) errs.addAll(ia.errors());\n    if (b instanceof Invalid<?> ib) errs.addAll(ib.errors());\n    if (!errs.isEmpty()) return new Invalid<>(errs);\n    Valid<String> va = (Valid<String>) a;\n    Valid<String> vb = (Valid<String>) b;\n    return new Valid<>(merger.apply(va.value(), vb.value()));\n}',
  bad: [2, 3],
  explain: '**Dòng 2** tạo errs bằng List.of() (immutable), **dòng 3** (và dòng 4 nếu có) gọi addAll lên nó và ném UnsupportedOperationException ngay khi có lỗi đầu tiên; nên cả hai Invalid không bao giờ được gộp. Sửa: {{java.util.List<String> errs = new java.util.ArrayList<>();}} rồi addAll; khi trả Invalid, nếu cần bất biến thì bọc List.copyOf(errs) (Java 10+). Lưu ý nếu errs rỗng và cả hai Valid thì cast sang Valid là an toàn; nếu một bên Invalid, errs không rỗng nên trả Invalid. Lỗi hay gặp khác: quên addAll bên phải, đảo thứ tự lỗi, dùng List.of cho lỗi rồi cố sửa, hoặc nhét lỗi kỹ thuật (DB timeout) vào Invalid — lỗi kỹ thuật nên exception/Result lỗi hệ thống để log/alert đúng chỗ. Với nhiều bước, combine lặp lại (fold) để gom mọi lỗi, giữ thứ tự ổn định.'
},
{
  id: 'step-modern-966',
  lesson: 'lesson-modern-017',
  heading: 'identity và reduce một tham số',
  type: 'tapline',
  prompt: 'Tìm dòng gây NoSuchElementException khi stream rỗng.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    java.util.Optional<Integer> none = java.util.stream.Stream.<Integer>empty().reduce((a, b) -> a + b);\n    System.out.println(none.get());\n  }\n}',
  bad: [4],
  explain: '**Dòng 4 là dòng sai:** {{reduce(accumulator)}} (hai tham số, không identity) trả về {{Optional<Integer>}}, không phải giá trị; với stream rỗng Optional không có phần tử nên {{Optional.get()}} ném {{NoSuchElementException: No value present}}. Dòng 3 chỉ tạo Optional rỗng, chưa lỗi. Sửa: dùng {{reduce(identity, accumulator)}} với identity 0 để luôn có giá trị, hoặc {{none.orElse(0)}} / {{none.orElseThrow(() -> new IllegalStateException("stream rỗng"))}} khi rỗng là lỗi thật. Nếu buộc dùng reduce một tham số, chắc chắn stream không rỗng (ví dụ có {{findFirst()}} trước) và xử lý Optional thay vì {{get()}}. Lỗi hay gặp: {{get()}} trên Optional rỗng, {{orElse(null)}} rồi dùng tiếp, hoặc tưởng reduce một tham số luôn trả giá trị. Nếu stream có ít nhất một phần tử thì không ném; lỗi chỉ xảy ra khi rỗng.'
},
{
  id: 'step-modern-967',
  lesson: 'lesson-modern-017',
  heading: 'collect so với reduce',
  type: 'predict',
  prompt: 'Đoán output của đoạn pipeline này.',
  code: 'import java.util.*;\nimport java.util.stream.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    List<Integer> evens = IntStream.rangeClosed(1, 6)\n        .filter(n -> n % 2 == 0)\n        .boxed()\n        .collect(Collectors.toList());\n    System.out.println(evens);\n  }\n}',
  options: [
    '[2, 4, 6]',
    '[2, 4]',
    '[2, 4, 6, 8]',
    'Ném IllegalArgumentException'
  ],
  answer: 0,
  explain: '**Vì sao:** {{rangeClosed(1, 6)}} tạo 1..6; {{filter}} giữ 2, 4, 6 (6 là số chẵn, nên phương án [2, 4] sai); {{boxed()}} đổi IntStream thành Stream<Integer> vì {{IntStream}} không có {{collect(Collector)}}; {{collect(Collectors.toList())}} là terminal nên in ra [2, 4, 6] theo thứ tự đầu vào. Phương án [2, 4, 6, 8] sai vì rangeClosed kết thúc ở 6 (dùng {{range(1, 7)}} mới có 7). Phương án Ném IllegalArgumentException sai vì stream không bị tái sử dụng và {{collect}} là terminal hợp lệ; lỗi thường gặp là gọi terminal hai lần hoặc dùng {{Stream}} sau khi đã {{collect}}. Chi phí: {{filter}} là trung gian (chỉ đăng ký), {{collect}} chạy thực tế.'
},
{
  id: 'step-modern-968',
  lesson: 'lesson-modern-017',
  heading: 'Khi nào parallel stream chậm hơn vòng for',
  type: 'order',
  prompt: 'Sắp xếp lại các nguyên nhân khiến parallel stream hại hiệu năng.',
  lines: [
    'Dữ liệu nhỏ: chi phí chia việc và gộp kết quả lớn hơn phần tiết kiệm',
    'Nguồn chia kém: LinkedList, Stream.iterate, stream đọc từ Iterator',
    'Tác vụ block: HTTP, DB, file giữ worker chờ trong ForkJoinPool.commonPool',
    'Có state chia sẻ hoặc lock giữa các phần tử, ví dụ forEach cộng vào biến ngoài',
    'Đo bằng JMH trên dữ liệu production-like, có warmup và Blackhole, không đo bằng một lần chạy lạnh'
  ],
  explain: '**Thứ tự đúng** bắt đầu từ các nguyên nhân làm parallel ít lợi: dữ liệu nhỏ (chi phí chia việc/gộp lớn hơn tiết kiệm), nguồn chia kém (LinkedList/Stream.iterate/Iterator không tách được nhiều phần), tác vụ block (HTTP/DB/file giữ worker chờ, làm nghẽn ForkJoinPool.commonPool dùng chung), rồi state chia sẻ/lock (nhiều luồng cùng sửa một biến hoặc khóa). Cuối cùng là cách đo: JMH trên dữ liệu production-like, có warmup và Blackhole, để kết luận có thật chứ không phải một lần chạy lạnh. Vì sao từng vị trí: chi phí và nguồn ảnh hưởng trực tiếp đến khả năng tải song song; block/lock làm hiệu suất sụp rõ rệt; đo là bước kiểm chứng sau khi đã biết nguyên nhân. Lỗi hay gặp: kết luận parallel nhanh hơn chỉ vì một benchmark nhỏ, hoặc quên rằng commonPool bị các parallel stream khác trong JVM dùng chung.'
},
{
  id: 'step-modern-969',
  lesson: 'lesson-modern-018',
  heading: 'Trạng thái là một tập hữu hạn: sealed interface + record',
  type: 'blank',
  prompt: 'Điền danh sách trạng thái được phép trong permits.',
  code: 'sealed interface OrderState permits ___ {}\nrecord Pending(String orderId, long amountCents) implements OrderState {}',
  blanks: [
    ['Pending, Paid, Shipped, Delivered, Cancelled', 'Pending | Paid | Shipped | Delivered | Cancelled']
  ],
  explain: '**Vì sao:** {{sealed interface}} khoá tập con bằng {{permits}}; mỗi record trong danh sách là một subtype trực tiếp và record ngầm định {{final}}, nên tập trạng thái hữu hạn và đóng. Danh sách phải đủ 5: Pending, Paid, Shipped, Delivered, Cancelled; thiếu một kiểu thì không thể khai báo nó implements OrderState, thêm một kiểu lạ thì compiler báo lỗi. Thứ tự trong permits không quan trọng, và nếu mọi subtype nằm cùng file có thể bỏ permits để compiler suy ra, nhưng liệt kê rõ giúp compiler và người đọc chắc chắn. Hai đáp án đã được chấp nhận: danh sách cách nhau bằng dấu phẩy và danh sách cách nhau bằng dấu ngang dọc. Lỗi hay gặp: quên một trạng thái, viết sai tên (ví dụ Shipped vs ShippedOrder), hoặc đặt subtype ở package khác mà không khai báo permits.'
},
{
  id: 'step-modern-970',
  lesson: 'lesson-modern-018',
  heading: 'Sự kiện và kết quả chuyển',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của hàm chuyển trạng thái.',
  lines: [
    'Không ném exception cho sự kiện sai: hàm trả Rejected với lý do',
    'Kiểm tra state và event null trước, vì instanceof với null trả false',
    'Đối chiếu state hiện tại với event theo bảng chuyển trạng thái',
    'Khớp hợp lệ: tạo record trạng thái mới và trả Applied kèm trạng thái mới',
    'Không khớp: trả Rejected, không sửa trạng thái cũ'
  ],
  explain: '**Thứ tự đúng** bắt đầu từ hợp đồng: không ném exception cho sự kiện sai vì đó là kết quả nghiệp vụ dự đoán được, và caller cần tường minh. Rồi chặn null trước: {{instanceof}} với null trả false, nên nếu không kiểm tra null, trạng thái rỗng sẽ rơi xuống nhánh cuối và báo lỗi sai. Tiếp theo đối chiếu bảng chuyển (Pending+Pay, Pending+Cancel, Paid+Ship, Paid+Cancel, Shipped+Deliver), rồi khi khớp hợp lệ tạo record trạng thái mới và trả {{Applied}}; không khớp trả {{Rejected}} kèm lý do và không sửa trạng thái cũ (trạng thái là value object, không phải đổi chỗ field). Vì sao vậy: Applied/Rejected là dữ liệu, nên caller không cần try/catch; thêm biến thể mới sẽ hiện ra ở compile-time nếu dùng switch pattern (Java 21). Lỗi hay gặp: quên null, quên nhánh Rejected, hoặc dùng class mutable và mutate trạng thái cũ làm bảng chuyển sai.'
},
{
  id: 'step-modern-971',
  lesson: 'lesson-modern-018',
  heading: 'Hàm chuyển trạng thái',
  type: 'predict',
  prompt: 'Đoán output của đoạn hàm chuyển trạng thái này.',
  code: 'public class Main {\n  static String transition(String state, String event) {\n    if (state.equals("Pending") && event.equals("Pay")) return "Paid";\n    if (state.equals("Pending") && event.equals("Cancel")) return "Cancelled";\n    if (state.equals("Paid") && event.equals("Ship")) return "Shipped";\n    if (state.equals("Shipped") && event.equals("Deliver")) return "Delivered";\n    return "Rejected";\n  }\n  public static void main(String[] args) {\n    System.out.println(transition("Paid", "Ship"));\n  }\n}',
  options: [
    'Rejected',
    'Paid',
    'Shipped',
    'IllegalArgumentException'
  ],
  answer: 2,
  explain: '**Vì sao:** bảng chuyển có Paid + Ship -> Shipped, nên hàm trả Shipped. Phương án Rejected sai vì đây là chuyển hợp lệ; Paid sai vì hàm trả trạng thái mới, không trạng thái cũ; IllegalArgumentException sai vì hàm không ném cho chuyển hợp lệ (nó chỉ Rejected khi không khớp). Nếu gọi transition(Pending, Ship) thì sẽ Rejected; nếu gọi transition(Unknown, Pay) cũng Rejected. Code minh hoạ dùng chuỗi để chỉ bảng logic, bài thật dùng sealed/record; logic giống hệt. Lỗi hay gặp: quên một dòng trong bảng, so sánh sai trạng thái/event, hoặc trả trạng thái cũ thay vì mới.'
},
{
  id: 'step-modern-972',
  lesson: 'lesson-modern-019',
  heading: 'Bài toán đối soát',
  type: 'blank',
  prompt: 'Điền phép so sánh để dòng khớp khi hai số bằng nhau.',
  code: 'boolean khop = txn.amountCents() ___ txn.expectedCents();',
  blanks: [['==']],
  explain: '**Vì sao:** hai số {{long}} là primitive nên {{==}} so sánh giá trị, đúng điều kiện khớp (amountCents == expectedCents). Phương án khác: {{!}} là lệch, {{>=}} chấp nhận lệch một chiều, {{instanceof}} không dùng cho số. Nếu amountCents/expectedCents là wrapper Long thì {{==}} so sánh reference (đối tượng) và có thể sai dù giá trị bằng; khi đó dùng {{Objects.equals}} hoặc tự unbox bằng {{longValue()}}. Với primitive long, == là đúng và rẻ; không cần boxing. Lỗi hay gặp: dùng == cho Double/BigDecimal (với BigDecimal phải dùng compareTo vì scale khác nhau có thể == sai), hoặc so sánh chuỗi thay vì số.'
},
{
  id: 'step-modern-973',
  lesson: 'lesson-modern-019',
  heading: 'Số liệu minh hoạ',
  type: 'predict',
  prompt: 'Theo bảng số liệu 1 triệu phần tử, cách nào nhanh nhất và vì sao?',
  options: [
    'Stream groupingBy đơn giản, vì collector ít lớp hơn',
    'Vòng for + HashMap một lượt, vì không boxing và không chuỗi Sink',
    'Stream groupingBy + partitioningBy + teeing lồng, vì teeing giảm số lượt duyệt',
    'Cả ba cách gần như bằng nhau vì cùng duyệt một lần'
  ],
  answer: 1,
  explain: '**Vì sao:** bảng cho ~0.4 ms cho vòng for + HashMap, ~1.2 ms cho groupingBy đơn giản, ~2.8 ms cho ba collector lồng. Vòng for điền thẳng vào HashMap, dùng {{long[]}}/biến primitive, không boxing và không chuỗi Sink; stream lồng có nhiều lớp xử lý mỗi phần tử và {{summingLong}} trả {{Long}} (boxing), nên chậm hơn. Phương án 0 sai vì groupingBy đơn giản có ~1.2 ms, chưa phải nhanh nhất; phương án 2 sai vì teeing không giảm số lượt duyệt, nó vẫn một lượt nhưng thêm lớp Sink; phương án 3 sai vì bảng cho chênh lệch rõ và trong hot path gọi nhiều lần chênh lệch cộng dồn. Số liệu minh hoạ, máy/JDK khác có thể lệch, nhưng xu hướng (for primitive nhanh nhất, stream lồng chậm nhất) đúng khi đo trên dữ liệu lớn.'
},
{
  id: 'step-modern-974',
  lesson: 'lesson-modern-019',
  heading: 'Khi nào stream, khi nào for',
  type: 'order',
  prompt: 'Sắp xếp lại các tình huống chọn stream hay vòng for.',
  lines: [
    'Báo cáo dữ liệu dưới ~100k cần đọc dễ: stream + Collectors một lượt',
    'Hot path triệu dòng với collector lồng sâu: vòng for + HashMap một lượt',
    'Chỉ cần tổng/đếm đơn giản trên primitive: vòng for trên int/long[]',
    'Cần cả hai nhóm luôn có: partitioningBy hoặc for khởi tạo sẵn true và false'
  ],
  explain: '**Thứ tự đúng** đi từ nhu cầu dễ đọc đến hiệu năng và yêu cầu cấu trúc: báo cáo nhỏ cần đọc dễ nên ưu tiên stream + Collectors một lượt; hot path triệu dòng với collector lồng sâu nên chuyển vòng for + HashMap một lượt để tránh chuỗi Sink/boxing; chỉ cần tổng/đếm đơn giản trên primitive thì vòng for trên mảng là nhanh nhất; cuối cùng là yêu cầu cả hai nhóm luôn có, mà {{partitioningBy}} tự sinh true/false còn bản for phải khởi tạo sẵn. Vì sao vậy: chi phí cố định và boxing chỉ đáng lo khi dữ liệu lớn/gọi nhiều lần; yêu cầu hai key là bất biến kết quả, không phải câu chuyện hiệu năng. Lỗi hay gặp: luôn dùng stream cho mọi thứ, hoặc dùng groupingBy khi cần đúng hai key (groupingBy chỉ tạo key có phần tử).'
},
{
  id: 'step-modern-975',
  lesson: 'lesson-modern-020',
  heading: 'Result là gì, nhắc lại trong 30 giây',
  type: 'blank',
  prompt: 'Điền biến thể Approved vào permits.',
  code: 'sealed interface PaymentResult permits ___, Declined, InvalidInput {}\nrecord Approved(long chargedCents) implements PaymentResult {}',
  blanks: [['Approved']],
  explain: '**Vì sao:** {{permits}} liệt kê các subtype trực tiếp của {{PaymentResult}}; {{Approved}} là biến thể thành công mang {{chargedCents}}, {{Declined}} là từ chối kèm mã/retryable, {{InvalidInput}} là dữ liệu sai. Cần đủ cả ba, cách nhau bởi dấu phẩy; thiếu Approved thì record Approved không được implements, và switch/instanceof không có biến thể thành công. Thứ tự trong permits không quan trọng. Lỗi hay gặp: viết sai tên, quên dấu phẩy, hoặc thêm biến thể mà không cập nhật permits (khi đó compiler báo lỗi ở chỗ implements).'
},
{
  id: 'step-modern-976',
  lesson: 'lesson-modern-020',
  heading: 'Hai cách ghép khi tách hàm nhỏ: map và flatMap',
  type: 'predict',
  prompt: 'Đoán output của đoạn ghép map và flatMap này.',
  code: 'import java.util.function.Function;\n\npublic class Main {\n  record Result<T>(T value, String error) {}\n  static <T> Result<T> map(Result<T> r, Function<T, T> f) {\n    return r.error() == null ? new Result<>(f.apply(r.value()), null) : r;\n  }\n  static <T> Result<T> flatMap(Result<T> r, Function<T, Result<T>> f) {\n    return r.error() == null ? f.apply(r.value()) : r;\n  }\n  public static void main(String[] args) {\n    Result<Integer> a = map(new Result<>(4, null), x -> x * 2);\n    Result<Integer> b = flatMap(new Result<>(4, null), x -> new Result<>(x * 3, null));\n    System.out.println(a.value() + "," + b.value());\n  }\n}',
  options: [
    '8,4',
    '12,4',
    'Err,12',
    '8,12'
  ],
  answer: 3,
  explain: '**Vì sao:** {{map}} áp hàm lên giá trị khi Result là Ok và giữ nguyên Err; với 4 và hàm nhân 2 cho 8. {{flatMap}} nhận hàm trả Result, nên nó nối được bước tiếp theo cũng trả Result; với 4 và hàm nhân 3 rồi bọc Result mới cho 12. Ghép ra in "8,12". Phương án 8,4 sai vì flatMap không trả giá trị gốc 4; 12,4 sai vì map không trả 12; Err,12 sai vì không có lỗi nào xảy ra (error == null). Lưu ý generic: {{map}} dùng {{Function<T, T>}}, còn {{flatMap}} dùng {{Function<T, Result<T>>}}; nếu hàm con ném exception (DB timeout) thì cả hai không bắt được, đó là lỗi hạ tầng nên để exception chứ không gói vào Result.'
},
{
  id: 'step-modern-977',
  lesson: 'lesson-modern-021',
  heading: 'Bối cảnh và dữ liệu',
  type: 'blank',
  prompt: 'Điền component (kiểu và tên) cờ hợp lệ của dòng import.',
  code: 'record ImportLine(String channel, long amountCents, ___) {}',
  blanks: [['boolean valid']],
  explain: '**Vì sao:** {{ImportLine}} có ba component: {{channel}} (kênh), {{amountCents}} (số tiền), và cờ hợp lệ nên là {{boolean valid}}; component thứ ba tạo accessor {{valid()}} và dùng cho {{partitioningBy(ImportLine::valid)}}. Tên và thứ tự component quyết định constructor/accessor; thiếu component này thì method reference không biên dịch. Lỗi hay gặp: đặt cờ trước số tiền (đổi thứ tự constructor), dùng {{Integer}} thay vì {{boolean}} (autobox không cần), hoặc quên component khiến báo cáo không biết dòng nào hợp lệ.'
},
{
  id: 'step-modern-978',
  lesson: 'lesson-modern-021',
  heading: 'Đo đúng thay vì đoán: JMH',
  type: 'predict',
  prompt: 'JMH dùng warmup và Blackhole để làm gì?',
  options: [
    'Chạy một lần lạnh cho kết quả chính xác nhất',
    'Chạy đủ nhiều lần để JIT biên dịch và nuốt kết quả để JIT không tối ưu bỏ phép tính',
    'Tăng số luồng để kết quả luôn nhanh hơn',
    'Đo bằng System.nanoTime trong main là đủ chuẩn'
  ],
  answer: 1,
  explain: '**Vì sao:** JMH chạy nhiều iteration/worker có warmup để JIT biên dịch code nóng, rồi dùng Blackhole (hoặc công cụ consume) để kết quả không bị dead-code elimination xoá; kết quả báo cáo là thời gian trung bình trên nhiều vòng, có phân phối/confidence interval. Phương án 0 sai vì một lần lạnh đo JIT chưa nóng, không phải thuật toán; phương án 2 sai vì tăng luồng không sửa chi phí cố định và có thể nghẽn bộ nhớ/cache; phương án 3 sai vì {{nanoTime}} trong main thiếu warmup/đo chuẩn nên dễ sai. Lỗi hay gặp: so sánh hai bản bằng một lần chạy, không đặt cùng tham số (độ lớn dữ liệu, loại source), hoặc để JIT bỏ qua phép tính không dùng kết quả.'
},
{
  id: 'step-modern-979',
  lesson: 'lesson-modern-021',
  heading: 'Ví dụ đời thực',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của ca import 50 nghìn dòng.',
  lines: [
    'Job import buổi sáng xử lý 50 nghìn dòng',
    'Bản đầu viết ba lần duyệt stream riêng cho báo cáo tổng và mỗi lô 100 dòng',
    'CPU job tăng vọt trong giờ cao điểm vì nhiều pipeline nhỏ',
    'Rà soát: báo cáo cả file giữ một lần duyệt bằng partitioningBy/groupingBy/teeing',
    'Phần tính nhanh trong vòng lặp theo lô chuyển sang vòng for với mảng long[] đếm tại chỗ',
    'Thời gian job giảm ở phần lô nhỏ, báo cáo giữ định dạng và thứ tự kênh'
  ],
  explain: '**Thứ tự đúng** theo diễn biến sự cố: job import buổi sáng xử lý 50 nghìn dòng; bản đầu ba lần duyệt stream riêng cho báo cáo tổng và mỗi lô 100 dòng trong lúc ghi; CPU tăng vọt trong giờ cao điểm vì nhiều pipeline nhỏ; rà soát thì báo cáo cả file giữ một lần duyệt bằng {{partitioningBy}}/{{groupingBy}}/{{teeing}} (đúng một lượt, giữ thứ tự kênh), còn phần tính nhanh trong vòng lặp theo lô chuyển sang vòng for với mảng {{long[]}} đếm tại chỗ; kết quả thời gian job giảm ở phần lô nhỏ, báo cáo giữ định dạng và thứ tự kênh. Vì sao vậy: mỗi bước sửa đúng một điểm nghẽn (số lượt duyệt/báo cáo so với hot loop nhỏ), và thứ tự phản ánh nguyên nhân -> sửa -> kết quả. Lỗi hay gặp: đổi hết sang for và mất tính đọc dễ, hoặc giữ nhiều lượt duyệt vì tưởng cùng kết quả nên nhanh hơn (thực ra chậm hơn).'
},
{
  id: 'step-modern-980',
  lesson: 'lesson-modern-022',
  heading: 'Thuật ngữ, nói một lần cho rõ',
  type: 'order',
  prompt: 'Sắp xếp lại các khái niệm theo thứ tự bài trình bày.',
  lines: [
    'Discriminant (tag): chuỗi ngắn phân biệt từng variant, ví dụ APPROVED, DECLINED, INVALID',
    'Tuần tự hoá (serialization): biến object trong bộ nhớ thành chuỗi hoặc byte để lưu hoặc gửi, và ngược lại',
    'Tương thích tiến (forward compatibility): bản cũ đọc được dữ liệu của bản mới mà không sập, dù chưa hiểu hết variant',
    'Poison message (bản ghi độc): message không xử lý được, khiến partition chứa nó nghẽn và các message sau chậm lại'
  ],
  explain: '**Thứ tự đúng** theo cách bài trình bày: trước hết {{discriminant/tag}} là nhãn chuỗi phân biệt variant, vì DB/Kafka chỉ thấy chuỗi chứ không thấy class Java; sau đó {{tuần tự hoá/serialization}} là biến object thành chuỗi/byte để lưu hoặc gửi, và ngược lại; {{tương thích tiến/forward compatibility}} là yêu cầu bản cũ đọc được dữ liệu bản mới mà không sập; cuối cùng {{poison message}} là dạng hỏng khi consumer không xử lý được và khiến partition nghẽn. Vì sao vậy: tag là đầu vào, serialization là cơ chế, forward compatibility là quy tắc thiết kế, poison message là hệ quả nếu không tuân thủ. Lỗi hay gặp: đồng nhất discriminant với tên class, hoặc tưởng tag lạ là lỗi hệ thống phải ném (đó mới tạo poison message).'
},
{
  id: 'step-modern-981',
  lesson: 'lesson-modern-022',
  heading: 'Ví dụ đời thực: poison message lúc hai giờ sáng',
  type: 'predict',
  prompt: 'Theo ví dụ poison message, partition chứa khoảng bao nhiêu message và Unknown phát sinh khoảng bao nhiêu dòng mỗi ngày?',
  options: [
    'Partition khoảng 4.000 message, Unknown khoảng 30 dòng mỗi ngày',
    'Partition khoảng 400.000 message, Unknown khoảng 3.000 dòng mỗi ngày',
    'Partition khoảng 40.000 message, Unknown khoảng 300 dòng mỗi ngày',
    'Bài không đưa số liệu, chỉ nói partition nghẽn'
  ],
  answer: 2,
  explain: '**Vì sao:** ví dụ nêu partition chứa khoảng 40.000 message và Unknown phát sinh khoảng 300 dòng mỗi ngày; các phương án khác làm tròn/scale sai (4.000/30 hoặc 400.000/3.000). Phương án không số liệu sai vì bài có số liệu minh hoạ. Con số chỉ để hiện quy mô và cho thấy Unknown nhỏ nhưng đều đặn; điều quan trọng là tag lạ phải thành {{UnknownResult}} giữ nguyên raw và đếm metric, không ném lỗi, để không tạo poison message nghẽn partition. Lỗi hay gặp: đọc số như đo chính xác tuyệt đối (đây là minh hoạ), hoặc tưởng Unknown phải tự map sang variant cũ.'
},
{
  id: 'step-modern-982',
  lesson: 'lesson-modern-023',
  heading: 'Teeing trong từng nhóm: đếm và tổng trên cùng một phần tử',
  type: 'predict',
  prompt: 'Trong báo cáo theo thương gia, groupingBy(merchantId, teeing(counting, summingLong(amountCents), merge)) xử lý mỗi phần tử thế nào?',
  options: [
    'Mỗi phần tử đi qua classifier merchantId một lần rồi rẽ vào cả counting và summingLong',
    'Mỗi phần tử được duyệt hai lần: một lần đếm, một lần tổng',
    'Tạo một List trung gian cho mỗi nhóm rồi tính sau',
    'Chỉ tính tổng, không đếm'
  ],
  answer: 0,
  explain: 'groupingBy với downstream teeing: classifier chạy một lần cho mỗi phần tử, sau đó teeing rẽ phần tử vào cả counting và summingLong. Không vật chất hoá danh sách trung gian. Các phương án khác mô tả groupingBy(toList) rồi chạy lại stream, tốn bộ nhớ và thời gian.'
},
{
  id: 'step-modern-983',
  lesson: 'lesson-modern-023',
  heading: 'Hợp nhất khoá: phía thiếu là 0, không phải null',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý báo cáo doanh thu theo thương gia từ đầu đến cuối:',
  lines: [
    'Đọc danh sách giao dịch Tx(merchantId, amountCents, settled)',
    'Gom theo merchantId bằng groupingBy',
    'Trong mỗi nhóm teeing(counting, summingLong) tính count và total',
    'Gộp kết quả thành MerchantStats(count, totalCents) cho mỗi thương gia',
    'Map thương gia → MerchantStats, phía thiếu là 0 không phải null'
  ],
  explain: 'Thứ tự đúng: đọc dữ liệu → gom theo khoá → tính hai chỉ số trong một lượt bằng teeing → gộp thành record → trả Map. Vì partitioningBy/groupingBy downstream teeing không tạo List trung gian, phía không có giao dịch vẫn trả 0 thay vì null.'
},
{
  id: 'step-modern-984',
  lesson: 'lesson-modern-024',
  heading: 'Quy tắc 1: subtype trước, supertype sau',
  type: 'tapline',
  prompt: 'Đánh dấu dòng sai trong switch pattern matching (subtype phải đứng trước supertype):',
  code: 'return switch (t) {\n    case CustomerTier c -> "TỔNG QUÁT";\n    case Vip v -> "VIP";\n    case Regular r -> "REGULAR";\n};',
  bad: [1],
  explain: 'Dòng sai là case CustomerTier c đứng trước case Vip v và case Regular r: nhánh tổng quát nuốt hết subtype, khiến các case sau unreachable và compiler báo lỗi. Sửa: đặt Vip và Regular trước, tổng quát (nếu cần) sau cùng.'
},
{
  id: 'step-modern-985',
  lesson: 'lesson-modern-024',
  heading: 'Quy tắc 2: nhánh có guard đứng trước nhánh tổng quát cùng kiểu',
  type: 'predict',
  prompt: 'Trong switch sealed CustomerTier, vì sao case Vip(var id, var y) when orderCents >= 100 tỷ phải đứng trước case Vip(var id, var y)?',
  options: [
    'Để compiler chạy nhanh hơn',
    'Vì nhánh tổng quát khớp mọi Vip, nếu đứng trước sẽ nuốt nhánh guard và compiler báo unreachable',
    'Vì guard chỉ được dùng một lần',
    'Không bắt buộc, đặt đâu cũng được'
  ],
  answer: 1,
  explain: 'Switch xét case theo thứ tự. Nhánh Vip không guard khớp mọi Vip, nên nếu đứng trước, nhánh guard phía sau không bao giờ tới được và Java báo lỗi unreachable pattern. Guard trước, tổng quát sau là hợp lệ.'
},
{
  id: 'step-modern-986',
  lesson: 'lesson-modern-024',
  heading: 'Quy tắc 3: case null là nhánh tường minh, không tự có',
  type: 'blank',
  prompt: 'Hoàn thành khai báo case null trong switch pattern matching Java 21 (gõ exact):',
  code: 'return switch (d) {\n    case Approved a -> "OK";\n    ___ -> "KHÔNG XÁC ĐỊNH";\n};',
  blanks: [['case null']],
  explain: 'Selector null không match case kiểu nào, nên phải thêm case null tường minh; nếu không, switch ném NullPointerException. Đáp án chấp nhận: "case null" (bỏ mọi khoảng trắng, không phân biệt hoa thường).'
},
{
  id: 'step-modern-987',
  lesson: 'lesson-modern-025',
  heading: 'Collector top-K từng bước',
  type: 'predict',
  prompt: 'Collector top-K dùng PriorityQueue với comparator reversed; accumulator làm gì khi heap vượt quá K?',
  options: [
    'Ném IllegalStateException',
    'Loại phần tử tệ nhất ở gốc heap bằng poll()',
    'Sắp xếp lại toàn bộ heap',
    'Bỏ qua phần tử mới'
  ],
  answer: 1,
  explain: 'Accumulator nhét phần tử mới vào heap rồi nếu size > K thì poll() gốc — phần tử tệ nhất đang giữ. Invariant sau mỗi lần: heap chứa đúng K phần tử tốt nhất đã thấy. Nhét tốn log K.'
},
{
  id: 'step-modern-988',
  lesson: 'lesson-modern-025',
  heading: 'Characteristics: khai báo sai là tự phá kết quả',
  type: 'order',
  prompt: 'Sắp xếp các bước của collector top-K từ đầu đến cuối:',
  lines: [
    'Supplier tạo PriorityQueue rỗng với cmp.reversed()',
    'Accumulator offer phần tử mới, poll gốc nếu vượt K',
    'Combiner gộp hai heap rồi cắt liên tục về K',
    'Finisher chép heap ra list mới rồi sort theo cmp',
    'Trả list đã sắp đúng thứ tự'
  ],
  explain: 'Thứ tự đúng: supplier → accumulator → combiner (cắt lại K) → finisher (sort) → trả kết quả. Combiner phải cắt lại về K, nếu không parallel cho bội số của K. Finisher sort vì PriorityQueue không đảm bảo thứ tự lặp.'
},
{
  id: 'step-modern-989',
  lesson: 'lesson-modern-025',
  heading: 'Tie-break: thứ tự hoà phải xác định, nhất là khi chạy song song',
  type: 'blank',
  prompt: 'Hoàn thành comparator tie-break cho top-K: tiền giảm dần rồi mã giao dịch tăng dần (gõ exact):',
  code: 'Comparator<Tx> cmp = Comparator\n    .comparingLong(Tx::amountCents).reversed()\n    .thenComparing(___);',
  blanks: [['Tx::id']],
  explain: 'Tie-break xác định: sau khi so tiền giảm dần, so mã giao dịch tăng dần bằng thenComparing(Tx::id). Đáp án chấp nhận: "Tx::id" (bỏ khoảng trắng).'
},
{
  id: 'step-modern-990',
  lesson: 'lesson-modern-026',
  heading: 'Vì sao kết quả nghiệp vụ không nên là exception',
  type: 'predict',
  prompt: 'Vì sao kết quả duyệt/từ chối đơn vay không nên dùng ném exception?',
  options: [
    'Vì exception chạy nhanh hơn switch',
    'Vì đây là kết quả dự kiến xảy ra thường xuyên; exception phải lăn qua nhiều tầng và dễ quên catch làm crash',
    'Vì exception không thể mang dữ liệu lý do từ chối',
    'Vì compiler không kiểm tra exception'
  ],
  answer: 1,
  explain: 'Kết quả duyệt/từ chối là dự kiến, xảy ra thường xuyên. Ném exception buộc call stack lăn qua nhiều tầng để bắt, người gọi dễ quên catch gây crash, và làm code khó đọc. Sealed interface trả kết quả rõ ràng.'
},
{
  id: 'step-modern-991',
  lesson: 'lesson-modern-026',
  heading: 'Mô hình bằng sealed interface và record',
  type: 'tapline',
  prompt: 'Đánh dấu dòng sai trong khai báo sealed interface LoanDecision:',
  code: 'sealed interface LoanDecision permits Approved, Rejected, UnderReview, CounterOffer {}\nrecord Approved(long amountCents, double annualRatePercent, int termMonths) implements LoanDecision {}\nrecord Rejected(List<String> reasons) implements LoanDecision {}\nrecord UnderReview(String missingDocument) implements LoanDecision {}\nrecord CounterOffer(long offeredAmountCents, double offeredRatePercent) implements LoanDecision {}\nsealed interface LoanDecision permits Approved, Rejected {}',
  bad: [5],
  explain: 'Dòng sai là khai báo lại sealed interface LoanDecision với permits chỉ Approved, Rejected — trùng tên và thu hẹp subtype, làm mất UnderReview và CounterOffer. Sửa: chỉ khai báo một lần với đầy đủ permits.'
},
{
  id: 'step-modern-992',
  lesson: 'lesson-modern-026',
  heading: 'Switch pattern matching xử lý từng biến thể',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý LoanDecision bằng switch pattern matching:',
  lines: [
    'Nhận LoanDecision d',
    'case Approved a when số tiền lớn → cần duyệt quản lý',
    'case Approved a → gửi hợp đồng',
    'case Rejected r → gửi email từ chối',
    'case UnderReview u → yêu cầu bổ sung hồ sơ',
    'case CounterOffer c → trình bày đề xuất điều chỉnh'
  ],
  explain: 'Thứ tự đúng: nhận d → nhánh Approved có guard (số lớn) trước Approved chung → Rejected → UnderReview → CounterOffer. Guard trước tổng quát cùng kiểu để tránh unreachable.'
},
{
  id: 'step-modern-993',
  lesson: 'lesson-modern-027',
  heading: 'Gom theo thương gia và tính hai chỉ số một lượt',
  type: 'predict',
  prompt: 'groupingBy(Tx::merchantId, teeing(counting, summingLong(amountCents), merge)) khác groupingBy(merchantId) mặc định ở điểm nào?',
  options: [
    'Mặc định cũng không tạo danh sách trung gian',
    'Mặc định downstream là toList, tạo List mỗi nhóm; teeing tính hai chỉ số trong một lượt không vật chất hoá',
    'teeing chỉ đếm, không tính tổng',
    'groupingBy mặc định nhanh hơn trên mọi dữ liệu'
  ],
  answer: 1,
  explain: 'groupingBy(classifier) mặc định downstream là toList, tạo một List cho mỗi nhóm. Truyền teeing làm downstream tính count và total trong một lượt duyệt, bộ nhớ O(số thương gia) thay vì O(số giao dịch).'
},
{
  id: 'step-modern-994',
  lesson: 'lesson-modern-027',
  heading: 'Phân loại đã chốt/chưa chốt bằng partitioningBy',
  type: 'blank',
  prompt: 'Hoàn thành downstream lồng partitioningBy + teeing cho báo cáo thương gia (gõ exact):',
  code: 'Collectors.groupingBy(\n    Tx::merchantId,\n    Collectors.partitioningBy(___,\n        Collectors.teeing(Collectors.counting(), Collectors.summingLong(Tx::amountCents),\n            (count, sum) -> new MerchantStats(count, sum))))',
  blanks: [['Tx::settled']],
  explain: 'partitioningBy(Tx::settled) chia mỗi nhóm thương gia thành hai bên true/false, downstream teeing tính count và total. Đáp án chấp nhận: "Tx::settled" (bỏ khoảng trắng).'
},
{
  id: 'step-modern-995',
  lesson: 'lesson-modern-027',
  heading: 'Khi nào stream chậm hơn vòng for',
  type: 'predict',
  prompt: 'Trường hợp nào vòng for thắng hơn stream trên cùng dữ liệu?',
  options: [
    'Dữ liệu lớn (triệu giao dịch) gọi một lần',
    'Dữ liệu nhỏ gọi liên tục trên đường nóng, chi phí dựng pipeline thua stream',
    'Dữ liệu nằm trong RAM',
    'Chạy song song trên nhiều luồng'
  ],
  answer: 1,
  explain: 'Với dữ liệu nhỏ gọi liên tục trên đường nóng, chi phí cố định dựng Stream/Spliterator/lambda/pipeline của stream lớn hơn phần tính toán, nên vòng for trên mảng/ArrayList thường nhanh hơn. Trên dữ liệu lớn gọi một lần, stream dễ đọc và hiệu năng chấp nhận được.'
},
{
  id: 'step-modern-996',
  lesson: 'lesson-modern-028',
  heading: 'sealed interface: nhóm hợp lệ mà compiler biết hết',
  type: 'predict',
  prompt: 'sealed interface CustomerTier permits Regular, Vip, Wholesale giúp gì?',
  options: [
    'Cho phép mọi class implements',
    'Giới hạn subtype, compiler biết toàn bộ loại tier',
    'Tự động sinh record',
    'Chỉ dùng cho class abstract'
  ],
  answer: 1,
  explain: 'sealed interface X permits A, B, C chỉ cho phép A, B, C implements X; compiler biết toàn bộ subtype. "Cho phép mọi class" là ngược lại với sealed; sealed không tự sinh record; và không chỉ dùng cho abstract class.'
},
{
  id: 'step-modern-997',
  lesson: 'lesson-modern-028',
  heading: 'Record pattern: bóc component ngay trong case (Java 21)',
  type: 'tapline',
  prompt: 'Đánh dấu dòng sai trong switch expression tính giảm giá:',
  code: 'return switch (tier) {\n    case Regular(var id) -> new Applied(0, "REGULAR");\n    case Vip(var id, var y) -> new Applied(orderCents * 3 / 100, "VIP");\n    case Wholesale(var id, var v) -> new Applied(orderCents * 7 / 100, "WHOLESALE");\n    default -> new Rejected("tier lạ");\n};',
  bad: [3],
  explain: 'Dòng sai là default -> new Rejected("tier lạ"): thêm default trên sealed kín tắt kiểm tra exhaustive, tier mới rơi vào default im lặng. Sửa: xoá default, thêm case cho tier mới để compiler bắt buộc xử lý.'
},
{
  id: 'step-modern-998',
  lesson: 'lesson-modern-028',
  heading: 'Guard when: điều kiện phụ cho một nhánh',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý PricingResult bằng switch expression exhaustive:',
  lines: [
    'Nhận CustomerTier tier và orderCents',
    'case Regular đơn nhỏ → Rejected (dưới mức)',
    'case Regular → Applied 0 (không giảm)',
    'case Vip đơn lớn → Applied giảm 5%',
    'case Vip → Applied giảm 3%',
    'case Wholesale → Applied giảm 7%'
  ],
  explain: 'Thứ tự đúng: nhận tier và orderCents → Regular guard (đơn nhỏ) trước Regular chung → Vip guard (đơn lớn) trước Vip chung → Wholesale. Guard trước tổng quát cùng kiểu để tránh unreachable.'
},
{
  id: 'step-modern-999',
  lesson: 'lesson-modern-028',
  heading: 'PricingResult: kết quả nghiệp vụ thay exception',
  type: 'blank',
  prompt: 'Hoàn thành khai báo sealed interface PricingResult (gõ exact):',
  code: 'sealed interface PricingResult permits ___ {}',
  blanks: [['Applied, Rejected']],
  explain: 'PricingResult là sealed interface cho kết quả nghiệp vụ, permits Applied và Rejected. Đáp án chấp nhận: "Applied, Rejected" (bỏ khoảng trắng).'
},
);