/*
 * Quiz — topic 'patterns' (Design Patterns & Clean Code). Schema: AGENTS.md section 4 (quiz).
 */
(window.QUIZ = window.QUIZ || []).push(
{
  id: 'qz-patterns-001',
  topic: 'patterns', level: 'mid',
  q: 'Đoạn code {{list.sort(Comparator.comparingInt(Student::getScore).reversed())}} (dòng này sắp xếp danh sách học viên theo điểm giảm dần) là ví dụ kinh điển của pattern nào?',
  options: [
    'Strategy: thuật toán sắp xếp được truyền vào như một đối tượng Comparator và hoán đổi được lúc runtime',
    'Decorator: Comparator bọc danh sách và cộng thêm hành vi mà không đổi giao diện của danh sách',
    'Singleton: chỉ tồn tại đúng một Comparator trong toàn hệ thống',
    'Observer: danh sách thông báo cho Comparator mỗi khi có phần tử mới'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Strategy — thuật toán được truyền vào dưới dạng đối tượng {{Comparator}} và thay đổi được lúc runtime.**

### Vì sao đúng
**Strategy** (chiến lược) là pattern gom một họ thuật toán thành nhiều lớp (class) cùng cài đặt một interface, rồi để đoạn code gọi (client) chọn thuật toán nào. Ở đây {{Collections.sort}} / {{list.sort}} là phần khung cố định: nó chỉ biết lặp qua danh sách và hỏi Comparator hai phần tử nào đứng trước. Cách so sánh cụ thể — theo điểm cao xuống thấp, theo tên A–Z, theo tuổi — nằm ở đối tượng {{Comparator}} được truyền vào. Đổi cách sắp xếp = đổi đối tượng truyền vào, không cần sửa code sắp xếp. Lambda {{s -> s.getScore()}} trong {{comparingInt}} chỉ là cách viết ngắn của Comparator trong Java 8 trở lên, bản chất vẫn là Strategy. Ví dụ đời thường: cùng một chiếc máy xay (khung), bạn lắp dao cắt lát hay dao bào (chiến lược) tuỳ món.

### Vì sao các phương án còn lại sai
- **Decorator**: Decorator bọc một đối tượng có cùng interface để thêm trách nhiệm (ví dụ bọc luồng đọc để thêm bộ đệm). Comparator không bọc danh sách và không thêm hành vi vào danh sách; nó thay thế một thuật toán.
- **Singleton**: Singleton đảm bảo một lớp chỉ có một instance duy nhất. Câu này tạo Comparator mới mỗi lần gọi và có thể tạo vô số Comparator khác nhau; số lượng instance không liên quan.
- **Observer**: Observer là quan hệ "một đối tượng phát sự kiện, nhiều đối tượng nghe" (publish/subscribe). Việc sắp xếp không phát thông báo cho ai cả.

> Senior tip: khi phỏng vấn được hỏi "pattern nào trong JDK?", Comparator/Strategy, các lớp Filter InputStream/Decorator và Iterator là ba cái trả lời nhanh và đúng nhất. Luôn nói rõ trục thay đổi: "phần nào cố định, phần nào được thay thế".`
},
{
  id: 'qz-patterns-002',
  topic: 'patterns', level: 'mid',
  q: `Đoạn code dưới đây tạo một luồng đọc file có thêm bộ đệm (buffer) để đọc nhanh hơn:
~~~java
InputStream in = new BufferedInputStream(new FileInputStream("orders.csv"));
~~~
Cách bọc một InputStream trong một InputStream khác như trên là hiện thân của pattern nào trong JDK?`,
  options: [
    'Proxy: BufferedInputStream đứng thay mặt FileInputStream ở xa để kiểm soát truy cập',
    'Decorator: BufferedInputStream bọc FileInputStream cùng interface và cộng thêm khả năng đệm (buffering)',
    'Adapter: BufferedInputStream chuyển giao diện đọc file sang một giao diện không tương thích khác',
    'Factory Method: BufferedInputStream là nhà máy tạo ra FileInputStream'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Decorator — bọc đối tượng cùng interface để cộng thêm hành vi, giữ nguyên cách dùng của client.**

### Vì sao đúng
**Decorator** (trang trí) là pattern bọc một đối tượng bằng một đối tượng khác có cùng interface; lớp bọc thêm hành vi mới rồi chuyển phần việc gốc cho đối tượng được bọc. Ở đây cả {{BufferedInputStream}} và {{FileInputStream}} đều là {{InputStream}}, cùng có các phương thức {{read()}}. Client chỉ việc gọi {{read()}} như thường lệ, không biết bên dưới có mấy lớp bọc. {{BufferedInputStream}} được bọc vào (delegate) cho {{FileInputStream}} và cộng thêm bộ đệm: thay vì mỗi lần đọc lại gọi xuống ổ cứng (chậm), nó đọc một khối lớn vào bộ nhớ rồi phục vụ dần — ví dụ đọc 100.000 dòng hoá đơn, file được nạp theo từng khối 8 KB thay vì từng byte. Đây cũng là lý do JDK đặt tên cả họ là filter stream: {{GZIPInputStream}} (giải nén), {{CipherInputStream}} (mã hoá/giải mã) đều lắp chồng lên nhau được.

### Vì sao các phương án còn lại sai
- **Proxy**: Proxy cũng bọc cùng interface nên rất dễ nhầm, nhưng mục đích của Proxy là kiểm soát truy cập (bảo mật, lười khởi tạo, gọi từ xa, ghi log kiểm soát), còn Decorator cộng thêm tính năng cho đối tượng được bọc. JDK xếp các filter stream này vào Decorator.
- **Adapter**: Adapter chuyển một interface không tương thích sang interface mà client đang chờ. Ở đây hai đầu đều là {{InputStream}}, không có gì phải chuyển đổi.
- **Factory Method**: Factory lo chuyện tạo đối tượng. {{BufferedInputStream}} không tạo ra {{FileInputStream}}; nó nhận một instance có sẵn qua constructor rồi bọc lấy.

> Senior tip: ranh giới Proxy và Decorator là câu hỏi đào sâu rất hay bị hỏi. Chốt bằng mục đích: "thay mặt để kiểm soát" là Proxy, "bọc thêm tính năng" là Decorator. Trong thực tế một lớp có thể làm cả hai, nên khi trả lời hãy nêu mục đích chính trước rồi mới bàn cấu trúc.`
},
{
  id: 'qz-patterns-003',
  topic: 'patterns', level: 'mid',
  q: 'Trang thanh toán cần hỗ trợ nhiều cổng thanh toán (ví điện tử, thẻ ngân hàng, chuyển khoản). Hiện tại khắp codebase đều rải code kiểu nếu loại thanh toán là ví thì tạo đối tượng ví, nếu là thẻ thì tạo đối tượng thẻ... Bạn muốn tập trung việc tạo đối tượng vào một chỗ, client chỉ gọi một hàm và nhận về một interface chung. Đây là tình huống phù hợp với pattern nào?',
  options: [
    'Singleton: đảm bảo chỉ có một cổng thanh toán duy nhất được tạo trong toàn hệ thống',
    'Builder: dựng từng bước một đối tượng thanh toán phức tạp qua nhiều bước gọi liên tiếp',
    'Factory: dùng nhà máy (factory) để tạo đối tượng cổng thanh toán thay vì để client tự new thẳng class cụ thể',
    'Observer: các cổng thanh toán tự đăng ký nhận thông báo khi đơn hàng được đặt'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Factory — tập trung việc tạo đối tượng vào một factory, client chỉ biết interface chung.**

### Vì sao đúng
**Factory** (nhà máy) là nhóm pattern lo chuyện tạo đối tượng: thay vì client tự gọi {{new}} một class cụ thể (và biết tên class đó), client gọi factory như {{PaymentFactory.create(PaymentType.WALLET)}} và nhận về một {{PaymentGateway}}. Thêm một cổng mới (ví dụ VNPT Pay) thì chỉ sửa factory và thêm class cài đặt interface, các chỗ gọi thanh toán không phải sửa. Cái được che giấu ở đây là quyết định "khởi tạo class nào, cần tham số cấu hình nào (API key, endpoint)". Lưu ý thuật ngữ: GoF Factory Method nghiêm ngặt là để lớp con quyết định class cụ thể được tạo; cách làm phổ biến trong code thực tế (một hàm static chọn class theo tham số) thường được gọi là simple factory. Trong phỏng vấn, nói "factory" và nêu rõ cơ chế che giấu việc khởi tạo là đủ, đừng tranh cãi tên gọi chi tiết.

### Vì sao các phương án còn lại sai
- **Singleton**: Singleton chỉ đảm bảo một lớp có đúng một instance. Bài toán này không nói gì về số lượng cổng thanh toán; thực tế phải có nhiều cổng cùng lúc.
- **Builder**: Builder dựng một đối tượng phức tạp từng bước (nhiều tham số tuỳ chọn). Ở đây khó khăn là chọn class nào theo loại, không phải lắp ráp từng phần của một đối tượng.
- **Observer**: Observer xử lý chuyện thông báo sự kiện giữa các đối tượng, không xử lý chuyện tạo đối tượng nào.

> Senior tip: dấu hiệu nên dùng Factory là khi thấy {{new}} một class cụ thể bị lặp ở nhiều nơi hoặc client biết thừa cấu hình khởi tạo. Ngược lại, nếu class đó luôn được tạo cùng một cách ở đúng một nơi, thêm factory chỉ thêm lớp gián tiếp vô ích.`
},
{
  id: 'qz-patterns-004',
  topic: 'patterns', level: 'mid',
  q: `Xem đoạn code tạo một instance duy nhất bằng double-checked locking (khoá hai lần) dưới đây:
~~~java
class Config {
    private static volatile Config instance;

    static Config getInstance() {
        if (instance == null) {
            synchronized (Config.class) {
                if (instance == null) {
                    instance = new Config();
                }
            }
        }
    }
}
~~~
Đây là pattern nào, và vì sao cần cả từ khoá volatile lẫn lần kiểm tra thứ hai bên trong khối synchronized?`,
  options: [
    'Prototype: tạo đối tượng mới bằng cách sao chép (clone) từ một đối tượng mẫu',
    'Builder: volatile giúp các bước dựng đối tượng được nhìn thấy đồng nhất giữa các thread',
    'Adapter: chuyển giao diện của lớp Config sang giao diện khác cho các thread dùng',
    'Singleton: chỉ có một instance duy nhất; volatile bảo đảm an toàn khi đọc ngoài khoá và lần kiểm tra thứ hai tránh tạo instance thứ hai khi hai thread cùng vào khối đồng bộ'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Singleton — một instance duy nhất; volatile và kiểm tra hai lần là để pattern này an toàn khi nhiều thread chạy đồng thời (đa luồng).**

### Vì sao đúng
**Singleton** đảm bảo một lớp chỉ có đúng một đối tượng trong suốt vòng đời chương trình, kèm một điểm truy cập toàn cục qua {{getInstance()}}. Với cấu hình hệ thống (Config) dùng chung cho mọi nơi thì một bản sao duy nhất là hợp lý. Khó khăn xuất hiện khi nhiều thread gọi đồng thời: nếu chỉ kiểm tra một lần rồi tạo, hai thread có thể cùng thấy {{instance == null}} và tạo ra hai đối tượng. Khối {{synchronized}} giải quyết việc tạo, nhưng nó nằm bên trong điều kiện nên vẫn phải kiểm tra lại lần hai trong khoá. Từ khoá {{volatile}} cần thiết vì JVM có thể sắp xếp lại các lệnh khởi tạo của {{new Config()}} (tạo bộ nhớ, khởi tạo trường, gán tham chiếu) — thread khác đọc được tham chiếu chưa kịp khởi tạo xong. {{volatile}} ngăn sắp xếp lại đó và bảo đảm thread đọc ngoài khoá luôn thấy bản đã khởi tạo hoàn chỉnh.

### Vì sao các phương án còn lại sai
- **Prototype**: Prototype tạo đối tượng mới bằng cách clone từ mẫu, mục tiêu là số lượng bản sao linh hoạt — ngược với mục tiêu một instance duy nhất.
- **Builder**: Builder lắp đối tượng phức tạp từng bước. Đoạn này không có bước dựng từng phần; {{volatile}} ở đây liên quan an toàn luồng, không phải để đồng nhất các bước dựng.
- **Adapter**: Adapter chuyển đổi interface không tương thích. Không có interface nào được chuyển đổi trong đoạn code này.

> Senior tip: Singleton tự viết tay là con dao hai lưỡi: nó tạo trạng thái toàn cục (global state) khiến test khó (không thay thế bằng fake được) và giấu phụ thuộc. Trong Spring, bean mặc định đã là singleton do container quản lý, gần như không cần tự viết getInstance. Nếu bắt buộc tự viết trong Java thuần, lựa chọn an toàn và gọn nhất là enum có một phần tử duy nhất.`
},
{
  id: 'qz-patterns-005',
  topic: 'patterns', level: 'senior',
  q: `Một lớp trừu tượng định nghĩa khung xử lý cố định, các lớp con chỉ cài đặt bước khác nhau:
~~~java
abstract class OrderProcessor {
    final void process(Order o) {
        validate(o);
        charge(o);
        save(o);
    }
    abstract void charge(Order o);
}
~~~
Lớp con chỉ viết lại charge (thu tiền) cho từng kênh bán hàng, không được sửa thứ tự validate rồi charge rồi save. Đây là pattern nào?`,
  options: [
    'Template Method: lớp cha định nghĩa bộ khung thuật toán, các bước thay đổi được uỷ quyền cho lớp con qua method trừu tượng',
    'Strategy: client chọn thuật toán thu tiền nhờ truyền vào một đối tượng charge độc lập',
    'Decorator: OrderProcessor bọc một OrderProcessor khác để cộng thêm bước xử lý',
    'Observer: OrderProcessor thông báo cho các listener sau mỗi bước xử lý'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Template Method — khung thuật toán cố định ở lớp cha, từng bước được lớp con cài đặt.**

### Vì sao đúng
**Template Method** là pattern trong đó lớp cha định nghĩa toàn bộ bộ khung (template) của một thuật toán bằng một method (thường đặt {{final}} để không cho ghi đè). Các bước không chung được khai báo trừu tượng và lớp con tự cài đặt. Ở đây {{process}} là khung: kiểm tra dữ liệu, thu tiền, lưu đơn. Chỉ bước {{charge}} khác nhau theo kênh (quẹt thẻ, ví điện tử, COD thu tiền mặt) nên được để lớp con lo. Người dùng template không thể đổi thứ tự các bước — đó là điểm cốt lõi của pattern. Ví dụ trong JDK/Spring: {{JdbcTemplate}} của Spring lo toàn bộ khung truy vấn cơ sở dữ liệu (mở kết nối, chuẩn bị câu lệnh, thực thi, đóng tài nguyên, xử lý ngoại lệ), còn phần riêng của từng nghiệp vụ (map một hàng dữ liệu thành đối tượng) được đẩy ra callback {{RowMapper}} cho người dùng viết.

### Vì sao các phương án còn lại sai
- **Strategy**: Strategy thay thuật toán bằng đối tượng được truyền vào (composition), client là người chọn. Ở đây thay đổi nằm ở lớp con (kế thừa) và khung bị khoá cứng, không truyền đối tượng nào cả.
- **Decorator**: Decorator bọc một đối tượng cùng interface. Mẫu này không bọc OrderProcessor nào cả; nó là quan hệ cha con qua kế thừa.
- **Observer**: Observer phát thông báo cho các bên nghe đã đăng ký. Không có bên nghe nào trong đoạn code này; các bước được gọi tuần tự một cách trực tiếp.

> Senior tip: phân biệt Template Method và Strategy là câu hỏi kinh điển. Chốt một câu: "thay đổi bằng lớp con và khung bị khoá" là Template Method; "thay đổi bằng đối tượng được truyền vào và client chọn" là Strategy. Hai pattern này cũng hay phối hợp: khung cố định ở lớp cha, một bước bên trong lại uỷ cho Strategy.`
},
{
  id: 'qz-patterns-006',
  topic: 'patterns', level: 'senior',
  q: 'Trong Spring, một service được đánh dấu {{@Transactional}} (đánh dấu method/class rằng mọi thao tác dữ liệu trong đó phải thành công hết hoặc rollback hết khi có lỗi) lại không tự mở transaction. Transaction thực tế được mở và đóng bởi một đối tượng đứng trước service, kiểm tra annotation rồi mới gọi tiếp vào service. Cơ chế đứng trước đó là biểu hiện của pattern nào?',
  options: [
    'Decorator: service được bọc thêm khả năng quản lý giao dịch mà client vẫn gọi như service gốc',
    'Proxy: Spring tạo proxy bọc bean, proxy kiểm soát lời gọi và chèn logic mở transaction, commit hoặc rollback vào trước/sau lời gọi',
    'Factory Method: Spring dùng factory để tạo service thay vì để client tự khởi tạo',
    'Singleton: proxy đảm bảo chỉ tồn tại một service trong toàn bộ ứng dụng'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Proxy — đối tượng đứng thay mặt (proxy) kiểm soát lời gọi và chèn logic giao dịch vào trước/sau khi gọi bean thật.**

### Vì sao đúng
**Proxy** là pattern tạo một đối tượng thay mặt có cùng interface với đối tượng thật; client nói chuyện với proxy, còn proxy quyết định có gọi tiếp vào đối tượng thật hay không và làm gì thêm quanh lời gọi đó. Spring AOP (lập trình hướng khía cạnh: tách các mối quan tâm xuyên suốt như giao dịch, bảo mật, log ra khỏi code nghiệp vụ) tạo proxy cho các bean có {{@Transactional}}: khi client gọi method, proxy mở transaction trước, gọi method thật, rồi commit nếu thành công hoặc rollback nếu có ngoại lệ. Client và cả bản thân bean thật đều không biết proxy tồn tại — proxy được Spring chèn vào giữa các bean. Đây là lý do proxy phải xuất hiện "ở giữa": bean thật là đối tượng được bảo vệ sau proxy.

### Vì sao các phương án còn lại sai
- **Decorator**: Decorator cũng bọc cùng interface và cộng thêm hành vi nên về mặt cấu trúc rất giống Proxy (ranh giới này vốn mờ). Điểm khác: Decorator thường do lập trình viên chủ động bọc để cộng tính năng, còn ở đây đối tượng đứng trước do framework tạo ra một cách trong suốt với mục đích kiểm soát truy cập và chèn logic quanh lời gọi. Phân loại @Transactional vào Proxy là cách hiểu chuẩn trong phỏng vấn.
- **Factory Method**: Factory lo việc tạo đối tượng. Proxy ở đây lo việc can thiệp vào lời gọi của một bean đã tồn tại.
- **Singleton**: Phạm vi của bean (singleton hay không) là chuyện Spring quản lý số lượng instance, không liên quan cơ chế mở/đóng transaction.

> Senior tip: lỗi thực tế kinh điển nhất của Proxy trong Spring là gọi nội bộ (self-invocation): bên trong cùng một bean, method A gọi this.methodB() có @Transactional thì proxy bị bỏ qua vì lời gọi không đi qua proxy, transaction không được mở như kỳ vọng. Dấu hiệu nhận biết: dữ liệu ghi nửa chừng khi lỗi. Cách xử lý là tách method ra bean khác hoặc tự inject proxy của chính bean đó.`
},
{
  id: 'qz-patterns-007',
  topic: 'patterns', level: 'senior',
  q: 'Sau khi đơn hàng được đặt thành công, hệ thống cần làm ba việc độc lập: trừ kho, gửi email xác nhận, chấm điểm gian lận. Trong Spring, team phát một sự kiện OrderPlacedEvent và khai báo ba listener bằng {{@EventListener}}; nơi phát sự kiện không biết và không phụ thuộc vào từng listener. Đây là hiện thân của pattern nào?',
  options: [
    'Strategy: mỗi listener là một thuật toán được nơi phát sự kiện lựa chọn và gọi trực tiếp',
    'Decorator: listener bọc quanh sự kiện để cộng thêm hành vi xử lý cho đơn hàng',
    'Observer: một nơi phát (publisher) thông báo cho nhiều bên nghe (subscriber) đã đăng ký; các bên nghe độc lập với nhau và với nơi phát',
    'Adapter: listener chuyển sự kiện OrderPlacedEvent sang một định dạng mà nơi phát hiểu được'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Observer (dạng publish/subscribe) — một nơi phát thông báo cho nhiều bên nghe đã đăng ký, tách biệt hoàn toàn hai phía.**

### Vì sao đúng
**Observer** mô tả quan hệ một–nhiều: một đối tượng (subject/publisher) giữ danh sách các đối tượng quan sát (observer/subscriber) đã đăng ký; khi có sự kiện xảy ra, subject thông báo cho mọi observer. Spring biến thể hoá pattern này thành publish/subscribe: nơi phát chỉ gọi {{ApplicationEventPublisher.publishEvent(...)}} với một event object; container tự tìm mọi method đánh dấu {{@EventListener}} nhận đúng loại event đó rồi gọi từng cái. Thêm một việc hậu xử lý mới (ví dụ cộng điểm khách hàng thân thiết) chỉ cần viết thêm một listener, không sửa nơi phát. Ba listener trừ kho, gửi mail, chấm gian lận không biết sự tồn tại của nhau.

### Vì sao các phương án còn lại sai
- **Strategy**: Strategy là một thuật toán được chọn để thay thế thuật toán khác. Ở đây không có "chọn một trong ba"; cả ba đều chạy và nơi phát không điều khiển trực tiếp từng listener.
- **Decorator**: Decorator bọc đối tượng có cùng interface để cộng hành vi. Listener không bọc sự kiện hay đơn hàng; chúng nhận thông báo độc lập.
- **Adapter**: Adapter chuyển interface không tương thích. Event và listener tương thích sẵn theo cơ chế của framework, không có bước chuyển đổi nào.

> Senior tip: lưu ý quan trọng khi dùng @EventListener trong Spring: mặc định các listener chạy đồng bộ trên cùng thread với nơi phát, nên một listener chậm (gọi API ngoài mất vài giây) sẽ làm chậm cả luồng tạo đơn, và một listener ném ngoại lệ có thể phá luồng chính. Muốn tách riêng thì thêm {{@Async}} (chạy bất đồng bộ trên thread khác) kèm cấu hình thread pool và cơ chế thử lại (retry) cho các việc quan trọng như trừ kho.`
},
{
  id: 'qz-patterns-008',
  topic: 'patterns', level: 'senior',
  q: 'Hệ thống mới của bạn nói chuyện với cổng thanh toán bằng interface tự đặt: method {{pay(BigDecimal amount)}}. Thư viện thanh toán cũ chỉ có interface khác hẳn: {{charge(int amountInCents)}} và ném ngoại lệ riêng. Bạn không sửa được thư viện cũ. Bạn viết một lớp mới “nói” interface của hệ thống mới, bên trong dịch số tiền và gọi sang thư viện cũ. Lớp mới này là pattern nào?',
  options: [
    'Facade: lớp mới làm mặt tiền đơn giản che đi độ phức tạp của cả một phân hệ thanh toán gồm nhiều lớp',
    'Decorator: lớp mới bọc cổng thanh toán cũ để cộng thêm tính năng mà vẫn giữ nguyên interface gốc',
    'Proxy: lớp mới đứng thay mặt cổng thanh toán cũ để kiểm soát việc truy cập',
    'Adapter: lớp mới chuyển interface không tương thích của thư viện cũ sang interface mà hệ thống mới đang chờ'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Adapter — lớp chuyển đổi interface không tương thích thành interface mà client đang chờ.**

### Vì sao đúng
**Adapter** giải quyết bài toán "hai interface nói hai thứ tiếng khác nhau": nó cài đặt interface mà client cần, còn bên trong giữ tham chiếu tới đối tượng sẵn có (adaptee) và dịch từng lời gọi sang. Trong ví dụ, lớp adapter nhận {{pay(BigDecimal)}}, dịch số tiền thập phân sang số cent nguyên (nhân 100), gọi {{charge(int)}}, rồi dịch ngoại lệ/nếu có kết quả trả về. Ví dụ đời thường chính là ổ cắm chuyển đổi du lịch: phích cắm vẫn là của bạn, adapter đổi chân cắm cho khớp ổ điện nước ngoài. Trong JDK, {{Arrays.asList}} và {{Collections.list}} là Adapter kinh điển (biến mảng/Enumeration thành List).

### Vì sao các phương án còn lại sai
- **Facade**: Facade che cả một phân hệ nhiều lớp bằng một interface đơn giản, động cơ là "đơn giản hoá". Ở đây chỉ có một đối tượng đích và vấn đề là không tương thích interface, không phải độ phức tạp của phân hệ.
- **Decorator**: Decorator giữ nguyên interface gốc và cộng thêm hành vi. Adapter cố tình đổi interface; nếu interface giữ nguyên thì không cần adapter.
- **Proxy**: Proxy giữ nguyên interface để kiểm soát truy cập tới đối tượng thật. Lớp này không kiểm soát truy cập; nó dịch ngôn ngữ giữa hai interface khác nhau.

> Senior tip: khi phỏng vấn, Adapter thường bị hỏi "khác Facade chỗ nào?". Trả lời gọn: Adapter đổi định dạng của một đầu nối cho khớp, Facade gộp nhiều đầu nối thành một bảng điều khiển đơn giản. Nhiều adapter thực tế kiêm luôn vai trò facade khi thư viện cũ có nhiều lời gọi phải dịch cùng lúc — hãy nêu rõ vai trò chính trước.`
},
{
  id: 'qz-patterns-009',
  topic: 'patterns', level: 'senior',
  q: `Một lớp ReportService trong dự án làm đủ mọi việc: đọc file Excel, tính thuế VAT, lưu kết quả xuống cơ sở dữ liệu, gửi email cho khách hàng và sinh file PDF. Mỗi khi chính sách thuế đổi, quy định gửi mail đổi, hay mẫu PDF đổi, người ta đều phải sửa cùng lớp này và chạy lại toàn bộ test của nó. Lớp này vi phạm nguyên tắc SOLID nào nhất?`,
  options: [
    'SRP (Single Responsibility): một lớp nên chỉ có một lý do để thay đổi, nhưng lớp này ôm nhiều trách nhiệm thuộc nhiều mối quan tâm khác nhau',
    'OCP (Open/Closed): lớp này không cho phép thêm trách nhiệm mới nếu không sửa code cũ',
    'LSP (Liskov Substitution): các lớp con của ReportService không thay thế được lớp cha',
    'ISP (Interface Segregation): ReportService ép client phải phụ thuộc vào một interface quá béo'
  ],
  answer: 0,
  explain: `**Đáp án đúng: SRP — vi phạm nguyên tắc một lớp chỉ nên có một lý do để thay đổi.**

### Vì sao đúng
**SRP** (Single Responsibility Principle) nói rằng một module/lớp nên chịu trách nhiệm đúng một việc, để nó chỉ thay đổi khi đúng việc đó thay đổi. ReportService ở đây trộn ít nhất năm mối quan tâm thuộc năm "người thay đổi" khác nhau: kế toán thay đổi quy tắc thuế, đội vận hành thay đổi cách gửi email, kinh doanh đổi mẫu PDF, đội phân tích đổi định dạng Excel đầu vào. Hệ quả thực tế: bốn team cùng sửa một file gây xung đột merge liên tục, test của thuế phải dựng cả file Excel và hộp thư giả, lỗi gửi mail có thể làm lỗi cả việc tính thuế. Cách sửa: tách thành các lớp có trách nhiệm đơn lẻ (đọc file, tính thuế, lưu trữ, gửi mail, render PDF) và một lớp điều phối mỏng gọi chúng theo thứ tự.

### Vì sao các phương án còn lại sai
- **OCP**: OCP nói về việc thêm tính năng mới ra sao mà không sửa code cũ. Vấn đề ở đây không phải "không thêm được loại mới" mà là một lớp ôm quá nhiều việc sẵn có — đó là SRP.
- **LSP**: LSP nói về lớp con thay thế lớp cha có phá hợp đồng hay không. Câu chuyện không hề liên quan tới kế thừa.
- **ISP**: ISP nói về interface quá béo ép client cài đặt method không dùng. Lớp này không có interface béo nào bị ép cả.

> Senior tip: cách kiểm tra SRP nhanh khi phỏng vấn: hỏi "lớp này thay đổi vì những lý do (actor) nào?". Nếu liệt kê được từ hai actor độc lập trở lên (kế toán, vận hành, kinh doanh) thì đó là smell SRP. Nhưng đừng tách cực đoan thành lớp một method: SRP là tách theo lý do thay đổi, không phải tách theo từng dòng code.`
},
{
  id: 'qz-patterns-010',
  topic: 'patterns', level: 'senior',
  q: `Xem hàm tính phí dịch vụ dưới đây. Cứ thêm một loại khách hàng mới (sinh viên, đối tác...) là phải mở hàm này ra chèn thêm một nhánh if, đồng thời có nguy cơ làm hỏng các nhánh cũ:
~~~java
double fee(String type, double amount) {
    if (type.equals("STANDARD")) return amount * 0.02;
    if (type.equals("VIP"))      return amount * 0.01;
    if (type.equals("STAFF"))    return 0;
    throw new IllegalArgumentException(type);
}
~~~
Đoạn code này vi phạm nguyên tắc nào của SOLID?`,
  options: [
    'SRP: hàm fee kiêm quá nhiều trách nhiệm khác nhau trong cùng một lớp',
    'OCP (Open/Closed): hệ thống đã đóng cứng với việc thêm loại khách mới — mở rộng phải sửa code cũ thay vì thêm code mới',
    'DIP: hàm fee phụ thuộc trực tiếp vào class cụ thể thay vì abstraction',
    'LSP: các loại khách hàng không thay thế được cho nhau khi truyền vào hàm'
  ],
  answer: 1,
  explain: `**Đáp án đúng: OCP — vi phạm nguyên tắc mở cho mở rộng nhưng đóng cho sửa đổi (Open/Closed Principle).**

### Vì sao đúng
**OCP** yêu cầu hành vi của hệ thống mở cho việc mở rộng (thêm trường hợp mới) nhưng đóng cho việc sửa đổi (không đụng code cũ đã đúng). Hàm ở trên làm ngược lại: mỗi loại khách mới buộc phải sửa chính giữa danh sách if, và một lỗi gõ nhầm trong lúc thêm nhánh mới có thể phá vỡ phí của khách VIP đã chạy ổn định ở production. Hướng sửa đúng chuẩn: mỗi loại khách hàng là một Strategy (chiến lược tính phí) cài đặt một interface chung; hàm tính phí chỉ chọn/nhận strategy phù hợp. Thêm loại khách mới = thêm một class mới rồi đăng ký vào bản đồ (map) từ loại sang strategy, đoạn code cũ không bị đụng tới.

### Vì sao các phương án còn lại sai
- **SRP**: Hàm này chỉ làm một việc duy nhất — tính phí — nên trách nhiệm của nó khá gọn. Vấn đề nằm ở trục thay đổi (thêm loại khách), không phải số lượng trách nhiệm.
- **DIP**: DIP nói về phụ thuộc class cụ thể hay abstraction ở các lớp khác nhau. Hàm này không new class cụ thể nào; nhắc tới DIP ở đây là lạc vấn đề.
- **LSP**: LSP là chuyện lớp con có thay thế được lớp cha mà không phá hợp đồng của client không. Chuỗi String type không phải quan hệ kế thừa nên không áp dụng.

> Senior tip: OCP không có nghĩa là cấm mọi lần sửa code. Nó áp dụng cho những trục thay đổi đã biết sẽ lặp lại (nghiệp vụ hay thêm loại mới). Nếu hệ thống chỉ có đúng một loại khách và sẽ không đổi, chuỗi if đơn giản lại dễ đọc và dễ test hơn cả rừng interface. Khi trả lời phỏng vấn, hãy nói cả hai phía: "điểm thay đổi lặp lại thì tách Strategy để đóng code cũ; điểm thay đổi một lần thì giữ code đơn giản".`
},
{
  id: 'qz-patterns-011',
  topic: 'patterns', level: 'senior',
  q: `Một service thanh toán tự khởi tạo các lớp hạ tầng cụ thể ngay trong nội bộ:
~~~java
class CheckoutService {
    private final MySqlOrderRepository repo = new MySqlOrderRepository();
    private final SmtpEmailSender mailer = new SmtpEmailSender();
}
~~~
Muốn viết unit test cho CheckoutService thì buộc phải có cơ sở dữ liệu MySQL thật và máy chủ gửi mail thật. Đoạn code này vi phạm nguyên tắc nào của SOLID?`,
  options: [
    'ISP: CheckoutService bị ép phụ thuộc vào interface chứa nhiều method không sử dụng tới',
    'LSP: MySqlOrderRepository không thay thế được cho các repository khác',
    'DIP: logic nghiệp vụ cấp cao tự gắn cứng với class cụ thể cấp thấp thay vì phụ thuộc vào abstraction và để bên ngoài tiêm (inject) vào',
    'SRP: CheckoutService vừa tính tiền vừa gửi mail trong cùng một lớp'
  ],
  answer: 2,
  explain: `**Đáp án đúng: DIP — phụ thuộc vào abstraction thay vì class cụ thể.**

### Vì sao đúng
**DIP** (Dependency Inversion Principle) gồm hai ý: (1) module cấp cao (nghiệp vụ như CheckoutService) không nên phụ thuộc module cấp thấp (hạ tầng như MySQL/SMTP), cả hai cùng phụ thuộc vào abstraction (interface); (2) abstraction không nên phụ thuộc chi tiết, mà chi tiết phụ thuộc abstraction. Đoạn code tự {{new}} class cụ thể làm ngược cả hai: nghiệp vụ biết cứng tên MySQL và SMTP, muốn đổi sang PostgreSQL hay dịch vụ mail trên mây phải sửa và biên dịch lại chính lớp nghiệp vụ. Hệ quả nhìn thấy ngay: không unit test được vì không thay được bản giả (fake/mock của interface). Cách sửa chuẩn: CheckoutService khai báo phụ thuộc vào interface {{OrderRepository}} và {{EmailSender}}, constructor nhận vào từ ngoài (dependency injection — "tiêm" phụ thuộc, thường do Spring làm). Test truyền bản giả, production truyền bản MySQL/SMTP thật.

### Vì sao các phương án còn lại sai
- **ISP**: ISP là chuyện interface béo ép cài đặt method thừa. Ở đây vấn đề không phải độ béo của interface mà là việc tự new class cụ thể.
- **LSP**: LSP là chuyện lớp con thay thế lớp cha có phá hợp đồng mong đợi của client không. Chưa hề có quan hệ cha con nào bị bàn ở đây.
- **SRP**: Một lớp nghiệp vụ vừa điều phối lưu đơn vừa điều phối gửi mail có thể vẫn là một trách nhiệm "xử lý thanh toán" ở mức điều phối. Điểm vi phạm rõ ràng và có thể chỉ mặt đặt tên trong đoạn code là việc gắn cứng với class cụ thể, tức DIP — có thể tách tiếp các bước thành lớp riêng sau, nhưng đó là bước thứ hai.

> Senior tip: DIP không có nghĩa "lúc nào cũng phải tạo interface cho mọi thứ". Nó đáng giá khi có nhiều hơn một cài đặt thật, hoặc khi cần thay bản giả lúc test — tức là khi sự thay thế thực sự xảy ra. Tạo interface cho một class không bao giờ thay đổi chỉ thêm một lớp gián tiếp. Khi được hỏi, hãy nêu tiêu chí quyết định này thay vì hô khẩu hiệu.`
},
{
  id: 'qz-patterns-012',
  topic: 'patterns', level: 'lead',
  q: 'Một lớp Square (hình vuông) được cho kế thừa từ Rectangle (hình chữ nhật) vì "hình vuông là một hình chữ nhật đặc biệt". Rectangle có hai setter setWidth và setHeight độc lập, và client kỳ vọng: đặt chiều rộng rồi chiều cao thì diện tích bằng width nhân height. Square ghi đè cả hai setter để luôn giữ width bằng height. Client đổi width thành 5 rồi đổi height thành 4 thì diện tích ra 16 thay vì 20. Thiết kế này vi phạm nguyên tắc nào?',
  options: [
    'SRP: Rectangle kiêm nhiệm cả hai trách nhiệm đặt chiều rộng và chiều cao',
    'OCP: thêm loại hình mới buộc phải sửa lớp Rectangle',
    'DIP: Rectangle phụ thuộc vào lớp cụ thể Square',
    'LSP: lớp con Square không thay thế được cho lớp cha Rectangle mà không phá hợp đồng/kỳ vọng của client'
  ],
  answer: 3,
  explain: `**Đáp án đúng: LSP — lớp con không thay thế được lớp cha mà client không nhận ra sự khác biệt.**

### Vì sao đúng
**LSP** (Liskov Substitution Principle) yêu cầu: nếu S là lớp con của T và client đang dùng T, thì việc thay T bằng S không được phá vỡ bất kỳ kỳ vọng nào của client. Hợp đồng ngầm của Rectangle gồm cả bất biến (invariant): chiều rộng và chiều cao độc lập, và hậu điều kiện (postcondition): sau khi setWidth(5) rồi setHeight(4), diện tích phải là 20. Square phá cả hai: nó ép width luôn bằng height nên kết quả cuối phụ thuộc thứ tự gọi setter — hành vi mà client không hề lường trước. Phân biệt quan trọng: "hình vuông là hình chữ nhật" đúng về toán học, nhưng không đúng về lập trình khi Rectangle được định nghĩa là một hình có thể biến đổi tự do hai chiều. Quan hệ kế thừa trong code phải là "thay thế được" chứ không chỉ là "là một phiên bản đặc biệt" trong đời thực.

### Vì sao các phương án còn lại sai
- **SRP**: Rectangle đặt width và height là cùng một trách nhiệm "định hình kích thước", không tích hợp việc lạ nào của actor khác.
- **OCP**: Bài toán không phải thêm loại hình mới phải sửa code cũ. Nó là việc một loại đã có (vuông) thay thế vào vị trí cha mà gây vỡ hành vi.
- **DIP**: DIP nói về hướng phụ thuộc giữa module cấp cao/thấp và abstraction. Ở đây cả hai lớp đều cụ thể và vấn đề nằm trong hợp đồng hành vi.

> Senior tip: hướng sửa thực tế thường là bỏ kế thừa, dùng composition: cả Rectangle và Square cùng cài đặt một interface Shape chỉ có method tính diện tích, hoặc Square tự đứng độc lập không kế thừa Rectangle có setter mutable. LSP cũng là lý do nhiều thiết kế hay gặp bẫy với lớp con ném thêm ngoại lệ mới, thu hẹp input chấp nhận (precondition chặt hơn), hoặc trả kết quả yếu hơn hợp đồng cha đã hứa. Khi phỏng vấn ở mức lead, hãy trả lời bằng ba câu hỏi kiểm tra: lớp con có chặt precondition không, có làm yếu postcondition không, có phá invariant của lớp cha không.`
},
{
  id: 'qz-patterns-013',
  topic: 'patterns', level: 'senior',
  q: 'Cặp ghép pattern — công nghệ nào dưới đây đúng? (Chọn 2)',
  multi: true,
  options: [
    'Comparator — Strategy: thuật toán so sánh được truyền vào và hoán đổi lúc runtime',
    'BufferedInputStream bọc FileInputStream — Proxy: đối tượng đứng thay mặt để kiểm soát truy cập từ xa',
    '@Transactional của Spring — Proxy: proxy bọc bean để mở transaction, commit hoặc rollback quanh lời gọi',
    'JdbcTemplate — Observer: JdbcTemplate thông báo cho RowMapper mỗi khi có một dòng dữ liệu mới'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: 0 (Comparator — Strategy) và 2 (@Transactional — Proxy).**

### Vì sao đúng
- **Comparator — Strategy**: họ thuật toán so sánh được đóng gói thành các đối tượng cài đặt interface Comparator và được truyền vào lúc runtime; khung thuật toán sắp xếp giữ nguyên.
- **@Transactional — Proxy**: Spring tạo proxy bọc quanh bean; proxy kiểm tra annotation, mở transaction trước khi gọi method thật, rồi commit khi thành công hoặc rollback khi có ngoại lệ. Client và bean thật đều không biết proxy tồn tại.

### Vì sao các phương án còn lại sai
- **BufferedInputStream — Proxy**: cặp này ghép sai tên. BufferedInputStream bọc FileInputStream cùng một interface InputStream để cộng thêm khả năng đệm; mục đích là thêm tính năng chứ không phải đứng thay mặt để kiểm soát truy cập. Ghép đúng phải là Decorator.
- **JdbcTemplate — Observer**: JdbcTemplate lo khung truy vấn cố định (mở kết nối, chuẩn bị, thực thi, đóng tài nguyên) và đẩy phần riêng (map một hàng thành đối tượng) ra callback RowMapper của người dùng — đó là Template Method kết hợp callback, không có quan hệ một–nhiều thông báo sự kiện. Observer trong Spring là cặp ApplicationEventPublisher — @EventListener.

> Senior tip: bảng "pattern trong thư viện quen thuộc" là phần ăn điểm rất nhanh trong phỏng vấn: Comparator = Strategy, InputStream lọc = Decorator, JdbcTemplate = Template Method, @Transactional = Proxy, ApplicationEvent = Observer, Iterator = Iterator (tất nhiên). Học theo cặp "công nghệ quen thuộc — pattern" thay vì học định nghĩa suông sẽ nhớ lâu hơn nhiều.`
},
{
  id: 'qz-patterns-014',
  topic: 'patterns', level: 'senior',
  q: `Đoạn hàm dưới đây rút gọn từ một method thật dài khoảng 120 dòng (tên biến gốc là a, b, x, t; các con số 0.15, 100, 30000, 500000 xuất hiện rải rác không có chú thích):
~~~java
double calc(int t, double a, double b) {
    double r = 0;
    if (t == 1) {
        if (a > 100) r = a * 0.15;
        else r = a * 0.05;
    } else if (t == 2) {
        r = b * 0.10;
    }
    if (a > 30000) r = r - 500000;
    return r;
}
~~~
Đoạn code này chứa code smell (dấu hiệu code bẩn) nào rõ nhất? (Chọn 2)`,
  multi: true,
  options: [
    'Dead Code: có đoạn code không bao giờ chạy tới được hoặc biến khai báo rồi bỏ không dùng',
    'Long Method: một method ôm quá nhiều việc trong thân hàm dài, khó đọc, khó test từng phần',
    'Duplicate Code: cùng một khối logic bị sao chép lặp lại ở nhiều chỗ',
    'Magic Number: các con số trần như 0.15, 100, 30000, 500000 không đặt tên nên không biết ý nghĩa nghiệp vụ'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: 1 (Long Method) và 3 (Magic Number).**

### Vì sao đúng
- **Long Method**: thân hàm dài khoảng 120 dòng ôm nhiều quyết định nghiệp vụ — chọn công thức theo loại, kiểm tra ngưỡng, trừ tiền — trong một khối. Hậu quả: không test được một nhánh mà không chạy cả hàm, đọc từ đầu đến cuối mới hiểu, và mỗi người sửa một phần khác nhau dễ xung đột. Thuốc chữa là Extract Method (tách các đoạn thành method có tên nghiệp vụ như tinhPhiTheoLoai, apDungNguongVon).
- **Magic Number**: các hằng số trần 0.15, 100, 30000, 500000 không tự giải thích. 0.15 là thuế suất hay tỷ lệ phí? 30000 là ngưỡng đơn tối thiểu hay hạn mức? Người đọc buộc phải đoán hoặc hỏi tác giả — mà tác giả thường đã nghỉ việc. Thuốc chữa là Replace Magic Number with Constant: đặt tên như VAT_RATE = 0.15, FREE_SHIPPING_THRESHOLD = 100 (đặt tên theo ý nghĩa nghiệp vụ, không theo giá trị).

### Vì sao các phương án còn lại sai
- **Dead Code**: Dead Code là code không bao giờ tới lượt chạy (nhánh không thể đạt được) hoặc biến khai báo thừa không dùng. Đoạn rút gọn này không có nhánh chết rõ ràng; mọi nhánh đều có khả năng chạy khi đầu vào phù hợp.
- **Duplicate Code**: Duplicate Code là cùng một khối logic (ví dụ cùng một đoạn tính thuế 6 dòng) bị copy ở nhiều method. Đoạn này thì ngắn và không lặp khối logic nào; vấn đề là độ dài và số trần, không phải sao chép.

> Senior tip: Long Method và Magic Number thường đi cặp với nhau vì method dài hay chứa nhiều hằng số nghiệp vụ chưa được đặt tên. Khi refactor, ưu tiên tách theo tên nghiệp vụ trước (Extract Method) rồi mới đặt tên hằng số — vì đặt tên hằng số mà chưa hiểu ngữ cảnh tách thì dễ đặt tên sai ý nghĩa. Trong phỏng vấn, nêu được "triệu chứng, tên smell, thuốc chữa" cho từng smell sẽ ghi điểm hơn là chỉ kể tên smell.`
},
{
  id: 'qz-patterns-015',
  topic: 'patterns', level: 'lead',
  q: `Một lớp OrderService ôm trọn mọi việc: tự kiểm tra dữ liệu đơn, tự tính thuế, tự new MySqlOrderRepository để lưu, tự new SmtpEmailSender để gửi mail, tự ghi file log. Team muốn viết unit test cho phần kiểm tra đơn và tính thuế mà không cần đụng cơ sở dữ liệu thật hay máy chủ mail. Hãy chọn 2 nguyên tắc SOLID bị vi phạm rõ nhất trong thiết kế này (Chọn 2).`,
  multi: true,
  options: [
    'SRP: OrderService ôm nhiều trách nhiệm (kiểm tra, tính thuế, lưu trữ, gửi mail, ghi log) thuộc nhiều lý do thay đổi khác nhau',
    'ISP: client bị ép cài đặt một interface quá béo chứa nhiều method không dùng tới',
    'LSP: các lớp con của OrderService không thay thế được lớp cha mà không phá hợp đồng',
    'DIP: OrderService phụ thuộc trực tiếp vào class cụ thể MySqlOrderRepository và SmtpEmailSender thay vì abstraction được tiêm vào'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: 0 (SRP) và 3 (DIP).**

### Vì sao đúng
- **SRP**: OrderService thay đổi vì ít nhất năm lý do độc lập: luật kiểm tra dữ liệu của nghiệp vụ, quy tắc thuế của kế toán, cách lưu trữ của đội hạ tầng, cách gửi mail của đội vận hành, định dạng log của đội quan sát hệ thống. Một "lớp thần" (god class) như vậy khiến bốn team cùng sửa một file, ghép test của nó thành một mớ hỗn hợp và lỗi ở việc gửi mail có thể kéo theo lỗi tính thuế.
- **DIP**: service tự new các class hạ tầng cụ thể nên gắn cứng nghiệp vụ với MySQL và SMTP. Không có interface {{OrderRepository}} / {{EmailSender}} được tiêm vào thì không thể thay bằng bản giả khi test — đúng hệ quả mô tả trong đề (phải có DB thật và mail server thật mới test được).

### Vì sao các phương án còn lại sai
- **ISP**: ISP là chuyện một interface quá béo (nhiều method) ép client phải cài đặt cả method không dùng. Thiết kế này không có interface béo nào; vấn đề là số trách nhiệm bị dồn và phụ thuộc cụ thể, không phải độ béo của interface.
- **LSP**: LSP cần một quan hệ lớp con — lớp cha và câu hỏi lớp con có thay thế được không. Ở đây không hề có kế thừa bị lạm dụng; mọi rắc rối nằm ở việc một lớp làm quá nhiều việc và gắn cứng hạ tầng.

> Senior tip: SRP và DIP rất hay bị vi phạm cùng nhau vì một lớp ôm nhiều việc thường cũng tự ôm luôn cả hạ tầng. Thứ tự gỡ an toàn trong thực tế: trước hết tiêm interface vào để test được bằng fake (DIP), sau đó dựa trên test đã có mới tách dần trách nhiệm (SRP) — có lưới an toàn rồi mới dám phẫu thuật. Trả lời theo thứ tự này cho thấy tư duy refactor ở mức lead, không chỉ liệt kê tên nguyên tắc.`
},
{
  id: 'qz-patterns-016',
  topic: 'patterns', level: 'lead',
  q: 'Bạn là tech lead review thiết kế của team. Trong các đề xuất dưới đây, đề xuất nào thể hiện việc dùng pattern hợp lý (đúng lúc, đúng bài toán)? (Chọn 2)',
  multi: true,
  options: [
    'Luồng xử lý đơn hàng cố định ba bước A rồi B rồi C, không bao giờ thay đổi thứ tự hay thành phần: tạo một Observer registry với năm lớp để quản lý các listener cho từng bước',
    'Phí vận chuyển khác nhau theo vùng miền và chính sách thay đổi liên tục: đóng gói mỗi thuật toán tính phí thành một Strategy, chọn theo vùng lúc runtime, thêm vùng mới thì thêm class mới',
    'Cần chồng thêm đệm (buffer), nén (gzip) và mã hoá lên luồng đọc file có sẵn mà không sửa class gốc, và các lớp này phải lắp/ghép tuỳ ý theo cấu hình: dùng Decorator bọc InputStream theo từng lớp',
    'Chỉ có một nhu cầu in hoá đơn đơn giản, một định dạng duy nhất, không có kế hoạch thêm định dạng: tạo Abstract Factory ba tầng cộng một nhà máy tạo nhà máy để sau này có thể mở rộng'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: 1 (Strategy cho phí vận chuyển theo vùng) và 2 (Decorator cho luồng đọc file).**

### Vì sao đúng
- **Strategy cho phí vận chuyển**: trục thay đổi rõ ràng và lặp lại — mỗi vùng miền là một thuật toán khác nhau, chính sách thay đổi "liên tục" theo lời đề. Đây đúng là đất của Strategy: thêm vùng mới thì thêm một class cài đặt interface tính phí và đăng ký, code cũ không bị đụng tới (tinh thần Open/Closed). Chi phí thêm một lớp gián tiếp được biện minh bằng tần suất thay đổi thật.
- **Decorator cho luồng đọc file**: nhu cầu là chồng nhiều tính năng (đệm, nén, mã hoá) lên cùng một interface InputStream theo tổ hợp tuỳ ý mà không sửa class gốc. Decorator cho phép lắp từng lớp độc lập và ghép mở linh hoạt theo cấu hình — đúng bài toán mà họ filter stream của JDK được thiết kế để giải quyết.

### Vì sao các phương án còn lại sai
- **Observer registry cho luồng cố định ba bước**: không có biến thiên nào để quản lý. Thứ tự A→B→C là cố định và thành phần không đổi, nên ba lời gọi tuần tự trong một method là cách đơn giản, dễ đọc, dễ debug nhất. Bọc thêm registry và năm lớp chỉ thêm gián tiếp, thêm điểm lỗi và thêm thời gian onboarding cho người mới — là over-engineering (lạm dụng thiết kế).
- **Abstract Factory ba tầng cho một định dạng hoá đơn duy nhất**: Kinh nghiệm phổ biến trong ngành là quy tắc "rule of three" — đợi tới khi cùng một biến thiên lặp lại lần thứ ba rồi mới tổng quát hoá bằng pattern. Một định dạng duy nhất và chưa có kế hoạch thêm thì factory ba tầng là trả tiền kiến trúc cho một tương lai chưa chắc tới; khi định dạng thứ hai xuất hiện thật, refactor lúc đó rẻ hơn nhiều so với bảo trì tầng gián tiếp bao năm.

> Senior tip: 'pattern nào cũng có cái giá của nó, hãy chỉ trả giá khi biến thiên đã lặp lại' là câu trả lời ở tầm lead. Trong phỏng vấn, khi được hỏi "bạn sẽ dùng pattern gì cho bài này?", câu trả lời ăn điểm thường có cấu trúc ba phần: vấn đề và trục thay đổi là gì, pattern nào khớp, và vì sao các lựa chọn đơn giản hơn (if/else, gọi thẳng ba bước) chưa đủ. Biết nói pattern này KHÔNG cần dùng cũng là một kỹ năng senior.`
}
);
