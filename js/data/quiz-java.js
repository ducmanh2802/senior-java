/* Multiple-choice bank (exam pool java) - owner: Claude quiz task. Format: see AGENTS.md section 4 */
(window.QUIZ = window.QUIZ || []).push(

// ===================== core =====================
{
  id: 'qz-core-007', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
static int f() {
    int x = 1;
    try { return x; }
    finally { x = 2; }
}
static int g() {
    try { throw new RuntimeException("boom"); }
    finally { return 3; }
}
// main:
System.out.println(f() + " " + g());
~~~`,
  options: [
    `1 3, và RuntimeException "boom" bị nuốt mất không ai thấy`,
    `2 3, vì finally chạy sau cùng nên x = 2 được trả về`,
    `1, sau đó chương trình ném RuntimeException "boom"`,
    `Không biên dịch được vì không được viết return trong finally`
  ],
  answer: 0,
  explain: `**Đáp án đúng: 1 3, exception "boom" bị nuốt mất.**

### Vì sao đúng
- Trong {{f()}}: lệnh {{return x}} **tính giá trị trả về (1) và cất vào một chỗ tạm** trước khi nhảy vào {{finally}}. {{finally}} gán {{x = 2}} chỉ sửa biến cục bộ, không sửa giá trị đã cất, nên {{f()}} trả về 1. (Nếu {{x}} là một object có thể thay đổi được như {{StringBuilder}} và {{finally}} gọi {{append}}, thì người gọi sẽ thấy thay đổi vì giá trị cất là tham chiếu.)
- Trong {{g()}}: {{return}} nằm trong {{finally}} là "hoàn thành đột ngột" nên **ghi đè** mọi kết quả trước đó, kể cả exception đang bay. {{RuntimeException}} biến mất, {{g()}} trả về 3.

### Vì sao mỗi phương án sai
- **1 3, và RuntimeException "boom" bị nuốt mất không ai thấy**: đúng như phân tích ở trên (đây là đáp án đúng).
- **2 3, vì finally chạy sau cùng nên x = 2 được trả về**: hiểu sai rằng {{finally}} sửa được giá trị kiểu nguyên thủy đã được tính và cất sẵn khi gặp {{return}}. Thực tế {{f()}} đã cất giá trị 1 trước khi vào {{finally}}.
- **1, sau đó chương trình ném RuntimeException "boom"**: {{return}} trong {{finally}} của {{g()}} nuốt exception, nên ngoài main không thấy exception nữa.
- **Không biên dịch được vì không được viết return trong finally**: Java cho phép viết {{return}} trong {{finally}} (chỉ có cảnh báo khi bật {{-Xlint:finally}}), không phải lỗi biên dịch.

> Senior tip: {{return}}/{{throw}} trong {{finally}} là lỗi dễ gặp làm mất exception gốc trên production (log thiếu stack trace, giao dịch tưởng thành công). Bật {{-Xlint:all -Werror}} hoặc rule Sonar/ErrorProne ({{FinallyThrows}}, {{ReturnFromFinallyBlock}}) để chặn ngay trong CI.`
},
{
  id: 'qz-core-008', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
String a = "hello";
String b = "hel" + "lo";
String c = new String("hello");
final String p = "hel";
String d = p + "lo";
String q = "hel";
String e = q + "lo";
System.out.println((a == b) + " " + (a == c) + " " + (a == d)
    + " " + (a == e) + " " + (a == e.intern()));
~~~`,
  options: [
    `true false false false true`,
    `true false true false true`,
    `true false true true true`,
    `false false false false true`
  ],
  answer: 1,
  explain: `**Đáp án đúng: true false true false true.**

### Vì sao đúng (giải thích từng phương án)
- **true false false false true**: sai. {{p}} là biến {{final}} được gán bằng hằng chuỗi, nên phép nối {{p + "lo"}} vẫn là **hằng số biên dịch** (constant variable), javac gộp thành {{"hello"}} → nên {{a == d}} phải là {{true}} (không phải {{false}}).
- **true false true false true**: đúng. {{a == b}} là {{true}} vì {{"hel"+"lo"}} được gộp lúc biên dịch thành {{"hello"}} (nằm trong String pool). {{a == c}} là {{false}} vì {{new String("hello")}} tạo object mới trên heap. {{a == d}} là {{true}} vì {{final String p}} là constant variable nên {{p+"lo"}} gộp thành hằng. {{a == e}} là {{false}} vì {{q}} không {{final}}, nối tại runtime tạo object mới; nó **không tự** đưa vào pool, vì vậy {{a == e}} là {{false}}. {{e.intern()}} trả về bản trong pool trùng {{a}} nên {{true}}.
- **true false true true true**: sai. {{q}} không {{final}} nên phép nối {{q + "lo"}} chạy lúc runtime (từ Java 9 dùng {{invokedynamic}}/{{StringConcatFactory}}), tạo String mới trên heap; nó **không tự** đưa vào pool, vì vậy {{a == e}} là {{false}} (không phải {{true}}).
- **false false false false true**: sai. {{"hel"+"lo"}} là hằng số biên dịch nên {{a == b}} là {{true}}; {{a == d}} cũng {{true}} vì {{p}} là {{final}} hằng.

> Senior tip: so sánh String bằng {{==}} rất dễ gây lỗi vì kết quả phụ thuộc vào {{final}} hay không, thời điểm biên dịch. Trong code thật luôn dùng {{equals}}. Câu này chỉ để hiểu cơ chế pool và constant folding.`
},
{
  id: 'qz-core-009', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
static void change(StringBuilder sb, int n, String s) {
    sb.append("!");
    sb = new StringBuilder("new");
    n++;
    s = s + "?";
}
// main:
StringBuilder sb = new StringBuilder("hi");
int n = 1;
String s = "a";
change(sb, n, s);
System.out.println(sb + " " + n + " " + s);
~~~`,
  options: [
    `new 2 a?`,
    `hi! 2 a`,
    `hi! 1 a`,
    `hi 1 a`
  ],
  answer: 2,
  explain: `**Đáp án đúng: hi! 1 a.**

### Vì sao đúng (theo từng phương án)
- **new 2 a?**: sai. Java **luôn truyền tham số bằng giá trị (pass-by-value)**. Với object, giá trị copy là tham chiếu; gán lại tham số ({{sb = ...}}, {{s = ...}}) chỉ đổi bản copy trong method, biến ở {{main}} không đổi.
- **hi! 2 a**: sai. {{n}} là kiểu nguyên thủy ({{int}}), copy sang method nên {{n++}} không ảnh hưởng {{n}} của {{main}} (vẫn là 1).
- **hi! 1 a**: đúng. {{sb.append("!")}} sửa trực tiếp cùng object mà cả hai tham chiếu trỏ tới → {{sb}} ở {{main}} thành "hi!". Còn việc {{param.sb}} trỏ sang object mới và {{n}}, {{s}} được gán lại chỉ ảnh hưởng bản copy.
- **hi 1 a**: sai. Bỏ qua thao tác {{sb.append("!")}} đã làm thay đổi nội dung object dùng chung.

> Senior tip: bug hay gặp là cố "trả về" bằng cách gán lại tham số. Hãy coi tham số như {{final}} và trả kết quả qua {{return}} (hoặc sửa rõ ràng qua object thay đổi được mà bạn thiết kế).`
},
{
  id: 'qz-core-010', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
class Parent {
    static { System.out.print("A"); }
    { System.out.print("B"); }
    Parent() { System.out.print("C"); }
}
class Child extends Parent {
    static { System.out.print("D"); }
    { System.out.print("E"); }
    Child() { System.out.print("F"); }
}
// main:
new Child();
new Child();
~~~`,
  options: [
    `ABCDEFABCDEF`,
    `ADBECFBECF`,
    `DABCEFBCEF`,
    `ADBCEFBCEF`
  ],
  answer: 3,
  explain: `**Đáp án đúng: ADBCEFBCEF.**

### Vì sao đúng (từng bước)
1. **Lần đầu {{new Child()}}**: cần khởi tạo class {{Child}} trước. Do {{Child}} kế thừa {{Parent}}, JVM khởi tạo **superclass trước**: chạy khối {{static}} của {{Parent}} → in **A**, rồi khối {{static}} của {{Child}} → in **D**. Khối static chỉ chạy **một lần** cho mỗi class.
2. Tạo đối tượng {{Child}}: gọi constructor {{Child()}} → ngầm gọi {{super()}} (Parent). Trong {{Parent}}, các khối khởi tạo instance và gán field instance chạy **sau {{super()}} và trước thân constructor** → in **B** rồi **C** (constructor Parent).
3. Quay về {{Child}}: chạy instance initializer → in **E**, rồi thân constructor {{Child()}} → in **F**. Sau bước này có chuỗi **AD + BCEF**.
4. **Lần {{new Child()}} thứ hai**: class đã khởi tạo rồi nên bỏ qua phần static → chỉ chạy phần instance → **B**, **E**, thân constructor → **C**, **F** → thêm **BCEF**.

Gộp lại: A D + B C E F + B C E F = **A D B C E F B C E F**.

### Vì sao mỗi phương án sai
- **ABCDEFABCDEF**: sai vì nghĩ khối static chạy lại mỗi lần {{new}} và chạy xen lẫn với phần instance theo cách khác.
- **ADBECFBECF**: sai vì nghĩ toàn bộ instance block của cha và con chạy trước rồi mới tới constructor; thực tế sau khi cha chạy xong (B, C) mới tới phần của con.
- **DABCEFBCEF**: sai vì superclass phải được khởi tạo (phần static) **trước** subclass, nên phải là A trước D.
- **ADBCEFBCEF**: đúng như trên.

> Senior tip: nếu constructor của lớp cha gọi một method bị lớp con ghi đè (override), method đó có thể chạy khi field của con chưa được gán → dễ ra {{null}}/0. Vì vậy tránh gọi method có thể override trong constructor.`
},
{
  id: 'qz-core-011', topic: 'core', level: 'senior',
  q: `Bạn lưu số tiền vào {{HashSet}} và {{TreeSet}}. Đoạn code sau in ra gì?
~~~java
BigDecimal a = new BigDecimal("1.0");
BigDecimal b = new BigDecimal("1.00");
Set<BigDecimal> hs = new HashSet<>(List.of(a, b));
Set<BigDecimal> ts = new TreeSet<>(List.of(a, b));
System.out.println(a.equals(b) + " " + a.compareTo(b)
    + " " + hs.size() + " " + ts.size());
~~~`,
  options: [
    `false 0 2 1`,
    `true 0 1 1`,
    `false 0 1 1`,
    `false 0 2 2`
  ],
  answer: 0,
  explain: `**Đáp án đúng: false 0 2 1.**

### Vì sao đúng
- {{BigDecimal.equals}} so sánh **cả giá trị số lẫn scale** (số chữ số thập phân nội bộ). {{new BigDecimal("1.0")}} có scale 1, {{new BigDecimal("1.00")}} có scale 2 → {{equals}} trả về {{false}}, và {{hashCode}} cũng khác theo scale.
- {{compareTo}} chỉ so sánh **giá trị toán học** → 1.0 bằng 1.00 nên trả về 0.
- {{HashSet}} dùng {{hashCode}} + {{equals}} để xác định trùng lặp → hai object khác nhau theo {{equals}} nên giữ cả hai, size = 2.
- {{TreeSet}} dùng {{compareTo}} để xác định trùng lặp ({{compareTo == 0}} coi là trùng) → chỉ giữ 1 phần tử, size = 1.

### Vì sao mỗi phương án sai
- **false 0 2 1**: đúng như trên.
- **true 0 1 1**: sai vì {{BigDecimal.equals}} có xét scale nên "1.0" và "1.00" không bằng nhau.
- **false 0 1 1**: sai ở phần {{HashSet}} — {{HashSet}} không dùng {{compareTo}}, nó dùng {{equals}} nên vẫn lưu hai phần tử khác nhau.
- **false 0 2 2**: sai ở phần {{TreeSet}} — {{TreeSet}} dựa vào {{compareTo}} (bằng nhau) nên coi là trùng, chỉ còn 1 phần tử.

> Senior tip: trong tiền tệ hãy chuẩn hóa scale trước khi so sánh/lưu (ví dụ {{setScale(2, RoundingMode.HALF_UP)}}) và thường dùng {{compareTo}} cho so sánh giá trị. Cẩn thận {{stripTrailingZeros()}} có thể làm scale thay đổi khó lường khi in/log.`
},
{
  id: 'qz-core-012', topic: 'core', level: 'mid',
  q: `Với các overload sau, đoạn code in ra gì?
~~~java
static void m(long x)    { System.out.print("long "); }
static void m(Integer x) { System.out.print("Integer "); }
static void m(int... x)  { System.out.print("varargs "); }
// main:
int i = 5;
m(i);
Integer boxed = 5;
m(boxed);
~~~`,
  options: [
    `Integer Integer`,
    `long Integer`,
    `varargs Integer`,
    `Lỗi biên dịch vì lời gọi m(i) mơ hồ (ambiguous)`
  ],
  answer: 1,
  explain: `**Đáp án đúng: long Integer.**

### Vì sao đúng
Java chọn overload theo **ba pha** (JLS 15.12.2), ưu tiên pha trước:
1. **Pha 1**: chỉ widening primitive/reference, **không** boxing/unboxing, **không** varargs.
2. **Pha 2**: cho phép boxing/unboxing.
3. **Pha 3**: cho phép varargs.

- {{m(i)}} với {{i}} là {{int}}: pha 1 có {{m(long)}} (widening int→long) nên chọn ngay, không xét {{m(Integer)}} vì boxing thuộc pha 2.
- {{m(boxed)}} với {{Integer}}: pha 1 có {{m(Integer)}} khớp đúng kiểu nên chọn; {{m(long)}} cần unboxing (pha 2) nên thua.

### Vì sao mỗi phương án sai
- **Integer Integer**: sai vì lời gọi {{m(i)}} chọn {{m(long)}} ở pha 1, không phải boxing sang {{Integer}}.
- **long Integer**: đúng như phân tích trên.
- **varargs Integer**: sai vì varargs chỉ xét ở pha 3, có ứng viên tốt hơn ở pha 1 và pha 2.
- **Lỗi biên dịch vì lời gọi m(i) mơ hồ (ambiguous)**: sai vì pha 1 chỉ có một ứng viên phù hợp ({{m(long)}}).

> Senior tip: bẫy thật: {{List<Integer>.remove(i)}} khi {{i}} là {{int}} sẽ gọi {{remove(int index)}} ở pha 1, không phải {{remove(Object)}} — dễ xoá nhầm phần tử. Cần xoá theo giá trị thì truyền {{Integer}} hoặc {{Integer.valueOf(i)}}.`
},
{
  id: 'qz-core-013', topic: 'core', level: 'senior', multi: true,
  q: `Class cha khai báo {{public void load() throws IOException}}. Ở subclass, những khai báo override nào **biên dịch được**? (Chọn 2)`,
  options: [
    `public void load() throws Exception`,
    `public void load()`,
    `protected void load() throws IOException`,
    `public void load() throws FileNotFoundException`,
    `public void load() throws IOException, SQLException`
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: {{public void load()}} và {{public void load() throws FileNotFoundException}}.**

### Vì sao đúng (quy tắc override cho checked exception)
Quy tắc xuất phát từ **Liskov substitution** (nguyên lý thay thế Liskov): code gọi qua kiểu cha ({{Base b = new Sub(); b.load();}}) chỉ chuẩn bị {{catch (IOException)}}. Nên subclass:
- **Không được** ném checked exception **rộng hơn** hoặc **mới** (không thuộc nhánh IOException). Chỉ được ném **ít hơn**, hoặc **hẹp hơn** (subclass của IOException), hoặc **không ném gì**.
- **Không được** thu hẹp quyền truy cập ({{public}} → {{protected}} sẽ làm code cũ gọi từ nơi khác bị lỗi).
- Unchecked exception ({{RuntimeException}} và con) không bị giới hạn như trên.

Vì vậy: {{public void load()}} (bỏ throws) hợp lệ. {{public void load() throws FileNotFoundException}} hợp lệ vì {{FileNotFoundException}} là subclass của {{IOException}}.

### Vì sao mỗi phương án sai
- **public void load() throws Exception**: sai. {{Exception}} rộng hơn {{IOException}} (có thể là nhiều loại khác) → caller kiểu cha không bắt hết được → không biên dịch.
- **public void load()**: đúng như trên.
- **protected void load() throws IOException**: sai. Giảm access từ {{public}} xuống {{protected}} (thu hẹp quyền truy cập) → lỗi "attempting to assign weaker access privileges".
- **public void load() throws FileNotFoundException**: đúng vì {{FileNotFoundException}} là con của {{IOException}}.
- **public void load() throws IOException, SQLException**: sai. {{SQLException}} là checked exception **không** nằm trong nhánh {{IOException}} → thuộc loại "ném thêm checked exception mới" không được phép.

> Senior tip: nhiều framework (Spring, JPA) ưu tiên unchecked exception để interface có thể mở rộng mà không phá mọi implementation. Khi thiết kế API public, cân nhắc kỹ vì thêm checked exception sau này là breaking change.`
},
{
  id: 'qz-core-014', topic: 'core', level: 'senior',
  q: `Bạn cần một method generic sao cho cả hai lời gọi {{copy(List<Integer> src, List<Number> dst)}} và {{copy(List<Double> src, List<Object> dst)}} đều biên dịch, và trong thân method đọc được phần tử từ {{src}} rồi {{add}} vào {{dst}}. Chữ ký nào đúng?`,
  options: [
    `static <T> void copy(List<T> src, List<T> dst)`,
    `static void copy(List<? super Number> src, List<? extends Number> dst)`,
    `static <T> void copy(List<? extends T> src, List<? super T> dst)`,
    `static void copy(List<Object> src, List<Object> dst)`
  ],
  answer: 2,
  explain: `**Đáp án đúng: {{static <T> void copy(List<? extends T> src, List<? super T> dst)}}.**

### Vì sao đúng (quy tắc PECS: Producer Extends, Consumer Super)
- {{src}} là **nguồn đọc** (producer) → dùng {{? extends T}}: đọc ra thì phần tử có kiểu là {{T}} (hoặc con của T).
- {{dst}} là **nơi ghi** (consumer) → dùng {{? super T}}: chắc chắn chấp nhận được {{T}} để add vào.

Với {{copy(List<Integer> src, List<Number> dst)}}: compiler suy ra {{T = Integer}} ({{List<Integer>}} hợp {{? extends Integer}}, {{List<Number>}} hợp {{? super Integer}}). Với {{copy(List<Double> src, List<Object> dst)}} suy ra {{T = Double}}. Đây là chữ ký tương tự {{Collections.copy}}.

### Vì sao mỗi phương án sai
- **static <T> void copy(List<T> src, List<T> dst)**: sai vì generics **bất biến**. {{T}} phải vừa là {{Integer}} vừa là {{Number}} cùng lúc → không suy luận được, biên dịch lỗi.
- **static void copy(List<? super Number> src, List<? extends Number> dst)**: sai vì đảo ngược PECS. Đọc từ {{? super Number}} chỉ nhận được {{Object}} (không an toàn đọc thành {{Number}}), và không thể {{add}} phần tử {{Number}} vào {{List<? extends Number>}} (vì không biết chính xác kiểu con nào). Ngoài ra {{List<Integer>}} không phải {{? super Number}} nên lời gọi đầu tiên cũng không khớp.
- **static <T> void copy(List<? extends T> src, List<? super T> dst)**: đúng như trên.
- **static void copy(List<Object> src, List<Object> dst)**: sai vì {{List<Integer>}} **không phải** subtype của {{List<Object>}} (bất biến), nên cả hai lời gọi đều lỗi kiểu.

> Senior tip: đặt wildcard ở **tham số** API để caller linh hoạt; tránh trả về kiểu wildcard. Xem {{Stream.flatMap}}, {{Comparator.comparing}} để quen PECS.`
},
{
  id: 'qz-core-015', topic: 'core', level: 'senior',
  q: `Class {{Point}} override {{equals}} nhưng **quên override {{hashCode}}**. Đoạn code sau thường in ra gì?
~~~java
class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }
    @Override public boolean equals(Object o) {
        return o instanceof Point p && p.x == x && p.y == y;
    }
}
Set<Point> s = new HashSet<>();
s.add(new Point(1, 2));
System.out.println(s.contains(new Point(1, 2)) + " "
    + List.of(new Point(1, 2)).contains(new Point(1, 2)));
~~~`,
  options: [
    `true true`,
    `false false`,
    `Lỗi biên dịch vì override equals bắt buộc phải override hashCode`,
    `Gần như luôn là false true`
  ],
  answer: 3,
  explain: `**Đáp án đúng: gần như luôn là false true.**

### Vì sao đúng
- {{HashSet.contains}} tính {{hashCode()}} để tìm bucket **trước**, sau đó mới so {{equals}} trong bucket đó. Không override thì {{hashCode}} là identity hash (thường khác nhau giữa hai object), nên tìm sai bucket và trả về {{false}} (trừ khi trùng hash ngẫu nhiên, xác suất rất nhỏ).
- {{List.contains}} chỉ duyệt tuần tự và gọi {{equals}} → {{true}}.

Contract: {{a.equals(b)}} ⇒ {{a.hashCode() == b.hashCode()}}. Vi phạm làm mọi cấu trúc dựa trên hash (HashMap, HashSet, cache key, {{distinct()}} của Stream) hoạt động sai một cách âm thầm.

### Vì sao các phương án còn lại sai
- **true true**: chỉ đúng khi có hashCode nhất quán với equals.
- **false false**: List không dùng hashCode nên vẫn tìm thấy.
- **Lỗi biên dịch**: compiler không kiểm tra contract này; chỉ IDE/static analysis cảnh báo.

> Senior tip: dùng {{record}} cho value object để equals/hashCode được sinh tự động và luôn khớp nhau. Với class thường, sinh bằng IDE/Lombok và thêm test bằng EqualsVerifier. Bug này hay lộ ra trên production dưới dạng "cache hit rate 0%" hoặc "dedupe không chạy".`
},
{
  id: 'qz-core-016', topic: 'core', level: 'senior',
  q: `Class {{Cache}} (giữ vài trăm MB dữ liệu) tạo các object {{Entry}} là **non-static inner class**, rồi đẩy Entry vào một registry {{static}} sống suốt đời ứng dụng. Heap dump cho thấy hàng trăm instance {{Cache}} không được thu hồi dù code đã bỏ mọi tham chiếu tới chúng. Nguyên nhân khả dĩ nhất?`,
  options: [
    `Non-static inner class giữ this$0 trỏ outer instance; static registry giữ Entry nên kéo cả Cache`,
    `Registry dùng HashMap không thread-safe nên GC không quét được — thread-safety không ảnh hưởng reachability`,
    `Inner class được lưu trong Metaspace nên object của nó không bao giờ bị GC — Metaspace chỉ chứa metadata, instance vẫn nằm heap`,
    `GC không thu hồi object có kích thước lớn hơn region của G1 — object lớn vẫn được GC khi không reachable`
  ],
  answer: 0,
  explain: `**Đáp án đúng: inner class giữ tham chiếu ngầm tới outer instance.**

### Vì sao đúng
Non-static inner class luôn được compiler thêm một field ẩn (thường tên {{this$0}}) trỏ tới instance bao ngoài, để code bên trong truy cập field của outer. Chuỗi tham chiếu:
~~~text
GC root (static registry) -> Entry -> this$0 -> Cache (vài trăm MB)
~~~
Chỉ cần một Entry còn sống là cả Cache không được GC. Sửa: khai báo {{static class Entry}} (static nested class không có tham chiếu ngầm), chỉ truyền dữ liệu cần thiết vào.

### Vì sao các phương án còn lại sai
- **HashMap không thread-safe**: thread-safety không liên quan đến khả năng GC; GC chỉ xét reachability.
- **Metaspace**: Metaspace chứa **metadata của class**, còn instance vẫn nằm trên heap và bị GC bình thường khi không reachable.
- **Region của G1**: object lớn là humongous object, vẫn được thu hồi khi không reachable.

> Senior tip: anonymous class và lambda trong method instance có dùng {{this}} (hoặc field) cũng capture outer instance. Trong heap dump (Eclipse MAT), chạy "Path to GC Roots" trên object Cache sẽ thấy ngay {{this$0}}. Quy tắc Effective Java: nested class mặc định nên là {{static}} trừ khi thực sự cần outer instance.`
},
{
  id: 'qz-core-017', topic: 'core', level: 'lead', multi: true,
  q: `Code review class sau, được tuyên bố là immutable. Những điểm nào khiến nó **không thực sự bất biến**? (Chọn 3)
~~~java
public final class Order {
    private final String id;
    private final List<String> items;
    private final Date createdAt;
    public Order(String id, List<String> items, Date createdAt) {
        this.id = id;
        this.items = items;
        this.createdAt = createdAt;
    }
    public String id() { return id; }
    public List<String> items() { return Collections.unmodifiableList(items); }
    public Date createdAt() { return createdAt; }
}
~~~`,
  options: [
    `Constructor gán thẳng list của caller; caller sửa list gốc thì items() cũng thay đổi`,
    `Field id kiểu String có thể bị đổi, phải defensive copy bằng new String(id)`,
    `Constructor lưu thẳng tham chiếu Date của caller`,
    `Class khai báo final nên không thể là immutable đúng nghĩa`,
    `Getter createdAt() trả về chính object Date bên trong, caller gọi setTime() được`
  ],
  answer: [0, 2, 4],
  explain: `**Đáp án đúng: list gán thẳng, Date lưu thẳng, và getter trả về Date mutable.**

### Vì sao đúng
Immutable thật cần: class {{final}}, field {{private final}}, **defensive copy ở đầu vào và đầu ra** với mọi thành phần mutable.
- {{this.items = items}}: {{unmodifiableList}} chỉ là **view** chặn ghi qua getter, nhưng caller vẫn giữ list gốc và sửa được → nội dung Order đổi. Sửa: {{this.items = List.copyOf(items)}} (copy và đồng thời chặn null).
- {{this.createdAt = createdAt}}: {{Date}} mutable, caller gọi {{setTime}} trên object gốc là đổi Order. Sửa: {{new Date(createdAt.getTime())}}, tốt hơn là dùng {{Instant}} (immutable).
- Getter trả về {{createdAt}} trực tiếp cũng để lộ object mutable.

### Vì sao các phương án còn lại sai
- **String id**: String immutable, không cần copy (reflection phá được mọi thứ, không phải tiêu chí thiết kế).
- **final class**: ngược lại, {{final}} là một **yêu cầu** để subclass không thêm trạng thái mutable hoặc override getter.

> Senior tip: dùng {{record}} + {{List.copyOf}} trong compact constructor + kiểu thời gian {{java.time}} là cách nhanh nhất để có immutable thật. Nhớ rằng record chỉ bất biến **nông** (shallow): record chứa {{ArrayList}} vẫn bị sửa từ bên ngoài nếu không copy.`
},
{
  id: 'qz-core-018', topic: 'core', level: 'senior',
  q: `Job chạy lúc 02:30 hằng ngày theo {{ZoneId.of("America/New_York")}}. Ngày 2025-03-09 là ngày chuyển sang giờ mùa hè (đồng hồ nhảy từ 02:00 lên 03:00). Lời gọi sau trả về gì?
~~~java
ZonedDateTime t = ZonedDateTime.of(
    LocalDate.of(2025, 3, 9), LocalTime.of(2, 30), ZoneId.of("America/New_York"));
~~~`,
  options: [
    `Ném DateTimeException vì 02:30 ngày đó không tồn tại`,
    `2025-03-09T03:30-04:00, giờ được dời tiến thêm đúng độ dài khoảng trống`,
    `2025-03-09T02:30-05:00, giữ nguyên offset mùa đông`,
    `2025-03-09T03:00-04:00, làm tròn tới thời điểm hợp lệ đầu tiên`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 2025-03-09T03:30-04:00.**

### Vì sao đúng
Theo Javadoc của {{ZonedDateTime.of}}/{{ofLocal}}: khi local date-time rơi vào **gap** (khoảng thời gian không tồn tại do đồng hồ nhảy tiến), local time được **dời muộn hơn đúng bằng độ dài gap** (1 giờ) và dùng offset mùa hè. Vì vậy 02:30 trở thành 03:30 EDT (-04:00).
Với **overlap** (mùa thu, 01:30 xuất hiện hai lần), mặc định chọn offset **trước** chuyển đổi; có thể đổi bằng {{withLaterOffsetAtOverlap()}}.

### Vì sao các phương án còn lại sai
- **DateTimeException**: {{ZonedDateTime.of}} không ném lỗi với gap; chỉ {{ZonedDateTime.ofStrict}} mới ném.
- **02:30-05:00**: offset -05:00 không hợp lệ cho thời điểm đó tại New York; java.time luôn trả về tổ hợp hợp lệ.
- **03:00**: không làm tròn mà dời theo độ dài gap.

> Senior tip: scheduler dùng giờ địa phương sẽ **chạy hai lần** hoặc **bỏ lỡ** job ở ngày đổi giờ (Spring {{@Scheduled(cron, zone)}} cũng phải xử lý chuyện này). Với job quan trọng (đối soát, tính lãi), lên lịch theo UTC hoặc chọn giờ ngoài khoảng 01:00–03:00. Lưu thời điểm trong DB dưới dạng {{Instant}}/{{timestamptz}}, chỉ quy đổi sang zone khi hiển thị.`
},
{
  id: 'qz-core-019', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
enum Status { NEW, PAID, SHIPPED }
Map<Status, Integer> m = new EnumMap<>(Status.class);
m.put(Status.SHIPPED, 3);
m.put(Status.NEW, 1);
m.put(Status.PAID, 2);
System.out.println(m.keySet() + " " + Status.valueOf("PAID").ordinal());
~~~`,
  options: [
    `[SHIPPED, NEW, PAID] 1`,
    `[NEW, PAID, SHIPPED] 2`,
    `[NEW, PAID, SHIPPED] 1`,
    `Thứ tự không xác định vì EnumMap dựa trên hash; 1`
  ],
  answer: 2,
  explain: `**Đáp án đúng: [NEW, PAID, SHIPPED] 1.**

### Vì sao đúng
- {{EnumMap}} bên trong là **một mảng** đánh chỉ số theo {{ordinal()}} của enum, nên luôn duyệt theo **thứ tự khai báo** của enum, không phụ thuộc thứ tự put. Nhờ vậy nó rất nhanh và gọn (không có Node, không hash).
- {{ordinal()}} bắt đầu từ 0: NEW = 0, PAID = 1, SHIPPED = 2.

### Vì sao các phương án còn lại sai
- **[SHIPPED, NEW, PAID]**: đó là thứ tự chèn (như LinkedHashMap), EnumMap không giữ thứ tự chèn.
- **ordinal 2**: ordinal tính từ 0.
- **Dựa trên hash**: EnumMap không dùng hash, thứ tự là xác định.

> Senior tip: **không bao giờ lưu {{ordinal()}} xuống DB** (JPA {{EnumType.ORDINAL}} là mặc định của {{@Enumerated}}!). Chỉ cần ai đó chèn hằng mới vào giữa enum là toàn bộ dữ liệu cũ bị hiểu sai nghĩa. Dùng {{@Enumerated(EnumType.STRING)}} hoặc một mã cố định do bạn định nghĩa kèm {{AttributeConverter}}.`
},
{
  id: 'qz-core-020', topic: 'core', level: 'senior', multi: true,
  q: `Class {{C}} không biên dịch được vì xung đột default method. Những cách sửa nào hợp lệ? (Chọn 2)
~~~java
interface A { default String hi() { return "A"; } }
interface B { default String hi() { return "B"; } }
class C implements A, B { }
~~~`,
  options: [
    `Override hi() trong C và gọi A.super.hi() để chọn hành vi của A`,
    `Override hi() trong C và gọi super.hi()`,
    `Cho B extends A và override hi() trong B; khi đó C implements A, B biên dịch được và dùng hi() của B`,
    `Chỉ cần đánh dấu C là abstract, không cần override`,
    `Thêm @FunctionalInterface lên A để A được ưu tiên`
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: override và gọi {{A.super.hi()}}; hoặc cho B extends A và override.**

### Vì sao đúng
Quy tắc giải xung đột default method:
1. **Class thắng interface**: method trong class (hoặc superclass) luôn ưu tiên.
2. **Interface cụ thể hơn thắng**: nếu B extends A và override hi(), thì B "cụ thể hơn" nên C dùng B.hi() mà không lỗi.
3. Còn lại (A, B ngang hàng) → class phải **tự override** và có thể chọn một bản bằng cú pháp {{X.super.method()}}.

### Vì sao các phương án còn lại sai
- **super.hi()**: {{super}} trỏ tới superclass ({{Object}}), không có hi() → lỗi biên dịch. Phải ghi rõ tên interface.
- **abstract class C**: JLS vẫn báo lỗi khi một class (kể cả abstract) thừa hưởng hai default method xung đột mà không override.
- **@FunctionalInterface**: annotation chỉ kiểm tra interface có đúng một abstract method, không ảnh hưởng thứ tự ưu tiên; ở đây A còn không có abstract method nào nên sẽ lỗi.

> Senior tip: xung đột này hay xảy ra khi nâng cấp thư viện thêm default method trùng tên, làm code client đột nhiên không biên dịch (ví dụ Java 21 thêm {{getFirst()}}/{{reversed()}} vào List gây xung đột với interface tự viết). Khi thiết kế API, chọn tên default method đủ đặc thù.`
},

// ===================== collections =====================
{
  id: 'qz-collections-007', topic: 'collections', level: 'mid',
  q: `Đoạn code sau cho kết quả gì?
~~~java
List<Integer> list = new ArrayList<>(List.of(1, 2, 3, 4));
for (Integer x : list) {
    if (x == 3) list.remove(x);
}
System.out.println(list);
~~~`,
  options: [
    `Ném ConcurrentModificationException`,
    `[1, 2, 3] vì list.remove(x) với x = 3 xoá phần tử ở index 3`,
    `Vòng lặp chạy vô hạn`,
    `[1, 2, 4], không ném exception`
  ],
  answer: 3,
  explain: `**Đáp án đúng: in [1, 2, 4] và không ném exception.**

### Vì sao đúng
For-each dùng {{Iterator}} của ArrayList. Hai cơ chế quan trọng:
- {{hasNext()}} chỉ kiểm tra {{cursor != size}}.
- {{next()}} mới kiểm tra {{modCount}} để ném {{ConcurrentModificationException}}.

Diễn biến: sau khi trả về 3, {{cursor = 3}}. {{list.remove(x)}} xoá phần tử 3, {{size}} còn 3. Lần lặp tiếp, {{hasNext()}} thấy {{cursor == size}} nên trả về {{false}} → vòng lặp kết thúc, **không gọi next()** nên không có CME, và phần tử 4 cũng không được duyệt. Xoá **phần tử áp chót** là trường hợp đặc biệt "lọt lưới" fail-fast.

### Vì sao các phương án còn lại sai
- **CME**: sẽ xảy ra nếu xoá phần tử khác (ví dụ 2), nhưng không xảy ra với phần tử áp chót.
- **Xoá index 3**: {{x}} là {{Integer}} nên gọi overload {{remove(Object)}}, xoá theo giá trị.
- **Vô hạn**: cursor không bao giờ lùi.

> Senior tip: fail-fast là **best-effort**, Javadoc nói rõ không được dựa vào nó để đảm bảo đúng đắn. Code này "chạy được" trong test nhưng sẽ nổ CME khi dữ liệu đổi. Luôn dùng {{list.removeIf(...)}} hoặc {{Iterator.remove()}}.`
},
{
  id: 'qz-collections-008', topic: 'collections', level: 'mid',
  q: `Đoạn code sau cho kết quả gì?
~~~java
String[] arr = {"a", "b", "c"};
List<String> l = Arrays.asList(arr);
arr[0] = "z";
l.set(1, "y");
System.out.println(l + " " + arr[1]);
l.add("d");
~~~`,
  options: [
    `In "[z, y, c] y" rồi ném UnsupportedOperationException ở l.add`,
    `In "[a, y, c] b" rồi add thành công`,
    `In "[z, y, c] y", add thành công vì Arrays.asList trả về java.util.ArrayList`,
    `Ném UnsupportedOperationException ngay ở l.set`
  ],
  answer: 0,
  explain: `**Đáp án đúng: in "[z, y, c] y" rồi ném UnsupportedOperationException.**

### Vì sao đúng
{{Arrays.asList}} trả về {{Arrays$ArrayList}} (một class private trùng tên, **không phải** {{java.util.ArrayList}}), là **view fixed-size** bọc trực tiếp mảng gốc:
- Ghi vào mảng ({{arr[0] = "z"}}) → list thấy ngay.
- {{set}} được hỗ trợ và ghi xuyên xuống mảng → {{arr[1]}} thành "y".
- {{add}}/{{remove}} đổi kích thước → {{UnsupportedOperationException}} (kế thừa từ {{AbstractList}}).

### Vì sao các phương án còn lại sai
- **[a, y, c] b**: list không phải bản copy, hai chiều đều thấy nhau.
- **java.util.ArrayList**: tên giống nhưng là class khác, không thay đổi kích thước được.
- **UOE ở set**: set không đổi kích thước nên được phép (khác với {{List.of}} chặn cả set).

> Senior tip: bẫy thứ hai là gọi {{Arrays.asList}} với một mảng {{int[]}} hai phần tử sẽ cho ra {{List<int[]>}} có **1 phần tử** (mảng primitive không được box). Cần list sửa được thì {{new ArrayList<>(Arrays.asList(arr))}}; cần list bất biến thì {{List.of(arr)}}.`
},
{
  id: 'qz-collections-009', topic: 'collections', level: 'mid',
  q: `Bạn biết trước sẽ nạp đúng 100.000 entry vào một {{HashMap}} và muốn **không xảy ra lần resize nào**, giữ load factor mặc định. Trên Java 21, cách khai báo nào đúng?`,
  options: [
    `new HashMap<>(100_000)`,
    `HashMap.newHashMap(100_000)`,
    `new HashMap<>(); rồi gọi map.ensureCapacity(100_000)`,
    `new HashMap<>(75_000), vì 75.000 / 0.75 = 100.000`
  ],
  answer: 1,
  explain: `**Đáp án đúng: {{HashMap.newHashMap(100_000)}}.**

### Vì sao đúng
Tham số constructor {{HashMap(int)}} là **capacity của bảng**, không phải số phần tử. Resize xảy ra khi {{size > capacity * loadFactor}}. Factory {{newHashMap(int numMappings)}} (thêm từ **Java 19**) tính sẵn capacity = {{numMappings / 0.75}} rồi làm tròn lên luỹ thừa 2, nên chứa đủ số phần tử mà không resize. Tương tự có {{HashSet.newHashSet}}, {{LinkedHashMap.newLinkedHashMap}}.

### Vì sao các phương án còn lại sai
- **new HashMap<>(100_000)**: capacity làm tròn lên 131.072, threshold = 131.072 × 0.75 = 98.304 < 100.000 → vẫn resize **một lần** ở phần tử thứ 98.305 (copy toàn bộ bảng).
- **ensureCapacity**: HashMap không có method này (đó là của ArrayList) → lỗi biên dịch.
- **75.000**: đi ngược công thức; capacity 131.072 → threshold 98.304, vẫn resize. Muốn tự tính thì phải là {{100_000 / 0.75 + 1}}.

> Senior tip: trước Java 19, Guava có {{Maps.newHashMapWithExpectedSize}}. Pre-size quan trọng khi map rất lớn hoặc tạo liên tục trong hot path; với map nhỏ, lợi ích không đáng kể. Đừng dùng {{loadFactor = 1.0}} để "tiết kiệm": chuỗi va chạm dài hơn, get chậm hơn.`
},
{
  id: 'qz-collections-010', topic: 'collections', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
record Emp(String name, int age) {}
Set<Emp> s = new TreeSet<>(Comparator.comparingInt(Emp::age));
s.add(new Emp("An", 30));
s.add(new Emp("Binh", 30));
s.add(new Emp("Chi", 25));
System.out.println(s.size() + " " + s.contains(new Emp("Zed", 30)));
~~~`,
  options: [
    `3 false`,
    `3 true`,
    `2 true`,
    `2 false`
  ],
  answer: 2,
  explain: `**Đáp án đúng: 2 true.**

### Vì sao đúng
{{TreeSet}}/{{TreeMap}} **không dùng equals/hashCode**; chúng xác định "trùng" bằng {{compare(a, b) == 0}}. Comparator chỉ so tuổi:
- "Binh" (30) so với "An" (30) → 0 → bị coi là trùng, {{add}} trả về false và **không thêm**. Size = 2 (An, Chi).
- {{contains(new Emp("Zed", 30))}} → compare với An = 0 → {{true}}, dù record Emp("Zed", 30) không equals Emp("An", 30).

### Vì sao các phương án còn lại sai
- **3 false / 3 true**: chỉ đúng với HashSet (dùng equals của record so cả name và age).
- **2 false**: contains cũng dùng comparator, nên tìm thấy.

> Senior tip: comparator nên **nhất quán với equals**; nếu sort theo trường không unique thì thêm tie-breaker: {{comparingInt(Emp::age).thenComparing(Emp::name)}}. Bug thật: dùng TreeSet để "khử trùng và sắp xếp" giao dịch theo thời gian, hai giao dịch cùng millisecond bị mất một cái mà không có lỗi nào.`
},
{
  id: 'qz-collections-011', topic: 'collections', level: 'senior',
  q: `Bạn dựng LRU cache dung lượng 2 bằng {{LinkedHashMap}}. Đoạn code sau in ra gì?
~~~java
Map<String, Integer> lru = new LinkedHashMap<>(16, 0.75f, true) {
    @Override
    protected boolean removeEldestEntry(Map.Entry<String, Integer> e) {
        return size() > 2;
    }
};
lru.put("a", 1);
lru.put("b", 2);
lru.get("a");
lru.put("c", 3);
System.out.println(lru.keySet());
~~~`,
  options: [
    `[b, c]`,
    `[a, b, c]`,
    `[c, a]`,
    `[a, c]`
  ],
  answer: 3,
  explain: `**Đáp án đúng: [a, c].**

### Vì sao đúng
- Tham số thứ 3 {{accessOrder = true}}: mỗi lần {{get}}/{{put}} một key, entry đó được chuyển xuống **cuối** danh sách liên kết (vị trí "mới dùng nhất"). Đầu danh sách là entry ít dùng gần đây nhất.
- Diễn biến: put a, b → [a, b]; get a → [b, a]; put c → [b, a, c]; sau put, {{removeEldestEntry}} thấy size 3 > 2 → xoá phần tử đầu (b) → [a, c].
- {{keySet()}} duyệt từ cũ đến mới nên in [a, c].

### Vì sao các phương án còn lại sai
- **[b, c]**: đó là kết quả nếu {{accessOrder = false}} (thứ tự chèn), khi đó get không đổi vị trí và a bị xoá.
- **[a, b, c]**: removeEldestEntry trả về true khi vượt 2, nên eldest bị xoá.
- **[c, a]**: thứ tự duyệt là từ ít dùng gần đây đến dùng gần đây nhất, không đảo ngược.

> Senior tip: LinkedHashMap LRU **không thread-safe**, và ở chế độ access-order thì ngay cả {{get}} cũng là thao tác ghi (sửa liên kết), nên bọc {{synchronizedMap}} sẽ thành nút cổ chai. Production nên dùng Caffeine (W-TinyLFU, hit rate tốt hơn LRU, có TTL, metrics).`
},
{
  id: 'qz-collections-012', topic: 'collections', level: 'senior',
  q: `Cần lấy **top 100 sản phẩm bán chạy nhất** từ một luồng 50 triệu bản ghi (đọc tuần tự, không vừa bộ nhớ). Cách nào đúng và hiệu quả?`,
  options: [
    `PriorityQueue min-heap giữ tối đa 100 phần tử; vượt 100 thì poll() phần tử nhỏ nhất. O(n log 100), O(100) bộ nhớ`,
    `PriorityQueue max-heap chứa toàn bộ bản ghi rồi poll() 100 lần — bộ nhớ O(n), không vừa 50 triệu record`,
    `Đưa vào TreeSet sắp theo số lượng bán, giữ tối đa 100 phần tử — hai sản phẩm cùng sales bị coi trùng và mất dữ liệu`,
    `PriorityQueue min-heap kích thước 100, cuối cùng duyệt iterator() là ra danh sách đã sắp xếp giảm dần`
  ],
  answer: 0,
  explain: `**Đáp án đúng: min-heap kích thước K = 100.**

### Vì sao đúng
Min-heap giữ **100 phần tử lớn nhất đã thấy**, gốc heap ({{peek()}}) là phần tử nhỏ nhất trong top hiện tại:
~~~java
PriorityQueue<Item> pq = new PriorityQueue<>(Comparator.comparingLong(Item::sold));
for (Item it : stream) {
    pq.offer(it);
    if (pq.size() > 100) pq.poll();   // loại phần tử nhỏ nhất
}
~~~
Mỗi thao tác O(log K) → tổng O(n log K), bộ nhớ chỉ O(K). Có thể tối ưu thêm: chỉ offer khi {{it.sold() > pq.peek().sold()}}.

### Vì sao các phương án còn lại sai
- **Max-heap toàn bộ**: bộ nhớ O(n) = 50 triệu object, không vừa RAM.
- **TreeSet**: hai sản phẩm có cùng số lượng bán bị coi là trùng (compare = 0) và **mất dữ liệu**, trừ khi thêm tie-breaker.
- **iterator() của PriorityQueue**: duyệt theo thứ tự mảng heap, **không** có thứ tự sắp xếp. Phải poll() lần lượt (ra thứ tự tăng dần) rồi đảo.

> Senior tip: ở quy mô phân tán (nhiều partition Kafka), mỗi node tính top-K cục bộ rồi merge K×N ứng viên. Nếu chấp nhận xấp xỉ với dữ liệu vô hạn, dùng Count-Min Sketch + heap (heavy hitters).`
},
{
  id: 'qz-collections-013', topic: 'collections', level: 'senior', multi: true,
  q: `Cần xoá mọi đơn hàng có trạng thái {{CANCELLED}} khỏi một {{ArrayList<Order>}} (chỉ một thread truy cập). Những cách nào **đúng**? (Chọn 2)`,
  options: [
    `Duyệt for-each và gọi list.remove(o) khi gặp đơn CANCELLED`,
    `list.removeIf(o -> o.status() == Status.CANCELLED)`,
    `Dùng Iterator tường minh và gọi it.remove() khi gặp đơn CANCELLED`,
    `for (int i = 0; i < list.size(); i++) nếu đơn thứ i bị huỷ thì list.remove(i)`,
    `list.stream().filter(o -> o.status() == Status.CANCELLED).forEach(list::remove)`
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: {{removeIf}} và {{Iterator.remove()}}.**

### Vì sao đúng
- {{removeIf}} của ArrayList đánh dấu các phần tử cần xoá rồi **dồn mảng một lần**: O(n), gọn và an toàn.
- {{Iterator.remove()}} xoá phần tử vừa trả về và cập nhật {{expectedModCount}} của iterator, nên không gây CME. Tuy nhiên mỗi lần remove trên ArrayList dịch mảng O(n), nên tổng có thể O(n²) khi xoá nhiều.

### Vì sao các phương án còn lại sai
- **for-each + list.remove**: sửa list trực tiếp làm lệch {{modCount}}, lần {{next()}} tiếp theo ném {{ConcurrentModificationException}}.
- **for theo index + remove(i)**: sau khi xoá, các phần tử dồn lên một vị trí mà {{i}} vẫn tăng → **bỏ sót** phần tử ngay sau (hai đơn huỷ liền nhau thì chỉ xoá được một). Chỉ đúng khi duyệt ngược từ cuối.
- **stream().forEach(list::remove)**: sửa nguồn trong lúc stream đang duyệt (vi phạm non-interference); spliterator của ArrayList kiểm tra modCount và ném CME.

> Senior tip: trong review, coi "sửa collection khi đang duyệt" là red flag. Nếu cần vừa lọc vừa giữ list gốc, tạo list mới bằng {{stream().filter(...).toList()}}. Với Map: {{map.entrySet().removeIf(e -> ...)}} hoặc {{map.values().removeIf(...)}}.`
},
{
  id: 'qz-collections-014', topic: 'collections', level: 'senior', multi: true,
  q: `Code review thấy thuật toán DFS (single-thread) dùng {{Stack<Node>}}. Bạn đề xuất thay bằng {{ArrayDeque<Node>}}. Những lập luận nào **đúng**? (Chọn 2)`,
  options: [
    `Stack kế thừa Vector nên mọi method đều synchronized, tốn chi phí khoá vô ích; ArrayDeque không đồng bộ và nhanh hơn`,
    `ArrayDeque.push()/pop() thao tác ở đầu deque, dùng như stack LIFO được ngay`,
    `ArrayDeque cho phép push(null) để làm phần tử đánh dấu (sentinel)`,
    `Duyệt Stack bằng for-each cho cùng thứ tự với duyệt ArrayDeque đã push cùng dữ liệu`,
    `ArrayDeque thread-safe nên sau này chia sẻ giữa nhiều thread cũng an toàn`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: Stack synchronized thừa (ArrayDeque nhanh hơn) và push/pop của ArrayDeque là LIFO.**

### Vì sao đúng
- {{Stack extends Vector}}: mọi method {{synchronized}}, lại còn lộ các method của List ({{add(index)}}, {{get(i)}}) cho phép phá vỡ ngữ nghĩa stack. Javadoc của Stack khuyến nghị dùng {{Deque}}.
- {{ArrayDeque}} là mảng vòng (circular buffer), push/pop ở đầu O(1) amortized, cache-friendly, nhanh hơn cả LinkedList (không tạo node).

### Vì sao các phương án còn lại sai
- **push(null)**: ArrayDeque **cấm null** (ném NPE) vì null được dùng để báo deque rỗng ({{poll()}} trả về null).
- **Cùng thứ tự duyệt**: iterator của Stack (Vector) đi từ đáy lên đỉnh (thứ tự push), còn iterator của ArrayDeque dùng làm stack đi từ đỉnh xuống. Code in ra stack sẽ đổi thứ tự sau khi migrate, cần lưu ý.
- **Thread-safe**: ArrayDeque không thread-safe. Cần dùng chung giữa thread thì dùng {{ConcurrentLinkedDeque}} hoặc {{LinkedBlockingDeque}}.

> Senior tip: tương tự, {{Vector}}, {{Hashtable}}, {{StringBuffer}} là di sản đồng bộ thô; trong code mới chọn bản không đồng bộ, và khi cần concurrency thì chọn cấu trúc trong {{java.util.concurrent}} được thiết kế cho việc đó.`
},
{
  id: 'qz-collections-015', topic: 'collections', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
List<String> src = new ArrayList<>(List.of("a", "b"));
List<String> view = Collections.unmodifiableList(src);
List<String> copy = List.copyOf(src);
src.add("c");
System.out.println(view.size() + " " + copy.size());
~~~`,
  options: [
    `2 2`,
    `3 2`,
    `3 3`,
    `Ném UnsupportedOperationException ở src.add vì src đã được bọc unmodifiable`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 3 2.**

### Vì sao đúng
- {{Collections.unmodifiableList(src)}} là **view chỉ đọc**: chặn ghi qua chính view, nhưng vẫn phản ánh mọi thay đổi trên list gốc → size 3.
- {{List.copyOf(src)}} tạo **bản copy bất biến thật** (snapshot) → vẫn 2. (Nếu đầu vào đã là list bất biến từ {{List.of}}/{{copyOf}} thì copyOf có thể trả lại chính nó, không copy.)

### Vì sao các phương án còn lại sai
- **2 2**: view không phải snapshot.
- **3 3**: copyOf không liên kết với list gốc.
- **UOE ở src.add**: bọc unmodifiable không làm list gốc mất khả năng ghi; chỉ view bị chặn.

> Senior tip: khi trả collection từ API, {{unmodifiableList}} chỉ đủ nếu bạn kiểm soát list gốc; nếu list gốc nhận từ caller thì phải {{List.copyOf}}. Lưu ý {{List.copyOf}}/{{List.of}} **cấm null** (NPE, kể cả {{contains(null)}}), còn {{unmodifiableList}} chấp nhận null.`
},
{
  id: 'qz-collections-016', topic: 'collections', level: 'senior', multi: true,
  q: `Dữ liệu đầu vào có thể chứa {{null}}. Những thao tác nào chạy **không ném exception**? (Chọn 3)`,
  options: [
    `new HashMap<String, Integer>().put(null, 1)`,
    `new ConcurrentHashMap<String, Integer>().put("k", null)`,
    `new TreeMap<String, Integer>().put(null, 1)`,
    `new ArrayList<String>().add(null)`,
    `new ArrayDeque<String>().offer(null)`,
    `new LinkedHashSet<String>().add(null)`
  ],
  answer: [0, 3, 5],
  explain: `**Đáp án đúng: HashMap.put(null, …), ArrayList.add(null), LinkedHashSet.add(null).**

### Vì sao đúng
- {{HashMap}} cho phép **một key null** (hash của null quy ước là 0, nằm ở bucket 0) và nhiều value null.
- {{ArrayList}} chấp nhận null như mọi phần tử.
- {{LinkedHashSet}} dựa trên LinkedHashMap nên chấp nhận một phần tử null.

### Vì sao các phương án còn lại sai
- **ConcurrentHashMap**: cấm cả key lẫn value null (NPE). Lý do thiết kế: trong môi trường concurrent, {{get(k) == null}} phải mang nghĩa duy nhất "không có key"; nếu cho phép value null thì không phân biệt được, và không thể kiểm tra rồi hành động một cách nguyên tử.
- **TreeMap.put(null)** với natural ordering: phải gọi {{compareTo}} trên key → NPE (kể cả khi map rỗng, vì TreeMap gọi compare(key, key) để kiểm tra kiểu).
- **ArrayDeque.offer(null)**: cấm null vì {{poll()}}/{{peek()}} dùng null để báo deque rỗng.

> Senior tip: khi migrate {{HashMap}} sang {{ConcurrentHashMap}} để "sửa lỗi thread-safety", code cũ có {{put(k, null)}} sẽ nổ NPE trên production. Grep trước các chỗ put có thể null và dùng {{Optional}} hoặc sentinel object.`
},
{
  id: 'qz-collections-017', topic: 'collections', level: 'mid',
  q: `Service cần giữ **10 triệu id kiểu long** trong bộ nhớ để kiểm tra tồn tại (JVM 64-bit, compressed oops). Dùng {{HashSet<Long>}} tốn khoảng bao nhiêu heap, và lựa chọn tốt hơn là gì?`,
  options: [
    `Khoảng 80 MB vì mỗi long 8 byte, HashSet không tốn thêm đáng kể — bỏ qua boxing và overhead node`,
    `Khoảng 160 MB; chuyển sang LinkedList<Long> để giảm overhead — mỗi node 24 byte + Long 24 byte, tra cứu O(n)`,
    `Cỡ 600 MB (Node + Long box + bucket); dùng long[] sort + binarySearch (80 MB)`,
    `Cỡ 600 MB; chuyển sang TreeSet<Long> vì cây gọn hơn bảng băm — TreeMap.Entry 40 byte, tốn hơn HashSet`
  ],
  answer: 2,
  explain: `**Đáp án đúng: cỡ 600 MB; dùng long[] sort + binarySearch hoặc primitive collection.**

### Vì sao đúng
Ước lượng mỗi phần tử trong {{HashSet<Long>}} (HashSet bọc HashMap):
| Thành phần | Kích thước xấp xỉ |
|---|---|
| {{HashMap.Node}} (header 12 + hash 4 + key/value/next 3×4) | 32 byte |
| Object {{Long}} (header 12 + long 8, căn 8) | 24 byte |
| Slot trong mảng bảng (capacity ~16M × 4 byte / 10M) | ~6–7 byte |
Tổng ~62 byte × 10 triệu ≈ **600 MB**, gấp ~7 lần dữ liệu thật (80 MB). {{long[]}} đã sort chỉ 80 MB, tra cứu O(log n) ≈ 24 bước; hoặc dùng {{LongOpenHashSet}} (fastutil), Eclipse Collections, RoaringBitmap nếu id dày đặc.

### Vì sao các phương án còn lại sai
- **80 MB**: bỏ qua boxing và overhead node/bảng băm.
- **LinkedList<Long>**: mỗi node 24 byte + Long 24 byte, lại tra cứu O(n), tệ hơn mọi mặt.
- **TreeSet<Long>**: mỗi {{TreeMap.Entry}} (key, value, left, right, parent, color) khoảng 40 byte, còn tốn hơn HashSet.

> Senior tip: con số này hay xuất hiện trong heap dump: {{java.lang.Long}} và {{HashMap$Node}} đứng đầu histogram. Trước khi tăng {{-Xmx}}, hãy hỏi "có thể lưu primitive không?". Với tập id cần chia sẻ giữa nhiều instance thì cân nhắc Redis set hoặc Bloom filter (chấp nhận false positive).`
},
{
  id: 'qz-collections-018', topic: 'collections', level: 'senior',
  q: `Màn hình bảng xếp hạng cần sắp theo điểm giảm dần, người **chưa có điểm (null)** xếp cuối. Đoạn code sau in ra gì?
~~~java
record P(String name, Integer score) {}
List<P> ps = new ArrayList<>(List.of(
    new P("An", 8), new P("Binh", null), new P("Chi", 9)));
ps.sort(Comparator.comparing(P::score,
        Comparator.nullsLast(Comparator.reverseOrder())));
System.out.println(ps.stream().map(P::name).toList());
~~~`,
  options: [
    `[Binh, Chi, An]`,
    `NullPointerException vì Comparator.comparing không chịu được key null`,
    `[An, Chi, Binh]`,
    `[Chi, An, Binh]`
  ],
  answer: 3,
  explain: `**Đáp án đúng: [Chi, An, Binh].**

### Vì sao đúng
{{Comparator.comparing(keyExtractor, keyComparator)}} trích key (score) rồi so sánh bằng {{keyComparator}}. Ở đây keyComparator là {{nullsLast(reverseOrder())}}: null đứng cuối, còn giá trị khác null so sánh theo thứ tự đảo (giảm dần). Kết quả: Chi (9), An (8), Binh (null).

### Vì sao các phương án còn lại sai
- **[Binh, Chi, An]**: đó là {{nullsFirst}}.
- **NPE**: sẽ xảy ra với {{Comparator.comparing(P::score)}} một tham số (gọi {{compareTo}} trên null), hoặc {{comparing(P::score).reversed()}}. Bản hai tham số với nullsLast xử lý được null.
- **[An, Chi, Binh]**: thứ tự tăng dần, bỏ qua reverseOrder.

> Senior tip: bẫy kinh điển là {{comparing(P::score).reversed().thenComparing(P::name)}} vs {{comparing(P::score, reverseOrder()).thenComparing(P::name)}}: {{reversed()}} đảo **toàn bộ chuỗi comparator phía trước nó**, dễ đảo nhầm tiêu chí phụ. {{List.sort}} dùng TimSort ổn định, nên sắp nhiều lần theo tiêu chí khác nhau vẫn giữ thứ tự tương đối của phần tử bằng nhau.`
},
{
  id: 'qz-collections-019', topic: 'collections', level: 'senior',
  q: `Unit test so sánh {{Set.of("a", "b", "c").toString()}} với chuỗi cố định {{"[a, b, c]"}}. Trên máy dev pass, trên CI lúc pass lúc fail dù không đổi code. Nguyên nhân?`,
  options: [
    `Set.of/Map.of cố ý xáo thứ tự duyệt bằng một salt ngẫu nhiên chọn mỗi lần khởi động JVM`,
    `String.hashCode() trả kết quả khác nhau giữa các lần chạy JVM`,
    `GC di chuyển object nên thứ tự trong bảng băm thay đổi`,
    `Set.of là view của mảng tham số nên phụ thuộc thứ tự compiler sắp xếp tham số`
  ],
  answer: 0,
  explain: `**Đáp án đúng: Set.of/Map.of dùng salt ngẫu nhiên mỗi lần chạy JVM.**

### Vì sao đúng
Các immutable collection từ {{Set.of}}/{{Map.of}} (Java 9+) tính vị trí phần tử bằng hash kết hợp một **SALT** sinh ngẫu nhiên khi JVM khởi động. Mục đích có chủ đích: **ngăn code phụ thuộc vào thứ tự duyệt** vốn không được đặc tả. Vì vậy thứ tự ổn định trong một lần chạy nhưng đổi giữa các lần chạy.

### Vì sao các phương án còn lại sai
- **String.hashCode**: là công thức xác định ({{s[0]*31^(n-1) + ...}}), giống nhau mọi lần chạy.
- **GC di chuyển object**: vị trí trong bảng băm phụ thuộc hashCode, không phụ thuộc địa chỉ bộ nhớ; identity hash cũng được giữ cố định khi object di chuyển.
- **View của mảng**: Set.of copy phần tử vào cấu trúc riêng, không phải view.

> Senior tip: HashMap/HashSet thường cho thứ tự ổn định nên test "vô tình" pass, rồi gãy khi nâng JDK hoặc đổi capacity. Test nên so sánh theo ngữ nghĩa: {{assertEquals(Set.of(...), actual)}}, JSONAssert/AssertJ {{containsExactlyInAnyOrder}}; cần thứ tự thì dùng {{LinkedHashMap}}/{{TreeMap}} hoặc Jackson {{ORDER_MAP_ENTRIES_BY_KEYS}}.`
},
{
  id: 'qz-collections-020', topic: 'collections', level: 'senior',
  q: `Service đọc 1 triệu dòng vào {{ArrayList<Row>}}, rồi lưu {{bigList.subList(0, 10)}} vào một cache sống lâu để hiển thị "10 dòng mới nhất". Heap cứ tăng sau mỗi lần nạp. Nguyên nhân?`,
  options: [
    `subList copy 10 phần tử nhưng ArrayList gốc không bao giờ tự trimToSize`,
    `subList là view giữ tham chiếu tới list gốc, nên cả 1 triệu Row không được GC`,
    `subList tạo mảng mới có cùng capacity với list gốc`,
    `subList giữ một iterator đang mở khiến ArrayList không giải phóng được`
  ],
  answer: 1,
  explain: `**Đáp án đúng: subList là view giữ tham chiếu list gốc.**

### Vì sao đúng
{{ArrayList.subList}} trả về object {{SubList}} chứa tham chiếu tới list gốc cùng offset và size; mọi thao tác đọc/ghi đi xuyên xuống mảng gốc. Cache giữ SubList → giữ ArrayList gốc → giữ mảng 1 triệu phần tử và toàn bộ Row. Mỗi lần nạp thêm một bản là thêm ~1 triệu object "rò rỉ".
Sửa: {{cache.put(key, List.copyOf(bigList.subList(0, 10)))}} hoặc {{new ArrayList<>(...)}}.

### Vì sao các phương án còn lại sai
- **Copy 10 phần tử**: subList không copy.
- **Mảng mới cùng capacity**: không tạo mảng nào cả.
- **Iterator đang mở**: iterator Java không giữ tài nguyên kiểu "mở/đóng"; vấn đề là tham chiếu, không phải iterator.

> Senior tip: hiện tượng tương tự: {{String.substring}} trước Java 7u6 chia sẻ mảng char gốc, {{ByteBuffer.slice()}}, {{Arrays.asList}}, {{Map.keySet()}}. Trong heap dump, retained size của SubList bất thường lớn so với 10 phần tử là dấu hiệu. Ngoài ra sửa cấu trúc list gốc sau khi lấy subList làm view ném CME khi dùng lại.`
},

// ===================== modern =====================
{
  id: 'qz-modern-007', topic: 'modern', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
Stream.of("a", "bb", "ccc", "dddd")
      .peek(s -> System.out.print("p:" + s + " "))
      .filter(s -> s.length() > 1)
      .map(String::toUpperCase)
      .findFirst()
      .ifPresent(s -> System.out.print("r:" + s));
~~~`,
  options: [
    `p:a p:bb p:ccc p:dddd r:BB`,
    `r:BB p:a p:bb`,
    `p:a p:bb r:BB`,
    `Không in gì từ peek vì peek chỉ chạy ở chế độ debug`
  ],
  answer: 2,
  explain: `**Đáp án đúng: p:a p:bb r:BB.**

### Vì sao đúng
Stream là **lazy** và xử lý **từng phần tử đi hết pipeline** (vertical), không phải xong từng bước cho cả danh sách (horizontal):
1. "a" → peek in {{p:a}} → filter loại.
2. "bb" → peek in {{p:bb}} → filter qua → map thành "BB" → {{findFirst}} có kết quả.
3. {{findFirst}} là **short-circuiting** terminal operation nên dừng, "ccc" và "dddd" không bao giờ được kéo ra.
Sau đó {{ifPresent}} in {{r:BB}}.

### Vì sao các phương án còn lại sai
- **In cả 4 phần tử**: hiểu sai rằng mỗi bước xử lý hết danh sách rồi mới sang bước sau (giống vòng lặp nhiều lượt).
- **r:BB đứng đầu**: ifPresent chỉ chạy sau khi terminal operation trả về Optional.
- **peek chỉ chạy khi debug**: peek chạy bình thường khi phần tử đi qua; điều đúng là peek **có thể không chạy** nếu implementation bỏ qua được phần tử (ví dụ {{count()}} trên nguồn biết trước size từ Java 9).

> Senior tip: đừng đặt side effect quan trọng (ghi log audit, cập nhật state) trong {{peek}}/{{map}}: số lần chạy phụ thuộc short-circuit và tối ưu của JDK. Ví dụ {{List.of(1,2,3).stream().peek(log::info).count()}} trên Java 9+ không in gì vì count tính thẳng từ size.`
},
{
  id: 'qz-modern-008', topic: 'modern', level: 'mid',
  q: `Record sau dùng compact constructor để chuẩn hoá dữ liệu. Đoạn code in ra gì?
~~~java
record Range(int lo, int hi) {
    Range {
        if (lo > hi) { int t = lo; lo = hi; hi = t; }
    }
}
// main:
System.out.println(new Range(5, 1) + " " + new Range(1, 5).equals(new Range(5, 1)));
~~~`,
  options: [
    `Lỗi biên dịch: không được gán lại tham số trong compact constructor`,
    `Range[lo=5, hi=1] false`,
    `Range[lo=1, hi=5] false vì equals của record so sánh tham chiếu`,
    `Range[lo=1, hi=5] true`
  ],
  answer: 3,
  explain: `**Đáp án đúng: Range[lo=1, hi=5] true.**

### Vì sao đúng
Compact constructor không khai báo danh sách tham số; {{lo}}, {{hi}} bên trong là **tham số ngầm**, được phép gán lại. Compiler tự chèn {{this.lo = lo; this.hi = hi;}} **ở cuối** constructor, nên giá trị sau khi hoán đổi mới là giá trị được lưu vào field. Vì vậy {{new Range(5, 1)}} lưu lo=1, hi=5.
Record sinh {{equals}} so sánh **từng component** → hai Range (1, 5) bằng nhau → {{true}}. {{toString}} sinh dạng {{Range[lo=1, hi=5]}}.

### Vì sao các phương án còn lại sai
- **Lỗi biên dịch**: gán lại tham số là hợp lệ; điều bị cấm là gán trực tiếp {{this.lo = ...}} trong compact constructor.
- **[lo=5, hi=1]**: bỏ qua việc field được gán sau thân compact constructor.
- **equals so tham chiếu**: record tự sinh equals theo giá trị component.

> Senior tip: compact constructor là chỗ đặt validation và normalization ({{Objects.requireNonNull}}, {{List.copyOf}} cho component kiểu collection, trim chuỗi). Nhưng tránh hoán đổi âm thầm như ví dụ trong code nghiệp vụ: ném {{IllegalArgumentException}} thường rõ ràng hơn là "tự sửa" dữ liệu sai.`
},
{
  id: 'qz-modern-009', topic: 'modern', level: 'senior',
  q: `Module A khai báo {{sealed interface Payment permits Card, Wallet}}. Module B có {{switch}} pattern matching **exhaustive, không có default** trên Payment. Team thêm {{record Crypto}} vào danh sách permits, build và deploy lại A nhưng **không biên dịch lại B** (vẫn dùng jar cũ). Khi B nhận một Crypto lúc runtime (Java 21), điều gì xảy ra?`,
  options: [
    `B ném MatchException vì compiler chèn nhánh ngầm ném lỗi khi không case nào khớp`,
    `Switch trả về null cho kiểu không khớp — switch expression không bao giờ âm thầm trả null`,
    `JVM từ chối load class Crypto vì B không biết đến nó — class loading không liên quan đến switch ở module khác`,
    `Nhánh case đầu tiên được chọn làm mặc định — không có cơ chế fallback như vậy trong switch`
  ],
  answer: 0,
  explain: `**Đáp án đúng: ném MatchException.**

### Vì sao đúng
Exhaustiveness được kiểm tra **lúc biên dịch** dựa trên danh sách permits tại thời điểm đó. Vì hierarchy có thể thay đổi sau khi biên dịch (separate compilation), javac luôn sinh thêm một nhánh mặc định **ngầm** ném lỗi nếu không case nào khớp lúc runtime. Với pattern switch (Java 21), lỗi đó là {{java.lang.MatchException}}. (Trước Java 21, switch expression trên enum ném {{IncompatibleClassChangeError}} trong tình huống này; JEP 441 thống nhất thành MatchException.)
Nếu biên dịch lại B, compiler sẽ báo lỗi "the switch expression does not cover all possible input values" — đó là lợi ích chính của sealed: compiler chỉ ra mọi chỗ cần sửa.

### Vì sao các phương án còn lại sai
- **Trả về null**: switch expression không bao giờ âm thầm trả null khi không khớp.
- **Từ chối load Crypto**: class loading không liên quan tới việc switch ở module khác có biết subtype hay không.
- **Chọn case đầu tiên**: không có cơ chế fallback như vậy.

> Senior tip: đó là lý do sealed hierarchy công khai qua ranh giới module/thư viện là một **cam kết API**: thêm subtype là breaking change với mọi consumer dùng switch exhaustive. Trong microservices, đừng chia sẻ sealed type qua thư viện chung nếu các service deploy độc lập; dùng DTO có trường type + default an toàn.`
},
{
  id: 'qz-modern-010', topic: 'modern', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
Optional<String> name = Optional.of("  ");
String r = name.filter(s -> !s.isBlank())
               .map(String::trim)
               .or(() -> Optional.of("guest"))
               .orElseThrow();
System.out.println("[" + r + "]");
~~~`,
  options: [
    `[  ]`,
    `[guest]`,
    `[]`,
    `Ném NoSuchElementException ở orElseThrow`
  ],
  answer: 1,
  explain: `**Đáp án đúng: [guest].**

### Vì sao đúng
1. {{Optional.of("  ")}}: có giá trị (chuỗi 2 khoảng trắng, không null).
2. {{filter(s -> !s.isBlank())}}: {{isBlank()}} (Java 11) trả về true với chuỗi chỉ có whitespace, nên điều kiện false → Optional **rỗng**.
3. {{map}} trên Optional rỗng không chạy.
4. {{or(...)}} (Java 9) trả về Optional thay thế khi rỗng → {{Optional.of("guest")}}.
5. {{orElseThrow()}} (Java 10, không tham số) lấy giá trị → "guest".

### Vì sao các phương án còn lại sai
- **[  ]**: filter đã loại chuỗi blank.
- **[]**: map(trim) không được chạy vì Optional đã rỗng sau filter.
- **NoSuchElementException**: {{or}} đã cung cấp giá trị thay thế trước orElseThrow.

> Senior tip: phân biệt {{or}} (trả về Optional, dùng để nối nhiều nguồn: cache → DB → default) với {{orElse}}/{{orElseGet}} (trả về giá trị). Optional hợp làm **kiểu trả về**; không nên làm field của entity, tham số method hay phần tử collection.`
},
{
  id: 'qz-modern-011', topic: 'modern', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
record Order(String customer, int amount) {}
List<Order> os = List.of(new Order("B", 5), new Order("A", 10), new Order("A", 7));
Map<String, Integer> m = os.stream().collect(Collectors.groupingBy(
        Order::customer, TreeMap::new, Collectors.summingInt(Order::amount)));
System.out.println(m);
~~~`,
  options: [
    `{A=[10, 7], B=[5]}`,
    `Lỗi biên dịch: groupingBy không nhận tham số map factory`,
    `{A=17, B=5}`,
    `IllegalStateException: Duplicate key A`
  ],
  answer: 2,
  explain: `**Đáp án đúng: {A=17, B=5}.**

### Vì sao đúng
{{groupingBy}} có overload 3 tham số: {{classifier}}, {{mapFactory}} (ở đây {{TreeMap::new}} nên key được sắp xếp: A trước B), và **downstream collector** gom các phần tử cùng nhóm. {{summingInt}} cộng amount trong mỗi nhóm: A = 10 + 7 = 17, B = 5.

### Vì sao các phương án còn lại sai
- **{A=[10, 7], B=[5]}**: đó là kết quả khi downstream mặc định ({{toList()}}) và map giá trị là amount; ở đây downstream là summingInt.
- **Không nhận map factory**: overload {{groupingBy(classifier, mapFactory, downstream)}} có từ Java 8.
- **Duplicate key**: đó là hành vi của {{Collectors.toMap}} không có merge function; groupingBy được thiết kế để gom các phần tử trùng key.

> Senior tip: downstream collector là chỗ tối ưu bộ nhớ: {{groupingBy(.., counting())}}, {{summingLong}}, {{mapping(Order::id, toSet())}}, {{maxBy}} tránh việc tạo List trung gian rồi mới tính. Với dữ liệu lớn từ DB, GROUP BY trong SQL vẫn rẻ hơn kéo cả bảng lên rồi groupingBy.`
},
{
  id: 'qz-modern-012', topic: 'modern', level: 'mid',
  q: `Đoạn code sau chạy thế nào (Java 17)?
~~~java
List<String> a = Stream.of("x", null).toList();
List<String> b = Stream.of("x", null).collect(Collectors.toList());
b.add("y");
a.add("y");
~~~`,
  options: [
    `Stream.toList() ném NullPointerException vì có phần tử null`,
    `Cả hai lệnh add đều chạy được vì cả hai đều là ArrayList`,
    `b.add ném UnsupportedOperationException vì Collectors.toList trả về list không sửa được`,
    `Cả a và b đều chứa null; b.add chạy được; a.add ném UnsupportedOperationException`
  ],
  answer: 3,
  explain: `**Đáp án đúng: cả hai chứa null, b.add được, a.add ném UnsupportedOperationException.**

### Vì sao đúng
- {{Stream.toList()}} (Java 16) trả về **list không sửa được** nhưng **cho phép null** (khác {{List.of}}/{{Collectors.toUnmodifiableList()}} cấm null).
- {{Collectors.toList()}}: Javadoc **không đảm bảo** kiểu/khả năng sửa, nhưng implementation hiện tại là {{ArrayList}}, nên {{add}} chạy được.

| Cách | Sửa được? | Cho null? |
|---|---|---|
| {{Stream.toList()}} | Không | Có |
| {{Collectors.toList()}} | Có (thực tế, không đảm bảo) | Có |
| {{Collectors.toUnmodifiableList()}} | Không | Không (NPE) |

### Vì sao các phương án còn lại sai
- **toList ném NPE**: đó là hành vi của toUnmodifiableList, không phải Stream.toList.
- **Cả hai là ArrayList**: Stream.toList trả về list bất biến.
- **b.add ném UOE**: thực tế Collectors.toList trả về ArrayList.

> Senior tip: khi refactor hàng loạt {{collect(Collectors.toList())}} thành {{.toList()}} (IDE gợi ý), code phía sau nào gọi {{add}}/{{sort}}/{{removeIf}} trên kết quả sẽ nổ UOE **lúc runtime**. Rà soát hoặc dùng {{Collectors.toCollection(ArrayList::new)}} khi thật sự cần sửa.`
},
{
  id: 'qz-modern-013', topic: 'modern', level: 'senior', multi: true,
  q: `Những đoạn code nào **biên dịch được**? (Chọn 2)`,
  options: [
    `int count = 0; list.forEach(x -> count++);`,
    `int[] count = {0}; list.forEach(x -> count[0]++);`,
    `String prefix = "a"; prefix = "b"; list.forEach(x -> System.out.println(prefix + x));`,
    `AtomicInteger c = new AtomicInteger(); list.forEach(x -> c.incrementAndGet());`,
    `for (int i = 0; i < 3; i++) { executor.submit(() -> System.out.println(i)); }`
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: mảng một phần tử và AtomicInteger.**

### Vì sao đúng
Lambda chỉ được dùng biến local **final hoặc effectively final** (không bị gán lại sau khi khởi tạo). Lý do: lambda **capture giá trị** của biến (copy), có thể chạy ở thread khác, sau khi method đã return và stack frame biến mất; cho phép gán lại sẽ gây hiểu lầm giữa bản copy và biến gốc.
- {{count}} kiểu {{int[]}} và {{c}} kiểu AtomicInteger: **tham chiếu** không đổi, chỉ nội dung object thay đổi → hợp lệ.

### Vì sao các phương án còn lại sai
- **count++**: gán lại biến local bên trong lambda → lỗi "local variables referenced from a lambda expression must be final or effectively final".
- **prefix = "b"**: bị gán lại trước đó nên không còn effectively final, dù lambda chỉ đọc.
- **for (int i ...)**: biến {{i}} bị {{i++}} thay đổi. (Với enhanced for {{for (int v : arr)}} thì mỗi vòng là biến mới, dùng được.)

> Senior tip: mẹo {{int[]}} biên dịch được nhưng **không thread-safe** nếu stream/forEach chạy song song. Code muốn đếm thì dùng {{stream().filter(...).count()}} hoặc reduce, tránh side effect; AtomicInteger/LongAdder chỉ khi thực sự cần đếm từ nhiều thread.`
},
{
  id: 'qz-modern-014', topic: 'modern', level: 'mid',
  q: `Đoạn code sau (Java 17) cho kết quả gì?
~~~java
static void print(Object o) {
    if (!(o instanceof String s)) {
        return;
    }
    System.out.println(s.length());
}
// main:
print("abc");
~~~`,
  options: [
    `Biên dịch được và in 3, nhờ flow scoping của pattern variable`,
    `Lỗi biên dịch: biến s chỉ tồn tại bên trong khối if`,
    `Lỗi biên dịch: không được phủ định một instanceof pattern`,
    `In 3, nhưng chỉ khi bật --enable-preview`
  ],
  answer: 0,
  explain: `**Đáp án đúng: biên dịch được và in 3.**

### Vì sao đúng
Pattern variable có **flow scoping**: biến {{s}} có mặt ở mọi chỗ mà compiler chứng minh được pattern **chắc chắn đã khớp**. Ở đây nếu không khớp thì method {{return}}; vậy sau khối if, {{o instanceof String s}} chắc chắn đúng nên {{s}} dùng được. Pattern matching cho instanceof là tính năng chính thức từ **Java 16** (JEP 394).

### Vì sao các phương án còn lại sai
- **Chỉ trong khối if**: scope không theo khối mà theo luồng điều khiển; nếu bỏ {{return}} thì mới lỗi.
- **Không được phủ định**: phủ định hợp lệ; nó chỉ làm {{s}} có scope ở nhánh else/phía sau.
- **--enable-preview**: chỉ cần ở Java 14–15 (preview); Java 16+ là chuẩn.

> Senior tip: dạng "guard clause" này giúp bỏ cast thủ công và giảm lồng if. Kết hợp với {{&&}}: {{if (o instanceof String s && !s.isBlank())}} hợp lệ, còn {{||}} thì không ({{s}} chưa chắc được gán). Trong {{equals}}: {{return o instanceof Point p && x == p.x && y == p.y;}}.`
},
{
  id: 'qz-modern-015', topic: 'modern', level: 'mid',
  q: `Đoạn code sau (Java 21) in ra gì?
~~~java
List<Integer> list = new ArrayList<>(List.of(1, 2, 3));
List<Integer> rev = list.reversed();
list.add(4);
rev.addFirst(0);
System.out.println(list + " " + rev.getFirst());
~~~`,
  options: [
    `[1, 2, 3, 4] 4, vì reversed() trả về bản copy`,
    `[1, 2, 3, 4, 0] 0`,
    `[0, 1, 2, 3, 4] 0`,
    `Ném UnsupportedOperationException vì view đảo ngược là chỉ đọc`
  ],
  answer: 1,
  explain: `**Đáp án đúng: [1, 2, 3, 4, 0] 0.**

### Vì sao đúng
Java 21 thêm **Sequenced Collections** (JEP 431): {{List}}, {{Deque}}, {{LinkedHashSet}}, {{SortedSet}}... có {{getFirst/getLast/addFirst/addLast/removeFirst/removeLast/reversed}}.
- {{reversed()}} trả về **view** đảo ngược, ghi xuyên xuống list gốc (nếu list gốc sửa được).
- {{list.add(4)}} → list = [1, 2, 3, 4], view thấy [4, 3, 2, 1].
- {{rev.addFirst(0)}}: đầu của view là **cuối** của list gốc → list = [1, 2, 3, 4, 0].
- {{rev.getFirst()}} = phần tử cuối của list gốc = 0.

### Vì sao các phương án còn lại sai
- **Bản copy**: reversed() là view, thấy cả thay đổi sau khi tạo.
- **[0, 1, 2, 3, 4]**: nhầm addFirst của view với addFirst của list gốc.
- **Chỉ đọc**: view kế thừa khả năng sửa của list gốc; chỉ khi gốc bất biến ({{List.of}}) thì mới UOE.

> Senior tip: trước Java 21 phải viết {{list.get(list.size() - 1)}} hay {{deque.peekLast()}}, {{linkedHashMap.entrySet().iterator().next()}}… mỗi loại một kiểu. Khi nâng cấp, chú ý class tự viết implement List có sẵn method {{getFirst()}} khác kiểu trả về có thể không biên dịch được nữa.`
},
{
  id: 'qz-modern-016', topic: 'modern', level: 'senior', multi: true,
  q: `Những phát biểu nào **đúng** về method sau (Java 21)? (Chọn 2)
~~~java
static String classify(Object o) {
    return switch (o) {
        case null -> "null";
        case Integer i when i > 100 -> "big";
        case Integer i -> "int";
        case String s -> "str:" + s.length();
        default -> "other";
    };
}
~~~`,
  options: [
    `classify(null) trả về chuỗi "null" thay vì ném NullPointerException`,
    `classify(500) trả về "big"`,
    `Đổi chỗ để case Integer i đứng trước case Integer i when i > 100 vẫn biên dịch được`,
    `Có thể bỏ nhánh default vì switch đã exhaustive`,
    `classify(150L) trả về "big"`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: classify(null) trả về "null" và classify(500) trả về "big".**

### Vì sao đúng
- Mặc định switch ném NPE khi selector là null; Java 21 cho phép **{{case null}}** tường minh để xử lý.
- Các case được thử **từ trên xuống**; {{Integer i when i > 100}} là guarded pattern, khớp với 500.

### Vì sao các phương án còn lại sai
- **Đổi chỗ**: {{case Integer i}} (không guard) **dominate** case có guard phía sau (mọi Integer đã bị bắt trước), compiler báo lỗi "this case label is dominated by a preceding case label".
- **Bỏ default**: {{Object}} không phải sealed type, nên chỉ có default (hoặc {{case Object o}}) mới làm switch exhaustive; bỏ đi là lỗi biên dịch.
- **150L**: {{Long}} không phải {{Integer}}, pattern không chuyển đổi kiểu số → rơi vào default "other".

> Senior tip: thứ tự case với pattern là ngữ nghĩa, không chỉ là trình bày: đặt case cụ thể/guard trước, case tổng quát sau. Khi selector là sealed interface, **tránh default** để compiler bắt được khi thêm subtype mới.`
},
{
  id: 'qz-modern-017', topic: 'modern', level: 'mid',
  q: `Đoạn code sau cho kết quả gì?
~~~java
Stream<String> s = names.stream().filter(n -> n.startsWith("A"));
long c = s.count();
List<String> l = s.toList();
~~~`,
  options: [
    `l chứa các tên bắt đầu bằng A`,
    `l là list rỗng vì stream đã được tiêu thụ hết`,
    `Ném IllegalStateException ở s.toList()`,
    `Lỗi biên dịch vì không được gán stream vào biến`
  ],
  answer: 2,
  explain: `**Đáp án đúng: ném IllegalStateException ở s.toList().**

### Vì sao đúng
Stream **chỉ dùng được một lần**: sau khi một terminal operation ({{count()}}) chạy, stream bị đánh dấu "linked or consumed". Gọi thêm operation bất kỳ sẽ ném {{IllegalStateException: stream has already been operated upon or closed}}. Stream không lưu dữ liệu, nó là một pipeline mô tả cách kéo dữ liệu từ nguồn.

### Vì sao các phương án còn lại sai
- **Chứa các tên bắt đầu bằng A**: stream không "phát lại" dữ liệu.
- **List rỗng**: JDK chủ động ném lỗi thay vì trả kết quả rỗng gây hiểu lầm.
- **Lỗi biên dịch**: gán stream vào biến hoàn toàn hợp lệ; lỗi chỉ phát hiện lúc runtime.

> Senior tip: cần dùng lại pipeline thì lưu {{Supplier<Stream<String>>}} và gọi {{get()}} mỗi lần, hoặc collect ra List một lần rồi tính {{size()}} từ list. Đừng trả {{Stream}} từ repository/service rồi để nhiều nơi tiêu thụ; và stream từ {{Files.lines}}/JPA {{getResultStream}} cần đóng bằng try-with-resources.`
},
{
  id: 'qz-modern-018', topic: 'modern', level: 'mid',
  q: `Bạn tính ngày đến hạn "sau 1 tháng" cho khoản vay giải ngân ngày 31/01/2024. Đoạn code sau in ra gì?
~~~java
LocalDate d = LocalDate.of(2024, 1, 31);
System.out.println(d.plusMonths(1) + " "
    + d.plusMonths(1).plusMonths(1) + " " + d.plusMonths(2));
~~~`,
  options: [
    `2024-03-02 2024-04-02 2024-03-31`,
    `2024-02-29 2024-03-31 2024-03-31`,
    `Ném DateTimeException vì ngày 31/02 không tồn tại`,
    `2024-02-29 2024-03-29 2024-03-31`
  ],
  answer: 3,
  explain: `**Đáp án đúng: 2024-02-29 2024-03-29 2024-03-31.**

### Vì sao đúng
{{plusMonths}} cộng tháng rồi, nếu ngày không hợp lệ, **kẹp về ngày cuối cùng hợp lệ của tháng** (2024 là năm nhuận nên 31/02 → 29/02).
- {{d.plusMonths(1)}} = 2024-02-29.
- {{.plusMonths(1)}} tiếp từ 29/02 → 2024-03-29 (ngày 31 gốc đã mất).
- {{d.plusMonths(2)}} từ 31/01 → 2024-03-31.
Phép cộng tháng **không có tính kết hợp**: cộng 1 hai lần khác cộng 2 một lần.

### Vì sao các phương án còn lại sai
- **03-02 / 04-02**: đó là kiểu "tràn sang tháng sau" của {{java.util.Calendar}} lenient hoặc một số thư viện khác, không phải java.time.
- **03-31 cho lần cộng nối tiếp**: lần cộng thứ hai bắt đầu từ 29/02, không nhớ ngày 31 ban đầu.
- **DateTimeException**: java.time tự kẹp ngày, không ném lỗi với plusMonths.

> Senior tip: lịch trả nợ hằng tháng phải tính **từ ngày gốc**: {{start.plusMonths(k)}} cho kỳ thứ k, không cộng dồn từ kỳ trước, nếu không ngày đến hạn sẽ trôi dần (31 → 29 → 29…). Ghi rõ quy tắc này trong đặc tả nghiệp vụ và test với 31/01, 29/02, 30/11.`
},
{
  id: 'qz-modern-019', topic: 'modern', level: 'lead', multi: true,
  q: `Bạn lập kế hoạch nâng 20 service từ Java 17 lên Java 21 (Spring Boot 3.2+). Những phát biểu nào **đúng**? (Chọn 3)`,
  options: [
    `Virtual threads là tính năng chính thức trong Java 21 (JEP 444); Spring Boot 3.2+ bật bằng spring.threads.virtual.enabled=true`,
    `Generational ZGC có trong Java 21, bật bằng -XX:+UseZGC -XX:+ZGenerational`,
    `Java 21 đã xoá hẳn Security Manager nên code gọi System.setSecurityManager sẽ không biên dịch`,
    `Sequenced Collections thêm getFirst()/getLast()/reversed() vào List; class tự viết implement List có method cùng tên nhưng khác kiểu trả về có thể không biên dịch được nữa`,
    `Record patterns và pattern matching cho switch vẫn là preview trong Java 21, phải bật --enable-preview`
  ],
  answer: [0, 1, 3],
  explain: `**Đáp án đúng: virtual threads chính thức, Generational ZGC qua cờ ZGenerational, và rủi ro xung đột Sequenced Collections.**

### Vì sao đúng
- **JEP 444** đưa virtual threads thành chính thức ở Java 21; Spring Boot 3.2 thêm property {{spring.threads.virtual.enabled}} để Tomcat/Jetty, {{@Async}}, scheduler dùng virtual threads.
- **JEP 439** (Java 21) thêm Generational ZGC, cần {{-XX:+UseZGC -XX:+ZGenerational}}. Từ Java 23 chế độ generational thành mặc định, Java 24 bỏ hẳn chế độ non-generational.
- **JEP 431** thêm default method vào List/Deque/...; đây là một trong số ít điểm không tương thích nguồn khi nâng cấp (ví dụ class có {{getFirst()}} trả {{Optional}}).

### Vì sao các phương án còn lại sai
- **Security Manager**: bị deprecated for removal từ Java 17 (JEP 411); ở Java 21 API vẫn còn và biên dịch được (có cảnh báo). JEP 486 (Java 24) mới vô hiệu hoá vĩnh viễn.
- **Preview**: record patterns (JEP 440) và pattern matching cho switch (JEP 441) là **chính thức** ở Java 21.

> Senior tip: nâng LTS theo lộ trình: build bằng JDK mới với {{--release 17}} trước, chạy toàn bộ test, rồi đổi runtime, cuối cùng mới đổi {{--release 21}} và dùng tính năng mới. Kiểm tra các thư viện dùng bytecode (Lombok, Mockito/ByteBuddy, Jacoco, agent APM) vì chúng phải hỗ trợ class file version 65.`
},
{
  id: 'qz-modern-020', topic: 'modern', level: 'mid',
  q: `Đoạn code sau cho kết quả gì?
~~~java
class Counter { int n; int next() { return ++n; } }
// main:
Counter c = new Counter();
Supplier<Integer> s = c::next;
c = new Counter();
System.out.println(s.get() + " " + s.get() + " " + c.next());
~~~`,
  options: [
    `In "1 2 1" vì receiver được chốt khi tạo method reference`,
    `Lỗi biên dịch: c phải final hoặc effectively final — quy tắc này chỉ áp cho lambda, không phải method reference`,
    `In "1 1 1" — cùng một Counter được tăng hai lần qua s`,
    `In "1 2 3", vì s gọi trên object mà c đang trỏ tới lúc gọi get() — s không theo dõi biến c, nó giữ object cũ`
  ],
  answer: 0,
  explain: `**Đáp án đúng: biên dịch được và in "1 2 1".**

### Vì sao đúng
Với **bound method reference** {{c::next}}, biểu thức receiver {{c}} được **đánh giá ngay lúc tạo** reference và object đó được lưu lại. Vì vậy:
- JLS **không** yêu cầu {{c}} effectively final (khác với lambda).
- {{s}} luôn gọi trên Counter thứ nhất: 1, rồi 2.
- {{c}} đã trỏ sang Counter mới: {{c.next()}} → 1.

Nếu viết bằng lambda {{() -> c.next()}} thì lỗi biên dịch, vì lambda capture **biến** {{c}} và biến đó bị gán lại.

### Vì sao các phương án còn lại sai
- **Phải effectively final**: quy tắc này áp dụng cho biến local được lambda/inner class tham chiếu, không áp dụng cho receiver của method reference.
- **1 1 1**: cùng một Counter được tăng hai lần qua s.
- **1 2 3**: s không theo dõi biến c; nó giữ object cũ.

> Senior tip: khác biệt thời điểm đánh giá còn ảnh hưởng tới NPE: {{Supplier<String> s = obj::toString}} ném NPE **ngay khi tạo** nếu obj null, còn {{() -> obj.toString()}} chỉ ném khi gọi. Biết điều này giúp đọc stack trace đúng chỗ.`
},

// ===================== concurrency =====================
{
  id: 'qz-concurrency-007', topic: 'concurrency', level: 'mid',
  q: `Trên HotSpot, chương trình sau có thể hành xử thế nào?
~~~java
static boolean stop = false;
public static void main(String[] args) throws Exception {
    Thread t = new Thread(() -> {
        while (!stop) { }          // vòng lặp bận, không gọi method nào
        System.out.println("done");
    });
    t.start();
    Thread.sleep(100);
    stop = true;
}
~~~`,
  options: [
    `Luôn in "done" sau khoảng 100 ms vì main đã ghi stop = true — chỉ đúng ở chế độ interpreter, không được JMM đảm bảo`,
    `Có thể chạy mãi không dừng vì không có happens-before, JIT hoist đọc stop ra ngoài vòng lặp`,
    `Ném IllegalMonitorStateException vì đọc biến static từ thread khác — chỉ ném khi wait/notify không giữ monitor`,
    `Luôn dừng, vì Thread.sleep tạo happens-before với mọi thread khác — sleep không có ngữ nghĩa đồng bộ nào`
  ],
  answer: 1,
  explain: `**Đáp án đúng: có thể chạy mãi không dừng.**

### Vì sao đúng
Theo Java Memory Model, giữa lệnh ghi {{stop = true}} ở main và lệnh đọc ở thread t **không có quan hệ happens-before**, nên JMM không bắt buộc t phải thấy giá trị mới. Trên thực tế, sau khi vòng lặp nóng lên, JIT (C2) thấy thân vòng lặp không ghi {{stop}} nên **hoist** phép đọc ra ngoài, biến code thành:
~~~java
if (!stop) { while (true) { } }
~~~
Thread t quay mãi dù CPU cache đã có giá trị mới. Sửa: khai báo {{volatile boolean stop}} (hoặc {{AtomicBoolean}}): mỗi lần đọc volatile đều phải đọc thật, và ghi volatile happens-before các lần đọc sau.

### Vì sao các phương án còn lại sai
- **Luôn in done**: chỉ "thường" đúng ở chế độ interpreter; không được JMM đảm bảo.
- **IllegalMonitorStateException**: chỉ ném khi gọi {{wait/notify}} mà không giữ monitor; đọc biến không liên quan.
- **Thread.sleep tạo happens-before**: sleep **không** có ngữ nghĩa đồng bộ nào (JLS 17.3 nói rõ).

> Senior tip: lỗi kiểu này thường chỉ xuất hiện trên production (JIT đã tối ưu) mà không tái hiện trong debug. Cờ dừng giữa thread luôn dùng volatile/Atomic, hoặc tốt hơn dùng cơ chế interrupt/{{ExecutorService.shutdownNow()}}.`
},
{
  id: 'qz-concurrency-008', topic: 'concurrency', level: 'mid',
  q: `{{new ThreadPoolExecutor(2, 4, 60, SECONDS, new ArrayBlockingQueue<>(10))}} (rejection policy mặc định). Gần như cùng lúc, bạn submit **20 task chạy rất lâu**. Kết quả?`,
  options: [
    `2 thread chạy, 10 task trong queue, 8 task bị từ chối vì chỉ tạo thêm thread khi queue rỗng`,
    `4 thread chạy, 16 task xếp hàng vì queue tự mở rộng khi đầy`,
    `4 thread chạy, 10 task nằm trong queue, 6 task bị từ chối với RejectedExecutionException`,
    `2 thread chạy, 18 task chờ, không task nào bị từ chối vì maximumPoolSize chỉ là gợi ý`
  ],
  answer: 2,
  explain: `**Đáp án đúng: 4 chạy, 10 xếp hàng, 6 bị từ chối.**

### Vì sao đúng
Thứ tự xử lý khi {{execute}} một task:
1. Số thread < **corePoolSize** → tạo thread mới (task 1–2).
2. Đủ core → **đưa vào queue** (task 3–12, queue đầy 10).
3. Queue đầy và số thread < **maximumPoolSize** → tạo thêm thread (task 13–14, tổng 4 thread).
4. Queue đầy và đã đủ max → **rejection policy**; mặc định {{AbortPolicy}} ném {{RejectedExecutionException}} (task 15–20, 6 task).

### Vì sao các phương án còn lại sai
- **8 bị từ chối**: bỏ qua bước 3, thread vượt core được tạo khi queue **đầy**, không phải khi rỗng.
- **Queue tự mở rộng**: {{ArrayBlockingQueue}} có dung lượng cố định.
- **Không từ chối**: chỉ đúng với queue không giới hạn (như {{LinkedBlockingQueue()}} mặc định), khi đó max bị vô hiệu và không bao giờ có hơn 2 thread.

> Senior tip: thứ tự "core → queue → max" ngược trực giác nhiều người. Với {{Executors.newFixedThreadPool}} (queue không giới hạn), maximumPoolSize vô nghĩa và queue có thể phình tới OOM. Production: queue có giới hạn, đặt tên thread qua ThreadFactory, dùng {{CallerRunsPolicy}} để tạo backpressure, và expose metrics (active, queue size, rejected).`
},
{
  id: 'qz-concurrency-009', topic: 'concurrency', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
CompletableFuture<Integer> f = CompletableFuture
    .<Integer>supplyAsync(() -> { throw new IllegalStateException("x"); })
    .thenApply(v -> v + 1)
    .exceptionally(ex -> -1);
System.out.println(f.join());
~~~`,
  options: [
    `Ném CompletionException tại join() — chỉ xảy ra nếu không có exceptionally/handle phục hồi`,
    `Ném IllegalStateException tại join() — join bọc trong CompletionException, không ném trực tiếp`,
    `In 0 vì thenApply bị bỏ qua và v mặc định bằng 0 — không có giá trị mặc định, thenApply hoàn toàn bị bỏ qua`,
    `In -1; thenApply bị bỏ qua, exceptionally xử lý CompletionException`
  ],
  answer: 3,
  explain: `**Đáp án đúng: in -1.**

### Vì sao đúng
- {{supplyAsync}} hoàn tất **exceptionally**. Các stage phụ thuộc như {{thenApply}} **không chạy** mà truyền tiếp exception (được bọc trong {{CompletionException}}).
- {{exceptionally}} chỉ chạy khi stage trước lỗi, biến lỗi thành giá trị bình thường (-1). Future cuối cùng hoàn tất bình thường → {{join()}} trả về -1.
- Lưu ý {{ex}} ở đây thường là {{CompletionException}} với {{getCause()}} là IllegalStateException; code xử lý lỗi theo kiểu cần unwrap.

### Vì sao các phương án còn lại sai
- **CompletionException tại join**: chỉ xảy ra nếu không có exceptionally/handle phục hồi.
- **IllegalStateException tại join**: {{join}} bọc trong CompletionException, {{get}} bọc trong ExecutionException; không ném trực tiếp exception gốc.
- **In 0**: không có giá trị mặc định; thenApply hoàn toàn bị bỏ qua.

> Senior tip: {{supplyAsync}} không truyền executor sẽ chạy trên {{ForkJoinPool.commonPool()}}; với I/O luôn truyền executor riêng. Dùng {{handle}}/{{whenComplete}} để log lỗi kèm context, và {{orTimeout}}/{{completeOnTimeout}} (Java 9) để không treo vô hạn khi gọi service ngoài.`
},
{
  id: 'qz-concurrency-010', topic: 'concurrency', level: 'mid',
  q: `Service Java 21 bật virtual threads. Một method bọc lời gọi JDBC chậm (200 ms) trong khối {{synchronized}}. Khi tải cao, throughput sụt mạnh, thread dump cho thấy tất cả carrier thread đều bận dù CPU thấp. Nguyên nhân và cách xử lý hợp lý nhất?`,
  options: [
    `Pinning: virtual thread block bên trong synchronized không unmount khỏi carrier (Java 21–23); dùng ReentrantLock hoặc Java 24+ (JEP 491)`,
    `Virtual thread không hỗ trợ JDBC; phải chuyển sang R2DBC — JDBC chạy tốt trên virtual thread, vấn đề nằm ở lock`,
    `Số virtual thread bị giới hạn bằng số core; cần tăng -Xss — virtual thread không bị giới hạn bởi số core, -Xss chỉnh stack platform thread`,
    `synchronized trên virtual thread gây deadlock nên JVM tự chuyển sang platform thread — JVM không làm vậy, pinning không phải deadlock`
  ],
  answer: 0,
  explain: `**Đáp án đúng: pinning do synchronized.**

### Vì sao đúng
Virtual thread chạy trên một số ít **carrier thread** (mặc định bằng số core, ForkJoinPool riêng). Khi gặp thao tác block (socket I/O, lock), virtual thread bình thường **unmount** để carrier phục vụ thread khác. Nhưng ở Java 21–23, nếu đang giữ monitor của {{synchronized}} thì nó bị **pin**: carrier bị chiếm suốt 200 ms. Với 8 carrier, hệ thống chỉ còn xử lý được ~8 request I/O cùng lúc → throughput sụt dù CPU rảnh.
Cách xử lý: thay {{synchronized}} quanh I/O bằng {{ReentrantLock}} (không pin), hoặc nâng lên **Java 24 (JEP 491)**, nơi synchronized không còn pin trong hầu hết trường hợp. Phát hiện bằng JFR event {{jdk.VirtualThreadPinned}}.

### Vì sao các phương án còn lại sai
- **Không hỗ trợ JDBC**: JDBC chạy tốt trên virtual thread; vấn đề nằm ở lock (một số driver cũ dùng synchronized bên trong, cần bản mới).
- **Tăng -Xss**: virtual thread không bị giới hạn theo số core, và -Xss chỉnh stack platform thread, không liên quan.
- **Tự chuyển sang platform thread**: JVM không làm vậy; pinning không phải deadlock.

> Senior tip: virtual thread không tăng giới hạn của tài nguyên phía sau: connection pool 20 kết nối vẫn chỉ cho 20 query song song. Hãy giữ pool hợp lý, đo bằng JFR, và nhớ ThreadLocal nặng trên hàng triệu virtual thread sẽ tốn bộ nhớ.`
},
{
  id: 'qz-concurrency-011', topic: 'concurrency', level: 'senior',
  q: `Vì sao cài đặt double-checked locking sau **bị lỗi** theo Java Memory Model?
~~~java
class Config {
    private static Config instance;           // thiếu volatile
    private final Map<String, String> props;  // nạp trong constructor
    static Config get() {
        if (instance == null) {
            synchronized (Config.class) {
                if (instance == null) instance = new Config();
            }
        }
        return instance;
    }
}
~~~`,
  options: [
    `Có thể tạo hai instance vì synchronized không chặn được thread thứ hai — lần kiểm tra thứ hai bên trong synchronized đã ngăn chuyện này`,
    `Thread đọc ngoài synchronized có thể thấy instance khác null nhưng các field chưa được ghi xong`,
    `Gây deadlock nếu constructor ném exception — exception thoát khỏi synchronized và nhả lock bình thường`,
    `Không lỗi trên x86 nên không cần sửa — x86 có memory model mạnh nhưng JIT vẫn được sắp xếp lại lệnh`
  ],
  answer: 1,
  explain: `**Đáp án đúng: có thể thấy object chưa khởi tạo xong.**

### Vì sao đúng
{{instance = new Config()}} gồm: cấp phát bộ nhớ, chạy constructor (ghi field), gán tham chiếu. Compiler/CPU được phép **sắp xếp lại** sao cho tham chiếu được publish trước khi các ghi trong constructor hiển thị với thread khác. Thread B đọc {{instance}} **ngoài** synchronized nên không có happens-before với thread A → có thể thấy object "nửa vời".
Sửa: khai báo {{private static volatile Config instance}} (ghi volatile happens-before đọc volatile), hoặc dùng holder idiom/enum.
(Ở ví dụ này {{props}} là final nên được JMM bảo đảm nhờ final field semantics; nhưng mọi field non-final và object mà chúng trỏ tới thì không.)

### Vì sao các phương án còn lại sai
- **Hai instance**: lần kiểm tra thứ hai bên trong synchronized đã chặn chuyện này.
- **Deadlock**: exception sẽ thoát khỏi synchronized và nhả lock bình thường.
- **x86 an toàn**: x86 có memory model mạnh hơn nhưng **JIT vẫn được sắp xếp lại** lệnh; và code phải đúng trên ARM (Graviton, Apple Silicon).

> Senior tip: cách đơn giản và đúng nhất là **holder idiom** (một {{private static class Holder}} chứa {{static final Config I = new Config();}}): class init do JVM đảm bảo thread-safe và lazy. Trong Spring, bean singleton đã giải quyết việc này cho bạn.`
},
{
  id: 'qz-concurrency-012', topic: 'concurrency', level: 'mid',
  q: `Worker sau xử lý message từ queue. Khi gọi {{executor.shutdownNow()}}, worker **không dừng**. Vì sao và sửa thế nào?
~~~java
while (true) {
    try {
        Task t = queue.take();
        handle(t);
    } catch (InterruptedException e) {
        log.warn("interrupted", e);
    }
}
~~~`,
  options: [
    `shutdownNow chỉ huỷ task chưa chạy, không bao giờ tác động lên task đang chạy — shutdownNow interrupt các thread đang chạy task`,
    `queue.take() không phản hồi interrupt, phải dùng poll() có timeout — take() chính là method có thể bị interrupt`,
    `catch nuốt InterruptedException rồi lặp tiếp; phải gọi interrupt() và thoát vòng lặp`,
    `Cần gọi Thread.stop() vì interrupt chỉ là gợi ý — Thread.stop() không an toàn, từ Java 20 luôn ném UnsupportedOperationException`
  ],
  answer: 2,
  explain: `**Đáp án đúng: InterruptedException bị nuốt.**

### Vì sao đúng
{{shutdownNow()}} gọi {{interrupt()}} trên các worker thread. {{queue.take()}} đang block sẽ ném {{InterruptedException}} và **xoá cờ interrupt**. Code catch chỉ log rồi quay lại vòng lặp → {{take()}} block tiếp như chưa có gì xảy ra. Sửa:
~~~java
} catch (InterruptedException e) {
    Thread.currentThread().interrupt(); // khôi phục cờ cho code phía trên
    return;                             // thoát để thread kết thúc
}
~~~

### Vì sao các phương án còn lại sai
- **Không tác động task đang chạy**: shutdownNow interrupt các thread đang chạy task; task có dừng hay không phụ thuộc vào việc nó phản hồi interrupt.
- **take() không phản hồi interrupt**: {{take()}} chính là method có thể bị interrupt (khai báo throws InterruptedException).
- **Thread.stop()**: không an toàn (nhả mọi lock giữa chừng); từ Java 20 nó luôn ném {{UnsupportedOperationException}}.

> Senior tip: quy tắc: hoặc **ném tiếp** InterruptedException, hoặc **khôi phục cờ**; không bao giờ nuốt. Pod Kubernetes không tắt được trong {{terminationGracePeriodSeconds}} rồi bị SIGKILL (mất message đang xử lý) thường do đúng lỗi này.`
},
{
  id: 'qz-concurrency-013', topic: 'concurrency', level: 'senior', multi: true,
  q: `Biến đếm số request được **16 thread** cùng tăng, mỗi thread 1 triệu lần; chỉ đọc tổng sau khi mọi thread đã {{join()}}. Những cách nào cho **kết quả đúng** 16.000.000? (Chọn 3)`,
  options: [
    `volatile long count; mỗi thread gọi count++`,
    `AtomicLong count; mỗi thread gọi count.incrementAndGet()`,
    `LongAdder count; mỗi thread gọi count.increment(), cuối cùng đọc count.sum()`,
    `long count; mỗi lần tăng đặt trong synchronized (LOCK) { count++; } với LOCK là một object static dùng chung`,
    `long count; mỗi thread đặt count++ trong synchronized (Thread.currentThread())`,
    `ThreadLocal<Long> count; mỗi thread tăng giá trị của mình, main đọc count.get()`
  ],
  answer: [1, 2, 3],
  explain: `**Đáp án đúng: AtomicLong, LongAdder, synchronized trên một lock chung.**

### Vì sao đúng
{{count++}} gồm 3 bước đọc–cộng–ghi; hai thread xen kẽ sẽ mất cập nhật. Cần **nguyên tử**:
- {{AtomicLong.incrementAndGet}}: vòng CAS (lock-free).
- {{LongAdder}}: chia thành nhiều cell, mỗi thread thường tăng cell riêng nên ít tranh chấp; {{sum()}} sau khi join cho kết quả chính xác. Nhanh nhất khi tranh chấp cao.
- {{synchronized}} trên **cùng một** object: loại trừ lẫn nhau và có happens-before.

### Vì sao các phương án còn lại sai
- **volatile + count++**: volatile chỉ đảm bảo visibility, không làm đọc–cộng–ghi thành nguyên tử → mất cập nhật.
- **synchronized(Thread.currentThread())**: mỗi thread khoá object **khác nhau** nên không loại trừ nhau gì cả.
- **ThreadLocal**: mỗi thread có bản riêng; main chỉ đọc được bản của main (null), các bản kia không được gộp.

> Senior tip: metrics counter (Micrometer) dùng LongAdder-style vì ghi nhiều, đọc ít. Nhưng LongAdder không thay được AtomicLong khi cần giá trị chính xác **ngay sau mỗi lần tăng** (sinh id, rate limit). Và mọi giải pháp này chỉ đúng trong **một JVM**; nhiều instance thì cần DB/Redis INCR.`
},
{
  id: 'qz-concurrency-014', topic: 'concurrency', level: 'senior',
  q: `Cache dùng {{ConcurrentHashMap.computeIfAbsent(key, k -> callRemoteApi(k))}}, mỗi lần gọi API mất ~2 giây. Khi tải cao, cả những request với **key khác** (đã có sẵn trong map hoặc chưa) cũng bị chậm theo. Giải thích nào đúng nhất?`,
  options: [
    `ConcurrentHashMap khoá toàn bộ map trong suốt compute — chỉ khoá bin liên quan, đọc không khoá`,
    `ConcurrentHashMap chia 16 segment cố định như Java 7, nên 1/16 số key bị chặn — thiết kế Java 7, đã bỏ từ Java 8`,
    `computeIfAbsent luôn gọi mapping function kể cả khi key đã tồn tại — function chỉ chạy khi key chưa có hoặc value null`,
    `Mapping function chạy khi giữ lock bin; cập nhật cùng bin và resize phải chờ 2 giây, nên function phải ngắn`
  ],
  answer: 3,
  explain: `**Đáp án đúng: mapping function chạy khi đang giữ lock của bin.**

### Vì sao đúng
Từ Java 8, ConcurrentHashMap khoá ở mức **bin** (synchronized trên node đầu bin, CAS khi bin rỗng). {{computeIfAbsent}} đảm bảo mapping function chạy **nguyên tử, tối đa một lần** cho mỗi key, nên nó phải giữ lock bin trong suốt lúc function chạy. Javadoc ghi rõ: các cập nhật khác có thể bị chặn trong lúc tính, nên function phải **ngắn và đơn giản**. Key khác rơi vào cùng bin, hoặc thao tác resize bảng, đều phải chờ 2 giây.
Sửa: cache {{CompletableFuture}} ({{computeIfAbsent(k, x -> CompletableFuture.supplyAsync(..., ioPool))}}) để function trả về ngay, hoặc dùng Caffeine {{AsyncLoadingCache}}.

### Vì sao các phương án còn lại sai
- **Khoá toàn bộ map**: chỉ bin liên quan bị khoá; đọc ({{get}}) không khoá.
- **16 segment**: đó là thiết kế Java 7, đã bỏ từ Java 8.
- **Luôn gọi function**: function chỉ chạy khi key chưa có (hoặc value null).

> Senior tip: thêm một bẫy: gọi {{computeIfAbsent}} **lồng** trên cùng map trong mapping function có thể ném {{IllegalStateException("Recursive update")}} hoặc treo. Không gọi I/O, không sửa chính map bên trong compute/merge.`
},
{
  id: 'qz-concurrency-015', topic: 'concurrency', level: 'senior',
  q: `Một endpoint dùng {{orders.parallelStream().map(this::callRemoteApi)}} (mỗi lời gọi I/O 200 ms). Khi 50 request đồng thời, **toàn bộ ứng dụng** chậm lại, kể cả các chỗ dùng {{CompletableFuture.supplyAsync(...)}} không truyền executor. Vì sao?`,
  options: [
    `Cả hai cùng dùng ForkJoinPool.commonPool (số core trừ 1), thread bị chặn bởi I/O nên mọi tác vụ khác phải xếp hàng`,
    `Parallel stream tạo một thread mới cho mỗi phần tử làm cạn bộ nhớ — parallel stream chia việc qua work-stealing trên số thread cố định`,
    `commonPool không giới hạn số thread nên context switch quá nhiều — ngược lại, commonPool rất nhỏ`,
    `parallelStream luôn sắp xếp kết quả theo thứ tự nên giữ một khoá toàn cục — thứ tự được giữ bằng cách ghép kết quả, không cần khoá toàn cục`
  ],
  answer: 0,
  explain: `**Đáp án đúng: tranh chấp ForkJoinPool.commonPool.**

### Vì sao đúng
Parallel stream và {{CompletableFuture.*Async}} không có executor đều chạy trên **commonPool** dùng chung toàn JVM, kích thước mặc định {{availableProcessors() - 1}} (trên pod 2 vCPU chỉ còn 1 thread!). Pool này được thiết kế cho tác vụ **CPU-bound** ngắn. Gọi I/O 200 ms trong đó làm các worker bị block, mọi tác vụ khác dùng commonPool phải chờ.

### Vì sao các phương án còn lại sai
- **Một thread mỗi phần tử**: parallel stream chia việc qua work-stealing trên số thread cố định.
- **Không giới hạn**: ngược lại, commonPool rất nhỏ.
- **Khoá toàn cục để giữ thứ tự**: thứ tự được giữ bằng cách ghép kết quả theo cấu trúc chia (split), không cần khoá toàn cục.

> Senior tip: quy tắc: parallel stream chỉ cho tính toán CPU trên dữ liệu lớn, không I/O. Với I/O: executor riêng có giới hạn (hoặc virtual threads trên Java 21) kèm timeout. Có thể chỉnh {{-Djava.util.concurrent.ForkJoinPool.common.parallelism}}, nhưng đó là chữa triệu chứng.`
},
{
  id: 'qz-concurrency-016', topic: 'concurrency', level: 'lead', multi: true,
  q: `Team chuẩn bị chuyển service I/O-bound sang virtual threads (Java 21+). Những phát biểu nào **đúng**? (Chọn 3)`,
  options: [
    `Không nên pool virtual thread; tạo mới cho mỗi task, ví dụ Executors.newVirtualThreadPerTaskExecutor()`,
    `Virtual thread giúp tăng tốc tác vụ CPU-bound như mã hoá, nén dữ liệu`,
    `Muốn giới hạn số truy cập đồng thời tới DB hay API đối tác, dùng Semaphore hoặc kích thước connection pool thay vì giới hạn số thread`,
    `Từ Java 24 (JEP 491), virtual thread block bên trong synchronized không còn pin carrier thread trong hầu hết trường hợp`,
    `ThreadLocal bị cấm dùng trong virtual thread`
  ],
  answer: [0, 2, 3],
  explain: `**Đáp án đúng: không pool, giới hạn bằng Semaphore/pool tài nguyên, và JEP 491.**

### Vì sao đúng
- Virtual thread rất rẻ (vài trăm byte đến vài KB stack trên heap), tạo hàng triệu cái được. Pool tồn tại để tiết kiệm thread đắt, điều không còn cần thiết; pool virtual thread còn mang theo ThreadLocal cũ giữa các task.
- Không giới hạn số thread nữa, nên giới hạn đồng thời phải đặt ở **tài nguyên**: {{Semaphore}}, HikariCP {{maximumPoolSize}}, bulkhead.
- JEP 491 (Java 24) cho virtual thread unmount khi block trong {{synchronized}}; vẫn còn pin khi chạy native code/foreign function.

### Vì sao các phương án còn lại sai
- **Tăng tốc CPU-bound**: virtual thread không thêm CPU; chúng chỉ giúp khi thread **chờ** I/O. CPU-bound vẫn bị giới hạn bởi số core.
- **Cấm ThreadLocal**: ThreadLocal vẫn hoạt động; chỉ là tốn bộ nhớ khi có hàng triệu thread. Java 25 có {{ScopedValue}} chính thức làm phương án thay thế.

> Senior tip: đo trước và sau bằng load test: lợi ích lớn nhất là code blocking đơn giản đạt throughput gần reactive. Theo dõi JFR {{jdk.VirtualThreadPinned}} và thư viện còn synchronized quanh I/O khi chạy Java 21.`
},
{
  id: 'qz-concurrency-017', topic: 'concurrency', level: 'senior',
  q: `Consumer sau thỉnh thoảng ném {{NoSuchElementException}} ở {{queue.remove()}} khi có nhiều consumer. Nguyên nhân?
~~~java
synchronized (lock) {
    if (queue.isEmpty()) {
        lock.wait();
    }
    Item item = queue.remove();
}
~~~`,
  options: [
    `wait() không nhả lock nên producer không thêm được phần tử — wait nhả monitor trong lúc chờ, rồi giành lại khi thức`,
    `Dùng if thay vì while: thread có thể thức dậy (spurious wakeup) hoặc consumer khác đã lấy mất phần tử khi queue rỗng`,
    `Phải dùng notify() thay cho notifyAll() để chỉ đánh thức đúng một consumer — không loại được spurious wakeup`,
    `Cần khai báo queue là volatile — mọi truy cập đã nằm trong synchronized nên visibility đã được đảm bảo`
  ],
  answer: 1,
  explain: `**Đáp án đúng: dùng if thay vì while.**

### Vì sao đúng
Khi được đánh thức, thread phải **giành lại lock** trước khi chạy tiếp. Trong khoảng đó, một consumer khác có thể đã lấy mất phần tử. Ngoài ra JVM cho phép **spurious wakeup** (thức dậy không có notify). Vì vậy điều kiện phải được kiểm tra lại:
~~~java
while (queue.isEmpty()) lock.wait();
~~~
Javadoc của {{Object.wait}} yêu cầu luôn dùng wait trong vòng lặp.

### Vì sao các phương án còn lại sai
- **wait không nhả lock**: wait **nhả** monitor trong lúc chờ, rồi giành lại khi thức.
- **notify thay notifyAll**: không loại được spurious wakeup, và với nhiều loại thread chờ (producer/consumer chung lock) còn dễ đánh thức nhầm gây treo.
- **volatile**: mọi truy cập đã nằm trong synchronized nên visibility đã được đảm bảo; lỗi nằm ở logic điều kiện.

> Senior tip: trong code mới, hầu như không cần tự viết wait/notify: dùng {{BlockingQueue.take()}}/{{poll(timeout)}} (đã xử lý đúng mọi trường hợp), hoặc {{ReentrantLock}} + {{Condition}} khi cần nhiều điều kiện chờ riêng (notFull/notEmpty).`
},
{
  id: 'qz-concurrency-018', topic: 'concurrency', level: 'senior',
  q: `Cấu hình feature flag được đọc khoảng 10.000 lần/giây từ nhiều thread, và chỉ thay đổi vài lần mỗi ngày (reload toàn bộ từ DB). Cách nào **đơn giản và hiệu quả nhất** để đọc luôn thấy bản nhất quán?`,
  options: [
    `Đặt synchronized trên mọi getter và method reload — đúng nhưng mọi lần đọc tranh chấp monitor, thành nút cổ chai`,
    `ReentrantReadWriteLock fairness = true, mỗi lần đọc lấy read lock — read lock vẫn CAS trên bộ đếm dùng chung, chậm hơn`,
    `Giữ một object cấu hình immutable trong volatile reference; reload bằng cách tạo object mới rồi thay tham chiếu`,
    `Dùng Collections.synchronizedMap và cập nhật từng key khi reload — thread đọc có thể thấy cấu hình lẫn lộn giữa lúc reload`
  ],
  answer: 2,
  explain: `**Đáp án đúng: immutable snapshot + volatile reference (copy-on-write).**

### Vì sao đúng
- Đọc chỉ là một lần **đọc volatile**, không khoá, không CAS → gần như miễn phí, scale tuyến tính theo số core.
- Object immutable được publish qua volatile nên thread đọc thấy **trọn vẹn** bản mới hoặc bản cũ, không bao giờ thấy trạng thái nửa cũ nửa mới.
~~~java
private volatile Config current = Config.load();
void reload() { current = Config.load(); } // thay nguyên object
boolean enabled(String f) { return current.flags().contains(f); }
~~~

### Vì sao các phương án còn lại sai
- **synchronized mọi getter**: đúng nhưng mọi lần đọc tranh chấp một monitor, thành nút cổ chai không cần thiết.
- **ReadWriteLock**: read lock vẫn phải CAS trên một bộ đếm dùng chung (cache line nóng), và fairness làm chậm thêm; phức tạp hơn mà chậm hơn.
- **synchronizedMap cập nhật từng key**: thread đọc có thể thấy cấu hình **lẫn lộn** (một số key mới, một số cũ) giữa lúc reload.

> Senior tip: đây là pattern dùng trong nhiều thư viện (routing table, config client). Nếu reload cần dựa trên bản cũ thì dùng {{AtomicReference.updateAndGet}}. Chỉ cân nhắc {{StampedLock}} optimistic read khi dữ liệu lớn không thể copy mỗi lần ghi.`
},
{
  id: 'qz-concurrency-019', topic: 'concurrency', level: 'senior',
  q: `Theo Java Memory Model, đoạn code sau in ra gì?
~~~java
int[] data = new int[1];             // không volatile, không synchronized
Thread t = new Thread(() -> data[0] = 42);
t.start();
t.join();
System.out.println(data[0]);
~~~`,
  options: [
    `Có thể in 0 vì data không volatile — volatile không cần thiết khi đã có happens-before từ join`,
    `Có thể in 0 khi chạy trên ARM do memory model yếu hơn x86 — JMM độc lập phần cứng, JVM chèn barrier phù hợp`,
    `Lỗi biên dịch: data phải effectively final — biến data (tham chiếu mảng) không bị gán lại, là effectively final`,
    `Luôn in 42, vì mọi hành động trong t happens-before việc join() trả về`
  ],
  answer: 3,
  explain: `**Đáp án đúng: luôn in 42.**

### Vì sao đúng
JMM định nghĩa các cạnh **happens-before** cố định, không cần volatile:
- {{t.start()}} happens-before mọi hành động trong t (t thấy mọi thứ main đã làm trước start).
- Mọi hành động trong t happens-before việc **{{t.join()}} trả về** thành công ở thread khác.
Vì vậy sau join, main chắc chắn thấy {{data[0] = 42}}.

### Vì sao các phương án còn lại sai
- **Có thể in 0**: volatile không cần thiết khi đã có happens-before từ join.
- **ARM**: JMM là đặc tả độc lập phần cứng; JVM chèn memory barrier phù hợp để join giữ đúng đảm bảo trên mọi kiến trúc.
- **Effectively final**: biến {{data}} (tham chiếu mảng) không bị gán lại nên effectively final; lambda sửa phần tử mảng là hợp lệ.

> Senior tip: các cạnh happens-before hay dùng: unlock → lock cùng monitor, ghi volatile → đọc volatile, {{start}}, {{join}}, submit task vào executor → task chạy, task hoàn tất → {{Future.get()}} trả về, và đưa vào/lấy ra từ {{BlockingQueue}}. Code dùng các công cụ này không cần thêm volatile cho dữ liệu đi kèm.`
},
{
  id: 'qz-concurrency-020', topic: 'concurrency', level: 'senior', multi: true,
  q: `Batch job đối soát chạy nhiều pha, mỗi pha có N worker. Bạn chọn công cụ đồng bộ. Những phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    `CountDownLatch không reset được; đếm về 0 thì dùng xong, cần lượt mới phải tạo latch mới`,
    `CyclicBarrier tái sử dụng được: sau khi đủ parties tới barrier, nó tự reset cho pha tiếp theo và có thể chạy barrierAction`,
    `Semaphore chỉ cho phép đúng thread đã acquire gọi release`,
    `CountDownLatch.await() trả về ngay khi count giảm đi 1`,
    `CyclicBarrier là lựa chọn tốt nhất khi số worker tham gia thay đổi động giữa các pha`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: CountDownLatch dùng một lần; CyclicBarrier tái sử dụng được.**

### Vì sao đúng
- {{CountDownLatch}}: một hay nhiều thread {{await()}} cho tới khi count về 0; count không thể tăng lại → dùng cho sự kiện **một lần** (chờ N service khởi động, chờ N task xong).
- {{CyclicBarrier(parties, barrierAction)}}: N thread chờ **lẫn nhau** tại điểm hẹn; khi đủ, chạy barrierAction (ví dụ gộp kết quả pha) rồi tự reset cho pha sau.

### Vì sao các phương án còn lại sai
- **Semaphore**: không có khái niệm owner; thread bất kỳ đều release được (vì thế release thừa sẽ làm tăng số permit, một bug thật).
- **await trả về khi giảm 1**: chỉ trả về khi count **bằng 0** (hoặc bị interrupt/timeout).
- **Số worker thay đổi động**: CyclicBarrier có số parties cố định; trường hợp đó dùng {{Phaser}} ({{register}}/{{arriveAndDeregister}}).

> Senior tip: luôn dùng phiên bản có timeout ({{await(30, SECONDS)}}) trong production; một worker chết làm cả barrier treo mãi (barrier chuyển sang trạng thái broken khi một thread bị interrupt/timeout). Với workflow phức tạp, {{CompletableFuture.allOf}} hoặc structured concurrency thường dễ đọc hơn.`
},

// ===================== jvm =====================
{
  id: 'qz-jvm-007', topic: 'jvm', level: 'mid',
  q: `Pod Kubernetes có memory limit 2 GiB, JVM chạy với {{-Xmx2g}}. Pod liên tục restart, trạng thái ghi {{OOMKilled}} (exit code 137), nhưng log ứng dụng **không có** OutOfMemoryError và heap used chỉ khoảng 1.5 GB. Nguyên nhân khả dĩ nhất?`,
  options: [
    `Tổng bộ nhớ process (heap + metaspace + stack + direct buffer) vượt limit, kernel OOM killer giết process; nên đặt heap 70–75% limit`,
    `Heap bị leak; tăng -Xmx lên 2.5g sẽ hết — làm tệ hơn vì để lại ít chỗ hơn cho bộ nhớ native`,
    `Kubernetes giết pod vì GC pause quá dài làm liveness probe thất bại — trạng thái là liveness failure, không phải OOMKilled`,
    `JVM không nhận biết container nên đọc RAM của cả node — JDK 10+ đã container-aware, -Xmx tường minh đã ghi đè`
  ],
  answer: 0,
  explain: `**Đáp án đúng: RSS của cả process vượt limit, kernel OOM killer can thiệp.**

### Vì sao đúng
{{-Xmx}} chỉ giới hạn **heap**. Process JVM còn dùng bộ nhớ native: metaspace, thread stack (~1 MB × số thread), code cache (JIT), direct ByteBuffer (Netty), cấu trúc của GC (G1 remembered set), malloc của thư viện native. Khi tổng RSS chạm limit của cgroup, **kernel** gửi SIGKILL → exit 137, JVM không có cơ hội ghi OutOfMemoryError hay heap dump.
Sửa: {{-XX:MaxRAMPercentage=70..75}} (để lại headroom 25–30%), giới hạn {{-XX:MaxDirectMemorySize}}, {{-XX:MaxMetaspaceSize}}, và đo bằng Native Memory Tracking.

### Vì sao các phương án còn lại sai
- **Tăng Xmx**: làm tình hình tệ hơn vì để lại ít chỗ hơn cho bộ nhớ native.
- **Liveness probe**: probe thất bại cũng gây restart nhưng trạng thái là liveness failure, không phải {{OOMKilled}}.
- **Không nhận biết container**: JDK 10+ (và 8u191+) đã container-aware; hơn nữa {{-Xmx}} tường minh đã ghi đè mọi tính toán tự động.

> Senior tip: so sánh {{kubectl top pod}} (RSS) với heap used trong Grafana: chênh lệch vài trăm MB tới hơn 1 GB là bình thường. Baseline tốt: limit = request cho memory, heap 70–75%, và alert khi RSS > 90% limit.`
},
{
  id: 'qz-jvm-008', topic: 'jvm', level: 'mid',
  q: `App server chạy nhiều ứng dụng, mỗi lần **redeploy nóng** (không restart JVM) thì Metaspace tăng thêm, sau khoảng 10 lần thì gặp {{java.lang.OutOfMemoryError: Metaspace}}. Nguyên nhân khả dĩ nhất?`,
  options: [
    `Heap quá nhỏ; cần tăng -Xmx — Metaspace là vùng native, tách khỏi heap, Xmx không ảnh hưởng`,
    `ClassLoader leak: ClassLoader của bản deploy cũ vẫn bị tham chiếu nên toàn bộ class không thể unload`,
    `String pool đầy vì intern quá nhiều chuỗi — từ Java 7 String pool nằm trên heap, đầy thì ra "Java heap space"`,
    `Thread stack quá lớn; cần giảm -Xss — stack thread không nằm trong Metaspace, lỗi liên quan là "unable to create native thread"`
  ],
  answer: 1,
  explain: `**Đáp án đúng: ClassLoader leak.**

### Vì sao đúng
Một class chỉ được unload khi **ClassLoader** đã load nó không còn reachable. Mỗi lần redeploy, server tạo ClassLoader mới và nạp lại toàn bộ class vào Metaspace. Nếu còn **một tham chiếu** từ bên ngoài tới bất kỳ object/class nào của bản cũ, cả ClassLoader cũ cùng hàng nghìn class bị giữ lại. Thủ phạm hay gặp:
- {{ThreadLocal}} trên thread của server giữ object của app cũ.
- JDBC driver đăng ký vào {{DriverManager}} (nằm ở ClassLoader cha).
- Thread do app tạo (scheduler, timer) không được dừng.
- Shutdown hook, MBean, cache static ở thư viện dùng chung.

### Vì sao các phương án còn lại sai
- **Tăng Xmx**: Metaspace là vùng **native**, tách khỏi heap; Xmx không ảnh hưởng.
- **String pool**: từ Java 7 String pool nằm trên **heap**, đầy thì ra "Java heap space".
- **Giảm -Xss**: stack thread không nằm trong Metaspace; lỗi liên quan sẽ là "unable to create native thread" hay StackOverflowError.

> Senior tip: chẩn đoán: {{jcmd <pid> VM.classloader_stats}}, heap dump → MAT "Duplicate Classes" và Path to GC Roots của ClassLoader cũ. Đặt {{-XX:MaxMetaspaceSize}} để lỗi lộ sớm thay vì ăn hết RAM. Đây là một lý do mô hình container "1 app/1 JVM, deploy = restart" thay thế redeploy nóng.`
},
{
  id: 'qz-jvm-009', topic: 'jvm', level: 'mid',
  q: `GC log (JDK 17, G1, {{-Xmx4g}}) của một service trong giờ cao điểm:
~~~text
[120.512s][info][gc] GC(311) Pause Young (Normal) (G1 Evacuation Pause) 3890M->3850M(4096M) 45.123ms
[121.020s][info][gc] GC(312) Pause Young (Normal) (G1 Evacuation Pause) 3990M->3960M(4096M) 52.871ms
[121.433s][info][gc] GC(313) Pause Full (G1 Compaction Pause) 4090M->3980M(4096M) 2843.552ms
~~~
Nhận định nào đúng nhất?`,
  options: [
    `Young GC bị kích hoạt quá thường xuyên, nên duy nhất cần làm là tăng kích thước vùng young generation và không cần tra cứu nguyên nhân sâu xa`,
    `Full GC coi là hiện tượng bình thường của G1, chỉ cần để JVM warm-up xong thì sẽ tự biến mất mà không cần can thiệp`,
    `Live set gần chạm max heap: mỗi lần GC chỉ thu hồi rất ít và dẫn tới Full GC gần 3 giây; nghi memory leak hoặc heap quá nhỏ, cần histogram/heap dump`,
    `Pause 45 ms của young GC bị coi là quá dài, nên tốt nhất là chuyển sang Serial GC vì pause Serial ngắn hơn`
  ],
  answer: 2,
  explain: `**Đáp án đúng: live set gần chạm max heap.**

### Vì sao đúng
Đọc từng dòng theo dạng {{trước->sau(tổng)}}:
- Young GC chỉ giảm 40 MB và 30 MB: hầu hết object còn sống, heap **sau GC** vẫn ở ~3.85–3.96 GB / 4 GB.
- Full GC (đơn luồng xử lý cả heap, stop-the-world 2.8 giây) cũng chỉ còn 3.98 GB → **live data thật sự** chiếm gần hết heap.
Đây là mẫu hình của **memory leak** (live set tăng dần theo thời gian) hoặc heap không đủ cho tải. Bước tiếp: so sánh {{jcmd <pid> GC.class_histogram}} hai thời điểm, lấy heap dump phân tích bằng MAT. Sắp tới sẽ là OutOfMemoryError: Java heap space.

### Vì sao các phương án còn lại sai
- **Tăng young gen**: vấn đề nằm ở object sống lâu ở old gen, không phải tần suất young GC.
- **Full GC bình thường**: với G1, Full GC là **fallback khi thất bại** (không evacuate được), luôn là tín hiệu xấu.
- **Serial GC**: pause của Serial trên heap 4 GB còn dài hơn nhiều.

> Senior tip: chỉ số quan trọng nhất trong GC log là **heap sau GC** theo thời gian (đường đáy răng cưa). Đường đáy dốc lên là leak; đường đáy phẳng nhưng cao thì cần thêm heap hoặc giảm dữ liệu giữ trong bộ nhớ. Bật luôn {{-XX:+HeapDumpOnOutOfMemoryError}} để có bằng chứng.`
},
{
  id: 'qz-jvm-010', topic: 'jvm', level: 'mid',
  q: `Đồng nghiệp viết benchmark bằng vòng {{for}} 1 triệu lần + {{System.nanoTime()}}, kết luận method A nhanh hơn B **100 lần** sau vài nghìn vòng đầu. Trên production không thấy khác biệt. Giải thích khả dĩ nhất?`,
  options: [
    `System.nanoTime không chính xác dưới mili giây trên Linux`,
    `GC chạy trong lúc benchmark làm A nhanh hơn`,
    `Production chạy ở interpreter, không có JIT`,
    `JIT đã tối ưu benchmark: kết quả của A không được dùng nên bị loại bỏ (dead code elimination), cộng với warm-up và OSR khác nhau; phải đo bằng JMH và trả kết quả qua Blackhole`
  ],
  answer: 3,
  explain: `**Đáp án đúng: JIT tối ưu bỏ phép tính (dead code elimination) và lỗi warm-up.**

### Vì sao đúng
Sau khi vòng lặp nóng, C2 biên dịch nó (qua **OSR**, on-stack replacement) và có thể:
- **Dead code elimination**: kết quả của A không được dùng → loại bỏ cả lời gọi → "nhanh" gần như 0.
- **Constant folding/inlining**: input cố định nên tính sẵn.
- Đo cả giai đoạn interpreter/C1 cho B nhưng chỉ đo C2 cho A (thứ tự chạy khác nhau).
**JMH** xử lý các bẫy này: fork JVM riêng, warm-up iterations, {{Blackhole.consume()}} để kết quả không bị loại bỏ, thống kê sai số.

### Vì sao các phương án còn lại sai
- **nanoTime không chính xác**: nanoTime có độ phân giải tốt (cỡ chục ns) trên Linux; sai số không thể tạo ra chênh lệch 100 lần.
- **GC làm A nhanh hơn**: GC chỉ làm chậm phép đo khi nó chạy, không làm code nhanh hơn.
- **Production không có JIT**: HotSpot luôn bật tiered JIT mặc định.

> Senior tip: tối ưu hiệu năng luôn bắt đầu bằng **profiling production** (async-profiler, JFR) để tìm hot path thật, rồi mới viết microbenchmark JMH để so sánh phương án. Kết quả microbenchmark cũng cần kiểm chứng lại bằng load test end-to-end.`
},
{
  id: 'qz-jvm-011', topic: 'jvm', level: 'lead',
  q: `Team xây cache nội bộ ~2 GB bằng {{SoftReference}} vì "khi thiếu bộ nhớ GC sẽ tự dọn". Production thấy heap luôn gần đầy, GC chạy liên tục, latency xấu và khó dự đoán. Vì sao?`,
  options: [
    `SoftReference chỉ bị dọn khi heap chịu áp lực cao, nên heap luôn gần đầy và GC phải làm việc liên tục; cache không có chính sách eviction rõ ràng. Nên dùng cache giới hạn kích thước như Caffeine`,
    `SoftReference bị thu hồi ngay ở mỗi lần young GC nên cache luôn rỗng`,
    `SoftReference nằm ngoài heap nên GC không kiểm soát được`,
    `Phải dùng PhantomReference cho cache vì get() nhanh hơn`
  ],
  answer: 0,
  explain: `**Đáp án đúng: soft reference giữ heap luôn đầy, eviction không kiểm soát được.**

### Vì sao đúng
HotSpot chỉ xoá SoftReference khi **cần bộ nhớ**, theo heuristic dựa trên thời gian truy cập gần nhất và lượng heap trống ({{-XX:SoftRefLRUPolicyMSPerMB}}). Hệ quả:
- Cache phình tới lấp đầy heap → GC chạy thường xuyên, mỗi lần lại phải xử lý hàng triệu reference object.
- Khi bị dọn thì dọn **hàng loạt** cùng lúc → hit rate rơi tự do, thundering herd xuống DB.
- Không có TTL, không biết dọn cái nào trước.
Cache giới hạn kích thước/TTL (Caffeine {{maximumSize}}, {{expireAfterWrite}}) cho hành vi ổn định và đo được.

### Vì sao các phương án còn lại sai
- **Bị thu hồi ở mỗi young GC**: đó là hành vi gần với **WeakReference** (bị dọn khi chỉ còn weak reachability).
- **Ngoài heap**: object được trỏ tới vẫn ở trên heap như mọi object khác.
- **PhantomReference**: {{get()}} **luôn trả về null**; phantom dùng để biết khi nào object bị thu hồi (dọn tài nguyên, như {{Cleaner}}), không dùng làm cache.

> Senior tip: WeakReference hợp cho metadata gắn với vòng đời object khác ({{WeakHashMap}} theo key). Với cache dữ liệu, luôn chọn eviction tường minh và theo dõi hit rate, eviction count qua metrics.`
},
{
  id: 'qz-jvm-012', topic: 'jvm', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
class Config {
    static final int MAX = 10;          // compile-time constant
    static final Integer BOXED = 20;
    static { System.out.print("init "); }
}
// main:
System.out.print(Config.MAX + " ");
System.out.print(Config.BOXED + " ");
~~~`,
  options: [
    `init 10 20`,
    `10 init 20`,
    `10 20 (static block không bao giờ chạy)`,
    `init 10 init 20`
  ],
  answer: 1,
  explain: `**Đáp án đúng: "10 init 20".**

### Vì sao đúng
- {{MAX}} là **constant variable** (static final kiểu primitive/String, khởi tạo bằng hằng biểu thức). javac **inline** giá trị 10 vào class gọi, nên đọc MAX không chạm tới class Config → không kích hoạt khởi tạo.
- {{BOXED}} kiểu {{Integer}} không phải constant variable; đọc nó là truy cập static field thật ({{getstatic}}), một trong các điều kiện kích hoạt **class initialization** → static block chạy, in "init", rồi in 20.
- Class chỉ được khởi tạo một lần.

### Vì sao các phương án còn lại sai
- **init 10 20**: class không được khởi tạo khi chỉ đọc hằng số đã inline.
- **Không bao giờ chạy**: đọc BOXED có kích hoạt.
- **init hai lần**: static initializer chạy đúng một lần cho mỗi class/ClassLoader.

> Senior tip: inline hằng số có hệ quả thật: sửa {{MAX}} trong thư viện mà **không biên dịch lại** code gọi thì code gọi vẫn dùng giá trị cũ. Hằng số public trong thư viện chia sẻ nên là giá trị thật sự không đổi; giá trị cấu hình hãy đọc qua method.`
},
{
  id: 'qz-jvm-013', topic: 'jvm', level: 'mid',
  q: `Thuật toán đệ quy duyệt cây danh mục sâu tới 100.000 tầng (dữ liệu xấu) gây {{StackOverflowError}}. Cách xử lý nào **bền vững nhất**?`,
  options: [
    `Tăng -Xmx để có thêm bộ nhớ cho stack`,
    `Bắt StackOverflowError rồi gọi lại đệ quy`,
    `Chuyển thành vòng lặp với ArrayDeque làm stack tường minh (và kiểm tra chu trình/độ sâu dữ liệu)`,
    `Viết lại theo dạng tail recursion để JIT tối ưu thành vòng lặp`
  ],
  answer: 2,
  explain: `**Đáp án đúng: chuyển sang vòng lặp với stack tường minh.**

### Vì sao đúng
Mỗi lời gọi đệ quy tạo một **stack frame** trên thread stack (kích thước cố định, mặc định ~512 KB–1 MB). 100.000 frame vượt giới hạn. Dùng {{ArrayDeque}} trên **heap** thì độ sâu chỉ bị giới hạn bởi heap, kiểm soát được:
~~~java
Deque<Node> stack = new ArrayDeque<>();
stack.push(root);
while (!stack.isEmpty()) {
    Node n = stack.pop();
    visit(n);
    n.children().forEach(stack::push);
}
~~~
Kèm theo nên kiểm tra **chu trình** (Set đã thăm) vì dữ liệu sâu bất thường thường do vòng lặp parent.

### Vì sao các phương án còn lại sai
- **Tăng -Xmx**: Xmx là heap; stack chỉnh bằng {{-Xss}} (cũng chỉ là hoãn lỗi với dữ liệu lớn hơn và tốn RAM cho mọi thread).
- **Bắt StackOverflowError**: là Error, trạng thái có thể đã hỏng giữa chừng (lock, finally chưa chạy hết); gọi lại vẫn tràn.
- **Tail recursion**: HotSpot **không** có tail-call optimization.

> Senior tip: đệ quy với đầu vào do người dùng/dữ liệu ngoài quyết định là lỗ hổng DoS (JSON lồng sâu, XML entity). Các parser hiện đại có giới hạn độ sâu (Jackson {{StreamReadConstraints.maxNestingDepth}}), hãy làm tương tự cho code của bạn.`
},
{
  id: 'qz-jvm-014', topic: 'jvm', level: 'mid',
  q: `Service yêu cầu p99 < 10 ms, heap 32 GB, Java 21. Với G1, GC pause thỉnh thoảng 150–300 ms. Lựa chọn hợp lý nhất?`,
  options: [
    `Chuyển sang Parallel GC vì throughput cao nhất`,
    `Giảm heap xuống 4 GB để G1 pause ngắn hơn`,
    `Đặt -XX:MaxGCPauseMillis=1 cho G1 để pause luôn dưới 1 ms`,
    `Thử Generational ZGC (-XX:+UseZGC -XX:+ZGenerational trên Java 21): pause thường dưới 1 ms, đổi lại tốn thêm CPU và cần dư heap; xác nhận bằng load test`
  ],
  answer: 3,
  explain: `**Đáp án đúng: thử Generational ZGC và đo bằng load test.**

### Vì sao đúng
ZGC làm hầu hết công việc (mark, relocate) **đồng thời** với ứng dụng nhờ load barrier và colored pointer; pause thường dưới 1 ms và **không tăng theo kích thước heap**. Bản generational (JEP 439, Java 21) tách young/old nên thu hồi object ngắn hạn hiệu quả hơn, giảm CPU và rủi ro allocation stall so với ZGC cũ. Java 21 cần {{-XX:+ZGenerational}}; từ Java 23 là mặc định.
Trade-off: tốn CPU hơn cho GC đồng thời, throughput có thể thấp hơn G1 vài phần trăm, cần heap dư để tránh allocation stall.

### Vì sao các phương án còn lại sai
- **Parallel GC**: tối ưu throughput nhưng full GC stop-the-world trên 32 GB có thể mất hàng giây.
- **Giảm heap xuống 4 GB**: có thể không đủ chỗ cho dữ liệu, GC chạy dày hơn hoặc OOM; không giải quyết bản chất.
- **MaxGCPauseMillis=1**: chỉ là **mục tiêu mềm**; G1 vẫn phải evacuate theo kiểu stop-the-world, đặt quá thấp làm young gen bé, GC dày và vẫn vượt mục tiêu.

> Senior tip: trước khi đổi GC, xác nhận latency thật sự do GC (so timestamp pause trong GC log với p99, JFR). Nhiều khi thủ phạm là time-to-safepoint, allocation quá nhiều, hay lock contention. Thay đổi GC theo từng canary, so sánh p99/p999, CPU và RSS.`
},
{
  id: 'qz-jvm-015', topic: 'jvm', level: 'senior', multi: true,
  q: `Bạn soạn bộ JVM flags baseline cho service Spring Boot chạy Java 21 trong container. Những flag nào **hợp lý**? (Chọn 3)`,
  options: [
    `-XX:MaxRAMPercentage=75.0`,
    `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps`,
    `-Xlog:gc*:file=/logs/gc.log:time,uptime:filecount=5,filesize=20M`,
    `-XX:+UseConcMarkSweepGC`,
    `-XX:PermSize=256m -XX:MaxPermSize=512m`
  ],
  answer: [0, 1, 2],
  explain: `**Đáp án đúng: MaxRAMPercentage, heap dump khi OOM, và GC log xoay vòng.**

### Vì sao đúng
- {{MaxRAMPercentage=75}}: heap tính theo memory limit của container, chừa ~25% cho bộ nhớ native; tự điều chỉnh khi đổi limit, không cần sửa Xmx.
- {{HeapDumpOnOutOfMemoryError}} + path trên volume bền (không phải filesystem tạm của container) để còn bằng chứng sau khi pod restart.
- {{-Xlog:gc*}} (unified logging, JDK 9+) ghi ra file có decorator thời gian và **xoay vòng** 5 file × 20 MB, chi phí rất thấp.

### Vì sao các phương án còn lại sai
- **UseConcMarkSweepGC**: CMS bị xoá ở JDK 14; JVM mới bỏ qua cờ kèm cảnh báo, tạo hiểu lầm về GC đang chạy.
- **PermSize/MaxPermSize**: PermGen bị thay bằng Metaspace từ Java 8; cờ bị bỏ qua (cảnh báo). Tương đương hiện nay là {{MaxMetaspaceSize}}.

> Senior tip: thêm {{-XX:+ExitOnOutOfMemoryError}} để pod restart sạch thay vì chạy tiếp ở trạng thái hỏng, và đặt heap dump vào volume đủ dung lượng (dump bằng cỡ heap). Đọc lại cờ thực tế bằng {{jcmd <pid> VM.flags}} sau mỗi lần nâng JDK.`
},
{
  id: 'qz-jvm-016', topic: 'jvm', level: 'mid',
  q: `Sau mỗi lần deploy, p99 latency cao gấp 5–10 lần trong 2–3 phút đầu rồi tự giảm về bình thường. GC log bình thường. Nguyên nhân chính?`,
  options: [
    `Code còn chạy ở interpreter/C1 trước khi C2 biên dịch các hot path (tiered compilation), cộng thêm class loading và cache lạnh; giảm bằng warm-up traffic, CDS/AppCDS, hoặc CRaC`,
    `JVM chạy full GC trên toàn heap ngay khi khởi động`,
    `JVM phải xác minh bytecode lại cho mỗi request`,
    `Metaspace phải resize sau mỗi request`
  ],
  answer: 0,
  explain: `**Đáp án đúng: JIT warm-up và cache lạnh.**

### Vì sao đúng
HotSpot dùng **tiered compilation**: method bắt đầu ở interpreter (chậm nhất), đủ số lần gọi thì C1 biên dịch nhanh kèm profiling, nóng hơn nữa thì C2 biên dịch tối ưu sâu dựa trên profile. Quá trình này mất vài chục giây đến vài phút dưới tải thật. Cùng lúc: class được load lần đầu (Spring, Jackson, Hibernate), connection pool, cache ứng dụng, cache CPU đều lạnh.
Giảm thiểu: gửi warm-up traffic trước khi readiness probe báo sẵn sàng, AppCDS (rút ngắn class loading), Spring AOT, CRaC (khôi phục từ snapshot đã warm), hoặc GraalVM native image (không cần warm-up nhưng peak throughput khác).

### Vì sao các phương án còn lại sai
- **Full GC khi khởi động**: GC log bình thường đã loại trừ điều này.
- **Xác minh bytecode mỗi request**: verification diễn ra **một lần** khi class được link.
- **Metaspace resize mỗi request**: metaspace chỉ tăng khi load class mới, không theo request.

> Senior tip: rolling deploy cùng lúc nhiều pod lạnh có thể làm cả cluster chậm; dùng maxSurge nhỏ, slow start trên load balancer (ALB slow start mode) và readiness probe chỉ OK sau warm-up. Theo dõi JFR event Compilation/Deoptimization nếu latency dao động kéo dài.`
},
{
  id: 'qz-jvm-017', topic: 'jvm', level: 'mid',
  q: `Trong Eclipse MAT, một object {{HashMap}} có **shallow heap 48 byte** nhưng **retained heap 1.8 GB**. Ý nghĩa đúng là gì?`,
  options: [
    `Bản thân object HashMap chiếm 1.8 GB`,
    `Nếu HashMap này được GC thu hồi thì khoảng 1.8 GB sẽ được giải phóng (các object chỉ reachable qua nó); bước tiếp theo là xem ai giữ nó bằng Path to GC Roots`,
    `MAT tính sai, vì retained heap luôn nhỏ hơn hoặc bằng shallow heap`,
    `1.8 GB là tổng mọi object HashMap tham chiếu tới, kể cả object đang được nơi khác giữ`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 1.8 GB sẽ được giải phóng nếu object này bị thu hồi.**

### Vì sao đúng
- **Shallow heap**: kích thước của chính object (header + field). HashMap chỉ vài chục byte; mảng bảng và các Node là object riêng.
- **Retained heap**: tổng kích thước tập object **chỉ reachable thông qua object này** (dominator tree). Thu hồi nó thì toàn bộ tập đó được thu hồi theo.
Retained lớn = ứng viên số một cho leak. Bước tiếp: "Path to GC Roots (exclude weak/soft references)" để biết field static hay thread nào giữ HashMap.

### Vì sao các phương án còn lại sai
- **Bản thân chiếm 1.8 GB**: nhầm shallow với retained.
- **Retained ≤ shallow**: ngược lại, retained luôn **≥** shallow vì bao gồm chính nó.
- **Kể cả object nơi khác đang giữ**: object còn được giữ bởi đường khác **không** tính vào retained của HashMap (vì thu hồi HashMap cũng không giải phóng chúng).

> Senior tip: quy trình chuẩn: Leak Suspects report → Dominator Tree sắp theo retained → Path to GC Roots → đọc code nơi giữ tham chiếu. So sánh hai heap dump cách nhau vài giờ (histogram diff) để thấy class nào tăng đều. Heap dump chứa dữ liệu thật (PII, token), cần xử lý như dữ liệu nhạy cảm.`
},
{
  id: 'qz-jvm-018', topic: 'jvm', level: 'mid',
  q: `Service dùng Netty, chạy với {{-Xmx3g}}. RSS của process tăng dần tới 6 GB trong khi heap used chỉ khoảng 1 GB. Bước điều tra **hợp lý nhất** là gì?`,
  options: [
    `Lấy heap dump, vì mọi bộ nhớ của Java đều nằm trên heap`,
    `Giảm -Xmx xuống 1 GB để RSS giảm theo`,
    `Bật Native Memory Tracking (-XX:NativeMemoryTracking=summary), lấy baseline rồi jcmd VM.native_memory summary.diff theo thời gian; đồng thời theo dõi BufferPool MXBean để kiểm tra direct buffer`,
    `Tăng -Xss để giảm số thread`
  ],
  answer: 2,
  explain: `**Đáp án đúng: dùng Native Memory Tracking và theo dõi direct buffer.**

### Vì sao đúng
Phần chênh RSS – heap nằm ở bộ nhớ **native**. NMT chia theo hạng mục (Java Heap, Class/Metaspace, Thread, Code, GC, Internal/Other…) và {{summary.diff}} so với baseline cho thấy hạng mục nào **đang tăng**:
~~~bash
jcmd <pid> VM.native_memory baseline
# vài giờ sau
jcmd <pid> VM.native_memory summary.diff
~~~
Với Netty, nghi phạm số một là **direct ByteBuffer** không được release (ByteBuf leak); xem {{BufferPoolMXBean}} "direct" và bật {{-Dio.netty.leakDetection.level=advanced}} ở môi trường test. Lưu ý NMT không thấy bộ nhớ do thư viện native tự malloc; khi đó dùng jemalloc/async-profiler native mode.

### Vì sao các phương án còn lại sai
- **Heap dump**: heap chỉ dùng 1 GB; dump chỉ thấy object {{DirectByteBuffer}} nhỏ xíu chứ không thấy vùng native nó trỏ tới.
- **Giảm Xmx**: không chạm tới phần native đang tăng, còn có thể gây OOM heap.
- **Tăng -Xss**: tăng stack cho mỗi thread, làm RSS tăng thêm và không giảm số thread.

> Senior tip: NMT tốn khoảng 5–10% hiệu năng ở mức summary; bật tạm khi điều tra. Đặt {{-XX:MaxDirectMemorySize}} để leak direct buffer lộ thành OutOfMemoryError rõ ràng thay vì bị OOMKilled âm thầm.`
},
{
  id: 'qz-jvm-019', topic: 'jvm', level: 'senior', multi: true,
  q: `Khi phân tích "Path to GC Roots" trong heap dump, những thứ nào là **GC roots** trong HotSpot? (Chọn 3)`,
  options: [
    `Biến local và tham số trong stack frame của các thread đang sống`,
    `Static field của các class đã load (khi class và ClassLoader của nó còn sống)`,
    `Mọi object có override finalize()`,
    `Object chỉ được tham chiếu bởi WeakReference`,
    `JNI global reference do code native tạo ra`,
    `Mọi object nằm ở old generation`
  ],
  answer: [0, 1, 4],
  explain: `**Đáp án đúng: biến trên stack của thread, static field, JNI global reference.**

### Vì sao đúng
GC dùng **reachability**: bắt đầu từ tập GC roots, đi theo tham chiếu mạnh; object nào không tới được là rác. Roots gồm:
- Stack frame của thread đang sống (biến local, tham số, giá trị tạm).
- Static field của class đã load (class được giữ bởi ClassLoader còn sống).
- JNI global/local reference, monitor đang bị giữ, các object nội bộ của JVM.
Vì đi từ roots chứ không đếm tham chiếu, các vòng tham chiếu (A ↔ B) không còn ai giữ vẫn bị thu hồi.

### Vì sao các phương án còn lại sai
- **Object có finalize()**: chỉ bị trì hoãn thu hồi (đưa vào hàng đợi finalizer), không phải root.
- **Chỉ có WeakReference trỏ tới**: chính là định nghĩa của "weakly reachable", sẽ bị dọn ở lần GC tiếp theo.
- **Old generation**: thế hệ chỉ là chiến lược tổ chức bộ nhớ; object ở old gen vẫn bị thu hồi khi không reachable (khi minor GC, card table/remembered set chỉ giúp tìm tham chiếu old → young, không biến old gen thành root theo nghĩa reachability).

> Senior tip: leak thực tế gần như luôn bắt nguồn từ **static field** (cache, registry, listener list) hoặc **thread sống lâu** (ThreadLocal trong thread pool). Trong MAT, root type hiển thị cạnh đường dẫn ("System Class", "Thread", "JNI Global") giúp xác định nhanh loại.`
},
{
  id: 'qz-jvm-020', topic: 'jvm', level: 'mid',
  q: `GC log báo pause chỉ khoảng 5 ms, nhưng ứng dụng bị khựng gần 800 ms. Log {{-Xlog:safepoint}} có dòng:
~~~text
Safepoint "G1CollectForAllocation", Time since last: 1803221340 ns, Reaching safepoint: 791204113 ns, Cleanup: 112034 ns, At safepoint: 5120771 ns, Total: 796436918 ns
~~~
Nhận định nào đúng nhất?`,
  options: [
    `GC log ghi sai thời gian pause, pause GC thực tế là 800 ms`,
    `JIT deoptimize toàn bộ code nên mọi thread chạy lại ở interpreter`,
    `ZGC đang chạy phase concurrent chiếm hết CPU`,
    `Time-to-safepoint lớn: JVM chờ ~790 ms để mọi thread dừng tại safepoint (một thread chạy đoạn code đã JIT không có safepoint poll, copy mảng lớn, hoặc bị stall do swap/page fault), GC chỉ bắt đầu sau đó`
  ],
  answer: 3,
  explain: `**Đáp án đúng: time-to-safepoint (TTSP) lớn.**

### Vì sao đúng
Để chạy GC stop-the-world, JVM yêu cầu **mọi thread Java dừng tại safepoint**. Thread đang chạy phải tự kiểm tra (safepoint poll) và dừng lại. Dòng log tách rõ:
- {{Reaching safepoint: 791204113 ns}} ≈ **791 ms** chờ thread cuối cùng tới safepoint. Trong lúc đó, các thread đã dừng đều bị treo.
- {{At safepoint: 5120771 ns}} ≈ 5 ms là thời gian GC làm việc thật, khớp GC log.
Nguyên nhân hay gặp: vòng lặp đã được JIT tối ưu bỏ poll (JDK mới có loop strip mining giảm bớt), {{System.arraycopy}}/khởi tạo mảng rất lớn, thread bị stall do swap hoặc page fault khi heap chưa được touch ({{-XX:+AlwaysPreTouch}} giúp).

### Vì sao các phương án còn lại sai
- **GC log sai**: GC log đúng; nó chỉ đo phần GC chạy, không đo thời gian chờ đạt safepoint.
- **Deoptimize toàn bộ**: deoptimization cũng cần safepoint nhưng log ghi rõ lý do là G1CollectForAllocation.
- **ZGC**: dòng log là của G1, và phase concurrent không làm treo thread ứng dụng.

    > Senior tip: khi latency spike không khớp GC pause, luôn bật {{-Xlog:safepoint}} và so sánh "Total" với "At safepoint". JFR có event {{jdk.SafepointBegin}}, async-profiler có chế độ ttsp để chỉ ra đoạn code đang chặn safepoint.`
  },

// ===================== core =====================
{
  id: 'qz-core-021', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
class Base {
    String name = "base";
    String describe() { return "base:" + name; }
}
class Derived extends Base {
    String name = "derived";
    @Override
    String describe() { return "derived:" + name; }
}
// main:
Base b = new Derived();
System.out.println(b.name + " " + b.describe());
~~~`,
  options: [
    `derived derived:derived`,
    `base base:base`,
    `base derived:derived`,
    `derived base:base`
  ],
  answer: 2,
  explain: `**Đáp án đúng: base derived:derived.**

### Hai quy tắc "binding" khác nhau
- **Field** (biến của object) được chọn theo **kiểu tĩnh** của biến tham chiếu, tức kiểu bạn khai báo ({{Base b}}). Compiler tra {{name}} trong {{Base}} và sinh bytecode đọc đúng field đó. Java **không có khái niệm ghi đè field**: field cùng tên trong {{Derived}} chỉ bị **giấu (hiding)**, và object thật chứa **hai** field {{name}} — một của {{Base}}, một của {{Derived}} (đều tốn heap).
- **Instance method** được chọn theo **kiểu động** của object thật (dynamic dispatch qua bảng method của class) → JVM chạy {{describe()}} của {{Derived}}. Trong method đó, {{name}} đã được biên dịch theo class chứa nó ({{Derived}}) nên đọc ra "derived".

~~~text
b ──> object Derived: [name(Derived)="derived"] + [name(Base)="base"]
      đọc b.name      : theo kiểu biến   (Base)    -> "base"
      gọi b.describe(): theo object thật (Derived) -> "derived:derived"
~~~

### Vì sao các phương án còn lại sai
- **derived derived:derived**: đúng cho method nhưng sai cho field; field không tham gia polymorphism.
- **base base:base**: chỉ đúng nếu method là {{static}}, {{final}} hoặc {{private}} — ba kiểu đó bị "hide" theo kiểu tham chiếu chứ không bị override.
- **derived base:base**: đảo ngược cả hai quy tắc.

> Senior tip: bug thật: hai tầng class cùng khai báo field {{id}}/{{version}}, code đọc {{parentRef.id}} nhận giá trị cũ dù subclass đã gán lại, hoặc object âm thầm mang hai bản field. Phòng bằng cách luôn để field {{private}} + getter (lúc đó không còn truy cập trực tiếp để mà nhầm), bật check {{FieldHidesSuperclass}} của ErrorProne/IDE. Cũng lưu ý: field bị giấu làm heap dump khó đọc vì MAT hiển thị hai entry trùng tên.`
},
{
  id: 'qz-core-022', topic: 'core', level: 'lead', multi: true,
  q: `Class sau **không** biên dịch được. Những phát biểu nào **đúng**? (Chọn 2)
~~~java
public class Repo {
    void save(List<String> ids)  { /* ... */ }
    void save(List<Integer> ids) { /* ... */ }

    boolean isStringList(Object o) {
        return o instanceof List<String>;
    }
}
~~~`,
  options: [
    `Chỉ cần đổi tham số của hai method thành List<?> là xung đột biến mất`,
    `Dòng instanceof List<String> là lỗi biên dịch: kiểu của phần tử không tồn tại lúc chạy, và Java 21 với pattern matching cũng không cho phép`,
    `Thêm @SuppressWarnings("unchecked") thì javac sẽ thôi báo lỗi`,
    `Hai method save bị coi là trùng vì sau khi erase, cả hai đều có chữ ký save(List) — javac báo "name clash ... same erasure"`
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: {{instanceof}} với kiểu generic luôn lỗi, và hai overload xung đột vì erasure.**

### Erasure là gì, vì sao nó tồn tại
Generics (thêm vào Java 5) được hiện thực bằng **type erasure**: compiler dùng kiểu để kiểm tra lúc biên dịch, rồi **xoá thông tin kiểu** khỏi bytecode. {{List<String>}} và {{List<Integer>}} đều trở thành {{List}} thô, phần tử được lấy ra bằng {{Object}} cộng một cast ẩn. Mục đích là **tương thích nhị phân**: code viết trước 2005 vẫn chạy với thư viện dùng generics và ngược lại. Hệ quả: JVM không thể hỏi "list này chứa String hay Integer" với một object {{ArrayList}} bình thường.

### Vì sao hai phát biểu đúng
- {{instanceof}} kiểm tra kiểu **của object đang chạy**. Một {{ArrayList}} không mang kiểu phần tử, nên {{o instanceof List<String>}} là câu hỏi vô nghĩa (một list rỗng thì "có phải List của String" không?). javac chặn; chỉ viết được {{o instanceof List}} hoặc {{o instanceof List<?>}}. Java 16+ thêm pattern matching ({{o instanceof List l && l.size() > 0}}) chỉ giúp **bind biến**, không mở khoá kiểm tra element type.
- Trong bytecode, chữ ký của cả hai method đều là {{save(Ljava/util/List;)V}}. Hai method trùng chữ ký trong cùng một class là lỗi **compile-time** ("name clash: ... have the same erasure"), không phải warning.

### Cách sửa đúng
Đổi tên method ({{saveStrings}} / {{saveInts}}), hoặc dùng một method generic {{<T> void save(List<T> ids)}}, hoặc {{List<? extends Number>}} nếu muốn nhận cả hai. Nếu thực sự cần biết element type lúc chạy, hãy truyền thêm {{Class<T>}} (type token) hoặc để caller tự khai báo class cha generic và đọc {{ParameterizedType}} qua reflection.

### Vì sao các phương án còn lại sai
- **Đổi thành {{List<?>}}**: {{List<?>}} cũng bị erase thành {{List}} → vẫn cùng chữ ký, vẫn clash.
- **{{@SuppressWarnings("unchecked")}}**: annotation này chỉ tắt **warning** (thô, unchecked cast); nó không biến một lỗi biên dịch thành code hợp lệ.

> Senior tip: các hệ quả của erasure hay bị hỏi tiếp: {{new T[10]}} không hợp lệ, không có {{List<String>.class}}, {{List<String>}} và {{List<Integer>}} có cùng {{getClass()}}, và một {{List}} raw chứa lẫn kiểu sẽ ném {{ClassCastException}} ở chỗ **đọc** chứ không phải chỗ **thêm** — loại bug "heap pollution" mất vài giờ để lần ra. Vì vậy quy ước team: không dùng raw type, bật {{-Xlint:unchecked}} và coi warning là error trong CI.`
},
{
  id: 'qz-core-023', topic: 'core', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
Map<String, Integer> count = new HashMap<>();
count.put("cart", null);              // có key, value chưa có
int a = count.get("cart");            // 1
int b = count.getOrDefault("views", 0);
System.out.println(a + " " + b);
~~~`,
  options: [
    `Ném NullPointerException ở dòng 1, chương trình không in gì`,
    `in "null 0"`,
    `in "0 0"`,
    `Không biên dịch được vì không được gán Integer cho int`
  ],
  answer: 0,
  explain: `**Đáp án đúng: NullPointerException ở dòng gán {{int a}}.**

### Autoboxing và unboxing
{{int}} là **primitive** (chỉ con số, không có method). {{Integer}} là **wrapper**: một object chứa con số đó. **Autoboxing** là compiler tự bọc {{int}} thành {{Integer}}; **unboxing** là tự gọi {{intValue()}} để lấy ngược {{int}}. Dòng {{int a = count.get("cart");}} được biên dịch thành {{int a = count.get("cart").intValue();}} — đó là chỗ nguy hiểm: nếu giá trị lấy về là {{null}} thì {{null.intValue()}} ném {{NullPointerException}}.

### Vì sao đúng
- {{count.put("cart", null)}} tạo một entry **hợp lệ**: key "cart" có tồn tại, chỉ value là {{null}}.
- {{count.get("cart")}} → {{null}}; unboxing {{null}} → NPE ngay dòng 1, nên {{println}} không kịp chạy, không in gì.
- {{getOrDefault("views", 0)}} không chạy tới vì chương trình đã chết ở dòng 1; bản thân nó an toàn vì key "views" **không có** trong map → trả {{0}}.
- Bẫy hay bị hỏi thêm: đổi thành {{int b = count.getOrDefault("cart", 0);}} thì **vẫn NPE**. Theo đặc tả, default chỉ được dùng khi map **không chứa key**; ở đây key có chứa, value là {{null}} nên {{getOrDefault}} trả về {{null}}.

### Vì sao các phương án còn lại sai
- **in "null 0"**: {{System.out.println(count.get("cart"))}} đúng là in "null" (không có unboxing vì nhận {{Object}}), nhưng ở đây giá trị bị ép sang {{int}} ngay khi gán.
- **in "0 0"**: Java không quy ước {{null}} thành 0; chỉ C/C++ con trỏ mới "coi 0 là không có gì".
- **Không biên dịch được**: gán {{Integer}} cho {{int}} hoàn toàn hợp lệ từ Java 5.

> Senior tip: lỗi này nổi tiếng vì stack trace trỏ vào code nghiệp vụ chứ không phải chỗ đọc DB — ví dụ cột {{click_count}} nullable đổ vào {{Map<String,Integer>}} rồi gán cho {{int}}, hoặc {{Integer}} trong DTO bị null sau một lần serialize/migrate. Cách sống chung: giữ kiểu {{Integer}} rồi kiểm tra null tường minh, hoặc dùng {{Objects.requireNonNullElse(v, 0)}}; với bộ đếm thì {{map.merge(k, 1, Integer::sum)}} (key chưa có sẽ được gắn value mới, không bao giờ là null). Quy ước team nên là: **không bao giờ** put null vào map đếm.`
}, 

{
  id: 'qz-core-024', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì? ({{MILLIS}} là biến, không phải hằng)
~~~java
int MILLIS = 1000;
long ttlMillis = 30 * 24 * 60 * 60 * MILLIS;   // mong đợi: 30 ngày tính bằng ms
System.out.println(ttlMillis);
~~~`,
  options: [
    `2592000000`,
    `0, vì giá trị vượt quá giới hạn nên bị coi như không hợp lệ`,
    `Lỗi biên dịch vì biểu thức vượt quá phạm vi của int`,
    `-1702967296`
  ],
  answer: 3,
  explain: `**Đáp án đúng: -1702967296.**

### Chỗ cần hiểu: kiểu của biểu thức, không phải kiểu của biến nhận
Tất cả toán hạng ({{30}}, {{24}}, {{60}}, {{MILLIS}}) đều là {{int}}, nên **toàn bộ phép tính chạy bằng {{int}}**. Việc gán kết quả cho {{long}} chỉ là **widening sau khi phép tính đã xong** — nó không mở rộng phạm vi trung gian.
{{int}} dùng 32 bit theo **two's complement**, giá trị tối đa là 2.147.483.647. Kết quả đúng của 30*24*60*60*1000 là 2.592.000.000 > mức đó → số **quanh vòng (wrap)**: 2.592.000.000 − 2^32 = **−1.702.967.296**. Java định nghĩa rõ hành vi này (không phải undefined behaviour như C/C++), và **không có exception nào** được ném.

~~~text
2.592.000.000 (toán học)  >  2.147.483.647 (Integer.MAX_VALUE)
wrap: 2.592.000.000 - 4.294.967.296 = -1.702.967.296   -> vừa khít vào int
~~~

### Cách viết đúng
- Đưa chữ {{L}} vào toán hạng **đầu tiên**: {{long ttl = 30L * 24 * 60 * 60 * 1000;}} (từ đây mọi phép tính đều là {{long}}).
- Dùng API có sẵn đơn vị: {{TimeUnit.DAYS.toMillis(30)}} hoặc {{Duration.ofDays(30).toMillis()}} — các method này tính bằng {{long}} và có kiểm tra tràn.
- Muốn lỗi "nổ" ngay khi tràn (để test bắt được): {{Math.multiplyExact(a, b)}} ném {{ArithmeticException}}.

### Vì sao các phương án còn lại sai
- **2592000000**: chỉ đúng nếu phép nhân chạy bằng {{long}}; ở đây {{long}} chỉ xuất hiện ở chỗ gán.
- **0**: Java không "bão hoà" (saturate) và không có giá trị sentinel cho tràn số.
- **Lỗi biên dịch**: javac không đánh giá tràn số của biểu thức chạy bằng biến; đây là lỗi **logic**, âm thầm chạy được.

> Senior tip: bug thật của kiểu này thường có dạng TTL/hạn dùng: hết hạn tính ra **âm** nên mọi entry cache bị coi là hết hạn ngay (miss 100%, DB bị dồn tải) hoặc token OAuth "hết hạn năm 1970". Dấu hiệu nhận biết: log có {{expiresAt}} nhỏ hơn {{now}} một cách vô lý. Trong CI nên bật ErrorProne {{IntegerDivisionInfiniteLoop}}/{{BadShiftValues}} và Sonar rule "Make sure this value fits into the type"; đồng thời thêm một test tính bằng {{Duration}} rồi so sánh với giá trị mong đợi.`
},

// ===================== collections =====================
{
  id: 'qz-collections-021', topic: 'collections', level: 'senior',
  q: `Cache phụ trợ tra theo **instance object**: mỗi request tạo một {{Token}} mới, app ghi {{static final Map<Token, String> META = new HashMap<>();}} rồi {{META.put(token, meta)}}. Chỉ có đường thông mới gọi {{META.remove(token)}}; đường lỗi (exception) thì quên. Sau 6 giờ, heap dump cho thấy hàng triệu {{Token}} không ai dùng nhưng vẫn sống. Yêu cầu: entry phải **tự biến mất** khi object key không còn được tham chiếu ở nơi khác. Lựa chọn nào trong JDK đáp ứng yêu cầu này?`,
  options: [
    `IdentityHashMap, vì cache tra theo đúng instance nên so sánh bằng == là hợp lý`,
    `WeakHashMap, vì key được giữ bằng weak reference nên entry tự rơi khi key chỉ còn cache tham chiếu tới`,
    `ConcurrentHashMap, vì nó tự dọn những entry "yếu" theo mỗi chu kỳ GC`,
    `Collections.synchronizedMap(new HashMap<>()), vì đồng bộ hoá giúp GC nhận biết entry không còn dùng`
  ],
  answer: 1,
  explain: `**Đáp án đúng: {{WeakHashMap}}.**

### Ba loại reference trong JDK (nền tảng để hiểu câu này)
- **Strong reference** — kiểu mặc thường: {{Map<Token, String>}} giữ key bằng strong reference thì GC **không được phép** thu hồi, dù code nghiệp vụ đã "quên" object đó. Đây chính là leak trong tình huống trên.
- **SoftReference** — chỉ bị dọn khi JVM sắp hết bộ nhớ; hợp với cache dung lượng lớn muốn "tự co" (nhưng gây GC liên tục, xem câu hỏi về cache 2 GB {{SoftReference}}).
- **WeakReference** — bị dọn **ngay khi** không còn strong reference nào khác trỏ tới object.
- **PhantomReference** — dùng để biết object đã bị thu hồi, phục vụ giải phóng bộ nhớ native.

### Vì sao {{WeakHashMap}} đúng
{{WeakHashMap}} bọc mỗi key trong một {{WeakReference}} và nhận thông báo từ {{ReferenceQueue}} khi key bị GC, rồi loại entry tương ứng. Kết quả: cache không giữ chân object nữa — key "sống" bao lâu nghiệp vụ còn dùng nó.
Hai giới hạn phải nói được khi phỏng vấn:
1. Việc dọn **lười (lazy)**: entry chỉ được gỡ khi bạn thao tác trên map ({{get}}/{{put}}/{{size}}). Không có thread GC chủ động dọn, nên "heap chết" có thể tồn tại tới lần access kế tiếp.
2. **Value không được tham chiếu ngược lại key** (Javadoc cảnh báo rõ): nếu {{String meta}} / object value giữ reference tới {{Token}}, key luôn còn một đường strong reachable qua entry → entry không bao giờ bị dọn.
3. Nó **không thread-safe** và **không có bound** về dung lượng.

### Vì sao các phương án còn lại sai
- **{{IdentityHashMap}}**: khác ở chỗ dùng {{==}} thay vì {{equals}} cho key, nhưng vẫn giữ key bằng **strong reference** → leak y nguyên.
- **{{ConcurrentHashMap}}**: mạnh về đồng thời, không có khái niệm "weak entry"; muốn cache weak/expire phải dùng Caffeine ({{weakKeys()}}, {{expireAfterAccess()}}).
- **{{synchronizedMap}}**: từ khoá {{synchronized}} chỉ chống race, không ảnh hưởng reachability của GC.

> Senior tip: trong service thật, ưu tiên **Caffeine** (bound số entry + TTL + stats + {{weakKeys}}/{{weakValues}}) hơn {{WeakHashMap}}, vì {{WeakHashMap}} cho bạn đúng một cơ chế "không giữ object" còn dung lượng và hit-rate thì không kiểm soát được — và vì cleanup lazy nên {{size()}} của nó chỉ là con số ước lượng tại thời điểm gọi. Nếu vẫn muốn ở lại JDK: để cache là **instance field** có {{clear()}} theo vòng đời, đừng là {{static}}.`
},
{
  id: 'qz-collections-022', topic: 'collections', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
Map<String, Integer> hits = new HashMap<>();
hits.put("home", 1);
hits.merge("home", 5, Integer::sum);
hits.merge("cart", 3, Integer::sum);
hits.merge("home", 7, (oldValue, newValue) -> null);
System.out.println(hits);
~~~`,
  options: [
    `{home=6, cart=3}`,
    `{home=13, cart=3}`,
    `{cart=3}`,
    `{cart=3, home=0}`
  ],
  answer: 2,
  explain: `**Đáp án đúng: {{cart=3}}.**

### {{Map.merge}} làm gì (phần nhiều người dùng thiếu)
{{merge(key, newValue, remappingFunction)}} có ba nhánh xác định theo trạng thái của key:
1. Key **chưa tồn tại** (hoặc value hiện là {{null}}): gắn thẳng {{newValue}}; **hàm remapping không được gọi**.
2. Key **đã có value khác null**: gọi {{remappingFunction.apply(giaTriCu, newValue)}} rồi gán kết quả.
3. Kết quả của hàm remapping là {{null}}: key bị **xoá khỏi map** — đây là hành vi được đặc tả, không phải tác dụng phụ.
{{newValue}} không được là {{null}} (nếu có, {{merge}} ném {{NullPointerException}}).

### Bấm từng dòng
- {{put("home", 1)}} → {{home=1}}.
- {{merge("home", 5, Integer::sum)}}: key đã có → {{1 + 5}} = 6 → {{home=6}}.
- {{merge("cart", 3, Integer::sum)}}: key chưa có → gắn 3, hàm không chạy → {{cart=3}}.
- {{merge("home", 7, (o, n) -> null)}}: hàm trả {{null}} → **xoá home**.
Còn đúng một entry nên kết quả in ra không phụ thuộc thứ tự duyệt của {{HashMap}}.

### Vì sao các phương án còn lại sai
- **{{home=6, cart=3}}**: dừng ở bước 2, quên rằng hàm remapping trả {{null}} ở bước cuối.
- **{{home=13, cart=3}}**: coi merge như "cộng dồn vô điều kiện" (1+5+7) và không biết gì về nhánh 3.
- **{{cart=3, home=0}}**: tưởng trả {{null}} nghĩa là gán 0; merge **gỡ** entry chứ không chèn 0.

> Senior tip: bộ đếm an toàn-đồng-thời gọn nhất là {{hits.merge(path, 1, Integer::sum)}}; với {{ConcurrentHashMap}} thao tác này atomic theo key, trong khi {{map.put(k, map.get(k) + 1)}} là read-modify-write và mất update khi có hai thread cùng tăng. Ở chiều ngược lại, nhánh 3 là một cái bẫy: lambda điều kiện trả {{null}} sẽ **xoá bản ghi** chứ không "giữ nguyên", nên nếu chỉ muốn xoá hãy gọi {{remove}} tường minh và đọc code review thật kỹ những {{merge}} có lambda phức tạp.`
},
{
  id: 'qz-collections-023', topic: 'collections', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
Comparator<Integer> ascending = (a, b) -> a - b;
Integer[] ids = { Integer.MAX_VALUE, -1 };
System.out.println(ascending.compare(ids[0], ids[1]) < 0);
~~~`,
  options: [
    `true: comparator khẳng định 2147483647 nhỏ hơn -1, nghĩa là mọi danh sách sắp bằng nó đều có thể sai thứ tự`,
    `false: vì a - b luôn cho hiệu đúng với số nguyên`,
    `Lỗi biên dịch: không được dùng dấu trừ trên hai Integer`,
    `Ném ArithmeticException vì phép trừ vượt phạm vi int`
  ],
  answer: 0,
  explain: `**Đáp án đúng: {{true}} — comparator nói sai.**

### Hợp đồng của Comparator
{{compare(a, b)}} phải trả **số âm** nếu a đứng trước b, **0** nếu ngang, **số dương** nếu a đứng sau. Người viết hay "tối ưu" thành {{a - b}} vì nghĩ hiệu mang đúng dấu.

### Chỗ hỏng: {{int}} tràn số, và Java wrap im lặng
{{Integer.MAX_VALUE - (-1)}} về toán học là 2.147.483.648, lớn hơn {{Integer.MAX_VALUE}} (2.147.483.647). {{int}} có 32 bit nên kết quả **quanh vòng** thành {{Integer.MIN_VALUE}} (-2.147.483.648), tức một số **âm**. Do đó {{compare(MAX, -1) < 0}} là {{true}}: comparator tuyên bố số dương lớn nhất nhỏ hơn -1.
{{a - b}} cũng hợp lệ về cú pháp vì {{Integer}} được **unboxing** thành {{int}} trước khi trừ — không lỗi biên dịch, không exception: Java định nghĩa tràn số là wrap, chỉ {{Math.subtractExact}} mới ném {{ArithmeticException}}.

### Hệ quả thực tế
- {{Arrays.sort}}/{{List.sort}} với comparator "nói dối" trả về danh sách **trông có vẻ** được sắp nhưng sai ở các cặp giá trị xa nhau; kiểu bug này lộ ra rất chậm vì dữ liệu test nhỏ không đủ để tràn số.
- TimSort kiểm tra tính bắc cầu và có thể ném {{IllegalStateException: Comparison method violates its general contract!}} với comparator không nhất quán.
- {{TreeMap}}/{{TreeSet}} dựa hoàn toàn vào comparator, nên phần tử có thể bị đặt sai nhánh, {{get}}/{{contains}} trả về sai.

### Cách viết đúng
{{Integer.compare(a, b)}} (so sánh bằng phép quan hệ, không trừ), hoặc {{Comparator.<Integer>naturalOrder()}}, hoặc dạng field: {{Comparator.comparingInt(Order::getQuantity)}}. Với khoảng cách/epoch millis dùng {{Long.compare}}.

> Senior tip: đây là lỗi kinh điển trong code review; luôn soi {{-}}/{{+}} trong lambda comparator, đặc biệt khi so sánh {{timestamp}}, {{id}}, {{amount}} (giá trị lớn). Test nên có cặp cố cực: {{Integer.MAX_VALUE}} với {{-1}}, {{Long.MIN_VALUE}} với {{1}}. Effective Java (Item 14) nêu đúng điều này: "tránh dùng phép trừ cho comparator".`
},
{
  id: 'qz-collections-024', topic: 'collections', level: 'senior', multi: true,
  q: `Service đẩy audit event vào {{ArrayBlockingQueue}} dung lượng 10.000 (đang **đầy**). Producer chạy trên thread xử lý HTTP và **không được phép** block quá 200 ms. Những phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    `offer(e) khi hàng đợi đầy sẽ chờ đến khi có chỗ trống rồi mới trả về true`,
    `add(e) khi hàng đợi đầy sẽ trả về false, giống hệt offer(e)`,
    `put(e) sẽ block thread cho tới khi có chỗ, và thread đó có thể bị interrupt khi đang chờ`,
    `poll() khi hàng đợi rỗng ném NoSuchElementException`,
    `offer(e, 200, TimeUnit.MILLISECONDS) trả về false nếu sau 200 ms vẫn không có chỗ, không ném exception`
  ],
  answer: [2, 4],
  explain: `**Đáp án đúng: {{put}} block (và interrupt được); phiên bản {{offer}} có timeout trả {{false}} khi hết giờ.**

### {{BlockingQueue}} là gì
Là {{Queue}} mà các thao tác có **ngữ nghĩa chờ**: đầu sản xuất và đầu tiêu dùng không cần tự polling hay tự khoá. {{ArrayBlockingQueue}} là vòng đệm bounded (dung lượng cố định lúc tạo), dùng một lock chung cho head và tail.

### Bảng hành vi phải nhớ (cột "khi đầy" / "khi rỗng")
~~~text
add(e)        : ném IllegalStateException khi đầy        |  element()  ném NoSuchElementException khi rỗng
offer(e)      : trả false ngay khi đầy (không chờ)        |  peek()     trả null khi rỗng
offer(e,t,u)  : chờ tối đa t, trả false nếu quá hạn        |  poll()     trả null khi rỗng
put(e)        : chờ vô hạn tới khi có chỗ (Interruptible) |  take()     chờ vô hạn tới khi có phần tử (Interruptible)
~~~

### Vì sao hai phát biểu đúng
- {{put}}: đây là **backpressure** thật sự — thread sản xuất đứng tới khi consumer giải phóng chỗ; vì nó chờ trên {{Condition}} nên {{Thread.interrupt()}} đánh thức và ném {{InterruptedException}}.
- {{offer(e, 200, MILLISECONDS)}}: chờ có giới hạn rồi **báo cáo bằng giá trị trả về**, không ném exception — đúng ràng buộc "không block quá 200 ms" của đề bài (thực tế nếu muốn chắc chắn ≤200 ms kể cả khi đã chờ trước đó, dùng {{offer(e)}} không chờ rồi tự xử lý khi {{false}}).

### Vì sao các phát biểu còn lại sai
- **{{offer}} chờ rồi trả true**: {{offer(e)}} một tham số **không bao giờ chờ**; phiên bản có timeout mới chờ.
- **{{add}} trả false**: {{add}} kế thừa hợp đồng {{Collection.add}} "luôn thành công" nên khi đầy nó **ném** {{IllegalStateException}} — lỗi này thường nổ ở production chứ không im lặng.
- **{{poll}} ném exception**: đó là {{remove()}}; {{poll}} được thiết kế để trả {{null}}, và vì {{null}} bị cấm trong {{BlockingQueue}} nên {{null}} luôn nghĩa là "hết hàng đợi".

> Senior tip: hãy chọn policy khi đầy một cách có ý thức và **đo** nó: {{offer}} + counter "dropped events" (mất dữ liệu nhưng giữ latency), spill ra đĩa/DB, hoặc {{CallerRunsPolicy}} khi dùng qua executor (tự nhiên producer chạy luôn task — backpressure mềm). Đừng {{put}} vô hạn trên thread HTTP: một consumer chậm (Kafka lag, DB treo) sẽ biến thành toàn bộ request pool nằm chờ, triệu chứng là throughput về 0 mà CPU thấp và thread dump toàn WAITING trên {{Condition}}.`
},

// ===================== modern =====================
{
  id: 'qz-modern-021', topic: 'modern', level: 'senior',
  q: `Dữ liệu đọc từ file của khách hàng có khoảng trắng kiểu Unicode ở đầu dòng ({{\\u3000}} — IDEOGRAPHIC SPACE). Đoạn code sau in ra gì?
~~~java
String raw = "\\u3000\\torder-42  ";
boolean same = raw.trim().equals(raw.strip());
System.out.println(same + " | " + raw.trim().length() + " | " + raw.strip().length());
~~~`,
  options: [
    `true | 8 | 8`,
    `false | 11 | 8`,
    `false | 10 | 8`,
    `false | 10 | 11`
  ],
  answer: 2,
  explain: `**Đáp án đúng: {{false | 10 | 8}}.**

### Hai API, hai định nghĩa "khoảng trắng"
- {{trim()}} (Java 1): cắt ký tự ở hai đầu miễn là mã của nó **{{<= U+0020}}**. tức chỉ {{space}}, {{\\t}}, {{\\n}}, {{\\r}} và control char ASCII. Gặp {{\\u3000}} (mã 12288) là nó **dừng lại ngay**.
- {{strip()}} (Java 11): cắt theo **{{Character.isWhitespace(codePoint)}}**, tức mở rộng cho khoảng trắng Unicode ({{\\u3000}}, {{\\u2003 EM SPACE}}…). {{isBlank()}} cũng dùng đúng định nghĩa này: một chuỗi chỉ chứa {{\\u3000}} thì {{isEmpty()}} là {{false}} nhưng {{isBlank()}} là {{true}}.
- {{String}} trong Java là mảng **code unit UTF-16**, nên {{\\u3000}} (nằm trong BMP) tính là **1** ký tự; chỉ ký tự ngoài BMP (emoji) mới tính 2.

### Đếm để loại phương án sai
{{raw}} có 12 code unit: {{\\u3000}}, {{\\t}}, {{"order-42"}} (8), 2 {{space}}.
- {{trim()}}: ký tự đầu là {{\\u3000}} → không cắt được gì ở đầu; 2 {{space}} cuối bị cắt → còn {{\\u3000\\torder-42}} = **10**.
- {{strip()}}: cắt {{\\u3000}} và {{\\t}} ở đầu, 2 {{space}} ở cuối → còn {{"order-42"}} = **8**.
- Hai kết quả khác nhau → {{equals}} = {{false}}.

### Vì sao các phương án còn lại sai
- **{{true | 8 | 8}}**: gán cho {{trim}} khả năng Unicode của {{strip}} — đây là nhầm phổ biến nhất vì "hai cái cùng tên ý nghĩa".
- **{{false | 11 | 8}}**: tính {{\\u3000\\t}} là 3 code unit hoặc tưởng 2 {{space}} cuối vẫn còn.
- **{{false | 10 | 11}}**: tưởng {{strip}} chỉ cắt {{space}} ASCII, không cắt {{\\t}}.

> Senior tip: bẫy thật sự còn khó hơn một bậc: {{\\u00A0}} (NBSP — ký tự Excel/Word/Google Docs hay chèn) **không** phải whitespace theo {{Character.isWhitespace}}, nên **cả {{trim}} lẫn {{strip}} đều bỏ qua** — chuỗi in ra trông y hệt mà {{equals}}/{{HashMap.get}} không khớp. Cách chuẩn hoá dữ liệu đầu vào:

~~~java
String normalize(String v) {
    String s = v.replace('\\u00A0', ' ').strip();   // đổi NBSP thành space ASCII trước rồi mới cắt
    return Normalizer.normalize(s, Normalizer.Form.NFC);  // đồng nhất tổ hợp dấu (á kiểu NFC vs NFD)
}
~~~

Khi điều tra loại bug này, đừng in chuỗi — hãy in {{s.codePoints()}} để thấy mã thật của từng ký tự.`
},
{
  id: 'qz-modern-022', topic: 'modern', level: 'mid',
  q: `Đoạn code sau in ra gì? (Java 17)
~~~java
String query = """
    SELECT *
    FROM orders
    """;
System.out.print(query.length());
~~~`,
  options: [
    `20`,
    `21`,
    `25`,
    `29`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 21.**

### Text block được biên dịch thành chuỗi thế nào (ba quy tắc đủ để tự tính)
Text block (chính thức từ Java 15) cho phép viết chuỗi nhiều dòng bằng **ba dấu nháy kép** liên tiếp, không cần nối chuỗi thủ công. javac áp ba bước biến đổi **trên source**:
1. Sau {{"""}} mở đầu chỉ được có khoảng trắng rồi xuống dòng; dấu xuống dòng đó **không** đi vào chuỗi.
2. **Incidental indentation**: JVM đo số ký tự thụt đầu của *từng dòng nội dung* **và của dòng chứa {{"""}} đóng**, lấy **min**, rồi cắt bỏ đúng bấy nhiêu ký tự ở đầu mọi dòng. Ở đây cả ba dòng đều thụt 4 → mỗi dòng mất 4 space.
3. **Mỗi dòng nội dung giữ lại dấu xuống dòng của nó** — kể cả dòng cuối: vì {{"""}} đóng nằm trên một dòng riêng nên ngay trước nó có một xuống dòng, và xuống dòng đó **được tính vào chuỗi**.

### Cộng lại
~~~text
SELECT *        ->  8 ký tự
xuống dòng      ->  1
FROM orders     -> 11 ký tự
xuống dòng      ->  1
tổng            -> 21
~~~

### Vì sao các phương án còn lại sai
- **20**: quên mất xuống dòng trước {{"""}} đóng. Kết quả này đúng nếu bạn đặt {{"""}} đóng ngay cuối dòng {{FROM orders}}, hoặc kết thúc dòng cuối bằng {{\\}} (escape nối dòng).
- **25**: chỉ cắt được indentation của một dòng (12 + 1 + 11 + 1).
- **29**: không cắt indentation chút nào: dòng 1 dài 12, dòng 2 dài 15, cộng hai xuống dòng.

> Senior tip: hai thứ hay dùng kèm: {{stripTrailing()}} (Java 15) cắt toàn bộ khoảng trắng cuối chuỗi khi bạn không muốn xuống dòng thừa, và {{formatted(args)}} để tham số hoá template. Muốn **giữ** một dấu cách cuối dòng thì thêm {{\\s}} trước xuống dòng, vì trailing space mặc định bị loại. Với SQL trong text block: luôn giữ placeholder {{?}} và truyền giá trị qua {{PreparedStatement}}, tuyệt đối không nội suy biến người dùng vào chuỗi — text block không làm SQL injection khó hơn chút nào.`
},
{
  id: 'qz-modern-023', topic: 'modern', level: 'senior', multi: true,
  q: `{{keyword}} có thể là {{null}} (user không nhập ô tìm kiếm). Những dòng nào **không** ném exception lúc chạy? (Chọn 3)
~~~java
String keyword = request.param("q");            // có thể null

Optional<String> a = Optional.ofNullable(keyword);
Optional<String> b = Optional.of(keyword);
int len1 = keyword.length();
Optional<String> c = Optional.ofNullable(keyword).map(String::trim);
boolean has = Objects.nonNull(keyword);
~~~`,
  options: [
    `Dòng gán a hợp lệ: ofNullable được thiết kế để nhận null`,
    `Dòng gán b hợp lệ: Optional sẽ tự chứa giá trị rỗng khi keyword null`,
    `Dòng gán c không ném exception vì map chỉ chạy khi có giá trị`,
    `Dòng len1 không ném exception vì length() tồn tại trên mọi String`,
    `Dòng has không ném exception`
  ],
  answer: [0, 2, 4],
  explain: `**Đáp án đúng: {{a}}, {{c}} và {{has}} — ba dòng dùng {{ofNullable}}, {{map}} trên Optional rỗng, và {{Objects.nonNull}}.**

### Optional tồn tại để làm gì
{{Optional<T>}} là wrapper nói "kết quả có thể **không có**", buộc caller xử lý thiếu thay vì nhận {{null}}. Nó chỉ có hai trạng thái: chứa giá trị **khác null**, hoặc rỗng.

### Vì sao ba dòng an toàn
- {{Optional.ofNullable(keyword)}}: đây chính là API dành cho giá trị có thể {{null}}; {{null}} → {{Optional.empty()}}.
- {{Optional.ofNullable(keyword).map(String::trim)}}: trên Optional **rỗng**, {{map}}/{{filter}}/{{ifPresent}} là no-op — hàm bên trong **không được gọi**, nên {{String::trim}} không bao giờ chạy trên {{null}}. Đây là "lazy" theo nghĩa pipeline: chỉ phần present mới bị tác động.
- {{Objects.nonNull(keyword)}}: một static method nhận {{Object}}, chỉ so sánh với {{null}} — không dereference gì cả.

### Vì sao hai dòng ném exception
- {{Optional.of(null)}} ném **{{NullPointerException}} ngay tại dòng tạo Optional** (hợp đồng {{Objects.requireNonNull}}). Ý "Optional sẽ tự chứa giá trị rỗng" là sai: nó **không có** trạng thái "chứa null". Bẫy ở đây là exception xảy ra **lúc build**, không phải lúc bạn gọi {{get()}}/{{isPresent()}}, nên stack trace trông như "code null-check lại NPE".
- {{keyword.length()}} là dereference trực tiếp trên {{null}} → {{NullPointerException}}.

> Senior tip: ở ranh giới hệ thống (HTTP param, cột nullable, kết quả RPC) hãy đổi {{null}} thành {{Optional}} **một lần** rồi làm việc với {{Optional}}: {{Optional.ofNullable(v).map(...).orElse("")}} hoặc {{.orElseThrow(() -> new BadRequestException("thiếu q"))}}. Tránh ba anti-pattern: {{Optional.of}} với giá trị có thể null; {{Optional}} làm **tham số method** hoặc **field entity** (không {{Serializable}}, tốn object, không dùng được với JPA/DTO phổ biến); và {{ifPresent(x -> ...)}} rồi {{else throw}} — viết {{ifPresentOrElse}} hoặc {{orElseThrow}} rõ ràng hơn. {{Objects.requireNonNullElse(keyword, "")}} cũng là lựa chọn ngắn gọn khi bạn không cần Optional.`
},
{
  id: 'qz-modern-024', topic: 'modern', level: 'senior',
  q: `Đoạn code sau in ra gì? (Java 21)
~~~java
Stream.iterate(1, x -> x < 8, x -> x * 2)
      .forEach(x -> System.out.print(x + " "));
~~~`,
  options: [
    `1 2 4 8 (mỗi phần tử được phát ra rồi mới kiểm tra điều kiện)`,
    `2 4 (seed bị đưa qua next trước khi phát)`,
    `In vô hạn: 1 2 4 8 16 32 ... vì iterate luôn tạo stream vô hạn`,
    `1 2 4 (mỗi số kèm một dấu cách, nên có dấu cách ở cuối)`
  ],
  answer: 3,
  explain: `**Đáp án đúng: {{1 2 4}} (kèm dấu cách cuối).**

### Ba tham số của {{Stream.iterate}} nghĩa là gì
Overload {{iterate(seed, hasNext, next)}} được thêm trong **Java 9**; bản Java 8 chỉ có {{iterate(seed, f)}} và luôn tạo stream **vô hạn** (buộc phải {{limit(n)}}). Hợp đồng của bản ba tham số: {{seed}} được **kiểm tra điều kiện trước**, nếu đạt thì phát; sau đó {{next}} sinh giá trị mới, giá trị mới lại được kiểm tra rồi mới phát — lặp cho đến khi điều kiện trả {{false}}.

### Bấm từng bước
~~~text
x = 1 : hasNext(1) = 1 < 8  -> true   -> phát 1
x = 2 : hasNext(2)          -> true   -> phát 2
x = 4 : hasNext(4)          -> true   -> phát 4
x = 8 : hasNext(8) = 8 < 8  -> false  -> KHÔNG phát, dừng
~~~
Vì {{forEach}} in {{x + " "}} nên kết quả thật là "{{1 2 4 }}" — có một dấu cách cuối, chi tiết hay bị hỏi để kiểm tra bạn có đọc kỹ không.

### Vì sao các phương án còn lại sai
- **{{1 2 4 8}}**: tưởng điều kiện chạy **sau khi** phát (dạng {{do ... while}}); ở đây nó chạy trước, nên 8 bị loại.
- **{{2 4}}**: {{seed}} không bị "ăn"; nó là phần tử đầu tiên được xét.
- **In vô hạn**: chỉ đúng với overload hai tham số; ở đây {{hasNext}} là trần dừng.

> Senior tip: {{hasNext}} không được bảo đảm sẽ bao giờ trả {{false}}. Ví dụ {{Stream.iterate(0L, x -> x != 100L, x -> x + 3L)}} nhảy 0, 3, 6... và **không bao giờ** chạm 100, nên stream chạy vĩnh viễn; các điều kiện kiểu "{{!=}}" hoặc dựa trên tràn số là nguồn treo production khó hiểu. An toàn: luôn thêm {{limit(n)}} như một "cầu dao", hoặc dùng {{IntStream.range}}/{{IntStream.rangeClosed}} khi biết trước số lượng. {{iterate}} cũng **không song song hoá tốt** (mỗi phần tử phụ thuộc phần tử trước, spliterator không ước lượng được kích thước để chia đoạn); cần {{parallel}} thì chuyển sang {{range}}/{{generate}}.`
},

// ===================== concurrency =====================
{
  id: 'qz-concurrency-021', topic: 'concurrency', level: 'senior',
  q: `Ứng dụng khởi động 3 adapter song song rồi phải chờ cả 3 sẵn sàng mới nhận traffic. Một adapter thiếu cấu hình nên {{connect()}} ném exception. Điều gì xảy ra?
~~~java
CountDownLatch ready = new CountDownLatch(3);
for (Adapter a : adapters) {
    pool.submit(() -> {
        try {
            a.connect();                 // ném IllegalStateException
            ready.countDown();
        } catch (Exception e) {
            log.error("adapter fail", e);
        }
    });
}
ready.await();
markReady();
~~~
`,
  options: [
    `markReady() chạy sớm hơn dự kiến, vì await() chỉ cần count giảm được 1 là trả về`,
    `pool tự chuyển exception sang main thread nên await() bị hủy theo`,
    `await() chờ 60 giây rồi trả về, vì mọi latch đều có timeout mặc định`,
    `await() treo vĩnh viễn: adapter lỗi không countDown nên count dừng ở 1 và không bao giờ về 0`
  ],
  answer: 3,
  explain: `**Đáp án đúng: await() treo vĩnh viễn vì count không bao giờ về 0.**

### CountDownLatch hoạt động thế nào
Latch là một bộ đếm **chỉ giảm**: {{countDown()}} trừ 1, {{await()}} chặn cho tới khi count về 0 rồi đánh thức mọi thread đang chờ. Count không tăng lại được nên latch dùng **một lần**. Câu hỏi duy nhất nó trả lời là "đã đủ N sự kiện chưa?".

### Bấm từng bước
~~~text
count = 3
adapter A ok  -> countDown -> 2
adapter B ok  -> countDown -> 1
adapter C     -> connect() ném exception -> vào catch, log, KHÔNG countDown -> count vẫn 1
main          -> await(): count != 0 -> park, không có ai đánh thức -> treo vĩnh viễn
~~~
Bug nằm ở chỗ {{countDown()}} đặt **trong try, sau câu có thể ném exception**. Nó phải chạy trên **mọi đường ra** của task:
~~~java
try { a.connect(); }
catch (Exception e) { log.error("adapter fail", e); }
finally { ready.countDown(); }   // kể cả khi throw, kể cả khi return sớm
~~~

### Vì sao các phương án còn lại sai
- **await trả về khi count giảm 1**: nhầm sang {{Semaphore}}/{{CyclicBarrier}}; {{await()}} chỉ thoát khi count **bằng 0**.
- **pool chuyển exception cho main**: {{submit()}} bọc exception vào {{Future}}; nếu không ai gọi {{future.get()}} thì exception **không bao giờ lộ ra** — đây là cái bẫy thứ hai của đoạn code (lỗi bị nuốt, chỉ còn dòng log).
- **Có timeout mặc định**: {{await()}} không tham số chờ vô hạn; muốn có trần phải gọi {{await(10, TimeUnit.SECONDS)}} rồi kiểm tra {{ready.getCount()}} và fail-fast.

> Senior tip: hai quy tắc: (1) {{countDown()}} luôn nằm trong {{finally}}; (2) code khởi động không được có {{await()}} nào thiếu timeout — main thread treo làm app mãi không {{markReady()}}, readiness probe trên Kubernetes báo đỏ vĩnh viễn mà process vẫn "sống" nên không ai restart. Dấu hiệu khi debug: thread dump cho thấy main ở trạng thái WAITING trong {{CountDownLatch$Sync}}. Với bài toán "khởi động N thành phần", {{CompletableFuture.allOf(...)}} hoặc {{invokeAll(...)}} tốt hơn latch vì lấy được exception của **từng** task để báo lỗi cấu hình ngay lúc boot.`
},
{
  id: 'qz-concurrency-022', topic: 'concurrency', level: 'lead',
  q: `Job chạy mỗi 60 giây để dọn đơn hàng quá hạn. Lúc 03:00 DB trượt kết nối một lần và {{findExpired()}} ném exception; từ đó job **không bao giờ chạy nữa** và scheduler cũng không log gì. Vì sao?
~~~java
ScheduledExecutorService ses = Executors.newSingleThreadScheduledExecutor();
ScheduledFuture<?> sf = ses.scheduleAtFixedRate(
    () -> orders.findExpired().forEach(o -> rebuild(o)),
    0, 60, TimeUnit.SECONDS);
~~~
`,
  options: [
    `Chỉ lần chạy đó hỏng; các lần sau vẫn được lên lịch bình thường vì period vẫn còn hiệu lực`,
    `Task bị gỡ khỏi lịch vĩnh viễn: mọi lần chạy sau một lần exception thoát ra đều bị hủy, còn exception nằm im trong ScheduledFuture`,
    `Worker thread đã chết nên toàn bộ executor bị vô hiệu; mọi task khác cũng submit thất bại`,
    `JDK tự retry task lỗi 3 lần theo backoff rồi mới hủy lịch`
  ],
  answer: 1,
  explain: `**Đáp án đúng: exception làm task bị gỡ khỏi lịch vĩnh viễn, và không ai đọc exception nên im lặng.**

### Cơ chế
Javadoc của {{ScheduledExecutorService}} nói thẳng: "If any execution of the task encounters an uncaught exception, **subsequent executions are suppressed**". Nghĩa là:
1. Exception thoát ra khỏi {{Runnable}} → {{ScheduledFuture}} được hoàn thành ở trạng thái **exceptionally**.
2. Task định kỳ bị loại khỏi hàng đợi lịch của executor — không có lần chạy thứ hai, vô điều kiện.
3. Exception không in ra đâu cả vì nó được **cất vào Future**. Muốn xem phải gọi {{sf.get()}} (ném {{ExecutionException}}); nếu không gọi thì nó nằm im tới khi GC.
4. {{UncaughtExceptionHandler}} của thread cũng **không** chạy, vì exception đã bị executor bắt lại chứ không truyền tới {{Thread}}.

### Sửa
Bọc **cả** thân task trong try/catch {{Throwable}} để không gì thoát ra ngoài:
~~~java
ses.scheduleAtFixedRate(() -> {
    try { rebuildExpiredOrders(); }
    catch (Throwable t) {                 // Throwable, không phải Exception
        log.error("job failed", t);       // Error như NoClassDefFoundError cũng bị nuốt
        metrics.increment("jobs.expired_rebuild.failures");
    }
}, 0, 60, TimeUnit.SECONDS);
~~~
Có thể biến nó thành wrapper dùng chung cho mọi job ({{Runnable guarded = SafeRunner.wrap(task, name)}}) để không phụ thuộc kỷ luật từng dev.

### Vì sao các phương án còn lại sai
- **Chỉ mất một lần chạy**: sai, mất **tất cả** các lần sau.
- **Cả executor chết**: worker thread được pool tạo lại/tiếp tục phục vụ task khác; chỉ task gây lỗi bị hủy lịch.
- **Tự retry 3 lần**: executor không có khái niệm retry, đó là thứ bạn phải tự viết.

> Senior tip: so sánh để tránh nhầm: {{java.util.Timer}} còn tệ hơn — một exception trong {{TimerTask}} làm **chết cả Timer**, mọi task khác mất luôn; còn Spring {{@Scheduled}} mặc định bọc try/catch và log ERROR nên các lần sau vẫn chạy. Dấu hiệu nhận biết ngoài production: job "biến mất trong im lặng" — vì vậy mỗi job định kỳ phải có **heartbeat metric** ({{last_success_timestamp}}) và alert khi stale quá 2 lần period; hoặc soi JMX {{java.util.concurrent:type=ScheduledThreadPoolExecutor}} thấy {{CompletedTaskCount}} đứng yên. Đừng lấy {{sf.isDone()}} làm nhịp sống chính: sau khi lỗi thì future chuyển sang done thật, nhưng một job chỉ chạy chậm cũng dễ khiến bạn đọc nhầm cờ này.`
},
{
  id: 'qz-concurrency-023', topic: 'concurrency', level: 'lead', multi: true,
  q: `Review một class dùng toàn {{synchronized}}. Những phát biểu nào **đúng**? (Chọn 3)
~~~java
public class OrderService {
    private static final String LOCK = "ORDERS";
    public static synchronized void rebuildAll() { ... }
    public synchronized void save(Order o) { ... }
    public void publish(Order o) {
        synchronized (LOCK) { queue.add(o); }
    }
}
~~~
`,
  options: [
    `rebuildAll() khoá trên object OrderService.class, nên hai instance khác nhau vẫn loại trừ lẫn nhau`,
    `Monitor có tính reentrant: thread đang giữ lock vẫn vào được code khác dùng cùng lock mà không tự chặn mình`,
    `Khóa trên LOCK là String literal thì an toàn vì literal đã intern và không bao giờ đổi giá trị`,
    `Thread đang blocked chờ vào một khối synchronized có thể bị đánh thức bằng thread.interrupt()`,
    `Gọi LOCK.wait() khi không giữ monitor của LOCK ném IllegalMonitorStateException`
  ],
  answer: [0, 1, 4],
  explain: `**Đáp án đúng: lock của static method là Class object, monitor reentrant, và wait() bắt buộc phải giữ monitor.**

### Monitor là gì
Mọi object Java đi kèm một **monitor**: một vé loại trừ lẫn nhau (chỉ một thread giữ tại một thời điểm) cộng một **wait set** (danh sách thread đang {{wait()}}). Token của lock chính là **tham chiếu object** được chỉ định.

### Vì sao các đáp án được chọn là đúng
- **{{static synchronized}} → lock trên {{OrderService.class}}**: vì method static không có {{this}}, JVM dùng {{Class}} object làm monitor. Hai thread trên hai instance **vẫn** loại trừ nhau. Ngược lại {{save()}} lock trên {{this}}: hai instance khác nhau chạy **song song**, không chặn nhau — đây là chỗ hay bị hiểu nhầm khi cần invariant toàn cục.
- **Reentrant**: monitor đếm số lần acquire theo thread, nên thread đã giữ lock có thể vào lại vùng cùng lock (method gọi method) mà không tự deadlock. Nhờ vậy code lồng nhau viết đơn giản.
- **{{wait()}} yêu cầu giữ monitor**: nó phải thêm thread vào wait set của chính object đó, nên gọi ngoài {{synchronized}} sẽ ném {{IllegalMonitorStateException}} ngay.

### Vì sao các phương án còn lại sai
- **String literal an toàn**: literal được **intern trong toàn JVM**, nên bất kỳ class nào khác khóa trên chuỗi "ORDERS" y hệt sẽ dùng **chung monitor** với bạn — coupling vô hình, contention khó hiểu, và nếu ai đó truyền tham chiếu này ra ngoài thì họ giữ lock của bạn được. Chuẩn: {{private static final Object LOCK = new Object();}} (object không thể tình cờ bị chia sẻ).
- **Interrupt được khi blocked ở {{synchronized}}**: acquisition của monitor là khối **không interruptible**; {{interrupt()}} chỉ được ghi cờ và thread vẫn chờ tới khi lấy được lock. Cần khả năng hủy thì dùng {{ReentrantLock.lockInterruptibly()}} (hoặc {{tryLock}} có timeout). Lưu ý phân biệt: {{wait()}} thì **có** phản ứng với interrupt (ném {{InterruptedException}}).

> Senior tip: hai hệ quả thực chiến: (1) một {{synchronized}} bọc gọi RPC/DB có thể làm **treo cả pool thread** — mọi request khác queue lại phía sau, và vì không interrupt được nên {{ExecutorService.shutdownNow()}}, timeout của client, hay cancel request đều không cứu được; vì vậy chỉ giữ những dòng thật sự cần nằm trong monitor và không gọi ra ngoài (RPC, DB) trong đó. (2) Trong thread dump, deadlock kiểu này hiện ra là nhóm "waiting to lock" cùng một monitor mà chính holder cũng đang chờ lock khác — JVM in "Found one Java-level deadlock" cho monitor lẫn {{ReentrantLock}}, nhưng **không** phát hiện được deadlock "tự chờ" như upgrade read-lock sang write-lock.`
},
{
  id: 'qz-concurrency-024', topic: 'concurrency', level: 'lead',
  q: `Cache dùng {{ReentrantReadWriteLock}}. Hai thread cùng đọc và **cùng** thấy key chưa có. Điều gì xảy ra?
~~~java
rw.readLock().lock();
try {
    if (cache.get(key) == null) {
        rw.writeLock().lock();               // cố "upgrade"
        try { cache.put(key, loadFromDb(key)); }
        finally { rw.writeLock().unlock(); }
    }
    return cache.get(key);
} finally {
    rw.readLock().unlock();
}
~~~
`,
  options: [
    `Cả hai treo vĩnh viễn: write lock không cấp khi còn read lock chưa nhả, mà read lock đó chính hai thread này đang giữ`,
    `T2 lấy được write lock ngay vì read lock tự động nhả khi thread xin write lock`,
    `T2 ném IllegalMonitorStateException vì đang giữ read lock mà xin write lock`,
    `Code đúng, chỉ chậm hơn: write lock sẽ chờ cho tới khi read lock của thread kia hết hạn`
  ],
  answer: 0,
  explain: `**Đáp án đúng: T1 và T2 deadlock lẫn nhau vì không có upgrade read → write.**

### Đọc cơ chế
{{ReentrantReadWriteLock}} cho **nhiều** thread giữ read lock đồng thời, nhưng write lock là độc quyền: nó chỉ được cấp khi **không còn** read lock nào. Javadoc ghi rõ lớp khóa này **không hỗ trợ upgrade** read lock thành write lock — tức là đang giữ read mà xin write thì bạn tự chặn chính mình.

Diễn biến:
~~~text
T1: readLock OK (đếm readers = 2 cùng T2) -> xin writeLock -> blocked, chờ readers nhả
T2: readLock OK                                  -> xin writeLock -> blocked, chờ readers nhả
 readers hiện tại = {T1, T2}, và cả hai đang blocked nên không ai nhả
 -> vòng chờ kín, không timeout, không exception
~~~
Điểm đau: đây là deadlock **không có chủ** (write lock chưa thuộc về ai), nên công cụ dò deadlock kiểu {{ThreadMXBean.findDeadlockedThreads()}} dễ bỏ sót; thread dump chỉ hiện hai thread {{WAITING (parking)}} trong {{writeLock().lock()}} và bạn phải tự nhận ra họ đang giữ read lock ({{getHoldCount()}} của read lock > 0).

### Sửa
Nhả read lock **trước** khi xin write, rồi kiểm tra lại điều kiện sau khi có write (double-check), vì có thể thread khác đã load xong trong lúc mình chờ:
~~~java
rw.readLock().lock();
boolean absent;
try { absent = cache.get(key) == null; }
finally { rw.readLock().unlock(); }
if (absent) {
    rw.writeLock().lock();
    try { if (cache.get(key) == null) cache.put(key, loadFromDb(key)); }
    finally { rw.writeLock().unlock(); }
}
~~~
Sau khi **giữ write** rồi muốn đọc tiếp thì được phép **downgrade** (lấy read, nhả write) — chiều đó JDK hỗ trợ.
Cách gọn hơn cho đúng bài toán "load-once theo key": bỏ hẳn lock, dùng {{ConcurrentHashMap.computeIfAbsent}} (chỉ chạy function khi key thiếu, nguyên tử theo bin — nhưng nhớ mapping function phải ngắn, không I/O chậm) hoặc {{StampedLock}} với {{tryConvertToWriteLock}} / {{tryOptimisticRead}}, hoặc pattern immutable snapshot + {{AtomicReference}}.

### Vì sao các phương án còn lại sai
- **Read lock tự nhả khi xin write**: không có cơ chế đó; nó vẫn được tính là reader đang giữ.
- **Ném exception**: xin lock sai tư thế không ném gì cả, nên lỗi biểu hiện bằng **treo**, không bằng log.
- **Chỉ chậm hơn**: "write lock chờ read lock hết hạn" là vô nghĩa — read lock không có hạn, nó chỉ hết khi {{unlock()}}.

> Senior tip: nếu vẫn muốn dùng RWLock, đừng upgrade mà dùng {{tryLock(timeout)}} cho write: hết thời gian thì trả về "cache miss, đọc trực tiếp từ DB" thay vì treo; có timeout là biến deadlock thành degradation. Và nên nhớ read lock **không** miễn phí: mỗi lần {{lock()}}/{{unlock()}} là một lần CAS trên state dùng chung (cache line nóng), nên với cache nhỏ+đọc nhiều, {{StampedLock}} optimistic read hoặc map concurrent thường nhanh hơn và không có cửa deadlock.`
},

// ===================== jvm =====================
{
  id: 'qz-jvm-021', topic: 'jvm', level: 'lead', multi: true,
  q: `Property {{app.timeout}} không được truyền vào container nên {{parseInt}} ném exception. Hai endpoint của **cùng một JVM** đọc {{Config.TIMEOUT}} theo thứ tự, mỗi chỗ đều {{catch (Throwable t)}} rồi log tên class của exception. Những phát biểu nào **đúng**? (Chọn 3)
~~~java
class Config {
    static final int TIMEOUT = Integer.parseInt(System.getProperty("app.timeout", "abc"));
}
~~~
`,
  options: [
    `Lần đọc đầu tiên ném ExceptionInInitializerError, mọi lần đọc sau ném NoClassDefFoundError kèm message "Could not initialize class Config"`,
    `TIMEOUT không phải compile-time constant nên đọc nó kích hoạt initialization; nếu viết static final int TIMEOUT = 30 thì javac đã in hằng số vào caller và không kích hoạt gì cả`,
    `Class.forName("Config") một tham số chỉ load class chứ chưa chạy static initializer`,
    `JVM chỉ chạy <clinit> một lần cho mỗi class trong một classloader; class đã bị đánh dấu lỗi nên mọi lần truy cập sau cũng thất bại, phải khởi động lại process`,
    `int có giá trị mặc định 0 nên lần đọc thứ hai trả về 0, endpoint số hai vẫn chạy bình thường`
  ],
  answer: [0, 1, 3],
  explain: `**Đáp án đúng: ExceptionInInitializerError rồi NoClassDefFoundError, constant mới được in-lined, và static initializer chỉ chạy đúng một lần.**

### Class đi qua những bước nào
1. **Loading**: tìm bytecode, dựng {{Class}} object, chuyển vào metaspace.
2. **Linking**: verify (kiểm tra bytecode), **prepare** (cấp bộ nhớ cho static field và gán **giá trị mặc định của kiểu**: 0, null — chưa chạy code của bạn), resolve.
3. **Initialization**: chạy {{<clinit>}} — tức là các static initializer và static block, **theo đúng thứ tự khai báo trong file**.

{{<clinit>}} chạy **đúng một lần** cho mỗi (class, classloader), dưới một **initialization lock** của riêng class đó (JVMS 5.5). Kết quả được ghi lại: thành công (mark = initialized) hoặc thất bại (mark = erroneous).

### Diễn biến trong tình huống này
~~~text
Endpoint A: getstatic Config.TIMEOUT -> class chưa init -> chạy <clinit>
            -> NumberFormatException -> JVM wrap: ExceptionInInitializerError(cause=NumberFormatException)
            -> Config bị đánh dấu ERRONEOUS
Endpoint B: getstatic -> class erroneous -> NoClassDefFoundError: Could not initialize class Config
            (cause gốc KHÔNG còn trong stack trace!)
~~~
Vì sao các đáp án còn lại sai:
- **{{Class.forName("Config")}}** phiên bản một tham số tương đương {{forName(name, true, loader)}} → **có** initialize. Muốn chỉ load thì phải dùng bản ba tham số với {{initialize = false}}.
- **Trả về 0**: trạng thái "prepare" (mọi static = 0) là **trước** init; khi class erroneous thì không lần đọc nào được phép trả giá trị — nó ném tiếp {{NoClassDefFoundError}} mãi mãi.

### Vì sao "constant" là ngoại lệ
JVMS định nghĩa *constant expression* (primitive/String, chỉ gồm hằng số và phép toán không gọi method). {{static final int TIMEOUT = 30;}} là constant → javac nhét thẳng value vào bytecode của class dùng nó (thuộc tính {{ConstantValue}}), field không còn được đọc bằng {{getstatic}} nên **không** kích hoạt init. {{Integer.parseInt(...)}} là lời gọi method → không phải constant → kích hoạt init, dù field là {{final}}.

> Senior tip: đây là nguồn của incident "endpoint thứ hai lỗi lạ hơn endpoint thứ nhất": stack trace thứ hai **mất cause**, người ta đi debug sai chỗ. Ba phòng ngừa: (1) đừng làm I/O (đọc file, gọi vault, parse config) trong {{<clinit>}} — hãy để nó trong một method {{init()}} gọi tường minh lúc boot để fail-fast và log đủ nguyên nhân; (2) nếu vẫn dùng static init, ở boot hãy "chạm" class và catch {{ExceptionInInitializerError}} rồi in {{getCause()}}; (3) nhớ initialization lock cũng có thể gây **deadlock** khi hai thread ở hai class khởi tạo chéo nhau (A đang chạy {{<clinit>}} cần B, B đang chạy {{<clinit>}} cần A); thread dump hiện {{BLOCKED}}, "waiting to lock" trên một {{java.lang.Class}} — dễ đọc nhầm thành lỗi khóa thông thường.`
},
{
  id: 'qz-jvm-022', topic: 'jvm', level: 'lead',
  q: `Bật sampling cấp phát (async-profiler {{-e alloc}} / JFR) trên một method **đang nóng** thì gần như không thấy object nào được tạo, dù code rõ ràng allocate mỗi lần gọi. Chạy lại với {{-Xint}} (chỉ interpreter) thì vòng nào cũng thấy {{Point}} mới. Giải thích khả dĩ nhất?
~~~java
public double distance(Point p) {
    Point copy = new Point(p.x, p.y);   // không thoát ra ngoài method
    return Math.hypot(copy.x, copy.y);
}
~~~
`,
  options: [
    `GC đã dọn hết trước khi profiler kịp ghi mẫu, vì object nhỏ chỉ nằm trong Eden vài ms`,
    `C2 thấy object không thoát ra ngoài nên thay bằng các biến cục bộ (scalar replacement): field nằm trong thanh ghi/stack frame, không có cấp phát trên heap`,
    `JVM tự intern mọi object immutable value class nên chỉ tồn tại một instance dùng chung`,
    `Ở chế độ thường object được lấy sẵn từ TLAB đã chia cho thread, nên chỉ lần gọi đầu tiên là cấp phát thật`
  ],
  answer: 1,
  explain: `**Đáp án đúng: escape analysis + scalar replacement của JIT compiler.**

### "Escape" là gì và cơ chế hoạt động
JIT (C2) phân tích xem **reference** của object vừa tạo có "thoát" khỏi phạm vi compile của method hay không. Nó thoát khi bạn:
- trả object về cho caller, gán vào field của object khác đang sống, cho vào collection/static,
- truyền nó cho method mà C2 **không inline** được,
- công khai cho thread khác (kể cả qua {{BlockingQueue}}).

Nếu không thoát, thì object thực chất chỉ là **tập hợp các giá trị cục bộ**: C2 tách nó ra ("scalar replace") và giữ từng field trong thanh ghi hoặc slot của stack frame. Không có object trên heap → không có gì để GC dọn, và vòng {{for}} của benchmark trông như "miễn phí".
Đi kèm là **lock elision**: {{synchronized}} trên object không thoát bị loại bỏ hẳn, vì không ai khác có thể thấy object đó.

### Vì sao {{-Xint}} lại khác
{{-Xint}} vô hiệu JIT: code chạy interpreter, không có phân tích nào cả nên mỗi vòng đều {{new}} thật. Ở chế độ thường, tối ưu chỉ xuất hiện **sau khi** method đủ nóng để được C2 compile và các callee được inline — vì vậy đo "{{-Xint}} so với bình thường" hay "vòng đầu so với vòng thứ một triệu" cho kết luận khác nhau hoàn toàn.

### Vì sao các phương án còn lại sai
- **GC dọn trước khi kịp ghi**: sampling cấp phát ghi sự kiện tại **thời điểm object được tạo** (khi bump con trỏ TLAB), không phải lúc GC; object chết nhanh vẫn được đếm.
- **Intern object**: chỉ {{String}} intern theo yêu cầu ({{intern()}}, constant pool); không có cơ chế tự share object theo giá trị.
- **TLAB share sẵn**: TLAB là một vùng heap đã xin trước cho thread, mỗi {{new}} vẫn là một lần bump pointer và vẫn sinh event cấp phát; nó không phải object pool.

> Senior tip: hai hệ quả thực dụng. (1) **Đừng viết object pool / tái chế object để "giảm GC"** cho object nhỏ, short-lived: {{new}} trong TLAB chỉ vài nano giây, young GC với object đã chết gần như miễn phí; pool thêm field giữ tham chiếu, dễ gây leak và còn **ngăn** scalar replacement vì object giờ sống lâu và chia sẻ. (2) Tối ưu này là **opportunistic**: thêm một dòng log có placeholder, đổi method thành lớn hơn, hay caller không inline được cũng làm cấp phát **quay lại** giữa hai build. Vì vậy khi tối ưu allocation, hãy đo allocation rate ({{jcmd PID GC.class_histogram}}, async-profiler {{-e alloc}}, JFR {{jdk.ObjectAllocationInNewTLAB}}) trên bản build thật, thay vì tin rằng "object nhỏ thì JVM tự lo". Lưu ý thêm: object **không** escape nhưng quá to, hoặc có field dạng array thay đổi động, cũng thường bị bỏ qua.`
},
{
  id: 'qz-jvm-023', topic: 'jvm', level: 'lead',
  q: `Service đọc nguyên file lên bộ nhớ: mỗi request cấp phát một {{byte[]}} khoảng 6 MB. Heap 8 GB, {{-XX:G1HeapRegionSize=4m}}. GC log có dòng {{Pause Young ... (G1 Humongous Allocation)}} và số humongous regions tăng đều, thỉnh thoảng {{Pause Full}}. Điều gì đang xảy ra?
~~~text
[gc] GC(118) Pause Young (Mixed) (G1 Humongous Allocation) 6215M->5980M(8192M) 41.2ms
[gc,heap] GC(118) Humongous regions: 1542->1540
~~~
`,
  options: [
    `Mảng 6 MB lớn hơn young gen nên bị đẩy thẳng vào old gen, đó là hành vi bình thường của G1`,
    `G1 luôn copy mọi object sống nên chỉ là pause dài hơn một chút, không cần quan tâm`,
    `JVM tự tăng region size khi thấy object lớn, các dòng log này thuộc giai đoạn warm-up`,
    `Mảng 6 MB vượt quá nửa region (2 MB) nên bị xếp là humongous: nó chiếm một chuỗi region liên tiếp, nằm ngoài vòng thu gom young thông thường, và việc phải tìm chuỗi region trống liền mạch gây phân mảnh tới mức hết chỗ dù heap còn trống`
  ],
  answer: 3,
  explain: `**Đáp án đúng: object > 50% region size trở thành humongous object.**

### Region và ngưỡng humongous
G1 chia heap thành các **region** bằng nhau (mặc định chọn theo heap, từ 1 MB đến 32 MB; ở đây bạn ép 4 MB). Một region đóng vai trò eden/survivor/old, **hoặc** chứa một **humongous object**. Quy tắc: object có kích thước **lớn hơn 50% region size** (> 2 MB với region 4 MB) không vừa vào một region nên được gọi là humongous.

Nó được cấp phát ngay từ đầu vào một **chuỗi region liên tiếp**: region đầu (head) mang metadata, các region sau chỉ tiếp sức. Hệ quả:
- **Không đi qua young gen**: không được thu hồi "miễn phí" ở young GC như object short-lived bình thường; muốn dọn region humongous phải biết chắc không còn ai tham chiếu (JDK 9+ có eager reclaim cho trường hợp không còn reference, nhưng vẫn phải có cycle đủ thông tin).
- **Cần vùng trống liền mạch**: 6 MB cần **2 region liên tiếp** còn trống. Heap có thể còn 2 GB tự do nhưng xé vụn → không đủ chuỗi → allocation fail. Khi đó G1 hoặc phải bắt một concurrent cycle sớm, hoặc nếu hết cách thì **Full GC** — chính là dòng {{Pause Full}} trong log.
- **Copy đắt**: khi phải di chuyển, nó copy nguyên các region, pause tăng.

Vì vậy {{G1 Humongous Allocation}} xuất hiện thường xuyên = bạn đang tự tạo áp lực old gen và phân mảnh bằng các array lớn.

### Cách sửa (theo thứ tự nên thử)
- **Đừng nạp nguyên file vào RAM**: stream theo lát nhỏ ({{InputStream}}, buffer 64–128 KB), hoặc {{FileChannel.transferTo}} để copy không đi qua heap.
- **Tái sử dụng buffer** theo cách có kiểm soát (pool buffer, {{ArrayDeque}} + clear) hoặc dùng **direct ByteBuffer** (off-heap, không vào region nào).
- **Tăng region size**: {{-XX:G1HeapRegionSize=16m}} → ngưỡng 8 MB, mảng 6 MB thành object thường. Đánh đổi: độ mịn phân vùng giảm, dự báo pause kém chính xác hơn, heap nhỏ không nên dùng.

### Vì sao các phương án còn lại sai
- **Lớn hơn young gen nên bị đẩy vào old**: young gen ở đây lớn hơn 6 MB rất nhiều; vấn đề là **kích thước region**, không phải young gen.
- **Chỉ là pause dài hơn**: log có {{Pause Full}} và heap gần cạn — đó là dấu hiệu sự cố, không phải hành vi bình thường.
- **Tự tăng region size**: region size chốt **một lần lúc khởi động**, không bao giờ đổi khi đang chạy.

> Senior tip: hai chi tiết hay bị hỏi tiếp. (1) Ngưỡng "một nửa region" giải thích vì sao cùng một mảng 6 MB có thể là humongous hoặc không tùy {{-XX:G1HeapRegionSize}} — luôn kiểm tra bằng {{jcmd}} với lệnh {{VM.flags}} hoặc nhìn dòng {{Humongous regions}} trong {{-Xlog:gc+heap}}. (2) {{MaxGCPauseMillis}} quá tham (ví dụ 20 ms) làm G1 thu nhỏ young gen để giữ pause, khiến object còn sống bị đẩy lên old sớm hơn và làm vấn đề thêm nặng; nếu workload của bạn cố tình nhiều object khổng lồ, ZGC (không có mô hình region-copy theo kiểu này và pause không tỉ lệ với heap) thường là lựa chọn hợp lý hơn, nhưng hãy đo allocation rate trước khi đổi GC.`
},
{
  id: 'qz-jvm-024', topic: 'jvm', level: 'lead',
  q: `Service Java 21 chạy với {{-Xmx31g}} rất ổn. Để "hết OOM", team nâng lên {{-Xmx48g}} trên cùng một node. Sau đó: RSS tăng **nhiều hơn** đúng tỉ lệ 48/31, throughput giảm khoảng 12–15%, trong khi GC log cho thấy số lần GC và lượng live data gần như không đổi. Nguyên nhân khả dĩ nhất?`,
  options: [
    `Trên 31 GB, G1 tự động chuyển sang thuật toán serial Full GC vì không đủ region để song song hóa`,
    `JVM tắt JIT khi heap vượt 32 GB để dành bộ nhớ cho object, code rơi về interpreter`,
    `Trên ngưỡng 32 GB, HotSpot thôi dùng compressed oops: mỗi field tham chiếu phình từ 4 lên 8 byte, object to ra, ít object nằm vừa một cache line và traffic RAM tăng`,
    `Linux chỉ address được 32 GB cho một tiến trình Java 64-bit, phần vượt bị swap`
  ],
  answer: 2,
  explain: `**Đáp án đúng: vượt ~32 GB thì compressed oops bị tắt, mọi object có tham chiếu đều to hơn.**

### Compressed oops là gì
"oop" = **ordinary object pointer**, cách JVM lưu một **tham chiếu tới object trên heap** trong field của object khác hoặc trong array. Ở JVM 64-bit, thay vì tốn 8 byte, HotSpot lưu có **4 byte** rồi giải mã khi dùng:
~~~text
address = HEAP_BASE + (stored_value << 3)
~~~
Phép dịch trái **3 bit** này hợp lệ vì mọi object được **align 8 byte**, nên 3 bit thấp luôn bằng 0 — nhờ đó 32 bit biểu diễn được vùng heap tới **2^32 × 8 = 32 GB**. Điều kiện: vùng heap (chính xác hơn là khoảng địa chỉ JVM reservation, tính cả phần reserved) nằm trong ngưỡng đó; ergonomics tự tắt compressed oops khi {{-Xmx}} vượt ~32 GB.

### Vì sao vượt ngưỡng lại chậm
| | heap ≤ 32 GB | heap > 32 GB |
|---|---|---|
| field tham chiếu | 4 byte | 8 byte |
| object ví dụ: header 12 + 3 ref | 12 + 12 = 24 byte | 12 + 24 = 36 → pad 40 byte |
| object chứa trong 64-byte cache line | nhiều hơn | ít hơn |
Hậu quả dây chuyền: heap "phình" hơn lượng live data thật, **nhiều bytes phải scan/copy hơn** mỗi lần GC, và **nhiều lần truy cập RAM hơn** vì một cache line chứa ít object sống. Đó là lý do throughput giảm dù số lần GC không đổi — hiện tượng quen tên "32 GB cliff".

### Kiểm chứng và cách xử lý
- Xem cờ thật sự đang bật: {{java -XX:+PrintCommandLineFlags -version}}, hoặc {{jcmd}} với lệnh {{VM.flags}} và tìm {{UseCompressedOops}}; MAT cũng báo "compressed oops" trong heap dump.
- **Giữ heap ≤ ~31 GB và chạy nhiều instance** (thường là đáp án đúng nhất cho service web: young GC nhỏ, blast radius nhỏ).
- {{-XX:ObjectAlignmentInBytes=16}} cho phép compressed oops với heap tới 64 GB, nhưng mọi object bị pad lên bội số 16 byte — thường lỗ cho workload nhiều object nhỏ.
- Đưa dữ liệu lớn ra **off-heap** (direct buffer, cache ngoài, RocksDB) hoặc dùng **ZGC** cho heap rất lớn, và đo lại.

### Vì sao các phương án còn lại sai
- **G1 chuyển sang serial Full GC**: Full GC của G1 đã đa luồng từ JDK 10 và region không phụ thuộc ngưỡng 32 GB.
- **Tắt JIT**: không tồn tại cơ chế đó; {{UseCompressedOops}} cũng không liên quan tới compiled code.
- **Linux chỉ address 32 GB**: tiến trình 64-bit address được hàng trăm TB; 32 GB chỉ là ngưỡng để **ép** tham chiếu còn 4 byte.

> Senior tip: có hai "nén" độc lập hay bị nhầm: **compressed oops** phụ thuộc **kích thước heap**, còn **compressed class pointers** (tham chiếu tới {{Klass}}) phụ thuộc **Metaspace** (mặc định vùng 2 GB) và vẫn bật dù heap lớn. Vì vậy đừng trả lời phỏng vấn "tắt vì heap > 32 GB nên class pointer cũng tắt". Ngoài ra, đây là ví dụ điển hình của việc "tăng {{-Xmx}}" được coi là sửa lỗi mà không hiểu nguyên nhân: nếu live set thực tế 40 GB thì heap 48 GB chỉ mua thời gian, còn nếu live set 20 GB thì nên xem lại vì sao {{-Xmx31g}} báo OOM — thường do fragmentation, do humongous allocation, hoặc do off-heap chứ không phải do heap thiếu.`
},
{
  id: 'qz-core-025', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
String a = "java";
String b = new String("java");
String c = b.intern();
System.out.println((a == b) + " " + (a == c) + " " + (a.equals(b)));
~~~`,
  options: [`true true true`, `false true true`, `false false true`, `true false true`],
  answer: 1,
  explain: `**Đáp án đúng: false true true.**

### Vì sao đúng
- {{a == b}}: {{new String("java")}} luôn tạo object mới trên heap → false.
- {{b.intern()}} trả về bản trong String pool; bản đó chính là object của literal {{a}} → {{a == c}} true.
- {{equals}} so sánh nội dung ký tự → true.

### Vì sao các phương án còn lại sai
- **true true true**: new String không trỏ vào pool.
- **false false true**: intern trả về bản pool.
- **true false true**: đảo ngược hai trường hợp.

> Senior tip: {{intern()}} hữu ích khi đọc rất nhiều chuỗi từ file/network để giảm bộ nhớ và tăng tốc so sánh bằng {{==}}, nhưng gọi intern trên mọi chuỗi là tốn CPU và làm phình pool. Java 7+ pool nằm trên heap và bị GC, nên không còn leak như Java 6 (khi pool ở PermGen).`
},
{
  id: 'qz-core-026', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
String s = "a" + "b" + 1 + 2;
System.out.println(s + " " + ("ab" + (1 + 2)));
~~~`,
  options: [`ab12 ab3`, `ab3 ab3`, `ab12 ab12`, `ab3 ab12`],
  answer: 0,
  explain: `**Đáp án đúng: ab12 ab3.**

### Vì sao đúng
- {{+}} với String là nối chuỗi; với số là cộng số. Phép tính từ trái sang phải: {{"a" + "b"}} = "ab", rồi {{+ 1}} = "ab1", rồi {{+ 2}} = "ab12".
- Ở biểu thức thứ hai, {{(1 + 2)}} được tính trước = 3, nên kết quả "ab3".

### Vì sao các phương án còn lại sai
- **ab3 ab3**: bỏ qua thứ tự tính toán và ưu tiên ngoặc.
- **ab12 ab12**: không tính ngoặc trước.
- **ab3 ab12**: đảo ngược.

> Senior tip: compiler gộp hằng số chuỗi lúc biên dịch (constant folding), nên {{"a" + "b" + "c"}} không tạo object trung gian. Với chuỗi build động trong vòng lặp, dùng {{StringBuilder}} hoặc {{String.join}}/{{Collectors.joining}}; từ Java 9 phép nối runtime dùng {{StringConcatFactory}} (invokedynamic) nên thường không cần tự tối ưu.`
},
{
  id: 'qz-collections-025', topic: 'collections', level: 'senior',
  q: `HashMap resize khi nào và chi phí ra sao?`,
  options: [
    `Khi size > capacity * loadFactor (mặc định 0.75); tạo bảng mới gấp đôi, rehash toàn bộ entry, O(n)`,
    `Khi số bucket đầy, thêm bucket mới vào cuối bảng`,
    `Khi một bucket có nhiều hơn 8 phần tử, resize ngay`,
    `Không bao giờ resize nếu dùng new HashMap<>(n)`
  ],
  answer: 0,
  explain: `**Đáp án đúng: resize khi size > capacity * loadFactor.**

### Vì sao đúng
Mặc định capacity 16, load factor 0.75, threshold 12. Khi thêm phần tử thứ 13, HashMap tạo bảng mới capacity 32 và **rehash** mọi entry (tính lại bucket theo capacity mới). Chi phí O(n) và có thể gây pause ngắn trong hot path.

### Vì sao các phương án còn lại sai
- **Thêm bucket cuối bảng**: HashMap là mảng cố định kích thước luỹ thừa 2, không linked list bucket.
- **Treeify khi 8 phần tử**: treeify chuyển linked list thành cây đỏ-đen trong bucket, không resize bảng.
- **new HashMap<>(n) không resize**: constructor nhận capacity, không phải số phần tử; vẫn có thể resize nếu size vượt threshold.

> Senior tip: pre-size bằng {{HashMap.newHashMap(expectedSize)}} (Java 19+) để tránh resize. Treeify threshold 8 và untreeify 6; bucket chuyển cây khi chuỗi va chạm dài, giúp get từ O(n) về O(log n).`
},
{
  id: 'qz-collections-026', topic: 'collections', level: 'senior',
  q: `ConcurrentHashMap.putIfAbsent khác gì so với computeIfAbsent về locking?`,
  options: [
    `putIfAbsent không gọi mapping function nên không giữ lock bin trong lúc tính; computeIfAbsent giữ lock bin suốt function`,
    `Cả hai đều khoá toàn bộ map`,
    `putIfAbsent luôn gọi function kể cả khi key có`,
    `computeIfAbsent không nguyên tử`
  ],
  answer: 0,
  explain: `**Đáp án đúng: putIfAbsent không chạy function giữ lock.**

### Vì sao đúng
{{putIfAbsent(k, v)}} chỉ so sánh và gán giá trị đã có sẵn, không chạy function. {{computeIfAbsent(k, mappingFunction)}} phải giữ lock bin để đảm bảo function chạy **tối đa một lần** cho mỗi key, nên function phải ngắn và không I/O.

### Vì sao các phương án còn lại sai
- **Khoá toàn bộ map**: ConcurrentHashMap khoá ở mức bin.
- **putIfAbsent luôn gọi function**: không có function trong putIfAbsent.
- **computeIfAbsent không nguyên tử**: ngược lại, nó nguyên tử.

> Senior tip: để cache giá trị tốn kém, dùng {{computeIfAbsent(k, x -> CompletableFuture.supplyAsync(...))}} hoặc Caffeine AsyncLoadingCache để không block bin.`
},
{
  id: 'qz-modern-025', topic: 'modern', level: 'mid',
  q: `Record sau có những đặc điểm nào?
~~~java
public record Money(String currency, long amount) { }
~~~`,
  options: [
    `Là final class, component là private final, có constructor canonical, equals/hashCode/toString tự sinh`,
    `Có thể kế thừa class khác`,
    `Component có thể gán lại`,
    `Không có constructor`
  ],
  answer: 0,
  explain: `**Đáp án đúng: record là final, component final, tự sinh method.**

### Vì sao đúng
Record (Java 16) là **transparent carrier** cho dữ liệu bất biến: class final, component private final, có canonical constructor, và tự sinh equals/hashCode/toString/accessor. Có thể thêm compact constructor để validate/normalize.

### Vì sao các phương án còn lại sai
- **Kế thừa class khác**: record không extends class khác (chỉ implement interface).
- **Component gán lại**: component là final.
- **Không có constructor**: có canonical constructor (có thể viết compact).

> Senior tip: record phù hợp DTO/value object. Nhưng chỉ bất biến nông (shallow): record chứa List mutable vẫn bị sửa từ ngoài nếu không copy trong constructor.`
},
{
  id: 'qz-modern-026', topic: 'modern', level: 'mid',
  q: `Sealed interface Payment permits Card, Wallet. Khi nào switch exhaustive không cần default?`,
  options: [
    `Khi tất cả subtype đã được liệt kê và sealed hierarchy không thay đổi`,
    `Khi có default luôn`,
    `Khi interface không sealed`,
    `Khi dùng enum`
  ],
  answer: 0,
  explain: `**Đáp án đúng: khi đã cover hết subtype của sealed type.**

### Vì sao đúng
Sealed (Java 17) giới hạn subtype. Compiler kiểm tra exhaustiveness tại compile-time; nếu đã cover hết permits thì không cần default. Thêm subtype sau sẽ làm switch cũ không biên dịch được (nếu không default), giúp phát hiện chỗ cần sửa.

### Vì sao các phương án còn lại sai
- **Có default**: default làm switch không còn exhaustive-checking khi thêm subtype.
- **Interface không sealed**: compiler không biết tập subtype hữu hạn.
- **Enum**: enum cũng exhaustive, nhưng câu hỏi về sealed interface.

> Senior tip: sealed hierarchy public qua thư viện là cam kết API; thêm subtype là breaking change với consumer dùng switch exhaustive.`
},
{
  id: 'qz-modern-027', topic: 'modern', level: 'mid',
  q: `Pattern matching cho instanceof (Java 16) cho phép gì?`,
  options: [
    `Gán biến pattern trong scope luồng điều khiển mà không cần cast thủ công`,
    `Kiểm tra kiểu phần tử của generic`,
    `Tự động unboxing`,
    `Thay thế switch hoàn toàn`
  ],
  answer: 0,
  explain: `**Đáp án đúng: bind biến pattern theo luồng.**

### Vì sao đúng
{{if (o instanceof String s)}} thì {{s}} có thể dùng ngay trong scope mà compiler chứng minh pattern đã khớp, không cần cast. Flow scoping cho phép dùng sau guard clause.

### Vì sao các phương án còn lại sai
- **Kiểm tra kiểu phần tử generic**: erasure vẫn chặn.
- **Tự động unboxing**: không liên quan.
- **Thay thế switch**: pattern matching cho switch là Java 21.

> Senior tip: viết {{return o instanceof Point p && x == p.x && y == p.y;}} trong equals rất gọn. Guarded pattern {{when}} chỉ dùng trong switch.`
},
{
  id: 'qz-modern-028', topic: 'modern', level: 'mid',
  q: `Sequenced Collections (Java 21) thêm method nào vào List/Deque?`,
  options: [
    `getFirst/getLast/addFirst/addLast/removeFirst/removeLast/reversed`,
    `sort/shuffle`,
    `stream/parallelStream`,
    `of/copyOf`
  ],
  answer: 0,
  explain: `**Đáp án đúng: getFirst/getLast/.../reversed.**

### Vì sao đúng
JEP 431 thêm các method thống nhất cho collection có thứ tự. {{reversed()}} là view đảo ngược, ghi xuyên xuống collection gốc nếu gốc sửa được.

### Vì sao các phương án còn lại sai
- **sort/shuffle**: đã có từ trước.
- **stream/parallelStream**: đã có.
- **of/copyOf**: factory bất biến, không mới.

> Senior tip: trước Java 21 mỗi loại collection có cách khác nhau ({{get(size-1)}}, {{peekLast()}}). Khi nâng cấp, class tự viết implement List có method cùng tên khác kiểu trả về có thể không biên dịch.`
},
{
  id: 'qz-concurrency-025', topic: 'concurrency', level: 'mid',
  q: `Virtual thread trong Java 21 phù hợp nhất cho workload nào?`,
  options: [
    `I/O-bound: nhiều task chờ network/DB/file`,
    `CPU-bound: mã hoá, nén`,
    `Task cần thread pool cố định`,
    `Task cần stack lớn`,
  ],
  answer: 0,
  explain: `**Đáp án đúng: I/O-bound.**

### Vì sao đúng
Virtual thread rất rẻ và unmount khi block I/O, nên throughput tăng khi có nhiều task chờ. CPU-bound vẫn bị giới hạn bởi số core; không pool virtual thread, dùng Semaphore/pool tài nguyên để giới hạn đồng thời.

### Vì sao các phương án còn lại sai
- **CPU-bound**: không thêm CPU.
- **Pool cố định**: pool virtual thread không cần thiết.
- **Stack lớn**: virtual thread stack trên heap, vẫn chịu giới hạn bộ nhớ.

> Senior tip: virtual thread không tăng giới hạn DB connection pool; giới hạn đồng thời đặt ở Semaphore/HikariCP.`
},
{
  id: 'qz-concurrency-026', topic: 'concurrency', level: 'mid',
  q: `CompletableFuture.exceptionally nhận exception như thế nào?`,
  options: [
    `Nhận CompletionException bọc exception gốc; thenApply bị bỏ qua`,
    `Nhận trực tiếp IllegalStateException`,
    `Chạy cùng thenApply`,
    `Ném ngay tại join`
  ],
  answer: 0,
  explain: `**Đáp án đúng: nhận CompletionException.**

### Vì sao đúng
Stage phụ thuộc bị bỏ qua và truyền exception (bọc CompletionException). {{exceptionally}} chạy khi stage trước lỗi, có thể khôi phục giá trị. {{join()}} chỉ ném nếu không phục hồi.

### Vì sao các phương án còn lại sai
- **Nhận trực tiếp**: join/get mới bọc; exceptionally nhận CompletionException.
- **Chạy cùng thenApply**: thenApply bị bỏ qua.
- **Ném ngay tại join**: chỉ khi không có exceptionally/handle.

> Senior tip: supplyAsync không truyền executor dùng commonPool; với I/O luôn truyền executor riêng và dùng orTimeout.`
},
{
  id: 'qz-jvm-025', topic: 'jvm', level: 'mid',
  q: `Một Spring Boot service chạy Java 21 trong container Kubernetes có memory limit 2 GiB, máy host có 64 GB RAM. Không đặt {{-Xmx}} hay cờ heap nào. Heap tối đa mặc định của JVM là bao nhiêu?`,
  options: [
    `Khoảng 16 GB (25% RAM của máy host), nên pod dễ bị OOMKilled`,
    `Khoảng 512 MB: JVM đọc memory limit của cgroup và mặc định lấy {{MaxRAMPercentage}} = 25% của 2 GiB`,
    `Đúng 2 GiB, JVM dùng toàn bộ limit làm heap`,
    `JVM không khởi động được nếu không đặt {{-Xmx}} trong container`
  ],
  answer: 1,
  explain: `**Đáp án đúng: khoảng 512 MB (25% của limit).**

### Vì sao đúng
Từ JDK 10 (và được backport về 8u191), JVM **nhận biết container**: nó đọc memory limit và CPU quota từ cgroup (v1 hoặc v2) thay vì đọc RAM của máy host. Heap tối đa mặc định bằng {{MaxRAMPercentage}} (mặc định 25%) của bộ nhớ nhìn thấy: 25% × 2 GiB = 512 MB. Phần còn lại dành cho metaspace, thread stack, code cache, direct buffer và bộ nhớ native của GC.

### Vì sao các phương án còn lại sai
- **16 GB theo RAM host**: đó là hành vi của JVM cũ (Java 8 trước 8u191). Hành vi này từng gây OOMKilled hàng loạt.
- **Toàn bộ 2 GiB**: JVM cần bộ nhớ ngoài heap; nếu heap chiếm hết limit thì tổng bộ nhớ của process vượt limit và kernel giết pod.
- **Không khởi động được**: JVM luôn có giá trị mặc định.

### Cấu hình hay dùng
~~~yaml
resources:
  limits:
    memory: 2Gi
env:
  - name: JAVA_TOOL_OPTIONS
    value: "-XX:MaxRAMPercentage=75"   # heap khoảng 1.5 GiB, chừa khoảng 512 MiB cho phần ngoài heap
~~~

> Senior tip: 25% mặc định thường quá thấp cho service chỉ chạy một JVM; 60–75% là mức hay dùng. Nếu pod vẫn bị OOMKilled dù heap chưa đầy, hãy đo bộ nhớ ngoài heap bằng {{-XX:NativeMemoryTracking=summary}} và {{jcmd <pid> VM.native_memory}}.`
},
{
  id: 'qz-jvm-026', topic: 'jvm', level: 'mid',
  q: `Một ứng dụng nạp script Groovy và tạo dynamic proxy liên tục. Sau vài ngày nó chết với {{java.lang.OutOfMemoryError: Metaspace}} (có đặt {{-XX:MaxMetaspaceSize=512m}}), trong khi heap còn trống nhiều. Nguyên nhân gốc thường gặp nhất là gì?`,
  options: [
    `Heap quá nhỏ; tăng {{-Xmx}} sẽ hết lỗi`,
    `Metaspace nằm trong heap nên chỉ cần ép Full GC định kỳ`,
    `Rò rỉ ClassLoader: class chỉ được giải phóng khỏi Metaspace khi ClassLoader nạp nó bị GC, mà vẫn còn một tham chiếu giữ ClassLoader (static cache, ThreadLocal, thread chưa dừng)`,
    `Do quá nhiều String intern`
  ],
  answer: 2,
  explain: `**Đáp án đúng: ClassLoader bị giữ lại nên class không unload được.**

### Vì sao đúng
Metaspace (từ Java 8, thay cho PermGen) chứa **metadata của class** và nằm trong bộ nhớ native, ngoài heap. Một class chỉ được gỡ khỏi Metaspace khi **cả ClassLoader** đã nạp nó trở thành rác. Mỗi script Groovy hoặc mỗi loại proxy sinh ra thường đi kèm class mới, đôi khi cả ClassLoader mới. Chỉ cần một đường tham chiếu còn giữ lại một object, thì class của nó, ClassLoader của class đó, và mọi class mà ClassLoader ấy nạp đều bị giữ lại. Đường tham chiếu đó có thể là một cache static, một {{ThreadLocal}} trên thread của pool, hay một thread do code đã nạp tạo ra mà chưa dừng.

### Cách điều tra
- {{jcmd <pid> VM.classloader_stats}} hoặc {{jcmd <pid> VM.metaspace}}: ClassLoader nào giữ nhiều class.
- Heap dump, mở trong Eclipse MAT: tìm nhiều instance của cùng một ClassLoader rồi xem "Path to GC Roots".
- {{-Xlog:class+unload}}: xác nhận class có được unload hay không.

### Vì sao các phương án còn lại sai
- **Tăng -Xmx**: Metaspace không nằm trong heap nên tăng heap không giúp gì.
- **Ép Full GC**: GC vẫn chạy, nhưng không thu hồi được class mà ClassLoader còn được tham chiếu.
- **String intern**: chuỗi intern nằm trên heap (từ Java 7), không nằm trong Metaspace.

> Senior tip: luôn đặt {{MaxMetaspaceSize}} (mặc định không giới hạn) để lỗi lộ ra sớm, thay vì để process ăn hết RAM rồi bị OOMKilled. Với Groovy, nên cache script đã compile thay vì compile lại mỗi lần chạy.`
},
{
  id: 'qz-core-027', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
List<Integer> a = new ArrayList<>(List.of(1,2,3));
List<Integer> b = a.subList(1,3);
b.set(0, 99);
System.out.println(a);
~~~`,
  options: [`[1, 99, 3]`, `[1, 2, 3]`, `[99, 2, 3]`, `UnsupportedOperationException`],
  answer: 0,
  explain: `**Đáp án đúng: [1, 99, 3].**

### Vì sao đúng
subList là view, set ghi xuyên xuống list gốc. Index trong view tương ứng offset trong gốc, nên b.set(0) sửa a[1].

### Vì sao các phương án còn lại sai
- **[1,2,3]**: bỏ qua tính chất view.
- **[99,2,3]**: nhầm index.
- **UOE**: subList view hỗ trợ set.

> Senior tip: lưu subList lâu dài giữ nguyên list gốc, gây memory leak; dùng List.copyOf.`
},
{
  id: 'qz-modern-029', topic: 'modern', level: 'mid',
  q: `Text block (Java 15) sau cho kết quả gì?
~~~java
String s = """
    line1
    line2
    """;
System.out.println(s.lines().count());
~~~`,
  options: [`2`, `3`, `1`, `Lỗi biên dịch`],
  answer: 0,
  explain: `**Đáp án đúng: 2.**

### Vì sao đúng
Text block giữ newline; có hai dòng nội dung. Incidental whitespace bị loại bỏ theo common indent.

### Vì sao các phương án còn lại sai
- **3**: trailing newline? Text block kết thúc trước closing delimiter, không có newline thừa.
- **1**: text block không gộp dòng.
- **Lỗi biên dịch**: text block chuẩn từ Java 15.

> Senior tip: text block rất hợp JSON/SQL trong test; dùng stripIndent/translateEscapes khi cần.`
},
{
  id: 'qz-concurrency-027', topic: 'concurrency', level: 'mid',
  q: `Khi nào nên dùng ReentrantLock thay vì synchronized?`,
  options: [
    `Khi cần tryLock timeout, lock fairness, hoặc lock quanh I/O với virtual thread`,
    `Luôn luôn vì nhanh hơn`,
    `Khi cần lock trong constructor`,
    `Khi cần lock trên primitive`
  ],
  answer: 0,
  explain: `**Đáp án đúng: khi cần tính năng mở rộng.**

### Vì sao đúng
ReentrantLock hỗ trợ tryLock(timeout), lockInterruptibly, fairness, và không pin virtual thread khi block. synchronized đơn giản và đủ cho lock ngắn.

### Vì sao các phương án còn lại sai
- **Luôn nhanh hơn**: synchronized được tối ưu tốt, often faster cho lock ngắn.
- **Constructor**: không liên quan.
- **Primitive**: lock phải trên object.

> Senior tip: chọn synchronized mặc định; nâng lên ReentrantLock khi cần timeout/backpressure.`
},
{
  id: 'qz-core-028', topic: 'core', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
record Box(int v) {}
Box a = new Box(1);
Box b = new Box(1);
System.out.println(a == b);
System.out.println(a.equals(b));
System.out.println(a.hashCode() == b.hashCode());
~~~`,
  options: [
    `false true true`,
    `true true true`,
    `false false false`,
    `true false false`
  ],
  answer: 0,
  explain: `**Đáp án đúng: false true true.**

### Vì sao đúng
record tự sinh equals/hashCode dựa trên các component (ở đây là v), nên hai Box(1) bằng nhau và cùng hash. Nhưng a và b là hai object riêng biệt trên heap, nên a == b là false.

### Vì sao các phương án còn lại sai
- **true true true**: record không tự intern, == vẫn là so tham chiếu.
- **false false false**: equals/hashCode được sinh tự động, không phải identity.
- **true false false**: sai cả hai chiều.

> Senior tip: record là value object bất biến; dùng nó để tránh viết equals/hashCode thủ công và tránh lỗi contract.`
},
{
  id: 'qz-collections-027', topic: 'collections', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
Map<String, Integer> m = new HashMap<>();
m.put("a", 1);
m.put("b", 2);
m.merge("a", 10, Integer::sum);
m.computeIfAbsent("c", k -> 3);
System.out.println(m);
~~~`,
  options: [
    `{a=11, b=2, c=3}`,
    `{a=1, b=2, c=3}`,
    `{a=10, b=2, c=3}`,
    `Ném NullPointerException`
  ],
  answer: 0,
  explain: `**Đáp án đúng: {a=11, b=2, c=3}.**

### Vì sao đúng
- merge("a", 10, sum): key "a" đã có giá trị 1, remapping function sum(1,10)=11 → gán 11.
- computeIfAbsent("c", ...): key "c" chưa có → gọi function trả 3 → gán 3.
- "b" không bị chạm.

### Vì sao các phương án còn lại sai
- **{a=1,...}**: merge không bỏ qua key đã tồn tại; nó áp dụng function.
- **{a=10,...}**: merge cộng dồn, không thay thế.
- **NPE**: function không null và key không null, không ném.

> Senior tip: merge/computeIfAbsent/computeIfPresent là cách thay thế pattern "get rồi put" trong concurrent map; chúng nguyên tử trên ConcurrentHashMap.`
},
{
  id: 'qz-concurrency-028', topic: 'concurrency', level: 'senior',
  q: `Đoạn code sau có vấn đề gì?
~~~java
CompletableFuture<Integer> f = CompletableFuture.supplyAsync(() -> {
    if (true) throw new IllegalStateException("boom");
    return 1;
});
f.thenApply(x -> x + 1).exceptionally(e -> -1);
System.out.println(f.join());
~~~`,
  options: [
    `In ra -1`,
    `Ném CompletionException bọc IllegalStateException`,
    `In ra 0`,
    `Chương trình treo`
  ],
  answer: 1,
  explain: `**Đáp án đúng: ném CompletionException bọc IllegalStateException.**

### Vì sao đúng
- f là CompletableFuture gốc, chứa exception. thenApply/exceptionally tạo ra một CompletableFuture **mới** (chained), không sửa f.
- f.join() trả về kết quả của f gốc → ném CompletionException bọc exception gốc.
- Để lấy -1 phải gọi join() trên future chained (f.exceptionally(...)).

### Vì sao các phương án còn lại sai
- **-1**: chỉ future chained mới có giá trị -1, không phải f.
- **0**: không có nhánh nào trả về 0.
- **Treo**: join() chờ tới khi f hoàn thành (ở đây là hoàn thành với exception) rồi ném lỗi, không treo. Task chạy trên {{ForkJoinPool.commonPool()}} gồm daemon thread nên JVM vẫn thoát được.

> Senior tip: luôn lưu biến cho future đã nối chuỗi nếu cần xử lý exception, hoặc dùng whenComplete/handle để vừa log vừa trả giá trị. Nếu truyền executor riêng (ví dụ {{Executors.newFixedThreadPool}}) thì nhớ {{shutdown()}}: thread của pool đó không phải daemon, quên shutdown thì JVM không thoát.`
},
{
  id: 'qz-jvm-027', topic: 'jvm', level: 'senior',
  q: `Trong một mixed collection của G1, collection set (các region sẽ được dọn trong lần pause này) gồm những gì?`,
  options: [
    `Toàn bộ young region, cộng thêm một số old region được chọn theo thứ tự nhiều rác nhất trước, sao cho vừa với pause target`,
    `Chỉ các old region nhiều rác nhất; young region đợi tới lần young GC sau`,
    `Chỉ các humongous region, vì chúng chiếm nhiều bộ nhớ nhất`,
    `Mọi region của heap, theo thứ tự allocation`
  ],
  answer: 0,
  explain: `**Đáp án đúng: toàn bộ young cộng một phần old nhiều rác nhất.**

### Vì sao đúng
G1 chia heap thành các region cùng kích thước (1–32 MB). Mọi lần pause dọn rác (young hoặc mixed) đều dọn **tất cả** young region (eden và survivor). Sau một chu kỳ concurrent marking, G1 biết mỗi old region còn bao nhiêu dữ liệu sống; trong các mixed collection tiếp theo, nó thêm dần các old region có **nhiều rác nhất** (ít dữ liệu sống nhất nên copy rẻ nhất), trong giới hạn ước lượng sao cho pause không vượt {{MaxGCPauseMillis}}. "Garbage-First" chính là cách chọn old region này.

### Vì sao các phương án còn lại sai
- **Chỉ old region**: young region luôn nằm trong collection set.
- **Chỉ humongous**: humongous region (object lớn hơn nửa region) được thu hồi khi chết, thường từ lúc cleanup hoặc eager reclaim, chứ không phải tiêu chí của mixed collection.
- **Mọi region**: dọn toàn heap chỉ xảy ra ở Full GC, là trường hợp G1 cố tránh.

> Senior tip: các tham số {{G1MixedGCCountTarget}} và {{G1HeapWastePercent}} quyết định số lần mixed GC và lượng rác chấp nhận bỏ lại. Thấy Full GC trong log G1 thường nghĩa là marking bắt đầu quá muộn ({{InitiatingHeapOccupancyPercent}}) hoặc heap quá chật.`
},
{
  id: 'qz-modern-030', topic: 'modern', level: 'lead',
  q: `Team chuyển một service I/O-bound sang virtual thread (Java 21). Thực hành nào đúng? (Chọn 2)`,
  options: [
    `Không pool virtual thread: mỗi task một thread mới, ví dụ {{Executors.newVirtualThreadPerTaskExecutor()}}`,
    `Giới hạn truy cập tài nguyên khan hiếm (DB, API đối tác) bằng {{Semaphore}} hoặc kích thước connection pool, thay vì giới hạn số thread`,
    `Đặt pool virtual thread cố định bằng số core CPU để tránh quá tải`,
    `Lưu object nặng (ví dụ buffer lớn) trong {{ThreadLocal}} để tái sử dụng giữa các request như với thread pool thường`,
    `Chuyển cả tác vụ CPU-bound (nén ảnh, mã hoá) sang virtual thread vì chúng nhanh hơn platform thread`
  ],
  multi: true,
  answer: [0, 1],
  explain: `**Đáp án đúng: 0 và 1.**

### Vì sao đúng
- **Không pool**: virtual thread rất rẻ (stack nằm trên heap, chỉ lớn theo nhu cầu), tạo và huỷ gần như không tốn gì. Pool sinh ra để tiết kiệm thread đắt; pool virtual thread chỉ thêm phức tạp và giới hạn vô ích.
- **Giới hạn tài nguyên, không giới hạn thread**: trước đây kích thước thread pool vô tình đóng vai trò giới hạn tải. Khi mỗi request có một thread riêng thì giới hạn đó mất, và 10.000 request có thể cùng đổ vào DB. Hãy đặt giới hạn ngay tại tài nguyên: {{Semaphore}}, connection pool, rate limiter.

### Vì sao các phương án còn lại sai
- **Pool cố định bằng số core**: biến virtual thread thành platform thread đắt tiền; với I/O-bound, throughput bị chặn ở số core.
- **ThreadLocal để tái sử dụng**: mỗi task là một thread mới nên không có gì để tái dùng. Mỗi thread lại tạo object nặng của riêng nó, với hàng trăm nghìn thread thì tốn rất nhiều bộ nhớ. Muốn chia sẻ ngữ cảnh chỉ đọc, xem {{ScopedValue}} (chính thức từ JDK 25).
- **CPU-bound**: virtual thread không làm CPU chạy nhanh hơn; với việc tính toán thuần, platform thread pool cỡ bằng số core vẫn là lựa chọn đúng.

> Senior tip: trên JDK 21–23, nhớ kiểm tra pinning ({{synchronized}} quanh I/O) bằng JFR event {{jdk.VirtualThreadPinned}} trước khi rollout.`
},
{
  id: 'qz-collections-028', topic: 'collections', level: 'senior',
  q: `Một class key có {{hashCode()}} viết lỗi, luôn trả về cùng một số. Một {{HashMap}} mới tạo (capacity mặc định 16) lần lượt nhận 9 key khác nhau của class này. Khi put key thứ 9, HashMap làm gì?`,
  options: [
    'Đổi bin đó thành red-black tree ngay, vì bin đã vượt 8 node',
    'Resize table lên 32 thay vì treeify, vì table còn nhỏ hơn 64; mọi key vẫn rơi vào cùng một bin',
    'Ném {{IllegalStateException}} vì có quá nhiều collision trong một bin',
    'Không bao giờ treeify được vì class key không implements {{Comparable}}'
  ],
  answer: 1,
  explain: `**Đáp án đúng: resize lên 32, chưa treeify, vì table chưa đạt {{MIN_TREEIFY_CAPACITY}} = 64.**

### Vì sao đúng
Trong {{putVal}}, khi một bin dạng linked list vượt {{TREEIFY_THRESHOLD}} = 8 node, HashMap gọi {{treeifyBin}}. Nhưng {{treeifyBin}} kiểm tra trước: nếu table còn nhỏ hơn 64 thì nó **resize** thay vì treeify. Lý do thiết kế: bin dài ở table nhỏ thường chỉ là do table quá chật, nên nhân đôi table rẻ hơn và hiệu quả hơn dựng cây.

Với hashCode hằng số, resize không giúp gì: mọi key vẫn cùng hash nên vẫn chung một bin. Các lần put tiếp theo sẽ resize 32 → 64, và chỉ khi table đạt 64 thì bin mới thành tree. Tree lúc đó tìm theo hash trước, sau đó theo {{compareTo}} nếu key là Comparable. Nếu không phải Comparable, HashMap vẫn treeify (dùng {{tieBreakOrder}} để xếp chỗ khi chèn) nhưng khi tìm phải duyệt nhiều nhánh, gần như O(n).

### Vì sao các phương án còn lại sai
- **Treeify ngay**: bỏ qua điều kiện table phải ≥ 64.
- **Ném exception**: HashMap không bao giờ ném lỗi vì collision, nó chỉ chậm đi.
- **Không bao giờ treeify**: sai; key không Comparable vẫn được treeify, chỉ là tìm kiếm kém hiệu quả hơn.

### Ngưỡng cần nhớ
| Hằng số | Giá trị | Ý nghĩa |
|---|---|---|
| TREEIFY_THRESHOLD | 8 | list dài hơn thì xét treeify |
| UNTREEIFY_THRESHOLD | 6 | tree còn ≤ 6 node (khi resize tách bin) thì về lại list |
| MIN_TREEIFY_CAPACITY | 64 | table nhỏ hơn thì resize thay vì treeify |

> Senior tip: treeify là lưới an toàn chống hashCode tệ hoặc tấn công hash-flooding, không phải tính năng để dựa vào. Thấy CPU cao ở {{HashMap.getNode}} trong profile thì kiểm tra hashCode của key trước tiên.`
},
{
  id: 'qz-concurrency-029', topic: 'concurrency', level: 'senior', multi: true,
  q: `Hai thread dùng chung object có {{int data}} (thường) và {{volatile boolean ready}}:
~~~java
// Thread A
data = 42;
ready = true;

// Thread B
while (!ready) { }
System.out.println(data);
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'B chắc chắn in 42: ghi volatile {{ready}} happens-before lần đọc thấy {{true}}, và {{data = 42}} đứng trước nó theo program order',
    'Nếu bỏ {{volatile}} ở {{ready}}, B có thể lặp mãi hoặc in ra 0',
    'Chỉ cần khai báo {{data}} là volatile, còn {{ready}} để thường cũng đảm bảo B in 42',
    '{{volatile}} cấm mọi reordering trong toàn bộ chương trình',
    'Đảm bảo này chỉ có trên x86; trên ARM, B vẫn có thể in 0'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: 0 và 1.**

### Vì sao đúng
Java Memory Model định nghĩa quan hệ **happens-before (HB)**: nếu X HB Y thì mọi thứ X ghi đều nhìn thấy được ở Y. Có ba mắt xích:
1. Trong thread A: {{data = 42}} HB {{ready = true}} (program order).
2. Ghi volatile {{ready}} HB mọi lần đọc volatile {{ready}} **thấy giá trị đó**.
3. Trong thread B: lần đọc thấy {{true}} HB {{println(data)}}.

HB có tính bắc cầu, nên {{data = 42}} HB lần đọc {{data}} của B, và B in 42. Bỏ volatile thì mất mắt xích 2: JIT được phép đưa {{ready}} ra khỏi vòng lặp (đọc một lần rồi lặp mãi), và CPU hoặc compiler được phép đảo thứ tự hai lệnh ghi của A, nên B có thể in 0.

### Vì sao các phương án còn lại sai
- **Chỉ data volatile**: B đọc {{ready}} không volatile nên không có mắt xích HB nào; vòng lặp vẫn có thể không bao giờ thấy {{true}}.
- **Cấm mọi reordering**: volatile chỉ ràng buộc thứ tự quanh chính các truy cập volatile, không phải toàn chương trình.
- **Chỉ đúng trên x86**: JMM là đặc tả của ngôn ngữ; JVM phải giữ đúng đảm bảo này trên mọi kiến trúc (trên ARM nó chèn thêm memory barrier).

> Senior tip: các nguồn HB khác cũng hay gặp trong phỏng vấn: unlock một monitor HB lần lock sau trên cùng monitor; {{Thread.start()}} HB mọi lệnh trong thread mới; mọi lệnh trong thread HB lúc {{join()}} trả về. Busy-wait như ví dụ chỉ để minh hoạ; code thật dùng {{CountDownLatch}} hoặc {{CompletableFuture}}.`
},
{
  id: 'qz-concurrency-030', topic: 'concurrency', level: 'mid',
  q: `Hai thread, mỗi thread chạy {{count++}} 1000 lần trên field {{volatile int count}} (ban đầu 0). Sau khi cả hai {{join()}}, giá trị của {{count}} là gì?`,
  options: [
    'Có thể nhỏ hơn 2000, vì {{count++}} gồm đọc, cộng, ghi; volatile không làm ba bước đó thành nguyên tử',
    'Luôn đúng 2000, vì volatile làm mọi thread thấy giá trị mới nhất',
    'Có thể lớn hơn 2000 do ghi đè lặp',
    'Ném {{ConcurrentModificationException}} khi hai thread ghi cùng lúc'
  ],
  answer: 0,
  explain: `**Đáp án đúng: có thể nhỏ hơn 2000 (lost update).**

### Vì sao đúng
{{count++}} là ba thao tác: đọc {{count}}, cộng 1, ghi lại. Volatile đảm bảo mỗi lần đọc thấy lần ghi gần nhất, nhưng **không** khoá cả ba bước lại với nhau:
~~~text
A đọc 5      B đọc 5
A ghi 6      B ghi 6     → hai lần ++ nhưng chỉ tăng 1
~~~
Mỗi lần xen kẽ như vậy làm mất một lần tăng.

### Cách sửa
| Cách | Khi nào dùng |
|---|---|
| {{AtomicInteger.incrementAndGet()}} | đếm thông thường, dùng CAS |
| {{LongAdder}} | rất nhiều thread cùng tăng, chỉ thỉnh thoảng đọc tổng (metrics) |
| {{synchronized}} / {{ReentrantLock}} | cần cập nhật nhiều biến cùng lúc cho nhất quán |

### Vì sao các phương án còn lại sai
- **Luôn 2000**: nhầm visibility với atomicity.
- **Lớn hơn 2000**: mỗi lần ghi chỉ là giá trị đọc được cộng 1, nên kết quả không thể vượt tổng số lần tăng.
- **ConcurrentModificationException**: exception này do iterator của collection ném ra, không liên quan đến field.

> Senior tip: {{LongAdder}} chia bộ đếm thành nhiều cell để giảm tranh chấp CAS; dưới tải rất cao nó nhanh hơn {{AtomicLong}} nhiều lần, nhưng {{sum()}} không phải snapshot nguyên tử.`
},
{
  id: 'qz-concurrency-031', topic: 'concurrency', level: 'senior',
  q: `{{new ReentrantLock()}} (constructor không tham số). Thread T1 đang chờ trong hàng đợi của lock. Đúng lúc chủ lock vừa {{unlock()}}, thread T2 mới tới gọi {{lock()}}. Điều gì có thể xảy ra?`,
  options: [
    'T1 chắc chắn được lock trước, vì ReentrantLock mặc định là fair (FIFO)',
    'T2 sẽ bị ném {{IllegalMonitorStateException}} vì đã có thread đang chờ',
    'T2 có thể giành lock trước T1 (barging), vì mặc định là non-fair: T2 thử CAS lên {{state}} của AQS trước khi xếp hàng',
    'Gọi {{tryLock()}} trên lock fair luôn tôn trọng thứ tự hàng đợi'
  ],
  answer: 2,
  explain: `**Đáp án đúng: mặc định non-fair, T2 có thể chen ngang.**

### Vì sao đúng
{{ReentrantLock}} xây trên **AbstractQueuedSynchronizer (AQS)**: một biến {{volatile int state}} (0 là tự do, lớn hơn 0 là số lần chủ lock đã lock lại) cùng một hàng đợi FIFO các thread đang park. Ở chế độ non-fair (mặc định), {{lock()}} thử CAS {{state}} từ 0 lên 1 **ngay lập tức**, rồi mới xếp hàng nếu thất bại. T1 vừa được unpark còn phải tốn thời gian để chạy lại, nên T2 (đang chạy sẵn trên CPU) thường thắng.

Vì sao mặc định lại non-fair? Đánh thức một thread đang park tốn hàng chục micro giây, còn thread đang chạy lấy được lock thì không mất context switch nào. Nhờ vậy throughput cao hơn đáng kể; cái giá là một thread có thể bị chen ngang nhiều lần (starvation).

### Vì sao các phương án còn lại sai
- **Mặc định fair**: phải gọi {{new ReentrantLock(true)}} mới có fair.
- **IllegalMonitorStateException**: exception này chỉ xảy ra khi unlock một lock mình không giữ.
- **tryLock() tôn trọng fairness**: javadoc ghi rõ {{tryLock()}} không tham số giành lock ngay nếu lock đang trống, kể cả với lock fair. Muốn tôn trọng thứ tự thì dùng {{tryLock(0, TimeUnit.SECONDS)}}.

> Senior tip: fair lock thường chậm hơn nhiều dưới tải cao. Chỉ dùng khi có yêu cầu thật về công bằng (ví dụ không để request nào chờ quá lâu), và đo bằng benchmark trước khi đổi.`
},
{
  id: 'qz-concurrency-032', topic: 'concurrency', level: 'senior',
  q: `Service chạy **Java 21** dùng virtual thread cho mỗi request. Mỗi request gọi một method {{synchronized}}, trong đó có một truy vấn JDBC chặn khoảng 200 ms. Máy có 8 core. Dưới tải 5.000 request đồng thời, throughput rơi xuống chỉ khoảng 40 request/giây. Nguyên nhân và cách sửa?`,
  options: [
    'Virtual thread không chạy được JDBC, phải chuyển sang R2DBC',
    'Mỗi virtual thread chiếm 1 MB stack nên hết bộ nhớ',
    '{{Thread.sleep}} và I/O trong virtual thread luôn giữ chặt carrier thread',
    'Chặn I/O bên trong {{synchronized}} làm virtual thread bị **pin** vào carrier (chỉ có 8 carrier), nên chỉ 8 request chạy cùng lúc; sửa bằng {{ReentrantLock}} hoặc lên JDK 24+'
  ],
  answer: 3,
  explain: `**Đáp án đúng: pinning do synchronized trên JDK 21.**

### Vì sao đúng
Virtual thread chạy trên một pool nhỏ các **carrier thread** (mặc định bằng số core). Khi virtual thread chặn I/O, JVM **unmount** nó khỏi carrier để carrier chạy việc khác. Trên JDK 21–23 có một ngoại lệ: nếu nó đang ở trong {{synchronized}} (giữ monitor) hoặc trong native frame thì không unmount được và carrier bị giữ chặt (**pinned**). 8 carrier × (1000 ms / 200 ms) = 40 request/giây, đúng con số quan sát được.

### Cách xử lý
- Thay {{synchronized}} quanh đoạn chặn I/O bằng {{ReentrantLock}}: virtual thread unmount bình thường.
- Lên **JDK 24+**: JEP 491 cho virtual thread unmount được cả khi đang giữ monitor, nên {{synchronized}} không còn gây pin (gọi native và foreign function vẫn pin).
- Phát hiện: dùng event JFR {{jdk.VirtualThreadPinned}}; trên JDK 21–23 có thêm {{-Djdk.tracePinnedThreads=full}}.

### Vì sao các phương án còn lại sai
- **Không chạy được JDBC**: JDBC chặn I/O, vẫn chạy tốt trên virtual thread. Vấn đề ở đây là pinning chứ không phải JDBC.
- **1 MB stack**: stack của virtual thread nằm trên heap và chỉ lớn theo nhu cầu (vài KB), nên 5.000 thread là chuyện nhỏ.
- **sleep/I/O luôn pin**: sai; đây chính là những trường hợp unmount được.

> Senior tip: pool kết nối DB vẫn là giới hạn thật. 5.000 virtual thread cùng chờ một HikariCP 20 connection thì throughput vẫn bị giới hạn bởi 20 connection, nên phải chỉnh pool và timeout cho phù hợp.`
},
{
  id: 'qz-jvm-028', topic: 'jvm', level: 'senior',
  q: `GC log cho thấy một lần young GC chỉ tốn 5 ms, nhưng ứng dụng bị đứng gần 800 ms đúng thời điểm đó. Log {{-Xlog:safepoint}} báo phần "Reaching safepoint" khoảng 795 ms và "At safepoint" khoảng 5 ms. Giải thích hợp lý nhất?`,
  options: [
    'Time-to-safepoint dài: một thread chạy rất lâu mà không gặp điểm kiểm tra safepoint (ví dụ vòng lặp đếm lớn trong code đã JIT, hoặc copy mảng khổng lồ), mọi thread khác phải chờ nó',
    'Có một Full GC chạy ngầm mà không ghi log',
    'Thread đang chặn trong native/I/O giữ safepoint lại cho đến khi I/O xong',
    'Safepoint chỉ phục vụ GC nên pause phải đúng bằng thời gian GC; log bị sai'
  ],
  answer: 0,
  explain: `**Đáp án đúng: thời gian chờ để mọi thread tới safepoint (time-to-safepoint, TTSP) quá dài.**

### Vì sao đúng
Nhiều thao tác của JVM (phần stop-the-world của GC, deoptimization, một số lệnh chẩn đoán như thread dump) cần **mọi** thread Java dừng ở trạng thái an toàn, gọi là safepoint. JVM bật cờ yêu cầu, và mỗi thread tự dừng khi chạy tới một **safepoint poll** (JIT chèn poll ở cuối method và ở back-edge của vòng lặp). Pause người dùng thấy bằng thời gian chờ thread cuối cùng tới safepoint cộng với thời gian làm việc tại safepoint:
~~~text
Reaching safepoint ~795 ms   ← chờ thread chậm nhất
At safepoint        ~5 ms    ← GC thật sự chỉ tốn chừng này
~~~
Thủ phạm thường gặp là vòng lặp đếm ({{int i}}) rất dài: C2 từng bỏ poll trong loại vòng lặp này. Từ JDK 10, **loop strip mining** chia vòng lặp thành từng đoạn khoảng 1000 lần lặp và chèn poll giữa các đoạn, nên trường hợp này hiếm hơn nhưng chưa hết (copy mảng rất lớn, một số intrinsic).

### Vì sao các phương án còn lại sai
- **Full GC ngầm**: mọi lần GC đều có trong log GC; ở đây log đã cho thấy chính phần chờ safepoint.
- **Thread trong native/I/O**: thread đang chạy native được coi là đã an toàn (nó không đụng heap Java), nên không làm safepoint phải chờ.
- **Log sai**: safepoint còn dùng cho deopt, revoke lock, thread dump..., và pause luôn bao gồm cả TTSP.

> Senior tip: khi latency spike không khớp với GC pause, hãy bật {{-Xlog:safepoint*}} hoặc xem các event safepoint trong JFR. Async-profiler ở chế độ wall-clock giúp tìm thread chậm tới safepoint.`
},
{
  id: 'qz-jvm-029', topic: 'jvm', level: 'senior',
  q: `Interface {{Shape}} lúc đầu chỉ có một implementation được load là {{Circle}}; method nóng {{total(List<Shape>)}} gọi {{shape.area()}} và đã được C2 compile. Vài phút sau, lần đầu tiên một {{Square}} xuất hiện. {{-XX:+PrintCompilation}} in ra "made not entrant" cho {{total}} và latency tăng vọt trong chốc lát. Chuyện gì đã xảy ra?`,
  options: [
    'GC di chuyển object Circle nên code đã compile không còn hợp lệ',
    'C2 compile lỗi nên JVM tự khởi động lại compiler',
    'Deoptimization: C2 đã inline {{Circle.area()}} dựa trên giả định chỉ có một implementation; Square xuất hiện làm giả định sai, code bị bỏ, method quay về interpreter rồi được compile lại',
    'JVM tạm dừng để đọc file Square.class từ đĩa, và đó là toàn bộ chi phí'
  ],
  answer: 2,
  explain: `**Đáp án đúng: deoptimization vì giả định tối ưu bị phá.**

### Vì sao đúng
JIT tối ưu dựa trên những gì nó **quan sát** được, kèm theo các giả định:
1. Class Hierarchy Analysis (CHA) và type profile cho thấy chỉ có Circle, nên C2 **inline** thẳng {{Circle.area()}} (không còn virtual call), rồi tối ưu tiếp quanh đoạn đó.
2. Khi Square được load hoặc xuất hiện tại call site, giả định trên sai. JVM đánh dấu code đó **not entrant** (không cho lần gọi mới vào nữa); các frame đang chạy trong code đó được **deoptimize**, nghĩa là dựng lại trạng thái và chạy tiếp bằng interpreter.
3. Method chạy chậm ở interpreter và tier thấp một lúc, sau đó được compile lại với profile mới (bimorphic: kiểm tra kiểu rồi inline cả hai). Khoảng thời gian này chính là latency spike.

### Vì sao các phương án còn lại sai
- **GC di chuyển object**: GC cập nhật con trỏ trong code đã compile thông qua oop map; việc di chuyển object không làm code mất hiệu lực.
- **Compile lỗi**: đây là cơ chế bình thường, không phải lỗi.
- **Chỉ do đọc file**: load class rất rẻ; chi phí lớn nằm ở deopt và compile lại.

> Senior tip: đây là lý do benchmark phải warm-up với dữ liệu đa dạng như production (JMH), và vì sao call site **megamorphic** (từ 3 kiểu trở lên) không inline được. Ở đường code siêu nóng, giữ ít kiểu tại một call site giúp JIT tối ưu tốt hơn.`
},
{
  id: 'qz-jvm-030', topic: 'jvm', level: 'lead',
  q: `Service có heap 64 GB, SLA p99 latency 10 ms. Với G1, các mixed GC gây pause 80–150 ms. Dùng JDK 21. Lựa chọn nào hợp lý nhất?`,
  options: [
    'Giữ G1, đặt {{-XX:MaxGCPauseMillis=10}}; G1 sẽ đảm bảo không pause quá 10 ms',
    'Chuyển sang Parallel GC để tăng throughput',
    'Tăng heap lên 128 GB để G1 chạy ít lần hơn',
    'Chuyển sang Generational ZGC ({{-XX:+UseZGC -XX:+ZGenerational}} trên JDK 21): pause dưới 1 ms gần như không phụ thuộc kích thước heap, đổi lại tốn thêm CPU cho phần việc chạy song song và cần dư heap'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Generational ZGC.**

### Vì sao đúng
G1 chia heap thành region và gom rác theo thế hệ. Phần lớn công việc **di chuyển (evacuate)** object vẫn diễn ra trong pause, nên pause tăng theo lượng dữ liệu sống phải copy. ZGC làm cả việc đánh dấu lẫn di chuyển **song song** với ứng dụng, nhờ **colored pointers** và load barrier: thread nào đọc phải con trỏ cũ sẽ tự sửa nó. Pause chỉ còn vài thao tác ngắn, thường dưới 1 ms kể cả với heap hàng trăm GB.

Phiên bản: JDK 21 có Generational ZGC qua cờ {{-XX:+ZGenerational}}; JDK 23 bật generational mặc định; JDK 24 bỏ hẳn chế độ non-generational.

### Trade-off
| | G1 | Generational ZGC |
|---|---|---|
| Pause | 10–200 ms tuỳ live set | thường dưới 1 ms |
| CPU | ít hơn | tốn thêm CPU cho GC chạy song song |
| Heap | gọn hơn | cần dư heap để GC kịp dọn |
| Throughput | thường cao hơn một chút | thấp hơn một chút |

### Vì sao các phương án còn lại sai
- **MaxGCPauseMillis=10**: chỉ là **mục tiêu**; G1 cố gắng đạt nhưng không đảm bảo, đặt quá thấp còn làm GC chạy dày hơn.
- **Parallel GC**: mọi việc đều stop-the-world, pause với 64 GB sẽ lên tới hàng giây.
- **Tăng heap**: GC ít lần hơn nhưng mỗi lần copy nhiều hơn; không giải quyết được pause.

> Senior tip: trước khi đổi GC, kiểm tra xem pause có thật sự đến từ GC không (xem time-to-safepoint, allocation rate). Khi chuyển sang ZGC, theo dõi "Allocation Stall" trong log: đó là dấu hiệu heap quá chật.`
},
{
  id: 'qz-jvm-031', topic: 'jvm', level: 'senior',
  q: `Method nóng sau chạy hàng triệu lần mỗi giây, nhưng JFR gần như không ghi nhận allocation nào của {{Point}}:
~~~java
double dist(int x1, int y1, int x2, int y2) {
    Point p = new Point(x2 - x1, y2 - y1);   // không lưu ra ngoài
    return Math.sqrt(p.x() * p.x() + p.y() * p.y());
}
~~~
Vì sao?`,
  options: [
    'Escape analysis của C2 thấy {{p}} không thoát ra khỏi method, nên dùng scalar replacement: thay object bằng các biến cục bộ hoặc thanh ghi, không cấp phát trên heap',
    'HotSpot cấp phát {{Point}} trên stack của thread thay vì heap',
    'Cấp phát trong TLAB nên JFR không tính là allocation',
    'JVM cache sẵn các {{Point}} nhỏ giống Integer cache'
  ],
  answer: 0,
  explain: `**Đáp án đúng: scalar replacement nhờ escape analysis.**

### Vì sao đúng
C2 phân tích xem object có **thoát** khỏi method không: có được trả về, gán vào field hoặc static, hay truyền cho method không được inline hay không. {{p}} chỉ dùng tại chỗ nên không thoát. Khi đó C2 **phân rã object thành các field** ({{x}}, {{y}} thành hai biến local), xoá hẳn lệnh {{new}}: không có header, không cấp phát, không tạo việc cho GC. Escape analysis còn cho phép **bỏ lock** (lock elision) trên object không thoát.

### Vì sao các phương án còn lại sai
- **Cấp phát trên stack**: đây là hiểu lầm phổ biến. HotSpot không cấp phát cả object trên stack; nó làm scalar replacement, nghĩa là object không còn tồn tại.
- **TLAB**: TLAB chỉ là vùng heap riêng của thread để cấp phát nhanh; object trong TLAB vẫn là allocation thật và JFR vẫn lấy mẫu (event allocation trong và ngoài TLAB).
- **Cache như Integer**: không có cơ chế nào như vậy cho class tự viết.

### Khi nào tối ưu này không xảy ra
- Method chưa được C2 compile (chạy ở interpreter hoặc C1).
- Object được truyền vào một method không inline được (quá lớn, megamorphic).
- Đường code phức tạp làm object thoát ở một nhánh nào đó.

> Senior tip: đừng phá thiết kế hướng đối tượng để "tránh new" khi chưa đo. Dùng JMH với {{-prof gc}} để xem số byte cấp phát mỗi lần gọi; nhiều object tạm thực tế không tốn gì nhờ escape analysis.`
},
{
  id: 'qz-core-029', topic: 'core', level: 'senior',
  q: `Class {{A}} có static initializer đọc {{B.X}}, class {{B}} có static initializer đọc {{A.Y}} (X, Y không phải hằng số compile-time). Thread 1 dùng A lần đầu, đúng lúc đó thread 2 dùng B lần đầu. Điều gì có thể xảy ra?`,
  options: [
    'Static initializer của mỗi class chạy hai lần, mỗi thread một lần',
    'Luôn chạy xong, chỉ là một bên thấy giá trị mặc định (0/null) của field bên kia',
    'Deadlock: thread 1 giữ khoá khởi tạo của A và chờ B, thread 2 giữ khoá của B và chờ A; hai thread treo vĩnh viễn',
    'JVM phát hiện vòng lặp và ném {{ExceptionInInitializerError}}'
  ],
  answer: 2,
  explain: `**Đáp án đúng: deadlock khi khởi tạo class.**

### Vì sao đúng
JLS 12.4.2 đảm bảo mỗi class chỉ được khởi tạo **một lần** cho mỗi classloader. Cách làm: thread khởi tạo class giữ một khoá khởi tạo, thread khác muốn dùng class đó phải **chờ** tới khi khởi tạo xong. Quy trình:
~~~text
T1: bắt đầu khởi tạo A  → chạy <clinit> của A → cần B → chờ (T2 đang khởi tạo B)
T2: bắt đầu khởi tạo B  → chạy <clinit> của B → cần A → chờ (T1 đang khởi tạo A)
~~~
Hai thread chờ nhau mãi. Khó chẩn đoán vì không có {{synchronized}} nào trong code. Ở jstack, hai thread cùng kẹt trong {{<clinit>}} và thường không có dòng "Found one Java-level deadlock".

Nếu chỉ có **một** thread, JVM cho phép thread đang khởi tạo A dùng lại A (khởi tạo lồng nhau), nên không treo; khi đó mới xảy ra chuyện thấy giá trị mặc định 0/null.

### Vì sao các phương án còn lại sai
- **Chạy hai lần**: trái với đảm bảo "chỉ một lần" của JLS.
- **Luôn chạy xong**: chỉ đúng khi cùng một thread; với hai thread thì có thể deadlock.
- **JVM phát hiện vòng lặp**: JVM không phát hiện; {{ExceptionInInitializerError}} chỉ xuất hiện khi chính static initializer ném exception.

> Senior tip: giữ static initializer đơn giản, không gọi chéo giữa các class. Idiom lazy holder (một static nested class {{Holder}} chứa {{static final X INSTANCE = new X();}}) dựa đúng vào đảm bảo khởi tạo một lần và thread-safe của JLS.`
},
{
  id: 'qz-jvm-032', topic: 'jvm', level: 'senior',
  q: `Heap dump của service parse JSON cho thấy khoảng 30% heap là các String có nội dung trùng nhau ("ACTIVE", "VN", tên thành phố…) và sống lâu. Bật {{-XX:+UseStringDeduplication}} thì điều gì xảy ra?`,
  options: [
    'Các String trùng nội dung được gộp thành cùng một object, nên {{a == b}} trả về true',
    'Mọi String đều được tự động {{intern()}}',
    'Chỉ có tác dụng với String literal trong source code',
    'GC tìm các String sống đủ lâu có cùng nội dung và cho chúng **dùng chung một mảng byte[]**; các object String vẫn khác nhau'
  ],
  answer: 3,
  explain: `**Đáp án đúng: dùng chung mảng byte[] bên dưới, object String vẫn tách biệt.**

### Vì sao đúng
Một String gồm object String (header, hash, coder) và một mảng {{byte[]}} chứa ký tự, thường là phần tốn bộ nhớ nhất. Khi bật deduplication, GC ghi nhận các String đã sống qua một số lần GC (mặc định 3, chỉnh bằng {{StringDeduplicationAgeThreshold}}), rồi một thread nền tra bảng băm: String nào có nội dung trùng thì trỏ field {{value}} sang mảng đã có, và mảng cũ thành rác.
- Ban đầu chỉ G1 hỗ trợ; từ JDK 18 có thêm Serial, Parallel và ZGC.
- Không thay đổi ngữ nghĩa: {{==}} vẫn so sánh hai object khác nhau.

### Vì sao các phương án còn lại sai
- **Gộp object, == true**: chỉ mảng ký tự dùng chung; danh tính object giữ nguyên, nên code không bị đổi hành vi.
- **Tự intern**: intern trả về object canonical trong StringTable và phải gọi tường minh; dedup là cơ chế khác, chạy ngầm và chỉ với String sống lâu.
- **Chỉ với literal**: literal vốn đã được intern sẵn; dedup nhắm vào String tạo lúc chạy (parse JSON, đọc DB).

> Senior tip: dedup tốn thêm CPU nền và chỉ hiệu quả khi String sống lâu. Với dữ liệu tập giá trị nhỏ đã biết trước (status, mã nước), chuyển sang enum hoặc tự chuẩn hoá khi parse (Jackson có {{InternCache}} cho tên field) thường tiết kiệm hơn.`
},
{
  id: 'qz-concurrency-033', topic: 'concurrency', level: 'lead', multi: true,
  q: `Class sau được thread A tạo rồi gán vào field dùng chung {{static Config current}} (field thường, không đồng bộ); thread B đọc {{current.timeout()}}:
~~~java
class Config {
    private int timeout;
    Config(int t) { this.timeout = t; }
    int timeout() { return timeout; }
}
~~~
B có thể thấy {{current}} khác null nhưng {{timeout}} bằng 0. Thay đổi nào **đảm bảo** B thấy đúng giá trị? (Chọn 3)`,
  options: [
    'Đánh dấu field {{timeout}} là {{final}} (và constructor không để lộ {{this}} ra ngoài)',
    'Khai báo {{current}} là {{volatile}}',
    'Thay {{current}} bằng {{AtomicReference<Config>}} và dùng {{set}}/{{get}}',
    'Cho B {{Thread.sleep(100)}} trước khi đọc',
    'Đánh dấu {{timeout()}} là {{synchronized}}, còn phép gán {{current}} vẫn không đồng bộ'
  ],
  answer: [0, 1, 2],
  explain: `**Đáp án đúng: 0, 1, 2.**

### Vì sao lỗi xảy ra
Không có quan hệ happens-before giữa A và B, nên compiler hoặc CPU được phép đảo thứ tự: ghi tham chiếu vào {{current}} **trước** khi ghi {{timeout}}. B thấy object rồi nhưng field vẫn là giá trị mặc định. Đây là **unsafe publication**.

### Vì sao đúng
- **final field**: JMM có đảm bảo riêng cho final. Thread nào thấy tham chiếu tới object (sau khi constructor chạy xong) thì chắc chắn thấy giá trị final đã gán trong constructor, kể cả khi bản thân tham chiếu được publish không an toàn. Điều kiện: {{this}} không bị lộ ra ngoài trong lúc constructor đang chạy.
- **volatile current**: ghi volatile happens-before lần đọc volatile thấy giá trị đó, nên mọi lệnh ghi trước nó (kể cả trong constructor) đều được nhìn thấy.
- **AtomicReference**: {{set}}/{{get}} có ngữ nghĩa bộ nhớ của volatile.

### Vì sao các phương án còn lại sai
- **sleep**: không tạo happens-before; chỉ làm lỗi khó tái hiện hơn.
- **synchronized ở getter**: happens-before của monitor chỉ có khi **cả hai bên** dùng cùng một khoá. Phía ghi không giữ khoá đó, nên không có đảm bảo nào.

> Senior tip: các cách publish an toàn khác: gán trong static initializer, đặt vào collection thread-safe ({{ConcurrentHashMap}}, {{BlockingQueue}}), hoặc ghi và đọc trong cùng một khoá. Object immutable (mọi field final) là cách đơn giản nhất để khỏi phải nghĩ tới chuyện này.`
},
{
  id: 'qz-collections-029', topic: 'collections', level: 'lead',
  q: `Nhiều thread cùng dùng đoạn code sau để giới hạn cache dựa trên {{ConcurrentHashMap}} ở 1000 phần tử:
~~~java
if (cache.size() < 1000) {
    cache.put(key, value);
}
~~~
Sau một thời gian, cache có 1.180 phần tử. Vì sao?`,
  options: [
    'Kiểm tra rồi mới làm (check-then-act) không nguyên tử: nhiều thread cùng thấy size dưới 1000 rồi cùng put; ngoài ra {{size()}} chỉ là ước lượng khi đang có cập nhật song song',
    '{{size()}} khoá toàn bộ map, nên lỗi phải nằm ở chỗ khác',
    'ConcurrentHashMap tự chặn put khi đạt ngưỡng, nên 1.180 là do bug của JDK',
    'Hai thread put cùng lúc khiến ConcurrentHashMap ném {{ConcurrentModificationException}} và nhân đôi phần tử'
  ],
  answer: 0,
  explain: `**Đáp án đúng: race check-then-act, cộng với size() không phải snapshot.**

### Vì sao đúng
Mỗi thao tác của {{ConcurrentHashMap}} riêng lẻ thì thread-safe, nhưng **chuỗi hai thao tác** thì không:
~~~text
T1: size() = 999 → OK      T2: size() = 999 → OK
T1: put(k1)                T2: put(k2)          → 1001
~~~
Thêm nữa, {{size()}} cộng một bộ đếm chia thành nhiều cell (giống {{LongAdder}}) mà không khoá map. Khi đang có put/remove song song, kết quả chỉ là ước lượng tại thời điểm đọc. Javadoc cũng khuyên dùng {{mappingCount()}} (trả về long) thay cho {{size()}}.

### Cách làm đúng
- Dùng cache có giới hạn sẵn: Caffeine với {{maximumSize(1000)}} (đuổi bớt theo tần suất truy cập), đúng thứ mà đoạn code trên cố tự làm.
- Nếu bắt buộc tự làm: giữ chỗ trước bằng {{AtomicInteger}} hoặc {{Semaphore}}, chỉ put khi giữ được chỗ, rồi trả lại chỗ khi remove.

### Vì sao các phương án còn lại sai
- **size() khoá map**: ConcurrentHashMap (từ Java 8) không có khoá toàn map; {{size()}} không khoá gì cả.
- **Tự chặn ở ngưỡng**: ConcurrentHashMap không có khái niệm giới hạn số phần tử.
- **ConcurrentModificationException**: iterator của ConcurrentHashMap là weakly consistent và không bao giờ ném exception này; key trùng thì bị ghi đè chứ không nhân đôi.

> Senior tip: mọi quyết định kiểu "đọc rồi ghi" trên map dùng chung nên dùng thao tác nguyên tử có sẵn: {{putIfAbsent}}, {{computeIfAbsent}}, {{merge}}. Hàm truyền vào {{compute*}} phải ngắn, vì nó chạy trong lúc giữ khoá của bin.`
},
{
  id: 'qz-jvm-033', topic: 'jvm', level: 'mid',
  q: `Với Compact Strings (mặc định từ Java 9), String nào dưới đây được lưu với coder **UTF16** (2 byte cho mỗi ký tự)?`,
  options: [
    '"café"',
    '"Hà Nội"',
    '"ORDER-2026-001"',
    '"Über"'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Hà Nội".**

### Vì sao đúng
Từ Java 9 (JEP 254), String lưu ký tự trong {{byte[] value}} kèm field {{coder}}:
- **LATIN1**: mọi ký tự nằm trong U+0000–U+00FF → 1 byte mỗi ký tự.
- **UTF16**: chỉ cần **một** ký tự nằm ngoài vùng đó → cả chuỗi dùng 2 byte mỗi ký tự.

"Hà Nội": 'à' (U+00E0) vẫn thuộc Latin-1, nhưng 'ộ' (U+1ED9) thì không, nên cả chuỗi là UTF16. Phần lớn chuỗi tiếng Việt có dấu đều rơi vào trường hợp này, vì dấu thanh tiếng Việt chủ yếu nằm ở vùng U+1Exx.

### Vì sao các phương án còn lại sai
- **"café"**: 'é' là U+00E9, thuộc Latin-1.
- **"ORDER-2026-001"**: toàn ASCII, thuộc Latin-1.
- **"Über"**: 'Ü' là U+00DC, thuộc Latin-1.

### Hệ quả thực tế
- Service chủ yếu giữ chuỗi ASCII (id, mã, JSON key) thường giảm đáng kể dung lượng String khi lên Java 9+.
- Dữ liệu tiếng Việt có dấu vẫn tốn 2 byte mỗi ký tự trong bộ nhớ, khác với lúc mã hoá UTF-8 khi gửi qua mạng.
- Có thể tắt bằng {{-XX:-CompactStrings}}, nhưng hiếm khi cần.

> Senior tip: khi ước lượng heap cho cache chứa nhiều text tiếng Việt, đừng tính theo số byte UTF-8 trong DB; trong JVM mỗi ký tự tốn 2 byte, cộng thêm khoảng 40 byte cho object String và header của mảng.`
},
{
  id: 'qz-core-030', topic: 'core', level: 'senior',
  q: `Để "tiết kiệm bộ nhớ", một service gọi {{userId.intern()}} cho mọi request (hàng triệu userId gần như không trùng nhau). Chạy trên Java 17. Đánh giá nào đúng nhất?`,
  options: [
    'Gây OutOfMemoryError: PermGen vì chuỗi intern nằm trong PermGen',
    'Chuỗi đã intern không bao giờ được GC thu hồi, nên heap chắc chắn tràn',
    '{{intern()}} trả về một bản sao mới nên càng tốn bộ nhớ gấp đôi',
    'Gần như không tiết kiệm gì vì userId hiếm khi trùng, còn tốn CPU tra bảng StringTable mỗi request; chuỗi intern nằm trên heap và vẫn được GC khi không còn ai tham chiếu'
  ],
  answer: 3,
  explain: `**Đáp án đúng: lợi ít, hại nhiều; nhưng không có OOM PermGen.**

### Vì sao đúng
{{intern()}} tra chuỗi trong **StringTable** (bảng băm của JVM): đã có chuỗi bằng nội dung thì trả về object có sẵn, chưa có thì thêm vào. Nó chỉ tiết kiệm bộ nhớ khi **rất nhiều chuỗi trùng nhau** cùng sống lâu. Với userId gần như duy nhất:
- Mỗi request tốn thêm một lần tính hash và tra bảng có tranh chấp giữa các thread.
- Bảng phình theo số chuỗi; GC phải dọn các entry chết, làm tăng thời gian GC.
- Hầu như không có chuỗi nào được dùng chung.

Lịch sử: từ Java 7, chuỗi intern nằm trên **heap** (trước đó ở PermGen); Java 8 bỏ hẳn PermGen. Chuỗi intern được GC thu hồi như object thường khi không còn tham chiếu.

### Vì sao các phương án còn lại sai
- **OOM PermGen**: Java 17 không còn PermGen.
- **Không bao giờ được GC**: sai từ Java 7; chuỗi intern không còn ai tham chiếu vẫn được thu hồi.
- **Trả về bản sao mới**: ngược lại, nó trả về bản canonical đã có (hoặc chính chuỗi đó nếu là lần đầu).

> Senior tip: muốn giảm chuỗi trùng thì đo trước bằng heap dump (Eclipse MAT có báo cáo chuỗi trùng). Tập giá trị nhỏ thì dùng enum hoặc một map chuẩn hoá có giới hạn; chuỗi sống lâu và trùng nhiều thì bật {{-XX:+UseStringDeduplication}}. Kích thước bảng chỉnh bằng {{-XX:StringTableSize}} nếu thật sự phải intern nhiều.`
},
{
  id: 'qz-primer-011', topic: 'primer', level: 'senior',
  q: 'Một trang quản trị gọi {{GET /reports/generate?month=10}} để tạo báo cáo và gửi email cho quản lý. Browser đôi khi tải trước request này, khiến email gửi hai lần. Thiết kế nào đúng nhất?',
  options: [
    'Giữ GET và chỉ thêm header Cache-Control: no-cache để browser không tải trước',
    'Đổi GET thành PUT vì PUT luôn gửi dữ liệu lên server',
    'Dùng POST để yêu cầu tạo báo cáo; nếu việc tạo cần chạy lâu, trả về mã job rồi dùng GET riêng để xem trạng thái hoặc tải kết quả',
    'Giữ GET nhưng đổi tên tham số month để request không bị cache'
  ],
  answer: 2,
  explain: `**Đáp án đúng: dùng POST cho thao tác tạo báo cáo.**

### Cái gì đang xảy ra?
{{GET}} được thiết kế để đọc tài nguyên, chẳng hạn xem danh sách báo cáo. Một đặc tính quan trọng là GET phải **safe**: chỉ đọc, không gây thay đổi nghiệp vụ như trừ tiền, gửi email hay tạo đơn. Browser, proxy hoặc crawler có thể tải trước GET để trang mở nhanh; cache cũng có thể gửi lại request. Vì thế không được đặt hành động có tác dụng phụ vào GET.

{{POST}} phù hợp khi client yêu cầu server thực hiện một hành động hoặc tạo một tài nguyên mới. Ví dụ, server có thể trả {{202 Accepted}} cùng mã job nếu xử lý chưa xong; sau đó client gọi GET trên đường dẫn trạng thái job. GET lúc này chỉ đọc tiến độ hoặc kết quả.

### Vì sao các phương án còn lại sai
- **Cache-Control: no-cache**: chỉ ảnh hưởng cách cache kiểm tra/tái sử dụng response; không biến GET thành thao tác an toàn và không ngăn mọi client tự gửi lại request.
- **Đổi thành PUT**: PUT thường dùng để tạo hoặc thay thế trạng thái tại một URI đã biết và có ngữ nghĩa idempotent. Nó không phải lựa chọn chung cho hành động tạo job có URI do server cấp.
- **Đổi tên tham số**: request vẫn là GET có tác dụng phụ. Thay URL chỉ né một cache cụ thể, không sửa hợp đồng HTTP.

> Senior tip: thiết kế endpoint theo tác dụng nghiệp vụ, không theo việc frontend tình cờ gửi một lần. GET chỉ nên đọc; khi POST có thể bị retry, thiết kế thêm cơ chế chống tạo trùng phù hợp với nghiệp vụ.`
},
{
  id: 'qz-primer-012', topic: 'primer', level: 'lead', multi: true,
  q: 'Java service ghi hai lần vào một TCP socket; server đọc dữ liệu qua {{InputStream}}. Hai phát biểu nào mô tả TCP chính xác? (Chọn 2)',
  options: [
    'TCP cung cấp luồng byte có thứ tự và truyền lại dữ liệu bị mất trong phạm vi kết nối còn hoạt động',
    'Mỗi lần client gọi write() thì server luôn nhận đúng một lần read() tương ứng',
    'TCP tự hiểu cấu trúc JSON và đảm bảo server đã thực hiện giao dịch đúng một lần',
    'TCP là luồng byte: ranh giới giữa hai lần write() không được giữ nguyên, nên giao thức ứng dụng cần quy định cách tách message',
    'Nếu socket connect() thành công thì mọi request nghiệp vụ phía server chắc chắn đã được xử lý'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: TCP đảm bảo luồng byte có thứ tự, nhưng không giữ ranh giới message.**

### TCP giúp gì?
{{TCP}} (Transmission Control Protocol) là giao thức truyền tải tạo kết nối giữa hai đầu. Nó đánh số các byte, xác nhận dữ liệu đã nhận và truyền lại phần bị mất khi có thể. Ứng dụng thường thấy dữ liệu theo đúng thứ tự đã gửi, nhưng chỉ thấy một **luồng byte liên tục**, không thấy từng lần gọi {{write()}} của bên kia.

Ví dụ client ghi {{HELLO}} rồi {{WORLD}}. Server có thể đọc {{HELLOWORLD}} trong một lần, hoặc {{HE}} rồi {{LLOWO}} rồi {{RLD}}. Cả hai đều hợp lệ. Giao thức ứng dụng cần tự định ranh giới, chẳng hạn dùng dấu xuống dòng, độ dài cố định, hoặc gửi độ dài message trước nội dung. HTTP cũng định nghĩa cách tổ chức request/response ở tầng ứng dụng.

### Vì sao từng phương án đúng hoặc sai
- **Đúng: luồng có thứ tự và có truyền lại.** Đây là các đặc tính cốt lõi của TCP trong khi kết nối còn tồn tại; nếu kết nối đứt thì ứng dụng vẫn phải xử lý lỗi.
- **Sai: một write tương ứng một read.** Socket không bảo toàn ranh giới lần ghi; giả định này thường làm parser lỗi khi message bị chia nhỏ hoặc gộp.
- **Sai: TCP hiểu JSON và xử lý đúng một lần.** TCP không biết JSON, đơn hàng hay database. Nó chỉ chuyển byte; tính đúng một lần là trách nhiệm của giao thức và logic ứng dụng.
- **Đúng: ứng dụng phải định khung message.** Nếu không, bên nhận không biết một message kết thúc ở đâu.
- **Sai: connect thành công không chứng minh request đã xử lý.** Kết nối chỉ cho biết bắt tay TCP hoàn tất; server có thể chưa nhận request, đã nhận nhưng chưa xử lý, hoặc xử lý xong nhưng response bị mất.

> Senior tip: khi đọc socket, luôn xử lý trường hợp read trả ít byte hơn mong đợi; đừng giả định một lần đọc lấy đủ một message.`
},
{
  id: 'qz-primer-013', topic: 'primer', level: 'mid',
  q: 'Một dịch vụ cần công bố địa chỉ để cả máy chỉ hỗ trợ IPv4 và máy hỗ trợ IPv6 đều tìm được. Loại DNS record nào mô tả đúng địa chỉ mỗi loại?',
  options: [
    'A cho IPv4 và AAAA cho IPv6',
    'CNAME cho IPv4 và MX cho IPv6',
    'AAAA cho IPv4 và A cho IPv6',
    'TXT cho cả IPv4 lẫn IPv6 vì DNS chỉ lưu văn bản'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A ánh xạ tên sang địa chỉ IPv4, AAAA ánh xạ tên sang địa chỉ IPv6.**

### DNS làm nhiệm vụ gì?
{{DNS}} (Domain Name System) giống danh bạ: ứng dụng hỏi địa chỉ gắn với tên như {{api.example.com}} để biết tới đâu cần kết nối. DNS trả về các bản ghi có kiểu khác nhau; kiểu bản ghi cho biết dữ liệu trả về có ý nghĩa gì.

- {{A}} chứa địa chỉ IPv4, ví dụ {{192.0.2.10}}.
- {{AAAA}} chứa địa chỉ IPv6, ví dụ {{2001:db8::10}}.
- Resolver (thành phần đi hỏi DNS thay cho ứng dụng) có thể hỏi cả hai loại; hệ điều hành hoặc client chọn địa chỉ phù hợp với mạng và chính sách kết nối.

### Vì sao các phương án còn lại sai
- **CNAME cho IPv4, MX cho IPv6**: CNAME là bí danh trỏ tới một tên DNS khác, không chứa địa chỉ IP. MX chỉ định máy nhận email cho domain.
- **Đảo A và AAAA**: chữ A gắn với IPv4; AAAA là dạng mở rộng để chứa địa chỉ IPv6 dài hơn.
- **TXT cho địa chỉ**: TXT chứa dữ liệu văn bản phục vụ cấu hình/xác minh, không phải record địa chỉ mà client dùng để kết nối.

> Senior tip: khi một số người dùng truy cập được còn số khác không, kiểm tra cả A và AAAA. Một IPv6 record sai có thể khiến client ưu tiên đường IPv6 lỗi dù IPv4 vẫn hoạt động.`
},
{
  id: 'qz-primer-014', topic: 'primer', level: 'mid',
  q: 'Bạn chỉ muốn đưa hai thay đổi trong một file lên commit, còn phần sửa dở khác trong cùng file chưa sẵn sàng. Cách làm nào cho phép chọn từng phần thay đổi?',
  options: [
    '{{git commit -a}} để Git tự chọn các dòng đã hoàn tất',
    '{{git stash}} toàn bộ file rồi commit phần còn lại từ stash',
    '{{git reset --hard}} để bỏ các dòng chưa muốn commit',
    'Dùng {{git add -p}} để chọn từng hunk vào staging area, kiểm tra bằng {{git diff --cached}}, rồi commit'
  ],
  answer: 3,
  explain: `**Đáp án đúng: dùng {{git add -p}} để stage từng phần.**

### Ba vùng cần phân biệt
Git có thể hình dung qua ba vùng: thư mục làm việc chứa nội dung bạn đang sửa; **staging area** (vùng chuẩn bị) chứa chính xác thay đổi dự định đưa vào commit; commit là ảnh chụp lịch sử đã lưu. {{git add -p}} hiển thị từng nhóm dòng thay đổi, gọi là hunk, để bạn chọn nhóm nào được đưa vào staging.

~~~bash
git add -p src/OrderService.java
git diff --cached
git commit -m "Handle order validation"
~~~

### Vì sao các phương án còn lại sai
- **git commit -a**: tự stage thay đổi của file đã được Git theo dõi, thường là toàn bộ thay đổi của file đó; không cho chọn từng hunk.
- **git stash toàn bộ**: cất thay đổi để làm việc sau, nhưng không tự chia đúng hai phần muốn commit; có thể dùng stash -p nhưng thao tác stage tương ứng trực tiếp hơn.
- **git reset --hard**: xoá thay đổi chưa commit trong working tree; đây là thao tác phá huỷ nội dung, không phải cách tách commit.
- **git add -p và diff --cached**: chỉ phần đã chọn vào staging được commit; xem diff staged trước giúp phát hiện lỡ chọn nhầm.

> Senior tip: commit nhỏ, mỗi commit một mục đích giúp review và revert dễ hơn. Trước khi commit, xem cả {{git diff}} (chưa stage) lẫn {{git diff --cached}} (sẽ commit).`
},
{
  id: 'qz-primer-015', topic: 'primer', level: 'mid',
  q: 'Máy Linux báo gần hết dung lượng ổ đĩa. Bạn muốn biết filesystem nào đầy và riêng thư mục {{/var/log}} đang chiếm bao nhiêu. Cặp lệnh nào phù hợp?',
  options: [
    '{{du -h}} để xem filesystem đầy, {{df -h /var/log}} để xem kích thước thư mục',
    '{{df -h}} xem mức dùng của filesystem; {{du -sh /var/log}} cộng dung lượng các file trong thư mục',
    '{{free -h}} xem filesystem và {{ps aux}} cộng dung lượng file log',
    '{{ls -l /var/log}} cho tổng dung lượng đĩa còn trống và dung lượng thư mục con'
  ],
  answer: 1,
  explain: `**Đáp án đúng: {{df}} cho filesystem, {{du}} cho thư mục.**

### Khác nhau ở đối tượng được đo
{{df}} viết tắt của disk free, báo dung lượng tổng, đã dùng và còn trống của filesystem (hệ thống file được mount vào một đường dẫn). Dùng {{df -h}} để hiển thị đơn vị dễ đọc như GiB.

{{du}} viết tắt của disk usage, đi qua các file/thư mục để cộng dung lượng chúng chiếm. {{du -sh /var/log}} trả một con số gọn cho cả cây thư mục đó. Hai kết quả có thể lệch: file đã bị xoá nhưng tiến trình vẫn mở file sẽ không còn xuất hiện trong {{du}}, nhưng dung lượng vẫn bị giữ trên filesystem nên {{df}} vẫn báo đã dùng.

### Vì sao các phương án còn lại sai
- **Đảo du và df**: {{du}} không báo tổng chỗ trống của filesystem; {{df}} không tính riêng kích thước mọi file trong thư mục theo cách đó.
- **free và ps**: {{free}} đo bộ nhớ RAM/swap; {{ps}} liệt kê tiến trình. Chúng không cho biết dung lượng filesystem.
- **ls -l**: hiển thị metadata từng mục trong thư mục, không đệ quy cộng kích thước toàn cây và không báo dung lượng còn trống của ổ.

> Senior tip: nếu {{df}} báo đầy nhưng {{du}} không tìm thấy file lớn, kiểm tra file đã xoá nhưng còn được process mở, chẳng hạn bằng {{sudo lsof +L1}}.`
},
{
  id: 'qz-primer-016', topic: 'primer', level: 'senior', multi: true,
  q: 'Một hàm xử lý mảng có kích thước {{n}}. Hai nhận định nào về độ phức tạp dưới đây đúng? (Chọn 2)',
  options: [
    'Hai vòng lặp lồng nhau, mỗi vòng chạy n lần, thường có thời gian O(n²)',
    'Ba vòng lặp nối tiếp, mỗi vòng chạy n lần, có thời gian O(n³)',
    'Một vòng chạy 5n + 20 bước có thời gian O(n) khi n tăng lớn',
    'Vòng lặp nhân biến đếm với 2 mỗi lần, từ 1 tới n, có thời gian O(n)',
    'O(n) luôn chạy nhanh hơn O(log n) với mọi kích thước đầu vào'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: vòng lặp lồng nhau là O(n²), còn 5n + 20 là O(n).**

### Big O là gì?
{{O(...)}} (Big O) mô tả tốc độ tăng của lượng công việc khi kích thước đầu vào {{n}} tăng. Đây không phải thời gian chính xác theo mili giây; nó giúp so sánh xu hướng khi dữ liệu lớn hơn. Ta bỏ hằng số và phần tăng chậm hơn: {{5n + 20}} được xem là {{O(n)}}.

- Hai vòng lặp lồng nhau, mỗi vòng chạy n lần, làm khoảng {{n * n}} lượt → {{O(n²)}}.
- Ba vòng lặp nối tiếp mỗi vòng n lần làm khoảng {{3n}} lượt → {{O(n)}}, không phải {{O(n³)}}.
- Vòng lặp tăng gấp đôi 1, 2, 4, 8... cần khoảng {{log2(n)}} lần mới vượt n → {{O(log n)}}.

### Vì sao từng phương án đúng hoặc sai
- **Đúng: hai vòng lặp lồng nhau.** Với mỗi phần tử ở vòng ngoài, vòng trong duyệt n phần tử; tổng số cặp tăng theo bình phương.
- **Sai: ba vòng nối tiếp.** Công việc cộng thành 3n; vì bỏ hằng số 3, độ phức tạp là O(n).
- **Đúng: 5n + 20 là O(n).** Khi n lớn, phần tuyến tính chi phối; 5 và 20 không đổi bậc tăng trưởng.
- **Sai: nhân đôi là O(n).** Số lần nhân đôi tăng theo logarit cơ số 2, không phải theo n.
- **Sai: O(n) luôn nhanh hơn.** Với n rất nhỏ, hằng số và chi phí triển khai có thể khiến thuật toán O(n) chạy nhanh hơn; Big O mô tả xu hướng khi n lớn, không phải thời gian tuyệt đối ở mọi n.

> Senior tip: khi tối ưu API, xác định n thực tế trước. O(n²) có thể ổn với 20 phần tử nhưng thành khoảng một triệu cặp khi n là 1.000.`
},
{
  id: 'qz-primer-017', topic: 'primer', level: 'mid',
  q: 'Một endpoint cần tìm mã khách hàng trong một danh sách đã được sắp xếp gồm 1 triệu phần tử. Cách nào giảm số lần so sánh mà vẫn trả lời đúng?',
  options: [
    'Duyệt từ đầu tới cuối; vì danh sách đã sắp xếp nên thời gian luôn O(1)',
    'Xáo trộn danh sách trước rồi tìm; trung bình chỉ cần một lần so sánh',
    'Dùng binary search: so sánh ở giữa rồi bỏ nửa không thể chứa kết quả, với độ phức tạp O(log n)',
    'Dùng binary search trên danh sách chưa sắp xếp; thuật toán tự sắp xếp miễn phí'
  ],
  answer: 2,
  explain: `**Đáp án đúng: binary search trên dữ liệu đã sắp xếp.**

### Từng bước
{{Binary search}} (tìm kiếm nhị phân) so sánh giá trị cần tìm với phần tử ở giữa. Nếu mã nhỏ hơn, bỏ nửa phải; nếu lớn hơn, bỏ nửa trái; nếu bằng thì đã tìm thấy. Mỗi bước giảm vùng cần tìm còn một nửa. Với 1 triệu mục, chỉ cần khoảng 20 bước vì {{2^20}} lớn hơn một triệu; độ phức tạp là {{O(log n)}}.

Điều kiện quan trọng là dữ liệu phải có thứ tự theo cùng quy tắc so sánh. Duyệt tuần tự không cần sắp xếp nhưng có thể phải kiểm tra tới một triệu mục, tức {{O(n)}}.

### Vì sao các phương án còn lại sai
- **Duyệt tuyến tính O(1)**: danh sách sắp xếp không làm mất thời gian duyệt; trường hợp xấu vẫn phải đi qua gần hết danh sách.
- **Xáo trộn**: làm mất thứ tự hữu ích, và không có cách đảm bảo gặp giá trị cần tìm sau một lần so sánh.
- **Binary search đúng điều kiện**: mỗi so sánh loại bỏ một nửa ứng viên; đây là lựa chọn phù hợp khi danh sách đã có thứ tự.
- **Dữ liệu chưa sắp xếp**: binary search có thể bỏ nhầm nửa chứa kết quả. Tự sắp xếp cũng không miễn phí; nó thường tốn O(n log n) và cần cân nhắc nếu chỉ tìm một lần.

> Senior tip: nếu danh sách thay đổi thường xuyên, chi phí giữ thứ tự hoặc tạo index cũng đáng tính; với dữ liệu trong database, index thường phù hợp hơn tự tải toàn bộ danh sách vào Java.`
},
{
  id: 'qz-primer-018', topic: 'primer', level: 'lead', multi: true,
  q: 'Bạn cần thêm nhiều cách tính phí vận chuyển có thể thay đổi độc lập theo khách hàng. Hai cách thiết kế nào thể hiện tốt việc ưu tiên composition thay vì inheritance? (Chọn 2)',
  options: [
    'Tạo interface {{ShippingPolicy}} và truyền implementation phù hợp vào dịch vụ đặt hàng',
    'Tạo một subclass cho mọi tổ hợp giữa loại khách hàng, hãng vận chuyển và chương trình khuyến mãi',
    'Để {{OrderService}} kết hợp các collaborator nhỏ, chẳng hạn chính sách vận chuyển và bộ tính giảm giá',
    'Đưa mọi logic vào lớp cha {{OrderService}} rồi buộc lớp con gọi các method protected theo đúng thứ tự',
    'Dùng composition nghĩa là không được dùng interface hoặc đa hình'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: lắp ghép các đối tượng nhỏ qua interface hoặc collaborator.**

### Hai cách tái sử dụng code
{{Inheritance}} (kế thừa) tạo quan hệ kiểu "là một": {{ExpressShipping}} là một dạng {{ShippingPolicy}}. {{Composition}} (kết hợp) tạo đối tượng bằng cách chứa hoặc nhận các thành phần khác, giống một chiếc xe kết hợp động cơ và hộp số. Composition thường linh hoạt hơn khi các hành vi thay đổi độc lập.

Ví dụ, {{OrderService}} nhận một {{ShippingPolicy}} và một bộ tính giảm giá. Khi khách hàng đổi chính sách vận chuyển, ta thay collaborator mà không cần tạo subclass cho mọi tổ hợp. Interface vẫn có thể được dùng trong composition để định nghĩa hợp đồng của thành phần.

### Vì sao từng phương án đúng hoặc sai
- **Đúng: truyền ShippingPolicy.** Service dùng hợp đồng chung, còn implementation có thể được chọn theo cấu hình hoặc loại đơn.
- **Sai: subclass cho mọi tổ hợp.** Số subclass tăng theo tích các biến thể; thay một quy tắc có thể đòi sửa nhiều lớp.
- **Đúng: kết hợp collaborator.** Mỗi thành phần có trách nhiệm rõ ràng và có thể thay thế, kiểm thử riêng.
- **Sai: lớp cha chứa mọi logic.** Lớp con bị buộc phụ thuộc thứ tự gọi và chi tiết nội bộ; kế thừa ở đây chỉ che giấu coupling.
- **Sai: composition không dùng interface.** Interface là cách phổ biến để các thành phần tương tác lỏng lẻo; composition và đa hình bổ trợ nhau.

> Senior tip: không cần cấm kế thừa. Dùng inheritance cho quan hệ "is-a" ổn định; ưu tiên composition khi hành vi cần hoán đổi hoặc kết hợp theo nhiều chiều.`
},
{
  id: 'qz-primer-019', topic: 'primer', level: 'senior',
  q: 'Một class {{BankAccount}} có field {{balance}}. Nhiều nơi trong ứng dụng đang sửa trực tiếp số dư và có nơi vô tình đặt số dư âm. Cách sửa nào áp dụng encapsulation tốt nhất?',
  options: [
    'Đổi balance thành public final để mọi code có thể đọc nhưng vẫn đổi được khi cần',
    'Ẩn balance và chỉ cung cấp các thao tác nghiệp vụ như deposit/withdraw có kiểm tra invariant trước khi cập nhật',
    'Giữ balance public nhưng thêm comment yêu cầu lập trình viên không đặt số âm',
    'Tạo getter và setter công khai cho mọi field; setter không cần kiểm tra vì caller phải tự chịu trách nhiệm'
  ],
  answer: 1,
  explain: `**Đáp án đúng: đóng gói trạng thái và chỉ cho phép thay đổi qua thao tác giữ invariant.**

### Encapsulation nghĩa là gì?
{{Encapsulation}} (đóng gói) là giữ trạng thái nội bộ bên trong đối tượng và kiểm soát cách bên ngoài đọc hoặc thay đổi nó. {{Invariant}} là điều kiện luôn phải đúng, ví dụ tài khoản không được âm nếu sản phẩm không cho phép thấu chi.

Thay vì cho mọi class gán {{balance}}, {{BankAccount}} có thể cung cấp {{deposit(amount)}} và {{withdraw(amount)}}. Mỗi method kiểm tra amount hợp lệ và số dư đủ trước khi cập nhật. Khi đó mọi đường thay đổi đều đi qua cùng quy tắc.

### Vì sao các phương án còn lại sai
- **public final**: {{final}} chỉ ngăn gán lại tham chiếu/giá trị sau khởi tạo; nó không phù hợp để số dư thay đổi theo giao dịch, và field vẫn bị lộ.
- **Public kèm comment**: comment không được compiler thực thi; một caller vẫn có thể gán số âm.
- **Setter không kiểm tra**: setter công khai cho phép bỏ qua invariant, chỉ chuyển lỗi từ một nơi sang mọi caller.
- **Ẩn field và thao tác nghiệp vụ**: quyền kiểm soát nằm ở nơi hiểu quy tắc tài khoản; object giữ trạng thái hợp lệ sau mỗi thao tác.

> Senior tip: với tiền, dùng kiểu chính xác như {{BigDecimal}} với quy tắc scale/rounding rõ ràng; đồng thời cập nhật số dư và ghi sổ giao dịch trong cùng transaction phù hợp.`
},
{
  id: 'qz-primer-020', topic: 'primer', level: 'senior',
  q: 'Một class {{InvoiceService}} vừa tính thuế, vừa dựng PDF, vừa gửi email. Mỗi lần đổi mẫu PDF đều làm team lo có thể ảnh hưởng phép tính thuế. Hướng refactor nào phù hợp nhất với SRP?',
  options: [
    'Tách phần tính thuế và phần dựng PDF thành trách nhiệm riêng; service điều phối chúng qua các collaborator',
    'Đổi tên class thành {{InvoiceManager}} để tên bao quát hơn, giữ nguyên các method',
    'Tách riêng mọi method vào một class cho mỗi method, kể cả method chỉ có một dòng dùng một lần',
    'Bọc class trong singleton để chỉ có một nơi cần sửa'
  ],
  answer: 0,
  explain: `**Đáp án đúng: tách theo các lý do thay đổi độc lập.**

### SRP là gì?
{{SRP}} (Single Responsibility Principle) thường được diễn đạt là một module nên có một lý do chính để thay đổi. Nó không có nghĩa class chỉ được có đúng một method; ý chính là các quy tắc thuộc những mối quan tâm khác nhau không bị trộn vào nhau.

Trong tình huống này, quy tắc thuế thay đổi theo chính sách tài chính; mẫu PDF thay đổi theo yêu cầu trình bày. Tách {{TaxCalculator}} và {{InvoicePdfRenderer}} giúp thay đổi một phía ít có nguy cơ phá phía kia. {{InvoiceService}} có thể điều phối việc tính, lưu và xuất hóa đơn.

### Vì sao các phương án còn lại sai
- **Tách theo lý do thay đổi**: mỗi thành phần có ranh giới phù hợp với biến động riêng; có thể kiểm thử phép tính mà không cần dựng PDF.
- **Chỉ đổi tên class**: tên không làm giảm phụ thuộc hoặc tách biệt quy tắc.
- **Một class cho mỗi method**: tách quá nhỏ tạo thêm indirection và khó hiểu mà không tạo ranh giới nghiệp vụ hữu ích.
- **Singleton**: giới hạn số instance không tách trách nhiệm; class vẫn có các lý do thay đổi khác nhau.

> Senior tip: tìm dấu hiệu SRP qua lịch sử thay đổi và dependency: nếu một file thường xuyên bị sửa bởi hai nhóm vì hai mục tiêu khác nhau, đó là tín hiệu nên xem lại ranh giới.`
},
{
  id: 'qz-primer-021', topic: 'primer', level: 'senior',
  q: 'Một dịch vụ tính phí phụ thuộc trực tiếp vào class {{PostgresPaymentRepository}}. Khi muốn test hoặc chuyển sang kho dữ liệu khác, phải sửa cả logic nghiệp vụ. Cách nào áp dụng Dependency Inversion tốt nhất?',
  options: [
    'Đưa câu SQL vào {{PaymentService}} để bỏ qua dependency repository',
    'Tạo subclass của {{PaymentService}} cho từng database và override mọi method',
    'Để tầng nghiệp vụ phụ thuộc vào abstraction {{PaymentRepository}}; adapter Postgres implement abstraction đó và được cung cấp cho service',
    'Dùng {{static}} để mọi class gọi chung một repository toàn cục'
  ],
  answer: 2,
  explain: `**Đáp án đúng: tầng nghiệp vụ phụ thuộc vào abstraction, adapter cụ thể thực hiện abstraction đó.**

### DIP và dependency injection
{{DIP}} (Dependency Inversion Principle) khuyến nghị cả logic cấp cao lẫn chi tiết cấp thấp phụ thuộc vào abstraction (hợp đồng), thay vì logic nghiệp vụ phụ thuộc trực tiếp vào chi tiết database. {{PaymentService}} cần khả năng lưu payment; nó không cần biết SQL hay Postgres.

Ta định nghĩa {{PaymentRepository}} với các thao tác nghiệp vụ cần thiết. Adapter {{PostgresPaymentRepository}} thực thi hợp đồng đó bằng JDBC hoặc ORM. Một composition root, chẳng hạn cấu hình ứng dụng Spring, tạo adapter rồi truyền vào service. Việc truyền dependency như vậy gọi là dependency injection; nó là kỹ thuật hỗ trợ thiết kế này, không phải chính nguyên tắc DIP.

### Vì sao các phương án còn lại sai
- **SQL trong service**: làm logic nghiệp vụ phụ thuộc chi tiết database, khiến test và thay đổi storage khó hơn.
- **Subclass service cho từng database**: sao chép hoặc override logic cấp cao để thay một chi tiết thấp; cấu trúc phụ thuộc vẫn bị đảo sai chiều.
- **Abstraction do nghiệp vụ dùng**: service chỉ biết hợp đồng; có thể cung cấp fake trong test hoặc adapter cho database khác mà không đổi quy tắc thanh toán.
- **Static toàn cục**: tạo trạng thái dùng chung ẩn, khó thay thế trong test và dễ gây ghép chặt.

> Senior tip: đừng tạo interface cho mọi class một cách máy móc. Tạo abstraction tại ranh giới nơi có biến thể thực sự, như database, HTTP client hoặc hệ thống thanh toán ngoài.`
},
{
  id: 'qz-primer-022', topic: 'primer', level: 'senior',
  q: 'Một API Java tự ghép JSON bằng nối chuỗi để trả tên người dùng. Khi tên là {{An "Senior"}}, response không parse được. Cách sửa nào đúng và an toàn nhất?',
  options: [
    'Xoá mọi dấu ngoặc kép khỏi tên trước khi ghép để JSON luôn đơn giản',
    'Đổi response thành chuỗi thường nhưng vẫn đặt Content-Type là application/json',
    'Tự thay dấu ngoặc kép bằng dấu gạch chéo ở một chỗ trong controller',
    'Trả DTO qua thư viện JSON như Jackson để serializer tự escape dấu ngoặc kép, dấu gạch chéo ngược và ký tự điều khiển'
  ],
  answer: 3,
  explain: `**Đáp án đúng: dùng JSON serializer thay vì tự nối chuỗi.**

### Vì sao chuỗi nối bị lỗi?
JSON là định dạng dữ liệu có quy tắc cú pháp. Chuỗi JSON phải nằm trong dấu ngoặc kép; ký tự ngoặc kép nằm bên trong giá trị phải được escape, nghĩa là biểu diễn bằng chuỗi ký tự đặc biệt để parser hiểu đó là nội dung chứ không phải điểm kết thúc. Dấu gạch chéo ngược và một số ký tự điều khiển cũng cần xử lý.

Nếu ghép trực tiếp giá trị {{An "Senior"}}, server có thể tạo JSON lỗi:
~~~json
{"name":"An "Senior""}
~~~
Parser tưởng chuỗi kết thúc trước chữ Senior. Jackson trong Spring Boot serialize DTO và tự xử lý các trường hợp này. JSON đã serialize cần được trả như dữ liệu, không escape thủ công lần nữa.

### Vì sao các phương án còn lại sai
- **Xoá dấu ngoặc kép**: làm sai dữ liệu người dùng; còn các ký tự khác như backslash hoặc newline vẫn có thể phá cú pháp.
- **Gửi text nhưng khai JSON**: header không biến văn bản bất kỳ thành JSON hợp lệ; client parse sẽ thất bại.
- **Thay một loại ký tự bằng tay**: chỉ xử lý một trường hợp và dễ tạo lỗi khi có backslash, tab, newline hoặc Unicode.
- **Serializer**: thực hiện escaping theo quy tắc JSON và giữ nguyên nội dung logic của tên.

> Senior tip: serialize và parse bằng thư viện chuẩn; sau khi tạo response, một test nên parse JSON lại và kiểm tra giá trị sau parse bằng đúng chuỗi đầu vào.`
},
{
  id: 'qz-primer-023', topic: 'primer', level: 'senior',
  q: 'Bạn cấu hình {{api.example.com}} làm bí danh của {{edge.vendor.net}}. Nhà cung cấp có thể đổi địa chỉ IP của edge mà không muốn bạn cập nhật IP thủ công. DNS record nào phù hợp nhất?',
  options: [
    'Tạo MX trỏ tới edge.vendor.net vì mọi bí danh đều là máy mail',
    'Tạo CNAME trỏ api.example.com tới edge.vendor.net; DNS sẽ tiếp tục phân giải tên đích sang record địa chỉ của nó',
    'Tạo TXT chứa chuỗi edge.vendor.net; resolver tự hiểu đó là địa chỉ cần kết nối',
    'Tạo A record có giá trị edge.vendor.net vì A record nhận tên miền thay cho IP'
  ],
  answer: 1,
  explain: `**Đáp án đúng: CNAME tạo bí danh từ một tên DNS sang tên khác.**

### CNAME hoạt động ra sao?
{{CNAME}} là canonical name record: nó nói rằng một tên là bí danh của tên đích. Resolver hỏi {{api.example.com}}, nhận được {{edge.vendor.net}}, rồi tiếp tục tra cứu tên đích để lấy địa chỉ A hoặc AAAA. Nếu nhà cung cấp đổi IP nhưng vẫn cập nhật DNS của {{edge.vendor.net}}, client không cần cấu hình IP đó trực tiếp.

{{A}} và {{AAAA}} lưu địa chỉ IP cụ thể (IPv4 và IPv6). {{CNAME}} lưu một tên DNS khác, không phải IP. Vì thế nó phù hợp khi muốn trỏ tới endpoint do nhà cung cấp quản lý.

### Vì sao các phương án còn lại sai
- **MX**: chỉ định máy nhận email cho domain; không phải record bí danh thông thường cho endpoint HTTP.
- **CNAME**: đúng loại record cho alias; resolver cần tiếp tục tra tên đích để lấy IP.
- **TXT**: chứa văn bản phục vụ xác minh/cấu hình; resolver không dùng nội dung TXT làm địa chỉ endpoint.
- **A chứa tên miền**: A yêu cầu giá trị IPv4; nếu nhập tên khác thì record sai định dạng. Muốn bí danh dùng CNAME.

> Senior tip: DNS zone apex (tên gốc như example.com) có quy tắc riêng và thường không cho đặt CNAME chuẩn cùng các record bắt buộc khác; kiểm tra tính năng alias/ANAME của DNS provider khi cần trỏ apex.`
},
{
  id: 'qz-primer-024', topic: 'primer', level: 'senior', multi: true,
  q: 'Bạn có ba commit riêng trên nhánh feature chưa chia sẻ với ai; nhánh main trên remote vừa tiến thêm. Hai phát biểu nào đúng về rebase và merge? (Chọn 2)',
  options: [
    'Sau khi fetch, rebase nhánh feature lên origin/main có thể phát lại ba commit trên nền mới để lịch sử tuyến tính hơn',
    'Rebase chỉ đổi vị trí hiển thị của commit, không tạo commit mới nên commit id luôn giữ nguyên',
    'Có thể rebase nhánh main đã chia sẻ mà không ảnh hưởng ai vì commit id cũ không đổi',
    'Merge có thể kết hợp hai nhánh mà giữ nguyên các commit hiện có; nếu lịch sử phân nhánh, merge commit có thể ghi lại điểm kết hợp',
    'Sau mọi lần rebase phải force-push nhánh main để cập nhật commit'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: rebase phát lại commit trên nền mới; merge giữ lịch sử và có thể tạo merge commit.**

### Hai cách kết hợp lịch sử
{{git fetch}} cập nhật thông tin remote-tracking như {{origin/main}} mà không tự thay đổi nhánh hiện tại. {{git rebase origin/main}} trên nhánh feature lấy các commit riêng của feature rồi phát lại chúng trên đỉnh main mới. Vì commit chứa cả nội dung lẫn cha của nó, commit được phát lại thường có commit id mới.

{{git merge origin/main}} kết hợp hai lịch sử; các commit gốc giữ nguyên id. Nếu hai nhánh đã phân kỳ, Git thường tạo merge commit có hai cha để thể hiện điểm hội tụ, trừ khi có fast-forward.

### Vì sao từng phương án đúng hoặc sai
- **Đúng: rebase nhánh riêng**: phù hợp với commit chưa chia sẻ và tạo lịch sử dễ đọc; cần giải quyết conflict nếu thay đổi đụng nhau.
- **Sai: id luôn giữ nguyên**: đổi commit cha làm thay đổi nội dung commit, nên commit id mới được tạo.
- **Sai: rebase nhánh đã chia sẻ không ảnh hưởng**: người khác có thể đang dựa trên commit cũ; viết lại lịch sử gây lệch nhánh và buộc họ đồng bộ lại.
- **Đúng: merge giữ commit hiện có**: merge thể hiện rõ lịch sử phân nhánh; merge commit chỉ xuất hiện khi không thể fast-forward theo cấu hình/thao tác.
- **Sai: force-push main sau mọi rebase**: thường không cần và nguy hiểm trên nhánh chung. Rebase nhánh riêng có thể cần cập nhật nhánh remote của chính nó bằng cách an toàn theo quy trình team, không phải đẩy ghi đè main.

> Senior tip: quy ước thực tế: rebase commit local chưa chia sẻ để làm lịch sử gọn; merge hoặc quy trình đã thống nhất cho nhánh dùng chung. Không force-push nhánh protected.`
},
{
  id: 'qz-primer-025', topic: 'primer', level: 'senior', multi: true,
  q: 'Một reverse proxy chuyển request tới backend. Hai tình huống nào thường tương ứng với HTTP 502 và 504? (Chọn 2)',
  options: [
    'Backend trả response hợp lệ trước hạn chờ; proxy ghi nhận 504 vì response đến quá sớm',
    'Proxy không nhận được response kịp thời từ upstream trước timeout; proxy trả 504 Gateway Timeout',
    'Client gửi JSON sai cú pháp trực tiếp tới backend; proxy luôn phải đổi thành 502',
    'Proxy kết nối được upstream nhưng upstream trả response không hợp lệ; proxy có thể trả 502 Bad Gateway',
    'Mọi lỗi trong code backend đều phải thành 502, bất kể proxy có nhận response hay không'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: timeout khi chờ upstream thường là 504; response upstream lỗi/không hợp lệ thường là 502.**

### Vai trò của gateway
{{Reverse proxy}} (proxy ngược) nhận request từ client rồi chuyển tiếp tới một server phía sau, gọi là {{upstream}}. Proxy cần báo lỗi gateway khi không thể cung cấp response hợp lệ từ upstream.

{{504 Gateway Timeout}} thường nghĩa là proxy/gateway không nhận được response kịp thời từ upstream. {{502 Bad Gateway}} thường nghĩa là proxy nhận được phản hồi không hợp lệ hoặc không thể dùng được từ upstream. Cách triển khai cụ thể có thể khác đôi chút giữa proxy, nhưng hai mã giúp phân loại timeout với lỗi gateway-response.

### Vì sao từng phương án đúng hoặc sai
- **Sai: response hợp lệ đến sớm gây 504**: timeout là chờ quá lâu, không phải response đến sớm.
- **Đúng: hết thời gian chờ upstream**: nếu proxy chờ vượt timeout mà không có response, 504 là biểu hiện thường gặp.
- **Sai: JSON client lỗi luôn là 502**: lỗi cú pháp request thuộc phía client/backend validation, thường được ứng dụng trả 4xx; không tự động thành lỗi gateway.
- **Đúng: response upstream không hợp lệ**: proxy không thể chuyển tiếp response hợp lệ nên 502 phù hợp trong trường hợp phổ biến.
- **Sai: mọi lỗi backend là 502**: nếu backend gửi một HTTP 500 hợp lệ, proxy thường chuyển tiếp 500; 502 không đồng nghĩa mọi lỗi nghiệp vụ hoặc lỗi code.

> Senior tip: khi thấy 502/504, so sánh log proxy với log backend theo cùng request id. Backend không có request thường gợi ý vấn đề kết nối/routing; backend ghi nhận xử lý lâu thường hướng tới timeout hoặc phụ thuộc chậm.`
},
{
  id: 'qz-jvm-034', topic: 'jvm', level: 'lead',
  q: 'Một service chạy trong container giới hạn 1GB RAM. Team không đặt {{-Xmx}} nhưng đặt {{-XX:MaxRAMPercentage=50}} (JDK 17). Ban đầu heap tối đa JVM có thể dùng xấp xỉ bao nhiêu, và vì sao nên dùng cờ phần trăm trong container?',
  options: [
    'Khoảng 500MB; cờ phần trăm dựa trên giới hạn bộ nhớ mà container cấp nên heap tự co giãn theo limit thay vì cố định số tuyệt đối',
    'Khoảng 1GB; JVM luôn chiếm toàn bộ RAM container cho heap để tránh GC',
    'Khoảng 50MB; MaxRAMPercentage tính trên 100MB mặc định của JVM',
    'Không xác định vì JVM trong container không nhìn thấy cgroup memory limit'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Với giới hạn 1GB và {{MaxRAMPercentage=50}}, heap tối đa ban đầu xấp xỉ 500MB. Cờ phần trăm giúp JVM điều chỉnh heap theo memory limit của container (cgroup - cơ chế Linux kernel giới hạn tài nguyên cho process/container) thay vì hard-code {{-Xmx}}.

### "Container RAM limit" và heap là gì?
- **Container memory limit**: giới hạn bộ nhớ tối đa (ví dụ 1GB) mà orchestrator (Kubernetes, Docker) cho phép container dùng. Vượt quá, kernel có thể giết process bằng OOM Killer (cơ chế kernel dừng process để bảo vệ hệ thống).
- **Heap**: vùng nhớ JVM lưu object Java. Heap chỉ là một phần; ngoài heap còn metaspace, thread stack, direct memory, native memory của thư viện.

### Cách tính và vì sao cần
- {{-XX:MaxRAMPercentage}} (có từ JDK 10+, mặc định thường 25% ở server class trong một số môi trường cũ, nhưng nên đặt rõ) lấy tỷ lệ trên bộ nhớ vật lý/giới hạn khả dụng để tính {{MaxHeapSize}} khi không có {{-Xmx}}.
- 1GB * 50% = ~512MB (xấp xỉ 500MB). Phần còn lại dành cho non-heap và tiến trình khác trong container.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: tính đúng theo tỷ lệ limit; lợi ích là khi bạn đổi limit container (ví dụ lên 2GB), không cần sửa image/command vì heap theo phần trăm.
- **Sai (B)**: heap không thể chiếm toàn bộ 1GB; nếu chiếm hết sẽ không còn chỗ cho metaspace, stack, GC… dễ bị OOMKilled hoặc {{OutOfMemoryError}}.
- **Sai (C)**: MaxRAMPercentage không tính trên 100MB mặc định; nó dựa trên bộ nhớ khả dụng/container limit.
- **Sai (D)**: từ JDK 8u191+/10+ JVM hỗ trợ container awareness, đọc cgroup limits tốt (JDK 17 càng hoàn thiện). Nếu không nhận limit, tính toán mới sai — nhưng nói "không nhìn thấy" là sai với JDK hiện đại.

### Ví dụ thực tế
~~~text
Container limit: 1024m
-XX:MaxRAMPercentage=50
=> Max heap ~512m
Còn lại ~512m cho metaspace, ~1MB*threads cho stacks, direct buffers, code cache...
~~~

> Senior tip: đặt cả {{-XX:MaxRAMPercentage}} (heap) và {{-XX:InitialRAMPercentage}} hợp lý, đồng thời cân nhắc {{-XX:MaxMetaspaceSize}} và giám sát native memory ({{Native Memory Tracking}} nếu cần). Trong Kubernetes, luôn đặt {{resources.limits.memory}} và test dưới load; 50-75% cho heap là điểm khởi đầu phổ biến tùy workload.`
},
{
  id: 'qz-jvm-035', topic: 'jvm', level: 'lead',
  q: 'Sau khi deploy, service Java 17 bị chậm trong 2-3 phút đầu (latency p99 cao), sau đó ổn định. CPU tăng nhẹ lúc đầu. Bạn nghi ngờ do JIT (Just-In-Time compiler). Giải thích nào đúng nhất?',
  options: [
    'JIT biên dịch bytecode sang mã máy native khi method "nóng" chạy nhiều lần; giai đoạn warm-up có chi phí biên dịch nên ban đầu chậm hơn, sau đó nhanh nhờ code đã tối ưu',
    'JIT chỉ chạy khi heap đầy để dọn rác, nên vài phút đầu GC làm chậm',
    'JIT tải class từ mạng ở lần đầu nên chậm, sau đó cache trên disk',
    'JIT là cơ chế nén heap; warm-up là thời gian JVM giải nén object'
  ],
  answer: 0,
  explain: `**Tóm tắt:** JIT (Just-In-Time compiler - trình biên dịch tại thời điểm chạy) chuyển bytecode (mã trung gian .class) của các method được gọi nhiều lần thành mã máy native tối ưu. Giai đoạn "warm-up" (làm nóng) tốn CPU để biên dịch và profiling nên latency cao tạm thời; khi ổn định, code chạy nhanh hơn interpreter.

### Hoạt động từng bước
1. JVM khởi động, chạy bytecode bằng **interpreter** (trình thông dịch - thực thi từng lệnh, chậm nhưng khởi động nhanh).
2. JVM đếm số lần gọi/vòng lặp (profiling). Method vượt ngưỡng trở thành "hot".
3. JIT (C1/C2 trong HotSpot) biên dịch method hot sang native code, có thể tối ưu (inlining - nhúng hàm, loại bỏ check thừa) dựa trên profiling.
4. Lần sau gọi dùng native code nhanh hơn. Nếu giả định tối ưu sai, JVM có thể **deoptimize** (quay lại interpreter) — hiếm nhưng có thể gây giật.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: mô tả đúng warm-up JIT: chi phí compile ban đầu đổi lấy hiệu năng ổn định.
- **Sai (B)**: dọn rác là nhiệm vụ của GC (Garbage Collector), không phải JIT. GC có thể góp phần chậm nhưng nguyên nhân nêu không đúng bản chất JIT.
- **Sai (C)**: tải class là class loading từ classpath/jar (thường local), không phải JIT; JIT không tải từ mạng theo định nghĩa đó.
- **Sai (D)**: JIT không nén heap; heap do GC và allocator quản lý.

### Ví dụ tình huống
Sau deploy rolling, pod mới nhận traffic: 2 phút đầu p99 800ms, sau đó 120ms. Biểu đồ CPU có spike nhẹ đầu pod. Đây là dấu hiệu warm-up điển hình.

> Senior tip: với service latency-sensitive, cân nhắc warm-up traffic (gửi request giả trước khi nhận traffic thật), dùng {{-XX:+TieredCompilation}} (mặc định bật ở server) để có C1 nhanh rồi C2 tối ưu, hoặc cân nhắc AOT (GraalVM native image) nếu phù hợp — đánh đổi startup nhanh vs peak throughput/khả năng tối ưu runtime.`
},
{
  id: 'qz-jvm-036', topic: 'jvm', level: 'lead', multi: true,
  q: 'Application log báo {{java.lang.OutOfMemoryError: Java heap space}}. Bạn thu thập heap dump và thấy một {{HashMap}} cache tăng mãi không giảm. Những hành động nào hợp lý để xử lý gốc rễ? (Chọn 2)',
  options: [
    'Phân tích heap dump (ví dụ bằng Eclipse MAT) để tìm đường tham chiếu (GC root path) giữ {{HashMap}} sống, rồi sửa code: giới hạn kích thước/TTL hoặc dùng cache có eviction (Caffeine, Guava)',
    'Chỉ tăng {{-Xmx}} thật lớn mà không sửa code, vì OOM heap space luôn hết khi heap nhỏ',
    'Kiểm tra và loại bỏ reference không cần thiết (listener, static collection) khiến object không được GC thu hồi; đảm bảo key/value không bị giữ vô hạn',
    'Tắt GC bằng cờ JVM để heap không bị dọn và tránh OOM',
    'Đổi sang {{OutOfMemoryError: Metaspace}} bằng cách giảm MaxMetaspaceSize'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{OutOfMemoryError: Java heap space}} nghĩa là heap không còn chỗ cấp phát object và GC không giải phóng đủ. Nguyên nhân gốc thường là **memory leak logic** (object bị giữ tham chiếu nên GC không thu hồi) hoặc dữ liệu thực sự quá lớn. Cần tìm ai giữ tham chiếu và sửa chiến lược lưu trữ.

### Thuật ngữ
- **Heap dump**: ảnh chụp toàn bộ object trên heap tại một thời điểm (file .hprof). Dùng để xem object nào chiếm nhiều và bị giữ bởi ai.
- **GC root**: điểm xuất phát mà GC dùng để duyệt object còn "sống" (thread stack, static field...). Nếu từ GC root đi tới object, object không bị thu hồi.
- **Eviction/TTL**: cơ chế tự loại bỏ entry cache khi đầy hoặc quá hạn.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: heap dump + công cụ phân tích cho biết {{HashMap}} bị giữ bởi đâu (ví dụ static field singleton). Sửa bằng giới hạn size, TTL, hoặc thư viện cache có eviction/policy.
- **Sai (B)**: tăng {{-Xmx}} chỉ trì hoãn nếu cache tăng vô hạn; còn làm GC pause dài hơn và che giấu leak. Cần xử lý gốc rễ.
- **Đúng (C)**: bỏ reference thừa (clear cache, remove listener, tránh static giữ request-scoped object) giúp GC thu hồi được.
- **Sai (D)**: không thể "tắt GC" theo cách giải quyết OOM; JVM luôn cần GC. Tắt/giảm GC sẽ làm tệ hơn.
- **Sai (E)**: Metaspace là vùng nhớ metadata class (khác heap). Giảm MaxMetaspaceSize có thể gây {{OutOfMemoryError: Metaspace}} sớm hơn, không liên quan HashMap trên heap.

### Ví dụ
Heap dump cho thấy {{com.app.UserCache.map}} (static) giữ 2 triệu entry, retained size 800MB, key là userId không bao giờ bị xóa. Fix: dùng {{Caffeine.newBuilder().maximumSize(100_000).expireAfterWrite(10, TimeUnit.MINUTES)}}.

> Senior tip: bật {{-XX:+HeapDumpOnOutOfMemoryError}} và {{-XX:HeapDumpPath=...}} trên production (đảm bảo đủ disk). Phân biệt {{heap space}} (object sống nhiều/leak) với {{GC overhead limit exceeded}} (GC chạy mãi nhưng thu hồi ít).`
},
{
  id: 'qz-jvm-037', topic: 'jvm', level: 'mid',
  q: 'Bạn xem GC log (Unified GC Logging, JDK 17) của ứng dụng dùng G1GC và thấy dòng dạng: {{[gc,pause] GC(45) Pause Young (Normal) (G1 Evacuation Pause) 512M->120M(1024M) 35.2ms}}. Thông tin nào đọc đúng từ dòng này?',
  options: [
    'Đây là pause thu gom vùng Young: heap dùng giảm từ ~512M xuống ~120M (heap tổng ~1024M), pause khoảng 35.2ms; "Evacuation" nghĩa là copy object sống sang region khác',
    'Đây là Full GC dọn toàn bộ heap và metaspace, ứng dụng dừng 35.2 giây',
    '512M->120M nghĩa là cấp thêm 512M bộ nhớ cho JVM từ hệ điều hành',
    'Dòng này cho biết Metaspace đã đầy và cần tăng MaxMetaspaceSize'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Dòng log mô tả một **Young GC pause** của G1: thu gom vùng Young (Eden/Survivor), heap occupancy giảm 512M→120M trong tổng heap 1024M, thời gian dừng (stop-the-world - các thread ứng dụng tạm dừng) ~35.2ms. Evacuation là bước di chuyển (copy) object còn sống.

### Giải thích thuật ngữ
- **G1GC (Garbage First)**: bộ thu gom rác chia heap thành nhiều region nhỏ, ưu tiên thu gom region có nhiều rác (garbage) trước.
- **Young generation/region**: nơi object mới tạo. Young GC thường ngắn và xảy ra thường xuyên.
- **Evacuation Pause**: copy object sống từ region nguồn sang region đích trống, sau đó giải phóng region nguồn.
- **Heap before->after(total)**: 512M trước GC, 120M sau GC, tổng dung lượng heap hiện tại 1024M.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: đọc đúng loại pause, hướng giảm bộ nhớ, tổng heap và thời gian (ms, không phải giây).
- **Sai (B)**: không phải Full GC; Full GC thường ghi rõ "Pause Full" và tốn thời gian lớn hơn nhiều. 35.2ms là mili-giây.
- **Sai (C)**: 512M->120M là mức sử dụng trước/sau GC, không phải xin thêm RAM từ OS.
- **Sai (D)**: log Young GC không nói về Metaspace; Metaspace có log/tag riêng (metaspace) nếu bật.

### Ví dụ đọc nhanh
~~~text
Pause Young ... 512M->120M(1024M) 35.2ms
- Trước: dùng 512M
- Sau:  còn 120M (đa số object trẻ đã chết)
- Tổng: 1024M
- Dừng app: ~35ms (thường chấp nhận được với web API)
~~~

> Senior tip: bật log GC trong production với overhead thấp: {{-Xlog:gc*:file=gc.log:time,uptime,level,tags:filecount=5,filesize=20m}}. Theo dõi xu hướng: nếu sau Young GC heap vẫn cao và dần tiến tới Full GC/Concurrent Mark, cần điều tra allocation rate hoặc leak.`
},
{
  id: 'qz-jvm-038', topic: 'jvm', level: 'lead',
  q: 'Service xử lý giao dịch tài chính yêu cầu latency ổn định (p99 thấp), heap ~8GB, chạy JDK 17. Bạn cân nhắc giữa G1GC và ZGC. Lựa chọn và lý do nào phù hợp nhất?',
  options: [
    'ZGC thường cho pause rất ngắn (thường dưới vài ms, phần lớn concurrent) phù hợp latency-sensitive; G1GC là mặc định cân bằng tốt nhưng pause có thể lớn hơn khi heap lớn hoặc có nhiều vùng cần evacuate',
    'G1GC luôn có pause bằng 0ms nên luôn tốt hơn ZGC cho latency',
    'ZGC không thu gom rác Young generation nên không phù hợp ứng dụng tạo nhiều object tạm',
    'Chọn Serial GC vì giao dịch tài chính cần một thread GC duy nhất để an toàn dữ liệu'
  ],
  answer: 0,
  explain: `**Tóm tắt:** ZGC (Z Garbage Collector) được thiết kế cho pause time rất thấp (mục tiêu sub-millisecond đến vài ms) bằng cách làm phần lớn công việc concurrent (song song với ứng dụng). G1GC là collector mặc định, tổng quát tốt, nhưng pause có thể tăng theo lượng live data/evacuation. Với yêu cầu p99 thấp, ZGC thường là lựa chọn đáng cân nhắc (cần đo thực tế).

### Thuật ngữ
- **Pause/Stop-the-world (STW)**: khoảng thời gian JVM dừng thread ứng dụng để GC làm việc an toàn.
- **Concurrent GC**: GC chạy cùng lúc với ứng dụng phần lớn thời gian, giảm STW.
- **Latency-sensitive**: hệ thống nhạy với độ trễ (ví dụ thanh toán, trading) — một pause dài có thể gây timeout.

### So sánh ngắn
| Tiêu chí | G1GC | ZGC |
|---|---|---|
| Mục tiêu | Throughput/latency cân bằng | Pause rất thấp |
| Pause điển hình | chục đến vài trăm ms tùy tình huống | thường rất thấp (vài ms) |
| Heap lớn | ổn nhưng pause có thể tăng | thiết kế cho heap lớn tốt |
| Overhead | thấp-vừa | có overhead CPU/bộ nhớ nhất định |

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: phản ánh đúng đặc tính chính: ZGC tối ưu pause thấp; G1GC mặc định tốt nhưng không đảm bảo pause cực thấp như ZGC trong mọi case.
- **Sai (B)**: G1GC vẫn có STW pause (Young/Mixed/Full trong trường hợp xấu), không bằng 0.
- **Sai (C)**: ZGC hiện đại (JDK 17+) xử lý generational (ZGC thế hệ) trên các bản JDK mới hơn/tùy cấu hình; nói "không thu gom Young" là không chính xác như một khẳng định chung và không phải lý do loại ZGC.
- **Sai (D)**: Serial GC dùng một thread, pause dài, không phù hợp server đa lõi/latency thấp. An toàn dữ liệu không đến từ việc dùng 1 thread GC.

> Senior tip: luôn benchmark với workload thật (allocation rate, live set, số core). Bật GC log và so sánh p99/p999. ZGC đổi pause thấp lấy một phần throughput/CPU; G1GC dễ vận hành mặc định. Trên JDK 17, ZGC đã production-ready; trên JDK mới hơn có cải tiến generational ZGC.`
},
{
  id: 'qz-jvm-039', topic: 'jvm', level: 'lead', multi: true,
  q: 'Bạn điều tra {{OutOfMemoryError: Metaspace}} trên service Spring Boot 3 (JDK 17) sau nhiều lần redeploy/reload trong môi trường dev. Nguyên nhân và cách xử lý nào hợp lý? (Chọn 2)',
  options: [
    'Metaspace lưu metadata của class (cấu trúc class, method...); nếu tạo class loader mới liên tục (ví dụ reload) và class loader không được GC, metadata tích lũy gây đầy Metaspace',
    'Tăng {{-XX:MaxMetaspaceSize}} có thể giúp tránh OOM tạm thời, nhưng cần tìm nguyên nhân leak class loader/class (ví dụ tool reload giữ reference) để sửa gốc',
    'Metaspace nằm trong Java heap nên chỉ cần tăng {{-Xmx}} là hết lỗi',
    'Giải pháp đúng là tắt hoàn toàn class loading để JVM không nạp class mới',
    'Chuyển toàn bộ object nghiệp vụ sang Metaspace để giảm áp lực heap'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Metaspace là vùng nhớ native (ngoài heap, từ JDK 8 thay PermGen) chứa metadata của class. {{OutOfMemoryError: Metaspace}} thường do nạp quá nhiều class hoặc **ClassLoader leak** (class loader bị giữ tham chiếu nên class và metadata không thể unload). Cần giới hạn/cấu hình hợp lý và xử lý leak.

### Thuật ngữ
- **Class metadata**: thông tin JVM cần để mô tả class (tên, field, method, bytecode metadata...).
- **ClassLoader**: thành phần nạp class. Class chỉ được unload khi ClassLoader của nó không còn được tham chiếu.
- **Redeploy/reload**: tạo ClassLoader mới để nạp phiên bản class mới; nếu ClassLoader cũ còn bị giữ (bởi thread, cache, JDBC driver registration...), class cũ không unload.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: mô tả đúng nguyên nhân phổ biến: ClassLoader leak làm Metaspace tăng dần sau mỗi lần reload.
- **Đúng (B)**: tăng {{MaxMetaspaceSize}} (hoặc để tự tăng nếu chưa giới hạn) có thể là biện pháp tạm thời/giới hạn an toàn, nhưng gốc rễ là leak phải được sửa (dùng profiler/heap dump xem ClassLoader instances).
- **Sai (C)**: Metaspace nằm ngoài heap (native memory). Tăng {{-Xmx}} không giải quyết Metaspace.
- **Sai (D)**: không thể và không nên tắt class loading; ứng dụng cần nạp class để chạy.
- **Sai (E)**: Metaspace không dùng để lưu object nghiệp vụ (object nằm trên heap).

### Ví dụ
Dev dùng hot-reload nhiều lần, thấy số class tăng liên tục trong {{jcmd <pid> VM.classloader_stats}} hoặc {{jcmd <pid> GC.class_histogram}} (gián tiếp). Heap dump cho thấy nhiều {{WebappClassLoader}} bị ThreadLocal giữ.

> Senior tip: đặt {{-XX:MaxMetaspaceSize}} hợp lý để fail-fast thay vì ăn hết RAM native. Tránh đăng ký driver/thread pool/static cache trong ClassLoader có vòng đời ngắn mà không dọn khi unload. Trên server production ít redeploy trong cùng JVM nên lỗi này hay gặp ở môi trường dev/app server cũ.`
},
{
  id: 'qz-jvm-040', topic: 'jvm', level: 'mid',
  q: 'Trong log startup của Java 17 bạn thấy {{[class,load] com.example.PaymentService source: file:/app/app.jar}}. Câu nào mô tả đúng vai trò của Class Loader và thứ tự ủy quyền (delegation) mặc định?',
  options: [
    'Class Loader nạp bytecode class vào JVM; theo mô hình delegation chuẩn, loader con thường hỏi loader cha trước (Bootstrap -> Platform/Extension -> Application) để tránh nạp trùng class lõi và đảm bảo nhất quán',
    'Application Class Loader luôn tự nạp mọi class trước, không bao giờ hỏi Bootstrap để tăng tốc',
    'Bootstrap Class Loader được viết bằng Java và nạp class từ thư mục ứng dụng /app',
    'Class loading chỉ xảy ra một lần khi JVM tắt, không liên quan lúc chạy'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Class Loader (bộ nạp lớp) chịu trách nhiệm tìm và nạp bytecode (.class) thành đối tượng Class trong JVM khi cần. Mô hình **parent delegation** (ủy quyền cha) mặc định: khi được yêu cầu nạp class, loader thường ủy quyền cho cha trước, giúp class lõi Java ({{java.lang.*}}) được nạp nhất quán bởi Bootstrap và tránh xung đột/giả mạo.

### Các loader chính (HotSpot)
- **Bootstrap Class Loader**: nạp class lõi JDK ({{rt}}/modules cơ bản), thường viết bằng native/C++, không phải object Java thông thường.
- **Platform Class Loader** (trước đây Extension): nạp các module/platform class.
- **Application/System Class Loader**: nạp class từ classpath của ứng dụng (ví dụ {{/app/app.jar}}).

### Luồng delegation đơn giản
1. App loader nhận yêu cầu nạp {{com.example.PaymentService}}.
2. Hỏi cha (Platform) -> cha hỏi Bootstrap.
3. Nếu cha không tìm thấy, loader con tự tìm trong nguồn của nó (classpath).

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: mô tả đúng vai trò và nguyên tắc delegation chuẩn.
- **Sai (B)**: ngược lại delegation chuẩn; tự nạp trước là hành vi "child-first" (một số container như servlet container dùng biến thể có kiểm soát), không phải mặc định JVM nói chung cho mọi class.
- **Sai (C)**: Bootstrap không viết bằng Java và không nạp từ {{/app}}; nó nạp core JDK.
- **Sai (D)**: class được nạp **on-demand** (khi lần đầu dùng: new, truy cập static, reflection...) trong quá trình chạy.

> Senior tip: hiểu delegation giúp debug lỗi kinh điển {{ClassNotFoundException}} vs {{NoClassDefFoundError}} và xung đột phiên bản thư viện (classpath hell). Trong ứng dụng server/module, có thể gặp loader tùy biến; dùng {{-verbose:class}} hoặc {{-Xlog:class+load}} (JDK 9+) để quan sát.`
},
{
  id: 'qz-jvm-041', topic: 'jvm', level: 'senior',
  q: 'Một ứng dụng Spring Boot được triển khai với cờ: {{java -XX:InitialRAMPercentage=50 -XX:MaxRAMPercentage=50 -XX:MinRAMPercentage=50 -jar app.jar}} trong container 2GB. Hành vi nào đúng nhất?',
  options: [
    'Initial/Max/Min cùng 50% sẽ khiến JVM cố gắng đặt heap ban đầu và tối đa gần ~1GB (ổn định kích thước heap, giảm resize), đổi lấy việc dùng nhiều bộ nhớ sớm hơn',
    'Ba cờ này chỉ ảnh hưởng Metaspace, không ảnh hưởng heap',
    'JVM sẽ báo lỗi vì không được đặt Initial và Max bằng nhau',
    'Ứng dụng sẽ chỉ dùng đúng 50MB heap vì RAMPercentage tính theo đơn vị MB cố định'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Các cờ {{InitialRAMPercentage}}, {{MaxRAMPercentage}}, {{MinRAMPercentage}} điều khiển kích thước heap (ban đầu/tối đa/tối thiểu theo điều kiện) dựa trên tỷ lệ bộ nhớ khả dụng. Đặt cả ba bằng nhau (50% của 2GB ~ 1GB) làm heap gần như cố định, giảm việc mở rộng/thu hẹp heap trong runtime.

### Ý nghĩa từng cờ
- **InitialRAMPercentage**: heap ban đầu khi JVM khởi động.
- **MaxRAMPercentage**: trần heap tối đa.
- **MinRAMPercentage**: dùng trong một số công thức với máy bộ nhớ nhỏ (ít gặp khi bạn set rõ), nhưng đặt cùng giá trị thể hiện ý định heap cố định.

### Lợi ích và đánh đổi
- **Lợi ích**: ít biến động kích thước heap, có thể giảm overhead resize và giúp dự đoán bộ nhớ; hữu ích khi bạn đã benchmark và muốn ổn định.
- **Đánh đổi**: JVM giữ phần heap lớn ngay từ đầu, container có ít "dư địa" cho non-heap nếu tính toán chật.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: mô tả đúng hiệu ứng gần cố định ~1GB và trade-off.
- **Sai (B)**: các cờ này dành cho heap sizing, không phải Metaspace.
- **Sai (C)**: đặt bằng nhau là hợp lệ và là cách cấu hình heap cố định theo phần trăm.
- **Sai (D)**: RAMPercentage là tỷ lệ phần trăm trên bộ nhớ, không phải 50MB cố định.

> Senior tip: heap cố định giúp tránh một số bất ngờ nhưng phải đảm bảo tổng (heap + metaspace + threads*stack + direct memory + overhead) nằm trong limit container. Nếu không chắc, để Initial thấp hơn Max cho JVM linh hoạt, nhưng luôn load-test và giám sát {{container_memory_working_set_bytes}} / OOMKilled.`
},
{
  id: 'qz-jvm-042', topic: 'jvm', level: 'lead', multi: true,
  q: 'Production báo lỗi {{java.lang.OutOfMemoryError: unable to create native thread}} dù heap còn trống. Những nguyên nhân/thao tác kiểm tra nào hợp lý? (Chọn 2)',
  options: [
    'Mỗi thread Java cần bộ nhớ native cho stack (điều khiển bởi {{-Xss}}, ví dụ 1MB/thread); tạo quá nhiều thread có thể cạn RAM/native memory hoặc chạm giới hạn số thread của OS/container dù heap chưa đầy',
    'Kiểm tra số lượng thread đang chạy ({{jcmd <pid> Thread.print}} hoặc monitoring), giới hạn thread pool, và xem giới hạn {{ulimit -u}}/cgroup pids/memory trong container',
    'Lỗi này luôn do heap quá nhỏ nên chỉ cần tăng {{-Xmx}}',
    'Giảm {{-Xss}} xuống 0 để thread không tốn stack',
    'Tăng kích thước Metaspace sẽ tạo thêm khả năng sinh thread native'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{unable to create native thread}} xảy ra khi JVM/OS không thể cấp phát tài nguyên để tạo thread mới (thường là bộ nhớ cho thread stack hoặc chạm giới hạn số lượng tiến trình/thread). Đây là vấn đề **native/OS-level**, không phải thiếu heap Java.

### Thuật ngữ
- **Thread stack**: vùng nhớ riêng của mỗi thread để lưu frame lời gọi hàm, biến local... Kích thước mặc định phụ thuộc nền tảng (thường ~1MB). {{-Xss}} đặt stack size mỗi thread.
- **Native memory**: bộ nhớ ngoài heap do JVM/OS cấp (stack, direct buffer, metaspace, thư viện native...).

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: nhiều thread * stack size lớn có thể ăn hết RAM còn lại; container limit thấp càng dễ xảy ra. Heap trống không giúp nếu native memory hết.
- **Đúng (B)**: kiểm tra thread count/pool (ví dụ tạo thread không giới hạn per request), giới hạn OS {{nproc}}/ulimit, và cgroup limits là bước chuẩn để khoanh vùng.
- **Sai (C)**: tăng {{-Xmx}} có thể làm **tệ hơn** vì bớt bộ nhớ còn lại cho native/thread stacks.
- **Sai (D)**: không thể đặt stack size bằng 0; stack quá nhỏ sẽ gây {{StackOverflowError}}.
- **Sai (E)**: Metaspace không cấp phát thread; không liên quan trực tiếp.

### Ví dụ
Ứng dụng tạo {{new Thread(...)}} cho mỗi request thay vì dùng thread pool giới hạn; dưới tải có 5000 thread * ~1MB stack = ~5GB ngoài heap -> OOM native thread.

> Senior tip: luôn dùng thread pool có giới hạn ({{ExecutorService}} với bounded queue/pool hợp lý). Trong container, cân đối {{-Xmx}}, {{-Xss}}, số thread tối đa và memory limit. Công cụ: {{jcmd VM.native_memory}} (nếu bật NMT), {{/proc/<pid>/limits}}, {{pmap}} (Linux).`
},
{
  id: 'qz-jvm-043', topic: 'jvm', level: 'senior',
  q: 'Bạn cần chọn collector cho một batch job chạy ban đêm: quan trọng nhất là xử lý xong nhanh (throughput cao), có thể chấp nhận pause vài giây thỉnh thoảng, heap 4GB, JDK 17 trên máy 8 CPU. Lựa chọn nào thường hợp lý nhất?',
  options: [
    'G1GC (mặc định) hoặc Parallel GC; Parallel GC thường tối ưu throughput bằng cách dùng nhiều thread GC và chấp nhận pause dài hơn, phù hợp batch khi latency không quan trọng',
    'ZGC vì batch job luôn cần pause dưới 1ms',
    'Serial GC vì có 8 CPU nhưng batch chỉ nên dùng 1 CPU để tiết kiệm điện',
    'Epsilon GC (no-op) để không tốn thời gian GC và tăng throughput'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Với batch job ưu tiên **throughput** (tổng lượng công việc/giờ) và chấp nhận pause, **Parallel GC** (còn gọi Throughput Collector) là lựa chọn truyền thống: thu gom bằng nhiều thread song song, tối ưu thời gian CPU dành cho ứng dụng nhưng pause có thể dài. G1GC cũng là lựa chọn tốt/cân bằng và là mặc định.

### Thuật ngữ
- **Throughput**: tỷ lệ thời gian chạy ứng dụng / (thời gian chạy + thời gian GC). Cao nghĩa là ít bị GC chiếm.
- **Pause time**: thời gian ứng dụng bị dừng do GC.
- **Parallel GC**: {{-XX:+UseParallelGC}} (ở một số cấu hình cũ là mặc định, tùy JDK/máy; JDK 9+ server thường mặc định G1).

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: đúng định hướng: Parallel GC nghiêng về throughput; G1GC cân bằng — cả hai có thể phù hợp batch, cần đo nhưng Parallel là đáp án kinh điển khi chấp nhận pause.
- **Sai (B)**: ZGC tối ưu pause thấp, thường trả chi phí throughput/CPU; batch không cần pause cực thấp.
- **Sai (C)**: Serial GC chỉ dùng 1 thread GC, không tận dụng 8 CPU, pause/throughput kém cho batch lớn.
- **Sai (D)**: Epsilon GC không thu gom rác; heap sẽ đầy và ứng dụng crash {{OutOfMemoryError}} — không dùng cho job chạy lâu.

> Senior tip: chọn GC theo SLO: latency (ZGC/Shenandoah/G1 mục tiêu pause) vs throughput (Parallel). Với batch, đo thời gian hoàn thành job end-to-end. Đừng quên cấu hình heap đủ lớn để giảm tần suất GC nhưng tránh vượt RAM máy.`
},
{
  id: 'qz-jvm-044', topic: 'jvm', level: 'senior',
  q: 'Khi dịch {{javac Hello.java}} ra {{Hello.class}}, file .class chứa gì và JVM làm gì ở bước "bytecode verification"?',
  options: [
    'File .class chứa bytecode (mã trung gian) và metadata; bytecode verification kiểm tra bytecode an toàn/hợp lệ (kiểu, stack map, nhảy lệnh hợp lệ...) trước khi thực thi để bảo vệ JVM khỏi code lỗi hoặc độc hại',
    'File .class chứa mã máy x86 đã tối ưu nên JVM chạy trực tiếp không cần kiểm tra',
    'Verification là bước nén file .class để giảm dung lượng trên disk',
    'Verification chỉ kiểm tra chính tả tên biến trong source code .java'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{.class}} chứa **bytecode** (tập lệnh của JVM, độc lập nền tảng) và constant pool/metadata. Khi class được nạp, JVM thực hiện **verification** (xác minh) để đảm bảo bytecode tuân thủ quy tắc (type safety, không tràn operand stack, jump hợp lệ...), giúp tránh crash hoặc lỗ hổng do bytecode sai.

### Quy trình liên quan (đơn giản hóa)
1. {{javac}}: source {{.java}} -> bytecode {{.class}}.
2. **Loading**: ClassLoader nạp bytecode.
3. **Linking**: gồm verification, preparation (cấp phát static), resolution (liên kết tham chiếu).
4. **Initialization**: chạy static initializer.
5. Thực thi bằng interpreter/JIT.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: mô tả đúng nội dung class file và mục đích verification trong an toàn/thành correctness.
- **Sai (B)**: bytecode không phải mã máy native của CPU cụ thể; mã máy native có thể được JIT tạo lúc runtime.
- **Sai (C)**: verification không phải nén; nén là việc khác (ví dụ jar/zip).
- **Sai (D)**: source .java không còn trong .class như mã nguồn để kiểm tra chính tả; verification làm việc trên bytecode.

> Senior tip: lỗi {{VerifyError}} thường gặp khi class được biên dịch/biến đổi không tương thích (instrumentation, mismatch version thư viện). Hiểu bytecode/verification giúp debug lỗi class loading khó và các vấn đề khi dùng agent APM/bytecode weaving.`
},
{
  id: 'qz-jvm-045', topic: 'jvm', level: 'senior',
  q: 'Service Java 17 trong container đôi khi bị Linux OOM Killer giết (exit code 137) nhưng trong log ứng dụng không thấy {{OutOfMemoryError}} của JVM. Tình huống nào giải thích hợp lý nhất?',
  options: [
    'Tiến trình vượt memory limit của container do bộ nhớ ngoài heap (native memory: thread stacks, direct buffers, metaspace, JNI...) tăng; kernel OOM Killer kết thúc process trước khi JVM kịp ném OutOfMemoryError trong heap',
    'JVM luôn ném OutOfMemoryError trước, nên exit 137 chắc chắn do lỗi code logic không liên quan bộ nhớ',
    'Exit 137 chứng tỏ heap Java đầy và GC log sẽ luôn có Full GC ngay trước đó',
    'Container limit không áp dụng cho tiến trình Java nên OOM Killer không thể giết JVM'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Exit code 137 thường nghĩa là process bị kill bởi SIGKILL (128+9), hay gặp khi **cgroup OOM** trong container. JVM có thể chết do tổng bộ nhớ (heap + native) vượt limit; nếu vượt ở native, JVM có thể không ném {{OutOfMemoryError}} heap, và kernel có thể giết đột ngột.

### Thuật ngữ
- **OOM Killer**: cơ chế Linux chọn process để kill khi hệ thống/cgroup hết bộ nhớ.
- **Direct buffer**: bộ nhớ native cấp phát qua NIO ({{ByteBuffer.allocateDirect}}), nằm ngoài heap.
- **RSS/working set**: tổng bộ nhớ thực tế process đang dùng (bao gồm heap và native).

### Điều tra gợi ý
1. Kiểm tra sự kiện container: "OOMKilled".
2. So sánh {{-Xmx}} + ước lượng non-heap với memory limit.
3. Xem metrics: heap usage, direct memory, thread count, metaspace.
4. Bật {{NativeMemoryTracking}} (NMT) ở môi trường phù hợp: {{-XX:NativeMemoryTracking=summary}}.

### Vì sao từng phương án đúng hoặc sai
- **Đúng (A)**: đúng nguyên nhân phổ biến: native memory vượt limit dẫn đến OOMKilled mà không có OOMError heap trong log Java.
- **Sai (B)**: JVM không phải lúc nào cũng kịp/log OOMError nếu kernel kill; exit 137 rất hay liên quan bộ nhớ container.
- **Sai (C)**: heap chưa chắc đầy; có thể heap nhỏ nhưng native lớn. Full GC không phải dấu hiệu bắt buộc.
- **Sai (D)**: container limit (cgroup) áp dụng cho toàn bộ process trong container, bao gồm JVM.

> Senior tip: quy tắc thực hành: đặt {{-Xmx}} đủ nhỏ để chừa "headroom" cho non-heap (thường 25-40% limit tùy số thread, direct buffer, thư viện native). Giám sát {{container_memory_working_set_bytes}} và tỷ lệ OOMKilled. Tránh leak direct buffer (Netty, NIO) và giới hạn thread/connection pool.`
},
{
  id: 'qz-collections-030', topic: 'collections', level: 'senior',
  q: `Hệ thống cần tra cứu đơn hàng theo mã đơn {{orderId}} trong thời gian gần như không phụ thuộc số lượng đơn, đồng thời khi xuất báo cáo phải duyệt đơn theo thứ tự nhập hệ thống. Cấu trúc nào phù hợp nhất?`,
  options: [
    `HashMap<String, Order> — tra cứu nhanh nhưng thứ tự duyệt không xác định và có thể thay đổi sau khi resize.`,
    `TreeMap<String, Order> — duyệt theo thứ tự sắp xếp mã đơn, không phải thứ tự nhập, và thao tác O(log n).`,
    `LinkedHashMap<String, Order> mặc định giữ thứ tự chèn, tra cứu O(1) trung bình.`,
    `ConcurrentHashMap<String, Order> — an toàn luồng nhưng không đảm bảo thứ tự duyệt.`
  ],
  answer: 2,
  explain: `**Đáp án đúng: LinkedHashMap<String, Order> giữ thứ tự chèn và tra cứu O(1) trung bình.**

### Vì sao đúng
HashMap băm key vào mảng bucket; thứ tự phần tử phụ thuộc hashCode và capacity, không đảm bảo thứ tự chèn, và có thể thay đổi khi resize. TreeMap duyệt theo thứ tự khóa (theo Comparator hoặc compareTo), không theo thứ tự thêm, và mỗi thao tác O(log n). LinkedHashMap là HashMap kèm danh sách liên kết kép nối các entry theo thứ tự chèn: get/put/remove vẫn O(1) trung bình (thêm chi phí nhỏ cho liên kết), và keySet/entrySet duyệt theo thứ tự chèn.

### Vì sao các phương án còn lại sai
- HashMap: thứ tự duyệt không đặc tả, phụ thuộc hashCode; sau resize có thể thay đổi.
- TreeMap: sắp xếp theo khóa, không theo thứ tự nhập; O(log n) chậm hơn O(1) khi chỉ cần tra cứu.
- ConcurrentHashMap: iterator weakly consistent, không cam kết thứ tự nào; dùng cho nhiều luồng ghi, không phải khi cần thứ tự chèn.

> Senior tip: cần thread-safe và thứ tự chèn → bọc LinkedHashMap bằng Collections.synchronizedMap và luôn khóa chính wrapper khi duyệt. Cần thứ tự sắp xếp khóa đồng thời → {{ConcurrentSkipListMap}}. Cần LRU cache → LinkedHashMap(16, 0.75f, true) kèm override removeEldestEntry (không thread-safe, trên production hãy dùng Caffeine).`
},
{
  id: 'qz-collections-031', topic: 'collections', level: 'senior',
  q: `Làm sao sau khi put vào HashMap rồi sửa trường dùng trong hashCode/equals của key, sau đó get lại key đó?
~~~java
class UserKey {
    String username;
    UserKey(String username) { this.username = username; }
    @Override public int hashCode() { return username.hashCode(); }
    @Override public boolean equals(Object o) {
        return o instanceof UserKey k && k.username.equals(username);
    }
}
Map<UserKey, String> map = new HashMap<>();
UserKey k = new UserKey("alice");
map.put(k, "vip");
k.username = "alice2";
System.out.println(map.get(k) + " " + map.get(new UserKey("alice")) + " " + map.size());
~~~`,
  options: [
    `null null 1`,
    `vip vip 1`,
    `null vip 2`,
    `vip null 1`
  ],
  answer: 0,
  explain: `**Đáp án đúng: null null 1.**

### Vì sao đúng
HashMap tính bucket từ hashCode lúc put: "alice" hash vào một bucket và lưu entry ở đó. Sau đó k.username = "alice2" thay đổi trạng thái của object key, nhưng entry vẫn nằm bucket cũ.

- map.get(k): hash của key hiện tại là "alice2" → đi bucket khác → không tìm thấy → null.
- map.get(new UserKey("alice")): đi đúng bucket cũ, nhưng entry lưu key k có username "alice2" → equals sai → null.
- size() vẫn là 1: entry mồ côi vẫn còn trong map, chỉ không tìm lại được được.

### Vì sao các phương án còn lại sai
- vip vip 1: tưởng HashMap theo dõi sự thay đổi của key hoặc get theo chuỗi tham chiếu object — sai.
- null vip 2: put cùng key logic (username "alice") chỉ tạo một entry; sửa key không tạo entry mới.
- vip null 1: đảo ngược kết quả của hai lệnh get.

### Nguyên tắc
Khóa dùng cho HashMap/HashSet nên bất biến sau khi đưa vào, hoặc ít nhất không được sửa các trường tham gia hashCode/equals. Nếu phải sửa, hãy remove entry cũ rồi put lại — dễ nhầm, tránh nếu có thể.

> Senior tip: bug này hay gặp khi object entity dùng làm key trong cache/map rồi sau khi cập nhật DB, trường id/code thay đổi: map "bị mất" entry và rò rỉ bộ nhớ (entry mồ côi không bao giờ remove). Dùng immutable record làm key, hoặc tra cứu bằng ID thô (String/Long) thay vì đối tượng domain.`
},
{
  id: 'qz-collections-032', topic: 'collections', level: 'senior',
  q: `Dùng for-each để xoá phần tử ở giữa danh sách, đoạn code sau in ra gì?
~~~java
List<String> logs = new ArrayList<>(List.of("a", "b", "c", "d"));
for (String s : logs) {
    if (s.equals("b")) {
        logs.remove(s);
    }
}
System.out.println(logs);
~~~`,
  options: [
    `[a, c, d]`,
    `ném ConcurrentModificationException`,
    `[a, b, c, d]`,
    `vòng lặp chạy vô hạn`
  ],
  answer: 1,
  explain: `**Đáp án đúng: ném ConcurrentModificationException.**

### Vì sao đúng
For-each trên ArrayList dùng Iterator ẩn danh. Iterator giữ expectedModCount = giá trị modCount của list khi tạo. Mỗi lần gọi next() so sánh modCount; khác nhau → ném ConcurrentModificationException (fail-fast).

Diễn biến: trả về "a", next() lấy "b"; logs.remove("b") xoá, modCount tăng, list thành ["a", "c", "d"]. Lần tiếp theo Iterator gọi next() để lấy phần tử sau → phát hiện modCount khác → ném exception trước khi đọc "c".

### Vì sao các phương án còn lại sai
- [a, c, d]: chỉ đúng nếu dùng Iterator.remove() hoặc removeIf() (cập nhật expectedModCount).
- [a, b, c, d]: remove đã xảy ra trước khi exception ném ra.
- Vòng lặp chạy vô hạn: con trỏ Iterator không lùi; vòng lặp kết thúc khi hết phần tử hoặc ném exception.

> Senior tip: fail-fast chỉ là cố gắng phát hiện (best-effort), Javadoc khuyên không dựa vào nó. Code đúng: logs.removeIf(s -> s.equals("b")) hoặc for (Iterator<String> it = logs.iterator(); it.hasNext();) { if (...) it.remove(); }. Tránh sửa list trực tiếp trong for-each.`
},
{
  id: 'qz-collections-033', topic: 'collections', level: 'senior',
  q: `TreeMap dùng comparator so sánh chỉ theo mã, trong khi equals so sánh cả mã và tên. Đoạn code sau in ra gì?
~~~java
record Code(String ma, String ten) {}
Comparator<Code> cmp = Comparator.comparing(Code::ma);
TreeMap<Code, String> map = new TreeMap<>(cmp);
map.put(new Code("A", "Alpha"), "first");
map.put(new Code("A", "Beta"), "second");
System.out.println(map.size() + " " + map.get(new Code("A", "Gamma")) + " "
    + new Code("A", "Alpha").equals(new Code("A", "Beta")));
~~~`,
  options: [
    `1 second false`,
    `2 first true`,
    `2 second false`,
    `1 null true`
  ],
  answer: 0,
  explain: `**Đáp án đúng: 1 second false.**

### Vì sao đúng
TreeMap/TreeSet không dùng equals/hashCode; chúng coi hai phần tử "trùng" khi comparator trả về 0. Ở đây comparator chỉ so sánh ma:

- Put "A"/"Alpha": entry 1.
- Put "A"/"Beta": compare với entry 1 về ma = 0 → coi là trùng key → ghi đè giá trị thành "second". Size vẫn 1.
- get(new Code("A", "Gamma")): compare với entry về ma = 0 → tìm thấy → trả "second", mặc dù object key khác và equals(...) là false.

### Vì sao các phương án còn lại sai
- 2 first true: TreeMap không giữ hai entry "compare bằng 0", và get trả "second" sau khi ghi đè.
- 2 second false: size không thể 2 vì hai entry compare == 0.
- 1 null true: get tìm thấy vì comparator báo bằng 0; equals của record so sánh cả hai thành phần nên false.

### Điều kiện
Comparator dùng trong TreeMap/TreeSet nên nhất quán với equals: compare(a, b) == 0 khớp với a.equals(b). Nếu không, put/get/contains cho kết quả ngạc nhiên và mất dữ liệu im lặng.

> Senior tip: khi sắp theo trường không duy nhất (ví dụ thời gian giao dịch), luôn thêm tie-breaker: comparingInt(Code::ma).thenComparing(Code::ten). Bug thật: dùng TreeSet khử trùng giao dịch theo timestamp, hai giao dịch cùng mili giây bị mất một cái mà không báo lỗi.`
},
{
  id: 'qz-collections-034', topic: 'collections', level: 'mid',
  q: `List.of tạo list bất biến. Đoạn code sau in ra gì?
~~~java
List<String> list = List.of("a", "b");
try {
    list.add("c");
    list.set(0, "x");
    System.out.println("chưa ném");
} catch (UnsupportedOperationException e) {
    System.out.println("UnsupportedOperationException");
}
~~~`,
  options: [
    `UnsupportedOperationException`,
    `chưa ném`,
    `NullPointerException`,
    `không ném exception, list thành [x, b, c]`
  ],
  answer: 0,
  explain: `**Đáp án đúng: UnsupportedOperationException.**

### Vì sao đúng
List.of (Java 9+) trả về list bất biến về cấu trúc: add, remove, set, clear, sort đều ném UnsupportedOperationException. Ở ví dụ, list.add("c") đã ném ngay, nên set và println không chạy.

List.of cũng cấm phần tử null: List.of("a", null) ném NullPointerException ngay khi tạo. Tuy nhiên bất biến chỉ là nóng: nếu phần tử là đối tượng mutable, nội dung đối tượng đó vẫn có thể sửa.

### Vì sao các phương án còn lại sai
- chưa ném: add không thành công, điều khiển nhảy vào catch.
- NullPointerException: List.of ném NPE khi phần tử null, không phải khi add vào list không chứa null.
- không ném exception: list từ List.of không cho sửa gì cả.

> Senior tip: cần list sửa được → new ArrayList<>(List.of(...)). Trả collection từ API public: nếu caller có thể sửa list gốc, dùng List.copyOf (snapshot thật); Collections.unmodifiableList chỉ là view chỉ đọc, list gốc sửa thì view thay đổi theo.`
},
{
  id: 'qz-collections-035', topic: 'collections', level: 'senior',
  q: `Danh sách ArrayList 1 triệu phần tử, cần thường xuyên xoá phần tử theo chỉ số i và gọi contains. Phát biểu nào đúng về chi phí?`,
  options: [
    `remove(i) O(1) vì chỉ đánh dấu phần tử đó là xóa`,
    `remove(i) O(n) vì phải dồn các phần tử sau i lên trước; contains O(n) duyệt tuần tự và dùng equals`,
    `Cả hai O(1) nhờ ArrayList dựa trên mảng`,
    `remove(i) O(n log n) do phải sắp xếp lại`
  ],
  answer: 1,
  explain: `**Đáp án đúng: remove(i) O(n), contains O(n).**

### Vì sao đúng
ArrayList lưu phần tử trong mảng Object[] liên tiếp:

- remove(i): xoá phần tử ở i, rồi dùng System.arraycopy dồn tất cả phần tử sau i sang trái một vị trí → trung bình O(n); khi i = 0 thì gần n phần tử bị dồn.
- contains(e): duyệt từ đầu tới cuối, gọi equals cho mỗi phần tử → O(n); không có hash nên không tra cứu ngay.

### Vì sao các phương án còn lại sai
- O(1) đánh dấu xoá: ArrayList không dùng tombstone/delete mark; mảng phải dồn để không có khoảng trống.
- Cả hai O(1): chỉ get(i)/set(i) mới O(1) nhờ truy cập trực tiếp mảng.
- O(n log n): không có sắp xếp nào xảy ra khi xoá.

### Lựa chọn thực tế
Nếu xoá giữa danh sách rất nhiều và thứ tự không quan trọng, thủ thuật đổi phần tử tại i với phần tử cuối rồi removeLast() (Java 21) là O(1), nhưng thay đổi thứ tự. Nếu cần tra cứu theo khóa thường xuyên, hãy dùng HashMap thay vì duyệt contains trên list.

> Senior tip: remove(Object o) (xoá theo giá trị) cũng O(n) vì phải tìm phần tử bằng equals trước rồi mới dồn mảng. Phân biệt rõ hai overload remove(int index) và remove(Object): truyền Integer vào List<Integer> sẽ gọi remove(Object) — xoá theo giá trị chứ không phải vị trí, đây là nguồn bug hay gặp.`
},
{
  id: 'qz-collections-036', topic: 'collections', level: 'senior', multi: true,
  q: `(Chọn 2) Về độ phức tạp thao tác collection phổ biến, phát biểu nào đúng?`,
  options: [
    `ArrayList.get(i) O(1) vì truy cập trực tiếp qua mảng nội bộ`,
    `LinkedList.add(index, e) luôn O(1) vì chỉ thay đổi liên kết`,
    `HashMap.get(key) O(1) đảm bảo mọi lúc, kể cả nhiều va chạm`,
    `TreeMap.get(key) O(log n) trung bình và xấu nhất do cây đỏ-đen cân bằng`,
    `ArrayList.contains(e) O(1) vì dùng băm`
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: ArrayList.get(i) O(1) và TreeMap.get(key) O(log n).**

### Vì sao đúng
- ArrayList dựa trên mảng: lấy phần tử theo chỉ số là phép toán mảng trực tiếp O(1).
- TreeMap là cây đỏ-đen cân bằng: get/put/remove đều O(log n) trong mọi trường hợp, khác HashMap phụ thuộc chất lượng hashCode.

### Vì sao các phương án còn lại sai
- LinkedList.add(index, e) O(1): chỉ O(1) sau khi đã đến được nút đó; duyệt đến vị trí index là O(n). Thêm vào đầu/cuối thì O(1).
- HashMap.get O(1) đảm bảo: O(1) trung bình assumes hashCode phân bố tốt. Nhiều va chạm → bin dài O(n), hoặc cây O(log n) sau treeify (ngưỡng 8, table ≥ 64).
- ArrayList.contains O(1): không có cấu trúc băm; duyệt và equals từng phần tử → O(n).

> Senior tip: phỏng vấn hay hỏi "khi nào chọn ArrayList vs LinkedList?" — đáp án thực tế: gần như luôn ArrayList (cache-friendly, O(1) random access), LinkedList chỉ khi thêm/xoá nhiều ở đầu hoặc cuối danh sách và không truy cập ngẫu nhiên. Với tra cứu theo khóa, dùng Map thay vì contains trên List.`
},
{
  id: 'qz-collections-037', topic: 'collections', level: 'mid',
  q: `HashMap cho phép mấy key null, hệ số tải mặc định bao nhiêu, và put key đã có làm gì?
~~~java
Map<String, Integer> map = new HashMap<>();
map.put(null, 10);
map.put(null, 20);
System.out.println(map.get(null) + " " + map.size());
~~~`,
  options: [
    `10 1`,
    `20 1`,
    `20 2`,
    `ném NullPointerException vì key null`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 20 1.**

### Vì sao đúng
HashMap cho phép một key null (hash của null quy ước là 0, nằm bucket 0) và nhiều value null. put(null, 10) tạo entry; put(null, 20) tìm thấy cùng key null → ghi đè giá trị thành 20. Size là 1 vì chỉ có một entry key null.

Hệ số tải mặc định là 0.75. Khi size > capacity * 0.75, HashMap tạo bảng mới gấp đôi capacity và rehash mọi entry vào vị trí mới (chi phí O(n)). Default capacity 16 → threshold 12.

### Vì sao các phương án còn lại sai
- 10 1: put với key đã có ghi đè, không giữ cả hai.
- 20 2: chỉ một key null được phép, nên không có hai entry.
- Ném NullPointerException vì key null: HashMap chấp nhận null key/value; là ConcurrentHashMap cấm cả null key lẫn null value (ném NPE).

> Senior tip: put null vào map dùng để đếm hoặc lưu trạng thái là bẫy: nếu sau đó gán int n = map.get(key) thì unboxing null ném NullPointerException. Dùng Integer và kiểm tra null tường minh, hoặc map.merge(k, 1, Integer::sum) (key chưa có sẽ gán giá trị mới, không bao giờ null).`
},
{
  id: 'qz-collections-038', topic: 'collections', level: 'senior',
  q: `Map<String, Integer> sync = Collections.synchronizedMap(new HashMap<>());
sync.put("a", 1);
Hai luồng cùng chạy, một luồng duyệt sync.keySet() bằng for-each không khóa wrapper, luồng khác gọi sync.put(...). Điều gì có thể xảy ra?`,
  options: [
    `An toàn vì synchronizedMap đã khóa toàn bộ map trong toàn bộ vòng lặp duyệt`,
    `Có thể ném ConcurrentModificationException ở luồng duyệt nếu luồng khác sửa map; phải khóa wrapper: synchronized(sync) { for (...) }`,
    `Không bao giờ ném exception vì wrapper đã xử lý đồng bộ mọi thao tác`,
    `Chỉ ném exception nếu map rỗng`
  ],
  answer: 1,
  explain: `**Đáp án đúng: có thể ném ConcurrentModificationException; phải khóa wrapper khi duyệt.**

### Vì sao đúng
Collections.synchronizedMap gói map và khóa một đối tượng nội bộ mỗi lần gọi một phương án duy nhất (get, put, size…). Nhưng việc duyệt sync.keySet() là nhiều lần gọi iterator/hasNext/next trên view của HashMap gốc; iterator của bản gốc không biết đến wrapper. Nếu luồng khác put giữa lúc duyệt, modCount của HashMap gốc thay đổi → iterator ném ConcurrentModificationException.

Cách đúng:
~~~java
synchronized (sync) {
    for (String k : sync.keySet()) { ... }
}
~~~
Trong khối này, đồng thời chặn các luồng khác sửa sync (tất cả thao tác trên wrapper khóa cùng một monitor).

### Vì sao các phương án còn lại sai
- An toàn toàn vòng lặp: wrapper chỉ bảo đảm nguyên tử từng lệnh, không kéo dài khóa qua vòng lặp.
- Không bao giờ ném: đúng là vi phạm non-interference, iterator của bản gốc sẽ phát hiện sự thay đổi.
- Chỉ khi rỗng: race xảy ra bất cứ khi nào có sửa song song, không phụ thuộc rỗng hay không.

> Senior tip: quy tắc: duyệt collection được bọc synchronizedMap/Hashtable/Vector phải synchronized trên chính đối tượng bọc trong toàn bộ thời gian duyệt. Tiện hơn là dùng {{ConcurrentHashMap}} (iterator weakly consistent, không ném ConcurrentModificationException) khi cần đồng thời.`
},
{
  id: 'qz-collections-039', topic: 'collections', level: 'lead', multi: true,
  q: `(Chọn 2) Đoạn code nào sau đây ném ConcurrentModificationException khi chạy trên ArrayList?`,
  options: [
    `Dùng for-each, gọi list.remove(e) trong vòng lặp khi tìm thấy phần tử cần xoá`,
    `Dùng Iterator tường minh và gọi it.remove() ngay sau it.next()`,
    `Gọi list.removeIf(e -> ...)`,
    `Dùng stream().forEach(e -> list.remove(e))`,
    `Duyệt ngược for (int i = list.size() - 1; i >= 0; i--) và list.remove(i)`
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: for-each + list.remove và stream().forEach + list.remove.**

### Vì sao đúng
- For-each tạo ẩn danh Iterator. list.remove(s) sửa trực tiếp list, làm tăng modCount; lần gọi next() tiếp theo của Iterator so sánh expectedModCount, khác nhau → ném ConcurrentModificationException.
- stream().forEach(e -> list.remove(e)): spliterator của ArrayList là fail-fast; trong lúc stream đang duyệt, việc sửa list trực tiếp làm thay đổi modCount → lần truy cập phần tử tiếp theo ném exception (vi phạm non-interference).

### Vì sao các phương án còn lại sai
- Iterator.remove(): xóa phần tử vừa trả về và cập nhật expectedModCount → an toàn, không ném exception.
- removeIf(): đánh dấu cần xoá rồi dồn mảng một lần, cập nhật modCount một cách nhất quán → không ném exception.
- Duyệt ngược remove(i): không dùng Iterator, chỉ thay đổi mảng theo chỉ số của mình → không ai kiểm tra modCount → không ném exception.

> Senior tip: cần lọc và xoá trong cùng lúc → ưu tiên list.removeIf(predicate) (gọn, O(n) dồn một lần). Nếu cần cả phần tử xoá mà Iterator.remove() quá chậm trên ArrayList (dồn O(n) mỗi lần), hãy xây list mới bằng stream filter hoặc dùng cấu trúc phù hợp hơn.`
},
{
  id: 'qz-collections-040', topic: 'collections', level: 'senior',
  q: `Dùng đối tượng mutable làm key HashMap, sau khi put rồi sửa trường dùng trong hashCode/equals, sau đó remove key theo giá trị ban đầu?
~~~java
class Key {
    int id;
    Key(int id) { this.id = id; }
    @Override public int hashCode() { return id; }
    @Override public boolean equals(Object o) {
        return o instanceof Key k && k.id == id;
    }
}
Map<Key, String> map = new HashMap<>();
Key k = new Key(1);
map.put(k, "a");
k.id = 2;
System.out.println(map.remove(new Key(1)) + " " + map.size());
~~~`,
  options: [
    `a 1`,
    `null 1`,
    `a 0`,
    `null 0`
  ],
  answer: 1,
  explain: `**Đáp án đúng: null 1.**

### Vì sao đúng
map.put(k, "a"): key có id = 1, hash 1, entry lưu trong bucket 1. Sau k.id = 2, object key thay đổi nhưng entry vẫn nằm bucket 1.

map.remove(new Key(1)): tính hash 1 → vào bucket 1, duyệt entry, gọi equals(entry.key = k có id = 2, new Key(1) id = 1) → false → không tìm thấy → trả null. Entry mồ côi vẫn còn trong map → size() = 1.

### Vì sao các phương án còn lại sai
- a 1: remove không tìm thấy key vì hashCode/equals của key đã bị thay đổi sau khi put.
- a 0 / null 0: entry chưa bao giờ bị lấy ra, size vẫn 1.

### Hậu quả
Entry mồ côi giữ mạnh cả key và value → không bị GC, rò rỉ bộ nhớ, và không bao giờ remove/tra cứu được bằng key logic ban đầu.

> Senior tip: khóa trong HashMap/HashSet nên bất biến (record, String, Integer, Long…) và không bao giờ sửa trường tham gia hashCode/equals sau khi đưa vào map. Nách thiết kế: tra cứu bằng ID thô (String/Long) thay vì đối tượng domain có thể thay đổi.`
},
{
  id: 'qz-collections-041', topic: 'collections', level: 'senior', multi: true,
  q: `(Chọn 2) Về List.of (Java 9+), phát biểu nào đúng?`,
  options: [
    `List.of(null) ném NullPointerException vì collection này không chấp nhận phần tử null`,
    `list.add("c") ném UnsupportedOperationException vì cấu trúc bất biến`,
    `list.set(0, "x") chạy được vì List.of chỉ cấm thêm/xoá`,
    `List.of("a", null) chứa được một phần tử null`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: List.of(null) ném NullPointerException và add ném UnsupportedOperationException.**

### Vì sao đúng
- List.of kiểm tra null ngay khi tạo: bất kỳ phần tử null nào → NullPointerException. Điều này cũng áp dụng List.of("a", null).
- Trả về list bất biến cấu trúc: add, remove, set, clear, sort đều ném UnsupportedOperationException.

### Vì sao các phương án còn lại sai
- set chạy được: set cũng sửa cấu trúc (thay phần tử tại vị trí) → UnsupportedOperationException, giống add.
- List.of("a", null) chứa null: null bị chặn ở lúc tạo, ném NullPointerException trước khi list có thể tồn tại.

### Lưu ý
Bất biến là nóng: danh sách không được thay thành phần, nhưng nếu phần tử là đối tượng mutable (ví dụ List.of(new StringBuilder("a"))), nội dung phần tử đó vẫn có thể sửa và ảnh hưởng tới danh sách.

> Senior tip: dùng List.of cho hằng số dữ liệu (cấu hình, danh sách mã trạng thái) để ngăn sửa nhầm và thể hiện ý định "không đụng". Cần list sửa được → new ArrayList<>(List.of(...)); cần snapshot an toàn từ list caller → List.copyOf.`
},
{
  id: 'qz-collections-042', topic: 'collections', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
TreeMap<Integer, String> m = new TreeMap<>();
m.put(10, "a");
m.put(20, "b");
m.put(30, "c");
System.out.println(m.floorKey(25) + " " + m.ceilingKey(25) + " "
    + m.higherKey(20) + " " + m.lowerKey(20));
~~~`,
  options: [
    `10 20 20 10`,
    `20 20 30 10`,
    `20 30 30 10`,
    `30 30 30 10`
  ],
  answer: 2,
  explain: `**Đáp án đúng: 20 30 30 10.**

### NavigableMap là gì
{{TreeMap}} (cây đỏ-đen, các phần tử luôn được sắp theo khóa) ngoài các method cơ bản còn implements {{NavigableMap}} — nhóm method "tìm lân cận" rất mạnh: tìm khóa lớn nhất/nhỏ nhất trong một khoảng, hoặc lấy "sàn/trần" quanh một mốc. Đây là thứ hay dùng khi làm lịch, phiên bản, khoảng giá.

### Bấm từng method
- {{floorKey(25)}}: khóa lớn nhất mà **nhỏ hơn hoặc bằng** 25 → 20.
- {{ceilingKey(25)}}: khóa nhỏ nhất mà **lớn hơn hoặc bằng** 25 → 30.
- {{higherKey(20)}}: khóa nhỏ nhất mà **lớn hơn hẳn** 20 (không tính 20) → 30.
- {{lowerKey(20)}}: khóa lớn nhất mà **nhỏ hơn hẳn** 20 (không tính 20) → 10.

Ghép lại: {{20 30 30 10}}.

### Vì sao các phương án còn lại sai
- **10 20 20 10**: nhầm floorKey(25) thành 10 và ceilingKey(25) thành 20 — Floor là "sàn" (nhỏ nhất trong các số ≥ mốc... thực ra floor là lớn nhất trong các số ≤ mốc), dễ lẫn với lower.
- **20 20 30 10**: nhầm ceilingKey(25) = 20 (20 < 25 nên không phải trần) và higherKey(20) = 20 (higher phải lớn hơn hẳn).
- **30 30 30 10**: nhầm floorKey(25) = 30 (30 > 25 nên không phải sàn).

### Quy tắc nhớ nhanh
- floor = "≤" (nhỏ hơn hoặc bằng), ceiling = "≥" (lớn hơn hoặc bằng).
- lower = "<" (nhỏ hơn hẳn), higher = ">" (lớn hơn hẳn).
- Tất cả trả {{null}} nếu không có khóa thỏa (không ném exception).

> Senior tip: khi cần "đơn hàng gần nhất trước/sau một mốc thời gian", {{floorEntry}}/{{ceilingEntry}} trả cả entry (key + value) và an toàn hơn tự get. Các view {{headMap}}/{{tailMap}}/{{subMap}} mặc định **không bao gồm** mốc (inclusive = false); muốn bao gồm thì dùng overload có tham số boolean.`
},
{
  id: 'qz-collections-043', topic: 'collections', level: 'lead',
  q: `Vì sao {{HashMap}} luôn có capacity là **luỹ thừa của 2** và dùng công thức {{h ^ (h >>> 16)}} trước khi lấy chỉ số bucket?`,
  options: [
    `Capacity luỹ thừa 2 nên (n-1) có toàn bit thấp bằng 1, cho phép index = (n-1) & hash (phép AND nhanh) thay cho phép chia lấy dư; spread h ^ (h >>> 16) trộn bit cao xuống bit thấp để giảm va chạm`,
    `Capacity là số nguyên tố để giảm va chạm, index = hash % capacity`,
    `Spread h ^ (h >>> 16) làm mất thông tin bit cao nên bucket chỉ phụ thuộc 16 bit thấp, làm tăng va chạm`,
    `HashMap dùng phép chia lấy dư vì phép AND chỉ hoạt động với capacity lẻ`
  ],
  answer: 0,
  explain: `**Đáp án đúng: capacity luỹ thừa 2 + spread để AND thay chia và trộn bit.**

### Vì sao cần "trộn bit" (spread)
{{HashMap}} băm khóa bằng {{hashCode()}} rồi cắt một đoạn bit để chọn bucket. Nếu chỉ dùng đúng {{n-1}} bit thấp (với n là capacity), thì hai khóa chỉ khác nhau ở **bit cao** của hash sẽ rơi vào cùng bucket dù bản thân hash khác nhau → va chạm (collision) tăng, hiệu năng giảm. Để khắc phục, HashMap trộn: {{h = key.hashCode(); h = h ^ (h >>> 16);}} — lấy 16 bit cao XOR với 16 bit thấp, đưa thông tin bit cao xuống vùng bit thấp sẽ được dùng. Chi phí một phép XOR + dịch, không đáng kể.

### Vì sao capacity là luỹ thừa 2
Khi capacity n là luỹ thừa 2 (16, 32, 64…), {{n-1}} có dạng 0…01111 (toàn bit thấp bằng 1). Khi đó {{index = (n-1) & hash}} (phép AND) tương đương {{hash % n}} nhưng **nhanh hơn nhiều** (AND một lệnh máy, không cần phép chia). Đây là lý do HashMap không dùng capacity tùy ý.

### Ví dụ số
capacity 16 → n-1 = 15 = 0b1111. hash (sau spread) = 0b…0110 → index = 0110 & 1111 = 6. Nếu capacity là 15 (không luỹ thừa 2) thì 14 = 0b1110, phép AND sẽ luôn mất bit thấp nhất → phân bố lệch.

### Vì sao các phương án còn lại sai
- **Số nguyên tố + %**: đây là cách của một số hash table khác (ví dụ Java 7 HashMap dùng luỹ thừa 2 chứ không nguyên tố); % chậm hơn AND.
- **Spread làm mất bit cao**: ngược lại, spread **giữ** và trộn thông tin bit cao xuống thấp, giảm va chạm.
- **AND chỉ chạy với capacity lẻ**: AND chạy với mọi số; chỉ khi capacity là luỹ thừa 2 thì (n-1) mới có toàn bit thấp = 1 nên mới tương đương %.

### Liên hệ treeify
Khi một bucket quá dài (≥ 8 node và table ≥ 64), HashMap chuyển bucket đó thành cây đỏ-đen để get từ O(n) về O(log n). Spread tốt giúp bucket ngắn, ít khi phải treeify.

> Senior tip: đừng tự viết {{hashCode()}} trả về hằng số (mọi key dồn một bucket) — lúc đó dù có spread, mọi hash đều bằng nhau nên vẫn va chạm toàn bộ. Dùng {{Objects.hash(...)}} hoặc record tự sinh, và nhớ khóa phải bất biến.`
},
{
  id: 'qz-collections-044', topic: 'collections', level: 'senior',
  q: `Đoạn code sau chạy trên Java 17 cho kết quả gì?
~~~java
Map<String, Integer> m = new ConcurrentHashMap<>();
m.computeIfAbsent("a", k -> m.computeIfAbsent("a", x -> 1));
System.out.println(m);
~~~`,
  options: [
    `In ra {a=1} vì computeIfAbsent lồng nhau được hỗ trợ đầy đủ`,
    `Ném StackOverflowError do đệ quy vô hạn`,
    `Chương trình treo vĩnh viễn (deadlock) trên cùng một bin`,
    `Ném IllegalStateException (Recursive update) vì phát hiện cập nhật đệ quy trong cùng bin`
  ],
  answer: 3,
  explain: `**Đáp án đúng: ném IllegalStateException với thông điệp Recursive update.**

### Cái gì đang xảy ra
{{ConcurrentHashMap.computeIfAbsent(k, f)}} đảm bảo hàm {{f}} chạy **tối đa một lần** cho mỗi khóa bằng cách giữ **khóa (lock) của bin** chứa khóa {{k}} trong suốt thời gian chạy {{f}}. Trong ví dụ, khi đang giữ khóa bin của "a", hàm lại gọi {{computeIfAbsent("a", …)}} — chính là khóa "a" đang giữ, cùng một bin, nên thread cố giữ thêm một khóa mà nó đang giữ → đệ quy trên cùng một bin.

### Vì sao ném IllegalStateException
Từ **Java 9**, để tránh treo/đệ quy vô hạn, {{ConcurrentHashMap}} **phát hiện** trường hợp này và ném {{IllegalStateException("Recursive update")}}. (Ở Java 8, hành vi không xác định: có thể deadlock, stack overflow, hoặc chạy nếu khác bin — đây chính là lý do Java 9 thêm kiểm tra.) Thông điệp "Recursive update" nghĩa là "bạn đang cập nhật map lần nữa ngay trong lúc đang cập nhật".

### Vì sao các phương án còn lại sai
- **In {a=1}**: hàm lồng nhau không được phép khi cùng bin; không có kết quả nào được in ra.
- **StackOverflowError**: không phải đệ quy Java thuần (mỗi lần gọi không tạo thêm frame vô hạn theo cách đó); cơ chế khóa của CHM chặn trước bằng IllegalStateException.
- **Treo vĩnh viễn**: Java 9+ đã chặn bằng exception thay vì để treo; treo là hành vi có thể gặp ở Java 8 chứ không phải Java 17.

### Cách làm đúng
Tính toán giá trị **không** gọi lại chính map đó trong hàm, hoặc tính trước rồi mới put:
~~~java
int b = m.computeIfAbsent("b", x -> 1);   // tính "b" trước
m.computeIfAbsent("a", k -> b);            // rồi mới tới "a"
~~~
Với giá trị tốn kém (gọi DB, RPC), dùng {{CompletableFuture}} + {{AsyncLoadingCache}} (Caffeine) để không giữ khóa bin trong lúc I/O.

> Senior tip: hàm truyền vào {{computeIfAbsent}}/{{compute}}/{{merge}} của {{ConcurrentHashMap}} chạy **trong lúc giữ khóa bin** — phải ngắn, không I/O, không gọi lại chính map, không ném checked exception. Đây là lỗi phỏng vấn kinh điển: "computeIfAbsent có an toàn không?" — an toàn khi hàm thuần và ngắn.`
},
{
  id: 'qz-collections-045', topic: 'collections', level: 'senior', multi: true,
  q: `(Chọn 2) Về {{CopyOnWriteArrayList}} (mảng ghi-khi-sao-chép, Java 5), phát biểu nào đúng?`,
  options: [
    `iterator là snapshot tại thời điểm tạo: không ném ConcurrentModificationException và không thấy thay đổi xảy ra sau đó`,
    `mỗi lần add/set/remove đều copy toàn bộ mảng nền (O(n)) nên hợp với workload đọc nhiều, ghi rất ít`,
    `mọi thao tác get/add đều O(1) và an toàn đa luồng mà không tốn thêm bộ nhớ`,
    `iterator phản ánh ngay mọi thay đổi của list theo thời gian thực (real-time) như ArrayList`,
    `vì copy mảng nên không cần bất kỳ khoá nào, nhiều thread ghi cùng lúc vẫn luôn đúng`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: iterator là snapshot (không CME) và ghi tốn O(n) do copy mảng.**

### CopyOnWriteArrayList là gì
Là một {{List}} an toàn đa luồng, nhưng theo chiến lược "đọc thì tự do, ghi thì copy cả mảng": mỗi khi có thay đổi cấu trúc ({{add}}/{{set}}/{{remove}}), nó tạo một **bản sao mới** của mảng nền rồi mới thay con trỏ. Nhờ vậy các thread đang đọc (kể cả đang duyệt bằng iterator) vẫn thấy mảng cũ, không bị ảnh hưởng.

### Vì sao hai phát biểu đúng
- **Snapshot iterator**: iterator giữ tham chiếu tới mảng tại thời điểm tạo; không có khái niệm {{modCount}} như ArrayList nên **không ném** {{ConcurrentModificationException}}, và cũng **không** thấy phần tử thêm/xoá sau đó. Đây là điểm khác biệt lớn so với fail-fast của ArrayList.
- **Ghi O(n)**: mỗi lần ghi phải copy toàn bộ mảng (chi phí bộ nhớ tạm gấp đôi). Vì thế nó chỉ hợp khi **đọc rất nhiều, ghi cực ít** — ví dụ danh sách listener/cấu hình nạp một lần rồi đọc liên tục.

### Vì sao các phương án còn lại sai
- **O(1) không tốn thêm bộ nhớ**: get là O(1) nhưng add/set/remove là O(n) và tốn bộ nhớ bản sao.
- **Real-time như ArrayList**: ngược lại, iterator là snapshot, không thấy thay đổi.
- **Không cần khoá, nhiều thread ghi cùng lúc vẫn đúng**: việc ghi vẫn được **serialize bằng một lock** (ReentrantLock) để hai lần copy không đè nhau; "không cần khoá" là sai.

> Senior tip: trong production, nếu cần list an toàn đa luồng đọc/ghi xen kẽ, {{CopyOnWriteArrayList}} thường **tệ** vì mỗi lần ghi copy O(n); cân nhắc {{ConcurrentHashMap}} với key là phần tử, hoặc Caffeine, hoặc {{Collections.synchronizedList}} kèm khóa khi duyệt. CopyOnWrite chỉ thắng khi tỉ lệ đọc/ghi rất cao (như danh sách listener).`
},
{
  id: 'qz-collections-046', topic: 'collections', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
PriorityQueue<Integer> pq = new PriorityQueue<>();
pq.add(3);
pq.add(1);
pq.add(2);
System.out.println(pq.peek() + " " + pq.poll() + " " + pq.poll());
~~~`,
  options: [
    `1 3 2`,
    `1 1 2`,
    `3 3 1`,
    `ném NullPointerException vì PriorityQueue cấm null`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 1 1 2.**

### PriorityQueue là gì
{{PriorityQueue}} (Java 5) là hàng đợi ưu tiên dựa trên **min-heap** (cây nén trong mảng, gốc luôn là phần tử nhỏ nhất theo thứ tự tự nhiên hoặc Comparator). Nó không sắp toàn bộ phần tử — chỉ đảm bảo phần tử "nhỏ nhất" luôn ở đầu ({{peek}}/{{poll}}).

### Bấm từng dòng
- Thêm 3, 1, 2. Heap giữ phần tử nhỏ nhất ở gốc.
- {{peek()}} trả gốc (nhỏ nhất) nhưng **không xoá** → 1.
- {{poll()}} trả gốc rồi **xoá** và sắp lại heap → 1.
- {{poll()}} lần nữa → 2.
Ghép lại: {{1 1 2}}.

### Vì sao các phương án còn lại sai
- **1 3 2**: tưởng peek rồi poll trả phần tử khác nhau; thực ra cả hai đều thao tác trên gốc (nhỏ nhất), peek không xoá nên poll đầu vẫn là 1.
- **3 3 1**: tưởng là max-heap (gốc lớn nhất); mặc định PriorityQueue là **min-heap**.
- **NullPointerException vì cấm null**: đoạn code không thêm null nào; PriorityQueue **thực sự cấm null** ({{add(null)}} ném NPE vì null không so sánh được), nhưng ở đây không có null nên không ném.

### Lưu ý quan trọng
{{iterator()}} của PriorityQueue duyệt theo thứ tự mảng heap, **không** phải thứ tự sắp xếp. Muốn lấy ra theo thứ tự tăng dần phải {{poll()}} liên tục. Với object, phải truyền {{Comparator}} hoặc để phần tử implements {{Comparable}}.

> Senior tip: PriorityQueue **không thread-safe**; cần đa luồng dùng {{PriorityBlockingQueue}}. Khi top-K với dữ liệu lớn, dùng min-heap kích thước K (giữ K phần tử lớn nhất) — xem bài "top 100 sản phẩm". Nếu hai phần tử "bằng nhau" theo comparator, PriorityQueue không đảm bảo thứ tự ổn định.`
},
{
  id: 'qz-collections-047', topic: 'collections', level: 'senior',
  q: `Đoạn code sau cho kết quả gì?
~~~java
Map<String, Integer> src = new HashMap<>();
src.put("a", null);
Map<String, Integer> copy = Map.copyOf(src);
System.out.println(copy);
~~~`,
  options: [
    `In ra {a=null} vì Map.copyOf giữ nguyên null`,
    `Ném UnsupportedOperationException`,
    `Ném NullPointerException vì Map.copyOf cấm key và value null`,
    `In ra {} vì null bị bỏ qua`
  ],
  answer: 2,
  explain: `**Đáp án đúng: ném NullPointerException.**

### Map.copyOf là gì
{{Map.copyOf(m)}} (Java 10) tạo một **bản copy bất biến** (immutable) của map: không cho sửa cấu trúc, và **không chấp nhận khóa hoặc value null** — nếu có, nó ném {{NullPointerException}} ngay khi tạo. Đây là điểm khác biệt cố ý so với {{Collections.unmodifiableMap}}.

### Vì sao ném NPE
{{src}} có value null ({{src.put("a", null)}}). Khi {{Map.copyOf}} duyệt để copy, nó kiểm tra từng entry và gặp value null → ném {{NullPointerException}}. Tương tự {{List.copyOf}}/{{Set.copyOf}} cũng cấm null; {{Map.of}}/{{List.of}} cũng vậy. Mục đích: collection bất biến "sạch" không có null để tránh {{contains(null)}} mơ hồ và lỗi unboxing về sau.

### Vì sao các phương án còn lại sai
- **In {a=null}**: copyOf không giữ null; nó từ chối trước khi tạo xong.
- **UnsupportedOperationException**: đây là exception khi **sửa** list/map bất biến (add/put), không phải khi tạo từ nguồn có null.
- **In {}**: không bỏ qua null; ném lỗi chứ không lọc.

### So sánh nhanh
- {{Collections.unmodifiableMap(src)}}: là **view chỉ đọc**, **chấp nhận null**, và vẫn phản ánh thay đổi của {{src}}.
- {{Map.copyOf(src)}}: **snapshot bất biến thật**, **cấm null**, tách rời khỏi {{src}}.

> Senior tip: khi migrate từ {{unmodifiableMap}} sang {{Map.copyOf}} để "bất biến thật", hãy grep các chỗ value có thể null — production sẽ nổ NPE. Nếu buộc phải giữ null, dùng {{Collections.unmodifiableMap}} hoặc {{Optional}} thay cho null.`
},
{
  id: 'qz-collections-048', topic: 'collections', level: 'senior',
  q: `Về các bulk operation của {{ConcurrentHashMap}} ({{forEach}}, {{search}}, {{reduce}}, Java 8), phát biểu nào đúng?`,
  options: [
    `Chúng duyệt song song khi số phần tử vượt parallelismThreshold, dùng ForkJoinPool.commonPool; search trả phần tử khớp đầu tiên, reduce gộp kết quả, forEach áp dụng action`,
    `Chúng khoá toàn bộ map trong lúc duyệt để đảm bảo nhất quán`,
    `Chúng luôn chạy tuần tự trên thread gọi, không bao giờ song song`,
    `Chúng ném ConcurrentModificationException nếu map bị sửa trong lúc duyệt`
  ],
  answer: 0,
  explain: `**Đáp án đúng: bulk operation duyệt song song theo ngưỡng, không khóa, không CME.**

### Bulk operation là gì
Từ Java 8, {{ConcurrentHashMap}} có nhóm method "duyệt và xử lý hàng loạt" song song: {{forEach}}, {{search}}, {{reduce}}, {{forEachKey}}, {{searchKeys}}, {{reduceValues}}… Chúng nhận một {{parallelismThreshold}} (ngưỡng song song): nếu số phần tử vượt ngưỡng, việc duyệt được chia cho nhiều thread (dùng {{ForkJoinPool.commonPool}}); nếu dưới ngưỡng thì chạy tuần tự trên thread gọi để tránh overhead.

### Vì sao phát biểu đúng
- {{search(threshold, f)}} trả về **phần tử đầu tiên** mà hàm {{f}} cho kết quả khác null (thao tác short-circuit, dừng sớm khi tìm thấy).
- {{reduce(threshold, f, identity)}} gộp tất cả kết quả bằng hàm tích lũy.
- {{forEach(threshold, f)}} áp dụng action cho mỗi phần tử.
- Tất cả **không khóa** map và **không ném** {{ConcurrentModificationException}} (iterator của CHM là weakly consistent — nhất quán yếu, thấy được một phần thay đổi nhưng không lỗi).

### Vì sao các phương án còn lại sai
- **Khóa toàn bộ map**: bulk op không khóa; chính nhờ vậy mới song song. Đổi lại, kết quả là ảnh chụp nhất quán yếu tại một thời điểm, không phải snapshot.
- **Luôn tuần tự**: chúng chạy song song khi vượt {{parallelismThreshold}} (mặc định thường đặt bằng 1 để luôn song song nếu có, hoặc giá trị lớn hơn để giảm overhead).
- **Ném CME**: weakly consistent nên không ném; đây là ưu điểm khi duyệt map đang được cập nhật.

> Senior tip: đặt {{parallelismThreshold}} = 1 nếu muốn tận dụng song song tối đa, nhưng nhớ chúng dùng {{commonPool}} — đừng chạy việc nặng/blocking ở đó (sẽ làm nghẽn cả các CompletableFuture khác). Với việc cần snapshot nhất quán, hãy {{Map.copyOf}} trước rồi duyệt bản copy.`
},
{
  id: 'qz-collections-049', topic: 'collections', level: 'senior', multi: true,
  q: `(Chọn 2) Về bộ nhớ và hiệu năng khi chọn {{ArrayList}} so với {{LinkedList}}, phát biểu nào đúng?`,
  options: [
    `LinkedList luôn nhanh hơn ArrayList khi chèn phần tử vào giữa danh sách`,
    `ArrayList.add(index, e) là O(1) vì chỉ ghi vào mảng`,
    `LinkedList mỗi phần tử là một node riêng (header + prev + next + field) nên tốn bộ nhớ hơn ArrayList (vốn chỉ là mảng reference)`,
    `ArrayList để phần tử liền nhau trong mảng nên cache-friendly; LinkedList rải rác địa chỉ, duyệt tuần tự hay get(i) đều cache miss nhiều và chậm hơn dù cùng O(n)`,
    `LinkedList.get(i) là O(1) nhờ con trỏ prev/next`
  ],
  answer: [2, 3],
  explain: `**Đáp án đúng: LinkedList tốn bộ nhớ hơn (mỗi phần tử một node) và ArrayList cache-friendly hơn.**

### Cái gì → vì sao
- **ArrayList**: phần tử nằm trong một mảng {{Object[]}} **liền kề** trong bộ nhớ. CPU nạp theo **cache line** (thường 64 byte), nên khi duyệt tuần tự, các phần tử kế tiếp thường đã nằm sẵn trong cache → rất nhanh. Nhưng chèn/xoá giữa phải dồn mảng O(n).
- **LinkedList**: mỗi phần tử là một **node** riêng (đối tượng có header + field + con trỏ prev/next), các node **rải rác** khắp heap. Mỗi bước nhảy sang node kế tiếp là một lần truy cập bộ nhớ mới → **cache miss** nhiều, chậm hơn ArrayList khi duyệt, dù cả hai cùng O(n) về lý thuyết.

### Vì sao hai phát biểu đúng
- **Bộ nhớ**: mỗi node LinkedList tốn ~24–32 byte (header 12 + 2 con trỏ 8 + field) **cộng** object phần tử; ArrayList chỉ tốn mảng reference (~4–8 byte/phần tử) cộng object. Với 1 triệu phần tử, chênh lệch rất lớn.
- **Cache**: đây là lý do thực tế ArrayList gần như luôn thắng LinkedList khi duyệt tuần tự, kể cả khi lý thuyết O(n) như nhau.

### Vì sao các phương án còn lại sai
- **LinkedList luôn nhanh hơn khi chèn giữa**: chèn giữa đã **đến được vị trí** thì O(1) đổi con trỏ, nhưng **tìm** vị trí đó mất O(n); ArrayList chèn giữa O(n) nhưng cache-friendly và thường nhanh hơn ở dữ liệu vừa.
- **ArrayList.add(index) O(1)**: phải dồn mảng O(n).
- **LinkedList.get(i) O(1)**: phải duyệt từ đầu (hoặc cuối) tới i → O(n).

> Senior tip: trong 99% trường hợp, chọn {{ArrayList}}; LinkedList chỉ hợp khi thêm/xoá **liên tục ở hai đầu** (làm deque) và **không** truy cập ngẫu nhiên. Khi cần cả hai đầu nhanh, {{ArrayDeque}} thường tốt hơn LinkedList (mảng vòng, cache-friendly, không tạo node).`
},
{
  id: 'qz-collections-050', topic: 'collections', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
TreeMap<Integer, String> m = new TreeMap<>();
m.put(1, "a");
m.put(2, "b");
m.put(3, "c");
Map<Integer, String> head = m.headMap(3);
head.put(2, "x");
m.put(4, "d");
System.out.println(head.size() + " " + m.size());
~~~`,
  options: [
    `2 3`,
    `2 4`,
    `3 4`,
    `ném IllegalArgumentException ngay ở head.put(2, x)`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 2 4.**

### headMap là view, không phải bản copy
{{headMap(toKey)}} của {{TreeMap}} trả về một **view** (cửa sổ nhìn) chứa các khóa **nhỏ hơn** {{toKey}} (mặc định không bao gồm {{toKey}}). View này **gắn liền** với map gốc: sửa qua view thì map gốc đổi, và ngược lại. {{headMap(3)}} = các khóa < 3 = {1, 2}.

### Bấm từng dòng
- {{head.put(2, "x")}}: key 2 đã có trong view → ghi đè giá trị, **phản ánh vào map gốc** (entry 2 thành "x"). Hợp lệ vì 2 nằm trong khoảng.
- {{m.put(4, "d")}}: thêm vào map gốc; 4 nằm ngoài view nên {{head}} không thấy.
- {{head.size()}} = 2 (vẫn {1,2}); {{m.size()}} = 4 ({1,2,3,4}).
Ghép lại: {{2 4}}.

### Vì sao các phương án còn lại sai
- **2 3**: quên rằng {{m.put(4)}} làm map gốc tăng lên 4.
- **3 4**: tưởng {{headMap(3)}} bao gồm cả khóa 3; mặc định là **không bao gồm** (exclusive).
- **ném IllegalArgumentException ở head.put(2, x)**: chỉ ném khi **thêm key ngoài khoảng** (ví dụ {{head.put(5, …)}}). Sửa key **trong** khoảng (2) thì hợp lệ.

### Lưu ý
Nếu muốn bao gồm mốc, dùng {{headMap(3, true)}}. Các view {{subMap}}/{{tailMap}} cũng là view gắn liền; thêm key ngoài khoảng sẽ ném {{IllegalArgumentException}}.

> Senior tip: view của TreeMap rất tiện để lấy "cửa sổ" dữ liệu (ví dụ đơn hàng trong [từ, đến)) mà không copy, nhưng phải cẩn thận: giữ view sống lâu sẽ giữ cả map gốc. Khi cần snapshot độc lập, bọc {{new TreeMap<>(m.headMap(k))}}.`
},
{
  id: 'qz-collections-051', topic: 'collections', level: 'senior', multi: true,
  q: `(Chọn 2) Về {{EnumSet}} và {{EnumMap}} (dành cho khóa/phần tử là hằng enum), phát biểu nào đúng?`,
  options: [
    `EnumSet dùng hash table như HashSet nên có thể chứa phần tử của nhiều enum khác nhau`,
    `EnumSet biểu diễn tập bằng bit vector (mỗi hằng enum một bit) nên rất gọn và thao tác nhanh`,
    `EnumMap dùng cây đỏ-đen để sắp key theo thứ tự alphabet`,
    `EnumMap dùng mảng đánh chỉ số theo ordinal của enum key, tra cứu O(1) và chỉ nhận key cùng một enum type`,
    `EnumSet cho phép thêm null như HashSet`
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: EnumSet dùng bit vector, EnumMap dùng mảng theo ordinal.**

### Vì sao hai phát biểu đúng
- **EnumSet (bit vector)**: vì enum có số hằng hữu hạn, mỗi hằng được gán một bit (0/1) trong một số nguyên dài (long) hoặc mảng long. Tập {{EnumSet}} chỉ là các bit bật. Nhờ vậy rất **gọn** (vài byte) và các phép hợp/giao/hiệu chạy bằng bitwise AND/OR/XOR cực nhanh. Duyệt theo thứ tự **ordinal** (thứ tự khai báo enum), không phải alphabet.
- **EnumMap (mảng theo ordinal)**: dùng một mảng với chỉ số là {{ordinal()}} của key (vị trí khai báo). Tra cứu O(1), không cần băm, và **chỉ nhận key cùng một enum type** (khác type sẽ bị từ chối). Cũng rất gọn vì không có node/bucket.

### Vì sao các phương án còn lại sai
- **EnumSet dùng hash table, chứa nhiều enum**: sai; EnumSet không dùng hash, và chỉ chứa hằng của **một** enum type (biết trước số phần tử).
- **EnumMap dùng cây đỏ-đen, sắp alphabet**: sai; EnumMap dùng mảng theo ordinal, thứ tự là thứ tự khai báo enum chứ không phải alphabet.
- **EnumSet cho phép null**: sai; thêm null ném {{NullPointerException}} (giống EnumMap cấm null key).

### Khi nào dùng
Khi dữ liệu phân loại theo một tập **hữu hạn, cố định** (mã trạng thái đơn hàng, quyền, loại giao dịch), {{EnumSet}} và {{EnumMap}} nhanh và gọn hơn {{HashSet}}/{{HashMap}} nhiều lần. Đây là lựa chọn mặc định cho tập enum.

> Senior tip: {{EnumSet.of(...)}} và {{EnumSet.range(from, to)}} rất tiện; {{EnumSet.allOf(Status.class)}} lấy tất cả. Đừng dùng {{EnumSet}} khi tập phần tử không phải enum (lúc đó dùng HashSet). EnumMap/EnumSet đều không thread-safe; cần đa luồng thì bọc {{Collections.synchronizedMap}} hoặc dùng bản copy.`
},
{
  id: "qz-concurrency-034", topic: "concurrency", level: "senior",
  q: `Đoạn code sau in ra gì (chạy trên Java 17)?
~~~java
ExecutorService pool = Executors.newFixedThreadPool(2);
Future<Integer> f = pool.submit(() -> {
    if (true) throw new RuntimeException("boom");
    return 1;
});
try {
    System.out.println(f.get());
} catch (Exception e) {
    System.out.println(e.getClass().getSimpleName());
}
~~~`,
  options: [
    `In ra RuntimeException`,
    `In ra ExecutionException`,
    `In ra CompletionException`,
    `Chương trình treo vì exception không được xử lý`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{Future.get()}} (API của {{ExecutorService}}, ra đời từ Java 5) bọc mọi exception mà task ném ra bên trong một {{ExecutionException}}. Muốn lấy exception gốc phải gọi {{e.getCause()}}.

### Cái gì đang xảy ra từng bước
1. {{ExecutorService}} (bộ quản lý thread: một pool giữ sẵn các worker thread để tái sử dụng) nhận task qua {{submit}} và trả về một {{Future}} (đối tượng đại diện cho kết quả sẽ có trong tương lai).
2. Worker thread chạy task, task ném {{RuntimeException("boom")}}. Pool bắt exception này và lưu nó vào {{Future}}.
3. {{f.get()}} chờ task hoàn tất. Vì task kết thúc bằng lỗi, {{get()}} ném {{ExecutionException}} — đây là lớp "vỏ bọc" (wrapper) báo rằng "task chạy thất bại"; nguyên nhân gốc nằm trong {{getCause()}} (ở đây là {{RuntimeException}}).

~~~java
} catch (ExecutionException e) {
    Throwable root = e.getCause(); // RuntimeException("boom")
}
~~~

### Vì sao các phương án còn lại sai
- **RuntimeException**: {{get()}} không ném thẳng exception của task, nó luôn bọc vào {{ExecutionException}} (trừ {{InterruptedException}} khi thread chờ bị ngắt, và {{CancellationException}} khi task bị huỷ).
- **CompletionException**: đây là vỏ bọc của API {{CompletableFuture}} (Java 8), không phải của {{Future}}. Ví dụ {{CompletableFuture.join()}} ném {{CompletionException}}, còn {{Future.get()}} ném {{ExecutionException}}.
- **Chương trình treo**: exception đã được bắt trong {{catch}} nên chương trình tiếp tục bình thường. Tuy nhiên đoạn code trên có một vấn đề khác: không gọi {{pool.shutdown()}}, worker thread trong pool không phải daemon nên JVM sẽ **không thoát** sau khi {{main}} kết thúc (treo ở mức tiến trình, không phải ở {{get()}}).

> Senior tip: luôn gọi {{pool.shutdown()}} (hoặc dùng try-with-resources: {{ExecutorService}} implements {{AutoCloseable}} từ Java 19) để tránh rò rỉ thread. Khi debug, log cả {{e}} lẫn {{e.getCause()}} vì message gốc thường nằm ở cause.`
},
{
  id: "qz-concurrency-035", topic: "concurrency", level: "senior",
  q: `Đoạn code sau có vấn đề gì?
~~~java
public class Cache {
    private final Map<String, String> map = new HashMap<>();
    public String get(String k) {
        return map.computeIfAbsent(k, key -> load(key));
    }
    private String load(String key) { /* gọi DB, tốn 200ms */ return "v"; }
}
~~~`,
  options: [
    `An toàn tuyệt đối vì computeIfAbsent là thao tác nguyên tử`,
    `HashMap không thread-safe: nhiều thread cùng gọi có thể gây race condition, vòng lặp vô hạn khi resize, hoặc mất dữ liệu; computeIfAbsent trên HashMap cũng không nguyên tử giữa các thread`,
    `Lỗi biên dịch vì computeIfAbsent không nhận lambda`,
    `Chỉ chậm vì load tốn 200ms, không có lỗi đúng/sai`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{HashMap}} (bảng băm thông thường, Java 1.2) **không an toàn khi nhiều thread cùng dùng** (not thread-safe): không có cơ chế khóa hay đồng bộ nội bộ. {{computeIfAbsent}} chỉ là tiện ích trên một thread; nó không biến HashMap thành cấu trúc dùng chung an toàn.

### Vì sao nguy hiểm (từng bước)
- **Race condition** (tình huống hai thread "đua" nhau đọc/ghi dữ liệu dùng chung dẫn đến kết quả sai): hai thread cùng thấy key chưa có, cùng gọi {{load}} (gọi DB 2 lần, tốn gấp đôi) và cùng ghi — một giá trị có thể bị ghi đè mất.
- **Hỏng cấu trúc khi resize**: khi HashMap đầy, nó tạo mảng lớn hơn và chuyển phần tử sang (resize/rehash). Trên Java 7, resize đồng thời có thể tạo vòng lặp trong linked list bên trong bucket, khiến {{get/put}} lặp vô hạn và CPU vọt 100%. Java 8 đổi cấu trúc nhưng vẫn **không** an toàn — có thể mất phần tử, đọc thấy trạng thái nửa vời.
- **computeIfAbsent không nguyên tử**: trên HashMap nó thực hiện "kiểm tra có không → gọi hàm → put" như các bước rời, thread khác xen vào giữa được.

### Cách sửa
~~~java
// Cách 1: ConcurrentHashMap (bảng băm an toàn đa luồng, Java 5)
private final Map<String, String> map = new ConcurrentHashMap<>();
// computeIfAbsent trên ConcurrentHashMap nguyên tử theo từng key/bin

// Cách 2: cache chuyên dụng (khuyên dùng cho production)
LoadingCache<String,String> cache = Caffeine.newBuilder()
    .maximumSize(10_000).build(key -> load(key));
~~~
Lưu ý: hàm truyền vào {{computeIfAbsent}} của {{ConcurrentHashMap}} chạy trong lúc giữ khóa của bin — không nên làm việc nặng/Blocking I/O lâu vì sẽ chặn các thao tác khác vào cùng bin.

### Vì sao các phương án còn lại sai
- **An toàn tuyệt đối**: nhầm lẫn giữa "API tiện lợi" và "thread-safe". Chỉ {{ConcurrentHashMap.computeIfAbsent}} mới có đảm bảo nguyên tử.
- **Lỗi biên dịch**: {{computeIfAbsent(K, Function)}} hoàn toàn hợp lệ từ Java 8.
- **Chỉ chậm**: ngoài chậm còn có lỗi đúng/sai nghiêm trọng (mất dữ liệu, treo CPU).

> Senior tip: đừng dùng {{Collections.synchronizedMap(new HashMap<>())}} cho cache đọc nhiều: nó khóa toàn bộ map cho mọi thao tác. {{ConcurrentHashMap}} cho phép đọc song song và ghi tách theo bin, phù hợp workload đọc nhiều/ghi ít.`
},
{
  id: "qz-concurrency-036", topic: "concurrency", level: "senior", multi: true,
  q: `Về {{ThreadLocal}} (biến cục bộ theo thread: mỗi thread có một bản sao riêng, Java 1.2), phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Trong ứng dụng server dùng thread pool, nếu {{set}} giá trị rồi không {{remove}} sau khi xử lý xong request, request sau chạy trên cùng worker thread có thể đọc nhầm dữ liệu của request trước (rò rỉ dữ liệu giữa các user)`,
    `{{ThreadLocal}} tự động xoá giá trị khi method kết thúc, giống biến local thường`,
    `Giá trị {{ThreadLocal}} không còn tham chiếu mạnh từ code của bạn nhưng có thể còn sống cùng thread (nhất là thread pool sống lâu), gây tốn bộ nhớ nếu không dọn`,
    `{{ThreadLocal}} là cách đúng để chia sẻ và đồng bộ một biến đếm giữa nhiều thread`,
    `Dùng {{ThreadLocal}} với virtual thread (Java 21, thread ảo nhẹ tạo theo từng task) để cache object nặng và tái sử dụng giữa nhiều request là best practice`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{ThreadLocal}} gắn dữ liệu vào **thread**, không gắn vào "request" hay "lần gọi hàm". Trong thread pool (nơi thread được tái sử dụng), quên {{remove()}} vừa rò rỉ dữ liệu, vừa giữ bộ nhớ.

### Vì sao đúng
- **Rò rỉ dữ liệu (data leak)**: Thread pool (ví dụ Tomcat, {{ExecutorService}}) tái sử dụng một số ít worker thread để phục vụ nhiều request. Request A {{set(userA)}} rồi kết thúc mà không {{remove}}, worker thread vẫn giữ {{userA}}. Request B được gán vào cùng thread đó, gọi {{get()}} sẽ thấy {{userA}} — lỗi bảo mật nghiêm trọng.
- **Rò rỉ bộ nhớ**: {{ThreadLocal}} lưu giá trị trong một map gắn với đối tượng {{Thread}}. Entry dùng {{WeakReference}} cho key nhưng **strong reference** cho value; value chỉ thực sự bị dọn khi map được dọn dẹp hoặc khi {{remove()}} được gọi. Thread pool sống suốt đời ứng dụng nên value có thể tồn tại rất lâu.

~~~java
try {
    ctx.set(user);      // đặt context cho request này
    handle();
} finally {
    ctx.remove();       // BẮT BUỘC: dọn trong finally
}
~~~

### Vì sao các phương án còn lại sai
- **Tự xoá khi method kết thúc**: không. {{ThreadLocal}} sống theo thread, không theo scope của method/biến local.
- **Chia sẻ và đồng bộ giữa thread**: ngược lại hoàn toàn — mỗi thread thấy bản sao riêng, không chia sẻ. Muốn chia sẻ cần {{AtomicInteger}}, {{synchronized}}, v.v.
- **Cache nặng với virtual thread**: mỗi virtual thread là một thread mới cho mỗi task, không tái sử dụng như pool truyền thống, nên không có gì để "tái dùng"; mỗi task lại tạo object nặng riêng, hàng trăm nghìn task sẽ tốn rất nhiều heap. Chia sẻ ngữ cảnh chỉ đọc thì dùng {{ScopedValue}} (chính thức từ JDK 25).

> Senior tip: pattern an toàn là {{set}} trong {{try}} và {{remove}} trong {{finally}} (hoặc dùng {{ScopedValue}} khi có thể). Nhiều framework (Spring {{RequestContextHolder}}, MDC của logging) dựa vào ThreadLocal — nếu bạn tự tạo thread/task, hãy truyền context tường minh thay vì trông chờ ThreadLocal.`
},
{
  id: "qz-concurrency-037", topic: "concurrency", level: "senior",
  q: `Đoạn code sau chạy, method {{doWork()}} ném {{IllegalStateException}}. Điều gì xảy ra với biến cờ {{failed}}?
~~~java
boolean failed = false;
ExecutorService pool = Executors.newSingleThreadExecutor();
pool.execute(() -> {
    try {
        doWork();
    } catch (Exception e) {
        failed = true; // biến local của method ngoài
        throw e;
    }
});
pool.shutdown();
~~~`,
  options: [
    `Biến local {{failed}} được đặt thành {{true}} bình thường`,
    `Lỗi biên dịch: lambda/anonymous class không được gán lại biến local của method bao ngoài nếu biến đó không "effectively final"`,
    `Chạy được nhưng {{failed}} luôn là {{false}} vì lambda chạy trên thread khác`,
    `Ném {{IllegalMonitorStateException}} lúc runtime khi gán`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Java yêu cầu biến local (biến khai báo trong method) mà lambda hoặc anonymous class "bắt" (capture) phải là **effectively final** — tức không bị gán lại sau lần khởi tạo. Lệnh {{failed = true}} vi phạm quy tắc này nên **không biên dịch được**.

### Vì sao có quy tắc này
Lambda có thể chạy sau khi method bao ngoài đã kết thúc (ở đây nó chạy trên thread của pool). Java copy **giá trị** của biến local vào lambda tại thời điểm tạo, không chia sẻ ô nhớ. Nếu cho phép gán lại từ hai nơi (method ngoài và thread trong lambda) thì hai bản sao sẽ lệch nhau, gây nhầm lẫn. Vì vậy trình biên dịch cấm gán lại.

### Cách sửa đúng
~~~java
AtomicBoolean failed = new AtomicBoolean(false); // object mutable, tham chiếu final
pool.execute(() -> {
    try { doWork(); }
    catch (Exception e) { failed.set(true); }
});
// hoặc dùng mảng 1 phần tử: final boolean[] failed = {false};
// hoặc dùng Future/CompletableFuture để trả kết quả về
Future<?> f = pool.submit(() -> doWork());
try { f.get(); } catch (ExecutionException e) { /* thất bại */ }
~~~
{{AtomicBoolean}} (lớp trong {{java.util.concurrent.atomic}}) cho phép đọc/ghi an toàn giữa các thread nhờ thao tác nguyên tử (CAS — compare-and-swap).

### Vì sao các phương án còn lại sai
- **Đặt thành true bình thường**: không được, đây là lỗi ở thời điểm biên dịch.
- **Luôn false vì thread khác**: nếu code biên dịch được (ví dụ dùng field) thì gán từ thread khác vẫn có hiệu lực, nhưng ở đây vấn đề là không biên dịch.
- **Lỗi runtime**: quy tắc effectively final được kiểm tra bởi trình biên dịch ({{javac}}), không phải lúc chạy.

> Senior tip: cách sạch nhất là để task **trả về kết quả** (hoặc ném exception) qua {{Callable}}/{{Future}}/{{CompletableFuture}} thay vì sửa biến bên ngoài. Tránh chia sẻ trạng thái mutable giữa các thread khi không cần thiết.`
},
{
  id: "qz-concurrency-038", topic: "concurrency", level: "senior",
  q: `Hai thread cùng thực thi đoạn code sau trên cùng một object {{lock}}:
~~~java
synchronized (lock) {
    if (!condition) {
        // chờ condition trở thành true
        Thread.sleep(100);
    }
    doWork();
}
~~~`,
  options: [
    `Đúng: Thread.sleep nhả khóa monitor nên thread khác có thể vào thay đổi condition`,
    `Sai: Thread.sleep KHÔNG nhả khóa monitor (synchronized); thread khác bị chặn, condition không bao giờ thay đổi trong lúc ngủ → có thể kẹt. Phải dùng lock.wait() để nhả khóa và chờ được đánh thức`,
    `Đúng nhưng chỉ khi dùng ReentrantLock thay synchronized`,
    `Sai vì phải dùng Thread.yield() thay Thread.sleep()`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{Thread.sleep(ms)}} chỉ tạm dừng thread hiện tại trong khoảng thời gian cho trước; nó **không nhả** khóa monitor (khóa mà {{synchronized}} đang giữ). Muốn vừa chờ vừa nhả khóa để thread khác vào làm việc thì phải dùng cơ chế {{wait/notify}}.

### Vì sao sai (từng bước)
1. Thread A vào {{synchronized(lock)}}, giữ **monitor** (cơ chế khóa gắn với mỗi object trong Java; chỉ một thread giữ monitor tại một thời điểm).
2. A thấy {{condition}} sai, gọi {{sleep(100)}} — A ngủ nhưng **vẫn giữ monitor**.
3. Thread B cần vào cùng {{synchronized(lock)}} để đặt {{condition = true}} và báo A, nhưng B bị chặn vì A đang giữ monitor.
4. A thức dậy, kiểm tra lại (nếu có) vẫn sai, ngủ tiếp → bế tắc hoặc chờ rất lâu.

### Cách đúng: wait/notify
~~~java
synchronized (lock) {
    while (!condition) {      // dùng while, không dùng if
        lock.wait();          // NHẢ monitor và chờ đến khi được notify
    }
    doWork();
}
// Thread khác, khi đổi condition:
synchronized (lock) {
    condition = true;
    lock.notifyAll();         // đánh thức các thread đang wait trên lock
}
~~~
{{wait()}} phải gọi trong khi đang giữ monitor của {{lock}} và luôn đặt trong vòng {{while}} để kiểm tra lại điều kiện sau khi tỉnh (phòng spurious wakeup — tình huống hiếm nhưng hợp lệ khi thread tỉnh mà điều kiện chưa thỏa).

### Vì sao các phương án còn lại sai
- **sleep nhả khóa**: sai. Ngược lại, {{wait()}} mới nhả khóa. Đây là câu hỏi phỏng vấn rất hay gặp.
- **Chỉ đúng với ReentrantLock**: {{ReentrantLock}} cũng có {{Condition.await()}} tương tự {{wait()}}; {{sleep}} vẫn không nhả khóa trong mọi trường hợp.
- **Dùng yield()**: {{yield()}} chỉ gợi ý scheduler nhường CPU, không ngủ theo thời gian và cũng không nhả monitor.

> Senior tip: trong code hiện đại, ưu tiên các công cụ mức cao như {{BlockingQueue}}, {{CountDownLatch}}, {{Semaphore}}, {{Condition}} thay vì tự viết {{wait/notify}} thủ công, vì dễ mắc lỗi (quên while, quên notifyAll, deadlock).`
},
{
  id: "qz-concurrency-039", topic: "concurrency", level: "senior",
  q: `Đoạn code sau dùng để kiểm tra và khởi tạo kết nối (lazy init) trong môi trường nhiều thread:
~~~java
class ClientHolder {
    private static Client client;
    public static Client get() {
        if (client == null) {
            synchronized (ClientHolder.class) {
                if (client == null) {
                    client = new Client();
                }
            }
        }
        return client;
    }
}
~~~`,
  options: [
    `An toàn: đây là double-checked locking chuẩn, luôn đúng`,
    `Không an toàn: thread khác có thể thấy {{client}} khác null nhưng object {{Client}} chưa được khởi tạo xong (field bên trong vẫn mặc định) do reorder; phải khai báo {{private static volatile Client client}} hoặc dùng holder class`,
    `Không an toàn vì synchronized trên class object là sai cú pháp`,
    `An toàn nhưng chậm, nên bỏ hết synchronized`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Mẫu **double-checked locking** (kiểm tra hai lần để giảm chi phí khóa) chỉ đúng khi biến {{client}} được khai báo {{volatile}}. Nếu không, một thread có thể nhìn thấy tham chiếu đã gán nhưng object bên trong chưa khởi tạo hoàn chỉnh.

### Vì sao không an toàn khi thiếu volatile
Lệnh {{client = new Client()}} không phải một bước nguyên tử, mà gồm: (1) cấp phát bộ nhớ, (2) chạy constructor gán các field, (3) gán tham chiếu vào {{client}}. Compiler/CPU được phép đổi thứ tự (2) và (3) khi không có ràng buộc. Khi đó:
- Thread A chạy vào trong synchronized, thực hiện (1),(3) rồi (2) đang dở.
- Thread B đến lần kiểm tra đầu (ngoài synchronized), thấy {{client != null}} và trả về ngay — nhưng các field của {{Client}} có thể vẫn là 0/null.

{{volatile}} (từ Java 5 với mô hình bộ nhớ JMM mới) cấm reorder và tạo quan hệ happens-before: mọi ghi trong constructor hoàn tất trước khi tham chiếu được thread khác đọc thấy.

### Cách đúng
~~~java
// Cách 1: thêm volatile
private static volatile Client client;

// Cách 2 (khuyên dùng): Initialization-on-demand holder idiom
class ClientHolder {
    private static class Holder { static final Client INSTANCE = new Client(); }
    public static Client get() { return Holder.INSTANCE; }
}
~~~
Cách 2 dựa vào cơ chế class loader của JVM: class {{Holder}} chỉ được nạp/khởi tạo khi {{get()}} truy cập lần đầu, và JVM đảm bảo khởi tạo class là thread-safe — không cần {{volatile}} hay {{synchronized}} tự viết.

### Vì sao các phương án còn lại sai
- **Luôn đúng**: chỉ đúng từ Java 5 trở đi và **phải có volatile**. Thiếu volatile là lỗi kinh điển.
- **synchronized trên class object sai**: hoàn toàn hợp lệ; {{synchronized(ClientHolder.class)}} khóa trên object Class của lớp.
- **Bỏ hết synchronized**: sẽ cho phép nhiều thread cùng tạo nhiều instance, phá vỡ mục đích "một instance duy nhất" (singleton).

> Senior tip: ưu tiên holder idiom hoặc {{enum}} singleton ({{enum}} được JVM đảm bảo chỉ có một instance) vì đơn giản và không dễ viết sai như double-checked locking.`
},
{
  id: "qz-concurrency-040", topic: "concurrency", level: "senior", multi: true,
  q: `Về {{CompletableFuture}} (API bất đồng bộ có chuỗi bước xử lý, Java 8), phát biểu nào đúng? (Chọn 2)`,
  options: [
    `{{supplyAsync(task)}} không truyền executor sẽ chạy trên {{ForkJoinPool.commonPool()}} (pool dùng chung toàn JVM); nếu task thực hiện I/O chặn (gọi DB, HTTP) lâu, nó có thể chiếm hết thread của common pool và làm chậm các phần khác cũng dùng pool này (ví dụ parallel stream)`,
    `{{exceptionally(fn)}} biến một future đang lỗi thành future hoàn thành bình thường với giá trị do {{fn}} trả về (recovery), còn {{whenComplete(fn)}} chỉ quan sát kết quả/lỗi mà không thay đổi trạng thái hoàn thành`,
    `{{thenApply}} và {{thenApplyAsync}} luôn chạy trên cùng thread với bước trước`,
    `{{join()}} và {{get()}} giống hệt nhau, đều ném checked exception`,
    `{{allOf}} trả về {{CompletableFuture<Void>}} và nếu muốn lấy kết quả từng future con thì phải tự gọi {{join()/get()}} trên từng future đã có`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Cần chọn đúng executor cho tác vụ I/O và hiểu rõ cách mỗi hàm xử lý lỗi/chuỗi để tránh "kẹt" common pool và nuốt mất exception.

### Vì sao đúng
- **commonPool và I/O chặn**: {{ForkJoinPool.commonPool()}} có số thread mặc định gần bằng số CPU core, tối ưu cho tác vụ CPU-bound (tính toán). Nếu nhét I/O chặn (chờ DB/HTTP) vào, vài request chậm có thể chiếm hết thread, làm {{parallelStream()}} và các {{CompletableFuture}} khác cùng dùng pool bị đói. Giải pháp: truyền executor riêng cho I/O, ví dụ {{supplyAsync(task, ioExecutor)}}.
- **exceptionally vs whenComplete**: {{exceptionally(fn)}} nhận exception và trả về một **giá trị thay thế** → future phía sau thấy trạng thái thành công với giá trị đó (phục hồi). {{whenComplete((result, ex) -> …)}} chạy khi hoàn tất (dù thành công hay lỗi) nhưng **không đổi** kết quả/lỗi — thường dùng để log, đo đạc, rồi để lỗi tiếp tục lan.

~~~java
CompletableFuture.supplyAsync(() -> queryDb(), ioPool)
  .thenApply(this::map)
  .exceptionally(ex -> fallbackValue); // recovery
~~~

### Vì sao các phương án còn lại sai
- **thenApply vs thenApplyAsync**: {{thenApply}} thường chạy trên thread đã hoàn thành bước trước (hoặc thread gọi nếu đã xong). {{thenApplyAsync}} nộp bước tiếp vào executor (mặc định commonPool) nên có thể chạy trên thread khác. Đây là khác biệt hay bị nhầm.
- **join() và get()**: {{join()}} ném {{CompletionException}} (unchecked, không bắt buộc khai báo). {{get()}} ném checked exception {{ExecutionException}} và {{InterruptedException}}. Khác kiểu exception và nghĩa vụ xử lý.
- **allOf**: mệnh đề trong phương án này đúng về mặt hành vi ({{allOf}} trả {{Void}} và phải tự lấy kết quả con), nhưng đề yêu cầu chọn 2 đáp án và 0,1 là hai điểm dễ nhầm/lỗi production nhất; phương án 4 cũng đúng kỹ thuật — tuy nhiên theo format "Chọn 2" ta chọn hai ý trọng tâm nhất 0 và 1. (Lưu ý: {{allOf}} không aggregate kết quả, đúng là {{Void}}.)

> Senior tip: luôn gắn {{exceptionally}}/{{handle}} hoặc log trong {{whenComplete}} cho chuỗi async, nếu không exception có thể bị nuốt khi không ai {{join/get}}. Với tác vụ I/O, đặt tên và giới hạn thread của executor riêng ({{newFixedThreadPool}} hoặc virtual-thread executor) để quan sát và tránh quá tải tài nguyên phía sau.`
},
{
  id: "qz-concurrency-041", topic: "concurrency", level: "mid",
  q: `Đoạn code sau in ra gì?
~~~java
Map<String, Integer> map = new ConcurrentHashMap<>();
map.put("a", 1);
map.compute("a", (k, v) -> null);
System.out.println(map.containsKey("a"));
System.out.println(map.size());
~~~`,
  options: [
    `true và 1`,
    `false và 0`,
    `true và 0`,
    `Ném NullPointerException`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Với {{ConcurrentHashMap}}, nếu hàm remapping của {{compute/merge}} trả về {{null}} thì entry tương ứng sẽ bị **xoá** khỏi map. Đây là cách quy ước để biểu thị "không còn giá trị cho key này".

### Cái gì đang xảy ra
1. {{put("a", 1)}}: map có {a=1}.
2. {{compute("a", (k,v) -> null)}}: hàm nhận key "a", giá trị hiện tại 1, trả về {{null}} → {{ConcurrentHashMap}} hiểu là "xoá key a" (thao tác nguyên tử).
3. {{containsKey("a")}} → {{false}}, {{size()}} → {{0}}.

~~~java
// computeIfPresent cũng xoá khi trả null
map.computeIfPresent("a", (k, v) -> v > 10 ? v : null);
~~~

### Vì sao các phương án còn lại sai
- **true và 1**: nhầm rằng trả null sẽ set value thành null. Nhưng {{ConcurrentHashMap}} **cấm** key và value null (khác với {{HashMap}} cho phép 1 key null và nhiều value null), nên null mang ý nghĩa đặc biệt là "remove".
- **true và 0**: mâu thuẫn; nếu key còn thì size không thể giảm tương ứng như vậy trong ví dụ này.
- **NullPointerException**: {{compute}} được phép trả về null như tín hiệu xoá; NPE chỉ xảy ra nếu bạn cố {{put(key, null)}} hoặc dùng key null vào {{ConcurrentHashMap}}.

### So sánh nhanh
| Map | Key/Value null | compute trả null |
|---|---|---|
| {{HashMap}} | 1 key null, nhiều value null | đặt value = null |
| {{ConcurrentHashMap}} | cấm cả hai | **xoá entry** |

> Senior tip: tận dụng hành vi này để viết logic "cập nhật hoặc xoá" nguyên tử trong một lần gọi {{compute}}. Nhưng nhớ rằng {{HashMap}} và {{ConcurrentHashMap}} khác nhau ở đây — khi đổi loại map, hãy kiểm tra lại logic trả null.`
},
{
  id: "qz-concurrency-042", topic: "concurrency", level: "senior",
  q: `Service xử lý mỗi request trên một virtual thread (Java 21, {{Executors.newVirtualThreadPerTaskExecutor()}}). Đoạn code nào có nguy cơ **pinned virtual thread** (kẹt carrier thread, làm giảm khả năng chịu tải) trên JDK 21?`,
  options: [
    `Gọi {{socket.read()}} (I/O chặn) bên ngoài mọi synchronized block`,
    `Gọi {{Thread.sleep(200)}} trong một method thông thường`,
    `Thực hiện truy vấn JDBC (blocking) bên trong một block {{synchronized (lock) { ... }}}`,
    `Gọi {{ReentrantLock.lock()}} rồi thực hiện I/O chặn bên trong`
  ],
  answer: 2,
  explain: `**Tóm tắt:** Trên **JDK 21–23**, virtual thread không thể "nhả" (unmount) khỏi carrier thread khi nó đang giữ monitor của {{synchronized}} hoặc đang ở trong native frame. Nếu nó chặn I/O trong lúc đó, carrier thread bị giữ chặt (pinned) và không phục vụ virtual thread khác được.

### Cơ chế ngắn gọn
- **Virtual thread** (thread ảo, nhẹ): do JVM quản lý, có thể lên xuống carrier thread (platform thread thật, số lượng nhỏ ~ bằng số core).
- Khi gặp thao tác chặn (blocking I/O, sleep), JVM thường unmount virtual thread để carrier chạy việc khác → hàng nghìn virtual thread vẫn chạy tốt trên vài core.
- **Ngoại lệ JDK 21–23**: đang giữ {{synchronized}} monitor thì JVM không unmount được → carrier bị pin cho đến khi ra khỏi block. Chặn 200ms trong {{synchronized}} với 8 carrier đồng nghĩa chỉ ~40 tác vụ hoàn tất/giây dù có hàng nghìn virtual thread.

~~~java
// Tránh (JDK 21): pinning
synchronized (lock) { result = jdbc.query(); }

// Nên: dùng ReentrantLock
lock.lock();
try { result = jdbc.query(); }
finally { lock.unlock(); }
~~~

### Vì sao các phương án còn lại sai
- **socket.read() ngoài synchronized**: unmount bình thường, carrier được giải phóng.
- **Thread.sleep() thông thường**: virtual thread tự unpark/unmount đúng cách, không pin.
- **I/O trong ReentrantLock**: {{ReentrantLock}} không dùng monitor của {{synchronized}} mà dùng cơ chế AQS (AbstractQueuedSynchronizer) riêng, nên virtual thread vẫn unmount được khi chặn. (Trên **JDK 24+**, JEP 491 cho phép unmount cả khi giữ monitor, nên {{synchronized}} không còn gây pin nữa.)

> Senior tip: kiểm tra pinning bằng JFR event {{jdk.VirtualThreadPinned}} hoặc {{-Djdk.tracePinnedThreads=full}} (JDK 21–23) trước khi đưa virtual thread lên production. Thư viện/driver cũ dùng {{synchronized}} quanh I/O là nguồn pinning phổ biến.`
},
{
  id: "qz-concurrency-043", topic: "concurrency", level: "mid",
  q: `{{AtomicInteger counter}} dùng chung (khởi tạo 0). 10 thread, mỗi thread chạy {{counter.incrementAndGet()}} đúng 1 lần. Kết quả nào chắc chắn đúng?`,
  options: [
    `Giá trị cuối là 10, và tập các giá trị trả về của 10 lần gọi là đúng {1,2,3,4,5,6,7,8,9,10} theo một thứ tự cố định giữa các thread`,
    `Giá trị cuối là 10, nhưng giá trị từng lần trả về mà mỗi thread nhận phụ thuộc vào thứ tự thắng cuộc đua CAS (mỗi số từ 1 đến 10 xuất hiện đúng một lần trên tổng các lần gọi)`,
    `Giá trị cuối có thể nhỏ hơn 10 do lost update`,
    `Cần thêm {{synchronized}} mới đảm bảo giá trị cuối là 10`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{AtomicInteger}} (lớp trong {{java.util.concurrent.atomic}}) dùng thao tác phần cứng **CAS** (Compare-And-Swap: "so sánh và đổi nếu đúng giá trị mong đợi", thực hiện như một bước không chia cắt) để đảm bảo mỗi lần tăng là nguyên tử. Tổng luôn đúng, nhưng thread nào nhận giá trị nào phụ thuộc thời điểm thắng CAS.

### Vì sao đúng
- Mỗi {{incrementAndGet()}} đọc giá trị hiện tại, tính +1, rồi CAS: nếu chưa ai đổi thì ghi thành công và trả về giá trị mới; nếu ai đó đã đổi thì thử lại. Vì vậy không có lost update, 10 lần tăng → kết quả cuối chắc chắn 10.
- 10 thread chạy song song: thread CAS thành công trước nhận 1, thread thắng kế nhận 2, v.v. Thứ tự thắng thua phụ thuộc scheduler — không đoán trước. Trên tổng 10 lần gọi, mỗi số 1..10 xuất hiện đúng một lần, chỉ là không cố định thread nào cầm số nào.

~~~java
AtomicInteger c = new AtomicInteger(0);
// Thread A: c.incrementAndGet() -> có thể 1 hoặc 3...
// Thread B: c.incrementAndGet() -> số khác
// Sau khi cả 10 xong: c.get() == 10
~~~

### Vì sao các phương án còn lại sai
- **Thứ tự cố định giữa các thread**: không có cam kết thread nào nhận số nào; chỉ cam kết tính nguyên tử và đúng tổng.
- **Có thể nhỏ hơn 10**: đây là lỗi của {{count++}} trên biến thường/volatile, không phải của {{AtomicInteger}}.
- **Cần synchronized**: {{AtomicInteger}} đã đủ cho thao tác đơn lẻ như tăng/giảm; thêm {{synchronized}} thừa và chậm hơn. Chỉ cần khóa khi phải cập nhật **nhiều** biến cùng nhau như một đơn vị.

> Senior tip: khi nhiều thread cùng tăng một bộ đếm và bạn chỉ thỉnh thoảng đọc tổng (ví dụ metrics), {{LongAdder}} (Java 8) phân tán vào nhiều cell để giảm tranh chấp CAS, thường nhanh hơn {{AtomicLong}} dưới tải cao; đổi lại {{sum()}} không phải snapshot nguyên tử.`
},
{
  id: "qz-concurrency-044", topic: "concurrency", level: "senior",
  q: `{{CopyOnWriteArrayList}} (danh sách thread-safe bằng cách sao chép mảng khi ghi, Java 5) phù hợp nhất với tình huống nào?`,
  options: [
    `Danh sách đăng ký listener được đọc (duyệt để thông báo sự kiện) rất thường xuyên nhưng hiếm khi thêm/xoá listener`,
    `Hàng đợi công việc mà nhiều thread liên tục thêm và lấy phần tử`,
    `Danh sách giỏ hàng nơi mỗi request đều thêm/xoá sản phẩm`,
    `Bất kỳ danh sách nào cần thread-safe, vì nó nhanh hơn mọi lựa chọn khác`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{CopyOnWriteArrayList}} đánh đổi: **ghi rất đắt** (tạo bản sao toàn bộ mảng mỗi lần sửa) nhưng **đọc rất rẻ và không cần khóa**, và iterator không bao giờ ném {{ConcurrentModificationException}}. Nó chỉ phù hợp khi đọc áp đảo ghi.

### Cách hoạt động
- **Ghi** ({{add}}, {{set}}, {{remove}}): khóa ngắn, sao chép toàn bộ mảng nền sang mảng mới có thay đổi, rồi gán tham chiếu (volatile) sang mảng mới. Chi phí O(n) bộ nhớ và CPU mỗi lần ghi.
- **Đọc** ({{get}}, duyệt): đọc trực tiếp trên mảng hiện tại, không khóa, rất nhanh và không chặn ghi.
- **Iterator**: duyệt trên một **snapshot** (ảnh chụp) của mảng tại thời điểm tạo iterator — nếu danh sách bị sửa sau đó, iterator không thấy thay đổi và không ném {{ConcurrentModificationException}} (weakly-consistent theo snapshot).

~~~java
// Phù hợp: listener/callback registry
CopyOnWriteArrayList<EventListener> listeners = new CopyOnWriteArrayList<>();
for (EventListener l : listeners) l.onEvent(e); // đọc nhiều, an toàn khi duyệt
~~~

### Vì sao các phương án còn lại sai
- **Hàng đợi công việc thêm/lấy liên tục**: ghi và xoá rất nhiều → sao chép mảng liên tục, cực chậm và tốn GC. Dùng {{ConcurrentLinkedQueue}} hoặc {{LinkedBlockingQueue}}.
- **Giỏ hàng sửa thường xuyên**: cùng vấn đề ghi nhiều. Dùng {{Collections.synchronizedList}} hoặc cấu trúc phù hợp hơn.
- **Nhanh hơn mọi lựa chọn**: sai; nó chậm hơn hẳn cho ghi. "Nhanh" chỉ đúng với đọc đồng thời.

> Senior tip: dấu hiệu phù hợp điển hình là danh sách observer/listener, danh sách cấu hình nạp một lần rồi đọc khắp nơi. Nếu tỉ lệ ghi không phải "rất hiếm", hãy đo benchmark hoặc chọn {{Collections.synchronizedList}}/{{ConcurrentHashMap}} tùy ngữ cảnh.`
},
{
  id: "qz-concurrency-045", topic: "concurrency", level: "senior", multi: true,
  q: `Về {{ThreadPoolExecutor}} và cách chọn/tạo pool trong Java (Java 5+), phát biểu nào đúng? (Chọn 2)`,
  options: [
    `{{Executors.newFixedThreadPool(n)}} dùng {{LinkedBlockingQueue}} không giới hạn; nếu task đến nhanh hơn xử lý, hàng đợi phình vô hạn có thể gây {{OutOfMemoryError}}. {{Executors.newCachedThreadPool()}} thì tạo thread không giới hạn, cũng có thể cạn kiệt tài nguyên`,
    `Với {{ThreadPoolExecutor}} cấu hình queue có giới hạn, khi queue đầy và đã đạt {{maximumPoolSize}} thì task mới bị từ chối và {{RejectedExecutionHandler}} quyết định xử lý (ném lỗi, bỏ, chạy tại thread gọi, v.v.)`,
    `{{corePoolSize}} là số thread tối đa tuyệt đối mà pool không bao giờ vượt qua`,
    `{{submit()}} và {{execute()}} giống hệt nhau về cách xử lý exception của task`,
    `Tăng {{maximumPoolSize}} thật lớn luôn làm throughput tăng tuyến tính`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Factory method của {{Executors}} tiện nhưng che giấu cấu hình hàng đợi/kích thước có thể nguy hiểm trên production. Hiểu {{corePoolSize}}, {{maximumPoolSize}}, queue và chính sách từ chối giúp đặt giới hạn an toàn.

### Vì sao đúng
- **Rủi ro của factory tiện lợi**:
  - {{newFixedThreadPool(n)}}: {{core}}={{max}}={{n}} nhưng queue là {{LinkedBlockingQueue}} **không giới hạn** → nếu producer nhanh hơn consumer, queue chứa hàng triệu task chờ → hết heap ({{OutOfMemoryError}}).
  - {{newCachedThreadPool()}}: {{core}}=0, {{max}}={{Integer.MAX_VALUE}}, queue {{SynchronousQueue}} (không chứa) → mỗi task đến khi không có thread rảnh sẽ tạo thread mới, có thể tạo hàng chục nghìn thread → cạn kiệt bộ nhớ/CPU.
- **RejectedExecutionHandler** (bộ xử lý khi từ chối): khi dùng queue **có giới hạn** (ví dụ {{ArrayBlockingQueue}}), luồng là: dùng thread rảnh → nếu hết, đưa vào queue → nếu queue đầy, tạo thêm thread tới {{maximumPoolSize}} → nếu vẫn đầy, gọi handler. Mặc định {{AbortPolicy}} ném {{RejectedExecutionException}}; có thể chọn {{CallerRunsPolicy}} (chạy ngay trên thread gọi, tạo backpressure tự nhiên), {{DiscardPolicy}}, v.v.

### Vì sao các phương án còn lại sai
- **corePoolSize là tối đa tuyệt đối**: sai. {{maximumPoolSize}} mới là trần; {{corePoolSize}} là số thread giữ sống (thường). Pool có thể tăng từ core lên max khi queue đầy (tùy loại queue).
- **submit() và execute() giống nhau**: {{execute(Runnable)}} (interface {{Executor}}) để exception không bắt lọt ra ngoài thread → đi tới {{UncaughtExceptionHandler}} (thường in stack trace rồi thread chết im lặng nếu không cài). {{submit(...)}} trả {{Future}} và **bắt** exception vào trong {{Future}} — nếu bạn không gọi {{get()}} thì sẽ không thấy lỗi. Đây là nguồn "nuốt exception" phổ biến.
- **Tăng max luôn tăng throughput**: quá nhiều thread gây tranh chấp CPU, context switch, và quá tải tài nguyên phía sau (DB, API) → throughput có thể giảm.

> Senior tip: trên production, ưu tiên tự tạo {{new ThreadPoolExecutor(core, max, keepAlive, unit, new ArrayBlockingQueue<>(bound), threadFactory, handler)}} với hàng đợi có giới hạn, đặt tên thread (dễ đọc log/thread dump), và giám sát kích thước queue/thread. Với tác vụ I/O chặn trên Java 21+, cân nhắc virtual-thread-per-task executor thay vì pool lớn.`
},
{
  id: 'qz-core-031', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì trên Java 17?
~~~java
Integer a = 127;
Integer b = 127;
Integer c = 128;
Integer d = 128;
System.out.println((a == b) + " " + (c == d) + " " + c.equals(d));
~~~`,
  options: [
    `true true true`,
    `true false true`,
    `false false true`,
    `true false false`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Java có cơ chế **Integer cache** (bộ nhớ đệm Integer, có sẵn từ lâu trong JDK): khi tự động đóng gói (autoboxing) giá trị {{int}} thành {{Integer}} trong khoảng -128..127, JVM tái sử dụng cùng một đối tượng. Ngoài khoảng này, mỗi lần autoboxing tạo đối tượng mới. Toán tử {{==}} so sánh tham chiếu (cùng đối tượng hay không), còn {{equals}} so sánh giá trị bên trong.

### Cái gì → vì sao cần → hoạt động thế nào
- **Autoboxing** (tự động đóng gói): trình biên dịch tự biến {{int}} (kiểu nguyên thủy, primitive, lưu trực tiếp giá trị) thành {{Integer}} (đối tượng). Ví dụ {{Integer a = 127;}} tương đương gọi {{Integer.valueOf(127)}}.
- **Vì sao cần cache**: các số nhỏ (-128..127) xuất hiện rất thường xuyên (đếm, chỉ số), tái sử dụng đối tượng giúp giảm cấp phát bộ nhớ và áp lực GC (Garbage Collector, bộ thu gom rác tự động).
- **Hoạt động**: {{Integer.valueOf}} kiểm tra nếu giá trị nằm trong [-128, 127] thì trả về đối tượng đã tạo sẵn trong cache; nếu ngoài khoảng thì {{new Integer(...)}} (tạo mới). Vì vậy {{a}} và {{b}} trỏ cùng một object ({{==}} là {{true}}), còn {{c}} và {{d}} là hai object khác nhau ({{==}} là {{false}}) dù cùng mang giá trị 128. {{equals}} so sánh giá trị số nên trả {{true}}.

### Ví dụ cụ thể
~~~java
Integer x = Integer.valueOf(127); // lấy từ cache
Integer y = Integer.valueOf(127); // cùng object
Integer p = Integer.valueOf(128); // object mới
Integer q = Integer.valueOf(128); // object mới khác
~~~

### Lỗi hay gặp
- Dùng {{==}} để so sánh hai {{Integer}}: chạy đúng với số nhỏ (nhờ cache) nhưng sai ngẫu nhiên với số lớn — bug khó tái hiện.
- Gán {{Integer}} có thể {{null}} rồi dùng trong phép toán số học (ví dụ {{n + 1}}) gây {{NullPointerException}} do unboxing (mở gói, lấy giá trị primitive ra).

### Trả lời phỏng vấn thế nào
"Integer cache giữ sẵn các đối tượng Integer từ -128 đến 127, nên autoboxing trong khoảng này trả về cùng tham chiếu và {{==}} cho {{true}}. Ngoài khoảng, mỗi lần là object mới nên {{==}} {{false}} dù giá trị bằng nhau. Khi so sánh giá trị wrapper tôi luôn dùng {{equals}} hoặc so sánh primitive, và cẩn thận unboxing khi có thể null."

> Senior tip: có thể mở rộng cận trên cache bằng {{-XX:AutoBoxCacheMax=<size>}} (chỉ tăng phía trên, cận dưới vẫn -128), nhưng đừng dựa vào hành vi này để viết logic {{==}} vì cấu hình khác nhau giữa môi trường.`
},
{
  id: 'qz-core-032', topic: 'core', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
String s1 = "java";
String s2 = "java";
String s3 = new String("java");
String s4 = s3.intern();
System.out.println((s1 == s2) + " " + (s1 == s3) + " " + (s1 == s4));
~~~`,
  options: [
    `true false false`,
    `true false true`,
    `false false true`,
    `true true true`
  ],
  answer: 1,
  explain: `**Tóm tắt:** String literal (chuỗi viết trực tiếp trong mã nguồn, ví dụ {{"java"}}) được đặt trong **String Pool** (vùng nhớ đặc biệt trong heap từ Java 7+ dùng để lưu các chuỗi duy nhất). Cùng nội dung literal trỏ cùng một đối tượng. {{new String(...)}} luôn tạo đối tượng mới trên heap. {{intern()}} trả về tham chiếu trong pool có cùng nội dung.

### Cái gì → vì sao cần → hoạt động thế nào
- **String Pool**: khi biên dịch/chạy, JVM lưu mỗi literal vào pool; nếu đã có chuỗi giống hệt thì tái sử dụng. Vì sao: chuỗi bất biến (immutable) và lặp lại rất nhiều, dùng chung tiết kiệm bộ nhớ.
- {{s1}} và {{s2}} cùng literal {{"java"}} → cùng tham chiếu trong pool, {{s1 == s2}} là {{true}}.
- {{s3 = new String("java")}} ép tạo object mới trên heap (bên ngoài pool) dù nội dung giống → {{s1 == s3}} là {{false}}.
- {{s4 = s3.intern()}} tìm chuỗi có nội dung "java" trong pool và trả về tham chiếu pool đó (chính là {{s1}}) → {{s1 == s4}} là {{true}}. Nội dung vẫn so sánh bằng {{equals}} cho chắc.

### Ví dụ cụ thể
~~~java
String a = "hel" + "lo"; // nối hằng tại compile-time -> literal "hello" trong pool
String b = "hello";
System.out.println(a == b); // true
String x = "hel";
String c = x + "lo"; // nối runtime -> object mới
System.out.println(b == c); // false
System.out.println(b.equals(c)); // true
~~~

### Lỗi hay gặp
- Dùng {{==}} để so sánh nội dung chuỗi: đôi khi "đúng" vì cùng pool, đôi khi sai — bug khó tìm. Luôn dùng {{equals}} (hoặc {{Objects.equals}} để an toàn null).
- Gọi {{intern()}} tràn lan trên chuỗi do người dùng nhập vào có thể làm phình pool và gây áp lực bộ nhớ.

### Trả lời phỏng vấn thế nào
"String là immutable và literal được lưu trong String Pool nên hai literal giống nhau cùng tham chiếu. {{new String}} tạo object mới ngoài pool. Tôi so sánh nội dung bằng {{equals}}, chỉ dùng {{==}} khi thực sự cần kiểm tra cùng tham chiếu; tránh {{intern}} trên dữ liệu không kiểm soát."

> Senior tip: từ Java 9, chuỗi bên trong dùng mã hóa compact (Latin-1 hoặc UTF-16) tiết kiệm bộ nhớ; nhưng tính bất biến và quy tắc pool/{{==}}/{{equals}} không đổi. Trên production, chuỗi key lặp lại từ DB/cấu hình thường được JVM tự tận dụng tốt, không cần tự {{intern}}.`
},
{
  id: 'qz-core-033', topic: 'core', level: 'lead', multi: true,
  q: `(Chọn 2) Về overload resolution (chọn phương thức nạp chồng, quyết định lúc biên dịch) trong Java, đoạn code dưới in ra {{long,int}}. Phát biểu nào đúng?
~~~java
class O {
    static String pick(long x, int y) { return "long,int"; }
    static String pick(Integer x, Integer y) { return "Integer,Integer"; }
    static String pick(int... xs) { return "varargs"; }
    public static void main(String[] args) {
        System.out.println(pick(1, 2));
    }
}
~~~`,
  options: [
    `Gọi {{pick(1, 2)}} chọn {{pick(long, int)}} vì Java ưu tiên widening (mở rộng kiểu, ví dụ int -> long) cho tham số đầu trước khi xét autoboxing/varargs`,
    `Gọi {{pick(1, 2)}} chọn {{pick(Integer, Integer)}} vì autoboxing cả hai tham số đơn giản hơn`,
    `Nếu bỏ {{pick(long, int)}}, gọi {{pick(1, 2)}} sẽ chọn {{pick(Integer, Integer)}} (boxing) thay vì {{pick(int...)}} (varargs) vì boxing được ưu tiên hơn varargs`,
    `Nếu chỉ còn {{pick(int...)}}, gọi {{pick(1, 2)}} không biên dịch được vì thiếu tham số thứ ba`,
    `Trình biên dịch không bao giờ chọn phương thức varargs khi có lựa chọn khác`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Khi chọn overload, trình biên dịch Java xét theo 3 pha theo thứ tự: (1) khớp chính xác/widening (mở rộng kiểu nguyên thủy), (2) autoboxing/unboxing, (3) varargs (tham số biến thiên). Pha trước thắng pha sau. Quyết định này xảy ra **lúc biên dịch**, dựa trên kiểu khai báo.

### Cái gì → vì sao cần → hoạt động thế nào
- **Widening**: chuyển kiểu nhỏ sang lớn hơn an toàn ({{int}} → {{long}}), không mất dữ liệu. **Boxing**: {{int}} → {{Integer}}. **Varargs**: gói các đối số còn lại thành mảng.
- Với {{pick(1, 2)}} (hai {{int}}): pha 1 thử widening — tham số đầu {{int}}→{{long}} khớp {{pick(long,int)}} (tham số hai khớp chính xác). Tìm thấy ở pha 1 nên không xét pha 2,3 → in {{long,int}}.
- Nếu bỏ {{pick(long,int)}}, pha 1 không còn ứng viên đủ tốt, sang pha 2: boxing cả hai {{int}}→{{Integer}} khớp {{pick(Integer,Integer)}}. Pha 2 thắng pha 3 nên không chọn {{pick(int...)}}.
- Nếu chỉ còn {{pick(int...)}}, pha 3 nhận hai {{int}} vào mảng {{int[]}} → biên dịch và chạy bình thường.

### Ví dụ cụ thể
~~~java
void m(long a) {}    // pha 1
void m(Integer a) {} // pha 2
m(5); // chọn m(long) vì widening ưu tiên hơn boxing
~~~

### Lỗi hay gặp
- Thêm một overload mới (ví dụ thêm kiểu {{long}}) có thể làm code gọi cũ đổi hướng sang method khác lúc biên dịch mà không báo lỗi — thay đổi hành vi âm thầm.
- Truyền {{null}} vào overload gây mơ hồ (ambiguous) nếu nhiều overload cùng nhận tham chiếu.

### Trả lời phỏng vấn thế nào
"Overload được giải quyết lúc biên dịch theo thứ tự: widening trước, rồi boxing, rồi varargs. Vì vậy {{pick(1,2)}} chọn {{(long,int)}} nhờ widening tham số đầu; nếu bỏ nó mới xét boxing {{(Integer,Integer)}} và cuối cùng mới là varargs. Khi thiết kế API tôi tránh overload dễ gây nhầm pha để người gọi không bất ngờ."

> Senior tip: quy tắc 'đừng overload method có số tham số varargs tương tự nhau' (Effective Java) giúp tránh bẫy. Nếu buộc phải có, đặt tên khác nhau rõ nghĩa thay vì trông vào độ ưu tiên pha.`
},
{
  id: 'qz-core-034', topic: 'core', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
class P {
    static { System.out.print("Ps"); }
    { System.out.print("Pi"); }
    P() { System.out.print("Pc"); }
}
class C extends P {
    static { System.out.print("Cs"); }
    { System.out.print("Ci"); }
    C() { System.out.print("Cc"); }
}
public class Main {
    public static void main(String[] args) {
        new C();
    }
}
~~~`,
  options: [
    `PsCsPiPcCiCc`,
    `PsPiPcCsCiCc`,
    `CsPsCiPiCcPc`,
    `PsCsPcCc`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Thứ tự khởi tạo: (1) static block của lớp cha rồi lớp con (mỗi lớp chỉ một lần, khi lớp được nạp), (2) với mỗi lần {{new}}: instance initializer block (khối khởi tạo thể hiện) của cha → constructor cha → instance block của con → constructor con.

### Cái gì → vì sao cần → hoạt động thế nào
- **Static block** (khối {{static}}): chạy một lần khi class loader nạp lớp, dùng để khởi tạo trạng thái gắn với lớp (class-level). JVM nạp lớp cha trước lớp con.
- **Instance initializer block** (khối khởi tạo instance, viết trực tiếp trong thân lớp, không có {{static}}): chạy mỗi lần tạo đối tượng, ngay trước thân constructor (nhưng sau lời gọi {{super()}} ngầm/ tường minh ở mức khái niệm chuỗi khởi tạo). Thực tế trình tự mỗi {{new}}: chạy phần khởi tạo instance của cha (field initializer + instance block theo thứ tự xuất hiện) rồi constructor cha; sau đó mới đến phần instance của con rồi constructor con.
- Áp vào ví dụ: nạp {{C}} kéo theo nạp {{P}} → in {{Ps}} rồi {{Cs}}. Tạo {{new C()}}: khởi tạo instance phía {{P}} in {{Pi}} rồi constructor {{P}} in {{Pc}}; tiếp tục phía {{C}} in {{Ci}} rồi constructor {{C}} in {{Cc}} → {{PsCsPiPcCiCc}}.

### Ví dụ cụ thể
~~~java
class A {
    int x = pr("fx");
    { pr("ib"); }
    A() { pr("ct"); }
    static int pr(String s){ System.out.print(s); return 0; }
}
new A(); // in fxibct (field init và instance block theo thứ tự xuất hiện, trước constructor)
~~~

### Lỗi hay gặp
- Gọi method có thể bị override từ constructor lớp cha: lúc đó phần instance của lớp con chưa chạy xong, field con còn giá trị mặc định → hành vi bất ngờ. Tránh gọi method non-final/non-private trong constructor.
- Nhầm static block chạy mỗi lần {{new}} (thực ra chỉ một lần khi nạp lớp).

### Trả lời phỏng vấn thế nào
"Khi tạo đối tượng: JVM nạp lớp cha rồi con nên static block cha chạy trước con (một lần). Mỗi lần new, Java chạy instance initializer và constructor của cha xong rồi mới tới con, nên chuỗi là static cha, static con, rồi instance cha, ctor cha, instance con, ctor con. Tôi tránh gọi method override được trong constructor để không thấy trạng thái con chưa khởi tạo."

> Senior tip: trong Spring, constructor chỉ nên gán dependency; logic phụ thuộc bean đã sẵn sàng đặt ở {{@PostConstruct}} hoặc {{InitializingBean}}. Hiểu thứ tự khởi tạo Java thuần giúp giải thích vì sao tiêm field (field injection) chưa có giá trị bên trong constructor.`
},
{
  id: 'qz-core-035', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
static int test() {
    try {
        return 1;
    } catch (Exception e) {
        return 2;
    } finally {
        return 3;
    }
}
// main:
System.out.println(test());
~~~`,
  options: [
    `1`,
    `2`,
    `3`,
    `Không biên dịch được`
  ],
  answer: 2,
  explain: `**Tóm tắt:** Khi cả {{try}} và {{finally}} đều có {{return}}, giá trị trả về của {{finally}} sẽ **ghi đè** (override) giá trị đã chuẩn bị trong {{try}} (hoặc {{catch}}). Đây là hành vi theo đặc tả ngôn ngữ nhưng rất nguy hiểm.

### Cái gì → vì sao cần → hoạt động thế nào
- {{finally}} (khối luôn chạy): dùng để dọn tài nguyên (đóng file, kết nối) dù có exception hay {{return}}. JVM bảo đảm {{finally}} chạy trước khi phương thức thực sự trả về cho caller.
- Luồng thực thi: {{return 1}} trong {{try}} tính giá trị 1 và lưu tạm, chuẩn bị thoát method; trước khi thoát, JVM nhảy vào {{finally}}. {{finally}} gặp {{return 3}} → hoàn tất bất thường (abrupt completion) mới, thay thế hoàn tất trước đó, nên caller nhận 3.
- Nếu {{finally}} có {{return}} trong khi {{try}} ném exception, exception cũng bị nuốt (mất stack trace gốc).

### Ví dụ cụ thể
~~~java
static int demo() {
    try { throw new RuntimeException("err"); }
    finally { /* không return */ } // exception "err" vẫn được ném ra
}
static int demo2() {
    try { throw new RuntimeException("err"); }
    finally { return 9; } // "err" biến mất, trả 9
}
~~~

### Lỗi hay gặp
- Đặt {{return}} trong {{finally}} làm che mất lỗi thật, khiến giao dịch tưởng thành công hoặc bug âm thầm rất khó truy vết.
- Đặt {{throw}} trong {{finally}} cũng ghi đè exception gốc tương tự.

### Trả lời phỏng vấn thế nào
"Nếu {{finally}} có {{return}} hoặc {{throw}}, nó sẽ ghi đè kết quả/exception của {{try}} hoặc {{catch}}. Vì vậy tôi không bao giờ {{return}} trong {{finally}}; {{finally}} chỉ dùng để đóng tài nguyên (hoặc dùng try-with-resources). Tôi bật cảnh báo lint ({{-Xlint:finally}}) để CI chặn lỗi này."

> Senior tip: trên production, 'nuốt exception' do {{return}} trong {{finally}} là một trong những bug khó điều tra nhất vì log mất nguyên nhân gốc. Dùng try-with-resources ({{AutoCloseable}}) thay cho tự đóng trong {{finally}} để vừa an toàn vừa không cần {{return}}.`
},
{
  id: 'qz-core-036', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì (Java 17)?
~~~java
record Point(int x, int y) {}
Point p1 = new Point(1, 2);
Point p2 = new Point(1, 2);
int r = switch (p1.x() + p1.y()) {
    case 1, 2 -> 10;
    case 3 -> {
        yield 30;
    }
    default -> 0;
};
System.out.println(p1.equals(p2) + " " + (p1 == p2) + " " + r);
~~~`,
  options: [
    `true true 30`,
    `true false 30`,
    `false false 30`,
    `true false 0`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{record}} (Java 16, chuẩn hóa) là lớp dữ liệu bất biến: trình biên dịch tự sinh {{equals}}, {{hashCode}}, {{toString}} so sánh theo **giá trị các thành phần**. Hai record khác object ({{==}} false) nhưng cùng giá trị thì {{equals}} true. Switch expression (Java 14) dùng {{->}} và {{yield}} để trả về một giá trị.

### Cái gì → vì sao cần → hoạt động thế nào
- **record**: giảm boilerplate cho DTO/value object. {{equals}} được sinh tự động dựa trên từng thành phần ({{x}}, {{y}}), nên {{p1.equals(p2)}} là {{true}} khi cùng (1,2). {{p1 == p2}} so sánh tham chiếu, hai lần {{new}} tạo hai object khác → {{false}}.
- **switch expression**: cho phép switch trả về giá trị. Cú pháp nhánh có khối dùng {{yield}} để trả giá trị (ví dụ nhánh {{case 3}} viết khối rồi {{yield 30}}). Với nhánh biểu thức đơn dùng {{->}} thì không cần {{yield}}. {{p1.x()+p1.y()}} là 3 nên nhánh {{case 3}} được chọn, {{r}} nhận 30. Switch expression yêu cầu bao phủ hết các khả năng (hoặc có {{default}}).

### Ví dụ cụ thể
~~~java
record User(String id) {}
User a = new User("u1");
User b = new User("u1");
System.out.println(a.equals(b)); // true, so sánh theo thành phần
int v = switch (2) { case 2 -> 20; default -> 0; }; // v = 20
~~~

### Lỗi hay gặp
- Nhầm {{==}} với {{equals}} cho record: record không được intern như String literal, hai {{new}} luôn khác tham chiếu.
- Quên {{default}} hoặc không bao phủ hết trường hợp trong switch expression → lỗi biên dịch (trừ khi dùng enum/sealed đã bao phủ đủ).
- Dùng {{return}} thay {{yield}} trong khối của nhánh switch expression ({{return}} thoát khỏi method, không phải trả giá trị nhánh).

### Trả lời phỏng vấn thế nào
"Record tự sinh {{equals/hashCode}} theo thành phần nên so sánh bằng giá trị, còn {{==}} chỉ đúng khi cùng tham chiếu. Switch expression (Java 14+) trả về giá trị, dùng {{yield}} trong khối nhánh; nó buộc bao phủ đầy đủ nên an toàn hơn switch statement cũ. Tôi dùng record cho DTO bất biến và switch expression để gán giá trị rõ ràng."

> Senior tip: record vẫn có thể có thành phần là object mutable (ví dụ mảng, {{List}} thường); {{equals}} so sánh tham chiếu/phần tử theo cách của thành phần đó, nên hãy dùng thành phần bất biến hoặc sao chép phòng thủ để giữ bất biến thực sự.`
},
{
  id: 'qz-core-037', topic: 'core', level: 'senior', multi: true,
  q: `(Chọn 2) Về cách dùng {{Optional}} (Java 8, lớp bọc biểu thị "có thể có hoặc không có giá trị") đúng và sai, phát biểu nào đúng?`,
  options: [
    `Gọi {{optional.get()}} mà không kiểm tra trước có thể ném {{NoSuchElementException}}; nên dùng {{orElse}}, {{orElseGet}}, {{orElseThrow}} hoặc {{ifPresent}}`,
    `Khai báo tham số method hoặc field của class là {{Optional<T>}} là best practice được khuyến nghị rộng rãi`,
    `Dùng {{optional.orElse(expensive())}} sẽ luôn gọi {{expensive()}} để tính giá trị mặc định, kể cả khi Optional đang có giá trị; nếu việc tính tốn kém nên dùng {{orElseGet(() -> expensive())}}`,
    `{{Optional.of(value)}} chấp nhận {{value}} là {{null}} và trả về Optional rỗng`,
    `{{optional.map(f)}} ném {{NullPointerException}} nếu giá trị bên trong tồn tại`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{Optional}} dùng để mô tả giá trị trả về có thể vắng mặt. Tránh {{get()}} không kiểm tra; phân biệt {{orElse}} (luôn tính đối số) với {{orElseGet}} (chỉ tính khi rỗng). Không lạm dụng Optional cho field/tham số.

### Vì sao đúng
- {{get()}} trên Optional rỗng ném {{NoSuchElementException}} (unchecked) — giống lỗi null mà Optional muốn tránh. Dùng {{orElse(default)}}, {{orElseGet(supplier)}}, {{orElseThrow(...)}} hoặc {{ifPresent/map/flatMap}} để xử lý an toàn.
- {{orElse(expensive())}}: đối số của method được tính **trước** khi gọi (eager), nên {{expensive()}} chạy dù Optional có giá trị. {{orElseGet(() -> expensive())}} nhận supplier (hàm tạo lười, lazy) và chỉ gọi khi Optional rỗng → tránh chi phí và tránh tác dụng phụ ngoài ý muốn.

### Vì sao các phương án còn lại sai
- **Field/tham số là Optional**: không được khuyến nghị. Optional không implement {{Serializable}} (gây vấn đề nếu class cần serialize), thêm object bọc không cần thiết cho field, và ép caller tạo Optional. Dùng {{Optional}} chủ yếu cho **kiểu trả về** của method. Tham số nên dùng overload hoặc cho phép null có tài liệu rõ.
- **{{Optional.of(null)}}**: ném {{NullPointerException}} ngay. Muốn Optional rỗng khi giá trị có thể null thì dùng {{Optional.ofNullable(value)}}.
- **{{map(f)}} ném NPE nếu có giá trị**: {{map}} áp dụng hàm {{f}} lên giá trị bên trong và bọc kết quả bằng {{Optional.ofNullable}}; nếu {{f}} trả {{null}} thì nhận Optional rỗng, không ném NPE chỉ vì có giá trị.

### Ví dụ cụ thể
~~~java
Optional<String> o = Optional.ofNullable(findName());
String name = o.orElseGet(() -> queryDefaultName()); // chỉ query khi rỗng
String upper = o.map(String::toUpperCase).orElse("NA");
~~~

### Trả lời phỏng vấn thế nào
"Tôi dùng Optional cho giá trị trả về có thể vắng mặt, tránh {{get()}} trần và dùng {{orElseGet}} khi giá trị mặc định tốn kém. Tôi không đặt Optional làm field hay tham số vì không Serializable và không đúng mục đích; với giá trị có thể null tôi dùng {{ofNullable}} và xử lý bằng {{map/flatMap/orElseThrow}}."

> Senior tip: {{Optional}} không thay thế mọi {{null}}. Đừng bọc rồi mở ngay ({{Optional.ofNullable(x).orElse(y)}} dài hơn {{x != null ? x : y}}) và đừng dùng {{Optional}} trong collection/stream theo cách làm phức tạp code; dùng khi API thể hiện rõ 'có thể không có kết quả' (ví dụ {{findById}}).`
},
{
  id: 'qz-core-038', topic: 'core', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
Integer a = 1000;
Integer b = 1000;
int c = 1000;
System.out.println((a == b) + " " + (a == c));
~~~`,
  options: [
    `false false`,
    `true true`,
    `false true`,
    `true false`
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{a == b}} so sánh hai tham chiếu {{Integer}} ngoài vùng cache (-128..127) nên là {{false}} (hai object khác). {{a == c}} so sánh {{Integer}} với {{int}}: toán tử {{==}} kích hoạt **unboxing** (mở gói) {{a}} thành {{int}} rồi so sánh giá trị số, nên là {{true}}.

### Cái gì → vì sao cần → hoạt động thế nào
- **Unboxing**: khi một toán hạng là primitive và toán hạng kia là wrapper trong ngữ cảnh số học/so sánh số, trình biên dịch chèn lệnh lấy giá trị primitive (ví dụ {{a.intValue()}}). Vì vậy {{a == c}} trở thành {{a.intValue() == c}} → so sánh 1000 == 1000.
- **Autoboxing cache**: 1000 nằm ngoài [-128,127] nên {{Integer a = 1000}} và {{Integer b = 1000}} tạo hai đối tượng khác nhau; {{==}} giữa hai tham chiếu cho {{false}} dù giá trị bằng nhau.

### Ví dụ cụ thể
~~~java
Integer x = 10;
Integer y = 10;
int z = 10;
System.out.println(x == y); // true (cùng cache)
System.out.println(x == z); // true (unboxing, so sánh giá trị)
Integer m = null;
// if (m == 1) {} // NPE khi unboxing m.intValue()
~~~

### Lỗi hay gặp
- So sánh {{Integer}} với {{int}} tưởng là so sánh tham chiếu nhưng thực ra unboxing — nếu wrapper là {{null}} sẽ ném {{NullPointerException}} lúc runtime.
- Tin rằng {{==}} đúng cho mọi {{Integer}} vì thấy đúng với giá trị nhỏ trong test.

### Trả lời phỏng vấn thế nào
"{{==}} giữa hai {{Integer}} so sánh tham chiếu, nên ngoài cache -128..127 cho {{false}}. Nhưng {{Integer == int}} ép unboxing wrapper và so sánh giá trị, nên có thể {{true}} — và có thể ném NPE nếu wrapper null. Tôi dùng {{equals}} cho wrapper-với-wrapper và cẩn thận null khi unboxing."

> Senior tip: quy tắc an toàn: so sánh giá trị số thì dùng {{equals}} hoặc đưa về primitive tường minh ({{a.intValue() == b.intValue()}}) sau khi kiểm tra null. Tránh để wrapper {{null}} lọt vào biểu thức số học.`
},
{
  id: 'qz-core-039', topic: 'core', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
class A {
    static void f(Object o) { System.out.println("Object"); }
    static void f(String s) { System.out.println("String"); }
    static void f(String s1, String s2) { System.out.println("String,String"); }
    static void f(Object o1, Object o2) { System.out.println("Object,Object"); }
    public static void main(String[] args) {
        f(null);
        f(null, null);
    }
}
~~~`,
  options: [
    `Object rồi Object,Object`,
    `String rồi String,String`,
    `Lỗi biên dịch ở cả hai lời gọi vì null mơ hồ`,
    `String rồi Object,Object`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Khi có nhiều overload cùng áp dụng được, trình biên dịch chọn phương thức **cụ thể nhất** (most specific). {{String}} là kiểu con của {{Object}} nên cụ thể hơn; do đó {{f(null)}} chọn {{f(String)}} và {{f(null, null)}} chọn {{f(String, String)}}.

### Cái gì → vì sao cần → hoạt động thế nào
- {{null}} có thể gán cho bất kỳ kiểu tham chiếu nào, nên nhiều overload đều "áp dụng được". Luật phân giải: trong các ứng viên, nếu kiểu tham số của M1 có thể gán được cho kiểu tham số của M2 (M1 cụ thể hơn), thì chọn M1.
- Lời gọi 1: {{String}} là subtype của {{Object}} → {{f(String)}} cụ thể hơn {{f(Object)}}.
- Lời gọi 2: từng cặp tham số {{String}} cụ thể hơn {{Object}} → {{f(String,String)}} thắng {{f(Object,Object)}}.
- Nếu hai ứng viên không cái nào cụ thể hơn cái kia (ví dụ {{f(String, Object)}} và {{f(Object, String)}}), trình biên dịch báo lỗi "reference to f is ambiguous".

### Ví dụ cụ thể
~~~java
class X {
    void g(Integer i) {}
    void g(String s) {}
    // g(null); // lỗi biên dịch: Integer và String không có quan hệ cha-con, mơ hồ
    void h(CharSequence c) {}
    void h(String s) {}
    // h(null) chọn h(String) vì String cụ thể hơn CharSequence
}
~~~

### Lỗi hay gặp
- Truyền {{null}} vào API overload gây lỗi biên dịch khi nâng cấp thư viện (thêm overload mới làm xuất hiện mơ hồ).
- Dựa vào "null chọn Object" — thực tế chọn kiểu cụ thể nhất trong các kiểu tương thích.

### Trả lời phỏng vấn thế nào
"Overload resolution với {{null}} chọn phương thức có tham số cụ thể nhất: {{String}} cụ thể hơn {{Object}} nên {{f(null)}} vào {{f(String)}}. Nhưng nếu hai nhánh không so sánh được như {{Integer}} và {{String}} thì gọi {{f(null)}} mơ hồ và không biên dịch. Khi thiết kế API tôi hạn chế overload gây mơ hồ với {{null}}."

> Senior tip: để gọi đúng overload mong muốn khi truyền null, ép kiểu tường minh: {{f((String) null)}}. Điều này cũng là cách an toàn khi API của bên thứ ba có nhiều overload.`
},
{
  id: 'qz-core-040', topic: 'core', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
String a = "ja" + "va";
String b = "java";
String c = "ja";
String d = c + "va";
final String e = "ja";
String f = e + "va";
System.out.println((a == b) + " " + (d == b) + " " + (f == b));
~~~`,
  options: [
    `true false false`,
    `true false true`,
    `false false true`,
    `true true true`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Phép nối chuỗi hằng (compile-time constant) được gộp lúc biên dịch thành một literal trong String Pool. Phép nối có biến (không phải hằng compile-time) thực hiện lúc chạy và tạo đối tượng mới. Biến {{final}} được gán hằng literal được coi là compile-time constant.

### Cái gì → vì sao cần → hoạt động thế nào
- {{"ja" + "va"}}: cả hai đều là literal, trình biên dịch gộp thành {{"java"}} → {{a}} và {{b}} cùng tham chiếu pool, {{a == b}} {{true}}.
- {{c + "va"}}: {{c}} là biến thường (không {{final}} hằng), phép nối xảy ra lúc chạy → tạo String mới trên heap, {{d == b}} {{false}} (nội dung vẫn {{equals}}).
- {{final String e = "ja"}}: {{e}} là hằng compile-time, nên {{e + "va"}} được gộp lúc biên dịch thành {{"java"}} → {{f}} trỏ pool, {{f == b}} {{true}}.

### Ví dụ cụ thể
~~~java
final String x = get(); // giá trị không biết lúc biên dịch
// String y = x + "va"; // nối runtime, không vào pool tự động
String y = (x + "va").intern(); // ép vào/tra pool
~~~

### Lỗi hay gặp
- Tin rằng mọi phép {{+}} chuỗi đều cho cùng tham chiếu pool — chỉ đúng khi toàn bộ là hằng compile-time.
- Dùng {{==}} để kiểm tra nội dung sau khi nối chuỗi từ biến/input.

### Trả lời phỏng vấn thế nào
"Nối literal hằng được fold lúc biên dịch nên kết quả nằm trong String Pool. Nếu có biến không phải compile-time constant tham gia, nối xảy ra lúc runtime và tạo object mới, dù nội dung giống. Tôi không dựa vào {{==}} cho nội dung chuỗi; chỉ {{equals}} mới đúng."

> Senior tip: từ Java 9+, trình biên dịch/JVM tối ưu nối chuỗi runtime bằng {{invokedynamic}} và {{StringConcatFactory}} (thay vì chuỗi {{StringBuilder}} thủ công trong bytecode), nhưng đối tượng kết quả vẫn là object mới, không tự intern.`
},
{
  id: 'qz-core-041', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì (Java 17)?
~~~java
int x = 2;
String r = switch (x) {
    case 1 -> "one";
    case 2 -> "two";
    case 3 -> "three";
    default -> "other";
};
System.out.println(r);
~~~`,
  options: [
    `one`,
    `two`,
    `three`,
    `Lỗi biên dịch vì thiếu break`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Switch expression với cú pháp mũi tên {{->}} (Java 14, chuẩn hóa) chọn đúng một nhánh, không rơi xuống nhánh dưới (no fall-through) và không cần {{break}}. Nó có thể trả về giá trị gán cho biến.

### Cái gì → vì sao cần → hoạt động thế nào
- **Switch expression**: mở rộng switch thành biểu thức có giá trị, giúp code gọn và an toàn hơn. Cú pháp {{case L -> expr}} thực thi expr khi khớp và dùng giá trị đó làm kết quả; không có fall-through như switch statement kiểu cũ ({{case 1: ...}}) nên tránh bug quên {{break}}.
- {{x == 2}} khớp {{case 2 -> "two"}} nên {{r}} nhận {{"two"}}. {{default}} bắt buộc khi compiler không chứng minh được đã bao phủ hết (với {{int}} thì phải có {{default}}; với enum/sealed đủ nhánh thì có thể bỏ).
- Nếu nhánh cần nhiều câu lệnh, dùng khối và {{yield}}, ví dụ nhánh {{case 2}} có thể chứa câu lệnh rồi {{yield "two"}}.

### Ví dụ cụ thể
~~~java
int day = 6;
String kind = switch (day) {
    case 1,2,3,4,5 -> "weekday"; // gộp nhiều nhãn
    case 6,7 -> "weekend";
    default -> "invalid";
};
~~~

### Lỗi hay gặp
- Trộn lẫn cú pháp {{->}} và {{:}} trong cùng một switch gây rối; mỗi nhánh nên nhất quán.
- Quên {{yield}} trong khối của switch expression (hoặc dùng {{return}} nhầm, khiến thoát method).

### Trả lời phỏng vấn thế nào
"Switch expression dùng {{->}} không fall-through nên không cần {{break}} và trả về giá trị trực tiếp. Tôi dùng nó khi cần ánh xạ giá trị rõ ràng; với nhánh phức tạp tôi dùng khối và {{yield}}. So với switch statement cũ, nó an toàn hơn vì compiler yêu cầu bao phủ trường hợp."

> Senior tip: kết hợp switch expression với sealed class/interface và pattern matching (Java 17+ preview dần, ổn định hơn ở các bản mới) cho phép compiler kiểm tra bao phủ đầy đủ các kiểu con mà không cần {{default}}, rất hữu ích cho domain model.`
},
{
  id: 'qz-core-042', topic: 'core', level: 'senior', multi: true,
  q: `(Chọn 2) Về {{Optional}} trong Java 8+, phát biểu nào đúng?`,
  options: [
    `{{Optional.ofNullable(null).orElse("x")}} trả về {{"x"}}`,
    `{{Optional.ofNullable(null).map(String::toUpperCase)}} ném {{NullPointerException}}`,
    `{{Optional.empty().isPresent()}} trả về {{false}} và {{Optional.of("a").filter(s -> s.isEmpty())}} trả về Optional rỗng`,
    `{{Optional.ofNullable("hi").get()}} ném {{NoSuchElementException}} vì chưa kiểm tra`,
    `{{Optional.of("a").flatMap(s -> Optional.of(s.toUpperCase()))}} trả về Optional rỗng`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{ofNullable}} tạo Optional rỗng khi đầu vào null; {{orElse}} cung cấp giá trị mặc định khi rỗng; {{map/filter}} hoạt động an toàn trên Optional rỗng (trả rỗng) thay vì ném lỗi; {{get()}} chỉ an toàn khi chắc chắn có giá trị.

### Vì sao đúng
- {{Optional.ofNullable(null)}} tạo {{Optional.empty()}}. {{orElse("x")}} trả về giá trị mặc định {{"x"}} khi rỗng → kết quả {{"x"}}.
- {{Optional.empty().isPresent()}} là {{false}}. {{filter}} giữ giá trị chỉ khi predicate trả {{true}}; {{"a".isEmpty()}} là {{false}} nên {{filter}} trả Optional rỗng. Đây là cách lọc có điều kiện an toàn.

### Vì sao các phương án còn lại sai
- {{map}} trên Optional rỗng (hoặc {{ofNullable(null)}}) **không** gọi hàm và trả về Optional rỗng, không ném {{NullPointerException}}. Đây là điểm mạnh của chuỗi {{map}}.
- {{Optional.of("hi").get()}} trả về {{"hi"}} vì Optional có giá trị; {{get()}} chỉ ném {{NoSuchElementException}} khi Optional rỗng.
- {{flatMap}} yêu cầu hàm trả về {{Optional<U>}} và "làm phẳng" một tầng: {{flatMap(s -> Optional.of(s.toUpperCase()))}} trên {{Optional.of("a")}} trả {{Optional.of("A")}}, không rỗng.

### Ví dụ cụ thể
~~~java
String v = Optional.<String>ofNullable(null)
    .map(String::trim)
    .filter(s -> !s.isEmpty())
    .orElse("default"); // "default", không NPE
~~~

### Lỗi hay gặp
- Gọi {{get()}} sau chuỗi biến đổi mà không đảm bảo có giá trị.
- Dùng {{map}} với hàm trả {{Optional}} dẫn tới {{Optional<Optional<T>>}} — khi đó phải dùng {{flatMap}}.

### Trả lời phỏng vấn thế nào
"Tôi dùng {{ofNullable}} để bọc giá trị có thể null, {{map/filter/flatMap}} để biến đổi an toàn, và {{orElse/orElseGet/orElseThrow}} để lấy kết quả cuối. Chuỗi thao tác trên Optional rỗng sẽ ngắn mạch trả rỗng thay vì ném NPE, giúp code rõ ý hơn."

> Senior tip: tránh lồng Optional ({{Optional<Optional<T>>}}) và tránh dùng Optional chỉ để thay {{if (x != null)}} ở mọi nơi; dùng nó khi thể hiện rõ ngữ nghĩa 'có thể vắng mặt' ở biên API, nhất là giá trị trả về của truy vấn.`
 },

// ===================== T2312: Java 17/21 features =====================
{ id: 'qz-modern-031', topic: 'modern', level: 'senior', multi: true,
  q: `Sealed interface {{Result}} permits {{Success}}, {{Failure}}. Switch expression nào exhaustive mà không cần default? (Chọn 2)`,
  options: [
    `switch (r) { case Success s -> ...; case Failure f -> ...; }`,
    `switch (r) { case Success s -> ...; case Result r -> ...; }`,
    `switch (r) { case null -> ...; case Success s -> ...; }`,
    `switch (r) { case Success s when s.data() != null -> ...; case Failure f -> ...; }`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Pattern matching cho switch (Java 21) kết hợp sealed type cho phép compiler kiểm tra exhaustiveness tại compile-time. Nếu switch cover hết tất cả subtype trong {{permits}} thì không cần {{default}}. Thiếu subtype nào → lỗi biên dịch "the switch expression does not cover all possible input values".
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Sealed type**: tập subtype hữu hạn, cố định tại compile-time.
- **Pattern switch**: mỗi {{case}} là pattern. Compiler kiểm tra union của các pattern có bao phủ hết sealed type không.
- **Exhaustive**: cover hết subtype → không cần {{default}}. Lợi ích: thêm subtype mới vào sealed type sẽ làm switch cũ không biên dịch được, ép developer cập nhật.
 
### Ví dụ cụ thể
~~~java
sealed interface Result permits Success, Failure {}
record Success(String data) implements Result {}
record Failure(Exception ex) implements Result {}

String handle(Result r) {
    return switch (r) {
        case Success s -> "OK: " + s.data();
        case Failure f -> "ERR: " + f.ex().getMessage();
    };
}
~~~
 
### Lỗi hay gặp
- Dùng {{default}} thay vì liệt kê hết subtype → mất exhaustiveness check.
- Guard pattern ({{case Success s when ...}}) không tính vào exhaustiveness nếu không có case không guard cho cùng type.
- Selector type không phải sealed ({{Object}}, {{Result}} interface không sealed) → bắt buộc default.
 
### Trả lời phỏng vấn thế nào
"Sealed type + pattern switch cho exhaustiveness check compile-time. Tôi cover hết subtype, không dùng default, để thêm subtype mới báo lỗi ngay. Compiler giúp maintain API an toàn."
 
> Senior tip: sealed hierarchy public qua module là cam kết API; thêm subtype là breaking change. Consumer dùng switch exhaustive sẽ không biên dịch được cho đến khi cập nhật.`
},

{ id: 'qz-modern-032', topic: 'modern', level: 'mid',
  q: `Record {{Range(int lo, int hi)}} dùng compact constructor hoán đổi nếu lo > hi. {{new Range(5, 1).equals(new Range(1, 5))}} trả về gì?`,
  options: [
    `true`,
    `false`,
    `Lỗi biên dịch`,
    `Ném exception runtime`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Compact constructor (Java 16) không khai báo tham số; các tham số ngầm ({{lo}}, {{hi}}) được phép gán lại. Compiler tự chèn {{this.lo = lo; this.hi = hi;}} **ở cuối** constructor, nên giá trị sau khi hoán đổi mới được lưu vào field. Record sinh {{equals}} so sánh từng component → hai Range(1,5) bằng nhau.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Compact constructor**: cú pháp gọn để validate/normalize parameter trước khi gán field. Không có danh sách tham số; tham số ngầm có cùng tên component.
- **Field assignment**: compiler chèn gán field **sau** thân compact constructor → normalization có hiệu lực.
- **Record equals**: tự động so sánh tất cả component theo giá trị ({{Objects.equals}}).
 
### Ví dụ cụ thể
~~~java
record Range(int lo, int hi) {
    Range {
        if (lo > hi) { int t = lo; lo = hi; hi = t; }
    }
}
var r1 = new Range(5, 1);  // lưu lo=1, hi=5
var r2 = new Range(1, 5);  // lưu lo=1, hi=5
System.out.println(r1.equals(r2)); // true
System.out.println(r1); // Range[lo=1, hi=5]
~~~
 
### Lỗi hay gặp
- Tưởng compact constructor không được gán lại tham số (thực ra được, chỉ không được gán {{this.lo}} trực tiếp).
- Hoán đổi âm thầm trong code nghiệp vụ: thường ném {{IllegalArgumentException}} rõ ràng hơn là tự sửa dữ liệu sai.
 
### Trả lời phỏng vấn thế nào
"Compact constructor cho phép normalize parameter trước khi gán field. Compiler chèn gán field ở cuối nên giá trị đã normalize được lưu. Record equals/hashCode tự sinh theo component, nên hai Range(1,5) bằng nhau."
 
> Senior tip: compact constructor là nơi validate ({{Objects.requireNonNull}}, {{List.copyOf}} cho collection component). Tránh tự "sửa" dữ liệu đầu vào âm thầm trong production; ném exception rõ ràng hơn.`
},

{ id: 'qz-modern-033', topic: 'modern', level: 'mid',
  q: `Text block (Java 15) sau có bao nhiêu dòng và có newline cuối không?
~~~java
String sql = """
    SELECT id, name
    FROM users
    WHERE status = 'ACTIVE'
    """;
~~~`,
  options: [
    `3 dòng, có newline cuối`,
    `3 dòng, không có newline cuối`,
    `4 dòng, có newline cuối`,
    `2 dòng, không có newline cuối`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Text block ({{""" ... """}}) giữ newline của từng dòng nội dung. Quy tắc incidental indentation: compiler đo indentation nhỏ nhất của các dòng nội dung VÀ dòng đóng {{"""}}, cắt bỏ bấy nhiêu. Dòng đóng {{"""}} nằm trên dòng riêng → ngay trước nó có newline, và newline đó **được tính vào chuỗi**.
 
### Cái gì → vì sao cần → hoạt động thế nào
1. Sau {{"""}} mở: chỉ được có whitespace rồi xuống dòng; newline đó **không** vào chuỗi.
2. Incidental indentation: lấy min indent của mọi dòng nội dung + dòng đóng {{"""}}, cắt bấy nhiêu ở đầu mỗi dòng.
3. Mỗi dòng nội dung giữ newline của nó → dòng cuối cũng có newline trước {{"""}} đóng.
 
### Ví dụ cụ thể
~~~java
String s = """
    line1
    line2
    """;
System.out.println(s.lines().count()); // 2 (hai dòng nội dung)
System.out.println(s.endsWith("\n"));  // true (có newline cuối)
~~~
 
### Lỗi hay gặp
- Tưởng text block không có newline cuối → so sánh chuỗi thất bại.
- Quên incidental indentation: đặt {{"""}} đóng lệch sẽ làm indent không đều, gây lỗi hoặc kết quả không mong muốn.
 
### Trả lời phỏng vấn thế nào
"Text block giữ newline từng dòng, kể cả newline trước {{"""}} đóng. Incidental indentation cắt bớt khoảng trống đầu dòng theo min indent. Tôi dùng {{stripTrailing()}} khi không muốn newline thừa, và {{formatted()}} cho template."
 
> Senior tip: text block rất hợp JSON/SQL trong test; dùng {{stripIndent}}/{{translateEscapes}} khi cần.`
},

{ id: 'qz-modern-034', topic: 'modern', level: 'senior', multi: true,
  q: `Virtual thread (Java 21) phù hợp nhất cho workload nào? (Chọn 2)`,
  options: [
    `I/O-bound: nhiều task chờ network/DB/file`,
    `CPU-bound: mã hoá, nén dữ liệu`,
    `Task cần thread pool cố định`,
    `Muốn giới hạn số truy cập đồng thời tới DB, dùng Semaphore hoặc connection pool thay vì giới hạn thread`,
    `ThreadLocal bị cấm dùng trong virtual thread`
  ],
  answer: [0, 3],
  explain: `**Tóm tắt:** Virtual thread rất rẻ (stack trên heap, chỉ lớn theo nhu cầu), tạo/huỷ gần như không tốn gì. Phù hợp I/O-bound: unmount khi chờ I/O, carrier thread chạy việc khác. Không pool virtual thread; giới hạn đồng thời bằng Semaphore/connection pool. CPU-bound vẫn bị giới hạn số core.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Virtual thread**: thread do JVM quản lý, không gắn 1-1 với OS thread. Chờ I/O → unmount khỏi carrier (platform thread) → carrier phục vụ virtual thread khác.
- **Không pool**: pool sinh ra để tiết kiệm thread đắt; virtual thread rẻ nên không cần pool. {{Executors.newVirtualThreadPerTaskExecutor()}} tạo mới cho mỗi task.
- **Giới hạn tài nguyên**: không giới hạn thread nữa → phải giới hạn tại tài nguyên (DB pool, Semaphore, rate limiter).
- **CPU-bound**: virtual thread không thêm CPU core; tính toán nặng vẫn cần platform thread pool cỡ bằng số core.
 
### Ví dụ cụ thể
~~~java
// ĐÚNG: I/O-bound, không pool, giới hạn bằng Semaphore
var executor = Executors.newVirtualThreadPerTaskExecutor();
Semaphore dbLimit = new Semaphore(20); // HikariCP maxPoolSize=20
for (Request req : requests) {
    executor.submit(() -> {
        dbLimit.acquire();
        try { return jdbc.query(req.sql()); }
        finally { dbLimit.release(); }
    });
}
~~~
 
### Lỗi hay gặp
- Tạo pool virtual thread cố định (ví dụ 100) → biến virtual thread thành thread đắt, mất lợi ích.
- Dùng ThreadLocal cache nặng trên virtual thread → hàng nghìn thread × object nặng = OOM.
- Chạy CPU-bound trên virtual thread tin rằng "nhanh hơn" → không đúng.
 
### Trả lời phỏng vấn thế nào
"Virtual thread cho I/O-bound, không pool, giới hạn bằng Semaphore/connection pool. CPU-bound dùng platform thread pool. ThreadLocal tốn bộ nhớ trên hàng triệu virtual thread; JDK 25 có ScopedValue thay thế."
 
> Senior tip: trên JDK 21-23, kiểm tra pinning (synchronized quanh I/O) bằng JFR {{jdk.VirtualThreadPinned}} trước khi rollout.`
},

{ id: 'qz-modern-035', topic: 'modern', level: 'senior',
  q: `Stream pipeline sau in ra gì?
~~~java
List<Integer> nums = List.of(1, 2, 3, 4, 5);
int result = nums.stream()
    .peek(n -> System.out.print("p:" + n + " "))
    .filter(n -> n > 2)
    .map(n -> n * 10)
    .findFirst()
    .orElse(-1);
System.out.println("r:" + result);
~~~`,
  options: [
    `p:1 p:2 p:3 p:4 p:5 r:30`,
    `p:1 p:2 p:3 r:30`,
    `p:1 p:2 p:3 p:4 r:40`,
    `r:30 (peek không chạy vì short-circuit)`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Stream là **lazy** và xử lý **từng phần tử đi hết pipeline** (vertical), không phải xong từng bước cho cả danh sách (horizontal). {{findFirst}} là short-circuiting terminal operation: dừng ngay khi có phần tử đầu tiên thỏa mãn.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Vertical execution**: phần tử 1 đi hết pipeline → phần tử 2 đi hết pipeline → ...
- **Short-circuit**: {{findFirst}}, {{anyMatch}}, {{limit}}... dừng sớm khi đã có kết quả, không kéo phần tử còn lại.
- {{peek}} chạy khi phần tử đi qua; nếu short-circuit dừng trước, các phần tử sau không bao giờ tới peek.
 
### Bấm từng bước
~~~text
1 → peek in "p:1 " → filter false (1>2) → bỏ
2 → peek in "p:2 " → filter false → bỏ
3 → peek in "p:3 " → filter true → map 30 → findFirst có kết quả → DỪNG
4, 5: không bao giờ được kéo ra
r:30
~~~
 
### Lỗi hay gặp
- Đặt side effect quan trọng (ghi log audit, cập nhật state) trong {{peek}}/{{map}}: số lần chạy phụ thuộc short-circuit.
- {{List.of(1,2,3).stream().peek(log::info).count()}} trên Java 9+ không in gì vì count tính thẳng từ size.
 
### Trả lời phỏng vấn thế nào
"Stream lazy + vertical execution. findFirst dừng sớm nên peek chỉ in 1,2,3. Tôi không bao giờ để logic nghiệp vụ quan trọng trong peek/map vì có thể không chạy khi short-circuit."
 
> Senior tip: {{count()}} trên nguồn biết size (List, array) từ Java 9 không kéo phần tử → peek không chạy.`
},

{ id: 'qz-modern-036', topic: 'modern', level: 'senior', multi: true,
  q: `Cần gom {{List<Order>>}} theo {{customer}} thành {{Map<String, Long>}} đếm số đơn mỗi khách. Code nào đúng và hiệu quả? (Chọn 2)`,
  options: [
    `orders.stream().collect(Collectors.groupingBy(Order::customer, Collectors.counting()))`,
    `orders.stream().collect(Collectors.toMap(Order::customer, o -> 1L, Long::sum))`,
    `orders.stream().collect(Collectors.groupingBy(Order::customer, TreeMap::new, Collectors.counting()))`,
    `orders.parallelStream().collect(Collectors.groupingByConcurrent(Order::customer, Collectors.counting()))`,
    `orders.stream().collect(Collectors.toMap(Order::customer, o -> 1L, (a,b) -> a+b))`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{groupingBy}} có overload 3 tham số: classifier, mapFactory, downstream collector. Downstream {{counting()}} trả {{Long}} trực tiếp, tránh tạo List trung gian. {{TreeMap::new}} cho key sắp xếp. {{toMap}} không có downstream nên phải tự merge, dễ sai khi key trùng.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **groupingBy(classifier, mapFactory, downstream)**: phân chia stream theo classifier, mỗi nhóm dùng downstream collector gom kết quả. mapFactory cho phép chọn loại Map kết quả ({{HashMap}}, {{TreeMap}}, {{LinkedHashMap}}...).
- **counting()**: downstream collector đếm số phần tử, trả {{Long}}. Hiệu quả hơn {{toList()}} rồi {{size()}} vì không tạo List trung gian.
- **toMap(keyMapper, valueMapper, mergeFunction)**: cần merge function khi key trùng; {{groupingBy}} được thiết kế cho việc này.
 
### Ví dụ cụ thể
~~~java
// ĐÚNG: counting() downstream, key sắp xếp
Map<String, Long> counts = orders.stream().collect(
    Collectors.groupingBy(Order::customer, TreeMap::new, Collectors.counting()));

// ĐÚNG NHƯNG KHÔNG SẮP XẾP KEY
Map<String, Long> counts2 = orders.stream().collect(
    Collectors.groupingBy(Order::customer, Collectors.counting()));

// SAI: toMap cần merge function, dễ nhầm value
Map<String, Long> wrong = orders.stream().collect(
    Collectors.toMap(Order::customer, o -> 1L, Long::sum)); // OK nhưng không sắp xếp
~~~
 
### Lỗi hay gặp
- Dùng {{toMap}} không có merge function khi key có thể trùng → {{IllegalStateException: Duplicate key}}.
- Dùng {{groupingBy}} mặc định ({{toList()}} downstream) rồi {{mapValues(List::size)}} → tạo List rác cho GC.
- {{groupingByConcurrent}} cho stream tuần tự là thừa, chỉ dùng cho parallel stream.
 
### Trả lời phỏng vấn thế nào
"Tôi dùng groupingBy với downstream counting() để đếm trực tiếp, không tạo List trung gian. Nếu cần key sắp xếp, thêm TreeMap::new. toMap chỉ dùng khi value không cần gom nhóm."
 
> Senior tip: downstream collector là chỗ tối ưu bộ nhớ: counting(), summingLong, mapping(..., toSet()), maxBy... tránh List trung gian.`
},

{ id: 'qz-modern-037', topic: 'modern', level: 'senior',
  q: `Sequenced Collections (Java 21, JEP 431) thêm method nào vào {{List}}, {{Deque}}, {{LinkedHashSet}}?`,
  options: [
    `getFirst(), getLast(), addFirst(), addLast(), removeFirst(), removeLast(), reversed()`,
    `sort(), shuffle(), parallelStream()`,
    `stream(), collect(), forEach()`,
    `of(), copyOf(), toArray()`
  ],
  answer: 0,
  explain: `**Tóm tắt:** JEP 431 (Java 21) đưa các method thống nhất cho collection có thứ tự (sequenced): {{getFirst}}, {{getLast}}, {{addFirst}}, {{addLast}}, {{removeFirst}}, {{removeLast}}, {{reversed}}. {{reversed()}} trả về **view** đảo ngược, ghi xuyên xuống collection gốc nếu gốc sửa được.
 
### Cái gì → vì sao cần → hoạt động thế nào
- Trước Java 21, mỗi loại collection có cách khác: {{list.get(list.size()-1)}}, {{deque.peekLast()}}, {{linkedHashMap.entrySet().iterator().next()}}... Gây nhầm lẫn và code không portable.
- Interface mới {{SequencedCollection}}, {{SequencedSet}}, {{SequencedMap}} định nghĩa các method chung.
- {{reversed()}} là view: thay đổi qua view ảnh hưởng collection gốc (ngược lại thì cũng đúng).
 
### Ví dụ cụ thể
~~~java
List<String> list = new ArrayList<>(List.of("a", "b", "c"));
list.addFirst("z");      // ["z", "a", "b", "c"]
list.addLast("y");       // ["z", "a", "b", "c", "y"]
var rev = list.reversed(); // view: ["y", "c", "b", "a", "z"]
rev.addFirst("x");       // list thành ["z", "a", "b", "c", "y", "x"]
~~~
 
### Lỗi hay gặp
- Class tự implement {{List}} có sẵn method {{getFirst()}} khác kiểu trả về → không biên dịch được khi nâng lên Java 21.
- {{reversed()}} trên collection bất biến ({{List.of}}) ném {{UnsupportedOperationException}} khi add/remove.
- View đảo ngược dùng chung với collection gốc → race condition nếu không đồng bộ.
 
### Trả lời phỏng vấn thế nào
"Java 21 chuẩn hóa first/last/add/remove/reversed cho tất cả sequenced collection. Tôi dùng {{list.getFirst()}} thay {{list.get(0)}}, {{deque.getLast()}} thay {{deque.peekLast()}}. Khi nâng cấp, kiểm tra class custom implement List có xung đột tên method không."
 
> Senior tip: {{reversed()}} trả về view, không phải copy. Sửa view = sửa gốc.`
},

{ id: 'qz-modern-038', topic: 'modern', level: 'senior', multi: true,
  q: `Optional chain: {{Optional.ofNullable(getName()).map(String::trim).filter(s -> !s.isBlank()).orElse("Guest")}}. Nếu {{getName()}} trả về {{null}}, kết quả là gì? (Chọn 2)`,
  options: [
    `Ném NullPointerException ở ofNullable`,
    `Ném NullPointerException ở map`,
    `Trả về "Guest"`,
    `Trả về Optional rỗng`,
    `map không được gọi`
  ],
  answer: [2, 4],
  explain: `**Tóm tắt:** {{Optional.ofNullable(null)}} tạo {{Optional.empty()}}. Trên Optional rỗng, {{map}}, {{filter}}, {{flatMap}} là **no-op** (không gọi hàm bên trong) và trả về Optional rỗng. {{orElse("Guest")}} trả về giá trị mặc định khi rỗng.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **ofNullable**: bọc giá trị có thể null → Optional có giá trị hoặc Optional.empty().
- **Short-circuit trên Optional rỗng**: {{map}}/{{filter}}/{{ifPresent}}... trên Optional rỗng không thực thi lambda, chỉ trả Optional.empty() mới. Đây là "lazy" theo nghĩa pipeline.
- **orElse**: chỉ chạy khi Optional rỗng, trả về giá trị mặc định.
 
### Ví dụ cụ thể
~~~java
String name = Optional.ofNullable(getName())      // null -> Optional.empty()
    .map(String::trim)                            // không chạy, trả empty()
    .filter(s -> !s.isBlank())                    // không chạy, trả empty()
    .orElse("Guest");                             // rỗng -> "Guest"
~~~
 
### Lỗi hay gặp
- {{Optional.of(null)}} ném NPE ngay tại tạo Optional (khác với ofNullable).
- Tưởng {{map}} trên Optional rỗng ném NPE → thực ra an toàn, không chạy lambda.
- {{orElse(expensive())}} luôn tính expensive() (eager); nên dùng {{orElseGet(() -> expensive())}} (lazy).
 
### Trả lời phỏng vấn thế nào
"Optional.ofNullable(null) tạo empty. map/filter trên empty là no-op. orElse trả default. Tôi dùng chuỗi này cho giá trị có thể null từ DB/HTTP param: an toàn, ngắn gọn, không NPE."
 
> Senior tip: tránh Optional làm field/tham số; dùng cho return type. {{orElseGet}} lazy hơn {{orElse}} khi default tốn kém.`
},

{ id: 'qz-modern-039', topic: 'modern', level: 'senior',
  q: `Record {{Money(String currency, long amount)}} chứa component {{List<String> tags}}. Hai instance {{Money("USD", 100, List.of("a"))}} và {{Money("USD", 100, List.of("a"))}} bằng nhau không?`,
  options: [
    `Có, vì List.of trả về list immutable và equals so sánh nội dung`,
    `Không, vì record so sánh tham chiếu list`,
    `Chỉ bằng nhau nếu cùng instance list`,
    `Lỗi runtime vì list không serializable`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Record equals/hashCode delegate sang equals/hashCode của từng component. {{List.of}} trả về list immutable có equals so sánh **nội dung** (element-wise). Hai record cùng component values (kể cả list cùng nội dung) → equals true.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Record equals**: tự sinh so sánh từng component bằng {{Objects.equals}}. Với component là List → gọi List.equals (so sánh size và từng element).
- **List.of**: immutable list, equals so sánh nội dung ({{a.equals(b)}} cho từng element).
- **Shallow immutability**: record đảm bảo reference component không đổi, nhưng object component trỏ tới có thể mutable. Nếu component mutable ({{ArrayList}}) thì equals/hashCode không ổn định.
 
### Ví dụ cụ thể
~~~java
record TaggedMoney(String currency, long amount, List<String> tags) {}
var m1 = new TaggedMoney("USD", 100, List.of("a", "b"));
var m2 = new TaggedMoney("USD", 100, List.of("a", "b"));
System.out.println(m1.equals(m2)); // true - List.of equals so sánh nội dung

// NHƯNG nếu dùng ArrayList:
var m3 = new TaggedMoney("USD", 100, new ArrayList<>(List.of("a")));
var m4 = new TaggedMoney("USD", 100, new ArrayList<>(List.of("a")));
System.out.println(m3.equals(m4)); // false - ArrayList equals so sánh THAM CHIẾU
~~~
 
### Lỗi hay gặp
- Dùng {{ArrayList}} hoặc object mutable làm component → hashCode/equals không ổn định khi object bị sửa.
- Tự ghi đè equals/hashCode trên record (dễ sai contract).
- Quên defensive copy trong compact constructor:
~~~java
TaggedMoney { tags = List.copyOf(tags); }
~~~

### Trả lời phỏng vấn thế nào
"Record equals delegate sang component equals. List.of immutable so sánh nội dung → record bằng nhau. Nhưng ArrayList so sánh tham chiếu → record khác nhau. Tôi luôn dùng List.copyOf hoặc immutable collection cho component record."

> Senior tip: compact constructor dùng code block trên đảm bảo component immutable an toàn cho equals/hashCode.`
},

{ id: 'qz-modern-040', topic: 'modern', level: 'senior', multi: true,
  q: `Stream {{Collectors.toMap}} với merge function {{(a,b) -> a}} (giữ giá trị cũ). Input: {{Stream.of("a", "b", "a")}} mapping {{s -> s.length()}}. Kết quả map có gì? (Chọn 2)`,
  options: [
    `{{a=1, b=1}}`,
    `{{a=1, b=1, a=1}} -- duplicate key`,
    `{{a=1, b=1}} nhưng thứ tự không xác định`,
    `Ném IllegalStateException`,
    `Merge function chỉ chạy cho key trùng`
  ],
  answer: [0, 4],
  explain: `**Tóm tắt:** {{toMap(keyMapper, valueMapper, mergeFunction)}} với merge function {{(a,b) -> a}} giữ giá trị **đầu tiên** gặp cho mỗi key. Stream xử lý tuần tự: "a"→1 (key "a" lần 1), "b"→1 (key "b"), "a"→1 (key "a" lần 2, merge function chọn giá trị cũ = 1). Kết quả: {{a=1, b=1}}.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Merge function**: {{(oldValue, newValue) -> result}}. Được gọi **chỉ khi key trùng**. Tham số đầu là giá trị đã có, tham số hai là giá trị mới.
- **Giữ cũ**: {{(a,b) -> a}} hoặc {{(old, nw) -> old}}.
- **Giữ mới**: {{(a,b) -> b}}.
- **Cộng dồn**: {{(a,b) -> a + b}} (cần type hỗ trợ +).
 
### Ví dụ cụ thể
~~~java
Stream.of("a", "b", "a")
    .collect(Collectors.toMap(
        Function.identity(),      // key = string
        s -> s.length(),          // value = length
        (old, nw) -> old          // merge: giữ giá trị cũ
    )); // {a=1, b=1}

// Nếu giữ mới: (old, nw) -> nw -> {a=1, b=1} (cũng 1 vì length giống nhau)
// Nếu cộng dồn: (old, nw) -> old + nw -> {a=2, b=1}
~~~
 
### Lỗi hay gặp
- Nhầm thứ tự tham số merge function: {{(a,b)}} với {{a}} là giá trị **đã có**, {{b}} là giá trị **mới**.
- Quên merge function khi key có thể trùng → IllegalStateException.
- Dùng toMap cho gom nhóm phức tạp → nên dùng groupingBy.
 
### Trả lời phỏng vấn thế nào
"toMap merge function nhận (giá trị cũ, giá trị mới). (a,b)->a giữ lần đầu, (a,b)->b giữ lần sau. Tôi luôn nhớ: a là existing, b là incoming. Khi cần gom nhóm phức tạp dùng groupingBy."
 
> Senior tip: merge function KHÔNG chạy cho key lần đầu tiên; chỉ chạy từ lần trùng thứ 2 trở đi.`
},

{ id: 'qz-modern-041', topic: 'modern', level: 'mid',
  q: `Pattern matching cho switch (Java 21) cho phép guard pattern {{when}}. Đoạn code sau in ra gì?
~~~java
Object obj = 150;
String r = switch (obj) {
    case Integer i when i > 100 -> "big";
    case Integer i -> "int";
    case String s -> "str:" + s.length();
    default -> "other";
};
System.out.println(r);
~~~`,
  options: [
    `big`,
    `int`,
    `str:3`,
    `other`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Guarded pattern ({{case Type var when condition}}) trong switch expression (Java 21) cho phép lọc thêm sau khi khớp type. Các case được thử **từ trên xuống**; {{Integer i when i > 100}} khớp với 150 → "big".
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Pattern matching cho switch**: mở rộng switch để dùng type pattern, record pattern, guarded pattern.
- **Guarded pattern**: {{case T v when booleanExpr}} — chỉ khớp khi type pattern khớp VÀ booleanExpr true.
- **Thứ tự case**: quan trọng! Case cụ thể/guard phải đứng trước case tổng quát cùng type; ngược lại case tổng quát sẽ "bắt" tất cả (dominated case → lỗi biên dịch).
 
### Ví dụ cụ thể
~~~java
String classify(Number n) {
    return switch (n) {
        case Integer i when i > 100 -> "big int";
        case Integer i -> "int";
        case Double d when d > 1e6 -> "huge double";
        case Double d -> "double";
        default -> "other";
    };
}
~~~
 
### Lỗi hay gặp
- Đổi chỗ {{case Integer i}} lên trước {{case Integer i when i > 100}} → lỗi biên dịch "dominated by preceding case".
- Guard pattern dùng {{||}} hoặc logic phức tạp khiến compiler không tối ưu được.
- Quên {{default}} khi selector không phải sealed type ({{Object}}, {{Number}}) → lỗi exhaustiveness.
 
### Trả lời phỏng vấn thế nào
"Guarded pattern cho phép lọc chi tiết trong switch. Thứ tự case quan trọng: case có guard đứng trước case không guard cùng type. Selector không sealed thì bắt buộc có default."
 
> Senior tip: switch exhaustive trên sealed type không cần default — thêm subtype mới sẽ báo lỗi compile ngay chỗ switch, rất an toàn khi maintain.`
},

{ id: 'qz-modern-042', topic: 'modern', level: 'senior', multi: true,
  q: `Virtual thread (JDK 21) gọi code có {{synchronized}} block bao quanh I/O. Cách nào KHÔNG gây pinning? (Chọn 2)`,
  options: [
    `Thay {{synchronized}} bằng {{ReentrantLock}}`,
    `Dùng {{Thread.sleep()}} thay vì I/O blocking`,
    `Nâng cấp lên JDK 24+ (JEP 491)`,
    `Bọc I/O trong {{CompletableFuture.supplyAsync()}}`,
    `Giảm số carrier thread bằng {{-Djdk.virtualThreadScheduler.parallelism}}`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Pinning (JDK 21-23): virtual thread giữ {{synchronized}} monitor → không unmount được khi chặn I/O → carrier thread bị ghim. Cách tránh: (1) thay {{synchronized}} bằng {{ReentrantLock}} (AQS-based, không dùng monitor), (2) lên JDK 24+ (JEP 491 cho unmount trong synchronized).
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Pinning**: virtual thread không unmount khi đang giữ monitor {{synchronized}} hoặc native frame. Carrier bị chiếm suốt I/O.
- **ReentrantLock**: dùng AQS state + queue, không phải monitor → virtual thread unmount bình thường khi {{lock()}} chờ hoặc I/O trong critical section.
- **JEP 491 (JDK 24)**: cho phép virtual thread unmount khi giữ monitor {{synchronized}} (trừ native/foreign function).
 
### Ví dụ cụ thể
~~~java
// JDK 21: PINNED
synchronized (lock) { result = jdbc.query(sql); }

// SỬA 1: ReentrantLock (JDK 21+)
lock.lock();
try { result = jdbc.query(sql); }
finally { lock.unlock(); }

// SỬA 2: JDK 24+ - synchronized OK
synchronized (lock) { result = jdbc.query(sql); } // không pin nữa
~~~
 
### Lỗi hay gặp
- Tin rằng {{Thread.sleep}} trong synchronized không pin (sleep unmount được, nhưng JDBC/socket read mới là vấn đề).
- {{CompletableFuture.supplyAsync}} dùng commonPool (platform thread) → không giải quyết pinning của virtual thread.
- Giảm carrier thread làm tình hình tệ hơn (ít thread hơn để bị pin).
 
### Trả lời phỏng vấn thế nào
"JDK 21-23: synchronized quanh I/O gây pinning. Tôi dùng ReentrantLock hoặc lên JDK 24+. Luôn đo JFR {{jdk.VirtualThreadPinned}} để phát hiện pinning trước deploy."
 
> Senior tip: thư viện/driver cũ dùng synchronized quanh I/O là nguồn pinning phổ biến. Kiểm tra driver JDBC, Netty, HTTP client phiên bản mới.`
},

{ id: 'qz-modern-043', topic: 'modern', level: 'mid',
  q: `Text block (Java 15) sau cho kết quả gì?
~~~java
String s = """
    line1
    line2
    """;
System.out.println(s.lines().count() + " " + s.endsWith("\n"));
~~~`,
  options: [
    `2 true`,
    `2 false`,
    `3 true`,
    `1 true`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Text block có 2 dòng nội dung ({{lines()}} đếm theo newline). Dòng đóng {{"""}} nằm trên dòng riêng → ngay trước nó có newline, và newline đó **được tính vào chuỗi** → {{endsWith("\n")}} là {{true}}.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **lines()**: tách chuỗi theo line terminator ({{ \n, \r, \r\n }}), trả stream các dòng. Text block 2 dòng nội dung → count = 2.
- **Trailing newline**: text block luôn có newline trước {{"""}} đóng (trừ khi dùng escape {{\\}} ở cuối dòng cuối). Đây là thiết kế để dễ nối chuỗi và generate code.
- **Incidental indentation**: compiler cắt indent nhỏ nhất của tất cả dòng nội dung + dòng đóng {{"""}}.
 
### Ví dụ cụ thể
~~~java
String a = """
    hello
    world
    """; // "hello\nworld\n" -> lines=2, endsWith \n=true

String b = """
    hello\
    world"""; // escape newline -> "helloworld" -> lines=1, endsWith \n=false
~~~
 
### Lỗi hay gặp
- So sánh text block với chuỗi literal không có newline cuối → equals false.
- Quên {{stripTrailing()}} khi không muốn newline thừa.
- Dùng {{lines().toList()}} thay vì {{split("\n")}} để tách dòng đúng chuẩn.
 
### Trả lời phỏng vấn thế nào
"Text block giữ newline từng dòng, kể cả newline trước {{"""}} đóng. lines() đếm 2 dòng. Tôi dùng stripTrailing() khi không muốn newline cuối, formatted() cho template."
 
> Senior tip: text block rất hợp JSON/SQL trong test; dùng stripIndent/translateEscapes khi cần.`
},

{ id: 'qz-modern-044', topic: 'modern', level: 'senior', multi: true,
  q: `Optional chain: {{Optional.ofNullable(null).map(s -> s.toUpperCase()).orElse("DEFAULT")}}. Phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Không ném NullPointerException`,
    `map được gọi với null`,
    `Kết quả là "DEFAULT"`,
    `Ném NullPointerException ở map`,
    `Kết quả là Optional rỗng`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{Optional.ofNullable(null)}} tạo {{Optional.empty()}}. Trên Optional rỗng, {{map}} là **no-op** (không gọi lambda, không ném NPE) và trả Optional rỗng. {{orElse("DEFAULT")}} trả về giá trị mặc định khi rỗng.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **ofNullable**: null → Optional.empty().
- **map trên empty**: short-circuit, không thực thi mapper, trả empty(). Điểm mạnh: chuỗi {{map}}/{{filter}} an toàn tuyệt đối với null input.
- **orElse**: chỉ chạy khi Optional rỗng, trả giá trị mặc định.
 
### Ví dụ cụ thể
~~~java
String result = Optional.ofNullable(null)
    .map(String::toUpperCase)   // không chạy, trả empty()
    .orElse("DEFAULT");         // "DEFAULT"
    
// So sánh: Optional.of(null) -> NPE ngay tại of()
Optional.of(null).map(...); // NullPointerException tại of()
~~~
 
### Lỗi hay gặp
- {{Optional.of(null)}} ném NPE ngay (khác ofNullable).
- Tưởng {{map}} trên empty ném NPE → thực ra an toàn, không chạy lambda.
- {{orElse(expensive())}} luôn tính expensive() (eager); dùng {{orElseGet(() -> expensive())}} cho lazy.
 
### Trả lời phỏng vấn thế nào
"ofNullable(null) -> empty. map/filter trên empty là no-op. orElse trả default. Tôi dùng chuỗi này cho giá trị có thể null từ DB/HTTP: an toàn, không NPE, code ngắn gọn."
 
> Senior tip: tránh Optional làm field/tham số; dùng cho return type. orElseGet lazy hơn orElse khi default tốn kém.`
},

{ id: 'qz-modern-045', topic: 'modern', level: 'mid',
  q: `Switch expression trên sealed type {{Result}} permits {{Success}}, {{Failure}}. Code nào exhaustive mà không cần default?`,
  options: [
    `switch (r) { case Success s -> ...; case Failure f -> ...; }`,
    `switch (r) { case Success s -> ...; case Result r -> ...; }`,
    `switch (r) { case null -> ...; case Success s -> ...; }`,
    `switch (r) { case Success s -> ...; }`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Pattern matching cho switch (Java 21) kết hợp sealed type cho phép compiler kiểm tra exhaustiveness tại compile-time. Nếu switch cover hết tất cả subtype trong {{permits}} thì không cần {{default}}. Thiếu subtype nào → lỗi biên dịch "the switch expression does not cover all possible input values".
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Sealed type**: tập subtype hữu hạn, cố định tại compile-time.
- **Pattern switch**: mỗi {{case}} là pattern. Compiler kiểm tra union của các pattern có bao phủ hết sealed type không.
- **Exhaustive**: cover hết subtype → không cần {{default}}. Lợi ích: thêm subtype mới vào sealed type sẽ làm switch cũ không biên dịch được, ép developer cập nhật.
 
### Ví dụ cụ thể
~~~java
sealed interface Result permits Success, Failure {}
record Success(String data) implements Result {}
record Failure(Exception ex) implements Result {}

String handle(Result r) {
    return switch (r) {
        case Success s -> "OK: " + s.data();
        case Failure f -> "ERR: " + f.ex().getMessage();
    };
}
~~~
 
### Lỗi hay gặp
- Dùng {{default}} thay vì liệt kê hết subtype → mất exhaustiveness check.
- Guard pattern ({{case Success s when ...}}) không tính vào exhaustiveness nếu không có case không guard cho cùng type.
- Selector type không phải sealed ({{Object}}, {{Result}} interface không sealed) → bắt buộc default.
 
### Trả lời phỏng vấn thế nào
"Sealed type + pattern switch cho exhaustiveness check compile-time. Tôi cover hết subtype, không dùng default, để thêm subtype mới báo lỗi ngay. Compiler giúp maintain API an toàn."
 
> Senior tip: sealed hierarchy public qua module là cam kết API; thêm subtype là breaking change. Consumer dùng switch exhaustive sẽ không biên dịch được cho đến khi cập nhật.`
},

{ id: 'qz-modern-046', topic: 'modern', level: 'senior', multi: true,
  q: `Record {{Point(int x, int y)}} dùng làm key {{HashMap}}. Hai instance {{Point(1, 2)}} và {{Point(1, 2)}} có bằng nhau theo equals/hashCode không? (Chọn 2)`,
  options: [
    `Có, record tự sinh equals/hashCode so sánh tất cả component`,
    `Không, record là reference type nên equals so sánh tham chiếu`,
    `Chỉ bằng nhau nếu cùng instance (==)`,
    `Lỗi biên dịch vì record không implement equals/hashCode`,
    `equals trả về true, hashCode giống nhau`
  ],
  answer: [0, 4],
  explain: `**Tóm tắt:** Record (Java 16) tự động sinh {{equals}}, {{hashCode}}, {{toString}} dựa trên **giá trị tất cả component**. Hai record cùng component values → equals true, hashCode giống nhau. HashMap dùng equals/hashCode → hoạt động đúng.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Record component**: mỗi trường declaration thành private final field + accessor + tham gia equals/hashCode/toString tự động.
- **Value-based equality**: record được thiết kế làm transparent carrier cho dữ liệu bất biến; equals/hashCode theo component values, không phải identity.
- **HashMap contract**: key cần equals/hashCode consistent → record thỏa mãn tự động.
 
### Ví dụ cụ thể
~~~java
record Point(int x, int y) {}
Map<Point, String> map = new HashMap<>();
map.put(new Point(1, 2), "A");
System.out.println(map.get(new Point(1, 2))); // "A" - tìm thấy!
System.out.println(map.get(new Point(2, 1))); // null - giá trị khác
~~~
 
### Lỗi hay gặp
- Component mutable ({{List}}, array) trong record → equals/hashCode delegate sang object mutable, không ổn định khi object bị sửa. Dùng immutable component hoặc defensive copy.
- Tự ghi đè equals/hashCode trên record (có thể nhưng dễ sai contract).
 
### Trả lời phỏng vấn thế nào
"Record tự sinh equals/hashCode theo component, rất tiện làm key HashMap/Set. Nhưng chỉ bất biến nông: component mutable (List, array) vẫn bị sửa từ ngoài. Tôi dùng component immutable hoặc defensive copy trong compact constructor."

> Senior tip: record phù hợp DTO/value object. Compact constructor dùng code block dưới để normalize:
~~~java
Point { x = Math.max(0, x); y = Math.max(0, y); }
~~~`
},

{ id: 'qz-modern-047', topic: 'modern', level: 'senior',
  q: `Stream API bẫy: {{List.of(1,2,3).stream().peek(System.out::print).count()}} trên Java 17 in ra gì?`,
  options: [
    `123`,
    `Không in gì (count không kéo phần tử)`,
    `In 123 rồi in count`,
    `Lỗi biên dịch`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Từ Java 9, {{count()}} trên nguồn biết size (List, array, range) được tối ưu: tính thẳng từ size **không kéo phần tử** qua pipeline. Do đó {{peek}} không bao giờ chạy, không in gì.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Short-circuit/optimization**: {{count()}} là terminal operation nhưng nếu source {{SIZED}} (biết size trước), JVM trả về size ngay lập tức.
- **Vertical execution** vẫn đúng, nhưng {{count()}} là ngoại lệ: nó không cần xử lý từng phần tử.
- {{peek}} chỉ chạy khi phần tử đi qua pipeline; nếu không kéo phần tử thì peek không chạy.
 
### Ví dụ cụ thể
~~~java
// Java 17:
List.of(1,2,3).stream().peek(System.out::print).count(); // không in gì, trả 3

// Ép kéo phần tử:
List.of(1,2,3).stream().peek(System.out::print).collect(Collectors.toList()); // in 123
~~~
 
### Lỗi hay gặp
- Dùng {{peek}} để log/audit trong production: có thể không chạy khi terminal op là {{count}}, {{findFirst}} trên nguồn sized, v.v.
- Tưởng stream luôn xử lý từng phần tử cho mọi terminal op.
 
### Trả lời phỏng vấn thế nào
"count() trên List/array từ Java 9 không kéo phần tử → peek không chạy. Tôi không bao giờ để logic quan trọng trong peek/map. Để log mọi phần tử, dùng collect(toList()) hoặc forEach."
 
> Senior tip: các terminal op không kéo phần tử: count() trên SIZED, findFirst() trên empty, anyMatch(false) v.v.`
},

{ id: 'qz-modern-048', topic: 'modern', level: 'senior', multi: true,
  q: `Collectors.toMap với key trùng và không có merge function. Code nào an toàn? (Chọn 2)`,
  options: [
    `stream.collect(Collectors.toMap(Function.identity(), v -> v, (a,b) -> a))`,
    `stream.collect(Collectors.toMap(Function.identity(), v -> v))`,
    `stream.collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))`,
    `stream.collect(Collectors.toMap(k -> k, v -> v, (a,b) -> b, TreeMap::new))`,
    `stream.collect(Collectors.toMap(k -> k, v -> v, (a,b) -> a + b))`
  ],
  answer: [0, 3],
  explain: `**Tóm tắt:** {{toMap}} yêu cầu merge function (tham số 3) khi key có thể trùng, nếu không ném {{IllegalStateException: Duplicate key}}. Merge function nhận (oldValue, newValue) và trả về giá trị muốn giữ. Có thể thêm mapFactory (tham số 4) để chọn loại Map.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **toMap(keyMapper, valueMapper, mergeFunction, mapFactory)**: 4 tham số. mergeFunction bắt buộc khi key trùng. mapFactory cho phép {{TreeMap::new}}, {{LinkedHashMap::new}}...
- **groupingBy**: thiết kế cho gom nhóm key trùng, downstream collector xử lý giá trị ({{counting}}, {{summingLong}}, {{toList}}...).
- Merge function thường dùng: {{(a,b) -> a}} (giữ cũ), {{(a,b) -> b}} (giữ mới), {{(a,b) -> a+b}} (cộng dồn).
 
### Ví dụ cụ thể
~~~java
List<String> items = List.of("a", "b", "a", "c");
// An toàn: merge function giữ giá trị đầu
Map<String, Integer> m1 = items.stream()
    .collect(Collectors.toMap(Function.identity(), s -> 1, (a,b) -> a));
// An toàn: TreeMap + merge function
Map<String, Integer> m2 = items.stream()
    .collect(Collectors.toMap(Function.identity(), s -> 1, (a,b) -> b, TreeMap::new));

// NGUY HIỂM: không có merge function, trùng key → IllegalStateException
Map<String, Integer> boom = items.stream()
    .collect(Collectors.toMap(Function.identity(), s -> 1));
~~~
 
### Lỗi hay gặp
- Quên merge function khi dữ liệu thực tế có thể trùng key → crash production.
- Dùng {{groupingBy}} khi chỉ cần unique key (overhead tạo List/group).
- Merge function {{(a,b) -> a + b}} với String nối chuỗi có thể gây OOM nếu value lớn.
 
### Trả lời phỏng vấn thế nào
"toMap bắt buộc merge function khi key có thể trùng. Tôi dùng (a,b)->a (giữ cũ) hoặc (a,b)->b (giữ mới). Nếu cần gom nhóm phức tạp thì groupingBy với downstream collector. TreeMap::new làm mapFactory cho key sắp xếp."
 
> Senior tip: toMap merge function chỉ chạy khi key TRÙNG; key đầu tiên không qua merge function.`
},

{ id: 'qz-modern-049', topic: 'modern', level: 'senior',
  q: `Record {{Range(int lo, int hi)}} có compact constructor normalize. {{new Range(5, 1).lo()}} trả về gì?
~~~java
Range {
    if (lo > hi) { int t = lo; lo = hi; hi = t; }
}
~~~`,
  options: [
    `5`,
    `1`,
    `Lỗi biên dịch`,
    `Ném exception`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Compact constructor (Java 16) không khai báo tham số; các tham số ngầm ({{lo}}, {{hi}}) được phép gán lại. Compiler tự chèn {{this.lo = lo; this.hi = hi;}} **ở cuối** constructor, nên giá trị sau khi hoán đổi mới được lưu vào field. Accessor {{lo()}} trả về field đã normalize.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Compact constructor**: cú pháp gọn để validate/normalize parameter trước khi gán field. Không có danh sách tham số; tham số ngầm có cùng tên component.
- **Field assignment**: compiler chèn gán field **sau** thân compact constructor → normalization có hiệu lực.
- **Accessor**: record tự sinh getter {{lo()}}, {{hi()}} trả về field private final.
 
### Ví dụ cụ thể
~~~java
record Range(int lo, int hi) {
    Range {
        if (lo > hi) { int t = lo; lo = hi; hi = t; }
    }
}
var r = new Range(5, 1);  // constructor chạy: hoán đổi -> lo=1, hi=5
System.out.println(r.lo());  // 1
System.out.println(r.hi());  // 5
~~~
 
### Lỗi hay gặp
- Tưởng compact constructor không được gán lại tham số (thực ra được, chỉ không được gán {{this.lo}} trực tiếp).
- Hoán đổi âm thầm trong code nghiệp vụ: thường ném {{IllegalArgumentException}} rõ ràng hơn là tự sửa dữ liệu sai.
 
### Trả lời phỏng vấn thế nào
"Compact constructor cho phép normalize parameter trước khi gán field. Compiler chèn gán field ở cuối nên giá trị đã normalize được lưu. Accessor trả về field đã normalize."
 
> Senior tip: compact constructor là nơi validate ({{Objects.requireNonNull}}, {{List.copyOf}} cho collection component). Tránh tự "sửa" dữ liệu đầu vào âm thầm trong production; ném exception rõ ràng hơn.`
},

{ id: 'qz-modern-050', topic: 'modern', level: 'senior', multi: true,
  q: `Sealed interface {{Shape}} permits {{Circle}}, {{Rectangle}}. Switch expression nào KHÔNG exhaustive? (Chọn 2)`,
  options: [
    `switch (s) { case Circle c -> ...; case Rectangle r -> ...; }`,
    `switch (s) { case Circle c -> ...; case Shape s -> ...; }`,
    `switch (s) { case null -> ...; case Circle c -> ...; }`,
    `switch (s) { case Circle c when c.radius() > 0 -> ...; case Rectangle r -> ...; }`
  ],
  answer: [1, 3],
  explain: `**Tóm tắt:** Switch exhaustive trên sealed type cần cover hết tất cả subtype trong {{permits}}. Case guard ({{when}}) không tính vào exhaustiveness nếu không có case không guard cho cùng type. Case {{Shape}} (parent type) không cover được subtype cụ thể.
 
### Cái gì → vì sao cần → hoạt động thế nào
- **Exhaustiveness**: compiler kiểm tra union các pattern có bao phủ hết sealed type không.
- **Guard pattern**: {{case T v when ...}} là lọc thêm, không mở rộng coverage. Nếu chỉ có guard case cho Circle mà không có case Circle đơn giản → Circle không được coi là covered.
- **Parent type pattern**: {{case Shape s}} match tất cả subtype nhưng compiler **không** coi là exhaustive cho sealed type vì không phân biệt được từng subtype.
 
### Ví dụ cụ thể
~~~java
sealed interface Shape permits Circle, Rectangle {}
record Circle(double radius) implements Shape {}
record Rectangle(double w, double h) implements Shape {}

// ĐÚNG: exhaustive
switch (s) { case Circle c -> ...; case Rectangle r -> ...; }

// SAI: guard không cover Circle
switch (s) { case Circle c when c.radius() > 0 -> ...; case Rectangle r -> ...; }

// SAI: parent type không exhaustive
switch (s) { case Circle c -> ...; case Shape s -> ...; }
~~~
 
### Lỗi hay gặp
- Dùng guard pattern cho tất cả case của một type → mất exhaustiveness.
- Dùng {{default}} hoặc parent type pattern → mất compile-time safety.
- Thêm subtype mới vào sealed type mà switch cũ dùng guard/parent type vẫn biên dịch được (nhưng logic sai).
 
### Trả lời phỏng vấn thế nào
"Exhaustiveness cần case cụ thể cho từng subtype. Guard pattern chỉ lọc thêm, không thay thế case cơ bản. Tôi luôn viết case không guard cho từng subtype, rồi thêm guard case nếu cần lọc."
 
> Senior tip: compiler báo lỗi "does not cover all possible input values" chính xác subtype nào bị thiếu — rất hữu ích khi maintain sealed hierarchy.`
},
{
  id: 'qz-modern-051', topic: 'modern', level: 'senior',
  q: `Record {{Point}} có component {{List<String> tags}}. Đoạn code sau in ra gì?
~~~java
record Point(int x, int y, List<String> tags) {}
List<String> ts = new ArrayList<>(List.of("a", "b"));
Point p = new Point(1, 2, ts);
ts.add("c");
System.out.println(p.tags());
~~~`,
  options: [
    `[a, b] vì record tự defensive copy component`,
    `[a, b, c] vì record chỉ lưu tham chiếu, không copy tự động`,
    `Lỗi biên dịch: record không cho phép component kiểu List`,
    `Ném UnsupportedOperationException vì tags() trả về unmodifiableList`
  ],
  answer: 1,
  explain: `**Đáp án đúng: [a, b, c] vì record chỉ lưu tham chiếu, không copy tự động.**

### Vì sao đúng
Record (Java 16) là **transparent carrier** cho dữ liệu: các component là {{private final}} nhưng **chỉ final ở cấp tham chiếu**. Nếu component là object mutable như {{ArrayList}}, record **không tự defensive copy** — nó chỉ gán tham chiếu. Việc caller sửa list gốc ({{ts.add("c")}}) sẽ làm thay đổi nội dung record vì cùng một object {{ArrayList}} được chia sẻ.

### Cách sửa
Trong **compact constructor** phải tự copy:
~~~java
record Point(int x, int y, List<String> tags) {
    Point {
        tags = List.copyOf(tags); // defensive copy, cũng chặn null
    }
}
~~~
Sau khi copy, list trong record là bản snapshot bất biến ({{List.copyOf}} trả về list không sửa được).

### Vì sao các phương án sai
- **Record tự defensive copy**: sai, record chỉ gán tham chiếu; immutable là **shallow** (nông).
- **Lỗi biên dịch**: record cho phép mọi kiểu component, kể cả mutable.
- **UnsupportedOperationException**: accessor {{tags()}} trả về field thẳng, không bọc unmodifiableList.

> Senior tip: record chỉ bất biến nông. Với component kiểu collection/array, **luôn defensive copy trong compact constructor** ({{List.copyOf}}, {{Arrays.copyOf}}, {{new ArrayList<>(...)}}). Bug thật: cache key là record chứa List, caller sửa list gốc → hashCode/equals của record thay đổi → cache miss hoặc corruption.`
},
{
  id: 'qz-modern-052', topic: 'modern', level: 'lead', multi: true,
  q: `Sealed interface {{Expr}} permits {{Const}}, {{Add}}, {{Mul}}. Switch expression sau có ý nghĩa gì? (Chọn 2)
~~~java
sealed interface Expr permits Const, Add, Mul {}
record Const(int value) implements Expr {}
record Add(Expr left, Expr right) implements Expr {}
record Mul(Expr left, Expr right) implements Expr {}

int eval(Expr e) {
    return switch (e) {
        case Const c -> c.value();
        case Add a -> eval(a.left()) + eval(a.right());
        case Mul m -> eval(m.left()) * eval(m.right());
    };
}
~~~`,
  options: [
    `Switch exhaustive nên không cần default; thêm subtype mới vào Expr sẽ làm code này không biên dịch được`,
    `Switch dùng pattern matching cho record: {{case Const c}} bind component {{value()}} vào biến {{c}}`,
    `Switch không exhaustive vì thiếu default; thêm subtype mới vẫn biên dịch được`,
    `Switch dùng {{instanceof}} truyền thống chứ không phải pattern matching`,
    `Switch dùng deconstruction: {{case Add(Expr l, Expr r)}} tự unpack component`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: switch exhaustive không cần default, và dùng pattern matching cho record.**

### Vì sao đúng
- **Exhaustiveness**: {{Expr}} là sealed interface. Compiler biết tập subtype hữu hạn ({{Const}}, {{Add}}, {{Mul}}). Switch cover hết ba case → **exhaustive**, **không cần default**. Nếu thêm subtype mới (ví dụ {{Div}}) vào {{permits}}, switch này sẽ **báo lỗi biên dịch** "does not cover all possible input values" — đây là lợi ích chính của sealed.
- **Record pattern**: {{case Const c}} là **record pattern** (Java 21). Nó vừa kiểm tra kiểu, vừa deconstruct component: biến {{c}} trỏ tới record {{Const}}, và {{c.value()}} truy cập component. Tương tự {{case Add a}} bind {{a.left()}}, {{a.right()}}.

### Vì sao các phương án sai
- **Thiếu default**: sealed type cover hết subtype là exhaustive, default chỉ làm mất compile-time safety.
- **Instanceof truyền thống**: đây là **pattern matching cho switch** (Java 21), không dùng instanceof riêng lẻ.
- **Deconstruction syntax {{case Add(Expr l, Expr r)}}**: Java 21 **chưa hỗ trợ** cú pháp deconstruction trực tiếp trong pattern (khác Scala/Kotlin). Phải dùng {{case Add a}} rồi truy cập {{a.left()}}.

> Senior tip: sealed + pattern matching switch = "algebraic data type" nhẹ trong Java. Khi thêm operation mới (ví dụ {{toString}}, {{simplify}}), chỉ cần viết switch mới; compiler bảo đảm không quên subtype nào.`
},
{
  id: 'qz-modern-053', topic: 'modern', level: 'mid',
  q: `Đoạn code sau (Java 21) in ra gì?
~~~java
Object obj = List.of(1, 2, 3);
String result = switch (obj) {
    case null -> "null";
    case List<Integer> l when l.size() > 2 -> "list>2:" + l.getFirst();
    case List<?> l -> "list:" + l.size();
    default -> "other";
};
System.out.println(result);
~~~`,
  options: [
    `list>2:1`,
    `list:3`,
    `list>2:3`,
    `Ném MatchException vì List<Integer> không khớp lúc runtime do erasure`
  ],
  answer: 0,
  explain: `**Đáp án đúng: list>2:1.**

### Vì sao đúng
Pattern matching cho switch (Java 21) đánh giá case **theo thứ tự** từ trên xuống:
1. {{case null}}: {{obj}} không null → bỏ qua.
2. {{case List<Integer> l when l.size() > 2}}: **pattern type** là {{List<Integer>}}. Do **erasure**, lúc runtime kiểu generic bị xoá, switch chỉ kiểm tra {{obj instanceof List}}. Vì {{obj}} là {{List}} và {{size()=3 > 2}} → guard true → case khớp. Biến {{l}} bind vào {{obj}} (ép kiểuunchecked an toàn vì đã kiểm tra instanceof List). {{l.getFirst()}} trả về **1** (phần tử đầu).

### Vì sao các phương án sai
- **list:3**: case {{List<Integer>...}} đứng trước và guard true nên được chọn; case {{List<?>}} không được thử.
- **list>2:3**: {{getFirst()}} là phần tử đầu (1), không phải size.
- **MatchException**: erasure không làm guard fail; switch dùng {{instanceof List}} (raw type) cho pattern type có generic. Chỉ khi guard false cho cả hai List case mới rơi xuống default.

> Senior tip: thứ tự case quan trọng: case cụ thể/guard trước, case chung sau. Với generic pattern, erasure nghĩa là {{List<Integer>}} và {{List<String>}} **không phân biệt được** lúc runtime — chỉ dùng khi logic không phụ thuộc element type.`
},
{
  id: 'qz-modern-054', topic: 'modern', level: 'mid',
  q: `Text block sau cho kết quả gì?
~~~java
String sql = """
    SELECT id, name
    FROM users
    WHERE status = 'ACTIVE'
      AND created_at > '2024-01-01'
    """;
System.out.println(sql.length());
~~~`,
  options: [
    `83`,
    `98`,
    `102`,
    `107`
  ],
  answer: 0,
  explain: `**Đáp án đúng: 83.**

### Tính độ dài text block (3 quy tắc)
1. Dòng mở {{"""}} chỉ chứa khoảng trắng rồi xuống dòng → xuống dòng đó **không** vào chuỗi.
2. **Incidental indentation**: compiler đo thụt đầu của **mọi dòng nội dung và dòng đóng {{"""}}**, lấy **min**, cắt bỏ bấy nhiêu ký tự ở đầu mỗi dòng. Ở đây mọi dòng đều thụt 4 space → cắt 4 space mỗi dòng.
3. Mỗi dòng nội dung **giữ dấu xuống dòng** của nó. Dòng đóng {{"""}} trên dòng riêng → ngay trước nó có xuống dòng, và xuống dòng đó **được tính**.

### Đếm từng dòng (sau khi cắt 4 space)
~~~text
SELECT id, name           -> 15 ký tự
newline                   -> 1
FROM users                -> 10 ký tự
newline                   -> 1
WHERE status = 'ACTIVE'   -> 22 ký tự
newline                   -> 1
  AND created_at > '2024-01-01'  -> 32 ký tự (cắt 4 space đầu, vẫn còn 2 space trước AND)
newline                   -> 1
tổng                      -> 15+1+10+1+22+1+32+1 = 83
~~~

### Vì sao các phương án sai
- **98/102**: quên newline cuối hoặc đếm sai indentation.
- **107**: không cắt incidental indentation.

> Senior tip: dùng {{stripIndent()}} nếu muốn tự loại indentation, {{translateEscapes()}} để xử lý {{\\n}}, {{\\t}}. Luôn dùng {{PreparedStatement}} cho SQL, không nội suy biến vào text block.`
},
{
  id: 'qz-modern-055', topic: 'modern', level: 'senior', multi: true,
  q: `Biến {{var}} có thể dùng ở đâu? (Chọn 3)
~~~java
var list = new ArrayList<String>();           // 1
for (var s : list) { }                        // 2
try (var in = new FileInputStream("x")) { }  // 3
var x; x = 1;                                 // 4
var method = () -> "hi";                      // 5
~~~`,
  options: [
    `Khai báo biến cục bộ có initializer (1, 2, 3)`,
    `Khai báo không initializer, gán sau (4)`,
    `Biến điều khiển enhanced for (2)`,
    `Resource try-with-resources (3)`,
    `Biến cho lambda expression (5)`,
    `Field của class, tham số method, kiểu trả về method`
  ],
  answer: [0, 2, 3],
  explain: `**Đáp án đúng: biến cục bộ có initializer, enhanced for, try-with-resources.**

### Vì sao đúng
{{var}} (Java 10) chỉ dùng cho **biến cục bộ có initializer** (compiler suy kiểu từ vế phải). Các chỗ hợp lệ:
- {{var list = new ArrayList<String>()}}: initializer là new expression.
- {{for (var s : list)}}: biến điều khiển enhanced for (Java 10).
- {{try (var in = ...)}}: resource trong try-with-resources (Java 11).

### Vì sao các phương án sai
- **Khai báo không initializer (4)**: {{var x; x = 1;}} lỗi "cannot use 'var' on variable without initializer".
- **Lambda expression (5)**: {{var method = () -> "hi"}} lỗi "lambda expression needs an explicit target-type" (lambda không có kiểu tường minh).
- **Field, tham số, return type**: {{var}} **không** dùng được ở đây (Java 10 chỉ dành cho local variable).

> Senior tip: {{var}} làm code gọn khi kiểu rõ từ vế phải ({{var map = new HashMap<>()}}). Tránh khi kiểu không rõ ({{var x = getData()}} — reviewer phải tìm định nghĩa getData). Không thay đổi ngữ nghĩa: {{var}} vẫn là static typing, chỉ compiler suy kiểu thay bạn.`
},
{
  id: 'qz-modern-056', topic: 'modern', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~java
List<Integer> nums = List.of(1, 2, 3, 4, 5, 6);
var result = nums.stream()
    .collect(Collectors.teeing(
        Collectors.filtering(n -> n % 2 == 0, Collectors.toList()),
        Collectors.filtering(n -> n % 2 != 0, Collectors.toList()),
        (evens, odds) -> Map.of("even", evens, "odd", odds)
    ));
System.out.println(result);
~~~`,
  options: [
    `{even=[2, 4, 6], odd=[1, 3, 5]}`,
    `{{even=[1, 3, 5], odd=[2, 4, 6]}}`,
    `Lỗi biên dịch: teeing cần 2 collector cùng kiểu`,
    `{{even=[2, 4], odd=[1, 3, 5]}} vì 6 bị loại`
  ],
  answer: 0,
  explain: `**Đáp án đúng: {even=[2, 4, 6], odd=[1, 3, 5]}.**

### {{Collectors.teeing}} là gì
{{teeing(downstream1, downstream2, merger)}} (Java 12) cho phép **hai downstream collector** xử lý **cùng một stream** song song, rồi gộp kết quả bằng {{merger}}. Mỗi phần tử stream đi qua **cả hai** downstream.

### Bấm từng bước
- Downstream 1: {{filtering(n -> n % 2 == 0, toList())}} → giữ số chẵn: [2, 4, 6].
- Downstream 2: {{filtering(n -> n % 2 != 0, toList())}} → giữ số lẻ: [1, 3, 5].
- Merger: {{(evens, odds) -> Map.of("even", evens, "odd", odds)}} → 
~~~text
{even=[2,4,6], odd=[1,3,5]}
~~~.

### Vì sao các phương án sai
- **Đảo even/odd**: predicate chẵn là {{n % 2 == 0}}.
- **Lỗi biên dịch**: hai downstream có kiểu khác nhau hoàn toàn được ({{List<Integer>}} và {{List<Integer>}} ở đây trùng, nhưng có thể {{toSet()}} + {{counting()}}...).
- **6 bị loại**: 6 chia hết cho 2 → chẵn.

> Senior tip: {{teeing}} tránh phải stream hai lần hoặc dùng {{collectAndThen}} phức tạp. Downstream thường dùng: {{filtering}}, {{mapping}}, {{groupingBy}}, {{partitioningBy}}, {{counting}}, {{summingInt}}. Merger nên là function thuần (không side effect).`
},
{
  id: 'qz-modern-057', topic: 'modern', level: 'mid',
  q: `Java 16 thêm {{Stream.toList()}} trả về list không sửa được. Code sau in ra gì?
~~~java
List<String> a = Stream.of("x", "y").toList();
List<String> b = Stream.of("x", "y").collect(Collectors.toList());
List<String> c = Stream.of("x", "y").collect(Collectors.toUnmodifiableList());
a.add("z");
b.add("z");
c.add("z");
System.out.println(a.size() + " " + b.size() + " " + c.size());
~~~`,
  options: [
    `2 3 3`,
    `2 3 2`,
    `3 3 3`,
    `Ném UnsupportedOperationException ở a.add, b.add, c.add theo thứ tự`
  ],
  answer: 1,
  explain: `**Đáp án đúng: 2 3 2.**

### Ba cách collect, ba hành vi khác nhau
| Cách | Sửa được? | Cho null? | Ghi chú |
|---|---|---|---|
| {{Stream.toList()}} (Java 16) | **Không** (UOE) | **Có** | Trả về list bất biến mới, giống {{List.copyOf}} nhưng cho null. |
| {{Collectors.toList()}} | **Có** (thực tế {{ArrayList}}) | **Có** | **Không đảm bảo** kiểu trả về; hiện tại là {{ArrayList}}. |
| {{Collectors.toUnmodifiableList()}} (Java 10) | **Không** (UOE) | **Không** (NPE) | Cấm null, trả về list bất biến. |

### Bấm từng dòng
- {{a.add("z")}}: {{toList()}} bất biến → **UOE**, size vẫn 2.
- {{b.add("z")}}: {{toList()}} trả về {{ArrayList}} → **thành công**, size 3.
- {{c.add("z")}}: {{toUnmodifiableList()}} bất biến → **UOE**, size 2.

### Vì sao các phương án sai
- **2 3 3**: {{toUnmodifiableList()}} không cho sửa.
- **3 3 3**: {{toList()}} không phải {{ArrayList}}.
- **UOE cả ba**: {{Collectors.toList()}} thực tế cho phép add.

> Senior tip: refactor {{collect(Collectors.toList())}} → {{.toList()}} có thể **phá code** nếu downstream gọi {{add}}/{{sort}}/{{removeIf}}. Dùng {{Collectors.toCollection(ArrayList::new)}} khi thật sự cần list sửa được.`
},
{
  id: 'qz-modern-058', topic: 'modern', level: 'lead', multi: true,
  q: `Which Optional usages are correct? (Choose 3)
~~~java
Optional<String> opt = Optional.ofNullable(getName()); // may be null

// 1
String s1 = opt.orElse(getDefault());             // getDefault() expensive
// 2
String s2 = opt.orElseGet(() -> getDefault());    // getDefault() expensive
// 3
opt.ifPresent(name -> System.out.println(name));
// 4
String s3 = opt.map(String::trim).orElseThrow();
// 5
if (opt.isPresent()) { String s = opt.get(); }
~~~`,
  options: [
    `Line 1: getDefault() always called even if opt has value (eager)`,
    `Line 2: getDefault() only called when opt is empty (lazy)`,
    `Line 3: ifPresent safe, no exception when opt empty`,
    `Line 4: orElseThrow() throws NoSuchElementException when opt empty`,
    `Line 5: safe and recommended instead of orElseThrow`,
    `Line 5: race condition between isPresent and get in multi-threaded environment`
  ],
  answer: [0, 1, 2],
  explain: `**Correct answer: 1 eager, 2 lazy, 3 safe.**

### orElse vs orElseGet
- {{orElse(value)}}: **eager** — {{value}} evaluated **immediately** before method call, regardless of whether {{opt}} has value. Use for cheap values (constants, fields).
- {{orElseGet(Supplier)}}: **lazy** — {{Supplier}} only runs when {{opt}} **empty**. Use for expensive computation (DB call, JSON parse).

### Remaining lines
- **3. {{ifPresent}}**: consumer runs only when value present; empty is no-op — **safe**, no exception.
- **4. {{map}} + {{orElseThrow}}**: correct pipeline, but option 4 had wrong exception type — {{orElseThrow()}} throws {{NoSuchElementException}}, not {{IllegalStateException}}.
- **5. {{isPresent}} + {{get()}}**: **anti-pattern**. Works in single-threaded code, but **not atomic** — state can change between {{isPresent}} and {{get}} (multi-threaded) or complex logic error-prone. Recommended: {{opt.map(...).orElse(...)}} or {{orElseThrow()}}.

> Senior tip: Optional designed as **return type**, not entity field, method parameter, or collection element. Avoid {{ifPresent(x -> ...)}} then {{else throw}} — write {{orElseThrow(() -> new BadRequestException("missing"))}} instead.`
},
{
  id: 'qz-modern-059', topic: 'modern', level: 'lead',
  q: `Service Java 21 dùng virtual thread cho mỗi request HTTP. Mỗi request gọi JDBC (blocking I/O 50 ms) trong khối {{synchronized}}. Máy 8 core, tải 10.000 request/giây. Throughput quan sát chỉ ~160 req/s. Nguyên nhân?
~~~java
synchronized void handleRequest(Request req) {
    Connection c = pool.getConnection();  // HikariCP
    try (var ps = c.prepareStatement(sql)) {
        ps.executeQuery();  // blocking ~50ms
    }
}
~~~`,
  options: [
    `Virtual thread không hỗ trợ JDBC, phải dùng R2DBC reactive`,
    `HikariCP giới hạn connection pool 8 nên chỉ 8 request chạy cùng lúc`,
    `{{synchronized}} quanh blocking I/O làm virtual thread **pin** vào carrier thread (JDK 21-23), chỉ 8 carrier → throughput ~8 * (1000/50) = 160 req/s`,
    `Virtual thread stack 1 MB nên 10.000 thread hết heap`
  ],
  answer: 2,
  explain: `**Đáp án đúng: pinning do {{synchronized}} trên JDK 21-23.**

### Virtual thread và carrier thread
Virtual thread chạy trên pool nhỏ **carrier thread** (mặc định = số core = 8). Khi virtual thread gặp blocking I/O (socket, {{Thread.sleep}}, {{Lock}}), nó **unmount** để carrier chạy thread khác. **Ngoại lệ**: JDK 21-23, nếu virtual thread đang giữ **monitor của {{synchronized}}** (hoặc trong native frame) thì nó **không unmount được** → carrier bị **pin** (giữ chặt) suốt 50 ms.

### Tính toán
8 carrier × (1000 ms / 50 ms) = 160 request/giây — đúng quan sát.

### Sửa
1. Thay {{synchronized}} bằng {{ReentrantLock}} (không pin).
2. Lên **JDK 24+** (JEP 491): {{synchronized}} không còn pin trong hầu hết trường hợp.
3. Phát hiện: JFR event {{jdk.VirtualThreadPinned}} hoặc {{-Djdk.tracePinnedThreads=full}}.

### Vì sao các phương án sai
- **Không hỗ trợ JDBC**: JDBC blocking I/O chạy tốt trên virtual thread; vấn đề ở lock.
- **HikariCP 8 connection**: pool size độc lập với carrier count; pinning mới là nút cổ chai.
- **Stack 1 MB**: virtual thread stack trên heap, chỉ vài KB, 10.000 thread rất nhẹ.

> Senior tip: connection pool vẫn là giới hạn thật. 10.000 virtual thread cùng chờ HikariCP 20 connection thì throughput vẫn bị giới hạn bởi 20 connection. Hãy chỉnh pool và timeout cho phù hợp.`
},
{
  id: 'qz-modern-060', topic: 'modern', level: 'senior', multi: true,
  q: `Virtual thread (Java 21) — phát biểu nào đúng? (Chọn 3)
~~~java
// A
Executors.newVirtualThreadPerTaskExecutor();

// B
Executors.newFixedThreadPool(100, Thread.ofVirtual().factory());

// C
Thread.startVirtualThread(() -> { /* I/O */ });

// D
ThreadLocal<String> tl = new ThreadLocal<>();
tl.set("data");
Thread.startVirtualThread(() -> System.out.println(tl.get()));
~~~`,
  options: [
    `A tạo executor không pool: mỗi submit một virtual thread mới, phù hợp I/O-bound`,
    `B tạo pool 100 virtual thread cố định, tốt cho kiểm soát đồng thời`,
    `C là cách gọn nhất chạy một virtual thread đơn lẻ (fire-and-forget)`,
    `D: ThreadLocal hoạt động bình thường trên virtual thread, in ra "data"`,
    `Virtual thread phù hợp cho CPU-bound (mã hoá, nén) vì nhẹ hơn platform thread`,
    `Giới hạn đồng thời nên đặt ở Semaphore/connection pool, không phải giới hạn số virtual thread`
  ],
  answer: [0, 2, 5],
  explain: `**Đáp án đúng: A không pool, C fire-and-forget, giới hạn tại tài nguyên.**

### Phân tích từng phương án
- **A. {{newVirtualThreadPerTaskExecutor()}}**: **đúng**. Trả về {{ExecutorService}} mà **không pool** thread — mỗi {{submit}} tạo một virtual thread mới, chạy xong thì huỷ. Đây là pattern khuyến nghị cho I/O-bound (rất rẻ, không cần reuse thread).
- **B. {{newFixedThreadPool(100, Thread.ofVirtual().factory())}}**: **sai**. Tạo pool **cố định 100 virtual thread** — vô nghĩa vì virtual thread được thiết kế để **không pool**. Pool giới hạn throughput xuống 100 khi I/O-bound có thể xử lý hàng nghìn.
- **C. {{Thread.startVirtualThread()}}**: **đúng**. Cách ngắn gọn nhất khởi chạy một virtual thread (fire-and-forget), không cần executor.
- **D. ThreadLocal in "data"**: **sai**. {{ThreadLocal}} của thread cha **không tự kế thừa** sang virtual thread con. Virtual thread có {{ThreadLocal}} riêng (rỗng ban đầu). {{tl.get()}} trả về {{null}}.
- **CPU-bound**: **sai**. Virtual thread không thêm CPU core; CPU-bound vẫn bị giới hạn bởi số core. Platform thread pool cỡ bằng số core vẫn tốt hơn.
- **Giới hạn tại tài nguyên**: **đúng**. Với virtual thread, số thread không còn là giới hạn. Hãy dùng {{Semaphore}}, HikariCP {{maximumPoolSize}}, bulkhead để bảo vệ DB/API đối tác.

> Senior tip: trên JDK 21-23, luôn kiểm tra pinning ({{synchronized}} quanh I/O) bằng JFR {{jdk.VirtualThreadPinned}} trước khi rollout. ThreadLocal nặng trên hàng triệu virtual thread tốn bộ nhớ — JDK 25 có {{ScopedValue}} chính thức làm phương án thay thế.`
},
{
  id: 'qz-kotlin-021', topic: 'kotlin', level: 'mid',
  q: `Kotlin có toán tử safe call {{?.}} và Elvis {{?:}}. Đoạn sau in ra gì?
~~~kotlin
fun doDaiMacDinh(s: String?): Int = s?.length ?: -1
fun main() {
    println(doDaiMacDinh(null))
    println(doDaiMacDinh("Kotlin"))
}
~~~`,
  options: [
    `-1 6`,
    `0 6`,
    `null 6`,
    `Lỗi biên dịch vì không gán được null cho Int`
  ],
  answer: 0,
  explain: `**Đáp án đúng: -1 6.**

### Mechanism
- {{s?.length}}: if {{s}} is null, the entire expression returns null, no NullPointerException thrown. If not null, returns string length.
- {{s?.length ?: -1}}: Elvis operator {{?:}} — if left side is null, take right side value (-1).
- Call with null → -1; call with "Kotlin" → 6. Return type is {{Int}} (not {{Int?}}) thanks to Elvis.

### Why other options are wrong
- **0 6**: null length is not defined as 0; safe call returns null then Elvis replaces with -1.
- **null 6**: function declares {{Int}} non-null return, cannot print null; Elvis already replaced null value.
- **Compile error because cannot assign null to Int**: expression {{s?.length}} has type {{Int?}}, but Elvis operator {{?:}} coerces result to non-null {{Int}}, so valid.

> Senior tip: safe call {{?.}} and Elvis {{?:}} often used together to provide safe default value. Avoid {{!!}} (not-null assertion) because it throws NullPointerException when value is actually null, crashing the app.`
},
{
  id: 'qz-kotlin-022', topic: 'kotlin', level: 'mid',
  q: `Data class sinh ra các hàm thành phần component1(), component2(), … để hỗ trợ gỡ r gói. Đoạn sau in ra gì?
~~~kotlin
data class DonHang(val id: Long, val khachHang: String, val soTien: Double)
fun main() {
    val donHang = DonHang(100L, "An", 500000.0)
    val (id, khachHang, soTien) = donHang
    println(id + " " + khachHang + " " + soTien)
    val (a, b) = donHang
    println(a + " " + b)
}
~~~`,
  options: [
    `100 An 500000.0 rồi 100 500000.0`,
    `100 An 500000.0 rồi 100 An`,
    `100 An 500000.0 rồi lỗi biên dịch vì gỡ r gói phải lấy đủ số thành phần`,
    `Lỗi biên dịch vì data class không được gỡ r gói`
  ],
  answer: 1,
  explain: `**Correct answer: 100 An 500000.0 then 100 An.**

### Mechanism
- Data class auto-generates {{component1()}}, {{component2()}}, {{component3()}} corresponding to primary constructor parameters.
- {{val (id, khachHang, soTien) = donHang}} calls three component functions, assigns three variables.
- Kotlin allows destructuring **fewer** than number of components: {{val (a, b) = donHang}} only calls {{component1()}} and {{component2()}} → {{a = 100}}, {{b = "An"}}.
- Cannot destructure **more** than number of components (compile error).

### Why other options are wrong
- **100 An 500000.0 then 100 500000.0**: wrong, {{(a, b)}} takes first and second components (id, khachHang), doesn't skip khachHang.
- **100 An 500000.0 then compile error because destructuring must take all components**: wrong, Kotlin allows taking fewer components.
- **Compile error because data class cannot be destructured**: wrong, destructuring is a standard data class feature.

> Senior tip: destructuring is based on parameter order in primary constructor, not variable names. If you later add or remove parameters, all destructuring sites may break — be careful when using with data classes as public API.`
},
{
  id: 'qz-kotlin-023', topic: 'kotlin', level: 'mid',
  q: `Kotlin cho phép khai báo hàm mở (extension function) cho kiểu có thể null. Đoạn sau in ra gì?
~~~kotlin
fun String?.hoaInHoa(): String = this?.uppercase() ?: ""
fun main() {
    val s: String? = null
    println("[" + s.hoaInHoa() + "]")
    println("[" + "xin chao".hoaInHoa() + "]")
}
~~~`,
  options: [
    `[null] [XIN CHAO]`,
    `Ném Ngoại lệ con trỏ null khi gọi hoaInHoa trên null`,
    `[] [XIN CHAO]`,
    `Lỗi biên dịch vì không thể gọi hàm mở trên kiểu nullable`
  ],
  answer: 2,
  explain: `**Correct answer: [] [XIN CHAO].**

### Mechanism
- Extension function can be declared on nullable type {{String?}}. Inside, {{this}} has type {{String?}}.
- {{this?.uppercase() ?: ""}}: safe call — if {{this}} is null, result is empty string (Elvis default), no NullPointerException thrown.
- Call on null → {{[]}}; call on "xin chao" → {{[XIN CHAO]}}.

### Why other options are wrong
- **[null] [XIN CHAO]**: safe call doesn't return {{null}} into string; Elvis replaced with empty string.
- **Throws NullPointerException when calling hoaInHoa on null**: wrong because extension function is called like normal function, and inside uses {{?.}} to handle null safely. {{!!}} would throw exception when null.
- **Compile error because cannot call extension function on nullable type**: wrong, Kotlin allows this and it's a common pattern for null-handling utilities.

> Senior tip: extension functions on nullable types are very useful for utility functions that centralize null handling, making call sites cleaner without needing null checks before each use.`
},
{
  id: 'qz-kotlin-024', topic: 'kotlin', level: 'senior', multi: true,
  q: `Kotlin có nhóm hàm xử lý phạm vi: let, apply, also, run. Những nhận định nào sau đây là đúng? (Chọn 2)`,
  options: [
    `let và run dùng tham số {{it}}, còn apply và also dùng receiver {{this}}`,
    `apply và also trả về chính đối tượng nhận (receiver), còn let và run trả về giá trị lambda trả`,
    `also thích hợp cho tác vụ phụ (ví dụ ghi log) vì nhận đối tượng qua {{it}} và trả về chính đối tượng đó`,
    `run không thể truy cập thành viên của đối tượng gốc`
  ],
  answer: [1, 2],
  explain: `**Correct answer: {{apply}} and {{also}} return the receiver object; {{let}} and {{run}} return lambda result; {{also}} suitable for side effects.**

### Mechanism
- {{let}} and {{also}}: object passed as lambda parameter {{it}}.
  - {{let}} returns lambda result.
  - {{also}} returns the original object (used for logging, side effects).
- {{apply}} and {{run}}: object is receiver {{this}} in lambda.
  - {{apply}} returns the original object (used for object configuration).
  - {{run}} returns lambda result (used for computation, returning value).
- Summary table:

| Function | Reference | Returns | Used for |
|---|---|---|---|
| let | it | lambda result | transform, null check |
| apply | this | receiver object | configure object |
| also | it | receiver object | side effect, log |
| run | this | lambda result | compute, return value |

### Why other options are wrong
- **{{let}} and {{run}} use parameter {{it}}, while {{apply}} and {{also}} use receiver {{this}}**: wrong, opposite: {{let}}/{{also}} use {{it}}, {{apply}}/{{run}} use {{this}}.
- **{{run}} cannot access members of original object**: wrong, {{run}} uses {{this}} so can access members (unless shadowed by local variable with same name).

> Senior tip: choose {{apply}} when you want to configure then return object (e.g., UI initialization, client configuration); choose {{let}} when you want to transform value or execute when not null. Avoid nesting too many scope functions making code hard to read.`
},
{
  id: 'qz-kotlin-025', topic: 'kotlin', level: 'mid',
  q: `Kotlin có kiểu khép kín (sealed class). Đoạn sau có vấn đề gì?
~~~kotlin
sealed class KetQua
data class ThanhCong(val duLieu: String) : KetQua()
object Loi : KetQua()

fun moTa(r: KetQua): String = when (r) {
    is ThanhCong -> "ok:" + r.duLieu
    Loi -> "loi"
}
~~~`,
  options: [
    `Lỗi biên dịch vì when biểu thức bắt buộc phải có nhánh else`,
    `Lỗi biên dịch vì sealed class không thể có đối tượng đơn (object) như Loi`,
    `Chỉ biên dịch được khi KetQua là interface thay vì class`,
    `Biên dịch được; when là biểu thức nên mỗi nhánh phải trả giá trị, và sealed cho compiler biết tất cả kiểu con nên không cần nhánh else`
  ],
  answer: 3,
  explain: `**Correct answer: Compiles fine; when is expression so each branch must return value, and sealed lets compiler know all subtypes so no else branch needed.**

### Mechanism
- {{sealed class KetQua}}: compiler knows **all** subtypes (must be in same module, same package). Here only {{ThanhCong}} and {{Loi}}.
- {{when (r)}} used as **expression** returning {{String}}. Each branch returns {{String}}, and since all sealed subtypes are covered, **no else needed**.
- If new subtype added later, all unhandled {{when}} will show compile error — this is the main benefit of sealed types.

### Why other options are wrong
- **Compile error because when expression must have else branch**: wrong, with sealed type when all branches covered, else not required.
- **Compile error because sealed class cannot have singleton object like Loi**: wrong, {{object}} is valid subtype commonly used for stateless cases.
- **Only compiles if KetQua is interface instead of class**: wrong, both {{sealed class}} and {{sealed interface}} work, behavior with {{when}} is similar.

> Senior tip: avoid adding {{else ->}} branch "just to be safe" when {{when}} on sealed type; else branch disables compiler warning, and new subtype will silently fall into else without anyone knowing.`
},
{
  id: 'qz-kotlin-026', topic: 'kotlin', level: 'mid',
  q: `Coroutine có hai hàm tạo phổ biến: launch và async. Đoạn sau in ra gì, và sai lầm lớn nhất là gì?
~~~kotlin
fun main() = runBlocking {
    val congViec = launch { delay(200); println("xong") }
    val treo = async { delay(100); 42 }
    println(treo.await())
    congViec.join()
}
~~~`,
  options: [
    `In xong rồi 42`,
    `In 42 rồi xong; launch trả về Job không lấy kết quả, async trả về Deferred<Integer> lấy kết quả bằng await()`,
    `launch và async đều trả về Deferred, gọi await() được cả hai`,
    `async không cần await, kết quả tự có sẵn sau khi chạy`
  ],
  answer: 1,
  explain: `**Correct answer: Prints 42 then xong; launch returns Job with no result, async returns Deferred<Integer> get result with await().**

### Mechanism
- {{launch}}: fire-and-forget, returns {{Job}}. Used for lifecycle control (join, cancel), **does not get value** from lambda.
- {{async}}: fire-and-forget, returns {{Deferred<T>}}. Call {{await()}} to wait and receive result {{T}}; if child coroutine throws, {{await()}} rethrows.
- Both run concurrently in same {{runBlocking}} (structured concurrency). async finishes at 100ms prints 42, launch finishes at 200ms prints xong, so order is 42 then xong.

### Why other options are wrong
- **Prints xong then 42**: wrong, async finishes earlier (100ms) so prints 42 first, launch prints xong later (200ms).
- **launch and async both return Deferred, can call await() on both**: wrong, {{launch}} returns {{Job}}, no {{await()}}.
- **async doesn't need await, result automatically available after running**: wrong, {{async}} runs asynchronously, result only available when {{await()}} called.

> Senior tip: use {{launch}} when only care about side task (send email, log) and don't need result; use {{async}} when need value back. Always wrap in {{runBlocking}} or managed scope so errors don't get swallowed.`
},
{
  id: 'qz-kotlin-027', topic: 'kotlin', level: 'mid',
  q: `Kotlin gọi từ Java cũ thường gặp vấn đề tham số mặc định, vì Java không có tính năng này. Đoạn Kotlin sau dùng {{@JvmOverloads}}. Gọi từ Java như thế nào?
~~~kotlin
@JvmOverloads
fun baoCao(tieuDe: String, ma: Int = 200, thongBao: String = "OK") { ... }
~~~`,
  options: [
    `Java phải truyền đủ 3 tham số; {{@JvmOverloads}} không ảnh hưởng đối với Java`,
    `Java chỉ có thể gọi baoCao(String, int, String), còn {{@JvmOverloads}} chỉ dùng khi Kotlin gọi Java`,
    `{{@JvmOverloads}} sinh thêm overload baoCao(String), baoCao(String, int), baoCao(String, int, String) để Java gọi linh hoạt`,
    `{{@JvmOverloads}} làm tham số mặc định trở thành bắt buộc trong Java`
  ],
  answer: 2,
  explain: `**Correct answer: {{@JvmOverloads}} generates additional overloads baoCao(String), baoCao(String, int), baoCao(String, int, String) so Java can call flexibly.**

### Mechanism
- Kotlin allows default parameters, but Java doesn't. Without annotation, Java calling this Kotlin function must pass all 3 parameters.
- {{@JvmOverloads}} tells Kotlin compiler to generate additional Java overloads, each dropping one default parameter from end to start.
- First overload: baoCao(String tieuDe), uses ma = 200 and thongBao = "OK"; second: baoCao(String tieuDe, int ma) uses thongBao = "OK"; third: baoCao(String tieuDe, int ma, String thongBao) passes all.
- Annotation doesn't affect Kotlin calling Kotlin (Kotlin still uses default parameters normally).

### Why other options are wrong
- **Java must pass all 3 parameters; {{@JvmOverloads}} has no effect on Java**: wrong, with annotation Java can call with fewer parameters.
- **Java can only call baoCao(String, int, String), and {{@JvmOverloads}} only used when Kotlin calls Java**: wrong, with annotation Java can call with fewer parameters, and annotation affects Java calling Kotlin.
- **{{@JvmOverloads}} makes default parameters required in Java**: wrong, annotation makes Java calling more flexible, doesn't require anything extra.

> Senior tip: when exposing Kotlin API to legacy Java, write a Java test class calling public functions; fastest way to discover Java-unfriendly API (default parameters, top-level function names, checked exceptions...).`
},
{
  id: 'qz-kotlin-028', topic: 'kotlin', level: 'mid',
  q: `Toán tử {{!!}} trong Kotlin khẳng định giá trị không null. Đoạn sau xảy ra gì khi gọi {{kiemTra()}}?
~~~kotlin
var ten: String? = null
fun kiemTra() {
    println(ten!!.length)
}
~~~`,
  options: [
    `Ném Ngoại lệ con trỏ null vì ten là null khi gọi {{!!}}`,
    `In 0 vì ten null thì chiều dài hiểu là 0`,
    `Lỗi biên dịch vì không thể dùng {{!!}} với kiểu nullable`,
    `Trả về null an toàn mà không ném ngoại lệ`
  ],
  answer: 0,
  explain: `**Correct answer: Throws NullPointerException because ten is null when {{!!}} called.**

### Mechanism
- {{ten!!}} is not-null assertion: tells Kotlin to treat {{ten}} as non-null. If {{ten}} is actually null, throws NullPointerException immediately.
- Here {{ten}} never assigned (null), so {{ten!!.length}} throws exception and crashes function.
- {{!!}} doesn't check or handle null, it just bypasses Kotlin's safety check.

### Why other options are wrong
- **Prints 0 because null length understood as 0**: wrong, null has no length; {{!!}} doesn't return default value.
- **Compile error because cannot use {{!!}} with nullable type**: wrong, {{!!}} syntax designed for nullable type, compiles fine, error is at runtime.
- **Returns null safely without throwing exception**: wrong, that's behavior of safe call {{?.}} combined with Elvis {{?:}}, not {{!!}}.

> Senior tip: avoid {{!!}} in production code unless you've proven value is never null; one misplaced {{!!}} is common cause of production crashes. Prefer {{?.}} + {{?:}} or {{if (ten != null)}} check.`
},
{
  id: 'qz-kotlin-029', topic: 'kotlin', level: 'senior', multi: true,
  q: `Data class trong Kotlin có một số ràng buộc khi khai báo. Những nhận định nào sau đây là đúng? (Chọn 2)`,
  options: [
    `Data class phải có ít nhất một tham số trong constructor chính`,
    `Data class có thể khai báo open để cho phép kế thừa`,
    `Data class có thể khai báo abstract`,
    `Data class tự sinh equals, hashCode, toString, componentN và copy`
  ],
  answer: [0, 3],
  explain: `**Correct answer: Data class must have at least one parameter in primary constructor; and auto-generates equals, hashCode, toString, componentN and copy.**

### Mechanism
- Data class must have **at least one parameter** in primary constructor (cannot have empty constructor).
- Data class **cannot** be declared {{open}}, {{sealed}}, {{inner}} or {{abstract}}.
- From {{val}}/{{var}} properties in primary constructor, Kotlin auto-generates {{equals()}} / {{hashCode()}} comparing those properties, {{toString()}}, {{component1()}}, {{component2()}}, … for destructuring, and {{copy()}} to create copy with some properties changed.

### Why other options are wrong
- **Data class can be declared open to allow inheritance**: wrong, data class is final, cannot be open.
- **Data class can be declared abstract**: wrong, data class cannot be abstract.

> Senior tip: only {{val}}/{{var}} properties in primary constructor participate in {{equals}}/{{hashCode}}. Properties declared in class body don't affect, and mutable collection inside can cause {{hashCode}} to change after putting in Map/Set — very dangerous.`
},
{
  id: 'qz-kotlin-030', topic: 'kotlin', level: 'mid',
  q: `Suspend function can only be called in coroutine context. What is the problem with the code below?
~~~kotlin
suspend fun layDuLieu(): String {
    delay(100)
    return "ket qua"
}

fun main() {
    val x = layDuLieu()
    println(x)
}
~~~`,
  options: [
    `Suspend function can be called anywhere like regular function`,
    `Only coroutine using launch can call suspend function`,
    `Suspend function must run on main thread`,
    `Suspend function can only be called from within coroutine (runBlocking, launch, another suspend function), cannot be called from regular function like main`
  ],
  answer: 3,
  explain: `**Correct answer: Suspend function can only be called from within coroutine (runBlocking, launch, another suspend function), cannot be called from regular function like main.**

### Mechanism
- {{suspend fun}} is a function that can "suspend" at points like {{delay()}}, then resume later. It's only safe when running inside a coroutine.
- Regular (non-suspend) function like {{main}} above cannot directly call {{layDuLieu()}} → compile error.
- Fix: change {{main}} to {{suspend fun main()}} and run in {{runBlocking}}, or call {{layDuLieu()}} inside {{runBlocking}} or {{launch}}.
- Not required to run on main thread (Main thread is Android concept); backend can use {{Dispatchers.Default}} or {{Dispatchers.IO}}.

### Why other options are wrong
- **Suspend function can be called anywhere like regular function**: wrong, suspend function can only be called in coroutine context.
- **Only coroutine using launch can call suspend function**: wrong, {{runBlocking}}, {{async}}, and other suspend functions can also call.
- **Suspend function must run on main thread**: wrong, Main thread is Android concept; backend can use {{Dispatchers.Default}} or {{Dispatchers.IO}}.

> Senior tip: when need to call suspend function from non-coroutine code (e.g., legacy main), use {{runBlocking}} to create coroutine and wait for result. Avoid {{runBlocking}} inside web app that already has coroutines because it blocks the thread.`
},
{
  id: 'qz-concurrency-056', topic: 'concurrency', level: 'lead',
  q: `Ứng dụng gọi API A lấy mã đơn hàng ({{CompletableFuture<String>}}), sau đó dùng mã đó gọi API B lấy hóa đơn ({{CompletableFuture<HoaDon>}}). Muốn cuối cùng nhận được {{CompletableFuture<HoaDon>}} chứ không phải {{CompletableFuture<CompletableFuture<HoaDon>>}}, nên dùng phương án nào?`,
  options: [
    `{{thenApply(ma -> goiApiB(ma))}} — biến đổi giá trị, nhưng nếu hàm trả về {{CompletableFuture}} thì kết quả sẽ lồng thành {{CompletableFuture<CompletableFuture<HoaDon>>}}`,
    `{{thenAccept(ma -> goiApiB(ma))}} — tiêu dùng giá trị, không trả về hóa đơn (kiểu {{CompletableFuture<Void>}})`,
    `{{thenCompose(ma -> goiApiB(ma))}} — giống flatMap: nhận {{CompletableFuture}} từ hàm, gộp phẳng thành một {{CompletableFuture<HoaDon>}} duy nhất`,
    `{{exceptionally(ex -> fallback)}} — chỉ dùng khi bước trước thất bại, không dùng để nối hai lời gọi API`
  ],
  answer: 2,
  explain: `**Tóm tắt:** Dùng {{thenCompose}} (flatMap) khi bước tiếp theo tự trả về một {{CompletableFuture}}; {{thenApply}} chỉ biến đổi giá trị thường và sẽ làm lồng lớp future nếu hàm trả về future.

### Vì sao đúng
- {{thenApply}} nhận hàm {{Function<T, U>}}; nếu U là {{CompletableFuture<HoaDon>}} thì kết quả là {{CompletableFuture<CompletableFuture<HoaDon>>}}, bạn phải gọi {{join}} thêm một lần. {{thenCompose}} nhận {{Function<T, CompletableFuture<U>>}} và tự gộp (flatten) → nhận được {{CompletableFuture<HoaDon>}} trực tiếp.

~~~java
CompletableFuture<String> ma = apiA();
CompletableFuture<HoaDon> hd = ma.thenCompose(m -> apiB(m)); // không lồng lớp
~~~

### Vì sao các phương án còn lại sai
- **thenApply**: nếu apiB trả về future, kết quả lồng lớp → phải {{hd.join().join()}} hoặc phẳng thêm, dễ sai sót.
- **thenAccept**: trả {{CompletableFuture<Void>}}, không mang hóa đơn về.
- **exceptionally**: chỉ xử lý lỗi bước trước, không thay đổi cách nối hai cuộc gọi.

> Senior tip: quy nhớ: transformation giá trị thường → {{thenApply}}; transformation trả về future khác → {{thenCompose}} (flatMap). Nếu chỉ muốn chạy hiệu ứng phụ sau khi xong (ghi log, cập nhật UI) → {{thenAccept}}/{{whenComplete}}.`
},
{
  id: 'qz-concurrency-057', topic: 'concurrency', level: 'senior',
  q: `Code sau chạy trên Java 17. Giai đoạn {{supplyAsync}} chạy trên executor riêng {{ex1}}. Giai đoạn {{thenApply(fn)}} không truyền executor. Hàm {{fn}} sẽ chạy trên luồng nào?
~~~java
ExecutorService ex1 = Executors.newFixedThreadPool(2);
CompletableFuture.supplyAsync(() -> layDuLieu(), ex1)
    .thenApply(x -> x.toUpperCase())
    .join();
~~~`,
  options: [
    `Trên luồng của {{ex1}} — chính là luồng đã hoàn thành giai đoạn trước (khi không truyền executor, callback chạy trên luồng hoàn thành giai đoạn trước)`,
    `Luôn trên luồng main (luồng gọi {{join}})`,
    `Luôn trên {{ForkJoinPool.commonPool()}} (pool chung)`,
    `{{thenApply}} tự tạo luồng mới cho mỗi callback`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Khi không truyền executor cho {{thenApply}}/{{thenAccept}}/{{runAfterBoth}}..., callback chạy trên **luồng đã hoàn thành giai đoạn trước** (hoặc luồng gọi nếu giai đoạn trước đã hoàn tất khi gán callback). Ở đây là luồng của {{ex1}}, không phải main hay commonPool.

### Vì sao đúng
CompletableFuture lan truyền việc thực thi: bước trước xong trên luồng T của {{ex1}}, bước kế được lên lịch trên cùng T trừ khi bạn chỉ định executor khác. Còn {{join()}} chỉ chờ kết quả trên luồng gọi, không ép callback chạy trên luồng gọi.

### Vì sao các phương án còn lại sai
- **main**: main chỉ gọi {{join}} và chờ, callback không nhảy về main.
- **commonPool**: chỉ dùng khi bạn dùng {{thenApplyAsync}} không executor, hoặc stage gốc chạy trên commonPool khi gọi {{supplyAsync(task)}} không truyền executor.
- **tự tạo luồng mới**: CompletableFuture không tự tạo thread mới cho mỗi stage.

> Senior tip: nếu callback gọi I/O chặn (DB, HTTP) và stage trước chạy trên commonPool, bạn sẽ chiếm pool chung. Hãy truyền executor riêng: {{thenApply(fn, ioExecutor)}} hoặc dùng virtual-thread executor cho I/O (Java 21+).`
},
{
  id: 'qz-concurrency-058', topic: 'concurrency', level: 'senior',
  q: `Thread công (worker) lặp đọc cờ {{boolean stopped}} để biết khi nào dừng, và nhiều thread tăng bộ đếm {{int requests}} cùng lúc. Cần đảm bảo (1) worker thấy {{stopped = true}} ngay, (2) bộ đếm không bị lost update, (3) ghi nhiều đọc thỉnh thì hiệu quả. Cách nào đúng và tối ưu nhất?`,
  options: [
    `{{volatile int requests}} và {{volatile boolean stopped}} — volatile làm cho {{requests++}} trở nên nguyên tử`,
    `{{AtomicInteger requests}} và {{boolean stopped}} (không volatile) — AtomicInteger xử lý bộ đếm, cờ thường cũng được vì chỉ đọc`,
    `Tất cả thao tác trên cả hai biến đều trong một khối {{synchronized (lock)}} — đúng chức năng nhưng ghi nhiều thì quá nặng so với cần`,
    `{{AtomicInteger requests}} và {{volatile boolean stopped}} — tăng nguyên tử qua CAS, cờ volatile đảm bảo mọi thread thấy giá trị mới nhất sau khi ghi`
  ],
  answer: 3,
  explain: `**Tóm tắt:** Dùng {{AtomicInteger}} cho bộ đếm (CAS, nguyên tử, không khóa nặng) và {{volatile}} cho cờ dừng (visibility, mọi thread thấy writes mới nhất). Đây là sự kết hợp phù hợp cho "ghi nhiều, đọc thỉnh thì".

### Vì sao đúng
- {{AtomicInteger.incrementAndGet()}} dùng thao tác phần cứng CAS (Compare-And-Swap: đọc, tính, ghi nếu giá trị chưa đổi, ngược lại thử lại) → không bị lost update, không cần {{synchronized}}.
- {{volatile boolean stopped}}: ghi vào biến volatile tạo happens-before với mọi đọc volatile sau đó trên các thread khác, nên worker đọc thấy {{true}} nhanh (trong vòng vài vòng lặp, không cache mãi trên thread local/CPU cache).

~~~java
class Stats {
    private final AtomicInteger requests = new AtomicInteger(0);
    private volatile boolean stopped = false;

    void tang() { requests.incrementAndGet(); } // an toàn đa thread
    void dung() { stopped = true; }               // worker sẽ thấy
    boolean daDung() { return stopped; }
}
~~~

### Vì sao các phương án còn lại sai
- **volatile int requests**: {{volatile}} chỉ đảm bảo **visibility** (thấy giá trị mới), không đảm bảo **atomicity** cho {{requests++}} (đọc-cộng-ghi). Hai thread đọc cùng giá trị rồi cùng ghi → lost update.
- **boolean stopped không volatile**: worker có thể giữ bản sao cũ của {{stopped}} trên cache CPU và không bao giờ thấy {{true}} (vòng lặp dừng mãi).
- **synchronized tất cả**: đúng về chức năng nhưng khóa nặng, giảm hiệu năng khi nhiều thread tăng bộ đếm liên tục; chỉ cần khóa khi phải cập nhật **nhiều biến cùng nhau làm một đơn vị**.

> Senior tip: biến đếm đọc hiếm, ghi nhiều → {{LongAdder}} (Java 8) thường tốt hơn {{AtomicInteger}} dưới tranh chấp cao. Cờ điều khiển vòng đời (dừng, refresh config) → {{volatile}} đủ, đừng thêm {{synchronized}} không cần.`
},
{
  id: 'qz-concurrency-059', topic: 'concurrency', level: 'lead', multi: true,
  q: `Về deadlock (khóa kinh khốn: mỗi thread giữ một tài nguyên và chờ tài nguyên mà thread khác đang giữ, hai bên đều không tiến tới), những phát biểu nào đúng về nguyên nhân và cách phòng ngừa? (Chọn 2)`,
  options: [
    `Dùng {{Thread.stop()}} trên thread đang giữ khóa là cách an toàn để giải phóng khóa và phá deadlock`,
    `Thread A giữ khóa X chờ khóa Y, đồng thời Thread B giữ khóa Y chờ khóa X → tạo chuỗi chờ tròn (circular wait), có thể dẫn đến deadlock`,
    `Dùng {{ReentrantLock}} thay vì {{synchronized}} thì code tự động không bao giờ bị deadlock`,
    `Luôn lấy nhiều khóa theo thứ tự cố định trên mọi thread (ví dụ luôn khóa X trước Y) → phá vỡ điều kiện chờ tròn, phòng ngừa deadlock`
  ],
  answer: [1, 3],
  explain: `**Tóm tắt:** Deadlock cần 4 điều kiện cùng xảy ra: toàn quyền sử dụng tài nguyên, giữ và chờ, không chiếm trước, chờ tròn. Phá bất kỳ điều kiện nào (ví dụ lấy khóa theo thứ tự cố định) sẽ ngăn deadlock. {{Thread.stop()}} không an toàn và {{ReentrantLock}} cũng không tự ngăn deadlock.

### Vì sao đúng
- **B**: đây là biểu hiện điển hình của điều kiện **chờ tròn** (circular wait): A giữ X chờ Y, B giữ Y chờ X → hai thread chờ vĩnh viễn.
- **D**: thứ tự khóa cố định (luôn X trước Y) làm không thể hình thành chuỗi chờ tròn → đây là cách phòng ngừa deadlock đơn giản, hiệu quả trên production.

### Vì sao các phương án còn lại sai
- **Thread.stop()**: đã bị bỏ trực tiếp (deprecated, không an toàn): tháo khóa đột ngột có thể để đối tượng ở trạng thái bất nhất, hỏng dữ liệu. Không dùng trên production.
- **ReentrantLock**: cũng có deadlock nếu hai thread lấy hai khóa theo thứ tự khác nhau. Nó chỉ thêm tính năng như {{tryLock()}} có timeout, không tự động ngăn deadlock.

> Senior tip: ngoài thứ tự khóa, hãy dùng {{tryLock(timeout)}} để không chờ vĩnh viễn, và giảm thời gian giữ khóa (không gọi I/O chặn bên trong khóa) để giảm độ sâu của chuỗi chờ.`
},
{
  id: 'qz-concurrency-060', topic: 'concurrency', level: 'mid',
  q: `Hai thread cùng gọi {{map.compute("khach-hang-1", (k, v) -> v == null ? 1 : v + 1)}} trên một {{ConcurrentHashMap}} ban đầu chưa có key này. Điều gì chắc chắn xảy ra sau khi cả hai xong?`,
  options: [
    `Kết quả cuối cùng là 2, vì {{compute}} trên cùng một key được thực hiện nguyên tử (mỗi bucket được khóa riêng), không bị lost update`,
    `Có thể bị lost update: cả hai đọc là null rồi cùng ghi 1, nên kết quả cuối là 1`,
    `{{ConcurrentHashMap}} khóa **toàn bộ** map khi gọi {{compute}}, nên hai thread chạy tuần tự, chậm nhưng đúng`,
    `Phải bọc {{compute}} trong {{synchronized}} mới đảm bảo không bị race condition trên cùng một key`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{ConcurrentHashMap.compute}} khóa chỉ bucket/node chứa key đó (khóa mảnh, lock stripping), thao tác remapping chạy trong khi vẫn giữ khóa bucket → hai thread cùng key được tuần tự hóa, kết quả chắc chắn là 2, không cần {{synchronized}} thêm.

### Vì sao đúng
Gọi đầu tiên: key chưa có → v null → ghi 1. Gọi thứ hai: đọc v = 1 → ghi 2. Vì compute trên cùng key luôn giữ khóa bucket trong suốt thời gian chạy hàm remapping, thread thứ hai không thể "xâm nhập" giữa lúc thread thứ nhất đọc và ghi. Kết quả cuối {{map.get("khach-hang-1")}} == 2.

~~~java
ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();
// Thread A và Thread B cùng chạy:
map.compute("khach-hang-1", (k, v) -> v == null ? 1 : v + 1);
// Sau cả hai: map.get("khach-hang-1") == 2 (chắc chắn)
~~~

### Vì sao các phương án còn lại sai
- **Có thể bị lost update**: lost update xảy ra với get-then-put tách biệt (không nguyên tử), không phải với {{compute}} trên cùng key.
- **Khóa toàn bộ map**: {{ConcurrentHashMap}} **không** khóa toàn bộ map; nó chỉ khóa bucket chứa key, cho nhiều thread thao tác các key khác song song.
- **Phải synchronized thêm**: {{compute}} đã nguyên tử trên mỗi key; thêm {{synchronized}} thừa và làm chậm. Chỉ cần khóa ngoài khi bạn phải cập nhật **nhiều key/nhiều biến** làm một đơn vị.

> Senior tip: hàm remapping truyền vào {{compute}} không được gọi các method khác của cùng map (tránh deadlock reentrant) và không nên phụ thuộc vào trạng thái bên ngoài có thể thay đổi. Nếu hàm trả {{null}}, entry sẽ bị xoá (quy ước đặc biệt của {{ConcurrentHashMap}}).`
},
{
  id: 'qz-concurrency-061', topic: 'concurrency', level: 'lead', multi: true,
  q: `Có 10 worker thread xử lý từng mảnh dữ liệu (shard), và luồng chính cần chờ tất cả xong mới tổng hợp kết quả. Ngoài ra, các worker phải cùng đạt một điểm kiểm soát trước khi bắt đầu pha 2, và chỉ cho phép tối đa 5 worker truy xuất CSDL cùng lúc. Những công cụ nào phù hợp? (Chọn 2)`,
  options: [
    `{{CountDownLatch(10)}}: luồng chính gọi {{await()}} chờ, mỗi worker gọi {{countDown()}} khi xong, đủ 10 thì luồng chính tiếp tục — phù hợp cho "chờ tất cả worker xong"`,
    `{{CountDownLatch}} sau khi hết số đếm có thể reset và dùng lại cho đợt worker sau đó mà không cần tạo mới`,
    `{{Semaphore(5)}}: thread thứ 6 gọi {{acquire()}} sẽ ném {{RejectedExecutionException}} ngay lập tức vì hết permit`,
    `{{CyclicBarrier(10)}}: mỗi worker gọi {{await()}}, đủ 10 người thì toàn bộ cùng vượt qua điểm kiểm soát vào pha 2, và barrier có thể dùng lại được cho đợt sau`
  ],
  answer: [0, 3],
  explain: `**Tóm tắt:** Dùng {{CountDownLatch}} để luồng chính chờ N worker hoàn tất (đếm ngược đến 0, không reset), dùng {{CyclicBarrier}} để N party cùng rendez-vous tại điểm kiểm soát (có thể reset và dùng lại), dùng {{Semaphore}} để giới hạn số lượng truy cập tài nguyên cùng lúc (acquire block, không ném exception ngay).

### Vì sao đúng
- **Phương án "CountDownLatch(10): luồng chính gọi await() chờ..."**: đúng mô hình "join N worker": main await(), mỗi worker countDown(), đếm về 0 thì main dậy. Đây là công cụ chuẩn cho "chờ tất cả xong mới tổng hợp".
- **Phương án "CyclicBarrier(10): mỗi worker gọi await()..."**: CyclicBarrier(10): 10 worker await() cùng lúc → khi đủ 10, toàn bộ được thả vào pha 2. Barrier có thể reset để dùng cho đợt sau (khác CountDownLatch dùng một lần).

### Vì sao các phương án sai
- **Phương án "CountDownLatch sau khi hết số đếm có thể reset..."**: sai, {{CountDownLatch}} **không reset** được sau khi hết số đếm. Cần dùng lại → chọn {{CyclicBarrier}}.
- **Phương án "Semaphore(5): thread thứ 6 gọi acquire() sẽ ném RejectedExecutionException..."**: sai, {{Semaphore(5)}} khi hết 5 permits, {{acquire()}} sẽ **block** (chờ) cho đến khi có permit được giải phóng, **không ném exception ngay**. Chỉ {{tryAcquire()}} trả {{false}} ngay khi không có chỗ.

> Senior tip: CountDownLatch = "cổng một chiều" (đến đếm 0 thì mở, không đóng lại), CyclicBarrier = "điểm rendezvous" (đủ số người thì cùng qua, có thể dùng lại nhiều lần), Semaphore = "giấy phép" hạn số người cùng vào. Chọn theo mục đích, đừng lẫn.`
},
{
  id: 'qz-concurrency-062', topic: 'concurrency', level: 'senior',
  q: `Một endpoint gọi API đối tác chậm khoảng 200 ms và chiếm một luồng trong suốt thời gian chờ. Cần xử lý 1000 request mỗi giây. Theo quy tắc Little's Law (số luồng đồng thời = throughput × thời gian response), pool cần ít nhất bao nhiêu luồng?`,
  options: [
    `Số luồng không ảnh hưởng đến throughput, chỉ cần chỉnh hàng đợi lớn là đủ để che giấu độ trễ`,
    `20 luồng (bằng số CPU core) là đủ vì core là giới hạn thực sự cho mọi loại tác vụ`,
    `1000 luồng (mỗi request một luồng) — an toàn nhất, không có task nào bị chờ và dùng hết tài nguyên`,
    `1000 × 0,2 giây = 200 luồng đồng thời; nên pool ít nhất 200 luồng (hoặc dùng virtual-thread-per-task cho I/O chặn trên Java 21+)`
  ],
  answer: 3,
  explain: `**Tóm tắt:** Little's Law: concurrency = arrival rate × response time. 1000 request/s × 0,2 s = 200 request đang được xử lý cùng một lúc → cần khoảng 200 luồng (với thread platform) để không tạo hàng chờ không cần thiết. Pool 20 luồng sẽ khiến hàng chờ phình và thời gian chờ tăng phản xạ.

### Vì sao đúng
Mỗi request chiếm luồng 0,2 giây (chờ I/O). Trong 1 giây có 1000 request → trung bình 1000 × 0,2 = 200 request đang chạy đồng thời. Nếu pool chỉ 20, 180 request còn lại phải xếp hàng, thời gian phản hồi của khách tăng thêm hàng chờ. Pool 200+ (hoặc virtual-thread-per-task, vì virtual thread rất rẻ và unmount khi chặn I/O) xử lý được mức này mà không giới hạn bởi số core.

~~~java
// I/O chặn, Java 21+: virtual thread không bị giới hạn bởi số core
ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor();
// hoặc platform thread pool theo Little's Law
ExecutorService ex2 = new ThreadPoolExecutor(200, 200, 0, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(200), new ThreadPoolExecutor.CallerRunsPolicy());
~~~

### Vì sao các phương án sai
- **Số luồng không ảnh hưởng đến throughput, chỉ cần chỉnh hàng đợi lớn**: sai, hàng đợi lớn không giải quyết gốc nguyên nhân; task xếp hàng lâu → latency tăng, thậm chí OutOfMemoryError nếu hàng không giới hạn.
- **20 luồng (bằng số CPU core) là đủ**: sai, chỉ phù hợp tác vụ CPU-bound. I/O chặn không chiếm CPU whole thời gian, cần nhiều luồng hơn để che giấu thời gian chờ.
- **1000 luồng (mỗi request một luồng)**: sai, 1000 platform thread tốn tài nguyên (stack, context switch) và không cần thiết; 200 đã đáp ứng mức 1000 req/s. Virtual thread thì có thể tạo 1000 cái rẻ, nhưng không phải "bắt buộc".

> Senior tip: trước khi đặt kích thước pool, hãy đo thời gian trung bình một request chiếm luồng (bao gồm chờ DB/API) và mục tiêu throughput; công thức trên cho con số ban đầu, sau đó điều chỉnh bằng load test và theo dõi kích thước hàng đợi cùng số task bị từ chối.`
},
{
  id: 'qz-concurrency-063', topic: 'concurrency', level: 'senior',
  q: `Nhiều thread cùng chạy đoạn code sau trên biến đếm dùng chung {{AtomicInteger counter}} (ban đầu 0). Có vấn đề gì không?
~~~java
if (counter.get() == 0) {
    counter.incrementAndGet();
}
~~~`,
  options: [
    `Chỉ lỗi khi có trên 1000 thread cùng lúc, dưới 1000 thread là an toàn vì xác suất thấp`,
    `Không vấn đề, {{AtomicInteger}} dùng volatile nên cả get() và incrementAndGet() đều nguyên tử cùng lúc`,
    `Có race condition (kiểm tra sau đó hành động): giữa {{get()}} và {{incrementAndGet()}} thread khác có thể đã tăng counter, nên có thể nhiều thread cùng thấy 0 và cùng tăng → cần lặp {{compareAndSet}} hoặc {{synchronized}} toàn bộ khối`,
    `{{AtomicInteger}} tự động khóa toàn bộ khối if, nên an toàn ngay cả khi nhiều thread chạy`
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{get()}} và {{incrementAndGet()}} mỗi lệnh riêng lẻ là nguyên tử, nhưng **hai lệnh liền nhau không tạo thành một thao tác nguyên tử**. Hai thread cùng đọc 0 rồi cùng tăng → counter chỉ tăng 1 thay vì 2 (lost update trên thao tác hợp hợp). Đây là mẫu "kiểm tra sau đó hành động" (check-then-act / TOCTOU).

### Vì sao đúng
Ví dụ: counter = 0. Thread A gọi get() = 0, thread B cũng gọi get() = 0, cả hai đều vào if và incrementAndGet() → counter = 1 thay vì 2. Đúng cách: dùng {{compareAndSet}} lặp, hoặc khóa cả khối:

~~~java
// Cách 1: CAS lặp
while (true) {
    int hien = counter.get();
    if (hien != 0) break;
    if (counter.compareAndSet(0, 1)) break;
}

// Cách 2: synchronized nếu khối phức tạp hơn
synchronized (lock) {
    if (counter.get() == 0) counter.incrementAndGet();
}
~~~

### Vì sao các phương án sai
- **Chỉ lỗi khi có trên 1000 thread cùng lúc**: sai, race condition không phụ thuộc số lượng thread; 2 thread đủ để xảy ra, chỉ xác suất thay đổi.
- **Không vấn đề, AtomicInteger dùng volatile nên cả get() và incrementAndGet() đều nguyên tử cùng lúc**: sai, {{volatile}}/{{AtomicInteger}} chỉ làm từng lệnh đọc ghi là nguyên tử, không làm hai lệnh liền nhau thành một thao tác nguyên tử.
- **AtomicInteger tự động khóa toàn bộ khối if**: sai, {{AtomicInteger}} không khóa khối code ngoài lệnh của riêng nó.

> Senior tip: khi thao tác phải đọc giá trị rồi quyết định ghi dựa trên giá trị đó, hãy ưu tiên các operation nguyên tử của java.util.concurrent.atomic ({{compareAndSet}}, {{getAndUpdate}}, {{accumulateAndGet}}). Nếu logic phức tạp hơn, dùng {{synchronized}} hoặc ReentrantLock kèm kiểm tra lại trạng thái bên trong khóa.`
},
{
  id: 'qz-concurrency-064', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về happens-before (quy tắc JVM đảm bảo ghi của thread này trước được nhìn thấy bởi thread kia sau), những phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Việc tăng biến {{volatile int x}} bằng {{x++}} là nguyên tử nhờ volatile`,
    `Thread A ghi dữ liệu rồi gọi {{unlock()}} trên một monitor, sau đó Thread B gọi {{lock()}} trên cùng monitor → ghi của A happens-before trước đọc của B, nên B chắc chắn thấy dữ liệu mới nhất của A`,
    `Gọi {{Thread.sleep()}} giữa hai thao tác tạo ra quan hệ happens-before`,
    `Thread A viết vào biến {{volatile}} rồi Thread B đọc biến đó → mọi ghi của A xảy ra trước volatile write sẽ được B thấy sau volatile read`
  ],
  answer: [1, 3],
  explain: `**Tóm tắt:** happens-before được thiết lập bởi: mở khóa monitor sau khi ghi → khóa cùng monitor sau đó đọc; ghi biến volatile trước → đọc biến volatile sau. volatile chỉ bảo đảm visibility từng lần đọc/ghi, **không** làm {{x++}} trở nên nguyên tử, và {{Thread.sleep()}} không tạo happens-before.

### Vì sao đúng
- **Phương án "Thread A ghi dữ liệu rồi gọi unlock() trên một monitor..."**: quy tắc monitor: **unlock happens-before đến mọi lock sau đó trên cùng một monitor**. A ghi rồi unlock, B lock rồi đọc → B thấy tất cả ghi của A trước lúc unlock.
- **Phương án "Thread A viết vào biến volatile rồi Thread B đọc biến đó..."**: quy tắc volatile: ghi volatile happens-before đọc volatile sau đó trên cùng biến; đồng thời mọi ghi thông thường của A trước volatile write cũng được B thấy sau volatile read (xem như "múi cờ" đồng bộ hóa bộ nhớ CPU).

### Vì sao các phương án sai
- **Việc tăng biến volatile int x bằng x++ là nguyên tử nhờ volatile**: sai, {{volatile}} không làm {{x++}} nguyên tử (x++ = đọc, cộng, ghi, có thể bị lost update). Dùng {{AtomicInteger}}.
- **Gọi Thread.sleep() giữa hai thao tác tạo ra quan hệ happens-before**: sai, {{Thread.sleep()}} chỉ nhường CPU, không tạo quan hệ happens-before giữa các thread.

> Senior tip: publishes một đối tượng an toàn đa thread nhất là ghi tham chiếu vào biến volatile (hoặc khóa cuối cùng trong constructor), sau đó mọi thread đọc biến volatile sẽ thấy toàn bộ trạng thái đối tượng đã được khởi tạo. Đây là nền tảng của khái niệm "safe publication".`
},
{
  id: 'qz-concurrency-065', topic: 'concurrency', level: 'senior',
  q: `Worker loop sau dùng {{Thread.currentThread().isInterrupted()}} để biết khi nào dừng. Nếu công việc bên trong ném {{InterruptedException}} và được bắt nhưng **không gọi lại {{interrupt()}}**, điều gì xảy ra?`,
  options: [
    `Bắt {{InterruptedException}} mà không gọi lại {{interrupt()}} làm mất cờ interrupt → vòng lặp có thể không bao giờ dừng vì {{isInterrupted()}} trả về false`,
    `{{InterruptedException}} được ném có nghĩa là cờ interrupt đang được đặt (set), nên vòng lặp sẽ dừng ngay khi check lại`,
    `{{isInterrupted()}} và {{Thread.interrupted()}} hoàn toàn giống nhau, đều đọc cờ mà không xóa cờ đó`,
    `Gọi {{interrupt()}} trên một thread sẽ buộc thread đó dừng ngay lập tức, ngay cả khi đang chạy code bình thường không chặn`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{InterruptedException}} **xóa** cờ interrupt của thread. Nếu bắt exception và không gọi {{Thread.currentThread().interrupt()}} để đặt lại cờ, vòng lặp kiểm tra {{isInterrupted()}} sẽ thấy false và tiếp tục chạy — yêu cầu "dừng" bị bỏ qua.

### Vì sao đúng
Khi một method chặn ({{Thread.sleep}}, {{Object.wait}}, {{BlockingQueue.take}}, v.v.) bị interrupt, nó ném {{InterruptedException}} và **xóa cờ interrupt**. Vậy sau khi catch, việc kiểm tra {{isInterrupted()}} trả về false → loop không biết đã được yêu cầu dừng. Cách đúng:

~~~java
try {
    // công việc có thể bị interrupt
} catch (InterruptedException e) {
    Thread.currentThread().interrupt(); // đặt lại cờ để các lớp bên ngoài biết
    throw e; hoặc return / break tuỳ ngữ cảnh
}
~~~

### Vì sao các phương án sai
- **{{InterruptedException}} được ném có nghĩa là cờ interrupt đang được đặt**: sai, ném {{InterruptedException}} chính là dấu hiệu cờ **đã bị xóa**, không phải đang đặt.
- **{{isInterrupted()}} và {{Thread.interrupted()}} hoàn toàn giống nhau**: sai, {{Thread.interrupted()}} đọc **và xóa** cờ interrupt; {{isInterrupted()}} chỉ đọc không xóa. Hai method khác nhau.
- **Gọi {{interrupt()}} trên một thread sẽ buộc thread đó dừng ngay lập tức**: sai, {{interrupt()}} chỉ đặt cờ; thread có thể bỏ qua (ví dụ đang chạy vòng lặp tính toán không kiểm tra cờ) hoặc chỉ phản hồi khi đang block trong method chịu interrupt. Nó không "giết" thread ngay lập tức.

> Senior tip: luôn xử lý {{InterruptedException}} có ý nghĩa: đặt lại cờ bằng {{interrupt()}} hoặc lan truyền exception. Không bắt rồi im lặng (swallow), nếu không yêu cầu dừng của caller (shutdown, hủy request) sẽ bị bỏ qua và thread chạy mãi.`
},
{
  id: 'qz-concurrency-066', topic: 'concurrency', level: 'mid',
  q: `Hai thread cùng tăng biến đếm dùng chung {{int counter}} 10.000 lần mỗi thread. Ban đầu {{counter = 0}}. Sau khi cả hai xong, kết quả thường **không** đạt 20.000. Phát biểu nào nêu đúng nguyên nhân và cách khắc phục **phù hợp nhất** cho bộ đếm này?`,
  options: [
    `Khai báo {{volatile int counter}} rồi {{counter++}} — volatile đảm bảo mọi thread thấy giá trị mới nhất nên ++ là nguyên tử`,
    `Dùng {{synchronized}} bao quanh cả đọc và ghi {{counter}} — đảm bảo nguyên tử và visibility, nhưng khóa nặng`,
    `Dùng {{AtomicInteger}} và {{incrementAndGet()}} — thao tác CAS phần cứng, nguyên tử, không cần khóa nặng (tối ưu cho bộ đếm)`,
    `Khai báo {{int counter}} không volatile và tăng trực tiếp trên mọi thread — JVM tự động đồng bộ giá trị giữa các CPU core`
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{volatile}} chỉ đảm bảo **visibility** (mọi thread đọc thấy giá trị mới nhất ghi vào biến đó), không đảm bảo **atomicity** cho thao tác đọc-cộng-ghi như {{counter++}}. Hai thread có thể đọc cùng giá trị, cùng cộng 1, cùng ghi lại → lost update, kết quả nhỏ hơn 20.000. {{AtomicInteger.incrementAndGet()}} dùng thao tác phần cứng CAS (Compare-And-Swap: đọc, tính, ghi nếu giá trị chưa đổi, ngược lại thử lại) → nguyên tử, không khóa nặng, phù hợp bộ đếm đọc-ghỉ nhiều ghi nhiều.

### Vì sao đúng
- {{counter++}} chia làm ba bước: đọc giá trị, cộng 1, ghi lại. Không phải thao tác nguyên tử → race condition.
- {{volatile int}}: mỗi ghi ghi về bộ nhớ chính, mỗi đọc đọc từ bộ nhớ chính → thấy giá trị mới sau mỗi lần ghi riêng lẻ, nhưng không ngăn hai thread đọc cùng giá trị cũ rồi cùng ghi giá trị mới.
- {{synchronized}}: đúng chức năng nhưng chi phí khóa cao hơn CAS khi chỉ cần tăng bộ đếm.
- {{AtomicInteger}}: thao tác nguyên tử tại mức phần cứng, tốt nhất cho trường hợp chỉ tăng bộ đếm.

~~~java
AtomicInteger counter = new AtomicInteger(0);
// mỗi thread gọi 10.000 lần:
counter.incrementAndGet(); // nguyên tử, kết quả chắc chắn 20.000
~~~

### Vì sao các phương án còn lại sai
- **A**: {{volatile}} không làm {{++}} nguyên tử (chỉ đảm bảo thấy giá trị mới sau mỗi lần ghi riêng lẻ).
- **B**: đúng chức năng nhưng khóa nặng, không tối ưu như {{AtomicInteger}} cho đơn giản là tăng bộ đếm.
- **D**: biến chia sẻ mà không đồng bộ → kết quả không xác định, tuỳ bộ lập lịch thread.

> Senior tip: cần tăng nhiều biến liên quan như một đơn vị (ví dụ đếm request và tổng bytes cùng lúc) thì {{AtomicInteger}} từng biến không đủ — phải dùng {{synchronized}} hoặc khóa để giữ tính nhất quán giữa các biến.`
},
{
  id: 'qz-concurrency-067', topic: 'concurrency', level: 'senior',
  q: `Thread A tạo một đối tượng, ghi các trường, rồi gán tham chiếu vào biến {{volatile}} {{published}}. Thread B đọc {{published}} != null rồi truy cập trường của đối tượng. Theo quy tắc happens-before, B chắc chắn thấy gì?`,
  options: [
    `Chỉ thấy tham chiếu không null; các trường trong đối tượng vẫn có thể là giá trị mặc định vì đối tượng được tạo trên thread khác`,
    `Mọi ghi của Thread A trước khi gán {{volatile}} (kể cả ghi trường đối tượng) đều được Thread B thấy sau khi đọc {{published}} — biến volatile tạo quan hệ happens-before`,
    `Gọi {{Thread.sleep()}} giữa việc A ghi và B đọc tạo quan hệ happens-before`,
    `Chỉ dùng {{synchronized}} mới đảm bảo thấy trạng thái mới; {{volatile}} không đủ cho safe publication`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Ghi vào biến volatile happens-before mọi đọc biến volatile sau đó trên cùng biến. Đồng thời, mọi ghi thông thường của Thread A trước volatile write cũng được Thread B thấy sau volatile read. Do đó khi B đọc {{published}} != null, đối tượng đã được khởi tạo đầy đủ và tất cả trường đều có giá trị mới nhất (safe publication).

~~~java
class Holder { int value; }
volatile Holder published;
// Thread A:
Holder h = new Holder();
h.value = 42;
published = h;       // volatile write
// Thread B:
Holder h2 = published; // volatile read
System.out.println(h2.value); // chắc chắn 42
~~~

### Vì sao đúng
Quy tắc volatile: ghi volatile happens-before đến đọc volatile sau đó trên cùng biến, đồng thời "kéo theo" mọi ghi thông thường xảy ra trước volatile write. Vì vậy B chắc chắn thấy value = 42, không phải giá trị mặc định 0.

### Vì sao các phương án sai
- **Chỉ thấy tham chiếu không null; các trường trong đối tượng vẫn có thể là giá trị mặc định**: sai, vi phạm happens-before volatile; nếu như vậy safe publication không thể dùng volatile.
- **Gọi Thread.sleep() giữa việc A ghi và B đọc tạo quan hệ happens-before**: sai, {{Thread.sleep()}} chỉ nhường CPU, không tạo quan hệ happens-before giữa các thread.
- **Chỉ dùng synchronized mới đảm bảo thấy trạng thái mới; volatile không đủ cho safe publication**: sai, {{volatile}} **đủ** để công bố tham chiếu đối tượng an toàn (sau khi ghi các trường xong); {{synchronized}} cũng làm được nhưng nặng hơn.

> Senior tip: safe publication là nền tảng để đối tượng chia sẻ đa thread không bị thấy "bán thành" (trường chưa ghi, tham chiếu null…). Luôn khởi tạo xong đối tượng mới gán vào biến volatile, hoặc dùng các lớp trong {{java.util.concurrent}} đã tự xử lý.`
},
{
  id: 'qz-concurrency-068', topic: 'concurrency', level: 'mid',
  q: `Ứng dụng thực hiện công việc tính toán nặng (CPU-bound, mã hóa băm, không chặn I/O) trên máy 8 lõi. Kích thước luồng pool phù hợp nhất để đạt throughput cao nhất?`,
  options: [
    `8 luồng (gần bằng số lõi CPU, {{Runtime.getRuntime().availableProcessors()}})`,
    `200 luồng theo quy tắc Little's Law (throughput × thời gian phản hồi)`,
    `1 luồng, vì CPU chỉ thực hiện một luồng tại một thời điểm`,
    `1000 luồng, mỗi task một luồng để không có task nào bị chờ`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Công việc CPU-bound chiếm CPU toàn thời gian thực thi. Thêm luồng hơn số lõi không tăng tốc tính toán, chỉ gây chuyển ngữ ngữ cảnh (context switch) và tranh chấp cache, thậm chí chậm hơn. Pool bằng số lõi (ví dụ 8) là tối ưu; quy tắc Little's Law (concurrency = throughput × thời gian response) dùng cho công việc chặn I/O, không phải tính toán thuần CPU.

~~~java
int cores = Runtime.getRuntime().availableProcessors(); // ví dụ 8
ExecutorService ex = Executors.newFixedThreadPool(cores); // CPU-bound
~~~

### Vì sao đúng
Mỗi lõi CPU thực hiện tốt nhất một luồng tính toán tại một thời điểm. 8 luồng trên 8 lõi saturate CPU mà không gây quá nhiều context switch.

### Vì sao các phương án sai
- **200 luồng theo quy tắc Little's Law**: sai, Little's Law tính luồng cần cho công việc **chặn I/O** (task chiếm luồng khi chờ DB/HTTP), không áp dụng tính toán thuần CPU.
- **1 luồng**: sai, 1 luồng bỏ lõi còn lại, throughput thấp.
- **1000 luồng**: sai, 1000 platform thread tốn bộ nhớ (stack), chuyển ngữ ngữ cảnh đắt, không cần thiết cho CPU-bound.

> Senior tip: trước khi đặt kích thước pool, hãy phân loại task: CPU-bound (tính toán) → pool ≈ số lõi; I/O-bound (chờ DB, HTTP) → pool lớn hơn số lõi (dựa trên Little's Law) hoặc dùng virtual thread cho mỗi task (Java 21+).`
},
{
  id: 'qz-concurrency-069', topic: 'concurrency', level: 'mid',
  q: `Bước gọi API có thể thất bại, bạn muốn trả về giá trị mặc định "fallback" thay để ném exception. Code và phân tích nào đúng?`,
  options: [
    `{{exceptionally}} chỉ chạy khi bước trước thành công và trả về kết quả đó`,
    `{{exceptionally}} trả về {{CompletableFuture<Void>}}, không mang giá trị về`,
    `{{exceptionally}} phải kèm {{thenApply}} mới hoạt động`,
    `{{exceptionally}} nhận Throwable, trả "fallback" khi bước trước thất bại; {{join()}} nhận "fallback"`
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{exceptionally}} nhận hàm {{Function<Throwable, ? extends T>>}}; chỉ được gọi khi stage trước hoàn thành excepcional. Nó trả về giá trị thay thế, làm stage hoàn thành bình thường (không ném). {{join()}} nhận giá trị thay thế.

### Vì sao đúng
Stage trước ném exception → {{exceptionally}} được invoke với Throwable đó, hàm trả "fallback" → stage hoàn thành với giá trị "fallback" → {{join()}} trả "fallback".

### Vì sao các phương án sai
- **{{exceptionally}} chỉ chạy khi bước trước thành công**: sai, ngược lại, {{exceptionally}} chỉ chạy khi thất bại; khi thành công thì {{thenApply}}/v.v. không bị ngắt bởi exceptionally.
- **{{exceptionally}} trả về CompletableFuture<Void>**: sai, {{exceptionally}} giữ kiểu kết quả {{T}} (trong ví dụ là {{String}}), không phải {{Void}}.
- **{{exceptionally}} phải kèm {{thenApply}} mới hoạt động**: sai, {{exceptionally}} tự hoạt động độc lập, không cần {{thenApply}}.

> Senior tip: nếu muốn kiểm tra cả kết quả thành công và exception cùng lúc (ví dụ ghi log lỗi rồi vẫn trả fallback), dùng {{handle((res, ex) -> ex != null ? "fallback" : res)}}. Nếu chỉ muốn chạy hiệu ứng phụ dù thành công hay thất bại (gửi metric, dọn dẹp), dùng {{whenComplete}}.`
},
{
  id: 'qz-concurrency-070', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về phương án {{compute}} của {{ConcurrentHashMap}} (đối với key có hoặc chưa có), phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Hai thread cùng gọi {{compute}} trên cùng một key được tuần tự hóa (khóa bucket chứa key), kết quả chắc chắn không bị lost update`,
    `Nếu hàm remapping trả về {{null}}, entry cho key đó sẽ bị xoá khỏi bản đồ`,
    `{{compute}} khóa **toàn bộ** bản đồ trong khi chạy hàm, nên các thread khác không thể đọc key khác`,
    `Hàm remapping có thể tự do gọi các method khác ({{get}}, {{put}}) của cùng bản đồ mà không lo deadlock`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{ConcurrentHashMap.compute}} khóa chỉ bucket/node chứa key (khóa mảnh). Hàm remapping chạy trong khi giữ khóa bucket → hai thread cùng key được tuần tự hóa, không lost update. Nếu hàm trả {{null}}, entry được xoá (quy ước đặc biệt). Bản đồ không bị khóa toàn bộ, và gọi method khác của cùng bản đồ bên trong hàm có thể gây chờ khóa chéo (deadlock) nên tránh.

~~~java
ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();
// hai thread cùng key "k", ban đầu chưa có:
map.compute("k", (key, oldValue) -> oldValue == null ? 0 : oldValue + 1);
// sau cả hai: map.get("k") == 2 (chắc chắn)
// trả null để xoá:
map.compute("k", (key, oldValue) -> null); // entry "k" bị xoá
~~~

### Vì sao đúng
- **Phương án "Hai thread cùng gọi compute trên cùng một key..."**: compute trên cùng key giữ khóa bucket trong suốt thời gian chạy hàm remapping, nên thread thứ hai không "xâm nhập" giữa lúc thread thứ nhất đọc và ghi. Kết quả chắc chắn không bị lost update.
- **Phương án "Nếu hàm remapping trả về null..."**: Javadoc của {{compute}} quy định hàm trả null ⇒ xóa mapping. Đây là cách xóa entry nguyên tử trên ConcurrentHashMap.

### Vì sao các phương án sai
- **{{compute}} khóa toàn bộ bản đồ**: sai, {{ConcurrentHashMap}} **không** khóa toàn bộ bản đồ; nhiều thread có thể thao tác các key khác song song.
- **Hàm remapping có thể tự do gọi các method khác của cùng bản đồ**: sai, hàm remapping gọi method khác của cùng bản đồ có thể dẫn đến chờ khóa chéo giữa các bucket (thread A giữ bucket 1 chờ bucket 2, thread B ngược lại) → deadlock. Javadoc khuyên không sửa bản đồ khác bên trong hàm.

> Senior tip: nếu cần cập nhật nhiều key như một đơn vị nguyên tử, {{ConcurrentHashMap}} không đủ — hãy dùng khóa ngoài hoặc cấu trúc khác; {{compute}} chỉ nguyên tử trên mỗi key riêng lẻ.`
},
{
  id: 'qz-concurrency-071', topic: 'concurrency', level: 'lead', multi: true,
  q: `Về deadlock (hai hay nhiều thread chờ vĩnh viễn lẫn nhau), phát biểu nào đúng về nguyên nhân và phòng ngừa? (Chọn 2)`,
  options: [
    `Thread A giữ khóa X chờ khóa Y, đồng thời Thread B giữ khóa Y chờ khóa X → chuỗi chờ tròn (circular wait), có thể dẫn đến deadlock`,
    `Gọi {{Thread.stop()}} trên thread đang giữ khóa là cách an toàn để giải phóng khóa và phá deadlock`,
    `Luôn lấy nhiều khóa theo thứ tự cố định trên mọi thread (ví dụ luôn khóa X trước Y) → phá vỡ điều kiện chờ tròn, phòng ngừa deadlock hiệu quả`,
    `Dùng {{ReentrantLock}} thay vì {{synchronized}} thì code tự động không bao giờ bị deadlock`,
    `Hai thread gọi {{synchronized}} trên cùng một đối tượng theo thứ tự khác nhau chắc chắn deadlock`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Deadlock cần các điều kiện (toàn quyền tài nguyên, giữ và chờ, không chiếm trước, chờ tròn). Phá bất kỳ điều kiện nào — ví dụ thứ tự khóa cố định — sẽ ngăn deadlock. {{Thread.stop()}} không an toàn (bị bỏ trực tiếp), và {{ReentrantLock}} cũng không tự ngăn deadlock (vẫn có thể lấy hai khóa theo thứ tự khác nhau).

### Vì sao đúng
- **Phương án "Thread A giữ khóa X chờ khóa Y..."**: biểu hiện điển hình của điều kiện **chờ tròn**: A giữ X chờ Y, B giữ Y chờ X → hai thread chờ vĩnh viễn.
- **Phương án "Luôn lấy nhiều khóa theo thứ tự cố định..."**: thứ tự khóa cố định làm không thể hình thành chuỗi chờ tròn → cách phòng ngừa đơn giản, hiệu quả trên production.

### Vì sao các phương án sai
- **Gọi Thread.stop() trên thread đang giữ khóa**: sai, {{Thread.stop()}} đã bị bỏ trực tiếp (deprecated): tháo khóa đột ngột có thể để đối tượng ở trạng thái bất nhất, hỏng dữ liệu.
- **Dùng ReentrantLock thay vì synchronized thì code tự động không bao giờ bị deadlock**: sai, {{ReentrantLock}} cũng có deadlock nếu hai thread lấy hai khóa theo thứ tự khác nhau; nó chỉ thêm {{tryLock()}} có timeout, không tự động ngăn deadlock.
- **Hai thread gọi synchronized trên cùng một đối tượng theo thứ tự khác nhau chắc chắn deadlock**: sai, cùng một đối tượng có một monitor, chỉ một thread giữ được, thread kia chờ (không deadlock vì không có chuỗi chờ tròn trên hai đối tượng).

> Senior tip: ngoài thứ tự khóa, hãy dùng {{tryLock(timeout)}} để không chờ vĩnh viễn, và giảm thời gian giữ khóa (không gọi I/O chặn bên trong khóa) để giảm rủi ro deadlock.`
},
{
  id: 'qz-concurrency-072', topic: 'concurrency', level: 'senior',
  q: `Virtual thread trên Java 21 chạy đoạn code bên trong khối {{synchronized}} thực hiện I/O chặn (ví dụ gọi API chậm). Điều gì xảy ra với luồng carrier?`,
  options: [
    `Virtual thread bị unmount, luồng carrier chạy virtual thread khác trong lúc chờ I/O`,
    `{{synchronized}} không ảnh hưởng virtual thread, chúng luôn unmount khi chặn I/O`,
    `Virtual thread bị "pin" (gán bó) vào luồng carrier trong suốt thời gian trong {{synchronized}}; carrier không chạy virtual thread khác được trong khoảng đó → giảm hiệu năng`,
    `Virtual thread tự động chuyển sang dùng {{ReentrantLock}} khi phát hiện chặn I/O`
  ],
  answer: 2,
  explain: `**Tóm tắt:** Virtual thread được "pin" (gán bó) vào luồng carrier khi thực hiện code trong khối/method {{synchronized}} (hoặc một số native method). Khi pinned, carrier không thể unmount virtual thread để chạy virtual thread khác → nếu virtual thread chặn I/O lâu, carrier bị kẹt, giảm sức mạnh của virtual thread (số lượng virtual thread chạy song song thực tế giảm). Dùng {{ReentrantLock}} hoặc các khóa trong {{java.util.concurrent.locks}} không pin virtual thread.

### Vì sao đúng
Khóa monitor {{synchronized}} yêu cầu virtual thread ở lại luồng carrier cho đến khi rời khỏi khối; trong khoảng đó carrier bị chiếm giữ. Đây là lý do Project Loom khuyên tránh {{synchronized}} khi xử lý nhiều I/O chặn trên virtual thread.

### Vì sao các phương án sai
- **Virtual thread bị unmount, luồng carrier chạy virtual thread khác**: sai, chỉ đúng khi virtual thread chặn trên thao tác **không pin** (ví dụ {{Thread.sleep}}, {{BlockingQueue}} thân thiện với virtual thread). Trong {{synchronized}} thì bị pin.
- **{{synchronized}} không ảnh hưởng virtual thread, chúng luôn unmount khi chặn I/O**: sai, {{synchronized}} chính là nguyên nhân pin virtual thread.
- **Virtual thread tự động chuyển sang dùng ReentrantLock khi phát hiện chặn I/O**: sai, JVM không tự động chuyển đổi; lập trình viên phải chọn khóa thích hợp.

> Senior tip: với virtual thread xử lý nhiều I/O chặn, hãy tránh giữ {{synchronized}} trong suốt thời gian chặn; ưu tiên {{ReentrantLock}} (không pin) hoặc cấu trúc {{java.util.concurrent}}. Chỉ pin trong khoảng thời gian ngắn, không bao giờ giữ khóa khi gọi HTTP/DB.`
},
{
  id: 'qz-concurrency-073', topic: 'concurrency', level: 'senior',
  q: `Lớp có hai method: {{synchronized static void a()}} và {{synchronized void b()}}. Thread 1 gọi {{a()}}, thread 2 gọi {{b()}} cùng lúc. Hai thread có chặn nhau không?`,
  options: [
    `Không chặn: method static khóa đối tượng {{Class}}, method instance khóa {{this}} (instance hiện tại), hai khóa khác nhau`,
    `Có, vì cả hai đều là synchronized nên dùng cùng một khóa`,
    `Chỉ chặn khi cả hai gọi trên cùng một instance`,
    `{{synchronized static}} không tồn tại trong Java`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{synchronized}} method instance khóa trên bản thân đối tượng {{this}}; {{synchronized static}} method khóa đối tượng {{Class}} của lớp. Hai khóa khác nhau → thread 1 gọi {{a()}} (khóa Class), thread 2 gọi {{b()}} (khóa this) không chặn nhau. Chỉ chặn nếu cả hai cùng static (cùng khóa Class) hoặc cùng instance (cùng khóa this).

### Vì sao đúng
Hai method sử dụng hai monitor khác nhau (Class object vs this), nên có thể chạy song song mà không chặn lẫn nhau.

### Vì sao các phương án sai
- **Có, vì cả hai đều là synchronized nên dùng cùng một khóa**: sai, hai method dùng hai khóa khác nhau (Class vs this).
- **Chỉ chặn khi cả hai gọi trên cùng một instance**: sai, nếu cùng instance và cả hai instance method thì chặn; nhưng đây là static vs instance → khác khóa, chạy song song.
- **{{synchronized static}} không tồn tại trong Java**: sai, {{synchronized static}} hoàn toàn hợp lệ.

> Senior tip: nhầm lẫn khóa static và instance là nguyên nhân đằng sau nhiều lỗi "chia sẻ trạng thái static không được bảo vệ đúng" — state static nên dùng khóa trên Class (hoặc lớp wrapper chuyên dụng), không phải khóa this.`
},
{
  id: 'qz-concurrency-074', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về {{ExecutorService}}, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `{{execute()}} trả về {{Future}} để caller lấy kết quả`,
    `{{submit()}} trả về {{Future}}; exception của task ném ra khi gọi {{Future.get()}} (bao trong {{ExecutionException}}); {{execute()}} không trả Future, exception gửi đến {{UncaughtExceptionHandler}}`,
    `{{shutdown()}} huỷ ngay task đang chạy và không cho thêm task mới`,
    `{{newSingleThreadExecutor()}} chạy task tuần tự, một lúc chỉ một task`,
    `FixedThreadPool(4) với 100 task và hàng đợi không giới hạn: 60 task bị từ chối ngay`
  ],
  answer: [1, 3],
  explain: `**Tóm tắt:** {{submit()}} trả về {{Future}} để caller lấy kết quả hoặc bắt exception (bị bao trong {{ExecutionException}}); {{execute()}} không trả về và exception của task gửi đến {{UncaughtExceptionHandler}} của thread. {{newSingleThreadExecutor()}} có một luồng worker, task chạy tuần tự một lúc một cái. {{shutdown()}} không huỷ task đang chạy, chỉ không nhận task mới.

### Vì sao đúng
- **Phương án "submit() trả về Future..."**: đây là khác biệt thực tế giữa {{submit}} và {{execute}} về cách báo lỗi.
- **Phương án "newSingleThreadExecutor() chạy task tuần tự..."**: single-thread executor đảm bảo thứ tự thực thi và không tranh chấp trên trạng thái dùng chung trong task.

### Vì sao các phương án sai
- **{{execute()}} trả về {{Future}}**: sai, {{execute()}} trả {{void}}, không có {{Future}}.
- **{{shutdown()}} huỷ ngay task đang chạy**: sai, {{shutdown()}} chỉ chặn task mới, task đã nộp và đang chạy vẫn được hoàn thành (muốn dừng phải {{shutdownNow()}}).
- **FixedThreadPool(4) với 100 task và hàng đợi không giới hạn: 60 task bị từ chối ngay**: sai, với hàng đợi không giới hạn (mặc định của FixedThreadPool), 100 task đều được nhận, 60 task đợi trong hàng, không bị từ chối ngay.

> Senior tip: chọn executor theo mục đích: single-thread khi cần thứ tự, fixed pool khi cần giới hạn số luồng đồng thời, cached/virtual-thread-per-task cho task ngắn hạn hoặc I/O chặn.`
},
{
  id: 'qz-concurrency-075', topic: 'concurrency', level: 'mid',
  q: `Dùng {{ExecutorService}} để chạy task ném exception. Sự khác biệt thực tế giữa {{execute(task)}} và {{submit(task)}} về cách báo lỗi là gì?`,
  options: [
    `{{execute()}} ném exception ngay trên luồng gọi, còn {{submit()}} swallow exception`,
    `{{submit()}} trả về {{Future}}; exception của task chỉ ném ra khi gọi {{Future.get()}} (bị bao trong {{ExecutionException}}); {{execute()}} gửi exception đến {{UncaughtExceptionHandler}} của thread`,
    `Cả hai đều swallow exception, caller không bao giờ biết`,
    `{{execute()}} an toàn hơn {{submit()}} vì tự bắt exception`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{execute(task)}} chạy task và nếu ném exception không bắt được, JVM gửi exception đến {{UncaughtExceptionHandler}} của worker thread (thường in stack trace, không lan đến caller). {{submit(task)}} trả về {{Future}}; exception bị bắt và lưu trong Future, chỉ ném ra (bao trong {{ExecutionException}}) khi caller gọi {{future.get()}}.

~~~java
ExecutorService ex = Executors.newSingleThreadExecutor();
ex.execute(() -> { throw new RuntimeException("boom"); }); // UncaughtExceptionHandler
Future<?> f = ex.submit(() -> { throw new RuntimeException("boom"); });
f.get(); // ném ExecutionException, nguyên nhân là RuntimeException("boom")
~~~

### Vì sao đúng
{{submit}} gói task trong một Future, nên exception không làm worker thread chết mà được lưu lại để caller lấy qua {{get()}}. {{execute}} không có cách nào cho caller nhận exception này.

### Vì sao các phương án sai
- **{{execute()}} ném exception ngay trên luồng gọi**: sai, {{execute()}} không ném exception ngược lại luồng gọi.
- **Cả hai đều swallow exception, caller không bao giờ biết**: sai, không swallow vĩnh viễn; {{submit}} lưu vào Future, {{execute}} gửi đến UncaughtExceptionHandler.
- **{{execute()}} an toàn hơn {{submit()}} vì tự bắt exception**: sai, {{execute()}} không "an toàn hơn", chỉ khác cơ chế báo lỗi và phù hợp khi không cần lấy kết quả.

> Senior tip: nếu dùng {{execute()}} và task ném exception, hãy đảm bảo có UncaughtExceptionHandler hoặc wrapper try/catch bên trong task, không thì lỗi dễ bị bỏ qua trên production.`
}
,
{
  id: 'qz-concurrency-076', topic: 'concurrency', level: 'senior',
  q: `Bạn có ba lời gọi API bất đồng bộ trả về {{CompletableFuture<User>}} là {{f1}}, {{f2}}, {{f3}}. Muốn chờ cả ba xong rồi mới xử lý, và cuối cùng lấy được danh sách ba {{User}}. Cách nào đúng?
~~~java
CompletableFuture<User> f1 = goiApi("A");
CompletableFuture<User> f2 = goiApi("B");
CompletableFuture<User> f3 = goiApi("C");
// ... ở đây?
~~~`,
  options: [
    `{{allOf(f1, f2, f3).thenApply(list -> ...)}} — {{allOf}} trả về danh sách ba {{User}} nên chỉ cần biến đổi một lần`,
    `{{thenCompose(f1, f2, f3)}} — gộp cả ba future thành một future {{User}} duy nhất`,
    `{{allOf(f1, f2, f3).thenApply(v -> List.of(f1.join(), f2.join(), f3.join()))}} — {{allOf}} chỉ báo "tất cả đã xong" (kiểu {{Void}}), rồi {{join}} từng future (lúc này đã hoàn tất) để lấy giá trị`,
    `Phải gọi {{f1.join(); f2.join(); f3.join();}} tuần tự; {{CompletableFuture}} không có cơ chế chờ nhiều future cùng lúc`
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{CompletableFuture.allOf(...)}} trả về {{CompletableFuture<Void>}} — nó chỉ hoàn thành khi **mọi** future con đã xong, **không** mang theo kết quả. Vì vậy phải {{join}} (hoặc {{get}}) từng future con bên trong bước xử lý; do lúc đó chúng đã hoàn tất nên {{join}} trả về ngay.

### Vì sao đúng
- {{allOf}} dùng để "chờ tất cả" (barrier), kiểu kết quả là {{Void}}. Sau khi {{allOf(...).thenApply(...)}}, cả ba future đã xong, nên {{f1.join()}}, {{f2.join()}}, {{f3.join()}} trả về tức thì. Cách này chờ **song song** (ba lời gọi chạy đồng thời), không phải tuần tự.

~~~java
CompletableFuture<Void> done = CompletableFuture.allOf(f1, f2, f3);
List<User> users = done.thenApply(v -> List.of(f1.join(), f2.join(), f3.join())).join();
~~~

### Vì sao các phương án sai
- **{{allOf}} trả danh sách User**: sai, {{allOf}} trả {{CompletableFuture<Void>}}, không có sẵn ba {{User}} để biến đổi.
- **{{thenCompose(f1, f2, f3)}}**: sai, {{thenCompose}} là toán tử **hai** đối số dùng để nối chuỗi (một future trả về future khác), không nhận ba future và không trả về danh sách.
- **Phải gọi join tuần tự; CompletableFuture không có cơ chế chờ nhiều future cùng lúc**: sai, {{allOf}} chính là cơ chế chờ nhiều future cùng lúc; join tuần tự vẫn đúng nhưng không phải "duy nhất" và không tận dụng được chờ song song.

> Senior tip: nếu cần **gộp kết quả của 2 future** thành một, dùng {{thenCombine}} (hoặc {{thenAcceptBoth}}); từ 3 future trở lên, {{allOf}} + {{join}} từng cái là cách gọn và dễ đọc. Đừng gọi {{join}} trên từng future **trước** {{allOf}} nếu bạn muốn chúng chạy song song — hãy để {{allOf}} làm barrier.`
},
{
  id: 'qz-concurrency-077', topic: 'concurrency', level: 'senior', multi: true,
  q: `Một bộ đếm được 16 thread tăng hàng triệu lần mỗi giây (ghi rất nhiều, thỉnh thoảng mới đọc để hiển thị lên màn hình). Những phát biểu nào đúng về việc chọn công cụ? (Chọn 2)`,
  options: [
    `{{LongAdder}} thường cho throughput cao hơn {{AtomicLong}} khi tranh chấp lớn, vì nó chia thành nhiều ô đếm (cell) theo thread rồi cộng dồn khi đọc; đổi lại {{sum()}}/{{longValue()}} chỉ là giá trị xấp xỉ tại thời điểm gọi`,
    `{{AtomicLong.incrementAndGet()}} luôn nhanh hơn {{LongAdder}} trong mọi trường hợp vì chỉ dùng một biến trên một cache-line duy nhất`,
    `{{synchronized}} bao quanh {{counter++}} cho kết quả chính xác tuyệt đối, nhưng dưới tranh chấp cao thường chậm hơn {{AtomicLong}}/{{LongAdder}} vì buộc mọi thread xếp hàng qua một khóa`,
    `{{LongAdder.sum()}} luôn khớp chính xác với số lần tăng tại mọi thời điểm, kể cả khi thread khác đang tăng dở`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Khi ghi rất nhiều và tranh chấp cao, {{LongAdder}} tản mát các ô đếm theo thread (giảm va chạm cache-line) nên nhanh hơn {{AtomicLong}}; cái giá phải trả là {{sum()}} chỉ **xấp xỉ** (cộng dồn các ô tại thời điểm đọc). {{synchronized}} đúng nhưng serialize mọi thread nên chậm hơn dưới tải cao.

### Vì sao đúng
- **Phương án "LongAdder thường cho throughput cao hơn AtomicLong..."**: {{LongAdder}} bên trong là mảng {{Cell}}; mỗi thread tăng trên ô riêng (giảm false sharing), lúc cần đọc mới cộng tất cả ô lại. Vì phép đọc không đồng bộ với các phép tăng đang diễn ra, {{sum()}} là ảnh chụp xấp xỉ.
- **Phương án "synchronized bao quanh counter++ cho kết quả chính xác tuyệt đối..."**: {{synchronized}} chỉ cho một thread vào khối tại một thời điểm; 16 thread phải chờ lần lượt, throughput thấp hơn cơ chế CAS/striping.

### Vì sao các phương án sai
- **{{AtomicLong.incrementAndGet()}} luôn nhanh hơn LongAdder trong mọi trường hợp**: sai, {{AtomicLong}} dùng **một** ô duy nhất; dưới tranh chấp cao, nhiều core cùng ghi một cache-line gây contention (cache-line ping-pong), thường **chậm hơn** {{LongAdder}}, không phải nhanh hơn trong mọi trường hợp.
- **{{LongAdder.sum()}} luôn khớp chính xác với số lần tăng tại mọi thời điểm**: sai, {{sum()}} **không** chính xác tuyệt đối khi có thread đang tăng; nó là giá trị gần đúng (eventually consistent). Cần chính xác tuyệt đối thì dùng {{synchronized}}/{{AtomicLong}} và chấp nhận đánh đổi throughput.

> Senior tip: chọn theo tải: ghi ít/đọc nhiều cần chính xác → {{AtomicLong}}; ghi cực nhiều, chỉ cần số liệu tổng để theo dõi (metrics, rate) → {{LongAdder}}. Đừng dùng {{LongAdder}} cho số dư tài khoản hay tồn kho, vì {{sum()}} có thể lệch so với thực tế tại một thời điểm.`
},
{
  id: 'qz-concurrency-078', topic: 'concurrency', level: 'senior',
  q: `Một hàng đợi đơn giản dùng {{wait}}/{{notify}}. Thread tiêu thụ chờ khi hàng đợi rỗng. Đoạn code sau có lỗi gì, và sửa thế nào?
~~~java
synchronized (lock) {
    if (queue.isEmpty()) {   // <-- nghi vấn
        lock.wait();
    }
    item = queue.poll();
}
~~~`,
  options: [
    `Dùng {{if}} là đủ, vì {{wait()}} chỉ thức dậy khi có {{notify()}} gọi đúng lock, không bao giờ có tình huống khác`,
    `Phải dùng {{while (queue.isEmpty()) lock.wait();}} — kiểm tra lại điều kiện trong vòng lặp để chống tỉnh dậy giả (spurious wakeup) và trường hợp thread khác đã lấy mất phần tử trước khi mình chạy`,
    `Giữ {{if}} nhưng đổi thành {{lock.wait(1000)}} để không phải chờ vô hạn, timeout sửa được logic điều kiện`,
    `Bỏ {{synchronized}}, thay {{wait}}/{{notify}} bằng {{Thread.sleep(10)}} cho đơn giản, vòng lặp sleep đủ đồng bộ`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Điều kiện chờ phải được kiểm tra trong vòng {{while}}, không phải {{if}}. Lý do: (1) {{wait()}} có thể "tỉnh dậy giả" (spurious wakeup) — thức dậy mà không ai {{notify}}; (2) khi được {{notify}}, có thể một consumer khác đã nhanh tay lấy phần tử, nên điều kiện vẫn chưa thỏa. {{while}} bảo đảm chỉ đi tiếp khi thực sự có dữ liệu.

### Vì sao đúng
~~~java
synchronized (lock) {
    while (queue.isEmpty()) {
        lock.wait();          // nhả lock, chờ; tỉnh dậy thì kiểm tra lại
    }
    item = queue.poll();      // chắc chắn có phần tử
}
~~~
Vòng {{while}} sau khi tỉnh dậy sẽ kiểm tra lại {{queue.isEmpty()}}; nếu vẫn rỗng (do spurious wakeup hoặc consumer khác) thì chờ tiếp.

### Vì sao các phương án sai
- **Dùng if là đủ, vì wait() chỉ thức dậy khi có notify()**: sai, bỏ qua spurious wakeup và tình huống nhiều consumer; {{poll()}} có thể trả {{null}} hoặc logic hỏng.
- **Giữ if nhưng đổi thành wait(1000)**: sai, timeout chỉ giới hạn thời gian chờ, **không** sửa logic kiểm tra điều kiện; vẫn lỗi khi tỉnh dậy mà hàng đợi rỗng.
- **Bỏ synchronized, thay wait/notify bằng Thread.sleep(10)**: sai, bận rộn chờ (busy-wait) lãng phí CPU, lại không được đồng bộ đúng (đọc/ghi queue ngoài khóa), dễ bỏ sót tín hiệu.

> Senior tip: quy tắc vàng: {{while (điều-kiện-chưa-thỏa) wait();}}. Luôn {{notify}} trong khi giữ cùng một {{lock}} mà consumer dùng để {{wait}}, và chỉ {{notify}} khi thực sự có thay đổi trạng thái ({{notifyAll}} khi có nhiều điều kiện khác nhau).`
},
{
  id: 'qz-concurrency-079', topic: 'concurrency', level: 'senior',
  q: `Bạn nộp một task gọi API đối tác qua socket, đọc dữ liệu bằng {{InputStream.read()}} cổ điển (không bắt {{InterruptedException}}), vào một {{ExecutorService}}, rồi gọi {{future.cancel(true)}} khi task đang bị chặn trong {{read()}}. Điều gì xảy ra?`,
  options: [
    `{{cancel(true)}} gửi interrupt tới worker thread, nhưng {{read()}} chặn I/O cổ điển không phản hồi interrupt (không ném {{InterruptedException}}), nên thread vẫn kẹt cho tới khi {{read()}} trả về; muốn dừng chắc chắn phải đóng socket hoặc đặt timeout đọc`,
    `{{cancel(true)}} luôn giải phóng thread ngay lập tức và tự đóng socket, nên không cần timeout hay đóng thủ công`,
    `{{cancel(true)}} chỉ đặt cờ, không gửi interrupt, nên task vẫn chạy đến hết regardless of interrupt`,
    `{{read()}} ném {{InterruptedException}} nên task dừng ngay khi {{cancel(true)}} được gọi`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{future.cancel(true)}} gửi **interrupt** tới thread đang chạy task. Interrupt chỉ có tác dụng tại các điểm chặn "thân thiện interrupt" ({{Thread.sleep}}, {{wait}}, {{BlockingQueue.take}}…). {{InputStream.read()}} trên socket cổ điển **không** phản hồi interrupt, nên thread vẫn kẹt; phải đóng socket (đặt {{SO_TIMEOUT}}/{{socket.setSoTimeout}}) hoặc dùng cơ chế hủy của thư viện HTTP.

### Vì sao đúng
Interrupt là **cờ**, không phải lệnh "giết thread". Code phải chủ động kiểm tra cờ hoặc đang chặn trong method chịu interrupt thì mới dừng. Socket read cổ điển không thuộc nhóm đó, nên interrupt bị "bỏ qua" cho đến khi có dữ liệu về.

### Vì sao các phương án còn lại sai
- **Đóng socket / giải phóng ngay**: {{cancel(true)}} không tự đóng socket và không đảm bảo thread thoát; tài nguyên I/O vẫn treo.
- **cancel(true) chỉ đặt cờ không gửi interrupt**: nhầm với {{cancel(false)}}; {{cancel(true)}} **có** gửi interrupt.
- **read() ném InterruptedException**: {{InputStream.read()}} cổ điển không khai báo {{InterruptedException}}; chỉ các method chặn thân thiện interrupt mới ném.

> Senior tip: với I/O có thể treo, hãy đặt timeout ({{socket.setSoTimeout}}, {{HttpClient}} timeout) và dùng try-with-resources để đóng kết nối; khi hủy, đóng hẳn nguồn I/O để thread thoát. Đừng dựa vào interrupt cho mọi loại chặn.`
},
{
  id: 'qz-concurrency-080', topic: 'concurrency', level: 'senior',
  q: `Một class có {{private volatile int[] counters = new int[8];}}. Nhiều thread cùng tăng {{counters[i]++}} cho các {{i}} khác nhau, một thread khác đọc để hiển thị. Nhận định nào đúng?`,
  options: [
    `{{volatile}} chỉ áp lên **tham chiếu** mảng (bản thân object mảng), không áp lên từng phần tử; {{counters[i]++}} vẫn là đọc-cộng-ghi không nguyên tử, không thread-safe → cần {{AtomicInteger[]}}/{{LongAdder[]}} hoặc {{synchronized}}`,
    `{{volatile int[]}} làm mọi phần tử trở nên volatile nên {{counters[i]++}} an toàn`,
    `Đọc {{counters[i]}} luôn thấy giá trị mới nhất và {{++}} là nguyên tử nhờ volatile`,
    `Phải viết {{volatile int counters[]}} mới đúng cú pháp; {{volatile int[] counters}} là lỗi biên dịch`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Mảng trong Java là một object; {{volatile}} trên biến mảng chỉ bảo đảm visibility cho **tham chiếu** (ví dụ gán {{counters = new int[...]}}), **không** làm từng ô {{counters[i]}} trở nên volatile. Do đó {{counters[i]++}} vẫn là ba bước đọc–cộng–ghi, hai thread cùng {{i}} sẽ lost update, và đọc/ghi phần tử không có happens-before.

### Vì sao đúng
Muốn từng ô an toàn: dùng {{AtomicInteger[]}} (mỗi ô là một counter nguyên tử), hoặc {{LongAdder[]}} khi ghi nhiều, hoặc khóa {{synchronized}} quanh thao tác trên mảng.

### Vì sao các phương án còn lại sai
- **volatile làm phần tử volatile**: hiểu sai phạm vi; {{volatile}} gắn với biến tham chiếu, không "lan" vào bên trong object mảng.
- **++ nguyên tử / luôn thấy mới nhất**: {{volatile}} không làm {{++}} nguyên tử; các phần tử không volatile nên không có visibility guarantee.
- **Lỗi cú pháp**: cả {{volatile int[] counters}} lẫn {{volatile int counters[]}} đều biên dịch được; {{volatile}} luôn áp cho tham chiếu.

> Senior tip: đây là bẫy kinh điển khi "thêm volatile vào mảng" để mong thread-safe. Cần thread-safe từng ô: đổi sang mảng lớp nguyên tử, hoặc gom vào một object có khóa. Nếu chỉ cần công bố an toàn một mảng đã tạo xong (không sửa phần tử), {{volatile}} tham chiếu + khởi tạo đầy đủ trước khi gán là đủ.`
},
{
  id: 'qz-concurrency-081', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về {{BlockingQueue}} (hàng đợi an toàn đa luồng, có thể chờ khi đầy hoặc rỗng) trong {{java.util.concurrent}}, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `{{LinkedBlockingQueue}} không truyền capacity sẽ tạo hàng đợi **không giới hạn** (dùng {{Integer.MAX_VALUE}}); nếu producer nhanh hơn consumer, hàng đợi phình to và có thể gây {{OutOfMemoryError}}`,
    `{{ArrayBlockingQueue}} có dung lượng cố định; khi đầy, {{put()}} chờ cho đến khi có chỗ, còn {{offer()}} trả về {{false}} ngay`,
    `{{offer()}} luôn chờ nếu hàng đợi đầy, giống hệt {{put()}}`,
    `{{LinkedBlockingQueue}} luôn giới hạn số phần tử bằng số lõi CPU`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{LinkedBlockingQueue}} không capacity là **vô hạn** (rủi ro OOM nếu producer vượt consumer). {{ArrayBlockingQueue}} bắt buộc capacity cố định; {{put()}} **chặn** khi đầy, còn {{offer()}} **không chặn**, trả {{false}} ngay. Đây là khác biệt then chốt khi thiết kế pipeline.

### Vì sao đúng
- **A**: constructor mặc định của {{LinkedBlockingQueue}} dùng {{Integer.MAX_VALUE}}; hàng đợi lớn dần tùy tốc độ, không có cơ chế từ chối → nguy cơ cạn heap.
- **B**: {{put()}} chờ chỗ trống (blocking), {{offer()}} thử ngay và trả {{false}} nếu đầy (non-blocking); ngoài ra còn {{offer(e, timeout)}} và {{poll()}} (chờ khi rỗng).

### Vì sao các phương án còn lại sai
- **offer chờ giống put**: sai, {{offer()}} không chờ; muốn chờ dùng {{put()}}.
- **giới hạn theo số CPU**: không có quy tắc này; muốn giới hạn phải truyền capacity cụ thể cho {{LinkedBlockingQueue}}.

> Senior tip: luôn đặt capacity cho hàng đợi trong hệ thống thật (backpressure). Hàng đợi vô hạn biến quá tải thành "chậm dần + OOM" thay vì từ chối sớm; kết hợp {{CallerRunsPolicy}} hoặc hàng đợi có giới hạn để ép giảm tải về producer.`
},
{
  id: 'qz-concurrency-082', topic: 'concurrency', level: 'senior',
  q: `Bạn dùng {{StampedLock}} cho cấu trúc đọc nhiều ghi ít. Đoạn code nào dùng chế độ **optimistic read** đúng?`,
  options: [
    `long s = lock.optimisticRead(); đọc dữ liệu; lock.unlock(s);`,
    `long s = lock.readLock(); đọc dữ liệu; lock.unlockRead(s); rồi mới kiểm tra {{validate(s)}}`,
    `long s = lock.optimisticRead(); đọc dữ liệu vào biến cục bộ; if (!lock.validate(s)) { s = lock.readLock(); đọc lại; } ... cuối cùng unlockRead nếu đã readLock;`,
    `{{optimisticRead()}} trả về một lock thật sự, đọc xong phải {{unlock()}}`
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{optimisticRead()}} trả về một **stamp** (con số), **không** khóa gì và **không** loại trừ writer. Bạn đọc dữ liệu vào biến cục bộ, rồi {{validate(stamp)}} để kiểm tra không có writer nào xen vào; nếu {{validate}} thất bại, phải lùi về {{readLock()}} và đọc lại. Chỉ khi đã {{readLock()}} mới cần {{unlockRead()}}.

### Vì sao đúng
Optimistic read không chặn writer, rất nhẹ, nhưng chỉ an toàn nếu {{validate}} thành công. Mẫu chuẩn: đọc vào biến cục bộ, rồi nếu {{validate}} thất bại thì lùi về {{readLock}} và đọc lại (xem code bên dưới).

~~~java
long stamp = lock.optimisticRead();
int a = x, b = y;                 // đọc vào biến cục bộ
if (!lock.validate(stamp)) {      // có writer xen vào -> đọc lại dưới readLock
    stamp = lock.readLock();
    try { a = x; b = y; } finally { lock.unlockRead(stamp); }
}
~~~

### Vì sao các phương án còn lại sai
- **unlock(s) cho optimistic**: sai, stamp của {{optimisticRead}} không phải khóa, không được {{unlock}} (sẽ lỗi); và thiếu {{validate}} nên có thể đọc dữ liệu không nhất quán.
- **readLock rồi validate**: {{validate}} chỉ dùng cho optimistic stamp; khi đã {{readLock}} thì đã loại trừ writer, không cần {{validate}}.
- **optimisticRead trả lock thật**: hiểu sai bản chất; nó chỉ là "thử đọc không khóa", không có {{unlock}}.

> Senior tip: {{StampedLock}} không reentrant và không thay thế {{ReentrantReadWriteLock}} trong mọi tình huống; optimistic read hợp khi tỷ lệ đọc áp đảo và đoạn đọc ngắn. Luôn {{validate}} và luôn giải phóng đúng loại khóa ({{unlockRead}}/{{unlockWrite}}) trong {{finally}}.`
},
{
  id: 'qz-concurrency-083', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về đảm bảo bộ nhớ (happens-before) của field {{final}} trong Java Memory Model, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Ghi vào field final được "đóng băng" (freeze) ở cuối constructor; thread khác đọc qua một tham chiếu đã được công bố an toàn sẽ thấy đúng giá trị final đã khởi tạo, không cần thêm đồng bộ`,
    `Nếu đối tượng {{this}} "thoát" (escape) ra ngoài ngay trong constructor (ví dụ đăng ký {{this}} vào một danh sách static, hoặc truyền {{this}} cho thread khác), đảm bảo của final có thể bị phá vỡ và object có thể bị quan sát ở trạng thái chưa khởi tạo`,
    `Đảm bảo của final áp dụng cho **mọi** field (kể cả non-final) của object, nên không cần lo cho các field thường`,
    `Chỉ cần khai báo field là final là đủ an toàn đa thread, kể cả khi công bố tham chiếu qua một biến thường không đồng bộ`,
    `final chỉ là quy ước lập trình, JVM không có đảm bảo bộ nhớ (memory barrier) nào cho nó`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** JMM quy định ghi vào field final được "đóng băng" ở cuối constructor; nếu object được **công bố an toàn** (qua volatile, khóa, hoặc cấu trúc đồng bộ), thread đọc sẽ thấy giá trị final đã khởi tạo mà không cần đồng bộ thêm. Nhưng nếu {{this}} thoát ra trong lúc constructor, đảm bảo này bị phá vỡ.

### Vì sao đúng
- **A**: đây chính là "final field freeze" — nền tảng để các object bất biến (immutable) chia sẻ an toàn giữa các thread.
- **B**: this-escape làm object có thể được thread khác nhìn thấy trước khi constructor chạy xong → giá trị final có thể là mặc định (0/null). Sửa: không để {{this}} thoát trong constructor (hoàn tất khởi tạo rồi mới công bố).

### Vì sao các phương án còn lại sai
- **C**: đảm bảo final chỉ áp cho **field final**, không "lan" sang field non-final; field thường vẫn cần đồng bộ khi công bố.
- **D**: phải công bố tham chiếu **an toàn**; nếu đọc qua biến thường đang có data race, thread có thể không thấy tham chiếu hoặc thấy object chưa khởi tạo.
- **E**: sai, JMM có đảm bảo bộ nhớ thật cho final (freeze semantics), không chỉ là quy ước.

> Senior tip: immutable class nên có **tất cả** field final và không cho {{this}} thoát trong constructor. Đây là lý do các framework cảnh báo khi bạn đăng ký listener/callback ngay trong constructor.`
},
{
  id: 'qz-concurrency-084', topic: 'concurrency', level: 'senior',
  q: `Nhóm bạn định "pool hóa" virtual thread: tạo một {{ThreadPoolExecutor}} với N virtual thread cố định rồi tái sử dụng chúng cho mọi request, thay vì tạo mới mỗi task. Vì sao đây là anti-pattern?`,
  options: [
    `Virtual thread không thể đưa vào {{ThreadPoolExecutor}}, code sẽ không biên dịch`,
    `Virtual thread được thiết kế cực rẻ theo mô hình "một virtual thread cho mỗi task" ({{newVirtualThreadPerTaskExecutor}}); pool hóa (giới hạn số lượng + tái sử dụng) vô tình áp lại giới hạn của platform thread, triệt tiêu lợi ích, và không nên giữ virtual thread sống lâu dài`,
    `Pool virtual thread làm mất khả năng unmount khi chặn I/O`,
    `Mỗi virtual thread bắt buộc phải có đúng một carrier thread riêng`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Virtual thread rẻ đến mức nên tạo mới cho từng task rồi bỏ đi (mô hình thread-per-request). Cố định một pool N virtual thread rồi tái sử dụng sẽ **tái lập giới hạn** của platform thread (chỉ N task chạy cùng lúc), làm mất khả năng mở rộng theo tải; ngoài ra virtual thread không được thiết kế để sống lâu và giữ trạng thái qua nhiều task.

### Vì sao đúng
Cách dùng khuyến nghị là {{Executors.newVirtualThreadPerTaskExecutor()}}: mỗi task một virtual thread, không giới hạn cứng, tự unmount khi chặn I/O. Virtual thread vẫn có thể dùng với {{StructuredTaskScope}} hay các API khác, nhưng không "pool" như platform thread.

### Vì sao các phương án còn lại sai
- **Không biên dịch**: sai, vẫn có thể nộp virtual thread cho một executor; vấn đề là **mô hình dùng**, không phải biên dịch.
- **Mất unmount**: sai, virtual thread vẫn unmount khi chặn I/O bất kể có "pool" hay không.
- **Mỗi virtual thread một carrier riêng**: sai, virtual thread chạy trên một **pool nhỏ** carrier thread theo mô hình M:N (nhiều virtual thread dùng chung vài carrier).

> Senior tip: virtual thread hợp cho I/O-bound số lượng lớn; CPU-bound vẫn nên giới hạn theo số lõi (dùng platform thread pool). Đừng tạo pool virtual thread cố định; hãy để runtime quản lý theo mô hình per-task.`
},
{
  id: 'qz-concurrency-085', topic: 'concurrency', level: 'senior',
  q: `Một {{Executors.newFixedThreadPool(4)}} (4 worker, hàng đợi không giới hạn). Mỗi "task cha" lại nộp "task con" vào **cùng pool đó** rồi gọi {{future.get()}} để chờ kết quả. Khi có đúng 4 task cha cùng chạy, điều gì xảy ra?`,
  options: [
    `Pool tự động mở rộng thêm thread để tránh kẹt`,
    `Task con chạy song song với task cha nên không có vấn đề gì`,
    `Hàng đợi không giới hạn nên task con không bao giờ bị từ chối, mọi thứ trơn tru`,
    `Cả 4 worker đều bận chờ (block) task con, nhưng task con nằm trong hàng đợi không có worker rảnh để chạy → deadlock do cạn kiệt thread (thread starvation deadlock); pool cố định không tự tăng thread`
  ],
  answer: 3,
  explain: `**Tóm tắt:** Đây là **thread starvation deadlock** (deadlock do cạn thread), khác với deadlock theo thứ tự khóa. Bốn task cha chiếm hết 4 worker và cùng chặn ở {{get()}} chờ task con; task con xếp trong hàng đợi nhưng không còn worker rảnh → chờ vĩnh viễn. Pool cố định không tự mở rộng.

### Vì sao đúng
~~~text
worker1: task cha A -> submit con A' -> get() [chờ]
worker2: task cha B -> submit con B' -> get() [chờ]
worker3: task cha C -> submit con C' -> get() [chờ]
worker4: task cha D -> submit con D' -> get() [chờ]
hàng đợi: [A', B', C', D']  (không ai lấy ra chạy)
~~~

### Vì sao các phương án còn lại sai
- **Pool tự mở rộng**: {{newFixedThreadPool}} cố định số thread, không tăng; task con chỉ nằm chờ.
- **Task con song song với cha**: không, task cha đang **chặn** ở {{get()}}; chỉ có 4 worker nên không còn chỗ.
- **Hàng đợi không giới hạn nên trơn tru**: hàng đợi không từ chối **chính là** vấn đề — task con bị xếp chờ mãi, không ai xử lý.

> Senior tip: đừng để task trong pool con của cùng pool rồi chặn chờ. Giải pháp: dùng pool riêng cho task con, hoặc dùng {{CompletableFuture}} không chặn (thenCompose/thenCombine), hoặc {{newVirtualThreadPerTaskExecutor}} (mỗi task một thread, không cạn). Đây là lỗi production rất hay gặp với "fan-out rồi join" trên pool nhỏ.`
},
{
  id: 'qz-jvm-068', topic: 'jvm', level: 'senior',
  q: `Service dùng {{ByteBuffer.allocateDirect(100_000_000)}} cho 100 MB direct buffer. Sau một thời gian, log báo {{java.lang.OutOfMemoryError: Direct buffer memory}} mặc dù heap còn trống 2 GB. Nguyên nhân và cách xử lý đúng?`,
  options: [
    'Direct buffer cấp phát ngoài heap (native memory), không bị quản lý bởi GC; cần đặt {{-XX:MaxDirectMemorySize}} để giới hạn và dùng cleaner/try-with-resources để giải phóng sớm',
    'Direct buffer vẫn nằm trên heap, lỗi do heap quá nhỏ; tăng {{-Xmx}} là hết',
    '{{allocateDirect}} tự giải phóng khi object bị GC, không cần lo; lỗi do bug JDK',
    'Chuyển sang {{ByteBuffer.allocate}} (heap buffer) thì không bao giờ OOM'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{ByteBuffer.allocateDirect}} cấp phát bộ nhớ **ngoài heap** (native memory, thường qua {{malloc}}/{{mmap}}), không thuộc vùng GC quản lý. Khi total direct memory vượt quá limit (mặc định = {{MaxDirectMemorySize}} = heap size nếu không đặt, hoặc 64MB trên một số JDK cũ), JVM ném {{OutOfMemoryError: Direct buffer memory}} dù heap còn trống.

### Thuật ngữ
- **Direct buffer**: {{ByteBuffer}} không sao chép qua heap khi I/O (Zero-copy), hiệu năng cao cho Netty, NIO. Nhưng tốn native memory.
- **Cleaner/Reference**: direct buffer được gắn {{Cleaner}} (PhantomReference) để dọn native memory khi buffer bị GC. Nhưng GC chỉ chạy khi heap áp lực → direct buffer có thể sống lâu, tích lũy.

### Cách xử lý
1. Đặt {{-XX:MaxDirectMemorySize=512m}} (hoặc giá trị phù hợp limit container) để fail-fast và dễ quan sát.
2. Giải phóng chủ động: {{((DirectBuffer) buf).cleaner().clean()}} (JDK 9+) hoặc dùng try-with-resources với wrapper tự clean.
3. Theo dõi qua {{BufferPoolMXBean}} ("direct") hoặc NMT ({{-XX:NativeMemoryTracking=summary}}).

### Vì sao các phương án còn lại sai
- **Tăng Xmx**: heap và direct memory tách biệt; tăng heap không giải phóng direct memory, thậm chí giảm headroom cho native.
- **Tự giải phóng**: Cleaner chỉ chạy khi GC, nếu allocation rate cao mà GC không kịp thì OOM trước khi dọn.
- **Heap buffer không bao giờ OOM**: {{allocate}} vẫn dùng heap, heap đầy vẫn {{OutOfMemoryError: Java heap space}}.

> Senior tip: Netty {{PooledByteBufAllocator}} quản lý direct buffer pool, giảm allocation và leak. Luôn đặt {{MaxDirectMemorySize}} và alert khi usage > 80%. Leak direct buffer là nguyên nhân hàng đầu gây OOMKilled mà không có heap dump.`
}
,
{
  id: 'qz-jvm-069', topic: 'jvm', level: 'lead',
  q: `Thread dump ({{jstack <pid>}}) của service bị treo cho thấy 50 thread {{http-nio-8080-exec-*}} đều ở trạng thái {{BLOCKED}}, chờ monitor của cùng một object {{java.util.HashMap}} (không phải ConcurrentHashMap). Dòng nào trong dump là manh mối quan trọng nhất để tìm nguyên nhân gốc?`,
  options: [
    'Dòng {{"http-nio-8080-exec-1" #25 daemon prio=5 ... waiting for monitor entry [0x...]}} — thread đầu tiên trong danh sách',
    'Dòng {{- locked <0x...> (a java.util.HashMap)}} ở thread nào đang **RUNNABLE** và giữ lock đó — chỉ ra ai đang làm việc trong map',
    'Dòng {{java.lang.Thread.State: BLOCKED (on object monitor)}} lặp lại 50 lần — xác nhận deadlock',
    'Dòng {{at java.util.HashMap.get(HashMap.java:557)}} — stack trace cho thấy HashMap không thread-safe'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Khi nhiều thread {{BLOCKED}} chờ cùng một monitor, thread **đang giữ lock** (thường ở trạng thái {{RUNNABLE}} với dòng {{- locked <address> (a java.util.HashMap)}}) là thủ phạm. Cần xem stack trace của thread đó để biết code nào đang đọc/ghi HashMap quá lâu (ví dụ {{get}} trên map lớn, {{resize}} khi put đồng thời).

### Cách đọc thread dump (jstack)
Mỗi thread block có dạng:
~~~text
"http-nio-8080-exec-10" #34 daemon prio=5 os_prio=0 tid=0x... nid=0x... waiting for monitor entry [0x...]
   java.lang.Thread.State: BLOCKED (on object monitor)
   at java.util.HashMap.get(HashMap.java:557)
   - waiting to lock <0x0000000abcdef> (a java.util.HashMap)
~~~
Thread giữ lock sẽ có:
~~~text
"http-nio-8080-exec-1" #25 daemon prio=5 os_prio=0 tid=0x... nid=0x... runnable [0x...]
   java.lang.Thread.State: RUNNABLE
   at java.util.HashMap.putVal(HashMap.java:630)
   - locked <0x0000000abcdef> (a java.util.HashMap)
~~~

### Vì sao các phương án còn lại sai
- **Thread đầu tiên trong danh sách**: thứ tự in không có ý nghĩa ưu tiên; thread giữ lock có thể nằm ở giữa/cuối dump.
- **BLOCKED lặp lại 50 lần**: chỉ là biểu hiện, không chỉ ra nguyên nhân. Không phải deadlock (deadlock cần vòng tròn chờ nhau, jstack sẽ ghi "Found one Java-level deadlock").
- **Stack trace HashMap.get**: chỉ cho thấy nơi bị chặn, không cho thấy ai đang giữ lock và làm gì.

> Senior tip: thay HashMap bằng {{ConcurrentHashMap}} (không lock toàn bộ map) hoặc {{Collections.synchronizedMap}} (vẫn lock toàn bộ nhưng an toàn hơn HashMap đơn luồng). Nếu phải dùng HashMap, đừng share giữa thread. Dùng {{jstack -l <pid>}} để in cả lock info.`
}
,
{
  id: 'qz-jvm-070', topic: 'jvm', level: 'lead', multi: true,
  q: `Bạn cần điều tra memory leak nghi ngờ. Những tổ hợp công cụ/vào lúc nào dùng là **hợp lý**? (Chọn 2)`,
  options: [
    '{{jcmd <pid> GC.class_histogram}} ngay khi service đang chạy bình thường: xem top class theo instance count/size, phát hiện class tăng bất thường',
    '{{jmap -histo:live <pid>}} trên production load cao: ép Full GC rồi in histogram, an toàn và nhanh',
    'Heap dump ({{jcmd <pid> GC.heap_dump /path/dump.hprof}}) khi nghi leak, rồi phân tích bằng Eclipse MAT offline',
    '{{jstat -gcutil <pid> 1000}} liên tục 1 giờ để tìm leak: nếu old gen dùng tăng dần là leak',
    '{{jfr start name=leak settings=profile duration=60s}} trên production: overhead cao, chỉ dùng khi đã reproducer local'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Dùng **histogram nhẹ** ({{jcmd GC.class_histogram}}) để screening nhanh, sau đó **heap dump + MAT** để phân tích sâu. Tránh ép Full GC trên production ({{histo:live}}) và tránh JFR profile kéo dài trên production.

### Công cụ và lúc dùng
| Công cụ | Overhead | Dùng khi nào |
|---|---|---|
| {{jcmd GC.class_histogram}} | Rất thấp (không GC) | Screening hàng ngày/incident: top class, instance count, shallow size |
| {{jmap -histo}} | Thấp | Tương tự histogram; {{-histo:live}} ép Full GC — **không dùng production load cao** |
| {{jcmd GC.heap_dump}} | Cao (GC + ghi disk) | Khi đã nghi ngờ leak cụ thể; phân tích offline bằng MAT (dominator tree, path to GC roots) |
| {{jstat -gcutil}} | Rất thấp | Theo dõi xu hướng heap/GC theo thời gian; **không chỉ ra class nào leak** |
| JFR ({{profile}} settings) | Trung bình-cao | Reproduce local/staging; **không chạy profile production** (dùng {{default}} settings nếu cần) |

### Vì sao các phương án còn lại sai
- **histo:live trên production load cao**: ép Full GC stop-the-world, có thể gây latency spike hoặc treo service. Chỉ dùng khi đã xác nhận an toàn.
- **jstat tìm leak**: chỉ thấy heap dùng tăng; không biết object nào, ai giữ. Cần histogram/dump.
- **JFR profile production**: {{settings=profile}} bật nhiều event (allocation, lock, GC chi tiết) → overhead 5-15%+, rủi ro làm chậm production. Chỉ dùng {{default}} (overhead ~1%) nếu bắt buộc.

> Senior tip: quy trình chuẩn: 1) {{jcmd GC.class_histogram}} 2 lần cách nhau 30 phút so sánh delta → class nào tăng đều là nghi phạm. 2) Heap dump production (đảm bảo disk đủ). 3) MAT: Leak Suspects → Dominator Tree → Path to GC Roots. 4) Fix code (clear cache, remove listener, bound collection).`
}
,
{
  id: 'qz-jvm-071', topic: 'jvm', level: 'senior',
  q: `Service Java 17 chạy trong Kubernetes (limit 4GB RAM). Bạn thấy {{kubectl top pod}} báo memory 3.8GB, nhưng heap used trong Grafana (Micrometer/JMX) chỉ 1.2GB. Phần chênh 2.6GB này chứa gì, và công cụ nào xem chi tiết nhất?`,
  options: [
    'Chỉ chứa Metaspace; xem bằng {{jcmd <pid> VM.metaspace}}',
    'Chỉ chứa thread stack; xem bằng {{jstack}} đếm số thread',
    'Chứa **native memory**: Metaspace, thread stack, Code Cache, Direct Buffer, GC structures, JNI/malloc. Xem chi tiết nhất bằng **Native Memory Tracking** ({{-XX:NativeMemoryTracking=summary}} + {{jcmd <pid> VM.native_memory summary.diff}})',
    'Là lỗi đo lường của Kubernetes; JVM không bao giờ dùng nhiều hơn heap + 200MB'
  ],
  answer: 2,
  explain: `**Tóm tắt:** RSS (Resident Set Size — bộ nhớ thực tế process chiếm) = Heap + **Native Memory**. Native memory gồm Metaspace, Thread Stacks (~1MB/thread), Code Cache (JIT), Direct Buffer (NIO/Netty), GC internal structures (G1 remembered set, card table), JNI allocations, malloc của thư viện native. Chênh 2.6GB là bình thường.

### Native Memory Tracking (NMT) — công cụ xem chi tiết nhất
1. Bật: {{-XX:NativeMemoryTracking=summary}} (overhead ~5-10%).
2. Baseline: {{jcmd <pid> VM.native_memory baseline}}.
3. Sau một thời gian: {{jcmd <pid> VM.native_memory summary.diff}} — chỉ ra hạng mục nào **tăng**.

~~~text
Native Memory Tracking:
Total: reserved=3800MB, committed=2600MB
- Java Heap (reserved=2048MB, committed=2048MB)
- Class (reserved=1050MB, committed=80MB)        <- Metaspace
- Thread (reserved=120MB, committed=40MB)         <- Stack
- Code (reserved=250MB, committed=80MB)           <- JIT Code Cache
- GC (reserved=120MB, committed=60MB)             <- G1 remembered set...
- Internal (reserved=50MB, committed=30MB)
- Other (reserved=100MB, committed=80MB)          <- Direct buffer, JNI, malloc...
~~~

### Vì sao các phương án còn lại sai
- **Chỉ Metaspace/Thread**: native memory có nhiều hạng mục, không chỉ một thứ.
- **Lỗi đo Kubernetes**: {{kubectl top}} đọc cgroup memory.usage_in_bytes (RSS), chính xác. Chênh lệch là native memory thật.

> Senior tip: NMT không thấy memory do thư viện native tự malloc (ví dụ Netty pool, RocksDB). Khi NMT không giải thích được, dùng {{jemalloc}}/{{async-profiler native}} hoặc {{perf}}. Đặt {{-XX:MaxDirectMemorySize}}, {{-XX:MaxMetaspaceSize}}, {{-Xss}} để giới hạn từng hạng mục.`
}
,
{
  id: 'qz-jvm-072', topic: 'jvm', level: 'senior',
  q: `Log startup của service Java 17 trong container 2GB RAM:
~~~
-XX:InitialRAMPercentage=50 -XX:MaxRAMPercentage=75 -XX:MinRAMPercentage=50
-XX:MaxMetaspaceSize=256m -XX:MaxDirectMemorySize=512m -Xss1m
~~~
Container bị OOMKilled (exit 137) sau 2 giờ chạy. Heap dump không có. Đâu là cấu hình **nguy hiểm nhất** và nên sửa thế nào?`,
  options: [
    '{{MaxRAMPercentage=75}}: heap max ~1.5GB, cộng Metaspace 256MB + Direct 512MB + Thread stack (200 thread * 1MB = 200MB) + Code Cache + GC ~2.5GB > 2GB limit. Giảm MaxRAMPercentage xuống 60-65%',
    '{{InitialRAMPercentage=50}}: heap khởi tạo 1GB quá lớn, gây OOM lúc startup',
    '{{MaxMetaspaceSize=256m}} quá nhỏ, gây Metaspace OOM trước heap',
    '{{-Xss1m}} quá lớn, nên giảm xuống 256k'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Tổng bộ nhớ process (RSS) vượt limit container → kernel OOM Killer giết process (exit 137). {{MaxRAMPercentage=75}} cho heap ~1.5GB (75% * 2GB). Cộng các non-heap: Metaspace 256MB + Direct 512MB + Thread stacks (~200MB) + Code Cache (~240MB) + GC structures (~100MB) ≈ 2.6-2.8GB > limit 2GB.

### Tính toán headroom (dự trữ)
Container limit = 2048MB
- Heap (MaxRAMPercentage=75%): ~1536MB
- Metaspace (max): 256MB
- Direct buffer (max): 512MB
- Thread stack: 200 threads * 1MB = 200MB
- Code Cache (mặc định ~240MB)
- GC/Internal/Other: ~100-200MB
**Tổng ước lượng: ~2800MB** > 2048MB limit.

### Sửa
- Giảm {{MaxRAMPercentage=60..65}} (heap ~1.2-1.3GB).
- Giảm {{MaxDirectMemorySize=256m}} nếu không dùng nhiều NIO.
- Giảm {{-Xss=512k}} hoặc {{256k}} (đủ cho Spring Boot web).
- Đặt {{-XX:MaxMetaspaceSize=128m}} đủ dùng.
- Bật NMT tạm để đo thực tế.

### Vì sao các phương án còn lại sai
- **InitialRAMPercentage**: chỉ ảnh hưởng heap khởi tạo, không gây OOM sau 2 giờ.
- **MaxMetaspaceSize 256MB**: không nhỏ; Spring Boot 3 thường dùng 80-150MB. Giảm thêm được nhưng không phải nguyên nhân chính.
- **-Xss 1MB**: mặc định thường 1MB (Linux x64); giảm giúp nhưng tác động nhỏ hơn heap/direct.

> Senior tip: công thức an toàn: **heap ≤ 60-70% limit**. Luôn đặt {{MaxRAMPercentage}} thay vì {{-Xmx}} cố định. Test load thật, đo RSS bằng {{kubectl top}} so với limit. Alert khi RSS > 85% limit.`
}
,
{
  id: 'qz-jvm-073', topic: 'jvm', level: 'lead', multi: true,
  q: `Về vùng nhớ **Stack** trong JVM, những phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    'Mỗi thread có một stack riêng, lưu frame của method đang thực thi (local variable, operand stack, return address)',
    'Stack nằm trên heap, được GC quản lý như object khác',
    'Kích thước stack mỗi thread do {{-Xss}} điều khiển; stack quá sâu (đệ quy) gây {{StackOverflowError}}, stack quá lớn (nhiều thread) gây {{OutOfMemoryError: unable to create native thread}}',
    'Object được cấp phát trên stack (stack allocation) là mặc định của JVM cho mọi object cục bộ',
    'Stack frame của method cha bị xóa ngay khi gọi method con'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Stack là bộ nhớ **per-thread**, lưu frame cho mỗi lời gọi method (biến cục bộ, operand stack, địa chỉ trả về). {{-Xss}} đặt kích thước. Đệ quy sâu → StackOverflowError. Nhiều thread + stack lớn → cạn native memory → unable to create native thread.

### Chi tiết
- **Stack frame**: mỗi method call tạo một frame. Frame chứa: Local Variable Array (biến cục bộ, tham số), Operand Stack (tính toán trung gian), Frame Data (return address, exception table...).
- **Không trên heap**: Stack là native memory (cấp phát bằng mmap/malloc), **không** được GC quét. Thread chết thì stack giải phóng.
- **Escape Analysis & Scalar Replacement**: JIT (C2) có thể **phân rã object không thoát ra khỏi method** thành các biến cục bộ trong frame (giống "cấp phát trên stack" về mặt hiệu quả), nhưng object vẫn là khái niệm heap; không có "stack allocation" mặc định cho mọi object.
- **Frame cha**: method cha **giữ frame** cho đến khi method con return. Không bị xóa khi gọi con.

### Vì sao các phương án còn lại sai
- **Stack trên heap**: sai, stack là native memory riêng mỗi thread.
- **Object mặc định cấp phát trên stack**: sai, mặc định object trên heap; chỉ escape analysis mới tối ưu một số case đặc biệt.
- **Frame cha bị xóa khi gọi con**: sai, frame cha nằm yên chờ con return.

> Senior tip: {{-Xss}} mặc định ~1MB (Linux x64). Với hàng nghìn thread (ví dụ virtual thread không dùng stack lớn), 1MB * 5000 = 5GB native memory. Spring Boot 3.2+ virtual thread stack size nhỏ hơn (có thể cấu hình). Giảm {{-Xss=512k}}/{{256k}} nếu nhiều thread platform, nhưng test kỹ StackOverflowError.`
}
,
{
  id: 'qz-jvm-074', topic: 'jvm', level: 'senior',
  q: `GC log (JDK 17, G1, heap 8GB) cho thấy chuỗi sau:
~~~text
[100.123s] GC(45) Pause Young (Normal) 2048M->1800M(8192M) 25ms
[101.456s] GC(46) Pause Young (Normal) 2100M->1950M(8192M) 30ms
[102.789s] GC(47) Pause Mixed (Normal) 3500M->2800M(8192M) 85ms
[103.200s] GC(48) Pause Mixed (Normal) 4200M->3600M(8192M) 120ms
[104.500s] GC(49) Pause Full (G1 Compaction Pause) 7800M->7200M(8192M) 3450ms
~~~
Đoạn log cho thấy điều gì, và hành động ưu tiên nhất?`,
  options: [
    'Young GC thu hồi tốt; Mixed GC tăng dần pause; Full GC 3.45s cho thấy live set gần chạm max heap (7.2GB/8GB) — **nghi memory leak hoặc heap quá nhỏ**, cần histogram/heap dump ngay',
    'Mixed GC pause 85-120ms là bình thường; Full GC 3.45s do G1 compact region, không quan trọng',
    'Heap 8GB quá lớn cho G1; nên giảm heap xuống 4GB để pause ngắn hơn',
    'Young GC 25-30ms quá lâu; chuyển sang ZGC ngay'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Young GC chỉ thu hồi vài trăm MB (live data trong young gen nhiều). Mixed GC thu hồi thêm old gen nhưng pause tăng (85→120ms) và heap sau GC vẫn tăng (2.8G→3.6G). Full GC 3.45s (stop-the-world) với heap sau 7.2GB/8GB cho thấy **live set chiếm gần 90% heap** — đây là dấu hiệu **memory leak** (object tích lũy) hoặc heap thực sự không đủ.

### Đọc hiểu từng dòng
- Young: 2048M->1800M: chỉ giảm 248M, phần lớn object trẻ còn sống (promotion nhanh sang old).
- Mixed: 3500M->2800M (giảm 700M) rồi 4200M->3600M (giảm 600M): G1 đang gom rác cả old gen (mixed), nhưng lượng object sống vẫn tăng theo thời gian.
- Full: 7800M->7200M: sau Full GC vẫn còn 7.2GB sống. G1 Full GC (đã chạy đa luồng từ JDK 10, JEP 307) vẫn chậm và tốn kém, chỉ xảy ra khi evacuation thất bại. Đây là **cảnh báo đỏ**.

### Hành động ưu tiên
1. {{jcmd <pid> GC.class_histogram}} 2 lần cách 10 phút → class nào tăng đều?
2. Heap dump → MAT: Dominator tree (retained size), Path to GC Roots.
3. Nghi leak phổ biến: cache không bound, listener không gỡ, ThreadLocal, static collection.

### Vì sao các phương án còn lại sai
- **Mixed GC bình thường**: pause tăng và heap sau GC tăng liên tục **không** bình thường.
- **Giảm heap**: làm live set chạm max nhanh hơn, Full GC dày hơn, OOM sớm hơn.
- **Chuyển ZGC ngay**: cần xác định leak trước; ZGC cũng cần headroom, leak vẫn làm heap đầy.

> Senior tip: theo dõi **"đường đáy răng cưa" (heap sau GC theo thời gian)**. Đường đáy dốc lên = leak. Đường đáy phẳng nhưng cao = cần thêm heap hoặc giảm dữ liệu. Bật {{-XX:+HeapDumpOnOutOfMemoryError}} và volume đủ lớn.`
}
,
{
  id: 'qz-jvm-075', topic: 'jvm', level: 'senior',
  q: `Team bật {{-XX:+UnlockDiagnosticVMOptions -XX:+LogCompilation}} để xem JIT inlining log. Log cho thấy method {{PaymentService.charge()}} **không được inline** với lý do "too big" (bytecode > {{InlineLargeMethodThreshold}} mặc định 350 bytecode). Cách nào **không** giúp method này được inline?`,
  options: [
    'Tăng {{-XX:InlineLargeMethodThreshold=100}} (hoặc {{-XX:MaxInlineSize}} cho method nhỏ)',
    'Tách logic phức tạp trong charge() thành các method nhỏ riêng (extract method), để từng method nhỏ hơn ngưỡng',
    'Đánh dấu method {{@DontInline}} để ép JIT không inline (để debug), sau đó bỏ annotation',
    'Bật {{-XX:+TieredCompilation}} (mặc định bật) để C1 compile nhanh, C2 tối ưu sâu sau profiling'
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{@DontInline}} là annotation **ngăn** JIT inline method (dùng để debug/giữ stack trace rõ), không giúp inline. Ba cách còn lại đều có thể giúp: tăng ngưỡng, tách method nhỏ, tiered compilation cho C2 tối ưu sau profiling.

### Các ngưỡng inline chính (JDK 17)
- {{MaxInlineSize}} (mặc định 35 bytecode): method ≤ ngưỡng này **luôn** được inline (nếu không recursive).
- {{InlineLargeMethodThreshold}} (mặc định 350 bytecode cho server compiler C2): method lớn hơn MaxInlineSize nhưng ≤ ngưỡng này **có thể** inline nếu hot đủ.
- {{FreqInlineSize}} (mặc định 325 bytecode): method hot (profile count cao) có thể inline đến ngưỡng này.

### Cách giúp inline
1. **Tăng ngưỡng**: {{-XX:MaxInlineSize=70 -XX:InlineLargeMethodThreshold=500}} (cẩn thận: inline quá nhiều làm code cache phình, compile chậm).
2. **Refactor**: tách method lớn thành các method nhỏ (< 35 bytecode) → tự inline.
3. **Tiered Compilation** (mặc định bật): C1 compile nhanh có profiling, C2 dùng profile để inline quyết định tốt hơn.

### Vì sao @DontInline sai
{{@DontInline}} (trong {{jdk.internal.vm.annotation}}) báo JIT **không** inline method này. Dùng khi muốn giữ stack trace đầy đủ (debug/profiling) hoặc ngăn inline gây deoptimization. Ngược với mục tiêu "giúp inline".

> Senior tip: đừng tune ngưỡng inline sớm. Đầu tiên profile (async-profiler/JFR) xem method có thực sự hot không. Inline nhiều làm code cache đầy → {{CodeCache full}} → JIT dừng compile → performance giảm. Xem log: {{-XX:+PrintInlining}} (diagnostic).`
}
,
{
id: 'qz-jvm-076', topic: 'jvm', level: 'senior',
  q: `Safepoint log ({{-Xlog:safepoint}}) của service p99 50ms cho thấy:
~~~text
Safepoint "no vm operation", Time since last: 1234567890 ns, Reaching safepoint: 890123456 ns, Cleanup: 12345 ns, At safepoint: 56789 ns, Total: 890202345 ns
~~~
Thread dump lúc đó cho thấy một thread {{http-nio-8080-exec-5}} ở trạng thái {{RUNNABLE}} với stack:
~~~
java.lang.Thread.State: RUNNABLE
    at java.util.Arrays.copyOf(byte[][], int)
    at java.io.ByteArrayOutputStream.toByteArray(ByteArrayOutputStream.java:207)
    at com.app.ReportService.generate(ReportService.java:45)
~~~
Nguyên nhân Time-to-Safepoint (TTSP) ~890ms là gì?`,
  options: [
    'Thread đang chạy {{ByteArrayOutputStream.toByteArray}} (copy mảng lớn) trong code đã JIT compile, loop không có safepoint poll khiến JVM chờ thread này tới safepoint',
    'GC đang chạy Full GC song song, chặn tất cả thread',
    'Thread đang block trên I/O mạng, safepoint không thể đánh thức',
    'JVM bị deadlock trên class loading, safepoint chờ lock'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{Reaching safepoint: 890ms}} nghĩa là JVM mất ~890ms để **mọi thread dừng tại safepoint**. Thread {{http-nio-8080-exec-5}} đang chạy {{Arrays.copyOf}} (copy mảng byte lớn) trong method đã được JIT compile. Code JIT của loop copy mảng **không có safepoint poll** (điểm kiểm tra dừng), nên thread không tự dừng được cho đến khi copy xong.

### Safepoint & TTSP (Time-to-Safepoint)
- Để làm STW (GC, deopt, bias lock revoke...), JVM yêu cầu **mọi thread Java** tới safepoint.
- Thread ở interpreter/C1: thường xuyên poll (backward branch, method return).
- Thread ở C2 (tối ưu): loop nóng (counted loop, copyOf, fill, sort...) có thể **bỏ poll** để chạy nhanh → thread không check safepoint trong vài trăm ms.
- Kết quả: các thread khác đã dừng và chờ, thread này vẫn chạy → toàn bộ ứng dụng "khựng" (TTSP lớn).

### Vì sao các phương án còn lại sai
- **Full GC song song**: log ghi "no vm operation" (không có VM operation), và Full GC thường ghi rõ "G1CollectForAllocation" hoặc "G1Full".
- **Block trên I/O**: thread I/O block thường ở trạng thái {{BLOCKED}}/{{WAITING}} (parking), đã ở safepoint hoặc có thể interrupt. RUNNABLE đang copy mảng là CPU-bound.
- **Deadlock class loading**: class loading gây BLOCKED trên lock, không RUNNABLE copy mảng.

> Senior tip: JDK 17+ có **Loop Strip Mining** ({{-XX:+LoopStripMining}}, mặc định bật) chèn poll vào loop dài, giảm TTSP. Nếu vẫn gặp: {{-XX:+UseCountedLoopSafepoints}} (thử nghiệm), hoặc tránh copy mảng quá lớn (chunk nhỏ). Dùng async-profiler chế độ {{ttsp}} hoặc JFR event {{jdk.SafepointBegin}} để tìm code gây chậm.`
}
,
{
  id: 'qz-jvm-077', topic: 'jvm', level: 'lead', multi: true,
  q: `Cần theo dõi production Java 17: allocation rate, GC pause, CPU hot method, lock contention. Những tổ hợp công cụ/vào lúc nào **hợp lý**? (Chọn 3)`,
  options: [
    '{{jstat -gcutil <pid> 5s}} liên tục: allocation rate, GC count/pause, heap usage — overhead gần 0, dùng mọi lúc',
    'JFR {{default}} settings ({{jfr start name=prod settings=default duration=30m}}): allocation, GC, lock, CPU sample — overhead ~1%, an toàn production, xem bằng JMC/JFR CLI',
    'async-profiler {{-e cpu -e alloc -e lock -d 60 -f profile.html <pid>}}: sampling CPU/alloc/lock — overhead ~2-5%, **chỉ dùng staging/reproduce**, không production liên tục',
    '{{jcmd <pid> VM.native_memory summary}} mỗi phút: allocation rate chi tiết cho direct buffer',
    'Micrometer + Prometheus + Grafana: export JVM metrics (heap, GC, thread, class, CPU) — overhead thấp, dùng **luôn luôn** trên production'
  ],
  answer: [0, 1, 4],
  explain: `**Tóm tắt:** Production cần **luôn bật** metrics nhẹ (Micrometer/JMX + Prometheus) và **jstat** cho GC realtime. JFR {{default}} an toàn production (overhead ~1%). async-profiler profile chi tiết chỉ dùng staging/reproduce (overhead cao, file lớn). NMT không cho allocation rate.

### Bảng tóm tắt công cụ production
| Công cụ | Overhead | Dùng production? | Cho phép xem |
|---|---|---|---|
| Micrometer/JMX + Prometheus | Rất thấp (~0.1%) | **Luôn bật** | Heap, GC pause, thread, class, CPU, custom |
| {{jstat -gcutil}} | Gần 0 | **Luôn bật** (cron 5-10s) | GC count/time, heap usage, capacity |
| JFR {{default}} | ~1% | **An toàn** (30-60 phút/lần) | Allocation site, GC, lock, CPU sample, exception |
| JFR {{profile}} | 5-15%+ | **Không** (chỉ staging) | Chi tiết đầy đủ |
| async-profiler | 2-5% | **Không production liên tục** | Flame graph CPU/alloc/lock, wall-clock |
| NMT ({{summary}}) | 5-10% | Tạm thời khi điều tra native leak | Native memory breakdown |

### Vì sao các phương án còn lại sai
- **NMT mỗi phút**: NMT không đo allocation rate (đó là JFR/jstat). Overhead 5-10% quá cao để bật liên tục.
- **async-profiler production liên tục**: overhead 2-5%, ghi file HTML lớn, dễ làm chậm/đổ disk production. Dùng reproduce local/staging.

> Senior tip: chiến lược thực tế: 1) Luôn bật Micrometer + Prometheus + Grafana (alert p99 GC pause, heap usage, thread count). 2) Cron {{jstat -gcutil}} 10s log ra file. 3) Sự cố: bật JFR default 30 phút lấy file, phân tích offline. 4) Reproduce local: async-profiler full profile. 5) Native leak: bật NMT tạm, diff baseline.`
}
,
{
  id: 'qz-jvm-058', topic: 'jvm', level: 'mid', q: 'Trong JVM, vùng nhớ nào chứa object instance, vùng nào chứa metadata class, và thread nào có stack riêng?', options: ['Heap chứa object; Metaspace chứa metadata class; mỗi thread có stack riêng', 'Stack chứa object; Heap chứa metadata; Metaspace dùng chung thread', 'Metaspace chứa object; Heap chứa metadata; Direct memory là stack', 'Heap chứa metadata; Stack chứa object; Direct memory chứa class'], answer: 0, explain: `**Tóm tắt:** Heap chứa instance object; Metaspace (từ Java 8 thay PermGen) chứa metadata class; mỗi thread có JVM stack riêng cho frame method. Direct memory là bộ nhớ native ngoài heap, dùng cho NIO ByteBuffer.

### Vì sao các phương án còn lại sai
- Stack không chứa object instance (chỉ chứa reference và primitive local).
- Metaspace không chứa object instance.
- Direct memory không phải stack.

> Senior tip: leak Metaspace thường do classloader không unload (hot deploy, proxy); leak direct memory do ByteBuffer.allocateDirect không release.`
},
{
  id: 'qz-jvm-059', topic: 'jvm', level: 'senior', multi: true, q: 'Chọn 2 phát biểu đúng về G1 GC và ZGC (JDK 17+). (Chọn 2)', options: ['G1 mặc định từ JDK 9, pause STW nhưng có thể tune target pause', 'ZGC pause < 10ms và concurrent, phù hợp latency-sensitive', 'ZGC throughput luôn cao hơn G1', 'G1 không có generational', 'ZGC hỗ trợ compressed oops (compressed references) như Shenandoah'], answer: [0, 1], explain: `**Tóm tắt:** G1 là default từ JDK 9, STW pause có thể tune qua MaxGCPauseMillis. ZGC pause rất thấp (<10ms), concurrent, phù hợp low-latency. ZGC throughput thường thấp hơn G1; G1 có generational; ZGC dùng colored pointers 64-bit nên **không** hỗ trợ compressed oops (Shenandoah thì có).

### Vì sao các phương án còn lại sai
- ZGC throughput không luôn cao hơn G1 (thường thấp hơn).
- G1 có generational (young/old).
- ZGC **không** hỗ trợ compressed oops (vì cần 64-bit colored pointers), nên phát biểu "ZGC hỗ trợ compressed oops" là sai; heap < 32GB vẫn phải dùng reference 64-bit, tốn bộ nhớ hơn Shenandoah.

> Senior tip: chọn GC theo SLA: throughput → G1/Parallel; latency p99 → ZGC; memory footprint → Serial/Shenandoah.`
},
{
  id: 'qz-jvm-060', topic: 'jvm', level: 'mid', q: 'Đọc GC log JDK 17 (G1): dòng "Pause Young (Normal) (G1 Evacuation Pause) 12M->8M(256M) 5.234ms" cho biết gì?', options: ['Heap trước GC 12MB, sau 8MB, capacity 256MB, pause 5.2ms', 'Heap leak 4MB', 'GC chạy 5 giây', 'Capacity là 12MB'], answer: 0, explain: `**Tóm tắt:** Format "X->Y(Z)" = heap used trước -> sau (capacity). Pause time là thời gian STW. 12M->8M(256M) 5.234ms = trước 12MB, sau 8MB, capacity 256MB, pause 5.2ms.

### Vì sao các phương án còn lại sai
- 4MB reclaimed không phải leak.
- 5.234ms không phải 5 giây.
- Capacity 256MB không phải 12MB.

> Senior tip: bật -Xlog:gc*:file=gc.log:time,uptime,level,tags với rotation; phân tích bằng GCViewer/VisualVM.`
},
{
  id: 'qz-jvm-061', topic: 'jvm', level: 'mid', q: 'Khi ứng dụng treo, lệnh nào đầu tiên nên chạy để lấy thread dump (JDK 17+)?', options: ['jcmd <pid> Thread.print', 'jmap -histo <pid>', 'jstack <pid> (deprecated? no)', 'jfr print'], answer: 0, explain: `**Tóm tắt:** JDK 9+ khuyến nghị dùng jcmd; jcmd <pid> Thread.print lấy thread dump. jstack vẫn hoạt động nhưng jcmd là unified tool. jmap dùng heap dump/histogram. JFR dùng profile.

### Vì sao các phương án còn lại sai
- jmap -histo cho object histogram, không thread dump.
- jstack được nhưng jcmd là chuẩn mới.
- jfr print đọc file JFR, không live thread dump.

> Senior tip: jcmd <pid> help liệt kê lệnh; Thread.print > file; kết hợp jcmd GC.heap_dump cho heap.`
},
{
  id: 'qz-jvm-062', topic: 'jvm', level: 'lead', multi: true, q: 'Chọn 2 loại OutOfMemoryError phổ biến và nguyên nhân thường gặp. (Chọn 2)', options: ['Java heap space: object không GC được/leak', 'Metaspace: class metadata quá nhiều (hot deploy/proxy)', 'StackOverflowError: recursion sâu', 'OutOfMemoryError: Direct buffer memory', 'GC overhead limit exceeded'], answer: [0, 1], explain: `**Tóm tắt:** Java heap space do leak/object retention; Metaspace do class metadata (proxy, hot deploy). Các loại khác cũng là OOM nhưng câu hỏi chọn 2 phổ biến nhất cho production service.

### Vì sao các phương án còn lại sai
- StackOverflowError không phải OOM (khác exception).
- Direct buffer memory và GC overhead cũng là OOM nhưng không phải 2 phổ biến nhất trong ngữ cảnh.

> Senior tip: mỗi OOM có fix khác nhau; heap dump + MAT tìm dominator; Metaspace leak dùng -XX:+TraceClassLoading/Unloading.`
},
{
  id: 'qz-jvm-063', topic: 'jvm', level: 'mid', q: 'Trong container (Docker/K8s), flag nào giúp JVM tự tính heap theo container memory limit?', options: ['-XX:MaxRAMPercentage=75.0', '-Xmx512m cố định', '-XX:+UseContainerSupport (default JDK 10+)', 'Kết hợp MaxRAMPercentage với UseContainerSupport'], answer: 3, explain: `**Tóm tắt:** JDK 10+ UseContainerSupport mặc định; MaxRAMPercentage đặt % RAM container cho heap (thường 75%). Kết hợp cả hai: JVM đọc container limit và dùng 75% cho heap, phần còn lại cho off-heap/metaspaces/thread stack.

### Vì sao các phương án còn lại sai
- Chỉ -Xmx cố định không thích ứng limit.
- Chỉ MaxRAMPercentage nếu không container support không tự động đọc cgroup (nhưng JDK hiện đại có).
- Chỉ UseContainerSupport: JVM đọc được limit nhưng mặc định chỉ dành 25% cho heap ({{MaxRAMPercentage=25}}), thường quá ít cho app.

> Senior tip: set MaxRAMPercentage=75 và để JVM tự tính; tránh -Xmx cứng trong K8s để autoscale memory.`
},
{
  id: 'qz-jvm-064', topic: 'jvm', level: 'mid', q: 'JIT warm-up là gì và vì sao latency p99 cao ở phút đầu production?', options: ['JVM biên dịch bytecode sang native dần qua C1/C2; chưa warm-up thì interpret chậm', 'GC chưa chạy', 'Class chưa load xong', 'Thread pool chưa tạo'], answer: 0, explain: `**Tóm tắt:** JVM bắt đầu interpret bytecode; sau ngưỡng (tiered compilation C1→C2) compile hot method sang native. Phút đầu chưa compile → chậm. Giải pháp: warm-up traffic, AOT (GraalVM native image), hoặc -XX:+TieredCompilation với profile.

### Vì sao các phương án còn lại sai
- GC chạy từ đầu.
- Class loading nhanh.
- Thread pool tạo ngay startup.

> Senior tip: đo latency theo thời gian; warm-up bằng synthetic load trước khi mở traffic; cân nhắc GraalVM native image cho cold start.`
},
{
  id: 'qz-jvm-065', topic: 'jvm', level: 'mid', q: 'Class loading trong JVM trải qua các bước nào (đúng thứ tự)?', options: ['Loading → Linking (verify/prepare/resolve) → Initialization', 'Initialization → Loading → Linking', 'Linking → Loading → Initialization', 'Loading → Initialization → Linking'], answer: 0, explain: `**Tóm tắt:** Classloader loading class file → linking (verify bytecode, prepare static, resolve symbolic refs) → initialization (chạy static initializer <clinit>). Thứ tự cố định.

### Vì sao các phương án còn lại sai
- Các thứ tự khác vi phạm spec.

> Senior tip: static init chạy khi class init; deadlock có thể xảy ra nếu static init lock classloader; tránh logic nặng trong static block.`
},
{
  id: 'qz-jvm-066', topic: 'jvm', level: 'lead', multi: true, q: 'Chọn 2 cách an toàn để dump heap production. (Chọn 2)', options: ['jcmd <pid> GC.heap_dump filename.hprof', 'jmap -dump:format=b,file=... <pid> (có thể pause)', 'kill -3 <pid> (thread dump, không heap)', ' kill -9 <pid>'], answer: [0, 1], explain: `**Tóm tắt:** jcmd GC.heap_dump và jmap -dump đều tạo heap dump; jcmd preferred, jmap có thể pause app. kill -3 thread dump; kill -9 kill process.

### Vì sao các phương án còn lại sai
- kill -3 chỉ thread dump.
- kill -9 không dump.

> Senior tip: heap dump lớn, dump vào disk đủ chỗ; dùng -XX:+HeapDumpOnOutOfMemoryError để tự dump khi OOM.`
},
{
  id: 'qz-jvm-067', topic: 'jvm', level: 'mid', q: 'JFR (Java Flight Recorder) mặc định overhead khoảng bao nhiêu và có an toàn production không?', options: ['~1% overhead, an toàn production (default setting)', '~50% overhead, không production', '0% overhead', '~10% overhead chỉ staging'], answer: 0, explain: `**Tóm tắt:** JFR default setting overhead ~1%, an toàn production; profile setting overhead cao hơn (5-15%), dùng staging. JFR ghi event allocation, GC, lock, CPU sample.

### Vì sao các phương án còn lại sai
- 50%/10% là profile/advanced.
- 0% không thực tế (có overhead nhỏ).

> Senior tip: bật JFR default 30-60 phút khi sự cố, phân tích offline bằng JMC; không bật liên tục profile.`
},
{
  id: 'qz-core-055', topic: 'core', level: 'senior', q: 'Đoạn code sau in ra gì?\n~~~java\npublic class Main {\n  public static void main(String[] args) {\n    Integer a = 100, b = 100;\n    Integer c = 200, d = 200;\n    System.out.println(a == b);\n    System.out.println(c == d);\n  }\n}\n~~~', options: ['true, true', 'true, false', 'false, true', 'false, false'], answer: 1, explain: `**Tóm tắt:** Integer cache mặc định từ -128 đến 127, nên a==b true (cùng cached object); 200 ngoài cache, mỗi autobox tạo object mới, c==d false.

### Vì sao các phương án còn lại sai
- true,true: sai vì 200 không cache (trừ khi -XX:AutoBoxCacheMax).
- false,...: sai vì 100 được cache.

> Senior tip: so sánh Integer luôn dùng equals; == chỉ đúng trong cache range, là bug hay gặp.`
},
{
  id: 'qz-core-056', topic: 'core', level: 'senior', multi: true, q: 'Chọn 3 điều đúng về String trong Java. (Chọn 3)', options: ['String immutable, mọi thao tác trả String mới', 'String pool lưu literal ở heap (Java 7+)', '+ giữa String tạo StringBuilder và build String mới', 'substring() luôn copy toàn bộ underlying array'], answer: [0, 1, 2], explain: `**Tóm tắt:** String immutable nên mọi thao tác trả String mới; literal pool ở heap từ Java 7; phép + tạo String mới; substring JDK 7+ chỉ copy đúng range, không share mảng như JDK 6.

### Vì sao phương án còn lại sai
- substring() luôn copy toàn bộ underlying array: sai. JDK 6 share mảng con (dễ rò rỉ bộ nhớ), JDK 7+ chỉ copy đúng đoạn cần lấy chứ không copy toàn bộ mảng.

> Senior tip: concatenation trong loop dùng StringBuilder; String.concat trong hot path tạo rác.`
},
{
  id: 'qz-core-057', topic: 'core', level: 'mid', q: 'Phương thức equals/hashCode contract: nếu a.equals(b) true thì bắt buộc điều gì?', options: ['a.hashCode()==b.hashCode()', 'a.toString()==b.toString()', 'a.compareTo(b)==0', 'a.getClass()==b.getClass()'], answer: 0, explain: `**Tóm tắt:** equals true ⇒ hashCode bằng nhau (ngược lại không bắt buộc). Vi phạm contract làm HashMap/HashSet mất phần tử.

### Vì sao các phương án còn lại sai
- toString không liên quan contract.
- compareTo chỉ Comparable, equals có thể khác.
- getClass không bắt buộc (subclass có thể equals).

> Senior tip: luôn override cả equals và hashCode cùng fields; dùng Objects.equals/hashCode.`
},
{
  id: 'qz-core-058', topic: 'core', level: 'mid', q: 'try-with-resources yêu cầu resource phải implement interface nào?', options: ['AutoCloseable (hoặc Closeable)', 'Serializable', 'Comparable', 'Iterable'], answer: 0, explain: `**Tóm tắt:** Resource phải implement AutoCloseable (Closeable extends AutoCloseable). close() được gọi tự động kể cả exception; exception suppressed nếu close ném.

### Vì sao các phương án còn lại sai
- Serializable/Comparable/Iterable không liên quan close.

> Senior tip: prefer try-with-resources cho stream/connection; tránh leak.`
},
{
  id: 'qz-core-059', topic: 'core', level: 'senior', multi: true, q: 'Chọn 3 điều đúng về checked vs unchecked exception. (Chọn 3)', options: ['Checked extends Exception (không phải RuntimeException)', 'Unchecked extends RuntimeException', 'Checked bắt buộc catch/throws', 'Checked luôn là bug lập trình'], answer: [0, 1, 2], explain: `**Tóm tắt:** Checked là Exception con (không phải RuntimeException) và bắt buộc catch/throws; unchecked là RuntimeException (và Error), không bắt buộc xử lý. Checked thường là lỗi môi trường (IO, SQL); unchecked thường là bug logic.

### Vì sao phương án còn lại sai
- Checked luôn là bug lập trình: sai, checked thường là lỗi bên ngoài (mất kết nối, sai cú pháp SQL) chứ không phải bug.

> Senior tip: không catch Exception chung; không dùng exception điều khiển luồng.`
},
{
  id: 'qz-core-060', topic: 'core', level: 'mid', q: 'Java pass-by-value: gọi method với object, method gán param = new Object() ảnh hưởng caller không?', options: ['Có, caller thấy object mới', 'Không, chỉ copy reference; gán param không đổi caller', 'Có nếu param final', 'Phụ thuộc JVM'], answer: 1, explain: `**Tóm tắt:** Java luôn pass-by-value: copy reference. Thay đổi trạng thái object qua reference thì caller thấy; gán param sang object khác không ảnh hưởng caller.

### Vì sao các phương án còn lại sai
- final không đổi semantics.
- JVM không phụ thuộc.

> Senior tip: mutable shared object ⇒ race; prefer immutable.`
},
{
  id: 'qz-core-061', topic: 'core', level: 'mid', q: 'Generics erasure: tại runtime List<String> và List<Integer> có cùng class?', options: ['Có, cả hai là List (raw type erased)', 'Không, runtime giữ type param', 'Chỉ List<String> là List', 'Phụ thuộc compiler'], answer: 0, explain: `**Tóm tắt:** Type erasure: type param bị xoá lúc runtime; List<String> và List<Integer> đều là List; instanceof List<String> không hợp lệ compile.

### Vì sao các phương án còn lại sai
- Runtime không giữ type param (trừ reflection getGeneric... trên field/method).
- Compiler không tạo class riêng.

> Senior tip: bridge method sinh ra để polymorphism; array covariance khác generics invariance.`
},
{
  id: 'qz-core-062', topic: 'core', level: 'mid', q: 'PECS: producer extends, consumer super. Khi bạn CHỈ đọc từ collection (producer), wildcard nên là?', options: ['? extends T', '? super T', 'T', '?'], answer: 0, explain: `**Tóm tắt:** Producer (chỉ đọc) dùng ? extends T (covariant read); consumer (chỉ ghi) dùng ? super T (contravariant write).

### Vì sao các phương án còn lại sai
- ? super T cho write.
- T không linh hoạt.
- ? mất type safety.

> Senior tip: Collections.copy(dest, src): dest ? super T, src ? extends T.`
},
{
  id: 'qz-core-063', topic: 'core', level: 'mid', q: 'final trên variable/method/class có nghĩa gì?', options: ['Variable: không reassign; method: không override; class: không subclass', 'Variable: immutable object; method: không overload; class: không instantiate', 'Variable: không thay đổi reference và object; method: final luôn static', 'final chỉ áp dụng class'], answer: 0, explain: `**Tóm tắt:** final variable không reassign (object bên trong có thể mutate nếu mutable); final method không override; final class không extends.

### Vì sao các phương án còn lại sai
- final variable không làm object immutable.
- overload vẫn được; final không implies static.

> Senior tip: String final class; dùng final cho constants/static helpers.`
},
{
  id: 'qz-core-064', topic: 'core', level: 'mid', q: 'static method có thể truy cập instance field trực tiếp không?', options: ['Không, cần instance', 'Có, static có thể đọc mọi field', 'Có nếu field public', 'Phụ thuộc modifier'], answer: 0, explain: `**Tóm tắt:** static thuộc class, không có this; không truy cập instance field/method trực tiếp. Cần tạo instance hoặc truyền vào.

### Vì sao các phương án còn lại sai
- public không giúp static truy cập instance.
- Modifier không đổi rule.

> Senior tip: static helper nên pure; tránh static mutable state (global).`
},
{
  id: 'qz-kotlin-031', topic: 'kotlin', level: 'mid',
  q: `Dịch vụ Java có method {{String layTen()}} (có thể trả null). Code Kotlin sau xảy ra gì?
~~~kotlin
val ten: String = dichVu.layTen()
println("Dai ten: " + ten.length)
~~~`,
  options: [
    `Lỗi biên dịch vì Kotlin không gán được kiểu platform (String!) vào String không null`,
    `Biên dịch được, nhưng nếu Java trả null thì ném NullPointerException khi truy cập ten.length (Kotlin không ép kiểm tra null cho kiểu platform)`,
    `Kotlin hiểu ten là String? nên safely xử lý null, không bao giờ ném Ngoại lệ con trỏ null`,
    `Ném Ngoại lệ con trỏ null ngay tại dòng gán vì Java trả null`
  ],
  answer: 1,
  explain: `**Đáp án đúng: Biên dịch được, nhưng nếu Java trả null thì ném NullPointerException khi truy cập ten.length.**

### Cơ chế kiểu platform
Khi Kotlin gọi code Java, Kotlin không biết tham số hay giá trị trả về của Java có thể null hay không. Kotlin gọi kiểu này là **kiểu platform (platform type)**, ký hiệu là {{String!}} (không phải {{String}} và không phải {{String?}}). Kotlin tin tưởng lập trình viên: bạn có thể gán kiểu platform vào biến {{String}} (không null) hoặc {{String?}} (có null) mà không báo lỗi biên dịch.

Trong ví dụ: {{dichVu.layTen()}} có kiểu platform {{String!}}. Gán cho {{val ten: String}} biên dịch được. Nhưng nếu Java thực sự trả null, thì {{ten}} là null và truy cập {{ten.length}} ném **NullPointerException** ngay tại đó. Kotlin không chèn kiểm tra null vì kiểu platform bỏ qua kiểm tra an toàn null.

### Tại sao các phương án sai
- **Lỗi biên dịch vì Kotlin không gán được kiểu platform vào String không null**: sai, Kotlin cho phép gán, chỉ không đảm bảo an toàn.
- **Kotlin hiểu ten là String?**: sai, khi bạn khai báo rõ {{String}} thì Kotlin dùng kiểu đó, không tự nâng thành {{String?}}.
- **Ném ngay tại dòng gán**: sai, lỗi xảy ra khi truy cập thành phần của null, không phải khi gán tham chiếu null vào biến.

> Senior tip: khi gọi Java từ Kotlin, hãy ép kiểu platform ngay lập tức bằng safe call và Elvis, ví dụ {{val ten: String = dichVu.layTen() ?: ""}} hoặc {{val ten: String? = dichVu.layTen()}}, để không để null trôi vào sâu trong logic nghiệp vụ và gây crash khó truy vết.`
},
{
  id: 'qz-kotlin-032', topic: 'kotlin', level: 'senior',
  q: `Data class chứa danh sách có thể thay đổi. Dùng {{copy()}} sao chép có vấn đề gì?
~~~kotlin
data class DonHang(val id: Long, val danhSach: MutableList<String>)
fun main() {
    val a = DonHang(1L, mutableListOf("a"))
    val b = a.copy(id = 2L)
    b.danhSach.add("b")
    println(a.danhSach)
}
~~~`,
  options: [
    `In ["a"], vì copy() tạo danh sách mới độc lập`,
    `In ["a", "b"], vì copy() chỉ sao chép tham chiếu đến cùng một danh sách (shallow copy)`,
    `Lỗi biên dịch vì data class không được chứa MutableList`,
    `In ["b"], vì danh sách gốc bị thay đổi theo`
  ],
  answer: 1,
  explain: `**Đáp án đúng: In ["a", "b"], vì copy() chỉ sao chép tham chiếu đến cùng một danh sách (shallow copy).**

### Cơ chế copy() của data class
Data class tự sinh method {{copy()}} tạo một đối tượng mới, gán lại các thuộc tính bạn chỉ định và **giữ nguyên tham chiếu** cho các thuộc tính không được nêu. Trong ví dụ, {{a.copy(id = 2L)}} tạo {{b}} là đối tượng mới nhưng {{b.danhSach}} trỏ đến **cùng đối tượng MutableList** với {{a.danhSach}}. Do đó {{b.danhSach.add("b")}} cũng làm danh sách của {{a}} thay đổi, và in ra {{["a", "b"]}}.

Đây là sao chép **thallow (shallow)**: đối tượng mới, nhưng các thành phần bên trong (đặc biệt là collection có thể thay đổi) vẫn chia sẻ tham chiếu.

### Tại sao các phương án sai
- **In ["a"], vì copy() tạo danh sách mới độc lập**: sai, {{copy()}} không sao chép sâu danh sách.
- **Lỗi biên dịch vì data class không được chứa MutableList**: sai, data class có thể chứa bất kỳ kiểu nào, kể cả mutable collection.
- **In ["b"]**: sai, danh sách gốc không bị "thay thế", chỉ có nội dung được thêm phần tử.

> Senior tip: data class chứa mutable collection rất nguy hiểm khi dùng trong Set/Map hoặc sao chép, vì {{hashCode}} có thể thay đổi sau khi đã đặt vào cấu trúc băm. Nên dùng {{List}} (immutable) trong data class, hoặc khi cần copy thì tự tạo danh sách mới: {{copy(danhSach = danhSach.toMutableList())}}.`
},
{
  id: 'qz-kotlin-033', topic: 'kotlin', level: 'senior',
  q: `Kotlin giải quyết hàm mở (extension function) theo kiểu nào, và thành viên của lớp có ưu tiên hơn hàm mở không?
~~~kotlin
open class NhanVien {
    fun hienThi() = "thanh vien"
}
fun NhanVien.hienThi() = "ham mo"
fun main() {
    val nv: NhanVien = NhanVien()
    println(nv.hienThi())
}
~~~`,
  options: [
    `In "ham mo", vì hàm mở được ưu tiên hơn thành viên`,
    `In "thanh vien", vì thành viên lớp luôn ưu tiên hơn hàm mở có cùng tên`,
    `Lỗi biên dịch vì không được khai báo hàm mở trùng tên với thành viên`,
    `In "thanh vien" cho đối tượng NhanVien, nhưng "ham mo" cho đối tượng con lớp kế thừa`
  ],
  answer: 1,
  explain: `**Đáp án đúng: In "thanh vien", vì thành viên lớp luôn ưu tiên hơn hàm mở có cùng tên.**

### Quy tắc giải quyết tên
Kotlin xác định hàm mở (extension function) **thường.static (dựa trên kiểu khai báo của biến), không phải kiểu thực tế của đối tượng tại runtime**. Khi có cùng tên:
1. Thành viên của lớp (member function) **luôn thắng** hàm mở.
2. Nếu không có thành viên phù hợp, mới tìm hàm mở dựa trên kiểu khai báo của biến.

Trong ví dụ, {{nv}} có kiểu khai báo {{NhanVien}}. Lớp {{NhanVien}} có thành viên {{hienThi()}} nên gọi thành viên, in **"thanh vien"**. Hàm mở {{fun NhanVien.hienThi()}} bị che khuất.

### Tại sao các phương án sai
- **In "ham mo", vì hàm mở được ưu tiên hơn thành viên**: sai, ngược lại: thành viên ưu tiên hơn.
- **Lỗi biên dịch vì không được khai báo hàm mở trùng tên**: sai, Kotlin cho phép, chỉ thành viên thắng.
- **In "thanh vien" cho NhanVien nhưng "ham mo" cho đối tượng con**: sai, hàm mở được giải quyết theo kiểu khai báo (ở đây {{NhanVien}}), không đổi theo đối tượng con; và thành viên vẫn thắng nếu có.

> Senior tip: tránh khai báo hàm mở có cùng tên với thành viên, vì code sẽ khó đọc và dễ hiểu nhầm. Hàm mở thích hợp dùng để thêm chức năng cho kiểu bạn không sở hữu (ví dụ JDK, thư viện thứ ba), không để "ghi đè" thành viên.`
},
{
  id: 'qz-kotlin-034', topic: 'kotlin', level: 'lead', multi: true,
  q: `Về nhóm hàm phạm vi (scope function) let, apply, also, run, nhận định nào sau đây đúng? (Chọn 2)`,
  options: [
    `apply và run dùng đối tượng làm receiver (this), còn let và also dùng đối tượng làm tham số lambda (it)`,
    `apply và also trả về chính đối tượng ban đầu (receiver), còn let và run trả về giá trị lambda trả về`,
    `also không thích hợp để ghi log vì nó trả về kết quả lambda (không phải đối tượng)`,
    `Khi lồng let trong apply, từ khóa this luôn trỏ đến đối tượng ngoài cùng không bị che khuất`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: apply/run dùng receiver (this), let/also dùng tham số (it); và apply/also trả về receiver, let/run trả về kết quả lambda.**

### Bảng tra cứu scope function
| Hàm | Cách tham chiếu | Trả về | Dùng cho |
|---|---|---|---|
| let | it (tham số) | kết quả lambda | biến đổi giá trị, xử lý khi không null |
| apply | this (receiver) | chính đối tượng | cấu hình đối tượng |
| also | it (tham số) | chính đối tượng | tác vụ phụ, ghi log |
| run | this (receiver) | kết quả lambda | tính toán, trả giá trị |

Vì vậy: {{apply}} và {{run}} dùng {{this}} để truy cập thành viên; {{let}} và {{also}} dùng {{it}}. {{apply}} và {{also}} trả về đối tượng ban đầu (dùng tiếp được), còn {{let}} và {{run}} trả về cái lambda tính ra.

### Tại sao các phương án sai
- **also không thích hợp để ghi log vì nó trả về kết quả lambda**: sai, {{also}} trả về chính đối tượng (receiver) và dùng {{it}}, rất thích hợp cho tác vụ phụ như ghi log.
- **Khi lồng let trong apply, this luôn trỏ đối tượng ngoài cùng**: sai. Khi lồng scope function, {{this}} bên trong là đối tượng của scope **gần nhất** (che khuất this của scope ngoài), còn {{it}} của scope ngoài vẫn truy cập được nếu đặt tên khác.

> Senior tip: chọn {{apply}} khi muốn cấu hình rồi trả đối tượng (ví dụ khởi tạo view, cấu hình client); chọn {{let}} khi muốn biến đổi giá trị hoặc thực hiện khi không null. Tránh lồng quá nhiều scope function khiến code khó đọc.`
},
{
  id: 'qz-kotlin-035', topic: 'kotlin', level: 'senior',
  q: `Dùng sealed class với when biểu thức không cần nhánh else khi đã xử lý đủ mọi subtype. Điều gì xảy ra sau này khi nhóm thêm một subtype mới vào sealed class?`,
  options: [
    `Không ảnh hưởng, khi chạy nếu subtype mới không khớp nào thì nhánh else (nếu có) sẽ nhận`,
    `Biên dịch vẫn thành công vì when trên sealed không bắt buộc xử lý mọi subtype`,
    `Các when biểu thức chưa xử lý subtype mới sẽ **lỗi biên dịch**, buộc lập trình viên bổ sung xử lý cho subtype mới`,
    `Chỉ classes trong cùng file mới bị lỗi, các module khác vẫn chạy bình thường`
  ],
  answer: 2,
  explain: `**Đáp án đúng: Các when biểu thức chưa xử lý subtype mới sẽ lỗi biên dịch, buộc lập trình viên bổ sung xử lý cho subtype mới.**

### Cơ chế sealed class và when
{{sealed class}} giới hạn tất cả subclass phải nằm trong **cùng module và cùng package** với lớp kín. Compiler nên biết **hết** các subtype có thể có. Khi dùng {{when}} làm **biểu thức** và đã có nhánh cho mọi subtype, compiler cho phép **bỏ nhánh else**.

Khi nhóm thêm subtype mới (ví dụ {{ChoPhep}} vào {{sealed class KetQua}}), mọi {{when}} trên {{KetQua}} ở mọi nơi trong module mà **chưa có nhánh cho ChoPhep** và **không có else** sẽ bị báo lỗi "when must be exhaustive". Điều này giúp bắt lỗi ngay lúc biên dịch, không để subtype mới trôi qua runtime.

### Tại sao các phương án sai
- **Không ảnh hưởng, else sẽ nhận**: chỉ đúng nếu bạn cố ý viết else. Nhưng best practice với sealed là **không viết else**, để compiler bảo vệ khi thêm subtype.
- **Biên dịch thành công vì when trên sealed không bắt buộc xử lý mọi subtype**: sai, nếu when là biểu thức và không có else thì compiler bắt buộc xử lý mọi subtype.
- **Chỉ classes trong cùng file bị lỗi**: sai, ràng buộc là cùng module, không chỉ cùng file; tất cả when trên kiểu kín trong module đều phải cập nhật.

> Senior tip: tránh viết nhánh {{else ->}} "để chắc chắn" khi when trên sealed type, vì else sẽ làm subtype mới bị nuốt vào nhánh mặc định mà không ai nhận ra, mất đi lợi ích lớn nhất của sealed class là bảo vệ biên dịch.`
},
{
  id: 'qz-kotlin-036', topic: 'kotlin', level: 'senior',
  q: `Coroutine có Structured Concurrency: con coroutine thất bại trong coroutineScope sẽ ảnh hưởng thế nào đến các con khác?`,
  options: [
    `Các con khác tiếp tục chạy bình thường, chỉ con thất bại bị dừng`,
    `coroutineScope hủy tất cả các con còn lại và ném exception của con đầu tiên thất bại ra ngoài (các con bị hủy, không chờ chạy hết)`,
    `coroutineScope chờ tất cả con chạy xong rồi mới ném exception`,
    `Con coroutine không thể thất bại trong coroutineScope, Kotlin tự bắt lại`
  ],
  answer: 1,
  explain: `**Đáp án đúng: coroutineScope hủy tất cả các con còn lại và ném exception của con đầu tiên thất bại ra ngoài.**

### Structured Concurrency trong coroutineScope
{{coroutineScope}} là hàm treo (suspend) tạo một scope con. Mọi coroutine con lanç bằng {{launch}} hay {{async}} trong {{coroutineScope}} được **quản lý chung**:
- Nếu một con ném exception, {{coroutineScope}} **hủy (cancel)** các con còn lại đang chạy.
- Scope ném exception của con đầu tiên thất bại ra ngoài, không chờ các con khác chạy xong.
- Nếu tất cả con thành công, scope trả về và tiếp tục.

Ví dụ: có 2 con, con A thất bại sau 1 giây, con B đang chạy 10 giây → A thất bại → B bị hủy ngay → coroutineScope ném exception của A. Tổng thời gian chỉ khoảng 1 giây, không phải 10 giây.

### Tại sao các phương án sai
- **Các con khác tiếp tục chạy bình thường**: đúng với {{supervisorScope}} (mỗi con độc lập), không phải {{coroutineScope}}.
- **coroutineScope chờ tất cả con chạy xong rồi mới ném exception**: sai, nó hủy ngay khi có lỗi, không chờ.
- **Con coroutine không thể thất bại**: sai, suspend function có thể ném exception và structured concurrency sẽ truyền lên cha.

> Senior tip: dùng {{coroutineScope}} khi các con phụ thuộc lẫn nhau (mất một con là toàn bộ thất bại); dùng {{supervisorScope}} khi các con độc lập (một con thất bại không nên hủy các con khác). Luôn xử lý exception ở cấp độ thích hợp để không để coroutine bị hủy im lặng.`
},
{
  id: 'qz-kotlin-037', topic: 'kotlin', level: 'senior', multi: true,
  q: `Về launch và async trong coroutine, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `launch dùng khi không cần kết quả, trả về Job dùng để hủy hoặc join sau đó`,
    `async trả về Deferred<T>, gọi await() để nhận giá trị; nếu con coroutine thất bại thì await() ném lại exception`,
    `join() trên Job không ném exception dù con coroutine đã thất bại`,
    `Coroutine luôn chạy độc lập, con coroutine thất bại không ảnh hưởng đến coroutine cha`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: launch dùng khi không cần kết quả (trả về Job); async trả về Deferred<T>, lấy giá trị bằng await() và ném exception nếu con thất bại.**

### launch vs async
- {{launch}}: "chạy và quên", trả về {{Job}}. Dùng khi chỉ quan tâm tác vụ phụ (gửi mail, ghi log) và không cần kết quả. Có thể gọi {{job.join()}} để chờ xong; join() sẽ **ném lại exception** nếu coroutine con thất bại.
- {{async}}: cũng chạy ngang hàng, trả về {{Deferred<T>}}. Gọi {{await()}} để chờ và nhận kết quả kiểu {{T}}; nếu coroutine con ném exception, {{await()}} sẽ ném lại exception đó.

### Tại sao các phương án sai
- **join() trên Job không ném exception dù con coroutine đã thất bại**: sai, {{join()}} sẽ ném exception của con nếu con thất bại (trong structured concurrency).
- **Coroutine luôn chạy độc lập, con thất bại không ảnh hưởng đến cha**: sai, trong scope có cha-con, thất bại của con có thể hủy cha và các anh em (trong coroutineScope).

> Senior tip: dùng {{launch}} khi chỉ cần tác vụ bên hiệu ứng và không cần kết quả; dùng {{async}} khi cần lấy giá trị trở lại. Luôn bao coroutine trong một scope quản lý (runBlocking, coroutineScope, ViewModel scope…) để lỗi không bị nuốt và coroutine không rò rỉ chạy mãi.`
},
{
  id: 'qz-kotlin-038', topic: 'kotlin', level: 'senior',
  q: `Kotlin class có companion object chứa method {{fun inThongTin()}}. Muốn code Java cũ gọi được trực tiếp là {{TenClass.inThongTin()}} (không phải {{TenClass.Companion.inThongTin()}}), phải dùng annotation gì trên method?`,
  options: [
    `@JvmStatic`,
    `@JvmOverloads`,
    `@JvmName`,
    `@JvmField`
  ],
  answer: 0,
  explain: `**Đáp án đúng: @JvmStatic.**

### Cơ chế gọi Kotlin từ Java
Trong Kotlin, method nằm trong {{companion object}} không phải là static method của class từ góc nhìn Java. Mặc định, Java phải gọi qua {{TenClass.Companion.inThongTin()}}.

Gắn {{@JvmStatic}} lên method trong companion object (hoặc trên method của class cấp cao nhất trong file) cho phép Kotlin sinh ra **thêm method static** trên class {{TenClass}}, để Java gọi tự nhiên là {{TenClass.inThongTin()}}. Method vẫn có thể gọi từ Kotlin bình thường.

### Tại sao các phương án sai
- **@JvmOverloads**: sinh thêm overload cho method có tham số mặc định, giúp Java gọi với ít tham số hơn; không liên quan static.
- **@JvmName**: đổi tên method/class khi nhìn từ Java, không làm method thành static.
- **@JvmField**: làm property trong companion object thành trường public static, chỉ áp dụng cho property không phải method.

> Senior tip: khi đưa API Kotlin cho đội Java dùng, viết một class Java test gọi các method public; cách nhanh nhất để phát hiện API không thân thiện với Java (tham số mặc định, tên hàm cấp cao nhất, checked exception, property boolean…).`
},
{
  id: 'qz-kotlin-039', topic: 'kotlin', level: 'senior', multi: true,
  q: `Kotlin gọi qua lại với Java, về hàm cấp cao nhất và kiểu platform, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Hàm cấp cao nhất (top-level) trong file {{DonHang.kt}} sinh ra class {{DonHangKt}} với method static, Java gọi được bằng {{DonHangKt.tenHam()}}`,
    `Kiểu platform (ví dụ {{String!}}) từ Java được Kotlin coi là bắt buộc không null, nên ép phải kiểm tra null trước khi dùng`,
    `@JvmField trên property trong companion object làm trường trở thành public static, Java truy cập trực tiếp không qua getter`,
    `Biến {{lateinit var}} có thể đọc trước khi gán mà không xảy ra lỗi gì`
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: hàm cấp cao nhất sinh class TenFileKt với method static; và @JvmField làm property thành public static field.**

### Cơ chế
- Hàm cấp cao nhất trong file Kotlin không thuộc class nào. Kotlin sinh một class trung gian tên là {{TenFileKt}} (ví dụ {{DonHangKt}}), chứa method static. Java gọi {{DonHangKt.tenHam()}}. Có thể đổi tên class bằng {{@JvmName}}.
- {{@JvmField}} trên property (thường trong companion object) cho phép Java truy cập như trường public static, không qua method getter.
- Kiểu platform {{String!}} từ Java **không được Kotlin ép phải kiểm tra null**: lập trình viên tự quyết định gán vào {{String}} hay {{String?}}. Nếu gán vào {{String}} mà Java trả null thì crash NullPointerException khi dùng.
- {{lateinit var}} đọc trước khi gán ném **UninitializedPropertyAccessException**, không phải đọc được bình thường.

### Tại sao các phương án sai
- **Kiểu platform coi là bắt buộc không null**: sai, kiểu platform bỏ qua kiểm tra null, lập trình viên tự chịu trách nhiệm.
- **lateinit đọc trước khi gán không lỗi**: sai, ném Ngoại lệ truy cập thuộc tính chưa khởi tạo; kiểm tra bằng {{::ten.isInitialized}} trước khi đọc.

> Senior tip: khi dùng lateinit, luôn kiểm tra {{::bien.isInitialized}} trước khi đọc, hoặc gán giá trị sớm trong constructor/khởi tạo, để tránh crash runtime. Với kiểu platform từ Java, ưu tiên gán vào kiểu có thể null (String?) và xử lý null rõ ràng ngay tại ranh giới gọi Java.`
},
{
  id: 'qz-kotlin-040', topic: 'kotlin', level: 'mid',
  q: `Khai báo {{lateinit var ten: String}} trong class nhưng chưa gán giá trị, rồi đọc {{ten}} sẽ xảy ra gì?`,
  options: [
    `Trả về null an toàn`,
    `Ném UninitializedPropertyAccessException vì biến chưa được khởi tạo`,
    `Trả về chuỗi rỗng ""`,
    `Lỗi biên dịch vì lateinit phải gán giá trị ngay khi khai báo`
  ],
  answer: 1,
  explain: `**Đáp án đúng: Ném UninitializedPropertyAccessException vì biến chưa được khởi tạo.**

### Cơ chế lateinit
{{lateinit var}} cho phép khai báo biến không null mà **không gán giá trị ngay**, thường dùng khi giá trị được gán sau (ví dụ dependency injection, ViewBinding, Test). Compiler không bắt gán ngay. Nhưng nếu đọc biến trước khi gán, Kotlin ném **UninitializedPropertyAccessException** với thông báo "lateinit property ten has not been initialized".

Trước khi đọc, hãy kiểm tra {{::ten.isInitialized}} (trả về true/false) để tránh crash.

### Tại sao các phương án sai
- **Trả về null an toàn**: sai, {{ten}} khai báo là {{String}} (không null), không thể trả null.
- **Trả về chuỗi rỗng ""**: sai, Kotlin không tự gán giá trị mặc định.
- **Lỗi biên dịch vì lateinit phải gán ngay**: sai,lateinit chính là cho phép không gán ngay, lỗi chỉ xảy ra khi đọc trước khi gán (runtime).

> Senior tip: dùng {{lateinit}} khi thực sự không thể gán ngay nhưng chắc chắn sẽ gán trước khi đọc. Nếu không chắc, dùng kiểu có thể null {{var ten: String? = null}} hoặc {{by lazy}} để an toàn hơn.`
},
{
  id: 'qz-kotlin-041', topic: 'kotlin', level: 'mid',
  q: `Kotlin có từ khóa {{by lazy}} để khởi tạo muộn. Đoạn sau in ra gì?
~~~kotlin
val duLieu: String by lazy {
    println("tai du lieu")
    "Ket qua"
}

fun main() {
    println(duLieu)
    println(duLieu)
}
~~~`,
  options: [
    `In "tai du lieu" 2 lần, sau đó "Ket qua" 2 lần`,
    `In "tai du lieu" 1 lần, sau đó "Ket qua" 2 lần; giá trị được bộ nhớ và an toàn với luồng mặc định`,
    `In "tai du lieu" 2 lần, mỗi lần truy cập tính lại`,
    `Lỗi biên dịch vì {{by lazy}} bắt buộc phải có kiểu trả về`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{by lazy}} hoàn toàn thay một lambda, tính toán lần đầu tiên truy cập, lưu lại và trả lại giá trị đó cho các lần sau. Mặc định an toàn với luồng (đồng bộ), nên chỉ một luồng tính toán.

### Vì sao đúng
- {{by lazy}} có kiểu {{Lazy<T>}} và che method {{getValue()}}. ThreadSafetyMode mặc định là {{SYNCHRONIZED}}: khi nhiều luồng cùng truy cập lần đầu, chỉ một luồng được phép tính toán, các luồng khác chờ đợi và nhận cùng kết quả.
- Output: lần gọi đầu in "tai du lieu" và trả "Ket qua"; lần gọi thứ hai trả "Ket qua" từ bộ nhớ, không in lại "tai du lieu".

### Tại sao các phương án sai
- **In "tai du lieu" 2 lần**: sai, giá trị đã được bộ nhớ sau lần tính toán đầu tiên.
- **In "tai du lieu" 2 lần, mỗi lần truy cập tính lại**: sai, không chế độ {{LazyThreadSafetyMode}} nào tính lại mỗi lần truy cập; {{PUBLICATION}} chỉ cho nhiều luồng cùng khởi tạo ở lần đầu rồi vẫn lưu và dùng lại giá trị đã có.
- **Lỗi biên dịch kiểu trả về**: sai, {{by lazy}} suy kiểu từ lambda, không bắt buộc khai báo kiểu trả về.

> Senior tip: chỉ dùng {{by lazy}} khi giá trị thực sự cần muộn (lazy) và mục tiêu là tính toán một lần; nếu giá trị có thể null, có thể thích hợp hơn là {{var ten: String? = null}} hoặc {{lateinit}} kiểm tra bằng {{::ten.isInitialized}} trước khi đọc.`
},
{
  id: 'qz-kotlin-042', topic: 'kotlin', level: 'mid',
  q: `Kotlin sử dụng {{?.}} (safe call) và {{let}}. Đoạn sau có vấn đề gì?
~~~kotlin
fun doDai(ten: String?): Int {
    val chieuDai: Int = ten?.let { it.length }
    return chieuDai
}
~~~`,
  options: [
    `Biên dịch và trả về chiều dài (trả 0 nếu ten null)`,
    `it trong lambda let vẫn có kiểu String?, nên phải kiểm tra null lại`,
    `Lỗi biên dịch: kiểu của biểu thức là Int? (có thể null), không gán được cho Int`,
    `Ném NullPointerException nếu ten null`
  ],
  answer: 2,
  explain: `**Tóm tắt:** Biểu thức {{ten?.let}} trả về kiểu {{Int?}} (có thể null), vì safe call {{?.}} trả null nếu {{ten}} không có giá trị; lambda chỉ chạy khi {{ten}} khác null. Nên không gán được cho biến {{Int}} không null.

### Vì sao đúng
- Trong lambda {{let}}, tham số {{it}} được smart cast thành {{String}} (không null) nhờ contract của stdlib, nên {{it.length}} có kiểu {{Int}}. Nhưng tổng kết của {{?.let}} vẫn là {{Int?}} vì có thể short-circuit về null khi {{ten}} null.
- Sửa: dùng {{ten?.length}} kết hợp {{?: -1}}.

### Tại sao các phương án sai
- **Biên dịch và trả về chiều dài**: sai, kiểu trả về là {{Int?}}, gán cho {{Int}} bị từ chối bởi trình biên dịch.
- **it trong lambda let vẫn có kiểu String?**: sai, {{it}} được smart cast thành {{String}} không null trong lambda.
- **Ném NullPointerException nếu ten null**: sai, Kotlin chặn từ lúc biên dịch; safe call không ném ngoại lệ.

> Senior tip: ưu tiên {{ten?.length ?: -1}} cho ngắn gọn; dùng {{ten?.let}} khi cần biến đổi giá trị sau khi kiểm tra không null.`
},
{
  id: 'qz-kotlin-043', topic: 'kotlin', level: 'senior',
  q: `Kotlin cho phép data class implements interface, nhưng có thể kế thừa class khác không?
~~~kotlin
open class DichVu(val ten: String)

data class DonHang(val id: Long) : DichVu("giao hang")
~~~`,
  options: [
    `Lỗi biên dịch: data class không được kế thừa từ class khác, chỉ được implements interface`,
    `Biên dịch, DonHang là subclass của DichVu`,
    `Lỗi biên dịch vì DichVu phải khai báo abstract`,
    `Biên dịch nhưng DonHang không có constructor chính`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Data class không được kế thừa từ một class khác (chỉ được implements interface), nên khai báo trên bị từ chối bởi trình biên dịch.

### Vì sao đúng
- Data class là lớp cụ thể của Kotlin, không được mở rộng (ngoại trừ các interface). DichVu khai báo {{open}} không thay đổi quy luật này.

### Tại sao các phương án sai
- **Biên dịch, DonHang là subclass của DichVu**: sai, data class kế thừa class bị cấm.
- **Lỗi biên dịch vì DichVu phải khai báo abstract**: sai, abstract/open không phải yêu cầu cho data class implements interface, nhưng kế thừa class vẫn bị cấm.
- **Biên dịch nhưng DonHang không có constructor chính**: sai, data class bắt buộc có ít nhất một tham số trong constructor chính (DonHang có id).

> Senior tip: nếu cần chia sẻ mã giữa các data class, hãy dùng interface hoặc delegation (by), không dùng kế thừa class.`
},
{
  id: 'qz-kotlin-044', topic: 'kotlin', level: 'mid',
  q: `Data class tự sinh {{toString()}}. Đoạn sau in ra gì?
~~~kotlin
data class SanPham(val ma: String, val gia: Int)

println(SanPham("IP13", 15000000))
~~~`,
  options: [
    `SanPham(IP13, 15000000)`,
    `Lỗi biên dịch vì toString phải override tự viết`,
    `[ma=IP13, gia=15000000]`,
    `SanPham(ma=IP13, gia=15000000)`
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{toString()}} của data class xuất theo dạng TenClass(ten1=giá1, ten2=giá2, …) dùng giá trị toString của từng thuộc tính.

### Vì sao đúng
- Data class sinh {{toString()}} in tên lớp kèm từng thuộc tính trong constructor chính với dạng tên=giá trị. Kết quả: SanPham(ma=IP13, gia=15000000).

### Tại sao các phương án sai
- **SanPham(IP13, 15000000)**: sai, data class in kèm tên thuộc tính, không in thuần tuần như Java record/toString thường.
- **Lỗi biên dịch vì toString phải override tự viết**: sai, {{toString()}} được tự sinh, không bắt buộc override.
- **[ma=IP13, gia=15000000]**: sai, không phải danh sách hay JSON.`
},
{
  id: 'qz-kotlin-045', topic: 'kotlin', level: 'senior', multi: true,
  q: `Về sealed class, phát biểu nào sau đây là đúng? (Chọn 2)
~~~kotlin
sealed class KetQua
data class ThanhCong(val duLieu: String) : KetQua()
object Loi : KetQua()
~~~`,
  options: [
    `Sealed class không thể khởi tạo trực tiếp (có tính abstract)`,
    `Tất cả subtype của sealed class phải cùng module và cùng package với lớp gốc`,
    `Sealed class có thể khai báo open để cho phép kế thừa thêm`,
    `Khi thêm subtype mới, các when đã xử lý đủ loại cũ không cần sửa`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Sealed class không thể tạo instance (có tính abstract ẩn), và tất cả subtype phải cùng module cùng package; thêm subtype mới làm tất cả when chưa xử lý loại đó bị lỗi biên dịch.

### Vì sao đúng
- **Sealed class không thể khởi tạo trực tiếp**: compiler coi như abstract, ta không thể viết {{val x = KetQua()}}.
- **Tất cả subtype cùng module cùng package**: ràng buộc này cho compiler biết tất cả loại có thể có, phục vụ cho when ke toan (exhaustive).

### Tại sao các phương án sai
- **Sealed class có thể khai báo open**: sai, sealed lớp không thể mở thêm (và không thể inner, abstract).
- **Khi thêm subtype mới, các when đã xử lý đủ loại cũ không cần sửa**: sai, ngược lại: when ke toan chưa nhánh loại mới bị lỗi "when must be exhaustive", bắt buộc bổ sung.`
},
{
  id: 'qz-kotlin-046', topic: 'kotlin', level: 'mid',
  q: `Kotlin coroutine có {{runBlocking}} chặn block luồng gọi và chờ con coroutine. Đoạn sau in ra gì?
~~~kotlin
fun main() = runBlocking {
    launch { delay(300); println("xong") }
    println("ket thuc main")
}
~~~`,
  options: [
    `In "ket thuc main" trước, sau 300 ms in "xong", runBlocking mới trả về`,
    `In "xong" trước, sau đó "ket thuc main"`,
    `In "ket thuc main" rồi thoát ngay, "xong" không được đảm bảo in`,
    `Treo vĩnh viễn vì launch không được gọi join`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{runBlocking}} chặn block luồng hiện tại và chờ tất cả coroutine con trong cùng scope kết thúc mới khi trả về, nên "ket thuc main" in trước, "xong" in sau 300 ms.

### Vì sao đúng
- {{launch}} chạy nhẹ nhàng với {{main}} và in "xong" sau 300 ms; {{runBlocking}} không kết cho đến khi hết con, nên in "ket thuc main" ngay, đợi 300 ms, in "xong", mới kết thúc.

### Tại sao các phương án sai
- **In "xong" trước**: sai, {{launch}} chạy song song, không ép thứ tự; "ket thuc main" in ngay sau khi launch khởi tạo.
- **Thoát ngay**: sai, {{runBlocking}} chờ con.
- **Treo vĩnh viễn**: sai, {{delay}} là hàm treo (release luồng), runBlocking chờ và kết thúc.`
},
{
  id: 'qz-kotlin-047', topic: 'kotlin', level: 'mid',
  q: `Kotlin coroutine có {{async}} và {{await()}}. Về đoạn sau, phát biểu nào đúng?
~~~kotlin
val d = async { delay(100); 42 }
~~~`,
  options: [
    `d có kiểu Int, đã có giá trị 42`,
    `d có kiểu Deferred<Int>, coroutine đã bắt chạy (không block luồng gọi), gọi d.await() mới nhận 42`,
    `d có kiểu Deferred<Int>, code trong async chưa chạy đến khi gọi await()`,
    `d có kiểu Job, không thể lấy giá trị`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{async}} trả về {{Deferred<T>}} và coroutine bắt chạy luôn (không đợi await); giá trị chỉ được nhận khi gọi {{await()}}.

### Vì sao đúng
- {{async}} trả về {{Deferred<Int>}}. Coroutine được lập tức bắt đầu (CoroutineStart.DEFAULT mặc định), không block luồng gọi. {{d.await()}} chờ và trả 42 (hoặc ném nếu coroutine con thất bại).

### Tại sao các phương án sai
- **d có kiểu Int**: sai, async không trả kết quả thẳng, trả {{Deferred}}.
- **Code trong async chưa chạy đến khi gọi await()**: sai, {{async}} bắt chạy luôn (không phải lazy).
- **d có kiểu Job**: sai, {{launch}} mới trả {{Job}}.`
},
{
  id: 'qz-kotlin-048', topic: 'kotlin', level: 'lead', multi: true,
  q: `Về structured concurrency, phát biểu nào sau đây là đúng? (Chọn 2)
~~~kotlin
coroutineScope {
    launch { delay(100); error("loi A") }
    launch { delay(1000); println("B chua chay den het") }
}
~~~`,
  options: [
    `coroutineScope: một con thất bại -> hủy các con còn lại`,
    `supervisorScope: một con thất bại -> các con KHÔNG bị hủy, mỗi con độc lập`,
    `launch trả về Deferred<Int>`,
    `async không cần await cũng nhận được giá trị`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{coroutineScope}} hủy tất cả con còn lại khi một con thất bại; {{supervisorScope}} không hủy anh em, mỗi con độc lập.

### Vì sao đúng
- **coroutineScope hủy con còn lại**: trong ví dụ, "loi A" hiện sau 100 ms, coroutineScope hủy coroutine con B (đang delay(1000)) và ném exception ra ngoài.
- **supervisorScope không hủy anh em**: nếu thay bằng supervisorScope, con B chạy đến hết (in "B…"), lỗi của con A vẫn được ném ra sau khi hết con.

### Tại sao các phương án sai
- **launch trả về Deferred<Int>**: sai, {{launch}} trả {{Job}}; {{async}} mới trả {{Deferred<T>}}.
- **async không cần await cũng nhận được giá trị**: sai, cần {{await()}} để lấy giá trị.`
},
{
  id: 'qz-kotlin-049', topic: 'kotlin', level: 'mid',
  q: `Kotlin gọi qua lại với Java, annotation {{@JvmName}} được dùng làm gì?
~~~kotlin
@file:JvmName("DonHangUtils")
fun tong(a: Int, b: Int): Int = a + b
~~~`,
  options: [
    `Cần thêm {{@JvmStatic}} mới gọi được`,
    `Java gọi DonHangUtilsKt.tong(1, 2)`,
    `Java gọi DonHang.tong(1, 2)`,
    `Java gọi DonHangUtils.tong(1, 2)`
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{@file:JvmName("DonHangUtils")}} đổi tên class trung gian sinh ra cho hàm top-level từ {{DonHangUtilsKt}} sang {{DonHangUtils}}, có method static, nên Java gọi {{DonHangUtils.tong(1, 2)}}.

### Vì sao đúng
- Hàm top-level trong file Kotlin được sinh trong class {{TenFileKt}}. {{@file:JvmName}} đổi tên class đó, và hàm luôn có method static tương ứng để Java gọi.

### Tại sao các phương án sai
- **Java gọi DonHangUtilsKt.tong**: sai, tên đã được đổi bởi {{@file:JvmName}}.
- **Java gọi DonHang.tong**: sai, không có lớp {{DonHang}} trong trường hợp này.
- **Cần thêm {{@JvmStatic}}**: sai, {{@JvmStatic}} dùng cho method trong companion object, không cần cho hàm top-level.`
},
{
  id: 'qz-kotlin-050', topic: 'kotlin', level: 'mid',
  q: `Data class có tham số mặc định và phương thức {{copy()}}. Đoạn sau in ra gì?
~~~kotlin
data class DonHang(val id: Long, val ten: String = "chua dat")

val a = DonHang(1L)
val b = a.copy(id = 2L)
println(b.ten)
~~~`,
  options: [
    `chua dat`,
    `null`,
    `""`,
    `Lỗi biên dịch vì copy bắt buộc truyền tất cả tham số`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{copy()}} gán lại các thuộc tính được đặt trong gọi và giữ nguyên các thuộc tính không xác định (lấy giá trị mặc định nếu có), nên b.ten là "chua dat".

### Vì sao đúng
- a.copy(id = 2L) tạo DonHang mới với id = 2L, ten được giữ nguyên theo giá trị mặc định "chua dat".

### Tại sao các phương án sai
- **null / ""**: sai, Kotlin không tự gán giá trị mặc định khác ngoài tham số đã khai báo.
- **Lỗi biên dịch vì copy bắt buộc truyền tất cả tham số**: sai, copy cho phép chọn bỏ tham số dùng tên (named argument).`
},
{
  id: 'qz-core-065', topic: 'core', level: 'senior',
  q: `Một {{HashMap<Employee, String>>}} dùng {{Employee}} làm khóa. Class {{Employee}} ghi đè {{equals}} và {{hashCode}} dựa trên trường {{id}}. Sau khi put một entry, code thay đổi {{employee.setId(999)}} (trường {{id}} dùng trong equals/hashCode). Điều gì xảy ra khi sau đó gọi {{map.get(employee)}}?`,
  options: [
    `Trả về value đúng, vì HashMap cập nhật tự động khi khóa mutate`,
    `Trả về {{null}}, vì hashCode thay đổi khiến entry rơi vào bucket sai (lost key)`,
    `Ném {{ConcurrentModificationException}} ngay tại lúc setId`,
    `Trả về value cũ, vì HashMap lưu khóa theo identity (==) không phải equals`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Mutate khóa đã nằm trong HashMap/HashSet làm thay đổi {{hashCode}} → entry bị "mất" vì HashMap tìm kiếm theo bucket cũ (dựa trên hashCode lúc put). Khi get, nó tính hashCode mới, đến bucket khác, không tìm thấy entry.
### Vì sao đúng
HashMap dùng {{hashCode}} để chọn bucket, sau đó so sánh {{equals}} trong bucket. Khi put, bucket = hash(key). Nếu key mutate làm {{hashCode}} đổi, get(key) sẽ đi bucket mới, không thấy entry cũ (vẫn nằm bucket cũ). Kết quả: {{map.get(key)}} trả {{null}} dù key.equals(oldKey) vẫn true.
~~~java
class Employee { int id; Employee(int id){this.id=id;} void setId(int id){this.id=id;}
  public boolean equals(Object o){ return o instanceof Employee && ((Employee)o).id == this.id; }
  public int hashCode(){ return Objects.hash(id); } }
Map<Employee, String> m = new HashMap<>();
Employee e = new Employee(1);
m.put(e, "data"); // hashCode=1, bucket A
e.setId(999);      // hashCode=999, bucket B (entry vẫn ở A)
m.get(e);          // hashCode=999 → bucket B → không thấy → null
~~~
### Vì sao các phương án còn lại sai
- **Tự động cập nhật**: HashMap không theo dõi mutation của key; nó không có listener hay proxy.
- **ConcurrentModificationException**: chỉ ném khi iterator phát hiện sửa đổi cấu trúc map (put/remove) trong khi duyệt, không phải mutate key.
- **Lưu theo identity**: HashMap dùng equals/hashCode, không phải == (trừ khi không override equals/hashCode, fallback Object dùng identity).
> Senior tip: **Khóa trong HashMap/HashSet phải immutable**. Nếu cần mutable, dùng wrapper hoặc copy key khi put, hoặc dùng {{IdentityHashMap}} (dùng ==). Tránh dùng entity JPA (có setter id) làm key trực tiếp.`
},
{
  id: 'qz-core-066', topic: 'core', level: 'senior',
  q: `Code sau chạy trên Java 17. Đoạn nào tạo ít object rác nhất khi nối 1000 chuỗi trong vòng lặp?`,
  options: [
    `{{String s = ""; for (int i=0; i<1000; i++) s += i;}} — trình biên dịch tự tối ưu thành StringBuilder`,
    `{{StringBuilder sb = new StringBuilder(); for (int i=0; i<1000; i++) sb.append(i); String s = sb.toString();}}`,
    `{{String s = String.join("", IntStream.range(0,1000).mapToObj(String::valueOf).toArray(String[]::new));}}`,
    `{{String s = ""; for (int i=0; i<1000; i++) s = s.concat(String.valueOf(i));}}`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{StringBuilder}} dùng một buffer nội bộ mở rộng dần, chỉ tạo **một** object builder và **một** String kết quả. Các cách khác tạo object trung gian mỗi lần nối (kể cả {{+}} trong vòng lặp, vì Java 9+ dùng {{invokedynamic}} nhưng vẫn tạo builder mới mỗi vòng lặp nếu không dùng biến builder chung).
### Vì sao đúng
- **B**: {{StringBuilder}} chỉ cấp phát buffer (mặc định 16 char, gấp đôi khi đầy). 1000 lần append → một builder, một {{toString()}} tạo String cuối. Hiệu năng tốt nhất, ít GC nhất.
### Vì sao các phương án còn lại sai
- **A**: {{s += i}} trong vòng lặp **không** tự gộp thành một builder chung. Mỗi vòng lặp là một biểu thức nối riêng → tạo builder mới, append, toString → 1000 builder + 1000 String trung gian. Chỉ khi nối **một câu lệnh** nhiều literal/biến (ví dụ {{a + b + c}}) trình biên dịch mới gộp.
- **C**: {{String.join}} tạo mảng {{String[]}} 1000 phần tử trước (1000 object), rồi copy nội dung → nhiều allocation hơn builder.
- **D**: {{concat}} tạo String mới mỗi lần (giống {{+}} nhưng không qua builder), chậm hơn và tạo rác nhiều.
> Senior tip: luôn dùng {{StringBuilder}} (hoặc {{StringBuffer}} nếu thread-safe) cho nối lặp. Từ Java 11, {{String.repeat}}, {{String.lines}}... tiện hơn nhưng builder vẫn linh hoạt nhất. Tránh {{+}} trong vòng lặp hot path.`
},
{
  id: 'qz-core-067', topic: 'core', level: 'senior',
  q: `Đoạn code sau ném exception gì khi chạy? (Java 17)
~~~java
Integer a = 1000;
Integer b = 1000;
int c = a + b; // dòng 3
System.out.println(c);
~~~`,
  options: [
    `Không ném, in ra 2000`,
    `NullPointerException ở dòng 3 vì unboxing a hoặc b là null`,
    `ArithmeticException vì overflow int`,
    `ClassCastException vì Integer không ép được sang int`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{a + b}} với {{Integer}} trigger **unboxing** tự động: {{a.intValue() + b.intValue()}} → kiểu {{int}}, không ném exception vì cả hai không null. Kết quả 2000 gán vào {{int c}} bình thường.
### Vì sao đúng
Toán tử số học {{+}} trên wrapper ép unboxing về primitive. {{Integer.intValue()}} trả về giá trị {{int}}. 1000 + 1000 = 2000 trong phạm vi {{int}}, không overflow. Code tương đương:
~~~java
int c = a.intValue() + b.intValue(); // 2000
~~~
### Vì sao các phương án còn lại sai
- **NPE**: chỉ xảy ra khi wrapper **null** ({{Integer a = null; int x = a;}}). Ở đây {{a}} và {{b}} đều non-null.
- **ArithmeticException**: Java **không** ném exception cho overflow int; nó wrap-around (2_147_483_647 + 1 = -2_147_483_648). Chỉ {{Math.addExact}} mới ném.
- **ClassCastException**: unboxing là cơ chế ngôn ngữ, không phải cast; không bao giờ ném ClassCastException.
> Senior tip: **Luôn kiểm tra null trước unboxing ngầm** (trong biểu thức số học, so sánh {{==}} với primitive, v.v.). Dùng {{Optional<Integer>}} hoặc {{Objects.requireNonNull}} tại ranh giới dữ liệu vào (DB, JSON, API) để tránh NPE lẻ tẻ ở dòng toán học.`
},
{
  id: 'qz-core-068', topic: 'core', level: 'senior', multi: true,
  q: `Về checked/unchecked exception và try-with-resources, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Phương thức ném {{IOException}} (checked) bắt buộc khai báo {{throws IOException}} hoặc catch; phương thức ném {{RuntimeException}} không bắt buộc`,
    `Trong try-with-resources, nếu cả block try và {{close()}} đều ném exception, exception từ block try bị mất (swallowed)`,
    `{{catch (IOException | SQLException e)}} (multi-catch) chỉ hợp lệ khi các exception **không có quan hệ cha-con** (disjoint hierarchy)`,
    `Exception ném từ {{close()}} của resource trong try-with-resources bị ẩn (suppressed) và có thể lấy qua {{e.getSuppressed()}} trên exception chính`
  ],
  answer: [0, 3],
  explain: `**Tóm tắt:** Checked exception bắt buộc xử lý (catch/throws); unchecked (RuntimeException, Error) không bắt buộc. Multi-catch yêu cầu các loại exception không kế thừa nhau. try-with-resources: exception từ try là chính, exception từ close() bị **suppressed** (ghi đè vào chính), không bị mất — dùng {{getSuppressed()}} để lấy.
### Vì sao đúng
- **A**: đúng quy tắc ngôn ngữ: checked = Exception (trừ RuntimeException) → bắt buộc catch/throws. Unchecked = RuntimeException/Error → không bắt buộc.
- **D**: đúng hành vi try-with-resources: exception chính = từ try block (hoặc từ resource đầu tiên nếu try không ném); exception từ {{close()}} các resource khác bị gắn vào chính như suppressed exception. {{e.getSuppressed()}} trả mảng các suppressed exception.
### Vì sao các phương án còn lại sai
- **B**: ngược lại — exception từ **try block** là chính, exception từ **close()** bị suppressed. Exception chính **không bao giờ bị mất**.
- **C**: multi-catch {{IOException | SQLException}} **hợp lệ** vì chúng **không có quan hệ cha-con** (cả hai đều extends Exception, không extends nhau). Nếu có quan hệ cha-con (ví dụ {{FileNotFoundException | IOException}}) thì compiler báo lỗi "exception FileNotFoundException is already caught by IOException".
> Senior tip: luôn log {{e.getSuppressed()}} khi xử lý lỗi try-with-resources; trên production suppressed exception thường chứa manh mối gốc (ví dụ close connection thất bại do network, mà try block cũng fail do query timeout).`
},
{
  id: 'qz-core-069', topic: 'core', level: 'senior',
  q: `Hai resource {{R1}}, {{R2}} implement {{AutoCloseable}}. Khối try-with-resources ném exception từ try block và close() cũng ném exception:
~~~java
try (R1 r1 = ...; R2 r2 = ...) {
    throw new RuntimeException("try");
}
~~~
Nếu {{r2.close()}} cũng ném {{IOException("close")}}, exception cuối cùng ném ra là gì?`,
  options: [
    `RuntimeException("try") — exception từ try block, IOException("close") bị suppressed`,
    `IOException("close") — exception từ close() ghi đè exception try`,
    `Ném cả hai cùng lúc (multiple exceptions)`,
    `IllegalStateException vì close ném khi đang unwind exception khác`
  ],
  answer: 0,
  explain: `**Tóm tắt:** try-with-resources: exception từ **try block là chính** (primary). Exception từ {{close()}} của các resource (theo thứ tự ngược: resource sau close trước) bị gắn là **suppressed** vào exception chính. Không ghi đè, không ném nhiều exception cùng lúc.
### Vì sao đúng
Thứ tự thực thi:
1. try block ném {{RuntimeException("try")}} → đây là exception chính.
2. JVM gọi {{r2.close()}} (resource khai báo sau) → ném {{IOException("close")}} → bị **suppressed** vào exception chính.
3. JVM gọi {{r1.close()}} → nếu cũng ném thì cũng suppressed.
4. Ném exception chính {{RuntimeException("try")}} kèm {{getSuppressed()}} chứa {{IOException("close")}}.
### Vì sao các phương án còn lại sai
- **B**: exception close **không** ghi đè exception try; nó bị suppressed.
- **C**: Java chỉ ném **một** exception tại một thời điểm; suppressed được mang theo.
- **D**: không ném IllegalStateException; cơ chế suppressed được thiết kế đúng cho trường hợp này.
> Senior tip: khi debug, luôn in {{e.getSuppressed()}}. Trên log production, suppressed exception thường là "nguyên nhân gốc" (ví dụ DB connection leak, network reset khi close) mà exception chính chỉ là "triệu chứng" (query timeout).`
},
{
  id: 'qz-core-070', topic: 'core', level: 'senior',
  q: `Method generic sau có vấn đề gì? (Java 17)
~~~java
public static <T> void addAll(List<T> dest, List<T> src) {
    dest.addAll(src);
}
~~~`,
  options: [
    `Không compile vì {{List<T>>}} không covariant; {{src}} nên là {{List<? extends T>>}} để cho phép thêm từ list con`,
    `Compile được nhưng runtime ném {{ClassCastException}} khi {{src}} chứa subtype của {{T}}`,
    `Compile được và chạy an toàn; không cần thay đổi`,
    `Phải dùng {{List<? super T>>}} cho {{dest}} để ghi an toàn`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{List<T>>}} **invariant** (không covariant, không contravariant). {{List<Dog>>}} **không** phải subtype của {{List<Animal>>}}. Để đọc từ {{src}} (producer) an toàn, dùng {{List<? extends T>>}} (PECS: producer extends).
### Vì sao đúng
Với signature {{addAll(List<T> dest, List<T> src)}}, caller truyền {{List<Animal> dest, List<Dog> src}} sẽ **lỗi biên dịch** vì {{List<Dog>>}} không gán được cho {{List<Animal>>}} (invariant). Sửa:
~~~java
public static <T> void addAll(List<? super T> dest, List<? extends T> src) {
    dest.addAll(src); // dest: consumer (ghi) → super; src: producer (đọc) → extends
}
~~~
{{List<? super T>>}} cho {{dest}} (ghi vào) và {{List<? extends T>>}} cho {{src}} (đọc từ) là PECS chuẩn.
### Vì sao các phương án còn lại sai
- **B**: Java generic erasure → runtime không biết {{T}}, không ném ClassCastException ở đây (chỉ có unchecked warning nếu cast raw type).
- **C**: không an toàn về kiểu; caller không truyền được List subtype.
- **D**: {{dest}} cần {{? super T}} (consumer), không phải {{? extends T}}. {{? extends T}} chỉ đọc được, không add được.
> Senior tip: PECS: **Producer Extends, Consumer Super**. Collection đọc (src) → {{? extends T}}; collection ghi (dest) → {{? super T}}. Đây là pattern cốt lõi thiết kế API generic linh hoạt ({{Collections.copy}}, {{Stream}}, v.v.).`
},
{
  id: 'qz-core-071', topic: 'core', level: 'senior', multi: true,
  q: `Về {{final}} và {{static}} trong Java 17, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Biến {{final}} tham chiếu object immutable ({{String}}, {{Integer}}) thì object thực sự không thể thay đổi; nhưng {{final List<String>}} vẫn có thể {{add}} phần tử`,
    `Method {{static}} có thể truy cập biến instance {{non-static}} nếu biến đó {{public}}`,
    `Biến {{static final}} primitive hoặc String được khởi tạo tại khai báo → trở thành **compile-time constant**, trình biên dịch inline giá trị vào bytecode caller`,
    `Class {{final}} không thể extends class khác, và cũng không thể implements interface`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{final}} trên reference chỉ cấm **gán lại tham chiếu** (reassign), không cấm mutate object bên trong. {{static final}} primitive/String khởi tạo tại khai báo → constant folding (inline vào bytecode gọi). {{static}} không truy cập được instance member (public cũng không). Class {{final}} không thể **bị** kế thừa, nhưng bản thân nó vẫn extends class khác và implements interface bình thường.
### Vì sao đúng
- **final List**: đúng — {{final List<String> list = new ArrayList<>(); list.add("x");}} **compile và chạy được**. {{final}} bảo vệ biến {{list}} không trỏ sang list khác, nhưng list object nội bộ vẫn mutable.
- **static final constant**: đúng — {{static final int MAX = 100;}} hoặc {{static final String NAME = "App";}} được coi là constant expression (JLS 15.28). Compiler thay mọi {{Class.MAX}} trong code khác bằng literal {{100}} ngay lúc biên dịch. Đổi giá trị constant mà **không** recompile caller thì caller vẫn dùng giá trị cũ đã inline → nguy hiểm khi đổi constant public API.
### Vì sao các phương án còn lại sai
- **static truy cập instance**: {{static}} method không có {{this}}, không truy cập instance field/method **dù public**. Cần instance reference.
- **final class**: {{final}} nghĩa là class **không thể bị** kế thừa; bản thân nó vẫn {{extends}} class khác và {{implements}} interface bình thường (ví dụ {{String}} là final và implements {{CharSequence}}, {{Comparable}}). Phát biểu sai cả hai vế.
> Senior tip: hằng {{static final}} public là API contract — đổi giá trị phải rebuild **tất cả** module dependency. Dùng {{static final}} private hoặc method getter nếu có thể thay đổi.`
},
{
  id: 'qz-core-072', topic: 'core', level: 'senior',
  q: `Method {{void modify(List<String> list)}} nhận danh sách từ caller. Bên trong method: {{list = new ArrayList<>(); list.add("x");}}. Sau khi gọi, danh sách gốc của caller có thay đổi không?`,
  options: [
    `Có, vì Java pass-by-reference cho object`,
    `Không, vì Java pass-by-value (copy reference); gán {{list = new...}} chỉ thay đổi bản sao tham chiếu cục bộ`,
    `Có, vì {{list}} trỏ đến cùng object; {{new ArrayList}} tạo object mới nhưng reference cũ vẫn trỏ đến object cũ`,
    `Phụ thuộc: nếu caller truyền {{ArrayList}} thì có, {{LinkedList}} thì không`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Java **luôn pass-by-value**. Với object, giá trị truyền là **bản sao của tham chiếu (reference)**. Bên trong method, {{list}} là biến cục bộ trỏ đến cùng object với caller. Gán {{list = new ArrayList<>()}} làm biến cục bộ trỏ sang object mới — **không ảnh hưởng** biến caller (vẫn trỏ object cũ).
### Vì sao đúng
~~~java
List<String> caller = new ArrayList<>();
caller.add("a");
modify(caller); // list (local) trỏ cùng object caller
// trong modify: list = new ArrayList<>(); list.add("x");
// caller vẫn trỏ ArrayList cũ chứa ["a"]
~~~
Chỉ khi **mutate** object qua reference ({{list.add}}, {{list.clear}}) thì caller thấy thay đổi. **Reassign** tham chiếu cục bộ không ảnh hưởng caller.
### Vì sao các phương án còn lại sai
- **A**: Java **không** pass-by-reference. Không có cơ chế "out parameter" như C++ {{&}}.
- **C**: logic ngược — {{new ArrayList}} tạo object mới, biến local trỏ sang object mới, caller vẫn giữ reference cũ.
- **D**: hành vi không phụ thuộc kiểu thực thi (ArrayList/LinkedList); pass-by-value áp dụng đồng nhất mọi kiểu tham chiếu.
> Senior tip: để method thay đổi danh sách caller, dùng **mutate** ({{list.clear(); list.addAll(newData)}}) hoặc trả về list mới ({{return new ArrayList<>(newData);}}). Tránh gán lại tham số — pattern này gây bug khó tìm vì caller không thấy thay đổi.`
},
{
  id: 'qz-core-073', topic: 'core', level: 'senior', multi: true,
  q: `Về autoboxing/unboxing và cache, phát biểu nào đúng? (Chọn 2)`,
  options: [
    `{{Integer a = 127; Integer b = 127; a == b}} → {{true}} (cache -128..127)`,
    `{{Long a = 127L; Long b = 127L; a == b}} → {{true}} (Long cũng có cache -128..127)`,
    `{{Integer i = null; int x = i;}} → ném {{NullPointerException}} tại dòng gán (unboxing null)`,
    `{{Double a = 1.0; Double b = 1.0; a == b}} → {{true}} (Double cache giá trị nhỏ)`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Integer cache -128..127 (JLS bắt buộc). Long **có cache** -128..127 (từ Java 5, {{Long.valueOf}} cache) nhưng **không bắt buộc** bởi spec; một số JVM có thể không cache. Double/Float **không có cache**. Unboxing {{null}} wrapper ném {{NullPointerException}}.
### Vì sao đúng
- **A**: đúng — {{Integer.valueOf(127)}} trả cached instance. {{a == b}} so sánh reference → true.
- **C**: đúng — {{Integer i = null; int x = i;}} dịch thành {{int x = i.intValue();}} → gọi method trên null → NPE.
### Vì sao các phương án còn lại sai
- **B**: {{Long}} có cache -128..127 trong hầu hết JVM (HotSpot), nhưng **JLS không yêu cầu**. Không nên dựa vào {{Long a = 127L; a == b}} trên production. Dùng {{equals}}.
- **D**: {{Double}}/{{Float}} **không cache** bất kỳ giá trị nào. {{Double.valueOf(1.0)}} luôn tạo object mới → {{a == b}} false.
> Senior tip: quy tắc an toàn: **so sánh wrapper dùng {{equals}}**, không dùng {{==}}. Chỉ dùng {{==}} khi chắc chắn cả hai là primitive hoặc đã kiểm tra null và dùng primitive. Với Long, đừng tin cache — dùng {{equals}}.`
},
{
  id: 'qz-core-074', topic: 'core', level: 'senior',
  q: `Generic method {{<T> T pick(T a, T b)}} được gọi bằng {{pick("hello", 123)}}. Kiểu {{T}} suy ra là gì và kết quả compile thế nào? (Java 17)`,
  options: [
    `{{T = Object}}; compile thành công, trả về {{Object}}`,
    `{{T = String}}; compile lỗi vì {{123}} (int) không gán được cho {{String}}`,
    `{{T = Serializable & Comparable<?>}}; compile thành công (intersection type)`,
    `Lỗi biên dịch: không suy ra được kiểu chung cho {{String}} và {{int}}`
  ],
  answer: 2,
  explain: `**Tóm tắt:** Java generic type inference tìm **greatest lower bound (GLB)** / **intersection type** của các đối số. {{String}} implements {{Serializable, Comparable<String>, CharSequence...}}. {{Integer}} (boxed từ {{123}}) implements {{Serializable, Comparable<Integer>...}}. Kiểu chung cụ thể nhất là intersection {{Serializable & Comparable<?>}}.
### Vì sao đúng
- {{pick("hello", 123)}}: đối số 1 {{String}}, đối số 2 {{Integer}} (autobox {{123}}). {{String}} và {{Integer}} không có quan hệ cha-con, GLB không phải {{Object}} (quá rộng) mà là **intersection của các interface chung**: cả hai implements {{Serializable}} và {{Comparable}} (raw type {{Comparable<?>}}).
- Kết quả: method trả về {{Serializable & Comparable<?>}}, gán được cho biến kiểu đó.
~~~java
Serializable & Comparable<?> res = pick("hello", 123); // compile OK
~~~
### Vì sao các phương án còn lại sai
- **A**: {{Object}} là upper bound, không phải GLB. Compiler chọn kiểu **cụ thể nhất** (most specific) thỏa mãn ràng buộc.
- **B**: autoboxing {{123}} thành {{Integer}}; {{String}} và {{Integer}} không liên quan → không ép được lẫn nhau.
- **D**: luôn suy ra được intersection type (ít nhất {{Object}}), không bao giờ "không suy ra được" với đối số reference.
> Senior tip: intersection type xuất hiện khi truyền nhiều đối số khác kiểu cho cùng một type parameter. Tránh dùng intersection type trong API public (khó đọc, không thể cast an toàn). Nếu cần, overload method hoặc dùng {{Object}} tường minh.`
},
{
  id: 'qz-modern-061', topic: 'modern', level: 'senior',
  q: `Record {{Address(String city, String district)}} và {{Person(String name, Address addr)}}. Dùng pattern matching cho switch (Java 21) để trích xuất tên thành phố từ {{Person}}. Code nào đúng?
~~~java
record Address(String city, String district) {}
record Person(String name, Address addr) {}
Person p = new Person("An", new Address("Hanoi", "Cau Giay"));
~~~`,
  options: [
    `switch (p) { case Person(String name, Address(String city, _)) -> city; }`,
    `switch (p) { case Person(var name, Address(var city, var _)) -> city; }`,
    `switch (p) { case Person(String name, Address addr) -> addr.city(); }`,
    `switch (p) { case Person p when p.addr().city().equals("Hanoi") -> p.addr().city(); }`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Java 21 hỗ trợ **nested record pattern**: {{case Person(var name, Address(var city, var _))}} vừa kiểm tra kiểu, vừa deconstruct lồng nhau — {{var city}} bind trực tiếp component {{city}} của {{Address}} bên trong {{Person}}.
### Vì sao đúng
- Record pattern {{case Type(var component1, var component2...)}} deconstruct component theo thứ tự khai báo.
- Lồng record pattern: {{Address(var city, var _)}} deconstruct {{Address}} bên trong {{Person}}.
- Dấu {{_}} (wildcard pattern, Java 21) bỏ qua component không cần dùng.
### Vì sao các phương án sai
- **A**: cú pháp {{Address(String city, _)}} không hợp lệ; pattern variable phải dùng {{var}} hoặc kiểu tường minh {{String city}} (nhưng không cho phép bỏ qua component bằng {{_}} ở cấp ngoài).
- **C**: không deconstruct lồng nhau; chỉ bind {{addr}} rồi gọi accessor — đúng nhưng không dùng record pattern lồng nhau như yêu cầu.
- **D**: dùng guard pattern thay vì deconstruction; dài dòng hơn.
### Ví dụ cụ thể
~~~java
String city = switch (p) {
    case Person(var name, Address(var city, var _)) -> city;
    default -> "Unknown";
}; // "Hanoi"
~~~
### Lỗi hay gặp
- Quên {{var}} trước component pattern: {{case Person(name, Address(city, _))}} báo lỗi "pattern variable expected".
- Dùng {{_}} sai chỗ: wildcard chỉ dùng trong nested pattern hoặc {{case _}} (default), không thể dùng làm tên biến.
> Senior tip: nested record pattern rất gọn cho domain model phức tạp (Order -> OrderLine -> Product). Compiler kiểm tra exhaustiveness nếu selector là sealed type.`
},
{
  id: 'qz-modern-062', topic: 'modern', level: 'senior', multi: true,
  q: `Sealed interface {{Vehicle}} permits {{Car}}, {{Truck}}. Class {{Car}} là {{final}}, nhưng {{Truck}} **không final** (cho phép subclass). Những phát biểu nào đúng? (Chọn 2)
~~~java
sealed interface Vehicle permits Car, Truck {}
final class Car implements Vehicle {}
class Truck implements Vehicle {} // non-final
~~~`,
  options: [
    `Switch exhaustive trên {{Vehicle}} **bắt buộc** có {{default}} vì {{Truck}} có thể có subclass không nằm trong permits`,
    `Compiler **không** cho phép {{Truck}} non-final khi khai báo trong permits`,
    `Thêm subclass {{ElectricTruck extends Truck}} làm switch exhaustive cũ trên {{Vehicle}} **không biên dịch được** (nếu không có default)`,
    `Khai báo {{non-sealed class Truck implements Vehicle}} thì mới cho phép subclass tự do`,
    `Sealed interface chỉ hoạt động khi **tất cả** permitted subtype đều {{final}}`
  ],
  answer: [0, 3],
  explain: `**Tóm tắt:** Permitted subtype của sealed type có thể là {{final}}, {{sealed}}, hoặc {{non-sealed}}. Nếu có subtype {{non-sealed}} (hoặc class thường non-final), compiler **không thể đảm bảo exhaustiveness** lúc compile-time vì có thể có subclass không xác định trước → switch trên sealed type **bắt buộc có default**.
### Vì sao đúng
- **A**: đúng. {{Truck}} non-final → mở cửa cho subclass vô hạn → exhaustiveness check thất bại → bắt buộc {{default}}.
- **D**: đúng. Muốn khai báo rõ ràng cho phép subclass tùy ý, dùng từ khóa {{non-sealed}}: {{non-sealed class Truck implements Vehicle}}. Class thường không có {{final}}/{{sealed}}/{{non-sealed}} cũng được hiểu là non-sealed.
### Vì sao các phương án sai
- **B**: sai. Permits cho phép cả final, sealed, non-sealed.
- **C**: sai. Vì {{Truck}} non-final, switch cũ đã có {{default}} nên thêm subclass **vẫn biên dịch được** (default bắt subclass mới). Chỉ khi switch **không có default** thì mới lỗi — nhưng compiler đã bắt buộc phải có default từ đầu.
- **E**: sai. Sealed interface hoạt động bình thường với mix final/sealed/non-sealed; chỉ exhaustiveness check mới bị ảnh hưởng.
### Ví dụ cụ thể
~~~java
sealed interface Vehicle permits Car, Truck {}
final class Car implements Vehicle {}
non-sealed class Truck implements Vehicle {} // rõ ràng cho phép subclass

String desc(Vehicle v) {
    return switch (v) {
        case Car c -> "Car";
        case Truck t -> "Truck"; // không exhaustive vì Truck non-sealed
        default -> "Other Vehicle"; // BẮT BUỘC
    };
}
~~~
### Lỗi hay gặp
- Tưởng sealed type luôn cho exhaustiveness check hoàn hảo → quên thêm default khi có non-sealed subtype.
- Dùng {{sealed class Truck}} khi muốn cho phép subclass trong cùng module → đúng, nhưng subclass phải cũng nằm trong permits của Truck.
> Senior tip: API công khai nên dùng {{final}} hoặc {{sealed}} cho permitted subtype; tránh {{non-sealed}} trừ khi thực sự cần mở rộng không kiểm soát.`
},
{
  id: 'qz-modern-063', topic: 'modern', level: 'senior',
  q: `Pattern matching cho switch (Java 21) với nested record pattern. Cho {{sealed interface Expr permits Const, Add}} và record {{Const(int value)}}, {{Add(Expr left, Expr right)}}. Switch nào tính đúng biểu thức {{1 + (2 + 3)}}?
~~~java
sealed interface Expr permits Const, Add {}
record Const(int value) implements Expr {}
record Add(Expr left, Expr right) implements Expr {}
Expr e = new Add(new Const(1), new Add(new Const(2), new Const(3)));
~~~`,
  options: [
    `switch (e) { case Const c -> c.value(); case Add(Const l, Const r) -> l.value() + r.value(); }`,
    `switch (e) { case Const c -> c.value(); case Add(var l, var r) -> eval(l) + eval(r); }`,
    `switch (e) { case Const c -> c.value(); case Add(Expr l, Expr r) -> l.value() + r.value(); }`,
    `switch (e) { case Const c -> c.value(); case Add(Add(Const ll, Const lr), Const r) -> ll.value() + lr.value() + r.value(); }`
  ],
  answer: 1,
  explain: `**Tóm tắt:** Dùng **recursive pattern** với {{var}}: {{case Add(var l, var r)}} bind hai component là {{Expr}}, sau đó gọi đệ quy {{eval(l)}} và {{eval(r)}}. Nested pattern như {{Add(Const l, Const r)}} chỉ khớp khi **cả hai con đều là Const** — không khớp với {{Add(Const, Add)}}.
### Vì sao đúng
- {{case Add(var l, var r)}}: deconstruct {{Add}} thành hai {{Expr}} bất kỳ (có thể Const hoặc Add lồng nhau).
- Gọi hàm đệ quy {{eval}} trên mỗi con xử lý được cây biểu thức tùy ý độ sâu.
- Exhaustive vì cover hết {{Const}} và {{Add}} (sealed interface).
### Vì sao các phương án sai
- **A**: {{Add(Const l, Const r)}} chỉ khớp khi **cả hai con là Const** — {{Add(Const(2), Const(3))}} khớp, nhưng {{Add(Const(1), Add(...))}} **không khớp** → rơi vào default hoặc MatchException.
- **C**: {{Add(Expr l, Expr r)}} dùng kiểu {{Expr}} làm pattern variable — hợp lệ nhưng {{l}} và {{r}} kiểu {{Expr}}, không có method {{value()}} (chỉ {{Const}} có) → lỗi biên dịch ở {{l.value()}}.
- **D**: hard-code độ sâu 2, không mở rộng được.
### Ví dụ cụ thể
~~~java
int eval(Expr e) {
    return switch (e) {
        case Const c -> c.value();
        case Add(var l, var r) -> eval(l) + eval(r); // đệ quy
    };
}
~~~
### Lỗi hay gặp
- Tưởng nested pattern {{Add(Const l, Const r)}} khớp mọi Add → bỏ qua trường hợp con là Add.
- Quên {{var}} trong pattern: {{Add(l, r)}} báo lỗi "pattern variable expected".
> Senior tip: recursive pattern + sealed type = algebraic data type xử lý an toàn. Compiler báo lỗi nếu quên case nào.`
},
{
  id: 'qz-modern-064', topic: 'modern', level: 'mid',
  q: `Text block (Java 15) kết hợp {{formatted(Object... args)}} (Java 15) và escape sequence. Đoạn code sau in ra gì?
~~~java
String template = """
    User: %s
    Action: %s
    Time: %tF %tT
    """;
String result = template.formatted("An", "LOGIN", new Date(1704067200000L), new Date(1704067200000L));
System.out.println(result);
~~~`,
  options: [
    `In ra 3 dòng, %s và %tF/%tT được thay thế, có newline cuối`,
    `In ra 1 dòng, các placeholder không bị thay vì text block không hỗ trợ formatted()`,
    `Ném IllegalFormatException vì %tF cần Calendar`,
    `In ra 3 dòng nhưng không có newline cuối vì formatted() cắt trailing newline`
  ],
  answer: 0,
  explain: `**Tóm tắt:** Text block hỗ trợ {{formatted(args)}} (Java 15) hoạt động như {{String.format}}. Placeholder {{%s}}, {{%tF}} (date ISO), {{%tT}} (time) được thay thế. Text block **giữ trailing newline** (newline trước {{"""}} đóng) → kết quả có newline cuối.
### Vì sao đúng
- {{formatted}} trên text block xử lý mọi format specifier của {{String.format}}.
- {{%tF}} = {{yyyy-MM-dd}}, {{%tT}} = {{HH:mm:ss}} (cần 2 đối số Date cho date và time).
- Trailing newline của text block được bảo toàn sau formatted.
### Vì sao các phương án sai
- **B**: text block hoàn toàn hỗ trợ formatted().
- **C**: {{%tF}}/{{%tT}} nhận {{Date}}, {{Calendar}}, {{Long}} (epoch ms), {{Instant}}... không ném exception.
- **D**: formatted() không cắt trailing newline; chỉ {{stripTrailing()}} mới cắt.
### Ví dụ cụ thể
~~~java
// epoch 1704067200000L = 2024-01-01 00:00:00 UTC
String result = template.formatted("An", "LOGIN", new Date(1704067200000L), new Date(1704067200000L));
// Kết quả (có newline cuối):
//     User: An
//     Action: LOGIN
//     Time: 2024-01-01 00:00:00
~~~
### Lỗi hay gặp
- Truyền 1 Date cho cả %tF và %tT → cả hai dùng cùng Date (OK), nhưng nếu format phức tạp hơn cần truyền đủ số lượng arg.
- Quên escape {{%}} khi muốn in chữ {{%}}: viết {{%%}}.
- Dùng text block làm SQL template: **không** dùng formatted() với giá trị user input (SQL injection); dùng PreparedStatement.
> Senior tip: text block + formatted() rất hợp cho log template, email template, code generation. Dùng {{stripIndent()}} nếu muốn bỏ incidental indentation trước khi format.`
},
{
  id: 'qz-modern-065', topic: 'modern', level: 'mid',
  q: `Khai báo {{var}} với generic type. Code nào dẫn tới **raw type warning** khi biên dịch?
~~~java
// A
var map1 = new HashMap<String, List<Integer>>();
// B
var map2 = new HashMap<>();
// C
var map3 = new HashMap<String, List<Integer>>() {{
// D
var map4 = Map.of("a", List.of(1, 2));
~~~`,
  options: [
    `A: diamond operator không làm việc với var`,
    `B: constructor không đối số + không diamond → var suy ra raw type HashMap`,
    `C: anonymous class với initializer block không tương thích với var`,
    `D: Map.of trả về type implementation cụ thể không phù hợp var`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{var map2 = new HashMap();}} (không diamond, không đối số) khiến {{var}} suy ra **raw type** {{HashMap}}. Code **biên dịch được** nhưng compiler cảnh báo *unchecked conversion* / raw type. Các trường hợp còn lại đều có đủ thông tin kiểu: A/C có type parameter tường minh, D suy ra từ return type của {{Map.of}}.
### Vì sao đúng
- **B**: {{new HashMap()}} là raw type constructor → {{var}} suy ra {{HashMap}} (raw). Mất generic safety, có warning.
- **A**: {{new HashMap<String, List<Integer>>()}} có diamond → suy ra {{HashMap<String, List<Integer>>}}.
- **C**: anonymous class có type parameter tường minh → suy ra anonymous subclass kiểu đầy đủ.
- **D**: {{Map.of}} return type là {{Map<K,V>}} → suy ra {{Map<String, List<Integer>>}}.
### Lỗi hay gặp
- Dùng {{var map = new HashMap();}} → raw type, mất generic safety. Luôn dùng diamond: {{var map = new HashMap<String, List<Integer>>();}}.
- Dùng {{var list = List.of();}} → suy ra {{List<Object>}} (không phải {{List<String>}}).
> Senior tip: var + diamond operator là cặp đôi vàng. Tránh var với constructor không đối số hoặc raw type.`
},
{
  id: 'qz-modern-066', topic: 'modern', level: 'mid',
  q: `{{Collectors.partitioningBy}} chia stream thành 2 nhóm theo predicate. Code sau cho kết quả gì?
~~~java
List<Integer> nums = List.of(1, 2, 3, 4, 5, 6);
Map<Boolean, List<Integer>> result = nums.stream()
    .collect(Collectors.partitioningBy(n -> n % 2 == 0,
        Collectors.mapping(n -> n * 10, Collectors.toList())));
System.out.println(result);
~~~`,
  options: [
    `{false=[10, 30, 50], true=[20, 40, 60]}`,
    `{false=[1, 3, 5], true=[2, 4, 6]}`,
    `{false=[10, 30, 50], true=[20, 40, 60]} nhưng key Boolean là true/false ngược`,
    `Lỗi biên dịch: partitioningBy không nhận downstream collector`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{partitioningBy}} có overload 2 tham số: predicate và downstream collector. Key luôn là {{Boolean}} ({{true}} cho thỏa predicate, {{false}} cho không thỏa). Downstream {{mapping(n -> n * 10, toList())}} biến đổi mỗi phần tử trước khi gom vào list.
### Vì sao đúng
- Predicate {{n -> n % 2 == 0}}: số chẵn → {{true}}, số lẻ → {{false}}.
- Downstream {{mapping(n -> n * 10, toList())}}: mỗi phần tử nhân 10 rồi gom list.
- Kết quả: {{false}} (lẻ) = {{[1*10, 3*10, 5*10]}} = {{[10, 30, 50]}}; {{true}} (chẵn) = {{[20, 40, 60]}}.
### Vì sao các phương án sai
- **B**: bỏ qua downstream mapping (chỉ partitioningBy mặc định {{toList()}}).
- **C**: key Boolean cố định: {{true}} = thỏa predicate (chẵn), {{false}} = không thỏa (lẻ).
- **D**: partitioningBy overload 2 tham số (predicate + downstream) đã có từ Java 8, hoàn toàn hợp lệ.
### Ví dụ cụ thể
~~~java
// partitioningBy với downstream counting()
Map<Boolean, Long> counts = nums.stream().collect(
    Collectors.partitioningBy(n -> n % 2 == 0, Collectors.counting()));
// {false=3, true=3}
~~~
### Lỗi hay gặp
- Nhầm key true/false: predicate trả true → group true.
- Dùng partitioningBy khi cần chia nhiều nhóm (>2) → dùng groupingBy.
> Senior tip: partitioningBy tối ưu cho chia 2 nhóm (valid/invalid, pass/fail). Downstream collector mạnh: mapping, filtering, counting, toSet()... tránh tạo list trung gian.`
},
{
  id: 'qz-modern-067', topic: 'modern', level: 'senior',
  q: `Cần làm phẳng (flatten) {{List<List<Integer>>}} thành {{List<Integer>}}. Stream collector nào đúng và hiệu quả?
~~~java
List<List<Integer>> nested = List.of(List.of(1, 2), List.of(3, 4), List.of(5));
~~~`,
  options: [
    `nested.stream().flatMap(List::stream).collect(Collectors.toList())`,
    `nested.stream().collect(Collectors.flatMapping(List::stream, Collectors.toList()))`,
    `nested.stream().collect(Collectors.mapping(List::stream, Collectors.toList()))`,
    `Cả flatMap(List::stream) lẫn Collectors.flatMapping(List::stream, toList()) đều đúng và cho cùng kết quả`
  ],
  answer: 3,
  explain: `**Tóm tắt:** Cả {{flatMap}} (trên stream) và {{flatMapping}} (collector, Java 9) đều làm phẳng nested collection. {{flatMap}} chuyển stream của stream thành stream đơn; {{flatMapping}} làm việc tương tự nhưng ở tầng collector, cho phép compose với các collector khác (ví dụ groupingBy -> flatMapping).
### Vì sao đúng
- **flatMap**: {{flatMap(List::stream)}} biến {{Stream<List<Integer>>}} thành {{Stream<Integer>}}, rồi {{toList()}}.
- **flatMapping**: {{flatMapping(List::stream, toList())}} là collector version, hữu ích khi làm downstream của {{groupingBy}}/{{partitioningBy}}.
- Kết quả cả hai: {{[1, 2, 3, 4, 5]}}.
### Vì sao các phương án sai
- **mapping**: {{mapping}} không làm phẳng; nó biến đổi mỗi phần tử thành **một** giá trị khác (mapping function trả về single value). {{List::stream}} trả về {{Stream<Integer>}} → kết quả sẽ là {{List<Stream<Integer>>}} (list của stream), không phải list integer.
### Ví dụ cụ thể
~~~java
// Dùng flatMapping làm downstream của groupingBy
Map<String, List<Integer>> byFirstDigit = nested.stream()
    .flatMap(List::stream)
    .collect(Collectors.groupingBy(n -> String.valueOf(n).substring(0, 1),
        Collectors.flatMapping(n -> Stream.of(n), Collectors.toList())));
// flatMapping ở đây dư thừa vì đã flatMap ở stream level
~~~
### Lỗi hay gặp
- Dùng {{mapping}} thay {{flatMapping}} khi function trả về collection/stream → kết quả lồng nhau.
- Quên import {{java.util.stream.Collectors.flatMapping}} (Java 9).
> Senior tip: {{flatMapping}} cho phép compose: {{groupingBy(key, flatMapping(mapper, toList()))}} gom và làm phẳng trong một pass. Hiệu quả hơn stream().flatMap().collect(groupingBy()) khi cần cả grouping và flattening.`
},
{
  id: 'qz-modern-068', topic: 'modern', level: 'mid', multi: true,
  q: `Optional {{flatMap}} vs {{map}} khi function trả về Optional. Code nào **không** dẫn tới {{Optional<Optional<String>>}}? (Chọn 2)
~~~java
Optional<String> opt = Optional.of("hello");
Function<String, Optional<String>> toUpperOpt = s -> Optional.of(s.toUpperCase());
~~~`,
  options: [
    `opt.map(toUpperOpt)`,
    `opt.flatMap(toUpperOpt)`,
    `opt.map(s -> s.toUpperCase())`,
    `opt.map(Optional::of)`,
    `opt.map(s -> Optional.of(s.toUpperCase()))`
  ],
  answer: [1, 2],
  explain: `**Tóm tắt:** {{map}} áp dụng function lên giá trị **bên trong** Optional và gói kết quả vào Optional mới. Nếu function **đã trả về Optional** → {{Optional<Optional<T>>}}. {{flatMap}} mong đợi function trả về Optional và **không gói thêm** (flatten).
### Vì sao đúng
- **B**: {{flatMap(toUpperOpt)}} — function trả {{Optional<String>}}, flatMap flatten → {{Optional<String>}}.
- **C**: {{map(s -> s.toUpperCase())}} — function trả String (không phải Optional), map gói → {{Optional<String>}}.
### Vì sao các phương án sai
- **A**: {{map(toUpperOpt)}} — function trả Optional, map gói thêm → {{Optional<Optional<String>>}} (lồng Optional).
- **D**: {{map(Optional::of)}} — {{Optional::of}} trả {{Optional<String>}}, map gói thêm → {{Optional<Optional<String>>}}.
- **E**: {{map(s -> Optional.of(s.toUpperCase()))}} — lambda trả Optional, map gói thêm → {{Optional<Optional<String>>}}.
### Trả lời phỏng vấn thế nào
"map dùng khi function trả giá trị thường; flatMap dùng khi function trả Optional. Dùng sai sẽ tạo Optional lồng nhau — dấu hiệu code smell."
> Senior tip: nếu đã có Optional<Optional<T>>, dùng {{flatMap(Function.identity())}} hoặc {{orElseThrow()}} để flatten.`
},
{
  id: 'qz-modern-069', topic: 'modern', level: 'senior',
  q: `StructuredTaskScope (Java 21 preview, JEP 453) cho phép chạy nhiều subtask song song và xử lý kết quả/lỗi tập trung. Code sau có vấn đề gì?
~~~java
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    var future1 = scope.fork(() -> layDuLieuA());
    var future2 = scope.fork(() -> layDuLieuB());
    scope.join();           // chờ tất cả
    scope.throwIfFailed();  // ném exception nếu có subtask fail
    return List.of(future1.get(), future2.get());
}
~~~`,
  options: [
    `join() không chờ exception, throwIfFailed() mới ném`,
    `fork() trả về Subtask (không phải Future), cần ép kiểu hoặc dùng get() trên Subtask`,
    `StructuredTaskScope không hỗ trợ generic type parameter cho kết quả`,
    `Cần gọi scope.join() TRƯỚC khi truy cập future.get(), nếu không có thể đọc kết quả chưa sẵn sàng`
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{StructuredTaskScope}} yêu cầu **gọi join() trước khi đọc kết quả** từ subtask. {{join()}} chờ tất cả subtask hoàn thành (thành công hoặc thất bại). Chỉ sau {{join()}} thì {{Subtask.get()}} (hoặc {{Future.get()}}) mới an toàn; gọi trước có thể ném {{IllegalStateException}} vì subtask chưa xong.
### Vì sao đúng
- {{fork()}} trả về {{Subtask<T>}} (extends {{Future<T>}}), submit subtask vào scope.
- {{join()}} block cho đến khi tất cả subtask hoàn thành (hoặc scope bị shutdown theo policy).
- {{throwIfFailed()}} kiểm tra sau join: nếu có subtask fail theo policy (ShutdownOnFailure: fail nhanh khi có exception), ném exception của subtask đó.
- Truy cập {{future.get()}} **trước join()** vi phạm contract → có thể đọc kết quả chưa sẵn sàng.
### Vì sao các phương án sai
- **A**: {{join()}} chờ tất cả hoàn thành (kể cả fail); {{throwIfFailed()}} chỉ ném exception nếu policy yêu cầu.
- **B**: {{fork()}} trả {{Subtask<T>}} — là subtype của {{Future<T>}}, có method {{get()}}.
- **C**: StructuredTaskScope hỗ trợ generic qua {{Subtask<T>}}.
### Ví dụ cụ thể
~~~java
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    Subtask<String> f1 = scope.fork(() -> apiA());
    Subtask<String> f2 = scope.fork(() -> apiB());
    scope.join();                  // bắt buộc trước khi đọc kết quả
    scope.throwIfFailed();         // ném nếu có fail
    return List.of(f1.get(), f2.get()); // an toàn
}
~~~
### Lỗi hay gặp
- Quên join() → đọc future.get() sớm → IllegalStateException.
- Dùng try-with-resources: scope tự shutdown khi thoát block, nhưng join() vẫn cần gọi tường minh.
> Senior tip: StructuredTaskScope (preview Java 21, chuẩn Java 24+) thay thế CompletableFuture.allOf() cho "fork-join có quản lý vòng đời". Policy: ShutdownOnFailure (fail fast), ShutdownOnSuccess (khi một task thành công).`
},
{
  id: 'qz-modern-070', topic: 'modern', level: 'senior', multi: true,
  q: `Virtual thread (Java 21) và {{ThreadLocal}} / {{ScopedValue}} (JDK 25). Phát biểu nào đúng? (Chọn 2)
~~~java
ThreadLocal<String> tl = new ThreadLocal<>();
tl.set("data");
Thread.startVirtualThread(() -> System.out.println(tl.get()));
~~~`,
  options: [
    `Virtual thread kế thừa ThreadLocal của thread cha (thread tạo virtual thread)`,
    `Virtual thread có ThreadLocal riêng, tl.get() trong virtual thread trả về null`,
    `ScopedValue (JDK 25) cho phép chia sẻ giá trị immutable an toàn giữa virtual thread con và cha`,
    `ThreadLocal trên virtual thread hiệu năng cao hơn platform thread vì stack trên heap`,
    `Để truyền context cho virtual thread, nên dùng ThreadLocal thay vì ScopedValue`
  ],
  answer: [1, 2],
  explain: `**Tóm tắt:** Virtual thread **không kế thừa** ThreadLocal của thread cha. Mỗi virtual thread có ThreadLocal riêng (rỗng ban đầu) → {{tl.get()}} trả {{null}}. {{ScopedValue}} (JDK 25, JEP 481) thiết kế cho structured concurrency: binding immutable data cho một scope, tự động nhìn thấy bởi virtual thread con trong scope đó.
### Vì sao đúng
- **B**: đúng. Virtual thread là thread độc lập, không copy ThreadLocal từ creator. ThreadLocal của virtual thread rỗng cho đến khi set.
- **C**: đúng. {{ScopedValue.where(key, value).run(() -> ...)}} bind giá trị cho scope hiện tại; mọi virtual thread fork trong scope (qua StructuredTaskScope) thấy giá trị đó. Immutable, an toàn, không leak memory như ThreadLocal.
### Vì sao các phương án sai
- **A**: sai. Đây là nhầm lẫn phổ biến. ThreadLocal **không** tự truyền sang virtual thread con.
- **D**: sai. ThreadLocal trên hàng triệu virtual thread tốn bộ nhớ (mỗi entry là object trong ThreadLocalMap). ScopedValue nhẹ hơn vì không lưu per-thread map.
- **E**: sai. ScopedValue là phương án khuyến nghị cho virtual thread; ThreadLocal là legacy.
### Ví dụ cụ thể
~~~java
// ThreadLocal: virtual thread không thấy giá trị cha
ThreadLocal<String> tl = new ThreadLocal<>();
tl.set("parent");
Thread.startVirtualThread(() -> System.out.println(tl.get())); // null

// ScopedValue (JDK 25): chia sẻ an toàn
ScopedValue<String> sv = ScopedValue.newInstance();
ScopedValue.where(sv, "shared").run(() -> {
    Thread.startVirtualThread(() -> System.out.println(sv.get())); // "shared"
    Thread.startVirtualThread(() -> System.out.println(sv.get())); // "shared"
});
~~~
### Lỗi hay gặp
- Dùng ThreadLocal cache user session cho virtual thread web server → mỗi request là virtual thread mới, ThreadLocal rỗng → bug authentication.
- Không dọn ThreadLocal trên virtual thread pool (nếu pool virtual thread) → memory leak.
> Senior tip: chuyển sang ScopedValue khi có JDK 25+. Trước đó, truyền context qua tham số method hoặc dùng StructuredTaskScope với custom context.`
},
{
  id: 'qz-modern-071', topic: 'modern', level: 'mid',
  q: `{{Collectors.teeing}} (Java 12) áp dụng HAI collector lên cùng một stream rồi gộp kết quả bằng một hàm thứ ba. Đoạn code sau in ra gì?
~~~java
List<Integer> nums = List.of(2, 4, 6);
double result = nums.stream().collect(Collectors.teeing(
    Collectors.summingDouble(Integer::doubleValue),
    Collectors.counting(),
    (sum, count) -> sum / count));
System.out.println(result);
~~~`,
  options: [
    `12.0`,
    `2.0`,
    `4.0`,
    `0.5`
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{teeing}} chạy hai collector song song trên cùng dữ liệu: {{summingDouble}} cho tổng {{12.0}}, {{counting}} cho số lượng {{3}}; hàm gộp {{sum / count}} = {{12.0 / 3}} = {{4.0}} (trung bình cộng).
### Vì sao đúng
- {{teeing(collector1, collector2, merger)}}: mỗi phần tử được đưa cho cả hai collector.
- Collector 1 {{summingDouble(Integer::doubleValue)}} cộng {{2 + 4 + 6}} = {{12.0}}.
- Collector 2 {{counting()}} đếm được {{3}} phần tử.
- Merger {{sum / count}} = {{12.0 / 3}} = {{4.0}}.
### Vì sao các phương án sai
- **A** {{12.0}}: chỉ là tổng, quên chia cho count ở bước merger.
- **B** {{2.0}}: kết quả nếu chia nhầm {{count / sum}} hoặc tính trung bình sai.
- **D** {{0.5}}: vô nghĩa, không khớp bất kỳ phép tính hợp lý nào ở đây.
### Ví dụ cụ thể
~~~java
// Tính min và max trong MỘT lần duyệt (thay vì 2 stream riêng)
var mm = list.stream().collect(Collectors.teeing(
    Collectors.minBy(Integer::compareTo),
    Collectors.maxBy(Integer::compareTo),
    (min, max) -> new int[]{min.get(), max.get()}));
~~~
### Lỗi hay gặp
- Tưởng {{teeing}} chạy tuần tự hai lần duyệt — thực ra nó gộp trong một collector, chỉ duyệt dữ liệu một lần.
- Merger trả về kiểu không khớp với kiểu khai báo của biến đích.
> Senior tip: {{teeing}} rất hợp khi cần nhiều thống kê cùng lúc (min/max, sum/count, list + size) mà không muốn duyệt stream nhiều lần. Thường dùng kèm các collector trả {{Optional}} như {{minBy}}/{{maxBy}}.`
},
{
  id: 'qz-modern-072', topic: 'modern', level: 'mid',
  q: `{{Optional.orElse}} và {{orElseGet}} khác nhau ở chỗ nào về thời điểm tính toán? Cho đoạn code sau, {{getDefault()}} in ra chữ {{LOAD}} rồi trả về {{Optional}} rỗng. Chuỗi {{LOAD}} được in ra bao nhiêu lần?
~~~java
Optional<String> opt = Optional.of("An");
String a = opt.orElse(getDefault());
String b = opt.orElseGet(() -> getDefault());
~~~`,
  options: [
    `In "LOAD" 2 lần vì cả orElse và orElseGet đều gọi getDefault()`,
    `In "LOAD" 1 lần (chỉ orElse gọi getDefault ngay cả khi opt có giá trị)`,
    `In "LOAD" 0 lần vì opt có giá trị nên không cần mặc định`,
    `Ném NoSuchElementException vì orElseGet không chạy khi opt rỗng`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{orElse(value)}} nhận một **giá trị đã tính sẵn** nên luôn được tính (eager) dù Optional có giá trị; {{orElseGet(supplier)}} nhận một hàm, chỉ gọi khi Optional **rỗng** (lazy). Ở đây {{getDefault()}} bị gọi 1 lần bởi {{orElse}}, còn lambda của {{orElseGet}} không chạy vì {{opt}} có giá trị.
### Vì sao đúng
- {{opt.orElse(getDefault())}}: Java phải tính {{getDefault()}} trước khi truyền vào → in {{LOAD}} 1 lần.
- {{opt.orElseGet(() -> getDefault())}}: lambda chỉ được thực thi nếu cần giá trị mặc định; {{opt}} đang là {{Optional.of("An")}} nên không gọi.
### Vì sao các phương án sai
- Phương án 'In "LOAD" 2 lần': nhầm {{orElseGet}} là eager; thực ra nó lazy và không chạy khi {{opt}} có giá trị.
- Phương án 'In "LOAD" 0 lần': nhầm {{orElse}} là lazy; thực ra đối số của {{orElse}} luôn được tính trước khi gọi.
- Phương án 'Ném NoSuchElementException': {{orElse}}/{{orElseGet}} không ném {{NoSuchElementException}} (chỉ {{get()}} trên Optional rỗng mới ném).
### Ví dụ cụ thể
~~~java
// NẶNG: getDefault() gọi DB mất 200ms — nhưng vẫn chạy dù opt có sẵn!
String v = opt.orElse(getDefault());      // luôn 200ms
// TỐT: chỉ gọi khi thực sự rỗng
String v2 = opt.orElseGet(this::getDefault); // 0ms khi opt có giá trị
~~~
### Lỗi hay gặp
- Dùng {{orElse}} với giá trị mặc định tốn kém (gọi DB, gọi API) → lãng phí tài nguyên mỗi request.
- Tưởng {{orElseGet}} nhận giá trị; nó nhận {{Supplier<? extends T>}}, phải truyền lambda.
> Senior tip: mặc định dùng {{orElseGet}} cho giá trị mặc định "đắt", hoặc {{orElseThrow}} nếu thiếu giá trị là lỗi. {{orElse}} chỉ hợp với hằng số/chi phí thấp.`
},
{
  id: 'qz-modern-073', topic: 'modern', level: 'mid', multi: true,
  q: `Từ khóa {{var}} (Java 10) chỉ dùng được cho **biến cục bộ**. Những khai báo nào **KHÔNG biên dịch được**? (Chọn 2)
~~~java
// A
var count = 10;
// B
class Foo { private var name = "x"; }
// C
var items = new ArrayList<String>();
// D
public var build() { return 1; }
// E
for (var s : List.of("a", "b")) { }
~~~`,
  options: [
    `A: var count = 10; (biến cục bộ có initializer)`,
    `B: private var name = "x"; (var làm field)`,
    `C: var items = new ArrayList<String>(); (diamond + initializer)`,
    `D: public var build() { return 1; } (var làm kiểu trả về)`,
    `E: for (var s : List.of("a","b")) (var trong enhanced for)`
  ],
  answer: [1, 3],
  explain: `**Tóm tắt:** {{var}} chỉ hợp lệ cho biến cục bộ có initializer. Nó **không** dùng được làm field (B), kiểu trả về của method (D), kiểu tham số, hay biến không có initializer. {{var}} trong enhanced for (E) và biến cục bộ có initializer (A, C) đều hợp lệ.
### Vì sao đúng
- **B**: field là biến instance/static, không phải biến cục bộ → {{var}} bị cấm.
- **D**: kiểu trả về phải xác định tại thời điểm khai báo; {{var}} không phải kiểu thật → bị cấm.
### Vì sao các phương án sai
- **A**: biến cục bộ {{var count = 10;}} suy ra {{int}} — hợp lệ.
- **C**: {{var items = new ArrayList<String>();}} suy ra {{ArrayList<String>}} — hợp lệ (có diamond và initializer).
- **E**: {{for (var s : list)}} là biến cục bộ trong vòng lặp — hợp lệ từ Java 10.
### Ví dụ cụ thể
~~~java
var x = 5;                 // OK: local
for (var i = 0; i < 3; i++) // OK: local trong for
var list = new ArrayList<String>(); // OK
// var y;                  // LỖI: thiếu initializer
// var z = null;           // LỖI: không suy ra kiểu từ null
~~~
### Lỗi hay gặp
- Cố dùng {{var}} cho field để "cho gọn" → lỗi biên dịch.
- {{var x = null;}} → không suy ra được kiểu (null không mang thông tin kiểu).
> Senior tip: {{var}} chỉ để giảm lặp khi kiểu đã rõ ở vế phải (constructor generic dài). Không lạm dụng cho kiểu đơn giản như {{int}}, {{String}}.`
},
{
  id: 'qz-modern-074', topic: 'modern', level: 'mid',
  q: `Pattern matching cho switch (Java 21) cho phép {{case null}} để xử lý null an toàn. Đoạn code sau in ra gì?
~~~java
String s = null;
String r = switch (s) {
    case String t -> "str";
    case null -> "null";
};
System.out.println(r);
~~~`,
  options: [
    `Ném NullPointerException vì s là null`,
    `"str"`,
    `"" (chuỗi rỗng)`,
    `"null"`
  ],
  answer: 3,
  explain: `**Tóm tắt:** Java 21 cho phép {{case null}} trong switch pattern matching. Khi selector là {{null}}, nhánh {{case null}} khớp và trả về {{'"null"'}}. Nếu **không có** {{case null}} (hoặc {{default}}), switch trên null sẽ ném {{NullPointerException}}.
### Vì sao đúng
- Selector {{s}} là {{null}} → so khớp lần lượt: {{case String t}} không khớp (null không phải String), {{case null}} khớp → trả {{'"null"'}}.
- Đây chính là lý do JEP 441 thêm {{case null}}: trước đây phải tự kiểm tra null trước switch.
### Vì sao các phương án sai
- **A**: chỉ ném NPE khi **thiếu** {{case null}}/{{default}}; ở đây đã có {{case null}} nên an toàn.
- **B** {{'"str"'}}: {{case String t}} không khớp null.
- **C** {{""}}: không có nhánh nào trả chuỗi rỗng.
### Ví dụ cụ thể
~~~java
String f(Object o) {
    return switch (o) {
        case null -> "IS_NULL";
        case String s -> "str:" + s;
        default -> "other";
    };
}
// f(null) => "IS_NULL", không ném NPE
~~~
### Lỗi hay gặp
- Quên {{case null}} rồi tưởng switch an toàn với null → NPE lúc runtime.
- Đặt {{case null}} sau {{default}}: {{default}} đã bắt hết nên {{case null}} thành unreachable (lỗi biên dịch).
> Senior tip: khi viết switch trên giá trị có thể null (request param, DB column), luôn thêm {{case null}} đầu tiên. Nếu dùng {{default}} thì đặt {{case null, default ->}} gộp chung.`
},
{
  id: 'qz-modern-075', topic: 'modern', level: 'senior',
  q: `{{takeWhile}} và {{dropWhile}} (Java 9) khác {{filter}}: chúng **dừng ngay** khi gặp phần tử đầu tiên không thỏa predicate. Cho danh sách sau, {{a}} là kết quả của {{takeWhile}}?
~~~java
List<Integer> nums = List.of(1, 3, 5, 2, 4, 6);
List<Integer> a = nums.stream().takeWhile(n -> n < 4).toList();
~~~`,
  options: [
    `[1, 3]`,
    `[1, 3, 2]`,
    `[5, 2, 4, 6]`,
    `[1, 3, 5, 2]`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{takeWhile(p)}} giữ các phần tử đầu cho tới khi gặp phần tử **đầu tiên** không thỏa {{p}} rồi dừng hẳn (không xét tiếp). Với {{n < 4}}: lấy {{1}} (ok), {{3}} (ok), gặp {{5}} (thỏa? không) → dừng → {{[1, 3]}}.
### Vì sao đúng
- {{takeWhile}} đi tuần tự: {{1<4}} lấy, {{3<4}} lấy, {{5<4}} sai → dừng, bỏ qua toàn bộ phần còn lại kể cả {{2}} (dù 2<4).
- Đây là điểm khác {{filter}}: {{filter}} sẽ quét hết và giữ cả {{2}} → {{[1,3,2]}}.
### Vì sao các phương án sai
- **B** {{[1,3,2]}}: là kết quả của {{filter(n -> n<4)}}, không phải {{takeWhile}}.
- **C** {{[5,2,4,6]}}: là kết quả của {{dropWhile(n -> n<4)}} (bỏ 1,3 rồi giữ phần còn lại).
- **D** {{[1,3,5,2]}}: không khớp logic takeWhile nào.
### Ví dụ cụ thể
~~~java
List<Integer> nums = List.of(1, 3, 5, 2, 4, 6);
nums.stream().takeWhile(n -> n < 4).toList(); // [1, 3]
nums.stream().dropWhile(n -> n < 4).toList(); // [5, 2, 4, 6]
nums.stream().filter(n -> n < 4).toList();    // [1, 3, 2]
~~~
### Lỗi hay gặp
- Dùng {{takeWhile}} trên stream **không có thứ tự** (HashSet) → kết quả tùy ý vì "phần tử đầu tiên" không xác định.
- Nhầm {{takeWhile}} với {{filter}}: takeWhile dừng sớm, filter quét toàn bộ.
> Senior tip: {{takeWhile}}/{{dropWhile}} rất hợp xử lý list đã sắp xếp (ví dụ log theo thời gian tăng dần, lấy tới khi vượt ngưỡng). Trên stream unordered, hãy dùng {{filter}}.`
},
{
  id: 'qz-modern-076', topic: 'modern', level: 'senior',
  q: `Text block (Java 15) tự cắt **indentation ngoài lề** (incidental indentation) dựa trên mức thụt nhỏ nhất của mọi dòng không trống và dòng chứa dấu {{"""}} đóng. Đoạn code sau in ra gì? ({{\\\\n}} biểu thị ký tự xuống dòng)
~~~java
String s = """
    Hello
      World
    """;
System.out.print(s);
~~~`,
  options: [
    `    Hello\\\\n      World\\\\n (giữ nguyên thụt lề)`,
    `Hello\\\\nWorld\\\\n (cắt hết thụt lề)`,
    `Hello\\\\n  World\\\\n (giữ 2 space trước World, có newline cuối)`,
    `Hello\\\\n      World\\\\n (cắt 4 space đầu nhưng giữ 6 space của World)`
  ],
  answer: 2,
  explain: `**Tóm tắt:** Text block cắt số space chung nhỏ nhất của tất cả các dòng (kể cả dòng {{"""}} đóng). Ở đây mức nhỏ nhất là {{4}} (dòng {{Hello}} và dòng {{"""}} đều thụt 4). Sau khi cắt 4: {{Hello}} (0 space), {{World}} còn {{6-4=2}} space, và giữ newline cuối trước {{"""}}.
### Vì sao đúng
- Các dòng: {{    Hello}} (4), {{      World}} (6), {{    }} """ (4). Min = 4.
- Cắt 4 space mỗi dòng → {{Hello}}, {{  World}} (còn 2 space), rồi newline cuối.
- Kết quả: {{Hello}} + newline + {{  World}} + newline cuối.
### Vì sao các phương án sai
- **A**: không cắt indentation — sai, text block luôn cắt incidental indentation.
- **B**: cắt hết cả 2 space của World — sai, chỉ cắt mức chung nhỏ nhất (4), không cắt phần dư.
- **D**: cắt 4 nhưng giữ nguyên 6 space của World (quên trừ) — sai, phải trừ 4.
### Ví dụ cụ thể
~~~java
String s = """
    A
      B
    """;
// s = "A\\n  B\\n"  (A 0 space, B 2 space, newline cuối)
~~~
### Lỗi hay gặp
- Đặt dấu {{"""}} đóng thụt sâu hơn nội dung → mức cắt nhỏ hơn, dư space đầu dòng.
- Tưởng newline cuối bị cắt — không, {{stripTrailing()}} mới cắt newline cuối.
> Senior tip: đặt {{"""}} đóng cùng mức thụt với dòng nội dung ngoài cùng để kiểm soát chính xác indentation. Dùng {{stripIndent()}} khi cần chuẩn hoá thêm.`
},
{
  id: 'qz-modern-077', topic: 'modern', level: 'senior',
  q: `{{Stream.iterate}} có overload 3 tham số (Java 9): {{iterate(seed, hasNext, next)}}. Đoạn code sau cho kết quả gì?
~~~java
List<Integer> r = Stream.iterate(1, n -> n < 5, n -> n + 1).toList();
~~~`,
  options: [
    `[1, 2, 3, 4, 5]`,
    `[1, 2, 3, 4]`,
    `[2, 3, 4, 5]`,
    `Lỗi biên dịch: iterate không có overload 3 tham số`
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{iterate(seed, hasNext, next)}} bắt đầu từ {{seed=1}}, sinh phần tử kế bằng {{next}} ({{n+1}}), và **dừng** khi {{hasNext}} ({{n<5}}) sai. Chuỗi: 1 (hasNext 1<5 đúng, lấy), 2, 3, 4; tới 5 thì {{5<5}} sai → dừng → {{[1,2,3,4]}}.
### Vì sao đúng
- Khởi tạo 1; kiểm tra {{1<5}} đúng → nhận 1; next → 2; {{2<5}} đúng → nhận 2; ... nhận 4; next → 5; {{5<5}} sai → kết thúc.
- Kết quả {{[1,2,3,4]}} (không có 5 vì 5 không thỏa hasNext).
### Vì sao các phương án sai
- **A** {{[1,2,3,4,5]}}: overload 3 tham số loại phần tử không thỏa hasNext, nên 5 không được lấy.
- **C** {{[2,3,4,5]}}: nhầm seed là 2 hoặc hiểu next chạy trước hasNext.
- **D**: overload 3 tham số có từ Java 9, không phải lỗi biên dịch.
### Ví dụ cụ thể
~~~java
// 2 tham số (cũ, Java 8): VÔ HẠN, cần limit
Stream.iterate(1, n -> n + 1).limit(4).toList();   // [1,2,3,4]
// 3 tham số (Java 9): HỮU HẠN nhờ hasNext
Stream.iterate(1, n -> n < 5, n -> n + 1).toList(); // [1,2,3,4]
~~~
### Lỗi hay gặp
- Dùng overload 2 tham số mà quên {{limit}} → stream vô hạn, treo chương trình.
- Hiểu sai thứ tự: hasNext kiểm tra **trước** khi lấy phần tử, next sinh phần tử **kế tiếp**.
> Senior tip: overload 3 tham số an toàn hơn hẳn (không lo vô hạn), thay thế được nhiều vòng {{for}} tính dãy. Tránh overload 2 tham số trong code không có {{limit}} rõ ràng.`
},
{
  id: 'qz-modern-078', topic: 'modern', level: 'senior', multi: true,
  q: `Switch expression (Java 14+) dùng {{yield}} để trả giá trị từ một block. Những phát biểu nào đúng? (Chọn 2)
~~~java
int n = 2;
int x = switch (n) {
    case 1 -> 100;
    default -> {
        int y = n * 2;
        yield y + 1;
    }
};
~~~`,
  options: [
    `Arrow case dạng biểu thức (case 1 -> 100) không cần yield; block arrow cần yield để trả giá trị`,
    `Arrow case dạng biểu thức (case 1 -> 100) bắt buộc phải có yield, nếu thiếu sẽ lỗi biên dịch`,
    `Nhánh dùng dấu hai chấm (case default:) trong switch expression cần yield để trả giá trị`,
    `yield chỉ dùng trong switch statement (không phải expression)`,
    `yield trả về void nên không gán được cho biến x`
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Trong switch **expression**, nhánh arrow dạng biểu thức ({{case 1 -> 100}}) tự trả giá trị, **không** cần {{yield}}; nhánh block (arrow hoặc colon) cần {{yield}} để trả giá trị ra. {{yield}} chỉ tồn tại trong switch expression, không dùng trong switch statement thường.
### Vì sao đúng
- **A**: đúng. {{case 1 -> 100}} là arrow expression, giá trị 100 tự trả; nhánh {{default}} dạng block cần {{yield}} để trả giá trị.
- **C**: đúng. Nhánh colon {{case default:}} trong switch expression cũng phải dùng {{yield}} để trả giá trị (không dùng {{return}}).
### Vì sao các phương án sai
- **B**: sai. Arrow dạng biểu thức {{case 1 -> 100}} **không** cần {{yield}}; chính giá trị biểu thức là giá trị trả về. (Chỉ arrow dạng block mới dùng {{yield}}.)
- **D**: sai. {{yield}} chỉ dành cho switch **expression**; switch statement (dạng câu lệnh) không có {{yield}}.
- **E**: sai. {{yield}} trả về giá trị thật ({{y+1}}), gán được cho biến {{x}}.
### Ví dụ cụ thể
~~~java
int x = switch (n) {
    case 1 -> 100;                 // arrow expression: không yield
    default -> { int y = n*2; yield y+1; } // block arrow: cần yield
}; // n=2 => x=5
~~~
### Lỗi hay gặp
- Dùng {{return}} thay {{yield}} trong switch expression → lỗi biên dịch.
- Quên {{yield}} trong block → switch expression không trả giá trị, lỗi.
> Senior tip: arrow ({{->}}) gọn cho nhánh một dòng; block + {{yield}} khi cần tính toán nhiều bước. Không trộn {{yield}} với arrow expression.`
},
{
  id: 'qz-modern-079', topic: 'modern', level: 'mid',
  q: `{{Optional.stream()}} (Java 9) biến một Optional thành stream 0 hoặc 1 phần tử. Kết hợp với {{flatMap}} để lọc bỏ Optional rỗng. Đoạn code sau cho kết quả gì?
~~~java
List<Optional<String>> list = List.of(
    Optional.of("a"), Optional.empty(), Optional.of("b"));
List<String> r = list.stream()
    .flatMap(Optional::stream)
    .toList();
~~~`,
  options: [
    `["a", "b"]`,
    `["a", null, "b"]`,
    `[Optional[a], Optional.empty, Optional[b]]`,
    `Ném NoSuchElementException vì có Optional.empty()`
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{Optional.stream()}} trả về stream có đúng 1 phần tử nếu Optional có giá trị, hoặc stream rỗng nếu Optional rỗng. {{flatMap}} ghép các stream con lại, nên các Optional rỗng biến mất → {{["a", "b"]}}.
### Vì sao đúng
- {{Optional.of("a").stream()}} → stream ["a"]; {{Optional.empty().stream()}} → stream rỗng; {{Optional.of("b").stream()}} → ["b"].
- {{flatMap}} làm phẳng: ["a"] + [] + ["b"] = ["a", "b"].
### Vì sao các phương án sai
- **B** {{["a", null, "b"]}}: {{Optional.stream()}} không sinh null; empty cho stream rỗng, không phải phần tử null.
- **C**: đó là kết quả nếu **không** dùng flatMap (giữ nguyên List<Optional>).
- **D**: {{Optional.stream()}} trên empty không ném exception (khác {{get()}}).
### Ví dụ cụ thể
~~~java
List<Optional<Integer>> opts = List.of(Optional.of(1), Optional.empty(), Optional.of(3));
List<Integer> r = opts.stream().flatMap(Optional::stream).toList(); // [1, 3]
// Cách cũ (Java 8): filter(o -> o.isPresent()).map(Optional::get)
~~~
### Lỗi hay gặp
- Dùng {{map(Optional::get)}} trên empty → {{NoSuchElementException}}; {{flatMap(Optional::stream)}} an toàn hơn.
- Nhầm {{Optional.stream()}} với {{Optional.get()}}: một cái trả stream, một cái ném nếu rỗng.
> Senior tip: {{flatMap(Optional::stream)}} là idiom sạch để "lọc + unwrap" danh sách Optional trong một pipeline, thay cho filter + map thủ công.`
},
{
  id: 'qz-modern-080', topic: 'modern', level: 'mid', multi: true,
  q: `{{Collectors.joining}} nối các phần tử CharSequence thành chuỗi. Cho {{Stream.of("a","b","c")}}. Những phát biểu nào đúng? (Chọn 2)
~~~java
String s = Stream.of("a", "b", "c")
    .collect(Collectors.joining(", ", "[", "]"));
~~~`,
  options: [
    `joining(", ", "[", "]") cho kết quả "[a, b, c]"`,
    `joining() không tham số nối trực tiếp thành "abc"`,
    `joining chỉ làm việc với Stream<String>, không nối được stream số nguyên`,
    `joining(delimiter) đặt delimiter ở đầu và cuối mỗi phần tử`,
    `joining trả về List thay vì String`
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{joining(delimiter, prefix, suffix)}} nối phần tử với delimiter {{", "}}, thêm prefix {{"["}} và suffix {{"]"}} → {{"[a, b, c]"}}. {{joining()}} không tham số nối thẳng → {{"abc"}}. {{joining}} trả về {{String}}, làm việc trên stream {{CharSequence}} (không riêng String).
### Vì sao đúng
- **A**: {{joining(", ", "[", "]")}} = prefix + join(delimiter) + suffix = {{[}} + {{a, b, c}} + {{]}} = {{"[a, b, c]"}}.
- **B**: {{joining()}} không delimiter → {{a}} + {{b}} + {{c}} = {{"abc"}}.
### Vì sao các phương án sai
- **C**: sai. {{joining}} nhận stream {{CharSequence}} (String, StringBuilder...); với stream số phải {{map(String::valueOf)}} trước, nhưng không phải "chỉ String".
- **D**: sai. {{delimiter}} đặt **giữa** các phần tử; prefix/suffix mới ở đầu/cuối.
- **E**: sai. {{joining}} trả về {{String}}, không phải {{List}}.
### Ví dụ cụ thể
~~~java
Stream.of("a","b","c").collect(Collectors.joining());          // "abc"
Stream.of("a","b","c").collect(Collectors.joining(", "));      // "a, b, c"
Stream.of("a","b","c").collect(Collectors.joining(",","[","]"));// "[a,b,c]"
// stream số: map trước
Stream.of(1,2,3).map(String::valueOf).collect(Collectors.joining("-")); // "1-2-3"
~~~
### Lỗi hay gặp
- Gọi {{joining}} trực tiếp trên {{Stream<Integer>}} → lỗi biên dịch vì Integer không phải CharSequence; phải map sang String.
- Nhầm delimiter với prefix/suffix.
> Senior tip: {{joining}} thay cho vòng lặp StringBuilder thủ công, vừa gọn vừa nhanh. Rất hợp tạo CSV, log message, URL query string.`
},
{
  id: 'qz-core-075', topic: 'core', level: 'lead', multi: true,
  q: `Class {{Key}} dùng làm khóa {{HashMap}} có field {{id}} và {{name}}. Sau khi put, code thay đổi {{key.name}} (id giữ nguyên). Những phát biểu nào **đúng** về việc {{map.get(key)}} sau khi đổi? (Chọn 2)
~~~java
class Key {
    final int id;
    String name;
    Key(int id, String name) { this.id = id; this.name = name; }
    @Override public boolean equals(Object o) {
        return o instanceof Key k && k.id == id && Objects.equals(k.name, name);
    }
    @Override public int hashCode() { return Objects.hash(id, name); }
}
Map<Key, String> map = new HashMap<>();
Key k = new Key(1, "A");
map.put(k, "value");
k.name = "B";
~~~`,
  options: [
    `map.get(k) trả về "value" vì object key là cùng instance`,
    `map.get(k) trả về null vì hashCode thay đổi dẫn đến tìm sai bucket`,
    `map.get(new Key(1, "A")) trả về "value" vì equals/hashCode khớp entry gốc`,
    `map.containsKey(k) trả về true dù get trả về null`,
    `map.size() trở thành 2 vì put thêm entry mới khi hashCode thay đổi`
  ],
  answer: [1, 2],
explain: `**Đáp án đúng: get trả về null (sai bucket), nhưng containsKey với key mới khớp entry gốc vẫn true.**

### Vì sao đúng
- {{put}} tính {{hashCode()}} lúc đó (hash của (1, "A")) và lưu entry vào bucket tương ứng.
- Khi {{k.name = "B"}}, {{hashCode()}} thay đổi (hash của (1, "B")). {{map.get(k)}} tính hash mới, tìm bucket mới → không thấy entry → trả về {{null}}.
- {{map.get(new Key(1, "A"))}} tính hash cũ, tìm đúng bucket, {{equals}} khớp → trả về "value".
- {{containsKey}} dùng logic giống {{get}}: với {{k}} (hash mới) → false; với {{new Key(1, "A")}} → true.
- {{size()}} vẫn là 1; không có entry mới được tạo.

### Vì sao các phương án còn lại sai
- **A**: HashMap **không** dùng identity cho key; nó dùng hashCode/equals. Đổi field làm thay đổi hash → mất entry.
- **D**: containsKey(k) với k hiện tại (name="B") trả về false.
- **E**: size không tự tăng; chỉ tăng khi put key mới (equals khác tất cả key hiện có).

> Senior tip: **key của HashMap/HashSet phải bất biến** sau khi put. Dùng record, hoặc defensive copy, hoặc không bao giờ thay đổi field tham gia equals/hashCode. Bug này trên production biểu hiện là "cache miss 100% sau deploy" hoặc "session mất ngẫu nhiên".`
},
{
  id: 'qz-core-076', topic: 'core', level: 'senior',
  q: `Đoạn code sau chạy trên Java 17 in ra gì?
~~~java
String s1 = "hello";
String s2 = new StringBuilder("hel").append("lo").toString();
String s3 = s2.intern();
System.out.println((s1 == s2) + " " + (s1 == s3) + " " + (s2 == s3));
~~~`,
  options: [
    `false true false`,
    `true true true`,
    `false false false`,
    `true false true`
  ],
  answer: 0,
explain: `**Đáp án đúng: false true false.**

### Vì sao đúng
- {{s1}} là literal, nằm trong String pool.
- {{s2}} tạo bằng {{StringBuilder}} → object mới trên heap, **không** tự đưa vào pool → {{s1 == s2}} là {{false}}.
- {{s2.intern()}}: nếu pool đã có chuỗi bằng nội dung (có {{s1}}), trả về tham chiếu pool → {{s3}} trỏ cùng object với {{s1}} → {{s1 == s3}} là {{true}}.
- {{s2 == s3}}: {{s2}} là object heap, {{s3}} là object pool → {{false}}.

### Vì sao các phương án còn lại sai
- **true true true**: chỉ đúng nếu {{s2}} cũng là literal hoặc đã intern trước đó.
- **false false false**: bỏ qua việc {{intern()}} trả về pool instance khi đã có.
- **true false true**: nhầm {{s1 == s2}} (literal vs StringBuilder) và {{s2 == s3}} (heap vs pool).

> Senior tip: {{intern()}} tốn chi phí (khóa toàn cục pool cũ, JVM 7+ dùng ConcurrentHashMap nhưng vẫn có contention). Chỉ dùng khi thực sự cần cân bằng bộ nhớ (ví dụ đọc file lớn nhiều từ trùng lặp). Tránh gọi intern trong hot path.`
},
{
  id: 'qz-core-077', topic: 'core', level: 'lead', multi: true,
  q: `Về autoboxing/unboxing và cache của các wrapper type, những phát biểu nào **đúng**? (Chọn 3)
~~~java
Integer a = 127;
Integer b = 127;
Integer c = 128;
Integer d = 128;
Long e = 127L;
Long f = 127L;
Double g = 1.0;
Double h = 1.0;
~~~`,
  options: [
    `a == b là true (Integer cache mặc định -128 đến 127)`,
    `c == d là false (128 ngoài cache, mỗi autoboxing tạo object mới)`,
    `e == f là true (Long cache cùng phạm vi -128 đến 127 — HotSpot thực hiện nhưng JLS không yêu cầu)`,
    `g == h là true (Double cache các giá trị nhỏ)`,
    `Integer.valueOf(127) == Integer.valueOf(127) luôn true trên mọi JVM tuân chuẩn`
  ],
  answer: [0, 1, 2],
explain: `**Đáp án đúng: a==b true, c==d false, e==f true (trên HotSpot).**
 
### Vì sao đúng
- JLS quy định **Integer cache** ít nhất từ -128 đến 127 (có thể mở rộng bằng {{-XX:AutoBoxCacheMax}}).
- {{Long}}, {{Byte}}, {{Short}}, {{Character}} **có thể có cache** tương tự trên một số JVM (ví dụ HotSpot cache -128..127 cho Long), nhưng **JLS không yêu cầu** — đây là chi tiết triển khai, không nên dựa vào trên production.
- {{Double}} và {{Float}} **không có cache** (vì số thực vô hạn, cache không thiết thực) → {{g == h}} luôn {{false}}.
- {{Integer.valueOf}} dùng cache nên hai lời gọi với cùng giá trị trong cache trả về **cùng instance** → so sánh {{==}} cho {{true}}.

### Vì sao các phương án còn lại sai
- **g == h true**: Double không cache.
- **Luôn true trên mọi JVM**: cache max có thể cấu hình, nhưng tối thiểu -128..127 là bắt buộc. Giá trị 127 nằm trong tối thiểu nên đúng, nhưng phát biểu "luôn true" nghe như đảm bảo cho mọi giá trị → sai.

> Senior tip: autoboxing trong vòng lặp nóng tạo rác lớn (mỗi lần {{Integer.valueOf}} hoặc unboxing). Dùng primitive ({{int}}, {{long}}) cho counter/accumulator; chỉ box khi cần lưu vào collection. {{LongAdder}}/{{DoubleAdder}} cho counter concurrent.`
},
{
  id: 'qz-core-078', topic: 'core', level: 'senior',
  q: `Method {{process()}} ném {{IOException}} (checked) và {{IllegalArgumentException}} (unchecked). Caller viết {{try-catch}} như sau. Khối {{catch}} nào **không bao giờ** được chạy?
~~~java
void caller() {
    try {
        process();
    } catch (IOException e) { /* A */ }
    catch (Exception e) { /* B */ }
    catch (IllegalArgumentException e) { /* C */ }
    catch (Throwable e) { /* D */ }
}
~~~`,
  options: [
    `Khối A (IOException)`,
    `Khối B (Exception)`,
    `Khối C (IllegalArgumentException)`,
    `Khối D (Throwable)`
  ],
  answer: 2,
explain: `**Đáp án đúng: khối C (IllegalArgumentException) không bao giờ chạy.**

### Vì sao đúng
Java bắt exception theo thứ tự từ trên xuống, **chỉ chạy khối đầu tiên khớp**. {{IllegalArgumentException}} là subclass của {{Exception}} (qua {{RuntimeException}}). Vì khối B {{catch (Exception)}} đứng **trước** khối C, mọi {{IllegalArgumentException}} đã bị B bắt rồi → C không bao giờ đạt được.

Quy tắc: catch **subclass trước, superclass sau**. Code đúng:
~~~java
catch (IllegalArgumentException e) { ... } // con trước
catch (IOException e) { ... }               // checked riêng
catch (Exception e) { ... }                 // cha sau
catch (Throwable e) { ... }                 //(Error) cuối cùng
~~~

### Vì sao các phương án còn lại sai
- **A**: IOException không phải con của Exception? Thực ra IOException extends Exception, nhưng nó đứng trước Exception nên bị bắt riêng → A chạy được khi ném IOException.
- **B**: Exception bắt được cả IOException và IllegalArgumentException → chạy được.
- **D**: Throwable là cha của Exception và Error → bắt được mọi thứ còn sót lại.

> Senior tip: IDE (IntelliJ, Eclipse) cảnh báo "exception already caught" khi catch subclass sau superclass. Bật rule này trong CI. Thêm: multi-catch ({{catch (IOException | SQLException e)}}) chỉ dùng cho các exception **không có quan hệ cha-con**.`
},
{
  id: 'qz-core-079', topic: 'core', level: 'senior',
  q: `Đoạn code sau dùng try-with-resources với hai resource. Khi {{r1.close()}} ném {{IOException("close1")}} và {{r2.close()}} cũng ném {{IOException("close2")}}, {{main}} in ra gì?
~~~java
static class R1 implements AutoCloseable {
    public void close() throws IOException { throw new IOException("close1"); }
}
static class R2 implements AutoCloseable {
    public void close() throws IOException { throw new IOException("close2"); }
}
public static void main(String[] args) {
    try (R1 r1 = new R1(); R2 r2 = new R2()) {
        throw new IOException("body");
    } catch (IOException e) {
        System.out.println(e.getMessage());
        for (Throwable s : e.getSuppressed()) {
            System.out.println("  suppressed: " + s.getMessage());
        }
    }
}
~~~`,
  options: [
    `body\n  suppressed: close1\n  suppressed: close2`,
    `body\n  suppressed: close2\n  suppressed: close1`,
    `close1\n  suppressed: body\n  suppressed: close2`,
    `close2\n  suppressed: body\n  suppressed: close1`
  ],
  answer: 1,
explain: `**Đáp án đúng: body, sau đó suppressed close2 rồi close1.**

### Vì sao đúng
1. Thân try ném {{IOException("body")}} → exception chính.
2. Resource được đóng **theo thứ tự ngược** khai báo: {{r2}} đóng trước, rồi {{r1}}.
3. {{r2.close()}} ném {{"close2"}} → trở thành **suppressed exception** gắn vào exception chính (body).
4. {{r1.close()}} ném {{"close1"}} → cũng trở thành suppressed exception.
4. {{catch}} nhận exception chính (body), {{getSuppressed()}} trả mảng theo thứ tự **đã bị suppressed**: trước {{close2}}, sau {{close1}}.

### Vì sao các phương án còn lại sai
- **A**: nhầm thứ tự đóng (r1 trước r2) → thứ tự suppressed sai.
- **C/D**: exception chính luôn là exception từ thân try (body), không phải từ close. Close exception chỉ là suppressed.

> Senior tip: {{try-with-resources}} đảm bảo **mọi resource đều được close** dù body ném exception. Suppressed exception giúp debug: không mất thông tin lỗi close. Khi tự implement {{AutoCloseable}}, {{close()}} nên idempotent (gọi nhiều lần không hại) và không ném {{null}}.`
},
{
  id: 'qz-core-080', topic: 'core', level: 'lead', multi: true,
  q: `Về type erasure và wildcard capture, những phát biểu nào **đúng**? (Chọn 2)
~~~java
static void m1(List<?> list) { list.add(null); }           // A
static void m2(List<?> list) { list.add(list.get(0)); }    // B
static <T> void m3(List<T> list) { list.add(list.get(0)); }// C
static void m4(List<? extends Number> list) {
    Number n = list.get(0); list.add(n);                   // D
}
~~~`,
  options: [
    `A biên dịch được vì null là giá trị hợp lệ cho mọi type`,
    `B biên dịch được vì get trả về Object, add nhận Object`,
    `C biên dịch được vì T được suy luận cụ thể tại lời gọi`,
    `D không biên dịch được vì ? extends Number không cho phép add(Number)`
  ],
  answer: [0, 2],
explain: `**Đáp án đúng: A và C biên dịch được.**

### Vì sao đúng
- **A**: {{null}} là giá trị đặc biệt, gán được cho mọi reference type. Compiler cho phép {{list.add(null)}} trên {{List<?>}} (wildcard không rõ kiểu nhưng null an toàn).
- **C**: Generic method {{<T>}}: tại lời gọi, {{T}} được suy luận thành kiểu cụ thể (ví dụ {{String}}), nên {{list}} có kiểu {{List<String>}} rõ ràng → {{get}} trả {{String}}, {{add}} nhận {{String}} → hợp lệ.

### Vì sao các phương án còn lại sai
- **B**: {{List<?>}} có kiểu phần tử **bất định** (capture của wildcard). {{get}} trả về {{Object}}, nhưng {{add}} chỉ chấp nhận **chính kiểu capture đó** (không phải {{Object}}). Không thể chứng minh {{Object}} là subtype của capture → lỗi "add(Object) not applicable".
- **D**: {{? extends Number}} là **producer** (chỉ đọc an toàn). {{add(Number)}} không được phép vì không biết list thực sự là {{List<Integer>}}, {{List<Double>}}... → add Number có thể phá vỡ kiểu. Chỉ {{add(null)}} được phép.

> Senior tip: wildcard capture là cơ chế compiler tạo một "giả định" kiểu cụ thể cho {{?}} trong scope method. {{List<?>}} ≠ {{List<Object>}}. Khi cần ghi, dùng {{List<? super T>}} (consumer) hoặc generic method {{<T>}}.`
},
{
  id: 'qz-core-081', topic: 'core', level: 'senior',
  q: `Class {{Parent}} và {{Child}} như sau. Đoạn code in ra gì?
~~~java
class Parent {
    static String name = "Parent";
    static { System.out.print("P"); }
    { System.out.print("p"); }
    Parent() { System.out.print("Pc"); }
}
class Child extends Parent {
    static String name = "Child";
    static { System.out.print("C"); }
    { System.out.print("c"); }
    Child() { System.out.print("Cc"); }
}
System.out.println(Child.name);
new Child();
~~~`,
  options: [
    `Child\nPCpcPcCc`,
    `Child\nPpPcCcCc`,
    `Child\nPCpPcCcCc`,
    `Child\nPpCcPcCc`
  ],
  answer: 0,
explain: `**Đáp án đúng: Child / PCpcPcCc.**

### Vì sao đúng
1. {{System.out.println(Child.name)}}: truy cập field static {{Child.name}} → **khởi tạo class Child**.
2. Khởi tạo Child: phải khởi tạo **superclass trước** → chạy static block của Parent → in **P**.
3. Rồi chạy static block của Child → in **C**. Static block chỉ chạy **một lần**.
4. In field {{Child.name}} = "Child".
5. {{new Child()}}: class đã khởi tạo rồi, bỏ qua phần static. Tạo instance:
    - Gọi {{Child()}} → ngầm {{super()}} → Parent constructor.
    - Parent: instance initializer → **p**, constructor body → **Pc**.
    - Child: instance initializer → **c**, constructor body → **Cc**.

Thứ tự: static P, static C, println "Child", instance p, Pc, c, Cc = **P C p Pc c Cc** (ghi liền: PCpcPcCc).

### Vì sao các phương án còn lại sai
- **B**: thiếu static C (Child static block) và thứ tự instance block sai.
- **C**: thứ tự static block đúng nhưng instance block của Parent sai (p trước Pc, không phải Pc trước p).
- **D**: static block Child chạy trước Parent (sai, superclass phải init trước).

> Senior tip: field static bị **shadowing** (Child.name che Parent.name), không phải override. {{Parent p = new Child(); p.name}} vẫn là "Parent". Tránh shadowing field static; dùng constant ({{static final}}) hoặc method static.`
},
{
  id: 'qz-core-082', topic: 'core', level: 'mid',
  q: `Method {{modify}} nhận {{int[] arr}} và {{Integer n}}. Sau gọi, giá trị tại {{main}} là gì?
~~~java
static void modify(int[] arr, Integer n) {
    arr[0] = 99;
    arr = new int[]{1, 2, 3};
    n = 100;
}
public static void main(String[] args) {
    int[] a = {10, 20};
    Integer w = 5;
    modify(a, w);
    System.out.println(a[0] + " " + w);
}
~~~`,
  options: [
    `99 5`,
    `10 100`,
    `99 100`,
    `10 5`
  ],
  answer: 0,
explain: `**Đáp án đúng: 99 5.**

### Vì sao đúng (pass-by-value từng tham số)
- **{{int[] arr}}**: Java truyền **giá trị của tham chiếu** (reference value). {{arr}} và {{a}} trỏ cùng mảng. {{arr[0] = 99}} sửa **nội dung mảng dùng chung** → {{a[0]}} thành 99. {{arr = new int[]...}} gán lại **biến cục bộ arr** trỏ sang mảng mới → không ảnh hưởng {{a}}.
- **{{Integer n}}**: {{Integer}} immutable. {{n}} và {{w}} trỏ cùng object 5. {{n = 100}} gán lại biến cục bộ {{n}} trỏ sang object {{Integer(100)}} (autoboxing) → {{w}} vẫn trỏ object 5 cũ.

### Vì sao các phương án còn lại sai
- **10 100**: nghĩ {{arr = new...}} thay đổi mảng gốc, và {{n = 100}} thay đổi object Integer (immutable không thể).
- **99 100**: đúng phần mảng, sai phần Integer (gán lại tham số không đổi caller).
- **10 5**: bỏ qua {{arr[0] = 99}} đã sửa mảng dùng chung.

> Senior tip: pass-by-value có nghĩa: **biến tham số là bản copy của giá trị** (primitive hoặc reference). Để "trả về" nhiều giá trị, dùng return (record, object, hoặc mảng) thay vì cố gán lại tham số.`
},
{
  id: 'qz-core-083', topic: 'core', level: 'lead', multi: true,
  q: `Về {{final}} field và Java Memory Model, những phát biểu nào **đúng**? (Chọn 2)
~~~java
class Holder {
    final int x;
    final int[] arr;
    Holder(int x, int[] arr) {
        this.x = x;
        this.arr = arr;
    }
}
~~~`,
  options: [
    `Sau constructor xong, mọi thread nhìn thấy x đúng giá trị (final field semantics)`,
    `Thread khác nhìn thấy arr reference đúng, nhưng nội dung arr[0] có thể thấy giá trị cũ (0) nếu constructor chưa ghi xong`,
    `final field không bao giờ bị reorder sau constructor, nên không cần volatile`,
    `Nếu constructor gán this.x = x; this.arr = arr; trong đó arr là tham số, thì arr reference được final đảm bảo, nhưng mảng nội dung không`
  ],
  answer: [0, 3],
explain: `**Đáp án đúng: final field semantics đảm bảo x; arr reference đúng nhưng nội dung mảng không được final bảo vệ.**

### Vì sao đúng
JMM (JLS 17.5) **final field semantics**:
- Viết {{final}} field trong constructor → **freeze** action ở cuối constructor.
- Freeze **happens-before** mọi đọc {{final}} field sau khi object được publish an toàn (không rò rỉ {{this}} trong constructor).
- Kết quả: mọi thread thấy **giá trị final field** (primitive hoặc reference) **chính xác**.

**Nhưng**: final chỉ bảo vệ **reference** (địa chỉ object/array), **không bảo vệ trạng thái bên trong object đó**.
- {{final int[] arr}}: thread khác thấy đúng reference mảng, nhưng các phần tử {{arr[0]}}... do constructor ghi có thể **chưa hiển thị** (reorder ghi phần tử sau freeze). Cần {{volatile}} cho mảng hoặc dùng {{AtomicIntegerArray}} / immutable object.

### Vì sao các phương án còn lại sai
- **B**: arr reference **luôn** thấy đúng nhờ final semantics; chỉ nội dung mảng có thể thấy cũ.
- **C**: final field không cần volatile **để thấy đúng reference/giá trị primitive**, nhưng không thay thế volatile cho **mutable state bên trong**. Phát biểu "không bao giờ bị reorder" hơi mạnh; ghi field final không reorder ra ngoài constructor, nhưng ghi *vào object mà field trỏ tới* có thể reorder.

> Senior tip: immutable object thực sự: tất cả field {{final}}, không có field mutable (collection, array, Date...). Dùng record + {{List.copyOf}} trong compact constructor.`
},
{
  id: 'qz-core-084', topic: 'core', level: 'senior',
  q: `Đoạn code sau dùng {{StringBuilder}} và {{String}} trong vòng lặp. Kết quả và lý do hiệu năng nào đúng?
~~~java
String s = "";
for (int i = 0; i < 10000; i++) s += "x";
StringBuilder sb = new StringBuilder();
for (int i = 0; i < 10000; i++) sb.append("x");
~~~`,
  options: [
    `Cả hai cho cùng kết quả; s += dùng StringBuilder ngầm (Java 9+) nên hiệu năng tương đương`,
    `Cả hai cho cùng kết quả; s += tạo 10.000 String trung gian, sb.append chỉ một buffer → sb nhanh hơn rất nhiều`,
    `Kết quả khác nhau vì s += bỏ qua ký tự đầu`,
    `StringBuilder không thread-safe nên kết quả sai khi chạy multi-thread`
  ],
  answer: 1,
explain: `**Đáp án đúng: cùng kết quả, nhưng s += tạo 10.000 object String trung gian, sb.append chỉ một buffer.**

### Vì sao đúng
- {{String}} immutable: {{s += "x"}} dịch sang {{s = new StringBuilder().append(s).append("x").toString()}} (Java 9+ dùng {{invokedynamic}}/{{StringConcatFactory}}, bản chất vẫn tạo StringBuilder tạm **mỗi lần lặp**).
- Vòng lặp 10.000 lần → tạo ~10.000 StringBuilder tạm + 10.000 String mới + copy mảng char nhiều lần → **O(n²)** thời gian, GC áp lực lớn.
- {{StringBuilder}} dùng chung một buffer, mở rộng theo cấp số nhân (×2) → **O(n)** amortized, không tạo rác trung gian.

### Vì sao các phương án còn lại sai
- **A**: "hiệu năng tương đương" sai; s += trong vòng lặp vẫn O(n²) vì tạo buffer mới mỗi lần. StringConcatFactory tối ưu chuỗi hằng số, không tối ưu vòng lặp.
- **C**: kết quả giống nhau (10.000 ký tự 'x').
- **D**: StringBuilder không thread-safe là đúng, nhưng đoạn code đơn luồng → không liên quan.

> Senior tip: quy tắc: **không dùng +/+= trong vòng lặp**. Dùng StringBuilder (đơn luồng) hoặc StringBuffer (đa luồng, hiếm dùng). Java 21 {{StringBuilder}} có {{repeat()}} cho trường hợp lặp chuỗi cố định: {{"x".repeat(10000)}}.`
}
,
{
  id: 'qz-kotlin-051', topic: 'kotlin', level: 'mid',
  q: `Kotlin smart cast chỉ hoạt động với {{val}} (bất biến) hoặc {{var}} cục bộ không bị gán lại giữa lúc kiểm tra và lúc dùng. Đoạn sau có vấn đề gì?
~~~kotlin
var ten: String? = "Kotlin"
fun inTen() {
    if (ten != null) {
        println(ten.length) // dòng A
    }
}
fun main() {
    ten = null
    inTen()
}
~~~`,
  options: [
    `Biên dịch được, chạy an toàn vì smart cast đã kiểm tra null`,
    `Biên dịch được nhưng ném NullPointerException tại dòng A vì ten có thể bị đổi bởi thread khác hoặc logic khác trước khi dùng`,
    `Lỗi biên dịch: smart cast không áp dụng được cho var thành viên của class (property) vì có thể thay đổi giữa check và use`,
    `In 0 vì ten null thì length hiểu là 0`
  ],
  answer: 2,
  explain: `**Đáp án đúng: Lỗi biên dịch — smart cast không áp dụng cho var property của class.**
 
### Cơ chế smart cast
Kotlin chỉ smart cast khi compiler đảm bảo giá trị **không thể thay đổi** giữa lúc kiểm tra null và lúc sử dụng. Điều này đúng với:
- {{val}} local variable (không thể gán lại)
- {{var}} local variable **nếu không bị gán lại** giữa check và use (effectively final)
- {{val}} property với backing field **private** và **không có custom getter**

Trong ví dụ, {{ten}} là {{var}} property của class (member property). Kotlin **không** smart cast cho property này vì:
- Có thể bị ghi đè bởi subclass (custom getter)
- Có thể bị thay đổi bởi thread khác (không có happens-before guarantee)
- Có thể bị thay đổi bởi code khác trong cùng instance trước khi dùng

### Tại sao các phương án sai
- **Biên dịch được, chạy an toàn**: sai, compiler từ chối biên dịch với lỗi "Smart cast to 'String' is impossible, because 'ten' is a mutable property that could have been changed by this time".
- **Ném NullPointerException tại runtime**: sai, lỗi xảy ra lúc **biên dịch**, không đến runtime.
- **In 0**: sai, Kotlin không tự hiểu null length = 0.

> Senior tip: muốn dùng smart cast với property, hãy copy vào local variable trước:
~~~kotlin
val localTen = ten
if (localTen != null) println(localTen.length)
~~~
Hoặc dùng:
~~~kotlin
ten?.let { println(it.length) }
~~~`
},
{
  id: 'qz-kotlin-052', topic: 'kotlin', level: 'senior',
  q: `Data class sinh {{equals}} và {{hashCode}} chỉ dựa trên các property trong **constructor chính**. Đoạn sau in ra gì?
~~~kotlin
data class NhanVien(val id: Long, val ten: String) {
    var phongBan: String = "IT" // property trong body, không ở constructor
}
fun main() {
    val a = NhanVien(1L, "An")
    val b = NhanVien(1L, "An")
    b.phongBan = "HR"
    println(a == b)
    println(a.hashCode() == b.hashCode())
}
~~~`,
  options: [
    `true true — equals/hashCode so sánh tất cả property kể cả phongBan`,
    `true false — equals true nhưng hashCode khác vì phongBan khác`,
    `false true — equals false vì phongBan khác, nhưng hashCode trùng ngẫu nhiên`,
    `true true — equals/hashCode chỉ dùng id và ten từ constructor, bỏ qua phongBan`
  ],
  answer: 3,
  explain: `**Đáp án đúng: true true — equals/hashCode chỉ dùng id và ten từ constructor, bỏ qua phongBan.**
 
### Cơ chế equals/hashCode của data class
Data class tự động sinh {{equals()}}, {{hashCode()}}, {{toString()}}, {{componentN()}}, {{copy()}} **chỉ dựa trên các property khai báo trong primary constructor** ({{val id}}, {{val ten}}).
Property khai báo trong class body ({{var phongBan}}) **không tham gia** equals/hashCode/toString/copy.

### Tại sao các phương án sai
- **equals/hashCode so sánh tất cả property**: sai, chỉ constructor parameters.
- **equals true nhưng hashCode khác**: sai, equals và hashCode luôn nhất quán vì cùng dùng constructor parameters.
- **equals false vì phongBan khác**: sai, phongBan không tham gia so sánh.

> Senior tip: **Chỉ dùng {{val}}/{{var}} trong constructor** cho dữ liệu định danh. Property mutable trong body gây rủi ro: nếu object đã nằm trong {{HashSet}}/{{HashMap}} rồi sửa property trong body, {{hashCode}} không đổi (vì không tham gia) nên không phá vỡ cấu trúc băm — nhưng {{equals}} vẫn trả true cho hai object logic khác nhau (phongBan khác), gây nhầm lẫn. Nếu cần so sánh phongBan, đưa vào constructor hoặc tự override equals/hashCode.`
},
{
  id: 'qz-kotlin-053', topic: 'kotlin', level: 'mid',
  q: `Extension function có thể khai báo trên kiểu nullable ({{String?}}). Về extension **property**, phát biểu nào đúng?
~~~kotlin
val String?.daoNguoc: String
    get() = this?.reversed() ?: ""
 
fun main() {
    val s: String? = null
    println(s.daoNguoc)
    println("abc".daoNguoc)
}
~~~`,
  options: [
    `Lỗi biên dịch: không thể khai báo extension property trên kiểu nullable`,
    `In chuỗi rỗng rồi "cba" — extension property hoạt động như extension function, nhận this nullable`,
    `Ném NullPointerExtensionException khi truy cập s.daoNguoc vì s là null`,
    `Chỉ hoạt động với {{val}} property, không được khai báo {{var}} extension property`
  ],
  answer: 1,
  explain: `**Đáp án đúng: In chuỗi rỗng rồi "cba" — extension property hoạt động như extension function, nhận this nullable.**
 
### Extension property trong Kotlin
- Extension property **không có backing field** (không lưu trạng thái), chỉ là cú pháp cho getter/setter extension.
- Có thể khai báo trên kiểu nullable ({{String?}}), bên trong {{this}} có kiểu nullable.
- Getter extension property hoạt động y hệt extension function: an toàn với null.
~~~kotlin
val String?.daoNguoc: String
    get() = this?.reversed() ?: ""
~~~
- Có thể khai báo {{var}} extension property (cần cả getter và setter), nhưng hiếm dùng vì không có backing field.

### Tại sao các phương án sai
- **Lỗi biên dịch không thể khai báo trên nullable**: sai, Kotlin cho phép extension trên nullable type, rất hữu ích cho utility.
- **Ném NullPointerExtensionException**: không có exception này; extension property getter xử lý null an toàn nhờ {{?.}}.
- **Chỉ val property**: sai, {{var}} extension property hợp lệ (cần getter + setter), ví dụ:
~~~kotlin
var String?.lastChar: Char
    get() = this?.last() ?: ' '
    set(value) { /* ... */ }
~~~

> Senior tip: extension property thích hợp cho computed property (độ dài, kiểm tra rỗng, biến đổi). Không dùng để lưu state vì không có backing field — mỗi lần truy cập đều tính lại. Ví dụ var extension property:
~~~kotlin
var String?.lastChar: Char
    get() = this?.last() ?: ' '
    set(value) { /* ... */ }
~~~`
},
{
  id: 'qz-kotlin-054', topic: 'kotlin', level: 'senior',
  q: `Kotlin có {{takeIf}} và {{takeUnless}} để lọc giá trị ngay tại chỗ, thường kết hợp với {{?.}} và {{let}}. Đoạn sau in ra gì?
~~~kotlin
fun laySo(): Int? = null
fun main() {
    val kq = laySo()
        .takeIf { it > 10 }
        ?.let { it * 2 }
        ?: -1
    println(kq)
}
~~~`,
  options: [
    `In -1 vì laySo() trả null, takeIf trên null trả null, let không chạy, Elvis lấy -1`,
    `In 0 vì null ép thành 0`,
    `Lỗi biên dịch vì takeIf không dùng được trên Int?`,
    `In -1 nhưng vì takeIf trả false nên let không chạy`
  ],
  answer: 0,
  explain: `**Đáp án đúng: In -1 vì laySo() trả null, takeIf trên null trả null, let không chạy, Elvis lấy -1.**
 
### takeIf / takeUnless
- {{x.takeIf(predicate)}}: nếu {{x}} thỏa predicate thì trả {{x}}, ngược lại trả **null**. Nếu {{x}} là null thì predicate không chạy, trả null.
- {{x.takeUnless(predicate)}}: ngược lại, nếu predicate false thì trả {{x}}, true thì trả null.
- Kết hợp với {{?.}} và {{let}} cho phép chain xử lý ngắn gọn: giá trị → lọc → biến đổi → default.

### Diễn biến ví dụ
1. {{laySo()}} trả {{null}} (kiểu {{Int?}})
2. {{.takeIf(it > 10)}}: receiver là null → predicate không chạy → trả {{null}}
3. {{?.let(it * 2)}}: receiver null → let không chạy → {{null}}
4. {{?: -1}}: Elvis thay null bằng {{-1}} → kết quả {{-1}}

### Tại sao các phương án sai
- **In 0**: null không tự thành 0.
- **Lỗi biên dịch takeIf trên Int?**: sai, takeIf là extension trên {{T}} (bất kỳ kiểu), hoạt động tốt trên nullable.
- **takeIf trả false**: sai, takeIf trên null trả null (không chạy predicate), không trả boolean.

> Senior tip: {{takeIf}}/{{takeUnless}} giúp tránh {{if (x != null && x > 10) ...}} lồng nhau. Pattern phổ biến:
~~~kotlin
value.takeIf { it > 0 }?.let { process(it) } ?: defaultValue
~~~`
},
{
  id: 'qz-kotlin-055', topic: 'kotlin', level: 'senior',
  q: `Sealed interface (Kotlin 1.5+) cho phép hierarchy đa kế thừa. Khi dùng when exhaustive trên sealed interface, compiler yêu cầu gì?
~~~kotlin
sealed interface HinhHoc
data class HinhTron(val banKinh: Double) : HinhHoc
data class HinhChuNhat(val dai: Double, val rong: Double) : HinhHoc
 
fun dienTich(h: HinhHoc): Double = when (h) {
    is HinhTron -> Math.PI * h.banKinh * h.banKinh
    is HinhChuNhat -> h.dai * h.rong
}
~~~`,
  options: [
    `Bắt buộc có nhánh else vì sealed interface không exhaustive như sealed class`,
    `Không cần else vì when đã xử lý hết tất cả implementation đã biết của sealed interface`,
    `Chỉ exhaustive được nếu tất cả implementation nằm trong **cùng file** với sealed interface`,
    `Sealed interface không hỗ trợ when exhaustive, chỉ sealed class mới được`
  ],
  answer: 1,
  explain: `**Đáp án đúng: Không cần else vì when đã xử lý hết tất cả implementation đã biết của sealed interface.**
 
### Sealed interface vs sealed class
- {{sealed interface}} (Kotlin 1.5+): có thể implement bởi nhiều class, hỗ trợ đa kế thừa (một class implement nhiều sealed interface). Ràng buộc: tất cả implementation phải ở **cùng module** (không bắt buộc cùng file/package như sealed class).
- {{when}} exhaustive trên sealed interface hoạt động y hệt sealed class: compiler biết tất cả implementation trong module, nếu đã cover hết thì **không cần else**.
- Nếu thêm implementation mới vào module, các when chưa cover sẽ lỗi biên dịch "when must be exhaustive" — đây là lợi ích chính.

### Tại sao các phương án sai
- **Bắt buộc else**: sai, sealed interface hỗ trợ exhaustive when như sealed class.
- **Cùng file**: sai, sealed interface chỉ yêu cầu cùng module, sealed class mới yêu cầu cùng package.
- **Không hỗ trợ exhaustive**: sai, sealed interface thiết kế để hỗ trợ exhaustive when.

> Senior tip: dùng sealed interface khi cần hierarchy có đa kế thừa (ví dụ một class vừa là {{Serializable}} vừa là {{Comparable}} trong domain model). Vẫn áp dụng quy tắc: **không viết else** để compiler bảo vệ khi thêm subtype mới.`
},
{
  id: 'qz-kotlin-056', topic: 'kotlin', level: 'mid',
  q: `Coroutine {{withContext}} chuyển dispatcher trong coroutine. Đoạn sau chạy trên dispatcher nào?
~~~kotlin
suspend fun layDuLieu(): String = withContext(Dispatchers.IO) {
    // gọi DB chậm
    "data"
}
 
suspend fun xuLy() = coroutineScope {
    launch(Dispatchers.Default) {
        val data = layDuLieu() // dòng A
        println(data)
    }
}
~~~`,
  options: [
    `Chạy trên Dispatchers.Default vì launch(Default) thiết lập dispatcher cho toàn bộ coroutine con`,
    `Chạy trên Dispatchers.IO tại dòng A nhờ withContext, sau đó quay về Default`,
    `Chạy trên Dispatchers.Main (Android) vì withContext không ghi đè được dispatcher cha`,
    `Lỗi biên dịch vì không được lồng withContext trong launch`
  ],
  answer: 1,
  explain: `**Đáp án đúng: Chạy trên Dispatchers.IO tại dòng A nhờ withContext, sau đó quay về Default.**
 
### withContext và coroutineContext
- {{withContext(Dispatchers.IO)}}: **tạm thời** chuyển coroutine hiện tại sang dispatcher {{IO}} cho khối code bên trong. Khi khối kết thúc, **tự động quay về** dispatcher trước đó (context cha).
- {{coroutineContext}} của coroutine là immutable; {{withContext}} tạo coroutine mới với context đã sửa đổi (thay {{Dispatcher}}), chạy khối, rồi merge kết quả về.

### Diễn biến
1. {{launch(Dispatchers.Default)}} tạo coroutine con chạy trên {{Default}}.
2. Gọi {{layDuLieu()}} → {{withContext(Dispatchers.IO)}} chuyển sang {{IO}} để gọi DB.
3. {{layDuLieu}} xong → quay về {{Default}} của coroutine cha → tiếp tục {{println}} trên {{Default}}.

### Tại sao các phương án sai
- **Toàn bộ trên Default**: sai, {{withContext}} ghi đè dispatcher tạm thời cho khối code.
- **Main/Android**: không liên quan, code backend dùng {{Dispatchers}} chuẩn.
- **Lỗi biên dịch lồng withContext**: sai, lồng withContext hoàn toàn hợp lệ và phổ biến (IO trong Default, Default trong IO...).

> Senior tip: luôn dùng {{withContext(Dispatchers.IO)}} cho blocking I/O (JDBC, file, HTTP client đồng bộ) ngay cả khi đang ở {{Dispatchers.Default}}. Đừng dùng {{Dispatchers.IO}} cho CPU-bound, và đừng dùng {{Dispatchers.Default}} cho blocking I/O (sẽ làm cạn thread pool Default).`
},
{
  id: 'qz-kotlin-057', topic: 'kotlin', level: 'senior',
  q: `Coroutine {{SupervisorJob}} khác {{Job}} như thế nào khi một con coroutine thất bại?
~~~kotlin
fun main() = runBlocking {
    val supervisor = SupervisorJob()
    with(CoroutineScope(supervisor)) {
        launch { delay(100); error("loi A") }
        launch { delay(1000); println("B chay het") }
    }
    println("ket thuc main")
}
~~~`,
  options: [
    `SupervisorJob: con A thất bại -> hủy con B (giống Job thường)`,
    `SupervisorJob: con A thất bại -> con B **không bị hủy**, chạy đến hết; lỗi A vẫn ném ra sau khi scope kết thúc`,
    `SupervisorJob không cho phép launch nhiều con`,
    `SupervisorJob chỉ dùng cho Android ViewModel, không dùng backend`
  ],
  answer: 1,
  explain: `**Đáp án đúng: SupervisorJob: con A thất bại -> con B không bị hủy, chạy đến hết; lỗi A vẫn ném ra sau khi scope kết thúc.**
 
### Job vs SupervisorJob (Structured Concurrency)
- {{Job}} (mặc định của {{coroutineScope}}): **mọi con thất bại → hủy toàn bộ scope** (các anh em bị cancel). Scope ném exception đầu tiên.
- {{SupervisorJob}} (dùng trong {{supervisorScope}}): **mỗi con độc lập**. Con thất bại **không hủy anh em**. Scope vẫn ném exception của con thất bại (sau khi các con khác chạy xong hoặc bị cancel riêng).

### Diễn biến ví dụ
1. {{launch A}}: delay 100ms → error("loi A") → thất bại.
2. {{launch B}}: delay 1000ms → println("B chay het").
3. Với {{SupervisorJob}}: A thất bại không cancel B. B tiếp tục chạy 1000ms, in "B chay het". Sau đó scope ném exception của A.
4. {{runBlocking}} bắt exception → in stack trace "loi A" sau "B chay het" và "ket thuc main".

### Tại sao các phương án sai
- **Hủy con B giống Job thường**: sai, đó là hành vi của {{Job}}/{{coroutineScope}}, không phải {{SupervisorJob}}.
- **Không cho phép launch nhiều con**: sai, SupervisorJob quản lý nhiều con độc lập.
- **Chỉ dùng Android ViewModel**: sai, SupervisorJob dùng được mọi nơi cần con độc lập (backend: xử lý nhiều request song song, một request fail không nên kill request khác).

> Senior tip: backend xử lý batch request song song → dùng {{supervisorScope}} hoặc {{SupervisorJob}} để một request lỗi không làm hủy request khác. Kết hợp {{CoroutineExceptionHandler}} để log lỗi từng con mà không phá scope.`
},
{
  id: 'qz-kotlin-058', topic: 'kotlin', level: 'senior',
  q: `Kotlin function không khai báo checked exception (như Java). Khi gọi từ Java, cách khai báo exception cho Java caller dùng annotation nào?
~~~kotlin
// Kotlin
fun ghiFile(duLieu: String) {
    // có thể ném IOException
}
~~~`,
  options: [
    `@Throws(IOException::class) trên function Kotlin, Java caller thấy throws IOException và bắt buộc catch`,
    `@JvmThrows(IOException::class) — chỉ annotation này mới hoạt động`,
    `Kotlin không hỗ trợ checked exception, Java caller không bao giờ bắt buộc catch`,
    `@Exception(IOException::class) — tên annotation chuẩn`
  ],
  answer: 0,
  explain: `**Đáp án đúng: @Throws(IOException::class) trên function Kotlin, Java caller thấy throws IOException và bắt buộc catch.**
 
### @Throws annotation
- Kotlin **không có checked exception** (tất cả exception đều unchecked). Nhưng Java có checked exception và bắt buộc caller xử lý.
- {{@Throws(IOException::class, SQLException::class)}} trên function Kotlin nói cho compiler Kotlin: "khi sinh bytecode cho Java, hãy thêm {{throws IOException, SQLException}} vào method signature".
- Java caller sẽ thấy method ném checked exception và **bắt buộc catch hoặc throws tiếp**.
- Không ảnh hưởng đến Kotlin caller (Kotlin vẫn coi là unchecked).

### Tại sao các phương án sai
- **@JvmThrows**: không tồn tại annotation này.
- **Kotlin không hỗ trợ, Java không bắt buộc catch**: sai, {{@Throws}} chính là cầu nối. Không có annotation thì Java caller không thấy checked exception, không bắt buộc catch (nhưng runtime vẫn ném IOException).
- **@Exception**: không tồn tại.

> Senior tip: khi viết library Kotlin cho Java dùng, **luôn thêm @Throws** cho các exception có thể ném (IO, SQL, custom checked exception). Viết test Java gọi function để xác thực signature bytecode đúng.`
},
{
  id: 'qz-kotlin-059', topic: 'kotlin', level: 'mid',
  q: `Data class có {{copy()}} cho phép tạo bản sao với một số property thay đổi. Khi constructor có **default parameter** và **vararg**, copy() hoạt động ra sao?
~~~kotlin
data class DonHang(
    val id: Long,
    val ten: String = "mac dinh",
    vararg val tag: String
)
 
val a = DonHang(1L, "Ao", "mua he", "sale")
val b = a.copy(id = 2L)
val c = a.copy(tag = "moi")
~~~`,
  options: [
    `b.ten = "mac dinh", b.tag = ["mua he", "sale"]; c.ten = "Ao", c.tag = ["moi"]`,
    `b.ten = "Ao", b.tag = ["mua he", "sale"]; c.ten = "Ao", c.tag = ["moi"]`,
    `Lỗi biên dịch: copy() không hỗ trợ vararg parameter`,
    `b.ten = "mac dinh", b.tag = []; c.ten = "mac dinh", c.tag = ["moi"]`
  ],
  answer: 1,
  explain: `**Đáp án đúng: b.ten = "Ao", b.tag = ["mua he", "sale"]; c.ten = "Ao", c.tag = ["moi"].**
 
### copy() với default parameter và vararg
- {{copy()}} sử dụng **named argument**: property không ghi đè sẽ giữ **giá trị hiện tại của instance**, **không** dùng default parameter của constructor.
- {{vararg}} parameter trong copy(): nếu không truyền thì giữ mảng cũ; nếu truyền thì thay thế toàn bộ mảng (phải truyền dạng spread {{*array}} hoặc liệt kê).

### Diễn biến
- {{a}}: id=1, ten="Ao", tag=["mua he", "sale"]
- {{b = a.copy(id = 2L)}}: chỉ ghi đè id → ten giữ "Ao", tag giữ ["mua he", "sale"]
- {{c = a.copy(tag = "moi")}}: ghi đè tag thành mảng mới ["moi"] → ten giữ "Ao", id giữ 1

### Tại sao các phương án sai
- **b.ten = "mac dinh"**: sai, copy() dùng giá trị instance hiện tại, không fallback về default parameter.
- **Lỗi biên dịch vararg**: sai, copy() hỗ trợ vararg (truyền dạng {{tag = "a", "b"}} hoặc {{tag = *newArray}}).
- **c.tag = []**: sai, không truyền tag thì giữ mảng cũ; truyền tag = "moi" thì thay bằng mảng ["moi"].

> Senior tip: copy() **không** xem default parameter. Nếu muốn reset property về default, phải truyền tường minh: {{copy(ten = "mac dinh")}}. Với vararg, nhớ dùng spread operator khi truyền mảng: {{copy(tag = *newTags)}}.`
},
{
  id: 'qz-kotlin-060', topic: 'kotlin', level: 'senior',
  q: `Kotlin {{companion object}} có thể implement interface. Khi gọi từ Java, method của interface trên companion object truy cập như thế nào?
~~~kotlin
interface Logger {
    fun log(msg: String)
}
 
class Service {
    companion object : Logger {
        @JvmStatic
        override fun log(msg: String) = println("[LOG] $msg")
    }
}
~~~`,
  options: [
    `Java gọi Service.Companion.log("msg") — companion object instance`,
    `Java gọi Service.log("msg") — @JvmStatic làm method thành static trên class Service`,
    `Không thể implement interface trên companion object`,
    `Java gọi Service.Companion.INSTANCE.log("msg") — singleton pattern`
  ],
  answer: 1,
  explain: `**Đáp án đúng: Java gọi Service.log("msg") — @JvmStatic làm method thành static trên class Service.**
 
### Companion object implement interface + @JvmStatic
- Companion object có thể implement interface, method override là instance method của companion object.
- Gắn {{@JvmStatic}} trên method trong companion object (kể cả method từ interface) → Kotlin sinh **thêm static method** trên **class bao ngoài** ({{Service}}).
- Java có thể gọi trực tiếp {{Service.log("msg")}} mà không qua {{Service.Companion}}.
- Nếu không có {{@JvmStatic}}, Java phải gọi {{Service.Companion.log("msg")}}.

### Tại sao các phương án sai
- **Service.Companion.log**: đúng khi không có @JvmStatic, nhưng có annotation thì có static method trên Service.
- **Không implement được interface**: sai, companion object implement interface hoàn toàn hợp lệ.
- **Service.Companion.INSTANCE.log**: companion object không có field INSTANCE (đó là pattern object declaration). Companion truy cập qua {{Service.Companion}}.

> Senior tip: khi expose Kotlin API cho Java, dùng @JvmStatic trên companion object method (kể cả từ interface) để Java caller gọi tự nhiên {{ClassName.method()}}. Test bằng class Java thật để xác nhận signature bytecode.`
}
,
{
  id: 'qz-collections-052',
  topic: 'collections', level: 'senior',
  q: 'Trong HashMap, khi một bucket có bao nhiêu node thì bucket chuyển từ danh sách liên kết sang cây đỏ-đen (treeify), và điều kiện nào còn phải thỏa?',
  options: [
    '7 node',
    '8 node và kích thước bảng >= 64',
    '6 node',
    '32 node'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 8 node và kích thước bảng >= 64.**

### Cơ chế treeify
- HashMap dùng chaining: bucket chứa LinkedList các node cùng hash.
- Khi số node trong một bucket đạt {{TREEIFY_THRESHOLD = 8}} **và** kích thước bảng (table length) >= {{MIN_TREEIFY_CAPACITY = 64}}, bucket được chuyển sang Red-Black Tree để tra cứu O(log n) thay vì O(n).
- Nếu bảng còn nhỏ (< 64), HashMap ưu tiên **resize** (gấp đôi bảng) thay vì treeify, vì resize phân tán lại key, giảm collision.

### Tại sao các phương án sai
- **7 node**: ngưỡng là 8, không phải 7.
- **6 node**: 6 là {{UNTREEIFY_THRESHOLD}} — khi resize làm bucket nhỏ lại (< 6 node) thì cây chuyển ngược về linked list.
- **32 node**: không phải ngưỡng treeify.

> Senior tip: treeify chỉ xảy ra khi collision nặng AND bảng đã đủ lớn. Trong thực tế, chọn hashCode tốt và capacity hợp lý thường tránh được treeify.`
},
{
  id: 'qz-collections-053',
  topic: 'collections', level: 'senior',
  q: 'Điều gì xảy ra khi gọi ConcurrentHashMap.put(key, null)?',
  options: [
    'Lưu null value thành công',
    'Ném NullPointerException',
    'Trả về null và bỏ qua',
    'Chuyển sang WeakHashMap'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Ném NullPointerException.**

### ConcurrentHashMap không cho phép null key/value
- ConcurrentHashMap (và Hashtable) **không cho phép** key hoặc value là null.
- Lý do thiết kế: trong map concurrent, {{get(key)}} trả về null có thể nghĩa là "key không tồn tại" hoặc "value là null" — mơ hồ. Cấm null để tránh race condition khi phân biệt hai trường hợp.
- HashMap (non-concurrent) cho phép 1 null key và nhiều null value.

### Tại sao các phương án sai
- **Lưu null thành công**: đó là HashMap, không phải ConcurrentHashMap.
- **Trả về null và bỏ qua**: không có hành vi như vậy; nó throw.
- **Chuyển sang WeakHashMap**: không liên quan.

> Senior tip: khi cần cache có thể null, dùng {{ConcurrentHashMap.computeIfAbsent}} trả sentinel hoặc dùng Caffeine/Guava Cache cho phép null value.`
},
{
  id: 'qz-collections-054',
  topic: 'collections', level: 'senior',
  q: 'Trong thực tế production, khi nào LinkedList có lợi thế độ phức tạp thuật toán so với ArrayList?',
  options: [
    'Chèn/xóa ở đầu danh sách với tần suất cao',
    'Truy cập ngẫu nhiên theo index thường xuyên',
    'Duyệt tuần tự toàn bộ phần tử',
    'Lưu trữ dữ liệu lớn với cache locality quan trọng'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Chèn/xóa ở đầu danh sách với tần suất cao.**

### So sánh độ phức tạp
- ArrayList: mảng liên tục, cache-friendly, O(1) get by index, O(n) insert/remove ở đầu/giữa (phải shift).
- LinkedList: node rải rác, mỗi node overhead (prev/next pointer + object), cache miss nhiều. Insert/remove tại đầu O(1) nếu đã có reference (chỉ đổi con trỏ); duyệt tuần tự O(n) nhưng chậm hơn ArrayList do pointer chasing.

### Tại sao các phương án sai
- **Truy cập ngẫu nhiên theo index**: ArrayList O(1); LinkedList phải traverse O(n) — rất chậm.
- **Duyệt tuần tự toàn bộ phần tử**: ArrayList nhanh hơn nhờ cache locality, dữ liệu liên tục.
- **Cache locality quan trọng**: ArrayList thắng vì dữ liệu liên tục trong bộ nhớ.

> Senior tip: trong 99% trường hợp production, ArrayList tốt hơn LinkedList (kể cả insert đầu) vì cache locality. LinkedList chỉ hợp khi cần queue/deque (dùng ArrayDeque thay thế).`
},
{
  id: 'qz-collections-055',
  topic: 'collections', level: 'mid',
  q: 'TreeMap implement interface nào và cho phép thao tác gì đặc biệt so với HashMap?',
  options: [
    'NavigableMap — floorKey, ceilingKey, subMap',
    'SortedSet — first/last',
    'ConcurrentMap — atomic ops',
    'List — index access'
  ],
  answer: 0,
  explain: `**Đáp án đúng: NavigableMap — floorKey, ceilingKey, subMap.**

### TreeMap / NavigableMap
- TreeMap implement {{SortedMap}} và {{NavigableMap}}, lưu key **đã sắp xếp** (theo Comparable hoặc Comparator).
- Cung cấp: {{floorKey(k)}} (key lớn nhất <= k), {{ceilingKey(k)}} (key nhỏ nhất >= k), {{lowerKey}}, {{higherKey}}, {{subMap(from, to)}}, {{headMap}}, {{tailMap}}.
- HashMap không sắp xếp, không có các thao tác range.

### Tại sao các phương án sai
- **SortedSet**: là Set, không phải Map; TreeMap là Map.
- **ConcurrentMap**: TreeMap không thread-safe; dùng ConcurrentSkipListMap cho concurrent sorted map.
- **List**: Map không phải List.

> Senior tip: dùng TreeMap cho range query (ví dụ giá theo khoảng thời gian). Cần thread-safe → ConcurrentSkipListMap.`
},
{
  id: 'qz-collections-056',
  topic: 'collections', level: 'mid',
  q: 'Điều gì xảy ra khi gọi List.of(1,2,3).add(4)?',
  options: [
    'Thêm thành công, list có 4 phần tử',
    'Ném UnsupportedOperationException',
    'Ném NullPointerException',
    'Tự động mở rộng list'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Ném UnsupportedOperationException.**

### List.of bất biến
- {{List.of(...)}} (Java 9+) trả về **immutable list** (không thể thay đổi kích thước/nội dung).
- Mọi thao tác mutative: add, remove, set, clear → throw {{UnsupportedOperationException}}.
- List.of không cho phép null phần tử (throw NPE nếu có null).

### Tại sao các phương án sai
- **Thêm thành công**: đó là ArrayList mutable.
- **NullPointerException**: List.of throw NPE khi phần tử null, không phải khi add.
- **Tự mở rộng**: immutable list không mở rộng.

> Senior tip: dùng List.of cho hằng số/config. Cần mutable copy: {{new ArrayList<>(List.of(...))}}.`
},
{
  id: 'qz-collections-057',
  topic: 'collections', level: 'senior',
  q: 'Iterator của ArrayList ném ConcurrentModificationException trong trường hợp nào?',
  options: [
    'Khi duyệt list và đồng thời structural modify (add/remove) không qua iterator',
    'Khi list rỗng',
    'Khi phần tử là null',
    'Khi dùng forEach'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Khi duyệt list và đồng thời structural modify (add/remove) không qua iterator.**

### Fail-fast iterator
- ArrayList iterator theo dõi {{modCount}}. Nếu trong quá trình duyệt, list bị structural modify (add/remove/clear) **không qua iterator.remove()**, modCount thay đổi → iterator ném {{ConcurrentModificationException}} ở lần next() tiếp theo.
- Đây là fail-fast: phát hiện lỗi sớm thay vì dữ liệu sai ngầm.

### Tại sao các phương án sai
- **List rỗng**: duyệt list rỗng không ném.
- **Phần tử null**: không ảnh hưởng modCount.
- **forEach**: forEach dùng iterator nội bộ; nếu modify trong lambda cũng ném CME.

> Senior tip: cần modify trong loop → dùng iterator.remove() hoặc duyệt index ngược, hoặc copy list. Concurrent collection (CopyOnWriteArrayList) không fail-fast nhưng tốn bộ nhớ.`
},
{
  id: 'qz-collections-058',
  topic: 'collections', level: 'mid',
  q: 'PriorityQueue trong Java mặc định sắp xếp theo thứ tự nào?',
  options: [
    'FIFO (vào trước ra trước)',
    'Natural ordering (Comparable) — phần tử nhỏ nhất ở đầu',
    'Insertion order',
    'Random'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Natural ordering (Comparable) — phần tử nhỏ nhất ở đầu.**

### PriorityQueue
- PriorityQueue là min-heap mặc định: phần tử nhỏ nhất (theo Comparable/Comparator) được poll() đầu tiên.
- Không đảm bảo thứ tự FIFO khi priority bằng nhau (không stable).
- poll() và peek() trả về phần tử đầu (min). add/offer chèn theo heap property.

### Tại sao các phương án sai
- **FIFO**: đó là Queue thông thường (LinkedList as Queue), không phải PriorityQueue.
- **Insertion order**: không.
- **Random**: không.

> Senior tip: cần max-heap → dùng Comparator.reverseOrder(). PriorityQueue không thread-safe; concurrent → PriorityBlockingQueue.`
},
{
  id: 'qz-collections-059',
  topic: 'collections', level: 'mid',
  q: 'Trong HashMap, nếu key bị thay đổi (mutate) sau khi đã put vào map (key mutable), điều gì xảy ra?',
  options: [
    'Map tự cập nhật vị trí key',
    'Không tìm thấy key nữa (get trả null) vì hash/equals thay đổi',
    'Tự động xóa key',
    'Ném ConcurrentModificationException'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Không tìm thấy key nữa (get trả null) vì hash/equals thay đổi.**

### Key mutable hazard
- HashMap xác định bucket bằng {{hashCode()}} và so sánh bằng {{equals()}} tại thời điểm put.
- Nếu key object bị mutate sau khi put (thay đổi field ảnh hưởng hashCode/equals), hash bucket cũ không còn khớp → {{get(key)}} trả null, entry "mất tích" trong map (memory leak).
- Đây là lý do key nên immutable (String, Integer, record).

### Tại sao các phương án sai
- **Tự cập nhật vị trí**: HashMap không theo dõi mutation của key.
- **Tự xóa**: không.
- **ConcurrentModificationException**: không liên quan mutation key.

> Senior tip: luôn dùng immutable key (String, record, UUID). Nếu phải mutable, không mutate sau khi put, hoặc remove+re-put.`
},
{
  id: 'qz-collections-060',
  topic: 'collections', level: 'lead',
  multi: true,
  q: 'ConcurrentHashMap.computeIfAbsent(key, fn) có những đặc điểm nào? (Chọn 2)',
  options: [
    'fn chỉ được gọi tối đa một lần cho mỗi key (atomic)',
    'fn có thể chạy nhiều lần nếu nhiều thread cùng compute',
    'Không cho phép key hoặc value null',
    'Luôn trả về null nếu key đã tồn tại'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: fn chỉ được gọi tối đa một lần cho mỗi key (atomic); Không cho phép key hoặc value null.**

### computeIfAbsent
- Atomic: nếu key chưa có, fn được gọi để tạo value và put; đảm bảo fn gọi **tối đa một lần** mỗi key (trong cùng map).
- fn không nên có side effect nặng hoặc lock khác (có thể gây deadlock).
- ConcurrentHashMap không cho null key/value → fn không được trả null (sẽ throw NPE) và key không null.

### Tại sao các phương án sai
- **fn có thể chạy nhiều lần**: đó là HashMap (non-atomic) hoặc get+putIfAbsent pattern sai.
- **Luôn trả về null nếu key đã tồn tại**: ngược lại — trả value hiện có nếu key đã tồn tại.

> Senior tip: dùng computeIfAbsent cho cache/lazy init. Tránh fn gọi lại computeIfAbsent cùng map (deadlock).`
},
{
  id: 'qz-collections-061',
  topic: 'collections', level: 'senior',
  q: 'Trong HashMap, khi resize (gấp đôi capacity), các entry được phân phối lại như thế nào?',
  options: [
    'Rehash toàn bộ bằng hashCode mới',
    'Mỗi entry hoặc ở bucket cũ (index) hoặc bucket cũ + oldCapacity, tùy bit hash',
    'Sắp xếp lại theo Comparable',
    'Xóa các entry collision'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Mỗi entry hoặc ở bucket cũ (index) hoặc bucket cũ + oldCapacity, tùy bit hash.**

### Resize optimization (Java 8+)
- Khi capacity gấp đôi, index mới = hash & (newCap-1). Vì newCap = 2*oldCap, bit cao mới là bit (oldCap).
- Java 8+ không rehash toàn bộ: kiểm tra bit đó của hash. Nếu 0 → giữ bucket cũ; nếu 1 → bucket cũ + oldCapacity.
- Giảm chi phí resize từ O(n*hash) xuống O(n).

### Tại sao các phương án sai
- **Rehash toàn bộ**: đó là cách cũ (pre Java 8) / HashMap naive.
- **Sắp xếp theo Comparable**: không.
- **Xóa collision**: không.

> Senior tip: resize tốn O(n) và có thể gây latency spike. Pre-size capacity cho map lớn: {{new HashMap<>(expectedSize*4/3)}}.`
},
{
  id: 'qz-concurrency-086', topic: 'concurrency', level: 'mid',
  q: 'Trong Java, câu nào đúng về từ khóa {{volatile}}?',
  options: [
    'volatile đảm bảo mutual exclusion như synchronized',
    'volatile đảm bảo visibility và ordering (happens-before) nhưng không đảm bảo atomicity cho ++',
    'volatile chỉ dùng cho primitive, không dùng cho object reference',
    'volatile tự động cache giá trị vào L1 cache của thread'
  ],
  answer: 1,
  explain: `**Đáp án đúng: volatile đảm bảo visibility + ordering (happens-before) nhưng không atomicity cho ++.**

### volatile làm gì
- volatile ghi trực tiếp vào main memory, đọc từ main memory → mọi thread thấy giá trị mới nhất (visibility).
- Tạo happens-before: write volatile happens-before mọi read sau đó → ordering.
- Không có lock → không mutual exclusion → {{i++}} (read-modify-write) vẫn race.

### Tại sao các phương án sai
- **Mutual exclusion**: đó là synchronized/lock.
- **Chỉ primitive**: volatile dùng được cho reference (vd. volatile boolean flag, volatile Object).
- **L1 cache**: volatile cấm cache ở CPU cache (flush), không "tự động cache".

> Senior tip: dùng volatile cho flag trạng thái (running), dùng Atomic* cho counter, synchronized cho khối phức tạp.`
},
{
  id: 'qz-concurrency-087', topic: 'concurrency', level: 'senior', multi: true,
  q: 'Happens-before trong Java Memory Model bao gồm những quan hệ nào? (Chọn 2)',
  options: [
    'Một unlock monitor happens-before mọi lock sau đó trên cùng monitor',
    'Một write volatile happens-before mọi read volatile sau đó',
    'Hai thread cùng đọc một biến non-volatile luôn thấy cùng giá trị',
    'Thread.start() không tạo happens-before với thread con',
    'Một write thông thường happens-before read trong thread khác'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: unlock→lock cùng monitor; write volatile→read volatile sau.**

### Happens-before (JMM)
- Quan hệ thứ tự đảm bảo: nếu A happens-before B thì mọi thay đổi của A nhìn thấy bởi B.
- Các HB edge chính: program order, monitor lock/unlock, volatile read/write, Thread.start/join, final field.

### Tại sao các phương án sai
- **Hai thread đọc non-volatile**: không đảm bảo, có thể stale.
- **Thread.start không HB thread con**: sai, Thread.start() happens-before mọi action trong thread con.
- **Write thường HB read khác thread**: sai, cần volatile/sync.

> Senior tip: nhớ 5 edge: program order, monitor, volatile, start/join, final.`
},
{
  id: 'qz-concurrency-088', topic: 'concurrency', level: 'mid',
  q: 'ExecutorService sizing: CPU-bound task nên đặt corePoolSize bằng gì?',
  options: [
    'Số CPU * 2',
    'Số CPU (Runtime.getRuntime().availableProcessors())',
    '1',
    'Không giới hạn (Integer.MAX_VALUE)'
  ],
  answer: 1,
  explain: `**Đáp án đúng: số CPU (availableProcessors).**

### Sizing
- CPU-bound: thread = số core → tránh context switch, maximize CPU.
- IO-bound: thread = core * (1 + wait/compute) → tận dụng thời gian chờ.
- Dùng {{Runtime.getRuntime().availableProcessors()}}.

### Tại sao các phương án sai
- **CPU*2**: phù hợp IO-bound nhẹ, CPU-bound gây thrashing.
- **1**: lãng phí core.
- **Unbounded**: OOM risk, thread explosion.

> Senior tip: đo thực tế; pool size là trade-off giữa throughput và latency.`
},
{
  id: 'qz-concurrency-089', topic: 'concurrency', level: 'mid',
  q: 'CompletableFuture: khác biệt {{thenApply}} vs {{thenCompose}}?',
  options: [
    'thenApply cho async, thenCompose cho sync',
    'thenApply biến đổi kết quả (T→U), thenCompose flatten khi hàm trả về CompletableFuture<U>',
    'thenCompose chạy trên thread khác, thenApply cùng thread',
    'Cả hai giống nhau'
  ],
  answer: 1,
  explain: `**Đáp án đúng: thenApply T→U; thenCompose flatten CompletableFuture<U>.**

### thenApply vs thenCompose
- thenApply(fn: T→U): map kết quả, trả CF<U>.
- thenCompose(fn: T→CF<U>): flatMap, tránh CF<CF<U>>.
- Giống map vs flatMap của Stream.

### Tại sao các phương án sai
- **async/sync**: cả hai có variant *Async.
- **thread khác**: phụ thuộc executor, không phải bản chất.
- **giống nhau**: sai.

> Senior tip: callback nên non-blocking; thenCompose cho chain async calls.`
},
{
  id: 'qz-concurrency-090', topic: 'concurrency', level: 'mid',
  q: 'Trong CompletableFuture, callback mặc định (thenApply không *Async) chạy trên thread nào?',
  options: [
    'Luôn main thread',
    'Thread đã hoàn thành stage trước (caller thread nếu complete thủ công, hoặc ForkJoinPool.commonPool nếu async)',
    'Luôn ForkJoinPool.commonPool',
    'Một thread mới được tạo mỗi lần'
  ],
  answer: 1,
  explain: `**Đáp án đúng: thread hoàn thành stage trước.**

### Thread chạy callback
- Nếu stage hoàn thành đồng bộ (complete(value)), callback chạy trên thread gọi complete.
- Nếu async (supplyAsync), callback chạy trên pool hoàn thành stage.
- Dùng *Async để chỉ định executor.

### Tại sao các phương án sai
- **main thread**: không đảm bảo.
- **Luôn commonPool**: chỉ khi async supplyAsync dùng commonPool.
- **Thread mới mỗi lần**: sai, dùng pool.

> Senior tip: tránh block trong callback; chỉ định executor rõ ràng cho IO.`
},
{
  id: 'qz-concurrency-091', topic: 'concurrency', level: 'senior',
  q: 'ConcurrentHashMap.compute(key, (k,v)->...) có đặc điểm gì?',
  options: [
    'Lock toàn map trong khi compute',
    'Lock chỉ bucket (bin) chứa key; atomic read-modify-write',
    'Không thread-safe cho compute',
    'Ném ConcurrentModificationException nếu key đang bị sửa'
  ],
  answer: 1,
  explain: `**Đáp án đúng: lock bucket chứa key, atomic read-modify-write.**

### compute
- ConcurrentHashMap lock ở mức bin (bucket) → high concurrency.
- compute thực hiện atomic: đọc v cũ, tính v mới, ghi; function không được null.
- Không lock toàn map.

### Tại sao các phương án sai
- **Lock toàn map**: đó là Hashtable.
- **Không thread-safe**: ConcurrentHashMap thread-safe.
- **CME**: không; iteration weakly consistent.

> Senior tip: dùng compute/merge thay vì get+put để tránh race.`
},
{
  id: 'qz-concurrency-092', topic: 'concurrency', level: 'senior',
  q: 'Điều kiện nào dẫn đến deadlock?',
  options: [
    'Hai thread cùng chờ lock nhưng theo cùng thứ tự',
    'Mutual exclusion + hold and wait + no preemption + circular wait',
    'Chỉ cần một thread giữ lock lâu',
    'Synchronized method gọi synchronized method cùng object'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 4 điều kiện Coffman cùng lúc.**

### Deadlock conditions
- Mutual exclusion, hold and wait, no preemption, circular wait.
- Tất cả phải xảy ra cùng lúc.

### Tại sao các phương án sai
- **Cùng thứ tự**: không circular → không deadlock.
- **Một thread giữ lock lâu**: contention, không deadlock.
- **Nested sync cùng object**: reentrant lock → OK.

> Senior tip: tránh circular wait bằng lock ordering; dùng tryLock với timeout.`
},
{
  id: 'qz-concurrency-093', topic: 'concurrency', level: 'senior', multi: true,
  q: 'Virtual threads (Java 21) bị "pinning" trong trường hợp nào? (Chọn 2)',
  options: [
    'Gọi synchronized block/method',
    'Gọi native method / JNI',
    'Gọi Thread.sleep()',
    'Sử dụng ReentrantLock',
    'Gọi CompletableFuture.thenApply'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: synchronized và native/JNI pin carrier thread.**

### Pinning
- Virtual thread bị pin khi vào synchronized hoặc native code → carrier thread bị giữ, giảm scalability.
- Java 21+ đang cải thiện synchronized pinning (JEP 491) nhưng awareness vẫn cần.

### Tại sao các phương án sai
- **Thread.sleep**: virtual thread unmount, không pin.
- **ReentrantLock**: không pin (dùng LockSupport).
- **thenApply**: không pin.

> Senior tip: với virtual threads, thay synchronized bằng ReentrantLock cho critical section dài.`
},
{
  id: 'qz-concurrency-094', topic: 'concurrency', level: 'mid',
  q: 'AtomicInteger.incrementAndGet() đảm bảo gì?',
  options: [
    'Chỉ visibility, không atomic',
    'Atomic read-modify-write dùng CAS, thread-safe',
    'Lock toàn object',
    'Chỉ hoạt động single-thread'
  ],
  answer: 1,
  explain: `**Đáp án đúng: atomic RMW bằng CAS, thread-safe.**

### AtomicInteger
- Dùng compareAndSet (CAS) hardware instruction → lock-free atomic.
- incrementAndGet trả giá trị mới.

### Tại sao các phương án sai
- **Chỉ visibility**: volatile cung cấp visibility; Atomic thêm atomicity.
- **Lock toàn object**: lock-free.
- **Single-thread**: sai, designed multi-thread.

> Senior tip: Atomic* cho counter; LongAdder cho high contention.`
},
{
  id: 'qz-concurrency-095', topic: 'concurrency', level: 'mid',
  q: 'exceptionally trong CompletableFuture dùng để làm gì?',
  options: [
    'Retry tự động 3 lần',
    'Bắt exception upstream và trả giá trị fallback / recover',
    'Hủy stage',
    'Log stack trace rồi rethrow'
  ],
  answer: 1,
  explain: `**Đáp án đúng: catch upstream exception và recover/fallback.**

### exceptionally
- {{cf.exceptionally(ex -> fallback)}}: nếu upstream throw, chạy ex và trả fallback, stage hoàn thành bình thường.
- handle() tổng quát hơn (cả success và error).

### Tại sao các phương án sai
- **Retry**: không tự động.
- **Hủy**: dùng cancel.
- **Log rồi rethrow**: exceptionally có thể rethrow, nhưng bản chất recover.

> Senior tip: exceptionally cho fallback đơn giản; handle cho logic phức tạp.`
}

,
{
  id: 'qz-core-085',
  topic: 'core', level: 'mid',
  q: 'Đoạn code sau in ra gì? public class Main { public static void main(String[] args) { String a = "x"; String b = "x"; System.out.println(a == b); } }',
  options: ['true', 'false', 'Lỗi compile', 'Không xác định'],
  answer: 0,
  explain: `**Đáp án đúng: true.**

### String pool
- Literal "x" được intern vào string pool; a và b trỏ cùng object.
- == so sánh tham chiếu; cùng literal nên true.

### Tại sao các phương án sai
- **false**: nhầm với new String("x").
- **Lỗi compile**: hợp lệ.
- **Không xác định**: xác định.

> Senior tip: so sánh nội dung dùng equals; == chỉ khi intern hoặc cùng tham chiếu.`
},
{
  id: 'qz-core-086',
  topic: 'core', level: 'mid',
  q: 'Kết quả của đoạn code? Integer a = 100; Integer b = 100; System.out.println(a == b);',
  options: ['true', 'false', 'Lỗi compile', 'NPE'],
  answer: 0,
  explain: `**Đáp án đúng: true.**

### Integer cache
- Autoboxing dùng Integer.valueOf; cache -128..127.
- 100 trong cache nên cùng object, == true.

### Tại sao các phương án sai
- **false**: đúng cho giá trị ngoài cache (ví dụ 200).
- **Lỗi compile**: hợp lệ.
- **NPE**: không null.

> Senior tip: không dùng == cho Integer; dùng equals hoặc unbox.`
},
{
  id: 'qz-core-087',
  topic: 'core', level: 'senior',
  multi: true,
  q: 'Chọn 2 trường hợp equals/hashCode contract bị vi phạm. (Chọn 2)',
  options: ['equals true nhưng hashCode khác', 'hashCode bằng nhau nhưng equals false', 'equals symmetric thất bại', 'hashCode luôn trả 1'],
  answer: [0, 2],
  explain: `**Đáp án đúng: equals true nhưng hashCode khác; equals symmetric thất bại.**

### Contract
- equals true => hashCode bằng nhau.
- equals phải symmetric, reflexive, transitive, consistent.
- hashCode có thể collide cho object khác nhau (không vi phạm).

### Tại sao các phương án sai
- **hashCode bằng nhưng equals false**: cho phép collision.
- **hashCode luôn 1**: hợp lệ (hiệu năng kém).

> Senior tip: vi phạm contract làm HashMap/HashSet hoạt động sai.`
},
{
  id: 'qz-core-088',
  topic: 'core', level: 'mid',
  q: 'Checked exception bắt buộc xử lý tại compile time là loại nào?',
  options: ['RuntimeException', 'Error', 'Exception (không phải RuntimeException)', 'Throwable'],
  answer: 2,
  explain: `**Đáp án đúng: Exception (không phải RuntimeException).**

### Phân loại
- Checked: Exception trừ RuntimeException và Error.
- Unchecked: RuntimeException và Error.
- Compiler buộc try/catch hoặc throws.

### Tại sao các phương án sai
- **RuntimeException**: unchecked.
- **Error**: unchecked, thường không bắt.
- **Throwable**: quá rộng.

> Senior tip: API public nên cân nhắc checked vs unchecked theo recoverability.`
},
{
  id: 'qz-core-089',
  topic: 'core', level: 'mid',
  q: 'try-with-resources đóng resource theo thứ tự nào?',
  options: ['Mở trước đóng trước', 'Mở sau đóng trước (LIFO)', 'Không xác định', 'Đóng song song'],
  answer: 1,
  explain: `**Đáp án đúng: mở sau đóng trước (LIFO).**

### try-with-resources
- Resource khai báo sau được đóng trước.
- Nếu close ném exception, suppressed exception được attach.

### Tại sao các phương án sai
- **Mở trước đóng trước**: FIFO sai.
- **Không xác định**: xác định.
- **Song song**: không.

> Senior tip: declare resource theo thứ tự phụ thuộc (outer sau inner).`
},
{
  id: 'qz-core-090',
  topic: 'core', level: 'mid',
  q: 'Generics bị xóa tại runtime (type erasure). Hệ quả nào đúng?',
  options: ['Không thể new T()', 'List<String> và List<Integer> cùng class runtime', 'Cả hai hệ quả: không new T() được và List<String>, List<Integer> cùng class runtime', 'Không có hệ quả'],
  answer: 2,
  explain: `**Đáp án đúng: cả hai đều đúng.**

### Type erasure
- T bị xóa thành bound (Object hoặc bound).
- new T() không thể vì T không tồn tại runtime.
- List<String>.class == List<Integer>.class.

### Tại sao các phương án sai
- **Chỉ một**: thiếu.
- **Không có**: sai.

> Senior tip: dùng Class<T> token hoặc factory khi cần instantiate.`
},
{
  id: 'qz-core-091',
  topic: 'core', level: 'mid',
  q: 'PECS: khi đọc từ collection, nên dùng wildcard nào?',
  options: ['? extends T', '? super T', 'T', '?'],
  answer: 0,
  explain: `**Đáp án đúng: ? extends T.**

### PECS
- Producer Extends: đọc dùng extends.
- Consumer Super: ghi dùng super.
- extends cho phép đọc T, không cho ghi (trừ null).

### Tại sao các phương án sai
- **? super T**: cho ghi, đọc Object.
- **T**: invariant, ít linh hoạt.
- **?**: đọc Object.

> Senior tip: API collections nên dùng wildcard để tăng reuse.`
},
{
  id: 'qz-core-092',
  topic: 'core', level: 'mid',
  q: 'final trên method có ý nghĩa gì?',
  options: ['Không thể override', 'Không thể overload', 'Bắt buộc inline', 'Thread-safe'],
  answer: 0,
  explain: `**Đáp án đúng: không thể override.**

### final method
- Subclass không override được.
- final class không subclass.
- final variable không reassign.

### Tại sao các phương án sai
- **overload**: vẫn được.
- **inline**: JVM có thể, không bắt buộc.
- **thread-safe**: không tự động.

> Senior tip: final method bảo vệ invariant, nhưng hạn chế extensibility.`
},
{
  id: 'qz-core-093',
  topic: 'core', level: 'mid',
  q: 'static field thuộc về cái gì?',
  options: ['Instance', 'Class', 'Thread', 'JVM global'],
  answer: 1,
  explain: `**Đáp án đúng: class.**

### static
- Một bản cho mỗi class, chia sẻ giữa instance.
- Truy cập qua ClassName.field.
- Khởi tạo khi class load.

### Tại sao các phương án sai
- **instance**: mỗi object riêng.
- **thread**: không thread-local mặc định.
- **JVM global**: quá rộng (per classloader).

> Senior tip: static mutable state gây concurrency bug; prefer dependency injection.`
},
{
  id: 'qz-core-094',
  topic: 'core', level: 'mid',
  q: 'Java truyền tham số theo cơ chế nào?',
  options: ['Pass-by-reference', 'Pass-by-value', 'Pass-by-copy-on-write', 'Pass-by-name'],
  answer: 1,
  explain: `**Đáp án đúng: pass-by-value.**

### Pass-by-value
- Luôn truyền bản sao của giá trị (reference cũng là giá trị).
- Thay đổi tham chiếu trong method không ảnh hưởng caller.
- Mutate object qua reference thì caller thấy.

### Tại sao các phương án sai
- **reference**: Java không pass reference by reference.
- **copy-on-write**: không.
- **name**: không.

> Senior tip: phân biệt thay đổi reference vs mutate object khi phỏng vấn.`
},
{
  id: 'qz-kotlin-061', topic: 'kotlin', level: 'senior', multi: true,
  q: `Kotlin gọi method Java getTen() không có annotation nullability. Kiểu này là "platform type" (String!). Những phát biểu nào đúng? (Chọn 2)
~~~kotlin
// Java (không có @Nullable/@NotNull)
public String getTen() { return ten; }
// Kotlin
val ten: String = javaService.getTen()
~~~`,
  options: [
    `Kotlin tự coi platform type là non-nullable, nên ten.length luôn an toàn`,
    `Có thể gọi ten.length như non-nullable; nếu Java trả null thì ném NullPointerException tại thời điểm truy cập (dấu chấm)`,
    `Phải viết ten!!.length mới biên dịch được, gọi thẳng ten.length bị lỗi`,
    `Kotlin coi platform type là nullable, nên ten.length lỗi biên dịch; bắt buộc ten?.length`,
    `Platform type cho phép coi như nullable hoặc non-nullable tùy cách viết code`
  ],
  answer: [1, 4],
  explain: `**Đáp án đúng: Có thể gọi ten.length như non-nullable; nếu null thì NPE tại truy cập; platform type cho phép chọn nullable hoặc non-nullable.**

### Platform type (kiểu nền tảng)
Kotlin gọi code Java không có annotation nullability → kiểu là **platform type** (String!), Kotlin không biết null hay không. Bạn **được tự chọn**:
- Gọi {{ten.length}} như non-nullable: biên dịch được, nếu giá trị thực là null thì ném NPE khi truy cập (tại dấu chấm).
- Gọi {{ten?.length}} như nullable: an toàn, trả null nếu ten null.
- {{ten!!.length}}: ép non-null, ném NPE nếu null. **Không bắt buộc** phải dùng {{ten!!.length}}.

### Tại sao các phương án sai
- **A) tự coi là non-nullable, an toàn**: sai, không an toàn, có thể NPE runtime.
- **C) phải dùng {{ten!!.length}}**: sai, {{ten!!.length}} là tuỳ chọn, không bắt buộc.
- **D) coi là nullable, ten.length lỗi**: sai, platform type cho phép gọi thẳng như non-nullable.

> Senior tip: gọi Java từ Kotlin, tránh nhận platform type trực tiếp vào biến non-null; dùng {{val ten: String? = ...}} hoặc {{requireNotNull}} để xử lý null ngay đầu vào, tránh NPE xa nguồn gốc.`
},
{
  id: 'qz-kotlin-062', topic: 'kotlin', level: 'senior',
  q: `Extension function được giải quyết (resolve) khi nào, và ai thắng khi method thành viên và extension function cùng tên?
~~~kotlin
open class NhanVien(val ten: String) {
    fun chao() = "chao tu thanh vien"
}
fun NhanVien.chao() = "chao tu extension"
fun main() {
    val nv: NhanVien = NhanVien("An")
    println(nv.chao())
}
~~~`,
  options: [
    `Runtime, extension function thắng vì tính năng mới của Kotlin`,
    `Lỗi biên dịch vì không được khai báo extension function trùng tên với method thành viên`,
    `Biên dịch theo kiểu khai báo (declared type); method thành viên luôn thắng extension function cùng tên`,
    `Runtime, tùy đối tượng thực tế là subclass nào`
  ],
  answer: 2,
  explain: `**Đáp án đúng: Biên dịch theo kiểu khai báo; method thành viên luôn thắng extension function cùng tên.**

### Extension function
- Extension function **không phải thành viên** của class, là hàm top-level-static, được **resolve tĩnh tại biên dịch** theo kiểu khai báo của biến (không phải runtime type).
- Khi method thành viên và extension function cùng tên, cùng signature → **method thành viên luôn được ưu tiên**. Extension function chỉ được gọi khi không có method thành viên phù hợp.
- Trong ví dụ {{nv.chao()}} gọi method thành viên → in "chao tu thanh vien".

### Tại sao các phương án sai
- **A) Runtime, extension thắng**: sai, extension resolve tĩnh, và method thành viên thắng.
- **B) Lỗi biên dịch trùng tên**: sai, Kotlin cho phép, chỉ method thành viên ưu tiên.
- **D) Runtime tùy subclass**: sai, không phải dynamic dispatch.

> Senior tip: extension function cần import để dùng; tránh đặt tên extension trùng với method thành viên để tránh gây nhầm lẫn cho team.`
},
{
  id: 'qz-kotlin-063', topic: 'kotlin', level: 'senior',
  q: `Scope function nào **trả về kết quả lambda** (không trả đối tượng gốc) **và** truyền đối tượng gốc dưới dạng tham số {{it}}?
~~~kotlin
val s: String? = "Kotlin"
val kq = s?.let { it.length }
~~~`,
  options: [
    `apply`,
    `also`,
    `let`,
    `run`
  ],
  answer: 2,
  explain: `**Đáp án đúng: {{let}} — trả về kết quả lambda, đối tượng gốc truyền qua {{it}}.**

### Scope functions (bảng tra cứu)
| Hàm | Đối tượng gốc truy cập qua | Trả về |
|---|---|---|
| {{let}} | {{it}} | kết quả lambda |
| {{apply}} | {{this}} | đối tượng gốc |
| {{also}} | {{it}} | đối tượng gốc |
| {{run}} | {{this}} | kết quả lambda |

Chỉ {{let}} đồng thời thỏa cả hai: dùng {{it}} **và** trả về kết quả lambda. Trong ví dụ:
~~~kotlin
val kq = s?.let { it.length }
~~~
→ {{kq}} là {{Int}} (độ dài), không phải {{String?}}.

### Tại sao các phương án sai
- **apply**: trả về đối tượng gốc, truy cập qua {{this}}.
- **also**: dùng {{it}} nhưng trả về đối tượng gốc (dùng khi muốn thực hiện side effect rồi giữ đối tượng).
- **run**: trả về kết quả lambda nhưng truy cập qua {{this}}.

> Senior tip: {{let}} thường kết hợp với {{?.}} để xử lý giá trị nullable ("thực hiện nếu không null"). {{apply}} dùng để cấu hình đối tượng ({{configure}}).`
},
{
  id: 'qz-kotlin-064', topic: 'kotlin', level: 'senior',
  q: `Đoạn code sau in ra gì?
~~~kotlin
val sb = StringBuilder("abc")
    .also { it.append("x") }
    .apply { append("y") }
println(sb)
~~~`,
  options: [
    `abcyx`,
    `abc`,
    `abcxy`,
    `Lỗi biên dịch: also/apply không trả về đối tượng gốc`
  ],
  answer: 2,
  explain: `**Đáp án đúng: in "abcxy".**

### also và apply
- Cả hai đều **trả về đối tượng gốc (receiver)**, cho phép chain thêm method.
- {{also}} nhận {{it}} và thêm "x" → {{sb}} thành "abcx", trả về {{sb}}.
- .{{apply}} với {{append("y")}} dùng {{this}} ngầm (receiver là {{sb}}) → thêm "y" → "abcxy", trả về {{sb}}.
- Cuối {{println(sb)}} in "abcxy".

### Tại sao các phương án sai
- **abcyx**: sai thứ tự, {{also}} chạy trước {{apply}}.
- **abc**: bỏ qua cả hai phép append.
- **Lỗi biên dịch**: sai, {{also}}/{{apply}} đều trả về receiver (StringBuilder), chain hợp lệ.

> Senior tip: {{also}} phù hợp khi muốn side effect (log, ghi audit) rồi tiếp tục chain; {{apply}} phù hợp khi cấu hình đối tượng trước khi trả về.`
},
{
  id: 'qz-kotlin-065', topic: 'kotlin', level: 'mid',
  q: `Sealed class và {{when}} exhaustive, phát biểu nào đúng?
~~~kotlin
sealed class KetQua
data class ThanhCong(val giaTri: String) : KetQua()
data class ThatBai(val loi: String) : KetQua()
~~~`,
  options: [
    `Sealed class không hỗ trợ when exhaustive`,
    `Không cần else nếu when đã xử lý hết subtype; mọi subtype của sealed class phải nằm cùng package (cùng module)`,
    `Luôn bắt buộc else vì sealed class có thể có subtype ở package khác`,
    `Tất cả subtype phải nằm cùng file với sealed class`
  ],
  answer: 1,
  explain: `**Đáp án đúng: Không cần else nếu when đã xử lý hết subtype; subtype của sealed class phải cùng package.**

### Sealed class vs sealed interface
- {{sealed class}}: **mọi subtype phải được khai báo trong cùng package** (cùng module). Compiler biết tất cả subtype → {{when}} có thể exhaustive (không cần {{else}}) nếu cover hết.
- {{sealed interface}} (Kotlin 1.5+): subtype chỉ cần cùng module (không bắt buộc cùng package), hỗ trợ đa kế thừa.
- Nếu thêm subtype mới trong package, các {{when}} chưa cover sẽ lỗi biên dịch "when must be exhaustive" — đây là lợi ích bảo vệ khi mở rộng.

### Tại sao các phương án sai
- **A) không hỗ trợ exhaustive**: sai, sealed class hỗ trợ exhaustive {{when}}.
- **C) luôn bắt buộc else**: sai, chỉ bắt buộc khi chưa cover hết subtype.
- **D) cùng file**: sai, yêu cầu là cùng package, không bắt buộc cùng file.

> Senior tip: dùng sealed class cho hierarchy đơn kế thừa, cùng package. Viết {{when}} không có {{else}} để compiler báo khi thêm subtype mới — tránh nhớ nhánh mới.`
},
{
  id: 'qz-kotlin-066', topic: 'kotlin', level: 'senior', multi: true,
  q: `Coroutine {{launch}} và {{async}} khác nhau như thế nào? (Chọn 2)
~~~kotlin
val job = launch { ... }        // Job
val deferred = async { ... }    // Deferred<T>
val result = deferred.await()   // lấy kết quả
~~~`,
  options: [
    `launch trả về Job, không có giá trị trả về trực tiếp`,
    `async trả về Deferred<T>, dùng .await() để lấy kết quả (treo coroutine, không block luồng)`,
    `async không thể bị cancel, chỉ launch mới cancel được`,
    `await() block luồng nền giống Thread.join()`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: launch trả về Job (không giá trị); async trả về Deferred<T>, dùng await() để lấy kết quả.**

### launch vs async
- {{launch}}: fire-and-forget, trả về {{Job}}, không có giá trị. Dùng cho tác vụ không cần kết quả.
- {{async}}: trả về {{Deferred<T>}}, có thể {{.await()}} để lấy kết quả (suspend, không block luồng nền).
- Cả hai đều có thể bị cancel qua Job/Deferred.

### Tại sao các phương án sai
- **C) async không thể cancel**: sai, Deferred có Job, có thể cancel.
- **D) await() block luồng**: sai, {{await()}} là **suspend** (treo coroutine, buông luồng), không block thread như {{Thread.join()}}.

> Senior tip: cần nhiều tác vụ song song và thu thập kết quả → {{async}} + {{awaitAll}}; chỉ cần chạy nền → {{launch}}.`
},
{
  id: 'qz-kotlin-067', topic: 'kotlin', level: 'senior',
  q: `Hàm {{suspend}} chỉ có thể được gọi từ đâu?
~~~kotlin
suspend fun layDuLieu(): String { ... }
fun main() = runBlocking { layDuLieu() } // OK
// fun bao() { layDuLieu() } // LỖI: chỉ gọi suspend trong suspend/coroutine
~~~`,
  options: [
    `Từ bất kỳ method thường nào (không cần coroutine)`,
    `Chỉ từ main function của ứng dụng`,
    `Chỉ từ hàm có đánh dấu @CoroutineApi`,
    `Chỉ từ hàm suspend khác hoặc trong khối coroutine (launch/async/runBlocking/withContext)`
  ],
  answer: 3,
  explain: `**Đáp án đúng: Chỉ từ hàm suspend khác hoặc trong khối coroutine (launch/async/runBlocking/withContext).**

### suspend function
- {{suspend}} hàm có thể **treo (suspend)** coroutine không block luồng, rồi tiếp tục sau.
- Để gọi được, caller cũng phải nằm trong ngữ cảnh coroutine (khác suspend function, hoặc trong coroutine builder như {{runBlocking}}/{{launch}}/{{async}}/{{withContext}}).
- Method thường (không suspend) **không thể gọi trực tiếp** hàm suspend.

### Tại sao các phương án sai
- **A) bất kỳ method thường nào**: sai, method thường không phải coroutine context.
- **B) chỉ main**: sai, main thường không phải suspend (trừ khi dùng {{runBlocking}}).
- **C) @CoroutineApi**: sai, annotation đó chỉ đánh dấu API coroutine, không ảnh hưởng quy tắc gọi.

> Senior tip: muốn gọi suspend từ code không suspend → bọc trong {{runBlocking}} (chỉ dùng test/main, tránh dùng trong ứng dụng web vì block luồng).`
},
{
  id: 'qz-kotlin-068', topic: 'kotlin', level: 'mid',
  q: `Kotlin function có default parameter, gọi từ Java cần annotation nào để Java caller không phải truyền tất cả tham số?
~~~kotlin
fun guiThongBao(nguoiNhan: String, noiDung: String = "mac dinh", von: Int = 0) { ... }
~~~`,
  options: [
    `Chỉ dùng cho constructor, không dùng cho function`,
    `Bắt buộc Java caller phải truyền tất cả tham số (không có default)`,
    `Chuyển default parameter thành nullable trong Java`,
    `@JvmOverloads sinh thêm các overload Java cho từng tham số có default`
  ],
  answer: 3,
  explain: `**Đáp án đúng: {{@JvmOverloads}} sinh overload Java cho từng tham số có default.**

### {{@JvmOverloads}}
- Java **không hỗ trợ default parameter**. Kotlin sinh thêm các overload Java, mỗi overload bỏ đi một tham số default từ cuối về phía trước.
- Ví dụ {{guiThongBao(nguoiNhan, noiDung = "mac dinh", von = 0)}} → Java có overload {{(String)}}, {{(String, String)}}, {{(String, String, int)}}.
- Gắn trên function hoặc constructor.

### Tại sao các phương án sai
- **A) chỉ constructor**: sai, dùng được trên function và constructor.
- **B) bắt buộc truyền tất cả**: sai, đúng là ngược lại — {{@JvmOverloads}} giúp Java truyền ít tham số.
- **D) chuyển default thành nullable**: sai, default parameter không liên quan nullable.

> Senior tip: dùng {{@JvmOverloads}} khi expose API Kotlin cho Java team. Lưu ý overload sinh ra có thể nhiều nếu nhiều default parameter.`
},
{
  id: 'qz-kotlin-069', topic: 'kotlin', level: 'mid',
  q: `{{@JvmField}} dùng để làm gì trên property Kotlin?
~~~kotlin
class CauHinh {
    @JvmField
    var ten: String = "mac dinh"
}
~~~`,
  options: [
    `Chỉ dùng cho property trong interface`,
    `Làm property thành private trong Java`,
    `Bắt buộc property phải là lateinit`,
    `Làm property trông như field public của Java (không sinh getter/setter)`
  ],
  answer: 3,
  explain: `**Đáp án đúng: Làm property trông như field public của Java, không sinh getter/setter.**

### {{@JvmField}}
- Kotlin property bình thường compile thành trường private + getter/setter (ví dụ {{getTen()}}/{{setTen()}}).
- {{@JvmField}} bỏ qua getter/setter, expose thành **field public** của class Java, Java caller truy cập trực tiếp {{cauHinh.ten}}.
- Yêu cầu: property phải có backing field, không phải {{open}}, không phải {{const}}, không delegate, không {{lateinit}}.

### Tại sao các phương án sai
- **A) chỉ interface**: sai, dùng được trên property class.
- **B) thành private**: sai, ngược lại là public field.
- **C) bắt buộc {{lateinit}}**: sai, {{lateinit}} không dùng với {{@JvmField}} (không có backing field cố định).

> Senior tip: {{@JvmField}} thích hợp cho hằng số cấu hình expose cho Java. Tránh dùng cho property cần logic getter/setter hoặc validation.`
},
{
  id: 'qz-kotlin-070', topic: 'kotlin', level: 'mid',
  q: `Nullable Boolean {{val co: Boolean? = null}}. Biểu thức {{co ?: false}} trả về gì, và tại sao không viết {{if (co)}}?
~~~kotlin
val co: Boolean? = null
val ketQua = co ?: false
// if (co) { ... } // LỖI biên dịch: Boolean? không phải Boolean
~~~`,
  options: [
    `if (co) được Kotlin tự ép Boolean? về Boolean`,
    `co ?: false trả về null; if (co) chạy được`,
    `co ?: false lỗi biên dịch`,
    `co ?: false trả về false; if (co) lỗi biên dịch vì Boolean? không phải Boolean`
  ],
  answer: 3,
  explain: `**Đáp án đúng: {{co ?: false}} trả về false; {{if (co)}} lỗi biên dịch vì Boolean? không phải Boolean.**

### Elvis operator {{?:}}
- {{co ?: false}}: nếu {{co}} null → trả {{false}}; nếu không null → trả giá trị {{co}}. Kiểu kết quả là {{Boolean}} (non-null).

### {{if}} cần Boolean (non-null)
- Điều kiện của {{if}} phải là kiểu {{Boolean}}. {{Boolean?}} **không phải** {{Boolean}} → {{if (co)}} lỗi biên dịch.
- Viết đúng: {{if (co == true)}}, {{if (co != null && co)}}, hoặc {{if (co ?: false)}}.

### Tại sao các phương án sai
- **A) if tự ép**: sai, Kotlin không tự ép nullable sang non-null.
- **B) trả về null / if chạy được**: sai, Elvis trả default khi null, và {{if (co)}} lỗi.
- **C) Elvis lỗi biên dịch**: sai, {{co ?: false}} hợp lệ, kiểu {{Boolean}}.

> Senior tip: nullable Boolean dễ gây bug ("ba trạng thái": true/false/null). Ưu tiên {{Boolean}} non-null khi có thể; dùng {{Boolean?}} chỉ khi thực sự cần biểu thị "chưa biết/chưa chọn".`
},
{
  id: 'qz-concurrency-096', topic: 'concurrency', level: 'senior',
  q: 'Một thread gọi {{obj.wait()}} mà KHÔNG giữ monitor (intrinsic lock) của {{obj}} thì điều gì xảy ra?',
  options: [
    'wait() trả về ngay, không có lỗi',
    'Ném InterruptedException',
    'Ném IllegalMonitorStateException',
    'Thread bị block vĩnh viễn và không báo lỗi'
  ],
  answer: 2,
  explain: `**Đáp án đúng: ném IllegalMonitorStateException.**

### Vì sao cần giữ lock mới được wait
- {{wait()}} và {{notify()/notifyAll()}} chỉ hoạt động trên **monitor** (intrinsic lock) của object. Monitor là "cái khoá" gắn với mỗi object, thread phải {{synchronized (obj)}} mới sở hữu nó.
- Lý do sâu xa: {{wait()}} phải làm một việc "nguyên tử" phức tạp — **nhả lock ra để thread khác vào, rồi ngủ; khi được đánh thức thì khoá lại lock**. Nếu không giữ lock từ đầu thì không có gì để nhả và tái chiếm, trạng thái sẽ hỏng. Vì vậy JVM kiểm tra: nếu thread hiện tại không sở hữu monitor của {{obj}}, nó ném ngay {{IllegalMonitorStateException}}.
- Ví dụ đúng:
~~~java
synchronized (obj) {   // phải có dòng này
    while (!condition) obj.wait();   // nhả lock, chờ notify
}
~~~

### Tại sao các phương án sai
- **A) trả về ngay**: sai, JVM chặn bằng exception chứ không âm thầm bỏ qua.
- **B) InterruptedException**: chỉ ném khi thread đang {{wait()}} hợp lệ mà bị interrupt, không phải lỗi "thiếu lock".
- **D) block vĩnh viễn**: sai, nó ném exception **tức thì**, không treo.

> Senior tip: luôn {{wait()}} trong vòng {{while}} (không dùng {{if}}) để tránh "spurious wakeup" (thức giấc giả), và nhớ mọi {{wait/notify}} phải nằm trong {{synchronized}} cùng một monitor.`
},
{
  id: 'qz-concurrency-097', topic: 'concurrency', level: 'senior',
  q: 'Bạn dùng {{Executors.newFixedThreadPool(10)}} cho một API nhận request HTTP. Khi tải tăng vọt, điều gì xảy ra TRƯỚC TIÊN?',
  options: [
    'Hàng đợi nội bộ (LinkedBlockingQueue không giới hạn) phình to → heap đầy → OutOfMemoryError; pool gần như không bao giờ từ chối task',
    'Pool ném RejectedExecutionException ngay khi cả 10 thread đang bận',
    'Pool tự động tăng số thread lên 20 rồi 40',
    'Request bị huỷ và trả về HTTP 503'
  ],
  answer: 0,
  explain: `**Đáp án đúng: hàng đợi không giới hạn phình to → OutOfMemoryError.**

### Cơ chế bên trong newFixedThreadPool
- {{newFixedThreadPool(10)}} tạo một {{ThreadPoolExecutor}} với 10 thread cố định và **hàng đợi là {{LinkedBlockingQueue}} không giới hạn** (capacity = Integer.MAX_VALUE).
- Luồng xử lý task của pool: nếu có thread rảnh thì giao ngay; nếu không, **xếp task vào hàng đợi**. Chỉ khi hàng đợi đầy thì pool mới tạo thêm thread (đã chạm max) rồi mới từ chối.
- Vì hàng đợi ở đây **không bao giờ đầy**, nên: pool không tạo thêm thread (đã = 10), không bao giờ từ chối, và task cứ dồn vào queue. Dưới tải cao, queue ngốn dần heap → GC không giải phóng được → {{OutOfMemoryError: Java heap space}}.
- Đây là "cái bẫy" kinh điển: fixed pool trông an toàn nhưng lại là nguồn OOM phổ biến nhất trên production.

### Tại sao các phương án sai
- **B) RejectedExecutionException ngay**: chỉ đúng khi dùng hàng đợi **có giới hạn** (ví dụ {{ThreadPoolExecutor}} với {{ArrayBlockingQueue}} + chính sách AbortPolicy). Với queue không giới hạn thì gần như không xảy ra.
- **C) tự tăng thread**: {{newFixedThreadPool}} có max = core = 10, không tự tăng. (Chỉ {{newCachedThreadPool}} mới tăng theo nhu cầu.)
- **D) huỷ request / 503**: pool không tự trả 503; request vẫn "nhận" nhưng nằm chờ trong queue.

> Senior tip: đừng dùng {{Executors.newFixedThreadPool}} cho traffic thật; tự dựng {{ThreadPoolExecutor}} với hàng đợi **có giới hạn** + {{CallerRunsPolicy}} hoặc AbortPolicy để quá tải thì từ chối sớm thay vì OOM.`
},
{
  id: 'qz-concurrency-098', topic: 'concurrency', level: 'mid',
  q: '{{CompletableFuture.join()}} khác {{CompletableFuture.get()}} ở điểm nào?',
  options: [
    'join() ném checked exception, get() ném unchecked exception',
    'join() chạy trên main thread, get() chạy trên worker thread',
    'join() chỉ dùng cho stage async, get() chỉ dùng cho stage sync',
    'join() ném CompletionException (unchecked) khi lỗi, get() ném ExecutionException (checked) và InterruptedException'
  ],
  answer: 3,
  explain: `**Đáp án đúng: join() ném CompletionException (unchecked); get() ném ExecutionException + InterruptedException (checked).**

### Cùng bản chất, khác cách báo lỗi
- Cả hai đều **chặn thread hiện tại cho tới khi stage hoàn thành** rồi trả kết quả. Khác biệt nằm ở **kiểu exception** khi stage thất bại.
- {{join()}}: nếu upstream lỗi, nó bọc trong {{CompletionException}} (kiểu unchecked) → không phải khai báo {{throws}}, gọn khi viết code.
- {{get()}}: ném {{ExecutionException}} (bọc lỗi gốc) và {{InterruptedException}} (khi bị interrupt lúc chờ) — đều là **checked** → bắt buộc {{try/catch}} hoặc {{throws}}.
- Ví dụ:
~~~java
String a = cf.join();          // không cần try/catch checked
String b = cf.get();           // phải try/catch ExecutionException, InterruptedException
~~~

### Tại sao các phương án sai
- **A) ngược lại**: join là unchecked, get là checked — mô tả bị đảo.
- **B) main vs worker**: cả hai chạy trên **thread đang gọi**, không đổi thread.
- **C) async vs sync**: không liên quan; cả hai dùng được cho mọi stage.

> Senior tip: trong code Spring/lambda dùng {{join()}} cho gọn; khi cần phân biệt "bị interrupt" để khôi phục trạng thái interrupt thì dùng {{get()}} và bắt {{InterruptedException}}.`
},
{
  id: 'qz-concurrency-099', topic: 'concurrency', level: 'lead', multi: true,
  q: 'Về câu lệnh {{map.put(k, map.get(k) + 1)}} trên một {{ConcurrentHashMap}} khi chạy đa luồng, câu nào ĐÚNG? (Chọn 2)',
  options: [
    'ConcurrentHashMap không thread-safe nên luôn mất dữ liệu',
    'get rồi put là hai thao tác tách biệt; kết hợp lại không atomic nên bị race lost update',
    'ConcurrentHashMap khoá toàn bộ map ở mỗi lần get/put',
    'Nên dùng merge hoặc compute để cập nhật atomic, tránh get+put riêng lẻ'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: (B) get+put không atomic gây lost update; (D) nên dùng merge/compute.**

### Vì sao từng thao tác thread-safe mà kết hợp vẫn sai
- {{ConcurrentHashMap}} đảm bảo **mỗi** thao tác {{get}} hay {{put}} riêng lẻ là thread-safe. Nhưng {{map.put(k, map.get(k)+1)}} là **ba bước**: đọc v, cộng 1, ghi v mới.
- Hai thread cùng đọc v = 5, cùng tính 6, cùng ghi 6 → một lần tăng bị mất (lost update). Đây là lỗi "read-modify-write" kinh điển, dù map là concurrent.
- Cách đúng là gộp thành một thao tác atomic:
~~~java
map.merge(k, 1, Integer::sum);          // v null -> 1, ngược lại cộng dồn
map.compute(k, (key, v) -> v == null ? 1 : v + 1);
~~~

### Tại sao các phương án sai
- **A) không thread-safe**: sai, CHM là thread-safe; vấn đề là **tính atomic của tổ hợp**, không phải của từng op.
- **C) khoá toàn map**: sai, CHM khoá theo **bin (bucket)** chứ không toàn map (đó là {{Hashtable}}/{{synchronizedMap}}).

> Senior tip: bất cứ khi nào cập nhật giá trị phụ thuộc giá trị cũ, dùng {{merge}}/{{compute}}/{{computeIfAbsent}} thay cho get+put; đây là câu hỏi phân biệt "thread-safe" với "atomic" rất hay gặp.`
},
{
  id: 'qz-concurrency-100', topic: 'concurrency', level: 'senior',
  q: 'Trong Double-Checked Locking (mẫu singleton), vì sao trường instance phải khai báo {{volatile}}?',
  options: [
    'Để tăng tốc độ đọc instance',
    'Vì thiếu volatile, thread khác có thể thấy object chưa khởi tạo xong (partially constructed) do compiler/CPU sắp xếp lại lệnh (reorder)',
    'Vì volatile giúp tiết kiệm bộ nhớ',
    'Vì không có volatile sẽ deadlock'
  ],
  answer: 1,
  explain: `**Đáp án đúng: thiếu volatile → object partially constructed bị lộ ra do reorder.**

### Double-Checked Locking là gì
- Singleton tạo trễ: kiểm tra {{if (instance == null)}} (lần 1, không lock), nếu null mới vào {{synchronized}} rồi kiểm tra lại (lần 2) rồi {{instance = new Singleton()}}.
- Vấn đề: {{instance = new Singleton()}} **không phải một bước nguyên tử**. Nó gồm: (1) cấp phát bộ nhớ, (2) chạy constructor, (3) gán địa chỉ vào biến {{instance}}. Compiler/CPU có thể **đổi thứ tự** (2) và (3).
- Nếu reorder xảy ra: thread A gán {{instance}} (bước 3) trước khi constructor xong (bước 2). Thread B thấy {{instance != null}} ở lần kiểm tra thứ nhất → dùng luôn object **chưa khởi tạo đầy đủ** → lỗi tinh vi, rất khó tái hiện.
- {{volatile}} tạo happens-before: việc ghi {{instance}} (kể cả constructor) happens-before mọi lần đọc → cấm reorder ở đây, an toàn.

### Tại sao các phương án sai
- **A) tăng tốc đọc**: volatile thường **chậm hơn** (flush cache), không phải để nhanh.
- **C) tiết kiệm bộ nhớ**: không liên quan.
- **D) deadlock**: thiếu volatile gây object hỏng, không phải deadlock.

> Senior tip: Java 5 trờ đi DCL + volatile là an toàn; nhưng thường dùng static holder ({{static class Holder}}) hoặc enum singleton để khỏi phải nhớ volatile.`
},
{
  id: 'qz-concurrency-101', topic: 'concurrency', level: 'senior',
  q: 'Hai service cùng khoá 2 bảng tài khoản theo thứ tự khác nhau và nghi ngờ deadlock. Khi chụp {{jstack}}, dấu hiệu nào xác nhận deadlock?',
  options: [
    'Các thread ở trạng thái WAITING trên LinkedBlockingQueue',
    'Một thread duy nhất giữ cả hai lock',
    'JVM tự in "Found one Java-level deadlock" kèm danh sách "waiting to lock" và "locked" của từng thread',
    'Log GC báo overhead cao'
  ],
  answer: 2,
  explain: `**Đáp án đúng: jstack tự phát hiện và in "Found one Java-level deadlock".**

### jstack làm gì
- {{jstack <pid>}} (JDK tool) chụp toàn bộ stack của mọi thread tại một thời điểm, kèm trạng thái lock.
- Với deadlock giữa các monitor, JVM đủ thông tin để **tự phân tích**: nó in một khối "Found one Java-level deadlock:" rồi liệt kê dạng:
~~~text
"thread-1" waiting to lock monitor 0x... (object 0x..., a Account),
  which is held by "thread-2"
"thread-2" waiting to lock monitor 0x... (object 0x..., a Account),
  which is held by "thread-1"
~~~
- Hai thread mỗi bên giữ một lock và chờ lock bên kia → vòng tròn chờ (circular wait) → deadlock.

### Tại sao các phương án sai
- **A) WAITING trên queue**: đó là thread pool bình thường đang chờ việc, không phải deadlock.
- **B) một thread giữ hai lock**: đó là giữ 2 lock tuần tự, không có vòng chờ nên không deadlock.
- **D) GC overhead**: là vấn đề bộ nhớ/GC, không phải khoá.

> Senior tip: ngoài jstack, có thể dùng {{jcmd <pid> Thread.print}} (tương đương) hoặc {{ThreadMXBean.findDeadlockedThreads()}} trong code; phòng ngừa bằng **lock ordering** (luôn khoá theo cùng một thứ tự id tăng dần).`
},
{
  id: 'qz-concurrency-102', topic: 'concurrency', level: 'senior', multi: true,
  q: 'Về virtual threads (Java 21), câu nào ĐÚNG? (Chọn 2)',
  options: [
    'Nên tạo một pool cố định gồm nhiều virtual threads để tái dùng như platform thread',
    'Không nên dùng virtual threads cho bài toán CPU-bound vì chúng không làm tăng số lõi CPU',
    'Nên tạo một virtual thread riêng cho mỗi task (per-task), không pooling',
    'Virtual threads luôn nhanh hơn platform thread trong mọi loại tải'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: "Không nên dùng virtual threads cho bài toán CPU-bound..." và "Nên tạo một virtual thread riêng cho mỗi task...".**

### Virtual thread là gì
- Virtual thread (JEP 444) là thread "mỏng" do JVM quản lý, không gắn cứng 1-1 với OS thread. Khi nó gặp thao tác chặn (I/O, sleep), JVM **tháo (unmount)** nó khỏi carrier thread để thread khác chạy → hàng nghìn virtual thread song song mà không tốn tài nguyên OS.
- Vì rẻ, khuyến nghị chính thức là **mỗi task một virtual thread**, không tái dùng qua pool (khác hẳn platform thread).

### Tại sao hai phương án trên đúng
- **CPU-bound không được cải thiện**: CPU-bound đã dùng hết lõi; virtual thread chỉ tối ưu **thời gian chờ (blocking)**, không tạo thêm lõi → không tăng throughput tính toán.
- **Per-task, không pooling**: pooling virtual thread là phản tác dụng (mất lợi thế chi phí thấp, dễ lỗi state bẩn); hãy để mỗi request một virtual thread.

### Tại sao các phương án sai
- **"Không nên tạo pool cố định..."**: sai, đi ngược khuyến nghị per-task — virtual thread rẻ nên không cần pool.
- **"Virtual threads không luôn nhanh hơn..."**: sai về ý nghĩa, mặc dù câu nói đúng sự thật nhưng không phải khuyến nghị thiết kế; lợi ích chính nằm ở khả năng mở rộng khi có nhiều blocking I/O.

> Senior tip: virtual thread hợp với I/O-bound (gọi DB, HTTP, Kafka); với CPU-bound vẫn dùng platform thread pool sized theo số lõi.`
},
{
  id: 'qz-concurrency-103', topic: 'concurrency', level: 'senior',
  q: 'Bạn cần đếm số request của 200 thread cùng tăng một bộ đếm. Công cụ nào cho throughput cao nhất?',
  options: [
    'Một biến {{volatile long}} rồi {{counter++}}',
    'AtomicLong',
    'synchronized block quanh bộ đếm',
    'LongAdder'
  ],
  answer: 3,
  explain: `**Đáp án đúng: LongAdder.**

### Vì sao LongAdder nhanh nhất khi tranh chấp cao
- **volatile long + counter++**: phép {{++}} không atomic → **mất số** (sai kết quả), loại đầu tiên.
- **AtomicLong**: dùng CAS (compare-and-set). Khi 200 thread cùng ghi một ô, CAS thất bại liên tục phải **retry** → tốn CPU, throughput giảm mạnh (hiện tượng "CAS contention").
- **synchronized block**: **serialize** mọi lần tăng → chỉ một thread vào tại một thời điểm, nghẽn cổ chai.
- **LongAdder**: chia bộ đếm thành nhiều **cell** (mảng), mỗi thread ghi vào cell riêng (theo hash) → giảm tranh chấp; khi cần đọc {{sum()}} mới gộp. Ghi song song gần như không đụng nhau → nhanh nhất khi contention cao.

### Khi nào chọn cái nào
- Contention thấp: {{AtomicLong}} gọn và đủ.
- Contention cao (nhiều thread ghi): {{LongAdder}}.
- Cần đọc giá trị chính xác liên tục: cân nhắc, vì {{sum()}} chỉ là ảnh chụp nhất thời.

### Tại sao các phương án sai
- **volatile long + counter++**: sai kết quả (không atomic).
- **AtomicLong**: đúng về mặt logic nhưng chậm hơn LongAdder khi tranh chấp cao do CAS retry.
- **synchronized block**: đúng về mặt logic nhưng serialize hoàn toàn, chậm nhất trong nhóm đúng.

> Senior tip: LongAdder cho metric/counter tần suất cao (số request, số event); chỉ cần con số tổng cuối, không cần đọc realtime từng khoảnh khắc.`
},
{
  id: 'qz-concurrency-104', topic: 'concurrency', level: 'senior', multi: true,
  q: 'Khi nào {{volatile}} KHÔNG đủ và bạn cần synchronized hoặc Atomic*? (Chọn 2)',
  options: [
    'Khi tăng bộ đếm bằng {{count++}} (read-modify-write)',
    'Khi dùng một cờ {{volatile boolean running}} để báo thread dừng',
    'Khi cần kiểm tra-rồi-hành-động (check-then-act) trên trạng thái dùng chung',
    'Khi chỉ cần đảm bảo visibility của một giá trị đơn được ghi một lần'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: "Khi tăng bộ đếm bằng count++..." và "Khi cần kiểm tra-rồi-hành-động...".**

### volatile làm được gì và không làm được gì
- volatile đảm bảo **visibility** (mọi thread thấy giá trị mới nhất) và **ordering** (happens-before), nhưng **không đảm bảo atomicity** cho các thao tác gồm nhiều bước.
- **count++**: là 3 bước đọc–cộng–ghi; hai thread có thể đọc cùng giá trị → mất số. Cần {{AtomicInteger}} hoặc {{synchronized}}.
- **check-then-act**: ví dụ {{if (!map.containsKey(k)) map.put(k, v);}} — giữa "kiểm tra" và "hành động" thread khác chèn vào → sai. Cần {{computeIfAbsent}}/lock.

### Tại sao các phương án sai (volatile ĐỦ trong hai trường hợp này)
- **cờ dừng volatile boolean running**: đây chính là **trường hợp volatile ĐỦ** — một cờ boolean, ghi/đọc đơn giản, chỉ cần visibility. Không cần lock.
- **visibility một giá trị ghi một lần**: cũng là việc volatile làm tốt → không cần thêm.

> Senior tip: quy tắc nhanh — volatile cho "một giá trị, một người ghi, nhiều người đọc" (flag); cần atomic khi có "đọc rồi mới ghi" hoặc nhiều biến phải nhất quán cùng nhau.`
},
{
  id: 'qz-concurrency-105', topic: 'concurrency', level: 'mid',
  q: 'Bạn gọi nhiều {{CompletableFuture.supplyAsync(() -> blockingIoCall())}} mà KHÔNG truyền executor. Rủi ro chính là gì?',
  options: [
    'Mọi call chạy tuần tự trên main thread thay vì song song, khiến throughput giảm mạnh',
    'Chúng chạy trên ForkJoinPool.commonPool dùng chung; các call blocking làm cạn kiệt pool, ảnh hưởng cả tác vụ khác (parallel stream...)',
    'Ném RejectedExecutionException',
    'Tự động tạo một thread mới cho mỗi call thay vì dùng pool, gây tràn bộ nhớ'
  ],
  answer: 1,
  explain: `**Đáp án đúng: dùng chung ForkJoinPool.commonPool → blocking làm cạn kiệt pool.**

### Cơ chế
- {{supplyAsync(fn)}} không có executor sẽ dùng {{ForkJoinPool.commonPool()}} — một pool **dùng chung toàn JVM**, kích thước mặc định ≈ số CPU − 1.
- Pool này được thiết kế cho tác vụ **CPU-bound ngắn, không chặn**. Khi bạn nhét các call **blocking I/O** vào, các thread worker bị "treo" chờ I/O → hết worker → mọi tác vụ khác trên commonPool (kể cả {{parallelStream}} của bạn và của thư viện khác) bị **đói (starvation)**, cả app chậm theo.
- Cách đúng: truyền executor riêng phù hợp I/O:
~~~java
CompletableFuture.supplyAsync(() -> blockingIoCall(), ioExecutor);
~~~

### Tại sao các phương án sai
- **Mọi call chạy tuần tự trên main thread**: sai, supplyAsync luôn chạy async trên pool, không phải main thread.
- **Ném RejectedExecutionException**: commonPool không từ chối task kiểu này; nó chỉ làm chậm do worker bị chiếm dụng.
- **Tự động tạo thread mới mỗi call**: sai, dùng pool chung chứ không tạo thread mới.

> Senior tip: không bao giờ chạy blocking I/O trên commonPool; tạo executor riêng (có hàng đợi giới hạn, đặt tên thread) và truyền vào các hàm *Async. Đây là lỗi production rất phổ biến khi dùng CompletableFuture.`
},
{
  id: 'qz-jvm-078', topic: 'jvm', level: 'senior',
  q: `Service heap 4GB. GC log cho thấy GC chạy gần như liên tục, mỗi lần chỉ thu hồi vài MB, rồi ứng dụng ném {{java.lang.OutOfMemoryError: GC overhead limit exceeded}} (không phải "Java heap space"). Vì sao JVM ném lỗi này và xử lý thế nào?`,
  options: [
    `JVM không cấp phát được object nên ném "Java heap space"; hai lỗi là một, chỉ khác cách viết`,
    `Metaspace đầy; cần tăng {{-XX:MaxMetaspaceSize}}`,
    `JVM dành hơn 98% thời gian chạy GC nhưng mỗi lần thu hồi dưới 2% heap; đây là cơ chế fail-fast để tránh đốt CPU vô ích, thường do memory leak hoặc heap quá nhỏ — cần histogram/heap dump tìm gốc, không chỉ tăng {{-Xmx}}`,
    `JIT biên dịch quá nhiều làm đầy code cache; tắt tiered compilation là hết`
  ],
  answer: 2,
  explain: `**Đáp án đúng: GC overhead limit exceeded — GC chạy quá nhiều mà thu hồi quá ít.**

### Vì sao đúng
- Khi JVM dành **hơn 98% thời gian** cho GC và mỗi lần chỉ giải phóng **dưới 2%** heap (ngưỡng chỉnh bằng {{-XX:GCTimeLimit}} và {{-XX:GCHeapFreeLimit}}), nó ném {{OutOfMemoryError: GC overhead limit exceeded}}. Đây là **fail-fast**: thà báo lỗi còn hơn để ứng dụng treo gần như 100% CPU trong GC mà vẫn không đủ bộ nhớ.
- Bản chất gần với "Java heap space" (thiếu bộ nhớ heap) nhưng **thời điểm ném khác**: heap space ném khi **không cấp phát được** một object; overhead limit ném khi GC **chạy liên tục nhưng vô ích**. Cả hai thường cùng gốc: **memory leak** (object bị giữ) hoặc heap thực sự quá nhỏ.
- Sửa đúng: {{jcmd <pid> GC.class_histogram}} 2 lần so sánh, heap dump + MAT tìm Path to GC Roots, sửa leak (cache không giới hạn, listener/static giữ object). Tăng {{-Xmx}} chỉ trì hoãn nếu là leak.

### Vì sao các phương án còn lại sai
- **0**: hai lỗi khác nhau về thời điểm và thông điệp; "Java heap space" không nói gì về tỷ lệ thời gian GC.
- **1**: Metaspace là vùng native chứa metadata class, không liên quan GC overhead trên heap.
- **3**: code cache đầy gây "CodeCache full" và JIT dừng compile, không phải GC overhead.

> Senior tip: có thể tắt bằng {{-XX:-UseGCOverheadLimit}} nhưng chỉ đổi sang "Java heap space" muộn hơn; bản chất vẫn là thiếu bộ nhớ. Luôn bật {{-XX:+HeapDumpOnOutOfMemoryError}} để có bằng chứng khi sự cố xảy ra.`
},
{
  id: 'qz-jvm-079', topic: 'jvm', level: 'lead', multi: true,
  q: `Về các loại OutOfMemoryError ít gặp, phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    `"Compressed class space" được ném khi vùng nhớ đặc biệt chứa con trỏ tới class ({{-XX:CompressedClassSpaceSize}}, mặc định 1GB) đầy, dù Metaspace tổng vẫn còn chỗ — tăng CompressedClassSpaceSize hoặc giảm số class`,
    `"Compressed class space" nằm trong heap Java, nên tăng {{-Xmx}} là hết`,
    `"Requested array size exceeds VM limit" luôn do heap quá nhỏ, tăng {{-Xmx}} sẽ hết`,
    `"Requested array size exceeds VM limit" nghĩa là mảng yêu cầu vượt giới hạn kích thước JVM cho phép (xấp xỉ Integer.MAX_VALUE phần tử), không phải do hết heap`,
    `Cả hai lỗi trên chỉ xuất hiện khi dùng Serial GC`
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: Compressed class space và Requested array size exceeds VM limit.**

### Vì sao đúng
- **Compressed class space**: khi bật compressed class pointers (mặc định), HotSpot dành một vùng native riêng (mặc định 1GB, chỉnh bằng {{-XX:CompressedClassSpaceSize}}) để lưu con trỏ 4 byte tới metadata class. Vùng này có thể đầy **trước** khi Metaspace tổng đầy → {{OutOfMemoryError: Compressed class space}}. Xử lý: tăng CompressedClassSpaceSize (đổi lại tốn vùng native), hoặc giảm số class đã nạp (thường do ClassLoader leak).
- **Requested array size exceeds VM limit**: JVM giới hạn kích thước một mảng (khoảng Integer.MAX_VALUE - vài phần tử); yêu cầu mảng lớn hơn → ném lỗi này ngay, **không phải** vì heap hết chỗ. Đây là lỗi logic/dữ liệu, không phải thiếu bộ nhớ.

### Vì sao các phương án còn lại sai
- **1**: Compressed class space là vùng native tách khỏi heap; tăng {{-Xmx}} không giúp.
- **2**: Requested array size do vượt giới hạn kích thước mảng, không phải heap nhỏ.
- **4**: Hai lỗi này độc lập với thuật toán GC, không riêng Serial GC.

> Senior tip: đừng nhầm "Compressed class space" với "compressed oops": class space phụ thuộc số class/Metaspace, còn compressed oops phụ thuộc kích thước heap (ngưỡng ~32GB). Khi gặp "Compressed class space", kiểm tra {{-XX:CompressedClassSpaceSize}} và số class bằng {{jcmd <pid> VM.metaspace}}.`
},
{
  id: 'qz-jvm-080', topic: 'jvm', level: 'senior',
  q: `Pod Kubernetes đặt memory limit 4Gi nhưng **không** đặt CPU limit; node có 64 core. JVM (JDK 17) thấy bao nhiêu processor và điều gì xảy ra?`,
  options: [
    `JVM luôn thấy đúng 1 processor vì ở trong container, nên chỉ tạo 1 thread GC`,
    `Không có CPU quota nên JVM thấy cả 64 core của node: tạo rất nhiều thread GC/JIT và ForkJoinPool.commonPool lớn, tốn RAM/CPU và gây tranh chấp; nên đặt CPU limit hoặc {{-XX:ActiveProcessorCount}}`,
    `JVM đọc memory limit 4Gi rồi suy ra 4 processor`,
    `JVM không khởi động được nếu thiếu CPU limit`
  ],
  answer: 1,
  explain: `**Đáp án đúng: không có CPU quota → JVM thấy 64 core → quá nhiều thread.**

### Vì sao đúng
- Từ JDK 8u191/10, JVM container-aware: {{Runtime.availableProcessors()}} đọc **CPU quota** (cfs_quota/cfs_period) và **memory limit** từ cgroup. Nếu **chỉ** đặt memory limit mà **không** đặt CPU limit, JVM thấy toàn bộ core của node (64).
- {{availableProcessors()}} quyết định kích thước mặc định của nhiều thứ: số thread GC ({{ParallelGCThreads}}/{{ConcGCThreads}}), số thread JIT compiler, và {{ForkJoinPool.commonPool()}} parallelism (≈ core − 1). 64 core → hàng chục thread GC cộng pool lớn → tốn thêm native memory (mỗi thread có stack riêng), CPU bận context-switch, và container dễ bị throttle.
- Sửa: đặt {{resources.limits.cpu}} (ví dụ 2000m) để JVM thấy 2, hoặc ép {{-XX:ActiveProcessorCount=2}}. Lưu ý CPU limit dạng phân số (ví dụ 500m) làm {{availableProcessors()}} làm tròn lên 1.

### Vì sao các phương án còn lại sai
- **0**: JVM không "luôn thấy 1"; nó thấy theo cgroup, và không có CPU limit thì thấy hết node.
- **2**: số processor không suy ra từ memory limit; CPU và memory là hai cgroup độc lập.
- **3**: thiếu CPU limit không chặn JVM khởi động.

> Senior tip: trong Kubernetes luôn đặt cả requests/limits cho CPU và memory. Nếu buộc chạy không có CPU limit, dùng {{-XX:ActiveProcessorCount}} để tránh JVM tạo hàng chục GC thread. Kiểm tra bằng {{jcmd <pid> VM.flags}} (ParallelGCThreads, ConcGCThreads) và {{Runtime.availableProcessors()}}.`
},
{
  id: 'qz-jvm-081', topic: 'jvm', level: 'senior',
  q: `Service dùng {{ServiceLoader}} để nạp plugin qua interface {{PaymentPlugin}}. Chạy trong Spring Boot fat jar lồng nhau (loader phân cấp) thì {{ServiceLoader.load(PaymentPlugin.class)}} trả về rỗng, dù file {{META-INF/services}} có đúng. Nguyên nhân và cách sửa?`,
  options: [
    `ServiceLoader không đọc được META-INF/services trong jar lồng; phải giải nén jar ra`,
    `ServiceLoader cần file cấu hình tên PaymentPlugin.class thay vì tên interface`,
    `ServiceLoader chỉ chạy trên Java 8; cần nâng JDK`,
    `ServiceLoader.load(Class) mặc định dùng {{Thread.currentThread().getContextClassLoader()}} (TCCL), mà TCCL trong môi trường loader phân cấp có thể không "thấy" classpath chứa plugin; sửa bằng {{ServiceLoader.load(PaymentPlugin.class, PaymentPlugin.class.getClassLoader())}} hoặc đặt đúng TCCL`
  ],
  answer: 3,
  explain: `**Đáp án đúng: ServiceLoader dùng context classloader (TCCL), không phải loader của class gọi.**

### Vì sao đúng
- {{ServiceLoader.load(X.class)}} một tham số dùng **thread context classloader** (TCCL) — classloader gắn với thread hiện tại, do container/framework đặt. Trong ứng dụng phẳng (flat classpath) TCCL trùng app loader nên chạy được. Trong môi trường phân cấp (app server, fat jar lồng, OSGi, Spring Boot LaunchedURLClassLoader), TCCL trỏ tới loader **cha** không chứa {{META-INF/services}} của plugin → không tìm thấy.
- Cơ chế: ServiceLoader duyệt {{ClassLoader.getResources("META-INF/services/...")}} trên TCCL; nếu TCCL không thấy resource thì trả rỗng, dù class {{PaymentPlugin}} được nạp bởi một loader khác thấy plugin.
- Sửa: truyền tường minh loader chứa plugin: {{ServiceLoader.load(PaymentPlugin.class, PaymentPlugin.class.getClassLoader())}}, hoặc gán TCCL trước khi gọi bằng {{Thread.currentThread().setContextClassLoader(pluginLoader)}}.

### Vì sao các phương án còn lại sai
- **0**: ServiceLoader đọc được jar lồng nếu dùng đúng loader (Spring Boot hỗ trợ); vấn đề là chọn loader, không phải giải nén.
- **1**: tên file phải là **tên đầy đủ của interface** (ví dụ {{com.app.PaymentPlugin}}), không phải {{PaymentPlugin.class}}; nhưng đề đã nói file "có đúng" nên đây không phải nguyên nhân.
- **2**: ServiceLoader có từ Java 6, chạy tốt trên JDK 17.

> Senior tip: quy tắc khi dùng ServiceLoader/SPI trong môi trường phân cấp: cân nhắc truyền classloader tường minh thay vì dựa vào TCCL. Đây là lỗi kinh điển "chạy local được, lên container/framework lỗi", giống với JDBC {{DriverManager}} và JNDI.`
},
{
  id: 'qz-jvm-082', topic: 'jvm', level: 'lead', multi: true,
  q: `Phân biệt {{ClassNotFoundException}} và {{NoClassDefFoundError}}. Phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    `Hai lỗi giống hệt nhau, chỉ khác tên gọi giữa các phiên bản JDK`,
    `ClassNotFoundException là checked exception, ném bởi API nạp class tường minh ({{Class.forName}}, {{ClassLoader.loadClass}}) khi không tìm thấy class`,
    `ClassNotFoundException là Error không checked, phải dùng catch (Error)`,
    `NoClassDefFoundError là Error (không checked), ném bởi JVM khi class có mặt lúc biên dịch nhưng thiếu lúc chạy, hoặc class đã khởi tạo thất bại ở lần trước (erroneous)`
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: ClassNotFoundException (checked, nạp tường minh) và NoClassDefFoundError (Error, linkage).**

### Vì sao đúng
- **ClassNotFoundException**: checked exception, ném khi bạn **chủ động** nạp class bằng {{Class.forName("...")}} hoặc {{ClassLoader.loadClass}} và không tìm thấy. Là checked nên compiler buộc bạn catch hoặc khai báo throws.
- **NoClassDefFoundError**: là **Error** (con của {{LinkageError}}), không checked. Ném bởi JVM ở pha **linking** khi một class từng có lúc biên dịch nhưng **không tìm thấy lúc chạy** (thiếu jar trên classpath), hoặc khi class đó **đã khởi tạo thất bại trước đó** (trạng thái erroneous → lần sau ném NoClassDefFoundError, thường mất cause gốc).
- Hệ quả: "thư viện có lúc build nhưng thiếu lúc chạy" → NoClassDefFoundError; "quên thêm jar" → có thể là ClassNotFoundException (nếu nạp tường minh) hoặc NoClassDefFoundError (nếu JVM tự nạp).

### Vì sao các phương án còn lại sai
- **0**: khác hẳn nhau: một là checked exception, một là Error; cơ chế ném cũng khác.
- **2**: ClassNotFoundException là checked Exception, không phải Error.

> Senior tip: khi thấy NoClassDefFoundError "Could not initialize class X", cause gốc là lần khởi tạo đầu thất bại (ExceptionInInitializerError) — hãy tìm log đầu tiên. Khi thấy NoClassDefFoundError thuần (không có "could not initialize"), thường là thiếu dependency lúc runtime; đối chiếu classpath giữa môi trường build và chạy.`
},
{
  id: 'qz-jvm-083', topic: 'jvm', level: 'senior',
  q: `GC log (G1, heap 8GB) cho thấy sau mỗi Young GC, old gen tăng đều, và nhiều object chỉ sống vài giây đã bị đẩy lên old; Full GC xuất hiện sớm. Nguyên nhân khả dĩ nhất?`,
  options: [
    `Survivor space quá nhỏ so với lượng object sống sót: JVM "dynamic aging" đẩy object lên old trước khi đủ tuổi (premature promotion), làm old gen đầy nhanh; tăng {{-XX:SurvivorRatio}} / {{-XX:MaxTenuringThreshold}}, nhưng nếu live set thật sự lớn thì cần thêm heap`,
    `Metaspace đầy; tăng {{-XX:MaxMetaspaceSize}}`,
    `JIT deoptimize liên tục; tắt tiered compilation`,
    `Direct buffer leak; giảm {{-XX:MaxDirectMemorySize}}`
  ],
  answer: 0,
  explain: `**Đáp án đúng: premature promotion do survivor quá nhỏ.**

### Vì sao đúng
- G1 (và GC thế hệ nói chung) có young gen = Eden + 2 Survivor. Object sống sót qua vài lần Young GC được đếm **tuổi (age)**; khi đủ {{-XX:MaxTenuringThreshold}} (mặc định 15) thì promote lên old.
- Nếu **survivor quá nhỏ**, object sống sót không vừa → JVM dùng **dynamic aging**: tự tăng ngưỡng tuổi để promote sớm, hoặc promote thẳng khi survivor tràn. Hậu quả: object còn sống ngắn hạn bị đẩy lên old, old gen đầy nhanh, Mixed/Full GC dày.
- Sửa: tăng không gian survivor (giảm {{-XX:SurvivorRatio}}, ví dụ từ mặc định 8 xuống 4–6) hoặc tăng MaxTenuringThreshold; nhưng nếu **live set thật sự lớn** (object sống lâu nhiều) thì đó là bản chất tải → cần thêm heap hoặc đổi GC (ZGC), không phải chỉnh survivor.

### Vì sao các phương án còn lại sai
- **1**: Metaspace là metadata class, không liên quan promotion object trên heap.
- **2**: deopt gây giật tạm thời, không đẩy object lên old.
- **3**: direct buffer nằm ngoài heap, không ảnh hưởng old gen.

> Senior tip: đọc "đường đáy răng cưa" của old gen: nếu old gen sau GC tăng đều theo thời gian → leak hoặc live set lớn; nếu dao động quanh một mức → promotion bình thường. Đừng vội tăng MaxTenuringThreshold khi chưa loại trừ leak.`
},
{
  id: 'qz-jvm-084', topic: 'jvm', level: 'senior',
  q: `GC log (G1) có dòng "to-space exhausted" / "Evacuation Failure" ngay trước một "Pause Full". Điều gì đang xảy ra và ưu tiên xử lý?`,
  options: [
    `G1 hết Metaspace; tăng {{-XX:MaxMetaspaceSize}}`,
    `Young GC bình thường, Full GC là dọn rác định kỳ`,
    `Khi evacuate (copy object sống) G1 không còn region trống để dời tới → evacuation thất bại → fallback Full GC; thường do heap quá đầy, concurrent marking khởi động quá muộn (IHOP cao) hoặc nhiều humongous; hạ {{-XX:InitiatingHeapOccupancyPercent}}, tăng heap, giảm allocation`,
    `JIT không inline được; tăng ngưỡng inline`
  ],
  answer: 2,
  explain: `**Đáp án đúng: to-space exhausted — hết region trống khi evacuate.**

### Vì sao đúng
- G1 thu gom bằng cách **copy object sống** từ region nguồn sang region đích trống (evacuation). Nếu không còn region trống đủ chỗ (heap gần đầy, hoặc marking bắt đầu muộn nên old gen đầy rác chưa kịp dọn), G1 không hoàn tất evacuation → log "to-space exhausted" / "Evacuation Failure" → **Full GC** (dọn toàn bộ, STW lâu) như một fallback.
- Nguyên nhân gốc hay gặp: (a) live set gần chạm heap; (b) {{-XX:InitiatingHeapOccupancyPercent}} (IHOP, mặc định 45) quá cao → concurrent marking khởi động khi heap đã quá đầy; (c) nhiều humongous object chiếm region liên tiếp.
- Sửa: hạ IHOP (ví dụ 30–35) để marking sớm hơn, tăng heap, giảm allocation/humongous; nếu là leak thì phải fix gốc.

### Vì sao các phương án còn lại sai
- **0**: "to-space exhausted" là hết region heap, không phải Metaspace.
- **1**: evacuation failure cộng Full GC là tín hiệu xấu, không phải định kỳ.
- **3**: inline không liên quan evacuation.

> Senior tip: "to-space exhausted" là một trong các nguyên nhân Full GC của G1 (cùng với IHOP quá cao và humongous allocation). Bật {{-Xlog:gc*}} để thấy chi tiết. ZGC ít gặp vấn đề này vì không copy theo kiểu region-evacuate trong STW.`
},
{
  id: 'qz-jvm-085', topic: 'jvm', level: 'mid',
  q: `Bạn đặt {{-Xmx2g}} trong biến môi trường nhưng actuator cho thấy heap max khác. Muốn biết **flag thực tế** JVM đang dùng, lệnh {{jcmd}} nào?`,
  options: [
    `{{jcmd <pid> GC.heap_dump}} — ghi heap ra file rồi đọc`,
    `{{jcmd <pid> VM.flags}} (flag JVM thực sự dùng sau khi ergonomics tính toán) và {{jcmd <pid> VM.command_line}} (dòng lệnh đầy đủ gồm cả option do biến môi trường chèn) để đối chiếu`,
    `{{jcmd <pid> GC.class_histogram}} — liệt kê class theo số instance`,
    `{{jcmd <pid> Thread.print}} — in thread dump`
  ],
  answer: 1,
  explain: `**Đáp án đúng: VM.flags và VM.command_line.**

### Vì sao đúng
- {{jcmd <pid> VM.flags}} in **toàn bộ flag JVM đang thực sự dùng** sau khi ergonomics tính toán ({{MaxHeapSize}}, {{UseG1GC}}, {{MaxRAMPercentage}}...), kể cả flag bạn không đặt tường minh. Đây là cách nhanh nhất để biết {{-Xmx2g}} có được áp dụng không.
- {{jcmd <pid> VM.command_line}} in **dòng lệnh khởi động đầy đủ** (kể cả option do {{JAVA_TOOL_OPTIONS}} / {{JDK_JAVA_OPTIONS}} / {{_JAVA_OPTIONS}} chèn vào) — giúp thấy biến môi trường nào đã nạp và thứ tự ghi đè.
- Thứ tự: các option từ {{_JAVA_OPTIONS}}, {{JAVA_TOOL_OPTIONS}} và {{JDK_JAVA_OPTIONS}} được chèn vào trước các option trên dòng lệnh; option trên dòng lệnh (đặt sau cùng) thường ghi đè. Vì vậy "đặt trong env" không phải lúc nào cũng hiệu lực — phải xem {{VM.command_line}}/{{VM.flags}}.

### Vì sao các phương án còn lại sai
- **0**: heap_dump chỉ chụp object, không cho biết flag.
- **2**: class_histogram liệt kê class, không phải flag.
- **3**: Thread.print in thread, không phải flag.

> Senior tip: thói quen tốt: sau mỗi deploy chạy {{jcmd <pid> VM.flags}} để xác nhận đúng heap/GC/RAMPercentage; kết hợp {{VM.command_line}} để debug "sao env không có tác dụng". Đây là bước kiểm tra nhanh khi hành vi JVM không như cấu hình mong đợi.`
},
{
  id: 'qz-jvm-086', topic: 'jvm', level: 'senior', multi: true,
  q: `Về tiered compilation của HotSpot (JDK 17), phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    `Có 5 mức (0–4): interpreter (0), C1 không profiling (1), C1 profiling hạn chế (2), C1 profiling đầy đủ (3), C2 tối ưu sâu (4)`,
    `Chỉ có 2 mức: interpreter và C2; C1 không tồn tại`,
    `Mặc định bật tiered (mục tiêu mức 4); method nóng tăng dần mức, C2 dùng profile từ C1 để tối ưu (inline, escape analysis...)`,
    `C2 chạy trước C1 để tối ưu sớm ngay khi khởi động`,
    `-XX:TieredStopAtLevel=0 nghĩa là dừng ở C1 không profiling`
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: 5 mức 0–4 và tiered mặc định đi tới C2.**

### Vì sao đúng
- 5 mức: 0 = interpreter; 1 = C1 không profiling (cho method trivial, chạy nhanh); 2 = C1 + profiling hạn chế (đếm invocation/backedge); 3 = C1 + profiling đầy đủ; 4 = C2 tối ưu sâu dựa trên profile.
- Mặc định **tiered** (mục tiêu mức 4): method bắt đầu ở 0, lên 1/2/3 khi đủ nóng, cuối cùng C2 (mức 4) biên dịch tối ưu (inlining, escape analysis, loop opts). Profile từ C1/C2 giúp C2 quyết định inline tốt.
- Có thể giới hạn: {{-XX:TieredStopAtLevel=N}} (N=0 chỉ interpreter; N=1 dừng ở C1 không profiling; mặc định 4). {{-Xint}} tắt JIT hoàn toàn (chỉ interpreter).

### Vì sao các phương án còn lại sai
- **1**: có C1 (mức 1–3) và C2 (mức 4), không chỉ 2 mức.
- **3**: C2 chạy **sau** khi method đủ nóng và có profile, không chạy trước.
- **4**: {{TieredStopAtLevel=0}} nghĩa là **chỉ interpreter** (không C1); "C1 không profiling" là mức 1.

> Senior tip: hiểu tiered giúp đọc log {{-XX:+PrintCompilation}} (mức 0–4) và giải thích warm-up: mức thấp chạy chậm những phút đầu. Khi cần startup nhanh có thể cân nhắc CDS/AppCDS, CRaC, hoặc GraalVM native image (đánh đổi peak throughput).`
},
{
  id: 'qz-jvm-087', topic: 'jvm', level: 'senior',
  q: `Epsilon GC (Epsilon Garbage Collector) **không** thu gom rác. Khi nào dùng nó **hợp lý**?`,
  options: [
    `Cho service web chạy 24/7 nhiều năm`,
    `Cho ứng dụng tạo rất nhiều object tạm mỗi request`,
    `Để thay thế G1 khi heap hay đầy`,
    `Cho chương trình cực ngắn hạn (serverless function thoát trước khi cần GC) hoặc đo hiệu năng allocation thuần (loại bỏ nhiễu do GC); không phù hợp service chạy lâu vì heap sẽ đầy và ném OutOfMemoryError`
  ],
  answer: 3,
  explain: `**Đáp án đúng: job cực ngắn hoặc đo allocation; không cho service chạy lâu.**

### Vì sao đúng
- Epsilon (JEP 318, thử nghiệm từ JDK 11) **chỉ cấp phát, không bao giờ thu hồi**. Vì không tốn CPU cho GC, nó cho throughput tối đa trong các trường hợp heap không kịp đầy.
- Dùng hợp lý: (a) chương trình rất ngắn (CLI, serverless function xử lý xong thoát ngay) mà tổng allocation nhỏ hơn heap; (b) **đo hiệu năng allocation** — loại bỏ hoàn toàn chi phí và nhiễu của GC để đo code tạo bao nhiêu object; (c) thử nghiệm/so sánh.
- Không hợp lý: service chạy lâu — heap đầy dần, không ai dọn → {{OutOfMemoryError: Java heap space}} nhanh chóng.

### Vì sao các phương án còn lại sai
- **0**: service 24/7 sẽ tràn heap vì không GC.
- **1**: nhiều object tạm làm heap đầy cực nhanh.
- **2**: heap hay đầy là do leak/thiếu bộ nhớ; Epsilon làm tệ hơn vì không dọn gì.

> Senior tip: Epsilon là công cụ chẩn đoán/đo lường, không phải GC production. Muốn đo allocation rate thực tế, kết hợp Epsilon với JFR hoặc async-profiler {{-e alloc}}. Còn service thật luôn dùng G1/ZGC/Parallel.`
},
{
  id: 'qz-core-095', topic: 'core', level: 'senior',
  q: `Bạn dùng {{HashMap<CacheKey, String>}} lưu cache, với CacheKey override equals/hashCode dựa trên field id kiểu int. Sau khi put, code khác vô tình sửa key.id = 999. Lúc sau map.get(key) trả về gì?`,
  options: [
    `Trả về value cũ vì HashMap dùng equals để tìm, và equals vẫn so sánh id (đã đổi) — key vẫn khớp`,
    `Trả về null vì hashCode của key đã thay đổi, map tìm sai bucket, coi như key không tồn tại`,
    `Ném IllegalStateException vì phát hiện key bị mutate sau khi put`,
    `Trả về value cũ vì HashMap lưu cả key object gốc, mutation không ảnh hưởng bucket`
  ],
  answer: 1,
  explain: `**Đáp án đúng: trả về null vì hashCode thay đổi dẫn đến tìm sai bucket.**

### Vì sao đúng
- HashMap lưu entry theo **bucket** xác định bằng hashCode(). Khi put(key, value), key được đặt vào bucket hashCode(key) & (n-1).
- Sau khi put, code sửa key.id = 999 → hashCode() thay đổi (vì override dùng id). Lúc get(key), map tính hashCode **mới** và tìm ở bucket **mới** → không tìm thấy entry cũ (vẫn ở bucket cũ) → trả null.
- equals không bao giờ được gọi vì bucket sai; entry "mất" trong map (memory leak dạng logic).

### Vì sao các phương án sai
- **Trả về value cũ vì equals vẫn khớp**: get chỉ gọi equals **trong bucket đúng**; bucket sai thì không duyệt equals.
- **Ném IllegalStateException**: HashMap **không kiểm tra** mutation key; đây là lỗi "lặng lẽ" rất hay gặp trên production.
- **Lưu key gốc không ảnh hưởng bucket**: bucket tính từ hashCode lúc put; mutation thay đổi hashCode nên get tìm sai chỗ.

> Senior tip: **key của HashMap/HashSet phải bất biến**. Dùng record, final field, hoặc defensive copy. Nếu bắt buộc mutable key, đừng sửa field tham gia equals/hashCode sau khi put; hoặc xoá rồi put lại. Bug này thường biểu hiện là "cache miss rate cao" hoặc "duplicate key trong map".`
},
{
  id: 'qz-core-096', topic: 'core', level: 'senior',
  q: `Service parse file CSV 100MB, mỗi dòng tạo String bằng substring. Heap dump cho thấy hàng triệu String cùng nội dung nhưng **khác object** (không cùng tham chiếu). Nguyên nhân và cách khắc phục?`,
  options: [
    `substring() (JDK 7+) **copy** mảng char nên tạo object mới; dùng String.intern() để đưa vào pool`,
    `substring() (JDK 7+) **share** mảng char nên không tạo object mới; heap dump sai`,
    `CSV parser dùng new String(bytes) tạo object mới; dùng String.valueOf(bytes) để tái dụng`,
    `String pool tự động intern mọi literal; file CSV đọc từ disk không phải literal nên không intern`
  ],
  answer: 0,
  explain: `**Đáp án đúng: substring() JDK 7+ copy mảng char; dùng intern() để gom chung.**

### Vì sao đúng
- Từ **JDK 7u6**, String.substring **không còn share** mảng char[]/byte[] (compact strings) mà **copy** đúng range. Mục đích: tránh memory leak khi substring nhỏ giữ mảng lớn (ví dụ substring 10 char của file 100MB).
- Do đó line.substring(0, 10) tạo **object String mới** mỗi lần, dù nội dung giống nhau → heap dump thấy hàng triệu object khác nhau.
- Sửa: gọi .intern() trên substring để đưa vào **string pool** (tốn CPU, cần -XX:StringTableSize đủ lớn), hoặc dùng {{Map<String, String>}} cache thủ công, hoặc parse trực tiếp vào kiểu dữ liệu (int, enum) thay vì giữ String.

### Vì sao các phương án sai
- **substring share mảng**: đó là hành vi JDK 6/7u6 trở về trước; JDK 8+ đều copy.
- **new String(bytes)**: đúng là tạo mới, nhưng substring cũng tạo mới; giải pháp không phải valueOf.
- **Pool chỉ intern literal**: pool cũng chứa kết quả intern() runtime; không tự động intern dữ liệu đọc từ file.

> Senior tip: intern() có chi phí (khóa pool, resize StringTable). Với dữ liệu lặp nhiều (mã quốc gia, trạng thái), cân nhắc enum hoặc Map cache. Nếu dùng intern, set -XX:StringTableSize=1000003 (số nguyên tố) để giảm xung đột. JFR event jdk.StringIntern giúp đo intern rate.`
},
{
  id: 'qz-core-097', topic: 'core', level: 'senior', multi: true,
  q: `Về autoboxing/unboxing và cache Integer/Long, phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    `Integer cache mặc định -128..127 (có thể mở rộng bằng {{-XX:AutoBoxCacheMax=<size>}}); Long cache cũng -128..127 trên HotSpot (từ JDK 8), nhưng spec không bảo đảm và không có flag mở rộng`,
    `Integer a = 200; Integer b = 200; a == b luôn false vì ngoài cache`,
    `Long c = 100L; Long d = 100L; c == d có thể true hoặc false tuỳ JVM implementation (Long cache không bắt buộc spec)`,
    `Unboxing Integer null thành int ném NullPointerException; đây là lỗi compile-time`
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: cache Long mặc định -128..127 và có thể mở rộng bằng flag; Long == Long hành vi tuỳ implementation.**

### Vì sao đúng
- **Integer cache**: spec **không yêu cầu** cache, nhưng **tất cả JDK phổ biến** (HotSpot, OpenJ9, GraalVM) cache -128..127. Mở rộng bằng -XX:AutoBoxCacheMax=2000 (chỉ áp dụng Integer, **không** áp dụng Long).
- **Long cache**: HotSpot **cũng cache -128..127** cho Long (từ JDK 8), nhưng **không có flag mở rộng** và **spec không bảo đảm**. Do đó Long a = 100L; Long b = 100L; a == b có thể true (HotSpot) nhưng false trên JVM khác → **không bao giờ phụ thuộc**.
- **Unboxing null**: Integer i = null; int x = i; ném NullPointerException **tại runtime** (không phải compile-time). Compiler cho phép vì kiểu Integer và int tương thích qua unboxing.

### Vì sao các phương án sai
- **a==b luôn false cho 200**: đúng trên HotSpot (ngoài cache) nhưng **không đảm bảo** bởi spec; một JVM có thể cache rộng hơn.
- **Long cache có flag mở rộng**: flag AutoBoxCacheMax chỉ dành cho **Integer**, không có cho Long.
- **Unboxing null là lỗi compile**: compiler **không** bắt lỗi này; nó sinh bytecode invokevirtual intValue() trên null → NPE runtime.

> Senior tip: **không bao giờ dùng == cho Integer/Long**. Dùng equals hoặc unbox ra primitive (intValue()) rồi so sánh. Trong hot path (vòng lặp triệu lần), tránh autoboxing: dùng primitive array, IntSummaryStatistics, hoặc primitive collections (Eclipse Collections, fastutil).`
},
{
  id: 'qz-core-098', topic: 'core', level: 'senior',
  q: `try-with-resources khai báo 2 resource: try (A a = new A(); B b = new B()) { throw new RuntimeException("task fail"); }. A.close() ném IOException("close A fail"). Exception cuối cùng ném ra ngoài là gì?`,
  options: [
    `RuntimeException("task fail") — close exception bị bỏ qua`,
    `IOException("close A fail") — close exception ghi đè exception gốc`,
    `RuntimeException("task fail") có getSuppressed() chứa IOException("close A fail")`,
    `IOException("close A fail") có getSuppressed() chứa RuntimeException("task fail")`
  ],
  answer: 2,
  explain: `**Đáp án đúng: exception gốc (task fail) ném ra, close exception vào suppressed.**

### Vì sao đúng
- Try-with-resources **đảm bảo close** mọi resource theo thứ tự **ngược** khai báo (B.close() trước, rồi A.close()).
- Nếu body ném exception (RuntimeException), và **close cũng ném**, thì exception gốc được **giữ làm exception chính**, exception từ close được gắn vào bằng addSuppressed.
- Kết quả: caller bắt được RuntimeException("task fail"), gọi e.getSuppressed() thấy IOException("close A fail").
- Nếu **body không ném** nhưng close ném → exception close thành exception chính.

### Vì sao các phương án sai
- **Close exception bị bỏ qua**: ngược lại, nó được bảo toàn trong suppressed.
- **Close exception ghi đè**: chỉ xảy ra khi body **không** ném exception.
- **IOException là chính, RuntimeException suppressed**: ngược thứ tự; exception body luôn ưu tiên.

> Senior tip: luôn log e.getSuppressed() khi bắt exception từ try-with-resources; nhiều bug mất nguyên nhân gốc vì chỉ log e.getMessage(). Nếu close có thể ném (IO, DB), cân nhắc try-catch bên trong close hoặc dùng Cleaner/AutoCloseable wrapper an toàn.`
},
{
  id: 'qz-core-099', topic: 'core', level: 'senior',
  q: `Method generic sau gây **heap pollution** khi gọi từ code legacy (raw type). Cách sửa an toàn nhất? 
~~~java
static <T> void addAll(List<T> list, T... items) {
    for (T t : items) list.add(t);
}
~~~`,
  options: [
    `Thêm @SuppressWarnings("unchecked") tại method để tắt cảnh báo`,
    `Thêm @SafeVarargs tại method (Java 7+) — cam kết không ghi vào mảng varargs theo kiểu không an toàn`,
    `Đổi signature thành List<T> list, List<T> items để tránh varargs`,
    `Ép kiểu (T[]) new Object[items.length] bên trong method`
  ],
  answer: 1,
  explain: `**Đáp án đúng: @SafeVarargs cam kết method không gây heap pollution.**

### Vì sao đúng
- Generic varargs (T...) compile thành Object[] (erasure). Nếu method **ghi** vào mảng này (ví dụ items[0] = ...), và caller truyền mảng cụ thể (String[]), lúc runtime ArrayStoreException hoặc **heap pollution** (mảng String[] chứa Integer) → ClassCastException xa sau ở chỗ đọc.
- @SafeVarargs (Java 7+) là annotation của **người viết method** khẳng định: "method này **không ghi** vào mảng varargs theo kiểu không an toàn". Compiler tin và **tắt cảnh báo** tại caller.
- Trong ví dụ addAll chỉ **đọc** items (duyệt for-each) → an toàn → dùng @SafeVarargs.

### Vì sao các phương án sai
- **@SuppressWarnings("unchecked")**: chỉ ẩn cảnh báo tại **định nghĩa method**, không bảo vệ caller; caller vẫn nhận warning "unsafe varargs".
- **Đổi thành List<T>**: thay đổi API, không cần thiết nếu chỉ đọc varargs.
- **Ép kiểu Object[]**: vẫn là Object[]; ghi vào vẫn gây pollution; không giải quyết bản chất.

> Senior tip: @SafeVarargs chỉ được dùng trên **final/static method** (không override) và **constructor**. Nếu method ghi vào varargs (items[i] = ...), **không được** dùng annotation này — sẽ che giấu bug thật. Xem Arrays.asList có annotation này vì chỉ đọc.`
},
{
  id: 'qz-core-100', topic: 'core', level: 'senior', multi: true,
  q: `Về final field và Java Memory Model (JMM), phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    `final field được JMM bảo đảm visibility an toàn (freeze action): constructor kết thúc → final field hiển thị đúng cho mọi thread đọc object đã publish đúng cách`,
    `final field không thể thay đổi giá trị sau constructor; reflection setAccessible(true) cũng không sửa được`,
    `final reference trỏ tới object mutable: field không đổi nhưng object bên trong có thể mutate; JMM không bảo vệ object con`,
    `Publisher không cần synchronized/volatile khi gán object có final field vào shared reference; final field tự tạo happens-before`
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: final field có freeze action (visibility an toàn); JMM không bảo vệ mutable object bên trong final reference.**

### Vì sao đúng
- **Final field semantics (JMM 17.5)**: Viết final field trong constructor → **freeze action** ở cuối constructor. Mọi thread nhìn thấy object **sau khi constructor xong** (publish đúng cách: volatile write, synchronized, final field của object khác, thread start) **đảm bảo thấy giá trị final field đúng**. Đây là cơ chế "safe publication" nhẹ.
- **Mutable object trong final reference**: final List<String> list = new ArrayList(); — field list không gán lại được, nhưng list.add("x") **mutate object con**. JMM **không** có freeze action cho nội dung object con; visibility của mutation phụ thuộc happens-before khác (volatile, synchronized...).
- **Reflection có thể sửa final**: Field.setAccessible(true); field.set(obj, newVal); **ghi đè** final field (trừ field primitive có giá trị constant-folded). Đây là "backdoor" dùng cho test/serialization, không phải thiết kế API.

### Vì sao các phương án sai
- **Reflection không sửa được**: sai; reflection phá vỡ final (trừ constant-folded primitive).
- **Không cần synchronized/volatile khi publish**: sai; **publisher** vẫn cần happens-before (volatile/synchronized/thread start) để **object reference** hiển thị cho consumer. Final field chỉ bảo vệ **nội dung field** sau khi object đã thấy được.

> Senior tip: dùng final field + **immutable object** (record, List.copyOf, Instant) thì publication an toàn chỉ cần gán vào volatile hoặc AtomicReference. Nếu object con mutable, hãy thêm happens-before cho việc mutate đó.`
},
{
  id: 'qz-core-101', topic: 'core', level: 'senior',
  q: `Method nhận List<Integer> và xoá phần tử chẵn. Caller truyền ArrayList và sau đó vẫn dùng list gốc. Code nào **không làm caller thấy side effect**?`,
  options: [
    `list.removeIf(n -> n % 2 == 0); // sửa trực tiếp trên list caller truyền vào`,
    `list = new ArrayList<>(list); list.removeIf(n -> n % 2 == 0); // reassign biến param`,
    `return list.stream().filter(n -> n % 2 != 0).collect(Collectors.toList()); // trả list mới`,
    `Collections.removeIf(list, n -> n % 2 == 0); // dùng utility method`
  ],
  answer: 2,
  explain: `**Đáp án đúng: stream filter collect trả list mới, không đụng list gốc.**

### Vì sao đúng
- Java **pass-by-value**: tham số list là bản copy **tham chiếu** trỏ cùng ArrayList với caller.
- **A) removeIf trên param**: sửa trực tiếp object dùng chung → caller thấy list đã xoá (side effect).
- **B) reassign param**: {{list = new ArrayList<>(list)}} tạo bản copy, {{removeIf}} chạy trên bản copy → **list gốc của caller không bị thay đổi** (không có side effect đối với caller). Nhưng method trả void, caller không nhận được danh sách đã lọc → không đáp ứng mục đích "xoá phần tử chẵn" của method.
- **C) stream filter collect**: tạo **pipeline mới**, không đụng list gốc, trả về **list mới** cho caller → đúng nhất.
- **D) Collections.removeIf**: không tồn tại method này (removeIf là method của Collection interface).

### Vì sao các phương án sai
- **A**: gây side effect mutation trên object dùng chung.
- **B**: reassign param không truyền list mới về cho caller; caller không có cách lấy kết quả.
- **D**: API không tồn tại.

> Senior tip: quy tắc thiết kế: **input collection chỉ đọc**, **output trả collection mới** (hoặc builder). Nên dùng List.copyOf ở đầu method nếu cần defensive copy. Tránh mutation param trong API public — là bug source hay gặp.`
},
{
  id: 'qz-core-102', topic: 'core', level: 'senior',
  q: `Record record Point(int x, int y) {} dùng làm key trong HashMap. Bạn thêm method distance() và override equals/hashCode tùy chỉnh (chỉ so x). Điều gì xảy ra?`,
  options: [
    `Record tự sinh equals/hashCode so tất cả component; override thủ công bị ignore`,
    `Override thủ công thắng; record trở thành class thường, mất ưu đãi (toString, component accessor...)`,
    `Compile error: record không cho phép override equals/hashCode`,
    `Override thủ công thắng; component accessor (x(), y()) và toString vẫn giữ nguyên`
  ],
  answer: 3,
  explain: `**Đáp án đúng: override thủ công thắng; accessor/toString vẫn giữ.**

### Vì sao đúng
- Record **cho phép override** equals, hashCode, toString. Nếu bạn override, bản override được dùng; bản tự sinh bị bỏ qua. Đây là thiết kế cho phép tùy chỉnh (ví dụ so sánh theo subset component).
- **Component accessor** (x(), y()) **không bị ảnh hưởng** — chúng luôn trả về component tương ứng, bất kể equals/hashCode thế nào.
- **toString** nếu không override thì vẫn dùng bản tự sinh (Point[x=1, y=2]); override thì dùng bản tùy chỉnh.
- **Canonical constructor** (compact constructor) vẫn chạy validation/normalization.

### Vì sao các phương án sai
- **Tự sinh không bị override**: ngược lại, override thủ công có độ ưu tiên cao hơn.
- **Mất ưu đãi thành class thường**: record vẫn là record; chỉ equals/hashCode/toString bị tùy chỉnh.
- **Compile error**: record **cho phép** override ba method này (JEP 395).

> Senior tip: override equals/hashCode trong record **cẩn thận**: vi phạm contract (chỉ so x mà hashCode dùng x) làm HashMap hoạt động sai. Nếu cần so sánh khác, cân nhắc dùng Comparator thay vì đổi equals. Ghi chú rõ trong Javadoc khi override.`
},
{
  id: 'qz-core-103', topic: 'core', level: 'senior', multi: true,
  q: `Method generic <T> void process(T... items) được gọi từ code legacy (raw type) không có type argument. Cảnh báo nào xuất hiện và nghĩa là gì? (Chọn 2)`,
  options: [
    `warning: [unchecked] Possible heap pollution from parameterized vararg type`,
    `warning: [unchecked] unchecked call to process(T...) as member of raw type`,
    `error: generic varargs không tương thích với raw type`,
    `Không có cảnh báo nào vì raw type bỏ qua generic`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: cả hai cảnh báo [unchecked] đều xuất hiện.**

### Vì sao đúng
- Khi gọi generic varargs method từ **raw type** (hoặc không có type argument), compiler phát hiện hai rủi ro **heap pollution**:
  1. Tại **call site**: RawClass.process("a", "b") → warning "unchecked call to process(T...) as a member of the raw type" — compiler không biết T là gì, mảng varargs tạo là Object[], ép thành T[] không an toàn.
  2. Tại **định nghĩa method**: javac báo "Possible heap pollution from parameterized vararg type" với method generic varargs không có @SafeVarargs (mảng varargs bị xóa kiểu ra Object[], có thể bị lưu trữ/truyền đi không an toàn) — xảy ra dù method chỉ đọc mảng.
- Tại **call site** dùng raw type: báo "unchecked call to process(T...) as a member of the raw type".
addAll chỉ đọc items nên semantic-an toàn, nhưng vẫn cần @SafeVarargs để tắt cả hai cảnh báo.

### Vì sao các phương án sai
- **Error**: chỉ là **warning** (unchecked), không phải error; code vẫn compile và chạy.
- **Không cảnh báo**: raw type **không** bỏ qua generic varargs warning; đây là nơi heap pollution dễ xảy ra nhất.

> Senior tip: không dùng raw type trong code mới. Nếu phải tương tác legacy, bọc trong method có @SafeVarargs (chỉ đọc) và @SuppressWarnings("unchecked") tại call site nhỏ nhất có thể. Migration: thêm type argument tường minh <String>process("a", "b").`
},
{
  id: 'qz-core-104', topic: 'core', level: 'senior',
  q: `Class Config có static final Map<String, String> DEFAULTS = Map.of("k", "v");. Code khác gọi Config.DEFAULTS.put("new", "val");. Điều gì xảy ra?`,
  options: [
    `Biên dịch lỗi: final field không thể gọi method mutation`,
    `Runtime ném UnsupportedOperationException vì Map.of trả về map bất biến`,
    `Thành công: final chỉ cấm gán lại reference, không cấm mutate object bên trong`,
    `Runtime ném IllegalAccessError vì final field private`
  ],
  answer: 1,
  explain: `**Đáp án đúng: ném UnsupportedOperationException vì Map.of trả về map bất biến.**

### Vì sao đúng
- Map.of/Map.ofEntries (Java 9+) trả về **map bất biến** (immutable map). Gọi put, remove, clear, putAll... ném UnsupportedOperationException.
- final trên field **chỉ cấm gán lại tham chiếu** (Config.DEFAULTS = ...), **không** cấm mutate object. Nếu DEFAULTS là new HashMap<>(...), put sẽ **thành công** và mutate map dùng chung → bug concurrency/share state.
- Sự nhầm lẫn thường gặp: nghĩ final làm object trở nên immutable → không hiểu.

### Vì sao các phương án sai
- **Biên dịch lỗi**: compiler cho phép gọi method trên final field; chỉ cấm assignment.
- **Thành công mutate**: đúng nếu map là HashMap, nhưng Map.of trả về map bất biến → ném exception.
- **IllegalAccessError**: field public static final truy cập được bình thường; không liên quan access.

> Senior tip: **final ≠ immutable**. Dùng Map.of/List.of/Set.of/List.copyOf để có immutable thật. Với config static, Map.of là lựa chọn tốt (thread-safe, không side effect). Nếu cần mutable, đừng dùng final field public; dùng Collections.unmodifiableMap wrapper hoặc defensive copy getter.`
},
// ===================== kotlin (T3427, vòng 8) =====================
{
  id: 'qz-kotlin-071', topic: 'kotlin', level: 'senior',
  q: `Một API nhận {{userId}} có thể null từ request. Code xử lý ở ranh giới (boundary) như sau:
~~~kotlin
fun xuLy(userId: String?) {
    val id = requireNotNull(userId) { "userId bắt buộc" }
    println(id.length)
}
fun main() { xuLy(null) }
~~~
Điều gì xảy ra khi chạy?`,
  options: [
    `Ném NullPointerException, giống hệt toán tử {{!!}} vì cả hai đều ép kiểu null thành không null`,
    `Ném IllegalArgumentException với thông báo "userId bắt buộc" ngay tại {{requireNotNull}}, chương trình dừng trước dòng {{println}}`,
    `In "khong co" rồi mới ném exception, vì lambda thông báo chỉ chạy sau khi kiểm tra xong`,
    `Lỗi biên dịch vì {{String?}} không gán được cho biến suy ra từ {{requireNotNull}}`
  ],
  answer: 1,
  explain: `**Đáp án đúng: ném IllegalArgumentException("userId bắt buộc") ngay tại {{requireNotNull}}.**

### Vì sao đúng
- **Null safety** là tính năng Kotlin phân biệt kiểu có thể null ({{String?}}) và kiểu chắc chắn không null ({{String}}), để lỗi null bị bắt ngay lúc biên dịch thay vì thành lỗi runtime.
- {{requireNotNull}} là hàm chuẩn của Kotlin dùng để kiểm tra điều kiện "giá trị bắt buộc phải có": nếu giá trị là null thì nó ném **IllegalArgumentException**; hàm truyền vào trong ngoặc nhọn là lambda chỉ tạo thông báo lỗi, chỉ được chạy khi thực sự bị null.
- Nếu không null, {{requireNotNull}} trả lại chính giá trị đó với kiểu không null, nên {{id.length}} biên dịch được.

### Vì sao từng phương án sai
- **Ném NullPointerException giống {{!!}}**: sai. {{!!}} khẳng định "chắc chắn không null" và ném NullPointerException khi đoán sai; còn {{requireNotNull}} là kiểm tra hợp lệ (validation) nên ném IllegalArgumentException kèm thông báo nghiệp vụ rõ ràng.
- **Ném IllegalArgumentException với thông báo "userId bắt buộc" ngay tại requireNotNull**: đúng như phân tích ở trên.
- **In "khong co" rồi mới ném**: sai, không có dòng in nào trước lệnh ném; lambda thông báo chạy ngay khi phát hiện null để tạo exception, không phải chạy sau.
- **Lỗi biên dịch**: sai, chính mục đích của {{requireNotNull}} là chuyển {{String?}} thành {{String}} sau khi đã kiểm tra.

> Senior tip: ở ranh giới hệ thống (API nhận request, đọc config, parse biến môi trường) hãy dùng {{requireNotNull}}/{{require}} để lỗi mang thông điệp nghiệp vụ và dừng sớm ngay tại nguồn. Tránh {{!!}} rải rác trong code nghiệp vụ: nó chỉ hoãn lỗi null thành NullPointerException ở chỗ khó truy vết.`
},
{
  id: 'qz-kotlin-072', topic: 'kotlin', level: 'mid',
  q: `Data class và hai phép so sánh {{==}} với {{===}}. Đoạn sau in ra gì?
~~~kotlin
data class DonHang(val id: Long, val ten: String)
val a = DonHang(1L, "Ao")
val b = a.copy()
println(a == b)
println(a === b)
~~~`,
  options: [
    `true rồi true, vì copy() tạo bản giống hệt nên hai biến là cùng một đối tượng`,
    `false rồi false, vì copy() tạo đối tượng khác nên cả nội dung cũng khác`,
    `true rồi false, vì nội dung bằng nhau nhưng là hai đối tượng khác nhau`,
    `false rồi true, vì {{===}} so sánh nội dung còn {{==}} so sánh địa chỉ bộ nhớ`
  ],
  answer: 2,
  explain: `**Đáp án đúng: true rồi false.**

### Vì sao đúng
- {{copy()}} của data class tạo một **đối tượng mới** với các thuộc tính được chỉ định bị thay đổi và các thuộc tính còn lại giữ nguyên. Ở đây {{b}} là bản sao mới của {{a}} với cùng id và tên.
- {{a == b}} gọi hàm {{equals}} mà data class tự sinh: so sánh lần lượt các thuộc tính trong constructor chính (id và ten). Hai bản sao có cùng dữ liệu nên kết quả là **true**.
- {{a === b}} là phép so sánh **định danh tham chiếu** (cùng một đối tượng trong bộ nhớ hay không, tương đương tính chất của phép {{==}} trên tham chiếu trong Java nếu không ghi đè equals). Vì {{b}} là đối tượng mới khác {{a}} nên kết quả là **false**. Hình dung đời thường: hai tờ giấy photocopy giống hệt nội dung nhưng là hai tờ giấy khác nhau.

### Vì sao từng phương án sai
- **true rồi true**: sai ở vế hai. Nội dung giống nhau không có nghĩa là cùng một đối tượng.
- **false rồi false**: sai ở vế một. Data class sinh equals dựa trên thuộc tính nên bản sao bằng {{copy()}} vẫn bằng nhau.
- **true rồi false**: đúng như phân tích ở trên.
- **false rồi true**: sai vì đảo ngược ý nghĩa của hai phép so sánh.

> Senior tip: với data class (dữ liệu giá trị) hãy mặc định dùng {{==}} để so sánh nội dung. Chỉ dùng {{===}} khi thực sự cần kiểm tra "cùng một đối tượng" (ví dụ singleton, hằng số dùng chung). Nhầm hai phép này là nguyên nhân kinh điển của bug "sao chép rồi mà vẫn không phân biệt được hai bản ghi".`
},
{
  id: 'qz-kotlin-073', topic: 'kotlin', level: 'lead',
  q: `Hàm mở (extension function) là hàm khai báo bên ngoài class nhưng gọi được như method của class đó, kiểu:{{fun String.inHoa()}}. Đoạn sau in ra gì?
~~~kotlin
open class DongVat
class Cho : DongVat()
fun DongVat.amThanh() = "am thanh chung"
fun Cho.amThanh() = "gaugau"
fun main() {
    val dongVat: DongVat = Cho()
    val cho: Cho = Cho()
    println(dongVat.amThanh())
    println(cho.amThanh())
}
~~~`,
  options: [
    `am thanh chung rồi gaugau, vì extension được chọn theo kiểu khai báo của biến`,
    `gaugau rồi gaugau, vì đối tượng thực tế là Cho nên chạy extension của Cho`,
    `Lỗi biên dịch vì không được khai báo hai extension cùng tên`,
    `am thanh chung rồi am thanh chung, vì extension của lớp cha luôn thắng lớp con`
  ],
  answer: 0,
  explain: `**Đáp án đúng: am thanh chung rồi gaugau.**

### Vì sao đúng
- Extension function **không phải là thành viên thật** của class; về bản chất nó là hàm tĩnh cấp cao (top-level) nhận đối tượng làm tham số đầu tiên. Vì vậy nó **không có dispatch đa hình theo đối tượng thực tế lúc chạy** như method virtual.
- Kotlin chọn extension nào **tại thời điểm biên dịch**, dựa trên **kiểu khai báo của biến**. Biến {{dongVat}} khai báo kiểu {{DongVat}} nên compiler chọn extension {{DongVat.amThanh()}} kể cả khi đối tượng thực là {{Cho}}.
- Biến {{cho}} khai báo kiểu {{Cho}} nên compiler chọn extension cụ thể hơn {{Cho.amThanh()}}.

Ví dụ đời thường: extension là nhãn dán lên hộp theo tên ghi trên nhãn ngoài (kiểu khai báo), không phải theo ruột đồ thật bên trong (kiểu lúc chạy).

### Vì sao từng phương án sai
- **am thanh chung rồi gaugau**: đúng như phân tích ở trên.
- **gaugau rồi gaugau**: sai. Đó là hành vi của **method thành viên ảo (virtual member)** được ghi đè (override), không phải extension function.
- **Lỗi biên dịch vì trùng tên**: sai. Khai báo extension cùng tên trên các kiểu khác nhau là hợp lệ; compiler chọn theo kiểu khai báo của biến gọi.
- **am thanh chung rồi am thanh chung**: sai ở vế hai. Biến khai báo kiểu {{Cho}} sẽ chọn extension của {{Cho}} vì cụ thể hơn.

> Senior tip: muốn hành vi đa hình thật theo đối tượng lúc chạy thì phải khai báo method thành viên {{open}} và ghi đè (override) ở lớp con. Extension chỉ nên dùng để bổ sung tiện ích cho kiểu có sẵn; đặt extension trùng tên với method ảo sẽ gây khó đọc và dễ hiểu nhầm khi review.`
},
{
  id: 'qz-kotlin-074', topic: 'kotlin', level: 'senior',
  q: `Scope function là hàm nhận một khối lambda (khối code ẩn danh truyền vào) và thực thi nó trong phạm vi của đối tượng, ví dụ {{let}}. Đoạn sau có nhận định nào đúng?
~~~kotlin
val ten: String? = "An Nguyen"
val ketQua = ten?.let { tenDayDu ->
    tenDayDu.let {
        it.length + tenDayDu.length
    }
}
println(ketQua)
~~~`,
  options: [
    `{{it}} bên trong let trong trỏ tới chính chuỗi mà let trong nhận (cũng là {{tenDayDu}}), và vì let ngoài đã đặt tên {{tenDayDu}} nên giá trị ngoài vẫn truy cập được`,
    `{{it}} bên trong let trong trỏ về tham số của let ngoài, nên đổi tên tham số let ngoài không ảnh hưởng gì`,
    `let trong trả về chính chuỗi gốc thay vì kết quả lambda, nên {{ketQua}} là String`,
    `Không lồng được hai let vào nhau, đoạn code trên bị lỗi biên dịch`
  ],
  answer: 0,
  explain: `**Đáp án đúng: {{it}} thuộc về let trong cùng, và đặt tên lambda ở tầng ngoài giúp không bị mất giá trị khi lồng nhau.**

### Vì sao đúng
- Khi một lambda chỉ có một tham số mà không đặt tên, Kotlin tự gọi tham số đó là {{it}}. Trong let trong, {{it}} là chuỗi do chính let trong nhận (cũng là {{tenDayDu}} vì let trong nhận đúng giá trị đó).
- Let ngoài đã đặt tên tham số tường minh là {{tenDayDu}}, nên giá trị ngoài không bị che khuất bởi {{it}} của tầng trong.
- "An Nguyen" có 9 ký tự nên biểu thức trong cho 9 cộng 9 bằng 18, và {{let}} trả về kết quả lambda là số 18.

### Vì sao từng phương án sai
- **{{it}} trong let trong là chuỗi của let trong; tham số let ngoài đã đặt tên riêng nên vẫn dùng được**: đúng như phân tích ở trên.
- **{{it}} trong vẫn là tham số let ngoài**: sai. Nếu không đặt tên cho let ngoài, {{it}} của let ngoài sẽ bị {{it}} của let trong che mất và thực tế không truy cập được.
- **Đặt tên tham số let ngoài giúp truy cập giá trị ngoài**: đúng.
- **let trong trả về chuỗi gốc**: sai. {{let}} trả về giá trị biểu thức cuối cùng trong lambda, ở đây là tổng độ dài kiểu Int.
- **Không lồng được hai let**: sai. Lồng scope function là hợp lệ, chỉ cần cẩn thận với tên tham số mặc định.

> Senior tip: quy tắc đọc code thực tế: cứ lồng từ tầng thứ hai trở đi thì đặt tên tham số tường minh cho lambda (ví dụ {{user ->}}, {{item ->}}) thay vì dựa vào {{it}}. Code lồng {{it}} nhiều tầng là nguyên nhân phổ biến khiến reviewer đọc nhầm biến trong các dự án Kotlin lớn.`
},
{
  id: 'qz-kotlin-075', topic: 'kotlin', level: 'senior',
  q: `Sealed class là hierarchy kiểu khép kín: compiler biết toàn bộ các lớp con có thể có. Hai cách dùng {{when}} sau khác nhau thế nào?
~~~kotlin
sealed class KetQua
data class Ok(val giaTri: Int) : KetQua()
object Loi : KetQua()

fun xuLy(r: KetQua) {
    when (r) {
        is Ok -> println(r.giaTri)
    }
}
fun tinh(r: KetQua): Int = when (r) {
    is Ok -> r.giaTri
}
~~~`,
  options: [
    `Cả hai đều biên dịch được vì compiler tự bổ sung nhánh còn thiếu cho đối tượng Loi`,
    `Cả hai đều lỗi biên dịch vì thiếu nhánh xử lý Loi và thiếu nhánh else`,
    `XuLy lỗi biên dịch còn tinh thì biên dịch được, vì when dạng câu lệnh luôn phải đủ nhánh`,
    `Hàm xuLy biên dịch được nhưng sẽ lặng lẽ bỏ qua khi gặp Loi; còn tinh lỗi biên dịch vì thiếu nhánh Loi và thiếu tính bao phủ (exhaustive)`
  ],
  answer: 3,
  explain: `**Đáp án đúng: câu lệnh when biên dịch được và bỏ qua Loi lặng lẽ, còn when biểu thức thiếu nhánh thì lỗi biên dịch.**

### Vì sao đúng
- {{when}} dùng làm **câu lệnh** (statement, không gán kết quả cho ai) chỉ thực thi nhánh khớp; nếu không nhánh nào khớp thì không làm gì cả. Nó không bắt buộc bao phủ hết mọi lớp con của sealed class nên hàm {{xuLy}} biên dịch được, nhưng khi truyền {{Loi}} vào thì không có gì xảy ra.
- {{when}} dùng làm **biểu thức** (expression, như thân hàm {{tinh}} trả về Int) thì bắt buộc phải cho kết quả với mọi khả năng có thể. Vì sealed class cho compiler biết toàn bộ lớp con là {{Ok}} và {{Loi}}, thiếu nhánh {{Loi}} sẽ bị lỗi "when must be exhaustive" (phải bao phủ hết).
- Lợi ích của sealed chính là tính bao phủ này: thêm một lớp con mới về sau sẽ làm mọi when biểu thức liên quan lỗi biên dịch cho đến khi được bổ sung.

### Vì sao từng phương án sai
- **Cả hai biên dịch được vì compiler tự bổ sung**: sai. Compiler không tự sinh nhánh; biểu thức thiếu nhánh thì bị từ chối.
- **Cả hai lỗi biên dịch vì thiếu else**: sai ở hàm {{xuLy}}. When câu lệnh không cần bao phủ hết nên biên dịch được dù không có else.
- **XuLy lỗi còn tinh được**: sai, ngược lại hoàn toàn.
- **XuLy bỏ qua lặng lẽ, tinh lỗi exhaustive**: đúng như phân tích ở trên.

> Senior tip: trong code nghiệp vụ, ưu tiên biến when thành biểu thức trả về kết quả để compiler ép xử lý đủ mọi trạng thái. When câu lệnh thiếu nhánh là lỗi lặng thinh nguy hiểm: khi thêm trạng thái mới (ví dụ trạng thái chờ duyệt) vào sealed class, hệ thống sẽ âm thầm không xử lý trạng thái đó mà không có lỗi nào trong lúc biên dịch.`
},
{
  id: 'qz-kotlin-076', topic: 'kotlin', level: 'senior',
  q: `Ứng dụng chạy coroutine trên máy 4 nhân xử lý 8 tác vụ chờ 1 giây. Đoạn sau cho hai phương án chờ khác nhau:
~~~kotlin
// Phương án A: trên Dispatchers.Default
launch { Thread.sleep(1000); guiKetQua() }
// Phương án B: trên Dispatchers.Default
launch { delay(1000); guiKetQua() }
~~~
Thực tế thread pool mặc định của Default có số thread bằng số nhân CPU. Phương án nào đúng?`,
  options: [
    `Cả hai như nhau, vì cả Thread.sleep và delay đều chỉ là chờ và cùng giải phóng luồng hiện tại`,
    `delay thắng: 8 coroutine treo đồng thời và cùng chạy tiếp sau khoảng 1 giây; còn Thread.sleep chiếm hết 4 luồng thật, 4 tác vụ sau phải chờ đợt đầu xong mới bắt đầu ngủ, tổng khoảng 2 giây`,
    `Thread.sleep thắng: delay không cho coroutine chạy tiếp mà chỉ xếp hàng chờ CPU nên chậm hơn`,
    `Cả hai đều bị lỗi vì không được chờ trong coroutine, phải dùng BlockingQueue`
  ],
  answer: 1,
  explain: `**Đáp án đúng: delay cho phép treo đồng thời cả 8 tác vụ, còn Thread.sleep làm nghẽn thread pool mặc định.**

### Vì sao đúng
- **Luồng và bộ điều phối (dispatcher)**: coroutine chạy trên một tập thread thật nằm trong thread pool. Dispatchers.Default mặc định tạo số thread bằng số nhân CPU (máy này là 4), là giới hạn vật lý đồng thời.
- {{Thread.sleep}} là lệnh của Java **chặn chính thread thật** đang gọi nó. Thread bị giữ nguyên suốt 1 giây, không chạy được tác vụ nào khác. Với 8 tác vụ mà chỉ có 4 thread, 4 tác vụ còn lại nằm chờ trong hàng đợi rồi mới được ngủ tiếp một đợt nữa, tổng khoảng 2 giây.
- {{delay}} là hàm suspend (hàm có thể tạm dừng coroutine mà không chặn thread): coroutine được **treo lại**, thread được trả về pool để chạy coroutine khác. Cả 8 coroutine đều treo cùng lúc, hết khoảng 1 giây chúng lần lượt được đánh thức, tổng khoảng 1 giây.

### Vì sao từng phương án sai
- **Cả hai như nhau và cùng giải phóng luồng**: sai. Chỉ delay giải phóng thread; Thread.sleep giữ thread.
- **delay thắng như trên**: đúng.
- **Thread.sleep thắng vì delay xếp hàng chờ CPU**: sai, delay không cần giữ CPU trong lúc chờ.
- **Cả hai lỗi vì không được chờ trong coroutine**: sai. Chờ bằng delay là cách chuẩn của coroutine; chỉ Thread.sleep là lựa chọn gây nghẽn.

> Senior tip: không bao giờ gọi Thread.sleep để chờ trong coroutine chạy trên Default hay Main. Với việc chờ thuần túy dùng delay; với I/O blocking có sẵn (driver cũ, file) thì chuyển sang Dispatchers.IO bằng withContext để không chiếm thread tính toán. Nghẽn pool kiểu này trên production biểu hiện thành độ trễ tăng vọt: mỗi đợt chờ 1 giây bị nhân đôi, nhân ba theo số tác vụ vượt quá số nhân CPU.`
},
{
  id: 'qz-kotlin-077', topic: 'kotlin', level: 'lead', multi: true,
  q: `Hủy coroutine (cancellation) trong Kotlin là hợp tác (cooperative): framework chỉ đặt cờ đã hủy, code đang chạy phải tự kiểm tra. Những nhận định nào đúng về đoạn sau? (Chọn 2)
~~~kotlin
val job = launch(Dispatchers.Default) {
    while (true) {
        // tính toán CPU nặng liên tục
        // không gọi hàm suspend, không kiểm tra trạng thái hủy
    }
}
job.cancel()
~~~`,
  options: [
    `cancel() chỉ đánh dấu đã hủy; vòng lặp không có điểm kiểm tra nên thực tế không dừng được`,
    `Thêm delay ngắn hoặc gọi ensureActive() trong vòng lặp sẽ giúp phát hiện trạng thái hủy và dừng`,
    `cancel() ép dừng thread ngay lập tức giống Thread.stop() nên vòng lặp dừng tức thì`,
    `Mọi hàm thường chạy trong coroutine đều tự động kiểm tra hủy ở mỗi lệnh`,
    `delay() không liên quan tới hủy, delay chỉ để chờ I/O nên không giúp dừng vòng lặp`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: hủy là hợp tác (vòng lặp không kiểm tra thì không dừng) và thêm delay/ensureActive sẽ giúp dừng.**

### Vì sao đúng
- Khi gọi {{job.cancel()}}, framework chuyển trạng thái của job sang đã hủy và chờ coroutine tự kết thúc một cách có trật tự. Đây gọi là hủy hợp tác: quyền quyết định dừng nằm ở code đang chạy, không phải ở thread.
- Các điểm suspend (delay, await, yield, suspend I/O) tự động kiểm tra trạng thái hủy khi quay lại và ném CancellationException nếu đã hủy.
- {{ensureActive()}} là hàm kiểm tra tường minh: nếu coroutine đã bị hủy thì nó ném CancellationException ngay tại đó, giúp vòng lặp CPU dài tự nguyện dừng ở mốc kiểm tra tiếp theo.
- Đặt một {{delay(1)}} hay {{yield()}} định kỳ trong vòng lặp cũng tạo điểm kiểm tra tương tự.

### Vì sao từng phương án sai
- **cancel() chỉ đánh dấu; vòng lặp không kiểm tra nên không dừng**: đúng như phân tích ở trên.
- **Thêm delay/ensureActive giúp phát hiện hủy**: đúng.
- **cancel() ép dừng thread tức thì giống Thread.stop()**: sai. Thread.stop() đã bị coi là không an toàn vì nó giải phóng khóa giữa chừng làm dữ liệu hỏng; coroutine hủy không làm việc đó.
- **Mọi hàm thường tự kiểm tra hủy**: sai. Chỉ các điểm suspend và các hàm kiểm tra tường minh mới kiểm tra.
- **delay không liên quan hủy**: sai. Delay là điểm suspend nên là điểm kiểm tra hủy mặc định, rất hay dùng trong vòng lặp dài.

> Senior tip: trong vòng lặp xử lý dữ liệu lớn, đặt {{ensureActive()}} theo từng lô (chunk) để nút hủy có tác dụng trong vài mili giây thay vì chờ cả job chạy xong. Khi hứng CancellationException phải ném lại lên trên, tuyệt đối không nuốt nó trong catch-all, nếu không coroutine sẽ không bao giờ dừng đúng cách.`
},
{
  id: 'qz-kotlin-078', topic: 'kotlin', level: 'mid',
  q: `Kotlin có {{object}} là khai báo một singleton: một class chỉ có đúng một instance duy nhất, truy cập qua tên lớp. Muốn code Java cũ gọi trực tiếp {{BoNhoDem.tang()}} thay vì qua instance, gắn annotation nào?
~~~kotlin
object BoNhoDem {
    @JvmStatic
    fun tang(): Int = 1
}
~~~`,
  options: [
    `Java vẫn phải gọi {{BoNhoDem.INSTANCE.tang()}}, annotation không tạo thêm cách gọi nào`,
    `Phải thêm companion object mới gọi được, chỉ đặt @JvmStatic lên object là không đủ`,
    `Java gọi được {{BoNhoDem.tang()}} vì @JvmStatic sinh thêm method tĩnh chuyển tiếp trên class BoNhoDem`,
    `Không thể gọi object của Kotlin từ Java, phải viết lại thành class thường`
  ],
  answer: 2,
  explain: `**Đáp án đúng: @JvmStatic làm Java gọi trực tiếp BoNhoDem.tang().**

### Vì sao đúng
- Object trong Kotlin được biên dịch thành một class có trường tĩnh {{INSTANCE}} giữ instance duy nhất. Mặc định Java phải gọi qua instance: {{BoNhoDem.INSTANCE.tang()}}.
- Gắn {{@JvmStatic}} lên method trong object yêu cầu compiler sinh **thêm một phương thức tĩnh (static) cùng chữ ký trên chính class bao ngoài**. Method tĩnh này chỉ chuyển tiếp lời gọi sang instance thật, nên Java viết tự nhiên là {{BoNhoDem.tang()}}.
- Code Kotlin gọi {{BoNhoDem.tang()}} vẫn hoạt động như cũ, không đổi hành vi.

### Vì sao từng phương án sai
- **Vẫn phải gọi INSTANCE**: chỉ đúng khi không có {{@JvmStatic}}.
- **Phải thêm companion object**: sai. Companion object là singleton gắn với class khác; với object độc lập thì không cần và cũng không liên quan.
- **Java gọi BoNhoDem.tang() nhờ @JvmStatic**: đúng như phân tích ở trên.
- **Không gọi được từ Java**: sai. Object được biên dịch thành bytecode Java thông thường và gọi được.

> Senior tip: cách kiểm tra nhanh nhất cho API dùng chung Java với Kotlin là viết một file Java nhỏ gọi thử đúng kiểu cũ cần dùng rồi biên dịch. Nếu phải thêm @JvmStatic nhiều chỗ, hãy xem lại thiết kế API: việc ép mọi cách gọi thành kiểu Java quá mức thường làm code Kotlin mất đi tính tường minh của singleton.`
},
{
  id: 'qz-kotlin-079', topic: 'kotlin', level: 'mid',
  q: `Kotlin cho phép tham số mặc định trong constructor, còn Java thì không. Đoạn sau được gọi từ Java như thế nào?
~~~kotlin
class DonHang @JvmOverloads constructor(
    val id: Long,
    val ten: String = "chua dat",
    val tongTien: Long = 0L
)
~~~`,
  options: [
    `Java gọi được cả ba dạng: new DonHang(1L), new DonHang(1L, "Ao"), và new DonHang(1L, "Ao", 5000L)`,
    `Java bắt buộc truyền đủ ba tham số, annotation chỉ có tác dụng khi Kotlin gọi Kotlin`,
    `@JvmOverloads chỉ dùng cho function, đặt lên constructor sẽ bị lỗi biên dịch`,
    `Java gọi new DonHang(1L) được nhưng hai tham số còn lại trở thành null thay vì giá trị mặc định`
  ],
  answer: 0,
  explain: `**Đáp án đúng: Java gọi được cả ba dạng constructor nhờ các overload được sinh thêm.**

### Vì sao đúng
- Mặc định Kotlin chỉ sinh **một constructor JVM** nhận đủ tham số thật, cộng thêm một constructor tổng hợp nội bộ để xử lý giá trị mặc định khi gọi từ Kotlin. Java không nhìn thấy constructor tổng hợp đó nên phải truyền đủ.
- {{@JvmOverloads}} đặt trên constructor yêu cầu compiler sinh thêm các constructor Java thật, lần lượt bỏ các tham số mặc định **ở cuối** danh sách: bỏ tongTien, rồi bỏ cả ten. Vì vậy Java có ba cách gọi như trong đáp án, và cách gọi ngắn dùng đúng giá trị mặc định đã khai báo ("chua dat" và 0L), không phải null.

### Vì sao từng phương án sai
- **Java gọi được cả ba dạng**: đúng như phân tích ở trên.
- **Bắt buộc đủ ba tham số**: sai, đó là hành vi khi không gắn annotation.
- **Chỉ dùng cho function**: sai. Annotation dùng được cho cả function lẫn constructor và property có tham số mặc định.
- **Tham số còn lại thành null**: sai. Overload ngắn vẫn đi qua constructor đầy đủ với giá trị mặc định, nên nhận đúng "chua dat" và 0L.

> Senior tip: các overload được sinh ra chỉ bỏ tham số mặc định từ cuối về trước, nên hãy đặt tham số có giá trị mặc định ở cuối constructor khi thiết kế API cho Java. Kiểm tra bằng javap trên file class đã biên dịch sẽ thấy đủ các chữ ký constructor, tránh phát hiện muộn khi đội Java không biên dịch được.`
},
{
  id: 'qz-kotlin-080', topic: 'kotlin', level: 'senior', multi: true,
  q: `Data class dùng làm khóa trong HashSet, nhưng thuộc tính định danh lại khai báo bằng {{var}} (thay đổi được). Những nhận định nào đúng? (Chọn 2)
~~~kotlin
data class KhachHang(var id: Long, val ten: String)
val tap = mutableSetOf<KhachHang>()
val kh = KhachHang(1L, "An")
tap.add(kh)
kh.id = 2L
~~~`,
  options: [
    `Sau khi đổi id, contains(kh) thường trả false dù phần tử vẫn còn trong tập, vì khóa đã sang bucket khác`,
    `contains(kh) chắc chắn true vì kh.equals(kh) luôn đúng với chính nó`,
    `Thuộc tính var trong constructor chính không tham gia hashCode, nên đổi id không ảnh hưởng gì`,
    `Cách đổi id an toàn là remove khỏi tập trước khi sửa rồi add lại, hoặc tốt nhất để id là val bất biến`,
    `HashSet tự cập nhật vị trí của khóa mỗi khi thuộc tính thay đổi`
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: đổi khóa làm phần tử "mất dấu" trong HashSet, và cách an toàn là tháo ra trước khi sửa hoặc dùng khóa bất biến.**

### Vì sao đúng
- Data class sinh hashCode và equals dựa trên mọi thuộc tính trong constructor chính, **kể cả thuộc tính khai báo bằng var**. Đổi {{id}} từ 1 sang 2 làm hashCode thay đổi.
- HashSet tìm phần tử bằng cách tính hashCode hiện tại để nhảy tới bucket (ngăn chứa) tương ứng, rồi mới so equals trong ngăn đó. Sau khi đổi id, phép contains đi tới ngăn mới trong khi phần tử vẫn nằm ở ngăn cũ, nên thường trả false dù đối tượng vẫn còn trong tập và duyệt bằng vòng lặp vẫn thấy nó.
- Hàm equals đúng với chính nó không cứu được trường hợp này vì quá trình tìm dừng lại ở bước chọn ngăn trước khi so sánh xảy ra.

### Vì sao từng phương án sai
- **contains thường false do sang bucket khác**: đúng như phân tích ở trên.
- **contains chắc chắn true vì equals(kh, kh)**: sai. Tìm kiếm trong HashSet chọn ngăn bằng hashCode trước, equals chỉ chạy trong ngăn đã chọn.
- **var trong constructor không tham gia hashCode**: sai. Khác với thuộc tính khai báo ở thân class (body) không tham gia, thuộc tính var ở constructor chính vẫn nằm trong hashCode đã sinh.
- **Remove trước khi sửa rồi add lại, hoặc dùng val bất biến**: đúng.
- **HashSet tự cập nhật vị trí**: sai. HashSet không có cơ chế theo dõi việc thuộc tính của khóa thay đổi sau khi đã thêm vào.

> Senior tip: quy tắc vàng cho khóa của HashMap/HashSet: mọi trường tham gia equals/hashCode phải là bất biến. Với Kotlin hãy khai báo id bằng val, hoặc tách trường thay đổi nghiệp vụ ra khỏi định danh. Bug kiểu này trên production thường lộ diện dưới dạng cùng một khách hàng bị tạo trùng đơn vì hệ thống "không tìm thấy trong tập" dù dữ liệu rõ ràng vẫn còn đó.`
},
// ===================== concurrency (vòng 8: T3438) =====================
{
  id: 'qz-concurrency-106', topic: 'concurrency', level: 'mid',
  q: `Hệ thống chỉ phát tối đa 100 mã khuyến mãi cho 100 khách đầu tiên. Nhiều thread dùng chung biến {{AtomicInteger daPhat}} (khởi tạo 0). Đoạn code nào đảm bảo đúng 100 khách được phát mã, không phát thừa cho khách thứ 101?`,
  options: [
    `{{if (daPhat.get() < 100) { daPhat.incrementAndGet(); phatMa(); }}}`,
    `{{if (daPhat.get() <= 100) phatMa(); daPhat.incrementAndGet();}}`,
    `{{int ticket = daPhat.incrementAndGet(); if (ticket <= 100) phatMa();}}`,
    `{{int ticket = daPhat.get(); if (ticket < 100) phatMa(); daPhat.incrementAndGet();}}`
  ],
  answer: 2,
  explain: `**Đáp án đúng: dùng giá trị trả về của {{incrementAndGet()}} làm "vé số" (ticket) nguyên tử rồi mới quyết định.**

### Vì sao đúng
- {{AtomicInteger}} (lớp nguyên tử trong {{java.util.concurrent.atomic}}) thực hiện phép tăng bằng cơ chế **CAS** (Compare-And-Swap: đọc giá trị hiện tại, cộng 1, ghi lại chỉ khi giá trị chưa bị ai đổi; đổi thì thử lại). Toàn bộ phép tăng là **một bước không chia cắt**.
- Điểm mấu chốt không nằm ở giá trị cuối, mà ở **giá trị trả về**: {{incrementAndGet()}} trả về số **mới sau khi tăng**, và mỗi thread nhận một số **duy nhất** — thread thắng lượt đầu nhận 1, lượt kế nhận 2, cứ thế. Không có hai thread nào nhận cùng một ticket.
- Vì vậy điều kiện {{ticket <= 100}} đúng cho đúng 100 thread đầu tiên mang ticket 1..100. Các thread mang ticket 101, 102... (bộ đếm vẫn tăng tiếp) đều bị loại, không phát thừa.

### Vì sao các phương án còn lại sai
- **Đọc trước rồi tăng sau ({{get()}} rồi {{incrementAndGet()}})**: đây là hai lệnh tách biệt, không phải một thao tác nguyên tử. Hai thread cùng đọc {{get()}} = 99, cùng thấy "chưa đủ 100", cùng tăng và cùng phát mã → phát thừa. Đây là lỗi cổ điển "kiểm tra-rồi-hành-động" (check-then-act).
- **Kiểm tra {{<= 100}} ở phương án B**: cùng lỗi đọc-trước-tăng-sau, và ngưỡng {{<=}} càng làm lỏng thêm, có thể phát cho cả khách thứ 101.
- **Phương án D**: lưu {{get()}} vào biến cục bộ không cứu được gì, vì giữa lúc đọc và lúc tăng, thread khác vẫn xen vào và thay đổi bộ đếm.

> Senior tip: mẫu "lấy ticket nguyên tử rồi quyết định theo ticket" dùng được cho giới hạn số lượng, chặn tải tự thân (tự từ chối khi vượt hạn mức) và chọn đúng một thread thắng. Nếu nghiệp vụ bắt buộc bộ đếm không được vượt quá 100 (không chỉ việc phát mã), phải dùng vòng lặp CAS hoặc synchronized quanh cả khối kiểm tra-cộng.`,
},
{
  id: 'qz-concurrency-107', topic: 'concurrency', level: 'lead',
  q: `Một ngăn xếp lock-free (không dùng khóa, lặp CAS) giữ đỉnh ngăn bằng {{AtomicReference<Node> head}}. Thread T1 đọc được head = A và A.next = B, rồi bị tạm dừng trước khi thực hiện CAS. Trong lúc đó các thread khác lần lượt pop A, pop B, rồi push lại A (nhưng lúc này A.next = C). T1 tỉnh dậy và CAS head từ A sang B. Điều gì xảy ra, và cách xử lý chuẩn là gì?`,
  options: [
    `CAS thành công đúng dự định vì head vẫn là A — không sao cả`,
    `Tự động an toàn vì {{AtomicReference}} dùng volatile nên mọi thread luôn thấy trạng thái mới nhất và không bị hỏng dữ liệu`,
    `Chỉ cần thêm {{synchronized}} bọc quanh CAS là xử lý được triệt để mà vẫn giữ được thiết kế lock-free`,
    `Đây là vấn đề ABA: dùng {{AtomicStampedReference}} gắn kèm một stamp (số phiên bản tăng mỗi lần cập nhật) và CAS cả cặp (tham chiếu, stamp); stamp đã khác nên CAS của T1 thất bại và phải thử lại từ đầu`
  ],
  answer: 3,
  explain: `**Đáp án đúng: vấn đề ABA, xử lý bằng {{AtomicStampedReference}} (tham chiếu + stamp).**

### ABA là gì
- CAS (Compare-And-Swap: "nếu giá trị hiện tại vẫn bằng giá trị kỳ vọng thì đổi, ngược lại thôi") chỉ so sánh **bằng nhau** của tham chiếu. Nó không biết tham chiếu đó đã từng bị lấy ra rồi đặt lại.
- **ABA** là tình huống giá trị đi A → B → A: nhìn bên ngoài trước-sau giống hệt nhau (vẫn là A), nhưng ở giữa đã xảy ra thay đổi. Ví dụ đời thường: bạn nhìn thấy hộp thư vẫn còn nguyên vì không biết nó đã bị lấy đi rồi đặt lại một hộp khác giống hệt.
- Trong kịch bản: T1 kỳ vọng "head là A, và A.next là B" nên dự định CAS head A → B. Nhưng A đã bị pop ra, B bị pop theo, rồi A được push lại với A.next = C. Khi T1 CAS, head đúng là A (qua được kiểm tra tham chiếu), nên nó trỏ head về B — một node **đã bị loại khỏi ngăn xếp** — làm hỏng cấu trúc: mất các node C..., có thể quay vòng vô hạn hoặc mất dữ liệu lặng lẽ.

### Vì sao xử lý bằng stamp lại đúng
- {{AtomicStampedReference}} lưu một **cặp** (tham chiếu, stamp nguyên). Bản thân lớp **không tự tăng stamp**: ở mỗi lần CAS, code gọi phải tự truyền stamp mới tăng lên (thường lấy stamp vừa đọc cộng 1; nhiều người gọi đó là số phiên bản).
- CAS lúc này so cả hai: chỉ thành công khi cả tham chiếu lẫn stamp đều khớp kỳ vọng. Dù A quay lại, stamp hiện tại đã khác stamp T1 đọc lúc đầu (các lần pop/push ở giữa đều truyền stamp tăng dần) nên CAS của T1 thất bại → vòng lặp lock-free đọc lại từ đầu với trạng thái thật. ABA bị chặn tận gốc.

### Vì sao các phương án còn lại sai
- **"CAS thành công đúng dự định"**: sai nguy hiểm — thành công ở đây chính là hỏng dữ liệu, vì B không còn trong ngăn nữa.
- **"AtomicReference dùng volatile nên an toàn"**: volatile chỉ đảm bảo nhìn thấy giá trị mới nhất tại thời điểm đọc, chứ không phát hiện được chuyện giá trị đã lặng lẽ quay vòng A → B → A.
- **"Thêm synchronized và vẫn lock-free"**: mâu thuẫn — một khi đã khóa thì đó không còn là lock-free nữa; khóa được cả khối đọc-CAS thì né được ABA nhưng đánh đổi hiệu năng và bỏ luôn thiết kế gốc.

> Senior tip: ABA là câu hỏi phân loại ứng viên senior/lead rất hay gặp khi nói về CAS và lock-free. Lưu ý Java quản lý bộ nhớ bằng GC (thu gom rác) nên không có lỗi kiểu dùng bộ nhớ đã giải phóng như C++, nhưng hỏng logic kiểu này vẫn xảy ra nguyên vẹn. {{AtomicMarkableReference}} chỉ có cờ boolean, **không** đủ cho ABA vì vẫn không phân biệt được số vòng quay.`,
},
{
  id: 'qz-concurrency-108', topic: 'concurrency', level: 'senior', multi: true,
  q: `Thread main ghi biến thường {{plainData = 42}}, rồi submit một task vào {{ExecutorService}}; task đọc {{plainData}} rồi ghi biến thường dùng chung {{ketQua = 99}}. Main gọi {{future.get()}} rồi mới đọc {{ketQua}}. Những phát biểu nào đúng theo Java Memory Model? (Chọn 2)`,
  options: [
    `Hành động của main trước khi submit happens-before mọi hành động trong task, nên task chắc chắn thấy {{plainData = 42}}`,
    `Main đọc {{ketQua}} **trước** khi gọi {{future.get()}} thì vẫn chắc chắn thấy 99, vì submit đã xảy ra trước đó`,
    `Mọi hành động trong task happens-before lúc {{future.get()}} trả về thành công, nên sau {{get()}} main chắc chắn thấy {{ketQua = 99}}`,
    `Bắt buộc phải khai báo cả hai biến là {{volatile}} thì mới đúng; nếu không, task có thể thấy {{plainData}} cũ dù đã có submit/get`
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: (A) submit tạo happens-before vào trong task; (C) hoàn thành task tạo happens-before ra cho {{get()}}.**

### Happens-before là gì
- **Happens-before** (quan hệ "xảy ra trước và được nhìn thấy") là cam kết của Java Memory Model: nếu hành động X happens-before hành động Y ở thread khác, thì mọi ghi của X đều **nhìn thấy được** bởi Y, không bị bộ nhớ đệm (cache) của CPU hay việc sắp xếp lại lệnh của JIT che mất. Đây là cách Java định nghĩa "an toàn để trao dữ liệu qua lại giữa các thread".
- Hai cạnh của chuỗi thực thi qua ExecutorService đều được JMM bảo đảm sẵn:
  1. Mọi hành động trước lần gọi submit/execute ở thread gửi **happens-before** hành động trong task. Nên task đọc {{plainData}} chắc chắn thấy 42, dù biến này là biến thường.
  2. Mọi hành động trong task **happens-before** việc {{Future.get()}} trả về thành công ở thread nhận. Nên sau khi {{get()}} xong, main đọc {{ketQua}} chắc chắn thấy 99.
- Chuỗi nối lại: ghi ở main → (submit) → đọc/ghi trong task → (get trả về) → đọc ở main. Đủ cả hai cạnh thì dữ liệu thường vẫn nhất quán, không cần volatile.

### Vì sao các phát biểu còn lại sai
- **Đọc trước {{get()}}**: trước khi {{get()}} trả về, chưa có cạnh happens-before nào nối task với main ở chiều ngược lại. Main đọc {{ketQua}} lúc này là race thuần túy: có thể thấy giá trị mới, có thể thấy giá trị cũ — không có gì bảo đảm.
- **"Bắt buộc volatile"**: volatile là **đủ** nhưng không **cần thiết** khi đã có submit/get làm happens-before. Nói ngược lại: chính submit/get là cách trao dữ liệu chuẩn, còn volatile chỉ là một trong nhiều cách tạo happens-before.

> Senior tip: các cạnh happens-before có sẵn của {{java.util.concurrent}} (đưa vào hàng đợi happens-before lấy ra ở {{BlockingQueue}}; {{countDown()}} happens-before {{await()}} trả về; mở khóa monitor happens-before khóa cùng monitor tiếp theo) đều theo cùng một nguyên lý: **bàn giao qua một công cụ đồng bộ thì dữ liệu đi kèm được nhìn thấy trọn vẹn**. Gặp lỗi "thread kia không thấy dữ liệu mới" trong thực tế, hãy kiểm tra xem hai bên có thực sự gặp nhau qua một cạnh happens-before nào không, thay vì vội thêm volatile khắp nơi.`,
},
{
  id: 'qz-concurrency-109', topic: 'concurrency', level: 'mid',
  q: `Một service cho Tomcat dùng 200 request thread; mỗi truy vấn cơ sở dữ liệu mất khoảng 50 ms; HikariCP (connection pool — tập kết nối tới cơ sở dữ liệu được tái dùng) đặt {{maximumPoolSize = 10}}. Throughput chỉ đạt khoảng 200 request/giây và CPU cơ sở dữ liệu mới dùng 30%. Đội vận hành tăng Tomcat lên 400 thread, nhưng throughput không tăng, latency tăng và log báo "Connection is not available". Nguyên nhân đúng nhất là gì?`,
  options: [
    `Số request thread vẫn là nút cổ; phải tăng tiếp lên 800 thread mới tăng được throughput`,
    `Số truy vấn chạy song song thật bị chặn ở connection pool: tối đa 10 query cùng lúc, tức trần khoảng 10 / 0,050 giây = 200 query/giây; 400 thread chỉ xếp hàng chờ kết nối chứ không tăng song song thật`,
    `CPU cơ sở dữ liệu còn 70% trống nên nghẽn không thể nằm ở tầng cơ sở dữ liệu; vấn đề phải ở mạng giữa hai tầng`,
    `Đổi sang virtual thread (Java 21) với hàng nghìn thread sẽ giải quyết, vì virtual thread tự mở rộng số kết nối cơ sở dữ liệu`
  ],
  answer: 1,
  explain: `**Đáp án đúng: connection pool mới là trần song song thật, không phải số thread của Tomcat.**

### Vì sao đúng
- Mỗi request muốn chạy query phải **mượn một kết nối** từ HikariCP rồi trả lại khi xong. Pool chỉ có 10 kết nối nên tại mọi thời điểm tối đa 10 query chạy thật, dù có 200 hay 400 request thread.
- Áp dụng quy tắc Little (số lượng đồng thời = throughput × thời gian chiếm giữ): 10 kết nối, mỗi query giữ kết nối 50 ms = 0,050 giây → trần throughput = 10 / 0,050 = **200 query/giây**. Con số này khớp đúng với throughput quan sát được.
- Khi tăng Tomcat lên 400 thread, phần dư chỉ đứng chờ trong hàng đợi xin kết nối (thậm chí chờ tới hết hạn chờ kết nối — mặc định của HikariCP là 30 giây — rồi báo lỗi "Connection is not available"). Chúng chiếm thread, làm latency tăng, nhưng không tạo thêm một query song song nào. CPU cơ sở dữ liệu thấp là hệ quả: nó chỉ nhận tối đa 10 query đồng thời nên không có việc để đốt CPU.

### Vì sao các phương án còn lại sai
- **"Tăng tiếp thread"**: thêm thread chỉ làm hàng chờ xin kết nối dài thêm; trần 200 query/giây không đổi.
- **"CPU thấp nên không nghẽn ở cơ sở dữ liệu"**: nhầm lẫn giữa nghẽn tại **tài nguyên** (cơ sở dữ liệu) và nghẽn tại **cổng vào tài nguyên** (connection pool). Trần nằm ở số kết nối được cấp phép, không phải sức mạnh của máy chủ cơ sở dữ liệu.
- **"Virtual thread sẽ tự mở rộng kết nối"**: virtual thread (thread ảo nhẹ của Java 21) chỉ làm việc chờ I/O rẻ hơn; nó không sinh thêm kết nối nào. 10 kết nối vẫn là 10.

### Muốn tăng throughput thật thì làm gì
- Giảm thời gian giữ kết nối (query nhanh hơn, tránh giữ kết nối trong lúc gọi hệ thống ngoài), hoặc tăng {{maximumPoolSize}} **nhưng chỉ khi** cơ sở dữ liệu còn dư địa thật (CPU, bộ nhớ cho mỗi kết nối, số kết nối tối đa của máy chủ). Tăng mù quáng sẽ đẩy nghẽn xuống cơ sở dữ liệu và làm sập nó thay vì xử lý.

> Senior tip: công thức đặt cỡ connection pool ban đầu: số kết nối cần ≈ throughput mục tiêu × thời gian query trung bình. Ví dụ muốn 1000 query/giây với query 50 ms cần khoảng 50 kết nối — và phải kiểm tra cơ sở dữ liệu chịu được 50 query đồng thời trước khi đặt. Khi điều tra sự cố kiểu này, hãy nhìn đồng thời ba biểu đồ: thread đang chờ kết nối, số kết nối đang dùng và số phiên chạy thật phía cơ sở dữ liệu.`,
},
{
  id: 'qz-concurrency-110', topic: 'concurrency', level: 'senior',
  q: `Từ một HTTP thread, bạn viết đoạn code sau và tưởng {{thenApply}} chạy bất đồng bộ trên nền:
~~~java
CompletableFuture<String> f = CompletableFuture.completedFuture("ok");
f.thenApply(v -> { ghiAuditVaoDB(v); return v; });   // ghiAudit mất ~300 ms
~~~
Trong request thật, thao tác ghi audit lại chặn ngay HTTP thread khoảng 300 ms. Vì sao?`,
  options: [
    `{{thenApply}} luôn chạy trên {{ForkJoinPool.commonPool()}}, nên HTTP thread bị chặn vì pool chung đã đầy`,
    `{{thenApply}} tự tạo một thread mới cho mỗi callback nhưng thread mới này kế thừa hạn chờ của HTTP thread`,
    `Callback chỉ thực sự chạy khi có ai gọi {{join()}}; việc chặn xảy ra ở chỗ gọi {{join()}} chứ không phải lúc đăng ký`,
    `Future đã hoàn thành ngay tại thời điểm đăng ký callback, và bản không *Async chạy đồng bộ ngay trên thread đăng ký (chính là HTTP thread); muốn chạy nền thật phải dùng {{thenApplyAsync}} kèm executor riêng`
  ],
  answer: 3,
  explain: `**Đáp án đúng: callback chạy ngay trên thread đăng ký vì future đã hoàn thành từ trước.**

### Quy tắc chọn thread chạy callback
- Các phương thức không có hậu tố *Async của CompletableFuture (như {{thenApply}}, {{thenAccept}}) **không** tự lên lịch chạy nền. Chúng chạy trên **thread nào hoàn thành giai đoạn trước**; và nếu giai đoạn trước **đã hoàn thành sẵn** lúc bạn đăng ký, thì chính thread đang đăng ký phải chạy callback luôn, ngay trong cuộc gọi {{thenApply}}.
- {{completedFuture("ok")}} là future đã xong từ đầu. Nên dòng {{f.thenApply(...)}} không trả quyền điều khiển ngay: HTTP thread của Tomcat phải thực thi thân hàm ghi audit (300 ms) rồi mới đi tiếp. Người viết tưởng đang dùng lập trình bất đồng bộ nhưng thực chất là đồng bộ 100%.
- Đối lập: với {{supplyAsync(..., executor)}} chưa xong, callback không *Async chạy trên thread của executor vừa hoàn thành giai đoạn trước. Đó là trường hợp hay gặp nên nhiều người mặc định "thenApply là chạy trên thread khác" — mặc định này vỡ khi future đã xong sẵn (đã kiểm chứng: đăng ký trên future đã hoàn thành thì callback chạy trên chính thread đăng ký).

### Vì sao các phương án còn lại sai
- **"Luôn commonPool"**: commonPool (ForkJoinPool dùng chung của JVM) chỉ xuất hiện với {{supplyAsync}} không truyền executor hoặc {{thenApplyAsync}} không truyền executor. {{thenApply}} thường không đụng tới nó.
- **"Tự tạo thread mới"**: CompletableFuture không tạo thread mới cho mỗi stage; nó tái dùng thread hoàn thành stage trước hoặc thread đăng ký.
- **"Chờ join mới chạy"**: callback chạy ngay khi điều kiện kích hoạt thỏa (future xong hoặc được đăng ký sau khi xong), bất kể có ai gọi {{join()}} hay không. {{join()}} chỉ chờ kết quả chứ không phải công tắc khởi động.

> Senior tip: quy tắc thực hành: callback nào có thể chặn (gọi cơ sở dữ liệu, HTTP, ngủ) thì **luôn** dùng dạng *Async với executor riêng đặt tên rõ ràng, ví dụ {{thenApplyAsync(fn, ioExecutor)}}. Đừng để callback chặn chạy trên thread hoàn thành stage trước — thread đó có thể là HTTP thread hoặc thread của một pool dùng chung, và một callback chặn sẽ kéo theo cả chuỗi phía sau nó.`,
},
{
  id: 'qz-concurrency-111', topic: 'concurrency', level: 'senior',
  q: `Bước chính gọi API đối tác hoàn tất bằng một {{CompletableFuture<String>}}. Khi bước chính thất bại, bạn muốn **bất đồng bộ** gọi một API dự phòng (cũng trả về {{CompletableFuture<String>}}) và dùng kết quả dự phòng làm kết quả cuối, phẳng một lớp. Cách viết nào đúng?`,
  options: [
    `{{chinh.exceptionallyCompose(ex -> backupApi())}}`,
    `{{chinh.exceptionally(ex -> backupApi())}} — hàm trả future nên kết quả cuối là future trong future, phải join hai lớp`,
    `{{chinh.thenApply(v -> backupApi())}} — khi bước chính lỗi, thenApply bị bỏ qua nên API dự phòng không bao giờ chạy, và kết quả còn bị lồng lớp`,
    `{{chinh.handle((v, ex) -> backupApi())}} — handle luôn phẳng hóa future do hàm trả về thành kết quả cuối`
  ],
  answer: 0,
  explain: `**Đáp án đúng: {{exceptionallyCompose}} (Java 12+).**

### Hai họ hàm phục hồi khác nhau ở kiểu trả về
- {{exceptionally(fn)}} nhận lỗi ở đầu vào và hàm của nó phải trả về **giá trị cuối cùng** (kiểu T). Nó hợp với phương án dự phòng đồng bộ, rẻ: trả chuỗi mặc định, đọc từ cache. Nếu hàm trả về một CompletableFuture, kiểu kết quả bị lồng thành CF của CF — sai ý đồ.
- {{exceptionallyCompose(fn)}} (từ Java 12) nhận lỗi ở đầu vào nhưng hàm trả về một **CompletionStage** (thường là CompletableFuture của lời gọi dự phòng). Thư viện tự "phẳng hóa" (giống {{thenCompose}} ở nhánh thành công): kết quả cuối lấy từ future dự phòng, không lồng lớp. Đây chính là bản dành cho phục hồi bất đồng bộ.
- Lưu ý về tham số lỗi: {{ex}} **không phải lúc nào cũng** là {{CompletionException}}. Nếu bước trước ném exception trong thân hàm, {{ex}} thường là {{CompletionException}} bọc lỗi gốc nên lấy bằng {{ex.getCause()}}; còn nếu future được hoàn thành lỗi trực tiếp (ví dụ {{failedFuture(ex)}} hay {{completeExceptionally(ex)}}), {{ex}} chính là exception gốc và {{getCause()}} sẽ là {{null}} (đã kiểm chứng cả hai trường hợp trên JDK 17). Muốn lấy lỗi thật để phân loại xử lý, hãy bóc lớp {{CompletionException}} nếu có thay vì cứ mặc định gọi {{getCause()}}.

### Vì sao các phương án còn lại sai
- **{{exceptionally}} trả future**: chạy được nhưng kết quả là CF<CF<String>>, người dùng cuối phải join hai lớp và rất dễ nhầm khi bảo trì.
- **{{thenApply}}**: chỉ chạy khi giai đoạn trước **thành công**. Bước chính lỗi thì thenApply bị bỏ qua hoàn toàn, dự phòng không bao giờ được gọi — sai cả về điều kiện lẫn kiểu lồng lớp.
- **{{handle}} trả future**: {{handle}} cũng yêu cầu hàm trả giá trị cuối (kiểu T); trả future vào thì lồng lớp tương tự exceptionally. {{handle}} mạnh ở chỗ xử lý được cả hai nhánh thành công/lỗi trong một hàm, nhưng không tự phẳng hóa.

> Senior tip: vế thành công dùng {{thenCompose}} để phẳng hóa, vế thất bại dùng {{exceptionallyCompose}} — hai hàm này là một cặp. Khi phục hồi dự phòng cũng có thể thất bại, hãy nối tiếp thêm một {{exceptionally}} đồng bộ ở cuối làm chốt chặn trả giá trị mặc định, thay vì để lỗi dự phòng lan ra caller.`,
},
{
  id: 'qz-concurrency-112', topic: 'concurrency', level: 'senior', multi: true,
  q: `Với {{ConcurrentHashMap}}, hàm remapping (hàm tính lại giá trị mới từ giá trị cũ) truyền vào {{compute}} / {{computeIfAbsent}} có những cơ chế ít người để ý. Những phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Nếu remapping function ném RuntimeException, entry của key đó bị xóa ngay để lần đọc sau không thấy dữ liệu cũ`,
    `Nếu remapping function ném exception, exception lan thẳng ra cho caller (không bọc thêm) và mapping cũ của key được giữ nguyên; key chưa có thì vẫn vắng mặt sau khi ném`,
    `Bên trong remapping function được tự do gọi {{compute}} cho chính key đó trên cùng map như gọi từ bên ngoài`,
    `Trong lúc remapping chạy, khóa của bin (ngăn) chứa key đang được giữ nên các cập nhật cùng bin phải chờ; remapping phải ngắn và không làm I/O chậm`,
    `Remapping function trả {{null}} sẽ lưu một value null vào entry của key`
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: (B) ném exception thì giữ nguyên mapping cũ; (D) remapping chạy khi đang giữ khóa bin nên phải ngắn.**

### Vì sao hai phát biểu này đúng
- **Ném exception → không đổi mapping**: {{compute}} tính giá trị mới bằng remapping function rồi mới quyết định ghi hay xóa. Nếu hàm ném RuntimeException giữa chừng, bước ghi không bao giờ tới: exception lan thẳng cho caller (RuntimeException không bị bọc lại), entry cũ giữ nguyên giá trị, key chưa có thì vẫn chưa có. Đã kiểm chứng trên JDK 17: đặt a=5 rồi compute ném IllegalStateException thì a vẫn bằng 5. Đây là tính "tất cả hoặc không gì" ở mức một key.
- **Khóa bin trong lúc tính**: để thao tác đọc-cũ-tính-mới-ghi là nguyên tử trên một key, ConcurrentHashMap phải giữ khóa của bin chứa key suốt thời gian remapping function chạy. Cập nhật key khác cùng bin, hoặc resize bảng, đều phải xếp hàng chờ. Hệ quả thực hành: remapping function phải ngắn, không gọi cơ sở dữ liệu/API chậm, không ngủ.

### Vì sao các phát biểu còn lại sai
- **"Ném thì xóa entry"**: sai như phân tích trên — ném exception là hủy giao dịch cho key đó, mapping cũ còn nguyên. Muốn xóa thật sự phải chủ động trả {{null}}.
- **"Tự do gọi compute cùng key bên trong remapping"**: gọi đệ quy vào chính map đang bị khóa bin sẽ đổ vỡ: bản thân ConcurrentHashMap phát hiện và ném {{IllegalStateException}} với thông báo "Recursive update" (đã kiểm chứng trên JDK 17 với computeIfAbsent gọi put cùng key), hoặc treo chờ khóa. Remapping function tuyệt đối không được sửa chính map đó.
- **"Trả null thì lưu value null"**: ConcurrentHashMap cấm value null; trả null mang ý nghĩa đặc biệt là **xóa entry** (hoặc không tạo entry nếu chưa có).

> Senior tip: khi cần nạp dữ liệu chậm theo key, đừng nhét lời gọi I/O vào remapping function — hãy nạp ở ngoài rồi mới compute phần tăng/giảm thuần túy, hoặc dùng mẫu cache chứa CompletableFuture để nhiều thread cùng chờ một lần nạp. Và luôn đặt phần validation rẻ ở đầu remapping function: phần còn lại gần như không nên ném exception, vì người gọi khó đoán trạng thái entry sau khi một nửa logic đã chạy.`,
},
{
  id: 'qz-concurrency-113', topic: 'concurrency', level: 'senior',
  q: `Một registry giữ danh sách listener trong khối {{synchronized (registry)}}: thread dispatch vừa giữ khóa registry vừa gọi {{listener.onEvent(e)}} cho từng listener. Một listener xử lý đơn hàng lại gọi orderService khóa thêm {{orderLock}}. Trong khi đó thread khác đang giữ {{orderLock}} lại gọi registry để lấy snapshot, cần khóa registry. Thỉnh thoảng cả hai thread treo vĩnh viễn; thread dump thấy mỗi thread giữ một khóa và chờ khóa của đối phương. Nguyên nhân gốc và cách sửa đúng nhất là gì?`,
  options: [
    `Hai thread dùng chung một object nên synchronized tự gây deadlock; đổi object khóa sang chuỗi khác là hết`,
    `Listener đăng ký trùng lặp khiến vòng lặp thông báo chạy vô hạn và tự khóa nhau`,
    `Gọi code ngoài (callback) trong lúc đang giữ khóa tạo vòng chờ tròn: một bên giữ registry chờ orderLock, một bên giữ orderLock chờ registry; sửa bằng cách chụp snapshot danh sách trong khóa ngắn rồi nhả khóa mới gọi callback ("open call")`,
    `Tăng thời gian chờ khóa của synchronized hoặc đặt thêm nhịp chờ (sleep) giữa hai khóa là đủ để tự hết deadlock`
  ],
  answer: 2,
  explain: `**Đáp án đúng: gọi alien code (code ngoài không kiểm soát) trong lúc giữ khóa → vòng chờ tròn.**

### Điều gì xảy ra từng bước
- **Alien code** là đoạn code do bên khác viết mà bạn không kiểm soát thứ tự khóa bên trong nó — ở đây là thân hàm {{onEvent}} của listener nghiệp vụ, vốn tự khóa thêm {{orderLock}}.
- Thread dispatch: giữ khóa registry → gọi listener → listener xin orderLock. Thread xử lý đơn: giữ orderLock → xin khóa registry để chụp snapshot. Mỗi bên giữ một khóa và chờ khóa của bên kia: đúng mô hình vòng chờ tròn (circular wait) của deadlock — không bên nào nhả được vì không bên nào tiến được.
- Vấn đề không nằm ở "dùng synchronized" hay "object khóa nào", mà ở việc **thứ tự nắm giữ hai khóa bị đảo ngược qua callback**. synchronized của một object là khóa hồi quy (reentrant) cho cùng thread, nhưng không cứu được hai thread nắm hai khóa theo hai thứ tự khác nhau.

### Cách sửa chuẩn
- Chụp snapshot danh sách listener trong khóa **ngắn**, nhả khóa, rồi mới gọi callback ngoài khóa (nguyên tắc "open call" — gọi code ngoài khi không cầm khóa):
~~~java
List<Listener> copy;
synchronized (registry) { copy = List.copyOf(listeners); }
for (Listener l : copy) l.onEvent(e);   // không còn giữ khóa nào
~~~
- Đánh đổi cần ghi rõ: listener đăng ký sau lúc chụp snapshot sẽ không nhận sự kiện lần này — chấp nhận được trong hầu hết hệ thống thông báo, và nên ghi vào tài liệu của registry.

### Vì sao các phương án còn lại sai
- **"Đổi object khóa"**: đổi tên/đối tượng khóa không thay đổi thứ tự nắm giữ hai khóa; vòng tròn vẫn hình thành.
- **"Listener trùng lặp"**: trùng lặp gây thông báo thừa, không tạo ra trạng thái giữ-xoay-chờ của thread dump.
- **"Thêm sleep / tăng thời gian chờ"**: synchronized không có tham số thời gian chờ, và ngủ thêm chỉ làm thay đổi xác suất gặp vòng tròn chứ không loại bỏ nó. Deadlock là lỗi logic, không phải lỗi tốc độ.

> Senior tip: quy tắc production: khối khóa chỉ chứa thao tác thuần túy trên dữ liệu của chính bạn — không gọi I/O, không ngủ, không gọi interface/callback của người khác khi đang giữ khóa. Nếu bắt buộc gọi code ngoài, hãy chụp dữ liệu cần thiết, nhả khóa, gọi, rồi khóa lại để áp dụng kết quả (và kiểm tra lại điều kiện sau khi khóa lại, vì trạng thái có thể đã đổi trong lúc nhả khóa).`,
},
{
  id: 'qz-concurrency-114', topic: 'concurrency', level: 'lead',
  q: `Service Java 21 dùng virtual thread cho mỗi request. Một bước trong request gọi thư viện nén qua JNI (giao diện với code native biên dịch từ C/C++) và lời gọi native này có lúc chặn chờ xử lý khoảng 200 ms. Đội kỹ thuật nâng JDK 21 lên Java 24 với kỳ vọng JEP 491 diệt hết pinning, nhưng throughput vẫn sụt khi nhiều request cùng vào bước JNI và các carrier thread đều bận dù CPU thấp. Đánh giá nào đúng nhất?`,
  options: [
    `JEP 491 đã sửa mọi trường hợp pinning kể cả khi ở trong native frame, nên hiện tượng còn lại chắc chắn không phải pinning`,
    `JEP 491 (Java 24) chỉ gỡ pinning cho khối {{synchronized}}; virtual thread đang ở trong native frame vẫn không unmount khỏi carrier được, nên bước JNI chặn phải được tách sang platform thread pool riêng hoặc thay bằng phương án khác, còn virtual thread vẫn dùng cho phần I/O thuần Java`,
    `Cách sửa gốc là tăng số carrier thread lên gấp nhiều lần số lõi để bù cho số request bị pin`,
    `Native method không bao giờ gây pinning vì code native chạy song song với JVM, không chiếm carrier thread`
  ],
  answer: 1,
  explain: `**Đáp án đúng: JEP 491 chỉ sửa synchronized; native frame vẫn pin carrier trên cả Java 24.**

### Pinning và unmount là gì
- **Virtual thread** (thread ảo nhẹ, Java 21) chạy trên một số ít **carrier thread** (platform thread thật, mặc định khoảng bằng số lõi). Khi virtual thread gặp thao tác chặn quen thuộc với JVM (đọc socket, ngủ, chờ khóa của {{java.util.concurrent}}), JVM **unmount** nó: gỡ nó khỏi carrier để carrier phục vụ virtual thread khác. Hàng nghìn virtual thread đang chờ I/O vì thế không tốn carrier nào.
- **Pinning** là trường hợp không gỡ được: virtual thread bị "đinh" vào carrier, carrier bị chiếm suốt thời gian chặn dù CPU rảnh. Trên 8 lõi chỉ có khoảng 8 carrier, nên 8 request bị pin là hết chỗ cho mọi request khác cần carrier.
- Hai nguồn pinning kinh điển: (1) đang giữ monitor của {{synchronized}} trên JDK 21–23; (2) đang chạy trong **native frame** (đang ở bên trong lời gọi native/JNI). JVM không thể treo giữa chừng một frame native rồi chuyển tiếp để việc khác chạy, vì phần điều khiển nằm ngoài tầm kiểm soát của nó.

### JEP 491 sửa đúng cái gì
- JEP 491 (Java 24) cho phép virtual thread unmount ngay cả khi đang giữ monitor {{synchronized}} — nguồn pinning số một trên JDK 21 biến mất, và đó là lý do nâng cấp thường giúp ích lớn.
- Nhưng JEP 491 **không** đụng tới native frame: virtual thread chặn trong lời gọi JNI 200 ms vẫn giữ carrier suốt 200 ms trên cả Java 24. Nâng cấp xong mà vẫn sụt throughput đúng như kịch bản đã mô tả.

### Vì sao các phương án còn lại sai
- **"JEP 491 sửa mọi pinning"**: thổi phồng phạm vi của JEP; chỉ riêng nó đã là cải tiến lớn nhưng native vẫn còn nguyên.
- **"Tăng số carrier bù lại được"**: carrier là thread thật của hệ điều hành; phình chúng lên gấp nhiều lần số lõi thì tốn bộ nhớ stack và chi phí chuyển ngữ cảnh, biến virtual thread thành platform thread trá hình. Đó là che triệu chứng, không phải sửa gốc, và trần vẫn là số carrier chứ không phải vô hạn.
- **"Native không chiếm carrier"**: ngược sự thật — native frame chạy **ngay trên** chính carrier thread đó.

> Senior tip: khi đo pinning trên production, xem sự kiện JFR {{jdk.VirtualThreadPinned}} kèm stack để biết pinning xảy ra ở đâu (monitor hay native, trong code của bạn hay trong thư viện). Với đoạn native chặn không tránh được, hãy bọc nó trong một platform thread pool có giới hạn riêng (bulkhead) và bắt buộc đặt timeout, để phần native chậm không kéo theo toàn bộ luồng request của virtual thread.`,
},
{
  id: 'qz-concurrency-115', topic: 'concurrency', level: 'senior', multi: true,
  q: `Class cấu hình có hai trường đều khai báo volatile: {{volatile int timeoutMs}} và {{volatile int maxRetry}}. Thread reload gán timeoutMs mới rồi mới gán maxRetry mới. Thread request đọc timeoutMs trước rồi đọc maxRetry để gọi API. Dù cả hai đều volatile, request thỉnh thoảng dùng cặp lẫn lộn: timeout mới đi cùng retry cũ. Những phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Hai lần đọc volatile liên tiếp tạo thành một snapshot nguyên tử của cả hai trường nên cặp đọc được luôn nhất quán`,
    `Volatile chỉ bảo đảm từng trường riêng lẻ (mỗi trường đều được thấy giá trị mới nhất và không bị sắp xếp lại lệch thứ tự với nhau theo chiều ghi-đọc), chứ không gộp hai trường thành một giao dịch; reload xen giữa hai lần đọc của request là thấy cặp lẫn cũ/mới`,
    `Đã volatile cả hai trường thì thread đọc luôn thấy cả hai giá trị mới cùng lúc, vì mỗi lần ghi volatile đều làm trống bộ nhớ đệm của mọi thread`,
    `Đóng gói cả hai giá trị vào một object cấu hình immutable rồi publish qua một volatile reference duy nhất cho snapshot nhất quán: request chỉ cần một lần đọc volatile vào object đó`
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: (B) volatile bảo đảm từng trường, không bảo đảm cả cặp; (D) một volatile reference tới object immutable cho snapshot nguyên tử.**

### Vì sao cặp lẫn vẫn xảy ra dù cả hai đều volatile
- Volatile có hai bảo đảm: mỗi lần đọc thấy giá trị mới nhất đã ghi của **chính trường đó**, và thứ tự ghi volatile này không bị đảo với lần đọc volatile sau đó trên cùng trường. Đó là bảo đảm cho **từng biến riêng lẻ**, không phải cho một nhóm biến.
- Timeline gây lỗi: request đọc timeoutMs **cũ** → thread reload xen vào, gán xong cả timeoutMs mới lẫn maxRetry mới → request đọc maxRetry (**mới**): cặp lẫn lộn là timeout cũ đi cùng retry mới. Chiều ngược cũng xảy ra khi reload mới ghi timeoutMs mà chưa kịp ghi maxRetry: request đọc timeout **mới** rồi đọc retry vẫn **cũ** — đúng triệu chứng "timeout mới đi cùng retry cũ". Không phép đọc volatile nào ở đây sai — lỗi nằm ở kỳ vọng "đọc hai trường là một thao tác duy nhất".

### Vì sao một volatile reference tới object immutable thì hết lỗi
- Bọc cặp giá trị trong một object bất biến (không sửa được sau khi tạo, ví dụ một record gồm timeoutMs và maxRetry), rồi chỉ giữ **một** volatile reference tới object hiện hành. Việc publish là một lần ghi volatile duy nhất.
- Request chỉ đọc đúng một lần volatile reference rồi dùng object đó cho cả hai giá trị. Nó hoặc nhận trọn object cũ, hoặc trọn object mới — không tồn tại trạng thái "một nửa" vì object bất biến không bị sửa từng phần. Reload tạo object mới hoàn toàn rồi thay tham chiếu.

### Vì sao các phát biểu còn lại sai
- **"Hai lần đọc volatile là snapshot nguyên tử"**: sai — nguyên tử là chuyện của một thao tác máy duy nhất; hai lần đọc là hai thao tác tách biệt, luôn có khe hở cho thread khác xen vào.
- **"Ghi volatile làm trống bộ nhớ đệm của mọi thread nên đọc luôn thấy cả cặp mới"**: ghi volatile đẩy giá trị mới ra bộ nhớ chính và ngăn sắp xếp lại lệnh tại điểm đó, nhưng nó không khóa cứng cả nhóm trường, cũng không ngăn thread đọc xen qua đúng khoảnh khắc reload đang diễn ra dở.

> Senior tip: nguyên tắc chung: bất biến nào gồm **nhiều trường phải nhất quán cùng nhau** thì phải đi qua một điểm đồng bộ duy nhất — một volatile reference tới snapshot bất biến, hoặc một khối synchronized ôm cả nhóm cập nhật lẫn đọc. Đừng rải volatile lên từng trường rồi kỳ vọng chúng tự động nhất quán theo cặp; đó là lỗi rất phổ biến khi "gia cố" đồng bộ cho code cũ chỉ bằng cách thêm volatile.`,
},
{
  id: 'qz-core-105', topic: 'core', level: 'senior',
  q: `Class {{Point}} và {{ColorPoint extends Point}} override {{equals}} theo kiểu {{instanceof}} (chỉ so các trường riêng). Đoạn code sau in ra gì, và điều đó vi phạm điều gì của contract equals/hashCode?
~~~java
class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }
    @Override public boolean equals(Object o) {
        return o instanceof Point p && p.x == x && p.y == y;
    }
    @Override public int hashCode() { return java.util.Objects.hash(x, y); }
}
class ColorPoint extends Point {
    final String color;
    ColorPoint(int x, int y, String color) { super(x, y); this.color = color; }
    @Override public boolean equals(Object o) {
        return o instanceof ColorPoint cp && super.equals(cp) && cp.color.equals(color);
    }
    @Override public int hashCode() { return java.util.Objects.hash(super.hashCode(), color); }
}
// main:
Point p = new Point(1, 2);
ColorPoint cp = new ColorPoint(1, 2, "đỏ");
System.out.println(p.equals(cp) + " " + cp.equals(p));
~~~`,
  options: [
    `true true — contract OK`,
    `true false — cp.equals(p) là false, BẠT ĐỐ XỨNG`,
    `false true`,
    `false false`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** In ra {{true false}}: {{p.equals(cp)}} true (ColorPoint là Point), nhưng {{cp.equals(p)}} false (Point không phải ColorPoint). Quan hệ equals **không đối xứng** → HashSet/HashMap hành vi phụ thuộc thứ tự thêm phần tử → dedupe bị bỏ sót trên production.

### Vì sao đúng
- {{p.equals(cp)}}: {{cp instanceof Point}} → true, x và y bằng nhau → true.
- {{cp.equals(p)}}: {{p instanceof ColorPoint}} → false → trả false ngay.
- Kết quả in {{true false}}, vi phạm axioms đối xứng của equals ({{a.equals(b)}} ⇒ {{b.equals(a)}}).

### Vì sao các phương án còn lại sai
- **true true — contract OK**: chỉ đúng nếu cả hai chiều đều nhận đối tượng kia; ColorPoint từ chối Point cha.
- **false true / false false**: {{p.equals(cp)}} chắc chắn true vì ColorPoint là subclasses Point.

### Ví dụ đời thực
~~~text
Set<Point> s = new HashSet<>();
s.add(cp);   // thêm ColorPoint
s.add(p);    // p.equals(cp)=true → HashSet coi p trùng cp, BỎ QUA p
// Nếu thêm p trước rồi cp: cp.equals(p)=false → cả hai đều ở lại set
~~~
Hai luồng xử lý đơn hàng khác nhau thêm theo thứ tự ngẫu nhiên → cùng dữ liệu được lưu hai lần → tính phí kép, báo cáo sai số liệu.

> Senior tip: equals của lớp cha nên kiểm tra bằng {{getClass()}} (hoặc dùng phương thức {{canEqual}} tập trung logic) để giữ đối xứng khi có subclass; entity JPA (proxy là subclass tự sinh) nên equals theo ID ổn định hơn equals theo tất cả field của đối tượng đã load đầy đủ.`
},
{
  id: 'qz-core-106', topic: 'core', level: 'mid',
  q: `Bạn muốn mã hoá số thẻ trước khi ghi log. Đoạn code sau chạy xong thì log ghi gì?
~~~java
String card = "4111-2222-3333-4444";
card.replace("4111", "****");
System.out.println(card);
~~~`,
  options: [
    `4111-2222-3333-4444`,
    `****-2222-3333-4444`,
    `****-****-****-****`,
    `Lỗi compile`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** String **immutable** — object tạo xong không bao giờ thay đổi nội dung. {{replace(...)}} trả về một String mới đã thay thế, nhưng code quên gán lại cho {{card}}, nên biến vẫn trỏ object gốc và log in ra số thẻ đầy đủ: rò rỉ thông tin nhạy cảm.

### Vì sao đúng
- Mọi thao tác trên String ({{replace}}, {{concat}}, {{substring}}, {{toUpperCase}}, {{trim}}…) tạo String mới; object cũ giữ nguyên.
- {{card.replace("4111", "****")}} tạo String mới {{****-2222-3333-4444}} rồi **bỏ đi** vì không gán vào biến nào.
- {{System.out.println(card)}} in object gốc → số thẻ đầy đủ.

### Vì sao các phương án còn lại sai
- ******-2222-3333-4444**: đúng nếu viết {{card = card.replace(...)}}, nhưng code không gán lại.
- **Lỗi compile**: replace trả String, không gán vẫn compile được.

> Senior tip: bất cứ chỗ nào cần "mã hoá chỗ lại" trước khi log/lưu, nhớ gán kết quả, hoặc tốt hơn đừng lấy toàn bộ số thẻ vào bộ nhớ — dùng token/mask ngay ở ranh giới nhập liệu. String immutable nghĩa là "sửa chuỗi" là tạo chuỗi mới, không phải sửa chỗ đứng.`
},
{
  id: 'qz-core-107', topic: 'core', level: 'mid',
  q: `Bộ đếm kiểm tra số đơn đã xử lý. Đoạn code sau in ra gì, và tại sao có thể ngốn exception trên production khi khóa chưa có?
~~~java
Map<String, Integer> count = new HashMap<>();
count.put("orders", 100);
System.out.println(count.get("orders") == 100);
System.out.println(count.get("missing") == 100);
~~~`,
  options: [
    `true, true`,
    `true, false`,
    `true, rồi ném NullPointerException`,
    `false, false`,
  ],
  answer: 2,
  explain: `**Tóm tắt:** Lần đầu true vì Integer 100 nằm trong cache (-128..127) và unboxing thành 100. Lần hai {{count.get("missing")}} trả {{null}}, tự động unboxing null → **NullPointerException**.

### Vì sao đúng
- {{count.get("orders")}} trả Integer 100; {{== 100}} trigger unboxing {{intValue()}} → 100 == 100 → true. Cùng với Integer cache nên cả {{==}} tham chiếu và giá trị đều khớp, nhưng tại đây quan trọng là unboxing thành primitive.
- {{count.get("missing")}} trả null vì khóa không tồn tại. Dịch {{null == 100}} thành {{null.intValue() == 100}} → gọi method trên null → NPE.

### Vì sao các phương án còn lại sai
- **true, false**: unboxing null không thành false; nó ném exception trước khi so sánh.
- **false, false**: Integer 100 trong cache và unboxing đúng giá trị → true.

### Ví dụ đời thực
~~~text
// monitoring code
if (metrics.get("failedLogin") == 1000) { sendAlert(); } // NPE khi khóa chưa có, bỏ qua cảnh báo
~~~
Production: metric chưa có → NPE làm bỏ qua toàn bộ block cảnh báo → sự cố không được thông báo.

> Senior tip: đừng so sánh {{map.get(key) == intLiteral}} trực tiếp. Dùng {{map.getOrDefault(key, 0) == 100}} hoặc kiểm tra null trước; với wrapper, dùng {{equals}} khi so sánh tham chiếu có ý nghĩa.`
},
{
  id: 'qz-core-108', topic: 'core', level: 'senior', multi: true,
  q: `Stream xử lý file log, đoạn code sau không compile. Những phát biểu nào đúng? (Chọn 2)
~~~java
List<String> files = List.of("a.log", "b.log");
files.stream().map(file -> {
    return Files.readString(Path.of(file)); // IOException: checked exception
});
~~~`,
  options: [
    `Lambda không được ném IOException vì Function.apply không khai báo throws`,
    `Method ném/gọi code ném checked exception bắt buộc try/catch hoặc throws`,
    `RuntimeException cũng phải khai báo throws mới được ném`,
    `Stream tự động gói checked exception thành UncheckedIOException`,
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Checked exception (IOException…) phải được xử lý tại compile time: try/catch hoặc khai báo throws. Functional interface như {{Function.apply()}} không có {{throws}} → lambda-body ném checked là lỗi biên dịch. Stream **không** tự động biến checked thành unchecked.

### Vì sao đúng
- A: {{Files.readString}} ném IOException; target type của lambda là {{Function<String, String>.apply}} không có {{throws}} → compiler báo "unreported exception IOException; must be caught or declared to be thrown".
- B: Quy tắc ngôn ngữ: checked exception = Exception trừ RuntimeException và Error → bắt buộc xử lý. Unchecked (RuntimeException, Error) ném được thoải mái, không bắt buộc declares.

### Vì sao các phương án còn lại sai
- **RuntimeException cũng phải khai báo throws**: sai — unchecked exception ném được mà không declares.
- **Stream tự động gói thành UncheckedIOException**: sai — Stream không làm vậy; code không compile, bạn phải tự bọc trong try/catch và ném lại UncheckedIOException.

### Ví dụ đời thực
~~~text
ETL job đọc danh sách file trong stream, xử lý mỗi file. Vì code không compile, dev "tiện lợi" đổi sang catch-empty bên trong lambda → lỗi file bị nuốt, báo cáo thiếu hàng triệu dòng, phát hiện sau khi kwartal kết thúc.
~~~

> Senior tip: cần nhiều checked exception trong stream thì viết helper {{unchecked(Supplier<T>)}} ném lại dưới dạng RuntimeException, hoặc xử lý ngay bên trong lambda và log lỗi từng file thay vì làm toàn bộ job thất bại.`
},
{
  id: 'qz-core-109', topic: 'core', level: 'lead',
  q: `try-with-resources đảm bảo đóng resource, nhưng exception từ close() có thể thay đổi kết quả trả về. Đoạn code sau in ra gì / ném gì?
~~~java
static String process() {
    try (Resource r = new Resource()) {
        return "ok";
    }
}
// Resource.close() ném IOException("disk full")
~~~
Với main gọi {{process()}} trong try/catch, kết quả quan sát được là gì?
~~~java
try { System.out.println(process()); } catch (Exception e) { System.out.println(e.getClass().getSimpleName()); }
~~~`,
  options: [
    `in ok, exception close bị bỏ qua`,
    `in IOException, giá trị "ok" bị hủy`,
    `in ok rồi sau đó IOException`,
    `Lỗi compile vì close throws checked`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** Nếu try block kết thúc bình thường và trả về giá trị V, JVM vẫn gọi {{close()}} sau; nếu {{close()}} ném exception, exception đó **lan lên caller và giá trị V bị hủy** — không in được "ok".

### Vì sao đúng (quy tắc JLS try-with-resources)
1. Thân try chạy {{return "ok"}} → chuẩn bị kết quả V = "ok".
2. Rồi mới gọi {{r.close()}} → ném IOException("disk full").
3. Vì try hoàn tất bình thường, exception từ close **không được gắn là suppressed**; nó thay thế hoàn toàn kết quả → IOException lan lên, main in {{IOException}}.

### Vì sao các phương án còn lại sai
- **in ok, exception close bị bỏ qua**: chỉ đúng khi try block **không** ném và close cũng không ném. Close ném thì ghi đè kết quả.
- **in ok rồi sau đó IOException**: Java chỉ ném một exception tại một thời điểm; "ok" không đi kèm exception.
- **Lỗi compile**: {{close()}} throws IOException được try-with-resources xử lý, không phải lỗi compile.

### Ví dụ đời thực
~~~text
public boolean placeOrder(...) { try (Connection c = ...) { return true; } }
// close connection thất bại (mất mạng) → caller nhận IOException, chẳng còn biết đơn hàng đã ghi DB hay chưa
~~~
Code chi nhánh thành công nhưng lại ném exception do đóng resource sau cùng thất bại → gọi giả thấy thất bại và có thể retry đơn hàng → xử lý kép.

> Senior tip: xử lý exception từ close() riêng (ví dụ try/catch trong finally hoặc log suppressed) và đừng để return value phụ thuộc vào close thành công. Khi close có thể thất bại, cân nhắc ghi log và trả về kết quả nghiệp vụ đã tính xong.`
},
{
  id: 'qz-core-110', topic: 'core', level: 'senior', multi: true,
  q: `Viết utility copy dữ liệu giữa các danh sách số. Những phát biểu nào đúng về wildcard? (Chọn 2)
~~~java
List<? extends Number> ext = new ArrayList<Integer>();
// ext.add(Integer.valueOf(5));   // dòng A: compile lỗi
Number n = ext.get(0);             // dòng B: OK

List<? super Integer> sup = new ArrayList<Number>();
sup.add(Integer.valueOf(5));       // dòng C: OK
Object o = sup.get(0);             // dòng D: OK
~~~`,
  options: [
    `Dòng A compile được vì Integer là con của Number`,
    `Dòng B OK: get() trả Number; ext không add được gì ngoài null`,
    `Dòng C OK: add Integer được; get() chỉ gán cho Object được`,
    `sup.add("5") (String) cũng được vì List<? super Integer>`,
  ],
  answer: [1, 2],
  explain: `**Tóm tắt:** PECS: Producer Extends, Consumer Super. {{? extends Number}} = chỉ đọc an toàn (trả Number, không thêm gì ngoài null); {{? super Integer}} = chỉ ghi an toàn (thêm Integer được, đọc ra chỉ biết là Object).

### Vì sao đúng
- B: {{ext}} có thể chứa Integer, Double, … chưa biết chính xác → add bất cứ gì đều rủi ro kiểu (trừ null), chỉ get() ra thành Number.
- C: {{sup}} chắc chắn là danh sách có thể chứa Integer → add Integer an toàn; get() chỉ có thể gán cho Object vì thực thể nào cũng được.

### Vì sao các phương án còn lại sai
- **Dòng A compile được vì Integer là con của Number**: wildcard {{? extends}} không cho add (trừ null) vì compiler không biết subtype cụ thể nào.
- **sup.add("5") (String) cũng được vì List<? super Integer>**: {{? super Integer}} nghĩa là Integer hoặc super-class của Integer (Number, Object) — String không phải.

### Ví dụ đời thực
~~~text
Viết method merge(List<? extends Number> src, List<? super Number> dst): đọc từ src, ghi vào dst — đúng PECS. Đảo ngược thì add vào src hoặc gán get() của dst thành Number đều bị lỗi compile, và đó là điều tốt: compiler chặn bug trước khi chạy.
~~~

> Senior tip: PECS dùng cho **tham số API**, không dùng làm kiểu trả về. Nếu method trả {{List<? extends Number>}} caller cũng khó dùng; hãy trả kiểu cụ thể hoặc Stream.`
},
{
  id: 'qz-core-111', topic: 'core', level: 'mid',
  q: `Static method bị "ghi đè" trong subclass thực ra là method hiding — gọi qua biến kiểu cha vẫn chạy bản cha. Đoạn code in ra gì?
~~~java
class Base {
    static void log(String msg) { System.out.print("Base:" + msg); }
}
class Child extends Base {
    static void log(String msg) { System.out.print("Child:" + msg); }
}
// main:
Base b = new Child();
b.log("x");
Child c = new Child();
c.log("x");
~~~`,
  options: [
    `Base:xBase:x`,
    `Child:xChild:x`,
    `Lỗi compile: subclass không được khai báo lại static method`,
    `Base:xChild:x`,
  ],
  answer: 3,
  explain: `**Tóm tắt:** Static method liên kết theo **kiểu khai báo của biến tại compile time** (static binding), không phải runtime type của object. Child.log "Ẩn" Base.log (hiding), không phải override.

### Vì sao đúng
- {{b}} khai báo kiểu Base → gọi {{Base.log}} → in {{Base:x}}, bất kể object thực sự là Child.
- {{c}} kiểu Child → gọi {{Child.log}} → in {{Child:x}}.

### Vì sao các phương án còn lại sai
- **Base:xBase^x / Child:xChild^x**: bỏ qua sự khác biệt kiểu biến vs runtime object.
- **Lỗi compile**: static method cùng tên trong subclass là hợp lệ (hiding); chỉ instance method mới có override.

### Ví dụ đời thực
~~~text
Framework cung cấp Utils.log() static; dev viết subclass UtilsProd ghi đè static log. Code khác vẫn gọi Utils.log() (kiểu Utils) → log vẫn đi bản đầu, file log production không có thông tin mới, debug mấy giờ vẫn không thấy lý do.
~~~

> Senior tip: tránh static method cùng tên trong inheritance; dùng instance method polymorph hoặc composition. Static method không thể polymorphic.`
},
{
  id: 'qz-core-112', topic: 'core', level: 'mid',
  q: `Java pass-by-value áp dụng cho mảng (mảng là object): mutate phần tử thì caller thấy, gán lại tham chiếu thì không. Đoạn code in ra gì?
~~~java
int[] ids = {1, 2, 3};
m(ids);
System.out.println(java.util.Arrays.toString(ids));
static void m(int[] x) {
    x[0] = 99;   // mutate nội dung
    x = new int[] {7, 8}; // gán lại tham chiếu cục bộ
}
~~~`,
  options: [
    `[7, 8, 3]`,
    `[1, 2, 3]`,
    `[99, 2, 3]`,
    `[99, 8, 3]`,
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{x}} nhận bản sao của tham chiếu mảng. {{x[0] = 99}} viết vào cùng object mảng → caller thấy. {{x = new int[...]}} chỉ làm biến cục bộ {{x}} trỏ mảng mới → {{ids}} của caller không đổi.

### Vì sao đúng
- Bước 1: {{x}} và {{ids}} trỏ cùng mảng {{[1, 2, 3]}}; {{x[0] = 99}} → mảng thành {{[99, 2, 3]}}.
- Bước 2: {{x}} trỏ sang mảng mới (gán lại tham chiếu cục bộ bằng mảng mới); {{ids}} vẫn trỏ mảng cũ.
- {{java.util.Arrays.toString(ids)}} in {{[99, 2, 3]}}.

### Vì sao các phương án còn lại sai
- **[7, 8, 3]**: nhầm gán tham chiếu local với thay đổi mảng gọi.
- **[1, 2, 3]**: quên rằng {{x[0] = 99}} mutate object dùng chung.
- **[99, 8, 3]**: hỗn hợp hai sai lầm trên.

> Senior tip: muốn method "thay thế" nội dung danh sách cho caller thì mutate trong chỗ (clear + addAll) hoặc trả về mảng/mới list rồi caller gán lại. Không gán lại tham số và mong caller thấy.`
},
{
  id: 'qz-core-113', topic: 'core', level: 'senior',
  q: `StringBuilder **không** override equals → equals mặc định là so sánh tham chiếu (identity). Dùng HashSet để khử trùng nội dung builder sẽ thất bại. Đoạn code in ra gì?
~~~java
Set<StringBuilder> set = new HashSet<>();
StringBuilder a = new StringBuilder("log-error");
StringBuilder b = new StringBuilder("log-error");
set.add(a);
set.add(b);
System.out.println(set.size());
~~~`,
  options: [
    `2`,
    `1`,
    `0`,
    `Lỗi compile`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** StringBuilder không override equals/hashCode → equals mặc định của Object so sánh {{this == obj}}. Hai builder có nội dung giống hệt vẫn là hai object khác nhau → HashSet giữ cả hai, size = 2.

### Vì sao đúng
- {{a}} và {{b}} là hai instance riêng, có identity khác nhau.
- HashSet.add tra cứu bằng hashCode + equals; equals mặc định trả false cho hai object khác nhau → cả hai được thêm.
- In ra {{2}}.

### Vì sao các phương án còn lại sai
- **1**: chỉ đúng nếu equals so sánh nội dung (như String) — StringBuilder không làm vậy.
- **0**: HashSet không từ chối phần tử trùng kiểu này.
- **Lỗi compile**: StringBuilder là phần tử hoàn toàn hợp lệ.

### Ví dụ đời thực
~~~text
Dedupe message log bằng HashSet<StringBuilder> để không ghi lỗi lặp lại → cả hai builder khác instance nên vẫn ghi duplicate, log sa chứng thành đống rác, team bỏ lỡ sự cố thật bị ngân kín bởi thông báo lặp.
~~~

> Senior tip: cần dedupe theo nội dung thì chuyển sang String ({{builder.toString()}}) trước khi bỏ vào HashSet, hoặc dùng LinkedHashSet<String>. Đối với value object, dùng record có equals/hashCode tự sinh.`
},
{
  id: 'qz-core-114', topic: 'core', level: 'senior',
  q: `TreeSet dùng comparator/natural ordering để sắp xếp, không dùng equals. Thêm null vào TreeSet<Integer> có natural ordering sẽ xảy ra gì?
~~~java
Set<Integer> ids = new TreeSet<>();
ids.add(100);
ids.add(null); // natural ordering gọi compareTo(null)
System.out.println("không xảy ra exception");
~~~`,
  options: [
    `In "không xảy ra exception"`,
    `Ném NullPointerException khi add(null)`,
    `null nằm đầu set, in thông báo`,
    `Lỗi compile`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** TreeSet với natural ordering sắp xếp bằng Comparable.compareTo. {{compareTo(null)}} → NullPointerException, nên {{add(null)}} ném NPE ngay (TreeMap cũng vậy: null key với natural ordering bị cấm).

### Vì sao đúng
- {{Integer.compareTo(Integer)}} được gọi với đối số null → NPE.
- Exception ném trước khi phần tử nào được thêm → sau câu {{add(null)}} sẽ không chạy tiếp, in thông báo không đạt.

### Vì sao các phương án còn lại sai
- **In "không xảy ra exception"**: {{add(null)}} đã ném exception, chương trình không đến dòng in.
- **null nằm đầu set**: TreeSet không cho null natural ordering; chỉ TreeSet với comparator tuỳ chỉnh xử lý null được (và vẫn rủi ro).
- **Lỗi compile**: add(Object) chấp nhận null kiểu-wise, lỗi nằm ở runtime.

### Ví dụ đời thực
~~~text
Thu thập ID đơn hàng vào TreeSet<Integer> để sắp xếp và xử lý theo thứ tự. Một đơn có ID null do bug upstream → NPE làm mất toàn bộ batch thay vì bỏ qua đơn đó.
~~~

> Senior tip: đừng cho null vào TreeSet/TreeMap natural ordering; lọc null trước khi thêm, hoặc dùng Comparator nulls-first/lasts ({{Comparator.nullsFirst(Comparator.naturalOrder())}}). HashSet thì chấp nhận một null key.`
},
{
  id: 'qz-modern-081', topic: 'modern', level: 'senior',
  q: `Tập đoàn điện tử hư cấu có trụ sở ở Hàn Quốc và nhà máy ở Bắc Ninh. Một service Java 8 chạy trên máy chủ Windows đặt locale tiếng Hàn đọc file của nhà cung cấp mà không chỉ định Charset, chạy đúng nhiều năm. Nâng lên JDK 21 chạy trên Linux mà không sửa code thì tên linh kiện tiếng Hàn trong file EUC-KR hiển thị thành rác. Nguyên nhân phù hợp nhất là gì?`,
  options: [
    `Từ JDK 18 (JEP 400), charset mặc định của các API không ghi Charset là UTF-8; code cũ ngầm dựa vào MS949 của máy chủ Hàn Quốc cũ nên giờ giải mã sai bytes EUC-KR`,
    `JDK 21 tự nhận diện encoding của file nên chỉ cần tắt tính năng tự nhận diện này đi là xong`,
    `Đặt Locale mặc định của JVM là tiếng Hàn sẽ khôi phục charset mặc định MS949 trên JDK 21`,
    `File EUC-KR không đọc được trên Linux nên bắt buộc chuyển file sang UTF-8 ở máy nhà cung cấp trước`,
  ],
  answer: 0,
  explain: `**Tóm tắt:** Từ JDK 18, **JEP 400** đặt charset mặc định của mọi API không truyền Charset là **UTF-8** trên mọi hệ điều hành. Code cũ không ghi Charset nên trước đây "đúng tình cờ" nhờ máy chủ Hàn Quốc dùng MS949 làm mặc định; sang JDK 21, bytes EUC-KR bị giải mã bằng UTF-8 nên thành rác.

### Giải thích cho người mới
- **Charset** là bảng ánh xạ giữa bytes (các con số 0-255 được lưu trong file) và ký tự đọc được. UTF-8 mã hoá mỗi ký tự bằng 1-4 bytes; EUC-KR dùng 2 bytes cho các ký tự tiếng Hàn; MS949 là bản mở rộng của EUC-KR được Windows tiếng Hàn dùng làm mặc định. Cùng một dãy bytes, đọc bằng bảng khác nhau sẽ ra chữ khác nhau — file thường không tự ghi mình dùng bảng nào.
- Các API như {{new String(bytes)}}, {{bytes.getBytes()}}, {{new FileReader(file)}} khi không truyền Charset sẽ dùng charset mặc định của JVM, gọi là {{Charset.defaultCharset()}}.

### Vì sao đúng
- Trên JDK 8 máy chủ Windows locale Hàn, charset mặc định là MS949, trùng với dữ liệu nhà cung cấp nên đọc đúng dù code không ghi gì.
- JEP 400 (JDK 18) đổi quy tắc: charset mặc định luôn là UTF-8 để hành vi giống nhau trên mọi máy. Bytes EUC-KR (ví dụ hai bytes cho một ký tự Hàn) đưa vào bộ giải mã UTF-8 sẽ không khớp nên sinh ký tự rác hoặc ký tự thay thế.
- Sau JDK 18, thuộc tính hệ thống {{file.encoding}} phản ánh UTF-8, còn {{native.encoding}} mới là encoding theo hệ điều hành/locale của máy. Giá trị đặc biệt {{-Dfile.encoding=COMPAT}} tạm khôi phục hành vi cũ phụ thuộc locale/native encoding — đó chỉ là thuốc chuyển đổi, không phải cách sửa lâu dài.

### Vì sao các phương án còn lại sai
- **JDK tự nhận diện encoding**: JVM không tự đoán bảng mã của file. Ngoại lệ duy nhất là BOM ở đầu file cho vài loại UTF, còn file EUC-KR/MS949 không có dấu hiệu để nhận diện.
- **Đặt Locale tiếng Hàn**: Locale ảnh hưởng định dạng ngày/số và các thuộc tính native, nhưng từ JDK 18 charset mặc định vẫn là UTF-8 bất kể Locale.
- **Ép nhà cung cấp chuyển file sang UTF-8**: đổi được nguồn thì khỏi lỗi cho file đó, nhưng những file cũ và đối tác khác vẫn gửi EUC-KR; cách bền là code đọc phải biết bảng mã của dữ liệu mình nhận.

### Ví dụ đời thực
Nhà máy nhận file danh mục linh kiện đặt theo EUC-KR từ một đối tác cũ. Sau nâng cấp JDK, tên model tiếng Hàn thành rác trên báo cáo trong khi số liệu vẫn đúng vì là chữ số ASCII. Đối chiếu hex của file cho thấy bytes vẫn nguyên vẹn — lỗi nằm ở tầng giải mã, không phải file hỏng. Cách sửa: đọc file legacy bằng {{Files.readString(path, Charset.forName("MS949"))}} tường minh, còn file mới ghi ra dùng {{StandardCharsets.UTF_8}}.

> Senior tip: khi nâng JDK qua mốc 18, rà soát toàn bộ các lời gọi {{new String(bytes)}}, {{getBytes()}}, {{new FileReader}}, {{new InputStreamReader(...)}} không truyền Charset — chúng là nợ ẩn phụ thuộc máy chủ. Mọi ranh giới đọc/ghi file và mạng phải ghi rõ Charset, đừng dựa vào mặc định của JVM.`,
},
{
  id: 'qz-modern-082', topic: 'modern', level: 'senior', multi: true,
  q: `Một service Java 8 được nâng lên JDK 17. Lúc build xuất hiện lỗi không tìm thấy package {{javax.xml.bind}} và {{javax.xml.ws}}, còn runtime thì lấy script engine JavaScript không được nữa. Những phát biểu nào đúng về nguyên nhân và cách thay thế? (Chọn 2)`,
  options: [
    `JAXB và JAX-WS bị xoá khỏi JDK 11 theo JEP 320; cần thêm dependency Jakarta XML Binding/JAX-WS (jakarta.xml.bind-api, jakarta.xml.ws-api) kèm implementation tương ứng`,
    `Nashorn bị xoá ở JDK 15 theo JEP 372; script cũ phải chuyển sang engine ngoài như GraalJS hoặc viết lại bằng Java`,
    `JDK 17 vẫn chứa sẵn package java.xml.bind trong module java.xml, chỉ cần import đúng là chạy`,
    `Thêm cờ --add-modules java.xml.bind vào lệnh chạy JDK 17 sẽ khôi phục JAXB như trên JDK 8`,
    `JAXB bị xoá vì JDK 17 cấm mọi xử lý XML nên phải tự viết parser bằng tay từ đầu`,
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: JEP 320 xoá JAXB/JAX-WS ở JDK 11 nên phải thêm dependency Jakarta; JEP 372 xoá Nashorn ở JDK 15 nên script phải chuyển engine hoặc viết lại bằng Java.**

### Giải thích cho người mới
- **JAXB** (Jakarta XML Binding, trước kia là Java Architecture for XML Binding) là thư viện ánh xạ tự động giữa object Java và văn bản XML bằng annotation, ví dụ class đánh dấu {{@XmlRootElement}} thì tự chuyển thành thẻ XML và ngược lại. **JAX-WS** làm việc tương tự cho web service theo chuẩn SOAP.
- **Nashorn** là engine JavaScript chạy ngay trong JVM: chương trình Java tạo ra nó qua {{ScriptEngineManager}} rồi đưa mã JavaScript vào thực thi, thường dùng cho luật tính điểm động hay công thức cấu hình được mà không cần biên dịch lại.

### Vì sao đúng
- JEP 320 xoá các module {{java.xml.bind}} (JAXB), {{java.xml.ws}} (JAX-WS) và một số API ít dùng khác khỏi JDK 11 vì chúng đã tách thành các dự án Jakarta EE độc lập. Spring Boot 3 và JDK 17 mang sẵn bản Jakarta: thêm {{jakarta.xml.bind:jakarta.xml.bind-api}} cùng implementation như JAXB runtime của GlassFish là dùng lại được.
- Nashorn bị deprecated ở JDK 11 (JEP 335) rồi bị xoá hẳn ở JDK 15 (JEP 372), kể cả công cụ dòng lệnh {{jjs}} đi kèm. Đường thay thế thực tế: nhúng engine ngoài như GraalJS và gọi qua JSR 223, hoặc dịch logic script sang Java thuần.

### Vì sao các phương án còn lại sai
- **JDK 17 vẫn chứa java.xml.bind**: module đã bị loại khỏi hình ảnh JDK, không còn package nào để import; lỗi build "package does not exist" là vì vậy.
- **--add-modules khôi phục JAXB**: cờ này chỉ bật các module **có sẵn** trong JDK. Module không còn tồn tại trong bản JDK 17 thì không bật được bằng cờ nào.
- **JDK 17 cấm XML**: JDK vẫn có parser XML chuẩn trong module {{java.xml}} (DOM, SAX, StAX). Chỉ riêng JAXB/JAX-WS được chuyển ra ngoài thành dependency Jakarta để phát triển độc lập.

### Ví dụ đời thực
Service tính chiết khấu lưu công thức dạng script trong cơ sở dữ liệu và chạy bằng Nashorn. Sau nâng cấp, {{getEngineByName("JavaScript")}} trả về null và cả luồng tính chiết khấu chết theo. Nhóm chuyển sang GraalJS cho các script nghiệp vụ cũ, đồng thời viết lại dần các script quan trọng bằng Java để có biên dịch kiểm tra và kiểm thử tự động.

> Senior tip: trước khi nâng JDK qua các mốc 11 và 17, dùng công cụ rà soát dependency (ví dụ tính năng migrate của OpenRewrite hoặc chạy thử build với JDK mới trên CI) để lập danh sách API bị xoá gồm JAXB, JAX-WS, Nashorn, CORBA. Đây là lỗi phát hiện muộn rất tốn kém nếu chỉ biết khi đã chốt lịch phát hành.`,
},
{
  id: 'qz-modern-083', topic: 'modern', level: 'lead',
  q: `Một thư viện cũ xuất bản năm 2019 dùng reflection để đọc các trường private bên trong class của chính JDK (deep reflection). Chạy trên JDK 11 vẫn ổn, nhưng nâng lên JDK 17 thì ném {{InaccessibleObjectException}}. Cách xử lý nào đúng theo thứ tự ưu tiên?`,
  options: [
    `Bắt exception rồi nuốt lỗi đi, để thư viện tự chạy tiếp với giá trị mặc định bên trong`,
    `Chỉ thêm cờ --add-exports java.base/java.util=ALL-UNNAMED là đủ cho deep reflection vào trường private`,
    `Ưu tiên nâng cấp thư viện lên bản hỗ trợ JDK 17 và dùng API công khai; trong lúc chuyển đổi dùng tạm --add-opens cho đúng package bị chặn, đồng thời dùng jdeps --jdk-internals để rà soát jar nào còn chạm JDK internals`,
    `Đặt lại cờ --illegal-access=permit như mặc định của JDK 11 trên JDK 17 để mở khoá toàn bộ`,
  ],
  answer: 2,
  explain: `**Tóm tắt:** Từ JDK 17, **JEP 403** siết chặt encapsulation: code bên ngoài không còn dùng reflection chui vào trường private của package nội bộ JDK được nữa. Cách bền là nâng thư viện dùng API công khai; {{--add-opens}} chỉ là biện pháp tạm thời có chọn lọc, còn {{jdeps --jdk-internals}} giúp tìm ra mọi jar đang vi phạm.

### Giải thích cho người mới
- **Deep reflection** là kỹ thuật gọi {{setAccessible(true)}} để đọc hoặc ghi cả field/method private của một class không thuộc quyền sở hữu của mình, "chui" qua lớp bảo vệ của ngôn ngữ.
- **JDK internals** là các class/package nội bộ phục vụ việc cài đặt của JDK (ví dụ mảng nội bộ mà danh sách dùng để chứa phần tử). Chúng không được cam kết ổn định giữa các phiên bản.
- **Strong encapsulation** (đóng gói mạnh) nghĩa là các package nội bộ không được export ra ngoài thì bị khoá: không chỉ biên dịch không truy cập được, mà cả reflection runtime cũng bị chặn.

### Vì sao đúng
- JDK 16 cảnh báo trước, JDK 17 (JEP 403) chặn hẳn: deep reflection vào package không mở của module {{java.base}} ném {{InaccessibleObjectException}}. Nhiều thư viện cũ (serialize, ánh xạ object, agent đo hiệu năng) dựa vào kỹ thuật này để thao tác nhanh với cấu trúc JDK.
- Thứ tự xử lý đúng: trước hết nâng thư viện lên bản đã dùng API công khai của JDK 17 (đây là cách triệt để); khi chưa kịp, mở tạm đúng một package bằng {{--add-opens java.base/java.util=ALL-UNNAMED}} (cú pháp module/package=mục tiêu được mở) và ghi thành nợ kỹ thuật phải trả trước lần nâng JDK sau.
- {{jdeps --jdk-internals <file.jar>}} liệt kê những lời gọi tới API nội bộ của JDK trong từng jar, giúp lập danh sách rà soát thay vì đoán mò từng lỗi runtime.

### Vì sao các phương án còn lại sai
- **Nuốt exception**: thư viện vẫn không đọc được dữ liệu nội bộ, nó chỉ im lặng chạy sai — dữ liệu bị thiếu hoặc sai mà không có tín hiệu nào.
- **--add-exports là đủ**: export chỉ mở package cho việc biên dịch và truy cập API public lúc liên kết; nó không cho phép {{setAccessible}} vào field private, đó là việc của --add-opens.
- **--illegal-access=permit**: cờ này bị loại bỏ khi JEP 403 có hiệu lực trên JDK 17; nó không tồn tại để mà đặt lại như JDK 11.

### Ví dụ đời thực
Một agent đo hiệu năng bản cũ đọc mảng phần tử nội bộ của danh sách JDK để thống kê. Sau nâng cấp, agent chết ngay khi khởi động và toàn bộ ứng dụng không lên được. Nhóm tạm mở đúng package bị chặn để khôi phục dịch vụ trong đêm, rồi lên lịch nâng agent lên bản chính thức hỗ trợ JDK 17 trong đợt phát hành tiếp theo.

> Senior tip: --add-opens là thuốc giảm đau, không phải thuốc chữa. Mỗi dòng mở tạm phải được ghi trong danh sách nợ kỹ thuật kèm mốc JDK và kiểm tra lại ở mỗi lần nâng LTS, vì JDK có thể thu hẹp tiếp những gì đang mở. Chạy {{jdeps --jdk-internals}} trong CI từ sớm rẻ hơn rất nhiều so với xử lý sự cố lúc nửa đêm.`,
},
{
  id: 'qz-modern-084', topic: 'modern', level: 'mid',
  q: `Một service Spring Boot 2.7 trên Java 11 được nâng lên Spring Boot 3.x trên Java 17. Build báo lỗi không tìm thấy symbol ở các dòng import {{javax.persistence.Entity}} và những import {{javax.*}} khác. Cần nâng cấp đúng như thế nào?`,
  options: [
    `Chỉ nâng phiên bản Spring Boot, giữ nguyên import javax.* vì Boot 3 sẽ tự dịch sang jakarta ở runtime`,
    `Thêm lại dependency javax.persistence-api bản cũ vào Boot 3 để các import cũ biên dịch được như trước`,
    `Thêm cờ --add-opens javax.persistence=ALL-UNNAMED để mở package cũ cho thư viện dùng`,
    `Đổi import sang namespace jakarta.* (jakarta.persistence, jakarta.servlet, jakarta.validation), nâng các thư viện theo Jakarta EE 9 trở lên và chạy trên JDK 17+ như Spring Framework 6 yêu cầu`,
  ],
  answer: 3,
  explain: `**Tóm tắt:** Spring Boot 3 chuyển từ Java EE sang **Jakarta EE**, trong đó toàn bộ prefix package được đổi từ {{javax.*}} thành {{jakarta.*}}. Hai tập package này khác nhau về tên nên code cũ không biên dịch được; phải đổi import và nâng thư viện đi kèm, kèm JDK 17 tối thiểu.

### Giải thích cho người mới
- **Namespace/package prefix** là phần đầu của tên package, ví dụ {{javax.persistence}} là package chứa các annotation của JPA. Khi đổi prefix thì tên đầy đủ của class đổi theo, dù logic bên trong gần như giống hệt.
- Jakarta EE là tên mới của Java EE từ phiên bản 9: dự án chuyển quyền quản trị sang cộng đồng Eclipse Foundation nên phải đổi thương hiệu từ "javax" sang "jakarta" cho mọi package.

### Vì sao đúng
- Spring Framework 6 (đi kèm Spring Boot 3) yêu cầu JDK 17 và dùng Jakarta EE 9 trở lên: entity annotation nằm ở {{jakarta.persistence.Entity}}, servlet ở {{jakarta.servlet}}, bean-validation ở {{jakarta.validation}}, annotation chung ở {{jakarta.annotation}}.
- Các thư viện nền cũng phải nâng theo: Hibernate 6 thay Hibernate 5, mọi thư viện bên thứ ba còn dùng {{javax.*}} đều phải có bản Jakarta tương ứng, nếu không sẽ lỗi biên dịch hoặc lỗi runtime không tìm thấy class.
- Ngoài code Java, các file cấu hình XML cũng dùng namespace mới của Jakarta (ví dụ khai báo persistence), cần đổi cùng đợt để tránh lỗi khó hiểu lúc khởi động.

### Vì sao các phương án còn lại sai
- **Boot 3 tự dịch ở runtime**: không tồn tại lớp dịch này. Tên class trong bytecode là chuỗi cố định; import khác tên thì biên dịch thất bại ngay từ đầu.
- **Thêm lại javax.persistence-api cũ**: hai thế hệ thư viện (javax và jakarta) không tương thích với nhau; trộn chúng vào một ứng dụng Boot 3 gây xung đột class và lỗi liên kết lúc chạy.
- **--add-opens javax.persistence**: package {{javax.persistence}} không còn nằm trong các thư viện của Boot 3 để mà mở; cờ mở chỉ tác dụng lên module/package có thật trong JDK và dependency hiện có.

### Ví dụ đời thực
Một service quản lý kho nâng từ Boot 2.7 lên 3.2. Hơn 60 file phải đổi import theo đợt, cộng với việc nâng thư viện gửi mail và báo cáo lên bản Jakarta. Nhóm làm theo trình tự: nâng JDK lên 17, đổi import bằng tìm-thay hàng loạt có rà soát, chạy toàn bộ kiểm thử tích hợp trên môi trường thử trước khi phát hành.

> Senior tip: đợt đổi javax sang jakarta là đợt đổi cơ học nhưng diện rộng: dùng tìm-thay có kiểm soát (ví dụ tính năng migrate của OpenRewrite) rồi biên dịch toàn bộ để bắt các thư viện bên thứ ba sót lại. Đừng nâng Boot 3 theo kiểu "nâng nửa vời" — trộn hai thế hệ dependency là nguồn lỗi runtime khó truy nhất.`,
},
{
  id: 'qz-modern-085', topic: 'modern', level: 'senior', multi: true,
  q: `Code cũ quản lý file handle bằng cách override {{finalize()}} để đóng file, đồng thời dùng Security Manager để sandbox các plugin không tin cậy. Khi chuyển lên JDK 17/21, những phương án thay thế nào đúng? (Chọn 2)`,
  options: [
    `Giữ nguyên finalize() và gọi System.gc() trước khi cần đóng file để ép bộ máy thu gom chạy sớm`,
    `Đóng tài nguyên một cách xác định bằng try-with-resources/AutoCloseable ngay khi dùng xong; Cleaner chỉ làm lưới an toàn cuối cùng cho tài nguyên native`,
    `Tiếp tục dựa vào Security Manager trên JDK 21 để sandbox plugin vì đây là cơ chế được khuyến nghị chính thức`,
    `Sandbox plugin bằng cách ly tiến trình/container và giới hạn quyền ở tầng hệ điều hành, vì Security Manager đã deprecated for removal từ JDK 17 (JEP 411) và bị vô hiệu hoá vĩnh viễn ở JDK 24 (JEP 486)`,
    `finalize() chạy ngay khi biến ra khỏi phạm vi sử dụng nên đảm bảo file được đóng trước khi object bị thu hồi`,
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: đóng tài nguyên bằng try-with-resources (kèm Cleaner làm lưới an toàn), và sandbox plugin bằng cách ly tiến trình/container thay cho Security Manager đã deprecated for removal.**

### Giải thích cho người mới
- **Tài nguyên native** là thứ nằm ngoài heap của Java như file handle, socket, bộ nhớ C cấp phát. Java không tự biết cách trả chúng, chương trình phải đóng tường minh.
- {{finalize()}} là phương thức của lớp {{Object}} mà bộ máy thu gom (GC) gọi trước khi thu hồi object để dọn dẹp. Số phận của nó phụ thuộc hoàn toàn vào GC.
- **Security Manager** là cơ chế của JVM kiểm tra quyền trước các thao tác nhạy cảm (đọc file, mở mạng...) dựa trên danh sách chính sách, từng được dùng để chạy code không tin cậy ngay trong cùng tiến trình.

### Vì sao đúng
- Try-with-resources đóng tài nguyên **xác định thời điểm**: khối lệnh dùng xong là đóng ngay, kể cả khi có exception. {{Cleaner}} (từ Java 9) là lưới an toàn chạy khi object không còn tham chiếu để giải phóng tài nguyên native sót lại — nó không thay thế việc đóng tường minh mà chỉ giảm hậu quả khi quên đóng.
- Security Manager bị deprecated for removal ở JDK 17 theo JEP 411: từ JDK 18 đặt nó mặc định không được phép nếu không có cờ cho phép đặc biệt, và JEP 486 ở JDK 24 vô hiệu hoá vĩnh viễn. Không có cơ chế tương đương trong JVM; cách thay thế là cách ly ở cấp tiến trình/container, user hệ điều hành riêng, giới hạn quyền ở tầng OS.

### Vì sao các phương án còn lại sai
- **Gọi System.gc() để ép dọn**: đây chỉ là gợi ý, JVM có thể bỏ qua; hơn nữa thời điểm GC chạy không xác định nên không thể dựa vào nó để đóng file đúng lúc. finalize() còn có thể không bao giờ chạy nếu chương trình kết thúc trước.
- **Security Manager vẫn được khuyến nghị trên JDK 21**: ngược lại, nó đã bị đánh dấu sắp bị loại bỏ từ JDK 17 và các phiên bản Security Manager mới đều không hỗ trợ nó như một cơ chế dài hạn.
- **finalize() chạy khi ra khỏi phạm vi**: biến ra khỏi phạm vi chỉ làm mất tham chiếu; object có thể nằm chờ thu hồi rất lâu hoặc được hồi sinh trong chính finalize(). File handle vì thế có thể giữ lâu tới mức cạn giới hạn mở file.

### Ví dụ đời thực
Một service ghi file nhật ký theo lô dùng finalize() để đóng file. Sau đợt tải cao, số file handle mở tăng dần tới khi bị hệ điều hành từ chối mở thêm ("too many open files") dù code không hề rò rỉ biến. Chuyển sang try-with-resources ở mọi điểm đọc/ghi file đã giải quyết triệt để; finalize() bị xoá khỏi code.

> Senior tip: finalize() bị deprecated for removal theo JEP 421 từ JDK 18 và không bao giờ được viết mới. Quy tắc thực tế: tài nguyên nào mở ra thì đóng bằng try-with-resources tại cùng một chỗ; Cleaner chỉ dành cho thư viện quản lý tài nguyên native và vẫn phải có đường đóng tường minh phía trên.`,
},
{
  id: 'qz-core-115', topic: 'core', level: 'mid',
  q: `Một class tiện ích dùng chung bộ định dạng ngày tháng cho toàn ứng dụng:
~~~java
private static final SimpleDateFormat FMT =
        new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
public String stamp(Date d) { return FMT.format(d); }
~~~
Khi nhiều luồng gọi đồng thời, timestamp sinh ra bị sai lệch (năm của luồng này ghép với tháng của luồng khác), thỉnh thoảng còn ném NumberFormatException. Nguyên nhân và cách sửa đúng là gì?`,
  options: [
    `Biến Date đưa vào bị nhiều luồng đọc nên hỏng dữ liệu; phải chuyển Date thành String dùng chung`,
    `SimpleDateFormat không thread-safe: format/parse dùng chung một Calendar nội bộ bị nhiều luồng sửa xen kẽ; thay bằng DateTimeFormatter bất biến dùng chung an toàn, hoặc tạo formatter mới cho từng lần dùng`,
    `Chỉ cần khai báo biến FMT là volatile là đủ vì volatile đồng bộ mọi thao tác ghi vào bộ nhớ đệm`,
    `SimpleDateFormat mặc định ở chế độ lenient nên phải tắt lenient đi là hết lỗi đa luồng`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{SimpleDateFormat}} **không thread-safe** vì bên trong nó dùng chung một đối tượng {{Calendar}} để tính toán rồi đọc kết quả ra. Nhiều luồng cùng sửa Calendar đó sẽ giẫm lên nhau. {{DateTimeFormatter}} của {{java.time}} (từ Java 8) là bất biến nên dùng chung một static là an toàn.

### Giải thích cho người mới
- **Thread-safe** nghĩa là một object dùng đồng thời từ nhiều luồng vẫn cho kết quả đúng. Object chỉ đọc dữ liệu không thay đổi thì an toàn; object có trạng thái nội bộ bị sửa qua lại thì không.
- Khi gọi {{format(...)}} hay {{parse(...)}}, {{SimpleDateFormat}} không tính trực tiếp từ tham số mà ghi các trường ngày tháng vào một {{Calendar}} nội bộ dùng chung, sắp xếp lại, rồi mới đọc ra chuỗi kết quả.

### Vì sao đúng
- Luồng A format ngày 2024-01-15: ghi năm 2024 vào Calendar chung. Luồng B xen vào ghi năm 1999 và định dạng xong. Luồng A đọc tiếp được năm 1999 nhưng tháng ngày vẫn của mình — kết quả là timestamp lai tạp của hai luồng, đúng triệu chứng mô tả.
- Với {{parse}}, hai luồng ghi/xoá trường của Calendar chung còn có thể tạo ra chuỗi số không hợp lệ nên ném lỗi phân tích.
- {{DateTimeFormatter}} là immutable: mỗi lần format/parse đều dùng dữ liệu cục bộ rồi trả kết quả mới, không có trạng thái dùng chung để giẫm lên nhau. Tạo một instance static dùng cho toàn ứng dụng là an toàn và rẻ. Cách sửa thay thế khác: tạo {{SimpleDateFormat}} mới trong mỗi lần gọi (đúng nhưng tốn chi phí tạo object), hoặc giữ mỗi luồng một bản riêng bằng {{ThreadLocal}}.

### Vì sao các phương án còn lại sai
- **Date bị hỏng**: {{Date}} đưa vào chỉ được đọc; vấn đề nằm ở Calendar nội bộ của formatter chứ không phải ở tham số.
- **volatile là đủ**: volatile chỉ đảm bảo một lần ghi/đọc biến nhìn thấy giá trị mới; nó không khoá chuỗi thao tác nhiều bước ghi-rồi-đọc vào Calendar nội bộ.
- **Tắt lenient**: lenient liên quan tới việc có chấp nhận ngày "tháng 13" hay không khi parse; nó không liên quan tới việc nhiều luồng sửa chung trạng thái nội bộ.

### Ví dụ đời thực
Log của một nhà máy ghi timestamp bằng một formatter static dùng chung. Khi số luồng xử lý tăng lên giờ cao điểm, log xuất hiện ngày tháng nằm rải rác ở nhiều năm khác nhau khiến việc truy vết sự cố trở nên khó khăn. Nhóm đổi sang một {{DateTimeFormatter}} static dùng chung gắn với {{LocalDateTime}}; lỗi biến mất mà không phải thêm bất kỳ khoá nào.

> Senior tip: mọi formatter dùng chung dạng static trong code cũ đều là ứng viên nghi phạm khi lỗi chỉ xuất hiện dưới tải đa luồng. Gặp {{SimpleDateFormat}} static trong codebase Java 8 trở lên, thay bằng {{DateTimeFormatter}} và chuyển dần {{Date}}/{{Calendar}} sang {{java.time}}; đó là sửa gốc, không phải vá triệu chứng bằng synchronized toàn cục.`,
},
{
  id: 'qz-core-116', topic: 'core', level: 'mid',
  q: `Đoạn code sau in ra gì?
~~~java
Integer a = Integer.valueOf(1000);
Integer b = Integer.valueOf(1000);
Integer c = Integer.valueOf(100);
System.out.println((a == b) + " " + a.equals(b) + " " + (c == Integer.valueOf(100)));
~~~`,
  options: [
    `true true true`,
    `false false false`,
    `false true true`,
    `Không biên dịch được vì không dùng được == cho Integer`,
  ],
  answer: 2,
  explain: `**Tóm tắt:** In ra {{false true true}}. Toán tử {{==}} với object so **địa chỉ tham chiếu** (cùng một object trong bộ nhớ hay hai object khác nhau), còn {{equals}} so giá trị bên trong. {{Integer.valueOf}} tái sử dụng object đã cache cho giá trị từ -128 đến 127, nên số 100 trùng instance còn số 1000 thì mỗi lần gọi là một object mới.

### Giải thích cho người mới
- Integer là **wrapper** của số nguyên int: nó bọc một giá trị int thành một object để đặt được vào các cấu trúc chỉ chứa object (như danh sách, map) và mang được giá trị null.
- **Cache của Integer**: khi cần tạo Integer từ số nhỏ, {{Integer.valueOf}} trả về sẵn các instance dựng từ trước cho khoảng -128..127 thay vì tạo mới. Ngoài khoảng này, mỗi lần gọi tạo một object riêng.

### Vì sao đúng
- {{a == b}}: hai lời gọi {{valueOf(1000)}} nằm ngoài khoảng cache nên tạo hai object khác nhau; == so địa chỉ nên cho false dù giá trị đều là 1000.
- {{a.equals(b)}}: equals so giá trị int bên trong hai Integer nên cho true.
- {{c == Integer.valueOf(100)}}: 100 nằm trong khoảng cache nên cả hai biến đều trỏ tới cùng một instance sẵn có, == cho true.

### Vì sao các phương án còn lại sai
- **true true true**: chỉ đúng khi cả hai đều nằm trong khoảng cache; 1000 thì không.
- **false false false**: phủ nhận cả equals lẫn trường hợp cache; equals của hai Integer cùng giá trị luôn true.
- **Không biên dịch được**: == dùng được cho mọi kiểu tham chiếu; vấn đề là ngữ nghĩa so địa chỉ của nó, không phải lỗi cú pháp.

### Ví dụ đời thực
Code cũ kiểm tra mã trạng thái bằng {{status == 200}} trong đó status là Integer lấy từ header HTTP. Trên môi trường thử, nhóm vô tình kiểm tra với mã 100 nên qua, nhưng lên production mã 200 luôn khác instance nên điều kiện không bao giờ đúng và nhánh xử lý bị bỏ qua âm thầm. Cách sửa: dùng {{Objects.equals(status, 200)}} hoặc unbox có kiểm tra null trước.

> Senior tip: không bao giờ dùng == để so sánh giá trị của wrapper (Integer, Long, Double...). Dùng {{equals}} hoặc {{Objects.equals}}; chỉ unbox thành int khi chắc chắn không null vì unbox null sẽ ném NullPointerException. Các lớp Byte, Short, Character và Long cũng có cache tương tự nên cùng một bẫy chờ sẵn.`,
},
{
  id: 'qz-core-117', topic: 'core', level: 'senior',
  q: `Code cũ dùng {{Vector}} làm danh sách đơn đặt hàng chỉ dùng nội bộ trong một method, {{Hashtable}} làm map tạm cục bộ, và {{StringBuffer}} để dựng chuỗi ngay trong method. Một đồng nghiệp đề xuất đổi cả ba sang {{ArrayList}}, {{HashMap}} và {{StringBuilder}} "cho hiện đại". Đánh giá nào đúng nhất?`,
  options: [
    `Đổi cả ba luôn giữ nguyên hành vi, kể cả khả năng chứa null và thứ tự khi lặp qua tập hợp`,
    `StringBuffer trong một method chỉ một luồng dùng có một lỗi race đang chờ xảy ra, bắt buộc đổi sang StringBuilder mới sửa được`,
    `Vector và Hashtable an toàn tuyệt đối cho cả thao tác ghép nhiều bước như kiểm tra-rồi-thêm vì mọi method của chúng đều synchronized`,
    `Các lớp này synchronized từng method từ thời kỳ đầu của Java nên gây chi phí thừa khi object chỉ dùng trong một luồng; thay bằng ArrayList/HashMap/StringBuilder khi object bị confined là hợp lý, nhưng đổi field public trong API hoặc object thực sự chia sẻ nhiều luồng cần đánh giá lại trước`,
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{Vector}}, {{Hashtable}} và {{StringBuffer}} là ba lớp từ thời Java đầu tiên, mọi method đều có đồng bộ hoá (synchronized) bên trong. Khi object chỉ sống trong một luồng (được gọi là **confined**), lớp đồng bộ đó là chi phí thừa thuần tuý nên đổi sang bản không đồng bộ là hợp lý; nhưng đổi kiểu của field công khai hay object thực sự chia sẻ nhiều luồng thì cần đánh giá lại vì hành vi và an toàn thay đổi.

### Giải thích cho người mới
- **Synchronized từng method** nghĩa là mỗi lần gọi method, hệ thống phải tranh nhau một khoá trước khi vào và nhả khoá khi ra. Khi chỉ có một luồng dùng thì khoá này không bảo vệ được gì thêm mà vẫn tốn thời gian quản lý.
- **Confined** nghĩa là object chỉ được một luồng chạm tới trong toàn bộ vòng đời của nó (ví dụ biến cục bộ trong một method). Object confined không có race để mà sửa.
- {{StringBuilder}} có cùng cách sử dụng với {{StringBuffer}} (append chuỗi, không tạo chuỗi mới mỗi lần nối) nhưng bỏ đồng bộ hoá từng thao tác.

### Vì sao đúng
- Ba cặp thay thế giữ nguyên phần lớn hành vi cốt lõi: Vector/ArrayList đều là danh sách có thứ tự theo chỉ số; Hashtable/HashMap đều là map theo khoá; StringBuffer/StringBuilder đều append hiệu quả. Với object confined, bỏ synchronized chỉ còn lại lợi ích tốc độ, không mất an toàn vì vốn không có luồng thứ hai.
- Nhưng có các điểm hành vi khác nhau cần kiểm tra trước khi đổi: Hashtable cấm cả khoá null lẫn giá trị null (ném NullPointerException) trong khi HashMap cho phép một khoá null và nhiều giá trị null. Vector tăng dung lượng gấp đôi mỗi lần hết chỗ còn ArrayList tăng theo hệ số nhỏ hơn, ảnh hưởng bộ nhớ với tập lớn.
- Nếu kiểu của field là một phần của API công khai (field public, chữ ký method, hoặc được ghi xuống đĩa dạng serialize), đổi kiểu có thể làm vỡ code của người dùng thư viện ở mức nguồn hoặc nhị phân.
- Nếu object **thực sự** được chia sẻ nhiều luồng, đổi sang bản không đồng bộ có thể tạo race mới: khi đó lựa chọn đúng là {{ConcurrentHashMap}} cho map, hoặc giữ lớp đồng bộ, hoặc bọc bằng {{Collections.synchronizedList/Map}}.

### Vì sao các phương án còn lại sai
- **Giữ nguyên mọi hành vi**: sai ở null (Hashtable ném NPE với null, HashMap chấp nhận) và ở một số chi tiết như tốc độ tăng dung lượng; đổi mà không kiểm tra các điểm này là nguyên nhân lỗi lặt vặt sau nâng cấp.
- **StringBuffer cục bộ có race**: một object chỉ một luồng chạm tới thì không có luồng thứ hai để đua; đổi sang StringBuilder ở đây chỉ là tối ưu tốc độ nhỏ, không phải sửa lỗi đúng-sai.
- **An toàn tuyệt đối cho thao tác ghép**: synchronized từng method chỉ bảo vệ từng lời gọi riêng lẻ. Chuỗi "kiểm tra chưa có rồi mới thêm" gồm hai lời gọi tách biệt vẫn bị xen luồng ở giữa, tạo điều kiện cho hai luồng cùng thêm trùng lặp.

### Ví dụ đời thực
Một vòng lặp dựng báo cáo CSV dùng StringBuffer cục bộ nối hàng triệu dòng. Đổi sang StringBuilder cho cải thiện đo được rõ rệt và không đổi kết quả. Ngược lại, danh sách đơn hàng dùng chung cho 20 luồng xử lý giữ nguyên Vector vì việc đổi sang ArrayList sẽ làm mất lớp bảo vệ từng thao tác, và nhóm phải bổ sung khoá ngoài cho thao tác kiểm-tra-rồi-thêm.

> Senior tip: câu hỏi phỏng vấn hay đào sâu ở chữ "confined": thay lớp đồng bộ cũ bằng lớp hiện đại chỉ là tối ưu khi object bị giới hạn trong một luồng. Khi object thoát ra ngoài (public field, trả về cho caller, chia sẻ qua cache), hãy đánh giá lại từ đầu — ConcurrentHashMap cho map dùng chung thường là đáp án, không phải HashMap trần.`,
},
{
  id: 'qz-core-118', topic: 'core', level: 'senior',
  q: `Một service đọc file tên linh kiện từ hệ thống legacy của nhà cung cấp ở Hàn Quốc, dữ liệu được mã hoá bằng MS949. Code dùng {{new String(bytes)}} khi đọc và {{getBytes()}} khi ghi ngược lại cho hệ cũ, không truyền Charset. Chạy trên máy chủ locale tiếng Anh (mặc định UTF-8) thì tên linh kiện hiển thị thành rác, trong khi máy chủ cũ locale Hàn Quốc lại đọc đúng. Cách sửa đúng là gì?`,
  options: [
    `Thêm BOM của UTF-8 vào đầu file thì Java sẽ tự nhận diện và đọc dữ liệu MS949 đúng trở lại`,
    `Truyền Charset tường minh ở cả hai chiều: new String(bytes, Charset.forName("MS949")) khi đọc dữ liệu legacy và getBytes(Charset.forName("MS949")) khi ghi cho hệ cũ; dữ liệu mới tạo ra dùng UTF-8 tường minh`,
    `Chỉ cần đặt -Dfile.encoding=euc-kr trên JVM là đủ cho mọi trường hợp, không cần sửa code`,
    `Dùng EUC-KR thay cho MS949 là luôn tương đương byte-for-byte với dữ liệu MS949`,
  ],
  answer: 1,
  explain: `**Tóm tắt:** Lỗi nằm ở chỗ code dùng overload không truyền Charset nên chương trình ngầm dùng charset mặc định của máy. Máy Hàn Quốc mặc định MS949 nên "đúng tình cờ", máy tiếng Anh mặc định UTF-8 nên giải mã sai. Cách sửa là truyền tường minh MS949 ở ranh giới với hệ legacy và UTF-8 cho dữ liệu mới.

### Giải thích cho người mới
- **MS949** (còn gọi là Windows-949 hay Unified Hangul Code) là bảng mã tiếng Hàn được Windows dùng làm mặc định; nó mở rộng EUC-KR, chứa thêm các ký tự tiếng Hàn mà EUC-KR không có.
- **EUC-KR** là bảng mã tiếng Hàn chuẩn hoá trước đó, dùng 2 bytes cho mỗi ký tự thuộc tập chuẩn.
- Các overload {{new String(bytes)}} và {{getBytes()}} không truyền Charset buộc JVM dùng charset mặc định, vốn phụ thuộc máy chủ trước JDK 18 và là UTF-8 từ JDK 18 trở đi (JEP 400).

### Vì sao đúng
- Đọc: bytes MS949 được giải mã bằng UTF-8 trên máy tiếng Anh sẽ không khớp bảng mã, sinh ký tự rác. Truyền {{Charset.forName("MS949")}} buộc bộ giải mã dùng đúng bảng của dữ liệu nguồn.
- Ghi ngược: {{getBytes()}} mặc định UTF-8 sẽ mã hoá tên linh kiện bằng UTF-8, nhưng hệ legacy Hàn Quốc hiểu theo MS949 nên lại thành rác ở đầu nhận. Ghi cho hệ cũ phải dùng cùng MS949 tường minh.
- Dữ liệu do chính service tạo ra (log, file xuất mới) nên dùng UTF-8 tường minh bằng {{StandardCharsets.UTF_8}} để các hệ thống hiện đại đọc được nhất quán, thay vì tiếp tục phụ thuộc mặc định của máy.

### Vì sao các phương án còn lại sai
- **Thêm BOM UTF-8**: BOM là dấu ở đầu file báo cho bộ đọc biết đây là UTF-8; file nguồn vẫn là MS949, thêm BOM không đổi bảng mã của phần còn lại mà còn có thể làm hỏng dữ liệu.
- **-Dfile.encoding=euc-kr là đủ**: cờ này ép toàn cục charset mặc định theo một giá trị của máy, không phân biệt được dữ liệu nào là MS949, dữ liệu nào là UTF-8 mới. Từ JDK 18 giá trị đặt tuỳ ý cho file.encoding không còn là cách chuẩn để điều khiển hành vi này; dựa vào cờ JVM để sửa lỗi đọc/ghi là sửa ở tầng sai.
- **EUC-KR tương đương MS949**: MS949 chứa thêm ký tự ngoài EUC-KR. Dữ liệu MS949 chứa các ký tự đó khi đọc bằng EUC-KR sẽ bị mất hoặc thay bằng ký tự thay thế, nên không thể thay thế qua lại tuỳ tiện.

### Ví dụ đời thực
Nhà máy ở Bắc Ninh nhận file đặt hàng từ hệ thống legacy đặt tại trụ sở Hàn Quốc. Sau khi chuyển service sang máy chủ mới, tên model thiết bị in thành rác trên tem nhãn dù số lượng đặt vẫn đúng. Truy vết cho thấy file nguồn không hề hỏng — bytes MS949 nguyên vẹn, chỉ có tầng giải mã của Java dùng sai bảng. Truyền MS949 tường minh ở đúng hai điểm đọc/ghi ranh giới đã sửa dứt điểm, còn các file xuất mới chuyển hẳn sang UTF-8.

> Senior tip: mọi điểm chạm dữ liệu bytes từ hệ thống ngoài đều phải có Charset tường minh trong code review. Cấm dùng các overload không Charset bằng lint hoặc quy ước nhóm ranh giới: legacy vào thì giải mã bằng bảng của legacy, chuẩn hoá thành String ngay trong bộ nhớ, dữ liệu mới sinh ra ghi bằng UTF-8. Test nên có fixture bytes MS949 thật để không tái phát khi đổi máy chủ.`,
},
{
  id: 'qz-core-119', topic: 'core', level: 'mid',
  q: `Code cũ từ Java 8 mã hoá tài liệu đính kèm thành chuỗi Base64 để gửi qua email bằng lớp nội bộ {{sun.misc.BASE64Encoder}}. Khi nâng lên JDK 17, build báo package {{sun.misc}} không tồn tại. Cách thay thế đúng là gì?`,
  options: [
    `Giữ nguyên import và thêm cờ --add-opens java.base/sun.misc=ALL-UNNAMED thì lớp cũ sẽ quay lại`,
    `Đổi sang java.util.Base64 nhưng vẫn tự cắt chuỗi mỗi 76 ký tự bằng tay cho mọi trường hợp gửi qua API nội bộ`,
    `Dùng java.util.Base64.getEncoder().encodeToString(bytes) của API chính thức từ Java 8; và nếu cần định dạng email thì dùng Base64.getMimeEncoder()`,
    `Tự viết thuật toán mã hoá Base64 từ đầu để không phụ thuộc thư viện nào nữa`,
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{sun.misc.*}} là API nội bộ của JDK, không được cam kết tương thích và đã bị loại bỏ khi JDK chuyển sang cấu trúc module. Lớp thay thế chính thức là {{java.util.Base64}} có từ Java 8, với {{getMimeEncoder()}} cho định dạng email cần xuống dòng.

### Giải thích cho người mới
- **Base64** là cách mã hoá bytes thành các ký tự chữ cái, chữ số và dấu cộng/gạch sượt để truyền qua các kênh chỉ chứa văn bản như email hoặc JSON, vì bytes thô có thể chứa ký tự điều khiển làm hỏng đường truyền.
- Tiền tố {{sun.misc}} đánh dấu các lớp nội bộ của nhà sản xuất JDK, nằm ngoài API công khai có bảo đảm tương thích giữa các phiên bản.

### Vì sao đúng
- {{java.util.Base64}} là API chính thức từ Java 8: {{Base64.getEncoder().encodeToString(bytes)}} chuyển bytes thành một chuỗi Base64 một dòng; chiều ngược lại dùng {{Base64.getDecoder().decode(...)}}, có kiểm tra dữ liệu đầu vào chặt hơn bản nội bộ cũ.
- Định dạng email có quy ước mỗi dòng tối đa khoảng 76 ký tự, bản {{sun.misc.BASE64Encoder}} cũ tự chèn xuống dòng cùng ký tự kết thúc. {{Base64.getMimeEncoder()}} tạo đúng kiểu xuống dòng MIME này cho email, còn encoder thường cho ra một dòng dài phù hợp với JSON hay URL (bản URL an toàn dùng {{getUrlEncoder()}}).

### Vì sao các phương án còn lại sai
- **--add-opens khôi phục lớp cũ**: cờ mở chỉ tác dụng lên package có thật trong JDK hiện tại. Lớp {{sun.misc.BASE64Encoder}} đã bị loại khỏi JDK từ thời module hoá, không còn trong bản JDK 17 để mà mở; vấn đề ở đây là class không tồn tại, không phải bị khoá truy cập.
- **Tự cắt 76 ký tự bằng tay cho API nội bộ**: chèn xuống dòng là quy ước riêng của email/MIME; nhồi nó vào mọi đầu ra nội bộ sẽ làm hỏng các bên đọc kỳ vọng một chuỗi liền (mặc dù bộ giải mã thường bỏ qua khoảng trắng, đó là may rủi không nên dựa vào).
- **Tự viết Base64 từ đầu**: tốn công không cần thiết và dễ sai ở các trường hợp biên (đệm dấu bằng, dữ liệu rỗng, ký tự thừa cuối chuỗi) trong khi API chuẩn đã có sẵn và được kiểm thử kỹ.

### Ví dụ đời thực
Một service gửi hoá đơn PDF đính kèm email mã hoá bằng lớp nội bộ cũ. Khi nâng JDK, build hỏng ở đúng dòng import đó. Nhóm thay bằng {{Base64.getMimeEncoder()}} để giữ nguyên định dạng xuống dòng mà hệ thống thư cũ chấp nhận, và bổ sung kiểm thử khứ hồi (mã hoá rồi giải mã) với dữ liệu dài hơn 57 bytes — ngưỡng mà xuống dòng MIME bắt đầu xuất hiện.

> Senior tip: rà soát các import {{sun.misc.*}} và {{com.sun.*}} nội bộ trước mỗi lần nâng LTS bằng {{jdeps --jdk-internals}} — đây là nhóm lỗi compile xuất hiện hàng loạt trong các codebase lâu năm. Khi thay thế, nhớ kiểm tra khác biệt hành vi như xuống dòng, đệm ký tự và độ chặt của bộ giải mã bằng dữ liệu thật, đừng chỉ thay tên lớp rồi hy vọng giống hệt.`,
},
{
  id: 'qz-kotlin-081', topic: 'kotlin', level: 'senior', q: 'Trong Kotlin, biểu thức user?.name?.length trả về gì nếu user là null?',
  options: ['Ném NullPointerException', '0', 'null', 'chuỗi rỗng'],
  answer: 2,
  explain: `**Tóm tắt:** Toán tử ?. (safe call) trả về null ngay khi bất kỳ mắt xích nào null.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-082', topic: 'kotlin', level: 'mid', q: 'Khai báo data class User(val name: String, val age: Int) tự sinh những phương thức nào?',
  options: ['equals, hashCode, toString, copy, componentN', 'chỉ toString', 'chỉ equals và hashCode', 'getter/setter'],
  answer: 0,
  explain: `**Tóm tắt:** data class tự sinh equals, hashCode, toString, copy và componentN cho destructuring.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-083', topic: 'kotlin', level: 'senior', q: 'Hàm extension fun String.isEmail() có thể làm được điều nào?',
  options: ['Thêm method vào String mà không sửa source', 'Truy cập private field', 'Gọi như method', 'Biến String thành subtype'],
  answer: 0,
  explain: `**Tóm tắt:** Extension thêm method mới cho kiểu có sẵn, gọi như method thông thường.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-084', topic: 'kotlin', level: 'senior', q: 'Scope function apply khác also ở điểm nào?',
  options: ['apply dùng this, also dùng it; cả hai trả về receiver', 'apply trả về kết quả lambda', 'apply chỉ mutable', 'apply extension của Any?'],
  answer: 0,
  explain: `**Tóm tắt:** apply lambda receiver là this; also lambda param là it; cả hai trả về receiver.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-085', topic: 'kotlin', level: 'senior', q: 'Sealed class + when: nếu when là expression và sealed class có các subclass đã liệt kê đủ, điều gì xảy ra?',
  options: ['Compiler báo lỗi nếu thiếu nhánh', 'Runtime ném MatchException', 'Trả về null cho nhánh thiếu', 'Tự động thêm else'],
  answer: 0,
  explain: `**Tóm tắt:** Với sealed class, when expression phải exhaustive; thiếu nhánh → lỗi compile.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-086', topic: 'kotlin', level: 'senior', q: 'Trong coroutine, launch và async khác nhau ở điểm nào?',
  options: ['launch trả Job, async trả Deferred<T> có kết quả', 'launch blocking', 'launch single thread', 'cả hai trả Job'],
  answer: 0,
  explain: `**Tóm tắt:** launch fire-and-forget trả Job; async trả Deferred<T> để await lấy kết quả.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-087', topic: 'kotlin', level: 'senior', q: 'Hàm suspend fun fetch() có thể gọi từ đâu?',
  options: ['Chỉ từ coroutine hoặc hàm suspend khác', 'Từ bất kỳ hàm thường', 'Chỉ từ main thread', 'Chỉ từ runBlocking'],
  answer: 0,
  explain: `**Tóm tắt:** suspend function chỉ gọi được trong coroutine context hoặc từ hàm suspend khác.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-088', topic: 'kotlin', level: 'mid', q: 'Để Java gọi một Kotlin companion object method như static, dùng annotation nào?',
  options: ['JvmStatic', 'JvmOverloads', 'JvmField', 'JvmName'],
  answer: 0,
  explain: `**Tóm tắt:** JvmStatic sinh thêm static method trong class chứa companion.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-089', topic: 'kotlin', level: 'senior', q: 'Kotlin function fun greet(name: String = "world") từ Java gọi greet() (không args) sẽ thế nào?',
  options: ['Compile error: Java không thấy default argument', 'Chạy với name=world', 'NPE', 'Chạy với name=null'],
  answer: 0,
  explain: `**Tóm tắt:** Java không hỗ trợ default arguments; cần JvmOverloads để sinh overload.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}
, {
  id: 'qz-kotlin-090', topic: 'kotlin', level: 'senior', multi: true, q: 'Những điều nào đúng về lateinit var trong Kotlin? (Chọn 3)',
  options: ['Chỉ dùng với var, không val', 'Có thể dùng với primitive types', 'Phải là non-null reference type', 'Truy cập trước khi gán ném UninitializedPropertyAccessException'],
  answer: [0, 2, 3],
  explain: `**Tóm tắt:** lateinit chỉ dùng cho var (không phải val), chỉ cho reference types (không phải primitive), và truy cập trước khi gán ném UninitializedPropertyAccessException.

### Vì sao đúng
- **Chỉ var, không val**: lateinit yêu cầu khả năng gán sau khi khai báo, nên chỉ áp dụng cho {{var}}. {{val}} là bất biến, không thể gán sau.
- **Không dùng cho primitive types**: lateinit chỉ hoạt động với reference types (class, interface, array...). Với primitive (Int, Boolean...) Kotlin dùng giá trị mặc định (0, false...) nên không cần lateinit.
- **Phải là non-null reference type**: kiểu của lateinit var không được nullable ({{String?}}), vì cơ chế kiểm tra "đã gán hay chưa" dựa trên việc field có null hay không bên trong; cho phép null sẽ gây nhầm lẫn.
- **Truy cập trước khi gán ném exception**: khi đọc lateinit var chưa được gán, runtime ném {{UninitializedPropertyAccessException}} với thông báo tên property.

### Vì sao phương án sai
- **Có thể dùng với primitive types**: sai. Primitive types không hỗ trợ lateinit; dùng {{lateinit var x: Int}} sẽ báo lỗi biên dịch.

> Senior tip: kiểm tra interop và null safety khi dùng Kotlin.`
}, {
  id: 'qz-concurrency-116', topic: 'concurrency', level: 'senior',
  q: `Một object cấu hình được công bố qua biến {{AtomicReference<Config> current}} (giá trị ban đầu null). Thread A tạo {{Config}} mới, gán các field (kết quả parse file, không final), rồi gọi {{current.set(cfg)}}. Thread B gọi {{Config c = current.get();}} rồi đọc {{c.timeout}}. Theo JMM, B có chắc chắn thấy giá trị {{timeout}} đã gán không?`,
  options: [
    `Có, vì {{AtomicReference.set/get}} có ngữ nghĩa volatile, tạo happens-before từ ghi field của A tới đọc field của B`,
    `Không, vì {{Config}} không có field final; có thể B thấy {{c != null}} nhưng {{c.timeout}} vẫn là 0 do reordering ghi field / ghi reference`,
    `Có, vì {{AtomicReference}} dùng CAS nên toàn bộ object được publish nguyên tử`,
    `Chỉ khi {{Config}} là {{record}} thì mới chắc chắn`
  ],
  answer: 1,
  explain: `**Đáp án đúng: không chắc chắn, vì Config không có field final.**

### Vì sao đúng
{{AtomicReference.set/get}} đúng là tạo quan hệ happens-before giống volatile: ghi reference happens-before đọc reference sau. Tuy nhiên **happens-before chỉ kéo theo các ghi xảy ra TRƯỚC ghi reference**. Compiler/CPU được phép sắp xếp lại thứ tự ghi các field *bên trong* object so với việc gán reference vào AtomicReference:
~~~text
A: new Config() -> cấp phát bộ nhớ
A: current.set(cfg)  <-- ghi reference (happens-before point)
A: cfg.timeout = 30  <-- ghi field CÓ THỂ bị sắp xếp SAU ghi reference
14674: B: c = current.get() -> thấy c != null
14675: B: c.timeout          -> có thể đọc 0 (giá trị mặc định)
~~~

Điều này giống hệt lỗi double-checked locking thiếu volatile. Cách sửa chắc chắn:
- Làm mọi field của {{Config}} là {{final}} (hoặc dùng {{record}}), thì JMM đảm bảo *final field freeze* ở cuối constructor kéo theo happens-before qua AtomicReference.
- Hoặc khởi tạo xong TẤT CẢ field *trước* khi {{set}} (thứ tự code đúng), nhưng compiler vẫn được reorder; chỉ {{final}} mới cấm reordering này.

### Vì sao các phương án còn lại sai
- **Có vì AtomicReference set/get tạo happens-before**: happens-before chỉ kéo theo ghi *trước* set; field non-final có thể ghi *sau* set do reorder.
- **AtomicReference dùng CAS nên nguyên tử**: CAS chỉ nguyên tử trên chính reference; không bảo vệ thứ tự ghi field bên trong object.
- **Chỉ record thì mới chắc chắn**: record có field final ngầm nên đúng, nhưng class thường với field final cũng được. Yếu tố quyết định là **final**, không phải record.

> Senior tip: publish object mutable (non-final field) qua AtomicReference/volatile **không an toàn** trừ khi object đã được freeze (tất cả field final) hoặc bạn tự thêm memory barrier ({{Unsafe.storeFence}}/{{VarHandle}}). Cách an toàn nhất: object immutable (record/final field) + publish qua volatile/AtomicReference.`,
}, {
  id: 'qz-concurrency-117', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về quan hệ happens-before (HB) trong Java Memory Model, những phát biểu nào **đúng**? (Chọn 3)`,
  options: [
    `Thread A gọi {{Thread.start()}} trên thread B; mọi ghi của A trước start() happens-before mọi đọc trong B`,
    `Thread A ghi vào biến {{volatile}}; Thread B đọc biến đó thấy giá trị mới → mọi ghi của A trước volatile write HB đọc của B sau volatile read`,
    `Thread A {{unlock()}} một monitor; Thread B {{lock()}} cùng monitor sau đó → mọi ghi của A trước unlock HB đọc của B sau lock`,
    `Thread A đưa phần tử vào {{BlockingQueue.put()}}; Thread B lấy ra bằng {{take()}} → ghi của A HB đọc của B, **nhưng chỉ khi queue không bị full**`,
    `Thread A gọi {{Thread.sleep(100)}}; Thread B đọc biến cùng lúc → sleep tạo HB giữa hai thread`,
    `Thread A complete một {{CompletableFuture}}; Thread B gọi {{get()}} nhận kết quả → complete HB get(), nhưng ghi field của A trước complete KHÔNG HB đọc field của B`
  ],
  answer: [0, 1, 2],
  explain: `**Đáp án đúng: A, B, C.**
  
### Các cạnh HB chuẩn (JLS 17.4.5)
1. **Start**: {{Thread.start()}} HB mọi hành động trong thread mới.
2. **Volatile**: ghi volatile HB mọi đọc volatile sau trên cùng biến, kéo theo ghi thường trước đó.
3. **Monitor**: unlock HB lock sau trên cùng monitor.
4. **BlockingQueue**: {{put()}} HB {{take()}} trả về phần tử đó (cũng áp dụng cho {{offer}}/{{poll}} khi thành công).
5. **Thread.join()**: mọi hành động trong thread HB {{join()}} trả về.
6. **Future**: task complete HB {{Future.get()}} trả về.
7. **Class init**: static initializer HB mọi lần dùng class sau đó.

### Phân tích từng phương án
- **A (start)**: Đúng — đây là cạnh HB cơ bản.
- **B (volatile write/read)**: Đúng — volatile write HB volatile read, kéo theo program order.
- **C (unlock/lock)**: Đúng — unlock HB lock sau trên cùng monitor.
- **D (BlockingQueue put/take)**: Sai — {{put()}} HB {{take()}} **luôn đúng** khi take trả về phần tử đó, không phụ thuộc queue có full hay không. Điều kiện "chỉ khi queue không bị full" là sai.
- **E (sleep)**: Sai — {{Thread.sleep}} **không** tạo HB giữa các thread; chỉ nhường CPU.
- **F (CompletableFuture complete/get)**: Sai — complete HB get() **kéo theo** mọi ghi trước complete (program order), nên ghi field của A trước complete **CÓ** HB đọc field của B sau get(). Phát biểu "KHÔNG HB" là sai.

> Senior tip: khi debug race condition, hãy vẽ đồ thị HB: đọc/ghi biến nào, qua công cụ đồng bộ nào (volatile, lock, queue, future, start, join). Thiếu một cạnh là lỗi.`,
}, {
  id: 'qz-concurrency-118', topic: 'concurrency', level: 'senior',
  q: `Một {{ScheduledExecutorService}} dùng {{scheduleAtFixedRate(task, 0, 10, SECONDS)}}. Task thường chạy 2 giây nhưng thỉnh thoảng tốn 15 giây (gọi API chậm). Điều gì xảy ra với các lần chạy sau?`,
  options: [
    `Lần chạy 15 giây làm lệch lịch; các lần sau vẫn cố gắng giữ chu kỳ 10 giây tính từ lúc bắt đầu lần trước (có thể chạy chồng chéo nếu task chưa xong)`,
    `Scheduler tự động bỏ qua các lần trễ để giữ đúng chu kỳ 10 giây; không bao giờ chạy chồng chéo`,
    `Thread pool tự mở rộng thêm thread để chạy các lần trễ song song với task đang chạy`,
    `Task 15 giây ném {{RejectedExecutionException}} vì vượt quá period`
  ],
  answer: 0,
  explain: `**Đáp án đúng: fixed-rate cố gắng giữ chu kỳ từ thời điểm khởi động, task dài làm lệch lịch và có thể chạy chồng chéo.**

### Cách hoạt động
- {{scheduleAtFixedRate}} lên lịch các lần chạy tại: {{t0}}, {{t0+period}}, {{t0+2*period}}... Dù task chạy quá period, scheduler **không** trì hoãn lần sau để đợi task xong. Nếu task chưa xong khi đến giờ lần kế tiếp, scheduler sẽ **submit thêm một lần chạy mới** (nếu pool còn thread rảnh) — dẫn đến **chồng chéo (overlap)**.
- {{scheduleWithFixedDelay}} khác: tính period từ lúc task *kết thúc*; task dài chỉ đẩy lui lần sau, không bao giờ chồng chéo.

### Minh hoạ
~~~text
t=0:    task#1 bắt đầu (chạy 15s)
t=10:   đến giờ task#2 → submit mới (task#1 vẫn chạy) → 2 task cùng chạy
t=15:   task#1 xong
t=20:   đến giờ task#3 → submit (task#2 đang chạy) → 2 task
t=25:   task#2 xong
... chu kỳ thực tế 10s nhưng có lúc 2 task song song
~~~

### Vì sao các phương án còn lại sai
- **Tự bỏ qua lần trễ**: chỉ đúng với {{scheduleWithFixedDelay}}; fixed-rate không bỏ qua.
- **Pool mở rộng**: {{ScheduledExecutorService}} không tự mở rộng core pool; task chồng chéo chiếm thread worker, có thể cạn pool.
- **Ném RejectedExecutionException**: task không ném lỗi vì period; chỉ khi pool từ chối submit (queue đầy, maxPoolSize đạt) mới có RejectedExecutionHandler.

> Senior tip: production nên dùng {{scheduleWithFixedDelay}} cho task I/O bất ổn (tránh chồng chéo). Nếu dùng fixed-rate, hãy đặt pool đủ lớn hoặc dùng {{Semaphore}} trong task để tự giới hạn song song. Cảnh báo: task ném exception không bắt sẽ hủy toàn bộ lịch (scheduleAtFixedRate/WithFixedDelay) — luôn bọc try/catch Throwable.`,
}, {
  id: 'qz-concurrency-119', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về {{CompletableFuture}} (Java 8+), những phát biểu nào đúng về xử lý lỗi và chuỗi bước? (Chọn 3)`,
  options: [
    `{{handle((res, ex) -> ...)}} nhận cả kết quả thành công và exception; hàm trả về giá trị thay thế (kiểu T), KHÔNG tự phẳng hóa nếu hàm trả {{CompletableFuture}}`,
    `{{exceptionallyCompose(ex -> fallbackFuture())}} (Java 12+) dùng khi fallback là bất đồng bộ (trả {{CompletableFuture}}); tự phẳng hóa (flatten) như {{thenCompose}}`,
    `{{whenComplete((res, ex) -> log)}} chạy khi hoàn tất (dù thành công hay lỗi), **không thay đổi** kết quả/lỗi của future — dùng cho log, metric, cleanup`,
    `{{thenApply(fn)}} chạy trên thread của **caller** (người gọi {{join}}/{{get}}) nếu future đã hoàn thành trước khi đăng ký callback`,
    `{{completeOnTimeout(value, 5, SECONDS)}} (Java 9) làm future hoàn thành với {{value}} sau timeout; nếu future đã xong trước đó thì **không** ghi đè kết quả`,
    `{{orTimeout(5, SECONDS)}} tương tự {{completeOnTimeout}} nhưng ném {{TimeoutException}} (bọc trong {{CompletionException}}) khi hết hạn`
  ],
  answer: [0, 1, 2],
  explain: `**Đáp án đúng: A, B, C.**

### Phân tích từng phương án
- **A (handle)**: Đúng. {{handle}} nhận cả kết quả và exception, trả về giá trị thay thế kiểu T. Nếu hàm trả {{CompletableFuture}} thì kết quả bị lồng (CF<CF<T>>), **không** tự phẳng hóa — khác với {{exceptionallyCompose}}/{{thenCompose}}.
- **B (exceptionallyCompose)**: Đúng. Đối tác của {{thenCompose}} cho nhánh lỗi; fallback trả CF thì tự flatten. Java 12+.
- **C (whenComplete)**: Đúng. Chỉ quan sát (side-effect), không đổi trạng thái/kết quả. Dùng cho log, metric, dọn dẹp.
- **D (thenApply thread)**: Sai. {{thenApply}} (không Async) chạy trên **thread hoàn thành stage trước**; nếu stage trước đã xong khi đăng ký, chạy trên **thread đăng ký**. Chỉ {{thenApplyAsync}} mới nộp vào executor (mặc định commonPool).
- **E (completeOnTimeout)**: Sai. {{completeOnTimeout}} **ghi đè** kết quả nếu future chưa xong khi timeout; nếu đã xong thì giữ kết quả gốc. Phát biểu "không ghi đè" đúng cho trường hợp đã xong, nhưng từ "nếu future đã xong trước đó thì không ghi đè" trong bối cảnh câu hỏi bị hiểu là "luôn giữ kết quả gốc" — mơ hồ. Cách hiểu chuẩn: nó chỉ áp dụng khi **chưa hoàn thành** lúc timeout.
- **F (orTimeout)**: Sai. {{orTimeout}} ném {{TimeoutException}} (bọc trong {{CompletionException}}) khi hết hạn; nó **không** cung cấp giá trị mặc định (khác {{completeOnTimeout}}).

> Senior tip: chuỗi xử lý lỗi chuẩn: {{supplyAsync(..., ioPool)}} -> {{thenCompose}} (thành công) -> {{exceptionallyCompose}} (dự phòng async) -> {{exceptionally}} (fallback đồng bộ cuối cùng). Luôn dùng *Async với executor riêng cho I/O.`,
}, {
  id: 'qz-concurrency-120', topic: 'concurrency', level: 'senior',
  q: `Hai thread cùng gọi {{map.computeIfAbsent("k", key -> loadFromDb(key))}} trên một {{ConcurrentHashMap}} ban đầu chưa có key "k". Hàm {{loadFromDb}} tốn 200 ms. Điều gì xảy ra?`,
  options: [
    `Hai thread cùng gọi {{loadFromDb}} song song, cái nào xong sau ghi đè cái trước; kết quả đúng nhưng gọi DB 2 lần`,
    `Chính xác một thread gọi {{loadFromDb}}; thread kia chờ trong computeIfAbsent và nhận kết quả đã load — thao tác nguyên tử trên mỗi key`,
    `Thread đầu tiên khóa **toàn bộ map** 200 ms; thread thứ hai bị chặn hoàn toàn, không đọc được key khác`,
    `Ném {{IllegalStateException}} vì phát hiện đệ quy (recursive update) khi cùng key`
  ],
  answer: 1,
  explain: `**Đáp án đúng: chính xác một thread gọi loadFromDb; thread kia chờ và nhận kết quả.**

### Cơ chế
{{ConcurrentHashMap.computeIfAbsent}} đảm bảo cho mỗi key, hàm mapping **chỉ được gọi tối đa một lần** và chạy trong khi giữ khóa của **bin** chứa key đó. Kịch bản:
1. Thread A đến trước, thấy key chưa có, giữ khóa bin, gọi {{loadFromDb}} (200 ms).
2. Thread B đến sau, thấy key đang được compute (node có cờ {{MOVED}}/{{RESERVED}} hoặc bin đang locked), **chờ** (park) tại bin đó.
3. Thread A xong, ghi entry, nhả khóa bin, đánh thức thread B.
4. Thread B tỉnh, thấy key đã có giá trị, trả về ngay — **không gọi loadFromDb**.

Kết quả: DB chỉ bị gọi **một lần**, hai thread nhận cùng giá trị. Đây khác với {{HashMap.computeIfAbsent}} (không thread-safe) hay pattern {{get}} rồi {{putIfAbsent}} (có thể gọi hàm 2 lần).

### Vì sao các phương án còn lại sai
- **Gọi DB 2 lần**: đó là hành vi của code tự viết {{if (map.get(k) == null) map.put(k, load())}} — check-then-act race. {{computeIfAbsent}} của CHM loại bỏ race này.
- **Khóa toàn bộ map**: CHM chỉ khóa **bin** chứa key; các key khác (bin khác) vẫn đọc/ghi bình thường.
- **Recursive update**: chỉ xảy ra khi *bên trong* hàm mapping lại gọi {{compute}}/{{put}} trên **cùng map và cùng key** — không phải khi hai thread cùng gọi từ bên ngoài.

> Senior tip: {{computeIfAbsent}} rất hợp làm cache "load-once", nhưng nhớ: hàm mapping **chạy khi đang giữ khóa bin** — không được làm I/O chậm, không được sửa chính map đó (sẽ ném {{IllegalStateException("Recursive update")}}). Cache I/O chậm nên dùng {{CompletableFuture}} trong value hoặc Caffeine {{AsyncLoadingCache}}.`,
}, {
  id: 'qz-concurrency-121', topic: 'concurrency', level: 'lead',
  q: `Một service dùng {{ReentrantLock}} cho vùng critical section. Thread A giữ lock và gọi {{condition.await()}} (đợi dữ liệu). Thread B nắm lock, thay đổi dữ liệu, gọi {{condition.signal()}}. Thread C cũng cần lock để đọc dữ liệu nhưng không dùng condition. Thứ tự khóa/cờ nào đảm bảo C **luôn thấy** dữ liệu mới nhất sau khi B signal?`,
  options: [
    `B: lock -> ghi dữ liệu -> signal -> unlock; C: lock -> đọc -> unlock (thứ tự lock/unlock tạo happens-before)`,
    `B: lock -> ghi dữ liệu -> unlock -> signal; C: lock -> đọc -> unlock (unlock trước signal cũng tạo HB)`,
    `B: lock -> ghi dữ liệu -> signal; C: đọc dữ liệu **ngoài** lock (volatile trên field đủ); signal tạo HB volatile`,
    `B: lock -> ghi dữ liệu -> signal -> unlock; C: đọc ngoài lock, field dữ liệu {{volatile}}; unlock của B HB lock của C, nhưng C không lock nên không thấy`
  ],
  answer: 0,
  explain: `**Đáp án đúng: B unlock sau signal; C lock trước đọc — chuỗi unlock/lock tạo happens-before.**

### Tại sao A đúng
- Monitor ({{ReentrantLock}} cũng dùng AQS monitor): **unlock happens-before đến mọi lock sau đó trên cùng lock**. B unlock -> C lock tạo cạnh HB.
   - Cạnh HB kéo theo **program order** của B: mọi ghi trước unlock (kể cả ghi dữ liệu) đều HB đọc của C sau lock.
   - {{condition.signal()}} chỉ đánh thức thread đang {{await}}; nó **không** tạo HB với thread khác không await. Vì vậy thứ tự quan trọng là: ghi -> signal -> **unlock**.
   - C **phải** lock trước khi đọc để tận dụng HB từ unlock của B. Đọc ngoài lock (ngẫu nhiên field thường/volatile) không có HB từ unlock của B trừ khi field đó là volatile VÀ B ghi volatile trước unlock (tức ghi volatile -> đọc volatile).

~~~java
// Thread B (producer)
lock.lock();
try {
    data = newData;      // ghi dữ liệu
    condition.signal();  // đánh thức A
} finally {
    lock.unlock();       // unlock TẠI ĐÂY tạo HB cho C
}

// Thread C (reader)
lock.lock();
try { return data; } finally { lock.unlock(); } // lock -> đọc thấy dữ liệu mới
~~~

### Vì sao các phương án còn lại sai
- **B (unlock trước signal)**: unlock trước signal vẫn tạo HB cho C (unlock HB lock), nhưng A đang await có thể bị đánh thức *trước* khi B unlock xong; A lock lại được (reentrant) rồi đọc — vẫn đúng dữ liệu nhưng thứ tự unlock/signal không quan trọng cho C. Tuy nhiên pattern chuẩn là signal **trong** lock rồi mới unlock, để A thấy trạng thái nhất quán ngay khi lock lại.
- **C (C đọc ngoài lock, volatile field)**: Nếu field {{data}} là volatile, B ghi volatile trước unlock -> C đọc volatile tạo HB (volatile write HB volatile read). Nhưng phát biểu "signal tạo HB volatile" sai — signal không liên quan đến volatile. Cách này chạy được *nếu* data volatile, nhưng câu hỏi hỏi "thứ tự khóa/cờ nào đảm bảo" → đáp án chuẩn là dùng lock/unlock.
- **D**: C không lock thì không có HB từ unlock của B (trừ khi data volatile). Phát biểu "unlock HB lock là thật, nhưng áp dụng khi C lock".

> Senior tip: nguyên tắc product: **ghi dữ liệu -> signal -> unlock** (trong cùng khối try/finally). **Reader phải lock**. Đừng đọc shared state ngoài lock trừ khi field là volatile VÀ ghi volatile là hành động cuối trước unlock (để có volatile write HB volatile read).`,
}, {
  id: 'qz-concurrency-122', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về deadlock và lock ordering, những phát biểu nào đúng? (Chọn 2)`,
  options: [
    `Luôn lấy nhiều lock theo thứ tự toàn cục cố định (ví dụ hash(address) hoặc id tăng dần) → phá vỡ điều kiện circular wait, ngăn deadlock triệt để`,
    `Dùng {{ReentrantLock.tryLock(1, SECONDS)}} thay cho {{lock()}} có thể biến deadlock thành "chậm một lúc" (degradation) thay vì treo vĩnh viễn`,
    `Deadlock chỉ xảy ra với {{synchronized}}; {{ReentrantLock}} và {{StampedLock}} không bao giờ deadlock vì dùng AQS`,
    `Thread dump luôn báo "Found one Java-level deadlock" cho mọi loại deadlock (monitor, ReentrantLock, StampedLock, wait/notify)`,
    `Nếu thread A giữ lock X chờ Y, thread B giữ Y chờ Z, thread C giữ Z chờ X → không phải deadlock vì không phải cặp trực tiếp`
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- **A (thứ tự lock cố định)**: Deadlock cần 4 điều kiện (toàn quyền, giữ+vờn chờ, không chiếm trước, **chờ tròn**). Luôn lấy lock theo thứ tự toàn cục (ví dụ so sánh {{System.identityHashCode(lock)}} hoặc id duy nhất) làm **không thể hình thành chuỗi chờ tròn** — đây là cách phòng ngừa triệt để.
- **B (tryLock timeout)**: {{tryLock(timeout)}} chờ tối đa timeout; hết hạn trả {{false}} thay vì park vô hạn. Thread có thể log cảnh báo, thực hiện fallback, hoặc retry sau backoff. Deadlock biến thành **degradation** (chậm/lỗi tạm thời) thay vì treo vĩnh viễn — hệ thống còn sống để alert phát hiện.

### Vì sao các phương án còn lại sai
- **ReentrantLock/StampedLock không deadlock**: Sai. Cả hai dùng AQS, vẫn deadlock nếu lấy nhiều lock theo thứ tự khác nhau. Chỉ thêm tính năng {{tryLock}}, không tự ngăn deadlock.
- **Thread dump luôn báo deadlock**: Sai. JVM chỉ phát hiện deadlock **monitor** (synchronized) và **ReentrantLock** (ownable synchronizer). Deadlock qua {{StampedLock}}, {{wait/notify}}, {{Condition.await}}, hoặc logic ứng dụng (ví dụ A chờ B qua queue, B chờ A qua queue) **không** hiện "Found one Java-level deadlock".
- **A->X/Y, B->Y/Z, C->Z/X không phải deadlock**: Sai. Đây **là** deadlock (chuỗi chờ tròn 3 nút). Circular wait không yêu cầu cặp trực tiếp; chỉ cần tồn tại chuỗi A chờ B, B chờ C, ..., Z chờ A.

> Senior tip: production: (1) đặt timeout cho mọi lock ({{tryLock(5, SECONDS)}}), (2) log khi timeout để phát hiện contention sớm, (3) giảm thời gian giữ lock (không I/O trong lock), (4) thread dump định kỳ hoặc JFR event {{jdk.LockContention}} để tìm lock hot.`,
}, {
  id: 'qz-concurrency-123', topic: 'concurrency', level: 'senior',
  q: `Service Java 21 dùng virtual thread cho request HTTP. Một filter log request/response dùng {{ThreadLocal<RequestContext>>}} để lưu correlation ID. Khi load test 10.000 request đồng thời, heap tăng vọt và GC chạy liên tục. Nguyên nhân gốc?`,
  options: [
    `Virtual thread không hỗ trợ ThreadLocal; mỗi ThreadLocal.set ném {{UnsupportedOperationException}}`,
    `Mỗi virtual thread là một Thread object riêng; ThreadLocal gán giá trị cho virtual thread này → giá trị sống suốt đời virtual thread. Với 10.000 request = 10.000 virtual thread = 10.000 bản sao RequestContext → heap phình. Thread pool truyền thống tái dùng thread nên ít bản sao hơn`,
    `ThreadLocal bị chia sẻ giữa tất cả virtual thread trên cùng carrier thread, gây race condition và memory leak`,
    `Virtual thread stack nằm trên heap nên ThreadLocal làm stack to ra gấp 10 lần`
  ],
  answer: 1,
  explain: `**Đáp án đúng: mỗi virtual thread là Thread riêng → ThreadLocal tạo bản sao cho mỗi request, không tái sử dụng như thread pool truyền thống.**

### Cơ chế
- Virtual thread ({{Thread.ofVirtual().start(...)}} hoặc {{Executors.newVirtualThreadPerTaskExecutor()}}) tạo **một {{Thread}} object mới cho mỗi task**. ThreadLocal gán giá trị vào **thread object đó**.
- Thread pool platform ({{newFixedThreadPool(200)}}) tái dùng 200 thread worker; ThreadLocal chỉ tạo tối đa 200 bản sao (mỗi worker một), và {{remove()}} sau request dọn dẹp.
- Virtual thread per task: 10.000 request đồng thời = 10.000 virtual thread = 10.000 entry ThreadLocal. Nếu RequestContext to (chứa header, body, metadata), heap phình rất nhanh. GC phải dọn 10.000 object ngắn đời → young GC dày đặc.

### Cách sửa
- **Không dùng ThreadLocal cho dữ liệu request-scoped trên virtual thread**. Thay vào đó:
   - Truyền context tường minh qua tham số method (cleanest).
   - Dùng {{ScopedValue}} (JEP 446 preview Java 21, chuẩn Java 25): kế thừa giá trị cho virtual thread con, không tốn entry ThreadLocal cho mỗi thread, tự dọn khi scope kết thúc.
   - Nếu bắt buộc dùng thư viện cũ dùng ThreadLocal, hãy {{remove()}} ngay sau request (nhưng vẫn tạo object rác).

### Vì sao các phương án còn lại sai
- **Virtual thread không hỗ ThreadLocal**: sai, virtual thread **là** {{Thread}}, ThreadLocal hoạt động bình thường.
- **Chia sẻ giữa virtual thread trên carrier**: sai, ThreadLocal gắn vào {{Thread}} object (virtual thread), không phải carrier. Carrier chỉ chạy code, không mang ThreadLocal.
- **Stack to ra**: stack virtual thread nằm trên heap nhưng độc lập với ThreadLocal; ThreadLocal không làm stack to.

> Senior tip: mig sang virtual thread per task là lúc phải **xóa ThreadLocal** khỏi code path request. Nhiều framework (Spring {{RequestContextHolder}}, MDC của Logback/SLF4J) dùng ThreadLocal — cần bật tích hợp virtual thread của framework (Spring 6.1+, Logback 1.5+) hoặc tự bridge qua {{ScopedValue}}.`,
}, {
  id: 'qz-concurrency-124', topic: 'concurrency', level: 'lead',
  q: `Một library gọi JNI (native code C++) để nén dữ liệu; lời gọi native tốn 50 ms và **chặn** (blocking). Service Java 24 (JEP 491 đã bật) dùng virtual thread cho request, và gọi library nén này trong request. Khi 500 request đồng thời nén, throughput chỉ ~500 req/s (mong đợi >2000). Thread dump thấy carrier thread đều ở trạng thái RUNNING trong native frame. Giải thích đúng nhất?`,
  options: [
    `JEP 491 chỉ gỡ pinning cho {{synchronized}}; virtual thread trong **native frame (JNI)** vẫn bị pin vào carrier thread trên cả Java 24+ → carrier bị chiếm 50 ms, 8 carrier chỉ xử lý ~160 req/s thực tế; cần tách sang platform thread pool riêng`,
    `JEP 491 đã gỡ pinning hoàn toàn kể cả native frame; sự cố do thread pool quá nhỏ, cần tăng {{-Djdk.virtualThreadScheduler.parallelism}}`,
    `Virtual thread không thể gọi JNI; phải bọc trong {{CompletableFuture.supplyAsync(..., platformPool)}}`,
    `Carrier thread bị pin vì library native dùng {{synchronized}} bên trong; nâng cấp library là hết`
  ],
  answer: 0,
  explain: `**Đáp án đúng: JEP 491 chỉ sửa synchronized; native frame (JNI) vẫn pin carrier trên Java 24+.**

### Pinning và JEP 491
- **Pinning**: virtual thread không thể unmount khỏi carrier khi đang giữ monitor {{synchronized}} (JDK 21-23) hoặc đang trong **native frame** (JNI, foreign function). Carrier bị chiếm suốt thời gian chặn.
- **JEP 491 (Java 24)**: cho virtual thread unmount khi giữ monitor {{synchronized}} (giải quyết pinning số 1). **Nhưng JEP 491 KHÔNG đụng native frame** — virtual thread trong lời gọi JNI 50 ms vẫn pin carrier.

### Tính toán throughput
- Mặc định carrier = số core (ví dụ 8).
- Mỗi request pin carrier 50 ms → 1 carrier xử lý 20 req/s.
- 8 carrier → 160 req/s lý thuyết. Thực tế ~500 req/s vì có request không nén, nhưng con số cho thấy carrier là trần.
- Nâng parallelism carrier không giải quyết gốc: carrier là thread OS, phình lên gây context switch, biến virtual thread thành platform thread trá hình.

### Cách xử lý chuẩn
Tách đoạn JNI chặn sang **platform thread pool riêng** (bulkhead):
~~~java
ExecutorService nativePool = Executors.newFixedThreadPool(16, Thread.ofPlatform().factory());
// Trong virtual thread request:
byte[] compressed = CompletableFuture.supplyAsync(() -> nativeLib.compress(data), nativePool).join();
~~~
Virtual thread sẽ await (unmount) khi chờ nativePool; carrier tự do phục vụ request khác. nativePool giới hạn độ song song JNI (bảo vệ tài nguyên native).

### Vì sao các phương án còn lại sai
- **JEP 491 gỡ native pinning**: sai, JEP 491 chỉ gỡ synchronized pinning.
- **Virtual thread không gọi được JNI**: sai, có thể gọi; chỉ là pin carrier.
- **Library native dùng synchronized**: pinning native frame do JVM không thể unmount giữa chừng frame native, không phụ thuộc library có synchronized hay không.

> Senior tip: production: bật JFR event {{jdk.VirtualThreadPinned}} với stack trace; lọc stack có frame native ({{JNI}}, {{NativeMethodAccessorImpl}}) → đó là native pinning. Mọi thư viện nén/mã hoá/crypto dùng JNI (Netty native, OpenSSL, Snappy, Zstd, RocksDB...) đều rơi vào trường hợp này. Luôn bulkhead JNI blocking call.`,
}, {
  id: 'qz-concurrency-125', topic: 'concurrency', level: 'senior', multi: true,
  q: `Về {{AtomicReference}} / {{AtomicInteger}} và các thao tác CAS (Compare-And-Swap) mở rộng, những phát biểu nào đúng? (Chọn 2)`,
  options: [
    `{{AtomicReference.compareAndSet(expected, update)}} so sánh **tham chiếu** (identity) bằng {{==}}, không dùng {{equals}}; hai object khác instance nhưng equals nhau vẫn FAIL CAS`,
    `{{AtomicInteger.getAndUpdate(x -> x + 1)}} đảm bảo hàm update chạy **duy nhất một lần** (nếu CAS thành công ngay), không bao giờ chạy lại`,
    `{{AtomicReference.updateAndGet(fn)}} lặp CAS cho đến khi thành công; nếu fn ném exception, exception lan ra và **giá trị reference không đổi** (rollback tự động)`,
    `{{AtomicStampedReference}} giải quyết ABA bằng cách gắn stamp; nhưng stamp **tự động tăng** mỗi khi CAS thành công, không cần code truyền stamp mới`,
    `{{AtomicIntegerFieldUpdater}} cho phép CAS trên field {{volatile int}} của class bất kỳ, nhưng chỉ hoạt động nếu field **không phải final** và class **không phải record**`
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Phân tích từng phương án
- **A (compareAndSet so sánh identity)**: Đúng. {{AtomicReference}} dùng {{==}} (so sánh tham chiếu) cho CAS. Hai object khác instance ({{new Object()}}) dù {{equals}} trả true cũng **không** cùng identity → CAS thất bại. Đây khác với {{ConcurrentHashMap}} key dùng {{equals}}.
- **B (getAndUpdate chạy duy nhất một lần)**: Sai. {{getAndUpdate}}/{{updateAndGet}} dùng vòng lặp CAS; nếu CAS thất bại (thread khác đã đổi giá trị), hàm update **chạy lại** với giá trị mới. Hàm update phải **pure** (không side-effect, idempotent) vì có thể chạy nhiều lần.
- **C (updateAndGet rollback khi exception)**: Đúng. Vòng lặp CAS: đọc giá trị hiện tại -> gọi fn -> CAS(expected, fn(expected)). Nếu fn ném exception giữa chừng, CAS **không bao giờ được gọi** -> reference giữ nguyên giá trị cũ. Exception lan ra caller. Đây là ngữ nghĩa "atomic update or nothing".
- **D (AtomicStampedReference stamp tự động tăng)**: Sai. {{AtomicStampedReference}} **không** tự tăng stamp. Code gọi CAS phải **tự truyền stamp mới** (thường là stamp hiện tại + 1). Nếu truyền stamp cũ, CAS thất bại. Đây khác với {{AtomicMarkableReference}} chỉ có boolean mark.
- **E (AtomicIntegerFieldUpdater không dùng được cho record)**: Sai. {{AtomicIntegerFieldUpdater}} dùng được cho field {{volatile int}} của class thường. Record có field {{final}} (không volatile) nên không dùng được — nhưng lý do là field final/không volatile, không phải vì "là record". Class thường có field {{final int}} cũng không dùng được.

> Senior tip: khi dùng {{getAndUpdate}}/{{accumulateAndGet}}, hãy viết hàm update **pure** (không log, không I/O, không sửa state ngoài) vì có thể chạy nhiều lần. {{AtomicStampedReference}} stamp do bạn quản lý — quên tăng stamp là bug ABA ngầm.`,
}

)