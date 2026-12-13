/*
 * Lessons: one GoF/enterprise pattern or clean-code skill per lesson — topic 'patterns' (Design Patterns & Clean Code). Schema: AGENTS.md section 12 and 18.
 * lesson-patterns-001..005: Strategy, Decorator, Observer, Template Method, Builder (T3582).
 * lesson-patterns-006..010: Factory Method, Adapter, Proxy, Chain of Responsibility, State (T3587).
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
}
);
