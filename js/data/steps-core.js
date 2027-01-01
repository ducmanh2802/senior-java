(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-core-001',
  lesson: 'lesson-core-001',
  heading: 'Exception đi qua các tầng như thế nào',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    try { throw new IllegalArgumentException("bad"); }\n    catch (RuntimeException e) { System.out.println("caught: " + e.getMessage()); }\n  }\n}',
  options: ['caught: bad', 'bad', 'Exception', 'không in gì'],
  answer: 0,
  explain: 'RuntimeException là cha của IllegalArgumentException, nên catch bắt được.'
},
{
  id: 'step-core-002',
  lesson: 'lesson-core-001',
  heading: '',
  type: 'blank',
  prompt: 'Điền từ khóa.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    ___ (var r = new java.io.ByteArrayInputStream(new byte[0])) {\n      System.out.println("ok");\n    } catch (Exception e) {\n      System.out.println("err");\n    }\n  }\n}',
  blanks: [['try', 'Try']],
  explain: 'try-with-resources tự đóng resource.'
},
{
  id: 'step-core-003',
  lesson: 'lesson-core-002',
  heading: 'Vì sao cần wildcard',
  type: 'predict',
  prompt: 'Mảng Java covariant. Đoạn code sau in ra gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    Object[] arr = new Integer[2];\n    arr[0] = 1;\n    try {\n      arr[1] = "hai";\n      System.out.println("ok");\n    } catch (ArrayStoreException e) {\n      System.out.println("ASE: " + e.getMessage());\n    }\n  }\n}',
  options: ['ok', 'ASE: java.lang.String', 'Lỗi biên dịch ở dòng arr[1] = "hai"', 'ClassCastException'],
  answer: 1,
  explain: 'Mảng covariant nên gán {{Integer[]}} cho {{Object[]}} biên dịch được, và ghi "hai" cũng qua compiler vì kiểu tĩnh là Object[]. Lúc chạy, JVM kiểm tra kiểu thật của mảng (Integer[]) và ném {{ArrayStoreException}} với message là tên class của phần tử: java.lang.String. Không có lỗi biên dịch, và lỗi ghi mảng sai kiểu không phải ClassCastException; chính vì kiểu lỗi chỉ lộ lúc chạy này mà generics chọn invariant.'
},
{
  id: 'step-core-004',
  lesson: 'lesson-core-002',
  heading: 'Capture và giới hạn',
  type: 'blank',
  prompt: 'Điền wildcard cho hàm copy theo PECS: dst là đích (consumer), src là nguồn (producer).',
  code: 'static <T> void copy(List<? ___ T> dst, List<? ___ T> src) {\n    for (T value : src) dst.add(value);\n}',
  blanks: [['super'], ['extends']],
  explain: 'dst chỉ nhận ghi nên dùng {{? super T}}: List<T> hay list của bất kỳ kiểu cha nào của T (List<Object>…) đều chứa được T. src chỉ đọc ra nên dùng {{? extends T}}: phần tử đọc ra luôn là T. Đảo ngược (extends cho dst) sẽ lỗi biên dịch ở {{dst.add}}, vì compiler không biết subtype cụ thể nào được chấp nhận.'
},
{
  id: 'step-core-005',
  lesson: 'lesson-core-002',
  heading: 'Capture và giới hạn',
  type: 'predict',
  prompt: 'Type erasure: đoạn code sau in ra gì?',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> a = new ArrayList<>();\n    List<Integer> b = new ArrayList<>();\n    System.out.println((a.getClass() == b.getClass()) + " " + a.getClass().getSimpleName());\n  }\n}',
  options: ['false ArrayList', 'true ArrayList<String>', 'Lỗi biên dịch: không so sánh được hai Class khác tham số', 'true ArrayList'],
  answer: 3,
  explain: 'Tham số generic bị xoá lúc biên dịch, nên cả hai object có cùng runtime class {{java.util.ArrayList}}: phép so sánh cho true, getSimpleName() cho ArrayList. Runtime không lưu <String>, vì vậy không có tên kiểu "ArrayList<String>" và cũng không viết được {{instanceof List<String>}}. getClass() trả Class<? extends List> cho cả hai biến nên phép so sánh biên dịch bình thường.'
},
{
  id: 'step-core-006',
  lesson: 'lesson-core-002',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'ClassCastException nổ ở dòng 4. Chạm vào 2 dòng thực sự gây ra lỗi.',
  code: 'List<String> names = new ArrayList<>();\nList raw = names;\nraw.add(42);\nString first = names.get(0);\nSystem.out.println(first);',
  bad: [2, 3],
  explain: 'Dòng 2 dùng raw type {{List}} làm alias, tắt kiểm tra kiểu của compiler; nhờ đó dòng 3 nhét được Integer vào list String mà compiler chỉ cảnh báo unchecked chứ không báo lỗi. Dòng 4 chỉ là nơi lỗi lộ ra, vì compiler chèn cast sang String khi đọc. Đây là lý do ClassCastException do raw type rất khó truy vết: nơi nổ cách xa nơi đưa dữ liệu sai vào.'
},
{
  id: 'step-core-007',
  lesson: 'lesson-core-003',
  heading: 'Tham chiếu không phải bản sao',
  type: 'predict',
  prompt: 'TAGS là static final. Đoạn code sau in ra gì?',
  code: 'import java.util.*;\npublic class Main {\n  static final List<String> TAGS = new ArrayList<>();\n  public static void main(String[] args) {\n    List<String> alias = TAGS;\n    alias.add("vip");\n    TAGS.add("new");\n    System.out.println(TAGS.size() + " " + TAGS);\n  }\n}',
  options: ['2 [vip, new]', 'Lỗi biên dịch: TAGS là final nên không gọi add được', '1 [new]', 'UnsupportedOperationException'],
  answer: 0,
  explain: '{{final}} chỉ cấm gán lại biến TAGS, không làm ArrayList bên trong bất biến, nên add vẫn biên dịch và chạy. alias và TAGS cùng trỏ một object (aliasing), nên "vip" thêm qua alias cũng nằm trong TAGS. Không có UnsupportedOperationException vì đây là ArrayList thường, không phải List.of hay unmodifiable view.'
},
{
  id: 'step-core-008',
  lesson: 'lesson-core-003',
  heading: 'Pitfall production',
  type: 'predict',
  prompt: 'LocalDate thay cho Date. Đoạn code sau in ra gì?',
  code: 'import java.time.LocalDate;\npublic class Main {\n  public static void main(String[] args) {\n    LocalDate due = LocalDate.of(2026, 1, 31);\n    LocalDate alias = due;\n    due.plusDays(1);\n    LocalDate next = due.plusDays(1);\n    System.out.println(due + " " + alias + " " + next);\n  }\n}',
  options: ['2026-02-01 2026-02-01 2026-02-02', '2026-02-01 2026-01-31 2026-02-02', '2026-01-31 2026-01-31 2026-02-01', 'Lỗi biên dịch: không được bỏ qua giá trị trả về của plusDays'],
  answer: 2,
  explain: 'LocalDate bất biến: {{plusDays}} không sửa due mà trả object mới, và dòng 6 không gán kết quả nên object mới bị bỏ; due vẫn là 2026-01-31. alias trỏ cùng object với due, nhưng không ai sửa được object đó nên aliasing vô hại, đây là lý do bài khuyên dùng Instant/LocalDate thay Date. Chỉ next = due.plusDays(1) mới ra 2026-02-01. Phương án đầu là tư duy Date mutable (sửa tại chỗ, alias thấy theo); phương án thứ hai vừa coi là sửa tại chỗ vừa coi alias là bản sao. javac không báo lỗi khi bỏ qua giá trị trả về; chỉ IDE hoặc công cụ phân tích tĩnh mới có thể cảnh báo.'
},
{
  id: 'step-core-009',
  lesson: 'lesson-core-003',
  heading: 'Cơ chế từng bước của defensive copy',
  type: 'order',
  prompt: 'Sắp xếp các bước defensive copy khi class bất biến nhận một Date hoặc List từ caller.',
  lines: ['Constructor nhận tham chiếu tới Date/List của caller', 'Tạo bản sao ngay lúc nhận: new Date(input.getTime()) hoặc List.copyOf(input)', 'Gán field private final trỏ tới bản sao', 'Getter trả bản sao mới thay vì field thô', 'Kết quả: cả chiều vào lẫn chiều ra đều hết alias, object chia sẻ an toàn giữa thread'],
  explain: 'Constructor nhận tham chiếu trước, phải sao chép ngay rồi mới gán field, để không lúc nào field trỏ vào object của caller. Chiều ra cũng cần bản sao: getter trả field thô thì caller lại có alias. Chỉ khi đã chặn cả hai chiều thì mới có kết quả cuối: không còn aliasing, object chia sẻ an toàn.'
},
{
  id: 'step-core-010',
  lesson: 'lesson-core-003',
  heading: 'Quy tắc xây immutable',
  type: 'blank',
  prompt: 'Record chứa List vẫn cần defensive copy. Điền method tạo bản sao bất biến trong compact constructor.',
  code: 'record Order(String id, List<String> items) {\n    Order {\n        items = List.___(items);\n    }\n}',
  blanks: [['copyOf']],
  explain: '{{List.copyOf}} vừa tách khỏi list của caller vừa trả list không cho sửa, nên record thật sự bất biến ở mức cấu trúc list. Compact constructor gán lại tham số items, compiler tự gán field từ tham số ở cuối. Dùng {{Collections.unmodifiableList}} thì chỉ là view: caller sửa list gốc vẫn làm record đổi theo.'
},
{
  id: 'step-core-011',
  lesson: 'lesson-core-003',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Constructor chính đã copy. Chạm vào dòng vẫn làm rò rỉ tham chiếu của caller.',
  code: 'final class Transfer {\n    private final List<String> items;\n    Transfer(List<String> items) {\n        this.items = List.copyOf(items);\n    }\n    Transfer(List<String> items, String note) {\n        this.items = items;\n    }\n    List<String> items() {\n        return List.copyOf(items);\n    }\n}',
  bad: [7],
  explain: 'Dòng 7 ở constructor thứ hai gán thẳng list của caller vào field, nên caller sửa list gốc là Transfer đổi theo. Constructor chính (dòng 4) và getter (dòng 10) đều copy đúng. Defensive copy phải áp dụng ở mọi đường nhận dữ liệu: constructor, builder, factory method, setter.'
},
{
  id: 'step-core-012',
  lesson: 'lesson-core-004',
  heading: 'Cơ chế từng bước của BigDecimal',
  type: 'predict',
  prompt: 'Nhân hai BigDecimal. Kết quả và scale in ra?',
  code: 'import java.math.BigDecimal;\npublic class Main {\n  public static void main(String[] args) {\n    BigDecimal price = new BigDecimal("2.50");\n    BigDecimal qty = new BigDecimal("1.5");\n    BigDecimal total = price.multiply(qty);\n    System.out.println(total + " scale=" + total.scale());\n  }\n}',
  options: ['3.75 scale=2', '3.750 scale=3', '3.8 scale=1', '3.7500 scale=4'],
  answer: 1,
  explain: 'Phép nhân cộng scale của hai toán hạng: 2 + 1 = 3, unscaled 250 × 15 = 3750, nên kết quả là 3.750 với scale 3. BigDecimal không tự bỏ số 0 cuối (3.75) và không làm tròn (3.8) khi nhân. Nó cũng không tự đệm thêm số 0 (3.7500): scale của phép nhân luôn đúng bằng tổng hai scale, ở đây là 3.'
},
{
  id: 'step-core-013',
  lesson: 'lesson-core-004',
  heading: 'Quy tắc lưu trữ và production',
  type: 'predict',
  prompt: 'Vì sao không format tiền bằng stripTrailingZeros? Đoán output.',
  code: 'import java.math.BigDecimal;\npublic class Main {\n  public static void main(String[] args) {\n    BigDecimal v = new BigDecimal("1000.00").stripTrailingZeros();\n    System.out.println(v + " | " + v.toPlainString() + " | " + v.scale());\n  }\n}',
  options: ['1000 | 1000 | 0', '1000.00 | 1000.00 | 2', '1E+3 | 1E+3 | 3', '1E+3 | 1000 | -3'],
  answer: 3,
  explain: 'stripTrailingZeros bỏ hết số 0 cuối, kể cả của phần nguyên, nên 1000.00 thành unscaled 1 với scale -3. toString() của số có scale âm dùng ký pháp khoa học 1E+3, còn toPlainString() mới in 1000. Kết quả không phải scale 0 hay giữ nguyên scale 2; vì vậy phải format tiền ở lớp trình bày thay vì in thẳng toString().'
},
{
  id: 'step-core-014',
  lesson: 'lesson-core-004',
  heading: 'Làm tròn và phân bổ',
  type: 'predict',
  prompt: 'RoundingMode là chính sách nghiệp vụ. Đoạn code sau in ra gì?',
  code: 'import java.math.*;\npublic class Main {\n  public static void main(String[] args) {\n    BigDecimal a = new BigDecimal("2.345");\n    BigDecimal b = new BigDecimal("2.355");\n    System.out.println(a.setScale(2, RoundingMode.HALF_UP) + " "\n        + a.setScale(2, RoundingMode.HALF_EVEN) + " "\n        + b.setScale(2, RoundingMode.HALF_EVEN));\n  }\n}',
  options: ['2.35 2.35 2.36', '2.34 2.34 2.35', '2.35 2.34 2.35', '2.35 2.34 2.36'],
  answer: 3,
  explain: 'Tạo từ String nên 2.345 và 2.355 đúng là điểm giữa, không lệch nhị phân như double. HALF_UP gặp đúng nửa thì làm tròn lên: 2.345 thành 2.35. HALF_EVEN (banker\'s rounding) gặp đúng nửa thì làm tròn về chữ số chẵn: 2.345 thành 2.34 vì 4 chẵn, 2.355 thành 2.36 vì 5 lẻ nên lên 6. Phương án 2.35 2.35 2.36 là coi HALF_EVEN như HALF_UP; 2.35 2.34 2.35 là nghĩ HALF_EVEN luôn làm tròn xuống khi gặp 5; 2.34 2.34 2.35 là làm tròn xuống ở mọi điểm giữa, tức hành vi của HALF_DOWN. Vì số lần làm tròn lên và xuống cân bằng nhau, HALF_EVEN giảm thiên lệch khi cộng dồn nhiều khoản.'
},
{
  id: 'step-core-015',
  lesson: 'lesson-core-005',
  heading: 'String và pool',
  type: 'predict',
  prompt: 'Constant folding và String pool. Đoạn code in ra gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    String a = "ja" + "va";\n    String part = "ja";\n    String b = part + "va";\n    System.out.println((a == "java") + " " + (b == "java") + " " + b.equals("java"));\n  }\n}',
  options: ['true true true', 'false false true', 'true false true', 'false false false'],
  answer: 2,
  explain: '"ja" + "va" là biểu thức hằng nên compiler gộp thành literal "java" trong pool, vì vậy a == "java" là true. part không phải final nên part + "va" được nối lúc chạy và tạo String mới: == cho false nhưng equals vẫn true. Đừng dựa vào == dù có lúc nó tình cờ đúng; chỉ equals so nội dung.'
},
{
  id: 'step-core-016',
  lesson: 'lesson-core-005',
  heading: 'Cơ chế từng bước: StringBuilder hoạt động như thế nào',
  type: 'order',
  prompt: 'Sắp xếp những gì xảy ra khi nối chuỗi bằng StringBuilder trong vòng lặp.',
  lines: ['new StringBuilder(64): cấp sẵn buffer đủ chứa 64 ký tự', 'append(part) ghi vào cuối buffer, không tạo String mới', 'Buffer đầy: cấp mảng mới lớn hơn (khoảng gấp đôi) và copy nội dung cũ', 'Tiếp tục append các phần còn lại vào buffer mới', 'toString() tạo đúng một String từ nội dung buffer'],
  explain: 'Buffer được cấp trước theo capacity, rồi mỗi append ghi vào cuối buffer. Chỉ khi buffer đầy mới cấp mảng lớn hơn và copy, nên số lần copy ít hơn nhiều so với += (mỗi lần một String mới). toString() chạy một lần ở cuối để tạo String duy nhất.'
},
{
  id: 'step-core-017',
  lesson: 'lesson-core-005',
  heading: 'Cơ chế từng bước: StringBuilder hoạt động như thế nào',
  type: 'blank',
  prompt: 'Điền method ghi vào buffer và method tạo String cuối cùng.',
  code: 'StringBuilder sb = new StringBuilder(64);\nfor (String part : parts) {\n    sb.___(part);\n}\nString result = sb.___();',
  blanks: [['append'], ['toString']],
  explain: '{{append}} ghi thêm vào cuối buffer mutable, không tạo String trung gian. {{toString}} tạo String một lần duy nhất từ nội dung buffer. Nếu dùng {{concat}} hay += trong vòng lặp, mỗi lần lặp lại copy toàn bộ nội dung cũ, tổng chi phí thành O(n²).'
},
{
  id: 'step-core-018',
  lesson: 'lesson-core-005',
  heading: 'Chuẩn hoá và che dữ liệu',
  type: 'tapline',
  prompt: 'Số tài khoản có thể bắt đầu bằng số 0. Chạm vào 2 dòng vi phạm quy tắc chuẩn hoá và che dữ liệu.',
  code: 'String maskAccount(String raw) {\n    String digits = raw.replace(" ", "").replace("-", "");\n    long number = Long.parseLong(digits);\n    log.info("masking account={}", digits);\n    String s = String.valueOf(number);\n    return "****" + s.substring(s.length() - 4);\n}',
  bad: [3, 4],
  explain: 'Dòng 3 parse sang long, vi phạm quy tắc "tài khoản giữ số 0 đầu, không parse sang long": số tài khoản là định danh chứ không phải số. 000123 thành 123, lúc đó s.length() - 4 âm và substring ném StringIndexOutOfBoundsException; tài khoản từ 19 chữ số trở lên có thể vượt Long.MAX_VALUE và ném NumberFormatException. Dòng 4 ghi log giá trị gốc chưa mask: dữ liệu nhạy cảm đã rời khỏi luồng an toàn. Dòng 2 bỏ dấu cách và gạch nối là chuẩn hoá hợp lệ theo domain.'
},
{
  id: 'step-core-019',
  lesson: 'lesson-core-006',
  heading: 'Mặc định của Object: "tôi là tôi"',
  type: 'predict',
  prompt: 'P không override equals/hashCode. HashSet còn bao nhiêu phần tử?',
  code: 'import java.util.*;\nclass P { final int x; P(int x) { this.x = x; } }\npublic class Main {\n  public static void main(String[] args) {\n    Set<Object> set = new HashSet<>();\n    set.add(new P(1));\n    set.add(new P(1));\n    set.add(List.of(1));\n    set.add(List.of(1));\n    System.out.println(set.size());\n  }\n}',
  options: ['3', '2', '4', '1'],
  answer: 0,
  explain: 'P dùng equals/hashCode mặc định của Object (so danh tính), nên hai lần new P(1) là hai phần tử khác nhau. List.of(1) đã override equals/hashCode theo nội dung, nên lần thêm thứ hai bị coi là trùng. Tổng là 2 + 1 = 3. Chọn 2 là nghĩ P cũng so theo field x; chọn 4 là quên List đã override; chọn 1 là coi P(1) và List.of(1) cùng giá trị nên trùng nhau, trong khi equals của P so danh tính còn equals của List chỉ bằng một List khác, nên hai bên không bao giờ bằng nhau.'
},
{
  id: 'step-core-020',
  lesson: 'lesson-core-006',
  heading: 'Key mutable: lỗi "mất tiền trong map"',
  type: 'order',
  prompt: 'Key mutable trong HashMap. Sắp xếp các sự kiện dẫn tới lỗi "mất tiền trong map".',
  lines: ['put(k, "orders/1"): hashCode() = 7, entry được đặt vào bucket 7', 'Sửa k.currency = "EUR" khi k vẫn nằm trong map: hashCode() đổi thành 3', 'get(k) tính lại hashCode() = 3 nên chỉ tìm trong bucket 3', 'Bucket 3 trống: get trả null dù entry vẫn nằm ở bucket 7'],
  explain: 'Entry được đặt vào bucket theo hash lúc put. Sửa field tham gia hashCode sau khi put làm hash đổi, nên get tính lại hash và nhìn sai bucket. Bucket đó trống nên get trả null; remove(k) cũng vậy, nên entry cũ nằm mãi ở bucket 7 mà không ai tìm ra: vừa sai dữ liệu vừa rò rỉ bộ nhớ. Vì vậy field tính hash phải final.'
},
{
  id: 'step-core-021',
  lesson: 'lesson-core-006',
  heading: 'Hợp đồng equals: năm điều',
  type: 'blank',
  prompt: 'Hoàn thiện khuôn equals an toàn cho value type Money.',
  code: '@Override public boolean equals(Object o) {\n    if (this ___ o) return true;\n    if (!(o ___ Money m)) return false;\n    return amountMinor == m.amountMinor && currency.equals(m.currency);\n}',
  blanks: [['=='], ['instanceof']],
  explain: '{{this == o}} là đường tắt và đảm bảo tính phản xạ. {{o instanceof Money m}} (Java 16+) vừa kiểm tra kiểu vừa bind biến m, và trả false khi o là null nên không cần check null riêng. Viết {{this.equals(o)}} ở dòng 2 sẽ gọi đệ quy chính nó đến StackOverflowError.'
},
{
  id: 'step-core-022',
  lesson: 'lesson-core-006',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Customer là entity Hibernate có lazy proxy, email có thể null. Chạm vào 2 dòng gây lỗi trên production.',
  code: '@Override public boolean equals(Object o) {\n    if (this == o) return true;\n    if (o == null || getClass() != o.getClass()) return false;\n    Customer c = (Customer) o;\n    return id == c.id && email.equals(c.email);\n}',
  bad: [3, 5],
  explain: 'Dòng 3 so getClass(): proxy Hibernate là subclass sinh lúc chạy, nên entity thật so với proxy của chính nó luôn khác class và trả false âm thầm; dùng {{instanceof}}. Dòng 5 gọi email.equals khi email null thì ném NPE; dùng {{Objects.equals(email, c.email)}}. Dòng 5 còn đọc thẳng field của c: nếu c là proxy thì field của nó chưa được nạp, nên đọc qua getter an toàn hơn. Dòng 2 và dòng 4 đúng: cast an toàn sau khi đã kiểm tra kiểu.'
},
{
  id: 'step-core-023',
  lesson: 'lesson-core-006',
  heading: 'Money: invariant và phép cộng',
  type: 'blank',
  prompt: 'Cộng tiền kiểu long mà không để tràn số quay sang âm. Điền method của Math.',
  code: 'Money add(Money other) {\n    if (!currency.equals(other.currency))\n        throw new IllegalArgumentException("Khác tiền tệ");\n    return new Money(Math.___(amountMinor, other.amountMinor), currency);\n}',
  blanks: [['addExact']],
  explain: '{{Math.addExact}} ném {{ArithmeticException}} khi tổng vượt phạm vi long, thay vì lặng lẽ quay thành số âm như toán tử +. Trong nghiệp vụ tiền, lỗi ồn ào lúc cộng tốt hơn nhiều so với một số dư âm phát hiện sau một năm. {{Long.sum}} chỉ là a + b nên không kiểm tra tràn.'
},
{
  id: 'step-core-024',
  lesson: 'lesson-core-007',
  heading: 'try-with-resources vẫn là chỗ dễ mất thông tin',
  type: 'predict',
  prompt: 'Thân try ném lỗi, close() của cả hai resource cũng ném. Đoạn code in ra gì?',
  code: 'public class Main {\n  record R(String n) implements AutoCloseable {\n    public void close() { throw new IllegalStateException("close " + n); }\n  }\n  public static void main(String[] args) {\n    try (R a = new R("a"); R b = new R("b")) {\n      throw new RuntimeException("body");\n    } catch (RuntimeException e) {\n      System.out.print(e.getMessage());\n      for (Throwable s : e.getSuppressed()) System.out.print(" | " + s.getMessage());\n    }\n  }\n}',
  options: ['body | close a | close b', 'body | close b | close a', 'close a | body | close b', 'close a'],
  answer: 1,
  explain: 'Resource đóng theo thứ tự ngược lúc mở: b đóng trước, a đóng sau. Lỗi chính vẫn là lỗi của thân khối ("body"); lỗi của close() không thay thế nó mà được gắn vào getSuppressed() theo thứ tự xảy ra. Đáp án "close a" là hành vi của hai khối try/finally lồng nhau tự viết: lỗi của finally ngoài cùng (a.close) đè mất cả lỗi gốc lẫn lỗi close b.'
},
{
  id: 'step-core-025',
  lesson: 'lesson-core-007',
  heading: 'Wrap nhưng phải giữ cause',
  type: 'order',
  prompt: 'load() bọc SocketTimeoutException (ném ở dòng 4) thành IllegalStateException (ném ở dòng 6); main() gọi load() ở dòng 9. Sắp xếp các dòng stack trace đúng như JVM in ra.',
  lines: ['Exception in thread "main" java.lang.IllegalStateException: Order 42 load failed', 'at Main.load(Main.java:6)', 'at Main.main(Main.java:9)', 'Caused by: java.net.SocketTimeoutException: Read timed out', 'at Main.load(Main.java:4)', '... 1 more'],
  explain: 'JVM in exception ngoài cùng trước, frame trong cùng (nơi ném) đứng đầu rồi mới đến main. Sau đó là khối Caused by của cause cùng frame của nó; "... 1 more" nghĩa là các frame còn lại trùng với trace phía trên (ở đây là main). Nếu khi wrap không truyền cause thì cả khối Caused by biến mất, mà đó là thông tin quý nhất.'
},
{
  id: 'step-core-026',
  lesson: 'lesson-core-007',
  heading: 'Không nuốt exception',
  type: 'tapline',
  prompt: 'Chạm vào dòng khiến caller không phân biệt được "khách chưa có đơn" với "DB đang hỏng".',
  code: 'List<Order> loadOrders(long customerId) {\n    try {\n        return repo.findByCustomer(customerId);\n    } catch (DataAccessException e) {\n        return List.of();\n    }\n}',
  bad: [5],
  explain: 'Dòng 5 nuốt DataAccessException và trả list rỗng: caller, dashboard và alert đều thấy "không có đơn" thay vì lỗi. Bắt đúng loại DataAccessException ở dòng 4 không sai; cái sai là không ném tiếp. Hướng đúng: bọc thành exception nghiệp vụ có cause rồi ném, hoặc để nó lan lên boundary.'
},
{
  id: 'step-core-027',
  lesson: 'lesson-core-007',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Pod bị kill nhưng worker không chịu dừng. Chạm vào dòng gây ra lỗi.',
  code: 'void worker() {\n    while (running) {\n        try {\n            Task t = queue.take();\n            t.run();\n        } catch (InterruptedException e) {\n            log.warn("interrupted");\n        }\n    }\n}',
  bad: [7],
  explain: 'Dòng 7 nuốt InterruptedException mà không gọi {{Thread.currentThread().interrupt()}}: khi take() ném, cờ interrupt đã bị xoá, nên vòng while chạy tiếp như không có gì. Cách sửa: khôi phục cờ interrupt rồi thoát vòng lặp. queue.take() ở dòng 4 chặn chờ là đúng, chính nó là điểm nhận tín hiệu dừng.'
},
{
  id: 'step-core-028',
  lesson: 'lesson-core-007',
  heading: 'Mapping lỗi domain ra thế giới ngoài',
  type: 'blank',
  prompt: 'Điền HTTP status cho từng loại lỗi domain.',
  code: 'int status(Throwable e) {\n    if (e instanceof NotFoundException) return ___;\n    if (e instanceof IllegalArgumentException) return 400;\n    if (e instanceof BusinessRejectedException) return ___;\n    if (e instanceof ConflictException) return ___;\n    return 500;\n}',
  blanks: [['404'], ['422'], ['409']],
  explain: 'Không tìm thấy resource là 404. Nghiệp vụ bị từ chối (hạn mức, số dư) là 422: request đúng cú pháp nhưng không xử lý được, khác 400 dành cho lỗi validation. Conflict hoặc optimistic lock là 409 vì phiên bản dữ liệu đã đổi. Bảng trong bài còn 503 kèm Retry-After cho phụ thuộc tạm thời; mọi lỗi còn lại trả 500 kèm correlation id, không trả stack trace.'
},
{
  id: 'step-core-029',
  lesson: 'lesson-core-008',
  heading: 'Từ class chứa dữ liệu đến record',
  type: 'predict',
  prompt: 'Record tự sinh equals, accessor và toString. Đoạn code in ra gì?',
  code: 'public class Main {\n  record Money(long amount, String currency) { }\n  public static void main(String[] args) {\n    Money a = new Money(1000, "VND");\n    Money b = new Money(1000, "VND");\n    System.out.println(a.equals(b) + " " + a.amount() + " " + a);\n  }\n}',
  options: ['false 1000 Main$Money@1b6d3586', 'true 1000 Money(amount=1000, currency=VND)', 'Lỗi biên dịch: accessor phải là getAmount()', 'true 1000 Money[amount=1000, currency=VND]'],
  answer: 3,
  explain: 'Record sinh equals theo tất cả component nên hai Money cùng giá trị là bằng nhau. Accessor tên là amount() (không có tiền tố get), và toString có dạng Money[amount=1000, currency=VND] với ngoặc vuông. Dạng ngoặc tròn là toString của Lombok @Data, còn Money@hash là toString mặc định của Object.'
},
{
  id: 'step-core-030',
  lesson: 'lesson-core-008',
  heading: 'Bất biến nông: record không tự bảo vệ nội dung bên trong',
  type: 'predict',
  prompt: 'Record chứa List không copy. Sửa list gốc sau khi đã cho record vào HashSet, kết quả in ra?',
  code: 'import java.util.*;\npublic class Main {\n  record Basket(String id, List<String> items) { }\n  public static void main(String[] args) {\n    List<String> items = new ArrayList<>(List.of("a"));\n    Basket b = new Basket("b1", items);\n    Set<Basket> set = new HashSet<>();\n    set.add(b);\n    items.add("x");\n    System.out.println(b.items().size() + " " + set.contains(b));\n  }\n}',
  options: ['1 true', '2 true', '2 false', '1 false'],
  answer: 2,
  explain: 'Field final chỉ cố định tham chiếu; record và caller cùng trỏ một ArrayList, nên b.items().size() là 2. hashCode của record tính theo nội dung list, nên sau khi sửa, contains(b) dùng hash mới, không khớp hash đã lưu lúc add, và trả false: object "mất tích" dù vẫn nằm trong set. Thêm {{items = List.copyOf(items)}} vào compact constructor thì kết quả là 1 true.'
},
{
  id: 'step-core-031',
  lesson: 'lesson-core-008',
  heading: 'Sealed interface: niêm phong danh sách kiểu con',
  type: 'order',
  prompt: 'Sắp xếp luồng một lệnh thanh toán bị từ chối, từ lúc gọi tới lúc có PaymentResult.',
  lines: ['Service gửi POST /pay (số tiền, mã đơn hàng) tới Bank Gateway', 'Bank Gateway xin ngân hàng ủy quyền thẻ (authorization)', 'Ngân hàng trả mã từ chối giao dịch cho Bank Gateway', 'Bank Gateway trả Service HTTP 200 kèm kết quả DECLINED', 'Service chuyển kết quả thành record Declined của PaymentResult'],
  explain: 'Kết quả từ chối đi ngược từ ngân hàng về gateway rồi về Service. Gateway trả 200 vì cuộc gọi HTTP thành công, còn kết quả nghiệp vụ là DECLINED. Service dịch kết quả đó thành đúng một subtype của sealed PaymentResult, nên không bao giờ phải trả null hay cờ boolean.'
},
{
  id: 'step-core-032',
  lesson: 'lesson-core-008',
  heading: 'Sealed interface: niêm phong danh sách kiểu con',
  type: 'blank',
  prompt: 'Điền từ khoá niêm phong danh sách subtype và từ khoá để record tham gia interface.',
  code: 'sealed interface PaymentResult ___ Success, Declined, Failed {\n    long amount();\n}\nrecord Success(long amount, String reference, long fee) ___ PaymentResult { }',
  blanks: [['permits'], ['implements']],
  explain: '{{permits}} liệt kê đúng những kiểu được phép implement PaymentResult; class khác implement sẽ bị compiler từ chối. Record tham gia interface bằng {{implements}} như class thường, nhưng không được extends class khác vì đã ngầm kế thừa java.lang.Record. Record ngầm định final nên thoả yêu cầu final/sealed/non-sealed của subtype.'
},
{
  id: 'step-core-033',
  lesson: 'lesson-core-008',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Chạm vào dòng làm lộ số thẻ (PAN) ra log.',
  code: 'record CardPayment(String orderId, String pan, long amount) {\n    CardPayment {\n        Objects.requireNonNull(orderId, "orderId");\n        if (amount <= 0) throw new IllegalArgumentException("amount");\n    }\n}\nvoid charge(CardPayment p) {\n    log.info("charge request {}", p);\n    gateway.charge(p.pan(), p.amount());\n}',
  bad: [8],
  explain: 'Dòng 8 log cả record p, mà toString tự sinh in toàn bộ component, kể cả pan. Compact constructor (dòng 2 đến 5) validate đúng, và dòng 9 truyền pan cho gateway là cần thiết. Cách sửa: override toString để mask pan, hoặc chỉ log orderId và amount.'
},
{
  id: 'step-core-034',
  lesson: 'lesson-core-009',
  heading: 'Chặn dữ liệu sai ở cửa vào',
  type: 'predict',
  prompt: 'Message của NPE từ Objects.requireNonNull. Đoạn code in ra gì?',
  code: 'import java.util.Objects;\npublic class Main {\n  public static void main(String[] args) {\n    String user = null;\n    try { Objects.requireNonNull(user, "user"); }\n    catch (NullPointerException e) { System.out.print(e.getMessage() + " | "); }\n    try { Objects.requireNonNull(user); }\n    catch (NullPointerException e) { System.out.print(e.getMessage() + " | "); }\n    System.out.println(Objects.requireNonNullElse(user, "khach"));\n  }\n}',
  options: ['user | null | khach', 'user | user | khach', 'null | null | null', 'user | Cannot invoke because "user" is null | khach'],
  answer: 0,
  explain: 'requireNonNull(x, "user") ném NPE với message "user". Bản không có message ném NPE với message null, vì helpful NPE message (JEP 358, bật mặc định từ JDK 15) chỉ áp dụng cho NPE do JVM sinh ra, không áp dụng cho NPE được ném tường minh. requireNonNullElse trả giá trị dự phòng "khach" khi user null; bài học rút ra là luôn truyền message để log có ích.'
},
{
  id: 'step-core-035',
  lesson: 'lesson-core-009',
  heading: 'Ba cách tạo, và chuỗi xử lý thay cho null-check lồng nhau',
  type: 'blank',
  prompt: 'lookupAddress trả về Optional<Address>. Điền method để không bị lồng Optional trong Optional.',
  code: '// lookupAddress(User u) trả về Optional<Address>\nOptional<User> userOpt = findUser(id);\nOptional<Address> addr = userOpt.___(u -> lookupAddress(u));',
  blanks: [['flatMap']],
  explain: '{{flatMap}} nhận hàm trả Optional và làm phẳng kết quả thành Optional<Address>. Dùng {{map}} ở đây sẽ ra Optional<Optional<Address>>, không gán được cho addr. {{map}} hợp với hàm trả giá trị thường (kể cả null), còn {{flatMap}} hợp với hàm đã trả Optional.'
},
{
  id: 'step-core-036',
  lesson: 'lesson-core-009',
  heading: 'Ba cách tạo, và chuỗi xử lý thay cho null-check lồng nhau',
  type: 'order',
  prompt: 'Sắp xếp chuỗi Optional lấy tên thành phố từ id: id → user → address → city, bỏ chuỗi trắng, mặc định "-".',
  lines: ['Optional.ofNullable(id)', '.map(k -> users.get(k))', '.map(User::address)', '.map(Address::city)', '.filter(c -> !c.isBlank())', '.orElse("-")'],
  explain: 'Chuỗi bắt đầu bằng ofNullable(id) để id null cũng an toàn, rồi mỗi map đi xuống một tầng theo đúng quan hệ dữ liệu. filter đặt sau khi đã có city để loại chuỗi trắng, và orElse đứng cuối vì nó trả về giá trị, kết thúc chuỗi. Giá trị mặc định là hằng số "-" nên dùng orElse là đủ, không cần orElseGet.'
},
{
  id: 'step-core-037',
  lesson: 'lesson-core-009',
  heading: 'Pitfall production',
  type: 'predict',
  prompt: 'HashMap và Map.of xử lý key null khác nhau. Đoạn code in ra gì?',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Map<String, String> hm = new HashMap<>(Map.of("a", "b"));\n    System.out.print(hm.get(null) + " | ");\n    try { System.out.println(Map.of("a", "b").get(null)); }\n    catch (NullPointerException e) { System.out.println("NPE"); }\n  }\n}',
  options: ['null | null', 'null | NPE', 'NPE | NPE', 'NPE | null'],
  answer: 1,
  explain: 'HashMap cho phép key null, get(null) trả null vì không có mapping nào cho null. Map bất biến tạo bởi Map.of cấm null, kể cả khi tra: get(null) ném NullPointerException. Vì vậy chuỗi lookup nên viết {{Optional.ofNullable(id).map(k -> users.get(k))}}, không đưa null thẳng vào get.'
},
{
  id: 'step-core-038',
  lesson: 'lesson-core-009',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Chạm vào dòng phá hợp đồng của kiểu trả về Optional.',
  code: 'Optional<User> findUser(String id) {\n    if (id == null) {\n        return null;\n    }\n    return Optional.ofNullable(users.get(id));\n}',
  bad: [3],
  explain: 'Dòng 3 trả null từ method khai báo Optional: caller tin rằng không cần kiểm tra và NPE nổ ngay khi gọi .map hay .orElse. Trả {{Optional.empty()}} mới đúng hợp đồng. Dòng 5 dùng ofNullable nên an toàn khi users.get(id) trả null.'
},
{
  id: 'step-core-039',
  lesson: 'lesson-core-010',
  heading: 'Vì sao ba method phải thống nhất',
  type: 'blank',
  prompt: 'Điền tên class có method so sánh số nguyên an toàn, thay cho phép trừ {{priority - other.priority}}.',
  code: 'record Job(String id, int priority) implements Comparable<Job> {\n    public int compareTo(Job other) {\n        // không viết priority - other.priority: phép trừ có thể tràn số\n        return ___.compare(priority, other.priority);\n    }\n}',
  blanks: [['Integer', 'Long']],
  explain: '**Đáp án: Integer.** {{Integer.compare(a, b)}} trả số âm, 0 hoặc dương mà không tính hiệu, nên không bao giờ tràn. Với phép trừ, {{Integer.MAX_VALUE - (-1)}} tràn thành {{-2147483648}} (đã chạy thử trên JDK 17), tức job ưu tiên cao nhất bị xếp như nhỏ nhất và {{TreeMap}} đặt key sai chỗ. {{Long.compare}} cũng đúng nhờ nới kiểu int sang long, nhưng {{Integer.compare}} là cách viết tự nhiên cho field int; {{Math}} không có method {{compare}}.'
},
{
  id: 'step-core-040',
  lesson: 'lesson-core-010',
  heading: 'Ranh giới dữ liệu và thứ tự nghiệp vụ',
  type: 'predict',
  prompt: 'Cùng hai tenant {{Acme}} và {{ACME}}, một map dùng hash, một map dùng comparator không phân biệt hoa thường. Đoán kết quả in ra.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Map<String, Integer> hash = new HashMap<>();\n    Map<String, Integer> tree = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);\n    for (String t : List.of("Acme", "ACME")) {\n      hash.put(t, 1);\n      tree.put(t, 2);\n    }\n    System.out.println(hash.size() + " " + tree.size() + " " + tree.keySet());\n  }\n}',
  options: [
    '2 1 [Acme]',
    '2 1 [ACME]',
    '2 2 [ACME, Acme]',
    '1 1 [Acme]'
  ],
  answer: 0,
  explain: '**Đáp án đúng: 2 1 [Acme].** {{HashMap}} dùng {{String.equals}} nên {{Acme}} và {{ACME}} là hai key. {{TreeMap}} với {{CASE_INSENSITIVE_ORDER}} thấy compare bằng 0 nên coi là cùng key: lần put thứ hai chỉ thay value và **giữ nguyên key đã có** ({{Acme}}). Vì vậy **[ACME]** sai (key không bị thay), **2 2** sai vì comparator đã gộp hai key, **1 1** sai vì {{HashMap}} không biết gì về comparator. Đây là lý do phải chuẩn hoá mã ở constructor chứ không chỉ trong {{compareTo}}.'
},
{
  id: 'step-core-041',
  lesson: 'lesson-core-010',
  heading: 'Các lỗi thường gặp',
  type: 'tapline',
  prompt: 'Nghiệp vụ ghi rõ tenant phân biệt hoa thường. Chạm vào dòng phá hợp đồng "bằng nhau thì phải cùng hash" (đánh số dòng từ 1).',
  code: '// Nghiệp vụ: tenant phân biệt hoa thường, "Acme" khác "ACME"\nfinal class TenantKey {\n    private final String tenant, order;\n    TenantKey(String tenant, String order) {\n        this.tenant = Objects.requireNonNull(tenant);\n        this.order = Objects.requireNonNull(order);\n    }\n    @Override public boolean equals(Object o) {\n        if (!(o instanceof TenantKey k)) return false;\n        return tenant.equalsIgnoreCase(k.tenant) && order.equals(k.order);\n    }\n    @Override public int hashCode() {\n        return Objects.hash(tenant, order);\n    }\n}',
  bad: [10],
  explain: '**Dòng 10 là lỗi.** {{equalsIgnoreCase}} coi {{Acme}} bằng {{ACME}}, trong khi {{hashCode}} ở dòng 13 tính trên chuỗi gốc nên hai key "bằng nhau" có hash khác nhau và {{HashMap.get}} có thể trượt. Nó còn trái quy tắc nghiệp vụ ở dòng 1. Dòng 13 tự nó không sai: nó dùng đúng hai field và phân biệt hoa thường như nghiệp vụ yêu cầu; cách sửa là dùng {{tenant.equals(k.tenant)}}, hoặc nếu nghiệp vụ đổi thì chuẩn hoá tenant ngay trong constructor để cả ba method dùng cùng một giá trị.'
},
{
  id: 'step-core-042',
  lesson: 'lesson-core-010',
  heading: 'Liên hệ phỏng vấn',
  type: 'order',
  prompt: 'Sắp xếp các bước thiết kế một composite key như khi trả lời phỏng vấn.',
  lines: [
    'Chốt định nghĩa giá trị: field nào làm hai bản ghi là cùng một bản ghi (tenant, order)',
    'Hỏi nghiệp vụ về hoa thường và null, chuẩn hoá và validate ngay trong constructor, giữ field final',
    'Viết equals và hashCode trên đúng tập field đã chuẩn hoá',
    'Viết compareTo so lần lượt từng field, trả 0 đúng khi equals trả true',
    'Test lookup bằng object mới cùng dữ liệu và hành vi thay thế của TreeMap'
  ],
  explain: '**Thứ tự đúng:** định nghĩa giá trị trước, vì mọi method sau đều phải dùng đúng tập field đó; chuẩn hoá ở constructor để cả ba method nhìn cùng một giá trị; rồi mới viết equals/hashCode, compareTo, và cuối cùng là test. Viết compareTo trước equals dễ dẫn tới hai định nghĩa "bằng nhau" khác nhau. Chuẩn hoá sau khi đã viết equals (hoặc chỉ trong compareTo) chính là lỗi làm TreeMap gộp key mà HashMap giữ tách. Test phải đứng cuối vì nó kiểm cả hai hợp đồng trên code đã hoàn chỉnh.'
},
{
  id: 'step-core-043',
  lesson: 'lesson-core-011',
  heading: 'Tham chiếu giống như chìa khóa cùng mở một ngăn kéo',
  type: 'blank',
  prompt: 'Điền method của {{List}} để field không còn dùng chung tham chiếu với list của caller.',
  code: 'final class RequestSnapshot {\n    private final List<String> tags;\n    RequestSnapshot(List<String> tags) {\n        // cắt alias: caller sửa list gốc không ảnh hưởng snapshot\n        this.tags = List.___(Objects.requireNonNull(tags));\n    }\n    List<String> tags() { return tags; }\n}',
  blanks: [['copyOf']],
  explain: '**Đáp án: copyOf.** {{List.copyOf}} tạo list bất biến mới chứa các phần tử hiện tại, nên field và biến của caller không còn trỏ tới cùng một {{ArrayList}}; vì bản copy bất biến nên accessor trả thẳng field vẫn an toàn. {{List.of}} nhận các phần tử rời chứ không nhận một collection. {{Collections.unmodifiableList}} chỉ là view nhìn vào list gốc, còn {{new ArrayList<>(tags)}} tách được alias nhưng vẫn mutable nên accessor lại phải copy.'
},
{
  id: 'step-core-044',
  lesson: 'lesson-core-011',
  heading: 'Bất biến cần bảo vệ cả hai chiều',
  type: 'tapline',
  prompt: 'Class đã copy list khi nhận vào, nhưng snapshot vẫn bị sửa từ bên ngoài. Chạm vào dòng làm lộ trạng thái nội bộ.',
  code: 'final class ReportRequest {\n    private final String id;\n    private final List<String> filters;\n    ReportRequest(String id, List<String> filters) {\n        this.id = Objects.requireNonNull(id);\n        this.filters = new ArrayList<>(filters);\n    }\n    String id() { return id; }\n    List<String> filters() { return filters; }\n}',
  bad: [9],
  explain: '**Dòng 9 là lỗi.** Field là một {{ArrayList}} nội bộ, accessor trả thẳng nó nên caller gọi {{request.filters().add(...)}} hay {{clear()}} là sửa luôn snapshot: đây là chiều "trả ra" bị hở. Dòng 6 không sai: nó copy khi nhận vào nên list gốc của caller không còn alias. Cách sửa gọn nhất là đổi dòng 6 thành {{List.copyOf(filters)}} (accessor trả thẳng được), hoặc giữ dòng 6 và cho dòng 9 trả {{List.copyOf(filters)}}. Dòng 8 an toàn vì {{String}} bất biến.'
},
{
  id: 'step-core-045',
  lesson: 'lesson-core-011',
  heading: 'Validation và lỗi ở đúng thời điểm',
  type: 'predict',
  prompt: 'List đầu vào có một phần tử null. Đoán kết quả in ra.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> input = new ArrayList<>(List.of("a"));\n    input.add(null);\n    try {\n      List<String> snap = List.copyOf(input);\n      System.out.println("size=" + snap.size());\n    } catch (RuntimeException e) {\n      System.out.println(e.getClass().getSimpleName());\n    }\n  }\n}',
  options: [
    'size=2',
    'size=1',
    'NullPointerException',
    'UnsupportedOperationException'
  ],
  answer: 2,
  explain: '**Đáp án đúng: NullPointerException.** {{List.copyOf}} từ chối phần tử null ngay lúc tạo snapshot, nên lỗi nổ tại biên nhận dữ liệu thay vì muộn hơn ở nơi đọc. **size=2** sai vì copyOf không giữ null như {{new ArrayList<>(input)}}; **size=1** sai vì nó không âm thầm lọc bỏ null. **UnsupportedOperationException** chỉ xảy ra khi gọi add/remove trên snapshot, còn ở đây chưa có lệnh sửa nào.'
},
{
  id: 'step-core-046',
  lesson: 'lesson-core-011',
  heading: 'Ví dụ đời thực',
  type: 'order',
  prompt: 'Sắp xếp các bước điều tra và sửa lỗi báo cáo thiếu filter khi chạy nền.',
  lines: [
    'Triệu chứng: báo cáo thiếu dữ liệu, worker chỉ thấy 3 filter dù log nhận request ghi đủ 12',
    'So snapshot request lúc enqueue với tham số lúc worker thực sự chạy',
    'Tái hiện: sửa list gốc ngay sau khi tạo request và thấy request đổi theo',
    'Sửa: copy tại constructor, validate phần tử, chỉ trả list bất biến',
    'Kiểm chứng bằng test lặp lại: 12 filter giữ nguyên suốt thời gian chờ trong hàng đợi'
  ],
  explain: '**Thứ tự đúng:** triệu chứng, so sánh dữ liệu hai thời điểm, tái hiện, sửa, rồi kiểm chứng. Sửa trước khi tái hiện được thì không chứng minh được aliasing là nguyên nhân; tái hiện trước khi so snapshot thì chưa biết phải sửa list nào. Bước kiểm chứng phải đứng cuối vì nó đo hành vi của bản đã sửa, không phải của bản lỗi.'
},
{
  id: 'step-core-047',
  lesson: 'lesson-core-012',
  heading: 'Exception là gì và vì sao cần phân loại',
  type: 'order',
  prompt: 'Sắp xếp điều JVM làm từ lúc một exception được ném ra tới khi không ai bắt nó.',
  lines: [
    'Code gọi throw với một object exception',
    'JVM dừng thực thi tại điểm ném, các lệnh phía sau không chạy',
    'JVM tìm khối catch phù hợp trên call stack, tháo dần các frame ở giữa',
    'Không có catch nào khớp: JVM gọi uncaught exception handler của thread, rồi thread kết thúc'
  ],
  explain: '**Thứ tự đúng:** ném, dừng tại chỗ, dò call stack để tìm catch, và chỉ khi dò hết mà không thấy mới tới uncaught exception handler; handler chạy ngay trên thread đó, xong thì thread mới kết thúc. Handler không thể chạy trước khi dò stack, vì nếu một frame phía trên có catch khớp thì luồng tiếp tục bình thường ở đó. Cũng không có chuyện JVM chạy nốt các lệnh sau throw rồi mới đi tìm catch: đó chính là "đường tắt" khiến tài nguyên cần được đóng bằng finally hoặc try-with-resources.'
},
{
  id: 'step-core-048',
  lesson: 'lesson-core-012',
  heading: 'Exception là gì và vì sao cần phân loại',
  type: 'tapline',
  prompt: 'Gateway lỗi, service ném {{PaymentException}}, nhưng đơn vẫn bị đánh dấu đã thanh toán trong DB. Quy ước của team: {{@Transactional}} luôn để cấu hình mặc định, không khai báo {{rollbackFor}} (Spring Boot 3.x). Chạm vào dòng là gốc rễ.',
  code: 'class PaymentException extends Exception {\n    PaymentException(String msg, Throwable cause) { super(msg, cause); }\n}\n\n@Transactional\npublic void pay(Order order) throws PaymentException {\n    orderRepository.markPaid(order.id());\n    try {\n        gateway.charge(order);\n    } catch (IOException e) {\n        throw new PaymentException("Charge lỗi cho đơn " + order.id(), e);\n    }\n}',
  bad: [1],
  explain: '**Dòng 1 là gốc rễ.** {{PaymentException}} kế thừa {{Exception}} nên là checked exception, và {{@Transactional}} mặc định chỉ rollback với {{RuntimeException}} hoặc {{Error}}: transaction vẫn commit lệnh {{markPaid}} ở dòng 7. Dòng 11 làm đúng việc của nó (bọc lỗi và giữ cause {{e}}), còn dòng 5 đúng quy ước của team. Cách sửa: cho exception kế thừa {{RuntimeException}}. Nếu không có quy ước đó thì {{@Transactional(rollbackFor = PaymentException.class)}} cũng chặn được lỗi, nhưng mọi method ném exception này đều phải nhớ khai báo, quên một chỗ là lỗi quay lại.'
},
{
  id: 'step-core-049',
  lesson: 'lesson-core-012',
  heading: 'try-with-resources và suppressed exception',
  type: 'predict',
  prompt: 'Thân khối chạy xong bình thường, nhưng cả hai {{close()}} đều ném lỗi. Đoán kết quả in ra.',
  code: 'public class Main {\n  record Res(String name) implements AutoCloseable {\n    public void close() { throw new IllegalStateException(name + "_CLOSE_FAIL"); }\n  }\n  public static void main(String[] args) {\n    try (Res out = new Res("OUT"); Res in = new Res("IN")) {\n      System.out.println("work ok");\n    } catch (IllegalStateException e) {\n      Throwable[] s = e.getSuppressed();\n      System.out.println(e.getMessage() + " suppressed=" + s.length + " " + s[0].getMessage());\n    }\n  }\n}',
  options: [
    'work ok rồi OUT_CLOSE_FAIL suppressed=1 IN_CLOSE_FAIL',
    'work ok rồi IN_CLOSE_FAIL suppressed=1 OUT_CLOSE_FAIL',
    'work ok rồi ArrayIndexOutOfBoundsException (không có suppressed)',
    'Chỉ in IN_CLOSE_FAIL suppressed=1 OUT_CLOSE_FAIL, không có work ok'
  ],
  answer: 1,
  explain: '**Đáp án đúng: work ok rồi IN_CLOSE_FAIL suppressed=1 OUT_CLOSE_FAIL.** Resource được đóng theo thứ tự ngược khai báo nên {{in}} đóng trước; thân không lỗi nên lỗi của {{in.close()}} thành lỗi chính, và lỗi của {{out.close()}} đóng sau được gắn vào suppressed của nó. Phương án OUT là lỗi chính sai vì nhầm thứ tự đóng. Phương án không có suppressed sai vì lỗi close sau không bị vứt đi mà được {{addSuppressed}}. Và {{work ok}} vẫn in vì close chỉ chạy sau khi thân khối xong.'
},
{
  id: 'step-core-050',
  lesson: 'lesson-core-012',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Code cũ dùng finally thay vì try-with-resources, và cả thân lẫn finally đều ném lỗi. Đoán kết quả in ra.',
  code: 'public class Main {\n  static void save() {\n    try {\n      throw new IllegalStateException("duplicate key");\n    } finally {\n      throw new IllegalStateException("disk full");\n    }\n  }\n  public static void main(String[] args) {\n    try { save(); } catch (IllegalStateException e) {\n      System.out.println(e.getMessage() + " suppressed=" + e.getSuppressed().length);\n    }\n  }\n}',
  options: [
    'duplicate key suppressed=1',
    'disk full suppressed=1',
    'duplicate key suppressed=0',
    'disk full suppressed=0'
  ],
  answer: 3,
  explain: '**Đáp án đúng: disk full suppressed=0.** Exception ném trong {{finally}} thay thế hoàn toàn exception đang lan ra từ khối try, nên lỗi nghiệp vụ "duplicate key" biến mất không để lại dấu vết. Hai phương án có suppressed=1 sai vì chỉ try-with-resources mới tự gọi {{addSuppressed}}; finally viết tay thì không. Phương án "duplicate key" sai vì lỗi gốc đã bị che. Đây đúng là tình huống batch job trong bài: log chỉ thấy "disk full", mất lỗi duplicate key.'
},
{
  id: 'step-core-051',
  lesson: 'lesson-core-013',
  heading: 'Vì sao cần generic và vì sao nó invariant',
  type: 'predict',
  prompt: 'Mảng Java là covariant. Đoán kết quả khi biên dịch và chạy.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    Object[] arr = new Integer[2];\n    arr[0] = 1;\n    try {\n      arr[1] = "hai";\n      System.out.println("ok " + arr.length);\n    } catch (RuntimeException e) {\n      System.out.println(e.getClass().getSimpleName());\n    }\n  }\n}',
  options: [
    'ok 2',
    'ClassCastException',
    'ArrayStoreException',
    'Lỗi biên dịch ở dòng gán "hai"'
  ],
  answer: 2,
  explain: '**Đáp án đúng: ArrayStoreException.** {{Integer[]}} gán được cho {{Object[]}} nên compiler cho phép ghi một {{String}}, nhưng mảng nhớ kiểu phần tử thật ở runtime và chặn phép ghi bằng {{ArrayStoreException}}. Không có lỗi biên dịch vì kiểu tĩnh là {{Object[]}}; không phải {{ClassCastException}} vì lỗi xảy ra lúc ghi chứ không phải lúc ép kiểu; và **ok 2** sai vì dòng println không chạy tới. Generic chọn invariant để chặn loại lỗi này ngay ở compile-time.'
},
{
  id: 'step-core-052',
  lesson: 'lesson-core-013',
  heading: 'Hạn chế: type erasure',
  type: 'predict',
  prompt: 'Đoán kết quả in ra.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> a = new ArrayList<>();\n    List<Integer> b = new ArrayList<>();\n    System.out.println(a.getClass() == b.getClass());\n    System.out.println(a.getClass().getName());\n  }\n}',
  options: [
    'true rồi java.util.ArrayList',
    'false rồi java.util.ArrayList',
    'true rồi java.util.ArrayList<String>',
    'Lỗi biên dịch vì hai Class khác kiểu'
  ],
  answer: 0,
  explain: '**Đáp án đúng: true rồi java.util.ArrayList.** Do type erasure, {{ArrayList<String>}} và {{ArrayList<Integer>}} là cùng một class ở runtime, nên {{getClass()}} trả cùng một object {{Class}} và tên không mang tham số kiểu. **false** sai vì không có class riêng cho từng tham số kiểu; tên có {{<String>}} sai vì thông tin đó đã bị xoá. Cũng không có lỗi biên dịch: {{getClass()}} trả {{Class<? extends List>}} cho cả hai, so sánh bằng {{==}} hợp lệ.'
},
{
  id: 'step-core-053',
  lesson: 'lesson-core-013',
  heading: 'Ví dụ đời thực',
  type: 'blank',
  prompt: 'Điền wildcard để thư viện báo cáo nhận thẳng {{List<Integer>}}, {{List<Long>}} hay {{List<Double>}} mà không cần copy.',
  code: 'static double sum(Collection<? ___ Number> xs) {\n    double total = 0;\n    for (Number x : xs) total += x.doubleValue();\n    return total;\n}\n// gọi được: sum(List.of(1, 2)), sum(List.of(3L)), sum(List.of(0.5))',
  blanks: [['extends']],
  explain: '**Đáp án: extends.** {{xs}} chỉ được đọc ra (producer), nên {{Collection<? extends Number>}} chấp nhận collection của mọi kiểu con của {{Number}} và mỗi phần tử đọc ra chắc chắn là {{Number}}. Dùng {{super}} thì {{List<Integer>}} không còn hợp lệ ({{Integer}} không phải cha của {{Number}}) và phần tử đọc ra chỉ là {{Object}}. Bỏ wildcard ({{Collection<Number>}}) thì do invariant, caller phải copy sang {{List<Number>}} trước khi gọi.'
},
{
  id: 'step-core-054',
  lesson: 'lesson-core-013',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Code biên dịch được (chỉ có warning unchecked) nhưng ném {{ClassCastException}} ở vòng lặp dòng 5. Có 2 dòng cùng gây ra lỗi; chạm vào chúng.',
  code: 'List<String> names = new ArrayList<>();\nnames.add("An");\nList raw = names;\nraw.add(42);\nfor (String n : names) {\n    System.out.println(n.length());\n}',
  bad: [3, 4],
  explain: '**Dòng 3 và 4.** Dòng 3 gán list vào raw type {{List}}, tắt kiểm tra kiểu; dòng 4 nhờ đó chèn {{Integer}} vào một list mà ai cũng tin chỉ chứa {{String}}. Exception chỉ nổ ở dòng 5, khi vòng lặp ép phần tử thứ hai sang {{String}}: nơi nổ cách xa nơi gây lỗi, đúng kiểu bug mà raw type tạo ra. Dòng 5 và 6 là code đúng, chúng chỉ là nạn nhân; cách sửa là không dùng raw type để compiler chặn {{add(42)}} ngay từ đầu.'
},
{
  id: 'step-core-055',
  lesson: 'lesson-core-014',
  heading: 'BigDecimal lưu số dưới hai phần',
  type: 'predict',
  prompt: 'In unscaled value và scale trước và sau {{setScale(3)}}. Đoán kết quả.',
  code: 'import java.math.BigDecimal;\npublic class Main {\n  public static void main(String[] args) {\n    BigDecimal a = new BigDecimal("1.50");\n    BigDecimal b = a.setScale(3);\n    System.out.println(a.unscaledValue() + "/" + a.scale() + " " + b.unscaledValue() + "/" + b.scale());\n  }\n}',
  options: [
    '1.50/2 1.500/3',
    '15/1 150/2',
    '150/2 150/3',
    '150/2 1500/3'
  ],
  answer: 3,
  explain: '**Đáp án đúng: 150/2 1500/3.** {{"1.50"}} được lưu đúng như viết: unscaled 150, scale 2 (150 / 10^2). {{setScale(3)}} giữ nguyên trị số nên phải nhân unscaled lên 10 thành 1500 với scale 3. **15/1** sai vì BigDecimal tạo từ chuỗi không tự bỏ số 0 cuối; **150/3** sai vì khi đó giá trị thành 0.150; **1.50/2** sai vì {{unscaledValue()}} là {{BigInteger}}, không có dấu phẩy.'
},
{
  id: 'step-core-056',
  lesson: 'lesson-core-014',
  heading: 'Viễn thực tế: chia tiền và lỗi 1 xu',
  type: 'predict',
  prompt: 'Làm tròn 2.5 và 3.5 về số nguyên bằng HALF_UP và HALF_EVEN. Đoán kết quả (dạng HALF_UP/HALF_EVEN).',
  code: 'import java.math.*;\npublic class Main {\n  public static void main(String[] args) {\n    StringBuilder out = new StringBuilder();\n    for (String s : new String[] {"2.5", "3.5"}) {\n      BigDecimal v = new BigDecimal(s);\n      out.append(v.setScale(0, RoundingMode.HALF_UP)).append("/")\n         .append(v.setScale(0, RoundingMode.HALF_EVEN)).append(" ");\n    }\n    System.out.println(out.toString().trim());\n  }\n}',
  options: [
    '3/3 4/4',
    '3/2 4/4',
    '2/2 4/4',
    '3/2 4/3'
  ],
  answer: 1,
  explain: '**Đáp án đúng: 3/2 4/4.** HALF_UP đẩy phần .5 lên nên 2.5 thành 3 và 3.5 thành 4. HALF_EVEN (banker rounding) chọn số chẵn gần nhất khi đúng giữa: 2.5 về 2, 3.5 lên 4, nhờ vậy khi cộng dồn nhiều lần sai số không lệch về một phía. **3/3** coi hai mode như nhau; **2/2** nhầm HALF_UP với làm tròn xuống; **4/3** nhầm HALF_EVEN thành "luôn về số nhỏ hơn".'
},
{
  id: 'step-core-057',
  lesson: 'lesson-core-014',
  heading: 'Viễn thực tế: chia tiền và lỗi 1 xu',
  type: 'order',
  prompt: 'Sắp xếp các bước chia hoá đơn 10.000 VND thành 3 kỳ mà không mất đồng nào.',
  lines: [
    'Chia 10000 cho 3 với scale 0 và RoundingMode.HALF_UP: mỗi kỳ 3333',
    'Nhân lại để biết tổng đã phân bổ: 3333 × 3 = 9999',
    'Tính phần dư: 10000 − 9999 = 1',
    'Cộng phần dư vào một kỳ, ví dụ kỳ cuối: 3333, 3333, 3334',
    'Kiểm tra tổng các kỳ bằng đúng 10000 trước khi lưu'
  ],
  explain: '**Thứ tự đúng:** chia có scale và RoundingMode, nhân lại, tính phần dư, phân bổ phần dư, rồi kiểm tra tổng. Không thể tính phần dư trước khi biết mỗi kỳ được bao nhiêu sau làm tròn. Bỏ bước phân bổ thì tổng ba kỳ chỉ là 9999, đúng lỗi 1 xu trong bài. Bước kiểm tra đứng cuối vì nó xác nhận kết quả cuối cùng, là chốt chặn nếu sau này ai đổi RoundingMode.'
},
{
  id: 'step-core-058',
  lesson: 'lesson-core-014',
  heading: 'Money record: equals, hashCode, compareTo nhất quá',
  type: 'blank',
  prompt: 'Điền method chuẩn hoá scale trong compact constructor để {{Money(1.0, USD)}} và {{Money(1.00, USD)}} là cùng một giá trị.',
  code: 'record Money(BigDecimal amount, String currency) {\n    Money {\n        Objects.requireNonNull(amount, "amount");\n        Objects.requireNonNull(currency, "currency");\n        // 1.0 và 1.00 phải thành cùng một giá trị\n        amount = amount.___(2, RoundingMode.HALF_UP);\n    }\n}',
  blanks: [['setScale']],
  explain: '**Đáp án: setScale.** Compact constructor chạy trước khi gán field, nên {{amount.setScale(2, RoundingMode.HALF_UP)}} đưa mọi số về scale 2: 1.0 và 1.00 cùng thành 1.00, do đó equals và hashCode do record tự sinh khớp nhau (đã chạy thử: {{equals}} trả true). {{stripTrailingZeros}} đi ngược mục đích vì mỗi số có thể ra scale khác (kể cả âm như 1E+3); {{round}} nhận {{MathContext}} theo số chữ số có nghĩa, không cố định số chữ số sau dấu phẩy.'
},
{
  id: 'step-core-059',
  lesson: 'lesson-core-014',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Đoạn code chia hoá đơn thành 3 kỳ ném exception khi chạy. Chạm vào dòng ném lỗi.',
  code: 'BigDecimal total = new BigDecimal("10000");\nBigDecimal parts = BigDecimal.valueOf(3);\nBigDecimal each = total.divide(parts);\nBigDecimal last = total.subtract(each.multiply(BigDecimal.valueOf(2)));\nSystem.out.println(each + " " + last);',
  bad: [3],
  explain: '**Dòng 3 là lỗi.** {{divide}} không có scale và RoundingMode thì phải trả kết quả chính xác tuyệt đối; 10000/3 là số thập phân vô hạn nên ném {{ArithmeticException: Non-terminating decimal expansion}} (đã chạy thử trên JDK 17). Dòng 4 và 5 đúng về logic: dồn phần dư vào kỳ cuối là cách làm hợp lý, chỉ là chúng không bao giờ được chạy. Sửa: {{total.divide(parts, 0, RoundingMode.HALF_UP)}}.'
},
{
  id: 'step-core-060',
  lesson: 'lesson-core-015',
  heading: 'ResourceBundle và chuỗi lùi (fallback)',
  type: 'tapline',
  prompt: 'Bản {{vi_VN}} có tồn tại nhưng thiếu khoá {{farewell}}, còn bản {{vi}} thì có. Hàm lại trả về null. Chạm vào dòng gây lỗi.',
  code: 'String find(Map<String, Map<String, String>> data,\n            List<String> tags, String key) {\n    // tags đã đúng thứ tự: vi_VN, vi, "" (base)\n    for (String tag : tags) {\n        Map<String, String> m = data.get(tag);\n        if (m != null) return m.get(key);\n    }\n    throw new MissingResourceException(key, "Bundle", key);\n}',
  bad: [6],
  explain: '**Dòng 6 là lỗi.** Chỉ cần map của {{vi_VN}} tồn tại là hàm trả ngay {{m.get(key)}}, tức null, thay vì lùi tiếp sang {{vi}} rồi base. Điều kiện đúng là {{m != null && m.containsKey(key)}}. Thứ tự thẻ ở dòng 3 đã đúng, và dòng 8 cũng đúng: ném {{MissingResourceException}} khi cạn ứng viên chính là hành vi của ResourceBundle thật.'
},
{
  id: 'step-core-061',
  lesson: 'lesson-core-015',
  heading: 'Cơ chế từng bước của fallback',
  type: 'order',
  prompt: 'Sắp xếp các bước của hàm tra khoá trong bài tập, từ lúc nhận locale yêu cầu tới lúc trả mẫu câu hoặc báo lỗi.',
  lines: [
    'Từ locale yêu cầu, sinh thẻ đầy đủ rồi thẻ chỉ ngôn ngữ (vi_VN, vi)',
    'Nối thêm locale mặc định, thẻ ngôn ngữ của nó, và cuối cùng là thẻ rỗng "" (base)',
    'Bỏ các thẻ trùng trong danh sách vừa ghép, giữ lần xuất hiện đầu tiên',
    'Duyệt từng thẻ: Map của thẻ tồn tại và chứa khoá thì trả mẫu câu ngay',
    'Hết thẻ mà vẫn không thấy khoá: ném MissingResourceException kèm tên khoá'
  ],
  explain: '**Thứ tự đúng:** sinh thẻ của locale yêu cầu, nối thẻ của locale mặc định và base, bỏ trùng, duyệt, rồi mới báo lỗi. Thẻ của locale yêu cầu phải đứng đầu (và {{vi_VN}} trước {{vi}}) để khoá riêng của vùng thắng khoá chung của ngôn ngữ. Bỏ trùng phải làm sau khi đã ghép đủ danh sách: trùng lặp chỉ xuất hiện khi locale mặc định lặp lại thẻ đã có (ví dụ yêu cầu {{en_US}}, mặc định cũng {{en_US}}), nên bỏ trùng sớm hơn thì không bắt được. Ném {{MissingResourceException}} trước khi duyệt hết là bỏ qua base, đúng lưới an toàn cuối cùng. Lưu ý: {{ResourceBundle.getBundle}} thật chỉ chuyển sang locale mặc định khi không tìm được bundle nào cho locale yêu cầu ngoài base; bài tập dùng Map giả nên gộp cả hai lượt vào một danh sách.'
},
{
  id: 'step-core-062',
  lesson: 'lesson-core-015',
  heading: 'MessageFormat: thay tham số',
  type: 'predict',
  prompt: 'Mẫu câu dùng lại tham số và đảo vị trí. Đoán kết quả in ra.',
  code: 'import java.text.MessageFormat;\npublic class Main {\n  public static void main(String[] args) {\n    String pattern = "{0} gui {1}; {1} nhan tu {0}";\n    System.out.println(MessageFormat.format(pattern, "An", "Binh"));\n  }\n}',
  options: [
    'An gui Binh; An nhan tu Binh',
    '{0} gui {1}; {1} nhan tu {0}',
    'An gui Binh; Binh nhan tu An',
    'IllegalArgumentException: mỗi chỉ số chỉ được dùng một lần'
  ],
  answer: 2,
  explain: '**Đáp án đúng: An gui Binh; Binh nhan tu An.** {{MessageFormat}} thay theo **chỉ số** chứ không theo thứ tự xuất hiện: mọi chỗ {0} là "An", mọi chỗ {1} là "Binh", và một chỉ số được dùng lại bao nhiêu lần cũng được. Phương án "An nhan tu Binh" nhầm rằng tham số được điền lần lượt từ trái sang phải. Chuỗi giữ nguyên {0}, {1} chỉ xảy ra khi chúng nằm trong dấu nháy đơn, còn ở đây không có. Cũng không có luật cấm dùng lại chỉ số. Nhờ vậy bản dịch được đảo trật tự câu mà không phải sửa code.'
},
{
  id: 'step-core-063',
  lesson: 'lesson-core-015',
  heading: 'Số ít và số nhiều bằng choice',
  type: 'predict',
  prompt: 'Do lỗi tính chênh lệch, số file truyền vào bị âm (-2). Mẫu câu giống trong bài. Đoán kết quả in ra.',
  code: 'import java.text.MessageFormat;\npublic class Main {\n  public static void main(String[] args) {\n    String p = "{0, choice, 0#không có file|1#1 file|1<{0} files}";\n    System.out.println(MessageFormat.format(p, -2) + " / " + MessageFormat.format(p, 2));\n  }\n}',
  options: [
    '-2 files / 2 files',
    'IllegalArgumentException',
    '(chuỗi rỗng) / 2 files',
    'không có file / 2 files'
  ],
  answer: 3,
  explain: '**Đáp án đúng: không có file / 2 files** (đã chạy thử trên JDK 17). Mỗi giới hạn trong choice là **cận dưới** của một khoảng, không phải một giá trị đúng bằng: {{0#}} nhận [0, 1), {{1#}} chỉ còn đúng giá trị 1 vì {{1<}} nhận mọi số lớn hơn 1. Giá trị nhỏ hơn giới hạn đầu tiên không bị từ chối mà rơi vào nhánh đầu, nên -2 in "không có file" và lỗi dữ liệu âm bị che đi. **-2 files** sai vì nhánh cuối chỉ nhận số lớn hơn 1, không phải "mọi giá trị không khớp". **IllegalArgumentException** sai vì ChoiceFormat không kiểm tra miền giá trị; nó chỉ ném khi chính mẫu sai, ví dụ hai nhánh cùng viết {{1#}}. **Chuỗi rỗng** sai vì luôn có một nhánh được chọn. Muốn chặn số âm thì validate trước khi format.'
},
{
  id: 'step-core-064',
  lesson: 'lesson-core-016',
  heading: 'toUpperCase và cái bẫy Thổ Nhĩ Kỳ',
  type: 'predict',
  prompt: 'Chiều ngược lại: đổi "ID" sang chữ thường với locale Thổ Nhĩ Kỳ và với Locale.ROOT. Đoán kết quả in ra.',
  code: 'import java.util.Locale;\npublic class Main {\n  public static void main(String[] args) {\n    String tr = "ID".toLowerCase(new Locale("tr"));\n    String root = "ID".toLowerCase(Locale.ROOT);\n    System.out.println(tr.equals("id") + " " + root.equals("id") + " " + tr.length());\n  }\n}',
  options: [
    'true true 2',
    'false false 2',
    'false true 3',
    'false true 2'
  ],
  answer: 3,
  explain: '**Đáp án đúng: false true 2.** Ở locale {{tr}}, chữ thường của {{I}} là {{ı}} (i không dấu) nên kết quả là "ıd", khác "id", nhưng vẫn dài 2 ký tự. {{Locale.ROOT}} không có quy tắc riêng nên luôn ra "id". **true true** bỏ qua quy tắc của tiếng Thổ; **false false** sai vì ROOT luôn cho kết quả ổn định; **3** nhầm với trường hợp {{İ}} khi đổi sang chữ thường ở locale khác tr mới sinh thêm dấu chấm kết hợp. Bẫy Thổ Nhĩ Kỳ xảy ra cả khi đổi sang chữ thường, không chỉ khi đổi sang chữ hoa.'
},
{
  id: 'step-core-065',
  lesson: 'lesson-core-016',
  heading: 'Parse số theo locale',
  type: 'predict',
  prompt: 'Parse chuỗi kiểu Đức bằng NumberFormat của Mỹ. Đoán kết quả in ra.',
  code: 'import java.text.*;\nimport java.util.Locale;\npublic class Main {\n  public static void main(String[] args) {\n    String text = "1.234,5";\n    NumberFormat nf = NumberFormat.getInstance(Locale.US);\n    ParsePosition pos = new ParsePosition(0);\n    Number n = nf.parse(text, pos);\n    System.out.println(n + " index=" + pos.getIndex() + "/" + text.length());\n  }\n}',
  options: [
    '1234.5 index=7/7',
    '1.234 index=5/7',
    '1.2345 index=7/7',
    'null index=0/7'
  ],
  answer: 1,
  explain: '**Đáp án đúng: 1.234 index=5/7.** Với {{Locale.US}}, dấu chấm là dấu thập phân nên parser đọc "1.234"; tới dấu phẩy (dấu nhóm không được phép sau phần thập phân) thì dừng và không báo lỗi. {{ParsePosition}} dừng ở 5 trên 7 ký tự: đây là tín hiệu duy nhất cho biết có chuỗi bị bỏ dở. **1234.5** là kết quả của locale Đức; **1.2345** nhầm rằng dấu phẩy bị bỏ qua; **null** chỉ xảy ra khi ký tự đầu tiên đã không phải số.'
},
{
  id: 'step-core-066',
  lesson: 'lesson-core-016',
  heading: 'Cơ chế từng bước của parse an toàn',
  type: 'order',
  prompt: 'Sắp xếp các bước parse một số tiền do người dùng nhập theo locale.',
  lines: [
    'Chọn NumberFormat.getInstance(locale) theo locale của người gửi dữ liệu',
    'Gọi nf.parse(text, pos) với ParsePosition bắt đầu từ 0',
    'So pos.getIndex() với text.length(), còn ký tự chưa đọc thì ném IllegalArgumentException',
    'Trả giá trị số, chuyển sang BigDecimal nếu là tiền'
  ],
  explain: '**Thứ tự đúng:** chọn locale, parse có ParsePosition, kiểm tra đã đọc hết chuỗi, rồi mới trả giá trị. Kiểm tra {{pos.getIndex()}} trước khi parse là vô nghĩa vì vị trí chỉ được cập nhật sau lời gọi parse. Trả giá trị trước bước kiểm tra chính là lỗi "12abc thành 12". Chọn locale phải ở đầu vì nó quyết định dấu thập phân và dấu nhóm.'
},
{
  id: 'step-core-067',
  lesson: 'lesson-core-016',
  heading: 'Ví dụ đời thực',
  type: 'tapline',
  prompt: 'Cột tiền trong CSV của đối tác Đức có dạng "1.234,5" và hàm ném {{NumberFormatException}}. Chạm vào dòng gây lỗi.',
  code: 'BigDecimal readAmount(String cell) {\n    // cell từ CSV đối tác Đức, ví dụ "1.234,5"\n    String text = cell.trim();\n    double v = Double.parseDouble(text);\n    return BigDecimal.valueOf(v);\n}',
  bad: [4],
  explain: '**Dòng 4 là lỗi.** {{Double.parseDouble}} luôn dùng cú pháp kiểu Java/Mỹ: dấu chấm là thập phân, không có dấu nhóm, nên "1.234,5" ném {{NumberFormatException: For input string: "1.234,5"}} (đã chạy thử). Dòng 3 chỉ cắt khoảng trắng nên vô hại, còn dòng 5 không bao giờ được chạy tới. Sửa: {{NumberFormat.getInstance(Locale.GERMANY)}} kèm kiểm tra {{ParsePosition}} đã đọc hết chuỗi.'
},
{
  id: 'step-core-068',
  lesson: 'lesson-core-016',
  heading: 'Senior tip:',
  type: 'blank',
  prompt: 'Máy chủ đặt locale {{de_DE}} xuất số tiền 1234.5 thành "1234,50" và hệ thống đối tác đọc sai. Điền hằng số Locale **trung lập** (không thuộc ngôn ngữ hay vùng nào) để số luôn in dấu chấm thập phân.',
  code: 'String toPartnerCsv(BigDecimal amount) {\n    // file CSV cho hệ thống đối tác: luôn dấu chấm thập phân, dù máy chủ đặt locale gì\n    return String.format(Locale.___, "%.2f", amount);\n}',
  blanks: [['ROOT']],
  explain: '**Đáp án: ROOT.** {{String.format}} không truyền Locale sẽ dùng {{Locale.getDefault(Locale.Category.FORMAT)}} của máy, nên máy đặt de_DE in dấu phẩy thập phân (đã chạy thử trên JDK 17: "1234,50"). {{Locale.ROOT}} có ký hiệu số trung lập nên luôn in "1234.50". {{Locale.US}} hay {{Locale.ENGLISH}} cũng in dấu chấm, nhưng chúng gắn dữ liệu máy đọc vào một ngôn ngữ, vùng cụ thể, trái với yêu cầu "trung lập"; đây cũng là quy tắc {{toUpperCase(Locale.ROOT)}} cho mã máy trong bài, áp dụng cho format số. Với BigDecimal còn có cách không phụ thuộc locale: {{amount.setScale(2, RoundingMode.HALF_UP).toPlainString()}}.'
},
{
  id: 'step-core-069',
  lesson: 'lesson-core-017',
  heading: 'Hợp đồng equals: năm điều',
  type: 'predict',
  prompt: 'Định nghĩa "bằng nhau" theo kiểu gần đúng với sai số 0.01. Đoán kết quả in ra.',
  code: 'public class Main {\n  static boolean near(double a, double b) { return Math.abs(a - b) < 0.01; }\n  public static void main(String[] args) {\n    double a = 1.000, b = 1.008, c = 1.016;\n    System.out.println(near(a, b) + " " + near(b, c) + " " + near(a, c));\n  }\n}',
  options: [
    'true true false',
    'true true true',
    'true false false',
    'false false false'
  ],
  answer: 0,
  explain: '**Đáp án đúng: true true false.** a cách b 0.008 và b cách c 0.008 nên hai phép đầu đúng, nhưng a cách c 0.016, vượt ngưỡng 0.01. Đây là vi phạm tính **bắc cầu** của equals: a bằng b, b bằng c nhưng a không bằng c, nên HashSet hay HashMap dùng định nghĩa này sẽ cho kết quả phụ thuộc thứ tự thêm phần tử. **true true true** là điều ta mong muốn nhưng không xảy ra; hai phương án có {{false}} ở giữa sai vì 0.008 vẫn nhỏ hơn 0.01.'
},
{
  id: 'step-core-070',
  lesson: 'lesson-core-017',
  heading: 'Hợp đồng equals: năm điều',
  type: 'tapline',
  prompt: '{{email.equals(null)}} ném NullPointerException, {{email.equals("a@b.com")}} ném ClassCastException. Chạm vào dòng là gốc rễ.',
  code: 'final class Email {\n    private final String normalized;\n    Email(String raw) {\n        normalized = raw.trim().toLowerCase(Locale.ROOT);\n    }\n    @Override public boolean equals(Object o) {\n        Email e = (Email) o;\n        return normalized.equals(e.normalized);\n    }\n    @Override public int hashCode() {\n        return normalized.hashCode();\n    }\n}',
  bad: [7],
  explain: '**Dòng 7 là gốc rễ.** Ép kiểu mà không kiểm tra làm vỡ điều 5 của hợp đồng ({{x.equals(null)}} phải trả false): với null, dòng 8 truy cập {{e.normalized}} nên ném NPE; với String, chính dòng 7 ném {{ClassCastException}} (đã chạy thử). Sửa bằng {{if (!(o instanceof Email e)) return false;}}, vì {{instanceof}} trả false với null. Dòng 8 chỉ là nơi NPE lộ ra; dòng 11 đúng vì dùng cùng field {{normalized}} với equals.'
},
{
  id: 'step-core-071',
  lesson: 'lesson-core-017',
  heading: 'Hợp đồng hashCode: tấm bản đồ tới bucket',
  type: 'blank',
  prompt: 'Điền method tiện ích của {{Objects}} để hashCode dùng đúng field của equals.',
  code: '@Override public boolean equals(Object o) {\n    return o instanceof Email e && normalized.equals(e.normalized);\n}\n@Override public int hashCode() {\n    return Objects.___(normalized); // cùng field với equals\n}',
  blanks: [['hash', 'hashCode']],
  explain: '**Đáp án: hash (hoặc hashCode).** {{Objects.hash(normalized)}} tính hash từ đúng field mà equals so sánh, nên hai Email bằng nhau luôn cùng bucket. {{Objects.hashCode(normalized)}} cũng đúng cho một field; hai cách cho ra số khác nhau ({{Objects.hash("x")}} là 151, {{Objects.hashCode("x")}} là 120) nhưng đều nhất quán với equals. Không dùng {{System.identityHashCode}} hay {{super.hashCode()}}: chúng dựa trên danh tính object nên hai Email cùng địa chỉ gần như luôn rơi vào hai bucket khác nhau.'
},
{
  id: 'step-core-072',
  lesson: 'lesson-core-017',
  heading: 'Tình huống production: tra cứu đơn hàng trượt trong HashMap',
  type: 'order',
  prompt: 'OrderKey đã có equals/hashCode đúng. Sắp xếp những gì {{map.get(orderKeyB)}} làm để tìm ra đơn đã put bằng orderKeyA.',
  lines: [
    'Gọi orderKeyB.hashCode(), tính từ mã đơn và mã khách',
    'Dùng hash đó để chọn đúng một bucket',
    'Trong bucket, so hash rồi gọi equals với từng key đã lưu',
    'Gặp orderKeyA có equals trả true, trả về giá trị đã put'
  ],
  explain: '**Thứ tự đúng:** hash, chọn bucket, so hash và equals trong bucket, rồi trả giá trị. HashMap không gọi equals trên toàn map trước: nó chỉ nhìn một bucket, nên nếu hashCode không dựa trên cùng field với equals thì equals không bao giờ có cơ hội chạy và {{get}} trả null. equals chỉ chạy sau khi đã chọn bucket, nên đặt bước equals trước bước chọn bucket là sai.'
},
{
  id: 'step-core-073',
  lesson: 'lesson-core-017',
  heading: 'Record có giải quyết hết không',
  type: 'predict',
  prompt: 'Record giữ thẳng list do caller truyền vào. Sau khi record nằm trong HashSet, caller sửa list. Đoán kết quả in ra.',
  code: 'import java.util.*;\npublic class Main {\n  record Tags(List<String> values) {}\n  public static void main(String[] args) {\n    List<String> src = new ArrayList<>(List.of("vip"));\n    Tags t = new Tags(src);\n    Set<Tags> set = new HashSet<>();\n    set.add(t);\n    src.add("new");\n    System.out.println(set.contains(t) + " " + set.size() + " " + t.values());\n  }\n}',
  options: [
    'true 1 [vip, new]',
    'false 1 [vip, new]',
    'false 0 [vip]',
    'true 1 [vip]'
  ],
  answer: 1,
  explain: '**Đáp án đúng: false 1 [vip, new].** Record tự sinh hashCode từ component; list thay đổi nên hash của {{t}} đổi, {{contains}} tìm theo hash mới và không gặp entry vẫn nằm theo hash cũ. Set vẫn có 1 phần tử (entry không mất, chỉ bị "lạc"), và {{t.values()}} thấy luôn "new" vì record giữ cùng tham chiếu với {{src}}. Phương án **true** nghĩ record tự bảo vệ dữ liệu; **[vip]** nghĩ record tự copy list. Sửa bằng {{values = List.copyOf(values)}} trong compact constructor.'
},
  {
    id: 'step-core-074',
    lesson: 'lesson-core-018',
    heading: 'PECS từng bước',
    type: 'predict',
    prompt: 'Bạn có một danh sách nguồn kiểu List<? extends Number> chứa một Integer, một Double và một Long. Đoán kết quả in ra.',
    code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<? extends Number> src = new ArrayList<>(List.of(1, 2.0, 3L));\n    Number first = src.get(0);\n    System.out.println(first.getClass().getSimpleName() + " " + first.doubleValue());\n  }\n}',
    options: [
      'Integer 1.0',
      'Number 1.0',
      'Object 1.0',
      'không biên dịch: ? extends Number không cho add'
    ],
    answer: 0,
    explain: '**Đáp án đúng: Integer 1.0.** Kiểm tra biên dịch chỉ cho biết phần tử đọc ra có kiểu tĩnh Number, nhưng giá trị thật vẫn là Integer đầu tiên trong list, nên getClass().getSimpleName() in Integer và doubleValue() in 1.0. Number và Object là kiểu tĩnh của biến first, không phải lớp runtime. Phương án cuối sai vì ? extends Number chặn ghi (src.add(...) không biên dịch), không chặn đọc. Đây là chỗ PECS phân biệt: nguồn extends chỉ đọc, đích super chỉ ghi.'
  },
  {
    id: 'step-core-075',
    lesson: 'lesson-core-018',
    heading: 'Lỗi hay gặp',
    type: 'tapline',
    prompt: 'Chạm vào dòng tạo ra danh sách kiểu Integer từ một List raw (lỗi unchecked, gốc rễ của ClassCastException), không phải dòng nổ khi chạy.',
    code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List raw = new ArrayList();\n    raw.add("text");\n    List<Integer> ints = raw;\n    Integer n = ints.get(0);\n    System.out.println(n);\n  }\n}',
    bad: [6],
    explain: '**Dòng 6 là gốc rễ.** List raw không tham số tắt kiểm tra kiểu, và dòng 6 ép nó thành List<Integer> mà compiler chỉ đưa cảnh báo unchecked, không chặn. Khi dòng 7 gọi get, JVM chèn cast sang Integer và gặp "text" nên ném ClassCastException: class java.lang.String cannot be cast to class java.lang.Integer (đã chạy thử). Dòng 5 thêm "text" là dữ liệu đi vào qua raw, dòng 7 là chỗ lỗi lộ ra; sửa bằng không dùng raw type, ví dụ List<String> raw = new ArrayList<>(); để compiler kiểm tra từ đầu.'
  },
  {
    id: 'step-core-076',
    lesson: 'lesson-core-018',
    heading: 'Hạn chế: type erasure',
    type: 'blank',
    prompt: 'Điền method của java.lang.reflect.Array để tạo mảng kiểu T từ Class<T>, vì Java không cho new T[n].',
    code: 'import java.lang.reflect.Array;\nclass ArrayMaker {\n    @SuppressWarnings("unchecked")\n    static <T> T[] empty(Class<T> type, int n) {\n        return (T[]) Array.___(type, n);\n    }\n}',
    blanks: [
      ['newInstance']
    ],
    explain: '**Đáp án: newInstance.** Vì type erasure, ký hiệu T không tồn tại ở runtime nên không thể viết new T[n] hay T[] arr = new T[n] (lỗi biên dịch). Array.newInstance(type, n) dùng lớp runtime thật từ Class<T> để tạo mảng đúng kiểu và trả về Object, nên phải cast về T[]; @SuppressWarnings("unchecked") che cast này. Cách khác là trả List<T> thay vì mảng, hoặc nhận IntFunction<T[]> generator để người gọi tự chọn cách tạo. Class không có method newArray public trong JDK 17, nên Array.newInstance là lựa chọn phổ biến trong code hay gặp.'
  },
  {
    id: 'step-core-077',
    lesson: 'lesson-core-019',
    heading: 'Cắt chuỗi an toàn theo code point',
    type: 'order',
    prompt: 'Sắp xếp các bước của một hàm cắt chuỗi theo giới hạn số code point, không đứt surrogate pair.',
    lines: [
      'Đếm code point bằng s.codePointCount(0, s.length())',
      'Nếu số code point đã <= maxCodePoints thì trả s nguyên',
      'Tìm ranh giới code point cuối bằng s.offsetByCodePoints(0, maxCodePoints)',
      'Trả s.substring(0, end) với end là ranh giới vừa tìm'
    ],
    explain: '**Thứ tự đúng:** đếm trước, so sánh với giới hạn, tìm ranh giới code point, rồi cắt. Không thể gọi substring(0, maxCodePoints) trước khi biết end vì tham số thứ hai của substring tính theo code unit, không phải code point. Nếu s chỉ có BMP thì hai cách cho cùng kết quả, nhưng với emoji ngoài BMP thì substring(0, 1) có thể để lại nửa surrogate pair. offsetByCodePoints luôn trả chỉ số code unit ở ranh giới code point, nên cắt bằng chỉ số đó là an toàn. Trả s nguyên khi đã đủ cũng tránh làm phẳng chuỗi và giữ độ phức tạp O(n) thay vì cắt rồi đếm lại.'
  },
  {
    id: 'step-core-078',
    lesson: 'lesson-core-019',
    heading: 'Lỗi hay gặp trên production',
    type: 'tapline',
    prompt: 'Chạm vào dòng cố sửa mojibake bằng cách đổi qua ISO-8859-1 rồi UTF-8; đó là mẹo làm hỏng cả chuỗi vốn đã đúng.',
    code: 'import java.nio.charset.StandardCharsets;\npublic class Repair {\n    static String fix(String s) {\n        return new String(s.getBytes(StandardCharsets.ISO_8859_1), StandardCharsets.UTF_8);\n    }\n}',
    bad: [4],
    explain: '**Dòng 4 là mẹo nguy hiểm.** new String(s.getBytes(ISO_8859_1), UTF_8) chỉ có thể khôi phục khi dữ liệu là mojibake do UTF-8 bị đọc bằng ISO-8859-1 và chuỗi chỉ có ký tự trong Latin-1. Với "Nguyễn", ễ U+1EC5 không có trong ISO-8859-1 nên getBytes thay bằng dấu hỏi, ra "Nguy??n"; với mojibake do Windows-1252 (0x80-0x9F khác Latin-1) kết quả cũng không trở lại nguyên bản. Đã chạy thử: fix("Nguyễn") = "Nguy??n" và không equals bản gốc. Sửa đúng là không đảo charset mù quáng: nhập lại từ nguồn, hoặc nếu biết cặp charset đã định nghĩa thì chuyển ở cấp byte và validate; dữ liệu quan trọng nên fail thay vì thay thế.'
  },
  {
    id: 'step-core-079',
    lesson: 'lesson-core-019',
    heading: 'Chuẩn hoá Unicode: NFC, NFD và NFKC',
    type: 'predict',
    prompt: 'Chuỗi ligature "fi" (U+FB01) được chuẩn hoá NFKC rồi NFC, sau đó in ra độ dài hai kết quả và kết quả so sánh. Đoán ba phần tử in ra.',
    code: 'import java.text.Normalizer;\nimport java.util.Locale;\npublic class Main {\n  public static void main(String[] args) {\n    String ligature = "\\uFB01";\n    String nfkc = Normalizer.normalize(ligature, Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);\n    String nfc = Normalizer.normalize(ligature, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);\n    System.out.println(nfkc.length() + " " + nfc.length() + " " + nfkc.equals(nfc));\n  }\n}',
    options: [
      '1 1 false',
      '2 1 false',
      '2 2 true',
      '2 1 true'
    ],
    answer: 1,
    explain: '**Đáp án đúng: 2 1 false.** U+FB01 là ligature "fi" là ký tự compatibility: NFKC phá nó thành hai code point "f" và "i" (độ dài 2), còn NFC chỉ gộp/canon hoá và giữ nguyên một code point U+FB01 (độ dài 1), nên hai chuỗi không bằng nhau. Phương án 1 1 false nghĩ NFKC giữ nguyên ligature; 2 2 true nghĩ NFC cũng phá ligature; 2 1 true nghĩ hai form cho cùng kết quả. Khác với NFC/NFD cho dấu tiếng Việt ở bài trước, ở đây câu hỏi là compatibility (NFKC) so với canonical (NFC): NFKC đổi biểu diễn, NFC không đổi khi không có dấu kết hợp.'
  },
  {
    id: 'step-core-080',
    lesson: 'lesson-core-020',
    heading: 'Hết hạn theo lịch hay theo thời lượng',
    type: 'predict',
    prompt: 'So sánh hai cách tính hạn 30 ngày cho mốc 2024-03-09T14:00Z ở America/New_York: ngày lịch giờ 09:00 và đúng 30 ngày 24 giờ. Đoán hai mốc in ra theo thứ tự đó.',
    code: 'import java.time.*;\npublic class Main {\n  public static void main(String[] args) {\n    Instant start = Instant.parse("2024-03-09T14:00:00Z");\n    ZoneId ny = ZoneId.of("America/New_York");\n    Instant byDay = start.atZone(ny).toLocalDate().plusDays(30).atTime(9, 0).atZone(ny).toInstant();\n    Instant byDuration = start.plus(Duration.ofDays(30));\n    System.out.println(byDay + " " + byDuration);\n  }\n}',
    options: [
      '2024-04-08T14:00:00Z 2024-04-08T13:00:00Z',
      '2024-04-08T14:00:00Z 2024-04-08T14:00:00Z',
      '2024-04-08T13:00:00Z 2024-04-08T14:00:00Z',
      '2024-04-09T13:00:00Z 2024-04-09T14:00:00Z'
    ],
    answer: 2,
    explain: '**Đáp án đúng: 2024-04-08T13:00:00Z 2024-04-08T14:00:00Z.** Mốc 2024-03-09T14:00Z là 09:00 EST; cộng 30 ngày lịch rồi đặt 09:00 cho ra 2024-04-08, nhưng ngày đó đã sau chuyển giờ mùa xuân nên 09:00 là EDT, tức 13:00Z. Cộng Duration.ofDays(30) giữ đúng 720 giờ nên ra 14:00Z, giờ tường 10:00 EDT. Phương án đảo hai mốc sai vì hai công thức khác nhau; phương án trùng cả hai nghĩ không có DST trong khoảng này; phương án ngày 09 là cộng nhầm một ngày. Đây là lý do phải chốt hợp đồng là thời lượng hay ranh giới lịch, và test cả hai mùa.'
  },
  {
    id: 'step-core-081',
    lesson: 'lesson-core-020',
    heading: 'Ví dụ đời thực: gia hạn gói dịch vụ xuyên DST',
    type: 'tapline',
    prompt: 'Chạm vào dòng tính hạn bằng Duration.ofDays(30) nên qua DST giờ tường lệch 1 giờ; hợp đồng muốn 09:00 giờ địa phương sau 30 ngày lịch.',
    code: 'import java.time.*;\npublic class Renewal {\n    private final Instant activatedAt;\n\n    Renewal(Instant activatedAt) {\n        this.activatedAt = activatedAt;\n    }\n\n    Instant expiresAt() {\n        return activatedAt.plus(Duration.ofDays(30));\n    }\n}',
    bad: [10],
    explain: '**Dòng 10 là lỗi.** 2024-03-09T14:00Z cộng đúng 720 giờ ra 2024-04-08T14:00Z, tức 10:00 EDT, nhưng hợp đồng muốn 09:00 giờ địa phương (13:00Z). Vào mùa thu, cùng công thức cho 08:00 EST thay vì 09:00 EST. Lỗi không nằm ở phép cộng mà ở chỗ dùng thời lượng tuyệt đối cho một mốc lịch theo zone; sửa bằng lấy ngày trong zone của khách, cộng 30 ngày, đặt 09:00 rồi atZone(zone).toInstant(), và quy tắc rõ cho gap/overlap. Hàm lõi nhận Clock để test cố định; bộ test phủ cả hai mùa và năm nhuận.'
  },
  {
    id: 'step-core-082',
    lesson: 'lesson-core-020',
    heading: 'Clock: nguồn thời gian duy nhất để test',
    type: 'blank',
    prompt: 'Điền method tĩnh của Clock để tạo đồng hồ khóa ở một mốc thời gian cho test.',
    code: 'ZonedDateTime now = Clock.___(Instant.parse("2024-03-10T07:30:00Z"), ZoneOffset.UTC).atZone(ZoneId.of("Asia/Ho_Chi_Minh"));\nSystem.out.println(now.toLocalDateTime());',
    blanks: [
      ['fixed']
    ],
    explain: '**Đáp án: fixed.** Clock.fixed(Instant, ZoneId) trả về Clock mà instant() luôn là mốc đã cho và zone là múi giờ đã cho; dùng nó trong test để gọi code đang nhận Clock mà không phụ thuộc đồng hồ thật. Clock.offset(base, Duration) mô phỏng trôi thời gian, clock.withZone(zone) đổi zone báo cáo nhưng không đổi Instant, và Clock.systemUTC() là mặc định an toàn cho production. Đừng TimeZone.setDefault hay -Duser.timezone trong test: đó là trạng thái toàn cục, dễ làm hỏng test song song và che bug giữa dev và container.'
  }
);
