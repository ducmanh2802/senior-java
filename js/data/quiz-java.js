(window.QUIZ = window.QUIZ || []).push(
{
  id: 'qz-core-021', topic: 'core', level: 'mid',
  q: "Which of the following statements about the equals and hashCode contract in Java is correct?",
  options: [
    "If two objects are equal via equals, they must have the same hashCode.",
    "Objects with the same hashCode are always considered equal by equals.",
    "The hashCode method may return a different integer value on each call.",
    "The contract only applies to classes that override both equals and hashCode."
  ],
  answer: 0,
  explain: "**Đáp án đúng: nếu hai đối tượng bằng nhau thì chúng phải có cùng hashCode.**"
},
{
  id: 'qz-core-055', topic: 'core', level: 'mid', multi: true,
  q: 'Hai object khác nhau (equals trả về false) lại có cùng hashCode, và cả hai được dùng làm key trong một HashMap. Điều gì xảy ra? (Chọn 2)',
  options: [
    'Hai object bằng nhau (equals=true) bắt buộc phải có cùng hashCode — đây là yêu cầu bắt buộc của hợp đồng equals/hashCode',
    'HashMap vẫn tra cứu đúng cả hai value vì sau khi chọn bucket bằng hashCode, nó dùng equals để phân biệt các entry trong cùng bucket',
    'HashMap ném lỗi ngay khi put vì hai key không được phép trùng hashCode',
    'Value của key sau sẽ ghi đè value của key trước vì HashMap coi hai key này là trùng nhau'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- **A**: Hợp đồng equals/hashCode của Java yêu cầu: nếu {{a.equals(b)}} trả về true thì {{a.hashCode()}} phải bằng {{b.hashCode()}}. Nếu vi phạm, hai object bằng nhau có thể rơi vào bucket khác nhau, và HashMap sẽ không bao giờ tìm thấy value dù key bằng nhau.
- **B**: HashMap làm việc hai bước: trước dùng {{hashCode()}} để chọn bucket ({{index = hash(key) & (chiềuDaiBang - 1)}}), sau đó dùng {{equals()}} để so sánh các entry trong bucket đó. Hai object khác nhau nhưng cùng hashCode chỉ gây ra "vụn hash" (collision): chúng nằm cùng một bucket, được nối thành danh sách (Java 8+ chuyển thành cây khi bucket quá 8 phần tử), và tra cứu vẫn chính xác nhờ {{equals}}. Chi phí là hiệu năng giảm từ O(1) xuống O(k) với k là số phần tử trong bucket.

### Vì sao các phương án còn lại sai
- **C sai**: HashMap không kiểm tra hợp đồng hashCode, nên không ném lỗi gì khi put. Lỗi do vi phạm hợp đồng là im lặng: key bằng nhau nhưng hashCode khác thì {{get}} trả về null.
- **D sai**: Ghi đè chỉ xảy ra khi {{equals()}} trả về true. Cùng hashCode nhưng {{equals}} false được coi là key khác nhau, cả hai entry đều được lưu.

> Senior tip: {{hashCode}} phải được tính từ chính những field mà {{equals}} dùng để so sánh. Nếu field dùng trong {{hashCode}} bị thay đổi sau khi đã đưa object vào HashMap/HashSet, key sẽ bị "lạc" trong bucket cũ — dữ liệu biến mất âm thầm, cực khó debug. Class dùng làm key nên immutable (ví dụ String, Integer, record).`
},
{
  id: 'qz-core-056', topic: 'core', level: 'mid',
  q: `~~~java
String s = "";
for (int i = 0; i < 100_000; i++) {
    s = s + "a";
}
~~~
Vì sao đoạn code trên bị chậm khi nồi lớn, và nên dùng gì thay thế?`,
  options: [
    'String là immutable: mỗi lần {{+}} tạo String mới và sao chép toàn bộ nội dung cũ, tổng chi phí O(n²); nên dùng StringBuilder.append trong vòng lặp rồi toString(), chỉ O(n)',
    'String immutable giúp nối nhanh hơn vì không cần thay đổi đối tượng cũ',
    'Java tự động tối ưu hóa mọi phép nối trong vòng lặp thành StringBuilder, không cần can thiệp',
    'StringBuilder chậm hơn String vì phải tạo đối tượng bổ sung'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- {{String}} là immutable: nội dung không thể thay đổi sau khi tạo. {{s = s + "a"}} không thêm "a" vào s cũ, mà tạo một String mới, sao chép toàn bộ nội dung của s rồi ghép thêm "a". Với 100.000 lần lặp, chuỗi dài dần lên, tổng số ký tự bị sao chép khoảng 1+2+...+100.000 ≈ 5 tỷ ký tự → O(n²), rất chậm, tạo rất nhiều rác heap, gây GC liên tục.
- StringBuilder giữ một mảng ký tự nội bộ có thể mở rộng; {{append("a")}} chỉ thêm vào cuối, không sao chép lại toàn bộ mỗi lần. Toàn bộ vòng lặp là O(n), sau đó {{toString()}} tạo String kết quả một lần.

### Vì sao các phương án còn lại sai
- **B sai**: immutable là nguyên nhân gây chậm, không phải làm nối nhanh hơn.
- **C sai**: Compiler chỉ tối ưu hóa phép nối đơn lẻ hằng số (ví dụ {{"a" + "b"}} ghép ngay tại biên dịch), không tối ưu hóa tự động cả vòng lặp gán lại {{s}}.
- **D sai**: StringBuilder được thiết kế cho nối nhiều lần, trong trường hợp này nhanh hơn String rất nhiều.

> Senior tip: Dùng StringBuilder khi nối trong vòng lặp hoặc số lần không xác định trước. Dùng {{+}} cho vài phép nối hằng số (compiler đã ghép sẵn). Nếu cần chuỗi không thể bị sửa sau khi tạo, gọi {{toString()}} hoặc dùng {{String.join(...)}}."`
},
{
  id: 'qz-core-057', topic: 'core', level: 'senior',
  q: `~~~java
Integer a = 200;
Integer b = 200;
System.out.println(a == b);
~~~
Kết quả in ra là gì, và tại sao?`,
  options: [
    'true, vì == trên wrapper so sánh giá trị chứ không phải tham chiếu',
    'true, vì Integer cache mặc định lưu các giá trị đến 1000',
    'ném NullPointerException',
    'false, vì 200 nằm ngoài khoảng cache mặc định (-128 đến 127), mỗi lần boxing tạo object Integer riêng biệt, và == so sánh tham chiếu'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- Autoboxing {{Integer a = 200}} gọi {{Integer.valueOf(200)}}. Mặc định, cache chỉ lưu các giá trị từ -128 đến 127 (có thể mở rộng bằng tham số JVM {{-XX:AutoBoxCacheMax}}). 200 nằm ngoài cache, nên mỗi lần boxing tạo một object Integer mới trên heap. {{a}} và {{b}} trỏ tới hai object khác nhau, và {{==}} trên wrapper so sánh tham chiếu (địa chỉ trên heap), không so sánh giá trị → in ra {{false}}.
- Nếu muốn so sánh giá trị, dùng {{a.equals(b)}} hoặc {{a.intValue() == b.intValue()}}.

### Vì sao các phương án còn lại sai
- **A sai**: {{==}} trên wrapper so sánh tham chiếu, không phải giá trị. Chỉ với {{int}}/{{long}} primitive thì {{==}} so sánh giá trị.
- **B sai**: Cache mặc định chỉ đến 127, không phải 1000.
- **C sai**: {{a}} và {{b}} không null, không ném ngoại lệ nào.

> Senior tip: Quy tắc an toàn: dùng {{Objects.equals(a, b)}} khi so sánh wrapper, và dùng primitive {{int}}/{{long}} thay vì {{Integer}}/{{Long}} khi biến không cần mang giá trị null — vừa tránh lỗi so sánh, vừa tránh boxing. Hạn chế so sánh wrapper bằng {{==}} vì kết quả có thể thay đổi tùy cấu hình JVM và phạm vi cache.`
},
{
  id: 'qz-core-058', topic: 'core', level: 'senior', multi: true,
  q: 'Về exception checked và unchecked trong Java, phát biểu nào sau đây đúng? (Chọn 2)',
  options: [
    'IOException là checked exception: method gọi bắt buộc phải catch hoặc khai báo throws',
    'Checked exception có thể bỏ qua không xử lý khi chạy trên Java 17 trở lên',
    'IllegalArgumentException là unchecked exception: không bắt buộc phải catch hoặc throws',
    'Unchecked exception phải được khai báo trong mệnh đề throws của method'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- **A**: Checked exception là các class extends {{Exception}} nhưng không phải extends {{RuntimeException}} (ví dụ IOException, SQLException). Compiler bắt buộc method gọi phải xử lý bằng try/catch hoặc khai báo {{throws}}, nếu không sẽ không biên dịch được. Ép người lập trình xử lý các lỗi ngoài sự kiểm soát của code (mất mạng, lỗi file, lỗi database…).
- **C**: Unchecked exception extends {{RuntimeException}} hoặc {{Error}} (ví dụ IllegalArgumentException, NullPointerException). Đây thường là lỗi lập trình (truyền đối số sai, truy cập phần tử ngoài mảng…), compiler không bắt bắt buột phải catch hay throws, nhưng cũng không ngăn bạn xử lý nếu muốn.

### Vì sao các phương án còn lại sai
- **B sai**: Không có phiên bản Java nào cho phép bỏ qua checked exception mà không cần xử lý; quy tắc này áp dụng cho tất cả phiên bản.
- **D sai**: {{throws}} bắt buộc với checked exception; unchecked exception có thể khai báo trong {{throws}} nhưng không bắt buộc.

> Senior tip: Không nên catch {{Exception}} rộng và nuốt lỗi. Với checked exception (IOException, SQLException), hãy xử lý cụ thể hoặc ném weiter lên với thông tin ngữ cảnh. Với unchecked exception, hãy sửa lỗi gốc chứ không dùng try/catch để che bụng.`
},
{
  id: 'qz-core-059', topic: 'core', level: 'mid',
  q: `~~~java
try (A a = new A(); B b = new B()) {
    // làm việc với a và b
}
~~~
Nếu thân try ném lỗi, thì việc đóng resource diễn ra như thế nào?`,
  options: [
    'Đóng B trước rồi A (ngược thứ tự khai báo); cả hai đều được đóng kể cả khi có lỗi, và lỗi khi đóng được ghi vào danh sách suppressed của lỗi chính',
    'Chỉ đóng A, B bị bỏ qua vì đã có lỗi',
    'Không đóng gì cho đến khi bắt lỗi xong',
    'Đóng A trước rồi B theo thứ tự khai báo'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Try-with-resources đảm bảo mọi resource khai báo trong ngoặc đều được đóng, bất kể thân try kết thúc bình thường hay ném lỗi. Thứ tự đóng là **ngược lại thứ tự khai báo**: {{B}} đóng trước, {{A}} đóng sau. Nếu việc đóng resource cũng ném lỗi, lỗi đó được gán vào danh sách suppressed ({{getSuppressed()}}) của exception chính (lỗi trong thân try), không bị làm mất.
- Đây là lý do nên dùng try-with-resources cho connection, socket, file thay vì đóng thủ công trong finally — tránh connection leak, ví dụ connection HikariCP không được trả lại pool.

### Vì sao các phương án còn lại sai
- **B sai**: Tất cả resource đều được đóng, không bị bỏ qua.
- **C sai**: Đóng xảy ra tự động ngay khi ra khỏi khối try, không chờ bắt lỗi xong.
- **D sai**: Thứ tự đúng là ngược lại khai báo (B trước, A sau), không phải theo thứ tự khai báo.

> Senior tip: Resource quan trọng nhất trong backend là connection database, socket, file. Dùng try-with-resources ở mọi nơi và đừng bắt lỗi trong {{close()}} bằng câu lệnh rỗng — nếu không bạn sẽ mất dấu vết lỗi đóng resource, đặc biệt là connection bị rò rỉ khỏi pool HikariCP.`
},
{
  id: 'qz-core-060', topic: 'core', level: 'senior',
  q: `~~~java
List<String> items = ...;
if (items instanceof List<String>) {
    // ...
}
~~~
Dòng {{instanceof}} trên sẽ ra sao khi biên dịch?`,
  options: [
    'Chạy bình thường, kiểm tra được danh sách chứa String',
    'Chỉ báo lỗi khi runtime nếu danh sách rỗng',
    'Lỗi biên dịch: không thể dùng tham số kiểu với instanceof do type erasure, vì List<String> và List<Integer> có cùng kiểu runtime là List',
    'Cảnh báo nhưng vẫn chạy bình thường'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Java sử dụng **type erasure**: thông tin tham số kiểu ({{<String>}}, {{<Integer>}}) bị xóa đi sau khi biên dịch. Tại runtime, {{List<String>}} và {{List<Integer>}} đều chỉ là {{List}}, không có cách nào biết danh sách chứa phần tử kiểu gì. Do đó {{instanceof List<String>}} không hợp lệ và compiler báo lỗi.
- Cách làm đúng: {{if (items instanceof List)}} rồi ép kiểu với {{@SuppressWarnings("unchecked")}}, hoặc sử dụng wildcard {{List<?>}} khi chỉ cần đọc.

### Vì sao các phương án còn lại sai
- **A, B, D sai**: Đây là lỗi biên dịch cứng, không phải cảnh báo hay lỗi runtime.

> Senior tip: Erasure cũng gây ra giới hạn khác: không thể overload hai method chỉ khác nhau bằng tham số kiểu (ví dụ {{in(List<String>)}} và {{in(List<Integer>)}} bị xóa thành cùng chữ ký), và không thể tạo mảng generic như {{new List<String>[10]}}.`
},
{
  id: 'qz-core-061', topic: 'core', level: 'mid',
  q: `~~~java
class Cha {
    static void hienThi() { System.out.println("Cha"); }
}
class Con extends Cha {
    static void hienThi() { System.out.println("Con"); }
}
Cha obj = new Con();
obj.hienThi();
~~~
In ra gì?`,
  options: [
    '"Con" vì kiểu runtime của đối tượng là Con',
    'Lỗi biên dịch vì không thể gọi static method qua biến instance',
    'Lỗi runtime',
    '"Cha" vì static method bị ẩn (method hiding), gọi theo kiểu khai báo của biến tại thời điểm biên dịch, không áp dụng đa hình'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- Static method không tham gia đa hình (không thể override). Khi gọi qua biến, compiler quyết định method dựa trên **kiểu khai báo của biến** ({{Cha}}), không phải kiểu thực tế của đối tượng ({{Con}}). Vì vậy in ra "{{Cha}}". Phép gọi này được gọi là method hiding: class con "Ẩn" method static của cha chứ không phải ghi đè.
- Khuyến nghị: gọi static method trực tiếp qua tên class ({{Cha.hienThi()}}) để code rõ ràng, tránh nhầm lẫn.

### Vì sao các phương án còn lại sai
- **A sai**: Đa hình chỉ áp dụng cho instance method, không áp dụng cho static.
- **B sai**: Gọi static qua biến instance là hợp lệ (mặc dù IDE thường hiện cảnh báo), compiler giải quyết dựa trên kiểu biến.
- **C sai**: Code chạy được và in "{{Cha}}".

> Senior tip: Không nên khai báo static method cùng tên trong class cha và con — dễ gây hiểu lầm về đa hình. Nếu cần đa hình, hãy dùng instance method không static.`
},
{
  id: 'qz-core-062', topic: 'core', level: 'senior',
  q: `~~~java
void hoanDoi(StringBuilder a, StringBuilder b) {
    StringBuilder tam = a;
    a = b;
    b = tam;
}
StringBuilder x = new StringBuilder("A");
StringBuilder y = new StringBuilder("B");
hoanDoi(x, y);
~~~
Sau khi gọi {{hoanDoi}}, x và y có giá trị gì?`,
  options: [
    'x="A", y="B": Java truyền đối số theo giá trị; đối với object, giá trị truyền là bản sao của tham chiếu, nên chỉ hoán đổi các bản sao cục bộ, không ảnh hưởng x và y',
    'x="B", y="A" (hai tham chiếu đã được hoán đổi)',
    'ném NullPointerException',
    'x="A", y="A"'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Java luôn truyền tham số theo giá trị (pass-by-value). Với object, giá trị được sao chép chính là **tham chiếu** (địa chỉ trên heap). Trong {{hoanDoi}}, {{a}} và {{b}} là bản sao của tham chiếu {{x}} và {{y}}; việc gán {{a = b; b = tam}} chỉ thay đổi các biến cục bộ trong method, không làm thay đổi biến {{x}} và {{y}} bên ngoài → x vẫn "{{A}}", y vẫn "{{B}}".
- Phân biệt: gán lại tham số ({{a = b}}) không ảnh hưởng caller, nhưng gọi method thay đổi nội dung object qua tham chiếu (ví dụ {{x.append("X")}}) thì caller nhìn thấy được, vì cả hai tham chiếu trỏ cùng một object.

### Vì sao các phương án còn lại sai
- **B sai**: Đây là hiểu lầm "truyen tham chiếu" — Java không hỗ trợ truyền tham chiếu theo cách đó.
- **C sai**: {{x}} và {{y}} đều không null.
- **D sai**: Không có thao tác nào khiến cả hai trỏ cùng đối tượng.

> Senior tip: Khi muốn sửa đổi đối tượng của caller, hãy thay đổi nội dung object thông qua tham chiếu (gọi method mutator), chứ không phải gán lại tham số. Khi cần hoán đổi thực sự, hãy trả về kết quả hoặc đóng gói trong một wrapper object.`
},
{
  id: 'qz-core-063', topic: 'core', level: 'senior',
  q: `~~~java
void in(List<String> danhSach) { ... }
void in(List<Integer> danhSach) { ... }
~~~
Có thể overload hai method trên trong cùng một class không?`,
  options: [
    'Có, Java phân biệt được chúng tại runtime',
    'Có nếu một method static và một method không static',
    'Không: do type erasure, hai method bị xóa thành cùng chữ ký {{in(List)}}, nên compiler báo lỗi trùng tên method',
    'Chỉ bị lỗi nếu dùng raw type'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Type erasure xóa tham số kiểu sau khi biên dịch: cả {{List<String>}} và {{List<Integer>}} trở thành {{List}} tại runtime. Hai method {{in(List<String>)}} và {{in(List<Integer>)}} có cùng chữ ký sau khi xóa, nên compiler báo lỗi trùng định nghĩa method.
- Hai method có thể overload nếu chữ ký khác sau khi erasure, ví dụ {{in(List<String>)}} và {{in(Map<String, String>)}} là được.

### Vì sao các phương án còn lại sai
- **A sai**: Erasure làm mất thông tin kiểu tại runtime, không thể phân biệt.
- **B sai**: static hay không không đổi việc chữ ký bị xóa như vậy.
- **D sai**: Lỗi xảy ra ngay cả khi không dùng raw type.

> Senior tip: Khi thiết kế API generic, tránh đặt tên trùng cho method chỉ khác nhau bằng tham số kiểu; hãy đặt tên khác nhau (ví dụ {{inStrings}}, {{inIntegers}}) hoặc dùng wildcard nếu chỉ cần đọc.`
},
{
  id: 'qz-core-064', topic: 'core', level: 'mid',
  q: `~~~java
final List<String> list = new ArrayList<>();
list.add("a");
list = new ArrayList<>();
~~~
Dòng nào bị lỗi biên dịch?`,
  options: [
    '{{list.add("a")}} bị lỗi vì final chặn sửa nội dung object',
    'Cả hai đều chạy bình thường',
    'Cả hai đều bị lỗi',
    '{{list = new ArrayList<>()}} bị lỗi vì final chặn gán lại tham chiếu, nhưng {{list.add("a")}} vẫn được phép'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- {{final}} áp dụng cho **tham chiếu**, không phải đối tượng. Sau {{final List<String> list = new ArrayList<>();}}, biến {{list}} không thể gán lại bằng một đối tượng khác → dòng {{list = new ArrayList<>()}} lỗi biên dịch. Nhưng nội dung của đối tượng vẫn có thể thay đổi → {{list.add("a")}} chạy bình thường.
- {{final}} không làm danh sách thành immutable. Nếu cần danh sách không thể sửa, dùng {{List.copyOf(list)}} hoặc {{Collections.unmodifiableList(...)}}.

### Vì sao các phương án còn lại sai
- **A sai**: {{add}} thay đổi nội dung object, không gán lại tham chiếu, nên được phép.
- **B, C sai**: Một dòng chạy, một dòng lỗi như trên.

> Senior tip: {{final}} reference chặn gán lại biến, chặn không việc thay đổi trạng thái bên trong object. Đừng nhẫn lẫn với immutable (không thể thay đổi nội dung) — hai khái niệm khác nhau.`
},
{
  id: 'qz-core-065', topic: 'core', level: 'mid',
  q: `~~~java
class NhanVien {
    String ma;
    NhanVien(String ma) { this.ma = ma; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof NhanVien)) return false;
        NhanVien khac = (NhanVien) o;
        return ma.equals(khac.ma);
    }
}
Set<NhanVien> hop = new HashSet<>();
hop.add(new NhanVien("NV01"));
hop.add(new NhanVien("NV01"));
System.out.println(hop.size());
~~~
Kết quả in ra là gì, và tại sao?`,
  options: [
    '2, vì equals được override nhưng hashCode không, nên hai object bằng nhau có hashCode khác nhau (dựa theo địa chỉ đối tượng), HashSet lưu cả hai',
    '1, vì HashSet dùng equals để loại trùng, hai object có mã bằng nhau bị coi là trùng',
    'lỗi biên dịch vì hashCode phải được override khi override equals',
    '0, vì HashSet không cho phép phần tử trùng'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- HashSet lưu không có phần tử trùng lặp. Khi thêm, nó tính {{hashCode()}} để chọn bucket, sau đó dùng {{equals()}} để kiểm tra đã có phần tử giống nhau chưa.
- Class trên chỉ override {{equals()}} theo {{ma}} mà không override {{hashCode()}}. Mặc định, {{hashCode()}} được thừa kế từ {{Object.hashCode()}}, giá trị này dựa trên địa chỉ trên heap, không liên quan đến {{ma}}. Hai object {{new NhanVien("NV01")}} bằng nhau theo {{equals()}} (cùng {{ma}}) nhưng có hashCode khác nhau. Chúng rơi vào bucket khác nhau, và HashSet không bao giờ so sánh {{equals}} giữa chúng → lưu cả hai → in ra {{2}}.

### Vì sao các phương án còn lại sai
- **B sai**: {{equals()}} chỉ được sử dụng sau khi {{hashCode()}} đã chọn cùng bucket. Nếu hashCode khác nhau, HashSet không qua bước so sánh {{equals}}.
- **C sai**: Java không bắt buột phải override {{hashCode()}} khi override {{equals()}}, nhưng là lỗi nguy hiểm nếu bỏ qua.
- **D sai**: HashSet cho phép thêm, chỉ không lưu phần tử trùng; ở đây hai object bị coi là khác nhau nên đều được lưu.

> Senior tip: Luôn override {{hashCode()}} cùng lúc khi override {{equals()}}, và tính hashCode từ chính những trường mà {{equals()}} dùng để so sánh. Ngược lại, HashSet/HashMap sẽ bị "mất" dữ liệu âm thầm, cực kỳ khó debug.`
},
{
  id: 'qz-core-066', topic: 'core', level: 'mid',
  q: `~~~java
String a = "toan";
String b = new String("toan");
String c = b.intern();
System.out.println(a == b);
System.out.println(a == c);
~~~
Kết quả in ra là gì, và tại sao?`,
  options: [
    'true, true',
    'false, true',
    'true, false',
    'false, false'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{String}} là immutable và Java duy trì một **string pool** (bộ nhớ đệm chuỗi) để tái sử dụng các chuỗi hằng. {{String a = "toan"}} lấy "{{toan}}" từ pool.
- {{new String("toan")}} luôn tạo một object mới trên heap, ngoài pool, nên {{a == b}} so sánh tham chiếu → {{false}}.
- {{b.intern()}} đưa chuỗi vào pool (hoặc trả về bản đã có trong pool), trỏ về cùng bản với {{a}}, nên {{a == c}} → {{true}}.

### Vì sao các phương án còn lại sai
- **A sai**: {{a == b}} là false vì {{b}} là object heap mới, không phải bản trong pool.
- **C sai**: {{a == c}} là true sau khi gọi {{intern()}}.
- **D sai**: {{a == c}} là true.

> Senior tip: Luôn dùng {{equals()}} để so sánh nội dung chuỗi, đừng dùng {{==}} trừ khi bạn chắc chẳng cả hai đều là bản trong pool (sau {{intern()}} hoặc chuỗi hằng). Dùng {{==}} sai sẽ gây lỗi im lặng rất khó tìm.`
},
{
  id: 'qz-core-067', topic: 'core', level: 'senior',
  q: `~~~java
Integer so = null;
int primitive = so;
System.out.println(primitive);
~~~
Đoạn code trên xảy ra gì khi chạy?`,
  options: [
    'In ra 0',
    'In ra null',
    'ném NullPointerException vì đang unboxing một Integer null thành int primitive',
    'lỗi biên dịch vì không thể gán Integer null cho int'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Autoboxing chuyển {{int}} sang {{Integer}} (gọi {{Integer.valueOf()}}). Unboxing ngược lại, chuyển {{Integer}} sang {{int}} (gọi {{intValue()}}).
- Khi {{so}} là {{null}}, unboxing gọi {{so.intValue()}} trên tham chiếu null → ném {{NullPointerException}} tại runtime. Đây là lỗi rất dễ gặp khi ép kiểu wrapper về primitive mà không kiểm tra null trước.

### Vì sao các phương án còn lại sai
- **A, B sai**: Code không chạy đến bước in ra, vì đã ném exception trước đó.
- **D sai**: Code biên dịch bình thường; lỗi chỉ xuất hiện khi chạy (runtime).

> Senior tip: Dùng primitive {{int}} thay vì {{Integer}} khi biến không cần mang giá trị null — vừa tránh lỗi unboxing null, vừa giảm boxing và tiêu dùng bộ nhớ. Nếu phải dùng wrapper, hãy dùng {{Objects.equals()}} hoặc kiểm tra null trước khi unbox.`
},
{
  id: 'qz-core-068', topic: 'core', level: 'senior', multi: true,
  q: `~~~java
try {
    Files.readAllLines(Path.of("du-lieu.txt"));
} catch (IOException e) {
    System.out.println("A");
} catch (FileNotFoundException e) {
    System.out.println("B");
} finally {
    System.out.println("C");
}
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'Lỗi biên dịch: catch FileNotFoundException (lớp con) đặt sau IOException (lớp cha) là khối catch không bao giờ đến được (unreachable), nên đoạn code không biên dịch được',
    'Nếu file tồn tại, in ra A và C',
    'finally luôn được thực thi khi rời khỏi try, kể cả khi có return hoặc ném exception',
    'FileNotFoundException là checked exception không cần phải catch'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- **A**: {{FileNotFoundException}} extends {{IOException}}. Vì khối catch {{IOException}} đặt trước đã bắt được mọi lỗi I/O (bao gồm cả {{FileNotFoundException}}), khối catch {{FileNotFoundException}} sau sẽ không bao giờ được chạy. Compiler phát hiện này và báo lỗi "unreachable catch block", đoạn code không biên dịch.
- **C**: Khối {{finally}} luôn chạy khi rời khỏi {{try}}, bất kể có return, có break hay có ném exception. Đây là nơi thích hợp để đóng tài nguyên (nếu không dùng try-with-resources).

### Vì sao các phương án còn lại sai
- **B sai**: Đoạn code không biên dịch được, không có trường hợp in ra gì. Ngoài ra, nếu file tồn tại và không lỗi, không có exception ném ra nên chỉ {{finally}} in ra {{C}}, không in {{A}}.
- **D sai**: {{FileNotFoundException}} là checked exception (extends {{IOException}}), method gọi bắt buộc phải catch hoặc khai báo {{throws}}.

> Senior tip: Luôn đặt catch của lớp con trước lớp cha. Sử dụng try-with-resources thay cho {{finally}} để đóng tài nguyên an toàn hơn và tự xử lý suppressed exception.`
},
{
  id: 'qz-core-069', topic: 'core', level: 'mid',
  q: 'Lớp nào sau đây phải được triển khai để đối tượng có thể dùng trong câu lệnh try-with-resources?',
  options: [
    'Closeable (phương thức close() ném IOException)',
    'Cloneable',
    'Serializable',
    'AutoCloseable (phương thức close() ném Exception)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- Câu lệnh try-with-resources yêu cầu đối tượng khai báo trong ngoặc phải implements {{AutoCloseable}}. Compiler sẽ sinh mã gọi {{close()}} tự động khi ra khỏi khối try, bất kể thành công hay ném exception.
- {{AutoCloseable.close()}} ném {{Exception}} (rộng hơn), trong khi {{Closeable.close()}} ném {{IOException}}. {{Closeable}} extends {{AutoCloseable}}, nên cả hai đều dùng được, nhưng điều kiện thiết yếu là {{AutoCloseable}}.

### Vì sao các phương án còn lại sai
- **A sai**: {{Closeable}} cũng được (vì extends {{AutoCloseable}}), nhưng nó không phải là điều kiện bắt buộc thiết yếu; {{AutoCloseable}} mới là giao diện cơ bản.
- **B, C sai**: {{Cloneable}} và {{Serializable}} không liên quan đến việc đóng tài nguyên.

> Senior tip: Ưu tiên try-with-resources cho connection, stream, socket thay vì đóng thủ công trong {{finally}}. Nó giúp tránh rò rỉ connection (ví dụ connection HikariCP không được trả về pool) và không làm mất vết lỗi khi đóng bản thân cũng ném exception.`
},
{
  id: 'qz-core-070', topic: 'core', level: 'senior', multi: true,
  q: 'Với danh sách số, phát biểu nào đúng về wildcard {{? extends Number}} và {{? super Integer}}? (Chọn 2)',
  options: [
    'List<? extends Number> có thể thêm Integer vào vì Integer là con của Number',
    'List<? extends Number> có thể đọc phần tử ra dưới dạng Number, nhưng không được thêm phần tử nào vào (trừ null)',
    'List<? super Integer> chỉ có thể đọc phần tử dưới dạng Integer',
    'List<? super Integer> có thể thêm Integer vào, nhưng khi đọc ra chỉ đảm bảo được kiểu Object'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: B và D.**

### Vì sao đúng
- **B**: Quy tắc PECS (Producer-Extends, Consumer-Super). Với {{List<? extends Number>>}}, bạn chỉ biết phần tử là Number hoặc kiểu con của Number, nên đọc ra an toàn dưới dạng {{Number}}. Nhưng bạn không thể thêm Integer (hoặc bất kỳ Number nào) vì danh sách thực tế có thể là {{List<Double>>}} hoặc {{List<Float>>}}, thêm Integer sẽ phá vỡ kiểu an toàn. Chỉ được thêm {{null}}.
- **D**: Với {{List<? super Integer>>}}, bạn biết phần tử là Integer hoặc kiểu cha (Number, Object…), nên có thể thêm {{Integer}}. Nhưng khi đọc ra, compiler chỉ đảm bảo được kiểu {{Object}}, vì phần tử thực tế có thể là Number hay Object.

### Vì sao các phương án còn lại sai
- **A sai**: Thêm Integer vào {{List<? extends Number>>}} không an toàn (danh sách có thể là {{List<Double>>}}).
- **C sai**: Với {{List<? super Integer>>}}, đọc ra chỉ đảm bảo được {{Object}}, chứ không chắc là {{Integer}}.

> Senior tip: Nhớ PECS: dùng {{? extends T}} khi chỉ đọc (producer), dùng {{? super T}} khi chỉ ghi (consumer). Nếu vừa đọc vừa ghi kiểu T, dùng trực tiếp {{List<T>>}} không dùng wildcard.`
},
{
  id: 'qz-core-071', topic: 'core', level: 'senior',
  q: `~~~java
class MayChu {
    static int x = 10;
    static {
        x = 20;
        System.out.println("block: " + x);
    }
    static int y = x;
    static {
        System.out.println("block2: " + y);
    }
}
public class Main {
    public static void main(String[] args) {
        new MayChu();
    }
}
~~~
In ra gì khi chạy Main?`,
  options: [
    'block: 20, block2: 20',
    'block: 20, block2: 10',
    'block: 10, block2: 20',
    'lỗi biên dịch vì không thể gán x hai lần'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Các trường static và khối static được thực thi theo thứ tự xuất hiện từ trên xuống dưới, khi lớp được tải lần đầu.
- Bước 1: {{x = 10}}. Bước 2: khối static đầu gán {{x = 20}} rồi in "{{block: 20}}". Bước 3: {{y = x}} nên {{y = 20}}. Bước 4: khối static thứ hai in "{{block2: 20}}".

### Vì sao các phương án còn lại sai
- **B, C sai**: {{y}} nhận giá trị sau khi {{x}} đã được gán là 20, nên {{y}} là 20, không phải 10.
- **D sai**: Java cho phép gán lại trường static nhiều lần; khởi tạo static chạy tuần tự.

> Senior tip: Tránh để giá trị của một trường static phụ thuộc vào khối static đặt phía trước — code dễ bị hiểu nhầm và khó bảo trì. Nên khởi tạo các trường static rõ ràng, hạn chế dùng khối static phức tạp.`
},
{
  id: 'qz-core-072', topic: 'core', level: 'senior',
  q: `~~~java
void capPhat(int[] mang) {
    mang = new int[] {9, 9, 9};
}
int[] goc = {1, 2, 3};
capPhat(goc);
System.out.println(java.util.Arrays.toString(goc));
~~~
In ra gì?`,
  options: [
    '[9, 9, 9]: mảng được thay đổi trong method',
    'ném NullPointerException',
    '[1, 2, 3]: Java truyền tham chiếu sao chép, gán lại tham số trong method không ảnh hưởng mảng gốc',
    'lỗi biên dịch'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Java luôn truyền tham số theo giá trị (pass-by-value). Với mảng (là đối tượng), giá trị được sao chép chính là **tham chiếu** (địa chỉ trên heap). Trong {{capPhat}}, {{mang}} là bản sao của tham chiếu {{goc}}. Việc gán lại tham số {{mang}} bằng một mảng mới chỉ thay đổi tham số cục bộ trong method, không làm thay đổi biến {{goc}} bên ngoài → mảng gốc vẫn là {{[1, 2, 3]}}.
- Phân biệt: gán lại tham số ({{mang}}) không ảnh hưởng caller, nhưng thay đổi nội dung mảng qua tham chiếu (ví dụ {{mang[0] = 9}}) thì caller nhìn thấy được, vì cả hai tham chiếu trỏ cùng một đối tượng.

### Vì sao các phương án còn lại sai
- **A sai**: Đây là hiểu lầm "truyền tham chiếu" — Java không hỗ trợ truyền tham chiếu theo cách đó.
- **B, D sai**: {{goc}} không null, và code biên dịch bình thường.

> Senior tip: Khi muốn sửa đổi đối tượng của caller, hãy thay đổi nội dung đối tượng thông qua tham chiếu (gọi phương thức mutator), chứ không phải gán lại tham số. Khi cần hoán đổi thực sự, hãy trả về kết quả hoặc đóng gói trong một wrapper object.`
},
{
  id: 'qz-core-073', topic: 'core', level: 'lead',
  q: `~~~java
void them(Collection<?> hop) {
    hop.add("x");
}
~~~
Dòng {{hop.add("x")}} có bị lỗi biên dịch không, và tại sao?`,
  options: [
    'không lỗi, vì ? đại diện cho bất kỳ kiểu nào nên thêm được chuỗi',
    'lỗi vì Collection là giao diện không thể add',
    'chỉ lỗi nếu hop rỗng',
    'lỗi: với Collection<?> (wildcard không giới hạn), không thể thêm phần tử nào vào ngoài null, vì compiler không biết kiểu phần tử thực tế là gì'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- {{Collection<?>}} là wildcard không giới hạn (unbounded wildcard), nghĩa là "danh sách chứa phần tử của một kiểu nào đó, nhưng không biết kiểu đó là gì". Vì compiler không biết kiểu thực tế, nó không cho thêm bất kỳ phần tử cụ thể nào vào (trừ {{null}}, vì null là thành viên của mọi kiểu). Khi đọc, phần tử chỉ đảm bảo là {{Object}}.

### Vì sao các phương án còn lại sai
- **A sai**: {{?}} không phải "bất kỳ kiểu cũng thêm được"; nó là kiểu không xác định, thêm sẽ phá vỡ an toàn kiểu.
- **B sai**: {{Collection}} là giao diện nhưng có method {{add()}}, có thể gọi trên đối tượng thực hiện (ví dụ ArrayList).
- **C sai**: Lỗi xảy ra tại thời điểm biên dịch, không phụ thuộc danh sách rỗng hay không.

> Senior tip: Nếu cần thêm phần tử kiểu T vào danh sách, hãy dùng {{Collection<T>>}} hoặc {{Collection<? super T>>}} (theo PECS). Dùng {{Collection<?>}} khi chỉ muốn đọc mọi thứ dưới dạng {{Object}}.`
},
{
  id: 'qz-core-074', topic: 'core', level: 'lead', multi: true,
  q: 'Vì sao khuyến khích dùng class immutable (như String, record) làm key trong HashMap/HashSet, và điều gì xảy ra nếu trường dùng trong equals/hashCode bị thay đổi sau khi đã đưa vào HashMap? (Chọn 2)',
  options: [
    'Nếu trường của key bị thay đổi, hashCode thay đổi theo, key có thể "bị lạc" trong bucket cũ và get() trả về null dù key vẫn nằm trong map — lỗi im lặng, rất khó debug',
    'HashMap tự động cập nhật lại bucket khi trường của key thay đổi, nên không có vấn đề gì',
    'HashMap yêu cầu key phải immutable, nếu key thay đổi sẽ ném IllegalArgumentException ngay lập tức',
    'Tính immutable giúp giá trị hashCode ổn định theo thời gian, nên key luôn được tìm thấy ở bucket đã put, tránh bị mất truy cập'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: A và D.**

### Vì sao đúng
- **A**: HashMap chọn bucket theo {{hashCode()}} của key. Nếu trường dùng trong {{equals()}} và {{hashCode()}} bị thay đổi sau khi đã put, hashCode thay đổi, nhưng key vẫn nằm ở bucket cũ. Lúc {{get()}} thì tìm theo hashCode mới, đến bucket khác, không tìm thấy key → trả về {{null}} dù key vẫn nằm trong map. Đây là lỗi im lặng, cực kỳ khó debug trên production.
- **D**: Class immutable (giá trị không đổi sau khi tạo) đảm bảo {{hashCode()}} ổn định suốt vòng đời của key, nên key luôn được tìm thấy ở bucket đã put. String, Integer, record là ví dụ điển hình dùng làm key.

### Vì sao các phương án còn lại sai
- **B sai**: HashMap không tự động di chuyển key sang bucket mới khi trường thay đổi; nó không theo dõi sự thay đổi bên trong key.
- **C sai**: HashMap không ném ngoại lệ khi key thay đổi; lỗi là im lặng (get trả về null), rất khó phát hiện.

> Senior tip: Đừng dùng đối tượng có thể thay đổi làm key trong HashMap/HashSet. Nếu bắt buộc, hãy tạo bản sao immutable hoặc thiết kế lại để key không thay đổi sau khi đã đưa vào map.`
},
{
  id: 'qz-kotlin-021', topic: 'kotlin', level: 'mid',
  q: `Một API Kotlin trả về {{user: User?}} (biến có thể giữ null). Một lập trình viên chuyển từ Java sang Kotlin viết hàm lấy tên như sau:

~~~java
fun tenCuaUser(user: User?): String {
    return user!!.name
}
~~~

Gọi {{tenCuaUser(null)}} xảy ra gì?`,
  options: [
    'Trả về chuỗi rỗng ""',
    'Ném KotlinNullPointerException vì {{!!}} buộc coi giá trị không null, bỏ qua kiểm tra tại runtime',
    'Trả về chuỗi "null"',
    'Lỗi biên dịch vì {{user}} có kiểu nullable'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- Kiểu nullable {{User?}} có nghĩa là biến có thể lưu null hoặc một tham chiếu tới User.
- {{!!}} là toán tử "not-null assertion": nó yêu cầu compiler tin lời lập trình viên, bỏ qua kiểm tra null và sinh mã kiểm tra tại runtime. Nếu giá trị thực tế là null, Kotlin ném {{KotlinNullPointerException}} ngay tại dòng {{user!!.name}}.

### Vì sao các phương án còn lại sai
- **A sai**: Kotlin không tự biến null thành chuỗi rỗng.
- **C sai**: Kotlin không ép null thành chuỗi "null".
- **D sai**: Code biên dịch được; {{!!}} chính là cách lập trình viên khai báo "đã tự kiểm tra". Lỗi chỉ xuất hiện khi chạy, rất khó phát hiện nếu không có test.

> Senior tip: Hạn chế dùng {{!!}} trong code server. Nếu dữ liệu từ bên ngoài có thể null, hãy dùng safe call {{?.}} kết hợp Elvis {{?:}}, ví dụ {{user?.name ?: "Chưa có"}}; chỉ dùng {{!!}} khi thực sự chắc chắn giá trị không null.`
},
{
  id: 'qz-kotlin-022', topic: 'kotlin', level: 'mid',
  q: `Xét đoạn Kotlin sau:

~~~java
data class SanPham(val id: Int) {
    var ten: String = ""
}
val a = SanPham(1).apply { ten = "May" }
val b = SanPham(1).apply { ten = "Ao" }
println(a == b)
~~~
In ra gì?`,
  options: [
    'false',
    'Lỗi biên dịch vì data class không được khai báo property trong thân class',
    'true',
    'Ném IllegalArgumentException'
  ],
  answer: 2,
  explain: `**Đáp án đúng: true.**

### Vì sao đúng
- Data class tự sinh {{equals()}}, {{hashCode()}}, {{toString()}}, {{copy()}} và các hàm {{componentN()}} chỉ dùng các property trong **constructor chính** (ngoặc ngay sau tên class). Ở đây chỉ có {{id}}.
- {{ten}} khai báo trong **thân class**, nên bị bỏ qua: hai object cùng {{id}} nhưng {{ten}} khác vẫn được coi là bằng nhau.
- {{apply}} là scope function: trả về chính đối tượng sau khi cấu hình, nên {{a}} và {{b}} là hai instance khác nhau nhưng {{a == b}} trả về true.

### Vì sao các phương án còn lại sai
- **A sai**: equals chỉ so sánh {{id}}, cùng là 1 nên true.
- **B sai**: Kotlin cho phép khai báo property thêm trong thân data class; chúng chỉ không tham gia các hàm sinh sẵn.
- **D sai**: Không có ngoại lệ nào được ném ra.

> Senior tip: Nếu dùng data class làm key trong HashMap/HashSet, nhớ chỉ constructor chính tham gia hashCode — thay đổi property trong thân class không làm key "bị lạc", nhưng equals cũng không phản ánh property đó, dễ gây sai lầm nghiệp vụ.`
},
{
  id: 'qz-kotlin-023', topic: 'kotlin', level: 'senior',
  q: `Xét đoạn Kotlin sau:

~~~java
fun String?.hienThi(): String = this ?: "(chưa có)"
val x: String? = null
println(x.hienThi())
~~~
In ra gì?`,
  options: [
    'null',
    'Ném NullPointerException',
    'Lỗi biên dịch vì extension không được khai báo cho kiểu nullable',
    '(chưa có)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: (chưa có).**

### Vì sao đúng
- Extension function **không thêm method thật vào class**; compiler dịch nó thành hàm tĩnh nhận đối tượng làm tham số đầu (receiver). Do đó không cần instance thật để gọi, và tham số kiểu {{String?}} cho phép truyền null.
- Khi {{x}} là null, {{this}} trong extension là null, biểu thức {{this ?: "(chưa có)"}} trả về giá trị mặc định. Không có NullPointerException vì code không truy cập thành viên qua tham chiếu null.
- Nếu {{hienThi}} là phương thức thành viên gọi trên chuỗi null thì mới ném lỗi.

### Vì sao các phương án còn lại sai
- **A sai**: Elvis {{?:}} trả về chuỗi mặc định, không phải null.
- **B sai**: Extension gọi trên null được phép; chỉ phương thức thành viên gọi trên null mới ném NullPointerException.
- **C sai**: Kotlin cho phép khai báo extension trên kiểu nullable (receiver kiểu {{String?}}).

> Senior tip: Extension trên kiểu nullable rất hữu ích cho hàm tiện ích (ví dụ kiểm tra rỗng/null); nhưng đừng khai báo nhiều extension cùng tên cho receiver khác nhau — dễ gây nhầm khi giải quyết overload tại thời điểm biên dịch.`
},
{
  id: 'qz-kotlin-024', topic: 'kotlin', level: 'mid',
  q: `Xét đoạn Kotlin sau:

~~~java
data class KetQua(val ma: Int, var thongBao: String = "")
val k = KetQua(100).apply {
    thongBao = "Hoàn thành"
}
println(k.thongBao)
~~~
In ra gì?`,
  options: [
    'Hoàn thành',
    '',
    'null',
    'Lỗi biên dịch'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Hoàn thành.**

### Vì sao đúng
- Scope function là hàm Kotlin giúp thực thi một khối lệnh trong bối cảnh của một đối tượng. Bốn hàm phổ biến: {{let}} (trả về kết quả khối lambda, tham chiếu là {{it}}), {{also}} (trả về đối tượng gốc, dùng cho side effect), {{apply}} (trả về đối tượng gốc, dùng để cấu hình, tham chiếu là {{this}}), {{run}} (trả về kết quả khối lambda, tham chiếu là {{this}}).
- {{apply}} trả về chính đối tượng {{KetQua}} sau khi gán {{thongBao}}, nên {{k}} giữ đối tượng đã cấu hình và in ra "Hoàn thành".

### Vì sao các phương án còn lại sai
- **B, C sai**: {{apply}} không trả về chuỗi hay null, mà trả về đối tượng đang được cấu hình.
- **D sai**: {{thongBao}} là {{var}} nên được gán lại trong {{apply}}; code hợp lệ.

> Senior tip: Dùng {{apply}} khi muốn cấu hình nhiều thành viên rồi dùng tiếp đối tượng; dùng {{let}} khi muốn biến đổi đối tượng thành một giá trị khác. Không lẫn lộn: {{apply}} trả về đối tượng, còn {{let}} trả về cái khối lambda trả ra.`
},
{
  id: 'qz-kotlin-025', topic: 'kotlin', level: 'senior',
  q: `Xét đoạn Kotlin sau trong hai module khác nhau:

~~~java
// module thư viện
sealed class TrangThaiDonHang
class DaGiao : TrangThaiDonHang()

// module ứng dụng (khác module thư viện)
class DaHuy : TrangThaiDonHang()   // <-- dòng này
~~~
Dòng trên xảy ra gì khi biên dịch module ứng dụng?`,
  options: [
    'Biên dịch bình thường',
    'Lỗi biên dịch: lớp con của sealed class phải nằm cùng module (trước Kotlin 1.5 là cùng package)',
    'Biên dịch được nhưng khi dùng {{when}} sẽ ném lỗi runtime',
    'Chỉ lỗi khi lớp con thêm thuộc tính mới'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Lỗi biên dịch.**

### Vì sao đúng
- {{sealed}} class/interface đóng cửa hệ phân loại: compiler biết **toàn bộ** các lớp con, và chúng phải nằm cùng module (Kotlin 1.5+; bản cũ hơn yêu cầu cùng package). Nhờ đó biểu thức {{when}} có thể bỏ {{else}} vì compiler kiểm tra exhaustiveness (đã xử lý đủ mọi kiểu con).
- Vì lớp con phải được compiler thấy tại thời điểm biên dịch, module ứng dụng **không được** kế thừa sealed class từ module thư viện khác → báo lỗi ngay khi biên dịch.

### Vì sao các phương án còn lại sai
- **A sai**: ràng buộc cùng module là bắt buộc, không phải khuyến khích.
- **C, D sai**: Lỗi xảy ra ngay lúc biên dịch, trước khi đến khi chạy hay dùng {{when}}.

> Senior tip: sealed phù hợp cho hệ phân loại kiểm soát được (trạng thái đơn hàng, kết quả API…). Nếu cần mở rộng từ bên ngoài thư viện, hãy dùng interface thường thay vì sealed.`
},
{
  id: 'qz-kotlin-026', topic: 'kotlin', level: 'senior', multi: true,
  q: `Về {{launch}} và {{async}} trong Kotlin Coroutines, phát biểu nào sau đây đúng? (Chọn 2)`,
  options: [
    '{{launch}} trả về {{Job}}, không mang giá trị kết quả của khối lệnh',
    '{{async}} trả về {{Deferred<T>>}}, lấy kết quả bằng {{.await()}}',
    '{{launch}} và {{async}} luôn tạo luồng hệ thống mới riêng biệt so với luồng gọi',
    '{{async}} không cần {{.await()}}, lấy kết quả ngay sau khi gọi'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- **A**: {{launch}} là "chạy và quên", trả về {{Job}} dùng để huỷ hoặc đợi hoàn thành; khối lệnh không trả giá trị ra ngoài. Phù hợp tác vụ phía sau (ghi log, gửi thông báo).
- **B**: {{async}} tính toán và trả về {{Deferred<T>>}} (hứa hẹn giá trị kiểu {{T}}). Gọi {{.await()}} là suspension point: coroutine hiện tại tạm dừng chờ kết quả mà không block luồng.

### Vì sao các phương án còn lại sai
- **C sai**: Coroutine không bằng thread. {{launch}} và {{async}} lên lịch tác vụ trên dispatcher, có thể chạy trên luồng hiện tại hoặc pool chung, không tự tạo luồng mới. Để chuyển luồng dùng {{Dispatchers.Default}} hoặc {{Dispatchers.IO}}.
- **D sai**: Deferred chưa chứa giá trị khi gọi {{async}}, phải gọi {{.await()}} (hoặc đợi hoàn thành) mới lấy được.

Cả hai kế thừa coroutine context của scope cha. Structured concurrency: coroutine con nằm trong scope, thất bại của con lan tới cha (trừ khi dùng {{supervisorScope}}).

> Senior tip: trong API server, tránh dùng {{launch}} "mang nhào" không theo dõi Job. Nếu request bị hủy, coroutine con vẫn chạy rồi thất bại vì client đã ngắt kết nối. Luôn gắn {{launch}} vào scope của request và huỷ khi request kết thúc.`
},
{
  id: 'qz-kotlin-027', topic: 'kotlin', level: 'mid',
  q: `Xét đoạn Kotlin sau:

~~~java
suspend fun layDuLieu(): String {
    delay(1000)   // tạm dừng không block luồng
    return "ket qua"
}

fun main() = runBlocking {
    println(layDuLieu())
}
~~~
Phát biểu nào đúng về {{suspend}}?`,
  options: [
    '{{suspend}} hàm tự chạy trên luồng riêng, không cần coroutine',
    '{{suspend}} là từ khóa của Java',
    '{{suspend}} chỉ đánh dấu hàm có thể tạm dừng (suspension point), phải được gọi từ coroutine hoặc hàm suspend khác',
    'Hàm suspend không được ném ngoại lệ'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- {{suspend}} (xắn-pend) là từ khóa đánh dấu hàm **có thể tạm dừng** thực thi tại các suspension point (như {{delay}}), rồi sau đó tiếp tục. Nó **không** có nghĩa là chạy trên luồng mới hay chạy nền.
- Hàm suspend chỉ được gọi từ coroutine (ví dụ trong {{launch}}, {{async}}, {{runBlocking}}) hoặc từ hàm suspend khác. Gọi từ hàm thường không phải coroutine sẽ lỗi biên dịch.
- Hàm suspend vẫn chạy trên luồng của coroutine đó, trừ khi dùng {{withContext(Dispatchers...)}} để chuyển dispatcher.

### Vì sao các phương án còn lại sai
- **A sai**: {{suspend}} không tự tạo luồng.
- **B sai**: {{suspend}} là từ khóa Kotlin, Java không có.
- **D sai**: Hàm suspend hoàn toàn có thể ném ngoại lệ, caller dùng try/catch như thường.

> Senior tip: Khi mentee nói "suspend function chạy riêng thread", hãy sửa ngay: suspend chỉ là "có thể tạm dừng và chờ", không phải "biến thành đa luồng". Cần dispatcher mới chuyển luồng.`
},
{
  id: 'qz-kotlin-028', topic: 'kotlin', level: 'lead', multi: true,
  q: `Module Kotlin có file {{Network.kt}} chứa hàm top-level:

~~~java
@file:JvmName("Mang")
fun layDuLieu(): String = "ok"
~~~

Code Java cũ gọi hàm này thế nào, và nếu bỏ annotation thì Java gọi bằng tên gì? (Chọn 2)`,
  options: [
    'Không annotation: Java gọi {{NetworkKt.layDuLieu()}}',
    'Có {{@file:JvmName("Mang")}}: Java gọi {{Mang.layDuLieu()}}',
    '{{@JvmStatic}} dùng để đổi tên hàm top-level',
    'Java bắt buộc phải dùng {{@file:JvmName}}'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- **A**: Hàm top-level trong Kotlin được compiler đóng gói vào một class mang tên file cộng {{Kt}}. File {{Network.kt}} → class {{NetworkKt}}, nên Java gọi {{NetworkKt.layDuLieu()}}.
- **B**: Annotation {{@file:JvmName("Mang")}} đặt ở đầu file thay đổi tên class Java thành {{Mang}}, giúp Java gọi {{Mang.layDuLieu()}} gọn hơn, tránh tên {{...Kt}} kỳ cục trong API công khai.

### Vì sao các phương án còn lại sai
- **C sai**: {{@JvmStatic}} dùng để sinh method static cho thành viên trong companion object, **không** dùng để đổi tên hàm top-level.
- **D sai**: Annotation tuỳ chọn; nếu bỏ thì Java vẫn gọi được qua tên mặc định {{NetworkKt}}.

> Senior tip: Khi chia sẻ thư viện Kotlin với team Java, hãy đặt tên Java thân thiện bằng {{@file:JvmName}} và viết test Java gọi API công khai để phát hiện sớm tên kỳ lạ hoặc chữ kỳ bị type erasure ảnh hưởng.`
},
{
  id: 'qz-kotlin-029', topic: 'kotlin', level: 'mid',
  q: `Xét đoạn Kotlin sau:

~~~java
data class DonHang
~~~
Dòng này xảy ra gì?`,
  options: [
    'Biên dịch được, tạo object không có thuộc tính',
    'Chỉ lỗi khi dùng equals hoặc hashCode',
    'Tự sinh một tham số ẩn',
    'Lỗi biên dịch: data class bắt buộc có ít nhất 1 tham số trong constructor chính'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Lỗi biên dịch.**

### Vì sao đúng
- Data class yêu cầu constructor chính có **ít nhất 1 tham số**, vì các hàm sinh sẵn ({{equals}}, {{hashCode}}, {{toString}}, {{copy}}, {{componentN}}) cần căn cứ vào thuộc tính. Không có tham số → compiler báo lỗi "Parameterless data class is not allowed".
- Nếu thực sự cần một object đánh dấu không dữ liệu, hãy dùng {{object}} (singleton) hoặc class thường.

### Vì sao các phương án còn lại sai
- **A, C sai**: Kotlin không tự thêm tham số và không cho data class không tham số.
- **B sai**: Lỗi là lúc biên dịch, không chờ đến khi dùng.

> Senior tip: Data class thiết kế để chứa dữ liệu (value object), không dùng làm dấu hiệu hay danh sách rỗng. Muốn singleton hãy dùng {{object}}.`
},
{
  id: 'qz-kotlin-030', topic: 'kotlin', level: 'senior',
  q: `Xét đoạn Kotlin sau:

~~~java
lateinit var cauHinh: CauHinh
println(cauHinh.ten)   // chưa gán giá trị
~~~
Khi chạy đến dòng in, kết quả là gì?`,
  options: [
    'In ra null',
    'Tự chờ cho đến khi có giá trị',
    'Ném UninitializedPropertyAccessException',
    'Lỗi biên dịch vì {{lateinit}} phải dùng với kiểu nullable'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Ném UninitializedPropertyAccessException.**

### Vì sao đúng
- {{lateinit}} (khởi tạo muộn) dùng cho thuộc tính {{var}} **không nullable**, khi không thể gán giá trị ngay khi khai báo (ví dụ tiêm dependency, khởi tạo trong ciclo vòng đời framework). Compiler bỏ qua kiểm tra khởi tạo, nhưng đọc trước khi gán → ném {{UninitializedPropertyAccessException}} với thông báo biến chưa được khởi tạo.
- Kiểm tra trước khi đọc bằng {{::cauHinh.isInitialized}} (trả về boolean).
- {{lateinit}} **không được** dùng với kiểu nullable ({{String?}}), với {{val}}, hoặc với kiểu primitive ({{Int}}, {{Long}}…).

### Vì sao các phương án còn lại sai
- **A, B sai**: Kotlin không tự trả null và không tự chờ; đọc chậm thành exception ngay lập tức.
- **D sai**: Ngược lại, {{lateinit}} yêu cầu kiểu **không nullable** và phải là {{var}}.

> Senior tip: Dùng {{lateinit}} chỉ khi thật sự cần (tiêm field, kiểm thử). Nếu có thể, hãy khai báo {{val}} và gán ngay trong constructor — code rõ ràng hơn và không rủi ro đọc trước khi khởi tạo.`
}
);