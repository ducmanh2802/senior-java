/*
 * Lessons: one GoF/enterprise pattern or clean-code skill per lesson — topic 'patterns' (Design Patterns & Clean Code). Schema: AGENTS.md section 12 and 18.
 * lesson-patterns-001..005: Strategy, Decorator, Observer, Template Method, Builder (T3582).
 * lesson-patterns-006..010: Factory Method, Adapter, Proxy, Chain of Responsibility, State (T3587).
 * lesson-patterns-011..015: Singleton, Command, Composite, Facade, SOLID (T3588).
 */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-patterns-006',
  track: 'patterns',
  order: 6,
  title: 'Factory Method: để lớp con quyết định tạo object nào, lớp cha chỉ dùng chung một interface',
  level: 'mid',
  minutes: 30,
  goals: [
    'Phân biệt được Factory Method (có lớp con quyết định) với Simple Factory (một method tĩnh rẽ nhánh)',
    'Tạo được một Creator trừu tượng có factory method và ít nhất hai Concrete Creator',
    'Nêu được khi nào Simple Factory hoặc registry dạng Map đủ dùng, thay vì dựng cả cây kế thừa',
  ],
  body: `**Tóm tắt:** Factory Method là mẫu thiết kế (design pattern: một cách giải bài toán lặp lại đã được đặt tên) trong đó lớp cha khai báo một method trừu tượng chuyên để tạo object — gọi là **factory method** — còn lớp con quyết định tạo object cụ thể nào. Lớp cha viết thuật toán dùng chung dựa trên một **interface** (hợp đồng method mà mọi bản cài đặt phải có), nên nó không cần biết class cụ thể bên dưới là gì.

Ví dụ đời thường: một cửa hàng cà phê nhượng quyền có quy trình chung "gọi món → pha → giao". Mỗi chi nhánh tự quyết định dùng máy pha nào. Quy trình chung không đổi, chi nhánh mới chỉ cần khai báo cách tạo đúng "máy pha" của mình.

### Vấn đề: client ôm cả đống {{new}} và rẽ nhánh theo chuỗi

Service gửi thông báo OTP (**OTP**: one-time password, mã dùng một lần gửi qua SMS/email để đăng nhập) thường bắt đầu thế này:

~~~java
void sendOtp(String channel, String dest, String code) {
    Notifier notifier;
    if (channel.equals("email")) {
        notifier = new EmailNotifier(smtpClient, "no-reply@shop.vn");
    } else if (channel.equals("sms")) {
        notifier = new SmsNotifier(smsClient, "SHOPOTP");
    } else {
        throw new IllegalArgumentException("unknown channel: " + channel);
    }
    notifier.send(dest, "Ma OTP cua ban: " + code);
}
~~~

Smell (mùi code xấu) ở đây là gì?

- Method nghiệp vụ vừa **chọn class** vừa **dùng class**: thêm kênh Zalo là phải sửa chính method này, rồi sửa tiếp mọi chỗ khác cũng rẽ nhánh tương tự. Đây là chỗ vi phạm nguyên tắc **Open/Closed** (mở để thêm tính năng bằng cách thêm code mới, đóng để không phải sửa code cũ đã chạy ổn).
- Mỗi nơi cần gửi lại lặp lại một đoạn dựng object giống nhau, và dễ quên một tham số khởi tạo (ví dụ quên sender name).

### Cấu trúc: bốn vai trò

~~~flow
title: Factory Method — các vai trò
dir: TB
client[Client: gọi notifyUser] -> creator[NotificationCreator: lớp cha]
creator -> fm[createNotifier: factory method]
emailC[EmailNotificationCreator] --> fm: ghi đè factory method
smsC[SmsNotificationCreator] --> fm: ghi đè factory method
fm -> emailP[EmailNotifier]
fm -> smsP[SmsNotifier]
emailP --> notif[Notifier interface]: đều là Notifier
smsP --> notif: đều là Notifier
~~~

- **Product**: interface {{Notifier}} — thứ lớp cha cần dùng.
- **Concrete Product**: {{EmailNotifier}}, {{SmsNotifier}}.
- **Creator**: lớp cha {{NotificationCreator}} chứa factory method {{createNotifier()}} và thuật toán dùng chung {{notifyUser()}}.
- **Concrete Creator**: lớp con ghi đè {{createNotifier()}} để trả về product cụ thể của mình.

~~~seq
title: Gửi OTP qua email
actors: Client | EmailCreator | EmailNotifier
Client -> EmailCreator: notifyUser(dest, code)
EmailCreator -> EmailCreator: createNotifier()
EmailCreator -> EmailNotifier: new EmailNotifier(...)
EmailCreator -> EmailNotifier: send(dest, code)
EmailNotifier --> EmailCreator: cấu hình sẵn, không lộ ra ngoài
EmailCreator --> Client: kết quả gửi
~~~

### Cách hoạt động từng bước

1. Client chỉ nói chuyện với lớp cha qua interface chung — ở đây là gọi {{notifyUser(...)}} trên một biến kiểu {{NotificationCreator}}. Client **không** {{new}} product trực tiếp.
2. {{notifyUser()}} (đặt {{final}} để lớp con không sửa mất thuật toán chung) gọi {{createNotifier()}} trên chính object hiện tại. Đây là điểm **đa hình** (polymorphism: cùng một lời gọi method nhưng chạy bản cài đặt của lớp con thực tế) phát huy tác dụng.
3. Lớp con trả về product đúng loại. Lớp cha nhận product dưới dạng interface {{Notifier}} nên gọi {{send(...)}} bình thường.
4. Thêm kênh mới = thêm một Concrete Creator + một Concrete Product. Thuật toán chung không bị đụng vào.

### Code sau khi áp dụng

~~~java
interface Notifier {                       // Product
    void send(String dest, String message);
}

abstract class NotificationCreator {       // Creator
    protected abstract Notifier createNotifier();   // factory method

    public final void notifyUser(String dest, String message) {
        createNotifier().send(dest, message);       // thuật toán chung
    }
}

class EmailNotificationCreator extends NotificationCreator {
    private final SmtpClient smtp;                  // cấu hình nằm ở creator con
    protected Notifier createNotifier() {
        return new EmailNotifier(smtp, "no-reply@shop.vn");
    }
}

class SmsNotificationCreator extends NotificationCreator {
    private final SmsClient sms;
    protected Notifier createNotifier() {
        return new SmsNotifier(sms, "SHOPOTP");
    }
}
~~~

Việc chọn creator nào (email hay SMS) xảy ra **một lần lúc khởi động ứng dụng** — thường là do Spring tiêm (inject: framework tự cấp đối tượng phụ thuộc vào) đúng bean vào service. Client lúc chạy không còn rẽ nhánh theo chuỗi nữa.

### Factory Method khác Simple Factory ở đâu? (câu bẫy kinh điển)

Nhiều người gọi mọi thứ có chữ "factory" là Factory Method, interviewer thường hỏi gài chỗ này:

| | Simple Factory | Factory Method |
|---|---|---|
| Ai quyết định tạo class nào | Một method tĩnh: {{if/switch}} theo tham số | Lớp con ghi đè factory method |
| Thêm loại mới | Sửa method tĩnh (vi phạm Open/Closed) | Thêm lớp con mới, không sửa lớp cha |
| Có phải GoF pattern không | Không, chỉ là idiom (cách làm phổ biến) đặt tên ngoài GoF | Có, thuộc nhóm creational (tạo đối tượng) |
| Ví dụ | {{LoggerFactory.getLogger(...)}} của SLF4J | {{DocumentBuilderFactory.newDocumentBuilder()}} |

Nói ngắn gọn: Simple Factory gom việc tạo vào **một chỗ**; Factory Method phân tán việc quyết định xuống **các lớp con**. Trong thực tế đa số code chọn Simple Factory hoặc một {{Map<String, Notifier>>}} đăng ký sẵn (registry: bảng tra cứu từ khóa sang object) vì đơn giản hơn — và điều đó không sai. Chỉ khi họ class sản phẩm tăng trưởng theo kiểu "mỗi biến thể có cả quy trình riêng" thì Factory Method mới thắng.

### Trong JDK / Spring

- JDK: {{java.util.Calendar.getInstance(...)}} trả về đúng lớp con theo locale/múi giờ (thường là {{GregorianCalendar}}); {{javax.xml.parsers.DocumentBuilderFactory.newDocumentBuilder()}} là factory method trên một lớp trừu tượng, bản cài đặt thật do hệ thống chọn.
- Spring: {{org.springframework.beans.factory.FactoryBean}} có method {{getObject()}} đúng tinh thần factory method — các lớp như {{SqlSessionFactoryBean}} của MyBatis dùng nó để tạo bean khác. {{BeanFactory}}/{{ApplicationContext}} là nhà máy bean trung tâm: bạn gọi {{getBean(...)}} chứ không {{new}} thủ công.

### Khi nào KHÔNG nên dùng

- Chỉ có đúng hai loại cố định và hiếm khi thêm: một {{switch}} ở một chỗ duy nhất dễ đọc hơn cả cây kế thừa.
- Sản phẩm cần tham số lúc tạo thay đổi liên tục theo từng lần gọi: factory method không tham số sẽ gò ép; khi đó truyền tham số vào vẫn được nhưng hãy xét Simple Factory/Builder trước.
- Dựng 4 lớp trừu tượng cho một bài toán 20 dòng: over-engineering (làm quá mức cần thiết, tăng chi phí bảo trì).

### Bẫy production hay gặp

- {{createNotifier()}} chạy **mỗi lần** gửi: nếu product nặng (mở kết nối HTTP, đọc file cấu hình) thì phải cache một instance trong creator con, đừng tạo mới mỗi lần gọi.
- Để client tự chọn creator bằng chuỗi đọc từ request mà không kiểm tra: chuỗi lạ phải fail rõ ràng ngay lúc khởi động cấu hình, không phải fail giữa đêm lúc gửi OTP thật.
- Ví dụ đời thực: hệ thống OTP thêm kênh Zalo lúc cao điểm khuyến mãi. Cách cũ phải sửa 7 chỗ rẽ nhánh, deploy lại toàn bộ và test lại cả email/SMS. Cách mới: thêm {{ZaloNotificationCreator}} + cấu hình một dòng chọn creator mặc định theo kênh đăng ký của user. Sau hai tuần chạy ổn định, tỉ lệ gửi thành công đo lại trước/sau để khẳng định không regression (hồi quy: tính năng cũ bị hỏng do thay đổi mới).

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60 giây): "Factory Method tách việc **tạo** object khỏi việc **dùng** object. Lớp cha định nghĩa một factory method trừu tượng và thuật toán dùng chung dựa trên interface của product; mỗi lớp con ghi đè factory method để trả về product của nó nhờ đa hình. Điểm yếu là dễ phình cây kế thừa, nên nếu chỉ có vài loại cố định tôi sẽ dùng Simple Factory hoặc registry dạng Map và chỉ nâng lên Factory Method khi số biến thể và quy trình riêng của chúng tăng lên."

> Senior tip: khi code review thấy một {{switch}} tạo object xuất hiện ở nhiều hơn một chỗ, đó là tín hiệu gom về một factory — nhưng gom bằng Map đăng ký theo tên thường kết thúc bài toán trước khi cần tới kế thừa.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: Factory Method khác Simple Factory thế nào; vì sao {{notifyUser()}} nên đặt {{final}}; làm sao thêm loại product thứ ba mà không sửa lớp cha; trong Spring thì {{BeanFactory}} đóng vai trò gì. Bài tập dưới đây kiểm chứng phần cốt lõi.`,
  exercises: [
    {
      title: 'Viết hai Concrete Creator cho NotificationCreator',
      prompt: `Cho sẵn interface {{Notifier}} với {{String send(String message)}}, hai product {{EmailNotifier}} trả về "EMAIL:" + message và {{SmsNotifier}} trả về "SMS:" + message, cùng lớp cha trừu tượng {{NotificationCreator}} có method {{notifyUser(String)}} (đã cài đặt sẵn, gọi {{createNotifier().send(message)}}).

Hãy cài đặt factory method trong hai lớp con {{EmailNotificationCreator}} và {{SmsNotificationCreator}} để mỗi creator tạo đúng product của mình. Đừng sửa các class đã cho.`,
      starter: `interface Notifier {
    String send(String message);
}

class EmailNotifier implements Notifier {
    public String send(String message) {
        return "EMAIL:" + message;
    }
}

class SmsNotifier implements Notifier {
    public String send(String message) {
        return "SMS:" + message;
    }
}

abstract class NotificationCreator {
    protected abstract Notifier createNotifier();

    public final String notifyUser(String message) {
        return createNotifier().send(message);
    }
}

class EmailNotificationCreator extends NotificationCreator {
    protected Notifier createNotifier() {
        throw new UnsupportedOperationException("TODO");
    }
}

class SmsNotificationCreator extends NotificationCreator {
    protected Notifier createNotifier() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        String email = new EmailNotificationCreator().notifyUser("hello");
        check("email creator sends via email", "EMAIL:hello".equals(email), "got " + email);
        String sms = new SmsNotificationCreator().notifyUser("hello");
        check("sms creator sends via sms", "SMS:hello".equals(sms), "got " + sms);
        NotificationCreator creator = new EmailNotificationCreator();
        check("polymorphic notifyUser", "EMAIL:x".equals(creator.notifyUser("x")), "got " + creator.notifyUser("x"));
        check("email factory returns EmailNotifier", creator.createNotifier() instanceof EmailNotifier,
                "factory returned " + creator.createNotifier().getClass().getSimpleName());
        NotificationCreator smsCreator = new SmsNotificationCreator();
        check("sms factory returns SmsNotifier", smsCreator.createNotifier() instanceof SmsNotifier,
                "factory returned " + smsCreator.createNotifier().getClass().getSimpleName());
        check("message preserved verbatim", "SMS:Ma OTP: 123456".equals(smsCreator.notifyUser("Ma OTP: 123456")),
                "got " + smsCreator.notifyUser("Ma OTP: 123456"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface Notifier {
    String send(String message);
}

class EmailNotifier implements Notifier {
    public String send(String message) {
        return "EMAIL:" + message;
    }
}

class SmsNotifier implements Notifier {
    public String send(String message) {
        return "SMS:" + message;
    }
}

abstract class NotificationCreator {
    protected abstract Notifier createNotifier();

    public final String notifyUser(String message) {
        return createNotifier().send(message);
    }
}

class EmailNotificationCreator extends NotificationCreator {
    protected Notifier createNotifier() {
        return new EmailNotifier();
    }
}

class SmsNotificationCreator extends NotificationCreator {
    protected Notifier createNotifier() {
        return new SmsNotifier();
    }
}`,
      hints: [
        'Ghi đè {{createNotifier()}}: creator email trả về {{new EmailNotifier()}}, creator SMS trả về {{new SmsNotifier()}}.',
        'Thuật toán {{notifyUser()}} đã có sẵn ở lớp cha — bạn không cần viết lại, chỉ điền phần tạo object ở lớp con.',
      ],
      explain: `Đây đúng là cấu trúc GoF tối thiểu: lớp cha giữ thuật toán dùng chung, lớp con quyết định product cụ thể. Nhờ đa hình, client cầm biến kiểu {{NotificationCreator}} vẫn nhận hành vi email/SMS đúng loại.

Lỗi hay gặp: viết logic chọn loại bằng {{if}} ngay trong một creator, hoặc để creator trả về {{null}} (sẽ NullPointerException ở {{notifyUser()}}). Nếu sau này cần chọn theo cấu hình, Spring sẽ tiêm đúng bean creator con vào service thay vì để service tự rẽ nhánh.`,
    },
  ],
  check: [
    {
      q: 'Điểm khác cốt lõi giữa Factory Method và Simple Factory là gì?',
      options: [
        'Factory Method dùng ít code hơn Simple Factory',
        'Factory Method để lớp con ghi đè factory method quyết định tạo object; Simple Factory là một method tĩnh rẽ nhánh theo tham số',
        'Simple Factory bắt buộc dùng interface, Factory Method thì không',
        'Factory Method chỉ dùng được trong Spring',
      ],
      answer: 1,
      explain: 'Simple Factory gom việc tạo vào một method tĩnh có if/switch — thêm loại mới phải sửa nó. Factory Method chuyển quyết định xuống lớp con ghi đè factory method, nhờ đa hình, nên thêm loại mới bằng lớp con mới mà không sửa lớp cha.',
    },
    {
      q: 'Vì sao {{notifyUser()}} trong lớp Creator thường đặt {{final}}?',
      options: [
        'Để JVM chạy nhanh hơn',
        'Để lớp con không override được và vô tình phá thuật toán chung mà lớp cha bảo đảm',
        'Để không cho ai gọi method này',
        'Vì method trừu tượng không thể ghi đè',
      ],
      answer: 1,
      explain: '{{final}} khóa cứng thuật toán chung của lớp cha. Lớp con chỉ được thay đổi factory method (phần tạo object), không được sửa quy trình dùng chung — đó chính là ý tưởng của Template Method kết hợp Factory Method.',
    },
    {
      q: 'Hệ thống chỉ có đúng hai loại thông báo cố định, rất hiếm khi thêm loại mới. Cách nào hợp lý nhất?',
      options: [
        'Dựng cây kế thừa Factory Method 6 lớp ngay từ đầu',
        'Một Simple Factory hoặc Map registry đơn giản ở một chỗ duy nhất',
        'Rẽ nhánh if/else rải khắp mọi service',
        'Không cần factory, mỗi nơi tự new thẳng',
      ],
      answer: 1,
      explain: 'Khi số loại ít và ổn định, Simple Factory/registry ở một chỗ là đủ và dễ đọc. Factory Method chỉ thắng khi số biến thể tăng và mỗi biến thể có quy trình tạo riêng; còn rẽ nhánh rải khắp nơi là cách tệ nhất vì thêm loại mới phải sửa nhiều chỗ.',
    },
  ],
  related: ['patterns-003', 'patterns-006', 'patterns-007'],
  tags: ['factory-method', 'creational', 'open-closed'],
  refs: [
    { type: 'video', title: 'The Factory Method Pattern Explained and Implemented in Java | Creational Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=EdFq_JIThqM', note: 'từ Simple Factory tiến lên Factory Method, có đối chiếu UML' },
    { type: 'doc', title: 'Factory Method Pattern', url: 'https://refactoring.guru/design-patterns/factory-method', note: 'định nghĩa GoF và sơ đồ các vai trò' },
  ],
},
{
  id: 'lesson-patterns-007',
  track: 'patterns',
  order: 7,
  title: 'Adapter: bọc API bên thứ ba/legacy vào interface của chính hệ thống',
  level: 'mid',
  minutes: 35,
  goals: [
    'Giải thích vì sao không gọi thẳng API legacy/bên thứ ba từ khắp nghiệp vụ, mà bọc qua Adapter',
    'Viết được một object adapter: implement interface của hệ thống, giữ instance của API cũ bên trong và dịch lời gọi/lỗi',
    'Nêu được bẫy nuốt lỗi và sai đơn vị tiền khi viết adapter cho cổng thanh toán',
  ],
  body: `**Tóm tắt:** Adapter là mẫu thiết kế giấu một API không tương thích — thường là **legacy** (code cũ, thường không có mã nguồn hoặc không được sửa) hoặc API của **bên thứ ba** (third-party: thư viện/dịch vụ do hãng khác làm) — sau một interface của chính hệ thống. Adapter "dịch" hai chiều: lời gọi của hệ thống thành lời gọi mà API cũ hiểu, và kết quả/lỗi của API cũ thành dạng hệ thống mong đợi.

Ví dụ đời thường: ổ cắm du lịch. Ổ điện trong tường không đổi, thiết bị của bạn không đổi đầu cắm; cái ổ chuyển đổi ở giữa dịch cấu trúc vật lý của hai bên cho khớp nhau.

### Vấn đề: nghiệp vụ bị trói vào API cũ ở khắp nơi

Cổng thanh toán mới (**payment gateway**: dịch vụ trung gian xử lý thẻ/tiền thay bạn) có API rất khác với cách service nội bộ của bạn nghĩ:

~~~java
// API cũ của cổng: tên method, thứ tự tham số, đơn vị tiền và kiểu lỗi đều lạ
String authCode = legacyGateway.charge(cardNumber, amountString, "VND");
if (authCode.startsWith("OK:")) {
    String id = authCode.substring(3);
    // ... lưu giao dịch bằng id này
} else {
    throw new RuntimeException(legacyGateway::lastErrorText + "??");
}
~~~

Code kiểu này rải ở 5 service thì sao?

- Đổi cổng thanh toán (vì phí cao, hoặc cổng ngừng hỗ trợ) là sửa 5 chỗ, mỗi chỗ một kiểu hiểu lỗi khác nhau — rất dễ sót và gây **regression** (hỏng tính năng cũ).
- Test nghiệp vụ phải dựng cổng giả lập đúng cú pháp cũ ở từng test.
- Lỗi của cổng cũ là chuỗi text mơ hồ, nghiệp vụ không phân biệt được "thẻ bị từ chối" với "mạng rớt" để xử lý khác nhau.

### Cấu trúc: adapter đứng chắn giữa hai thế giới

~~~flow
title: Adapter — bọc cổng thanh toán cũ
dir: LR
svc[Service nội bộ] -> pay[PaymentService interface]
pay -> ad[LegacyPaymentAdapter]
ad -> gw[LegacyCardGateway: API cũ]
ad -> pe[PaymentException có code]
gw --> ad: mã text OK/ERR
~~~

~~~seq
title: Trả tiền qua adapter
actors: Service | Adapter | LegacyGateway
Service -> Adapter: pay(cardToken, 150000)
Adapter -> Adapter: đổi đơn vị, kiểm tra đầu vào
Adapter -> LegacyGateway: charge(token, cents)
LegacyGateway --> Adapter: OK:AUTH123
Adapter --> Service: PayResult(AUTH123, SUCCESS)
~~~

Lưu ý trong sơ đồ seq: service chỉ thấy {{PayResult}} gọn; toàn bộ thói quen lạ của cổng cũ (tiền theo cent, lỗi là text) bị nhốt trong adapter.

### Code sau khi áp dụng

~~~java
interface PaymentService {                      // interface CỦA HỆ THỐNG
    PayResult pay(String cardToken, long amountVnd);
}

class LegacyPaymentAdapter implements PaymentService {
    private final LegacyCardGateway gateway;    // object adapter: bọc instance

    public PayResult pay(String cardToken, long amountVnd) {
        if (amountVnd <= 0) {
            throw new IllegalArgumentException("amountVnd must be > 0");
        }
        try {
            String raw = gateway.charge(cardToken, toCents(amountVnd));
            return new PayResult(parseAuth(raw), Status.SUCCESS);
        } catch (LegacyException e) {           // dịch lỗi cũ thành lỗi của hệ thống
            throw new PaymentException(mapCode(e), e);
        }
    }
}
~~~

Ba việc adapter phải làm rõ ràng:

1. **Dịch đầu vào**: hệ thống nghĩ theo đồng (VND: đồng Việt Nam, không có xu lẻ trong thực tế giao dịch thẻ nội địa), cổng cũ tính theo cent (1/100 đơn vị tiền tệ). Quy đổi phải viết tường minh và có test biên (ví dụ 99 đồng → cent lẻ thì sao), không làm tròn thầm lặng.
2. **Dịch đầu ra**: chuỗi "OK:AUTH123" thành object có kiểu.
3. **Dịch lỗi**: ngoại lệ lạ của bên thứ ba thành ngoại lệ có code của hệ thống để tầng trên xử lý nhất quán.

### Object Adapter hay Class Adapter?

| | Object Adapter (composition) | Class Adapter (kế thừa) |
|---|---|---|
| Cách làm | Giữ một instance của class cũ bên trong, ủy quyền lời gọi | Adapter extends class cũ và implements interface hệ thống |
| Hạn chế | Không có | Chỉ bọc được một class cụ thể; vướng nếu class cũ là {{final}} |
| Thực tế Java | Thường dùng cách này | Chủ yếu dùng trong ví dụ học thuật/C++ |

Trong Java gần như luôn chọn object adapter: composition (ghép object lại với nhau) linh hoạt hơn kế thừa, và test được bằng cách tiêm gateway giả lập (fake: bản cài đặt giả cho test).

### Trong JDK / Spring

- JDK: {{java.io.InputStreamReader}} bọc một luồng byte thành luồng ký tự — một dạng adapter kinh điển có sẵn trong thư viện chuẩn. {{java.util.Collections.list(enumeration)}} chuyển {{Enumeration}} cũ sang {{List}}.
- Spring MVC: {{org.springframework.web.servlet.HandlerAdapter}} là adapter đúng nghĩa GoF — nó bọc các controller với chữ ký method rất khác nhau (controller anotated, controller theo {{HttpRequestHandler}}...) về một interface chung để dispatcher gọi thống nhất.
- Về ý tưởng: ranh giới này trong kiến trúc hiện đại còn được gọi là **Anti-Corruption Layer** — lớp đệm ngăn mô hình dữ liệu bên ngoài làm bẩn mô hình nội bộ của bạn.

### Khi nào KHÔNG nên dùng

- Bạn sở hữu cả hai phía và có quyền sửa interface cũ: sửa thẳng cho nhất quán, đừng dựng adapter thừa.
- Chỉ gọi API cũ ở đúng một chỗ và chắc chắn không bao giờ đổi nhà cung cấp: một hàm wrapper nội bộ đơn giản trong cùng service là đủ.
- Adapter bắt đầu chứa logic nghiệp vụ (tính phí, quyết định giảm giá): adapter chỉ dịch ngôn ngữ, không ra quyết định nghiệp vụ — để chúng ở service.

### Bẫy production hay gặp

- **Nuốt lỗi**: adapter bắt mọi ngoại lệ rồi trả về "thất bại" chung chung. Với thanh toán, mất phân biệt giữa "từ chối thật" và "timeout, chưa biết đã trừ tiền hay chưa" — timeout thanh toán là tình huống nguy hiểm, phải tra soát lại theo mã giao dịch chứ không được báo fail luôn.
- **Sai đơn vị tiền**: quên quy đổi VND↔cent hoặc làm tròn khi chia — lỗi kiểu này trừ tiền sai hàng loạt mà không ném ngoại lệ nào.
- **Adapter hai mặt tiền**: mỗi developer tự chế một adapter cho cùng một cổng → gom về một adapter duy nhất cho một nhà cung cấp.
- Ví dụ đời thực: ngân hàng thay cổng thanh toán từ bản cũ sang bản mới. Nhờ adapter, chỉ viết {{NewGatewayAdapter}} implement cùng {{PaymentService}} rồi đổi cấu hình tiêm bean; 5 service nghiệp vụ không sửa dòng nào. Trong 2 tuần chuyển dần theo tỉ lệ lưu lượng (canary: cho một phần nhỏ người dùng thử trước) và so tỉ lệ thành công giữa hai adapter trước khi cắt hẳn.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60 giây): "Adapter giải quyết bài toán hai interface không tương thích mà mình không sửa được một trong hai phía — điển hình là API bên thứ ba hoặc legacy. Tôi để adapter implement interface của hệ thống, bọc instance của API cũ bằng composition, và chịu trách nhiệm dịch dữ liệu, kết quả và lỗi. Nhờ vậy service nghiệp vụ không biết đến sự tồn tại của cổng cũ, và khi đổi nhà cung cấp chỉ thay adapter. Điều nguy hiểm nhất khi viết adapter thanh toán là nuốt lỗi — đặc biệt timeout, vì lúc đó chưa biết tiền đã bị trừ hay chưa."

> Senior tip: adapter tốt phải có test hợp đồng (contract test) riêng cho phần dịch: đầu vào biên, từng loại mã lỗi của cổng cũ, và quy đổi tiền — vì đó là nơi lỗi sai tiền âm thầm nhất.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: Adapter khác Decorator ở điểm nào (tài liệu T3582 có Decorator); khi nào dùng object adapter thay vì class adapter; làm sao xử lý timeout khi gọi cổng thanh toán; Anti-Corruption Layer khác adapter ở mức độ nào.`,
  exercises: [
    {
      title: 'Bọc LegacySmsGateway thành MessageSender',
      prompt: `Hệ thống nội bộ chỉ nói chuyện qua interface {{MessageSender}}: {{String send(String phone, String text)}}. Cổng SMS cũ {{LegacySmsGateway}} có API khác hẳn: {{transmit(String destination, String payload, int priority)}} trả về chuỗi dạng "GW-<priority>:<destination>:<payload>" và ném {{IllegalArgumentException}} khi đầu vào rỗng/không hợp lệ. Cổng cũ không được sửa.

Hãy viết {{LegacySmsAdapter}} implement {{MessageSender}}, bọc một {{LegacySmsGateway}} nhận qua constructor. Adapter phải: kiểm tra null/rỗng của phone và text (ném {{IllegalArgumentException}}), cắt khoảng trắng thừa hai đầu bằng {{trim()}}, dùng priority cố định 5, và trả nguyên kết quả của cổng cũ.`,
      starter: `interface MessageSender {
    String send(String phone, String text);
}

class LegacySmsGateway {
    public String transmit(String destination, String payload, int priority) {
        if (destination == null || destination.isBlank()) {
            throw new IllegalArgumentException("destination blank");
        }
        if (payload == null || payload.isBlank()) {
            throw new IllegalArgumentException("payload blank");
        }
        return "GW-" + priority + ":" + destination + ":" + payload;
    }
}

class LegacySmsAdapter implements MessageSender {
    private final LegacySmsGateway gateway;

    LegacySmsAdapter(LegacySmsGateway gateway) {
        this.gateway = gateway;
    }

    public String send(String phone, String text) {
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
    static void expectIAE(String name, Runnable r) {
        check(name, () -> {
            try { r.run(); } catch (IllegalArgumentException e) { return; }
            throw new AssertionError("expected IllegalArgumentException");
        });
    }
    public static void main(String[] args) {
        MessageSender sender = new LegacySmsAdapter(new LegacySmsGateway());
        check("delegates with fixed priority 5", () ->
            eq("GW-5:0901234567:hello", sender.send("0901234567", "hello")));
        check("trims whitespace before delegating", () ->
            eq("GW-5:0901234567:hello", sender.send("  0901234567 ", " hello ")));
        expectIAE("blank phone rejected", () -> sender.send("   ", "hello"));
        expectIAE("blank text rejected", () -> sender.send("0901234567", "  "));
        expectIAE("null phone rejected as IAE", () -> sender.send(null, "hello"));
        expectIAE("null text rejected as IAE", () -> sender.send("0901234567", null));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface MessageSender {
    String send(String phone, String text);
}

class LegacySmsGateway {
    public String transmit(String destination, String payload, int priority) {
        if (destination == null || destination.isBlank()) {
            throw new IllegalArgumentException("destination blank");
        }
        if (payload == null || payload.isBlank()) {
            throw new IllegalArgumentException("payload blank");
        }
        return "GW-" + priority + ":" + destination + ":" + payload;
    }
}

class LegacySmsAdapter implements MessageSender {
    private final LegacySmsGateway gateway;

    LegacySmsAdapter(LegacySmsGateway gateway) {
        this.gateway = gateway;
    }

    public String send(String phone, String text) {
        if (phone == null || phone.isBlank()) {
            throw new IllegalArgumentException("phone blank");
        }
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("text blank");
        }
        return gateway.transmit(phone.trim(), text.trim(), 5);
    }
}`,
      hints: [
        'Kiểm tra null trước khi gọi {{trim()}}, nếu không sẽ NullPointerException thay vì ngoại lệ dễ hiểu.',
        'Chuỗi kết quả của cổng cũ giữ nguyên: adapter chỉ dịch đầu vào (thêm priority 5) và kiểm tra đầu vào, không tự chế định dạng trả về.',
      ],
      explain: `Adapter ở đây làm ba việc: giữ instance cổng cũ bằng composition, dịch lời gọi của hệ thống sang chữ ký của cổng cũ, và chuẩn hóa kiểm tra đầu vào về một kiểu ngoại lệ duy nhất.

Lỗi hay gặp trong bài này: gọi {{phone.trim()}} trước khi kiểm tra null (vỡ với null), hoặc quên cắt trắng nên cổng cũ nhận số điện thoại có khoảng trắng và trả kết quả sai định dạng. Trong cổng thanh toán thật, phần dịch lỗi và dịch đơn vị tiền còn quan trọng hơn phần dịch tham số.`,
    },
  ],
  check: [
    {
      q: 'Vì sao không để service nghiệp vụ gọi thẳng {{LegacyCardGateway}}?',
      options: [
        'Vì gọi thẳng chậm hơn qua adapter',
        'Vì API cũ không tương thích và không sửa được; để nó rải khắp nghiệp vụ khiến đổi nhà cung cấp phải sửa nhiều chỗ và test khó',
        'Vì Java không cho phép gọi class của thư viện ngoài',
        'Vì mọi API bên thứ ba đều không có tài liệu',
      ],
      answer: 1,
      explain: 'Adapter nhốt toàn bộ sự lạ của API cũ vào một chỗ sau interface của hệ thống. Service chỉ thấy interface quen thuộc, đổi nhà cung cấp chỉ thay adapter, và test nghiệp vụ không cần giả lập cú pháp cũ.',
    },
    {
      q: 'Khi bọc cổng thanh toán, việc dịch lỗi nào quan trọng nhất?',
      options: [
        'Đổi chữ "OK" thành true cho gọn',
        'Phân biệt được từ chối thật với timeout chưa rõ đã trừ tiền hay chưa, thay vì gộp thành một lỗi chung',
        'Dịch hết mọi lỗi thành RuntimeException',
        'Ẩn toàn bộ lỗi của cổng cũ khỏi log',
      ],
      answer: 1,
      explain: 'Timeout lúc trừ tiền là trạng thái mơ hồ: tiền có thể đã bị trừ. Adapter nuốt lỗi thành "thất bại" chung khiến tầng trên báo sai cho khách và có thể trừ tiền lần hai. Phải map lỗi thành các mã rõ ràng để xử lý tra soát riêng.',
    },
    {
      q: 'Trong Java, object adapter thường được ưa chuộng hơn class adapter vì lý do nào?',
      options: [
        'Vì class adapter không biên dịch được trong Java',
        'Vì composition linh hoạt hơn: bọc được instance bất kỳ, kể cả class final, và test bằng fake dễ dàng',
        'Vì object adapter chạy nhanh hơn',
        'Vì class adapter bắt buộc dùng Spring',
      ],
      answer: 1,
      explain: 'Class adapter dựa trên kế thừa nên chỉ bọc được một class cụ thể và bó tay với class final. Object adapter giữ instance bên trong và ủy quyền, tương thích nguyên tắc composition over inheritance.',
    },
  ],
  related: ['patterns-007', 'patterns-011'],
  tags: ['adapter', 'legacy', 'anti-corruption-layer'],
  refs: [
    { type: 'video', title: 'The Adapter Pattern Explained and Implemented in Java | Structural Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=wA3keqCeKtM', note: 'ví dụ thư viện JSON/XML và sơ đồ vai trò GoF' },
    { type: 'doc', title: 'Adapter Pattern', url: 'https://refactoring.guru/design-patterns/adapter', note: 'phân biệt object adapter và class adapter' },
  ],
},
{
  id: 'lesson-patterns-008',
  track: 'patterns',
  order: 8,
  title: 'Proxy: đứng trước lời gọi thật để cache, kiểm tra và mở transaction (Spring AOP, @Transactional, self-invocation)',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được Spring tạo proxy thế nào (JDK dynamic proxy và CGLIB) và @Transactional thực thi qua proxy ra sao',
    'Trình bày được hiện tượng self-invocation: gọi method nội bộ bằng this thì mất transaction, kèm ví dụ số liệu',
    'Viết được một proxy thủ công thêm cache mà không sửa class gốc',
  ],
  body: `**Tóm tắt:** Proxy là một object đứng giữa client và object thật, có **cùng interface** với object thật. Client gọi proxy mà tưởng đang gọi object thật; proxy quyết định có gọi tiếp hay không, và thường tiện tay làm thêm việc: kiểm tra quyền, ghi log, dùng cache, hoặc — quan trọng nhất trong Spring — mở và đóng một **transaction** (giao dịch cơ sở dữ liệu: một loạt lệnh ghi dữ liệu được xem là một khối duy nhất, hoặc tất cả thành công cùng được ghi, hoặc tất cả bị hủy — gọi là rollback: hoàn tác các lệnh đã ghi tạm).

Ví dụ đời thường: tổng đài viên. Bạn gọi vào số tổng đài, người nghe máy có cùng "giao diện trò chuyện" như người xử lý thật, nhưng họ có thể tự trả lời câu hỏi thường gặp (cache), kiểm tra giấy tờ (bảo mật), ghi âm (log) trước khi chuyển máy cho chuyên viên.

### Vấn đề thứ nhất: business code bị trộn với việc vòng ngoài

Log, kiểm quyền, mở transaction, cache — những việc này lặp lại ở mọi service, nhưng không phải nghiệp vụ cốt lõi. Viết tay vào từng method:

- Sửa một chỗ quên một chỗ; transaction mở bằng tay rất dễ quên commit (ghi chốt xuống DB) hoặc rollback khi lỗi.
- Nghiệp vụ bị che khuất bởi code hạ tầng.

Spring giải quyết bằng **AOP** (aspect-oriented programming: lập trình hướng khía cạnh — tách các mối quan tâm cắt ngang như log/transaction/cache ra khỏi nghiệp vụ lõi và gắn vào bằng khai báo). Cơ chế gắn đó chính là Proxy.

### Vấn đề thứ hai: method đã gắn @Transactional nhưng không hề rollback

~~~java
@Service
class OrderService {
    @Transactional
    public void placeInner(Order o) {
        orderRepo.save(o);
        if (o.total() > LIMIT) throw new IllegalStateException("over limit");
    }

    public void place(Order o) {
        placeInner(o);   // gọi nội bộ bằng this — BẪY NẰM Ở ĐÂY
    }
}
~~~

Kỳ vọng: {{placeInner}} ném lỗi thì bản ghi order bị rollback. Thực tế: bản ghi vẫn nằm trong DB. Vì sao? Đọc tiếp sau sơ đồ.

### Cấu trúc: lời gọi đi qua proxy trước khi chạm object thật

~~~flow
title: Spring tạo proxy bọc bean
dir: TB
client[Client / service khác] -> proxy[Proxy do Spring sinh]
proxy -> adv[Interceptor: mở transaction]
adv -> target[Bean thật: OrderService]
target -> db[(Database)]
adv -> adv2{Thành công hay lỗi?}
adv2 -> db: thành công thì commit
adv2 -> db: có lỗi thì rollback
~~~

~~~seq
title: @Transactional qua proxy (gọi từ bên ngoài)
actors: Caller | Proxy | OrderService | DB
Caller -> Proxy: place(order)
Proxy -> DB: BEGIN
Proxy -> OrderService: place(order)
OrderService -> DB: INSERT order
DB --> Proxy: ok
Proxy -> DB: COMMIT
Proxy --> Caller: trả kết quả
~~~

Từng bước: Spring khởi động thấy bean có {{@Transactional}} nên **không đưa bean thật cho caller**, mà đưa một proxy bọc bean thật. Caller gọi proxy → proxy mở transaction → gọi method thật → không lỗi thì commit, có lỗi thì rollback rồi ném lại lỗi. Annotation chỉ là "lệnh gắn vào" — proxy mới là thứ thực thi.

### Self-invocation: vì sao gọi nội bộ mất transaction

~~~seq
title: Gọi nội bộ bằng this — lọt qua proxy
actors: Caller | Proxy | OrderService
Caller -> Proxy: place(order)
Proxy -> OrderService: place(order) [đã mở tx]
OrderService -> OrderService: this.placeInner(order) [KHÔNG qua proxy]
Note Proxy..OrderService: placeInner chạy trần, không có tx riêng
OrderService --> Proxy: ném lỗi
Proxy -> Proxy: rollback tx ngoài (nếu có)
~~~

Khi {{place()}} gọi {{this.placeInner()}}, lời gọi bắt đầu **bên trong** object thật rồi. Proxy ở ngoài không hề hay biết, nên phần gắn thêm cho {{placeInner}} không chạy. Nếu {{place()}} tự nó không có {{@Transactional}} thì thậm chí không có transaction nào cả: lệnh INSERT đã ghi thật xuống DB (autocommit từng lệnh), lỗi phía sau không cứu được nữa.

Cách khắc phục xếp theo độ ưu tiên:

1. **Tách {{placeInner}} sang một bean riêng** rồi gọi qua bean đó — lời gọi đi từ ngoài vào, bắt buộc qua proxy. Cách sạch nhất.
2. **Tự tiêm chính service vào chính nó** (self-injection với {{@Lazy}} để tránh vòng khởi tạo): gọi qua biến proxy tự tiêm. Chạy được nhưng hơi "mẹo".
3. **{{AopContext.currentProxy()}}**: ép Spring đưa proxy hiện tại ra ngoài. Có tính coupling (ràng buộc) với hạ tầng Spring; chỉ dùng khi bắt buộc.

### Proxy thủ công: cache mà không sửa class gốc

~~~java
class CachingProxy implements PriceService {
    private final PriceService delegate;                 // object thật
    private final Map<String, Integer> cache = new HashMap<>();

    public int priceOf(String sku) {
        Integer hit = cache.get(sku);
        if (hit != null) return hit;                     // không gọi object thật
        int value = delegate.priceOf(sku);               // gọi thật một lần
        cache.put(sku, value);
        return value;
    }
}
~~~

Đây là bản thu nhỏ của cách Spring làm: cùng interface, bọc một delegate, chèn hành vi trước/sau. {{@Cacheable}} của Spring, bảo mật theo method ({{@PreAuthorize}}), và **lazy loading** của JPA/Hibernate (nạp quan hệ lười khi chạm vào) đều là proxy.

### Hai cách Spring sinh proxy: JDK dynamic proxy và CGLIB

| | JDK dynamic proxy | CGLIB proxy (mặc định Spring Boot) |
|---|---|---|
| Cơ chế | Sinh class implement interface lúc runtime ({{java.lang.reflect.Proxy}}) | Sinh subclass của class thật bằng bytecode |
| Điều kiện | Bean phải có interface | Bean không cần interface |
| Giới hạn | Caller chỉ thấy interface | Method {{final}}, class {{final}}, method {{private}} không qua proxy được |

Hệ quả thực tế: class của bạn {{final}} hoặc method {{final}} thì {{@Transactional}} gắn lên đó có thể âm thầm không có tác dụng. Đây là bẫy production thật, không phải lý thuyết.

### Khi nào KHÔNG nên dùng Proxy

- Việc vòng ngoài đơn giản và chỉ ở một chỗ: viết thẳng trong method rõ ràng hơn một lớp proxy.
- Proxy bắt đầu chứa logic nghiệp vụ: proxy chỉ làm việc cắt ngang (log, cache, transaction, kiểm quyền), nghiệp vụ ở lại object thật.
- Đừng dựa vào proxy cho những hành vi mà code trong cùng class gọi nhau: self-invocation là giới hạn cố hữu, phải thiết kế bean boundary (ranh giới bean) cho đúng ngay từ đầu.

### Bẫy production hay gặp

- **Thứ tự nhiều proxy chồng nhau**: transaction phải ở ngoài cùng; cache đặt ngoài transaction có thể trả dữ liệu chưa commit. Spring xếp thứ tự theo {{@Order}} — cần nắm khi debug.
- **Ngoại lệ checked**: mặc định chỉ {{RuntimeException}} và {{Error}} gây rollback; ngoại lệ checked (kế thừa {{Exception}} mà không phải runtime) thì commit bình thường trừ khi khai báo {{rollbackFor}}.
- **Equality qua proxy**: gọi {{equals/hashCode/toString}} trên proxy CGLIB có thể hành xử khác object thật — ngạc nhiên khi debug.
- Ví dụ đời thực: endpoint tạo đơn lưu thành công một nửa (đơn đã INSERT, trừ kho lỗi) vì gọi nội bộ bỏ qua transaction. Triệu chứng: đơn "ma" không có dòng kho tương ứng, đối soát cuối ngày lệch vài chục đơn. Sau khi tách method nội bộ sang bean riêng, tỉ lệ lệch về 0 trong tuần đối soát tiếp theo.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 90 giây): "Spring không hề 'phép thuật hóa' annotation. Khi bean có {{@Transactional}}, Spring đưa cho caller một proxy bọc bean thật. Gọi từ ngoài vào thì proxy mở transaction, gọi method thật, commit hoặc rollback. Nhưng gọi nội bộ bằng {{this}} thì lời gọi không đi qua proxy, nên annotation trên method được gọi mất tác dụng — đó là self-invocation. Cách sửa chuẩn là tách method đó sang bean riêng để lời gọi buộc phải qua proxy. Ngoài ra còn giới hạn method final với CGLIB proxy, và mặc định chỉ rollback với RuntimeException."

> Senior tip: khi một @Transactional "không rollback", hãy hỏi theo thứ tự: gọi qua proxy chưa (self-invocation)? method có final không? ngoại lệ ném ra có phải RuntimeException không? Ba câu này xử lý phần lớn sự cố kiểu đó.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: JDK proxy khác CGLIB thế nào; vì sao @Transactional không rollback với checked exception; tự tiêm chính mình (self-injection) hoạt động ra sao; proxy trong JPA lazy loading khác proxy của Spring AOP ở điểm nào.`,
  exercises: [
    {
      title: 'Viết CachingPriceProxy bọc PriceService',
      prompt: `Interface {{PriceService}} có {{int priceOf(String sku)}}. Class thật {{RealPriceService}} đếm số lần bị gọi qua {{callCount()}} và trả giá cố định theo sku: "A" → 100, "B" → 250, sku khác ném {{IllegalArgumentException}}.

Hãy viết {{CachingPriceProxy}} implement {{PriceService}}, nhận một {{PriceService}} qua constructor. Cùng một sku chỉ gọi delegate một lần rồi lấy từ cache; sku khác nhau gọi riêng; sku lỗi (delegate ném ngoại lệ) **không** được lưu vào cache.`,
      starter: `interface PriceService {
    int priceOf(String sku);
}

class RealPriceService implements PriceService {
    private int calls;

    public int priceOf(String sku) {
        calls++;
        switch (sku) {
            case "A": return 100;
            case "B": return 250;
            default: throw new IllegalArgumentException("unknown sku: " + sku);
        }
    }

    public int callCount() {
        return calls;
    }
}

class CachingPriceProxy implements PriceService {
    private final PriceService delegate;

    CachingPriceProxy(PriceService delegate) {
        this.delegate = delegate;
    }

    public int priceOf(String sku) {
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
        RealPriceService real = new RealPriceService();
        PriceService proxy = new CachingPriceProxy(real);
        check("returns real price first time", () -> eq(100, proxy.priceOf("A")));
        check("second call served from cache", () -> {
            eq(100, proxy.priceOf("A"));
            eq(1, real.callCount());
        });
        check("different sku calls delegate again", () -> {
            eq(250, proxy.priceOf("B"));
            eq(250, proxy.priceOf("B"));
            eq(2, real.callCount());
        });
        check("failed lookup is not cached", () -> {
            int before = real.callCount();
            try { proxy.priceOf("ZZ"); throw new AssertionError("expected IAE"); }
            catch (IllegalArgumentException expected) { }
            try { proxy.priceOf("ZZ"); throw new AssertionError("expected IAE"); }
            catch (IllegalArgumentException expected) { }
            eq(before + 2, real.callCount());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface PriceService {
    int priceOf(String sku);
}

class RealPriceService implements PriceService {
    private int calls;

    public int priceOf(String sku) {
        calls++;
        switch (sku) {
            case "A": return 100;
            case "B": return 250;
            default: throw new IllegalArgumentException("unknown sku: " + sku);
        }
    }

    public int callCount() {
        return calls;
    }
}

class CachingPriceProxy implements PriceService {
    private final PriceService delegate;
    private final Map<String, Integer> cache = new HashMap<>();

    CachingPriceProxy(PriceService delegate) {
        this.delegate = delegate;
    }

    public int priceOf(String sku) {
        Integer hit = cache.get(sku);
        if (hit != null) return hit;
        int value = delegate.priceOf(sku);   // ném lỗi thì chưa kịp put: không cache lỗi
        cache.put(sku, value);
        return value;
    }
}`,
      hints: [
        'Giữ một {{Map<String, Integer>>}} trong proxy; kiểm tra cache trước, miss mới gọi delegate rồi put kết quả.',
        'Đặt lệnh {{put}} **sau** lời gọi delegate: nếu delegate ném ngoại lệ, dòng put không bao giờ chạy nên lỗi không bị cache.',
      ],
      explain: `Proxy có cùng interface với object thật nên caller thay đổi duy nhất một chỗ: tiêm proxy thay vì object thật. Hành vi cộng thêm (cache) nằm trọn trong proxy, class gốc không bị sửa.

Lỗi hay gặp: dùng {{computeIfAbsent}} mà bên trong lambda lại gọi lambda đệ quy, hoặc cache cả giá trị lỗi/kết quả tạm thời. Lưu ý thêm: bản cache trong bộ nhớ này không an toàn khi nhiều thread ghi đồng thời — production cần {{ConcurrentHashMap}} hoặc cache có quản lý hết hạn như Caffeine/Redis.`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{@Transactional}} trên method được gọi nội bộ trong cùng class không có tác dụng?',
      options: [
        'Vì Spring không đọc annotation private',
        'Vì lời gọi bằng {{this}} không đi qua proxy, mà proxy mới là nơi mở/đóng transaction',
        'Vì annotation chỉ có tác dụng với method static',
        'Vì transaction luôn bị tắt trong cùng một class',
      ],
      answer: 1,
      explain: 'Caller bên ngoài nhận proxy nên lời gọi đầu vào qua proxy và mở transaction. Nhưng khi method nội bộ gọi this.methodKhac() thì lời gọi nằm hoàn toàn trong object thật, không chạm proxy, nên phần transaction của method được gọi không hề chạy. Sửa bằng cách tách sang bean riêng.',
    },
    {
      q: 'Điều kiện nào khiến CGLIB proxy không intercept được method?',
      options: [
        'Method có tham số',
        'Method hoặc class được khai báo final (và method private)',
        'Method ném RuntimeException',
        'Bean nằm trong cùng package',
      ],
      answer: 1,
      explain: 'CGLIB tạo subclass của bean thật và ghi đè method. Class final không tạo được subclass, method final/private không ghi đè được, nên proxy đứng ngoài nhưng không chèn được hành vi vào các method đó.',
    },
    {
      q: 'Mặc định, {{@Transactional}} rollback khi method ném ngoại lệ loại nào?',
      options: [
        'Mọi ngoại lệ, kể cả checked',
        'Chỉ {{Error}} và các ngoại lệ kế thừa {{RuntimeException}}',
        'Chỉ NullPointerException',
        'Không bao giờ rollback',
      ],
      answer: 1,
      explain: 'Quy ước Spring: RuntimeException và Error gây rollback; checked exception thì commit trừ khi khai báo rollbackFor. Đây là lý do nhiều trường hợp "ném lỗi mà dữ liệu vẫn lưu" — cần kiểm tra cả loại ngoại lệ lẫn self-invocation.',
    },
  ],
  related: ['patterns-005'],
  tags: ['proxy', 'spring-aop', 'transactional', 'self-invocation'],
  refs: [
    { type: 'video', title: 'Proxy Pattern – Design Patterns (ep 10)', url: 'https://www.youtube.com/watch?v=NwaabHqPHeM', note: 'giải thích proxy lười khởi tạo trong GoF' },
    { type: 'doc', title: 'Transaction Management', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction.html', note: 'cách Spring dùng proxy cho @Transactional và quy tắc rollback mặc định' },
  ],
},
{
  id: 'lesson-patterns-009',
  track: 'patterns',
  order: 9,
  title: 'Chain of Responsibility: chuyền yêu cầu qua dãy handler và filter cho tới khi có nơi xử lý',
  level: 'mid',
  minutes: 30,
  goals: [
    'Phân biệt hai biến thể của chuỗi: xử lý-đến-khi-xong (thì dừng) và mọi handler đều chạy (filter/validator thu thập lỗi)',
    'Nối được một chuỗi handler bằng liên kết next và thêm/bớt handler mà không sửa code gọi',
    'Kể được ba vị trí thật trong hệ Java: Servlet Filter, Spring Security filter chain, HandlerInterceptor',
  ],
  body: `**Tóm tắt:** Chain of Responsibility (chuỗi trách nhiệm) biến mỗi bước xử lý thành một object độc lập — gọi là **handler** (bên xử lý) — nối chúng thành một dãy bằng liên kết "next" (kẻ tiếp theo). Yêu cầu đi vào đầu dãy; mỗi handler tự quyết: xử lý ngay và dừng, xử lý một phần rồi chuyển tiếp, hoặc không làm được thì chuyển tiếp nguyên vẹn. Code gửi yêu cầu không cần biết handler nào sẽ xử lý cuối cùng.

Ví dụ đời thường: phòng ban duyệt giấy. Nhân viên gửi đơn lên trưởng nhóm; vượt thẩm quyền thì chuyển lên trưởng phòng; phòng biết việc thì ký và dừng. Người gửi không cần nhớ phòng nào phụ trách mức nào.

### Vấn đề: validation lồng nhau trong một method khổng lồ

Trước khi tạo đơn hàng, cần chặn hàng loạt điều kiện theo thứ tự:

~~~java
void validate(CreateOrderRequest r) {
    if (r.items() == null || r.items().isEmpty()) {
        throw new IllegalArgumentException("empty order");
    } else {
        if (r.amount() <= 0) {
            throw new IllegalArgumentException("amount must be > 0");
        } else {
            if (userRepo.isBlacklisted(r.userId())) {
                throw new IllegalArgumentException("user blacklisted");
            } else {
                if (accountRepo.balanceOf(r.userId()) < r.amount()) {
                    throw new IllegalArgumentException("insufficient balance");
                }
                // ... còn tiếp vài if nữa, lồng sâu dần
            }
        }
    }
}
~~~

Hỏng ở đâu? Thêm một rule là thêm một tầng lồng; muốn bỏ một rule cho một loại đơn đặc biệt thì cắt giữa method; test từng rule phải dựng cả method. Thứ tự các bước bị khóa cứng trong thân hàm.

### Cấu trúc: mỗi handler vừa xử lý vừa nắm kẻ tiếp theo

~~~flow
title: Chain of Responsibility — duyệt chi phí
dir: LR
req[Yêu cầu duyệt] -> lead[TeamLead: tối đa 10tr]
lead -> mgr[Manager: tối đa 50tr]
mgr -> dir[Director: không giới hạn]
lead --> end[Kết quả trả về]: xử lý được thì dừng
mgr --> end: xử lý được thì dừng
dir --> end: hết chuỗi thì từ chối
~~~

~~~seq
title: Khoản 20 triệu đi qua chuỗi
actors: Client | TeamLead | Manager | Director
Client -> TeamLead: approve(req 20tr)
TeamLead -> TeamLead: vượt hạn mức 10tr, chuyển tiếp
TeamLead -> Manager: approve(req)
Manager -> Manager: trong hạn mức 50tr
Manager --> Client: MANAGER xử lý xong, dừng chuỗi
~~~

### Code sau khi áp dụng: khung lớp cha giữ logic chuyền tiếp

~~~java
abstract class Handler {
    private Handler next;

    public Handler setNext(Handler next) {   // nối chuỗi, trả next để nối fluent
        this.next =next;
        return next;
    }

    public final String handle(Request r) {  // khung cố định
        String result = tryHandle(r);        // việc riêng của từng handler
        if (result != null) return result;   // xử lý xong thì dừng
        return next != null ? next.handle(r) : "REJECTED";
    }

    protected abstract String tryHandle(Request r);  // null = không xử lý được
}
~~~

Đặt {{handle()}} là {{final}} giống bài Factory Method: lớp cha bảo đảm đúng một quy tắc chuyền tiếp cho mọi handler, lớp con chỉ điền phần việc của mình. Thêm một mức duyệt mới = thêm một lớp con + nối vào chuỗi ở đúng vị trí, không sửa các handler cũ.

### Hai biến thể phải phân biệt rõ (điểm interviewer thích gài)

| | Xử lý-đến-khi-xong | Mọi handler đều chạy |
|---|---|---|
| Ví dụ | Duyệt chi phí theo hạn mức | Servlet Filter chain, validator thu thập **tất cả** lỗi |
| Handler làm gì | Xử lý được thì **dừng**, không thì chuyển tiếp | Làm phần việc của mình rồi **luôn** chuyển tiếp |
| Dữ liệu đi qua | Request thường không đổi | Request/response được sửa dọc đường (thêm header, đánh dấu đã lọc) |
| Trả lời lỗi | Một kết quả duy nhất | Gom nhiều lỗi để báo một lần cho user |

Biến thể thứ hai có tên gọi quen thuộc trong web Java: **filter chain** (chuỗi bộ lọc). Một **filter** (bộ lọc) là thành phần chặn trước controller — **controller** là nơi nhận request HTTP và trả response — để làm việc chung: ghi log, xác thực, chống CSRF.

### Trong JDK / Spring: bạn đã dùng chuỗi này hằng ngày

- **Servlet Filter** (chuẩn Java EE/Jakarta): Tomcat gọi các filter theo thứ tự khai báo, mỗi filter nhận {{FilterChain}} và quyết định tự xử lý, gọi tiếp chuỗi, hay chặn luôn.
- **Spring Security**: một chuỗi filter kinh điển — kiểm tra đăng nhập, kiểm tra CSRF (kiểu tấn công giả mạo request từ trang độc hại), kiểm tra quyền — chạy trước mọi controller. Thứ tự filter ở đây quyết định bảo mật.
- **Spring MVC HandlerInterceptor**: tiền xử lý trước controller, hậu xử lý sau, có thể chặn request bằng cách trả về false.
- JDK thuần: {{java.util.logging}} có chuỗi Handler theo cấp độ; còn trong đời sống code bank của bạn, chuỗi duyệt lệnh thanh toán theo hạn mức chính là ví dụ gốc.

### Khi nào KHÔNG nên dùng

- Chỉ có hai bước cố định và không bao giờ đổi thứ tự: hai hàm gọi tuần tự trong một method dễ hiểu hơn cả chuỗi.
- Các bước có phụ thuộc dữ liệu phức tạp hai chiều (bước sau cần dữ liệu bước trước tính ra ngoài request): chuỗi ép mọi thứ qua một object request dùng chung sẽ thành "túi rác".
- Số handler cố định nhỏ và thứ tự đã ổn định từ thiết kế: đừng tạo framework chuỗi cho một pipeline 3 bước.

### Bẫy production hay gặp

- **Thứ tự sai**: filter log đặt sau filter chặn sẽ không bao giờ có dữ liệu của request bị chặn; kiểm tra quyền đặt sau khi đã đọc DB là lãng phí và lộ thông tin.
- **Handler nuốt ngoại lệ**: bắt ngoại lệ rồi trả về null/tiếp tục — chuỗi chạy tiếp như chưa có gì, lỗi biến mất im lặng.
- **Vòng lặp chuỗi**: setNext nhầm chính handler đó cho chính nó → chạy vô hạn và treo luồng xử lý. Cần test nối chuỗi và giới hạn nếu cho cấu hình động.
- **Không dừng khi đáng lẽ phải dừng**: validator kiểu thu thập-lỗi mà handler nào đó ném ngoại lệ hard-fail sẽ mất sạch các lỗi đã gom.
- Ví dụ đời thực: cổng API thêm bước chống giả mạo chữ ký (**signature**: chuỗi ký số kiểm chứng request đúng từ đối tác gửi). Đặt bước này làm handler đầu chuỗi: request sai chữ ký bị chặn trước khi tốn một truy vấn DB nào, và log tỉ lệ request bị chặn theo đối tác để phát hiện đối tác cấu hình sai sớm.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60 giây): "Chain of Responsibility tách mỗi bước xử lý thành một handler độc lập nối nhau bằng liên kết next. Handler tự quyết xử lý và dừng, hay chuyển tiếp. Tôi phân biệt hai biến thể: kiểu tìm người xử lý như duyệt hạn mức, và kiểu mọi filter đều chạy như Servlet filter chain hay validator gom lỗi. Ưu điểm là thêm, bớt, đảo thứ tự handler không sửa code gọi; nhược điểm là luồng thực thi khó lần theo nếu chuỗi dài, nên phải log rõ mỗi handler đã qua hay dừng ở đâu."

> Senior tip: chuỗi dài là chuỗi khó debug nhất — luôn log (hoặc metrics) tên từng handler đã đi qua kèm quyết định dừng/chuyển tiếp, nếu không production sẽ chỉ thấy "nó bị từ chối đâu đó trong chuỗi".

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: chuỗi này khác Strategy ở chỗ nào (Strategy chọn một thuật toán từ đầu, Chain chọn người xử lý dọc đường); Filter chain trong Spring Security gồm những filter nào; làm sao test từng handler độc lập; khi nào chuỗi trở thành phản kiến trúc.`,
  exercises: [
    {
      title: 'Nối chuỗi duyệt chi phí TeamLead → Manager → Director',
      prompt: `Cho interface dữ liệu {{ExpenseRequest}} gồm {{id()}} và {{amountVnd()}}. Lớp cha trừu tượng {{Approver}} đã cài sẵn khung: {{setNext(Approver)}}, {{approve(ExpenseRequest)}} gọi {{tryApprove(r)}}; trả về khác null thì dừng chuỗi, null thì chuyển cho next, hết chuỗi trả "REJECTED:" + id.

Hãy cài đặt {{tryApprove}} cho ba lớp con: {{TeamLeadApprover}} duyệt khoản tối đa 10_000_000 với kết quả "TEAM_LEAD:" + id; {{ManagerApprover}} tối đa 50_000_000 với "MANAGER:" + id; {{DirectorApprover}} duyệt mọi khoản với "DIRECTOR:" + id. Khoản vượt hạn mức của mình trả null để chuyển tiếp.`,
      starter: `final class ExpenseRequest {
    private final String id;
    private final long amountVnd;

    ExpenseRequest(String id, long amountVnd) {
        this.id = id;
        this.amountVnd = amountVnd;
    }

    String id() { return id; }
    long amountVnd() { return amountVnd; }
}

abstract class Approver {
    private Approver next;

    public Approver setNext(Approver next) {
        this.next = next;
        return next;
    }

    public final String approve(ExpenseRequest r) {
        String result = tryApprove(r);
        if (result != null) return result;
        return next != null ? next.approve(r) : "REJECTED:" + r.id();
    }

    protected abstract String tryApprove(ExpenseRequest r);
}

class TeamLeadApprover extends Approver {
    protected String tryApprove(ExpenseRequest r) {
        throw new UnsupportedOperationException("TODO");
    }
}

class ManagerApprover extends Approver {
    protected String tryApprove(ExpenseRequest r) {
        throw new UnsupportedOperationException("TODO");
    }
}

class DirectorApprover extends Approver {
    protected String tryApprove(ExpenseRequest r) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    public static void main(String[] args) {
        Approver lead = new TeamLeadApprover();
        lead.setNext(new ManagerApprover()).setNext(new DirectorApprover());
        check("small expense handled by team lead",
                "TEAM_LEAD:R1".equals(lead.approve(new ExpenseRequest("R1", 5_000_000L))),
                "got " + lead.approve(new ExpenseRequest("R1", 5_000_000L)));
        check("medium expense handled by manager",
                "MANAGER:R2".equals(lead.approve(new ExpenseRequest("R2", 20_000_000L))),
                "got " + lead.approve(new ExpenseRequest("R2", 20_000_000L)));
        check("large expense handled by director",
                "DIRECTOR:R3".equals(lead.approve(new ExpenseRequest("R3", 500_000_000L))),
                "got " + lead.approve(new ExpenseRequest("R3", 500_000_000L)));
        check("boundary amount at lead limit",
                "TEAM_LEAD:R4".equals(lead.approve(new ExpenseRequest("R4", 10_000_000L))),
                "got " + lead.approve(new ExpenseRequest("R4", 10_000_000L)));
        Approver shortChain = new TeamLeadApprover();
        shortChain.setNext(new ManagerApprover());
        check("no handler left means rejected",
                "REJECTED:R9".equals(shortChain.approve(new ExpenseRequest("R9", 99_000_000L))),
                "got " + shortChain.approve(new ExpenseRequest("R9", 99_000_000L)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `final class ExpenseRequest {
    private final String id;
    private final long amountVnd;

    ExpenseRequest(String id, long amountVnd) {
        this.id = id;
        this.amountVnd = amountVnd;
    }

    String id() { return id; }
    long amountVnd() { return amountVnd; }
}

abstract class Approver {
    private Approver next;

    public Approver setNext(Approver next) {
        this.next = next;
        return next;
    }

    public final String approve(ExpenseRequest r) {
        String result = tryApprove(r);
        if (result != null) return result;
        return next != null ? next.approve(r) : "REJECTED:" + r.id();
    }

    protected abstract String tryApprove(ExpenseRequest r);
}

class TeamLeadApprover extends Approver {
    protected String tryApprove(ExpenseRequest r) {
        return r.amountVnd() <= 10_000_000L ? "TEAM_LEAD:" + r.id() : null;
    }
}

class ManagerApprover extends Approver {
    protected String tryApprove(ExpenseRequest r) {
        return r.amountVnd() <= 50_000_000L ? "MANAGER:" + r.id() : null;
    }
}

class DirectorApprover extends Approver {
    protected String tryApprove(ExpenseRequest r) {
        return "DIRECTOR:" + r.id();
    }
}`,
      hints: [
        'Mỗi handler chỉ cần một câu hỏi hạn mức: trong hạn mức thì trả chuỗi kết quả, ngoài hạn mức trả về null để khung ở lớp cha chuyển tiếp.',
        'Đừng viết logic gọi next trong lớp con — {{approve()}} ở lớp cha đã làm việc đó rồi.',
      ],
      explain: `Điểm hay của bài tập: logic chuyền tiếp nằm duy nhất trong {{approve()}} (đặt {{final}}), còn mỗi lớp con chỉ trả lời "khoản này có thuộc thẩm quyền của tôi không". Thêm cấp phó giám đốc = thêm một lớp con và nối vào chuỗi, không sửa ba lớp cũ.

Lỗi hay gặp: trả về chuỗi "REJECTED" ngay trong TeamLeadApprover khi vượt hạn mức — chuỗi sẽ dừng sai chỗ và Manager/Director không bao giờ được hỏi. Quy ước "null means pass it on" phải nhất quán ở mọi handler.`,
    },
  ],
  check: [
    {
      q: 'Chain of Responsibility khác Strategy ở điểm cốt lõi nào?',
      options: [
        'Strategy dùng interface, Chain thì không',
        'Strategy chọn một thuật toán từ đầu theo cấu hình; Chain để mỗi handler dọc đường tự quyết xử lý và dừng hay chuyển tiếp',
        'Chain luôn chạy mọi handler, Strategy luôn dừng ở handler đầu',
        'Strategy chỉ dùng cho duyệt chi phí',
      ],
      answer: 1,
      explain: 'Với Strategy, client chọn sẵn thuật toán nào sẽ chạy và chỉ một thuật toán đó chạy. Với Chain, không ai chọn trước: yêu cầu đi dọc chuỗi và handler phù hợp kết thúc quá trình — hoặc mọi handler đều chạy ở biến thể filter chain.',
    },
    {
      q: 'Servlet Filter chain thuộc biến thể nào của Chain of Responsibility?',
      options: [
        'Xử lý-đến-khi-xong: một filter xử lý thì các filter sau không chạy',
        'Mọi handler đều chạy: mỗi filter làm phần việc rồi gọi tiếp chuỗi trừ khi chủ động chặn',
        'Không thuộc biến thể nào',
        'Chỉ chạy khi có ngoại lệ',
      ],
      answer: 1,
      explain: 'Filter chain cho phép mỗi filter sửa request/response và gọi tiếp FilterChain; chỉ khi một filter từ chối (ví dụ sai chữ ký) thì chuỗi mới dừng và request không tới controller. Đây là biến thể "tất cả cùng chạy" trái ngược với biến thể tìm-người-duyệt.',
    },
    {
      q: 'Bẫy production kinh điển của chuỗi phê duyệt là gì?',
      options: [
        'Tên handler quá dài',
        'Một handler nuốt ngoại lệ hoặc trả kết quả dừng sai chỗ, khiến chuỗi dừng âm thầm ở nơi không ai ngờ',
        'Chuỗi có nhiều hơn ba handler',
        'Handler cuối cùng luôn trả REJECTED',
      ],
      answer: 1,
      explain: 'Vì quyết định dừng/chuyển tiếp nằm rải trong từng handler, một handler trả kết quả sai hoặc bắt ngoại lệ rồi cho qua sẽ làm chuỗi sai hành vi mà không có điểm kiểm soát tập trung. Log từng handler đã qua là biện pháp phòng vệ tối thiểu.',
    },
  ],
  related: ['patterns-001', 'patterns-003'],
  tags: ['chain-of-responsibility', 'filter-chain', 'validator'],
  refs: [
    { type: 'video', title: 'The Chain of Responsibility Pattern Explained & Implemented | Behavioral Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=FafNcoBvVQo', note: 'ví dụ duyệt theo thẩm quyền và biến thể xử lý tuần tự' },
    { type: 'doc', title: 'Chain of Responsibility Pattern', url: 'https://refactoring.guru/design-patterns/chain-of-responsibility', note: 'định nghĩa GoF, khi nào dùng và khi nào tránh' },
  ],
},
{
  id: 'lesson-patterns-010',
  track: 'patterns',
  order: 10,
  title: 'State: đổi hành vi theo vòng đời đơn hàng/giao dịch thay cho if-else trên trạng thái',
  level: 'senior',
  minutes: 40,
  goals: [
    'Mô tả được ba vai trò Context, State và Concrete State, và một bảng chuyển đổi trạng thái hợp lệ từ đề bài nghiệp vụ',
    'Viết được một State pattern đầy đủ với chuyển đổi trái phép bị từ chối bằng exception rõ ràng',
    'Phân biệt được khi enum + switch đủ dùng với khi cần class state riêng cho từng trạng thái',
  ],
  body: `**Tóm tắt:** State pattern biến mỗi trạng thái của một object thành một class riêng. Object chính (gọi là **Context**) giữ một tham chiếu tới "state hiện tại" và ủy quyền mọi hành động cho state đó. Cùng một lời gọi — ví dụ {{pay()}} — sẽ hành xử khác nhau tùy state hiện tại, và chuyển trạng thái hợp lệ được quyết định ngay trong class của state đang đứng.

Ví dụ đời thường: đèn giao thông. Cùng một hành động "xe đi qua" thì được phép khi đèn xanh và bị cấm khi đèn đỏ. Bảng cho phép/cấm không nằm rải rác trong đầu mọi tài xế, mà gắn chặt với tình huống hiện tại.

Một **máy trạng thái hữu hạn** (finite-state machine) là tập hợp các trạng thái cố định cộng với bảng chuyển đổi: từ trạng thái nào, hành động nào được đi tới trạng thái nào. Đơn hàng, vé hỗ trợ, giao dịch thanh toán đều là máy trạng thái.

### Vấn đề: vòng đời đơn hàng bị viết thành rừng if-else

~~~java
void pay(Order o) {
    if (o.status == CREATED) {
        o.status = PAID;
        chargeCard(o);
    } else if (o.status == PAID) {
        throw new IllegalStateException("already paid");
    } else if (o.status == SHIPPED) {
        throw new IllegalStateException("already shipped");
    } else {
        throw new IllegalStateException("cancelled");
    }
}

void ship(Order o) {
    if (o.status == PAID) {
        o.status = SHIPPED;
        createShipment(o);
    } else if (o.status == CREATED) {
        // Quên nhánh này ở một chỗ khác thì đơn chưa trả tiền cũng được giao!
        throw new IllegalStateException("unpaid");
    }
    // ...
}
~~~

Dấu hiệu bệnh: cùng một câu hỏi "đang ở trạng thái nào" bị hỏi lại ở mọi method; thêm trạng thái REFUNDED là phải rà soát mọi method; tệ nhất là **quên một nhánh** cho phép chuyển đổi trái phép lọt qua — ví dụ hủy đơn đã giao hoặc giao đơn chưa trả tiền.

### Cấu trúc: context ủy quyền, state tự quyết chuyển đổi

~~~flow
title: Vòng đời đơn hàng
dir: TB
created[CREATED: mới tạo] -> paid[PAID: đã trả tiền]: pay
created -> cancelled[CANCELLED]: cancel
paid -> shipped[SHIPPED: đã giao]: ship
paid -> cancelled: cancel
shipped --> blocked[Ném IllegalStateException]: pay/ship/cancel bị cấm
~~~

~~~seq
title: Trả tiền rồi ship; hủy sau khi giao phải bị cấm
actors: Client | Order | PaidState | ShippedState
Client -> Order: pay()
Order -> PaidState: onPay — chưa ở đó, xem CreatedState
Order --> Client: PAID
Client -> Order: ship()
Order -> PaidState: onShip
PaidState -> Order: setState(ShippedState)
Order --> Client: SHIPPED
Client -> Order: cancel()
Order -> ShippedState: onCancel
ShippedState --> Client: IllegalStateException
~~~

### Code sau khi áp dụng

~~~java
class Order {                                  // Context
    private OrderState state = new CreatedState();

    void setState(OrderState s) { this.state = s; }
    String status() { return state.name(); }

    String pay()    { return state.onPay(this); }
    String ship()   { return state.onShip(this); }
    String cancel() { return state.onCancel(this); }
}

class CreatedState implements OrderState {
    public String onPay(Order o) {
        o.setState(new PaidState());
        return "PAID";
    }
    public String onShip(Order o) {
        throw new IllegalStateException("Cannot ship an unpaid order");
    }
    public String onCancel(Order o) {
        o.setState(new CancelledState());
        return "CANCELLED";
    }
    public String name() { return "CREATED"; }
}
~~~

Điểm cốt lõi: bảng chuyển đổi hợp lệ **nằm ngay trong class của từng state**. Thêm trạng thái REFUNDED = thêm một class, không đụng vào các class cũ. Compiler ép lớp state mới phải khai báo hành vi cho mọi hành động — không quên nhánh như cách if-else.

### State class khác enum + switch ở đâu?

| Tình huống | Enum + switch một chỗ | State class riêng |
|---|---|---|
| Số trạng thái | 2–4, ổn định | Nhiều, còn tăng |
| Hành vi mỗi trạng thái | Giống nhau, chỉ khác dữ liệu | Rất khác nhau, có logic riêng |
| Nơi quyết định chuyển đổi | Một method trung tâm (dễ đọc bảng tổng) | Rải theo từng state class (dễ thêm mới) |
| Test | Test method trung tâm | Test từng state class độc lập |

Honest trade-off: với vòng đời 3 trạng thái và 2 hành động, enum + một bảng chuyển đổi trong một method là lựa chọn tốt hơn — dễ đọc, dễ log. Chỉ khi các trạng thái phình ra (thêm REFUNDED, PARTIALLY_PAID, ON_HOLD...) và mỗi trạng thái có hành vi riêng đáng kể thì State class mới đáng tiền. Interviewer tôn trọng ứng viên nói cả hai phía.

### Trong JDK / Spring: máy trạng thái xuất hiện ở đâu

- JDK: {{java.lang.Thread.State}} là enum máy trạng thái của luồng (NEW, RUNNABLE, BLOCKED...) — JDK chọn enum vì tập trạng thái cố định và chuyển đổi do JVM kiểm soát.
- JPA/Hibernate: entity có vòng đời transient → managed → detached → removed — đúng một máy trạng thái, và các thao tác ngoài vòng đời hợp lệ (sửa entity detached) là nguồn lỗi kinh điển.
- Spring Batch: {{BatchStatus}} (STARTED, COMPLETED, FAILED...) với các chuyển đổi được kiểm soát chặt — sai chuyển đổi là dừng job ngay.
- Với giao dịch ngân hàng của bạn: trạng thái lưu ở cột DB (enum dạng chuỗi) là chuẩn; state object trong bộ nhớ được dựng lại từ trạng thái DB mỗi khi load đơn. Hai nguồn sự thật phải khớp nhau — DB thắng.

### Khi nào KHÔNG nên dùng

- Chỉ hai trạng thái và một hành động: một boolean hoặc enum là đủ, dựng class là thừa.
- Chuyển đổi do bên ngoài quyết định phần lớn (webhook từ cổng thanh toán tới bất ngờ): vẫn cần bảng chuyển đổi, nhưng hãy tập trung nó ở một service kiểm tra trạng thái DB thay vì tin state object trong bộ nhớ.
- Trạng thái chỉ để hiển thị, không có hành vi riêng theo trạng thái.

### Bẫy production hay gặp

- **Race khi hai request cùng hành động**: hai HTTP request cùng {{pay()}} một đơn — cả hai đọc trạng thái CREATED rồi cùng trừ tiền. Phòng vệ bằng **optimistic locking** (khóa lạc quan: cột version tăng sau mỗi lần sửa; sửa với version cũ thì thất bại và phải thử lại) kèm ràng buộc ở DB.
- **State object và DB lệch nhau**: tiến trình khởi động lại thì state trong bộ nhớ biến mất; load đơn phải dựng lại state từ cột status trong DB, không mặc định CREATED bừa.
- **Ném RuntimeException mơ hồ**: "invalid state" chung chung khiến debug khó; thông báo phải nêu trạng thái hiện tại và hành động bị cấm như trong ví dụ.
- Ví dụ đời thực: đơn hàng giao rồi mà API hủy vẫn thành công vì kiểm tra trạng thái bị bỏ sót ở một endpoint phụ. Triệu chứng: kho ghi nhận hàng đã xuất nhưng đơn báo hủy, đối soát lệch tồn kho cuối tuần. Sau khi chuyển sang bảng chuyển đổi tập trung và có test mọi cặp (trạng thái × hành động), các trường hợp trái phép bị chặn ngay ở tầng nghiệp vụ và có log cảnh báo để theo dõi tấn công thử.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 90 giây): "Khi vòng đời object có nhiều trạng thái và hành vi thay đổi theo trạng thái, tôi chuyển bảng chuyển đổi thành các class state riêng. Context giữ state hiện tại và ủy quyền hành động; mỗi state quyết định hành động đó hợp lệ không và chuyển đi đâu. Ưu điểm là thêm trạng thái mới không sửa code cũ và compiler bắt khai báo đủ hành vi. Nhưng với ít trạng thái cố định, enum cộng một bảng chuyển đổi tập trung thường đơn giản và dễ đọc hơn — tôi sẽ chọn theo độ phức tạp thực tế, đồng thời bảo vệ chuyển đổi bằng khóa lạc quan ở DB vì state trong bộ nhớ không chịu được race giữa các request."

> Senior tip: dù chọn enum hay state class, hãy viết bảng chuyển đổi ra giấy trước khi code và biến nó thành test: mọi cặp (trạng thái, hành động) phải có kết quả kỳ vọng rõ ràng — đó là phần nghiệp vụ dễ sai nhất và khó phát hiện nhất khi chỉ đọc code.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: State khác Strategy ở chỗ nào (Strategy: thuật toán thay thế được, client chọn; State: hành vi tự đổi theo vòng đời, khách hàng không chọn); lưu trạng thái xuống DB thế nào; xử lý hai request pay đồng thời; khi nào enum thắng state class.`,
  exercises: [
    {
      title: 'Cài đặt vòng đời Order: CREATED → PAID → SHIPPED, hủy được trước khi giao',
      prompt: `Cho interface {{OrderState}} với ba hành động {{onPay}}, {{onShip}}, {{onCancel}} (đều nhận {{Order}} và trả chuỗi kết quả) và {{name()}}. Class {{Order}} (Context) đã ủy quyền mọi hành động cho state hiện tại và bắt đầu ở {{CreatedState}}.

Hãy cài đặt bốn state theo bảng chuyển đổi sau. {{CreatedState}}: pay → PAID trả "PAID", ship → ném IllegalStateException, cancel → CANCELLED trả "CANCELLED". {{PaidState}}: pay → ném IllegalStateException, ship → SHIPPED trả "SHIPPED", cancel → CANCELLED trả "CANCELLED". {{ShippedState}}: mọi hành động đều ném IllegalStateException. {{CancelledState}}: mọi hành động đều ném IllegalStateException. {{name()}} của từng state trả đúng tên trạng thái in hoa.`,
      starter: `interface OrderState {
    String onPay(Order order);
    String onShip(Order order);
    String onCancel(Order order);
    String name();
}

class Order {
    private OrderState state = new CreatedState();

    void setState(OrderState newState) { this.state = newState; }
    String status() { return state.name(); }
    String pay() { return state.onPay(this); }
    String ship() { return state.onShip(this); }
    String cancel() { return state.onCancel(this); }
}

class CreatedState implements OrderState {
    public String onPay(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onShip(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onCancel(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String name() { return "CREATED"; }
}

class PaidState implements OrderState {
    public String onPay(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onShip(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onCancel(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String name() { return "PAID"; }
}

class ShippedState implements OrderState {
    public String onPay(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onShip(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onCancel(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String name() { return "SHIPPED"; }
}

class CancelledState implements OrderState {
    public String onPay(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onShip(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String onCancel(Order order) { throw new UnsupportedOperationException("TODO"); }
    public String name() { return "CANCELLED"; }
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
    static void expectISE(Runnable r) {
        try { r.run(); } catch (IllegalStateException e) { return; }
        throw new AssertionError("expected IllegalStateException");
    }
    public static void main(String[] args) {
        check("new order starts CREATED", () -> eq("CREATED", new Order().status()));
        check("pay from CREATED goes to PAID", () -> {
            Order o = new Order();
            eq("PAID", o.pay());
            eq("PAID", o.status());
        });
        check("ship before pay is rejected", () -> expectISE(() -> new Order().ship()));
        check("cancel from CREATED works", () -> {
            Order o = new Order();
            eq("CANCELLED", o.cancel());
            eq("CANCELLED", o.status());
        });
        check("full happy path to SHIPPED", () -> {
            Order o = new Order();
            o.pay();
            eq("SHIPPED", o.ship());
            eq("SHIPPED", o.status());
        });
        check("double pay is rejected", () -> {
            Order o = new Order();
            o.pay();
            expectISE(o::pay);
        });
        check("cancel a PAID order works", () -> {
            Order o = new Order();
            o.pay();
            eq("CANCELLED", o.cancel());
        });
        check("cancel after shipped is rejected", () -> {
            Order o = new Order();
            o.pay();
            o.ship();
            expectISE(o::cancel);
            eq("SHIPPED", o.status());
        });
        check("cancelled order is terminal", () -> {
            Order o = new Order();
            o.cancel();
            expectISE(o::pay);
            expectISE(o::ship);
            expectISE(o::cancel);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface OrderState {
    String onPay(Order order);
    String onShip(Order order);
    String onCancel(Order order);
    String name();
}

class Order {
    private OrderState state = new CreatedState();

    void setState(OrderState newState) { this.state = newState; }
    String status() { return state.name(); }
    String pay() { return state.onPay(this); }
    String ship() { return state.onShip(this); }
    String cancel() { return state.onCancel(this); }
}

class CreatedState implements OrderState {
    public String onPay(Order order) {
        order.setState(new PaidState());
        return "PAID";
    }
    public String onShip(Order order) {
        throw new IllegalStateException("Cannot ship an unpaid order");
    }
    public String onCancel(Order order) {
        order.setState(new CancelledState());
        return "CANCELLED";
    }
    public String name() { return "CREATED"; }
}

class PaidState implements OrderState {
    public String onPay(Order order) {
        throw new IllegalStateException("Order already paid");
    }
    public String onShip(Order order) {
        order.setState(new ShippedState());
        return "SHIPPED";
    }
    public String onCancel(Order order) {
        order.setState(new CancelledState());
        return "CANCELLED";
    }
    public String name() { return "PAID"; }
}

class ShippedState implements OrderState {
    public String onPay(Order order) {
        throw new IllegalStateException("Order already shipped");
    }
    public String onShip(Order order) {
        throw new IllegalStateException("Order already shipped");
    }
    public String onCancel(Order order) {
        throw new IllegalStateException("Cannot cancel a shipped order");
    }
    public String name() { return "SHIPPED"; }
}

class CancelledState implements OrderState {
    public String onPay(Order order) {
        throw new IllegalStateException("Order already cancelled");
    }
    public String onShip(Order order) {
        throw new IllegalStateException("Order already cancelled");
    }
    public String onCancel(Order order) {
        throw new IllegalStateException("Order already cancelled");
    }
    public String name() { return "CANCELLED"; }
}`,
      hints: [
        'Mỗi state chỉ cần tự trả lời ba câu hỏi: hành động này từ trạng thái của tôi có hợp lệ không, hợp lệ thì chuyển sang state nào bằng {{order.setState(...)}}.',
        'Hành động không hợp lệ phải ném {{IllegalStateException}} với thông báo nêu rõ trạng thái hiện tại — đừng trả về chuỗi kết quả giả.',
      ],
      explain: `Bảng chuyển đổi trong đề bài được dịch trực tiếp thành hành vi từng class: chuyển đổi hợp lệ gọi {{setState}} với state mới, chuyển đổi trái phép ném ngoại lệ. Nhờ interface {{OrderState}}, compiler bắt mọi class state phải khai báo đủ ba hành động — không thể "quên nhánh" như cách if-else.

Lỗi hay gặp: quên gọi {{setState}} nên {{status()}} không đổi dù trả về "PAID"; hoặc state cuối (SHIPPED/CANCELLED) vẫn cho qua một hành động nào đó thay vì chặn hết. Production thật còn phải khóa lạc quan ở DB vì hai request đồng thời không chia sẻ cùng một object Order trong bộ nhớ.`,
    },
  ],
  check: [
    {
      q: 'State pattern khác Strategy pattern ở điểm quyết định nhất nào?',
      options: [
        'State dùng class, Strategy dùng interface',
        'Strategy: client chọn thuật toán thay thế được; State: hành vi tự đổi theo trạng thái hiện tại của chính object trong vòng đời của nó',
        'State chỉ dùng cho đơn hàng, Strategy chỉ dùng cho thanh toán',
        'Không khác gì nhau, chỉ khác tên',
      ],
      answer: 1,
      explain: 'Ở Strategy, người gọi quyết định dùng thuật toán nào và các thuật toán độc lập với nhau. Ở State, cùng một object tự thay đổi hành vi khi chuyển trạng thái; client không chọn state, client chỉ gọi hành động và state hiện tại quyết định kết quả.',
    },
    {
      q: 'Khi nào enum + switch một chỗ tốt hơn các class State riêng?',
      options: [
        'Khi có trên 10 trạng thái',
        'Khi số trạng thái ít và cố định, hành vi mỗi trạng thái đơn giản — enum dễ đọc và dễ log bảng chuyển đổi hơn',
        'Khi dùng Spring',
        'Khi trạng thái được lưu trong DB',
      ],
      answer: 1,
      explain: 'State class thắng khi trạng thái nhiều và mỗi trạng thái có logic riêng đáng kể. Ngược lại, enum tập trung bảng chuyển đổi ở một method giúp đọc tổng thể vòng đời dễ hơn — đánh đổi là sửa method trung tâm khi thêm trạng thái.',
    },
    {
      q: 'Bẫy production nào xảy ra dù bạn đã viết State pattern đúng?',
      options: [
        'Hai request đồng thời cùng pay() một đơn vì state trong bộ nhớ không khóa được race giữa các tiến trình',
        'State class làm chậm chương trình',
        'Không thể lưu trạng thái xuống DB',
        'Compiler không kiểm tra đủ hành vi',
      ],
      answer: 0,
      explain: 'State object chỉ tồn tại trong một tiến trình. Hai request pay đồng thời có thể cùng đọc CREATED và trừ tiền hai lần; cần thêm optimistic locking bằng cột version và ràng buộc chuyển đổi ở DB. Pattern tổ chức code, nó không thay thế đồng bộ dữ liệu.',
    },
  ],
  related: ['patterns-006'],
  tags: ['state', 'state-machine', 'order-lifecycle'],
  refs: [
    { type: 'video', title: 'The State Pattern Explained and Implemented in Java | Behavioral Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=abX4xzaAsoc', note: 'đối chiếu State với Strategy và ví dụ máy trạng thái' },
    { type: 'doc', title: 'State Pattern', url: 'https://refactoring.guru/design-patterns/state', note: 'cấu trúc GoF và quan hệ với máy trạng thái hữu hạn' },
  ],
},
{
  id: 'lesson-patterns-011',
  track: 'patterns',
  order: 11,
  title: 'Singleton: một instance duy nhất cho cả tiến trình — và vì sao Spring bean gần như thay được nó',
  level: 'mid',
  minutes: 35,
  goals: [
    'Viết được Singleton thread-safe lười khởi tạo bằng holder idiom và giải thích vì sao nó an toàn khi nhiều thread gọi đồng thời',
    'Phân biệt Singleton cổ điển (một instance trên toàn JVM) với Spring bean mặc định scope singleton (một instance trên một ApplicationContext)',
    'Nêu được ba cái giá của Singleton tự viết: phụ thuộc toàn cục bị hidden, khó test, state mutable gây race condition',
  ],
  body: `**Tóm tắt:** Singleton là pattern **creational** (nhóm pattern lo việc tạo object) bảo đảm một class chỉ có đúng một instance trong cả tiến trình và cung cấp một điểm truy cập toàn cục tới instance đó. Ví dụ đời thường: chỉ có một tổng đài viên trưởng ca trực trong một tòa nhà — mọi phòng ban gọi cùng một người, không tự tuyển thêm trưởng ca riêng. Trong Spring, đa số trường hợp bean mặc định đã cho hiệu quả tương tự, nên Singleton tự viết chỉ còn cần ở vài chỗ rất cụ thể.

### Vấn đề: nhiều bản sao của một thứ vốn chỉ nên có một

Hãy hình dung class cấu hình kết nối kho dữ liệu (**database**: nơi lưu dữ liệu có cấu trúc trên đĩa, app truy cập qua driver) của bạn:

~~~java
class DbConfig {
    private final String url;
    DbConfig(String url) { this.url = url; }   // public: ai cũng new được
    String url() { return url; }
}

// rải khắp codebase:
var cfg1 = new DbConfig("jdbc:postgresql://db/shop");
var cfg2 = new DbConfig("jdbc:postgresql://db/shop"); // bản sao thứ hai
~~~

Hậu quả không phải lúc nào cũng nổ lỗi ngay: mỗi bản sao giữ pool kết nối riêng (**connection pool**: tập hợp kết nối DB mở sẵn để tái sử dụng thay vì mở mới mỗi lần), tốn bộ nhớ, và khi muốn đổi địa chỉ DB bạn phải sửa ở nhiều chỗ — những chỗ quên sửa sẽ âm thầm trỏ tới DB cũ. Bài toán cần giải: **chỉ một instance duy nhất, ai cần thì lấy instance đó, không tự tạo thêm được**.

### Cách Singleton cổ điển khóa chặt việc tạo instance

Ba thành phần bắt buộc:

1. Constructor đặt {{private}}: bên ngoài không {{new}} được nữa.
2. Một field {{static}} lưu instance duy nhất.
3. Một method {{static getInstance()}} là cửa duy nhất để lấy instance.

Từ khóa {{static}} ở đây có nghĩa: field/method thuộc về **class** chứ không thuộc về từng object — cả tiến trình dùng chung một bản. Bản naive (chỉ kiểm tra null rồi tạo) vỡ khi nhiều **thread** (luồng thực thi song song trong cùng tiến trình) gọi cùng lúc lần đầu (**race condition**: hai thread cùng thấy chưa có instance nên cùng tạo hai bản). Ba cách viết đúng chuẩn:

| Cách viết | Thread-safe? | Khởi tạo | Điểm yếu |
|---|---|---|---|
| Eager: tạo ngay khi nạp class | Có, JVM bảo đảm | Nạp class xong là tạo luôn | Tốn tài nguyên nếu không bao giờ dùng; lỗi khởi tạo khó xử lý |
| Holder idiom (mô tả ở sơ đồ dưới): class con trong chứa instance | Có, nhờ cơ chế nạp class của JVM | Lười: chạm lần đầu mới tạo | Hơi khó đọc với người mới nhìn lần đầu |
| Double-checked locking: kiểm tra null hai lần + {{volatile}} | Có nếu đủ {{volatile}} | Lười | Dễ viết sai: thiếu {{volatile}} là thấy object tạo dở |
| Enum Singleton: {{enum AppConfig}} với hằng INSTANCE | Có, JVM bảo đảm cả serialization | Khi class enum được chạm tới | Không extends được class khác; hơi cứng |

~~~flow
title: Holder idiom — instance chỉ sinh khi thật cần
dir: TB
client[Client gọi getInstance] -> cfg[AppConfig]
cfg -> holder[Holder trong: chứa INSTANCE]
holder --> cfg: trả đúng một instance
cfg --> client: mọi lần gọi đều cùng object
~~~

~~~seq
title: Hai thread cùng gọi lần đầu (holder idiom)
actors: ThreadA | ThreadB | AppConfig | Holder
ThreadA -> AppConfig: getInstance()
ThreadB -> AppConfig: getInstance()
AppConfig -> Holder: chạm Holder.INSTANCE
Holder -> Holder: JVM nạp class, tạo INSTANCE một lần
Holder --> ThreadA: instance duy nhất
Holder --> ThreadB: cũng instance đó
~~~

Từng bước: khi hai thread cùng gọi, một thread chạm vào class {{Holder}} trước và **JVM khóa việc nạp class đó** cho tới khi khởi tạo xong; thread còn lại chờ rồi nhận cùng một instance. Không cần synchronized viết tay — chính JVM làm phần khóa. Đây là cách Joshua Bloch khuyến nghị trong Effective Java cho trường hợp không cần enum.

### Code sau khi áp dụng

~~~java
final class AppConfig {                 // final: không cho subclass phá vỡ
    private static int constructions;   // chỉ dùng để test đếm số lần tạo

    private AppConfig() {               // private: ngoài class không new được
        constructions++;
    }

    private static class Holder {       // chỉ nạp khi getInstance chạm tới
        static final AppConfig INSTANCE = new AppConfig();
    }

    public static AppConfig getInstance() {
        return Holder.INSTANCE;
    }

    public static int constructionCount() { return constructions; }
}
~~~

### Vậy Spring bean có thay được Singleton không?

Gần như thay được trong app Spring, nhưng phải phân biệt đúng hai khái niệm hay bị nhầm:

- **Singleton cổ điển**: đúng một instance trên toàn bộ máy ảo Java (**JVM**: môi trường chạy chương trình Java) của tiến trình, truy cập bằng {{getInstance()}} ở bất kỳ đâu, không cần cấu hình framework.
- **Spring bean scope singleton** (mặc định của {{@Component}}, {{@Service}}...): đúng một instance **trong một ApplicationContext** (khung chứa và quản lý các bean của Spring). Mở hai context (ví dụ một context chính và một context test) là có hai instance. Truy cập qua tiêm phụ thuộc (dependency injection: Spring tự cấp object vào constructor của bạn) chứ không phải gọi tĩnh.

| Tiêu chí | Singleton cổ điển | Spring bean singleton |
|---|---|---|
| Phạm vi duy nhất | Toàn tiến trình/JVM | Một ApplicationContext |
| Cách lấy | {{getInstance()}} tĩnh ở mọi nơi | Spring tiêm vào, hoặc {{getBean(...)}} |
| Vòng đời | Tự quản, không có bước hủy chuẩn | {{@PostConstruct}} khởi tạo; hủy qua callback khi context đóng nếu bean khai báo destroy method |
| Test | Gọi thật luôn; thay hành vi rất khó | Tiêm mock/fake vào constructor dễ dàng |
| Đa thread | Tùy class có tự khóa hay không | Bean phải tự stateless/an toàn thread như nhau |

Vì sao Spring bean "thắng" trong thực tế: class của bạn **không biết** nó là singleton — nó chỉ là một object bình thường nhận phụ thuộc qua constructor. Muốn test thì tiêm bản giả, muốn hai bản khác cấu hình thì tạo hai bean, muốn hủy tài nguyên thì có lifecycle chuẩn. Singleton cổ điển giấu phụ thuộc thành toàn cục: đọc code không thấy class này thực ra đang dùng chung một object có state.

Các chỗ Singleton cổ điển vẫn xuất hiện: trong JDK như {{java.lang.Runtime.getRuntime()}}, {{java.util.Collections.EMPTY_LIST}}; và dạng enum singleton được Bloch gọi là cách tốt nhất khi thật sự cần một instance toàn cục.

### Khi nào KHÔNG nên dùng Singleton tự viết

- Đối tượng có **state thay đổi theo từng request** (dữ liệu của một lần gọi): dùng chung một bản sẽ ghi đè lẫn nhau giữa các thread — đây là lỗi kinh điển, xem mục bẫy dưới.
- Chỉ để "tiện truy cập từ mọi nơi": tiện ngắn hạn, nhưng tạo **global state** (trạng thái toàn cục) khiến test phải dọn dẹp ngầm và thứ tự test ảnh hưởng lẫn nhau.
- Trong app Spring mà đối tượng là service nghiệp vụ: mặc định bean đã singleton, viết thêm Singleton cổ điển chỉ thêm một lớp khó test mà chẳng được thêm gì.

### Bẫy production hay gặp

- **Mutable state trong Singleton**: một field như {{currentUser}} hay {{currentOrder}} trong Singleton/bean singleton bị hai request ghi đồng thời — triệu chứng: user A nhận dữ liệu của user B, lỗi xuất hiện chập chờn khi tải cao, tắt tải là hết nên rất khó truy. Quy tắc: bean singleton phải **stateless** (không giữ state theo request trong field); state của từng lần gọi phải nằm trong tham số và biến cục bộ.
- **Khởi tạo tĩnh trong holder ném lỗi lúc nạp class**: exception trong static initializer biến thành {{ExceptionInInitializerError}} và class coi như "chết" cho mọi lần gọi sau — phải xử lý lỗi khởi tạo tài nguyên nặng thật cẩn thận.
- **Nhiều classloader** (trình nạp class, ví dụ khi deploy nhiều module): mỗi classloader nạp class Singleton thành một bản riêng, nên "duy nhất" chỉ đúng trong một classloader — hiểu sai điều này gây lỗi kiểu hai bản connection pool song song mà không ai ngờ.
- Ví dụ đời thực: một service cache giá sản phẩm viết dạng Singleton cổ điển với {{Map}} thường chứa giá theo user. Giờ cao điểm flash-sale, hai request của hai user ghi đè giá của nhau; tỉ lệ báo giá sai đo được khoảng 0,3% tổng request — đủ để khiếu nại dội lên. Sau khi chuyển cache sang bean Spring stateless dùng {{ConcurrentHashMap}} và khóa theo key user, tỉ lệ sai về 0 và test ghi đè song song viết được trong unit test.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60 giây): "Singleton bảo đảm một class chỉ có một instance duy nhất và truy cập qua một điểm toàn cục. Viết đúng trong môi trường đa thread cần một trong các cách: eager initialization, holder idiom dựa vào cơ chế nạp class của JVM, double-checked locking kèm volatile, hoặc enum singleton. Điểm tôi nhấn mạnh là trong Spring, bean mặc định scope singleton đã được một instance trên mỗi ApplicationContext, có vòng đời và tiêm được mock khi test — nên tôi chỉ dùng Singleton cổ điển cho hạ tầng thực sự cần một bản toàn cục, và bắt buộc đối tượng đó stateless."

> Senior tip: khi ai đó khoe "application của tôi dùng Singleton khắp nơi", hãy hỏi ngược một câu duy nhất: "mỗi bean singleton đó có giữ state theo request trong field không?" — câu trả lời phân biệt rất rõ người viết code chạy được với người viết code chạy đúng dưới tải.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: vì sao double-checked locking thiếu {{volatile}} lại nguy hiểm; enum singleton khác holder idiom ở điểm nào; Spring bean singleton khác Singleton cổ điển ở phạm vi nào; làm sao test một class đang dùng Singleton cổ điển.`,
  exercises: [
    {
      title: 'Cài đặt Singleton cho AppConfig bằng holder idiom',
      prompt: `Class {{AppConfig}} đã có sẵn: constructor private đếm số lần tạo vào {{constructions}}, method {{environment()}} trả về "prod", và {{constructionCount()}} để test kiểm tra. Phần còn thiếu là cách lấy instance duy nhất theo holder idiom.

Hãy điền vào {{getInstance()}} sao cho: không ai ngoài class tạo được instance, mọi lần gọi {{getInstance()}} trả về đúng một object, kể cả khi nhiều thread gọi đồng thời lần đầu. Inner class {{Holder}} đã được cho sẵn. Đừng sửa constructor hay các method đã cho.`,
      starter: `final class AppConfig {
    private static int constructions;

    private AppConfig() {
        constructions++;
    }

    private static class Holder {
        static final AppConfig INSTANCE = new AppConfig();
    }

    public static AppConfig getInstance() {
        throw new UnsupportedOperationException("TODO");
    }

    public static int constructionCount() {
        return constructions;
    }

    public String environment() {
        return "prod";
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void require(boolean cond, String detail) {
        if (!cond) throw new AssertionError(detail);
    }
    public static void main(String[] args) throws Exception {
        check("getInstance returns non-null", () ->
            require(AppConfig.getInstance() != null, "getInstance returned null"));
        check("repeated calls return same object", () -> {
            AppConfig a = AppConfig.getInstance();
            AppConfig b = AppConfig.getInstance();
            require(a == b, "two different objects returned");
        });
        check("exactly one construction after several calls", () -> {
            AppConfig.getInstance();
            AppConfig.getInstance();
            require(AppConfig.constructionCount() == 1,
                    "constructions=" + AppConfig.constructionCount());
        });
        check("concurrent access still yields one instance", () -> {
            Set<Object> seen = Collections.synchronizedSet(new HashSet<>());
            List<Thread> threads = new ArrayList<>();
            for (int i = 0; i < 16; i++) {
                Thread t = new Thread(() -> seen.add(AppConfig.getInstance()));
                threads.add(t);
            }
            for (Thread t : threads) t.start();
            for (Thread t : threads) {
                try { t.join(); } catch (InterruptedException e) { throw new AssertionError(e); }
            }
            require(seen.size() == 1, "distinct instances=" + seen.size());
            require(AppConfig.constructionCount() == 1,
                    "constructions=" + AppConfig.constructionCount());
        });
        check("environment comes from the single instance", () ->
            require("prod".equals(AppConfig.getInstance().environment()),
                    "env=" + AppConfig.getInstance().environment()));
        check("constructor is private", () -> {
            try {
                java.lang.reflect.Constructor<AppConfig> c = AppConfig.class.getDeclaredConstructor();
                require(java.lang.reflect.Modifier.isPrivate(c.getModifiers()), "constructor is not private");
            } catch (NoSuchMethodException e) {
                throw new AssertionError(e);
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `final class AppConfig {
    private static int constructions;

    private AppConfig() {
        constructions++;
    }

    private static class Holder {
        static final AppConfig INSTANCE = new AppConfig();
    }

    public static AppConfig getInstance() {
        return Holder.INSTANCE;
    }

    public static int constructionCount() {
        return constructions;
    }

    public String environment() {
        return "prod";
    }
}`,
      hints: [
        'Inner class {{Holder}} đã được cho sẵn với field {{INSTANCE}}: việc còn lại chỉ là trả field đó ra trong {{getInstance()}}.',
        'Đừng tự tạo instance trong {{getInstance()}} bằng kiểm tra null: cách đó vỡ khi hai thread cùng gọi lần đầu. Nhờ JVM nạp class {{Holder}} đúng một lần.',
      ],
      explain: `Holder idiom dựa vào bảo đảm của Java: việc nạp và khởi tạo một class được JVM khóa để đúng một thread thực hiện tại một thời điểm, các thread khác chờ. Class {{Holder}} chỉ bị nạp khi {{getInstance()}} chạm tới {{Holder.INSTANCE}} lần đầu, nên khởi tạo "lười" mà vẫn thread-safe, không cần synchronized hay volatile viết tay.

Lỗi hay gặp: viết kiểm tra null rồi tạo mới không khóa — dưới tải, hai thread cùng tạo hai bản và {{constructionCount()}} trong test sẽ lớn hơn 1. Cách cấp tiến hơn là enum singleton, nhưng holder idiom đủ cho phần lớn trường hợp không cần extends.`,
    },
  ],
  check: [
    {
      q: 'Vì sao holder idiom thread-safe mà không cần {{synchronized}} viết tay?',
      options: [
        'Vì method static luôn chạy tuần tự',
        'Vì JVM khóa việc nạp và khởi tạo class Holder, class chỉ được nạp đúng một lần khi INSTANCE bị chạm tới lần đầu',
        'Vì field final trong inner class tự có khóa',
        'Vì thread chỉ chạy một lúc trong holder idiom',
      ],
      answer: 1,
      explain: 'JVM bảo đảm mỗi class được khởi tạo đúng một lần với khóa nội bộ của trình nạp class. Holder chỉ bị nạp ở lần gọi getInstance đầu tiên, nên mọi thread đều nhận cùng một INSTANCE mà không cần khóa viết tay.',
    },
    {
      q: 'Spring bean mặc định khác Singleton cổ điển ở điểm nào?',
      options: [
        'Spring bean singleton có đúng một instance trên toàn JVM giống hệt Singleton cổ điển',
        'Spring bean singleton đúng một instance trong một ApplicationContext; mở hai context là hai instance, và Spring quản vòng đời tiêm phụ thuộc',
        'Spring không hỗ trợ singleton scope',
        'Spring bean singleton luôn tạo mới mỗi request',
      ],
      answer: 1,
      explain: 'Phạm vi của bean singleton là ApplicationContext chứ không phải toàn JVM. Nhờ Spring quản lý, bean nhận phụ thuộc qua constructor, có lifecycle chuẩn và tiêm được mock khi test — đó là lý do bean thay được Singleton cổ điển trong phần lớn app Spring.',
    },
    {
      q: 'Một bean singleton lưu {{currentOrder}} trong field để xử lý request hiện tại. Điều gì xảy ra dưới tải?',
      options: [
        'Không sao, vì bean singleton chỉ phục vụ một request mỗi lần',
        'Hai request đồng thời ghi đè currentOrder của nhau, gây lỗi lẫn dữ liệu giữa các user',
        'Spring tự khóa bean singleton theo request',
        'JVM tự tạo bean mới khi có request thứ hai',
      ],
      answer: 1,
      explain: 'Bean singleton dùng chung cho mọi request và mọi thread. Field giữ state theo request là race condition kinh điển: request sau ghi đè request trước. State từng lần gọi phải nằm trong tham số/biến cục bộ, bean chỉ giữ state dùng chung an toàn cho đa thread.',
    },
  ],
  related: ['patterns-003', 'patterns-004', 'patterns-006'],
  tags: ['singleton', 'holder-idiom', 'spring-bean-scope'],
  refs: [
    { type: 'video', title: 'The Singleton Pattern Explained and Implemented in Java | Creational Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=tSZn4wkBIu8', note: 'từ bản naive tới bản thread-safe và double-checked locking' },
    { type: 'doc', title: 'Singleton Pattern', url: 'https://refactoring.guru/design-patterns/singleton', note: 'cấu trúc GoF và các biến thể khởi tạo' },
  ],
},
{
  id: 'lesson-patterns-012',
  track: 'patterns',
  order: 12,
  title: 'Command: đóng gói một yêu cầu thành object — để xếp hàng, hoàn tác và lưu xuống DB (kể cả outbox)',
  level: 'senior',
  minutes: 40,
  goals: [
    'Viết được bộ bốn vai trò Command/ConcreteCommand/Receiver/Invoker và một hàng đợi undo theo LIFO',
    'Giải thích được khi nào nên trì hoãn thực thi, ghi log lệnh hay hoàn tác, thay vì gọi method trực tiếp',
    'Trình bày được transactional outbox như anh em họ của Command: ghi ý định cùng transaction DB rồi mới phát ra ngoài, kèm yêu cầu idempotent phía nhận',
  ],
  body: `**Tóm tắt:** Command biến một **yêu cầu** (một lần gọi method kèm dữ liệu của nó) thành một object độc lập có method {{execute()}}. Nhờ đó, yêu cầu có thể được xếp hàng đợi, ghi lại để phát lại, hoàn tác (undo) theo thứ tự ngược, hoặc gom thành macro nhiều bước. Ví dụ đời thường: phiếu yêu cầu ở quầy dịch vụ. Bạn không tự vào sửa máy; bạn viết phiếu "sửa máy chủ A, báo trước 30 phút", phiếu được xếp vào khay, người trực xử lý theo lượt — và nếu cần hủy, gạch phiếu đi là xong, máy chưa hề bị động vào.

### Vấn đề: gọi trực tiếp thì không xếp hàng, không undo, không phát lại được

~~~java
// Nút "Hoàn tiền" gọi thẳng nghiệp vụ:
refundService.refund(orderId, amountVnd);
// Muốn thêm: xác nhận 2 bước? Chạy ban đêm khi ít tải? Undo khi bấm nhầm?
// -> sửa nút gọi, rồi sửa tiếp mọi chỗ khác từng gọi thẳng như vậy.
~~~

Gọi method trực tiếp hợp nhất ba thứ vào một khoảnh khắc: **quyết định làm gì**, **dữ liệu cần cho việc đó**, và **thực thi ngay**. Khi nghiệp vụ cần tách ba thứ này ra — nút bấm nhầm cần undo, lệnh nặng cần chạy nền theo hàng đợi, lệnh ghi từ chối cần phát lại được sau khi tra soát — code gọi thẳng bó tay. Command tách chúng ra bằng cách đóng gói hai thứ đầu thành object và để {{execute()}} lo phần cuối khi tới lượt.

### Cấu trúc: bốn vai trò

~~~flow
title: Command — các vai trò
dir: TB
inv[Invoker: nút bấm / hàng đợi] -> cmd[Command interface]
cmd -> dep[DepositCommand]
cmd -> wd[WithdrawCommand]
dep -> acc[(Account Receiver)]
wd -> acc: cùng receiver
~~~

~~~seq
title: Thực thi rồi hoàn tác theo LIFO
actors: User | History | Cmd | Account
User -> History: run(depositCmd)
History -> Cmd: execute()
Cmd -> Account: deposit(500)
Account --> History: balance=1500
User -> History: undo()
History -> Cmd: undo()
Cmd -> Account: withdraw(500)
Account --> User: balance=1000
~~~

- **Command**: interface đặt hợp đồng, thường gồm {{execute()}} và {{undo()}}.
- **ConcreteCommand**: gói một yêu cầu cụ thể kèm receiver và dữ liệu; ví dụ {{DepositCommand}} biết tài khoản nào, bao nhiêu tiền.
- **Receiver**: object thật sự làm việc (tài khoản, máy in, cơ sở dữ liệu). Command là người chuyển lệnh cho receiver.
- **Invoker**: bên ra lệnh (nút bấm, hàng đợi, lịch chạy) — nó chỉ gọi {{execute()}} của Command mà không cần biết receiver là ai.

Quy tắc {{undo()}}: history giữ **ngăn xếp** (stack: cấu trúc vào-sau-ra-trước, lệnh mới nhất nằm trên cùng) các lệnh đã chạy; undo lấy lệnh trên cùng ra và gọi {{undo()}} của chính lệnh đó. Nhờ mỗi lệnh tự biết cách hoàn tác mình, hàng đợi không cần logic đặc biệt cho từng loại lệnh.

### Code sau khi áp dụng

~~~java
interface Command {
    void execute();
    void undo();
}

class DepositCommand implements Command {      // ConcreteCommand
    private final Account account;             // Receiver: object thật
    private final int amount;                  // dữ liệu đóng gói cùng lệnh
    DepositCommand(Account account, int amount) {
        this.account = account; this.amount = amount;
    }
    public void execute() { account.deposit(amount); }
    public void undo()    { account.withdraw(amount); }  // đảo ngược chính việc mình làm
}

class CommandHistory {                          // Invoker + stack undo
    private final Deque<Command> done = new ArrayDeque<>();
    public void run(Command c) { c.execute(); done.push(c); }
    public void undo() {
        if (!done.isEmpty()) done.pop().undo(); // mới nhất hoàn tác trước
    }
}
~~~

### Hàng đợi và ghi log: hai sức mạnh ít ai nhắc tới

Vì lệnh là object, nó có thể nằm chờ trong một **queue** (hàng đợi: danh sách chờ tới lượt xử lý, giống hàng chờ ở quầy) và được ghi xuống đĩa (**log**: nhật ký ghi lại điều đã xảy ra). Hai hệ quả lớn:

1. **Trì hoãn và điều tốc**: lệnh nặng (gửi 10.000 email khuyến mãi) không chạy ngay trong request mà xếp hàng chạy nền, có giới hạn tốc độ để không áp đảo hệ thống nhận thư.
2. **Phát lại (replay)**: tiến trình sập giữa chừng có thể đọc lại các lệnh đã ghi và chạy bù những lệnh chưa xong. Đây là nền tảng của nhiều cơ chế đồng bộ dữ liệu hiện đại.

### Anh em họ trên production: transactional outbox

Một bài toán phân tán kinh điển: **đặt đơn thành công trong DB, đồng thời phải phát sự kiện "đơn đã tạo" ra hệ thống khác**. Gửi sự kiện (**publish**: đẩy thông điệp ra một kênh cho bên khác đọc) ra ngoài ngay trong transaction sẽ gặp kẹt: DB có thể rollback sau khi sự kiện đã bay đi (bên kia thấy đơn không tồn tại), hoặc tiến trình sập sau khi DB ghi xong nhưng trước khi gửi sự kiện (bên kia mãi không thấy đơn).

**Transactional outbox** (hộp thư đi kèm transaction) giải bằng ý tưởng rất Command: thay vì gửi sự kiện ngay, ta **ghi lại ý định phát** dưới dạng một dòng trong bảng outbox, **cùng một transaction DB** với đơn hàng. Hoặc cả hai cùng được ghi, hoặc cả hai cùng bị hủy — không lệch được. Sau đó một tiến trình nền (**relay**: tiến trình chuyển tiếp) đọc các dòng chưa phát, đẩy ra kênh sự kiện như **Kafka** (hệ thống message broker: kho trung gian lưu và chuyển thông điệp giữa các service, bên gửi ghi vào, bên nhận đọc theo thứ tự trong từng partition của topic), rồi đánh dấu đã phát.

~~~flow
title: Transactional outbox
dir: TB
svc[Service đặt đơn] -> tx[Transaction DB bao gồm]
tx -> ord[(Đơn hàng)]
tx -> box[(Bảng outbox: dòng chờ phát)]
relay[Relay nền] -> box: đọc dòng chưa phát
relay -> kafka[(Kafka: sự kiện)]
relay -> box: đánh dấu đã phát
kafka -> other[Service khác đọc sự kiện]
~~~

Hai lưu ý bắt buộc khi nói outbox trong phỏng vấn:

- Relay là **at-least-once** (ít nhất một lần: có thể phát trùng một sự kiện nếu sập giữa chừng) nên bên nhận phải **idempotent** (chạy lại cùng một sự kiện nhiều lần kết quả vẫn như chạy một lần, thường bằng cách ghi mã sự kiện đã xử lý và bỏ qua bản trùng). Outbox bảo đảm không mất, đổi lại phải chịu trùng.
- Outbox nằm **trong DB của chính service sở hữu dữ liệu đó**; nó không tạo transaction phân tán xuyên qua nhiều DB — mỗi service tự quản phần của mình.

Đây chính là hình thức "lưu lệnh xuống thay vì thực thi ngay" ở quy mô hệ thống: Command đóng gói yêu cầu trong bộ nhớ, outbox đóng gói yêu cầu xuống đĩa cùng dữ liệu nghiệp vụ.

### Macro command: nhiều lệnh, một nút bấm

Ghép nhiều ConcreteCommand thành một {{MacroCommand}} gồm {{execute()}} chạy lần lượt và {{undo()}} chạy ngược thứ tự. Ứng dụng: nút "thanh toán" gồm các lệnh trừ kho, trừ tiền, tạo vận đơn — hoàn tác một nút bấm kéo theo hoàn tác cả cụm. Thứ tự ngược khi undo là điểm interviewer hay gài: lệnh sau làm trên kết quả của lệnh trước, nên phải gỡ từ lệnh cuối lên đầu.

### Khi nào KHÔNG nên dùng

- Lệnh đơn giản gọi ngay và không bao giờ cần xếp hàng/undo/log: một method gọi trực tiếp rõ ràng hơn một interface và hai class.
- Undo đòi hỏi điều kiện ngoài tầm kiểm soát (đã gửi email cho khách, đã trừ tiền qua cổng ngoài): {{undo()}} lúc đó là một nghiệp vụ mới (gửi thư xin lỗi, hoàn tiền) chứ không phải "đảo ngược", và có thể thất bại — đừng giả vờ nó luôn sạch như trong sách.
- Dựng Command cho một thao tác duy nhất ở một chỗ: chi phí lớp trừu tượng không ai thu hồi.

### Bẫy production hay gặp

- **Undo không phải đảo ngược**: rút tiền rồi tiêu tiền ở nơi khác, undo lệnh rút phải rút ngược từ số dư hiện tại chứ không khôi phục số dư cũ tuyệt đối — thiết kế undo phải nghĩ theo thao tác bù trừ, không nghĩ theo ảnh chụp trạng thái.
- **Lệnh hết hạn**: hàng đợi tích lũy lệnh chạy lúc cao điểm có thể lỗi thời (giá đã đổi, khuyến mãi đã hết) — cần thời hạn hoặc kiểm tra lại điều kiện ngay trước khi execute.
- **Outbox không có relay giám sát**: bảng outbox phình to vì relay chết không ai biết; production cần cảnh báo theo độ trễ dòng chưa phát, không chỉ theo tỉ lệ lỗi.
- Ví dụ đời thực: sàn thương mại điện tử hoãn phát thông báo "đơn đã tạo" bằng lệnh ghi vào outbox trong cùng transaction tạo đơn. Sau một lần sập tiến trình lúc gửi sự kiện trực tiếp làm mất khoảng 1,8% thông báo trong một tuần, team chuyển sang outbox kèm relay 5 giây quét một lần; tỉ lệ mất thông báo về 0, số sự kiện trùng được phía nhận bỏ qua bằng bảng mã sự kiện đã xử lý, đo được khoảng 0,02% số sự kiện.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 90 giây): "Command biến một yêu cầu thành object có execute và thường có undo, tách người ra lệnh, lệnh, và object thực thi thật là receiver. Vì lệnh là dữ liệu nên xếp hàng đợi, ghi log để phát lại, gom macro và hoàn tác theo ngăn xếp LIFO đều trở nên dễ. Trên production, anh em họ quan trọng nhất là transactional outbox: thay vì phát sự kiện ra ngoài ngay trong transaction, ta ghi dòng chờ phát vào cùng một transaction DB, tiến trình nền phát sau và đánh dấu đã phát; đổi lại phía nhận phải idempotent vì relay bảo đảm phát ít nhất một lần chứ không phải exactly-once."

> Senior tip: câu hỏi phân biệt người biết sách với người đã chạy production là "undo của lệnh này khi bước sau đã thất bại thì sao?" — trả lời được về thao tác bù trừ và trường hợp undo tự nó thất bại mới là trả lời của người từng vận hành.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: Command khác Strategy ở chỗ nào (Strategy thay thuật toán, Command đóng gói một lần gọi kèm dữ liệu và vòng đời); outbox xử lý trùng lặp thế nào; macro undo thứ tự ra sao; khi nào lệnh nên được lưu xuống DB thay vì chỉ để trong bộ nhớ.`,
  exercises: [
    {
      title: 'Viết DepositCommand và WithdrawCommand có undo',
      prompt: `Receiver {{Account}} đã cho sẵn với {{deposit(int)}}, {{withdraw(int)}} và {{balance()}}; cả hai ném {{IllegalArgumentException}} khi số tiền không dương. Interface {{Command}} gồm {{execute()}}, {{undo()}} và {{name()}}.

Hãy cài đặt {{DepositCommand}} và {{WithdrawCommand}}: mỗi lệnh nhận {{Account}} và số tiền qua constructor, {{execute()}} thực hiện đúng thao tác của mình, {{undo()}} đảo ngược thao tác đó, {{name()}} trả về dạng "deposit:500" hoặc "withdraw:200". Rút vượt số dư phải để nguyên ngoại lệ của receiver lan ra ngoài.`,
      starter: `interface Command {
    void execute();
    void undo();
    String name();
}

class Account {
    private int balance;

    Account(int openingBalance) {
        this.balance = openingBalance;
    }

    public void deposit(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be > 0");
        balance += amount;
    }

    public void withdraw(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be > 0");
        if (amount > balance) throw new IllegalArgumentException("insufficient funds");
        balance -= amount;
    }

    public int balance() {
        return balance;
    }
}

class DepositCommand implements Command {
    private final Account account;
    private final int amount;

    DepositCommand(Account account, int amount) {
        this.account = account;
        this.amount = amount;
    }

    public void execute() {
        throw new UnsupportedOperationException("TODO");
    }

    public void undo() {
        throw new UnsupportedOperationException("TODO");
    }

    public String name() {
        throw new UnsupportedOperationException("TODO");
    }
}

class WithdrawCommand implements Command {
    private final Account account;
    private final int amount;

    WithdrawCommand(Account account, int amount) {
        this.account = account;
        this.amount = amount;
    }

    public void execute() {
        throw new UnsupportedOperationException("TODO");
    }

    public void undo() {
        throw new UnsupportedOperationException("TODO");
    }

    public String name() {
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
        check("deposit execute then undo restores balance", () -> {
            Account acc = new Account(1000);
            Command c = new DepositCommand(acc, 500);
            c.execute();
            eq(1500, acc.balance());
            c.undo();
            eq(1000, acc.balance());
        });
        check("withdraw execute then undo restores balance", () -> {
            Account acc = new Account(1000);
            Command c = new WithdrawCommand(acc, 200);
            c.execute();
            eq(800, acc.balance());
            c.undo();
            eq(1000, acc.balance());
        });
        check("names describe the wrapped request", () -> {
            Account acc = new Account(1000);
            eq("deposit:500", new DepositCommand(acc, 500).name());
            eq("withdraw:200", new WithdrawCommand(acc, 200).name());
        });
        check("sequence undone in reverse restores opening balance", () -> {
            Account acc = new Account(1000);
            Command d = new DepositCommand(acc, 500);
            Command w = new WithdrawCommand(acc, 200);
            d.execute();
            w.execute();
            eq(1300, acc.balance());
            w.undo();
            d.undo();
            eq(1000, acc.balance());
        });
        check("withdraw beyond balance propagates receiver exception", () -> {
            Account acc = new Account(100);
            Command w = new WithdrawCommand(acc, 500);
            try {
                w.execute();
                throw new AssertionError("expected IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
            }
            eq(100, acc.balance());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface Command {
    void execute();
    void undo();
    String name();
}

class Account {
    private int balance;

    Account(int openingBalance) {
        this.balance = openingBalance;
    }

    public void deposit(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be > 0");
        balance += amount;
    }

    public void withdraw(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be > 0");
        if (amount > balance) throw new IllegalArgumentException("insufficient funds");
        balance -= amount;
    }

    public int balance() {
        return balance;
    }
}

class DepositCommand implements Command {
    private final Account account;
    private final int amount;

    DepositCommand(Account account, int amount) {
        this.account = account;
        this.amount = amount;
    }

    public void execute() {
        account.deposit(amount);
    }

    public void undo() {
        account.withdraw(amount);
    }

    public String name() {
        return "deposit:" + amount;
    }
}

class WithdrawCommand implements Command {
    private final Account account;
    private final int amount;

    WithdrawCommand(Account account, int amount) {
        this.account = account;
        this.amount = amount;
    }

    public void execute() {
        account.withdraw(amount);
    }

    public void undo() {
        account.deposit(amount);
    }

    public String name() {
        return "withdraw:" + amount;
    }
}`,
      hints: [
        '{{undo()}} của lệnh nạp tiền là rút đúng số tiền đó ra; của lệnh rút tiền là nạp lại — mỗi lệnh tự đảo ngược thao tác của chính nó trên cùng receiver.',
        'Đừng tự kiểm tra số dư trong Command: để receiver quyết định và ném ngoại lệ, Command chỉ chuyển lệnh. Kiểm tra hai nơi dễ lệch nhau.',
      ],
      explain: `Điểm cốt lõi nằm ở cặp execute/undo đối xứng trên cùng một receiver và cùng dữ liệu đóng gói. History ở tầng trên chỉ gọi execute hàng đợi và undo theo LIFO, không cần biết lệnh là nạp hay rút.

Lỗi hay gặp: cài undo bằng cách khôi phục số dư cũ chụp trước khi execute (ảnh chụp trạng thái) — cách đó vỡ khi giữa chừng có lệnh khác thay đổi số dư. Undo đúng là thao tác bù trừ trên trạng thái hiện tại. Một lỗi nữa là nuốt ngoại lệ của receiver trong execute: lệnh thất bại mà vẫn được history ghi vào ngăn xếp undo sẽ hoàn tác một việc chưa từng xảy ra.`,
    },
  ],
  check: [
    {
      q: 'Vì sao hàng đợi undo phải theo thứ tự LIFO (mới nhất trước)?',
      options: [
        'Vì LIFO nhanh hơn FIFO',
        'Vì lệnh sau thường làm trên kết quả của lệnh trước, nên phải gỡ lệnh cuối trước thì các lệnh trước mới hoàn tác sạch',
        'Vì undo không cần thứ tự nào cả',
        'Vì ngăn xếp tốn ít bộ nhớ hơn hàng đợi',
      ],
      answer: 1,
      explain: 'Mỗi lệnh sau có thể dựa trên trạng thái do lệnh trước tạo ra. Hoàn tác ngược từ lệnh mới nhất về lệnh cũ nhất mới khôi phục đúng trạng thái ban đầu; hoàn tác sai thứ tự có thể rút tiền khi số dư chưa đủ hoặc khôi phục sai dữ liệu.',
    },
    {
      q: 'Transactional outbox giải quyết bài toán nào?',
      options: [
        'Tăng tốc độ gửi sự kiện ra Kafka',
        'Ghi ý định phát sự kiện cùng transaction DB để không mất sự kiện khi tiến trình sập, và không phát sự kiện của đơn bị rollback',
        'Loại bỏ nhu cầu idempotent phía nhận',
        'Thay thế hoàn toàn Kafka bằng bảng DB',
      ],
      answer: 1,
      explain: 'Đơn và dòng outbox cùng commit hoặc cùng rollback nên không bao giờ lệch nhau. Relay nền phát sau giúp không mất sự kiện, nhưng có thể phát trùng nên phía nhận vẫn phải idempotent theo mã sự kiện.',
    },
    {
      q: 'Khi nào gọi method trực tiếp tốt hơn Command?',
      options: [
        'Khi lệnh cần xếp hàng đợi chạy nền',
        'Khi thao tác đơn giản, chạy ngay và không bao giờ cần undo, ghi log hay phát lại',
        'Khi cần gom nhiều lệnh thành macro',
        'Khi cần lưu lệnh xuống DB để phát lại',
      ],
      answer: 1,
      explain: 'Command đáng giá khi cần tách quyết định khỏi thực thi: xếp hàng, undo, macro, log phát lại. Thao tác một lần chạy ngay thì method trực tiếp dễ đọc hơn; dựng Command chỉ thêm lớp trừu tượng không ai dùng tới.',
    },
  ],
  related: ['patterns-009', 'patterns-002', 'patterns-011'],
  tags: ['command', 'undo', 'transactional-outbox', 'queue'],
  refs: [
    { type: 'video', title: 'The Command Pattern Explained and Implemented in Java | Behavioral Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=UfGD60BYzPM', note: 'các vai trò Command/Receiver/Invoker và ví dụ Java' },
    { type: 'doc', title: 'Command Pattern', url: 'https://refactoring.guru/design-patterns/command', note: 'cấu trúc GoF và các biến thể undo, macro' },
  ],
},
{
  id: 'lesson-patterns-013',
  track: 'patterns',
  order: 13,
  title: 'Composite: một file và một thư mục chứa file dùng chung một interface, xử lý đệ quy (recursion) như nhau',
  level: 'mid',
  minutes: 35,
  goals: [
    'Viết được Component/Leaf/Composite cho cây thư mục với thao tác tổng kích thước chạy đệ quy thống nhất',
    'Giải thích được đánh đổi transparency và safety của Composite và khi nào cần ngăn add() ở Leaf',
    'Nêu được bẫy chu trình (cycle) khiến duyệt cây rơi vào đệ quy vô hạn và cách chặn ngay khi thêm nút',
  ],
  body: `**Tóm tắt:** Composite cho phép xử lý một object đơn lẻ (**leaf**: lá của cây, không chứa con) và một nhóm object (**composite**: nút chứa con, ví dụ thư mục chứa file và thư mục con) hoàn toàn giống nhau qua một **interface** chung. Code tính tổng chỉ gọi {{totalSize()}} trên nút gốc, không cần biết bên dưới là file hay thư mục. Ví dụ đời thường: tính tiền một giỏ hàng. Một món lẻ có giá riêng; một combo quà gồm nhiều món cũng có "giá" — thu ngân và phần mềm tính tiền chỉ cần hỏi "giá của mục này là bao nhiêu", combo tự cộng các món bên trong.

### Vấn đề: rẽ nhánh khắp nơi vì file và thư mục khác nhau

~~~java
long sizeOf(Object node) {
    if (node instanceof File f) {
        return f.size();
    } else if (node instanceof Dir d) {
        long sum = 0;
        for (Object child : d.children()) sum += sizeOf(child); // đệ quy
        return sum;
    }
    throw new IllegalArgumentException("unknown node");
}
~~~

Đoạn code này tự nó không xấu, nhưng nó là **điểm duy nhất** biết cấu trúc cây. Cần thêm thao tác "đếm số file", "in cây", "tìm file theo tên" là phải viết lại một bộ rẽ nhánh đệ quy mới, và rất dễ quên một nhánh. Khi nút mới xuất hiện (ví dụ liên kết tượng trưng tới thư mục khác) là phải sửa mọi bộ rẽ nhánh. Composite đảo trách nhiệm: **mỗi nút tự biết tính tổng của chính nó**, nút cha chỉ cộng kết quả của nút con.

### Cấu trúc: hai loại nút, một interface

~~~flow
title: Composite — cây thư mục
dir: TB
root[Dir: thư mục gốc] -> a[Dir: tài liệu]
root -> b[File: ảnh chụp PNG]
a -> c[File: báo cáo PDF]
a -> d[File: ghi chú TXT]
b --> comp[Node interface]: cùng totalSize
c --> comp: cùng totalSize
a --> comp: cùng totalSize
~~~

~~~seq
title: Tính tổng kích thước từ gốc
actors: Client | Root | SubDir | FileLeaf
Client -> Root: totalSize()
Root -> SubDir: totalSize()
SubDir -> FileLeaf: totalSize()
FileLeaf --> SubDir: kích thước của file
SubDir --> Root: tổng các con
Root --> Client: tổng toàn cây
~~~

- **Component**: interface {{Node}} khai báo thao tác dùng chung, ở đây là {{totalSize()}} (và thường thêm {{name()}} để hiển thị).
- **Leaf**: {{FileNode}} — nút lá, tự trả kích thước của mình, không có con.
- **Composite**: {{DirNode}} — giữ danh sách nút con và cài {{totalSize()}} bằng cách cộng kết quả gọi đệ quy trên từng con. **Đệ quy** (recursion: một hàm/method tự gọi lại chính nó trên phần nhỏ hơn) ở đây là trên cây con, nên luôn dừng ở lá.
- **Client**: chỉ thấy {{Node}} ở nút gốc.

Nhờ tính đa hình (**polymorphism**: cùng lời gọi trên interface nhưng chạy code của class cụ thể), vòng lặp trong {{DirNode}} không hề có {{instanceof}} nào: nó gọi {{child.totalSize()}} và con tự trả đúng tổng của nó.

### Code sau khi áp dụng

~~~java
interface Node {                    // Component
    String name();
    long totalSize();
}

class FileNode implements Node {    // Leaf
    private final String name;
    private final long size;
    FileNode(String name, long size) { this.name = name; this.size = size; }
    public String name() { return name; }
    public long totalSize() { return size; }
}

class DirNode implements Node {     // Composite
    private final String name;
    private final List<Node> children = new ArrayList<>();
    public void add(Node child) { children.add(child); }
    public String name() { return name; }
    public long totalSize() {
        long sum = 0;
        for (Node child : children) sum += child.totalSize(); // đệ quy, dừng ở lá
        return sum;
    }
}
~~~

Áp dụng cùng pattern này cho giỏ hàng: {{CartItem}} là interface có {{price()}}; món lẻ trả giá của mình, combo quà cộng giá các món con. Thêm khuyến mãi theo combo chỉ sửa class combo, không sửa code tính tiền ở nơi khác.

### Đánh đổi kinh điển: transparency đối đầu safety

| Hướng thiết kế | Ý nghĩa | Đánh đổi |
|---|---|---|
| Transparency (trong suốt) | {{add()}}/{{remove()}} nằm trên interface {{Node}}; client đối xử file như thư mục hoàn toàn | Nhiều nút lá phải cài {{add()}} vô nghĩa hoặc ném lỗi — interface "nói dối" về khả năng |
| Safety (an toàn) | {{add()}} chỉ có trên {{DirNode}}; {{Node}} chỉ có thao tác đọc | Client muốn xây cây phải phân biệt loại nút, quay lại phần rẽ nhánh ban đầu |

Thực tế thường chọn cách lai: interface có thao tác đọc dùng chung; thao tác thêm con chỉ ở Composite và được bảo vệ — client xây cây vốn đã biết mình đang thêm vào thư mục nào. Điều quan trọng là **quyết định có ý thức và nhất quán**, không phải chạy theo giáo điều.

### Trong JDK / Spring

- JDK: cây giao diện người dùng của Swing/AWT tổ chức theo Component chứa component con; {{java.nio.file.Files.walk(...)}} duyệt cây thư mục thật trên đĩa cũng là mô hình cây lá/nhánh tương tự.
- Spring: nhiều lớp Composite có thật như {{CompositeHandlerMapping}} gộp nhiều handler mapping thành một, và các view resolver ghép chuỗi — cùng ý tưởng "một nhóm hành xử như một phần tử đơn".
- Ý tưởng tổng quát hơn: bất cứ cấu trúc phân cấp nào có thao tác áp dụng đồng đều lên mọi cấp — cây menu, cây tổ chức công ty, cây điều kiện khuyến mãi — đều là đất của Composite.

### Khi nào KHÔNG nên dùng

- Cấu trúc không phải cây (danh sách phẳng, đồ thị có nhiều đường tới cùng một nút): Composite mô hình hóa cây có cha duy nhất; đồ thị cần mô hình khác.
- Chỉ có đúng một phép tính dùng một lần ở một chỗ: hàm đệ quy đơn giản như đoạn "trước" dễ đọc hơn ba class.
- Mỗi thao tác lại cần biết loại cụ thể của nút (ví dụ chỉ thao tác đặc biệt lên file PDF): khi đó interface dùng chung quá mỏng, Composite không gánh được và bạn quay về rẽ nhánh — hãy xét lại thiết kế.

### Bẫy production hay gặp

- **Chu trình (cycle)**: thêm một thư mục làm con của chính nó (hoặc của cháu của nó) tạo vòng tròn cha-con; {{totalSize()}} đệ quy không bao giờ tới lá và sập vì tràn ngăn xếp (**StackOverflowError**: đệ quy sâu quá giới hạn bộ nhớ ngăn xếp của thread). Phải chặn ngay lúc {{add()}}: từ chối nếu nút định thêm chứa nút cha, hoặc lưu nút cha và leo lên kiểm tra.
- **Nút con dùng chung (shared node)**: cùng một {{FileNode}} được thêm vào hai thư mục cha — tổng toàn hệ thống tính trùng hai lần. Nếu nghiệp vụ cho phép dùng chung, phải ý thức việc nhân đôi; nếu không, chặn add khi nút đã có cha.
- **Đệ quy sâu**: cây rất sâu (hàng chục nghìn cấp) có thể tràn ngăn xếp dù không có chu trình; hệ thống duyệt thư mục thật cần vòng lặp tường minh hoặc tăng kích thước ngăn xếp thread cho phần duyệt.
- Ví dụ đời thực: công cụ đồng bộ thư mục tính tổng dung lượng trước khi tải lên. Một liên kết vòng trong cây thư mục của khách khiến tiến trình duyệt lặp vô hạn và treo ở mức CPU 100% suốt 6 giờ. Sau khi chặn chu trình tại thao tác thêm nút và thêm giới hạn độ sâu duyệt, sự cố không tái diễn; log bắt đầu ghi lại đường dẫn bị chặn để hỗ trợ khách gỡ cây dữ liệu.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60 giây): "Composite dùng khi dữ liệu là cây và phép tính áp dụng đồng đều lên mọi nút. Leaf và Composite cùng cài một interface; Composite giữ danh sách con và cài thao tác bằng cách gọi đệ quy lên từng con, nên client chỉ cầm nút gốc, không cần instanceof. Đánh đổi chính là transparency của interface so với safety khi để add ở interface, và bẫy production nguy hiểm nhất là chu trình cha-con gây đệ quy vô hạn, phải chặn ngay lúc thêm nút."

> Senior tip: trước khi đề xuất Composite, hãy tự kiểm tra một điều: có ít nhất hai thao tác khác nhau (tổng kích thước, đếm file, in cây) cùng cần duyệt cây không? Nếu chỉ có một phép tính một lần, hàm đệ quy thẳng là lựa chọn trung thực hơn.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: transparency và safety đánh đổi thế nào trong cây giao diện; Composite khác Decorator ở điểm nào (Decorator bọc một object để cộng thêm hành vi, Composite gộp nhiều object thành cây); làm sao chặn chu trình khi xây cây; bài toán cây tổ chức/giỏ hàng combo áp dụng Composite ra sao.`,
  exercises: [
    {
      title: 'Tính tổng kích thước cây thư mục bằng Composite',
      prompt: `Interface {{Node}} đã cho sẵn với {{name()}} và {{totalSize()}}. {{FileNode}} (lá) đã cài đặt xong: constructor nhận tên và kích thước. Phần cần làm nằm ở {{DirNode}} (composite): constructor nhận tên, {{add(Node)}} thêm nút con và phải ném {{IllegalArgumentException}} khi thêm {{null}}; {{totalSize()}} trả tổng kích thước của toàn bộ cây con, thư mục rỗng trả 0.

Một thư mục có thể chứa cả file lẫn thư mục con; tổng ở mọi cấp đều tính bằng cách cộng kết quả của các con.`,
      starter: `interface Node {
    String name();
    long totalSize();
}

class FileNode implements Node {
    private final String name;
    private final long size;

    FileNode(String name, long size) {
        this.name = name;
        this.size = size;
    }

    public String name() {
        return name;
    }

    public long totalSize() {
        return size;
    }
}

class DirNode implements Node {
    private final String name;
    private final List<Node> children = new ArrayList<>();

    DirNode(String name) {
        this.name = name;
    }

    public void add(Node child) {
        throw new UnsupportedOperationException("TODO");
    }

    public String name() {
        return name;
    }

    public long totalSize() {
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
        check("leaf returns its own size", () -> {
            Node f = new FileNode("a.txt", 42);
            eq(42L, f.totalSize());
        });
        check("dir sums direct file children", () -> {
            DirNode root = new DirNode("root");
            root.add(new FileNode("a.txt", 100));
            root.add(new FileNode("b.txt", 250));
            eq(350L, root.totalSize());
        });
        check("nested dirs sum recursively", () -> {
            DirNode docs = new DirNode("docs");
            docs.add(new FileNode("report.pdf", 1000));
            docs.add(new FileNode("notes.txt", 200));
            DirNode root = new DirNode("root");
            root.add(docs);
            root.add(new FileNode("photo.png", 3000));
            eq(4200L, root.totalSize());
            eq(1200L, docs.totalSize());
        });
        check("deeply nested tree sums all leaves", () -> {
            DirNode level3 = new DirNode("l3");
            level3.add(new FileNode("deep.bin", 7));
            DirNode level2 = new DirNode("l2");
            level2.add(level3);
            DirNode level1 = new DirNode("l1");
            level1.add(level2);
            eq(7L, level1.totalSize());
        });
        check("empty dir has zero size", () -> {
            DirNode empty = new DirNode("empty");
            eq(0L, empty.totalSize());
        });
        check("adding null is rejected", () -> {
            DirNode dir = new DirNode("d");
            try {
                dir.add(null);
                throw new AssertionError("expected IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface Node {
    String name();
    long totalSize();
}

class FileNode implements Node {
    private final String name;
    private final long size;

    FileNode(String name, long size) {
        this.name = name;
        this.size = size;
    }

    public String name() {
        return name;
    }

    public long totalSize() {
        return size;
    }
}

class DirNode implements Node {
    private final String name;
    private final List<Node> children = new ArrayList<>();

    DirNode(String name) {
        this.name = name;
    }

    public void add(Node child) {
        if (child == null) {
            throw new IllegalArgumentException("child must not be null");
        }
        children.add(child);
    }

    public String name() {
        return name;
    }

    public long totalSize() {
        long sum = 0;
        for (Node child : children) {
            sum += child.totalSize();
        }
        return sum;
    }
}`,
      hints: [
        '{{DirNode.totalSize()}} không cần instanceof: gọi {{child.totalSize()}} cho từng con — file trả kích thước của nó, thư mục con tự cộng các cháu của nó.',
        '{{add(null)}} phải bị từ chối ngay để vòng lặp duyệt cây không vỡ sau này với NullPointerException khó lần vết.',
      ],
      explain: `Đây là đệ quy trên cấu trúc cây: mỗi nút composite cộng kết quả của con, mỗi lá dừng đệ quy bằng kích thước của mình. Client cầm nút gốc là {{Node}} nên không phân biệt file hay thư mục khi tính tổng ở tầng trên.

Lỗi hay gặp: viết lại một hàm tĩnh rẽ nhánh instanceof cho từng thao tác thay vì để mỗi nút tự tính phần của nó; hoặc quên trường hợp thư mục rỗng (vòng lặp không chạy, tổng giữ nguyên 0 — đúng, nhưng phải có test để khẳng định). Khi cây thật có thể sinh chu trình, bước kiểm tra vòng lặp phải đặt ở {{add()}}, không đặt ở chỗ tính tổng.`,
    },
  ],
  check: [
    {
      q: 'Điểm cốt lõi của Composite nằm ở đâu?',
      options: [
        'Leaf và Composite cài đặt cùng interface nên client xử lý nút gốc mà không cần phân biệt loại nút',
        'Composite dùng vòng lặp thay đệ quy',
        'Mọi nút đều phải có method add()',
        'Client phải rẽ nhánh instanceof cho từng loại nút',
      ],
      answer: 0,
      explain: 'Cả lá và nút chứa con đều là Node với cùng thao tác. Composite cài thao tác bằng cách gọi đệ quy lên các con, leaf cài bằng giá trị của chính nó; client chỉ thấy interface ở nút gốc.',
    },
    {
      q: 'Chu trình cha-con trong cây Composite gây sự cố gì và chặn ở đâu?',
      options: [
        'Làm sai tổng kích thước một chút, chặn lúc in cây',
        'Đệ quy totalSize không bao giờ tới lá, tràn ngăn xếp; phải chặn ngay lúc add() khi phát hiện nút định thêm chứa nút cha',
        'Chỉ làm chậm chương trình, không cần chặn',
        'Không có sự cố vì Java tự phát hiện chu trình',
      ],
      answer: 1,
      explain: 'Đệ quy chỉ dừng khi tới lá; chu trình khiến nó đi vòng vô hạn và StackOverflowError. Chặn tại add() là rẻ và sớm nhất: từ chối thêm nút đã chứa thư mục cha, trước khi cây thành hình.',
    },
    {
      q: 'Khi nào cách đặt add() lên interface Node bị coi là đánh đổi transparency lấy safety?',
      options: [
        'Khi Leaf buộc phải cài add() vô nghĩa hoặc ném lỗi để giữ cùng interface cho client phóng khoáng',
        'Khi thư mục rỗng có tổng kích thước 0',
        'Khi client tính tổng từ nút gốc',
        'Khi cây có nhiều hơn hai cấp',
      ],
      answer: 0,
      explain: 'Transparency cho phép client không phân biệt lá và nhánh, nhưng interface khi đó hứa khả năng thêm con mà lá không thực hiện được. Safety đặt add() chỉ ở Composite thì client xây cây phải biết loại nút — chọn hướng nào cần quyết định có ý thức theo nghiệp vụ.',
    },
  ],
  related: ['patterns-007', 'patterns-006'],
  tags: ['composite', 'tree', 'recursion'],
  refs: [
    { type: 'video', title: 'The Composite Pattern Explained and Implemented in Java | Structural Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=oo9AsGqnisk', note: 'cấu trúc Leaf/Composite và ví dụ cây thư mục' },
    { type: 'doc', title: 'Composite Pattern', url: 'https://refactoring.guru/design-patterns/composite', note: 'đánh đổi transparency và safety của GoF' },
  ],
},
{
  id: 'lesson-patterns-014',
  track: 'patterns',
  order: 14,
  title: 'Facade: mặt tiền đơn giản trước một hệ thống con phức tạp — một lần gọi thay cho chuỗi nhiều bước',
  level: 'mid',
  minutes: 35,
  goals: [
    'Viết được một Facade điều phối kho, thanh toán và thông báo theo đúng thứ tự, dừng đúng chỗ khi bước giữa thất bại',
    'Phân biệt Facade với Adapter: Facade tạo operation cấp cao mới, Adapter dịch cùng một operation sang interface khác',
    'Trình bày được giới hạn của Facade trước giao dịch phân tán: phải có thao tác bù trừ (compensation) chứ không rollback xuyên hệ thống',
  ],
  body: `**Tóm tắt:** Facade cung cấp một **interface đơn giản, cấp cao** đứng trước một hệ thống con phức tạp gồm nhiều class phối hợp. Client chỉ gọi một method như {{checkout(orderId)}} thay vì tự sắp xếp năm bước gọi năm hệ thống con (subsystem: nhóm class/service bên trong làm một việc lớn, ví dụ kho hàng, cổng thanh toán, đơn vị vận chuyển) theo đúng thứ tự. Ví dụ đời thường: mặt tiền nhà hát. Khán giả thấy một mặt tiền đẹp và một quầy vé; họ không cần biết phía sau là hệ thống âm thanh, ánh sáng, đặt chỗ và soát vé được lắp đặt phối hợp ra sao.

### Vấn đề: mọi nơi gọi đều phải nhớ chuỗi bước và thứ tự của nó

~~~java
// Mỗi controller tự viết lại chuỗi này, thứ tự sai một bước là hỏng nghiệp vụ:
inventory.reserve(orderId);            // giữ hàng
payment.charge(orderId, amount);       // trừ tiền
shipping.book(orderId);                // đặt vận chuyển
notification.send(orderId, "done");    // báo khách
~~~

Ba nỗi đau lặp lại ở mọi chỗ gọi:

1. **Lặp lại trình tự**: thêm bước kiểm tra gian lận (**fraud check**: kiểm tra hành vi đáng ngờ trước khi thu tiền) là phải nhớ sửa mọi bản sao — sót một chỗ là lỗ hổng bảo mật.
2. **Rò rỉ chi tiết nội bộ**: client biết cả kho, cả thanh toán, cả vận chuyển tồn tại và cách gọi từng cái; đổi nhà vận chuyển là sửa client.
3. **Xử lý lỗi mỗi nơi một kiểu**: chỗ này dừng khi trừ tiền hỏng, chỗ kia vẫn gửi thông báo "thành công" — dữ liệu lệch nhau giữa các hệ thống.

### Cấu trúc: điều phối gom về một nơi duy nhất

~~~flow
title: Facade — CheckoutFacade trước hệ thống con
dir: TB
web[Controller / Client] -> fac[CheckoutFacade]
fac -> inv[Inventory: giữ hàng]
fac -> pay[Payment: trừ tiền]
fac -> ship[Shipping: đặt vận chuyển]
fac -> noti[Notification: báo khách]
inv --> fac: kết quả từng bước
pay --> fac: kết quả từng bước
~~~

~~~seq
title: Checkout thành công qua Facade
actors: Client | Facade | Kho | ThanhToan | ThongBao
Client -> Facade: checkout(orderId, amount)
Facade -> Kho: reserve(orderId)
Kho --> Facade: giữ hàng xong
Facade -> ThanhToan: charge(amount)
ThanhToan --> Facade: trừ tiền xong
Facade -> ThongBao: send(orderId)
Facade --> Client: OK kèm mã đơn
~~~

Chú ý vai trò của Facade trong sơ đồ: nó **biết thứ tự và điều kiện dừng** — đó là tri thức hệ thống duy nhất nằm ở Facade. Các hệ thống con không biết sự tồn tại của Facade; chúng chỉ làm việc của mình khi được gọi.

### Code sau khi áp dụng

~~~java
class CheckoutFacade {                 // Facade: mặt tiền duy nhất cho client
    private final InventoryService inventory;   // hệ thống con kho
    private final PaymentService payment;       // hệ thống con thanh toán
    private final NotificationService notify;   // hệ thống con thông báo

    CheckoutFacade(InventoryService inventory, PaymentService payment,
                   NotificationService notify) {
        this.inventory = inventory;
        this.payment = payment;
        this.notify = notify;
    }

    String checkout(String orderId, long amountVnd) {
        if (!inventory.reserve(orderId)) {
            return "FAILED:inventory";          // dừng sớm, chưa trừ tiền
        }
        if (!payment.charge(orderId, amountVnd)) {
            inventory.release(orderId);        // thao tác bù trừ: nhả hàng đã giữ
            return "FAILED:payment";
        }
        notify.send(orderId, "Order confirmed");
        return "OK:" + orderId;
    }
}
~~~

Ba quyết định trong Facade phải tường minh: **thứ tự bước**, **điều kiện dừng**, và **bù trừ khi bước sau hỏng** (ở đây thanh toán hỏng thì nhả hàng đã giữ). Facade không tự tạo thần kỳ phân tán nào — nó chỉ điều phối có kỷ luật.

### Facade khác Adapter ở đâu? (câu hay bị gài)

| | Facade | Adapter |
|---|---|---|
| Mục đích | Tạo một interface đơn giản **mới** ở mức cao hơn hệ thống con | Dịch một interface **sẵn có** sang interface khác cùng mức |
| Số lượng bên bị che | Nhiều subsystem hợp thành một quy trình | Thường một đối tượng/API không tương thích |
| Client gọi gì | Một operation cấp cao chưa từng có, ví dụ {{checkout()}} | Cùng operation quen thuộc, chỉ khác chữ ký thực hiện |
| Trong Spring | Tầng application service điều phối nhiều bean cho một use case | Lớp bọc cổng thanh toán ngoài thành interface nội bộ |

Nói gọn: Adapter trả lời "làm sao cho hai phía không khớp nói chuyện được với nhau", Facade trả lời "làm sao một quy trình nhiều bước chỉ còn một lần gọi".

### Trong JDK / Spring

- JDK: {{javax.swing.UIManager}} và các lớp tiện ích như {{java.nio.file.Files}} che đi cả hệ thống file phức tạp sau vài method sẵn dùng — tinh thần Facade.
- Spring: chính **tầng service** trong kiến trúc phân tầng là Facade của ứng dụng. Controller gọi một {{OrderService}} điều phối repository, cổng thanh toán, gửi mail... thay vì controller tự gọi từng thứ. {{JdbcTemplate}} cũng là facade đơn giản hóa JDBC thuần.
- Cảnh báo từ bài over-engineering: một tầng Facade chỉ chuyển tiếp một-một xuống service con mà không thêm điều phối gì là lớp rỗng gây hại, không phải Facade thật.

### Transaction và giới hạn thật của Facade

Facade thường là nơi đặt ranh giới **transaction** (giao dịch DB: khối nhiều lệnh ghi được coi là một, hoặc tất cả thành công cùng ghi, hoặc rollback: hủy bỏ các lệnh đã ghi tạm). Nhưng transaction DB chỉ bao phủ các ghi **trong một DB**; bước thanh toán ở cổng ngoài và bước đặt vận chuyển nằm ngoài tầm rollback đó. Khi bước giữa hỏng sau khi bước trước đã thành công thật (đã trừ tiền), không có nút "undo cả thế giới" — kiến trúc phải có **compensation** (thao tác bù trừ nghiệp vụ: hoàn tiền, nhả hàng, hủy vận đơn) hoặc mô hình **saga** (chuỗi bước có bước bù trừ cho từng bước đã xong). Trả lời được điểm này là phân biệt Facade trong sách với Facade chạy production.

Cũng vì Facade nằm ở ranh giới bean, hãy nhớ bẫy self-invocation đã học ở bài Proxy: annotation {{@Transactional}} đặt trên Facade chỉ có tác dụng khi lời gọi đi từ bên ngoài vào qua proxy của Spring.

### Khi nào KHÔNG nên dùng

- Quy trình chỉ có một bước gọi một hệ thống: facade một lớp chuyển tiếp không giúp gì.
- Client thực sự cần linh hoạt tinh chỉnh từng bước nội bộ (ví dụ trang quản trị vận hành): ép qua Facade cứng nhắc sẽ chật.
- Facade phình thành **god object** (object ôm mọi quy trình của hệ thống, ai cũng phụ thuộc vào nó): khi đó tách thành nhiều Facade theo từng use case (đặt hàng, hoàn hàng, tra soát) thay vì một cửa duy nhất.

### Bẫy production hay gặp

- **Bước giữa hỏng sau bước khó đảo ngược**: đã trừ tiền xong mới phát hiện vận chuyển không book được. Không có compensation bằng hoàn tiền và thông báo cho khách thì tiền treo. Thứ tự bước trong Facade phải xếp bước khó đảo ngược (trừ tiền) cân nhắc với bước hay hỏng — có khi đổi thứ tự "giữ chỗ, kiểm tra khả năng giao, rồi mới trừ tiền" giảm hẳn bù trừ.
- **Facade nuốt lỗi thành chuỗi chung chung**: trả "FAILED" mà không kèm bước nào hỏng khiến vận hành không tra được; kết quả phải chỉ rõ bước hỏng như mẫu {{FAILED:payment}} và log kèm mã đơn.
- **Đồng bộ hóa thừa trong Facade**: gửi thông báo email chậm trong cùng luồng checkout làm request của khách chờ theo; thông báo là bước "hậu kỳ" nên thường đẩy ra ngoài luồng chính (xem bài Command/outbox) thay vì bắt khách chờ.
- Ví dụ đời thực: bốn controller tự viết chuỗi đặt hàng, một chỗ quên bước kiểm tra gian lận sau một bản cập nhật. Sau khi gom về một {{CheckoutFacade}} duy nhất có bù trừ nhả hàng khi thanh toán hỏng, tỉ lệ đơn lệch kho-tiền trong đối soát giảm từ khoảng 0,4% xuống dưới 0,01% trong tháng đầu, và thay nhà vận chuyển chỉ sửa nội bộ Facade.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60 giây): "Facade dựng một cửa đơn giản cấp cao trước nhiều hệ thống con: client gọi checkout một lần, Facade tự điều phối giữ hàng, trừ tiền, đặt vận chuyển, thông báo theo đúng thứ tự và dừng đúng chỗ khi lỗi. Khác Adapter ở chỗ Adapter dịch một interface sẵn có sang interface khác, còn Facade tạo operation mới ở mức cao hơn. Điểm production tôi nhấn mạnh là Facade không rollback xuyên hệ thống được: trừ tiền ở cổng ngoài rồi bước sau hỏng thì cần compensation như hoàn tiền và nhả hàng, không có phép màu transaction phân tán."

> Senior tip: khi review một Facade, hỏi đúng một câu: "bước nào hỏng ở giữa chuỗi thì các bước trước đã làm được bù trừ bằng nghiệp vụ gì?" — Facade tốt trả lời được ngay trong code, Facade yếu trả lời bằng một TODO trong tài liệu.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: Facade khác Adapter và khác Mediator thế nào; đặt @Transactional lên Facade có đủ cho toàn bộ checkout không; thứ tự các bước nên xếp thế nào để giảm compensation; khi Facade phình to thì tách ra sao.`,
  exercises: [
    {
      title: 'Viết CheckoutFacade điều phối ba hệ thống con',
      prompt: `Ba hệ thống con đã cho sẵn và ghi nhật ký gọi vào một danh sách dùng chung: {{InventoryService.reserve(orderId)}} trả {{false}} cho đơn "OUT" (hết hàng) và có {{release(orderId)}} để nhả hàng; {{PaymentService.charge(orderId, amount)}} trả {{false}} khi số tiền lớn hơn 1.000.000 (ngưỡng giả lập cho giao dịch bị từ chối); {{NotificationService.send(orderId)}} chỉ ghi nhật ký. Mọi hệ thống con có thể sửa thoải mái — phần cần viết là Facade.

Hãy cài đặt {{CheckoutFacade}} với constructor nhận ba service và method {{checkout(String orderId, long amountVnd)}}: nếu giữ hàng thất bại trả "FAILED:inventory" và không gọi các bước sau; nếu trừ tiền thất bại thì nhả hàng bằng {{release}} rồi trả "FAILED:payment" và không gửi thông báo; thành công thì gửi thông báo và trả "OK:" + orderId. Số tiền không dương phải ném {{IllegalArgumentException}} trước khi gọi bất kỳ hệ thống con nào.`,
      starter: `class InventoryService {
    private final List<String> log;

    InventoryService(List<String> log) {
        this.log = log;
    }

    boolean reserve(String orderId) {
        log.add("reserve:" + orderId);
        return !"OUT".equals(orderId);
    }

    void release(String orderId) {
        log.add("release:" + orderId);
    }
}

class PaymentService {
    private final List<String> log;

    PaymentService(List<String> log) {
        this.log = log;
    }

    boolean charge(String orderId, long amountVnd) {
        log.add("charge:" + orderId + ":" + amountVnd);
        return amountVnd <= 1_000_000;
    }
}

class NotificationService {
    private final List<String> log;

    NotificationService(List<String> log) {
        this.log = log;
    }

    void send(String orderId) {
        log.add("notify:" + orderId);
    }
}

class CheckoutFacade {
    private final InventoryService inventory;
    private final PaymentService payment;
    private final NotificationService notify;

    CheckoutFacade(InventoryService inventory, PaymentService payment,
                   NotificationService notify) {
        this.inventory = inventory;
        this.payment = payment;
        this.notify = notify;
    }

    String checkout(String orderId, long amountVnd) {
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
    static CheckoutFacade facadeWith(List<String> log) {
        return new CheckoutFacade(
                new InventoryService(log),
                new PaymentService(log),
                new NotificationService(log));
    }
    public static void main(String[] args) {
        check("happy path runs reserve charge notify in order", () -> {
            List<String> log = new ArrayList<>();
            String result = facadeWith(log).checkout("ORD1", 500_000);
            eq("OK:ORD1", result);
            eq(List.of("reserve:ORD1", "charge:ORD1:500000", "notify:ORD1"), log);
        });
        check("out of stock stops before payment", () -> {
            List<String> log = new ArrayList<>();
            String result = facadeWith(log).checkout("OUT", 100);
            eq("FAILED:inventory", result);
            eq(List.of("reserve:OUT"), log);
        });
        check("payment failure releases stock and skips notify", () -> {
            List<String> log = new ArrayList<>();
            String result = facadeWith(log).checkout("ORD2", 2_000_000);
            eq("FAILED:payment", result);
            eq(List.of("reserve:ORD2", "charge:ORD2:2000000", "release:ORD2"), log);
        });
        check("non-positive amount rejected before any subsystem call", () -> {
            List<String> log = new ArrayList<>();
            try {
                facadeWith(log).checkout("ORD3", 0);
                throw new AssertionError("expected IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
            }
            eq(List.of(), log);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class InventoryService {
    private final List<String> log;

    InventoryService(List<String> log) {
        this.log = log;
    }

    boolean reserve(String orderId) {
        log.add("reserve:" + orderId);
        return !"OUT".equals(orderId);
    }

    void release(String orderId) {
        log.add("release:" + orderId);
    }
}

class PaymentService {
    private final List<String> log;

    PaymentService(List<String> log) {
        this.log = log;
    }

    boolean charge(String orderId, long amountVnd) {
        log.add("charge:" + orderId + ":" + amountVnd);
        return amountVnd <= 1_000_000;
    }
}

class NotificationService {
    private final List<String> log;

    NotificationService(List<String> log) {
        this.log = log;
    }

    void send(String orderId) {
        log.add("notify:" + orderId);
    }
}

class CheckoutFacade {
    private final InventoryService inventory;
    private final PaymentService payment;
    private final NotificationService notify;

    CheckoutFacade(InventoryService inventory, PaymentService payment,
                   NotificationService notify) {
        this.inventory = inventory;
        this.payment = payment;
        this.notify = notify;
    }

    String checkout(String orderId, long amountVnd) {
        if (amountVnd <= 0) {
            throw new IllegalArgumentException("amountVnd must be > 0");
        }
        if (!inventory.reserve(orderId)) {
            return "FAILED:inventory";
        }
        if (!payment.charge(orderId, amountVnd)) {
            inventory.release(orderId);
            return "FAILED:payment";
        }
        notify.send(orderId);
        return "OK:" + orderId;
    }
}`,
      hints: [
        'Kiểm tra số tiền ngay đầu method, trước cả bước giữ hàng — đầu vào không hợp lệ không được chạm vào bất kỳ hệ thống con nào.',
        'Trừ tiền thất bại không phải chỉ return: phải gọi {{release}} để nhả hàng đã giữ ở bước trước, nếu không kho sẽ giữ hàng cho một đơn không bao giờ thành tiền.',
      ],
      explain: `Facade ở đây nắm ba tri thức duy nhất: thứ tự reserve → charge → notify, điểm dừng khi từng bước thất bại, và compensation nhả hàng khi trừ tiền hỏng. Client chỉ thấy một lần gọi checkout và một chuỗi kết quả rõ ràng.

Lỗi hay gặp: quên nhả hàng khi thanh toán hỏng (hàng bị giữ treo tới khi hết hạn giữ chỗ), hoặc gửi thông báo trước khi biết trừ tiền thành công. Ngoài đời thật, compensation còn gồm hoàn tiền nếu bước sau trừ tiền hỏng, và thông báo thường được đẩy ra kênh bất đồng bộ thay vì nằm trong luồng checkout.`,
    },
  ],
  check: [
    {
      q: 'Facade khác Adapter ở điểm cốt lõi nào?',
      options: [
        'Facade tạo operation cấp cao mới che nhiều hệ thống con; Adapter dịch một interface sẵn có sang interface khác cùng mức',
        'Facade luôn nhanh hơn Adapter',
        'Adapter chỉ dùng được với thư viện bên thứ ba, Facade thì không',
        'Hai pattern này giống hệt nhau',
      ],
      answer: 0,
      explain: 'Adapter giúp hai phía không tương thích nói chuyện với nhau ở cùng một operation. Facade nâng mức trừu tượng: một lần gọi checkout thay cho chuỗi giữ hàng, trừ tiền, vận chuyển, thông báo mà client không cần biết bên trong.',
    },
    {
      q: 'Đặt @Transactional lên CheckoutFacade có bảo đảm hoàn tác cả bước trừ tiền ở cổng ngoài khi đặt vận chuyển lỗi không?',
      options: [
        'Có, transaction Spring bao phủ mọi hệ thống bên ngoài',
        'Không, transaction DB chỉ bao phủ ghi trong DB; tiền đã trừ ở cổng ngoài cần compensation nghiệp vụ như hoàn tiền và nhả hàng',
        'Có, miễn là Facade gọi từ bên ngoài qua proxy',
        'Không cần nghĩ tới vì vận chuyển không bao giờ lỗi',
      ],
      answer: 1,
      explain: 'Rollback DB chỉ undo được các ghi trong DB đó. Trừ tiền qua cổng ngoài là hành động thật đã xảy ra; khi bước sau hỏng cần thao tác bù trừ nghiệp vụ (hoàn tiền, hủy giữ chỗ) hoặc mô hình saga, chứ không có rollback xuyên hệ thống tự động.',
    },
    {
      q: 'Một Facade chỉ chuyển tiếp từng method xuống subsystem con, không thêm điều phối nào. Đó là tình huống gì?',
      options: [
        'Facade mẫu mực, nên áp dụng khắp nơi',
        'Lớp rỗng gây hại: thêm một bước nhảy khi đọc và debug mà không mang tri thức điều phối nào',
        'Adapter bị dùng sai',
        'God object sau này chắc chắn',
      ],
      answer: 1,
      explain: 'Giá trị của Facade nằm ở tri thức điều phối gom về một nơi: thứ tự, điều kiện dừng, bù trừ. Facade chỉ chuyển tiếp một-một là tầng thừa — cũng là dấu hiệu over-engineering đã bàn ở các bài trước.',
    },
  ],
  related: ['patterns-002', 'patterns-006'],
  tags: ['facade', 'checkout', 'compensation', 'saga'],
  refs: [
    { type: 'video', title: 'The Facade Pattern Explained and Implemented in Java | Structural Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=xWk6jvqyhAQ', note: 'Facade che hệ thống con phức tạp sau một interface đơn giản' },
    { type: 'doc', title: 'Facade Pattern', url: 'https://refactoring.guru/design-patterns/facade', note: 'cấu trúc GoF và phân biệt với Adapter' },
  ],
},
{
  id: 'lesson-patterns-015',
  track: 'patterns',
  order: 15,
  title: 'SOLID: refactor một service Spring từ god class thành các trách nhiệm tách bạch, mở để thêm mà đóng để sửa',
  level: 'senior',
  minutes: 45,
  goals: [
    'Nhận diện được vi phạm của từng nguyên lý S, O, L, I, D trong một service Spring trước khi refactor, kèm triệu chứng cụ thể',
    'Refactor một service Spring mô phỏng bằng Java thuần: tách trách nhiệm, thay if-else giảm giá bằng policy tiêm qua constructor',
    'Trình bày được giới hạn của SOLID: không interface hóa mọi thứ, không tách class tới mức một method một file (over-engineering)',
  ],
  body: `**Tóm tắt:** SOLID là bộ năm nguyên lý thiết kế hướng đối tượng, mỗi nguyên lý chĩa vào một kiểu thay đổi tốn kém trong tương lai: **S**ingle Responsibility (mỗi class một lý do để thay đổi), **O**pen/Closed (mở để thêm tính năng bằng code mới, đóng để không sửa code cũ đã ổn), **L**iskov Substitution (class con thay được class cha ở mọi nơi mà không phá hợp đồng), **I**nterface Segregation (interface nhỏ theo nhu cầu của client thay vì interface béo), **D**ependency Inversion (phụ thuộc vào trừu tượng tự định nghĩa, chi tiết kỹ thuật ở rìa mới lớp dưới). Bài này refactor một service Spring điển hình: thuần Java như mô phỏng cơ chế Spring tiêm phụ thuộc qua constructor, vì nguyên lý không phụ thuộc vào framework nào.

### Trước: một service ôm cả hệ thống

~~~java
@Service
class OrderService {                      // god class: ai cũng phải mở file này
    private final JdbcTemplate jdbc;      // ghi DB bằng SQL tay ngay trong service
    private final RestTemplate rest;      // gọi cổng thanh toán bằng URL cứng

    @Transactional
    public Receipt place(OrderRequest req) {
        // 1) validate tay: kiểm tra từng field ở đây
        if (req.items().isEmpty()) throw new IllegalArgumentException("empty");
        // 2) tính tiền bằng if-else theo loại khách — thêm loại VIP phải sửa hàm này
        long total;
        if (req.customerType().equals("VIP")) total = subtotal * 90 / 100;
        else if (req.customerType().equals("STAFF")) total = subtotal * 50 / 100;
        else total = subtotal;
        // 3) ghi DB, 4) trừ tiền qua URL cứng trong chuỗi,
        // 5) gửi email xác nhận, 6) ghi dòng log định dạng tay
        // ...
        return receipt;
    }
}
~~~

Đọc đoạn này, hãy tự hỏi "mai thay đổi gì thì phải mở file này?": đổi cách tính giảm giá, đổi cổng thanh toán, đổi khuôn email, đổi cách ghi DB — **bốn lý do thay đổi khác nhau cùng chui vào một class**, đó là vi phạm nguyên lý đầu tiên và là gốc của các vi phạm còn lại.

### S — Single Responsibility: một class, một lý do thay đổi

**Định nghĩa dễ hiểu:** một class chỉ nên có một **trách nhiệm** (responsibility: một mảng việc thay đổi vì cùng một nguyên nhân). {{OrderService}} ở trên thay đổi vì bốn nguyên nhân độc lập, nên sửa một mảng dễ chạm nhầm mảng khác và test một mảng phải dựng cả bốn mảng còn lại.

Refactor: tách thành {{OrderValidator}} (kiểm tra đầu vào), {{PricingService}} (tính tiền), {{OrderRepository}} (ghi/đọc đơn, interface do chính domain định nghĩa), {{PaymentPort}} (cổng thanh toán ở rìa hệ thống), {{NotificationService}} (gửi mail). {{OrderService}} chỉ còn điều phối chuỗi đặt đơn — vẫn là orchestration (điều phối nhiều bước theo thứ tự), nhưng không tự làm từng việc.

Cảnh báo người mới hay mắc: SRP không có nghĩa "một method một class" hay "class không được quá 50 dòng một cách giáo điều". Tiêu chuẩn là **số lý do thay đổi**, không phải độ dài. Một class 300 dòng cùng một trách nhiệm vẫn tốt hơn năm class 60 dòng quay vòng gọi nhau cho một việc.

### O — Open/Closed: thêm loại khách mới không sửa hàm tính tiền

**Định nghĩa dễ hiểu:** code đã chạy ổn nên **đóng** với sửa đổi, nhưng **mở** với mở rộng bằng code mới. Hàm if-else tính tiền vi phạm ngay: thêm loại khách "đối tác chiến lược" là sửa hàm trung tâm và phải test lại mọi loại khách cũ.

~~~flow
title: Sau refactor — policy giảm giá thay vì if-else
dir: TB
svc[OrderService điều phối] -> val[OrderValidator]
svc -> price[PricingService]
price -> pol[DiscountPolicy interface]
pol -> vip[VipDiscountPolicy]
pol -> staff[StaffDiscountPolicy]
svc -> repo[(OrderRepository)]
svc -> pay[PaymentPort]
~~~

~~~seq
title: Đặt đơn sau refactor (thu gọn)
actors: Controller | OrderService | Pricing | Payment
Controller -> OrderService: place(req)
OrderService -> Pricing: priceOf(req)
Pricing --> OrderService: tổng đã giảm giá
OrderService -> Payment: charge(tổng)
Payment --> OrderService: đã thanh toán
OrderService --> Controller: Receipt
~~~

Refactor bằng cách đã học ở bài Strategy và Factory Method: trích interface {{DiscountPolicy}}, mỗi loại khách một class, {{PricingService}} nhận đúng policy qua constructor. Thêm loại khách mới = thêm một class + khai báo chọn policy ở cấu hình, hàm tính tiền không bị đụng. Trong Spring, nhiều policy thì tiêm {{Map<String, DiscountPolicy>}} — Spring khóa map theo tên bean nên đặt tên bean theo loại khách — và chọn theo khóa đó; thêm policy là thêm một bean.

### L — Liskov Substitution: thay thế mà không phá hợp đồng

**Định nghĩa dễ hiểu:** mọi chỗ đang dùng class cha/interface phải dùng được class con thay thế mà **không bất ngờ** — không thêm điều kiện tiên quyết mới, không yếu đi lời hứa đầu ra. Ví dụ vỡ LSP hay gặp: interface {{PaymentGateway}} hứa {{refund(...)}} ai cũng làm được, nhưng bản cài {{CashOnDemandGateway}} ném {{UnsupportedOperationException}} cho refund. Code checkout giả định trừ tiền xong luôn hoàn được khi bước sau hỏng — đến lúc cần hoàn thật thì sập đúng lúc khẩn cấp. Cách chữa đúng là tách khả năng: chỉ bản nào hoàn được thật mới cài thêm interface {{RefundableGateway}} (đây đồng thời là bài học chữ I bên dưới).

Ví dụ kinh điển trong JDK: {{java.util.Stack}} kế thừa {{Vector}} khiến một ngăn xếp "là một" vector với đủ method chèn giữa mảng — hợp đồng bị phình, người dùng Stack thấy thừa và lạm dụng được. LSP và composition ở bài trước cùng chĩa vào cùng một bài học: kế thừa để tái sử dụng code giữa hai khái niệm không phải quan hệ là-một là nợ kỹ thuật.

### I — Interface Segregation: interface nhỏ theo client, không béo theo nhà cung cấp

**Định nghĩa dễ hiểu:** client không nên bị buộc phụ thuộc method mình không dùng. Interface béo một nhà nhiều nghề — ví dụ {{Worker}} gồm {{work()}}, {{eat()}}, {{attendMeeting()}} — ép {{RobotWorker}} cài method ăn bằng cách ném lỗi hoặc làm rỗng. Trong service Spring, dấu hiệu của vi phạm này rất thực tế: một interface {{OrderOperations}} hai mươi method khiến mỗi test phải cài đặt giả (fake/mock: bản giả lập cho test) hai mươi method trong đó mười lăm method không chạy tới.

Refactor: tách interface theo **vai trò của client** — {{OrderReader}} cho bên tra cứu chỉ gồm method đọc, {{OrderWriter}} cho bên đặt đơn, {{Refunder}} chỉ cho bên được phép hoàn tiền. Mỗi client chỉ thấy phần mình dùng; fake cho test nhỏ gọn theo đúng phần đó.

### D — Dependency Inversion: nghiệp vụ phụ thuộc trừu tượng của chính nó

**Định nghĩa dễ hiểu:** tầng nghiệp vụ (cao) không nên phụ thuộc chi tiết kỹ thuật cụ thể (thấp) như {{JdbcTemplate}} hay URL cổng thanh toán cứng trong chuỗi. Cả hai cùng phụ thuộc vào một **trừu tượng** (abstraction: hợp đồng khái niệm, ở đây là interface do tầng nghiệp vụ tự định nghĩa quanh nhu cầu của chính nó): {{OrderRepository}} và {{PaymentPort}}. Chi tiết kỹ thuật thành bản cài đặt nằm ở rìa hệ thống và được tiêm vào qua constructor — đúng cơ chế Spring đang dùng hằng ngày.

~~~java
@Service
class OrderService {                        // tầng cao: chỉ biết trừu tượng
    private final OrderRepository orders;   // interface domain tự định nghĩa
    private final PaymentPort payments;     // cổng ngoài ở rìa, tiêm vào
    private final PricingService pricing;

    OrderService(OrderRepository orders, PaymentPort payments,
                 PricingService pricing) {  // constructor injection: test tiêm fake dễ
        this.orders = orders;
        this.payments = payments;
        this.pricing = pricing;
    }
}
~~~

| Nguyên lý | Triệu chứng vi phạm trong service | Mẹo refactor cụ thể |
|---|---|---|
| S | Một class sửa vì nhiều nguyên nhân khác nhau | Tách theo lý do thay đổi: validate, tính tiền, lưu, thông báo |
| O | Thêm loại mới phải sửa if-else trung tâm | Strategy/policy + registry Map, thêm class mới |
| L | Class con ném lỗi "không hỗ trợ" cho method cha hứa có | Tách capability, không hứa điều không làm được |
| I | Interface béo, fake phải cài nhiều method không dùng | Tách interface theo vai trò client |
| D | Service new thẳng chi tiết hoặc chứa URL cứng/SQL tay | Interface do domain định nghĩa, tiêm qua constructor |

### Khi nào KHÔNG nên gò theo SOLID

SOLID là la bàn giảm chi phí thay đổi, không phải luật cấm. Ba giới hạn phải nói thẳng trong phỏng vấn:

- **Interface cho một hiện thực duy nhất** không có kế hoạch thay đổi: nếu {{OrderRepository}} mãi chỉ có một bản cài JDBC và không bao giờ test bằng fake hay đổi công nghệ, interface đó chỉ thêm một lớp nhảy qua lại khi đọc code. DIP đáng giá khi có seam (điểm nối: chỗ thay thế được để test/đổi) thật cần dùng.
- **Tách class theo SRP cực đoan** tạo rừng file một-method, điều hướng code còn mệt hơn god class ban đầu. Thuốc giải là tiêu chuẩn "lý do thay đổi" ở chữ S, không phải đếm dòng.
- **Chưa biết chỗ nào sẽ thay đổi**: nguyên tắc YAGNI (You Aren't Gonna Need It: chưa cần thì đừng làm trước) nhắc rằng trừu tượng hóa chạy trước nhu cầu thật là đánh cược; hãy chờ dấu hiệu lặp lại lần hai, lần ba rồi mới trích policy/interface (quy tắc ba lần nhắc ở bài over-engineering).

### Bẫy production hay gặp

- **Refactor SOLID giữa chừng rồi bỏ dở**: nửa vời là trạng thái tệ nhất — if-else cũ vẫn còn một nửa, policy mới đắp thêm một nửa; lần sửa sau không ai biết đường nào là chính. Refactor theo lát cắt dọc từng use case, chuyển hẳn rồi xóa đường cũ.
- **Policy bean singleton giữ state theo request**: quay lại bẫy đã học ở bài Singleton và Strategy — policy là bean dùng chung phải stateless, state của từng đơn nằm trong tham số.
- **Đảo ngược phụ thuộc sai hướng**: interface để trong package của tầng kỹ thuật thay vì của domain khiến domain phụ thuộc ngược lại hạ tầng; hướng phụ thuộc luôn phải trỏ vào nghiệp vụ.
- Ví dụ đời thực: hàm tính tiền if-else của một sàn thương mại điện tử từng phải sửa bảy lần trong một quý mỗi khi thêm chương trình khách hàng, hai lần gây sai tiền phải hoàn lại cho khách. Sau khi trích {{DiscountPolicy}} và registry theo loại khách, lần thêm chương trình thứ năm chỉ thêm một bean trong một pull request nhỏ, không động tới mã tính tiền đã có test bao phủ; thời gian tính tiền trung bình được đo lại qua bộ test hồi quy bộ cũ và không đổi kết quả trên dữ liệu lịch sử.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 90 giây): "SOLID là năm nguyên lý giảm chi phí thay đổi. Tôi hay bắt đầu từ triệu chứng: một OrderService vừa validate, vừa tính tiền bằng if-else, vừa ghi SQL tay vừa gọi URL thanh toán cứng — vi phạm cả SRP lẫn DIP. Refactor của tôi: tách validator, pricing, repository và cổng thanh toán thành các vai trò riêng; biến nhánh giảm giá thành các DiscountPolicy được tiêm vào, thêm loại khách mới chỉ thêm bean; tách interface theo vai trò client để test không phải cài fake cho hai mươi method; và giữ mọi bản cài đặt thay thế được cho nhau thật sự ở các capability như refund. Tôi cũng nói rõ giới hạn: không interface hóa mọi thứ và không tách tới mức over-engineering, trừu tượng chỉ đáng khi có thay đổi hoặc seam test thật."

> Senior tip: khi được hỏi "bạn áp dụng SOLID ở đâu trong dự án", đừng liệt kê năm định nghĩa — hãy kể một lần thay đổi cụ thể từng tốn bao nhiêu chỗ sửa trước refactor và bao nhiêu sau đó. Con số chỗ sửa mới là bằng chứng của nguyên lý.

### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: mỗi nguyên lý cho một ví dụ vi phạm trong code của chính bạn; O khác S ở điểm nào; khi nào một interface duy nhất một hiện thực trở thành over-engineering; DIP khác đơn giản là tiêm phụ thuộc (DI) ở chỗ nào; LSP vỡ trong ví dụ payment gateway xử lý thế nào.`,
  exercises: [
    {
      title: 'Refactor CheckoutService theo OCP và DIP bằng Java thuần',
      prompt: `Mô hình sau refactor đã được dựng khung: interface {{DiscountPolicy}} với {{discount(long amount)}} trả về số tiền được giảm, class {{PercentageDiscount}} là một policy tính giảm theo phần trăm có trần giảm tối đa, interface {{PaymentGateway}} với {{charge(long amount)}}. {{CheckoutService}} nhận cả hai qua constructor.

Hãy cài đặt: (1) {{PercentageDiscount(percent, cap)}} — giảm {{amount * percent / 100}} nhưng không vượt {{cap}}, ném {{IllegalArgumentException}} nếu percent ngoài khoảng 0..100 hoặc cap âm; (2) {{CheckoutService}} — ném {{IllegalArgumentException}} khi số tiền không dương, tính số phải trả bằng trừ giảm giá, gọi cổng thanh toán đúng một lần với số phải trả, trả về "PAID:" + payable khi cổng chấp nhận và "REJECTED:" + payable khi bị từ chối. Đừng sửa các interface đã cho.`,
      starter: `interface DiscountPolicy {
    long discount(long amount);
}

class PercentageDiscount implements DiscountPolicy {
    private final int percent;
    private final long cap;

    PercentageDiscount(int percent, long cap) {
        throw new UnsupportedOperationException("TODO");
    }

    public long discount(long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}

interface PaymentGateway {
    boolean charge(long amount);
}

class CheckoutService {
    private final DiscountPolicy discount;
    private final PaymentGateway gateway;

    CheckoutService(DiscountPolicy discount, PaymentGateway gateway) {
        throw new UnsupportedOperationException("TODO");
    }

    String checkout(long amount) {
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
    static class FakeGateway implements PaymentGateway {
        boolean accept = true;
        long charged = -1;
        int calls = 0;
        public boolean charge(long amount) {
            calls++;
            charged = amount;
            return accept;
        }
    }
    public static void main(String[] args) {
        check("ten percent discount without hitting cap", () -> {
            FakeGateway gw = new FakeGateway();
            CheckoutService svc = new CheckoutService(new PercentageDiscount(10, 999_999), gw);
            eq("PAID:90000", svc.checkout(100_000));
            eq(90_000L, gw.charged);
            eq(1, gw.calls);
        });
        check("discount is capped at maximum", () -> {
            FakeGateway gw = new FakeGateway();
            CheckoutService svc = new CheckoutService(new PercentageDiscount(20, 5_000), gw);
            eq("PAID:95000", svc.checkout(100_000));
            eq(95_000L, gw.charged);
        });
        check("rejected payment reports payable amount", () -> {
            FakeGateway gw = new FakeGateway();
            gw.accept = false;
            CheckoutService svc = new CheckoutService(new PercentageDiscount(10, 999_999), gw);
            eq("REJECTED:90000", svc.checkout(100_000));
        });
        check("zero discount policy leaves price unchanged", () -> {
            FakeGateway gw = new FakeGateway();
            CheckoutService svc = new CheckoutService(new PercentageDiscount(0, 0), gw);
            eq("PAID:50000", svc.checkout(50_000));
        });
        check("non-positive amount rejected before charging", () -> {
            FakeGateway gw = new FakeGateway();
            CheckoutService svc = new CheckoutService(new PercentageDiscount(10, 1000), gw);
            try {
                svc.checkout(0);
                throw new AssertionError("expected IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
            }
            eq(0, gw.calls);
        });
        check("invalid percent rejected at construction", () -> {
            try {
                new PercentageDiscount(150, 1000);
                throw new AssertionError("expected IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface DiscountPolicy {
    long discount(long amount);
}

class PercentageDiscount implements DiscountPolicy {
    private final int percent;
    private final long cap;

    PercentageDiscount(int percent, long cap) {
        if (percent < 0 || percent > 100) {
            throw new IllegalArgumentException("percent must be within 0..100");
        }
        if (cap < 0) {
            throw new IllegalArgumentException("cap must not be negative");
        }
        this.percent = percent;
        this.cap = cap;
    }

    public long discount(long amount) {
        long computed = amount * percent / 100;
        return Math.min(computed, cap);
    }
}

interface PaymentGateway {
    boolean charge(long amount);
}

class CheckoutService {
    private final DiscountPolicy discount;
    private final PaymentGateway gateway;

    CheckoutService(DiscountPolicy discount, PaymentGateway gateway) {
        this.discount = discount;
        this.gateway = gateway;
    }

    String checkout(long amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("amount must be > 0");
        }
        long payable = amount - discount.discount(amount);
        return gateway.charge(payable) ? "PAID:" + payable : "REJECTED:" + payable;
    }
}`,
      hints: [
        'Giảm giá tính bằng số nguyên: {{amount * percent / 100}} rồi lấy giá trị nhỏ hơn trong kết quả đó và {{cap}} bằng {{Math.min}}.',
        '{{CheckoutService}} không biết policy cụ thể nào đang được tiêm — đó chính là DIP: đổi phần trăm hay đổi cả thuật toán giảm giá chỉ bằng cách tiêm policy khác vào constructor.',
      ],
      explain: `Bài tập chạm đúng hai nguyên lý: OCP vì thêm loại giảm giá mới chỉ cần một DiscountPolicy mới được tiêm vào, không sửa CheckoutService; DIP vì CheckoutService phụ thuộc hai interface DiscountPolicy và PaymentGateway chứ không phụ thuộc class cụ thể hay cổng thật, nên test tiêm được FakeGateway ghi lại số tiền đã trừ.

Lỗi hay gặp: tính giảm giá xong quên trần cap, hoặc để CheckoutService tự new PercentageDiscount bên trong constructor — vừa phá DIP vừa khiến test không thay được policy. Lưu ý phần số nguyên: thứ tự nhân-chia giữ độ chính xác tốt hơn chia trước nhân sau, và tiền tệ thật cần kiểu tiền có quy mô rõ ràng thay vì long thô.`,
    },
  ],
  check: [
    {
      q: 'Triệu chứng rõ nhất của vi phạm Single Responsibility trong OrderService là gì?',
      options: [
        'Class có hơn 100 dòng',
        'Class thay đổi vì nhiều nguyên nhân độc lập: đổi luật validate, cách tính tiền, cách ghi DB và khuôn email đều phải mở cùng một file',
        'Class dùng constructor injection',
        'Class có nhiều method public',
      ],
      answer: 1,
      explain: 'SRP đo bằng số lý do thay đổi, không đo bằng số dòng. Một class ôm validate, tính tiền, lưu trữ và thông báo sẽ thay đổi vì bốn nguyên nhân khác nhau, và mỗi lần sửa một mảng có nguy cơ chạm nhầm mảng khác.',
    },
    {
      q: 'Bản cài PaymentGateway ném UnsupportedOperationException cho refund() dù interface hứa refund được. Đây là vi phạm nguyên lý nào và chữa thế nào?',
      options: [
        'SRP; tách class thành hai file',
        'Liskov Substitution; tách capability RefundableGateway riêng để chỉ bản nào hoàn được thật mới cài interface đó',
        'OCP; thêm if-else trong checkout',
        'DIP; đổi tên interface',
      ],
      answer: 1,
      explain: 'Class con thay thế phá hợp đồng của cha khi method được hứa lại không dùng được — đúng định nghĩa vỡ LSP. Chữa bằng tách interface theo khả năng thật (ISP đi kèm): contract nào quảng bá refund thì mọi bản cài phải refund được.',
    },
    {
      q: 'Câu nào đúng về giới hạn của SOLID?',
      options: [
        'Mọi class đều phải có interface riêng ngay từ đầu',
        'Interface cho một hiện thực duy nhất không bao giờ thay đổi có thể là over-engineering; trừu tượng đáng giá khi có thay đổi thật hoặc seam để test',
        'SOLID cấm dùng if-else trong mọi trường hợp',
        'SOLID chỉ áp dụng được trong Spring',
      ],
      answer: 1,
      explain: 'SOLID là la bàn giảm chi phí thay đổi, không phải giáo điều. Interface thừa, tách SRP cực đoan tới một method một file đều là over-engineering; hãy chờ dấu hiệu thay đổi lặp lại rồi mới trích trừu tượng.',
    },
  ],
  related: ['patterns-003', 'patterns-001', 'patterns-006'],
  tags: ['solid', 'srp', 'open-closed', 'dependency-inversion'],
  refs: [
    { type: 'video', title: 'SOLID Design Principles with Java Examples | Clean Code and Best Practices | Geekific', url: 'https://www.youtube.com/watch?v=HoA6aZPR5K0', note: 'ví dụ Java cho từng nguyên lý SOLID, gồm OCP và DIP' },
    { type: 'doc', title: 'Dive Into Design Patterns book', url: 'https://refactoring.guru/design-patterns/book', note: 'các chương SOLID Principles trong sách, kèm ví dụ vi phạm và sửa' },
  ],
},
{
  id: 'lesson-patterns-016',
  track: 'patterns',
  order: 16,
  title: 'Strategy: thay chuỗi if-else theo kênh thanh toán bằng các chính sách phí hoán đổi được, chọn qua registry, cấu hình hoặc DI',
  level: 'mid',
  minutes: 30,
  goals: [
    'Nhận ra mùi "if-else theo loại" và tách mỗi nhánh thành một Concrete Strategy sau một interface chung, để Context chỉ ủy quyền',
    'Chọn strategy lúc chạy bằng registry theo key nghiệp vụ (Map, cấu hình, Spring DI), báo lỗi rõ khi gặp kênh lạ hoặc đăng ký trùng',
    'Phân biệt Strategy với State và Factory Method bằng câu hỏi mỗi pattern trả lời',
    'Nhận biết khi nào Strategy là over-engineering và if-else, enum có method hay một class tham số hóa là đủ',
  ],
  body: `**Tóm tắt:** Strategy pattern tách một "cách làm" hay thay đổi (công thức tính phí, cách so sánh khi sort, kênh gửi thông báo) ra khỏi nơi dùng nó. Mỗi cách làm là một class (hoặc lambda) cùng hiện thực một interface; nơi dùng, gọi là **Context**, chỉ giữ tham chiếu tới interface và ủy quyền. Thêm chính sách mới nghĩa là thêm một class rồi đăng ký nó, không mở lại hàm tính đang chạy ổn.

Ví dụ đời thường: đặt xe công nghệ, khách chọn trả bằng tiền mặt, thẻ hay ví. Tài xế (Context) không cần biết ngân hàng tính phí ra sao, chỉ cần "thu tiền theo cách khách đã chọn". Đổi cách trả không làm thay đổi chuyến đi.

Ba vai trò theo GoF:
- **Strategy**: interface mô tả một việc cần làm, ví dụ {{FeePolicy.feeFor(amount)}}.
- **Concrete Strategy**: từng cách làm cụ thể: {{PercentFee}}, {{FlatFee}}, {{FreeBelowFee}}.
- **Context**: nơi dùng strategy, ví dụ {{FeeCalculator}}. Nó chọn (hoặc được đưa cho) một strategy rồi gọi, bản thân không chứa công thức nào.

### Vấn đề: hàm tính phí phình ra theo từng kênh thanh toán

Đội thanh toán của ví điện tử hư cấu **PayNhanh** có hàm tính phí như sau (tiền tính bằng đồng, kiểu long):

~~~java
long fee(String channel, long amount) {
    if (channel.equals("CARD")) {                  // thẻ: 1,5%, tối thiểu 2.000 đ
        return Math.max((amount * 150 + 5_000) / 10_000, 2_000);
    } else if (channel.equals("WALLET")) {         // ví: cố định 1.100 đ
        return 1_100;
    } else if (channel.equals("BANK_TRANSFER")) {  // chuyển khoản: miễn phí dưới 500.000 đ
        return amount < 500_000 ? 0 : 3_300;
    } else {
        return 0;                                  // kênh lạ: miễn phí?! (lỗ âm thầm)
    }
}
~~~

Nhìn qua thì ngắn, nhưng sau một năm hàm này có 9 nhánh, mỗi nhánh 10–20 dòng, và cùng chuỗi if-else bị chép sang hàm tính hoàn phí, hàm hiển thị phí dự kiến và job đối soát. Dấu hiệu bệnh:
- **Thêm kênh = sửa hàm cũ**: mỗi lần thêm "trả góp" hay "BNPL" phải mở hàm đang chạy ổn và test lại mọi nhánh, đúng kiểu vi phạm Open/Closed.
- **Không test riêng được**: muốn test công thức của thẻ phải đi qua cả hàm khổng lồ.
- **Xung đột merge**: hai dev thêm hai kênh trong cùng sprint cùng sửa một khối if-else.
- **Nhánh else nguy hiểm**: kênh mới được bật ở frontend nhưng quên viết nhánh, hàm trả 0. Không lỗi, không log, chỉ mất tiền.

### Cấu trúc: Context ủy quyền, mỗi chính sách là một class

~~~flow
title: Strategy — tính phí theo kênh
dir: TB
checkout((Checkout)) -> calc[FeeCalculator: Context]: feeFor(kênh, số tiền)
calc -> known{Kênh đã đăng ký?}
known -> policy[FeePolicy: interface]: có
known --> err[IllegalArgumentException]: không
policy --> pct[PercentFee: thẻ]
policy --> flat[FlatFee: ví]
policy --> free[FreeBelowFee: chuyển khoản]
~~~

~~~java
@FunctionalInterface
interface FeePolicy {                     // Strategy: đúng một việc
    long feeFor(long amount);
}

class FlatFee implements FeePolicy {      // Concrete Strategy: chỉ biết công thức của mình
    private final long fee;
    FlatFee(long fee) { this.fee = fee; }
    public long feeFor(long amount) { return fee; }
}

class FeeCalculator {                     // Context: không chứa công thức nào
    private final Map<String, FeePolicy> byChannel;
    FeeCalculator(Map<String, FeePolicy> byChannel) {
        this.byChannel = Map.copyOf(byChannel);   // bất biến sau khi khởi tạo
    }
    long feeFor(String channel, long amount) {
        FeePolicy p = byChannel.get(channel);
        if (p == null) throw new IllegalArgumentException("No fee policy for " + channel);
        return p.feeFor(amount);
    }
}
~~~

Điểm mấu chốt:
- Context phụ thuộc interface, không phụ thuộc class cụ thể, nên thêm {{InstallmentFee}} không phải sửa {{FeeCalculator}}.
- Mỗi strategy test độc lập trong vài dòng: chính sách thẻ 150 bps (1,5%) với 333.333 đ cho 4.999,995 đ, làm tròn nửa lên thành 5.000 đ.
- {{FeePolicy}} chỉ có một method trừu tượng nên là functional interface: chính sách đơn giản viết bằng lambda {{amount -> 1_100L}} thay vì cả một class.
- Tham số khác nhau không có nghĩa là class khác nhau: năm kênh cùng dạng "phần trăm + tối thiểu" chỉ cần **một** class {{PercentFee}} với năm bộ tham số.

### Luồng gọi lúc chạy

~~~seq
title: Thanh toán 1.000.000 đ bằng thẻ
actors: Checkout | FeeCalculator | Registry | PercentFee
Checkout -> FeeCalculator: feeFor(CARD, 1000000)
FeeCalculator -> Registry: get(CARD)
Registry --> FeeCalculator: PercentFee(150 bps, min 2000)
FeeCalculator -> PercentFee: feeFor(1000000)
PercentFee --> FeeCalculator: 15000
FeeCalculator --> Checkout: phí 15.000 đ
~~~

### Chọn strategy lúc chạy: registry, cấu hình và DI

Strategy chỉ trả lời "mỗi cách làm một class". Câu hỏi tiếp theo là **ai chọn class nào** cho request hiện tại. Ba cách hay gặp:

1. **Registry dạng Map từ key sang strategy**, dựng một lần lúc khởi động. Key là mã kênh nghiệp vụ ("CARD", "WALLET"); tra map O(1), không còn if-else. Phần chọn này chính là "factory" đi kèm Strategy.
2. **Cấu hình**: tham số của chính sách (150 bps, tối thiểu 2.000 đ) đọc từ file cấu hình hoặc bảng DB, nên đổi biểu phí không cần deploy. Code chỉ cần vài loại chính sách (phần trăm, cố định, bậc thang); cấu hình quyết định kênh nào dùng loại nào với tham số nào.
3. **DI trong Spring**: mỗi chính sách là một bean. Spring tiêm được {{List<FeePolicy>}} (mọi bean cùng kiểu) hoặc {{Map<String, FeePolicy>}} (key là **tên bean**).

~~~java
interface ChannelFeePolicy extends FeePolicy {
    String channel();                     // key nghiệp vụ do chính strategy khai báo
}

@Service
class FeeCalculator {
    private final Map<String, ChannelFeePolicy> byChannel;

    FeeCalculator(List<ChannelFeePolicy> policies) {   // Spring tiêm mọi bean cùng kiểu
        this.byChannel = policies.stream()
            .collect(Collectors.toMap(ChannelFeePolicy::channel, p -> p));
        // hai bean cùng channel: toMap ném IllegalStateException ngay lúc khởi động
    }
}
~~~

Vì sao không dùng thẳng {{Map<String, FeePolicy>}} với key là tên bean? Tên bean mặc định sinh từ tên class (class {{PercentCardFee}} thành bean {{percentCardFee}}). Ai đó đổi tên class khi refactor là key đổi theo, và lỗi chỉ lộ ra khi có giao dịch thật. Key nghiệp vụ do strategy tự khai báo bền hơn, và khi trùng key thì ứng dụng **từ chối khởi động** thay vì âm thầm ghi đè.

### Strategy, State hay Factory Method?

Ba pattern này hay bị nhầm vì đều có "một interface, nhiều class con". Chúng khác nhau ở câu hỏi mà mỗi pattern trả lời:

| Tiêu chí | Strategy | State | Factory Method |
|---|---|---|---|
| Nhóm | Hành vi (behavioral) | Hành vi (behavioral) | Khởi tạo (creational) |
| Câu hỏi trả lời | Làm việc này theo cách nào? | Object đang ở trạng thái nào, nên phản ứng ra sao? | Tạo object loại nào? |
| Ai chọn implementation | Client, cấu hình hoặc registry, từ bên ngoài | Chính object tự chuyển state sau mỗi hành động | Lớp con của creator |
| Các implementation có biết nhau? | Không, hoàn toàn độc lập | Có, state biết state kế tiếp | Không liên quan |
| Đổi khi nào | Mỗi lời gọi có thể dùng strategy khác | Tự đổi theo vòng đời | Khi cần tạo object mới |
| Ví dụ | Phí theo kênh thanh toán | Đơn hàng CREATED → PAID → SHIPPED | Creator tạo EmailSender hoặc SmsSender |

Mẹo phân biệt nhanh: nếu các class con không bao giờ gọi kiểu {{setState(...)}} để đổi chính Context thì đó không phải State; nếu class con trả về một object mới thay vì tự làm việc thì đó là Factory. Hai pattern còn hay đi cùng nhau: factory hoặc registry **chọn** strategy, strategy **làm** việc.

### Trong JDK và Spring

- {{Comparator}} là strategy kinh điển: trong {{list.sort(Comparator.comparing(Order::amount))}}, thuật toán sort là Context, cách so sánh là strategy được truyền vào.
- {{RejectedExecutionHandler}} của {{ThreadPoolExecutor}}: {{AbortPolicy}} (mặc định, ném {{RejectedExecutionException}}), {{CallerRunsPolicy}}, {{DiscardPolicy}}, {{DiscardOldestPolicy}}. Cùng một Context (pool đầy và hàng đợi đầy), bốn chiến lược xử lý.
- Spring Security {{PasswordEncoder}}: {{BCryptPasswordEncoder}}, {{Argon2PasswordEncoder}}… Còn {{DelegatingPasswordEncoder}} là Context chọn encoder theo tiền tố id lưu cùng chuỗi hash, đúng mô hình registry ở trên.

### Khi nào Strategy là over-engineering

Pattern có chi phí: thêm interface, thêm file, thêm một tầng gián tiếp mỗi khi đọc code. Nó không đáng khi:
- **Chỉ 2–3 nhánh, ổn định nhiều năm** (ví dụ phí nội địa và quốc tế): một if-else hoặc switch rõ ràng dễ đọc hơn năm file.
- **Tập loại đóng kín, logic một dòng**: enum có method là đủ, và compiler nhắc khi thêm hằng mới mà quên cài đặt hành vi:

~~~java
enum Channel {
    WALLET { long fee(long a) { return 1_100; } },
    BANK_TRANSFER { long fee(long a) { return a < 500_000 ? 0 : 3_300; } };

    abstract long fee(long amount);       // mỗi hằng bắt buộc tự cài đặt
}
~~~

- **Chỉ có một implementation "phòng khi sau này"**: YAGNI. Tách interface khi cách làm thứ hai thật sự xuất hiện; IDE refactor việc này mất vài phút.
- **Khác nhau chỉ ở tham số**: đừng tạo năm class cho năm con số; một class tham số hóa cộng năm dòng cấu hình là đủ.

Quy tắc thực dụng: bắt đầu bằng if-else, nâng lên enum khi tập loại đã đóng, nâng lên Strategy cộng registry khi thêm loại trở thành việc thường xuyên, mỗi loại có logic hoặc dependency riêng (gọi API đối tác, đọc bảng biểu phí), hoặc cần đổi hành vi mà không deploy.

### Bẫy production hay gặp

- **Mặc định im lặng**: {{getOrDefault(channel, ZERO_FEE)}} hoặc nhánh else trả 0. Kênh mới bật ở frontend mà quên đăng ký chính sách thì hệ thống miễn phí âm thầm. Hãy ném exception có tên kênh, kèm metric đếm lỗi.
- **Strategy giữ trạng thái trong singleton bean**: lưu số tiền của request hiện tại vào field của strategy là race condition, hai thread ghi đè lên nhau. Strategy phải stateless hoặc immutable; dữ liệu của request đi qua tham số.
- **Tiền dùng double**: 0,1 + 0,2 không bằng đúng 0,3 trong số thực nhị phân. Dùng long theo đồng (hoặc {{BigDecimal}} với {{RoundingMode}} rõ ràng), và quy tắc làm tròn phải khớp với bên đối soát.
- **Ghi đè âm thầm khi trùng key**: {{map.put}} thay chính sách cũ mà không báo gì; dùng {{putIfAbsent}} hoặc {{Collectors.toMap}} để fail fast.
- **Không biết giao dịch đã tính theo chính sách nào**: lưu tên chính sách và phiên bản biểu phí vào bản ghi giao dịch để đối soát và giải trình khiếu nại.

Ví dụ đời thực (công ty hư cấu): PayNhanh bật kênh QR_PAY trên app nhưng backend chưa đăng ký chính sách phí, và hàm cũ còn nhánh else trả 0. Ba ngày sau, đối soát cuối tuần phát hiện 18.400 giao dịch không thu phí, thất thu 18.400 × 3.300 đ = 60.720.000 đ. Điều tra: log không có lỗi nào vì code "chạy đúng". Xử lý: chuyển sang registry ném {{IllegalArgumentException}} cho kênh lạ, thêm test lúc khởi động kiểm tra mọi kênh trong danh mục đều có chính sách, và cảnh báo khi metric lỗi phí lớn hơn 0. Kết quả: lần thêm kênh tiếp theo bị chặn ngay trên môi trường staging.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60–90 giây): "Khi một hàm có chuỗi if-else theo loại, ví dụ phí theo kênh thanh toán, và loại mới được thêm thường xuyên, tôi tách mỗi nhánh thành một strategy cùng hiện thực một interface như FeePolicy. Context chỉ tra registry theo key nghiệp vụ rồi ủy quyền, nên thêm kênh mới là thêm một class và đăng ký nó, không mở lại code đang chạy. Trong Spring tôi tiêm List các bean rồi dựng Map theo key do chính strategy khai báo; trùng key thì ứng dụng không khởi động, còn kênh lạ thì ném lỗi chứ không rơi về phí 0. Strategy khác State ở chỗ client chọn cách làm từ bên ngoài, còn State tự đổi theo vòng đời của object. Nhưng nếu chỉ có hai, ba nhánh ổn định thì tôi giữ if-else hoặc enum, vì pattern nào cũng có chi phí đọc hiểu."

Interviewer hay hỏi tiếp:
- Strategy khác Template Method thế nào? Strategy ghép bằng composition và đổi được lúc chạy; Template Method dùng kế thừa, khung các bước cố định trong lớp cha.
- Làm sao đổi biểu phí mà không deploy? Đưa tham số vào DB hoặc cấu hình, cache có thời hạn, và lưu phiên bản biểu phí vào từng giao dịch.
- Hai bean cùng xử lý một kênh thì sao? Fail fast lúc khởi động bằng {{Collectors.toMap}} hoặc kiểm tra trùng tường minh.

> Senior tip: thước đo tốt nhất cho một Strategy là "pull request thêm kênh mới chạm vào bao nhiêu file cũ". Nếu câu trả lời là 0 (chỉ thêm class và một dòng cấu hình) thì thiết kế đúng; nếu vẫn phải sửa FeeCalculator hay một switch ở đâu đó thì abstraction đang rò rỉ.`,
  exercises: [
    {
      title: 'Tính phí giao dịch theo kênh bằng FeePolicy và registry, thêm kênh mới không sửa FeeCalculator',
      prompt: `Ví điện tử hư cấu PayNhanh cần tính phí giao dịch theo kênh. Interface {{FeePolicy}} có một method {{feeFor(long amount)}}; tiền và phí đều là số đồng kiểu long.

Hãy cài đặt:
- {{PercentFee(basisPoints, minFee)}}: phí = amount × basisPoints / 10.000, **làm tròn nửa lên** tới đồng, nhưng không thấp hơn {{minFee}}. Ví dụ 150 bps (1,5%) của 1.000.000 đ là 15.000 đ; của 333.333 đ là 4.999,995 nên thành 5.000 đ; của 100.000 đ là 1.500 đ nên nâng lên mức tối thiểu 2.000 đ. Với 110 bps (1,1%) và không có mức tối thiểu, 11.500 đ cho đúng 126,5 đ nên thành 127 đ. Hãy tính hoàn toàn bằng số nguyên: nhân với tỉ lệ kiểu double có thể lệch 1 đồng ở giá trị biên.
- {{FlatFee(fee)}}: luôn trả {{fee}}, bất kể số tiền.
- {{FreeBelowFee(threshold, fee)}}: trả 0 khi amount nhỏ hơn threshold, từ threshold trở lên trả {{fee}}.
- {{FeeCalculator}} (Context): {{register(channel, policy)}} gắn chính sách cho một kênh; đăng ký trùng kênh phải ném {{IllegalStateException}} và giữ nguyên chính sách cũ. {{feeFor(channel, amount)}} ném {{IllegalArgumentException}} khi amount âm, hoặc khi kênh chưa đăng ký (thông báo phải chứa tên kênh); ngược lại ủy quyền cho chính sách của kênh.

Yêu cầu thiết kế: {{FeeCalculator}} không được chứa if-else theo tên kênh. Test sẽ đăng ký thêm kênh BNPL bằng một lambda, và code của bạn phải chạy được mà không sửa gì. Có 10 test case.`,
      starter: `interface FeePolicy {
    // amount và phí đều tính bằng đồng (VND), amount >= 0
    long feeFor(long amount);
}

// Phần trăm theo basis point (150 = 1,5%), làm tròn nửa lên tới đồng, không thấp hơn minFee
class PercentFee implements FeePolicy {
    private final long basisPoints;
    private final long minFee;

    PercentFee(long basisPoints, long minFee) {
        this.basisPoints = basisPoints;
        this.minFee = minFee;
    }

    public long feeFor(long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}

// Phí cố định, không phụ thuộc số tiền
class FlatFee implements FeePolicy {
    private final long fee;

    FlatFee(long fee) { this.fee = fee; }

    public long feeFor(long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}

// Miễn phí khi amount < threshold, từ threshold trở lên thu fee
class FreeBelowFee implements FeePolicy {
    private final long threshold;
    private final long fee;

    FreeBelowFee(long threshold, long fee) {
        this.threshold = threshold;
        this.fee = fee;
    }

    public long feeFor(long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}

// Context: chỉ tra registry rồi ủy quyền, không biết công thức của kênh nào
class FeeCalculator {
    private final Map<String, FeePolicy> policies = new HashMap<>();

    void register(String channel, FeePolicy policy) {
        throw new UnsupportedOperationException("TODO");
    }

    long feeFor(String channel, long amount) {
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
    static <T extends Throwable> T expect(Class<T> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return type.cast(t);
            throw new AssertionError("expected " + type.getSimpleName() + " got " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing was thrown");
    }
    static FeeCalculator standard() {
        FeeCalculator c = new FeeCalculator();
        c.register("CARD", new PercentFee(150, 2_000));
        c.register("WALLET", new FlatFee(1_100));
        c.register("BANK_TRANSFER", new FreeBelowFee(500_000, 3_300));
        return c;
    }
    public static void main(String[] args) {
        check("percent fee 1.5% of 1,000,000 is 15,000", () -> eq(15_000L, new PercentFee(150, 2_000).feeFor(1_000_000)));
        check("percent fee never goes below min fee", () -> eq(2_000L, new PercentFee(150, 2_000).feeFor(100_000)));
        check("percent fee rounds half up to the dong, in exact integer math", () -> {
            eq(5_000L, new PercentFee(150, 2_000).feeFor(333_333));
            eq(127L, new PercentFee(110, 0).feeFor(11_500));   // 126,5 đ: double 11_500 * 0.011 cho 126.49999999999999
        });
        check("flat fee ignores the amount", () -> {
            FeePolicy p = new FlatFee(1_100);
            eq(1_100L, p.feeFor(50_000));
            eq(1_100L, p.feeFor(5_000_000));
        });
        check("free below threshold, charged from threshold", () -> {
            FeePolicy p = new FreeBelowFee(500_000, 3_300);
            eq(0L, p.feeFor(499_999));
            eq(3_300L, p.feeFor(500_000));
        });
        check("calculator delegates to the registered policy", () -> {
            FeeCalculator c = standard();
            eq(3_000L, c.feeFor("CARD", 200_000));
            eq(1_100L, c.feeFor("WALLET", 200_000));
            eq(0L, c.feeFor("BANK_TRANSFER", 200_000));
            eq(3_300L, c.feeFor("BANK_TRANSFER", 2_000_000));
        });
        check("new policy plugs in without touching the calculator", () -> {
            FeeCalculator c = standard();
            c.register("BNPL", amount -> amount * 3 / 100);   // lambda: FeePolicy là functional interface
            eq(30_000L, c.feeFor("BNPL", 1_000_000));
            eq(15_000L, c.feeFor("CARD", 1_000_000));
        });
        check("unknown channel fails loudly instead of charging 0", () -> {
            IllegalArgumentException e = expect(IllegalArgumentException.class, () -> standard().feeFor("CRYPTO", 100_000));
            if (e.getMessage() == null || !e.getMessage().contains("CRYPTO")) throw new AssertionError("message should name the channel: " + e.getMessage());
        });
        check("duplicate channel is rejected and the first policy stays", () -> {
            FeeCalculator c = standard();
            expect(IllegalStateException.class, () -> c.register("CARD", new FlatFee(0)));
            eq(15_000L, c.feeFor("CARD", 1_000_000));
        });
        check("negative amount is rejected by the calculator", () ->
            expect(IllegalArgumentException.class, () -> standard().feeFor("WALLET", -1)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface FeePolicy {
    // amount và phí đều tính bằng đồng (VND), amount >= 0
    long feeFor(long amount);
}

// Phần trăm theo basis point (150 = 1,5%), làm tròn nửa lên tới đồng, không thấp hơn minFee
class PercentFee implements FeePolicy {
    private final long basisPoints;
    private final long minFee;

    PercentFee(long basisPoints, long minFee) {
        this.basisPoints = basisPoints;
        this.minFee = minFee;
    }

    public long feeFor(long amount) {
        // + 5_000 trước khi chia 10_000 = làm tròn nửa lên, toàn bộ bằng số nguyên
        long fee = (amount * basisPoints + 5_000) / 10_000;
        return Math.max(fee, minFee);
    }
}

// Phí cố định, không phụ thuộc số tiền
class FlatFee implements FeePolicy {
    private final long fee;

    FlatFee(long fee) { this.fee = fee; }

    public long feeFor(long amount) {
        return fee;
    }
}

// Miễn phí khi amount < threshold, từ threshold trở lên thu fee
class FreeBelowFee implements FeePolicy {
    private final long threshold;
    private final long fee;

    FreeBelowFee(long threshold, long fee) {
        this.threshold = threshold;
        this.fee = fee;
    }

    public long feeFor(long amount) {
        return amount < threshold ? 0 : fee;
    }
}

// Context: chỉ tra registry rồi ủy quyền, không biết công thức của kênh nào
class FeeCalculator {
    private final Map<String, FeePolicy> policies = new HashMap<>();

    void register(String channel, FeePolicy policy) {
        Objects.requireNonNull(channel, "channel");
        Objects.requireNonNull(policy, "policy");
        // putIfAbsent trả về giá trị cũ nếu key đã có: không ghi đè âm thầm
        if (policies.putIfAbsent(channel, policy) != null) {
            throw new IllegalStateException("Duplicate fee policy for channel " + channel);
        }
    }

    long feeFor(String channel, long amount) {
        if (amount < 0) {
            throw new IllegalArgumentException("amount must be >= 0, got " + amount);
        }
        FeePolicy policy = policies.get(channel);
        if (policy == null) {
            // Không có default "phí 0": kênh lạ phải lỗi to, không được miễn phí âm thầm
            throw new IllegalArgumentException("No fee policy for channel " + channel);
        }
        return policy.feeFor(amount);
    }
}`,
      hints: [
        'Làm tròn nửa lên bằng số nguyên: cộng thêm một nửa mẫu số trước khi chia, tức {{(amount * basisPoints + 5_000) / 10_000}}, rồi lấy {{Math.max}} với {{minFee}}.',
        '{{Map.putIfAbsent}} trả về giá trị cũ (khác null) nếu key đã tồn tại và không ghi đè: dùng nó để phát hiện đăng ký trùng.',
        'Kiểm tra amount âm ở Context một lần, đừng lặp lại trong từng strategy; kênh lạ thì {{get}} trả null, khi đó ném lỗi thay vì trả 0.',
      ],
      explain: `**Lời giải:** mỗi Concrete Strategy chỉ chứa đúng công thức của mình. {{PercentFee}} tính {{(amount * basisPoints + 5_000) / 10_000}}: cộng 5.000 (một nửa của 10.000) trước khi chia nguyên là cách làm tròn nửa lên mà không cần double, sau đó {{Math.max(fee, minFee)}} áp mức tối thiểu. {{FlatFee}} trả hằng số, {{FreeBelowFee}} so sánh với ngưỡng (đúng ngưỡng 500.000 đ là bắt đầu thu phí).

{{FeeCalculator}} giữ một {{HashMap<String, FeePolicy>}}. {{register}} dùng {{putIfAbsent}}: kết quả khác null nghĩa là kênh đã có chính sách, ném {{IllegalStateException}} và map không đổi. {{feeFor}} kiểm tra amount âm, tra map, kênh lạ thì ném {{IllegalArgumentException}} có tên kênh, còn lại ủy quyền. Vì Context chỉ biết interface, test đăng ký lambda {{amount -> amount * 3 / 100}} cho BNPL mà không cần sửa dòng nào: đó chính là Open/Closed.

### Lỗi hay gặp
- **Chia nguyên cắt phần lẻ**: {{amount * basisPoints / 10_000}} cho 4.999 đ thay vì 5.000 đ với 333.333 đ.
- **Nhân với tỉ lệ double rồi {{Math.round}}**: 0,011 không biểu diễn chính xác trong nhị phân, nên {{11_500 * (110 / 10_000.0)}} cho 126.49999999999999 và {{Math.round}} ra 126 thay vì 127. Lệch 1 đồng là đủ để đối soát báo chênh; test thứ ba bắt đúng trường hợp này. Giữ toàn bộ phép tính bằng số nguyên.
- **{{map.put}} khi đăng ký**: kênh trùng ghi đè chính sách cũ âm thầm, test "duplicate channel" bắt được lỗi này.
- **{{getOrDefault(channel, a -> 0L)}}**: kênh lạ thành miễn phí, đúng sự cố mất tiền mô tả trong bài.
- **Kiểm tra amount âm trong từng strategy**: lặp code, và lambda BNPL đăng ký từ bên ngoài không có kiểm tra đó. Bất biến chung của mọi chính sách thuộc về Context.
- **Thêm if theo tên kênh vào FeeCalculator** "cho nhanh": phá đúng mục tiêu của bài.

Về tràn số: với basisPoints không quá 10.000, phép nhân {{amount * basisPoints}} bằng long an toàn tới khoảng 9 × 10^14 đồng; số tiền lớn hơn thì dùng {{Math.multiplyExact}} để ném lỗi khi tràn, hoặc {{BigDecimal}}.`,
    },
  ],
  check: [
    {
      q: 'Hàm tính phí có 9 nhánh if-else theo kênh thanh toán, mỗi quý thêm 1–2 kênh. Sau khi refactor theo Strategy cộng registry, phần nào KHÔNG còn phải sửa khi thêm kênh mới?',
      options: [
        'Context {{FeeCalculator}}: nó chỉ tra registry và ủy quyền cho interface {{FeePolicy}}',
        'Interface {{FeePolicy}}: phải thêm một method mới cho mỗi kênh',
        'Mọi Concrete Strategy cũ: phải sửa và biên dịch lại vì chúng tham chiếu lẫn nhau',
        'Không phần nào: Strategy chỉ đổi tên các nhánh if-else',
      ],
      answer: 0,
      explain: 'Đúng là Context: nó phụ thuộc interface, nên kênh mới chỉ cần một class (hoặc lambda) mới và một dòng đăng ký. Interface không đổi theo số kênh; nếu phải thêm method cho mỗi kênh thì thiết kế đã sai. Các Concrete Strategy độc lập, không tham chiếu lẫn nhau (biết và chuyển sang class kế tiếp là đặc điểm của State, không phải Strategy). Và Strategy không chỉ đổi tên nhánh: nó chuyển việc chọn nhánh từ if-else sang dữ liệu (registry), nên code cũ đóng với sửa đổi.',
    },
    {
      q: 'Trong Spring, bạn tiêm {{Map<String, FeePolicy>}} để chọn chính sách theo kênh, rồi tra bằng mã kênh. Rủi ro chính của cách này là gì?',
      options: [
        'Spring không hỗ trợ tiêm Map, ứng dụng sẽ không khởi động',
        'Tra Map chậm dần thành O(n) khi có nhiều bean',
        'Key của Map là tên bean sinh từ tên class; đổi tên class khi refactor thì key đổi theo và lỗi chỉ lộ ra khi có giao dịch thật',
        'Bean trong Map luôn có scope prototype nên mỗi lần tra lại tạo object mới',
      ],
      answer: 2,
      explain: 'Spring có tiêm Map với key là tên bean, nên phương án đầu sai. HashMap tra O(1) trung bình, số bean chính sách nhỏ, không có vấn đề hiệu năng. Scope của bean do khai báo của bean quyết định (mặc định singleton), không phụ thuộc việc tiêm vào Map. Rủi ro thật là key gắn với tên bean: cách an toàn là để strategy tự khai báo key nghiệp vụ qua một method như {{channel()}} và dựng Map bằng {{Collectors.toMap}}, trùng key thì fail fast lúc khởi động.',
    },
    {
      q: 'Trường hợp nào áp dụng Strategy là over-engineering?',
      options: [
        'Mỗi quý thêm kênh thanh toán mới, mỗi kênh gọi API đối tác khác nhau',
        'Biểu phí phải đổi được mà không deploy, tham số đọc từ DB',
        'Cần test từng công thức phí độc lập, không phải đi qua cả hàm lớn',
        'Chỉ có phí nội địa và phí quốc tế, hai nhánh ổn định nhiều năm, mỗi nhánh một dòng',
      ],
      answer: 3,
      explain: 'Hai nhánh ổn định, mỗi nhánh một dòng: một if-else hoặc enum dễ đọc hơn interface cộng nhiều class, nên Strategy ở đây là thừa. Ba trường hợp còn lại đều là lý do chính đáng: thêm loại thường xuyên với dependency riêng, cần đổi hành vi bằng cấu hình, và cần test độc lập từng công thức.',
    },
  ],
  related: ['patterns-004', 'patterns-020', 'patterns-008', 'patterns-003'],
  tags: ['strategy', 'open-closed', 'fee-calculation', 'registry', 'spring-di'],
  refs: [
    { type: 'video', title: 'The Strategy Pattern Explained and Implemented in Java | Behavioral Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=Nrwj3gZiuJU', note: 'thay if-else bằng interface và các Concrete Strategy, ví dụ Java' },
    { type: 'doc', title: 'Strategy Pattern', url: 'https://refactoring.guru/design-patterns/strategy', note: 'cấu trúc GoF, so sánh với State và Template Method' },
  ],
},
{
  id: 'lesson-patterns-017',
  track: 'patterns',
  order: 17,
  title: 'Observer: subject phát sự kiện cho nhiều listener — thứ tự gọi, cô lập lỗi, gỡ đăng ký, và liên hệ Spring event với message broker',
  level: 'senior',
  minutes: 35,
  goals: [
    'Cài đặt được một event bus trong bộ nhớ: subscribe trả về handle hủy đăng ký, publish gọi listener theo thứ tự đăng ký',
    'Cô lập lỗi để một listener ném exception không chặn các listener còn lại, đồng thời gom lỗi để log và đo',
    'Xử lý an toàn việc listener tự hủy hoặc đăng ký thêm trong lúc đang publish, và phòng listener leak',
    'So sánh Observer tự viết với Spring ApplicationEventPublisher/@EventListener và pub/sub qua message broker về độ tin cậy, thứ tự và coupling',
  ],
  body: `**Tóm tắt:** Observer cho phép một object (**subject**, còn gọi publisher) thông báo cho nhiều object khác (**observer**, còn gọi listener hoặc subscriber) khi có sự kiện, mà không cần biết chúng là ai hay làm gì. Listener tự đăng ký (subscribe) và tự gỡ (unsubscribe); subject chỉ giữ danh sách và gọi lần lượt. Cơ chế chỉ vài dòng code; phần khó nằm ở bốn câu hỏi production: gọi theo thứ tự nào, một listener lỗi thì sao, danh sách bị sửa giữa lúc đang phát thì sao, và ai gỡ listener khi nó hết đời.

Ví dụ đời thường: bấm "đăng ký" một bản tin. Toà soạn không cần biết bạn là ai; có bài mới thì gửi cho mọi người trong danh sách. Bạn hủy đăng ký thì thôi nhận. Gửi cho một người bị lỗi (hộp thư đầy) thì toà soạn vẫn gửi tiếp cho người kế tiếp.

Thuật ngữ dùng trong bài:
- **Subject / publisher**: nơi phát sự kiện, ví dụ {{EventBus}} hoặc {{OrderService}}.
- **Observer / listener / subscriber**: nơi nhận, hiện thực interface {{Listener}} với method {{onEvent(event)}}.
- **Event**: dữ liệu mô tả "điều đã xảy ra", nên đặt tên ở thì quá khứ: {{OrderPlaced}}, {{PaymentFailed}}.

### Vấn đề: OrderService gọi trực tiếp mọi bên quan tâm

~~~java
class OrderService {
    void placeOrder(Order o) {
        repository.save(o);
        emailService.sendConfirmation(o);   // thêm bên quan tâm = sửa OrderService
        loyaltyService.addPoints(o);        // loyalty sập thì đặt hàng thất bại theo
        analytics.track("order_placed", o); // OrderService phụ thuộc ngày càng nhiều module
    }
}
~~~

Mỗi đội (email, loyalty, analytics) muốn biết "đơn đã đặt" đều phải sửa OrderService. Lớp này phụ thuộc ngày càng nhiều module, test phải mock tất cả, và lỗi của việc phụ (cộng điểm) làm hỏng việc chính (đặt hàng). Observer đảo chiều phụ thuộc: OrderService chỉ phát {{OrderPlaced}}, ai quan tâm thì tự đăng ký.

### Cấu trúc: subject giữ danh sách, publish duyệt và gọi từng listener

~~~flow
title: Observer — sự kiện OrderPlaced
dir: TB
order[OrderService] -> bus[EventBus: subject]: publish(OrderPlaced)
bus -> mail[EmailListener]: onEvent
bus -> loyalty[LoyaltyListener]: onEvent
bus -> audit[AuditListener]: onEvent
mail --> queue[(Hàng đợi email)]: xếp thư
~~~

~~~java
interface Listener<E> { void onEvent(E event); }

class EventBus<E> {
    // CopyOnWriteArrayList: vòng for duyệt trên snapshot, sửa danh sách giữa chừng không gây lỗi
    private final List<Listener<E>> listeners = new CopyOnWriteArrayList<>();

    Runnable subscribe(Listener<E> l) {
        listeners.add(l);
        return () -> listeners.remove(l);   // trả về "vé hủy" cho người đăng ký giữ
    }

    void publish(E event) {
        for (Listener<E> l : listeners) {
            l.onEvent(event);               // chạy đồng bộ, trên chính thread gọi publish
        }
    }
}
~~~

Đây là phiên bản tối thiểu, còn ba lỗ hổng mà bài tập sẽ vá: lỗi của một listener làm dừng cả vòng lặp; {{remove(l)}} xoá theo equals nên khi cùng một listener được đăng ký hai lần, gọi "vé hủy" hai lần sẽ gỡ nhầm cả bản kia; và {{subscribe(null)}} chỉ nổ lúc publish, cách rất xa chỗ gây lỗi.

Lưu ý: {{java.util.Observer}} và {{java.util.Observable}} đã deprecated từ Java 9, không dùng cho code mới. Tự viết interface như trên, hoặc dùng {{PropertyChangeSupport}} nếu chỉ cần theo dõi thay đổi thuộc tính.

### Bẫy 1: một listener lỗi làm hỏng cả chuỗi

Vòng for ở trên không có try/catch: listener thứ hai ném exception thì listener thứ ba **không bao giờ được gọi**, và exception bay ngược về {{placeOrder}}, có thể làm rollback cả đơn hàng chỉ vì dịch vụ cộng điểm đang bảo trì.

~~~seq
title: Publish OrderPlaced, listener thứ hai lỗi
actors: OrderService | EventBus | Email | Loyalty | Audit
OrderService -> EventBus: publish(OrderPlaced #1001)
EventBus -> Email: onEvent
Email --> EventBus: ok
EventBus -> Loyalty: onEvent
Loyalty --> EventBus: RuntimeException
EventBus -> EventBus: ghi lỗi, gọi listener kế tiếp
EventBus -> Audit: onEvent
Audit --> EventBus: ok
EventBus --> OrderService: trả về 1 lỗi đã gom
~~~

Cách xử lý: bọc **từng** lời gọi trong try/catch {{RuntimeException}}, gom lỗi lại, log kèm tên listener và tăng metric. Nhưng hãy nghĩ về **chính sách** trước: listener kiểu thông báo, cache, thống kê thì nên cô lập lỗi; còn bước kiểu "chặn đơn nếu nghi gian lận" mà lỗi phải dừng luồng thì không nên là listener, hãy gọi trực tiếp.

Trong Spring: {{SimpleApplicationEventMulticaster}} mặc định không có {{ErrorHandler}}, nên exception từ một {{@EventListener}} đồng bộ ném thẳng về chỗ gọi {{publishEvent}} và các listener sau trong lần phát đó không chạy. Muốn cô lập thì khai báo bean tên {{applicationEventMulticaster}} có cấu hình ErrorHandler, hoặc tự try/catch trong listener.

### Bẫy 2: thứ tự gọi

Danh sách kiểu List giữ thứ tự đăng ký, nên listener đăng ký trước được gọi trước. Nhưng thứ tự đăng ký thường phụ thuộc thứ tự khởi tạo bean hay thứ tự nạp module, và một thay đổi vô hại ở chỗ khác có thể đảo nó. Quy tắc: **listener không được phụ thuộc vào nhau**. Nếu bước B thật sự cần kết quả của bước A thì đó là một pipeline có thứ tự (Chain of Responsibility hoặc gọi tuần tự), không phải hai listener ngang hàng. Spring cho phép đặt {{@Order}} trên method {{@EventListener}} khi cần, nhưng hãy coi đó là ngoại lệ có ghi chú, không phải công cụ điều phối nghiệp vụ.

### Bẫy 3: sửa danh sách khi đang publish (re-entrancy)

Ba tình huống rất đời thường:
- Listener "chỉ nghe một lần" tự hủy đăng ký ngay trong {{onEvent}}.
- Listener đăng ký thêm listener khác khi nhận sự kiện (ví dụ mở một phiên theo dõi).
- Listener phát tiếp một sự kiện khác trên cùng bus (publish lồng nhau).

Với {{ArrayList}} và vòng for-each, hai tình huống đầu ném {{ConcurrentModificationException}}: iterator thấy danh sách đã bị sửa (bộ đếm modCount đổi) ở lần {{next()}} kế tiếp. Tệ hơn, lỗi này **không ổn định**: nếu listener tự gỡ đúng lúc nó đứng áp chót trong danh sách, {{hasNext()}} trả false, vòng lặp kết thúc sớm mà không ném gì, và listener cuối bị bỏ qua âm thầm.

Giải pháp là duyệt trên **snapshot**: sao chép danh sách trước khi duyệt ({{new ArrayList<>(listeners)}}; nếu nhiều thread cùng dùng bus thì bước sao chép và mọi lần sửa phải cùng một lock), hoặc dùng {{CopyOnWriteArrayList}} (mỗi lần sửa tạo mảng mới, iterator đang chạy giữ mảng cũ). Ngữ nghĩa cần chốt rõ: listener thêm vào giữa lúc publish chỉ nhận từ sự kiện **sau**; listener bị gỡ giữa chừng vẫn có thể nhận nốt sự kiện hiện tại. CopyOnWriteArrayList hợp với danh sách đọc nhiều, sửa ít, đúng đặc điểm của listener; nếu đăng ký và hủy liên tục hàng nghìn lần mỗi giây thì chi phí copy mảng trở nên đáng kể.

Publish lồng nhau có vấn đề riêng: sự kiện thứ hai được xử lý **trước khi** các listener còn lại nhận sự kiện thứ nhất (đệ quy theo chiều sâu), nên thứ tự quan sát bị xáo trộn, và hai listener phát qua lại có thể đệ quy tới StackOverflowError. Nhiều event bus giải quyết bằng hàng đợi: sự kiện phát từ bên trong listener được xếp vào cuối hàng và chỉ xử lý sau khi sự kiện hiện tại đã phát xong.

### Bẫy 4: listener leak

Subject thường sống lâu (bus singleton, bean Spring), còn listener thường sống ngắn (một phiên WebSocket, một màn hình, một request). Subject giữ **tham chiếu mạnh** tới listener, và qua listener giữ luôn mọi thứ nó tham chiếu: lambda giữ các biến nó bắt (ví dụ {{session}}) và cả {{this}} nếu thân lambda dùng field hay method của object bao quanh; anonymous inner class (không static) thì luôn giữ object bao quanh. Quên hủy đăng ký thì GC không bao giờ thu hồi được: heap tăng dần, publish chậm dần vì phải gọi cả nghìn listener đã chết, và listener chết còn cố ghi vào kết nối đã đóng.

~~~java
Runnable cancel = bus.subscribe(event -> session.send(event));
try {
    handleSession(session);
} finally {
    cancel.run();            // luôn gỡ, kể cả khi handleSession ném exception
}
~~~

Biến thể gọn hơn: cho {{subscribe}} trả về một {{AutoCloseable}} để dùng try-with-resources. Còn {{WeakReference}} tới listener? Nghe hấp dẫn nhưng có bẫy ngược: một lambda chỉ được bus giữ qua weak reference có thể bị GC thu hồi bất cứ lúc nào, và listener âm thầm ngừng nhận sự kiện. Gỡ đăng ký tường minh vẫn là cách đáng tin nhất, kèm một metric "số listener đang đăng ký" để phát hiện leak sớm.

Ví dụ đời thực (công ty hư cấu): dashboard giá của sàn **TradeLua** đẩy giá qua WebSocket. Mỗi kết nối đăng ký một listener vào {{PriceBus}} nhưng chỉ gỡ khi người dùng bấm "Thoát", không gỡ khi mất mạng. Sau 3 ngày, bus giữ khoảng 41.000 listener trong khi chỉ có 2.300 kết nối thật; thời gian mỗi lần publish tăng từ 2 ms lên 180 ms, và old gen tăng đều mỗi ngày dù Full GC vẫn chạy. Heap dump cho thấy {{CopyOnWriteArrayList}} của bus giữ hàng chục nghìn lambda, mỗi lambda giữ một session đã đóng. Sửa: gỡ listener trong callback đóng kết nối (với mọi lý do đóng) và thêm gauge số listener. Sau deploy, số listener bám sát số kết nối và publish quay về khoảng 2 ms.

### Bẫy 5: listener chạy trên thread của ai?

Listener đồng bộ chạy trên thread của publisher: listener gửi email mất 2 giây thì {{placeOrder}} chậm thêm 2 giây. Đẩy listener sang executor (trong Spring là {{@Async}} kèm {{@EnableAsync}}) giúp publisher trả về nhanh, nhưng mất ba thứ: transaction và ThreadLocal của thread gọi, thứ tự giữa các sự kiện, và exception không còn quay về publisher (phải tự log và xử lý).

### Observer tự viết, Spring event hay message broker?

| Tiêu chí | Observer tự viết | Spring ApplicationEventPublisher + @EventListener | Pub/sub qua message broker |
|---|---|---|---|
| Phạm vi | Trong một tiến trình, thường một module | Trong một ApplicationContext (một tiến trình) | Giữa nhiều service, nhiều máy |
| Mặc định | Đồng bộ, trên thread gọi | Đồng bộ, trên thread gọi publishEvent; thêm @Async để chạy nền | Bất đồng bộ, consumer nhận sau |
| Listener lỗi | Tùy cách bạn cài đặt | Mặc định ném về publisher, listener sau không chạy | Consumer retry hoặc đưa vào DLQ, producer không bị ảnh hưởng |
| Sống sót khi tiến trình chết | Không | Không, sự kiện chỉ nằm trong RAM | Có, message lưu bền trên broker |
| Thứ tự | Thứ tự đăng ký | @Order trên listener | Thường chỉ trong một partition, hoặc một queue có một consumer |
| Gắn với transaction DB | Không | @TransactionalEventListener, phase mặc định AFTER_COMMIT | Cần transactional outbox để không lệch với DB |
| Coupling | Biết interface Listener của subject | Chỉ biết kiểu event | Chỉ biết topic và schema message |

Nguyên tắc chọn:
- Cập nhật nội bộ, chấp nhận mất khi tiến trình chết (cache, metric, giao diện): Observer hoặc Spring event là đủ và rẻ.
- Việc phụ sau khi DB commit trong cùng service (gửi email xác nhận): {{@TransactionalEventListener}} với phase AFTER_COMMIT. Nhớ rằng nếu tiến trình chết ngay sau commit thì email mất, và nếu không có transaction đang chạy thì listener này mặc định không được gọi (trừ khi bật {{fallbackExecution}}).
- Việc **bắt buộc phải xảy ra**, hoặc service khác cần biết: ghi outbox trong cùng transaction rồi đẩy lên broker; consumer phải idempotent vì broker thường giao **ít nhất một lần** (at-least-once).

### Khi nào KHÔNG dùng Observer

- Các bước phải cùng thành công hoặc cùng thất bại (trừ tiền và ghi sổ cái): gọi trực tiếp trong cùng transaction; đi qua event làm luồng khó lần theo và khó rollback.
- Chỉ có đúng một bên nghe và không có lý do để có bên thứ hai: gọi method trực tiếp rõ ràng hơn.
- Cần kết quả trả về từ người nghe: đó là request/response, không phải thông báo.
- Đừng biến mọi lời gọi thành event: luồng đi qua event khó lần theo bằng "Find usages", debug sự cố mất nhiều thời gian hơn.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 90 giây): "Observer cho subject phát sự kiện mà không phụ thuộc người nghe: listener tự đăng ký và nhận lại một handle để hủy, subject chỉ duyệt danh sách và gọi. Khi cài đặt tôi chốt bốn điểm. Một, cô lập lỗi: try/catch từng listener, gom lỗi và log, để dịch vụ cộng điểm sập không làm hỏng đặt hàng. Hai, duyệt trên snapshot hoặc CopyOnWriteArrayList để listener tự hủy hay đăng ký thêm giữa chừng không gây ConcurrentModificationException. Ba, listener không được phụ thuộc thứ tự của nhau; cần thứ tự thì đó là pipeline. Bốn, luôn gỡ đăng ký trong finally và theo dõi số listener để không leak. Trong Spring tôi dùng ApplicationEventPublisher với @EventListener cho việc nội bộ và @TransactionalEventListener AFTER_COMMIT cho việc sau commit, nhưng nhớ rằng mặc định nó đồng bộ và lỗi ném ngược về publisher. Còn việc bắt buộc phải xảy ra hoặc service khác cần biết thì tôi dùng outbox cộng message broker, vì event trong bộ nhớ mất khi tiến trình chết."

Interviewer hay hỏi tiếp:
- Publish event bên trong transaction rồi transaction rollback thì {{@EventListener}} thường có chạy không? Có: nó chạy ngay lúc publish, trước khi biết commit hay rollback; muốn chạy sau commit thì dùng {{@TransactionalEventListener}}.
- Listener {{@Async}} kiểu void ném exception thì đi đâu? Không về publisher; Spring chuyển cho {{AsyncUncaughtExceptionHandler}}, bản mặc định chỉ ghi log.
- Phát hiện listener leak trên production thế nào? Gauge số listener so với số phiên thật, và heap dump xem ai đang giữ tham chiếu.

> Senior tip: đặt gauge "số listener đang đăng ký" và histogram "thời gian một lần publish" ngay từ ngày đầu. Listener leak và listener chậm là hai sự cố Observer hay gặp nhất trên production, và cả hai đều hiện rõ trên hai biểu đồ này trước khi người dùng kịp phàn nàn.`,
  exercises: [
    {
      title: 'Viết EventBus có subscribe/unsubscribe an toàn, cô lập lỗi và không leak listener',
      prompt: `Viết {{EventBus}} trong bộ nhớ cho sự kiện dạng chuỗi (ví dụ "OrderPlaced#1001"). Interface {{Listener}} có method {{onEvent(String event)}}.

Yêu cầu:
- {{subscribe(listener)}}: thêm listener và trả về một {{Runnable}} để hủy đăng ký. Listener null phải bị từ chối **ngay** bằng {{NullPointerException}}. Cùng một listener đăng ký hai lần là **hai bản đăng ký** độc lập (được gọi hai lần mỗi sự kiện). Runnable hủy chỉ gỡ đúng bản đăng ký của nó; gọi nhiều lần vẫn an toàn và không gỡ nhầm bản khác.
- {{publish(event)}}: gọi mọi listener đang đăng ký đúng **thứ tự đăng ký**, mỗi listener đúng một lần. Danh sách listener được **chốt lúc bắt đầu publish**: listener đăng ký thêm trong lúc publish chỉ nhận từ sự kiện sau; listener tự hủy trong {{onEvent}} không được gây {{ConcurrentModificationException}}. Listener ném {{RuntimeException}} không được chặn các listener sau; publish trả về danh sách các exception đã bắt theo thứ tự xảy ra (danh sách rỗng nếu không có lỗi).
- {{listenerCount()}}: số bản đăng ký còn hiệu lực.

Có 9 test case, trong đó có một vòng 1.000 request đăng ký listener tạm rồi hủy trong finally để kiểm tra không leak. Test này dùng reflection đếm phần tử trong các field Collection, Map và mảng của {{EventBus}}, nên hủy đăng ký phải **gỡ hẳn** bản đăng ký khỏi bus, không chỉ đánh dấu "inactive" rồi bỏ qua lúc publish.`,
      starter: `interface Listener {
    void onEvent(String event);
}

class EventBus {
    // Gợi ý: mỗi lần subscribe nên có một "bản đăng ký" riêng để hủy đúng bản đó

    // Đăng ký listener (null bị từ chối ngay). Trả về hàm hủy đăng ký: gọi nhiều lần vẫn an toàn
    // và chỉ gỡ đúng lần đăng ký này.
    Runnable subscribe(Listener listener) {
        throw new UnsupportedOperationException("TODO");
    }

    // Gọi mọi listener đang đăng ký, đúng thứ tự đăng ký. Danh sách được chốt lúc bắt đầu publish.
    // Listener ném RuntimeException không chặn các listener sau; trả về danh sách lỗi theo thứ tự.
    List<RuntimeException> publish(String event) {
        throw new UnsupportedOperationException("TODO");
    }

    // Số lần đăng ký còn hiệu lực
    int listenerCount() {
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
    // Số phần tử bus thật sự giữ: cộng size của các field Collection/Map và số ô khác null của field mảng
    static int retained(Object bus) {
        int n = 0;
        for (java.lang.reflect.Field f : bus.getClass().getDeclaredFields()) {
            if (java.lang.reflect.Modifier.isStatic(f.getModifiers())) continue;
            try {
                f.setAccessible(true);
                Object v = f.get(bus);
                if (v instanceof Collection<?> c) n += c.size();
                else if (v instanceof Map<?, ?> m) n += m.size();
                else if (v instanceof Object[] arr) for (Object o : arr) if (o != null) n++;
            } catch (IllegalAccessException e) {
                throw new AssertionError(e);
            }
        }
        return n;
    }
    public static void main(String[] args) {
        check("listeners are called in registration order", () -> {
            EventBus bus = new EventBus();
            List<String> calls = new ArrayList<>();
            bus.subscribe(e -> calls.add("A"));
            bus.subscribe(e -> calls.add("B"));
            bus.subscribe(e -> calls.add("C"));
            eq(List.of(), bus.publish("OrderPlaced#1001"));
            eq(List.of("A", "B", "C"), calls);
        });
        check("every event reaches a listener exactly once", () -> {
            EventBus bus = new EventBus();
            List<String> seen = new ArrayList<>();
            bus.subscribe(seen::add);
            bus.publish("e1");
            bus.publish("e2");
            bus.publish("e3");
            eq(List.of("e1", "e2", "e3"), seen);
        });
        check("unsubscribed listener is no longer called", () -> {
            EventBus bus = new EventBus();
            AtomicInteger a = new AtomicInteger(), b = new AtomicInteger();
            Runnable cancelA = bus.subscribe(e -> a.incrementAndGet());
            bus.subscribe(e -> b.incrementAndGet());
            bus.publish("e1");
            cancelA.run();
            eq(1, bus.listenerCount());
            bus.publish("e2");
            eq(1, a.get());
            eq(2, b.get());
        });
        check("failing listeners do not stop the others, errors kept in order", () -> {
            EventBus bus = new EventBus();
            List<String> calls = new ArrayList<>();
            bus.subscribe(e -> calls.add("email"));
            bus.subscribe(e -> { throw new IllegalStateException("loyalty down"); });
            bus.subscribe(e -> calls.add("audit"));
            bus.subscribe(e -> { throw new IllegalArgumentException("sms down"); });
            List<RuntimeException> errors = bus.publish("OrderPlaced#1001");
            eq(List.of("email", "audit"), calls);
            eq(2, errors.size());
            eq("loyalty down", errors.get(0).getMessage());
            eq("sms down", errors.get(1).getMessage());
        });
        check("cancel is idempotent and removes only its own registration", () -> {
            EventBus bus = new EventBus();
            AtomicInteger n = new AtomicInteger();
            Listener same = e -> n.incrementAndGet();
            Runnable first = bus.subscribe(same);
            bus.subscribe(same);                 // cùng listener đăng ký hai lần = hai bản đăng ký
            eq(2, bus.listenerCount());
            first.run();
            first.run();                         // hủy lần hai không được gỡ bản đăng ký còn lại
            eq(1, bus.listenerCount());
            bus.publish("e1");
            eq(1, n.get());
        });
        check("listener may unsubscribe itself while publishing", () -> {
            EventBus bus = new EventBus();
            AtomicInteger once = new AtomicInteger(), other = new AtomicInteger();
            Runnable[] handle = new Runnable[1];
            handle[0] = bus.subscribe(e -> { once.incrementAndGet(); handle[0].run(); });
            bus.subscribe(e -> other.incrementAndGet());
            bus.subscribe(e -> other.incrementAndGet());
            eq(List.of(), bus.publish("e1"));
            eq(List.of(), bus.publish("e2"));
            eq(1, once.get());
            eq(4, other.get());
            eq(2, bus.listenerCount());
        });
        check("listener added during publish starts from the next event", () -> {
            EventBus bus = new EventBus();
            List<String> late = new ArrayList<>();
            AtomicInteger added = new AtomicInteger();
            bus.subscribe(e -> { if (added.getAndIncrement() == 0) bus.subscribe(x -> late.add(x)); });
            bus.subscribe(e -> { });
            eq(List.of(), bus.publish("e1"));
            eq(List.of(), late);
            bus.publish("e2");
            eq(List.of("e2"), late);
        });
        check("short-lived subscriptions released in finally do not leak", () -> {
            EventBus bus = new EventBus();
            bus.subscribe(e -> { });             // listener sống suốt đời ứng dụng
            int base = retained(bus);
            AtomicInteger handled = new AtomicInteger();
            for (int i = 0; i < 1000; i++) {
                Runnable cancel = bus.subscribe(e -> handled.incrementAndGet());
                try {
                    bus.publish("request-" + i);
                } finally {
                    cancel.run();
                }
            }
            eq(1, bus.listenerCount());
            eq(1000, handled.get());
            int extra = retained(bus) - base;    // chỉ đánh dấu "inactive" mà không gỡ thì extra = 1000
            if (extra > 100) throw new AssertionError("bus still holds " + extra + " cancelled registrations");
        });
        check("null listener is rejected at subscribe time", () -> {
            EventBus bus = new EventBus();
            try {
                bus.subscribe(null);
            } catch (NullPointerException expected) {
                eq(0, bus.listenerCount());
                return;
            }
            throw new AssertionError("expected NullPointerException");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface Listener {
    void onEvent(String event);
}

class EventBus {
    // Bọc mỗi lần đăng ký trong một object riêng: hủy theo identity, không theo equals của listener
    private static final class Registration {
        final Listener listener;
        Registration(Listener listener) { this.listener = listener; }
    }

    // Copy-on-write: mỗi lần sửa tạo mảng mới, vòng for đang chạy vẫn duyệt bản cũ (snapshot)
    private final List<Registration> registrations = new CopyOnWriteArrayList<>();

    Runnable subscribe(Listener listener) {
        Objects.requireNonNull(listener, "listener");   // lỗi ngay ở chỗ đăng ký, không đợi tới lúc publish
        Registration reg = new Registration(listener);
        registrations.add(reg);
        return () -> registrations.remove(reg);         // gọi lần hai: không còn reg nên không gỡ nhầm ai
    }

    List<RuntimeException> publish(String event) {
        List<RuntimeException> errors = new ArrayList<>();
        for (Registration reg : registrations) {
            try {
                reg.listener.onEvent(event);
            } catch (RuntimeException e) {
                errors.add(e);                           // cô lập lỗi, listener sau vẫn được gọi
            }
        }
        return errors;
    }

    int listenerCount() {
        return registrations.size();
    }
}`,
      hints: [
        'Đừng lưu thẳng listener: bọc mỗi lần subscribe trong một object nhỏ (ví dụ {{Registration}}) không override equals. Runnable hủy gọi {{remove(reg)}}: so sánh theo identity nên chỉ gỡ đúng bản đó, lần gọi thứ hai không còn gì để gỡ.',
        '{{CopyOnWriteArrayList}} cho iterator duyệt trên snapshot: thêm hoặc gỡ phần tử trong lúc duyệt không ném ConcurrentModificationException và không ảnh hưởng vòng lặp hiện tại.',
        'Đặt try/catch RuntimeException quanh **từng** lời gọi {{onEvent}} bên trong vòng for, không phải quanh cả vòng for.',
      ],
      explain: `**Lời giải:** mỗi lần {{subscribe}} tạo một {{Registration}} riêng bọc listener và thêm vào {{CopyOnWriteArrayList}}. Runnable trả về đóng gói đúng object đó: {{registrations.remove(reg)}} so sánh bằng equals mặc định của Object (tức identity), nên chỉ gỡ bản đăng ký của chính nó; gọi lần hai thì {{remove}} không tìm thấy gì và trả false, không gỡ nhầm bản còn lại. {{Objects.requireNonNull}} ở đầu {{subscribe}} làm lỗi nổ ngay tại chỗ đăng ký sai, stack trace chỉ đúng thủ phạm.

{{publish}} duyệt CopyOnWriteArrayList: iterator giữ mảng tại thời điểm bắt đầu, nên listener tự hủy hay đăng ký thêm giữa chừng chỉ tạo mảng mới cho lần publish sau. Mỗi lời gọi được bọc try/catch riêng, lỗi được thêm vào danh sách trả về, vòng lặp đi tiếp. Thứ tự đăng ký được giữ vì List luôn thêm vào cuối.

### Lỗi hay gặp
- **ArrayList + for-each**: listener tự hủy hoặc đăng ký thêm làm iterator ném {{ConcurrentModificationException}}. Nếu listener tự hủy đang đứng áp chót thì vòng lặp lại kết thúc sớm, listener cuối bị bỏ qua mà không có lỗi nào.
- **{{listeners.remove(listener)}}**: xoá theo equals của listener; cùng một listener đăng ký hai lần thì gọi vé hủy hai lần sẽ gỡ cả bản còn lại (test "cancel is idempotent" bắt lỗi này).
- **try/catch quanh cả vòng for**: listener nằm sau listener lỗi không bao giờ được gọi.
- **Hủy bằng cờ "inactive" mà không gỡ khỏi danh sách**: {{listenerCount()}} có thể vẫn đúng, nhưng bus giữ tham chiếu mạnh tới mọi listener đã hủy, đúng kiểu leak ở Bẫy 4. Test leak đếm phần tử thật trong bus nên bắt được lỗi này.
- **Bắt Throwable**: nuốt cả Error như OutOfMemoryError là ý tồi; {{onEvent}} không khai báo checked exception nên bắt {{RuntimeException}} là đủ.
- **Không kiểm tra null**: lỗi nổ lúc publish, có thể vài giờ sau, và stack trace chỉ về bus chứ không về chỗ đăng ký sai.

Trên production còn nên log tên listener kèm lỗi, tăng metric theo listener, và cân nhắc executor riêng cho listener chậm. Sao chép {{new ArrayList<>(list)}} mỗi lần publish cũng đúng; nếu nhiều thread cùng dùng bus thì bước sao chép, subscribe và hủy phải cùng giữ một lock. CopyOnWriteArrayList gọn hơn và hợp với tải đọc nhiều, sửa ít.`,
    },
  ],
  check: [
    {
      q: 'Bus dùng {{ArrayList}} và vòng for-each. Trong ba listener, listener thứ nhất tự hủy đăng ký ngay trong {{onEvent}}. Điều gì xảy ra ở lần publish đó?',
      options: [
        'Không có gì: ArrayList tự điều chỉnh iterator khi phần tử bị xoá',
        'Iterator ném ConcurrentModificationException ở lần next() kế tiếp, listener thứ hai và thứ ba không được gọi',
        'Listener thứ nhất bị gọi thêm một lần nữa',
        'Compiler báo lỗi vì danh sách bị sửa bên trong lambda',
      ],
      answer: 1,
      explain: 'Iterator của ArrayList là fail-fast: thấy modCount đổi ở lần next() kế tiếp thì ném ConcurrentModificationException, nên các listener sau không được gọi. ArrayList không tự điều chỉnh iterator đang chạy (chỉ Iterator.remove() của chính iterator mới an toàn). Listener thứ nhất không bị gọi lại. Compiler không kiểm tra việc sửa danh sách lúc chạy. Cách sửa: duyệt snapshot hoặc dùng CopyOnWriteArrayList.',
    },
    {
      q: 'Trong Spring với cấu hình mặc định, một method {{@EventListener}} đồng bộ ném RuntimeException. Hệ quả là gì?',
      options: [
        'Spring nuốt exception và chỉ ghi log mức DEBUG',
        'Spring tự retry listener đó 3 lần rồi bỏ qua',
        'Event được chuyển sang một listener dự phòng',
        'Exception ném ngược về chỗ gọi publishEvent, và các listener sau trong cùng lần phát không chạy',
      ],
      answer: 3,
      explain: 'SimpleApplicationEventMulticaster mặc định không có ErrorHandler và gọi các listener tuần tự trên thread của publisher, nên exception đi thẳng về publishEvent và dừng vòng phát. Spring không nuốt lỗi, không tự retry và không có khái niệm listener dự phòng. Muốn cô lập lỗi thì cấu hình ErrorHandler cho multicaster hoặc try/catch trong listener.',
    },
    {
      q: 'Việc nào nên dùng transactional outbox cộng message broker thay vì Observer trong bộ nhớ?',
      options: [
        'Báo cho service kế toán ở tiến trình khác rằng đơn đã thanh toán, không được mất kể cả khi service đặt hàng chết ngay sau commit',
        'Làm mới cache cục bộ khi cấu hình thay đổi',
        'Tăng bộ đếm metric số đơn đang giữ trong RAM',
        'Cập nhật giao diện khi một thuộc tính của form thay đổi',
      ],
      answer: 0,
      explain: 'Việc đi qua ranh giới tiến trình và bắt buộc phải xảy ra cần sự kiện được lưu bền cùng transaction (outbox) rồi đẩy lên broker; Observer trong bộ nhớ mất sự kiện khi tiến trình chết. Ba phương án còn lại là cập nhật nội bộ, mất một lần khi crash cũng chấp nhận được, nên Observer hoặc Spring event là đủ và rẻ hơn nhiều.',
    },
    {
      q: 'Dashboard WebSocket: heap old gen tăng đều mỗi ngày dù Full GC vẫn chạy, mỗi lần publish chậm dần, trong khi số người dùng online không đổi. Nguyên nhân khả dĩ nhất là gì?',
      options: [
        'JIT chưa kịp tối ưu vòng lặp publish',
        'Kích thước event quá lớn',
        'Listener của các kết nối đã đóng không được hủy đăng ký, bus giữ tham chiếu mạnh nên GC không thu hồi được',
        'Thứ tự gọi listener bị đảo sau mỗi lần deploy',
      ],
      answer: 2,
      explain: 'Bộ nhớ sống sót qua Full GC và tăng theo thời gian chứ không theo số người dùng là dấu hiệu leak; publish chậm dần vì danh sách listener (gồm cả listener chết) ngày càng dài. JIT tối ưu xong sau vài phút, không làm chậm dần theo ngày. Event lớn làm mỗi lần publish tốn hơn nhưng không làm heap tăng đều nếu số người dùng không đổi. Thứ tự listener không ảnh hưởng bộ nhớ.',
    },
  ],
  related: ['patterns-015', 'patterns-009', 'spring-016', 'spring-067'],
  tags: ['observer', 'event-bus', 'listener-leak', 'spring-events', 'concurrent-modification'],
  refs: [
    { type: 'video', title: 'The Observer Pattern Explained and Implemented in Java | Behavioral Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=-oLDJ2dbadA', note: 'vai trò subject/observer và cài đặt bằng Java thuần' },
    { type: 'doc', title: 'Observer Pattern', url: 'https://refactoring.guru/design-patterns/observer', note: 'cấu trúc GoF và các biến thể publisher/subscriber' },
    { type: 'doc', title: 'Spring Framework Reference: Additional Capabilities of the ApplicationContext (Standard and Custom Events)', url: 'https://docs.spring.io/spring-framework/reference/core/beans/context-introduction.html', note: 'mục events: ApplicationEventPublisher, @EventListener, @Order, @Async' },
    { type: 'doc', title: 'Spring Framework: Transaction-bound Events', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/event.html', note: '@TransactionalEventListener, phase AFTER_COMMIT và fallbackExecution' },
  ],
},
{
  id: 'lesson-patterns-018',
  track: 'patterns',
  order: 18,
  title: 'Decorator: bọc đối tượng cùng interface để cộng thêm hành vi — thứ tự wrapper, khác Proxy, và bẫy production',
  level: 'mid',
  minutes: 25,
  goals: [
    'Giải thích được Decorator là gì và vì sao kế thừa theo tổ hợp gây bùng nổ lớp con (2^n)',
    'Đọc và viết được chuỗi wrapper cùng interface: object gốc ở trong cùng, các decorator xếp chồng bên ngoài',
    'Giải thích được vì sao thứ tự bọc quan trọng bằng ví dụ số cụ thể, và phân biệt Decorator với Proxy, Adapter, Chain of Responsibility',
    'Cài đặt pipeline tính phí bằng Decorator trong Java thuần, biết các bẫy identity, đóng tài nguyên, trạng thái và làm tròn tiền',
  ],
  body: `**Tóm tắt:** Decorator là mẫu thiết kế cấu trúc (structural pattern) cho phép thêm hành vi vào một object **mà không sửa class của nó và không tạo vô số class con cho mỗi tổ hợp tính năng**. Cách làm: tạo các lớp bọc (wrapper) cùng hiện thực một interface với object gốc; mỗi lớp giữ tham chiếu tới object bên trong, gọi nó rồi cộng thêm phần của mình. Client vẫn làm việc qua interface chung nên không biết, và không cần biết, object thật đang được bọc bao nhiêu lớp.

Ví dụ đời thường: cốc trà sữa nền giá 25.000 đ. Trân châu +5.000 đ, thạch +4.000 đ, pudding +7.000 đ. Quán không cần có sẵn thực đơn cho 8 tổ hợp topping; mỗi topping là một lớp bọc quanh "đồ uống", cộng thêm giá, và mọi thứ vẫn là một "đồ uống". Bọc bao nhiêu lớp cũng được.

Thuật ngữ dùng trong bài:
- **Interface**: hợp đồng method mà các class phải có, ví dụ {{PaymentFee}} với method {{feeFor(long amount)}}.
- **Composition**: một object giữ tham chiếu tới object khác trong field (quan hệ HAS-A) thay vì kế thừa (IS-A).
- **Delegation**: wrapper chuyển lời gọi cho object bên trong rồi làm thêm việc của mình.
- **Component / ConcreteComponent / Decorator**: interface chung / object gốc thật / lớp bọc.

### Vấn đề: kế thừa theo tổ hợp làm số lớp tăng theo hàm mũ

Giả sử ví điện tử cần tính phí giao dịch, có ba tính năng độc lập có thể bật hoặc tắt: giảm giá theo chiến dịch, trần phí tối đa, và làm tròn lên bội số nghìn. Nếu làm bằng kế thừa, ta phải viết một class con cho **mỗi tổ hợp**:

~~~java
class BaseFee { long feeFor(long amount) { ... } }
class DiscountFee extends BaseFee { ... }
class CapFee extends BaseFee { ... }
class DiscountCapFee extends BaseFee { ... }      // giảm giá + trần phí
class DiscountCapRoundFee extends BaseFee { ... } // + làm tròn
// còn thiếu: CapRound, DiscountRound, ... 2^3 = 8 class cho 3 tính năng
~~~

Với n tính năng bật/tắt độc lập, số class cần là 2^n (kể cả class gốc không bật gì). Ba tính năng là 8 class, bốn tính năng là 16, năm tính năng là 32. Tệ hơn:
- Mỗi class con **chép lại** logic của tổ hợp bên dưới, sửa công thức giảm giá phải sửa trong nửa tá class.
- Java chỉ cho **đơn kế thừa**: một class không thể vừa kế thừa {{DiscountFee}} vừa kế thừa {{CapFee}}. Kế thừa phù hợp khi biến đổi nằm trên **một trục**; ở đây các tính năng là nhiều trục độc lập có thể xếp chồng.
- Không thể bật/tắt động theo cấu hình hay chiến dịch: tổ hợp phải được chọn lúc viết class.

### Cấu trúc: các lớp bọc cùng interface, lồng vào nhau

~~~flow
title: Decorator — cùng interface, bọc lồng nhau
dir: TB
client((Client)) -> fee[PaymentFee: interface]: chỉ gọi feeFor
base[BaseFee: object gốc] --> fee: implements
dec[FeeDecorator: abstract, giữ field next] --> fee: implements
discount[PercentDiscount] --> dec: extends
cap[FeeCap] --> dec: extends
~~~

Mũi tên nét đứt là quan hệ kế thừa/hiện thực. Điểm mấu chốt không vẽ được bằng một mũi tên: {{FeeDecorator}} vừa **là** một {{PaymentFee}} vừa **giữ** một {{PaymentFee}} khác trong field {{next}}, nên lớp bọc có thể bọc chính một lớp bọc khác.

Bốn vai trò theo GoF:
- **Component**: interface {{PaymentFee}}, khai báo method chung {{feeFor(amount)}}.
- **ConcreteComponent**: {{BaseFee}}, object thật phía trong cùng, tính phí nền.
- **Decorator cơ sở**: {{FeeDecorator}}, abstract class hiện thực {{PaymentFee}} và giữ tham chiếu tới một {{PaymentFee}} khác (object được bọc).
- **ConcreteDecorator**: {{PercentDiscount}}, {{FeeCap}} — mỗi lớp gọi object bên trong rồi thêm hành vi của mình.

~~~java
interface PaymentFee { long feeFor(long amount); }

class BaseFee implements PaymentFee { ... }   // phí nền, object gốc

abstract class FeeDecorator implements PaymentFee {
    protected final PaymentFee next;            // object được bọc, cùng interface
    protected FeeDecorator(PaymentFee next) {
        this.next = Objects.requireNonNull(next, "next");  // bọc null là vô nghĩa: fail fast
    }
}

class PercentDiscount extends FeeDecorator {    // giảm discountBps phần vạn (5_000 = 50%)
    private final long discountBps;
    PercentDiscount(PaymentFee next, long discountBps) {
        super(next);
        if (discountBps < 0 || discountBps > 10_000) throw new IllegalArgumentException("discountBps");
        this.discountBps = discountBps;
    }
    public long feeFor(long amount) {
        long inner = next.feeFor(amount);       // gọi vào trong đúng một lần
        return (inner * (10_000 - discountBps) + 5_000) / 10_000;  // rồi thêm hành vi của mình
    }
}

class FeeCap extends FeeDecorator {             // không bao giờ thu quá maxFee
    private final long maxFee;
    FeeCap(PaymentFee next, long maxFee) { super(next); this.maxFee = maxFee; }
    public long feeFor(long amount) {
        return Math.min(next.feeFor(amount), maxFee);
    }
}
~~~

Lắp chuỗi: object ngoài cùng là lớp được gọi đầu tiên, object trong cùng là phí nền.

~~~java
PaymentFee fee = new FeeCap(                          // lớp ngoài cùng
        new PercentDiscount(                          // lớp giữa
            new BaseFee(110, 2_000), 5_000),          // phí nền 1,1%, tối thiểu 2.000 đ
        15_000);
long result = fee.feeFor(2_000_000);
~~~

### Từng bước lời gọi đi đâu và trả về thế nào

~~~seq
title: Gọi feeFor trên chuỗi 3 lớp
actors: Client | FeeCap | PercentDiscount | BaseFee
Client -> FeeCap: feeFor(2.000.000)
FeeCap -> PercentDiscount: feeFor(2.000.000)
PercentDiscount -> BaseFee: feeFor(2.000.000)
BaseFee --> PercentDiscount: 22.000
PercentDiscount --> FeeCap: 11.000
FeeCap --> Client: 11.000
~~~

1. Client chỉ giữ biến kiểu {{PaymentFee}}, không biết lớp ngoài là {{FeeCap}}.
2. {{FeeCap.feeFor}} gọi {{next.feeFor}}, tức chuyển vào {{PercentDiscount}}.
3. {{PercentDiscount.feeFor}} gọi tiếp vào {{BaseFee}} — object thật.
4. {{BaseFee}} tính {{2.000.000 × 110 / 10.000 = 22.000}} đ rồi trả ra.
5. Trên đường quay về: {{PercentDiscount}} lấy 22.000, giảm 50% còn 11.000. {{FeeCap}} lấy 11.000, so với trần 15.000, giữ 11.000.
6. Client nhận 11.000 mà không cần biết bên trong có bao nhiêu lớp.

### Cùng interface: vì sao bọc được bao nhiêu lớp cũng được

Điểm cốt lõi là **decorator chính nó là một PaymentFee** (IS-A) và **giữ một PaymentFee khác** (HAS-A). Nhờ vậy bất kỳ chỗ nào nhận {{PaymentFee}} đều nhận được cả {{BaseFee}} lẫn decorator; và decorator có thể bọc một decorator khác vô hạn tầng. Đây là lý do client không cần đổi dòng nào khi thêm tính năng mới: thêm {{TieredDiscount extends FeeDecorator}} là có ngay tổ hợp với mọi decorator cũ, không sửa class nào.

Cũng vì cùng interface, decorator phải **thay thế được** object gốc mà không phá kỳ vọng của client: phí trả về vẫn là số không âm, không có tác dụng phụ lạ, lỗi ném ra vẫn là lỗi nghiệp vụ đã thoả thuận. Nếu một wrapper đổi hẳn ý nghĩa method (ví dụ {{feeFor}} bỗng trả về phí của giao dịch khác) thì client sẽ tính tiền sai mà không có lỗi biên dịch nào.

### Thứ tự bọc quan trọng — cùng input, khác output

Các phép biến đổi không phải lúc nào cũng giao hoán (đổi chỗ cho nhau mà kết quả giống nhau). Trần phí là phép "kẹp" phi tuyến: nó cắt giá trị tại một ngưỡng. Giảm giá theo phần trăm là phép nhân. Hai phép này không giao hoán. Với phí nền 22.000 đ (1,1% của 2.000.000 đ), giảm 50%, trần 15.000 đ:

| Cách bọc | Thứ tự thực thi | Kết quả |
|---|---|---|
| {{new FeeCap(new PercentDiscount(base, 50%), 15.000)}} | nền 22.000 → giảm 50% 11.000 → trần 11.000 | 11.000 đ |
| {{new PercentDiscount(new FeeCap(base, 15.000), 50%)}} | nền 22.000 → trần 15.000 → giảm 50% 7.500 | 7.500 đ |

Cùng một object gốc, cùng tham số, chênh nhau **3.500 đ** mỗi giao dịch. Ý nghĩa nghiệp vụ câu hỏi là: "trần phí tính trước hay sau khuyến mãi?". Nếu quy định là giảm giá trước rồi mới áp trần, chuỗi đúng phải có {{FeeCap}} ở ngoài cùng (nhớ: ngoài cùng được gọi cuối cùng). Khi có cả làm tròn, thứ tự càng nhạy: làm tròn sau mỗi bước khác với làm tròn một lần ở cuối, chênh 1–2 đồng, đủ làm đối soát lệch.

Quy tắc thực dụng: **chỉ lắp chuỗi decorator ở đúng một chỗ** (một factory method hoặc builder), ví dụ {{FeePipelines.forChannel("CARD")}}, rồi viết test khẳng định thứ tự. Đừng để mỗi màn hình hay mỗi service tự {{new}} chuỗi theo ý mình.

### Decorator khác Proxy, Adapter và Chain of Responsibility

| Pattern | Ý định (intent) | Cấu trúc & số lớp | Ai ghép chuỗi |
|---|---|---|---|
| Decorator | Thêm trách nhiệm/hành vi quanh object cùng interface | Nhiều lớp bọc xếp chồng, mỗi lớp gọi vào trong rồi làm thêm | Client, factory hoặc cấu hình ghép tường minh |
| Proxy | Kiểm soát truy cập tới object đích: lười khởi tạo, phân quyền, cache, gọi từ xa, transaction | Thường một lớp đứng trước đích, cùng interface; hay do framework sinh ra | Framework/AOP, client thường không tự xếp nhiều proxy |
| Adapter | Đổi interface này sang interface khác để hai hệ thống nói chuyện được | Một lớp bọc, method dịch gọi sang API khác; không cộng hành vi nghiệp vụ | Người tích hợp ghép một lần |
| Chain of Responsibility | Chuyền yêu cầu qua dãy handler; mỗi handler có thể xử lý xong dừng hoặc chuyển tiếp | Nhiều handler nối tiếp, thường mỗi handler có thể chặn luồng | Cấu hình/framework dựng chain |

Proxy và Decorator **giống nhau về cấu trúc** (cùng interface, giữ tham chiếu tới object cùng kiểu) nên phỏng vấn hay hỏi khác nhau ở đâu. Câu trả lời là **ý định**: Proxy kiểm soát truy cập và thường che object đích khỏi client, thường chỉ một lớp; Decorator cộng dồn hành vi, client chủ động xếp nhiều lớp độc lập và kết hợp. Một class bọc có thể mang cả hai ý định; điều quan trọng là nói rõ bạn đang giải quyết vấn đề nào. Adapter khác ở chỗ đổi kiểu method (interface không tương thích), nên client gọi method tên khác, không phải cùng method cộng thêm hành vi. Chain of Responsibility khác ở chỗ không phải mọi handler đều tham gia và kết quả không "trả ngược qua từng lớp" theo nghĩa cộng dồn: một handler xử lý xong thì dừng.

### Trong JDK và Spring

- **Java I/O** là ví dụ kinh điển nhất. {{InputStream}} là Component; {{FileInputStream}}, {{ByteArrayInputStream}} là ConcreteComponent; {{FilterInputStream}} là Decorator cơ sở (giữ field {{in}} kiểu {{InputStream}}). {{BufferedInputStream}} thêm bộ đệm, {{GZIPInputStream}} thêm giải nén, {{DataInputStream}} thêm đọc kiểu dữ liệu. Chuỗi thực tế: {{new BufferedReader(new InputStreamReader(new GZIPInputStream(new FileInputStream(path)), StandardCharsets.UTF_8))}} — mỗi lớp vẫn là một {{Reader}}/{{InputStream}}, đọc một dòng cuối cùng vẫn đi qua từng lớp.
- **Collections wrapper**: {{Collections.unmodifiableList(list)}} và {{Collections.synchronizedList(list)}} trả về object cùng interface {{List}}, nhận mọi lời gọi rồi chặn sửa hoặc thêm khóa — đúng tinh thần Decorator.
- **Servlet/Spring**: {{HttpServletRequestWrapper}}, {{HttpServletResponseWrapper}} là decorator dùng trong filter để đọc lại body hoặc thêm header mà không đổi interface; Spring có {{TransactionAwareCacheDecorator}} bọc một {{Cache}} để hoãn ghi/xoá cache tới sau khi transaction commit.
- **Phân biệt với AOP**: Spring AOP cũng sinh proxy bọc bean, nhưng đó là Proxy do framework tạo (để chèn transaction, security, log), không phải chuỗi decorator do nghiệp vụ tự ghép.

### Bẫy production hay gặp

- **Chuỗi được lắp ở nhiều nơi**: màn hình thanh toán lắp một thứ tự, màn hình ước tính phí lắp thứ tự khác. Không có lỗi biên dịch, chỉ có số tiền lệch. Hãy có một factory duy nhất và test thứ tự trên các giá trị biên.
- **{{instanceof}} và ép kiểu**: {{new FeeCap(base, ...)}} **không phải** là instance của {{BaseFee}}. Code cũ kiểm tra {{instanceof BaseFee}} hay {{equals}} theo class sẽ hành xử sai với object đã bọc. Lập trình theo interface, đừng dựa vào class cụ thể của object được truyền vào.
- **Trạng thái dùng chung và thread safety**: decorator là bean singleton dùng lại giữa các request thì không được lưu dữ liệu của request hiện tại vào field. Viết decorator **stateless hoặc immutable**: dữ liệu đi qua tham số và giá trị trả về. Lưu số tiền tạm vào field là race condition, hai thread ghi đè nhau.
- **Gọi object bên trong nhiều lần**: viết {{next.feeFor(amount) + next.feeFor(amount)}} vừa nhân đôi chi phí vừa nhân đôi tác dụng phụ (nếu lớp trong ghi log, đếm metric). Luôn gọi đúng một lần, lưu vào biến cục bộ.
- **Rò rỉ tài nguyên với I/O**: mỗi decorator phải chuyển tiếp {{close()}} xuống lớp trong. Đóng lớp ngoài cùng sẽ đóng dây chuyền tới file; nếu decorator tự viết quên chuyển tiếp {{close()}} thì file descriptor rò rỉ dù try-with-resources đã chạy. Bẫy thứ hai nằm ở constructor: {{new GZIPInputStream(fis)}} đọc header gzip ngay trong constructor và ném {{ZipException}} nếu file không phải gzip; lúc đó lớp ngoài chưa được tạo nên try-with-resources không có gì để đóng, còn {{FileInputStream}} đã mở thì rò rỉ. Cách an toàn là khai báo từng lớp thành một tài nguyên riêng: {{try (var fis = new FileInputStream(path); var gz = new GZIPInputStream(fis); var reader = new BufferedReader(new InputStreamReader(gz, StandardCharsets.UTF_8)))}}. Đóng hai lần không sao, vì hợp đồng của {{Closeable.close()}} quy định gọi trên stream đã đóng thì không có tác dụng gì.
- **Làm tròn tiền mỗi lớp một kiểu**: dùng {{double}} cho tiền gây lệch; dùng số nguyên theo đồng hoặc {{BigDecimal}} với {{RoundingMode}} rõ ràng, và nêu rõ làm tròn ở bước nào. Làm tròn sau từng decorator khác với làm tròn một lần ở cuối.
- **Lạm dụng**: mỗi lớp bọc thêm một tầng gọi, stack trace sâu và khó debug; nhiều decorator nhỏ trong Spring làm bean graph phức tạp. Nếu các tổ hợp cố định, ít và không xếp chồng tự do thì một hàm rõ ràng hoặc Strategy đơn giản dễ đọc hơn.

Ví dụ đời thực (công ty hư cấu): ví điện tử **PayNhanh** chạy chiến dịch giảm 50% phí, đồng thời có trần phí 15.000 đ. Quy định nghiệp vụ: giảm giá trước, áp trần sau. Màn hình ước tính phí lắp đúng chuỗi {{FeeCap(PercentDiscount(base, 50%), 15.000)}}; luồng thanh toán lắp ngược {{PercentDiscount(FeeCap(base, 15.000), 50%)}}. Với giao dịch 2.000.000 đ, phí nền 22.000 đ: ước tính thu 11.000 đ, thực thu 7.500 đ, hụt 3.500 đ mỗi giao dịch. Cuối tuần có 12.000 giao dịch trong chiến dịch, hụt 12.000 × 3.500 = 42.000.000 đ; đối soát mới phát hiện vì hệ thống không báo lỗi gì. Cách sửa: gom việc lắp chuỗi vào một factory {{FeePipelines.forCheckout()}} dùng chung cho cả hai luồng, thêm test khẳng định chuỗi cho giao dịch 2.000.000 đ ra 11.000 đ và các trường hợp biên quanh ngưỡng trần; sau deploy hai luồng luôn ra cùng kết quả.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60–90 giây): "Decorator dùng khi tôi cần cộng thêm hành vi cho một object mà không muốn tạo class con cho mỗi tổ hợp tính năng. Tôi có một interface chung, ví dụ PaymentFee, một object gốc BaseFee, và các lớp bọc như PercentDiscount hay FeeCap cũng hiện thực PaymentFee, giữ một PaymentFee bên trong rồi gọi vào đó trước khi thêm hành vi của mình. Nhờ cùng interface, tôi xếp chồng bao nhiêu lớp cũng được và client không biết đang bọc mấy lớp. Ví dụ tôi gặp thật là pipeline tính phí giao dịch: phí nền, giảm giá, trần phí, làm tròn. Thứ tự bọc rất quan trọng: với phí 22.000, giảm 50% rồi áp trần 15.000 ra 11.000, còn áp trần trước rồi giảm ra 7.500, nên tôi gom việc lắp chuỗi vào một factory và viết test cho thứ tự. Decorator khác Proxy ở ý định: Proxy kiểm soát truy cập và thường do framework tạo, Decorator cộng dồn hành vi và do client hoặc cấu hình ghép. Trong JDK, java.io là ví dụ điển hình: BufferedInputStream, GZIPInputStream bọc InputStream. Tôi tránh lạm dụng khi chỉ có một tổ hợp cố định hoặc khiến stack trace và bean graph quá phức tạp."

Interviewer hay hỏi tiếp:
- Vì sao không dùng kế thừa? Vì kế thừa chỉ chạy trên một trục và Java đơn kế thừa; n tổ hợp cần 2^n lớp, decorator cộng dồn theo chiều sâu.
- Decorator khác Chain of Responsibility thế nào? Mọi decorator đều tham gia và kết quả đi ngược ra qua từng lớp; chain thì một handler có thể xử lý xong và dừng.
- Nếu cần đổi hành vi lúc chạy thì sao? Decorator ghép được lúc chạy: một factory đọc cấu hình hoặc chiến dịch đang bật rồi dựng chuỗi tương ứng; các lớp bọc nhỏ và stateless nên dựng rẻ và cache được theo kênh. Nếu phải chọn giữa những chuỗi hoàn toàn khác nhau theo từng request thì kết hợp Strategy để chọn chuỗi.
- Bẫy với I/O? Decorator tự viết phải chuyển tiếp close() xuống lớp trong. Ngoài ra, nếu constructor của lớp bọc có thể ném lỗi (GZIPInputStream đọc header ngay khi tạo), hãy khai báo từng lớp là một tài nguyên riêng trong try-with-resources để lớp trong vẫn được đóng.

> Senior tip: Decorator chỉ thắng khi các tính năng **thật sự độc lập và xếp chồng tự do**. Nếu chỉ có hai tổ hợp cố định, một hàm thuần với vài dòng tham số dễ đọc hơn ba tầng wrapper. Khi dùng, hãy viết test cho **thứ tự chuỗi** và đưa toàn bộ việc lắp chuỗi về một chỗ; lỗi Decorator trên production hầu hết không phải lỗi từng lớp mà là lỗi ghép thứ tự hoặc ghép thiếu lớp ở một nhánh code.`,
  exercises: [
    {
      title: 'Pipeline tính phí giao dịch bằng Decorator: BaseFee, PercentDiscount, FeeCap và kiểm tra thứ tự bọc',
      prompt: `Ví điện tử hư cấu cần tính phí giao dịch theo chuỗi decorator. Tiền và phí đều là số đồng kiểu long, amount không âm.

Interface {{PaymentFee}} có một method {{feeFor(long amount)}}. Hãy cài đặt:
- {{BaseFee(basisPoints, minFee)}}: phí = amount × basisPoints / 10.000, **làm tròn nửa lên** tới đồng, nhưng không thấp hơn {{minFee}}. Ví dụ 110 bps (1,1%) của 2.000.000 đ là 22.000 đ; của 100.000 đ là 1.100 đ nên nâng lên mức tối thiểu 2.000 đ; 110 bps của 11.500 đ là 126,5 đ nên thành 127 đ. Tính hoàn toàn bằng số nguyên, không dùng double. Ném {{IllegalArgumentException}} nếu basisPoints hoặc minFee âm, hoặc amount âm.
- {{FeeDecorator}}: abstract class hiện thực {{PaymentFee}}, giữ tham chiếu {{next}} tới object được bọc; constructor ném {{NullPointerException}} khi next là null.
- {{PercentDiscount(next, discountBps)}}: giảm {{discountBps}} phần vạn của phí bên trong (5.000 = giảm 50%), **làm tròn nửa lên** tới đồng sau khi giảm. Công thức với phí trong là inner: inner × (10.000 − discountBps) / 10.000, làm tròn nửa lên. Ném {{IllegalArgumentException}} nếu discountBps nằm ngoài khoảng 0..10.000.
- {{FeeCap(next, maxFee)}}: trả về phí bên trong nhưng không vượt quá {{maxFee}} (tức lấy giá trị nhỏ hơn). Ném {{IllegalArgumentException}} nếu maxFee âm.

Mỗi decorator chỉ được gọi {{next.feeFor(amount)}} **một lần** và không được chứa if-else theo loại decorator khác. Test sẽ ghép chuỗi theo nhiều thứ tự khác nhau bằng implementation của riêng bạn, nên client chỉ làm việc qua {{PaymentFee}}; một test dùng {{PaymentFee}} giả có đếm số lần gọi để kiểm tra yêu cầu gọi một lần. Có 9 test case.`,
      starter: `interface PaymentFee {
    // amount >= 0, đơn vị đồng
    long feeFor(long amount);
}

// Phí nền: phần trăm theo basis point (110 = 1,1%), làm tròn nửa lên, không dưới minFee
class BaseFee implements PaymentFee {
    private final long basisPoints;
    private final long minFee;

    BaseFee(long basisPoints, long minFee) {
        this.basisPoints = basisPoints;
        this.minFee = minFee;
    }

    public long feeFor(long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}

// Lớp bọc cơ sở: giữ một PaymentFee bên trong
abstract class FeeDecorator implements PaymentFee {
    protected final PaymentFee next;

    protected FeeDecorator(PaymentFee next) {
        this.next = next;
    }
}

// Giảm discountBps phần vạn của phí bên trong, làm tròn nửa lên
class PercentDiscount extends FeeDecorator {
    private final long discountBps;

    PercentDiscount(PaymentFee next, long discountBps) {
        super(next);
        this.discountBps = discountBps;
    }

    public long feeFor(long amount) {
        throw new UnsupportedOperationException("TODO");
    }
}

// Trần phí: không thu quá maxFee
class FeeCap extends FeeDecorator {
    private final long maxFee;

    FeeCap(PaymentFee next, long maxFee) {
        super(next);
        this.maxFee = maxFee;
    }

    public long feeFor(long amount) {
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
    static <T extends Throwable> T expect(Class<T> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return type.cast(t);
            throw new AssertionError("expected " + type.getSimpleName() + " got " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing was thrown");
    }
    static PaymentFee base() { return new BaseFee(110, 2_000); }
    static long charge(PaymentFee fee, long amount) { return fee.feeFor(amount); }
    public static void main(String[] args) {
        check("base fee is percent with minimum", () -> {
            eq(22_000L, base().feeFor(2_000_000));
            eq(2_000L, base().feeFor(100_000));
        });
        check("base fee rounds half up in exact integer math", () -> {
            eq(127L, new BaseFee(110, 0).feeFor(11_500));
            eq(10_001L, new BaseFee(100, 0).feeFor(1_000_050));
        });
        check("discount decorator wraps inner fee and rounds half up", () -> {
            PaymentFee p = new PercentDiscount(base(), 5_000);
            eq(11_000L, p.feeFor(2_000_000));
            eq(1_000L, p.feeFor(100_000));
            eq(7_501L, new PercentDiscount(new BaseFee(100, 0), 2_500).feeFor(1_000_050));
        });
        check("cap decorator never charges more than maxFee", () -> {
            eq(15_000L, new FeeCap(base(), 15_000).feeFor(2_000_000));
            eq(22_000L, new FeeCap(base(), 50_000).feeFor(2_000_000));
        });
        check("order of wrapping changes the result", () -> {
            PaymentFee discountThenCap = new FeeCap(new PercentDiscount(base(), 5_000), 15_000);
            PaymentFee capThenDiscount = new PercentDiscount(new FeeCap(base(), 15_000), 5_000);
            eq(11_000L, discountThenCap.feeFor(2_000_000));
            eq(7_500L, capThenDiscount.feeFor(2_000_000));
        });
        check("three decorators stack and still satisfy PaymentFee", () -> {
            PaymentFee p = new FeeCap(new PercentDiscount(new PercentDiscount(base(), 2_500), 5_000), 9_000);
            eq(8_250L, p.feeFor(2_000_000));
            eq(8_250L, charge(p, 2_000_000));
        });
        check("each decorator calls the inner fee exactly once", () -> {
            long[] calls = {0};
            PaymentFee counting = amount -> { calls[0]++; return 22_000L; };
            eq(11_000L, new FeeCap(new PercentDiscount(counting, 5_000), 15_000).feeFor(2_000_000));
            eq(1L, calls[0]);
        });
        check("null inner component fails fast", () -> {
            expect(NullPointerException.class, () -> new PercentDiscount(null, 5_000));
            expect(NullPointerException.class, () -> new FeeCap(null, 1_000));
        });
        check("discount outside 0..10000 is rejected", () -> {
            expect(IllegalArgumentException.class, () -> new PercentDiscount(base(), -1));
            expect(IllegalArgumentException.class, () -> new PercentDiscount(base(), 10_001));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface PaymentFee {
    // amount >= 0, đơn vị đồng
    long feeFor(long amount);
}

// Phí nền: phần trăm theo basis point (110 = 1,1%), làm tròn nửa lên, không dưới minFee
class BaseFee implements PaymentFee {
    private final long basisPoints;
    private final long minFee;

    BaseFee(long basisPoints, long minFee) {
        if (basisPoints < 0) throw new IllegalArgumentException("basisPoints must be >= 0");
        if (minFee < 0) throw new IllegalArgumentException("minFee must be >= 0");
        this.basisPoints = basisPoints;
        this.minFee = minFee;
    }

    public long feeFor(long amount) {
        if (amount < 0) throw new IllegalArgumentException("amount must be >= 0");
        // + 5_000 trước khi chia 10_000 = làm tròn nửa lên, toàn bộ bằng số nguyên
        long fee = (amount * basisPoints + 5_000) / 10_000;
        return Math.max(fee, minFee);
    }
}

// Lớp bọc cơ sở: giữ một PaymentFee bên trong
abstract class FeeDecorator implements PaymentFee {
    protected final PaymentFee next;

    protected FeeDecorator(PaymentFee next) {
        this.next = Objects.requireNonNull(next, "next");
    }
}

// Giảm discountBps phần vạn của phí bên trong, làm tròn nửa lên
class PercentDiscount extends FeeDecorator {
    private final long discountBps;

    PercentDiscount(PaymentFee next, long discountBps) {
        super(next);
        if (discountBps < 0 || discountBps > 10_000) {
            throw new IllegalArgumentException("discountBps must be in 0..10000, got " + discountBps);
        }
        this.discountBps = discountBps;
    }

    public long feeFor(long amount) {
        long inner = next.feeFor(amount);            // gọi vào trong đúng một lần
        long keep = 10_000 - discountBps;            // 5_000 => giữ 50%
        return (inner * keep + 5_000) / 10_000;      // rồi làm tròn nửa lên
    }
}

// Trần phí: không thu quá maxFee
class FeeCap extends FeeDecorator {
    private final long maxFee;

    FeeCap(PaymentFee next, long maxFee) {
        super(next);
        if (maxFee < 0) throw new IllegalArgumentException("maxFee must be >= 0");
        this.maxFee = maxFee;
    }

    public long feeFor(long amount) {
        return Math.min(next.feeFor(amount), maxFee);
    }
}`,
      hints: [
        'Mỗi decorator gọi {{next.feeFor(amount)}} đúng một lần, lưu vào biến cục bộ {{inner}} rồi mới áp phần của mình; gọi hai lần sẽ nhân đôi chi phí.',
        'Làm tròn nửa lên bằng số nguyên: với mẫu số 10.000 thì cộng 5.000 trước khi chia, ví dụ {{(inner * (10_000 - discountBps) + 5_000) / 10_000}}.',
        'Kiểm tra next khác null trong constructor của {{FeeDecorator}} bằng {{Objects.requireNonNull}}, và kiểm tra khoảng hợp lệ của tham số ngay trong constructor của từng decorator.',
      ],
      explain: `**Lời giải:** mỗi decorator gọi {{next.feeFor(amount)}} đúng một lần, lưu vào biến {{inner}}, rồi áp phép biến đổi của mình. {{BaseFee}} tính {{(amount * basisPoints + 5_000) / 10_000}} để làm tròn nửa lên hoàn toàn bằng số nguyên (không có sai số nhị phân như double), sau đó {{Math.max}} với {{minFee}}. {{PercentDiscount}} giữ lại {{10_000 - discountBps}} phần vạn của phí bên trong và làm tròn nửa lên: với phí 10.001 đ giảm 25% cho 7.500,75 đ nên thành 7.501 đ. {{FeeCap}} chỉ lấy {{Math.min}} với trần.

{{FeeDecorator}} giữ field {{next}} và kiểm tra null ngay lúc khởi tạo, nên lỗi lắp chuỗi sai nổ ngay tại chỗ {{new}} thay vì lúc gọi {{feeFor}}. Các constructor kiểm tra khoảng tham số (discountBps từ 0 tới 10.000) để cấu hình sai bị chặn sớm. Vì cả ba lớp đều hiện thực {{PaymentFee}}, chúng bọc lẫn nhau được: test lắp {{FeeCap(PercentDiscount(base, 50%), 15.000)}} ra 11.000 đ, còn đảo thứ tự {{PercentDiscount(FeeCap(base, 15.000), 50%)}} ra 7.500 đ. Client chỉ cầm biến kiểu {{PaymentFee}}, không cần biết chuỗi dài bao nhiêu.

### Lỗi hay gặp
- **Gọi {{next.feeFor}} nhiều lần** trong một decorator: nhân đôi chi phí và nhân đôi tác dụng phụ (log, metric, gọi API tỉ giá) của lớp trong; test bọc một {{PaymentFee}} giả có bộ đếm và khẳng định nó chỉ được gọi đúng một lần qua cả chuỗi.
- **Quên chuyển tiếp lời gọi**: decorator trả một công thức riêng mà không gọi {{next.feeFor(amount)}} thì mọi lớp bên trong bị bỏ qua; test thứ tự và ba decorator lồng nhau bắt lỗi này.
- **Dùng {{double}} để tính phí**: tính 1,1% của 11.500 đ bằng {{11_500 * 0.011}} ra 126.49999999999999 (0,011 không biểu diễn chính xác được ở hệ nhị phân), {{Math.round}} thành 126 thay vì 127; lệch 1 đồng làm đối soát báo chênh. Giữ toàn bộ phép tính bằng số nguyên (hoặc {{BigDecimal}} có {{RoundingMode}} rõ ràng).
- **Công thức giảm giá sai**: viết {{inner / 2}} cho giảm 50% là chia nguyên cắt bỏ phần lẻ (11.001 / 2 ra 5.500, trong khi làm tròn nửa lên phải là 5.501) và không dùng được cho tỉ lệ khác; dùng {{discountBps}} và mẫu số 10.000, nhớ cộng 5.000 để làm tròn nửa lên.
- **Không kiểm tra tham số ở constructor**: cấu hình discountBps âm hay lớn hơn 10.000 chỉ lộ ra khi có giao dịch, muộn và khó truy vết; fail fast ngay khi dựng chuỗi.
- **Bọc null**: không kiểm tra {{next}} dẫn tới {{NullPointerException}} sâu trong lời gọi; {{Objects.requireNonNull}} ở {{FeeDecorator}} gom việc kiểm tra về một chỗ.
- **Trộn trách nhiệm**: nhét if-else theo loại decorator vào {{FeeCap}} hay {{PercentDiscount}} phá mục tiêu; mỗi decorator chỉ biết một phép biến đổi và không phụ thuộc decorator khác.

Về tràn số: phép nhân {{inner * keep}} bằng long an toàn với phí giao dịch thông thường (tới cỡ 9 × 10^14 đồng trước khi tràn); nếu hệ thống xử lý số tiền lớn hơn nhiều thì dùng {{Math.multiplyExact}} để ném lỗi khi tràn hoặc chuyển sang {{BigDecimal}}.`,
    },
  ],
  check: [
    {
      q: 'Có 4 tính năng phụ độc lập, mỗi tính năng bật hoặc tắt (như giảm giá, trần phí, làm tròn, bảo hiểm). Nếu làm bằng kế thừa một lớp con cho mỗi tổ hợp thì cần tối đa bao nhiêu lớp (kể cả lớp gốc không bật tính năng nào)?',
      options: [
        '4 lớp',
        '8 lớp',
        '16 lớp',
        '5 lớp',
      ],
      answer: 2,
      explain: 'Mỗi tính năng có 2 trạng thái bật/tắt độc lập nên số tổ hợp là 2^4 = 16, kể cả tổ hợp không bật tính năng nào (lớp gốc). 4 là số tính năng, 5 là 4 + 1, 8 là 2^3 ứng với 3 tính năng. Với Decorator chỉ cần 1 lớp gốc và 4 lớp bọc, ghép chuỗi theo tổ hợp mong muốn lúc chạy.',
    },
    {
      q: 'Phí nền là 22.000 đ. Chuỗi decorator là {{new FeeCap(new PercentDiscount(base, 5_000), 15_000)}} (giảm 50%, trần 15.000). Kết quả {{feeFor}} là bao nhiêu?',
      options: [
        '7.500 đ',
        '11.000 đ',
        '15.000 đ',
        '10.000 đ',
      ],
      answer: 1,
      explain: 'Lời gọi đi từ lớp ngoài vào trong rồi kết quả trả ngược ra: BaseFee tính 22.000, PercentDiscount giảm 50% còn 11.000, FeeCap so với trần 15.000 và giữ 11.000. 7.500 đ là kết quả của thứ tự ngược lại (áp trần trước 15.000 rồi giảm 50%). 15.000 đ là trần nhưng phí sau giảm đã thấp hơn trần. 10.000 đ không ứng với phép tính nào ở đây.',
    },
    {
      q: 'Điều nào mô tả đúng khác biệt về ý định giữa Decorator và Proxy?',
      options: [
        'Decorator đổi interface của object, còn Proxy giữ nguyên interface',
        'Decorator luôn chỉ có một lớp bọc, còn Proxy luôn có nhiều lớp',
        'Proxy cộng dồn hành vi nghiệp vụ, còn Decorator kiểm soát quyền truy cập',
        'Cả hai cùng interface và cùng giữ tham chiếu tới object cùng kiểu, nhưng Decorator ghép nhiều lớp để thêm trách nhiệm, còn Proxy kiểm soát truy cập và thường do framework tạo',
      ],
      answer: 3,
      explain: 'Hai pattern giống cấu trúc nhưng khác ý định: Decorator thêm hành vi và client/cấu hình ghép chuỗi, Proxy kiểm soát truy cập (lười khởi tạo, quyền, cache, remote, transaction) và thường chỉ một lớp do framework sinh ra. Phương án đầu sai vì cả hai đều giữ interface (đổi interface là Adapter). Phương án hai sai vì Decorator xếp chồng nhiều lớp, Proxy thường một lớp. Phương án ba đảo ngược ý định của hai pattern.',
    },
    {
      q: 'Trong Java I/O, chuỗi {{new BufferedReader(new InputStreamReader(new GZIPInputStream(new FileInputStream(path))))}} được đóng bằng try-with-resources trên biến BufferedReader. Điều gì đúng về tài nguyên bên dưới?',
      options: [
        'Đóng lớp ngoài cùng gọi close() xuống chuyền qua từng wrapper tới FileInputStream, nên file được đóng, miễn là mỗi wrapper chuyển tiếp close() đúng',
        'Chỉ BufferedReader được đóng; FileInputStream vẫn mở và rò rỉ file descriptor cho tới khi JVM thoát',
        'GZIPInputStream tự đóng FileInputStream nhưng InputStreamReader thì không, nên phải đóng riêng InputStreamReader',
        'Try-with-resources không gọi close() trên wrapper mà chỉ giải phóng bộ đệm, nên phải tự gọi close thủ công',
      ],
      answer: 0,
      explain: 'Mỗi wrapper trong JDK hiện thực close() bằng cách đóng object bên trong, nên đóng lớp ngoài cùng sẽ đóng dây chuyền tới FileInputStream và giải phóng file descriptor. Phương án hai sai vì FileInputStream có được đóng. Phương án ba sai vì InputStreamReader cũng chuyển tiếp close() xuống stream bên dưới. Phương án cuối sai vì try-with-resources gọi close() trên biến khai báo (lớp ngoài cùng). Lưu ý: điều này chỉ đúng khi cả chuỗi đã dựng xong. Nếu constructor của GZIPInputStream ném lỗi (file không phải gzip) thì FileInputStream đã mở sẽ rò rỉ, nên an toàn nhất là khai báo từng lớp là một tài nguyên riêng. Bài học cho decorator tự viết: nếu override close(), phải chuyển tiếp xuống lớp trong.',
    },
  ],
  related: ['patterns-013', 'patterns-030', 'patterns-007', 'patterns-024'],
  tags: ['decorator', 'composition', 'fee-pipeline', 'wrapper-order', 'java-io'],
  refs: [
    { type: 'doc', title: 'Decorator Pattern', url: 'https://refactoring.guru/design-patterns/decorator', note: 'cấu trúc GoF, ví dụ wrapper và so sánh với Proxy, Adapter' },
    { type: 'doc', title: 'Java 17 API: FilterInputStream', url: 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/FilterInputStream.html', note: 'lớp decorator cơ sở trong java.io, giữ field in và chuyển tiếp lời gọi' },
  ],
},
{
  id: 'lesson-patterns-019',
  track: 'patterns',
  order: 19,
  title: 'Template Method: lớp cha khoá khung thuật toán (validate → xử lý → ghi log), lớp con chỉ điền bước hook — và khi nào nên đổi sang Strategy',
  level: 'senior',
  minutes: 30,
  goals: [
    'Nhận ra khung thuật toán lặp lại ở nhiều class và tách các bước biến đổi thành abstract method hoặc hook, giữ thứ tự cố định trong một template method final',
    'Phân biệt abstract step (bắt buộc) với hook (có thân mặc định, tuỳ chọn override) và giải thích vì sao template method nên final',
    'So sánh Template Method (kế thừa) với Strategy (composition), nhận biết dấu hiệu kế thừa sâu và fragile base class để tránh',
    'Cài đặt khung xử lý báo cáo validate → process → log bằng Java 17 thuần và kiểm soát thứ tự bước bằng test',
  ],
  body: `**Tóm tắt:** Template Method (mẫu phương thức mẫu) là mẫu thiết kế hành vi (behavioral pattern) trong đó **lớp cha định nghĩa khung thuật toán gồm các bước theo thứ tự cố định**, còn lớp con chỉ điền hoặc tuỳ biến từng bước. Khung nằm trong một method thường được đánh dấu {{final}} để không ai đổi được thứ tự; các bước biến đổi là method trừu tượng (bắt buộc lớp con cài đặt) hoặc hook (có thân mặc định, lớp con muốn thì override). Nhờ vậy logic chung chỉ viết một lần, còn phần khác nhau vẫn tách riêng được từng class.

Ví dụ đời thường: quy trình pha một ly cà phê của chuỗi quán: lấy ly → cho nguyên liệu → pha bằng nước nóng → rót ra cốc → thêm gia vị. Hai bước giữa và cuối khác nhau giữa cà phê đen, latte hay cappuccino, nhưng thứ tự chung thì không đổi. Quán viết một "công thức khung" duy nhất; mỗi loại đồ uống chỉ mô tả phần nguyên liệu và gia vị của mình.

Thuật ngữ dùng trong bài:
- **Abstract class**: lớp trừu tượng không tạo object trực tiếp được, dùng làm lớp cha để lớp con kế thừa.
- **Template method**: method trong lớp cha mô tả khung thuật toán, gọi lần lượt các bước.
- **Abstract step**: method trừu tượng bắt buộc lớp con phải cài đặt, nếu quên thì không biên dịch được.
- **Hook**: method có cài đặt mặc định (ví dụ rỗng hoặc kiểm tra cơ bản); lớp con **có thể** override khi cần. Tiếng Việt hay gọi là "điểm móc".
- **Fragile base class**: hiện tượng sửa lớp cha làm lớp con hỏng ngầm, điển hình của kế thừa sâu.

### Vấn đề: khung thuật toán bị chép sang nhiều class

Đội báo cáo của công ty hư cấu cần xuất báo cáo ra CSV, PDF và Excel. Mỗi class tự viết đủ các bước:

~~~java
class CsvReportJob {
    List<String> run(List<String> input) {
        // 1. validate
        // 2. transform sang định dạng CSV
        // 3. log kết quả
        return result;
    }
}
class PdfReportJob {
    List<String> run(List<String> input) {
        // 1. validate   (chép lại)
        // 2. transform sang PDF
        // 3. log kết quả (chép lại)
        return result;
    }
}
~~~

Mùi code ở đây không nằm ở từng bước, mà ở **thứ tự và quy tắc chung** bị nhân bản:
- Thêm một bước mới (ví dụ che thông tin cá nhân sau validate) phải sửa cả ba class; quên một class là có luồng dữ liệu đi vòng qua bước kiểm tra.
- Thứ tự bước có thể lệch nhau giữa các class (class A log trước khi transform, class B log sau) mà không ai phát hiện.
- Quy tắc bất biến như "không bao giờ xử lý dữ liệu chưa validate" hay "luôn ghi log" chỉ là quy ước miệng, không có gì cưỡng chế.

### Cấu trúc: lớp cha giữ khung, lớp con điền các bước

~~~flow
title: Template Method — khung ReportPipeline
dir: TB
client((Job scheduler)) -> run[run: final, khung cố định]
run -> val[validate: hook mặc định]
run -> proc[process: abstract, bắt buộc]
run -> log[log: hook mặc định]
proc --> csv[CsvReportPipeline]
proc --> pdf[PdfReportPipeline]
~~~

Hai vai trò theo GoF:
- **AbstractClass** ({{ReportPipeline}}): khai báo template method {{run}} và các method bước {{validate}}, {{process}}, {{log}}. Nó biết thuật toán tổng thể nhưng không biết chi tiết từng bước.
- **ConcreteClass** ({{CsvReportPipeline}}, {{PdfReportPipeline}}): override các bước cần khác. Chúng chỉ cài đặt từng bước, không quyết định thứ tự.

~~~java
abstract class ReportPipeline {
    // Template method: khung cố định, con không được đổi thứ tự
    final List<String> run(List<String> input) {
        List<String> validated = validate(input);   // bước 1
        List<String> processed = process(validated); // bước 2
        log(processed);                             // bước 3
        return processed;
    }

    // Hook: có thân mặc định, lớp con có thể override để thêm luật riêng
    protected List<String> validate(List<String> input) {
        if (input == null) throw new IllegalArgumentException("input is null");
        List<String> cleaned = new ArrayList<>();
        for (String row : input) {
            if (row == null) continue;
            String trimmed = row.trim();
            if (!trimmed.isEmpty()) cleaned.add(trimmed);
        }
        if (cleaned.isEmpty()) throw new IllegalArgumentException("report has no rows");
        return cleaned;
    }

    // Abstract step: bắt buộc lớp con cài đặt
    protected abstract List<String> process(List<String> rows);

    // Hook tuỳ chọn: mặc định không làm gì
    protected void log(List<String> rows) { }
}

class CsvReportPipeline extends ReportPipeline {
    private final List<String> logged = new ArrayList<>();
    List<String> loggedRows() { return List.copyOf(logged); }

    @Override
    protected List<String> process(List<String> rows) {
        List<String> out = new ArrayList<>();
        for (String row : rows) out.add("CSV|" + row);
        return out;
    }

    @Override
    protected void log(List<String> rows) {
        logged.addAll(rows);   // ghi log kết quả đã xử lý, không phải dữ liệu thô
    }
}
~~~

### Từng bước hoạt động

~~~seq
title: Chạy một báo cáo CSV
actors: Scheduler | ReportPipeline | CsvReportPipeline
Scheduler -> ReportPipeline: run(input)
ReportPipeline -> ReportPipeline: validate(input) (hook)
ReportPipeline -> CsvReportPipeline: process(rows) (override)
CsvReportPipeline --> ReportPipeline: rows đã biến đổi
ReportPipeline -> CsvReportPipeline: log(rows) (override)
ReportPipeline --> Scheduler: processed rows
~~~

1. Scheduler gọi {{run(input)}} trên biến kiểu {{ReportPipeline}}. Method {{run}} là {{final}} nên không class con nào override được khung này.
2. {{run}} gọi {{validate(input)}}. Đây là **dynamic dispatch** của Java: JVM chọn bản cài đặt dựa trên object thực tế lúc chạy. Nếu lớp con không override, bản mặc định của lớp cha chạy (trim, bỏ dòng trống, chặn input rỗng).
3. Kết quả validate được truyền vào {{process}}. Vì {{process}} là abstract, mỗi lớp con buộc phải có bản riêng; nếu lớp mới quên, compiler báo lỗi ngay.
4. {{log}} nhận **kết quả đã xử lý**. Lớp con không override thì hook rỗng chạy, không lỗi.
5. {{run}} trả về kết quả {{process}} cho người gọi.

Cơ chế này được gọi là **Hollywood principle** ("đừng gọi chúng tôi, chúng tôi sẽ gọi bạn"): lớp con không tự điều phối luồng, nó chỉ cung cấp các mảnh ghép; lớp cha mới là nơi gọi từng mảnh theo đúng thứ tự.

### Abstract step hay hook? Vì sao template method nên final?

**Abstract step** phù hợp khi mọi lớp con **bắt buộc** phải có hành vi khác nhau, ví dụ {{process}} chuyển dữ liệu sang định dạng xuất. Compiler là hàng rào: thêm một abstract step mới buộc mọi lớp con cập nhật (ồn ào nhưng an toàn, không bỏ sót).

**Hook** phù hợp khi đa số lớp con dùng hành vi mặc định và chỉ vài class cần thay đổi, ví dụ {{log}}, hoặc {{validate}} đa số dùng kiểm tra chung, class đặc biệt override và gọi {{super.validate}} rồi thêm luật riêng. Lưu ý ngược lại: nếu hook có thân quan trọng (như {{validate}}) mà lớp con override **không gọi** {{super.validate}}, nó vô tình bỏ mất kiểm tra mặc định — hãy ghi rõ trong javadoc hoặc tách thành {{final validate}} gọi hook nhỏ hơn {{doValidate}}.

Đánh dấu {{final}} cho template method để bảo vệ **bất biến của khung**:
- Không ai override {{run}} để bỏ bước validate hay đảo thứ tự log.
- Yêu cầu kiểm toán (audit) hay bảo mật, ví dụ luôn che dữ liệu cá nhân trước khi ghi log, được cưỡng chế bởi compiler thay vì dựa vào kỷ luật con người.
- Lớp con chỉ có thể tác động qua các bước được thiết kế sẵn, nên hành vi dễ dự đoán và test hơn.

Lưu ý với Spring: proxy CGLIB là một lớp con được sinh lúc chạy, nên không override được method {{final}}. Spring Boot (từ 2.x, gồm cả 3.x và 4.x) mặc định dùng proxy CGLIB ngay cả khi bean có interface ({{spring.aop.proxy-target-class=true}}); Spring Framework thuần chỉ dùng CGLIB khi bean không hiện thực interface nào. Hệ quả: {{@Transactional}} đặt trên một template method {{final}} bị bỏ qua mà không báo lỗi. Tệ hơn, lời gọi method {{final}} chạy thẳng trên object proxy chứ không chuyển tới bean thật; field của object proxy (kể cả dependency được tiêm) đều là {{null}}, nên nếu method final đọc field thì dễ gặp {{NullPointerException}} khó hiểu. Đặt transaction ở service gọi vào template method, hoặc tách template method và method giao dịch thành hai bean riêng.

### Kế thừa sâu và fragile base class: khi nào Template Method phản tác dụng

Template Method phụ thuộc vào kế thừa, nên nó thừa hưởng mọi điểm yếu của kế thừa:

- **Lớp cha gọi method overridable trong constructor**: constructor lớp cha chạy trước khi field của lớp con được khởi tạo. Nếu constructor gọi {{validate}} hay {{process}} (đã bị lớp con override), bản override chạy trên field còn {{null}} hoặc 0 → lỗi rất khó hiểu. Quy tắc: constructor chỉ nên gọi method {{private}} hoặc {{final}} không phụ thuộc state lớp con.
- **Fragile base class**: lớp cha thêm một lời gọi tới hook cũ vào giữa khung, hoặc đổi thứ tự gọi, làm lớp con đang chạy ổn bỗng sai mà không sửa gì ở lớp con. Ví dụ lớp cha đổi để gọi {{log}} trước {{process}} cho "đẹp log", class con giả định log nhận kết quả đã xử lý bị vỡ.
- **Kế thừa sâu nhiều tầng**: A → B → C, muốn biết lời gọi {{process}} chạy bản nào phải lần theo cả cây; lớp giữa thêm state, lớp dưới override không gọi {{super}} làm mất hành vi lớp giữa. Debug stack sâu, khó suy luận.
- **Đơn kế thừa**: một lớp con không thể vừa theo khung {{ReportPipeline}} vừa theo khung {{AuditableJob}} khác; muốn ghép hai trách nhiệm phải dùng composition.
- **Phụ thuộc protected API**: nhiều field/method {{protected}} biến lớp cha thành hợp đồng nội bộ khó đổi; đổi một field protected có thể phá lớp con ở nơi khác.

Hệ quả: **ưu tiên khung mỏng, ít bước, hook nhỏ**; nếu thấy mình override gần hết method hoặc cần kế thừa 3 tầng, đó là tín hiệu nên đổi sang composition.

### Template Method hay Strategy?

| Tiêu chí | Template Method | Strategy |
|---|---|---|
| Cơ chế | Kế thừa (IS-A): lớp con là một biến thể của khung | Composition (HAS-A): Context giữ một object chiến lược |
| Thời điểm chọn | Cố định theo class, chọn lúc biên dịch/tạo object | Chọn lúc chạy, tiêm vào hoặc tra registry theo request |
| Cái gì cố định | Khung và thứ tự các bước | Không bắt buộc khung; toàn bộ thuật toán thay được |
| Ghép nhiều biến thể | Khó: Java đơn kế thừa, muốn kết hợp phải thêm tầng | Dễ: bọc, ghép, hoán đổi từng phần độc lập |
| Test | Phải tạo lớp con (hoặc anonymous class) để kiểm từng bước | Truyền fake/mock strategy vào Context, test cô lập hơn |
| Thêm bước mới | Sửa lớp cha; abstract step làm mọi lớp con phải cập nhật | Thêm decorator hoặc strategy mới, không sửa class cũ |
| Ví dụ | HttpServlet.service gọi doGet/doPost; ReportPipeline | Comparator; FeePolicy theo kênh thanh toán |

Không phải chọn một trong hai một cách tuyệt đối. Thiết kế tốt hay **kết hợp**: Template Method giữ vòng đời và thứ tự (mở tài nguyên, validate, transaction, đóng tài nguyên), còn bước biến đổi được giao cho một Strategy tiêm từ ngoài. {{JdbcTemplate}} của Spring làm đúng như vậy: method {{execute}} cố định việc lấy connection, tạo statement, chạy, dịch {{SQLException}} và giải phóng tài nguyên; phần biến đổi (gắn tham số, đọc từng dòng) là các callback {{PreparedStatementCreator}}, {{RowMapper}}, {{ResultSetExtractor}} do người dùng truyền vào.

Quy tắc chọn nhanh:
- **Khung nhiều bước cố định, phần lớn code dùng chung, ít biến thể rõ ràng** → Template Method. Ví dụ luồng nhập báo cáo có validate, xử lý, log; các định dạng chỉ khác bước biến đổi.
- **Biến thể độc lập, có thể kết hợp hoặc đổi theo request/cấu hình** → Strategy (hoặc Decorator nếu cộng dồn theo chiều sâu).
- **Chỉ có một implementation** → đừng tạo abstract class; viết một hàm bình thường, khi nào xuất hiện biến thể thứ hai hãy tách.
- **Các bước biến đổi gần như toàn bộ thuật toán** → Template Method chỉ còn cái vỏ rỗng, dùng Strategy/composition gọn hơn.

### Trong JDK và Spring

- **{{HttpServlet.service(HttpServletRequest, HttpServletResponse)}}** (Jakarta Servlet API): method này là template method — cố định việc nhận request rồi điều phối theo HTTP method tới {{doGet}}, {{doPost}}, {{doPut}}, {{doDelete}}… Lớp con override các method {{doXxx}}. Đừng override {{service}} trừ khi thật sự hiểu mình đang làm gì.
- **{{AbstractApplicationContext.refresh()}}** của Spring Framework 6: khung khởi động context theo thứ tự cố định (chuẩn bị refresh, nạp bean factory, gọi BeanFactoryPostProcessor, đăng ký BeanPostProcessor, khởi tạo bean singleton, hoàn tất refresh). Nhiều bước là {{protected}} hook để lớp con như web context hay reactive context override (ví dụ {{onRefresh}}, {{postProcessBeanFactory}}).
- **{{JdbcTemplate}}**: như đã nói ở trên, khung vòng đời JDBC ở lớp cha, callback là Strategy.
- **{{InputStream.read(byte[], int, int)}}**: bản mặc định có vòng lặp gọi method trừu tượng {{read()}} cho tới khi đọc đủ hoặc hết stream; lớp con chỉ cài đặt {{read()}} đọc một byte.

### Bẫy production hay gặp

- **Template method không {{final}}**: lớp con override để "tối ưu" hoặc "tạm bỏ bước" trong lúc hotfix, bất biến kiểm toán hay validate biến mất âm thầm. Hãy để {{final}} và viết test khẳng định thứ tự các bước.
- **Hook bị override mà không gọi {{super}}**: ví dụ class con override {{validate}} chỉ kiểm tra luật riêng, quên kiểm tra cơ bản (null, dòng trống) của lớp cha. Ghi rõ hợp đồng, hoặc tách khung {{final}} gọi các hook nhỏ để không thể vô tình bỏ sót.
- **Gọi hook overridable trong constructor**: field lớp con chưa khởi tạo, bản override chạy với giá trị mặc định của kiểu (null/0) và ném lỗi khó lần. Chỉ gọi method final hoặc private trong constructor.
- **Quá nhiều abstract step**: mỗi lớp con phải viết nhiều method rỗng hoặc ném {{UnsupportedOperationException}} cho bước không dùng. Tách bước không bắt buộc thành hook có mặc định; giữ số bước nhỏ.
- **Lớp cha phình to thành "god base class"**: nhét mọi khung của mọi nghiệp vụ vào một lớp cha chung để "tái sử dụng". Lớp con kéo theo cả đống dependency không dùng; hãy mỗi khung một abstract class mỏng hoặc dùng composition.
- **Kế thừa sâu 3–4 tầng**: khó biết bản override nào chạy, thêm field protected dễ vỡ; dừng ở 1 tầng cha + lớp con, hoặc đổi sang Strategy/callback.
- **Không test thứ tự**: chỉ test từng lớp con mà không test rằng khung chạy validate trước process rồi mới log. Một thay đổi trong lớp cha đảo thứ tự sẽ lọt ra production.
- **Đặt transaction/annotation lên method final**: như đã nói, CGLIB không proxy method final; transaction bị bỏ qua mà không có lỗi rõ ràng. Đặt ở tầng gọi vào.

Ví dụ đời thực (công ty hư cấu): sàn **TradeLua** xuất báo cáo đối soát đêm ra CSV, PDF, Excel. Ba class mỗi class chép 60 dòng khung (validate, transform, log). Khi kiểm toán yêu cầu thêm bước "che số điện thoại" ngay sau validate, dev sửa CSV và PDF, quên class Excel vì nó nằm ở module export riêng. Bốn đêm sau, báo cáo Excel gửi đối tác chứa số điện thoại thật của 7.400 dòng (4 đêm × 1.850 dòng), hệ thống không có lỗi nào vì code vẫn chạy đúng theo lớp đó. Xử lý: tách khung thành {{ReportPipeline}} với {{run}} là {{final}} gọi {{validate}} (hook) → che dữ liệu → {{process}} (abstract) → {{log}} (hook). Bước che dữ liệu là một method {{private}} do {{run}} gọi ngay sau {{validate}}, không đặt trong hook {{validate}}, nên lớp con override {{validate}} mà quên gọi {{super}} cũng không bỏ được bước này. Ba class giảm còn mỗi class khoảng 15 dòng chỉ cài {{process}} và {{log}}. Lần thêm bước kiểm tra tiếp theo chỉ sửa một file và có test khẳng định thứ tự bước; không lặp lại sự cố.

### Liên hệ phỏng vấn

Trả lời mẫu (khoảng 60–90 giây): "Template Method dùng khi nhiều class có chung một khung thuật toán theo thứ tự cố định, chỉ khác vài bước. Tôi đưa khung đó lên lớp cha thành một method final, ví dụ run() gọi validate rồi process rồi log; các bước bắt buộc là abstract để compiler nhắc lớp con cài đặt, các bước tuỳ chọn là hook có thân mặc định. Lớp cha là nơi duy nhất quyết định thứ tự, nên invariant như luôn validate trước khi xử lý được cưỡng chế, và lớp con không thể bỏ bước bằng cách override run(). Tôi so với Strategy: Strategy dùng composition, ghép một đối tượng chiến lược vào Context và đổi được lúc chạy, còn Template Method dùng kế thừa nên cố định theo class. Thực tế tôi hay kết hợp cả hai: khung vòng đời dùng Template Method, phần biến đổi giao cho Strategy callback, giống JdbcTemplate với RowMapper. Tôi tránh Template Method khi chỉ có một implementation, khi các bước biến đổi gần như toàn bộ thuật toán, hoặc khi cây kế thừa sâu vì dễ gặp fragile base class; và không bao giờ để lớp cha gọi hook overridable trong constructor."

Interviewer hay hỏi tiếp:
- Vì sao template method nên final? Để lớp con không đổi thứ tự hay bỏ bước kiểm tra/audit; bất biến khung do lớp cha bảo vệ.
- Làm sao test template method? Test qua các lớp con thật hoặc anonymous class override hook, kiểm tra cả kết quả lẫn thứ tự gọi; với hook kiểm tra có thể truyền recorder.
- Hook khác abstract method thế nào? Abstract bắt buộc cài đặt lúc biên dịch; hook có mặc định và lớp con tuỳ chọn override.
- Khi nào đổi sang Strategy? Khi biến thể độc lập, cần đổi theo request/cấu hình, cần ghép nhiều hành vi, hoặc cây kế thừa bắt đầu sâu và khó theo dõi.

> Senior tip: Template Method là pattern "ngầm" nhiều nhất trong framework: bạn gặp nó mỗi khi override {{doGet}} của servlet hay {{onRefresh}} của Spring. Khi tự viết, hãy giữ khung chỉ vài bước, đánh dấu {{final}}, và kiểm tra xem có đang ép lớp con kế thừa cả đống thứ không cần hay không. Nếu câu trả lời là có, hãy đổi phần biến đổi thành Strategy/callback và giữ kế thừa chỉ cho khung mỏng. Một dấu hiệu tốt: thêm định dạng báo cáo mới chỉ cần thêm một class nhỏ, không sửa lớp cha hay các định dạng cũ.`,
  exercises: [
    {
      title: 'Khung xử lý báo cáo validate → process → log: Template Method final với hook mặc định và abstract step',
      prompt: `Hãy cài đặt khung xử lý báo cáo dạng văn bản bằng Java thuần.

Lớp trừu tượng {{ReportPipeline}} có:
- {{final List<String> run(List<String> input)}}: template method cố định thứ tự: gọi {{validate(input)}} lấy danh sách đã làm sạch, truyền cho {{process}} lấy kết quả, gọi {{log}} với kết quả đã xử lý, rồi trả về kết quả của {{process}}. Nếu {{validate}} ném lỗi thì lỗi đó lan ra người gọi, còn {{process}} và {{log}} không được chạy.
- {{protected List<String> validate(List<String> input)}} (hook mặc định): nếu input là null ném {{IllegalArgumentException}}; bỏ các phần tử null; trim từng dòng và bỏ dòng rỗng; nếu sau khi làm sạch không còn dòng nào thì ném {{IllegalArgumentException}}. Trả về danh sách mới đã làm sạch, không sửa danh sách gốc.
- {{protected abstract List<String> process(List<String> rows)}}: bước biến đổi bắt buộc lớp con cài đặt.
- {{protected void log(List<String> rows)}} (hook tuỳ chọn): mặc định không làm gì.

Lớp {{CsvReportPipeline extends ReportPipeline}} có:
- {{process}}: biến mỗi dòng đã validate thành {{"CSV|" + dòng}} (ví dụ "alpha" thành "CSV|alpha"), giữ nguyên thứ tự.
- {{log}}: ghi lại các dòng đã xử lý vào danh sách nội bộ; {{List<String> loggedRows()}} trả bản sao bất biến của danh sách đó.

Test sẽ tạo anonymous subclass để kiểm tra thứ tự validate → process → log, override validate có gọi {{super.validate}}, và kiểm tra {{run}} là {{final}} bằng reflection. Có 7 test case.`,
      starter: `abstract class ReportPipeline {
    // Template method: giữ đúng thứ tự validate -> process -> log
    final List<String> run(List<String> input) {
        throw new UnsupportedOperationException("TODO");
    }

    // Hook mặc định: làm sạch input, ném lỗi nếu không còn dòng nào
    protected List<String> validate(List<String> input) {
        throw new UnsupportedOperationException("TODO");
    }

    // Abstract step: bắt buộc lớp con cài đặt
    protected abstract List<String> process(List<String> rows);

    // Hook tuỳ chọn: mặc định không làm gì
    protected void log(List<String> rows) {
        throw new UnsupportedOperationException("TODO");
    }
}

class CsvReportPipeline extends ReportPipeline {
    private final List<String> logged = new ArrayList<>();

    List<String> loggedRows() {
        return List.copyOf(logged);
    }

    @Override
    protected List<String> process(List<String> rows) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override
    protected void log(List<String> rows) {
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
    static <T extends Throwable> T expect(Class<T> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return type.cast(t);
            throw new AssertionError("expected " + type.getSimpleName() + " got " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName() + " but nothing was thrown");
    }
    static ReportPipeline passThrough() {
        return new ReportPipeline() {
            @Override protected List<String> process(List<String> rows) { return new ArrayList<>(rows); }
        };
    }
    public static void main(String[] args) {
        check("default validate trims rows and drops blank ones", () -> {
            eq(Arrays.asList("alpha", "beta"),
                    passThrough().run(Arrays.asList("  alpha  ", null, "", "   ", "beta")));
            List<String> input = new ArrayList<>(Arrays.asList(" a ", " b "));
            passThrough().run(input);
            eq(Arrays.asList(" a ", " b "), input);
        });
        check("default validate rejects null or empty input", () -> {
            expect(IllegalArgumentException.class, () -> passThrough().run(null));
            expect(IllegalArgumentException.class, () -> passThrough().run(Collections.emptyList()));
            expect(IllegalArgumentException.class, () -> passThrough().run(Arrays.asList("  ", null)));
        });
        check("csv pipeline transforms validated rows and logs processed result", () -> {
            CsvReportPipeline p = new CsvReportPipeline();
            eq(Arrays.asList("CSV|alpha", "CSV|beta"), p.run(Arrays.asList(" alpha ", "", "beta")));
            eq(Arrays.asList("CSV|alpha", "CSV|beta"), p.loggedRows());
        });
        check("subclass can override validate and extend via super", () -> {
            ReportPipeline p = new ReportPipeline() {
                @Override protected List<String> validate(List<String> input) {
                    List<String> rows = super.validate(input);
                    for (String row : rows) {
                        if (row.startsWith("BAD")) throw new IllegalArgumentException("bad row: " + row);
                    }
                    return rows;
                }
                @Override protected List<String> process(List<String> rows) { return new ArrayList<>(rows); }
            };
            eq(Arrays.asList("ok"), p.run(Arrays.asList(" ok ", "  ")));
            expect(IllegalArgumentException.class, () -> p.run(Arrays.asList("ok", "BAD row")));
        });
        check("steps always run in validate, process, log order", () -> {
            List<String> events = new ArrayList<>();
            ReportPipeline p = new ReportPipeline() {
                @Override protected List<String> validate(List<String> input) {
                    List<String> rows = super.validate(input);
                    events.add("validate");
                    return rows;
                }
                @Override protected List<String> process(List<String> rows) {
                    events.add("process");
                    List<String> out = new ArrayList<>();
                    for (String row : rows) out.add(row.toUpperCase());
                    return out;
                }
                @Override protected void log(List<String> rows) {
                    events.add("log:" + rows.size());
                }
            };
            eq(Arrays.asList("ONE", "TWO"), p.run(Arrays.asList("one", "two")));
            eq(Arrays.asList("validate", "process", "log:2"), events);
            expect(IllegalArgumentException.class, () -> p.run(Arrays.asList("  ")));
            eq(Arrays.asList("validate", "process", "log:2"), events);
        });
        check("log is an optional hook: no override still works", () -> {
            eq(Arrays.asList("x"), passThrough().run(Arrays.asList("x")));
        });
        check("template method run() is final", () -> {
            try {
                java.lang.reflect.Method m = ReportPipeline.class.getDeclaredMethod("run", List.class);
                if (!java.lang.reflect.Modifier.isFinal(m.getModifiers())) {
                    throw new AssertionError("ReportPipeline.run must be final");
                }
            } catch (NoSuchMethodException e) {
                throw new AssertionError("ReportPipeline.run is missing", e);
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `abstract class ReportPipeline {
    // Template method: giữ đúng thứ tự validate -> process -> log
    final List<String> run(List<String> input) {
        List<String> validated = validate(input);
        List<String> processed = process(validated);
        log(processed);
        return processed;
    }

    // Hook mặc định: làm sạch input, ném lỗi nếu không còn dòng nào
    protected List<String> validate(List<String> input) {
        if (input == null) {
            throw new IllegalArgumentException("input is null");
        }
        List<String> cleaned = new ArrayList<>();
        for (String row : input) {
            if (row == null) continue;
            String trimmed = row.trim();
            if (!trimmed.isEmpty()) cleaned.add(trimmed);
        }
        if (cleaned.isEmpty()) {
            throw new IllegalArgumentException("report has no rows");
        }
        return cleaned;
    }

    // Abstract step: bắt buộc lớp con cài đặt
    protected abstract List<String> process(List<String> rows);

    // Hook tuỳ chọn: mặc định không làm gì
    protected void log(List<String> rows) {
    }
}

class CsvReportPipeline extends ReportPipeline {
    private final List<String> logged = new ArrayList<>();

    List<String> loggedRows() {
        return List.copyOf(logged);
    }

    @Override
    protected List<String> process(List<String> rows) {
        List<String> out = new ArrayList<>();
        for (String row : rows) {
            out.add("CSV|" + row);
        }
        return out;
    }

    @Override
    protected void log(List<String> rows) {
        logged.addAll(rows);
    }
}`,
      hints: [
        '{{run}} chỉ là ba dòng theo đúng thứ tự: gọi {{validate}}, truyền kết quả vào {{process}}, gọi {{log}} với kết quả đã xử lý, rồi trả kết quả đó. Đánh dấu {{final}} để khung không bị override.',
        'Trong {{validate}} đừng sửa danh sách đầu vào: tạo {{new ArrayList<>()}}, duyệt từng phần tử, bỏ null, dùng {{trim()}} và bỏ dòng rỗng; cuối cùng nếu danh sách rỗng thì ném {{IllegalArgumentException}}.',
        'Hook {{log}} mặc định để thân rỗng; {{CsvReportPipeline}} override {{process}} (thêm tiền tố "CSV|") và {{log}} (cộng dồn vào danh sách riêng) rồi trả bản sao bằng {{List.copyOf}}.',
      ],
      explain: `**Lời giải:** {{ReportPipeline.run}} là template method {{final}}: gọi {{validate}}, rồi {{process}}, rồi {{log}} và trả về kết quả {{process}}. Vì {{run}} là {{final}}, lớp con không thể đổi thứ tự hay bỏ bước; chúng chỉ điền vào các bước mà khung gọi. {{validate}} là hook mặc định: kiểm tra null, bỏ phần tử null, trim và bỏ dòng trống, nếu rỗng thì ném {{IllegalArgumentException}}, và trả về danh sách mới để không sửa input của người gọi. Lớp con muốn thêm luật thì override {{validate}}, gọi {{super.validate(input)}} rồi kiểm tra thêm.

{{process}} là abstract step nên compiler bắt mọi lớp con phải cài đặt; {{CsvReportPipeline.process}} biến mỗi dòng thành {{"CSV|" + dòng}}. {{log}} là hook tuỳ chọn: lớp cha để thân rỗng, nên một subclass không quan tâm log vẫn chạy {{run}} bình thường; {{CsvReportPipeline}} override để cộng dồn các dòng đã xử lý vào danh sách và {{loggedRows}} trả {{List.copyOf}} để người ngoài không sửa được nội bộ. Thứ tự {{validate}} → {{process}} → {{log}} được test bằng một subclass ghi lại sự kiện vào danh sách; {{loggedRows}} nhận kết quả đã xử lý chứ không phải dữ liệu thô, chứng tỏ log chạy sau process.

### Lỗi hay gặp
- **Quên đánh dấu {{run}} là {{final}}**: test reflection bắt lỗi này; nếu không final, lớp con có thể override để bỏ validate hoặc log, phá bất biến của khung.
- **Để hook {{log}} mặc định vẫn ném lỗi** (quên xoá dòng TODO): {{log}} là hook tuỳ chọn, mặc định phải không làm gì; ném {{UnsupportedOperationException}} biến nó thành abstract step giả, subclass đơn giản không chạy được.
- **Sửa trực tiếp danh sách input trong {{validate}}**: người gọi bị thay đổi dữ liệu ngoài ý muốn (test kiểm tra list gốc không đổi). Luôn tạo list mới.
- **Bỏ sót null hoặc dòng chỉ có khoảng trắng**: {{row.trim().isEmpty()}} phải chạy sau khi kiểm tra {{row == null}}, và input/danh sách rỗng phải ném {{IllegalArgumentException}} như mô tả.
- **Override {{validate}} mà không gọi {{super.validate}}**: mất luôn việc trim và chặn danh sách rỗng của lớp cha; test override kiểm tra bằng cách gọi {{super.validate}} rồi thêm luật.
- **Gọi {{log}} trước {{process}} hoặc truyền dữ liệu thô cho {{log}}**: log sẽ ghi số liệu chưa biến đổi, sai dấu vết kiểm toán; test thứ tự và {{loggedRows}} bắt được.
- **Làm {{process}} trả về chính list đầu vào**: hai lớp gọi nhau có thể sửa chung một list; trả về list mới cho an toàn.

Nhớ giới hạn của mẫu này: nếu bước biến đổi phải đổi theo từng request hay ghép nhiều biến thể độc lập, hãy tách {{process}} thành Strategy tiêm vào thay vì tạo mỗi biến thể một subclass.`,
    },
  ],
  check: [
    {
      q: 'Vì sao template method {{run}} nên được đánh dấu {{final}}?',
      options: [
        'Để lớp con không override được khung, không đổi thứ tự hay bỏ bước validate/ghi log mà lớp cha bảo đảm',
        'Để tăng tốc độ gọi method nhờ JIT biết không có override',
        'Vì Java bắt buộc mọi method gọi method trừu tượng đều phải final',
        'Để cho phép lớp con override {{run}} nhưng vẫn gọi được {{super.run}}',
      ],
      answer: 0,
      explain: 'Mục đích chính là bảo vệ bất biến của khung: lớp cha cố định thứ tự các bước và các bước bắt buộc, lớp con chỉ cung cấp phần biến đổi qua hook/abstract step. Lý do hiệu năng không đứng vững: HotSpot JIT tự phân tích cây class đang nạp (class hierarchy analysis) và inline được method không bị override dù không có final, nên final không phải lý do thiết kế ở đây. Java không bắt buộc final cho template method; nhiều khung để non-final nhưng khi đó lớp con có thể phá thứ tự. Nếu final thì lớp con không thể override {{run}} để gọi {{super.run}}, nên phương án cuối sai.',
    },
    {
      q: 'Trong {{ReportPipeline}}, {{process}} là abstract còn {{log}} có thân rỗng. Điều gì đúng?',
      options: [
        'Lớp con bắt buộc cài đặt cả hai method',
        'Lớp con không cần cài {{process}} vì lớp cha có thể tự xử lý',
        'Lớp con bắt buộc cài {{process}} (nếu không sẽ không biên dịch), còn {{log}} là hook tuỳ chọn có thể override hoặc bỏ qua',
        '{{log}} cũng là abstract step nên subclass nào không override sẽ ném lỗi lúc chạy',
      ],
      answer: 2,
      explain: 'Abstract method bắt buộc lớp con cài đặt, nếu thiếu thì lỗi biên dịch — đó là lý do {{process}} được chọn làm abstract step. {{log}} có thân mặc định (rỗng) nên là hook: subclass không override vẫn chạy bình thường, subclass nào cần ghi log thì override. Lớp cha không tự xử lý thay {{process}} được vì nó không biết định dạng cụ thể. Hook mặc định không ném lỗi lúc chạy.',
    },
    {
      q: 'Một khung xử lý đơn hàng có 5 bước cố định theo thứ tự (kiểm tra giỏ, giữ kho, tính phí, thu tiền, xác nhận). Bước thu tiền khác nhau theo kênh thanh toán và phải chọn theo từng request. Thiết kế hợp lý nhất là gì?',
      options: [
        'Tạo 4 subclass, mỗi subclass chép 5 bước và chỉ khác bước thu tiền',
        'Đưa toàn bộ 5 bước vào một method với chuỗi if-else theo kênh thanh toán',
        'Bỏ lớp cha, mỗi kênh thanh toán viết một class riêng hoàn toàn độc lập, kể cả phần lặp lại 4 bước kia',
        'Dùng Template Method cho khung 5 bước, đánh dấu final, và đưa bước thu tiền thành Strategy được tiêm/chọn theo request',
      ],
      answer: 3,
      explain: 'Khung 5 bước cố định và dùng chung phần lớn logic nên Template Method hợp lý; phần biến đổi độc lập và đổi theo từng request thì Strategy là lựa chọn tốt hơn subclass. Đáp án A là bùng nổ lớp con và lặp code, thêm kênh mới phải chép cả khung; subclass còn cố định theo class nên không chọn theo request được nếu không thêm tầng điều phối. Đáp án B làm hàm phình to, thêm kênh phải sửa method đang chạy ổn. Đáp án C lặp lại 4 bước ở mọi kênh, sửa khung phải sửa nhiều nơi. Kết hợp cả hai đúng là cách JdbcTemplate làm: khung vòng đời cố định, callback xử lý biến đổi.',
    },
    {
      q: 'Lỗi nào sau đây có thể làm lớp con nhận giá trị null hoặc 0 trong field khi bản override của hook chạy?',
      options: [
        'Đánh dấu template method là {{final}}',
        'Gọi một method overridable (hook) từ constructor của lớp cha',
        'Cho hook {{log}} thân rỗng',
        'Tách một bước bắt buộc thành abstract method',
      ],
      answer: 1,
      explain: 'Khi constructor lớp cha chạy, phần khởi tạo field của lớp con chưa chạy xong; nếu constructor gọi method đã bị lớp con override, bản override thực thi trên field còn giá trị mặc định (null/0) nên lỗi rất khó lần. Template method final là biện pháp bảo vệ, không gây lỗi. Hook rỗng là thiết kế hợp lệ cho bước tuỳ chọn. Tách bước bắt buộc thành abstract method là bình thường và được compiler kiểm tra.',
    },
  ],
  related: ['patterns-014', 'patterns-031', 'patterns-008', 'patterns-007'],
  tags: ['template-method', 'hook', 'inheritance', 'fragile-base-class', 'report-pipeline'],
  refs: [
    { type: 'doc', title: 'Template Method Pattern', url: 'https://refactoring.guru/design-patterns/template-method', note: 'cấu trúc GoF, hook, và so sánh với Strategy' },
    { type: 'doc', title: 'Spring Framework API: JdbcTemplate', url: 'https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/jdbc/core/JdbcTemplate.html', note: 'khung vòng đời JDBC cố định kết hợp callback RowMapper/ResultSetExtractor' },
  ],
},
{
  id: 'lesson-patterns-020',
  track: 'patterns',
  order: 20,
  title: 'Builder: dựng object nhiều tham số tuỳ chọn mà vẫn bất biến và hợp lệ (telescoping constructor → Builder)',
  level: 'mid',
  minutes: 25,
  goals: [
    'Nhận ra smell telescoping constructor và biết cách thay bằng Builder',
    'Cài đặt được Builder bất biến với kiểm tra ràng buộc trong build()',
    'So sánh Builder với static factory và compact constructor của record (Java 16+)',
  ],
  body: `**Tóm tắt:** Builder (người dựng) là mẫu thiết kế khởi tạo (creational pattern) dùng để tạo object có nhiều tham số tuỳ chọn mà vẫn giữ được tính bất biến (immutable: object sau khi tạo không đổi được) và hợp lệ. Thay vì constructor telescoping (chuỗi constructor dài dần thêm tham số), ta tách riêng một lớp Builder có các method trả về chính nó (fluent API), rồi {{build()}} kiểm tra ràng buộc và trả về object hoàn chỉnh.

Ví dụ đời thường: đặt một chiếc bánh pizza. Bạn không bị bắt phải nhớ thứ tự topping khi gọi constructor; bạn chọn từng topping qua menu, rồi bấm "xong" để bếp kiểm tra và nướng. Nếu thiếu phần đế bắt buộc, bếp từ chối.

### Vấn đề: telescoping constructor

~~~java
class Transfer {
    Transfer(String from, String to, long amount) { ... }
    Transfer(String from, String to, long amount, String note) { ... }
    Transfer(String from, String to, long amount, String note, boolean urgent) { ... }
}
~~~
Thêm tham số mới phải thêm constructor mới; gọi nhầm thứ tự (amount và note đều là String/long) thì compiler không bắt.

### Builder cổ điển

~~~java
class Transfer {
    private final String from;
    private final String to;
    private final long amount;
    private final String note;
    private Transfer(Builder b) {
        this.from = b.from; this.to = b.to; this.amount = b.amount; this.note = b.note;
    }
    public static class Builder {
        private String from, to, note = "";
        private long amount;
        public Builder from(String f) { this.from = f; return this; }
        public Builder to(String t) { this.to = t; return this; }
        public Builder amount(long a) { this.amount = a; return this; }
        public Builder note(String n) { this.note = n; return this; }
        public Transfer build() {
            if (from == null || to == null) throw new IllegalStateException("from/to required");
            if (amount <= 0) throw new IllegalStateException("amount > 0");
            return new Transfer(this);
        }
    }
}
~~~

### Bất biến: danh sách bên trong là bản sao

Nếu object chứa List, trả về bản sao (List.copyOf) để caller không sửa được.

### Lombok @Builder

Lombok tự sinh Builder; nguyên lý giống hệt. Bài tập không dùng thư viện, chỉ JDK chuẩn.

### Pitfall

- Builder dùng lại giữa các lần build: reset state hoặc tạo mới mỗi lần.
- Thiếu kiểm tra trường bắt buộc trong build().

### So sánh với static factory và record

Static factory phù hợp object ít tham số; record + compact constructor (Java 16+) phù hợp object bất biến với validation ngắn.

### Liên hệ phỏng vấn

Builder xuất hiện ở StringBuilder, Stream.Builder, HttpRequest.Builder (Java 11+).`,
  exercises: [
    {
      title: 'Builder cho lệnh chuyển tiền',
      prompt: `Cài đặt Transfer với Builder bất biến. build() ném IllegalStateException nếu thiếu from/to hoặc amount <= 0. Object chứa list tags phải bất biến (bản sao).`,
      starter: `class Main {\n    public static void main(String[] args) {\n        System.out.println("use Transfer.Builder");\n    }\n}\n\nclass Transfer {\n    // TODO\n    public static class Builder {\n        public Builder from(String f) { throw new UnsupportedOperationException("TODO"); }\n        public Builder to(String t) { throw new UnsupportedOperationException("TODO"); }\n        public Builder amount(long a) { throw new UnsupportedOperationException("TODO"); }\n        public Builder note(String n) { throw new UnsupportedOperationException("TODO"); }\n        public Builder tag(String t) { throw new UnsupportedOperationException("TODO"); }\n        public Transfer build() { throw new UnsupportedOperationException("TODO"); }\n    }\n}\n`,
      tests: `public class Main {\n    public static void main(String[] args) {\n        int passed = 0, total = 0;\n        // build ok\n        total++; try {\n            Transfer t = new Transfer.Builder().from("A").to("B").amount(100).tag("urgent").build();\n            if (t.from().equals("A") && t.amount() == 100 && t.tags().size() == 1) { System.out.println("PASS build-ok"); passed++; }\n            else System.out.println("FAIL build-ok");\n        } catch (Exception e) { System.out.println("FAIL build-ok: " + e); }\n        // missing from\n        total++; try {\n            new Transfer.Builder().to("B").amount(100).build();\n            System.out.println("FAIL missing-from");\n        } catch (IllegalStateException e) { System.out.println("PASS missing-from"); passed++; }\n        catch (Exception e) { System.out.println("FAIL missing-from: " + e); }\n        // amount invalid\n        total++; try {\n            new Transfer.Builder().from("A").to("B").amount(0).build();\n            System.out.println("FAIL amount-invalid");\n        } catch (IllegalStateException e) { System.out.println("PASS amount-invalid"); passed++; }\n        catch (Exception e) { System.out.println("FAIL amount-invalid: " + e); }\n        // immutability of tags\n        total++; try {\n            Transfer t = new Transfer.Builder().from("A").to("B").amount(1).tag("x").build();\n            try { t.tags().add("y"); System.out.println("FAIL immut"); }\n            catch (UnsupportedOperationException e) { System.out.println("PASS immut"); passed++; }\n        } catch (Exception e) { System.out.println("FAIL immut: " + e); }\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}\n`,
      reference: `class Transfer {\n    private final String from;\n    private final String to;\n    private final long amount;\n    private final String note;\n    private final java.util.List<String> tags;\n    private Transfer(Builder b) {\n        this.from = b.from; this.to = b.to; this.amount = b.amount; this.note = b.note;\n        this.tags = java.util.List.copyOf(b.tags);\n    }\n    public String from() { return from; }\n    public String to() { return to; }\n    public long amount() { return amount; }\n    public String note() { return note; }\n    public java.util.List<String> tags() { return tags; }\n    public static class Builder {\n        private String from, to, note = "";\n        private long amount;\n        private java.util.List<String> tags = new java.util.ArrayList<>();\n        public Builder from(String f) { this.from = f; return this; }\n        public Builder to(String t) { this.to = t; return this; }\n        public Builder amount(long a) { this.amount = a; return this; }\n        public Builder note(String n) { this.note = n; return this; }\n        public Builder tag(String t) { this.tags.add(t); return this; }\n        public Transfer build() {\n            if (from == null || to == null) throw new IllegalStateException("from/to required");\n            if (amount <= 0) throw new IllegalStateException("amount > 0");\n            return new Transfer(this);\n        }\n    }\n}\n`,
      hints: ['Constructor private nhận Builder; build() kiểm tra trước khi tạo.'],
      explain: 'Builder tách việc thu thập tham số khỏi việc tạo object. build() là điểm kiểm tra duy nhất, nên object tạo ra luôn hợp lệ. List.copyOf đảm bảo bất biến.',
    },
  ],
  check: [
    { q: 'Builder phù hợp nhất khi nào?', options: ['Object có 1-2 tham số bắt buộc', 'Object có nhiều tham số tuỳ chọn và cần bất biến', 'Object cần thay đổi sau khi tạo', 'Object chỉ có default constructor'], answer: 1, explain: 'Nhiều tham số tuỳ chọn + bất biến là use case kinh điển của Builder.' },
    { q: 'Tại sao constructor của Product nên private?', options: ['Để ép dùng Builder', 'Để tiết kiệm bộ nhớ', 'Vì Java không cho public constructor', 'Để tăng tốc độ'], answer: 0, explain: 'Private constructor buộc caller đi qua Builder, đảm bảo validation.' },
  ],
  related: ['patterns-001'],
  tags: ['builder', 'creational', 'immutable', 'validation'],
  refs: [
    { type: 'doc', title: 'Builder Pattern', url: 'https://refactoring.guru/design-patterns/builder', note: 'cấu trúc GoF và ví dụ' },
  ],
},
{
  id: 'lesson-patterns-021',
  track: 'patterns',
  order: 21,
  title: 'Visitor: thêm thao tác mới trên cây đối tượng cố định mà không sửa từng class (double dispatch)',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu double dispatch và cách Visitor thêm operation mà không sửa node',
    'Cài đặt được Visitor cổ điển cho cây biểu thức',
    'So sánh Visitor với sealed interface + switch pattern matching của Java 21',
  ],
  body: `**Tóm tắt:** Visitor (khách viếng thăm) là mẫu thiết kế hành vi cho phép thêm thao tác mới trên một cây đối tượng cố định (object structure) mà không sửa các class node. Mỗi node có method {{accept(Visitor v)}} gọi {{v.visit(this)}} — gọi là double dispatch (hai lần điều phối): lần đầu theo kiểu runtime của node, lần hai theo kiểu visitor. Nhờ vậy thêm visitor mới không cần sửa node.

Ví dụ đời thường: một toà nhà có nhiều phòng (phòng khách, bếp, phòng ngủ). Thay vì mỗi phòng tự biết cách "kiểm tra an toàn", "tính tiền điện", ta mời chuyên gia (visitor) đi qua từng phòng; chuyên gia mới chỉ cần thêm một class mới, không sửa phòng.

### Vấn đề: thêm operation phải sửa mọi node

Cây biểu thức: Num, Add, Mul, Discount. Muốn thêm "tính giá" và "in chuỗi", phải thêm method vào mỗi node → vi phạm Open/Closed.

### Visitor cổ điển (Java 17)

~~~java
interface ExprVisitor<R> { R visitNum(Num n); R visitAdd(Add a); R visitMul(Mul m); R visitDiscount(Discount d); }
interface Expr { <R> R accept(ExprVisitor<R> v); }
class Num implements Expr { final double value; ... public <R> R accept(ExprVisitor<R> v){ return v.visitNum(this);} }
~~~

### Thêm visitor mới không sửa node

class EvalVisitor implements ExprVisitor<Double> { ... }
class PrintVisitor implements ExprVisitor<String> { ... }

### Java 21: sealed + pattern matching switch

Với sealed interface và switch pattern matching (Java 21), có thể viết switch trên kiểu node; nhưng bài tập dùng Visitor cổ điển để biên dịch được với Java 17. Chỉ dạy trong body/explain.

### So sánh Visitor và sealed + switch (Java 21)

Với sealed interface và switch pattern matching (Java 21), có thể viết switch trên kiểu node trực tiếp trong một method; compiler kiểm tra exhaustiveness. Đây là cách hiện đại hơn cho cây nhỏ. Nhưng Visitor vẫn hữu ích khi operation rất nhiều và muốn tách file, hoặc khi dùng Java 17.

### Ví dụ đời thực: AST của compiler

Trình biên dịch Java parse source thành AST (cây cú pháp trừu tượng). Mỗi node (IfStmt, ForStmt, MethodCall) accept visitor. Các pass khác nhau (type checking, code generation, pretty print) là các visitor riêng. Thêm pass mới không sửa AST. Điều này cho phép nhiều team làm việc song song trên cùng một cây.

### Pitfall

- Thêm node mới phải sửa tất cả visitor → Visitor phù hợp khi cấu trúc ổn định, operation thay đổi.
- accept generic R phức tạp với người mới.

### Liên hệ phỏng vấn

Visitor dùng trong compiler AST, DOM traversal, file system tree. Spring không dùng nhiều; thường gặp trong bài toán expression tree.`,
  exercises: [
    {
      title: 'Cây biểu thức giá với 2 visitor',
      prompt: `Cài đặt cây biểu thức: Num, Add, Mul, Discount(percent). Hai visitor: EvalVisitor tính giá trị double, PrintVisitor in chuỗi. Thêm visitor mới không sửa node.`,
      starter: `class Main {\n    public static void main(String[] args) {\n        System.out.println("expr tree");\n    }\n}\n\ninterface ExprVisitor<R> { R visitNum(Num n); R visitAdd(Add a); R visitMul(Mul m); R visitDiscount(Discount d); }\ninterface Expr { <R> R accept(ExprVisitor<R> v); }\n\nclass Num implements Expr { public final double value; public Num(double v){value=v;} public <R> R accept(ExprVisitor<R> v){ throw new UnsupportedOperationException("TODO"); } }\nclass Add implements Expr { public final Expr left,right; public Add(Expr l,Expr r){left=l;right=r;} public <R> R accept(ExprVisitor<R> v){ throw new UnsupportedOperationException("TODO"); } }\nclass Mul implements Expr { public final Expr left,right; public Mul(Expr l,Expr r){left=l;right=r;} public <R> R accept(ExprVisitor<R> v){ throw new UnsupportedOperationException("TODO"); } }\nclass Discount implements Expr { public final Expr base; public final double percent; public Discount(Expr b,double p){base=b;percent=p;} public <R> R accept(ExprVisitor<R> v){ throw new UnsupportedOperationException("TODO"); } }\n\nclass EvalVisitor implements ExprVisitor<Double> {\n    public Double visitNum(Num n){ throw new UnsupportedOperationException("TODO"); }\n    public Double visitAdd(Add a){ throw new UnsupportedOperationException("TODO"); }\n    public Double visitMul(Mul m){ throw new UnsupportedOperationException("TODO"); }\n    public Double visitDiscount(Discount d){ throw new UnsupportedOperationException("TODO"); }\n}\n\nclass PrintVisitor implements ExprVisitor<String> {\n    public String visitNum(Num n){ throw new UnsupportedOperationException("TODO"); }\n    public String visitAdd(Add a){ throw new UnsupportedOperationException("TODO"); }\n    public String visitMul(Mul m){ throw new UnsupportedOperationException("TODO"); }\n    public String visitDiscount(Discount d){ throw new UnsupportedOperationException("TODO"); }\n}\n`,
      tests: `public class Main {\n    public static void main(String[] args) {\n        int passed = 0, total = 0;\n        // eval: (10 + 2) * 1.1? simple: (2+3)*4 = 20\n        total++; try {\n            Expr e = new Mul(new Add(new Num(2), new Num(3)), new Num(4));\n            double r = e.accept(new EvalVisitor());\n            if (Math.abs(r - 20.0) < 1e-9) { System.out.println("PASS eval-addmul"); passed++; }\n            else System.out.println("FAIL eval-addmul: " + r);\n        } catch (Exception ex) { System.out.println("FAIL eval-addmul: " + ex); }\n        // discount 10% on 100 = 90\n        total++; try {\n            Expr e = new Discount(new Num(100), 10.0);\n            double r = e.accept(new EvalVisitor());\n            if (Math.abs(r - 90.0) < 1e-9) { System.out.println("PASS eval-discount"); passed++; }\n            else System.out.println("FAIL eval-discount: " + r);\n        } catch (Exception ex) { System.out.println("FAIL eval-discount: " + ex); }\n        // print\n        total++; try {\n            Expr e = new Add(new Num(1), new Num(2));\n            String s = e.accept(new PrintVisitor());\n            if (s != null && s.contains("1") && s.contains("2")) { System.out.println("PASS print"); passed++; }\n            else System.out.println("FAIL print: " + s);\n        } catch (Exception ex) { System.out.println("FAIL print: " + ex); }\n        // nested discount+mul\n        total++; try {\n            Expr e = new Discount(new Mul(new Num(10), new Num(5)), 20.0); // 50 -20% =40\n            double r = e.accept(new EvalVisitor());\n            if (Math.abs(r - 40.0) < 1e-9) { System.out.println("PASS nested"); passed++; }\n            else System.out.println("FAIL nested: " + r);\n        } catch (Exception ex) { System.out.println("FAIL nested: " + ex); }\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}\n`,
      reference: `interface ExprVisitor<R> { R visitNum(Num n); R visitAdd(Add a); R visitMul(Mul m); R visitDiscount(Discount d); }\ninterface Expr { <R> R accept(ExprVisitor<R> v); }\n\nclass Num implements Expr { public final double value; public Num(double v){value=v;} public <R> R accept(ExprVisitor<R> v){ return v.visitNum(this); } }\nclass Add implements Expr { public final Expr left,right; public Add(Expr l,Expr r){left=l;right=r;} public <R> R accept(ExprVisitor<R> v){ return v.visitAdd(this); } }\nclass Mul implements Expr { public final Expr left,right; public Mul(Expr l,Expr r){left=l;right=r;} public <R> R accept(ExprVisitor<R> v){ return v.visitMul(this); } }\nclass Discount implements Expr { public final Expr base; public final double percent; public Discount(Expr b,double p){base=b;percent=p;} public <R> R accept(ExprVisitor<R> v){ return v.visitDiscount(this); } }\n\nclass EvalVisitor implements ExprVisitor<Double> {\n    public Double visitNum(Num n){ return n.value; }\n    public Double visitAdd(Add a){ return a.left.accept(this)+a.right.accept(this); }\n    public Double visitMul(Mul m){ return m.left.accept(this)*m.right.accept(this); }\n    public Double visitDiscount(Discount d){ return d.base.accept(this)*(1-d.percent/100.0); }\n}\n\nclass PrintVisitor implements ExprVisitor<String> {\n    public String visitNum(Num n){ return String.valueOf(n.value); }\n    public String visitAdd(Add a){ return "("+a.left.accept(this)+"+"+a.right.accept(this)+")"; }\n    public String visitMul(Mul m){ return "("+m.left.accept(this)+"*"+m.right.accept(this)+")"; }\n    public String visitDiscount(Discount d){ return d.base.accept(this)+"*"+(100-d.percent)+"%"; }\n}\n`,
      hints: ['accept gọi visitor.visitXxx(this); visitor đệ quy qua accept.'],
      explain: 'Double dispatch: accept theo kiểu node, visit theo kiểu visitor. Thêm visitor mới chỉ thêm class, không sửa node. Thêm node mới mới phải sửa visitor.',
    },
  ],
  check: [
    { q: 'Visitor dùng double dispatch để làm gì?', options: ['Gọi hai method liên tiếp', 'Chọn method theo kiểu runtime của cả node và visitor', 'Tăng tốc độ thực thi', 'Giảm bộ nhớ'], answer: 1, explain: 'Double dispatch chọn implementation theo kiểu runtime của cả hai đối tượng.' },
    { q: 'Khi nào Visitor không phù hợp?', options: ['Cấu trúc object ổn định, operation thay đổi', 'Cấu trúc object thường xuyên thêm node mới', 'Cần tách operation ra class riêng', 'Cần duyệt cây'], answer: 1, explain: 'Thêm node mới bắt buộc sửa mọi visitor, nên Visitor kém khi cấu trúc hay đổi.' },
  ],
  related: ['patterns-005'],
  tags: ['visitor', 'behavioral', 'double-dispatch', 'ast'],
  refs: [
    { type: 'doc', title: 'Visitor Pattern', url: 'https://refactoring.guru/design-patterns/visitor', note: 'cấu trúc GoF và ví dụ AST' },
  ],
},
);
