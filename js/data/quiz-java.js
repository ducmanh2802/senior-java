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
},

{
  id: 'qz-collections-007', topic: 'collections', level: 'mid',
  q: `~~~java
List<String> list = List.of("a", "b");
list.set(0, "c");
~~~
Dòng {{list.set(0, "c")}} trên ra sao khi chạy?`,
  options: [
    'Thay đổi phần tử đầu thành "c"',
    'Ném NullPointerException',
    'Lỗi biên dịch',
    'Ném UnsupportedOperationException vì danh sách từ List.of là bất biến'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- {{List.of}} (Java 9+) trả về danh sách **bất biến** (immutable). Gọi {{add}}, {{remove}}, {{set}}, {{clear}} đều ném ngay {{UnsupportedOperationException}}. Ngoài ra, {{List.of}} không chấp nhận phần tử null (ném {{NullPointerException}}).

### Vì sao các phương án còn lại sai
- **A sai**: Danh sách bất biến không cho thay đổi phần tử.
- **B sai**: Không có null ở đây, nên không ném NullPointerException; lỗi là UnsupportedOperationException do cố gắng sửa danh sách bất biến.
- **C sai**: Code biên dịch bình thường; lỗi chỉ xuất hiện khi chạy.

> Senior tip: Dùng {{List.of}} khi muốn tạo danh sách hằng số an toàn (ví dụ cấu hình, danh sách mã trạng thái). Nếu cần danh sách có thể sửa, hãy dùng {{new ArrayList<>(List.of(...))}} hoặc {{Arrays.asList(...)}} (chú ý {{Arrays.asList}} là có thể sửa phần tử nhưng không thay đổi kích thước).`
},
{
  id: 'qz-collections-008', topic: 'collections', level: 'mid',
  q: `~~~java
List<String> list = new ArrayList<>(List.of("a", "b", "c"));
for (String x : list) {
    list.add("d");
}
~~~
Đoạn code trên xảy ra gì khi chạy?`,
  options: [
    'Chạy bình thường, in ra a, b, c',
    'Phần tử "d" xuất hiện ngay trong vòng lặp đang chạy',
    'Ném ConcurrentModificationException vì sửa bản sở hữu trong khi đang lặp',
    'Bỏ qua phần tử mới và chỉ lặp qua phần tử cũ'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Iterator của ArrayList (mà vòng lặp for-each dùng trong suốt quá trình chạy) là **fail-fast**: nó ghi nhớ {{modCount}} (số lần sửa cấu trúc) khi bắt đầu lặp. Nếu {{modCount}} thay đổi do {{list.add}} bên ngoài iterator, lần tiếp theo gọi {{next()}} ném ngay {{ConcurrentModificationException}}. Đây là phòng lỗi phát hiện sớm thay vì để hành vi khó dự đoán.

### Vì sao các phương án còn lại sai
- **A sai**: Code không chạy bình thường; ném exception ngay khi thử lấy phần tử tiếp theo sau khi add.
- **B sai**: Phần tử mới không xuất hiện trong vòng lặp đang chạy; iterator ném exception trước.
- **D sai**: Iterator không "bỏ qua" một cách an toàn; nó ném exception để báo lỗi lập trình viên.

> Senior tip: Nếu cần xóa phần tử trong khi lặp, hãy dùng {{iterator.remove()}} (phương thức của iterator, không phải {{list.remove}}). Nếu cần thêm phần tử, hãy lặp qua một bản sao ({{new ArrayList<>(list)}}) hoặc thu thập vào danh sách mới rồi gán lại. ConcurrentModificationException cũng có thể xảy ra ở single-thread nếu sửa danh sách trong vòng lặp, như ví dụ trên.`
},
{
  id: 'qz-collections-009', topic: 'collections', level: 'senior',
  q: 'PriorityQueue<Integer> đã thêm các số 5, 1, 9, 3. Gọi poll() hai lần. Kết quả lần đầu và lần thứ hai là gì?',
  options: [
    '1, 3',
    '5, 1',
    '1, 5',
    '5, 9'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- PriorityQueue là hàng đợi ưu tiên dựa trên **min-heap** theo thứ tự tự nhiên (số nhỏ nhất ưu tiên cao nhất) theo mặc định. {{poll()}} lấy và xóa phần tử nhỏ nhất. Lần đầu lấy 1 (phần tử nhỏ nhất). Sau khi xóa 1, heap điều chỉnh lại và phần tử nhỏ nhất còn lại là 3. Lần thứ hai lấy 3. Kết quả: 1, 3.

### Vì sao các phương án còn lại sai
- **B sai**: 5 là phần tử lớn nhất, không phải được poll đầu tiên.
- **C sai**: Sau khi poll 1, phần tử nhỏ nhất còn lại là 3 (không phải 5).
- **D sai**: 5 và 9 là hai phần tử lớn nhất, poll lấy phần tử nhỏ nhất trước.

> Senior tip: Duyệt PriorityQueue bằng for-each hoặc iterator **không đảm bảo thứ tự đã sắp xếp**; chỉ {{poll}}/{{peek}} đảm bảo lấy phần tử nhỏ nhất đầu tiên. Nếu cần duyệt theo thứ tự, hãy sao chép rồi sắp xếp, hoặc dùng TreeSet.`
},
{
  id: 'qz-collections-010', topic: 'collections', level: 'senior',
  q: `~~~java
class KhachHang {
    String ma;
    KhachHang(String ma) { this.ma = ma; }
    @Override public boolean equals(Object o) { ... so sánh theo ma ... }
    @Override public int hashCode() { ... tính theo ma ... }
}
Map<KhachHang, String> map = new HashMap<>();
KhachHang k = new KhachHang("KH01");
map.put(k, "Nguyen Van A");
k.ma = "KH02"; // thay đổi trường dùng trong equals/hashCode sau khi đã put
map.get(k);
~~~
Gọi {{map.get(k)}} sau khi đổi {{k.ma}} trả về gì, và tại sao?`,
  options: [
    'Trả về "Nguyen Van A" bình thường',
    'Ném IllegalStateException vì key đã bị thay đổi',
    'HashMap tự động di chuyển k sang bucket mới phù hợp',
    'Trả về null vì hashCode của k thay đổi, tìm ở bucket khác, key bị lạc'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- HashMap chọn bucket theo {{hashCode()}} của key khi put. Sau khi {{k.ma}} thay đổi, {{hashCode()}} của k cũng thay đổi (vì tính theo ma). Lúc {{map.get(k)}}, HashMap tính hash mới, đi đến bucket khác, không tìm thấy k (k vẫn nằm ở bucket cũ) → trả về null, mặc dù key vẫn có mặt trong bản đồ. Đây là lỗi im lặng, cực kỳ khó debug.

### Vì sao các phương án còn lại sai
- **A sai**: Key đã bị "lạc" bucket, get không tìm thấy.
- **C sai**: HashMap không ném exception khi key thay đổi; lỗi là im lặng (get trả về null).
- **D sai**: HashMap không tự động theo dõi hay di chuyển key khi trường bên trong thay đổi.

> Senior tip: Đừng dùng đối tượng có thể thay đổi làm key trong HashMap/HashSet. Nếu bắt buộc, hãy tạo bản sao immutable hoặc đảm bảo key không thay đổi sau khi đã đưa vào bản đồ. String, Integer, record là ví dụ điển hình làm key an toàn.`
},
{
  id: 'qz-collections-011', topic: 'collections', level: 'senior',
  q: `~~~java
Map<String, String> map = new HashMap<>(7);
for (int i = 0; i < 11; i++) {
    map.put("key" + i, String.valueOf(i));
}
~~~
Sau khi thêm 11 phần tử vào HashMap trên (constructor nhận số 7), dung lượng của bảng băm bên trong là bao nhiêu?`,
  options: [
    '7 (HashMap giữ nguyên con số truyền vào)',
    '8 (dung lượng được làm tròn lên lũy thừa của 2 gần nhất)',
    '11 (tăng theo đúng số phần tử đã thêm)',
    '16 (bảng đã co một lần từ 8 lên 16 khi vượt ngưỡng)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- Constructor {{new HashMap<>(7)}} không tạo bảng 7 ô. HashMap chuẩn hóa bằng {{tableSizeFor(7)}} = 8 (lũy thừa của 2 gần nhất lớn hơn hoặc bằng 7). Bảng thực sự được cấp phát khi phần tử đầu tiên được put vào, với capacity 8.
- Vị trí bucket tính bằng {{(n - 1) & hashCode(key)}}, phép AND này chỉ phân bổ đều khi {{n}} là lũy thừa của 2 — đó là lý do HashMap luôn làm tròn lên lũy thừa 2.
- Load factor mặc định 0.75 nên ngưỡng resize = 8 × 0.75 = 6. Phần tử thứ 7 làm size vượt 6, kích hoạt co gấp đôi 8 → 16. Phần tử thứ 8–11 vẫn vừa trong bảng 16 (ngưỡng tiếp theo là 12), nên sau 11 phần tử dung lượng là 16.

### Vì sao các phương án còn lại sai
- **A sai**: 7 chỉ là tham số gợi ý ban đầu, không phải capacity thực tế.
- **B sai**: 8 là capacity ngay sau khi khởi tạo; sau 11 phần tử bảng đã co thêm một lần.
- **C sai**: HashMap không tăng capacity theo từng phần tử, nó cấp mảng theo lũy thừa 2.

> Senior tip: Nếu biết trước khoảng 1000 phần tử, hãy dùng {{new HashMap<>(1500)}} để tránh nhiều lần co và rehash trên đường dẫn quan trọng.`
},
{
  id: 'qz-collections-012', topic: 'collections', level: 'senior',
  q: `~~~java
class LuuTruNguoiDung<K, V> extends LinkedHashMap<K, V> {
    private final int toiDa = 3;
    LuuTruNguoiDung() { super(16, 0.75f, true); } // accessOrder = true
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> cu) {
        return size() > toiDa;
    }
}
LuuTruNguoiDung<String, String> cache = new LuuTruNguoiDung<>();
cache.put("a", "1");
cache.put("b", "2");
cache.put("c", "3");
cache.get("a"); // truy cập "a"
cache.put("d", "4"); // vượt mức tối đa
~~~
Sau lệnh {{put("d", "4")}}, entry nào bị xoá khỏi cache?`,
  options: [
    'Entry "b" (ít được truy cập gần đây nhất trong danh sách theo thứ tự truy cập)',
    'Entry "a"',
    'Entry "c"',
    'Không entry nào bị xoá'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- LinkedHashMap giữ một danh sách liên kết kép nối tất cả entry, bên cạnh bảng băm như HashMap. Constructor tham số thứ ba {{accessOrder = true}} làm cho mỗi {{get}}/{{put}} di chuyển entry đó về cuối danh sách; đầu danh sách luôn là entry lâu không được dùng nhất.
- Thứ tự sau {{cache.get("a")}} là: b → c → a. Lúc {{put("d")}} thì size thành 4 > 3, {{removeEldestEntry}} trả về true, entry đầu danh sách ("b") bị xoá. Cache còn lại: c, a, d.

### Vì sao các phương án còn lại sai
- **B sai**: "a" vừa được get nên được đưa về cuối danh sách, không phải entry lâu nhất.
- **C sai**: "c" vẫn mới hơn "b", chưa tới lượt bị xoá.
- **D sai**: {{removeEldestEntry}} được gọi sau mỗi lệnh put; khi size vượt ngưỡng sẽ xoá entry đầu.

> Senior tip: Đây là cách cài LRU đơn giản, phù hợp cache nhỏ trong một đơn vị. Trên production đa luồng, LinkedHashMap không thread-safe: phải bọc {{Collections.synchronizedMap}} và khoá bên ngoài khi duyệt, hoặc dùng thư viện chuyên dụng như Caffeine.`
},
{
  id: 'qz-collections-013', topic: 'collections', level: 'senior', multi: true,
  q: 'Hai luồng thao tác cùng lúc trên một ConcurrentHashMap đã có dữ liệu: luồng A duyệt bằng for-each, luồng B liên tục put/xoá các phần tử khác. Phát biểu nào sau đây đúng? (Chọn 2)',
  options: [
    'Iterator của ConcurrentHashMap là weakly consistent: nó phản ánh trạng thái bản đồ tại hoặc sau thời điểm tạo iterator, và không ném ConcurrentModificationException khi bản đồ được sửa trong lúc duyệt',
    'Sửa ConcurrentHashMap trong khi đang dùng iterator của nó luôn ném ConcurrentModificationException ngay lập tức',
    'size() trả về chính xác số phần tử ngay cả khi có luồng khác đang cập nhật, vì toàn bộ bản đồ bị khoá khi đếm',
    'size() là ước lượng: tổng baseCount cộng các counterCell (giống LongAdder), không khoá toàn bản đồ, nên con số có thể chênh lệch một ít dưới tải cao'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: A và D.**

### Vì sao đúng
- **A**: Iterator của ConcurrentHashMap được thiết kế "weakly consistent": nó có thể thấy một phần, toàn bộ, hoặc không thấy những thay đổi diễn ra sau khi iterator bắt đầu; quan trọng là không ném ConcurrentModificationException khi bản đồ được sửa song song.
- **D**: ConcurrentHashMap không khoá toàn bản đồ khi đếm. Nó giữ baseCount cộng thêm mảng counterCell (ý tưởng giống LongAdder, mỗi luồng cập nhật ô riêng). {{size()}} tổng hợp các ô này; một đọc có thể thấy giá trị chưa cập nhật xong, nên kết quả là ước lượng, không chính xác tuyệt đối dưới tải cao.

### Vì sao các phương án còn lại sai
- **B sai**: Khác ArrayList fail-fast, iterator của ConcurrentHashMap chủ đích không ném ConcurrentModificationException, để việc duyệt không chặn các luồng khác ghi.
- **C sai**: Không có khoá toàn bản đồ khi {{size()}}; vì là ước lượng, đừng dùng size() để ra quyết định đòi hỏi chính xác (ví dụ "nếu size == 0 thì xoá dữ liệu").

> Senior tip: Khi cần thao tác nguyên tử theo điều kiện dưới tải cao, hãy dùng {{compute}}, {{merge}}, {{putIfAbsent}} thay vì đọc {{size()}} hoặc {{containsKey}} rồi mới put — tránh race giữa bước kiểm tra và bước hành động.`
},
{
  id: 'qz-collections-014', topic: 'collections', level: 'senior',
  q: 'Trong hệ thống thanh toán, hai luồng cùng gọi {{map.computeIfAbsent("don-hang-101", ma -> goiApiThanhToan(ma))}} khi key "don-hang-101" chưa có. Hàm goiApiThanhToan mất khoảng 2 giây. Phát biểu nào chính xác nhất về ConcurrentHashMap?',
  options: [
    'Chỉ một luồng được gọi goiApiThanhToan; luồng còn lại đợi và nhận luôn giá trị đã lưu',
    'Cả hai luồng đều có thể gọi goiApiThanhToan, nhưng chỉ giá trị của luồng hoàn thành trước được lưu; trong lúc tính toán, các luồng khác thao tác với key cùng bin sẽ bị chặn',
    'Hàm mapping không bao giờ bị gọi hai lần vì ConcurrentHashMap dùng khoá toàn bản đồ cho computeIfAbsent',
    'ConcurrentHashMap ném IllegalStateException vì không cho phép hàm mapping chạy lâu'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{computeIfAbsent}} nguyên tử ở khâu "kiểm tra rồi ghi" trên mỗi bin, nhưng khoá bin được giữ trong suốt thời gian hàm mapping chạy. Hai luồng tranh chấp cùng key chưa có thì hàm mapping có thể chạy hai lần; chỉ giá trị của luồng hoàn thành trước được giữ lại.
- Trong 2 giây gọi API, các luồng khác muốn put/get/compute các key rơi vào cùng bin sẽ bị chặn: độ trễ tăng đột biến trên những key trông có vẻ không liên quan, rất khó đoán nguyên nhân khi chưa hiểu cơ chế khoá theo bin.

### Vì sao các phương án còn lại sai
- **A sai**: ConcurrentHashMap không đảm bảo hàm mapping chỉ chạy một lần cho mỗi key (đây không phải "ensure-once" như LoadingCache).
- **C sai**: Không khoá toàn bản đồ, chỉ khoá bin chứa key đang tính toán.
- **D sai**: Không có exception cho hàm mapping chạy lâu; hậu quả là các luồng khác trên cùng bin bị chặn, không phải lỗi.

> Senior tip: Giữ hàm mapping trong computeIfAbsent ngắn, chỉ thao tác trong bộ nhớ. Việc gọi API/database nên thực hiện bên ngoài khoá: tính trước rồi putIfAbsent, hoặc dùng Caffeine LoadingCache nạp bất đồng bộ.`
},
{
  id: 'qz-collections-015', topic: 'collections', level: 'mid',
  q: `~~~java
Set<String> cacMa = Set.of("KH01", "KH02", "KH01");
~~~
Lệnh trên xảy ra gì khi chạy?`,
  options: [
    'Tạo set có 2 phần tử "KH01", "KH02" (bỏ phần tử trùng im lặng)',
    'Ném IllegalArgumentException vì có phần tử trùng "KH01"',
    'Lỗi biên dịch vì Set là interface nên không gọi được phương thức tĩnh',
    'Ném NullPointerException vì phần tử trùng'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{Set.of}} (Java 9+) là static factory tạo set bất biến (immutable). Nó từ chối phần tử trùng và ném ngay {{IllegalArgumentException}} ("duplicate element: KH01") tại thời điểm tạo, không bỏ qua im lặng. Phần tử null cũng bị từ chối với {{NullPointerException}}.

### Vì sao các phương án còn lại sai
- **A sai**: Set.of không lọc trùng một cách im lặng; trùng là lỗi lập trình nên nó ném exception ngay.
- **C sai**: Interface từ Java 8 có phương thức tĩnh, code biên dịch bình thường; lỗi chỉ xuất hiện lúc chạy.
- **D sai**: Phần tử trùng gây IllegalArgumentException; NullPointerException chỉ xảy ra khi truyền phần tử null.

> Senior tip: List.of chấp nhận phần tử trùng, còn Set.of và Map.of từ chối trùng (Map.of trùng key). Nếu cần set có thể sửa, hãy dùng {{new HashSet<>(Arrays.asList(...))}} hoặc {{Collectors.toSet()}}.`
},
{
  id: 'qz-collections-016', topic: 'collections', level: 'senior',
  q: 'Cần xây dựng {{PriorityQueue<Integer>}} chứa 1 triệu số ngẫu nhiên đã có sẵn trong một List. Cách nào nhanh hơn và tại sao?',
  options: [
    'new PriorityQueue<>(danhSach) nhanh hơn: constructor dùng heapify từ dưới lên (bottom-up sift-down) tổng cộng O(n), còn gọi offer() một triệu lần là O(log n) mỗi lần, tổng O(n log n)',
    'Giống nhau, vì cả hai đều phải đi qua một triệu phần tử',
    'Gọi offer() lặp nhanh hơn, vì offer chỉ tốn O(1) mỗi phần tử',
    'Không thể so sánh, vì PriorityQueue luôn tự sắp xếp phần tử ngay khi thêm'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Constructor nhận Collection gọi {{heapify}}: sift-down từ chỉ số n/2 - 1 ngược về 0. Tổng chi phí là O(n) vì các nút gần đáy cần dịch chuyển rất ít bước, khác hẳn O(n log n) của cách chèn từng phần tử.
- Gọi {{offer()}} một triệu lần: mỗi lần là O(log n) trong trường hợp xấu (sift-up từ lá về gốc), tổng O(n log n), chậm hơn rõ rệt khi dữ liệu đã có sẵn.

### Vì sao các phương án còn lại sai
- **B sai**: O(n) và O(n log n) khác nhau đáng kể ở quy mô lớn.
- **C sai**: offer không phải O(1); chèn vào heap phải điều chỉnh cấu trúc để phần tử nhỏ nhất luôn ở gốc.
- **D sai**: "Tự sắp xếp" nghĩa là giữ thuộc tính heap (min ở gốc), mảng bên trong không hề được sort hoàn toàn; hai cách vẫn so sánh được.

> Senior tip: Dữ liệu đã có sẵn thì truyền Collection vào constructor thay vì offer lặp. Nhớ thêm: duyệt PriorityQueue bằng for-each hoặc iterator không đảm bảo thứ tự tăng dần; chỉ poll/peek đảm bảo phần tử nhỏ nhất được lấy ra trước.`
},
{
  id: 'qz-collections-017', topic: 'collections', level: 'senior',
  q: `~~~java
TreeMap<String, Integer> bang = new TreeMap<>();
bang.put("a", 1); bang.put("b", 2); bang.put("c", 3); bang.put("d", 4);
SortedMap<String, Integer> view = bang.subMap("b", true, "d", true);
bang.put("f", 6);      // thêm key ngoài phạm vi view
view.put("g", 7);      // cố thêm key "g" qua view
~~~
Lệnh {{view.put("g", 7)}} xảy ra gì?`,
  options: [
    'Thành công; "g" xuất hiện cả trong view lẫn trong bảng gốc',
    'Thành công trong view nhưng không hiển thị khi duyệt vì "g" nằm ngoài phạm vi',
    'Ném IllegalArgumentException vì "g" nằm ngoài phạm vi ["b", "d"] của view',
    'Ném ConcurrentModificationException vì bảng gốc vừa bị sửa'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- {{subMap(from, fromInclusive, to, toInclusive)}} trả về một view sống (backed view): thay đổi trên bảng gốc được phản ánh vào view nếu key nằm trong khoảng, và thao tác trên view cũng ảnh hưởng ngược lại bảng gốc.
- Nhưng mọi thao tác ghi qua view phải nằm trong khoảng đã khai báo. Key "g" lớn hơn "d" (ngoài khoảng ["b", "d"]) nên {{IllegalArgumentException}} được ném ra ngay.
- Lệnh {{bang.put("f", 6)}} vẫn thành công vì "f" chỉ cần hợp lệ với bảng gốc; view vẫn chỉ thấy b, c, d.

### Vì sao các phương án còn lại sai
- **A và B sai**: View không bao giờ chấp nhận key ngoài phạm vi, cũng không "chèn rồi ẩn đi".
- **D sai**: Sửa bảng gốc không làm hỏng view đã tạo; ConcurrentModificationException chỉ có thể xảy ra nếu sửa cấu trúc bảng gốc trong khi đang duyệt view bằng iterator/for-each.

> Senior tip: View phạm vi của TreeMap rất tiện cho truy vấn kiểu "đơn hàng từ ngày A đến ngày B" (subMap/headMap/tailMap), nhưng hãy nhớ đây là view sống, không phải bản sao độc lập.`
},
{
  id: 'qz-collections-018', topic: 'collections', level: 'mid',
  q: `~~~java
List<Integer> diem = new ArrayList<>(List.of(5, 1, 20, 8));
diem.remove(20); // lập trình viên muốn xoá phần tử có giá trị 20
~~~
Lệnh trên xảy ra gì khi chạy?`,
  options: [
    'Ném IndexOutOfBoundsException: remove(20) được hiểu là chỉ số 20, vượt quá kích thước 4 của danh sách',
    'Xoá phần tử có giá trị 20, danh sách còn [5, 1, 8]',
    'Lỗi biên dịch vì remove(int) và remove(Object) bị mập mờ khi gọi với số 20',
    'Ném ClassCastException vì 20 không khớp kiểu phần tử'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Quy tắc chọn phương thức nạp chồng (overload resolution) của Java: literal 20 có kiểu int khớp chính xác với {{remove(int index)}} mà không cần boxing, nên được ưu tiên hơn {{remove(Object)}} (cần autoboxing thành Integer). Vì vậy {{remove(20)}} xoá chỉ số 20, trong khi danh sách chỉ có 4 phần tử → {{IndexOutOfBoundsException}}.

### Vì sao các phương án còn lại sai
- **B sai**: Muốn xoá theo giá trị phải gọi {{remove(Integer.valueOf(20))}} hoặc {{removeIf(x -> x == 20)}}; literal int luôn được hiểu là chỉ số.
- **C sai**: Không mập mờ khi biên dịch; int nguyên thủy khớp remove(int) chính xác hơn, code vẫn compile bình thường.
- **D sai**: Không liên quan đến ép kiểu; exception là do chỉ số ngoài phạm vi.

> Senior tip: Với List<Integer> hoặc List<Long>, hãy luôn nghĩ kỹ trước khi gọi remove với một số: nó là chỉ số, không phải giá trị. Đây là lỗi rất dễ gặp khi refactor code từ List<String> sang List<Integer>.`
},
{
  id: 'qz-collections-019', topic: 'collections', level: 'senior', multi: true,
  q: 'Muốn xoá mọi phần tử bắt đầu bằng "an" trong ArrayList chứa ["an", "anh", "ba", "ca"] trong khi đang duyệt. Cách nào an toàn (không ném ConcurrentModificationException và không bỏ sót phần tử)? (Chọn 2)',
  options: [
    'Dùng Iterator: while (it.hasNext()) { if (it.next().startsWith("an")) it.remove(); }',
    'Gọi ds.removeIf(x -> x.startsWith("an")) một lần',
    'Dùng for-each (for (String x : ds)) và gọi ds.remove(x) ngay khi khớp',
    'Dùng for (int i = 0; i < ds.size(); i++) nếu ds.get(i).startsWith("an") thì ds.remove(i) rồi vẫn i++'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- **A**: {{it.remove()}} xoá đúng phần tử iterator đang trỏ tới và cập nhật lại {{expectedModCount}} bên trong iterator, nên {{modCount}} không lệch, không ném ConcurrentModificationException.
- **B**: ArrayList ghi đè {{removeIf}}: duyệt một lượt trong nội bộ, xoá mọi phần tử thỏa điều kiện bằng cơ chế tương tự iterator, không ném ConcurrentModificationException, lại gọn code.

### Vì sao các phương án còn lại sai
- **C sai**: for-each dùng iterator ẩn; gọi {{ds.remove(x)}} ngoài iterator làm {{modCount}} tăng, lần kế tiếp iterator gọi {{next()}} ném ngay ConcurrentModificationException.
- **D sai**: Sau {{ds.remove(i)}}, các phần tử phía sau dịch về trước, nhưng i++ vẫn chạy nên phần tử vừa dịch vào vị trí i bị bỏ qua: "anh" nằm ngay sau "an" sẽ không bao giờ được kiểm tra (không ném exception nhưng kết quả sai).

> Senior tip: Fail-fast chỉ là best effort, không bảo đảm luôn phát hiện sửa đổi. Nguyên tắc: khi đang duyệt, chỉ được thay đổi cấu trúc qua {{iterator.remove()}} hoặc {{removeIf()}}, còn lại hãy duyệt bản sao hoặc thu thập danh sách xoá rồi xử lý sau.`
},
{
  id: 'qz-collections-020', topic: 'collections', level: 'senior',
  q: `~~~java
ArrayList<String> ds = new ArrayList<>();
// add 11 phần tử, chưa gọi ensureCapacity trước
~~~
Sau khi thêm 11 phần tử, dung lượng của mảng bên trong là bao nhiêu?`,
  options: [
    '11 (tăng đúng bằng số phần tử)',
    '16 (co gấp đôi kiểu HashMap từ 16)',
    '20 (mặc định 10 rồi cộng thêm 10)',
    '15 (mặc định 10, mỗi lần co thêm một nửa: 10 + 5 = 15)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- ArrayList khởi tạo mảng rỗng (DEFAULTCAPACITY_EMPTY_ELEMENTDATA); phần tử đầu tiên được thêm thì cấp phát mảng dung lượng 10.
- Khi phần tử thứ 11 vượt quá capacity, phương thức grow() tính: newCapacity = oldCapacity + (oldCapacity >> 1) = 10 + 5 = 15, rồi sao chép mảng cũ sang. Với 11 phần tử, chưa chạm ngưỡng 15 nên chưa co lần thứ hai: dung lượng cuối là 15.
- Nhân số học hình học giúp chi phí thêm vào cuối là O(1) amortized: mỗi phần tử trung bình chỉ bị sao chép một hằng số lần.

### Vì sao các phương án còn lại sai
- **A sai**: ArrayList không cấp phát lại theo từng phần tử, sẽ tốn O(n) mỗi lần nếu vậy.
- **B sai**: Co gấp đôi (16, 32...) là chiến lược của HashMap, không phải ArrayList.
- **C sai**: 10 là dung lượng lần đầu; các lần sau cộng thêm một nửa (10 + 5 = 15, rồi 15 + 7 = 22...), không cộng thêm 10.

> Senior tip: Nếu biết trước sẽ thêm hàng nghìn phần tử, hãy gọi ensureCapacity(n) một lần để tránh nhiều lần sao chép mảng; sau khi thêm xong, trimToSize() cắt mảng về đúng số phần tử để tiết kiệm bộ nhớ.`
},
{
  id: 'qz-concurrency-056', topic: 'concurrency', level: 'senior',
  q: 'Thread A ghi {{data = 123}} rồi ghi {{ready = true}} (biến {{volatile boolean ready}}). Thread B đọc {{ready}} thấy {{true}} rồi đọc {{data}}. Phát biểu nào đúng?',
  options: [
    'B không chắc chắn thấy {{data = 123}}, vì {{data}} không phải volatile nên JVM có thể reorder phép ghi {{data}} sau phép ghi {{ready}}',
    'B đảm bảo thấy {{data = 123}}, vì ghi {{ready}} xảy ra trước đọc {{ready}} của B (quan hệ happens-before), nên mọi ghi trước đó của A, bao gồm {{data = 123}}, đều được B nhìn thấy',
    'B chỉ thấy {{data = 123}} nếu cả {{data}} và {{ready}} đều được khai báo volatile',
    'JVM cấm reorder mọi ghi quanh biến volatile, nên {{data}} chắc chắn được ghi trước {{ready}} mà không cần đồng bộ hóa thêm'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- Biến volatile tạo quan hệ **happens-before**: ghi {{ready}} (volatile write) xảy ra trước mọi lần đọc {{ready}} sau đó (volatile read), và mọi thao tác trước ghi đó trong cùng thread A (như {{data = 123}}) đều được thread B nhìn thấy khi B đọc {{ready}} = true. Đây là mẫu "safe publication" cơ bản: dữ liệu thường được bảo vệ bởi cờ volatile.
- Thứ tự chương trình trong thread A: ghi {{data}} trước, ghi {{ready}} sau. Vì ready-volatile write happens-before ready-volatile read của B, nên B chắc chắn thấy {{data = 123}}.

### Vì sao các phương án còn lại sai
- **A sai**: Reorder có thể xảy ra, nhưng volatile write của {{ready}} khóa lại các ghi trước nó — từ góc nhìn thread đọc {{ready}} thì chúng đã xảy ra. Nên B vẫn thấy {{data}}.
- **C sai**: Chỉ cần {{ready}} volatile. {{data}} không cần volatile vì được bảo vệ bằng quan hệ happens-before qua {{ready}}.
- **D sai**: Volatile không cấm reorder mọi thứ; nó chỉ tạo quan hệ happens-before giữa cặp ghi/đọc cùng biến. Lý do chắc chắn là happens-before, không phải "JVM cấm reorder tất cả".

### Mã minh hoạ
~~~java
volatile boolean ready = false;
int data;

// Thread A
data = 123;
ready = true;

// Thread B
if (ready) {
    System.out.println(data); // chắc chắn in 123
}
~~~

> Senior tip: Chỉ dùng mẫu "cờ volatile bảo vệ dữ liệu thường" khi **mọi** ghi dữ liệu xảy ra trước ghi cờ, và người đọc luôn đọc cờ trước khi đọc dữ liệu. Thao tác phức hợp (ví dụ {{ready++}}) vẫn cần {{synchronized}} hoặc {{Atomic*}}; volatile không làm thao tác đọc-sửa-ghi trở nên nguyên tử.`
},
{
  id: 'qz-concurrency-057', topic: 'concurrency', level: 'mid',
  q: 'Gọi API A lấy userId, sau đó gọi API B lấy đơn hàng của user đó. Hai API đều trả {{CompletableFuture}}. Nên nối hai lời gọi bằng method nào để nhận một {{CompletableFuture}} đơn hàng (không bị lồng {{CompletableFuture}} trong {{CompletableFuture}})?',
  options: [
    '{{thenCompose}} (hàm nhận userId và trả {{CompletableFuture<DonHang>>}, tự phẳng ra)',
    '{{thenApply}} (hàm nhận userId và trả {{CompletableFuture<DonHang>>})',
    '{{thenAccept}}',
    '{{whenComplete}}'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- {{thenApply}} biến đổi giá trị thành một giá trị thường. Nếu truyền hàm trả một {{CompletableFuture}}, kết quả là một {{CompletableFuture}} chứa một {{CompletableFuture}} khác — phải join hai lần, rất bất tiện.
- {{thenCompose}} (giống flatMap) nhận hàm biến đổi thành một {{CompletableFuture}} và tự phẳng: kết quả là một {{CompletableFuture}}. Dùng cho các lời gọi async phụ thuộc nhau (gọi B sau khi A xong, kết quả của A là tham số của B).

### Mã minh hoạ
~~~java
CompletableFuture<Integer> userId = apiA();
CompletableFuture<DonHang> dh = userId.thenCompose(id -> apiB(id)); // CompletableFuture<DonHang>, không lồng
~~~

### Vì sao các phương án còn lại sai
- **B sai**: thenApply(id -> apiB(id)) trả một {{CompletableFuture}} chứa một {{CompletableFuture}} khác.
- **C sai**: thenAccept nhận Consumer, không trả kết quả, dùng cho hành động sau khi xong (ví dụ in log).
- **D sai**: whenComplete chạy callback cả khi thành công lẫn thất bại, không dùng để biến đổi chuỗi Future.

> Senior tip: thenCompose thay cho "gọi A rồi gọi B"; thenApply thay cho "biến đổi giá trị đã có". Nếu cần gọi A và B song song rồi kết hợp, dùng {{thenCombine}}.`
},
{
  id: 'qz-concurrency-058', topic: 'concurrency', level: 'senior',
  q: '{{CompletableFuture}} bị lỗi và chuỗi có {{exceptionally(ex -> fallback)}}. Khi gọi {{join()}}, khối {{exceptionally}} chạy trên thread nào?',
  options: [
    'Luôn trên thread gọi {{join()}}',
    'Luôn trên {{ForkJoinPool.commonPool()}}',
    'Trên thread đã hoàn thành future (thread ném exception)',
    'Không chạy nếu {{join()}} đang block'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- {{exceptionally}} chạy trên thread đã hoàn thành future theo cách exceptionally (thường là thread ném exception). Nó không bắt buộc chạy trên thread gọi {{join()}}. {{join()}} chỉ lấy kết quả đã sẵn sàng.
- Phân biệt: {{exceptionally}} chỉ chạy khi có lỗi; {{handle}} chạy cả khi thành công lẫn thất bại (nhận cặp (kết quả, exception), một trong hai là null). Mỗi chuỗi nên có một trong hai ở cuối để không để exception bị nuốt im lặng.

### Mã minh hoạ
~~~java
CompletableFuture.supplyAsync(() -> { throw new RuntimeException("lỗi API"); })
    .exceptionally(ex -> "giá trị dự phòng")
    .join(); // trả "giá trị dự phòng"
~~~

### Vì sao các phương án còn lại sai
- **A sai**: join() không ép callback chạy trên thread của mình.
- **B sai**: commonPool chỉ dùng khi không truyền executor cho supplyAsync/thenApplyAsync, không liên quan đến nơi chạy exceptionally.
- **D sai**: exceptionally đã chạy khi future hoàn tất (exceptionally), nên join() trả về ngay, không block.

> Senior tip: exception trong CompletableFuture không được truyền về lời gọi trực tiếp; nếu thiếu exceptionally/handle, exception bị nuốt và join()/get() mới ném CompletionException. Luôn có xử lý lỗi ở cuối chuỗi.`
},
{
  id: 'qz-concurrency-059', topic: 'concurrency', level: 'senior',
  q: 'Hai thread cùng gọi {{map.compute("khoa", (k, old) -> old == null ? 1 : old + 1)}} khi key "khoa" chưa có. Phát biểu nào đúng?',
  options: [
    'Cả hai thread cùng chạy hàm mapping, giá trị cuối về 1 (bị mất một lần tăng)',
    'Thao tác nguyên tử trên bin chứa key, giá trị cuối là 2; trong khi tính toán, các thread khác thao tác cùng bin bị chặn',
    'compute khoá toàn bản đồ nên các key khác cũng bị chặn',
    'Hàm mapping trả về null sẽ ném exception'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{compute(key, remappingFunction)}} nguyên tử theo bin: khoá bin trong toàn thời gian hàm chạy. Hai thread cùng key thì hàm chạy tuần tự (lần thứ hai thấy kết quả của lần đầu: old = 1 → 2), giá trị cuối là 2, không bị lost update.
- Lưu ý: hàm mapping chạy đang giữ khoá bin → giữ hàm ngắn, chỉ thao tác bộ nhớ; không gọi API/DB trong compute (nguyên tắc tương tự {{computeIfAbsent}}). Nếu hàm trả về null thì key bị xoá (không ném exception). Các key rơi vào bin khác không bị ảnh hưởng — compute **không** khoá toàn bản đồ.

### Mã minh hoạ
~~~java
ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();
map.compute("khoa", (k, old) -> old == null ? 1 : old + 1);
// key chưa có → 1; đã có → old + 1, nguyên tử
~~~

### Vì sao các phương án còn lại sai
- **A sai**: lost update chỉ xảy ra nếu không đồng bộ (ví dụ biến int thường + volatile). compute là nguyên tử.
- **C sai**: Chỉ khoá bin chứa key, không khoá toàn bản đồ.
- **D sai**: Trả về null nghĩa là xoá key, không phải ném exception.

> Senior tip: compute phù hợp khi cần đọc-ghi atomic trên cùng key (ví dụ đếm, tạo danh sách liên kết trong map). Không dùng cho tác vụ lâu như gọi API, nếu không các luồng khác trên cùng bin sẽ bị chặn và độ trễ tăng đột biến.`
},
{
  id: 'qz-concurrency-060', topic: 'concurrency', level: 'mid', multi: true,
  q: 'Cần (1) luồng chính chờ 5 worker thread khởi tạo xong rồi mới bắt đầu, và (2) 5 worker chờ lẫn nhau tại một điểm rồi cùng bắt đầu xử lý. Chọn công cụ phù hợp cho mỗi yêu cầu. (Chọn 2)',
  options: [
    '{{CountDownLatch(5)}}: mỗi worker gọi {{countDown()}} khi xong, luồng chính gọi {{await()}}',
    '{{CyclicBarrier(5)}}: 5 worker cùng gọi {{await()}} tại điểm hẹn',
    '{{CountDownLatch}} có thể reset và dùng lại cho nhiều lần',
    '{{CyclicBarrier}} chỉ dùng được 1 lần rồi phải tạo mới'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- {{CountDownLatch}}: đếm ngược một lần; mỗi worker gọi {{countDown()}} giảm đếm; luồng chính gọi {{await()}} chờ đếm về 0. Dùng cho "chờ n worker hoàn thành". Sau khi đếm về 0, latch mở vĩnh viễn, không reset.
- {{CyclicBarrier}}: n party cùng gọi {{await()}} tại điểm hẹn; đủ n thì tất cả được thả, và tự reset để dùng lại nhiều lần (ví dụ tính toán theo giai đoạn). Có thể truyền một action chạy khi đủ số party.

### Vì sao các phương án còn lại sai
- **C sai**: CountDownLatch không reset; đếm về 0 thì vĩnh viễn. Muốn dùng lại hãy tạo instance mới.
- **D sai**: CyclicBarrier dùng lại được (cyclic = chu kỳ), không phải tạo mới mỗi lần.

> Senior tip: CountDownLatch là "cổng mở một lần"; CyclicBarrier là "điểm hẹn lặp đi lặp lại". Nhầm lẫn hai công cụ là lỗi phổ biến khi thiết kế luồng xử lý batch hoặc kiểm thử đa luồng.`
},
{
  id: 'qz-concurrency-061', topic: 'concurrency', level: 'mid',
  q: 'Thread đang block trong {{Thread.sleep(5000)}} bị gọi {{interrupt()}} từ thread khác. Điều gì xảy ra và cách xử lý chuẩn là gì?',
  options: [
    'Ném {{InterruptedException}}, cờ interrupt bị xóa; chuẩn là gọi {{Thread.currentThread().interrupt()}} để khôi phục cờ rồi thoát',
    'Thread dừng ngay, cờ giữ nguyên true',
    'sleep tiếp tục hết thời gian, cờ chỉ kiểm tra bằng {{isInterrupted()}}',
    'interrupt() huỷ thread ngay lập tức'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- {{interrupt()}} đặt cờ interrupt của thread. Khi thread đang block trong {{sleep}}/{{join}}/{{wait}} hoặc các kênh I/O có thể bị interrupt, JVM ném {{InterruptedException}} và **xóa cờ** (set thành false). Nếu bắt exception mà không làm gì, các tầng gọi phía trên sẽ không biết thread đã bị yêu cầu dừng.
- Cách chuẩn: trong catch, gọi {{Thread.currentThread().interrupt()}} để đặt lại cờ, rồi trả về hoặc ném tiếp để các tầng trên kiểm tra {{Thread.interrupted()}} (xóa cờ) hoặc {{isInterrupted()}} (không xóa). Không nuốt im lặng exception.

### Mã minh hoạ
~~~java
try {
    Thread.sleep(5000);
} catch (InterruptedException e) {
    Thread.currentThread().interrupt(); // khôi phục cờ
    return; // thoát sớm
}
~~~

### Vì sao các phương án còn lại sai
- **B sai**: interrupt() không dừng thread ngay; nó chỉ đặt cờ (hoặc ném exception nếu thread đang block).
- **C sai**: sleep bị cắt ngang ngay bằng InterruptedException, không chờ hết thời gian.
- **D sai**: interrupt() không huỷ thread; thread tự quyết định reacts.

> Senior tip: interrupt là "yêu cầu dừng", không phải lệnh cưỡng chế. Mỗi tác vụ dài nên kiểm tra cờ thường xuyên và thoát sớm khi bị interrupt, đặc biệt là worker trong pool để tránh thread treo và ảnh hưởng các task khác.`
},
{
  id: 'qz-concurrency-062', topic: 'concurrency', level: 'mid',
  q: 'Lớp có một method {{synchronized}} thường (khoá {{this}}) và một method {{static synchronized}} (khoá class). Hai thread cùng lúc gọi hai method này. Đúng gì?',
  options: [
    'Cùng một khoá nên một thread chặn thread kia',
    'Method thường khoá đối tượng {{this}}, method static khoá đối tượng {{Class}} → hai khoá khác nhau, chạy đồng thời',
    '{{static synchronized}} không tồn tại trong Java',
    'JVM tự thống nhất hai khoá này'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{synchronized}} method instance giữ monitor của instance ({{this}}). {{static synchronized}} method giữ monitor của đối tượng {{Class}} (ví dụ {{DonHang.class}}). Hai monitor khác nhau → hai thread có thể vào đồng thời, không chặn nhau.
- Đây là lỗi phổ biến: developer nghĩ "cả hai synchronized nên cùng khoá", thực ra không. Nếu muốn cùng khoá, hãy dùng {{synchronized (DonHang.class)}} trong cả hai, hoặc dùng cùng một instance.

### Mã minh hoạ
~~~java
class DonHang {
    synchronized void xuLy() { ... }           // khoá this
    static synchronized void dongBo() { ... }  // khoá DonHang.class
}
~~~

### Vì sao các phương án còn lại sai
- **A sai**: Hai method này khoá đối tượng khác nhau, không chặn nhau.
- **C sai**: static synchronized là hoàn toàn hợp lệ trong Java.
- **D sai**: JVM không tự đồng bộ hóa hai loại khoá khác nhau.

> Senior tip: Nếu cần bảo vệ cùng một trạng thái chung bởi cả method instance và static, hãy chọn **một** khoá duy nhất (ví dụ {{private static final Object LOCK = new Object();}}) và dùng {{synchronized (LOCK)}} ở mọi nơi, tránh trộn lẫn this và Class.`
},
{
  id: 'qz-concurrency-063', topic: 'concurrency', level: 'mid',
  q: 'ThreadPoolExecutor (core=4, hàng đợi {{ArrayBlockingQueue(8)}}, maximum=8, chính sách từ chối {{CallerRunsPolicy}}). Submit 20 task cùng lúc. Khi pool đầy và hàng đợi đầy, điều gì xảy ra?',
  options: [
    'Ném {{RejectedExecutionException}} ngay (hành vi của {{AbortPolicy}})',
    'Thread gọi submit (caller) tự chạy task đó, tạo backpressure tự nhiên',
    'Hủy task cũ nhất trong hàng đợi (hành vi {{DiscardOldestPolicy}})',
    'Bỏ im lặng task mới (hành vi {{DiscardPolicy}})'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{CallerRunsPolicy}}: khi không thể nhận task mới (pool đầy và hàng đợi đầy), thread gọi {{execute}}/{{submit}} tự chạy task đó trên thread của mình. Điều này làm chậm tốc độ submit (tạo backpressure), không ném exception và không mất task. Phù hợp khi muốn giữ mỗi task mà không cho hàng đợi phình vô hạn.

### So sánh các chính sách từ chối
- {{AbortPolicy}}: ném {{RejectedExecutionException}}.
- {{DiscardPolicy}}: bỏ im lặng task mới.
- {{DiscardOldestPolicy}}: xoá task cũ nhất trong hàng đợi rồi thử lại.

### Mã minh hoạ
~~~java
ExecutorService pool = new ThreadPoolExecutor(4, 8, 0, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(8), new ThreadPoolExecutor.CallerRunsPolicy());
~~~

### Vì sao các phương án còn lại sai
- **A sai**: Đây là AbortPolicy, không phải CallerRunsPolicy.
- **C sai**: Đây là DiscardOldestPolicy, không phải CallerRunsPolicy.
- **D sai**: Đây là DiscardPolicy, không phải CallerRunsPolicy.

> Senior tip: CallerRunsPolicy làm caller chậm lại theo tốc độ xử lý của pool — một dạng backpressure tự nhiên hữu ích trên hệ thống I/O-bound. Đối với hệ thống cần phản hồi nhanh, hãy kết hợp hàng đợi có giới hạn với chính sách từ chối phù hợp và giám sát số liệu rejected.`
},
{
  id: 'qz-concurrency-064', topic: 'concurrency', level: 'mid', multi: true,
  q: '{{ReentrantLock}} có thể làm gì mà {{synchronized}} không làm? (Chọn 2)',
  options: [
    '{{tryLock(1, TimeUnit.SECONDS)}} — thử lấy khoá có giới hạn thời gian, bỏ qua nếu không lấy được',
    '{{lock()}} không thể bị thread khác interrupt',
    'Tạo nhiều {{Condition}} riêng biệt qua {{newCondition()}}',
    'Tự động giải phóng khoá khi có exception'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- {{ReentrantLock}}: {{tryLock}} có timeout (tránh treo vĩnh viễn), {{lockInterruptibly}} (có thể bị interrupt khi đang chờ khoá), {{newCondition()}} tạo nhiều điều kiện chờ riêng biệt trên cùng một khoá, công bằng (fairness) tuỳ chọn. Nhớ phải gọi {{unlock()}} trong {{finally}} vì ReentrantLock **không** tự giải phóng như {{synchronized}}.

### Vì sao các phương án còn lại sai
- **B sai**: {{lock()}} chặn và không bị interrupt — đây là hạn chế, không phải ưu điểm. Muốn bị interrupt khi chờ khoá hãy dùng {{lockInterruptibly()}}.
- **D sai**: ReentrantLock **không** tự giải phóng khi có exception; phải {{unlock()}} trong {{finally}}, ngược với {{synchronized}} tự động giải phóng khi ra khỏi khối.

> Senior tip: Ưu tiên {{synchronized}} khi chỉ cần một khoá đơn giản (code ngắn gọn, tự giải phóng). Chuyển sang {{ReentrantLock}} khi thực sự cần {{tryLock}} có timeout, lock có thể interrupt, hoặc nhiều Condition trên cùng một khoá. Luôn đặt {{unlock()}} trong khối {{finally}}.`
},
{
  id: 'qz-concurrency-065', topic: 'concurrency', level: 'mid',
  q: 'Một thread đã vào khối {{synchronized (this)}} rồi gọi method khác cũng được đánh dấu {{synchronized}} của cùng một đối tượng. Kết quả?',
  options: [
    'Thành công, vì {{synchronized}} hỗ trợ reentrant (nhập lại cùng một monitor), đếm số lần vào và giải phóng khi hết',
    'Thread tự chặn bản thân (self-deadlock)',
    'Ném {{IllegalMonitorStateException}}',
    'Chỉ thành công nếu dùng {{ReentrantLock}}'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- {{synchronized}} là reentrant: cùng một thread có thể vào nhiều lần các khối giữ cùng một monitor. JVM giữ một bộ đếm "hold count"; mỗi lần vào tăng 1, mỗi lần ra giảm 1, khoá thật sự được giải phóng khi đếm về 0. Do đó không bị tự chặn khi gọi lại method {{synchronized}} của cùng đối tượng.
- Đây cũng là lý do class tên {{ReentrantLock}} (reentrant = có thể nhập lại).

### Mã minh hoạ
~~~java
class Dv {
    synchronized void a() { b(); }
    synchronized void b() { ... }
}
// Gọi a() → vào a (hold=1) → gọi b (hold=2) → ra b (hold=1) → ra a (hold=0, giải phóng khoá)
~~~

### Vì sao các phương án còn lại sai
- **B sai**: synchronized không gây self-deadlock cho cùng một thread.
- **C sai**: IllegalMonitorStateException chỉ ném khi gọi wait/notify mà không giữ khoá, không liên quan đến reentrant.
- **D sai**: ReentrantLock cũng hỗ trợ reentrant, nhưng synchronized bản thân đã hỗ trợ.

> Senior tip: Reentrancy giúp tránh self-deadlock khi các method synchronized gọi nhau, nhưng không thoát được khỏi deadlock giữa hai thread và hai khoá khác nhau. Vẫn cần thống nhất thứ tự khoá để phòng deadlock.`
},
{
  id: 'qz-core-075', topic: 'core', level: 'mid', multi: true,
  q: `~~~java
class MaSanPham {
    String ma;
    MaSanPham(String ma) { this.ma = ma; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof MaSanPham)) return false;
        return ma.equals(((MaSanPham) o).ma);
    }
    @Override public int hashCode() {
        return (int) (System.currentTimeMillis() % 1000); // hashCode thay đổi theo thời gian
    }
}
Map<MaSanPham, String> map = new HashMap<>();
MaSanPham key = new MaSanPham("SP01");
map.put(key, "May tinh");
map.get(key); // có thể trả về null?
~~~
Vì sao get có thể trả về null, và phát biểu nào đúng về hợp đồng equals/hashCode? (Chọn 2)`,
  options: [
    'map.get(key) có thể trả về null: hashCode của key thay đổi giữa lúc put và get, nên tìm ở bucket khác và key bị "lạc"',
    'hashCode() phải trả về cùng một giá trị mỗi khi gọi trên cùng một object, miễn rằng các trường dùng trong equals không bị thay đổi',
    'equals trả về true nhưng hashCode khác nhau là không sao, HashMap vẫn tìm đúng vì sau đó dùng equals',
    'HashMap ném IllegalArgumentException nếu hashCode của key thay đổi sau khi put'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- **A**: HashMap chọn bucket theo {{hashCode()}} của key khi {{put}}. Lúc {{get(key)}}, hashCode mới (milli giây khác) nên đi đến bucket khác; key vẫn nằm ở bucket cũ, không được so sánh bằng {{equals}} → trả về null. Đây là lỗi im lặng: dữ liệu chưa mất nhưng truy cập không được.
- **B**: Hợp đồng Java yêu cầu {{hashCode()}} nhất quán trong suốt một lần chạy JVM, miễn rằng các trường dùng trong {{equals()}} không bị thay đổi. Nếu hashCode phụ thuộc vào thời gian hoặc số ngẫu nhiên, put/get sẽ thất bại bất ngờ ngay cả với cùng một object.

### Vì sao các phương án còn lại sai
- **C sai**: HashMap dùng hashCode để chọn bucket; hai object hashCode khác nhau sẽ không tới bước so sánh {{equals}}, được coi là nằm bucket khác.
- **D sai**: HashMap không ném ngoại lệ khi hashCode thay đổi; lỗi là im lặng (get trả về null), rất khó phát hiện trên production.

> Senior tip: Không bao giờ để hashCode phụ thuộc vào thời gian, số ngẫu nhiên, hay trạng thái có thể thay đổi. Tính hashCode từ chính các trường mà equals dùng, và lớp dùng làm key trong HashMap/HashSet nên immutable (String, Integer, record).`
},
{
  id: 'qz-core-076', topic: 'core', level: 'mid',
  q: `~~~java
String ten = "Nguyen Van ";
ten.concat("A");
ten.trim();
System.out.println(ten);
~~~
In ra gì?`,
  options: [
    'Nguyen Van A',
    'Nguyen Van  (gốc chưa đổi, vẫn có dấu cách cuối)',
    'NguyenVanA',
    'Lỗi biên dịch'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{String}} là immutable: {{concat}} và {{trim}} trả về **một đối tượng String mới**, không sửa đối tượng cũ. Lệnh {{ten.concat("A")}} tạo chuỗi mới rồi bỏ đi; biến {{ten}} vẫn giữ "Nguyen Van ". Lỗi phổ biến là bỏ qua giá trị trả về của các method String. Phải viết {{ten = ten.concat("A");}} (cả hai method đều trả về String).

### Vì sao các phương án còn lại sai
- **A, C sai**: concat/trim không sửa chuỗi gốc, nên kết quả in ra vẫn là "Nguyen Van ".
- **D sai**: Code biên dịch bình thường; không có exception vì không sửa chuỗi.

> Senior tip: Tất cả method của String (concat, trim, toUpperCase, replace, substring…) không bao giờ sửa đối tượng cũ; luôn nhận kết quả gán lại biến. Nếu cần sửa chuỗi nhiều lần, dùng {{StringBuilder}}.`
},
{
  id: 'qz-core-077', topic: 'core', level: 'senior',
  q: `~~~java
int so = 200;
Integer hop = 200;
System.out.println(so == hop);

Integer a = 200;
Integer b = 200;
System.out.println(a == b);
~~~
Kết quả in ra là gì?`,
  options: [
    'true, true',
    'true, false',
    'false, true',
    'false, false'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{so == hop}}: một vế là {{int}} (primitive), vế kia {{Integer}} → Java tự **unboxing** {{hop}} thành int, rồi so sánh giá trị → in ra {{true}}.
- {{a == b}}: cả hai là {{Integer}} → so sánh **tham chiếu** (địa chỉ trên heap). 200 nằm ngoài cache mặc định (-128 đến 127), mỗi lần boxing tạo object mới → in ra {{false}}.

### Vì sao các phương án còn lại sai
- **A, C, D sai**: {{==}} giữa primitive và wrapper ép về so sánh giá trị; {{==}} giữa hai wrapper so sánh địa chỉ, không phải giá trị.

> Senior tip: Unboxing wrapper null sẽ ném {{NullPointerException}} (ví dụ {{Integer null}} so với {{int}}). Dùng primitive khi không cần null, và dùng {{Objects.equals()}} khi so sánh wrapper an toàn.`
},
{
  id: 'qz-core-078', topic: 'core', level: 'senior',
  q: `~~~java
class DocFile {
    void read() throws java.io.IOException { ... }
}
class DocFileNhanh extends DocFile {
    @Override
    void read() throws java.lang.Exception { ... } // dòng này
}
~~~
Dòng ghi đè read trong DocFileNhanh có lỗi không?`,
  options: [
    'Lỗi biên dịch: method ghi đè không được ném checked exception rộng hơn (Exception) so với method cha (IOException)',
    'Chạy bình thường, Exception là cha của IOException nên được phép',
    'Lỗi chỉ khi gọi read',
    'Không lỗi vì Exception là unchecked'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Luật ghi đè: method con ném checked exception phải cùng loại hoặc **hẹp hơn** (là subclass của) exception trong khai báo của method cha. {{Exception}} là cha của {{IOException}} (rộng hơn) → compile error. Unchecked exception ({{RuntimeException}} và các subclass) thì ném thoải mái, không cần khai báo {{throws}}.
- Cách sửa: khai báo {{throws IOException}}, bắt {{IOException}} bên trong method, hoặc không ném checked exception.

### Vì sao các phương án còn lại sai
- **B, D sai**: Exception không phải unchecked, và việc ném exception rộng hơn khi ghi đè không được phép.
- **C sai**: Lỗi được compiler phát hiện ngay, không phải lúc chạy.

> Senior tip: Thiết kế API chỉ khai báo checked exception thực sự cần caller xử lý. Tránh {{throws Exception}} rộng vì làm mất thông tin và buộc caller xử lý những lỗi không liên quan.`
},
{
  id: 'qz-core-079', topic: 'core', level: 'mid',
  q: `~~~java
try (InputStream in = Files.newInputStream(Path.of("du-lieu.txt"))) {
    in = Files.newInputStream(Path.of("khac.txt")); // dòng này
    in.read();
} catch (IOException e) { ... }
~~~
Dòng gán lại in bên trong try có lỗi không?`,
  options: [
    'Không lỗi, gán lại bình thường',
    'Lỗi biên dịch: biến resource trong try-with-resources là final ngầm định, không thể gán lại',
    'Lỗi runtime vì không được khai báo hai resource cùng kiểu',
    'Lỗi vì InputStream không implements AutoCloseable'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- Biến resource khai báo trong ngoặc của try-with-resources là **final ngầm định** (effectively final), không được gán lại. Mỗi resource được khởi tạo một lần và {{close()}} tự động gọi khi ra khỏi khối try, dù thành công hay ném exception.
- Muốn dùng hai stream, hãy khai báo hai biến resource trong ngoặc, hoặc dùng một biến mới.

### Vì sao các phương án còn lại sai
- **A sai**: Gán lại biến final ngầm định bị compiler chặn.
- **C, D sai**: InputStream implements AutoCloseable, và khai báo nhiều resource cùng kiểu là được phép.

> Senior tip: Resource trong try-with-resources là final ngầm định — quy tắc này ngăn việc gán nhầm vào một resource khác sau khi đã gán vào try (vì close() vẫn đóng bản cũ, dễ gây rò rỉ connection/file).`
},
{
  id: 'qz-core-080', topic: 'core', level: 'senior',
  q: `~~~java
List<String>[] danhSach = new ArrayList<String>[10];
~~~
Dòng này có lỗi không?`,
  options: [
    'Không lỗi, tạo mảng 10 danh sách String',
    'Lỗi runtime ClassCastException khi truy cập phần tử',
    'Lỗi biên dịch: không thể tạo mảng của kiểu tham số (parameterized type) vì type erasure',
    'Lỗi chỉ khi dùng raw type List[]'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Type erasure xóa thông tin tham số kiểu sau khi biên dịch; tại runtime JVM không biết mảng chứa {{ArrayList<String>}} hay {{ArrayList<Integer>}}, nên không thể kiểm tra kiểu phần tử khi đưa vào mảng. Compiler từ chối tạo mảng parameterized type.
- Có thể dùng {{List<String>[] danhSach = new ArrayList[10];}} (raw type) kèm {{@SuppressWarnings("unchecked")}}, nhưng không an toàn. Tốt hơn là dùng {{List<List<String>>>}}.

### Vì sao các phương án còn lại sai
- **A, B sai**: Lỗi xảy ra tại compile time, không chạy đến runtime được.
- **D sai**: Raw type mảng bị cảnh báo unchecked, không phải lỗi cứng như parameterized type.

> Senior tip: Không tạo mảng generic ({{new List<String>[N]}} là lỗi biên dịch). Thay vào đó dùng {{List<List<T>>}}, hoặc mảng raw type nếu thực sự bắt buộc và hiểu rủi ro {{ClassCastException}} khi lưu type sai.`
},
{
  id: 'qz-core-081', topic: 'core', level: 'mid',
  q: `~~~java
final class BangMa {
    final String layMa() { return "M01"; }
}
class BangMaMoi extends BangMa { // dòng 1
    @Override String layMa() { return "M02"; } // dòng 2
}
~~~
Dòng nào bị lỗi?`,
  options: [
    'Cả hai dòng đều lỗi: final class không thể được kế thừa, final method không thể được override',
    'Chỉ dòng 1 lỗi',
    'Chỉ dòng 2 lỗi',
    'Không lỗi nào'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- {{final class}} không thể được kế thừa → dòng 1 lỗi biên dịch. {{final method}} không thể được override (dù class con không phải final) → dòng 2 cũng lỗi. {{final}} dùng để khóa thiết kế, ngăn thay đổi hành vi hoặc hợp đồng của class.

### Vì sao các phương án còn lại sai
- **B, C, D sai**: Cả final class và final method đều bị compiler chặn ngay; không liên quan đến access modifier public/private.

> Senior tip: Dùng final cho class/method khi muốn ngăn người dùng mở rộng theo cách phá vỡ không biến đổi (immutable) hoặc hợp đồng của class. Nếu cần mở rộng, hãy thiết kế để mở được (ví dụ interface, method không final) thay vì dùng final cả clase.`
},
{
  id: 'qz-core-082', topic: 'core', level: 'senior',
  q: `~~~java
void tang(Integer x) {
    x = x + 1; // autoboxing/unboxing
}
Integer n = 10;
tang(n);
System.out.println(n);
~~~
In ra gì?`,
  options: [
    '11',
    '10',
    'Lỗi biên dịch',
    'NullPointerException'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- Java truyền tham số theo giá trị: {{x}} là bản sao của tham chiếu {{n}}. {{x = x + 1}} unbox {{x}} (lấy 10), cộng 1 → 11, boxing tạo một object Integer mới, gán vào biến cục bộ {{x}}. Tham chiếu {{n}} bên ngoài vẫn trỏ object Integer 10 cũ → in ra {{10}}.
- {{Integer}} là immutable: không thể thay đổi giá trị bên trong object Integer đã tạo. Ngược lại với {{StringBuilder}} (xem qz-core-062): gọi {{append}} trên StringBuilder chia sẻ thì caller thấy thay đổi, vì nội dung object bị đổi, không phải tham chiếu bị gán lại.

### Vì sao các phương án còn lại sai
- **A, C, D sai**: Code biên dịch và chạy bình thường, n không đổi giá trị.

> Senior tip: Để method "trả về" giá trị mới cho caller, hãy dùng {{return}} kết quả, không cố gắng gán lại tham số. Integer là immutable có nghĩa {{x = x + 1}} luôn tạo object mới, tăng chi phí GC nếu dùng nhiều trong vòng lặp — dùng {{int}} primitive nếu không cần null.`
},
{
  id: 'qz-core-083', topic: 'core', level: 'senior', multi: true,
  q: `~~~java
List<String> tenFile = List.of("a.txt", "b.txt");
tenFile.stream()
    .map(ten -> Files.readAllLines(Path.of(ten))) // dòng này
    .forEach(lines -> System.out.println(lines.size()));
~~~
Vì sao dòng map không biên dịch, và cách sửa nào đúng? (Chọn 2)`,
  options: [
    'Lỗi biên dịch: lambda trong map không được ném checked exception (IOException) vì Function không khai báo ném exception',
    'Sửa bằng viết throws IOException trên dấu mũi tên lambda',
    'Sửa bằng bọc try/catch bên trong lambda, hoặc trích ra một method riêng đã xử lý IOException',
    'Stream tự động chuyển checked exception thành unchecked, không cần xử lý'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- **A**: {{Function}} (dùng bởi {{map}}) và các functional interface chuẩn không ném checked exception. Lambda ném {{IOException}} trong thân → compile error. Lambda cũng không được khai báo {{throws}}.
- **C**: Sửa bằng cách bọc try/catch bên trong lambda (ví dụ trả về danh sách rỗng khi lỗi), hoặc trích ra một method riêng đã bắt/xử lý {{IOException}}. Nếu muốn ép thành runtime, có thể dùng {{UncheckedIOException}}.

### Vì sao các phương án còn lại sai
- **B sai**: Lambda không có mệnh đề {{throws}}.
- **D sai**: Stream không tự động chuyển checked exception thành unchecked; vẫn phải xử lý.

> Senior tip: Stream/lambda không thân thiết với checked exception. Hãy xử lý checked exception ngay bên trong lambda, hoặc thiết kế method helper ném unchecked exception nếu caller không cần biết chi tiết I/O.`
},
{
  id: 'qz-core-084', topic: 'core', level: 'lead', multi: true,
  q: 'Về final và static trong Java, phát biểu nào đúng? (Chọn 2)',
  options: [
    'final class không thể được kế thừa; final method không thể được override',
    'Biến final tham chiếu không thể gán lại, đồng thời đối tượng được trỏ tới cũng không thể thay đổi nội dung',
    'Static method chỉ truy cập trực tiếp được biến static; biến instance phải thông qua đối tượng',
    'Static block chạy sau mỗi lần tạo object, giống constructor'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- **A**: {{final class}} không thể được kế thừa; {{final method}} không thể được override. Dùng để khóa thiết kế.
- **C**: Static method không có {{this}}, nên không truy cập trực tiếp biến hay method instance; phải thông qua đối tượng.

### Vì sao các phương án còn lại sai
- **B sai**: {{final}} chỉ khóa **tham chiếu** (không gán lại biến); nội dung object vẫn có thể thay đổi nếu object mutable (xem qz-core-064).
- **D sai**: Static block chạy khi class được tải JVM (lần đầu, một lần), trước main; constructor chạy mỗi lần {{new}} object.

> Senior tip: Dùng static cho thành viên thuộc về class (hằng số, utility method); dùng final khi muốn khóa thiết kế. Không nhẫn lẫn "final reference" với "immutable object".`
},
{
  id: 'qz-kotlin-031', topic: 'kotlin', level: 'mid',
  q: `Kotlin phân biệt kiểu thường và kiểu nullable. Xét hàm:

~~~java
fun tenHienThi(nguoiDung: NguoiDung?): String {
    return nguoiDung?.ten ?: "Chưa có tên"
}
println(tenHienThi(null))
~~~

In ra gì?`,
  options: [
    'null',
    '"Chưa có tên"',
    'Ném NullPointerException',
    'Lỗi biên dịch vì nguoiDung có kiểu nullable'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- **Kiểu nullable ({{NguoiDung?}})**: kiểu thường ({{NguoiDung}}) không cho phép null; kiểu nullable ({{NguoiDung?}}) mới cho phép lưu null hoặc tham chiếu. Java không phân biệt này (mọi reference đều có thể null), nên Kotlin bắt buộc khai báo rõ.
- **Safe call ({{?.}})**: {{nguoiDung?.ten}} có nghĩa "nếu {{nguoiDung}} khác null thì lấy {{.ten}}; nếu null thì toàn biểu thức trả về null và **không ném exception**". Gần giống {{user != null ? user.getTen() : null}} trong Java, ngắn gọn và an toàn hơn.
- **Elvis ({{?:}})**: trả về vế trái nếu khác null, ngược lại lấy vế phải. {{null ?: "Chưa có tên"}} cho "Chưa có tên".

Do đó {{tenHienThi(null)}}: {{nguoiDung?.ten}} là {{null}}; {{null ?: "Chưa có tên"}} in ra "Chưa có tên".

### Vì sao các phương án còn lại sai
- **A sai**: Kotlin không tự biến null thành chuỗi {{null}} hay chuỗi rỗng.
- **C sai**: Safe call dùng chính để tránh NullPointerException. Chỉ khi dùng {{.}} trực tiếp trên kiểu nullable ({{nguoiDung.ten}}) hoặc {{!!}} mới ném lỗi.
- **D sai**: {{null}} là giá trị hợp lệ của kiểu nullable, code biên dịch bình thường.

> Senior tip: Ưu tiên {{?.}} kết hợp {{?:}} để xử lý null ngay tại điểm nhận dữ liệu (API, database…). Chỉ dùng {{!!}} khi thực sự chắc không null (nếu sai → KotlinNullPointerException). Tránh để null lan truyền qua nhiều tầng gọi.`
},
{
  id: 'qz-kotlin-032', topic: 'kotlin', level: 'mid',
  q: `Data class trong Kotlin tự sinh {{equals}}, {{hashCode}}, {{copy}}... từ constructor chính. Xét:

~~~java
data class DonHang(val ma: String, val trangThai: String = "Moi")
val d1 = DonHang("DH01")
val d2 = d1.copy(trangThai = "DaGiao")
println(d1 == d2)
~~~

In ra gì?`,
  options: [
    'false',
    'true',
    'null',
    'Lỗi biên dịch vì data class không được gọi copy'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- **Data class**: lớp chứa dữ liệu (value object), Kotlin tự sinh {{equals()}}, {{hashCode()}}, {{toString()}}, {{copy()}}, {{componentN()}} từ các thuộc tính trong **constructor chính** (ngoặc ngay sau tên class). Ở đây là {{ma}} và {{trangThai}}.
- {{d1 == d2}}: trong Kotlin, {{==}} trên object so sánh **nội dung** (gọi {{equals}}), khác so sánh tham chiếu ({{===}}).
- {{copy()}}: tạo bản sao object, cho phép thay đổi một số thuộc tính qua tham số tên. {{d1.copy(trangThai = "DaGiao")}} tạo object mới: ma="DH01", trangThai="DaGiao"; {{d1}} vẫn nguyên (trangThai="Moi"). Nên coi data class là **immutable**: dùng {{val}}, sửa bằng {{copy()}}.
- {{equals}} so sánh ma (giống) và trangThai (khác: "Moi" vs "DaGiao") → in ra {{false}}.

### Vì sao các phương án còn lại sai
- **B sai**: {{equals}} khác vì {{trangThai}} khác nhau, mặc dù {{ma}} giống.
- **C, D sai**: {{copy()}} là hàm sinh sẵn của data class, code hợp lệ và không trả null.

> Senior tip: Data class dùng {{val}} + {{copy()}} giữ immutable, giúp {{equals}}/{{hashCode}} ổn định khi dùng làm key trong HashMap/HashSet. Nếu cần thay đổi trạng thái, hãy dùng class thường và hiểu rõ rủi ro.`
},
{
  id: 'qz-kotlin-033', topic: 'kotlin', level: 'senior',
  q: `Extension function thêm method cho class đã có mà không cần kế thừa. Xét:

~~~java
open class NguoiDung
class Vien : NguoiDung()
fun NguoiDung.loai(): String = "Nguoi dung"
fun Vien.loai(): String = "Vien"
val n: NguoiDung = Vien()
println(n.loai())
~~~

In ra gì?`,
  options: [
    '"Vien"',
    '"Nguoi dung"',
    'Lỗi biên dịch',
    'Ném ngoại lệ runtime'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- **Extension function không thêm method thật vào class**: compiler dịch nó thành hàm tĩnh, với object nhận (receiver) là tham số đầu. Giống method tĩnh Java nhưng gọi bằng cú pháp {{n.loai()}}.
- **Quan trọng**: extension gán liền với **kiểu khai báo của biến tại thời điểm biên dịch**, không phải kiểu thực tế của object (không ảo như method thành viên). {{n}} khai báo là {{NguoiDung}}, nên gọi extension của {{NguoiDung}} → in "Nguoi dung", bất kể object thực tế là {{Vien}}.
- Nếu muốn hành vi thay đổi theo subclass, hãy dùng method thành viên thông thường với {{open}}/{{override}}.

### Vì sao các phương án còn lại sai
- **A sai**: "Vien" là hành vi của method thành viên ảo (virtual), không phải extension.
- **C sai**: Hai extension trên kiểu khác có thể cùng tồn tại, hợp lệ.
- **D sai**: Không có ném ngoại lệ nào; gọi đúng extension theo kiểu biến.

> Senior tip: Đặt cùng tên extension cho hai kiểu cha-con dễ làm nhầm — người đọc thường tưởng nó polymorphic như method. Extension phụ thuộc vào kiểu biến ở chỗ gọi, hãy comment rõ hoặc tránh trùng tên.`
},
{
  id: 'qz-kotlin-034', topic: 'kotlin', level: 'senior', multi: true,
  q: `Về hàm phạm vi (scope function) {{let}}, {{apply}}, {{also}}, {{run}}, {{with}} trong Kotlin, phát biểu nào đúng? (Chọn 2)`,
  options: [
    '{{apply}} trả về chính đối tượng đang cấu hình; bên trong dùng {{this}} — thích hợp cấu hình nhiều thành viên',
    '{{let}} trả về giá trị cuối của lambda; bên trong dùng {{it}} — thích hợp biến đổi hoặc xử lý khi có thể null',
    '{{also}} trả về kết quả của lambda',
    '{{run}} và {{let}} hoàn toàn giống nhau, chỉ khác tên',
    '{{with}} không cần đối tượng nhận thực'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- **A**: {{apply}} trả về chính đối tượng đang cấu hình; bên trong lambda dùng {{this}} để truy cập thành viên. Dùng khi muốn cấu hình nhiều thành viên rồi tiếp tục dùng object (ví dụ tạo view, cấu hình client).
- **B**: {{let}} trả về giá trị cuối cùng của lambda; bên trong dùng {{it}} để tham chiếu object. Dùng khi biến đổi object thành giá trị khác, hoặc xử lý khi object có thể null ({{ten?.let}} với {{it}} là giá trị của {{ten}}).

### Vì sao các phương án còn lại sai
- **C sai**: {{also}} trả về **đối tượng gốc** (không phải kết quả lambda), dùng cho side effect như ghi log.
- **D sai**: {{run}} dùng {{this}}, còn {{let}} dùng {{it}}; ý nghĩa và giá trị trả về khác nhau.
- **E sai**: {{with}} vẫn cần đối tượng nhận thực (receiver), gọi dưới dạng hàm {{with(doiTuong)}}.

Ví dụ nhanh:
~~~java
val nut = Button().apply { text = "Lưu"; bat = true }   // trả về nut
val doDai = ten?.let { it.length }                      // trả về số
~~~

> Senior tip: Nhầm {{apply}} (trả object) với {{let}} (trả kết quả lambda) là lỗi phổ biến — ví dụ dùng {{let}} hy vọng trả về object đã cấu hình thì thực sự nhận được giá trị lambda. Chọn theo mục đích: cấu hình → {{apply}}; biến đổi/trả giá trị → {{let}}/{{run}}.`
},
{
  id: 'qz-kotlin-035', topic: 'kotlin', level: 'senior',
  q: `Sealed class là "lớp kín": compiler biết tất cả subclass. Xét:

~~~java
sealed class KetQua
class ThanhCong(val duLieu: String) : KetQua()
class ThatBai(val maLoi: Int) : KetQua()

fun moTa(k: KetQua): String = when (k) {
    is ThanhCong -> "Thanh cong: \${k.duLieu}"
    is ThatBai -> "That bai: \${k.maLoi}"
}
~~~

Sau này team bổ sung subclass {{ChoPhep : KetQua()}} nhưng quên cập nhât {{when}} ở trên. Khi biên dịch class chứa {{when}}, kết quả là gì?`,
  options: [
    'Biên dịch bình thường; chỉ khi chạy gặp ChoPhep mới có lỗi',
    'Lỗi biên dịch: when phải xử lý hết tất cả subclass của sealed class (hoặc có mệnh đề else)',
    'Chỉ hiện cảnh báo, vẫn chạy bình thường',
    'Kotlin tự chọn nhánh ThatBai khi gặp ChoPhep'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- **{{sealed}} class**: hệ phân loại đóng, tất cả subclass phải được khai báo cùng module. Compiler biết **danh sách đầy đủ** subclass — giống enum, nhưng mỗi subclass có thể có cấu trúc khác nhau.
- **{{when}} trên sealed class**: compiler kiểm tra tính **đủ mọi nhánh** (exhaustiveness). Nếu đã xử lý hết subclass hiện có thì không cần {{else}}; nếu thiếu subclass (như bổ sung {{ChoPhep}} sau này) → **lỗi biên dịch**, bắt bạn cập nhât {{when}}. Đây là lỗi cứng, không phải cảnh báo.
- Lợi ích thực tế: thêm trạng thái mới → compiler chỉ ra hết mọi {{when}} cần sửa → tránh lỗi runtime do quên nhánh.

### Vì sao các phương án còn lại sai
- **A sai**: Code không chạy đến được, lỗi bị chặn ngay lúc biên dịch.
- **C sai**: Đây là lỗi compile-time, không chỉ cảnh báo.
- **D sai**: Kotlin không tự đoán nhánh; thiếu subclass thì từ chối biên dịch.

> Senior tip: Dùng sealed cho hệ phân loại cố định (trạng thái đơn hàng, kết quả API…). Lưu ý: subclass của sealed phải cùng module, nên nếu cần mở rộng từ thư viện khác hãy dùng interface thường (xem qz-kotlin-025).`
},
{
  id: 'qz-kotlin-036', topic: 'kotlin', level: 'senior',
  q: `Kotlin chia sẻ thư viện với Java. Xét:

~~~java
class CauHinh {
    companion object {
        @JvmStatic fun layMa(): String = "CFG-01"
        fun layTen(): String = "Cau hinh"
    }
}
~~~

Code Java gọi như thế nào, và hàm nào được gọi như một static method thông thường của class {{CauHinh}}?`,
  options: [
    'Cả {{layMa}} và {{layTen}} đều gọi được qua {{CauHinh.<ten>()}}',
    'Chỉ {{CauHinh.layMa()}} được gọi như static method',
    'Không gọi static được; Java phải tạo instance {{new CauHinh()}}',
    'Chỉ {{CauHinh.layTen()}} được gọi như static method'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- **{{companion object}}**: giống static member của class Java, nhưng thực ra Kotlin sinh một object đơn tên {{Companion}} đi kèm class. Hàm trong companion **không tự thành** static method của class Java.
- Java phải gọi {{CauHinh.Companion.layTen()}} cho hàm không có annotation.
- **{{@JvmStatic}}**: hàm sẽ được sinh thành **static method thật** của class Java, nên Java gọi {{CauHinh.layMa()}} một cách tự nhiên.
- Sau khi thêm {{@JvmStatic}}, Java vẫn có thể gọi cả {{CauHinh.layMa()}} và {{CauHinh.Companion.layMa()}} — hai cách cùng tồn tại.

### Vì sao các phương án còn lại sai
- **A sai**: {{layTen}} không có {{@JvmStatic}}, nên {{CauHinh.layTen()}} bị lỗi biên dịch Java.
- **C, D sai**: {{layMa}} có {{@JvmStatic}}, có thể gọi static như thường.

> Senior tip: Thư viện Kotlin dùng chung Java → thêm {{@JvmStatic}} cho hàm tiện ích trong {{companion object}}, và {{@file:JvmName}} cho hàm cấp cao nhất (xem qz-kotlin-028). Java team gọi API tự nhiên, không cần nắm rõ cơ chế Companion của Kotlin.`
},
{
  id: 'qz-kotlin-037', topic: 'kotlin', level: 'senior', multi: true,
  q: `Kotlin hỗ trợ tham số mặc định, nhưng Java không thấy chúng. Để Java gọi constructor sau, thêm annotation gì, và nó sinh ra gì? (Chọn 2)

~~~java
class KetNoi @JvmOverloads constructor(
    val host: String,
    val port: Int = 8080,
    val timeoutMs: Int = 5000
)
~~~`,
  options: [
    'Sinh nhiều constructor overload cho Java: (host), (host, port), (host, port, timeoutMs) — Java gọi với 1, 2 hoặc 3 tham số',
    'Java tự hiểu tham số mặc định của Kotlin, không cần annotation',
    'Tham số có giá trị mặc định phải đặt sau các tham số không có mặc định',
    '@JvmOverloads chỉ áp dụng cho hàm thông thường, không áp dụng cho constructor'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- **A**: Kotlin cho phép tham số mặc định ({{port = 8080}}), nhưng đó là tiện ích của compiler Kotlin. Java **không thấy** các giá trị mặc định: nếu không có annotation, Java chỉ thấy **một** constructor 3 tham số và phải truyền đủ ba giá trị.
- {{@JvmOverloads}}: compiler sinh các overload Java, mỗi overload bỏ đi các tham số có default từ phải sang trái: {{(host)}}, {{(host, port)}}, {{(host, port, timeoutMs)}}. Java gọi thoải mái, không cần truyền {{null}} hay giá trị sentinel.
- **C**: Tham số có default phải nằm **sau** các tham số không có default, nếu không compiler báo lỗi.

### Vì sao các phương án còn lại sai
- **B sai**: Java không hiểu default parameter của Kotlin.
- **D sai**: {{@JvmOverloads}} áp dụng cả constructor và hàm thông thường.

> Senior tip: Dùng {{@JvmOverloads}} trên constructor hoặc hàm có tham số mặc định khi API dùng chung Java-Kotlin; hãy đặt tham số mặc định ở cuối danh sách tham số.`
},
{
  id: 'qz-kotlin-038', topic: 'kotlin', level: 'mid',
  q: `Coroutine không phải luồng (xem qz-kotlin-026, qz-kotlin-027): {{launch}}/{{async}} lên lịch tác vụ trên một dispatcher, không tự tạo luồng mới. Gọi API database qua JDBC (gọi chặn luồng, blocking) bên trong coroutine, nên làm gì?`,
  options: [
    'Dùng {{Dispatchers.Default}} — dispatcher này dành cho mọi tác vụ coroutine',
    'Bọc gọi database trong {{withContext}} với {{Dispatchers.IO}} — dispatcher cho I/O chặn luồng (DB, file, mạng)',
    'Không cần dispatcher; coroutine tự chạy trên luồng riêng',
    'Dùng {{Dispatchers.Main}} — dành cho xử lý chính của ứng dụng'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- **{{Dispatchers.Default}}**: pool chung, số luồng bằng số lõi CPU, dành cho tác vụ tính toán (sắp xếp, mã hóa JSON, tính toán nặng).
- **{{Dispatchers.IO}}**: pool lớn hơn, dành cho tác vụ chặn luồng (JDBC query, đọc/ghi file, gọi HTTP đồng bộ).
- **{{withContext}}** với {{Dispatchers.IO}}: chuyển coroutine sang dispatcher IO cho khối code đó; xong khối, coroutine quay lại dispatcher cũ. Luồng gọi không bị block, coroutine chỉ tạm dừng (suspend) chờ I/O xong.
- {{Dispatchers.Main}}: dành cho luồng UI (Android), không phải backend JVM thông thường.

### Vì sao các phương án còn lại sai
- **A sai**: Default dùng cho CPU-intensive; dùng cho DB chặn luồng làm pool tính toán phải đợi I/O, giảm hiệu năng.
- **C sai**: Coroutine chạy trên luồng của dispatcher, không phải luồng riêng.
- **D sai**: {{Main}} dành cho UI Android.

> Senior tip: Mọi gọi DB/API bên ngoài (blocking) hãy bọc trong {{withContext}} với {{Dispatchers.IO}}. Tránh để tác vụ I/O chiếm {{Default}} pool — nếu không các coroutine cần CPU cũng bị chặn và độ trễ tăng đột biến.`
},
{
  id: 'qz-kotlin-039', topic: 'kotlin', level: 'senior',
  q: `Kotlin gọi một method Java trả về {{String}}, nhưng class Java không chú thích nullability ({{@Nullable}}/{{@NonNull}}). Kotlin coi kiểu trả về là gì, và rủi ro là gì?`,
  options: [
    '{{String}} không nullable, an toàn hoàn toàn',
    '{{String?}} nullable, Kotlin bắt buộc kiểm tra null trước khi dùng',
    'Kiểu "platform type" ({{String!}}): compiler Kotlin không ép nullability; gán vào {{String}} không nullable thì ném NPE runtime nếu Java thực sự trả null',
    'Lỗi biên dịch ngay khi gọi method Java'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Java không có kiểu nullable trong type system (mọi reference đều có thể null). Kotlin gọi Java method không biết giá trị có null hay không → kiểu trả về là **platform type** (hiển thị như {{String}}, ký hiệu nội bộ {{String!}}), compiler **không ép** kiểm tra null.
- Do đó Kotlin cho phép gán vào cả {{String}} lẫn {{String?}}, không báo lỗi tại thời điểm gọi.
- Rủi ro: nếu Java trả null và Kotlin coi giá trị là {{String}} không nullable, thì khi truy cập thành viên ({{ten.length}}) Kotlin ném NullPointerException runtime (lúc ép platform type về non-null).
- Cách phòng: kiểm tra null trước khi dùng; bên phía Java hãy thêm {{@Nullable}}/{{@NonNull}} (JSR-305) để Kotlin compiler hiểu và bắt lỗi sớm.

### Vì sao các phương án còn lại sai
- **A sai**: Không an toàn hoàn toàn; Java method có thể trả null bất cứ lúc nào.
- **B sai**: Platform type không tự thành {{String?}}; Kotlin không bắt kiểm tra null.
- **D sai**: Code biên dịch được; lỗi chỉ xuất hiện runtime nếu Java thực sự trả null.

> Senior tip: Gọi API Java từ Kotlin, hãy coi giá trị trả về có thể null và kiểm tra trước khi dùng. Bên phía Java thêm chú thích {{@Nullable}}/{{@NonNull}} giúp Kotlin compiler bắt lỗi null tại compile time thay để để NPE vỡ production.`
},
{
  id: 'qz-kotlin-040', topic: 'kotlin', level: 'lead',
  q: `Data class tự sinh {{component1()}}, {{component2()}}, ... theo thứ tự thuộc tính trong constructor chính, cho phép "destructuring" (gói rời) object thành nhiều biến. Xét:

~~~java
data class DonHang(val ma: String, val ten: String)
val (ma, ten) = DonHang("DH01", "May")
for ((ma, ten) in danhSach) { ... }
~~~

Phát biểu nào đúng?`,
  options: [
    '{{val (ma, ten) = donHang}} tương đương {{val ma = donHang.component1(); val ten = donHang.component2()}}, theo thứ tự thuộc tính trong constructor chính',
    'Destructuring chỉ dùng cho data class, không dùng cho {{Pair}} hay {{Map.Entry}}',
    'Thứ tự {{componentN()}} theo thứ tự khai báo thuộc tính trong thân class',
    'Nếu đổi thứ tự thuộc tính trong constructor, code destructuring cũ vẫn chạy đúng'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- {{component1()}}, {{component2()}}, ... được Kotlin sinh tự động cho data class, theo thứ tự thuộc tính trong **constructor chính** (không phải thân class).
- Destructuring declaration {{val (ma, ten) = donHang}} tức gọi {{component1()}} gán vào {{ma}}, {{component2()}} gán vào {{ten}}. Dùng trong vòng lặp {{for ((ma, ten) in danhSach)}} để tách mỗi phần tử.
- {{Pair}} và {{Map.Entry}} cũng hỗ trợ destructuring (ví dụ {{for ((k, v) in map)}}), không chỉ data class.

### Vì sao các phương án còn lại sai
- **B sai**: {{Pair}} và {{Map.Entry}} cũng destructuring được.
- **C sai**: Thứ tự theo constructor chính, không phải thân class.
- **D sai**: Đổi thứ tự thuộc tính trong constructor thay đổi ý nghĩa của {{component1}}, {{component2}}… → code destructuring cũ gán nhầm biến, gây lỗi logic khó phát hiện (không phải lỗi biên dịch).

> Senior tip: Destructuring viết ngắn gọn nhưng rủi ro khi data class thay đổi thuộc tính hoặc thứ tự — code cũ vẫn biên dịch nhưng gán nhầm giá trị. Dùng cho dữ liệu nội bộ ổn định; đối với API phản hồi hay JSON, gọi rõ ràng {{donHang.ma}}, {{donHang.ten}} an toàn hơn và dễ bảo trì hơn.`
},
{
  id: 'qz-concurrency-066', topic: 'concurrency', level: 'senior',
  q: `~~~java
class Kho {
    volatile List<String> danhSach = new ArrayList<>();

    void them(String s) { danhSach.add(s); }

    String layDau() { return danhSach.isEmpty() ? null : danhSach.get(0); }
}
~~~
Hai thread: thread 1 gọi {{them("a")}} liên tục, thread 2 gọi {{layDau()}} liên tục. Phát biểu nào đúng?`,
  options: [
    'Vì {{danhSach}} là {{volatile}}, mọi phần tử bên trong list cũng được đồng bộ, nên {{layDau}} luôn an toàn',
    'Không cần {{volatile}} vì {{ArrayList}} đã tự đồng bộ hóa {{add}}',
    '{{volatile}} chỉ bảo vệ tham chiếu {{danhSach}} (ghi/đọc nguyên tử, có quan hệ happens-before), nhưng {{ArrayList}} không thread-safe nên thread 2 có thể thấy tham chiếu mới trong khi list đang bị sửa, gây lỗi hoặc dữ liệu không nhất quán',
    '{{volatile}} đảm bảo thread 2 luôn thấy list đã có phần tử và không bao giờ thấy trạng thái rỗng sau khi thêm'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- {{volatile}} trên một biến tham chiếu có hai hiệu lực: (1) ghi/đọc biến đó là nguyên tử và nhìn thấy giá trị mới nhất được ghi bởi thread khác nhờ quan hệ happens-before; (2) mọi thao tác trước phép ghi {{volatile}} trong thread 1 được thread 2 thấy sau khi nó đọc {{danhSach}} mới.
- Nhưng {{volatile}} không làm đối tượng được trỏ tới an toàn. Nó chỉ bảo vệ cái "cái nhãn" trỏ tới list, không bảo vệ phần tử, không bảo vệ thao tác {{add}}/{{get}}/{{size}}. {{ArrayList}} không đồng bộ: khi thread 2 gọi {{get(0)}} trong khi thread 1 đang mở mảng bên trong (kéo mảng khi đầy), thread 2 có thể đọc mảng cũ hoặc đang thay đổi, ném {{ArrayIndexOutOfBoundsException}}, hoặc trả về giá trị cũ. Dùng {{for-each}} (iterator) có thể gặp {{ConcurrentModificationException}}.
- Nhu cầu đúng: nếu danh sách được đọc/ghi đồng thời, dùng {{CopyOnWriteArrayList}} (đọc không khoá, ghi tạo mảng mới — tốn bộ nhớ và kém hiệu quả khi ghi nhiều), hoặc {{Collections.synchronizedList}} và khoá cả khi lặp, hoặc chia sẻ snapshot bất biến.

### Vì sao các phương án còn lại sai
- **A sai**: {{volatile}} áp dụng cho biến tham chiếu, không lây sang nội dung object.
- **B sai**: {{ArrayList}} không đồng bộ; {{Collections.synchronizedList}} là lớp bọc và vẫn phải khoá khi lặp.
- **D sai**: {{volatile}} không làm {{add}} nguyên tử và không bảo vệ trạng thái bên trong; "luôn thấy list có phần tử" sai vì có thể đọc rỗng trước khi ghi hoặc trong lúc thêm.

### Mã minh hoạ
~~~java
List<String> anToan = new CopyOnWriteArrayList<>();
// thread 1: anToan.add("a");
// thread 2: for (String s : anToan) { ... } // iterator thấy snapshot tại thời điểm tạo, không ném CME
~~~

### Ví dụ đời thực
Một service lưu danh sách khách hàng VIP trong một {{volatile List}} và cập nhật khi có khách mới. Ở cao điểm 2.000 request/giây, log ghi khoảng 3% request ném {{ArrayIndexOutOfBoundsException}} hoặc trả rỗng dù list vừa được thêm. Nguyên nhân: thread đọc thấy tham chiếu mới nhưng list đang tăng dung lượng. Cách sửa: chuyển sang {{CopyOnWriteArrayList}} (đọc ổn định, ghi chậm) hoặc tạo danh sách mới bất biến rồi gán lại vào {{volatile}} — pattern "publish immutable snapshot".

### Trả lời mẫu khi phỏng vấn
"{{volatile}} chỉ bảo vệ tham chiếu, không bảo vệ nội dung. Nó cho phép thread 2 thấy đúng danh sách mới, nhưng nếu danh sách là {{ArrayList}} và có {{add}} song song thì các thao tác bên trong không được bảo vệ, nên có thể lỗi hoặc dữ liệu lẻ. Với danh sách được chia sẻ, tôi dùng {{CopyOnWriteArrayList}} khi đọc nhiều ghi ít, hoặc bọc {{synchronizedList}} và khoá khi lặp, hoặc ưu tiên snapshot bất biến: tạo danh sách mới rồi gán vào {{volatile}}, người đọc chỉ đọc tham chiếu đã hoàn tất. Cách này đơn giản và tránh khoá cho luồng đọc."

> Senior tip: Nếu chỉ cần "đã có dữ liệu hay chưa", dùng {{volatile boolean}} với dữ liệu được publish trước; nếu cần tập hợp nhiều phần tử bị sửa song song, hãy chọn cấu trúc thread-safe hoặc bất biến, đừng tin {{volatile}} bảo vệ nội dung.`
},
{
  id: 'qz-concurrency-067', topic: 'concurrency', level: 'mid', multi: true,
  q: `~~~java
class TienTrinh {
    static int tong = 0;

    public static void main(String[] args) throws Exception {
        Thread t = new Thread(() -> tong = 42);
        t.start();
        t.join();
        System.out.println(tong); // chắc chắn in 42
    }
}
~~~
Nếu luồng chính bỏ {{join}} và chỉ gọi {{executor.submit(...)}} rồi đọc biến chung ngay, không chờ kết quả, thì phát biểu nào đúng về happens-before? (Chọn 2)`,
  options: [
    'Ghi {{tong = 42}} trước {{t.start()}} và đọc sau {{t.join()}} xong: luồng chính chắc chắn thấy 42, vì {{join}} tạo happens-before từ mọi thao tác của {{t}} về sau khi {{join}} trả về',
    '{{start()}} tự đồng bộ toàn bộ class, nên mọi luồng thấy mọi thay đổi của mọi luồng',
    'Khi luồng chính gọi {{get()}} trên {{Future}} của task để chờ task hoàn tất, mọi ghi của task trước khi hoàn tất được luồng chính thấy, vì {{get}} tạo happens-before sau khi task kết thúc',
    '{{join()}} chỉ chờ thread kết thúc, không truyền dữ liệu, nên {{tong}} có thể vẫn là 0'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- {{Thread.start()}} có quan hệ happens-before với lần hành động đầu tiên của thread mới: mọi gì thread tạo trước {{start}} được thread mới thấy. {{Thread.join()}} trả về thì có happens-before ngược lại: mọi thao tác của thread đã kết thúc được thread gọi {{join}} thấy. Đây là cơ chế "an toàn khi luồng kết thúc".
- Với {{ExecutorService}}, việc {{submit}} và chờ kết quả qua {{Future.get}} (hoặc {{CompletableFuture.join}}) cũng tạo quan hệ happens-before: những gì task ghi trước khi hoàn tất được luồng chờ thấy. Đây là lý do có thể truyền dữ liệu qua task mà không cần {{volatile}} từng biến.
- Happens-before là quy tắc "thấy được", không phải "chạy theo thời gian": nó cho biết có đủ điều kiện để luồng sau nhìn thấy thay đổi của luồng trước hay không.

### Vì sao các phương án còn lại sai
- **B sai**: {{start}} không đồng bộ toàn class; nó chỉ thiết lập quan hệ cho luồng mới với luồng tạo, không làm mọi luồng thấy mọi thay đổi.
- **D sai**: {{join}} chính là cổng truyền dữ liệu; bỏ {{join}} (hoặc {{get}}) thì không có căn cứ để thấy {{tong = 42}}.

### Ví dụ đời thực
Một app khởi tạo 4 thread tính tổng 4 shard, rồi luồng chính đọc tổng sau khi 4 {{join}} xong. Nếu bỏ {{join}} và in ngay, log có thể ra 0 dù các shard đã tính xong. Khi chuyển sang thread pool, luồng chính gọi {{future.get()}} thay vì đọc biến chung; nếu không chờ, giá trị có thể chưa có.

### Trả lời mẫu khi phỏng vấn
"Happens-before là quan hệ cho biết luồng sau có thể nhìn thấy thay đổi của luồng trước hay không. {{start}} happens-before hành động đầu của thread mới; {{join}} happens-before mọi thao tác của thread đã kết thúc; {{volatile}} tạo happens-before giữa ghi và đọc cùng biến; unlock/lock của {{synchronized}} và việc submit/{{get}} của executor cũng vậy. Nhờ đó, dữ liệu truyền qua luồng an toàn mà không cần {{volatile}} mỗi biến. Cẩn thận: không chờ thì không có bảo đảm, nên luồng chính phải gọi {{join}} hoặc {{get}} trước khi đọc."

> Senior tip: Khi thiết kế luồng, hãy nói rõ điểm "cầu nối" dữ liệu (start/join, submit/get, volatile, lock). Nếu không có điểm cầu nối, dù code chạy đúng trên máy của bạn trong thử nghiệm, production vẫn có thể ra giá trị cũ.`
},
{
  id: 'qz-concurrency-068', topic: 'concurrency', level: 'mid',
  q: `~~~java
ExecutorService pool = Executors.newFixedThreadPool(16);
// mỗi request: pool.submit(() -> goiApiNgoai()); // API ngoài chờ ~500ms
~~~
Tải tăng từ 20 lên 200 request/giây. Phát biểu nào đúng?`,
  options: [
    '16 thread là đủ vì CPU chỉ 8 core, hàng đợi vô hạn tự xử lý tải tăng',
    '{{newFixedThreadPool}} dùng ô kín {{SynchronousQueue}}, nên khi 16 task đang chạy sẽ ném {{RejectedExecutionException}} ngay',
    'Tăng số thread không ảnh hưởng vì JVM tự thêm thread khi tải tăng',
    '16 thread xử lý tối đa khoảng 32 request/giây (16 chia 0.5 giây); phần còn lại nằm trong hàng đợi {{LinkedBlockingQueue}} vô hạn của {{newFixedThreadPool}}, nên gần như không bị từ chối nhưng độ trễ tăng và hàng đợi có thể phình rất lớn (nguy cơ OOM); với I/O-bound nên chọn thread nhiều hơn theo công thức heuristic và hàng đợi có giới hạn plus policy rõ ràng'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- {{Executors.newFixedThreadPool(n)}} tạo pool cố định {{n}} thread và hàng đợi {{LinkedBlockingQueue}} **vô hạn**. Nó không dùng ô kín {{SynchronousQueue}}, nên không ném {{RejectedExecutionException}} ngay khi đầy.
- Với 16 thread và mỗi task chờ 0.5 giây, tốc độ xử lý tối đa khoảng 16 / 0.5 = 32 request/giây (giả định thời gian chờ chiếm phần lớn, CPU không là nghẽn). Ở 200 request/giây, hàng đợi tăng khoảng 168 request/giây; nếu tải kéo dài, hàng đợi phình không giới hạn, độ trễ tăng theo thời gian và có thể OOM.
- Chọn size: thread dành cho I/O-bound thường nhiều hơn core; công thức heuristic khởi đầu là {{threads ≈ cores × (1 + thời gian chờ / thời gian tính)}}. Ví dụ 8 core, 80% thời gian chờ thì 8 × (1 + 4) = 40 thread, nhưng phải đo và giới hạn hàng đợi. Với CPU-bound, gần bằng số core.
- Hàng đợi nên có giới hạn và policy rõ: {{AbortPolicy}} (ném lỗi, thường trả 503), {{CallerRunsPolicy}} (backpressure), hoặc {{DiscardOldestPolicy}} (chỉ khi bỏ task cũ chấp nhận được). Đồng thời đặt timeout cho gọi I/O để thread không treo vĩnh viễn.

### Vì sao các phương án còn lại sai
- **A sai**: {{newFixedThreadPool}} không tự thêm thread; 16 là trần, hàng đợi chỉ chờ chứ không tăng tốc.
- **B sai**: {{newFixedThreadPool}} dùng hàng đợi vô hạn, không phải {{SynchronousQueue}}; ô kín là đặc điểm của {{newCachedThreadPool}}.
- **C sai**: JVM không tự thêm thread vào fixed pool khi tải tăng.

### Ví dụ đời thực
Một order service gọi payment API 500ms, pool 16, tải 200 request/giây: hàng đợi đạt 100.000, p99 tăng từ 500ms lên 40 giây, server OOM sau vài giờ. Sửa: giới hạn hàng đợi 1.000, timeout 2 giây, trả 503 khi đầy ({{AbortPolicy}}), đo lại size theo p99, tách API chậm vào pool riêng; p99 trở lại khoảng 800ms.

### Trả lời mẫu khi phỏng vấn
"Tôi tính theo loại tác vụ. CPU-bound thì số thread xấp xỉ số core; I/O-bound thì nhiều thread hơn vì thread chờ, và dùng công thức cores × (1 + wait/compute) làm điểm khởi đầu, sau đó đo p99 và độ ổn định. Với {{newFixedThreadPool}}, hàng đợi vô hạn là bẫy: không từ chối mà phình bộ nhớ và làm độ trễ tăng. Tôi dùng hàng đợi có giới hạn, policy từ chối rõ ràng, timeout cho từng lần gọi I/O, và giám sát độ dài hàng đợi, thread đang chạy, thời gian task. Nếu I/O rất chậm, tách pool riêng để không làm chậm các tác vụ nhẹ."

> Senior tip: Đừng chọn size bằng cảm giác; hãy đo quy mô tải, thời gian chờ so với tính, và đặt giới hạn hàng đợi. Hàng đợi lớn che giấu quá tải thay vì báo cáo nó.`
},
{
  id: 'qz-concurrency-069', topic: 'concurrency', level: 'senior',
  q: `~~~java
ExecutorService pool = Executors.newFixedThreadPool(2);
CompletableFuture<Integer> f = CompletableFuture.supplyAsync(() -> 21, pool)
    .thenApply(v -> v * 2);
f.join();
~~~
Không dùng biến {{...Async}}. Thread nào chạy hàm {{v -> v * 2}}?`,
  options: [
    'Luôn trên {{ForkJoinPool.commonPool()}}',
    'Thread của {{pool}} đã hoàn thành {{supplyAsync}}, trừ khi {{f}} đã hoàn thành trước khi gọi {{thenApply}} thì chạy trên thread gọi {{thenApply}}',
    'Luôn trên thread gọi {{join()}}',
    'Không bao giờ chạy, vì {{thenApply}} không phải hàm async'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{thenApply}} là bước **không async**: hàm nhận giá trị của bước trước và chạy trong thread đã hoàn thành bước trước (ở đây là thread {{pool}}), hoặc nếu future đã sẵn sàng thì chạy trên thread gọi {{thenApply}}. Nó không tự chuyển sang executor mới.
- {{thenApplyAsync}} mới là biến thể chạy trên executor: nếu không truyền executor, mặc định là {{ForkJoinPool.commonPool()}}; truyền executor thì chạy trên executor đó. Đây là điểm khác biệt quan trọng khi muốn tách bạch thread pool hoặc tránh chặn pool hiện tại.
- Hệ quả thực tế: nếu {{thenApply}} làm việc nặng (gọi DB, I/O chặn) trên pool 2 thread, hai bước sau đều chờ và pool có thể nghẽn; còn {{thenApplyAsync}} với executor riêng sẽ tách bạch.

### Vì sao các phương án còn lại sai
- **A sai**: {{commonPool}} chỉ là mặc định của các biến thể {{...Async}} không truyền executor, không phải nơi {{thenApply}} chạy.
- **C sai**: {{join}} chỉ chờ kết quả; nó không bắt callback chạy trên thread của mình.
- **D sai**: {{thenApply}} chạy ngay sau bước trước; "không async" không có nghĩa là không chạy.

### Mã minh hoạ
~~~java
ExecutorService pool = Executors.newFixedThreadPool(2);
CompletableFuture<Integer> a = CompletableFuture.supplyAsync(() -> 21, pool);
CompletableFuture<Integer> b = a.thenApply(v -> v * 2); // chạy trên thread của pool khi a hoàn tất
CompletableFuture<Integer> c = a.thenApplyAsync(v -> v * 2, pool); // rõ ràng chạy trên pool
~~~

### Ví dụ đời thực
Một API gộp 20 gọi giá, mỗi bước {{thenApply}} parse JSON và gọi DB; pool 2 thread không đủ, p99 tăng vọt và thread pool báo saturated. Sửa: tách việc nặng sang executor riêng hoặc dùng {{thenApplyAsync}} với pool đó; theo dõi active thread và queue.

### Trả lời mẫu khi phỏng vấn
"{{thenApply}} chạy trên thread hoàn thành bước trước, không phải thread gọi {{join}}; nếu future đã xong trước khi nối thì chạy trên thread nối. Muốn chạy trên executor riêng hoặc {{commonPool}}, dùng {{thenApplyAsync}} và truyền executor khi cần kiểm soát. Điều tôi quan tâm là không cho tác vụ chặn chiếm hết pool: nếu bước sau nặng, tách pool hoặc dùng async rõ ràng. Và nhớ {{commonPool}} dùng chung cho mọi nơi, nên đừng chứa I/O chặn trong nó nếu tránh được."

> Senior tip: Chọn {{thenApply}} khi bước sau nhẹ và muốn tận dụng thread đang chạy; chọn {{...Async}} khi bước sau nặng hoặc khi cần tách bạch resource, và luôn truyền executor nếu không muốn phụ thuộc {{commonPool}}.`
},
{
  id: 'qz-concurrency-070', topic: 'concurrency', level: 'mid', multi: true,
  q: `~~~java
Future<Integer> f = executor.submit(() -> { throw new IllegalStateException("lỗi"); });
try { f.get(); } catch (Exception e) { /* e là gì? */ }

CompletableFuture<Integer> cf = CompletableFuture.supplyAsync(() -> { throw new IllegalStateException("lỗi"); });
try { cf.join(); } catch (Throwable t) { /* t là gì? */ }
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    '{{f.get()}} ném {{IllegalStateException}} trực tiếp, không bọc',
    '{{f.get()}} ném {{ExecutionException}} và {{e.getCause()}} là {{IllegalStateException}}',
    '{{cf.join()}} ném {{ExecutionException}} trực tiếp, không bọc',
    '{{cf.join()}} ném {{CompletionException}} và {{t.getCause()}} là {{IllegalStateException}}'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: B và D.**

### Vì sao đúng
- {{Future.get()}} là API chặn: nó ném {{ExecutionException}} (checked) khi task ném exception, và nguyên nhân gốc nằm trong {{getCause()}}. Nó cũng ném {{InterruptedException}} (bị chặn) và {{CancellationException}} (nếu task bị huỷ).
- {{CompletableFuture.join()}} là API không checked: nó ném {{CompletionException}} (unchecked) khi future hoàn tất lỗi, nguyên nhân gốc nằm trong {{getCause()}}. Nếu future bị huỷ, {{join}} ném {{CancellationException}}.
- Cả hai đều **bọc** exception gốc để phân biệt "lỗi của task" với "lỗi của luồng gọi" (chờ bị ngắt) và huỷ. Vì vậy khi log hoặc map lỗi, phải in cả {{getMessage()}} và {{getCause()}} (hoặc dùng {{e.getCause().getMessage()}}), nếu không sẽ mất thông tin.

### Vì sao các phương án còn lại sai
- **A sai**: {{get}} không ném {{IllegalStateException}} trực tiếp; nó bọc trong {{ExecutionException}}.
- **C sai**: {{join}} không ném {{ExecutionException}}; nó ném {{CompletionException}} (hoặc {{CancellationException}} nếu huỷ).

### Mã minh hoạ
~~~java
try {
    f.get();
} catch (ExecutionException e) {
    Throwable goc = e.getCause(); // IllegalStateException
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
}

try {
    cf.join();
} catch (CompletionException e) {
    Throwable goc = e.getCause(); // IllegalStateException
}
~~~

### Ví dụ đời thực
Một controller gọi {{future.get()}} và bắt {{Exception}} rồi trả 500 với message "lỗi không xác định". Người dùng không biết nguyên nhân. Khi sửa, log in {{e}} và {{e.getCause()}}, đồng thời map {{ExecutionException}} sang 503/500 phù hợp; dùng {{CompletableFuture}} + {{exceptionally}} để chuẩn hoá lỗi ngay trong chuỗi.

### Trả lời mẫu khi phỏng vấn
"{{Future.get}} ném {{ExecutionException}} chứa cause, còn {{CompletableFuture.join}} ném {{CompletionException}} chứa cause; cả hai cũng có {{CancellationException}} khi huỷ và {{InterruptedException}} khi luồng gọi bị chặn. Vì vậy tôi không bắt {{Exception}} rồi im lặng, mà kiểm tra loại lỗi và in cause. Nếu cần API không checked, dùng {{join}}; nếu cần chặn và xử lý kiểm soát, dùng {{get}} với try-catch đúng loại."

> Senior tip: Lỗi bọc là nguyên nhân phổ biến của "log không thấy lỗi gốc". Luôn in cause và nhớ xử lý {{InterruptedException}} bằng cách khôi phục cờ interrupt.`
},
{
  id: 'qz-concurrency-071', topic: 'concurrency', level: 'senior',
  q: `~~~java
ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();
map.put("a", 1);
new Thread(() -> {
    map.put("b", 2);
    map.compute("a", (k, v) -> v + 10);
}).start();
for (String k : map.keySet()) {
    System.out.println(k);
}
~~~
Phát biểu nào đúng? (Và {{map.put(null, 1)}}, {{map.compute(null, ...)}} thì sao?)`,
  options: [
    'Vòng lặp luôn thấy "b" và "a" đã tăng, vì map được khoá toàn bộ',
    'Vòng lặp ném {{ConcurrentModificationException}} khi map thay đổi',
    'Vòng lặp có thể không thấy "b" hoặc thấy "a" trước/sau compute; không ném {{ConcurrentModificationException}}; số lần xem mỗi key không phải công thức. {{ConcurrentHashMap}} không cho {{null}} key/value nên hai lệnh trên ném {{NullPointerException}}',
    '{{ConcurrentHashMap}} cho phép {{null}} key và {{null}} value, nhưng {{compute(null, ...)}} thì được'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Iterator của {{ConcurrentHashMap}} là **weakly consistent**: nó không ném {{ConcurrentModificationException}}, và có thể hoặc không thấy các thay đổi xảy ra trong lúc lặp. Nó có thể thấy trạng thái ở một thời điểm, hoặc trộn trạng thái cũ/mới; không đảm bảo thấy mọi phần tử mới, cũng không đảm bảo mỗi key chỉ một lần theo nghĩa "chính xác".
- {{compute("a", ...)}} trên thread khác có thể chưa thấy hoặc đã thấy khi vòng lặp chạy; thứ tự không được bảo đảm. Vì vậy vòng lặp chỉ dùng để quan sát gần đúng (ví dụ đếm, snapshot), không dùng để kết luận chính xác về trạng thái cuối.
- {{ConcurrentHashMap}} **không cho {{null}} key và {{null}} value** (khác {{HashMap}} cho phép {{null}} key) vì {{null}} gây mơ hồ trong công thức hash/bin; các lệnh như {{put(null, 1)}} hoặc {{compute(null, ...)}} ném {{NullPointerException}}.

### Vì sao các phương án còn lại sai
- **A sai**: {{compute}} chỉ khoá bin chứa key, không khoá toàn bộ map; vòng lặp không nhìn thấy trạng thái tuyệt đối.
- **B sai**: iterator của {{ConcurrentHashMap}} được thiết kế để không ném {{ConcurrentModificationException}}.
- **D sai**: {{null}} key/value bị từ chối; {{compute(null, ...)}} cũng ném {{NullPointerException}}.

### Mã minh hoạ
~~~java
ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();
map.put("a", 1);
new Thread(() -> map.put("b", 2)).start();
for (String k : map.keySet()) {
    System.out.println(k); // có thể chỉ "a", có thể "a","b"
}
// map.put(null, 1); // NullPointerException
~~~

### Ví dụ đời thực
Một service đếm số request theo route trong {{ConcurrentHashMap}}, sau đó lặp để làm dashboard. Dashboard thấy số sai/sai lệch theo phút vì iteration không phải snapshot. Sửa: tạo bản copy (ví dụ {{new HashMap<>(map)}}) hoặc dùng cấu trúc/cách đo phù hợp (meter) cho số liệu chính xác; đừng dùng chính số liệu approximate để tính doanh thu.

### Trả lời mẫu khi phỏng vấn
"Iterator của {{ConcurrentHashMap}} weakly consistent: không ném {{ConcurrentModificationException}} nhưng có thể không thấy mọi cập nhật và thứ tự không bảo đảm. Vì vậy tôi dùng nó để quan sát gần đúng, không dùng để đọc trạng thái final. Đồng thời {{ConcurrentHashMap}} không cho {{null}} key/value, khác {{HashMap}}. Nếu cần snapshot, tôi copy ra collection mới hoặc dùng công cụ đo phù hợp; nếu cần tính toán chính xác trên key, dùng {{compute}} trên key cụ thể chứ không lặp toàn bộ."

> Senior tip: "Không ném lỗi" không có nghĩa là "nhìn thấy toàn bộ". Với số liệu nghiệp vụ, hãy xác định rõ có cần snapshot hay chỉ cần ước lượng; nếu cần chính xác, copy hoặc tính lại từ nguồn đúng.`
},
{
  id: 'qz-concurrency-072', topic: 'concurrency', level: 'senior',
  q: `~~~java
class TaiKhoan {
    private final String ma;

    TaiKhoan(String ma) { this.ma = ma; }

    synchronized void chuyen(TaiKhoan kia, double so) {
        synchronized (this) {
            synchronized (kia) {
                // trừ so ở this, cộng so ở kia
            }
        }
    }
}
~~~
Hai thread gọi {{A.chuyen(B, 100)}} và {{B.chuyen(A, 100)}} cùng lúc. Phát biểu nào đúng?`,
  options: [
    'Chỉ cần gọi {{interrupt()}} một thread là hết deadlock, vì interrupt huỷ thread đang chờ khoá',
    '{{synchronized}} tự sắp thứ tự khoá nên không thể deadlock',
    'Deadlock chỉ xảy ra với 3 thread trở lên; 2 thread không thể',
    'Có thể deadlock: đây là bốn điều kiện Coffman (loại trừ tương hỗ, giữ và chờ, không huỷ chủ động, chờ vòng); chặn bằng thứ tự khoá tập thể theo mã tài khoản hoặc một khoá duy nhất, và tránh khoá khi gọi code dài/điều khiển ngoài'
  ],
  answer: 3,
  explain: `**Đáp án đúng: D.**

### Vì sao đúng
- Deadlock cần hội đủ bốn điều kiện (Coffman): (1) {{loại trừ tương hỗ}}: mỗi khoá chỉ một thread giữ; (2) {{giữ và chờ}}: thread giữ một khoá và chờ khoá khác; (3) {{không huỷ chủ động}}: thread không bị treo/giải phóng khoá ngoài ý muốn; (4) {{chờ vòng}}: vòng chờ A → B → A. Thiếu bất kỳ điều kiện nào thì không deadlock.
- Trong ví dụ: thread 1 giữ khoá của {{A}} và chờ khoá của {{B}}; thread 2 giữ khoá của {{B}} và chờ khoá của {{A}} → vòng chờ. {{synchronized}} không tự sắp thứ tự khoá, nên thứ tự này không được bảo đảm.
- Cách chặn: định **thứ tự khoá tập thể** (ví dụ luôn khoá tài khoản có mã nhỏ trước, so sánh chuỗi), hoặc dùng **một khoá duy nhất** cho cả hai tài khoản, hoặc {{tryLock}} với timeout và quay lại/giải phóng theo chiến lược (cẩn thận livelock). Cũng nên tránh giữ khoá khi gọi API/DB dài, để thời gian giữ khoá ngắn.

### Vì sao các phương án còn lại sai
- **A sai**: {{interrupt}} không huỷ thread đang chờ khoá {{synchronized}} (chờ khoá không phản hồi interrupt); deadlock không tự hết.
- **B sai**: {{synchronized}} không có logic sắp thứ tự khoá; thứ tự do lập trình viên quyết định.
- **C sai**: deadlock xảy ra được với 2 thread (và cả 1 thread nếu tự chờ khoá mình giữ).

### Mã minh hoạ
~~~java
// Thứ tự khoá theo mã: luôn khoá tài khoản nhỏ hơn trước
TaiKhoan first = A.ma.compareTo(B.ma) <= 0 ? A : B;
TaiKhoan second = (first == A) ? B : A;
synchronized (first) {
    synchronized (second) {
        // chuyển tiền
    }
}
~~~

### Ví dụ đời thực
Trong giờ cao điểm, hai thread chuyển tiền ngược chiều giữa A và B; {{jstack}} hiện hai thread trong "waiting to lock <0x...>" và "locked <0x...>", kèm dòng "Found one Java-level deadlock". Sửa bằng thứ tự khoá theo mã; throughput trở lại và không còn deadlock sau vài giờ chạy.

### Trả lời mẫu khi phỏng vấn
"Deadlock cần bốn điều kiện cùng lúc; với hai tài khoản, tôi thấy rõ vòng chờ khi mỗi thread khoá tài khoản khác. Tôi chặn bằng thứ tự khoá tập thể theo khoá chính (mã tài khoản) hoặc dùng một khoá cho cả hai, và giữ thời gian khoá ngắn, không gọi I/O trong khoá. Nếu cần timeout, dùng {{ReentrantLock.tryLock}} và có chiến lược thoát rõ ràng để tránh livelock. Khi sự cố, tôi đọc {{jstack}} để tìm vòng chờ và khoá cụ thể."

> Senior tip: Thứ tự khoá chỉ hiệu quả nếu **mọi** nơi trong hệ thống dùng cùng một quy tắc; một chỗ quên sẽ tạo lại vòng chờ. Và thứ tự khoá không thay thế được việc giảm thời gian giữ khoá.`
},
{
  id: 'qz-concurrency-073', topic: 'concurrency', level: 'senior',
  q: `~~~java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    IntStream.range(0, 100_000).forEach(i -> executor.submit(() -> tinh(i)));
}
~~~
Hệ thống có 8 core, {{tinh(i)}} là phép tính CPU thuần, không I/O, không chia sẻ trạng thái. Phát biểu nào đúng?`,
  options: [
    'Virtual thread tạo 100.000 OS thread nên hệ thống tự chạy song song và nhanh hơn',
    'Virtual thread giúp tạo/chạy 100.000 tác vụ nhẹ và xử lý I/O chặn tốt, nhưng vì tác vụ chỉ dùng CPU nên throughput gần như không tăng so với pool giới hạn theo core; virtual thread không thêm số luồng CPU thật, nên không thay thế parallelism cho công việc CPU-bound',
    'Virtual thread luôn nhanh hơn dù công việc CPU-bound vì JVM chia time slice tốt hơn',
    'Không được dùng virtual thread cho công việc CPU-bound, phải luôn dùng fixed pool'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- Virtual thread là luồng nhẹ do JVM quản lý, có thể bị "mount"/"unmount" trên carrier (luồng OS thật). Số carrier thường bằng số core (ForkJoinPool tham chiếu), nên số luồng CPU thật không tăng khi có nhiều virtual thread.
- Nếu tác vụ chỉ tính CPU, carrier giữ bận và các virtual thread phải xếp hạng/chạy trên cùng số luồng CPU; tổng công việc CPU không đổi, nên throughput gần như không tăng. Nhiều virtual thread có thể tăng overhead (hạn chế dùng nên đo).
- Virtual thread rất hợp khi tác vụ **chặn I/O**: thread unmount, carrier cho tác vụ khác chạy; số tác vụ lớn mà chiếm I/O nhiều thì lợi ích rõ. Với CPU-bound, dùng pool giới hạn theo core (hoặc ForkJoin/parallel stream nếu phù hợp) và tối ưu thuật toán; đo bằng benchmark (JMH) chứ đừng đo bằng một phép thử.

### Vì sao các phương án còn lại sai
- **A sai**: virtual thread không phải OS thread; hệ điều hành không thấy 100.000 thread.
- **C sai**: JVM không tạo thêm CPU; chia time slice không tăng tổng tính/giây.
- **D sai**: Có thể dùng, nhưng không mang lợi thế throughput cho CPU-bound; "phải luôn dùng fixed pool" là quá tuyệt đối (tùy ngữ cảnh).

### Mã minh hoạ
~~~java
// 8 core, CPU-bound: giới hạn ~8 worker
try (var pool = Executors.newFixedThreadPool(8)) {
    IntStream.range(0, 100_000).forEach(i -> pool.submit(() -> tinh(i)));
}
// I/O chặn: virtual thread có lợi
try (var vt = Executors.newVirtualThreadPerTaskExecutor()) {
    IntStream.range(0, 100_000).forEach(i -> vt.submit(() -> goiApi(i)));
}
~~~

### Ví dụ đời thực
Một batch tính 100.000 bản ghi, mỗi bản 10ms CPU: 8 core chạy ~125 giây công việc; chuyển sang 100.000 virtual thread không làm tổng thời gian giảm đáng kể (có thể tăng nhẹ do chi phí), nhưng nếu mỗi bản ghi còn gọi API 200ms thì virtual thread giúp thay đổi đáng kể vì thread chờ.

### Trả lời mẫu khi phỏng vấn
"Virtual thread giải bài toán chi phí luồng khi chờ I/O, không tăng tính song song CPU. Tôi phân loại tác vụ: CPU-bound thì pool theo core và tối ưu thuật toán; I/O-bound nhiều tác vụ thì virtual thread hoặc pool lớn tùy hệ thống. Trước khi đổi, tôi đo CPU, thời gian chờ, p99 và dùng benchmark; cũng lưu ý virtual thread không thay thế bảo vệ trạng thái chung và vẫn có thể gặp pinning ở một số khóa/native frame tùy phiên bản JDK. Với 8 core và công việc CPU thuần, kỳ vọng hợp lý là không tăng throughput."

> Senior tip: Đừng dùng virtual thread như "thêm CPU". Hãy đo thời gian chờ so với tính; nếu chờ chiếm ưu thế, virtual thread là câu chọn; nếu không, tối ưu thuật toán/pool. Pinning là chủ đề riêng và cần kiểm chứng theo JDK.`
},
{
  id: 'qz-concurrency-074', topic: 'concurrency', level: 'lead',
  q: `~~~java
AtomicInteger dem = new AtomicInteger();
int[] soLanGoi = {0};

dem.updateAndGet(v -> { soLanGoi[0]++; return v + 1; });
~~~
Nếu 1000 thread cùng gọi một lần, phát biểu nào đúng?`,
  options: [
    'Hàm mapping luôn được gọi đúng một lần cho mỗi thread, vì {{AtomicInteger}} đảm bảo',
    '{{updateAndGet}} không an toàn, có thể mất update',
    'Hàm mapping có thể bị gọi nhiều lần cho cùng một lần cập nhật (nhờ retry CAS), nên phải thuần, không side effect; kết quả cuối tăng đúng 1000, nhưng soLanGoi[0] có thể lớn hơn 1000',
    '{{updateAndGet}} chỉ dùng cho {{long}}, không dùng cho {{int}}'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- {{AtomicInteger.updateAndGet}} đọc giá trị, tính mới, rồi dùng {{compareAndSet}} để ghi nếu giá trị chưa đổi. Nếu thread khác đã đổi, CAS thất bại và **lặp lại** với giá trị mới, nên hàm mapping có thể chạy nhiều lần cho một lần "cập nhật" cảm giác.
- Vì vậy hàm mapping phải **thuần** (không side effect, không ghi file/DB, không tăng biến ngoài). Kết quả giá trị vẫn đúng (tăng đúng 1000), nhưng đếm bên trong hàm có thể > 1000.
- Nguyên tắc: side effect phải nằm ngoài cập nhật nguyên tử, hoặc dùng cấu trúc phù hợp (ví dụ một khoá nếu side effect phải nguyên tử cùng cập nhật), hoặc tách hai việc: cập nhật {{AtomicInteger}} và ghi log/đếm riêng.

### Vì sao các phương án còn lại sai
- **B sai**: CAS retry có thể gọi lại; tài liệu của {{updateAndGet}} cảnh báo hàm có thể được áp dụng nhiều lần.
- **C sai**: CAS tránh lost update; kết quả giá trị không mất.
- **D sai**: {{AtomicInteger}} có {{updateAndGet}}; {{long}} dùng {{AtomicLong}}.

### Mã minh hoạ
~~~java
AtomicInteger dem = new AtomicInteger();
int[] goi = {0};
dem.updateAndGet(v -> { goi[0]++; return v + 1; }); // goi[0] có thể > 1
// đúng: chỉ cập nhật giá trị, side effect sau khi đã biết kết quả
int moi = dem.incrementAndGet();
System.out.println(moi);
~~~

### Ví dụ đời thực
Một đếm số lần thử lại dùng mapping ghi log; log xuất hiện nhiều hơn số lần thử thực tế, khiến tài chính/đối soát sai. Sửa: mapping chỉ tính giá trị, log sau khi {{get}} kết quả (chấp nhận có thể lệch vài lần) hoặc dùng khoá nếu cần nguyên tử tuyệt đối.

### Trả lời mẫu khi phỏng vấn
"{{updateAndGet}} dựa trên CAS và có thể gọi hàm nhiều lần, nên hàm phải thuần. Kết quả giá trị vẫn chính xác, nhưng side effect bên trong có thể lặp. Tôi tách side effect khỏi cập nhật: cập nhật {{Atomic*}}, sau đó log/đếm; nếu side effect phải nguyên tử cùng cập nhật thì dùng khoá hoặc thiết kế lại. Đây là điểm hay bị hỏi khi bàn về hiệu năng và tính đúng."

> Senior tip: Atomic là nguyên tử cho **một thao tác**, không phải nguyên tử cho "đọc-sửa-ghi kèm side effect". Hãy phân biệt giá trị, side effect và đơn vị nguyên tử.`
},
{
  id: 'qz-concurrency-075', topic: 'concurrency', level: 'senior', multi: true,
  q: `~~~java
ExecutorService pool = Executors.newFixedThreadPool(4);
pool.submit(() -> lamPortCuuLong());
pool.shutdown();
pool.shutdownNow();
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'Sau {{shutdown()}}, {{submit}} mới bị từ chối ({{RejectedExecutionException}}); task đang chạy và trong hàng đợi vẫn tiếp tục',
    '{{shutdownNow()}} cố gắng interrupt các worker và trả danh sách task chưa bắt đầu; worker có thể không phản hồi interrupt nếu không kiểm tra/huỷ được',
    '{{shutdown()}} chờ tất cả task xong trước khi trả về',
    '{{awaitTermination()}} sau {{shutdown()}} trả về true ngay lập tức vì pool đã shutdown'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: A và B.**

### Vì sao đúng
- {{shutdown()}} chuyển pool sang trạng thái "không nhận task mới"; task đang chạy và trong hàng đợi vẫn chạy. Nó không chặn luồng gọi và không huỷ task.
- {{shutdownNow()}} cũng không nhận task mới, cố gắng interrupt worker, và trả danh sách task chưa bắt đầu (bỏ qua chúng). Interrupt chỉ là yêu cầu; tác vụ không kiểm tra/huỷ được (ví dụ đang chờ I/O không hỗ trợ interrupt, hoặc không quan tâm cờ interrupt) thì có thể vẫn chạy. Vì vậy cần timeout và cơ chế dừng sớm trong tác vụ.
- {{awaitTermination}} chờ pool kết thúc (tất cả task hoàn tất hoặc bị huỷ) tới timeout; trả về true nếu kết thúc trong thời gian chờ, false nếu hết timeout. {{isTerminated}} chỉ đúng khi đã terminate.

### Vì sao các phương án còn lại sai
- **C sai**: {{shutdown}} không chờ; nó chỉ chấp nhận task đang/đang chờ và chặn submit mới.
- **D sai**: {{awaitTermination}} chờ cho đến khi terminate hoặc hết timeout; không true ngay lập tức.

### Mã minh hoạ
~~~java
pool.shutdown();
if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {
    List<Runnable> du = pool.shutdownNow();
    // log du và các task đang chạy
}
~~~

### Ví dụ đời thực
Một service tắt khi deploy: gọi {{shutdown()}}, chờ 30 giây, vẫn còn task I/O chậm nên gọi {{shutdownNow()}} nhưng worker không phản hồi; kết quả có request bị cắt giữa chừng. Sửa: tác vụ kiểm tra interrupt, đặt timeout I/O, idempotent, và log rõ số task bị bỏ; với load balancer, gỡ service khỏi routing trước khi shutdown.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng {{shutdown}} cho graceful, không nhận task mới mà cho việc đang chạy xong; nếu cần dừng gấp, {{shutdownNow}} interrupt và trả task còn lại. Vì interrupt không phải lệnh cưỡng chế, tôi đặt timeout, kiểm tra cờ trong tác vụ và đảm bảo tác vụ idempotent/hoàn tất dữ liệu. Rồi {{awaitTermination}} với timeout để biết pool có sạch không; nếu chưa, log và xử lý. Với app thật, thứ tự là gỡ traffic, đóng sink (DB/kênh), shutdown executor, chờ, rồi thoát."

> Senior tip: Shutdown là cơ chế, không phải nút "tắt máy". Cần quy trình: ngừng nhận request, hoàn tất/hoàn tác, đóng tài nguyên, timeout, log. Interrupt chỉ hiệu quả nếu tác vụ tương tác với nó.`
},
{
  id: 'qz-core-085', topic: 'core', level: 'senior', multi: true,
  q: `Class {{Diem}} (toạ độ) đã override đúng cả {{equals}} lẫn {{hashCode}}. Một đồng nghiệp viết class con {{DiemMau}} thêm thuộc tính màu và override lại {{equals}}:
~~~java
class Diem {
    final int x, y;
    Diem(int x, int y) { this.x = x; this.y = y; }
    @Override public boolean equals(Object o) {
        if (!(o instanceof Diem)) return false;
        Diem d = (Diem) o;
        return x == d.x && y == d.y;
    }
    @Override public int hashCode() { return Objects.hash(x, y); }
}
class DiemMau extends Diem {
    final String mau;
    DiemMau(int x, int y, String mau) { super(x, y); this.mau = mau; }
    @Override public boolean equals(Object o) {
        if (!(o instanceof DiemMau)) return false;
        return super.equals(o) && mau.equals(((DiemMau) o).mau);
    }
}
Diem p = new Diem(1, 2);
DiemMau q = new DiemMau(1, 2, "do");
System.out.println(p.equals(q) + " " + q.equals(p));
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'In ra "true true", vì DiemMau gọi super.equals nên hai chiều so sánh luôn cho cùng kết quả',
    'In ra "true false": hợp đồng equals bị vi phạm tính đối xứng (symmetric) giữa hai class',
    'Không gây lỗi thực tế, vì hai object có cùng hashCode nên HashSet vẫn loại trùng nhất quán',
    'Hệ quả: HashSet thêm p rồi q cho size 2, nhưng đảo thứ tự (thêm q rồi p) thì chỉ cho size 1',
    'Chỉ cần override thêm hashCode trong DiemMau (có tính mau) là equals sẽ đối xứng trở lại'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: "In ra true false" và "HashSet thêm p rồi q cho size 2, thêm q rồi p chỉ cho size 1".**

### Vì sao in ra true false
Đi qua từng lời gọi:
- {{p.equals(q)}} chạy {{Diem.equals}}: {{q instanceof Diem}} là true (DiemMau là class con của Diem), x và y đều bằng nhau → **true**.
- {{q.equals(p)}} chạy {{DiemMau.equals}}: {{p instanceof DiemMau}} là false (p chỉ là Diem) → trả về **false** ngay dòng đầu, chưa kịp gọi {{super.equals}}.

Hợp đồng của {{Object.equals}} gồm 5 điều: phản xạ (reflexive), **đối xứng** (symmetric: {{a.equals(b)}} true khi và chỉ khi {{b.equals(a)}} true), bắc cầu (transitive), nhất quán (consistent) và {{x.equals(null)}} luôn false. Ở đây hai chiều cho hai kết quả khác nhau, nên tính đối xứng bị phá.

### Vì sao HashSet cho size khác nhau
Javadoc của {{HashSet.add(e)}} ghi rõ: chỉ thêm khi set chưa có phần tử e2 nào thoả {{Objects.equals(e, e2)}}, tức là gọi {{equals}} **của phần tử mới thêm**. q kế thừa hashCode của Diem nên có hashCode bằng p, hai object rơi vào cùng bucket, sau đó:
- Thêm p trước, q sau: gọi {{q.equals(p)}} → false → q được thêm → **size 2**.
- Thêm q trước, p sau: gọi {{p.equals(q)}} → true → p bị coi là trùng → **size 1**.

Cùng hai object mà kết quả phụ thuộc vào thứ tự thêm (đã chạy thử trên JDK 17). {{List.contains(o)}} cũng gọi {{o.equals(e)}}, nên {{contains}} trả lời khác nhau tuỳ list nào chứa object nào: đúng loại bug "lúc được lúc không" rất khó tái hiện.

### Vì sao các phương án còn lại sai
- **"true true"**: sai, {{DiemMau.equals}} dừng ở điều kiện {{instanceof DiemMau}} trước khi gọi {{super.equals}}.
- **"Cùng hashCode nên HashSet nhất quán"**: sai, hashCode chỉ chọn bucket; quyết định trùng hay không là {{equals}}, mà equals ở đây cho hai chiều khác nhau.
- **"Override thêm hashCode trong DiemMau"**: sai, hashCode không ảnh hưởng tới kết quả của {{equals}}. Nếu hashCode tính cả màu thì p và q chỉ rơi vào bucket khác nhau; bản thân equals vẫn không đối xứng.

### Sửa thế nào
- **Composition thay vì kế thừa** (Effective Java, Item 10): {{DiemMau}} chứa một field {{Diem}} và field {{mau}}, có method {{asDiem()}} khi cần so toạ độ. Đây là cách sạch nhất.
- So sánh {{getClass() != o.getClass()}} ở cả hai class: đối xứng trở lại, nhưng một DiemMau không bao giờ bằng một Diem cùng toạ độ, và proxy do Hibernate sinh ra (là class con của entity) sẽ không bằng entity thật.
- Đừng "vá" bằng cách cho {{DiemMau.equals}} bỏ qua màu khi gặp Diem thường: đối xứng thì có lại, nhưng phá tính bắc cầu (hai DiemMau khác màu cùng "bằng" một Diem mà lại không bằng nhau).

> Senior tip: class có thể bị kế thừa mà vẫn cần equals theo giá trị thì đánh dấu {{equals}}/{{hashCode}} là {{final}}, hoặc làm cả class {{final}} (record vốn đã final). Lombok sinh thêm method {{canEqual}} cho {{@EqualsAndHashCode}} chính là để giữ tính đối xứng khi có class con.`
},
{
  id: 'qz-core-086', topic: 'core', level: 'senior',
  q: `Một đồng nghiệp khẳng định "so sánh String bằng {{==}} vẫn đúng" và đưa ra đoạn code sau làm bằng chứng:
~~~java
String a = "ab";
final String b = "a";
String c = b + "b";
String d = "a";
String e = d + "b";
System.out.println((a == c) + " " + (a == e));
~~~
Kết quả in ra là gì?`,
  options: [
    'false false',
    'true true',
    'true false',
    'false true'
  ],
  answer: 2,
  explain: `**Đáp án đúng: "true false".**

### Vì sao a == c là true
1. {{b}} là {{final}} và được gán bằng một hằng ({{"a"}}), nên theo JLS nó là **constant variable** (biến hằng).
2. Biểu thức {{b + "b"}} chỉ gồm biến hằng và literal, nên là **constant expression**: javac tính luôn ra {{"ab"}} ngay lúc biên dịch.
3. JLS quy định chuỗi literal và chuỗi tính từ constant expression đều được **intern**, tức dùng chung một object trong string pool. Vì vậy {{c}} và {{a}} trỏ cùng một object.

Kiểm chứng bằng {{javap -c}}: cả {{a}} và {{c}} được nạp bằng cùng một lệnh {{ldc "ab"}}, không có phép nối nào lúc chạy.

### Vì sao a == e là false
1. {{d}} không phải {{final}}, nên {{d + "b"}} không còn là constant expression mà được nối **lúc chạy**. Từ JDK 9 (JEP 280), javac sinh lệnh {{invokedynamic makeConcatWithConstants}}; trước đó là {{StringBuilder.append(...).toString()}}.
2. JLS ghi rõ: kết quả của phép nối không phải hằng là một **object String mới tạo**, không tự intern.
3. {{a}} và {{e}} cùng nội dung nhưng là hai object khác nhau, nên {{==}} (so sánh tham chiếu) trả về false. Trong khi đó {{a.equals(e)}} và {{e.intern() == a}} đều là true.

Chú ý: chỉ {{final}} thôi chưa đủ. Viết {{final String f = d;}} rồi đem {{f + "b"}} so với {{a}} bằng {{==}} vẫn ra false, vì {{d}} không phải hằng nên {{f}} không phải biến hằng.

### Vì sao các phương án còn lại sai
- **"true true"**: sai, phép nối lúc chạy luôn tạo object mới, không bao giờ tự trả về object trong pool.
- **"false false"**: sai, bỏ qua việc javac gộp hằng lúc biên dịch cho {{c}}.
- **"false true"**: đảo ngược đúng hai trường hợp ở trên.

### Bài học production
{{==}} "chạy đúng" trong unit test vì test thường so với hằng literal, nhưng hỏng trên production khi chuỗi đến từ JSON, DB hay header HTTP (luôn là object tạo lúc chạy). Ví dụ {{if (status == "PAID")}} qua hết test nhưng không bao giờ true với status đọc từ request.

> Senior tip: luôn so chuỗi bằng {{equals}}; khi một vế có thể null thì dùng {{"PAID".equals(status)}} hoặc {{Objects.equals(a, b)}}. Bật rule của SpotBugs/Sonar bắt lỗi so sánh String bằng {{==}} trong CI, đừng trông chờ vào code review.`
},
{
  id: 'qz-core-087', topic: 'core', level: 'senior',
  q: `Hàm lấy tồn kho trả về số lượng, hoặc {{null}} khi sản phẩm chưa được đồng bộ. Vì muốn giữ được {{null}}, bạn khai báo biến kiểu {{Integer}}:
~~~java
Map<String, Integer> tonKho = new HashMap<>();
tonKho.put("SP01", 5);
boolean daDongBo = true;
Integer soLuong = daDongBo ? tonKho.get("SP02") : 0;
System.out.println(soLuong);
~~~
Chạy đoạn code trên cho kết quả gì?`,
  options: [
    'In ra null, vì soLuong có kiểu Integer nên giữ được giá trị null',
    'In ra 0, vì khi get trả về null thì toán tử ba ngôi chọn nhánh còn lại',
    'Lỗi biên dịch, vì hai nhánh của toán tử ba ngôi khác kiểu nhau',
    'Ném NullPointerException ngay tại dòng gán, dù soLuong có kiểu Integer'
  ],
  answer: 3,
  explain: `**Đáp án đúng: "Ném NullPointerException ngay tại dòng gán, dù soLuong có kiểu Integer".**

### Vì sao có NPE dù biến đích là Integer
Kiểu của cả biểu thức {{điều_kiện ? x : y}} được xác định **trước**, chỉ dựa vào kiểu của hai nhánh, không quan tâm tới biến bên trái dấu {{=}}:
1. Nhánh thứ hai là {{tonKho.get("SP02")}} kiểu {{Integer}}, nhánh thứ ba là literal {{0}} kiểu {{int}}.
2. Theo JLS 15.25, khi một nhánh có kiểu primitive T và nhánh kia là wrapper của chính T, cả biểu thức có kiểu **T**, ở đây là {{int}}. Nhánh Integer vì thế bị **unbox** bằng {{intValue()}}.
3. Key "SP02" không có nên {{get}} trả về {{null}}; gọi {{intValue()}} trên null → **NullPointerException**.
4. Nếu không lỗi, kết quả {{int}} mới được **box** lại bằng {{Integer.valueOf}} để gán vào {{soLuong}}.

{{javap -c}} cho thấy đúng chuỗi lệnh {{Map.get}} → {{checkcast Integer}} → {{Integer.intValue}} → {{Integer.valueOf}}. Trên JDK 17, thông báo của helpful NPE (JEP 358) nói rõ: {{Cannot invoke "java.lang.Integer.intValue()" because the return value of "java.util.Map.get(Object)" is null}}. Thấy {{intValue()}} trong thông báo lỗi trong khi code không hề gọi nó là dấu hiệu của unboxing ngầm.

### Vì sao các phương án còn lại sai
- **"In ra null"**: sai, kiểu của biến đích không làm đổi kiểu của biểu thức ba ngôi; unboxing xảy ra trước phép gán. Viết bằng if/else thì mới in ra null (đã chạy thử).
- **"In ra 0"**: sai, toán tử ba ngôi chọn nhánh theo điều kiện {{daDongBo}} (đang là true); nó không "dự phòng" khi giá trị là null.
- **"Lỗi biên dịch"**: sai, Integer và int kết hợp được nhờ unboxing; javac không báo lỗi, cũng không cảnh báo.

### Cách sửa
~~~java
Integer soLuong = daDongBo ? tonKho.get("SP02") : Integer.valueOf(0); // hai nhánh cùng Integer: không unbox
Integer soLuong2 = tonKho.getOrDefault("SP02", 0);                    // nếu muốn 0 khi thiếu key
~~~

> Senior tip: bẫy này hay nấp trong code "rút gọn", ví dụ {{return coCache ? cache.get(id) : 0;}} trong method trả về Integer. Khi một nhánh là wrapper và nhánh kia là primitive, hãy đưa cả hai về wrapper, hoặc dùng primitive xuyên suốt và biểu diễn "không có giá trị" bằng {{OptionalInt}}.`
},
{
  id: 'qz-core-088', topic: 'core', level: 'mid',
  q: `Cache trạng thái đơn hàng dùng key {{Long}} (khớp cột BIGINT trong DB), còn mã đơn lấy từ request lại là {{int}}:
~~~java
Map<Long, String> trangThai = new HashMap<>();
trangThai.put(1001L, "DA_GIAO");
int maDon = 1001;
System.out.println(trangThai.get(maDon));
System.out.println(trangThai.containsKey((long) maDon));
~~~
Kết quả in ra là gì?`,
  options: [
    'DA_GIAO, rồi true',
    'null, rồi true',
    'null, rồi false',
    'Lỗi biên dịch, vì int không tự chuyển thành Long'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "null, rồi true".**

### Từng bước của trangThai.get(maDon)
1. Chữ ký là {{V get(Object key)}}: tham số kiểu {{Object}} chứ không phải {{K}} (API giữ nguyên như vậy khi generics ra đời ở Java 5, vì hợp đồng equals cho phép hai object khác class bằng nhau). Vì vậy truyền gì javac cũng nhận; kể cả bật {{-Xlint:all}} cũng không có cảnh báo nào.
2. {{maDon}} là {{int}} nên được autobox thành **Integer** ({{Integer.valueOf(1001)}}). Boxing chỉ đi tới wrapper tương ứng: int thành Integer, không bao giờ int thành Long.
3. HashMap tính hash: {{Integer.hashCode()}} của 1001 là 1001, {{Long.hashCode()}} của 1001L cũng là 1001, nên vẫn tìm đúng bucket đang chứa key 1001L.
4. Trong bucket, HashMap so bằng {{equals}}. {{Integer.equals}} chỉ trả true khi đối số cũng là Integer cùng giá trị, nên {{Integer.valueOf(1001).equals(1001L)}} là **false** → không tìm thấy → in ra **null**.

Dòng thứ hai: {{(long) maDon}} có kiểu {{long}}, được box thành {{Long}}, equals khớp → **true**.

### Vì sao các phương án còn lại sai
- **"DA_GIAO, rồi true"**: sai, Java không tự đổi Integer sang Long khi so key; equals giữa hai kiểu wrapper khác nhau luôn false dù cùng giá trị.
- **"null, rồi false"**: sai, ép {{(long)}} trước khi box tạo ra đúng một {{Long}}, nên tìm thấy.
- **"Lỗi biên dịch"**: sai, vì {{get}} nhận {{Object}}. Lỗi {{int cannot be converted to Long}} chỉ xuất hiện khi gán thẳng {{Long x = maDon;}} hoặc gọi {{trangThai.put(maDon, "...")}}, vì {{put}} đòi đúng kiểu K.

### Cùng họ bẫy
- {{trangThai.remove(maDon)}} cũng im lặng không xoá gì.
- Java Puzzlers: với {{Set<Short> s}}, vòng lặp {{s.add(i); s.remove(i - 1);}} trên biến short {{i}} không bao giờ xoá được gì, vì {{i - 1}} là int, bị box thành Integer. Sau 100 vòng, set vẫn có 100 phần tử.

> Senior tip: bug này hay gặp khi ID đi qua {{Map<String, Object>}}: Jackson mặc định đọc số nhỏ thành Integer, còn JDBC trả cột BIGINT thành Long, rồi {{cache.get(id)}} luôn miss mà không có lỗi nào, chỉ thấy DB bị gọi nhiều bất thường. Thống nhất kiểu ID ({{long}}/{{Long}}) ngay ở ranh giới, và bật inspection "suspicious collection method call" của IntelliJ hoặc Error Prone trong CI.`
},
{
  id: 'qz-core-089', topic: 'core', level: 'senior', multi: true,
  q: `Xét hai method trong cùng một service (Java 17):
~~~java
String docCauHinh() throws IOException {
    try {
        return Files.readString(Path.of("app.conf"));
    } catch (Exception e) {
        System.err.println("Lỗi đọc cấu hình: " + e);
        throw e;                                   // (1)
    }
}

int tinhPhi(int x) {
    try {
        return x * 2;
    } catch (IOException e) {                      // (2)
        return -1;
    }
}
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    '(1) biên dịch được nhờ precise rethrow (Java 7+), vì e là effectively final (không bị gán lại)',
    '(1) lỗi biên dịch, vì kiểu khai báo của e là Exception, rộng hơn throws IOException của method',
    'Thêm dòng {{e = new Exception("bọc lại", e);}} ngay trước throw e thì (1) vẫn biên dịch được',
    '(2) lỗi biên dịch vì try không thể ném IOException; đổi thành catch (Exception e) thì hợp lệ',
    'Caller của docCauHinh() buộc phải catch Exception, vì trong method có khối catch (Exception e)'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: "(1) biên dịch được nhờ precise rethrow" và "(2) lỗi biên dịch vì try không thể ném IOException".**

### (1): precise rethrow từ Java 7
Nhìn qua thì {{throw e}} ném một biến kiểu {{Exception}}, rộng hơn {{throws IOException}}. Nhưng từ Java 7, compiler phân tích kỹ hơn (JLS 11.2.2): nếu tham số của catch là **final hoặc effectively final** (không bị gán lại), thì {{throw e}} chỉ có thể ném những checked exception thoả cả hai điều kiện:
1. thân try **thực sự ném được**, và
2. khối catch đó bắt được.

Thân try chỉ gọi {{Files.readString}}, vốn khai báo {{throws IOException}}. Vậy {{throw e}} chỉ ném IOException (hoặc unchecked exception), khớp với {{throws IOException}} → biên dịch được. Chạy thử trên JDK 17 với file không tồn tại: caller bắt được {{NoSuchFileException}} (lớp con của IOException) bằng {{catch (IOException e)}}.

### (2): catch một checked exception "không thể xảy ra"
JLS 11.2.3: catch một **checked** exception mà thân try không thể ném ra (cả lớp đó lẫn lớp con hay lớp cha của nó) là lỗi biên dịch. javac báo: {{exception IOException is never thrown in body of corresponding try statement}}. Luật này chừa ra {{Exception}} và {{Throwable}}: hai lớp này bao cả unchecked exception, thứ có thể xảy ra ở bất kỳ dòng nào, nên {{catch (Exception e)}} luôn hợp lệ.

### Vì sao các phương án còn lại sai
- **"(1) lỗi vì kiểu khai báo của e là Exception"**: đúng với Java 6, sai từ Java 7 nhờ precise rethrow.
- **"Thêm e = new Exception(...) vẫn biên dịch được"**: sai, gán lại làm e hết effectively final, compiler quay về dùng kiểu khai báo Exception và báo {{unreported exception Exception; must be caught or declared to be thrown}}.
- **"Caller buộc phải catch Exception"**: sai, hợp đồng với caller là mệnh đề {{throws IOException}} của method, không phải những gì bên trong method bắt.

> Senior tip: precise rethrow cho phép "log rồi ném lại" mà không phải nới {{throws}} thành {{Exception}}. Nhưng log rồi ném lại làm một lỗi xuất hiện 2–3 lần trong log ở các tầng khác nhau. Quy ước tốt hơn: **hoặc** xử lý và log, **hoặc** bọc thêm ngữ cảnh rồi ném (ví dụ bắt {{IOException e}} rồi {{throw new UncheckedIOException("Không đọc được app.conf", e)}}) để tầng ngoài cùng log đúng một lần.`
},
{
  id: 'qz-core-090', topic: 'core', level: 'senior', multi: true,
  q: `Một job đọc file snapshot mỗi 5 giây để khôi phục trạng thái:
~~~java
Object docSnapshot(String duongDan) throws Exception {
    try (ObjectInputStream in = new ObjectInputStream(new FileInputStream(duongDan))) {
        return in.readObject();
    }
}
~~~
Một hôm file bị ghi dở nên header hỏng: lần chạy nào constructor {{ObjectInputStream}} cũng ném {{StreamCorruptedException}}. Vài giờ sau, server bắt đầu báo {{Too many open files}}. Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'TWR đóng mọi object được new bên trong ngoặc tròn, nên FileInputStream vẫn được đóng; lỗi nằm ở chỗ khác',
    'FileInputStream không được đóng: TWR chỉ quản lý biến resource đã khai báo, mà in chưa từng được gán',
    'Sửa: khai báo FileInputStream thành resource riêng trong cùng câu try, rồi mới bọc nó bằng ObjectInputStream',
    'Sửa bằng cách thêm khối finally gọi {{in.close()}}, vì finally luôn chạy kể cả khi constructor ném lỗi',
    'JVM tự đóng FileInputStream ngay khi constructor ObjectInputStream ném lỗi, vì không còn ai tham chiếu tới nó'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: "FileInputStream không được đóng" và "khai báo FileInputStream thành resource riêng".**

### Try-with-resources đóng cái gì
TWR chỉ quản lý **biến resource khai báo trong ngoặc** (ở đây là {{in}}), và chỉ đóng biến nào đã khởi tạo **xong**. Theo thứ tự chạy:
1. {{new FileInputStream(duongDan)}} mở file và chiếm một file descriptor (fd). Object này chỉ là **đối số** của constructor, không phải resource của TWR.
2. Constructor {{ObjectInputStream}} đọc ngay header của stream (hàm {{readStreamHeader()}}); header sai → ném {{StreamCorruptedException}}.
3. Biến {{in}} chưa bao giờ được gán nên TWR không có gì để đóng. Exception bay ra ngoài, còn FileInputStream vẫn mở và không còn ai giữ tham chiếu.

Trên JDK 17, fd đó chỉ được trả lại khi GC thu dọn object (FileInputStream đăng ký một {{Cleaner}} để đóng fd), thời điểm không xác định. Job chạy mỗi 5 giây rò khoảng 720 fd mỗi giờ; heap lớn và ít rác thì GC có thể chưa chạy, nên sau vài giờ tiến trình chạm giới hạn số fd → {{Too many open files}}, kéo theo cả socket mới cũng không mở được. Giới hạn đó là **hard limit** số file mở của tiến trình ({{ulimit -Hn}}), không phải soft limit ({{ulimit -n}}, hay gặp là 1024): trên Linux, HotSpot mặc định nâng soft limit lên bằng hard limit ngay lúc khởi động (cờ {{-XX:+MaxFDLimit}}, bật sẵn). Ví dụ hard limit là 4096 thì chỉ khoảng 5 giờ là cạn.

### Cách sửa
~~~java
try (FileInputStream f = new FileInputStream(duongDan);
     ObjectInputStream in = new ObjectInputStream(f)) {   // constructor ném lỗi thì f vẫn được đóng
    return in.readObject();
}
~~~
Các resource được khởi tạo từ trái sang phải; nếu resource thứ hai khởi tạo lỗi, mọi resource **đã khởi tạo xong** trước nó (ở đây là {{f}}) đều được đóng. Đã chạy thử trên JDK 17 với một FileInputStream có log trong {{close()}}: bản gốc không bao giờ gọi close, bản sửa thì có.

### Vì sao các phương án còn lại sai
- **"TWR đóng mọi object new trong ngoặc"**: sai, TWR không biết tới object lồng bên trong làm đối số; nó chỉ gọi {{close()}} trên biến resource.
- **"Thêm finally gọi in.close()"**: sai, biến {{in}} không nằm trong scope của catch/finally (lỗi biên dịch); kể cả khai báo nó bên ngoài try thì lúc đó nó vẫn là null.
- **"JVM tự đóng khi không còn tham chiếu"**: sai, Java không đóng tài nguyên theo kiểu đếm tham chiếu; mất tham chiếu chỉ có nghĩa là đủ điều kiện để GC dọn **về sau**.

> Senior tip: wrapper nào mà **constructor có I/O** ({{ObjectInputStream}} đọc header, {{GZIPInputStream}} đọc header GZIP) thì luôn tách stream gốc thành resource riêng. Theo dõi số fd bằng metric {{process.files.open}} và {{process.files.max}} của Micrometer (Spring Boot Actuator), cảnh báo khi vượt 80% để bắt rò rỉ trước khi server sập.`
},
{
  id: 'qz-core-091', topic: 'core', level: 'lead',
  q: `Type erasure làm {{List<String>}} và {{List<Integer>}} chỉ còn là {{List}} lúc chạy. Vậy mà {{TypeReference}} của Jackson hay {{ParameterizedTypeReference}} của Spring vẫn lấy được kiểu đầy đủ nhờ một mẹo như sau:
~~~java
abstract class KieuDuLieu<T> {
    final Type kieu;
    protected KieuDuLieu() {
        Type cha = getClass().getGenericSuperclass();
        kieu = ((ParameterizedType) cha).getActualTypeArguments()[0];
    }
}

KieuDuLieu<List<String>> k = new KieuDuLieu<List<String>>() {};
System.out.println(k.kieu);
~~~
Kết quả in ra là gì?`,
  options: [
    'java.util.List<java.lang.String>',
    'class java.lang.Object',
    'interface java.util.List',
    'Ném ClassCastException trong constructor'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "java.util.List<java.lang.String>".**

### Erasure xoá gì và giữ gì
Erasure xoá tham số kiểu khỏi **object lúc chạy** và khỏi các lệnh bytecode: {{new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass()}} là true, và một object ArrayList không hề biết mình chứa String. Nhưng thông tin generic trong **khai báo** (lớp cha, interface, kiểu field, chữ ký method) vẫn được ghi vào class file, trong attribute {{Signature}}, để reflection và việc biên dịch tách rời dùng được.

### Từng bước của đoạn code
1. Cặp ngoặc nhọn rỗng ở cuối biểu thức tạo ra một **lớp vô danh** (tên dạng {{Main$1}} nếu code nằm trong class Main) khai báo {{extends KieuDuLieu<List<String>>}}. {{javap -v}} cho thấy class file của nó có {{Signature: LKieuDuLieu<Ljava/util/List<Ljava/lang/String;>;>;}}.
2. Trong constructor, {{getClass()}} trả về class **thật lúc chạy** của object, tức lớp vô danh đó, chứ không phải {{KieuDuLieu}}.
3. {{getGenericSuperclass()}} đọc attribute Signature và trả về một {{ParameterizedType}} biểu diễn {{KieuDuLieu<List<String>>}}.
4. {{getActualTypeArguments()[0]}} là {{List<String>}} (cũng là một ParameterizedType); {{toString()}} của nó in ra {{java.util.List<java.lang.String>}}. Đã chạy thử trên JDK 17.

Kỹ thuật này gọi là **super type token**. Đó là lý do API của Jackson và Spring bắt viết thêm cặp ngoặc nhọn:
~~~java
List<UserDto> ds = mapper.readValue(json, new TypeReference<List<UserDto>>() {});
ResponseEntity<List<UserDto>> res = restTemplate.exchange(url, HttpMethod.GET, null,
        new ParameterizedTypeReference<List<UserDto>>() {});
~~~

### Vì sao các phương án còn lại sai
- **"class java.lang.Object"**: đó là erasure của {{T}} **bên trong** thân class (ví dụ một field kiểu T), còn ở đây ta đọc khai báo lớp cha của lớp vô danh, nơi kiểu cụ thể được ghi lại.
- **"interface java.util.List"**: đó là chuỗi in ra của {{List.class}} (raw type); muốn có nó phải gọi thêm {{getRawType()}}.
- **"ClassCastException"**: chỉ xảy ra khi **không** có lớp con generic, ví dụ class không abstract và được tạo bằng new mà thiếu cặp ngoặc nhọn. Khi đó {{getGenericSuperclass()}} trả về {{Object.class}} (một Class, không phải ParameterizedType) nên phép ép kiểu thất bại.

### Lỗi production kinh điển
{{mapper.readValue(json, List.class)}} vẫn chạy, nhưng mỗi phần tử là một {{LinkedHashMap}}. Phải tới lúc lấy phần tử ra dùng như {{UserDto}} mới nổ {{ClassCastException: class java.util.LinkedHashMap cannot be cast to class UserDto}}, cách rất xa chỗ đọc JSON.

> Senior tip: đừng tạo {{TypeReference}} bên trong một method generic kiểu {{<T> List<T> doc(String json)}} rồi dùng chính T: lớp vô danh khi đó chỉ ghi lại **biến kiểu** T chứ không phải kiểu cụ thể, Jackson coi T như Object và lại trả về LinkedHashMap. Hãy để caller truyền vào {{TypeReference}}, {{Class<T>}} hoặc {{JavaType}}.`
},
{
  id: 'qz-core-092', topic: 'core', level: 'lead',
  q: `{{TaiKhoan}} implements {{Comparable<TaiKhoan>}} (so sánh theo số dư); {{TaiKhoanVip extends TaiKhoan}} và không override {{compareTo}}. Bạn viết hai phiên bản hàm tìm phần tử lớn nhất:
~~~java
static <T extends Comparable<T>> T lonNhat1(List<T> ds) { ... }
static <T extends Comparable<? super T>> T lonNhat2(List<? extends T> ds) { ... }

List<TaiKhoanVip> vip = List.of(new TaiKhoanVip(500), new TaiKhoanVip(900));
TaiKhoanVip a = lonNhat1(vip);   // (1)
TaiKhoanVip b = lonNhat2(vip);   // (2)
~~~
Hai dòng (1) và (2) biên dịch thế nào?`,
  options: [
    'Cả (1) và (2) đều biên dịch được',
    '(1) biên dịch được, (2) lỗi biên dịch',
    'Cả (1) và (2) đều lỗi biên dịch',
    '(1) lỗi biên dịch, (2) biên dịch được'
  ],
  answer: 3,
  explain: `**Đáp án đúng: "(1) lỗi biên dịch, (2) biên dịch được".**

### Vì sao (1) lỗi
1. Generic là **bất biến** (invariant): {{List<T>}} chỉ khớp {{List<TaiKhoanVip>}} khi T đúng bằng {{TaiKhoanVip}}.
2. Ràng buộc {{T extends Comparable<T>}} khi đó đòi {{TaiKhoanVip}} phải là {{Comparable<TaiKhoanVip>}}.
3. Nhưng TaiKhoanVip chỉ thừa kế {{Comparable<TaiKhoan>}}, mà {{Comparable<TaiKhoan>}} **không phải** {{Comparable<TaiKhoanVip>}} (lại do tính bất biến). javac báo: {{inference variable T has incompatible equality constraints TaiKhoan,TaiKhoanVip}}.

### Vì sao (2) được: PECS
- {{Comparable}} là **consumer** của T: {{compareTo(T o)}} nhận T làm đầu vào. Thứ gì so sánh được với TaiKhoan thì cũng so sánh được với TaiKhoanVip, nên {{Comparable<? super T>}} là đủ. T = TaiKhoanVip thoả ràng buộc vì {{Comparable<TaiKhoan>}} khớp {{Comparable<? super TaiKhoanVip>}}.
- List chỉ được **đọc** (producer) nên dùng {{? extends T}}.
- Kết quả trả về đúng kiểu {{TaiKhoanVip}}; chạy thử trên JDK 17 in ra số dư 900.

Đây chính là chữ ký trong JDK: {{Collections.max}} là {{<T extends Object & Comparable<? super T>> T max(Collection<? extends T> coll)}}, còn {{Collections.sort}} là {{<T extends Comparable<? super T>> void sort(List<T> list)}}. Phần {{Object &}} giữ cho erasure của kiểu trả về là Object, tương thích nhị phân với bản trước Java 5.

### Vì sao các phương án còn lại sai
- **"Cả hai đều biên dịch được"**: sai, (1) vướng ràng buộc như trên.
- **"(1) được, (2) lỗi"**: đảo ngược; chính wildcard {{? super T}} làm (2) linh hoạt hơn.
- **"Cả hai đều lỗi"**: sai, (2) biên dịch và chạy được.

> Senior tip: ví dụ thật trong JDK là {{LocalDate}}: nó implements {{ChronoLocalDate}}, vốn là {{Comparable<ChronoLocalDate>}} chứ không phải {{Comparable<LocalDate>}}. Vì vậy một hàm tự viết {{<T extends Comparable<T>> T max(List<T> ds)}} **không** nhận {{List<LocalDate>}} (đã thử: lỗi biên dịch), còn {{Collections.max}} thì nhận. Khi viết utility generic, cứ theo mẫu của JDK: {{Comparable<? super T>}} và {{Comparator<? super T>}}.`
},
{
  id: 'qz-core-093', topic: 'core', level: 'senior',
  q: `Thư viện dùng chung {{common-config.jar}} có class:
~~~java
public class CauHinh {
    public static final int SO_LAN_THU = 3;
}
~~~
Service thanh toán đọc {{CauHinh.SO_LAN_THU}} để quyết định số lần retry. Hai jar được triển khai riêng (classpath gồm {{thanh-toan.jar}} và {{lib/common-config.jar}}). Team platform đổi giá trị thành 5, build lại và thay {{common-config.jar}} trên server, nhưng **không build lại** {{thanh-toan.jar}}. Sau khi khởi động lại, service dùng giá trị nào?`,
  options: [
    '3, vì javac đã chép sẵn hằng số vào bytecode của service',
    '5, vì JVM luôn đọc giá trị static field từ class CauHinh lúc chạy',
    'Ném IncompatibleClassChangeError, vì class CauHinh đã thay đổi',
    '0, vì class CauHinh chưa được khởi tạo khi service đọc field'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "3, vì javac đã chép sẵn hằng số vào bytecode của service".**

### Hằng compile-time được "dán" vào nơi dùng
1. {{SO_LAN_THU}} là {{static final}}, kiểu primitive, khởi tạo bằng biểu thức hằng, nên theo JLS là **constant variable**.
2. Khi biên dịch service, javac không sinh lệnh {{getstatic CauHinh.SO_LAN_THU}} mà chép thẳng giá trị 3 vào bytecode của service (JLS 13.1). Xem bằng {{javap -c}}: vòng lặp retry chỉ còn {{iconst_3}}, còn {{"Số lần thử: " + CauHinh.SO_LAN_THU}} bị gộp thành một chuỗi hằng duy nhất.
3. Thay jar thư viện không đụng tới bytecode đã biên dịch của service, nên service vẫn dùng 3. JLS 13.4.9 nói rõ: đổi giá trị của một constant field thì **phải biên dịch lại mọi nơi dùng nó**.

Đã chạy thử trên JDK 17: biên dịch cả hai, đổi 3 thành 5, chỉ biên dịch lại CauHinh → service vẫn dùng 3.

### Field nào thì được đọc lúc chạy
Field không phải constant variable được đọc qua {{getstatic}} (hoặc gọi method) lúc chạy, nên thấy ngay giá trị 5:
~~~java
public static final Integer SO_LAN_THU_HOP = 5;                    // Integer không phải primitive/String
public static final int SO_LAN_THU_TINH = Integer.parseInt("5");   // không phải biểu thức hằng
public static int soLanThu() { return 5; }                         // đọc qua method
~~~
Thêm một hệ quả: đọc constant variable **không kích hoạt khởi tạo** class CauHinh (khối static của nó không chạy), vì JVM không hề chạm tới class đó.

### Vì sao các phương án còn lại sai
- **"5, vì JVM luôn đọc lúc chạy"**: chỉ đúng với field không phải hằng compile-time như ba ví dụ trên.
- **"IncompatibleClassChangeError"**: lỗi này xảy ra khi thay đổi **cấu trúc** không tương thích (field từ static thành instance, class thành interface…), đổi giá trị thì không.
- **"0, vì chưa khởi tạo"**: service hoàn toàn không đọc field từ CauHinh lúc chạy, nên không có giá trị mặc định 0 nào xuất hiện.

> Senior tip: đừng đặt giá trị **có thể thay đổi** (timeout, số lần retry, version) thành hằng {{public static final}} trong thư viện dùng chung; hãy để trong cấu hình ({{@ConfigurationProperties}}) hoặc cung cấp qua method. Cảnh giác cả chiều ngược lại: thư viện có {{public static final String VERSION = "1.2.3"}} thì mọi client biên dịch với bản cũ sẽ báo sai version cho tới khi được build lại.`
},
{
  id: 'qz-core-094', topic: 'core', level: 'mid',
  q: `Đội bạn dùng {{record}} làm DTO "bất biến" cho đơn hàng:
~~~java
record DonHang(String ma, List<String> sanPham) { }

List<String> gio = new ArrayList<>(List.of("bút"));
DonHang dh = new DonHang("DH01", gio);
gio.add("vở");
System.out.println(dh.sanPham());
~~~
Kết quả in ra là gì?`,
  options: [
    '[bút], vì record tự sao chép sâu các component khi khởi tạo',
    '[bút, vở], vì record chỉ giữ bản sao của tham chiếu',
    'Ném UnsupportedOperationException tại dòng gio.add("vở")',
    'Lỗi biên dịch, vì component của record phải là kiểu bất biến'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "[bút, vở]".**

### Từng bước
1. Java luôn truyền tham số **theo giá trị**. Với object, "giá trị" được chép là **tham chiếu**. Khi gọi {{new DonHang("DH01", gio)}}, constructor nhận một bản sao của tham chiếu {{gio}}, cùng trỏ tới một ArrayList trên heap.
2. Canonical constructor do compiler sinh chỉ gán {{this.sanPham = sanPham}}, không sao chép list.
3. {{gio.add("vở")}} sửa chính object list đó, nên {{dh.sanPham()}} nhìn thấy {{[bút, vở]}}.

Javadoc gọi record là **shallowly immutable** (bất biến nông): field là {{private final}} nên không gán lại được, nhưng object mà field trỏ tới vẫn sửa được. Accessor cũng trả về đúng tham chiếu đó, nên {{dh.sanPham().add("tẩy")}} cũng chạy và sửa luôn "DTO bất biến" (đã chạy thử trên JDK 17).

### Hệ quả với equals/hashCode
equals/hashCode của record tính từ các component, kể cả nội dung list. Nếu đã {{add(dh)}} vào một HashSet rồi list bị sửa, hashCode đổi và {{set.contains(dh)}} trả về **false**: object bị "lạc" trong bucket cũ.

### Cách sửa: sao chép phòng vệ trong compact constructor
~~~java
record DonHang(String ma, List<String> sanPham) {
    DonHang {
        sanPham = List.copyOf(sanPham);   // bản sao không sửa được; caller sửa gio cũng không ảnh hưởng
    }
}
~~~
Sau khi sửa: in ra {{[bút]}}, và {{dh.sanPham().add(...)}} ném {{UnsupportedOperationException}}. Lưu ý {{List.copyOf}} ném NPE nếu list hoặc một phần tử là null, nên xử lý null theo nghiệp vụ trước khi sao chép.

### Vì sao các phương án còn lại sai
- **"[bút], vì record sao chép sâu"**: sai, compiler không sinh code sao chép nào; muốn có thì phải tự viết như trên.
- **"UnsupportedOperationException"**: sai, {{gio}} là ArrayList nên add bình thường. Exception này chỉ xuất hiện khi list là bản không sửa được (ví dụ {{List.of}}, {{List.copyOf}}).
- **"Lỗi biên dịch"**: sai, component của record có thể là bất kỳ kiểu nào; compiler không kiểm tra tính bất biến sâu.

> Senior tip: component kiểu **mảng** còn bẫy hơn: equals của record so mảng bằng tham chiếu (như {{Objects.equals}}), nên hai record cùng nội dung {{byte[]}} vẫn khác nhau. Với value object, hãy sao chép phòng vệ cả lúc nhận vào lẫn lúc trả ra, hoặc chỉ dùng kiểu bất biến ({{String}}, {{List.copyOf}}, {{BigDecimal}}).`
},
{
  id: 'qz-core-095', topic: 'core', level: 'senior',
  q: `~~~java
class Cha {
    static { System.out.println("static Cha"); }
    { System.out.println("instance Cha"); }
    Cha() { System.out.println("ctor Cha"); }
}
class Con extends Cha {
    static { System.out.println("static Con"); }
    { System.out.println("instance Con"); }
    Con() { System.out.println("ctor Con"); }
}
new Con();
~~~
Khi chạy {{new Con()}} lần đầu, thứ tự in ra là gì?`,
  options: [
    'static Cha, static Con, instance Cha, ctor Cha, instance Con, ctor Con',
    'static Con, static Cha, instance Con, ctor Con, instance Cha, ctor Cha',
    'instance Cha, ctor Cha, instance Con, ctor Con, static Cha, static Con',
    'static Cha, instance Cha, ctor Cha, static Con, instance Con, ctor Con'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Lần đầu class được tải, các khối static chạy theo thứ tự từ cha xuống con: static Cha rồi static Con.
- Khi tạo object {{new Con()}}, constructor của con ngầm gọi {{super()}} (constructor của cha) trước. Vì vậy thứ tự instance của cha chạy trước constructor của cha, rồi mới đến instance của con và constructor của con.
- Tổng thứ tự: static Cha → static Con → instance Cha → ctor Cha → instance Con → ctor Con.

### Vì sao các phương án còn lại sai
- **B sai**: static của cha luôn chạy trước static của con.
- **C sai**: static block chạy khi tải class, trước khi tạo bất kỳ object nào.
- **D sai**: static Con chạy trước khi tạo object, không xen giữa instance Cha và ctor Cha.

> Senior tip: Hiểu rõ thứ tự khởi tạo giúp tránh bug khi field instance phụ thuộc vào side effect của constructor cha (ví dụ field được gán trong constructor cha nhưng instance block con dùng sớm). Với Spring bean, @PostConstruct chạy sau constructor, nên không nên để logic phức tạp trong constructor.`
},
{
  id: 'qz-core-096', topic: 'core', level: 'senior',
  q: `~~~java
interface A { default void m() { System.out.println("A"); } }
interface B { default void m() { System.out.println("B"); } }
class C implements A, B {
}
~~~
Đoạn code trên biên dịch được không, và nếu không thì phải làm gì?`,
  options: [
    'Biên dịch bình thường, in "A" vì A đứng trước',
    'Biên dịch bình thường, in "B" vì B đứng sau',
    'Lỗi biên dịch: class C phải override method m() để giải quyết diamond conflict',
    'Lỗi runtime khi gọi m()'
  ],
  answer: 2,
  explain: `**Đáp án đúng: C.**

### Vì sao đúng
- Java không cho phép một class kế thừa hai implementation mặc định cùng tên từ hai interface mà không có quy tắc ưu tiên. Compiler báo lỗi "class C inherits unrelated defaults for m() from types A and B".
- Để biên dịch, class C phải override m() và có thể gọi implementation của interface nào bằng {{A.super.m()}} hoặc {{B.super.m()}}.

### Vì sao các phương án còn lại sai
- **A, B sai**: Java không chọn tự động theo thứ tự khai báo interface; nếu chỉ có một default thì mới chọn mặc định.
- **D sai**: Lỗi xảy ra tại thời điểm biên dịch, không phải runtime.

> Senior tip: Khi thiết kế interface có default method, đặt tên rõ ràng và tránh trùng tên giữa các interface cùng được implement. Nếu gặp conflict, override trong class và dùng {{InterfaceName.super.method()}} để chọn implementation mong muốn.`
},
{
  id: 'qz-core-097', topic: 'core', level: 'mid',
  q: `~~~java
String s1 = "hello";
String s2 = "hello";
String s3 = new String("hello");
System.out.println(s1 == s2);
System.out.println(s1 == s3);
System.out.println(s1.equals(s3));
~~~
In ra gì theo thứ tự?`,
  options: [
    'true, false, true',
    'true, true, true',
    'false, false, true',
    'true, false, false'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- {{s1 == s2}}: cả hai là chuỗi hằng, Java đặt chúng vào string pool và tái sử dụng cùng một đối tượng → true.
- {{s1 == s3}}: {{new String("hello")}} tạo đối tượng mới trên heap, ngoài pool → false.
- {{s1.equals(s3)}}: so sánh nội dung ký tự → true.

### Vì sao các phương án còn lại sai
- **B sai**: {{s1 == s3}} là false vì s3 là object heap mới.
- **C sai**: {{s1 == s2}} là true nhờ string pool.
- **D sai**: {{equals}} so sánh nội dung, nên true.

> Senior tip: Luôn dùng {{equals()}} để so sánh nội dung chuỗi. Dùng {{==}} chỉ khi chắc chắn cả hai đều là bản trong pool (chuỗi hằng hoặc sau {{intern()}}).`
},
{
  id: 'qz-core-098', topic: 'core', level: 'senior', multi: true,
  q: 'Về try-with-resources với suppressed exception, phát biểu nào đúng? (Chọn 2)',
  options: [
    'Nếu thân try và close() đều ném exception, exception chính là exception từ thân try, còn lỗi từ close() được gán vào getSuppressed()',
    'close() luôn chạy trước khi thân try bắt đầu',
    'Nếu chỉ close() ném exception, exception đó trở thành exception chính được ném ra',
    'Suppressed exception chỉ tồn tại trong Java 8 trở lên'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- **A**: Khi thân try ném exception và close() cũng ném exception, Java giữ exception từ thân try làm exception chính, còn exception từ close() được thêm vào danh sách suppressed ({{getSuppressed()}}). Không bị mất vết lỗi đóng resource.
- **C**: Nếu thân try chạy thành công nhưng close() ném exception, thì exception từ close() chính là exception được ném ra.

### Vì sao các phương án còn lại sai
- **B sai**: close() chạy sau khi thân try kết thúc (bình thường hoặc có lỗi), không phải trước.
- **D sai**: Suppressed exception có từ Java 7 (khi try-with-resources ra đời), không phải Java 8.

> Senior tip: try-with-resources giúp không làm mất vết lỗi khi close() cũng thất bại. Luôn kiểm tra {{getSuppressed()}} khi debug lỗi đóng resource (ví dụ connection không trả về pool HikariCP).`
},
{
  id: 'qz-core-099', topic: 'core', level: 'senior',
  q: `~~~java
public static <T> T firstOrNull(List<T> list) {
    return list.isEmpty() ? null : list.get(0);
}
~~~
Vấn đề kiểu dữ liệu của method trên là gì, và cách xử lý đúng là gì?`,
  options: [
    'Không có vấn đề gì, method chạy đúng cho mọi kiểu',
    'Method không thể trả về null vì T chưa được khai báo nullable; nên khai báo T extends Object và dùng @Nullable, hoặc dùng Optional<T>',
    'Lỗi biên dịch vì T không thể là primitive',
    'Method chỉ chạy được với List<String>'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- Type erasure xóa thông tin kiểu T sau khi biên dịch, nên compiler không biết T có cho phép null hay không. Method trả về T nhưng có thể trả về null, vi phạm an toàn kiểu (null safety) và dễ gây NullPointerException ở caller.
- Cách xử lý: khai báo rõ ràng {{T extends Object}} và dùng annotation {{@Nullable}}/{{@NonNull}} (JSR-305), hoặc trả về {{Optional<T>}} để caller buộc phải xử lý trường hợp rỗng.

### Vì sao các phương án còn lại sai
- **A sai**: Method chạy được nhưng không an toàn kiểu; caller có thể NPE.
- **C sai**: T luôn là kiểu tham chiếu (object), không phải primitive, nhưng đó không phải vấn đề chính.
- **D sai**: Method generic chạy với mọi kiểu T, không chỉ String.

> Senior tip: Trong codebase lớn, dùng Optional<T> hoặc annotation null-safety để làm rõ contract. Tránh trả về null từ method generic nếu không cần thiết; nếu cần, document rõ ràng và để caller kiểm tra.`
},
{
  id: 'qz-core-100', topic: 'core', level: 'mid',
  q: `~~~java
class Demo {
    final int x;
    Demo() { this(5); }
    Demo(int x) { this.x = x; }
}
~~~
Đoạn code trên có hợp lệ không, và tại sao?`,
  options: [
    'Không hợp lệ: final field phải được gán trong constructor đầu tiên, không được gán qua constructor khác',
    'Hợp lệ: final field được gán đúng một lần trong constructor chain, Java cho phép gán trong constructor được gọi qua this()',
    'Không hợp lệ: this() phải đứng sau các statement khác',
    'Hợp lệ nhưng x luôn là 0 vì chưa khởi tạo'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- {{final}} field phải được gán đúng một lần trong constructor. Java cho phép gán final field trong constructor được gọi qua {{this()}} hoặc {{super()}}, miễn là chỉ gán một lần trong toàn bộ chuỗi constructor.
- Ở đây constructor không tham số gọi {{this(5)}}, và constructor có tham số gán {{this.x = x}}. Final field được gán đúng một lần → hợp lệ.

### Vì sao các phương án còn lại sai
- **A sai**: Java cho phép gán final field qua constructor chain, không phải chỉ constructor đầu tiên.
- **C sai**: {{this()}} phải đứng ở dòng đầu tiên của constructor, không phải sau statement khác.
- **D sai**: x được gán giá trị 5, không phải 0.

> Senior tip: Constructor chaining (this()/super()) là cách tái sử dụng logic khởi tạo. Khi dùng final field, đảm bảo chỉ gán một lần trong chuỗi; nếu gán hai lần sẽ lỗi biên dịch.`
},
{
  id: 'qz-core-101', topic: 'core', level: 'lead',
  q: `~~~java
void xuLy(Object obj) {
    if (obj instanceof String s && s.length() > 3) {
        System.out.println(s.toUpperCase());
    }
}
~~~
Đoạn code trên (Java 17) có hợp lệ không?`,
  options: [
    'Không: instanceof không thể gán biến trong điều kiện',
    'Có: pattern matching for instanceof (Java 16+) cho phép gán biến s và dùng trong cùng biểu thức &&',
    'Có nhưng chỉ trong Java 21',
    'Không: phải ép kiểu tường minh sau instanceof'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- Từ Java 16, pattern matching for instanceof cho phép viết {{obj instanceof String s}}, tự động gán biến s nếu obj là String. Biến s có scope trong cùng biểu thức boolean (&&), nên {{s.length() > 3}} hợp lệ.
- Java 17 là LTS và hỗ trợ đầy đủ tính năng này.

### Vì sao các phương án còn lại sai
- **A sai**: Java 16+ cho phép gán biến trong instanceof.
- **C sai**: Tính năng này có từ Java 16, không phải chỉ Java 21.
- **D sai**: Không cần ép kiểu tường minh; pattern matching tự làm việc đó.

> Senior tip: Dùng pattern matching for instanceof để giảm code boilerplate và tránh ClassCastException. Kết hợp với switch pattern matching (Java 21) để xử lý đa hình kiểu dữ liệu an toàn và rõ ràng.`
},
{
  id: 'qz-core-102', topic: 'core', level: 'mid',
  q: `~~~java
String a = "abc";
String b = a;
a = a + "d";
System.out.println(b);
~~~
In ra gì?`,
  options: [
    'abcd',
    'abc',
    'null',
    'Lỗi biên dịch'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B.**

### Vì sao đúng
- String là immutable: {{a + "d"}} tạo String mới "abcd" và gán lại cho a. Biến b vẫn trỏ tới String cũ "abc" (không bị thay đổi). Vì vậy in ra "abc".

### Vì sao các phương án còn lại sai
- **A sai**: "abcd" là giá trị mới của a, không phải b.
- **C, D sai**: b không null và code biên dịch bình thường.

> Senior tip: Immutability của String giúp an toàn trong môi trường đa luồng (thread-safe) và tránh side effect. Nếu cần thay đổi nội dung, dùng StringBuilder.`
},
{
  id: 'qz-core-103', topic: 'core', level: 'lead', multi: true,
  q: 'Về equals() và hashCode() contract, phát biểu nào đúng? (Chọn 2)',
  options: [
    'Nếu a.equals(b) là true thì a.hashCode() phải bằng b.hashCode()',
    'Nếu a.hashCode() bằng b.hashCode() thì a.equals(b) phải là true',
    'Hai đối tượng bằng nhau theo equals phải có cùng hashCode, nhưng cùng hashCode chưa chắc bằng nhau',
    'equals và hashCode chỉ cần override một trong hai'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: A và C.**

### Vì sao đúng
- **A, C**: Hợp đồng equals/hashCode yêu cầu: nếu {{a.equals(b)}} true thì {{a.hashCode()}} phải bằng {{b.hashCode()}}. Ngược lại, cùng hashCode không đảm bảo equals true (hash collision). Đây là lý do HashMap dùng hashCode để chọn bucket, rồi dùng equals để phân biệt trong bucket.

### Vì sao các phương án còn lại sai
- **B sai**: Cùng hashCode có thể là collision, equals có thể false.
- **D sai**: Phải override cả hai cùng lúc; chỉ override một sẽ phá vỡ contract và gây lỗi trong HashMap/HashSet.

> Senior tip: Luôn override hashCode cùng equals, và tính hashCode từ chính các field mà equals dùng. Dùng Objects.hash() hoặc Objects.equals() để viết concise và an toàn.`
},
{
  id: 'qz-core-104', topic: 'core', level: 'senior',
  q: `~~~java
class Test {
    public static void main(String[] args) {
        System.out.println(m(5));
    }
    static int m(int x) {
        try { return x * 2; }
        finally { System.out.println("finally"); }
    }
}
~~~
In ra gì theo thứ tự?`,
  options: [
    'finally, 10',
    '10, finally',
    'finally',
    '10'
  ],
  answer: 0,
  explain: `**Đáp án đúng: A.**

### Vì sao đúng
- Method m trả về {{x * 2}} = 10. Khối finally chạy trước khi method trả về giá trị cho caller. Vì vậy in "finally" trước, rồi trả về 10 và main in 10.

### Vì sao các phương án còn lại sai
- **B sai**: finally chạy trước return, không sau.
- **C sai**: Main vẫn in giá trị trả về 10.
- **D sai**: finally luôn chạy, nên "finally" được in.

> Senior tip: finally chạy trước khi return/throw, nên không nên để logic thay đổi kết quả trong finally (ví dụ gán lại biến trả về) vì sẽ che mất lỗi. Dùng try-with-resources để đóng resource an toàn.`
},
{
  id: 'qz-modern-007', topic: 'modern', level: 'senior',
  q: `Đoạn code sau dùng record với component là mảng:
~~~java
record Order(String id, int[] items) {}

Order a = new Order("A", new int[]{1, 2});
Order b = new Order("A", new int[]{1, 2});

System.out.println(a.equals(b));
System.out.println(a.hashCode() == b.hashCode());
~~~
Hai dòng in ra gì?`,
  options: [
    'false rồi false',
    'true rồi true',
    'false rồi true',
    'true rồi false'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Kết quả là false rồi false. record sinh equals/hashCode dựa trên component, nhưng với component là mảng thì so sánh mặc định là so sánh tham chiếu, không phải so sánh nội dung mảng.

### Vì sao đúng
record (Java 16) là kiểu dữ liệu thu gọn để chứa một tập giá trị. Compiler sinh cho bạn constructor chuẩn (canonical) nhận đủ component, các field private final, accessor tên đúng tên component (với Order là id() và items()), và equals/hashCode/toString dựa trên danh sách component.

Với equals, compiler sinh logic kiểu: nếu đối tượng kia không là Order thì false; nếu cùng Order thì so sánh từng component bằng Objects.equals. Với String id, Objects.equals so sánh nội dung, nên hai Order có id "A" vẫn qua bước này. Với items là int[], Objects.equals(a, b) gọi a.equals(b), mà mảng Java không override equals nên nó là so sánh tham chiếu (==). Hai lệnh new int[]{1, 2} tạo hai mảng khác nhau trong bộ nhớ, dù nội dung giống nhau, nên equals trả false.

Với hashCode, record tính hash từ component; với mảng, hashCode của mảng lấy từ tham chiếu (Object.hashCode), không tính nội dung. Hai mảng mới thường cho hai giá trị khác nhau, nên dòng thứ hai cũng in false. Lưu ý: hashCode chỉ là hằng số băm và có thể va chạm, nên "khác equals" không đồng nghĩa "khác hashCode" về mặt lý thuyết; nhưng với hai mảng riêng biệt trong ví dụ này giá trị hash khác nhau.

### Vì sao các phương án còn lại sai
- **B sai**: nếu equals so sánh nội dung mảng thì mới true; record không sinh code kiểu Arrays.equals cho component là mảng.
- **C sai**: equals false, nên không thể kết luận hashCode phải true; hashCode chỉ là hằng số băm, có va chạm, và ở đây hai mảng mới lại cho giá trị khác nhau.
- **D sai**: equals true thì theo contract hashCode phải bằng nhau, nhưng đây không phải trường hợp; và hai mảng mới không equals.

### Lỗi hay gặp / khi nào đau
record chỉ đảm bảo tính bất biến của tham chiếu, không đảm bảo thành phần bên trong bất biến. Nếu component là mảng, ArrayList, Date... người học có thể sửa nội dung sau khi đã dùng object làm key của HashMap/HashSet, khiến key "lạc" và mất dữ liệu âm thầm. Đây là pitfall production điển hình, kể cả với record.

Cách sửa: ưu tiên component bất biến và so sánh nội dung, ví dụ List<Integer> items (List override equals/hashCode theo nội dung), String, hoặc record lồng. Nếu buộc phải giữ mảng, tự override equals/hashCode/toString và dùng Arrays.equals/Arrays.hashCode; hoặc copy mảng khi tạo và khi truy cập (nhưng accessor trả mảng vẫn cho người ngoài sửa, nên trả bản sao hoặc dùng List). Đừng dùng record có component mutable làm key nếu nội dung có thể thay đổi.

~~~java
record Order(String id, List<Integer> items) {}
// List equals/hashCode so sánh nội dung, nên hai Order cùng danh sách sẽ bằng nhau
~~~

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi record, mình nói record sinh equals/hashCode từ component, nhưng component là mảng thì equals của mảng là reference equality, nên hai record giống nội dung vẫn không bằng nhau. Mình sẽ tránh mảng trong record, dùng List hoặc tự override nếu thật sự cần, và luôn cảnh báo component mutable không làm record bất biến sâu."

> Senior tip: record là "data carrier" chứ không phải cổng chặn mutable state; hãy nghĩ tới bản sao hoặc cùng bất biến khi thiết kế key, đặc biệt với HashMap/HashSet và cache.`
},
{
  id: 'qz-modern-008', topic: 'modern', level: 'senior',
  q: `Đoạn code sau:
~~~java
sealed interface Shape permits Circle, Square {}
class Circle implements Shape {}
class Square implements Shape {}
~~~
Điều gì đúng?`,
  options: [
    'A. Biên dịch được; Circle và Square tự động là final vì chúng là lớp con được permits.',
    'B. Lỗi biên dịch: lớp con của một loại sealed phải được khai báo rõ final, sealed hoặc non-sealed; Circle và Square hiện không có modifier nào.',
    'C. Biên dịch được, nhưng sau đó mọi class đều có thể implements Shape ngay cả khi không nằm trong permits.',
    'D. Lỗi biên dịch vì interface sealed không thể có class làm lớp con; chỉ được dùng record.'
  ],
  answer: 1,
  explain: `**Tóm tắt:** B. sealed (Java 17) khép lại danh sách lớp con; mỗi lớp con phải khai báo final, sealed hoặc non-sealed, và phải nằm trong cùng package/module được phép.

### Vì sao đúng
sealed là cơ chế để một giao diện hoặc class có danh sách đóng các lớp con được phép. Dòng permits Circle, Square liệt kê hai lớp con. Quy tắc gồm ba phần: thứ nhất, lớp con phải khai báo final, sealed hoặc non-sealed; thứ hai, lớp con phải nằm cùng package với loại sealed nếu chương trình không dùng module (module không tên), hoặc cùng module nếu có module khai báo; thứ ba, nếu lớp con là sealed thì nó tiếp tục khép lại và phải có permits riêng, non-sealed mở lại cho lần sau, còn final không có lớp con. Record là implicitly final nên được phép mà không cần thêm modifier.

Lý do thiết kế: compiler biết toàn bộ các biến thể có thể có, nên switch pattern trên một sealed loại là exhaustive — thiếu nhánh là build fail (liên hệ câu qz-modern-005). Sealed cũng giúp kiểm soát mở rộng: không ai tự ý thêm class implements Shape mà không sửa nguồn và biên dịch lại.

### Vì sao các phương án còn lại sai
- **A sai**: không có cơ chế "tự động final" chỉ vì được liệt kê trong permits; cần modifier rõ ràng, trừ record vốn đã final. Thiếu modifier thì compiler báo lỗi tại lớp con.
- **C sai**: sealed đúng là để chặn lớp con ngoài permits; chỉ những lớp trong permits (và lớp con của chúng nếu được phép) mới hợp lệ. Không có cơ chế "mọi class implements được lúc chạy".
- **D sai**: sealed interface có thể có class hoặc record làm lớp con; record chỉ là một kiểu lớp con đặc biệt và đã implicitly final. Không có quy tắc "chỉ record".

### Lưu ý thêm
Nếu bỏ phần permits, compiler vẫn có thể suy ra danh sách từ các lớp con trực tiếp nằm cùng package/module và truy cập được, nhưng viết permits rõ ràng giúp người đọc và tránh phụ thuộc vào cách compiler suy ra. Khi thêm một lớp con mới, bạn phải sửa cả permits và modifier của nó, đồng thời kiểm tra các switch pattern có thể bị build fail nếu thiếu nhánh.

> Senior tip: sealed kết hợp switch pattern là cặp mạnh cho state machine hoặc strategy (ví dụ phương thức thanh toán, trạng thái đơn hàng). Khi thêm trạng thái mới, việc compiler buộc bạn cập nhật switch là tính năng an toàn, không phải phiền phức.`
},
{
  id: 'qz-modern-009', topic: 'modern', level: 'senior',
  q: `~~~java
Object o = "hello";
if (o instanceof String s) {
    System.out.println(s.length());
}
System.out.println(s.length());
~~~
Đoạn code này biên dịch được và chạy ra gì?`,
  options: [
    'A. Biên dịch được, in 5 rồi in 5, vì s là biến local sống cả method.',
    'B. Biên dịch được, in 5 rồi ném NullPointerException ở dòng thứ hai vì s là null.',
    'C. Lỗi biên dịch: biến s chỉ có phạm vi trong khối nơi pattern khớp, nên dùng s ngoài khối là lỗi.',
    'D. Biên dịch được, in 5 rồi in 0 vì s được gán giá trị mặc định.'
  ],
  answer: 2,
  explain: `**Tóm tắt:** C. Pattern variable s chỉ sống trong phạm vi mà compiler chắc chắn nó đã được khớp; dùng s ngoài khối if là lỗi biên dịch, không phải lỗi runtime.

### Vì sao đúng
Pattern matching for instanceof (Java 16) cho phép khai báo biến ngay trong điều kiện: {{o instanceof String s}}. Nếu o là String thì s được gán giá trị đó; nếu o là null hoặc không phải String thì biểu thức false và s không được khởi tạo. Flow scoping quy định biến pattern chỉ có thể dùng ở những chỗ compiler chứng minh được "đã khớp": trong khối then của if, và trong các biểu thức điều kiện còn lại của cùng biểu thức nếu logic bảo đảm. Dòng {{System.out.println(s.length())}} sau khối không có bảo đảm s tồn tại, nên compiler báo lỗi (không tìm thấy symbol hoặc biến có thể chưa được khởi tạo).

Điểm quan trọng: instanceof với null trả false và không ném NullPointerException. Nên nếu o là null, chương trình sẽ bỏ qua khối; nhưng ở đây lỗi là lỗi biên dịch do phạm vi, không phải lỗi runtime.

### Vì sao các phương án còn lại sai
- **A sai**: s không phải local variable khai báo trước if; nó là pattern variable có phạm vi hẹp. Biến local không "sống cả method" nếu không được khai báo ở đó.
- **B sai**: nếu s dùng được thì null làm instanceof false, không gán null vào s; và lỗi thực tế là lỗi biên dịch, không phải NPE. Không có cơ chế "s = null" tự động.
- **D sai**: pattern variable không có giá trị mặc định; nếu không khớp thì biến không tồn tại trong phạm vi đó, không phải 0 hoặc null.

### Cách dùng đúng
Nếu cần dùng ngoài khối, gán sang biến khai báo trước:

~~~java
String s = null;
if (o instanceof String str) {
    System.out.println(str.length());
    s = str;
}
System.out.println(s == null ? "not a string" : s.length());
~~~

Hoặc giữ logic ngay trong khối hoặc đẩy sang một helper method rõ ràng. Với switch pattern, biến pattern cũng chỉ sống trong nhánh tương ứng.

> Senior tip: khi review code, thấy biến pattern dùng ngoài khối là dấu hiệu refactor sai; hãy giữ logic trong khối hoặc tách helper method, tránh việc khai báo biến trạng thái ngoài chỉ để "dùng lại".`
},
{
  id: 'qz-modern-010', topic: 'modern', level: 'lead',
  q: `~~~java
static String kind(Object o) {
    return switch (o) {
        case Integer i -> "integer";
        default -> "other";
    };
}
System.out.println(kind(null));
~~~
Java 21, điều gì đúng?`,
  options: [
    'A. In "other" vì default bắt cả giá trị null.',
    'B. In "integer" vì null được tự động coi là Integer rỗng.',
    'C. Lỗi biên dịch vì switch không có nhánh case null.',
    'D. Ném NullPointerException tại runtime: null không khớp pattern nào cũng không khớp default; muốn xử lý null phải thêm case null.'
  ],
  answer: 3,
  explain: `**Tóm tắt:** D. Với switch pattern trên kiểu tham chiếu, null không khớp bất kỳ pattern nào và cũng không khớp default; thiếu case null thì runtime ném NullPointerException.

### Vì sao đúng
Switch pattern (Java 21, đã ổn định) so sánh selector với từng nhánh theo kiểu và pattern. default là nhánh cho các trường hợp còn lại của các giá trị phù hợp, nhưng null không thuộc bất kỳ kiểu tham chiếu nào ở đây và ngôn ngữ không tự nối null vào default. Vì vậy kind(null) không vào nhánh Integer (null không phải Integer), không vào default, và switch ném NullPointerException. Cách xử lý là thêm nhánh {{case null}} rõ ràng, ví dụ {{case null -> "null";}}, hoặc kiểm tra null trước bằng if.

Lưu ý: quy tắc này áp dụng cho switch expression và switch statement trên selector tham chiếu. Với selector nguyên thủy thì không thể là null, nên không có tình huống này. Với enum/String, null cũng cần nhánh case null nếu muốn xử lý tường minh.

### Vì sao các phương án còn lại sai
- **A sai**: default không bao gồm null; đây là điểm gây nhầm lẫn vì với if/else, else thường bắt mọi trường hợp còn lại, nhưng switch pattern có quy tắc riêng.
- **B sai**: null không bị autobox thành Integer và không có "Integer rỗng"; null là giá trị đặc biệt riêng.
- **C sai**: thiếu case null không phải lỗi biên dịch, nhất là khi đã có default; nó là lỗi runtime khi selector là null. Nếu switch không có default và không exhaustive thì mới là lỗi biên dịch, nhưng ví dụ này có default.

### Liên hệ thực tế
Nếu API nhận Object hoặc dữ liệu JSON mà có thể là null, hãy validate ở biên hoặc thêm case null tường minh; đừng để NPE lọt vào sâu trong logic. Với switch expression, null cũng không khớp default, nên cùng quy tắc.

> Senior tip: hãy coi null là dữ liệu đầu vào phải xử lý tường minh; case null giúp lỗi lộ ra ở nơi dễ hiểu thay vì một NPE random ở đâu đó.`
},
{
  id: 'qz-modern-011', topic: 'modern', level: 'senior',
  q: `~~~java
String a = """
    hi""";
String b = """
    hi
    """;
System.out.println(a.equals(b));
System.out.println(a.length() + "," + b.length());
~~~
Kết quả là gì?`,
  options: [
    'A. false rồi 2,3',
    'B. true rồi 2,3',
    'C. false rồi 3,3',
    'D. true rồi 3,3'
  ],
  answer: 0,
  explain: `**Tóm tắt:** A. Khối a không có newline cuối vì closing delimiter nằm cùng dòng với nội dung; khối b có newline cuối vì closing delimiter nằm trên dòng riêng. Nội dung khác nhau nên equals false, độ dài là 2 và 3.

### Vì sao đúng
Text block (Java 15) là cú pháp cho chuỗi nhiều dòng: mở bằng ba dấu kép, thường sau đó là một newline, đóng bằng ba dấu kép. Hai quy tắc then chốt:

Thứ nhất, khoảng trắng thừa (incidental indentation) bị cắt. Compiler tìm số khoảng trắng nhỏ nhất trên các dòng có nội dung, kể cả dòng chứa closing delimiter, rồi bỏ số đó từ mỗi dòng. Trong ví dụ, cả hai dòng lề bốn spaces nên bị cắt bốn spaces, phần còn lại là nội dung thật.

Thứ hai, newline cuối phụ thuộc vị trí closing delimiter. Nếu closing delimiter nằm trên dòng riêng (sau một newline), chuỗi kết thúc bằng một newline. Nếu closing delimiter nằm ngay sau nội dung trên cùng dòng, không có newline cuối. Với a, nội dung là "hi" và closing nằm cùng dòng, nên không có \\n cuối, độ dài 2. Với b, "hi" ở dòng riêng và closing ở dòng tiếp theo, nên nội dung là "hi\\n", độ dài 3. Vì nội dung khác nhau, equals false.

### Vì sao các phương án còn lại sai
- **B sai**: a không có newline cuối nên không thể bằng b; nếu b có newline thì độ dài a phải là 2, không phải tình huống equals true với 2,3.
- **C sai**: a.length() là 2 vì không có \\n cuối, không phải 3.
- **D sai**: cả equals và độ dài đều sai theo lý giải trên.

### Lỗi hay gặp / thực tế
Text block không tự trim toàn bộ; nó chỉ cắt incidental indentation theo cách ở trên, và newline cuối phụ thuộc vị trí closing delimiter. Khi so sánh chuỗi hoặc lưu JSON/SQL, một newline thừa có thể làm equals/hashCode khác hoặc làm file output lệch định dạng. Cẩn thận khi copy text block từ code sinh ra, hoặc dùng .strip() nếu muốn cắt cả đầu và cuối; strip cũng cắt khoảng trắng, nên không phải lúc nào cũng muốn. Các escape \\n, \\", \\\\ vẫn dùng được trong text block, và có thể dùng \\s để giữ khoảng trắng cuối dòng; dấu \\ ở cuối dòng dùng để nối dòng mà không thêm newline.

Ví dụ thực tế: một khối JSON viết trong code thường có newline cuối nếu closing delimiter để riêng. Nếu service của bạn so sánh payload hoặc hash nội dung, hãy chốt rõ có newline hay không, hoặc dùng .strip()/trim() một cách có ý định.

### Trả lời mẫu khi phỏng vấn
"Text block giúp viết SQL/JSON/HTML gọn và không cần nháy thoát. Nhưng phải nhớ hai thứ: indentation thừa bị cắt theo mức nhỏ nhất, và newline cuối phụ thuộc closing delimiter có trên dòng riêng hay không. Vì vậy khi cần chuỗi chính xác, mình kiểm tra bằng độ dài hoặc so sánh, hoặc strip một cách có ý định, thay vì đoán."

> Senior tip: với text block dùng để so sánh hoặc hash, hãy chốt rõ có newline cuối hay không; khi đọc code cũ, in ra độ dài và ký tự cuối thay vì đoán.`
},
{
  id: 'qz-modern-012', topic: 'modern', level: 'senior',
  q: `~~~java
var r = new Runnable() {
    public void run() { System.out.println("run"); }
};
r.run();
Runnable rr = r;
~~~
Điều gì đúng?`,
  options: [
    'A. Lỗi biên dịch: var không dùng được với anonymous class, phải khai báo kiểu tường minh.',
    'B. Biên dịch được; var suy ra kiểu của anonymous class (một lớp con của Runnable), nên r.run() chạy và gán r vào Runnable hợp lệ.',
    'C. Biên dịch được nhưng var suy ra kiểu Object, nên r.run() lỗi biên dịch.',
    'D. Lỗi biên dịch vì anonymous class không có tên nên không có kiểu nào để var suy ra.'
  ],
  answer: 1,
  explain: `**Tóm tắt:** B. var suy ra kiểu của biểu thức khởi tạo; với anonymous class, kiểu đó là lớp ẩn (anonymous class) — một lớp con của Runnable — không phải Object và không phải Runnable.

### Vì sao đúng
var (Java 10) là suy luận kiểu cục bộ: compiler xem initializer và lấy kiểu static của biểu thức, không phải kiểu mà bạn "muốn". Với new Runnable() { ... }, biểu thức là một instance của anonymous class: lớp được sinh ra tại compile-time, implements Runnable (hoặc mở rộng superclass), có thể có field và method riêng. Kiểu của nó là kiểu anonymous class, một subtype của Runnable. Vì vậy r có kiểu đó, gọi được run() (và method riêng nếu có), và gán vào Runnable là hợp lệ vì quan hệ kế thừa. Dòng {{Runnable rr = r;}} biên dịch được.

Điểm mấu chốt: anonymous class vẫn có kiểu, chỉ là kiểu đó không có tên trong source. var không cần tên để suy ra; nó dùng kiểu của biểu thức. Nếu bạn cần truyền r cho method nhận Runnable, kiểu anonymous vẫn chấp nhận vì là subtype.

### Vì sao các phương án còn lại sai
- **A sai**: var dùng được với mọi biểu thức có kiểu, kể cả anonymous class; không cần kiểu tường minh.
- **C sai**: kiểu suy ra không phải Object; nếu là Object thì r.run() không tồn tại và sẽ lỗi biên dịch, nhưng thực tế nó là lớp con của Runnable.
- **D sai**: anonymous class không có tên trong source, nhưng compiler/JVM vẫn cấp cho nó một kiểu (anonymous class type) để suy ra; "không có tên" không đồng nghĩa "không có kiểu".

### Lưu ý / khi nào dùng
Nếu anonymous class có method riêng, r gọi được method đó (vì kiểu là anonymous class), nhưng một biến kiểu Runnable thì không gọi được. Nếu bạn cần kiểu rõ ràng cho API, hãy dùng kiểu tường minh hoặc tách anonymous class sang một lớp named. var không dùng cho field, tham số method, hay kiểu trả về; chỉ cho local variable (và một số chỗ như for-each, try-with-resources). So sánh nhanh: lambda gọn hơn khi chỉ cần hành vi, anonymous class phù hợp khi cần field/state hoặc nhiều method. Lưu ý lambda cần kiểu mục tiêu rõ ràng, nên {{var r = () -> ...}} lỗi biên dịch; anonymous class thì var suy ra được.

> Senior tip: khi review, hãy đọc kiểu suy ra là kiểu biểu thức, không phải kiểu "ước đoán"; với anonymous class, kiểu thật là lớp con, và đó là lý do cả method riêng lẫn gán lên supertype đều hợp lệ.`
},
{
  id: 'qz-modern-013', topic: 'modern', level: 'senior', multi: true,
  q: `Cho ba danh sách:
~~~java
List<Integer> a = Stream.of(1, 2, 3).toList();
List<Integer> b = Stream.of(1, 2, 3).collect(Collectors.toList());
List<Integer> c = Stream.of(1, 2, 3).collect(Collectors.toUnmodifiableList());
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'A. a.add(4) ném UnsupportedOperationException vì toList() trả về List không sửa được.',
    'B. b.add(4) luôn ném lỗi vì Collectors.toList() cũng trả về List không sửa được.',
    'C. c.add(4) ném UnsupportedOperationException, và nếu stream có element null thì collect(toUnmodifiableList()) ném NullPointerException.',
    'D. cả a, b, c đều add được vì Stream.toList() vẫn trả ArrayList có thể sửa.'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** A và C đúng. Stream.toList() trả List không sửa được (add ném UnsupportedOperationException); Collectors.toUnmodifiableList() cũng trả List không sửa được và chặn null (NPE); Collectors.toList() trong thực tế trả ArrayList có thể sửa, nên B sai.

### Vì sao đúng
Stream.toList() (Java 16) thu gọn stream thành List và tài liệu nói List trả về không sửa được. Khi gọi add, implementation ném UnsupportedOperationException (kiểm tra trên JDK 17: add(4) ném lỗi này). Đây là cách ngắn gọn để có danh sách read-only mà không cần viết collector.

Collectors.toUnmodifiableList() (Java 10) trả List không sửa được và từ chối element null: nếu stream có null, collector ném NullPointerException khi collect. Nó hữu ích khi bạn muốn danh sách bất biến có contract rõ, thay vì phụ thuộc implementation.

Collectors.toList() (Java 8+) trả List mới; implementation hiện tại là ArrayList nên add được trong thực tế. Nhưng javadoc của nó nói không có guarantees về implementation type và mutability, nên không nên dùng nó khi bạn cần một contract bất biến; nếu cần bất biến, dùng toUnmodifiableList hoặc List.copyOf.

### Vì sao các phương án còn lại sai
- **B sai**: Collectors.toList() không bị chỉ định là bất biến; implementation hiện tại là ArrayList và add thành công. Dù không nên phụ thuộc, việc "luôn ném lỗi" là sai.
- **D sai**: a là toList() không sửa được, nên add(4) ném lỗi; không phải ArrayList có thể sửa. b và c khác nhau: b mutable trong thực tế, c unmodifiable.

### Lỗi hay gặp / thực tế
Nhiều người dùng toList() rồi vẫn add vì "trong thực tế trông như ArrayList" — nhưng toList() được thiết kế read-only; nếu code cần sửa, hãy dùng collector mutable rõ ràng hoặc tạo danh sách mới. Ngược lại, nếu dùng Collectors.toList() rồi giả định bất biến, có thể vỡ khi implementation đổi. Hãy chọn theo intent: toList() cho read-only tiện, toUnmodifiableList/List.copyOf khi cần contract, Collectors.toList() khi thực sự cần mutable và biết nó không đảm bảo implementation.

toList() không hứa chặn null; nếu cần chặn null, dùng toUnmodifiableList (hoặc kiểm tra trước). Với cache/HashMap, hãy chốt danh sách trả về có được sửa hay không để tránh người khác modify ngoài ý muốn.

> Senior tip: khi review, hỏi "danh sách này có được sửa sau khi đưa vào cache/HashMap không?" — nếu không chắc, dùng toUnmodifiableList/List.copyOf để có contract rõ.`
},
{
  id: 'qz-modern-014', topic: 'modern', level: 'senior',
  q: `~~~java
record Sale(String city, int amount) {}
List<Sale> sales = List.of(
    new Sale("HCM", 100),
    new Sale("HN", 200),
    new Sale("HCM", 300)
);
String r = sales.stream().collect(Collectors.teeing(
    Collectors.counting(),
    Collectors.summingInt(Sale::amount),
    (count, sum) -> count + " đơn, tổng " + sum
));
System.out.println(r);
~~~
Kết quả và điều gì đúng về teeing?`,
  options: [
    'A. In "3 đơn, tổng 600"; nhưng stream bị duyệt hai lần, mỗi collector một lần.',
    'B. In "600 tổng, 3 đơn"; thứ tự kết quả do teeing tự chọn, không phải hàm thứ ba.',
    'C. In "3 đơn, tổng 600"; teeing duyệt stream một lần, hai collector cùng nhận các phần tử, rồi ghép kết quả bằng hàm thứ ba.',
    'D. Lỗi biên dịch vì teeing cần ba collector, không phải hai collector plus một hàm.'
  ],
  answer: 2,
  explain: `**Tóm tắt:** C. Kết quả "3 đơn, tổng 600"; teeing chạy một lần duyệt, hai collector cùng nhận từng phần tử, rồi dùng hàm thứ ba ghép hai kết quả.

### Vì sao đúng
Collectors.teeing (Java 12) nhận hai collector downstream và một hàm ghép BiFunction. Nó tạo một collector tổng: mỗi phần tử được đưa vào cả hai collector (hai accumulator), đến khi hết stream thì hai collector có hai kết quả, và hàm ghép nhận chúng để tạo kết quả cuối. Trong ví dụ, counting đếm 3 phần tử, summingInt cộng 100+200+300 = 600, hàm ghép tạo "3 đơn, tổng 600". Việc một lần duyệt là điểm chính: nếu source đắt (câu query DB, đọc file, gọi HTTP), bạn không phải duyệt hai lần.

Với parallel stream, mỗi collector có supplier/accumulator/combiner riêng và các partial result được merge; hàm ghép cuối vẫn được áp dụng để tạo kết quả. Nghĩa là teeing không chỉ dành cho sequential.

### Vì sao các phương án còn lại sai
- **A sai**: teeing không duyệt hai lần; cả hai collector cùng tham gia một lần duyệt qua một collector tổng. Nếu source đắt, đây là lợi thế chính.
- **B sai**: thứ tự kết quả do thứ tự argument và hàm ghép quyết định, không do teeing tự động hoán đổi; arguments (counting, summingInt) cho count trước, sum sau.
- **D sai**: signature là teeing(Collector, Collector, BiFunction) — hai collector và một hàm ghép, không phải ba collector; ba collector sẽ lỗi overload/biên dịch.

### Khi nào dùng / thay thế
teeing hữu ích khi cần hai chỉ số khác loại từ cùng một nguồn (count + sum, min + max, danh sách + tổng). Nếu chỉ cần count/sum/min/max một cách gọn, IntSummaryStatistics hoặc Collectors.summarizingInt có thể đủ và dễ đọc; teeing phù hợp khi hai kết quả có kiểu khác nhau hoặc cần logic ghép riêng. Cũng nhớ hai collector phải nhận cùng kiểu phần tử; nếu không, compiler báo lỗi.

> Senior tip: khi source là đắt hoặc có side effect, hãy hỏi "mình có duyệt hai lần không?" trước khi viết hai collector/loop; teeing hoặc một collector tổng hợp giúp tránh scan lặp.`
},
{
  id: 'qz-modern-015', topic: 'modern', level: 'lead',
  q: `~~~java
static Optional<String> find(String id) { /* trả Optional<String> */ }
Optional<String> o = Optional.of("a");
Optional<Optional<String>> x = o.map(Quiz::find);
Optional<String> y = o.flatMap(Quiz::find);
~~~
Phát biểu nào đúng?`,
  options: [
    'A. x và y giống nhau vì map tự nén Optional khi hàm trả Optional.',
    'B. x là Optional<String>, y là Optional<Optional<String>> — map và flatMap bị đảo vai trò.',
    'C. Cả hai đều lỗi biên dịch vì map/flatMap không nhận hàm trả Optional.',
    'D. x là Optional<Optional<String>>, y là Optional<String>; dùng flatMap khi hàm trả Optional để tránh lồng, còn map dùng khi hàm trả giá trị thường.'
  ],
  answer: 3,
  explain: `**Tóm tắt:** D. map áp hàm và bọc kết quả vào Optional; nếu hàm trả Optional thì bạn được lồng Optional<Optional<T>>. flatMap áp hàm trả Optional và nén một lớp, trả Optional<U>.

### Vì sao đúng
Optional.map(Function<? super T, ? extends U>) áp hàm vào giá trị (nếu có) rồi bọc kết quả bằng Optional.ofNullable; nếu hàm trả null, kết quả là Optional.empty (kiểm tra trên JDK 17). Nếu hàm trả Optional<String>, thì U là Optional<String>, nên kết quả là Optional<Optional<String>> — map không nén theo nghĩa flatMap. Optional.flatMap(Function<? super T, ? extends Optional<? extends U>>) nhận hàm trả Optional, áp và trả thẳng Optional<U> (nén một lớp), nên y là Optional<String>. Nếu hàm flatMap trả null, implementation ném NullPointerException (kết quả không được null) — khác với map với null return (empty). Đây là lý do nên chọn flatMap cho hàm trả Optional.

Cần nhớ: map phù hợp khi hàm trả giá trị thường (ví dụ map id -> name), flatMap phù hợp khi bước tiếp theo đã trả Optional (ví dụ tìm theo id rồi tìm trong bảng).

### Vì sao các phương án còn lại sai
- **A sai**: map không tự nén Optional; nếu hàm trả Optional, bạn có hai lớp. Đây là bug phổ biến khi gọi .orElse/... trên kết quả lồng.
- **B sai**: đảo vai trò; map cho lớp ngoài, flatMap cho lớp trong.
- **C sai**: cả hai đều nhận function; flatMap yêu cầu hàm trả Optional (đó là điểm khác biệt), map không yêu cầu.

### Lỗi hay gặp / ví dụ
Nếu có {{Optional<Customer> o = repo.find(id); Optional<Address> a = o.map(c -> repo.findAddress(c));}} thì a là Optional<Optional<Address>>; muốn Optional<Address> phải flatMap. Khi debug, nhìn dấu {{Optional<Optional<...>>}} trong kiểu là dấu hiệu dùng nhầm. Ngoài ra, đừng dùng Optional làm field hoặc trạng thái; dùng cho giá trị trả về có thể absent. Với giá trị bắt buộc, orElseThrow rõ ràng tốt hơn orElse(null).

> Senior tip: khi review, thấy map với hàm trả Optional thì đề xuất flatMap; ngược lại, flatMap với hàm trả giá trị thường sẽ lỗi biên dịch, nên compiler giúp bạn rất nhiều nếu đọc kỹ kiểu.`
},
{
  id: 'qz-modern-016', topic: 'modern', level: 'senior', multi: true,
  q: `Một service xử lý 20.000 request đồng thời, phần lớn thời gian chờ I/O (gọi database, HTTP). Phát biểu nào đúng về virtual threads? (Chọn 2)`,
  options: [
    'A. Mỗi virtual thread bị gắn chặt với một OS thread và không thể chạy trên OS thread khác.',
    'B. Virtual thread là thread do JVM quản lý, stack nằm trên heap nên tạo rất nhiều (vài chục nghìn) rẻ hơn so với thread OS.',
    'C. Virtual threads giúp làm nhanh hơn công việc CPU-bound so với platform thread trên cùng số core.',
    'D. Khi virtual thread bị chặn ở I/O, JVM thường nhả nó khỏi carrier thread để carrier chạy task khác.'
  ],
  answer: [1, 3],
  explain: `**Tóm tắt:** B và D đúng. Virtual thread là thread nhẹ do JVM quản lý, stack trên heap nên tạo nhiều rẻ; khi chờ I/O, JVM thường unmount khỏi carrier thread để carrier chạy task khác. A sai vì virtual thread không bám một OS thread; C sai vì virtual thread không tăng parallelism CPU.

### Vì sao đúng
- **B**: virtual thread (bản preview ở JDK 19–20, ổn định từ JDK 21) là thread do JVM lập lịch, không phải OS thread. JVM map nhiều virtual thread lên một số ít carrier thread (luồng mang, do JVM dùng để chạy virtual thread). Stack của virtual thread nằm trên heap (tăng/giảm theo nhu cầu) thay vì một khối stack cố định của OS, nên tạo một virtual thread rẻ hơn nhiều; vài chục nghìn hoặc nhiều hơn là khả thi, trong khi từng platform thread (thread gắn với OS) thường chiếm stack cỡ 1 MB (tùy JVM/OS) và có giới hạn của OS.
- **D**: Khi virtual thread bị chặn bởi I/O (như gọi socket, file trong nhiều trường hợp), JVM thường unmount nó khỏi carrier: carrier trả về luồng chạy task khác, và khi virtual thread được gỡ lại, JVM đưa nó vào hàng đợi để chạy trên một carrier. Cách này giúp một số ít carrier phục vụ hàng nghìn hoặc nhiều virtual thread đang chờ. Lưu ý "thường" vì có một số điểm chặn đặc biệt có thể giữ carrier (pinning) — đó là chủ đề riêng, không đi sâu ở đây.

### Vì sao các phương án còn lại sai
- **A sai**: virtual thread không bị gắn chặt với một OS thread; nó có thể chạy trên carrier khác qua các lần schedule. Việc "một virtual thread -> một OS thread" là mô tả của platform thread, không phải virtual thread.
- **C sai**: virtual thread không tạo thêm luồng CPU; công việc CPU-bound vẫn bị giới hạn bởi số core, và virtual thread có thể thêm chi phí. Nó giúp tăng độ ồn ào (concurrency) cho việc chờ I/O, không tăng tốc việc tính toán.

### Liên hệ thực tế
Với 20.000 request I/O-bound, virtual thread giúp xử lý nhiều request block mà không cần 20.000 platform thread; nhưng bottleneck thường là connection pool/DB, không phải số thread. Nếu DB chỉ có 20 connections, 20.000 virtual thread vẫn phải chờ pool; hãy đặt limit và xử lý queue/backend load. Với CPU-bound (xử lý số lớn, mã hóa), virtual thread không giúp nhanh hơn; dùng số lượng gần số core hoặc công cụ phù hợp. Cũng nhớ ThreadLocal (bộ nhớ cục bộ theo thread): mỗi virtual thread có ThreadLocal riêng, tạo rất nhiều có thể tốn bộ nhớ; cân nhắc thiết kế không phụ thuộc ThreadLocal nhiều.

### Trả lời mẫu khi phỏng vấn
"Virtual thread là thread nhẹ do JVM quản lý, stack trên heap, nên có thể có rất nhiều; khi chờ I/O, JVM thường unmount khỏi carrier để chạy task khác. Nó giúp workload I/O-bound nhiều request, nhưng không tăng parallelism CPU và không bỏ qua giới hạn của connection pool. Mình sẽ dùng nó cho việc chờ I/O, còn CPU-bound thì vẫn can thiệp theo core."

> Senior tip: virtual thread không phải "thêm thread OS"; hãy nhìn bottleneck thật (DB pool, external API, CPU) trước khi tăng số thread.`
},
{
  id: 'qz-collections-021', topic: 'collections', level: 'senior',
  q: 'Duyệt HashMap bằng for-each và put thêm một entry mới trong vòng lặp, rồi tiếp tục duyệt. Điều gì xảy ra?',
  options: ['In ra value rồi kết thúc', 'Ném ConcurrentModificationException', 'Vòng lặp chạy vô hạn', 'In ra null'],
  answer: 1,
  explain: `**Tóm tắt:** HashMap iterator là fail-fast.

### Vì sao đúng
- Iterator theo dõi modCount; sửa cấu trúc trong khi duyệt mà không dùng iterator.remove() ném ConcurrentModificationException.

> Senior tip: Khi vừa duyệt vừa sửa, dùng iterator.remove().`
},
{
  id: 'qz-collections-022', topic: 'collections', level: 'mid',
  q: 'List.of(1,2,3) trả về gì?',
  options: ['ArrayList', 'List bất biến', 'LinkedList', 'CopyOnWriteArrayList'],
  answer: 1,
  explain: `**Tóm tắt:** List.of tạo list bất biến.

### Vì sao đúng
- add/remove/set ném UnsupportedOperationException; null phần tử ném NPE.

> Senior tip: Dùng List.of cho hằng số; cần mutable thì new ArrayList<>(List.of(...)).`
},
{
  id: 'qz-collections-023', topic: 'collections', level: 'senior',
  q: 'ConcurrentHashMap.computeIfAbsent đặc điểm gì?',
  options: ['Chỉ chạy mapping function khi key chưa có giá trị', 'Mapping function luôn chạy dù key đã có', 'Chặn toàn bộ map', 'Không thread-safe'],
  answer: 0,
  explain: `**Tóm tắt:** computeIfAbsent chỉ gọi mapping function khi key chưa có giá trị; CHM thread-safe và chỉ khóa theo bin, không toàn bộ map.

### Vì sao đúng
- Nếu key đã có (value không null), phương thức trả về giá trị hiện tại mà không gọi mapping function; nếu key chưa có, nó tính một lần và lưu nếu kết quả khác null.
- B sai: mapping function không chạy khi key đã có. C sai: chỉ khóa theo bin (bucket), không toàn map. D sai: CHM là thread-safe.

> Senior tip: Mapping function phải thuần và ngắn, không sửa map lồng nhau; nếu trả null thì key không được lưu.`
},
{
  id: 'qz-collections-024', topic: 'collections', level: 'senior', multi: true,
  q: 'Chọn 3 phát biểu đúng về ConcurrentHashMap (Chọn 3).',
  options: ['Không cho phép null', 'size luôn chính xác', 'get không cần lock', 'iterator weakly consistent'],
  answer: [0, 2, 3],
  explain: `**Tóm tắt:** A, C và D đúng.

### Vì sao đúng
- A: cấm null key/value. C: get không cần lock. D: iterator là weakly consistent, không fail-fast.
- B sai: size() là ước lượng.

> Senior tip: Dùng mappingCount() cho số lượng lớn.`
},
{
  id: 'qz-collections-025', topic: 'collections', level: 'mid',
  q: 'TreeMap ordering dựa trên gì?',
  options: ['Thứ tự chèn', 'Natural ordering hoặc Comparator', 'Hash code', 'Ngẫu nhiên'],
  answer: 1,
  explain: `**Tóm tắt:** TreeMap sắp xếp theo natural ordering hoặc Comparator.

### Vì sao đúng
- Red-Black tree; key phải Comparable hoặc có Comparator; O(log n).

> Senior tip: Dùng TreeMap khi cần range query.`
},
{
  id: 'qz-collections-026', topic: 'collections', level: 'senior',
  q: 'PriorityQueue mặc định là min hay max heap?',
  options: ['Max', 'Min', 'Theo thứ tự chèn', 'Hash code'],
  answer: 1,
  explain: `**Tóm tắt:** PriorityQueue mặc định là min-heap.

### Vì sao đúng
- poll() trả phần tử nhỏ nhất; iterate không đảm bảo thứ tự đầy đủ.

> Senior tip: PriorityQueue không thread-safe; dùng PriorityBlockingQueue cho đa luồng.`
},
{
  id: 'qz-collections-027', topic: 'collections', level: 'senior',
  q: 'HashMap resize khi nào?',
  options: ['size > capacity × 0.75', 'size > capacity', 'Không resize', 'size == capacity / 2'],
  answer: 0,
  explain: `**Tóm tắt:** Khi size vượt load factor 0.75, HashMap tạo mảng mới gấp đôi và rehash.

### Vì sao đúng
- Load factor mặc định 0.75; rehash chi phí O(n), amortized O(1) mỗi put.

> Senior tip: Nếu biết trước số lượng, khởi tạo new HashMap<>((int) (expectedSize / 0.75f) + 1) để hạn chế resize.`
},
{
  id: 'qz-collections-028', topic: 'collections', level: 'senior',
  q: 'Key mutable trong HashMap gây vấn đề gì?',
  options: ['Không vấn đề', 'get không tìm thấy entry', 'Tự rehash', 'Ném ConcurrentModificationException'],
  answer: 1,
  explain: `**Tóm tắt:** Key mutable làm hashCode thay đổi sau khi put → get không tìm thấy entry.

### Vì sao đúng
- HashMap đặt entry theo hashCode lúc put; đổi field dùng trong hashCode/equals khiến bucket cũ không khớp.

> Senior tip: Dùng immutable key (record).`
},
{
  id: 'qz-collections-029', topic: 'collections', level: 'mid',
  q: 'LinkedList thực sự tốt hơn ArrayList khi nào?',
  options: ['Random access theo index', 'Chèn/xóa ở đầu danh sách lớn', 'Duyệt tuần tự lớn', 'Bộ nhớ nhỏ hơn'],
  answer: 1,
  explain: `**Tóm tắt:** LinkedList tốt cho chèn/xóa ở đầu.

### Vì sao đúng
- LinkedList chèn/xóa đầu O(1); ArrayList chèn đầu O(n) vì dịch chuyển mảng.

> Senior tip: Trong thực tế ArrayList thường nhanh hơn nhờ cache locality; đo trước khi chọn.`
},
{
  id: 'qz-collections-030', topic: 'collections', level: 'senior',
  q: 'HashMap treeify xảy ra khi nào?',
  options: ['Một bucket có >= 8 phần tử và capacity >= 64', 'size > load factor', 'key là String', 'Có null key'],
  answer: 0,
  explain: `**Tóm tắt:** Khi bucket >= 8 node và capacity >= 64, bucket chuyển sang red-black tree.

### Vì sao đúng
- Java 8+: treeify khi length >= 8 và table capacity >= 64; nếu capacity < 64 thì resize thay vì treeify.

> Senior tip: Treeify bảo vệ chống HashDoS; dùng key hashCode phân bố tốt.`
}

);