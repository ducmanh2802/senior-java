/* Debug labs — category review: code review of a pull request (the code-review round of Senior/Lead interviews).
   Format: AGENTS.md section 10 (LABS). Artifacts = PR description + the changed Java files (+ test, config). */
(window.LABS = window.LABS || []).push(
{
  id: 'lab-review-001',
  category: 'review',
  title: 'PR "API chuyển tiền nội bộ": review trước khi merge',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Payments** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 3 pod sau load balancer). Một dev mid mở PR thêm API chuyển tiền giữa hai ví trong cùng hệ thống, CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead (NAB, Axon, Thoughtworks, EPAM…): người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (đúng/sai tiền, bảo mật, concurrency) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-412.md', lang: 'text', content: `PR #412  feat(transfer): add internal wallet transfer API
Author: minh.tran   Reviewers: you, lead.hoang   Base: release/2026.12

## What
- POST /api/v1/transfers  {fromId, toId, amount}
- TransferService.transfer(): validate, move balance, save Transfer row, notify sender by email
- Unit test TransferServiceTest (Mockito) covers happy path + insufficient funds

## Why
Product wants P2P transfer for the year-end campaign (expected peak ~300 transfers/s).

## Notes
- No DB migration needed (accounts.balance numeric(19,2) already exists)
- Notification service p99 = 800 ms, sometimes times out (5 s)
- Tested locally with Postman, all good` },
    { name: 'TransferController.java', lang: 'java', content: `@RestController
@RequestMapping("/api/v1/transfers")
public class TransferController {

    private final TransferService service;

    public TransferController(TransferService service) {
        this.service = service;
    }

    @PostMapping
    public TransferResult create(@RequestBody TransferRequest req) {   // line 12
        return service.transfer(req);
    }
}

public record TransferRequest(Long fromId, Long toId, BigDecimal amount) {}
public record TransferResult(Long transferId, String status) {}` },
    { name: 'TransferService.java', lang: 'java', content: `@Service
public class TransferService {

    private final AccountRepository accounts;      // Spring Data JPA
    private final TransferRepository transfers;
    private final NotificationClient notifier;     // RestClient, timeout 5 s

    // constructor omitted

    public TransferResult transfer(TransferRequest req) {                       // line 10
        validate(req);
        return doTransfer(req);
    }

    @Transactional
    public TransferResult doTransfer(TransferRequest req) {                     // line 16
        Account from = accounts.findById(req.fromId()).orElseThrow();
        Account to = accounts.findById(req.toId()).orElseThrow();
        if (from.getBalance().compareTo(req.amount()) < 0) {
            throw new InsufficientFundsException(from.getId());
        }
        from.setBalance(from.getBalance().subtract(req.amount()));             // line 22
        to.setBalance(to.getBalance().add(req.amount()));
        accounts.save(from);
        accounts.save(to);
        Transfer t = transfers.save(new Transfer(req.fromId(), req.toId(), req.amount()));
        notifier.send(from.getOwnerEmail(), "Ban da chuyen " + req.amount()); // line 27
        return new TransferResult(t.getId(), "OK");
    }

    private void validate(TransferRequest req) {
        if (req.amount().equals(BigDecimal.ZERO)) {                             // line 32
            throw new IllegalArgumentException("amount must not be zero");
        }
        if (req.fromId() == req.toId()) {                                       // line 35
            throw new IllegalArgumentException("same account");
        }
    }
}

@Entity
public class Account {
    @Id private Long id;
    private Long ownerId;
    private String ownerEmail;
    private BigDecimal balance;   // no @Version
    // getters/setters
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại phần chuyển tiền cho đúng (transaction, khoá, idempotency, gọi notification) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: mất tiền / sai số dư → bảo mật → hiệu năng → code style. @Transactional đặt ở doTransfer nhưng được gọi từ đâu?',
    'Hai request đồng thời trừ cùng một ví thì sao (không lock, không @Version)? Client retry khi timeout thì sao? Ai được phép chuyển từ fromId?',
    'BigDecimal.equals so sánh cả scale (0.00 khác 0); Long == Long so sánh tham chiếu ngoài khoảng cache -128..127; số âm có bị chặn không? Gọi HTTP 800 ms nằm trong transaction giữ gì?',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker làm **sai tiền hoặc lộ tiền**: @Transactional không có hiệu lực (self-invocation), lost update khi chuyển đồng thời, và IDOR (ai cũng chuyển được từ ví người khác). Thêm 2 major: không idempotent khi client retry, gọi notification đồng bộ trong transaction. Còn lại là lỗi validate (số âm, BigDecimal.equals, Long ==). Không approve; đề xuất bản sửa và test cụ thể.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Service 10–16 | {{transfer()}} gọi {{doTransfer()}} trong cùng class: lời gọi không đi qua proxy nên **@Transactional bị bỏ qua** | Trừ ví A xong, lỗi ở bước sau thì ví B không được cộng, không rollback: mất tiền |
| Blocker | Service 17–25 | Đọc số dư, kiểm tra, rồi ghi; không lock, không {{@Version}} | 2 request đồng thời cùng đọc 100k, cùng trừ 80k: **lost update**, số dư âm hoặc tiền "tự sinh" |
| Blocker | Controller 12 | {{fromId}} lấy từ body, không kiểm tra ví thuộc user đang đăng nhập | **IDOR**: đổi fromId là rút tiền ví người khác |
| Major | Controller 12 | Không có idempotency key | Client timeout rồi retry: chuyển 2 lần |
| Major | Service 27 | Gọi HTTP (p99 800 ms, timeout 5 s) **trong** transaction | Giữ connection DB + lock suốt lúc chờ; notification lỗi làm rollback giao dịch đã đúng; ở 300 TPS cạn Hikari pool |
| Minor | Service 32 | {{BigDecimal.equals(ZERO)}} so cả scale: {{0.00}} lọt qua; số **âm** không bị chặn | amount = -50 thành "kéo tiền" từ người nhận |
| Minor | Service 35 | {{Long == Long}} so tham chiếu; id > 127 luôn khác nhau | Chuyển cho chính mình lọt qua |
| Minor | Controller | Không {{@Valid}}, thiếu giới hạn số tiền, scale tối đa 2 | Dữ liệu rác vào DB |

### Bản sửa đề xuất

~~~java
@Transactional   // public method gọi từ controller → đi qua proxy
public TransferResult transfer(Long userId, TransferRequest req, String idemKey) {
    validate(req);                                   // amount.signum() > 0, scale <= 2, Objects.equals(from, to)
    var existing = transfers.findByIdempotencyKey(idemKey);
    if (existing.isPresent()) return TransferResult.of(existing.get());   // retry → trả kết quả cũ
    // khoá 2 ví theo thứ tự id cố định để không deadlock (A→B và B→A cùng lúc)
    long first = Math.min(req.fromId(), req.toId()), second = Math.max(req.fromId(), req.toId());
    Account a = accounts.findByIdForUpdate(first).orElseThrow();   // SELECT ... FOR UPDATE
    Account b = accounts.findByIdForUpdate(second).orElseThrow();
    Account from = a.getId().equals(req.fromId()) ? a : b, to = from == a ? b : a;
    if (!from.getOwnerId().equals(userId)) throw new AccessDeniedException("not your wallet");
    if (from.getBalance().compareTo(req.amount()) < 0) throw new InsufficientFundsException(from.getId());
    from.debit(req.amount()); to.credit(req.amount());
    Transfer t = transfers.save(Transfer.completed(req, idemKey));   // unique(idempotency_key)
    events.publishEvent(new TransferCompleted(t.getId()));          // gửi mail SAU commit
    return TransferResult.of(t);
}
~~~

- Notification nghe bằng {{@TransactionalEventListener(phase = AFTER_COMMIT)}} chạy async, hoặc ghi **outbox** trong cùng transaction rồi worker gửi: mail lỗi không ảnh hưởng tiền.
- {{userId}} lấy từ security context (JWT), không lấy từ body. Header {{Idempotency-Key}} bắt buộc; cột unique để 2 request cùng key không cùng chèn.
- Thay pessimistic lock bằng {{@Version}} + retry cũng được khi tranh chấp thấp; ví nóng (merchant) thì pessimistic dễ đoán hơn.

### Test cần thêm trước khi approve
- **Integration test với Testcontainers PostgreSQL** (Mockito không bắt được lỗi proxy/transaction): lỗi sau bước trừ tiền thì số dư cả hai ví giữ nguyên.
- **Test đồng thời**: 50 thread cùng chuyển 10k từ ví 100k, kết quả đúng 10 giao dịch thành công, số dư = 0, không âm.
- Retry cùng Idempotency-Key trả cùng transferId, chỉ 1 dòng Transfer.
- User B gọi với fromId của A: 403. amount âm / 0.00 / 3 chữ số thập phân: 400.

### Cách viết comment review
- Nêu **hậu quả cụ thể** thay vì phán xét: "Với 2 request đồng thời, cả hai đọc 100k và cùng trừ 80k, số dư cuối 20k nhưng đã chuyển 160k" thay vì "code này sai".
- Gắn nhãn mức độ ({{blocker}}, {{nit}}), gợi ý cách sửa hoặc link tài liệu, đề nghị pair 30 phút cho phần transaction.
- Khen phần làm tốt (record DTO gọn, test happy path rõ ràng): review là để code tốt hơn, không phải chấm điểm người viết.

> Senior tip: khi review code liên quan tiền, hãy tự hỏi 4 câu theo thứ tự: **có atomic không (transaction thật sự có hiệu lực?), có an toàn khi chạy đồng thời không, có idempotent khi retry không, ai được phép gọi**. Gần như mọi sự cố "lệch số dư" mình từng xử lý đều rơi vào một trong bốn câu này, và unit test với Mockito không bắt được câu nào.`,
  rubric: [
    'Chỉ ra @Transactional không có hiệu lực vì self-invocation (transfer gọi doTransfer trong cùng class)',
    'Chỉ ra lost update / race condition khi chuyển đồng thời và đề xuất lock (FOR UPDATE theo thứ tự id) hoặc @Version',
    'Chỉ ra IDOR: fromId lấy từ request mà không kiểm tra quyền sở hữu ví',
    'Đề xuất idempotency key cho retry',
    'Chỉ ra gọi notification HTTP trong transaction và đề xuất after-commit / outbox / async',
    'Phát hiện ít nhất 1 lỗi validate: số âm, BigDecimal.equals so scale, Long == Long',
    'Đề xuất test integration (Testcontainers) và test đồng thời thay vì chỉ unit test Mockito',
  ],
  tags: ['code-review', 'transactional', 'self-invocation', 'lost-update', 'idor', 'idempotency', 'outbox', 'bigdecimal', 'pull-request'],
},
{
  id: 'lab-review-002',
  category: 'review',
  title: 'PR "Gọi API đối tác thanh toán qua RestClient, có retry"',
  level: 'senior',
  scenario: `Bạn là Senior trong team **Payments** của một ví điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 4 pod sau load balancer). Một dev mid mở PR tích hợp API đối tác thanh toán VNPAY qua Spring RestClient với cơ chế retry. CI xanh (unit test pass). Tech lead nhờ bạn review trước khi merge vào nhánh release tối nay; đối tác VNPAY có SLA 99.9% nhưng đôi khi chậm (p99 ~3 s) hoặc trả lỗi 5xx.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Vòng code review là vòng phỏng vấn phổ biến cho Senior/Lead: người phỏng vấn đánh giá bạn **thấy lỗi gì trước** (sai tiền, bảo mật, resilience) và **góp ý thế nào** (rõ ràng, có đề xuất, không chê người).`,
  artifacts: [
    { name: 'PR-1023.md', lang: 'text', content: `PR #1023  feat(payment): integrate VNPAY via RestClient with retry
Author: duc.nguyen   Reviewers: you, lead.tran   Base: release/2026.12

## What
- PaymentClient.callVnpay(): POST /vnpay/v2/charge {orderId, amount, currency}
- Spring Retry @Retryable(maxAttempts=3, backoff=@Backoff(delay=1000)) trên method callVnpayInternal()
- @CircuitBreaker trên callVnpayInternal() để break khi lỗi liên tục
- Dùng Executors.newCachedThreadPool() cho async call
- Log request/response headers để debug

## Why
Product launch chiến dịch Tết: expected peak ~200 charge/s. VNPAY docs: idempotency key optional, retry recommended on 5xx.

## Notes
- CI: unit test mock RestClient, happy path + 5xx retry pass
- Load test local 50 TPS ok
- No timeout config yet (will add later)` },
    { name: 'PaymentClient.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class PaymentClient {

    private final RestClient restClient = RestClient.builder()
            .baseUrl("https://api.vnpay.vn/v2")
            .defaultHeader("Authorization", "Bearer " + System.getenv("VNPAY_SECRET"))
            .defaultHeader("Content-Type", "application/json")
            .requestFactory(new HttpComponentsClientHttpRequestFactory())
            .build();

    private final ExecutorService executor = Executors.newCachedThreadPool();  // line 16

    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 1000), retryFor = {Exception.class})  // line 19
    @CircuitBreaker(maxAttempts = 3, openTimeout = 30000)  // line 20
    public VnpayResponse callVnpayInternal(VnpayRequest req) {                     // line 21
        log.info("VNPAY request: {} {}", req.orderId(), req.amount());             // line 22
        log.debug("Auth header: {}", restClient.getDefaultHeaders().getFirst("Authorization")); // line 23
        
        VnpayResponse resp = restClient.post()
                .uri("/charge")
                .body(req)
                .retrieve()
                .body(VnpayResponse.class);                                        // line 28
        
        log.info("VNPAY response: {} {}", resp.code(), resp.message());
        return resp;
    }

    public CompletableFuture<VnpayResponse> callVnpay(VnpayRequest req) {
        return CompletableFuture.supplyAsync(() -> callVnpayInternal(req), executor); // line 34
    }
}

public record VnpayRequest(String orderId, BigDecimal amount, String currency) {}
public record VnpayResponse(String code, String message, String transactionId) {}` },
    { name: 'PaymentService.java', lang: 'java', content: `@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentClient paymentClient;
    private final OrderRepository orders;
    private final PaymentRepository payments;

    @Transactional
    public PaymentResult charge(String orderId, BigDecimal amount) {               // line 10
        Order order = orders.findById(orderId).orElseThrow();
        
        VnpayRequest req = new VnpayRequest(orderId, amount, "VND");
        VnpayResponse resp = paymentClient.callVnpay(req).join();                  // line 15
        
        if (!"00".equals(resp.code())) {
            throw new PaymentFailedException(resp.message());
        }
        
        Payment p = payments.save(new Payment(orderId, resp.transactionId(), amount, "SUCCESS"));
        order.setStatus("PAID");
        orders.save(order);
        return new PaymentResult(p.getId(), "SUCCESS");
    }
}

public record PaymentResult(String paymentId, String status) {}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code, vì sao sai, hậu quả trên production.',
    'Viết lại PaymentClient cho đúng (timeout, retry chỉ idempotent/5xx, backoff với jitter, circuit breaker hiệu lực, không log secret, thread pool bounded) và giải thích lựa chọn.',
    'Bạn yêu cầu thêm test nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: trừ tiền 2 lần → lộ secret → dồn tải partner → retry không hiệu lực → resource leak. @Retryable/@CircuitBreaker trên method **public internal** cùng class có đi qua proxy không?',
    'POST /charge có idempotency key không? Nếu không, retry khi network timeout có an toàn không? 4xx (ví dụ 400 invalid amount) retry có ý nghĩa không? Backoff cố định 1s * 3 attempt = 3s, 200 TPS * 3s = 600 request dồn lên partner đang chậm.',
    'HttpComponentsClientHttpRequestFactory có setConnectTimeout/setReadTimeout không? Executors.newCachedThreadPool() tạo thread không giới hạn, OOM khi burst. Log Authorization header vi phạm PCI-DSS.',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: retry POST không idempotent (trừ tiền 2 lần), log lộ Authorization header (vi phạm PCI-DSS), @Retryable/@CircuitBreaker trên method internal không có hiệu lực do self-invocation. 2 major: không có timeout (treo thread vô hạn), backoff cố định không jitter gây thundering herd, thread pool unbounded (OOM risk). Minor: retry cả 4xx, CompletableFuture.join() block thread caller.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | Client 19-21 | @Retryable/@CircuitBreaker trên callVnpayInternal() gọi từ callVnpay() cùng class: **self-invocation**, proxy Spring bị bỏ qua | Retry/circuit breaker **không chạy**, lỗi 5xx không retry, circuit không mở |
| Blocker | Client 21 | POST /charge **không có idempotency key** nhưng @Retryable retryFor=Exception.class (kể cả network timeout) | Network timeout giữa client-server: VNPAY đã trừ tiền, client không nhận response, retry → **trừ tiền 2 lần** |
| Blocker | Client 23 | log.debug in nguyên **Authorization header** (Bearer secret) | Secret VNPAY ghi ra log file / ELK / Splunk → **vi phạm PCI-DSS**, ai có quyền đọc log đều lấy được key |
| Major | Client 28 | RestClient **không config connect/read timeout** (HttpComponentsClientHttpRequestFactory mặc định -1) | Partner chậm/treo → thread caller bị block vô hạn, cạn Hikari pool, cascade failure toàn hệ thống |
| Major | Client 19 | @Backoff(delay=1000) **cố định, không jitter** | 200 TPS * 3 retry = 600 req/s dồn lên VNPAY đang chậm → **thundering herd**, làm partner sập tiếp |
| Major | Client 16 | Executors.newCachedThreadPool() **unbounded** | Burst traffic tạo ngàn thread → **OOM**, GC pause, CPU thrashing |
| Minor | Client 19 | retryFor = Exception.class **retry cả 4xx** (400, 401, 404) | Lỗi validation (400) hay auth sai (401) retry 3 lần vẫn fail, lãng phí resource, làm chậm caller |
| Minor | Service 15 | CompletableFuture.join() **block thread** caller (tomcat thread) | Mất ưu điểm async, vẫn cạn thread pool web khi partner chậm |

### Bản sửa đề xuất

~~~java
@Service
@RequiredArgsConstructor
public class PaymentClient {

    private final RestClient restClient = RestClient.builder()
            .baseUrl("https://api.vnpay.vn/v2")
            .defaultHeader("Content-Type", "application/json")
            .requestFactory(requestFactory())
            .build();

    private final ExecutorService executor = new ThreadPoolExecutor(  // bounded pool
            8, 32, 60, TimeUnit.SECONDS, new LinkedBlockingQueue<>(100),
            new ThreadFactory() {
                private final AtomicInteger threadNumber = new AtomicInteger(1);
                @Override
                public Thread newThread(Runnable r) {
                    Thread t = new Thread(r, "vnpay-" + threadNumber.getAndIncrement());
                    t.setDaemon(true);
                    return t;
                }
            },
            new ThreadPoolExecutor.AbortPolicy()
    );

    // Retry chỉ cho GET/HEAD/OPTIONS hoặc POST **có idempotency key** — VNPAY charge KHÔNG có key => KHÔNG retry
    // Nếu partner hỗ trợ idempotency key sau này, bật retry cho method riêng có key
    public VnpayResponse callVnpay(VnpayRequest req) {                     // line 25
        log.info("VNPAY request: orderId={} amount={}", req.orderId(), req.amount());
        // KHÔNG log Authorization header
        
        return restClient.post()
                .uri("/charge")
                .header("Authorization", "Bearer " + System.getenv("VNPAY_SECRET")) // set per request, không log
                .body(req)
                .retrieve()
                .onStatus(HttpStatusCode::is5xxServerError, (request, response) -> {
                    String body = new String(response.getBody().readAllBytes(), StandardCharsets.UTF_8);
                    throw new VnpayServerException(response.getStatusCode().value(), body);
                })
                .body(VnpayResponse.class);
    }

    private ClientHttpRequestFactory requestFactory() {
        HttpComponentsClientHttpRequestFactory f = new HttpComponentsClientHttpRequestFactory();
        f.setConnectTimeout(2000);   // 2s connect
        f.setReadTimeout(5000);      // 5s read (VNPAY p99 ~3s)
        return f;
    }
}

public class VnpayServerException extends RuntimeException {
    private final int statusCode;
    public VnpayServerException(int statusCode, String message) {
        super("VNPAY error " + statusCode + ": " + message);
        this.statusCode = statusCode;
    }
    public int getStatusCode() { return statusCode; }
}
~~~

- Circuit Breaker: dùng **Resilience4j** bean riêng (class khác) hoặc Spring Cloud CircuitBreaker trên **public method của bean khác**, không dùng annotation trên method internal.
- Nếu cần async: dùng **Virtual Thread** (Java 21) {{Executors.newVirtualThreadPerTaskExecutor()}} thay vì CompletableFuture + bounded pool, hoặc trả {{CompletableFuture}} và **không join** ở service (controller dùng DeferredResult).
- Idempotency: yêu cầu VNPAY hỗ trợ header {{Idempotency-Key}} (orderId) rồi mới bật retry cho POST.

### Test cần thêm trước khi approve
- **Integration test Testcontainers + WireMock**: mock VNPAY trả 5xx → verify không retry (vì không idempotent); mock timeout → verify throw sau 5s read timeout.
- **Load test k6/JMeter**: 200 TPS sustained 5 phút, partner delay 5s → verify thread pool không unbounded, không OOM, queue reject đúng AbortPolicy.
- **Security test**: scan log output → không chứa Bearer token.
- **Chaos test**: kill partner mid-request → verify caller không block > 5s, circuit breaker mở (nếu bật Resilience4j bean riêng).

### Cách viết comment review
- Blocker: "callVnpayInternal() có @Retryable nhưng gọi từ callVnpay() cùng class → proxy không intercept → retry **không bao giờ chạy**. Đề xuất: bỏ retry cho POST không idempotent; nếu cần retry cho GET khác, tách ra bean riêng public."
- Blocker: "Log Authorization header vi phạm PCI-DSS. Xóa dòng log.debug header, set header per request thay vì defaultHeader."
- Major: "Thiếu timeout → thread block vô hạn. Thêm setConnectTimeout(2000), setReadTimeout(5000)."
- Major: "Backoff cố định 1s gây thundering herd. Dùng Resilience4j RetryConfig với exponential backoff + jitter (waitDuration=500ms, multiplier=2, randomizationFactor=0.5)."
- Major: "newCachedThreadPool() unbounded. Dùng ThreadPoolExecutor bounded queue 100, core 8 max 32 với ThreadFactory chuẩn JDK, hoặc Virtual Thread (Java 21)."

> Senior tip: **REST client cho thanh toán**: 1) Luôn set timeout (connect + read). 2) Chỉ retry khi operation **idempotent** ({{GET}}, {{PUT}}, {{DELETE}}, {{POST}} có idempotency key). 3) Không bao giờ log secret (header, body). 4) Circuit breaker phải trên bean **khác** (public method) để proxy intercept. 5) Thread pool phải bounded; Java 21+ ưu tiên Virtual Thread cho I/O bound. Mình từng xử lý sự cố partner chậm 10s làm cạn 200 thread Tomcat, downtime 15 phút chỉ vì thiếu 2 dòng setTimeout.`,

  rubric: [
    'Chỉ ra @Retryable/@CircuitBreaker không có hiệu lực do self-invocation (gọi method internal trong cùng class)',
    'Chỉ ra retry POST không idempotent (không có idempotency key) → rủi ro trừ tiền 2 lần khi network timeout',
    'Chỉ ra log Authorization header → vi phạm PCI-DSS, lộ secret VNPAY',
    'Chỉ ra thiếu connect/read timeout trên RestClient → thread block vô hạn, cascade failure',
    'Chỉ ra backoff cố định không jitter → thundering herd khi partner chậm',
    'Chỉ ra Executors.newCachedThreadPool() unbounded → OOM risk khi burst',
    'Đề xuất bản sửa: timeout, bounded pool / virtual thread, không retry POST không idempotent, không log secret, circuit breaker trên bean riêng',
    'Đề xuất test: integration test timeout/retry, load test burst, security scan log, chaos test partner down',
  ],
  tags: ['code-review', 'restclient', 'retry', 'idempotency', 'circuit-breaker', 'timeout', 'thread-pool', 'security', 'pci-dss', 'thundering-herd', 'virtual-thread', 'resilience4j', 'pull-request'],
},
{
  id: 'lab-review-003',
  category: 'review',
  title: 'PR "Thêm cột + index cho bảng orders 50 triệu dòng"',
  level: 'lead',
  scenario: `Bạn là Lead trong team **Orders** của một sàn thương mại điện tử (Spring Boot 3.3, Java 21, PostgreSQL 15, 6 pod rolling deploy). Một dev senior mở PR thêm cột {{status_reason}} + index cho bảng {{orders}} (50 triệu dòng, ~200 GB) để hỗ trợ tính năng lọc đơn hàng theo lý do huỷ. CI xanh (unit test pass). Bạn phải review migration Flyway + entity Java trước khi merge; release window tối nay, rollback phải < 5 phút.

Đọc mô tả PR và code thay đổi rồi viết review như trên GitHub/GitLab: chỉ ra vấn đề, mức độ, đề xuất sửa.

> Database migration trên bảng lớn là bài phỏng vấn System Design / Senior/Lead kinh điển (Shopee, TikTok, Tiki, VNG…): đánh giá bạn biết quy trình **expand → migrate → contract**, hiểu lock/ WAL / replica lag, và biết deploy an toàn cho zero-downtime.`,
  artifacts: [
    { name: 'PR-2045.md', lang: 'text', content: `PR #2045  feat(orders): add status_reason column + index for cancellation filter
Author: an.le   Reviewers: you, lead.pham   Base: release/2026.12

## What
- Flyway V2026.12.15__add_status_reason.sql: ADD COLUMN status_reason VARCHAR(255), CREATE INDEX idx_orders_status_reason
- Order.java: thêm field statusReason, @Column(name = "status_reason")
- OrderRepository: thêm findByStatusReason(String)
- Service: cập nhật statusReason khi cancel order

## Why
Product cần filter đơn huỷ theo lý do (out of stock, user cancel, fraud...). Bảng orders 50M rows, peak 1k write/s, 5k read/s.

## Notes
- Migration test trên staging 10M rows: 2 phút
- Rolling deploy 6 pod, maxSurge=1, maxUnavailable=0
- No downtime required` },
    { name: 'V2026.12.15__add_status_reason.sql', lang: 'sql', content: `-- Flyway migration V2026.12.15
-- line 3
ALTER TABLE orders ADD COLUMN status_reason VARCHAR(255);  -- line 4
-- line 5
CREATE INDEX idx_orders_status_reason ON orders (status_reason);  -- line 6
-- line 7
UPDATE orders SET status_reason = 'USER_CANCEL' WHERE status = 'CANCELLED';  -- line 8
-- line 9
ALTER TABLE orders ALTER COLUMN status_reason SET NOT NULL;  -- line 10
` },
    { name: 'Order.java', lang: 'java', content: `@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "status", nullable = false, length = 20)
    private String status;  // PENDING, PAID, SHIPPED, CANCELLED, REFUNDED

    @Column(name = "status_reason", nullable = false, length = 255)  // line 16
    private String statusReason;  // line 17

    // getters/setters omitted
}` },
    { name: 'OrderRepository.java', lang: 'java', content: `@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByStatusReason(String statusReason);  // line 8

    @Modifying
    @Query("UPDATE Order o SET o.statusReason = :reason WHERE o.id = :id")
    int updateStatusReason(@Param("id") Long id, @Param("reason") String reason);  // line 13
}` },
  ],
  questions: [
    'Liệt kê các vấn đề bạn sẽ comment trên PR, xếp theo mức độ (blocker / major / minor). Mỗi vấn đề: dòng code (SQL line N / Java line N), vì sao sai, hậu quả trên production.',
    'Viết lại migration SQL + entity Java theo quy trình **expand → migrate → contract** an toàn cho zero-downtime rolling deploy 6 pod, và giải thích từng bước.',
    'Bạn yêu cầu thêm test / kiểm tra nào trước khi approve? Bạn sẽ viết comment review cho tác giả thế nào?',
  ],
  hints: [
    'Đọc theo thứ tự rủi ro: downtime / data loss → rolling deploy break → performance → compatibility. Bảng 50M rows: CREATE INDEX không CONCURRENTLY lock gì? UPDATE 50M rows 1 transaction làm sao WAL / lock / replica lag?',
    'ALTER COLUMN SET NOT NULL trước khi backfill xong → insert mới fail. Rolling deploy: pod cũ (code cũ) chạy cùng migration mới → entity nullable=false nhưng DB column nullable=true → insert fail. Đổi tên cột trong cùng release thì sao?',
    'Quy trình expand → migrate → contract: 1) expand: ADD COLUMN nullable, CREATE INDEX CONCURRENTLY. 2) migrate: backfill nhỏ (batch 5k), dual-write. 3) contract: SET NOT NULL, DROP old column (nếu có rename). Mỗi bước 1 migration file, deploy riêng.',
  ],
  answer: `**Tóm tắt:** PR có 3 blocker: CREATE INDEX không CONCURRENTLY khoá ghi bảng 50M rows nhiều phút (downtime), UPDATE 50M rows 1 transaction làm đầy WAL / lock esclusive / replica lag hàng giờ, ALTER COLUMN SET NOT NULL trước khi backfill xong làm insert mới fail. 2 major: rolling deploy pod cũ + migration mới → entity @Column(nullable=false) mà DB column nullable → insert fail; thiếu quy trình expand→migrate→contract. Minor: index trên cột low-cardinality (chỉ 5 giá trị) ít hiệu quả, thiếu comment trên cột/index.

### Các vấn đề theo mức độ

| Mức | Dòng | Vấn đề | Hậu quả |
|---|---|---|---|
| Blocker | SQL 6 | CREATE INDEX **không CONCURRENTLY** | **AccessExclusiveLock** toàn bảng 50M rows: ghi (INSERT/UPDATE/DELETE) block nhiều phút → downtime peak hour |
| Blocker | SQL 8 | UPDATE 50M rows **1 transaction** | WAL bung (~50 GB), lock row esclusive toàn bảng, **replica lag giờ**, autovacuum block, rollback mất giờ |
| Blocker | SQL 10 | ALTER COLUMN SET NOT NULL **trước khi backfill xong** | Row chưa backfill = NULL → insert mới fail NOT NULL constraint, hoặc row cũ NULL violate constraint |
| Major | Java 16-17 | @Column(nullable=false) trên entity **trước khi DB SET NOT NULL** | Rolling deploy: pod cũ (code cũ) insert NULL OK, pod mới (code mới) validate @NotNull → **insert fail ngay khi deploy** |
| Major | SQL 4-10 | **Thiếu quy trình expand → migrate → contract**; tất cả trong 1 migration | Không thể rollback từng bước, không an toàn cho zero-downtime, coupling schema + code change |
| Minor | SQL 6 | Index trên cột **low cardinality** (5 giá trị distinct) | Index không selective, planner thường seq scan, index chỉ thêm overhead write/space |
| Minor | SQL | Thiếu **COMMENT ON COLUMN/INDEX** | Vận hành không biết cột/index làm gì, debug chậm |

### Bản sửa đề xuất (3 migration file, 3 deploy riêng biệt)

**Bước 1: Expand — ADD COLUMN nullable + CREATE INDEX CONCURRENTLY**

~~~sql
-- V2026.12.15__expand_add_status_reason.sql
ALTER TABLE orders ADD COLUMN status_reason VARCHAR(255);  -- nullable mặc định
COMMENT ON COLUMN orders.status_reason = 'Lý do thay đổi trạng thái: USER_CANCEL, OUT_OF_STOCK, FRAUD, SELLER_CANCEL, PAYMENT_FAILED';

CREATE INDEX CONCURRENTLY idx_orders_status_reason ON orders (status_reason);
COMMENT ON INDEX idx_orders_status_reason = 'Hỗ trợ filter đơn huỷ theo lý do; low cardinality, cân nhắc partial index WHERE status = \'CANCELLED\'';
~~~

- Deploy migration này **trước** code mới. Pod cũ chạy bình thường (column nullable, code không đọc/ghi cột này).

**Bước 2: Migrate — Backfill batch + Dual-write**

~~~java
// V2026.12.16__migrate_backfill_status_reason.java (Spring Batch / custom job)
// Chạy bởi job riêng (KHÔNG trong migration Flyway), batch 5000 rows, commit mỗi batch, nghỉ 100ms giữa batch
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void backfillBatch(List<Long> ids) {
    for (Long id : ids) {
        int updated = jdbc.update(
            "UPDATE orders SET status_reason = 'USER_CANCEL' WHERE id = ? AND status_reason IS NULL",
            id
        );
        // commit happens at method exit due to REQUIRES_NEW
    }
}

// Driver job (Spring Batch chunk hoặc custom scheduler):
// while (true) {
//     List<Long> batch = jdbc.query(
//         "SELECT id FROM orders WHERE status = 'CANCELLED' AND status_reason IS NULL LIMIT 5000",
//         (rs, rowNum) -> rs.getLong("id")
//     );
//     if (batch.isEmpty()) break;
//     backfillBatch(batch);  // mỗi batch 1 transaction riêng
//     Thread.sleep(100);     // giảm áp lực WAL / replica lag
// }
~~~

- Triển khai **code mới (dual-write)**: khi cancel order, ghi cả {{status}} và {{status_reason}}. Pod cũ vẫn không ghi cột này (OK vì nullable).
- Backfill chạy song song, từng batch nhỏ, không block ghi.

**Bước 3: Contract — SET NOT NULL + Cleanup**

~~~sql
-- V2026.12.17__contract_status_reason_not_null.sql
-- Chỉ chạy SAU KHI backfill 100% xong (verify: SELECT COUNT(*) FROM orders WHERE status_reason IS NULL = 0)
ALTER TABLE orders ALTER COLUMN status_reason SET NOT NULL;
-- Tuỳ chọn: tạo partial index mới TRƯỚC, rồi drop index cũ (DROP INDEX không CONCURRENTLY được, nhưng nhanh vì index cũ không còn dùng)
CREATE INDEX CONCURRENTLY idx_orders_status_reason_partial ON orders (status_reason) WHERE status = 'CANCELLED';
DROP INDEX idx_orders_status_reason;
~~~

- Deploy migration này **sau** khi tất cả pod đã chạy code mới (dual-write).

**Entity Java tương thích hai chiều (backward + forward compatible):**

~~~java
@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    @Column(name = "status_reason", nullable = true, length = 255)  // nullable=true cho expand phase
    private String statusReason;

    // getters/setters
}
~~~

- {{nullable = true}} trong toàn bộ expand + migrate phase. Chỉ đổi thành {{false}} ở contract phase **sau khi** migration SET NOT NULL đã chạy xong và tất cả pod đã deploy code mới.

### Test cần thêm trước khi approve
- **Staging migration rehearsal** trên bản snapshot production (pg_basebackup): đo thời gian CREATE INDEX CONCURRENTLY, UPDATE batch 5k, WAL size, replica lag.
- **Rolling deploy test**: deploy migration expand → verify pod cũ + pod mới cùng chạy OK (insert/select). Deploy code dual-write → verify backfill job không deadlock. Deploy contract → verify NOT NULL không fail.
- **Load test k6**: 1k write/s + 5k read/s trong lúc backfill chạy → verify p99 < 200ms, không error spike.
- **Rollback drill**: rollback migration expand (DROP COLUMN) < 5 phút; rollback code dual-write → pod cũ không crash.

### Cách viết comment review
- Blocker: "CREATE INDEX không CONCURRENTLY → AccessExclusiveLock toàn bảng 50M rows → downtime ghi nhiều phút. **Bắt buộc** dùng CREATE INDEX CONCURRENTLY."
- Blocker: "UPDATE 50M rows 1 transaction → WAL bung, replica lag giờ, rollback mất giờ. Chia batch 5k, commit mỗi batch, sleep 100ms, chạy bằng **job Java riêng** (Spring Batch / @Transactional REQUIRES_NEW), **không** dùng DO block (DO block không commit per batch được)."
- Blocker: "SET NOT NULL trước khi backfill xong → insert mới fail. Chỉ SET NOT NULL SAU KHI verify COUNT(*) WHERE status_reason IS NULL = 0."
- Major: "Entity @Column(nullable=false) mà DB column nullable → rolling deploy fail insert. Entity nullable=true cho expand/migrate, chỉ đổi false ở contract phase."
- Major: "Tất cả trong 1 migration file → không rollback được từng bước. Tách 3 file: expand, migrate, contract, deploy riêng biệt."

> Senior tip: **Migration bảng lớn zero-downtime**: 1) Luôn **CREATE INDEX CONCURRENTLY** (PostgreSQL 12+). 2) Backfill **không bao giờ** trong migration Flyway (transaction đơn, timeout, không resume được); dùng job riêng batch nhỏ, có checkpoint/resume. 3) Quy trình **expand → migrate → contract** bắt buộc: expand = schema change backward-compatible (nullable, không unique), migrate = backfill + dual-write code, contract = constraint + cleanup. 4) Rolling deploy: pod cũ + pod mới phải cùng sống được với schema tại thời điểm đó → entity phải **nullable=true** cho đến khi contract phase xong. 5) Test trên staging với dữ liệu production-scale (pg_basebackup) là bắt buộc; local 10M rows không phản ánh WAL/replica lag thật. Mình từng rollback migration 50M rows mất 3 giờ vì UPDATE 1 transaction làm đầy WAL 200 GB, replica lag 6 giờ — từ đó quy tắc batch 5k + sleep 100ms thành sắt luật.`,

  rubric: [
    'Chỉ ra CREATE INDEX không CONCURRENTLY → AccessExclusiveLock khoá ghi toàn bảng → downtime',
    'Chỉ ra UPDATE 50M rows 1 transaction → WAL bung, lock esclusive, replica lag, rollback khó',
    'Chỉ ra SET NOT NULL trước khi backfill xong → insert mới fail constraint',
    'Chỉ ra entity @Column(nullable=false) không tương thích rolling deploy với DB column nullable',
    'Chỉ ra thiếu quy trình expand → migrate → contract (tất cả trong 1 migration, deploy 1 lần)',
    'Đề xuất bản sửa 3 migration file + dual-write code + entity nullable=true cho expand/migrate phase',
    'Đề xuất test: staging rehearsal production-scale, rolling deploy test, load test during backfill, rollback drill',
  ],
  tags: ['code-review', 'flyway', 'migration', 'postgresql', 'zero-downtime', 'expand-migrate-contract', 'concurrent-index', 'backfill', 'replica-lag', 'wal', 'rolling-deploy', 'partial-index', 'pull-request'],
},
);
