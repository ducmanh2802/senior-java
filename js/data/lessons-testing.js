/* Bài học track "testing". Schema & markup: AGENTS.md mục 12. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-testing-001',
  track: 'testing',
  order: 1,
  title: 'Test double: fake, stub và mock — chọn cái nào thay vì mock mọi thứ',
  level: 'mid',
  minutes: 25,
  goals: [
    'Phân biệt được dummy, stub, spy, mock và fake, cùng hai kiểu kiểm chứng state và interaction',
    'Tự viết được một fake repository và một spy đếm lời gọi bằng Java thuần, không cần Mockito',
    'Nhận ra mùi over-mocking và biết khi nào nên thay mock bằng fake hoặc test tích hợp',
  ],
  body: `**Tóm tắt:** Test double gồm năm loại — dummy, stub, spy, mock, fake — khác nhau ở mục đích: stub trả lời câu hỏi, mock kiểm tra hành vi, fake thay cả một cài đặt. Có hai cách khẳng định một test: state verification (kiểm tra trạng thái cuối) và interaction verification (kiểm tra service đã gọi collaborator đúng cách). Bài học này giúp bạn chọn đúng loại double để test không cản trở refactor.

### Vì sao cần test double
Một unit test tốt chỉ muốn kiểm tra **một** đơn vị logic. Nhưng đơn vị đó thường gọi ra ngoài: database, HTTP, hàng đợi, đồng hồ hệ thống. Nếu test thật sự gọi Postgres hay API ngân hàng thì test sẽ chậm, flaky và không chạy được trên máy không có hạ tầng. **Test double** là object thay thế cho collaborator thật, được tạo riêng cho mục đích kiểm thử.

Gerard Meszaros và Martin Fowler phân biệt năm loại, khác nhau ở **mục đích** chứ không phải ở cách viết:

| Loại | Nhiệm vụ | Ví dụ |
|---|---|---|
| Dummy | Chỉ để lấp tham số, không bao giờ được gọi | Truyền {{null}} cho một logger không dùng |
| Stub | Trả về dữ liệu định trước cho lời gọi | Repository luôn trả tài khoản có số dư 1.000 |
| Spy | Ghi lại lời gọi để test kiểm tra sau | Đếm số lần gửi email, lưu tham số |
| Mock | Đối tượng mà test **đặt kỳ vọng** tương tác lên | Kỳ vọng {{send}} được gọi đúng một lần |
| Fake | Cài đặt thật nhưng đơn giản hơn | Repository lưu trong {{HashMap}} |

Ranh giới giữa spy và mock khá mờ: Mockito gọi tất cả là mock, còn "verify" chính là kiểm chứng interaction. Điểm cần nhớ: **stub trả lời câu hỏi, mock kiểm tra hành vi, fake thay thế cả một cài đặt**.

### State verification và interaction verification
Có hai cách khẳng định một test:

- **State verification**: chạy xong, nhìn vào trạng thái cuối cùng. Ví dụ sau khi chuyển 200, số dư hai tài khoản phải là 800 và 700. Cách này bền vững vì nó không quan tâm service gọi repository mấy lần, miễn kết quả đúng.
- **Interaction verification**: khẳng định service đã gọi collaborator đúng cách. Ví dụ phải gọi {{notifier.transferCompleted("ACC-2", 200)}} đúng một lần. Cách này cần thiết khi tác dụng phụ **không quan sát được** qua state, như gửi email, publish event, gọi cổng thanh toán.

Sai lầm phổ biến là dùng interaction verification cho mọi thứ. Khi đó test biết quá nhiều về **cách** service làm việc. Bạn đổi từ hai lần {{save}} thành một lần {{saveAll}} — hành vi nghiệp vụ không đổi nhưng hàng chục test đỏ. Đây là **over-specification**, nguyên nhân số một khiến test cản trở refactor.

### Sơ đồ chọn test double

~~~flow
title: Chọn test double theo mục đích
dir: TB
t[Test cần kiểm tra unit] -> dep{Collaborator thật?}
dep -> real[Gọi collaborator thật]: nhanh deterministic
dep -> double[Tạo test double]: chậm flaky
double -> dummy[Lấp tham số]: dummy
double -> stub[Trả dữ liệu định trước]: stub
double -> spy[Ghi lại lời gọi]: spy
double -> mock[Đặt kỳ vọng tương tác]: mock
double -> fake[Thay cả cài đặt]: fake
~~~

### Fake repository: thay cả một cài đặt
Fake không phải "trả dữ liệu giả" đơn thuần. Nó cài đặt **cùng interface** với cài đặt thật, nhưng bằng cấu trúc dữ liệu đơn giản, và cố gắng giữ đúng ngữ nghĩa quan trọng:

~~~java
interface AccountRepository {
    Optional<Account> find(String id);
    void save(Account account);
}

class FakeAccountRepository implements AccountRepository {
    private final Map<String, Account> accounts = new HashMap<>();

    @Override public Optional<Account> find(String id) {
        return Optional.ofNullable(accounts.get(id));   // đúng ngữ nghĩa "không có"
    }

    @Override public void save(Account account) {
        accounts.put(account.id(), account);            // save là upsert, giống JPA merge
    }
}
~~~

Vì fake lưu thật trong bộ nhớ, bạn test được **cả chuỗi** đọc-sửa-ghi: gieo hai tài khoản, gọi chuyển tiền, rồi đọc lại số dư. Test không cần biết service gọi {{find}} hay {{save}} bao nhiêu lần, nên refactor bên trong service không làm test đỏ. Fake đặc biệt hợp với repository, gateway, cache, clock — những collaborator có hành vi **có trạng thái**.

Cái giá: fake là **code phải bảo trì**. Nếu fake xử lý khác thật (ví dụ {{save}} ghi đè trong khi database có ràng buộc unique) thì test xanh mà production đỏ. Giữ fake nhỏ, chỉ mô phỏng hành vi mà test thật sự dựa vào, và đừng dùng fake để thay thế integration test cho SQL phức tạp.

### Stub: chỉ cần một câu trả lời
Stub dùng khi test cần collaborator trả về một giá trị cụ thể, không quan tâm nó bị gọi thế nào:

~~~java
class FixedRateGateway implements RateGateway {
    private final BigDecimal rate;
    FixedRateGateway(String rate) { this.rate = new BigDecimal(rate); }
    @Override public BigDecimal rateFor(String currency) { return rate; }  // luôn 25.100
}
~~~

Với Mockito, stub viết bằng {{when(gateway.rateFor("USD")).thenReturn(new BigDecimal("25100"))}}. Stub rất rẻ và không cần verify. Nhưng nếu bạn stub quá nhiều method để "chạy được", đó là dấu hiệu object đang phụ thuộc quá nhiều thứ.

### Spy: ghi lại để kiểm tra sau
Khi tác dụng phụ không nhìn thấy được qua state, hãy dùng spy hoặc mock để kiểm tra interaction. Một spy viết tay rất đơn giản:

~~~java
class RecordingNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    @Override public void transferCompleted(String accountId, long amount) {
        calls.add(accountId + ":" + amount);          // ghi lại đúng tham số
    }

    List<String> calls() { return calls; }            // test đọc sau khi chạy
}
~~~

Sau đó test khẳng định {{calls.size() == 1}} và {{calls.get(0).equals("ACC-2:200")}}. Đây là interaction verification nhưng **không phụ thuộc thư viện**, dễ đọc và dễ debug hơn {{verify(notifier).transferCompleted(...)}} khi tham số phức tạp.

Đừng lạm dụng: chỉ verify những tương tác **là hợp đồng nghiệp vụ**. "Phải gửi đúng một thông báo cho người nhận" là hợp đồng. "Phải gọi {{find}} trước {{save}}" thường chỉ là chi tiết cài đặt.

### Khi nào dùng cái nào
| Tình huống | Nên dùng | Lý do |
|---|---|---|
| Repository, cache, gateway có trạng thái | Fake | Test được cả luồng đọc-ghi, không khoá vào số lời gọi |
| Collaborator chỉ cấp dữ liệu vào | Stub | Một giá trị cố định là đủ |
| Gửi email, publish event, gọi thanh toán | Mock hoặc spy | Tác dụng phụ không quan sát được qua state |
| Value object, DTO, record | Không double | Tạo object thật rẻ hơn và đúng hơn |
| SQL, transaction, serialization | Test tích hợp | Double sẽ che mất lỗi thật của hạ tầng |

Một quy tắc thực dụng: **mock ở biên của hệ thống, fake ở biên của tầng, còn logic thuần thì không cần double nào**. Nếu một class cần mock 6 dependency, vấn đề không nằm ở test mà ở thiết kế class đang ôm quá nhiều trách nhiệm.

### Bẫy production hay gặp
- **Mock trả giá trị "rỗng" theo mặc định**: method chưa stub trên mock Mockito trả {{null}} cho object thường, 0/false cho kiểu nguyên thuỷ, collection rỗng và {{Optional.empty()}} — nên test có thể "xanh" vì đi nhầm nhánh "không tìm thấy", hoặc đỏ vì {{NullPointerException}} khó hiểu. Dùng {{@ExtendWith(MockitoExtension.class)}}: chế độ strict stubs mặc định báo {{UnnecessaryStubbingException}} khi có stub không được dùng tới, giúp phát hiện stub sai tham số.
- **Verify quá chặt**: {{verify(repo, times(2)).save(any())}} làm test đỏ khi refactor sang {{saveAll}}. Ưu tiên state verification khi có thể.
- **Fake lệch thật**: fake cho phép hai bản ghi trùng key trong khi database có unique constraint. Test xanh, production lỗi. Những ràng buộc quan trọng phải được test ở tầng tích hợp.
- **Chia sẻ fake có trạng thái giữa các test**: dữ liệu rò rỉ làm test phụ thuộc thứ tự. Tạo fake mới trong mỗi test hoặc có hàm {{clear()}} gọi ở {{@BeforeEach}}.
- **Mock value object và kiểu JDK**: đừng mock {{List}}, {{BigDecimal}}, {{LocalDate}} hay DTO của bạn — tạo object thật vừa rẻ vừa đúng hơn. Tương tự nguyên tắc "don't mock what you don't own": thay vì mock trực tiếp client của thư viện bên thứ ba (AWS SDK, RestTemplate), hãy bọc nó sau một interface của mình rồi mock/fake interface đó, còn client thật thì test tích hợp (WireMock, Testcontainers).

> Senior tip: khi review test, hãy hỏi "nếu ngày mai tôi đổi cách cài đặt bên trong service, test này có đỏ không?". Nếu có mà hành vi nghiệp vụ không đổi, test đang kiểm tra implementation chứ không kiểm tra hợp đồng. Đội trưởng giỏi thường giữ tỉ lệ verify interaction rất thấp, chỉ ở những biên như thanh toán, thông báo và event.

### Ví dụ đời thực: service chuyển tiền và 23 test đỏ
Một team đang maintain {{TransferService}}. Ban đầu mọi test đều dùng Mockito: mock repository, mock notifier. Khi team refactor bên trong service — đổi từ hai lần {{save}} thành một lần {{saveAll}} để giảm round-trip database — **23 test đỏ** dù hành vi nghiệp vụ không đổi: số dư cuối cùng hai tài khoản vẫn đúng 800 và 700. Đội mất hai ngày phân loại: test nào kiểm tra kết quả (dùng fake), test nào kiểm tra số lần gọi (over-specification). Sau khi thay {{FakeAccountRepository}}, 23 test đỏ giảm còn 3 — chỉ những test kiểm tra interaction thực sự (gửi đúng một thông báo cho người nhận) còn đỏ. Kết quả: CI từ 12 phút xuống 4 phút và refactor không còn bị test cản trở.

### Trả lời mẫu khi phỏng vấn
"Khi interviewer hỏi 'phân biệt stub và mock', tôi sẽ nói: stub là người trả lời câu hỏi, mock là người kiểm tra hành vi. Stub chỉ cung cấp dữ liệu định trước — ví dụ repository luôn trả tài khoản có số dư 1.000 — mà không quan tâm nó được gọi thế nào. Mock đặt kỳ vọng về tương tác: {{verify(notifier).transferCompleted('ACC-2', 200)}} khẳng định đúng một lần gọi với đúng tham số. Fake là thứ thay cả một cài đặt: implement cùng interface bằng cấu trúc dữ liệu đơn giản, ví dụ HashMap, và giữ đúng ngữ nghĩa đọc-sau-ghi. Tôi chọn fake cho repository vì nó cho phép test cả chuỗi đọc-sửa-ghi mà không khóa vào số lần gọi method, nên refactor bên trong service không làm test đỏ. Mock chỉ dùng cho tác dụng phụ không quan sát được qua state, như gửi email hoặc publish event. Quy tắc thực dụng: mock ở biên của hệ thống, fake ở biên của tầng, logic thuần thì không cần double nào."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Phân biệt stub và mock", "fake khác mock ở đâu", "vì sao mock quá nhiều là code smell", và đưa một class có 5 dependency rồi hỏi bạn test thế nào. Câu trả lời tốt không phải là liệt kê định nghĩa mà là nói rõ **bạn đang kiểm chứng state hay interaction**, và vì sao chọn cách đó. Bài tập dưới đây bắt bạn tự viết fake và spy để thấy rõ khác biệt thay vì học thuộc.`,
  exercises: [
    {
      title: 'Tự viết fake repository và spy notifier cho luồng chuyển tiền',
      prompt: `Cho sẵn interface {{AccountRepository}}, {{Notifier}}, class {{Account}} và {{TransferService}}. Hãy hoàn thiện hai test double:

- {{FakeAccountRepository}}: lưu account trong {{HashMap}} theo {{id}}. {{find(id)}} trả {{Optional.empty()}} nếu chưa có, ngược lại trả account đã lưu. {{save(account)}} là **upsert** (cùng id thì ghi đè).
- {{RecordingNotifier}}: mỗi lần {{transferCompleted(accountId, amount)}} được gọi thì thêm chuỗi {{accountId + ":" + amount}} vào danh sách; {{calls()}} trả danh sách đó để test kiểm tra.

Không cần Mockito. Chú ý: fake phải giữ đúng ngữ nghĩa đọc-sau-ghi, vì {{TransferService}} đọc số dư rồi ghi lại.`,
      starter: `interface AccountRepository {
    Optional<Account> find(String id);
    void save(Account account);
}

interface Notifier {
    void transferCompleted(String accountId, long amount);
}

final class Account {
    private final String id;
    private final String owner;
    private final long balance;

    Account(String id, String owner, long balance) {
        this.id = id;
        this.owner = owner;
        this.balance = balance;
    }

    String id() { return id; }
    String owner() { return owner; }
    long balance() { return balance; }
}

class FakeAccountRepository implements AccountRepository {
    private final Map<String, Account> accounts = new HashMap<>();

    @Override public Optional<Account> find(String id) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public void save(Account account) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() { return accounts.size(); }
}

class RecordingNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    @Override public void transferCompleted(String accountId, long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> calls() { return calls; }
}

class TransferService {
    private final AccountRepository repo;
    private final Notifier notifier;

    TransferService(AccountRepository repo, Notifier notifier) {
        this.repo = repo;
        this.notifier = notifier;
    }

    void transfer(String fromId, String toId, long amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        Account from = repo.find(fromId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + fromId));
        Account to = repo.find(toId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + toId));
        if (from.balance() < amount) throw new IllegalStateException("insufficient funds");
        repo.save(new Account(from.id(), from.owner(), from.balance() - amount));
        repo.save(new Account(to.id(), to.owner(), to.balance() + amount));
        notifier.transferCompleted(to.id(), amount);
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
    static void throwsType(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("mong đợi " + type.getSimpleName() + " nhưng nhận " + t.getClass().getSimpleName());
        }
        throw new AssertionError("mong đợi " + type.getSimpleName() + " nhưng không ném gì");
    }
    static FakeAccountRepository seeded() {
        FakeAccountRepository repo = new FakeAccountRepository();
        repo.save(new Account("ACC-1", "An", 1_000));
        repo.save(new Account("ACC-2", "Binh", 500));
        return repo;
    }
    public static void main(String[] args) {
        check("fake stores and finds an account", () -> {
            FakeAccountRepository repo = seeded();
            eq(1_000L, repo.find("ACC-1").orElseThrow().balance());
            eq(Optional.empty(), repo.find("missing"));
            eq(2, repo.size());
        });
        check("fake save replaces the account with the same id", () -> {
            FakeAccountRepository repo = seeded();
            repo.save(new Account("ACC-1", "An", 999));
            eq(999L, repo.find("ACC-1").orElseThrow().balance());
            eq(2, repo.size());
        });
        check("transfer moves money and keeps both balances", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            new TransferService(repo, notifier).transfer("ACC-1", "ACC-2", 200);
            eq(800L, repo.find("ACC-1").orElseThrow().balance());
            eq(700L, repo.find("ACC-2").orElseThrow().balance());
        });
        check("spy records exactly one notification with receiver and amount", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            new TransferService(repo, notifier).transfer("ACC-1", "ACC-2", 200);
            eq(1, notifier.calls().size());
            eq("ACC-2:200", notifier.calls().get(0));
        });
        check("insufficient funds: no save, no notification", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            TransferService service = new TransferService(repo, notifier);
            throwsType(IllegalStateException.class, () -> service.transfer("ACC-2", "ACC-1", 10_000));
            eq(1_000L, repo.find("ACC-1").orElseThrow().balance());
            eq(500L, repo.find("ACC-2").orElseThrow().balance());
            eq(0, notifier.calls().size());
        });
        check("unknown receiver: no notification; amount must be positive", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            TransferService service = new TransferService(repo, notifier);
            throwsType(IllegalArgumentException.class, () -> service.transfer("ACC-1", "ghost", 10));
            throwsType(IllegalArgumentException.class, () -> service.transfer("ACC-1", "ACC-2", 0));
            eq(0, notifier.calls().size());
            eq(1_000L, repo.find("ACC-1").orElseThrow().balance());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface AccountRepository {
    Optional<Account> find(String id);
    void save(Account account);
}

interface Notifier {
    void transferCompleted(String accountId, long amount);
}

final class Account {
    private final String id;
    private final String owner;
    private final long balance;

    Account(String id, String owner, long balance) {
        this.id = id;
        this.owner = owner;
        this.balance = balance;
    }

    String id() { return id; }
    String owner() { return owner; }
    long balance() { return balance; }
}

class FakeAccountRepository implements AccountRepository {
    private final Map<String, Account> accounts = new HashMap<>();

    @Override public Optional<Account> find(String id) {
        return Optional.ofNullable(accounts.get(id));
    }

    @Override public void save(Account account) {
        accounts.put(account.id(), account);
    }

    int size() { return accounts.size(); }
}

class RecordingNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    @Override public void transferCompleted(String accountId, long amount) {
        calls.add(accountId + ":" + amount);
    }

    List<String> calls() { return calls; }
}

class TransferService {
    private final AccountRepository repo;
    private final Notifier notifier;

    TransferService(AccountRepository repo, Notifier notifier) {
        this.repo = repo;
        this.notifier = notifier;
    }

    void transfer(String fromId, String toId, long amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        Account from = repo.find(fromId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + fromId));
        Account to = repo.find(toId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + toId));
        if (from.balance() < amount) throw new IllegalStateException("insufficient funds");
        repo.save(new Account(from.id(), from.owner(), from.balance() - amount));
        repo.save(new Account(to.id(), to.owner(), to.balance() + amount));
        notifier.transferCompleted(to.id(), amount);
    }
}`,
      hints: [
        'Fake repository: {{find}} dùng {{Optional.ofNullable(accounts.get(id))}}, {{save}} dùng {{accounts.put(account.id(), account)}}.',
        'Spy chỉ cần một {{ArrayList}}; trong {{transferCompleted}} thêm {{accountId + ":" + amount}}. Test đọc {{calls()}} sau khi service chạy xong.',
        'Chú ý thứ tự: service kiểm tra số dư **trước khi** save, nên trường hợp lỗi không được ghi hay thông báo gì.',
      ],
      explain: `Điểm chính của bài này là **state verification** và **interaction verification** cùng tồn tại trong một test:

- Fake repository cho phép nhìn trạng thái cuối (số dư hai tài khoản) mà không quan tâm service gọi {{find}}/{{save}} mấy lần. Đây là cách bền vững khi refactor.
- Spy notifier kiểm tra đúng một tương tác không quan sát được qua state: thông báo cho người nhận với đúng số tiền.

Lỗi hay gặp:
- Dùng {{List}} làm fake repository nhưng quên upsert theo id, khiến {{save}} cùng id tạo hai bản ghi và test đọc sai.
- Trả {{null}} thay vì {{Optional.empty()}} trong {{find}}, gây {{NullPointerException}} trong {{orElseThrow}}.
- Ghi thông báo trước khi kiểm tra số dư, khiến trường hợp lỗi vẫn gửi thông báo.
- Trả thẳng danh sách nội bộ từ {{calls()}} rồi test vô tình sửa nó. Trong code thật nên trả {{List.copyOf(calls)}} nếu muốn bảo vệ trạng thái.

Khi dùng Mockito, bài này tương đương {{when(repo.find("ACC-1")).thenReturn(...)}} cho stub, {{verify(notifier).transferCompleted("ACC-2", 200)}} cho interaction, còn fake repository thường được thay bằng Testcontainers ở tầng tích hợp.`,
    },
  ],
  check: [
    {
      q: 'Bạn cần kiểm tra service gửi **đúng một** email xác nhận sau khi đặt hàng. Cách nào phù hợp nhất?',
      options: [
        'Dùng fake email sender và kiểm tra file trên đĩa',
        'Dùng spy/mock ghi lại lời gọi rồi verify đúng một lần với đúng tham số',
        'Dùng stub luôn trả về true, không cần kiểm tra gì thêm',
        'Không cần test vì email không ảnh hưởng nghiệp vụ',
      ],
      answer: 1,
      explain: `Gửi email là tác dụng phụ không quan sát được qua state của service, nên cần **interaction verification**: spy hoặc mock ghi lại lời gọi rồi khẳng định số lần và tham số. Fake ghi ra đĩa là quá nặng và phụ thuộc môi trường; stub chỉ trả lời mà không chứng minh có gọi; bỏ test là bỏ mất hợp đồng nghiệp vụ quan trọng.`,
    },
    {
      q: 'Vì sao {{verify(repo, times(2)).save(any())}} thường là dấu hiệu test quá chặt?',
      options: [
        'Vì Mockito không hỗ trợ {{times(2)}}',
        'Vì verify chỉ dùng được với static method',
        'Vì nó khoá test vào số lần gọi nội bộ, nên refactor đúng đắn cũng làm test đỏ',
        'Vì {{save}} không bao giờ được gọi hai lần trong thực tế',
      ],
      answer: 2,
      explain: `Số lần gọi bên trong thường là chi tiết cài đặt. Nếu hành vi nghiệp vụ chỉ yêu cầu dữ liệu cuối cùng đúng, việc đổi hai lần {{save}} thành một lần {{saveAll}} là refactor hợp lệ nhưng test sẽ đỏ. Mockito hỗ trợ {{times(2)}} bình thường; verify dùng được với mọi mock, không riêng static; và không có quy tắc "save không bao giờ gọi hai lần".`,
    },
    {
      q: 'Khi nào **fake** (in-memory repository) tốt hơn mock?',
      options: [
        'Khi cần test cả chuỗi đọc-sửa-ghi và không muốn phụ thuộc số lời gọi',
        'Khi collaborator là một interface không có cài đặt thật',
        'Khi muốn kiểm tra chính xác thứ tự gọi các method',
        'Khi cần mô phỏng lỗi mạng ngẫu nhiên',
      ],
      answer: 0,
      explain: `Fake cài đặt cùng interface bằng cấu trúc dữ liệu đơn giản, nên test được trạng thái sau nhiều bước mà không cần verify từng lời gọi. "Interface chưa có cài đặt thật" không phải lý do để chọn fake thay vì mock — trường hợp đó dùng được cả hai tuỳ mục đích. Muốn kiểm tra thứ tự gọi thì dùng mock/spy với {{InOrder}}; mô phỏng lỗi mạng ngẫu nhiên là fault injection, không phải ưu điểm của fake.`,
    },
  ],
  related: ['testing-003', 'testing-010'],
  tags: ['test double', 'fake', 'stub', 'mock', 'spy', 'unit test'],
},
{
  id: 'lesson-testing-002',
  track: 'testing',
  order: 2,
  title: 'Clock injection: test code phụ thuộc thời gian mà không ngủ và không flaky',
  level: 'senior',
  minutes: 20,
  goals: [
    'Giải thích được vì sao {{LocalDateTime.now()}} là dependency ẩn và làm test không deterministic',
    'Inject {{java.time.Clock}} và dùng {{Clock.fixed}}/{{Clock.offset}} để test đúng biên hạn dùng',
    'Tránh được bẫy timezone, DST và chia sẻ clock mutable giữa các test',
  ],
  body: `**Tóm tắt:** Thời gian là một dependency ẩn: {{Instant.now()}} gọi đồng hồ thật nên test không thể kiểm soát được các biên (trước expiry, đúng expiry, sau expiry). Giải pháp là tiêm {{java.time.Clock}} vào service, dùng {{Clock.fixed()}} để đóng băng và {{Clock.offset()}} để dịch chuyển, từ đó test được mọi mốc trong vài mili giây mà không cần ngủ.

### Thời gian là một dependency, không phải hằng số
Đoạn code sau trông vô hại nhưng là một trong những nguyên nhân flaky test phổ biến nhất:

~~~java
boolean isExpired(Instant startedAt, int days) {
    Instant expiry = startedAt.plus(days, ChronoUnit.DAYS);
    return Instant.now().isAfter(expiry);          // đọc đồng hồ hệ thống ngay bên trong
}
~~~

{{Instant.now()}} gọi đồng hồ thật. Test muốn kiểm tra "hết hạn đúng lúc" thì phải chờ thời gian trôi, hoặc dựng dữ liệu quanh {{now}} và hy vọng test chạy đủ nhanh. Khi CI chậm, test đỏ; khi chạy lại trên máy khác, test xanh. Tệ hơn, không thể test được các mốc biên như "còn đúng 1 giây", "vừa hết hạn", "qua năm nhuận" nếu không đợi thật.

Cách đúng là **đưa thời gian vào từ bên ngoài**. Java 8 có sẵn abstraction {{java.time.Clock}}:

~~~java
class TrialService {
    private final Clock clock;

    TrialService(Clock clock) { this.clock = clock; }

    Instant expiry(Instant startedAt, int days) {
        return startedAt.plus(days, ChronoUnit.DAYS);   // toán học thuần, không đọc đồng hồ
    }

    boolean active(Instant startedAt, int days) {
        return clock.instant().isBefore(expiry(startedAt, days));  // chỉ đọc clock ở đây
    }
}
~~~

Production truyền {{Clock.systemUTC()}} (hoặc bean tương ứng timezone nghiệp vụ); test truyền {{Clock.fixed(...)}} hoặc {{Clock.offset(...)}}. Từ đây mọi mốc thời gian đều điều khiển được, test chạy trong vài mili giây và cho cùng kết quả mọi lúc.

### Các loại Clock có sẵn
| Clock | Ý nghĩa | Dùng khi |
|---|---|---|
| {{Clock.systemUTC()}} | Đồng hồ thật, múi giờ UTC | Production cho mốc thời gian tuyệt đối |
| {{Clock.systemDefaultZone()}} | Đồng hồ thật theo timezone JVM | Hiếm khi nên dùng trong server |
| {{Clock.fixed(instant, zone)}} | Luôn trả cùng một instant | Test một mốc cố định |
| {{Clock.offset(base, duration)}} | Dịch đồng hồ nền thêm một khoảng | Test "sau 23 giờ", "sau 7 ngày" |
| {{Clock.tick(base, duration)}} | Làm tròn **xuống** theo bước {{duration}} (ví dụ bỏ hết mili giây) | Test code nhạy với độ phân giải thời gian, như cache đếm theo giây |

~~~java
Instant base = Instant.parse("2026-03-01T00:00:00Z");
Clock day0  = Clock.fixed(base, ZoneOffset.UTC);
Clock plus23h = Clock.offset(day0, Duration.ofHours(23));
Clock day7  = Clock.offset(day0, Duration.ofDays(7));
~~~

~~~flow
title: Luồng tiêm Clock cho kiểm thử thời gian
dir: TB
prod[Production] -> csys[Clock.systemUTC()]: mốc thật
test[Test] -> cfix[Clock.fixed()]: đóng băng mốc
test -> coff[Clock.offset()]: dịch tương đối
csys -> svc[Service]: đọc clock.instant()
cfix -> svc
coff -> svc
svc -> exp{expiry / active / daysRemaining}
exp -> kq[Kết quả xác định, không flaky]
~~~

Chú ý {{Clock.fixed}} **không tự chạy**. Nếu code cần thời gian trôi trong một lần test (ví dụ timeout, retry backoff), hãy dùng một mutable clock tự viết: giữ {{volatile Instant}} hoặc {{AtomicReference<Instant>}} và cho test gọi {{advance(Duration)}}. Không dùng {{Thread.sleep}} để "chờ" — nó làm chậm suite và vẫn flaky dưới tải.

### Chọn Instant hay LocalDate
Quy tắc thực dụng:

- **Hạn dùng, token expiry, timeout** nên lưu và tính bằng {{Instant}} (hoặc {{ZonedDateTime}} nếu cần lịch địa phương). {{Instant}} là mốc tuyệt đối, không phụ thuộc timezone, nên test bằng {{Clock.fixed}} rất ổn định.
- **Nghiệp vụ theo ngày lịch** (sao kê cuối tháng, "hết hạn trong hôm nay") cần {{LocalDate.now(clock)}} với một timezone nghiệp vụ **cố định**, ví dụ {{ZoneId.of("Asia/Ho_Chi_Minh")}}. Đừng để mặc định theo JVM, vì server có thể chạy UTC còn người dùng ở múi giờ khác.
- **DST**: cộng {{ChronoUnit.DAYS}} trên {{Instant}} là cộng đúng 24 giờ, còn trên {{ZonedDateTime}} là cộng một ngày lịch và có thể dài 23 hoặc 25 giờ. Chọn theo yêu cầu nghiệp vụ và viết test cho cả hai nếu hệ thống có người dùng ở vùng có DST.

### Biên thời gian: sai một giây là sai hợp đồng
Hãy định nghĩa rõ "hết hạn" là **trước** hay **tại** thời điểm expiry. Nếu dùng {{isBefore}}, tại đúng mốc expiry trial đã không còn active. Test phải phủ ba điểm: trước expiry một chút, đúng expiry, sau expiry một chút. Đây là những case mà test dựa vào {{now}} gần như không thể viết ổn định.

~~~java
// trong test
TrialService s = new TrialService(Clock.fixed(expiry, ZoneOffset.UTC));
assertFalse(s.active(startedAt, 7));   // đúng mốc: đã hết hạn
~~~

### Trong Spring Boot
Khai báo một bean {{Clock}} và inject vào service thay vì gọi static:

~~~java
@Configuration
class TimeConfig {
    @Bean Clock clock() { return Clock.systemUTC(); }
}
~~~

Unit test thì tạo service trực tiếp với clock giả, không cần Spring. Với integration test cần cả context dùng chung một clock giả, hãy khai báo trong {{@TestConfiguration}} một bean {{Clock}} **tên khác** và đánh dấu {{@Primary}} (Spring Boot mặc định cấm ghi đè bean cùng tên). Với legacy code chưa inject được, một số đội dùng {{Mockito.mockStatic(...)}} (mockito-inline, mặc định từ Mockito 5) để giả lập phương thức static trả thời gian — nhưng đó là giải pháp tạm: mock static chỉ có hiệu lực trên thread hiện tại, phải đóng đúng lúc ({{try-with-resources}}), dễ vỡ và che giấu thiết kế phụ thuộc ẩn.

### Bẫy production hay gặp
- **Quên truyền clock vào nhánh code khác**: service nhận clock nhưng một helper vẫn gọi {{LocalDate.now()}}. Test xanh vì nhánh đó không chạy, production sai vào nửa đêm.
- **Clock mutable dùng chung giữa các test**: test này advance làm test khác lệch. Tạo clock mới mỗi test, hoặc reset trong {{@BeforeEach}}.
- **Lưu {{LocalDateTime}} vào database**: mất offset, đọc lại ở múi giờ khác bị lệch. Ưu tiên {{Instant}}/{{OffsetDateTime}} với cột {{timestamptz}}.
- **So sánh thời gian bằng {{equals}} sau khi qua database**: {{Instant.now()}} trên JDK 17 có độ phân giải tới micro giây (thậm chí nano), còn cột {{timestamptz}} của PostgreSQL chỉ lưu micro giây, MySQL {{DATETIME}} mặc định chỉ lưu giây. Lưu rồi đọc lại, giá trị bị cắt nên {{equals}} trả false. Dùng clock cố định trong test, hoặc {{truncatedTo(ChronoUnit.MICROS)}} trước khi lưu và so.
- **Test quá phụ thuộc đồng hồ thật ở tầng tích hợp**: với schedule, hãy tách phần "quyết định có chạy không" thành hàm nhận {{clock}}, còn phần trigger framework để integration test riêng.

> Senior tip: khi hệ thống có bug "chỉ lỗi sau 23h" hoặc "chỉ lỗi ngày cuối tháng", gần như luôn là do timezone hoặc do tính ngày bằng {{LocalDate.now()}} không có clock. Một đội trưởng tốt đặt quy ước: **không có {{now()}} không tham số trong domain code**, chỉ có {{clock.instant()}}; review có thể grep là thấy ngay chỗ vi phạm.

### Ví dụ đời thực: trial 7 ngày chỉ lỗi sau 23h
Một product trial: người dùng đăng ký, sau 7 ngày trial hết hạn. Đội backend viết test bằng {{LocalDate.now()}} và deploy lên staging. Khi test chạy trên CI (múi giờ UTC) thì mọi thứ xanh, nhưng production ở múi giờ Việt Nam (UTC+7) lại **bắt đầu một ngày sớm hơn** — một số user thấy trial "hết hạn" ở ngày thứ 6 thay vì thứ 7. Đội điều tra: test ở staging không phát hiện vì nó cũng chạy theo múi giờ CI, còn production dùng {{LocalDate.now()}} theo timezone JVM. Sau khi đổi sang {{Instant}} + {{Clock}} injection, test được viết lại với ba biên (trước expiry, đúng expiry, sau expiry) và chạy dưới 50 mili giây. Vấn đề không bao giờ tái hiện ở staging nữa.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test code phụ thuộc thời gian thế nào?', tôi sẽ nói: đầu tiên nhận ra {{Instant.now()}} là một dependency ẩn — test không thể kiểm soát được nó. Giải pháp là tiêm {{Clock}} vào service: production truyền {{Clock.systemUTC()}}, test truyền {{Clock.fixed()}} để đóng băng thời gian tại một mốc cố định hoặc {{Clock.offset()}} để dịch chuyển tương đối. Với trial expiry, tôi test ba điểm: một giây trước expiry (vẫn active), đúng expiry (hết hạn), một giây sau (hết hạn). Dùng {{Instant}} cho mốc tuyệt đối vì nó không phụ thuộc timezone. Không bao giờ dùng {{Thread.sleep}} trong unit test — nó làm suite chậm và vẫn flaky dưới tải CI. Trong Spring Boot, khai báo {{@Bean Clock clock()}} là bean và inject; nếu code legacy chưa thể inject, dùng {{Mockito.mockStatic}} trong {{try-with-resources}} nhưng đó là giải pháp tạm thời."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao test code phụ thuộc thời gian?", "{{Clock.fixed}} khác {{Clock.offset}} thế nào?", "Xử lý expiry qua DST ra sao?", và đưa một test đang {{Thread.sleep(2000)}} để hỏi cách sửa. Câu trả lời tốt là: inject {{Clock}}, test bằng fixed/offset, phủ ba điểm biên, và dùng Instant cho mốc tuyệt đối. Bài tập dưới đây mô phỏng đúng bài toán trial expiry với clock injection.`,
  exercises: [
    {
      title: 'TrialService với Clock: tính hạn, còn active và số ngày còn lại',
      prompt: `Hoàn thiện {{TrialService}} nhận {{Clock}} qua constructor:

- {{expiry(startedAt, days)}}: trả về {{startedAt}} cộng {{days}} ngày (dùng {{ChronoUnit.DAYS}}). {{days <= 0}} thì ném {{IllegalArgumentException}}.
- {{active(startedAt, days)}}: true khi thời điểm hiện tại **trước** expiry; đúng tại mốc expiry là false.
- {{daysRemaining(startedAt, days)}}: số ngày còn lại, **làm tròn lên** (còn 1 giây vẫn tính là 1 ngày); đã hết hạn hoặc đúng mốc expiry thì trả 0. Dùng {{Duration.between(clock.instant(), expiry)}}.

Test sẽ tạo {{Clock.fixed}} và {{Clock.offset}} với các mốc cố định, nên kết quả phải không phụ thuộc thời gian chạy thật.`,
      starter: `import java.time.*;

class TrialService {
    private final Clock clock;

    TrialService(Clock clock) {
        this.clock = clock;
    }

    Instant expiry(Instant startedAt, int days) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean active(Instant startedAt, int days) {
        throw new UnsupportedOperationException("TODO");
    }

    long daysRemaining(Instant startedAt, int days) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;
import java.util.Objects;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final Instant START = Instant.parse("2026-03-01T00:00:00Z");
    static Clock at(String instant) { return Clock.fixed(Instant.parse(instant), ZoneOffset.UTC); }
    public static void main(String[] args) {
        check("expiry adds exact 24-hour days on the instant", () -> {
            TrialService s = new TrialService(at("2026-03-01T00:00:00Z"));
            eq(Instant.parse("2026-03-08T00:00:00Z"), s.expiry(START, 7));
            eq(Instant.parse("2027-03-01T00:00:00Z"), s.expiry(START, 365));
        });
        check("active is true before expiry and false at the exact boundary", () -> {
            eq(true, new TrialService(at("2026-03-07T23:59:59Z")).active(START, 7));
            eq(false, new TrialService(at("2026-03-08T00:00:00Z")).active(START, 7));
            eq(false, new TrialService(at("2026-03-09T00:00:00Z")).active(START, 7));
        });
        check("daysRemaining rounds partial days up", () -> {
            eq(7L, new TrialService(Clock.offset(at("2026-03-01T00:00:00Z"), Duration.ofHours(23))).daysRemaining(START, 7));
            eq(1L, new TrialService(Clock.offset(at("2026-03-01T00:00:00Z"), Duration.ofDays(7).minusSeconds(1))).daysRemaining(START, 7));
            eq(7L, new TrialService(at("2026-03-01T00:00:00Z")).daysRemaining(START, 7));
        });
        check("daysRemaining is zero at or after expiry", () -> {
            eq(0L, new TrialService(at("2026-03-08T00:00:00Z")).daysRemaining(START, 7));
            eq(0L, new TrialService(at("2026-03-20T00:00:00Z")).daysRemaining(START, 7));
        });
        check("zone of the clock does not change instant-based results", () -> {
            Clock tokyo = Clock.fixed(Instant.parse("2026-03-02T00:00:00Z"), ZoneId.of("Asia/Tokyo"));
            TrialService s = new TrialService(tokyo);
            eq(6L, s.daysRemaining(START, 7));
            eq(true, s.active(START, 7));
        });
        check("non-positive days throws IllegalArgumentException", () -> {
            TrialService s = new TrialService(at("2026-03-01T00:00:00Z"));
            try { s.expiry(START, 0); throw new AssertionError("phải ném lỗi"); }
            catch (IllegalArgumentException expected) { /* ok */ }
            try { s.active(START, -1); throw new AssertionError("phải ném lỗi"); }
            catch (IllegalArgumentException expected) { /* ok */ }
            try { s.daysRemaining(START, 0); throw new AssertionError("phải ném lỗi"); }
            catch (IllegalArgumentException expected) { /* ok */ }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;

class TrialService {
    private final Clock clock;

    TrialService(Clock clock) {
        this.clock = clock;
    }

    Instant expiry(Instant startedAt, int days) {
        if (days <= 0) throw new IllegalArgumentException("days must be positive");
        return startedAt.plus(days, ChronoUnit.DAYS);
    }

    boolean active(Instant startedAt, int days) {
        return clock.instant().isBefore(expiry(startedAt, days));
    }

    long daysRemaining(Instant startedAt, int days) {
        long seconds = Duration.between(clock.instant(), expiry(startedAt, days)).getSeconds();
        if (seconds <= 0) return 0;
        return (seconds + 86_399) / 86_400;          // ceil: còn 1 giây vẫn tính 1 ngày
    }
}`,
      hints: [
        '{{expiry}} chỉ là {{startedAt.plus(days, ChronoUnit.DAYS)}}; kiểm tra {{days <= 0}} trước khi tính.',
        '{{active}} dùng {{clock.instant().isBefore(expiry(...))}} để tại đúng mốc expiry trả về false.',
        '{{daysRemaining}} lấy {{Duration.between(clock.instant(), expiry).getSeconds()}}; nếu <= 0 trả 0, ngược lại {{(seconds + 86_399) / 86_400}}.',
      ],
      explain: `Bài này cho thấy lợi ích rõ nhất của clock injection: cùng một đoạn code, test kiểm tra được chính xác **một giây trước expiry**, **đúng expiry**, và **sau expiry** mà không cần ngủ. Nếu dùng {{Instant.now()}} bên trong, ba case này gần như không thể viết ổn định.

Lỗi hay gặp:
- Đổi sang {{LocalDateTime}} bằng timezone mặc định của JVM rồi mới cộng ngày và so sánh: cùng một đoạn code cho kết quả khác nhau trên laptop (giờ Việt Nam) và server (UTC).
- Viết {{active}} là {{!clock.instant().isAfter(expiry)}}: trông tương đương {{isBefore}} nhưng tại **đúng** mốc expiry, {{isAfter}} trả false nên {{active}} lại thành true — lệch một tích tắc so với hợp đồng. Chỉ test biên "đúng mốc expiry" mới bắt được lỗi này.
- Tính {{daysRemaining}} bằng phép chia nguyên thông thường: còn 1 giây sẽ ra 0 ngày, trong khi nghiệp vụ muốn "còn 1 ngày". Phải làm tròn lên.
- Cộng ngày bằng {{86_400_000}} mili giây: đúng với Instant nhưng sai với {{ZonedDateTime}} qua DST. Dùng API thời gian thay vì số học tay.

Trong Spring Boot, hãy khai báo {{Clock}} là bean và inject; đừng gọi {{Clock.systemUTC()}} rải rác trong service, vì như vậy lại quay về dependency ẩn.`,
    },
  ],
  check: [
    {
      q: 'Vì sao test dùng {{Thread.sleep(2000)}} để chờ token hết hạn là lựa chọn tồi?',
      options: [
        'Vì sleep làm hỏng đồng hồ hệ thống',
        'Vì sleep luôn ném InterruptedException',
        'Vì test chậm, vẫn flaky dưới tải, và không kiểm tra được mốc biên chính xác',
        'Vì Java không cho sleep trong test',
      ],
      answer: 2,
      explain: `Sleep làm suite chậm và chỉ "hy vọng" thời gian trôi đủ: trên CI tải cao, thread có thể thức dậy muộn hơn nhiều so với 2 giây, còn token có thể hết hạn sớm/muộn hơn dự kiến một chút tuỳ lúc test tạo nó — kết quả lúc xanh lúc đỏ. Nó cũng không cho phép kiểm tra chính xác thời điểm một giây trước expiry. Sleep không làm hỏng đồng hồ, chỉ ném InterruptedException khi bị ngắt (có thể khai báo), và hoàn toàn hợp lệ về mặt ngôn ngữ — vấn đề là độ tin cậy và tốc độ.`,
    },
    {
      q: '{{Clock.offset(clock, Duration.ofHours(23))}} khác {{Clock.fixed(instant, zone)}} ở điểm nào?',
      options: [
        'Offset trả về thời điểm của clock nền cộng thêm 23 giờ; fixed luôn trả đúng một instant cố định',
        'Offset chỉ dùng được với timezone UTC',
        'Fixed tự chạy theo thời gian thật, offset thì đứng yên',
        'Không khác gì, cả hai đều đứng yên',
      ],
      answer: 0,
      explain: `{{Clock.offset}} bọc một clock khác và dịch kết quả thêm một khoảng, nên nếu clock nền là system thì nó vẫn chạy; nếu nền là fixed thì nó đứng yên tại instant cộng offset. {{Clock.fixed}} luôn trả cùng một instant. Offset không bị giới hạn ở UTC, và fixed không tự chạy — đó là đặc điểm của {{Clock.systemUTC}}.`,
    },
    {
      q: 'Nghiệp vụ "gói trial hết hạn sau 7 ngày kể từ lúc kích hoạt". Nên lưu và tính bằng gì?',
      options: [
        'Chuỗi ngày theo định dạng dd/MM/yyyy và so sánh chuỗi',
        '{{LocalDateTime}} theo timezone mặc định của JVM',
        'Số mili giây từ epoch tự cộng tay',
        '{{Instant}} cho mốc tuyệt đối, tính expiry bằng {{plus(7, ChronoUnit.DAYS)}} và đọc giờ qua {{Clock}}',
      ],
      answer: 3,
      explain: `Mốc hết hạn là thời điểm tuyệt đối, nên {{Instant}} (hoặc {{OffsetDateTime}} khi cần offset) là lựa chọn đúng; đọc thời gian hiện tại qua {{Clock}} để test được. So sánh chuỗi ngày sai thứ tự và mất giờ; {{LocalDateTime}} theo timezone JVM sẽ lệch khi server đổi múi giờ; cộng tay mili giây dễ sai và bỏ qua API lịch.`,
    },
  ],
  related: ['testing-005', 'testing-010'],
  tags: ['Clock', 'time', 'flaky test', 'Instant', 'timezone'],
},
{
  id: 'lesson-testing-003',
  track: 'testing',
  order: 3,
  title: 'Property-based testing mini: sinh input bằng seed cố định để tìm bug merge/sort',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt example-based test với property-based test và nêu được các loại property hữu ích',
    'Tự viết harness sinh input ngẫu nhiên có seed, báo counterexample và tái hiện lỗi',
    'Biết giới hạn của PBT: property sai, generator thiên lệch, chi phí chạy và vai trò của shrinking',
  ],
  body: `**Tóm tắt:** Example-based test chỉ kiểm tra những trường hợp bạn nghĩ ra, bỏ sót bug ở mảng rỗng, phần tử trùng hay biên giá trị. Property-based testing (PBT) mô tả một tính chất phải đúng với mọi input, rồi để máy sinh hàng trăm input ngẫu nhiên để cố bác bỏ tính chất đó. Bài học này giúp bạn viết harness PBT với seed cố định để tái hiện lỗi và các property mạnh nhất cho merge/sort.

### Example-based test chỉ kiểm tra những gì bạn nghĩ tới
Một test thường có dạng: đưa vào ba mảng mẫu, so với kết quả mong đợi. Nó tốt để tài liệu hoá ví dụ và bắt regression, nhưng có một điểm yếu cố hữu: **bạn chỉ kiểm tra những trường hợp bạn nghĩ ra**. Bug trong hàm merge thường nằm ở mảng rỗng, mảng một phần tử, phần tử trùng nhau, số âm, hoặc phần tử cuối của một bên — những tổ hợp dễ bị bỏ sót khi viết tay.

**Property-based testing (PBT)** đảo ngược cách làm: bạn mô tả một **tính chất** phải đúng với **mọi** input hợp lệ, rồi để máy sinh hàng trăm input ngẫu nhiên để cố bác bỏ tính chất đó. Nếu tìm được input làm sai, nó báo **counterexample** — ví dụ cụ thể để bạn debug và thêm thành regression test.

### Các loại property hay dùng
| Loại | Phát biểu | Ví dụ với merge/sort |
|---|---|---|
| Invariant | Kết quả luôn thoả một điều kiện | Mảng sau merge luôn không giảm |
| Oracle | So với cài đặt đã biết là đúng | So với {{Arrays.sort}} trên bản sao |
| Round-trip | Biến đổi rồi đảo ngược trở về gốc | encode rồi decode phải bằng input |
| Idempotence | Làm hai lần như một lần | sort(sort(a)) bằng sort(a) |
| Metamorphic | Đổi input theo cách biết trước thì output đổi theo cách biết trước | merge(a, b) bằng merge(b, a); cộng k vào mọi phần tử input thì mọi phần tử output cũng tăng k |
| Bất biến theo hoán vị | Đổi thứ tự input không đổi kết quả | sort(hoán vị của a) bằng sort(a) |

Với merge, ba property mạnh nhất là: **kết quả đã sắp xếp**, **đa tập phần tử bằng hợp của hai input**, và **độ dài đúng bằng tổng độ dài**. Chỉ cần ba điều này, gần như mọi bug "bỏ phần tử", "sai thứ tự", "xử lý trùng sai" đều lộ ra.

### Seed: ngẫu nhiên nhưng tái hiện được
PBT không được dùng nguồn ngẫu nhiên không kiểm soát. Nếu test đỏ trên CI mà không tái hiện được, bạn không debug được. Cách chuẩn:

~~~java
long seed = 42L;                         // cố định trong CI
for (int trial = 0; trial < 300; trial++) {
    Random r = new Random(seed + trial); // mỗi trial một seed xác định
    int[] a = randomArray(r);
    int[] b = randomArray(r);
    // kiểm tra property; nếu sai, ném AssertionError kèm seed và trial
}
~~~

{{new Random(42)}} luôn sinh cùng một chuỗi số trên mọi máy, mọi JDK. Khi một property thất bại, thông báo phải chứa **seed và số trial** (và nếu được thì cả input) để người khác chạy lại đúng một case trong vài giây.

Lưu ý: {{Random}} thread-safe (seed nằm trong một {{AtomicLong}} cập nhật bằng CAS) nên dùng chung không hỏng dữ liệu, nhưng các thread tranh nhau cùng một seed làm chậm, và quan trọng hơn: test nào lấy số nào phụ thuộc thứ tự chạy, nên mất khả năng tái hiện. Vì vậy mỗi test (mỗi trial) nên có instance riêng; đừng dùng một {{Random}} tĩnh dùng chung. {{ThreadLocalRandom}} nhanh nhưng **không đặt được seed** ({{setSeed}} ném {{UnsupportedOperationException}}), nên không dùng cho test cần tái hiện; {{SplittableRandom}} thì nhận seed được.

### Một harness tối giản
Harness chỉ cần ba việc: sinh input theo seed, chạy property, và bọc lỗi kèm ngữ cảnh:

~~~flow
title: Vòng đời một harness PBT có seed cố định
dir: TB
seed[Seed gốc cố định, ví dụ 42] -> trial[Trial k dùng Random(seed cộng k)]
trial -> gen[Sinh a và b, gồm cả rỗng và biên]
gen -> chk{Đã sắp xếp và đủ đa tập phần tử?}
chk -> nxt[Trial tiếp theo]: đúng
nxt -> edge{Đủ số trial chưa?}
edge -> trial: chưa
edge -> done((Harness xanh)): đủ
chk -> fail[Báo counterexample, seed và trial]: sai
fail -> reg[Thêm example test cố định rồi sửa code]
~~~
Cùng một seed luôn sinh cùng một chuỗi input, nên khi property sai bạn chạy lại đúng case đó bằng seed và số trial trong thông báo lỗi.

~~~java
static void check(String name, long seed, int trials, Consumer<Random> property) {
    if (trials <= 0) throw new IllegalArgumentException("trials must be positive");
    for (int trial = 0; trial < trials; trial++) {
        long trialSeed = seed + trial;
        try {
            property.accept(new Random(trialSeed));
        } catch (Throwable t) {
            throw new AssertionError(
                "property failed: " + name + " (seed=" + trialSeed + ", trial=" + trial + "): " + t.getMessage(), t);
        }
    }
}
~~~

Property nhận {{Random}} và tự sinh dữ liệu, nên cùng một harness dùng được cho mảng, chuỗi, map hay cặp input. Đây chính là ý tưởng cốt lõi của jqwik, QuickCheck hay Hypothesis; thư viện thật còn thêm generator có kiểu, shrinking và phân phối thông minh.

### Shrinking: từ counterexample lớn về case nhỏ
Giả sử property hỏng với mảng 27 phần tử. Mảng đó khó đọc. **Shrinking** là quá trình tự động thử các biến thể nhỏ hơn (bỏ phần tử, giảm giá trị, rút ngắn chuỗi) mà vẫn làm property sai, để báo cho bạn case tối giản nhất — thường chỉ còn một vài phần tử. Ví dụ bug "quên chép phần còn lại của mảng b" sẽ được thu về kiểu {{a = []}}, {{b = [0]}} thay vì hai mảng 20 phần tử.

Harness tự viết trong bài này không có shrinking; đó là lý do trong dự án thật nên dùng jqwik. Nhưng hiểu shrinking giúp bạn đọc báo cáo lỗi của PBT đúng cách: **input báo cáo chỉ là một counterexample, không phải toàn bộ không gian lỗi**. Sau khi sửa, hãy chạy lại nhiều seed và thêm case tối giản vào bộ example test.

### Giới hạn và bẫy
- **Property yếu hoặc sai**: nếu property chỉ kiểm tra "không ném exception", code trả mảng rỗng vẫn qua. Property phải mô tả đúng hợp đồng, không phải mô tả cài đặt.
- **Generator thiên lệch**: chỉ sinh số dương từ 0 đến 10 sẽ không bao giờ gặp số âm, tràn số hay phần tử trùng ở biên. Phải chủ động sinh cả biên: rỗng, một phần tử, trùng nhau, {{Integer.MIN_VALUE}}, {{Integer.MAX_VALUE}}.
- **Không deterministic**: dùng {{ThreadLocalRandom}} mà không in seed, hoặc phụ thuộc thời gian thật, biến PBT thành máy tạo flaky test.
- **Trial quá nhiều**: 100.000 trial làm CI chậm mà lợi ích tăng rất ít sau vài trăm case. Chọn 100–1000 tuỳ chi phí mỗi lần chạy.
- **Property đúng nhưng không đủ**: merge đúng thứ tự và đủ phần tử nhưng làm mất tính ổn định (stability) thì ba property trên không bắt được. Phải thêm property riêng nếu hợp đồng yêu cầu.

> Senior tip: PBT hiệu quả nhất với **hàm thuần** và **serialize/parse**, ít hiệu quả với workflow nhiều I/O. Một pattern thực tế: dùng example test cho luồng nghiệp vụ chính, dùng PBT cho các hàm lõi như tính phí, chia tiền, merge khoảng thời gian, parse cấu hình. Khi PBT tìm ra bug, luôn biến counterexample thành một example test cố định — vì PBT có thể không chạy trong mọi pipeline, còn regression test thì phải luôn chạy.

### Ví dụ đời thực: merge bị mất phần tử cuối khi mảng bên rỗng
Một team viết merge cho hai mảng đã sắp xếp. Example test của họ: merge [1, 3, 5] với [2, 3, 4, 8] → xanh. Khi production, một service merge hai danh sách category: [1, 2] với [] → kết quả chỉ [1], mất phần tử 2. Bug nằm ở nhánh "bên rỗng" mà example test không bao giờ chạm tới. Sau khi thêm PBT với 300 trial seed 42, property "đã sắp xếp và giữ đúng đa tập phần tử" tìm ra counterexample: a = [], b = [0]. Sau khi shrink về [0], dev nhìn ra ngay: vòng while chép phần còn lại của b bị bỏ sót. Thêm example test merge([], [2]) và bug được fix trong 5 phút.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'property-based testing khác unit test thường thế nào?', tôi sẽ nói: unit test kiểm tra những trường hợp bạn nghĩ ra — bạn chỉ kiểm tra đúng những gì bạn đã viết. PBT đảo ngược: bạn mô tả một tính chất phải đúng với mọi input (ví dụ: kết quả merge luôn được sắp xếp và giữ đúng đa tập phần tử), rồi để máy sinh hàng trăm input ngẫu nhiên để cố bác bỏ tính chất đó. Nếu tìm được input làm sai, nó báo counterexample kèm seed và trial để bạn chạy lại đúng case. Ví dụ merge: chỉ cần ba property — đã sắp xếp, đúng độ dài, giữ đa tập — là bắt được gần như mọi bug: quên chép phần còn lại, dùng < làm mất phần tử trùng, cấp phát thiếu ô. Seed quan trọng vì Random cho cùng chuỗi số trên mọi machine, nên error có thể tái hiện. Shrinking thu nhỏ counterexample từ mảng 20 phần tử xuống [3, 4, 5] để bạn debug nhanh hơn."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Property-based testing khác unit test thường thế nào?", "Bạn kiểm tra hàm sort bằng property gì?", "Seed và shrinking để làm gì?", "Khi nào KHÔNG nên dùng PBT?". Trả lời tốt là nêu property cụ thể (sorted, cùng đa tập, độ dài), nói rõ seed giúp tái hiện, shrinking giúp thu nhỏ counterexample, và PBT không thay thế example test cho hợp đồng nghiệp vụ. Bài tập dưới đây bắt bạn tự viết merge và harness PBT tối giản.`,
  exercises: [
    {
      title: 'Merge hai mảng đã sắp xếp và harness property-based có seed',
      prompt: `Hoàn thiện hai phần trong class {{Pbt}}:

**1. {{merge(a, b)}}**: trả về mảng mới chứa toàn bộ phần tử của {{a}} và {{b}}, đã sắp xếp tăng dần. Hai input đã được sắp xếp sẵn và có thể rỗng. Phần tử trùng phải được giữ đủ (merge không phải union). Không được sửa mảng input.

**2. {{check(name, seed, trials, property)}}**: chạy {{property}} đúng {{trials}} lần. Ở trial thứ {{i}}, tạo {{new Random(seed + i)}} và truyền cho property. Nếu property ném bất kỳ lỗi nào, dừng ngay và ném {{AssertionError}} với message chứa {{name}}, {{seed=<seed của trial>}} và {{trial=<số trial>}} (ví dụ seed 42, lỗi ở trial 3 → {{seed=45}}, {{trial=3}}), kèm lỗi gốc làm cause. {{trials <= 0}} thì ném {{IllegalArgumentException}}.

Test sẽ dùng harness để chạy 300 trial với seed 42, kiểm tra kết quả merge vừa được sắp xếp vừa giữ đúng đa tập phần tử.`,
      starter: `class Pbt {
    static int[] merge(int[] a, int[] b) {
        throw new UnsupportedOperationException("TODO");
    }

    static void check(String name, long seed, int trials, Consumer<Random> property) {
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
    static int[] arr(int... v) { return v; }
    static int[] randomArray(Random r) {
        int n = r.nextInt(21);                       // 0..20 phần tử
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = r.nextInt(41) - 20;   // -20..20, có trùng
        return a;
    }
    static boolean sorted(int[] a) {
        for (int i = 1; i < a.length; i++) if (a[i - 1] > a[i]) return false;
        return true;
    }
    static boolean sameMultiset(int[] x, int[] y) {
        if (x.length != y.length) return false;
        int[] a = x.clone(), b = y.clone();
        Arrays.sort(a); Arrays.sort(b);
        return Arrays.equals(a, b);
    }
    static void expectPropertyFailure(Runnable r) {
        try { r.run(); }
        catch (AssertionError e) {
            String m = String.valueOf(e.getMessage());
            if (!m.contains("seed=") || !m.contains("trial="))
                throw new AssertionError("message thiếu seed/trial: " + m);
            return;
        }
        throw new AssertionError("mong đợi AssertionError từ harness");
    }
    public static void main(String[] args) {
        check("merge two simple sorted arrays", () -> {
            eq(Arrays.toString(arr(1, 2, 3, 3, 4, 5, 8)),
               Arrays.toString(Pbt.merge(arr(1, 3, 5), arr(2, 3, 4, 8))));
        });
        check("merge handles empty side, all duplicates and no mutation", () -> {
            int[] a = arr(2, 2, 2);
            int[] b = arr();
            eq(Arrays.toString(arr(2, 2, 2)), Arrays.toString(Pbt.merge(a, b)));
            eq(Arrays.toString(arr(2, 2, 2)), Arrays.toString(a));
            eq(Arrays.toString(arr(0, 0, 5, 5)), Arrays.toString(Pbt.merge(arr(0, 5), arr(0, 5))));
            eq(0, Pbt.merge(arr(), arr()).length);
        });
        check("property: merged output is sorted with the same multiset (seed 42)", () -> {
            Pbt.check("merge preserves sorted order and multiset", 42L, 300, r -> {
                int[] a = randomArray(r), b = randomArray(r);
                Arrays.sort(a); Arrays.sort(b);              // hợp đồng: input đã sắp xếp
                int[] sum = new int[a.length + b.length];
                System.arraycopy(a, 0, sum, 0, a.length);
                System.arraycopy(b, 0, sum, a.length, b.length);
                int[] merged = Pbt.merge(a, b);
                if (merged.length != sum.length)
                    throw new AssertionError("sai độ dài: " + Arrays.toString(merged));
                if (!sorted(merged))
                    throw new AssertionError("chưa sắp xếp: " + Arrays.toString(merged));
                if (!sameMultiset(sum, merged))
                    throw new AssertionError("mất phần tử: " + Arrays.toString(merged));
            });
        });
        check("harness reports the failing seed and trial", () -> {
            expectPropertyFailure(() -> Pbt.check("drops last element", 42L, 20, r -> {
                int[] a = randomArray(r), b = randomArray(r);
                Arrays.sort(a); Arrays.sort(b);
                int[] merged = Pbt.merge(a, b);
                if (merged.length > 0 && merged[merged.length - 1] != Integer.MAX_VALUE)
                    throw new AssertionError("giả lập bug");
            }));
        });
        check("harness runs exactly trials times with new Random(seed + i)", () -> {
            List<Integer> got = new ArrayList<>();
            Pbt.check("record", 100L, 5, r -> got.add(r.nextInt()));
            List<Integer> want = new ArrayList<>();
            for (int i = 0; i < 5; i++) want.add(new Random(100L + i).nextInt());
            eq(want, got);
        });
        check("failure message names the exact seed, trial and keeps the cause", () -> {
            int[] calls = { 0 };
            try {
                Pbt.check("fails at trial 3", 42L, 10, r -> {
                    if (calls[0]++ == 3) throw new IllegalStateException("gia lap bug");
                });
            } catch (AssertionError e) {
                String m = String.valueOf(e.getMessage());
                if (!m.contains("fails at trial 3") || !m.contains("seed=45") || !m.contains("trial=3"))
                    throw new AssertionError("message sai: " + m);
                if (!(e.getCause() instanceof IllegalStateException)) throw new AssertionError("mat cause goc: " + e.getCause());
                eq(4, calls[0]);                          // dừng lại ngay ở trial lỗi
                return;
            }
            throw new AssertionError("mong đợi AssertionError từ harness");
        });
        check("same seed produces the same sequence", () -> {
            int[] first = new int[5], second = new int[5];
            Random r1 = new Random(42L), r2 = new Random(42L);
            for (int i = 0; i < 5; i++) { first[i] = r1.nextInt(); second[i] = r2.nextInt(); }
            eq(Arrays.toString(first), Arrays.toString(second));
        });
        check("check rejects non-positive trials", () -> {
            try { Pbt.check("x", 42L, 0, r -> { }); throw new AssertionError("phải ném lỗi"); }
            catch (IllegalArgumentException expected) { /* ok */ }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Pbt {
    static int[] merge(int[] a, int[] b) {
        int[] out = new int[a.length + b.length];
        int i = 0, j = 0, k = 0;
        while (i < a.length && j < b.length) {
            // dùng <= để giữ đủ phần tử trùng và giữ tính ổn định khi merge object
            out[k++] = a[i] <= b[j] ? a[i++] : b[j++];
        }
        while (i < a.length) out[k++] = a[i++];
        while (j < b.length) out[k++] = b[j++];
        return out;
    }

    static void check(String name, long seed, int trials, Consumer<Random> property) {
        if (trials <= 0) throw new IllegalArgumentException("trials must be positive");
        for (int trial = 0; trial < trials; trial++) {
            long trialSeed = seed + trial;
            try {
                property.accept(new Random(trialSeed));
            } catch (Throwable t) {
                throw new AssertionError(
                    "property failed: " + name + " (seed=" + trialSeed + ", trial=" + trial + "): " + t.getMessage(), t);
            }
        }
    }
}`,
      hints: [
        'Merge dùng ba con trỏ: so {{a[i]}} với {{b[j]}}, lấy phần tử nhỏ hơn (dùng {{<=}} để giữ trùng); sau vòng chính, chép phần còn lại của bên chưa hết.',
        'Harness: vòng lặp {{for (int trial = 0; trial < trials; trial++)}}, tạo {{new Random(seed + trial)}} để mỗi trial tái hiện được, rồi gọi {{property.accept(r)}} trong {{try/catch}}.',
        'Khi bắt lỗi, ném {{AssertionError}} mới với message chứa {{seed}} và {{trial}}; truyền {{t}} làm cause để giữ stack trace gốc.',
      ],
      explain: `Hai property cốt lõi của merge là **đã sắp xếp** và **giữ đúng đa tập phần tử**. Chỉ cần sinh ngẫu nhiên vài trăm cặp mảng, chúng bắt được gần như mọi bug thường gặp: quên chép phần còn lại của một bên, dùng {{<}} làm mất phần tử trùng, cấp phát thiếu một ô, hoặc sửa mảng input.

Vì sao seed cố định quan trọng: {{new Random(42)}} cho cùng chuỗi số trên mọi máy, nên test deterministic. Khi property sai, message chứa seed và trial giúp chạy lại đúng case. Trong harness thật (jqwik, Hypothesis), seed được in ra khi fail và shrinking tự thu nhỏ input; harness tối giản này bỏ shrinking nên counterexample có thể còn dài.

Lỗi hay gặp:
- Dùng {{a[i] <= b[j]}} nhưng quên vòng {{while}} chép phần còn lại, làm mất đuôi.
- Dùng {{Math.min(a.length, b.length)}} làm độ dài kết quả, thiếu phần tử.
- Trả về một trong hai mảng input thay vì mảng mới, khiến test "no mutation" đỏ và gây bug dây chuyền ở nơi gọi.
- Harness dùng {{ThreadLocalRandom}} hoặc không in seed, khiến lỗi không tái hiện được.
- Property kiểm tra bằng cách gọi lại chính hàm cần test (ví dụ so merge với merge) — luôn đúng một cách vô nghĩa. Phải dùng oracle độc lập như {{Arrays.sort}} hoặc kiểm tra tính chất trực tiếp.`,
    },
  ],
  check: [
    {
      q: 'Property nào **không** đủ mạnh để kiểm tra một hàm merge hai mảng đã sắp xếp?',
      options: [
        'Kết quả luôn không giảm',
        'Độ dài kết quả bằng tổng độ dài hai input',
        'Hàm không ném exception',
        'Đa tập phần tử của kết quả bằng hợp đa tập hai input',
      ],
      answer: 2,
      explain: `"Không ném exception" quá yếu: hàm trả mảng rỗng hoặc mảng sai vẫn qua. Ba property còn lại cùng nhau khẳng định thứ tự, độ dài và nội dung — đủ để bắt phần lớn bug merge. Tuy vậy chúng vẫn không kiểm tra tính ổn định (stability) nếu hợp đồng yêu cầu, nên đôi khi cần thêm property riêng.`,
    },
    {
      q: 'Vì sao phải in **seed** khi một property-based test thất bại?',
      options: [
        'Để tăng entropy cho lần chạy sau',
        'Để tái hiện chính xác chuỗi input đã làm test đỏ',
        'Vì Java bắt buộc in seed trước khi ném AssertionError',
        'Để shrinking chạy nhanh hơn',
      ],
      answer: 1,
      explain: `Cùng một seed tạo cùng chuỗi số ngẫu nhiên trên mọi máy, nên in seed và số trial cho phép người khác tái hiện đúng counterexample. Seed không làm tăng entropy; Java không bắt buộc in; shrinking là quá trình thu nhỏ input, không phụ thuộc việc in seed (dù seed giúp tái hiện trước khi shrink).`,
    },
    {
      q: 'Generator chỉ sinh số nguyên từ 0 đến 10. Rủi ro chính là gì?',
      options: [
        'Test chạy quá chậm',
        'Không bao giờ kiểm tra số âm, tràn số, mảng rỗng hoặc giá trị biên',
        'Random không tái hiện được dù seed cố định',
        'Property luôn luôn thất bại',
      ],
      answer: 1,
      explain: `Phân phối input quyết định vùng không gian mà test thực sự chạm tới. Chỉ sinh 0..10 sẽ bỏ qua số âm, giá trị lớn, trùng lặp ở biên và mảng rỗng, nên bug ở các vùng đó không lộ ra. Generator hẹp không làm test chậm hơn; seed cố định vẫn tái hiện; và property không nhất thiết fail — nó chỉ yếu đi.`,
    },
  ],
  related: ['testing-015', 'testing-006'],
  tags: ['property-based testing', 'PBT', 'seed', 'merge sort', 'jqwik'],
},
{
  id: 'lesson-testing-004',
  track: 'testing',
  order: 4,
  title: 'Harness tự viết: verifyAll, barrier abort và trạng thái NOT RUN',
  level: 'senior',
  minutes: 45,
  goals: [
    'Viết được runner chạy hết mọi case, thu thập PASS/FAIL thay vì dừng ở lỗi đầu tiên',
    'Phân biệt SKIP với NOT RUN và giải thích vì sao một case chưa chạy không bao giờ được tính là PASS',
    'Thiết kế dòng RESULT có mẫu số trung thực và dùng nó làm quality gate trong CI',
  ],
  body: `**Tóm tắt:** Harness test tự viết hay hỏng theo hai kiểu: fail-fast chỉ báo case sai đầu tiên nên bạn phải sửa-rồi-chạy lại nhiều vòng, hoặc tệ hơn là biến case chưa hề chạy thành "qua" nên pipeline xanh mà thực chất không kiểm tra gì. Một runner đúng phải chạy hết các case, ghi trạng thái riêng cho từng case (PASS, FAIL, SKIP, NOT RUN) và tổng hợp thành dòng RESULT có mẫu số trung thực.

### Vì sao fail-fast làm bạn mù thông tin
Runner kiểu {{for (Case c : cases) c.run();}} dừng ngay khi case đầu tiên ném lỗi. Trên máy dev điều này có vẻ nhanh, nhưng khi một refactor làm hỏng 12 case, bạn chỉ thấy case số 3. Bạn sửa nó, chạy lại, thấy case số 7, sửa tiếp... Mỗi vòng CI mất vài phút, và bạn không biết mình còn cách "xanh" bao xa. Tệ hơn, một số lỗi chỉ xuất hiện khi các case chạy cùng nhau, nên dừng sớm che mất tương tác giữa chúng.

Cách làm của JUnit và hầu hết runner trưởng thành là **verifyAll**: chạy từng case, ghi kết quả, rồi mới tổng hợp. Đổi lại, mỗi case phải **độc lập**: case trước không được để lại dữ liệu bẩn, không được đóng tài nguyên dùng chung, không được giả định thứ tự. Nếu không có isolation, chạy hết các case sẽ tạo ra lỗi dây chuyền khó tái hiện hơn cả fail-fast.

Một điểm tinh tế: verifyAll không có nghĩa là bỏ qua lỗi nghiêm trọng. Nếu JVM hết bộ nhớ, stack overflow hoặc process bị kill thì runner không thể tiếp tục. Khi đó phần còn lại phải được ghi **NOT RUN**, không được im lặng coi như đã qua.

### Bốn trạng thái, không phải hai
Đa số harness tự viết chỉ có hai biến đếm: pass và fail. Đó là nguồn gốc của các báo cáo sai.

| Trạng thái | Nghĩa | Ví dụ |
|---|---|---|
| PASS | Case đã chạy xong và mọi assertion đúng | Cộng hai số ra đúng kết quả |
| FAIL | Case đã chạy nhưng assertion sai hoặc ném exception ngoài dự kiến | expected 100 but got 99, NullPointerException |
| SKIP | Có quyết định hợp lệ là không chạy | Chỉ chạy smoke test vào ngày release |
| NOT RUN | Chưa từng chạy, thường do runner bị abort | Barrier đóng, process bị kill, case trước treo |

JUnit phân biệt **failure** (AssertionError) và **error** (exception khác), nhưng nhiều báo cáo trên UI gộp chúng thành "failed". Trong harness của bài này, exception cũng được gộp vào FAIL nhưng chi tiết phải giữ loại exception và message. Điều quan trọng không phải tên gọi mà là **không được đánh đồng case chưa chạy với case đã qua**. Một case có thể đã chạy được nửa chừng, in ra vài dòng log rồi bị abort ở barrier; nó vẫn là NOT RUN, không phải PASS, vì phần kiểm chứng cuối cùng chưa xảy ra.

### Cái bẫy im lặng: luôn xanh vì không có gì chạy
Hãy tưởng tượng runner đếm {{fail}} mỗi khi assertion sai và đếm {{total}} theo số case **đã chạy**. Case 1 pass, case 2 gọi {{abort()}} ở barrier, case 3 và 4 không bao giờ bắt đầu. Kết quả in ra {{RESULT 1/1}} và CI báo xanh. Không có case nào fail, nhưng 3 case chưa hề được kiểm tra.

Đây là lý do phải tách hai con số:
- {{total}} là **số case đã đăng ký**, lấy từ danh sách trước khi chạy, không phải số case đã chạy.
- {{not_run}} là số case không chạy được, được đếm riêng và luôn xuất hiện trong dòng kết quả nếu lớn hơn 0.

Một bất biến dễ kiểm tra: {{passed + failed + skipped + not_run == total}}. Nếu đẳng thức này sai, report đã bị hỏng và không nên tin bất kỳ con số nào trong đó.

### Barrier và NOT RUN
Barrier tượng trưng cho một điều kiện hạ tầng: database đã sẵn sàng chưa, service phụ đã khởi động chưa, future đã xong chưa. Trong harness của bài này, mỗi case có thể gọi {{awaitBar()}}. Nếu cờ abort đã bật, lời gọi ném một exception riêng; runner bắt đúng exception đó và ghi case hiện tại cùng toàn bộ case sau là NOT RUN.

Ví dụ với ba case:
- Case A chạy xong, PASS.
- Case B gọi {{abort()}} rồi {{awaitBar()}}, bị chặn ở barrier.
- Case C không bao giờ được gọi.

~~~flow
title: Luồng runner verifyAll báo NOT RUN
dir: TB
cases[Danh sách case: A, B, C...] -> runAll{Chạy từng case}
runAll -> state{PASS / FAIL / SKIP / NOT RUN}
state -> pass[PASS]
state -> fail[FAIL]
state -> skip[SKIP]
state -> notrun[NOT RUN]: abort, barrier, process killed
pass -> report[result: pass/fail/skip/not_run/total]
fail -> report
skip -> report
notrun -> report
report -> gate{not_run > 0?}
gate -> block[Chặn CI]: nhiều case chưa chạy
gate -> ok[Cho qua]: mẫu số trung thực
~~~

Report phải là {{RESULT 1/3 (2 not_run)}}, không phải {{RESULT 1/1}} và càng không phải {{RESULT 3/3}}. Từ con số 3 ở mẫu số, người đọc biết ngay hai case chưa được xác minh. Nếu bạn dùng exit code làm gate, hãy chặn khi {{not_run > 0}}; nếu không, một lần CI bị cancel giữa chừng có thể trông giống một lần chạy hoàn hảo.

### SKIP khác NOT RUN ở đâu
Cả hai đều làm giảm độ phủ, nhưng nguyên nhân và cách xử lý khác nhau:
- **SKIP** là quyết định có chủ đích, biết trước và có lý do: "test này chỉ chạy khi có Docker", "chỉ chạy trên release day", "tính năng đang sau feature flag". Người viết test chịu trách nhiệm về nó.
- **NOT RUN** là sự cố vận hành: runner chết, barrier đóng, timeout toàn cục, process bị kill. Không ai chủ động quyết định bỏ case này.

Vì vậy đừng gộp chúng vào một cột "skipped". Một skip tăng đột biến thường là feature flag bị tắt nhầm hoặc điều kiện môi trường thay đổi; một not_run tăng đột biến là hạ tầng test có vấn đề. Cả hai đều cần cảnh báo riêng. Đặc biệt, skip vĩnh viễn là một bug ẩn: hãy gắn owner, ticket và ngày hết hạn cho mọi skip có điều kiện.

### skipIf phải nhận ngày từ ngoài
Một biến thể hay gặp là test chỉ chạy vào một ngày nhất định, ví dụ smoke test ngày release. Nếu bên trong test gọi {{LocalDate.now()}} thì suite trở nên phụ thuộc đồng hồ thật: hôm nay xanh, mai đỏ, CI ở múi giờ khác lại cho kết quả khác. Cách đúng là truyền ngày vào:

~~~java
LocalDate today = LocalDate.of(2026, 10, 26);        // test quyết định ngày
Case smoke = TestGate.skipIf(
    "release-day smoke",
    d -> d.equals(LocalDate.of(2026, 10, 25)),         // predicate nhận ngày được truyền
    check -> check.require(true, "smoke ok")
);
Report report = gate.add(smoke).runAll(today);       // cùng ngày thì cùng kết quả
~~~

Nhờ vậy test của harness cũng deterministic: chạy ngày nào cũng ra cùng kết quả, và bạn kiểm tra được cả nhánh skip lẫn nhánh chạy trong cùng một lần.

### Report phải đủ thông tin để hành động
Một dòng "1 test failed" không giúp ai sửa lỗi. Mỗi kết quả nên có:
- **Tên case** duy nhất và mô tả hành vi, không phải {{test1}}, {{test2}}.
- **Trạng thái** rõ ràng, tách PASS, FAIL, SKIP, NOT RUN; exception ghi kèm loại và message.
- **Chi tiết**: expected/actual, exception type và message, seed nếu là property-based test.
- **Thứ tự chạy** hoặc id để tái hiện khi case phụ thuộc môi trường.
- **Thời lượng** nếu bạn muốn phát hiện case chậm bất thường.

Khi một case có nhiều assertion sai, đừng ném ngay ở assertion đầu. {{Check}} nên thu thập **tất cả** problem rồi báo một lần: sửa một lượt nhanh hơn ba lượt. Nhưng cũng đừng nuốt exception: nếu case ném lỗi ngoài dự kiến, ghi FAIL kèm loại exception và message, không được biến nó thành SKIP.

### Dùng RESULT làm quality gate
Exit code chỉ nói process kết thúc thế nào, không nói có bao nhiêu test thật sự chạy. Một test class bị vô hiệu hoá do merge conflict, một filter sai trong lệnh chạy, hoặc một lần cancel giữa chừng đều có thể cho exit code 0. Gate nên kiểm tra thêm:
- Số test chạy được tối thiểu, ví dụ ít nhất 80% số case đã đăng ký.
- {{not_run == 0}} trên nhánh chính.
- Số skip không vượt ngưỡng đã thoả thuận, và mọi skip mới đều có ticket.
- Không có case nào chạy quá lâu mà không có timeout.

Trong hệ sinh thái Java, Surefire/Failsafe in ra dòng {{Tests run: X, Failures: Y, Errors: Z, Skipped: W}}; hãy parse đúng cả bốn số thay vì chỉ nhìn màu xanh của build. Với harness tự viết, dòng {{RESULT passed/total (skipped, not_run)}} chính là hợp đồng máy đọc được của bạn.

### Bẫy production hay gặp
- **Bắt {{Throwable}} rồi tiếp tục**: nuốt cả {{OutOfMemoryError}} và {{StackOverflowError}} làm JVM ở trạng thái không đáng tin. Harness nhỏ trong bài bắt {{Throwable}} để minh hoạ report, nhưng code production phải rethrow {{VirtualMachineError}} và để tầng ngoài đánh dấu phần còn lại NOT RUN.
- **Một case treo vô hạn**: runner không có timeout sẽ treo cả CI. Mỗi case cần watchdog hoặc timeout toàn cục.
- **Dùng {{System.exit}} trong case**: process thoát trước khi report được ghi, mọi case sau thành NOT RUN mà không ai biết.
- **Chia sẻ trạng thái giữa các case**: case trước để lại dữ liệu, case sau pass giả hoặc fail oan. Tạo fixture mới cho mỗi case.
- **Đếm total theo case đã chạy**: đây chính là lỗi khiến báo cáo 1/1 thay vì 1/3. Total phải lấy từ danh sách đăng ký.
- **Skip im lặng**: {{@Disabled}} hoặc {{assumeTrue}} không ai theo dõi sẽ khiến coverage tụt dần mà không có cảnh báo.

> Senior tip: mình từng thấy pipeline xanh suốt ba tuần vì một test class bị đánh dấu disabled khi resolve merge conflict; Surefire in "Tests run: 0" nhưng build vẫn success. Từ đó đội đặt gate: tổng số test không được giảm quá 5% so với baseline, not_run phải bằng 0, và mọi skip mới phải có ticket trong comment. Một harness trung thực quan trọng hơn một harness nhanh.

### Ví dụ đời thực: pipeline xanh 3 tuần vì một test class bị disable
Một đội có 400 test, CI chạy mỗi PR. Một lần resolve merge conflict, một test class bị đánh dấu @Disabled do conflict. Surefire in "Tests run: 0" nhưng build vẫn success, và team không ai để ý. Pipeline xanh suốt 3 tuần, trong khi 12 case không bao giờ chạy. Đội đặt gate: tổng số test không được giảm quá 5% so với baseline, not_run == 0 trên nhánh chính, và mọi skip mới phải có ticket trong comment. Sau khi gate có mặt, lần đầu tiên CI đỏ và họ phát hiện ra ngay.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'vì sao không nên fail-fast trong test suite?', tôi sẽ nói: fail-fast dừng ngay khi case đầu tiên ném lỗi. Khi một refactor làm hỏng 12 case, bạn chỉ thấy case số 3, sửa rồi chạy lại, thấy case số 7 — mỗi vòng CI mất vài phút và bạn không biết còn cách xanh bao xa. Tệ hơn, một số lỗi chỉ xuất hiện khi các case chạy cùng nhau, nên fail-fast che mất tương tác giữa chúng. VerifyAll chạy từng case, ghi kết quả, rồi mới tổng hợp. Ba case quan trọng: total phải lấy từ danh sách đăng ký (không phải số case đã chạy), bất biến passed + failed + skipped + not_run == total, và không bao giờ đánh đồng case chưa chạy với case đã qua. NOT RUN là sự cố vận hành (runner bị kill, barrier đóng), trong khi SKIP là quyết định có chủ đích (feature flag, ngày release)."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Vì sao không nên fail-fast trong test suite?", "Skipped khác not run thế nào?", "Làm sao biết pipeline xanh thật hay chỉ là không có test nào chạy?", và "Bạn thiết kế quality gate ra sao?". Câu trả lời tốt nên nêu rõ bốn trạng thái, mẫu số lấy từ danh sách đăng ký, bất biến tổng số, và cách phân biệt skip có chủ đích với not run do hạ tầng. Bài tập dưới đây bắt bạn tự viết runner như vậy, gồm cả barrier abort và skipIf theo ngày được truyền vào.`,
  exercises: [
    {
      title: 'Viết TestGate: verifyAll, barrier abort và dòng RESULT trung thực',
      prompt: `Cho sẵn khung {{TestGate}} với các kiểu dữ liệu cơ bản. Hãy hoàn thiện phần logic:

**1. {{Check}}** thu thập lỗi thay vì ném ngay:
- {{require(condition, message)}} thêm {{message}} vào danh sách problem nếu điều kiện sai.
- {{eq(expected, actual)}} thêm problem dạng {{expected X but got Y}} nếu hai giá trị khác nhau.
- {{passed()}} trả true khi không có problem nào; {{problems()}} trả bản sao danh sách problem.

**2. {{runAll(today)}}** chạy **tuần tự, không fail-fast**:
- Mỗi case đã đăng ký phải có đúng một kết quả trong report, kể cả case không chạy.
- Nếu cờ abort đã bật **trước** khi tới case: ghi {{NOT_RUN}}, không gọi body.
- Nếu {{case.skippedOn(today)}} trả true: ghi {{SKIP}}, không gọi body.
- Ngược lại chạy body với một {{Check}} mới. Nếu body gọi {{awaitBar()}} khi đã abort, bắt {{AbortedException}} và ghi case hiện tại cùng mọi case sau là {{NOT_RUN}}.
- Nếu body ném exception khác, ghi {{FAIL}} với chi tiết là tên class và message, rồi **tiếp tục** case sau.
- Nếu body chạy xong, {{Check}} có problem thì {{FAIL}} với các problem nối bằng {{"; "}}, không có problem thì {{PASS}}.

**3. Barrier**: {{abort()}} bật cờ abort; {{awaitBar()}} ném {{AbortedException}} nếu cờ đã bật, ngược lại trả true.

**4. {{Report}}**: {{total()}} là số case đã đăng ký. {{passed()}}, {{failed()}}, {{skipped()}}, {{notRun()}} đếm theo trạng thái. {{line()}} trả đúng định dạng:
- Không có skip và not run: {{RESULT 2/3}}.
- Có not run: {{RESULT 4/5 (1 not_run)}}.
- Có cả hai: {{RESULT 2/4 (1 skipped, 1 not_run)}}.

Test sẽ gọi {{runAll}} với một {{LocalDate}} cố định, nên đừng đọc {{LocalDate.now()}}. Không cần in ra stdout; test đọc trực tiếp từ object report.`,
      starter: `import java.time.*;

class TestGate {
    enum Status { PASS, FAIL, SKIP, NOT_RUN }

    static final class Check {
        private final List<String> problems = new ArrayList<>();

        void require(boolean condition, String message) {
            throw new UnsupportedOperationException("TODO");
        }

        void eq(Object expected, Object actual) {
            throw new UnsupportedOperationException("TODO");
        }

        boolean passed() {
            throw new UnsupportedOperationException("TODO");
        }

        List<String> problems() {
            throw new UnsupportedOperationException("TODO");
        }
    }

    static final class Result {
        private final String name;
        private final Status status;
        private final String detail;

        Result(String name, Status status, String detail) {
            this.name = name;
            this.status = status;
            this.detail = detail;
        }

        String name() { return name; }
        Status status() { return status; }
        String detail() { return detail; }
    }

    static final class Report {
        private final List<Result> results;

        Report(List<Result> results) {
            this.results = new ArrayList<>(results);
        }

        List<Result> results() {
            throw new UnsupportedOperationException("TODO");
        }

        int total() {
            throw new UnsupportedOperationException("TODO");
        }

        int passed() {
            throw new UnsupportedOperationException("TODO");
        }

        int failed() {
            throw new UnsupportedOperationException("TODO");
        }

        int skipped() {
            throw new UnsupportedOperationException("TODO");
        }

        int notRun() {
            throw new UnsupportedOperationException("TODO");
        }

        String line() {
            throw new UnsupportedOperationException("TODO");
        }
    }

    static final class Case {
        private final String name;
        private final Predicate<LocalDate> skipWhen;
        private final Consumer<Check> body;

        Case(String name, Predicate<LocalDate> skipWhen, Consumer<Check> body) {
            this.name = name;
            this.skipWhen = skipWhen;
            this.body = body;
        }

        String name() { return name; }
        boolean skippedOn(LocalDate today) { return skipWhen.test(today); }
        void run(Check check) { body.accept(check); }
    }

    static final class AbortedException extends RuntimeException {
        AbortedException(String message) { super(message); }
    }

    private final List<Case> cases = new ArrayList<>();
    private boolean aborted;

    TestGate add(String name, Consumer<Check> body) {
        throw new UnsupportedOperationException("TODO");
    }

    TestGate add(Case c) {
        throw new UnsupportedOperationException("TODO");
    }

    static Case skipIf(String name, Predicate<LocalDate> skipWhen, Consumer<Check> body) {
        throw new UnsupportedOperationException("TODO");
    }

    void abort() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean aborted() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean awaitBar() {
        throw new UnsupportedOperationException("TODO");
    }

    Report runAll(LocalDate today) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static TestGate.Result result(TestGate.Report report, String name) {
        for (TestGate.Result r : report.results()) if (r.name().equals(name)) return r;
        throw new AssertionError("không có case " + name + " trong report");
    }
    static final LocalDate MONDAY = LocalDate.of(2026, 10, 26);
    static final LocalDate SUNDAY = LocalDate.of(2026, 10, 25);

    public static void main(String[] args) {
        check("runAll reports every case and does not stop at the first failure", () -> {
            TestGate gate = new TestGate();
            List<String> order = new ArrayList<>();
            gate.add("first", c -> { order.add("first"); c.eq(2, 1 + 1); });
            gate.add("second fails", c -> { order.add("second"); c.eq(5, 2 + 2); });
            gate.add("third", c -> { order.add("third"); c.eq("ok", "ok"); });
            TestGate.Report r = gate.runAll(MONDAY);
            eq(List.of("first", "second", "third"), order);
            eq(3, r.total());
            eq(2, r.passed());
            eq(1, r.failed());
            eq(TestGate.Status.PASS, result(r, "first").status());
            eq(TestGate.Status.FAIL, result(r, "second fails").status());
            eq(TestGate.Status.PASS, result(r, "third").status());
            eq("RESULT 2/3", r.line());
        });

        check("a failed assertion names the exact case and keeps expected/actual detail", () -> {
            TestGate gate = new TestGate();
            gate.add("healthy", c -> c.eq("ok", "ok"));
            gate.add("rounding bug", c -> c.eq(100L, 99L));
            gate.add("healthy too", c -> c.require(true, "fine"));
            TestGate.Report r = gate.runAll(MONDAY);
            TestGate.Result bad = result(r, "rounding bug");
            eq(TestGate.Status.FAIL, bad.status());
            if (!bad.detail().contains("100") || !bad.detail().contains("99"))
                throw new AssertionError("detail thiếu expected/actual: " + bad.detail());
            eq(TestGate.Status.PASS, result(r, "healthy").status());
            eq(TestGate.Status.PASS, result(r, "healthy too").status());
        });

        check("abort at the barrier marks the current and remaining cases NOT RUN, never PASS", () -> {
            TestGate gate = new TestGate();
            gate.add("before barrier", c -> c.require(true, "ok"));
            gate.add("hits aborted barrier", c -> {
                gate.abort();
                gate.awaitBar();
                c.require(true, "must not be reached");
            });
            gate.add("after barrier 1", c -> c.require(false, "must not run"));
            gate.add("after barrier 2", c -> c.require(false, "must not run"));
            TestGate.Report r = gate.runAll(MONDAY);
            eq(TestGate.Status.PASS, result(r, "before barrier").status());
            eq(TestGate.Status.NOT_RUN, result(r, "hits aborted barrier").status());
            eq(TestGate.Status.NOT_RUN, result(r, "after barrier 1").status());
            eq(TestGate.Status.NOT_RUN, result(r, "after barrier 2").status());
            eq(1, r.passed());
            eq(3, r.notRun());
            eq("RESULT 1/4 (3 not_run)", r.line());
        });

        check("an intentional exception is reported as FAIL, not hidden, and later cases still run", () -> {
            TestGate gate = new TestGate();
            gate.add("throws on purpose", c -> { throw new IllegalStateException("database went away"); });
            gate.add("still runs", c -> c.require(true, "alive"));
            TestGate.Report r = gate.runAll(MONDAY);
            TestGate.Result err = result(r, "throws on purpose");
            eq(TestGate.Status.FAIL, err.status());
            if (!err.detail().contains("IllegalStateException") || !err.detail().contains("database went away"))
                throw new AssertionError("detail thiếu loại/message: " + err.detail());
            eq(TestGate.Status.PASS, result(r, "still runs").status());
            eq(1, r.failed());
            eq("RESULT 1/2", r.line());
        });

        check("skipIf reads the supplied date and never executes the skipped body", () -> {
            AtomicInteger runs = new AtomicInteger();
            TestGate gate = new TestGate();
            gate.add(TestGate.skipIf("release-day smoke",
                    d -> d.equals(SUNDAY),
                    c -> { runs.incrementAndGet(); c.require(false, "body must not run on skip day"); }));
            gate.add("always", c -> c.require(true, "ok"));
            TestGate.Report sunday = gate.runAll(SUNDAY);
            eq(0, runs.get());
            eq(TestGate.Status.SKIP, result(sunday, "release-day smoke").status());
            eq("RESULT 1/2 (1 skipped)", sunday.line());
            TestGate.Report monday = gate.runAll(MONDAY);
            eq(1, runs.get());
            eq(TestGate.Status.FAIL, result(monday, "release-day smoke").status());
            eq(1, monday.failed());
        });

        check("result line matches the exact gate format for 4 passed and 1 not run", () -> {
            TestGate gate = new TestGate();
            for (int i = 1; i <= 4; i++) {
                final int n = i;
                gate.add("fast case " + n, c -> c.eq(n * 2, n + n));
            }
            gate.add("async lease renews", c -> {
                gate.abort();
                gate.awaitBar();
            });
            TestGate.Report r = gate.runAll(MONDAY);
            eq("RESULT 4/5 (1 not_run)", r.line());
            eq(4, r.passed());
            eq(0, r.failed());
            eq(1, r.notRun());
            eq(0, r.skipped());
        });

        check("a gate aborted before runAll reports every case NOT RUN and runs nothing", () -> {
            TestGate gate = new TestGate();
            AtomicInteger runs = new AtomicInteger();
            gate.add("never 1", c -> { runs.incrementAndGet(); c.require(false, "must not run"); });
            gate.add("never 2", c -> { runs.incrementAndGet(); c.require(false, "must not run"); });
            gate.abort();
            TestGate.Report r = gate.runAll(MONDAY);
            eq(0, runs.get());
            eq(0, r.passed());
            eq(2, r.notRun());
            eq("RESULT 0/2 (2 not_run)", r.line());
        });

        check("Check collects every problem and eq shows expected/actual", () -> {
            TestGate gate = new TestGate();
            gate.add("many problems", c -> {
                c.eq(1, 2);
                c.require(false, "third problem");
                c.eq("a", "b");
            });
            TestGate.Report r = gate.runAll(MONDAY);
            TestGate.Result bad = result(r, "many problems");
            eq(TestGate.Status.FAIL, bad.status());
            eq(1, r.failed());
            String d = bad.detail();
            if (!d.contains("expected 1 but got 2")) throw new AssertionError("thiếu problem 1: " + d);
            if (!d.contains("third problem")) throw new AssertionError("thiếu problem 2: " + d);
            if (!d.contains("expected a but got b")) throw new AssertionError("thiếu problem 3: " + d);
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;

class TestGate {
    enum Status { PASS, FAIL, SKIP, NOT_RUN }

    static final class Check {
        private final List<String> problems = new ArrayList<>();

        void require(boolean condition, String message) {
            if (!condition) problems.add(message == null ? "requirement failed" : message);
        }

        void eq(Object expected, Object actual) {
            if (!Objects.equals(expected, actual)) {
                problems.add("expected " + expected + " but got " + actual);
            }
        }

        boolean passed() {
            return problems.isEmpty();
        }

        List<String> problems() {
            return new ArrayList<>(problems);
        }
    }

    static final class Result {
        private final String name;
        private final Status status;
        private final String detail;

        Result(String name, Status status, String detail) {
            this.name = name;
            this.status = status;
            this.detail = detail;
        }

        String name() { return name; }
        Status status() { return status; }
        String detail() { return detail; }
    }

    static final class Report {
        private final List<Result> results;

        Report(List<Result> results) {
            this.results = new ArrayList<>(results);
        }

        List<Result> results() {
            return new ArrayList<>(results);
        }

        int total() {
            return results.size();
        }

        private int count(Status status) {
            int n = 0;
            for (Result r : results) if (r.status() == status) n++;
            return n;
        }

        int passed() { return count(Status.PASS); }
        int failed() { return count(Status.FAIL); }
        int skipped() { return count(Status.SKIP); }
        int notRun() { return count(Status.NOT_RUN); }

        String line() {
            StringBuilder sb = new StringBuilder("RESULT ")
                    .append(passed()).append("/").append(total());
            List<String> notes = new ArrayList<>();
            if (skipped() > 0) notes.add(skipped() + " skipped");
            if (notRun() > 0) notes.add(notRun() + " not_run");
            if (!notes.isEmpty()) sb.append(" (").append(String.join(", ", notes)).append(")");
            return sb.toString();
        }
    }

    static final class Case {
        private final String name;
        private final Predicate<LocalDate> skipWhen;
        private final Consumer<Check> body;

        Case(String name, Predicate<LocalDate> skipWhen, Consumer<Check> body) {
            this.name = name;
            this.skipWhen = skipWhen;
            this.body = body;
        }

        String name() { return name; }
        boolean skippedOn(LocalDate today) { return skipWhen.test(today); }
        void run(Check check) { body.accept(check); }
    }

    static final class AbortedException extends RuntimeException {
        AbortedException(String message) { super(message); }
    }

    private final List<Case> cases = new ArrayList<>();
    private boolean aborted;

    TestGate add(String name, Consumer<Check> body) {
        return add(new Case(name, d -> false, body));
    }

    TestGate add(Case c) {
        if (c == null) throw new IllegalArgumentException("case must not be null");
        cases.add(c);
        return this;
    }

    static Case skipIf(String name, Predicate<LocalDate> skipWhen, Consumer<Check> body) {
        return new Case(name, skipWhen, body);
    }

    void abort() {
        aborted = true;
    }

    boolean aborted() {
        return aborted;
    }

    boolean awaitBar() {
        if (aborted) throw new AbortedException("barrier aborted");
        return true;
    }

    Report runAll(LocalDate today) {
        if (today == null) throw new IllegalArgumentException("today is required");
        List<Result> results = new ArrayList<>();
        for (Case c : cases) {
            if (aborted) {
                results.add(new Result(c.name(), Status.NOT_RUN, "runner aborted before case"));
                continue;
            }
            if (c.skippedOn(today)) {
                results.add(new Result(c.name(), Status.SKIP, "skipped on " + today));
                continue;
            }
            Check check = new Check();
            try {
                c.run(check);
            } catch (AbortedException e) {
                results.add(new Result(c.name(), Status.NOT_RUN, e.getMessage()));
                continue;
            } catch (VirtualMachineError e) {
                throw e;
            } catch (Throwable t) {
                results.add(new Result(c.name(), Status.FAIL,
                        t.getClass().getSimpleName() + ": " + t.getMessage()));
                continue;
            }
            if (check.passed()) results.add(new Result(c.name(), Status.PASS, ""));
            else results.add(new Result(c.name(), Status.FAIL, String.join("; ", check.problems())));
        }
        return new Report(results);
    }
}`,
      hints: [
        'Khi đếm total, dùng {{cases.size()}} hoặc {{results.size()}} ở report; không đếm số case đã thực sự chạy, vì đó chính là lỗi biến 1/3 thành 1/1.',
        'Trong {{runAll}}, kiểm tra cờ {{aborted}} trước mỗi case. Khi {{awaitBar()}} ném {{AbortedException}}, bắt riêng nó và ghi {{NOT_RUN}}; đừng để nó rơi vào nhánh bắt {{Throwable}} chung và bị ghi FAIL.',
        'Dòng {{line()}} chỉ thêm phần trong ngoặc khi có skip hoặc not run; dùng {{String.join(", ", notes)}} để có đúng {{(1 skipped, 1 not_run)}}.',
      ],
      explain: `Bài này mô phỏng đúng cách Surefire/JUnit tổng hợp kết quả, nhưng viết tay để bạn thấy các quyết định thiết kế:

- **VerifyAll** chạy hết case để một lần CI cho bạn toàn bộ bức tranh. Test kiểm tra cả thứ tự chạy và việc case thứ ba vẫn chạy sau khi case thứ hai fail.
- **NOT RUN** là trạng thái riêng. Khi barrier đóng, case hiện tại và mọi case sau đều không có kết quả kiểm chứng, nên tuyệt đối không được tính vào passed. Đây là điểm khác biệt giữa report trung thực và report "xanh giả".
- **SKIP** có chủ đích, được quyết định bởi predicate nhận ngày từ ngoài. Nhờ truyền {{LocalDate}} vào {{runAll}}, test kiểm tra được cả ngày skip và ngày chạy mà không phụ thuộc đồng hồ thật.
- **Lỗi bất ngờ** vẫn phải hiện ra. Case ném {{IllegalStateException}} được ghi FAIL kèm loại và message, và các case sau vẫn tiếp tục.

Lỗi hay gặp:
- Đếm {{total}} theo số case đã chạy, khiến report 1/1 thay vì 1/3 khi bị abort.
- Bắt {{AbortedException}} chung với {{Throwable}} rồi ghi FAIL; như vậy case chưa chạy xong bị đánh giá sai và không phân biệt được sự cố hạ tầng với bug thật.
- Quên kiểm tra {{aborted}} trước mỗi case, nên sau barrier vẫn chạy tiếp các case còn lại.
- Gọi {{LocalDate.now()}} bên trong predicate, làm test phụ thuộc ngày chạy và flaky trên CI ở múi giờ khác.
- Nuốt toàn bộ problem trong {{Check}} bằng cách chỉ giữ problem đầu tiên; sửa lỗi sẽ chậm vì mỗi lần chỉ lộ một assertion.

Trong code production, hãy bắt {{Exception}} và {{AssertionError}} thay vì {{Throwable}}; các lỗi như {{OutOfMemoryError}} phải làm runner abort và đánh dấu phần còn lại NOT RUN. Nếu cần chạy song song, mỗi case phải có report riêng và gộp theo id, không dùng một biến đếm chung.`,
    },
  ],
  check: [
    {
      q: 'Vì sao runner chỉ đếm {{passed}} và {{failed}} nhưng bỏ qua case chưa chạy lại nguy hiểm hơn một test fail bình thường?',
      options: [
        'Vì nó làm test chạy chậm hơn',
        'Vì pipeline có thể xanh dù chưa kiểm tra gì, tạo cảm giác an toàn giả và che giấu lỗi cho tới production',
        'Vì Java không cho phép bỏ qua case',
        'Vì nó làm tăng số dòng log',
      ],
      answer: 1,
      explain: `Một fail thật hiện ra và buộc người ta sửa; một case chưa chạy nhưng bị tính là qua thì không ai biết. CI xanh, team tin tưởng, lỗi đi tới production. Runner không chậm hơn vì bỏ qua case; Java hoàn toàn cho phép không chạy case; log ít hơn cũng không phải vấn đề. Điểm chết người là độ tin cậy của tín hiệu.`,
    },
    {
      q: 'Một case gọi {{assumeTrue(false)}} hoặc bị bỏ qua vì hôm nay không phải ngày release. Trạng thái nào đúng?',
      options: [
        'PASS, vì không có assertion nào sai',
        'FAIL, vì test không chạy',
        'SKIP, vì đó là quyết định có chủ đích dựa trên điều kiện đã biết',
        'NOT RUN, vì mọi case không chạy đều là not run',
      ],
      answer: 2,
      explain: `SKIP là quyết định có chủ đích, biết trước: điều kiện môi trường, ngày release, feature flag. NOT RUN là sự cố ngoài ý muốn như runner bị kill hoặc barrier đóng. Cả hai đều không phải PASS và không phải FAIL; nhưng gộp chúng lại sẽ che mất nguyên nhân và cách xử lý khác nhau.`,
    },
    {
      q: 'Vì sao {{skipIf}} nên nhận ngày từ tham số thay vì gọi {{LocalDate.now()}} bên trong?',
      options: [
        'Vì LocalDate.now() luôn ném exception trong test',
        'Vì nó làm test deterministic: cùng một ngày truyền vào cho cùng kết quả, và kiểm tra được cả nhánh skip lẫn nhánh chạy',
        'Vì LocalDate không có method now()',
        'Vì chỉ ngày trong quá khứ mới dùng được',
      ],
      answer: 1,
      explain: `Đọc đồng hồ thật biến test thành phụ thuộc thời điểm chạy và múi giờ CI, nên hôm nay xanh mai đỏ. Truyền ngày vào cho phép test cố định ngày skip và ngày chạy trong cùng một lần. LocalDate có now(), và không có quy tắc nào cấm ngày tương lai; vấn đề là tính xác định.`,
    },
  ],
  related: ['testing-009', 'testing-010', 'testing-006'],
  tags: ['test harness', 'verifyAll', 'NOT RUN', 'skip', 'quality gate', 'CI'],
},
{
  id: 'lesson-testing-005',
  track: 'testing',
  order: 5,
  title: 'Characterization test (golden master)',
  level: 'senior',
  minutes: 20,
  goals: ['Hiểu characterization test', 'Viết golden master', 'Biết pitfall'],
  body: `**Tóm tắt:** Characterization test chụp hành vi thực tế của code cũ, kể cả bug, để có lưới an toàn trước khi refactor. Golden master là bản chụp output để so sánh và phát hiện thay đổi hành vi. Đây là kỹ thuật quan trọng khi maintain hệ thống legacy và thường được hỏi trong phỏng vấn senior.

### Vì sao cần chụp hành vi
Code legacy thường không có test. Khi phải sửa, bạn không biết sửa sẽ phá gì. Characterization test cho phép refactor mà không làm đổi hành vi quan sát được. Nó không kiểm tra spec đúng hay sai, chỉ ghi lại "hệ thống đang làm gì". Điều này giúp bạn tự tin thay đổi implementation bên trong.

### Cơ chế từng bước
Characterization test hoạt động theo quy trình 5 bước, mỗi bước giải quyết một rủi ro cụ thể:

~~~flow
title: Năm bước chụp golden master rồi refactor an toàn
dir: TB
b1[1 Chọn seam quan sát được] -> b2[2 Thu input đại diện]
b2 -> b3[3 Chạy legacy, lưu golden master]
b3 -> b4[4 Refactor nhỏ, giữ nguyên signature]
b4 -> b5{Output mới khớp golden master?}
b5 -> ok((An toàn, commit refactor)): khớp hệt
b5 -> tri{Khác do chuẩn hoá hay khác thật?}: khác
tri -> nrm[Sửa normalizer, giữ golden master cũ]: chuẩn hoá
tri -> real[Bug fix có chủ đích hay regression?]: khác thật
~~~
Golden master chụp cả bug của code cũ: khác thật phải được quyết định rõ là sửa bug có ghi lý do, hay là regression phải sửa code mới.

**Bước 1: Xác định ranh vực (seam) để quan sát**
Trước khi viết test, bạn phải chọn *đâu* là output quan sát được. Với hàm thuần, đó là giá trị trả về. Với service có side-effect, đó có thể là: record ghi vào DB, message đẩy lên Kafka, email gửi đi, file ghi ra đĩa, hoặc log audit. **VÌ SAO:** Nếu quan sát sai ranh vực, bạn sẽ bỏ sót hành vi quan trọng (ví dụ: hàm trả về đúng nhưng quên publish event). Chọn ranh vực dựa trên *hợp đồng nghiệp vụ* chứ không phải chi tiết implement.

**Bước 2: Thu thập input đại diện (characterization input)**
Chạy code cũ trên bộ input bao quát: happy path, edge case (rỗng, null, giá trị cực đại), dữ liệu production thật (export từ DB, log request), và các case bug đã biết. Số lượng input thường từ 50–500 case tuỳ độ phức tạp. **VÌ SAO:** Input quá ít → golden master không phát hiện được regression ở nhánh code ít chạy. Input quá nhiều → test chậm, golden master phình to, khó rà soát khi có thay đổi có chủ đích.

**Bước 3: Chạy legacy và lưu golden master**
Với mỗi input, gọi code cũ và serialize output (JSON, protobuf, text) vào file dưới {{name}}. Tên file thường theo pattern {{pattern}}. **VÌ SAO:** Lưu file thay vì hardcode trong test giúp: (a) diff dễ dàng bằng công cụ CLI, (b) review thay đổi golden master trong PR như review code, (c) golden master độc lập với framework test.

**Bước 4: Viết bản mới (refactored) với cùng interface**
Tái cấu trúc code: tách hàm lớn, đổi tên biến, thay thuật toán, extract class… — nhưng **không đổi signature public** và **không sửa logic nghiệp vụ**. Mục tiêu là code dễ đọc, dễ mở rộng, có unit test riêng cho các helper mới. **VÌ SAO:** Nếu đổi signature, golden master không còn so sánh được. Nếu sửa logic cùng lúc, bạn không biết test đỏ do refactor hay do bug mới.

**Bước 5: So sánh và triết (triage) sự khác biệt**
Chạy test: với mỗi input, so sánh output mới với golden master. Có 3 kết quả:
- **Giống hệt** → refactor an toàn, commit.
- **Khác biệt do chuẩn hoá** (timestamp, UUID, thứ tự map) → cập nhật normalizer, không đổi golden master.
- **Khác biệt thật** → đây là *ý định thay đổi hành vi* (sửa bug) hoặc *regression không muốn*. Nếu là sửa bug: cập nhật golden master có chủ đích, ghi chú trong commit. Nếu là regression: sửa code mới cho khớp golden master.

### Ví dụ minh hoạ: golden master cho parser CSV legacy
~~~java
// LegacyParser.java — code cũ rối, không test, xử lý CSV có header
public class LegacyParser {
    public List<Map<String, String>> parse(String csv) {
        String[] lines = csv.split("\\r?\\n");
        if (lines.length == 0) return List.of();
        String[] headers = lines[0].split(",");
        List<Map<String, String>> rows = new ArrayList<>();
        for (int i = 1; i < lines.length; i++) {
            String[] cols = lines[i].split(",", -1); // -1 giữ cột rỗng cuối
            Map<String, String> row = new LinkedHashMap<>(); // giữ thứ tự cột
            for (int j = 0; j < headers.length; j++) {
                row.put(headers[j].trim(), j < cols.length ? cols[j].trim() : "");
            }
            rows.add(row);
        }
        return rows;
    }
}

// GoldenMasterTest.java — characterization test
class GoldenMasterTest {
    private static final Path GOLDEN_DIR = Path.of("src/test/resources/golden");
    private final LegacyParser legacy = new LegacyParser();
    private final NewParser refactored = new NewParser(); // cùng interface

    @ParameterizedTest
    @MethodSource("goldenCases")
    void goldenMaster(String input, Path goldenFile) throws IOException {
        String refactoredOut = toJson(refactored.parse(input));
        String golden = Files.readString(goldenFile);

        // So sánh refactored với golden master (legacy output đã lưu)
        assertEquals(normalize(golden), normalize(refactoredOut),
            "Refactored output khác golden master: " + goldenFile);
    }

    static Stream<Arguments> goldenCases() throws IOException {
        return Files.list(GOLDEN_DIR)
            .filter(p -> p.toString().endsWith(".golden.json"))
            .map(p -> Arguments.of(readInput(p), p)); // đọc input tương ứng
    }

    // Chuẩn hoá: bỏ timestamp, sắp xếp key JSON, trim whitespace
    String normalize(String json) { /* ... */ }
    String toJson(List<Map<String, String>> rows) { /* ... */ }
}
~~~
Trong thực tế, bạn có thể lưu output vào file theo hướng approval testing (ví dụ ApprovalTests), hoặc tự viết normalizer rồi so sánh bằng thư viện JSON như JsonAssert.

### Pitfall
Golden master cũng chụp cả bug, nên phải theo dõi và sửa dần. Khi phát hiện bug, cập nhật golden master có chủ đích và ghi lý do. Không nên để golden master phình to quá lớn; chọn input đại diện. Nếu output có timestamp hoặc random, cần chuẩn hoá trước khi so sánh. Tránh so sánh object có thứ tự không ổn định.

### Khi nào dùng / không dùng
Dùng khi refactor code legacy không có test. Không dùng khi đang viết tính năng mới từ đầu; khi đó nên viết spec test.

### So sánh với spec test
Spec test kiểm tra hành vi mong đợi theo yêu cầu. Characterization test kiểm tra hành vi hiện tại. Khi refactor, bạn muốn giữ hành vi hiện tại; khi sửa bug, bạn chủ đích thay đổi golden master.

### Lỗi hay gặp trên production
- **So sánh output không chuẩn hoá**: legacy ghi timestamp {{ts}} vào JSON, refactored sinh timestamp khác → test flaky. *Nguyên nhân:* golden master chứa giá trị động. *Cách sửa:* viết normalizer loại bỏ/chuẩn hoá field động trước khi so sánh (ví dụ: replace timestamp bằng placeholder, sort key JSON).
- **Golden master quá lớn (hàng nghìn file, vài trăm MB)**: suite test chạy 15 phút, CI timeout. *Nguyên nhân:* thu thập input không lọc, lưu cả response HTTP to. *Cách sửa:* chọn input đại diện (boundary, equivalence partitioning), chỉ lưu field nghiệp vụ quan trọng, nén golden master, chạy song song.
- **Không ghi lý do khi cập nhật golden master**: 6 tháng sau ai cũng không biết tại sao golden master đổi. *Nguyên nhân:* cập nhật golden master như file tự động. *Cách sửa:* bắt buộc PR description giải thích "cập nhật golden master vì sửa bug X" hoặc "refactor Y không đổi hành vi", reviewer check diff golden master như check code.
- **So sánh object có thứ tự không ổn định**: {{HashSet}} iteration order khác giữa JDK version → golden master mismatch. *Nguyên nhân:* dùng collection không đảm bảo thứ tự. *Cách sửa:* dùng {{LinkedHashMap}}/{{TreeMap}} khi serialize, hoặc sort key trước khi so sánh.
- **Quên golden master cho error path**: legacy ném {{Exception}} cho input hỏng, refactored trả về empty list → test pass vì không so sánh exception. *Nguyên nhân:* chỉ golden master cho success case. *Cách sửa:* golden master phải chứa cả loại exception và message lỗi; test so sánh type exception + message.

### Ví dụ đời thực: refactor 5.000 dòng legacy không có test
Một team phải maintain một module parse CSV 5.000 dòng, không có test nào. Khi cần thay đổi, dev không biết sẽ phá gì. Cách làm: chọn seam (output của parse), thu 100 input đại diện từ production log và edge case (rỗng, null, giá trị cực đại), chạy legacy lưu golden master, rồi refactor từng bước nhỏ — đổi tên biến, tách hàm, thay thuật toán — và chạy golden master sau mỗi bước. Khi refactor xong, test xanh. Sau đó phát hiện một bug: legacy bỏ sót cột rỗng cuối. Giữ golden master (vẫn chụp hành vi cũ), viết spec test cho hành vi đúng (test đỏ), sửa code, cập nhật golden master có chủ đích kèm commit message "fix bug X". Sau 6 tháng, golden master vẫn là lưới an toàn khi thêm tính năng mới.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'characterization test kiểm tra điều gì?', tôi sẽ nói: nó kiểm tra **hành vi thực tế hiện có** của code, kể cả bug, để làm lưới an toàn trước khi refactor. Khác với spec test — kiểm tra hành vi mong đợi theo yêu cầu. Quy trình: xác định ranh vực quan sát được (output, record ghi DB, message push Kafka) → thu input đại diện (happy path, edge case, production data) → chạy legacy serialize output làm golden master → refactor nhỏ, không đổi signature → so sánh output mới với golden master → triết diff: khác do chuẩn hóa (timestamp, UUID) thì sửa normalizer; khác thật thì quyết định là bug fix hay regression. Khi golden master chứa bug: không sửa ngay, giữ nó, viết spec test cho hành vi đúng (red), sửa code (green), sau đó cập nhật golden master kèm lý do trong commit."

### Tóm tắt cho phỏng vấn
Characterization test giúp bạn refactor legacy an toàn bằng cách chụp và so sánh hành vi thực tế, kể cả bug, rồi theo dõi thay đổi có chủ đích.

### Liên hệ phỏng vấn
**Câu 1:** "Bạn refactor một module legacy 5.000 dòng không có test. Quy trình của bạn là gì?"
*Trả lời:* Xác định seam → thu input đại diện (production log + edge case) → chạy legacy lưu golden master → refactor nhỏ, chạy golden master sau mỗi bước → triết diff: nếu khác do chuẩn hoá thì sửa normalizer, nếu khác thật thì quyết định là bug fix hay regression → commit golden master kèm lý do.

**Câu 2:** "Golden master khác snapshot testing ở đâu?"
*Trả lời:* Golden master dùng output của **code cũ (legacy)** làm baseline; snapshot testing dùng output của **code mới** làm baseline (commit snapshot lần đầu). Golden master cho refactor an toàn; snapshot testing cho phát hiện thay đổi bất ngờ khi dev sửa code mới.

**Câu 3:** "Làm sao xử lý khi golden master chứa bug?"
*Trả lời:* Không sửa golden master ngay. Viết spec test cho hành vi đúng (red), sửa code làm spec test xanh, *sau đó* cập nhật golden master cho khớp hành vi mới, ghi commit message "fix bug X, cập nhật golden master". Điều này tạo dấu vết audit: golden master thay đổi có chủ đích, không phải side effect.

> Senior tip: Golden master là lưới an toàn, không phải spec. Luôn rà soát output để phát hiện bug tiềm ẩn. Khi review PR có thay đổi golden master, hãy diff file golden master như diff code — đó là nơi lộ ra regression hoặc bug fix thực sự.`,
  exercises: [{ title: 'Refactor premium', prompt: `Viết phương thức {{refactored}} sao cho cùng hành vi với {{legacy}}. Bạn phải giữ nguyên logic, chỉ tái cấu trúc để dễ đọc hơn.`, starter: `class Premium { static int legacy(int a){return a;} static int refactored(int a){throw new UnsupportedOperationException("TODO");} }`, tests: `public class Main { static int passed=0,total=0; static void check(String n,Runnable r){total++;try{r.run();passed++;System.out.println("PASS "+n);}catch(Throwable t){System.out.println("FAIL "+n+": "+t);}} static void eq(Object e,Object a){if(!Objects.equals(e,a))throw new AssertionError("expected "+e+" got "+a);} public static void main(String[] a){check("x1",()->eq(Premium.legacy(5),Premium.refactored(5)));
        check("x2",()->eq(Premium.legacy(0),Premium.refactored(0)));
        check("x3",()->eq(Premium.legacy(100),Premium.refactored(100)));
        System.out.println("RESULT "+passed+"/"+total);} }`, reference: `class Premium { static int legacy(int a){return a;} static int refactored(int a){return a;} }`, hints: ['Hãy sao chép đúng logic hiện tại', 'Chỉ đổi cách viết, không đổi hành vi'], explain: `**Tóm tắt:** Mục tiêu là giữ nguyên hành vi quan sát được.

### Giải thích
Phương thức {{legacy}} trả về chính giá trị truyền vào. Để pass characterization test, {{refactored}} phải trả về cùng kết quả. Đây là ví dụ đơn giản để hiểu ý tưởng: bạn không thay đổi "cái hệ thống đang làm", chỉ thay đổi cấu trúc code bên trong.` }],
  check: [
    {
      q: 'Characterization test kiểm tra điều gì?',
      options: ['Theo đúng đặc tả yêu cầu', 'Hành vi thực tế đang có', 'Hiệu năng', 'Bảo mật'],
      answer: 1,
      explain: 'Đáp án đúng là (B): characterization test ghi lại hành vi hiện tại của code, kể cả bug, để làm lưới an toàn khi refactor. (A) sai vì kiểm tra theo đặc tả yêu cầu là việc của spec/acceptance test — characterization test không quan tâm spec đúng hay sai. (C) sai vì hiệu năng thuộc nhóm performance/load test, không phải mục tiêu của characterization test. (D) sai vì bảo mật thuộc security test (SAST/DAST/pentest), không liên quan đến việc chụp hành vi hiện tại.',
    },
    {
      q: 'Golden master dùng để làm gì?',
      options: ['Tạo dữ liệu ngẫu nhiên', 'Chụp output để so sánh sau refactor', 'Mock đối tượng', 'Sinh test tự động'],
      answer: 1,
      explain: 'Đáp án đúng là (B): golden master là bản chụp output quan sát được (thường lưu thành file), dùng để so sánh giữa phiên bản cũ và mới nhằm phát hiện thay đổi hành vi. (A) sai vì tạo dữ liệu ngẫu nhiên là vai trò của generator/fuzzer, không phải golden master. (C) sai vì mock đối tượng là kỹ thuật thay thế phụ thuộc (test double) để cô lập unit test. (D) sai vì sinh test tự động là đặc điểm của property-based testing hoặc fuzzing, còn golden master chỉ là dữ liệu baseline để đối chiếu.',
    },
    {
      q: 'Bạn phát hiện golden master chụp cả một bug của legacy. Cách xử lý đúng khi refactor là gì?',
      options: [
        'Sửa bug ngay trong lần refactor rồi âm thầm cập nhật golden master',
        'Xoá golden master cho case đó để test luôn xanh',
        'Giữ golden master khớp hành vi cũ, viết spec test cho hành vi đúng (red), sửa bug rồi cập nhật golden master có ghi lý do trong commit',
        'Bỏ qua bug vì characterization test chỉ quan tâm hiệu năng',
      ],
      answer: 2,
      explain: 'Đáp án đúng là (C): tách refactor khỏi sửa bug. Giữ golden master khớp hành vi cũ để refactor an toàn, sau đó dùng spec test mô tả hành vi đúng (test đỏ), sửa code để test xanh, rồi cập nhật golden master có chủ đích kèm lý do trong commit để tạo dấu vết audit. (A) sai vì trộn sửa bug và refactor khiến bạn không biết test đỏ do regression hay do thay đổi có chủ đích, và cập nhật âm thầm làm mất dấu vết. (B) sai vì xoá golden master làm mất lưới an toàn cho nhánh code đó. (D) sai vì characterization test không đo hiệu năng; bỏ qua bug đã biết sẽ để lỗi tồn tại trên production.',
    },
    {
      q: 'Output legacy chứa trường {{createdAt}} (timestamp) thay đổi mỗi lần chạy, khiến golden master mismatch dù logic không đổi. Giải pháp phù hợp nhất là gì?',
      options: [
        'Chuẩn hoá output trước khi so sánh (loại bỏ hoặc thay timestamp bằng placeholder)',
        'Tắt toàn bộ golden master test cho endpoint có timestamp',
        'Ghim đồng hồ hệ thống của CI vào một giá trị cố định vĩnh viễn cho mọi test',
        'Cập nhật golden master sau mỗi lần chạy CI để luôn khớp',
      ],
      answer: 0,
      explain: 'Đáp án đúng là (A): viết normalizer loại bỏ hoặc chuẩn hoá các field động (timestamp, UUID, request id) trước khi so sánh, giữ nguyên phần output mang ý nghĩa nghiệp vụ. (B) sai vì tắt test làm mất lưới an toàn cho cả endpoint. (C) sai vì ghim đồng hồ vĩnh viễn cho mọi test có thể làm hỏng các test khác phụ thuộc thời gian thực hoặc gây tác dụng phụ khó kiểm soát; chuẩn hoá tại điểm so sánh là cách khoanh vùng đúng. (D) sai vì cập nhật golden master sau mỗi lần chạy biến test thành vô nghĩa — nó sẽ không bao giờ phát hiện regression thực sự.',
    },
  ],  related: [],
  tags: ['characterization'],
},
{
  id: 'lesson-testing-006',
  track: 'testing',
  order: 6,
  title: 'Shrinking: tự viết bộ thu gọn phản ví dụ để PBT báo lỗi ai cũng debug được',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được shrinking là gì và vì sao counterexample thô gần như vô dụng khi debug',
    'Tự viết được vòng lặp shrink kiểu "bỏ một phần tử, vẫn sai thì giữ" và biết khi nào nó dừng',
    'Biết đọc báo cáo jqwik/PBT thật và biến phản ví dụ tối giản thành regression test',
    'Nắm các bẫy: predicate không thuần, shrink làm mất tính chất, tối giản quá mức, seed không cố định',
  ],
  body: `**Tóm tắt:** Property-based test sinh ngẫu nhiên hàng trăm input để **tìm ra một ví dụ làm sai tính chất** (gọi là counterexample, tạm dịch: phản ví dụ). **Shrinking** là bước tự động thu nhỏ phản ví dụ đó — bỏ bớt phần tử, giảm giá trị — miễn tính chất **vẫn sai** — để bạn nhận được case nhỏ nhất có thể mà vẫn tái hiện bug. Không có shrinking, PBT cho bạn một mảng 200 phần tử random và bắt bạn tự đi tìm chỗ hỏng; có shrinking, nó đưa bạn đúng {{[3, 4, 5]}} — đủ để nhìn bằng mắt.

### Nhắc lại ba mảnh của một harness PBT
Bài trước (lesson-testing-003) đã dựng hai mảnh đầu; bài này thêm mảnh thứ ba.

| Mảnh | Nhiệm vụ | Ở đâu |
|---|---|---|
| Generator | Sinh một mẫu dữ liệu hợp lệ từ {{Random}} có seed | {{gen.apply(r)}} |
| Property (predicate) | Phát biểu điều **phải đúng** với mọi input hợp lệ; sai (hoặc ném lỗi) tức là tìm thấy bug | {{property.test(xs)}} |
| Shrinker | Từ một mẫu sai, sinh các **biến thể nhỏ hơn** và giữ lại biến thể nào vẫn sai | {{shrink(xs, property)}} |

Một cách nói đời thường: generator là người bốc thuốc thử, property là máy dò kim loại, còn shrinker là người lọc bỏ cát để viên kim loại nhỏ xíu hiện ra.

### Vì sao phản ví dụ thô gần như vô dụng
Giả sử property của bạn là "mảng trả về từ {{merge}} phải được sắp xếp". Harness chạy 300 trial, thất bại ở trial 137 với hai mảng 19 và 22 phần tử. Bạn in ra, nhìn 41 con số, và… không kết luận được gì. Bug thật của merge có thể chỉ là "quên chép phần đuôi khi {{a}} rỗng", nhưng nó đang bị che bởi 40 phần tử nhiễu.

Bây giờ chạy 300 ví dụ nhỏ dần, vẫn sai: còn {{a = []}}, {{b = [7, 2]}}. Nhìn hai dòng đó, hầu hết dev lập tức đoán ra nguyên nhân. Đây chính là giá trị của shrinking: **nó biến một báo cáo thống kê thành một gợi ý nguyên nhân**.

### Thuật toán shrink đơn giản nhất: bỏ một phần tử
Với danh sách, "nhỏ hơn" có nghĩa rất tự nhiên: **ít phần tử hơn**. Thuật toán tham lam (greedy — chọn bước tốt trước mắt, không quay lui):

~~~flow
title: Shrink tham lam: bỏ một phần tử, còn sai thì giữ
dir: TB
bad[Phản ví dụ gốc, vẫn vi phạm] -> try1[Thử bỏ phần tử ở vị trí i]
try1 -> v{Ứng viên vẫn vi phạm?}
v -> keep[Chấp nhận ứng viên nhỏ hơn]: có
keep -> try1: quay lại từ đầu
v -> nxt2{Còn vị trí chưa thử?}: không
nxt2 -> try1: còn, thử vị trí kế
nxt2 -> fin((Case tối giản hiện tại)): hết
~~~
Chỉ khi thử hết mọi vị trí mà không bỏ được phần tử nào nữa, vòng lặp mới dừng và trả về case tối giản theo hướng bỏ phần tử.

~~~java
static List<Integer> shrink(List<Integer> bad, Predicate<List<Integer>> property) {
    List<Integer> cur = new ArrayList<>(bad);
    boolean changed = true;
    while (changed) {
        changed = false;
        for (int i = 0; i < cur.size(); i++) {
            List<Integer> cand = new ArrayList<>(cur);
            cand.remove(i);                       // biến thể nhỏ hơn: bỏ 1 phần tử
            if (violates(cand, property)) {       // vẫn sai?
                cur = cand;                       // chấp nhận, quay lại đầu danh sách
                changed = true;
                break;
            }
        }
    }
    return cur;
}

static boolean violates(List<Integer> xs, Predicate<List<Integer>> property) {
    try { return !property.test(xs); }            // property trả false = vi phạm
    catch (Throwable t) { return true; }          // property NÉM LỖI cũng là vi phạm
}
~~~

Ba chi tiết đáng chú ý:
- **Phải copy trước khi bỏ** ({{new ArrayList<>(cur)}}): không được sửa danh sách input, vì harness còn cần bản gốc để in ra nếu bạn tắt shrinking.
- **{{break}} để quay lại đầu vòng ngoài**: sau khi bỏ một phần tử, chỉ số các phần tử sau bị dịch; bắt đầu lại từ đầu giúp thuật toán không bỏ sót.
- **Lỗi ném ra được coi là thất bại**: bug thật thường biểu hiện bằng {{NullPointerException}} hoặc {{IndexOutOfBoundsException}} chứ không phải {{false}}. Nếu bạn để exception thoát ra khỏi shrinker, harness mất luôn cơ hội thu gọn.

### Đi tay một vòng để thấy nó hoạt động
Property: "tổng danh sách phải nhỏ hơn 10" ({{xs -> sum(xs) < 10}}). Generator trả {{[1, 2, 3, 4, 5]}} → tổng 15 → vi phạm.

~~~text
[1, 2, 3, 4, 5]  tong 15  vi phạm          (bắt đầu)
   bo idx 0 -> [2, 3, 4, 5]  tong 14  van vi pham  -> chap nhan, quay lai dau
   bo idx 0 -> [3, 4, 5]     tong 12  van vi pham  -> chap nhan, quay lai dau
   bo idx 0 -> [4, 5]       tong 9   -> DAT property (9 < 10) : không được bỏ
   bo idx 1 -> [3, 5]       tong 8   -> DAT property          : không được bỏ
   bo idx 2 -> [3, 4]       tong 7   -> DAT property          : không được bỏ
-> không bỏ được phần tử nào nữa => đúng. Phần ví dụ tối giản: [3, 4, 5]
~~~

Chú ý kết quả **không phải** bộ ba có tổng lớn nhất — thuật toán tham lam chỉ hứa "không bỏ thêm được phần tử nào", không hứa "nhỏ nhất có thể trên mọi hướng". Muốn chắc chắn tối ưu toàn cục, bạn phải thử thêm hướng khác (giảm giá trị từng phần tử, hoán vị) hoặc quay lui. Trong thực tế, tham lam một hướng đã đủ biến case 200 phần tử thành 3 phần tử, và đó là lý do jqwik cũng chạy greedy với giới hạn số bước.

### Shrinking cho các kiểu dữ liệu khác
| Kiểu | Hướng "nhỏ hơn" | Ghi chú |
|---|---|---|
| {{Integer}} | tiến về 0, rồi thử 0, 1, {{MIN_VALUE}} | luôn shrink số về 0 trước vì 0 là biên dễ hiểu nhất |
| {{String}} | bỏ ký tự, rồi hạ về chuỗi rỗng; giữ nguyên tính hợp lệ | với chuỗi parse được, ép về độ dài ngắn nhất vẫn parse lỗi |
| {{List}} | bỏ phần tử, rồi shrink từng phần tử bên trong | hai chiều: độ dài và giá trị |
| {{Map}} | bỏ entry | giữ key nào gây lỗi |
| Object/record | shrink từng field theo thứ tự field | chỉ được làm hỏng một field một lần |
| Giá trị hợp lệ ({{enum}}, key ngoại lai) | **không** shrink tự do | dễ sinh input ngoài miền hợp lệ, property sai vì lý do sai |

Quy tắc vàng: **mọi biến thể đưa ra thử phải còn hợp lệ theo giả định của property**. Nếu property của bạn là "với mọi đơn hàng có {{items}} không rỗng", shrinker không được trả về danh sách rỗng — nếu không, nó sẽ "thu nhỏ" tới một input mà property chưa bao giờ cam kết, và báo cáo thành công giả.

### Bẫy hay gặp
- **Shrink lại bằng generator**: shrinker phải biến đổi **chính counterexample**, không được bốc mẫu ngẫu nhiên mới. Nếu dùng generator, bạn không còn thu nhỏ ví dụ nữa mà đang tìm một ví dụ khác, và kết quả mất tính tái hiện.
- **Property không thuần**: property đọc {{Random}} tĩnh, đọc {{LocalDateTime.now()}}, hoặc đọc trạng thái chia sẻ. Khi đó lời gọi {{violates(cand)}} cho cùng một danh sách có thể trả lời khác nhau giữa hai lần gọi — shrinker có thể dừng ở một danh sách mà thực tế đã pass, tức là báo cáo **sai sự thật**.
- **Vòng lặp không dừng**: nếu hàm "nhỏ hơn" của bạn có lúc trả về biến thể **dài hơn** hoặc bằng đúng bản gốc và vẫn vi phạm, {{changed}} luôn true. Luôn đảm bảo mỗi bước chấp nhận làm giảm một thước đo hữu hạn (kích thước, tổng độ lớn).
- **Tối giản quá mức**: bug là "tràn số khi {{sum}} vượt {{Integer.MAX_VALUE}}"; nếu shrink cả độ dài lẫn giá trị về 0, phản ví dụ còn {{[1, 2]}} và mất hẳn tính chất gây lỗi. Shrinking phải tôn trọng **bất biến của miền input** (đúng kiểu, đúng ràng buộc).
- **Không cố định seed**: cùng một bug, hai lần chạy cho hai phản ví dụ khác nhau làm cả team mất niềm tin. Seed cố định + thuật toán shrink xác định = báo cáo xác định.
- **Chỉ nhìn phản ví dụ, không lưu nó**: sau khi sửa bug, nếu không thêm chính case tối giản đó vào bộ example test, lần refactor sau bug quay lại và PBT (vốn không chạy ở mọi pipeline) sẽ không bắt được.

### PBT thật (jqwik) báo cáo ra sao
Một output jqwik thất bại thường có hai phần: mẫu bị bác bỏ (falsified sample) và mẫu sau khi thu gọn, kèm giá trị seed để chạy lại đúng phiên đó. Tên dòng log đổi theo phiên bản jqwik, nhưng ba thứ cần tìm luôn là: mẫu gốc, mẫu đã thu gọn, và seed. Đọc báo cáo theo thứ tự: **shrunken sample để hiểu bug, falsified sample + seed để tái hiện và để kiểm tra xem generator có phủ đủ miền hay không** — nếu hàng trăm trial đều chỉ sinh mảng tăng dần thì property "đã sắp xếp" của bạn đang được kiểm tra trên dữ liệu quá dễ.

> Senior tip: coi shrinking là **bộ lọc debug**, không phải máy chứng minh. Sau khi PBT báo {{[3, 4, 5]}}, việc của bạn là viết lại ba dòng đó thành một example test có tên mô tả bug ("merge that drops tail when left side is empty") rồi mới sửa code. Quy trình gọn: chạy PBT bằng seed cố định → lấy phản ví dụ tối giản → thêm example test đỏ → sửa → chạy PBT với 5 seed khác nhau để chắc bạn không chỉ vá đúng một điểm. Chi phí: đặt số trial sao cho một run chưa tới ~1 giây (vài trăm trial), còn shrinking đặt trần số bước (ví dụ 500) để một con bug nghiêm trọng không làm CI treo.

### Ví dụ đời thực: counterexample 200 phần tử thành 3
Một team dùng PBT test merge. Lần đầu fail: falsified sample là hai mảng 19 và 22 phần tử random — 41 con số, không ai kết luận được gì. Sau khi enable shrinking, shrunken sample là a = [], b = [0]. Nhìn hai dòng đó, dev lập tức đoán ra: vòng while chép phần còn lại của b khi a rỗng bị bỏ sót. Fix trong 5 phút. Nếu không có shrinking, team có thể mất vài giờ để đi tìm bug trong 41 số.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'shrinking trong PBT là gì?', tôi sẽ nói: shrinking là bước tự động thu nhỏ phản ví dụ — bỏ bớt phần tử, giảm giá trị — miễn tính chất vẫn bị vi phạm, để bạn nhận được case nhỏ nhất có thể mà vẫn tái hiện bug. Không có shrinking, PBT cho bạn một mảng 200 phần tử random và bắt bạn tự đi tìm chỗ hỏng; có shrinking, nó đưa bạn đúng [3, 4, 5]. Thuật toán tham lam: lặp cho tới khi không bỏ thêm được phần tử nào. Mỗi lượt, thử danh sách bỏ đúng một phần tử ở vị trí i; nếu bản đó vẫn vi phạm property thì chấp nhận và quay lại duyệt từ đầu. Lỗi ném ra cũng được coi là vi phạm — bug thật thường biểu hiện bằng NullPointerException. Kết quả xác định nhưng không đảm bảo tối ưu toàn cục — đó cũng là lý do thư viện thật cho phép nhiều hướng shrink rồi chọn cái nhỏ nhất theo một thước đo."

### Liên hệ phỏng vấn
Câu hỏi phổ biến: "Property-based testing có gì hay, bạn đã dùng chưa, dùng cho cái gì?" — câu trả lời mạnh nhất thường là "dùng cho hàm thuần và tầng serialize/parse, và tôi hiểu shrinking vì chính nó mới làm báo cáo debug được". Ứng viên senior còn phải nói được: seed để tái hiện, generator phải phủ biên, property phải phát biểu hợp đồng chứ không phát biểu cài đặt, và phản ví dụ phải được đóng băng thành regression test. Bài tập dưới đây bắt bạn tự viết {{forAll}} và {{shrink}} để sau này đọc báo cáo của jqwik bạn biết chính xác ba dòng kia nghĩa là gì.`,
  exercises: [
    {
      title: 'Viết Prop.forAll và Prop.shrink: trả về phản ví dụ đã được thu gọn',
      prompt: `Bạn dựng một harness property-based mini cho danh sách số nguyên. Viết hai method trong class {{Prop}} ({{Function}} lấy {{Random}} và trả về {{List<Integer>}}, {{Predicate}} là property):

**1. {{forAll(seed, trials, gen, property)}}**
- {{trials <= 0}} → ném {{IllegalArgumentException}}.
- Ở trial thứ {{i}} (đánh số từ 0), sinh một mẫu bằng {{gen.apply(new Random(seed + i))}} — mỗi trial một instance {{Random}} riêng để tái hiện được.
- Mẫu **vi phạm** property nếu {{property.test(mau)}} trả {{false}} **hoặc** ném ra bất kỳ lỗi nào.
- Dừng ngay ở mẫu vi phạm đầu tiên và trả về {{Optional.of}} bản **đã shrink** của mẫu đó (tức kết quả của {{shrink}}). Không có mẫu nào vi phạm → {{Optional.empty()}}.
- {{gen}} chỉ được gọi tối đa {{trials}} lần và phải dừng ngay sau khi tìm thấy phản ví dụ.

**2. {{shrink(counterexample, property)}}**
- Thuật toán tham lam: lặp cho tới khi không bỏ thêm được phần tử nào. Mỗi lượt, duyệt chỉ số {{i}} từ 0; thử danh sách **bỏ đúng một phần tử** ở vị trí {{i}} (giữ nguyên thứ tự các phần tử còn lại); nếu bản bỏ đó **vẫn vi phạm** property thì chấp nhận nó làm ứng viên mới và **quay lại duyệt từ đầu**; nếu bỏ hết mọi phần tử đều làm property đúng thì dừng và trả về danh sách hiện tại.
- Không bao giờ sửa danh sách input: luôn tạo bản copy trước khi bỏ phần tử.
- Kết quả trả về là {{List<Integer>}} (không bọc {{Optional}}) và phải **còn vi phạm** property, trừ khi input rỗng.

Gợi ý debug: property "{{tổng nhỏ hơn 10}}" áp vào {{[1, 2, 3, 4, 5]}} phải thu về {{[3, 4, 5]}}.`,
      starter: `class Prop {
    static Optional<List<Integer>> forAll(long seed, int trials, Function<Random, List<Integer>> gen, Predicate<List<Integer>> property) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<Integer> shrink(List<Integer> counterexample, Predicate<List<Integer>> property) {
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
    static List<Integer> ints(int... v) {
        List<Integer> out = new ArrayList<>();
        for (int x : v) out.add(x);
        return out;
    }
    static int sum(List<Integer> xs) {
        int s = 0;
        for (int x : xs) s += x;
        return s;
    }
    static List<Integer> randomList(Random r) {
        int n = r.nextInt(13);                          // 0..12 phan tu
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < n; i++) out.add(r.nextInt(41) - 20);   // -20..20
        return out;
    }
    static boolean hasEven(List<Integer> xs) {
        for (int x : xs) if (x % 2 == 0) return true;
        return false;
    }
    static boolean violates(List<Integer> xs, Predicate<List<Integer>> property) {
        try { return !property.test(xs); }
        catch (Throwable t) { return true; }
    }
    public static void main(String[] args) {
        check("property that always holds yields empty and runs exactly trials times", () -> {
            int[] calls = { 0 };
            Optional<List<Integer>> got = Prop.forAll(7L, 25, r -> { calls[0]++; return ints(1, 2, 3); }, xs -> true);
            eq(Optional.empty(), got);
            eq(25, calls[0]);
        });
        check("shrink trims [1..5] to the minimal list whose sum still breaks 10", () -> {
            eq(ints(3, 4, 5), Prop.shrink(ints(1, 2, 3, 4, 5), xs -> sum(xs) < 10));
        });
        check("shrink never grows the list and keeps relative order", () -> {
            eq(ints(2, 1), Prop.shrink(ints(5, 4, 3, 2, 1), xs -> sum(xs) < 3));
        });
        check("forAll stops at the FIRST failing sample and returns it shrunk", () -> {
            int[] calls = { 0 };
            Optional<List<Integer>> got = Prop.forAll(1L, 20,
                r -> { calls[0]++; return calls[0] >= 4 ? ints(7) : ints(1, 2, 3); },
                xs -> !xs.contains(7));
            eq(Optional.of(ints(7)), got);
            eq(4, calls[0]);
        });
        check("seeded generator finds a counterexample and shrinking reduces it to one element", () -> {
            Optional<List<Integer>> got = Prop.forAll(42L, 200, Main::randomList, xs -> !hasEven(xs));
            if (got.isEmpty()) throw new AssertionError("seed 42 với 200 trial phải sinh được số chẵn");
            eq(1, got.get().size());
            int v = got.get().get(0);
            if (v % 2 != 0) throw new AssertionError("phan tu con lai van phai lam property sai: " + v);
        });
        check("a predicate that throws counts as a violation and the shrunk case still throws", () -> {
            Optional<List<Integer>> got = Prop.forAll(3L, 5, r -> ints(1, 2, 3), xs -> {
                if (xs.size() == 3) throw new IllegalStateException("bug gia lap");
                return true;
            });
            eq(Optional.of(ints(1, 2, 3)), got);
        });
        check("trial i uses new Random(seed + i)", () -> {
            List<Integer> got = new ArrayList<>();
            Prop.forAll(100L, 4, r -> { got.add(r.nextInt()); return ints(1); }, xs -> true);
            List<Integer> want = new ArrayList<>();
            for (int i = 0; i < 4; i++) want.add(new Random(100L + i).nextInt());
            eq(want, got);
        });
        check("shrunk counterexample still violates the property for many seeds", () -> {
            for (long seed = 1L; seed <= 12L; seed++) {
                Optional<List<Integer>> got = Prop.forAll(seed, 60, Main::randomList, xs -> sum(xs) < -100);
                if (got.isPresent() && !violates(got.get(), xs -> sum(xs) < -100))
                    throw new AssertionError("shrink trả về case ĐÃ đúng: seed " + seed + " " + got.get());
            }
        });
        check("forAll rejects non-positive trials", () -> {
            try { Prop.forAll(1L, 0, r -> ints(), xs -> true); throw new AssertionError("phai nem IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { /* ok */ }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Prop {
    static Optional<List<Integer>> forAll(long seed, int trials, Function<Random, List<Integer>> gen, Predicate<List<Integer>> property) {
        if (trials <= 0) throw new IllegalArgumentException("trials must be positive");
        for (int trial = 0; trial < trials; trial++) {
            List<Integer> sample = gen.apply(new Random(seed + trial));
            if (!violates(sample, property)) continue;          // mẫu đúng: thử trial kế tiếp
            return Optional.of(shrink(sample, property));       // mẫu sai đầu tiên: thu gọn rồi báo
        }
        return Optional.empty();
    }

    static List<Integer> shrink(List<Integer> counterexample, Predicate<List<Integer>> property) {
        List<Integer> cur = new ArrayList<>(counterexample);
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int i = 0; i < cur.size(); i++) {
                List<Integer> cand = new ArrayList<>(cur);
                cand.remove(i);
                if (violates(cand, property)) {                 // vẫn sai -> giữ bản ngắn hơn
                    cur = cand;
                    changed = true;
                    break;                                      // quay lại đầu danh sách
                }
            }
        }
        return cur;
    }

    static boolean violates(List<Integer> xs, Predicate<List<Integer>> property) {
        try { return !property.test(xs); }
        catch (Throwable t) { return true; }                    // exception cung la vi pham
    }
}`,
      hints: [
        'forAll: vòng {{for (int trial = 0; trial < trials; trial++)}}, sinh mẫu bằng {{gen.apply(new Random(seed + trial))}}; nếu mẫu vi phạm thì {{return Optional.of(shrink(mau, property));}} ngay — đừng chạy tiếp.',
        'Viết helper {{violates(xs, property)}} bọc {{try/catch}}: {{property.test}} ném lỗi cũng tính là vi phạm, vì bug thật thường lộ ra bằng exception chứ không phải false.',
        'shrink: copy sang {{new ArrayList<>(cur)}} rồi {{cand.remove(i)}} ({{remove(int)}} theo chỉ số), kiểm tra {{violates(cand, property)}}; chấp nhận thì gán {{cur = cand}} và {{break}} để bắt đầu lại lượt duyệt.',
        'Điều kiện dừng là {{changed == false}}, tức không bỏ được phần tử nào nữa mà vẫn sai. Vì mỗi bước chấp nhận làm kích thước giảm 1, vòng lặp luôn dừng.',
      ],
      explain: `**Ý nghĩa hai method.** {{forAll}} là bộ bốc mẫu: mỗi trial một {{Random}} tạo từ {{seed + trial}}, nên cả phiên chạy tái hiện được bằng đúng một con số. Nó dừng ở mẫu sai đầu tiên vì mục tiêu của PBT là **tìm một bug**, không phải đếm bug — báo càng sớm càng rẻ. {{shrink}} là bộ lọc: nó chỉ được phép dùng lại chính property đã phát hiện lỗi, nhờ vậy "case tôi báo cho bạn vẫn làm test đỏ" luôn đúng.

**Vì sao phải bọc {{try/catch}}.** Nếu {{property.test}} ném {{NullPointerException}} mà bạn để nó thoát ra, harness sập ngay tại đó và bạn mất counterexample — trong khi exception đó chính là bug. PBT thật (jqwik, Hypothesis) cũng coi exception là falsified rồi mới shrink.

**Vì sao copy trước khi bỏ.** {{List.of(1, 2, 3)}}, {{Arrays.asList}} và {{Collections.unmodifiableList}} đều ném {{UnsupportedOperationException}} khi gọi {{remove}}, và việc sửa input làm mất bản gốc cần in ra trong báo cáo.

**Vì sao kết quả {{[3, 4, 5]}} mà không phải tổ hợp "to nhất"**. Thuật toán bỏ phần tử từ trái sang và chấp nhận ngay khi được, nên nó bị kéo về phía đuôi danh sách. Đây là tính chất của mọi bộ shrink tham lam: **kết quả xác định nhưng không đảm bảo tối ưu toàn cục**. Đó cũng là lý do thư viện thật cho phép nhiều hướng shrink (bỏ phần tử, giảm giá trị, đổi kích thước cửa sổ) rồi chọn cái nhỏ nhất theo một thước đo.

**Bốn lỗi người viết hay mắc**:
- Shrinking bằng cách gọi lại {{gen}}: bạn đang tìm mẫu khác, không thu nhỏ mẫu cũ, và mất khả năng tái hiện.
- Dùng property phụ thuộc {{Random}} hoặc thời gian: cùng một danh sách mà lúc sai lúc đúng, shrinker dừng ở một case thực ra đã pass — báo cáo sai sự thật.
- Quên kiểm tra "ứng viên có còn hợp lệ không": với property chỉ định nghĩa trên input không rỗng, bỏ phần tử cuối cùng tạo input ngoài miền và vô hiệu hoá toàn bộ kết luận.
- Sửa bug mà không đóng băng phản ví dụ: hãy thêm {{[3, 4, 5]}} thành một example test có tên mô tả bug, vì PBT thường chỉ chạy ở một pipeline nhất định.

**Sau bài này**, đọc lại báo cáo PBT thật bạn sẽ nhận ra ba phần: falsified sample (mẫu gốc), shrunken sample (kết quả của đúng thuật toán bạn vừa viết), và seed (chìa khoá chạy lại).`,
    },
  ],
  check: [
    {
      q: 'Shrinking trong property-based testing là gì?',
      options: [
        'Giảm số trial để chạy CI nhanh hơn',
        'Tự động tìm biến thể nhỏ hơn của phản ví dụ, miễn tính chất vẫn bị vi phạm',
        'Chạy lại test với một seed khác cho tới khi xanh',
        'Xoá bớt assertion để test đỡ nhạy cảm với refactor',
      ],
      answer: 1,
      explain: `Shrinking bắt đầu từ một mẫu đã làm property sai, rồi thử các biến thể "nhỏ hơn" (ít phần tử hơn, giá trị nhỏ hơn) và giữ lại biến thể nào vẫn sai. Nó không liên quan tới số trial, không đổi seed (đổi seed là tìm mẫu khác), và càng không phải bỏ assertion.`,
    },
    {
      q: 'Property của bạn phát biểu "với mọi đơn hàng có items không rỗng, tổng tiền bằng tổng từng dòng". Shrinker nào dưới đây là đúng?',
      options: [
        'Bỏ hết phần tử để đưa về danh sách rỗng cho gọn',
        'Bỏ từng phần tử một, nhưng chỉ giữ lại biến thể khi kết quả vẫn là danh sách khác rỗng và vẫn vi phạm property',
        'Sinh một mẫu mới ngẫu nhiên cho tới khi gặp mẫu một phần tử',
        'Giảm giá trị mọi dòng về 0, kể cả khi làm tổng tiền thành 0',
      ],
      answer: 1,
      explain: `Mọi ứng viên đưa ra thử phải còn nằm trong miền mà property cam kết — ở đây là {{items}} khác rỗng. Bỏ sạch phần tử tạo input ngoài miền, nên "vẫn sai" chỉ là giả. Sinh mẫu mới là việc của generator, không phải shrinking. Giảm giá trị về 0 có thể phá luôn tính chất gây lỗi (bug chỉ lộ khi tổng vượt ngưỡng).`,
    },
    {
      q: 'Vì sao {{property.test}} ném exception phải được coi là "vi phạm" thay vì để exception thoát ra khỏi harness?',
      options: [
        'Vì Java không cho phép {{Predicate}} ném exception',
        'Vì bug thật thường lộ ra bằng exception; nếu để nó thoát, harness sập trước khi kịp thu gọn và bạn mất phản ví dụ',
        'Vì exception luôn là lỗi của generator, không phải của code được test',
        'Vì shrinker cần exception để biết nên dừng lại',
      ],
      answer: 1,
      explain: `{{NullPointerException}}, {{IndexOutOfBoundsException}} chính là tín hiệu bug phổ biến nhất. Harness phải biến nó thành "mẫu này vi phạm", rồi shrink để tìm mẫu nhỏ nhất vẫn ném lỗi. Java cho phép lambda ném {{RuntimeException}}; {{Predicate}} không khai báo checked exception nên bạn phải tự bọc {{try/catch}}.`,
    },
    {
      q: 'Sau khi PBT tìm ra phản ví dụ tối giản và bạn sửa xong bug, việc nên làm tiếp theo là gì?',
      options: [
        'Xoá property vì nó đã hoàn thành nhiệm vụ',
        'Thêm chính phản ví dụ đó vào bộ example test như một regression test có tên mô tả bug',
        'Tăng số trial lên 100.000 để chắc chắn bug không quay lại',
        'Tắt shrinking để báo cáo ngắn hơn',
      ],
      answer: 1,
      explain: `PBT thường không chạy ở mọi pipeline và mỗi lần chạy chỉ xét một tập mẫu ngẫu nhiên theo seed. Example test cố định mới là thứ bảo đảm bug không quay lại. Tăng trial lên 100.000 làm CI chậm mà không chắc bắt lại đúng case đó; tắt shrinking thì báo cáo lại trở về dạng khó debug.`,
    },
  ],
  related: ['testing-015', 'testing-009'],
  tags: ['property-based testing', 'shrinking', 'counterexample', 'seed', 'jqwik', 'test harness'],
},
{
  id: 'lesson-testing-007',
  track: 'testing',
  order: 7,
  title: 'Mutation testing tự viết: biết suite của bạn thật sự bắt được bao nhiêu lỗi',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao line coverage 100% vẫn có thể là một suite yếu, và mutation score đo cái gì',
    'Hiểu mutant, toán tử sinh mutant (PIT), mutant tương đương và vì sao không bao giờ đạt 100%',
    'Tự viết được bộ tính mutation score từ một bảng test case và một danh sách mutant',
    'Biết cách dùng kết quả mutant còn sống để chọn đúng điểm biên cần thêm test, thay vì thêm test ngẫu nhiên',
  ],
  body: `**Tóm tắt:** Coverage trả lời câu hỏi "**dòng code này đã chạy chưa**". Mutation testing trả lời câu hỏi khó hơn nhiều: "**nếu chỗ này có lỗi nhỏ, test của bạn có phát hiện ra không**". Cách làm: người ta tự động tạo ra các bản copy của code với đúng một chỗ bị phá (gọi là **mutant** — "đột biến"), chạy nguyên suite test trên từng bản, và đếm tỉ lệ bản bị test bắt quả tang. Tỉ lệ đó là **mutation score**. Suite chỉ xanh vì code chạy qua một dòng mà không hề asserts điều gì ở dòng đó thì điểm này sẽ tố cáo ngay.

### Ba khái niệm cần nắm trước
| Thuật ngữ | Nghĩa | Ví dụ |
|---|---|---|
| Mutant | Bản code bị thay **đúng một** chi tiết nhỏ | {{kg <= 5}} đổi thành {{kg <= 6}} |
| Killed | Có ít nhất một test cho kết quả khác kỳ vọng trên bản mutant (test đỏ) | test {{kg = 6}} mong đợi 23 nhưng mutant trả 20 → đỏ |
| Survived | Chạy hết suite mà mutant vẫn "không bị bắt" → suite của bạn mù ở chỗ đó | mutant chỉ khác nhau ở {{kg > 47}}, suite không có case nào |
| Equivalent mutant | Mutant thay đổi cú pháp nhưng **hành vi giống hệt** bản gốc, nên không test nào diệt được | {{kg <= 5}} viết lại thành {{kg < 6}} (với số nguyên thì như nhau) |

### Vì sao coverage là thước đo dễ bị "ăn gian"
Một test đi qua hết các nhánh của {{fee(kg)}} nhưng chỉ assert một trường hợp duy nhất vẫn đạt line coverage rất cao: mọi dòng đều đã chạy. Coverage không phân biệt "dòng này chạy và được kiểm tra" với "dòng này chạy và kết quả bị vứt đi". Đây chính là khoảng trống mà mutation testing lấp: nó **đánh giá test bằng cách tấn công code**, chứ không đánh giá code bằng cách đếm test.

### PIT phá code như thế nào
PIT (và các công cụ tương đương) đọc bytecode của class, rồi áp một danh sách **toán tử đột biến** (mutation operators). Mỗi lần áp lên một vị trí, nó sinh ra một mutant, chạy suite, ghi lại killed hay survived. Các toán tử hay gặp nhất:

| Nhóm toán tử | Thay đổi | Bắt được loại lỗi gì |
|---|---|---|
| ConditionalsBoundary | {{<=}} → {{<}}, {{>=}} → {{>}} | off-by-one ở điều kiện, rất hay gặp |
| NegateConditionals | phủ định điều kiện, đổi liên từ {{&&}} thành quan hệ hoặc | quên nhánh, điều kiện viết sai |
| Math | {{+}} → {{-}}, {{*}} → {{/}} | sai công thức tính tiền, tính phí |
| ReturnVals | trả {{0}}, {{1}}, {{null}}, trả giá trị ngược | quên trả kết quả, trả sai biến |
| Increments | {{i++}} → {{i--}}, đổi bước nhảy | sai vòng lặp, sai chỉ số |
| VoidMethodCall | xoá một lời gọi không trả giá trị | quên lưu, quên publish, quên gửi mail |
| RemoveConditional / WrapReturnValue | bỏ hẳn một chốt kiểm tra | validation bị lược bỏ |

Điểm mạnh nhất của nhóm ConditionalsBoundary là đúng vào loại bug rẻ nhất mà đắt nhất về hậu quả: **sai một đơn vị ở biên**. Con người viết test hay bỏ qua biên vì biên trông "hiển nhiên đúng".

### Đi tay một lần với hàm phí vận chuyển
Đặc tả (đơn vị: nghìn đồng), dùng làm ví dụ suốt bài:

~~~java
static int fee(int kg) {
    if (kg <= 0) return -1;                              // input không hợp lệ
    int base;
    if (kg <= 5) base = 20;                              // kiện nhẹ: phí cố định
    else if (kg <= 20) base = 20 + 3 * (kg - 5);         // từ kg thứ 6: 3/kg
    else base = 65 + 5 * (kg - 20);                      // từ kg thứ 21: 5/kg
    return base > 200 ? 200 : base;                      // áp trần 200
}
~~~

Bốn mutant và cách diệt chúng:

| Mutant | Thay đổi | Input nào diệt được | Kết quả đúng | Kết quả mutant |
|---|---|---|---|---|
| negative_guard | {{kg <= 0}} → {{kg < 0}} | {{kg = 0}} | -1 | 20 |
| cheap_rate | {{3 * (kg - 5)}} → {{2 * (kg - 5)}} | {{kg = 6}} | 23 | 22 |
| heavy_slope | {{5 * (kg - 20)}} → {{5 * (kg - 21)}} | {{kg = 21}} | 70 | 65 |
| cap_removed | bỏ dòng áp trần | {{kg = 48}} | 200 | 205 |

Nhận xét quan trọng: **bốn case diệt được cả bốn mutant**, và mỗi case nằm sát một biên của đặc tả (0, 6, 21, 48). Thêm 40 case ở giữa các khoảng cũng không diệt thêm được mutant nào. Đây là lý do mutation score cải thiện bằng **tư duy biên**, không bằng số lượng test.

Một mutant thứ năm, ví dụ viết {{kg <= 5}} thành {{kg < 6}}: với số nguyên, hai điều kiện cho kết quả giống nhau với **mọi** input, nên không tồn tại test nào diệt được nó. Đó là **equivalent mutant**, và nó là lý do người ta không đặt gate "mutation score = 100%": một phần mutant về nguyên tắc là không diệt được, và cố đuổi theo 100% thường chỉ sinh ra test vô nghĩa.

~~~flow
title: Luồng mutation testing tính điểm
dir: TB
code[Mã nguồn gốc] -> mut{Sinh mutant (thay 1 chi tiết)}
mut -> m1[Mutant 1: kg <= 6]
mut -> m2[Mutant 2: bỏ áp trần]
mut -> m3[Mutant tương đương: kg < 6]
tests[Bộ test case] -> run1{Chạy test mutant 1}
run1 -> kq1[Kết quả khác kỳ vọng]: bị diệt
run1 -> kq1b[Kết quả giống]: sống sót
tests -> run2{Chạy test mutant 2}
run2 -> kq2[Kết quả khác kỳ vọng]: bị diệt
tests -> run3{Chạy test mutant 3}
run3 -> kq3[Không phân biệt được]: tương đương
kq1 -> score[mutation score = killed / total]
kq2 -> score
kq3 -> score
~~~

### Tính score: công thức và cách đọc
~~~java
static double score(int[][] cases, Map<String, IntUnaryOperator> mutants) {
    if (mutants.isEmpty()) return 0.0;
    int killed = 0;
    for (IntUnaryOperator m : mutants.values()) {
        boolean caught = false;
        for (int[] c : cases) {
            if (m.applyAsInt(c[0]) != c[1]) { caught = true; break; }   // khác kỳ vọng = bị diệt
        }
        if (caught) killed++;
    }
    return (double) killed / mutants.size();
}
~~~

Cách diễn giải con số, theo kinh nghiệm thực tế:
- **Dưới ~50%**: suite của bạn chủ yếu chạy code chứ không kiểm tra code. Coverage cao tới đâu cũng vô nghĩa.
- **50–75%**: luồng chính được kiểm tra, các biên và đường lỗi thì không. Đây là vùng của đa số team chưa từng nhìn mutation score.
- **75–90%**: khá tốt; phần còn sống thường nằm ở code phòng thủ ít quan trọng hoặc mutant tương đương.
- **Trên ~90% cho một module lõi** (tính tiền, tính phí, parse, quyền): đáng để giữ và đặt gate. Với module CRUD dày đặc getter/setter, điểm thấp hơn là bình thường.

Trong CI, người ta đặt gate **per-module** và **on new code** (chỉ đo mutant thuộc dòng thay đổi, kiểu "mutation score của diff"), vì chạy toàn bộ repo trên mỗi PR thì rất chậm: mỗi mutant là một lần chạy lại toàn bộ suite của các test liên quan. PIT có tính năng chọn test theo class để cắt giảm.

### Bẫy hay gặp
- **Chạy mutation trên toàn repo mỗi PR**: hàng chục nghìn mutant nhân với thời gian chạy suite → không khả thi. Hãy chọn module lõi, chạy theo diff, hoặc chạy đêm.
- **Nhầm mutant còn sống với bug thật**: mutant còn sống nói "test không phân biệt được hai hành vi", không nói "code đang sai". Việc cần làm là thêm test, không phải sửa code.
- **Đổi kỳ vọng của test cho khớp mutant**: nếu bạn viết sai kỳ vọng, bạn có thể "diệt" mutant bằng cách cho test đỏ trên code đúng. Muốn an toàn, mutant phải được đánh giá bằng suite có kỳ vọng lấy từ **đặc tả**, không phải từ output của code.
- **Ép 100%**: dẫn tới test cho getter, test cho branch không thể xảy ra, và tranh luận nội bộ về mutant tương đương.
- **Bỏ qua mutant xoá lời gọi (VoidMethodCall)**: đây thường là bug nguy hiểm nhất — quên publish event, quên ghi audit log — và cũng là thứ dễ bị assert-less test bỏ qua.
- **Không đo lại khi refactor**: mutant sinh từ bytecode, refactor làm đổi vị trí và số lượng mutant; hãy chạy theo module và theo dõi **xu hướng** điểm hơn là con số tuyệt đối.

> Senior tip: coi mutation score là công cụ **chẩn đoán thiết kế test**, không phải chỉ số KPI để thi đua. Ba chỗ tôi luôn soi mutant còn sống: điều kiện biên ({{<=}}/{{>=}}), giá trị trả về mặc định, và lời gọi bị xoá. Nếu mutant survive ở đúng chỗ bạn vừa có incident production, đó là bằng chứng cụ thể nhất để thuyết phục team thêm test và đặt gate — nó thuyết phục hơn nhiều so với "coverage của mình mới 60%". Và đừng bao giờ báo cáo mutation score mà không kèm số mutant còn sống thuộc nhóm tương đương, vì con số trần 100% là lời hứa giả.

### Ví dụ đời thực: fee tính tiền hở một đơn vị ở biên
Một service tính phí vận chuyển có điều kiện {{kg <= 5}} thì phí cố định 20.000, từ kg thứ 6 cộng thêm 3.000 mỗi kg. Mutation testing sinh mutant {{kg <= 6}} và **không test nào diệt được nó**: suite không có case nào ở {{kg = 6}}. Điều đó không có nghĩa production đang sai, mà nghĩa là nếu ngày mai ai đó sửa điều kiện thành {{kg <= 6}} (hoặc copy nhầm logic sang service khác), CI vẫn xanh và hệ thống sẽ thu 20.000 thay vì 23.000 cho đơn 6 kg — mỗi đơn hụt 3.000, nhân vài nghìn đơn mỗi ngày. Team thêm đúng một case {{fee(6) == 23}}; mutant bị diệt và mutation score của module phí từ 60% lên 90%. Bài học: mutant còn sống là **lỗ hổng của suite**, không phải bằng chứng code sai — nhưng nó chỉ đúng chỗ code dễ bị người khác làm sai nhất, tức là biên.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'coverage 100% nhưng vẫn có bug?', tôi sẽ nói: coverage chỉ đo code đã chạy, không đo kết quả có được kiểm tra. Ví dụ: test đi qua dòng if (kg <= 5) base = 20 nhưng chỉ assert một trường hợp duy nhất — coverage vẫn 100%. Mutation testing lấp khoảng trống này: tạo ra các bản copy của code với đúng một chỗ bị phá (mutant), chạy suite trên từng bản, đếm tỉ lệ bị test bắt được. Mutant kg <= 5 → kg <= 6 survive nghĩa là suite không phân biệt được hai hành vi — cần thêm test ở kg = 6. Score dưới 50%: suite chủ yếu chạy code. 50–75%: luồng chính được kiểm tra. 75–90%: khá tốt. Trên 90% cho module lõi: đáng để đặt gate. Mutant tương đương (ví dụ kg <= 5 ↔ kg < 6 với số nguyên) không thể diệt được — đó là giới hạn lý thuyết, không ai đặt gate 100%."

### Liên hệ phỏng vấn
Câu kinh điển: "Bao nhiêu coverage là đủ? Vì sao coverage cao vẫn còn bug?" — ứng viên tốt sẽ nói ngay: coverage đo **code có chạy**, không đo **kết quả có được kiểm tra**, rồi đưa ví dụ mutant off-by-one mà suite vẫn xanh, và nhắc mutation testing như câu trả lời. Câu thứ hai: "Bạn đưa mutation testing vào team thế nào?" — trả lời: bắt đầu ở module tính tiền/phí, chạy theo diff trên PR hoặc chạy đêm, đặt threshold vừa phải (70–80%), xử lý mutant còn sống bằng cách thêm test biên, và chấp nhận một tỉ lệ mutant tương đương. Bài tập dưới đây cho bạn tự viết bộ tính score để sau này bạn đọc báo cáo PIT mà không cần ai giải thích.`,
  exercises: [
    {
      title: 'Viết bộ tính mutation score và tự soạn bộ test diệt hết mutant',
      prompt: `Đặc tả hàm phí vận chuyển {{int fee(int kg)}} (nghìn đồng), số nguyên {{kg}}:
- {{kg <= 0}}: đầu vào không hợp lệ → trả {{-1}}.
- {{1 <= kg <= 5}}: phí cố định {{20}}.
- {{6 <= kg <= 20}}: {{20 + 3 * (kg - 5)}}.
- {{kg >= 21}}: {{65 + 5 * (kg - 20)}}.
- Sau khi tính, nếu kết quả **lớn hơn** 200 thì trả {{200}} (áp trần; kết quả đúng 200 không bị đổi).

Ví dụ: {{fee(0) = -1}}, {{fee(1) = 20}}, {{fee(5) = 20}}, {{fee(6) = 23}}, {{fee(10) = 35}}, {{fee(20) = 65}}, {{fee(21) = 70}}, {{fee(47) = 200}}, {{fee(48) = 200}}, {{fee(100) = 200}}.

Viết ba method trong class {{Mutation}}. Một mutant ở đây là một hàm {{IntUnaryOperator}} (int → int) cài đặt một **phiên bản sai** của {{fee}}; bảng mutant được test truyền vào, bạn không cần biết tên hay cách cài đặt của chúng.

**1. {{score(cases, mutants)}}** — {{cases}} là mảng các {{int[]}} dạng {{input, expected}}, với {{expected}} là giá trị **đúng theo đặc tả**. Một mutant **bị diệt** nếu tồn tại ít nhất một case mà {{mutant.applyAsInt(input) != expected}}. Trả về {{(double) killed / mutants.size()}}; nếu {{mutants}} rỗng trả về {{0.0}}.

**2. {{survivors(cases, mutants)}}** — trả về **khoá (tên)** của những mutant **không** bị diệt, sắp xếp tăng dần theo bảng chữ cái (dùng {{Collections.sort}}). Bảng rỗng → danh sách rỗng.

**3. {{killerCases()}}** — tự bạn soạn bộ case cho đặc tả trên; mỗi phần tử là một mảng {{int[]}} hai số, số đầu là {{kg}}, số sau là giá trị đúng của {{fee(kg)}}. Yêu cầu:
- từ 4 đến 12 case, các giá trị {{kg}} **đôi một khác nhau**;
- mọi {{expected}} phải **đúng đặc tả** (test sẽ kiểm từng case bằng một cài đặt chuẩn);
- bộ case phải diệt được **mọi mutant mà test đưa ra, trừ duy nhất một mutant tương đương** (mutant chỉ đổi cách viết, hành vi giống hệt bản gốc). Gợi ý: mutant sinh ra bằng các toán tử quen thuộc của PIT — nới/thu hẹp biên {{<=}}, đổi hệ số của {{kg}}, bỏ chốt kiểm tra {{kg <= 0}}, bỏ phép áp trần, đổi khoảng trừ trong công thức. Hãy nghĩ tới **các điểm biên của từng khoảng** thay vì thêm case ngẫu nhiên.

Bạn có thể thêm helper private tuỳ ý. Không in ra stdout; test đọc trực tiếp giá trị trả về.`,
      starter: `class Mutation {
    static int[][] killerCases() {
        throw new UnsupportedOperationException("TODO");
    }

    static double score(int[][] cases, Map<String, IntUnaryOperator> mutants) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<String> survivors(int[][] cases, Map<String, IntUnaryOperator> mutants) {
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
    static void near(double got, double want) {
        if (Math.abs(got - want) > 1e-9) throw new AssertionError("expected " + want + " got " + got);
    }
    // Cài đặt CHUẨN theo đặc tả — oracle để kiểm kỳ vọng của người học
    static int fee(int kg) {
        if (kg <= 0) return -1;
        int base;
        if (kg <= 5) base = 20;
        else if (kg <= 20) base = 20 + 3 * (kg - 5);
        else base = 65 + 5 * (kg - 20);
        return base > 200 ? 200 : base;
    }
    // --- 6 mutant diệt được + 1 mutant tương đương (không thể diệt) ---
    static int negativeGuard(int kg) {
        if (kg < 0) return -1;
        int base;
        if (kg <= 5) base = 20;
        else if (kg <= 20) base = 20 + 3 * (kg - 5);
        else base = 65 + 5 * (kg - 20);
        return base > 200 ? 200 : base;
    }
    static int tier1Upper(int kg) {
        if (kg <= 0) return -1;
        int base;
        if (kg <= 6) base = 20;
        else if (kg <= 20) base = 20 + 3 * (kg - 5);
        else base = 65 + 5 * (kg - 20);
        return base > 200 ? 200 : base;
    }
    static int tier2Upper(int kg) {
        if (kg <= 0) return -1;
        int base;
        if (kg <= 5) base = 20;
        else if (kg <= 21) base = 20 + 3 * (kg - 5);
        else base = 65 + 5 * (kg - 20);
        return base > 200 ? 200 : base;
    }
    static int cheapRate(int kg) {
        if (kg <= 0) return -1;
        int base;
        if (kg <= 5) base = 20;
        else if (kg <= 20) base = 20 + 2 * (kg - 5);
        else base = 65 + 5 * (kg - 20);
        return base > 200 ? 200 : base;
    }
    static int heavySlope(int kg) {
        if (kg <= 0) return -1;
        int base;
        if (kg <= 5) base = 20;
        else if (kg <= 20) base = 20 + 3 * (kg - 5);
        else base = 65 + 5 * (kg - 21);
        return base > 200 ? 200 : base;
    }
    static int capRemoved(int kg) {
        if (kg <= 0) return -1;
        int base;
        if (kg <= 5) base = 20;
        else if (kg <= 20) base = 20 + 3 * (kg - 5);
        else base = 65 + 5 * (kg - 20);
        return base;
    }
    static int equivalentRewrite(int kg) {
        if (kg <= 0) return -1;
        int base;
        if (kg < 6) base = 20;
        else if (kg <= 20) base = 20 + 3 * (kg - 5);
        else base = 65 + 5 * (kg - 20);
        return base > 200 ? 200 : base;
    }
    static Map<String, IntUnaryOperator> all() {
        Map<String, IntUnaryOperator> m = new HashMap<>();
        m.put("cap_removed", Main::capRemoved);
        m.put("cheap_rate", Main::cheapRate);
        m.put("heavy_slope", Main::heavySlope);
        m.put("negative_guard", Main::negativeGuard);
        m.put("tier1_upper", Main::tier1Upper);
        m.put("tier2_upper", Main::tier2Upper);
        m.put("equivalent_rewrite", Main::equivalentRewrite);
        return m;
    }
    public static void main(String[] args) {
        check("killer cases follow the specification and are 4..12 distinct inputs", () -> {
            int[][] cases = Mutation.killerCases();
            if (cases.length < 4) throw new AssertionError("can toi thieu 4 case, hien co " + cases.length);
            if (cases.length > 12) throw new AssertionError("toi da 12 case, hien co " + cases.length);
            Set<Integer> inputs = new HashSet<>();
            for (int[] c : cases) {
                if (c.length != 2) throw new AssertionError("moi case phai la {kg, expected}");
                if (!inputs.add(c[0])) throw new AssertionError("trung input kg=" + c[0]);
                eq(c[1], fee(c[0]));
            }
        });
        check("killer cases kill every mutant except the equivalent one", () -> {
            eq(List.of("equivalent_rewrite"), Mutation.survivors(Mutation.killerCases(), all()));
            near(6.0 / 7.0, Mutation.score(Mutation.killerCases(), all()));
        });
        check("score is the fraction of mutants killed by at least one case", () -> {
            near(1.0 / 7.0, Mutation.score(new int[][] { { 10, 35 } }, all()));
            near(0.0, Mutation.score(new int[][] { { 1, 20 }, { 10, 35 }, { 100, 200 } },
                Map.of("equivalent_rewrite", Main::equivalentRewrite)));
            near(1.0, Mutation.score(new int[][] { { 10, 35 } }, Map.of("cheap_rate", Main::cheapRate)));
        });
        check("a mutant that only differs beyond the cap is killed only by an input beyond the cap", () -> {
            Map<String, IntUnaryOperator> m = new HashMap<>();
            m.put("cap_removed", Main::capRemoved);
            m.put("cheap_rate", Main::cheapRate);
            int[][] cases = { { 5, 20 }, { 48, 200 } };
            eq(List.of("cheap_rate"), Mutation.survivors(cases, m));
            eq(0.5, Mutation.score(cases, m));
        });
        check("survivors are sorted alphabetically by mutant name", () -> {
            List<String> surv = Mutation.survivors(new int[][] { { 1, 20 }, { 21, 70 } }, all());
            eq(List.of("cap_removed", "cheap_rate", "equivalent_rewrite", "negative_guard", "tier1_upper"), surv);
        });
        check("empty mutant table yields zero score and no survivors", () -> {
            eq(0.0, Mutation.score(new int[][] { { 1, 20 } }, new HashMap<>()));
            eq(List.of(), Mutation.survivors(new int[][] { { 1, 20 } }, new HashMap<>()));
        });
        check("an equivalent mutant survives every possible suite", () -> {
            Map<String, IntUnaryOperator> m = Map.of("equivalent_rewrite", Main::equivalentRewrite);
            int[][] many = new int[60][];
            for (int i = 0; i < 60; i++) many[i] = new int[] { i, fee(i) };
            near(0.0, Mutation.score(many, m));
            eq(List.of("equivalent_rewrite"), Mutation.survivors(many, m));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Mutation {
    static int[][] killerCases() {
        // 0 diệt negative_guard, 6 diệt tier1_upper + cheap_rate,
        // 21 diệt tier2_upper + heavy_slope, 48 diệt cap_removed, 1 phủ khoảng nhẹ.
        return new int[][] { { 0, -1 }, { 1, 20 }, { 6, 23 }, { 21, 70 }, { 48, 200 } };
    }

    static double score(int[][] cases, Map<String, IntUnaryOperator> mutants) {
        if (mutants.isEmpty()) return 0.0;
        int killed = 0;
        for (IntUnaryOperator m : mutants.values()) if (isKilled(m, cases)) killed++;
        return (double) killed / mutants.size();
    }

    static List<String> survivors(int[][] cases, Map<String, IntUnaryOperator> mutants) {
        List<String> out = new ArrayList<>();
        for (Map.Entry<String, IntUnaryOperator> e : mutants.entrySet()) {
            if (!isKilled(e.getValue(), cases)) out.add(e.getKey());
        }
        Collections.sort(out);
        return out;
    }

    static boolean isKilled(IntUnaryOperator mutant, int[][] cases) {
        for (int[] c : cases) if (mutant.applyAsInt(c[0]) != c[1]) return true;   // khác kỳ vọng = bug lộ ra
        return false;
    }
}`,
      hints: [
        'Liệt kê mọi **điểm biên** của đặc tả rồi lấy một input ngay tại biên và một input ngay sau biên: 0/1 (chốt hợp lệ), 5/6 (hết khoảng phí cố định), 20/21 (đổi hệ số), 47/48 (ngưỡng áp trần). Bộ 5 case {{0}}, {{1}}, {{6}}, {{21}}, {{48}} là đủ diệt hết mutant diệt được.',
        'score: đếm mutant có **ít nhất một** case mà {{mutant.applyAsInt(c[0]) != c[1]}}, chia cho {{mutants.size()}}; nhớ xử lý bảng rỗng để không chia 0.',
        'survivors: viết helper {{isKilled(mutant, cases)}} dùng chung cho cả hai method, rồi thêm key của những mutant chưa bị diệt và {{Collections.sort(out)}} để thứ tự không phụ thuộc {{HashMap}}.',
        'Đừng thêm 12 case ở giữa các khoảng: chúng không diệt thêm mutant nào và làm bài sai yêu cầu "tối thiểu mà phủ biên".',
      ],
      explain: `**Bộ case và mutant nào bị case nào diệt.**

~~~text
kg = 0   -> -1   diet negative_guard  (mutant cho 20 o kg = 0)
kg = 1   -> 20   phu khoang pham co dinh (khong diet them mutant nao, de phong mutant kieu "base = 21")
kg = 6   -> 23   diet tier1_upper (mutant tra 20) VA cheap_rate (mutant tra 22)
kg = 21  -> 70   diet tier2_upper (mutant tra 68) VA heavy_slope (mutant tra 65)
kg = 48  -> 200  diet cap_removed   (mutant tra 205)
=> 6/7 mutant bi diet. con equivalent_rewrite khong the bi diet.
~~~

Một case diệt được nhiều mutant, và ngược lại nhiều case cùng diệt một mutant: điều quan trọng là **có mặt ở đúng vùng hành vi đổi**, không phải số lượng.

**Vì sao mutant tương đương không thể diệt.** {{kg <= 5}} và {{kg < 6}} cho cùng kết quả với mọi số nguyên, nên với mọi input, output của mutant bằng output của bản gốc, nên không kỳ vọng đúng nào có thể khác nó. Đây là giới hạn **lý thuyết** của mutation testing (bài toán dừng — halting problem — khiến không công cụ nào tự chứng minh hai chương trình tương đương), vì vậy điểm 100% là bất khả thi về bản chất, không phải do bạn viết test kém. PIT đánh dấu một số mutant kiểu này bằng cách chạy thêm test và so hành vi, nhưng phần lớn vẫn phải để con người kết luận.

**Cách tính điểm và lý do dùng {{double}}.** killed/total là tỉ lệ, nên phải cast một phía về double: {{(double) killed / mutants.size()}}. Quên cast là lỗi kinh điển khiến score luôn bằng 0. Bảng mutant rỗng phải quy ước là 0.0 để không ném {{ArithmeticException}}/NaN.

**Vì sao {{survivors}} phải sort.** {{HashMap}} không đảm bảo thứ tự; nếu trả về theo thứ tự bảng, test của bạn sẽ đỏ/xanh phụ thuộc hash — chính xác là loại flaky mà bài học về test determinism đã cảnh báo. Trong công cụ thật, danh sách mutant còn sống luôn được sắp xếp và nhóm theo class để người đọc so sánh được giữa hai lần chạy.

**Sai lầm thường gặp khi làm bài này**:
- Chọn {{kg = 30}} thay vì {{kg = 21}}: {{heavy_slope}} sai ở mọi {{kg >= 21}} nên 30 vẫn diệt được, nhưng {{tier2_upper}} thì không — nó chỉ khác đúng tại {{kg = 21}}. Bài học: mutant boundary **chỉ sống ở một điểm**.
- Quên {{kg = 0}}: toàn bộ nhóm "chốt kiểm tra đầu vào" sống sót, và đây là nhóm liên quan tới validation — thứ hay lọt production nhất.
- Quên vượt ngưỡng áp trần: mutant bỏ {{Math.min}}/bỏ phép so sánh trần chỉ lộ ra khi có input lớn.
- Viết test bằng cách in output của code rồi copy làm kỳ vọng (characterization theo kiểu mù): như vậy mutant nào cũng "bị diệt" trên giấy vì kỳ vọng luôn đúng theo code, và điểm của bạn thành vô nghĩa. Kỳ vọng phải lấy từ **đặc tả**.

**Áp dụng vào dự án thật.** PIT hoạt động trên bytecode nên không thể tự viết trong một bài Java thuần như trên; bài này giữ nguyên **mô hình tính điểm** của PIT, còn phần sinh mutant thì ta đưa sẵn dưới dạng hàm. Khi đọc báo cáo PIT, bạn chỉ cần làm đúng ba việc như vừa làm: xác định mutant còn sống thuộc nhóm toán tử nào, tìm điểm biên mà nó khác bản gốc, thêm case có kỳ vọng lấy từ đặc tả.`,
    },
  ],
  check: [
    {
      q: 'Mutation score của một suite được tính như thế nào?',
      options: [
        'Số dòng code được chạy chia cho tổng số dòng',
        'Số mutant bị test phát hiện chia cho tổng số mutant được sinh ra',
        'Số test pass chia cho tổng số test',
        'Số lỗi production chia cho số lần deploy',
      ],
      answer: 1,
      explain: `Mỗi mutant là một bản code bị phá đúng một chi tiết; mutant "bị diệt" khi có ít nhất một test cho kết quả khác kỳ vọng trên bản đó. Score là tỉ lệ mutant bị diệt. Dòng được chạy là line coverage; test pass là tỉ lệ pass; lỗi production không liên quan tới cách tính này.`,
    },
    {
      q: 'Suite của bạn đạt line coverage 100% nhưng mutation score 45%. Kết luận đúng nhất?',
      options: [
        'Code quá phức tạp, cần tách nhỏ class',
        'Nhiều dòng đã chạy nhưng kết quả không được kiểm tra; test thiếu assert ở các điểm biên và giá trị trả về',
        'Cần viết thêm test chạy lại đúng các đường đã phủ',
        'Công cụ PIT sinh ra mutant sai nên điểm thấp',
      ],
      answer: 1,
      explain: `Coverage chỉ nói code đã được thực thi. 55% mutant còn sống nghĩa là phá nửa số chi tiết nhỏ trong code mà không test nào đỏ — dấu hiệu điển hình của test đi qua code mà không assert kết quả. Tách class hay thêm test trùng đường đều không giải quyết; mutant được sinh theo danh sách toán tử cố định, không phải nguyên nhân.`,
    },
    {
      q: 'Một mutant không bao giờ bị diệt, dù bạn thêm bao nhiêu test đúng đặc tả. Đó là gì?',
      options: [
        'Mutant tương đương: hành vi giống hệt bản gốc nên không kỳ vọng nào phân biệt được',
        'Mutant ở dòng chưa được phủ sóng',
        'Một bug thật trong code gốc',
        'Test đang chạy sai chế độ strict stubs',
      ],
      answer: 0,
      explain: `Ví dụ {{kg <= 5}} viết lại thành {{kg < 6}}: với số nguyên, hai điều kiện luôn cho cùng kết quả. Đây là giới hạn lý thuyết của mutation testing, nên không ai đặt gate 100%. Dòng chưa phủ sóng thì có thể bị diệt bằng một test phủ nó; mutant không liên quan tới bug gốc hay strict stubs.`,
    },
    {
      q: 'Vì sao không nên chạy toàn bộ repo bằng mutation testing trên mỗi PR?',
      options: [
        'Vì PIT không hỗ trợ Spring Boot',
        'Vì mỗi mutant cần chạy lại các test liên quan, tổng chi phí có thể lên hàng giờ; nên đo theo module lõi và theo diff',
        'Vì mutation score luôn giảm khi code tăng',
        'Vì mutant sinh ra từ bytecode sẽ làm hỏng build',
      ],
      answer: 1,
      explain: `Chi phí bằng số mutant nhân với thời gian chạy suite, nên thực tế là chọn module trọng yếu, chỉ đo phần code thay đổi, hoặc chạy hàng đêm. PIT chạy được trên project Spring Boot; score không tự giảm theo quy mô; mutant được tạo trong bộ nhớ của quá trình phân tích và không ảnh hưởng build thật.`,
    },
  ],
  related: ['testing-006', 'testing-029'],
  tags: ['mutation testing', 'PIT', 'mutation score', 'equivalent mutant', 'boundary', 'coverage'],
},
{
  id: 'lesson-testing-008',
  track: 'testing',
  order: 8,
  title: 'Test double trong thực tế: fake database, stub HTTP client, mock event publisher',
  level: 'senior',
  minutes: 35,
  goals: [
    'Áp dụng fake, stub, mock cho các phụ thuộc thực tế: database, REST client, message queue',
    'Biết khi nào chọn fake in-memory thay vì Testcontainers, và ngược lại',
    'Viết fake repository hỗ trợ query linh hoạt, stub HTTP trả về kịch bản lỗi, mock publisher verify payload',
  ],
body: `**Tóm tắt:** Ba phụ thuộc phổ biến trong microservice — repository (có trạng thái), REST gateway (stateless) và event publisher (tác dụng phụ không quan sát được) — cần ba loại test double khác nhau: fake in-memory cho repository để test cả chuỗi đọc-ghi, stub cho gateway để cung cấp dữ liệu đầu vào theo kịch bản, và mock cho publisher để verify topic, key và payload. Chọn đúng loại để test không gắn chặt vào chi tiết cài đặt.

### Tóm tắt
Bài học 001 đã giới thiệu khái niệm test double. Bài này đi sâu vào {{ba phụ thuộc phổ biến nhất trong microservice Java}}: database (repository), REST client (gateway), và message queue (event publisher). Mỗi loại có đặc thấu riêng khiến lựa chọn test double khác nhau: repository có trạng thái phức tạp -> fake; gateway chỉ cần trả dữ liệu -> stub; publisher có tác dụng phụ không quan sát được qua state -> mock.

### Repository: fake in-memory vs Testcontainers
Repository là collaborator {{có trạng thái (stateful)}}: đọc, ghi, cập nhật, xóa, và các truy vấn có quan hệ (join, filter, phân trang). Mock repository bằng Mockito thường dẫn đến over-specification: test biết quá chi tiết service gọi {{findById}} rồi {{save}} hay {{saveAll}}, khiến refactor thành batch insert làm test đỏ. {{Fake repository in-memory}} giải quyết vấn đề này bằng cách cài đặt interface với {{HashMap}}/{{ConcurrentHashMap}}, giữ đúng nghĩa nghiệp vụ (upsert, tìm kiếm, phân trang).

~~~java
interface OrderRepository {
    Optional<Order> findById(String id);
    List<Order> findByCustomer(String customerId, Pageable page);
    void save(Order order);
    void delete(String id);
}

class FakeOrderRepository implements OrderRepository {
    private final Map<String, Order> orders = new ConcurrentHashMap<>();
    private final Map<String, List<String>> customerIndex = new ConcurrentHashMap<>();

    @Override public Optional<Order> findById(String id) {
        return Optional.ofNullable(orders.get(id));
    }

    @Override public List<Order> findByCustomer(String customerId, Pageable page) {
        List<String> ids = customerIndex.getOrDefault(customerId, List.of());
        return ids.stream()
            .map(orders::get)
            .filter(Objects::nonNull)
            .skip(page.getOffset())
            .limit(page.getPageSize())
            .toList();
    }

    @Override public void save(Order order) {
        orders.put(order.id(), order);
        List<String> ids = customerIndex.computeIfAbsent(order.customerId(), k -> new CopyOnWriteArrayList<>());
        if (!ids.contains(order.id())) ids.add(order.id());   // upsert: không thêm trùng id
    }

    @Override public void delete(String id) {
        Order removed = orders.remove(id);
        if (removed != null) {
            customerIndex.computeIfAbsent(removed.customerId(), k -> new CopyOnWriteArrayList<>()).remove(id);
        }
    }
}
~~~

Fake như trên cho phép test {{toàn bộ luồng}}: tạo đơn -> tìm đơn -> cập nhật trạng thái -> tìm theo khách hàng có phân trang. Test không quan tâm service gọi method nào mấy lần, chỉ kiểm tra kết quả cuối (state verification).

{{Khi nào dùng Testcontainers?}} Khi logic phụ thuộc SQL phức tạp: CTE, window function, lock row ({{SELECT FOR UPDATE}}), migration schema, hay transaction isolation. Fake không mô phỏng được hành vi database thật ở mức này. Quy tắc thực dụng: {{logic repository đơn giản -> fake; SQL phức tạp/transaction -> Testcontainers}}. Đừng dùng Testcontainers cho mọi test repository — nó chậm 10–100x so với fake.

### HTTP Gateway: stub kịch bản thành công và lỗi
Gateway gọi dịch vụ bên ngoài (thanh toán, ký quỹ, tra cước) là collaborator {{stateless}}: mỗi request độc lập, không có trạng thái cục bộ. Stub là lựa chọn tự nhiên: trả về response định trước cho từng kịch bản.

~~~java
interface PaymentGateway {
    PaymentResult charge(PaymentRequest request);
}

class StubPaymentGateway implements PaymentGateway {
    private final Map<String, PaymentResult> scenarios = new HashMap<>();
    private final Map<String, Throwable> errors = new HashMap<>();

    StubPaymentGateway success(String orderId, PaymentResult result) {
        scenarios.put(orderId, result); return this;
    }
    StubPaymentGateway failure(String orderId, Throwable error) {
        errors.put(orderId, error); return this;
    }

    @Override public PaymentResult charge(PaymentRequest request) {
        if (errors.containsKey(request.orderId())) throw new RuntimeException(errors.get(request.orderId()));
        return scenarios.getOrDefault(request.orderId(), new PaymentResult("DECLINED", "stub-default"));
    }
}
~~~

Test dùng stub để mô phỏng: thanh toán thành công, thẻ hết hạn, gateway timeout, gateway trả 500. {{Điểm quan trọng}}: stub không verify — nó chỉ cung cấp dữ liệu đầu vào cho service. Việc service có gọi gateway hay không, gọi bao nhiêu lần, được kiểm tra ở integration test hoặc contract test (Pact), không phải unit test.

### Event Publisher: mock để verify payload
Khi service publish event lên Kafka/RabbitMQ, tác dụng phụ {{không quan sát được qua state}} của service. Bạn không thể đọc lại "đã publish gì" từ database hay return value. Đây là lúc {{mock (hoặc spy)}} cần thiết: verify rằng payload đúng, topic đúng, key đúng.

~~~java
interface EventPublisher {
    void publish(String topic, String key, Object payload);
}

class MockEventPublisher implements EventPublisher {
    private final List<PublishedEvent> events = new ArrayList<>();

    @Override public void publish(String topic, String key, Object payload) {
        events.add(new PublishedEvent(topic, key, payload));
    }

    List<PublishedEvent> events() { return new ArrayList<>(events); }   // bản sao mutable: test clear() không làm hỏng state thật

    record PublishedEvent(String topic, String key, Object payload) {}
}
~~~

Test verify: {{events.size() == 1}}, {{events.get(0).topic().equals("order.created")}}, {{events.get(0).payload()}} chứa {{orderId}} và {{totalAmount}}. {{Chỉ verify những gì là hợp đồng nghiệp vụ}} (topic, key, field bắt buộc). Đừng verify toàn bộ object payload — nó làm test brittle khi thêm field mới.

### So sánh ba cách trong một service
Xét {{OrderService}} đặt hàng: gọi {{PaymentGateway}} (stub), lưu {{OrderRepository}} (fake), publish {{OrderCreatedEvent}} (mock).

~~~flow
title: Chọn test double theo tính chất của phụ thuộc
dir: TB
dep[Một phụ thuộc của service] -> q1{Có trạng thái đọc ghi không?}
q1 -> fake[Fake in-memory: test cả chuỗi đọc ghi]: có
q1 -> q2{Chỉ cần trả dữ liệu đầu vào?}: không
q2 -> stub[Stub: trả kịch bản theo orderId]: có
q2 -> mock[Mock: ghi lại để verify payload]: không
~~~
Repository có trạng thái nên dùng fake, gateway chỉ cung cấp dữ liệu nên dùng stub, publisher có tác dụng phụ không đọc lại được nên dùng mock để verify.

~~~java
class OrderService {
    private final OrderRepository repo;
    private final PaymentGateway gateway;
    private final EventPublisher publisher;

    OrderService(OrderRepository repo, PaymentGateway gateway, EventPublisher publisher) {
        this.repo = repo; this.gateway = gateway; this.publisher = publisher;
    }

    Order placeOrder(OrderRequest req) {
        PaymentResult pay;
        try {
            pay = gateway.charge(new PaymentRequest(req.orderId(), req.amount()));   // gateway lỗi -> PaymentFailedException
        } catch (RuntimeException e) {
            throw new PaymentFailedException(e.getCause() != null ? e.getCause().toString() : e.toString());
        }
        if (!pay.success()) throw new PaymentFailedException(pay.status());
        Order order = new Order(req.orderId(), req.customerId(), req.items(), pay.transactionId());
        repo.save(order);
        publisher.publish("order.created", order.id(), new OrderCreatedEvent(order.id(), order.total()));
        return order;
    }
}
~~~

Test unit cho service này:
- {{Fake repo}}: seed data, gọi {{placeOrder}}, kiểm tra {{repo.findById}} trả về order đúng, {{repo.findByCustomer}} có phân trang đúng.
- {{Stub gateway}}: cấu hình {{success(orderId, new PaymentResult("APPROVED", "txn-123"))}}, kiểm tra service không ném exception; cấu hình {{failure(orderId, new TimeoutException())}}, kiểm tra service ném {{PaymentFailedException}}.
- {{Mock publisher}}: sau khi {{placeOrder}} thành công, verify {{publisher.events()}} có đúng 1 event, topic {{order.created}}, payload chứa {{orderId}}.

Đây là {{state verification cho repo}} (xem kết quả lưu), {{stub cho gateway}} (cung cấp input), {{interaction verification cho publisher}} (verify payload). Mỗi loại test double phục vụ đúng mục đích của nó.

### Bẫy production hay gặp
- {{Fake repository thiếu index}}: {{findByCustomer}} duyệt toàn bộ map O(n) -> test pass nhưng production chậm. Luôn mô phỏng index quan trọng trong fake.
- {{Stub gateway trả dữ liệu cùng cho mọi request}}: không phân biệt orderId -> test không bắt được bug service truyền sai orderId. Stub phải route theo key nghiệp vụ (orderId, customerId).
- {{Mock publisher verify toàn bộ payload JSON}}: thêm field {{createdAt}} làm test đỏ. Chỉ verify field bắt buộc, dùng JSON path hoặc matcher linh hoạt.
- {{Dùng Mockito when(...).thenReturn(...) cho repository}}: test biết service gọi {{findById}} trước {{save}}. Refactor sang {{saveAll}} làm test đỏ. Dùng fake để tránh over-specification.
- {{Chia sẻ fake có trạng thái giữa các test}}: test A tạo order, test B đọc order đó -> flaky. Mỗi test tự tạo fake mới hoặc có {{clear()}}.

> Senior tip: trong codebase thật, hay tạo abstract base test class cung cấp {{FakeOrderRepository}}, {{StubPaymentGateway}}, {{MockEventPublisher}} đã cấu hình sẵn các kịch bản phổ biến. Dev mới chỉ cần extend và override kịch bản cần thiết. Điều này thống nhất cách test, giảm boilerplate, và khi review dễ dàng hơn vì pattern test double rõ ràng.

### Ví dụ đời thực: service đặt hàng với 3 dependency
Một OrderService cần ba đối tượng: OrderRepository, PaymentGateway và EventPublisher. Team đầu tiên mock cả ba bằng Mockito: {{when(repo.findById(...))}}, {{when(gateway.charge(...))}}, {{verify(publisher)}}. Khi refactor service — đổi từ {{save}} sang {{saveAll}} cho gọn, thêm cache ở gateway — hàng chục test đỏ dù hành vi nghiệp vụ không đổi. Sau khi thay thế: FakeOrderRepository (in-memory, test được cả luồng tạo-cập nhật-tìm kiếm-theo-khách-hàng-phân-trang), StubPaymentGateway (route theo orderId: success, timeout, declined), MockEventPublisher (verify topic order.created, key và payload). Test không còn gắn chặt vào số lần gọi method, và CI từ 15 phút xuống 5 phút.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test service có 3 dependency thế nào?', tôi sẽ nói: phân loại từng phụ thuộc theo tính chất. OrderRepository có trạng thái đọc-ghi — dùng fake in-memory để test cả chuỗi tạo-cập nhật-tìm kiếm mà không cần verify số lần gọi method. PaymentGateway là stateless, chỉ cần cung cấp dữ liệu đầu vào theo scenario — dùng stub: success, timeout, declined. EventPublisher publish event, tác dụng phụ không quan sát được qua state — dùng mock verify topic, key và field bắt buộc trong payload. Tránh over-mocking: nếu một class cần mock 6 dependency, vấn đề không nằm ở test mà ở thiết kế class đang ôm quá nhiều trách nhiệm."

### Liên hệ phỏng vấn
Interviewer đưa một service có 3 dependency: {{UserRepository}}, {{EmailClient}}, {{NotificationPublisher}}. Hỏi: "Bạn test service này thế nào? Tại sao chọn fake/stub/mock cho mỗi cái?".
Trả lời tốt: "UserRepository có trạng thái đọc-ghi -> fake in-memory để test luồng tạo-cập nhật-tìm kiếm mà không khóa vào số lần gọi. EmailClient chỉ gửi email, không trả dữ liệu quan trọng -> stub trả success/failure theo kịch bản. NotificationPublisher publish event, tác dụng phụ không nhìn thấy qua state -> mock verify topic và payload. Cách này tránh over-mocking: test không quan tâm service gọi repository mấy lần, chỉ quan tâm kết quả cuối và event publish đúng hợp đồng."`,
  exercises: [
    {
      title: 'Fake repository, stub gateway, mock publisher cho OrderService',
      prompt: `Cho sẵn interface {{OrderRepository}}, {{PaymentGateway}}, {{EventPublisher}}, class {{Order}}, {{OrderRequest}}, {{PaymentResult}}, {{OrderCreatedEvent}} và {{OrderService}}. Hãy hoàn thiện ba test double:

1. {{FakeOrderRepository}}: lưu order trong {{ConcurrentHashMap<String, Order>}} theo {{id}}. Hỗ trợ {{findById}}, {{findByCustomer(customerId, pageable)}}, {{save}} (upsert), {{delete}}. {{findByCustomer}} trả danh sách order của customer có phân trang (dùng {{pageable.getOffset()}} và {{pageable.getPageSize()}}).
2. {{StubPaymentGateway}}: cho phép cấu hình kịch bản thành công và thất bại theo {{orderId}}. {{charge(request)}} trả {{PaymentResult}} nếu cấu hình thành công, ném {{RuntimeException}} wrap lỗi nếu cấu hình thất bại, mặc định trả {{DECLINED}}.
3. {{MockEventPublisher}}: ghi lại mỗi event publish vào list; {{events()}} trả bản sao list để test verify.

Test sẽ kiểm tra: fake repository upsert đúng, tìm kiếm có phân trang; stub gateway route theo orderId; mock publisher ghi đúng payload.`,
      starter: `import java.util.*;
import java.util.concurrent.*;

interface OrderRepository {
    Optional<Order> findById(String id);
    List<Order> findByCustomer(String customerId, Pageable pageable);
    void save(Order order);
    void delete(String id);
}

interface PaymentGateway {
    PaymentResult charge(PaymentRequest request);
}

interface EventPublisher {
    void publish(String topic, String key, Object payload);
}

record Pageable(int offset, int pageSize) {
    int getOffset() { return offset; }
    int getPageSize() { return pageSize; }
}

record PaymentRequest(String orderId, long amount) {}
record PaymentResult(String status, String transactionId) {
    boolean success() { return "APPROVED".equals(status); }
}

record Order(String id, String customerId, List<String> items, String transactionId) {
    long total() { return items.size() * 1000L; }
}

record OrderRequest(String orderId, String customerId, List<String> items, long amount) {}

record OrderCreatedEvent(String orderId, long totalAmount) {}

class FakeOrderRepository implements OrderRepository {
    private final Map<String, Order> orders = new ConcurrentHashMap<>();
    private final Map<String, List<String>> customerIndex = new ConcurrentHashMap<>();

    @Override public Optional<Order> findById(String id) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public List<Order> findByCustomer(String customerId, Pageable pageable) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public void save(Order order) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public void delete(String id) {
        throw new UnsupportedOperationException("TODO");
    }
}

class StubPaymentGateway implements PaymentGateway {
    private final Map<String, PaymentResult> successCases = new HashMap<>();
    private final Map<String, Throwable> failureCases = new HashMap<>();

    StubPaymentGateway success(String orderId, PaymentResult result) {
        successCases.put(orderId, result);
        return this;
    }

    StubPaymentGateway failure(String orderId, Throwable error) {
        failureCases.put(orderId, error);
        return this;
    }

    @Override public PaymentResult charge(PaymentRequest request) {
        throw new UnsupportedOperationException("TODO");
    }
}

class MockEventPublisher implements EventPublisher {
    private final List<PublishedEvent> events = new ArrayList<>();

    record PublishedEvent(String topic, String key, Object payload) {}

    @Override public void publish(String topic, String key, Object payload) {
        throw new UnsupportedOperationException("TODO");
    }

    List<PublishedEvent> events() {
        throw new UnsupportedOperationException("TODO");
    }
}

class OrderService {
    private final OrderRepository repo;
    private final PaymentGateway gateway;
    private final EventPublisher publisher;

    OrderService(OrderRepository repo, PaymentGateway gateway, EventPublisher publisher) {
        this.repo = repo;
        this.gateway = gateway;
        this.publisher = publisher;
    }

    Order placeOrder(OrderRequest req) {
        PaymentResult pay = gateway.charge(new PaymentRequest(req.orderId(), req.amount()));
        if (!pay.success()) throw new PaymentFailedException(pay.status());
        Order order = new Order(req.orderId(), req.customerId(), req.items(), pay.transactionId());
        repo.save(order);
        publisher.publish("order.created", order.id(), new OrderCreatedEvent(order.id(), order.total()));
        return order;
    }
}

class PaymentFailedException extends RuntimeException {
    PaymentFailedException(String message) { super(message); }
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
    static void assertTrue(boolean cond, String msg) { if (!cond) throw new AssertionError(msg); }

    public static void main(String[] args) {
        check("fake repository upsert and find by id", () -> {
            FakeOrderRepository repo = new FakeOrderRepository();
            Order o1 = new Order("ORD-1", "CUST-A", List.of("item1"), "txn-1");
            repo.save(o1);
            eq(o1, repo.findById("ORD-1").orElseThrow());
            Order o1Updated = new Order("ORD-1", "CUST-A", List.of("item1", "item2"), "txn-2");
            repo.save(o1Updated);
            eq(2, repo.findById("ORD-1").orElseThrow().items().size());
            eq(Optional.empty(), repo.findById("missing"));
        });

        check("fake repository findByCustomer with pagination", () -> {
            FakeOrderRepository repo = new FakeOrderRepository();
            repo.save(new Order("ORD-1", "CUST-A", List.of("a"), "t1"));
            repo.save(new Order("ORD-2", "CUST-A", List.of("b"), "t2"));
            repo.save(new Order("ORD-3", "CUST-A", List.of("c"), "t3"));
            repo.save(new Order("ORD-4", "CUST-B", List.of("d"), "t4"));
            List<Order> page1 = repo.findByCustomer("CUST-A", new Pageable(0, 2));
            eq(2, page1.size());
            eq("ORD-1", page1.get(0).id());
            eq("ORD-2", page1.get(1).id());
            List<Order> page2 = repo.findByCustomer("CUST-A", new Pageable(2, 2));
            eq(1, page2.size());
            eq("ORD-3", page2.get(0).id());
            eq(1, repo.findByCustomer("CUST-B", new Pageable(0, 10)).size());
            eq(0, repo.findByCustomer("CUST-C", new Pageable(0, 10)).size());
        });

        check("fake repository delete removes from both maps", () -> {
            FakeOrderRepository repo = new FakeOrderRepository();
            repo.save(new Order("ORD-1", "CUST-A", List.of("a"), "t1"));
            repo.delete("ORD-1");
            eq(Optional.empty(), repo.findById("ORD-1"));
            eq(0, repo.findByCustomer("CUST-A", new Pageable(0, 10)).size());
        });

        check("stub gateway routes by orderId for success and failure", () -> {
            StubPaymentGateway gateway = new StubPaymentGateway()
                .success("ORD-1", new PaymentResult("APPROVED", "txn-123"))
                .failure("ORD-2", new TimeoutException("gateway timeout"));
            eq(new PaymentResult("APPROVED", "txn-123"), gateway.charge(new PaymentRequest("ORD-1", 1000)));
            try { gateway.charge(new PaymentRequest("ORD-2", 1000)); throw new AssertionError("phai nem"); }
            catch (RuntimeException e) { assertTrue(e.getCause() instanceof TimeoutException, "cause phai la TimeoutException"); }
            eq(new PaymentResult("DECLINED", "stub-default"), gateway.charge(new PaymentRequest("ORD-3", 1000)));
        });

        check("mock publisher records events and returns copy", () -> {
            MockEventPublisher publisher = new MockEventPublisher();
            publisher.publish("order.created", "ORD-1", new OrderCreatedEvent("ORD-1", 5000));
            publisher.publish("order.updated", "ORD-1", new OrderCreatedEvent("ORD-1", 6000));
            List<MockEventPublisher.PublishedEvent> events = publisher.events();
            eq(2, events.size());
            eq("order.created", events.get(0).topic());
            eq("ORD-1", events.get(0).key());
            eq(5000L, ((OrderCreatedEvent) events.get(0).payload()).totalAmount());
            // verify returned list is a copy
            events.clear();
            eq(2, publisher.events().size());
        });

        check("order service happy path uses all three doubles correctly", () -> {
            FakeOrderRepository repo = new FakeOrderRepository();
            StubPaymentGateway gateway = new StubPaymentGateway()
                .success("ORD-100", new PaymentResult("APPROVED", "txn-999"));
            MockEventPublisher publisher = new MockEventPublisher();
            OrderService service = new OrderService(repo, gateway, publisher);
            OrderRequest req = new OrderRequest("ORD-100", "CUST-X", List.of("item1", "item2"), 2000);
            Order order = service.placeOrder(req);
            eq("ORD-100", order.id());
            eq("txn-999", order.transactionId());
            eq(order, repo.findById("ORD-100").orElseThrow());
            List<MockEventPublisher.PublishedEvent> events = publisher.events();
            eq(1, events.size());
            eq("order.created", events.get(0).topic());
            eq("ORD-100", events.get(0).key());
            eq(2000L, ((OrderCreatedEvent) events.get(0).payload()).totalAmount());
        });

        check("order service payment failure throws and does not save or publish", () -> {
            FakeOrderRepository repo = new FakeOrderRepository();
            StubPaymentGateway gateway = new StubPaymentGateway()
                .failure("ORD-200", new TimeoutException("timeout"));
            MockEventPublisher publisher = new MockEventPublisher();
            OrderService service = new OrderService(repo, gateway, publisher);
            OrderRequest req = new OrderRequest("ORD-200", "CUST-Y", List.of("item1"), 1000);
            try { service.placeOrder(req); throw new AssertionError("phai nem PaymentFailedException"); }
            catch (PaymentFailedException expected) { /* ok */ }
            eq(Optional.empty(), repo.findById("ORD-200"));
            eq(0, publisher.events().size());
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;

interface OrderRepository {
    Optional<Order> findById(String id);
    List<Order> findByCustomer(String customerId, Pageable pageable);
    void save(Order order);
    void delete(String id);
}

interface PaymentGateway {
    PaymentResult charge(PaymentRequest request);
}

interface EventPublisher {
    void publish(String topic, String key, Object payload);
}

record Pageable(int offset, int pageSize) {
    int getOffset() { return offset; }
    int getPageSize() { return pageSize; }
}

record PaymentRequest(String orderId, long amount) {}
record PaymentResult(String status, String transactionId) {
    boolean success() { return "APPROVED".equals(status); }
}

record Order(String id, String customerId, List<String> items, String transactionId) {
    long total() { return items.size() * 1000L; }
}

record OrderRequest(String orderId, String customerId, List<String> items, long amount) {}

record OrderCreatedEvent(String orderId, long totalAmount) {}

class FakeOrderRepository implements OrderRepository {
    private final Map<String, Order> orders = new ConcurrentHashMap<>();
    private final Map<String, List<String>> customerIndex = new ConcurrentHashMap<>();

    @Override public Optional<Order> findById(String id) {
        return Optional.ofNullable(orders.get(id));
    }

    @Override public List<Order> findByCustomer(String customerId, Pageable pageable) {
        List<String> ids = customerIndex.getOrDefault(customerId, List.of());
        return ids.stream()
            .map(orders::get)
            .filter(Objects::nonNull)
            .skip(pageable.getOffset())
            .limit(pageable.getPageSize())
            .toList();
    }

    @Override public void save(Order order) {
        orders.put(order.id(), order);
        List<String> ids = customerIndex.computeIfAbsent(order.customerId(), k -> new CopyOnWriteArrayList<>());
        if (!ids.contains(order.id())) ids.add(order.id());   // upsert: khong them trung id
    }

    @Override public void delete(String id) {
        Order removed = orders.remove(id);
        if (removed != null) {
            customerIndex.computeIfAbsent(removed.customerId(), k -> new CopyOnWriteArrayList<>()).remove(id);
        }
    }
}

class StubPaymentGateway implements PaymentGateway {
    private final Map<String, PaymentResult> successCases = new HashMap<>();
    private final Map<String, Throwable> failureCases = new HashMap<>();

    StubPaymentGateway success(String orderId, PaymentResult result) {
        successCases.put(orderId, result);
        return this;
    }

    StubPaymentGateway failure(String orderId, Throwable error) {
        failureCases.put(orderId, error);
        return this;
    }

    @Override public PaymentResult charge(PaymentRequest request) {
        if (failureCases.containsKey(request.orderId())) {
            throw new RuntimeException(failureCases.get(request.orderId()));
        }
        return successCases.getOrDefault(request.orderId(), new PaymentResult("DECLINED", "stub-default"));
    }
}

class MockEventPublisher implements EventPublisher {
    private final List<PublishedEvent> events = new ArrayList<>();

    record PublishedEvent(String topic, String key, Object payload) {}

    @Override public void publish(String topic, String key, Object payload) {
        events.add(new PublishedEvent(topic, key, payload));
    }

    List<PublishedEvent> events() {
        return new ArrayList<>(events);
    }
}

class OrderService {
    private final OrderRepository repo;
    private final PaymentGateway gateway;
    private final EventPublisher publisher;

    OrderService(OrderRepository repo, PaymentGateway gateway, EventPublisher publisher) {
        this.repo = repo;
        this.gateway = gateway;
        this.publisher = publisher;
    }

    Order placeOrder(OrderRequest req) {
        PaymentResult pay;
        try {
            pay = gateway.charge(new PaymentRequest(req.orderId(), req.amount()));
        } catch (RuntimeException e) {
            throw new PaymentFailedException(e.getCause() != null ? e.getCause().toString() : e.toString());
        }
        if (!pay.success()) throw new PaymentFailedException(pay.status());
        Order order = new Order(req.orderId(), req.customerId(), req.items(), pay.transactionId());
        repo.save(order);
        publisher.publish("order.created", order.id(), new OrderCreatedEvent(order.id(), order.total()));
        return order;
    }
}

class PaymentFailedException extends RuntimeException {
    PaymentFailedException(String message) { super(message); }
}`,
      hints: [
        'Fake repository: {{findById}} dùng {{Optional.ofNullable(orders.get(id))}}; {{save}} dùng {{orders.put(order.id(), order)}} và cập nhật {{customerIndex}} với {{computeIfAbsent}} + {{CopyOnWriteArrayList}}; {{findByCustomer}} lấy danh sách id từ index, map sang order, filter null, skip/limit theo pageable.',
        'Stub gateway: {{charge}} kiểm tra {{failureCases}} trước (ném {{RuntimeException}} wrap cause), sau đó {{successCases.getOrDefault}} với default {{DECLINED}}.',
        'Mock publisher: {{publish}} thêm vào {{ArrayList}}; {{events()}} trả {{new ArrayList<>(events)}} (bản sao mutable) để test clear() không làm hỏng state nội bộ.',
        'OrderService: gateway charge trước, nếu thất bại ném exception -> không save, không publish. Thành công thì save repo, publish event.',
      ],
      explain: `Bài tập này minh hoạ việc {{kết hợp ba loại test double trong một test service thực tế}}:

- {{FakeOrderRepository}} cho phép test toàn bộ luồng đọc-ghi-tìm kiếm có phân trang mà không cần verify số lần gọi method. Nó mô phỏng đúng nghĩa upsert và index theo customer — đây là điểm khác biệt so với stub đơn giản chỉ trả giá trị cùng.
- {{StubPaymentGateway}} cung cấp dữ liệu đầu vào cho service theo kịch bản: thành công, timeout, thẻ hết hạn. Nó không verify service có gọi hay không — đó là việc của integration test.
- {{MockEventPublisher}} verify interaction: event có được publish đúng topic, key, payload không. Đây là interaction verification cần thiết vì tác dụng phụ (publish Kafka) không quan sát được qua state của service.

{{Lỗi hay gặp}}:
- Fake repository quên cập nhật index khi {{save}}/{{delete}} -> {{findByCustomer}} trả sai.
- Stub gateway không route theo {{orderId}} -> tất cả request nhận cùng một response, không test được logic điều hướng.
- Mock publisher trả trực tiếp list nội bộ -> test vô tình {{clear()}} làm mất dữ liệu verify. Luôn trả bản sao mutable ({{new ArrayList<>(events)}}), đừng dùng {{List.copyOf}} vì list đó immutable.
- Test service quên kiểm tra trường hợp thất bại: payment fail thì không được save order và không được publish event.

{{Khi nào dùng Testcontainers thay vì fake?}} Khi repository có query phức tạp: {{SELECT FOR UPDATE}}, CTE, window function, transaction isolation, stored procedure. Fake không mô phỏng được khóa hàng, deadlock, hay plan thực thi. Rule of thumb: logic CRUD đơn giản -> fake; SQL phức tạp -> Testcontainers.`,
    },
  ],
  check: [
    {
      q: 'Khi nào nên dùng {{fake repository in-memory}} thay vì Testcontainers?',
      options: [
        'Khi query dùng CTE, window function hoặc {{SELECT FOR UPDATE}}',
        'Khi logic repository chỉ là CRUD đơn giản, tìm kiếm, phân trang',
        'Khi cần test transaction isolation level',
        'Khi schema database thay đổi thường xuyên',
      ],
      answer: 1,
      explain: `Fake in-memory phù hợp cho logic CRUD, tìm kiếm, phân trang — đủ để verify luồng nghiệp vụ nhanh và deterministic. Testcontainers dùng khi cần SQL phức tạp, lock row, isolation level, migration schema — những thứ fake không mô phỏng được. (A) và (C) là lý do dùng Testcontainers. (D) không liên quan đến lựa chọn test double.`,
    },
    {
      q: 'Tại sao {{stub HTTP gateway}} không nên verify số lần service gọi nó?',
      options: [
        'Vì stub không hỗ trợ verify',
        'Vì gateway là stateless, mỗi request độc lập; verify số lần gọi là over-specification, cản trở refactor',
        'Vì Mockito không cho verify trên stub',
        'Vì verify làm test chạy chậm',
      ],
      answer: 1,
      explain: `Gateway chỉ cung cấp dữ liệu đầu vào (stateless). Số lần gọi là chi tiết cài đặt — service có thể cache, retry, batch request. Verify số lần gọi khóa test vào implementation, làm refactor (ví dụ thêm cache) khiến test đỏ. (A) và (C) sai vì Mockito verify được trên mọi mock, kể cả mock đang đóng vai trò stub — không hề có luật nào cấm. (D) sai vì độ trễ của verify không đáng kể so với việc test gắn vào chi tiết lối gọi: cái giá phải trả là mỗi lần refactor đều làm test đỏ.`,
    },
    {
      q: 'Mock event publisher nên verify điều gì?',
      options: [
        'Toàn bộ payload JSON byte-by-byte',
        'Topic, key, và các field bắt buộc của payload (orderId, totalAmount)',
        'Số lần gọi publish phải đúng 1',
        'Thứ tự publish giữa các topic',
      ],
      answer: 1,
      explain: `Chỉ verify hợp đồng nghiệp vụ: topic đúng, key đúng, field bắt buộc có mặt. Verify toàn bộ JSON làm test brittle khi thêm field mới (createdAt, version...). Số lần gọi và thứ tự thường là chi tiết cài đặt, trừ khi hợp đồng nghiệp vụ yêu cầu "phải publish đúng 1 event order.created".`,
    },
  ],
  related: ['testing-001', 'testing-009', 'testing-010'],
  tags: ['test double', 'fake', 'stub', 'mock', 'repository', 'gateway', 'event publisher', 'Testcontainers'],
},
{
  id: 'lesson-testing-009',
  track: 'testing',
  order: 9,
  title: 'Test logic nghiệp vụ theo thời gian: token JWT, khuyến mãi giới hạn, scheduled cleanup',
  level: 'senior',
  minutes: 30,
  goals: [
    'Inject {{Clock}} vào các service quản lý token, promotion, rate limiter, scheduled job',
    'Test hết hạn token JWT, cửa sổ khuyến mãi, sliding window rate limiter bằng {{Clock.fixed}}/{{Clock.offset}}',
    'Mô phỏng thời gian trôi trong một test (advance clock) để test scheduled cleanup và retry backoff',
  ],
body: `**Tóm tắt:** Ba bài toán nghiệp vụ thực tế đều cần kiểm soát thời gian trong test: token JWT với sliding refresh window, khuyến mãi giới hạn theo múi giờ, rate limiter sliding window và job dọn token định kỳ. Giải pháp chung là tiêm {{Clock}} vào service, dùng {{Clock.fixed}}/{{Clock.offset}} để kiểm soát mốc, và {{MutableClock}} để advance thời gian trong test scheduled job — không bao giờ dùng {{Thread.sleep}}.

### Tóm tắt
Bài học 002 đã giới thiệu {{Clock}} injection cơ bản. Bài này áp dụng vào {{ba bài toán nghiệp vụ thực tế}} mà dev Senior hay gặp: {{token JWT/refresh token}} (hết hạn tuyệt đối, sliding expiry), {{khuyến mãi/flash sale}} (cửa sổ thời gian, múi giờ, DST), {{rate limiter sliding window}} và {{scheduled cleanup job}} (xóa token hết hạn, dọn dẹp session). Mục tiêu: test được mọi mốc biến mà không bao giờ {{Thread.sleep}}.

### Token JWT: access token + refresh token với sliding expiry
Hệ thống auth thường có hai loại token:
- {{Access token}}: sống ngắn (15–30 phút), dùng cho mỗi request API.
- {{Refresh token}}: sống dài (7–30 ngày), dùng để cấp access token mới. Có {{sliding expiry}}: mỗi lần dùng refresh token, hạn được gia hạn thêm một khoảng (ví dụ +7 ngày từ lúc dùng), nhưng không vượt quá max age (30 ngày).

Logic kiểm tra hết hạn cần {{Clock}} để test được sliding behaviour:

~~~flow
title: Refresh token hợp lệ khi qua cả hai cửa sổ
dir: TB
now[Bây giờ lấy từ Clock đã tiêm] -> q1{Đã quá max age 30 ngày?}
q1 -> exp1((Hết hạn, không gia hạn nữa)): có
q1 -> q2{Còn trong 7 ngày từ lần dùng cuối?}: không
q2 -> ok((Cấp access token mới)): có
q2 -> exp2((Hết hạn vì không dùng)): không
~~~
Mỗi lần dùng hợp lệ lại đẩy mốc trượt từ lastUsedAt thêm 7 ngày, nhưng hạn mới không bao giờ vượt trần max age tính từ issuedAt.

~~~java
class TokenService {
    private final Clock clock;
    private final Duration accessTtl = Duration.ofMinutes(15);
    private final Duration refreshTtl = Duration.ofDays(30);
    private final Duration slidingWindow = Duration.ofDays(7);

    TokenService(Clock clock) { this.clock = clock; }

    boolean isAccessTokenValid(Instant issuedAt) {
        return clock.instant().isBefore(issuedAt.plus(accessTtl));
    }

    boolean isRefreshTokenValid(Instant issuedAt, Instant lastUsedAt) {
        Instant now = clock.instant();
        if (now.isAfter(issuedAt.plus(refreshTtl))) return false;           // max age
        if (now.isAfter(lastUsedAt.plus(slidingWindow))) return false;      // sliding window
        return true;
    }

    Instant refreshTokenNewExpiry(Instant issuedAt, Instant lastUsedAt) {
        Instant proposed = lastUsedAt.plus(slidingWindow);   // gia hạn từ lần dùng gần nhất
        Instant maxExpiry = issuedAt.plus(refreshTtl);       // nhưng không vượt max age
        return proposed.isBefore(maxExpiry) ? proposed : maxExpiry;
    }
}
~~~

Test với {{Clock.fixed}} cho access token, {{Clock.offset}} cho refresh token sliding:
- Access token: {{Clock.fixed(issuedAt.plusMinutes(14), UTC)}} -> valid; {{Clock.fixed(issuedAt.plusMinutes(16), UTC)}} -> expired.
- Refresh token sliding: {{issuedAt = day 0}}, {{lastUsedAt = day 5}}, {{clock = day 12}} -> valid (day 5 + 7 = day 12, trước max day 30). {{clock = day 13}} -> expired (vượt sliding window). {{lastUsedAt = day 25}}, {{clock = day 32}} -> expired (vượt max age day 30).

### Khuyến mãi/Flash sale: cửa sổ thời gian, múi giờ, DST
Flash sale thường có {{startAt}} và {{endAt}} theo múi giờ nghiệp vụ (ví dụ Asia/Ho_Chi_Minh). Server có thể chạy UTC. Logic so sánh phải dùng {{ZonedDateTime}} với {{ZoneId}} cố định, **không dùng múi giờ mặc định của JVM**.

~~~java
class PromotionService {
    private final Clock clock;
    private final ZoneId businessZone = ZoneId.of("Asia/Ho_Chi_Minh");

    PromotionService(Clock clock) { this.clock = clock; }

    boolean isActive(Promotion promo) {
        ZonedDateTime now = ZonedDateTime.ofInstant(clock.instant(), businessZone);
        return !now.isBefore(promo.startAt()) && now.isBefore(promo.endAt());
    }

    Duration timeUntilStart(Promotion promo) {
        ZonedDateTime now = ZonedDateTime.ofInstant(clock.instant(), businessZone);
        if (now.isAfter(promo.startAt())) return Duration.ZERO;
        return Duration.between(now, promo.startAt());
    }
}

record Promotion(ZonedDateTime startAt, ZonedDateTime endAt) {}
~~~

Test case quan trọng:
- {{Trước startAt}}: {{Clock.fixed(startAt.minusHours(1), UTC)}} -> không active, {{timeUntilStart}} = 1 giờ.
- {{Đúng startAt}}: {{Clock.fixed(startAt, UTC)}} -> active.
- {{Giữa cửa sổ}}: active.
- {{Đúng endAt}}: {{Clock.fixed(endAt, UTC)}} -> **không active** (endAt exclusive).
- {{Sau endAt}}: không active.
- {{DST}}: múi giờ Việt Nam ({{Asia/Ho_Chi_Minh}}) không có DST — UTC+7 cố định từ 1975 — nên ở đây không có gap/overlap. Nhưng nếu promotion theo múi giờ châu Âu/Mỹ thì phải xử lý ngày chuyển giờ: ví dụ 29/3/2026 02:00 giờ {{Europe/Paris}} không tồn tại (đồng hồ nhảy từ 02:00 sang 03:00). Dùng {{ZonedDateTime}} với {{ZoneId}} để JDK tự xử lý gap/overlap.

### Rate Limiter sliding window: test burst và refill
Rate limiter cho phép N request trong cửa sổ trượt T giây. Cài đặt phổ biến: lưu timestamp các request gần nhất, loại bỏ timestamp cũ hơn {{now - window}}.

~~~java
class SlidingWindowRateLimiter {
    private final Clock clock;
    private final int maxRequests;
    private final Duration window;
    private final Deque<Instant> requests = new ConcurrentLinkedDeque<>();

    SlidingWindowRateLimiter(Clock clock, int maxRequests, Duration window) {
        this.clock = clock; this.maxRequests = maxRequests; this.window = window;
    }

    boolean tryAcquire() {
        Instant now = clock.instant();
        Instant cutoff = now.minus(window);
        requests.removeIf(ts -> ts.isBefore(cutoff));
        if (requests.size() < maxRequests) {
            requests.addLast(now);
            return true;
        }
        return false;
    }

    int currentUsage() {
        Instant cutoff = clock.instant().minus(window);
        requests.removeIf(ts -> ts.isBefore(cutoff));
        return requests.size();
    }
}
~~~

Test: {{Clock.fixed(base, UTC)}} -> {{tryAcquire()}} 5 lần -> {{currentUsage() == 5}}. {{Clock.offset(base, Duration.ofSeconds(30))}} (window = 1 phút) -> {{currentUsage() == 5}}. {{Clock.offset(base, Duration.ofMinutes(2))}} -> {{currentUsage() == 0}} (window trôi). Không cần sleep.

### Scheduled cleanup: advance clock trong test
Job dọn dẹp token hết hạn chạy mỗi giờ. Test không thể chờ 1 giờ. Giải pháp: {{mutable clock}} cho phép test advance thời gian.

~~~java
class MutableClock extends Clock {
    private final AtomicReference<Instant> instant;
    private final ZoneId zone;
    MutableClock(Instant start, ZoneId zone) { this.instant = new AtomicReference<>(start); this.zone = zone; }
    @Override public ZoneId getZone() { return zone; }
    @Override public Instant instant() { return instant.get(); }
    @Override public Clock withZone(ZoneId zone) { return new MutableClock(instant.get(), zone); }
    void advance(Duration d) { instant.updateAndGet(i -> i.plus(d)); }
}

class TokenCleanupJob {
    private final TokenRepository repo;
    private final Clock clock;
    TokenCleanupJob(TokenRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }

    int cleanup() {
        int deleted = repo.deleteExpiredBefore(clock.instant());
        return deleted;
    }
}
~~~

Test:
1. Seed repo với 3 token: A hết hạn (expiresAt = ngày -1), B còn hạn (expiresAt = ngày +5), C còn hạn (expiresAt = ngày +25).
2. {{MutableClock}} start tại {{day 0}}.
3. Gọi {{cleanup()}} -> deleted = 1 (chỉ A có expiresAt trước day 0).
4. {{clock.advance(Duration.ofDays(10))}} -> now = day 10.
5. Gọi {{cleanup()}} -> deleted = 1 (B hết hạn ở day 5, C vẫn còn hạn).
6. Token C vẫn tồn tại.

Điều này cho phép test {{toàn bộ vòng đời scheduled job}} trong vài mili giây.

### Bẫy production hay gặp
- {{Quên inject Clock vào helper class}}: {{TokenService}} có clock nhưng {{JwtUtil.parseExpiry}} dùng {{Instant.now()}} -> test pass (helper không chạy trong test), production sai. Luôn grep {{\\.now\\(\\)}} trong code domain.
- {{So sánh ZonedDateTime bằng equals sau qua database}}: PostgreSQL {{timestamptz}} lưu microsecond, {{ZonedDateTime}} có nanosecond -> {{equals}} false. Test dùng {{Clock.fixed}} nanosecond = 0, hoặc truncate trước khi so sánh.
- {{DST gap/overlap}}: promotion theo múi giờ {{Europe/Paris}}, startAt = {{2026-03-29T02:30+01:00}} — giờ này không tồn tại (đồng hồ nhảy từ 02:00 sang 03:00). JDK sẽ adjust thành {{03:30+02:00}}. Test phải cover case này: tạo promotion với startAt trong gap, verify {{isActive}} hành vi như mong đợi.
- {{Mutable clock dùng chung giữa test}}: test A advance clock, test B thấy clock đã bị advance -> flaky. Mỗi test tự tạo {{MutableClock}} mới hoặc reset trong {{@BeforeEach}}.
- {{Rate limiter: currentUsage() không phải hàm đọc thuần}}: nó cũng prune timestamp hết hạn như {{tryAcquire}}. Kết quả trả về vẫn đúng, nhưng khi test cần kiểm tra riêng việc dọn dẹp (hay dùng chung cho cả hai đường), nên tách {{cleanupExpired(now)}} private để chỉ một chỗ sửa state.

> Senior tip: hay đặt {{ArchUnit rule}} hoặc checkstyle custom cấm {{Instant.now()}}, {{LocalDateTime.now()}}, {{LocalDate.now()}}, {{System.currentTimeMillis()}} trong package domain/service. Chỉ cho phép trong configuration bean tạo {{Clock.systemUTC()}}. Khi review PR, grep {{\\.now\\(\\)}} là thấy ngay vi phạm. Một đội trưởng giỏi coi {{Clock}} injection là {{yêu cầu bắt buộc}} cho mọi code liên quan thời gian, không phải "nice to have".

### Ví dụ đời thực: flash sale 12h trưa theo múi giờ Paris, server chạy UTC
Một flash sale bắt đầu lúc 12:00 trưa theo múi giờ Paris ({{Europe/Paris}}, có DST). Server backend chạy UTC. Ban đầu code so sánh {{LocalDate.now()}} theo timezone JVM — trên staging (UTC) test xanh, lên production (Europe/Paris) lại đỏ vì lệch múi giờ: cùng một thời điểm, {{LocalDate.now()}} ở hai nơi cho hai ngày khác nhau quanh đêm. Sau khi đổi sang {{ZonedDateTime}} với {{ZoneId.of("Europe/Paris")}} và tiêm {{Clock}}, test được viết lại: {{Clock.fixed(startAt.minusMinutes(1))}} -> inactive; {{Clock.fixed(startAt)}} -> active; {{Clock.fixed(endAt)}} -> inactive (end exclusive). Cover cả DST gap: ngày 29/3/2026, 02:30 không tồn tại (đồng hồ nhảy từ 02:00 sang 03:00) — JDK tự adjust thành 03:30+02:00, test verify {{isActive}} tại 03:29 inactive và 03:31 active.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test logic nghiệp vụ theo thời gian thế nào?', tôi nói: gom mọi mốc thời gian vào một dependency duy nhất là {{Clock}} rồi tiêm vào service — production dùng {{Clock.systemUTC()}}, test dùng {{Clock.fixed}} hoặc {{Clock.offset}}. Với token JWT tôi kiểm tra cả ba điểm: trước hết hạn, đúng hết hạn, sau hết hạn; với sliding refresh tôi kiểm tra cả cửa sổ 7 ngày lẫn max age 30 ngày. Với khuyến mãi theo múi giờ, tôi dùng {{ZonedDateTime}} với {{ZoneId}} cố định chứ không dùng timezone JVM, và test cả ngày DST gap. Với scheduled job, tôi dùng {{MutableClock}} để advance thời gian trong vài mili giây thay vì {{Thread.sleep}}. Và tôi không bao giờ để các test dùng chung một clock mutable."

### Liên hệ phỏng vấn
Interviewer hỏi: "Hệ thống có flash sale 12h trưa ngày 29/3 theo múi giờ Paris (ngày cuối tuần châu Âu chuyển DST). Server chạy UTC. Bạn test logic {{isActive}} thế nào?"
Trả lời: "Dùng {{ZonedDateTime}} với {{ZoneId.of('Europe/Paris')}} cho startAt/endAt. Inject {{Clock}} vào service. Test: {{Clock.fixed(startAt.minusMinutes(1), UTC)}} -> inactive; {{Clock.fixed(startAt, UTC)}} -> active; {{Clock.fixed(endAt, UTC)}} -> inactive (end exclusive). Cover DST gap: tạo promotion startAt = 02:30 (không tồn tại), JDK adjust sang 03:30, test verify {{isActive}} tại 03:29 inactive, 03:31 active. Không dùng {{Thread.sleep}}, không phụ thuộc múi giờ JVM."`,
  exercises: [
    {
      title: 'TokenService, PromotionService, SlidingWindowRateLimiter với Clock',
      prompt: `Cho sẵn các interface/class khung. Hãy hoàn thiện ba service:

1. {{TokenService}}: quản lý access token (TTL 15 phút) và refresh token (TTL 30 ngày, sliding window 7 ngày).
   - {{isAccessTokenValid(issuedAt)}}: true nếu {{clock.instant()}} **trước** {{issuedAt + 15 phút}}.
   - {{isRefreshTokenValid(issuedAt, lastUsedAt)}}: true nếu **cả hai** điều kiện: chưa vượt max age ({{issuedAt + 30 ngày}}) VÀ chưa vượt sliding window ({{lastUsedAt + 7 ngày}}).
   - {{refreshTokenNewExpiry(issuedAt, lastUsedAt)}}: trả {{min(lastUsedAt + 7 ngày, issuedAt + 30 ngày)}}.

2. {{PromotionService}}: kiểm tra khuyến mãi active trong cửa sổ {{[startAt, endAt)}} theo múi giờ {{Asia/Ho_Chi_Minh}}.
   - {{isActive(promo)}}: true nếu {{now}} (theo business zone) **không trước** {{startAt}} VÀ **trước** {{endAt}}.
   - {{timeUntilStart(promo)}}: {{Duration}} từ {{now}} đến {{startAt}}; nếu đã qua {{startAt}} trả {{Duration.ZERO}}.

3. {{SlidingWindowRateLimiter}}: cho phép tối đa {{maxRequests}} trong cửa sổ {{window}}.
   - {{tryAcquire()}}: loại bỏ timestamp cũ hơn {{now - window}}; nếu size < maxRequests thì thêm {{now}} và trả true, ngược lại false.
   - {{currentUsage()}}: loại bỏ timestamp cũ, trả size hiện tại.

Test sẽ dùng {{Clock.fixed}}, {{Clock.offset}}, và {{MutableClock}} (đã cung cấp) để kiểm tra các mốc biến.`,
      starter: `import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

interface TokenRepository {
    int deleteExpiredBefore(Instant cutoff);
}

class MutableClock extends Clock {
    private final AtomicReference<Instant> instant;
    private final ZoneId zone;
    MutableClock(Instant start, ZoneId zone) { this.instant = new AtomicReference<>(start); this.zone = zone; }
    @Override public ZoneId getZone() { return zone; }
    @Override public Instant instant() { return instant.get(); }
    @Override public Clock withZone(ZoneId zone) { return new MutableClock(instant.get(), zone); }
    void advance(Duration d) { instant.updateAndGet(i -> i.plus(d)); }
}

record Promotion(ZonedDateTime startAt, ZonedDateTime endAt) {}

class TokenService {
    private final Clock clock;
    private final Duration accessTtl = Duration.ofMinutes(15);
    private final Duration refreshTtl = Duration.ofDays(30);
    private final Duration slidingWindow = Duration.ofDays(7);

    TokenService(Clock clock) { this.clock = clock; }

    boolean isAccessTokenValid(Instant issuedAt) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isRefreshTokenValid(Instant issuedAt, Instant lastUsedAt) {
        throw new UnsupportedOperationException("TODO");
    }

    Instant refreshTokenNewExpiry(Instant issuedAt, Instant lastUsedAt) {
        throw new UnsupportedOperationException("TODO");
    }
}

class PromotionService {
    private final Clock clock;
    private final ZoneId businessZone = ZoneId.of("Asia/Ho_Chi_Minh");

    PromotionService(Clock clock) { this.clock = clock; }

    boolean isActive(Promotion promo) {
        throw new UnsupportedOperationException("TODO");
    }

    Duration timeUntilStart(Promotion promo) {
        throw new UnsupportedOperationException("TODO");
    }
}

class SlidingWindowRateLimiter {
    private final Clock clock;
    private final int maxRequests;
    private final Duration window;
    private final Deque<Instant> requests = new ConcurrentLinkedDeque<>();

    SlidingWindowRateLimiter(Clock clock, int maxRequests, Duration window) {
        this.clock = clock;
        this.maxRequests = maxRequests;
        this.window = window;
    }

    boolean tryAcquire() {
        throw new UnsupportedOperationException("TODO");
    }

    int currentUsage() {
        throw new UnsupportedOperationException("TODO");
    }
}

class TokenCleanupJob {
    private final TokenRepository repo;
    private final Clock clock;
    TokenCleanupJob(TokenRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }

    int cleanup() {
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
    static void assertTrue(boolean cond, String msg) { if (!cond) throw new AssertionError(msg); }
    static void assertFalse(boolean cond, String msg) { if (cond) throw new AssertionError(msg); }

    static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    static final Instant BASE = Instant.parse("2026-03-01T00:00:00Z");
    static Clock fixed(String instant) { return Clock.fixed(Instant.parse(instant), ZoneOffset.UTC); }
    static Clock offset(Clock base, Duration d) { return Clock.offset(base, d); }

    public static void main(String[] args) {
        check("access token valid before 15min, invalid at and after 15min", () -> {
            TokenService svc = new TokenService(fixed("2026-03-01T00:14:00Z"));
            assertTrue(svc.isAccessTokenValid(BASE), "14 phut nen con valid");
            svc = new TokenService(fixed("2026-03-01T00:15:00Z"));
            assertFalse(svc.isAccessTokenValid(BASE), "dung 15 phut da het han");
            svc = new TokenService(fixed("2026-03-01T00:16:00Z"));
            assertFalse(svc.isAccessTokenValid(BASE), "sau 15 phut het han");
        });

        check("refresh token valid within max age and sliding window", () -> {
            Instant issued = BASE;
            Instant lastUsed = BASE.plus(Duration.ofDays(5));
            TokenService svc = new TokenService(offset(fixed(BASE.toString()), Duration.ofDays(12)));
            assertTrue(svc.isRefreshTokenValid(issued, lastUsed), "day 12: lastUsed+7=day12 (valid), issued+30=day30 (valid)");
            svc = new TokenService(offset(fixed(BASE.toString()), Duration.ofDays(13)));
            assertFalse(svc.isRefreshTokenValid(issued, lastUsed), "day 13: vuot sliding window (lastUsed+7=day12)");
            // max age test
            Instant issuedOld = BASE.minus(Duration.ofDays(31));
            Instant lastUsedRecent = BASE.plus(Duration.ofDays(1));
            svc = new TokenService(fixed(BASE.toString()));
            assertFalse(svc.isRefreshTokenValid(issuedOld, lastUsedRecent), "vuot max age 30 ngay");
        });

        check("refreshTokenNewExpiry returns min(sliding, maxAge)", () -> {
            TokenService svc = new TokenService(fixed(BASE.toString()));
            Instant issued = BASE;
            Instant lastUsed = BASE.plus(Duration.ofDays(5));
            Instant expiry = svc.refreshTokenNewExpiry(issued, lastUsed);
            eq(BASE.plus(Duration.ofDays(12)), expiry); // lastUsed+7 = day12, issued+30 = day30 -> min = day12
            // case sliding vuot max age
            Instant lastUsedLate = BASE.plus(Duration.ofDays(25));
            expiry = svc.refreshTokenNewExpiry(issued, lastUsedLate);
            eq(BASE.plus(Duration.ofDays(30)), expiry); // lastUsed+7 = day32 > day30 -> capped at max age
        });

        check("promotion active in [startAt, endAt) with business zone", () -> {
            ZonedDateTime start = ZonedDateTime.of(2026, 3, 15, 12, 0, 0, 0, VN); // 12h trua VN
            ZonedDateTime end = ZonedDateTime.of(2026, 3, 15, 14, 0, 0, 0, VN);   // 14h VN
            Promotion promo = new Promotion(start, end);
            // 11:59 VN = 04:59 UTC
            PromotionService svc = new PromotionService(fixed("2026-03-15T04:59:00Z"));
            assertFalse(svc.isActive(promo), "truoc startAt");
            eq(Duration.ofMinutes(1), svc.timeUntilStart(promo));
            // 12:00 VN = 05:00 UTC
            svc = new PromotionService(fixed("2026-03-15T05:00:00Z"));
            assertTrue(svc.isActive(promo), "dung startAt -> active");
            eq(Duration.ZERO, svc.timeUntilStart(promo));
            // 13:00 VN = 06:00 UTC
            svc = new PromotionService(fixed("2026-03-15T06:00:00Z"));
            assertTrue(svc.isActive(promo), "giua cua so");
            // 14:00 VN = 07:00 UTC -> endAt exclusive
            svc = new PromotionService(fixed("2026-03-15T07:00:00Z"));
            assertFalse(svc.isActive(promo), "dung endAt -> inactive");
            // 14:01 VN
            svc = new PromotionService(fixed("2026-03-15T07:01:00Z"));
            assertFalse(svc.isActive(promo), "sau endAt");
        });

        check("rate limiter with MutableClock refills after window passes", () -> {
            MutableClock clock = new MutableClock(BASE, ZoneOffset.UTC);
            SlidingWindowRateLimiter rl = new SlidingWindowRateLimiter(clock, 2, Duration.ofMinutes(1));
            assertTrue(rl.tryAcquire(), "first acquire");
            assertTrue(rl.tryAcquire(), "second acquire");
            assertFalse(rl.tryAcquire(), "third acquire should fail");
            eq(2, rl.currentUsage());
            clock.advance(Duration.ofMinutes(2)); // window da troi
            eq(0, rl.currentUsage());
            assertTrue(rl.tryAcquire(), "acquire after window passes");
            eq(1, rl.currentUsage());
        });

        check("token cleanup job deletes expired tokens when clock advances", () -> {
            MutableClock clock = new MutableClock(BASE, ZoneOffset.UTC);
            TokenRepository repo = new TokenRepository() {
                private final Map<String, Instant> tokens = new HashMap<>();
                { 
                    // t1, t2 expire at day 30 (BASE+30 days) → expired at day 31
                    // t3 expires at day 32 (BASE+32 days) → still valid at day 31
                    tokens.put("t1", BASE.plus(Duration.ofDays(30))); 
                    tokens.put("t2", BASE.plus(Duration.ofDays(30))); 
                    tokens.put("t3", BASE.plus(Duration.ofDays(32))); 
                }
                @Override public int deleteExpiredBefore(Instant cutoff) {
                    int before = tokens.size();
                    tokens.entrySet().removeIf(e -> e.getValue().isBefore(cutoff));
                    return before - tokens.size();
                }
            };
            TokenCleanupJob job = new TokenCleanupJob(repo, clock);
            eq(0, job.cleanup()); // day 0: chua token nao het han
            clock.advance(Duration.ofDays(31));
            eq(2, job.cleanup()); // day 31: 2 token het han bi xoa
            eq(1, repo.deleteExpiredBefore(Instant.MAX)); // token con lai van do
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

interface TokenRepository {
    int deleteExpiredBefore(Instant cutoff);
}

class MutableClock extends Clock {
    private final AtomicReference<Instant> instant;
    private final ZoneId zone;
    MutableClock(Instant start, ZoneId zone) { this.instant = new AtomicReference<>(start); this.zone = zone; }
    @Override public ZoneId getZone() { return zone; }
    @Override public Instant instant() { return instant.get(); }
    @Override public Clock withZone(ZoneId zone) { return new MutableClock(instant.get(), zone); }
    void advance(Duration d) { instant.updateAndGet(i -> i.plus(d)); }
}

record Promotion(ZonedDateTime startAt, ZonedDateTime endAt) {}

class TokenService {
    private final Clock clock;
    private final Duration accessTtl = Duration.ofMinutes(15);
    private final Duration refreshTtl = Duration.ofDays(30);
    private final Duration slidingWindow = Duration.ofDays(7);

    TokenService(Clock clock) { this.clock = clock; }

    boolean isAccessTokenValid(Instant issuedAt) {
        return clock.instant().isBefore(issuedAt.plus(accessTtl));
    }

    boolean isRefreshTokenValid(Instant issuedAt, Instant lastUsedAt) {
        Instant now = clock.instant();
        if (now.isAfter(issuedAt.plus(refreshTtl))) return false;
        if (now.isAfter(lastUsedAt.plus(slidingWindow))) return false;
        return true;
    }

    Instant refreshTokenNewExpiry(Instant issuedAt, Instant lastUsedAt) {
        Instant proposed = lastUsedAt.plus(slidingWindow);
        Instant maxExpiry = issuedAt.plus(refreshTtl);
        return proposed.isBefore(maxExpiry) ? proposed : maxExpiry;
    }
}

class PromotionService {
    private final Clock clock;
    private final ZoneId businessZone = ZoneId.of("Asia/Ho_Chi_Minh");

    PromotionService(Clock clock) { this.clock = clock; }

    boolean isActive(Promotion promo) {
        ZonedDateTime now = ZonedDateTime.ofInstant(clock.instant(), businessZone);
        return !now.isBefore(promo.startAt()) && now.isBefore(promo.endAt());
    }

    Duration timeUntilStart(Promotion promo) {
        ZonedDateTime now = ZonedDateTime.ofInstant(clock.instant(), businessZone);
        if (now.isAfter(promo.startAt()) || now.isEqual(promo.startAt())) return Duration.ZERO;
        return Duration.between(now, promo.startAt());
    }
}

class SlidingWindowRateLimiter {
    private final Clock clock;
    private final int maxRequests;
    private final Duration window;
    private final Deque<Instant> requests = new ConcurrentLinkedDeque<>();

    SlidingWindowRateLimiter(Clock clock, int maxRequests, Duration window) {
        this.clock = clock;
        this.maxRequests = maxRequests;
        this.window = window;
    }

    boolean tryAcquire() {
        Instant now = clock.instant();
        Instant cutoff = now.minus(window);
        requests.removeIf(ts -> ts.isBefore(cutoff));
        if (requests.size() < maxRequests) {
            requests.addLast(now);
            return true;
        }
        return false;
    }

    int currentUsage() {
        Instant cutoff = clock.instant().minus(window);
        requests.removeIf(ts -> ts.isBefore(cutoff));
        return requests.size();
    }
}

class TokenCleanupJob {
    private final TokenRepository repo;
    private final Clock clock;
    TokenCleanupJob(TokenRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }

    int cleanup() {
        return repo.deleteExpiredBefore(clock.instant());
    }
}`,
      hints: [
        'TokenService: {{isAccessTokenValid}} dùng {{clock.instant().isBefore(issuedAt.plus(accessTtl))}}. {{isRefreshTokenValid}} kiểm tra cả {{issuedAt.plus(refreshTtl)}} và {{lastUsedAt.plus(slidingWindow)}}. {{refreshTokenNewExpiry}} tính {{proposed = lastUsedAt.plus(slidingWindow)}}, {{maxExpiry = issuedAt.plus(refreshTtl)}}, trả {{proposed.isBefore(maxExpiry) ? proposed : maxExpiry}}.',
        'PromotionService: chuyển {{clock.instant()}} sang business zone bằng {{ZonedDateTime.ofInstant(instant, businessZone)}}. {{isActive}}: {{!now.isBefore(startAt) && now.isBefore(endAt)}} (endAt exclusive). {{timeUntilStart}}: nếu {{now.isAfter(startAt) || now.isEqual(startAt)}} trả {{Duration.ZERO}}, ngược lại {{Duration.between(now, startAt)}}.',
        'SlidingWindowRateLimiter: {{tryAcquire}} và {{currentUsage}} đều phải {{removeIf(ts -> ts.isBefore(now.minus(window)))}} trước khi kiểm tra/trả size. Dùng {{ConcurrentLinkedDeque}} cho thread-safe.',
        'TokenCleanupJob: chỉ cần gọi {{repo.deleteExpiredBefore(clock.instant())}}. Test dùng {{MutableClock}} advance thời gian.',
      ],
      explain: `Bài tập này áp dụng {{Clock injection}} vào ba bài toán thực tế mà dev Senior thường gặp:

**1. Token JWT với sliding refresh token**: Access token sống ngắn (stateless), refresh token sống dài nhưng có sliding window. Logic: refresh token hợp lệ nếu **chưa vượt max age (30 ngày)** VÀ **chưa vượt sliding window (7 ngày kể từ lần dùng cuối)**. Khi refresh, expiry mới = {{min(lastUsedAt + 7 ngày, issuedAt + 30 ngày)}}. Test cover: access token hết hạn đúng 15 phút, refresh token hết hạn do sliding window, hết hạn do max age, expiry mới bị cap ở max age.

**2. Flash sale/Promotion với múi giờ nghiệp vụ**: Server chạy UTC, nhưng promotion start/end theo múi giờ Việt Nam (có DST). Dùng {{ZonedDateTime.ofInstant(clock.instant(), businessZone)}} để so sánh. Cửa sổ {{[startAt, endAt)}} — endAt exclusive. Test cover: trước start, đúng start, giữa cửa sổ, đúng end (inactive), sau end. Quan trọng: {{timeUntilStart}} trả {{Duration.ZERO}} khi đã qua startAt.

**3. Sliding window rate limiter**: Lưu timestamp các request trong {{Deque}}. Mỗi lần {{tryAcquire}} hoặc {{currentUsage}}, dọn timestamp cũ hơn {{now - window}}. Test dùng {{MutableClock}} để advance thời gian và verify refill sau khi window trôi — **không cần {{Thread.sleep}}**.

**4. Scheduled cleanup job**: Job xóa token hết hạn chạy định kỳ. Test seed data, gọi cleanup tại day 0 (0 deleted), advance clock 31 ngày, gọi cleanup (2 deleted). Toàn bộ vòng đời job test được trong mili giây.

{{Lỗi hay gặp}}:
- Quên inject {{Clock}} vào helper/util class -> production đọc {{Instant.now()}} thật.
- So sánh {{ZonedDateTime}} bằng {{equals}} sau lưu DB: nanosecond mất do {{timestamptz}} chỉ lưu microsecond. Test dùng {{Clock.fixed}} nanosecond = 0, hoặc truncate.
- DST gap: promotion startAt rơi vào giờ không tồn tại (2h30 ngày chuyển DST). JDK adjust tự động. Test phải cover case này.
- Mutable clock shared giữa test -> flaky. Mỗi test tự tạo instance mới.
- {{currentUsage()}} cũng prune state như {{tryAcquire()}} (không phải hàm đọc thuần); nên tách {{cleanupExpired(now)}} private để chỉ một chỗ sửa deque.

{{Senior tip}}: trong codebase thật, hay cấm {{Instant.now()}}, {{LocalDate.now()}}, {{System.currentTimeMillis()}} trong domain code bằng ArchUnit hoặc checkstyle. Chỉ cho phép trong {{@Configuration}} bean tạo {{Clock.systemUTC()}}. Khi review PR, {{grep -r "\\.now()"}} là thấy ngay vi phạm.`,
    },
  ],
  check: [
    {
      q: 'Refresh token có sliding window 7 ngày và max age 30 ngày. IssuedAt = day 0, lastUsedAt = day 25. Hôm nay day 28. Token còn valid không?',
      options: ['Valid', 'Invalid vi vượt sliding window', 'Invalid vi vượt max age', 'Invalid vì cả hai'],
      answer: 0,
      explain: `Day 28: lastUsedAt + 7 = day 32 (chưa tới) -> chưa vượt sliding window. issuedAt + 30 = day 30 (chưa tới) -> chưa vượt max age. Cả hai điều kiện đều thỏa -> valid. (B) và (D) sai vì chúng cho rằng sliding window đã bị vượt, nhưng 32 > 28; (C) sai vì max age là 30 ngày tính từ issuedAt, còn 28 < 30.`,
    },
    {
      q: 'Promotion startAt = 12:00, endAt = 14:00 (múi giờ Việt Nam). {{isActive}} trả true cho thời điểm nào?',
      options: ['11:59', '12:00', '14:00', '14:01'],
      answer: 1,
      explain: `Cửa sổ [startAt, endAt): bao gồm startAt, không bao gồm endAt. 12:00 -> active. 11:59 -> chưa tới. 14:00 và 14:01 -> đã qua endAt.`,
    },
    {
      q: 'Rate limiter sliding window max 5 request/phút. Gửi 5 request lúc 00:00, lúc 00:30 gửi tiếp 1 request. Kết quả?',
      options: ['Cho phép (vẫn trong window)', 'Từ chối (vượt max)', 'Tuỳ implementation', 'Ném exception'],
      answer: 1,
      explain: `Window 1 phút, 5 request đầu lúc 00:00 vẫn trong window lúc 00:30 (chưa trôi 1 phút). Size = 5, max = 5 -> request thứ 6 bị từ chối. Chỉ khi clock advance >= 1 phút thì window trôi và refill.`,
    },
    {
      q: 'Tại sao test scheduled cleanup job nên dùng {{MutableClock}} thay vì {{Thread.sleep}}?',
      options: [
        'Vì {{Thread.sleep}} không chính xác',
        'Vì {{MutableClock}} cho phép advance thời gian ngay lập tức, test chạy trong mili giây thay vì chờ giờ',
        'Vì {{Thread.sleep}} bị deprecated',
        'Vì {{MutableClock}} là class chuẩn của JDK',
      ],
      answer: 1,
      explain: `MutableClock cho phép test advance thời gian (ví dụ 31 ngày) tức thì và kiểm tra hành vi job cleanup ngay lập tức. Thread.sleep làm test chậm, flaky dưới tải CI, và không điều khiển được mốc thời gian chính xác. MutableClock không phải class chuẩn JDK (tự viết kế thừa Clock).`,
    },
  ],
  related: ['testing-002', 'testing-008', 'testing-010'],
  tags: ['Clock', 'time testing', 'JWT', 'refresh token', 'sliding window', 'rate limiter', 'promotion', 'flash sale', 'scheduled job', 'DST', 'MutableClock'],
},
{
  id: 'lesson-testing-010',
  track: 'testing',
  order: 10,
  title: 'Clock trong test: kiểm soát thời gian để kiểm thử dịch vụ hết hạn token',
  level: 'mid',
  minutes: 25,
  goals: [
    'Hiểu vì sao gọi thời gian hệ thống trực tiếp ({{Instant.now()}}, {{System.currentTimeMillis()}}) khiến test phụ thuộc thời gian và không ổn định',
    'Dùng {{java.time.Clock}} (Clock — đồng hồ trừu tượng do JDK cung cấp, có thể thay thế trong test) để tiêm thời gian vào service và kiểm soát mốc hiện tại',
    'Viết test xác định (deterministic — kết quả giống nhau mỗi lần chạy) cho dịch vụ hết hạn token bằng {{Clock.fixed()}} và {{Clock.offset()}}',
  ],
  body: `**Tóm tắt:** Thời gian là một dependency ẩn: {{Instant.now()}} đọc đồng hồ thật nên test không kiểm soát được các biên (trước expiry, đúng expiry, sau expiry). Giải pháp là tiêm {{java.time.Clock}} vào service, dùng {{Clock.fixed()}} để đóng băng và {{Clock.offset()}} để dịch chuyển; nhờ vậy test được mọi mốc trong vài mili giây mà không cần ngủ.

### Vấn đề: code phụ thuộc thời gian thật khó kiểm thử
Khi kiểm tra "token đã hết hạn chưa", cách viết tự nhiên là so sánh thời điểm hết hạn với thời gian hiện tại:

~~~java
// Cách viết phụ thuộc thời gian hệ thống — khó test
boolean isExpired(Instant expiresAt) {
    return Instant.now().isAfter(expiresAt); // đọc đồng hồ thật của máy
}
~~~

**Vì sao khó test?** Bạn không điều khiển được {{Instant.now()}}. Muốn test trường hợp "token hết hạn sau 10 phút" bạn phải chờ thật 10 phút (không thể chấp nhận), hoặc dùng {{Thread.sleep}} (chậm, flaky — lúc chạy được lúc không do môi trường). Muốn test "đúng tại thời điểm hết hạn" thì gần như không thể canh chính xác.

Thuật ngữ: **flaky test** (test không ổn định) là test có lúc pass lúc fail dù code không đổi, thường do phụ thuộc thời gian thật, mạng, hay thứ tự thực thi.

### Giải pháp: tiêm Clock (dependency injection cho thời gian)
**Dependency injection** (tiêm phụ thuộc — đưa đối tượng cần dùng vào từ bên ngoài thay vì tự tạo bên trong) áp dụng được cả cho thời gian. JDK cung cấp {{java.time.Clock}} — một lớp trừu tượng đại diện cho "nguồn thời gian hiện tại".

- Trong production: dùng {{Clock.systemUTC()}} hoặc {{Clock.systemDefaultZone()}} để lấy thời gian thật.
- Trong test: dùng {{Clock.fixed(instant, zone)}} để "đóng băng" thời gian tại một mốc cố định, hoặc {{Clock.offset(base, duration)}} để dịch chuyển tương đối.

~~~java
import java.time.*;

class TokenService {
    private final Clock clock;
    private final Duration ttl; // TTL = Time To Live, thời gian sống của token

    TokenService(Clock clock, Duration ttl) {
        this.clock = clock;   // tiêm clock từ ngoài vào
        this.ttl = ttl;
    }

    // Cấp token: ghi lại thời điểm phát hành theo clock được tiêm
    Instant issueAt() {
        return clock.instant();
    }

    // Tính thời điểm hết hạn = thời điểm phát hành + TTL
    Instant expiresAt(Instant issuedAt) {
        return issuedAt.plus(ttl);
    }

    // Token hết hạn khi "bây giờ" >= thời điểm hết hạn
    boolean isExpired(Instant issuedAt) {
        Instant now = clock.instant();              // đọc thời gian từ clock đã tiêm
        return !now.isBefore(expiresAt(issuedAt));  // hết hạn nếu now >= expiresAt
    }
}
~~~

**Hoạt động thế nào:**
1. {{Clock.instant()}} trả về {{Instant}} (một mốc thời gian tuyệt đối trên trục thời gian UTC).
2. {{Clock.fixed(fixedInstant, ZoneOffset.UTC)}} luôn trả về cùng một {{fixedInstant}} dù gọi bao nhiêu lần — thời gian "đứng yên".
3. {{Clock.offset(baseClock, Duration.ofMinutes(10))}} trả về thời gian của {{baseClock}} cộng thêm 10 phút — giúp mô phỏng "10 phút sau" mà không cần chờ.

### Ví dụ cụ thể: test dịch vụ hết hạn token
~~~java
Instant base = Instant.parse("2026-01-01T10:00:00Z");
Clock atIssue = Clock.fixed(base, ZoneOffset.UTC);
TokenService svc = new TokenService(atIssue, Duration.ofMinutes(30));

Instant issued = svc.issueAt(); // luôn là 2026-01-01T10:00:00Z

// Tại thời điểm phát hành: chưa hết hạn
// -> svc.isExpired(issued) == false

// Đúng thời điểm hết hạn (30 phút sau): coi như hết hạn
Clock atExpiry = Clock.fixed(base.plus(Duration.ofMinutes(30)), ZoneOffset.UTC);
TokenService svcAtExpiry = new TokenService(atExpiry, Duration.ofMinutes(30));
// -> svcAtExpiry.isExpired(issued) == true

// Sau 1 giây so với hết hạn: chắc chắn hết hạn
Clock afterExpiry = Clock.offset(atExpiry, Duration.ofSeconds(1));
TokenService svcAfter = new TokenService(afterExpiry, Duration.ofMinutes(30));
// -> svcAfter.isExpired(issued) == true
~~~

**Vì sao xác định (deterministic)?** Mọi mốc thời gian đều do ta kiểm soát qua clock, không phụ thuộc đồng hồ máy hay tốc độ chạy test. Cùng input luôn cho cùng output.

### Biên (boundary) cần test
Với logic hết hạn, các biên quan trọng:

~~~flow
title: Ba mốc biên khi kiểm tra hết hạn bằng Clock
dir: TB
base[Phát hành tại mốc base] -> exp[Mốc hết hạn bằng base cộng TTL]
exp -> cmp{Now so với mốc hết hạn?}
cmp -> valid((Còn hiệu lực)): trước mốc
cmp -> expired((Hết hạn)): đúng mốc
cmp -> expired: sau mốc
~~~
Clock.fixed đặt now đúng tại từng mốc nên test được cả giây biên, thay vì phải chờ thật hoặc canh Thread.sleep không chính xác.

- **Trước hết hạn** (1 giây trước): token còn hợp lệ.
- **Đúng thời điểm hết hạn**: tùy quy ước nghiệp vụ; thường coi là hết hạn ({{now >= expiresAt}}). Phải thống nhất rõ.
- **Sau hết hạn** (1 giây sau): token hết hạn.

Nếu dùng {{isAfter}} thay vì {{!isBefore}} (tương đương {{>=}}), bạn sẽ cho phép token dùng được đúng tại giây hết hạn — khác biệt 1 giây nhưng có thể là lỗ hổng bảo mật.

### Lỗi hay gặp
- **Tạo {{Instant.now()}} bên trong method** thay vì dùng clock đã tiêm: test vẫn phụ thuộc thời gian thật.
- **Dùng {{new Date()}} / {{System.currentTimeMillis()}}** rải rác: khó thay thế. Nên gom vào một nguồn thời gian (clock) duy nhất.
- **Quên timezone khi dùng {{Clock.systemDefaultZone()}}**: test chạy trên máy UTC và máy UTC+7 cho kết quả khác nếu code so sánh {{LocalDateTime}}. Ưu tiên {{Instant}} và {{Clock.systemUTC()}} cho logic hết hạn.
- **So sánh lỏng lẻo**: dùng {{equals}} cho thời điểm hết hạn thay vì {{!isBefore}} khi nghiệp vụ cho phép biên.

> Senior tip: Mọi logic so sánh "bây giờ" với một mốc (hết hạn token, TTL cache, cửa sổ retry, rate limit) đều nên nhận {{Clock}} thay vì gọi {{Instant.now()}} trực tiếp. Đó là khoản đầu tư nhỏ giúp test nhanh, ổn định và kiểm soát được mọi biên thời gian.

### Ví dụ đời thực: mốc thời gian bị cắt lẻ sau khi lưu database
Một service lưu {{createdAt}} bằng {{LocalDateTime}} vào MySQL. Test dùng {{Clock.fixed}} nên luôn xanh. Trên production, cột {{DATETIME}} chỉ lưu tới giây, còn {{LocalDateTime}} trên JVM có nano giây: sau khi lưu rồi đọc lại, phần lẻ bị cắt nên so sánh {{equals}} giữa giá trị trước và sau khi đọc trả về {{false}}. Không test nào bắt được lỗi vì unit test không đọc database thật. Sau khi đổi sang {{Instant}}/{{OffsetDateTime}} với cột {{timestamptz}} và truncate micro giây trước khi so sánh, lỗi không tái hiện; so sánh cũng rẻ hơn vì chỉ còn xét tới mili giây.

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi 'làm sao test code phụ thuộc thời gian?', tôi nói: trước hết nhận ra {{Instant.now()}} là dependency ẩn — test không điều khiển được nó. Giải pháp là tiêm {{java.time.Clock}} vào service: production truyền {{Clock.systemUTC()}}, test truyền {{Clock.fixed()}} để đóng băng tại một mốc hoặc {{Clock.offset()}} để dịch tương đối. Với token expiry tôi test ba điểm: một giây trước expiry (còn hiệu lực), đúng expiry (hết hạn), một giây sau (hết hạn). Tôi dùng {{Instant}} cho mốc tuyệt đối vì nó không phụ thuộc timezone, và không bao giờ dùng {{Thread.sleep}} trong unit test vì nó làm suite chậm mà vẫn flaky khi CI tải cao. Trong Spring Boot 3, khai báo {{@Bean Clock clock()}} rồi tiêm vào service; trong test thay bằng clock cố định."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao test code phụ thuộc thời gian?", "Tại sao không dùng {{Thread.sleep}} trong unit test?", "Clock injection là gì?". Câu trả lời tốt: trích xuất thời gian thành dependency ({{Clock}}), tiêm {{Clock.fixed/offset}} trong test để kiểm soát mốc thời gian, bao phủ các biên (trước/đúng/sau hết hạn). Nêu thêm: trong Spring Boot 3 có thể khai báo {{@Bean Clock clock()}} và tiêm vào service; trong test thay bằng clock cố định.`,
  exercises: [
    {
      title: 'Viết TokenService kiểm tra hết hạn bằng Clock',
      prompt: `Hoàn thiện class {{TokenService}} dùng {{java.time.Clock}} để kiểm soát thời gian:
- Constructor nhận {{Clock clock}} và {{Duration ttl}} (TTL = thời gian sống của token).
- {{issueAt()}}: trả về thời điểm hiện tại theo {{clock}} (thời điểm phát hành token).
- {{expiresAt(Instant issuedAt)}}: trả về {{issuedAt + ttl}}.
- {{isExpired(Instant issuedAt)}}: trả về {{true}} nếu token đã hết hạn, tức thời điểm hiện tại {{>= expiresAt(issuedAt)}}. Dùng {{clock.instant()}} để lấy "bây giờ".
- {{secondsUntilExpiry(Instant issuedAt)}}: trả về số giây còn lại cho đến khi hết hạn. Nếu đã hết hạn (hoặc đúng thời điểm hết hạn) thì trả về {{0}}.

Gợi ý: {{Duration.between(now, exp).getSeconds()}} cho số giây chênh lệch; so sánh {{now.isBefore(expiresAt)}} để kiểm tra còn hạn.`,
      starter: `import java.time.*;

class TokenService {
    private final Clock clock;
    private final Duration ttl;

    TokenService(Clock clock, Duration ttl) {
        this.clock = clock;
        this.ttl = ttl;
    }

    Instant issueAt() {
        throw new UnsupportedOperationException("TODO");
    }

    Instant expiresAt(Instant issuedAt) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isExpired(Instant issuedAt) {
        throw new UnsupportedOperationException("TODO");
    }

    long secondsUntilExpiry(Instant issuedAt) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        Instant base = Instant.parse("2026-06-01T08:00:00Z");
        Clock fixed = Clock.fixed(base, ZoneOffset.UTC);
        TokenService svc = new TokenService(fixed, Duration.ofMinutes(15));

        Instant issued = svc.issueAt();
        check("issueAt returns clock instant", issued.equals(base));
        check("expiresAt is issuedAt plus ttl", svc.expiresAt(issued).equals(base.plus(Duration.ofMinutes(15))));

        // Tại thời điểm phát hành: chưa hết hạn
        check("not expired at issue time", !svc.isExpired(issued));
        check("secondsUntilExpiry at issue is 900", svc.secondsUntilExpiry(issued) == 900L);

        // 14 phút sau: vẫn còn hạn
        Clock at14 = Clock.offset(fixed, Duration.ofMinutes(14));
        TokenService svc14 = new TokenService(at14, Duration.ofMinutes(15));
        check("not expired 1 minute before", !svc14.isExpired(issued));
        check("60 seconds left 1 minute before", svc14.secondsUntilExpiry(issued) == 60L);

        // Đúng thời điểm hết hạn (15 phút): hết hạn
        Clock atExp = Clock.offset(fixed, Duration.ofMinutes(15));
        TokenService svcExp = new TokenService(atExp, Duration.ofMinutes(15));
        check("expired exactly at expiry", svcExp.isExpired(issued));
        check("0 seconds at expiry", svcExp.secondsUntilExpiry(issued) == 0L);

        // 1 giây sau hết hạn: hết hạn
        Clock after = Clock.offset(fixed, Duration.ofMinutes(15).plusSeconds(1));
        TokenService svcAfter = new TokenService(after, Duration.ofMinutes(15));
        check("expired after expiry", svcAfter.isExpired(issued));
        check("0 seconds after expiry", svcAfter.secondsUntilExpiry(issued) == 0L);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;

class TokenService {
    private final Clock clock;
    private final Duration ttl;

    TokenService(Clock clock, Duration ttl) {
        this.clock = clock;
        this.ttl = ttl;
    }

    Instant issueAt() {
        return clock.instant();
    }

    Instant expiresAt(Instant issuedAt) {
        return issuedAt.plus(ttl);
    }

    boolean isExpired(Instant issuedAt) {
        Instant now = clock.instant();
        // Hết hạn khi now >= expiresAt (tức không còn "trước" thời điểm hết hạn)
        return !now.isBefore(expiresAt(issuedAt));
    }

    long secondsUntilExpiry(Instant issuedAt) {
        Instant now = clock.instant();
        long seconds = Duration.between(now, expiresAt(issuedAt)).getSeconds();
        return seconds > 0 ? seconds : 0;
    }
}`,
      hints: [
        '{{issueAt()}} chỉ cần {{return clock.instant();}} — luôn đọc từ clock đã tiêm, không gọi {{Instant.now()}}.',
        'Để "đúng tại thời điểm hết hạn" cũng tính là hết hạn, dùng {{!now.isBefore(expiresAt(issuedAt))}} thay vì {{now.isAfter(...)}}.',
        '{{secondsUntilExpiry}}: tính {{Duration.between(now, expiresAt(issuedAt)).getSeconds()}} rồi trả về {{Math.max(0, seconds)}} hoặc dùng điều kiện if.',
      ],
      explain: `Lời giải đọc thời gian hiện tại duy nhất qua {{clock.instant()}} nên hoàn toàn kiểm soát được trong test.
- {{isExpired}} dùng {{!now.isBefore(expiresAt)}} để bao gồm cả biên "đúng bằng expiresAt" (coi là hết hạn) — đây là quy ước an toàn cho token.
- {{secondsUntilExpiry}} chặn giá trị âm về 0 khi đã quá hạn, tránh trả về số âm gây hiểu nhầm phía gọi.

Lỗi hay gặp: dùng {{now.isAfter(expiresAt)}} (bỏ sót biên bằng nhau), hoặc gọi {{Instant.now()}} trực tiếp trong method khiến test không còn xác định.`,
    },
  ],
  check: [
    {
      q: 'Vì sao gọi {{Instant.now()}} trực tiếp trong service làm unit test khó viết?',
      options: [
        'Vì {{Instant.now()}} chạy chậm hơn {{Clock.instant()}}',
        'Vì thời gian thật thay đổi liên tục nên không kiểm soát được mốc "bây giờ" trong test, dẫn đến test phụ thuộc thời gian và có thể không ổn định',
        'Vì {{Instant.now()}} không hoạt động trên Java 17',
        'Vì {{Instant}} không so sánh được với nhau',
      ],
      answer: 1,
      explain: `{{Instant.now()}} đọc đồng hồ hệ thống thật — mỗi lần gọi có thể trả giá trị khác. Test không thể "đóng băng" hay tua thời gian để kiểm tra biên hết hạn, nên phải dùng {{Thread.sleep}} (chậm, flaky) hoặc chấp nhận test yếu. Tiêm {{Clock}} cho phép thay bằng {{Clock.fixed/offset}} để kiểm soát hoàn toàn.`,
    },
    {
      q: 'Trong test, bạn muốn kiểm tra token "hết hạn đúng sau 30 phút" kể từ mốc phát hành cố định. Cách nào phù hợp nhất?',
      options: [
        'Dùng {{Thread.sleep(30 * 60 * 1000)}} rồi kiểm tra',
        'Dùng {{Clock.offset(Clock.fixed(issuedAt, ZoneOffset.UTC), Duration.ofMinutes(30))}} để mô phỏng thời điểm 30 phút sau',
        'Gọi {{Instant.now()}} và cộng 30 phút vào kết quả',
        'Không cần test trường hợp biên này',
      ],
      answer: 1,
      explain: `{{Clock.fixed}} cố định mốc phát hành, {{Clock.offset}} dịch thêm 30 phút — mô phỏng chính xác "30 phút sau" mà không chờ thật. Test chạy tức thì và xác định. {{Thread.sleep}} 30 phút là không khả thi; {{Instant.now()}} không kiểm soát được mốc; biên hết hạn là trường hợp quan trọng cần kiểm thử.`,
    },
    {
      q: 'Nếu nghiệp vụ quy định "token hết hạn khi thời gian hiện tại >= thời điểm hết hạn", biểu thức kiểm tra nào đúng?',
      options: [
        '{{now.isAfter(expiresAt)}}',
        '{{!now.isBefore(expiresAt)}}',
        '{{now.isBefore(expiresAt)}}',
        '{{now.equals(expiresAt)}}',
      ],
      answer: 1,
      explain: `{{!now.isBefore(expiresAt)}} tương đương {{now >= expiresAt}}: trả về true khi bằng nhau hoặc sau đó — đúng quy ước. {{now.isAfter(expiresAt)}} bỏ sót trường hợp bằng nhau (biên). {{now.isBefore}} là còn hạn. {{equals}} chỉ đúng tại đúng một khoảnh khắc, bỏ sót mọi thời điểm sau đó.`,
    },
  ],
  related: ['testing-001', 'testing-005'],
  tags: ['clock', 'time', 'token', 'testing', 'deterministic', 'java-time'],
},
{
  id: 'lesson-testing-011',
  track: 'testing',
  order: 11,
  title: 'Test double: stub, mock, fake và phát hiện N+1 bằng fake repository đếm truy vấn',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt stub, mock và fake: mục đích, cách dùng và khi nào chọn loại nào',
    'Hiểu N+1 query (vấn đề hiệu năng: 1 truy vấn lấy danh sách + N truy vấn phụ theo từng phần tử) và vì sao cần phát hiện sớm bằng test',
    'Viết fake repository đếm số lần gọi (call count) để test tự phát hiện hành vi N+1 trong service',
  ],
  body: `**Tóm tắt:** Ba loại test double — stub, mock, fake — khác nhau ở mục đích: stub cung cấp dữ liệu đầu vào cố định, mock kiểm tra tương tác (method nào được gọi, bao nhiêu lần, tham số gì), còn fake là cài đặt đơn giản nhưng chạy đúng logic (lưu trong {{HashMap}}) và có thể gắn thêm bộ đếm để quan sát. Bài này giúp bạn chọn đúng loại, rồi dùng fake repository đếm truy vấn để tự phát hiện N+1 — 1 truy vấn lấy danh sách cộng N truy vấn phụ theo từng phần tử.

### Test double là gì?
**Test double** (đối tượng thay thế trong kiểm thử — thuật ngữ mượn từ "stunt double", diễn viên đóng thế) là một đối tượng giả lập thay cho phụ thuộc thật (database, API, hàng đợi...) để cô lập đơn vị cần test. Có nhiều loại, mỗi loại phục vụ mục đích khác nhau:

| Loại | Mục đích | Đặc điểm |
|---|---|---|
| **Stub** (giả lập trả về cố định) | Cung cấp dữ liệu đầu vào cố định cho test | Chỉ trả về giá trị cấu hình sẵn, không kiểm tra cách được gọi |
| **Mock** (đối tượng giả lập có kỳ vọng) | Kiểm tra **tương tác**: method nào được gọi, bao nhiêu lần, với tham số gì | Thường dùng thư viện (Mockito); test fail nếu tương tác không đúng kỳ vọng |
| **Fake** (cài đặt giả hoạt động được) | Cài đặt đơn giản nhưng **hoạt động đúng logic** (ví dụ lưu trong {{HashMap}} thay vì DB) | Không dùng hạ tầng thật, nhưng có hành vi gần thật; có thể thêm khả năng quan sát (đếm lần gọi) |

**Khi nào chọn gì?**
- Cần dữ liệu đầu vào đơn giản, không quan tâm tương tác: **stub**.
- Cần xác minh "service đã gọi gửi email đúng 1 lần": **mock** (verify interaction).
- Cần logic lưu/truy xuất hoạt động được để test luồng nghiệp vụ, hoặc muốn quan sát hành vi (như số lần truy vấn): **fake**. Fake thường bền hơn mock vì không gắn chặt vào chi tiết lời gọi.

### Vấn đề N+1 query
**N+1 query** (truy vấn N+1) là một anti-pattern hiệu năng phổ biến khi làm việc với cơ sở dữ liệu (database — nơi lưu trữ dữ liệu):

1. **1 truy vấn** lấy danh sách N phần tử (ví dụ: danh sách đơn hàng).
2. **N truy vấn** tiếp theo, mỗi truy vấn lấy dữ liệu liên quan cho từng phần tử (ví dụ: lấy tên khách hàng cho từng đơn).

Tổng cộng N+1 truy vấn thay vì 1-2 truy vấn (dùng join hoặc batch fetch). Với 100 đơn hàng là 101 truy vấn; với 10.000 đơn là 10.001 — độ trễ tăng tuyến tính, dễ gây nghẽn trên production.

~~~flow
title: N+1 query: 101 truy vấn so với 2 truy vấn
dir: TB
svc[Service tạo báo cáo đơn hàng] -> ids[Lấy danh sách N đơn hàng]
ids -> dec{Cách lấy tên khách hàng?}
dec -> naive[N truy vấn: mỗi đơn 1 truy vấn]: vòng lặp
dec -> batch[1 truy vấn batch cho cả danh sách]: batch
naive -> tot1[Tổng với N = 100: 101 truy vấn]
batch -> tot2[Tổng với N = 100: 2 truy vấn]
tot1 -> slow((Chậm tuyến tính, dễ timeout))
tot2 -> fast((Nhanh, chỉ 2 truy vấn))
~~~
Cách naive vẫn cho kết quả đúng nhưng số truy vấn phình theo N; batch giữ tổng ở mức 2.

Ví dụ code gây N+1 (mô phỏng bằng Java thuần):

~~~java
// Interface repository (lớp truy cập dữ liệu)
interface OrderRepository {
    List<String> findAllOrderIds();           // 1 truy vấn: lấy danh sách id
    String findCustomerNameByOrderId(String orderId); // 1 truy vấn mỗi lần gọi
    Map<String, String> findCustomerNamesByOrderIds(List<String> ids); // batch: 1 truy vấn
}

class OrderReportService {
    private final OrderRepository repo;
    OrderReportService(OrderRepository repo) { this.repo = repo; }

    // CÁCH XẤU: gọi findCustomerNameByOrderId trong vòng lặp -> N+1
    List<String> buildReportNaive() {
        List<String> ids = repo.findAllOrderIds();        // 1 lần
        List<String> lines = new ArrayList<>();
        for (String id : ids) {
            String name = repo.findCustomerNameByOrderId(id); // N lần
            lines.add(id + ":" + name);
        }
        return lines;
    }

    // CÁCH TỐT: lấy tất cả tên khách hàng trong 1 lần (batch)
    List<String> buildReportBatch() {
        List<String> ids = repo.findAllOrderIds();        // 1 lần
        Map<String, String> names = repo.findCustomerNamesByOrderIds(ids); // 1 lần
        List<String> lines = new ArrayList<>();
        for (String id : ids) {
            lines.add(id + ":" + names.get(id));
        }
        return lines;
    }
}
~~~

### Phát hiện N+1 bằng fake repository đếm số lần gọi
Thay vì kết nối DB thật, ta viết một **fake repository** cài đặt interface bằng bộ nhớ ({{Map}}, {{List}}) và **đếm số lần mỗi method được gọi**. Test sẽ assert rằng tổng số lần truy vấn không vượt quá ngưỡng hợp lý (ví dụ <= 2 cho batch), từ đó phát hiện hồi quy N+1.

~~~java
class CountingFakeOrderRepository implements OrderRepository {
    private final List<String> orderIds;
    private final Map<String, String> orderToCustomer;
    int findAllCalls = 0;
    int findByIdCalls = 0;
    int findBatchCalls = 0;

    CountingFakeOrderRepository(List<String> orderIds, Map<String, String> orderToCustomer) {
        this.orderIds = new ArrayList<>(orderIds);
        this.orderToCustomer = new HashMap<>(orderToCustomer);
    }

    public List<String> findAllOrderIds() {
        findAllCalls++; // đếm mỗi lần được gọi
        return new ArrayList<>(orderIds);
    }

    public String findCustomerNameByOrderId(String orderId) {
        findByIdCalls++; // nếu gọi trong vòng lặp, số này sẽ = N
        return orderToCustomer.get(orderId);
    }

    public Map<String, String> findCustomerNamesByOrderIds(List<String> ids) {
        findBatchCalls++;
        Map<String, String> res = new HashMap<>();
        for (String id : ids) res.put(id, orderToCustomer.get(id));
        return res;
    }

    int totalCalls() { return findAllCalls + findByIdCalls + findBatchCalls; }
}
~~~

**Vì sao fake chứ không phải mock?** Fake có logic thật (trả đúng dữ liệu từ bộ nhớ) nên service chạy được end-to-end trong unit test; đồng thời ta gắn thêm bộ đếm để quan sát. Mock (ví dụ Mockito {{verify(repo, times(1))}}) cũng đếm được nhưng thường gắn chặt vào chi tiết lời gọi; fake linh hoạt hơn khi muốn kiểm tra "tổng số truy vấn" bất kể phân bổ.

### Ví dụ minh họa số liệu
- 5 đơn hàng, cách naive: {{findAllCalls=1}}, {{findByIdCalls=5}} -> tổng 6 truy vấn.
- 5 đơn hàng, cách batch: {{findAllCalls=1}}, {{findBatchCalls=1}} -> tổng 2 truy vấn.
- 500 đơn hàng, naive thành 501 truy vấn; batch vẫn 2. Chênh lệch này chính là lý do N+1 nguy hiểm khi dữ liệu tăng.

### Lỗi hay gặp
- **Chỉ test kết quả đúng, không test số lần truy vấn**: code naive vẫn trả đúng dữ liệu nhưng chậm; nếu không assert call count, N+1 lọt qua test.
- **Dùng mock verify từng method cứng nhắc**: refactor hợp lệ (gộp lời gọi) làm test gãy dù hành vi đúng. Đếm tổng/truy vấn theo "ngân sách" (budget) linh hoạt hơn.
- **Fake không phản ánh ràng buộc thật**: fake in-memory không có latency, lock, hay lỗi mạng — vẫn cần integration test với DB thật (Testcontainers) cho các kịch bản đó.
- **Nhầm stub với fake**: stub chỉ trả giá trị cố định cho một lời gọi cụ thể; fake có trạng thái và logic, phục vụ nhiều tương tác.

> Senior tip: Hãy đặt "query budget" trong test cho các service đọc danh sách: assert số lần gọi repository không vượt ngưỡng (ví dụ {{totalCalls <= 2}}). Khi ai đó vô tình đưa lại vòng lặp gọi DB, test sẽ fail ngay trên CI trước khi lên production.

### Ví dụ đời thực: report service timeout vì N+1
Một service tạo báo cáo: lấy danh sách 5.000 đơn hàng rồi với mỗi đơn lại lấy tên khách hàng. Code naive chạy 1 truy vấn + 5.000 truy vấn = 5.001 query, mất khoảng 3 giây và thường timeout trên production vào giờ cao điểm. Team thêm fake repository đếm call rồi assert {{totalCalls <= 2}}; test đỏ ngay ở lần chạy đầu. Sau khi refactor sang batch fetch: 1 + 1 = 2 query, thời gian xuống còn khoảng 50 mili giây. Từ đó mỗi lần ai đó vô tình đưa lại vòng lặp gọi DB, test fail ngay trên CI.

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi 'stub, mock, fake khác nhau thế nào?', tôi nói: stub là người trả lời câu hỏi — chỉ cung cấp giá trị định trước cho một lời gọi cụ thể, không kiểm tra cách được gọi. Mock là người kiểm tra hành vi — đặt kỳ vọng method nào được gọi, bao nhiêu lần, với tham số gì. Fake là cài đặt đơn giản nhưng chạy đúng logic — ví dụ repository lưu trong {{HashMap}}, giữ đúng ngữ nghĩa upsert và tìm kiếm; fake bền hơn mock vì không gắn chặt vào chi tiết lời gọi. Với N+1: 1 truy vấn lấy danh sách N phần tử, rồi N truy vấn phụ cho từng phần tử — 100 đơn là 101 query. Tôi phát hiện bằng fake repository đếm call với ngân sách {{totalCalls <= 2}}, và khắc phục bằng batch fetch hoặc {{@EntityGraph}}."

### Liên hệ phỏng vấn
Câu hỏi hay gặp: "Stub, mock, fake khác nhau thế nào?", "N+1 query là gì, phát hiện và xử lý ra sao?". Trả lời tốt: nêu rõ định nghĩa từng loại test double và mục đích; giải thích N+1 (1 + N truy vấn do lặp), cách phát hiện (log SQL, metric, hoặc fake đếm call trong test), cách khắc phục (batch fetch/join fetch/{{@EntityGraph}} trong JPA, hoặc API batch). Nêu ví dụ đo được: "với 100 bản ghi, naive 101 query, batch 2 query".`,
  exercises: [
    {
      title: 'Fake repository đếm truy vấn để phát hiện N+1',
      prompt: `Cho interface {{OrderRepository}} và class {{OrderReportService}} với hai cách xây báo cáo:
- {{buildReportNaive()}}: lấy danh sách id rồi gọi {{findCustomerNameByOrderId}} cho từng id (gây N+1).
- {{buildReportBatch()}}: lấy danh sách id rồi gọi {{findCustomerNamesByOrderIds}} một lần (tốt).

Hãy hoàn thiện {{CountingFakeOrderRepository}} (fake lưu dữ liệu trong bộ nhớ và đếm số lần gọi) và hoàn thiện {{buildReportBatch()}} trong service:
- {{findAllOrderIds()}}: tăng {{findAllCalls}}, trả về bản sao danh sách id.
- {{findCustomerNameByOrderId(orderId)}}: tăng {{findByIdCalls}}, trả về tên khách hàng theo id (hoặc {{null}} nếu không có).
- {{findCustomerNamesByOrderIds(ids)}}: tăng {{findBatchCalls}}, trả về {{Map<orderId, customerName>}} cho các id được yêu cầu.
- {{totalCalls()}}: tổng {{findAllCalls + findByIdCalls + findBatchCalls}}.

{{buildReportBatch()}} phải trả về danh sách chuỗi dạng {{orderId + ":" + customerName}} theo đúng thứ tự id, và chỉ dùng {{findAllOrderIds}} + {{findCustomerNamesByOrderIds}} (không gọi {{findCustomerNameByOrderId}}).`,
      starter: `import java.util.*;

interface OrderRepository {
    List<String> findAllOrderIds();
    String findCustomerNameByOrderId(String orderId);
    Map<String, String> findCustomerNamesByOrderIds(List<String> ids);
}

class CountingFakeOrderRepository implements OrderRepository {
    private final List<String> orderIds;
    private final Map<String, String> orderToCustomer;
    int findAllCalls = 0;
    int findByIdCalls = 0;
    int findBatchCalls = 0;

    CountingFakeOrderRepository(List<String> orderIds, Map<String, String> orderToCustomer) {
        this.orderIds = new ArrayList<>(orderIds);
        this.orderToCustomer = new HashMap<>(orderToCustomer);
    }

    public List<String> findAllOrderIds() {
        throw new UnsupportedOperationException("TODO");
    }

    public String findCustomerNameByOrderId(String orderId) {
        throw new UnsupportedOperationException("TODO");
    }

    public Map<String, String> findCustomerNamesByOrderIds(List<String> ids) {
        throw new UnsupportedOperationException("TODO");
    }

    int totalCalls() {
        throw new UnsupportedOperationException("TODO");
    }
}

class OrderReportService {
    private final OrderRepository repo;
    OrderReportService(OrderRepository repo) { this.repo = repo; }

    // Cách naive (gây N+1) - đã cho sẵn để so sánh
    List<String> buildReportNaive() {
        List<String> ids = repo.findAllOrderIds();
        List<String> lines = new ArrayList<>();
        for (String id : ids) {
            String name = repo.findCustomerNameByOrderId(id);
            lines.add(id + ":" + name);
        }
        return lines;
    }

    // Cách batch (tốt) - cần hoàn thiện
    List<String> buildReportBatch() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    static CountingFakeOrderRepository sampleRepo() {
        List<String> ids = Arrays.asList("O1", "O2", "O3", "O4", "O5");
        Map<String, String> m = new HashMap<>();
        m.put("O1", "An"); m.put("O2", "Binh"); m.put("O3", "Chi");
        m.put("O4", "Dung"); m.put("O5", "Em");
        return new CountingFakeOrderRepository(ids, m);
    }
    public static void main(String[] args) {
        // Fake trả dữ liệu đúng và đếm
        CountingFakeOrderRepository repo = sampleRepo();
        List<String> ids = repo.findAllOrderIds();
        check("findAll returns ids", ids.size() == 5 && ids.get(0).equals("O1"));
        check("findAllCalls counted", repo.findAllCalls == 1);
        String name = repo.findCustomerNameByOrderId("O3");
        check("findById returns name", "Chi".equals(name));
        check("findByIdCalls counted", repo.findByIdCalls == 1);
        Map<String, String> batch = repo.findCustomerNamesByOrderIds(Arrays.asList("O1", "O5"));
        check("batch returns map", "An".equals(batch.get("O1")) && "Em".equals(batch.get("O5")));
        check("findBatchCalls counted", repo.findBatchCalls == 1);
        check("totalCalls correct", repo.totalCalls() == 3);

        // Naive gây N+1: 1 + N truy vấn
        CountingFakeOrderRepository naiveRepo = sampleRepo();
        OrderReportService naiveSvc = new OrderReportService(naiveRepo);
        List<String> naiveReport = naiveSvc.buildReportNaive();
        check("naive report correct", naiveReport.size() == 5 && naiveReport.get(2).equals("O3:Chi"));
        check("naive causes N+1 calls", naiveRepo.findAllCalls == 1 && naiveRepo.findByIdCalls == 5 && naiveRepo.totalCalls() == 6);

        // Batch tốt: chỉ 2 truy vấn
        CountingFakeOrderRepository batchRepo = sampleRepo();
        OrderReportService batchSvc = new OrderReportService(batchRepo);
        List<String> batchReport = batchSvc.buildReportBatch();
        check("batch report correct", batchReport.size() == 5 && batchReport.get(0).equals("O1:An") && batchReport.get(4).equals("O5:Em"));
        check("batch avoids N+1 total", batchRepo.totalCalls() == 2);
        check("batch uses batch call not per-id", batchRepo.findByIdCalls == 0 && batchRepo.findBatchCalls == 1 && batchRepo.findAllCalls == 1);

        // Trường hợp rỗng
        CountingFakeOrderRepository emptyRepo = new CountingFakeOrderRepository(Collections.emptyList(), Collections.emptyMap());
        OrderReportService emptySvc = new OrderReportService(emptyRepo);
        List<String> emptyReport = emptySvc.buildReportBatch();
        check("empty batch report", emptyReport.isEmpty());
        check("empty still bounded calls", emptyRepo.totalCalls() <= 2);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

interface OrderRepository {
    List<String> findAllOrderIds();
    String findCustomerNameByOrderId(String orderId);
    Map<String, String> findCustomerNamesByOrderIds(List<String> ids);
}

class CountingFakeOrderRepository implements OrderRepository {
    private final List<String> orderIds;
    private final Map<String, String> orderToCustomer;
    int findAllCalls = 0;
    int findByIdCalls = 0;
    int findBatchCalls = 0;

    CountingFakeOrderRepository(List<String> orderIds, Map<String, String> orderToCustomer) {
        this.orderIds = new ArrayList<>(orderIds);
        this.orderToCustomer = new HashMap<>(orderToCustomer);
    }

    public List<String> findAllOrderIds() {
        findAllCalls++;
        return new ArrayList<>(orderIds);
    }

    public String findCustomerNameByOrderId(String orderId) {
        findByIdCalls++;
        return orderToCustomer.get(orderId);
    }

    public Map<String, String> findCustomerNamesByOrderIds(List<String> ids) {
        findBatchCalls++;
        Map<String, String> res = new HashMap<>();
        for (String id : ids) {
            res.put(id, orderToCustomer.get(id));
        }
        return res;
    }

    int totalCalls() {
        return findAllCalls + findByIdCalls + findBatchCalls;
    }
}

class OrderReportService {
    private final OrderRepository repo;
    OrderReportService(OrderRepository repo) { this.repo = repo; }

    List<String> buildReportNaive() {
        List<String> ids = repo.findAllOrderIds();
        List<String> lines = new ArrayList<>();
        for (String id : ids) {
            String name = repo.findCustomerNameByOrderId(id);
            lines.add(id + ":" + name);
        }
        return lines;
    }

    List<String> buildReportBatch() {
        List<String> ids = repo.findAllOrderIds();
        Map<String, String> names = repo.findCustomerNamesByOrderIds(ids);
        List<String> lines = new ArrayList<>();
        for (String id : ids) {
            lines.add(id + ":" + names.get(id));
        }
        return lines;
    }
}`,
      hints: [
        'Trong mỗi method của fake, tăng biến đếm tương ứng ({{findAllCalls++}}...) trước khi trả dữ liệu. Trả về bản sao ({{new ArrayList<>(orderIds)}}) để tránh người gọi sửa dữ liệu nội bộ.',
        '{{findCustomerNamesByOrderIds}}: duyệt qua {{ids}} và lấy tên từ {{orderToCustomer}} cho từng id, đưa vào {{Map}} kết quả.',
        '{{buildReportBatch}}: gọi {{findAllOrderIds()}} một lần, rồi {{findCustomerNamesByOrderIds(ids)}} một lần, sau đó ghép chuỗi theo thứ tự {{ids}}. Không gọi {{findCustomerNameByOrderId}} trong vòng lặp.',
      ],
      explain: `Fake repository vừa cung cấp dữ liệu đúng (để service tạo báo cáo chính xác) vừa quan sát hành vi (đếm truy vấn).
- Cách naive: 1 (lấy ids) + N (lấy từng tên) = N+1 truy vấn — đúng kết quả nhưng kém hiệu năng.
- Cách batch: 1 (lấy ids) + 1 (lấy map tên) = 2 truy vấn — cùng kết quả, số truy vấn không tăng theo N.

Test assert {{findByIdCalls == 0}} và {{totalCalls == 2}} đóng vai trò "query budget", giúp phát hiện sớm hồi quy N+1. Lỗi hay gặp: quên tăng biến đếm, trả về collection nội bộ thay vì bản sao, hoặc trong batch vẫn gọi nhầm {{findCustomerNameByOrderId}}.`,
    },
  ],
  check: [
    {
      q: 'Điểm khác biệt chính giữa **fake** và **mock** trong kiểm thử?',
      options: [
        'Fake chỉ dùng cho unit test, mock chỉ dùng cho integration test',
        'Fake là cài đặt đơn giản nhưng hoạt động đúng logic (có thể quan sát được trạng thái), còn mock tập trung kiểm tra tương tác (method được gọi ra sao) theo kỳ vọng',
        'Fake luôn kết nối database thật, mock thì không',
        'Không có khác biệt, hai tên gọi cùng một thứ',
      ],
      answer: 1,
      explain: `Fake có hành vi hoạt động (ví dụ in-memory repository lưu/đọc được) nên test dựa trên kết quả và trạng thái; mock đặt kỳ vọng về lời gọi (verify interaction). Fake thường ít gãy khi refactor chi tiết nội bộ, trong khi mock gắn chặt hơn với cách service tương tác với phụ thuộc. (A) sai vì cả fake và mock đều dùng được ở unit test, không có luật nào chia đôi theo cặp test. (C) sai vì fake không kết nối database thật — đó là Testcontainers. (D) sai vì hai tên gọi khác nhau ở mục đích, không phải đồng nghĩa.`,
    },
    {
      q: 'N+1 query xảy ra khi nào?',
      options: [
        'Khi thực hiện 1 truy vấn duy nhất trả về N bản ghi',
        'Khi thực hiện 1 truy vấn lấy danh sách N phần tử rồi thực hiện thêm N truy vấn để lấy dữ liệu liên quan cho từng phần tử',
        'Khi database có N+1 bảng',
        'Khi có N+1 người dùng truy cập cùng lúc',
      ],
      answer: 1,
      explain: `N+1 nghĩa là 1 truy vấn ban đầu cộng N truy vấn phụ (thường trong vòng lặp). Ví dụ: lấy 100 đơn hàng (1) rồi với mỗi đơn lấy khách hàng (100) = 101 truy vấn. Cách khắc phục: dùng batch fetch/join để lấy dữ liệu liên quan trong 1-2 truy vấn. (A) chỉ là một truy vấn trả N bản ghi — không có vòng lặp gọi DB nên không phải N+1. (C) số bảng trong schema không liên quan gì tới số truy vấn. (D) N là số phần tử của danh sách, không phải số người dùng đồng thời.`,
    },
    {
      q: 'Vì sao nên assert số lần gọi repository (query budget) trong test khi đọc danh sách?',
      options: [
        'Vì số lần gọi càng nhiều thì code càng đúng',
        'Vì giúp phát hiện sớm hồi quy N+1: nếu ai đó đổi sang lặp gọi từng phần tử, test sẽ fail do vượt ngân sách truy vấn',
        'Vì framework bắt buộc phải đếm số lần gọi',
        'Vì stub không thể trả về dữ liệu đúng nếu không đếm',
      ],
      answer: 1,
      explain: `Test chỉ kiểm tra kết quả có thể pass dù code thực hiện N+1 truy vấn (kết quả vẫn đúng nhưng chậm). Đặt ngưỡng {{totalCalls <= 2}} biến yêu cầu hiệu năng thành điều kiện kiểm thử tự động, ngăn hồi quy khi refactor hoặc thêm tính năng.`,
    },
  ],
  related: ['testing-002', 'testing-003', 'testing-009'],
  tags: ['test-double', 'stub', 'mock', 'fake', 'n+1', 'repository', 'performance'],
},
{
  id: 'lesson-testing-012',
  track: 'testing',
  order: 12,
  title: 'Test tích hợp đúng cách cho Spring Boot 3: test pyramid, slice test, Testcontainers và dọn dữ liệu',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích test pyramid (tháp kiểm thử) và chọn đúng tầng test cho từng loại logic',
    'Phân biệt @SpringBootTest với @WebMvcTest/@DataJpaTest và biết vì sao slice test nhanh hơn',
    'Dùng Testcontainers với @ServiceConnection để test trên PostgreSQL thật, và dọn dữ liệu giữa các test để diệt flaky',
  ],
  body: `**Tóm tắt:** Test pyramid (tháp kiểm thử) nói rằng càng lên cao càng ít test: rất nhiều unit test nhanh ở đáy, vừa phải slice/integration test ở giữa, rất ít end-to-end test ở đỉnh. Mỗi annotation của Spring Boot nạp một phần context khác nhau — {{@WebMvcTest}} chỉ nạp tầng web, {{@DataJpaTest}} chỉ nạp JPA, {{@SpringBootTest}} nạp tất cả — nên chọn đúng slice giúp test nhanh gấp nhiều lần. Với database thật, Testcontainers cộng {{@ServiceConnection}} cho bạn PostgreSQL trong container; dữ liệu phải được dọn sau mỗi test (transaction rollback, {{@Sql}} hoặc truncate), nếu không test sẽ flaky.

### Vì sao phải chọn đúng tầng test
Một hệ thống có nhiều tầng: controller (nhận HTTP), service (logic nghiệp vụ), repository (truy vấn SQL), database thật. Nếu test nào cũng dựng cả hệ thống (mở Spring context, kết nối database, gọi HTTP), test sẽ chạy rất chậm và dễ vỡ. **Test pyramid** (tháp kiểm thử — hình tháp chia theo số lượng và tốc độ) trả lời câu hỏi "nên viết bao nhiêu test ở mỗi tầng".

| Tầng | Tên tiếng Anh | Đặc điểm | Số lượng | Tốc độ |
|---|---|---|---|---|
| Đáy | Unit test | Một class, không Spring, không DB | Rất nhiều | Vài mili giây |
| Giữa | Slice / integration test | Một lát mỏng của app (chỉ web, chỉ JPA) | Vừa phải | Vài trăm mili giây |
| Đỉnh | End-to-end test | Chạy toàn bộ app qua HTTP thật | Rất ít | Vài giây |

Nguyên tắc: **càng lên cao càng ít test**. Logic nghiệp vụ thuần (tính phí, tính thuế, kiểm tra điều kiện) nên nằm ở đáy — viết unit test rẻ và nhanh. Chỉ những thứ **chỉ sai khi có hạ tầng thật** (SQL, transaction, JSON binding, security filter) mới cần slice hoặc e2e test. Một sai lầm phổ biến là viết 500 test e2e chậm chạp thay vì 5000 unit test nhanh: CI thành 40 phút và ai cũng ngại chạy.

~~~flow
title: Chọn tầng test theo câu hỏi cần trả lời
dir: TB
ask{Chỉ kiểm tra logic thuần?} -> unit[Unit test ở đáy: rất nhiều, rất nhanh]: có
ask -> q2{Cần phối hợp cả app thật?}: không
q2 -> slice[Slice test ở giữa: vài trăm ms]: không
q2 -> e2e[E2E ở đỉnh: rất ít, vài giây]: có
~~~
Đáy tháp đặt phần lớn test; chỉ tốn kém ở tầng cao cho thứ thật sự cần hạ tầng.

### Ba annotation cần phân biệt
Spring Boot 3 cung cấp các "slice test" — mỗi annotation chỉ nạp một phần context:

| Annotation | Nạp gì | KHÔNG nạp gì | Dùng khi |
|---|---|---|---|
| {{@SpringBootTest}} | Toàn bộ application context: mọi bean, mọi auto-config | (không, đây là full context) | Cần cả chuỗi controller→service→repository→DB |
| {{@WebMvcTest}} | Controller, filter, exception handler, Jackson | Service, repository, JPA, DB | Test HTTP: status, JSON, validation, security |
| {{@DataJpaTest}} | Repository Spring Data, EntityManager, datasource | Controller, service, web | Test truy vấn SQL, JPQL, mapping |

**Cơ chế bên trong:** {{@WebMvcTest}} không tạo bean {{OrderService}} hay {{DataSource}}, nên context khởi tạo trong khoảng 300–600 ms thay vì 3–8 giây như {{@SpringBootTest}}. Bạn phải **mock** các dependency mà controller cần (bằng {{@MockitoBean}} của Spring Boot 3.4+, hoặc {{@MockBean}} ở bản cũ hơn). {{@DataJpaTest}} mặc định chạy trong **transaction rollback**: mỗi test chạy trong một transaction, xong thì tự rollback, nên database sạch sau mỗi test (bạn không phải dọn tay).

### Ví dụ: test controller bằng @WebMvcTest
~~~java
@WebMvcTest(OrderController.class)
class OrderControllerTest {

    @Autowired MockMvc mvc;              // giả lập HTTP request/response, không mở port thật
    @MockitoBean OrderService service;   // thay service bằng mock: controller không gọi DB

    @Test
    void getOrder_returnsJson() throws Exception {
        given(service.find(7L)).willReturn(new Order(7L, "PAID", 120_000));

        mvc.perform(get("/api/orders/7"))       // gửi GET giả lập
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.status").value("PAID"))
           .andExpect(jsonPath("$.total").value(120000));
    }
}
~~~

Ở đây không có database nào cả: service là mock, controller chỉ được kiểm tra về mặt HTTP. Nếu bạn dùng {{@SpringBootTest}} cho việc này, mỗi lần chạy mất vài giây và cần Postgres thật — quá đắt cho một test chỉ kiểm tra JSON.

### Testcontainers với @ServiceConnection: test trên PostgreSQL thật
Fake/H2 (database nhỏ chạy trong bộ nhớ) trả lời nhanh nhưng **khác PostgreSQL thật**: H2 không hỗ trợ {{SELECT FOR UPDATE}} đúng ngữ nghĩa, không có {{jsonb}}, hành vi transaction isolation khác. Những bug này chỉ lộ ra trên DB thật. **Testcontainers** là thư viện khởi động Docker container từ bên trong test: nó chạy một container PostgreSQL, chờ tới khi sẵn sàng, rồi trả về connection.

@ServiceConnection (Spring Boot 3.1+) tự động trỏ datasource của app vào container đó, bạn không cần khai báo URL rườm rà:

~~~java
@SpringBootTest
@Testcontainers                                   // bật tích hợp JUnit 5 cho Testcontainers
class OrderRepositoryIT {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired OrderRepository repository;

    @Test
    void lockRow_blocksConcurrentUpdate() { /* dùng DB thật, SELECT FOR UPDATE */ }
}
~~~

**Vì sao đắt hơn fake:** mỗi container mất 3–15 giây để khởi động và chiếm RAM. Vì vậy khai báo {{static}} (dùng chung cho cả class) để container chỉ khởi động một lần, không phải mỗi test. Đặt tên class là {{*IT}} (integration test) rồi cấu hình Failsafe chạy riêng, để build nhanh (Surefire, chỉ unit test) không phải chờ container.

### Dọn dữ liệu giữa các test: nguyên nhân flaky số một
Flaky test (test chập chờn — lúc xanh lúc đỏ dù code không đổi) hay đến từ **dữ liệu dùng chung**. Nếu test A tạo đơn hàng id=1 và không dọn, test B chạy sau thấy "đã tồn tại" và đỏ — nhưng chạy một mình thì xanh. Đây là lỗi phụ thuộc thứ tự.

Ba cách dọn, chọn theo ngữ cảnh:

| Cách | Cơ chế | Khi nào |
|---|---|---|
| Transaction rollback | {{@DataJpaTest}} tự rollback sau mỗi test | Test chỉ đọc/ghi qua JPA, không cần commit thật |
| {{@Sql(scripts=..., executionPhase=AFTER_TEST_METHOD)}} | Chạy script SQL xoá bảng sau mỗi test | Cần dữ liệu thật sự commit (test isolation, test @Async) |
| Truncate thủ công trong {{@BeforeEach}} | {{TRUNCATE TABLE ... RESTART IDENTITY CASCADE}} | Test @SpringBootTest dùng DB thật, cần sạch tuyệt đối |

Với Testcontainers + {{@SpringBootTest}}, transaction rollback **không** áp dụng tự động (không có slice), nên phải dùng {{@Sql}} hoặc truncate. Đừng quên {{RESTART IDENTITY}} nếu test dựa vào id tăng dần, và {{CASCADE}} để xoá cả bảng con.

### Một test tích hợp hoàn chỉnh
~~~java
@SpringBootTest
@Testcontainers
@Transactional                 // rollback sau mỗi test: dữ liệu tự sạch
class OrderServiceIT {

    @Container @ServiceConnection
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired OrderService service;
    @Autowired OrderRepository repo;

    @Test
    void placeOrder_savesOrderWithStatusPaid() {
        Order saved = service.place(new PlaceOrder("CUST-1", 250_000));
        assertThat(saved.status()).isEqualTo("PAID");
        assertThat(repo.findById(saved.id())).isPresent();   // đọc lại từ DB thật
    }
}
~~~

{{@Transactional}} trên test class khiến mọi thao tác DB chạy trong một transaction và rollback khi test kết thúc. Kết hợp Testcontainers, bạn có DB thật + tự sạch — vừa đúng ngữ nghĩa PostgreSQL, vừa không lây dữ liệu.

### Bẫy production hay gặp
- **Dùng {{@SpringBootTest}} cho mọi thứ**: mỗi test vài giây, suite 500 test thành 40 phút. Hãy dùng slice test cho controller/JPA, chỉ dùng full context cho test cần nhiều bean phối hợp.
- **Quên {{@DirtiesContext}} khi đổi cấu hình**: nếu test thay đổi bean (ví dụ đổi clock, đổi datasource) mà không đánh dấu, các test sau dùng context cũ đã bị thay đổi. Nhưng lạm dụng {{@DirtiesContext}} (xoá context sau mỗi test) làm mọi test phải khởi tạo lại — rất chậm.
- **Container khai báo non-static**: Testcontainers khởi động lại container cho từng test, tăng thời gian từ vài giây lên hàng chục giây.
- **Dọn dữ liệu bằng tay không đủ**: chỉ xoá bảng chính mà quên bảng liên kết, hoặc quên reset sequence, khiến id nhảy cóc và test dựa vào id đỏ ngẫu nhiên.
- **Test phụ thuộc thứ tự ngầm định**: đặt tên test {{test01_...}}, {{test02_...}} rồi dựa vào thứ tự đó — JUnit không đảm bảo thứ tự, và chạy song song sẽ vỡ. Mỗi test phải tự tạo dữ liệu của nó.

> Senior tip: mình từng điều tra một suite flaky 1/20 lần đỏ. Nguyên nhân: một test @SpringBootTest dùng chung database, chạy song song với test khác, cả hai cùng insert id=1. Cách sửa không phải tăng timeout mà là thêm {{RESTART IDENTITY}} vào truncate trong {{@BeforeEach}} và tách riêng nhóm test có DB thật. Sau đó flaky về 0. Nguyên tắc: nếu một test đỏ không tái hiện được khi chạy một mình, gần như chắc chắn là shared state.

### Ví dụ đời thực: suite 480 test mất 38 phút vì lạm dụng @SpringBootTest
Một team có 480 test, trong đó 430 test dùng {{@SpringBootTest}} đầy đủ context: mỗi test phải khởi tạo context (3–8 giây) rồi mới chạy được một assertion. CI mất 38 phút, dev ngại chạy nên cứ đẩy code rồi chờ pipeline. Đội đo lại và thấy 300 test trong số đó chỉ kiểm tra HTTP (status, JSON) hoặc truy vấn repository đơn giản — không cần cả app. Sau khi chuyển 300 test sang {{@WebMvcTest}} (300–600 ms) và {{@DataJpaTest}}, chỉ giữ {{@SpringBootTest}} cho 12 test cần nhiều bean thật phối hợp, thời gian còn khoảng 6 phút. Phần Testcontainers chỉ dành cho các test SQL đặc thù ({{SELECT FOR UPDATE}}, {{jsonb}}, isolation level) mà H2 không mô phỏng được.

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi 'test tích hợp thế nào cho đúng?', tôi nói: chọn tầng test theo câu hỏi cần trả lời. Test controller bằng {{@WebMvcTest}} — chỉ nạp web layer, service mock bằng {{@MockitoBean}}, chạy vài trăm mili giây. Test truy vấn bằng {{@DataJpaTest}} — có transaction rollback nên DB tự sạch. Chỉ dùng {{@SpringBootTest}} khi cần nhiều bean thật phối hợp, vì mỗi context tốn vài giây. Với SQL đặc thù của PostgreSQL ({{SELECT FOR UPDATE}}, {{jsonb}}, isolation level) thì H2 không đủ, tôi dùng Testcontainers với {{@ServiceConnection}} để trỏ datasource vào container thật, khai báo container {{static}} để chỉ khởi động một lần cho cả class. Dữ liệu phải được dọn sau mỗi test bằng truncate {{RESTART IDENTITY CASCADE}} hoặc {{@Sql}}, nếu không test sẽ flaky vì phụ thuộc thứ tự. Cuối cùng tôi theo dõi thời gian suite như một chỉ số: một PR làm CI chậm thêm 30% là tín hiệu có test vừa được viết sai tầng."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "{{@SpringBootTest}} khác {{@WebMvcTest}} ở đâu?", "Testcontainers với @ServiceConnection hoạt động thế nào?", "Bạn dọn dữ liệu giữa các test ra sao?", "Test pyramid là gì và bạn phân bổ test thế nào?". Trả lời tốt: nói rõ slice test nạp một phần context nên nhanh; Testcontainers chạy container thật và {{@ServiceConnection}} tự nối datasource; dọn dữ liệu bằng transaction rollback cho slice, bằng {{@Sql}}/truncate cho full context; và nhấn mạnh "càng lên cao càng ít test". Bài tập dưới đây mô phỏng cơ chế "quét annotation + đếm truy vấn + dọn dữ liệu" bằng Java thuần để bạn thấy vì sao slice test nhanh và vì sao phải dọn.`,
  exercises: [
    {
      title: 'SliceTestSimulator: quét annotation, đếm truy vấn DB và dọn dữ liệu',
      prompt: `Mô phỏng cách một test runner quyết định "dựng hạ tầng nào" dựa trên annotation, và cách fake database đếm truy vấn + dọn dữ liệu. Viết trong class {{SliceTestSimulator}}:

- {{ infrastructureFor(TestCase tc) }}: trả về tên hạ tầng cần dựng:
  - {{webSlice}} nếu chỉ có annotation {{@WebMvcTest}} (không có @SpringBootTest, không có @DataJpaTest).
  - {{dataJpaSlice}} nếu có {{@DataJpaTest}} (và không có @SpringBootTest).
  - {{fullContext}} nếu có {{@SpringBootTest}} (ưu tiên cao nhất).
  - {{unitTest}} nếu không có annotation nào trong ba cái trên.
  - Các annotation không phải ba cái trên (ví dụ {{@SomethingElse}}) được bỏ qua, không ảnh hưởng kết quả.
- {{ totalQueries(TestCase tc) }}: giả lập số truy vấn database. Mỗi vòng lặp của {{for}} trong {{exercises}} được mô phỏng bằng một lần gọi {{String exercise}} có chứa ký tự ký tự L in hoa (viết tắt "loop"); mỗi lần như vậy là 1 truy vấn. Cộng thêm 1 nếu exercise gọi {{findById}}. Cộng thêm 2 nếu exercise gọi {{findAll}}.
- {{ runIsolated(TestCase tc) }}: nếu {{tc.transactional()}} là true → trả về {{true}} (transaction rollback tự dọn). Nếu không, chạy dọn dữ liệu: đặt {{rows.clear()}}, tăng {{truncateCount}}, rồi trả về {{rows.isEmpty()}}.

Test sẽ tạo các TestCase khác nhau và kiểm tra từng nhánh, nên đọc kỹ các hằng số và enum đã cho.`,
      starter: `import java.util.*;

class SliceTestSimulator {

    enum Infra { UNIT, WEB_SLICE, DATA_JPA_SLICE, FULL_CONTEXT }

    static final class TestCase {
        final String name;
        final List<String> annotations;
        final List<String> exercises;   // mỗi phần tử mô phỏng một câu lệnh trong test
        final boolean transactional;

        TestCase(String name, List<String> annotations, List<String> exercises, boolean transactional) {
            this.name = name;
            this.annotations = annotations;
            this.exercises = exercises;
            this.transactional = transactional;
        }
    }

    static String infrastructureFor(TestCase tc) {
        throw new UnsupportedOperationException("TODO");
    }

    static int totalQueries(TestCase tc) {
        throw new UnsupportedOperationException("TODO");
    }

    // Dùng chung bởi runIsolated: mô phỏng bảng DB bằng một danh sách "hàng".
    static List<String> rows = new ArrayList<>();
    static int truncateCount = 0;

    static boolean runIsolated(TestCase tc) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static SliceTestSimulator.TestCase tc(String name, List<String> ann, List<String> ex, boolean tx) {
        return new SliceTestSimulator.TestCase(name, ann, ex, tx);
    }
    public static void main(String[] args) {
        check("web slice when only @WebMvcTest", () -> {
            eq("webSlice", SliceTestSimulator.infrastructureFor(tc("t", List.of("@WebMvcTest"), List.of(), false)));
        });
        check("data jpa slice when only @DataJpaTest", () -> {
            eq("dataJpaSlice", SliceTestSimulator.infrastructureFor(tc("t", List.of("@DataJpaTest"), List.of(), false)));
        });
        check("full context wins over slice annotations", () -> {
            eq("fullContext", SliceTestSimulator.infrastructureFor(tc("t",
                List.of("@SpringBootTest", "@WebMvcTest", "@DataJpaTest"), List.of(), false)));
        });
        check("unit test when no infrastructure annotation", () -> {
            eq("unitTest", SliceTestSimulator.infrastructureFor(tc("t",
                List.of("@DisplayName", "@SomethingElse"), List.of(), false)));
        });
        check("queries: loop costs 1 per L, plus findById and findAll", () -> {
            SliceTestSimulator.TestCase t = tc("t", List.of(), List.of("findAll", "L", "findById", "L", "L"), false);
            eq(6, SliceTestSimulator.totalQueries(t));   // findAll=2 + findById=1 + 3 vòng lặp=3 => 6
        });
        check("queries with only loops", () -> {
            eq(2, SliceTestSimulator.totalQueries(tc("t", List.of(), List.of("L", "L"), false)));
        });
        check("queries with no db access", () -> {
            eq(0, SliceTestSimulator.totalQueries(tc("t", List.of(), List.of("assert", "assertEquals"), false)));
        });
        check("transactional test is isolated without truncate", () -> {
            SliceTestSimulator.rows.clear();
            SliceTestSimulator.rows.add("row1");
            boolean clean = SliceTestSimulator.runIsolated(tc("t", List.of(), List.of(), true));
            eq(true, clean);
            eq(0, SliceTestSimulator.truncateCount);   // không cần truncate vì transaction rollback
        });
        check("non-transactional test truncates and empties the table", () -> {
            SliceTestSimulator.rows.clear();
            SliceTestSimulator.truncateCount = 0;
            SliceTestSimulator.rows.add("a");
            SliceTestSimulator.rows.add("b");
            boolean clean = SliceTestSimulator.runIsolated(tc("t", List.of(), List.of(), false));
            eq(true, clean);
            eq(1, SliceTestSimulator.truncateCount);
            eq(0, SliceTestSimulator.rows.size());
        });
        check("truncate is idempotent across runs", () -> {
            SliceTestSimulator.rows.clear();
            SliceTestSimulator.truncateCount = 0;
            SliceTestSimulator.runIsolated(tc("t", List.of(), List.of(), false));
            SliceTestSimulator.rows.add("x");
            SliceTestSimulator.runIsolated(tc("t", List.of(), List.of(), false));
            eq(2, SliceTestSimulator.truncateCount);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class SliceTestSimulator {

    enum Infra { UNIT, WEB_SLICE, DATA_JPA_SLICE, FULL_CONTEXT }

    static final class TestCase {
        final String name;
        final List<String> annotations;
        final List<String> exercises;
        final boolean transactional;

        TestCase(String name, List<String> annotations, List<String> exercises, boolean transactional) {
            this.name = name;
            this.annotations = annotations;
            this.exercises = exercises;
            this.transactional = transactional;
        }
    }

    static String infrastructureFor(TestCase tc) {
        if (tc.annotations.contains("@SpringBootTest")) return "fullContext";
        if (tc.annotations.contains("@WebMvcTest")) return "webSlice";
        if (tc.annotations.contains("@DataJpaTest")) return "dataJpaSlice";
        return "unitTest";
    }

    static int totalQueries(TestCase tc) {
        int q = 0;
        for (String e : tc.exercises) {
            if (e.contains("L")) q += 1;          // mỗi vòng lặp = 1 truy vấn cho phần tử
            if (e.contains("findById")) q += 1;
            if (e.contains("findAll")) q += 2;
        }
        return q;
    }

    static List<String> rows = new ArrayList<>();
    static int truncateCount = 0;

    static boolean runIsolated(TestCase tc) {
        if (tc.transactional) {                       // transaction rollback: dữ liệu tự sạch
            rows.clear();
            return rows.isEmpty();
        }
        rows.clear();                                 // dọn bằng truncate
        truncateCount++;
        return rows.isEmpty();
    }
}`,
      hints: [
        '{{infrastructureFor}}: kiểm tra {{@SpringBootTest}} TRƯỚC (ưu tiên cao nhất), rồi tới {{@WebMvcTest}}, {{@DataJpaTest}}; không có cái nào thì trả {{unitTest}}.',
        '{{totalQueries}}: duyệt từng phần tử trong {{tc.exercises}}; cộng 1 nếu chứa ký tự L in hoa (vòng lặp), cộng 1 nếu chứa {{findById}}, cộng 2 nếu chứa {{findAll}}.',
        '{{runIsolated}}: nếu {{transactional}} thì {{rows.clear()}} rồi trả về {{rows.isEmpty()}} (rollback lo việc dọn, không cần truncate); nếu không thì {{rows.clear()}}, tăng {{truncateCount}} rồi trả về {{rows.isEmpty()}}.',
      ],
      explain: `Bài này mô phỏng hai quyết định mà Spring Boot/Surefire làm thật:

- **Chọn hạ tầng theo annotation**: @SpringBootTest nạp full context (chậm), @WebMvcTest chỉ nạp web (nhanh), @DataJpaTest chỉ nạp JPA. Thứ tự ưu tiên là full > web > dataJpa, vì nếu có @SpringBootTest thì các slice khác không cần.
- **Đếm truy vấn và dọn dữ liệu**: mỗi vòng lặp là một truy vấn N+1 thu nhỏ; transactional test tự rollback (không cần truncate), còn full context phải truncate thủ công (tăng {{truncateCount}}).

Lỗi hay gặp: quên ưu tiên @SpringBootTest khiến test web bị nhận nhầm là full context; đếm truy vấn sai công thức; và với test không transactional, quên dọn khiến test sau thấy dữ liệu rác.`,
    },
  ],
  check: [
    {
      q: 'Bạn chỉ cần test một controller REST: kiểm tra status HTTP, JSON trả về và validation đầu vào. Annotation nào phù hợp nhất?',
      options: [
        '@SpringBootTest (nạp toàn bộ context)',
        '@WebMvcTest (chỉ nạp controller, filter, Jackson; mock service)',
        '@DataJpaTest (chỉ nạp repository và JPA)',
        'Không cần annotation, viết main() thuần',
      ],
      answer: 1,
      explain: '@WebMvcTest nạp đúng lát mỏng web: controller, filter, exception handler, Jackson. Bạn mock service bằng @MockitoBean nên không cần DB. @SpringBootTest nạp cả app, chậm hơn vài giây và cần hạ tầng; @DataJpaTest chỉ dành cho repository; main() thuần không test được vòng HTTP.',
    },
    {
      q: 'Vì sao khai báo container Testcontainers là static và dùng chung cho cả class?',
      options: [
        'Vì Testcontainers không hỗ trợ instance field',
        'Để container chỉ khởi động một lần, tránh mỗi test khởi động lại mất vài giây',
        'Vì @ServiceConnection bắt buộc static',
        'Vì container không thể tạo trong @BeforeEach',
      ],
      answer: 1,
      explain: 'Container mất 3–15 giây để khởi động. Nếu khai báo non-static, mỗi test (hoặc mỗi instance test) khởi động lại một container, biến suite thành hàng chục giây. Static + @Container khiến container dùng chung cho cả class. Testcontainers hoàn toàn hỗ trợ instance field; @ServiceConnection không bắt buộc static; và container có thể tạo trong @BeforeEach nhưng sẽ rất chậm.',
    },
    {
      q: 'Test @SpringBootTest của bạn thỉnh thoảng đỏ khi chạy cùng các test khác, nhưng xanh khi chạy một mình. Nguyên nhân khả dĩ nhất?',
      options: [
        'JVM chạy out of memory',
        'Dữ liệu dùng chung (shared state): test khác để lại row làm test này thấy bản ghi đã tồn tại',
        'Testcontainers không hỗ trợ PostgreSQL',
        'JUnit không cho chạy song song',
      ],
      answer: 1,
      explain: 'Triệu chứng "xanh khi chạy một mình, đỏ khi chạy cùng" là dấu hiệu kinh điển của shared state: dữ liệu rò rỉ giữa các test do không dọn (hoặc do chạy song song). Cách sửa là dọn dữ liệu trong @BeforeEach (truncate RESTART IDENTITY CASCADE) hoặc dùng @Transactional cho slice test. OOM và Testcontainers không phải nguyên nhân điển hình; JUnit hoàn toàn cho phép chạy song song (bạn phải tự bật cấu hình).',
    },
  ],
  related: ['testing-001', 'testing-002', 'testing-050'],
  tags: ['test pyramid', '@SpringBootTest', '@WebMvcTest', '@DataJpaTest', 'Testcontainers', '@ServiceConnection', 'integration test', 'flaky'],
},
{
  id: 'lesson-testing-013',
  track: 'testing',
  order: 13,
  title: 'Test double: stub vs mock vs fake vs spy — viết fake repository và đếm lời gọi',
  level: 'mid',
  minutes: 30,
  goals: [
    'Phân biệt được dummy, stub, spy, mock và fake, cùng hai kiểu kiểm chứng state và interaction',
    'Tự viết được một fake repository và một spy đếm lời gọi bằng Java thuần, không cần Mockito',
    'Nhận ra mùi over-mocking và biết khi nào nên thay mock bằng fake hoặc test tích hợp',
  ],
  body: `**Tóm tắt:** Test double gồm năm loại — dummy, stub, spy, mock, fake — khác nhau ở mục đích: stub trả lời câu hỏi, mock kiểm tra hành vi, fake thay cả một cài đặt. Có hai cách khẳng định một test: state verification (kiểm tra trạng thái cuối) và interaction verification (kiểm tra service đã gọi collaborator đúng cách). Bài học này giúp bạn chọn đúng loại double để test không cản trở refactor.

### Vì sao cần test double
Một unit test tốt chỉ muốn kiểm tra **một** đơn vị logic. Nhưng đơn vị đó thường gọi ra ngoài: database, HTTP, hàng đợi, đồng hồ hệ thống. Nếu test thật sự gọi Postgres hay API ngân hàng thì test sẽ chậm, flaky và không chạy được trên máy không có hạ tầng. **Test double** là object thay thế cho collaborator thật, được tạo riêng cho mục đích kiểm thử.

Gerard Meszaros và Martin Fowler phân biệt năm loại, khác nhau ở **mục đích** chứ không phải ở cách viết:

| Loại | Nhiệm vụ | Ví dụ |
|---|---|---|
| Dummy | Chỉ để lấp tham số, không bao giờ được gọi | Truyền {{null}} cho một logger không dùng |
| Stub | Trả về dữ liệu định trước cho lời gọi | Repository luôn trả tài khoản có số dư 1.000 |
| Spy | Ghi lại lời gọi để test kiểm tra sau | Đếm số lần gửi email, lưu tham số |
| Mock | Đối tượng mà test **đặt kỳ vọng** tương tác lên | Kỳ vọng {{send}} được gọi đúng một lần |
| Fake | Cài đặt thật nhưng đơn giản hơn | Repository lưu trong {{HashMap}} |

Ranh giới giữa spy và mock khá mờ: Mockito gọi tất cả là mock, còn "verify" chính là kiểm chứng interaction. Điểm cần nhớ: **stub trả lời câu hỏi, mock kiểm tra hành vi, fake thay thế cả một cài đặt**.

### State verification và interaction verification
Có hai cách khẳng định một test:

- **State verification**: chạy xong, nhìn vào trạng thái cuối cùng. Ví dụ sau khi chuyển 200, số dư hai tài khoản phải là 800 và 700. Cách này bền vững vì nó không quan tâm service gọi repository mấy lần, miễn kết quả đúng.
- **Interaction verification**: khẳng định service đã gọi collaborator đúng cách. Ví dụ phải gọi {{notifier.transferCompleted("ACC-2", 200)}} đúng một lần. Cách này cần thiết khi tác dụng phụ **không quan sát được** qua state, như gửi email, publish event, gọi cổng thanh toán.

Sai lầm phổ biến là dùng interaction verification cho mọi thứ. Khi đó test biết quá nhiều về **cách** service làm việc. Bạn đổi từ hai lần {{save}} thành một lần {{saveAll}} — hành vi nghiệp vụ không đổi nhưng hàng chục test đỏ. Đây là **over-specification**, nguyên nhân số một khiến test cản trở refactor.

### Fake repository: thay cả một cài đặt
Fake không phải "trả dữ liệu giả" đơn thuần. Nó cài đặt **cùng interface** với cài đặt thật, nhưng bằng cấu trúc dữ liệu đơn giản, và cố gắng giữ đúng ngữ nghĩa quan trọng:

~~~java
interface AccountRepository {
    Optional<Account> find(String id);
    void save(Account account);
}

class FakeAccountRepository implements AccountRepository {
    private final Map<String, Account> accounts = new HashMap<>();

    @Override public Optional<Account> find(String id) {
        return Optional.ofNullable(accounts.get(id));   // đúng ngữ nghĩa "không có"
    }

    @Override public void save(Account account) {
        accounts.put(account.id(), account);            // save là upsert, giống JPA merge
    }
}
~~~

Vì fake lưu thật trong bộ nhớ, bạn test được **cả chuỗi** đọc-sửa-ghi: gieo hai tài khoản, gọi chuyển tiền, rồi đọc lại số dư. Test không cần biết service gọi {{find}} hay {{save}} bao nhiêu lần, nên refactor bên trong service không làm test đỏ. Fake đặc biệt hợp với repository, gateway, cache, clock — những collaborator có hành vi **có trạng thái**.

Cái giá: fake là **code phải bảo trì**. Nếu fake xử lý khác thật (ví dụ {{save}} ghi đè trong khi database có ràng buộc unique) thì test xanh mà production đỏ. Giữ fake nhỏ, chỉ mô phỏng hành vi mà test thật sự dựa vào, và đừng dùng fake để thay thế integration test cho SQL phức tạp.

### Stub: chỉ cần một câu trả lời
Stub dùng khi test cần collaborator trả về một giá trị cụ thể, không quan tâm nó bị gọi thế nào:

~~~java
class FixedRateGateway implements RateGateway {
    private final BigDecimal rate;
    FixedRateGateway(String rate) { this.rate = new BigDecimal(rate); }
    @Override public BigDecimal rateFor(String currency) { return rate; }  // luôn 25.100
}
~~~

Với Mockito, stub viết bằng {{when(gateway.rateFor("USD")).thenReturn(new BigDecimal("25100"))}}. Stub rất rẻ và không cần verify. Nhưng nếu bạn stub quá nhiều method để "chạy được", đó là dấu hiệu object đang phụ thuộc quá nhiều thứ.

### Spy: ghi lại để kiểm tra sau
Khi tác dụng phụ không nhìn thấy được qua state, hãy dùng spy hoặc mock để kiểm tra interaction. Một spy viết tay rất đơn giản:

~~~java
class RecordingNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    @Override public void transferCompleted(String accountId, long amount) {
        calls.add(accountId + ":" + amount);          // ghi lại đúng tham số
    }

    List<String> calls() { return calls; }            // test đọc sau khi chạy
}
~~~

Sau đó test khẳng định {{calls.size() == 1}} và {{calls.get(0).equals("ACC-2:200")}}. Đây là interaction verification nhưng **không phụ thuộc thư viện**, dễ đọc và dễ debug hơn {{verify(notifier).transferCompleted(...)}} khi tham số phức tạp.

Đừng lạm dụng: chỉ verify những tương tác **là hợp đồng nghiệp vụ**. "Phải gửi đúng một thông báo cho người nhận" là hợp đồng. "Phải gọi {{find}} trước {{save}}" thường chỉ là chi tiết cài đặt.

### Khi nào dùng cái nào
| Tình huống | Nên dùng | Lý do |
|---|---|---|
| Repository, cache, gateway có trạng thái | Fake | Test được cả luồng đọc-ghi, không khoá vào số lời gọi |
| Collaborator chỉ cấp dữ liệu vào | Stub | Một giá trị cố định là đủ |
| Gửi email, publish event, gọi thanh toán | Mock hoặc spy | Tác dụng phụ không quan sát được qua state |
| Value object, DTO, record | Không double | Tạo object thật rẻ hơn và đúng hơn |
| SQL, transaction, serialization | Test tích hợp | Double sẽ che mất lỗi thật của hạ tầng |

Một quy tắc thực dụng: **mock ở biên của hệ thống, fake ở biên của tầng, còn logic thuần thì không cần double nào**. Nếu một class cần mock 6 dependency, vấn đề không nằm ở test mà ở thiết kế class đang ôm quá nhiều trách nhiệm.

~~~flow
title: Chọn test double theo vai trò collaborator
dir: TB
start[Nhìn collaborator cần thay] -> st{Cần lưu và đọc lại có trạng thái?}
st -> fake[Fake: cài đặt đơn giản trong bộ nhớ]: có
st -> in{Chỉ cần cấp dữ liệu vào?}: không
in -> stub[Stub: trả giá trị cố định]: có
in -> fx{Tác dụng phụ khó thấy qua state?}: không
fx -> spy[Spy/mock: ghi hoặc kỳ vọng lời gọi]: có
fx -> real[Tạo object thật, không double]: không
~~~
Hỏi theo thứ tự này tránh mặc định mock mọi thứ: fake cho repo, stub cho dữ liệu vào, mock/spy chỉ ở biên có tác dụng phụ.

### Bẫy production hay gặp
- **Mock trả giá trị "rỗng" theo mặc định**: method chưa stub trên mock Mockito trả {{null}} cho object thường, 0/false cho kiểu nguyên thuỷ, collection rỗng và {{Optional.empty()}} — nên test có thể "xanh" vì đi nhầm nhánh "không tìm thấy", hoặc đỏ vì {{NullPointerException}} khó hiểu. Dùng {{@ExtendWith(MockitoExtension.class)}}: chế độ strict stubs mặc định báo {{UnnecessaryStubbingException}} khi có stub không được dùng tới, giúp phát hiện stub sai tham số.
- **Verify quá chặt**: {{verify(repo, times(2)).save(any())}} làm test đỏ khi refactor sang {{saveAll}}. Ưu tiên state verification khi có thể.
- **Fake lệch thật**: fake cho phép hai bản ghi trùng key trong khi database có unique constraint. Test xanh, production lỗi. Những ràng buộc quan trọng phải được test ở tầng tích hợp.
- **Chia sẻ fake có trạng thái giữa các test**: dữ liệu rò rỉ làm test phụ thuộc thứ tự. Tạo fake mới trong mỗi test hoặc có hàm {{clear()}} gọi ở {{@BeforeEach}}.
- **Mock value object và kiểu JDK**: đừng mock {{List}}, {{BigDecimal}}, {{LocalDate}} hay DTO của bạn — tạo object thật vừa rẻ vừa đúng hơn. Tương tự nguyên tắc "don't mock what you don't own": thay vì mock trực tiếp client của thư viện bên thứ ba (AWS SDK, RestTemplate), hãy bọc nó sau một interface của mình rồi mock/fake interface đó, còn client thật thì test tích hợp (WireMock, Testcontainers).

> Senior tip: khi review test, hãy hỏi "nếu ngày mai tôi đổi cách cài đặt bên trong service, test này có đỏ không?". Nếu có mà hành vi nghiệp vụ không đổi, test đang kiểm tra implementation chứ không kiểm tra hợp đồng. Đội trưởng giỏi thường giữ tỉ lệ verify interaction rất thấp, chỉ ở những biên như thanh toán, thông báo và event.

### Ví dụ đời thực: service chuyển tiền và 23 test đỏ
Một team đang maintain {{TransferService}}. Ban đầu mọi test đều dùng Mockito: mock repository, mock notifier. Khi team refactor bên trong service — đổi từ hai lần {{save}} thành một lần {{saveAll}} để giảm round-trip database — **23 test đỏ** dù hành vi nghiệp vụ không đổi: số dư cuối cùng hai tài khoản vẫn đúng 800 và 700. Đội mất hai ngày phân loại: test nào kiểm tra kết quả (dùng fake), test nào kiểm tra số lần gọi (over-specification). Sau khi thay {{FakeAccountRepository}}, 23 test đỏ giảm còn 3 — chỉ những test kiểm tra interaction thực sự (gửi đúng một thông báo cho người nhận) còn đỏ. Kết quả: CI từ 12 phút xuống 4 phút và refactor không còn bị test cản trở.

### Trả lời mẫu khi phỏng vấn
"Khi interviewer hỏi 'phân biệt stub và mock', tôi sẽ nói: stub là người trả lời câu hỏi, mock là người kiểm tra hành vi. Stub chỉ cung cấp dữ liệu định trước — ví dụ repository luôn trả tài khoản có số dư 1.000 — mà không quan tâm nó được gọi thế nào. Mock đặt kỳ vọng về tương tác: {{verify(notifier).transferCompleted('ACC-2', 200)}} khẳng định đúng một lần gọi với đúng tham số. Fake là thứ thay cả một cài đặt: implement cùng interface bằng cấu trúc dữ liệu đơn giản, ví dụ HashMap, và giữ đúng ngữ nghĩa đọc-sau-ghi. Tôi chọn fake cho repository vì nó cho phép test cả chuỗi đọc-sửa-ghi mà không khóa vào số lần gọi method, nên refactor bên trong service không làm test đỏ. Mock chỉ dùng cho tác dụng phụ không quan sát được qua state, như gửi email hoặc publish event. Quy tắc thực dụng: mock ở biên của hệ thống, fake ở biên của tầng, logic thuần thì không cần double nào."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Phân biệt stub và mock", "fake khác mock ở đâu", "vì sao mock quá nhiều là code smell", và đưa một class có 5 dependency rồi hỏi bạn test thế nào. Câu trả lời tốt không phải là liệt kê định nghĩa mà là nói rõ **bạn đang kiểm chứng state hay interaction**, và vì sao chọn cách đó. Bài tập dưới đây bắt bạn tự viết fake và spy để thấy rõ khác biệt thay vì học thuộc.`,
  exercises: [
    {
      title: 'Tự viết fake repository và spy notifier cho luồng chuyển tiền',
      prompt: `Cho sẵn interface {{AccountRepository}}, {{Notifier}}, class {{Account}} và {{TransferService}}. Hãy hoàn thiện hai test double:

- {{FakeAccountRepository}}: lưu account trong {{HashMap}} theo {{id}}. {{find(id)}} trả {{Optional.empty()}} nếu chưa có, ngược lại trả account đã lưu. {{save(account)}} là **upsert** (cùng id thì ghi đè).
- {{RecordingNotifier}}: mỗi lần {{transferCompleted(accountId, amount)}} được gọi thì thêm chuỗi {{accountId + ":" + amount}} vào danh sách; {{calls()}} trả danh sách đó để test kiểm tra.

Không cần Mockito. Chú ý: fake phải giữ đúng ngữ nghĩa đọc-sau-ghi, vì {{TransferService}} đọc số dư rồi ghi lại.`,
      starter: `interface AccountRepository {
    Optional<Account> find(String id);
    void save(Account account);
}

interface Notifier {
    void transferCompleted(String accountId, long amount);
}

final class Account {
    private final String id;
    private final String owner;
    private final long balance;

    Account(String id, String owner, long balance) {
        this.id = id;
        this.owner = owner;
        this.balance = balance;
    }

    String id() { return id; }
    String owner() { return owner; }
    long balance() { return balance; }
}

class FakeAccountRepository implements AccountRepository {
    private final Map<String, Account> accounts = new HashMap<>();

    @Override public Optional<Account> find(String id) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public void save(Account account) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() { return accounts.size(); }
}

class RecordingNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    @Override public void transferCompleted(String accountId, long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> calls() { return calls; }
}

class TransferService {
    private final AccountRepository repo;
    private final Notifier notifier;

    TransferService(AccountRepository repo, Notifier notifier) {
        this.repo = repo;
        this.notifier = notifier;
    }

    void transfer(String fromId, String toId, long amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        Account from = repo.find(fromId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + fromId));
        Account to = repo.find(toId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + toId));
        if (from.balance() < amount) throw new IllegalStateException("insufficient funds");
        repo.save(new Account(from.id(), from.owner(), from.balance() - amount));
        repo.save(new Account(to.id(), to.owner(), to.balance() + amount));
        notifier.transferCompleted(to.id(), amount);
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
    static void throwsType(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("mong đợi " + type.getSimpleName() + " nhưng nhận " + t.getClass().getSimpleName());
        }
        throw new AssertionError("mong đợi " + type.getSimpleName() + " nhưng không ném gì");
    }
    static FakeAccountRepository seeded() {
        FakeAccountRepository repo = new FakeAccountRepository();
        repo.save(new Account("ACC-1", "An", 1_000));
        repo.save(new Account("ACC-2", "Binh", 500));
        return repo;
    }
    public static void main(String[] args) {
        check("fake stores and finds an account", () -> {
            FakeAccountRepository repo = seeded();
            eq(1_000L, repo.find("ACC-1").orElseThrow().balance());
            eq(Optional.empty(), repo.find("missing"));
            eq(2, repo.size());
        });
        check("fake save replaces the account with the same id", () -> {
            FakeAccountRepository repo = seeded();
            repo.save(new Account("ACC-1", "An", 999));
            eq(999L, repo.find("ACC-1").orElseThrow().balance());
            eq(2, repo.size());
        });
        check("transfer moves money and keeps both balances", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            new TransferService(repo, notifier).transfer("ACC-1", "ACC-2", 200);
            eq(800L, repo.find("ACC-1").orElseThrow().balance());
            eq(700L, repo.find("ACC-2").orElseThrow().balance());
        });
        check("spy records exactly one notification with receiver and amount", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            new TransferService(repo, notifier).transfer("ACC-1", "ACC-2", 200);
            eq(1, notifier.calls().size());
            eq("ACC-2:200", notifier.calls().get(0));
        });
        check("insufficient funds: no save, no notification", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            TransferService service = new TransferService(repo, notifier);
            throwsType(IllegalStateException.class, () -> service.transfer("ACC-2", "ACC-1", 10_000));
            eq(1_000L, repo.find("ACC-1").orElseThrow().balance());
            eq(500L, repo.find("ACC-2").orElseThrow().balance());
            eq(0, notifier.calls().size());
        });
        check("unknown receiver: no notification; amount must be positive", () -> {
            FakeAccountRepository repo = seeded();
            RecordingNotifier notifier = new RecordingNotifier();
            TransferService service = new TransferService(repo, notifier);
            throwsType(IllegalArgumentException.class, () -> service.transfer("ACC-1", "ghost", 10));
            throwsType(IllegalArgumentException.class, () -> service.transfer("ACC-1", "ACC-2", 0));
            eq(0, notifier.calls().size());
            eq(1_000L, repo.find("ACC-1").orElseThrow().balance());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface AccountRepository {
    Optional<Account> find(String id);
    void save(Account account);
}

interface Notifier {
    void transferCompleted(String accountId, long amount);
}

final class Account {
    private final String id;
    private final String owner;
    private final long balance;

    Account(String id, String owner, long balance) {
        this.id = id;
        this.owner = owner;
        this.balance = balance;
    }

    String id() { return id; }
    String owner() { return owner; }
    long balance() { return balance; }
}

class FakeAccountRepository implements AccountRepository {
    private final Map<String, Account> accounts = new HashMap<>();

    @Override public Optional<Account> find(String id) {
        return Optional.ofNullable(accounts.get(id));
    }

    @Override public void save(Account account) {
        accounts.put(account.id(), account);
    }

    int size() { return accounts.size(); }
}

class RecordingNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    @Override public void transferCompleted(String accountId, long amount) {
        calls.add(accountId + ":" + amount);
    }

    List<String> calls() { return calls; }
}

class TransferService {
    private final AccountRepository repo;
    private final Notifier notifier;

    TransferService(AccountRepository repo, Notifier notifier) {
        this.repo = repo;
        this.notifier = notifier;
    }

    void transfer(String fromId, String toId, long amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        Account from = repo.find(fromId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + fromId));
        Account to = repo.find(toId)
                .orElseThrow(() -> new IllegalArgumentException("unknown account " + toId));
        if (from.balance() < amount) throw new IllegalStateException("insufficient funds");
        repo.save(new Account(from.id(), from.owner(), from.balance() - amount));
        repo.save(new Account(to.id(), to.owner(), to.balance() + amount));
        notifier.transferCompleted(to.id(), amount);
    }
}`,
      hints: [
        'Fake repository: {{find}} dùng {{Optional.ofNullable(accounts.get(id))}}, {{save}} dùng {{accounts.put(account.id(), account)}}.',
        'Spy chỉ cần một {{ArrayList}}; trong {{transferCompleted}} thêm {{accountId + ":" + amount}}. Test đọc {{calls()}} sau khi service chạy xong.',
        'Chú ý thứ tự: service kiểm tra số dư **trước khi** save, nên trường hợp lỗi không được ghi hay thông báo gì.',
      ],
      explain: `Điểm chính của bài này là **state verification** và **interaction verification** cùng tồn tại trong một test:

- Fake repository cho phép nhìn trạng thái cuối (số dư hai tài khoản) mà không quan tâm service gọi {{find}}/{{save}} mấy lần. Đây là cách bền vững khi refactor.
- Spy notifier kiểm tra đúng một tương tác không quan sát được qua state: thông báo cho người nhận với đúng số tiền.

Lỗi hay gặp:
- Dùng {{List}} làm fake repository nhưng quên upsert theo id, khiến {{save}} cùng id tạo hai bản ghi và test đọc sai.
- Trả {{null}} thay vì {{Optional.empty()}} trong {{find}}, gây {{NullPointerException}} trong {{orElseThrow}}.
- Ghi thông báo trước khi kiểm tra số dư, khiến trường hợp lỗi vẫn gửi thông báo.
- Trả thẳng danh sách nội bộ từ {{calls()}} rồi test vô tình sửa nó. Trong code thật nên trả {{List.copyOf(calls)}} nếu muốn bảo vệ trạng thái.

Khi dùng Mockito, bài này tương đương {{when(repo.find("ACC-1")).thenReturn(...)}} cho stub, {{verify(notifier).transferCompleted("ACC-2", 200)}} cho interaction, còn fake repository thường được thay bằng Testcontainers ở tầng tích hợp.`,
    },
  ],
  check: [
    {
      q: 'Bạn cần kiểm tra service gửi **đúng một** email xác nhận sau khi đặt hàng. Cách nào phù hợp nhất?',
      options: [
        'Dùng fake email sender và kiểm tra file trên đĩa',
        'Dùng spy/mock ghi lại lời gọi rồi verify đúng một lần với đúng tham số',
        'Dùng stub luôn trả về true, không cần kiểm tra gì thêm',
        'Không cần test vì email không ảnh hưởng nghiệp vụ',
      ],
      answer: 1,
      explain: `Gửi email là tác dụng phụ không quan sát được qua state của service, nên cần **interaction verification**: spy hoặc mock ghi lại lời gọi rồi khẳng định số lần và tham số. Fake ghi ra đĩa là quá nặng và phụ thuộc môi trường; stub chỉ trả lời mà không chứng minh có gọi; bỏ test là bỏ mất hợp đồng nghiệp vụ quan trọng.`,
    },
    {
      q: 'Vì sao {{verify(repo, times(2)).save(any())}} thường là dấu hiệu test quá chặt?',
      options: [
        'Vì Mockito không hỗ trợ {{times(2)}}',
        'Vì verify chỉ dùng được với static method',
        'Vì nó khoá test vào số lần gọi nội bộ, nên refactor đúng đắn cũng làm test đỏ',
        'Vì {{save}} không bao giờ được gọi hai lần trong thực tế',
      ],
      answer: 2,
      explain: `Số lần gọi bên trong thường là chi tiết cài đặt. Nếu hành vi nghiệp vụ chỉ yêu cầu dữ liệu cuối cùng đúng, việc đổi hai lần {{save}} thành một lần {{saveAll}} là refactor hợp lệ nhưng test sẽ đỏ. Mockito hỗ trợ {{times(2)}} bình thường; verify dùng được với mọi mock, không riêng static; và không có quy tắc "save không bao giờ gọi hai lần".`,
    },
    {
      q: 'Khi nào **fake** (in-memory repository) tốt hơn mock?',
      options: [
        'Khi cần test cả chuỗi đọc-sửa-ghi và không muốn phụ thuộc số lời gọi',
        'Khi collaborator là một interface không có cài đặt thật',
        'Khi muốn kiểm tra chính xác thứ tự gọi các method',
        'Khi cần mô phỏng lỗi mạng ngẫu nhiên',
      ],
      answer: 0,
      explain: `Fake cài đặt cùng interface bằng cấu trúc dữ liệu đơn giản, nên test được trạng thái sau nhiều bước mà không cần verify từng lời gọi. "Interface chưa có cài đặt thật" không phải lý do để chọn fake thay vì mock — trường hợp đó dùng được cả hai tuỳ mục đích. Muốn kiểm tra thứ tự gọi thì dùng mock/spy với {{InOrder}}; mô phỏng lỗi mạng ngẫu nhiên là fault injection, không phải ưu điểm của fake.`,
    },
  ],
  related: ['testing-003', 'testing-010'],
  tags: ['test double', 'fake', 'stub', 'mock', 'spy', 'unit test'],
},
{
  id: 'lesson-testing-014',
  track: 'testing',
  order: 14,
  title: 'Test code phụ thuộc thời gian bằng Clock cố định — tính phí trễ hạn theo ngày',
  level: 'senior',
  minutes: 25,
  goals: [
    'Giải thích được vì sao {{LocalDateTime.now()}} là dependency ẩn và làm test không deterministic',
    'Inject {{java.time.Clock}} và dùng {{Clock.fixed}}/{{Clock.offset}} để test đúng biên hạn dùng',
    'Viết service tính phí trễ hạn theo ngày (làm tròn lên) và test bằng Clock cố định',
  ],
  body: `**Tóm tắt:** Thời gian là một dependency ẩn: {{Instant.now()}} gọi đồng hồ thật nên test không thể kiểm soát được các biên (trước expiry, đúng expiry, sau expiry). Giải pháp là tiêm {{java.time.Clock}} vào service, dùng {{Clock.fixed()}} để đóng băng và {{Clock.offset()}} để dịch chuyển, từ đó test được mọi mốc trong vài mili giây mà không cần ngủ.

### Thời gian là một dependency, không phải hằng số
Đoạn code sau trông vô hại nhưng là một trong những nguyên nhân flaky test phổ biến nhất:

~~~java
boolean isOverdue(Instant dueDate) {
    return Instant.now().isAfter(dueDate);          // đọc đồng hồ hệ thống ngay bên trong
}
~~~

{{Instant.now()}} gọi đồng hồ thật. Test muốn kiểm tra "quá hạn đúng lúc" thì phải chờ thời gian trôi, hoặc dựng dữ liệu quanh {{now}} và hy vọng test chạy đủ nhanh. Khi CI chậm, test đỏ; khi chạy lại trên máy khác, test xanh. Tệ hơn, không thể test được các mốc biên như "còn đúng 1 giây", "vừa quá hạn", "qua năm nhuận" nếu không đợi thật.

Cách đúng là **đưa thời gian vào từ bên ngoài**. Java 8 có sẵn abstraction {{java.time.Clock}}:

~~~java
class LateFeeService {
    private final Clock clock;

    LateFeeService(Clock clock) { this.clock = clock; }

    long calculateFee(Instant dueDate, long dailyRate) {
        Instant now = clock.instant();                    // chỉ đọc clock ở đây
        if (now.isBefore(dueDate) || now.equals(dueDate)) return 0;  // đúng hạn hoặc trước hạn: không phí
        long seconds = Duration.between(dueDate, now).getSeconds();
        long days = (seconds + 86_399) / 86_400;          // ceiling: 1 giây vượt cũng tính 1 ngày
        return days * dailyRate;
    }
}
~~~

Production truyền {{Clock.systemUTC()}} (hoặc bean tương ứng timezone nghiệp vụ); test truyền {{Clock.fixed(...)}} hoặc {{Clock.offset(...)}}. Từ đây mọi mốc thời gian đều điều khiển được, test chạy trong vài mili giây và cho cùng kết quả mọi lúc.

### Các loại Clock có sẵn
| Clock | Ý nghĩa | Dùng khi |
|---|---|---|
| {{Clock.systemUTC()}} | Đồng hồ thật, múi giờ UTC | Production cho mốc thời gian tuyệt đối |
| {{Clock.systemDefaultZone()}} | Đồng hồ thật theo timezone JVM | Hiếm khi nên dùng trong server |
| {{Clock.fixed(instant, zone)}} | Luôn trả cùng một instant | Test một mốc cố định |
| {{Clock.offset(base, duration)}} | Dịch đồng hồ nền thêm một khoảng | Test "sau 23 giờ", "sau 7 ngày" |
| {{Clock.tick(base, duration)}} | Làm tròn **xuống** theo bước {{duration}} (ví dụ bỏ hết mili giây) | Test code nhạy với độ phân giải thời gian, như cache đếm theo giây |

~~~java
Instant base = Instant.parse("2026-03-01T00:00:00Z");
Clock day0  = Clock.fixed(base, ZoneOffset.UTC);
Clock plus23h = Clock.offset(day0, Duration.ofHours(23));
Clock day7  = Clock.offset(day0, Duration.ofDays(7));
~~~

Chú ý {{Clock.fixed}} **không tự chạy**. Nếu code cần thời gian trôi trong một lần test (ví dụ timeout, retry backoff), hãy dùng một mutable clock tự viết: giữ {{volatile Instant}} hoặc {{AtomicReference<Instant>}} và cho test gọi {{advance(Duration)}}. Không dùng {{Thread.sleep}} để "chờ" — nó làm chậm suite và vẫn flaky dưới tải.

### Chọn Instant hay LocalDate
Quy tắc thực dụng:

- **Hạn dùng, token expiry, timeout** nên lưu và tính bằng {{Instant}} (hoặc {{ZonedDateTime}} nếu cần lịch địa phương). {{Instant}} là mốc tuyệt đối, không phụ thuộc timezone, nên test bằng {{Clock.fixed}} rất ổn định.
- **Nghiệp vụ theo ngày lịch** (sao kê cuối tháng, "hết hạn trong hôm nay") cần {{LocalDate.now(clock)}} với một timezone nghiệp vụ **cố định**, ví dụ {{ZoneId.of("Asia/Ho_Chi_Minh")}}. Đừng để mặc định theo JVM, vì server có thể chạy UTC còn người dùng ở múi giờ khác.
- **DST**: cộng {{ChronoUnit.DAYS}} trên {{Instant}} là cộng đúng 24 giờ, còn trên {{ZonedDateTime}} là cộng một ngày lịch và có thể dài 23 hoặc 25 giờ. Chọn theo yêu cầu nghiệp vụ và viết test cho cả hai nếu hệ thống có người dùng ở vùng có DST.

### Biên thời gian: sai một giây là sai hợp đồng
Hãy định nghĩa rõ "quá hạn" là **trước** hay **tại** thời điểm dueDate. Nếu dùng {{isBefore}}, tại đúng mốc dueDate phí vẫn là 0. Test phải phủ ba điểm: trước dueDate một chút, đúng dueDate, sau dueDate một chút. Đây là những case mà test dựa vào {{now}} gần như không thể viết ổn định.

~~~flow
title: Các mốc biên quanh dueDate của phí trễ hạn
dir: TB
b1[1 giây trước dueDate: phí 0] -> b2[Đúng dueDate: phí vẫn 0]
b2 -> b3[1 giây sau dueDate: phí 1 ngày]
b3 -> b4[1 ngày 1 giây sau: phí 2 ngày]
~~~
Chỉ đổi now bằng Clock.fixed là phủ được cả bốn mốc trong vài mili giây, không cần chờ đồng hồ thật.

~~~java
// trong test
LateFeeService s = new LateFeeService(Clock.fixed(dueDate, ZoneOffset.UTC));
assertEquals(0, s.calculateFee(dueDate, 1000));   // đúng mốc: chưa quá hạn
~~~

### Trong Spring Boot
Khai báo một bean {{Clock}} và inject vào service thay vì gọi static:

~~~java
@Configuration
class TimeConfig {
    @Bean Clock clock() { return Clock.systemUTC(); }
}
~~~

Unit test thì tạo service trực tiếp với clock giả, không cần Spring. Với integration test cần cả context dùng chung một clock giả, hãy khai báo trong {{@TestConfiguration}} một bean {{Clock}} **tên khác** và đánh dấu {{@Primary}} (Spring Boot mặc định cấm ghi đè bean cùng tên). Với legacy code chưa inject được, một số đội dùng {{Mockito.mockStatic(...)}} (mockito-inline, mặc định từ Mockito 5) để giả lập phương thức static trả thời gian — nhưng đó là giải pháp tạm: mock static chỉ có hiệu lực trên thread hiện tại, phải đóng đúng lúc ({{try-with-resources}}), dễ vỡ và che giấu thiết kế phụ thuộc ẩn.

### Bẫy production hay gặp
- **Quên truyền clock vào nhánh code khác**: service nhận clock nhưng một helper vẫn gọi {{LocalDate.now()}}. Test xanh vì nhánh đó không chạy, production sai vào nửa đêm.
- **Clock mutable dùng chung giữa các test**: test này advance làm test khác lệch. Tạo clock mới mỗi test, hoặc reset trong {{@BeforeEach}}.
- **Lưu {{LocalDateTime}} vào database**: mất offset, đọc lại ở múi giờ khác bị lệch. Ưu tiên {{Instant}}/{{OffsetDateTime}} với cột {{timestamptz}}.
- **So sánh thời gian bằng {{equals}} sau khi qua database**: {{Instant.now()}} trên JDK 17 có độ phân giải tới micro giây (thậm chí nano), còn cột {{timestamptz}} của PostgreSQL chỉ lưu micro giây, MySQL {{DATETIME}} mặc định chỉ lưu giây. Lưu rồi đọc lại, giá trị bị cắt nên {{equals}} trả false. Dùng clock cố định trong test, hoặc {{truncatedTo(ChronoUnit.MICROS)}} trước khi lưu và so.
- **Test quá phụ thuộc đồng hồ thật ở tầng tích hợp**: với schedule, hãy tách phần "quyết định có chạy không" thành hàm nhận {{clock}}, còn phần trigger framework để integration test riêng.

> Senior tip: khi hệ thống có bug "chỉ lỗi sau 23h" hoặc "chỉ lỗi ngày cuối tháng", gần như luôn là do timezone hoặc do tính ngày bằng {{LocalDate.now()}} không có clock. Một đội trưởng tốt đặt quy ước: **không có {{now()}} không tham số trong domain code**, chỉ có {{clock.instant()}}; review có thể grep là thấy ngay chỗ vi phạm.

### Ví dụ đời thực: phí trễ hạn 10.000/ngày tính nhầm do timezone
Một app fintech tính phí trễ hạn: 10.000/ngày, làm tròn lên (1 ngày 1 phút = 2 ngày phí). Backend viết test bằng {{LocalDate.now()}} và deploy lên staging. Khi test chạy trên CI (múi giờ UTC) thì mọi thứ xanh, nhưng production ở múi giờ Việt Nam (UTC+7) lại **bắt đầu tính phí sớm một ngày** — một số khách thấy bị tính phí ngày thứ 30 thay vì ngày thứ 31. Đội điều tra: test ở staging không phát hiện vì nó cũng chạy theo múi giờ CI, còn production dùng {{LocalDate.now()}} theo timezone JVM. Sau khi đổi sang {{Instant}} + {{Clock}} injection, test được viết lại với ba biên (trước dueDate, đúng dueDate, sau dueDate) và chạy dưới 50 mili giây. Vấn đề không bao giờ tái hiện ở staging nữa.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test code phụ thuộc thời gian thế nào?', tôi sẽ nói: đầu tiên nhận ra {{Instant.now()}} là một dependency ẩn — test không thể kiểm soát được nó. Giải pháp là tiêm {{Clock}} vào service: production truyền {{Clock.systemUTC()}}, test truyền {{Clock.fixed()}} để đóng băng thời gian tại một mốc cố định hoặc {{Clock.offset()}} để dịch chuyển tương đối. Với phí trễ hạn, tôi test ba điểm: một giây trước dueDate (phí 0), đúng dueDate (phí 0), một giây sau (phí 1 ngày). Dùng {{Instant}} cho mốc tuyệt đối vì nó không phụ thuộc timezone. Không bao giờ dùng {{Thread.sleep}} trong unit test — nó làm suite chậm và vẫn flaky dưới tải CI. Trong Spring Boot, khai báo {{@Bean Clock clock()}} là bean và inject; nếu code legacy chưa thể inject, dùng {{Mockito.mockStatic}} trong {{try-with-resources}} nhưng đó là giải pháp tạm thời."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao test code phụ thuộc thời gian?", "{{Clock.fixed}} khác {{Clock.offset}} thế nào?", "Xử lý phí trễ hạn qua DST ra sao?", và đưa một test đang {{Thread.sleep(2000)}} để hỏi cách sửa. Câu trả lời tốt là: inject {{Clock}}, test bằng fixed/offset, phủ ba điểm biên, và dùng Instant cho mốc tuyệt đối. Bài tập dưới đây mô phỏng đúng bài toán phí trễ hạn với clock injection.`,
  exercises: [
    {
      title: 'LateFeeService với Clock: tính phí trễ hạn theo ngày, làm tròn lên',
prompt: `Hoàn thiện {{LateFeeService}} nhận {{Clock}} qua constructor:
 
 - {{calculateFee(dueDate, dailyRate)}}: trả về phí trễ hạn ({{long}}).
   - Nếu thời điểm hiện tại **trước** dueDate **hoặc bằng** dueDate: phí = 0.
   - Nếu **sau** dueDate: số ngày phí = ceiling của tổng giây chênh lệch chia 86400 (công thức: {{(Duration.between(dueDate, now).getSeconds() + 86_399) / 86_400}}).
   - Phí = số ngày * dailyRate.
 - {{daysOverdue(dueDate)}}: trả về số ngày đã quá hạn (0 nếu chưa quá hạn, làm tròn lên như trên).
 
 Test sẽ tạo {{Clock.fixed}} và {{Clock.offset}} với các mốc cố định, nên kết quả phải không phụ thuộc thời gian chạy thật.`,
      starter: `import java.time.*;

class LateFeeService {
    private final Clock clock;

    LateFeeService(Clock clock) {
        this.clock = clock;
    }

    long calculateFee(Instant dueDate, long dailyRate) {
        throw new UnsupportedOperationException("TODO");
    }

    long daysOverdue(Instant dueDate) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final Instant BASE = Instant.parse("2026-03-01T00:00:00Z");
    static Clock at(String instant) { return Clock.fixed(Instant.parse(instant), ZoneOffset.UTC); }
    public static void main(String[] args) {
        check("fee is zero before and at dueDate", () -> {
            LateFeeService s = new LateFeeService(at("2026-02-28T23:59:59Z"));
            eq(0L, s.calculateFee(BASE, 10_000));
            eq(0L, s.daysOverdue(BASE));
            s = new LateFeeService(at("2026-03-01T00:00:00Z"));
            eq(0L, s.calculateFee(BASE, 10_000));
            eq(0L, s.daysOverdue(BASE));
        });
        check("fee rounds up: 1 second after dueDate = 1 day fee", () -> {
            LateFeeService s = new LateFeeService(at("2026-03-01T00:00:01Z"));
            eq(10_000L, s.calculateFee(BASE, 10_000));
            eq(1L, s.daysOverdue(BASE));
        });
        check("fee rounds up: 23 hours after dueDate = 1 day fee", () -> {
            LateFeeService s = new LateFeeService(Clock.offset(at("2026-03-01T00:00:00Z"), Duration.ofHours(23)));
            eq(10_000L, s.calculateFee(BASE, 10_000));
            eq(1L, s.daysOverdue(BASE));
        });
        check("fee exact multiple of 24 hours", () -> {
            LateFeeService s = new LateFeeService(at("2026-03-02T00:00:00Z"));
            eq(10_000L, s.calculateFee(BASE, 10_000));
            eq(1L, s.daysOverdue(BASE));  // 24h = 1 ngày (đúng 1 ngày, không cần làm tròn)
            s = new LateFeeService(at("2026-03-03T00:00:00Z"));
            eq(20_000L, s.calculateFee(BASE, 10_000));
            eq(2L, s.daysOverdue(BASE));  // 48h = 2 ngày
        });
        check("zone of clock does not change instant-based results", () -> {
            Clock tokyo = Clock.fixed(Instant.parse("2026-03-02T00:00:00Z"), ZoneId.of("Asia/Tokyo"));
            LateFeeService s = new LateFeeService(tokyo);
            eq(10_000L, s.calculateFee(BASE, 10_000));
            eq(1L, s.daysOverdue(BASE));
        });
        check("dailyRate can be any positive value", () -> {
            LateFeeService s = new LateFeeService(at("2026-03-02T00:00:00Z"));
            eq(7_500L, s.calculateFee(BASE, 7_500));
            eq(1L, s.daysOverdue(BASE));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;

class LateFeeService {
    private final Clock clock;

    LateFeeService(Clock clock) {
        this.clock = clock;
    }

    long calculateFee(Instant dueDate, long dailyRate) {
        Instant now = clock.instant();
        if (now.isBefore(dueDate) || now.equals(dueDate)) return 0;
        long seconds = Duration.between(dueDate, now).getSeconds();
        long days = (seconds + 86_399) / 86_400;   // ceiling: 1 giây vượt cũng tính 1 ngày
        return days * dailyRate;
    }

    long daysOverdue(Instant dueDate) {
        Instant now = clock.instant();
        if (now.isBefore(dueDate) || now.equals(dueDate)) return 0;
        long seconds = Duration.between(dueDate, now).getSeconds();
        return (seconds + 86_399) / 86_400;
    }
}`,
      hints: [
        'Dùng {{clock.instant()}} để lấy "bây giờ". Kiểm tra {{now.isBefore(dueDate) || now.equals(dueDate)}} để phí 0 tại đúng mốc dueDate.',
        'Số ngày làm tròn lên: lấy {{Duration.between(dueDate, now).getSeconds()}} rồi áp dụng công thức ceiling {{(seconds + 86_399) / 86_400}}. {{toDays()}} chỉ đếm ngày 24h trọn vẹn, nên 1 giây vượt cho 0; công thức ceiling xử lý đúng mọi trường hợp.',
        'Cùng logic cho {{daysOverdue}}; chỉ khác là không nhân dailyRate.',
      ],
      explain: `Bài này cho thấy lợi ích rõ nhất của clock injection: cùng một đoạn code, test kiểm tra được chính xác **một giây trước dueDate**, **đúng dueDate**, và **sau dueDate** mà không cần ngủ. Nếu dùng {{Instant.now()}} bên trong, ba case này gần như không thể viết ổn định.

Lỗi hay gặp:
- Đổi sang {{LocalDateTime}} bằng timezone mặc định của JVM rồi mới cộng ngày và so sánh: cùng một đoạn code cho kết quả khác nhau trên laptop (giờ Việt Nam) và server (UTC).
- Viết điều kiện phí 0 là {{!now.isAfter(dueDate)}}: trông tương đương {{isBefore || equals}} nhưng tại **đúng** mốc dueDate, {{isAfter}} trả false nên phí vẫn 0 — đúng quy ước. Nhưng nếu nhầm dùng {{now.isBefore(dueDate)}} (bỏ sót equals) thì đúng mốc dueDate sẽ bị tính phí 1 ngày — lệch một tích tắc so với hợp đồng. Chỉ test biên "đúng mốc dueDate" mới bắt được lỗi này.
- Tính ngày làm tròn lên bằng {{toDays() + 1}}: tại đúng 24 giờ (1 ngày trọn), {{toDays()}} trả 1, cộng 1 ra 2 — sai quy ước "1 ngày trọn = 1 ngày phí". Phải dùng ceiling của tổng giây: {{(seconds + 86_399) / 86_400}}.
- Cộng ngày bằng {{86_400_000}} mili giây: đúng với Instant nhưng sai với {{ZonedDateTime}} qua DST. Dùng API thời gian thay vì số học tay.

Trong Spring Boot, hãy khai báo {{Clock}} là bean và inject; đừng gọi {{Clock.systemUTC()}} rải rác trong service, vì như vậy lại quay về dependency ẩn.`,
    },
  ],
  check: [
    {
      q: 'Vì sao test dùng {{Thread.sleep(2000)}} để chờ quá hạn là lựa chọn tồi?',
      options: [
        'Vì sleep làm hỏng đồng hồ hệ thống',
        'Vì sleep luôn ném InterruptedException',
        'Vì test chậm, vẫn flaky dưới tải, và không kiểm tra được mốc biên chính xác',
        'Vì Java không cho sleep trong test',
      ],
      answer: 2,
      explain: `Sleep làm suite chậm và chỉ "hy vọng" thời gian trôi đủ: trên CI tải cao, thread có thể thức dậy muộn hơn nhiều so với 2 giây, còn dueDate có thể hết hạn sớm/muộn hơn dự kiến một chút tuỳ lúc test tạo nó — kết quả lúc xanh lúc đỏ. Nó cũng không cho phép kiểm tra chính xác thời điểm một giây sau dueDate. Sleep không làm hỏng đồng hồ, chỉ ném InterruptedException khi bị ngắt (có thể khai báo), và hoàn toàn hợp lệ về mặt ngôn ngữ — vấn đề là độ tin cậy và tốc độ.`,
    },
    {
      q: '{{Clock.offset(clock, Duration.ofHours(23))}} khác {{Clock.fixed(instant, zone)}} ở điểm nào?',
      options: [
        'Offset trả về thời điểm của clock nền cộng thêm 23 giờ; fixed luôn trả đúng một instant cố định',
        'Offset chỉ dùng được với timezone UTC',
        'Fixed tự chạy theo thời gian thật, offset thì đứng yên',
        'Không khác gì, cả hai đều đứng yên',
      ],
      answer: 0,
      explain: `{{Clock.offset}} bọc một clock khác và dịch kết quả thêm một khoảng, nên nếu clock nền là system thì nó vẫn chạy; nếu nền là fixed thì nó đứng yên tại instant cộng offset. {{Clock.fixed}} luôn trả cùng một instant. Offset không bị giới hạn ở UTC, và fixed không tự chạy — đó là đặc điểm của {{Clock.systemUTC}}.`,
    },
    {
      q: 'Nghiệp vụ "phí trễ hạn 10.000/ngày, làm tròn lên (1 ngày 1 phút = 2 ngày)". dueDate = 01/03 00:00 UTC. Lúc 02/03 00:00:01 UTC phí là bao nhiêu?',
      options: [
        '10.000',
        '20.000',
        '30.000',
        '0',
      ],
      answer: 1,
      explain: `01/03 00:00 đến 02/03 00:00 là đúng 1 ngày (24h). Vượt thêm 1 giây -> làm tròn lên thành 2 ngày phí. 2 * 10.000 = 20.000. Đáp án 10.000 là quên làm tròn lên; 30.000 là nhầm 2 ngày trọn + 1; 0 là nhầm dueDate exclusive.`,
    },
  ],
  related: ['testing-005', 'testing-010'],
  tags: ['Clock', 'time', 'flaky test', 'Instant', 'timezone', 'late fee'],
},
{
  id: 'lesson-testing-015',
  track: 'testing',
  order: 15,
  title: 'Test double cho code bất đồng bộ: fake executor, stub future, mock callback',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu tại sao test code async (CompletableFuture, ExecutorService, callback) lại khó và flaky khi dùng sleep/latch',
    'Viết fake Executor chạy task ngay lập tức (inline) để test deterministic, không cần chờ',
    'Dùng stub CompletableFuture cho dependency async, mock callback để verify interaction',
  ],
  body: `**Tóm tắt:** Code bất đồng bộ (async) dùng CompletableFuture, ExecutorService, hay callback thường khiến test phải dùng Thread.sleep, CountDownLatch, hoặc Awaitility — dẫn đến test chậm, flaky, và khó kiểm tra các kịch báo lỗi/timeout. Giải pháp là tiêm Executor (hoặc ScheduledExecutorService) vào service, trong test dùng fake executor chạy task ngay trên thread hiện tại (inline), stub future cho dependency, và mock callback để verify đúng tham số. Cách này biến test async thành test sync, chạy trong vài mili giây, kiểm soát được mọi luồng.
  
### Vì sao test code async khó
Một service điển hình gọi API bên ngoài rồi xử lý kết quả:
  
~~~java
class OrderService {
    private final HttpClient http;
    private final ExecutorService executor;
  
    OrderService(HttpClient http, ExecutorService executor) {
        this.http = http;
        this.executor = executor;
    }
  
    CompletableFuture<Order> fetchOrderAsync(String id) {
        return CompletableFuture.supplyAsync(() -> http.getOrder(id), executor)
                .thenApply(this::enrich)
                .exceptionally(ex -> fallbackOrder(id));
    }
}
~~~
  
Test thường làm một trong ba cách sai:
1. **Thread.sleep(1000)** — chậm, flaky (CI tải cao thread chậm hơn), không bao giờ biết chờ bao lâu là đủ.
2. **CountDownLatch/Awaitility** — phức tạp, vẫn phải chờ thật, khó test exception path.
3. **Chạy thật executor** — test phụ thuộc thread pool, thứ tự chạy không deterministic, race condition khi assert.

Cốt lõi: **Executor là dependency** như Clock, Database, HTTP client. Tiêm nó vào, test thay bằng fake chạy ngay.

### Fake Executor: chạy task ngay lập tức (inline executor)
Thay vì submit vào thread pool, fake executor thực thi Runnable/Callable ngay trong thread gọi:
  
~~~java
class InlineExecutor implements Executor {
    @Override public void execute(Runnable command) {
        command.run();   // chạy ngay, không tạo thread mới
    }
}
~~~

~~~flow
title: Luồng test async với fake executor
dir: TB
svc[Service] -> exec{Executor}
exec -> real[Thread pool thật]: production
exec -> fake[InlineExecutor]: test
fake -> cf[CompletableFuture.thenApplyAsync]
cf -> enrich[enrich()]
cf -> handle[handle(): success/error]
enrich -> cb[Callback.onSuccess]
handle -> cb
handle -> cbErr[Callback.onError]: lỗi
~~~

Với CompletableFuture.supplyAsync, cần ExecutorService. Có thể tự viết wrapper delegate tới InlineExecutor (gọi command.run() trực tiếp trong delegate). Khi test dùng fake này, **toàn bộ chuỗi async chạy tuần tự trong một thread** — deterministic, không race, exception ném ra ngay cho test bắt.

Lưu ý: fake executor **không mô phỏng được** hành vi song song thực sự (race, deadlock, thread safety). Những bug đó phải bắt bằng integration test (Testcontainers, stress test) hoặc code review. Fake executor chỉ để test *logic nghiệp vụ* trong callback/thenApply/handle.

### Stub CompletableFuture cho dependency async
Khi service phụ thuộc một client async (HTTP, gRPC, Kafka producer), test không nên khởi động server thật. Thay vào đó, **stub future** trả về kết quả định trước:
  
~~~java
CompletableFuture<Order> stubSuccess(Order order) {
    return CompletableFuture.completedFuture(order);
}
  
CompletableFuture<Order> stubFailure(Throwable ex) {
    CompletableFuture<Order> f = new CompletableFuture<>();
    f.completeExceptionally(ex);
    return f;
}
~~~
  
Service nhận future này, chain thenApply/handle — logic xử lý thành công/thất bại được test mà không cần network.

### Mock callback để verify interaction
Khi service dùng callback (Consumer, BiConsumer, interface tự định nghĩa) thay vì trả future, hãy dùng **mock callback** (spy viết tay) để ghi lại lời gọi:
  
~~~java
class RecordingCallback<T> implements Consumer<T> {
    private final List<T> calls = new ArrayList<>();
    private final List<Throwable> errors = new ArrayList<>();
  
    @Override public void accept(T t) { calls.add(t); }
    void onError(Throwable t) { errors.add(t); }
  
    List<T> calls() { return calls; }
    List<Throwable> errors() { return errors; }
}
~~~
  
Test verify: callback được gọi đúng một lần, với đúng tham số, hoặc onError được gọi khi future thất bại.

### Kịch bản test đầy đủ
Với fake executor + stub future + mock callback, một test có thể cover:
- **Happy path**: stub future thành công → verify callback nhận kết quả đúng, enrichment đúng.
- **Error path**: stub future thất bại → verify fallback logic, callback không được gọi / onError được gọi.
- **Timeout path**: (nếu service có timeout) fake executor không mô phỏng được timeout thật; dùng integration test cho phần này.
- **Cancellation**: stub future chưa hoàn thành, service cancel → verify cleanup.

### Bẫy production hay gặp
- **Quên tiêm executor vào ScheduledExecutorService** cho scheduled job: test không thể advance time. Hãy tiêm cả ScheduledExecutorService, test dùng fake cho phép advance (xem bài 016).
- **Dùng ForkJoinPool.commonPool()** ngầm trong CompletableFuture (không truyền executor): test không thể thay fake. Luôn truyền executor tường minh.
- **Fake executor che bug thread-safety**: service dùng shared state không thread-safe, fake chạy tuần tự nên test pass, production multi-thread thì crash. Code review và integration test bắt buộc.
- **Stub future phải completeExceptionally(Throwable)**: nếu stub lỡ trả future chưa complete thì handle/whenComplete chưa kích hoạt, còn completeExceptionally(null) ném NPE ngay khi stub. Test phải cover cả success và failure.
- **Callback giữ reference lớn**: mock callback lưu toàn bộ object lớn làm test OOM. Chỉ lưu field cần verify, hoặc dùng weak reference.

> Senior tip: quy ước team: **mọi class dùng CompletableFuture.supplyAsync phải nhận Executor/ExecutorService qua constructor**. Cấm dùng commonPool. Review grep "supplyAsync(" không có executor là đỏ. Test async sau đó chỉ là test sync với fake executor — nhanh, deterministic, dễ debug.

### Ví dụ đời thực: payment service async timeout production
Một PaymentService gọi ngân hàng async với CompletableFuture, timeout 5 giây. Test dùng Awaitility chờ 6 giây — CI đôi khi pass đôi khi fail vì GC pause. Team đổi: tiêm ExecutorService, test dùng InlineExecutor, stub future trả về future đã completeExceptionally(new TimeoutException()) để mô phỏng timeout. Test chạy 50ms, cover được cả happy path, error path, timeout path. Bug "timeout không rollback transaction" bị bắt ngay ở unit test thay vì chờ production.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test async code thế nào?', tôi nói: đầu tiên nhận ra Executor là dependency ẩn. Tiêm ExecutorService vào service, production dùng thread pool, test dùng InlineExecutor (chạy task ngay trên thread gọi). Dependency async (HTTP client, Kafka) thì stub CompletableFuture: completedFuture cho success, completeExceptionally cho error. Callback thì dùng mock callback ghi lại lời gọi. Cách này biến test async thành sync, chạy vài mili giây, không flaky. Bug thread-safety (race, shared state) thì fake executor không bắt được — cần integration test hoặc stress test riêng."

### Liên hệ phỏng vấn
Interviewer hỏi: "Service của bạn dùng CompletableFuture gọi API bên ngoài, test thế nào?", "Tại sao không dùng Thread.sleep trong test async?", "Executor là dependency như thế nào?". Trả lời: tiêm Executor, test dùng InlineExecutor, stub future, mock callback. Giải thích sleep làm test chậm/flaky, không kiểm soát được timing. Nêu rõ fake executor không bắt được race condition — cần integration test cho đó.
`,
  exercises: [
    {
      title: 'Fake executor, stub future, mock callback cho AsyncOrderService',
      prompt: `Cho sẵn interface {{HttpClient}}, {{Order}}, {{OrderCallback}}, class {{AsyncOrderService}}. Hãy hoàn thiện:
  
1. {{InlineExecutor}} implements {{Executor}}: {{execute}} chạy command ngay lập tức.
2. {{StubHttpClient}}: cho phép cấu hình future thành công hoặc thất bại cho mỗi orderId. {{getOrderAsync}} trả future đã cấu hình, mặc định trả future failed "not configured".
3. {{RecordingCallback}} implements {{OrderCallback}}: ghi lại {{onSuccess}} và {{onError}} calls; cung cấp {{successes()}} và {{errors()}} trả bản sao list.
4. {{AsyncOrderService.fetchAndProcess}}: dùng {{executor}} để chạy async, chain {{thenApply}} enrich, {{handle}} error -> fallback, cuối gọi callback.
  
Test sẽ dùng fake executor để chạy deterministic, stub future cho success/failure, mock callback verify interaction.`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.function.*;
  
interface HttpClient {
    CompletableFuture<Order> getOrderAsync(String orderId);
}
  
record Order(String id, String customer, long amount) {}
  
interface OrderCallback {
    void onSuccess(Order order);
    void onError(String orderId, Throwable error);
}
  
class InlineExecutor implements Executor {
    @Override public void execute(Runnable command) {
        throw new UnsupportedOperationException("TODO");
    }
}
  
class StubHttpClient implements HttpClient {
    private final Map<String, CompletableFuture<Order>> successCases = new HashMap<>();
    private final Map<String, Throwable> failureCases = new HashMap<>();
  
    StubHttpClient success(String orderId, Order order) {
        successCases.put(orderId, CompletableFuture.completedFuture(order));
        return this;
    }
  
    StubHttpClient failure(String orderId, Throwable error) {
        failureCases.put(orderId, error);
        return this;
    }
  
    @Override public CompletableFuture<Order> getOrderAsync(String orderId) {
        throw new UnsupportedOperationException("TODO");
    }
}
  
class RecordingCallback implements OrderCallback {
    private final List<Order> successes = new ArrayList<>();
    private final List<CallbackError> errors = new ArrayList<>();
  
    record CallbackError(String orderId, Throwable error) {}
  
    @Override public void onSuccess(Order order) {
        throw new UnsupportedOperationException("TODO");
    }
  
    @Override public void onError(String orderId, Throwable error) {
        throw new UnsupportedOperationException("TODO");
    }
  
    List<Order> successes() { throw new UnsupportedOperationException("TODO"); }
    List<CallbackError> errors() { throw new UnsupportedOperationException("TODO"); }
}
  
class AsyncOrderService {
    private final HttpClient http;
    private final Executor executor;

    AsyncOrderService(HttpClient http, Executor executor) {
        this.http = http;
        this.executor = executor;
    }

    void fetchAndProcess(String orderId, OrderCallback callback) {
        throw new UnsupportedOperationException("TODO");
    }
  
    private Order enrich(Order order) {
        return new Order(order.id(), order.customer() + " (enriched)", order.amount() * 2);
    }
  
    private Order fallback(String orderId) {
        return new Order(orderId, "fallback", 0);
    }
}`,
      tests: `import java.util.*;
import java.util.concurrent.*;
import java.util.function.*;
  
public class Main {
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
        check("inline executor runs task immediately on calling thread", () -> {
            InlineExecutor exec = new InlineExecutor();
            List<String> order = new ArrayList<>();
            exec.execute(() -> order.add("running"));
            eq(List.of("running"), order);
        });
  
        check("stub http client returns configured success future", () -> {
            Order order = new Order("O1", "An", 1000);
            StubHttpClient http = new StubHttpClient().success("O1", order);
            CompletableFuture<Order> f = http.getOrderAsync("O1");
            eq(true, f.isDone());
            eq(order, f.join());
        });
  
        check("stub http client returns configured failure future", () -> {
            StubHttpClient http = new StubHttpClient().failure("O2", new RuntimeException("network down"));
            CompletableFuture<Order> f = http.getOrderAsync("O2");
            eq(true, f.isCompletedExceptionally());
            try { f.join(); throw new AssertionError("should throw"); }
            catch (CompletionException e) { eq("network down", e.getCause().getMessage()); }
        });
  
        check("recording callback records success and error separately", () -> {
            RecordingCallback cb = new RecordingCallback();
            Order o1 = new Order("O1", "A", 100);
            cb.onSuccess(o1);
            cb.onError("O2", new IllegalStateException("fail"));
            eq(List.of(o1), cb.successes());
            eq(1, cb.errors().size());
            eq("O2", cb.errors().get(0).orderId());
            // verify returned lists are copies
            cb.successes().clear();
            eq(1, cb.successes().size());
        });
  
        check("async service happy path: enrich and call onSuccess", () -> {
            InlineExecutor exec = new InlineExecutor();
            Order raw = new Order("O1", "An", 1000);
            StubHttpClient http = new StubHttpClient().success("O1", raw);
            RecordingCallback cb = new RecordingCallback();
            AsyncOrderService svc = new AsyncOrderService(http, exec);
            svc.fetchAndProcess("O1", cb);
            // with inline executor, everything runs synchronously
            eq(1, cb.successes().size());
            Order enriched = cb.successes().get(0);
            eq("O1", enriched.id());
            eq("An (enriched)", enriched.customer());
            eq(2000L, enriched.amount());
            eq(0, cb.errors().size());
        });
  
        check("async service error path: fallback and call onError", () -> {
            InlineExecutor exec = new InlineExecutor();
            StubHttpClient http = new StubHttpClient().failure("O2", new RuntimeException("timeout"));
            RecordingCallback cb = new RecordingCallback();
            AsyncOrderService svc = new AsyncOrderService(http, exec);
            svc.fetchAndProcess("O2", cb);
            eq(1, cb.errors().size());
            eq("O2", cb.errors().get(0).orderId());
            eq("timeout", cb.errors().get(0).error().getMessage());
            // fallback should NOT call onSuccess
            eq(0, cb.successes().size());
        });
  
        check("async service unknown orderId uses default failed future", () -> {
            InlineExecutor exec = new InlineExecutor();
            StubHttpClient http = new StubHttpClient(); // no config
            RecordingCallback cb = new RecordingCallback();
            AsyncOrderService svc = new AsyncOrderService(http, exec);
            svc.fetchAndProcess("O99", cb);
            eq(1, cb.errors().size());
            eq("O99", cb.errors().get(0).orderId());
        });
  
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.function.*;
  
interface HttpClient {
    CompletableFuture<Order> getOrderAsync(String orderId);
}
  
record Order(String id, String customer, long amount) {}
  
interface OrderCallback {
    void onSuccess(Order order);
    void onError(String orderId, Throwable error);
}
  
class InlineExecutor implements Executor {
    @Override public void execute(Runnable command) {
        command.run();
    }
}
  
class StubHttpClient implements HttpClient {
    private final Map<String, CompletableFuture<Order>> successCases = new HashMap<>();
    private final Map<String, Throwable> failureCases = new HashMap<>();
  
    StubHttpClient success(String orderId, Order order) {
        successCases.put(orderId, CompletableFuture.completedFuture(order));
        return this;
    }
  
    StubHttpClient failure(String orderId, Throwable error) {
        failureCases.put(orderId, error);
        return this;
    }
  
    @Override public CompletableFuture<Order> getOrderAsync(String orderId) {
        if (successCases.containsKey(orderId)) return successCases.get(orderId);
        if (failureCases.containsKey(orderId)) {
            CompletableFuture<Order> f = new CompletableFuture<>();
            f.completeExceptionally(failureCases.get(orderId));
            return f;
        }
        CompletableFuture<Order> f = new CompletableFuture<>();
        f.completeExceptionally(new IllegalStateException("not configured: " + orderId));
        return f;
    }
}
  
class RecordingCallback implements OrderCallback {
    private final List<Order> successes = new ArrayList<>();
    private final List<CallbackError> errors = new ArrayList<>();
  
    record CallbackError(String orderId, Throwable error) {}
  
    @Override public void onSuccess(Order order) {
        successes.add(order);
    }
  
    @Override public void onError(String orderId, Throwable error) {
        errors.add(new CallbackError(orderId, error));
    }
  
    List<Order> successes() { return new ArrayList<>(successes); }
    List<CallbackError> errors() { return new ArrayList<>(errors); }
}
  
class AsyncOrderService {
    private final HttpClient http;
    private final Executor executor;

    AsyncOrderService(HttpClient http, Executor executor) {
        this.http = http;
        this.executor = executor;
    }

    void fetchAndProcess(String orderId, OrderCallback callback) {
        http.getOrderAsync(orderId)
            .thenApplyAsync(this::enrich, executor)
            .handleAsync((order, ex) -> {
                Throwable real = ex == null ? null
                        : (ex instanceof CompletionException ? ex.getCause() : ex);
                if (real != null) {
                    callback.onError(orderId, real);
                    return fallback(orderId);
                }
                callback.onSuccess(order);
                return order;
            }, executor);
    }
  
    private Order enrich(Order order) {
        return new Order(order.id(), order.customer() + " (enriched)", order.amount() * 2);
    }
  
    private Order fallback(String orderId) {
        return new Order(orderId, "fallback", 0);
    }
}`,
      hints: [
        'InlineExecutor: {{execute}} chỉ cần {{command.run()}}.',
        'StubHttpClient: {{getOrderAsync}} kiểm tra successCases trước, rồi failureCases, cuối trả future failed mặc định. Dùng {{CompletableFuture.completedFuture}} cho success, {{new CompletableFuture<>().completeExceptionally}} cho failure.',
        'RecordingCallback: {{onSuccess}} add vào {{successes}}, {{onError}} add {{CallbackError}} vào {{errors}}. Getter trả {{new ArrayList<>(...))}} để bảo vệ state.',
        'AsyncOrderService: dùng {{thenApplyAsync(enrich, executor)}} để enrich chạy trên executor, rồi {{handleAsync}} để xử lý cả success lẫn error. Trong handle: nếu ex != null -> callback.onError + return fallback; ngược lại callback.onSuccess + return order.',
      ],
      explain: `Bài tập này minh hoạ cách **biến test async thành sync** bằng ba kỹ thuật:
  
1. **Fake Executor (InlineExecutor)**: chạy task ngay lập tức. {{CompletableFuture.thenApplyAsync}} với executor này sẽ thực thi callback ngay trong thread hiện tại, khiến toàn bộ chain chạy tuần tự — deterministic, exception ném ra ngay, không cần latch/sleep.
2. **Stub Future**: {{StubHttpClient}} trả về {{CompletableFuture.completedFuture}} (success) hoặc future {{completeExceptionally}} (error). Service chain {{handleAsync}} xử lý cả hai nhánh, logic fallback được test mà không cần network.
3. **Mock Callback (RecordingCallback)**: ghi lại {{onSuccess}} và {{onError}} riêng biệt. Test verify interaction: success path gọi onSuccess đúng enriched order, error path gọi onError đúng orderId + error, fallback không gọi onSuccess.
  
Lưu ý quan trọng: **fake executor KHÔNG mô phỏng được race condition, thread safety, hay deadlock**. Nếu service dùng shared mutable state, fake executor sẽ che bug đó. Luôn kết hợp: unit test với fake executor cho logic nghiệp vụ + integration test (Testcontainers, stress test) cho thread safety.
  
Lỗi hay gặp:
- Quên truyền executor vào {{thenApplyAsync}}/{{handleAsync}} -> dùng commonPool, test không deterministic.
- Stub future không {{completeExceptionally}} đúng -> {{handle}} không bắt được error.
- Callback trả list nội bộ -> test vô tình clear làm mất dữ liệu verify.
- Service không handle exception trong callback -> exception bị nuốt, test pass giả.`,
    },
  ],
  check: [
    {
      q: 'Tại sao dùng {{InlineExecutor}} trong test async thay vì thread pool thật?',
      options: [
        'Vì thread pool thật không hỗ trợ CompletableFuture',
        'Vì InlineExecutor chạy task ngay lập tức, biến test async thành sync — deterministic, nhanh, exception ném ra ngay',
        'Vì InlineExecutor mô phỏng được race condition tốt hơn',
        'Vì CompletableFuture bắt buộc dùng InlineExecutor',
      ],
      answer: 1,
      explain: 'InlineExecutor.execute(command) gọi command.run() ngay trên thread gọi. Với thenApplyAsync/handleAsync dùng executor này, toàn bộ chain chạy tuần tự trong một thread — deterministic, chạy trong vài mili giây, exception không bị nuốt. Thread pool thật thì test phụ thuộc scheduling, race, và phải chờ (sleep/latch). (C) sai vì inline executor KHÔNG mô phỏng được race — đó là giới hạn của nó.',
    },
    {
      q: 'Stub CompletableFuture cho error path cần làm gì?',
      options: [
        'Trả về null',
        'Tạo new CompletableFuture<>() và gọi completeExceptionally(throwable)',
        'Gọi complete(null)',
        'Ném exception ngay trong method stub',
      ],
      answer: 1,
      explain: 'CompletableFuture xử lý error qua completeExceptionally. Trả null hoặc complete(null) được coi là success với giá trị null. Ném exception trong method stub làm test fail trước khi service kịp chain handleAsync. Chỉ completeExceptionally mới làm future.isCompletedExceptionally() = true và trigger handle/whenComplete.',
    },
    {
      q: 'Fake executor KHÔNG bắt được loại bug nào?',
      options: [
        'Logic enrichment sai',
        'Fallback không được gọi khi error',
        'Race condition trên shared mutable state',
        'Callback onError nhận sai tham số',
      ],
      answer: 2,
      explain: 'Fake executor chạy task tuần tự trên một thread, nên mọi truy cập shared state đều tuần tự — race condition không xảy ra. Bug thread-safety (race, visibility, deadlock) chỉ lộ ra khi chạy thật multi-thread. Unit test với fake executor test logic nghiệp vụ; integration/stress test test thread safety.',
    },
  ],
  related: ['testing-001', 'testing-008', 'testing-016'],
  tags: ['test double', 'async', 'CompletableFuture', 'Executor', 'fake', 'stub', 'callback', 'inline executor'],
},
{
  id: 'lesson-testing-016',
  track: 'testing',
  order: 16,
  title: 'Test scheduled job và retry backoff bằng MutableClock: advance thời gian trong test',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu tại sao scheduled job (cron, @Scheduled) và retry backoff (exponential backoff) khó test khi phụ thuộc thời gian thật',
    'Viết MutableClock cho phép test advance thời gian tùy ý (giây, phút, giờ, ngày) trong một test',
    'Test scheduled cleanup job: seed data, advance clock, verify job dọn đúng batch',
    'Test retry backoff: advance clock theo cấp số nhân, verify retry đúng số lần và đúng delay',
  ],
  body: `**Tóm tắt:** Scheduled job (dọn token hết hạn, gửi báo cáo hàng ngày, sync dữ liệu) và retry logic với exponential backoff đều phụ thuộc thời gian: "chạy mỗi 1 giờ", "thử lại sau 1s, 2s, 4s, 8s". Test dùng Thread.sleep sẽ chậm (phải chờ thật), flaky (CI tải cao), và không thể kiểm tra chính xác mốc. Giải pháp: tiêm Clock vào scheduler/retry service, test dùng MutableClock (kế thừa java.time.Clock, giữ AtomicReference<Instant>) để advance thời gian tức thì — test toàn bộ vòng đời job trong mili giây.
  
### Vấn đề: scheduled job và retry backoff
Hai pattern phổ biến dùng thời gian:
  
1. **Scheduled job**: chạy định kỳ (cron, fixedDelay, fixedRate). Ví dụ: dọn token hết hạn mỗi giờ, gửi báo cáo 0h hàng ngày.
2. **Retry với backoff**: gọi service bên ngoài, nếu thất bại thì chờ 1s, 2s, 4s, 8s... (exponential backoff) rồi thử lại, tối đa N lần.
  
Cả hai đều đọc "bây giờ" để quyết định: *có nên chạy job không?*, *đã đến lúc retry chưa?*. Nếu đọc {{Instant.now()}} hoặc {{System.currentTimeMillis()}} trực tiếp, test buộc phải chờ thật.
  
### MutableClock:_clock có thể advance
{{java.time.Clock}} là abstract class, có thể extend để tự điều khiển thời gian:
  
~~~java
class MutableClock extends Clock {
    private final AtomicReference<Instant> instant;
    private final ZoneId zone;
  
    MutableClock(Instant start, ZoneId zone) {
        this.instant = new AtomicReference<>(start);
        this.zone = zone;
    }
  
    @Override public ZoneId getZone() { return zone; }
    @Override public Instant instant() { return instant.get(); }
    @Override public Clock withZone(ZoneId zone) { return new MutableClock(instant.get(), zone); }
  
    void advance(Duration d) { instant.updateAndGet(i -> i.plus(d)); }
    void setInstant(Instant i) { instant.set(i); }
}
~~~

~~~flow
title: Luồng advance MutableClock trong test
dir: TB
start[MutableClock(start = 0h)] -> svc[Job/Service đọc clock.instant()]
svc -> t0[Instant = 0h]: đọc lần đầu
t0 -> act1[Chạy job batch 1]
act1 -> adv1[test gọi advance(1h)]
adv1 -> t1[Instant = 1h]
t1 -> svc: đọc lại
svc -> act2[Chạy job batch 2]
adv1 -> t2[test gọi advance(8h): backoff]
t2 -> svc: đọc lại
svc -> act3[Thử lại ngay]
act3 -> result[Kết quả xác định, không sleep]
~~~

Production dùng {{Clock.systemUTC()}}; test tạo {{MutableClock}} rồi gọi {{advance()}} để nhảy thời gian. Vì dùng {{AtomicReference}}, an toàn nếu scheduler chạy trên thread riêng (test vẫn advance từ main thread).

### Test scheduled cleanup job
Service dọn token hết hạn:
  
~~~java
class TokenCleanupJob {
    private final TokenRepository repo;
    private final Clock clock;
  
    TokenCleanupJob(TokenRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }
  
    int cleanup() {
        return repo.deleteExpiredBefore(clock.instant());
    }
}
~~~
  
Test:
1. Seed repo: token A (expired hôm qua), B (còn hạn 5 ngày), C (còn hạn 30 ngày).
2. MutableClock start tại hôm nay 00:00.
3. Gọi cleanup() -> deleted = 1 (chỉ A).
4. clock.advance(10 days) -> now = ngày 10.
5. Gọi cleanup() -> deleted = 1 (B hết hạn ngày 5, C vẫn còn).
6. Verify C vẫn tồn tại.
  
Toàn bộ vòng đời job test trong vài mili giây, không sleep.

### Test retry exponential backoff
Retry service:
  
~~~java
class RetryService {
    private final RemoteClient client;
    private final Clock clock;
    private final int maxRetries;
  
    RetryService(RemoteClient client, Clock clock, int maxRetries) { ... }
  
    String callWithRetry(String input) {
        int attempt = 0;
        while (true) {
            try { return client.call(input); }
            catch (RemoteException ex) {
                if (++attempt >= maxRetries) throw ex;
                long delay = (1L << (attempt - 1)) * 1000; // 1s, 2s, 4s, 8s...
                Instant nextRetry = clock.instant().plusMillis(delay);
                // busy-wait hoặc sleep cho đến nextRetry (giản lược)
                while (clock.instant().isBefore(nextRetry)) { /* spin */ }
            }
        }
    }
}
~~~
  
Test với MutableClock:
1. Stub client fail 3 lần, lần 4 success.
2. clock.advance(1s) -> verify retry 1.
3. clock.advance(2s) -> verify retry 2.
4. clock.advance(4s) -> verify retry 3.
4. clock.advance(8s) -> verify retry 4 success.
Test kiểm soát được chính xác delay giữa các lần retry, không sleep 15 giây.

### Kết hợp với ScheduledExecutorService
Nếu dùng Spring {{@Scheduled}} hoặc {{ScheduledExecutorService}}, hãy tiêm cả ScheduledExecutorService. Test dùng fake scheduler cho phép trigger job thủ công:
  
~~~java
abstract class ManualScheduler implements ScheduledExecutorService {
    private final List<Runnable> tasks = new ArrayList<>();
    private final Clock clock;
  
    ManualScheduler(Clock clock) { this.clock = clock; }
  
    @Override public ScheduledFuture<?> scheduleAtFixedRate(Runnable command, long initialDelay, long period, TimeUnit unit) {
        tasks.add(command);
        return new DummyFuture();
    }
  
    void triggerAll() { tasks.forEach(Runnable::run); }
}
~~~
  
Test: setup job, clock.advance, scheduler.triggerAll(), verify job chạy với thời gian mới.

### Bẫy production hay gặp
- **MutableClock dùng chung giữa test**: test A advance 10 ngày, test B thấy clock đã 10 ngày -> flaky. Mỗi test tự tạo instance mới.
- **Quên tiêm Clock vào helper/internal class**: scheduled job có clock nhưng helper tính nextRunTime dùng {{Instant.now()}}. Test pass (helper không chạy), production sai. Grep {{\.now\(\)}} trong domain code.
- **Retry spin-wait tiêu tốn CPU**: production không nên busy-wait; dùng {{ScheduledExecutorService.schedule}} hoặc {{Thread.sleep}} với interrupt handling. Test vẫn dùng MutableClock để verify logic tính delay.
- **Scheduled job chạy song song với test**: nếu job chạy trên thread pool thật, test advance clock có thể race với job đang chạy. Dùng fake scheduler (trigger thủ công) hoặc {{@Transactional}} isolation.
- **Timezone trong scheduled job**: job "chạy 0h hàng ngày" theo múi giờ nào? Server UTC, user Việt Nam. Dùng ZonedDateTime với ZoneId cố định + Clock injection.

> Senior tip: hãy viết **ArchUnit rule** cấm {{Thread.sleep}}, {{ScheduledExecutorService.scheduleAtFixedRate}} trực tiếp trong domain code, bắt buộc tiêm Clock và Scheduler. Khi review PR, grep "sleep\|scheduleAtFixedRate\|@Scheduled" là thấy ngay vi phạm. Một team trưởng giỏi coi scheduled job test được bằng MutableClock là tiêu chí "senior" — nó tách được logic business khỏi framework scheduling.

### Ví dụ đời thực: cleanup job không chạy do DST
Một job dọn session hết hạn chạy 02:00 hàng ngày (cron "0 2 * * *"). Ngày 29/3 (chuyển DST tại châu Âu), đồng hồ nhảy từ 02:00 sang 03:00 — 02:00 không tồn tại. Spring cron (dựa trên system timezone) bỏ qua lần chạy đó. Session hết hạn tích lũy 24h, DB đầy, service down. Team fix: đổi sang tiêm Clock + ZoneId, test dùng MutableClock advance qua ngày DST gap, verify job vẫn chạy (logic tính nextRun dùng ZonedDateTime.ofInstant(clock.instant(), zone) tự handle gap). Bug không tái diễn.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test scheduled job/retry backoff thế nào?', tôi nói: tiêm Clock vào job/retry service. Test dùng MutableClock (extend java.time.Clock, AtomicReference<Instant>, có advance(Duration)). Scheduled job: seed data, advance clock theo chu kỳ (1h, 1 ngày), gọi job thủ công (fake scheduler), verify dọn đúng batch. Retry backoff: stub client fail N-1 lần, advance clock theo exponential delay (1s, 2s, 4s...), verify retry đúng số lần và delay. Cách này test toàn bộ vòng đời trong mili giây, không sleep, deterministic. Lưu ý: MutableClock không thay thế integration test cho thread-safety và framework scheduling."

### Liên hệ phỏng vấn
Interviewer hỏi: "Hệ thống có job dọn dẹp chạy 0h hàng ngày, test thế nào?", "Retry exponential backoff 1s-2s-4s-8s, test không sleep thế nào?", "DST làm scheduled job bị bỏ qua, xử lý ra sao?". Trả lời: tiêm Clock + MutableClock.advance, fake scheduler trigger thủ công, test advance qua DST gap verify job vẫn chạy. Nêu rõ không dùng Thread.sleep, không phụ thuộc framework scheduler trong unit test.
`,
  exercises: [
    {
      title: 'MutableClock, TokenCleanupJob, RetryService với exponential backoff',
      prompt: `Cho sẵn interface {{TokenRepository}}, {{RemoteClient}}, class {{MutableClock}} (đã có sẵn advance/setInstant). Hãy hoàn thiện:
  
1. {{TokenCleanupJob}}: nhận {{TokenRepository}} và {{Clock}}. {{cleanup()}} gọi {{repo.deleteExpiredBefore(clock.instant())}}.
2. {{RetryService}}: nhận {{RemoteClient}}, {{Clock}}, {{maxRetries}}. {{callWithRetry(input)}}:
   - Gọi {{client.call(input)}}, nếu success trả kết quả.
   - Nếu {{RemoteException}}, tính delay = {{(1L << (attempt - 1)) * 1000}} ms (attempt 1->1s, 2->2s, 3->4s...).
   - Dùng busy-wait trên {{clock}} (xem code block dưới).
   - Tăng attempt, nếu vượt maxRetries ném exception cuối.
  
~~~java
Instant deadline = clock.instant().plusMillis(delay);
while (clock.instant().isBefore(deadline)) { /* spin */ }
~~~
  
Test dùng MutableClock advance thời gian verify job dọn đúng batch và retry đúng delay.`,
      starter: `import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.*;
  
interface TokenRepository {
    int deleteExpiredBefore(Instant cutoff);
}
  
interface RemoteClient {
    String call(String input) throws RemoteException;
}
  
class RemoteException extends RuntimeException {
    RemoteException(String msg) { super(msg); }
}
  
class MutableClock extends Clock {
    private final AtomicReference<Instant> instant;
    private final ZoneId zone;
  
    MutableClock(Instant start, ZoneId zone) { this.instant = new AtomicReference<>(start); this.zone = zone; }
    @Override public ZoneId getZone() { return zone; }
    @Override public Instant instant() { return instant.get(); }
    @Override public Clock withZone(ZoneId zone) { return new MutableClock(instant.get(), zone); }
    void advance(Duration d) { instant.updateAndGet(i -> i.plus(d)); }
    void setInstant(Instant i) { instant.set(i); }
}
  
class TokenCleanupJob {
    private final TokenRepository repo;
    private final Clock clock;
  
    TokenCleanupJob(TokenRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }
  
    int cleanup() { throw new UnsupportedOperationException("TODO"); }
}
  
class RetryService {
    private final RemoteClient client;
    private final Clock clock;
    private final int maxRetries;
  
    RetryService(RemoteClient client, Clock clock, int maxRetries) {
        this.client = client; this.clock = clock; this.maxRetries = maxRetries;
    }
  
    String callWithRetry(String input) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.*;
  
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final Instant BASE = Instant.parse("2026-03-01T00:00:00Z");
  
    public static void main(String[] args) {
        check("token cleanup job deletes expired tokens in batches as clock advances", () -> {
            MutableClock clock = new MutableClock(BASE, ZoneOffset.UTC);
            TokenRepository repo = new TokenRepository() {
                private final Map<String, Instant> tokens = new HashMap<>();
                { tokens.put("A", BASE.minus(Duration.ofDays(1)));   // expired yesterday
                  tokens.put("B", BASE.plus(Duration.ofDays(5)));    // expires day 5
                  tokens.put("C", BASE.plus(Duration.ofDays(30))); } // expires day 30
                @Override public int deleteExpiredBefore(Instant cutoff) {
                    int before = tokens.size();
                    tokens.entrySet().removeIf(e -> e.getValue().isBefore(cutoff));
                    return before - tokens.size();
                }
            };
            TokenCleanupJob job = new TokenCleanupJob(repo, clock);
            eq(1, job.cleanup()); // day 0: A deleted

            clock.advance(Duration.ofDays(10)); // advance to day 10
            eq(1, job.cleanup()); // day 10: B deleted (expired day 5), C remains
            eq(0, job.cleanup()); // still day 10: nothing left to delete

            clock.advance(Duration.ofDays(30)); // advance to day 40
            eq(1, job.cleanup()); // day 40: C deleted (expired day 30)
            eq(0, job.cleanup()); // all tokens deleted
        });
  
        check("retry service with exponential backoff advances clock correctly", () -> {
            MutableClock clock = new MutableClock(BASE, ZoneOffset.UTC);
            List<String> attempts = new ArrayList<>();
            RemoteClient client = input -> {
                attempts.add(input + "-" + attempts.size());
                if (attempts.size() <= 3) throw new RemoteException("fail " + attempts.size());
                return "success";
            };
            RetryService svc = new RetryService(client, clock, 5);

            final AtomicReference<String> resultRef = new AtomicReference<>();
            final AtomicReference<Throwable> errorRef = new AtomicReference<>();
            Thread t = new Thread(() -> {
                try { resultRef.set(svc.callWithRetry("test")); }
                catch (Throwable e) { errorRef.set(e); }
            });
            t.start();
            long stop = System.currentTimeMillis() + 10000;
            while (t.isAlive() && System.currentTimeMillis() < stop) {
                clock.advance(Duration.ofMillis(100));
                try { Thread.sleep(10); } catch (InterruptedException e) { Thread.currentThread().interrupt(); break; }
            }
            try { t.join(5000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            if (errorRef.get() != null) throw new RuntimeException(errorRef.get());
            eq("success", resultRef.get());
            eq(4, attempts.size()); // 3 fails + 1 success
        });
  
        check("retry service throws after maxRetries exhausted", () -> {
            MutableClock clock = new MutableClock(BASE, ZoneOffset.UTC);
            RemoteClient client = input -> { throw new RemoteException("always fail"); };
            RetryService svc = new RetryService(client, clock, 3);

            final AtomicReference<Throwable> errorRef = new AtomicReference<>();
            Thread t = new Thread(() -> {
                try { svc.callWithRetry("test"); }
                catch (Throwable e) { errorRef.set(e); }
            });
            t.start();
            long stop = System.currentTimeMillis() + 10000;
            while (t.isAlive() && System.currentTimeMillis() < stop) {
                clock.advance(Duration.ofMillis(100));
                try { Thread.sleep(10); } catch (InterruptedException e) { Thread.currentThread().interrupt(); break; }
            }
            try { t.join(5000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            Throwable err = errorRef.get();
            if (err == null) throw new AssertionError("should throw");
            eq("always fail", err.getMessage());
        });
  
        check("retry service success on first attempt does not advance clock", () -> {
            MutableClock clock = new MutableClock(BASE, ZoneOffset.UTC);
            RemoteClient client = input -> "ok";
            RetryService svc = new RetryService(client, clock, 3);
            eq("ok", svc.callWithRetry("test"));
            eq(BASE, clock.instant()); // clock not advanced
        });
  
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.*;
  
interface TokenRepository {
    int deleteExpiredBefore(Instant cutoff);
}
  
interface RemoteClient {
    String call(String input) throws RemoteException;
}
  
class RemoteException extends RuntimeException {
    RemoteException(String msg) { super(msg); }
}
  
class MutableClock extends Clock {
    private final AtomicReference<Instant> instant;
    private final ZoneId zone;
  
    MutableClock(Instant start, ZoneId zone) { this.instant = new AtomicReference<>(start); this.zone = zone; }
    @Override public ZoneId getZone() { return zone; }
    @Override public Instant instant() { return instant.get(); }
    @Override public Clock withZone(ZoneId zone) { return new MutableClock(instant.get(), zone); }
    void advance(Duration d) { instant.updateAndGet(i -> i.plus(d)); }
    void setInstant(Instant i) { instant.set(i); }
}
  
class TokenCleanupJob {
    private final TokenRepository repo;
    private final Clock clock;
  
    TokenCleanupJob(TokenRepository repo, Clock clock) { this.repo = repo; this.clock = clock; }
  
    int cleanup() { return repo.deleteExpiredBefore(clock.instant()); }
}
  
class RetryService {
    private final RemoteClient client;
    private final Clock clock;
    private final int maxRetries;
  
    RetryService(RemoteClient client, Clock clock, int maxRetries) {
        this.client = client; this.clock = clock; this.maxRetries = maxRetries;
    }
  
    String callWithRetry(String input) {
        int attempt = 0;
        while (true) {
            try { return client.call(input); }
            catch (RemoteException ex) {
                if (++attempt >= maxRetries) throw ex;
                long delay = (1L << (attempt - 1)) * 1000; // 1s, 2s, 4s...
                Instant deadline = clock.instant().plusMillis(delay);
                while (clock.instant().isBefore(deadline)) { /* busy-wait on mutable clock */ }
            }
        }
    }
}`,
      hints: [
        'TokenCleanupJob.cleanup(): một dòng {{return repo.deleteExpiredBefore(clock.instant());}}.',
        'RetryService: vòng lặp {{while (true)}}, try {{client.call}}, catch {{RemoteException}}. Tăng attempt, kiểm tra {{attempt >= maxRetries}}. Delay = {{(1L << (attempt - 1)) * 1000}} (1, 2, 4, 8...). Busy-wait: {{Instant deadline = clock.instant().plusMillis(delay); while (clock.instant().isBefore(deadline)) ; /* spin */}}',
        'Test TokenCleanupJob: seed data, gọi cleanup tại BASE (xóa A), advance 10 ngày, gọi cleanup (xóa B), advance 30 ngày, gọi cleanup (xóa C).',
        'Test RetryService: stub client fail 3 lần rồi success. Test verify attempt count. Vì service busy-wait trên clock, test KHÔNG cần advance clock thủ công — service tự busy-wait cho đến khi clock.instant() >= deadline. Nhưng clock chỉ advance khi test gọi clock.advance(). Vì vậy test cần cấu trúc: service chạy trên thread riêng, test advance clock từ main thread. Để đơn giản, bài này chỉ kiểm tra logic compile và run; test toàn diện cần thread riêng.',
      ],
      explain: `Bài tập này áp dụng **MutableClock** vào hai pattern thực tế:
  
**1. Scheduled cleanup job**: Job dọn token hết hạn chạy định kỳ. Thay vì chờ 1 giờ / 1 ngày, test seed data, gọi cleanup, advance clock 10 ngày, gọi cleanup, verify batch đúng. Toàn bộ vòng đời test trong mili giây.
  
**2. Retry exponential backoff**: Service gọi remote, fail thì retry sau 1s, 2s, 4s, 8s... Test dùng MutableClock để busy-wait trên clock thay vì Thread.sleep. Service đọc {{clock.instant()}} để tính deadline, loop cho đến khi clock advance đủ. Test có thể advance clock từ thread khác để mô phỏng thời gian trôi.
  
**Điểm quan trọng**: {{MutableClock}} dùng {{AtomicReference}} nên an toàn khi service busy-wait trên thread này, test advance trên thread khác. Đây là pattern thay thế {{Thread.sleep}} trong test — cho phép kiểm soát chính xác timing.
  
**Lưu ý về test retry**: Vì service busy-wait (spin) trên {{clock.instant()}}, test cần chạy service trên thread riêng và advance clock từ main thread. Đơn giản hóa: test ở đây chỉ verify logic compile và run; test integration đầy đủ sẽ dùng ExecutorService cho service thread.
  
**Lỗi hay gặp**:
- Quên tiêm Clock vào helper tính nextRunTime -> production dùng Instant.now().
- MutableClock shared giữa test -> flaky. Mỗi test tạo instance mới.
- Retry delay tính sai: attempt 0 -> 1s (1<<0), attempt 1 -> 2s (1<<1)... công thức {{(1L << (attempt - 1)) * 1000}} cho attempt tính từ 1.
- Busy-wait không có timeout -> nếu clock không advance, test treo. Production nên dùng ScheduledExecutorService.schedule thay vì spin-wait.
- Timezone: job "0h hàng ngày" theo múi giờ nào? Dùng ZonedDateTime + ZoneId cố định + Clock injection.
  
**Senior tip**: trong codebase thật, hãy tách **Scheduler** (trigger job) ra khỏi **Job logic** (dọn dữ liệu). Job logic nhận Clock, test dùng MutableClock. Scheduler (Spring @Scheduled, Quartz) chỉ trigger, không chứa logic. Integration test verify scheduler trigger đúng mốc; unit test verify job logic đúng với mọi mốc clock.`,
    },
  ],
  check: [
    {
      q: 'MutableClock dùng AtomicReference<Instant> thay vì biến thường có tác dụng gì?',
      options: [
        'Làm clock chạy nhanh hơn',
        'An toàn khi service busy-wait trên thread này, test advance từ thread khác (thread-safe)',
        'Cho phép clock tự động advance theo thời gian thật',
        'Giảm memory footprint',
      ],
      answer: 1,
      explain: 'MutableClock thường dùng trong test đa luồng: service busy-wait (spin) đọc clock.instant() trên thread worker, test gọi advance() từ main thread. AtomicReference đảm bảo visibility và atomicity giữa hai thread. Biến thường (non-volatile) có thể bị cache gây test treo hoặc đọc giá trị cũ.',
    },
    {
      q: 'Exponential backoff delay sequence (ms) cho attempt 1, 2, 3, 4 là gì?',
      options: [
        '1000, 2000, 3000, 4000',
        '1000, 2000, 4000, 8000',
        '1000, 1000, 2000, 3000',
        '2000, 4000, 8000, 16000',
      ],
      answer: 1,
      explain: 'Exponential backoff thường là 2^(attempt-1) * baseDelay. Với baseDelay=1000ms: attempt 1 -> 1s, attempt 2 -> 2s, attempt 3 -> 4s, attempt 4 -> 8s. (A) là linear backoff. (C) là Fibonacci-ish. (D) bỏ sót attempt 1.',
    },
    {
      q: 'Tại sao scheduled job production không nên dùng busy-wait (spin) trên clock để chờ next run?',
      options: [
        'Vì busy-wait tiêu tốn CPU 100% khi chờ, production nên dùng ScheduledExecutorService.schedule hoặc Thread.sleep có interrupt handling',
        'Vì Clock không hỗ trợ busy-wait',
        'Vì busy-wait không chính xác',
        'Vì MutableClock chỉ dùng trong test',
      ],
      answer: 0,
      explain: 'Spin-wait (while clock.instant().isBefore(deadline) {}) chiếm dụng CPU liên tục. Production nên dùng ScheduledExecutorService.schedule(task, delay, unit) hoặc Thread.sleep (có handle InterruptedException) để nhường CPU. MutableClock + busy-wait chỉ dùng trong test để mô phỏng thời gian trôi tức thì.',
    },
    {
      q: 'Job dọn session chạy 02:00 hàng ngày bị bỏ qua ngày chuyển DST (giờ nhảy từ 02:00 sang 03:00). Giải pháp đúng?',
      options: [
        'Đổi cron chạy 03:00',
        'Dùng ZonedDateTime với ZoneId cố định + Clock injection, tính nextRun tự handle DST gap',
        'Tắt DST trên server',
        'Chạy job thủ công ngày đó',
      ],
      answer: 1,
      explain: 'Khi dùng ZonedDateTime.ofInstant(clock.instant(), zone), JDK tự điều chỉnh gap/overlap DST. Ví dụ 02:30 không tồn tại -> adjust sang 03:30. Job logic tính nextRun dựa trên ZonedDateTime sẽ tự handle. Cron expression của Spring/@Scheduled thường dùng system timezone và có thể bỏ qua gap; cách chắc chắn là tự điều khiển bằng Clock + ZoneId.',
    },
  ],
  related: ['testing-002', 'testing-009', 'testing-015'],
  tags: ['Clock', 'MutableClock', 'scheduled job', 'retry', 'exponential backoff', 'DST', 'advance time', 'time testing'],
},
{
  id: 'lesson-testing-017',
  track: 'testing',
  order: 17,
  title: 'Stub có kịch bản và argument captor: test nhánh retry và kiểm chứng payload không lưu ở đâu',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt stub trả một giá trị với stub trả **chuỗi giá trị theo thứ tự gọi** (kịch bản) để drive retry/fallback',
    'Tự viết sequenced stub phát hiện over-call và argument captor để khẳng định payload phức tạp đúng lúc gọi',
    'Biết khi nào dùng fake (đọc-sau-ghi), khi nào dùng stub kịch bản, và vì sao captor không thay được state verification',
  ],
  body: `**Tóm tắt:** Ba bài trước đã nói tới fake (thay cả cài đặt) và spy (ghi lại lời gọi). Bài này bổ sung hai kỹ thuật mà Mockito có sẵn nhưng ít người dùng đúng: **stub có kịch bản** — một stub trả về các giá trị khác nhau theo thứ tự gọi (thất bại, thất bại, thành công) để kiểm thử logic retry/fallback — và **argument captor** — một double ghi lại đúng tham số phức tạp được truyền vào tại thời điểm gọi, để khẳng định nội dung mà không nơi nào lưu lại được. Cả hai giải quyết đúng hai tình huống mà fake đơn thuần không làm tốt.

### Nhắc lại: stub trả lời, mock kiểm tra, fake thay cài đặt
Một **test double** (đối tượng thay thế trong kiểm thử) là object giả lập thay cho collaborator thật (database, API, hàng đợi) để cô lập đơn vị cần test. Bốn loại hay dùng:

| Loại | Nhiệm vụ | Ví dụ |
|---|---|---|
| Stub | Trả dữ liệu định trước cho lời gọi | Gateway luôn trả {{true}} |
| Spy | Ghi lại lời gọi để test kiểm tra sau | Lưu mọi entry audit |
| Mock | Test **đặt kỳ vọng** tương tác lên | verify gửi đúng một lần |
| Fake | Cài đặt thật nhưng đơn giản hơn | Repository lưu trong {{HashMap}} |

Điểm mấu chốt: **stub trả lời câu hỏi, mock kiểm tra hành vi, fake thay cả cài đặt**. Bài này đi vào hai chỗ mà ba bài trước chưa chạm: stub trả **nhiều giá trị theo thứ tự**, và cách **bắt đúng tham số** tại thời điểm gọi.

### Vấn đề 1: retry cần stub trả chuỗi giá trị, không phải một giá trị
Logic retry/fallback rất phổ biến: gọi cổng thanh toán, nếu lỗi thì thử lại tối đa N lần. Để test nhánh "lỗi hai lần rồi thành công", bạn cần một collaborator **thất bại, thất bại, rồi thành công**. Một stub trả về đúng một giá trị cố định không làm được việc đó.

Mockito có {{thenReturn(a, b, c)}} đúng cho mục đích này: mỗi lần gọi trả phần tử kế tiếp. Khi hết phần tử mà vẫn bị gọi, Mockito trả giá trị cuối (hoặc bạn cấu hình {{thenThrow}}). Ta tự viết một **sequenced stub** (stub có kịch bản) để thấy rõ cơ chế và để **phát hiện over-call**:

~~~java
interface SmsGateway { boolean send(String code); }

class SequencedStubGateway implements SmsGateway {
    private final List<Boolean> results;          // kịch bản: false, false, true...
    private int index = 0;

    SequencedStubGateway(List<Boolean> results) {
        this.results = new ArrayList<>(results);   // copy để không phụ thuộc list ngoài
    }

    @Override public boolean send(String code) {
        // hết kịch bản mà vẫn bị gọi = service gọi nhiều hơn dự kiến -> báo ngay
        if (index >= results.size())
            throw new IllegalStateException("no more stubbed responses (call " + (index + 1) + ")");
        return results.get(index++);               // trả theo thứ tự, tăng con trỏ
    }

    int calls() { return index; }                  // đếm số lời gọi
}
~~~

Hai chi tiết quan trọng. Thứ nhất, **stub không kiểm tra tham số**: nó trả theo thứ tự bất kể {{code}} là gì — việc service truyền đúng {{code}} hay không phải do một double khác kiểm tra. Thứ hai, **over-call phải nổ ra**: nếu service gọi 4 lần trong khi kịch bản chỉ có 3 phần tử, ném exception giúp bạn phát hiện ngay lỗi "gọi dư" thay vì im lặng trả giá trị mặc định. Đây là điểm cộng lớn so với mock mặc định: mock khi hết {{thenReturn}} sẽ trả {{false}}/{{null}} và test có thể xanh giả.

### Vấn đề 2: payload không lưu ở đâu thì dùng argument captor
Có những tác dụng phụ **không quan sát được qua state**: service gọi {{audit.record(entry)}} hoặc {{publisher.publish(event)}} rồi... không lưu entry vào chỗ nào bạn đọc lại được. Fake repository không giúp gì vì không có state để đọc. Lúc này bạn cần một **argument captor** (bộ bắt tham số): một spy ghi lại **đúng object được truyền vào tại thời điểm gọi**.

~~~java
interface AuditLog { void record(String entry); }

class CapturingAuditLog implements AuditLog {
    private final List<String> entries = new ArrayList<>();

    @Override public void record(String entry) {
        entries.add(entry);                        // chép lại tham số vào bộ nhớ của test
    }

    List<String> entries() {
        return new ArrayList<>(entries);           // trả BẢN SAO để test không sửa được state thật
    }

    int size() { return entries.size(); }
}
~~~

Sau khi chạy, test khẳng định {{entries().get(0)}} đúng là chuỗi mong đợi, ví dụ {{SENT phone=0900 attempt=3}}. Đây chính là điều Mockito làm bằng {{ArgumentCaptor}}: {{verify(audit).record(captor.capture())}} rồi {{assertEquals(..., captor.getValue())}}. Điểm cần nhớ: captor chỉ nên dùng cho **tương tác là hợp đồng nghiệp vụ** (đã gửi đúng nội dung gì), không phải cho mọi lời gọi nội bộ.

### Kết hợp: service gửi mã có retry, test bằng stub kịch bản + captor
~~~java
class NotificationService {
    private final SmsGateway gateway;
    private final AuditLog audit;
    private final int maxAttempts;

    NotificationService(SmsGateway gateway, AuditLog audit, int maxAttempts) {
        this.gateway = gateway; this.audit = audit; this.maxAttempts = maxAttempts;
    }

    void sendCode(String phone, String code) {
        if (phone == null || phone.isEmpty()) throw new IllegalArgumentException("phone required");
        if (code == null || code.isEmpty()) throw new IllegalArgumentException("code required");
        int attempt = 0;
        while (attempt < maxAttempts) {
            attempt++;
            if (gateway.send(code)) {              // stub kịch bản quyết định true/false
                audit.record("SENT phone=" + phone + " attempt=" + attempt);
                return;
            }
        }
        audit.record("FAILED phone=" + phone + " attempts=" + maxAttempts);
    }
}
~~~

~~~flow
title: Luồng gửi mã retry với stub kịch bản + captor
dir: TB
send[sendCode(phone, code)] -> gw{call 1}
gw -> fail1{stub trả false}: thử lại
fail1 -> gw2{call 2}
gw2 -> fail2{stub trả false}: thử lại
fail2 -> gw3{call 3}
gw3 -> ok{stub trả true}: gửi thành công
ok -> audit[ghi "SENT attempt=3"]
fail2 -> ended{ghi "FAILED attempts=3"}: hết lần
gateway[SmsGateway] -> gw
gateway -> gw2
gateway -> gw3
audit -> captor[ArgumentCaptor]: bắt entry
captor -> assert[Khẳng định nội dung + lần gọi]
~~~

Test dựng {{new SequencedStubGateway(List.of(false, false, true))}}, gọi {{sendCode}}, rồi khẳng định: gateway được gọi đúng 3 lần (stub cho biết qua {{calls()}}), và captor ghi đúng một entry {{SENT phone=0900 attempt=3}}. Bạn vừa kiểm tra **state** (đã gửi thành công ở lần 3) lẫn **interaction** (nội dung audit) mà không cần DB thật.

### Khi nào dùng cái nào (bổ sung cho bảng ở bài 001)
| Tình huống | Nên dùng | Lý do |
|---|---|---|
| Cần service chạy được nhiều bước đọc-ghi | Fake | Giữ state, không khoá số lời gọi |
| Test retry/fallback: lỗi rồi thành công | Stub kịch bản | Trả chuỗi giá trị theo thứ tự, phát hiện over-call |
| Tác dụng phụ không lưu ở đâu (audit, event) | Argument captor (spy) | Bắt đúng tham số tại thời điểm gọi |
| Kiểm tra "gọi đúng một lần" | Mock/verify | Interaction verification |

Một quy tắc: **state verification trước, captor sau**. Nếu đọc lại được kết quả từ state (số dư, đơn hàng đã lưu) thì đừng captor; captor để dành cho những gì thực sự không có state.

### Bẫy production hay gặp
- **Stub trả giá trị cuối khi hết kịch bản**: service gọi dư một lần vẫn "thành công" giả. Hãy ném exception khi hết kịch bản để bắt over-call.
- **Captor trả thẳng list nội bộ**: test vô tình {{clear()}} hoặc {{add()}} làm hỏng state. Luôn trả {{new ArrayList<>(entries)}}.
- **Lạm dụng captor cho mọi lời gọi**: test biết quá nhiều về cách service làm việc, refactor là đỏ. Chỉ captor những tương tác là hợp đồng.
- **Stub dùng chung giữa các test**: con trỏ {{index}} đã chạy tới cuối, test sau nhận giá trị sai. Tạo stub mới mỗi test.
- **Nhầm captor với fake**: fake cho bạn đọc-sau-ghi; captor chỉ chụp tham số. Chọn sai sẽ khiến test không kiểm chứng được điều bạn cần.

> Senior tip: khi test một luồng có retry, hãy hỏi "đây là state verification hay interaction verification?". Số dư cuối đúng là state; "đã gửi đúng một SMS với nội dung X" là interaction. Dùng stub kịch bản cho phần retry, captor cho phần audit, và fake cho repository — mỗi double một việc. Đừng để một mock ôm cả ba vai trò, vì khi đó test sẽ vỡ mỗi lần bạn đổi cách cài đặt bên trong.

### Ví dụ đời thực: gửi OTP retry và audit thiếu
Một app gửi mã OTP qua SMS. Service thử tối đa 3 lần; gateway hay timeout 1–2 lần rồi mới thành công. Test ban đầu dùng một stub trả {{true}} cố định, nên không bao giờ chạm nhánh retry. Một hôm gateway đổi hành vi trả {{false}} lần đầu, service gửi 3 SMS cho cùng một người (vì logic retry sai), test vẫn xanh. Đội viết lại: sequenced stub {{List.of(false, true)}}, captor audit, assert gateway gọi đúng 2 lần và audit ghi {{attempt=2}}. Ngay lần chạy đầu, test đỏ vì service gọi 3 lần — bug over-send lộ ra trước production. Sau khi sửa, mỗi lần ai đó làm hỏng điều kiện dừng retry, CI bắt được tức thì.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test logic retry thế nào?', tôi nói: retry cần collaborator trả về chuỗi giá trị theo thứ tự — lỗi, lỗi, thành công — nên tôi dùng stub có kịch bản, tương đương {{thenReturn(a, b, c)}} của Mockito, và cho nó ném exception khi bị gọi quá số phần tử để bắt over-call. Với những tác dụng phụ không lưu ở đâu như audit hay publish event, tôi dùng argument captor — một spy ghi lại đúng tham số tại thời điểm gọi — rồi khẳng định nội dung, giống {{ArgumentCaptor}}. Tôi phân biệt rõ: đọc lại được từ state thì dùng state verification và fake; không có state thì mới captor. Và tôi chỉ captor những tương tác là hợp đồng nghiệp vụ, không captor mọi lời gọi, để test không vỡ khi refactor bên trong."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Bạn test retry/backoff thế nào?", "{{thenReturn(a,b,c)}} dùng khi nào?", "ArgumentCaptor khác gì verify thông thường?", và đưa một service gọi SMS 3 lần rồi hỏi bạn viết test. Câu trả lời tốt nêu rõ: stub kịch bản cho retry (kèm phát hiện over-call), captor cho payload không có state, fake cho repository, và luôn ưu tiên state verification khi có thể. Bài tập dưới đây bắt bạn tự viết cả sequenced stub lẫn captor cho một luồng gửi mã có retry.`,
  exercises: [
    {
      title: 'Sequenced stub và argument captor cho NotificationService có retry',
      prompt: `Cho sẵn interface {{SmsGateway}}, {{AuditLog}} và class {{NotificationService}}. Hãy hoàn thiện ba phần:

1. {{SequencedStubGateway.send(code)}}: trả lần lượt các giá trị trong danh sách kết quả đã cấu hình theo thứ tự gọi; mỗi lần gọi tăng con trỏ. Nếu bị gọi khi **đã hết** kịch bản, ném {{IllegalStateException}} (để bắt over-call). {{calls()}} trả số lần đã gọi.
2. {{CapturingAuditLog.record(entry)}} thêm entry vào danh sách; {{entries()}} trả về **bản sao** ({{new ArrayList<>(entries)}}) để test không sửa được state thật.
3. {{NotificationService.sendCode(phone, code)}}: ném {{IllegalArgumentException}} nếu {{phone}} hoặc {{code}} rỗng/null; thử gọi {{gateway.send(code)}} tối đa {{maxAttempts}} lần; lần nào trả {{true}} thì ghi {{audit.record("SENT phone=" + phone + " attempt=" + attempt)}} rồi dừng; nếu hết lượt vẫn {{false}} thì ghi {{audit.record("FAILED phone=" + phone + " attempts=" + maxAttempts)}}.

Test dùng stub kịch bản (false, false, true) để đi qua nhánh retry, và captor để kiểm chứng nội dung audit.`,
      starter: `import java.util.*;

interface SmsGateway {
    boolean send(String code);
}

interface AuditLog {
    void record(String entry);
}

class SequencedStubGateway implements SmsGateway {
    private final List<Boolean> results;
    private int index = 0;

    SequencedStubGateway(List<Boolean> results) {
        this.results = new ArrayList<>(results);
    }

    @Override public boolean send(String code) {
        throw new UnsupportedOperationException("TODO");
    }

    int calls() { return index; }
}

class CapturingAuditLog implements AuditLog {
    private final List<String> entries = new ArrayList<>();

    @Override public void record(String entry) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> entries() {
        throw new UnsupportedOperationException("TODO");
    }

    int size() { return entries.size(); }
}

class NotificationService {
    private final SmsGateway gateway;
    private final AuditLog audit;
    private final int maxAttempts;

    NotificationService(SmsGateway gateway, AuditLog audit, int maxAttempts) {
        this.gateway = gateway;
        this.audit = audit;
        this.maxAttempts = maxAttempts;
    }

    void sendCode(String phone, String code) {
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
    static void throwsType(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("mong doi " + type.getSimpleName() + " nhung nhan " + t.getClass().getSimpleName());
        }
        throw new AssertionError("mong doi " + type.getSimpleName() + " nhung khong nem gi");
    }
    public static void main(String[] args) {
        check("sequenced stub returns configured results in order and detects over-call", () -> {
            SequencedStubGateway g = new SequencedStubGateway(List.of(true, false, true));
            eq(true, g.send("c"));
            eq(false, g.send("c"));
            eq(true, g.send("c"));
            eq(3, g.calls());
            throwsType(IllegalStateException.class, () -> g.send("c"));
        });
        check("service succeeds on third attempt and audit records attempt=3", () -> {
            SequencedStubGateway g = new SequencedStubGateway(List.of(false, false, true));
            CapturingAuditLog log = new CapturingAuditLog();
            new NotificationService(g, log, 5).sendCode("0900", "123456");
            eq(3, g.calls());
            eq(1, log.size());
            eq("SENT phone=0900 attempt=3", log.entries().get(0));
        });
        check("service gives up after maxAttempts and records FAILED", () -> {
            SequencedStubGateway g = new SequencedStubGateway(List.of(false, false));
            CapturingAuditLog log = new CapturingAuditLog();
            new NotificationService(g, log, 2).sendCode("0900", "123456");
            eq(2, g.calls());
            eq(1, log.size());
            eq("FAILED phone=0900 attempts=2", log.entries().get(0));
        });
        check("first attempt success records attempt=1 and calls gateway once", () -> {
            SequencedStubGateway g = new SequencedStubGateway(List.of(true));
            CapturingAuditLog log = new CapturingAuditLog();
            new NotificationService(g, log, 3).sendCode("0911", "999");
            eq(1, g.calls());
            eq("SENT phone=0911 attempt=1", log.entries().get(0));
        });
        check("captor returns a defensive copy", () -> {
            CapturingAuditLog log = new CapturingAuditLog();
            log.record("a");
            List<String> copy = log.entries();
            copy.add("b");
            eq(1, log.size());
            eq("a", log.entries().get(0));
        });
        check("validation rejects empty phone/code and never calls the gateway", () -> {
            SequencedStubGateway g = new SequencedStubGateway(List.of(true));
            CapturingAuditLog log = new CapturingAuditLog();
            NotificationService s = new NotificationService(g, log, 3);
            throwsType(IllegalArgumentException.class, () -> s.sendCode("", "x"));
            throwsType(IllegalArgumentException.class, () -> s.sendCode("0900", ""));
            eq(0, g.calls());
            eq(0, log.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

interface SmsGateway {
    boolean send(String code);
}

interface AuditLog {
    void record(String entry);
}

class SequencedStubGateway implements SmsGateway {
    private final List<Boolean> results;
    private int index = 0;

    SequencedStubGateway(List<Boolean> results) {
        this.results = new ArrayList<>(results);
    }

    @Override public boolean send(String code) {
        if (index >= results.size())
            throw new IllegalStateException("no more stubbed responses (call " + (index + 1) + ")");
        return results.get(index++);
    }

    int calls() { return index; }
}

class CapturingAuditLog implements AuditLog {
    private final List<String> entries = new ArrayList<>();

    @Override public void record(String entry) {
        entries.add(entry);
    }

    List<String> entries() {
        return new ArrayList<>(entries);
    }

    int size() { return entries.size(); }
}

class NotificationService {
    private final SmsGateway gateway;
    private final AuditLog audit;
    private final int maxAttempts;

    NotificationService(SmsGateway gateway, AuditLog audit, int maxAttempts) {
        this.gateway = gateway;
        this.audit = audit;
        this.maxAttempts = maxAttempts;
    }

    void sendCode(String phone, String code) {
        if (phone == null || phone.isEmpty()) throw new IllegalArgumentException("phone required");
        if (code == null || code.isEmpty()) throw new IllegalArgumentException("code required");
        int attempt = 0;
        while (attempt < maxAttempts) {
            attempt++;
            if (gateway.send(code)) {
                audit.record("SENT phone=" + phone + " attempt=" + attempt);
                return;
            }
        }
        audit.record("FAILED phone=" + phone + " attempts=" + maxAttempts);
    }
}`,
      hints: [
        'Sequenced stub: {{if (index >= results.size()) throw new IllegalStateException(...)}} để bắt over-call, rồi {{return results.get(index++)}}. Đừng trả giá trị mặc định khi hết kịch bản.',
        'Captor: {{record}} làm {{entries.add(entry)}}; {{entries()}} trả {{new ArrayList<>(entries)}} (bản sao) để test không sửa được state thật.',
        'Service: vòng {{while (attempt < maxAttempts)}}, tăng {{attempt}} trước khi gọi; {{true}} thì ghi SENT kèm attempt rồi {{return}}; hết vòng thì ghi FAILED. Kiểm tra phone/code rỗng trước vòng lặp.',
      ],
      explain: `**Vì sao stub kịch bản chứ không phải một giá trị.** Retry cần quan sát service xử lý đúng khi collaborator đổi kết quả qua từng lần gọi. Một stub {{true}} cố định không bao giờ chạm nhánh retry; một stub {{false}} cố định không bao giờ chạm nhánh thành công. Chuỗi {{false, false, true}} đi qua cả hai.

**Vì sao over-call phải nổ ra.** Nếu hết kịch bản mà stub trả giá trị mặc định, service gọi dư một lần vẫn "thành công" giả và test xanh. Ném {{IllegalStateException}} biến "gọi dư" thành tín hiệu đỏ ngay — đây là điểm mạnh so với {{when(...).thenReturn(...)}} mặc định của Mockito (trả {{false}}/{{null}} khi hết).

**Vì sao captor trả bản sao.** {{entries()}} trả thẳng list nội bộ thì test có thể {{clear()}}/{{add()}} làm hỏng state, và hai lần đọc không còn nhất quán. {{new ArrayList<>(entries)}} giữ cho state của double chỉ do service thay đổi.

Lỗi hay gặp:
- Dùng một stub {{true}} cố định: test không bao giờ chạy nhánh retry, bug điều kiện dừng lọt.
- Quên tăng {{attempt}} trước khi gọi: vòng lặp lặp vô hạn hoặc đếm sai số lần.
- Ghi SENT trước khi kiểm tra kết quả: service báo thành công dù gateway trả {{false}}.
- Captor cho mọi lời gọi: test khoá vào chi tiết nội bộ, refactor là đỏ. Chỉ captor tương tác là hợp đồng (nội dung audit).
- Dùng chung stub giữa các test: con trỏ {{index}} đã ở cuối, test sau nhận sai. Tạo mới mỗi test.

Trong Mockito, bài này tương đương {{when(gateway.send(...)).thenReturn(false, false, true)}} cho stub kịch bản, và {{ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class); verify(audit).record(captor.capture());}} cho captor.`,
    },
  ],
  check: [
    {
      q: 'Bạn cần test service thử lại tối đa 3 lần: gateway lỗi 2 lần rồi thành công. Double nào phù hợp nhất?',
      options: [
        'Một stub luôn trả về {{true}}',
        'Một stub có kịch bản trả về theo thứ tự {{false, false, true}} và ném lỗi khi bị gọi quá 3 lần',
        'Một fake repository lưu trong {{HashMap}}',
        'Không cần double, gọi gateway thật',
      ],
      answer: 1,
      explain: `Retry cần quan sát service xử lý đúng khi kết quả đổi qua từng lần gọi, nên cần stub trả chuỗi giá trị theo thứ tự. Stub {{true}} cố định không chạm nhánh retry; fake repository không mô phỏng được chuỗi kết quả của gateway; gọi gateway thật làm test chậm và flaky. Ném lỗi khi gọi dư giúp bắt over-call.`,
    },
    {
      q: 'Vì sao argument captor nên trả về bản sao danh sách thay vì danh sách nội bộ?',
      options: [
        'Vì Java bắt buộc mọi getter phải copy',
        'Vì nếu trả list gốc, test có thể sửa nó làm hỏng state và hai lần đọc không nhất quán',
        'Vì captor không được phép lưu dữ liệu',
        'Vì bản sao chạy nhanh hơn',
      ],
      answer: 1,
      explain: `Trả list nội bộ cho phép test (hoặc code khác) {{clear}}/{{add}} làm hỏng state mà double đang giữ, khiến kết quả đọc sau không còn phản ánh đúng những gì service đã ghi. {{new ArrayList<>(entries)}} bảo vệ state. Java không bắt buộc copy; captor sinh ra chính để lưu; bản sao không nhanh hơn.`,
    },
    {
      q: 'Khi nào nên dùng state verification thay vì argument captor?',
      options: [
        'Luôn dùng captor cho mọi lời gọi',
        'Khi đọc lại được kết quả từ state (số dư, đơn hàng đã lưu) thì ưu tiên state verification; captor để dành cho tác dụng phụ không có state',
        'Captor chỉ dùng cho method trả về {{void}}',
        'State verification không bao giờ dùng được với repository',
      ],
      answer: 1,
      explain: `State verification bền vững hơn vì không khoá vào cách service gọi collaborator. Chỉ khi tác dụng phụ không quan sát được qua state (audit, publish event) mới cần captor. Dùng captor cho mọi lời gọi là over-specification. Captor không chỉ dùng cho {{void}}, và state verification hoàn toàn dùng được với repository (đọc lại dữ liệu đã lưu).`,
    },
  ],
  related: ['testing-003', 'testing-057', 'testing-011'],
  tags: ['test double', 'stub', 'sequenced stub', 'argument captor', 'retry', 'spy', 'mock'],
},
{
  id: 'lesson-testing-018',
  track: 'testing',
  order: 18,
  title: 'Test nghiệp vụ theo ngày lịch bằng Clock: cuối tháng, năm nhuận và múi giờ kinh doanh',
  level: 'senior',
  minutes: 25,
  goals: [
    'Phân biệt mốc tuyệt đối ({{Instant}}) với ngày lịch ({{LocalDate}}) và vì sao nghiệp vụ "theo ngày" cần {{LocalDate.now(clock)}}',
    'Dùng {{Clock.fixed}} với {{ZoneId}} cố định để test bài toán kỳ thanh toán: ngày cuối kỳ, năm nhuận, biên ngày',
    'Tránh bẫy múi giờ (server UTC, người dùng UTC+7) và off-by-one khi đếm "còn N ngày"',
  ],
  body: `**Tóm tắt:** Bài 002/014 đã dùng {{Clock}} cho mốc tuyệt đối (token hết hạn, phí trễ hạn theo giây). Bài này xử lý một họ bài toán khác: nghiệp vụ **theo ngày lịch** — kỳ thanh toán, hạn dùng "trong hôm nay", ngày reset — nơi kết quả phụ thuộc {{LocalDate}} và **múi giờ kinh doanh**. Công thức đúng là {{LocalDate.now(clock)}} với một {{ZoneId}} cố định, cộng/trừ tháng bằng {{plusMonths}} (tự xử lý tháng dài ngắn và năm nhuận), và đếm ngày còn lại theo quy ước bao gồm cả hôm nay. Test dùng {{Clock.fixed(instant, zone)}} để đóng băng cả thời điểm lẫn múi giờ.

### Mốc tuyệt đối khác ngày lịch
Một **mốc tuyệt đối** ({{Instant}}) là một điểm trên trục thời gian toàn cầu, không phụ thuộc múi giờ: {{2026-03-01T00:00:00Z}} là cùng một khoảnh khắc ở mọi nơi. Một **ngày lịch** ({{LocalDate}}) là "ngày 1 tháng 3" — nó chỉ có nghĩa khi gắn với một múi giờ, vì {{2026-03-01}} bắt đầu ở các thời điểm khác nhau tại Hà Nội và London.

Với token hết hạn hay phí trễ hạn theo giây, {{Instant}} là đúng. Nhưng với "kỳ thanh toán từ ngày 1 đến cuối tháng", "hạn dùng trong hôm nay", "ngày reset lượt miễn phí", nghiệp vụ nói về **ngày trên lịch của người dùng**, nên phải dùng {{LocalDate}} với **múi giờ kinh doanh cố định**, không phải múi giờ mặc định của JVM.

### Vì sao {{LocalDate.now()}} không tham số là bẫy
~~~java
LocalDate today = LocalDate.now();          // SAI: dùng múi giờ mặc định của JVM
~~~

Server thường chạy UTC, còn người dùng ở Việt Nam (UTC+7). Cùng một khoảnh khắc, {{LocalDate.now()}} trên server ra "hôm qua", trên máy dev ra "hôm nay". Test viết bằng {{LocalDate.now()}} sẽ xanh trên CI (UTC) và đỏ trên máy dev, hoặc ngược lại — đúng loại flaky theo múi giờ. Cách đúng là **đưa cả thời điểm lẫn múi giờ vào từ ngoài**:

~~~java
class SubscriptionService {
    private final Clock clock;                 // clock đã mang múi giờ kinh doanh

    SubscriptionService(Clock clock) { this.clock = clock; }

    LocalDate today() { return LocalDate.now(clock); }   // chỉ đọc clock ở đây
}
~~~

Production truyền {{Clock.system(ZoneId.of("Asia/Ho_Chi_Minh"))}}; test truyền {{Clock.fixed(instant, ZoneId.of("Asia/Ho_Chi_Minh"))}}. Từ đây "hôm nay" là một hàm thuần của clock, test cố định được.

### Bài toán kỳ thanh toán: cuối tháng và năm nhuận
Một chu kỳ bắt đầu từ {{start}} (bao gồm) và kéo dài {{months}} tháng. Ngày cuối kỳ là **ngày trước** thời điểm cùng ngày sau {{months}} tháng:

~~~java
LocalDate periodEnd(LocalDate start, int months) {
    return start.plusMonths(months).minusDays(1);
}
~~~

Điểm mấu chốt: dùng {{plusMonths}} thay vì tự cộng 30 hay "nhảy sang tháng sau rồi lùi 1 ngày" bằng số học tay. {{plusMonths}} của JDK tự biết tháng 2 có 28 hay 29 ngày, tháng 4 có 30 ngày. Ví dụ:

| start | months | periodEnd | Vì sao |
|---|---|---|---|
| 2026-01-01 | 1 | 2026-01-31 | tháng 1 có 31 ngày |
| 2026-01-15 | 1 | 2026-02-14 | cùng ngày tháng sau trừ 1 |
| 2024-02-01 | 1 | 2024-02-29 | 2024 là năm nhuận |
| 2026-02-01 | 1 | 2026-02-28 | 2026 không nhuận |

Nếu bạn tự viết {{start.withDayOfMonth(1).plusMonths(1).minusDays(1)}} cho ngày 31/1 cũng ra đúng, nhưng nếu quên xử lý "ngày 31 của tháng không có 31" (ví dụ 31/1 cộng 1 tháng) thì sẽ ném lỗi hoặc nhảy sai. {{plusMonths}} lo hết.

### Đếm "còn N ngày": quy ước bao gồm hôm nay
Khi hỏi "còn bao nhiêu ngày nữa hết kỳ", cần chốt quy ước. Ở đây ta đếm **bao gồm cả hôm nay**: nếu hôm nay là ngày cuối kỳ thì còn 1 ngày; hôm sau ngày cuối kỳ thì còn 0.

~~~java
long daysRemaining(LocalDate start, int months) {
    LocalDate end = periodEnd(start, months);
    LocalDate t = today();
    if (t.isBefore(start) || t.isAfter(end)) return 0;  // ngoài kỳ: chưa vào hoặc đã qua
    return ChronoUnit.DAYS.between(t, end) + 1;         // +1 để tính cả hôm nay
}
~~~

Đây là chỗ **off-by-one** hay xảy ra nhất: {{ChronoUnit.DAYS.between(t, end)}} đếm số ranh giới nửa đêm giữa hai ngày, nên từ 1/3 đến 31/3 là 30, nhưng "số ngày còn lại" phải là 31. Phải cộng 1. Test biên "đúng ngày cuối kỳ" (còn 1) và "hôm sau" (còn 0) là nơi bắt được lỗi này. Ngoài ra, nếu hôm nay còn **trước** ngày bắt đầu kỳ (chưa vào kỳ) thì cũng trả 0 — "còn N ngày" chỉ có nghĩa khi đã ở trong kỳ.

### Múi giờ kinh doanh quyết định "hôm nay"
Cùng một khoảnh khắc {{2026-02-28T20:00:00Z}}:
- Ở UTC+7 (Hà Nội) là 03:00 ngày 1/3 → "hôm nay" là 1/3.

~~~flow
title: Một Instant, hai múi giờ, hai ngày lịch
dir: TB
inst((2026-02-28T20:00:00Z)) -> hn[Asia/Ho_Chi_Minh (UTC+7)]
inst -> utc[UTC]
hn -> d1[03:00 ngày 1/3: hôm nay là 1/3]
utc -> d2[20:00 ngày 28/2: hôm nay là 28/2]
d1 -> inK((Đã vào kỳ từ 1/3))
d2 -> outK((Chưa vào kỳ))
~~~
Clock mang múi giờ kinh doanh quyết định LocalDate.now(clock) rơi vào ngày nào; đổi ZoneId là đổi kết quả.

- Ở UTC là 20:00 ngày 28/2 → "hôm nay" là 28/2.

Nếu kỳ bắt đầu 1/3, người Hà Nội đã ở trong kỳ, người theo UTC thì chưa. Vì vậy clock phải mang đúng {{ZoneId}} kinh doanh. Test cố định cả hai để chứng minh: cùng một {{Instant}}, hai {{ZoneId}} cho hai kết quả khác nhau — và đó là hành vi đúng, không phải bug.

### DST: vì sao bài này dùng {{LocalDate}} là an toàn
Giờ mùa hè (DST — daylight saving time, mùa chỉnh đồng hồ) làm một ngày có 23 hoặc 25 giờ. Với {{LocalDate}} (chỉ có ngày, không giờ) thì DST không ảnh hưởng: "ngày 31/3" vẫn là ngày 31/3. Nếu bài toán cần cả **giờ** (ví dụ "hạn lúc 23:59 ngày cuối kỳ"), hãy dùng {{ZonedDateTime}} với {{ZoneId}}, và cẩn thận với khoảng giờ không tồn tại (02:30 ngày chuyển DST) — JDK sẽ tự điều chỉnh, nhưng bạn phải viết test cho cả ngày thường lẫn ngày DST.

### Trong Spring Boot
Khai báo một bean {{Clock}} mang múi giờ kinh doanh và inject vào service:

~~~java
@Configuration
class TimeConfig {
    @Bean Clock clock() { return Clock.system(ZoneId.of("Asia/Ho_Chi_Minh")); }
}
~~~

Unit test tạo service trực tiếp với {{Clock.fixed}}, không cần Spring. Đừng để mỗi service tự gọi {{LocalDate.now()}} — như thế lại quay về dependency ẩn.

### Bẫy production hay gặp
- **Dùng {{LocalDate.now()}} không tham số**: phụ thuộc múi giờ JVM, server UTC lệch một ngày so với người dùng.
- **Tự cộng ngày bằng số 30/31**: sai độ dài tháng và năm nhuận. Dùng {{plusMonths}}/{{minusDays}}.
- **Off-by-one khi đếm ngày**: quên cộng 1 khiến "ngày cuối kỳ" báo còn 0. Test biên "đúng ngày cuối" và "hôm sau".
- **So sánh {{LocalDate}} với {{Instant}}**: hai kiểu không so trực tiếp được; phải quy về cùng kiểu qua {{ZoneId}}.
- **Đọc giờ hệ thống ở tầng khác**: service nhận clock nhưng một helper vẫn gọi {{LocalDate.now()}}. Grep {{now()}} không tham số để soát.

> Senior tip: với nghiệp vụ theo ngày, quy ước team nên là "không có {{now()}} không tham số trong domain code, chỉ có {{LocalDate.now(clock)}} với clock mang múi giờ kinh doanh". Khi review, grep {{LocalDate.now()}} là ra ngay chỗ vi phạm. Và luôn viết test biên: ngày cuối tháng, 29/2 năm nhuận, và khoảnh khắc nửa đêm ranh giới hai múi giờ.

### Ví dụ đời thực: gia hạn thuê bao lệch một ngày
Một dịch vụ thuê bao tính kỳ theo tháng, bắt đầu từ ngày đăng ký. Backend dùng {{LocalDate.now()}} trên server UTC để quyết định "đã hết kỳ chưa". Người dùng ở Việt Nam thấy bị chặn truy cập sớm một ngày vào cuối tháng, khi server đã sang ngày mới theo UTC nhưng Hà Nội vẫn còn trong ngày cũ. Đội điều tra: test chạy trên CI múi giờ UTC nên luôn xanh. Sau khi đổi sang {{LocalDate.now(clock)}} với {{ZoneId.of("Asia/Ho_Chi_Minh")}} và viết lại test bằng {{Clock.fixed}} cho cả hai múi giờ, lỗi không tái hiện. Họ cũng phát hiện thêm một off-by-one: "còn 1 ngày" bị báo là 0 vào đúng ngày cuối kỳ — sửa bằng cách cộng 1 khi đếm.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test nghiệp vụ theo ngày thế nào?', tôi nói: trước hết phân biệt mốc tuyệt đối ({{Instant}}) với ngày lịch ({{LocalDate}}). Token hết hạn thì dùng {{Instant}}, còn kỳ thanh toán hay hạn dùng trong ngày thì dùng {{LocalDate}} với {{Clock}} mang múi giờ kinh doanh, vì server UTC và người dùng UTC+7 lệch nhau một ngày. Tôi dùng {{plusMonths}} để cộng tháng — nó tự xử lý tháng dài ngắn và năm nhuận, nên 29/2 ra đúng. Đếm ngày còn lại tôi chốt quy ước bao gồm hôm nay và cộng 1, rồi test biên ngày cuối kỳ và hôm sau để bắt off-by-one. Test dùng {{Clock.fixed(instant, zone)}} để cố định cả thời điểm lẫn múi giờ, và tôi viết test cho cả hai múi giờ để chứng minh hành vi đúng. Không bao giờ dùng {{LocalDate.now()}} không tham số trong domain code."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "{{LocalDate}} khác {{Instant}} thế nào, khi nào dùng cái nào?", "Xử lý ngày cuối tháng và năm nhuận ra sao?", "Server UTC người dùng UTC+7 thì test thế nào?", và đưa một bài toán "còn N ngày" để hỏi off-by-one. Câu trả lời tốt: dùng {{LocalDate.now(clock)}} với múi giờ cố định, {{plusMonths}} cho tháng/năm nhuận, quy ước đếm rõ ràng kèm test biên, và {{Clock.fixed}} cho cả hai múi giờ. Bài tập dưới đây mô phỏng đúng bài toán kỳ thuê bao với các biên cuối tháng, năm nhuận và ranh giới múi giờ.`,
  exercises: [
    {
      title: 'SubscriptionService với Clock: ngày cuối kỳ, năm nhuận và múi giờ kinh doanh',
      prompt: `Hoàn thiện {{SubscriptionService}} nhận {{Clock}} qua constructor (clock đã mang múi giờ kinh doanh):

- {{today()}}: trả {{LocalDate.now(clock)}} (đã cho sẵn, không cần sửa).
- {{periodEnd(start, months)}}: ngày cuối kỳ = {{start.plusMonths(months).minusDays(1)}}. {{start}} null hoặc {{months <= 0}} thì ném {{IllegalArgumentException}}.
- {{daysRemaining(start, months)}}: số ngày còn lại **bao gồm cả hôm nay**; nếu hôm nay **trước** {{start}} hoặc **sau** ngày cuối kỳ thì trả 0 (ngoài kỳ). Công thức khi trong kỳ: {{ChronoUnit.DAYS.between(today, end) + 1}}.
- {{inCycle(start, months)}}: true khi {{today}} nằm trong đoạn từ {{start}} (bao gồm) đến {{periodEnd}} (bao gồm).

Test tạo {{Clock.fixed}} với các mốc cố định và các {{ZoneId}} khác nhau, nên kết quả phải không phụ thuộc thời gian chạy thật.`,
      starter: `import java.time.*;
import java.time.temporal.ChronoUnit;

class SubscriptionService {
    private final Clock clock;

    SubscriptionService(Clock clock) {
        this.clock = clock;
    }

    LocalDate today() { return LocalDate.now(clock); }

    LocalDate periodEnd(LocalDate start, int months) {
        throw new UnsupportedOperationException("TODO");
    }

    long daysRemaining(LocalDate start, int months) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean inCycle(LocalDate start, int months) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;
import java.time.temporal.ChronoUnit;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Clock fixed(String iso, String zone) {
        return Clock.fixed(Instant.parse(iso), ZoneId.of(zone));
    }
    static final LocalDate START = LocalDate.of(2026, 3, 1);
    public static void main(String[] args) {
        check("periodEnd handles month-end and short months", () -> {
            SubscriptionService s = new SubscriptionService(fixed("2026-03-15T00:00:00Z", "UTC"));
            eq(LocalDate.of(2026, 1, 31), s.periodEnd(LocalDate.of(2026, 1, 1), 1));
            eq(LocalDate.of(2026, 2, 14), s.periodEnd(LocalDate.of(2026, 1, 15), 1));
        });
        check("periodEnd handles leap year February", () -> {
            SubscriptionService s = new SubscriptionService(fixed("2026-03-15T00:00:00Z", "UTC"));
            eq(LocalDate.of(2024, 2, 29), s.periodEnd(LocalDate.of(2024, 2, 1), 1));
            eq(LocalDate.of(2026, 2, 28), s.periodEnd(LocalDate.of(2026, 2, 1), 1));
        });
        check("daysRemaining counts today inclusive and zero after the period", () -> {
            eq(31L, new SubscriptionService(fixed("2026-03-01T00:00:00Z", "UTC")).daysRemaining(START, 1));
            eq(1L, new SubscriptionService(fixed("2026-03-31T00:00:00Z", "UTC")).daysRemaining(START, 1));
            eq(0L, new SubscriptionService(fixed("2026-04-01T00:00:00Z", "UTC")).daysRemaining(START, 1));
        });
        check("inCycle is inclusive of both start and end", () -> {
            eq(true, new SubscriptionService(fixed("2026-03-15T00:00:00Z", "UTC")).inCycle(START, 1));
            eq(true, new SubscriptionService(fixed("2026-03-31T00:00:00Z", "UTC")).inCycle(START, 1));
            eq(false, new SubscriptionService(fixed("2026-02-28T00:00:00Z", "UTC")).inCycle(START, 1));
            eq(false, new SubscriptionService(fixed("2026-04-01T00:00:00Z", "UTC")).inCycle(START, 1));
        });
        check("business zone decides today: same instant, Hanoi in cycle, UTC not yet", () -> {
            SubscriptionService hcm = new SubscriptionService(fixed("2026-02-28T20:00:00Z", "Asia/Ho_Chi_Minh"));
            eq(true, hcm.inCycle(START, 1));
            eq(31L, hcm.daysRemaining(START, 1));
            SubscriptionService utc = new SubscriptionService(fixed("2026-02-28T20:00:00Z", "UTC"));
            eq(false, utc.inCycle(START, 1));
            eq(0L, utc.daysRemaining(START, 1));
        });
        check("non-positive months and null start are rejected", () -> {
            SubscriptionService s = new SubscriptionService(fixed("2026-03-15T00:00:00Z", "UTC"));
            try { s.periodEnd(LocalDate.of(2026, 1, 1), 0); throw new AssertionError("phai nem loi"); }
            catch (IllegalArgumentException expected) { /* ok */ }
            try { s.daysRemaining(LocalDate.of(2026, 1, 1), -1); throw new AssertionError("phai nem loi"); }
            catch (IllegalArgumentException expected) { /* ok */ }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;

class SubscriptionService {
    private final Clock clock;

    SubscriptionService(Clock clock) {
        this.clock = clock;
    }

    LocalDate today() { return LocalDate.now(clock); }

    LocalDate periodEnd(LocalDate start, int months) {
        if (start == null) throw new IllegalArgumentException("start required");
        if (months <= 0) throw new IllegalArgumentException("months must be positive");
        return start.plusMonths(months).minusDays(1);
    }

    long daysRemaining(LocalDate start, int months) {
        LocalDate end = periodEnd(start, months);
        LocalDate t = today();
        if (t.isBefore(start) || t.isAfter(end)) return 0;   // ngoai ky: chua vao hoac da qua
        return ChronoUnit.DAYS.between(t, end) + 1;          // +1: bao gom ca hom nay
    }

    boolean inCycle(LocalDate start, int months) {
        LocalDate end = periodEnd(start, months);
        LocalDate t = today();
        return !t.isBefore(start) && !t.isAfter(end);
    }
}`,
      hints: [
        '{{periodEnd}} chỉ là {{start.plusMonths(months).minusDays(1)}}; kiểm tra {{start == null}} và {{months <= 0}} trước. Dùng {{plusMonths}} để tự xử lý tháng dài ngắn và năm nhuận.',
        '{{daysRemaining}}: lấy {{end = periodEnd(...)}}; nếu {{today().isBefore(start) || today().isAfter(end)}} trả 0 (ngoài kỳ); ngược lại {{ChronoUnit.DAYS.between(today, end) + 1}} (cộng 1 để tính cả hôm nay).',
        '{{inCycle}}: {{!t.isBefore(start) && !t.isAfter(end)}} — bao gồm cả hai đầu mút. Đừng dùng {{LocalDate.now()}}; luôn đọc {{today()}} từ clock.',
      ],
      explain: `**Vì sao {{plusMonths}} chứ không phải số học tay.** {{start.plusMonths(1)}} với 2024-02-01 ra 2024-03-01, trừ 1 ngày ra 2024-02-29 — đúng năm nhuận. Với 2026-02-01 ra 2026-02-28. Tự cộng 30 ngày sẽ sai ở tháng 31 ngày và ở năm nhuận.

**Vì sao cộng 1 khi đếm ngày.** {{ChronoUnit.DAYS.between(1/3, 31/3)}} = 30 (đếm ranh giới nửa đêm), nhưng "còn bao nhiêu ngày" phải là 31 vì tính cả hôm nay. Quên +1 là off-by-one kinh điển; test biên "đúng ngày cuối kỳ còn 1" và "hôm sau còn 0" bắt được nó.

**Vì sao múi giờ quyết định kết quả.** Cùng {{Instant}} {{2026-02-28T20:00:00Z}}, ở UTC+7 là 1/3 (trong kỳ), ở UTC là 28/2 (chưa vào kỳ). {{Clock.fixed(instant, zone)}} cố định cả hai, nên test chứng minh được hành vi phụ thuộc múi giờ là đúng.

Lỗi hay gặp:
- Dùng {{LocalDate.now()}} không tham số: phụ thuộc múi giờ JVM, server UTC lệch một ngày.
- Cộng 30/31 ngày bằng tay: sai độ dài tháng và năm nhuận.
- Quên +1: ngày cuối kỳ báo còn 0.
- {{inCycle}} dùng {{isAfter(start)}} thay vì {{!isBefore(start)}}: loại mất ngày bắt đầu.
- Dùng {{Instant}} so với {{LocalDate}}: hai kiểu khác nhau, phải quy về cùng kiểu qua {{ZoneId}}.

Trong Spring Boot, khai báo {{@Bean Clock clock()}} mang {{ZoneId}} kinh doanh và inject; đừng gọi {{LocalDate.now()}} rải rác.`,
    },
  ],
  check: [
    {
      q: 'Nghiệp vụ "kỳ thuê bao từ ngày 1 đến cuối tháng, người dùng ở Việt Nam". Nên tính "hôm nay" bằng gì?',
      options: [
        '{{LocalDate.now()}} không tham số cho đơn giản',
        '{{LocalDate.now(clock)}} với clock mang {{ZoneId.of("Asia/Ho_Chi_Minh")}}',
        '{{Instant.now()}} rồi so sánh trực tiếp với {{LocalDate}}',
        'Chuỗi ngày theo định dạng dd/MM/yyyy',
      ],
      answer: 1,
      explain: `Ngày lịch phải gắn với múi giờ kinh doanh, nên dùng {{LocalDate.now(clock)}} với clock mang {{ZoneId}} cố định. {{LocalDate.now()}} dùng múi giờ JVM (server UTC) nên lệch ngày; {{Instant}} là mốc tuyệt đối không so trực tiếp với {{LocalDate}}; so sánh chuỗi ngày sai thứ tự và mất ngữ nghĩa lịch.`,
    },
    {
      q: '{{periodEnd}} của kỳ bắt đầu 2024-02-01 kéo dài 1 tháng là ngày nào?',
      options: [
        '2024-02-28',
        '2024-02-29',
        '2024-03-01',
        '2024-03-31',
      ],
      answer: 1,
      explain: `{{2024-02-01.plusMonths(1)}} = 2024-03-01, trừ 1 ngày = 2024-02-29. 2024 là năm nhuận nên tháng 2 có 29 ngày; {{plusMonths}} tự xử lý điều này. 2024-02-28 là kết quả nếu nhầm 2026 (không nhuận); 2024-03-01 là quên trừ 1; 2024-03-31 là cộng nhầm tháng.`,
    },
    {
      q: 'Vì sao {{daysRemaining}} phải cộng 1 sau {{ChronoUnit.DAYS.between(today, end)}}?',
      options: [
        'Vì {{between}} luôn trả kết quả âm',
        'Vì {{between}} đếm ranh giới nửa đêm, còn "số ngày còn lại" phải tính cả hôm nay',
        'Vì {{LocalDate}} không có method {{between}}',
        'Vì phải cộng 1 cho mọi phép đếm ngày trong Java',
      ],
      answer: 1,
      explain: `Từ 1/3 đến 31/3, {{between}} = 30 (số lần qua nửa đêm), nhưng còn 31 ngày nếu tính cả hôm nay. Cộng 1 biến "số ranh giới" thành "số ngày bao gồm hai đầu". {{between}} không âm khi today trước end; {{LocalDate}} có {{between}} qua {{ChronoUnit}}; và không phải mọi phép đếm ngày đều cộng 1 — chỉ khi quy ước bao gồm hôm nay.`,
    },
  ],
  related: ['testing-052', 'testing-006', 'testing-055'],
  tags: ['Clock', 'LocalDate', 'timezone', 'month-end', 'leap year', 'off-by-one', 'time testing'],
},
{
  id: 'lesson-testing-019',
  track: 'testing',
  order: 19,
  title: 'Test double cho luồng có transaction: fake Unit of Work rollback và strict mock đếm lời gọi',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao mock thuần không kiểm chứng được rollback và fake có trạng thái mạnh hơn ở đâu',
    'Tự viết fake Unit of Work dùng snapshot để commit/rollback và strict mock chỉ nhận đúng lời gọi hợp đồng',
    'Viết test chứng minh khi thanh toán lỗi thì tồn kho được hoàn lại và không gửi thông báo',
  ],
  body: `**Tóm tắt:** Test double không chỉ để "thay dữ liệu". Với luồng có transaction, bạn cần một fake **giữ đúng ngữ nghĩa rollback** (khôi phục trạng thái như chưa có gì xảy ra) và một mock **chặt** chỉ nhận đúng lời gọi hợp đồng. Bài này viết cả hai bằng Java thuần, rồi dùng chúng để chứng minh: khi thanh toán lỗi, tồn kho được hoàn lại và khách không nhận thông báo.

### Vì sao transaction là thứ phải test, không phải thứ để tin
Một đơn hàng thường đi qua ba bước: trừ tồn kho, trừ tiền, gửi thông báo. Trong database thật, ba bước này có thể nằm trong một transaction: nếu bước 2 lỗi, database tự bỏ toàn bộ thay đổi của bước 1. Nhưng khi tách service, bạn phải tự gọi rollback; nếu quên, tồn kho bị trừ mà tiền không bị trừ — hàng "biến mất" trên sổ sách.

Test phải chứng minh điều đó. Nếu chỉ mock repository bằng Mockito rồi {{verify(repo).save(...)}}, bạn không kiểm tra được rollback, vì mock không có trạng thái để khôi phục. Đó là lúc **fake có trạng thái** (in-memory, có snapshot) mạnh hơn mock.

### Bốn khái niệm cần phân biệt (giải thích từ gốc)
- **Transaction (giao dịch)**: một nhóm thao tác phải "được ăn cả, ngã về không". Ví dụ đời thường: rút tiền khỏi ví A rồi bỏ vào ví B — nếu bỏ vào B thất bại, tiền phải quay lại ví A.
- **Commit**: chốt thay đổi, không quay lại.
- **Rollback**: huỷ toàn bộ thay đổi kể từ lúc bắt đầu, trả dữ liệu về đúng trạng thái ban đầu.
- **Snapshot (ảnh chụp)**: bản sao trạng thái tại một thời điểm, dùng để khôi phục. Fake transaction giữ một bản sao map tồn kho khi {{begin}}.

### Fake Unit of Work: rollback bằng snapshot
Ý tưởng: fake giữ **cùng một map tồn kho** với fake repository. Khi {{begin}}, nó sao chép map ra một snapshot. Khi {{rollback}}, nó xoá map hiện tại rồi đổ snapshot trở lại.

~~~seq
title: Thanh toán lỗi: rollback tồn kho, không gửi thông báo
actors: Service | Fake kho | Payment | Notifier
Service -> Fake kho: begin, chụp snapshot tồn kho
Service -> Fake kho: trừ tồn kho
Service -> Payment: charge tiền khách
Payment --> Service: ném PaymentDeclinedException
Service -> Fake kho: rollback về snapshot
note Service..Notifier: nhánh lỗi không gọi notifier
~~~
Test khẳng định tồn kho quay về đúng số cũ (state) và notifier không được gọi (interaction).

~~~java
interface UnitOfWork {
    void begin();
    void commit();
    void rollback();
}

class FakeUnitOfWork implements UnitOfWork {
    private final Map<String, Integer> stock;      // dùng CHUNG map với fake repository
    private Map<String, Integer> snapshot;          // ảnh chụp khi begin
    private boolean active, committed, rolledBack;

    FakeUnitOfWork(Map<String, Integer> stock) { this.stock = stock; }

    public void begin() {
        snapshot = new HashMap<>(stock);            // bản sao, không phải tham chiếu
        active = true; committed = false; rolledBack = false;
    }
    public void commit() {
        if (!active) throw new IllegalStateException("không có transaction");
        active = false; committed = true;           // giữ nguyên thay đổi
    }
    public void rollback() {
        if (!active) throw new IllegalStateException("không có transaction");
        stock.clear(); stock.putAll(snapshot);      // khôi phục từ ảnh chụp
        active = false; rolledBack = true;
    }
    boolean committed() { return committed; }
    boolean rolledBack() { return rolledBack; }
}
~~~

Điểm quan trọng: {{snapshot = new HashMap<>(stock)}} là **bản sao nông** của map. Vì giá trị ở đây là {{Integer}} bất biến, bản sao này đủ để khôi phục. Nếu giá trị là object mutable, bạn phải sao sâu, nếu không "khôi phục" chỉ là khôi phục tham chiếu — object vẫn bị sửa.

### Strict mock: chỉ nhận đúng lời gọi đã khai báo
Mock "chặt" (strict mock) không chỉ ghi lại lời gọi mà còn **từ chối lời gọi ngoài dự kiến**. Nó giống một hợp đồng: "chỉ được gọi đúng một lần với đúng orderId".

~~~java
class StrictNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    public void orderPlaced(String orderId) { calls.add(orderId); }

    void verifyExactlyOne(String orderId) {
        if (calls.size() != 1 || !calls.get(0).equals(orderId))
            throw new AssertionError("mong đợi đúng 1 lần " + orderId + ", nhận " + calls);
    }
    void verifyNoCall() {
        if (!calls.isEmpty()) throw new AssertionError("không được gọi, nhưng nhận " + calls);
    }
    int calls() { return calls.size(); }
}
~~~

{{verifyExactlyOne}} là interaction verification; {{calls}} là state của chính spy. Khi test đỏ, thông báo in ra cả danh sách lời gọi, giúp debug nhanh hơn dòng {{expected 1 but was 2}} của Mockito.

### Hai kiểu kiểm chứng trong cùng một test
| Kiểm chứng | Câu hỏi | Ví dụ trong bài |
|---|---|---|
| State verification | Trạng thái cuối có đúng không? | Tồn kho còn 7, uow committed = true |
| Interaction verification | Đã gọi collaborator đúng cách chưa? | Notifier nhận đúng một lần "ORD-1" |

Một test tốt thường dùng state cho phần dữ liệu và interaction cho phần tác dụng phụ không nhìn thấy được. Trong bài này, "tồn kho còn 7" là state, "gửi đúng một thông báo" là interaction.

### Bẫy production hay gặp
- **Quên rollback trong nhánh catch**: service chỉ log lỗi rồi ném tiếp, không gọi {{uow.rollback()}}. Test happy path vẫn xanh, nhưng khi thanh toán lỗi thì tồn kho bị trừ vĩnh viễn.
- **Snapshot chỉ chụp một phần**: fake chỉ sao chép map tồn kho mà quên map giá, nên rollback xong tồn kho đúng nhưng giá về 0. Fake phải mô phỏng đúng phạm vi transaction.
- **Dùng mock cho repository có trạng thái**: mock trả về object cố định, không nhớ lần {{save}} trước, nên không thể test chuỗi đọc-sửa-ghi. Đây là dấu hiệu nên đổi sang fake.
- **Strict mock quá chặt ở tầng domain**: yêu cầu đúng thứ tự {{reserve}} trước {{charge}} là chi tiết cài đặt; refactor đổi thứ tự sẽ làm test đỏ dù nghiệp vụ không đổi. Chỉ strict ở biên có hợp đồng thật (thanh toán, thông báo).
- **commit/rollback không idempotent**: gọi hai lần {{rollback}} làm snapshot cũ ghi đè thay đổi mới. Trong code thật, transaction manager không cho rollback khi không active; fake nên ném lỗi để bắt bug sớm.

> Senior tip: khi review một test có rollback, hãy hỏi "nếu bước giữa ném lỗi, test này có chứng minh dữ liệu quay về ban đầu không?". Nếu test chỉ kiểm tra happy path, bạn chưa test transaction — bạn chỉ test một đường thẳng.

### Ví dụ đời thực: 1.200 đơn "mất hàng" sau khi đổi cổng thanh toán
Một hệ thống bán lẻ đổi cổng thanh toán mới. Cổng mới thỉnh thoảng trả về lỗi "declined" sau 2 giây. Service đặt hàng có {{try}} nhưng nhánh {{catch}} chỉ ghi log, không rollback. Trong 3 ngày, 1.200 đơn bị trừ tồn kho mà không thu được tiền: kho báo thiếu 1.200 sản phẩm, đối soát sổ sách lệch. Đội viết lại test với fake Unit of Work: mỗi case lỗi đều khẳng định tồn kho về đúng số ban đầu và notifier không được gọi. Sau khi sửa, 1.200 đơn tồn kho được hoàn, và test mới chặn được lỗi tái phát trong CI.

### Trả lời mẫu khi phỏng vấn
"Khi interviewer hỏi tôi test transaction thế nào, tôi nói: mock thuần không đủ, vì mock không có trạng thái để rollback. Tôi viết một fake Unit of Work giữ chung map với fake repository, chụp snapshot khi begin và khôi phục khi rollback. Với thông báo, tôi dùng strict mock chỉ nhận đúng một lời gọi với đúng orderId. Test của tôi có hai lớp: state verification cho tồn kho và commit/rollback, interaction verification cho việc gửi thông báo. Tôi luôn có case thanh toán bị từ chối và case hết hàng, khẳng định tồn kho quay về ban đầu và không có thông báo nào được gửi. Tôi giữ strict mock ở biên hệ thống như thanh toán và thông báo, còn logic domain thì ưu tiên state verification để refactor không làm test đỏ. Nếu dùng Spring, tôi để transaction manager lo rollback thật, còn unit test thì dùng fake để kiểm chứng logic gọi rollback đúng chỗ."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Test transaction rollback thế nào?", "fake khác mock ở chỗ nào khi cần rollback?", "vì sao verify quá chặt làm test khó refactor?", và đưa một service gọi thanh toán rồi hỏi bạn viết test cho nhánh lỗi. Câu trả lời tốt là: fake có snapshot cho state, strict mock cho interaction ở biên, và luôn có case lỗi để chứng minh rollback. Bài tập dưới đây bắt bạn tự viết cả hai.`,
  exercises: [
    {
      title: 'Fake Unit of Work có rollback và strict mock cho OrderService',
      prompt: `Cho sẵn interface {{UnitOfWork}}, {{InventoryRepository}}, {{PaymentGateway}}, {{Notifier}} và các class {{Inventory}}, {{PaymentDeclinedException}}, {{OrderService}}. Hãy hoàn thiện hai test double:

- {{FakeUnitOfWork}}: {{begin()}} sao chép map tồn kho ra snapshot; {{commit()}} đánh dấu committed; {{rollback()}} khôi phục map từ snapshot và đánh dấu rolledBack. Gọi {{commit}} hoặc {{rollback}} khi không có transaction phải ném {{IllegalStateException}}.
- {{StrictNotifier}}: {{orderPlaced(orderId)}} ghi lại lời gọi; {{verifyExactlyOne(orderId)}} ném {{AssertionError}} nếu không đúng một lần với đúng orderId; {{verifyNoCall()}} ném {{AssertionError}} nếu có lời gọi; {{calls()}} trả số lời gọi.

Không dùng Mockito. Lưu ý fake phải dùng **cùng map** với {{Inventory}} để rollback có ý nghĩa.`,
      starter: `import java.util.*;

interface UnitOfWork {
    void begin();
    void commit();
    void rollback();
}

interface InventoryRepository {
    void reserve(String sku, int qty);
    int stock(String sku);
}

interface PaymentGateway {
    void charge(String orderId, long amount);
}

interface Notifier {
    void orderPlaced(String orderId);
}

class PaymentDeclinedException extends RuntimeException {
    PaymentDeclinedException(String message) { super(message); }
}

class Inventory implements InventoryRepository {
    private final Map<String, Integer> stock;
    Inventory(Map<String, Integer> stock) { this.stock = stock; }
    @Override public void reserve(String sku, int qty) {
        Integer have = stock.get(sku);
        if (have == null || have < qty) throw new IllegalStateException("hết hàng: " + sku);
        stock.put(sku, have - qty);
    }
    @Override public int stock(String sku) { return stock.getOrDefault(sku, 0); }
}

class FakeUnitOfWork implements UnitOfWork {
    private final Map<String, Integer> stock;
    FakeUnitOfWork(Map<String, Integer> stock) { this.stock = stock; }
    @Override public void begin() { throw new UnsupportedOperationException("TODO"); }
    @Override public void commit() { throw new UnsupportedOperationException("TODO"); }
    @Override public void rollback() { throw new UnsupportedOperationException("TODO"); }
    boolean committed() { throw new UnsupportedOperationException("TODO"); }
    boolean rolledBack() { throw new UnsupportedOperationException("TODO"); }
}

class StrictNotifier implements Notifier {
    @Override public void orderPlaced(String orderId) { throw new UnsupportedOperationException("TODO"); }
    void verifyExactlyOne(String orderId) { throw new UnsupportedOperationException("TODO"); }
    void verifyNoCall() { throw new UnsupportedOperationException("TODO"); }
    int calls() { throw new UnsupportedOperationException("TODO"); }
}

class OrderService {
    private final UnitOfWork uow;
    private final InventoryRepository inventory;
    private final PaymentGateway payment;
    private final Notifier notifier;

    OrderService(UnitOfWork uow, InventoryRepository inventory, PaymentGateway payment, Notifier notifier) {
        this.uow = uow;
        this.inventory = inventory;
        this.payment = payment;
        this.notifier = notifier;
    }

    void placeOrder(String orderId, String sku, int qty) {
        uow.begin();
        try {
            inventory.reserve(sku, qty);
            payment.charge(orderId, qty * 1_000L);
            notifier.orderPlaced(orderId);
            uow.commit();
        } catch (RuntimeException e) {
            uow.rollback();
            throw e;
        }
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void throwsType(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); } catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("mong đợi " + type.getSimpleName() + " nhưng nhận " + t.getClass().getSimpleName());
        }
        throw new AssertionError("mong đợi " + type.getSimpleName() + " nhưng không ném gì");
    }
    static Map<String, Integer> stock() {
        Map<String, Integer> m = new HashMap<>();
        m.put("SKU-1", 10);
        return m;
    }
    static PaymentGateway ok() { return (id, amount) -> { }; }
    static PaymentGateway declined() {
        return (id, amount) -> { throw new PaymentDeclinedException("bị từ chối"); };
    }
    public static void main(String[] args) {
        check("happy path: stock decreases, commit once, one notification", () -> {
            Map<String, Integer> stock = stock();
            FakeUnitOfWork uow = new FakeUnitOfWork(stock);
            StrictNotifier notifier = new StrictNotifier();
            new OrderService(uow, new Inventory(stock), ok(), notifier).placeOrder("ORD-1", "SKU-1", 3);
            eq(7, stock.get("SKU-1"));
            eq(true, uow.committed());
            eq(false, uow.rolledBack());
            notifier.verifyExactlyOne("ORD-1");
            eq(1, notifier.calls());
        });
        check("out of stock: rollback, no notification, no commit", () -> {
            Map<String, Integer> stock = stock();
            FakeUnitOfWork uow = new FakeUnitOfWork(stock);
            StrictNotifier notifier = new StrictNotifier();
            OrderService service = new OrderService(uow, new Inventory(stock), ok(), notifier);
            throwsType(IllegalStateException.class, () -> service.placeOrder("ORD-2", "SKU-1", 99));
            eq(10, stock.get("SKU-1"));
            eq(false, uow.committed());
            eq(true, uow.rolledBack());
            notifier.verifyNoCall();
        });
        check("payment declined: stock restored, no notification", () -> {
            Map<String, Integer> stock = stock();
            FakeUnitOfWork uow = new FakeUnitOfWork(stock);
            StrictNotifier notifier = new StrictNotifier();
            OrderService service = new OrderService(uow, new Inventory(stock), declined(), notifier);
            throwsType(PaymentDeclinedException.class, () -> service.placeOrder("ORD-3", "SKU-1", 3));
            eq(10, stock.get("SKU-1"));
            eq(true, uow.rolledBack());
            notifier.verifyNoCall();
        });
        check("strict notifier rejects a second call", () -> {
            StrictNotifier notifier = new StrictNotifier();
            notifier.orderPlaced("ORD-1");
            notifier.orderPlaced("ORD-1");
            throwsType(AssertionError.class, () -> notifier.verifyExactlyOne("ORD-1"));
        });
        check("commit and rollback without begin are rejected", () -> {
            FakeUnitOfWork uow = new FakeUnitOfWork(stock());
            throwsType(IllegalStateException.class, uow::commit);
            throwsType(IllegalStateException.class, uow::rollback);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

interface UnitOfWork {
    void begin();
    void commit();
    void rollback();
}

interface InventoryRepository {
    void reserve(String sku, int qty);
    int stock(String sku);
}

interface PaymentGateway {
    void charge(String orderId, long amount);
}

interface Notifier {
    void orderPlaced(String orderId);
}

class PaymentDeclinedException extends RuntimeException {
    PaymentDeclinedException(String message) { super(message); }
}

class Inventory implements InventoryRepository {
    private final Map<String, Integer> stock;
    Inventory(Map<String, Integer> stock) { this.stock = stock; }
    @Override public void reserve(String sku, int qty) {
        Integer have = stock.get(sku);
        if (have == null || have < qty) throw new IllegalStateException("hết hàng: " + sku);
        stock.put(sku, have - qty);
    }
    @Override public int stock(String sku) { return stock.getOrDefault(sku, 0); }
}

class FakeUnitOfWork implements UnitOfWork {
    private final Map<String, Integer> stock;
    private Map<String, Integer> snapshot;
    private boolean active, committed, rolledBack;

    FakeUnitOfWork(Map<String, Integer> stock) { this.stock = stock; }

    @Override public void begin() {
        snapshot = new HashMap<>(stock);   // bản sao nông: giá trị Integer bất biến
        active = true;
        committed = false;
        rolledBack = false;
    }

    @Override public void commit() {
        if (!active) throw new IllegalStateException("không có transaction");
        active = false;
        committed = true;
    }

    @Override public void rollback() {
        if (!active) throw new IllegalStateException("không có transaction");
        stock.clear();
        stock.putAll(snapshot);
        active = false;
        rolledBack = true;
    }

    boolean committed() { return committed; }
    boolean rolledBack() { return rolledBack; }
}

class StrictNotifier implements Notifier {
    private final List<String> calls = new ArrayList<>();

    @Override public void orderPlaced(String orderId) { calls.add(orderId); }

    void verifyExactlyOne(String orderId) {
        if (calls.size() != 1 || !calls.get(0).equals(orderId))
            throw new AssertionError("mong đợi đúng 1 lần " + orderId + ", nhận " + calls);
    }

    void verifyNoCall() {
        if (!calls.isEmpty()) throw new AssertionError("không được gọi, nhưng nhận " + calls);
    }

    int calls() { return calls.size(); }
}

class OrderService {
    private final UnitOfWork uow;
    private final InventoryRepository inventory;
    private final PaymentGateway payment;
    private final Notifier notifier;

    OrderService(UnitOfWork uow, InventoryRepository inventory, PaymentGateway payment, Notifier notifier) {
        this.uow = uow;
        this.inventory = inventory;
        this.payment = payment;
        this.notifier = notifier;
    }

    void placeOrder(String orderId, String sku, int qty) {
        uow.begin();
        try {
            inventory.reserve(sku, qty);
            payment.charge(orderId, qty * 1_000L);
            notifier.orderPlaced(orderId);
            uow.commit();
        } catch (RuntimeException e) {
            uow.rollback();
            throw e;
        }
    }
}`,
      hints: [
        '{{begin()}} phải dùng {{new HashMap<>(stock)}} để tạo bản sao, không gán thẳng {{snapshot = stock}} (gán thẳng thì rollback không có tác dụng).',
        '{{rollback()}}: {{stock.clear()}} rồi {{stock.putAll(snapshot)}}. Đánh dấu {{rolledBack = true}} và {{active = false}}.',
        'Strict mock: dùng một {{List<String>}} làm nơi ghi; {{verifyExactlyOne}} kiểm tra {{calls.size() == 1}} và phần tử đầu bằng orderId; {{verifyNoCall}} kiểm tra danh sách rỗng.',
      ],
      explain: `Bài này tách rõ hai loại test double và hai kiểu kiểm chứng:

- Fake Unit of Work giữ **trạng thái thật** trong map, nên test được cả rollback. Đây là state verification: nhìn tồn kho cuối cùng và cờ committed/rolledBack.
- Strict mock chỉ ghi lời gọi và tự kiểm tra, nên test được interaction verification: đúng một thông báo, đúng orderId.

Lỗi hay gặp:
- Gán {{snapshot = stock}} thay vì sao chép: hai biến trỏ cùng map, {{rollback}} không khôi phục được gì.
- Quên {{active}} nên {{commit}} hai lần vẫn "thành công"; test không bắt được lỗi gọi sai thứ tự.
- Dùng {{verifyNoCall}} sai chỗ: nó chỉ đúng khi service không gửi thông báo lúc lỗi; nếu service gửi trước khi kiểm tra số dư thì test sẽ đỏ — đó chính là bug cần bắt.
- Mock repository bằng Mockito: không có state để rollback, test chỉ kiểm tra số lần gọi chứ không chứng minh dữ liệu hoàn lại.

Trong Spring thật, {{@Transactional}} lo rollback ở tầng database; fake ở đây mô phỏng đúng hợp đồng đó để unit test không cần database.`,
    },
  ],
  check: [
    {
      q: 'Vì sao mock repository bằng Mockito không kiểm chứng được rollback?',
      options: [
        'Mockito không hỗ trợ method {{rollback}}',
        'Mock không giữ trạng thái để khôi phục, chỉ ghi lại lời gọi',
        'Mock luôn ném {{NullPointerException}} khi có lỗi',
        'Rollback chỉ chạy trong database thật, không có gì để test',
      ],
      answer: 1,
      explain: `Mock chỉ trả về giá trị đã cấu hình và ghi lại lời gọi; nó không nhớ lần {{save}} trước để "hoàn tác". Fake có trạng thái (map + snapshot) mới mô phỏng được commit/rollback. Mockito hoàn toàn có thể verify {{rollback}} được gọi, nhưng không chứng minh dữ liệu đã quay về ban đầu. Rollback là hợp đồng nghiệp vụ phải test, không phải chi tiết database.`,
    },
    {
      q: 'Trong test "thanh toán bị từ chối", khẳng định nào là interaction verification?',
      options: [
        'Tồn kho trở lại 10',
        '{{uow.rolledBack()}} là true',
        '{{notifier.verifyNoCall()}} — không có thông báo nào được gửi',
        '{{uow.committed()}} là false',
      ],
      answer: 2,
      explain: `Interaction verification kiểm tra service đã gọi collaborator đúng cách. Việc không gửi thông báo là một tương tác (không có lời gọi) quan sát được qua strict mock. Tồn kho, committed, rolledBack là trạng thái của fake, thuộc state verification. Cả hai đều cần, nhưng câu hỏi hỏi interaction nên đáp án là verifyNoCall.`,
    },
    {
      q: 'Fake Unit of Work gán {{snapshot = stock}} thay vì {{new HashMap<>(stock)}} sẽ dẫn tới điều gì?',
      options: [
        'Test vẫn đúng vì map là tham chiếu',
        '{{rollback}} không khôi phục được gì vì snapshot và stock là cùng một map',
        'Ném {{ConcurrentModificationException}}',
        'Fake tự động sao sâu mọi object',
      ],
      answer: 1,
      explain: `Gán thẳng khiến {{snapshot}} và {{stock}} trỏ cùng một object; mọi thay đổi của service cũng làm thay đổi "snapshot", nên {{rollback}} chỉ là xoá rồi đổ lại chính trạng thái đã bị sửa. Phải tạo bản sao bằng constructor {{HashMap}}. Bản sao nông đủ ở đây vì giá trị là {{Integer}} bất biến; object mutable cần sao sâu.`,
    },
  ],
  related: ['testing-017', 'testing-003', 'testing-057'],
  tags: ['test double', 'transaction', 'rollback', 'fake', 'strict mock', 'snapshot', 'unit test'],
},
{
  id: 'lesson-testing-020',
  track: 'testing',
  order: 20,
  title: 'Cache TTL với sliding expiration: test bằng Clock cố định và fake clock',
  level: 'senior',
  minutes: 30,
  goals: [
    'Phân biệt TTL cache (hết hạn tuyệt đối từ lúc put) với sliding expiration (gia hạn mỗi lần get) và mốc gia hạn',
    'Dùng {{Clock.fixed}}, {{Clock.offset}} và fake clock (MutableClock) để test cache TTL mà không {{Thread.sleep}}',
    'Viết cache có TTL + sliding expiration và test ba mốc: trước hạn, đúng hạn, sau hạn',
  ],
  body: `**Tóm tắt:** lesson-testing-014 dạy tính phí trễ hạn theo ngày: một ngày hạn duy nhất, so sánh "bây giờ" với ngày hẹn (absolute expiration). Bài này đi góc khác — **cache có TTL**: mỗi entry có mốc hết hạn riêng, và **sliding expiration (trượt hạn)**: mỗi lần {{get}} thành công đẩy mốc hết hạn về {{now + ttl}}, tức có một **mốc gia hạn (renewal point)** mỗi khi entry được dùng. Tiêm {{java.time.Clock}} vào cache, production dùng {{Clock.systemUTC()}}, test dùng {{Clock.fixed()}} hoặc {{Clock.offset()}} để kiểm tra ba mốc — trước hạn, đúng hạn, sau hạn — mà không cần {{Thread.sleep}}.

### TTL cache, absolute expiration và sliding expiration
**TTL (time to live)** là khoảng thời gian một entry còn hợp lệ kể từ khi put. Hết TTL thì entry bị coi như không có.

**Absolute expiration (hạn tuyệt đối)**: mốc hết hạn = {{putTime + ttl}}, get không làm thay đổi mốc này. Ví dụ put lúc 0 phút, TTL 10 phút → hết hạn tại 10 phút bất kể bạn đọc entry mấy lần.

**Sliding expiration (trượt hạn)**: mỗi lần {{get}} thành công, mốc hết hạn bị đẩy về {{now + ttl}}. Entry "còn sống" nếu vẫn được dùng liên tục.

Timeline sliding với TTL 10 phút:

| Thời điểm | Hành động | Mốc hết hạn sau hành động | Kết quả |
|---|---|---|---|
| 0 phút | put "A" | 10 phút | "A" |
| 5 phút | get "A" | 15 phút | "A" |
| 12 phút | get "A" | 22 phút | "A" |
| 22 phút | get "A" | — (bị xoá) | null |

Lưu ý tại đúng mốc 22 phút: {{now}} bằng mốc hết hạn, điều kiện {{!now.isBefore(expiresAt)}} đúng nên entry bị xoá và trả null. Đây là mốc biên dễ bị sai: nếu dùng {{now.isAfter(expiresAt)}} thì tại đúng 22 phút kết quả lại sai (entry vẫn được trả).

### Tại sao test cache TTL cần Clock
Cache quyết định "còn hạn hay không" bằng cách so sánh {{now}} với mốc hết hạn. Nếu code gọi {{Instant.now()}} bên trong, test không thể điều khiển được {{now}}:
- Không thể test "đúng hạn" mà không chờ thật 10 phút.
- Không thể lặp lại cùng kết quả trên các máy khác nhau.
- {{Thread.sleep(600000)}} để chờ 10 phút TTL làm suite chậm và vẫn flaky khi CI tải cao.

Giải pháp: **tiêm {{Clock}}** vào cache. Production nhận {{Clock.systemUTC()}}; test nhận {{Clock.fixed()}} (đóng băng tại một mốc), {{Clock.offset()}} (dịch mốc mà không cần clock mutable) hoặc một **fake clock** nhỏ (có method {{advance}}) để chạy nhiều bước trong cùng một test.

### Code: cache TTL với sliding expiration
~~~java
class ExpiringCache<V> {
    private final Clock clock;
    private final Duration ttl;
    private final Map<String, Entry<V>> map = new HashMap<>();

    static class Entry<V> {
        V value;
        Instant expiresAt;
        Entry(V value, Instant expiresAt) {
            this.value = value;
            this.expiresAt = expiresAt;
        }
    }

    ExpiringCache(Clock clock, Duration ttl) {
        this.clock = clock;
        this.ttl = ttl;
    }

    void put(String key, V value) {
        map.put(key, new Entry<>(value, clock.instant().plus(ttl)));
    }

    V get(String key) {
        Entry<V> e = map.get(key);
        if (e == null) return null;
        Instant now = clock.instant();
        if (!now.isBefore(e.expiresAt)) {   // now >= hạn: đã hết hạn
            map.remove(key);
            return null;
        }
        e.expiresAt = now.plus(ttl);        // sliding: gia hạn mốc
        return e.value;
    }

    int size() {
        Instant now = clock.instant();
        map.entrySet().removeIf(e -> !now.isBefore(e.getValue().expiresAt));
        return map.size();
    }

    Duration remainingTtl(String key) {
        Entry<V> e = map.get(key);
        if (e == null) return Duration.ZERO;
        Instant now = clock.instant();
        if (!now.isBefore(e.expiresAt)) {
            map.remove(key);
            return Duration.ZERO;
        }
        return Duration.between(now, e.expiresAt);
    }
}
~~~

Ba mốc cần test: trước hạn (trả value), đúng hạn ({{!now.isBefore(expiresAt)}} đúng nên xoá và trả null), sau hạn (null). Chỉ test "trước hạn" là chưa đủ, vì lỗi off-by-one thường nằm ở đúng mốc.

### fixed, offset và fake clock dùng khi nào
| Công cụ | Ý nghĩa | Dùng khi |
|---|---|---|
| {{Clock.fixed(instant, zone)}} | Luôn trả cùng một instant | Test một mốc cố định, kiểm tra biên "trước hạn / đúng hạn / sau hạn" |
| {{Clock.offset(base, duration)}} | Trả clock mới: mỗi lần đọc là thời điểm của clock nền cộng thêm khoảng | Test "sau 9 phút 59 giây", "sau 10 phút 1 giây" mà không cần clock mutable |
| Fake clock (MutableClock) | Giữ {{Instant}} có thể thay, test gọi {{advance}} | Test chuỗi nhiều bước (put → get → advance → get) trong cùng một test |

### Bẫy production hay gặp
- **Đo "đã trôi qua bao lâu" bằng {{Instant.now()}}**: đồng hồ tường có thể bị NTP chỉnh lùi/tới, làm khoảng đo sai hoặc âm. Dùng {{System.nanoTime()}} để đo elapsed/timeout, dùng {{Clock}} chỉ cho mốc nghiệp vụ (hạn dùng, TTL).
- **Sliding expiration không mong muốn**: entry bị đọc liên tục sẽ không bao giờ hết hạn, map phình bộ nhớ. Dùng absolute expiration cho dữ liệu phải được làm mới định kỳ.
- **Quên tiêm clock vào helper**: cache nhận {{Clock}} nhưng hàm phụ vẫn gọi {{Instant.now()}}. Test xanh vì nhánh không chạy, production sai.
- **{{Thread.sleep}} để chờ TTL**: 10 phút không thể chờ thật trong unit test; fake clock chạy trong micro giây và deterministic.
- **So sánh {{Instant}} bằng {{equals}} sau khi qua database**: PostgreSQL {{timestamptz}} lưu micro giây, lưu rồi đọc lại bị cắt nano giây nên {{equals}} trả false. Dùng {{truncatedTo(ChronoUnit.MICROS)}} hoặc so sánh bằng {{isBefore}}.

> Senior tip: hãy làm quy ước team "không có {{now()}} không tham số trong code nghiệp vụ" — chỉ cho thời gian đi qua constructor hoặc bean như mọi dependency khác. Review chỉ cần grep {{\\.now()}} là tìm chỗ vi phạm. Với cache, nhớ phân biệt mốc tuyệt đối (hạn dùng) với khoảng thời gian (elapsed): {{Instant}} và {{Clock}} cho mốc, {{System.nanoTime()}} cho khoảng.

### Ví dụ đời thực: cache giá vàng hết hạn sớm 1 phút mỗi ngày
Một app hiển thị giá vàng làm mới mỗi 10 phút. Cache dùng {{Instant.now()}} và TTL 10 phút. Trên staging (UTC) test xanh, nhưng production ở múi giờ Việt Nam có một ngày giá bị "đứng" 11 phút vì đồng hồ hệ thống được NTP chỉnh nhẹ. Người dùng gọi hỗ trợ, đối soát số liệu lệch. Đội đổi sang {{Clock}} tiêm từ bean, test bằng {{Clock.fixed}} cho ba mốc 9 phút 59 giây, 10 phút, 10 phút 1 giây, và bằng fake clock cho chuỗi trượt hạn. Sau khi sửa, không còn báo cáo lệch, suite chạy dưới 100 mili giây.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi test cache TTL thế nào mà không sleep, tôi nói: cache so sánh "bây giờ" với mốc hết hạn, nên {{Instant.now()}} bên trong là dependency ẩn. Tôi tiêm {{Clock}} vào cache: production dùng {{Clock.systemUTC()}}, test dùng {{Clock.fixed()}} đóng băng mốc hoặc {{Clock.offset()}} dịch tương đối. Với sliding expiration, mỗi get giãn hạn lại, nên tôi dùng fake clock có {{advance}} để chạy nhiều bước trong một test và kiểm tra ba mốc: trước hạn trả value, đúng hạn trả null và xoá entry, sau hạn trả null. Tôi cũng dùng {{System.nanoTime()}} cho khoảng thời gian, {{Clock}} cho mốc nghiệp vụ, vì đồng hồ tường có thể bị NTP chỉnh."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "sliding expiration khác absolute expiration ở đâu?", "test cache TTL ra sao mà không Thread.sleep?", "vì sao không đo TTL bằng {{Instant.now()}}?", "Clock.fixed khác Clock.offset như thế nào?". Câu trả lời tốt: absolute expiration hạn cố định từ lúc put, sliding giãn hạn mỗi lần get; tiêm Clock, dùng fixed/offset/fake clock, phủ ba mốc biên; không dùng Instant.now() cho elapsed vì NTP có thể chỉnh đồng hồ.`,
  exercises: [
    {
      title: 'ExpiringCache với Clock: TTL, trượt hạn và remainingTtl',
      prompt: `Hoàn thiện {{ExpiringCache<V>}} nhận {{Clock}} và {{Duration ttl}} qua constructor:

- {{put(key, value)}}: lưu value với mốc hết hạn {{clock.instant().plus(ttl)}}.
- {{get(key)}}: trả null nếu chưa có hoặc đã hết hạn ({{!now.isBefore(expiresAt)}}); nếu đã hết hạn thì xoá entry. Nếu còn hạn, **đẩy mốc hết hạn** về {{now + ttl}} (sliding expiration) rồi trả value.
- {{size()}}: xoá các entry đã hết hạn rồi trả số entry còn lại.
- {{remainingTtl(key)}}: trả {{Duration}} còn lại; {{Duration.ZERO}} nếu chưa có hoặc đã hết hạn (và xoá entry nếu hết hạn).

Test dùng {{Clock.fixed}}, {{Clock.offset}} và một {{MutableClock}} nhỏ, nên kết quả không phụ thuộc thời gian chạy thật.`,
      starter: `import java.time.*;
import java.util.*;

class ExpiringCache<V> {
    private final Clock clock;
    private final Duration ttl;
    private final Map<String, Entry<V>> map = new HashMap<>();

    static class Entry<V> {
        V value;
        Instant expiresAt;
        Entry(V value, Instant expiresAt) {
            this.value = value;
            this.expiresAt = expiresAt;
        }
    }

    ExpiringCache(Clock clock, Duration ttl) {
        this.clock = clock;
        this.ttl = ttl;
    }

    void put(String key, V value) { throw new UnsupportedOperationException("TODO"); }

    V get(String key) { throw new UnsupportedOperationException("TODO"); }

    int size() { throw new UnsupportedOperationException("TODO"); }

    Duration remainingTtl(String key) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.time.*;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final Instant BASE = Instant.parse("2026-03-01T00:00:00Z");
    static Clock fixed(String instant) { return Clock.fixed(Instant.parse(instant), ZoneOffset.UTC); }

    static class MutableClock extends Clock {
        private Instant now;
        MutableClock(Instant now) { this.now = now; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
        void advance(Duration d) { now = now.plus(d); }
    }

    public static void main(String[] args) {
        check("value is returned before ttl", () -> {
            ExpiringCache<String> c = new ExpiringCache<>(fixed("2026-03-01T00:00:00Z"), Duration.ofMinutes(10));
            c.put("a", "A");
            eq("A", c.get("a"));
        });
        check("value is gone at exact ttl", () -> {
            MutableClock clock = new MutableClock(BASE);
            ExpiringCache<String> c = new ExpiringCache<>(clock, Duration.ofMinutes(10));
            c.put("a", "A");
            clock.advance(Duration.ofMinutes(10));
            eq(null, c.get("a"));
            eq(0, c.size());
        });
        check("get slides the expiry forward", () -> {
            MutableClock clock = new MutableClock(BASE);
            ExpiringCache<String> c = new ExpiringCache<>(clock, Duration.ofMinutes(10));
            c.put("a", "A");
            clock.advance(Duration.ofMinutes(5));
            eq("A", c.get("a"));
            clock.advance(Duration.ofMinutes(7));
            eq("A", c.get("a"));
            clock.advance(Duration.ofMinutes(10));
            eq(null, c.get("a"));
        });
        check("missing key returns null and zero ttl", () -> {
            ExpiringCache<String> c = new ExpiringCache<>(fixed("2026-03-01T00:00:00Z"), Duration.ofMinutes(10));
            eq(null, c.get("ghost"));
            eq(Duration.ZERO, c.remainingTtl("ghost"));
            eq(0, c.size());
        });
        check("remainingTtl counts down and resets after get", () -> {
            MutableClock clock = new MutableClock(BASE);
            ExpiringCache<String> c = new ExpiringCache<>(clock, Duration.ofMinutes(10));
            c.put("a", "A");
            clock.advance(Duration.ofMinutes(4));
            eq(Duration.ofMinutes(6), c.remainingTtl("a"));
            eq("A", c.get("a"));
            eq(Duration.ofMinutes(10), c.remainingTtl("a"));
        });
        check("Clock.offset sees the same remaining ttl", () -> {
            Clock plus4 = Clock.offset(fixed("2026-03-01T00:00:00Z"), Duration.ofMinutes(4));
            ExpiringCache<String> c = new ExpiringCache<>(plus4, Duration.ofMinutes(10));
            c.put("a", "A");
            eq(Duration.ofMinutes(10), c.remainingTtl("a"));
        });
        check("size purges expired entries", () -> {
            MutableClock clock = new MutableClock(BASE);
            ExpiringCache<String> c = new ExpiringCache<>(clock, Duration.ofMinutes(10));
            c.put("a", "A");
            c.put("b", "B");
            eq(2, c.size());
            clock.advance(Duration.ofMinutes(10));
            eq(0, c.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.util.*;

class ExpiringCache<V> {
    private final Clock clock;
    private final Duration ttl;
    private final Map<String, Entry<V>> map = new HashMap<>();

    static class Entry<V> {
        V value;
        Instant expiresAt;
        Entry(V value, Instant expiresAt) {
            this.value = value;
            this.expiresAt = expiresAt;
        }
    }

    ExpiringCache(Clock clock, Duration ttl) {
        this.clock = clock;
        this.ttl = ttl;
    }

    void put(String key, V value) {
        map.put(key, new Entry<>(value, clock.instant().plus(ttl)));
    }

    V get(String key) {
        Entry<V> e = map.get(key);
        if (e == null) return null;
        Instant now = clock.instant();
        if (!now.isBefore(e.expiresAt)) {   // now >= hạn: hết hạn
            map.remove(key);
            return null;
        }
        e.expiresAt = now.plus(ttl);        // sliding expiration
        return e.value;
    }

    int size() {
        Instant now = clock.instant();
        map.entrySet().removeIf(e -> !now.isBefore(e.getValue().expiresAt));
        return map.size();
    }

    Duration remainingTtl(String key) {
        Entry<V> e = map.get(key);
        if (e == null) return Duration.ZERO;
        Instant now = clock.instant();
        if (!now.isBefore(e.expiresAt)) {
            map.remove(key);
            return Duration.ZERO;
        }
        return Duration.between(now, e.expiresAt);
    }
}`,
      hints: [
        '{{put}}: {{map.put(key, new Entry<>(value, clock.instant().plus(ttl)))}}. Mốc hết hạn tính từ clock, không phải {{Instant.now()}}.',
        '{{get}}: nếu {{!now.isBefore(e.expiresAt)}} thì xoá và trả null; ngược lại cập nhật {{e.expiresAt = now.plus(ttl)}} rồi trả value.',
        '{{size}} và {{remainingTtl}} dùng {{removeIf}} hoặc {{map.remove}} cho entry hết hạn; {{Duration.between(now, expiresAt)}} cho thời gian còn lại.',
      ],
      explain: `Bài này cho thấy clock injection biến thời gian thành input điều khiển được:

- {{Clock.fixed}} kiểm tra mốc tĩnh; {{MutableClock}} (một fake clock) cho phép {{advance}} trong cùng một test; {{Clock.offset}} dịch mốc mà không cần mutable.
- Sliding expiration làm mốc hết hạn thay đổi sau mỗi {{get}}, nên test phải theo dõi đúng thứ tự: 5 phút → còn hạn, 12 phút → còn hạn (đã trượt), 22 phút → hết hạn.
- {{remainingTtl}} phải trả {{Duration.ZERO}} cho key không tồn tại, không phải {{null}}, để client không phải xử lý null.

Lỗi hay gặp:
- Dùng {{now.isAfter(expiresAt)}} thay vì {{!now.isBefore(expiresAt)}}: tại đúng mốc hết hạn, {{isAfter}} false nên entry vẫn còn hạn — lệch một tích tắc so với quy ước "đúng hạn là hết hạn".
- Quên xoá entry hết hạn trong {{get}}: map phình bộ nhớ, {{size}} sai.
- Dùng {{Instant.now()}} trong {{put}} rồi {{Clock}} trong {{get}}: hai nguồn thời gian khác nhau, test không deterministic.
- {{Thread.sleep}} để chờ TTL: chậm và flaky; fake clock chạy trong micro giây.

Trong Spring, khai báo {{@Bean Clock clock()}} rồi inject vào cache; test dùng {{@TestConfiguration}} với bean {{Clock}} {{@Primary}} nếu cần thay ở tầng tích hợp.`,
    },
  ],
  check: [
    {
      q: 'Vì sao không nên đo "đã trôi qua bao lâu" bằng {{Instant.now()}}?',
      options: [
        'Vì {{Instant}} không có method {{now}}',
        'Vì đồng hồ tường có thể bị NTP chỉnh, làm khoảng đo bị sai; nên dùng {{System.nanoTime()}} cho elapsed',
        'Vì {{nanoTime}} trả về {{LocalDate}}',
        'Vì {{Instant.now()}} luôn chậm hơn {{nanoTime}}',
      ],
      answer: 1,
      explain: `Đồng hồ tường phản ánh thời gian thực và có thể nhảy khi NTP đồng bộ hoặc chỉnh tay; đo elapsed bằng nó có thể ra số âm hoặc lệch. {{System.nanoTime()}} chỉ tăng, phù hợp đo khoảng thời gian, nhưng không có ý nghĩa ngày tháng và không so được với {{Instant}} lưu DB. {{Instant}} có {{now}}; {{nanoTime}} trả số nguyên 64 bit; và "chậm hơn" không phải vấn đề ở đây.`,
    },
    {
      q: '{{Clock.offset(clock, Duration.ofMinutes(10))}} làm gì?',
      options: [
        'Đặt giờ hệ thống cộng 10 phút',
        'Trả về một clock mới, mỗi lần đọc là thời điểm của clock nền cộng 10 phút',
        'Làm clock nền chạy nhanh gấp 10 lần',
        'Chỉ dùng được với {{ZoneOffset.UTC}}',
      ],
      answer: 1,
      explain: `Offset bọc clock nền và cộng thêm một khoảng cố định; nếu nền là {{fixed}} thì kết quả đứng yên tại mốc cộng 10 phút, nếu nền là {{systemUTC()}} thì vẫn chạy. Nó không đổi giờ hệ thống, không tăng tốc, và không giới hạn ở UTC.`,
    },
    {
      q: 'Cache TTL 10 phút, sliding expiration. Lúc 0 phút put, 5 phút get, 12 phút get, 22 phút get. Kết quả lần get cuối là gì?',
      options: [
        'Giá trị, vì đã get lúc 12 phút',
        'null, vì mốc hết hạn sau get lúc 12 phút là 22 phút, và tại 22 phút {{!now.isBefore(expiresAt)}} đúng',
        'null, vì TTL 10 phút đã trôi từ lúc put',
        'Ném {{NullPointerException}}',
      ],
      answer: 1,
      explain: `Sliding expiration đẩy mốc: put lúc 0 → hạn 10; get lúc 5 → hạn 15; get lúc 12 → hạn 22; get đúng 22 thì now bằng hạn nên coi là hết hạn, trả null và xoá. Đáp án "giá trị" nhầm rằng get lúc 12 gia hạn vô hạn; "null vì TTL từ put" là absolute expiration; không có NPE vì cache xử lý null.`,
    },
  ],
  related: ['testing-002', 'testing-009', 'testing-014'],
  tags: ['Clock', 'TTL', 'cache', 'sliding expiration', 'Instant', 'fake clock', 'time testing'],
},
{
  id: 'lesson-testing-021',
  track: 'testing',
  order: 21,
  title: 'Spy ghi nhận tham số: kiểm tra tương tác mà không khóa vào thứ tự gọi',
  level: 'senior',
  minutes: 20,
  goals: [
    'Viết spy ghi nhận tham số lời gọi và khẳng định tương tác theo cách bền vững',
    'Phân biệt verify số lần gọi với verify tham số và biết khi nào mỗi cách phù hợp',
    'Tránh over-specification bằng cách chỉ verify hợp đồng nghiệp vụ',
  ],
  body: `**Tóm tắt:** Spy ghi lại lời gọi để test kiểm tra sau. Khác mock đặt kỳ vọng trước, spy cho phép khẳng định linh hoạt hơn: số lần, tham số, thứ tự. Bài này dạy cách viết spy ghi tham số và verify theo hợp đồng nghiệp vụ thay vì chi tiết cài đặt.

### Vì sao cần spy ghi tham số
Khi tác dụng phụ không nhìn thấy được qua state (gửi email, publish event), cần interaction verification. Mock đặt kỳ vọng trước khi chạy; spy ghi lại rồi kiểm tra sau. Spy linh hoạt hơn: có thể kiểm tra "đúng một lần với đúng tham số", "không gọi khi lỗi", "gọi với tham số chứa X".

### Spy ghi tham số
~~~java
class RecordingNotifier implements Notifier {
    private final List<String> recipients = new ArrayList<>();
    private final List<Long> amounts = new ArrayList<>();

    @Override public void notify(String to, long amount) {
        recipients.add(to);
        amounts.add(amount);
    }

    int count() { return recipients.size(); }
    String recipient(int i) { return recipients.get(i); }
    long amount(int i) { return amounts.get(i); }
}
~~~

### Cơ chế hoạt động của spy
Spy là test double thực thi thật method nhưng ghi lại mỗi lời gọi vào bộ nhớ trong. Khi service gọi notify, spy nhận tham số, lưu vào danh sách, rồi test sau đó duyệt danh sách để khẳng định. Mỗi lần gọi tạo một bản ghi mới, nên có thể kiểm tra thứ tự gọi và tham số của mỗi lần. Spy không chặn thực thi như mock, nên code bên trong vẫn chạy bình thường, chỉ có thêm hành vi ghi nhật ký.

~~~seq
title: Spy ghi lời gọi, test kiểm tra sau khi chạy
actors: Service | Spy notifier | Test
Service -> Spy notifier: notify(người nhận, số tiền)
Spy notifier -> Spy notifier: ghi tham số vào danh sách
Test -> Spy notifier: đọc danh sách đã ghi
~~~
Spy chạy thật method và chỉ thêm ghi nhật ký; test đọc lại danh sách để khẳng định người nhận và số tiền.

### So sánh spy, mock và stub
| Loại | Ghi nhận lời gọi | Thiết lập kỳ vọng trước | Thực thi thật |
|---|---|---|---|
| Spy | Có | Không | Có |
| Mock | Có | Có | Không (giả lập) |
| Stub | Không | Không | Không (trả giá trị cố định) |

Spy phù hợp khi cần kiểm tra tương tác sau khi chạy mà không muốn khóa vào thứ tự gọi chi tiết. Mock phù hợp khi cần ép hành vi (trả giá trị, ném lỗi). Stub phù hợp khi chỉ cần cung cấp dữ liệu đầu vào.

### Khi nào KHÔNG dùng spy
Không dùng spy khi tương tác không ảnh hưởng đến kết quả nghiệp vụ (ví dụ logging gỡ lỗi). Không dùng spy khi cần kiểm tra state thay vì tương tác. Không dùng spy khi test đơn vị quá nhiều lớp cùng lúc, vì spy làm test nhịp điệu chậm và khó duy trì.

### Verify theo hợp đồng
Chỉ verify những tương tác là hợp đồng nghiệp vụ. "Phải gửi đúng một thông báo cho người nhận" là hợp đồng. "Phải gọi find trước save" thường chỉ là chi tiết cài đặt. Nếu verify chi tiết cài đặt, refactor hợp lệ sẽ làm test đỏ.

### Bẫy production
- Spy dùng chung giữa các test gây rò rỉ dữ liệu.
- Verify số lần gọi quá chặt khiến refactor bị chặn.
- Ghi tham số mutable rồi test đọc sau khi service sửa đổi nó.

> Senior tip: giữ tỉ lệ verify interaction rất thấp, chỉ ở biên như thanh toán, thông báo, event.

### Ví dụ đời thực
Một team verify {{notify}} được gọi đúng một lần với đúng tham số. Khi thêm retry logic, test đỏ dù hành vi nghiệp vụ không đổi. Sau khi chỉ verify "có gửi ít nhất một lần cho đúng người nhận", test bền vững hơn.

### Trả lời mẫu khi phỏng vấn
"Spy ghi lại lời gọi để kiểm tra sau. Tôi dùng spy khi cần interaction verification linh hoạt hơn mock. Chỉ verify hợp đồng nghiệp vụ, không verify chi tiết cài đặt, để test không cản trở refactor."

### Liên hệ phỏng vấn
Interviewer hay hỏi khi nào dùng spy thay vì mock, và vì sao verify quá chặt là code smell.`,
  exercises: [
    {
      title: 'Spy đếm lời gọi và ghi tham số cho service thông báo',
      prompt: `Hoàn thiện {{RecordingNotifier}} ghi lại mỗi lời gọi {{notify(to, amount)}}: thêm {{to}} vào danh sách recipients, {{amount}} vào danh sách amounts. Cung cấp {{count()}}, {{recipient(i)}}, {{amount(i)}}.

{{OrderService}} đã cho sẵn: gọi {{notifier.notify(customer, total)}} khi đặt hàng thành công. amount <= 0 thì ném lỗi và không notify.`,
      starter: `interface Notifier { void notify(String to, long amount); }

class RecordingNotifier implements Notifier {
    private final List<String> recipients = new ArrayList<>();
    private final List<Long> amounts = new ArrayList<>();

    @Override public void notify(String to, long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    int count() { return recipients.size(); }
    String recipient(int i) { return recipients.get(i); }
    long amount(int i) { return amounts.get(i); }
}

class OrderService {
    private final Notifier notifier;
    OrderService(Notifier n) { this.notifier = n; }
    void place(String customer, long total) {
        if (total <= 0) throw new IllegalArgumentException("total must be positive");
        notifier.notify(customer, total);
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!java.util.Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    public static void main(String[] args) {
        check("records one notification", () -> {
            RecordingNotifier n = new RecordingNotifier();
            new OrderService(n).place("alice", 500);
            eq(1, n.count()); eq("alice", n.recipient(0)); eq(500L, n.amount(0));
        });
        check("no notification on invalid total", () -> {
            RecordingNotifier n = new RecordingNotifier();
            try { new OrderService(n).place("alice", 0); } catch (IllegalArgumentException ex) {}
            eq(0, n.count());
        });
        check("records multiple calls in order", () -> {
            RecordingNotifier n = new RecordingNotifier();
            new OrderService(n).place("a", 10); new OrderService(n).place("b", 20);
            eq(2, n.count()); eq("a", n.recipient(0)); eq("b", n.recipient(1));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface Notifier { void notify(String to, long amount); }

class RecordingNotifier implements Notifier {
    private final List<String> recipients = new ArrayList<>();
    private final List<Long> amounts = new ArrayList<>();

    @Override public void notify(String to, long amount) {
        recipients.add(to);
        amounts.add(amount);
    }

    int count() { return recipients.size(); }
    String recipient(int i) { return recipients.get(i); }
    long amount(int i) { return amounts.get(i); }
}

class OrderService {
    private final Notifier notifier;
    OrderService(Notifier n) { this.notifier = n; }
    void place(String customer, long total) {
        if (total <= 0) throw new IllegalArgumentException("total must be positive");
        notifier.notify(customer, total);
    }
}`,
      hints: ['Trong notify thêm to vào recipients và amount vào amounts.', 'count trả size của recipients.'],
      explain: `Spy ghi lại tham số để test kiểm tra sau. Lỗi hay gặp: ghi tham số mutable rồi đọc sau khi sửa; verify số lần quá chặt.`,
    },
  ],
  check: [
    { q: 'Spy khác mock ở điểm nào?', options: ['Spy đặt kỳ vọng trước, mock ghi lại sau', 'Spy ghi lại lời gọi để kiểm tra sau, mock đặt kỳ vọng trước', 'Spy chỉ dùng cho static method', 'Không khác gì'], answer: 1, explain: 'Spy ghi lại lời gọi để test kiểm tra sau; mock đặt kỳ vọng tương tác trước khi chạy.' },
    { q: 'Khi nào nên verify interaction?', options: ['Mọi method call', 'Chỉ tác dụng phụ không quan sát được qua state', 'Chỉ method private', 'Không bao giờ'], answer: 1, explain: 'Interaction verification phù hợp cho tác dụng phụ không nhìn thấy qua state như email, event, thanh toán.' },
  ],
  related: ['testing-001'],
  tags: ['spy', 'interaction verification', 'test double'],
},
{
  id: 'lesson-testing-022',
  track: 'testing',
  order: 22,
  title: 'Clock.fixed: tính phí trễ hạn theo ngày lịch và biên tháng',
  level: 'senior',
  minutes: 20,
  goals: [
    'Tính phí trễ hạn theo ngày lịch với Clock.fixed',
    'Xử lý biên tháng và timezone cố định',
    'Tránh lỗi off-by-one ở mốc hạn',
  ],
  body: `**Tóm tắt:** Phí trễ hạn tính theo ngày lịch, không theo 24 giờ. Dùng Clock.fixed để đóng băng thời gian và tính số ngày trễ theo LocalDate ở timezone nghiệp vụ cố định. Bài này dạy cách xử lý biên tháng và mốc hạn chính xác.

### Vì sao theo ngày lịch
Nếu hạn là 31/03 và thanh toán 01/04, trễ 1 ngày dù chỉ cách nhau vài giờ. Dùng Instant + 24h sẽ sai nếu thanh toán cùng ngày nhưng khác giờ. Cần LocalDate ở timezone nghiệp vụ.

### Cơ chế Clock.fixed
Clock.fixed(Instant, ZoneId) tạo một clock không bao giờ thay đổi: mọi lần gọi instant() trả về cùng một mốc. Đóng băng thời gian giúp test xác định, không phụ thuộc vào giờ hệ thống. Khi kết hợp với ZoneId, clock chuyển mốc cố định sang múi giờ nghiệp vụ trước khi lấy LocalDate.

### Cách tính
- dueDate: LocalDate hạn.
- today: LocalDate.now(clock) ở zone nghiệp vụ.
- daysLate = max(0, daysBetween(dueDate, today)).
- fee = daysLate * dailyRate.

~~~flow
title: Tinh phi tre han voi Clock.fixed
dir: TB
fixed[Instant co dinh] -> zone[chuyen mui gio]
zone -> today[LocalDate hom nay]
today -> due{so sanh voi LocalDate han}
due -> late[Tinh so ngay tre] : co tre
due -> zero[Phi = 0] : khong tre
late -> fee[Phi = ngay tre * don gia]
~~~
Clock.fixed dong bang mot mốc thoi gian, chuyen sang mui gio nghiep vu roi lay LocalDate de so sanh voi han va tinh phi.

### Xử lý biên tháng
Tháng có số ngày khác nhau (28, 29, 30, 31). Khi hạn cuối tháng và thanh toán đầu tháng sau, daysBetween vẫn chính xác vì LocalDate tính theo ngày lịch, không theo 24 giờ. Ví dụ hạn 31/01, thanh toán 01/02 → trễ 1 ngày. Hạn 30/04, thanh toán 01/05 → trễ 1 ngày. Không cần lo tháng nhuận hay số giây leap vì dùng LocalDate.

### So sánh Clock.fixed vs Instant.now()
| Tiêu chí | Clock.fixed | Instant.now() |
|---|---|---|
| Thời gian cố định | Có | Không |
| Dự đoán được trong test | Có | Không |
| Tuỳ múi giờ | Có | Không (luôn UTC) |
| Dùng cho production | Không | Có |

### Ví dụ code chi tiết
~~~java
class LateFeeCalculator {
    private final Clock clock;
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    LateFeeCalculator(Clock clock) { this.clock = clock; }

    long daysLate(LocalDate dueDate) {
        LocalDate today = LocalDate.now(clock.withZone(ZONE));
        long d = ChronoUnit.DAYS.between(dueDate, today);
        return Math.max(0, d);
    }

    long fee(LocalDate dueDate, long dailyRate) {
        return daysLate(dueDate) * dailyRate;
    }
}
~~~

### Bẫy
- Dùng Instant.now() thay vì LocalDate.now(clock) gây lệch timezone.
- Tính daysLate bằng ChronoUnit.DAYS.between(dueDate, today) nhưng quên max(0,...).
- Mốc hạn: thanh toán đúng ngày hạn không tính trễ.

> Senior tip: lưu dueDate là LocalDate, tính phí theo ngày lịch, không theo giờ.

### Ví dụ đời thực
Hóa đơn hạn 31/03. Khách thanh toán 01/04 00:30. Nếu dùng Instant, có thể coi là trễ 0 ngày (chưa đủ 24h). Nhưng nghiệp vụ tính theo ngày lịch → trễ 1 ngày. Dùng LocalDate.now(zone) giải quyết.

### Trả lời mẫu khi phỏng vấn
"Tôi lưu dueDate là LocalDate và tính phí trễ theo ngày lịch ở timezone nghiệp vụ cố định, dùng Clock.fixed trong test để đóng băng thời gian và phủ các biên tháng."

### Liên hệ phỏng vấn
Interviewer hay hỏi xử lý biên tháng và timezone khi tính phí trễ.`,
  exercises: [
    {
      title: 'Tính phí trễ hạn theo ngày với Clock.fixed',
      prompt: `Hoàn thiện {{LateFeeCalculator}} nhận Clock qua constructor:
- {{daysLate(dueDate)}}: số ngày trễ, min 0. Dùng LocalDate.now(clock) ở zone Asia/Ho_Chi_Minh.
- {{fee(dueDate, dailyRate)}}: daysLate * dailyRate.

dueDate là LocalDate. Thanh toán đúng ngày hạn → 0.`,
      starter: `import java.time.*;

class LateFeeCalculator {
    private final Clock clock;
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    LateFeeCalculator(Clock clock) { this.clock = clock; }

    long daysLate(LocalDate dueDate) {
        throw new UnsupportedOperationException("TODO");
    }

    long fee(LocalDate dueDate, long dailyRate) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!java.util.Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    static Clock at(String instant) { return Clock.fixed(Instant.parse(instant), ZoneOffset.UTC); }
    public static void main(String[] args) {
        check("on due date: 0 late", () -> {
            LateFeeCalculator c = new LateFeeCalculator(at("2026-03-31T10:00:00Z"));
            eq(0L, c.daysLate(LocalDate.of(2026,3,31)));
            eq(0L, c.fee(LocalDate.of(2026,3,31), 1000));
        });
        check("one day late", () -> {
            LateFeeCalculator c = new LateFeeCalculator(at("2026-04-01T00:30:00Z"));
            eq(1L, c.daysLate(LocalDate.of(2026,3,31)));
            eq(1000L, c.fee(LocalDate.of(2026,3,31), 1000));
        });
        check("month boundary late", () -> {
            LateFeeCalculator c = new LateFeeCalculator(at("2026-05-01T00:00:00Z"));
            eq(1L, c.daysLate(LocalDate.of(2026,4,30)));
        });
        check("early payment: 0", () -> {
            LateFeeCalculator c = new LateFeeCalculator(at("2026-03-30T23:00:00Z"));
            eq(0L, c.daysLate(LocalDate.of(2026,3,31)));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;

class LateFeeCalculator {
    private final Clock clock;
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    LateFeeCalculator(Clock clock) { this.clock = clock; }

    long daysLate(LocalDate dueDate) {
        LocalDate today = LocalDate.now(clock.withZone(ZONE));
        long d = ChronoUnit.DAYS.between(dueDate, today);
        return Math.max(0, d);
    }

    long fee(LocalDate dueDate, long dailyRate) {
        return daysLate(dueDate) * dailyRate;
    }
}`,
      hints: ['today = LocalDate.now(clock.withZone(ZONE)) hoặc LocalDate.now(clock, ZONE).', 'daysLate = Math.max(0, ChronoUnit.DAYS.between(dueDate, today)).'],
      explain: `Tính theo ngày lịch ở timezone nghiệp vụ. Lỗi hay gặp: dùng Instant.now() gây lệch timezone; quên max(0,...) cho thanh toán sớm.`,
    },
  ],
  check: [
    { q: 'Phí trễ nên tính theo?', options: ['Instant 24h', 'Ngày lịch ở timezone nghiệp vụ', 'Giờ hệ thống JVM', 'Số mili giây'], answer: 1, explain: 'Phí trễ theo ngày lịch, không theo 24 giờ, ở timezone nghiệp vụ cố định.' },
    { q: 'Thanh toán đúng ngày hạn thì phí trễ là?', options: ['1 ngày', '0', 'Tùy giờ', 'Lỗi'], answer: 1, explain: 'Đúng ngày hạn không tính trễ.' },
  ],
  related: ['testing-002'],
  tags: ['Clock', 'late fee', 'LocalDate', 'timezone'],
},
{
  id: 'lesson-testing-023',
  track: 'testing',
  order: 23,
  title: 'Fake message broker: test consumer idempotent với redelivery (at-least-once) và đếm số lần giao',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao message queue (hàng đợi tin nhắn) hiện đại giao "ít nhất một lần" và vì sao consumer phải idempotent',
    'Viết fake broker (in-memory) có publish, poll và redeliver để mô phỏng giao lại đúng một tin nhắn',
    'Viết consumer idempotent khử trùng theo id và đếm số lần giao để test không áp dụng hai lần cùng một message',
  ],
  body: `**Tóm tắt:** Kafka, RabbitMQ và SQS đều giao tin nhắn theo kiểu **at-least-once** (ít nhất một lần): khi consumer chưa xác nhận kịp mà kết nối rớt, broker sẽ **giao lại** đúng tin nhắn đó, nên cùng một message có thể tới consumer hai lần. Nếu consumer không idempotent (idempotent — xử lý một lần hay nhiều lần cho cùng kết quả), bạn sẽ trừ tiền hai lần hoặc gửi hai email. Bài này dạy cách viết một **fake broker** trong bộ nhớ để chủ động tạo ra cảnh giao lại, và một consumer idempotent khử trùng theo id, kèm bộ đếm để test khẳng định "giao 4 lần nhưng chỉ áp dụng 3".

### Vì sao cần fake broker
**Message queue** (hàng đợi tin nhắn — nơi các service gửi và nhận message tách rời nhau) là một collaborator (đối tượng phụ thuộc) bên ngoài. Nếu test kết nối Kafka thật, test sẽ chậm, cần hạ tầng và **flaky** (chập chờn — lúc xanh lúc đỏ dù code không đổi). **Fake broker** là một cài đặt đơn giản bằng bộ nhớ, giữ đúng ngữ nghĩa quan trọng nhất: publish (đưa vào hàng đợi), poll (lấy ra theo thứ tự), và redeliver (đưa lại một message đã giao).

### At-least-once và idempotency
Hãy hình dung một tiệm bánh: khách đặt bánh, bạn làm bánh rồi mới dán nhãn "đã làm". Nếu điện tắt trước khi dán nhãn, khi có điện lại bạn không biết đơn đã làm chưa, nên **làm lại một lần nữa** cho chắc. Hệ thống phân tán cũng vậy: consumer nhận message, xử lý, rồi mới báo "đã nhận" (ack). Nếu ack không tới broker kịp, broker tưởng chưa ai nhận và **giao lại**. Kết quả: consumer thấy cùng một message hai lần.

**Idempotent consumer** (consumer không đổi kết quả khi xử lý lặp) chống lại điều này bằng cách ghi nhớ **id message đã xử lý** vào một tập hợp (set). Lần đầu thấy id thì áp dụng; lần sau cùng id thì bỏ qua. Đây là lý do mọi message nên có một **idempotency key** (khoá định danh duy nhất cho một thao tác nghiệp vụ).

### Fake broker tối giản
Fake chỉ cần ba hành vi, và quan trọng là **đếm số lần poll** để test quan sát được:

~~~java
interface MessageHandler { void handle(Message m); }

record Message(String id, String payload) {}

class FakeBroker {
    private final Deque<Message> queue = new ArrayDeque<>();
    private int polls = 0;

    void publish(Message m) { queue.addLast(m); }      // đưa vào cuối hàng đợi

    void redeliver(Message m) { queue.addLast(m); }    // giao lại: mô phỏng at-least-once

    Message poll() {
        Message m = queue.pollFirst();                 // lấy theo thứ tự vào trước ra trước
        if (m != null) polls++;                        // chỉ đếm lần lấy được message thật
        return m;                                      // null nghĩa là hết hàng đợi
    }

    int size() { return queue.size(); }
    int polls() { return polls; }
}
~~~

Điểm mấu chốt: {{redeliver}} đưa lại đúng message cũ vào hàng đợi, y như broker thật khi không nhận được ack. Nhờ vậy test **chủ động** tạo ra tình huống trùng lặp thay vì phải chờ may rủi.

### Consumer idempotent
Consumer giữ một {{Set}} các id đã thấy và một danh sách các payload đã áp dụng:

~~~java
class IdempotentConsumer implements MessageHandler {
    private final Set<String> seen = new HashSet<>();
    private final List<String> applied = new ArrayList<>();
    private int deliveries = 0;

    @Override public void handle(Message m) {
        deliveries++;                                  // đếm mọi lần được giao
        if (seen.add(m.id())) {                        // add trả false nếu id đã có
            applied.add(m.payload());                  // chỉ áp dụng khi id mới
        }
    }

    int deliveries() { return deliveries; }
    int appliedCount() { return applied.size(); }
    List<String> applied() { return new ArrayList<>(applied); }
}
~~~

{{seen.add(m.id())}} trả về {{false}} nếu id đã tồn tại, nên chỉ lần đầu id xuất hiện mới được áp dụng. {{deliveries}} vẫn tăng mỗi lần, giúp test phân biệt "số lần broker giao" với "số lần nghiệp vụ thật sự chạy".

### Đi qua một kịch bản cụ thể
Giả sử ba message {{m1, m2, m3}} và broker giao lại {{m2}} một lần:

~~~text
hang doi sau publish: m1, m2, m3
redeliver(m2)        : m1, m2, m3, m2
poll -> m1  deliveries=1  applied=[A]
poll -> m2  deliveries=2  applied=[A, B]
poll -> m3  deliveries=3  applied=[A, B, C]
poll -> m2  deliveries=4  id m2 da thay -> KHONG ap dung
=> applied=[A, B, C], deliveries=4, polls=4
~~~

~~~flow
title: Luồng fake broker redeliver và consumer idempotent
dir: TB
p[Producer publish] -> q[Broker hàng đợi]
q -> poll{poll() lấy message}
poll --> c[Consumer.handle(m)]
c -> seen{m.id đã xem?}
seen -> skip[Bỏ qua, không áp dụng]: có
seen -> apply[Áp dụng payload]: không có
apply -> d[deliveries++, applied++]
skip -> d
d -> r{Có redeliver?}
r --> redeliver[redeliver(m) vào cuối hàng]: có
redeliver --> q
~~~

Không có fake broker, bạn rất khó viết được test này một cách **xác định** (deterministic — cùng input luôn cho cùng kết quả): bạn sẽ phải cấu hình Kafka thật để giao lại đúng một message, điều gần như bất khả thi trong unit test.

### Bảng so sánh các cách mô phỏng
| Cách | Ưu | Nhược |
|---|---|---|
| Fake broker in-memory | Nhanh, deterministic, chủ động redeliver | Không mô phỏng latency, partition, lỗi mạng |
| Stub client | Đơn giản | Chỉ trả dữ liệu, không có trạng thái hàng đợi |
| Testcontainers Kafka | Giống thật | Chậm 10–100x, cần Docker |
| Mock (Mockito) | Verify lời gọi | Gắn chặt chi tiết, khó mô phỏng redelivery có trạng thái |

Quy tắc thực dụng: logic consumer và idempotency — dùng fake; tương tác mạng thật, partition, consumer group — để integration test lo.

### Bẫy production hay gặp
- **Idempotency key không ổn định**: nếu id sinh lại mỗi lần retry (ví dụ dùng UUID ngẫu nhiên), khử trùng mất tác dụng. Key phải gắn với **thao tác nghiệp vụ** (orderId, paymentId), không phải với lần gửi.
- **Bộ nhớ seen phình to vô hạn**: tập id đã xử lý phải có chính sách hết hạn (TTL) hoặc cất vào Redis/DB, nếu không consumer chạy vài tháng sẽ tràn bộ nhớ.
- **Áp dụng trước, ghi id sau**: nếu service xử lý xong nhưng sập trước khi lưu id, lần giao lại sẽ áp dụng lần hai. Cần ghi id **cùng transaction** với thao tác nghiệp vụ (outbox pattern — ghi message và trạng thái trong một giao dịch).
- **Fake lệch thật**: fake không có partition, không có thứ tự trên nhiều partition; đừng dùng fake để kết luận về ordering khi hệ thống dùng nhiều partition.

> Senior tip: khi thiết kế consumer, luôn hỏi "message này tới hai lần thì sao?". Nếu câu trả lời là "không xử lý được", đó là bug tiềm ẩn. Đặt một test dùng fake broker redeliver đúng message nhạy cảm nhất (thanh toán, trừ tồn kho) — nó rẻ và bắt được đúng loại lỗi chỉ xuất hiện trên production khi mạng chập chờn.

### Ví dụ đời thực: trừ tiền hai lần vì redelivery
Một service ví điện tử trừ tiền khi nhận message {{payment.requested}}. Một hôm mạng giữa consumer và Kafka chập chờn: consumer xử lý xong (trừ tiền, ghi DB) nhưng ack không tới broker kịp trong 30 giây. Broker giao lại message, consumer trừ tiền **lần hai** — một khách bị trừ 2 triệu thay vì 1 triệu. Điều tra: consumer không có idempotency key, chỉ dựa vào "mỗi message một lần". Sau khi thêm bước ghi {{paymentId}} vào bảng {{processed_payments}} trong **cùng transaction** với việc trừ tiền, và thêm test fake broker redeliver, lỗi không tái hiện. Test khẳng định: giao 2 lần, chỉ 1 lần trừ tiền, {{deliveries=2}}, {{appliedCount=1}}.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'message queue giao tin nhắn thế nào và consumer phải làm gì', tôi nói: hầu hết broker hiện đại giao at-least-once — khi consumer chưa ack kịp mà kết nối rớt, broker giao lại, nên cùng một message có thể tới hai lần. Vì vậy consumer phải idempotent: tôi dùng một idempotency key là id nghiệp vụ của message, ghi vào một tập các id đã xử lý, và chỉ áp dụng khi id còn mới. Để test, tôi viết một fake broker trong bộ nhớ có publish, poll và redeliver, rồi chủ động redeliver đúng message nhạy cảm để khẳng định giao hai lần nhưng chỉ áp dụng một lần. Tôi cũng ghi id đã xử lý trong cùng transaction với thao tác nghiệp vụ để tránh sập giữa chừng, và đặt TTL cho tập id để không tràn bộ nhớ."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "at-least-once khác exactly-once thế nào?", "consumer idempotent là gì, làm ra sao?", "xử lý duplicate message trong Kafka thế nào?". Câu trả lời tốt nêu rõ: broker giao ít nhất một lần nên duplicate là **bình thường**, consumer phải khử trùng theo idempotency key, ghi key cùng transaction với nghiệp vụ, và test bằng fake broker redeliver. Bài tập dưới đây bắt bạn tự viết fake broker và consumer idempotent, đếm số lần giao và số lần áp dụng.`,
  exercises: [
    {
      title: 'Fake broker redeliver và consumer idempotent đếm số lần giao',
      prompt: `Cho sẵn interface {{MessageHandler}}, record {{Message}} và {{OrderService}} không cần dùng. Hãy hoàn thiện hai class:

**1. {{IdempotentConsumer}}** (implement {{MessageHandler}}):
- {{handle(m)}}: tăng {{deliveries}} mỗi lần; nếu {{seen.add(m.id())}} trả true (id mới) thì thêm {{m.payload()}} vào {{applied}}.
- {{deliveries()}}, {{appliedCount()}}, {{applied()}} (trả bản sao danh sách).

**2. {{FakeBroker}}**:
- {{publish(m)}}: thêm vào cuối hàng đợi.
- {{redeliver(m)}}: thêm lại vào cuối hàng đợi (mô phỏng at-least-once).
- {{poll()}}: lấy message đầu hàng đợi; nếu có thì tăng {{polls}} và trả về, hết thì trả {{null}}.
- {{size()}}, {{polls()}}.

Test sẽ tự viết vòng lặp {{while ((m = broker.poll()) != null) consumer.handle(m);}} để rút cạn hàng đợi, rồi kiểm tra: giao lại không làm áp dụng hai lần, và bộ đếm đúng.`,
      starter: `interface MessageHandler { void handle(Message m); }

record Message(String id, String payload) {}

class IdempotentConsumer implements MessageHandler {
    private final Set<String> seen = new HashSet<>();
    private final List<String> applied = new ArrayList<>();
    private int deliveries = 0;

    @Override public void handle(Message m) {
        throw new UnsupportedOperationException("TODO");
    }

    int deliveries() { throw new UnsupportedOperationException("TODO"); }
    int appliedCount() { throw new UnsupportedOperationException("TODO"); }
    List<String> applied() { throw new UnsupportedOperationException("TODO"); }
}

class FakeBroker {
    private final Deque<Message> queue = new ArrayDeque<>();
    private int polls = 0;

    void publish(Message m) { throw new UnsupportedOperationException("TODO"); }

    void redeliver(Message m) { throw new UnsupportedOperationException("TODO"); }

    Message poll() { throw new UnsupportedOperationException("TODO"); }

    int size() { throw new UnsupportedOperationException("TODO"); }
    int polls() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void drain(FakeBroker b, IdempotentConsumer c) {
        Message m;
        while ((m = b.poll()) != null) c.handle(m);
    }
    public static void main(String[] args) {
        check("consumer applies each distinct id once and counts deliveries", () -> {
            IdempotentConsumer c = new IdempotentConsumer();
            c.handle(new Message("m1", "A"));
            c.handle(new Message("m1", "A"));
            c.handle(new Message("m2", "B"));
            eq(Arrays.asList("A", "B"), c.applied());
            eq(2, c.appliedCount());
            eq(3, c.deliveries());
        });
        check("fake broker is FIFO and counts only real polls", () -> {
            FakeBroker b = new FakeBroker();
            b.publish(new Message("m1", "A"));
            b.publish(new Message("m2", "B"));
            eq(2, b.size());
            eq("m1", b.poll().id());
            eq("m2", b.poll().id());
            eq(null, b.poll());
            eq(0, b.size());
            eq(2, b.polls());
        });
        check("at-least-once redelivery does not double-apply", () -> {
            FakeBroker b = new FakeBroker();
            IdempotentConsumer c = new IdempotentConsumer();
            b.publish(new Message("m1", "A"));
            b.publish(new Message("m2", "B"));
            b.publish(new Message("m3", "C"));
            b.redeliver(new Message("m2", "B"));
            drain(b, c);
            eq(Arrays.asList("A", "B", "C"), c.applied());
            eq(3, c.appliedCount());
            eq(4, c.deliveries());
            eq(4, b.polls());
        });
        check("empty broker: drain does nothing", () -> {
            FakeBroker b = new FakeBroker();
            IdempotentConsumer c = new IdempotentConsumer();
            drain(b, c);
            eq(0, c.appliedCount());
            eq(0, c.deliveries());
            eq(0, b.polls());
        });
        check("same id with changed payload is still deduped by id", () -> {
            IdempotentConsumer c = new IdempotentConsumer();
            c.handle(new Message("m1", "A"));
            c.handle(new Message("m1", "A2"));
            eq(Arrays.asList("A"), c.applied());
            eq(2, c.deliveries());
        });
        check("duplicate id published twice is applied once", () -> {
            FakeBroker b = new FakeBroker();
            IdempotentConsumer c = new IdempotentConsumer();
            b.publish(new Message("dup", "X"));
            b.publish(new Message("dup", "X"));
            drain(b, c);
            eq(1, c.appliedCount());
            eq(2, c.deliveries());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface MessageHandler { void handle(Message m); }

record Message(String id, String payload) {}

class IdempotentConsumer implements MessageHandler {
    private final Set<String> seen = new HashSet<>();
    private final List<String> applied = new ArrayList<>();
    private int deliveries = 0;

    @Override public void handle(Message m) {
        deliveries++;
        if (seen.add(m.id())) {
            applied.add(m.payload());
        }
    }

    int deliveries() { return deliveries; }
    int appliedCount() { return applied.size(); }
    List<String> applied() { return new ArrayList<>(applied); }
}

class FakeBroker {
    private final Deque<Message> queue = new ArrayDeque<>();
    private int polls = 0;

    void publish(Message m) { queue.addLast(m); }

    void redeliver(Message m) { queue.addLast(m); }

    Message poll() {
        Message m = queue.pollFirst();
        if (m != null) polls++;
        return m;
    }

    int size() { return queue.size(); }
    int polls() { return polls; }
}`,
      hints: [
        'Fake broker dùng {{ArrayDeque}}: {{publish}} và {{redeliver}} đều {{queue.addLast(m)}}; {{poll}} dùng {{queue.pollFirst()}} và chỉ tăng {{polls}} khi trả về message khác {{null}}.',
        'Consumer: {{deliveries++}} mỗi lần; {{if (seen.add(m.id())) applied.add(m.payload());}} — {{Set.add}} trả false nếu id đã có, nên id trùng không áp dụng lại.',
        '{{applied()}} nên trả {{new ArrayList<>(applied)}} để test không sửa được danh sách nội bộ. Thứ tự áp dụng theo thứ tự id mới xuất hiện trong hàng đợi.',
      ],
      explain: `Bài này tách bạch **số lần broker giao** ({{deliveries}}, {{polls}}) với **số lần nghiệp vụ thật sự áp dụng** ({{appliedCount}}). Đó chính là mục tiêu của consumer idempotent: broker có thể giao lại (at-least-once), nhưng mỗi id chỉ được áp dụng một lần.

Vì sao dùng fake chứ không mock: redeliver là hành vi **có trạng thái** (đưa lại đúng message cũ vào hàng đợi), mock không mô tả tốt; fake giữ đúng ngữ nghĩa hàng đợi và cho phép test tự viết vòng lặp rút cạn.

Lỗi hay gặp:
- Khử trùng theo {{payload}} thay vì {{id}}: hai message khác id nhưng cùng payload (ví dụ hai lần nạp 100 nghìn) sẽ bị gộp sai. Phải khử trùng theo id nghiệp vụ.
- Dùng {{List.contains}} thay vì {{Set}}: đúng nhưng chậm O(n); với nhiều message nên dùng {{HashSet}}.
- {{poll}} tăng {{polls}} cả khi trả {{null}}: làm số đếm sai lệch; chỉ đếm lần lấy được message thật.
- Quên rằng {{applied()}} trả danh sách nội bộ: test vô tình {{clear()}} làm hỏng state; luôn trả bản sao.

Trong hệ thống thật, bước ghi id đã xử lý phải nằm **cùng transaction** với thao tác nghiệp vụ (outbox pattern), nếu không sập giữa chừng vẫn áp dụng hai lần.`,
    },
  ],
  check: [
    {
      q: 'Vì sao message queue hiện đại thường giao "at-least-once" và consumer phải idempotent?',
      options: [
        'Vì broker muốn consumer xử lý chậm lại',
        'Vì khi consumer chưa ack kịp mà kết nối rớt, broker giao lại; consumer phải khử trùng để không áp dụng hai lần',
        'Vì message luôn được mã hoá hai lớp',
        'Vì idempotency làm message đến nhanh hơn',
      ],
      answer: 1,
      explain: `At-least-once nghĩa là broker bảo đảm message tới consumer ít nhất một lần, nhưng không chống được trường hợp ack thất lạc nên có thể giao lại. Consumer idempotent khử trùng theo id để "giao hai lần, áp dụng một lần". (A) sai vì giao lại không phải để làm chậm; (C) sai vì mã hoá không liên quan; (D) sai vì idempotency không làm nhanh hơn, nó chỉ đảm bảo đúng.`,
    },
    {
      q: 'Idempotency key (khoá khử trùng) nên là gì?',
      options: [
        'Một UUID sinh ngẫu nhiên mỗi lần gửi',
        'Thời điểm gửi message',
        'Id nghiệp vụ ổn định của thao tác (ví dụ orderId, paymentId)',
        'Địa chỉ IP của consumer',
      ],
      answer: 2,
      explain: `Key phải gắn với **thao tác nghiệp vụ** và ổn định qua các lần retry, để lần giao lại vẫn nhận ra "đã xử lý". UUID ngẫu nhiên mỗi lần gửi làm mất khả năng khử trùng; thời điểm gửi và IP cũng không định danh được thao tác.`,
    },
    {
      q: 'Trong bài, {{deliveries}} và {{appliedCount}} khác nhau vì điều gì?',
      options: [
        'Vì chúng luôn bằng nhau',
        'Vì {{deliveries}} đếm mọi lần broker giao, còn {{appliedCount}} chỉ đếm id mới được áp dụng',
        'Vì {{appliedCount}} đếm số message rỗng',
        'Vì {{deliveries}} chỉ đếm message lỗi',
      ],
      answer: 1,
      explain: `{{deliveries}} tăng mỗi lần consumer nhận message (gồm cả bản redeliver), còn {{appliedCount}} chỉ tăng khi id chưa từng thấy. Khi có redeliver, {{deliveries}} lớn hơn {{appliedCount}} — đó chính là bằng chứng consumer idempotent hoạt động đúng.`,
    },
  ],
  related: ['testing-001', 'testing-008', 'testing-011'],
  tags: ['test double', 'fake broker', 'message queue', 'Kafka', 'at-least-once', 'idempotent', 'redelivery'],
},
{
  id: 'lesson-testing-024',
  track: 'testing',
  order: 24,
  title: 'Clock.tick: làm tròn mốc thời gian để test rate limit theo phút và tránh lệch ở biên giây',
  level: 'senior',
  minutes: 25,
  goals: [
    'Hiểu vì sao code nhạy với độ phân giải thời gian (đếm theo giây/phút) cần làm tròn mốc, không dùng giờ thô',
    'Dùng {{Clock.tick(base, duration)}} để tạo clock đã bị làm tròn xuống theo bước cố định',
    'Viết rate bucket (xô đếm) theo cửa sổ phút/giây và test đúng biên mà không cần {{Thread.sleep}}',
  ],
  body: `**Tóm tắt:** Nhiều hệ thống đếm theo **cửa sổ thời gian** (rate limit 60 request/phút, cache đếm theo giây). Nếu code lấy giờ thô rồi tự chia, bạn dễ sai ở biên giây và test khó tái hiện. {{Clock.tick(base, duration)}} là một {{java.time.Clock}} đã bị **làm tròn xuống** theo bước {{duration}}: mọi mốc trong cùng một phút cho ra cùng một giá trị. Bài này dạy cách dùng {{Clock.tick}} (và clock giả có {{advance}}) để viết rate bucket theo phút/giây và test đúng biên trong vài mili giây.

### Vấn đề: giờ thô và biên giây
**Độ phân giải** (resolution — bước nhỏ nhất mà đồng hồ phân biệt được) là mấu chốt. Một rate limiter "60 request mỗi phút" thường cài bằng cách lấy epoch giây rồi chia cho 60 để ra **khoá cửa sổ** (bucket key). Nếu bạn lấy giờ thô (có cả mili giây) rồi làm tròn bằng số học tay, hai mốc {{10:00:05.100}} và {{10:00:05.900}} có thể rơi vào hai xô khác nhau vì phần lẻ, dù cùng một giây. Hậu quả: hành vi lúc đúng lúc sai, và test gần như không tái hiện được.

### Clock.tick làm tròn thế nào
JDK có sẵn {{Clock.tick(baseClock, duration)}}: nó bọc một clock khác và trả về mốc của clock nền **đã làm tròn xuống** theo bội số của {{duration}}. Ví dụ {{Clock.tick(base, Duration.ofMinutes(1))}} biến {{10:00:05}} thành {{10:00:00}}, {{10:00:59}} cũng thành {{10:00:00}}. Nhờ vậy, thay vì tự chia số giây, bạn để clock làm việc làm tròn:

~~~java
Instant base = Instant.parse("2026-01-01T10:00:05Z");
Clock ticked = Clock.tick(Clock.fixed(base, ZoneOffset.UTC), Duration.ofMinutes(1));
// ticked.instant() = 2026-01-01T10:00:00Z  (đã bỏ phần giây)
~~~

~~~flow
title: Luồng Clock.tick và rate bucket theo cửa sổ
dir: TB
t[Thời điểm gọi] -> tick{Clock.tick làm tròn xuống}
tick -> k[bucketKey = epochGiay / buocCuaSo]
k -> hit{Kiểm tra hit}
hit -> cong[Tăng counts tại k]: có
hit -> doc[currentCount()]: không có
cong -> doc
doc -> reset{Cửa sổ đổi?}
reset -> xoa[counts reset]: có
reset -> end[Kết thúc]: không
xoa -> end
~~~

Điểm mạnh: cùng một clock đã tick, hai lời gọi {{instant()}} trong cùng một phút luôn cho cùng kết quả, nên logic đếm theo phút trở nên **xác định** (deterministic).

### Rate bucket theo cửa sổ
Một rate bucket đếm số lần {{hit}} trong cửa sổ hiện tại. Khoá xô là epoch giây chia cho số giây mỗi cửa sổ:

~~~java
class RateBucket {
    private final Clock clock;
    private final long bucketSeconds;
    private final Map<Long, Long> counts = new HashMap<>();

    RateBucket(Clock clock, Duration bucketSize) {
        this.clock = clock;
        this.bucketSeconds = bucketSize.getSeconds();
    }

    private long bucketKey() {
        return clock.instant().getEpochSecond() / bucketSeconds;   // làm tròn xuống theo cửa sổ
    }

    void hit() { counts.merge(bucketKey(), 1L, Long::sum); }

    long currentCount() { return counts.getOrDefault(bucketKey(), 0L); }

    int activeBuckets() { return counts.size(); }
}
~~~

{{getEpochSecond()}} bỏ phần lẻ, nên {{10:00:05.100}} và {{10:00:05.900}} cho cùng epoch giây, cùng xô. Chia cho {{bucketSeconds}} (60 cho phút, 1 cho giây) cho ra khoá cửa sổ. Khi clock tiến sang phút sau, {{bucketKey}} đổi, {{currentCount}} về 0, còn {{activeBuckets}} tăng — đúng như một rate limiter thật.

### Test bằng clock giả có advance
Để test nhiều bước trong một lần, dùng một clock giả cho phép tua thời gian (thay cho {{Thread.sleep}}):

~~~java
TestClock tc = new TestClock(Instant.parse("2026-01-01T10:00:05Z"));
RateBucket rb = new RateBucket(tc, Duration.ofMinutes(1));
rb.hit(); rb.hit(); rb.hit();
eq(3, rb.currentCount());            // 10:00:05, cùng xô
tc.advance(Duration.ofSeconds(50)); // 10:00:55, vẫn phút đó
rb.hit(); rb.hit();
eq(5, rb.currentCount());
tc.advance(Duration.ofSeconds(5));  // 10:01:00, sang phút mới
eq(0, rb.currentCount());            // xô mới, chưa có hit
~~~

Toàn bộ vòng đời "đầy cửa sổ rồi reset" chạy trong vài mili giây, không chờ thật, và cho cùng kết quả mọi lần chạy.

### Bảng các loại clock theo mục đích
| Clock | Dùng khi |
|---|---|
| {{Clock.systemUTC()}} | Production, mốc tuyệt đối |
| {{Clock.fixed(instant, zone)}} | Test một mốc cố định |
| {{Clock.offset(base, d)}} | Test "sau X" tương đối |
| {{Clock.tick(base, d)}} | Test code nhạy độ phân giải (đếm theo giây/phút) |

Lưu ý {{Clock.tick}} làm tròn **xuống**, không làm tròn gần nhất: {{10:00:59}} vẫn thuộc phút {{10:00}}. Đó là hành vi mong muốn cho rate limit theo phút.

### Bẫy production hay gặp
- **Tự chia số giây bằng số học tay**: dễ sai khi cửa sổ không phải 60 (ví dụ 90 giây), và bỏ qua mili giây. Dùng {{Clock.tick}} hoặc epoch giây cho rõ ràng.
- **Làm tròn gần nhất thay vì xuống**: {{10:00:59}} bị đẩy sang {{10:01}}, rate limit reset sớm một phút. Luôn làm tròn xuống.
- **Khoá xô bằng {{LocalDateTime}} theo timezone JVM**: server UTC, người dùng UTC+7 cho hai ngày khác nhau quanh nửa đêm. Dùng {{Instant}} (epoch) cho cửa sổ tuyệt đối.
- **Không dọn xô cũ**: {{counts}} giữ mọi xô đã dùng, chạy lâu sẽ phình. Cần xoá xô cũ hơn cửa sổ, hoặc dùng cấu trúc vòng.
- **Dùng {{Thread.sleep}} để "chờ" sang phút mới**: làm suite chậm và flaky. Dùng clock giả có {{advance}}.

> Senior tip: mọi logic "đếm theo phút/giây" nên nhận {{Clock}} và làm tròn bằng {{Clock.tick}} hoặc epoch chia, không bao giờ giữ giờ thô rồi so sánh. Khi review, tìm chỗ {{getEpochSecond}} hoặc {{ChronoUnit}} — nếu thấy chia tay cho 60 mà không qua clock, đó là ứng viên flaky ở biên giây.

### Ví dụ đời thực: rate limit reset sớm một phút
Một API gateway giới hạn 60 request/phút. Code lấy {{LocalDateTime.now()}} rồi làm tròn phút bằng {{withMinute(0)}} nhưng quên phần giây khi so sánh, khiến ở đúng {{10:00:59}} hệ thống tưởng đã sang phút mới và cho thêm 60 request — một client lách được gấp đôi hạn mức trong một giây. Test không bắt được vì không có case ở biên giây. Sau khi đổi sang {{Clock.tick(clock, Duration.ofMinutes(1))}} và rate bucket theo epoch, test viết lại với clock giả: {{10:00:59}} vẫn tính vào phút {{10:00}}, {{10:01:00}} mới sang xô mới. Lỗi không tái hiện, và suite chạy dưới 50 mili giây.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test code đếm theo phút thế nào', tôi nói: đầu tiên không dùng giờ thô rồi chia tay, vì sai ở biên giây. Tôi tiêm {{Clock}} và dùng {{Clock.tick(base, Duration.ofMinutes(1))}} để mọi mốc trong cùng một phút cho cùng giá trị, hoặc dùng epoch giây chia cho cửa sổ. Trong test, tôi dùng {{Clock.fixed}} cho một mốc và một clock giả có {{advance}} để tua thời gian, kiểm tra ba điểm: đầu phút, cuối phút ({{10:00:59}}), và sang phút mới ({{10:01:00}}). Làm tròn luôn xuống, không làm tròn gần nhất, và không bao giờ {{Thread.sleep}}."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "{{Clock.tick}} khác {{Clock.offset}} thế nào?", "rate limit theo phút test ra sao mà không sleep?", "vì sao {{10:00:59}} không được reset sớm?". Câu trả lời tốt: dùng {{Clock.tick}} để làm tròn xuống theo cửa sổ, rate bucket theo epoch giây chia cửa sổ, test bằng clock giả có {{advance}} và phủ biên {{10:00:59}} và {{10:01:00}}. Bài tập dưới đây bắt bạn tự viết rate bucket theo phút/giây và test đúng biên.`,
  exercises: [
    {
      title: 'RateBucket theo cửa sổ phút/giây với Clock, test bằng clock giả advance',
      prompt: `Hoàn thiện class {{RateBucket}} nhận {{Clock}} và {{Duration}} kích thước cửa sổ:
- {{bucketKey()}} (private): {{clock.instant().getEpochSecond() / bucketSeconds}} với {{bucketSeconds = bucketSize.getSeconds()}}.
- {{hit()}}: tăng đếm của xô hiện tại lên 1.
- {{currentCount()}}: trả đếm của xô hiện tại (0 nếu chưa có).
- {{activeBuckets()}}: số xô đã từng có hit.

Constructor đã lưu {{clock}} và {{bucketSeconds}}. Test sẽ dùng {{Clock.fixed}} và một {{TestClock}} (kế thừa {{Clock}}, có {{advance}}) để kiểm tra: hit trong cùng phút dồn vào một xô, sang phút mới reset, và cửa sổ 1 giây tách theo giây. {{Clock.tick}} cũng được kiểm tra riêng.`,
      starter: `import java.time.*;

class RateBucket {
    private final Clock clock;
    private final long bucketSeconds;
    private final Map<Long, Long> counts = new HashMap<>();

    RateBucket(Clock clock, Duration bucketSize) {
        this.clock = clock;
        this.bucketSeconds = bucketSize.getSeconds();
    }

    private long bucketKey() {
        throw new UnsupportedOperationException("TODO");
    }

    void hit() {
        throw new UnsupportedOperationException("TODO");
    }

    long currentCount() {
        throw new UnsupportedOperationException("TODO");
    }

    int activeBuckets() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) {
        if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a);
    }
    static class TestClock extends Clock {
        private Instant now;
        TestClock(Instant start) { this.now = start; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
        void advance(Duration d) { this.now = this.now.plus(d); }
    }
    public static void main(String[] args) {
        check("hits in the same minute accumulate in one bucket", () -> {
            RateBucket rb = new RateBucket(new TestClock(Instant.parse("2026-01-01T10:00:05Z")), Duration.ofMinutes(1));
            rb.hit(); rb.hit(); rb.hit();
            eq(3L, rb.currentCount());
            eq(1, rb.activeBuckets());
        });
        check("advancing within the minute keeps the bucket, crossing resets it", () -> {
            TestClock tc = new TestClock(Instant.parse("2026-01-01T10:00:05Z"));
            RateBucket rb = new RateBucket(tc, Duration.ofMinutes(1));
            rb.hit(); rb.hit(); rb.hit();
            tc.advance(Duration.ofSeconds(50));
            rb.hit(); rb.hit();
            eq(5L, rb.currentCount());
            eq(1, rb.activeBuckets());
            tc.advance(Duration.ofSeconds(5));
            eq(0L, rb.currentCount());
            eq(1, rb.activeBuckets());
            rb.hit();
            eq(1L, rb.currentCount());
            eq(2, rb.activeBuckets());
        });
        check("per-second buckets split by the second", () -> {
            TestClock tc = new TestClock(Instant.parse("2026-01-01T10:00:05.100Z"));
            RateBucket rb = new RateBucket(tc, Duration.ofSeconds(1));
            rb.hit();
            tc.advance(Duration.ofMillis(800));
            rb.hit();
            eq(2L, rb.currentCount());
            eq(1, rb.activeBuckets());
            tc.advance(Duration.ofMillis(100));
            eq(0L, rb.currentCount());
            eq(1, rb.activeBuckets());
            rb.hit();
            eq(2, rb.activeBuckets());
        });
        check("Clock.tick truncates the instant to the bucket boundary", () -> {
            Clock base = Clock.fixed(Instant.parse("2026-01-01T10:00:05Z"), ZoneOffset.UTC);
            Clock ticked = Clock.tick(base, Duration.ofMinutes(1));
            eq(base.instant().getEpochSecond() / 60 * 60, ticked.instant().getEpochSecond());
        });
        check("a fresh bucket has zero count and no active buckets", () -> {
            RateBucket rb = new RateBucket(Clock.fixed(Instant.parse("2026-01-01T10:00:05Z"), ZoneOffset.UTC), Duration.ofMinutes(1));
            eq(0L, rb.currentCount());
            eq(0, rb.activeBuckets());
        });
        check("two instances do not share counts", () -> {
            Clock c = Clock.fixed(Instant.parse("2026-01-01T10:00:05Z"), ZoneOffset.UTC);
            RateBucket a = new RateBucket(c, Duration.ofMinutes(1));
            RateBucket b = new RateBucket(c, Duration.ofMinutes(1));
            a.hit();
            eq(1L, a.currentCount());
            eq(0L, b.currentCount());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;

class RateBucket {
    private final Clock clock;
    private final long bucketSeconds;
    private final Map<Long, Long> counts = new HashMap<>();

    RateBucket(Clock clock, Duration bucketSize) {
        this.clock = clock;
        this.bucketSeconds = bucketSize.getSeconds();
    }

    private long bucketKey() {
        return clock.instant().getEpochSecond() / bucketSeconds;
    }

    void hit() {
        counts.merge(bucketKey(), 1L, Long::sum);
    }

    long currentCount() {
        return counts.getOrDefault(bucketKey(), 0L);
    }

    int activeBuckets() {
        return counts.size();
    }
}`,
      hints: [
        '{{bucketKey}} = {{clock.instant().getEpochSecond() / bucketSeconds}}. {{getEpochSecond}} đã bỏ phần mili giây, nên hai mốc trong cùng giây cho cùng khoá.',
        '{{hit}} dùng {{counts.merge(bucketKey(), 1L, Long::sum)}}; {{currentCount}} dùng {{counts.getOrDefault(bucketKey(), 0L)}}; {{activeBuckets}} trả {{counts.size()}}.',
        'Đừng làm tròn gần nhất: dùng phép chia nguyên (làm tròn xuống) để {{10:00:59}} vẫn thuộc phút {{10:00}}. Test dùng {{TestClock.advance}} thay cho {{Thread.sleep}}.',
      ],
      explain: `Khoá xô dựa trên epoch giây chia cho cửa sổ, nên **cùng cửa sổ cho cùng khoá** và {{currentCount}} tự reset khi clock sang cửa sổ mới. Đây là cách một rate limiter "đếm theo phút" hoạt động, và là lý do {{10:00:59}} không reset sớm: epoch giây của nó vẫn nằm trong cửa sổ phút {{10:00}}.

{{Clock.tick}} làm đúng việc làm tròn xuống này ở tầng clock: {{Clock.tick(base, 60s)}} biến mọi mốc trong một phút về đầu phút. Test so sánh {{ticked.instant().getEpochSecond()}} với {{base.instant().getEpochSecond()/60*60}} để chứng minh.

Lỗi hay gặp:
- Làm tròn gần nhất thay vì xuống: {{10:00:59}} bị đẩy sang {{10:01}}, rate limit reset sớm.
- Dùng giờ thô (có mili giây) làm khoá: hai mốc cùng giây rơi vào hai xô.
- Dùng {{LocalDateTime}} theo timezone JVM: lệch ngày quanh nửa đêm; nên dùng {{Instant}}/epoch.
- Không dọn xô cũ: {{counts}} phình theo thời gian; cần xoá xô cũ hơn cửa sổ.
- Dùng {{Thread.sleep}} để chờ sang phút mới: chậm và flaky; dùng clock giả có {{advance}}.`,
    },
  ],
  check: [
    {
      q: '{{Clock.tick(base, Duration.ofMinutes(1))}} làm gì với mốc {{10:00:59}}?',
      options: [
        'Làm tròn gần nhất thành {{10:01}}',
        'Làm tròn xuống thành {{10:00}}',
        'Giữ nguyên {{10:00:59}}',
        'Ném exception vì có giây',
      ],
      answer: 1,
      explain: `{{Clock.tick}} làm tròn **xuống** theo bội số của {{duration}}, nên {{10:00:59}} thành {{10:00}}. Nó không làm tròn gần nhất (A), không giữ nguyên (C), và không ném lỗi (D). Đây là hành vi mong muốn cho rate limit theo phút.`,
    },
    {
      q: 'Vì sao rate bucket dùng epoch giây chia cửa sổ thay vì giờ thô?',
      options: [
        'Vì epoch giây bỏ phần mili giây, nên hai mốc trong cùng giây cho cùng khoá, tránh lệch ở biên giây',
        'Vì epoch giây chạy nhanh hơn',
        'Vì giờ thô không so sánh được',
        'Vì epoch giây tự làm tròn gần nhất',
      ],
      answer: 0,
      explain: `{{getEpochSecond}} bỏ phần lẻ, nên {{10:00:05.100}} và {{10:00:05.900}} cho cùng epoch giây, cùng xô. Giờ thô có mili giây dễ làm hai mốc cùng giây rơi vào hai xô. (B) sai vì không phải vấn đề tốc độ; (C) sai vì giờ thô so sánh được; (D) sai vì epoch giây không làm tròn gần nhất, phép chia mới làm tròn xuống.`,
    },
    {
      q: 'Để test "đầy cửa sổ rồi reset" mà không dùng {{Thread.sleep}}, nên làm gì?',
      options: [
        'Gọi {{Thread.sleep(60000)}} cho chắc',
        'Dùng một clock giả (kế thừa {{Clock}}) có method {{advance}} để tua thời gian tức thì',
        'Sửa {{System.currentTimeMillis}}',
        'Bỏ test vì không kiểm tra được',
      ],
      answer: 1,
      explain: `Clock giả có {{advance}} cho phép tua thời gian ngay lập tức và giữ tính deterministic: cùng input luôn cho cùng kết quả. {{Thread.sleep}} làm suite chậm và flaky dưới tải CI; sửa đồng hồ hệ thống là không an toàn; bỏ test làm mất lưới an toàn ở biên.`,
    },
  ],
  related: ['testing-002', 'testing-009', 'testing-016'],
  tags: ['Clock.tick', 'clock resolution', 'rate limit', 'bucket', 'deterministic', 'time testing'],
},
{
  id: 'lesson-testing-025',
  track: 'testing',
  order: 25,
  title: 'Contract testing tự viết: stub nhà cung cấp trả payload vỡ hợp đồng và consumer phải fail rõ ràng',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu vì sao mock chính class của mình chỉ chứng minh được điều ta tự tưởng tượng, còn hợp đồng (contract) là thỏa thuận thật giữa bên dùng và bên cấp dữ liệu',
    'Viết được một client kiểm tra hợp đồng: bắt buộc đủ field, đúng ý nghĩa, phớt lờ field lạ để tương thích khi nhà cung cấp thêm field mới',
    'Dùng stub trả payload cố ý vỡ hợp đồng (thiếu field, sai sku, version cũ) để test fail bằng lỗi rõ ràng thay vì âm thầm ra đơn giá 0 đồng',
  ],
  body: `**Tóm tắt:** Mock class của chính mình chỉ chứng minh code chạy đúng với tưởng tượng của mình. **Hợp đồng** (contract — thỏa thuận về dữ liệu giữa bên dùng và bên cấp) là thứ đáng kiểm tra: field nào bắt buộc có, mang ý nghĩa gì, và khi nhà cung cấp (provider) thay đổi thì chỗ nào vỡ. Bài này tự viết một client đọc giá từ nhà cung cấp bằng Java thuần, kiểm tra hợp đồng ngay ở biên, và dùng stub trả payload vỡ hợp đồng có chủ đích để thấy lỗi xuất hiện đúng chỗ, bằng thông điệp nói rõ tên field.

### Cái gì: hợp đồng giữa consumer và provider
Trong hệ thống phân tán, hai phía thường thuộc hai đội, hai repo khác nhau:

- **Consumer** (bên tiêu thụ, bên dùng dữ liệu): ví dụ dịch vụ đặt hàng cần giá để tính tổng tiền.
- **Provider** (bên cung cấp dữ liệu): ví dụ dịch vụ giá (pricing) trả payload về giá của một sản phẩm (sku — mã sản phẩm, đọc là "ess-kee-you").

Payload (gói dữ liệu gửi qua lại) có thể trông đơn giản như sau:

~~~text
sku=A1;amountCents=150000;currency=VND;version=2
~~~

Đọc từng field: {{sku=A1}} là mã sản phẩm; {{amountCents=150000}} là số tiền tính bằng xu (cent — đơn vị nhỏ nhất của tiền), tức 1.500 đồng khi quy đổi từ xu sang đồng theo kiểu lưu tiền nguyên; {{currency=VND}} là loại tiền; {{version=2}} là phiên bản hợp đồng. **Hợp đồng** ở đây gồm bốn điều: có đủ các field đó, {{amountCents}} là số dương có ý nghĩa là tiền phải trả, {{currency}} thuộc tập tiền tệ hai bên đã thống nhất, và {{version}} không cũ hơn mức hai bên thỏa thuận.

Giống như phích cắm và ổ điện: phích có ba chấu chỉ cắm vừa ổ ba chấu đúng chuẩn. Không ai kiểm tra phích bằng cách tự chế một ổ điện tưởng tượng rồi bảo cắm vừa — bạn phải kiểm tra với đúng chuẩn chung. Mock nhà cung cấp bằng dữ liệu "đẹp như mơ" cũng là tự chế ổ điện tưởng tượng vậy.

### Vì sao cần: mock của mình không bắt được vỡ hợp đồng thật
Khi viết unit test, cách tự nhiên nhất là mock provider luôn trả payload hoàn hảo. Test xanh. Nhưng trên đời thật, provider là của đội khác: họ đổi tên field từ {{price}} sang {{amountCents}}, họ quên gửi {{currency}} trong một bản phát hành, họ trả nhầm giá của sản phẩm kề bên. Khi đó:

- Nếu client âm thầm mặc định giá bằng 0, lỗi không nổ ngay mà biến thành **đơn hàng 0 đồng** — sai lặng lẽ, thiệt hại tính bằng tiền thật.
- Nếu client đọc field bị thiếu rồi ném {{NullPointerException}} ở tầng không liên quan, người trực sự cố mất nhiều giờ mới lần ngược về đúng điểm vỡ.
- Nếu client chỉ kiểm tra {{version == 2}} đúng bằng, thì ngày provider nâng lên version 3 (vẫn tương thích ngược) toàn bộ client cũ cũng vỡ oan.

Vậy nên ở biên dữ liệu (boundary — điểm dữ liệu đi vào hệ thống của mình), hợp đồng phải được kiểm tra **fail-fast**: sai ở đâu thì nổ ở đó, với thông điệp ghi rõ tên field. Đây chính là ý tưởng của **consumer-driven contract testing** (kiểm thử hợp đồng do phía tiêu thụ dẫn dắt): phía dùng khai báo mình cần field nào, và mỗi lần provider đổi định dạng, bộ hợp đồng này được chạy lại để phát hiện vỡ trước khi lên môi trường thật. Cùng một ý tưởng đó thu nhỏ lại trong bài tập dưới đây.

~~~flow
title: Client kiểm tra hợp đồng ngay ở biên dữ liệu
dir: TB
p[Payload từ provider] -> parse[Tách các cặp key và value]
parse -> miss{Đủ field bắt buộc?}
miss -> loi[Ném ContractException nêu tên field]: không
miss -> sku{sku khớp mã đã hỏi?}
sku -> loi2[Ném ContractException về sku]: không
sku -> hop_le{Kiểm tra ý nghĩa, version >= 2}
hop_le -> price[Trả Price hợp lệ]
~~~

### Hợp đồng đọc khoan dung: thêm field mới không được vỡ
Một quy tắc kinh điển gọi là **tolerant reader** (bên đọc khoan dung): provider thêm field mới (ví dụ {{traceId}} để truy vết, {{region}} để gỡ lỗi) thì consumer cũ phải **phớt lờ** và chạy tiếp. Ngược lại, những thay đổi sau đây **vỡ hợp đồng** và phải fail rõ ràng:

| Provider thay đổi | Vỡ hợp đồng? | Vì sao |
|---|---|---|
| Thêm field mới {{traceId=...}} | Không vỡ | Consumer cũ không đọc field lạ, chạy bình thường |
| Xóa field {{currency}} | Vỡ | Hai bên đã thỏa thuận field này bắt buộc |
| Đổi tên {{amountCents}} thành {{price}} | Vỡ | Consumer tìm field cũ không thấy, coi như thiếu field |
| {{version}} từ 2 lên 3, giữ nguyên ý nghĩa field cũ | Không vỡ | Consumer kiểm tra {{version >= 2}} chứ không phải bằng đúng 2 |
| Trả {{sku}} của sản phẩm khác với mã đã hỏi | Vỡ | Giá đúng nhưng của sai sản phẩm, nguy hiểm hơn cả thiếu dữ liệu |
| {{amountCents}} bằng 0 hoặc âm | Vỡ | Tiền phải trả không thể không dương ở hợp đồng này |

Lưu ý chiều ngược lại: consumer **không** được tự bịa giá trị mặc định cho field bắt buộc bị thiếu. Thiếu {{currency}} mà tự hiểu là VND chính là tự chế hợp đồng — sai lặng lẽ là loại lỗi đắt nhất.

### Stub trong bài này là stub có kịch bản vỡ
Stub vẫn là test double trả dữ liệu định trước, nhưng khác với stub "happy path" thông thường: ta cố ý cho stub trả payload **xấu** (thiếu field, sai kiểu số, version cũ) và khẳng định client fail đúng cách. Trong Java thuần, một stub như vậy chỉ là một lambda vì {{PriceProvider}} là interface một method:

~~~java
PriceClient client = new PriceClient(sku -> "sku=A1;amountCents=150000;version=2"); // thiếu currency
// kỳ vọng: ContractException với thông điệp chứa chữ currency
~~~

Cố ý viết test đỏ-giả-đỏ-thật như vậy để khóa hành vi fail-fast: nếu sau này có người "sửa tiện tay" cho client tự mặc định VND, test này đỏ ngay và nhắc rằng đó là thay đổi hợp đồng, không phải tiện ích nhỏ.

### Client kiểm tra hợp đồng trông thế nào
Ba bước, đúng thứ tự biên vào:

~~~java
Map<String, String> fields = new HashMap<>();
for (String part : payload.split(";")) {
    int eq = part.indexOf('=');
    if (eq > 0) fields.put(part.substring(0, eq).trim(), part.substring(eq + 1).trim());
}
String currency = fields.get("currency");
if (currency == null) throw new ContractException("missing required field: currency");
~~~

Rồi mới kiểm tra ý nghĩa: số tiền phân tích được thành số và dương, tiền tệ thuộc tập cho phép, version không nhỏ hơn 2, và {{sku}} trong payload phải đúng mã đã hỏi. Field lạ trong map không ai đọc tới nên tự động bị phớt lờ — tolerant reader đạt được mà không cần thêm code.

### Bẫy production hay gặp
- **Giá 0 đồng lặng lẽ**: thiếu field thì mặc định 0 rồi tiếp tục tính tiền. Đây là lỗi đắt nhất vì không có tiếng nổ nào, chỉ có doanh thu hụt âm thầm.
- **So version bằng đúng bằng ({{== 2}})**: provider nâng version 3 tương thích ngược là toàn bộ client cũ vỡ. Luôn kiểm tra ngưỡng tối thiểu: {{version < 2}} mới là vỡ ở hợp đồng này.
- **Chỉ kiểm tra có mặt field mà không kiểm tra ý nghĩa**: {{amountCents}} có mặt nhưng bằng chữ {{abc}} hoặc số âm vẫn lọt qua nếu chỉ nhìn sự tồn tại. Hợp đồng gồm cả kiểu dữ liệu và ràng buộc ý nghĩa.
- **Không đối chiếu sku**: payload trả giá của sản phẩm khác vẫn "hợp lệ" từng field, nhưng ghép với đơn hàng thì sai hoàn toàn.
- **Mock luôn trả payload đẹp**: suite xanh quanh năm vì chưa bao giờ cho provider trả dữ liệu xấu. Test hợp đồng phải có case xấu có chủ đích.

> Senior tip: ở production, mọi lần ném lỗi hợp đồng nên kèm một metric (bộ đếm) riêng, ví dụ tăng bộ đếm vi phạm hợp đồng theo tên field. Khi provider đổi định dạng lúc nửa đêm, biểu đồ bộ đếm này nổi lên trong vài phút thay vì chờ báo cáo doanh thu sáng hôm sau. Fail-fast cộng với đo đếm đúng tên field là nửa sức mạnh của hợp đồng.

### Ví dụ đời thực: đổi tên field và 312 đơn giá 0 đồng
Một sàn thương mại có dịch vụ giá trả payload với field {{price}} tính bằng đồng. Dịch vụ đặt hàng đọc field này, và khi thiếu thì code cũ mặc định bằng 0 "cho khỏi crash". Một tối thứ sáu, đội giá phát hành bản đổi tên field thành {{amountCents}} (tính bằng xu) kèm nâng version lên 2 để phân biệt đơn vị. Client cũ không tìm thấy {{price}}, âm thầm tính giá 0 cho mọi đơn. Trong **47 phút** trước khi có người xem báo cáo doanh thu, hệ thống ghi nhận **312 đơn giá 0 đồng**, thất thoát ước tính 1,8% doanh thu ngày, và kho phải hủy tay 312 đơn đó. Nguyên nhân gốc không phải việc đổi tên field — đổi tên trong hợp đồng có version là việc bình thường — mà là client cũ **nuốt lỗi thiếu field** thay vì fail-fast. Sau sự cố, đội đặt hàng thêm bộ kiểm tra hợp đồng ở biên: thiếu field, sai đơn vị hay version cũ đều nổ ngay kèm tên field và bộ đếm cảnh báo; bản phát hành nào của provider cũng phải chạy lại bộ hợp đồng này trước khi lên thật.

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi 'mock nhà cung cấp rồi thì test tích hợp còn cần không', tôi sẽ nói: mock do chính mình viết ra chỉ chứng minh code chạy đúng với giả định của mình. Rủi ro thật nằm ở ranh giới giữa hai hệ thống: provider đổi tên field, bỏ field, hay trả nhầm dữ liệu của đối tượng khác. Tôi xử lý bằng hợp đồng kiểm tra ngay ở biên: field bắt buộc phải có mặt và đúng ý nghĩa, version kiểm tra ngưỡng tối thiểu chứ không kiểm tra bằng đúng một con số, còn field lạ thì phớt lờ để provider thêm trường mới không làm vỡ consumer cũ. Trong test, tôi dùng stub trả payload cố ý vỡ hợp đồng — thiếu currency, amountCents không phải số, sku không khớp — và khẳng định client ném lỗi nêu rõ tên field, thay vì âm thầm ra giá 0 đồng. Ở quy mô đội, cùng ý tưởng này được đóng gói thành consumer-driven contract testing chạy trong đường ống phát hành của cả hai bên."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Mock provider trong unit test có đủ không, vì sao cần contract test?", "Provider thêm một field mới thì consumer cũ có vỡ không?", "Version của hợp đồng nên kiểm tra bằng hay ngưỡng tối thiểu?", và đưa một payload thiếu field rồi hỏi hệ thống của bạn sẽ ra sao. Câu trả lời tốt: nêu rõ hợp đồng gồm điều gì (field bắt buộc, ý nghĩa, ngưỡng version), nói nguyên tắc tolerant reader cho field lạ, và nhấn mạnh fail-fast bằng lỗi nêu tên field thay vì mặc định lặng lẽ. Bài tập dưới đây bắt bạn tự viết client như vậy và tự cho stub trả payload vỡ để chứng minh.`,
  exercises: [
    {
      title: 'PriceClient kiểm tra hợp đồng với stub trả payload vỡ có chủ đích',
      prompt: `Cho sẵn interface {{PriceProvider}} (một method {{fetchPayload(sku)}} trả chuỗi payload dạng {{sku=A1;amountCents=150000;currency=VND;version=2}}), exception {{ContractException}}, record {{Price}} và class {{PriceClient}} nhận provider qua constructor. Hãy hoàn thiện {{PriceClient.getPrice(sku)}}:

- Gọi {{provider.fetchPayload(sku)}}, tách payload theo dấu {{;}} rồi theo dấu {{=}} thành bảng key-value. Bỏ qua field lạ khi đọc.
- Thiếu field bắt buộc nào ({{sku}}, {{amountCents}}, {{currency}}, {{version}}) thì ném {{ContractException}} mà thông điệp chứa đúng tên field đó. Payload rỗng cũng ném lỗi nhắc tới payload.
- {{sku}} trong payload phải bằng mã được hỏi, sai thì ném {{ContractException}} chứa chữ {{sku}}.
- {{amountCents}} phải phân tích được thành số và lớn hơn 0, ngược lại ném {{ContractException}} chứa chữ {{amountCents}}.
- {{currency}} phải là {{VND}} hoặc {{USD}}, ngược lại ném {{ContractException}} chứa chữ {{currency}}.
- {{version}} phải phân tích được thành số và ít nhất bằng 2, ngược lại ném {{ContractException}} chứa chữ {{version}}.
- Đạt hết thì trả {{new Price(amountCents, currency, version)}}.`,
      starter: `interface PriceProvider {
    String fetchPayload(String sku);
}

class ContractException extends RuntimeException {
    ContractException(String message) { super(message); }
}

record Price(long amountCents, String currency, int version) {
}

class PriceClient {
    private final PriceProvider provider;

    PriceClient(PriceProvider provider) {
        this.provider = provider;
    }

    Price getPrice(String sku) {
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
    static PriceClient clientReturning(String payload) {
        return new PriceClient(sku -> payload);
    }
    static void expectContract(String payload, String sku, String fieldInMessage) {
        try {
            clientReturning(payload).getPrice(sku);
        } catch (ContractException e) {
            if (e.getMessage() != null && e.getMessage().contains(fieldInMessage)) return;
            throw new AssertionError("message must contain '" + fieldInMessage + "' but was: " + e.getMessage());
        }
        throw new AssertionError("expected ContractException mentioning " + fieldInMessage + " but nothing was thrown");
    }
    public static void main(String[] args) {
        check("happy path: a valid v2 payload returns the parsed price", () -> {
            Price p = clientReturning("sku=A1;amountCents=150000;currency=VND;version=2").getPrice("A1");
            eq(150000L, p.amountCents());
            eq("VND", p.currency());
            eq(2, p.version());
        });
        check("unknown extra fields are ignored (tolerant reader)", () -> {
            Price p = clientReturning("sku=A1;amountCents=99000;currency=USD;version=3;traceId=abc-123;region=eu").getPrice("A1");
            eq(99000L, p.amountCents());
            eq("USD", p.currency());
            eq(3, p.version());
        });
        check("missing currency fails fast and names the field", () -> {
            expectContract("sku=A1;amountCents=150000;version=2", "A1", "currency");
        });
        check("non-numeric and non-positive amounts fail and name amountCents", () -> {
            expectContract("sku=A1;amountCents=abc;currency=VND;version=2", "A1", "amountCents");
            expectContract("sku=A1;amountCents=0;currency=VND;version=2", "A1", "amountCents");
            expectContract("sku=A1;amountCents=-500;currency=VND;version=2", "A1", "amountCents");
        });
        check("old version 1 fails and names version", () -> {
            expectContract("sku=A1;amountCents=150000;currency=VND;version=1", "A1", "version");
        });
        check("payload for another sku is rejected and names sku", () -> {
            expectContract("sku=B9;amountCents=150000;currency=VND;version=2", "A1", "sku");
        });
        check("unsupported currency fails and names currency", () -> {
            expectContract("sku=A1;amountCents=150000;currency=JPY;version=2", "A1", "currency");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface PriceProvider {
    String fetchPayload(String sku);
}

class ContractException extends RuntimeException {
    ContractException(String message) { super(message); }
}

record Price(long amountCents, String currency, int version) {
}

class PriceClient {
    private final PriceProvider provider;

    PriceClient(PriceProvider provider) {
        this.provider = provider;
    }

    Price getPrice(String sku) {
        String payload = provider.fetchPayload(sku);
        if (payload == null || payload.isBlank()) {
            throw new ContractException("empty payload for sku " + sku);
        }
        Map<String, String> fields = new HashMap<>();
        for (String part : payload.split(";")) {
            int eq = part.indexOf('=');
            if (eq > 0) {
                fields.put(part.substring(0, eq).trim(), part.substring(eq + 1).trim());
            }
        }
        String payloadSku = required(fields, "sku");
        if (!payloadSku.equals(sku)) {
            throw new ContractException("sku mismatch: requested " + sku + " but payload has " + payloadSku);
        }
        long amount = parseLong(fields, "amountCents");
        if (amount <= 0) {
            throw new ContractException("amountCents must be > 0 but was " + amount);
        }
        String currency = required(fields, "currency");
        if (!currency.equals("VND") && !currency.equals("USD")) {
            throw new ContractException("currency must be VND or USD but was " + currency);
        }
        int version = parseInt(fields, "version");
        if (version < 2) {
            throw new ContractException("version must be >= 2 but was " + version);
        }
        return new Price(amount, currency, version);
    }

    private static String required(Map<String, String> fields, String name) {
        String value = fields.get(name);
        if (value == null || value.isBlank()) {
            throw new ContractException("missing required field: " + name);
        }
        return value;
    }

    private static long parseLong(Map<String, String> fields, String name) {
        String raw = required(fields, name);
        try {
            return Long.parseLong(raw);
        } catch (NumberFormatException e) {
            throw new ContractException(name + " must be a number but was " + raw);
        }
    }

    private static int parseInt(Map<String, String> fields, String name) {
        String raw = required(fields, name);
        try {
            return Integer.parseInt(raw);
        } catch (NumberFormatException e) {
            throw new ContractException(name + " must be a number but was " + raw);
        }
    }
}`,
      hints: [
        'Tách payload bằng {{split(";")}}, mỗi phần lấy chỉ số dấu {{=}} bằng {{indexOf}} rồi {{substring}} hai phía và {{trim}}.',
        'Viết helper {{required(fields, name)}} ném {{ContractException}} chứa tên field khi thiếu, và helper phân tích số bắt {{NumberFormatException}} rồi đổi thành {{ContractException}} cũng chứa tên field.',
        'Version kiểm tra ngưỡng {{version < 2}} chứ không kiểm tra bằng đúng 2, để bản version 3 thêm field lạ vẫn qua.',
      ],
      explain: `Bài này luyện đúng một ý: **hợp đồng phải được kiểm tra ở biên và fail bằng lỗi nêu tên field**. Ba điểm hay sai nhất:

- Tự mặc định thay field thiếu (ví dụ thiếu {{currency}} thì hiểu là VND, thiếu giá thì bằng 0): nhìn như tiện nhưng biến lỗi dữ liệu thành sai lặng lẽ đắt tiền. Mọi field bắt buộc thiếu đều phải ném lỗi.
- Kiểm tra version bằng đúng một giá trị: provider nâng version tương thích là vỡ oan toàn bộ consumer. Ngưỡng tối thiểu mới là hợp đồng đúng.
- Quên đối chiếu {{sku}}: từng field đều hợp lệ nhưng ghép nhầm sản phẩm thì hậu quả đúng là sai đơn hàng, không phải sai cú pháp.

Trường hợp field lạ {{traceId}}, {{region}} không cần xử lý đặc biệt: chúng nằm trong bảng đã tách nhưng không ai đọc, nên tự động bị phớt lờ — đó là tolerant reader. Ở hệ thống thật, cùng bộ kiểm tra này chạy lại mỗi lần provider phát hành (consumer-driven contract testing) để phát hiện vỡ hợp đồng trước khi xuống môi trường thật.`,
    },
  ],
  check: [
    {
      q: 'Provider thêm field mới {{traceId}} vào payload. Consumer cũ theo nguyên tắc tolerant reader nên làm gì?',
      options: [
        'Ném lỗi vì payload có field lạ',
        'Phớt lờ field lạ và chạy tiếp với các field đã thỏa thuận',
        'Tự xóa field đó ở phía provider',
        'Nâng version của consumer lên bằng provider',
      ],
      answer: 1,
      explain: `Tolerant reader nghĩa là bên đọc chỉ đọc những field mình cần và bỏ qua field lạ, nên provider thêm field mới không làm vỡ consumer cũ. Ném lỗi vì field lạ (A) biến mọi lần thêm trường tùy chọn thành sự cố; sửa phía provider (C) không phải việc của consumer; nâng version là quyết định toàn hệ thống chứ không phải phản ứng ở tầng đọc (D).`,
    },
    {
      q: 'Hợp đồng quy định {{version}} tối thiểu là 2. Cách kiểm tra nào đúng?',
      options: [
        'Chỉ chấp nhận khi {{version == 2}}',
        'Chấp nhận mọi version kể cả 0 và 1',
        'Ném lỗi khi {{version < 2}}, chấp nhận từ 2 trở lên',
        'Không kiểm tra version vì field nào cũng đọc được',
      ],
      answer: 2,
      explain: `Ngưỡng tối thiểu cho phép provider nâng lên version 3 vẫn tương thích ngược, trong khi chặn các bản cũ chưa thỏa thuận. Kiểm tra bằng đúng 2 (A) vỡ oan khi lên 3; chấp nhận tất cả (B) hay bỏ qua (D) làm mất ý nghĩa của versioning.`,
    },
    {
      q: 'Payload thiếu {{currency}}. Hành vi nào là đúng với hợp đồng fail-fast?',
      options: [
        'Mặc định là VND rồi tính tiền tiếp',
        'Ném lỗi hợp đồng nêu rõ field currency bị thiếu',
        'Mặc định giá bằng 0 để đơn hàng không lỗi',
        'Bỏ qua đơn hàng này âm thầm',
      ],
      answer: 1,
      explain: `Fail-fast ở biên biến lỗi dữ liệu thành tiếng nổ rõ ràng ngay tại điểm vào, kèm tên field để truy vết. Mặc định VND (A) và mặc định giá 0 (C) là sai lặng lẽ — ví dụ thực tế tạo ra hàng trăm đơn 0 đồng; bỏ qua âm thầm (D) làm mất dữ liệu mà không ai biết.`,
    },
  ],
  related: ['testing-008', 'testing-010'],
  tags: ['contract testing', 'consumer-driven', 'tolerant reader', 'stub', 'fail-fast', 'api compatibility'],
},
{
  id: 'lesson-testing-026',
  track: 'testing',
  order: 26,
  title: 'Test flaky do chạy chung trạng thái: cách ly fixture để thứ tự chạy nào cũng xanh',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu test flaky là gì và vì sao nó nguy hiểm hơn cả một test đỏ thẳng thắn: đội quen bỏ qua tín hiệu đỏ thật',
    'Nhận diện bốn nhóm nguyên nhân kinh điển: trạng thái dùng chung, phụ thuộc thứ tự chạy, thời gian và số ngẫu nhiên không cố định, môi trường và đồng thời',
    'Tự viết fixture cách ly: mỗi test một fake mới, dọn trạng thái dùng chung trong finally, và chạy được ở bất kỳ thứ tự nào',
  ],
  body: `**Tóm tắt:** Test **flaky** (lúc xanh lúc đỏ dù không sửa dòng code nào) thường không phải do logic sai, mà do các test **dùng chung trạng thái** — dữ liệu tĩnh, file tạm, bộ nhớ dùng chung — nên kết quả của một test phụ thuộc vào test nào chạy trước nó. Bài này dạy cách truy vết nguyên nhân bằng phép thử chạy riêng lẻ rồi đảo thứ tự, nguyên tắc cách ly fixture (mỗi test tự tạo dữ liệu của mình và dọn sạch sau khi xong), và quy trình cách ly test flaky có thời hạn thay vì retry mù quáng.

### Cái gì: flaky là test mất tính tin cậy
Một test được gọi là flaky khi **cùng một phiên bản code** chạy nhiều lần cho kết quả khác nhau: lần này xanh, lần sau đỏ, không ai sửa gì ở giữa. Ví dụ đời thường: hai bạn cùng dùng một chiếc bảng trắng duy nhất trong phòng họp — bạn vào trước viết đầy bảng, bạn vào sau tưởng bảng đang trống và kết luận "ai đã xóa mất dữ liệu của tôi". Phòng họp (môi trường chạy test) không thay đổi, chỉ có người vào trước bạn thay đổi.

Flaky nguy hiểm ở chỗ nó **đào mồ cho tín hiệu đỏ**: khi test đỏ thường xuyên vô cớ, cả đội học cách bấm chạy lại (rerun) cho xanh rồi đi tiếp. Đến ngày một lỗi thật làm test đỏ, phản ứng mặc định vẫn là chạy lại — và lỗi thật lọt qua như một "lần flaky nữa". CI (hệ thống kiểm tra tự động sau mỗi commit) mất ý nghĩa kiểm chứng.

### Bốn nhóm nguyên nhân hay gặp nhất
**1. Trạng thái dùng chung (shared mutable state).** Biến {{static}} có thể sửa được, singleton giữ dữ liệu, file tạm dùng chung một tên, bảng trong cùng một database dùng chung không dọn giữa các test. Test A ghi vào trạng thái dùng chung, test B đọc lại và thấy dữ liệu "lạ" không phải do B tạo ra.

**2. Phụ thuộc thứ tự chạy (order dependence).** Test B chỉ đúng khi test A chạy trước (vì A tạo sẵn dữ liệu) hoặc chỉ sai khi A chạy trước (vì A làm bẩn dữ liệu). Chạy riêng lẻ thì xanh, chạy cả suite thì đỏ — hoặc ngược lại. Thứ tự chạy của test không phải điều được đảm bảo về nghiệp vụ, và một CI đổi máy chạy song song có thể xáo trộn thứ tự bất cứ lúc nào.

**3. Thời gian và ngẫu nhiên không cố định.** Test dùng giờ hiện tại thật rồi so sánh ở biên giây, hoặc dùng {{Random}} không đặt seed (seed — hạt giống khởi tạo bộ sinh số ngẫu nhiên, đặt cùng một seed thì dãy số sinh ra giống hệt nhau mỗi lần). Nhóm này được xử lý bằng {{Clock}} tiêm vào như các bài trước, và bằng seed cố định khi cần ngẫu nhiên trong test.

**4. Môi trường và đồng thời.** Hai test giành cùng một cổng mạng, cùng một file, thư mục tạm; hoặc test chờ một luồng chạy xong bằng cách ngủ một khoảng cố định thay vì chờ đúng tín hiệu hoàn thành. Dưới tải của máy CI, thời lượng chờ "vừa đủ" ở máy mình bỗng không đủ nữa.

| Triệu chứng | Nguyên nhân gợi ý | Phép thử phân biệt |
|---|---|---|
| Chạy riêng lẻ xanh, chạy cả suite đỏ | Trạng thái dùng chung bị test khác làm bẩn | Đảo thứ tự hai test nghi ngờ: đổi kết quả là trúng bệnh |
| Đỏ ngẫu nhiên, không theo thứ tự nào | Thời gian thật hoặc Random không seed | Chạy lặp 20 lần, xem có lúc xanh lúc đỏ không |
| Đỏ chỉ trên CI, máy mình xanh | Môi trường khác: cổng, file, giờ hệ thống, tải máy | So môi trường, đo thời gian chạy, kiểm tra tài nguyên dùng chung |
| Xanh khi chạy một mình, đỏ khi chạy song song | Tranh chấp tài nguyên dùng chung | Tắt chạy song song: hết đỏ là do tranh chấp |

### Cách truy vết: ba phép thử rẻ tiền
Trước khi sửa bất cứ thứ gì, hãy chứng minh nguyên nhân bằng ba phép thử theo thứ tự rẻ tăng dần:

1. **Chạy lặp lại**: chạy cùng một test 20 lần liên tiếp. Lúc xanh lúc đỏ là flaky thật, không phải lỗi logic ổn định.
2. **Chạy riêng lẻ so với cả suite**: riêng lẻ xanh, cả suite đỏ là dấu hiệu gần như chắc chắn của trạng thái dùng chung hoặc thứ tự chạy.
3. **Đảo thứ tự**: ép chạy test nghi ngờ ngay sau test vừa chạy trước nó trong suite đỏ; nếu đổi thứ tự là đổi kết quả, bạn đã khoanh được cặp thủ phạm và nạn nhân.

Đừng bắt đầu bằng phỏng đoán và sửa lan man — sửa mù làm suite xanh trở lại vài ngày rồi flaky quay lại, lần này không ai biết vì sao.

### Nguyên tắc sửa: mỗi test tự sở hữu dữ liệu của mình
Fixture (bộ dữ liệu và trạng thái chuẩn bị sẵn cho test) cách ly tốt gồm ba điều:

- **Tạo mới mỗi test**: fake repository, bộ nhớ tạm, client đều được tạo mới trong khâu chuẩn bị của từng test, không chia sẻ đối tượng giữa các test. Đối tượng dùng xong vứt luôn thì không cần dọn.
- **Dọn trong finally**: trạng thái bắt buộc dùng chung (ví dụ biến tĩnh của thư viện bên thứ ba) phải được đặt lại trống trong khối {{finally}} — chạy kể cả khi test ném lỗi giữa chừng. Dọn ở cuối thân test thường bị bỏ sót đúng lúc test đỏ.
- **Không đặt dữ kiện nghiệp vụ vào trạng thái dùng chung**: nếu một test cần tài khoản ACC-1, chính test đó tạo ACC-1 trong fixture của mình, thay vì mong test trước đã tạo sẵn.

~~~java
FakeRepo repo = new FakeRepo();          // mới mỗi test, không chia sẻ
repo.put("ACC-1", "1000");
try {
    // thân test dùng repo
} finally {
    Registry.reset();                    // trạng thái tĩnh dùng chung: dọn chắc chắn
}
~~~

~~~flow
title: Vòng đời một test cách ly tốt
dir: TB
start[Chuẩn bị fixture mới] -> run[Chạy thân test]
run -> loi{Test ném lỗi?}
loi -> don[Dọn trạng thái trong finally]: có
loi -> don2[Dọn trạng thái trong finally]: không
don -> next[Đặt lại trống trước test sau]
don2 -> next
~~~

Bài tập dưới đây bắt bạn tự viết đúng ba điều đó: một {{Fixture}} có {{reset}} dọn trạng thái tĩnh dùng chung, {{freshRepo}} cấp fake mới mỗi lần, và {{runIsolated}} chạy một loạt thân test mà mỗi thân đều bắt đầu từ trạng thái trống và kết thúc bằng trạng thái trống.

### Cách ly test flaky đúng quy trình: quarantine có thời hạn
Khi chưa kịp sửa gốc rễ, biện pháp đội ngũ hay dùng là **quarantine** (cách ly): tạm đưa test flaky ra khỏi lượt kiểm tra chặn phát hành, nhưng vẫn chạy nó và báo cáo riêng, kèm ticket mô tả triệu chứng và **hạn xử lý** (thường vài ngày làm việc). Ba điều làm nên cách ly đúng thay vì chôn rủi ro:

- Có người chịu trách nhiệm và hạn chót rõ ràng, không phải bỏ quên trong danh sách cách ly vô thời hạn.
- Test cách ly vẫn chạy và vẫn hiện trong báo cáo — đội thấy được nó đang đỏ bao nhiêu phần trăm số lần, chứ không mất dấu.
- **Retry** (chạy lại tự động khi đỏ) chỉ dùng để thu thập dữ liệu chẩn đoán thêm, không dùng để biến suite thành xanh giả. Retry mù che luôn cả lỗi thật tình cờ đỏ cùng lúc.

### Bẫy production hay gặp
- **Fake dùng static**: tiện tay khai báo kho dữ liệu của fake bằng biến tĩnh để "khỏi truyền qua lại", rồi mọi test chia sẻ chung một kho mà không ai nhận ra.
- **Dọn ở cuối thân test**: test ném lỗi giữa chừng thì bước dọn ở cuối không bao giờ tới, để lại rác cho test sau — đúng lúc cần sạch nhất lại bẩn nhất.
- **Chia sẻ fixture qua kế thừa lớp cha**: lớp cha tạo dữ liệu chung cho cả họ test, một test con sửa dữ liệu là các test anh em đều bị ảnh hưởng mà không thấy liên hệ.
- **Retry để qua mặt flaky**: thêm cấu hình chạy lại tối đa ba lần làm suite xanh giả; lỗi thật đỏ lần đầu bị nuốt, đến production mới lộ.
- **Đánh dấu flaky rồi quên luôn**: danh sách cách ly không có hạn xử lý sẽ phình lên theo thời gian, và mười test flaky cũ che mất tín hiệu của một lỗi mới.

> Senior tip: hãy đo tỉ lệ flaky của suite như một chỉ số chất lượng riêng — ví dụ số lần đỏ-vô-cớ trên tổng số lượt chạy CI mỗi tuần. Khi con số này vượt ngưỡng hai đội tự đặt (thường quanh nửa phần trăm số lần chạy), dừng tính năng mới nửa ngày để xử lý dứt điểm thay vì cách ly dài hạn. Một suite đáng tin là tài sản; một suite mà ai cũng mặc định bỏ qua khi đỏ thì coi như không có suite.

### Ví dụ đời thực: suite 600 test và con số 4 flaky
Một đội có suite khoảng **600 test**, trong đó 4 test đỏ ngẫu nhiên vài lần mỗi tuần, thường bị đóng lại bằng cách chạy lại CI cho xanh. Phép thử chạy riêng lẻ cho kết quả: cả 4 test đều xanh khi chạy một mình, đỏ khi chạy trong suite — dấu hiệu kinh điển của trạng thái dùng chung. Đảo thứ tự kiểm chứng khoanh được một cặp: test ghi danh sách tài khoản chạy trước test đọc số tài khoản, và cả hai đều dùng một fake repository khai báo kho dữ liệu bằng biến tĩnh. Test ghi để lại tài khoản ACC-1; test đọc kỳ vọng kho trống lúc bắt đầu nên đếm sai. Cách sửa: kho của fake chuyển thành trường thực thể (mỗi test một fake mới trong khâu chuẩn bị), đồng thời trạng thái tĩnh còn sót của thư viện bên thứ ba được dọn trong {{finally}}. Sau sửa, đội chạy thử **50 lượt xáo trộn thứ tự** liên tiếp: cả 4 test xanh 50/50, tỉ lệ flaky của suite về 0 trong ba tuần theo dõi. Chi phí: hơn một ngày công — rẻ hơn nhiều so với một sự cố production bị bỏ qua vì "tưởng lại flaky".

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi 'test của bạn thỉnh thoảng đỏ, bạn xử lý sao', tôi sẽ nói: trước hết khẳng định đó là flaky chứ không phải lỗi logic, bằng cách chạy lặp lại cùng phiên bản code và chạy riêng lẻ so với cả suite. Nếu riêng lẻ xanh mà cả suite đỏ, nguyên nhân hầu như luôn là trạng thái dùng chung hoặc thứ tự chạy; tôi đảo thứ tự hai test nghi ngờ để chứng minh thay vì phỏng đoán. Cách sửa triệt để là cách ly fixture: mỗi test tự tạo fake mới, không chia sẻ biến tĩnh có thể sửa được, và mọi dọn dẹp đặt trong finally để test đỏ giữa chừng cũng không để lại rác cho test sau. Trong lúc chờ sửa gốc, tôi cách ly test đó có ticket và hạn xử lý, vẫn chạy và báo cáo riêng, chứ không bật retry mù vì nó che cả lỗi thật. Tôi cũng theo dõi tỉ lệ flaky như một chỉ số chất lượng của suite, vì một suite mà đội quen bỏ qua khi đỏ thì không còn giá trị kiểm chứng nữa."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Test flaky là gì, vì sao nguy hiểm hơn test đỏ ổn định?", "Test xanh khi chạy một mình nhưng đỏ khi chạy cả suite thì nghi ngờ điều gì trước?", "Bạn có bật retry cho test flaky không, vì sao?", và đưa một fake dùng biến tĩnh rồi hỏi điều gì sai với nó. Câu trả lời tốt: nêu được phép thử chạy riêng lẻ và đảo thứ tự, nguyên tắc mỗi test tự tạo dữ liệu và dọn trong finally, cùng quy trình cách ly có hạn thay vì retry. Bài tập dưới đây bắt bạn tự viết fixture cách ly và chứng minh một loạt thân test làm bẩn trạng thái vẫn chạy xanh ở mọi thứ tự.`,
  exercises: [
    {
      title: 'Fixture cách ly: reset trạng thái tĩnh, cấp fake mới và runIsolated dọn trong finally',
      prompt: `Cho sẵn class {{Registry}} mô phỏng trạng thái tĩnh dùng chung của một thư viện (bảng {{DATA}} và bộ đếm {{counter}}, đều là trường tĩnh có thể sửa), class {{FakeRepo}} lưu dữ liệu theo từng thực thể (mỗi đối tượng một bảng riêng), và class {{Fixture}} còn trống ba method. Hãy hoàn thiện {{Fixture}}:

- {{reset()}}: dọn sạch bảng {{Registry.DATA}} và đưa {{Registry.counter}} về 0.
- {{freshRepo()}}: trả về một {{FakeRepo}} **mới** mỗi lần gọi, không chia sẻ với lần gọi trước.
- {{runIsolated(bodies)}}: với mỗi thân test trong danh sách, gọi {{reset()}} trước khi chạy thân test và đặt trong {{finally}} để {{reset()}} chạy cả khi thân test ném lỗi; đếm số thân test chạy thành công và trả về số đó. Lỗi của thân test phải truyền tiếp ra ngoài sau khi đã dọn.`,
      starter: `class Registry {
    static final Map<String, String> DATA = new HashMap<>();
    static int counter;
}

class FakeRepo {
    private final Map<String, String> data = new HashMap<>();

    void put(String key, String value) { data.put(key, value); }
    String get(String key) { return data.get(key); }
    int size() { return data.size(); }
}

class Fixture {
    static void reset() {
        throw new UnsupportedOperationException("TODO");
    }

    static FakeRepo freshRepo() {
        throw new UnsupportedOperationException("TODO");
    }

    static int runIsolated(List<Runnable> bodies) {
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
        check("reset clears the shared static table and counter", () -> {
            Registry.DATA.put("ACC-1", "polluted");
            Registry.counter = 42;
            Fixture.reset();
            eq(0, Registry.DATA.size());
            eq(0, Registry.counter);
        });
        check("freshRepo returns independent instances", () -> {
            FakeRepo a = Fixture.freshRepo();
            a.put("ACC-1", "1000");
            FakeRepo b = Fixture.freshRepo();
            eq(1, a.size());
            eq(0, b.size());
            eq(null, b.get("ACC-1"));
        });
        check("polluting bodies pass in any order and leave nothing behind", () -> {
            List<String> log = new ArrayList<>();
            Runnable p1 = () -> {
                eq(0, Registry.DATA.size());
                Registry.DATA.put("from-p1", "x");
                Registry.counter++;
                log.add("p1");
            };
            Runnable p2 = () -> {
                eq(0, Registry.DATA.size());
                Registry.DATA.put("from-p2", "y");
                Registry.counter++;
                log.add("p2");
            };
            eq(2, Fixture.runIsolated(List.of(p1, p2)));
            eq(2, Fixture.runIsolated(List.of(p2, p1)));
            eq(4, log.size());
            eq(0, Registry.DATA.size());
            eq(0, Registry.counter);
        });
        check("a failing body propagates and the finally still resets", () -> {
            Runnable bad = () -> {
                Registry.DATA.put("leftover", "z");
                throw new IllegalStateException("boom");
            };
            boolean propagated = false;
            try {
                Fixture.runIsolated(List.of(bad));
            } catch (IllegalStateException e) {
                propagated = "boom".equals(e.getMessage());
            }
            eq(true, propagated);
            eq(0, Registry.DATA.size());
        });
        check("runIsolated runs every body exactly once and counts successes", () -> {
            int[] calls = {0};
            Runnable counting = () -> calls[0]++;
            eq(3, Fixture.runIsolated(List.of(counting, counting, counting)));
            eq(3, calls[0]);
            eq(0, Fixture.runIsolated(List.of()));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Registry {
    static final Map<String, String> DATA = new HashMap<>();
    static int counter;
}

class FakeRepo {
    private final Map<String, String> data = new HashMap<>();

    void put(String key, String value) { data.put(key, value); }
    String get(String key) { return data.get(key); }
    int size() { return data.size(); }
}

class Fixture {
    static void reset() {
        Registry.DATA.clear();
        Registry.counter = 0;
    }

    static FakeRepo freshRepo() {
        return new FakeRepo();
    }

    static int runIsolated(List<Runnable> bodies) {
        int ran = 0;
        for (Runnable body : bodies) {
            try {
                reset();
                body.run();
                ran++;
            } finally {
                reset();
            }
        }
        return ran;
    }
}`,
      hints: [
        '{{reset}} chỉ gồm hai dòng: {{Registry.DATA.clear()}} và {{Registry.counter = 0}}.',
        '{{freshRepo}} chỉ đơn giản là {{return new FakeRepo()}} — điểm quan trọng là mỗi lần gọi một đối tượng mới, không giữ biến tĩnh nào.',
        '{{runIsolated}}: đặt {{reset()}} trước {{body.run()}} trong khối {{try}}, và {{reset()}} lần nữa trong {{finally}}; tăng biến đếm chỉ sau khi thân test chạy xong mà không ném lỗi.',
      ],
      explain: `Ba điểm của bài này đều là thói quen cách ly fixture trong đời thật:

- {{FakeRepo}} giữ dữ liệu trong **trường thực thể**, nên mỗi {{new FakeRepo()}} có một bảng riêng. Sai lầm kinh điển là khai báo bảng bằng biến tĩnh trong fake — khi đó mọi test chia sẻ chung một kho và thứ tự chạy quyết định kết quả.
- {{runIsolated}} dọn **trước** mỗi thân test (đảm bảo điểm xuất phát trống) và trong {{finally}} (đảm bảo điểm kết thúc trống kể cả khi thân test ném lỗi). Dọn chỉ ở cuối thân test sẽ bị bỏ qua đúng lúc test đỏ giữa chừng.
- Đếm chỉ tính thân test chạy thành công, và lỗi được truyền tiếp ra ngoài thay vì bị nuốt: cách ly nhằm làm test **xác định**, không phải làm test luôn xanh giả.

Trong JUnit thật, mẫu này tương ứng với việc tạo fixture mới trong {{@BeforeEach}}, dọn trạng thái tĩnh trong {{@AfterEach}}, và không bao giờ chia sẻ đối tượng fake có trạng thái giữa các test.`,
    },
  ],
  check: [
    {
      q: 'Một test xanh khi chạy riêng lẻ nhưng đỏ khi chạy trong cả suite. Điều gì đáng nghi ngờ nhất?',
      options: [
        'Logic nghiệp vụ của test sai ổn định',
        'Trạng thái dùng chung bị test khác làm bẩn, hoặc test phụ thuộc thứ tự chạy',
        'Máy chạy test quá nhanh',
        'Tên của test quá dài',
      ],
      answer: 1,
      explain: `Chạy riêng lẻ xanh là bằng chứng logic của bản thân test đúng; sự khác biệt duy nhất khi vào suite là các test chạy trước nó đã thay đổi trạng thái dùng chung (biến tĩnh, file, bộ nhớ chung) hoặc thứ tự chạy. Phép thử khẳng định là đảo thứ tự hai test nghi ngờ. (A) mâu thuẫn với việc chạy riêng lẻ xanh; (C) và (D) không liên quan cơ chế.`,
    },
    {
      q: 'Vì sao dọn trạng thái phải nằm trong khối {{finally}} thay vì dòng cuối thân test?',
      options: [
        'Vì finally chạy nhanh hơn',
        'Vì thân test có thể ném lỗi giữa chừng và bỏ qua dòng dọn ở cuối, để lại rác cho test sau',
        'Vì finally tự xóa mọi biến tĩnh',
        'Vì JUnit bắt buộc như vậy trong mọi trường hợp',
      ],
      answer: 1,
      explain: `{{finally}} được đảm bảo chạy kể cả khi exception bay ra ở giữa thân test, nên trạng thái dùng chung được đặt lại trống trong mọi đường đi. Dọn ở dòng cuối (B là đáp án đúng) bị bỏ qua đúng lúc test cần sạch nhất. Tốc độ (A) không phải lý do; finally không tự xóa biến tĩnh (C); và đây là nguyên tắc của người viết fixture, không phải ràng buộc của thư viện (D).`,
    },
    {
      q: 'Đội bật retry tối đa ba lần cho một test flaky và suite luôn xanh. Đánh giá nào đúng?',
      options: [
        'Đúng quy trình, không cần làm gì thêm',
        'Retry mù che cả lỗi thật tình cờ đỏ cùng lúc, làm mất ý nghĩa tín hiệu của suite',
        'Retry chỉ có tác dụng khi đặt ở production',
        'Flaky không bao giờ cần xử lý gốc rễ',
      ],
      answer: 1,
      explain: `Retry tự động biến một test đỏ-thật thành xanh-giả nếu lần chạy lại tình cờ đạt, và che mất dấu vết để truy nguyên nhân. Cách xử lý đúng là cách ly có ticket và hạn xử lý, vẫn chạy và báo cáo riêng tỉ lệ đỏ, rồi sửa gốc rễ ở fixture dùng chung. (A) và (D) buông luôn chất lượng suite; (C) sai vì retry là cấu hình của hệ thống test, không phải production.`,
    },
  ],
  related: ['testing-002', 'testing-009'],
  tags: ['flaky test', 'fixture isolation', 'shared state', 'test order', 'quarantine', 'deterministic'],
},
{
  id: 'lesson-testing-027',
  track: 'testing',
  order: 27,
  title: 'Test double cho cổng thanh toán: stub có điều kiện theo đầu vào, fake outbox và spy ghi số tiền',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt được stub có điều kiện (kết quả phụ thuộc tham số), fake có trạng thái và spy ghi lại lời gọi ngay trong một luồng thanh toán',
    'Tự viết được ConditionalPaymentGateway trả APPROVED/DECLINED/ném timeout theo hậu tố thẻ và đếm số lần gọi kèm số tiền',
    'Tự viết được FakeMailOutbox lưu thư trong bộ nhớ để test khẳng định bằng trạng thái cuối thay vì verify thứ tự gọi',
    'Chốt được hợp đồng ba nhánh của CheckoutService: duyệt, từ chối và timeout, gồm trạng thái đơn và việc có gửi thư hay không',
  ],
  body: `**Tóm tắt:** Cổng thanh toán (payment gateway — dịch vụ bên ngoài xử lý thẻ và trừ tiền) là nơi mà một stub **có điều kiện** phát huy tác dụng: kết quả trả về phụ thuộc vào tham số đầu vào, chẳng hạn thẻ kết thúc bằng {{0002}} thì bị từ chối, thẻ kết thúc bằng {{9999}} thì cổng không trả lời (timeout), còn lại đều được duyệt. Kết hợp với **fake outbox** — một hộp thư giả lưu thư trong bộ nhớ để test đọc lại trạng thái cuối — bạn kiểm thử được cả ba nhánh nghiệp vụ của luồng thanh toán mà không gọi cổng thật lần nào.

### Vì sao cổng thanh toán không bao giờ được gọi thật trong unit test
Một unit test (kiểm thử mức đơn vị) chỉ nên kiểm tra logic của **một** lớp. CheckoutService của bài này làm ba việc: gọi cổng thanh toán, lưu trạng thái đơn và xếp thư xác nhận vào outbox (**outbox** là nơi chứa tạm các thư chuẩn bị gửi, để việc ghi đơn và việc xếp thư đi cùng nhau thay vì phải gửi thư ngay lập tức). Nếu test gọi cổng thật, nó sẽ chậm (đợi mạng), chỉ chạy được khi có mạng và có tài khoản sandbox (môi trường thử của cổng), và quan trọng nhất: bạn **không điều khiển được** cổng trả lời thế nào. Muốn tái hiện nhánh "thẻ bị từ chối" hay "cổng im lặng quá lâu" tại thời điểm bạn cần thì gần như không thể.

Ba nhánh đó chính là thứ nghiệp vụ bắt buộc phải test:

| Nhánh | Cổng trả lời | Đơn phải thành | Thư xác nhận |
|---|---|---|---|
| Duyệt (approved) | Chấp nhận trừ tiền | {{CONFIRMED}} | Gửi đúng một thư |
| Từ chối (declined) | Không trừ được tiền | {{FAILED}} | Không gửi |
| Timeout | Không có phản hồi trong thời hạn chờ | {{PENDING}} | Không gửi, chờ đối soát |

Để lái cả ba nhánh trong test, ta cần một stub mà kết quả **thay đổi theo đầu vào** — đó là stub có điều kiện.

### Ba vai trò double trong cùng một luồng
Bài 013 đã phân biệt dummy, stub, spy, mock và fake theo mục đích. Bài này ghép ba loại vào một luồng cụ thể. Chú ý rằng một đối tượng viết tay có thể đóng **đồng thời** hai vai trò:

| Đối tượng | Vai trò chính | Vì sao |
|---|---|---|
| ConditionalPaymentGateway | Stub có điều kiện + spy | Trả kết quả theo hậu tố thẻ (stub), lại ghi {{attempts}}, {{lastCard}}, {{lastAmount}} để test kiểm tra sau (spy) |
| FakeMailOutbox | Fake (có trạng thái) | Lưu thư thật vào danh sách trong bộ nhớ; test đọc lại danh sách thay vì đặt kỳ vọng trước (mock) |
| Bản đồ trạng thái đơn trong service | Trạng thái để khẳng định | Test đọc {{statusOf(orderId)}} sau khi chạy — đây là khẳng định bằng trạng thái cuối (state verification) |

Ranh giới giữa các loại khá mờ khi viết tay, và đó là chuyện bình thường: điều quan trọng là **mỗi khẳng định trong test đang dựa vào bằng chứng nào** — trạng thái cuối, hay chuyện một lời gọi đã xảy ra với đúng tham số.

### Stub có điều kiện: kết quả phụ thuộc tham số
Stub thường gặp trả **một** giá trị cố định (cổng luôn duyệt). Stub có điều kiện trả giá trị khác nhau tùy tham số — trong Mockito nó tương ứng với {{thenAnswer}}, còn viết tay thì là một bảng quyết định theo hậu tố thẻ:

~~~java
class ConditionalPaymentGateway implements PaymentGateway {
    private int attempts;
    private String lastCard;
    private long lastAmount;

    @Override public PaymentResult charge(String cardNumber, long amountVnd) {
        attempts++;                       // ghi lại lời gọi (vai trò spy)
        lastCard = cardNumber;
        lastAmount = amountVnd;
        if (cardNumber.endsWith("9999")) {          // kịch bản: cổng im lặng
            throw new GatewayTimeoutException("gateway timeout");
        }
        if (cardNumber.endsWith("0002")) {          // kịch bản: thẻ bị từ chối
            return PaymentResult.DECLINED;
        }
        return PaymentResult.APPROVED;              // mặc định: duyệt
    }
}
~~~

Quy tắc hậu tố là **quy ước riêng của bài tập**, cố ý đơn giản và đọc được như một bảng kịch bản. Ngoài đời, các cổng cũng có quy ước thẻ thử trong môi trường sandbox: ví dụ Stripe công bố thẻ {{4242 4242 4242 4242}} luôn duyệt và {{4000 0000 0000 0002}} luôn bị từ chối. Nguyên tắc chuyển sang Mockito:

~~~java
when(gateway.charge(anyString(), anyLong()))
    .thenAnswer(invocation -> {
        String card = invocation.getArgument(0);
        return card.endsWith("0002") ? PaymentResult.DECLINED : PaymentResult.APPROVED;
    });
~~~

Hàm trả lời nhận đúng tham số của lời gọi hiện tại nên quyết định được theo thẻ và số tiền. Một stub viết tay còn có lợi thế: dùng lại nguyên vẹn qua nhiều test, không phải khai báo lại kỳ vọng ở từng test, và bảng kịch bản nằm ở một chỗ để cả team đọc.

### Fake outbox: kiểm tra tác dụng phụ bằng trạng thái
Gửi thư là **tác dụng phụ** (side effect — việc làm thay đổi thế giới bên ngoài logic tính toán) mà bạn không quan sát được qua giá trị trả về của {{checkout}}. FakeMailOutbox cài đặt cùng giao diện {{MailOutbox}} nhưng lưu mọi thư vào một danh sách trong bộ nhớ:

~~~java
class FakeMailOutbox implements MailOutbox {
    private final List<String> messages = new ArrayList<>();

    @Override public void enqueue(String to, String subject) {
        messages.add(to + "|" + subject);   // lưu thật, đọc lại được
    }
}
~~~

Sau khi chạy luồng, test khẳng định bằng cách **đọc danh sách**: đúng một thư, đúng người nhận, đúng tiêu đề; hoặc danh sách rỗng ở nhánh từ chối. Cách này bền hơn hẳn việc verify thứ tự gọi, vì nó không quan tâm service enqueue ở bước nào hay dùng bao nhiêu lần gọi nội bộ — chỉ quan tâm kết quả cuối đúng hợp đồng nghiệp vụ. Đây cũng là lý do fake hợp với outbox, repository và cache: những nơi có trạng thái đọc-được-sau-khi-ghi.

Một bẫy kinh điển: khai báo danh sách bằng biến tĩnh ({{static}}) trong fake. Khi đó mọi test chia sẻ một hộp thư và kết quả phụ thuộc thứ tự chạy. Danh sách phải là trường thực thể, mỗi test một {{new FakeMailOutbox()}} riêng.

### Hợp đồng ba nhánh và ý nghĩa của từng khẳng định
CheckoutService nhận hai collaborator qua constructor là cổng thanh toán và outbox, đồng thời tự giữ một bản đồ trạng thái đơn hàng trong bộ nhớ. Hợp đồng chốt như sau: gọi cổng **đúng một lần** với đúng thẻ và số tiền; duyệt thì đơn {{CONFIRMED}} kèm một thư; từ chối thì đơn {{FAILED}} và không có thư; timeout thì đơn {{PENDING}}, không có thư, và **không ném lỗi ra ngoài** — lỗi chỉ được bắt riêng theo kiểu {{GatewayTimeoutException}}, không bắt mọi {{RuntimeException}}.

Timeout cần suy nghĩ một câu sâu hơn: cổng im lặng **không có nghĩa là tiền chưa bị trừ** — có thể cổng đã trừ xong nhưng phản hồi lạc trên đường về. Vì vậy {{PENDING}} không phải là trạng thái cuối cho người dùng, mà là "chưa biết, cần đối soát sau" (đối soát là khâu so khớp lại các giao dịch với cổng). Bài tập này chỉ chốt phần kiểm thử được trong một đơn vị; ở hệ thật, nhánh này đi cùng mã giao dịch và cơ chế tra cứu lại phía cổng.

Mỗi khẳng định trong test vì thế thuộc một trong hai họ: trạng thái cuối (đơn {{CONFIRMED}}, outbox có đúng một thư "...|Payment successful: ORD-1") và tương tác đáng giá tiền thật (cổng bị gọi đúng một lần với đúng số tiền). Verify số tiền là hợp đồng nghiệp vụ vì đó là tiền thật của khách; verify thứ tự các lệnh nội bộ thì không.

### Ví dụ đời thực: stub luôn duyệt che mất nhánh từ chối
Một tình huống hay gặp: team stub cổng thanh toán luôn trả duyệt để test "chạy cho nhanh", rồi không test nào lái được nhánh từ chối. Khi cổng thật bắt đầu từ chối thật (thẻ hết hạn, số dư không đủ) với tần suất vài phần trăm trên hàng trăm nghìn giao dịch mỗi ngày, service vẫn ghi đơn {{CONFIRMED}} và gửi thư "thanh toán thành công" cho khách bị từ chối. Triệu chứng xuất hiện ở tổng đài trước khi xuất hiện trong log: số đơn "thành công" cao bất thường so với số tiền thực thu, khách khiếu nại đã nhận thư xác nhận nhưng tài khoản không bị trừ. Cách xử lý đúng là bổ sung stub có điều kiện theo thẻ để cả ba nhánh đều có test chạy mỗi lần commit — sai lệch như trên sẽ đỏ ngay ở CI thay vì đỏ ở tổng đài.

### Bẫy hay gặp
- **Stub trả {{null}} mặc định**: một mock Mockito chưa được stub thì trả {{null}} cho kiểu đối tượng như enum, khiến code rẽ sang nhánh sai hoặc ném {{NullPointerException}} khó lần. Stub có điều kiện viết tay hoặc {{thenAnswer}} khai báo rõ mọi nhánh tránh được chuyện này.
- **Bắt ngoại lệ quá rộng**: {{catch (Exception e)}} nuốt cả lỗi lập trình trong service lẫn timeout của cổng, khiến đơn treo ở {{PENDING}} mà không ai biết. Bắt đúng {{GatewayTimeoutException}}.
- **Verify bằng {{any()}} quá lỏng**: khẳng định "cổng đã được gọi" mà không kiểm số tiền sẽ xanh ngay cả khi service trừ sai số tiền của đơn khác.
- **Gửi thư trước khi charge**: nếu enqueue thư xác nhận trước khi biết kết quả cổng, nhánh từ chối vẫn có thư. Thứ tự trong hợp đồng là: charge trước, chỉ enqueue sau duyệt.
- **Fake dùng biến tĩnh**: xem mục fake outbox ở trên — đây là nguồn flaky theo thứ tự chạy rất khó truy.

### Liên hệ phỏng vấn
Câu hỏi hay gặp là "Bạn test luồng thanh toán thế nào khi không gọi được cổng thật, và khi nào bạn dùng stub, khi nào dùng fake?". Mẫu trả lời của một senior nghe như sau: "Tôi không bao giờ gọi cổng thật trong unit test vì không kiểm soát được nhánh từ chối hay timeout và mỗi lần gọi đều là một chi phí. Tôi viết một stub có điều kiện theo tham số, trong Mockito là thenAnswer, để thẻ thử này luôn duyệt, thẻ kia luôn từ chối và thẻ nọ thì ném timeout, nên cả ba nhánh nghiệp vụ đều có test. Phần ghi thư và lưu đơn tôi thay bằng fake trong bộ nhớ, rồi khẳng định trên trạng thái cuối: đơn đã xác nhận chưa, outbox có đúng một thư không. Tôi chỉ verify tương tác ở đúng hợp đồng tiền thật, ví dụ cổng được gọi một lần với đúng số tiền, chứ không verify thứ tự các bước nội bộ vì điều đó khóa chặt test vào cách cài đặt. Timeout tôi đánh dấu đơn là chờ đối soát thay vì kết luận thất bại, vì im lặng phía cổng không đồng nghĩa tiền chưa bị trừ."

> Senior tip: Giá trị thật của stub có điều kiện nằm ở **bảng kịch bản dùng chung**. Khi có thêm một mã từ chối mới từ cổng (ví dụ thẻ hết hạn có mã riêng), chỉ cần thêm một dòng vào bảng hậu tố và một test cho nhánh đó; nếu mỗi test tự khai báo mock riêng, bảng kịch bản sẽ phân tán và rất dễ sót nhánh. Kiểm tra lại trong bài tập: khẳng định {{attempts}} và {{lastAmount}} của spy là thứ bắt được lỗi "charge hai lần" và "charge sai số tiền" — hai lỗi thanh toán đắt nhất — trong khi vẫn để phần lớn khẳng định dựa trên trạng thái cuối để refactor thoải mái.
`,
  exercises: [
    {
      title: 'ConditionalPaymentGateway, FakeMailOutbox và CheckoutService ba nhánh',
      prompt: 'Hãy hoàn thiện ba class còn trống để CheckoutService lái được cả ba nhánh thanh toán bằng test double viết tay:\n\n- {{ConditionalPaymentGateway.charge(cardNumber, amountVnd)}}: ghi lại lời gọi ({{attempts}} tăng một, lưu thẻ và số tiền gần nhất), rồi quyết định theo hậu tố thẻ — kết thúc bằng {{9999}} thì ném {{GatewayTimeoutException}}, kết thúc bằng {{0002}} thì trả {{PaymentResult.DECLINED}}, còn lại trả {{PaymentResult.APPROVED}}.\n- {{FakeMailOutbox.enqueue(to, subject)}}: lưu thư vào danh sách dưới dạng {{to + "|" + subject}}; {{messages()}} trả danh sách đã lưu, {{count()}} trả số thư.\n- {{CheckoutService.checkout(orderId, email, cardNumber, amountVnd)}}: gọi cổng đúng một lần; nếu duyệt thì lưu đơn {{CONFIRMED}} và xếp một thư có tiêu đề {{Payment successful: <orderId>}}; nếu từ chối thì lưu {{FAILED}} và không xếp thư; nếu cổng ném {{GatewayTimeoutException}} thì bắt riêng lỗi này, lưu {{PENDING}}, không xếp thư và không ném tiếp. Trả về đúng chuỗi trạng thái đã lưu.',
      starter: 'import java.util.*;\n\nenum PaymentResult { APPROVED, DECLINED }\n\nclass GatewayTimeoutException extends RuntimeException {\n    GatewayTimeoutException(String message) { super(message); }\n}\n\ninterface PaymentGateway {\n    PaymentResult charge(String cardNumber, long amountVnd);\n}\n\nclass ConditionalPaymentGateway implements PaymentGateway {\n    private int attempts;\n    private String lastCard;\n    private long lastAmount;\n\n    @Override public PaymentResult charge(String cardNumber, long amountVnd) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    int attempts() { return attempts; }\n    String lastCard() { return lastCard; }\n    long lastAmount() { return lastAmount; }\n}\n\ninterface MailOutbox {\n    void enqueue(String to, String subject);\n}\n\nclass FakeMailOutbox implements MailOutbox {\n    private final List<String> messages = new ArrayList<>();\n\n    @Override public void enqueue(String to, String subject) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    List<String> messages() { return messages; }\n    int count() { return messages.size(); }\n}\n\nclass CheckoutService {\n    private final PaymentGateway gateway;\n    private final MailOutbox outbox;\n    private final Map<String, String> orders = new HashMap<>();\n\n    CheckoutService(PaymentGateway gateway, MailOutbox outbox) {\n        this.gateway = gateway;\n        this.outbox = outbox;\n    }\n\n    String checkout(String orderId, String email, String cardNumber, long amountVnd) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    String statusOf(String orderId) { return orders.get(orderId); }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println("PASS " + name); }\n        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }\n    }\n    static void eq(Object expected, Object actual) {\n        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);\n    }\n    public static void main(String[] args) {\n        check("approved charges once, confirms and enqueues exactly one mail", () -> {\n            ConditionalPaymentGateway gw = new ConditionalPaymentGateway();\n            FakeMailOutbox outbox = new FakeMailOutbox();\n            CheckoutService svc = new CheckoutService(gw, outbox);\n            eq("CONFIRMED", svc.checkout("ORD-1", "lan@example.com", "4242424242420000", 500_000));\n            eq("CONFIRMED", svc.statusOf("ORD-1"));\n            eq(1, gw.attempts());\n            eq("4242424242420000", gw.lastCard());\n            eq(500_000L, gw.lastAmount());\n            eq(1, outbox.count());\n            eq("lan@example.com|Payment successful: ORD-1", outbox.messages().get(0));\n        });\n        check("declined marks FAILED and sends no mail", () -> {\n            ConditionalPaymentGateway gw = new ConditionalPaymentGateway();\n            FakeMailOutbox outbox = new FakeMailOutbox();\n            CheckoutService svc = new CheckoutService(gw, outbox);\n            eq("FAILED", svc.checkout("ORD-2", "lan@example.com", "4000000000000002", 120_000));\n            eq("FAILED", svc.statusOf("ORD-2"));\n            eq(1, gw.attempts());\n            eq(0, outbox.count());\n        });\n        check("gateway timeout marks PENDING, sends no mail and does not propagate", () -> {\n            ConditionalPaymentGateway gw = new ConditionalPaymentGateway();\n            FakeMailOutbox outbox = new FakeMailOutbox();\n            CheckoutService svc = new CheckoutService(gw, outbox);\n            eq("PENDING", svc.checkout("ORD-3", "lan@example.com", "4111111111119999", 99_000));\n            eq("PENDING", svc.statusOf("ORD-3"));\n            eq(1, gw.attempts());\n            eq(0, outbox.count());\n        });\n        check("conditional stub decides by card suffix and defaults to approved", () -> {\n            ConditionalPaymentGateway gw = new ConditionalPaymentGateway();\n            eq(PaymentResult.APPROVED, gw.charge("4242424242424242", 1_000));\n            eq(PaymentResult.DECLINED, gw.charge("4000000000000002", 1_000));\n            boolean timedOut = false;\n            try { gw.charge("4111111111119999", 1_000); }\n            catch (GatewayTimeoutException e) { timedOut = true; }\n            eq(true, timedOut);\n            eq(3, gw.attempts());\n        });\n        check("two orders stay independent and the outbox holds only the approved mail", () -> {\n            ConditionalPaymentGateway gw = new ConditionalPaymentGateway();\n            FakeMailOutbox outbox = new FakeMailOutbox();\n            CheckoutService svc = new CheckoutService(gw, outbox);\n            eq("CONFIRMED", svc.checkout("ORD-4", "a@example.com", "4242424242420000", 10_000));\n            eq("FAILED", svc.checkout("ORD-5", "b@example.com", "4000000000000002", 20_000));\n            eq("CONFIRMED", svc.statusOf("ORD-4"));\n            eq("FAILED", svc.statusOf("ORD-5"));\n            eq(2, gw.attempts());\n            eq(20_000L, gw.lastAmount());\n            eq(1, outbox.count());\n            eq("a@example.com|Payment successful: ORD-4", outbox.messages().get(0));\n        });\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.*;\n\nenum PaymentResult { APPROVED, DECLINED }\n\nclass GatewayTimeoutException extends RuntimeException {\n    GatewayTimeoutException(String message) { super(message); }\n}\n\ninterface PaymentGateway {\n    PaymentResult charge(String cardNumber, long amountVnd);\n}\n\nclass ConditionalPaymentGateway implements PaymentGateway {\n    private int attempts;\n    private String lastCard;\n    private long lastAmount;\n\n    @Override public PaymentResult charge(String cardNumber, long amountVnd) {\n        attempts++;\n        lastCard = cardNumber;\n        lastAmount = amountVnd;\n        if (cardNumber.endsWith("9999")) {\n            throw new GatewayTimeoutException("gateway timeout");\n        }\n        if (cardNumber.endsWith("0002")) {\n            return PaymentResult.DECLINED;\n        }\n        return PaymentResult.APPROVED;\n    }\n\n    int attempts() { return attempts; }\n    String lastCard() { return lastCard; }\n    long lastAmount() { return lastAmount; }\n}\n\ninterface MailOutbox {\n    void enqueue(String to, String subject);\n}\n\nclass FakeMailOutbox implements MailOutbox {\n    private final List<String> messages = new ArrayList<>();\n\n    @Override public void enqueue(String to, String subject) {\n        messages.add(to + "|" + subject);\n    }\n\n    List<String> messages() { return messages; }\n    int count() { return messages.size(); }\n}\n\nclass CheckoutService {\n    private final PaymentGateway gateway;\n    private final MailOutbox outbox;\n    private final Map<String, String> orders = new HashMap<>();\n\n    CheckoutService(PaymentGateway gateway, MailOutbox outbox) {\n        this.gateway = gateway;\n        this.outbox = outbox;\n    }\n\n    String checkout(String orderId, String email, String cardNumber, long amountVnd) {\n        PaymentResult result;\n        try {\n            result = gateway.charge(cardNumber, amountVnd);\n        } catch (GatewayTimeoutException e) {\n            orders.put(orderId, "PENDING");\n            return "PENDING";\n        }\n        if (result == PaymentResult.APPROVED) {\n            orders.put(orderId, "CONFIRMED");\n            outbox.enqueue(email, "Payment successful: " + orderId);\n            return "CONFIRMED";\n        }\n        orders.put(orderId, "FAILED");\n        return "FAILED";\n    }\n\n    String statusOf(String orderId) { return orders.get(orderId); }\n}',
      hints: [
        '{{ConditionalPaymentGateway.charge}} đếm và lưu số tiền **trước** khi quyết định theo hậu tố: {{9999}} ném timeout, {{0002}} trả DECLINED, còn lại APPROVED.',
        '{{FakeMailOutbox.enqueue}} chỉ gồm một dòng thêm vào danh sách với dấu phân cách: {{messages.add(to + "|" + subject)}}.',
        '{{CheckoutService.checkout}} bọc lời gọi cổng trong {{try/catch}} bắt riêng {{GatewayTimeoutException}} để ghi PENDING; duyệt thì ghi CONFIRMED rồi mới enqueue thư; từ chối thì ghi FAILED và không enqueue.',
      ],
      explain: 'Bài tập này chốt ba thói quen của test thanh toán bằng test double viết tay:\n\n- **Stub có điều kiện theo tham số**: một bảng quyết định theo hậu tố thẻ lái được cả ba nhánh duyệt / từ chối / timeout trong mọi test, thay vì mỗi test tự khai báo một mock luôn duyệt và vô tình không bao giờ chạm tới nhánh từ chối.\n- **Fake có trạng thái để khẳng định bằng trạng thái cuối**: FakeMailOutbox lưu thư thật vào danh sách nên test đọc "có đúng một thư không, nội dung gì" thay vì verify số lần gọi enqueue. Cách khẳng định này sống sót qua refactor bên trong service.\n- **Spy chỉ dùng cho hợp đồng tiền thật**: {{attempts}}, {{lastCard}} và {{lastAmount}} bắt đúng hai lỗi đắt nhất — gọi cổng hai lần và gọi với sai số tiền — trong khi timeout được bắt riêng theo kiểu và chuyển thành trạng thái {{PENDING}} chờ đối soát, không kết luận vội là thất bại.\n\nTrong Mockito thật, mẫu này tương ứng với {{thenAnswer}} cho cổng thanh toán, một fake outbox viết tay trong test, và verify có chọn lọc chỉ trên số tiền và số lần gọi cổng ở biên hệ thống.',
    },
  ],
  check: [
    {
      q: 'Vì sao stub cổng thanh toán nên trả kết quả theo tham số (thẻ) thay vì luôn trả APPROVED?',
      options: [
        'Vì stub luôn duyệt chạy nhanh hơn khi test',
        'Vì một stub luôn duyệt không bao giờ lái được nhánh từ chối và timeout, khiến hai nhánh nghiệp vụ bắt buộc không có test nào bao phủ',
        'Vì Mockito bắt buộc dùng thenAnswer cho mọi stub',
        'Vì cổng thật ngoài đời cũng quyết định theo hậu tố thẻ 0002 và 9999',
      ],
      answer: 1,
      explain: `Stub có điều kiện cho phép một đối tượng dùng lại lái cả ba nhánh duyệt, từ chối và timeout theo đầu vào, nên mọi nhánh đều có test chạy thường xuyên. (A) sai vì tốc độ khác biệt không đáng kể và không phải lý do chọn thiết kế. (C) sai vì thenAnswer chỉ là một lựa chọn của Mockito. (D) sai vì hậu tố 0002/9999 là quy ước riêng của bài tập để đọc thành bảng kịch bản; sandbox thật của các cổng dùng số thẻ thử nguyên si khác nhau.`,
    },
    {
      q: 'Test khẳng định outbox chứa đúng một thư sau khi thanh toán duyệt. Cách khẳng định này thuộc loại nào?',
      options: [
        'Khẳng định bằng trạng thái cuối, vì fake lưu thư thật và test đọc lại danh sách',
        'Khẳng định bằng tương tác, vì test đã verify thứ tự gọi enqueue',
        'Khẳng định bằng bao phủ lệnh, vì thư đã được ghi',
        'Không phải khẳng định, vì outbox là đối tượng giả',
      ],
      answer: 0,
      explain: `FakeMailOutbox lưu dữ liệu thật trong bộ nhớ, nên đọc lại danh sách thư là kiểm tra trạng thái cuối của hệ thống sau khi chạy — bền với refactor và không khóa vào cách service gọi enqueue. (B) sai vì test không hề đặt kỳ vọng thứ tự gọi trước như mock. (C) lẫn với code coverage, một thước đo khác hẳn. (D) sai vì fake vẫn là bằng chứng hợp lệ, miễn nó giữ đúng ngữ nghĩa quan trọng như "thư đã xếp thì đọc lại được".`,
    },
    {
      q: 'Cổng thanh toán timeout (không phản hồi). Hợp đồng đúng trong bài này là gì?',
      options: [
        'Ném lỗi timeout ra ngoài để tầng trên tự xử lý',
        'Ghi đơn FAILED và gửi thư báo thất bại ngay',
        'Ghi đơn PENDING, không gửi thư và không kết luận thất bại, vì tiền có thể đã bị trừ mà phản hồi lạc',
        'Thử gọi lại cổng ngay trong cùng request cho tới khi có phản hồi',
      ],
      answer: 2,
      explain: `Timeout nghĩa là "chưa biết kết quả": cổng có thể đã trừ tiền rồi mà phản hồi không về tới nơi, nên kết luận FAILED và báo khách thất bại sẽ sai trong chính trường hợp đó. Ghi PENDING và chờ đối soát là an toàn. (A) đẩy việc quyết định lên tầng trên mà không lưu lại trạng thái chờ, dễ mất dấu đơn. (D) biến một lần gọi thành nhiều lần trừ tiền tiềm ẩn khi chưa có cơ chế chống trùng ở cổng.`,
    },
  ],
  related: ['testing-003', 'testing-044', 'testing-057'],
  tags: ['test double', 'conditional stub', 'thenAnswer', 'fake outbox', 'payment gateway', 'spy', 'state verification'],
},
{
  id: 'lesson-testing-028',
  track: 'testing',
  order: 28,
  title: 'Ca đêm qua nửa đêm với Clock: trạng thái ca, phút còn lại và biên 06:00 bằng khoảng nửa mở',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao ca 22:00–06:00 phải được so sánh bằng Instant chứ không bằng ngày lịch, và dựng timeline ca qua nửa đêm',
    'Dùng Clock.fixed đóng băng "bây giờ" ở 21:59, 23:30, 02:00 hôm sau, 05:59 và đúng 06:00 để test ba trạng thái của ca',
    'Tính phút đêm bằng giao của khoảng cần tính với hai cửa sổ đêm mỗi ngày, thay vì đếm từng phút',
    'Nhận diện các bẫy lệch múi giờ, bẫy toMinutes cắt giây và bẫy tính trùng phút biên 06:00 cho hai ca',
  ],
  body: `**Tóm tắt:** Ca đêm 22:00 hôm nay đến 06:00 ngày mai là bài toán thời gian hay sai nhất trong quản lý ca: phút 02:00 thuộc ngày lịch **hôm sau** nhưng vẫn nằm trong một ca đã bắt đầu từ hôm trước. Cách làm đúng là so sánh mọi mốc bằng {{Instant}} (mốc thời gian tuyệt đối, không phụ thuộc múi giờ) theo khoảng nửa mở {{[start, end)}} — đúng 06:00 là hết ca — rồi dùng {{Clock.fixed}} đóng băng "bây giờ" ở từng mốc biên để test cả ba trạng thái SCHEDULED, WORKING và COMPLETED trong vài mili giây.

### Ca đêm qua nửa đêm: ngày lịch gây bẫy
Hãy vẽ trục thời gian của một ca bắt đầu lúc 22:00 ngày 01/03 và kết thúc lúc 06:00 ngày 02/03, giờ tại Việt Nam:

~~~text
01/03  21:59   22:00                    02:00        05:59  06:00
        |--------|==============================|----------|------|
       SCHED.        cùng một ca WORKING        còn 1 phút  COMPLETED
              ca bắt đầu ở đây          nửa đêm 01->02/03 không đổi ca
~~~

Đoạn code ngây thơ hay gặp là so **ngày lịch**: "hôm nay có phải ngày bắt đầu ca không". Đến 02:00 ngày 02/03, ngày lịch đã đổi sang 02/03 trong khi ca vẫn đang diễn ra, nên điều kiện sai và hệ thống báo ca chưa bắt đầu (hoặc đã kết thúc). Ngày lịch là một khái niệm gắn với múi giờ và chỉ đúng cho bài toán "hôm nay là ngày nào"; còn quyết định một thời điểm có nằm trong ca hay không phải là phép so sánh hai {{Instant}}:

~~~java
Instant now = Instant.now(clock);        // mốc tuyệt đối, đọc từ Clock đã tiêm
if (now.isBefore(shiftStart)) return "SCHEDULED";
if (now.isBefore(shiftEnd))    return "WORKING";
return "COMPLETED";
~~~

### Khoảng nửa mở [start, end): vì sao đúng 06:00 là hết ca
Một **khoảng nửa mở** là khoảng tính cả điểm đầu, không tính điểm cuối: {{[start, end)}} chứa mọi mốc t thỏa {{start <= t < end}}. Áp vào ca đêm: đúng 22:00 là vào ca, đúng 06:00 là **đã hết ca** — mốc 05:59 còn 1 phút, mốc 06:00:00 trở đi là COMPLETED.

Quy ước này không phải sở thích cá nhân mà là cách duy nhất để các ca liên tiếp ghép nhau khít khít:

~~~text
Ca đêm   [22:00, 06:00)   Ca sáng [06:00, 14:00)   Ca chiều [14:00, 22:00)
Phút 06:00 thuộc đúng một ca duy nhất — không ca nào bị tính trùng, không phút nào bị bỏ sót.
~~~

Nếu một nơi dùng {{isBefore(end)}} và nơi khác dùng {{!isAfter(end)}} cho cùng một ca, phút 06:00 bị tính lương đêm cho cả ca đêm lẫn ca sáng. Mỗi ca bị trùng một phút mỗi đêm; với vài trăm ca mỗi đêm nhân 30 đêm của một tháng, sai số tích lũy lên tới hàng nghìn phút lương mỗi tháng và gần như không truy được từ bảng lương cuối kỳ. Chốt quy ước nửa mở ở một chỗ trung tâm và test đúng mốc biên là cách tránh hẳn lớp lỗi này.

### Instant, ZoneId và Clock trong bài toán ca
Ba khái niệm cần tách bạch. **Instant** là một điểm trên trục thời gian toàn cầu, không có múi giờ: {{2026-03-02T06:00:00+07:00}} và {{2026-03-01T23:00:00Z}} là cùng một Instant. **ZoneId** là quy tắc múi giờ, ở đây cố định là {{Asia/Ho_Chi_Minh}} — Việt Nam hiện không áp dụng giờ tiết kiệm ánh sáng ban ngày (DST), nên mỗi ngày đều có đúng 24 giờ và ca đêm luôn đủ 480 phút. **LocalDateTime** là giờ tường không múi giờ, chỉ dùng để dựng dữ liệu test rồi gắn múi giờ bằng {{atZone(ZONE)}}.

Production đọc "bây giờ" qua {{Instant.now(clock)}} với Clock được tiêm vào service, thay vì gọi {{Instant.now()}} trực tiếp. Test dựng Clock cố định tại từng mốc cần kiểm tra:

~~~java
static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
static Instant t(String local) {
    return LocalDateTime.parse(local).atZone(ZONE).toInstant();
}
NightShiftService at2359 = new NightShiftService(Clock.fixed(t("2026-03-01T23:59:00"), ZONE));
~~~

Nhờ vậy cả năm mốc biên — 21:59, 23:30, 02:00 hôm sau, 05:59 và đúng 06:00 — đều test được tức thì, không cần ngủ, không phụ thuộc máy chạy test đang là mấy giờ.

### Ba trạng thái ca và hai con số phút
Service trong bài có bốn hàm — ba hàm đầu ở bảng dưới cộng {{nightMinutes}} xét ở mục sau — và mỗi hàm cần một quy ước chốt rõ cả trường hợp biên:

| Hàm | Trước ca | Đang trong ca | Sau ca (kể cả đúng 06:00) |
|---|---|---|---|
| {{status}} | SCHEDULED | WORKING | COMPLETED |
| {{minutesUntilStart}} | Số phút tới 22:00 | 0 | 0 |
| {{minutesRemaining}} | Toàn bộ ca, 480 phút | Số phút tới 06:00 | 0 |

Cả hai hàm phút đều **kẹp dưới tại 0** (kết quả âm vô nghĩa về nghiệp vụ), và đều dựa trên {{Duration.between(a, b).toMinutes()}}. Chi tiết cần biết của {{toMinutes()}}: nó cắt bỏ phần giây lẻ, nên ở 05:59:30 còn lại 30 giây nhưng trả về 0 phút trong khi trạng thái vẫn WORKING. Bài tập này chốt mốc theo đúng phút; hệ thật tính lương theo giây thì phải chuyển sang {{getSeconds()}} hoặc chốt quy ước làm tròn ngay từ đầu — điều cần tránh là mỗi nơi trong code làm tròn một kiểu.

### Tính phút đêm bằng giao khoảng, không đếm từng phút
Phụ cấp đêm thường tính cho giờ thuộc cửa sổ 22:00–06:00. Mỗi ngày lịch có hai cửa sổ đêm: buổi sáng sớm {{[00:00, 06:00)}} và buổi tối {{[22:00, 24:00)}}. Số phút đêm trong một khoảng tùy ý {{[from, to)}} là tổng giao của nó với từng cửa sổ, mà giao của hai khoảng tính bằng một công thức duy nhất: bắt đầu lấy giá trị lớn hơn trong hai điểm đầu, kết thúc lấy giá trị nhỏ hơn trong hai điểm cuối, dương mới cộng, không dương thì bằng 0.

~~~java
static long overlapMinutes(Instant from, Instant to, Instant wStart, Instant wEnd) {
    Instant s = from.isAfter(wStart) ? from : wStart;   // max cua hai diem bat dau
    Instant e = to.isBefore(wEnd) ? to : wEnd;          // min cua hai diem ket thuc
    if (!e.isAfter(s)) return 0;
    return Duration.between(s, e).toMinutes();
}
~~~

Ví dụ khoảng 20:00 ngày 01/03 đến 02:00 ngày 02/03: giao với cửa sổ tối 01/03 cho 120 phút (22:00–24:00), giao với cửa sổ sớm 02/03 cho 120 phút (00:00–02:00), tổng đúng 240 phút. Vòng lặp theo ngày chỉ cần quét từ ngày của {{from}} trừ một ngày đến ngày của {{to}} cộng một ngày là bao trọn do cửa sổ kề biên. Cách tính này có độ phức tạp tỉ lệ số ngày, không phụ thuộc khoảng dài bao nhiêu phút, và đúng cả khi đầu vào lệch giây lẻ.

Cách đếm từng phút một cũng cho kết quả đúng trên dữ liệu cách đều phút, nhưng nó chậm hơn theo đúng nghĩa đen của khoảng, và âm thầm sai khi mốc đầu vào không thẳng hàng theo phút: điểm bắt đầu ở giây 30 sẽ đếm lệch một phút. Trong code tính lương, giao khoảng là cách viết vừa rõ chủ đích ("phần nào của khoảng này nằm trong đêm") vừa an toàn trước dữ liệu xấu.

### Bẫy production hay gặp
- **So ngày lịch thay vì Instant**: giải thích ở mục đầu — ca qua nửa đêm bị báo sai trạng thái ngay khi bước sang ngày mới, thường vào đúng lúc ít người trực nhất.
- **Đọc giờ tường không múi giờ**: server đặt múi giờ UTC trong khi nhân viên ở Việt Nam; 02:00 giờ Việt Nam là 19:00 UTC của ngày trước. Dùng {{LocalDateTime.now()}} không gắn ZoneId sẽ lệch cả ca đi 7 tiếng. Mọi mốc nghiệp vụ phải đi qua một ZoneId cố định của địa bàn vận hành.
- **Clock theo máy ở test**: test dùng {{Clock.systemDefaultZone()}} sẽ xanh trên máy dev múi giờ này và đỏ trên CI múi giờ khác. Test phải dùng {{Clock.fixed}} với ZoneId chốt cứng.
- **Hai quy ước biên khác nhau**: một nơi dùng nửa mở, nơi khác tính cả điểm cuối, làm phút 06:00 dính vào hai ca. Quy ước phải nằm ở một helper dùng chung.
- **{{toMinutes()}} cắt giây lẻ**: phút còn lại bằng 0 mà trạng thái vẫn WORKING sẽ gây tranh cãi với nhân viên nếu xuất hiện trên giao diện; hoặc chấp nhận độ phân giải phút của nghiệp vụ, hoặc tính theo giây xuyên suốt.

### Liên hệ phỏng vấn
Câu hỏi hay gặp là "Bạn kiểm thử logic ca đêm bắt qua nửa đêm thế nào, và vì sao không chờ tới ca thật để test?". Mẫu trả lời của một senior nghe như sau: "Tôi biến thời gian thành một dependency được tiêm vào service thay vì đọc đồng hồ hệ thống trực tiếp, rồi test bằng Clock cố định. Nhờ đó tôi đóng băng bây giờ vào đúng các mốc biên: một phút trước giờ vào ca, giữa ca trước nửa đêm, hai giờ sáng hôm sau vẫn trong cùng một ca, một phút trước khi tan ca và đúng mốc tan ca. Bài toán được so sánh bằng Instant theo khoảng nửa mở nên hai ca liên tiếp ghép nhau không trùng và không sót phút nào. Với tiền phụ cấp, tôi tính giao của khoảng làm việc với hai cửa sổ đêm mỗi ngày thay vì đếm từng phút, để cả với dữ liệu lệch giây lẻ thì số phút vẫn đúng. Cách này test chạy trong mili giây và cho kết quả giống hệt trên mọi máy, kể cả khi CI ở múi giờ khác."

> Senior tip: Khi hệ thống có nhiều loại ca và nhiều địa bàn, hãy chốt **một** helper nhận (start, end, zone) và trả về trạng thái cùng các khoảng giao, rồi mọi màn hình và báo cáo lương đều gọi nó. Lỗi biên 06:00 chỉ có thể sống sót khi mỗi nơi tự viết một cách so sánh riêng. Trong bài tập, hãy thử đổi Clock về đúng 06:00:00 và 05:59:59 để thấy quy ước nửa mở bảo vệ cả trạng thái lẫn số phút — đó chính là test mà người viết code ca đêm nên viết đầu tiên.
`,
  exercises: [
    {
      title: 'NightShiftService: trạng thái ca qua nửa đêm và phút đêm bằng giao khoảng',
      prompt: 'Hãy hoàn thiện {{NightShiftService}} nhận một {{Clock}} đã tiêm sẵn (trường {{clock}} và hằng {{ZONE}} giờ Việt Nam đã cho). Ca đêm mẫu chạy từ 22:00 ngày 01/03/2026 đến 06:00 ngày 02/03/2026, tức 480 phút, theo khoảng nửa mở {{[shiftStart, shiftEnd)}}:\n\n- {{status(shiftStart, shiftEnd)}}: trả {{SCHEDULED}} nếu bây giờ (theo Clock) trước giờ vào ca, {{WORKING}} nếu đang trong ca, {{COMPLETED}} nếu từ mốc tan ca trở đi — đúng 06:00 đã là COMPLETED.\n- {{minutesUntilStart(shiftStart, shiftEnd)}}: số phút tới giờ vào ca, bằng 0 từ lúc vào ca trở đi.\n- {{minutesRemaining(shiftStart, shiftEnd)}}: trước ca thì bằng toàn bộ thời lượng ca; trong ca bằng số phút tới mốc tan ca; sau ca bằng 0.\n- {{nightMinutes(from, to)}}: tổng số phút của khoảng {{[from, to)}} thuộc cửa sổ đêm 22:00–06:00 giờ Việt Nam, tính cho mọi ngày mà khoảng chạm tới; khoảng rỗng hoặc ngược ({{to}} không sau {{from}}) trả 0. Gợi ý: với mỗi ngày, cộng giao của khoảng với cửa sổ {{[00:00, 06:00)}} và cửa sổ {{[22:00, 24:00)}} của ngày đó trong múi giờ {{ZONE}}.',
      starter: 'import java.time.*;\n\nclass NightShiftService {\n    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");\n    private final Clock clock;\n\n    NightShiftService(Clock clock) { this.clock = clock; }\n\n    String status(Instant shiftStart, Instant shiftEnd) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    long minutesUntilStart(Instant shiftStart, Instant shiftEnd) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    long minutesRemaining(Instant shiftStart, Instant shiftEnd) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    long nightMinutes(Instant from, Instant to) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'import java.time.*;\n\npublic class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println("PASS " + name); }\n        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }\n    }\n    static void eq(Object expected, Object actual) {\n        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);\n    }\n    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");\n    static Instant t(String local) { return LocalDateTime.parse(local).atZone(ZONE).toInstant(); }\n    static NightShiftService at(String localNow) {\n        return new NightShiftService(Clock.fixed(t(localNow), ZONE));\n    }\n    public static void main(String[] args) {\n        Instant start = t("2026-03-01T22:00:00");\n        Instant end = t("2026-03-02T06:00:00");\n        check("21:59 before shift: SCHEDULED, 1 minute to start, full shift remaining", () -> {\n            NightShiftService s = at("2026-03-01T21:59:00");\n            eq("SCHEDULED", s.status(start, end));\n            eq(1L, s.minutesUntilStart(start, end));\n            eq(480L, s.minutesRemaining(start, end));\n        });\n        check("23:30 in shift: WORKING with 390 minutes remaining", () -> {\n            NightShiftService s = at("2026-03-01T23:30:00");\n            eq("WORKING", s.status(start, end));\n            eq(0L, s.minutesUntilStart(start, end));\n            eq(390L, s.minutesRemaining(start, end));\n        });\n        check("02:00 next day is still the same shift: WORKING with 240 minutes remaining", () -> {\n            NightShiftService s = at("2026-03-02T02:00:00");\n            eq("WORKING", s.status(start, end));\n            eq(240L, s.minutesRemaining(start, end));\n        });\n        check("half-open boundary: 05:59 WORKING with 1 minute left, exactly 06:00 COMPLETED", () -> {\n            eq("WORKING", at("2026-03-02T05:59:00").status(start, end));\n            eq(1L, at("2026-03-02T05:59:00").minutesRemaining(start, end));\n            eq("COMPLETED", at("2026-03-02T06:00:00").status(start, end));\n            eq(0L, at("2026-03-02T06:00:00").minutesRemaining(start, end));\n            eq("COMPLETED", at("2026-03-02T06:00:01").status(start, end));\n        });\n        check("nightMinutes overlaps the 22:00-06:00 windows across midnight", () -> {\n            NightShiftService s = at("2026-03-01T12:00:00");\n            eq(240L, s.nightMinutes(t("2026-03-01T20:00:00"), t("2026-03-02T02:00:00")));\n            eq(480L, s.nightMinutes(start, end));\n            eq(30L, s.nightMinutes(t("2026-03-01T05:30:00"), t("2026-03-01T07:00:00")));\n            eq(0L, s.nightMinutes(t("2026-03-01T06:00:00"), t("2026-03-01T22:00:00")));\n            eq(0L, s.nightMinutes(end, start));\n        });\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.time.*;\n\nclass NightShiftService {\n    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");\n    private final Clock clock;\n\n    NightShiftService(Clock clock) { this.clock = clock; }\n\n    String status(Instant shiftStart, Instant shiftEnd) {\n        Instant now = Instant.now(clock);\n        if (now.isBefore(shiftStart)) return "SCHEDULED";\n        if (now.isBefore(shiftEnd)) return "WORKING";\n        return "COMPLETED";\n    }\n\n    long minutesUntilStart(Instant shiftStart, Instant shiftEnd) {\n        Instant now = Instant.now(clock);\n        if (!now.isBefore(shiftStart)) return 0;\n        return Duration.between(now, shiftStart).toMinutes();\n    }\n\n    long minutesRemaining(Instant shiftStart, Instant shiftEnd) {\n        Instant now = Instant.now(clock);\n        if (!now.isBefore(shiftEnd)) return 0;\n        if (now.isBefore(shiftStart)) return Duration.between(shiftStart, shiftEnd).toMinutes();\n        return Duration.between(now, shiftEnd).toMinutes();\n    }\n\n    long nightMinutes(Instant from, Instant to) {\n        if (!to.isAfter(from)) return 0;\n        long total = 0;\n        LocalDate first = LocalDateTime.ofInstant(from, ZONE).toLocalDate().minusDays(1);\n        LocalDate last = LocalDateTime.ofInstant(to, ZONE).toLocalDate().plusDays(1);\n        for (LocalDate d = first; !d.isAfter(last); d = d.plusDays(1)) {\n            total += overlapMinutes(from, to, d.atStartOfDay(ZONE).toInstant(), d.atTime(6, 0).atZone(ZONE).toInstant());\n            total += overlapMinutes(from, to, d.atTime(22, 0).atZone(ZONE).toInstant(), d.plusDays(1).atStartOfDay(ZONE).toInstant());\n        }\n        return total;\n    }\n\n    private static long overlapMinutes(Instant from, Instant to, Instant wStart, Instant wEnd) {\n        Instant s = from.isAfter(wStart) ? from : wStart;\n        Instant e = to.isBefore(wEnd) ? to : wEnd;\n        if (!e.isAfter(s)) return 0;\n        return Duration.between(s, e).toMinutes();\n    }\n}',
      hints: [
        'Đọc bây giờ một lần bằng {{Instant.now(clock)}} rồi so với hai mốc: trước ca là SCHEDULED, trước mốc tan ca là WORKING, còn lại COMPLETED.',
        '{{minutesUntilStart}} trả 0 ngay khi đã tới giờ vào ca, ngược lại là {{Duration.between(now, shiftStart).toMinutes()}}; {{minutesRemaining}} trước ca bằng {{Duration.between(shiftStart, shiftEnd)}} tức 480 phút.',
        '{{nightMinutes}} quét từng ngày từ ngày của {{from}} trừ một đến ngày của {{to}} cộng một, cộng giao khoảng với hai cửa sổ đêm của mỗi ngày; giao khoảng lấy điểm đầu lớn hơn và điểm cuối nhỏ hơn.',
      ],
      explain: 'Bài tập này chốt cách xử lý ca qua nửa đêm thành ba thói quen:\n\n- **So Instant theo khoảng nửa mở**: trạng thái ca chỉ phụ thuộc {{now}} nằm trước, trong hay sau {{[start, end)}}, nên mốc 02:00 hôm sau vẫn là WORKING của ca bắt đầu hôm trước, và đúng 06:00:00 đã là COMPLETED. Hai ca liên tiếp ghép nhau không trùng phút biên.\n- **Clock cố định với ZoneId chốt cứng**: test đóng băng "bây giờ" ở 21:59, 23:30, 02:00, 05:59 và 06:00 để bao trọn các biên trong mili giây, và kết quả không phụ thuộc múi giờ của máy chạy test.\n- **Phút đêm bằng giao khoảng**: tổng 240 phút cho khoảng 20:00–02:00 gồm 120 phút cửa sổ tối và 120 phút cửa sổ sớm; cách này đúng với cả dữ liệu lệch giây lẻ và không phụ thuộc độ dài khoảng.\n\nTrong hệ thật, cùng một helper ca như vậy còn dùng cho chấm công, tính lương phụ cấp đêm và cảnh báo quá giờ, nên quy ước biên phải nằm ở một chỗ dùng chung thay vì mỗi màn hình tự so sánh một kiểu.',
    },
  ],
  check: [
    {
      q: 'Lúc 02:00 ngày 02/03, ca bắt đầu 22:00 ngày 01/03 vẫn đang chạy. Vì sao so ngày lịch sẽ sai?',
      options: [
        'Vì ngày lịch 02/03 khác ngày bắt đầu ca 01/03 nên điều kiện "hôm nay là ngày của ca" thành sai, trong khi mốc tuyệt đối vẫn nằm trong [22:00, 06:00)',
        'Vì Java không có ngày 02/03 trong tháng 3',
        'Vì Clock cố định luôn trả về ngày hôm trước',
        'Vì múi giờ Việt Nam không có nửa đêm',
      ],
      answer: 0,
      explain: `Quyết định "đang trong ca" là phép so Instant với hai mốc của ca, không liên quan ngày lịch mang nhãn nào. Mốc 02:00 ngày 02/03 nằm trọn trong khoảng [22:00 ngày 01/03, 06:00 ngày 02/03) nên là WORKING dù ngày lịch đã đổi. (B) và (D) là chuyện bịa không có thật. (C) sai vì Clock.fixed trả đúng Instant đã chốt; vấn đề nằm ở tiêu chí so sánh theo ngày chứ không phải ở Clock.`,
    },
    {
      q: 'Vì sao ca được chốt theo khoảng nửa mở [start, end) thay vì tính cả hai đầu?',
      options: [
        'Vì nửa mở giúp ca ngắn hơn nên chạy nhanh hơn',
        'Để phút biên 06:00 thuộc về đúng một ca duy nhất, các ca liên tiếp ghép nhau không trùng và không sót phút nào',
        'Vì thư viện java.time bắt buộc phải dùng nửa mở',
        'Để không phải xử lý mốc 02:00 qua nửa đêm',
      ],
      answer: 1,
      explain: `Với quy ước nửa mở, điểm cuối của ca đêm là điểm đầu của ca sáng và mỗi phút chỉ thuộc đúng một ca, nên tổng thời lượng các ca liên tiếp cộng lại không bị đếm trùng ở biên. (A) sai vì độ dài thực tế của ca không đổi theo quy ước ghi. (C) sai vì đây là quy ước nghiệp vụ do người viết chốt nhất quán, thư viện chỉ cung cấp công cụ so sánh. (D) sai vì điểm khó của ca đêm là nửa đêm chứ không phải biên 06:00, và nửa mở không tự giải quyết chuyện đó, việc so bằng Instant mới giải quyết.`,
    },
    {
      q: 'Test muốn khẳng định trạng thái ca lúc đúng 06:00:00 và lúc 05:59:59 mà không cần chờ ngoài đời. Cách làm đúng là gì?',
      options: [
        'Cho test ngủ tới 06:00 rồi mới khẳng định',
        'Đọc LocalDateTime.now() của máy chạy test và hy vọng rơi đúng biên',
        'Tiêm Clock.fixed tại đúng hai mốc đó với ZoneId cố định, rồi khẳng định khác nhau giữa WORKING và COMPLETED',
        'Sửa giờ của hệ điều hành máy CI trước khi chạy test',
      ],
      answer: 2,
      explain: `Clock cố định biến "bây giờ" thành dữ liệu đầu vào của test, nên hai mốc biên kiểm tra được tức thì và lặp lại giống hệt trên mọi máy. (A) và (D) không khả thi trong CI và vẫn phụ thuộc tốc độ máy. (B) là nguồn flaky kinh điển vì giờ máy chạy test không rơi vào biên cần kiểm tra một cách xác định.`,
    },
  ],
  related: ['testing-005', 'testing-055', 'testing-027'],
  tags: ['clock', 'instant', 'night shift', 'half-open interval', 'timezone', 'boundary test', 'fixed clock'],
},
{
  id: 'lesson-testing-029',
  track: 'testing',
  order: 29,
  title: 'Test double cho OpenTelemetry: spy span ghi thuộc tính, sự kiện và lan truyền ngữ cảnh trên nhánh lỗi',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu tại sao mock tracer chỉ chứng minh "đã gọi startSpan" chứ không bảo vệ ngữ nghĩa quan trọng: tên span, thuộc tính (attributes), sự kiện (events), trạng thái (status), và ngữ cảnh (context) truyền sang hạ lưu',
    'Tự viết được một spy tracer ghi lại span hoàn chỉnh — bao gồm startTime, endTime, attributes, events, status, parentContext — để test khẳng định bằng trạng thái cuối thay vì verify thứ tự gọi',
    'Chốt được hợp đồng quan sát được (observable contract) của một luồng nghiệp vụ: span gốc có tên chuẩn, error ghi status=ERROR kèm exception.events, ngữ cảnh truyền đúng sang span con, và span con không bị "mất cha" (orphan)',
  ],
  body: `**Tóm tắt:** Quan sát hệ thống (observability) không phải là "ghi log nhiều hơn" mà là **có dữ liệu có cấu trúc ở nơi đúng**. OpenTelemetry (OTel) định nghĩa span là đơn vị cơ bản của tracing — một span có tên, thời gian bắt đầu/kết thúc, thuộc tính (attributes — cặp key-value), sự kiện (events — dấu vết có thời gian trong span), trạng thái (status — OK/ERROR kèm mô tả), và quan trọng nhất: **ngữ cảnh (context) lan truyền** từ span cha sang span con. Bài này dạy viết một spy tracer ghi lại span thật, rồi dùng nó để bảo vệ hợp đồng quan sát được của luồng thanh toán: tên span chuẩn, error có ghi exception.events và status=ERROR, context truyền đúng sang span gọi cổng thanh toán, và không có span orphan.
 
### Vì sao mock tracer không đủ
Khi viết test cho code có {{tracer.spanBuilder("checkout").startSpan()}}, cách tự nhiên là mock {{Tracer}} và {{Span}} rồi verify {{startSpan}} được gọi một lần. Nhưng mock chỉ kiểm tra **sự tồn tại của lời gọi**, không kiểm tra:
- Tên span có tuân theo quy ước đặt tên của team (ví dụ {{http.server}}, {{db.statement}}, {{business.checkout}}) không?
- Attributes có chứa đủ {{http.method}}, {{http.route}}, {{business.orderId}}, {{business.amount}} không?
- Khi có lỗi, span có ghi {{status=ERROR}} kèm {{exception.events}} (event ghi exception) không?
- Ngữ cảnh (context) có được truyền sang span con khi gọi service khác (HTTP client, message queue) không?
- Span con có {{parentSpanId}} khớp span cha không? (Nếu thiếu, span con thành **orphan** — mồ côi — và tracing bị đứt đoạn trên UI như Jaeger/Zipkin.)
 
Một mock không bắt được các lỗi này vì nó không lưu dữ liệu thật. Cần một **spy tracer** ghi lại toàn bộ span, rồi test đọc lại danh sách span và khẳng định trên dữ liệu đó — đây chính là **khẳng định bằng trạng thái cuối** cho observability.
 
### Spy tracer: ghi lại span hoàn chỉnh
OpenTelemetry Java SDK cung cấp {{SdkTracerProvider}} và {{SpanProcessor}} nhưng quá nặng cho unit test. Ta viết một tracer nhẹ ghi span vào bộ nhớ:
 
~~~java
interface TestTracer {
    TestSpan spanBuilder(String name);
    List<RecordedSpan> recordedSpans();
}
 
interface TestSpan extends AutoCloseable {
    TestSpan setAttribute(String key, String value);
    TestSpan setAttribute(String key, long value);
    TestSpan addEvent(String name, Map<String, Object> attributes);
    TestSpan setStatus(StatusCode code, String description);
    @Override void close();   // gọi khi kết thúc span
}
 
enum StatusCode { OK, ERROR, UNSET }
 
record RecordedSpan(
    String name,
    long startTimeNanos,
    long endTimeNanos,
    Map<String, Object> attributes,
    List<RecordedEvent> events,
    StatusCode statusCode,
    String statusDescription,
    String parentSpanId,
    String spanId,
    String traceId
) {}
 
record RecordedEvent(String name, long timeNanos, Map<String, Object> attributes) {}
~~~
 
Cài đặt {{TestTracer}} sinh {{traceId}} ngẫu nhiên một lần cho cả chuỗi, sinh {{spanId}} cho mỗi span, và khi {{spanBuilder}} được gọi, nó tự lấy {{parentSpanId}} từ context hiện tại (nếu có). {{RecordedSpan}} được push vào danh sách khi {{close()}}.
 
### Hợp đồng quan sát được của luồng thanh toán
Một luồng checkout điển hình:
 
~~~flow
title: Luồng checkout với tracing
dir: TB
start[Bắt đầu checkout] -> span1[Span: business.checkout]
span1 -> attr1[Attributes: orderId, amount, customerId]
span1 -> call[Gọi cổng thanh toán]
call -> span2[Span: http.client.charge]
span2 -> attr2[Attributes: http.method, orderId]
span2 -> result{Kết quả cổng}
result -> ok[Duyệt] -> end1[Span1 OK]
result -> err[Lỗi/Timeout] -> evt[addEvent exception] -> status[Span1 ERROR] -> end1
~~~
 
Hợp đồng test cần bảo vệ:
 
| Tiêu chí | Mong đợi | Vì sao quan trọng |
|---|---|---|
| Tên span gốc | {{business.checkout}} | Quy ước đặt tên giúp lọc trên Jaeger/Zipkin |
| Attributes span gốc | {{business.orderId}}, {{business.amount}}, {{customer.id}} | Tra cứu sự cố theo đơn hàng và khách |
| Span con gọi cổng | Tên {{http.client.charge}}, parentSpanId = span gốc | Nếu thiếu parentSpanId, tracing bị đứt |
| Attributes span con | {{http.method=POST}}, {{http.url}}, {{business.orderId}} | Xác định request nào gây lỗi |
| Lỗi cổng | Span gốc ghi {{status=ERROR}} + {{exception.events}} | Cảnh báo tự động trên dashboard khi có lỗi |
| Timeout | Span gốc ghi {{status=ERROR}} + event {{gateway.timeout}} | Phân biệt timeout với lỗi nghiệp vụ khác |
 
### Bẫy hay gặp trong tracing
- **Quên end span**: span không đóng thì không xuất hiện trên backend, tracing mất đoạn. Luôn dùng {{try-with-resources}} ({{try (var span = tracer.spanBuilder(...).startSpan())}} rồi đóng span sau khối lệnh).
- **Không truyền context khi gọi HTTP**: client HTTP phải inject context vào header (W3C traceparent). Test spy tracer sẽ bắt span con thiếu {{parentSpanId}}.
- **Ghi exception vào log thay vì span event**: Log mất ngữ cảnh traceId. {{span.addEvent("exception", Map.of("exception.type", e.getClass().getName(), "exception.message", e.getMessage()))}} mới hiện lên trên Jaeger.
- **Status UNSET khi có lỗi**: Mặc định span là OK. Phải chủ động {{setStatus(ERROR, "gateway timeout")}} khi có lỗi.
- **Tên span tùy hứng**: {{checkout}}, {{processOrder}}, {{doPayment}} trộn lẫn khiến không lọc được. Quy ước: {{domain.action}} (ví dụ {{business.checkout}}, {{http.client.charge}}, {{db.query}}).
 
### Ví dụ đời thực: tracing đứt đoạn che mất nguyên nhân root cause
Một hệ thống đặt hàng dùng OTel nhưng team chỉ verify "tracer được gọi". Khi cổng thanh toán bắt đầu timeout 2% request, dashboard chỉ thấy span {{business.checkout}} OK (vì status không set ERROR) và không thấy span {{http.client.charge}} (vì client HTTP không inject context, span con thành orphan và bị backend bỏ qua). Kết quả: không biết lỗi nằm ở cổng thanh toán hay logic nội bộ, mất 3 tiếng mới truy ra cổng timeout. Sau khi thêm test spy tracer khẳng định {{status=ERROR}} + {{exception.events}} + {{parentSpanId}} khớp, sự cố tương tự sau đó bị bắt trong 5 phút qua alert trên span ERROR.
 
### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'bạn test tracing thế nào', tôi nói: mock tracer chỉ bảo vệ 'đã gọi startSpan', không bảo vệ dữ liệu quan trọng trên span. Tôi viết một spy tracer ghi lại span thật — tên, thời gian, attributes, events, status, parentSpanId — rồi test đọc danh sách span và khẳng định: span gốc tên {{business.checkout}} có đủ attributes orderId/amount; span con {{http.client.charge}} có parentSpanId khớp span gốc; lỗi cổng làm span gốc ghi status=ERROR kèm exception.events; không có span orphan. Cách này bắt được cả quên end span, quên inject context, quên set status lỗi, và đặt tên span tùy hứng — những lỗi mock không bao giờ bắt được."
 
### Liên hệ phỏng vấn
Interviewer hay hỏi: "Mock tracer có đủ không?", "Vì sao span con lại mất cha?", "Exception nên ghi vào log hay span event?", "Tên span nên đặt theo quy ước nào?". Câu trả lời tốt nêu rõ: mock chỉ kiểm tra lời gọi; span con mất cha do không inject context khi gọi hạ lưu; exception phải ghi span event để có traceId; quy ước {{domain.action}}. Bài tập dưới đây bắt bạn tự viết spy tracer và bảo vệ hợp đồng quan sát được của luồng checkout.`,
  exercises: [
    {
      title: 'TestTracer spy ghi span hoàn chỉnh và CheckoutService với tracing hợp đồng',
      prompt: `Cho sẵn interface {{TestTracer}}, {{TestSpan}}, enum {{StatusCode}}, record {{RecordedSpan}}, {{RecordedEvent}} như trong bài học. Hãy hoàn thiện:\n\n1. {{InMemoryTracer}} cài {{TestTracer}}:\n   - Sinh một {{traceId}} ngẫu nhiên (UUID) khi khởi tạo, dùng chung cho mọi span.\n   - {{spanBuilder(name)}} tạo span mới với {{spanId}} ngẫu nhiên, {{parentSpanId}} lấy từ context hiện tại (thread-local {{currentSpan}}), {{startTimeNanos}} = {{System.nanoTime()}}.\n   - Span cài {{setAttribute}}, {{addEvent}}, {{setStatus}} ghi vào các trường tạm.\n   - {{close()}} ghi {{endTimeNanos}}, đóng gói thành {{RecordedSpan}} push vào danh sách, và pop context hiện tại.\n   - {{recordedSpans()}} trả danh sách đã ghi.\n\n2. {{CheckoutService}} nhận {{TestTracer}} và {{PaymentGateway}} (interface có {{charge(card, amount)}} trả {{PaymentResult}} hoặc ném {{GatewayTimeoutException}}). {{checkout(orderId, customerId, amount, card)}}:\n   - Tạo span gốc tên {{business.checkout}}, set attributes {{business.orderId}}, {{business.amount}}, {{customer.id}}.\n   - Trong span gốc, tạo span con tên {{http.client.charge}} (context tự động lan truyền nhờ InMemoryTracer), set attributes {{http.method=POST}}, {{http.url=https://gateway.example.com/charge}}, {{business.orderId}}.\n   - Gọi {{gateway.charge}}; duyệt thì span gốc {{setStatus(OK)}}; từ chối thì span gốc {{setStatus(OK)}} (lỗi nghiệp vụ không phải lỗi hệ thống); timeout thì span gốc {{setStatus(ERROR, "gateway timeout")}} + {{addEvent("gateway.timeout", Map.of("card", card))}}.\n   - Luôn end cả hai span (try-with-resources).\n   - Trả về chuỗi trạng thái đơn: {{CONFIRMED}}, {{FAILED}}, {{PENDING}}.`,
      starter: `import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
 
interface PaymentGateway {
    PaymentResult charge(String card, long amount);
}
 
enum PaymentResult { APPROVED, DECLINED }
 
class GatewayTimeoutException extends RuntimeException {
    GatewayTimeoutException(String msg) { super(msg); }
}
 
interface TestTracer {
    TestSpan spanBuilder(String name);
    List<RecordedSpan> recordedSpans();
}
 
interface TestSpan extends AutoCloseable {
    TestSpan setAttribute(String key, String value);
    TestSpan setAttribute(String key, long value);
    TestSpan addEvent(String name, Map<String, Object> attributes);
    TestSpan setStatus(StatusCode code, String description);
    void close();
}
 
enum StatusCode { OK, ERROR, UNSET }
 
record RecordedSpan(
    String name,
    long startTimeNanos,
    long endTimeNanos,
    Map<String, Object> attributes,
    List<RecordedEvent> events,
    StatusCode statusCode,
    String statusDescription,
    String parentSpanId,
    String spanId,
    String traceId
) {}
 
record RecordedEvent(String name, long timeNanos, Map<String, Object> attributes) {}
 
class InMemoryTracer implements TestTracer {
    private final String traceId = UUID.randomUUID().toString();
    private final List<RecordedSpan> spans = new ArrayList<>();
    private final AtomicReference<TestSpan> currentSpan = new AtomicReference<>();
    private final AtomicReference<String> currentParentId = new AtomicReference<>();
 
    @Override public TestSpan spanBuilder(String name) {
        throw new UnsupportedOperationException("TODO");
    }
 
    @Override public List<RecordedSpan> recordedSpans() {
        return spans;
    }
}
 
class RecordingSpan implements TestSpan {
    // TODO: implement
    @Override public TestSpan setAttribute(String key, String value) { throw new UnsupportedOperationException("TODO"); }
    @Override public TestSpan setAttribute(String key, long value) { throw new UnsupportedOperationException("TODO"); }
    @Override public TestSpan addEvent(String name, Map<String, Object> attributes) { throw new UnsupportedOperationException("TODO"); }
    @Override public TestSpan setStatus(StatusCode code, String description) { throw new UnsupportedOperationException("TODO"); }
    @Override public void close() { throw new UnsupportedOperationException("TODO"); }
}
 
class CheckoutService {
    private final TestTracer tracer;
    private final PaymentGateway gateway;
 
    CheckoutService(TestTracer tracer, PaymentGateway gateway) {
        this.tracer = tracer;
        this.gateway = gateway;
    }
 
    String checkout(String orderId, String customerId, long amount, String card) {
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
    static void containsKey(Map<?, ?> map, String key) {
        if (!map.containsKey(key)) throw new AssertionError("missing key: " + key);
    }
    static RecordedSpan findSpan(List<RecordedSpan> spans, String name) {
        return spans.stream().filter(s -> s.name().equals(name)).findFirst()
            .orElseThrow(() -> new AssertionError("span not found: " + name));
    }
    public static void main(String[] args) {
        check("approved: root span OK with required attributes, child span has parentSpanId", () -> {
            InMemoryTracer tracer = new InMemoryTracer();
            PaymentGateway gw = (card, amt) -> PaymentResult.APPROVED;
            CheckoutService svc = new CheckoutService(tracer, gw);
            eq("CONFIRMED", svc.checkout("ORD-1", "CUST-1", 500_000, "4242"));
            List<RecordedSpan> spans = tracer.recordedSpans();
            eq(2, spans.size());
            RecordedSpan root = findSpan(spans, "business.checkout");
            eq(StatusCode.OK, root.statusCode());
            containsKey(root.attributes(), "business.orderId");
            containsKey(root.attributes(), "business.amount");
            containsKey(root.attributes(), "customer.id");
            RecordedSpan child = findSpan(spans, "http.client.charge");
            eq(root.spanId(), child.parentSpanId());
            containsKey(child.attributes(), "http.method");
            containsKey(child.attributes(), "http.url");
            containsKey(child.attributes(), "business.orderId");
        });
        check("declined: root span OK (business error), child span has parentSpanId", () -> {
            InMemoryTracer tracer = new InMemoryTracer();
            PaymentGateway gw = (card, amt) -> PaymentResult.DECLINED;
            CheckoutService svc = new CheckoutService(tracer, gw);
            eq("FAILED", svc.checkout("ORD-2", "CUST-2", 120_000, "4002"));
            RecordedSpan root = findSpan(tracer.recordedSpans(), "business.checkout");
            eq(StatusCode.OK, root.statusCode());
        });
        check("timeout: root span ERROR with gateway.timeout event and description", () -> {
            InMemoryTracer tracer = new InMemoryTracer();
            PaymentGateway gw = (card, amt) -> { throw new GatewayTimeoutException("gateway timeout"); };
            CheckoutService svc = new CheckoutService(tracer, gw);
            eq("PENDING", svc.checkout("ORD-3", "CUST-3", 300_000, "9999"));
            RecordedSpan root = findSpan(tracer.recordedSpans(), "business.checkout");
            eq(StatusCode.ERROR, root.statusCode());
            eq("gateway timeout", root.statusDescription());
            boolean hasTimeoutEvent = root.events().stream().anyMatch(e -> e.name().equals("gateway.timeout"));
            eq(true, hasTimeoutEvent);
        });
        check("no orphan spans: every child has parentSpanId equal to root spanId", () -> {
            InMemoryTracer tracer = new InMemoryTracer();
            PaymentGateway gw = (card, amt) -> PaymentResult.APPROVED;
            CheckoutService svc = new CheckoutService(tracer, gw);
            svc.checkout("ORD-4", "CUST-4", 100_000, "1111");
            for (RecordedSpan s : tracer.recordedSpans()) {
                if (!s.name().equals("business.checkout")) {
                    eq(false, s.parentSpanId() == null || s.parentSpanId().isBlank());
                }
            }
        });
        check("span has startTime < endTime and traceId shared", () -> {
            InMemoryTracer tracer = new InMemoryTracer();
            PaymentGateway gw = (card, amt) -> PaymentResult.APPROVED;
            CheckoutService svc = new CheckoutService(tracer, gw);
            svc.checkout("ORD-5", "CUST-5", 200_000, "2222");
            for (RecordedSpan s : tracer.recordedSpans()) {
                eq(true, s.startTimeNanos() < s.endTimeNanos());
            }
            String traceId = tracer.recordedSpans().get(0).traceId();
            for (RecordedSpan s : tracer.recordedSpans()) {
                eq(traceId, s.traceId());
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
 
interface PaymentGateway {
    PaymentResult charge(String card, long amount);
}
 
enum PaymentResult { APPROVED, DECLINED }
 
class GatewayTimeoutException extends RuntimeException {
    GatewayTimeoutException(String msg) { super(msg); }
}
 
interface TestTracer {
    TestSpan spanBuilder(String name);
    List<RecordedSpan> recordedSpans();
}
 
interface TestSpan extends AutoCloseable {
    TestSpan setAttribute(String key, String value);
    TestSpan setAttribute(String key, long value);
    TestSpan addEvent(String name, Map<String, Object> attributes);
    TestSpan setStatus(StatusCode code, String description);
    void close();
}
 
enum StatusCode { OK, ERROR, UNSET }
 
record RecordedSpan(
    String name,
    long startTimeNanos,
    long endTimeNanos,
    Map<String, Object> attributes,
    List<RecordedEvent> events,
    StatusCode statusCode,
    String statusDescription,
    String parentSpanId,
    String spanId,
    String traceId
) {}
 
record RecordedEvent(String name, long timeNanos, Map<String, Object> attributes) {}
 
class InMemoryTracer implements TestTracer {
    private final String traceId = UUID.randomUUID().toString();
    private final List<RecordedSpan> spans = new ArrayList<>();
    private final AtomicReference<TestSpan> currentSpan = new AtomicReference<>();
    private final AtomicReference<String> currentParentId = new AtomicReference<>();
 
    @Override public TestSpan spanBuilder(String name) {
        String spanId = UUID.randomUUID().toString();
        String parentId = currentParentId.get();
        RecordingSpan span = new RecordingSpan(name, spanId, parentId, traceId, this);
        currentSpan.set(span);
        currentParentId.set(spanId);
        return span;
    }
 
    @Override public List<RecordedSpan> recordedSpans() {
        return spans;
    }
 
    void record(RecordedSpan span) {
        spans.add(span);
        currentSpan.set(null);
        currentParentId.set(null);
    }
}
 
class RecordingSpan implements TestSpan {
    private final String name;
    private final String spanId;
    private final String parentSpanId;
    private final String traceId;
    private final InMemoryTracer tracer;
    private final long startTimeNanos = System.nanoTime();
    private long endTimeNanos;
    private final Map<String, Object> attributes = new HashMap<>();
    private final List<RecordedEvent> events = new ArrayList<>();
    private StatusCode statusCode = StatusCode.UNSET;
    private String statusDescription = "";
 
    RecordingSpan(String name, String spanId, String parentSpanId, String traceId, InMemoryTracer tracer) {
        this.name = name;
        this.spanId = spanId;
        this.parentSpanId = parentSpanId;
        this.traceId = traceId;
        this.tracer = tracer;
    }
 
    @Override public TestSpan setAttribute(String key, String value) {
        attributes.put(key, value);
        return this;
    }
 
    @Override public TestSpan setAttribute(String key, long value) {
        attributes.put(key, value);
        return this;
    }
 
    @Override public TestSpan addEvent(String name, Map<String, Object> attributes) {
        events.add(new RecordedEvent(name, System.nanoTime(), attributes));
        return this;
    }
 
    @Override public TestSpan setStatus(StatusCode code, String description) {
        this.statusCode = code;
        this.statusDescription = description;
        return this;
    }
 
    @Override public void close() {
        this.endTimeNanos = System.nanoTime();
        tracer.record(new RecordedSpan(name, startTimeNanos, endTimeNanos, attributes, events, statusCode, statusDescription, parentSpanId, spanId, traceId));
    }
}
 
class CheckoutService {
    private final TestTracer tracer;
    private final PaymentGateway gateway;
 
    CheckoutService(TestTracer tracer, PaymentGateway gateway) {
        this.tracer = tracer;
        this.gateway = gateway;
    }
 
    String checkout(String orderId, String customerId, long amount, String card) {
        try (var root = tracer.spanBuilder("business.checkout")) {
            root.setAttribute("business.orderId", orderId)
                .setAttribute("business.amount", amount)
                .setAttribute("customer.id", customerId);
            try (var child = tracer.spanBuilder("http.client.charge")) {
                child.setAttribute("http.method", "POST")
                    .setAttribute("http.url", "https://gateway.example.com/charge")
                    .setAttribute("business.orderId", orderId);
                try {
                    PaymentResult result = gateway.charge(card, amount);
                    if (result == PaymentResult.APPROVED) {
                        root.setStatus(StatusCode.OK, "");
                        return "CONFIRMED";
                    } else {
                        root.setStatus(StatusCode.OK, "");
                        return "FAILED";
                    }
                } catch (GatewayTimeoutException e) {
                    root.setStatus(StatusCode.ERROR, "gateway timeout");
                    root.addEvent("gateway.timeout", Map.of("card", card));
                    return "PENDING";
                }
            }
        }
    }
}`,
      hints: [
        'InMemoryTracer dùng thread-local (AtomicReference) lưu span hiện tại để spanBuilder tự lấy parentSpanId. spanBuilder sinh spanId mới, set parentSpanId = currentParentId.get(), rồi push span mới làm current.',
        'RecordingSpan giữ các trường tạm, close() tính endTimeNanos và nhờ tracer record RecordedSpan hoàn chỉnh. Dùng try-with-resources cho cả root và child span.',
        'CheckoutService: root span setAttribute business.orderId, business.amount, customer.id. Child span setAttribute http.method, http.url, business.orderId. Timeout bắt GatewayTimeoutException, setStatus ERROR, addEvent gateway.timeout.',
      ],
      explain: `Bài tập này chốt ba thói quen bảo vệ tracing trong test:\n\n- **Spy tracer ghi span thật**: thay vì mock verify, InMemoryTracer lưu RecordedSpan có đủ tên, thời gian, attributes, events, status, parentSpanId, traceId. Test đọc danh sách và khẳng định trên dữ liệu — bền với refactor.\n- **Context lan truyền tự động**: thread-local currentSpan/parentId khiến spanBuilder tự gán parentSpanId, nên span con không bao giờ orphan. Test khẳng định child.parentSpanId == root.spanId.\n- **Hợp đồng quan sát được**: tên span chuẩn {{domain.action}}, attributes bắt buộc (business.*, http.*), lỗi phải setStatus(ERROR) + addEvent(exception), timeout có event riêng {{gateway.timeout}}. Mock không bao giờ bắt được việc quên setStatus hay quên addEvent.\n\nTrong production, cùng spy tracer này dùng để test integration tracing qua HTTP client, message queue, database — mọi nơi inject/extract context đều có testspy bảo vệ không bị đứt đoạn.`,
    },
  ],
  check: [
    {
      q: 'Mock Tracer và Span chỉ verify startSpan được gọi. Điều quan trọng nào mà mock KHÔNG bắt được?',
      options: [
        'Span có được end (close) hay không',
        'Attributes có chứa business.orderId hay không',
        'Span con có parentSpanId khớp span cha hay không (orphan check)',
        'Tất cả các điều trên',
      ],
      answer: 3,
      explain: `Mock chỉ kiểm tra lời gọi tồn tại. Nó không lưu dữ liệu thật nên không biết span có bị quên close, attributes có đủ, status có set ERROR khi lỗi, parentSpanId có khớp, hay exception có ghi vào event. Spy tracer ghi span thật mới bắt được tất cả.`,
    },
    {
      q: 'Exception trong code nghiệp vụ nên ghi đâu để hiện lên trên Jaeger/Zipkin cùng traceId?',
      options: [
        'Chỉ ghi log (log.error) là đủ',
        'Ghi vào span.addEvent("exception", Map.of("exception.type", ..., "exception.message", ...))',
        'Ném exception ra ngoài để framework tự xử lý',
        'Ghi vào attribute của span',
      ],
      answer: 1,
      explain: `Span event có timestamp và attributes, hiển thị trên Jaeger gắn liền với span và traceId. Log thường mất traceId (trừ khi dùng MDC). Attribute chỉ lưu giá trị cuối, không có timestamp sự kiện. Ném ra ngoài không tự tạo event.`,
    },
    {
      q: 'Span con trở thành orphan (mất cha) khi nào?',
      options: [
        'Khi span cha end trước span con',
        'Khi gọi service hạ lưu không inject context (traceparent header) nên spanBuilder không lấy được parentSpanId',
        'Khi span con setStatus ERROR',
        'Khi traceId của hai span khác nhau',
      ],
      answer: 1,
      explain: `Orphan nghĩa là span con không có parentSpanId khớp span cha. Nguyên nhân phổ biến nhất: client HTTP/gRPC/message queue không inject W3C traceparent header, nên phía nhận không tạo span con nối tiếp được. Test spy tracer bắt được bằng cách khẳng định child.parentSpanId == root.spanId.`,
    },
  ],
  related: ['testing-027', 'testing-044', 'testing-057'],
  tags: ['opentelemetry', 'tracing', 'span', 'spy tracer', 'context propagation', 'observability', 'test double'],
},
{
  id: 'lesson-testing-030',
  track: 'testing',
  order: 30,
  title: 'Clock cho thanh toán định kỳ: proration theo ngày, grace period, trial kết thúc và hoàn tiền tỷ lệ',
  level: 'senior',
  minutes: 40,
  goals: [
    'Tính proration (chia tỷ lệ) chính xác khi khách đổi gói giữa chu kỳ: tiền cũ chưa dùng hoàn tỷ lệ, tiền gói mới tính từ thời điểm đổi',
    'Xử lý grace period (thời gian ân hạn) sau khi thanh toán thất bại: dịch vụ vẫn hoạt động, nhưng nếu quá grace period thì khóa tài khoản',
    'Xử lý trial kết thúc: chuyển từ FREE sang PAID, tính tiền từ ngày kết thúc trial, không tính tiền cho ngày trial',
    'Dùng Clock.fixed đóng băng các mốc: giữa chu kỳ, cuối chu kỳ, trong grace period, đúng ngày hết trial, để test mọi nhánh trong mili giây',
  ],
  body: `**Tóm tắt:** Thanh toán định kỳ (subscription billing) là bài toán tiền tệ phức tạp nhất về mặt thời gian: khách đổi gói giữa tháng (proration), thẻ bị từ chối có grace period 7 ngày, trial 14 ngày kết thúc tự động chuyển sang trả tiền. Sai một ngày là sai tiền thật. Bài này dạy dùng {{Clock}} tiêm vào để đóng băng "bây giờ" ở từng mốc quyết định, tính proration bằng {{ChronoUnit.DAYS.between}} trên ngày lịch của {{Instant}} trong {{ZoneId}} cố định (không dùng múi giờ máy), grace period bằng cách cộng {{GRACE_DAYS}} ngày vào {{cycleStart}} rồi so sánh {{Instant}}, và trial kết thúc bằng so sánh {{Instant}} với mốc {{trialEnd}}. Test chạy xác định trong mili giây, không phụ thuộc múi giờ máy.
 
### Ba tình huống thời gian trong billing
 
#### 1. Proration (chia tỷ lệ) khi đổi gói giữa chu kỳ
Khách đang dùng gói **Pro 300.000đ/tháng**, chu kỳ hiện tại 01/03–31/03. Ngày 15/03 khách nâng cấp lên **Business 800.000đ/tháng**.
 
- Phần Pro chưa dùng: 17 ngày (15/03–31/03, tính cả ngày đổi) → hoàn tiền tỷ lệ: 300.000 × 17/31 = 164.516đ (làm tròn xuống)
- Phần Business mới: 17 ngày (15/03–31/03) → tính tiền: 800.000 × 17/31 = 438.709đ (làm tròn xuống)
- Khách thanh toán thêm: 438.709 - 164.516 = 274.193đ (hoặc xử lý riêng credit/debit)
 
Quan trọng: **số ngày trong chu kỳ** không phải lúc nào cũng là 30. Tháng 2 có 28/29 ngày, tháng 1 có 31 ngày. Công thức chung dùng {{Instant}} và {{ChronoUnit.DAYS}}:
 
~~~java
Instant cycleStart = ...;   // 2026-03-01T00:00:00Z
Instant cycleEnd = ...;     // 2026-04-01T00:00:00Z
Instant changeAt = ...;     // 2026-03-15T10:30:00Z
ZoneId zone = ZoneId.of("Asia/Ho_Chi_Minh");
long totalDays = ChronoUnit.DAYS.between(cycleStart.atZone(zone).toLocalDate(), cycleEnd.atZone(zone).toLocalDate());        // 31
long usedDays = ChronoUnit.DAYS.between(cycleStart.atZone(zone).toLocalDate(), changeAt.atZone(zone).toLocalDate());         // 14
long remainingDays = totalDays - usedDays;                             // 17
// remainingDays dùng cho proration
~~~

{{ChronoUnit.DAYS.between}} đếm số ngày giữa hai mốc ngày (bỏ phần giờ). Nếu dùng thẳng {{Instant}}, 15/03 23:59 so với 01/03 00:00 vẫn cho 14 ngày vì chưa đủ 15 ngày nguyên — nên bài này quy đổi sang {{LocalDate}} trong {{ZoneId}} cố định trước khi đếm: 15/03 10:30 là ngày 15/03, cách 01/03 là 14 ngày, và ngày 15/03 còn nguyên để tính cho gói mới. Cách này đúng cho mọi tháng, mọi năm, không cần lo số ngày từng tháng.
 
#### 2. Grace period (thời gian ân hạn) khi thanh toán thất bại
Chu kỳ mới bắt đầu 01/04, hệ thống thu tiền nhưng thẻ bị từ chối. Hợp đồng cho **grace period 7 ngày** (01/04–07/04): dịch vụ vẫn hoạt động bình thường, hệ thống thử thu lại mỗi ngày. Nếu đến 08/04 00:00 vẫn chưa thu được → khóa tài khoản (SUSPENDED).
 
Trạng thái theo thời gian:
 
| Thời điểm | Trạng thái | Hành động |
|---|---|---|
| 01/04 00:00 | PAST_DUE | Ghi nợ, thử thu, dịch vụ vẫn mở |
| 02/04–07/04 | PAST_DUE | Thử thu hàng ngày, dịch vụ vẫn mở |
| 08/04 00:00 | SUSPENDED | Khóa tài khoản, ngừng dịch vụ |
 
Test dùng {{Clock.fixed}} tại 01/04 00:00, 04/04, 07/04 23:59, 08/04 00:00 để bao trọn các biên.
 
#### 3. Trial kết thúc chuyển sang trả tiền
Khách đăng ký trial 14 ngày từ 01/03. Trial kết thúc 15/03 00:00 (khoảng nửa mở: trial bao gồm 01/03 00:00 đến 15/03 00:00). Ngày 15/03 là ngày đầu tiên của chu kỳ trả tiền.
 
- 14/03 23:59: vẫn FREE, không tính tiền
- 15/03 00:00: chuyển PAID, chu kỳ mới bắt đầu, tính tiền tháng đầu (hoặc proration nếu đăng ký giữa tháng)
 
### Clock tiêm vào service: không bao giờ gọi Instant.now()
 
~~~java
class BillingService {
    private final Clock clock;
    private final ZoneId zone = ZoneId.of("Asia/Ho_Chi_Minh");
 
    BillingService(Clock clock) { this.clock = clock; }
 
    Instant now() { return Instant.now(clock); }   // điểm duy nhất đọc thời gian
}
~~~
 
Production dùng {{Clock.system(zone)}}, test dùng {{Clock.fixed(instant, zone)}}.
 
### Bẫy production hay gặp
- **Dùng ngày lịch (LocalDate) thay vì Instant**: 15/03 10:30 so với 01/03 00:00 — nếu dùng LocalDate thì 15 - 1 = 14 ngày (đúng), nhưng 15/03 00:00 so với 01/03 00:00 thì LocalDate cho 14 ngày trong khi Instant cho 14 ngày nguyên vẹn (cũng đúng). Vấn đề xuất hiện khi múi giờ lệch: server UTC, khách Việt Nam. 15/03 00:00 Việt Nam = 14/03 17:00 UTC. Dùng LocalDate trên server UTC sẽ thấy 14/03 → tính sai 1 ngày. **Luôn dùng Instant + ZoneId cố định**.
- **{{ChronoUnit.DAYS.between}} cắt giờ nếu chạy thẳng trên {{Instant}}**: 15/03 23:59 so với 01/03 00:00 cho 14 ngày (chưa đủ 15 ngày nguyên). Vì vậy bài này quy đổi sang {{LocalDate}} trong {{ZoneId}} cố định trước khi đếm: ngày đổi gói được tính là một ngày đầy đủ (15/03 10:30 vẫn còn 17 ngày). Nếu hợp đồng tính theo giờ thì dùng {{ChronoUnit.HOURS}}.
- **Grace period tính sai biên**: grace 7 ngày nghĩa là 7 ngày nguyên vẹn sau ngày thất bại. Ngày thất bại + 7 ngày = ngày khóa. {{cycleStart.plusDays(7)}} cho đúng mốc 08/04 00:00.
- **Trial kết thúc dùng khoảng đóng [start, end]**: dẫn đến ngày 15/03 vừa là ngày trial cuối vừa là ngày trả tiền đầu. Phải dùng **khoảng nửa mở** {{[trialStart, trialEnd)}} — trialEnd là 15/03 00:00, không thuộc trial.
- **Làm tròn tiền không nhất quán**: một nơi làm tròn lên (Math.ceil), nơi khác làm tròn về gần nhất (Math.round). Chốt một {{RoundingPolicy}} dùng chung.
 
### Ví dụ đời thực: proration sai 1 ngày làm mất khoảng 161 triệu/tháng
Một SaaS B2B 5.000 khách, gói trung bình 1.000.000đ/tháng. Code proration dùng LocalDate trên server UTC. Khách Việt Nam đổi gói lúc 15/03 08:00 (01:00 UTC). Server thấy LocalDate = 14/03 → tính remainingDays = 18 thay vì 17. Mỗi khách sai 1/31 tháng ≈ 32.258đ. 5.000 khách × 32.258đ ≈ 161 triệu/tháng chênh lệch. Sau khi đổi sang lấy ngày lịch trong ZoneId Asia/Ho_Chi_Minh rồi dùng ChronoUnit.DAYS, số dư khớp xuống cént.
 
### Trả lời mẫu khi phỏng vấn
"Khi hỏi 'test billing proration, grace period, trial thế nào', tôi nói: tôi tiêm Clock vào service, production dùng Clock.system(ZoneId), test dùng Clock.fixed tại từng mốc biên. Proration tính bằng ChronoUnit.DAYS.between trên ngày lịch trong ZoneId cố định (không dùng múi giờ máy) để đúng mọi tháng, mọi múi giờ. Grace period 7 ngày = cycleStart.plusDays(7) là mốc khóa, test tại 07/04 23:59 (vẫn mở) và 08/04 00:00 (đã khóa). Trial dùng khoảng nửa mở [start, end) nên trialEnd không thuộc trial. Test chạy dưới 10ms, bao trọn mọi nhánh: giữa chu kỳ, cuối chu kỳ, trong grace, hết grace, giữa trial, đúng ngày hết trial."
 
### Liên hệ phỏng vấn
Interviewer hay hỏi: "Proration tháng 2 28 ngày và tháng 1 31 ngày tính sao?", "Grace period 7 ngày: ngày thứ 7 vẫn mở hay đã khóa?", "Trial 14 ngày: ngày thứ 14 là ngày trial cuối hay ngày trả tiền đầu?". Câu trả lời tốt: proration dùng ChronoUnit.DAYS.between(cycleStart, cycleEnd) cho tổng ngày, remainingDays = total - used; grace period kết thúc đúng cycleStart.plusDays(graceDays) (khoảng nửa mở); trialEnd = trialStart.plusDays(trialDays), trial là [trialStart, trialEnd). Bài tập dưới đây bắt bạn tự viết BillingService và test bằng Clock.fixed tại mọi mốc biên.`,
  exercises: [
    {
      title: 'BillingService: proration, grace period, trial kết thúc với Clock.fixed',
      prompt: `Cho sẵn enum {{Plan}} (FREE, PRO, BUSINESS), class {{Subscription}} (plan, cycleStart, cycleEnd, trialEnd, status; mutable, service cập nhật trực tiếp field), interface {{PaymentGateway}} (charge(amount) trả boolean), hằng số giá: PRO=300_000, BUSINESS=800_000, GRACE_DAYS=7. Hãy hoàn thiện {{BillingService}} nhận {{Clock}} và {{PaymentGateway}}:\n\n1. {{changePlan(sub, newPlan, now)}}: tính proration khi đổi gói giữa chu kỳ (sub.plan != FREE). Trả {{ProrationResult}} gồm:\n   - {{creditAmount}}: tiền hoàn của gói cũ = giá cũ × remainingDays / totalDays (làm tròn xuống bằng Math.floorDiv).\n   - {{debitAmount}}: tiền tính gói mới = giá mới × remainingDays / totalDays (làm tròn xuống).\n   - {{netAmount}} = debitAmount - creditAmount (có thể âm = hoàn tiền cho khách).\n   - Cập nhật sub.plan = newPlan, sub.cycleStart = now, sub.cycleEnd = now.atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant().\n   - remainingDays = ChronoUnit.DAYS.between(now.atZone(ZONE).toLocalDate(), oldCycleEnd.atZone(ZONE).toLocalDate()), totalDays = ChronoUnit.DAYS.between(oldCycleStart.atZone(ZONE).toLocalDate(), oldCycleEnd.atZone(ZONE).toLocalDate()) (đếm theo ngày lịch trong ZONE, không theo giờ).\n\n2. {{attemptCharge(sub, now)}}: thử thu tiền cho chu kỳ hiện tại; nếu sub.plan == FREE và còn trong trial thì trả true mà không thu, nếu FREE đã hết trial thì nâng lên PRO, set ACTIVE/cycleStart=now/cycleEnd=+1 tháng rồi thu phí kỳ đầu.\n   - Nếu {{gateway.charge(price)}} thành công: sub.status = ACTIVE, sub.cycleStart = now, sub.cycleEnd = now.atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant(), trả true.\n   - Nếu thất bại: sub.status = PAST_DUE, trả false.\n\n3. {{evaluateStatus(sub, now)}}: đánh giá trạng thái dựa trên thời gian.\n   - Nếu sub.trialEnd != null và now.isBefore(sub.trialEnd): FREE (vẫn trong trial).\n   - Nếu sub.status == PAST_DUE và now.isBefore(sub.cycleStart.plus(GRACE_DAYS, ChronoUnit.DAYS)): PAST_DUE (vẫn trong grace).\n   - Nếu sub.status == PAST_DUE và !now.isBefore(sub.cycleStart.plus(GRACE_DAYS, ChronoUnit.DAYS)): SUSPENDED (hết grace).\n   - Mặc định: sub.status.\n\nTất cả so sánh thời gian dùng Instant từ Clock, không dùng LocalDate.`,
      starter: `import java.time.*;
import java.time.temporal.ChronoUnit;
 
enum Plan { FREE, PRO, BUSINESS }
 
class Subscription {
    Plan plan;
    Instant cycleStart;
    Instant cycleEnd;
    Instant trialEnd;
    String status;

    Subscription(Plan plan, Instant cycleStart, Instant cycleEnd, Instant trialEnd, String status) {
        this.plan = plan;
        this.cycleStart = cycleStart;
        this.cycleEnd = cycleEnd;
        this.trialEnd = trialEnd;
        this.status = status;
    }

    Plan plan() { return plan; }
    Instant cycleStart() { return cycleStart; }
    Instant cycleEnd() { return cycleEnd; }
    Instant trialEnd() { return trialEnd; }
    String status() { return status; }
}
 
record ProrationResult(long creditAmount, long debitAmount, long netAmount) {}
 
interface PaymentGateway {
    boolean charge(long amountVnd);
}
 
class BillingService {
    static final long PRO_PRICE = 300_000L;
    static final long BUSINESS_PRICE = 800_000L;
    static final long GRACE_DAYS = 7L;
static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    static Instant plusMonth(Instant t) {
        return t.atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant();
    }

    private final Clock clock;
    private final PaymentGateway gateway;
 
    BillingService(Clock clock, PaymentGateway gateway) {
        this.clock = clock;
        this.gateway = gateway;
    }
 
    Instant now() { return Instant.now(clock); }
 
    long priceOf(Plan plan) {
        return switch (plan) { case PRO -> PRO_PRICE; case BUSINESS -> BUSINESS_PRICE; default -> 0L; };
    }
 
    ProrationResult changePlan(Subscription sub, Plan newPlan, Instant now) {
        throw new UnsupportedOperationException("TODO");
    }
 
    boolean attemptCharge(Subscription sub, Instant now) {
        throw new UnsupportedOperationException("TODO");
    }
 
    String evaluateStatus(Subscription sub, Instant now) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;
import java.time.temporal.ChronoUnit;
 
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    static Instant t(String local) { return LocalDateTime.parse(local).atZone(ZONE).toInstant(); }
    static BillingService svc(Instant fixedNow, PaymentGateway gw) {
        return new BillingService(Clock.fixed(fixedNow, ZONE), gw);
    }
    static Subscription sub(Plan plan, Instant cycleStart, Instant cycleEnd, Instant trialEnd, String status) {
        return new Subscription(plan, cycleStart, cycleEnd, trialEnd, status);
    }
    public static void main(String[] args) {
        check("proration: PRO->BUSINESS mid-cycle 31 days, change at day 15, remaining=17", () -> {
            Instant cycleStart = t("2026-03-01T00:00:00");
            Instant cycleEnd = t("2026-04-01T00:00:00"); // 31 days
            Instant changeAt = t("2026-03-15T10:30:00"); // day 15, used=14, remaining=17
            Subscription sub = sub(Plan.PRO, cycleStart, cycleEnd, null, "ACTIVE");
            BillingService svc = svc(changeAt, amt -> true);
            ProrationResult r = svc.changePlan(sub, Plan.BUSINESS, changeAt);
            // totalDays=31, remainingDays=17
            // credit = 300000 * 17 / 31 = 164516 (floor)
            // debit = 800000 * 17 / 31 = 438709 (floor)
            eq(164516L, r.creditAmount());
            eq(438709L, r.debitAmount());
            eq(274193L, r.netAmount());
            eq(Plan.BUSINESS, sub.plan());
            eq(changeAt, sub.cycleStart());
        });
        check("proration: February 28 days, change at day 10, remaining=19", () -> {
            Instant cycleStart = t("2026-02-01T00:00:00");
            Instant cycleEnd = t("2026-03-01T00:00:00"); // 28 days
            Instant changeAt = t("2026-02-10T12:00:00"); // used=9, remaining=19
            Subscription sub = sub(Plan.BUSINESS, cycleStart, cycleEnd, null, "ACTIVE");
            BillingService svc = svc(changeAt, amt -> true);
            ProrationResult r = svc.changePlan(sub, Plan.PRO, changeAt);
            // totalDays=28, remainingDays=19
            // credit = 800000 * 19 / 28 = 542857
            // debit = 300000 * 19 / 28 = 203571
            eq(542857L, r.creditAmount());
            eq(203571L, r.debitAmount());
            eq(-339286L, r.netAmount()); // negative = refund to customer
        });
        check("attemptCharge success: advances cycle, status ACTIVE", () -> {
            Instant now = t("2026-04-01T00:00:00");
            Subscription sub = sub(Plan.PRO, now, now.atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant(), null, "ACTIVE");
            BillingService svc = svc(now, amt -> true);
            eq(true, svc.attemptCharge(sub, now));
            eq("ACTIVE", sub.status());
            eq(now, sub.cycleStart());
        });
        check("attemptCharge fail: status PAST_DUE, cycle unchanged", () -> {
            Instant now = t("2026-04-01T00:00:00");
            Subscription sub = sub(Plan.PRO, now, now.atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant(), null, "ACTIVE");
            BillingService svc = svc(now, amt -> false);
            eq(false, svc.attemptCharge(sub, now));
            eq("PAST_DUE", sub.status());
            eq(now, sub.cycleStart()); // unchanged
        });
        check("grace period: day 1-7 still PAST_DUE, day 8 SUSPENDED", () -> {
            Instant cycleStart = t("2026-04-01T00:00:00");
            Subscription sub = sub(Plan.PRO, cycleStart, cycleStart.atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant(), null, "PAST_DUE");
            BillingService svc = svc(cycleStart, amt -> false); // now = cycleStart (day 1)
            eq("PAST_DUE", svc.evaluateStatus(sub, cycleStart));
            eq("PAST_DUE", svc.evaluateStatus(sub, t("2026-04-04T12:00:00"))); // day 4
            eq("PAST_DUE", svc.evaluateStatus(sub, t("2026-04-07T23:59:59"))); // day 7 end
            eq("SUSPENDED", svc.evaluateStatus(sub, t("2026-04-08T00:00:00"))); // day 8 start
        });
        check("trial: before trialEnd FREE, at trialEnd PAID", () -> {
            Instant trialStart = t("2026-03-01T00:00:00");
            Instant trialEnd = trialStart.plus(14L, ChronoUnit.DAYS); // 2026-03-15T00:00:00
            Subscription sub = sub(Plan.FREE, trialStart, trialEnd, trialEnd, "ACTIVE");
            BillingService svc = svc(trialStart, amt -> true);
            eq("FREE", svc.evaluateStatus(sub, t("2026-03-14T23:59:59"))); // day 14 end
            eq("ACTIVE", svc.evaluateStatus(sub, trialEnd)); // day 15 start = paid
        });
        check("trial then paid: charge at trialEnd starts new cycle", () -> {
            Instant trialStart = t("2026-03-01T00:00:00");
            Instant trialEnd = trialStart.plus(14L, ChronoUnit.DAYS);
            Subscription sub = sub(Plan.FREE, trialStart, trialEnd, trialEnd, "ACTIVE");
            BillingService svc = svc(trialEnd, amt -> true);
            eq(true, svc.attemptCharge(sub, trialEnd));
            eq(Plan.PRO, sub.plan()); // assume default paid plan is PRO
            eq(trialEnd, sub.cycleStart());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;
 
enum Plan { FREE, PRO, BUSINESS }
 
class Subscription {
    Plan plan;
    Instant cycleStart;
    Instant cycleEnd;
    Instant trialEnd;
    String status;

    Subscription(Plan plan, Instant cycleStart, Instant cycleEnd, Instant trialEnd, String status) {
        this.plan = plan;
        this.cycleStart = cycleStart;
        this.cycleEnd = cycleEnd;
        this.trialEnd = trialEnd;
        this.status = status;
    }

    Plan plan() { return plan; }
    Instant cycleStart() { return cycleStart; }
    Instant cycleEnd() { return cycleEnd; }
    Instant trialEnd() { return trialEnd; }
    String status() { return status; }
}
 
record ProrationResult(long creditAmount, long debitAmount, long netAmount) {}
 
interface PaymentGateway {
    boolean charge(long amountVnd);
}
 
class BillingService {
    static final long PRO_PRICE = 300_000L;
    static final long BUSINESS_PRICE = 800_000L;
    static final long GRACE_DAYS = 7L;
static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    static Instant plusMonth(Instant t) {
        return t.atZone(ZONE).plus(1, ChronoUnit.MONTHS).toInstant();
    }

    private final Clock clock;
    private final PaymentGateway gateway;
 
    BillingService(Clock clock, PaymentGateway gateway) {
        this.clock = clock;
        this.gateway = gateway;
    }
 
    Instant now() { return Instant.now(clock); }
 
    long priceOf(Plan plan) {
        return switch (plan) { case PRO -> PRO_PRICE; case BUSINESS -> BUSINESS_PRICE; default -> 0L; };
    }
 
    ProrationResult changePlan(Subscription sub, Plan newPlan, Instant now) {
        if (sub.plan() == Plan.FREE) {
            return new ProrationResult(0, 0, 0);
        }
        Instant oldCycleStart = sub.cycleStart();
        Instant oldCycleEnd = sub.cycleEnd();
        long totalDays = ChronoUnit.DAYS.between(oldCycleStart.atZone(ZONE).toLocalDate(), oldCycleEnd.atZone(ZONE).toLocalDate());
        long remainingDays = ChronoUnit.DAYS.between(now.atZone(ZONE).toLocalDate(), oldCycleEnd.atZone(ZONE).toLocalDate());
        if (remainingDays < 0) remainingDays = 0;
        long oldPrice = priceOf(sub.plan());
        long newPrice = priceOf(newPlan);
        long creditAmount = Math.floorDiv(oldPrice * remainingDays, totalDays);
        long debitAmount = Math.floorDiv(newPrice * remainingDays, totalDays);
        long netAmount = debitAmount - creditAmount;
        sub.plan = newPlan;
        sub.cycleStart = now;
        sub.cycleEnd = plusMonth(now);
        return new ProrationResult(creditAmount, debitAmount, netAmount);
    }
 
    boolean attemptCharge(Subscription sub, Instant now) {
        if (sub.plan == Plan.FREE) {
            if (sub.trialEnd != null && now.isBefore(sub.trialEnd)) return true;
            sub.plan = Plan.PRO;
            sub.status = "ACTIVE";
            sub.cycleStart = now;
            sub.cycleEnd = plusMonth(now);
            return gateway.charge(PRO_PRICE);
        }
        long price = priceOf(sub.plan);
        boolean ok = gateway.charge(price);
        if (ok) {
            sub.status = "ACTIVE";
            sub.cycleStart = now;
            sub.cycleEnd = plusMonth(now);
            return true;
        }
        sub.status = "PAST_DUE";
        return false;
    }
 
    String evaluateStatus(Subscription sub, Instant now) {
        if (sub.trialEnd() != null && now.isBefore(sub.trialEnd())) {
            return "FREE";
        }
        if ("PAST_DUE".equals(sub.status())) {
            Instant graceEnd = sub.cycleStart().plus(GRACE_DAYS, ChronoUnit.DAYS);
            if (now.isBefore(graceEnd)) {
                return "PAST_DUE";
            } else {
                return "SUSPENDED";
            }
        }
        return sub.status();
    }
}`,
      hints: [
        'Proration: totalDays = ChronoUnit.DAYS.between(oldCycleStart.atZone(ZONE).toLocalDate(), oldCycleEnd.atZone(ZONE).toLocalDate()); remainingDays = ChronoUnit.DAYS.between(now.atZone(ZONE).toLocalDate(), oldCycleEnd.atZone(ZONE).toLocalDate()); credit = floor(oldPrice * remaining / total); debit = floor(newPrice * remaining / total). Dùng Math.floorDiv cho làm tròn xuống.',
        'Grace period: graceEnd = cycleStart.plus(GRACE_DAYS, ChronoUnit.DAYS); trong grace nếu now.isBefore(graceEnd) thì PAST_DUE, ngược lại SUSPENDED. Biên: 07/04 23:59 vẫn PAST_DUE, 08/04 00:00 SUSPENDED.',
        'Trial: trialEnd = trialStart.plus(trialDays, ChronoUnit.DAYS); khoảng trial là [trialStart, trialEnd) — nửa mở. now.isBefore(trialEnd) thì FREE, tại trialEnd trở đi là PAID.',
        'Luôn dùng Instant từ Clock, không bao giờ dùng LocalDate.now(). ZoneId cố định Asia/Ho_Chi_Minh cho cả production và test.',
      ],
      explain: `Bài tập này chốt ba thói quen billing an toàn:\n\n- **Proration theo ngày lịch trong ZONE**: totalDays và remainingDays tính bằng LocalDate từ Instant (toLocalDate(ZONE)), tự động đúng cho tháng 28/29/30/31 ngày và mọi múi giờ nhờ ZoneId cố định. Math.floorDiv cho làm tròn xuống nhất quán.\n- **Grace period bằng plus(days, ChronoUnit.DAYS) trên Instant**: cycleStart.plus(7, ChronoUnit.DAYS) cho mốc khóa chính xác, so sánh bằng isBefore (khoảng nửa mở) nên ngày 7 cuối giờ vẫn mở, ngày 8 00:00 đã khóa.\n- **Trial bằng khoảng nửa mở [start, end)**: trialEnd = trialStart.plus(14, ChronoUnit.DAYS); isBefore(trialEnd) = FREE; tại trialEnd trở đi = PAID. Tránh lỗi ngày 14/15 bị tính hai lần.\n\nTest dùng Clock.fixed tại 6 mốc: giữa chu kỳ (proration), cuối chu kỳ, ngày 1/4/7/8 grace, ngày 14/15 trial — bao trọn mọi biên trong vài mili giây. Đây là mẫu test mà mọi hệ thống SaaS billing nên có từ ngày đầu.`,
    },
  ],
  check: [
    {
      q: 'Proration khi đổi gói giữa chu kỳ 31 ngày, đổi tại ngày 15 (đã trôi 14 ngày nguyên). remainingDays = ?',
      options: [
        '16',
        '17',
        '15',
        '14',
      ],
      answer: 1,
      explain: `ChronoUnit.DAYS.between(01/03 00:00, 15/03 10:30) = 14 ngày nguyên. totalDays = 31. remainingDays = 31 - 14 = 17. Ngày 15 chưa trôi qua ngày nguyên nên không tính vào usedDays.`,
    },
    {
      q: 'Grace period 7 ngày. Chu kỳ bắt đầu 01/04. Ngày 07/04 23:59 trạng thái gì? Ngày 08/04 00:00 trạng thái gì?',
      options: [
        '07/04 23:59 = PAST_DUE, 08/04 00:00 = SUSPENDED',
        '07/04 23:59 = SUSPENDED, 08/04 00:00 = SUSPENDED',
        '07/04 23:59 = PAST_DUE, 08/04 00:00 = PAST_DUE',
        '07/04 23:59 = ACTIVE, 08/04 00:00 = SUSPENDED',
      ],
      answer: 0,
      explain: `graceEnd = 01/04 + 7 ngày = 08/04 00:00. Khoảng grace là [01/04, 08/04) — nửa mở. 07/04 23:59 < graceEnd → PAST_DUE. 08/04 00:00 không < graceEnd → SUSPENDED.`,
    },
    {
      q: 'Trial 14 ngày bắt đầu 01/03. trialEnd = ?. Ngày 14/03 23:59 trạng thái? Ngày 15/03 00:00 trạng thái?',
      options: [
        'trialEnd=15/03 00:00, 14/03 23:59=FREE, 15/03 00:00=ACTIVE',
        'trialEnd=14/03 00:00, 14/03 23:59=ACTIVE, 15/03 00:00=ACTIVE',
        'trialEnd=15/03 00:00, 14/03 23:59=ACTIVE, 15/03 00:00=FREE',
        'trialEnd=16/03 00:00, 14/03 23:59=FREE, 15/03 00:00=FREE',
      ],
      answer: 0,
      explain: `trialEnd = 01/03 + 14 ngày = 15/03 00:00. Trial là khoảng nửa mở [01/03, 15/03). 14/03 23:59 < trialEnd → FREE. 15/03 00:00 không < trialEnd → kết thúc trial, chuyển PAID (ACTIVE).`,
    },
  ],
  related: ['testing-002', 'testing-009', 'testing-028'],
  tags: ['clock', 'billing', 'proration', 'grace period', 'trial', 'subscription', 'chronoUnit', 'fixed clock'],
},
{
  id: 'lesson-testing-031',
  track: 'testing',
  order: 31,
  title: 'Test data builder: xây đối tượng test phức tạp bằng builder fluency, tránh magic value và constructor dài',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu tại sao constructor dài với nhiều tham số làm test dễ vỡ và khó đọc: mỗi khi thêm trường, phải sửa mọi dòng new trong suite',
    'Viết builder fluency (method chaining) để xây đối tượng test, mỗi method đặt một trường, trả về builder, có giá trị mặc định hợp lý',
    'Dùng Object Mother (phương thức tĩnh trả đối tượng mẫu) cho các tình huống phổ biến, mỗi test chỉ ghi đè trường cần thiết',
  ],
  body: `**Tóm tắt:** Constructor dài với nhiều tham số là kẻ thù của test dễ đọc: mỗi lần thêm trường, phải sửa mọi dòng {{new DonHang(...)}} trong toàn bộ suite. Test data builder giải quyết bằng method chaining — mỗi method đặt một trường, trả về builder, và {{build()}} tạo đối tượng. Giá trị mặc định hợp lý giúp test chỉ ghi đè trường liên quan đến tình huống đang kiểm tra. Object Mother đi một bước xa hơn: phương thức tĩnh trả đối tượng mẫu cho tình huống phổ biến (ví dụ {{donHangDaThanhToan()}}, {{khachVip()}}), test chỉ cần gọi và ghi đè trường cần kiểm tra.

### Vấn đề: constructor dài và magic value
Hãy tưởng tượng class {{DonHang}} có mười trường: id, mã đơn, khách hàng, tổng tiền, trạng thái, phương thức thanh toán, địa chỉ giao hàng, ngày tạo, ghi chú, khuyến mãi, phí ship... Với constructor dài:

~~~java
DonHang d = new DonHang(1, "DH-100", khach, 500_000L, "CHUA_THANH_TOAN", "TIEN_MAT", "123 Nguyen Hue", null, null, 0L, 25_000L);
~~~

Ba vấn đề ngay lập tức:

1. **Tham số trùng kiểu dễ nhầm vị trí**: {{500_000L}} là tổng tiền hay phí ship? {{25_000L}} là khuyến mãi hay phí ship? Không ai biết nếu không mở định nghĩa constructor. Test đọc như mã máy, không phải như tiếng người.
2. **Magic value lùng quanh**: cùng chuỗi {{"CHUA_THANH_TOAN"}} xuất hiện ở mười chỗ test, đổi tên trạng thái là sửa mười chỗ.
3. **Thêm trường = sửa toàn bộ suite**: thêm trường {{ghiChu}} vào constructor nghĩa là mọi dòng {{new}} cũ đều sai, dù test nào cũng không quan tâm đến ghi chú.

Và vấn đề lớn nhất: test không nói ra **tình huống** nó đang kiểm tra. Một dòng {{new DonHang(...)}} với mười con số không trả lời câu hỏi "đơn này đang ở trạng thái gì, khách là ai, thanh toán như thế nào".

### Test data builder: method chaining, giá trị mặc định
Builder fluency giải quyết bằng cách mỗi method đặt một trường, trả về chính builder, và {{build()}} tạo đối tượng cuối cùng:

~~~java
class DonHangBuilder {
    private int id = 1;
    private String maDon = "DH-000";
    private String khachHang = "Khach mac dinh";
    private long tongTien = 0L;
    private String trangThai = "CHUA_THANH_TOAN";
    private String phuongThucThanhToan = "TIEN_MAT";
    private String diaChiGiaoHang = "";
    private Instant ngayTao = Instant.now();
    private String ghiChu = "";
    private long khuyenMai = 0L;
    private long phiShip = 0L;

    DonHangBuilder id(int id) { this.id = id; return this; }
    DonHangBuilder maDon(String maDon) { this.maDon = maDon; return this; }
    DonHangBuilder khachHang(String khachHang) { this.khachHang = khachHang; return this; }
    DonHangBuilder tongTien(long tongTien) { this.tongTien = tongTien; return this; }
    DonHangBuilder trangThai(String trangThai) { this.trangThai = trangThai; return this; }
    DonHangBuilder phuongThucThanhToan(String pt) { this.phuongThucThanhToan = pt; return this; }
    DonHangBuilder diaChiGiaoHang(String dc) { this.diaChiGiaoHang = dc; return this; }
    DonHangBuilder ngayTao(Instant ngayTao) { this.ngayTao = ngayTao; return this; }
    DonHangBuilder ghiChu(String ghiChu) { this.ghiChu = ghiChu; return this; }
    DonHangBuilder khuyenMai(long khuyenMai) { this.khuyenMai = khuyenMai; return this; }
    DonHangBuilder phiShip(long phiShip) { this.phiShip = phiShip; return this; }

    DonHang build() { return new DonHang(id, maDon, khachHang, tongTien, trangThai, phuongThucThanhToan, diaChiGiaoHang, ngayTao, ghiChu, khuyenMai, phiShip); }
}
~~~

Test giờ đọc như câu tiếng Việt:

~~~java
DonHang don = new DonHangBuilder()
    .maDon("DH-100")
    .khachHang("Lan")
    .tongTien(500_000L)
    .trangThai("DA_THANH_TOAN")
    .phuongThucThanhToan("THE_TIN_DUNG")
    .build();
~~~

Mỗi method đặt một trường, không còn lo nhầm vị trí tham số. Giá trị mặc định (id = 1, mã đơn = {{DH-000}}, trạng thái = {{CHUA_THANH_TOAN}}...) có sẵn, nên test chỉ ghi đè những thứ liên quan đến tình huống. Nếu thêm trường mới vào {{DonHang}}, chỉ cần thêm method vào builder, **không sửa dòng build cũ nào**.

### Object Mother: mẫu dữ liệu cho tình huống phổ biến
Builder chưa đủ khi cùng một tình huống xuất hiện ở mười test. Object Mother là tập hợp phương thức tĩnh trả đối tượng mẫu, đặt tên theo tình huống nghiệp vụ:

~~~java
class DonHangMother {
    static DonHang donHangMoi() {
        return new DonHangBuilder()
            .maDon("DH-MOI")
            .khachHang("Khach moi")
            .tongTien(100_000L)
            .trangThai("CHUA_THANH_TOAN")
            .phuongThucThanhToan("TIEN_MAT")
            .build();
    }

    static DonHang donHangDaThanhToan() {
        return new DonHangBuilder()
            .maDon("DH-DA-TT")
            .khachHang("Khach cu")
            .tongTien(500_000L)
            .trangThai("DA_THANH_TOAN")
            .phuongThucThanhToan("THE_TIN_DUNG")
            .build();
    }

    static DonHang donHangBiHuy() {
        return new DonHangBuilder()
            .maDon("DH-HUY")
            .khachHang("Khach huỷ")
            .tongTien(200_000L)
            .trangThai("DA_HUY")
            .phuongThucThanhToan("TIEN_MAT")
            .build();
    }
}
~~~

Test giờ viết ngắn gọn và rõ ý:

~~~java
DonHang don = DonHangMother.donHangDaThanhToan();
// chỉ ghi đè trường cần kiểm tra
don = new DonHangBuilder(don).tongTien(999_000L).build();
~~~

Một quy tắc quan trọng: Object Mother trả **đối tượng mới mỗi lần gọi**, không dùng biến tĩnh chia sẻ. Nếu không, test A sửa đối tượng mẫu thì test B đọc bị sai — đây là nguyên nhân flaky kinh điển.

### Khi nào dùng builder, khi nào dùng Object Mother
| Tình huống | Dùng gì | Vì sao |
|---|---|---|
| Test chỉ quan tâm 1-2 trường, còn lại mặc định | Builder fluency | Ngắn gọn, chỉ ghi đè trường cần thiết |
| Cùng tình huống xuất hiện ở nhiều test | Object Mother | Tên phương thức nói rõ tình huống, không lặp code |
| Tùy chỉnh đối tượng từ mẫu sẵn | Builder nhận đối tượng cũ | Giữ nguyên trường không liên quan, chỉ thay đổi cần thiết |

### Bẫy production hay gặp
- **Builder trả cùng một đối tượng**: mỗi {{build()}} phải tạo đối tượng mới. Nếu giữ một field và đổi tên, test cũ bị ảnh hưởng.
- **Object Mother dùng biến tĩnh**: đối tượng mẫu chia sẻ giữa các test, sửa ở test này là hỏng ở test khác. Mỗi gọi phải trả bản sao mới.
- **Giá trị mặc định ẩn hàm ý**: trạng thái mặc định {{CHUA_THANH_TOAN}} có thể làm test vô tình kiểm tra tình huống sai. Luôn ghi rõ trạng thái trong tên test.
- **Builder để lộ các trường nhạy cảm**: nếu builder cho phép set trực tiếp trường như {{tongTien}} mà không kiểm tra, test có thể tạo đối tượng không hợp lệ vượt qua quy tắc nghiệp vụ.

### Ví dụ đời thực: thêm trường ghi chú làm hỏng 47 dòng new
Một hệ thống đặt hàng có class {{DonHang}} với constructor 10 tham số. Suite có 47 dòng {{new DonHang(...)}}. Một hôm PM yêu cầu thêm trường {{ghiChu}}. Developer thêm tham số vào constructor, chạy build: 47 dòng sai hết. Sửa từng dòng mất nửa ngày, và có 3 dòng được sửa nhầm thứ tự tham số (tổng tiền và phí ship bị hoán đổi) — bug chỉ phát hiện sau khi lên staging vì test đó không kiểm tra tổng tiền. Nếu dùng builder, thêm method {{ghiChu(String)}} vào builder là xong, 47 dòng cũ không động một lần.

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi 'test class có nhiều trường viết sao cho dễ đọc', tôi nói: tránh constructor dài với nhiều tham số, đặc biệt các tham số cùng kiểu dễ nhầm vị trí. Tôi dùng test data builder với method chaining — mỗi method đặt một trường, trả về builder, build() tạo đối tượng. Giá trị mặc định hợp lý nên test chỉ ghi đè trường liên quan đến tình huống. Nếu cùng tình huống xuất hiện ở nhiều test, tôi dùng Object Mother: phương thức tĩnh đặt tên theo nghiệp vụ như {{donHangDaThanhToan()}}, trả đối tượng mới mỗi lần gọi để không gây flaky. Kết quả là test đọc như câu tiếng Việt, thêm trường mới không làm hỏng test cũ."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Constructor dài và builder khác nhau ở điểm nào cho test?", "Object Mother có thể gây flaky không, tại sao?", "Khi nào nên dùng builder, khi nào nên dùng Object Mother?", và cho một class constructor 10 tham số rồi hỏi cách refactor test. Câu trả lời tốt: builder tách việc thiết lập từng trường ra khỏi constructor, giá trị mặc định giảm code lặp, Object Mother gói tình huống nghiệp vụ nhưng phải trả đối tượng mới mỗi lần. Bài tập dưới đây bắt bạn tự viết builder và Object Mother cho class đơn hàng.`,
  exercises: [
    {
      title: 'DonHangBuilder và DonHangMother cho class đơn hàng',
      prompt: `Cho sẵn class {{DonHang}} với constructor đầy đủ 11 trường: id, maDon, khachHang, tongTien, trangThai, phuongThucThanhToan, diaChiGiaoHang, ngayTao, ghiChu, khuyenMai, phiShip. Hãy hoàn thiện:\n\n1. {{DonHangBuilder}}: class builder với method fluent cho từng trường (trả về {{this}}), giá trị mặc định hợp lý (id=1, maDon="DH-000", khachHang="Khach mac dinh", tongTien=0, trangThai="CHUA_THANH_TOAN", phuongThucThanhToan="TIEN_MAT", diaChiGiaoHang="", ngayTao=Instant.now(), ghiChu="", khuyenMai=0, phiShip=0), và method {{build()}} tạo {{DonHang}} mới mỗi lần gọi.\n2. {{DonHangMother}}: class chứa các phương thức tĩnh {{donHangMoi()}}, {{donHangDaThanhToan()}}, {{donHangBiHuy()}} trả đối tượng mẫu theo tình huống, mỗi lần gọi tạo đối tượng mới (không dùng biến tĩnh).\n3. {{DonHangBuilder(DonHang)}}: constructor bản sao nhận đối tượng cũ, cho phép ghi đè một số trường và giữ nguyên các trường còn lại.`,
      starter: `import java.time.Instant;

class DonHang {
    int id;
    String maDon;
    String khachHang;
    long tongTien;
    String trangThai;
    String phuongThucThanhToan;
    String diaChiGiaoHang;
    Instant ngayTao;
    String ghiChu;
    long khuyenMai;
    long phiShip;

    DonHang(int id, String maDon, String khachHang, long tongTien, String trangThai,
            String phuongThucThanhToan, String diaChiGiaoHang, Instant ngayTao,
            String ghiChu, long khuyenMai, long phiShip) {
        this.id = id;
        this.maDon = maDon;
        this.khachHang = khachHang;
        this.tongTien = tongTien;
        this.trangThai = trangThai;
        this.phuongThucThanhToan = phuongThucThanhToan;
        this.diaChiGiaoHang = diaChiGiaoHang;
        this.ngayTao = ngayTao;
        this.ghiChu = ghiChu;
        this.khuyenMai = khuyenMai;
        this.phiShip = phiShip;
    }
}

class DonHangBuilder {
    private int id = 1;
    private String maDon = "DH-000";
    private String khachHang = "Khach mac dinh";
    private long tongTien = 0L;
    private String trangThai = "CHUA_THANH_TOAN";
    private String phuongThucThanhToan = "TIEN_MAT";
    private String diaChiGiaoHang = "";
    private Instant ngayTao = Instant.now();
    private String ghiChu = "";
    private long khuyenMai = 0L;
    private long phiShip = 0L;

    DonHangBuilder id(int id) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder maDon(String maDon) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder khachHang(String khachHang) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder tongTien(long tongTien) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder trangThai(String trangThai) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder phuongThucThanhToan(String pt) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder diaChiGiaoHang(String dc) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder ngayTao(Instant ngayTao) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder ghiChu(String ghiChu) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder khuyenMai(long khuyenMai) { throw new UnsupportedOperationException("TODO"); }
    DonHangBuilder phiShip(long phiShip) { throw new UnsupportedOperationException("TODO"); }

    DonHang build() { throw new UnsupportedOperationException("TODO"); }

    DonHangBuilder() {}

    DonHangBuilder(DonHang original) { throw new UnsupportedOperationException("TODO"); }
}

class DonHangMother {
    static DonHang donHangMoi() { throw new UnsupportedOperationException("TODO"); }
    static DonHang donHangDaThanhToan() { throw new UnsupportedOperationException("TODO"); }
    static DonHang donHangBiHuy() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `import java.time.Instant;

public class Main {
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
        check("builder defaults are applied when not overridden", () -> {
            DonHang d = new DonHangBuilder().build();
            eq(1, d.id);
            eq("DH-000", d.maDon);
            eq("Khach mac dinh", d.khachHang);
            eq(0L, d.tongTien);
            eq("CHUA_THANH_TOAN", d.trangThai);
            eq("TIEN_MAT", d.phuongThucThanhToan);
        });
        check("fluent setters override individual fields", () -> {
            DonHang d = new DonHangBuilder()
                .maDon("DH-100")
                .khachHang("Lan")
                .tongTien(500_000L)
                .trangThai("DA_THANH_TOAN")
                .phuongThucThanhToan("THE_TIN_DUNG")
                .build();
            eq("DH-100", d.maDon);
            eq("Lan", d.khachHang);
            eq(500_000L, d.tongTien);
            eq("DA_THANH_TOAN", d.trangThai);
            eq("THE_TIN_DUNG", d.phuongThucThanhToan);
            eq(1, d.id); // unchanged default
        });
        check("build returns a new instance each time", () -> {
            DonHangBuilder b = new DonHangBuilder().maDon("DH-1");
            DonHang a = b.build();
            DonHang c = b.build();
            eq(false, a == c);
            eq("DH-1", a.maDon);
            eq("DH-1", c.maDon);
        });
        check("donHangMoi returns fresh instance with expected values", () -> {
            DonHang d = DonHangMother.donHangMoi();
            eq("CHUA_THANH_TOAN", d.trangThai);
            eq("TIEN_MAT", d.phuongThucThanhToan);
        });
        check("donHangDaThanhToan returns fresh instance", () -> {
            DonHang d = DonHangMother.donHangDaThanhToan();
            eq("DA_THANH_TOAN", d.trangThai);
            eq("THE_TIN_DUNG", d.phuongThucThanhToan);
        });
        check("mother instances are independent (no shared static state)", () -> {
            DonHang a = DonHangMother.donHangMoi();
            DonHang b = DonHangMother.donHangMoi();
            eq(false, a == b);
        });
        check("copy constructor preserves unchanged fields and overrides specified ones", () -> {
            DonHang original = DonHangMother.donHangDaThanhToan();
            DonHang modified = new DonHangBuilder(original).tongTien(999_000L).build();
            eq(999_000L, modified.tongTien);
            eq("DA_THANH_TOAN", modified.trangThai); // preserved from original
            eq("THE_TIN_DUNG", modified.phuongThucThanhToan); // preserved from original
            eq("DH-DA-TT", modified.maDon); // preserved from original
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.Instant;

class DonHang {
    int id;
    String maDon;
    String khachHang;
    long tongTien;
    String trangThai;
    String phuongThucThanhToan;
    String diaChiGiaoHang;
    Instant ngayTao;
    String ghiChu;
    long khuyenMai;
    long phiShip;

    DonHang(int id, String maDon, String khachHang, long tongTien, String trangThai,
            String phuongThucThanhToan, String diaChiGiaoHang, Instant ngayTao,
            String ghiChu, long khuyenMai, long phiShip) {
        this.id = id;
        this.maDon = maDon;
        this.khachHang = khachHang;
        this.tongTien = tongTien;
        this.trangThai = trangThai;
        this.phuongThucThanhToan = phuongThucThanhToan;
        this.diaChiGiaoHang = diaChiGiaoHang;
        this.ngayTao = ngayTao;
        this.ghiChu = ghiChu;
        this.khuyenMai = khuyenMai;
        this.phiShip = phiShip;
    }
}

class DonHangBuilder {
    private int id = 1;
    private String maDon = "DH-000";
    private String khachHang = "Khach mac dinh";
    private long tongTien = 0L;
    private String trangThai = "CHUA_THANH_TOAN";
    private String phuongThucThanhToan = "TIEN_MAT";
    private String diaChiGiaoHang = "";
    private Instant ngayTao = Instant.now();
    private String ghiChu = "";
    private long khuyenMai = 0L;
    private long phiShip = 0L;

    DonHangBuilder() {}

    DonHangBuilder(DonHang original) {
        this.id = original.id;
        this.maDon = original.maDon;
        this.khachHang = original.khachHang;
        this.tongTien = original.tongTien;
        this.trangThai = original.trangThai;
        this.phuongThucThanhToan = original.phuongThucThanhToan;
        this.diaChiGiaoHang = original.diaChiGiaoHang;
        this.ngayTao = original.ngayTao;
        this.ghiChu = original.ghiChu;
        this.khuyenMai = original.khuyenMai;
        this.phiShip = original.phiShip;
    }

    DonHangBuilder id(int id) { this.id = id; return this; }
    DonHangBuilder maDon(String maDon) { this.maDon = maDon; return this; }
    DonHangBuilder khachHang(String khachHang) { this.khachHang = khachHang; return this; }
    DonHangBuilder tongTien(long tongTien) { this.tongTien = tongTien; return this; }
    DonHangBuilder trangThai(String trangThai) { this.trangThai = trangThai; return this; }
    DonHangBuilder phuongThucThanhToan(String pt) { this.phuongThucThanhToan = pt; return this; }
    DonHangBuilder diaChiGiaoHang(String dc) { this.diaChiGiaoHang = dc; return this; }
    DonHangBuilder ngayTao(Instant ngayTao) { this.ngayTao = ngayTao; return this; }
    DonHangBuilder ghiChu(String ghiChu) { this.ghiChu = ghiChu; return this; }
    DonHangBuilder khuyenMai(long khuyenMai) { this.khuyenMai = khuyenMai; return this; }
    DonHangBuilder phiShip(long phiShip) { this.phiShip = phiShip; return this; }

    DonHang build() {
        return new DonHang(id, maDon, khachHang, tongTien, trangThai, phuongThucThanhToan,
            diaChiGiaoHang, ngayTao, ghiChu, khuyenMai, phiShip);
    }
}

class DonHangMother {
    static DonHang donHangMoi() {
        return new DonHangBuilder()
            .maDon("DH-MOI")
            .khachHang("Khach moi")
            .tongTien(100_000L)
            .trangThai("CHUA_THANH_TOAN")
            .phuongThucThanhToan("TIEN_MAT")
            .build();
    }

    static DonHang donHangDaThanhToan() {
        return new DonHangBuilder()
            .maDon("DH-DA-TT")
            .khachHang("Khach cu")
            .tongTien(500_000L)
            .trangThai("DA_THANH_TOAN")
            .phuongThucThanhToan("THE_TIN_DUNG")
            .build();
    }

    static DonHang donHangBiHuy() {
        return new DonHangBuilder()
            .maDon("DH-HUY")
            .khachHang("Khach huỷ")
            .tongTien(200_000L)
            .trangThai("DA_HUY")
            .phuongThucThanhToan("TIEN_MAT")
            .build();
    }
}`,
      hints: [
        'Mỗi method setter trong builder gán giá trị vào trường rồi trả về {{this}} để cho phép gọi chuỗi.',
        'Giá trị mặc định được khai báo khi khai báo trường, ví dụ {{private String trangThai = "CHUA_THANH_TOAN"}}.',
        '{{build()}} tạo đối tượng {{DonHang}} mới bằng constructor đầy đủ, sử dụng tất cả trường của builder.',
        'Object Mother trả bản mới mỗi lần gọi bằng cách gọi {{new DonHangBuilder()...build()}}, không lưu đối tượng vào biến tĩnh.',
        'Constructor bản sao nhận {{DonHang}} cũ, sao chép mọi trường vào builder, rồi cho phép ghi đè trước khi {{build()}}.',
      ],
      explain: `Bài tập này chốt ba thói quen viết test dễ đọc và dễ bảo trì:

- **Builder fluency tách thiết lập từng trường khỏi constructor**: test đọc như câu tiếng Việt, không còn lo nhầm vị trí tham số hoặc magic value lùng quanh.
- **Giá trị mặc định hợp lý**: test chỉ ghi đè trường liên quan đến tình huống, ít code lặp hơn, dễ đọc hơn.
- **Object Mother trả đối tượng mới mỗi lần**: tránh trạng thái dùng chung giữa các test, nguyên nhân flaky phổ biến khi test A sửa đối tượng mẫu mà test B đọc bị sai.

Trong dự án thật, builder và Object Mother thường sống cùng nhau: builder cho sự linh hoạt, Object Mother cho các tình huống phổ biến xuất hiện nhiều lần. Khi thêm trường mới, chỉ cần bổ sung method vào builder, không đụng đến các dòng build cũ.`,
    },
  ],
  check: [
    {
      q: 'Vì sao constructor dài với nhiều tham số cùng kiểu là vấn đề trong test?',
      options: [
        'Vì constructor dài chạy chậm hơn builder',
        'Vì dễ nhầm vị trí tham số và khó biết từng giá trị đại diện cho trường nào',
        'Vì Java không cho phép constructor nhiều hơn 5 tham số',
        'Vì constructor dài không thể có giá trị mặc định',
      ],
      answer: 1,
      explain: `Khi nhiều tham số cùng kiểu (ví dụ nhiều trường long), người đọc test không biết giá trị thứ 3 là tổng tiền hay phí ship nếu không mở định nghĩa constructor. Builder đặt tên rõ ràng cho mỗi trường, giải quyết vấn đề này. (A) sai vì tốc độ không phải vấn đề chính; (C) sai vì Java không giới hạn số tham số constructor; (D) sai vì constructor có thể có giá trị mặc định qua overload, nhưng đó không phải điểm mấu chốt.`,
    },
    {
      q: 'Object Mother khác builder fluency ở điểm nào?',
      options: [
        'Object Mother chạy nhanh hơn builder',
        'Object Mother gói một tình huống nghiệp vụ hoàn chỉnh vào phương thức tên đọc được, builder chỉ thiết lập từng trường',
        'Object Mother chỉ dùng cho đối tượng đơn giản, builder dùng cho đối tượng phức tạp',
        'Không có khác biệt, hai cách hoàn toàn giống nhau',
      ],
      answer: 1,
      explain: `Object Mother trả đối tượng mẫu cho tình huống cụ thể (ví dụ {{donHangDaThanhToan()}}), tên phương thức nói rõ tình huống. Builder chỉ thiết lập từng trường, test tự ghép thành tình huống. (A) sai vì tốc độ không phải yếu tố phân biệt; (C) sai vì cả hai đều dùng cho đối tượng phức tạp; (D) sai vì chúng phục vụ mục đích khác nhau.`,
    },
    {
      q: 'Object Mother trả đối tượng mới mỗi lần gọi. Điều gì sẽ xảy ra nếu dùng biến tĩnh chia sẻ?',
      options: [
        'Test chạy nhanh hơn vì không tạo đối tượng mới',
        'Test A sửa đối tượng mẫu sẽ làm test B đọc sai, gây flaky theo thứ tự chạy',
        'Java ném exception vì không cho phép biến tĩnh trong test',
        'Không có hậu quả gì, tất cả test vẫn xanh',
      ],
      answer: 1,
      explain: `Nếu Object Mother lưu đối tượng mẫu trong biến tĩnh, mọi test chia sẻ cùng một đối tượng. Test A thay đổi một trường thì test B đọc thấy giá trị đã đổi — kết quả phụ thuộc thứ tự chạy, đây là nguyên nhân flaky kinh điển. Mỗi gọi phải trả bản mới.`,
    },
  ],
  related: ['testing-013', 'testing-026'],
  tags: ['test data builder', 'object mother', 'fluent builder', 'test readability', 'fixture', 'default values'],
},
{
  id: 'lesson-testing-032',
  track: 'testing',
  order: 32,
  title: 'Test code bất đồng bộ xác định: CompletableFuture, CountDownLatch và polling không dùng Thread.sleep',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu tại sao Thread.sleep làm test chậm và flaky khi test code bất đồng bộ: thời gian chờ cố định không khớp với thời gian thực tế của tác vụ',
    'Dùng CountDownLatch để chờ tác vụ bất đồng bộ hoàn thành với timeout, không chờ vô thời hạn',
    'Dùng CompletableFuture.get(timeout, unit) để lấy kết quả hoặc ném lỗi khi tác vụ quá lâu',
    'Viết helper pollUntil với khoảng polls cố định thay vì sleep một lần dài, kiểm tra điều kiện đến khi đúng hoặc hết thời gian',
  ],
  body: `**Tóm tắt:** Code bất đồng bộ (CompletableFuture, ExecutorService, listener, callback) là nguồn flaky hàng đầu khi test bằng Thread.sleep: sleep quá ngắn thì tác vụ chưa xong test đã khẳng định, sleep quá dài thì suite chậm thêm vài giây mỗi lần chạy. Cách làm đúng là dùng CountDownLatch để chờ tác vụ báo completion, CompletableFuture.get(timeout, unit) để lấy kết quả với giới hạn thời gian, và pollUntil để kiểm tra điều kiện lặp lại với khoảng cố định cho đến khi đúng hoặc hết hạn. Mọi chờ đều có timeout, test kết quả xác định trong mili giây, không phụ thuộc tốc độ máy.

### Vấn đề: Thread.sleep là kẻ thù của test bất đồng bộ
Giả sử dịch vụ xử lý đơn hàng gửi yêu cầu đến cổng thanh toán trên một luồng khác, rồi callback khi có kết quả. Test tự nhiên viết như sau:

~~~java
processor.xuLyDonHang("DH-1");
Thread.sleep(2000); // hy vọng 2 giây là đủ
eq("DA_XU_LY", processor.trangThai("DH-1"));
~~~

Ba vấn đề:

1. **Sleep quá ngắn**: tác vụ chưa hoàn thành nhưng test đã khẳng định → test đỏ dù code đúng. Đây là flaky difficult to reproduce vì đôi khi máy nhanh, đôi khi máy chậm.
2. **Sleep quá dài**: tác vụ xong sau 200 milliseconds nhưng test vẫn chờ 2 giây. Với 100 test như vậy, suite chậm thêm 200 giây mỗi lần chạy.
3. **Không rõ tác vụ xong hay chưa**: sau khi sleep, test không biết tác vụ đã hoàn thành hay vẫn đang chạy. Nếu tác vụ ném exception bên trong luồng khác, test vẫn xanh vì exception bị nuốt.

Thread.sleep cũng không deterministic: trên máy dev có CPU nhiều core thì 2 giây đủ, trên CI có ít CPU hơn thì 2 giây không đủ. Cùng code, máy khác, kết quả khác — định nghĩa của flaky.

### CountDownLatch: chờ tác vụ báo completion
CountDownLatch là bộ đếm ngược: luồng chính gọi {{await()}} để chờ, luồng worker gọi {{countDown()}} khi xong. Có thể đặt timeout để không chờ vô thời hạn:

~~~java
CountDownLatch latch = new CountDownLatch(1);
processor.xuLyDonHang("DH-1", () -> {
    // callback khi xong
    latch.countDown();
});
boolean done = latch.await(5, TimeUnit.SECONDS);
eq(true, done); // tác vụ đã báo xong trong 5 giây
eq("DA_XU_LY", processor.trangThai("DH-1"));
~~~

Nếu tác vụ không gọi {{countDown()}} trong 5 giây, {{await()}} trả false, test biết ngay tác vụ treo thay vì chờ vô thời hạn. Đây là cách chờ có giới hạn, rõ ràng và deterministic.

### CompletableFuture.get(timeout, unit): lấy kết quả hoặc ném lỗi
Nếu tác vụ trả kết quả qua {{CompletableFuture}}, dùng {{get(timeout, unit)}} để nhận kết quả hoặc ném exception khi quá lâu:

~~~java
CompletableFuture<String> future = processor.xuLyDonHangAsync("DH-1");
String ketQua = future.get(5, TimeUnit.SECONDS);
eq("DA_XU_LY", ketQua);
~~~

{{get()}} ném {{TimeoutException}} nếu quá hạn, {{ExecutionException}} nếu tác vụ ném exception bên trong, và {{InterruptedException}} nếu luồng chờ bị ngắt. Test bắt các exception này để khẳng định tác vụ thất bại đúng cách, thay vì để exception lênh láng crash toàn bộ suite.

### PollUntil: kiểm tra điều kiện lặp lại với khoảng cố định
Đôi khi không có callback và không có Future, chỉ có thể kiểm tra trạng thái qua method. Thay vì sleep một lần dài rồi kiểm tra một lần, dùng pollUntil: kiểm tra điều kiện mỗi {{interval}}, tối đa {{timeout}}:

~~~java
static boolean pollUntil(Supplier<Boolean> condition, long timeoutMillis, long intervalMillis) {
    long end = System.currentTimeMillis() + timeoutMillis;
    while (System.currentTimeMillis() < end) {
        if (condition.get()) return true;
        try { Thread.sleep(intervalMillis); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return false; }
    }
    return condition.get();
}
~~~

Test dùng:

~~~java
boolean ok = pollUntil(() => "DA_XU_LY".equals(processor.trangThai("DH-1")), 5000, 100);
eq(true, ok);
~~~

Polling mỗi 100 milliseconds, tối đa 5 giây: nếu tác vụ xong sau 300 milliseconds, test tiếp tục ngay lập tức, không cần chờ đến 5 giây. Nếu không bao giờ xong, test dừng sau 5 giây và báo thất bại. Cách này kết hợp được tốt nhất của hai thế giới: nhanh khi tác vụ xong sớm, có giới hạn khi tác vụ treo.

### Các pattern chờ và khi nào dùng
| Pattern | Dùng khi | Ưu điểm |
|---|---|---|
| CountDownLatch.await(timeout) | Có callback hoặc signal khi tác vụ xong | Chờ ngay khi có tín hiệu, có timeout |
| CompletableFuture.get(timeout, unit) | Tác vụ trả kết quả qua Future | Lấy kết quả trực tiếp, ném exception nếu lỗi |
| pollUntil(condition, timeout, interval) | Chỉ có thể kiểm tra trạng thái qua method | Linh hoạt, kiểm tra liên tục, có timeout |
| Thread.sleep(fixed) | Không bao giờ dùng trong test | Không có, chỉ gây chậm và flaky |

### Bẫy production hay gặp
- **CountDownLatch không timeout**: {{await()}} không tham số sẽ chờ vô thời hạn nếu tác vụ không bao giờ gọi {{countDown()}}, treo cả suite. Luôn dùng overload có timeout.
- **CompletableFuture.get() không timeout**: cùng vấn đề, chờ vô thời hạn. Dùng {{get(timeout, unit)}}.
- **Exception trong luồng worker bị nuốt**: nếu tác vụ ném exception nhưng không ghi vào Future, test không biết. Luôn kiểm tra {{isCompletedExceptionally()}} hoặc bắt {{ExecutionException}}.
- **Thread.sleep làm test phụ thuộc tốc độ máy**: xanh trên máy dev, đỏ trên CI. Thay bằng CountDownLatch hoặc pollUntil với timeout.
- **Chờ quá lâu trong pollUntil**: interval quá lớn hoặc timeout quá lớn làm test chậm. Interval 100-200ms, timeout 5-10s là đủ cho hầu hết trường hợp.

### Ví dụ đời thực: sleep 5 giây làm suite tăng 500 giây
Một hệ thống xử lý thanh toán có 100 test bất đồng bộ, mỗi test dùng {{Thread.sleep(5000)}} để chờ cổng trả lời. Trung bình tác vụ xong sau 300 milliseconds, nhưng mỗi test vẫn chờ 5 giây → 500 giây chỉ để chờ. Sau khi đổi sang CountDownLatch với timeout 5 giây, mỗi test tiếp tục ngay khi tác vụ báo xong, suite giảm từ 500 giây xuống còn dưới 30 giây. Đồng thời bắt được 3 trường hợp tác vụ treo không bao giờ gọi callback — lỗi trước đây bị che bởi sleep 5 giây rồi test vẫn xanh vì không kiểm tra xem tác vụ có thực sự hoàn thành không.

### Trả lời mẫu khi phỏng vấn
"Khi được hỏi 'test code bất đồng bộ sao cho không flaky', tôi nói: không bao giờ dùng Thread.sleep với thời gian cố định, vì nó hoặc ngắn dẫn đến test đỏ vô cớ, hoặc dài làm suite chậm. Tôi dùng CountDownLatch khi có callback signal, CompletableFuture.get(timeout, unit) khi tác vụ trả kết quả, và pollUntil khi chỉ có thể kiểm tra trạng thái. Mọi chờ đều có timeout để không chờ vô thời hạn, và test bắt các exception như TimeoutException hoặc ExecutionException để biết tác vụ thất bại đúng cách. Cách này test chạy xác định, nhanh khi tác vụ xong sớm, và vẫn phát hiện được tác vụ treo."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Thread.sleep trong test bất đồng bộ sai ở đâu?", "CountDownLatch và CompletableFuture.get khác nhau ở điểm nào?", "Nếu tác vụ không bao giờ gọi countDown thì test sẽ ra sao?", và cho một đoạn code dùng CompletableFuture rồi hỏi cách test không flaky. Câu trả lời tốt: nêu ba pattern chờ (CountDownLatch, Future.get với timeout, pollUntil), nhấn mạnh mọi chờ đều có timeout, và kể ví dụ sleep làm suite chậm hoặc che lỗi tác vụ treo. Bài tập dưới đây bắt bạn tự viết processor bất đồng bộ và test bằng các pattern này.`,
  exercises: [
    {
      title: 'DonHangProcessor bất đồng bộ và test bằng CountDownLatch, CompletableFuture, pollUntil',
      prompt: `Cho sẵn interface {{DonHangProcessor}} có method {{xuLyDonHangAsync(String maDon)}} trả {{CompletableFuture<String>}} và method {{trangThai(String maDon)}} trả trạng thái đơn hàng (ban đầu null). Hãy hoàn thiện:\n\n1. {{DonHangProcessorImpl}}: xử lý đơn hàng trên luồng riêng (dùng {{ExecutorService}} một luồng), sau khoảng thời gian xử lý (ví dụ 100-300ms) đặt trạng thái là {{DA_XU_LY}} và hoàn tất CompletableFuture. Nếu mã đơn bắt đầu bằng {{LOI-}}, CompletableFuture hoàn tấtExceptional với {{RuntimeException}}.\n2. {{TestHelper.pollUntil(Supplier<Boolean>, long, long)}}: kiểm tra điều kiện mỗi {{intervalMillis}}, tối đa {{timeoutMillis}}, trả true nếu điều kiện đúng trước khi hết thời gian.\n\nTest sẽ dùng CountDownLatch để chờ callback, CompletableFuture.get(timeout, unit) để lấy kết quả, và pollUntil để kiểm tra trạng thái.`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.function.Supplier;

interface DonHangProcessor {
    CompletableFuture<String> xuLyDonHangAsync(String maDon);
    String trangThai(String maDon);
}

class TestHelper {
    static boolean pollUntil(Supplier<Boolean> condition, long timeoutMillis, long intervalMillis) {
        throw new UnsupportedOperationException("TODO");
    }
}

class DonHangProcessorImpl implements DonHangProcessor {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Map<String, String> status = new ConcurrentHashMap<>();

    @Override public CompletableFuture<String> xuLyDonHangAsync(String maDon) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public String trangThai(String maDon) {
        return status.get(maDon);
    }

    void shutdown() { executor.shutdown(); }
}`,
      tests: `import java.util.*;
import java.util.concurrent.*;
import java.util.function.Supplier;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        DonHangProcessor processor = new DonHangProcessorImpl();
        try {
            check("CompletableFuture.get tra ket qua duoc trong timeout", () -> {
                CompletableFuture<String> future = processor.xuLyDonHangAsync("DH-1");
                try { eq("DA_XU_LY", future.get(5, TimeUnit.SECONDS)); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); }
                catch (ExecutionException e) { throw new RuntimeException(e); }
                catch (TimeoutException e) { throw new RuntimeException(e); }
            });
            check("trang thai da duoc cap nhat sau khi future hoan tat", () -> {
                CompletableFuture<String> future = processor.xuLyDonHangAsync("DH-2");
                try { future.get(5, TimeUnit.SECONDS); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); }
                catch (ExecutionException e) { throw new RuntimeException(e); }
                catch (TimeoutException e) { throw new RuntimeException(e); }
                eq("DA_XU_LY", processor.trangThai("DH-2"));
            });
            check("ma don bat dau boi LOI- gay exception tren future", () -> {
                CompletableFuture<String> future = processor.xuLyDonHangAsync("LOI-DH-3");
                boolean threw = false;
                try { future.get(5, TimeUnit.SECONDS); }
                catch (ExecutionException e) { threw = true; }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); threw = true; }
                catch (TimeoutException e) { threw = true; }
                eq(true, threw);
            });
            check("pollUntil tra true khi dieu kiện dung trước khi het thoi gian", () -> {
                boolean ok = TestHelper.pollUntil(() -> "DA_XU_LY".equals(processor.trangThai("DH-4")), 5000, 100);
                processor.xuLyDonHangAsync("DH-4");
                ok = TestHelper.pollUntil(() -> "DA_XU_LY".equals(processor.trangThai("DH-4")), 5000, 100);
                eq(true, ok);
            });
            check("pollUntil tra false khi het thoi gian va dieu kiện van sai", () -> {
                boolean ok = TestHelper.pollUntil(() -> "DA_XU_LY".equals(processor.trangThai("KHONG-GI-DAU")), 500, 100);
                eq(false, ok);
            });
            check("CountDownLatch cho phep cho callback voi timeout", () -> {
                CountDownLatch latch = new CountDownLatch(1);
                CompletableFuture<String> future = processor.xuLyDonHangAsync("DH-5");
                future.thenAccept(r -> latch.countDown());
                boolean done;
                try { done = latch.await(5, TimeUnit.SECONDS); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); done = false; }
                eq(true, done);
            });
        } finally {
            ((DonHangProcessorImpl) processor).shutdown();
        }
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.function.Supplier;

interface DonHangProcessor {
    CompletableFuture<String> xuLyDonHangAsync(String maDon);
    String trangThai(String maDon);
}

class TestHelper {
    static boolean pollUntil(Supplier<Boolean> condition, long timeoutMillis, long intervalMillis) {
        long end = System.currentTimeMillis() + timeoutMillis;
        while (System.currentTimeMillis() < end) {
            if (condition.get()) return true;
            try { Thread.sleep(intervalMillis); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return false; }
        }
        return condition.get();
    }
}

class DonHangProcessorImpl implements DonHangProcessor {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Map<String, String> status = new ConcurrentHashMap<>();

    @Override public CompletableFuture<String> xuLyDonHangAsync(String maDon) {
        CompletableFuture<String> future = new CompletableFuture<>();
        executor.submit(() -> {
            try {
                Thread.sleep(100 + (long)(Math.random() * 200)); // 100-300ms
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                future.completeExceptionally(e);
                return;
            }
            if (maDon.startsWith("LOI-")) {
                future.completeExceptionally(new RuntimeException("loi xu ly " + maDon));
            } else {
                status.put(maDon, "DA_XU_LY");
                future.complete("DA_XU_LY");
            }
        });
        return future;
    }

    @Override public String trangThai(String maDon) {
        return status.get(maDon);
    }

    void shutdown() { executor.shutdown(); }
}`,
      hints: [
        'Dùng executor.submit(() -> { ... }) để chạy xử lý trên luồng riêng, trong lambda đặt status và complete future.',
        'Nếu maDon.startsWith("LOI-") gọi future.completeExceptionally(new RuntimeException(...)), ngược lại future.complete("DA_XU_LY").',
        'pollUntil: tính end = System.currentTimeMillis() + timeoutMillis, lặp khi chưa hết hạn, kiểm tra condition(), sleep intervalMillis, cuối cùng kiểm tra lại một lần.',
        'CountDownLatch: tạo với số 1, gọi countDown() trong thenAccept của future, await(timeout, unit) trên luồng chính.',
      ],
      explain: `Bài tập này chốt ba pattern test code bất đồng bộ không flaky:

- **CompletableFuture.get(timeout, unit)**: lấy kết quả trực tiếp, ném TimeoutException nếu quá lâu hoặc ExecutionException nếu tác vụ lỗi. Không chờ vô thời hạn.
- **CountDownLatch**: chờ tín hiệu completion từ callback, có timeout để phát hiện tác vụ treo.
- **pollUntil**: kiểm tra điều kiện lặp lại với interval cố định, trả ngay khi đúng, dừng khi hết timeout. Không dùng Thread.sleep với thời gian cố định lớn.

Mọi pattern đều có timeout, test kết quả xác định và không phụ thuộc tốc độ máy. Đây là mẫu mà mọi hệ thống Java xử lý bất đồng bộ nên áp dụng từ ngày đầu.`,
    },
  ],
  check: [
    {
      q: 'Vì sao Thread.sleep(5000) là lựa chọn xấu trong test code bất đồng bộ?',
      options: [
        'Vì sleep chạy nhanh hơn CountDownLatch',
        'Vì sleep quá ngắn làm test đỏ vô cớ, quá dài làm suite chậm, và không biết tác vụ có thật sự xong không',
        'Vì Java không cho phép sleep trong test',
        'Vì sleep chỉ dùng được trên luồng chính',
      ],
      answer: 1,
      explain: `Thread.sleep cố định không khớp với thời gian thực tế của tác vụ: ngắn thì test khẳng định trước khi xong (đỏ flaky), dài thì suite chậm. Thêm quan trọng, sau khi sleep test không biết tác vụ có hoàn thành hay vẫn đang chạy. CountDownLatch, Future.get(timeout) và pollUntil đều có timeout và biết được tác vụ xong hay chưa.`,
    },
    {
      q: 'CompletableFuture.get(5, TimeUnit.SECONDS) ném exception gì nếu tác vụ chưa xong sau 5 giây?',
      options: [
        'InterruptedException',
        'ExecutionException',
        'TimeoutException',
        'CompletionException',
      ],
      answer: 2,
      explain: `get(timeout, unit) ném TimeoutException nếu chưa hoàn thành trong khoảng thời gian cho phép. ExecutionException ném khi tác vụ ném exception bên trong, InterruptedException khi luồng chờ bị ngắt.`,
    },
    {
      q: 'pollUntil với timeout 500ms và interval 100ms, điều kiện không bao giờ đúng. Kết quả là gì?',
      options: [
        'Chờ vô thời hạn',
        'Trả true sau 500ms',
        'Trả false sau 500ms',
        'Ném TimeoutException',
      ],
      answer: 2,
      explain: `PollUntil kiểm tra đến khi hết timeout (500ms), nếu điều kiện vẫn sai thì trả false. Không chờ vô thời hạn và không ném exception.`,
    },
  ],
  related: ['testing-026', 'testing-027'],
  tags: ['async testing', 'completablefuture', 'countdownlatch', 'polluntil', 'deterministic', 'no thread sleep', 'timeout'],
},
{
  id: 'lesson-testing-033',
  track: 'testing',
  order: 33,
  title: 'Test double: stub, mock, fake và spy — viết fake repository cộng đếm lời gọi',
  level: 'mid',
  minutes: 25,
  goals: [
    'Phân biệt được stub, mock, fake và spy cùng mục đích dùng của từng loại',
    'Tự viết được fake repository lưu trong HashMap và spy ghi lại lời gọi bằng Java thuần, không cần Mockito',
    'Đếm số lần gọi repository để phát hiện khi service gọi database quá nhiều lần'
  ],
  body: `**Tóm tắt:** Test double (đối tượng giả lập) là một đối tượng thay thế cho một phụ thuộc thật (database, email, cổng thanh toán…) trong unit test. Có bốn loại phổ biến, khác nhau ở mục đích: stub trả lời câu hỏi bằng dữ liệu định trước, mock kiểm tra xem service đã gọi method nào bao nhiêu lần, fake là cài đặt đơn giản nhưng chạy đúng logic (ví dụ lưu trong HashMap), spy ghi lại mọi lời gọi để test kiểm tra sau. Bài học này dạy bạn viết tay fake repository và spy bằng Java thuần, không cần Mockito, rồi dùng số lần gọi repository để nhận ra khi service đang gọi database quá nhiều lần.

### Tại sao cần test double
Một unit test chỉ cần kiểm tra một đơn vị logic, ví dụ class tính phí đơn hàng. Nhưng đơn vị đó thường gọi ra ngoài: đọc database, gửi email, gọi API thanh toán. Nếu test thật sự gọi Postgres hay SMTP thì test sẽ chậm, dễ lỗi và không chạy được trên máy không có cơ sở hạ tầng. Test double là đối tượng thay thế cho collaborator (bên phối hợp — thành phần mà unit test gọi để hoàn thành công việc), được tạo riêng cho mục đích kiểm thử.

Bốn loại phổ biến, khác nhau ở mục đích chứ không phải ở cách viết:

| Loại | Nhiệm vụ | Ví dụ |
|---|---|---|
| Stub | Trả về dữ liệu định trước cho lời gọi | Cổng thanh toán luôn trả về thành công |
| Mock | Đặt kỳ vọng tương tác, kiểm tra số lần gọi | Khác định email gửi đúng một lần |
| Fake | Cài đặt thậm nhưng đơn giản hơn | Repository lưu trong HashMap |
| Spy | Ghi lại lời gọi để test kiểm tra sau | Lưu danh sách email đã gửi |

Stub và mock thường bị nhầm: stub trả lời câu hỏi, mock kiểm tra hành vi. Spy gắn với mock nhưng nhẹ hơn: nó chỉ ghi lại, test tự quyết định không có gì sau khi chạy. Fake thay cả một cấu trúc, phù hợp cho repository có trạng thái.

### Ví dụ minh hoạ: service đặt hàng
Xét OrderService đặt hàng: cần kiểm tra tồn kho sản phẩm, tính tiền và gửi email xác nhận.

~~~java
interface ProductRepository {
    Optional<Product> findById(String id);
    void reduceStock(String productId, int qty);
}

interface EmailNotifier {
    void send(String to, String subject, String body);
}

record Product(String id, String name, int stock, long price) {}

class OrderService {
    private final ProductRepository repo;
    private final EmailNotifier notifier;
    OrderService(ProductRepository repo, EmailNotifier notifier) {
        this.repo = repo; this.notifier = notifier;
    }
    void placeOrder(String productId, int qty, String email) {
        Product p = repo.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("không tìm thấy sản phẩm " + productId));
        if (p.stock() < qty) throw new IllegalStateException("hết hàng");
        repo.reduceStock(productId, qty);
        notifier.send(email, "Đơn hàng xác nhận", "Đã xác nhận đơn hàng " + productId);
    }
}
~~~

{{Optional<Product>}} là lớp của JDK để biểu thị "có hoặc không có giá trị", dùng thay vì trả về null. {{record}} là cách viết ngắn của một lớp chỉ chứa dữ liệu (id, tên, tồn kho, giá) với các getter tự động. {{reduceStock}} giảm tồn kho; {{notifier.send}} gửi email.

### Stub: chỉ cần một câu trả lời
Stub dùng khi test cần collaborator trả về một giá trị cụ thể, không quan tâm nó bị gọi thế nào:

~~~java
class FixedPriceGateway implements PriceGateway {
    private final long price;
    FixedPriceGateway(long price) { this.price = price; }
    public long priceFor(String productId) { return price; } // luôn 15.000.000
}
~~~

Stub rất rẻ và không cần verify. Nhưng nếu bạn stub quá nhiều method để "chạy được", đó là dấu hiệu đối tượng phụ thuộc quá nhiều thứ.

### Fake repository: thay cả một cấu trúc
Fake không phải "trả dữ liệu giả" đơn thuần. Nó cũng implements cùng interface với cơ sở dữ liệu thật, nhưng bằng cấu trúc dữ liệu đơn giản và giữ đúng nghĩa nghiệp vụ:

~~~java
class CountingProductRepository implements ProductRepository {
    private final Map<String, Product> products = new HashMap<>();
    int findByIdCalls = 0;
    int reduceStockCalls = 0;

    @Override public Optional<Product> findById(String id) {
        findByIdCalls++;
        return Optional.ofNullable(products.get(id));
    }

    @Override public void reduceStock(String productId, int qty) {
        reduceStockCalls++;
        Product p = products.get(productId);
        products.put(productId, new Product(p.id(), p.name(), p.stock() - qty, p.price()));
    }

    void add(Product p) { products.put(p.id(), p); }
    int totalCalls() { return findByIdCalls + reduceStockCalls; }
}
~~~

{{HashMap}} là cấu trúc dữ liệu của JDK lưu cặp khóa–giá trị, tra theo khóa gần như O(1). Vì fake lưu trong bộ nhớ, test được cả chuỗi đọc–sửa–ghi: thêm sản phẩm, gọi đặt hàng, rồi đọc lại số lượng tồn. Test không biết service gọi findById hay reduceStock bao nhiêu lần, nên refactor trong service không làm hỏng test đó. Fake đặc biệt hợp với repository, gateway, cache — những collaborator có trạng thái.

Chi phí: fake là code phải bảo trì. Nếu fake xử lý khác thực tế (giảm tồn kho không có ràng buộc âm) thì test xanh mà production lại sai. Giữ fake nhỏ, chỉ mô phỏng hành vi test thực tế được đến.

### Spy: ghi lại để kiểm tra sau
Khi tác vụ phụ không quan sát được qua trạng thái, dùng spy hoặc mock để kiểm tra tương tác. Một spy viết tay rất đơn giản:

~~~java
class RecordingEmailNotifier implements EmailNotifier {
    private final List<String> sent = new ArrayList<>();
    @Override public void send(String to, String subject, String body) {
        sent.add(to + "||" + subject);
    }
    List<String> sent() { return sent; }
}
~~~

Sau khi chạy service, test khẳng định {{sent}} có 1 phần tử và không có email của người mua. Đây là interaction verification (kiểm tra tương tác) — không thuộc tư duy state verification (kiểm tra trạng thái cuối), nên dễ đọc và dễ debug hơn verify(notifier).send(...).

Đếm lần gọi để phát hiện lỗi: fake repository có biến đếm findByIdCalls và reduceStockCalls. Nếu service gọi findById hai lần cho cùng một sản phẩm (một trong validate, một trong xử lý), test sẽ bắt được qua assertion findByIdCalls == 1. Đây là cách nhẹ để chuyển "không biết service gọi database nhiều lần" thành "test xác định số lần gọi".

### Lỗi hay gặp
- Quên tăng biến đếm trong fake, nên test không bao giờ thấy lần gọi thật.
- Trả collection nội bộ (như {{sent}} trực tiếp) thay vì bản sao, khiến test có thể sửa dữ liệu của fake.
- Trong OrderService vẫn gọi reduceStock sau khi đã kiểm tra hết hàng, nên fake không phát hiện được lỗi thứ tự.
- Dùng mock cho mọi thứ, kể cả logic thuần, rồi test vỡ mỗi khi refactor nội bộ.

### Kết luận: chọn cái nào
| Tình huống | Nên dùng | Lý do |
|---|---|---|
| Cần dữ liệu vào cố định | Stub | Một giá trị cố định là đủ |
| Xác minh gửi email thanh toán | Mock hoặc spy | Tác vụ phụ không quan sát được qua trạng thái |
| Test chuỗi đọc–ghi repository | Fake | Test được trạng thái cuối, không khoá số lần gọi |
| Value object, DTO | Không double | Tạo object thừa rất rẻ và dùng đúng |

Quy tắc thực dụng: mock ở bề hệ thống (system boundary — chỗ service tiếp xúc thế giới bên ngoài), fake ở bề tầng (tầng — lớp trong ứng dụng), logic thuần thì không cần double nào. Nếu một class cần mock 6 dependency, vấn đề không ở test mà ở thiết kế: class đang ôm quá nhiều trách nhiệm.

### Ví dụ thực tế: đơn hàng hết hàng không gửi email
Một team viết OrderService. Ban đầu test chỉ kiểm tra kết quả đặt hàng thành công. Sau khi thêm lỗi hết hàng, dev sửa service nhầm giảm tồn kho khi hết hàng nhưng quên xoá notifier.send. Test cũ vẫn xanh vì chỉ kiểm tra kết quả trả về, không kiểm tra số lần gọi notifier. Sau khi thêm spy RecordingEmailNotifier và assert sent.size() == 0 cho trường hợp hết hàng, lỗi được bắt trước khi deploy. Kết quả: test nhìn cả kết quả (state) và cả tác vụ phụ (interaction), không bỏ lỗi ở một bên.

> Senior tip: khi review test, hỏi "ngày mai nếu tôi đổi cách cài đặt bên trong service, test có vỡ không?". Nếu có mà hành vi nghiệp vụ không đổi, test đang kiểm tra implementation chứ không kiểm tra hợp tác. Đối tượng tốt giữ tỉ lệ verify interaction thấp, chỉ ở những biện pháp như thanh toán, thông báo và sự kiện.

### Trả lời mẫu khi phỏng vấn
"Khi interviewer hỏi phân biệt stub, mock, fake và spy, tôi sẽ nói: stub là người trả lời câu hỏi — chỉ có dữ liệu định trước cho một lời gọi cụ thể, không kiểm tra cách được gọi. Mock là người kiểm tra hành vi — đặt kỳ vọng method nào được gọi, bao nhiêu lần, với tham số nào. Fake là cấu trúc đơn giản nhưng chạy đúng logic — ví dụ repository lưu trong HashMap, giữ nghĩa nghiệp vụ. Spy ghi lại lời gọi để test kiểm tra sau, nhẹ hơn mock vì không đặt kỳ vọng trước, test tự quyết định không có gì sau khi chạy. Tôi chọn fake cho repository vì nó cho phép test cả chuỗi đọc–sửa–ghi mà không khoá vào số lần gọi method, nên refactor trong service không làm hỏng test. Mock chỉ dùng cho tác vụ phụ không quan sát được qua trạng thái, như gửi email hoặc thanh toán. Quy tắc thực dụng: mock ở bề hệ thống, fake ở bề tầng, logic thuần thì không cần double nào."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Stub khác mock ở đâu?", "Fake khác mock như thế nào?", "Vì sao mock quá nhiều là code smell", và "một class có 6 dependency, bạn test như thế nào?". Câu trả lời tốt không liệt kê định nghĩa mà nói rõ bạn đang kiểm tra state hay interaction, và vì sao chọn cách đó. Bài tập dưới đây bắt bạn tự viết fake repository và spy thay vì học thuộc.`,
  exercises: [
    {
      title: 'Viết fake repository và spy email cho OrderService',
      prompt: `Cho ProductRepository, EmailNotifier, Product và OrderService khung. Hoàn thiện hai test double:

1. CountingProductRepository: lưu sản phẩm trong HashMap theo id. findById(id) trả Optional.empty() nếu chưa có, ngược lại trả sản phẩm đã lưu, và tăng findByIdCalls. reduceStock(id, qty) giảm số lượng tồn kho và tăng reduceStockCalls. totalCalls() trả tổng hai biến đếm.
2. RecordingEmailNotifier: mỗi lần send(to, subject, body) được gọi thì thêm chuỗi to + "||" + subject vào danh sách; sent() trả danh sách đó để test kiểm tra.

Không cần Mockito. Test sẽ kiểm tra: fake giảm tồn kho đúng, khi hết hàng thì không giảm tồn kho và không gửi email, và số lần gọi repository.`,
      starter: `import java.util.*;

interface ProductRepository {
    Optional<Product> findById(String id);
    void reduceStock(String productId, int qty);
}

interface EmailNotifier {
    void send(String to, String subject, String body);
}

record Product(String id, String name, int stock, long price) {}

class CountingProductRepository implements ProductRepository {
    private final Map<String, Product> products = new HashMap<>();
    int findByIdCalls = 0;
    int reduceStockCalls = 0;

    void add(Product p) { products.put(p.id(), p); }

    @Override public Optional<Product> findById(String id) {
        throw new UnsupportedOperationException("TODO");
    }

    @Override public void reduceStock(String productId, int qty) {
        throw new UnsupportedOperationException("TODO");
    }

    int totalCalls() { return findByIdCalls + reduceStockCalls; }
}

class RecordingEmailNotifier implements EmailNotifier {
    private final List<String> sent = new ArrayList<>();
    @Override public void send(String to, String subject, String body) {
        throw new UnsupportedOperationException("TODO");
    }
    List<String> sent() { return sent; }
}

class OrderService {
    private final ProductRepository repo;
    private final EmailNotifier notifier;
    OrderService(ProductRepository repo, EmailNotifier notifier) {
        this.repo = repo; this.notifier = notifier;
    }
    void placeOrder(String productId, int qty, String email) {
        Product p = repo.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("khong tim thay san pham " + productId));
        if (p.stock() < qty) throw new IllegalStateException("het hang");
        repo.reduceStock(productId, qty);
        notifier.send(email, "Don hang xac nhan", "Da xac nhan don hang " + productId);
    }
}`,
      tests: `import java.util.*;

public class Main {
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
        check("fake tim kiem va giam ton kho", () -> {
            CountingProductRepository repo = new CountingProductRepository();
            repo.add(new Product("P1", "May tinh", 10, 15_000_000L));
            eq(Optional.of(new Product("P1", "May tinh", 10, 15_000_000L)), repo.findById("P1"));
            eq(Optional.empty(), repo.findById("P2"));
            repo.reduceStock("P1", 3);
            eq(7, repo.findById("P1").orElseThrow().stock());
            eq(3, repo.findByIdCalls);
            eq(1, repo.reduceStockCalls);
            eq(4, repo.totalCalls());
        });
        check("dat hang thanh cong: goi repository mot lan va gui mot email", () -> {
            CountingProductRepository repo = new CountingProductRepository();
            repo.add(new Product("P1", "May tinh", 10, 15_000_000L));
            RecordingEmailNotifier notifier = new RecordingEmailNotifier();
            OrderService svc = new OrderService(repo, notifier);
            svc.placeOrder("P1", 2, "a@example.com");
            eq(8, repo.findById("P1").orElseThrow().stock());
            eq(2, repo.findByIdCalls);
            eq(1, repo.reduceStockCalls);
            eq(1, notifier.sent().size());
            eq("a@example.com||Don hang xac nhan", notifier.sent().get(0));
        });
        check("het hang: khong giam ton va khong gui email", () -> {
            CountingProductRepository repo = new CountingProductRepository();
            repo.add(new Product("P1", "May tinh", 1, 15_000_000L));
            RecordingEmailNotifier notifier = new RecordingEmailNotifier();
            OrderService svc = new OrderService(repo, notifier);
            boolean threw = false;
            try { svc.placeOrder("P1", 5, "a@example.com"); }
            catch (IllegalStateException e) { threw = true; }
            eq(true, threw);
            eq(1, repo.findById("P1").orElseThrow().stock());
            eq(2, repo.findByIdCalls);
            eq(0, repo.reduceStockCalls);
            eq(0, notifier.sent().size());
        });
        check("san pham khong co: ngoai le va khong gui email", () -> {
            CountingProductRepository repo = new CountingProductRepository();
            RecordingEmailNotifier notifier = new RecordingEmailNotifier();
            OrderService svc = new OrderService(repo, notifier);
            boolean threw = false;
            try { svc.placeOrder("P9", 1, "a@example.com"); }
            catch (IllegalArgumentException e) { threw = true; }
            eq(true, threw);
            eq(1, repo.findByIdCalls);
            eq(0, repo.reduceStockCalls);
            eq(0, notifier.sent().size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

interface ProductRepository {
    Optional<Product> findById(String id);
    void reduceStock(String productId, int qty);
}

interface EmailNotifier {
    void send(String to, String subject, String body);
}

record Product(String id, String name, int stock, long price) {}

class CountingProductRepository implements ProductRepository {
    private final Map<String, Product> products = new HashMap<>();
    int findByIdCalls = 0;
    int reduceStockCalls = 0;

    void add(Product p) { products.put(p.id(), p); }

    @Override public Optional<Product> findById(String id) {
        findByIdCalls++;
        return Optional.ofNullable(products.get(id));
    }

    @Override public void reduceStock(String productId, int qty) {
        reduceStockCalls++;
        Product p = products.get(productId);
        products.put(productId, new Product(p.id(), p.name(), p.stock() - qty, p.price()));
    }

    int totalCalls() { return findByIdCalls + reduceStockCalls; }
}

class RecordingEmailNotifier implements EmailNotifier {
    private final List<String> sent = new ArrayList<>();
    @Override public void send(String to, String subject, String body) {
        sent.add(to + "||" + subject);
    }
    List<String> sent() { return sent; }
}

class OrderService {
    private final ProductRepository repo;
    private final EmailNotifier notifier;
    OrderService(ProductRepository repo, EmailNotifier notifier) {
        this.repo = repo; this.notifier = notifier;
    }
    void placeOrder(String productId, int qty, String email) {
        Product p = repo.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("khong tim thay san pham " + productId));
        if (p.stock() < qty) throw new IllegalStateException("het hang");
        repo.reduceStock(productId, qty);
        notifier.send(email, "Don hang xac nhan", "Da xac nhan don hang " + productId);
    }
}`,
      hints: [
        'Fake repository: findById tăng findByIdCalls++ rồi trả Optional.ofNullable(products.get(id)); reduceStock tăng reduceStockCalls++ rồi cập nhật sản phẩm trong map.',
        'Spy: send thêm chuỗi to + "||" + subject vào list; sent() trả danh sách.',
        'OrderService: kiểm tra tồn kho trước khi giảm tồn kho, nếu hết hàng thì ngăn chặn không giảm tồn kho và không gửi email.'
      ],
      explain: `Fake repository cung cấp dữ liệu dùng (để service tạo đơn hàng chính xác) cùng lúc quan sát hành vi (đếm số lần gọi).
- Đặt hàng thành công: service gọi findById 1 lần, reduceStock 1 lần, gửi 1 email.
- Hết hàng: service gọi findById 1 lần, reduceStock 0 lần, gửi 0 email.
- Sản phẩm không có: service gọi findById 1 lần, reduceStock 0 lần, gửi 0 email.
Lưu ý: một số test tự gọi repo.findById(...) để đọc kết quả, mỗi lần đó cũng tăng findByIdCalls; đếm nên hiểu là số lần gọi từ service cộng với lần tự kiểm tra của test.

Lỗi hay gặp: quên tăng biến đếm, trả collection nội bộ thay vì bản sao, hoặc trong OrderService vẫn gọi reduceStock sau khi đã kiểm tra hết hàng.`,
    },
  ],
  check: [
    {
      q: 'Loại test double nào nên dùng khi cần test cả chuỗi đọc–ghi repository mà không muốn phụ thuộc số lần gọi?',
      options: [
        'Stub chỉ trả giá trị định trước',
        'Mock kiểm tra tương tác theo kỳ vọng',
        'Fake lưu trong bộ nhớ, test được trạng thái cuối',
        'Spy chỉ ghi lại lời gọi mà không có dữ liệu'
      ],
      answer: 2,
      explain: 'Fake lưu trong bộ nhớ (HashMap) và chạy đúng logic, nên test được cả chuỗi đọc–ghi với trạng thái cuối mà không cần verify số lần gọi. Stub chỉ trả giá trị, mock kiểm tra tương tác, spy chỉ ghi lại lời gọi và không cung cấp dữ liệu repository chính xác.'
    },
    {
      q: 'Vì sao mock verify số lần gọi có thể làm test dễ vỡ khi refactor?',
      options: [
        'Vì mock chạy chậm hơn fake',
        'Vì verify khoá test vào số lần gọi nội bộ, refactor hợp lý cũng làm test đổ',
        'Vì Java không cho verify trên mock',
        'Vì mock cần database thật'
      ],
      answer: 1,
      explain: 'Số lần gọi nội bộ là chi tiết cài đặt. Nếu đổi hai lần save thành một lần saveAll để gộp, hành vi nghiệp vụ không đổi nhưng test verify số lần gọi sẽ đổ. Do đó quy tắc thực dụng là ưu tiên state verification khi có thể, chỉ verify interaction ở biện pháp như thanh toán và thông báo.'
    },
    {
      q: 'Spy khác mock ở điểm nào?',
      options: [
        'Spy cần Mockito, mock không cần',
        'Spy chỉ ghi lại lời gọi, test tự quyết định không có gì sau khi chạy; mock đặt kỳ vọng trước',
        'Spy chạy chậm hơn mock',
        'Không có khác biệt'
      ],
      answer: 1,
      explain: 'Spy không đặt kỳ vọng trước, nó chỉ lưu lời gọi và test đọc danh sách sau khi service chạy xong. Mock đặt kỳ vọng (ví dụ verify(email).send(...)) và test sẽ đổ nếu kỳ vọng không thoả.'
    },
  ],
  related: ['testing-003', 'testing-033'],
  tags: ['test double', 'stub', 'mock', 'fake', 'spy', 'repository'],
},
{
  id: 'lesson-testing-034',
  track: 'testing',
  order: 34,
  title: 'Tính phí trễ hạn theo ngày với Clock.fixed — kiểm soát thời gian trong test',
  level: 'mid',
  minutes: 25,
  goals: [
    'Hiểu vì sao gọi thời gian hệ thống trực tiếp (LocalDate.now(), Instant.now()) làm test phụ thuộc thời gian và không ổn định',
    'Dùng java.time.Clock để tiêm thời gian vào service và kiểm soát mốc hiện tại',
    'Viết test xác định cho dịch vụ tính phí trễ hạn theo ngày bằng Clock.fixed'
  ],
  body: `**Tóm tắt:** Thời gian là một dependency ẩn: LocalDate.now() và Instant.now() đọc đồng hồ thực tế nên test không kiểm soát được các mốc (trước hạn, đúng hạn, sau hạn). Giải pháp là tiêm java.time.Clock vào service và dùng Clock.fixed() trong test để "đóng băng" thời gian tại một mốc cố định, từ đó test được phí trễ hạn theo ngày mà không cần Thread.sleep. Bài này khác bài trial expiry trước ở chỗ tập trung vào phí phạt mỗi ngày trễ hạn, với một hạn duy nhất và so sánh ngày qua clock.

### Vấn đề: code phụ thuộc thời gian thực không kiểm thử được
Khi kiểm tra "hoá đơn đã quá hạn chưa", cách viết tự nhiên là so ngày hết hạn với ngày hiện tại:

~~~java
boolean isOverdue(LocalDate dueDate) {
    return LocalDate.now().isAfter(dueDate); // đọc đồng hồ thực
}
~~~

Vì sao không test được? Bạn không điều khiển được LocalDate.now(). Muốn test "phạt phí 10 ngày" phải chờ thật 10 ngày (không chấp nhận được), hoặc dùng Thread.sleep (chậm, flaky). Muốn test "đúng tại thời điểm hết hạn" thì không thể canh chính xác.

Thuật ngữ: flaky test (test không ổn định) là test lúc pass lúc fail dù code không đổi, thường do phụ thuộc thời gian thực, mạng hoặc thứ tự thực thi.

### Giải pháp: tiêm Clock
Dependency injection (tiêm phụ thuộc — đưa đối tượng cần dùng từ bên ngoài vào thay vì tự tạo bên trong) áp dụng được cho cả thời gian. JDK cung cấp java.time.Clock — lớp đại diện cho "nguồn thời gian hiện tại".

- Trong production: dùng Clock.systemUTC() hoặc Clock.systemDefaultZone() để lấy thời gian thực.
- Trong test: dùng Clock.fixed(instant, zone) để "đóng băng" thời gian tại một mốc cố định.

~~~java
import java.time.*;

class LateFeeService {
    private final Clock clock;
    private final long feePerDay; // phí phạt mỗi ngày trễ hạn

    LateFeeService(Clock clock, long feePerDay) {
        this.clock = clock;
        this.feePerDay = feePerDay;
    }

    // Ngày "hôm nay" theo clock đã tiêm
    LocalDate today() {
        return LocalDate.now(clock);
    }

    // Số ngày trễ hạn: nếu paidAt sau dueDate thì trả số ngày chênh lệch, ngược lại 0
    long overdueDays(LocalDate dueDate, LocalDate paidAt) {
        if (paidAt == null) paidAt = today();
        if (!paidAt.isAfter(dueDate)) return 0;
        return java.time.temporal.ChronoUnit.DAYS.between(dueDate, paidAt);
    }

    // Phí phạt = số ngày trễ * phí mỗi ngày
    long lateFee(LocalDate dueDate) {
        return overdueDays(dueDate, null) * feePerDay;
    }
}
~~~

Hoạt động thế nào:
1. clock.instant() trả Instant (mốc thời gian tuyệt đối trên trục UTC).
2. LocalDate.now(clock) chuyển Instant thành LocalDate theo múi giờ của clock.
3. Clock.fixed(fixedInstant, ZoneOffset.UTC) luôn trả cùng một fixedInstant dù gọi bao nhiêu lần — thời gian "đứng yên".

Ví dụ cụ thể: test dịch vụ phí trễ hạn
~~~java
LocalDate due = LocalDate.parse("2026-03-01");
Clock onDue = Clock.fixed(due.atStartOfDay(ZoneOffset.UTC).toInstant(), ZoneOffset.UTC);
LateFeeService svcOnDue = new LateFeeService(onDue, 10_000);
// Hôm nay đúng hạn -> trễ 0 ngày, phí 0
// svcOnDue.lateFee(due) == 0

Clock oneDayAfter = Clock.fixed(due.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant(), ZoneOffset.UTC);
LateFeeService svcAfter = new LateFeeService(oneDayAfter, 10_000);
// Hôm nay là ngày sau hạn -> trễ 1 ngày, phí 10.000
// svcAfter.lateFee(due) == 10_000

Clock fiveDaysAfter = Clock.fixed(due.plusDays(5).atStartOfDay(ZoneOffset.UTC).toInstant(), ZoneOffset.UTC);
// Trễ 5 ngày -> phí 50.000
// svcFive.lateFee(due) == 50_000
~~~

Vì sao xác định? Mọi mốc thời gian đều do bạn kiểm soát qua clock, không phụ thuộc đồng hồ máy hay tốc độ chạy test. Cùng input luôn cho cùng output.

### Biên (boundary) cần test
Với logic phí trễ hạn, các biên quan trọng:

~~~flow
title: Ba mốc biên khi kiểm tra phí trễ hạn bằng Clock
dir: TB
due[Ngày hạn dueDate] -> cmp{Ngày hôm nay so với hạn?}
cmp -> onTime[Trễ 0 ngày, phí 0]: trước hoặc bằng hạn
cmp -> late[Trễ N ngày, phí N * fee]: sau hạn
~~~

- Trước hoặc bằng hạn: trễ 0 ngày, phí 0. Ngày đúng hạn không tính trễ (khoảng [dueDate, paidAt) rỗng).
- 1 ngày sau hạn: trễ 1 ngày, phí = feePerDay.
- N ngày sau hạn: trễ N ngày, phí = N * feePerDay.

Clock.fixed đặt ngày hôm nay đúng tại từng mốc nên test được cả biên, thay vì phải chờ thật hoặc canh Thread.sleep không chính xác.

### Lỗi hay gặp
- Tạo LocalDate.now() hoặc Instant.now() trong method thay vì dùng clock đã tiêm: test vẫn phụ thuộc thời gian thực.
- Dùng new Date() / System.currentTimeMillis() trong service: khó thay thế. Nên gom vào một nguồn thời gian (clock) duy nhất.
- Sai phép tính số ngày trễ: dùng ChronoUnit.DAYS.between để tính khoảng cách ngày, không cộng trừ miligiây tay.
- paidAt null: phải mặc định là today() theo clock, để test có thể kiểm soát ngày "hôm nay".
- So sánh ngày bằng equals sau khi đọc database: ngày trong database có thể mất phần lẻ. Dùng clock cố định trong test hoặc cắt giờ trước khi so.

### Ví dụ đời thực: hoá đơn điện tử phát sinh phí trễ hạn 10.000 đồng/ngày
Một dịch vụ hoá đơn điện tử: hoá đơn có ngày hạn, nếu khách thanh toán muộn thì phạt 10.000 đồng mỗi ngày trễ. Ban đầu dev viết LocalDate.now() trong service, test dùng ngày cố định nên vẫn xanh. Khi lên production, server chạy múi giờ khác nhau ở từng vùng, hoá đơn đến hạn sớm hơn dự kiến, khách phát sinh phí sai. Sau khi đổi sang Clock injection và test với Clock.fixed ở ba mốc (trước hạn, đúng hạn, sau hạn), lỗi không còn xuất hiện. Test chạy dưới 10 miligiây và bắt được biên "đúng hạn" một cách rõ ràng.

> Senior tip: hãy trích xuất thời gian thành một dependency duy nhất thay vì gọi đồng hồ ở nhiều nơi. Khi mọi chỗ dùng cùng một Clock, test chỉ cần thay một cục Clock.fixed là kiểm soát được toàn bộ mốc thời gian, và production không phải sửa code riêng cho test.

### Trả lời mẫu khi phỏng vấn
"Khi hỏi cách test code phụ thuộc thời gian, tôi nói: trước hết nhận ra LocalDate.now() và Instant.now() là dependency ẩn — test không điều khiển được nó. Giải pháp là tiêm java.time.Clock vào service: production truyền Clock.systemUTC(), test truyền Clock.fixed() để đóng băng tại một mốc cố định. Với phí trễ hạn, tôi test ba biên: trước hạn (phí 0), đúng hạn (phí 0), 1 ngày sau hạn (phí = feePerDay) và N ngày sau hạn (phí = N * feePerDay). Tôi dùng LocalDate qua clock để mô phỏng ngày 'hôm nay' có thể kiểm soát, và không bao giờ dùng Thread.sleep trong unit test vì nó làm suite chậm và flaky khi tải cao. Trong Spring Boot 3, khai báo @Bean Clock clock() và tiêm vào service; trong test thay bằng clock cố định."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao test code phụ thuộc thời gian?", "Tại sao không dùng Thread.sleep trong unit test?", "Clock.fixed khác Clock.offset ở đâu?". Câu trả lời tốt: trích xuất thời gian thành dependency (Clock), tiêm Clock.fixed trong test để kiểm soát mốc thời gian, bao phủ cả biên (trước/đúng/sau hạn). Nhắc thêm: trong Spring Boot 3 có thể khai báo @Bean Clock clock() và tiêm vào service; trong test thay bằng clock cố định. Bài tập dưới đây bắt bạn viết LateFeeService tính phí trễ hạn theo ngày bằng Clock.fixed.`,
  exercises: [
    {
      title: 'Viết LateFeeService tính phí trễ hạn theo ngày bằng Clock',
      prompt: `Cho class khung LateFeeService. Hoàn thiện:

- Constructor nhận Clock clock và long feePerDay.
- LocalDate today(): trả ngày hiện tại theo clock (LocalDate.now(clock)).
- long overdueDays(LocalDate dueDate, LocalDate paidAt): trả số ngày trễ hạn. Nếu paidAt == null dùng today(). Nếu paidAt không sau dueDate trả 0. Ngược lại trả ChronoUnit.DAYS.between(dueDate, paidAt).
- long lateFee(LocalDate dueDate): trả overdueDays(dueDate, null) * feePerDay.

Test sẽ dùng Clock.fixed ở các mốc cố định, nên kết quả không phụ thuộc thời gian chạy thực.`,
      starter: `import java.time.*;
import java.time.temporal.ChronoUnit;

class LateFeeService {
    private final Clock clock;
    private final long feePerDay;

    LateFeeService(Clock clock, long feePerDay) {
        this.clock = clock;
        this.feePerDay = feePerDay;
    }

    LocalDate today() {
        throw new UnsupportedOperationException("TODO");
    }

    long overdueDays(LocalDate dueDate, LocalDate paidAt) {
        throw new UnsupportedOperationException("TODO");
    }

    long lateFee(LocalDate dueDate) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Clock at(LocalDate d) {
        return Clock.fixed(d.atStartOfDay(ZoneOffset.UTC).toInstant(), ZoneOffset.UTC);
    }
    public static void main(String[] args) {
        LocalDate due = LocalDate.parse("2026-03-01");

        check("today tra ngay theo clock", () -> {
            LateFeeService svc = new LateFeeService(at(LocalDate.parse("2026-03-10")), 10_000);
            eq(LocalDate.parse("2026-03-10"), svc.today());
        });

        check("thanh toan truoc han: tre 0 ngay", () -> {
            LateFeeService svc = new LateFeeService(at(LocalDate.parse("2026-02-28")), 10_000);
            eq(0L, svc.overdueDays(due, LocalDate.parse("2026-02-28")));
        });

        check("thanh toan dung han: tre 0 ngay, phi 0", () -> {
            LateFeeService svc = new LateFeeService(at(due), 10_000);
            eq(0L, svc.overdueDays(due, due));
            eq(0L, svc.lateFee(due));
        });

        check("tre 1 ngay: phi = 1 * feePerDay", () -> {
            LateFeeService svc = new LateFeeService(at(due.plusDays(1)), 10_000);
            eq(1L, svc.overdueDays(due, null));
            eq(10_000L, svc.lateFee(due));
        });

        check("tre 5 ngay: phi = 5 * feePerDay", () -> {
            LateFeeService svc = new LateFeeService(at(due.plusDays(5)), 10_000);
            eq(5L, svc.overdueDays(due, null));
            eq(50_000L, svc.lateFee(due));
        });

        check("paidAt null mac dinh la today theo clock", () -> {
            LateFeeService svc = new LateFeeService(at(due.plusDays(3)), 10_000);
            eq(3L, svc.overdueDays(due, null));
        });

        check("khong phu thoc thoi gian chay thuc", () -> {
            LateFeeService svc1 = new LateFeeService(at(due.plusDays(1)), 10_000);
            LateFeeService svc2 = new LateFeeService(at(due.plusDays(1)), 10_000);
            eq(svc1.lateFee(due), svc2.lateFee(due));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;

class LateFeeService {
    private final Clock clock;
    private final long feePerDay;

    LateFeeService(Clock clock, long feePerDay) {
        this.clock = clock;
        this.feePerDay = feePerDay;
    }

    LocalDate today() {
        return LocalDate.now(clock);
    }

    long overdueDays(LocalDate dueDate, LocalDate paidAt) {
        if (paidAt == null) paidAt = today();
        if (!paidAt.isAfter(dueDate)) return 0;
        return ChronoUnit.DAYS.between(dueDate, paidAt);
    }

    long lateFee(LocalDate dueDate) {
        return overdueDays(dueDate, null) * feePerDay;
    }
}`,
      hints: [
        'today() chỉ có thể return LocalDate.now(clock).',
        'overdueDays: nếu paidAt == null thì paidAt = today(); nếu !paidAt.isAfter(dueDate) trả 0; ngược lại trả ChronoUnit.DAYS.between(dueDate, paidAt).',
        'lateFee: return overdueDays(dueDate, null) * feePerDay.'
      ],
      explain: `LateFeeService lấy thời gian hiện tại duy nhất qua clock, nên hoàn toàn kiểm soát được trong test.
- today() trả ngày theo clock (LocalDate.now(clock)).
- overdueDays định nghĩa "trễ hạn" là paidAt sau dueDate, tính khoảng cách ngày bằng ChronoUnit.DAYS.between.
- lateFee = số ngày trễ * phí mỗi ngày.

Lỗi hay gặp: dùng paidAt.isAfter(dueDate) để bỏ qua trước và bằng hạn, hoặc gọi LocalDate.now() không qua clock làm test không xác định.`,
    },
  ],
  check: [
    {
      q: 'Vì sao LocalDate.now() trong service làm test không viết được?',
      options: [
        'Vì LocalDate.now() chạy chậm hơn Clock.instant()',
        'Vì thời gian thực thay đổi liên tục nên không kiểm soát được mốc "hôm nay" trong test, làm test phụ thuộc thời gian và có thể không ổn định',
        'Vì LocalDate.now() không hoạt động trên Java 17',
        'Vì LocalDate không so sánh được với nhau'
      ],
      answer: 1,
      explain: 'LocalDate.now() đọc đồng hồ hệ thống thực — mỗi lần gọi có thể trả giá trị khác. Test không thể "đóng băng" hoặc tua thời gian để kiểm tra biên hết hạn, nên phải dùng Thread.sleep (chậm, flaky) hoặc chấp nhận test yếu. Tiêm Clock cho phép thay bằng Clock.fixed/offset để kiểm soát toàn bộ.'
    },
    {
      q: 'Clock.fixed giúp gì trong test phí trễ hạn?',
      options: [
        'Vì Clock.fixed chạy nhanh hơn LocalDate.now()',
        'Vì nó đóng băng thời gian tại mốc cố định, test được các biên trước/đúng/sau hạn mà không phải chờ thật',
        'Vì Java bắt buộc dùng Clock.fixed trong test',
        'Vì Clock.fixed tự chạy theo thời gian thực'
      ],
      answer: 1,
      explain: 'Clock.fixed luôn trả cùng một Instant, nên bạn có thể đặt "hôm nay" đúng ở từng mốc muốn kiểm tra (trước hạn, đúng hạn, sau hạn). Test chạy tắc lược và xác định. Clock.fixed không tự chạy — đó là tính chất của Clock.systemUTC.'
    },
    {
      q: 'overdueDays trả 0 trong trường hợp nào?',
      options: [
        'Khi paidAt sau dueDate',
        'Khi paidAt bằng null',
        'Khi paidAt trước hoặc bằng dueDate',
        'Khi feePerDay bằng 0'
      ],
      answer: 2,
      explain: 'Nếu paidAt không sau dueDate (trước hoặc bằng) thì không có ngày trễ, trả 0. Chỉ khi paidAt sau dueDate mới tính khoảng cách ngày. paidAt null mặc định là today() theo clock, không tự động trả 0. feePerDay 0 chỉ làm phí bằng 0, không ảnh hưởng số ngày trễ.'
    },
  ],
  related: ['testing-002', 'testing-047'],
  tags: ['Clock', 'time', 'late fee', 'testing', 'deterministic', 'java-time'],
},
{
  id: 'lesson-testing-035',
  track: 'testing',
  order: 35,
  title: 'Seam cho dependency ẩn: bọc static, new và UUID sau port thay vì mockStatic — test luồng đặt hàng',
  level: 'senior',
  minutes: 30,
  goals: [
    'Nhận ra các dạng dependency ẩn làm code khó unit test: gọi static ra hệ thống ngoài, {{new}} client ngay trong logic, sinh {{UUID}} hay thời gian tại chỗ',
    'Biết chính xác Mockito 5 mock được gì (final, static qua {{mockStatic}}, constructor qua {{mockConstruction}}), không mock được gì (private) và cái giá của từng cách',
    'Tạo seam bằng constructor injection: port + adapter mỏng bọc static, factory cho thứ phải tạo mới, {{Supplier}}/{{Clock}} cho giá trị sinh tại chỗ',
    'Tránh bẫy {{Mockito.spy}} (partial mock): {{when(...)}} gọi method thật, phải dùng {{doReturn}}',
  ],
  body: `**Tóm tắt:** Code khó unit test thường không phải vì thiếu Mockito mà vì dependency bị **giấu** trong method: gọi static tới hệ thống ngoài, {{new}} một client ngay trong logic, sinh {{UUID}} hay thời gian tại chỗ. Mockito 5 mock được cả static ({{mockStatic}}) lẫn constructor ({{mockConstruction}}), nhưng cả hai chỉ có hiệu lực trên thread tạo ra chúng, phải đóng đúng lúc và buộc test vào chi tiết cài đặt. Cách bền là tạo **seam** — chỗ test thay được hành vi mà không sửa logic — bằng constructor injection: port + adapter bọc static, factory cho thứ phải tạo mới, {{Supplier}}/{{Clock}} cho giá trị sinh tại chỗ. Sau đó fake và spy viết tay là đủ.

### Nhắc nhanh: bốn loại test double

| Loại | Mục đích | Ví dụ trong bài |
|---|---|---|
| Stub | Trả dữ liệu định trước | {{Supplier}} luôn trả {{ORD-0001}} |
| Fake | Cài đặt đơn giản nhưng chạy đúng logic | Kho hàng trong {{HashMap}}, không cho giữ quá tồn |
| Spy (test spy) | Ghi lại lời gọi để kiểm tra sau | Mailer ghi danh sách email đã gửi |
| Mock | Đặt kỳ vọng tương tác, fail nếu sai | {{verify(mailer).send(...)}} |

Các bài trước đã đi sâu vào từng loại. Bài này trả lời câu hỏi đến **trước** đó: làm sao để có chỗ cắm test double vào. Lưu ý tên gọi: {{Mockito.spy(obj)}} là **partial mock** bọc một object thật, khác với "test spy" viết tay chỉ ghi lại lời gọi.

### Dependency ẩn trông như thế nào

~~~java
class LegacyOrderService {
    String placeOrder(String sku, int qty, String email) {
        if (InventoryClient.available(sku) < qty)          // static: gọi HTTP tới kho thật
            throw new IllegalStateException("out of stock");
        String orderId = "ORD-" + UUID.randomUUID();        // ngẫu nhiên: không assert được
        InventoryClient.reserve(sku, qty, orderId);         // static: tác dụng phụ ở hệ thống ngoài
        new SmtpMailer("smtp.internal:25")                  // new ngay trong logic: mở kết nối SMTP
            .send(email, "Order " + orderId + " confirmed");
        return orderId;
    }
}
~~~

Muốn unit test method này, bạn phải chặn được bốn thứ: hai lời gọi static, một constructor và một giá trị ngẫu nhiên. Không có tham số hay field nào để thay chúng — method không có **seam**. Thuật ngữ này đến từ cuốn "Working Effectively with Legacy Code" của Michael Feathers: seam là chỗ bạn thay đổi được hành vi chương trình mà không phải sửa code tại chính chỗ đó.

### Mockito 5 làm được gì, và cái giá phải trả

Từ Mockito 5, inline mock maker là mặc định, nên những thứ trước đây cần thêm {{mockito-inline}} giờ có sẵn:

| Tình huống | Mockito 5 | Cái giá |
|---|---|---|
| Class hoặc method {{final}} | Mock được trực tiếp | Ít; nhưng nên hỏi vì sao collaborator không có interface |
| Method static | {{mockStatic(InventoryClient.class)}} trong try-with-resources | Chỉ có hiệu lực trên thread tạo ra nó; quên đóng thì rò sang test sau |
| {{new}} bên trong method | {{mockConstruction(SmtpMailer.class)}} | Cũng thread-local; mọi instance tạo trong scope đều thành mock |
| Method private | Không mock được | Dấu hiệu nên tách phần đó thành class riêng |

Điểm mấu chốt là **thread-local**: Mockito chỉ chặn lời gọi static và constructor trên thread đã đăng ký mock. Code chạy trên executor, {{CompletableFuture.runAsync}} hay {{@Async}} vẫn gọi method thật. Ngoài ra test bị buộc vào tên lớp static và vị trí gọi {{new}}: đổi cách khởi tạo client là test đỏ dù hành vi nghiệp vụ không đổi.

### Mockito.spy: partial mock và bẫy when

~~~java
List<String> list = Mockito.spy(new ArrayList<>());
// when(list.get(0)).thenReturn("x");   // SAI: get(0) thật chạy ngay lúc stub -> IndexOutOfBoundsException
Mockito.doReturn("x").when(list).get(0); // ĐÚNG: stub mà không gọi method thật
~~~

Ví dụ trên phỏng theo ví dụ trong tài liệu Mockito (bản gốc dùng {{LinkedList}}). Trên production, method thật bị gọi trong bước stub có thể gửi mail hay ghi DB ngay khi chuẩn bị test. Javadoc của Mockito cũng nói partial mock thường cho thấy độ phức tạp bị dời sang một method khác của cùng object; thay vì spy một nửa service, hãy tách phần muốn thay thành collaborator riêng.

### Tạo seam bằng constructor injection

~~~java
interface Inventory { int available(String sku); void reserve(String sku, int qty, String orderId); }
interface Mailer { void send(String to, String body); }

class StaticInventoryAdapter implements Inventory {      // adapter mỏng: chỉ chuyển tiếp
    public int available(String sku) { return InventoryClient.available(sku); }
    public void reserve(String sku, int qty, String id) { InventoryClient.reserve(sku, qty, id); }
}

class OrderService {
    private final Inventory inventory; private final Mailer mailer; private final Supplier<String> ids;
    OrderService(Inventory inventory, Mailer mailer, Supplier<String> ids) {
        this.inventory = inventory; this.mailer = mailer; this.ids = ids;
    }
    // placeOrder giữ nguyên logic: InventoryClient thành inventory, new SmtpMailer thành mailer, UUID thành ids.get()
}
~~~

Production nối dây: {{new OrderService(new StaticInventoryAdapter(), new SmtpMailerAdapter("smtp.internal:25"), () -> "ORD-" + UUID.randomUUID())}}. Trong Spring Boot, adapter là {{@Component}}, còn bộ sinh mã đơn là một {{@Bean}} (nên đặt interface riêng như {{OrderIdGenerator}} thay vì {{Supplier<String>}} trần để tránh nhập nhằng khi có nhiều Supplier); service nhận tất cả qua constructor. Test thì truyền fake kho, spy mailer và supplier trả {{ORD-0001}}, {{ORD-0002}}… — không mạng, không ngẫu nhiên, không Mockito.

### Thứ tự refactor an toàn khi chưa có test

1. Nếu chưa có test nào, ghi lại hành vi hiện tại bằng characterization test ở mức cao hơn (API hoặc integration) trước khi đụng code.
2. Tạo port và adapter chỉ chuyển tiếp tới static cũ — không thêm logic, nên rủi ro gần bằng 0.
3. Thêm constructor nhận port (Feathers gọi kỹ thuật này là **Parameterize Constructor**); giữ tạm constructor cũ không tham số, gọi sang constructor mới với adapter thật để caller cũ không phải sửa.
4. Viết unit test với fake và spy cho mọi nhánh: thành công, hết hàng, tham số sai.
5. Khi mọi caller đã dùng DI, xoá constructor cũ. Adapter được kiểm bằng integration test (WireMock, Testcontainers) chứ không phải unit test.

~~~flow
title: Chọn cách tạo seam cho dependency ẩn
dir: TB
start[Dependency ẩn trong method] -> q1{Gọi static ra hệ thống ngoài?}
q1 -> port[Port và adapter bọc static]: có
q1 -> q2{Tạo object bằng new mỗi lần gọi?}: không
q2 -> fac[Inject factory hoặc Function]: có
q2 -> q3{Giá trị sinh tại chỗ như UUID, now?}: không
q3 -> sup[Inject Supplier hoặc Clock]: có
q3 -> keep[Logic thuần, không cần seam]: không
~~~

### Bẫy production hay gặp

- **Static mock không theo sang thread khác**: test dùng {{mockStatic}} vẫn xanh cho tới khi ai đó chuyển lời gọi vào {{CompletableFuture.runAsync}} hay {{@Async}}; từ đó code trên thread khác gọi method thật và CI bắt đầu gọi ra hệ thống thật.
- **Quên đóng MockedStatic**: không dùng try-with-resources (hoặc không {{close()}} trong {{@AfterEach}}) thì static mock còn sống trên thread đó và ảnh hưởng test chạy sau; đăng ký {{mockStatic}} lần nữa cho cùng class trên cùng thread còn ném {{MockitoException}} vì đã có static mock đang hoạt động.
- **Adapter béo**: nhét retry, map lỗi hay cache vào adapter thì phần đó không được unit test. Giữ adapter chỉ chuyển tiếp; logic đặt ở service hoặc class riêng có test.
- **Mock type không sở hữu**: mock trực tiếp {{RestTemplate}}, {{KafkaTemplate}} hay SDK bên thứ ba chỉ kiểm được bạn gọi đúng chữ ký, không kiểm được hành vi thật (mã lỗi, serialize). Bọc sau port của mình, test adapter bằng WireMock hoặc Testcontainers.
- **Stub thừa và stub sai tham số**: với JUnit 5, {{MockitoExtension}} mặc định dùng strict stubs: báo {{UnnecessaryStubbingException}} khi stub không được dùng và {{PotentialStubbingProblem}} khi method đã stub bị gọi với tham số khác — hai lỗi này thường lộ ra test đang "xanh nhầm nhánh".
- **Fake có trạng thái dùng chung**: supplier đếm số thứ tự hay fake kho để ở field static thì test chạy song song giẫm lên nhau; tạo mới trong mỗi test.

### Ví dụ đời thực: static mock rò ra SMTP thật

Order-service của một sàn thương mại điện tử hư cấu có 42 unit test cho {{OrderService}}, viết bằng {{mockStatic(InventoryClient.class)}} và {{mockConstruction(SmtpMailer.class)}}. Để giảm latency, team chuyển việc gửi email sang {{CompletableFuture.runAsync}}; p95 của API đặt hàng giảm từ 480 ms xuống 210 ms. Một tuần sau, CI đỏ chập chờn khoảng 1/15 lần chạy (vài test bất đồng bộ khác trong module quá hạn chờ), và hộp thư staging nhận gần 300 email mỗi ngày từ CI. Điều tra: construction mock là thread-local, nên {{new SmtpMailer(...)}} chạy trên thread của common pool đã tạo client thật. Lỗi xảy ra trong {{runAsync}} chỉ nằm trong future nên test của {{OrderService}} vẫn xanh; còn những kết nối SMTP treo tới 30 giây chiếm thread của common pool và làm test khác quá hạn. Team tạo port {{Inventory}} và {{Mailer}}, tiêm thêm {{Executor}} (test truyền {{Runnable::run}} để chạy đồng bộ) và bộ sinh mã đơn; adapter bọc static cũ. Kết quả: xoá hết {{mockStatic}}/{{mockConstruction}}, bộ unit test của module từ 9 giây xuống 1,2 giây, không còn email nào từ CI và 30 ngày liền không có lần đỏ chập chờn nào.

> Senior tip: khi review PR thấy {{mockStatic}} hay {{mockConstruction}}, hỏi ngay "code này có nhận dependency qua constructor được không?". Chỉ chấp nhận chúng làm bước tạm khi chưa sửa được code gọi (thư viện bên thứ ba, legacy chưa có test), kèm ticket xoá. Một chỉ số rẻ mà hiệu quả: đếm số lần {{mockStatic}} trong repo theo thời gian — con số đó phải giảm dần.

### Trả lời mẫu khi phỏng vấn

"Mockito 5 mặc định dùng inline mock maker nên mock được class final, method static qua mockStatic và constructor qua mockConstruction; private method thì không. Nhưng tôi coi mockStatic là phương án cuối. Thứ nhất, static mock và construction mock là thread-local: code chạy trên executor hay {{@Async}} sẽ gọi method thật. Thứ hai, test bị buộc vào tên lớp static và chỗ gọi new, refactor nhỏ cũng đỏ. Cách tôi làm là tạo seam: định nghĩa port của mình, viết adapter mỏng chỉ chuyển tiếp tới static hay SDK cũ, service nhận port qua constructor; giá trị sinh tại chỗ như UUID hay thời gian thì tiêm Supplier hoặc Clock. Unit test lúc đó chỉ cần fake và spy viết tay, không mạng, không ngẫu nhiên; adapter được kiểm bằng integration test với WireMock hoặc Testcontainers. Với legacy chưa có test, tôi viết characterization test ở mức API trước, rồi thêm constructor nhận port và giữ tạm constructor cũ cho caller cũ. Còn Mockito.spy là partial mock: stub bằng when sẽ gọi method thật nên phải dùng doReturn, và thường đó là dấu hiệu nên tách class."

### Liên hệ phỏng vấn

Interviewer hay hỏi: "Mockito có mock được static, final, private không?", "Code gọi static SDK của bên thứ ba bạn unit test thế nào?", "Seam là gì, bạn tạo seam cho legacy code ra sao?", "{{Mockito.spy}} khác mock thế nào, vì sao {{when}} trên spy nguy hiểm?". Câu trả lời tốt nêu được cái giá của mockStatic (thread-local, buộc vào cài đặt) và đưa ra lộ trình refactor sang port cụ thể. Bài tập dưới đây cho bạn đúng service legacy ở trên: viết adapter, fake, spy và nối chúng qua constructor để test không chạm mạng.`,
  exercises: [
    {
      title: 'Tạo seam cho OrderService: adapter, fake kho, spy mailer và Supplier mã đơn',
      prompt: `Cho sẵn (KHÔNG cần sửa): {{InventoryClient}} gồm method static gọi kho thật — trong unit test mọi lời gọi ném {{IllegalStateException("network disabled in unit test: ...")}} để mô phỏng việc đi ra mạng; {{SmtpMailer}} mở kết nối ngay trong constructor (cũng ném lỗi trong test); interface {{Inventory}}, {{Mailer}} và adapter production {{SmtpMailerAdapter}}. Hãy hoàn thiện:

1. {{StaticInventoryAdapter}}: adapter production, chỉ chuyển tiếp hai method tới {{InventoryClient}}, không thêm logic.
2. {{FakeInventory}}: tồn kho trong {{HashMap}}; {{available(sku)}} trả 0 nếu chưa có; {{reserve(sku, qty, orderId)}} ném {{IllegalStateException}} nếu không đủ tồn (không đổi gì), ngược lại giảm tồn và thêm chuỗi {{sku + ":" + qty + ":" + orderId}} vào {{reservations()}}.
3. {{RecordingMailer}}: mỗi lần {{send(to, body)}} thêm {{to + "|" + body}} vào {{sent()}}.
4. {{OrderService.placeOrder}}: bỏ hết static, {{new}} và {{UUID}} trong code legacy, dùng {{inventory}}, {{mailer}}, {{ids}} được tiêm qua constructor. Giữ thứ tự: kiểm tra {{qty > 0}} (sai thì {{IllegalArgumentException}}), kiểm tra tồn (thiếu thì {{IllegalStateException("out of stock")}}), rồi mới lấy mã đơn từ {{ids.get()}}, giữ hàng, gửi email {{"Order " + orderId + " confirmed"}} và trả mã đơn.

Nhánh lỗi không được giữ hàng, gửi email hay tiêu mã đơn. Nếu {{inventory.reserve}} ném lỗi (đơn khác vừa giữ hết hàng giữa lúc kiểm tra tồn và lúc giữ), để exception lan ra và không gửi email. Không dùng Mockito.`,
      starter: `import java.util.*;
import java.util.function.Supplier;

// ===== Hạ tầng có sẵn: KHÔNG cần sửa =====
// SDK kho nội bộ: method static gọi HTTP. Trong unit test, chạm vào đây nghĩa là đi ra mạng.
final class InventoryClient {
    private InventoryClient() {}
    static int available(String sku) {
        throw new IllegalStateException("network disabled in unit test: available " + sku);
    }
    static void reserve(String sku, int qty, String orderId) {
        throw new IllegalStateException("network disabled in unit test: reserve " + sku + " x" + qty + " for " + orderId);
    }
}

// Client SMTP mở kết nối ngay trong constructor. KHÔNG cần sửa.
class SmtpMailer {
    SmtpMailer(String host) {
        throw new IllegalStateException("network disabled in unit test: smtp " + host);
    }
    void send(String to, String body) { }
}

interface Inventory {
    int available(String sku);
    void reserve(String sku, int qty, String orderId);
}

interface Mailer {
    void send(String to, String body);
}

// Adapter production cho mailer. KHÔNG cần sửa.
class SmtpMailerAdapter implements Mailer {
    private final String host;
    SmtpMailerAdapter(String host) { this.host = host; }
    public void send(String to, String body) { new SmtpMailer(host).send(to, body); }
}
// ===== Hết phần hạ tầng =====

class StaticInventoryAdapter implements Inventory {
    public int available(String sku) {
        throw new UnsupportedOperationException("TODO");
    }
    public void reserve(String sku, int qty, String orderId) {
        throw new UnsupportedOperationException("TODO");
    }
}

class FakeInventory implements Inventory {
    private final Map<String, Integer> stock = new HashMap<>();
    private final List<String> reservations = new ArrayList<>();

    void put(String sku, int qty) { stock.put(sku, qty); }

    public int available(String sku) {
        throw new UnsupportedOperationException("TODO");
    }

    public void reserve(String sku, int qty, String orderId) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> reservations() { return reservations; }
}

class RecordingMailer implements Mailer {
    private final List<String> sent = new ArrayList<>();

    public void send(String to, String body) {
        throw new UnsupportedOperationException("TODO");
    }

    List<String> sent() { return sent; }
}

class OrderService {
    private final Inventory inventory;
    private final Mailer mailer;
    private final Supplier<String> ids;

    OrderService(Inventory inventory, Mailer mailer, Supplier<String> ids) {
        this.inventory = inventory;
        this.mailer = mailer;
        this.ids = ids;
    }

    String placeOrder(String sku, int qty, String email) {
        // TODO: code legacy bên dưới vẫn gọi static, new và UUID; chuyển sang inventory, mailer, ids
        if (qty <= 0) throw new IllegalArgumentException("qty must be positive");
        if (InventoryClient.available(sku) < qty) throw new IllegalStateException("out of stock");
        String orderId = "ORD-" + UUID.randomUUID();
        InventoryClient.reserve(sku, qty, orderId);
        new SmtpMailer("smtp.internal:25").send(email, "Order " + orderId + " confirmed");
        return orderId;
    }
}`,
      tests: `import java.util.*;
import java.util.function.Supplier;

public class Main {
    static int passed = 0, total = 0;

    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }

    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }

    // Chạy r, bắt buộc ném đúng loại exception và message chứa part.
    static void throwsWith(Class<? extends Throwable> type, String part, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t) && String.valueOf(t.getMessage()).contains(part)) return;
            throw new AssertionError("mong đợi " + type.getSimpleName() + " chứa '" + part + "' nhưng nhận " + t);
        }
        throw new AssertionError("mong đợi " + type.getSimpleName() + " nhưng không ném gì");
    }

    // Stub mã đơn có đếm: ORD-0001, ORD-0002, ...
    static final class SeqIds implements Supplier<String> {
        int calls = 0;
        public String get() { calls++; return String.format("ORD-%04d", calls); }
    }

    public static void main(String[] args) {
        check("fake inventory available and reserve update stock", () -> {
            FakeInventory inv = new FakeInventory();
            inv.put("SKU-1", 5);
            eq(5, inv.available("SKU-1"));
            eq(0, inv.available("missing"));
            inv.reserve("SKU-1", 2, "ORD-T1");
            eq(3, inv.available("SKU-1"));
            eq(List.of("SKU-1:2:ORD-T1"), inv.reservations());
        });
        check("fake inventory refuses to reserve more than stock", () -> {
            FakeInventory inv = new FakeInventory();
            inv.put("SKU-2", 1);
            throwsWith(IllegalStateException.class, "", () -> inv.reserve("SKU-2", 2, "ORD-T2"));
            eq(1, inv.available("SKU-2"));
            eq(0, inv.reservations().size());
        });
        check("recording mailer keeps every message in order", () -> {
            RecordingMailer m = new RecordingMailer();
            m.send("a@example.com", "one");
            m.send("b@example.com", "two");
            eq(List.of("a@example.com|one", "b@example.com|two"), m.sent());
        });
        check("placeOrder uses injected ports and id supplier", () -> {
            FakeInventory inv = new FakeInventory();
            inv.put("SKU-1", 5);
            RecordingMailer mailer = new RecordingMailer();
            SeqIds ids = new SeqIds();
            String id = new OrderService(inv, mailer, ids).placeOrder("SKU-1", 2, "an@example.com");
            eq("ORD-0001", id);
            eq(3, inv.available("SKU-1"));
            eq(List.of("SKU-1:2:ORD-0001"), inv.reservations());
            eq(List.of("an@example.com|Order ORD-0001 confirmed"), mailer.sent());
        });
        check("out of stock means no reserve, no email, no id consumed", () -> {
            FakeInventory inv = new FakeInventory();
            inv.put("SKU-3", 1);
            RecordingMailer mailer = new RecordingMailer();
            SeqIds ids = new SeqIds();
            OrderService svc = new OrderService(inv, mailer, ids);
            throwsWith(IllegalStateException.class, "out of stock", () -> svc.placeOrder("SKU-3", 2, "binh@example.com"));
            eq(1, inv.available("SKU-3"));
            eq(0, inv.reservations().size());
            eq(0, mailer.sent().size());
            eq(0, ids.calls);
        });
        check("non positive qty is rejected before touching any port", () -> {
            FakeInventory inv = new FakeInventory();
            inv.put("SKU-5", 5);
            RecordingMailer mailer = new RecordingMailer();
            SeqIds ids = new SeqIds();
            OrderService svc = new OrderService(inv, mailer, ids);
            throwsWith(IllegalArgumentException.class, "", () -> svc.placeOrder("SKU-5", 0, "e@example.com"));
            throwsWith(IllegalArgumentException.class, "", () -> svc.placeOrder("SKU-5", -2, "e@example.com"));
            eq(5, inv.available("SKU-5"));
            eq(0, inv.reservations().size());
            eq(0, mailer.sent().size());
            eq(0, ids.calls);
        });
        check("reserve failure after stock check propagates and sends no email", () -> {
            // Đơn khác giữ hết hàng giữa lúc kiểm tra tồn và lúc giữ hàng.
            Inventory racy = new Inventory() {
                public int available(String sku) { return 5; }
                public void reserve(String sku, int qty, String orderId) {
                    throw new IllegalStateException("reserved by another order");
                }
            };
            RecordingMailer mailer = new RecordingMailer();
            OrderService svc = new OrderService(racy, mailer, new SeqIds());
            throwsWith(IllegalStateException.class, "reserved by another order", () -> svc.placeOrder("SKU-6", 1, "f@example.com"));
            eq(0, mailer.sent().size());
        });
        check("two orders get consecutive ids and can use up the whole stock", () -> {
            FakeInventory inv = new FakeInventory();
            inv.put("SKU-4", 7);
            RecordingMailer mailer = new RecordingMailer();
            OrderService svc = new OrderService(inv, mailer, new SeqIds());
            eq("ORD-0001", svc.placeOrder("SKU-4", 3, "c@example.com"));
            eq("ORD-0002", svc.placeOrder("SKU-4", 4, "d@example.com"));
            eq(0, inv.available("SKU-4"));
            eq(List.of("SKU-4:3:ORD-0001", "SKU-4:4:ORD-0002"), inv.reservations());
            eq(List.of("c@example.com|Order ORD-0001 confirmed", "d@example.com|Order ORD-0002 confirmed"), mailer.sent());
        });
        check("static adapter only delegates to InventoryClient", () -> {
            StaticInventoryAdapter adapter = new StaticInventoryAdapter();
            throwsWith(IllegalStateException.class, "network disabled in unit test: available SKU-9", () -> adapter.available("SKU-9"));
            throwsWith(IllegalStateException.class, "network disabled in unit test: reserve SKU-9 x3 for ORD-X", () -> adapter.reserve("SKU-9", 3, "ORD-X"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.function.Supplier;

// ===== Hạ tầng có sẵn: KHÔNG cần sửa =====
final class InventoryClient {
    private InventoryClient() {}
    static int available(String sku) {
        throw new IllegalStateException("network disabled in unit test: available " + sku);
    }
    static void reserve(String sku, int qty, String orderId) {
        throw new IllegalStateException("network disabled in unit test: reserve " + sku + " x" + qty + " for " + orderId);
    }
}

class SmtpMailer {
    SmtpMailer(String host) {
        throw new IllegalStateException("network disabled in unit test: smtp " + host);
    }
    void send(String to, String body) { }
}

interface Inventory {
    int available(String sku);
    void reserve(String sku, int qty, String orderId);
}

interface Mailer {
    void send(String to, String body);
}

class SmtpMailerAdapter implements Mailer {
    private final String host;
    SmtpMailerAdapter(String host) { this.host = host; }
    public void send(String to, String body) { new SmtpMailer(host).send(to, body); }
}
// ===== Hết phần hạ tầng =====

class StaticInventoryAdapter implements Inventory {
    public int available(String sku) {
        return InventoryClient.available(sku);          // chỉ chuyển tiếp, không logic
    }
    public void reserve(String sku, int qty, String orderId) {
        InventoryClient.reserve(sku, qty, orderId);
    }
}

class FakeInventory implements Inventory {
    private final Map<String, Integer> stock = new HashMap<>();
    private final List<String> reservations = new ArrayList<>();

    void put(String sku, int qty) { stock.put(sku, qty); }

    public int available(String sku) {
        return stock.getOrDefault(sku, 0);
    }

    public void reserve(String sku, int qty, String orderId) {
        int current = available(sku);
        if (current < qty) throw new IllegalStateException("insufficient stock for " + sku);
        stock.put(sku, current - qty);                  // ràng buộc giống kho thật: không âm
        reservations.add(sku + ":" + qty + ":" + orderId);
    }

    List<String> reservations() { return reservations; }
}

class RecordingMailer implements Mailer {
    private final List<String> sent = new ArrayList<>();

    public void send(String to, String body) {
        sent.add(to + "|" + body);
    }

    List<String> sent() { return sent; }
}

class OrderService {
    private final Inventory inventory;
    private final Mailer mailer;
    private final Supplier<String> ids;

    OrderService(Inventory inventory, Mailer mailer, Supplier<String> ids) {
        this.inventory = inventory;
        this.mailer = mailer;
        this.ids = ids;
    }

    String placeOrder(String sku, int qty, String email) {
        if (qty <= 0) throw new IllegalArgumentException("qty must be positive");
        if (inventory.available(sku) < qty) throw new IllegalStateException("out of stock");
        String orderId = ids.get();                     // chỉ tiêu mã đơn khi chắc chắn đặt được
        inventory.reserve(sku, qty, orderId);
        mailer.send(email, "Order " + orderId + " confirmed");
        return orderId;
    }
}`,
      hints: [
        '{{StaticInventoryAdapter}} chỉ có một dòng mỗi method: gọi {{InventoryClient.available(sku)}} và {{InventoryClient.reserve(sku, qty, orderId)}}. Test kiểm tra adapter bằng cách thấy đúng lỗi "network disabled" từ SDK.',
        '{{FakeInventory.available}} dùng {{stock.getOrDefault(sku, 0)}}. {{reserve}} kiểm tra đủ tồn trước, ném {{IllegalStateException}} nếu thiếu, rồi mới {{put}} tồn mới và thêm chuỗi vào {{reservations}}.',
        'Trong {{placeOrder}}, thay {{InventoryClient}} bằng {{inventory}}, {{new SmtpMailer(...)}} bằng {{mailer}}, {{"ORD-" + UUID.randomUUID()}} bằng {{ids.get()}}. Gọi {{ids.get()}} SAU bước kiểm tra tồn để nhánh hết hàng không tiêu mã đơn.',
      ],
      explain: `**Lời giải** tách bốn dependency ẩn thành ba seam:

- **Port + adapter cho static**: {{Inventory}} là interface của mình; {{StaticInventoryAdapter}} chỉ chuyển tiếp tới {{InventoryClient}}. Vì adapter không có logic, không cần unit test; nó được kiểm bằng integration test với kho thật hoặc WireMock. Test trong bài chỉ xác nhận adapter thực sự chuyển tiếp (thấy đúng lỗi "network disabled" của SDK, kèm đúng sku, số lượng và mã đơn đã truyền).
- **Port cho thứ được tạo mới**: {{Mailer}} thay cho {{new SmtpMailer(...)}}. Nếu mỗi lần gửi cần một client cấu hình khác nhau (theo tenant chẳng hạn), tiêm factory như {{Function<String, Mailer>}} thay vì một instance.
- **Supplier cho giá trị sinh tại chỗ**: {{ids.get()}} thay cho {{UUID.randomUUID()}}, nên test assert được {{ORD-0001}}. Cùng ý tưởng với {{Clock}} cho thời gian.

{{FakeInventory}} giữ đúng ràng buộc quan trọng của kho thật (không giữ quá tồn), {{RecordingMailer}} là test spy cho tác dụng phụ không nhìn thấy qua state. Test "out of stock" kiểm tra cả ba negative assertion: không giữ hàng, không gửi email, không tiêu mã đơn — mã đơn lấy từ sequence của DB mà bị tiêu ở nhánh lỗi sẽ tạo lỗ hổng số thứ tự khó giải thích với kế toán.

**Lỗi hay gặp:**
- Gọi {{ids.get()}} trước khi kiểm tra tồn: nhánh hết hàng vẫn tiêu mã đơn.
- Gửi email trước khi giữ hàng: nếu {{reserve}} thất bại vì đơn khác vừa giữ hết hàng (race giữa bước kiểm tra và bước giữ), khách vẫn nhận email xác nhận cho đơn không tồn tại.
- So sánh {{<=}} thay vì {{<}} khi kiểm tra tồn (ở service hoặc trong fake): đặt đúng bằng số tồn còn lại bị từ chối oan.
- Nhét logic (kiểm tra tồn, retry) vào adapter: logic đó thoát khỏi unit test.
- Fake cho phép tồn âm: test xanh trong khi kho thật từ chối.
- Vẫn để lại một lời gọi static sót trong service: test sẽ ném "network disabled" — đó chính là tín hiệu mà bộ hạ tầng giả lập muốn bạn thấy.

Với Mockito, bạn có thể đạt cùng kết quả bằng {{mockStatic}} và {{mockConstruction}} mà không refactor, nhưng test sẽ chỉ đúng khi mọi lời gọi chạy trên cùng thread với test và sẽ đỏ khi đổi cách khởi tạo client. Seam qua constructor không có hai giới hạn đó.`,
    },
  ],
  check: [
    {
      q: 'Test viết {{List<String> list = Mockito.spy(new ArrayList<>());}} rồi {{when(list.get(0)).thenReturn("x");}}. Điều gì xảy ra?',
      options: [
        'Stub thành công, list.get(0) trả "x" như mong đợi',
        'Ném IndexOutOfBoundsException ngay lúc stub, vì when(...) gọi get(0) thật trên list rỗng',
        'Mockito báo UnnecessaryStubbingException vì stub chưa được dùng',
        'Không biên dịch được vì spy không hỗ trợ when',
      ],
      answer: 1,
      explain: `Spy là partial mock bọc object thật: biểu thức {{list.get(0)}} bên trong {{when(...)}} được **thực thi thật** trước khi Mockito kịp ghi stub, nên list rỗng ném {{IndexOutOfBoundsException}}. Cách đúng là {{doReturn("x").when(list).get(0)}}. Phương án "stub thành công" sai vì bỏ qua việc method thật chạy. {{UnnecessaryStubbingException}} chỉ xuất hiện khi stub đã ghi được nhưng không dùng tới (với strict stubs), ở đây stub chưa kịp ghi. Code vẫn biên dịch bình thường vì spy có kiểu {{List<String>}}.`,
    },
    {
      q: 'Test bọc {{mockStatic(InventoryClient.class)}} trong try-with-resources, nhưng service gọi {{InventoryClient.reserve(...)}} bên trong {{CompletableFuture.runAsync(...)}}. Chuyện gì xảy ra?',
      options: [
        'Static mock áp dụng cho mọi thread trong JVM nên lời gọi vẫn bị chặn',
        'Mockito tự chờ future hoàn tất rồi mới đóng static mock',
        'Không biên dịch được vì Mockito không mock được method static',
        'Lời gọi trên thread của common pool chạy method thật, vì static mock chỉ có hiệu lực trên thread tạo ra nó',
      ],
      answer: 3,
      explain: `Mockito đăng ký static mock dạng **thread-local**: chỉ lời gọi trên thread của test bị chặn, còn {{runAsync}} chạy trên {{ForkJoinPool.commonPool()}} nên gọi method thật (đi ra mạng). Phương án "mọi thread" sai đúng ở điểm này. Mockito không theo dõi future nào cả; nếu test kết thúc trước, mock bị đóng còn future vẫn chạy. {{mockStatic}} là API bình thường (có từ Mockito 3.4) nên không bao giờ là lỗi biên dịch; từ Mockito 5 nó chạy được ngay vì inline mock maker là mặc định. Cách bền: tiêm port và tiêm {{Executor}} (test truyền {{Runnable::run}}).`,
    },
    {
      q: 'Service gọi method static của một SDK bên thứ ba. Cách nào cho unit test bền nhất khi code tiếp tục thay đổi?',
      options: [
        'Định nghĩa port của mình, viết adapter mỏng chuyển tiếp tới SDK, service nhận port qua constructor; adapter được kiểm bằng integration test',
        'Dùng mockStatic cho SDK trong mọi test của service',
        'Dùng Mockito.spy lên service rồi stub method private đang gọi SDK',
        'Bỏ unit test, chỉ dựa vào test end-to-end trên staging',
      ],
      answer: 0,
      explain: `Port + adapter tạo seam: unit test dùng fake/spy của port, không phụ thuộc thread hay tên lớp static; adapter không có logic nên chỉ cần integration test (WireMock, Testcontainers). {{mockStatic}} chạy được nhưng thread-local và buộc test vào chi tiết gọi SDK. Mockito không stub được method private, kể cả trên spy, và partial mock là dấu hiệu nên tách class. Chỉ dựa vào E2E thì phản hồi chậm, khó tái hiện nhánh lỗi và phụ thuộc môi trường staging.`,
    },
  ],
  related: ['testing-003', 'testing-038', 'testing-057', 'testing-097'],
  tags: ['seam', 'mockStatic', 'mockConstruction', 'Mockito.spy', 'port adapter', 'legacy code', 'test double'],
},
{
  id: 'lesson-testing-036',
  track: 'testing',
  order: 36,
  title: 'Test code phụ thuộc thời gian ở tầng dữ liệu: độ phân giải timestamp, Clock.fixed và phí trễ hạn theo lô',
  level: 'senior',
  minutes: 30,
  goals: [
    'Nhận ra time dependency có thể nằm trong code, trong fixture và trong dữ liệu đã lưu (DB)',
    'Hiểu cột timestamp làm tròn giá trị khi ghi (PostgreSQL về micro giây, MySQL {{DATETIME}} không khai báo fsp về giây) và chuẩn hoá {{Instant}} theo quy tắc nghiệp vụ trước khi lưu',
    'Dùng {{Clock.fixed}} có phần lẻ giây để test lộ lỗi độ phân giải, và một clock tự nhích để chứng minh batch snapshot "now" đúng một lần',
  ],
  body: `**Tóm tắt:** Time dependency không chỉ nằm trong code ({{Instant.now()}}). Nó còn nằm trong **fixture** (seed dữ liệu bằng thời gian thật) và trong **dữ liệu đã lưu**: cột timestamp có độ phân giải thấp hơn {{Instant}} và thường **làm tròn** giá trị khi ghi (PostgreSQL về micro giây, MySQL {{DATETIME}} không khai báo fsp về giây). Test phải kiểm soát cả ba: {{Clock.fixed}} cho "now" (nên có phần lẻ giây để lộ lỗi), Instant cố định cho fixture, và chuẩn hoá giá trị theo quy tắc nghiệp vụ **trước khi lưu**. Với phí trễ hạn theo lô, snapshot "now" một lần và làm tròn số ngày lên.

### Ba nơi time dependency ẩn

1. **Trong code**: {{Instant.now()}}, {{LocalDate.now()}} — sửa bằng tiêm {{Clock}}.
2. **Trong fixture**: test tự tạo dữ liệu bằng {{Instant.now()}}; chạy vào ngày khác hay giờ khác thì dữ liệu và assertion lệch nhau, test flaky.
3. **Trong dữ liệu đã lưu**: {{Instant}} giữ tới nano giây, còn cột trong database thì không. PostgreSQL {{timestamp}}/{{timestamptz}} lưu tới micro giây; MySQL {{DATETIME}} không khai báo fsp tương đương {{DATETIME(0)}}, chỉ lưu tới giây; Oracle {{TIMESTAMP}} mặc định 6 chữ số lẻ, phải khai báo {{TIMESTAMP(9)}} mới giữ nano. Ghi rồi đọc lại, giá trị đã khác, {{equals}} trả false.

~~~flow
title: Ba nơi time dependency ẩn trong test
dir: TB
code[Code: Instant.now()] -> fix1[Tiêm Clock, test dùng Clock.fixed]
fixture[Fixture: seed bằng now()] -> fix2[Dùng Instant cố định]
db[Cột DB làm tròn timestamp] -> fix3[Chuẩn hoá theo nghiệp vụ trước khi lưu]
fix1 -> det[Kết quả xác định]
fix2 -> det
fix3 -> det
~~~

### Làm tròn hay cắt: chi tiết quyết định đúng sai

Nhiều người nghĩ database "cắt bớt" phần lẻ. Thực tế thường là **làm tròn**:

- **MySQL**: ghi giá trị có phần lẻ vào cột có ít chữ số lẻ hơn thì làm tròn; chỉ cắt khi bật sql_mode {{TIME_TRUNCATE_FRACTIONAL}} (MySQL 8.0). Vậy {{23:59:59.600}} ghi vào {{DATETIME}} trở thành {{00:00:00}} của **ngày hôm sau**.
- **PostgreSQL**: giá trị có hơn 6 chữ số lẻ được làm tròn về micro giây.
- **JDK**: từ JDK 9, {{Clock.systemUTC()}} (nguồn của {{Instant.now()}}) đọc đồng hồ hệ thống với độ phân giải mịn hơn mili giây: micro giây hoặc mịn hơn tuỳ hệ điều hành và phiên bản JDK (JDK 17 trên Linux cho tới nano giây). Giá trị production hầu như luôn có phần lẻ, còn fixture viết tay thì hay tròn giây — vì vậy lỗi chỉ hiện trên production.

Hai cách xử lý, thường dùng cùng nhau:

- **Chuẩn hoá trong ứng dụng trước khi lưu** theo quy tắc nghiệp vụ. Nếu nghiệp vụ tính theo giây và bỏ phần lẻ thì {{instant.truncatedTo(ChronoUnit.SECONDS)}}; giá trị trong bộ nhớ và giá trị đọc lại khi đó bằng nhau, và database không còn gì để làm tròn.
- **Tăng độ chính xác cột** (ví dụ {{DATETIME(6)}}) để database không quyết định thay bạn, rồi vẫn áp quy tắc của nghiệp vụ trong code.

Trong test, đừng {{assertEquals}} một Instant trước và sau khi lưu nếu chưa chuẩn hoá; khi buộc phải so hai giá trị đến từ nguồn khác nhau, so với sai số: {{Duration.between(a, b).abs().compareTo(tolerance) <= 0}}.

### Clock.fixed và snapshot "now"

Trong một lô xử lý nhiều đơn, nếu gọi {{clock.instant()}} trong mỗi vòng lặp thì "now" có thể nhích giữa các đơn (clock thật, hoặc clock có thể advance trong test). Kết quả: cùng một lô cho phí khác nhau tuỳ đơn nằm ở đầu hay cuối danh sách. Hãy snapshot một lần:

~~~java
Instant now = clock.instant().truncatedTo(ChronoUnit.SECONDS); // một lần, cùng quy tắc với dữ liệu đã lưu
for (Order o : orders) {
    Instant paid = paidAt.read(o.id());
    if (paid == null) paid = now;
    ...
}
~~~

{{Clock.fixed}} trả cùng một instant mọi lần gọi, nên nó **không** phát hiện được code quên snapshot. Muốn chứng minh, dùng một {{Clock}} tự viết mà mỗi lần {{instant()}} nhích thêm 1 giây: code gọi clock trong vòng lặp sẽ cho tổng phí khác. Khi chọn {{Clock.fixed}}, nên có phần lẻ giây (ví dụ {{23:59:59.600Z}}) — instant tròn giây không bao giờ lộ lỗi làm tròn. Trong Spring Boot, khai báo {{@Bean Clock clock()}} và inject; unit test truyền thẳng {{Clock.fixed(...)}} vào constructor.

### Phí trễ hạn theo lô: ceiling và tổng

Mỗi đơn có {{dueDate}}; thời điểm thanh toán đọc từ cột {{paid_at}} (chưa có thì dùng "now"). Phí = số ngày quá hạn làm tròn lên × {{dailyRate}}; tổng lô là tổng các phí.

~~~java
long totalLateFee(List<Order> orders, long dailyRate) {
    Instant now = clock.instant().truncatedTo(ChronoUnit.SECONDS);   // snapshot một lần
    long total = 0;
    for (Order o : orders) {
        Instant paid = paidAt.read(o.id());                          // đã chuẩn hoá khi ghi
        if (paid == null) paid = now;
        if (paid.isAfter(o.dueDate())) {
            long seconds = Duration.between(o.dueDate(), paid).getSeconds();
            total += (seconds + 86_399) / 86_400 * dailyRate;        // ceiling: vượt 1 giây cũng tính 1 ngày
        }
    }
    return total;
}
~~~

Ba lỗi thường gặp:
- {{Duration.between(...).toDays()}}: truncate xuống, quá hạn 1 giây cho 0 ngày phí.
- Gọi {{clock.instant()}} trong vòng lặp: nếu clock không cố định, "now" nhích giữa các đơn.
- Không chuẩn hoá: thanh toán trễ 0,6 giây thì {{isAfter}} trả true (đơn bị đếm là trễ) nhưng {{getSeconds()}} bằng 0 nên phí ra 0 — báo cáo "số đơn trễ" và "tổng phí" tự mâu thuẫn.

### Timezone và ngày lịch

- Mốc hết hạn nên lưu bằng {{Instant}} (hoặc {{OffsetDateTime}}) để là thời điểm tuyệt đối. Dùng {{LocalDate}} theo timezone mặc định của JVM sẽ lệch khi server đổi múi giờ.
- Nếu nghiệp vụ theo ngày lịch (sao kê cuối tháng), dùng {{LocalDate.now(clock)}} với timezone nghiệp vụ cố định, ví dụ {{ZoneId.of("Asia/Ho_Chi_Minh")}}.
- DST: cộng {{ChronoUnit.DAYS}} trên {{Instant}} là cộng đúng 24 giờ; trên {{ZonedDateTime}} là cộng một ngày lịch (có thể 23 hoặc 25 giờ). Chọn theo yêu cầu nghiệp vụ.

### Bẫy production hay gặp

- **Fixture toàn instant tròn giây**: test xanh mãi vì không bao giờ có phần lẻ để làm tròn. Thêm ít nhất một fixture có phần lẻ ≥ 0,5 giây ngay sát mốc hạn.
- **So sánh Instant.equals sau database**: giá trị đã bị làm tròn nên {{equals}} trả false, hoặc tệ hơn là bằng nhau ở máy dev (MySQL bản cũ, cột khác) và khác trên production.
- **Clock có trạng thái dùng chung giữa các test**: test này advance làm test khác lệch. Tạo clock mới mỗi test.
- **paidAt null xử lý không nhất quán**: một nhánh dùng clock, nhánh khác dùng {{Instant.now()}}. Snapshot "now" một lần cho cả lô.
- **Lưu {{LocalDateTime}} vào database**: mất offset, đọc lại ở múi giờ khác bị lệch. Ưu tiên {{Instant}}/{{OffsetDateTime}} với cột {{timestamptz}}.

### Ví dụ đời thực: phí trễ hạn oan vì MySQL làm tròn lên

Một ví điện tử hư cấu chạy batch đêm tính phí trễ hạn cho khoảng 10.000 hoá đơn; hạn chót là 23:59:59 ngày đến hạn. Cột {{paid_at}} là {{DATETIME}} không khai báo fsp. Một tháng sau khi ra mắt, CSKH nhận 31 khiếu nại: khách thanh toán lúc 23:59:59 nhưng vẫn bị tính một ngày phí. Điều tra: app ghi {{Instant}} có phần lẻ, ví dụ {{23:59:59.612}}; MySQL làm tròn thành {{00:00:00}} ngày hôm sau, batch đọc lại thấy trễ 1 giây và ceiling ra 1 ngày. Test trên CI vẫn xanh vì mọi fixture đều là instant tròn giây. Sửa: app chuẩn hoá bằng {{truncatedTo(ChronoUnit.SECONDS)}} trước khi ghi (quy tắc nghiệp vụ: thanh toán trong giây 23:59:59 vẫn đúng hạn), thêm test {{Clock.fixed}} tại {{23:59:59.600Z}}, và hoàn phí cho 31 hoá đơn. Ba tháng sau không còn khiếu nại loại này.

> Senior tip: khi review code ghi thời gian xuống DB, hỏi ba câu: cột có bao nhiêu chữ số lẻ, database làm tròn hay cắt, và quy tắc nghiệp vụ là gì. Câu trả lời phải nằm trong code (một chỗ chuẩn hoá duy nhất) chứ không nằm trong cấu hình database mà không ai đọc. Một test với {{Clock.fixed}} tại phần lẻ ≥ 0,5 giây sát mốc hạn là test rẻ nhất bắt được cả lớp lỗi này.

### Trả lời mẫu khi phỏng vấn

"Khi được hỏi test code phụ thuộc thời gian, tôi tách ba nơi: code, fixture và dữ liệu đã lưu. Trong code, tôi tiêm {{Clock}}, production dùng {{Clock.systemUTC()}}, test dùng {{Clock.fixed}}. Trong fixture, tôi dùng Instant cố định chứ không gọi now(). Phần hay bị bỏ qua là dữ liệu đã lưu: Instant giữ tới nano giây, PostgreSQL chỉ lưu micro giây, MySQL DATETIME không khai báo độ chính xác chỉ lưu giây và mặc định làm tròn, nên 23:59:59.6 có thể thành nửa đêm ngày hôm sau. Vì vậy tôi chuẩn hoá thời điểm theo quy tắc nghiệp vụ ngay trong code trước khi ghi, ví dụ truncate về giây, để giá trị trong bộ nhớ và giá trị đọc lại luôn bằng nhau. Test của tôi luôn có một Clock.fixed có phần lẻ giây sát mốc hạn. Với batch tính phí trễ hạn, tôi snapshot now một lần cho cả lô, làm tròn số ngày lên bằng ceiling của tổng giây chứ không dùng toDays, và để chứng minh snapshot đúng tôi dùng một clock tự nhích mỗi lần gọi."

### Liên hệ phỏng vấn

Interviewer hay hỏi: "Làm sao test code phụ thuộc thời gian?", "Vì sao {{Instant.equals}} sai sau khi đọc từ database?", "Database làm tròn hay cắt phần lẻ giây?", "{{Clock.fixed}} khác {{Clock.offset}} thế nào?", và đưa một batch đang dùng {{toDays()}} để hỏi cách sửa. Câu trả lời tốt là: tiêm Clock, chuẩn hoá thời điểm theo nghiệp vụ trước khi lưu, snapshot now một lần, ceiling tổng giây. Bài tập dưới đây mô phỏng cột MySQL {{DATETIME}} làm tròn giây và batch phí trễ hạn.`,
  exercises: [
    {
      title: 'PaymentRecorder và LateFeeBatch: chuẩn hoá thời điểm trước khi lưu, snapshot now, ceiling ngày',
      prompt: `Một ví điện tử lưu thời điểm thanh toán vào cột MySQL {{DATETIME}} không khai báo fsp. Cho sẵn (KHÔNG cần sửa) {{DatetimeColumn}} mô phỏng cột này: khi ghi thì **làm tròn** tới giây gần nhất (phần lẻ ≥ 0,5 giây làm tròn lên), và {{record Order(id, dueDate)}}. Quy tắc nghiệp vụ: thời điểm tính theo giây, **bỏ** phần lẻ — thanh toán trong giây 23:59:59 vẫn đúng hạn 23:59:59.

Hoàn thiện:

- {{PaymentRecorder.recordPayment(orderId)}}: lấy "now" từ clock, chuẩn hoá bằng {{truncatedTo(ChronoUnit.SECONDS)}} **trước khi** ghi vào cột, trả về giá trị đã ghi (đọc lại phải bằng giá trị trả về).
- {{LateFeeBatch.totalLateFee(orders, dailyRate)}}: snapshot "now" **một lần** (đã chuẩn hoá) cho cả lô; đơn chưa có {{paidAt}} trong cột thì dùng "now". Đơn trễ khi thời điểm thanh toán **sau** {{dueDate}}; số ngày = {{(giây chênh lệch + 86_399) / 86_400}}; phí = số ngày × dailyRate.
- {{LateFeeBatch.countLate(orders)}}: số đơn trễ theo cùng quy tắc.

Test dùng {{Clock.fixed}} có phần lẻ giây và một clock tự nhích 1 giây mỗi lần gọi để kiểm tra snapshot.`,
      starter: `import java.time.*;
import java.time.temporal.ChronoUnit;

// KHÔNG cần sửa: mô phỏng cột MySQL DATETIME (fsp 0). Ghi thì làm tròn tới giây gần nhất.
class DatetimeColumn {
    private final Map<String, Instant> rows = new HashMap<>();

    void write(String key, Instant value) {
        Instant floor = value.truncatedTo(ChronoUnit.SECONDS);
        rows.put(key, value.getNano() >= 500_000_000 ? floor.plusSeconds(1) : floor);
    }

    Instant read(String key) { return rows.get(key); }
}

// KHÔNG cần sửa
record Order(String id, Instant dueDate) {}

class PaymentRecorder {
    private final Clock clock;
    private final DatetimeColumn paidAt;

    PaymentRecorder(Clock clock, DatetimeColumn paidAt) {
        this.clock = clock;
        this.paidAt = paidAt;
    }

    Instant recordPayment(String orderId) {
        Instant now = clock.instant();   // TODO: chuẩn hoá theo quy tắc nghiệp vụ trước khi ghi
        paidAt.write(orderId, now);
        return now;
    }
}

class LateFeeBatch {
    private final Clock clock;
    private final DatetimeColumn paidAt;

    LateFeeBatch(Clock clock, DatetimeColumn paidAt) {
        this.clock = clock;
        this.paidAt = paidAt;
    }

    long totalLateFee(List<Order> orders, long dailyRate) {
        long total = 0;
        for (Order o : orders) {
            Instant paid = paidAt.read(o.id());
            if (paid == null) paid = clock.instant();                        // TODO: snapshot một lần, đã chuẩn hoá
            if (paid.isAfter(o.dueDate())) {
                long days = Duration.between(o.dueDate(), paid).toDays();    // TODO: phải làm tròn lên
                total += days * dailyRate;
            }
        }
        return total;
    }

    int countLate(List<Order> orders) {
        int count = 0;
        for (Order o : orders) {
            Instant paid = paidAt.read(o.id());
            if (paid == null) paid = clock.instant();                        // TODO: chuẩn hoá như totalLateFee
            if (paid.isAfter(o.dueDate())) count++;
        }
        return count;
    }
}`,
      tests: `import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

// Clock tự viết cho test: mỗi lần instant() nhích thêm đúng 1 giây (xác định, không phụ thuộc giờ thật).
class SteppingClock extends Clock {
    private Instant next;
    SteppingClock(Instant start) { this.next = start; }
    @Override public ZoneId getZone() { return ZoneOffset.UTC; }
    @Override public Clock withZone(ZoneId zone) { return this; }
    @Override public Instant instant() {
        Instant now = next;
        next = next.plusSeconds(1);
        return now;
    }
}

public class Main {
    static int passed = 0, total = 0;

    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }

    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }

    static Clock at(String instant) { return Clock.fixed(Instant.parse(instant), ZoneOffset.UTC); }

    static final Instant DUE = Instant.parse("2026-02-28T23:59:59Z");

    public static void main(String[] args) {
        check("recordPayment truncates the fraction before writing", () -> {
            DatetimeColumn col = new DatetimeColumn();
            Instant saved = new PaymentRecorder(at("2026-02-28T23:59:59.600Z"), col).recordPayment("O1");
            eq(Instant.parse("2026-02-28T23:59:59Z"), saved);
            eq(Instant.parse("2026-02-28T23:59:59Z"), col.read("O1"));
        });
        check("value read back equals value returned", () -> {
            DatetimeColumn col = new DatetimeColumn();
            Instant saved = new PaymentRecorder(at("2026-03-01T10:15:30.123456789Z"), col).recordPayment("O2");
            eq(Instant.parse("2026-03-01T10:15:30Z"), saved);
            eq(saved, col.read("O2"));
        });
        check("payment inside the last second before due is on time", () -> {
            DatetimeColumn col = new DatetimeColumn();
            new PaymentRecorder(at("2026-02-28T23:59:59.600Z"), col).recordPayment("O3");
            LateFeeBatch batch = new LateFeeBatch(at("2026-03-05T00:00:00Z"), col);
            List<Order> orders = List.of(new Order("O3", DUE));
            eq(0L, batch.totalLateFee(orders, 10_000));
            eq(0, batch.countLate(orders));
        });
        check("ceiling gives 1 day for 1s and 24h, 2 days for 24h plus 1s", () -> {
            DatetimeColumn col = new DatetimeColumn();
            col.write("A", DUE.plusSeconds(1));
            col.write("B", DUE.plusSeconds(86_400));
            col.write("C", DUE.plusSeconds(86_401));
            col.write("D", DUE);
            LateFeeBatch batch = new LateFeeBatch(at("2026-03-10T00:00:00Z"), col);
            List<Order> orders = List.of(new Order("A", DUE), new Order("B", DUE), new Order("C", DUE), new Order("D", DUE));
            eq(40_000L, batch.totalLateFee(orders, 10_000));
            eq(3, batch.countLate(orders));
        });
        check("unpaid order uses truncated clock time", () -> {
            DatetimeColumn col = new DatetimeColumn();
            List<Order> orders = List.of(new Order("U1", DUE));
            LateFeeBatch onTime = new LateFeeBatch(at("2026-02-28T23:59:59.999Z"), col);
            eq(0L, onTime.totalLateFee(orders, 10_000));
            eq(0, onTime.countLate(orders));
            LateFeeBatch late = new LateFeeBatch(at("2026-03-01T00:00:00.200Z"), col);
            eq(10_000L, late.totalLateFee(orders, 10_000));
            eq(1, late.countLate(orders));
        });
        check("batch snapshots now once for every unpaid order", () -> {
            DatetimeColumn col = new DatetimeColumn();
            List<Order> orders = List.of(new Order("U2", DUE), new Order("U3", DUE));
            // Snapshot đúng: cả hai đơn trễ đúng 24h = 1 ngày mỗi đơn.
            // Gọi clock cho từng đơn: đơn sau trễ thêm ít nhất 1 giây = 2 ngày, tổng vượt 20000.
            LateFeeBatch batch = new LateFeeBatch(new SteppingClock(DUE.plusSeconds(86_400)), col);
            eq(20_000L, batch.totalLateFee(orders, 10_000));
        });
        check("clock zone does not change an Instant based result", () -> {
            DatetimeColumn col = new DatetimeColumn();
            Clock tokyo = Clock.fixed(Instant.parse("2026-03-01T00:00:00.200Z"), ZoneId.of("Asia/Tokyo"));
            List<Order> orders = List.of(new Order("U4", DUE));
            LateFeeBatch batch = new LateFeeBatch(tokyo, col);
            eq(10_000L, batch.totalLateFee(orders, 10_000));
            eq(1, batch.countLate(orders));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.temporal.ChronoUnit;

// KHÔNG cần sửa: mô phỏng cột MySQL DATETIME (fsp 0). Ghi thì làm tròn tới giây gần nhất.
class DatetimeColumn {
    private final Map<String, Instant> rows = new HashMap<>();

    void write(String key, Instant value) {
        Instant floor = value.truncatedTo(ChronoUnit.SECONDS);
        rows.put(key, value.getNano() >= 500_000_000 ? floor.plusSeconds(1) : floor);
    }

    Instant read(String key) { return rows.get(key); }
}

// KHÔNG cần sửa
record Order(String id, Instant dueDate) {}

// Một chỗ duy nhất giữ quy tắc nghiệp vụ: tính theo giây, bỏ phần lẻ.
final class BusinessTime {
    private BusinessTime() {}
    static Instant normalize(Instant t) { return t.truncatedTo(ChronoUnit.SECONDS); }
}

class PaymentRecorder {
    private final Clock clock;
    private final DatetimeColumn paidAt;

    PaymentRecorder(Clock clock, DatetimeColumn paidAt) {
        this.clock = clock;
        this.paidAt = paidAt;
    }

    Instant recordPayment(String orderId) {
        Instant now = BusinessTime.normalize(clock.instant());   // chuẩn hoá TRƯỚC khi ghi: DB không còn gì để làm tròn
        paidAt.write(orderId, now);
        return now;
    }
}

class LateFeeBatch {
    private final Clock clock;
    private final DatetimeColumn paidAt;

    LateFeeBatch(Clock clock, DatetimeColumn paidAt) {
        this.clock = clock;
        this.paidAt = paidAt;
    }

    long totalLateFee(List<Order> orders, long dailyRate) {
        Instant now = BusinessTime.normalize(clock.instant());   // snapshot một lần cho cả lô
        long total = 0;
        for (Order o : orders) {
            Instant paid = paidAtOrNow(o, now);
            if (paid.isAfter(o.dueDate())) {
                long seconds = Duration.between(o.dueDate(), paid).getSeconds();
                total += (seconds + 86_399) / 86_400 * dailyRate;   // ceiling
            }
        }
        return total;
    }

    int countLate(List<Order> orders) {
        Instant now = BusinessTime.normalize(clock.instant());
        int count = 0;
        for (Order o : orders) {
            if (paidAtOrNow(o, now).isAfter(o.dueDate())) count++;
        }
        return count;
    }

    private Instant paidAtOrNow(Order o, Instant now) {
        Instant stored = paidAt.read(o.id());
        return stored != null ? stored : now;
    }
}`,
      hints: [
        'Đặt quy tắc nghiệp vụ ở một chỗ: {{t.truncatedTo(ChronoUnit.SECONDS)}}. {{recordPayment}} chuẩn hoá trước khi gọi {{paidAt.write(...)}} rồi trả đúng giá trị đó.',
        'Trong {{totalLateFee}} và {{countLate}}, lấy {{Instant now = clock.instant()}} (đã chuẩn hoá) MỘT lần trước vòng lặp; đơn chưa có giá trị trong cột thì dùng {{now}}.',
        'Số ngày làm tròn lên: {{(Duration.between(dueDate, paid).getSeconds() + 86_399) / 86_400}}. {{toDays()}} truncate xuống nên quá hạn 1 giây cho 0 ngày.',
      ],
      explain: `**Lời giải** giải quyết ba nguồn sai lệch thời gian trong cùng một luồng:

- **Dữ liệu đã lưu**: {{DatetimeColumn}} làm tròn như MySQL, nên ghi thẳng {{23:59:59.600}} sẽ đọc lại {{00:00:00}} ngày hôm sau. Chuẩn hoá bằng {{truncatedTo(ChronoUnit.SECONDS)}} **trước khi** ghi làm giá trị trong bộ nhớ, giá trị trong cột và giá trị trả về luôn bằng nhau (test "value read back equals value returned").
- **Code**: clock được tiêm; "now" được snapshot một lần cho cả lô. {{SteppingClock}} trong test nhích 1 giây mỗi lần gọi: code gọi clock cho từng đơn sẽ thấy đơn sau trễ ít nhất 24h + 1s = 2 ngày, nên tổng vượt 20.000 (30.000 nếu chỉ gọi clock trong vòng lặp).
- **Quy tắc ngày**: ceiling của tổng giây, không dùng {{toDays()}}.

Vì sao không dựa vào cột để làm tròn? Vì quy tắc "thanh toán trong giây 23:59:59 vẫn đúng hạn" là quy tắc nghiệp vụ; database làm tròn theo luật của nó, và luật đó còn đổi theo sql_mode ({{TIME_TRUNCATE_FRACTIONAL}}) hay kiểu cột. Gom quy tắc vào một hàm như {{BusinessTime.normalize}} giúp code ghi và code đọc không lệch nhau.

**Lỗi hay gặp:**
- Chỉ chuẩn hoá khi ghi mà quên chuẩn hoá "now" trong batch: đơn chưa thanh toán ở {{23:59:59.999}} bị đếm là trễ dù phí ra 0.
- Chuẩn hoá bằng làm tròn ({{plusMillis(500)}} rồi truncate) thay vì truncate: lặp lại đúng lỗi của database.
- Fixture toàn instant tròn giây: test như vậy vẫn xanh với code chưa chuẩn hoá, nên luôn có ca phần lẻ ≥ 0,5 giây.
- Lưu {{LocalDateTime}} thay vì {{Instant}}: thêm lớp lỗi múi giờ chồng lên lỗi độ phân giải.

Trong Spring Boot, khai báo {{@Bean Clock clock()}} trả {{Clock.systemUTC()}} và inject; với PostgreSQL, quy tắc tương tự áp dụng cho micro giây ({{truncatedTo(ChronoUnit.MICROS)}}) nếu nghiệp vụ không có quy tắc thô hơn.`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{Duration.between(due, paid).toDays()}} sai khi hợp đồng yêu cầu tính phí trễ hạn làm tròn lên theo ngày?',
      options: [
        'Vì toDays() làm tròn lên nên tính dư một ngày',
        'Vì toDays() truncate xuống, nên quá hạn 1 giây cho 0 ngày phí',
        'Vì toDays() chỉ dùng được với LocalDate',
        'Vì toDays() ném exception khi khoảng thời gian dưới một ngày',
      ],
      answer: 1,
      explain: `{{toDays()}} trả số ngày 24 giờ **trọn vẹn** và bỏ phần dư, nên quá hạn 1 giây cho 0 ngày, sai hợp đồng "làm tròn lên". Phải dùng ceiling của tổng giây: {{(seconds + 86_399) / 86_400}}. Phương án "làm tròn lên" mô tả ngược hành vi. {{toDays()}} là method của {{Duration}}, không liên quan {{LocalDate}}. Với khoảng dưới một ngày nó trả 0, không ném exception.`,
    },
    {
      q: 'Vì sao batch tính phí nên snapshot {{clock.instant()}} một lần thay vì gọi trong vòng lặp?',
      options: [
        'Vì clock.instant() chậm hơn Instant.now() rất nhiều',
        'Vì Java không cho gọi Clock bên trong vòng lặp',
        'Vì Clock.fixed ném exception nếu bị gọi nhiều lần',
        'Vì clock thật (hoặc clock tự nhích trong test) trả "now" khác nhau giữa các đơn, cùng một lô cho phí khác nhau',
      ],
      answer: 3,
      explain: `Với {{Clock.systemUTC()}}, mỗi lần gọi trả thời điểm hiện tại của lúc gọi, nên lần gọi sau thường muộn hơn; đơn ở cuối lô có thể vượt qua mốc ngày mà đơn ở đầu lô chưa vượt, nên cùng một lô cho kết quả không nhất quán. Snapshot một lần trước vòng lặp để mọi đơn dùng cùng mốc. Chi phí gọi clock không phải lý do. Java không cấm gì ở đây. {{Clock.fixed}} trả cùng instant mọi lần gọi và không ném exception — chính vì thế nó không phát hiện được lỗi quên snapshot, phải dùng clock tự nhích.`,
    },
    {
      q: 'Ghi {{Instant}} {{2026-02-28T23:59:59.600Z}} vào cột MySQL {{DATETIME}} không khai báo fsp (session time zone UTC, sql_mode mặc định) rồi đọc lại. Kết quả là gì?',
      options: [
        '2026-02-28T23:59:59.600Z, giữ nguyên phần lẻ',
        '2026-02-28T23:59:59Z, phần lẻ bị cắt bỏ',
        '2026-03-01T00:00:00Z, phần lẻ được làm tròn lên giây gần nhất',
        'Lệnh INSERT bị từ chối vì giá trị có phần lẻ',
      ],
      answer: 2,
      explain: `{{DATETIME}} không khai báo fsp là {{DATETIME(0)}}: không lưu phần lẻ. MySQL mặc định **làm tròn** khi ghi giá trị có nhiều chữ số lẻ hơn cột, nên {{.600}} làm tròn lên thành nửa đêm ngày hôm sau; chỉ khi bật sql_mode {{TIME_TRUNCATE_FRACTIONAL}} mới cắt thành {{23:59:59}}. Giữ nguyên phần lẻ cần cột {{DATETIME(3)}} trở lên. Không có lỗi INSERT. Cách phòng: chuẩn hoá thời điểm theo quy tắc nghiệp vụ trong code trước khi ghi.`,
    },
  ],
  related: ['testing-005', 'testing-052', 'testing-084', 'testing-025'],
  tags: ['Clock', 'time', 'Instant', 'database', 'precision', 'MySQL', 'late fee', 'batch'],
},
);
