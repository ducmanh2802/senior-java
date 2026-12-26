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
},
{
  id: 'qz-patterns-017',
  topic: 'patterns', level: 'mid',
  q: `Một đối tượng đơn hàng có nhiều tham số tuỳ chọn (địa chỉ, ghi chú, mã giảm giá, quà tặng...). Cách tạo dưới đây gọi từng bước rồi chốt bằng build():
~~~java
Order order = new OrderBuilder()
        .customer("An")
        .item("Book", 2)
        .address("Ha Noi")
        .giftWrap(true)
        .build();
~~~
Đây là pattern nào, và nó giải quyết vấn đề gì so với việc gọi một constructor có 7 tham số?`,
  options: [
    'Builder: dựng đối tượng phức tạp từng bước qua chuỗi lời gọi liên tiếp và chốt ở build(); người đọc thấy rõ từng giá trị, tham số tuỳ chọn nào không cần thì bỏ qua, tránh constructor 7 tham số khó đọc và dễ truyền nhầm thứ tự',
    'Factory Method: OrderBuilder là nhà máy được lớp con kế thừa để quyết định tạo loại Order nào',
    'Prototype: đối tượng đơn hàng được tạo bằng cách sao chép (clone) từ một đơn hàng mẫu có sẵn',
    'Singleton: OrderBuilder đảm bảo chỉ tồn tại một đơn hàng duy nhất trong chương trình'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Builder — dựng đối tượng phức tạp từng bước bằng chuỗi lời gọi liên tiếp, kết thúc bằng build().**

### Vì sao đúng
Đặt vấn đề ngược lại: nếu Order có 7 tham số mà 4 tham số là tuỳ chọn, constructor sẽ thành {{new Order("An", 2, "Ha Noi", null, null, "", true)}}. Nhìn vào đống null đó không ai biết đâu là địa chỉ, đâu là mã giảm giá, và nếu truyền nhầm thứ tự hai chuỗi String thì chương trình vẫn biên dịch (dịch được) nhưng chạy sai dữ liệu. Đây thường gọi là telescoping constructor (constructor ống lồng nhiều tham số). **Builder** (người xây dựng) tách việc tạo thành hai pha: pha một, các method như {{customer(...)}}, {{item(...)}}, {{address(...)}} ghi từng giá trị vào builder và trả về chính builder để gọi nối tiếp; pha hai, {{build()}} kiểm tra hợp lệ lần cuối rồi lắp ra đối tượng thật. Tham số tuỳ chọn nào không cần thì không gọi method đó. Ví dụ đời thường: gọi một ly cà phê ở quầy — bạn đọc từng tuỳ chọn "ít đường, thêm đá, ly lớn" rồi nhân viên mới làm ra ly, thay vì phải thuộc lòng một biểu mẫu 7 ô.
Trong Java, {{StringBuilder}} là Builder quen thuộc nhất (nối chuỗi từng đoạn rồi mới {{toString()}}), và Lombok có sẵn annotation {{@Builder}} sinh sẵn lớp builder. JDK 21 cũng có nhiều API dùng kiểu này, ví dụ {{ProcessBuilder}}.

### Vì sao các phương án còn lại sai
- **Factory Method**: Factory lo chuyện chọn class nào để tạo. Ở đây class được tạo luôn là Order, khó khăn là lắp nhiều giá trị vào một đối tượng, không phải chọn loại đối tượng.
- **Prototype**: Prototype tạo đối tượng mới bằng cách clone từ một mẫu. Đoạn code không clone ai cả; nó lắp dữ liệu mới từ đầu.
- **Singleton**: Singleton chỉ cho một instance tồn tại. Mỗi đơn hàng là một instance khác nhau, số lượng không liên quan.

> Senior tip: Builder đáng giá khi đối tượng có nhiều tham số tuỳ chọn hoặc cần kiểm tra hợp lệ tập trung ở bước build(). Ngược lại, một đối tượng chỉ có 2-3 trường luôn bắt buộc thì constructor thường vẫn đơn giản và dễ đọc hơn; thêm Builder lúc đó là thêm code không cần thiết. Khi phỏng vấn, hãy nói bài toán "constructor nhiều tham số, phần lớn tuỳ chọn" rồi mới nêu Builder — người phỏng vấn đánh giá cách bạn chọn công cụ, không chỉ tên pattern.`
},
{
  id: 'qz-patterns-018',
  topic: 'patterns', level: 'mid',
  q: `Bạn viết vòng lặp for-each dưới đây mà không cần biết bên dưới dữ liệu đang được lưu bằng ArrayList (mảng động), LinkedList (danh sách liên kết) hay HashSet (bảng băm). Phần tử được lấy ra từng cái một theo thứ tự duyệt:
~~~java
for (String name : customerNames) {
    System.out.println(name);
}
~~~
Cơ chế ẩn chi tiết cấu trúc bên trong như vậy là pattern nào trong JDK?`,
  options: [
    'Strategy: thuật toán duyệt được truyền vào để hoán đổi lúc runtime tuỳ theo loại danh sách',
    'Iterator: một đối tượng iterator đứng giữa client và cấu trúc dữ liệu nội bộ, cung cấp hasNext() và next() để duyệt tuần tự mà client không cần biết cách lưu trữ bên trong',
    'Observer: danh sách thông báo cho vòng lặp mỗi khi có phần tử mới xuất hiện',
    'Decorator: vòng lặp bọc danh sách để cộng thêm hành vi duyệt có bộ đệm'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Iterator — đối tượng duyệt tuần tự giấu chi tiết cách lưu trữ nội bộ của tập hợp.**

### Vì sao đúng
**Iterator** (vật lặp) tách hai việc: tập hợp lưu trữ dữ liệu bằng cấu trúc nào là việc của tập hợp; thứ tự và cách đi qua từng phần tử là việc của một đối tượng iterator riêng. Trong JDK, mọi collection đều có method {{iterator()}} trả về một {{Iterator}} với ba thao tác chính: {{hasNext()}} (còn phần tử tiếp theo không), {{next()}} (lấy phần tử tiếp theo) và {{remove()}} (xoá phần tử vừa lấy nếu được hỗ trợ). Vòng lặp for-each {{for (String name : names)}} thực chất chỉ là cách viết tắt: trình biên dịch biến nó thành việc xin iterator rồi lặp hasNext/next. Vì vậy cùng một đoạn code duyệt chạy được trên ArrayList (iterator đi theo chỉ số mảng 0, 1, 2...), trên LinkedList (iterator lần theo từng nút nối tiếp) và trên HashSet (iterator quét qua các ngăn của bảng băm), kết quả nhìn từ phía client giống hệt nhau. Ví dụ đời thường: bạn bấm nút "bài tiếp theo" trên trình phát nhạc mà không cần biết thư viện bài hát lưu trên ổ cứng, trên mây hay trên thẻ nhớ theo cấu trúc nào.

### Vì sao các phương án còn lại sai
- **Strategy**: Strategy là thuật toán được truyền vào để hoán đổi. Ở đây không có thuật toán nào được client chọn hoán đổi cả; iterator đi kèm sẵn với từng loại tập hợp.
- **Observer**: Observer là quan hệ phát thông báo một-nhiều khi có sự kiện. Việc duyệt không phát thông báo cho ai; vòng lặp chủ động đi lấy phần tử.
- **Decorator**: Decorator bọc một đối tượng cùng interface để cộng hành vi. Iterator không bọc tập hợp để cộng tính năng; nó thay đổi cách nhìn tập hợp từ "một khối dữ liệu" thành "một dãy phần tử lấy dần".

> Senior tip: bẫy thực tế quen thuộc của Iterator là sửa tập hợp trong lúc đang duyệt: ví dụ xoá phần tử khỏi ArrayList ngay trong vòng for-each sẽ ném {{ConcurrentModificationException}} (ngoại lệ phát hiện sửa đổi đồng thời) ở lần next() kế tiếp, vì iterator phát hiện cấu trúc vừa thay đổi giữa chừng. Cách xử lý đúng là dùng iterator.remove() nếu cần xoá, hoặc duyệt trên một bản sao. Đây là câu đào sâu rất hay gặp sau khi trả lời đúng Iterator.`
},
{
  id: 'qz-patterns-019',
  topic: 'patterns', level: 'mid',
  q: 'Hệ thống hỗ trợ khách hàng có ba tuyến: kỹ thuật viên tuyến 1 xử lý các lỗi đơn giản, không xử lý được thì chuyển tuyến 2, rồi tuyến 3 là kỹ sư cao cấp. Mỗi tuyến tự quyết xử lý yêu cầu hay chuyển tiếp cho tuyến kế tiếp; nơi gửi yêu cầu không cần biết cuối cùng ai xử lý. Đây là pattern nào?',
  options: [
    'Observer: tuyến 1 phát thông báo và cả ba tuyến cùng nhận để tranh nhau xử lý',
    'Strategy: nơi gửi yêu cầu chọn trực tiếp một thuật toán xử lý trong ba thuật toán có sẵn',
    'Chain of Responsibility: yêu cầu đi dọc một chuỗi handler (bên xử lý), mỗi handler hoặc xử lý xong hoặc chuyển cho handler kế tiếp trong chuỗi',
    'Template Method: lớp cha cố định thứ tự xử lý, ba tuyến chỉ cài đặt khác nhau ở một bước con'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Chain of Responsibility — yêu cầu đi qua một chuỗi handler, mỗi handler xử lý hoặc chuyển tiếp.**

### Vì sao đúng
**Chain of Responsibility** (chuỗi trách nhiệm) gom các bên xử lý thành một dãy có thứ tự. Nơi gửi chỉ cần đưa yêu cầu vào đầu chuỗi và không cần biết ai sẽ xử lý cuối cùng. Mỗi handler tự cân nhắc trong phạm vi của mình: xử lý được thì dừng ở đó, không được thì gọi tiếp sang handler kế tiếp. Điểm hay là chuỗi có thể dài ngắn, thêm bớt hoặc đổi thứ tự mà nơi gửi không phải sửa code. Ví dụ đời thường: bạn gọi tổng đài, nhân viên tuyến một nghe và nếu là lỗi đăng nhập đơn giản sẽ xử lý ngay; nếu là lỗi hệ thống phức tạp sẽ chuyển lên kỹ thuật viên tuyến hai, rồi lên kỹ sư cao cấp. Bạn chỉ làm một việc là gọi vào tổng đài. Trong lập trình, các tình huống hợp: phê duyệt chi tiêu theo hạn mức (nhân viên duyệt tới 5 triệu, trưởng phòng tới 20 triệu, giám đốc phần còn lại), chuỗi kiểm tra hợp lệ dữ liệu trước khi lưu, và chuỗi servlet filter trong Java web — mỗi filter kiểm tra một khía cạnh rồi cho request đi tiếp hoặc chặn lại.

### Vì sao các phương án còn lại sai
- **Observer**: Observer thông báo cho tất cả bên nghe cùng lúc. Ở đây yêu cầu đi tuần tự và thường chỉ một tuyến xử lý rồi dừng, không phát cho cả ba cùng tranh nhau.
- **Strategy**: Strategy yêu cầu client chủ động chọn một thuật toán để dùng. Ở đây nơi gửi không chọn tuyến nào cả; quyết định xử lý hay chuyển tiếp nằm trong chuỗi.
- **Template Method**: Template Method cố định bộ khung ở lớp cha và để lớp con cài đặt một bước. Ba tuyến ở đây không cùng kế thừa một khung cố định nào; quan hệ của chúng là đứng nối tiếp nhau trong một chuỗi.

> Senior tip: điểm yếu phải nói kèm khi dùng Chain of Responsibility là yêu cầu có thể đi hết chuỗi mà không ai xử lý (rơi qua đầu bên kia). Thiết kế tử tế luôn thêm một handler cuối mặc định: ghi log, trả lỗi rõ ràng hoặc xử lý theo phương án dự phòng, để yêu cầu không bị mất im lặng. Trong phỏng vấn, nói thêm câu này cho thấy bạn đã nghĩ tới trường hợp biên, không chỉ vẽ đường thẳng đẹp.`
},
{
  id: 'qz-patterns-020',
  topic: 'patterns', level: 'mid',
  q: 'Code nhiều chỗ phải kiểm tra {{if (notifier != null) notifier.send(msg);}} trước khi gửi thông báo. Team tạo một lớp NoOpNotifier cài đặt cùng interface Notifier nhưng method send() không làm gì cả, và những chỗ đáng lẽ trả về null thì trả về một instance NoOpNotifier dùng chung. Client gọi send() thoải mái không cần if null nữa. Đây là pattern nào?',
  options: [
    'Singleton: NoOpNotifier chỉ tồn tại một instance nên đó là toàn bộ ý nghĩa của thiết kế này',
    'Proxy: NoOpNotifier đứng thay mặt hệ thống gửi thông báo thật để kiểm soát truy cập',
    'Factory Method: NoOpNotifier là nhà máy quyết định tạo Notifier thật nào',
    'Null Object: một đối tượng rỗng cài đặt cùng interface nhưng hành vi là không làm gì, thay cho null để client bỏ được các kiểm tra null khắp nơi'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Null Object — đối tượng hành vi rỗng thay thế null, giúp client bỏ kiểm tra null.**

### Vì sao đúng
**Null Object** là pattern tạo ra một đối tượng thật (không phải null) cài đặt cùng interface với các đối tượng bình thường, nhưng mọi method của nó đều không làm gì (no-op) hoặc trả giá trị mặc định vô hại. Thay vì code có chỗ luôn lo "có đối tượng hay không", ta luôn đưa cho client một đối tượng hợp lệ: khi có thông báo thật thì dùng notifier thật, khi không có ai nghe (ví dụ khách hàng tắt thông báo email) thì dùng NoOpNotifier. Client viết thẳng {{notifier.send(msg)}} và chạy được ở cả hai trường hợp. Vì NoOpNotifier không có trạng thái riêng, thường chỉ cần một instance dùng chung (ví dụ hằng số {{INSTANCE}}) cho mọi nơi — nhưng điểm cốt lõi của pattern là hành vi rỗng thay null, không phải chuyện số lượng instance. Ví dụ đời thường: một cửa hàng luôn có sẵn một nhân viên trực quầy "tự phục vụ" để khách không bao giờ gặp quầy trống; nhân viên này không làm gì thêm, khách tự lấy hàng rồi đi.

### Vì sao các phương án còn lại sai
- **Singleton**: Singleton nói về việc một lớp chỉ có một instance. Ở đây instance dùng chung chỉ là hệ quả tiện lợi vì đối tượng rỗng không mang trạng thái; bài toán gốc là loại bỏ kiểm tra null, không phải giới hạn số lượng.
- **Proxy**: Proxy đứng thay mặt một đối tượng thật để kiểm soát truy cập, ghi log hay mở giao dịch. NoOpNotifier không bảo vệ đối tượng thật nào phía sau; nó thay thế hoàn toàn trường hợp "không có đối tượng".
- **Factory Method**: Factory Method lo việc chọn class nào được tạo. Ở đây quyết định "dùng bản thật hay bản rỗng" đúng là có lúc tạo NoOpNotifier, nhưng điều làm nên pattern là hành vi rỗng của bản thân đối tượng đó, không phải cơ chế chọn class.

> Senior tip: Null Object chỉ nên dùng ở nơi "không có gì" là một kết quả hợp lệ của nghiệp vụ (khách tắt thông báo, không có listener nào đăng ký). Nếu null ở đó mang ý nghĩa lỗi dữ liệu (ví dụ đơn hàng không có khách hàng là sự cố), dùng Null Object sẽ nuốt mất lỗi và để lỗi chạy im lặng tới nơi khác mới vỡ — lúc đó nên ném ngoại lệ rõ ràng thay vì lặng lẽ bỏ qua.`
},
{
  id: 'qz-patterns-021',
  topic: 'patterns', level: 'senior',
  q: `Thử xem thiết kế interface dưới đây:
~~~java
interface Worker {
    void work();
    void eat();
    void sleep();
}

class Robot implements Worker {
    public void work() { /* làm việc */ }
    public void eat()   { throw new UnsupportedOperationException(); }
    public void sleep() { throw new UnsupportedOperationException(); }
}
~~~
Robot bị ép cài đặt hai method vô dụng với nó. Thiết kế này vi phạm nguyên tắc nào nhất?`,
  options: [
    'ISP (Interface Segregation): client và lớp cài đặt không nên bị ép phụ thuộc vào interface béo chứa method mình không dùng; nên tách thành nhiều interface nhỏ theo nhu cầu sử dụng',
    'DIP: Worker là class cụ thể cấp thấp nên Robot phụ thuộc sai hướng vào nó',
    'LSP: Robot là lớp con của Worker nên không thay thế được lớp cha',
    'SRP: interface Worker kiêm quá nhiều trách nhiệm khác nhau trong một lớp'
  ],
  answer: 0,
  explain: `**Đáp án đúng: ISP — interface béo ép người dùng cài đặt cả những method họ không cần.**

### Vì sao đúng
**ISP** (Interface Segregation Principle, nguyên tắc phân tách giao diện) nói: không client nào nên bị ép phụ thuộc vào những method nó không dùng. Interface Worker ở trên gộp ba khả năng rất khác nhau — làm việc, ăn, ngủ — thành một khối. Con người dùng đủ ba, nhưng Robot chỉ dùng được một, kết quả là nó phải cài đặt eat() và sleep() bằng cách ném ngoại lệ, tức là ký một hợp đồng mà nó không thực hiện được. Hệ quả thực tế: bất kỳ code nào cầm một Worker và gọi eat() lên Robot sẽ vỡ runtime (lỗi lúc chạy) dù trình biên dịch vẫn cho qua, vì biên dịch chỉ biết Robot có đủ method, không biết method đó dùng được hay không. Cách sửa đúng tinh thần ISP: tách thành các interface nhỏ theo từng khả năng — {{Workable}} chỉ có work(), {{Eatable}} chỉ có eat(), {{Sleepable}} chỉ có sleep() — rồi con người cài cả ba, Robot chỉ cài Workable. Code xử lý robot họ chỉ phụ thuộc vào Workable. Ví dụ đời thường: một biểu mẫu bắt mọi khách hàng điền cả mục "công ty bảo hiểm ô tô" kể cả người đi bộ — người không liên quan bị ép trả lời một câu không thuộc về mình.

### Vì sao các phương án còn lại sai
- **DIP**: DIP nói về hướng phụ thuộc giữa module cấp cao và abstraction. Ở đây hướng phụ thuộc không sai; vấn đề là interface chứa thừa method.
- **LSP**: LSP nói về lớp con thay thế lớp cha có phá kỳ vọng của client không. Robot không phải lớp con của một lớp Worker cụ thể nào; nó cài một interface quá béo. Nếu giữ interface béo thì hậu quả trông giống LSP, nhưng gốc rễ để chữa là tách interface (ISP) — tách xong vấn đề tự biến mất.
- **SRP**: SRP nói về số lý do thay đổi của một lớp. Vấn đề ở đây không phải Worker làm nhiều việc, mà là interface không phân tách theo người dùng.

> Senior tip: dấu hiệu nhận biết ISP nhanh nhất là thấy lớp cài đặt method bằng thân rỗng hoặc ném UnsupportedOperationException, và thấy client chỉ dùng 1-2 method trong một interface có cả chục method. Trong Spring thực tế, các interface phục vụ nhiều loại client (ví dụ một service facade ôm cả đọc, ghi, xoá, xuất báo cáo) rất dễ béo theo thời gian; khi thêm method mới vào, hãy tự hỏi "mọi client hiện tại có cần method này không" trước khi thêm.`
},
{
  id: 'qz-patterns-022',
  topic: 'patterns', level: 'senior',
  q: `Một method tính phí vận chuyển nằm trong lớp OrderService, nhưng thân hàm gần như không dùng dữ liệu của chính OrderService mà liên tục đào sâu qua các getter của đối tượng khác:
~~~java
double shippingFee(Order o) {
    String city = o.getCustomer().getAddress().getCity();
    double rate = o.getCustomer().getMembership().getDiscountRate();
    double weight = o.getParcel().getWeightKg();
    return weight * zoneRate(city) * (1 - rate);
}
~~~
Đoạn code này mang code smell (dấu hiệu code bẩn) nào rõ nhất?`,
  options: [
    'Data Clumps: các nhóm dữ liệu đi cùng nhau chưa được gom thành một đối tượng',
    'Feature Envy: method thèm dữ liệu của đối tượng khác — nó đào sâu qua nhiều getter của Customer/Address/Parcel hơn là dùng dữ liệu của chính mình, nên logic nên được chuyển sang đối tượng sở hữu dữ liệu đó',
    'Long Parameter List: method có quá nhiều tham số đầu vào',
    'Dead Code: có đoạn code không bao giờ chạy tới được'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Feature Envy — method sử dụng quá nhiều dữ liệu của đối tượng khác thay vì của chính nó.**

### Vì sao đúng
**Feature Envy** (ghen tị tính năng, một thuật ngữ ví von) mô tả tình huống: một method hoạt động chủ yếu trên dữ liệu của lớp khác, đào qua chuỗi getter dài như {{getCustomer().getAddress().getCity()}}. Ba dấu hiệu cùng xuất hiện ở đây: method chỉ dùng một mình dữ liệu của Order, Parcel và Customer; nó hỏi dữ liệu thay vì nhờ chính đối tượng đó tự tính; và khi cấu trúc nội bộ của Customer đổi (ví dụ Address tách thành cấu trúc mới), mọi method kiểu này khắp nơi đều phải sửa. Nguyên tắc đối ngược được nhắc nhiều trong phỏng vấn là "tell, do not ask" (hãy bảo đối tượng làm việc, đừng hỏi lấy dữ liệu ra rồi tự xử lý): thay vì lấy city và discountRate ra ngoài để tính, hãy chuyển logic tính phí vào đúng đối tượng nắm dữ liệu — ví dụ method {{shippingZone()}} nằm ngay trong Address, hoặc {{discountRate()}} nằm trong Membership — còn OrderService chỉ gọi một lời gọi ngắn gọn. Khi đó thay đổi cấu trúc trong Customer chỉ sửa trong chính Customer.

### Vì sao các phương án còn lại sai
- **Data Clumps**: Data Clumps là các trường dữ liệu luôn xuất hiện cùng nhau (ví dụ bộ bốn street/city/zip/country) cần gom thành một đối tượng. Ở đây vấn đề không phải nhóm trường đi cùng nhau mà là method đang chạm vào ruột của đối tượng khác.
- **Long Parameter List**: Method này chỉ có một tham số. Vấn đề nằm trong thân hàm, không phải ở danh sách tham số.
- **Dead Code**: Mọi dòng đều có khả năng chạy và đều ảnh hưởng kết quả. Đây là code sống nhưng đặt sai chỗ, không phải code chết.

> Senior tip: không phải mọi lần gọi getter sang đối tượng khác đều là Feature Envy. Một lớp điều phối (orchestrator) như OrderService hợp lệ khi nó phối hợp nhiều đối tượng cấp cao bằng lời gọi có tên nghiệp vụ rõ ràng. Feature Envy thực sự xuất hiện khi method đào sâu vào dữ liệu thô qua nhiều tầng getter rồi tự tính toán trên dữ liệu thô đó. Khi phỏng vấn, hãy nêu cả ranh giới này: chuyển những phép tính thuần về dữ liệu của đối tượng sang cho chính đối tượng đó, giữ lớp điều phối ở mức gọi các thao tác có tên nghiệp vụ.`
},
{
  id: 'qz-patterns-023',
  topic: 'patterns', level: 'senior',
  q: 'Trong hệ thống, email của khách được lưu là String, số điện thoại là String, số tiền là double. Việc kiểm tra định dạng email (chứa ký tự @, có đuôi miền hợp lệ...) bị chép tay ở sáu nơi khác nhau; đã có lần truyền nhầm email vào tham số điện thoại mà chương trình vẫn biên dịch và chạy sai đến khi gửi mail thất bại mới phát hiện; số tiền dùng double gây sai số làm tròn (0.1 + 0.2 không bằng đúng 0.3). Vấn đề gốc rễ và hướng sửa nào đúng nhất?',
  options: [
    'Magic Number: các con số trần trong code chưa được đặt tên thành hằng số có ý nghĩa',
    'Long Method: các method kiểm tra quá dài nên cần tách nhỏ ra',
    'Primitive Obsession: dùng kiểu nguyên thuỷ (String, double) thay cho khái niệm nghiệp vụ; sửa bằng cách tạo value object như Email, PhoneNumber, Money đóng gói luôn việc kiểm tra hợp lệ và bất biến vào một chỗ',
    'Duplicate Code: chỉ cần trích đoạn kiểm tra email trùng lặp thành một method dùng chung là đủ'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Primitive Obsession — thay khái niệm nghiệp vụ bằng kiểu nguyên thuỷ; sửa bằng value object đóng gói kiểm tra hợp lệ.**

### Vì sao đúng
**Primitive Obsession** (ám ảnh nguyên thuỷ) là thói quen dùng trực tiếp các kiểu nguyên thuỷ và String của ngôn ngữ để biểu diễn khái niệm nghiệp vụ có quy tắc riêng: Email là String, PhoneNumber là String, Money là double hay long. Ba hệ quả trong đề đều sinh ra từ gốc này. Một, quy tắc hợp lệ không có nhà riêng nên phải chép tay ở mọi nơi cần kiểm tra, và mỗi nơi chép một kiểu. Hai, vì email và điện thoại cùng là String xuyên suốt nên trình biên dịch không thể phát hiện truyền nhầm — lỗi chỉ lộ ra muộn ở tầng dưới. Ba, double là số thực nhị phân xấp xỉ nên cộng tiền gây sai số làm tròn khó chịu. Hướng sửa là **value object** (đối tượng giá trị): một lớp nhỏ bất biến (không sửa được sau khi tạo) đóng gói giá trị kèm quy tắc của nó — {{Email}} tự kiểm tra định dạng ngay trong constructor, {{Money}} dùng BigDecimal và không bao giờ ở dạng âm tuỳ theo quy tắc nghiệp vụ, {{PhoneNumber}} chuẩn hoá định dạng. Từ đó dữ liệu không hợp lệ không tồn tại được trong hệ thống, và truyền nhầm email vào chỗ điện thoại sẽ bị trình biên dịch chặn ngay vì hai kiểu khác nhau.

### Vì sao các phương án còn lại sai
- **Magic Number**: Magic Number là con số trần không đặt tên như 0.15 hay 30000. Đề bài nói về kiểu dữ liệu và kiểm tra hợp lệ, không phải con số không tên.
- **Long Method**: Các method kiểm tra có thể dài thật, nhưng tách method chỉ giải quyết độ dài. Truyền nhầm tham số cùng kiểu và sai số double vẫn còn nguyên vì gốc là kiểu nguyên thuỷ.
- **Duplicate Code**: Đoạn kiểm tra bị chép sáu nơi đúng là trùng lặp, trích thành method dùng chung sẽ đỡ một phần. Nhưng phương án này chỉ chữa triệu chứng: email vẫn là String nên vẫn truyền nhầm được, tiền vẫn là double nên vẫn sai số. Gốc rễ là khái niệm nghiệp vụ chưa có kiểu riêng của nó.

> Senior tip: ranh giới thực tế của value object là đặt ở tầng dữ liệu dùng trong nội bộ hệ thống và biên vào/ra (DTO ở API biên, đối tượng miền bên trong), không phải bọc mọi String trên đời thành class. Tiêu chí quyết định: khái niệm đó có quy tắc hợp lệ riêng, có bất biến phải giữ, và có từng bị truyền nhầm hay xử lý sai chưa. Nếu cả ba cùng đúng thì tạo value object là đáng tiền; nếu chỉ là nhãn String tự do không quy tắc thì giữ String cho đơn giản.`
},
{
  id: 'qz-patterns-024',
  topic: 'patterns', level: 'senior',
  q: `Ba method khác nhau trong dự án đều chứa đoạn kiểm tra gần như giống hệt nhau (đã rút gọn):
~~~java
void validateOrder(Order o) {
    if (o.getName() == null || o.getName().isBlank())
        throw new IllegalArgumentException("name required");
    if (o.getQuantity() <= 0)
        throw new IllegalArgumentException("quantity > 0");
    // ... thêm vài dòng kiểm tra nữa
}

void validateCustomer(Customer c) {
    if (c.getName() == null || c.getName().isBlank())
        throw new IllegalArgumentException("name required");
    if (c.getQuantity() <= 0)
        throw new IllegalArgumentException("quantity > 0");
    // ... thêm vài dòng kiểm tra nữa
}
~~~
Đoạn code này chứa code smell nào rõ nhất?`,
  options: [
    'Dead Code: có đoạn code không bao giờ được thực thi',
    'Feature Envy: method đào sâu vào dữ liệu của đối tượng khác qua chuỗi getter',
    'Long Parameter List: method nhận quá nhiều tham số',
    'Duplicate Code: cùng một khối logic kiểm tra bị sao chép ở nhiều method; sửa bằng cách trích thành một method kiểm tra dùng chung để chỉ còn một nguồn sự thật'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Duplicate Code — cùng một logic bị sao chép nhiều nơi, cần trích thành một method dùng chung.**

### Vì sao đúng
**Duplicate Code** (code trùng lặp) là smell dễ nhận ra nhất: cùng một khối logic xuất hiện ở nhiều chỗ thay vì tồn tại ở một chỗ và được gọi lại. Ở đây logic kiểm tra chuỗi tên không rỗng và số lượng lớn hơn 0 bị chép trong validateOrder, validateCustomer và như đề mô tả còn ở một nơi nữa. Cái hại không nằm ở việc gõ phím thừa, mà ở chỗ sự thật bị chia làm nhiều bản: khi nghiệp vụ đổi quy tắc (ví dụ tên khách tối thiểu 2 ký tự, hoặc thông điệp lỗi đổi cho đồng bộ màn hình), người sửa phải nhớ sửa đủ mọi bản sao. Quên một bản là hệ thống có hai "sự thật" khác nhau — một chỗ cho qua đơn, chỗ kia chặn lại — và lỗi kiểu này thường lộ ra trên production chứ không lộ trong test của từng method riêng lẻ. Hướng sửa chuẩn là Extract Method (trích xuất method): đưa khối kiểm tra chung thành một method như {{requireValidName(String)}} và {{requirePositiveQuantity(int)}}, các method validate chỉ gọi lại. Từ đó quy tắc chỉ sống ở một nơi.

### Vì sao các phương án còn lại sai
- **Dead Code**: Mọi đoạn kiểm tra đều chạy khi method validate được gọi. Đây là code sống bị nhân bản, không phải code chết.
- **Feature Envy**: Feature Envy là method đào qua dữ liệu của đối tượng khác. Các method này đúng là đang đọc dữ liệu của Order/Customer, nhưng điểm nổi bật trong đề là cùng một logic lặp lại y hệt ở nhiều nơi — đó là trùng lặp.
- **Long Parameter List**: Mỗi method chỉ nhận một tham số. Vấn đề nằm trong thân hàm bị sao chép, không phải danh sách tham số.

> Senior tip: quy tắc kinh nghiệm hay được nhắc là rule of three (quy tắc con số ba): lần trùng thứ nhất chịu đựng được vì chưa chắc sẽ lặp lại, lần thứ hai bắt đầu cân nhắc trích xuất, tới lần thứ ba gần như chắc chắn nên trích. Trích xuất quá sớm ngay từ lần trùng đầu tiên đôi khi tạo ra abstraction (lớp trừu tượng hoá) sai hướng vì hai bản sao tưởng giống nhưng tiến hoá khác nhau — trích xong lại phải tách ra. Khi phỏng vấn, nêu tiêu chí dừng này sẽ cho điểm cao hơn là hô hào cứ thấy trùng là gom ngay.`
},
{
  id: 'qz-patterns-025',
  topic: 'patterns', level: 'senior',
  q: `Một method tạo phiếu giao hàng có chữ ký dài:
~~~java
void createShipment(String street, String city, String zip, String country,
                    String receiverName, String phone,
                    String note, boolean fragile) { ... }
~~~
Cùng nhóm tham số street, city, zip, country lại xuất hiện y hệt trong createOrder, updateAddress và nhiều hàm khác. Hãy chọn 2 code smell rõ nhất trong thiết kế này (Chọn 2).`,
  multi: true,
  options: [
    'Dead Code: các tham số trong chữ ký là code thừa không bao giờ được dùng',
    'Data Clumps: nhóm dữ liệu street, city, zip, country luôn đi cùng nhau như một cụm khắp hệ thống nhưng chưa được gom thành một đối tượng Address',
    'Feature Envy: createShipment đào sâu vào dữ liệu của đối tượng khác qua chuỗi getter',
    'Long Parameter List: createShipment có quá nhiều tham số (8 tham số), làm lời gọi khó đọc, dễ truyền nhầm thứ tự và khó kiểm tra'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: 1 (Data Clumps) và 3 (Long Parameter List).**

### Vì sao đúng
- **Data Clumps** (đám dữ liệu) mô tả các trường dữ liệu luôn xuất hiện cùng nhau như một cụm: street, city, zip, country không bao giờ đứng một mình mà luôn đi theo bộ bốn, và bộ bốn này lặp lại ở createShipment, createOrder, updateAddress. Dấu hiệu này gần như luôn chỉ ra một khái niệm còn thiếu trong thiết kế — ở đây là Address (địa chỉ). Nếu một ngày địa chỉ cần thêm trường district (quận), phải sửa mọi chữ ký hàm chứa bộ bốn đó, đúng kiểu sửa một khái niệm phải rải khắp hệ thống.
- **Long Parameter List** (danh sách tham số dài) mô tả method có quá nhiều tham số: 8 tham số khiến mỗi lời gọi thành một hàng dài khó đọc, hai tham số cùng kiểu String rất dễ truyền nhầm thứ tự (đổi street với city chương trình vẫn chạy), và thêm một tham số mới là phải sửa mọi nơi gọi.
Hướng sửa cho cả hai cùng một đòn: Introduce Parameter Object (đưa vào đối tượng tham số) — tạo lớp Address đóng gói bộ bốn trường, và nếu cần thì cả một đối tượng yêu cầu giao hàng; chữ ký rút còn kiểu như {{createShipment(Address addr, Receiver receiver, ShipmentOptions opts)}}. Kiểm tra hợp lệ của địa chỉ cũng chuyển vào constructor của Address thay vì chép ở từng hàm.

### Vì sao các phương án còn lại sai
- **Dead Code**: Các tham số đều là dữ liệu thật được dùng để tạo phiếu giao hàng. Đề bài mô tả vấn đề ở hình dạng chữ ký, không có tham số thừa không dùng.
- **Feature Envy**: Feature Envy nằm trong thân method đào vào ruột đối tượng khác. Ở đây dấu hiệu rõ nhất nằm ngay ở chữ ký hàm và sự lặp lại của nhóm tham số giữa các hàm.

> Senior tip: Parameter Object không chỉ rút ngắn chữ ký mà còn cho chỗ đóng gói kiểm tra hợp lệ: Address được tạo thành công là địa chỉ đã hợp lệ, các hàm phía sau khỏi kiểm tra lại. Một bẫy cần tránh là tạo một đối tượng tham số khổng lồ ôm cả chục trường thay vì nhiều đối tượng nhỏ theo khái niệm (Address, Receiver, ShipmentOptions) — gom đúng theo cụm dữ liệu có quan hệ với nhau thì tốt, gom tuỳ tiện thì chỉ đổi hình dạng của vấn đề.`
},
{
  id: 'qz-patterns-026',
  topic: 'patterns', level: 'senior',
  q: `Đơn hàng có trạng thái lưu bằng String: CREATED, PAID, SHIPPED, DELIVERED, CANCELLED. Khắp hệ thống đầy các đoạn rẽ nhánh kiểu nếu trạng thái là PAID thì cho huỷ có hoàn tiền, nếu là SHIPPED thì không cho huỷ... Thêm một trạng thái mới là phải lục tìm và sửa hàng loạt chỗ rẽ nhánh; từng có sự cố cho phép huỷ cả đơn đã giao vì một chỗ thiếu kiểm tra. Pattern nào xử lý đúng bài toán này?`,
  options: [
    'State: mỗi trạng thái là một class riêng cài một interface chung, đối tượng đơn hàng uỷ quyền hành vi (pay, ship, cancel) cho class trạng thái hiện tại và thay class trạng thái khi chuyển trạng thái',
    'Strategy: client chọn một thuật toán trạng thái để truyền vào mỗi lần gọi',
    'Singleton: trạng thái đơn hàng chỉ được tồn tại một giá trị duy nhất trong hệ thống',
    'Observer: đơn hàng thông báo cho mọi nơi nghe mỗi khi trạng thái thay đổi'
  ],
  answer: 0,
  explain: `**Đáp án đúng: State — đóng gói hành vi của từng trạng thái thành class riêng, đối tượng uỷ quyền theo trạng thái hiện tại.**

### Vì sao đúng
**State** (trạng thái) là pattern gom hành vi phụ thuộc trạng thái vào từng class riêng. Mỗi trạng thái — CreatedState, PaidState, ShippedState — cài cùng một interface, ví dụ có các method {{pay()}}, {{ship()}}, {{cancel()}}. Đối tượng Order giữ một tham chiếu tới đối tượng trạng thái hiện tại và mọi thao tác đều uỷ quyền cho nó: đơn ở trạng thái Paid gọi cancel() là hoàn tiền rồi chuyển sang CancelledState; đơn ở trạng thái Delivered gọi cancel() thì PaidState hay DeliveredState tự từ chối theo đúng luật của nó. Thêm trạng thái mới (ví dụ Refunded) thì thêm một class mới, các luật cũ không bị đụng tới. Ví dụ đời thường: máy bán nước — cùng một nút bấm nhưng bấm khi máy hết tiền, khi đang trả hàng sẽ cho kết quả khác nhau; lời giải sạch là để chính "trạng thái của máy" quyết định nút đó làm gì, chứ không rải điều kiện khắp nơi kiểm tra hộ máy. Đây cũng là cách vá sự cố trong đề: điều kiện hợp lệ nằm gọn trong từng class trạng thái, không còn chỗ nào quên kiểm tra vì quên là quên cả một class chứ không phải một nhánh if lẻ.

### Vì sao các phương án còn lại sai
- **Strategy**: Strategy và State trông giống nhau ở chỗ đều đổi đối tượng hành vi lúc chạy, nhưng khác nhau ở ai quyết định đổi: Strategy do client chọn từ bên ngoài; State tự chuyển đổi nội bộ theo vòng đời của chính đối tượng (đơn trả tiền xong tự chuyển sang PaidState), client không chọn trạng thái hộ đơn hàng.
- **Singleton**: Singleton giới hạn số instance của một class. Bài toán này cần nhiều trạng thái cùng tồn tại cho nhiều đơn hàng khác nhau; giới hạn một instance là ngược nhu cầu.
- **Observer**: Observer phát thông báo khi có thay đổi. Thông báo đổi trạng thái có thể hữu ích kèm theo, nhưng nó không giải quyết bài toán chính là hành vi được phép/không được phép khác nhau theo từng trạng thái.

> Senior tip: State là pattern đắt tiền (thêm nhiều class), nên có bậc thang quyết định rõ ràng: ít trạng thái và hành vi gần giống nhau thì enum kèm switch vẫn đủ đọc; khi hành vi các trạng thái bắt đầu khác hẳn nhau và các nhánh if xuất hiện ở nhiều nơi thì mới tách State. Nói thêm ranh giới State và Strategy như trên là câu đào sâu rất kinh điển ở mức senior.`
},
{
  id: 'qz-patterns-027',
  topic: 'patterns', level: 'senior',
  q: 'Một trình soạn thảo cần Undo/Redo (bấm Ctrl+Z để quay lại bước vừa làm). Ngoài ra, các thao tác của người dùng còn được ghi lại thành một dãy để có thể phát lại (replay) khi cần kiểm tra, hoặc xếp hàng chạy sau. Mỗi thao tác được đóng gói thành một đối tượng có method execute() (thực thi) và thường có undo() (hoàn tác). Đây là pattern nào?',
  options: [
    'Memento: đóng gói toàn bộ trạng thái hiện tại của đối tượng để khôi phục lại sau này',
    'Command: đóng gói một yêu cầu/thao tác thành đối tượng riêng có execute(); nơi phát lệnh (nút bấm, menu) không cần biết chi tiết thao tác, và việc xếp hàng, ghi lại, hoàn tác đều làm được trên các đối tượng lệnh này; Runnable trong Java là dạng giản lược của Command',
    'Iterator: trình soạn thảo duyệt qua các thao tác đã làm theo thứ tự',
    'Proxy: nút bấm đứng thay mặt trình soạn thảo để kiểm soát truy cập'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Command — đóng gói yêu cầu thành đối tượng có execute(), từ đó làm được undo, xếp hàng, ghi lại và phát lại.**

### Vì sao đúng
**Command** (lệnh) biến một lời gọi hàm thành một đối tượng: thay vì người dùng bấm nút là sửa trực tiếp vào tài liệu, ta tạo một class lệnh như InsertTextCommand hay DeleteCommand, mỗi lệnh nắm đủ dữ liệu để chạy (execute) và thường để quay lại (undo) — ví dụ lệnh chèn chữ nhớ vị trí và đoạn chữ đã chèn để undo biết xoá đúng đoạn đó. Ba hệ quả tự nhiên xuất hiện: một, nút bấm/menu (invoker, bên phát lệnh) chỉ giữ một danh sách lệnh mà không cần biết lệnh đó làm gì bên trong, giống như công tắc điện không cần biết bóng đèn hãng nào. Hai, trình soạn thảo giữ một ngăn xếp (stack) các lệnh đã chạy để Ctrl+Z lần lượt gọi undo() của lệnh trên cùng. Ba, vì lệnh là đối tượng nên lưu lại được: xếp vào hàng đợi chạy nền, ghi xuống nhật ký để phát lại khi khôi phục sau sự cố, hoặc gom thành macro (chuỗi lệnh chạy một lượt). Trong Java, {{Runnable}} bạn vẫn chạy qua ExecutorService mỗi ngày chính là Command giản lược — một thao tác đóng gói trong run() mà không ai quan tâm nó làm gì bên trong.

### Vì sao các phương án còn lại sai
- **Memento**: Memento chụp toàn bộ trạng thái của một đối tượng (snapshot) để khôi phục sau này. Undo bằng cách chụp ảnh toàn văn bản cũng làm được, nhưng đề bài nhấn vào việc thao tác được đóng gói thành đối tượng có execute() để xếp hàng và phát lại — đó là lãnh địa của Command. Hai pattern hay hợp tác: lệnh chịu trách nhiệm chạy/hoàn tác, còn trạng thái phức tạp thì lệnh dùng Memento hỗ trợ.
- **Iterator**: Iterator duyệt qua các phần tử của một tập hợp. Duyệt danh sách lệnh đã làm là việc phụ qua Iterator, không phải bản chất của thiết kế.
- **Proxy**: Proxy kiểm soát việc truy cập tới đối tượng thật. Nút bấm ở đây không kiểm soát truy cập; nó chỉ phát lệnh ra và không biết lệnh làm gì.

> Senior tip: khi được hỏi tình huống undo/redo, nhiều ứng viên trả lời Memento và vẫn được chấp nhận trong ngữ cảnh một số bài toán, nhưng phân biệt rạch ròi hai pattern theo câu "đối tượng đại diện cho hành động hay cho trạng thái" sẽ ghi điểm rõ: Command đại diện cho hành động có chạy, Memento đại diện cho trạng thái có chụp. Trong hệ thống thật, hàng đợi việc (job queue) và nhật ký phát lại (event replay) đều là ứng dụng Command ở quy mô lớn.`
},
{
  id: 'qz-patterns-028',
  topic: 'patterns', level: 'senior',
  q: 'Trong Spring MVC, mọi HTTP request từ trình duyệt đều đi vào một servlet duy nhất là DispatcherServlet. Nó tìm controller phù hợp với URL, gọi controller, rồi chọn view để hiển thị kết quả. Các controller không tự nhận request thô từ mạng. Cấu trúc một điểm vào duy nhất điều phối mọi request như vậy là hiện thân của pattern kiến trúc nào?',
  options: [
    'Decorator: DispatcherServlet bọc từng controller để cộng thêm tính năng cho controller đó',
    'Repository: DispatcherServlet lưu trữ và truy xuất các controller thay cho cơ sở dữ liệu',
    'Front Controller: một bộ điều khiển mặt trước nhận mọi request, điều phối tới đúng handler (bên xử lý) và tập trung xử lý chung như chọn view, xử lý lỗi cho toàn ứng dụng',
    'Builder: DispatcherServlet dựng từng bước một response HTTP qua chuỗi lời gọi liên tiếp'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Front Controller — một điểm vào duy nhất nhận mọi request và điều phối tới handler phù hợp.**

### Vì sao đúng
**Front Controller** (bộ điều khiển mặt trước) là pattern đưa một điểm vào duy nhất cho mọi request của ứng dụng. Thay vì mỗi controller tự nhận request thô, tự làm mọi việc từ phân tích URL tới vẽ trang, ta có DispatcherServlet đứng ở cửa: nó hỏi HandlerMapping (bộ phận tra bản đồ URL sang controller) xem URL này thuộc controller nào, đưa việc gọi cho HandlerAdapter thực thi, nhận về ModelAndView (dữ liệu kèm tên view), rồi nhờ ViewResolver và chính view hiển thị kết quả. Trước và sau khi gọi controller, các interceptor (bộ chặn can thiệp) còn chen vào làm log, kiểm tra đăng nhập, đo thời gian — tất cả tập trung tại một cửa. Lợi ích chính là nhất quán: xử lý lỗi chung, định dạng trả về, ghi log đều làm một chỗ thay vì mỗi controller chép lại. Ví dụ đời thường: quầy tiếp tân của bệnh viện — mọi bệnh nhân đi qua một cửa, được chỉ đúng phòng khám, hồ sơ được lập theo một mẫu chung; bác sĩ chuyên khoa không phải tự làm thủ tục tiếp đón.

### Vì sao các phương án còn lại sai
- **Decorator**: Decorator bọc một đối tượng cùng loại để cộng hành vi cho riêng đối tượng đó. DispatcherServlet không bọc controller để cộng tính năng; nó điều phối nhiều controller khác nhau từ bên ngoài.
- **Repository**: Repository trừu tượng hoá việc lưu trữ và truy xuất dữ liệu thay cho cơ sở dữ liệu. Bộ phận tra controller theo URL có nét giống tra cứu, nhưng vai trò cốt lõi của DispatcherServlet là điều phối luồng xử lý request, không phải kho lưu trữ.
- **Builder**: Builder lắp một đối tượng phức tạp từng bước. DispatcherServlet không lắp response từng bước theo chuỗi gọi; response được tạo ra từ controller và view mà nó điều phối tới.

> Senior tip: lưu ý thứ tự hai lớp cửa hay bị nhầm: servlet Filter (bộ lọc như bảo mật của Spring Security) chạy trước cả DispatcherServlet — tức Filter là cửa ngoài, Front Controller là cửa trong. Hệ quả thực tế: gọi controller trực tiếp trong unit test mà bỏ qua DispatcherServlet sẽ không có interceptor và filter đi kèm, nên test qua MockMvc (công cụ giả lập web request) mới phản ánh gần đúng hệ thống thật. Biết thứ tự Filter rồi mới Front Controller là điểm cộng khi được hỏi sâu về Spring MVC.`
},
{
  id: 'qz-patterns-029',
  topic: 'patterns', level: 'senior',
  q: 'Trong các thay đổi sau, thay đổi nào giữ nguyên hành vi quan sát được từ bên ngoài (refactoring thuần)? (Chọn 2)',
  multi: true,
  options: [
    'Tách đoạn tính thuế thành method tinhThue(amount) và gọi lại, không đổi công thức tính một chút nào',
    'Đổi thuế VAT từ 10% lên 15% trong hàm tính thuế',
    'Đổi tên biến a, b, x thành amount, rate, tax và trích hằng số VAT_RATE thay cho số trần 0.15',
    'Thêm quy tắc mới: khách VIP được miễn phí vận chuyển'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: 0 (tách method tính thuế, giữ nguyên công thức) và 2 (đổi tên biến và trích hằng số).**

### Vì sao đúng
Refactoring (tái cấu trúc) theo định nghĩa kinh điển của Martin Fowler là thay đổi cấu trúc bên trong của code mà không đổi hành vi quan sát được từ bên ngoài: cùng dữ liệu đầu vào, cùng kết quả đầu ra, cùng các tác dụng phụ nhìn thấy được như ghi cơ sở dữ liệu hay ném ngoại lệ ở đúng chỗ. Tách một đoạn thành method riêng (Extract Method) không đổi công thức là refactoring mẫu mực: code dễ đọc hơn vì đoạn tính thuế có tên nghiệp vụ, dễ test riêng hơn, nhưng khách hàng gọi hàm tính tổng vẫn nhận đúng số tiền cũ. Tương tự, đổi tên biến từ a, b, x thành amount, rate, tax và trích hằng số {{VAT_RATE = 0.15}} thay số trần là thay đổi cách viết, không thay đổi giá trị nào được tính — cũng là refactoring thuần.

### Vì sao các phương án còn lại sai
- **Đổi VAT từ 10% lên 15%**: Đây là thay đổi hành vi nghiệp vụ (khách phải trả nhiều tiền hơn), dù sửa đúng một con số. Nó cần được nhìn nhận là thay đổi chức năng: phải có nghiệp vụ duyệt, có test kỳ vọng mới, và không bao giờ gọi là refactoring thuần.
- **Thêm miễn phí vận chuyển cho khách VIP**: Đây là tính năng mới làm đổi kết quả cho một nhóm khách. Dù động cơ tốt, nó vẫn là thay đổi hành vi chứ không phải sắp xếp lại code.

> Senior tip: kỷ luật vàng khi refactor hệ thống đang chạy là tách hai loại thay đổi thành hai đợt riêng biệt: đợt một refactor thuần (code có thể dài nhưng kết quả y hệt, test cũ xanh hết), đợt hai mới đổi hành vi. Trộn cả hai trong một đợt là tự mình xoá khả năng trả lời câu hỏi "lỗi mới xuất phát từ việc sắp xếp lại code hay từ quy tắc mới". Refactoring an toàn đứng trên một điều kiện: có test bao phủ hành vi hiện tại để so sánh trước và sau — không có test thì mỗi lần refactor là một lần đánh cược.`
},
{
  id: 'qz-patterns-030',
  topic: 'patterns', level: 'lead',
  q: 'Hãy đánh giá các cặp ghép pattern — công nghệ dưới đây. Chọn 2 cặp đúng. (Chọn 2)',
  multi: true,
  options: [
    'JdbcTemplate của Spring — Template Method: JdbcTemplate lo khung truy vấn cố định (mở kết nối, chuẩn bị câu lệnh, thực thi, đóng tài nguyên, dịch ngoại lệ sang ngoại lệ Spring), phần riêng của từng nghiệp vụ (biến một hàng dữ liệu thành đối tượng) được đẩy ra callback RowMapper cho người dùng viết',
    '@EventListener của Spring — Decorator: listener bọc quanh sự kiện để cộng thêm hành vi xử lý cho đối tượng sự kiện',
    'Iterator trên Collection của JDK — Observer: iterator quan sát tập hợp và thông báo cho vòng lặp mỗi khi có phần tử mới',
    'FactoryBean trong Spring — Factory: FactoryBean là một bean đặc biệt tự tạo ra bean sản phẩm khác, method getObject() trả về đối tượng được tạo (ví dụ SqlSessionFactory trong tích hợp MyBatis-Spring)'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: 0 (JdbcTemplate — Template Method) và 3 (FactoryBean — Factory).**

### Vì sao đúng
- **JdbcTemplate — Template Method**: Đây là biến thể template-callback mà Spring ghi rõ trong tài liệu. Khung thuật toán truy vấn (template) được JdbcTemplate giữ cố định: lấy kết nối từ pool, prepare statement, thực thi, đóng mọi tài nguyên, và dịch ngoại lệ của JDBC sang hệ ngoại lệ của Spring. Bước thay đổi theo nghiệp vụ — một hàng dữ liệu được biến thành đối tượng Java thế nào — JdbcTemplate uỷ cho callback {{RowMapper}} do người dùng viết. Khung cố định cộng một bước uỷ quyền ra ngoài chính là tinh thần Template Method, chỉ khác là bước thay đổi được đưa qua callback thay vì lớp con kế thừa.
- **FactoryBean — Factory**: {{FactoryBean}} của Spring là giao diện cho một bean đặc biệt: bản thân nó nằm trong container như một bean bình thường, nhưng nhiệm vụ của nó là tạo ra một bean sản phẩm khác và trả về qua {{getObject()}}. Khi code khác xin bean theo loại của sản phẩm, container gọi FactoryBean để lấy sản phẩm. Tích hợp MyBatis-Spring dùng đúng cách này với SqlSessionFactory: bạn khai {{FactoryBean}} trong cấu hình, phần còn lại của ứng dụng chỉ việc dùng SqlSessionFactory.

### Vì sao các phương án còn lại sai
- **@EventListener — Decorator**: @EventListener là hiện thân của Observer dạng publish/subscribe: nơi phát sự kiện không biết ai nghe, các listener độc lập nhận thông báo. Decorator bọc một đối tượng cùng interface để cộng hành vi; listener không bọc sự kiện nào cả.
- **Iterator — Observer**: Iterator là đối tượng duyệt tuần tự qua tập hợp bằng hasNext()/next(). Observer là quan hệ phát thông báo một-nhiều. Iterator không quan sát tập hợp thay đổi ra sao để thông báo; vòng lặp chủ động kéo phần tử từ iterator.

> Senior tip: bảng ghép "công nghệ quen thuộc — pattern" chỉ ăn điểm khi bạn nói được trục cố định và trục thay đổi của từng cặp, ví dụ JdbcTemplate: khung cố định là vòng đời truy vấn, phần thay đổi là RowMapper. Thuộc tên cặp mà không nói được trục thay đổi là thuộc lòng; nói được trục thay đổi mới là hiểu pattern. Đây cũng là cách trả lời an toàn ở mức lead khi gặp một công nghệ chưa từng thấy: tự hỏi điều gì trong nó cố định với mọi người dùng và điều gì được để lại cho người dùng tuỳ biến.`
},
{
  id: 'qz-patterns-031',
  topic: 'patterns', level: 'lead',
  q: 'Một lớp tính giá đã phình to 800 dòng, không có một test nào, logic rối và không ai trong team dám sửa vì sợ vỡ giá trên production. Business yêu cầu làm sạch lớp này mà không đổi một đồng giá nào đang vận hành. Cách tiếp cận nào ở mức lead là hợp lý nhất? (Chọn 2)',
  multi: true,
  options: [
    'Viết lại toàn bộ từ đầu trong một PR lớn: thay cả cấu trúc lẫn công thức tính, review kỹ rồi deploy thẳng',
    'Thêm characterization tests trước khi refactor: ghi lại kết quả đầu ra hiện tại cho nhiều trường hợp đầu vào thật và trường hợp biên, dùng bộ test đó làm lưới an toàn so sánh trước và sau mỗi bước sửa',
    'Refactor và đổi luôn công thức giá mới trong cùng một đợt để tiết kiệm thời gian, sai thì sửa tiếp trên production',
    'Refactor từng bước nhỏ theo thứ tự an toàn: mỗi bước chỉ tách method hoặc đổi tên một phần, chạy lại toàn bộ test và giữ hành vi, commit riêng từng bước để xảy ra sự cố thì quay lại (revert) được chỉ bước đó'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: 1 (thêm characterization tests trước) và 3 (refactor từng bước nhỏ, mỗi bước có kiểm tra và commit riêng).**

### Vì sao đúng
- **Characterization tests** (test mô tả đặc tính hiện tại) là bộ test ghi lại hành vi code đang có — kể cả khi chưa ai khẳng định hành vi đó đúng nghiệp vụ hay không. Với một lớp 800 dòng không test, đây là việc đầu tiên có ý nghĩa: tập hợp các trường hợp đầu vào tiêu biểu và biên (đơn 0 đồng, đơn vừa chạm ngưỡng giảm giá, khách VIP, mã khuyến mãi chồng nhau...) và ghi nhận đầu ra hiện tại thành kỳ vọng. Từ đó mỗi bước refactor đều có thước đo khách quan trả lời câu hỏi "có đổi hành vi không" mà không cần tin vào cảm giác của người sửa.
- **Bước nhỏ và commit riêng**: Refactor an toàn đi bằng các bước có thể kiểm chứng độc lập — tách một method, đổi tên một biến, trích một hằng số — mỗi bước chạy lại toàn bộ characterization tests và xanh mới đi tiếp. Vì mỗi bước là một commit riêng, nếu bước nào gây sự cố thì quay lại đúng bước đó (revert) thay vì không dám quay lại cả một đợt sửa lớn. Đây là khác biệt giữa phẫu thuật có kế hoạch và phẫu thuật lúc nửa đêm.

### Vì sao các phương án còn lại sai
- **Viết lại toàn bộ trong một PR lớn**: Viết lại (rewrite) đồng thời thay cấu trúc và công thức trong một đợt là tổ hợp rủi ro nguy hiểm nhất với code không có lưới test: không có mốc so sánh hành vi cũ, reviewer không thể kiểm chứng 800 dòng thay đổi, và khi giá sai trên production sẽ không biết sai ở quyết định nào trong đợt rewrite. Rewrite chỉ hợp lý khi phạm vi nhỏ hoặc có điều kiện bảo đảm đặc biệt, không phải lựa chọn mặc định cho lớp tính giá đang sống.
- **Trộn refactor với đổi công thức**: Đổi công thức giá là thay đổi hành vi có chủ ý. Trộn nó vào đợt làm sạch khiến hai nguồn thay đổi không thể tách bạch khi có sự cố: giá sai là vì quy tắc mới được định nghĩa sai hay vì refactor làm lệch logic cũ? Câu hỏi này không trả lời được thì không rollback (quay lui) gọn được. Hai đợt tách riêng luôn rẻ hơn một đợt trộn.

> Senior tip: thứ tự gỡ rối thực tế cho legacy không test thường là: characterization tests trước, rồi các bước refactor nhỏ có lưới bảo vệ, và chỉ khi cấu trúc đã sạch và được test bao phủ mới cân nhắc đổi hành vi. Khi phỏng vấn ở mức lead, hãy trả lời theo chuỗi điều kiện này — nó cho thấy bạn quản trị rủi ro production, không chỉ thuộc tên kỹ thuật refactor. Cụm từ then chốt nên nói rõ là "không đổi hành vi quan sát được" và "mỗi bước đều quay lại được".`
},
{
  id: 'qz-patterns-032',
  topic: 'patterns', level: 'lead',
  q: 'Mỗi lần nghiệp vụ thêm một khái niệm mới vào đơn hàng (ví dụ thêm trường "mã ưu đãi"), team phải sửa rải rác khoảng 12 class: DTO ở tầng API, lớp mapper, validator, service, câu SQL của repository, mẫu email và cả báo cáo. Một thay đổi nghiệp vụ nhỏ buộc sửa ở nhiều nơi trong hệ thống. Đây là code smell nào?',
  options: [
    'Divergent Change: một lớp thay đổi vì nhiều lý do khác nhau',
    'Lazy Class: một class làm quá ít việc, không biện minh được sự tồn tại của nó',
    'Speculative Generality: thiết kế thừa cho nhu cầu tương lai chưa hề xuất hiện',
    'Shotgun Surgery: một thay đổi mang tính khái niệm buộc phải sửa rải rác ở nhiều class khác nhau'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Shotgun Surgery — một thay đổi khái niệm phải sửa rải rác ở nhiều class.**

### Vì sao đúng
**Shotgun Surgery** (phẫu thuật bằng súng hoa — đạn toả ra khắp nơi thay vì một phát trúng đích) mô tả tình huống ngược với mục tiêu thiết kế tốt: một khái niệm nghiệp vụ nên có một "nhà" duy nhất để khi nó đổi chỉ sửa ở nhà đó. Ở đây khái niệm "mã ưu đãi" không có nhà riêng mà bị rải thành những mảnh nằm trong DTO, mapper, validator, service, SQL và mẫu email; hệ quả là thêm một trường dữ liệu phải mở 12 class ra sửa, mỗi lần sửa đều có nguy cơ sót một chỗ và tạo ra dữ liệu không nhất quán giữa các tầng. Nguyên nhân gốc thường là khái niệm nghiệp vụ chưa được đóng gói thành một đối tượng/domain service có trách nhiệm rõ ràng: mã ưu đãi chỉ sống như vài trường String/int rời rạc được truyền tay qua các tầng. Hướng sửa là thu khái niệm về một chỗ: một value object PromotionCode tự kiểm tra hợp lệ và tự tính phần giảm giá, một domain service chịu trách nhiệm áp dụng ưu đãi, các tầng khác chỉ gọi vào đó thay vì tự biết chi tiết.

### Vì sao các phương án còn lại sai
- **Divergent Change**: Đây là chiều ngược lại của Shotgun Surgery: một class duy nhất thay đổi vì nhiều lý do khác nhau (ví dụ lớp OrderService vừa sửa vì thuế đổi, vừa sửa vì mẫu email đổi, vừa sửa vì quy tắc lưu trữ đổi). Đề bài nói một thay đổi sửa nhiều nơi, không phải một nơi sửa vì nhiều lý do.
- **Lazy Class**: Lazy Class là class làm quá ít việc tới mức không đáng tồn tại (chỉ bọc một method gọi tiếp). Không class nào trong đề bị mô tả như vậy.
- **Speculative Generality**: Speculative Generality là xây sẵn cơ chế cho tương lai chưa tới (interface hooking rỗng, factory ba tầng cho nhu cầu chưa có). Vấn đề ở đây là thiếu đóng gói cho nhu cầu hiện tại, không phải thừa thiết kế cho tương lai.

> Senior tip: có một cách đo Shotgun Surgery rất thực tế trong review: đếm số file bị đụng mỗi khi thêm một khái niệm nghiệp vụ. Nếu con số ấy lặp lại ở mức mười mấy file cho một trường dữ liệu, đó là dấu hiệu khái niệm chưa có nhà. Shotgun Surgery và Divergent Change là cặp đối ngược kinh điển hay bị hỏi chung: một bên là một thay đổi rải khắp nhiều class, một bên là một class gánh nhiều lý do thay đổi — cùng một gốc là ranh giới trách nhiệm chưa được cắt đúng chỗ.`
},
{
  id: 'qz-patterns-033',
  topic: 'patterns', level: 'senior',
  q: `Một bộ tính phí vận chuyển dùng bean dùng chung (singleton) giữ chiến lược tính phí trong một trường có setter:
~~~java
class ShippingCalculator {
    private ShippingStrategy strategy;
    void setStrategy(ShippingStrategy s) { this.strategy = s; }
    double fee(Order o) { return strategy.fee(o); }
}
~~~
Mỗi request HTTP gọi setStrategy(vungMien) rồi fee(o). Khi nhiều request chạy đồng thời, thỉnh thoảng đơn của vùng này bị tính phí theo vùng khác. Cách xử lý đúng nhất theo tinh thần Strategy là gì?`,
  options: [
    'Chuyển sang State: mỗi vùng miền là một trạng thái, đơn hàng tự chuyển sang trạng thái vùng kế tiếp khi cần',
    'Thêm synchronized cho cả setStrategy và fee để hai request không chạy chồng lên nhau',
    'Bỏ trạng thái chiến lược dùng chung: truyền strategy vào từng lời gọi như fee(o, strategy) hoặc chọn chiến lược cục bộ trong method từ một bảng tra bất biến, không để request này ghi đè chiến lược của request khác',
    'Đổi mỗi ShippingStrategy thành Singleton để mỗi vùng chỉ có một instance nên không bị ghi đè'
  ],
  answer: 2,
  explain: `**Đáp án đúng: bỏ trường chiến lược dùng chung có thể bị ghi đè; truyền hoặc chọn chiến lược theo từng lời gọi.**

### Vì sao đúng
**Strategy** tách một họ thuật toán ra các lớp cùng interface để client chọn thuật toán lúc runtime. Nhưng chọn lúc runtime không có nghĩa là phải lưu lựa chọn vào một trường của đối tượng dùng chung. Ở đây ShippingCalculator là bean singleton: cả nghìn request cùng dùng một instance. Request A gọi setStrategy(HA_NOI) rồi bị treo giữa chừng; request B gọi setStrategy(HO_CHI_MINH) ghi đè trường strategy; khi request A chạy tiếp fee(o) thì nó lấy chiến lược của B — đúng triệu chứng "đơn vùng này tính phí vùng khác". Chiến lược tính phí vốn không có trạng thái (stateless), chỉ phụ thuộc đầu vào, nên cách chuẩn là không biến nó thành trạng thái dùng chung: hoặc truyền strategy theo từng lời gọi {{fee(o, strategy)}}, hoặc để method tự tra bảng từ vùng miền ra chiến lược rồi dùng ngay trong phạm vi một request. Mỗi request có lựa chọn riêng nằm trên stack của chính nó, không thread nào đạp lên thread nào.

### Vì sao các phương án còn lại sai
- **Chuyển sang State**: State dành cho hành vi thay đổi theo vòng đời của chính đối tượng, nơi đối tượng tự chuyển trạng thái (đơn hàng từ CREATED sang PAID). Ở đây vùng miền do ngữ cảnh bên ngoài quyết định cho từng request, không phải vòng đời đơn hàng — đúng là đất của Strategy.
- **Thêm synchronized**: Khoá từng method không giữ được tính nguyên tử cho cả cặp setStrategy + fee, vì giữa hai lời gọi khoá đã nhả; request khác vẫn chen vào đổi strategy. Muốn đúng bằng khoá thì phải khoá cả hai lời gọi trong một khối, làm các request nối đuôi nhau và giảm thông lượng, trong khi gốc rễ là trạng thái dùng chung không cần thiết.
- **Đổi chiến lược thành Singleton**: Singleton giới hạn mỗi lớp chiến lược có một instance — điều đó không ngăn trường strategy trên ShippingCalculator bị nhiều request ghi đè lẫn nhau. Vấn đề nằm ở chỗ lựa chọn bị lưu vào chỗ dùng chung, không phải số instance của chiến lược.

> Senior tip: đây là lỗi rất thật khi ghép Strategy với Spring: một bean singleton giữ trường cấu hình thay đổi theo từng request. Quy tắc an toàn là bean singleton chỉ nên giữ trạng thái bất biến sau khi khởi tạo; dữ liệu thay đổi theo request phải đi qua tham số method, biến cục bộ hoặc bean có phạm vi request. Khi phỏng vấn, nói được "Strategy chọn thuật toán từ ngoài, State tự chuyển bên trong" cộng thêm rủi ro trạng thái dùng chung sẽ ăn điểm hơn hẳn chỉ đọc định nghĩa.`
},
{
  id: 'qz-patterns-034',
  topic: 'patterns', level: 'senior', multi: true,
  q: `Một NotificationCenter sống suốt vòng đời ứng dụng (một bean singleton) giữ danh sách listener trong ArrayList và có addListener/removeListener. Mỗi màn hình đăng ký một listener lúc mở nhưng quên gọi removeListener lúc đóng. Hãy chọn 2 nhận định đúng (Chọn 2).`,
  options: [
    'NotificationCenter giữ tham chiếu mạnh tới từng listener nên các màn hình đã đóng vẫn bị giữ trong bộ nhớ; mở/đóng màn hình nhiều lần làm bộ nhớ tăng dần (memory leak)',
    'Thứ tự gọi listener luôn tự động theo độ ưu tiên nghiệp vụ ở mọi cài đặt Observer, nên không cần cơ chế sắp xếp hay khai báo thứ tự nào',
    'Nếu một listener tự gỡ đăng ký ngay lúc đang được thông báo, vòng lặp duyệt thẳng trên ArrayList có thể ném ConcurrentModificationException; cần gỡ an toàn hoặc duyệt trên bản sao',
    'Mọi Observer đều chạy bất đồng bộ trên thread riêng và một listener ném ngoại lệ không bao giờ ảnh hưởng tới các listener khác'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: 0 (rò bộ nhớ do giữ tham chiếu mạnh mà không gỡ đăng ký) và 2 (gỡ listener giữa lúc đang duyệt dễ gây ConcurrentModificationException).**

### Vì sao đúng
- **Rò bộ nhớ (memory leak)**: subject sống lâu giữ một danh sách tham chiếu mạnh tới mọi observer. Màn hình đóng đi nhưng vẫn còn trong danh sách nên không được garbage collector thu hồi; mở/đóng vài trăm lần là hàng trăm màn hình cũ nằm lại trong bộ nhớ, kèm theo mỗi lần phát sự kiện là một loạt lời gọi tới màn hình đã chết. Cách phòng là gỡ đăng ký đúng vòng đời (đóng màn hình, huỷ service) và cân nhắc cơ chế không giữ sống observer, ví dụ weak reference ở phía subject, hoặc dùng cấu trúc sao chép khi phát (copy-on-write) cho danh sách listener.
- **Gỡ giữa lúc đang thông báo**: nếu subject duyệt trực tiếp ArrayList bằng vòng for-each và một listener gọi removeListener (xoá phần tử khỏi chính danh sách đang duyệt), lần next() kế tiếp sẽ ném {{ConcurrentModificationException}} vì iterator kiểm tra cấu trúc đã bị sửa. Cách xử lý phổ biến: duyệt trên bản sao của danh sách (snapshot trước khi thông báo), hoặc ghi nhận yêu cầu gỡ rồi dọn sau vòng lặp.

### Vì sao các phương án còn lại sai
- **Thứ tự tự động theo độ ưu tiên nghiệp vụ**: Observer thuần chỉ đảm bảo mọi observer được thông báo (thường theo thứ tự đăng ký), không có khái niệm "ưu tiên nghiệp vụ" tự sinh ra. Muốn thứ tự phải khai báo rõ, ví dụ trong Spring dùng {{@Order}} cho listener; còn phát đa luồng thì thứ tự thực thi càng không chắc chắn. Vậy phát biểu "luôn tự động ở mọi cài đặt" là sai.
- **Mọi Observer chạy bất đồng bộ trên thread riêng**: Cài đặt mặc định thường gọi observer đồng bộ ngay trên thread của nơi phát sự kiện. Spring {{@EventListener}} mặc định chạy đồng bộ, trừ khi thêm {{@Async}} và cấu hình executor; một listener chậm sẽ làm chậm luồng phát, và một listener ném ngoại lệ có thể phá luồng đó hoặc chặn các listener sau nếu không được xử lý riêng.

> Senior tip: hai lỗi Observer gặp nhiều nhất trên production là quên unsubscribe và listener chậm làm nghẽn luồng phát. Khi thiết kế hệ thống sự kiện, hãy trả lời rõ ba câu: ai chịu trách nhiệm gỡ đăng ký, sự kiện chạy đồng bộ hay qua hàng đợi/bất đồng bộ, và lỗi của một listener thì sao. Trong Spring, các sự kiện giao dịch kiểu {{@TransactionalEventListener}} còn ràng buộc theo pha commit/rollback — biết phân biệt với {{@EventListener}} thường là điểm cộng khi phỏng vấn senior.`
},
{
  id: 'qz-patterns-035',
  topic: 'patterns', level: 'senior', multi: true,
  q: `Đoạn OrderBuilder dưới đây được dùng để tạo Order; nghiệp vụ quy định đơn hàng phải có customer không rỗng và quantity lớn hơn 0:
~~~java
class OrderBuilder {
    private String customer;
    private int quantity;
    private List<String> coupons = new ArrayList<>();
    OrderBuilder customer(String c) { customer = c; return this; }
    OrderBuilder quantity(int q) { quantity = q; return this; }
    OrderBuilder addCoupon(String c) { coupons.add(c); return this; }
    Order build() {
        return new Order(customer, quantity, coupons);
    }
}
~~~
Hãy chọn 2 lỗi thiết kế của đoạn Builder này (Chọn 2).`,
  options: [
    'Builder bắt buộc phải là abstract class và các bước phải trả về void; trả về OrderBuilder để gọi nối tiếp là sai cơ chế Builder',
    'build() không kiểm tra các ràng buộc bắt buộc (customer khác rỗng, quantity lớn hơn 0) nên có thể tạo ra Order vi phạm bất biến (invariant) ngay từ lúc khởi tạo',
    'Lỗi chính là thiếu synchronized cho các method của builder vì một builder luôn được chia sẻ giữa nhiều thread',
    'Order nhận thẳng tham chiếu danh sách coupons của builder: gọi addCoupon sau build() hoặc sửa list từ bên ngoài sẽ làm đổi trạng thái Order đã tạo, nên build() cần sao chép phòng vệ như List.copyOf và Order nên bất biến'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: 1 (build() thiếu kiểm tra ràng buộc, tạo được đối tượng vi phạm bất biến) và 3 (Order bị lộ tham chiếu tới list coupons mutable của builder).**

### Vì sao đúng
- **Thiếu kiểm tra trong build()**: Điểm mạnh lớn nhất của Builder so với constructor nhiều tham số là có một chỗ duy nhất để chốt kiểm tra hợp lệ trước khi đối tượng ra đời. Ở đây {{build()}} trả về Order với customer có thể là null/rỗng và quantity có thể là 0 hoặc âm; các method validate ở tầng service phía sau sẽ phải rải khắp nơi và luôn có nguy cơ sót. Đúng tinh thần Builder là kiểm tra ngay trong build() (hoặc trong constructor của Order và để build() gọi constructor đó): thiếu customer hoặc quantity không dương thì ném IllegalArgumentException. Từ đó có bất biến: một đối tượng Order đã tồn tại nghĩa là nó hợp lệ.
- **Rò tham chiếu danh sách mutable**: {{new Order(customer, quantity, coupons)}} truyền thẳng tham chiếu tới list nội bộ của builder. Sau khi build(), nếu ai đó gọi tiếp {{builder.addCoupon(...)}} hoặc sửa list qua getter của Order, nội dung đơn hàng đã tạo âm thầm thay đổi — phá tính bất biến và gây lỗi rất khó lần. Cách đúng: tạo bản sao phòng vệ khi build ({{List.copyOf(coupons)}}) và khi trả ra ngoài cũng trả bản sao hoặc danh sách không sửa được; nếu có thể, lớp Order nên bất biến hoàn toàn (final fields, không có setter).

### Vì sao các phương án còn lại sai
- **Builder phải abstract và trả void**: Sai hoàn toàn. Builder cụ thể, các method cấu hình trả về chính builder (fluent interface) để gọi nối tiếp như {{new OrderBuilder().customer("An").quantity(2).build()}} chính là cách viết chuẩn và phổ biến; trả void sẽ không nối chuỗi được.
- **Thiếu synchronized**: Builder là đối tượng sống ngắn, sinh ra trong một method của một luồng rồi bỏ đi, không phải tài nguyên dùng chung. Nếu thật sự chia sẻ builder giữa các luồng thì thiết kế nên là tạo builder riêng cho từng luồng thay vì thêm synchronized; đây không phải lỗi thiết kế chính trong đoạn code.

> Senior tip: Lombok {{@Builder}} sinh đúng phần cấu trúc fluent này nhưng không tự kiểm tra ràng buộc — nếu đặt validate trong constructor mà chỉ dùng {{@Builder}} thì vẫn phải để build() gọi constructor (mặc định Lombok làm vậy với @AllArgsConstructor) hoặc viết thêm method build tự kiểm. Một dấu hiệu builder làm chưa tới là cho phép gọi build() xong vẫn dùng tiếp builder cũ chỉnh sửa rồi build() lần nữa; hãy nói rõ builder là dùng một lần cho một đối tượng.`
},
{
  id: 'qz-patterns-036',
  topic: 'patterns', level: 'senior',
  q: `Một team muốn tự động ghi log thời gian của mọi method trên nhiều interface repository (OrderRepository, UserRepository...) bằng một class chung dùng java.lang.reflect.Proxy:
~~~java
OrderRepository repo = (OrderRepository) Proxy.newProxyInstance(
    OrderRepository.class.getClassLoader(),
    new Class<?>[] { OrderRepository.class },
    (proxy, method, args) -> {
        long t0 = System.nanoTime();
        try { return method.invoke(realRepo, args); }
        finally { log(method.getName(), System.nanoTime() - t0); }
    });
~~~
Nhận định nào đúng nhất về cơ chế này?`,
  options: [
    'Đây chắc chắn phải gọi là Decorator chứ không phải Proxy, vì Proxy không được phép cộng thêm hành vi log quanh lời gọi',
    'Đây là Proxy: đối tượng trung gian cùng interface kiểm soát và chèn hành vi quanh lời gọi tới đối tượng thật; JDK dynamic proxy chỉ tạo được cho interface, muốn proxy class cụ thể không có interface phải dùng cơ chế sinh lớp con như CGLIB (Spring dùng cho trường hợp đó)',
    'Cơ chế này proxy được cả lớp final và method final vì Proxy.newProxyInstance sinh ra một lớp con của lớp thật rồi ghi đè method',
    'InvocationHandler chạy trên một thread mới do Proxy tự tạo để tránh chồng lời gọi, nên code trong handler phải được đồng bộ hoá'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Proxy — đối tượng trung gian cùng interface chèn hành vi quanh lời gọi; JDK dynamic proxy chỉ làm việc trên interface.**

### Vì sao đúng
**Proxy** là pattern tạo một đối tượng thay mặt cùng interface với đối tượng thật, để client nói chuyện với proxy còn proxy quyết định làm gì quanh lời gọi (kiểm tra quyền, cache, đo thời gian, mở transaction...). {{Proxy.newProxyInstance}} của JDK sinh động một lớp cài interface được chỉ định (ở đây là OrderRepository); mọi lời gọi method trên object sinh ra đều đi vào {{InvocationHandler}} — code lambda ở trên — nơi ta đo giờ, gọi {{method.invoke(realRepo, args)}} để chuyển tiếp tới đối tượng thật rồi ghi log. Giới hạn quan trọng: JDK dynamic proxy dựa trên interface, nên chỉ proxy được các kiểu khai báo bằng interface; với một lớp cụ thể không cài interface nào, Spring phải chuyển sang proxy kiểu sinh lớp con (CGLIB) — và cách đó cũng không proxy được lớp final, method final hay private.

### Vì sao các phương án còn lại sai
- **Chắc chắn là Decorator vì có log**: Cấu trúc của Decorator và Proxy rất giống nhau (đều bọc cùng interface và chuyển tiếp lời gọi), nhưng thêm hành vi không biến một Proxy thành Decorator. Điểm phân biệt nằm ở mục đích và cách dùng: Decorator cộng dồn tính năng do người viết chủ động ghép tầng, còn Proxy đứng thay mặt để kiểm soát truy cập hoặc chèn hành vi trong suốt (đo thời gian, phân quyền, lazy load, giao dịch) và thường được tạo tự động bởi framework/cơ chế động như ở đây. Một lớp chỉ bọc để đo giờ có thể tranh luận tên gọi, nhưng phát biểu "Proxy không được phép cộng thêm hành vi" là sai.
- **Proxy được lớp final và method final**: JDK dynamic proxy không kế thừa lớp thật; nó sinh một lớp mới cài interface rồi uỷ quyền vào handler. Chính vì vậy nó không đụng tới lớp final; ngược lại CGLIB kế thừa lớp thật nên bị chặn với final class và final method.
- **Handler chạy trên thread mới**: InvocationHandler chạy đồng bộ ngay trên thread đang gọi method của proxy, không tự sinh thread nào. Muốn bất đồng bộ phải do code ở tầng gọi (ví dụ ExecutorService) hoặc framework chủ động bọc thêm.

> Senior tip: ghi nhớ hai cái bẫy của proxy trong thực tế: thứ nhất, gọi nội bộ bên trong cùng bean (method A gọi this.methodB()) không đi qua proxy nên các tính năng chèn quanh method B như @Transactional bị bỏ qua; thứ hai, khi inject theo lớp cụ thể mà bean được tạo bằng JDK dynamic proxy thì sẽ lỗi ép kiểu, phải inject qua interface hoặc buộc Spring dùng proxyTargetClass. Hiểu rõ JDK proxy dựa trên interface còn CGLIB dựa trên kế thừa giúp bạn giải thích được cả hai lỗi này khi phỏng vấn.`
},
{
  id: 'qz-patterns-037',
  topic: 'patterns', level: 'senior',
  q: 'Một module sinh báo cáo có abstract class ReportGenerator với khung generate() cố định (lấy dữ liệu, định dạng, ghi file) và ba lớp con CsvReport, PdfReport, ExcelReport chỉ cài đặt bước định dạng. Nay nghiệp vụ cần mỗi định dạng có thêm hai biến thể: có mã hoá và không mã hoá. Hướng xử lý nào đúng nhất, tránh nhân bùng nổ số lớp?',
  options: [
    'Giữ nguyên Template Method và tạo đủ lớp con cho từng tổ hợp: CsvEncryptedReport, CsvPlainReport, PdfEncryptedReport... vì Template Method luôn là lựa chọn đúng khi có khung cố định',
    'Bỏ hẳn khung ở lớp cha, chép toàn bộ thân generate() vào từng lớp con để mỗi lớp tự lo mọi bước của mình',
    'Biến mỗi định dạng thành một Singleton để giảm số lớp con cần khởi tạo',
    'Giữ khung cố định ở lớp cha hoặc lớp điều phối, tách bước định dạng thành interface Strategy (CsvFormatter, PdfFormatter) truyền vào từ ngoài, còn mã hoá tách thành thao tác độc lập (Strategy hoặc Decorator bọc writer) để hai trục thay đổi không nhân với nhau'
  ],
  answer: 3,
  explain: `**Đáp án đúng: giữ khung cố định nhưng đẩy bước định dạng sang Strategy truyền vào, tách mã hoá thành thao tác độc lập để tránh nhân tổ hợp lớp con.**

### Vì sao đúng
**Template Method** dùng kế thừa để cố định bộ khung: lớp cha viết sẵn thứ tự các bước, lớp con điền phần biến đổi. Nó rất gọn khi chỉ có một trục thay đổi (định dạng). Nhưng khi xuất hiện trục thay đổi thứ hai (mã hoá), kế thừa buộc mỗi tổ hợp phải thành một lớp con: 3 định dạng nhân 2 biến thể thành 6 lớp, thêm định dạng hay kiểu mã hoá mới là số lớp tăng theo phép nhân. Đây là dấu hiệu kinh điển để chuyển trục thay đổi sang **composition**: giữ nguyên khung generate() ở lớp cha (hoặc một lớp điều phối), nhưng thay vì bắt lớp con ghi đè định dạng, khung gọi một {{Formatter}} (Strategy) được truyền vào — CsvFormatter, PdfFormatter — còn việc mã hoá tách thành thao tác bọc quanh writer (một Strategy nữa hoặc Decorator). Khi đó 3 định dạng cộng 2 cách mã hoá chỉ còn 3 + 2 lớp thay vì 3 × 2; tổ hợp nào cũng ghép được lúc cấu hình. Điểm cốt lõi là phân biệt Template Method với Strategy: Template Method để lớp con điền bước trong khung cố định, Strategy để client truyền đối tượng thuật toán vào — và có thể dùng cả hai: khung vẫn là Template Method, bước biến đổi bên trong lại uỷ cho Strategy.

### Vì sao các phương án còn lại sai
- **Tạo đủ lớp con cho từng tổ hợp**: Đây chính là nguyên nhân bùng nổ số lớp (class explosion). Mỗi khi thêm định dạng hoặc kiểu mã hoá mới, số lớp con tăng theo cấp số nhân và nhiều lớp chỉ khác nhau một dòng gọi mã hoá. Thực tế không lâu nữa sẽ có lớp tên kiểu CsvEncryptedWithBomReport rất khó bảo trì.
- **Chép khung generate() vào từng lớp con**: Cách này còn tệ hơn: quy tắc thứ tự các bước (lấy dữ liệu rồi định dạng rồi ghi) bị sao chép ở mọi lớp, sửa thứ tự hay thêm bước chung phải sửa tất cả, mất hẳn lợi ích tái sử dụng của khung.
- **Biến định dạng thành Singleton**: Singleton chỉ kiểm soát số instance của một lớp, không giảm số lớp con cần viết cho các tổ hợp và không giải quyết việc hai trục thay đổi nhân lên nhau.

> Senior tip: khi thấy một lớp trừu tượng có nhiều lớp con đặt tên theo công thức "A + B + C", hãy dừng lại xem có mấy trục thay đổi độc lập. Một trục thì Template Method vẫn ổn; từ hai trục trở lên thì gần như luôn nên chuyển bớt sang composition (Strategy/Decorator). Trong phỏng vấn, câu "Template Method khác Strategy ở đâu" nên trả lời bằng trục thay đổi và cơ chế (kế thừa so với composition) rồi thêm nhận xét chúng bổ sung cho nhau chứ không loại trừ nhau — đó là mức hiểu mà interviewer senior tìm kiếm.`
},
{
  id: 'qz-patterns-038',
  topic: 'patterns', level: 'mid',
  q: 'Hệ thống triển khai trên hai nhà cung cấp mây là AWS và GCP. Mỗi môi trường cần tạo một bộ ba đi cùng nhau: hàng đợi (SQS hoặc Pub/Sub), kho lưu trữ đối tượng (S3 hoặc GCS) và kho bí mật (Secrets Manager hoặc Secret Manager). Code nghiệp vụ chỉ làm việc qua các interface Queue, ObjectStore, SecretStore; cả bộ ba bắt buộc phải cùng một nhà cung cấp, không được trộn SQS với GCS. Hướng thiết kế nào phù hợp nhất?',
  options: [
    'Abstract Factory: một interface CloudFactory với các method createQueue, createObjectStore, createSecretStore; AwsFactory và GcpFactory cài đặt trọn bộ ba, code nghiệp vụ nhận factory rồi tạo các sản phẩm thuộc cùng một họ',
    'Mỗi loại sản phẩm dùng một Factory Method độc lập; từng nơi gọi tự chọn AwsQueue hay GcpQueue theo cấu hình, không cần ràng buộc các sản phẩm cùng nhà cung cấp',
    'Builder: xây từng bước Queue rồi tới ObjectStore, mỗi lớp builder ứng với một nhà cung cấp',
    'Singleton: mỗi nhà cung cấp chỉ tạo đúng một instance dùng chung nên không cần interface cho sản phẩm'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Abstract Factory — một nhà máy trừu tượng tạo ra cả họ sản phẩm liên quan, bảo đảm các sản phẩm cùng một nhà cung cấp.**

### Vì sao đúng
**Abstract Factory** (nhà máy trừu tượng) giải bài toán tạo **họ sản phẩm liên quan**: ở đây họ sản phẩm là bộ ba Queue + ObjectStore + SecretStore của từng nhà cung cấp. Interface {{CloudFactory}} khai báo ba method tạo sản phẩm; {{AwsFactory}} trả về SQS + S3 + Secrets Manager, {{GcpFactory}} trả về Pub/Sub + GCS + Secret Manager. Code nghiệp vụ chỉ biết {{CloudFactory}} và các interface sản phẩm, nhận factory được tiêm vào theo môi trường. Nhờ vậy hai bảo đảm được giữ nguyên: một là client không biết class cụ thể nào đang chạy (đổi nhà cung cấp bằng đổi factory), hai là các sản phẩm lấy từ cùng một factory chắc chắn cùng họ — không thể vô tình trộn SQS với GCS vì không ai gọi thẳng constructor của sản phẩm. Ví dụ đời thường: một bộ đồ nội thất theo phong cách (hiện đại hay cổ điển) gồm ghế, bàn, đèn phải cùng bộ; xưởng sản xuất theo bộ đảm bảo điều đó.

### Vì sao các phương án còn lại sai
- **Factory Method độc lập cho từng sản phẩm**: Factory Method tạo một loại sản phẩm và để lớp con quyết định class cụ thể. Nếu mỗi loại có một factory riêng và nơi gọi tự chọn, chẳng có gì ngăn được việc chọn SQS nhưng lại chọn GCS cho kho đối tượng; đúng cái ràng buộc "cùng nhà cung cấp" mà đề bài yêu cầu bị phá vỡ. Bản thân Abstract Factory cũng thường được cài bằng các Factory Method bên trong từng factory cụ thể, nhưng điểm mấu chốt là một factory chịu trách nhiệm cả họ.
- **Builder**: Builder dựng từng bước một đối tượng phức tạp (nhiều tham số, nhiều phần) rồi chốt bằng build(). Ở đây cần chọn class nào cho ba loại sản phẩm có quan hệ họ hàng với nhau, không phải lắp các phần của một đối tượng.
- **Singleton**: Singleton chỉ giới hạn mỗi lớp có một instance. Nó không giải quyết việc chọn class cụ thể theo nhà cung cấp và cũng không bảo đảm ba sản phẩm cùng họ.

> Senior tip: Abstract Factory hay bị dùng quá tay khi hệ thống chỉ có một họ sản phẩm hoặc chỉ có một sản phẩm mỗi loại — lúc đó Factory đơn giản hoặc constructor tiêm thẳng qua DI là đủ. Nó đáng tiền khi có từ hai họ trở lên và phải giữ tính nhất quán giữa các sản phẩm trong họ. Khi phỏng vấn, hãy nêu tiêu chí "họ sản phẩm phải khớp nhau" thay vì chỉ đọc lại định nghĩa nhà máy trừu tượng.`
},
{
  id: 'qz-patterns-039',
  topic: 'patterns', level: 'senior',
  q: 'Trình soạn thảo cài Undo bằng cách để lớp Editor (originator) mở các method public getContent/setContent, còn lớp History (caretaker) tự giữ một danh sách các chuỗi nội dung cũ rồi gọi setContent để khôi phục. Nhận định nào đúng nhất về pattern Memento?',
  options: [
    'Đây là Memento chuẩn vì History giữ được nội dung cũ; Memento không quan tâm ai đọc được trạng thái bên trong',
    'Memento đúng nghĩa đóng gói ảnh chụp trạng thái trong một đối tượng mà chỉ originator đọc và khôi phục được, còn caretaker chỉ giữ và trả lại snapshot mà không soi vào ruột; cách làm trên để lộ trạng thái nội bộ nên chưa phải Memento đúng tinh thần',
    'Đây là Command vì mỗi lần lưu là một thao tác; Memento không liên quan tới undo',
    'Memento cấm lưu toàn bộ trạng thái nên History bắt buộc phải tự tính lại từng ký tự thay đổi'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Memento phải đóng gói snapshot kín với bên ngoài, chỉ originator đọc/khôi phục được; để lộ getContent/setContent cho caretaker là phá đóng gói.**

### Vì sao đúng
**Memento** gồm ba vai: originator (đối tượng có trạng thái nội bộ cần chụp, ở đây là Editor), memento (đối tượng snapshot giữ trạng thái đó) và caretaker (bên giữ các snapshot, ở đây là History). Điểm tinh tế nhất của pattern là **đóng gói (encapsulation)**: phải có một đường ranh giới mà originator đọc được trạng thái trong snapshot để khôi phục, nhưng caretaker và các lớp khác chỉ được cầm snapshot như một thứ hộp đen — không được đọc hay sửa nội dung bên trong. Trong Java, cách làm gọn là khai báo Memento như lớp lồng static bên trong originator, để các trường nội bộ chỉ originator truy cập được; originator có {{save()}} trả về memento và {{restore(memento)}} đọc lại, còn History chỉ giữ danh sách memento. Ở đề bài, History cầm trực tiếp chuỗi nội dung và Editor mở hẳn getContent/setContent cho bên ngoài: bất kỳ ai cũng đọc và sửa được trạng thái nội bộ, caretaker phụ thuộc vào chi tiết "trạng thái là một chuỗi" — đổi cấu trúc tài liệu (thêm định dạng, con trỏ chọn...) là History phải sửa theo. Đó chỉ là cách lưu chuỗi thô, không phải Memento đúng nghĩa.

### Vì sao các phương án còn lại sai
- **"Memento không quan tâm ai đọc được trạng thái"**: Ngược hoàn toàn. Bảo vệ trạng thái nội bộ khỏi bị nhìn và sửa từ ngoài chính là mục tiêu thiết kế của Memento; nếu không có đóng gói thì chỉ còn là một cách sao chép dữ liệu.
- **"Đây là Command, Memento không liên quan tới undo"**: Lưu lại nội dung cũ để quay lui là chụp trạng thái (Memento), không phải đóng gói hành động có execute/undo (Command). Hai pattern có thể phối hợp — Command có thể dùng Memento bên trong để hoàn tác — chứ không loại trừ nhau, và phát biểu Memento không liên quan tới undo là sai.
- **"Memento cấm lưu toàn bộ trạng thái"**: Memento cho phép chụp toàn bộ hoặc một phần trạng thái cần thiết; không có điều cấm nào. Cái cần cân nhắc là chi phí bộ nhớ: chụp toàn bộ tài liệu sau mỗi lần gõ phím với tài liệu vài MB sẽ rất tốn kém — khi đó có thể lưu delta hoặc giới hạn số bước undo, nhưng đó là lựa chọn kỹ thuật chứ không phải luật của pattern.

> Senior tip: câu hỏi phỏng vấn về Memento hay xoáy vào chữ "encapsulation": làm sao caretaker giữ được snapshot mà không thấy ruột? Trả lời bằng lớp lồng static trong originator (chỉ originator truy cập được các trường) là chuẩn Java. Nói thêm giới hạn thực tế — lịch sử snapshot tăng bộ nhớ tuyến tính nên production thường giới hạn số bước undo hoặc kết hợp Command để lưu thay đổi thay vì chụp cả tài liệu — sẽ cho thấy bạn hiểu pattern gắn với ràng buộc tài nguyên.`
},
{
  id: 'qz-patterns-040',
  topic: 'patterns', level: 'mid',
  q: 'Trong một màn hình đặt vé, 8 khối giao diện (chọn ngày, chọn suất, chọn ghế, tính giá, mã giảm giá, thông tin khách, thanh toán, nút xác nhận) tham chiếu trực tiếp lẫn nhau: mỗi khối khi đổi trạng thái lại gọi cập nhật khoảng 6 khối khác. Thêm một khối mới phải sửa nhiều khối cũ, đổi thứ tự cập nhật thì dễ vỡ. Cách tổ chức nào phù hợp nhất với pattern Mediator?',
  options: [
    'Cho các khối đăng ký nghe nhau trực tiếp theo cơ chế Observer, số quan hệ vẫn giữ nguyên mạng lưới 8 khối như hiện tại',
    'Tạo một Facade gọn gàng để bên ngoài màn hình gọi vào một cửa, còn bên trong 8 khối vẫn gọi nhau trực tiếp',
    'Đưa một đối tượng Mediator vào giữa: các khối chỉ báo sự kiện cho mediator, mediator điều phối và cập nhật các khối liên quan; số phụ thuộc giảm từ mạng lưới gần 8 nhân 7 xuống quanh mức tuyến tính, thêm khối mới chủ yếu chỉ đăng ký với mediator',
    'Viết một Adapter cho mỗi khối để chuyển giao diện của nó sang giao diện chung mà các khối khác hiểu được'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Mediator — đưa một đối tượng trung gian điều phối, các khối chỉ biết mediator thay vì biết nhau.**

### Vì sao đúng
**Mediator** (trung gian) giải bài toán mạng lưới tương tác nhiều-nhiều: nhiều đối tượng đồng nghiệp cần phản ứng theo nhau, nếu để chúng tham chiếu trực tiếp thì 8 khối có thể có tới gần 8 × 7 = 56 mối quan hệ, thay đổi một khối kéo theo sửa những khối đang gọi nó. Mediator gom toàn bộ logic phối hợp về một chỗ: mỗi khối chỉ giữ tham chiếu tới mediator (8 mối), khi có thay đổi thì báo cho mediator, mediator biết luật nghiệp vụ — chọn ngày xong thì lọc suất, chọn ghế xong thì tính lại giá, đổi mã giảm giá thì cập nhật thanh toán — và gọi cập nhật các khối liên quan theo thứ tự đúng. Số phụ thuộc giảm từ cấp số nhân/bậc hai xuống tuyến tính; thêm khối mới chỉ cần nói chuyện với mediator thay vì sửa 6 khối cũ. Trong ví dụ này, cách làm gọn là một lớp kiểu BookingMediator (hoặc một event bus nội bộ màn hình) đứng giữa các component. Ví dụ đời thường: đài kiểm soát không lưu — máy bay không trực tiếp thoả thuận đường bay với tất cả máy bay khác mà chỉ làm việc với đài; hoặc phòng chat tập trung, mọi người gửi tin cho phòng thay vì gửi riêng từng người.

### Vì sao các phương án còn lại sai
- **Observer trực tiếp giữa các khối**: Observer là cơ chế phát thông báo một-nhiều, có thể là *công cụ* để cài Mediator, nhưng nếu các khối đăng ký nghe nhau trực tiếp thì mạng lưới phụ thuộc vẫn còn nguyên — Observer tự nó không tạo ra chỗ tập trung luật phối hợp và không giảm số mối quan hệ.
- **Facade**: Facade là mặt tiền đơn giản hoá giao diện của một phân hệ cho client bên ngoài; các lớp bên trong facade vẫn biết và gọi nhau. Ở đây khối bên trong cần phối hợp với nhau chứ không phải chỉ để bên ngoài gọi gọn hơn.
- **Adapter cho mỗi khối**: Adapter chuyển một interface không tương thích sang interface mà client chờ đợi, dùng khi hai đầu nói hai kiểu khác nhau. Các khối này không vướng chuyện interface không khớp; vấn đề là số lượng liên kết và logic điều phối bị rải rác.

> Senior tip: cái giá của Mediator là nó dễ phình thành "lớp thần" (god object) chứa toàn bộ luật của màn hình rồi lại khó bảo trì theo cách khác. Khi hệ thống lớn, hãy tách theo nhóm nghiệp vụ hoặc dùng nhiều mediator nhỏ; nói được cả lợi ích giảm phụ thuộc lẫn rủi ro phình trung tâm ở phỏng vấn sẽ thể hiện góc nhìn senior. Đừng nhầm Mediator với Facade hay Observer khi được hỏi sâu: Facade đơn giản hoá một chiều gọi vào, Observer phát thông báo một-nhiều, còn Mediator điều phối tương tác hai chiều giữa các bên.`
},
{
  id: 'qz-patterns-041',
  topic: 'patterns', level: 'senior',
  q: 'Một trình biên dịch biểu thức có cây node cố định gồm NumberNode, AddNode, MultiplyNode. Team cần liên tục thêm các thao tác khác nhau trên cây: tính giá trị, in biểu thức, kiểm tra kiểu, tối ưu... và muốn mỗi thao tác mới không phải sửa các lớp node. Pattern nào phù hợp và cái giá phải trả là gì?',
  options: [
    'Template Method: viết một lớp con cho mỗi thao tác, kế thừa khung của Node và cài đặt các bước',
    'Iterator: cung cấp iterator duyệt qua các node để mỗi thao tác chạy trên từng node trong lúc duyệt',
    'Mediator: các node gửi yêu cầu thao tác cho một mediator trung tâm xử lý thay chúng',
    'Visitor: tách mỗi thao tác thành một lớp visitor với các method visit cho từng loại node, dùng double dispatch (node.accept(visitor) gọi ngược visitor.visitXXX(this)); thêm thao tác chỉ cần thêm visitor mới, nhưng thêm loại node mới thì phải sửa interface Visitor và mọi visitor hiện có'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Visitor — tách thao tác ra khỏi cây node bằng double dispatch; đổi lại thêm loại node mới thì phải sửa mọi visitor.**

### Vì sao đúng
**Visitor** (người thăm) đảo chiều quan hệ giữa cấu trúc và thuật toán. Thay vì mỗi lớp node phải có đủ các method evaluate, print, typeCheck, optimize (thêm thao tác mới là sửa mọi node), ta gom một thao tác vào một lớp visitor: {{EvalVisitor}}, {{PrintVisitor}}... Mỗi node cài {{accept(Visitor v)}} và để visitor quyết định. Cơ chế cốt lõi là **double dispatch** (điều phối hai lần): lời gọi {{node.accept(v)}} chọn method theo lớp cụ thể của node (NumberNode hay AddNode), rồi bên trong {{accept}} gọi {{v.visitNumber(this)}} hoặc {{v.visitAdd(this)}} — giờ đến lượt visitor thực thi đúng nhánh theo cả hai kiểu: node và visitor. Nhờ vậy thêm thao tác mới (ví dụ sinh mã máy) chỉ là thêm một class visitor, không đụng các lớp node. Cái giá là hướng ngược lại: nếu thêm loại node mới (ví dụ SubtractNode) thì phải thêm method vào interface Visitor và cập nhật tất cả visitor hiện có — đó chính là đánh đổi của Visitor, phù hợp khi cây có cấu trúc ổn định còn thao tác thay đổi thường xuyên.

### Vì sao các phương án còn lại sai
- **Template Method**: Template Method cố định bộ khung thuật toán ở lớp cha và để lớp con cài đặt các bước; nó dùng được khi làm việc trong một cây kế thừa, không giải quyết việc thêm thao tác chạy trên nhiều loại node khác nhau mà không sửa node. Viết một lớp con cho mỗi thao tác ở đây là hiểu sai cấu trúc: node là loại dữ liệu, thao tác không phải là biến thể của node.
- **Iterator**: Iterator chỉ lo duyệt tuần tự qua các phần tử. Duyệt xong cây thì muốn xử lý mỗi node theo loại vẫn phải rẽ nhánh bằng instanceof hoặc switch theo kiểu node, và mỗi thao tác mới lại viết lại khối rẽ nhánh đó — không những không giảm mà còn rải logic ra. (Iterator có thể phối hợp trong visitor khi visitor cần duyệt con, nhưng nó không phải pattern giải quyết bài toán.)
- **Mediator**: Mediator điều phối tương tác giữa các đối tượng đồng nghiệp, để chúng không tham chiếu nhau. Ở đây vấn đề không phải hàng loạt node gọi nhau mà là thao tác mới cần chạy trên cấu trúc cây mà không sửa node; đưa mediator vào càng thêm một tầng không giải quyết việc phải xử lý khác nhau cho từng loại node.

> Senior tip: Visitor là câu trả lời kinh điển cho "expression problem" theo hướng ưu tiên thêm thao tác. Trong phỏng vấn nên nói kèm giới hạn: cây node càng hay đổi thì Visitor càng đau, và nếu ngôn ngữ hỗ trợ pattern matching cho kiểu (Java 21 có switch với pattern matching) thì nhiều bài toán chỉ cần một method rẽ nhánh gọn hơn cả rừng visitor. Nêu được hai hướng kèm đánh đổi — Visitor khi thao tác đổi nhiều, đa hình/pattern matching khi node đổi nhiều — là trả lời ở tầm senior.`
},
{
  id: 'qz-patterns-042',
  topic: 'patterns', level: 'lead', multi: true,
  q: `Nhiều class trong một codebase thay vì nhận phụ thuộc qua constructor lại viết như sau:
~~~java
class OrderService {
    public void place(Order o) {
        OrderRepository repo = ServiceLocator.get(OrderRepository.class);
        MailSender mail = ServiceLocator.get(MailSender.class);
        repo.save(o);
        mail.send(o);
    }
}
~~~
Hãy chọn 2 nhược điểm đúng của cách dùng Service Locator này so với constructor injection (Chọn 2).`,
  options: [
    'Service Locator giúp code dễ mock hơn hẳn vì chỉ cần đăng ký một bản giả toàn cục một lần là mọi test dùng chung, không cần dọn dẹp gì',
    'Vì luôn lấy phụ thuộc qua một lớp trung gian nên các class tự động đạt DIP, không còn phụ thuộc vào class cụ thể nào',
    'Service Locator làm vòng phụ thuộc vòng tròn biến mất khỏi thiết kế vì các bean không còn thấy nhau trong constructor',
    'Phụ thuộc thật của lớp bị giấu trong thân method: đọc constructor hay khai báo lớp không biết nó cần OrderRepository và MailSender, IDE khó chỉ ra và người mới khó nắm đủ phụ thuộc',
    'Lỗi thiếu hoặc sai cấu hình chỉ lộ lúc chạy tới đúng nhánh code gọi get (thay vì lúc khởi tạo container như Spring báo thiếu bean), và test phải dựng rồi dọn registry toàn cục nên dễ rò trạng thái giữa các test'
  ],
  answer: [3, 4],
  explain: `**Đáp án đúng: 3 (phụ thuộc bị giấu trong thân method) và 4 (lỗi cấu hình lộ muộn lúc chạy, test phụ thuộc registry toàn cục dễ rò trạng thái).**

### Vì sao đúng
- **Phụ thuộc bị giấu**: Với constructor injection, chữ ký {{OrderService(OrderRepository repo, MailSender mail)}} tự nói lên tất cả: lớp cần gì để chạy, tạo nó trong test phải truyền gì. Với Service Locator, constructor rỗng và mọi thứ được kéo ra giữa thân method. Người đọc phải lùng trong từng method mới biết lớp dùng những gì; IDE và công cụ phân tích mất khả năng chỉ ra người dùng của một interface; refactor khó hơn vì không thấy đường nối giữa lớp và phụ thuộc. Đây cũng là lý do nhiều hướng dẫn xem Service Locator là anti-pattern khi lạm dụng.
- **Lỗi lộ muộn và test bị dính global state**: {{ServiceLocator.get(...)}} chỉ ném lỗi khi dòng đó thực sự chạy. Một cấu hình thiếu đăng ký MailSender ở nhánh gửi mail có thể lọt qua mọi test không chạm nhánh đó và nổ trên production; trong khi container DI kiểm tra và tạo đủ bean lúc khởi động, thiếu bean là ứng dụng không lên được (fail fast). Thêm nữa, registry của Service Locator là trạng thái toàn cục: test này đăng ký mock, test kia quên dọn thì test sau chạy với mock cũ; muốn cô lập phải setup/teardown cẩn thận. Constructor injection cho phép truyền thẳng bản giả vào từng test, không dùng chung trạng thái nào.

### Vì sao các phương án còn lại sai
- **"Dễ mock hơn, đăng ký một lần dùng chung"**: Chính vì dùng chung registry toàn cục mà test dễ rò trạng thái và phụ thuộc thứ tự chạy; mock toàn cục khó biết đang áp cho class nào. Truyền bản giả qua constructor đơn giản và cô lập hơn nhiều, mỗi test khai báo rõ nó cần gì.
- **"Tự động đạt DIP"**: DIP nói về phụ thuộc vào abstraction chứ không phải class cụ thể, và cả hai phía cùng phụ thuộc abstraction. Service Locator có thể trả về interface, nhưng bản thân class vẫn phụ thuộc cứng vào một locator toàn cục cố định (không tiêm được, không tuỳ biến được) và hoàn toàn có thể xin class cụ thể qua locator. Phụ thuộc ẩn không phải là DIP.
- **"Vòng phụ thuộc vòng tròn biến mất"**: Service Locator chỉ giấu vòng phụ thuộc chứ không loại bỏ nó. Nếu A cần B và B cần A, cả hai vẫn gọi nhau qua locator lúc chạy; lỗi vòng lặp chỉ khó phát hiện hơn vì không lộ ra ngay lúc khởi tạo như DI constructor. Muốn xử lý vòng phụ thuộc phải tách trách nhiệm hoặc đưa vào điểm trung gian hợp lý, không phải che bằng locator.

> Senior tip: trong Spring, lạm dụng Service Locator thường xuất hiện dưới dạng gọi thẳng {{ApplicationContext}} hoặc {{SpringContextHolder.getBean(...)}} trong service. Cách nhận diện ở code review: constructor rỗng nhưng method nào cũng bắt đầu bằng vài dòng getBean. Khi phải làm việc trong code như vậy, ưu tiên chuyển dần các getBean ra constructor injection (IDE hỗ trợ refactor), hoặc ít nhất gom việc lấy bean vào các method factory rõ ràng và bổ sung test cho các nhánh cấu hình dễ thiếu. Trả lời phỏng vấn ở mức lead nên nói thêm ngoại lệ: Service Locator vẫn có chỗ dùng hợp lý (framework, plugin loader, DI container nội bộ), vấn đề là không để nó lan vào logic nghiệp vụ.`
}
);
